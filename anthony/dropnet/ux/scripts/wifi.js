/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// QR codes that put someone on the same Wi-Fi, and then in the room. Websites cannot see which Wi-Fi there is
// or read its password: it is typed once, or read from the QR code that phones and routers have for it.
// It is shown on this screen only: never sent, not in a backup, and only remembered when asked to.

'use strict';

/* SAVED NETWORKS */

const WIFI_KEY = 'dropnet-wifi';
const WIFI_MAX = 20;
const WIFI_TYPES = ['WPA', 'WEP', 'SAE'];
const WIFI_SHOWN_MS = 60000;
const wifi = { from: '', type: 'WPA', step: 1, letters: false, shown: false, until: 0, timer: 0 };

function cleanWifi(x) {
  if (!x || typeof x.name !== 'string' || !x.name.trim() || typeof x.password !== 'string') return null;
  return {
    name: x.name.slice(0, 32), password: x.password.slice(0, 63), label: typeof x.label === 'string' ? x.label.slice(0, 30) : '',
    hidden: x.hidden === true, type: WIFI_TYPES.includes(x.type) ? x.type : 'WPA', at: Number.isFinite(x.at) ? x.at : 0,
  };
}

// The one that was shared last comes first. Version 0.8 kept a single one.
function savedWifi() {
  try {
    const raw = JSON.parse(localStorage.getItem(WIFI_KEY));
    return (Array.isArray(raw) ? raw : [raw]).map(cleanWifi).filter(Boolean).sort((a, b) => b.at - a.at).slice(0, WIFI_MAX);
  } catch (err) { return []; }
}

function saveWifi(list) {
  try {
    if (list.length) localStorage.setItem(WIFI_KEY, JSON.stringify(list.slice(0, WIFI_MAX)));
    else localStorage.removeItem(WIFI_KEY);
  } catch (err) { /* storage blocked */ }
}

function rememberWifi(entry, instead = '') {
  saveWifi([entry, ...savedWifi().filter((x) => x.name !== entry.name && x.name !== instead)]);
}

function forgetWifi(name) {
  saveWifi(savedWifi().filter((x) => x.name !== name));
}

/* THE TEXT IN THE CODE */

