/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Receiver: joining and incoming messages.

'use strict';

/* RECEIVER */

function showJoinWaitOverlay(code, pin) {
  const ov = $('join-wait-overlay');
  if (!ov) return;
  $('join-wait-pin').textContent = pin || '----';
  $('join-wait-room').textContent = code || '';
  if (ov.hidden) showBlob('wait-blob', true);
  ov.hidden = false;
  ov.classList.add('open');
}

function hideJoinWaitOverlay() {
  const ov = $('join-wait-overlay');
  if (!ov) return;
  ov.classList.remove('open');
  ov.hidden = true;
}

function attemptJoin(code, name, onStatus, rejoin, timeout = JOIN_TIMEOUTS_MS[1]) {
  return new Promise((resolve, reject) => {
    const peer = new Peer({ debug: 0, config: PEER_CONFIG });
    state.peer = peer;
    let settled = false;
    let timer = null;
    let hintTimer = null;
    const clearTimers = () => { clearTimeout(timer); clearTimeout(hintTimer); };
    const fail = (err) => {
      if (settled) return;
      settled = true;
      clearTimers();
      try { peer.destroy(); } catch (e) { /* ignore */ }
      if (state.peer === peer) {
        hideJoinWaitOverlay();
        state.peer = null;
        state.rx.conn = null;
      }
      reject(err);
    };
    timer = setTimeout(() => fail({ type: 'network', message: t('Timed out connecting'), retryable: true }), timeout);
    hintTimer = setTimeout(() => {
      if (!settled && onStatus) onStatus(t('Still connecting\u2026 keep both devices on the same Wi\u2011Fi'));
    }, 6000);
    peer.on('open', () => {
      if (settled || state.peer !== peer) return;
      const plat = platformInfo();
      const conn = peer.connect(PEER_PREFIX + code, {
        // The service that introduces devices can read this, so there is no name in it.
        metadata: { version: VERSION, rejoin: !!rejoin, trust: trustAvailable() && trustedPairs().length > 0 },
        reliable: true,
        serialization: 'binary',
      });
      state.rx.conn = conn;
      conn.on('open', () => {
        if (settled) return;
        settled = true;
        clearTimers();
        conn.send({ ...myProfile(), name, icon: plat.icon, browser: openedIn() });
        if (rejoin) conn.send({ t: 'rejoin', token: state.rx.token, fresh: state.rx.fresh });
        else {
          if (onStatus) onStatus(t('Waiting for the sender to accept\u2026'));
          showJoinWaitOverlay(code, '----');
        }
        resolve();
      });
      conn.on('data', (msg) => { if (state.rx.conn === conn) onRxData(msg); });
      conn.on('close', () => {
        if (conn._declined || (settled && state.rx.conn !== conn)) return;
        if (!settled) fail({ type: 'network', message: t('The sender closed the connection') });
        else onRxLost(t('The sender has left the room'));
      });
      conn.on('error', () => {
        if (settled && state.rx.conn !== conn) return;
        if (!settled) fail({ type: 'network', message: t('Connection failed - check both devices are on the same Wi-Fi'), retryable: true });
        else onRxLost(t('Connection problem'));
      });
    });
    peer.on('error', (err) => fail(err));
    peer.on('disconnected', () => {
      if (!settled) { try { peer.reconnect(); } catch (e) { /* ignore */ } }
    });
  });
}

async function joinRoom(code, name, onStatus) {
  const run = state.rx.run; // changes when the user leaves, so no retry pulls them back in
  for (let attempt = 0; attempt < JOIN_TIMEOUTS_MS.length; attempt++) {
    try {
      return await attemptJoin(code, name, onStatus, false, JOIN_TIMEOUTS_MS[attempt]);
    } catch (err) {
      if (attempt < JOIN_TIMEOUTS_MS.length - 1 && err && err.retryable && state.rx.run === run) {
        if (onStatus) onStatus(t('Retrying connection\u2026'));
        continue;
      }
      throw err;
    }
  }
}

