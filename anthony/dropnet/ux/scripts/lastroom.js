/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The last room can be opened again: its files are kept on this device for a while.
// What was only for some people, or was to disappear, is never kept. Opened again, it would be for everyone.

'use strict';

/* THE LAST ROOM */

const LAST_ROOM_DB = 'dropnet-last-room';
const LAST_ROOM_MAX = 100 * 1024 * 1024;
const LAST_ROOM_DAYS = 7;
const lastRoom = { busy: null, again: false, stored: null };

function roomDb(mode, work) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(LAST_ROOM_DB, 1);
    open.onupgradeneeded = () => { open.result.createObjectStore('files'); open.result.createObjectStore('room'); };
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction(['files', 'room'], mode);
      let out = null;
      tx.oncomplete = () => { db.close(); resolve(out && out.result); };
      tx.onerror = tx.onabort = () => { db.close(); reject(tx.error); };
      try {
        out = work(tx.objectStore('files'), tx.objectStore('room'));
      } catch (err) { reject(err); tx.abort(); } // a file that cannot be kept: nothing is changed
    };
  });
}

// Called after every change in an open room. Changes that come while it is writing are written after that.
function keepRoom() {
  if (!state.live || !state.settings.rememberRoom || !window.indexedDB) return;
  if (lastRoom.busy) { lastRoom.again = true; return; }
  lastRoom.busy = writeRoom().catch(forgetLastRoom).then(() => {
    lastRoom.busy = null;
    if (lastRoom.again) { lastRoom.again = false; keepRoom(); }
  });
}

async function writeRoom() {
  let room = LAST_ROOM_MAX;
  const open = state.files.filter((f) => !f.to && !f.toPairs && !f.life);
  const kept = open.filter((f) => { if (f.size > room) return false; room -= f.size; return true; });
  const texts = state.texts.filter((x) => !x.toPairs && !x.to).map((x) => x.text);
  const now = new Map(kept.map((f) => [f.uid, f.file]));
  const first = !lastRoom.stored;
  const had = lastRoom.stored || new Map();
  await roomDb('readwrite', (files, rooms) => {
    if (first) files.clear();
    for (const uid of had.keys()) if (had.get(uid) !== now.get(uid)) files.delete(uid);
    for (const [uid, file] of now) if (had.get(uid) !== file) files.put(file, uid);
    if (!kept.length && !texts.length) { rooms.clear(); return; }
    rooms.put({
      at: Date.now(), texts, left: state.files.length - kept.length,
      files: kept.map((f) => ({ uid: f.uid, name: f.name, mime: f.mime, category: f.category, note: f.note || '', taken: f.taken || 0 })),
    }, 'last');
  });
  lastRoom.stored = now;
}

async function forgetLastRoom() {
  $('last-room').hidden = true;
  lastRoom.stored = null;
  if (window.indexedDB) await roomDb('readwrite', (files, rooms) => { files.clear(); rooms.clear(); }).catch(() => {});
}

async function readLastRoom() {
  if (!window.indexedDB || !state.settings.rememberRoom) return null;
  const room = await roomDb('readonly', (files, rooms) => rooms.get('last')).catch(() => null);
  if (!room) return null;
  if (Date.now() - room.at > LAST_ROOM_DAYS * 86400000) { forgetLastRoom(); return null; }
  return room;
}

async function refreshLastRoom() {
  const room = sessionScreen() || state.files.length ? null : await readLastRoom();
  if (currentScreen() !== 'home') return;
  $('last-room').hidden = !room;
  if (room) $('last-room-text').textContent = [t('Files: {n}', { n: room.files.length + room.texts.length }), new Date(room.at).toLocaleDateString(I18N.current, { weekday: 'long' }), chatTime(room.at)].join(' \u00b7 ');
}

async function openLastRoom() {
  const room = await readLastRoom();
  if (!room || sessionScreen() || state.opening) { refreshLastRoom(); return; }
  const blobs = await Promise.all(room.files.map((f) => roomDb('readonly', (files) => files.get(f.uid)).catch(() => null)));
  Main.onClickDrop();
  if (currentScreen() !== 'drop') return;
  let lost = room.left;
  const entries = [];
  room.files.forEach((f, i) => {
    if (!blobs[i]) { lost++; return; }
    entries.push({ uid: ++state.uidSeq, to: '', name: f.name, size: blobs[i].size, mime: f.mime, category: byCat(f.category).id, note: f.note, taken: countOf(f.taken), file: blobs[i] });
  });
  state.files.push(...entries);
  for (const text of room.texts) state.texts.push({ uid: ++state.uidSeq, text });
  onHostFilesChanged();
  makeThumbs(entries);
  await Main.onClickGoLive();
  if (lost) toast(t('Files to add again: {n}', { n: lost }), true);
}
