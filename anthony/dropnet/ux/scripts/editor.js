/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changing a photo or a video before it is sent. The original on the device is only read, and can be put back.

'use strict';

/* WHAT CAN BE CHANGED */

const EDIT_PHOTO = /^image\/(jpeg|png|webp|heic|heif|avif|bmp|tiff|x-raw|vnd\.adobe\.photoshop)$/;
const EDIT_VIDEO = /^video\/(mp4|quicktime|x-m4v|3gpp)$/;

function editBox(entry) {
  const type = typeOf(entry.file, entry.name);
  const add = (text, act) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'chip';
    btn.dataset.part = 'edit-' + text;
    btn.textContent = t(text);
    btn.onclick = act;
    el.appendChild(btn);
  };
  const el = document.createElement('div');
  el.className = 'file-to';
  if (EDIT_PHOTO.test(type) && entry.size <= photoMax(entry.file, entry.name)) { if (toolFor(entry)) add('Open and edit', () => openTool(entry)); add('Edit photo', () => openTool(entry, 'photo')); add('Crop and rotate', () => openCrop(entry)); if (hasJpg(entry.file, entry.name)) add('Turn into JPG', () => shareAsJpg(entry)); if (canClean(entry.file, entry.name) || isRaw(entry.file, entry.name) || isTiff(entry.file, entry.name)) add('Photo info', () => openDetails(entry)); }
  else if (/^video\//.test(type)) { if (canEditVideo(entry)) add('Edit video', () => openTool(entry, 'video')); add('Trim video', () => openTrim(entry)); }
  else if (canEditSong(entry)) add('Edit song', () => openTool(entry, 'song'));
  else if (toolFor(entry)) add('Open and edit', () => openTool(entry));
  if (canJoin(entry.file, entry.name)) add('Join into one PDF', () => joinShares([entry]));
  if (entry.before) add('Back to the original', () => swapShare(entry, entry.before, true));
  return el.childElementCount ? el : null;
}

// The changed file takes the place of the old one. It gets a number of its own, so nobody receives half of each.
function swapShare(entry, file, original) {
  const list = [state.files, state.offers].find((x) => x.includes(entry));
  if (!list) return; // removed meanwhile
  const next = { ...entry, uid: ++state.uidSeq, file, name: swapEnding(entry.name, file.name), size: file.size, mime: typeOf(file) };
  for (const x of ['thumb', 'sum', 'goodFor', 'takenBy', 'got', 'before']) delete next[x]; // these belong to the old one
  if (!original) next.before = entry.before || entry.file;
  list[list.indexOf(entry)] = next;
  if (openOptions.delete(entry.uid)) openOptions.add(next.uid);
  for (const conn of [...state.conns.values(), state.rx.conn]) {
    for (const job of (conn && conn._jobs) || []) if (job.uid === entry.uid) job.cancelled = job.cancelled || 'gone';
  }
  onSharesChanged();
  if (isGuest()) renderRxList();
  makeThumbs([next]);
}

function swapEnding(name, like) {
  const ending = endingOf(like);
  return ending && endingOf(name) ? name.slice(0, -endingOf(name).length) + ending : name;
}

const originalKept = (entry) => toast(t('Something went wrong. The original is still there.'), true) || entry;

/* CROP AND ROTATE */

const CROP_LEAST = 24;                      // points on the screen
const PHOTO_PIXELS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? 16e6 : 60e6;
const crop = { entry: null, source: null, turn: 0, flip: false, ratio: 0, box: null, run: 0 };

async function openCrop(entry) {
  const run = ++crop.run;
  const source = await openPhoto(entry.file, entry.name);
  if (run !== crop.run) return;
  if (!source || !source.width) { toast(t('This photo cannot be opened here'), true); return; }
  Object.assign(crop, { entry, source, turn: 0, flip: false, ratio: 0, box: { x: 0, y: 0, w: 1, h: 1 } });
  openCard('crop-overlay');
  drawCrop();
  shapeCrop(0);
}

function closeCrop() {
  crop.run++;
  closeCard('crop-overlay');
  if (crop.source && crop.source.close) crop.source.close();
  crop.entry = crop.source = null;
  $('crop-canvas').width = $('crop-canvas').height = 1;
}

// Width and height the way it is turned now
function cropSides() {
  const { source, turn } = crop;
  return turn % 2 ? [source.height, source.width] : [source.width, source.height];
}

// The turned photo, with its middle at the middle of W x H
function paintTurned(ctx, W, H) {
  const { source, turn, flip } = crop;
  ctx.translate(W / 2, H / 2);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(turn * Math.PI / 2);
  ctx.drawImage(source, -source.width / 2, -source.height / 2);
}

