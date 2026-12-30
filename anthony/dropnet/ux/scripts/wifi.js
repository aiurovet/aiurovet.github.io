/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// A QR code that puts someone on the same Wi-Fi. Websites cannot read the password, so it is typed here.
// It is shown on this screen only: never sent, and only remembered when asked to.

'use strict';

/* WI-FI */

const WIFI_KEY = 'dropnet-wifi';

// The format that phone cameras know. A backslash goes before the marks that mean something in it.
function wifiText(name, password) {
  const safe = (x) => x.replace(/([\\;,":])/g, '\\$1');
  return `WIFI:T:${password ? 'WPA' : 'nopass'};S:${safe(name)};${password ? `P:${safe(password)};` : ''};`;
}

function openWifi() {
  let kept = null;
  try { kept = JSON.parse(localStorage.getItem(WIFI_KEY)); } catch (err) { /* nothing usable */ }
  const ok = kept && typeof kept.name === 'string' && typeof kept.password === 'string';
  $('wifi-name').value = ok ? kept.name : '';
  $('wifi-password').value = ok ? kept.password : '';
  $('wifi-keep').checked = !!ok;
  showWifiPassword(false);
  showWifiQr(false);
  openCard('wifi-overlay');
}

function closeWifi() {
  keepWifi();
  closeCard('wifi-overlay');
  showWifiQr(false);
  $('wifi-password').value = '';
}

function keepWifi() {
  const name = $('wifi-name').value.trim();
  try {
    if ($('wifi-keep').checked && name) localStorage.setItem(WIFI_KEY, JSON.stringify({ name, password: $('wifi-password').value }));
    else localStorage.removeItem(WIFI_KEY);
  } catch (err) { /* storage blocked */ }
}

function showWifiPassword(on) {
  $('wifi-password').type = on ? 'text' : 'password';
  $('btn-wifi-eye').setAttribute('aria-pressed', String(on));
}

function showWifiQr(on) {
  const name = $('wifi-name').value.trim();
  const canvas = $('wifi-qr');
  $('btn-wifi-qr').disabled = !name;
  $('wifi-qr-box').hidden = !on || !name;
  $('btn-wifi-qr').textContent = t(on && name ? 'Hide QR code' : 'Show QR code');
  if (on && name) drawQr(canvas, unescape(encodeURIComponent(wifiText(name, $('wifi-password').value))), 220);
  else canvas.width = canvas.height = 1; // nothing stays behind
}
