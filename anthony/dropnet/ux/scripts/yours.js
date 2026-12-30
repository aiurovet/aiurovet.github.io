/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// A color of your own, the look of the room code, and what this device has sent and received.

'use strict';

/* YOUR OWN COLOR */

const ownColor = { frame: 0 };

function useOwnColor() {
  const now = getActiveAccent();
  if (state.settings.accentSource !== 'own') {
    state.settings.ownHue = Math.round(now.hue) % 360;
    state.settings.ownStrength = Math.round((now.chroma == null ? 1 : now.chroma) * 100);
  }
  state.settings.accentSource = 'own';
  saveSettings();
  spreadColors(() => {
    applySettings(true);
    renderSettings();
  });
}

// Follows the finger, and is saved when it lets go.
function onOwnColor(save) {
  state.settings.ownHue = Number($('own-hue').value) % 360;
  state.settings.ownStrength = Number($('own-strength').value);
  cancelAnimationFrame(ownColor.frame);
  ownColor.frame = requestAnimationFrame(() => {
    applySettings(true);
    renderOwnColor();
  });
  if (save) saveSettings();
}

function renderOwnColor() {
  const { accentSource, ownHue, ownStrength } = state.settings;
  const on = accentSource === 'own';
  $('btn-own-color').setAttribute('aria-pressed', String(on));
  $('btn-own-color').classList.toggle('selected', on);
  $('own-color').hidden = !on;
  $('own-hue').value = ownHue;
  $('own-strength').value = ownStrength;
  $('own-color').style.setProperty('--own-hue', ownHue);
  $('own-color').style.setProperty('--own-strong', ownStrength + '%');
}

/* THE ROOM CODE */

const CODE_FONTS = ['round', 'typewriter', 'classic', 'block'];
const CODE_COLORS = ['fade', 'accent', 'plain', 'rainbow'];

function showCode(el, code) {
  el.replaceChildren(...[...code].flatMap((c, i) => {
    const one = document.createElement('span');
    one.className = 'code-letter';
    one.style.setProperty('--at', i / Math.max(1, code.length - 1) * 100 + '%');
    one.style.color = `var(--tile-ink, var(--rain-${i % 5}))`;
    one.textContent = c;
    return i ? [' ', one] : [one];
  }));
}

function applyCodeStyle(dark) {
  const { dataset, style } = document.documentElement;
  dataset.codeFont = state.settings.codeFont;
  dataset.codeColor = state.settings.codeColor;
  dataset.codeTiles = state.settings.codeTiles ? 'on' : 'off';
  // Each as light as it can be while it is still easy to read
  const rain = [350, 28, 140, 210, 280].map((h) => (dark ? hsl(h, 80, 74) : hsl(h, 75, readable(h, 75, 45))));
  rain.forEach((c, i) => style.setProperty('--rain-' + i, c));
  style.setProperty('--rainbow', `linear-gradient(95deg, ${rain.join(', ')})`);
  if (state.live) fitCode();
}

function onCodeTiles(on) {
  Main.onClickSetting('codeTiles', on);
}

function renderCodeStyle() {
  if (!$('code-sample').childElementCount) showCode($('code-sample'), 'AB7KX');
  $('set-codetiles').checked = state.settings.codeTiles;
}

function cleanYours(s) {
  if (!['manual', 'device', 'wallpaper', 'own'].includes(s.accentSource)) s.accentSource = 'manual';
  s.ownHue = Number.isFinite(s.ownHue) ? ((Math.round(s.ownHue) % 360) + 360) % 360 : 150;
  s.ownStrength = Number.isFinite(s.ownStrength) ? Math.min(100, Math.max(0, Math.round(s.ownStrength))) : 100;
  if (!CODE_FONTS.includes(s.codeFont)) s.codeFont = 'round';
  if (!CODE_COLORS.includes(s.codeColor)) s.codeColor = 'fade';
  s.codeTiles = s.codeTiles === true;
  for (const [event, first] of Object.entries(SOUND_EVENTS)) if (!Object.hasOwn(SOUNDS, s[event]) && s[event] !== 'own') s[event] = first;
}

/* YOUR STATS */

// Only numbers: no names of files or people. They stay on this device.
const STATS_KEY = 'dropnet-stats';
const STATS_DAYS = 7;
const SPEED_FROM = 5 * 1024 * 1024;         // smaller files say little about the speed

