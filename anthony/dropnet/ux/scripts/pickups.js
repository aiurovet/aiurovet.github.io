/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// After a large pick-up: files that did not arrive, a word of thanks, and the summary for the one who sent it.
// And before one: the same file twice, and the date of a photo.

'use strict';

/* FILES THAT DID NOT ARRIVE */

// One question for each of twenty files would be too many: they are kept for one button.
function keepFailed(uid, why) {
  const { rx } = state;
  const others = rx.queue.length || rx.failed.size || (rx.batch && [...rx.batch.uids].some((x) => x !== uid));
  if (!others) return false;
  rx.failed.set(uid, why);
  renderRxList();
  return true;
}

function failedNow() {
  const { rx } = state;
  const busy = new Set([rx.active && rx.active.uid, rx.waiting, ...rx.queue.map((q) => q.uid)]);
  for (const uid of rx.failed.keys()) if (rx.saves.has(uid) || busy.has(uid) || !rx.files.some((f) => f.uid === uid)) rx.failed.delete(uid);
  return [...rx.failed.keys()];
}

function renderFailed() {
  renderThanks();
  const many = failedNow().length;
  for (const id of ['rx-failed', 'guest-failed']) {
    const el = $(id);
    el.hidden = !many || (id === 'guest-failed') !== state.live;
    if (el.hidden) continue;
    el.querySelector('b').textContent = t('Did not arrive: {n}', { n: many });
    el.querySelector('span').textContent = [...state.rx.failed.values()].pop();
    el.querySelector('button').textContent = t('Try again');
  }
}

function retryFailed() {
  const { rx } = state;
  if (!state.live && !rx.reconnecting && (!rx.conn || !rx.conn.open)) { toast(t('Not connected - the sender may have left')); return; }
  for (const uid of failedNow()) rx.queue.push({ uid, manual: true });
  rx.failed.clear();
  renderRxList();
  pumpQueue();
}

/* THE LIST: ONLY WHAT CHANGED IS MADE ANEW */

const rxRows = new Map();                   // uid -> { file, look, row }

// Many files, one after the other: the list is drawn now and then, and nothing glides.
function rushing() {
  const { queue, active, waiting, batch } = state.rx;
  return queue.length > 5 || (!!batch && batch.uids.size > 8 && (queue.length > 0 || !!active || waiting !== null));
}

function placeRows(list, rows) {
  rows.forEach((row, i) => { if (list.children[i] !== row) list.insertBefore(row, list.children[i] || null); });
  while (list.children.length > rows.length) list.lastElementChild.remove();
}

const dropSoon = { timer: 0 };

// Many answers come at once when many small files arrive.
function renderDropSoon() {
  if (dropSoon.timer) return;
  dropSoon.timer = setTimeout(() => { dropSoon.timer = 0; if (state.role === 'drop') renderDropList(); }, 250);
}

/* FOR THE ONE WHO SENT IT */

const SENT_REST_MS = 2500;                  // nothing more for so long: that was all
const sentRuns = new Map();

function noteSent(conn, entry, startedAt, who) {
  if (!entry.file) return; // only passed on
  const name = who || sendName(conn);
  const key = `${conn.peer}|${name}`;
  const run = sentRuns.get(key) || { files: 0, bytes: 0, from: startedAt, name };
  sentRuns.set(key, run);
  run.files++;
  run.bytes += entry.size;
  run.to = Date.now();
  clearTimeout(run.timer);
  const look = () => {
    if (conn.open && (conn._jobs || []).length) { run.timer = setTimeout(look, SENT_REST_MS); return; }
    sentRuns.delete(key);
    showDone({ all: run.files, done: run.files, size: run.bytes }, run.to - run.from, name);
  };
  run.timer = setTimeout(look, SENT_REST_MS);
}

/* THANKS */

const THANKS_SINCE = '1.2';
const thanks = { uids: [], at: 0 };

// What has arrived since the last thanks, and is still in the room.
function renderThanks() {
  const { rx } = state;
  thanks.uids = thanks.uids.filter((uid) => rx.files.some((f) => f.uid === uid));
  const show = thanks.uids.length > 0 && !rx.active && !rx.queue.length && rx.waiting === null && canThank();
  $('rx-thanks').hidden = !show || state.live;
  $('guest-thanks').hidden = !show || !state.live;
}

function canThank() {
  return state.live ? state.guestFiles.some((f) => thanks.uids.includes(f.uid) && supports(ownerConn(f), THANKS_SINCE))
    : state.rx.hostHasThanks && !!state.rx.conn && state.rx.conn.open;
}

function sayThanks() {
  hideDone();
  if (state.live) thankOwners(thanks.uids, myDevice());
  else if (canThank()) state.rx.conn.send({ t: 'thanks', uids: thanks.uids.slice(0, 2000) });
  thanks.uids = [];
  renderThanks();
  if (!motionOn()) toast(`${t('Thanks!')} \ud83d\udc4d`);
  flyThumb();
}

function thankOwners(uids, who, but) {
  const owners = new Set(state.guestFiles.filter((f) => uids.includes(f.uid)).map(ownerConn));
  for (const conn of owners) if (conn && conn !== but && conn.open && supports(conn, THANKS_SINCE)) conn.send({ t: 'thanks', who });
}

