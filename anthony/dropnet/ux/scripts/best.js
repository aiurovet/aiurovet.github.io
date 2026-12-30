/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// A small cheer for a personal best, the numbers of each trusted device, and your stats as a picture.

'use strict';

/* PERSONAL BEST */

const BEST_AFTER = 3;                       // not for the first few files, when everything is a record
const BEST_FROM = 50 * 1024 * 1024;         // a big file is at least this big
const BEST_WAITS_MS = 1500;
const best = { fast: 0, big: 0, timer: 0 };

// `was` is from before this file. In a batch only the last word counts, when everything has arrived.
function noteBest(was, now) {
  if (was.in + was.out < BEST_AFTER) return;
  if (was.fast && now.fast > was.fast * 1.05) best.fast = now.fast;
  if (was.big && now.big > was.big && now.big >= BEST_FROM) best.big = now.big;
  if (!best.fast && !best.big) return;
  clearTimeout(best.timer);
  best.timer = setTimeout(cheerBest, BEST_WAITS_MS);
}

function cheerBest() {
  const { active, queue } = state.rx;
  if (active || queue.length) { best.timer = setTimeout(cheerBest, BEST_WAITS_MS); return; }
  const [text, value] = best.fast ? ['Your fastest pick-up yet', formatSpeed(best.fast)] : ['Your biggest file yet', formatSize(best.big)];
  best.fast = best.big = 0;
  if (document.hidden) return;
  eggSign(`<span>\ud83c\udfc6 ${escapeHtml(t(text))}</span><b class="egg-code">${escapeHtml(value)}</b>`, 'is-best');
  eggRain(null, 26, 'is-confetti');
  haptic([18, 40, 18]);
}

/* WITH EACH TRUSTED DEVICE */

// { id of the pair: { out, outBytes, in, inBytes, fast, at } }. Gone as soon as the device is removed.
const PAIR_STATS_KEY = 'dropnet-pair-stats';

function readPairStats() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(PAIR_STATS_KEY)); } catch (err) { /* nothing usable */ }
  const list = {};
  if (!raw || typeof raw !== 'object') return list;
  for (const { id } of trustedPairs()) {
    const x = raw[id];
    if (x && typeof x === 'object') list[id] = Object.fromEntries(['out', 'outBytes', 'in', 'inBytes', 'fast', 'at'].map((k) => [k, countOf(x[k])]));
  }
  return list;
}

function savePairStats(list) {
  try {
    if (Object.keys(list).length) localStorage.setItem(PAIR_STATS_KEY, JSON.stringify(list)); else localStorage.removeItem(PAIR_STATS_KEY);
  } catch (err) { /* storage full or blocked */ }
}

// The trusted device at the other end, if it is one.
function pairOf(conn) {
  const pair = conn && (conn._pair || (conn === state.rx.conn && state.rx.pair));
  return (pair && trustedPairs().find((p) => p.id === pair.id && p.admit)) || null;
}

function countWith(pair, dir, size, speed = 0) {
  if (!pair) return;
  const list = readPairStats();
  const x = list[pair.id] || (list[pair.id] = { out: 0, outBytes: 0, in: 0, inBytes: 0, fast: 0, at: 0 });
  x[dir]++;
  x[dir + 'Bytes'] += countOf(size);
  if (size >= SPEED_FROM) x.fast = Math.max(x.fast, countOf(speed));
  x.at = Date.now();
  savePairStats(list);
  if (!$('device-overlay').hidden) showDevice();
}

function statBox(name, value, more) {
  const el = document.createElement('div');
  el.className = 'stat';
  el.append(Object.assign(document.createElement('span'), { textContent: t(name) }), Object.assign(document.createElement('b'), { textContent: typeof value === 'number' ? value.toLocaleString(I18N.current) : value }));
  if (more) el.append(Object.assign(document.createElement('small'), { textContent: more }));
  return el;
}

function showPairStats(id) {
  const x = readPairStats()[id];
  $('device-stats').hidden = !x;
  if (!x) return;
  $('device-stats').replaceChildren(statBox('Sent', x.out, formatSize(x.outBytes)), statBox('Received', x.in, formatSize(x.inBytes)),
    ...(x.fast ? [statBox('Fastest pick-up', formatSpeed(x.fast))] : []), statBox('Last time', wifiWhen(x.at)));
}

/* YOUR STATS AS A PICTURE */

const CARD_W = 1080;
const CARD_H = 1350;
const statsCard = { blob: null, url: '' };