const dayOf = (at) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const countOf = (x) => (Number.isFinite(x) && x > 0 ? x : 0);

function emptyStats() {
  return { since: Date.now(), out: 0, outBytes: 0, in: 0, inBytes: 0, big: 0, fast: 0, rooms: 0, days: {} };
}

function readStats() {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STATS_KEY)); } catch (err) { /* nothing usable */ }
  const stats = emptyStats();
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(stats)) if (k !== 'days') stats[k] = countOf(raw[k]) || (k === 'since' ? stats.since : 0);
    for (const [day, n] of Object.entries(raw.days || {})) if (/^\d{4}-\d\d-\d\d$/.test(day)) stats.days[day] = countOf(n);
    return stats;
  }
  // The first time: from what the history still knows
  for (const x of readHistory()) tally(stats, x.dir, countOf(x.size), countOf(x.at) || Date.now());
  return stats;
}

function tally(stats, dir, size, at) {
  const way = dir === 'out' ? 'out' : 'in';
  stats[way]++;
  stats[way + 'Bytes'] += size;
  stats.big = Math.max(stats.big, size);
  stats.since = Math.min(stats.since, at);
  stats.days[dayOf(at)] = (stats.days[dayOf(at)] || 0) + size;
}

function saveStats(stats) {
  const recent = Object.keys(stats.days).sort().slice(-STATS_DAYS * 2);
  stats.days = Object.fromEntries(recent.map((x) => [x, stats.days[x]]));
  try { localStorage.setItem(STATS_KEY, JSON.stringify(stats)); } catch (err) { /* storage full or blocked */ }
  if (currentScreen() === 'settings') renderStats();
}

function countTransfer(dir, size, speed = 0) {
  const stats = readStats();
  tally(stats, dir, countOf(size), Date.now());
  if (size >= SPEED_FROM) stats.fast = Math.max(stats.fast, countOf(speed));
  saveStats(stats);
}

function countRoom() {
  const stats = readStats();
  stats.rooms++;
  saveStats(stats);
}

async function resetStats() {
  if (await askCard({ title: t('Reset stats?'), text: t('All numbers start at zero again.'), yes: t('Reset'), no: t('Cancel'), danger: true }) === 'yes') saveStats(emptyStats());
}

function renderStats() {
  const s = readStats();
  const cells = [['Sent', s.out, formatSize(s.outBytes)], ['Received', s.in, formatSize(s.inBytes)], ['Rooms opened', s.rooms],
    ['Biggest file', s.big ? formatSize(s.big) : '\u2013'], ['Fastest pick-up', s.fast ? formatSpeed(s.fast) : '\u2013']];
  $('stats-cells').replaceChildren(...cells.map(([name, value, more]) => {
    const el = document.createElement('div');
    el.className = 'stat';
    const n = document.createElement('b');
    n.textContent = typeof value === 'number' ? value.toLocaleString(I18N.current) : value;
    const label = document.createElement('span');
    label.textContent = t(name);
    el.append(label, n);
    if (more) el.append(Object.assign(document.createElement('small'), { textContent: more }));
    return el;
  }));
  $('stats-since').textContent = t('Since {date}', { date: new Date(s.since).toLocaleDateString(I18N.current, { day: 'numeric', month: 'long', year: 'numeric' }) });
  // The last seven days
  const now = new Date();
  const days = [...Array(STATS_DAYS).keys()].map((i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (STATS_DAYS - 1 - i), 12));
  const sizes = days.map((d) => s.days[dayOf(d)] || 0);
  const top = Math.max(...sizes);
  $('stats-week').hidden = !top;
  $('stats-bars').replaceChildren(...days.map((d, i) => {
    const el = document.createElement('div');
    el.className = 'stat-day';
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', `${d.toLocaleDateString(I18N.current, { weekday: 'long' })}: ${formatSize(sizes[i])}`);
    el.title = formatSize(sizes[i]);
    const bar = document.createElement('i');
    bar.style.height = (sizes[i] ? Math.max(6, sizes[i] / top * 100) : 2) + '%';
    if (!sizes[i]) bar.className = 'is-empty';
    const name = document.createElement('span');
    name.textContent = d.toLocaleDateString(I18N.current, { weekday: 'short' });
    const box = document.createElement('div');
    box.append(bar);
    el.append(box, name);
    return el;
  }));
}
