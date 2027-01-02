/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Two devices meet, and one leaves: how it looks and how it sounds.

'use strict';

/* SOUNDS THAT BELONG TOGETHER. Each has its own voice, and a little tune for everything that happens. */

const SOUND_SETS = { meet: 'Meet', air: 'Air', quick: 'Quick', bubbles: 'Bubbles', chimes: 'Chimes' };
const ARRIVE_MS = 1350;
const ARRIVE_HIT = 0.42; // when the two shapes touch, as a share of it

// `at` is the moment when the two shapes touch, in seconds
function setSound(ctx, out, t0, kind, at, what = 'join') {
  const tone = (from, to, when, long, loud, type = 'sine', pan = 0, soft = 0.012) => {
    const o = ctx.createOscillator(); const g = ctx.createGain(); const p = ctx.createStereoPanner();
    const t = t0 + when; o.type = type; o.frequency.setValueAtTime(from, t); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + long * 0.92);
    g.gain.setValueAtTime(0.0001, t); g.gain[soft > 0.1 ? 'linearRampToValueAtTime' : 'exponentialRampToValueAtTime'](loud, t + soft); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    if (pan) { p.pan.setValueAtTime(pan, t); p.pan.linearRampToValueAtTime(0, t + long); }
    o.connect(g); g.connect(p); p.connect(out); o.start(t); o.stop(t + long + 0.05);
  };
  // A struck bar of wood: the note, and a short bright part above it
  const bar = (f, when, loud, long = 0.7) => { tone(f, f, when, long, loud, 'sine', 0, 0.004); tone(f * 4, f * 4, when, long * 0.28, loud * 0.22, 'sine', 0, 0.003); };
  const wind = (when, long, loud, from, to) => {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * long), ctx.sampleRate); const d = b.getChannelData(0); let seed = 3; for (let i = 0; i < d.length; i++) { seed = seed * 16807 % 2147483647; d[i] = seed / 1073741823 - 1; }
    const n = ctx.createBufferSource(); const f = ctx.createBiquadFilter(); const g = ctx.createGain(); const t = t0 + when;
    n.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud, t + long * 0.88); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    n.connect(f); f.connect(g); g.connect(out); n.start(t);
  };
  if (what !== 'join') { // one little tune for each thing that happens, played by the voice of the chosen set
    const voice = {
      meet: (f, w, v, l) => { bar(f, w, v * 1.1, l); tone(f / 2, f / 2, w, l * 0.5, v * 0.4, 'sine', 0, 0.006); },
      air: (f, w, v, l) => { for (let i = 0; i < 3; i++) tone(f, f, w + i * 0.12, l, v * 0.42 ** i, 'sine', i ? (i % 2 ? 0.6 : -0.6) : 0, 0.016); tone(f * 2, f * 2, w, l * 0.5, v * 0.16, 'sine', 0, 0.012); },
      quick: (f, w, v, l) => { bar(f, w, v, l * 0.7); tone(2400, 1100, w, 0.02, v * 0.3, 'square', 0, 0.002); },
      bubbles: (f, w, v, l) => { tone(f * 0.5, f * 1.25, w, 0.12, v * 1.3, 'sine', 0, 0.006); bar(f, w + 0.07, v * 0.5, l * 0.7); },
      chimes: (f, w, v, l) => { for (const [k, a, b] of [[1, 0.8, 1.5], [2.76, 0.2, 0.7], [5.4, 0.08, 0.35]]) tone(f * k, f * k, w, l * b, v * a, 'sine', 0, 0.004); },
    }[kind];
    const low = { meet: 440, air: 523.25, quick: 493.88, bubbles: 587.33, chimes: 783.99 }[kind];
    for (const [step, w, v, l] of { leave: [[2, 0, 0.15, 0.5], [1.5, 0.14, 0.13, 0.55], [1.25, 0.29, 0.11, 0.6], [1, 0.47, 0.1, 0.95]], file: [[1, 0, 0.14, 0.35], [1.5, 0.11, 0.17, 0.7]], message: [[1.5, 0, 0.12, 0.25], [1.5, 0.09, 0.15, 0.5]], done: [[1, 0, 0.13, 0.4], [1.25, 0.1, 0.14, 0.4], [1.5, 0.2, 0.15, 0.45], [2, 0.34, 0.18, 1.1]] }[what]) voice(low * step, w, v, l);
    if (what === 'leave') wind(0.1, 0.95, 0.04, 2400, 300);
    return;
  }
  if (kind === 'meet') { // one note comes from the left and below, one from the right and above, and they meet on the same one
    tone(196, 440, 0.02, at, 0.1, 'triangle', -0.9, at * 0.8); tone(988, 440, 0.02, at, 0.07, 'sine', 0.9, at * 0.8); wind(0.04, at, 0.05, 300, 2400);
    tone(170, 62, at, 0.28, 0.34, 'sine', 0, 0.005);
    [[440, 0], [554.37, 0.07], [659.25, 0.14], [880, 0.23]].forEach(([f, w]) => bar(f, at + w, 0.17, 0.95));
    [1760, 2217.5, 2637, 3520].forEach((f, i) => tone(f, f, at + 0.36 + i * 0.075, 0.5, 0.022, 'sine', i % 2 ? 0.7 : -0.7, 0.01));
  }
  if (kind === 'air') { // soft and round: a breath that opens, and two warm glassy notes that hang in the room
    wind(0, at * 1.05, 0.085, 420, 3800);
    const glass = (f, w, v) => { for (let i = 0; i < 4; i++) { const k = 0.42 ** i; tone(f, f, at + w + i * 0.115, 0.85 - i * 0.12, v * k, 'sine', i ? (i % 2 ? 0.6 : -0.6) : 0, 0.016); tone(f * 2, f * 2, at + w + i * 0.115, 0.4, v * k * 0.16, 'sine', 0, 0.012); } };
    tone(155, 92, at, 0.34, 0.2, 'sine', 0, 0.012); glass(523.25, 0, 0.17); glass(783.99, 0.15, 0.19);
  }
  if (kind === 'quick') { // short and bright: light steps that run up, a click, and a sure last note
    [392, 493.88, 587.33, 739.99].forEach((f, i) => { tone(f, f, at * (0.34 + i * 0.165), 0.13, 0.07 + i * 0.012, 'triangle', i % 2 ? 0.5 : -0.5, 0.004); });
    tone(2600, 900, at, 0.035, 0.09, 'square', 0, 0.002); tone(150, 70, at, 0.16, 0.26, 'sine', 0, 0.004);
    bar(987.77, at, 0.17, 0.4); bar(1479.98, at + 0.095, 0.17, 0.75); tone(2959.96, 2959.96, at + 0.19, 0.4, 0.02, 'sine', 0.4, 0.01);
  }
  if (kind === 'bubbles') {
    for (let i = 0; i < 5; i++) tone(260 + i * 70, 520 + i * 150, at * (0.1 + i * 0.17), 0.1, 0.09, 'sine', i % 2 ? 0.8 : -0.8, 0.008);
    tone(240, 1150, at, 0.16, 0.3, 'sine', 0, 0.006); tone(480, 1700, at + 0.13, 0.12, 0.17, 'sine', 0.3, 0.006); tone(700, 2300, at + 0.26, 0.1, 0.1, 'sine', -0.3, 0.006);
    bar(587.33, at + 0.34, 0.12, 0.6); bar(880, at + 0.46, 0.12, 0.8);
  }
  if (kind === 'chimes') {
    tone(330, 392, 0.04, at, 0.05, 'sine', -0.6, at * 0.8); tone(523, 392, 0.04, at, 0.05, 'sine', 0.6, at * 0.8);
    [[783.99, 0], [1174.66, 0.1], [1567.98, 0.22]].forEach(([f, w]) => { for (const [k, v, l] of [[1, 0.13, 1.6], [2.76, 0.035, 0.7], [5.4, 0.014, 0.35]]) tone(f * k, f * k, at + w, l, v, 'sine', 0, 0.004); });
  }
}

