/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Downloads, sounds and animations.

'use strict';

/* TRANSFER HELPERS */

function triggerDownload(url, name) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name || 'file';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

function motionOn() {
  if (state.settings && state.settings.bounce === false) return false;
  if (document.documentElement.dataset.motion === 'reduced') return false;
  return !window.matchMedia || !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

let audioCtx = null;

function unlockAudio() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain); gain.connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + 0.01);
  } catch (err) { /* ignore */ }
}

function haptic(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (err) { /* ignore */ }
}

function playChime(kind) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = audioCtx || new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    const t = audioCtx.currentTime + 0.015;
    // Soft bell tones: fundamental + quiet octave harmonic
    const tones = kind === 'pair'
      ? [
          { f: 659.25, at: 0.00, dur: 0.22, vol: 0.055 }, // E5
          { f: 987.77, at: 0.075, dur: 0.30, vol: 0.075 }, // B5
        ]
      : [
          { f: 523.25, at: 0.00, dur: 0.36, vol: 0.055 }, // C5
          { f: 659.25, at: 0.06, dur: 0.40, vol: 0.065 }, // E5
          { f: 783.99, at: 0.12, dur: 0.44, vol: 0.070 }, // G5
          { f: 1046.5, at: 0.20, dur: 0.55, vol: 0.060 }, // C6 shimmer
        ];
    for (const tone of tones) {
      const start = t + tone.at;
      for (const [mult, level] of [[1, 1], [2, 0.22]]) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = mult === 1 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(tone.f * mult, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(tone.vol * level, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(start);
        osc.stop(start + tone.dur + 0.02);
      }
    }
  } catch (err) { /* ignore */ }
}

function playArrivalSound() {
  playChime('arrival');
}

function spawnRipple(origin) {
  if (!motionOn()) return;
  const fromTop = origin === 'top';
  const layer = document.createElement('div');
  layer.className = `dropnet-ripple-layer ${fromTop ? 'from-top' : 'from-bottom'}`;
  const particles = Array.from({ length: 6 }, (_, i) => {
    const x = Math.round((i - 2.5) * 22);
    const drift = Math.round((i % 2 ? 1 : -1) * (12 + (i * 9) % 22));
    const size = 5 + (i % 3) * 2;
    const delay = (i * 85) % 480;
    const dur = 3000 + (i % 3) * 200;
    return `<i style="--x:${x}px;--drift:${drift}px;--s:${size}px;--delay:${delay}ms;--dur:${dur}ms"></i>`;
  }).join('');
  layer.innerHTML = `
    <div class="dropnet-flash"></div>
    <div class="dropnet-portal"></div>
    <div class="dropnet-arc"></div>
    <div class="dropnet-ring r1"></div>
    <div class="dropnet-ring r2"></div>
    <div class="dropnet-ring r3"></div>
    <div class="dropnet-particles">${particles}</div>
    <div class="dropnet-pair-badge"><span class="pair-check">&#10003;</span><span>${fromTop ? t('Files dropped in') : t('Paired')}</span></div>
  `;
  document.body.appendChild(layer);
  let removed = false;
  const cleanup = () => { if (!removed) { removed = true; layer.remove(); } };
  layer.addEventListener('animationend', (e) => {
    if (e.target.classList.contains('dropnet-pair-badge') ||
        (e.target.classList.contains('dropnet-ring') && e.target.classList.contains('r3'))) cleanup();
  });
  setTimeout(cleanup, 4200);
}

function animateFilesDropIn() {
  const list = $('rx-file-list');
  if (!list) return;
  const rows = [...list.querySelectorAll('.file-row')];
  rows.forEach((row, i) => {
    row.classList.add('drop-in');
    row.style.setProperty('--i', String(Math.min(i, 10)));
  });
  const empty = $('rx-empty');
  if (empty) empty.hidden = rows.length > 0;
  setTimeout(() => rows.forEach((row) => {
    row.classList.remove('drop-in');
    row.style.removeProperty('--i');
  }), 3200);
}

function highlightPairedDevice(peerId) {
  if (!motionOn()) return;
  requestAnimationFrame(() => {
    const safeId = (window.CSS && CSS.escape) ? CSS.escape(peerId) : String(peerId).replace(/[^a-zA-Z0-9_-]/g, '');
    const card = document.querySelector(`#live-devices .live-device-card[data-peer="${safeId}"]`);
    if (!card) return;
    card.classList.add('just-paired');
    setTimeout(() => card.classList.remove('just-paired'), 1800);
  });
}

/* REST */

// The moving background keeps the whole screen busy, so it stands still while nobody is using DropNet.
const REST_AFTER_MS = 20000;
let restTimer = null;

function wakeFlow() {
  clearTimeout(restTimer);
  delete document.documentElement.dataset.rest;
  restTimer = setTimeout(() => { document.documentElement.dataset.rest = 'on'; }, REST_AFTER_MS);
}

function installRest() {
  let last = 0;
  const used = () => {
    const now = Date.now();
    if (now - last < 1000) return;
    last = now;
    wakeFlow();
  };
  for (const what of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel']) window.addEventListener(what, used, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeFlow(); });
  wakeFlow();
}