function drawCrop() {
  const [W, H] = cropSides();
  const canvas = $('crop-canvas');
  const room = $('crop-stage').parentElement.clientWidth;
  const k = Math.min(room / W, Math.max(200, innerHeight * 0.44) / H);
  const sharp = Math.min(2, devicePixelRatio || 1);
  $('crop-stage').style.width = Math.round(W * k) + 'px';
  $('crop-stage').style.height = Math.round(H * k) + 'px';
  canvas.width = Math.max(1, Math.round(W * k * sharp));
  canvas.height = Math.max(1, Math.round(H * k * sharp));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(canvas.width / W, canvas.height / H);
  paintTurned(ctx, W, H);
  placeCrop();
}

function placeCrop() {
  const { x, y, w, h } = crop.box;
  const el = $('crop-box');
  el.style.left = x * 100 + '%';
  el.style.top = y * 100 + '%';
  el.style.width = w * 100 + '%';
  el.style.height = h * 100 + '%';
  const [W, H] = cropSides();
  $('crop-size').textContent = `${Math.round(w * W)} \u00d7 ${Math.round(h * H)}`;
}

// 0 is free. A tall photo gets the tall version of a shape.
function shapeCrop(ratio) {
  crop.ratio = ratio;
  for (const btn of $('crop-shapes').children) {
    const on = Number(btn.dataset.ratio) === ratio;
    btn.classList.toggle('selected', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  const r = cropRatio();
  if (r) {
    const w = Math.min(1, r);
    const h = w / r;
    crop.box = { x: (1 - w) / 2, y: (1 - h) / 2, w, h };
  }
  placeCrop();
}

// Width by height of the box in parts of the photo, or 0
function cropRatio() {
  const [W, H] = cropSides();
  const r = crop.ratio && W < H ? 1 / crop.ratio : crop.ratio;
  return r ? r * H / W : 0;
}

function turnCrop() {
  crop.turn = (crop.turn + (crop.flip ? 3 : 1)) % 4;
  const { x, y, w, h } = crop.box;
  crop.box = { x: 1 - y - h, y: x, w: h, h: w };
  drawCrop();
  if (crop.ratio) shapeCrop(crop.ratio);
  if (motionOn()) $('crop-stage').animate([{ transform: 'rotate(-90deg) scale(0.8)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 360, easing: EASE_OUT });
}

function flipCrop() {
  crop.flip = !crop.flip;
  crop.box.x = 1 - crop.box.x - crop.box.w;
  drawCrop();
  if (motionOn()) $('crop-stage').animate([{ transform: 'scaleX(-1)' }, { transform: 'none' }], { duration: 320, easing: EASE_OUT });
}

// "from" is the box when the finger went down; dx and dy are parts of the photo. A corner is such as "nw", or "" to move it all.
function moveCrop(from, corner, dx, dy) {
  const stage = $('crop-stage');
  const fit = (n, low, high) => Math.min(high, Math.max(low, n));
  if (!corner) {
    crop.box = { ...from, x: fit(from.x + dx, 0, 1 - from.w), y: fit(from.y + dy, 0, 1 - from.h) };
    placeCrop();
    return;
  }
  const left = corner.includes('w');
  const top = corner.includes('n');
  const roomW = left ? from.x + from.w : 1 - from.x;
  const roomH = top ? from.y + from.h : 1 - from.y;
  const leastW = Math.min(1, CROP_LEAST / stage.clientWidth);
  const leastH = Math.min(1, CROP_LEAST / stage.clientHeight);
  let w = fit(from.w + (left ? -dx : dx), Math.min(leastW, roomW), roomW);
  let h = fit(from.h + (top ? -dy : dy), Math.min(leastH, roomH), roomH);
  const r = cropRatio();
  if (r) {
    w = Math.min(Math.max(w, h * r), roomW, roomH * r);
    h = w / r;
  }
  crop.box = { x: left ? from.x + from.w - w : from.x, y: top ? from.y + from.h - h : from.y, w, h };
  placeCrop();
}

function installCrop() {
  const box = $('crop-box');
  box.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    const corner = e.target.dataset.corner || '';
    const from = { ...crop.box };
    const { width, height } = $('crop-stage').getBoundingClientRect();
    const move = (m) => { if (m.pointerId === e.pointerId) moveCrop(from, corner, (m.clientX - e.clientX) / width, (m.clientY - e.clientY) / height); };
    const end = (m) => {
      if (m.pointerId !== e.pointerId) return;
      for (const x of ['pointermove', 'pointerup', 'pointercancel']) box.removeEventListener(x, x === 'pointermove' ? move : end);
    };
    box.setPointerCapture(e.pointerId);
    box.addEventListener('pointermove', move);
    box.addEventListener('pointerup', end);
    box.addEventListener('pointercancel', end);
  });
  box.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!way) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.1 : 0.02;
    moveCrop({ ...crop.box }, e.target.dataset.corner || '', way[0] * step, way[1] * step);
  });
  window.addEventListener('resize', () => { if (crop.source) drawCrop(); });
}

