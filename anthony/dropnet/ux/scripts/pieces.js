/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The room has closed before a big file was complete: what is here already is kept, for when the file is offered again.

'use strict';

const PIECE_KEY = 'dropnet-piece';          // { name, mime, size, diskName, count, saved, at }

function readPiece() {
  try {
    const x = JSON.parse(localStorage.getItem(PIECE_KEY));
    return x && typeof x.name === 'string' && String(x.diskName).startsWith(DISK_PREFIX) && x.saved > 0 && x.saved < x.size && Date.now() - parseInt(x.diskName.slice(DISK_PREFIX.length), 10) < DISK_MAX_AGE_MS ? x : null;
  } catch (err) { return null; }
}

// The largest one that is on the disk. It is taken out of the room first, or leaving would delete it.
async function keepPiece() {
  const { rx } = state;
  const all = [rx.active, rx.partial, ...rx.held.values()].filter((x) => x && x.diskName && !x.cancelled && !x.failed && !x.finishing);
  const act = all.sort((a, b) => b.received - a.received)[0];
  if (!act) return;
  if (rx.active === act) rx.active = null;
  if (rx.partial === act) rx.partial = null;
  rx.held.delete(act.uid);
  if (act.batchSize) flushDisk(act);
  act.disk = act.disk.then(() => closeSegment(act));
  try { await act.disk; } catch (err) { act.failed = true; }
  if (act.failed || !act.segs.length) { removeDiskFile(act.diskName); return; }
  const old = readPiece();
  try {
    localStorage.setItem(PIECE_KEY, JSON.stringify({ name: act.name, mime: act.mime, size: act.size, diskName: act.diskName, count: act.segs.length, saved: act.saved, at: Date.now() }));
    if (old && old.diskName !== act.diskName) removeDiskFile(old.diskName);
  } catch (err) { removeDiskFile(act.diskName); }
  renderPiece();
}

function forgetPiece() {
  const piece = readPiece();
  try { localStorage.removeItem(PIECE_KEY); } catch (err) { /* blocked */ }
  if (piece) removeDiskFile(piece.diskName);
  renderPiece();
}

function renderPiece() {
  const piece = readPiece();
  $('piece-card').hidden = !piece;
  if (!piece) return;
  $('piece-name').textContent = piece.name;
  $('piece-text').textContent = `${Math.floor(piece.saved / piece.size * 100)}% \u00b7 ${formatSize(piece.saved)} / ${formatSize(piece.size)}`;
  $('piece-bar').style.width = piece.saved / piece.size * 100 + '%';
}

// The same name and size: it goes on from there. At the end its checksum is compared, as for every file.
async function takePiece() {
  const { rx } = state;
  const piece = readPiece();
  if (!piece || takePiece.busy) return;
  const f = rx.files.find((x) => !x.own && x.name === piece.name && x.size === piece.size && !rx.saves.has(x.uid) && !partialOf(x.uid));
  if (!f || (rx.active && rx.active.uid === f.uid) || rx.waiting === f.uid) return;
  takePiece.busy = true;
  const act = await loadPartial({ ...piece, uid: f.uid, manual: true });
  takePiece.busy = false;
  if (!act) { forgetPiece(); return; }
  if (!rx.files.includes(f) && !rx.files.some((x) => x.uid === f.uid && x.size === f.size)) return; // left meanwhile
  try { localStorage.removeItem(PIECE_KEY); } catch (err) { /* blocked */ }
  rx.held.set(f.uid, act);
  tellHeld(f.uid);
  renderPiece();
  renderRxList();
  toast(t('{file} can go on where it stopped. Tap Resume', { file: f.name }), true);
}
