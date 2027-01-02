/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Sender: the room, join requests and sending.

'use strict';

/* HOST: NETWORK */

function openHostPeer(code) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(PEER_PREFIX + code, { debug: 0, config: PEER_CONFIG });
    state.peer = peer;
    const timer = setTimeout(() => {
      peer.destroy();
      reject({ type: 'network', message: t('Timed out reaching the room service') });
    }, 12000);
    peer.on('open', () => {
      clearTimeout(timer);
      resolve();
    });
    peer.on('connection', (conn) => onHostConnection(conn));
    peer.on('error', (err) => {
      clearTimeout(timer);
      if (err.type === 'unavailable-id' && !state.live) {
        peer.destroy();
        state.peer = null;
        reject(err);
      } else if (state.live && ['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) {
        /* devices already in the room stay connected; 'disconnected' below retries */
      } else if (!state.live) {
        clearTimeout(timer);
        peer.destroy();
        state.peer = null;
        reject(err);
      } else {
        toast(describePeerError(err));
      }
    });
    peer.on('disconnected', () => setTimeout(() => reviveHostPeer(peer), 1500));
  });
}

// Keeps the room code reachable after the phone slept or the network changed.
function reviveHostPeer(peer) {
  if (!peer || state.peer !== peer || peer.destroyed || !peer.disconnected) return;
  try { peer.reconnect(); } catch (err) { /* the next 'disconnected' retries */ }
}

// Android also runs on laptops. Those have a mouse and no small screen; a tablet with a finger on it has not.
const isLaptop = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches && Math.max(screen.width, screen.height) >= 1100;

function platformInfo(ua = navigator.userAgent) {
  if (/iPhone/i.test(ua)) return { label: 'iPhone', icon: 'phone' };
  if (/iPad|Tablet/i.test(ua)) return { label: 'Tablet', icon: 'phone' };
  if (/CrOS/.test(ua)) return { label: 'Chromebook', icon: 'monitor' };
  if (/Googlebook/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua) && isLaptop())) return { label: 'Googlebook', icon: 'monitor' };
  if (/Android/i.test(ua)) return { label: 'Android', icon: 'phone' };
  if (/Windows/i.test(ua)) return { label: t('Windows PC'), icon: 'monitor' };
  if (/Macintosh|Mac OS/i.test(ua)) return { label: 'Mac', icon: 'monitor' };
  if (/Linux/i.test(ua)) return { label: t('Linux PC'), icon: 'monitor' };
  return { label: t('Device'), icon: 'monitor' };
}

// Says how DropNet was opened, without naming the browser.
function openedIn() {
  return isStandalone() ? 'Installed app' : 'Web page';
}

function makePin() {
  return String(1000 + randomInt(9000));
}

function joinInfoFromConn(conn) {
  const meta = (conn && (conn._intro || conn.metadata)) || {}; // before 0.2.93 it came with the call
  const plat = platformInfo();
  return {
    name: String(meta.name || t('A device')).slice(0, 40),
    platform: String(meta.platform || plat.label).slice(0, 40),
    browser: meta.browser === 'Installed app' ? 'Installed app' : 'Web page',
    icon: ['phone', 'monitor'].includes(meta.icon) ? meta.icon : plat.icon,
    at: new Date(),
  };
}

// A device says its name once it is connected. Nobody is asked about it before that.
function whenNamed(conn, then) {
  if (conn._intro || !supports(conn, '0.2.93')) { then(); return; }
  const once = () => {
    if (conn._named !== once) return;
    conn._named = null;
    if (state.live && conn.open) then();
  };
  conn._named = once;
  const wait = () => setTimeout(once, 4000);
  if (conn.open) wait(); else conn.on('open', wait);
}

function takeIntro(conn, msg) {
  const text = (x) => (typeof x === 'string' ? x.trim().slice(0, 40) : '');
  conn._intro = { name: text(msg.name), platform: text(msg.plat), icon: msg.icon, browser: msg.browser };
  if (conn._named) conn._named();
}

function enqueueJoinRequest(conn, token) {
  for (const r of [...state.joinRequests]) if (token && r.token === token) removeJoinRequest(r.conn);
  const req = { conn, info: joinInfoFromConn(conn), pin: makePin(), token: token || '', id: secureToken() };
  if (token) req.info.name = state.members.get(token).name;
  state.joinRequests.push(req);
  const sendPin = () => {
    try { if (conn.open) conn.send(req.token && supports(conn, '0.2.62') ? { t: 'ask' } : { t: 'join-pin', pin: req.pin }); } catch (err) { /* ignore */ }
    showNextJoinRequest();
  };
  if (conn.open) sendPin();
  else conn.on('open', sendPin);
}