function onRxData(msg) {
  const rx = state.rx;
  rx.lastSeen = Date.now();

  if (msg instanceof ArrayBuffer || ArrayBuffer.isView(msg)) {
    const act = rx.active;
    if (!act || act.held) return; // paused: this was still on its way
    const buf = msg instanceof ArrayBuffer ? msg : msg.buffer.slice(msg.byteOffset, msg.byteOffset + msg.byteLength);
    act.received += buf.byteLength;
    if (act.cancelled) return;
    storeChunk(act, buf);
    const now = Date.now();
    if (!act._lastPaint || now - act._lastPaint > 100 || act.received >= act.size) {
      act._lastPaint = now;
      updateRxProgress(act);
      if (act.received < act.size) progressNote(act, 'file-' + act.uid, act.received, act.size, 'Receiving {file}', { file: act.name }, 'browse');
    }
    return;
  }

  if (!msg || typeof msg !== 'object') return;

  switch (msg.t) {
    case 'welcome': {
      if (rx.reconnecting || rx.asking) toast(t('Reconnected'));
      else if (!rx.token && !rx.fresh) celebrateCode(state.code);
      rx.token = String(msg.token || '');
      rx.reconnecting = false;
      rx.asking = false;
      rx.fresh = false;
      rx.pair = null;
      if (compareVersions(/^\d+(\.\d+)*$/.test(msg.version) ? msg.version : '0', '0.2.93') < 0) rx.conn.send(myProfile()); // it did not wait for the name
      rx.hostCanTake = /^\d+(\.\d+)*$/.test(msg.version) && compareVersions(msg.version, '0.2.66') >= 0;
      rx.hostHasSeveral = rx.hostCanTake && compareVersions(msg.version, '0.8') >= 0;
      rx.hostHasThanks = rx.hostCanTake && compareVersions(msg.version, THANKS_SINCE) >= 0;
      rx.hostHasPreviews = rx.hostCanTake && compareVersions(msg.version, '0.2.68') >= 0;
      rx.hostHasVoice = rx.hostCanTake && compareVersions(msg.version, '0.2.78') >= 0;
      rx.hostHasExtras = rx.hostCanTake && compareVersions(msg.version, EXTRAS_SINCE) >= 0;
      rx.hostHasSpeed = rx.hostCanTake && compareVersions(msg.version, '0.2.79') >= 0;
      rx.hostHasSums = rx.hostCanTake && compareVersions(msg.version, SUMS_SINCE) >= 0;
      askSumsAgain();
      $('btn-speed-rx').hidden = !rx.hostHasSpeed;
      $('rx-add').hidden = !rx.hostCanTake;
      $('btn-camera-rx').hidden = !canUseCamera();
      $('btn-paste-rx').hidden = !canPasteButton();
      sendOffers();
      shareThumbs();
      claimRoom();
      startHeartbeat();
      requestWakeLock();
      refreshChatButtons();
      refreshAlbum();
      refreshBoard();
      noteRoomNetwork(rx.conn);
      verifySender(rx.conn).catch(() => {});
      for (const uid of rx.held.keys()) tellHeld(uid);
      break;
    }
    case 'pull':
    case 'pull-ack':
    case 'pull-cancel': {
      onPull(rx.conn, msg);
      break;
    }
    case 'profile': {
      takeProfile(rx.conn, msg);
      if (currentScreen() === 'chat') renderChat();
      break;
    }
    case 'thanks': {
      showThanks(msg.who);
      break;
    }
    case 'speed':
    case 'speed-back': {
      onSpeed(rx.conn, msg);
      break;
    }
    case 'hold': {
      pauseRxFile(msg.uid);
      break;
    }
    case 'go-on': {
      resumeRxFile(msg.uid);
      break;
    }
    case 'sum-get': {
      answerSum(rx.conn, msg.uid);
      break;
    }
    case 'sum': {
      takeSum(msg);
      break;
    }
    case 'sum-ok': {
      noteSumOk(rx.conn, msg);
      break;
    }
    case 'got': {
      onGot(rx.conn, msg.uid);
      break;
    }
    case 'thumb': {
      takeRoomThumb(msg);
      break;
    }
    case 'range': {
      onRange(rx.conn, msg);
      break;
    }
    case 'range-data': {
      onRangeData(rx.conn, msg);
      break;
    }
    case 'challenge': {
      answerChallenge(rx.conn, msg);
      break;
    }
    case 'trusted': {
      onSenderProof(rx.conn, msg).catch(() => {});
      break;
    }
    case 'trust': {
      onTrustOffer(msg);
      break;
    }
    case 'ask': {
      rx.reconnecting = false;
      rx.asking = true;
      startHeartbeat();
      setBrowseStatus(t('Waiting for the sender to keep sharing with this device\u2026'));
      refreshChatButtons();
      break;
    }
    case 'bye': {
      rx.token = ''; // the room is closing for good
      forgetRoom();
      break;
    }
    case 'chat': {
      receiveChat(Array.isArray(msg.list) ? msg.list : [msg.msg], Array.isArray(msg.list));
      break;
    }
    case 'reacts': {
      takeReacts(msg);
      break;
    }
    case 'draw': {
      takeDraw(msg);
      break;
    }
    case 'board': {
      takeBoard(msg);
      break;
    }
    case 'join-pin': {
      rx.reconnecting = false; // the sender wants a fresh approval
      showJoinWaitOverlay(state.code, msg.pin);
      break;
    }
    case 'manifest': {
      hideJoinWaitOverlay();
      setBrowseStatus('');
      const others = () => rx.files.filter((f) => !f.own).length;
      const prevCount = others();
      rx.files = keepPicked(rx.files, (Array.isArray(msg.files) ? msg.files : []).map((f) => ({ ...f, note: cleanNote(f.note), taken: countOf(f.at), ...takeLife(f) })));
      rx.people = (Array.isArray(msg.people) ? msg.people : []).filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string');
      rx.texts = (Array.isArray(msg.texts) ? msg.texts : []).filter((x) => x && typeof x.text === 'string');
      rx.queue = rx.queue.filter((q) => rx.files.some((f) => f.uid === q.uid));
      if (rx.waiting !== null && !rx.files.some((f) => f.uid === rx.waiting)) rx.waiting = null;
      if (rx.partial && !rx.files.some((f) => f.uid === rx.partial.uid && f.size === rx.partial.size)) dropPartial(); // it may have been renamed
      for (const [uid, act] of [...rx.held]) if (!rx.files.some((f) => f.uid === uid && f.size === act.size)) dropHeld(uid);
      const firstDrop = !rx.dropAnimated && prevCount === 0 && others() > 0;
      if (state.settings.notifyFiles && prevCount > 0 && others() > prevCount) {
        const added = others() - prevCount;
        const text = added === 1 ? t('1 new file in the room') : t('{n} new files in the room', { n: added });
        toast(text);
        showSystemNotification(t('New files in DropNet'), { body: text, tag: 'dropnet-new-files' });
      }
      rx.deviceCount = msg.devices || rx.deviceCount;
      $('browse-devices').textContent =
        rx.deviceCount === 1 ? t('1 device in the room') : t('{n} devices in the room', { n: rx.deviceCount });
      renderChips('rx-chips', rx.files, rx.filter);
      renderRxList();
      if (firstDrop) {
        rx.dropAnimated = true;
        spawnRipple('top');
        animateFilesDropIn();
        playArrivalSound();
        haptic([14, 35, 22]);
      }
      takePiece();
      autoSaveTrusted();
      pumpQueue();
      break;
    }
    case 'file-start': {
      const manual = !!(rx.pendingManual && rx.pendingManual.has(msg.uid));
      if (rx.pendingManual) rx.pendingManual.delete(msg.uid);
      rx.waiting = null;
      const part = partialOf(msg.uid);
      if (part && part.size === msg.size && msg.offset === part.received) {
        if (rx.partial === part) rx.partial = null;
        rx.held.delete(msg.uid);
        part.held = false;
        part.name = msg.name;
        rx.active = part;
        part.startedAt = Date.now();
        part.base = part.received;
        part.cancelled = rx.cancelling === msg.uid;
        if (part.cancelled) discardDiskFile(part);
      } else {
        dropPartial();
        dropHeld(msg.uid);
        rx.active = { uid: msg.uid, name: msg.name, mime: msg.mime, size: msg.size, parts: [], received: 0, startedAt: Date.now(), manual,
          cancelled: rx.cancelling === msg.uid };
        if (!rx.active.cancelled) openDiskFile(rx.active);
      }
      renderRxList();
      updateRxProgress(rx.active);
      break;
    }
    case 'file-end': {
      if (rx.active && rx.active.held) { holdRxFile(rx.active); pumpQueue(); } else if (rx.active) finishRxFile(rx.active);
      break;
    }
    case 'file-cancel': {
      const act = rx.active && rx.active.uid === msg.uid ? rx.active : null;
      if (!act && rx.waiting !== msg.uid) break;
      if (act && act.held && !act.cancelled) { holdRxFile(act); pumpQueue(); break; }
      const mine = rx.cancelling === msg.uid;
      if (act) discardDiskFile(act);
      endRxFile(msg.uid);
      if (!mine) {
        const plain = msg.reason === 'sender' ? t('The sender cancelled the transfer') : msg.reason === 'taken' ? t('Someone else is picking up this file') : '';
        if (plain) toast(plain);
        else pickUpFailed(msg.uid, t('The other device could not read the file. It may have been moved or deleted there.'));
        notifyHidden('transfers', plain || t('Transfer failed - try again'), nameOf(msg.uid), 'file-' + msg.uid, 'browse');
      }
      break;
    }
    case 'locked':
    case 'declined': {
      if (state.rx.conn) state.rx.conn._declined = true;
      Main.stopPeer();
      resetReceiver();
      showScreen('pick');
      setPickStatus(t(msg.t === 'locked' ? 'This room is locked' : 'Declined by the sender - ask them to accept your device'), true);
      break;
    }
  }
}
