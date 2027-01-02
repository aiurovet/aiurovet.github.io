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

// Phones do not always say what kind of file it is, so fall back to the ending of its name.
const TYPE_BY_ENDING = {
  jpg: 'image/jpeg', jpeg: 'image/jpeg', jfif: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', avif: 'image/avif',
  bmp: 'image/bmp', heic: 'image/heic', heif: 'image/heif', hif: 'image/heif',
  mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska', '3gp': 'video/3gpp',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', ogg: 'audio/ogg', opus: 'audio/ogg', flac: 'audio/flac',
};

function typeOf(file, name) {
  const called = String(name || file.name || '');
  if (RAW_ENDS.test(called)) return RAW_TYPE;
  if (PSD_ENDS.test(called)) return PSD_TYPE;
  if (TIFF_ENDS.test(called) || file.type === 'image/x-tiff') return TIFF_TYPE;
  const type = file.type || '';
  if (type && type !== 'application/octet-stream') return type;
  const ending = called.toLowerCase().split('.').pop();
  return TYPE_BY_ENDING[ending] || type;
}

let thumbWork = Promise.resolve();

function goodThumb(data) {
  return typeof data === 'string' && data.length <= THUMB_MAX && THUMB_FORMAT.test(data);
}

// One after another, so adding many photos does not freeze the page.
function makeThumbs(entries) {
  for (const entry of entries) {
    thumbWork = thumbWork.then(async () => {
      if (!shareByUid(entry.uid)) return; // removed meanwhile
      const data = await thumbData(entry.file, entry.name);
      if (!data) return;
      entry.thumb = data;
      paintThumb(entry.uid);
      shareThumbs();
    }).catch(() => {}); // one odd file must not stop the rest
  }
}

// The sender could not make one, but we have the file now and may be able to.
function thumbAfterPickup(f, blob) {
  if (thumbOf(f)) return;
  thumbWork = thumbWork.then(async () => {
    const data = await thumbData(blob, f.name);
    if (!data || !state.rx.saves.has(f.uid)) return;
    state.rx.thumbs.set(f.uid, data);
    paintThumb(f.uid);
  }).catch(() => {});
}

const FONT_ENDS = /\.(ttf|otf|woff2?)$/i;