function removeJoinRequest(conn) {
  state.joinRequests = state.joinRequests.filter((r) => r.conn !== conn);
  if (state.activeJoinRequest && state.activeJoinRequest.conn === conn) {
    state.activeJoinRequest = null;
    closeNote('join');
    hideJoinRequestOverlay();
    if (state.live) showNextJoinRequest();
  }
}

function hideJoinRequestOverlay(opts) {
  const ov = $('join-request-overlay');
  if (!ov) return;
  const animate = !!(opts && opts.animate && motionOn());
  ov.classList.remove('open');
  if (animate) ov.classList.add('accepting');
  clearTimeout(ov._hideTimer);
  ov._hideTimer = setTimeout(() => {
    ov.classList.remove('accepting');
    if (!ov.classList.contains('open')) ov.hidden = true;
  }, animate ? 280 : 260);
}

function showNextJoinRequest() {
  if (!state.live || state.activeJoinRequest || !state.joinRequests.length) return;
  const req = state.joinRequests.find((r) => r.conn.open);
  if (!req) return;
  const ov = $('join-request-overlay');
  if (!ov) return;
  state.activeJoinRequest = req;
  closeBigQr();
  const back = !!req.token;
  if (back) {
    notifyHidden('transfers', t('Keep sharing with {name}?', { name: req.info.name }), t('This device was disconnected and is back'), 'join', 'drop', {
      requireInteraction: true,
      data: { screen: 'drop', request: req.id },
      actions: [{ action: 'keep', title: t('Keep sharing') }, { action: 'stop', title: t('Stop sharing') }],
    });
  } else {
    notifyHidden('transfers', 'DropNet', t('{name} wants to join', { name: req.info.name }), 'join', 'drop');
  }
  $('join-request-title').textContent = back ? t('Keep sharing with {name}?', { name: req.info.name }) : t('Device wants to join');
  $('join-request-note').hidden = back;
  $('join-info-pin').parentElement.hidden = back && supports(req.conn, '0.2.62');
  $('btn-join-accept').textContent = t(back ? 'Keep sharing' : 'Accept');
  $('btn-join-decline').textContent = t(back ? 'Stop sharing' : 'Decline');
  clearTimeout(ov._hideTimer);
  ov.classList.remove('accepting');
  $('join-request-icon').innerHTML = icon(req.info.icon);
  $('join-trust').hidden = back || !!(req.conn._pair && req.conn._pair.admit) || !trustAvailable() || !supports(req.conn, '0.2.65');
  $('join-trust-check').checked = false;
  $('join-request-name').textContent = req.info.name;
  $('join-request-sub').textContent = t(back ? 'This device was disconnected and is back' : 'Wants to join this room and see your files');
  $('join-request-time').textContent = req.info.at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  $('join-info-device').textContent = req.info.platform;
  $('join-info-browser').textContent = t(req.info.browser);
  const count = state.files.length;
  const bytes = state.files.reduce((sum, f) => sum + (f.size || 0), 0);
  $('join-info-files').textContent = count
    ? `${count} ${t(count === 1 ? 'file' : 'files')} \u00b7 ${formatSize(bytes)}`
    : t(state.texts.length ? 'Text and links' : 'No files');
  const pinEl = $('join-info-pin');
  if (pinEl) pinEl.textContent = req.pin || '----';
  ov.hidden = false;
  ov.classList.remove('open');
  void ov.offsetWidth;
  requestAnimationFrame(() => ov.classList.add('open'));
}

function dismissJoinRequest(opts) {
  const req = state.activeJoinRequest;
  state.activeJoinRequest = null;
  state.joinRequests = state.joinRequests.filter((r) => r !== req);
  closeNote('join');
  hideJoinRequestOverlay(opts);
  if (state.live) showNextJoinRequest();
}

