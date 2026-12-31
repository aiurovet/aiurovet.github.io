/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Receiver: returning, reconnecting and heartbeat.

'use strict';

/* RECEIVER: RETURNING AFTER THE APP WAS CLOSED */

// Only one tab at a time may own the remembered room, or two tabs would push each other out.
function claimRoom() {
  const rx = state.rx;
  if (rx.release) { saveRoom(); return; }
  if (!navigator.locks) { rx.release = () => {}; saveRoom(); return; }
  navigator.locks.request(ROOM_KEY, { ifAvailable: true }, (lock) => {
    if (!lock || !rx.token) return null;
    return new Promise((resolve) => { rx.release = resolve; saveRoom(); });
  }).catch(() => {});
}

function saveRoom() {
  const rx = state.rx;
  if (!rx.token || !rx.release) return;
  const act = rx.active && !rx.active.cancelled && !rx.active.held ? rx.active : rx.partial;
  const onDisk = (x) => ({ uid: x.uid, name: x.name, mime: x.mime, size: x.size, manual: x.manual, diskName: x.diskName, count: x.segs.length, saved: x.saved });
  const kept = (x) => !!(x && x.segs && x.segs.length && !x.failed);
  const want = [act && act.uid, rx.waiting === rx.cancelling ? null : rx.waiting, ...rx.queue.map((q) => q.uid)];
  const part = kept(act) ? onDisk(act) : null;
  const held = [...rx.held.values(), ...(rx.active && rx.active.held ? [rx.active] : [])].filter(kept).map(onDisk);
  try {
    localStorage.setItem(ROOM_KEY, JSON.stringify({
      code: state.code, token: rx.token, at: Date.now(), part, held, seen: [...rx.seen],
      want: [...new Set(want)].filter((x) => x !== null && x !== undefined),
    }));
  } catch (err) { /* storage full or blocked: joining again still works */ }
}

function forgetRoom() {
  const rx = state.rx;
  if (!rx.release) return;
  try { localStorage.removeItem(ROOM_KEY); } catch (err) { /* ignore */ }
  rx.release();
  rx.release = null;
}

// On start-up: goes back to the room this device was in, if there was one.
async function returnToRoom(onlyCode) {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(ROOM_KEY)); } catch (err) { /* nothing usable */ }
  if (!saved || typeof saved.token !== 'string' || !/^[A-Z0-9]{5}$/.test(saved.code)) return false;
  if (onlyCode && onlyCode !== saved.code) return false;
  const rx = state.rx;
  const free = await new Promise((resolve) => {
    if (!navigator.locks) { rx.release = () => {}; resolve(true); return; }
    navigator.locks.request(ROOM_KEY, { ifAvailable: true }, (lock) => {
      if (!lock) { resolve(false); return null; }
      return new Promise((release) => { rx.release = release; resolve(true); });
    }).catch(() => resolve(false));
  });
  if (!free) return false; // another tab is in that room
  // The user may have started something else while we checked.
  if (Date.now() - saved.at > ROOM_MAX_AGE_MS || state.live || state.peer || state.role) { forgetRoom(); return false; }
  rx.partial = await loadPartial(saved.part);
  const held = (await Promise.all((Array.isArray(saved.held) ? saved.held : []).map(loadPartial))).filter(Boolean);
  if (state.live || state.peer || state.role) { dropPartial(); held.forEach(discardDiskFile); forgetRoom(); return false; }
  for (const act of held) rx.held.set(act.uid, act);
  state.role = 'pick';
  state.code = saved.code;
  rx.token = saved.token;
  rx.fresh = true;
  rx.seen = new Set(Array.isArray(saved.seen) ? saved.seen : []);
  rx.queue = (Array.isArray(saved.want) ? saved.want : []).map((uid) => ({ uid, manual: true }));
  $('browse-code').textContent = saved.code;
  $('browse-devices').textContent = '';
  showScreen('browse');
  renderChips('rx-chips', rx.files, rx.filter);
  renderRxList();
  reconnect();
  return true;
}