// Room: for us, for the guests whose files they were, or for both.
function takeThanks(conn, msg) {
  if (!Array.isArray(msg.uids) || Date.now() - (conn._thanked || 0) < 2000) return;
  conn._thanked = Date.now();
  const uids = msg.uids.slice(0, 2000).filter(Number.isSafeInteger);
  thankOwners(uids, sendName(conn), conn);
  if (state.files.some((f) => uids.includes(f.uid) && canSee(f, idOf(conn)))) showThanks(sendName(conn));
}

function showThanks(name) {
  if (Date.now() - thanks.at < 1000) return;
  thanks.at = Date.now();
  toast(`${String(name || t('Device')).slice(0, 40)}: ${t('Thanks!')} \ud83d\udc4d`, true);
  haptic([18, 40, 18]);
  flyThumb();
}

function flyThumb() {
  if (!motionOn()) return;
  const el = document.createElement('div');
  el.className = 'thumb-up';
  el.setAttribute('aria-hidden', 'true');
  el.textContent = '\ud83d\udc4d';
  document.body.appendChild(el);
  el.animate([{ opacity: 0, transform: 'translate(-50%, 0) scale(0.3) rotate(-25deg)' }, { opacity: 1, transform: 'translate(-50%, -22vh) scale(1.25) rotate(10deg)', offset: 0.35 },
    { opacity: 1, transform: 'translate(-50%, -32vh) scale(1) rotate(-4deg)', offset: 0.7 }, { opacity: 0, transform: 'translate(-50%, -62vh) scale(0.8) rotate(6deg)' }], { duration: 1900, easing: 'ease-out' }).finished.finally(() => el.remove());
}

/* THE SAME FILE TWICE */

const PROBE = 64 * 1024;
const TWIN_WAIT_MS = 1500;

function twins(file) {
  return [...state.files, ...state.offers, ...state.guestFiles, ...state.rx.files].filter((x) => file.size && x.size === file.size);
}

// Three pieces of each are compared: with the same length, that is enough to tell.
async function sameInside(a, b) {
  for (const at of [0, Math.max(0, Math.floor(a.size / 2) - PROBE / 2), Math.max(0, a.size - PROBE)]) {
    const [x, y] = (await Promise.all([a, b].map((f) => f.slice(at, at + PROBE).arrayBuffer()))).map((z) => new Uint8Array(z));
    if (x.some((v, i) => v !== y[i])) return false;
  }
  return true;
}

// Of files that others share, only the name and the size are known here.
async function isHere(file) {
  // Some phones take very long to read from the middle of a big file: then the name decides.
  const late = new Promise((resolve) => { setTimeout(resolve, TWIN_WAIT_MS, null); });
  for (const x of twins(file)) {
    const same = x.file ? await Promise.race([sameInside(x.file, file).catch(() => null), late]) : null;
    if (same === null ? x.name === file.name : same) return true;
  }
  return false;
}

async function withoutTwins(list) {
  const same = [];
  for (const file of list) if (await isHere(file)) same.push(file);
  if (!same.length) return list;
  const text = same.length === 1 ? t('{file} is in this room already.', { file: same[0].name }) : t('In this room already: {n}', { n: same.length });
  const again = await askCard({ title: t('Add it twice?'), text, yes: t('Add again'), no: t('Leave out') });
  return again === 'yes' ? list : list.filter((x) => !same.includes(x));
}

/* WHEN A PHOTO WAS TAKEN */

const DATED = /^(image|video)\//;

// From the photo itself. A JPEG keeps it near its start; for others the date of the file is used.
async function takenAt(file) {
  const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
  if (v.byteLength < 12 || v.getUint16(0) !== 0xffd8) return 0;
  for (let at = 2; at + 4 < v.byteLength && v.getUint8(at) === 0xff;) {
    const mark = v.getUint8(at + 1);
    if (mark === 0xe1 && v.getUint32(at + 4) === 0x45786966) return dateIn(new DataView(v.buffer, at + 10));
    if (mark === 0xda) return 0;
    at += 2 + v.getUint16(at + 2);
  }
  return 0;
}

function dateIn(v) {
  const little = v.getUint16(0) === 0x4949;
  const find = (dir, tag) => {
    for (let i = 0; i < v.getUint16(dir, little); i++) if (v.getUint16(dir + 2 + i * 12, little) === tag) return v.getUint32(dir + 10 + i * 12, little);
    return 0;
  };
  const first = v.getUint32(4, little);
  const more = find(first, 0x8769);
  const at = (more && find(more, 0x9003)) || find(first, 0x0132);
  if (!at) return 0;
  const text = String.fromCharCode(...[...Array(19).keys()].map((i) => v.getUint8(at + i)));
  const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/.exec(text);
  const time = m ? new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]).getTime() : 0;
  return time > 0 ? time : 0;
}

async function noteTaken(entries) {
  let news = false;
  for (const x of entries) {
    if (typeOf(x.file, x.name) !== 'image/jpeg') continue;
    const at = await takenAt(x.file).catch(() => 0);
    if (at && at !== x.taken) { x.taken = at; news = true; }
  }
  if (news) onSharesChanged();
}