function acceptJoinRequest() {
  const req = state.activeJoinRequest;
  if (!req) return;
  const { conn, info } = req;
  unlockAudio();
  dismissJoinRequest({ animate: true });
  const back = !!req.token && state.members.has(req.token);
  const trust = !$('join-trust').hidden && $('join-trust-check').checked;
  admit(conn, info.name, back ? req.token : '');
  if (trust && conn.open) offerTrust(conn, info.name);
  highlightPairedDevice(conn.peer);
  greetDevice(shownName(conn._memberId, info.name), !back && state.devices.size === 1, lookOf(conn._memberId, info.name));
  if (!trust) toast(t(back ? '{name} reconnected' : '{name} joined', { name: shownName(conn._memberId, info.name) }));
}

function declineJoinRequest() {
  const req = state.activeJoinRequest;
  if (!req) return;
  const { conn, info } = req;
  if (req.token) state.members.delete(req.token);
  dismissJoinRequest();
  renderDevices();
  try { conn.send({ t: 'declined' }); } catch (err) { /* ignore */ }
  setTimeout(() => { try { conn.close(); } catch (err) { /* ignore */ } }, 150);
  toast(t('Declined {name}', { name: info.name }));
}

function refreshLock() {
  setWord('btn-lock', t(state.locked ? 'Unlock room' : 'Lock room'));
  $('btn-lock').classList.toggle('filled', state.locked);
}

// Lets a device into the room. A returning device keeps its token, name and chat history.
function admit(conn, name, oldToken) {
  const token = oldToken || secureToken();
  const { device } = conn._profile || { device: String((conn.metadata || {}).device || '').slice(0, 40) };
  const member = state.members.get(token) || { name: freeName(name, device, token), joinedAt: Date.now(), id: secureToken().slice(0, 12) };
  const previous = member.conn;
  member.conn = conn;
  member.away = false;
  member.file = '';
  clearTimeout(member.timer);
  state.members.set(token, member);
  if (previous && previous !== conn) {
    state.conns.delete(previous.peer);
    state.devices.delete(previous.peer);
    state.sendStatus.delete(previous.peer);
    try { previous.close(); } catch (err) { /* already gone */ }
  }
  conn._token = token;
  conn._memberId = member.id;
  if (conn._pair) member.pairId = conn._pair.id;
  if (conn._profile && conn._profile.look) member.look = conn._profile.look;
  state.conns.set(conn.peer, conn);
  state.devices.set(conn.peer, member.name);
  renderDevices();
  broadcastManifest(conn);
  if (!conn.open) return;
  if (supports(conn, '0.2.61')) conn.send({ t: 'welcome', token, version: VERSION });
  conn.send(manifestMessage(conn));
  if (supports(conn, '0.2.61')) {
    conn.send({ t: 'chat', list: state.chat.filter((x) => x.at >= member.joinedAt).map((x) => ({ ...chatFor(conn, x, false), own: x.by === token })) });
    for (const x of state.chat) if (x.reacts && x.reacts.length) sendReacts(conn, x);
    sendBoard(conn);
  }
  if (supports(conn, '0.2.81')) conn.send(myProfile());
  shareThumbs();
  noteRoomNetwork(conn);
}

const deviceBox = (peerId) => [...document.querySelectorAll('#live-devices .live-device-card')].find((x) => x.dataset.peer === peerId)?.getBoundingClientRect();

// It closed the room over there. The connection ends by itself.
function sayGoodbye(conn) {
  const member = memberOf(conn);
  state.members.delete(conn._token);
  if (!state.live || !member || member.conn !== conn) return;
  const name = shownName(member.id, member.name);
  showLeaving(name, deviceBox(conn.peer), false, member.look || guessWho(member.name));
  toast(t('{name} left', { name }));
}

// The device dropped out without leaving. Short hiccups pass silently; after that the sender is told.
function onDeviceLost(conn, file) {
  const member = state.members.get(conn._token);
  if (!state.live || !member || member.conn !== conn || member.away) return;
  member.file = file;
  clearTimeout(member.timer);
  const tell = () => {
    if (!state.live || member.conn !== conn || state.members.get(conn._token) !== member) return;
    member.away = true;
    const text = t('{name} has disconnected', { name: shownName(member.id, member.name) });
    showLeaving(shownName(member.id, member.name), deviceBox(conn.peer), false, member.look || guessWho(member.name));
    toast(member.file ? t('{name} has disconnected. The transfer carries on when it is back.', { name: shownName(member.id, member.name) }) : text);
    notifyHidden('transfers', text, member.file ? `${member.file} \u00b7 ${t('Paused')}` : t('Disconnected'), 'device-' + conn._token.slice(0, 12), 'drop');
    if (!supports(conn, '0.2.61')) state.members.delete(conn._token); // older versions cannot come back by themselves
    renderDevices();
  };
  // A silent device already used up its grace period in watchDevices().
  if (conn._silent) tell();
  else member.timer = setTimeout(tell, AWAY_GRACE_MS);
}