// Two letters of a font, or its first signs when it has no letters
async function fontThumb(file) {
  const family = `dropnet-thumb-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const face = new FontFace(family, await file.arrayBuffer());
  await face.load();
  document.fonts.add(face);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = THUMB_SIDE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f3eefc';
    ctx.fillRect(0, 0, THUMB_SIDE, THUMB_SIDE);
    ctx.fillStyle = '#2b2140';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `${THUMB_SIDE * 0.56}px "${family}"`;
    const m = ctx.measureText('Aa');
    const [up, down] = [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
    if (!(up + down > 4) || !(m.width > 4)) return null;
    const k = Math.min(1.3, THUMB_SIDE * 0.72 / Math.max(m.width, up + down));
    ctx.font = `${THUMB_SIDE * 0.56 * k}px "${family}"`;
    ctx.fillText('Aa', THUMB_SIDE / 2, THUMB_SIDE / 2 + (up - down) * k / 2);
    return canvas;
  } finally { document.fonts.delete(face); }
}

async function thumbData(file, name) {
  const font = FONT_ENDS.test(name || file.name || '') && file.size <= 20 * 1024 * 1024;
  const canvas = await (font ? fontThumb(file) : drawThumb(file, typeOf(file, name))).catch(() => null);
  if (!canvas) return '';
  for (const quality of [0.72, 0.5, 0.3]) {
    const data = canvas.toDataURL('image/jpeg', quality);
    if (goodThumb(data)) return data;
  }
  return '';
}

async function drawThumb(file, type) {
  if (ODD_TYPES.includes(type)) return file.size <= ODD_MAX ? oddThumb(file, type === TIFF_TYPE) : null;
  if (/^image\/(?!svg)/.test(type) && file.size <= THUMB_SOURCE_MAX) {
    const other = /hei[cf]/.test(type);
    if (other && heic.needed) return heicThumb(file);
    try {
      const bmp = await createImageBitmap(file);
      try { return shrink(bmp, bmp.width, bmp.height); } finally { bmp.close(); }
    } catch (err) {
      return (await imageElement(file, type)) || (other ? heicThumb(file) : null); // Safari opens HEIC photos only this way
    }
  }
  if (type.startsWith('video/')) return videoFrame(file, type);
  return null;
}

async function oddThumb(file, tiff) {
  const photo = await oddPhoto(file, THUMB_SIDE, tiff);
  try { return shrink(photo, photo.width, photo.height); } finally { if (photo.close) photo.close(); }
}

async function heicThumb(file) {
  const bmp = await heicBitmap(file, THUMB_SIDE);
  try { return shrink(bmp, bmp.width, bmp.height); } finally { bmp.close(); }
}

function imageElement(file, type) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file.type === type ? file : file.slice(0, file.size, type));
    const done = (canvas) => { clearTimeout(timer); URL.revokeObjectURL(url); resolve(canvas); };
    const timer = setTimeout(() => done(null), 10000);
    img.onload = () => { try { done(shrink(img, img.naturalWidth, img.naturalHeight)); } catch (err) { done(null); } };
    img.onerror = () => done(null);
    img.src = url;
  });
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

// Phones load video data only when it plays, so this plays it silently for a moment.
function videoFrame(file, type) {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file.type === type ? file : file.slice(0, file.size, type));
    let over = false;
    const done = (canvas) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    const grab = () => {
      if (over || video.readyState < 2 || !video.videoWidth) return;
      try { done(shrink(video, video.videoWidth, video.videoHeight)); } catch (err) { done(null); }
    };
    const timer = setTimeout(() => { grab(); done(null); }, 10000);
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('muted', '');
    video.preload = 'auto';
    // Some phones skip videos that are not on the page.
    video.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:0.01;pointer-events:none';
    video.onerror = () => done(null);
    video.onloadedmetadata = () => {
      const at = Math.min(1, (Number.isFinite(video.duration) ? video.duration : 0) / 2); // the first frame is often black
      video.onseeked = () => setTimeout(grab, 60);
      try { video.currentTime = at; } catch (err) { /* playing also works */ }
      Promise.resolve(video.play()).catch(() => {});
    };
    video.ontimeupdate = () => { if (video.currentTime > 0.3) grab(); };
    document.body.appendChild(video);
    video.src = url;
    video.load();
  });
}

/* Passing them on. Each connection remembers what it already sent. */

function sendThumbs(conn, files) {
  if (!conn || !conn.open) return;
  conn._thumbs = conn._thumbs || new Set();
  for (const f of files) {
    if (!f.thumb || isOnce(f) || conn._thumbs.has(f.uid)) continue;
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
  if (isOnce(f) && !f.file && !f.own && !state.rx.saves.has(f.uid)) return '';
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
  box.classList.toggle('is-film', f.category === 'videos' && !!thumb);
  if (!thumb && !(full && PLAYABLE.test(typeOf(full, f.name))) && !couldStreamFile(f) && !toolFor(f) && !(tapOf(f, row) === 'options' && isOwnRow(f, row))) return;
  const main = row.querySelector('.file-main');
  main.classList.add('can-preview');
  main.onclick = (e) => {
    if (e.target.closest('select, button') || (state.rx.selecting && row.dataset.share !== '1')) return;
    tapFile(f, row);
  };
  box.setAttribute('role', 'button');
  box.tabIndex = 0;
  box.setAttribute('aria-label', t(toolFor(f) ? 'Open' : 'Preview') + ': ' + f.name);
  box.onclick = (e) => { if (state.rx.selecting && row.dataset.share !== '1') return; e.stopPropagation(); tapFile(f, row); };
  box.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapFile(f, row); } };
}

// A preview arrived later: update the row without rebuilding the list.
function paintThumb(uid) {
  for (const row of document.querySelectorAll('.file-row[data-uid]')) {
    const id = Number(row.dataset.uid);
    const list = row.dataset.share === '1' ? state.files : state.rx.files;
    const f = list.find((x) => x.uid === id);
    if (f && (f.uid === uid || (f.own && f.ref === uid))) fillIcon(row, f);
  }
  if (isPiled()) renderPile();
  refreshAlbum();
}

// The whole file, if this device has it.
function fullBlob(f) {
  if (f.file) return f.file;
  if (f.own) return (state.offers.find((x) => x.uid === f.ref) || {}).file || null;
  const save = state.rx.saves.get(f.uid);
  return save ? save.blob : null;
}

let previewUrl = '';
const preview = { file: null };

/* Moving between the photos of a list */

const album = { list: '', uid: 0 };

function isPhoto(f) {
  const blob = fullBlob(f);
  return /^image\/(?!svg)/.test(typeOf(blob || { type: f.mime }, f.name)) && !!(blob || thumbOf(f) || couldStreamFile(f));
}

function rowFile(row) {
  const list = row.dataset.share === '1' ? state.files : state.rx.files;
  return list.find((x) => x.uid === Number(row.dataset.uid));
}

// The photos as they are listed now, so sorting, filters and new files are respected.
function albumRows() {
  const list = album.list && $(album.list);
  return list ? [...list.querySelectorAll('.file-row[data-uid], .album-tile[data-uid]')].filter((row) => { const f = rowFile(row); return f && isPhoto(f); }) : [];
}

function showSteps() {
  const rows = albumRows();
  const i = rows.findIndex((row) => Number(row.dataset.uid) === album.uid);
  const on = i >= 0 && rows.length > 1;
  $('preview-steps').hidden = !on;
  $('preview-body').classList.toggle('has-steps', on);
  if (!on) return;
  $('preview-count').textContent = `${i + 1} / ${rows.length}`;
  $('btn-prev-photo').disabled = i === 0;
  $('btn-next-photo').disabled = i === rows.length - 1;
}

function stepPhoto(by) {
  const rows = albumRows();
  const i = rows.findIndex((row) => Number(row.dataset.uid) === album.uid);
  const row = i < 0 ? null : rows[i + by];
  if (!row) return false;
  openPreview(rowFile(row), row);
  return true;
}

function installPhotoSwipe() {
  const box = $('preview-body');
  let from = null;
  box.addEventListener('touchstart', (e) => {
    from = e.touches.length === 1 && !$('preview-steps').hidden ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  box.addEventListener('touchend', (e) => {
    if (!from || e.touches.length || (window.visualViewport && window.visualViewport.scale > 1.05)) return; // zoomed in: they look around
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    from = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) stepPhoto(dx < 0 ? 1 : -1);
  }, { passive: true });
}

function openPreview(f, row = null) {
  if (toolFor(f)) { openTool(f); return; }
  clearPreview();
  const list = row && isPhoto(f) && row.closest('[id]');
  album.list = list ? list.id : '';
  album.uid = row ? Number(row.dataset.uid) : 0;
  const box = $('preview-body');
  const blob = fullBlob(f);
  const thumb = thumbOf(f);
  const streaming = !blob && canStreamFile(f);
  const soon = !blob && !streaming && couldStreamFile(f);
  const type = blob ? typeOf(blob, f.name) : streaming ? typeOf({ type: f.mime }, f.name) : '';
  let el = null;
  let note = '';
  const say = (text) => {
    $('preview-note').hidden = !text;
    $('preview-note').textContent = text ? t(text) : '';
  };
  const small = () => {
    if (!thumb) return null;
    const img = document.createElement('img');
    img.alt = f.name;
    img.src = thumb;
    return img;
  };
  if ((blob || streaming) && PLAYABLE.test(type)) {
    if (blob) previewUrl = URL.createObjectURL(blob.type === type ? blob : blob.slice(0, blob.size, type));
    const src = blob ? previewUrl : streamUrl(f);
    const kind = type.split('/')[0];
    const failed = () => {
      if (!$('preview-body').contains(el) && kind !== 'image') return; // closed meanwhile
      const again = small();
      if (kind !== 'image') { el.replaceWith(...(again ? [again] : [])); }
      say(blob ? 'This browser cannot show this file, but the file itself is fine.' : 'This cannot be played from here. Pick up the file to open it.');
    };
    if (kind === 'image') {
      // Show the small picture at once and swap in the real one when it is ready.
      el = small() || document.createElement('img');
      el.alt = f.name;
      const full = new Image();
      const shown = el;
      full.onload = () => { if (shown.isConnected) { shown.src = src; if (streaming) say('Shown from the other device. Pick up the file to keep it.'); } };
      // Most browsers cannot show an iPhone photo, and none a camera photo, a TIFF or a Photoshop file, so they get it as a JPG.
      const odd = ODD_TYPES.includes(type);
      const other = async () => {
        if (!streaming) say('Opening the photo…');
        const whole = blob || await (await fetch(src)).blob();
        const jpg = await (odd ? oddJpg(whole, true, type === TIFF_TYPE) : heicJpg(whole));
        if (!shown.isConnected) return;
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        previewUrl = URL.createObjectURL(jpg);
        shown.src = previewUrl;
        const many = odd ? developer.last.many : 1;
        say(streaming ? 'Shown from the other device. Pick up the file to keep it.' : many > 1 ? t('Page 1 of {n}. Join it into a PDF to see all pages.', { n: many }) : '');
      };
      const broken = () => { if (shown.isConnected) failed(); };
      const heicHere = odd || /hei[cf]/.test(type);
      full.onerror = () => { if (!shown.isConnected) return; if (heicHere) other().catch(broken); else failed(); };
      if (streaming) note = 'Loading from the other device…';
      if (odd || (heicHere && heic.needed)) { if (!streaming) note = 'Opening the photo…'; other().catch(broken); } else full.src = src;
    } else {
      el = document.createElement(kind);
      el.playsInline = true;
      el.preload = 'auto';
      if (thumb && kind === 'video') el.poster = thumb;
      if (!streaming) el.onerror = failed;
      else {
        note = 'Loading from the other device…';
        const holding = kind === 'video' ? checkSpeed(f, el, () => {
          stopPlayer(el);
          const again = small();
          el.replaceWith(...(again ? [again] : []));
          say('This video needs a faster connection and cannot be played from here. Pick up the file to watch it.');
        }) : () => false;
        watchStream(el, say, src, failed, () => !state.rx.files.some((x) => x.uid === f.uid), holding, () => ranges.ready.has(`${f.uid}:${Math.floor(el.currentTime / el.duration * f.size / BLOCK)}`));
      }
      el.muted = false;
      el.volume = 1;
      if (kind === 'video') watchSound(el, say);
      el.src = src;
      Promise.resolve(el.play()).catch(() => {}); // opened by a tap, so it may start
    }
  } else if (soon) {
    el = small() || document.createElement('div');
    note = 'Loading from the other device…';
    const shown = el;
    streamReady().then((ready) => {
      if (!shown.isConnected || $('preview-overlay').hidden) return; // closed meanwhile
      if (ready) openPreview(f, row);
      else say('This is a small preview. Pick up the file to see it in full.');
    });
  } else if (thumb) {
    el = small();
    if (!blob) note = 'This is a small preview. Pick up the file to see it in full.';
  }
  if (!el) { closePreview(); return; }
  box.appendChild(el);
  if (el.matches('video, audio')) startPlayer(f, row, el); else showWholePhoto(f, el);
  showSteps();
  $('preview-name').textContent = f.name;
  say(note);
  $('preview-overlay').hidden = false;
  growFile($('preview-overlay'), $('preview-body'));
  requestAnimationFrame(() => $('preview-overlay').classList.add('open'));
}

// Says how it goes while a file plays from the other device.
function watchStream(el, say, src, failed, gone, holding, here) {
  let timer = 0;
  let restarts = 0;
  let played = 0;
  // Starts the player again where it was, when it gave up or hangs although the room is connected.
  const restart = () => {
    if (!el.isConnected) return;
    if ((!played && el.error) || gone() || ++restarts > 4) { failed(); return; }
    const at = el.currentTime || played;
    const go = !el.paused || el.error;
    dropQueued((x) => !x.urgent);
    el.src = `${src}?again=${Date.now()}`;
    el.currentTime = at;
    if (go) Promise.resolve(el.play()).catch(() => {});
    say('Loading from the other device…');
    wait();
  };
  el.onerror = () => setTimeout(restart, played ? 1000 : 0);
  let last = 0;
  el.addEventListener('timeupdate', () => {
    if (el.readyState < 2 || el.currentTime === last) return;
    if (played && !el.seeking && el.currentTime - last > 0 && el.currentTime - last < 1) smooth += el.currentTime - last;
    last = el.currentTime;
    played = last || played;
    if (smooth > 10) { smooth = 0; restarts = 0; }
  });
  let smooth = 0;
  const hang = setInterval(() => {
    if (!el.isConnected) { clearInterval(hang); return; }
    if (el.readyState < 3 && gone()) { clearInterval(hang); failed(); return; } // the sender left
    if (el.readyState > 2 || el.error || holding()) { stuckAt = 0; return; }
    if (!stuckAt) stuckAt = Date.now();
    const now = Date.now();
    if ((now - Math.max(stuckAt, ranges.cameAt) > 15000 && !ranges.active) || (now - stuckAt > 15000 && here())) { stuckAt = 0; restart(); }
  }, 1000);
  let stuckAt = 0;
  let stops = 0;
  const slow = () => say('This is loading slowly. Pick up the file to play it smoothly.');
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => { if (el.isConnected && !holding()) slow(); }, 10000); };
  el.addEventListener('playing', () => {
    clearTimeout(timer);
    if (stops < 3 && !holding()) say('Playing from the other device. Pick up the file to keep it.');
  });
  el.addEventListener('waiting', () => {
    if (el.seeking) { wait(); return; }
    if (el.currentTime > 0) stops++;
    if (stops >= 3 && !holding()) slow(); else wait();
  });
  el.addEventListener('pause', () => clearTimeout(timer));
  wait();
}

// Some films carry sound that the browser cannot play, and then it plays them silently.
function watchSound(el, say) {
  const check = () => {
    if (el.currentTime < 3 || el.seeking) return;
    el.removeEventListener('timeupdate', check);
    if (el.webkitAudioDecodedByteCount === 0 && el.webkitVideoDecodedByteCount > 0) say('This browser found no sound it can play in this video.');
  };
  el.addEventListener('timeupdate', check);
}

// A photo fills the screen, and the buttons around it take its colors.
function showWholePhoto(f, el) {
  preview.file = f;
  const ov = $('preview-overlay');
  ov.classList.add('is-photo');
  const blob = fullBlob(f);
  $('btn-edit-photo').hidden = !canEditPhoto(f);
  $('btn-photo-info').hidden = !blob || !(canClean(blob, f.name) || isRaw(blob, f.name));
  $('btn-save-jpg').hidden = !blob || !hasJpg(blob, f.name);
  const paint = (seed) => playerColors(seed.weak ? accentSeed() : seed, 'dark').forEach((c, i) => ov.style.setProperty('--pl-' + 'bnpostu'[i], c));
  const look = () => {
    if (!el.isConnected) return;
    el.classList.toggle('is-small', el.src === thumbOf(f)); // the small one is shown as large as the real one will be
    try { paint(seedOf(el)); } catch (err) { paint(accentSeed()); }
  };
  paint(accentSeed());
  if (el.tagName !== 'IMG') return;
  el.addEventListener('load', look);
  if (el.complete && el.naturalWidth) look();
}

function stopPlayer(el) { // or it goes on loading
  el.onerror = null;
  el.pause();
  el.removeAttribute('src');
  el.load();
}

function closePreview() {
  const ov = $('preview-overlay');
  if (ov.hidden) return false;
  shrinkPhoto();
  ov.classList.remove('open');
  ov.hidden = true;
  clearPreview();
  return true;
}

function clearPreview() {
  const media = $('preview-body').querySelector('video, audio');
  leavePlayer();
  if (media) stopPlayer(media);
  $('preview-body').innerHTML = '';
  $('preview-overlay').classList.remove('is-photo');
  preview.file = null;
  forgetBlocks();
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = '';
}