function playSet(kind, event = 'soundFiles', at = 0.22) {
  try {
    const ctx = readyAudio();
    if (!ctx) return;
    const out = ctx.createGain();
    out.gain.value = 1.3;
    out.connect(soundOut(ctx));
    setSound(ctx, out, ctx.currentTime + 0.02, kind, at, { soundJoin: 'join', soundLeave: 'leave', soundChat: 'message', soundDone: 'done' }[event] || 'file');
    setTimeout(() => out.disconnect(), 5000);
  } catch (err) { /* no sound here */ }
}

// One set for everything. A chat without sounds stays quiet.
function chooseSoundSet(kind) {
  for (const event of Object.keys(SOUND_EVENTS)) if (event !== 'soundChat' || state.settings.soundChat !== 'none') state.settings[event] = kind;
  saveSettings();
  renderSounds();
  playSet(kind, 'soundJoin', 0.4);
}

function renderSoundSets() {
  const box = $('soundset-seg');
  const used = Object.keys(SOUND_EVENTS).filter((x) => x !== 'soundChat').map((x) => state.settings[x]);
  box.replaceChildren(...Object.entries(SOUND_SETS).map(([id, name]) => {
    const btn = document.createElement('button');
    btn.textContent = t(name);
    btn.classList.toggle('selected', used.every((x) => x === id));
    btn.onclick = () => chooseSoundSet(id);
    return btn;
  }));
}

