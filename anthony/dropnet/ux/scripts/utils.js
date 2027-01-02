/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Shared helpers.

'use strict';

/* MISC */

function categorize(file) {
  const mime = file.type || '';
  if (mime) {
    if (mime.startsWith('image/')) return 'images';
    if (mime.startsWith('video/')) return 'videos';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime === 'application/pdf') return 'documents';
    if (/zip|rar|tar|compress|7z|x-iso/.test(mime)) return 'archives';
    if (/executable|package|apk|dmg/.test(mime)) return 'software';
  }
  const dot = (file.name || '').lastIndexOf('.');
  if (dot >= 0) {
    const ext = file.name.slice(dot + 1).toLowerCase();
    if (EXT_CATEGORY[ext]) return EXT_CATEGORY[ext];
  }
  if (mime.startsWith('text/')) return 'documents';
  return 'other';
}

// Unbiased secure random integer from 0 to max - 1.
function randomInt(max) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
}

function makeCode() {
  let code = '';
  for (let i = 0; i < CODE_LEN; i++) {
    code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return code;
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unit = 'B';
  for (const u of units) {
    if (value < 1024) break;
    value /= 1024;
    unit = u;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${unit}`;
}

function guessDeviceName() {
  const ua = navigator.userAgent;
  let base = 'Device';
  if (/iPhone/i.test(ua)) base = 'iPhone';
  else if (/iPad/i.test(ua)) base = 'iPad';
  else if (/CrOS|Googlebook|Android/i.test(ua)) base = platformInfo(ua).label;
  else if (/Windows/i.test(ua)) base = 'Windows PC';
  else if (/Macintosh|Mac OS/i.test(ua)) base = 'Mac';
  else if (/Linux/i.test(ua)) base = 'Linux PC';
  return `${base} ${Math.floor(100 + Math.random() * 900)}`;
}

// The service that introduces devices is down, too busy, or cut off from here.
function serviceTrouble(err) {
  return !!err && ['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type) && !err.retryable;
}

function describePeerError(err) {
  const type = err && err.type;
  if (serviceTrouble(err)) return t('The service that connects devices is not answering. Check your internet, then try again in a minute');
  switch (type) {
    case 'peer-unavailable': return t('Room not found - check the code and make sure the sender is still sharing');
    case 'network': return err.message === t('Timed out connecting')
      ? 'Connection timed out - make sure both devices are on the same Wi-Fi (not a guest network) and try again'
      : (err.message || t('Network problem - try again'));
    case 'browser-incompatible': return t('This browser does not support direct connections');
    case 'unavailable-id': return t('That room code is taken - try again');
    default: return (err && err.message) || t('Something went wrong - try again');
  }
}

function setPickStatus(text, isError) {
  const el = $('pick-status');
  el.hidden = !text;
  el.textContent = text || '';
  el.classList.toggle('error', !!isError);
}

function shareUrl() {
  return location.origin + location.pathname + '?room=' + state.code;
}

function copyText(text, okMsg, fallbackMsg) {
  (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject())
    .then(() => toast(okMsg))
    .catch(() => toast(fallbackMsg || text));
}

function renderQr() {
  drawQr($('live-qr'), shareUrl());
}

function drawQr(canvas, link, most = 240) {
  try {
    const qr = window.qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    const n = qr.getModuleCount();
    const quiet = 4; // white margin that scanners need
    const scale = Math.floor(most / (n + quiet * 2));
    const size = (n + quiet * 2) * scale;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
      }
    }
  } catch (err) { /* QR is optional */ }
}

// Fills the screen, so it can be scanned from further away.
function openBigQr(link, text) {
  drawQr($('qr-big'), link, 1000);
  $('qr-big-text').textContent = text;
  openCard('qr-overlay');
}

function closeBigQr() {
  if (!$('qr-overlay').hidden) closeCard('qr-overlay');
}

function toast(text, force) {
  if (!state.settings.toasts && !force) return;
  const el = $('toast');
  const same = !el.hidden && el.textContent === text;
  el.style.setProperty('--toast-top', Math.round(Math.max(0, document.querySelector('.app-bar').getBoundingClientRect().bottom) + 8) + 'px');
  if (!same) {
    el.textContent = text;
    if (!el.hidden) for (const x of el.getAnimations()) x.cancel();
    if (!el.hidden && motionOn()) el.animate([{ opacity: 0.4, transform: 'translateX(-50%) scale(0.94)' }, { opacity: 1, transform: 'translateX(-50%)' }], 200);
    el.hidden = false;
  }
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => { el.hidden = true; }, 3200);
}

function setAboutStatus(id, text) {
  const el = $(id);
  if (!el) return;
  el.textContent = text;
  el.hidden = !text;
}

function openOnClick(note, details) {
  note.onclick = () => { window.focus(); openFromNotification(details.data && details.data.screen); note.close(); };
}

async function showSystemNotification(title, options, askPermission) {
  if (!('Notification' in window)) return false;
  let permission = Notification.permission;
  if (permission === 'default' && askPermission) {
    try { permission = await Notification.requestPermission(); } catch (err) { return false; }
  }
  if (permission !== 'granted') return false;
  const details = Object.assign({
    icon: 'ux/images/dropnet-192.png',
    badge: 'ux/images/dropnet-192.png',
  }, options);
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && reg.showNotification) {
        await reg.showNotification(title, details);
        return true;
      }
    }
    openOnClick(new Notification(title, details), details);
    return true;
  } catch (err) {
    try {
      delete details.actions; // only allowed through the service worker
      delete details.renotify;
      openOnClick(new Notification(title, details), details);
      return true;
    } catch (fallbackErr) {
      return false;
    }
  }
}

function compareVersions(a, b) {
  const left = String(a).split('.').map(Number);
  const right = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const diff = (left[i] || 0) - (right[i] || 0);
    if (diff) return diff;
  }
  return 0;
}

function isStandalone() {
  return window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    window.navigator.standalone === true;
}

function readImageAsWallpaper(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image failed'));
      img.onload = () => {
        try {
          const max = 1600;
          let w = img.width, h = img.height;
          const scale = Math.min(1, max / Math.max(w, h));
          w = Math.max(1, Math.round(w * scale));
          h = Math.max(1, Math.round(h * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          let dataUrl = canvas.toDataURL('image/jpeg', 0.86);
          if (dataUrl.length > 2500000) dataUrl = canvas.toDataURL('image/jpeg', 0.72);
          resolve(dataUrl);
        } catch (err) { reject(err); }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function rgbToHue(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const d = max - min;
  if (d === 0) return null;
  let h;
  switch (max) {
    case r: h = ((g - b) / d) % 6; break;
    case g: h = (b - r) / d + 2; break;
    default: h = (r - g) / d + 4; break;
  }
  h = Math.round(h * 60);
  return h < 0 ? h + 360 : h;
}

// The color of the device. Only installed apps on a computer and a few browsers are told about it; others get null.
function getDeviceAccentHue() {
  const probe = document.createElement('div');
  probe.style.cssText = 'display: none; accent-color: auto; color: rgb(1 2 3)'; // not the accent color of this page, which it would be otherwise
  probe.style.color = 'AccentColor';
  document.body.appendChild(probe);
  const [r, g, b] = (getComputedStyle(probe).color.match(/\d+/g) || [1, 2, 3]).map(Number);
  probe.remove();
  if ([[1, 2, 3], [0, 117, 255]].some((x) => x.join() === [r, g, b].join())) return null; // unknown, or the blue that every device gets
  return rgbToHue(r, g, b);
}

// It may have changed since the last visit
function followDevice() {
  if (state.settings.accentSource !== 'device') return;
  const hue = getDeviceAccentHue();
  if (hue == null || hue === state.settings.customAccentHue) return;
  state.settings.customAccentHue = hue;
  saveSettings();
  applySettings(true);
}

async function getWallpaperHue() {
  const { wallpaper } = state.settings;
  if (WALLPAPERS[wallpaper]) return WALLPAPERS[wallpaper].hue;
  if (wallpaper !== 'custom' || !state.wallpaperData) return null;
  if (!Number.isFinite(state.customWallpaperHue)) state.customWallpaperHue = await computeCustomWallpaperHue(state.wallpaperData);
  return state.customWallpaperHue;
}

// Once the color was matched, it goes along with every new wallpaper
async function followWallpaper() {
  if (state.settings.accentSource !== 'wallpaper') return;
  const hue = await getWallpaperHue();
  if (hue == null || hue === state.settings.customAccentHue || state.settings.accentSource !== 'wallpaper') return;
  state.settings.customAccentHue = hue;
  saveSettings();
  applySettings(true);
  renderSettings();
}

// The color there is most of in a picture. Gray, black and white do not count, and a picture with nothing else has none.
function mainHue(data) {
  const parts = new Array(36).fill(0);
  let n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 20) continue;
    n++;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const strong = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    if (strong > 0.06) parts[Math.floor(rgbToHue(r, g, b) / 10) % 36] += strong;
  }
  const near = (i) => [-1, 0, 1].map((x) => parts[(i + x + 36) % 36]);
  const sums = parts.map((_, i) => near(i).reduce((a, x) => a + x, 0));
  const best = sums.indexOf(Math.max(...sums));
  if (!n || sums[best] / n < 0.012) return null;
  const [left, , right] = near(best);
  return Math.round(best * 10 + 5 + 10 * (right - left) / sums[best] + 360) % 360;
}

function computeCustomWallpaperHue(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(null);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 48;
        canvas.height = 48;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0, 48, 48);
        resolve(mainHue(ctx.getImageData(0, 0, 48, 48).data));
      } catch (err) { resolve(null); }
    };
    img.src = dataUrl;
  });
}

function refreshInstallButton() {
  const btn = $('btn-install-app');
  if (!btn) return;
  const installed = isStandalone();
  btn.hidden = installed;
  btn.title = state.installPrompt
    ? t('Install DropNet on this device')
    : t('How to install DropNet');
  if (installed) setAboutStatus('install-status', '');
}

// Closes the connections once the goodbye is through: it waits behind the parts of a file that were sent before it.
function destroyLater(peer, conns) {
  const until = Date.now() + 2500;
  const queued = (conn) => { const dc = conn.dataChannel; return conn.open && ((conn.bufferSize || 0) > 0 || (dc && dc.readyState === 'open' && dc.bufferedAmount > 0)); };
  const look = () => {
    if (Date.now() < until && conns.some(queued)) { setTimeout(look, 50); return; }
    setTimeout(() => { try { peer.destroy(); } catch (err) { /* ignore */ } }, 300);
  };
  look();
}

function stopPeer() {
  dataAgreed = false;
  releaseWakeLock();
  const rx = state.rx;
  const old = state.peer;
  // Say goodbye first, so the other side does not try to reconnect.
  if (state.live) {
    for (const conn of state.conns.values()) {
      try { if (conn.open && supports(conn, '0.2.61')) conn.send({ t: 'bye' }); } catch (err) { /* ignore */ }
    }
    clearChat();
  } else if (rx.token && rx.conn && rx.conn.open) {
    try { rx.conn.send({ t: 'leave' }); } catch (err) { /* ignore */ }
  }
  const wasLive = state.live;
  state.live = false;
  clearInterval(state.watch);
  for (const x of state.members.values()) clearTimeout(x.timer);
  state.members = new Map();
  $('live-panel').hidden = true;
  refreshDock();
  rx.run++;
  if (rx.token) forgetRoom();
  rx.fresh = false;
  rx.token = '';
  rx.reconnecting = false;
  rx.asking = false;
  rx.conn = null;
  stopHeartbeat();
  if (rx.wake) rx.wake();
  for (const req of state.joinRequests) {
    try { req.conn.close(); } catch (err) { /* ignore */ }
  }
  state.joinRequests = [];
  state.activeJoinRequest = null;
  const joinOv = $('join-request-overlay');
  if (joinOv) {
    joinOv.classList.remove('open');
    joinOv.hidden = true;
    clearTimeout(joinOv._hideTimer);
  }
  state.peer = null;
  if (old) destroyLater(old, [...state.conns.values()]);
  state.conns = new Map();
  state.devices = new Map();
  state.sendStatus = new Map();
  if (wasLive) {
    endShare();
    state.guestFiles = [];
    resetReceiver();
    $('guest-files').hidden = true;
  }
  renderDevices();
  renderDropList();
}
