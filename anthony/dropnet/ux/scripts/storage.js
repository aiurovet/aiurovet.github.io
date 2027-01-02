/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Receiver: cancelling, saving to disk and finishing files.

'use strict';

/* RECEIVER: CANCEL AND STORAGE */

function cancelRxFile(uid) {
  const rx = state.rx;
  if (rx.held.has(uid)) {
    dropHeld(uid);
    rx.queue = rx.queue.filter((q) => q.uid !== uid);
    saveRoom();
    settleZip(uid);
    toast(t('Transfer cancelled'));
    renderRxList();
    return;
  }
  if (rx.queue.some((q) => q.uid === uid)) {
    rx.queue = rx.queue.filter((q) => q.uid !== uid);
    if (rx.partial && rx.partial.uid === uid) dropPartial();
    saveRoom();
    settleZip(uid);
    renderRxList();
    return;
  }
  const act = rx.active && rx.active.uid === uid ? rx.active : null;
  if ((!act && rx.waiting !== uid) || (act && act.finishing) || rx.cancelling === uid) return;
  rx.cancelling = uid;
  closeNote('file-' + uid);
  if (act) { act.cancelled = true; act.parts = []; discardDiskFile(act); }
  // The sender confirms with file-cancel; an older sender just finishes and the data is ignored.
  if (rx.conn && rx.conn.open) rx.conn.send({ t: 'cancel', uid });
  toast(t('Transfer cancelled'));
  renderRxList();
}

// Everything that has arrived is kept. The sender stops, and is later asked for the rest.
function pauseRxFile(uid) {
  const rx = state.rx;
  const act = rx.active && rx.active.uid === uid ? rx.active : null;
  if (!act || act.finishing || act.cancelled || act.held) return;
  act.held = true;
  closeNote('file-' + uid);
  if (act.disk) { // what is on its way to the disk is closed properly, so it is still there after a restart
    if (act.batchSize) flushDisk(act);
    act.disk = act.disk.then(() => closeSegment(act));
    act.disk.catch((err) => failDisk(act, err));
  }
  if (rx.conn && rx.conn.open) rx.conn.send({ t: 'cancel', uid });
  renderRxList();
}

// The sender has stopped, or is gone.
function holdRxFile(act) {
  const rx = state.rx;
  rx.held.set(act.uid, act);
  rx.active = null;
  if (rx.waiting === act.uid) rx.waiting = null;
  queueAgain(act);
  tellHeld(act.uid);
  saveRoom();
  renderRxList();
}

function resumeRxFile(uid) {
  const rx = state.rx;
  const act = rx.held.get(uid);
  if (!act || rx.queue.some((q) => q.uid === uid) || rx.waiting === uid) return;
  unlockAudio();
  countNap(act);
  rx.queue.push({ uid, manual: act.manual });
  renderRxList();
  pumpQueue();
}

// The sender's screen shows it as paused too, with a button to go on.
function tellHeld(uid) {
  const { conn, held } = state.rx;
  const act = held.get(uid);
  if (conn && conn.open) conn.send({ t: 'held', uid, got: act ? act.received : -1 });
}

function dropHeld(uid) {
  const { held } = state.rx;
  const act = held.get(uid);
  if (!act) return;
  held.delete(uid);
  discardDiskFile(act);
  tellHeld(uid);
}

function partialOf(uid) {
  const { partial, held } = state.rx;
  const act = partial && partial.uid === uid ? partial : held.get(uid);
  return act && !act.failed ? act : null;
}

function endRxFile(uid) {
  const rx = state.rx;
  rx.active = null;
  if (rx.waiting === uid) rx.waiting = null;
  if (rx.cancelling === uid) rx.cancelling = null;
  if (rx.pendingManual) rx.pendingManual.delete(uid);
  settleZip(uid); // failed or cancelled: carry on without it
  renderRxList();
  pumpQueue();
}