async function saveCrop() {
  const { entry, turn, flip, box } = crop;
  if (!entry) return;
  if (!turn && !flip && box.w > 0.999 && box.h > 0.999) { closeCrop(); return; }
  $('btn-crop-save').disabled = true;
  const file = await croppedPhoto().catch(() => null);
  $('btn-crop-save').disabled = false;
  if (crop.entry !== entry) return; // closed meanwhile
  closeCrop();
  if (file) swapShare(entry, file); else originalKept(entry);
}

async function croppedPhoto() {
  const { entry, box } = crop;
  const [W, H] = cropSides();
  const w = Math.max(1, Math.round(box.w * W));
  const h = Math.max(1, Math.round(box.h * H));
  const k = Math.min(1, Math.sqrt(PHOTO_PIXELS / (w * h)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * k));
  canvas.height = Math.max(1, Math.round(h * k));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(k, k);
  ctx.translate(-Math.round(box.x * W), -Math.round(box.y * H));
  paintTurned(ctx, W, H);
  const from = typeOf(entry.file, entry.name);
  const type = from === 'image/png' || from === 'image/webp' ? from : seeThrough(canvas) ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.93));
  canvas.width = canvas.height = 0;
  if (!blob || !blob.size) return null;
  const ending = { 'image/png': '.png', 'image/webp': '.webp', 'image/jpeg': '.jpg' }[blob.type];
  const keep = blob.type === from ? endingOf(entry.name) || ending : ending;
  return new File([blob], 'photo' + keep, { type: blob.type, lastModified: Date.now() });
}

/* TRIM A VIDEO */

const TRIM_LEAST = 0.5;                     // seconds
const trim = { entry: null, index: null, points: [], from: 0, to: 0, length: 0, url: '', run: 0, plays: false, sizing: 0 };

async function openTrim(entry) {
  const run = ++trim.run;
  let index = null;
  try {
    if (!EDIT_VIDEO.test(typeOf(entry.file, entry.name))) throw cannotTrim('another kind');
    index = await readIndex(entry.file);
  } catch (err) { /* said below */ }
  if (run !== trim.run) return;
  const length = index ? videoLength(index) : 0;
  if (!index || length <= TRIM_LEAST) { toast(t('This video cannot be trimmed here. You can still send all of it.'), true); return; }
  Object.assign(trim, { entry, index, length, from: 0, to: length, points: startPoints(index).filter((x) => x <= length - TRIM_LEAST), url: URL.createObjectURL(entry.file), plays: false });
  const el = $('trim-video');
  el.src = trim.url;
  el.muted = false;
  if (entry.thumb) el.poster = entry.thumb; else el.removeAttribute('poster');
  for (const id of ['trim-from', 'trim-to']) $(id).max = length.toFixed(2);
  openCard('trim-overlay');
  showTrim();
  filmStrip(run).catch(() => {});
}

function closeTrim() {
  trim.run++;
  closeCard('trim-overlay');
  const el = $('trim-video');
  el.pause();
  el.removeAttribute('src');
  el.load();
  if (trim.url) URL.revokeObjectURL(trim.url);
  Object.assign(trim, { entry: null, index: null, url: '', plays: false });
  $('trim-strip').width = 1;
}

const trimTime = (s) => `${Math.floor(s / 60)}:${(Math.floor(s * 10 % 600) / 10).toFixed(1).padStart(4, '0')}`;

function showTrim() {
  const { from, to, length } = trim;
  $('trim-from').value = from.toFixed(2);
  $('trim-to').value = to.toFixed(2);
  $('trim-from').setAttribute('aria-valuetext', trimTime(from));
  $('trim-to').setAttribute('aria-valuetext', trimTime(to));
  $('trim-range').style.setProperty('--from', from / length);
  $('trim-range').style.setProperty('--to', to / length);
  $('trim-times').textContent = `${trimTime(from)} \u2013 ${trimTime(to)}`;
  $('btn-trim-save').disabled = from <= 0.001 && to >= length - 0.001;
  cancelAnimationFrame(trim.sizing);
  trim.sizing = requestAnimationFrame(() => {
    if (trim.index) $('trim-size').textContent = `${trimTime(trim.to - trim.from)} \u00b7 ${formatSize(trimmedSize(trim.index, trim.from, trim.to))}`;
  });
}