// The app was closed and reopened before anyone noticed it had gone.
function markAway(member) {
  if (member.away) return;
  clearTimeout(member.timer);
  member.away = true;
  const old = member.conn;
  const st = old && state.sendStatus.get(old.peer);
  if (st && !st.done) member.file = st.name;
  try { if (old) old.close(); } catch (err) { /* already gone */ }
  if (old) { state.conns.delete(old.peer); state.devices.delete(old.peer); state.sendStatus.delete(old.peer); }
  renderDevices();
}

// Notices devices that went quiet: a sleeping phone never says goodbye.
let watchLast = 0;
function watchDevices() {
  const now = Date.now();
  const slept = now - watchLast > PING_MS * 2;
  watchLast = now;
  for (const conn of [...state.conns.values()]) {
    if (!supports(conn, '0.2.61')) continue;
    if (slept || !conn._seen) { conn._seen = now; continue; }
    if (now - conn._seen < AWAY_GRACE_MS + LOST_MS) continue;
    conn._silent = true;
    try { conn.close(); } catch (err) { /* already gone */ }
  }
}

function secureToken() {
  return [...crypto.getRandomValues(new Uint8Array(24))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function refuse(conn, how) {
  const say = () => {
    try { conn.send({ t: how }); } catch (err) { /* ignore */ }
    setTimeout(() => { try { conn.close(); } catch (err) { /* ignore */ } }, 300);
  };
  if (conn.open) say(); else conn.on('open', say);
}

function onHostConnection(conn) {
  watchJoin(conn);
  // A returning device proves itself over the encrypted channel; everyone else needs approval.
  let waiting = !!(conn.metadata && conn.metadata.rejoin);
  const ask = () => { if (waiting) { waiting = false; if (state.live) newcomer(); } };
  const newcomer = () => {
    if (state.locked) { refuse(conn, supports(conn, '0.2.65') ? 'locked' : 'declined'); return; }
    if (conn.metadata && conn.metadata.trust && trustAvailable()) challengeDevice(conn, () => whenNamed(conn, () => enqueueJoinRequest(conn)));
    else whenNamed(conn, () => enqueueJoinRequest(conn));
  };
  if (waiting) setTimeout(ask, 10000);
  else newcomer();
  conn.on('data', (msg) => {
    if (waiting && msg && msg.t === 'rejoin') {
      const member = typeof msg.token === 'string' ? state.members.get(msg.token) : null;
      if (!member || !state.live) { ask(); return; }
      waiting = false;
      if (member.away || msg.fresh) {
        markAway(member);
        enqueueJoinRequest(conn, msg.token);
        return;
      }
      admit(conn, member.name, msg.token);
      toast(t('{name} reconnected', { name: shownName(member.id, member.name) }));
      return;
    }
    conn._seen = Date.now();
    if (conn._relay && onRelayData(conn, msg)) return;
    if (msg && msg.t === 'proof' && conn._onProof) { conn._onProof(msg); conn._onProof = null; }
    if (msg && msg.t === 'profile') {
      takeProfile(conn, msg);
      if (!conn._intro) takeIntro(conn, msg);
      return;
    }
    if (msg && msg.t === 'ping' && conn.open) conn.send({ t: 'pong' });
    if (!msg || !state.live || !state.conns.has(conn.peer)) return;
    if (msg.t === 'get') queueFile(conn, msg.uid, msg.offset);
    if (msg.t === 'got') onGot(conn, msg.uid);
    if (msg.t === 'thanks') takeThanks(conn, msg);
    if (msg.t === 'trust-yes' || msg.t === 'trust-no') onTrustAnswer(conn, msg.t === 'trust-yes');
    if (msg.t === 'speed' || msg.t === 'speed-back') onSpeed(conn, msg);
    if (msg.t === 'voice-get') sendVoiceTo(conn, msg.id);
    if (msg.t === 'inbox' && conn._pair) rememberInbox(conn._pair, msg.inbox);
    if (msg.t === 'verify') answerVerify(conn, msg).catch(() => {});
    if (msg.t === 'range') onRange(conn, msg);
    if (msg.t === 'range-data') onRangeData(conn, msg);
    if (msg.t === 'offer') takeOffers(conn, msg.files);
    if (msg.t === 'thumb') takeGuestThumb(conn, msg);
    if (msg.t === 'leave') sayGoodbye(conn);
    if (msg.t === 'chat') hostChat(conn, msg.msg);
    if (msg.t === 'react' && memberOf(conn)) hostReact(idOf(conn), msg.id, msg.e);
    if (msg.t === 'draw') hostDraw(conn, msg);
    if (msg.t === 'cancel') cancelJobs(conn, msg.uid);
    if (msg.t === 'held') noteHeld(conn, msg);
    if (msg.t === 'total') noteTotal(conn, msg);
    if (msg.t === 'sum-get') answerSum(conn, msg.uid);
    if (msg.t === 'sum') passSum(conn, msg);
    if (msg.t === 'sum-ok') noteSumOk(conn, msg);
  });
  const bye = () => {
    waiting = false;
    removeJoinRequest(conn);
    const known = state.conns.get(conn.peer) === conn;
    const st = state.sendStatus.get(conn.peer);
    state.conns.delete(conn.peer);
    state.devices.delete(conn.peer);
    state.sendStatus.delete(conn.peer);
    if (st && !st.done) closeNote(`sent-${conn.peer}-${st.uid}`);
    const member = memberOf(conn);
    if (conn._memberId && (!member || member.conn === conn)) dropOffers(conn._memberId);
    if (known && state.live) setTimeout(() => { if (state.live) broadcastManifest(); }, 0); // the list of people changed
    if (known) onDeviceLost(conn, st && !st.done ? st.name : '');
    renderDevices();
  };
  conn.on('close', bye);
  conn.on('error', bye);
}

function manifestMessage(conn) {
  return { t: 'manifest', files: manifestFor(conn), texts: state.texts.filter((x) => meantFor(x, idOf(conn))).map((x) => ({ uid: x.uid, text: x.text })), devices: state.devices.size, people: peopleFor(conn) };
}

function broadcastManifest(except) {
  for (const conn of state.conns.values()) {
    if (conn.open && conn !== except) conn.send(manifestMessage(conn));
  }
  shareThumbs();
  refreshHostReceiver();
  renderDropList();
}

// The QR code is there until someone has joined, or as the user last chose.
function refreshQr() {
  const open = state.qrOpen === null ? !state.members.size : state.qrOpen;
  $('live-qr-box').hidden = !open;
  $('btn-qr').textContent = t(open ? 'Hide QR code' : 'Show QR code');
  $('btn-qr').setAttribute('aria-expanded', String(open));
}

function renderDevices() {
  renderNearby();
  refreshQr();
  refreshRoomBar();
  const el = $('live-devices');
  const entries = [...state.devices.entries()];
  const away = [...state.members.entries()].filter(([, x]) => x.away);
  if (!entries.length && !away.length) {
    el.innerHTML = '<span class="footnote">Waiting\u2026</span>';
    return;
  }
  el.innerHTML = entries.map(([peerId, name]) => {
    const st = state.sendStatus && state.sendStatus.get(peerId);
    let status = '';
    if (st) {
      const { pct, eta, speed, received, total } = transferStats({ received: st.sent, size: st.total, startedAt: st.startedAt, base: st.base });
      const etaText = st.done ? t('done') : (eta ? `${formatSpeed(speed)} \u00b7 ${formatEta(eta)}` : t('sending\u2026'));
      const width = st.done ? 100 : Math.max(pct, 2);
      const canCancel = !st.done && supports(state.conns.get(peerId), '0.2.60');
      const indeterminate = !st.done && pct < 2;
      status = `<div class="live-device-status">${escapeHtml(st.name)} \u00b7 ${formatSize(received)} / ${formatSize(total)} \u00b7 ${escapeHtml(etaText)}</div>
        <div class="progress live-device-progress${indeterminate ? ' is-indeterminate' : ''}${isSnailOf(state.conns.get(peerId), st.uid) ? ' is-snail' : ''}" aria-label="${t('sending…')}"><div class="progress-fill" style="width:${width}%"></div></div>
        ${canCancel && total >= PAUSE_FROM && supports(state.conns.get(peerId), '0.2.96') ? `<button class="file-btn live-device-pause">${t('Pause')}</button>` : ''}
        ${canCancel ? `<button class="file-btn live-device-cancel">${t('Cancel')}</button>` : ''}`;
    }
    return `<div class="live-device-card" data-peer="${escapeHtml(peerId)}"><span class="live-device-pill"></span>${(state.conns.get(peerId) || {})._total ? totalBox() : ''}${status}</div>`;
  }).join('');
  const pills = el.querySelectorAll('.live-device-pill');
  entries.forEach(([peerId, name], i) => { if (pills[i]) showWho(pills[i], idOf(state.conns.get(peerId) || {}), name); });
  entries.forEach(([peerId], i) => {
    if ((state.conns.get(peerId) || {})._network !== 'other' || !pills[i]) return;
    const note = document.createElement('span');
    note.className = 'footnote net-label';
    note.textContent = t('Another network');
    pills[i].after(note);
  });
  el.querySelectorAll('.live-device-card').forEach((card, i) => {
    addRing(card, state.conns.get(entries[i][0]), entries[i][1]);
    const btn = card.querySelector('.live-device-cancel');
    if (btn) btn.onclick = () => { btn.disabled = true; Main.onCancelSend(entries[i][0]); };
    const conn = state.conns.get(entries[i][0]);
    const st = state.sendStatus.get(entries[i][0]);
    const pause = card.querySelector('.live-device-pause');
    if (pause) pause.onclick = () => { pause.disabled = true; if (conn.open) conn.send({ t: 'hold', uid: st.uid }); };
    if (st) card._uid = st.uid;
    if (conn && conn._total) paintTotal(card.querySelector('.total'), conn._total);
    for (const [uid, got] of (conn && conn._held) || []) {
      const file = shareByUid(uid) || state.guestFiles.find((f) => f.uid === uid);
      if (!file) continue;
      const line = document.createElement('div');
      line.className = 'live-device-held';
      const text = document.createElement('span');
      text.textContent = `${file.name} \u00b7 ${t('Paused')} \u00b7 ${formatSize(got)} / ${formatSize(file.size)}`;
      const go = document.createElement('button');
      go.className = 'file-btn';
      go.textContent = t('Resume');
      go.setAttribute('aria-label', `${t('Resume')}: ${file.name}`);
      go.onclick = () => { go.disabled = true; if (conn.open) conn.send({ t: 'go-on', uid }); };
      line.append(text, go);
      card.appendChild(line);
    }
  });
  for (const [token, member] of away) {
    const card = document.createElement('div');
    card.className = 'live-device-card away';
    card.innerHTML = `<span class="live-device-pill"></span><div class="live-device-status"></div>
      <button class="file-btn live-device-cancel">${t('Remove')}</button>`;
    showWho(card.querySelector('.live-device-pill'), member.id, member.name);
    card.querySelector('.live-device-status').textContent = t('Disconnected') + (member.file ? ` \u00b7 ${member.file} \u00b7 ${t('Paused')}` : '');
    card.querySelector('button').onclick = () => {
      const req = state.activeJoinRequest;
      if (req && req.token === token) { declineJoinRequest(); return; }
      state.members.delete(token);
      renderDevices();
    };
    el.appendChild(card);
  }
}

// Updates a running transfer without rebuilding the card, so its Cancel button stays clickable.
function paintSendProgress(peerId) {
  const st = state.sendStatus.get(peerId);
  const card = [...document.querySelectorAll('.live-device-card')].find((c) => c.dataset.peer === peerId);
  const text = card && card.querySelector('.live-device-status');
  if (!st || !text || card._uid !== st.uid) return false;
  const { pct, eta, speed, received, total } = transferStats({ received: st.sent, size: st.total, startedAt: st.startedAt, base: st.base });
  text.textContent = `${st.name} \u00b7 ${formatSize(received)} / ${formatSize(total)} \u00b7 ${eta ? `${formatSpeed(speed)} \u00b7 ${formatEta(eta)}` : t('sending\u2026')}`;
  card.querySelector('.live-device-progress').classList.toggle('is-indeterminate', pct < 2);
  card.querySelector('.live-device-progress .progress-fill').style.width = Math.max(pct, 2) + '%';
  paintRing(card, state.conns.get(peerId));
  return true;
}

function supports(conn, needed) {
  const version = String((conn && conn.metadata && conn.metadata.version) || '0');
  return /^\d+(\.\d+)*$/.test(version) && compareVersions(version, needed) >= 0;
}

function updateSendStatus(conn, uid, sent, total, startedAt, done) {
  const peer = conn && conn.peer;
  if (!peer) return;
  state.sendStatus = state.sendStatus || new Map();
  const prev = state.sendStatus.get(peer) || {};
  const now = Date.now();
  if (!done && prev.uid === uid && prev._lastPaint && (now - prev._lastPaint) < 100) {
    prev.sent = sent; prev.total = total; prev.startedAt = startedAt || prev.startedAt || Date.now();
    state.sendStatus.set(peer, prev);
    return;
  }
  const name = (shareByUid(uid) || state.guestFiles.find((f) => f.uid === uid) || {}).name || prev.name || 'file';
  const base = prev.uid === uid && prev.startedAt === startedAt ? prev.base : sent;
  state.sendStatus.set(peer, { step: prev.uid === uid ? prev.step : undefined, uid, name, sent, total, base, startedAt: startedAt || prev.startedAt || Date.now(), done: !!done, _lastPaint: now });
  if (isGuest()) { paintOfferProgress(uid); return; }
  if (!done && paintSendProgress(peer)) return;
  renderDevices();
  const card = [...document.querySelectorAll('.live-device-card')].find((c) => c.dataset.peer === peer);
  if (card && !done) card._uid = uid;
}

function updateSendProgress(conn, uid, sent, total, startedAt) {
  updateSendStatus(conn, uid, sent, total, startedAt, false);
  const st = state.sendStatus.get(conn.peer);
  if (st) progressNote(st, `sent-${conn.peer}-${uid}`, sent, total, 'Sending {file} to {name}', { file: st.name, name: sendName(conn) }, 'drop');
}

// One file at a time per device: chunks carry no file id, so they must never interleave.
function queueFile(conn, uid, offset, windowed) {
  conn._jobs = conn._jobs || [];
  if (conn._held && conn._held.delete(uid) && !isGuest()) renderDevices(); // it goes on
  const job = { uid, cancelled: false, offset: Number.isSafeInteger(offset) && offset > 0 ? offset : 0, windowed: !!windowed };
  job.acked = job.offset;
  conn._jobs.push(job);
  conn._serving = (conn._serving || Promise.resolve())
    .then(() => serveFile(conn, job))
    .catch(() => { stopFile(conn, uid, 'error'); })
    .then(() => { conn._jobs = conn._jobs.filter((j) => j !== job); });
}

// The other side paused one of the files, or let go of it (got is -1).
function noteHeld(conn, { uid, got }) {
  conn._held = conn._held || new Map();
  const file = shareByUid(uid) || state.guestFiles.find((f) => f.uid === uid);
  if (file && Number.isFinite(got) && got >= 0) { if (!conn._held.has(uid)) countNapOf(conn, uid); conn._held.set(uid, got); }
  else conn._held.delete(uid);
  renderDevices();
}

function stopFile(conn, uid, reason) {
  try { if (conn.open) conn.send({ t: 'file-cancel', uid, reason }); } catch (err) { /* ignore */ }
  closeNote(`sent-${conn.peer}-${uid}`);
  state.sendStatus.delete(conn.peer);
  if (isGuest()) paintOfferProgress(uid);
  else renderDevices();
}

function sendName(conn) {
  if (isGuest()) return shownName(HOST_ID, (state.rx.people.find((p) => p.id === HOST_ID) || {}).name || '');
  return shownName(idOf(conn), state.devices.get(conn.peer) || '');
}

function finishSendStatus(conn, uid, entry, startedAt, who, passed) {
  noteSent(conn, entry, startedAt, who);
  noteTakenBy(entry, who || sendName(conn));
  if (entry.file) addHistory('out', entry.name, entry.size, who || sendName(conn)); // not files we only pass on
  if (entry.file && !passed) countWith(pairOf(conn), 'out', entry.size);
  updateSendStatus(conn, uid, entry.size, entry.size, startedAt, true);
  notifyHidden('transfers', 'DropNet', t('{file} was sent to {name}', { file: entry.name, name: sendName(conn) }), `sent-${conn.peer}-${uid}`, 'drop');
  setTimeout(() => {
    const st = state.sendStatus && state.sendStatus.get(conn.peer);
    if (st && st.uid === uid && st.done) { state.sendStatus.delete(conn.peer); renderDevices(); }
  }, 1800);
}

async function serveFile(conn, job) {
  const uid = job.uid;
  if (!conn.open) return;
  const guestFile = state.guestFiles.find((f) => f.uid === uid);
  if (guestFile && !job.cancelled && canSee(guestFile, idOf(conn))) {
    if (!claimOnce(conn, guestFile)) { stopFile(conn, uid, 'taken'); return; }
    await relayFile(conn, job, guestFile);
    if (!job.whole) releaseOnce(conn, guestFileNow(guestFile));
    return;
  }
  const entry = job.windowed ? state.offers.find((f) => f.uid === uid) : state.files.find((f) => f.uid === uid && canSee(f, idOf(conn)));
  if (!entry || job.cancelled) { stopFile(conn, uid, job.cancelled || 'gone'); return; }
  if (!job.windowed && !claimOnce(conn, entry)) { stopFile(conn, uid, 'taken'); return; }
  const startedAt = Date.now();
  let offset = job.offset <= entry.size ? job.offset : 0; // resume where the device left off
  conn.send({ t: 'file-start', uid, name: entry.name, mime: entry.mime, size: entry.size, offset });
  updateSendStatus(conn, uid, offset, entry.size, startedAt, false);
  let lastPaint = 0;
  const dc = conn.dataChannel;
  if (dc) {
    try { dc.bufferedAmountLowThreshold = LOW_WATER; } catch (err) { /* ignore */ }
    try { dc.binaryType = 'arraybuffer'; } catch (err) { /* ignore */ }
  }
  while (offset < entry.size) {
    if (!conn.open) break;
    const most = () => (Date.now() - ranges.servedAt < 3000 ? LOW_WATER : HIGH_WATER); // leave room for a film being watched
    for (;;) {
      const room = warmth(conn, most());
      if (!conn.open || !dc || dc.bufferedAmount <= room) break;
      await drain(dc, Math.min(LOW_WATER, room / 2));
    }
    while (conn.open && job.windowed && !job.cancelled && offset - job.acked > RELAY_WINDOW) await new Promise((r) => setTimeout(r, 20));
    while (conn.open && conn.bufferSize > 0) await new Promise((r) => setTimeout(r, 20));
    const end = Math.min(offset + CHUNK_SIZE, entry.size);
    const buf = await entry.file.slice(offset, end).arrayBuffer();
    if (!conn.open) break;
    if (job.cancelled) {
      if (!job.windowed) releaseOnce(conn, entry);
      stopFile(conn, uid, job.cancelled);
      if (job.cancelled === 'sender') toast(t('Transfer cancelled'));
      return;
    }
    conn.send(buf);
    offset = end;

    const now = Date.now();
    if (now - lastPaint >= 100 || offset >= entry.size) {
      updateSendProgress(conn, uid, offset, entry.size, startedAt);
      lastPaint = now;
      // Yield briefly so the progress bar can paint (important on mobile).
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  if (!conn.open) { entry.takenBy = ''; return; } // the device left, and its status went with it
  conn.send({ t: 'file-end', uid });
  finishSendStatus(conn, uid, entry, startedAt, job.who, job.passed);
  finishOnce(conn, uid, entry);
}

// How much may wait in this connection before more is added.
function warmth(conn, most) {
  const now = Date.now();
  if (!conn._bulkAt || now - conn._bulkAt > WARM_REST_MS) conn._warmFrom = now;
  conn._bulkAt = now;
  return now - conn._warmFrom < WARM_MS ? 0 : most;
}

function drain(dc, low = LOW_WATER) {
  return new Promise((resolve) => {
    if (!dc || dc.bufferedAmount <= low) { resolve(); return; }
    try { dc.bufferedAmountLowThreshold = low; } catch (err) { /* ignore */ }
    const done = () => {
      dc.removeEventListener?.('bufferedamountlow', done);
      if (dc.onbufferedamountlow === done) dc.onbufferedamountlow = null;
      resolve();
    };
    if (typeof dc.addEventListener === 'function') {
      dc.addEventListener('bufferedamountlow', done, { once: true });
      // Safety in case event is missed.
      setTimeout(done, 500);
    } else {
      const check = () => (dc.bufferedAmount <= low ? resolve() : setTimeout(check, 10));
      check();
    }
  });
}