// Big files are written to the browser's private storage as they arrive, so they never fill memory.
// They are stored in pieces, because the browser keeps only pieces that were closed properly.
function openDiskFile(act) {
  if (act.size < DISK_MIN_SIZE || !canStream()) return;
  Object.assign(act, { batch: [], batchSize: 0, segs: [], saved: 0, writer: null, diskName: `${DISK_PREFIX}${Date.now()}-${randomInt(1e9)}` });
  act.disk = navigator.storage.getDirectory().then((root) => { act.root = root; });
  act.disk.catch((err) => failDisk(act, err));
}

async function writeDisk(act, blob) {
  if (act.cancelled) return;
  if (!act.writer) {
    act.handle = await act.root.getFileHandle(`${act.diskName}.${act.segs.length}`, { create: true });
    act.writer = await act.handle.createWritable();
    act.segSize = 0;
  }
  await act.writer.write(blob);
  act.segSize += blob.size;
  if (act.segSize >= DISK_SEGMENT) await closeSegment(act);
}

async function closeSegment(act) {
  if (!act.writer) return;
  const writer = act.writer;
  await writer.close();
  act.writer = null;
  act.segs.push(act.handle);
  act.saved += act.segSize;
  saveRoom();
}

function canStream() {
  return !!(navigator.storage && navigator.storage.getDirectory
    && window.FileSystemFileHandle && FileSystemFileHandle.prototype.createWritable);
}

function storeChunk(act, buf) {
  if (!act.disk) { act.parts.push(buf); return; }
  act.batch.push(buf);
  act.batchSize += buf.byteLength;
  if (act.batchSize >= DISK_BATCH) flushDisk(act);
}

function flushDisk(act) {
  const blob = new Blob(act.batch);
  act.batch = [];
  act.batchSize = 0;
  act.disk = act.disk.then(() => writeDisk(act, blob));
  act.disk.catch((err) => failDisk(act, err));
}

function whyNotKept(err) {
  return err && err.name === 'QuotaExceededError' ? t('There is not enough storage on this device. Free up some space, then try again.')
    : t('The transfer was interrupted. Check that both devices are still connected, then try again.');
}

function pickUpFailed(uid, why) {
  const { rx } = state;
  const file = rx.files.find((f) => f.uid === uid);
  if (!file) { toast(why, true); return; } // taken out of the room meanwhile
  if (keepFailed(uid, why)) return;
  failCard(t('Could not pick up {file}', { file: file.name }), why, () => {
    if (rx !== state.rx || !rx.files.some((f) => f.uid === uid) || rx.waiting === uid || (rx.active && rx.active.uid === uid)) return;
    if (!rx.queue.some((q) => q.uid === uid)) rx.queue.push({ uid, manual: true });
    renderRxList();
    pumpQueue();
  });
}

function failDisk(act, err) {
  act.failed = true;
  if (act.cancelled || state.rx.active !== act) return;
  cancelRxFile(act.uid);
  pickUpFailed(act.uid, whyNotKept(err));
}

function discardDiskFile(act) {
  if (!act.disk) return;
  act.cancelled = true;
  act.disk.catch(() => {})
    .then(() => act.writer && act.writer.abort())
    .catch(() => {})
    .then(() => removeDiskFile(act.diskName));
}

async function removeDiskFile(name) {
  try {
    const root = await navigator.storage.getDirectory();
    const mine = [];
    for await (const key of root.keys()) if (key.startsWith(name)) mine.push(key);
    for (const key of mine) await root.removeEntry(key).catch(() => {});
  } catch (err) { /* already gone */ }
}

async function sweepDiskFiles() {
  if (!canStream()) return;
  try {
    const root = await navigator.storage.getDirectory();
    for await (const name of root.keys()) {
      const made = name.startsWith(DISK_PREFIX) ? parseInt(name.slice(DISK_PREFIX.length), 10) : NaN;
      if (Date.now() - made > DISK_MAX_AGE_MS) await removeDiskFile(name);
    }
  } catch (err) { /* storage not available */ }
}