// The start goes to the nearest point where a video can be cut, so nothing of what is cut off stays in the file.
function onTrim(which, value) {
  const { points, length } = trim;
  if (which === 'from') {
    trim.from = points.reduce((a, x) => (Math.abs(x - value) < Math.abs(a - value) ? x : a), points[0] || 0);
    if (trim.to < trim.from + TRIM_LEAST) trim.to = Math.min(length, trim.from + TRIM_LEAST);
  } else {
    trim.to = Math.min(length, Math.max(value, TRIM_LEAST));
    if (trim.to < trim.from + TRIM_LEAST) trim.from = [...points].reverse().find((x) => x <= trim.to - TRIM_LEAST) || 0;
  }
  const el = $('trim-video');
  el.pause();
  trim.plays = false;
  el.currentTime = which === 'from' ? trim.from : Math.max(trim.from, trim.to - 0.05);
  showTrim();
}

// The arrow keys go from one starting point to the next: a small step would only jump back.
function onTrimKey(e) {
  const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
  if (!way) return;
  e.preventDefault();
  const at = trim.points.findIndex((x) => Math.abs(x - trim.from) < 0.001);
  onTrim('from', trim.points[Math.min(trim.points.length - 1, Math.max(0, at + (isRtl() ? -way : way)))]);
}

function playTrim() {
  const el = $('trim-video');
  if (!el.paused) { el.pause(); return; }
  if (el.currentTime < trim.from - 0.05 || el.currentTime >= trim.to - 0.1) el.currentTime = trim.from;
  trim.plays = true;
  Promise.resolve(el.play()).catch(() => {});
}

function installTrim() {
  const el = $('trim-video');
  const word = () => setWord('btn-trim-play', t(el.paused ? 'Play' : 'Pause'));
  el.onplay = el.onpause = word;
  el.ontimeupdate = () => {
    if (trim.length) $('trim-range').style.setProperty('--now', el.currentTime / trim.length);
    if (trim.plays && el.currentTime >= trim.to) { el.pause(); el.currentTime = trim.from; trim.plays = false; }
  };
  word();
}

// Small pictures from the whole video, behind the two handles
async function filmStrip(run) {
  const canvas = $('trim-strip');
  const el = document.createElement('video');
  el.muted = el.playsInline = true;
  el.preload = 'auto';
  el.src = trim.url;
  const once = (name) => new Promise((resolve, reject) => {
    el.addEventListener(name, resolve, { once: true });
    el.addEventListener('error', reject, { once: true });
    setTimeout(reject, 5000);
  });
  await once('loadeddata');
  if (run !== trim.run) return;
  const many = 8;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  for (let i = 0; i < many; i++) {
    const seen = once('seeked');
    el.currentTime = trim.length * (i + 0.5) / many;
    await seen;
    if (run !== trim.run) return;
    const cell = w / many;
    const k = Math.max(cell / el.videoWidth, h / el.videoHeight);
    ctx.save();
    ctx.beginPath();
    ctx.rect((isRtl() ? many - 1 - i : i) * cell, 0, cell, h);
    ctx.clip();
    ctx.drawImage(el, (isRtl() ? many - 1 - i : i) * cell + (cell - el.videoWidth * k) / 2, (h - el.videoHeight * k) / 2, el.videoWidth * k, el.videoHeight * k);
    ctx.restore();
  }
  el.removeAttribute('src');
  el.load();
}

async function saveTrim() {
  const { entry, index, from, to } = trim;
  if (!entry) return;
  $('btn-trim-save').disabled = true;
  const playable = $('trim-video').readyState > 0;
  let file = null;
  try {
    const blob = trimmed(index, from, to);
    file = new File([blob], 'video' + (endingOf(entry.name) || '.mp4'), { type: blob.type, lastModified: Date.now() });
    await readIndex(file);
    if (playable && !await opensHere(file)) file = null;
  } catch (err) { file = null; }
  if (trim.entry !== entry) return; // closed meanwhile
  closeTrim();
  if (file) swapShare(entry, file); else originalKept(entry);
}

// A last look before it takes the place of the original
function opensHere(file) {
  return new Promise((resolve) => {
    const el = document.createElement('video');
    const url = URL.createObjectURL(file);
    const done = (ok) => { el.removeAttribute('src'); el.load(); URL.revokeObjectURL(url); resolve(ok); };
    el.muted = true;
    el.preload = 'auto';
    el.onloadeddata = () => { el.onerror = null; done(el.duration > 0); };
    el.onerror = () => done(false);
    setTimeout(() => resolve(true), 6000); // slow is not broken
    el.src = url;
  });
}