// The format that phone cameras know. A backslash goes before the marks that mean something in it.
function wifiText({ name, password, hidden, type }) {
  const safe = (x) => x.replace(/([\\;,":])/g, '\\$1');
  return `WIFI:T:${password ? type : 'nopass'};S:${safe(name)};${password ? `P:${safe(password)};` : ''}${hidden ? 'H:true;' : ''};`;
}

// The other way round, for the codes of phones and routers. Null for anything else.
function wifiFrom(text) {
  if (!/^WIFI:/i.test(text)) return null;
  const parts = {};
  for (const [, key, value] of text.slice(5).matchAll(/([A-Z]+[0-9]?):((?:\\.|[^\\;])*);/gi)) parts[key.toUpperCase()] = value.replace(/\\(.)/g, '$1');
  if (parts.E) return null; // a company network, where everyone has a name and password of their own
  const type = (parts.T || '').toUpperCase();
  return cleanWifi({ name: parts.S, password: type === 'NOPASS' ? '' : parts.P || '', hidden: /^true$/i.test(parts.H || ''), type });
}

const asBytes = (text) => unescape(encodeURIComponent(text)); // the QR maker wants one byte a letter

/* THE FORM */

function wifiForm() {
  return cleanWifi({
    name: $('wifi-name').value, password: $('wifi-password').value, label: $('wifi-label').value.trim(),
    hidden: $('wifi-hidden').checked, type: wifi.type, at: Date.now(),
  });
}

function fillWifi(entry, saved) {
  $('wifi-name').value = entry ? entry.name : '';
  $('wifi-password').value = entry ? entry.password : '';
  $('wifi-label').value = entry ? entry.label : '';
  $('wifi-hidden').checked = !!entry && entry.hidden;
  $('wifi-keep').checked = !!saved;
  wifi.from = saved ? entry.name : '';
  wifi.type = entry ? entry.type : 'WPA';
  showWifiPassword(false);
  listWifi(false);
  checkWifi();
}

function openWifi() {
  closeWifiHint();
  const [last] = savedWifi();
  fillWifi(last, !!last);
  wifi.shown = false;
  showWifiQr(false);
  $('btn-wifi-list').hidden = !last;
  openCard('wifi-overlay');
}

async function closeWifi() {
  if (!$('scan-overlay').hidden) { stopScan(); return; } // the scanner lies over it
  const entry = wifiForm();
  const kept = $('wifi-keep').checked;
  const known = entry && savedWifi().some((x) => x.name === entry.name);
  if (entry && kept) rememberWifi(entry, wifi.from);
  else if (!kept && wifi.from) forgetWifi(wifi.from);
  closeCard('wifi-overlay');
  showWifiQr(false);
  fillWifi(null);
  if (!entry || kept || known || !wifi.shown) return;
  const text = t('It stays on this device. Next time you only have to pick it.');
  if (await askCard({ title: t('Remember this Wi-Fi?'), text, yes: t('Remember'), no: t('Not now') }) === 'yes') rememberWifi(entry);
}

function showWifiPassword(on) {
  $('wifi-password').type = on ? 'text' : 'password';
  $('btn-wifi-eye').setAttribute('aria-pressed', String(on));
}

// Typing: only a hint, because the code would simply not work and nobody would know why.
function checkWifi() {
  const name = $('wifi-name').value;
  const password = $('wifi-password').value;
  const why = [name, password].some((x) => x && x !== x.trim()) ? 'There is a space at the start or end'
    : password && password.length < 8 && wifi.type !== 'WEP' ? 'Wi-Fi passwords have at least 8 characters'
      : name.includes("'") ? 'iPhone hotspots often have a curly \u2019 in the name, not a straight \'' : '';
  $('wifi-warn').hidden = !why;
  $('wifi-warn').textContent = why ? t(why) : '';
  $('btn-wifi-qr').disabled = !name.trim();
  $('wifi-label-box').hidden = !$('wifi-keep').checked;
}

/* The list under the name */

function listWifi(on, filter = '') {
  const box = $('wifi-saved');
  const has = (x) => x.toLowerCase().includes(filter.trim().toLowerCase());
  const list = on ? savedWifi().filter((x) => has(x.name) || has(x.label)) : [];
  box.hidden = !list.length;
  $('btn-wifi-list').setAttribute('aria-expanded', String(!box.hidden));
  box.replaceChildren(...list.map((x) => {
    const row = document.createElement('div');
    row.className = 'wifi-row';
    const pick = document.createElement('button');
    pick.className = 'wifi-pick';
    pick.append(textBox(x.label || x.name, [x.label ? x.name : '', wifiWhen(x.at)].filter(Boolean).join(' \u00b7 ')));
    pick.onclick = () => { fillWifi(x, true); $('btn-wifi-qr').focus({ preventScroll: true }); };
    const drop = smallButton('file-x', `${t('Remove')} ${x.label || x.name}`, '\u2715', () => {
      forgetWifi(x.name);
      if (wifi.from === x.name) fillWifi(null);
      $('btn-wifi-list').hidden = !savedWifi().length;
      listWifi(true);
    });
    row.append(pick, drop);
    return row;
  }));
  if (box.hidden) return;
  const add = document.createElement('button');
  add.className = 'wifi-pick wifi-add';
  add.textContent = '+ ' + t('Add a network');
  add.onclick = () => { fillWifi(null); $('wifi-name').focus(); listWifi(false); };
  box.append(add);
}

// "today", "yesterday", "3 days ago", in the language of the page
function wifiWhen(at) {
  if (!at) return '';
  const day = (x) => Math.floor((x - new Date(x).getTimezoneOffset() * 60000) / 86400000);
  try { return new Intl.RelativeTimeFormat(I18N.current, { numeric: 'auto' }).format(day(at) - day(Date.now()), 'day'); } catch (err) { return ''; }
}

/* Filled in from a QR code */

function takeWifiCode(text) {
  const entry = wifiFrom(text);
  if (!entry) return false;
  const known = savedWifi().find((x) => x.name === entry.name);
  fillWifi({ ...entry, label: known ? known.label : '' }, !!known);
  haptic([18]);
  return true;
}

function scanWifi() {
  startScan((text) => (takeWifiCode(text) ? '' : t('That is not a Wi-Fi QR code')));
}

async function wifiFromPicture(input) {
  const [file] = input.files;
  input.value = '';
  if (!file) return;
  const text = await qrInPicture(file).catch(() => '');
  if ($('wifi-overlay').hidden) return;
  if (!text) toast(t('No QR code found in that picture'), true);
  else if (!takeWifiCode(text)) toast(t('That is not a Wi-Fi QR code'), true);
}

/* THE CODES: first the Wi-Fi, then the room */

function showWifiQr(on) {
  const entry = on ? wifiForm() : null;
  clearInterval(wifi.timer);
  $('wifi-form').hidden = !!entry;
  $('wifi-show').hidden = !entry;
  if (!entry) {
    if (!$('qr-overlay').hidden) closeBigQr();
    $('wifi-qr').width = $('wifi-qr').height = 1; // nothing stays behind
    $('wifi-letters').replaceChildren();
    return;
  }
  wifi.shown = true;
  wifi.letters = false;
  wifi.until = Date.now() + WIFI_SHOWN_MS;
  wifi.timer = setInterval(tickWifi, 1000);
  $('btn-wifi-step1').parentElement.hidden = !state.live; // without a room there is only one step
  stepWifi(1);
  $(state.live ? 'btn-wifi-step1' : 'wifi-qr-button').focus({ preventScroll: true });
}

function stepWifi(step) {
  const entry = wifiForm();
  wifi.step = step;
  for (const n of [1, 2]) {
    $('btn-wifi-step' + n).classList.toggle('selected', n === step);
    $('btn-wifi-step' + n).setAttribute('aria-pressed', String(n === step));
  }
  const first = step === 1;
  const letters = first && wifi.letters;
  $('wifi-tip').textContent = letters ? t('Numbers are underlined') : t('Scan this with the normal camera');
  $('wifi-qr-button').hidden = letters;
  $('wifi-letters').hidden = !letters;
  $('btn-wifi-letters').hidden = !first;
  $('btn-wifi-letters').textContent = t(letters ? 'Show QR code' : 'Show in letters');
  $('wifi-shown').textContent = first ? (letters ? '' : entry.label || entry.name) : state.code;
  $('wifi-shown').classList.toggle('is-code', !first);
  $('wifi-care').hidden = !first;
  drawQr($('wifi-qr'), first ? asBytes(wifiText(entry)) : shareUrl(), 250);
  if (letters) $('wifi-letters').replaceChildren(spelled(t('Network name'), entry.name), ...(entry.password ? [spelled(t('Password'), entry.password)] : []));
  else $('wifi-letters').replaceChildren();
  tickWifi();
  if (motionOn()) $('wifi-stage').animate([{ opacity: 0, transform: `translateX(${(first ? -30 : 30) * (isRtl() ? -1 : 1)}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE_OUT });
}

// For laptops, which cannot scan: every letter by itself, so that O and 0 cannot be mixed up.
function spelled(title, text) {
  const box = document.createElement('div');
  const head = document.createElement('div');
  head.className = 'field-label';
  head.textContent = title;
  const line = document.createElement('div');
  line.className = 'wifi-spelled';
  line.dir = 'ltr';
  line.setAttribute('role', 'img');
  line.setAttribute('aria-label', text);
  line.append(...[...text].map((c) => {
    const el = document.createElement('span');
    el.textContent = c === ' ' ? '\u2423' : c;
    el.className = /\d/.test(c) ? 'is-digit' : /\p{L}/u.test(c) ? '' : 'is-mark';
    return el;
  }));
  box.append(head, line);
  return box;
}

// The password does not stay on the screen when it is forgotten there.
function tickWifi() {
  const left = wifi.until - Date.now();
  if (left <= 0) {
    if (wifi.step === 1) showWifiQr(false);
    else { $('btn-wifi-step1').hidden = true; clearInterval(wifi.timer); }
    return;
  }
  $('btn-wifi-step1').hidden = false;
  $('wifi-hides').textContent = t('Hides in {time}', { time: clockText(left) });
}

function bigWifi() {
  const entry = wifiForm();
  if (wifi.step === 1) openBigQr(asBytes(wifiText(entry)), entry.label || entry.name);
  else openBigQr(shareUrl(), state.code);
}

/* NOT ON THE SAME WI-FI? */

const JOIN_TAKES_MS = 14000;
const wifiHint = { room: '' };              // the room where it was closed

// Someone who calls has the right code. When the call never comes through, the networks are in the way.
function watchJoin(conn) {
  let came = false;
  conn.on('open', () => { came = true; });
  setTimeout(() => { if (!came && !conn.open) offerWifi(); }, JOIN_TAKES_MS);
}

function offerWifi() {
  const net = navigator.connection && navigator.connection.type;
  if (!state.live || wifiHint.room === state.code || !$('wifi-overlay').hidden || net === 'cellular') return;
  const el = $('wifi-hint');
  if (!el.hidden) return;
  el.hidden = false;
  if (motionOn()) el.animate([{ opacity: 0, transform: 'translateY(-16px) scale(0.95)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 1.15, 0.35, 1)' });
}

function closeWifiHint() {
  $('wifi-hint').hidden = true;
  wifiHint.room = state.code || '';
}

document.addEventListener('visibilitychange', () => { if (document.hidden && !$('wifi-show').hidden) showWifiQr(false); });