async function loadPartial(part) {
  if (!part || !canStream() || !String(part.diskName).startsWith(DISK_PREFIX)) return null;
  try {
    const root = await navigator.storage.getDirectory();
    const segs = [];
    let saved = 0;
    for (let i = 0; i < part.count; i++) {
      const handle = await root.getFileHandle(`${part.diskName}.${i}`);
      saved += (await handle.getFile()).size;
      segs.push(handle);
    }
    if (!saved || saved !== part.saved || saved > part.size) return null;
    return { uid: part.uid, name: part.name, mime: part.mime, size: part.size, manual: !!part.manual, diskName: part.diskName,
      root, segs, saved, received: saved, parts: [], batch: [], batchSize: 0, writer: null, disk: Promise.resolve() };
  } catch (err) { return null; }
}

/* RECEIVER: STAYING CONNECTED */

async function reconnect() {
  const rx = state.rx;
  if (rx.reconnecting || !rx.token) return;
  rx.reconnecting = true;
  const run = rx.run;
  const active = () => rx.run === run && rx.reconnecting;
  const sleep = (ms) => new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    rx.wake = () => { clearTimeout(timer); resolve(); };
  });
  $('btn-reconnect').hidden = true;
  setBrowseStatus(t('Connection lost - reconnecting\u2026'), true);
  refreshChatButtons();
  const name = myDevice();
  let missing = 0;
  for (let i = 0; i < RECONNECT_TRIES && active(); i++) {
    if (i) await sleep(Math.min(1000 * 2 ** i, 15000));
    if (!active()) return;
    if (state.peer) { try { state.peer.destroy(); } catch (err) { /* ignore */ } state.peer = null; }
    try {
      await attemptJoin(state.code, name, null, true);
      // Connected: the sender now answers with 'welcome', or with a PIN if it does not know us.
      for (let w = 0; w < 24 && active() && rx.conn && rx.conn.open; w++) await sleep(500);
    } catch (err) {
      if (err && err.type === 'peer-unavailable') missing++;
      if (active() && rx.fresh && missing >= 4) { // reopened, but the room has gone
        keepPiece();
        Main.onClickHome();
        toast(t('That room is no longer open'));
        return;
      }
    }
  }
  if (!active()) return;
  rx.reconnecting = false;
  $('btn-reconnect').hidden = false;
  setBrowseStatus(t('Could not reconnect'), true);
  refreshChatButtons();
}

function startHeartbeat() {
  const rx = state.rx;
  stopHeartbeat();
  let last = Date.now();
  rx.lastSeen = last;
  rx.beat = setInterval(() => {
    const now = Date.now();
    if (now - last > PING_MS * 2) rx.lastSeen = now - LOST_MS + PING_MS; // the phone was asleep: allow one more ping
    last = now;
    const conn = rx.conn;
    if (!conn) return;
    if (now - rx.lastSeen >= LOST_MS) {
      try { conn.close(); } catch (err) { /* ignore */ }
      if (rx.conn === conn) onRxLost(t('Connection problem'));
      return;
    }
    if (conn.open) conn.send({ t: 'ping' });
  }, PING_MS);
}

function stopHeartbeat() {
  clearInterval(state.rx.beat);
  state.rx.beat = null;
}

// Runs when the phone wakes, the app returns to the front or the network comes back.
function onReturn() {
  if (document.visibilityState !== 'visible' || !sessionScreen()) return;
  requestWakeLock();
  if (state.live) { reviveHostPeer(state.peer); return; }
  const rx = state.rx;
  if (rx.reconnecting) { if (!rx.conn && rx.wake) rx.wake(); }
  else if (!rx.conn && rx.token) reconnect();
  else if (rx.conn && rx.conn.open && rx.beat) rx.conn.send({ t: 'ping' });
}

// The screen of the room that is open now, or '' when there is none.
function sessionScreen() {
  if (state.live) return 'drop';
  return state.role === 'pick' && (state.rx.conn || state.rx.token || state.rx.files.length || state.rx.texts.length) ? 'browse' : '';
}