function pictureOf(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// Text that always fits, however long the language is.
function fitText(ctx, text, x, y, max, size, font) {
  let px = size;
  do { ctx.font = font.replace('$', px); px -= 2; } while (ctx.measureText(text).width > max && px > 16);
  ctx.fillText(text, x, y);
}

async function drawStats() {
  const s = readStats();
  await Promise.all(['400 40px "Varela Round"', '600 40px Inter'].map((f) => document.fonts.load(f).catch(() => {}))); // whichever is used
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  const show = getComputedStyle($('stats-cells').querySelector('b') || document.body).fontFamily;
  const text = getComputedStyle(document.body).fontFamily;
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  const rtl = isRtl();
  const box = (x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(rtl ? CARD_W - x - w : x, y, w, h, r); ctx.fill(); };
  const at = (x) => (rtl ? CARD_W - x : x);
  ctx.textAlign = rtl ? 'right' : 'left';
  ctx.direction = rtl ? 'rtl' : 'ltr';
  ctx.fillStyle = color('--surface');
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const sky = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  sky.addColorStop(0, color('--primary-container'));
  sky.addColorStop(1, color('--tertiary-container'));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  // Head
  const logo = await pictureOf('ux/images/dropnet-192.png');
  if (logo) ctx.drawImage(logo, rtl ? CARD_W - 72 - 110 : 72, 72, 110, 110);
  ctx.fillStyle = color('--on-primary-container');
  fitText(ctx, 'DropNet', at(212), 126, 780, 62, `700 $px ${show}`);
  const since = t('Since {date}', { date: new Date(s.since).toLocaleDateString(I18N.current, { day: 'numeric', month: 'long', year: 'numeric' }) });
  fitText(ctx, since, at(212), 174, 780, 32, `500 $px ${text}`);
  // Numbers
  const cell = (x, y, w, fill, ink, name, value, more) => {
    box(x, y, w, 216, 48, fill);
    ctx.fillStyle = ink;
    fitText(ctx, t(name), at(x + 40), y + 60, w - 80, 32, `500 $px ${text}`);
    fitText(ctx, value, at(x + 40), y + 132, w - 80, 70, `700 $px ${show}`);
    if (more) fitText(ctx, more, at(x + 40), y + 182, w - 80, 32, `500 $px ${text}`);
  };
  const num = (n) => n.toLocaleString(I18N.current);
  cell(72, 236, 456, color('--primary'), color('--on-primary'), 'Sent', num(s.out), formatSize(s.outBytes));
  cell(552, 236, 456, color('--tertiary'), color('--on-tertiary'), 'Received', num(s.in), formatSize(s.inBytes));
  const paper = color('--surface');
  const ink = color('--on-surface');
  cell(72, 476, 296, paper, ink, 'Rooms opened', num(s.rooms));
  cell(392, 476, 296, paper, ink, 'Biggest file', s.big ? formatSize(s.big) : '\u2013');
  cell(712, 476, 296, paper, ink, 'Fastest pick-up', s.fast ? formatSpeed(s.fast) : '\u2013');
  // The week
  box(72, 716, 936, 470, 48, paper);
  ctx.fillStyle = ink;
  fitText(ctx, t('Last 7 days'), at(112), 780, 856, 34, `600 $px ${text}`);
  const now = new Date();
  const days = [...Array(STATS_DAYS).keys()].map((i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (STATS_DAYS - 1 - i), 12));
  const sizes = days.map((d) => s.days[dayOf(d)] || 0);
  const top = Math.max(...sizes) || 1;
  days.forEach((d, i) => {
    const h = sizes[i] ? Math.max(20, sizes[i] / top * 260) : 8;
    box(116 + i * 123, 1090 - h, 90, h, Math.min(24, h / 2), sizes[i] ? color('--primary') : color('--outline-variant') || ink);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    fitText(ctx, d.toLocaleDateString(I18N.current, { weekday: 'short' }), at(161 + i * 123), 1142, 112, 30, `500 $px ${text}`);
  });
  ctx.fillStyle = color('--on-tertiary-container');
  fitText(ctx, t('Files straight from device to device'), CARD_W / 2, 1268, 900, 36, `600 $px ${text}`);
  return canvas;
}

async function openStatsPicture() {
  const canvas = await drawStats();
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return;
  URL.revokeObjectURL(statsCard.url);
  statsCard.blob = blob;
  statsCard.url = $('stats-picture').src = URL.createObjectURL(blob);
  const file = new File([blob], 'DropNet stats.png', { type: 'image/png' });
  $('btn-stats-share').hidden = !(navigator.canShare && navigator.canShare({ files: [file] }));
  $('btn-stats-copy').hidden = !$('btn-stats-share').hidden || !(window.ClipboardItem && navigator.clipboard && navigator.clipboard.write);
  openCard('stats-overlay');
}

function closeStatsPicture() {
  closeCard('stats-overlay');
}

async function shareStats() {
  const file = new File([statsCard.blob], 'DropNet stats.png', { type: 'image/png' });
  try { await navigator.share({ files: [file] }); } catch (err) { if (err.name !== 'AbortError') toast(t('Could not share. Save the picture instead.'), true); }
}

async function copyStats() {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': statsCard.blob })]);
    toast(t('Picture copied'), true);
  } catch (err) { toast(t('Could not copy. Save the picture instead.'), true); }
}

function saveStatsPicture() {
  triggerDownload(statsCard.url, 'DropNet stats.png');
}
