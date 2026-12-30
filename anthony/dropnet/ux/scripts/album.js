/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The shared album: all photos and videos of a room together, whoever added them.

'use strict';

/* SHARED ALBUM */

function inAlbum(f) {
  return ['images', 'videos'].includes(f.category) && !isOnce(f); // what may be opened once is no album picture
}

// My files as the one who opened the room, and everything the others have added.
function albumFiles() {
  return [...(state.live ? state.files.map((f) => ({ f, share: true })) : []), ...state.rx.files.map((f) => ({ f, share: false }))].filter((x) => inAlbum(x.f));
}

function albumOwner({ f, share }) {
  if (share || f.own) return t('You');
  if (f.from) return state.live ? shownName(f.ownerId, f.from) : f.from;
  return state.rx.conn ? sendName(state.rx.conn) : ''; // from the one who opened the room
}

function openAlbum() {
  if (!sessionScreen()) return;
  showScreen('album');
  renderAlbum();
}

function refreshAlbum() {
  const n = sessionScreen() ? albumFiles().length : 0;
  for (const id of ['btn-album-host', 'btn-album-rx']) setWord(id, t('Album') + (n ? ` \u00b7 ${n}` : ''));
  $('btn-album-rx').hidden = !state.rx.token && !n;
  noteAlbum(sessionScreen() ? albumFiles() : []);
  refreshDock();
  if (currentScreen() === 'album') renderAlbum();
}

function renderAlbum() {
  const grid = $('album-grid');
  const at = grid.contains(document.activeElement) ? document.activeElement.dataset.part : '';
  buildAlbum();
  const again = at && [...grid.children].find((x) => x.dataset.part === at);
  if (again) again.focus({ preventScroll: true });
}

function buildAlbum() {
  const grid = $('album-grid');
  const all = albumFiles();
  grid.replaceChildren();
  for (const x of all) {
    const { f, share } = x;
    const saved = state.rx.saves.has(f.uid);
    const busy = !share && !saved && ((state.rx.active && state.rx.active.uid === f.uid) || state.rx.waiting === f.uid || state.rx.queue.some((q) => (q && q.uid ? q.uid : q) === f.uid));
    const tile = document.createElement('button');
    tile.className = 'album-tile' + (f.category === 'videos' ? ' is-film' : '');
    tile.dataset.uid = f.uid;
    if (share) tile.dataset.share = '1';
    tile.dataset.part = (share ? 'share' : 'room') + f.uid;
    const thumb = thumbOf(f);
    if (thumb) {
      const img = document.createElement('img');
      img.src = thumb;
      img.alt = '';
      tile.appendChild(img);
    } else tile.innerHTML = `<span class="icon">${icon(byCat(f.category).icon)}</span>`;
    const by = document.createElement('span');
    by.className = 'album-by';
    by.textContent = (saved ? '\u2713 ' : busy ? '\u2026 ' : '') + albumOwner(x);
    tile.appendChild(by);
    tile.setAttribute('aria-label', `${f.name}, ${albumOwner(x)}${saved ? ', ' + t('Received') : ''}`);
    tile.onclick = () => {
      if (thumb || fullBlob(f) || couldStreamFile(f)) openPreview(f, tile);
      else if (!share && !f.own) Main.onSaveFile(f.uid);
    };
    grid.appendChild(tile);
  }
  $('album-empty').hidden = all.length > 0;
  $('btn-album-add').hidden = !(state.live || guestCanShare());
  $('btn-album-save').hidden = !all.some((x) => !x.share && !x.f.own && !state.rx.saves.has(x.f.uid));
  if (currentScreen() === 'album') refreshDock();
}

function saveAlbum() {
  const want = albumFiles().filter((x) => !x.share && !x.f.own && !state.rx.saves.has(x.f.uid));
  for (const { f } of want) Main.onSaveFile(f.uid);
  if (want.length) toast(t('Picking up {n} {files}\u2026', { n: want.length, files: t(want.length === 1 ? 'file' : 'files') }));
  renderAlbum();
}
