/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Files that stop being available after one pick-up or after some time.
// This only ends the sharing: copies that were already picked up stay where they are.

'use strict';

/* DISAPPEARING FILES */

const LIVES = [
  ['', 'Stays until you remove it'],
  ['once', 'Gone after one pick-up'],
  ['10', 'Gone in 10 minutes'],
  ['60', 'Gone in 1 hour'],
  ['1440', 'Gone in 1 day'],
];

// Such a file has no preview, or people could keep it without picking it up.
function isOnce(f) {
  return f.once === true || f.life === 'once';
}

function lifePicker(file) {
  const el = document.createElement('select');
  el.className = 'file-cat file-life';
  el.setAttribute('aria-label', t('How long this file is available'));
  for (const [value, label] of LIVES) {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = t(label);
    el.appendChild(o);
  }
  el.value = file.life || '';
  el.onchange = () => { file.life = el.value; startLife(file); onSharesChanged(); };
  return el;
}

// The time runs only while others can get the file.
function startLife(file) {
  const minutes = Number(file.life);
  file.goesAt = minutes && (state.live || isGuest()) ? Date.now() + minutes * 60000 : 0;
}

function startLives() {
  state.files.forEach(startLife);
}

// What the others need to know about it.
function lifeFor(f) {
  return { ...(isOnce(f) ? { once: true } : {}), ...(f.goesAt ? { left: Math.max(0, f.goesAt - Date.now()) } : {}) };
}

function takeLife(raw) {
  return { once: raw.once === true, goesAt: Number.isFinite(raw.left) && raw.left >= 0 ? Date.now() + Math.min(raw.left, 7 * 86400000) : 0 };
}

function lifeText(f) {
  if (isOnce(f)) return t('Gone after one pick-up');
  return f.goesAt ? t('Available until {time}', { time: chatTime(f.goesAt) }) : '';
}

setInterval(() => {
  const now = Date.now();
  const over = (f) => f.goesAt && f.goesAt <= now;
  if (state.live) {
    const gone = state.files.filter(over);
    if (gone.length || state.guestFiles.some(over)) {
      state.files = state.files.filter((f) => !over(f));
      state.guestFiles = state.guestFiles.filter((f) => !over(f));
      onHostFilesChanged();
      if (gone.length) toast(t('{file} is no longer available', { file: gone[0].name }));
    }
  } else if (state.offers.some(over)) {
    const gone = state.offers.filter(over);
    state.offers = state.offers.filter((f) => !over(f));
    sendOffers();
    toast(t('{file} is no longer available', { file: gone[0].name }));
  }
}, 1000);

// What this device has picked up stays in its list, though the room no longer has it.
function keepPicked(before, now) {
  const { saves, active } = state.rx;
  return [...now, ...before.filter((f) => (f.once || f.goesAt || f.gone) && (saves.has(f.uid) || (active && active.uid === f.uid)) && !now.some((x) => x.uid === f.uid))
    .map((f) => ({ ...f, gone: true, once: false, goesAt: 0 }))];
}

/* One pick-up: the first device that asks has it, until it says it got everything. */

function claimOnce(conn, file) {
  if (!isOnce(file)) return true;
  const who = idOf(conn);
  if (file.takenBy && file.takenBy !== who) return false;
  file.takenBy = who;
  return true;
}

function releaseOnce(conn, file) {
  if (file.takenBy === idOf(conn)) file.takenBy = '';
}

function onGot(conn, uid) {
  const got = conn._got && conn._got.get(uid);
  if (got) got(true);
}

// False when the device left before it had everything; then the file is still there for a new try.
function waitGot(conn, uid, knows) {
  conn._got = conn._got || new Map();
  return new Promise((resolve) => {
    const sentAt = Date.now();
    const done = (ok) => { clearInterval(timer); conn._got.delete(uid); resolve(ok); };
    const timer = setInterval(() => {
      if (!conn.open) { done(false); return; }
      const dc = conn.dataChannel;
      // Older versions do not say when they have it.
      if (!knows && Date.now() - sentAt > 4000 && !(dc && dc.bufferedAmount)) done(true);
    }, 250);
    conn._got.set(uid, done);
  });
}

async function finishOnce(conn, uid, file) {
  if (!isOnce(file)) return;
  if (isGuest()) { // our own offer; the room tells us
    if (!await waitGot(conn, uid, state.rx.hostHasVoice)) return;
    if (!state.offers.includes(file) || !isOnce(file)) return;
    state.offers = state.offers.filter((f) => f !== file);
    sendOffers();
    renderRxList();
  } else {
    const ok = await waitGot(conn, uid, conn === hostPort || supports(conn, '0.2.78'));
    if (!ok) { file.takenBy = ''; return; }
    if (file.ref !== undefined) { // a guest's file: tell its owner
      const owner = ownerConn(file);
      if (owner && owner.open && supports(owner, '0.2.78')) owner.send({ t: 'got', uid: file.ref });
      state.guestFiles = state.guestFiles.filter((f) => f.uid !== file.uid);
      onHostFilesChanged();
      return;
    }
    if (!state.files.includes(file) || !isOnce(file)) return;
    state.files = state.files.filter((f) => f !== file);
    onHostFilesChanged();
  }
  toast(t('{file} was picked up and is gone', { file: file.name }));
}