/* SOMEONE JOINS: two shapes fly at each other, meet, and send waves through the page */

let arriveTimer = 0;

const firstLetter = (name) => ([...String(name || '').trim()][0] || '?').toUpperCase();

function showArrival(name, text, look, mine) {
  const box = $('arrive');
  const [me, them] = [box.querySelector('.ar-me'), box.querySelector('.ar-them')];
  clearTimeout(arriveTimer);
  for (const x of box.getAnimations({ subtree: true })) x.cancel();
  them.textContent = firstLetter(name);
  dressWho(them, look || guessWho(name));
  if (mine) { me.textContent = mine.letter; dressWho(me, mine.look); } else { me.innerHTML = icon('upload'); dressWho(me, myLook()); }
  $('arrive-title').textContent = text || t('{name} joined', { name });
  box.hidden = false;
  arriveTimer = setTimeout(endArrival, 2700);
  const far = innerHeight * 0.62;
  const way = (dir, side) => [
    { transform: `translateY(${dir * far}px) scale(0.7)`, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
    { transform: `translateY(${dir * 20}px) scale(0.82, 1.3)`, offset: ARRIVE_HIT - 0.05 },
    { transform: 'translateY(0) scale(1.5, 0.7)', offset: ARRIVE_HIT, easing: 'cubic-bezier(0.2, 1.6, 0.4, 1)' },
    { transform: `translateX(${side * 58}px) rotate(${side * 10}deg) scale(1.08)`, offset: 0.72 },
    { transform: `translateX(${side * 58}px)` }];
  me.animate(way(1, -1), { duration: ARRIVE_MS, fill: 'both' });
  them.animate(way(-1, 1), { duration: ARRIVE_MS, fill: 'both' });
  const at = ARRIVE_MS * ARRIVE_HIT;
  const colors = ['--tertiary-container', '--bo-y', '--surface-container-highest', '--primary'];
  [...box.querySelectorAll('.ar-wave')].forEach((x, i) => {
    x.style.background = `var(${colors[i]})`;
    x.animate([{ opacity: 0.95, transform: 'scale(0.4) rotate(0deg)' }, { opacity: 0, transform: 'scale(9) rotate(80deg)' }], { duration: 1400, delay: at + i * 160, easing: 'cubic-bezier(0.1, 0.6, 0.3, 1)', fill: 'forwards' });
  });
  throwBits(box.querySelector('.ar-bits'), 20, at, 140);
  $('arrive-title').animate([{ opacity: 0, transform: 'translateY(50px) scale(0.6)' }, { opacity: 1, transform: 'none' }], { duration: 620, delay: at + 130, easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)', fill: 'backwards' });
  box.animate([{ opacity: 0 }, { opacity: 1 }], 160);
  box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 2460, fill: 'forwards' });
}

function throwBits(box, n, delay, far) {
  const colors = ['--primary', '--tertiary-container', '--bo-y'];
  box.replaceChildren(...Array.from({ length: n }, (_, i) => {
    const bit = document.createElement('i');
    bit.style.background = `var(${colors[i % 3]})`;
    return bit;
  }));
  [...box.children].forEach((bit, i) => {
    const a = i / n * 2 * Math.PI;
    const d = far + (i % 4) * 42;
    const to = (k, down) => `translate(${Math.cos(a) * d * k}px, ${Math.sin(a) * d * k + down}px)`;
    bit.animate([{ opacity: 1, transform: 'scale(0)' }, { opacity: 1, transform: `${to(1, 0)} rotate(240deg) scale(${0.6 + (i % 3) * 0.3})`, offset: 0.6 }, { opacity: 0, transform: `${to(1.15, 50)} rotate(330deg) scale(0)` }], { duration: 1400, delay, easing: 'cubic-bezier(0.1, 0.7, 0.3, 1)', fill: 'both' });
  });
}

