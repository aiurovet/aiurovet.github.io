/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Small pictures of images and videos, so people can see what they are picking up.

'use strict';

/* PREVIEWS */

// The owner makes a small JPEG and sends it after the file list. Nothing else is read or uploaded.
const THUMB_SIDE = 240;
const THUMB_MAX = 40000;                  // characters; about 30 KB
const THUMB_FORMAT = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const THUMB_SOURCE_MAX = 80 * 1024 * 1024; // do not decode enormous pictures
const PLAYABLE = /^(image\/(?!svg)|video\/|audio\/)/;

let thumbWork = Promise.resolve();

function goodThumb(data) {
  return typeof data === 'string' && data.length <= THUMB_MAX && THUMB_FORMAT.test(data);
}

// One after another, so adding many photos does not freeze the page.
function makeThumbs(entries) {
  for (const entry of entries) {
    thumbWork = thumbWork.then(async () => {
      if (!shareByUid(entry.uid)) return; // removed meanwhile
      const canvas = await drawThumb(entry.file).catch(() => null);
      if (!canvas) return;
      const data = canvas.toDataURL('image/jpeg', 0.7);
      if (!goodThumb(data)) return;
      entry.thumb = data;
      paintThumb(entry.uid);
      shareThumbs();
    });
  }
}

async function drawThumb(file) {
  const type = file.type || '';
  if (/^image\/(?!svg)/.test(type) && file.size <= THUMB_SOURCE_MAX) {
    const bmp = await createImageBitmap(file);
    try { return shrink(bmp, bmp.width, bmp.height); } finally { bmp.close(); }
  }
  if (type.startsWith('video/')) return videoFrame(file);
  return null;
}

function shrink(source, w, h) {
  if (!w || !h) return null;
  const k = Math.min(1, THUMB_SIDE / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff'; // see-through pictures become white, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function videoFrame(file) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    const done = (canvas) => {
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    const timer = setTimeout(() => done(null), 8000);
    video.muted = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.onerror = () => done(null);
    video.onloadeddata = () => { video.currentTime = Math.min(1, (video.duration || 0) / 2); };
    video.onseeked = () => { try { done(shrink(video, video.videoWidth, video.videoHeight)); } catch (err) { done(null); } };
    video.src = url;
  });
}

/* Passing them on. Each connection remembers what it already sent. */

function sendThumbs(conn, files) {
  if (!conn || !conn.open) return;
  conn._thumbs = conn._thumbs || new Set();
  for (const f of files) {
    if (!f.thumb || conn._thumbs.has(f.uid)) continue;
    conn._thumbs.add(f.uid);
    conn.send({ t: 'thumb', uid: f.uid, data: f.thumb });
  }
}

function shareThumbs() {
  if (state.live) {
    for (const conn of state.conns.values()) {
      if (supports(conn, '0.2.68')) sendThumbs(conn, [...state.files, ...state.guestFiles].filter((f) => canSee(f, idOf(conn)) && f.ownerId !== idOf(conn)));
    }
  } else if (guestCanShare() && state.rx.hostHasPreviews) {
    sendThumbs(state.rx.conn, state.offers);
  }
}

// Room: a preview of a file that a guest offers.
function takeGuestThumb(conn, msg) {
  const member = memberOf(conn);
  const uid = member && member.map && member.map.get(msg.uid);
  if (!uid || !goodThumb(msg.data)) return;
  member.thumbs = member.thumbs || new Map();
  member.thumbs.set(msg.uid, msg.data);
  const file = state.guestFiles.find((f) => f.uid === uid);
  if (!file) return;
  file.thumb = msg.data;
  paintThumb(uid);
  shareThumbs();
}

// Guest: a preview of a file in the room.
function takeRoomThumb(msg) {
  if (!Number.isSafeInteger(msg.uid) || !goodThumb(msg.data)) return;
  state.rx.thumbs.set(msg.uid, msg.data);
  paintThumb(msg.uid);
}

/* Showing them */

function thumbOf(f) {
  if (f.own) return (state.offers.find((x) => x.uid === f.ref) || {}).thumb;
  return f.thumb || state.rx.thumbs.get(f.uid);
}

function fillIcon(row, f) {
  const box = row.querySelector('.file-icon');
  const thumb = thumbOf(f);
  const full = fullBlob(f);
  if (thumb) {
    const img = document.createElement('img');
    img.src = thumb;
    img.alt = '';
    box.textContent = '';
    box.appendChild(img);
    box.classList.add('has-thumb');
  }
  if (!thumb && !(full && PLAYABLE.test(full.type))) return;
  box.setAttribute('role', 'button');
  box.tabIndex = 0;
  box.setAttribute('aria-label', t('Preview') + ': ' + f.name);
  box.onclick = (e) => { e.stopPropagation(); openPreview(f); };
  box.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPreview(f); } };
}

// A preview arrived later: update the row without rebuilding the list.
function paintThumb(uid) {
  for (const row of document.querySelectorAll('.file-row[data-uid]')) {
    const id = Number(row.dataset.uid);
    const list = row.dataset.share === '1' ? state.files : state.rx.files;
    const f = list.find((x) => x.uid === id);
    if (f && (f.uid === uid || (f.own && f.ref === uid))) fillIcon(row, f);
  }
}

// The whole file, if this device has it.
function fullBlob(f) {
  if (f.file) return f.file;
  if (f.own) return (state.offers.find((x) => x.uid === f.ref) || {}).file || null;
  const save = state.rx.saves.get(f.uid);
  return save ? save.blob : null;
}

let previewUrl = '';

function openPreview(f) {
  closePreview();
  const box = $('preview-body');
  const blob = fullBlob(f);
  const thumb = thumbOf(f);
  let el = null;
  if (blob && PLAYABLE.test(blob.type)) {
    previewUrl = URL.createObjectURL(blob);
    const kind = blob.type.split('/')[0];
    el = document.createElement(kind === 'image' ? 'img' : kind);
    if (kind !== 'image') { el.controls = true; el.playsInline = true; }
    if (kind === 'image') el.alt = f.name;
    // Some formats cannot be shown by every browser: fall back to the small picture.
    el.onerror = () => { if (thumb && el.src !== thumb && el.tagName === 'IMG') el.src = thumb; };
    el.src = previewUrl;
  } else if (thumb) {
    el = document.createElement('img');
    el.alt = f.name;
    el.src = thumb;
  }
  if (!el) return;
  box.appendChild(el);
  $('preview-name').textContent = f.name;
  $('preview-note').hidden = !!blob;
  $('preview-overlay').hidden = false;
  requestAnimationFrame(() => $('preview-overlay').classList.add('open'));
}

function closePreview() {
  const ov = $('preview-overlay');
  if (ov.hidden) return false;
  ov.classList.remove('open');
  ov.hidden = true;
  $('preview-body').innerHTML = '';
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = '';
  return true;
}