async function finishRxFile(act) {
  const rx = state.rx;
  noteRate(transferStats(act).speed, act.received - (act.base || 0), Date.now() - act.startedAt);
  if (act.cancelled) { endRxFile(act.uid); return; }
  act.finishing = true;
  let blob = null;
  try {
    if (act.received !== act.size) throw new Error('incomplete');
    const type = act.mime || 'application/octet-stream';
    if (act.disk) {
      if (act.batchSize) flushDisk(act);
      await act.disk;
      await closeSegment(act);
      blob = new Blob(await Promise.all(act.segs.map((h) => h.getFile())), { type });
      if (blob.size !== act.size) throw new Error('incomplete');
    } else {
      blob = new Blob(act.parts, { type });
    }
  } catch (err) {
    discardDiskFile(act);
    if (rx.active !== act) return;
    endRxFile(act.uid);
    pickUpFailed(act.uid, whyNotKept(err));
    notifyHidden('transfers', t('Transfer failed - try again'), act.name, 'file-' + act.uid, 'browse');
    return;
  }
  if (rx.active !== act) { if (act.diskName) removeDiskFile(act.diskName); return; } // left the room meanwhile
  const url = URL.createObjectURL(blob);
  const source = rx.files.find((f) => f.uid === act.uid) || {};
  const from = (state.live && source.ownerId ? shownName(source.ownerId, source.from) : source.from) || (state.live ? '' : sendName(rx.conn));
  addHistory('in', act.name, act.size, from, transferStats(act).speed);
  countWith(state.live ? pairOf(ownerConn(source)) : source.from ? null : pairOf(rx.conn), 'in', act.size, transferStats(act).speed);
  rx.saves.set(act.uid, { url, diskName: act.diskName, blob, name: act.name, from, at: Date.now() });
  if (source.uid) thanks.uids.push(source.uid);
  greetCat(act.name, act.mime);
  checkArrival(act.uid); // before 'got', after which the sender may let go of the file
  notifyHidden('transfers', 'DropNet', t('{name} has arrived', { name: act.name }), 'file-' + act.uid, 'browse');
  if (source.once && rx.conn && rx.conn.open) rx.conn.send({ t: 'got', uid: act.uid });
  if (source.uid) thumbAfterPickup(source, blob);
  noteLanded(source);
  if (settleZip(act.uid)) {
    // goes into the ZIP instead
  } else if (state.settings.autoDownload || act.manual) {
    triggerDownload(url, savedName(act.name, from));
    if (act.manual && !state.settings.autoDownload) toast(t('Download started'));
  }
  endRxFile(act.uid);
}

function dropPartial() {
  if (state.rx.partial) discardDiskFile(state.rx.partial);
  state.rx.partial = null;
}

function onRxLost(message) {
  const rx = state.rx;
  const canReturn = !!rx.token;
  if (!canReturn) keepPiece();
  const act = rx.active;
  rx.conn = null;
  rx.asking = false;
  stopHeartbeat();
  if (act) closeNote('file-' + act.uid);
  if (act && !act.finishing) {
    act.step = undefined;
    rx.active = null;
    if (canReturn && act.held) {
      rx.held.set(act.uid, act);
    } else if (canReturn && !act.cancelled) {
      dropPartial();
      rx.partial = act;
      rx.queue.unshift({ uid: act.uid, manual: act.manual });
    } else {
      discardDiskFile(act);
    }
  } else if (rx.waiting !== null && rx.waiting !== rx.cancelling && canReturn) {
    rx.queue.unshift({ uid: rx.waiting, manual: true });
  }
  rx.waiting = null;
  rx.cancelling = null;
  rx.pendingManual = new Set();
  if (canReturn) {
    renderRxList();
    reconnect();
    return;
  }
  dropPartial();
  rx.queue = [];
  releaseWakeLock();
  setBrowseStatus(message, true);
  toast(message);
  renderRxList();
  refreshChatButtons();
}