function endArrival() {
  clearTimeout(arriveTimer);
  const box = $('arrive');
  if (box.hidden) return;
  box.hidden = true;
  for (const x of box.getAnimations({ subtree: true })) x.cancel();
  box.querySelector('.ar-bits').replaceChildren();
}

// The first one gets the big show, the others a small one: by then there is work to do.
function greetDevice(name, first, look) {
  const big = first && isBold() && motionOn() && !document.hidden;
  if (big) showArrival(name, '', look); else spawnRipple('bottom');
  const { soundJoin } = state.settings;
  if (big && SOUND_SETS[soundJoin]) playSet(soundJoin, 'soundJoin', ARRIVE_MS * ARRIVE_HIT / 1000); else playEvent('soundJoin');
  if (big) setTimeout(() => haptic([18, 40, 26]), ARRIVE_MS * ARRIVE_HIT); else haptic([18, 40, 26]);
}

// On the device that joined
function greetRoom() {
  const big = isBold() && motionOn() && !document.hidden;
  if (!big) { spawnRipple('top'); playEvent('soundFiles'); haptic([14, 35, 22]); return; }
  const { name = state.code } = state.rx.people.find((x) => x.id === HOST_ID) || {};
  showArrival(shownName(HOST_ID, name), t('You are in the room'), lookOf(HOST_ID, name));
  const { soundJoin } = state.settings;
  if (SOUND_SETS[soundJoin]) playSet(soundJoin, 'soundJoin', ARRIVE_MS * ARRIVE_HIT / 1000); else playEvent('soundJoin');
  setTimeout(() => haptic([18, 40, 26]), ARRIVE_MS * ARRIVE_HIT);
}

/* SOMEONE LEAVES: the shape lets go and floats away like a balloon */

function showLeaving(name, from, always, look) {
  playEvent('soundLeave');
  if (!(always || isBold()) || !motionOn() || document.hidden) return;
  const box = document.createElement('div');
  box.className = 'leave';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<b></b>';
  const el = box.firstChild;
  el.textContent = firstLetter(name);
  dressWho(el, look || guessWho(name));
  document.body.append(box);
  const r = from && from.width && from.bottom > 0 && from.top < innerHeight ? { x: from.left + Math.min(60, from.width / 2), y: from.top + from.height / 2 } : { x: innerWidth / 2, y: innerHeight * 0.6 };
  const [x, y] = [r.x - 50, r.y - 50];
  const side = r.x > innerWidth / 2 ? 1 : -1;
  const rise = (p) => Math.max(0, (p - 0.14) / 0.86) ** 1.7;
  const sway = (p) => side * Math.sin(p * 9) * 34 * p;
  el.animate(Array.from({ length: 31 }, (_, i) => {
    const p = i / 30;
    const squeeze = Math.sin(Math.min(1, p / 0.14) * Math.PI);
    return { opacity: p > 0.86 ? (1 - p) / 0.14 : 1, transform: `translate(${x + sway(p)}px, ${y + (p < 0.14 ? squeeze * 16 : 0) - rise(p) * (y + 150)}px) rotate(${side * Math.sin(p * 9 + 0.7) * 15 * Math.min(1, p * 4)}deg) scale(${(1 + squeeze * 0.12) * (1 - rise(p) * 0.45)})` };
  }), { duration: 2000, fill: 'both' });
  for (let i = 0; i < 8; i++) { // it loses a few crumbs on the way
    const bit = document.createElement('i');
    const p = 0.24 + i * 0.07;
    bit.style.cssText = `background:var(${['--primary', '--tertiary-container', '--bo-y'][i % 3]});left:${x + 41 + sway(p)}px;top:${y + 50 - rise(p) * (y + 150)}px`;
    box.append(bit);
    const out = (i % 2 ? 1 : -1) * (14 + i * 3);
    bit.animate([{ transform: 'scale(0)' }, { transform: `translate(${out}px, 26px) rotate(60deg)`, offset: 0.35 }, { opacity: 0.7, transform: `translate(${out * 1.5}px, 120px) rotate(200deg) scale(0)` }], { duration: 1100, delay: p * 2000, easing: 'cubic-bezier(0.3, 0, 0.7, 1)', fill: 'both' });
  }
  setTimeout(() => box.remove(), 2900);
}
