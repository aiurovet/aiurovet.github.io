/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Everyone has a shape and a color, and takes them along. Who has what in the room, and a file that is flicked to someone.

'use strict';

/* SHAPE AND COLOR */

const myLook = () => {
  const accent = getActiveAccent();
  return { s: state.settings.shape, h: Math.round(accent.hue), c: Math.round(100 * (accent.chroma == null ? 1 : accent.chroma)) };
};

// It comes from another device, so nothing is taken as it is. Older versions send none.
const cleanWho = (x) => (x && typeof x === 'object' && Object.hasOwn(MY_SHAPES, x.s) && [x.h, x.c].every(Number.isFinite) ? { s: x.s, h: ((Math.round(x.h) % 360) + 360) % 360, c: Math.min(100, Math.max(0, Math.round(x.c))) } : null);

// The same name always gets the same look
function guessWho(name) {
  let n = 7;
  for (const c of String(name || '?')) n = (n * 31 + c.codePointAt(0)) % 9973;
  return { s: Object.keys(MY_SHAPES)[n % 5], h: n * 47 % 360, c: 90 };
}

function lookOf(id, name) {
  if (state.live) {
    if (id === HOST_ID) return myLook();
    const member = [...state.members.values()].find((x) => x.id === id);
    return (member && member.look) || guessWho(name);
  }
  return cleanWho((state.rx.people.find((x) => x.id === id) || {}).look) || (id === HOST_ID && state.rx.hostLook) || guessWho(name);
}

function dressWho(el, look) {
  const hue = seenHue(look.h);
  const much = look.c / 100;
  el.style.setProperty('--who', seenColor(0.85, 0.125 * much, hue));
  el.style.setProperty('--who-ink', seenColor(0.27, 0.075 * much, hue));
  el.style.setProperty('--who-dark', seenColor(0.38, 0.085 * much, hue));
  el.style.setProperty('--who-shape', `var(--round-${look.s})`);
  return el;
}

let toldLook = '';
let lookTimer = 0;

// Called with every change of the look. The others are told once it stays that way for a moment.
function lookChanged() {
  clearTimeout(lookTimer);
  lookTimer = setTimeout(() => {
    const now = JSON.stringify(myLook());
    if (tiny.held || now === toldLook) return;
    const first = !toldLook;
    toldLook = now;
    if (!first) tellProfile();
  }, 900);
}

// Shows how others see you when you join
function showMyArrival() {
  showArrival(myDevice(), t('This is what others see'), myLook(), { letter: 'N', look: guessWho('Nia') });
}

/* WHO HAS WHAT: a ring around everyone in the room */

const RING_PATH = Array.from({ length: 121 }, (_, i) => { const a = i / 120 * 2 * Math.PI; const r = 34.5 + 1.8 * Math.cos(a * 13); return `${i ? 'L' : 'M'}${(39 + r * Math.sin(a)).toFixed(1)} ${(39 - r * Math.cos(a)).toFixed(1)}`; }).join('');

function addRing(card, conn, name) {
  const el = document.createElement('span');
  el.className = 'who-ring';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg viewBox="0 0 78 78"><path d="${RING_PATH}" pathLength="100"/><path d="${RING_PATH}" pathLength="100"/></svg><b></b><i>${icon('check')}</i>`;
  const id = conn ? idOf(conn) : '';
  el.querySelector('b').textContent = firstLetter(shownName(id, name));
  dressWho(el, lookOf(id, name));
  card.prepend(el);
  card.classList.add('has-ring');
  paintRing(card, conn);
}

function paintRing(card, conn) {
  const el = card && card.querySelector('.who-ring');
  if (!el || !conn) return;
  const all = conn._total;
  const one = state.sendStatus.get(conn.peer);
  const k = all ? (all.size ? all.got / all.size : all.done / all.all) : one ? (one.done ? 1 : one.sent / Math.max(1, one.total)) : 0;
  if (k >= 1) conn._full = true; else if (k > 0) conn._full = false;
  const full = !!conn._full;
  el.classList.toggle('is-busy', k > 0 && !full);
  el.classList.toggle('is-full', full);
  el.querySelectorAll('path')[1].style.strokeDasharray = `${(Math.min(1, k) * 100).toFixed(1)} 200`;
}

/* CHAT IN THEIR COLORS */

function dressMessage(el, x) {
  if (x.mine) return;
  dressWho(el, lookOf(x.who, x.name));
  el.classList.add('has-who');
}

/* HOLD A FILE AND FLICK IT TO SOMEONE. With a mouse a file is dragged onto a device (see mouse.js). */

const FLICK_HOLD_MS = 320;
const flick = { press: null, up: null };
const flickedTo = new Set(); // trusted devices that were only given single files: they do not see the others

// Who came in only because something was flicked to them
function onlyFlicked(id) {
  if (!flickedTo.size) return false;
  const member = [...state.members.values()].find((x) => x.id === id);
  return !!member && flickedTo.has(member.pairId);
}

// Those in the room, and trusted devices that have DropNet open
function flickTargets() {
  if (isGuest() || state.share) return [];
  const list = [];
  if (state.live) {
    for (const [peer, name] of state.devices) {
      const conn = state.conns.get(peer);
      const id = conn && conn.open && idOf(conn);
      if (id) list.push({ name: shownName(id, name), look: lookOf(id, name), go: (uid) => sendOnlyTo([uid], peer) });
    }
  }
  if (nearbyWanted()) for (const pair of onlineTrusted()) if (!(state.live && pairInRoom(pair.id))) list.push({ name: pairName(pair), look: cleanWho(pair.look) || guessWho(pairName(pair)), go: (uid) => flickToPair(pair, uid) });
  return list.slice(0, 6);
}

function flickToPair(pair, uid) {
  const file = shareByUid(uid);
  if (!file) return;
  const first = !flickedTo.has(pair.id);
  file.to = '';
  file.toPairs = [...(file.toPairs || []).filter((x) => x !== pair.id && flickedTo.has(x)), pair.id];
  file.toName = file.toPairs.map((id) => pairName(trustedPairs().find((p) => p.id === id) || pair)).join(', ');
  onHostFilesChanged();
  if (first) flickedTo.add(pair.id);
  sendToTrusted(pair.id, false, true);
}

function renderFlickHint() {
  $('flick-hint').hidden = !(state.files.length && !isPiled() && window.matchMedia('(pointer: coarse)').matches && flickTargets().length);
}

function liftFile(row, uid, x, y) {
  const targets = flickTargets();
  if (!targets.length || !row.isConnected) return;
  const box = $('flick');
  const list = box.querySelector('.flick-to');
  list.replaceChildren(...targets.map((who) => {
    const el = document.createElement('div');
    el.innerHTML = '<i></i><b></b>';
    el.firstChild.textContent = firstLetter(who.name);
    el.lastChild.textContent = who.name;
    return dressWho(el, who.look);
  }));
  list.classList.toggle('is-many', targets.length > 3);
  const held = box.querySelector('.flick-file');
  const pic = row.querySelector('.file-icon').cloneNode(true);
  for (const a of ['role', 'tabindex', 'aria-label']) pic.removeAttribute(a);
  held.replaceChildren(pic);
  const from = row.querySelector('.file-icon').getBoundingClientRect();
  $('flick-note').textContent = t('Flick it up to someone');
  box.hidden = false;
  row.classList.add('is-lifted');
  flick.up = { row, uid, targets, els: [...list.children], held, tilt: 0, x, y, track: [[performance.now(), x, y]], from };
  moveFile(x, y);
  if (motionOn()) pic.animate([{ transform: `translate(${from.left + from.width / 2 - x}px, ${from.top + from.height / 2 - y + 54}px) scale(0.65)` }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)' });
  haptic([18]);
}

const middleOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

function moveFile(x, y) { // a bit above the finger, so that it can be seen
  const { up } = flick;
  const last = up.track[up.track.length - 1];
  up.tilt = up.tilt * 0.75 + Math.max(-30, Math.min(30, (x - last[1]) * 1.6)) * 0.25;
  up.x = x;
  up.y = y;
  up.held.style.transform = `translate(${x}px, ${y - 54}px) rotate(${up.tilt.toFixed(1)}deg)`;
}

// Pixels in a millisecond, over the last moments
function flickSpeed({ track }, now) {
  const end = track[track.length - 1];
  if (now - end[0] > 140) return [0, 0]; // the finger had stopped
  const at = track.findIndex((p) => end[0] - p[0] < 90);
  const from = track[at === track.length - 1 ? Math.max(0, at - 1) : at]; // a busy phone tells about few touches
  const ms = Math.max(8, end[0] - from[0]);
  return from === end ? [0, 0] : [(end[1] - from[1]) / ms, (end[2] - from[2]) / ms];
}

// The one it is over, or the one it flies towards. Otherwise nobody gets it.
function flickAim(up, [vx, vy]) {
  const [x, y] = [up.x, up.y - 54];
  let best = -1;
  let least = 0.95;
  for (const [i, el] of up.els.entries()) {
    const [a, b] = middleOf(el.firstChild);
    if (Math.hypot(a - x, b - y) < el.firstChild.offsetWidth * 0.9) return i;
    if (Math.hypot(vx, vy) < 0.45 || vy > -0.15) continue;
    const turn = Math.abs(Math.atan2(b - y, a - x) - Math.atan2(vy, vx));
    if (turn < least) { least = turn; best = i; }
  }
  return best;
}

// The times are those of the touches: a busy phone may tell about them later
function carryFile(x, y, now) {
  const { up } = flick;
  moveFile(x, y);
  up.track.push([now, x, y]);
  if (up.track.length > 30) up.track.shift();
  const near = flickAim(up, flickSpeed(up, now));
  up.els.forEach((el, i) => el.classList.toggle('is-near', i === near));
}

function dropFile(cancel, now) {
  const { up } = flick;
  if (!up) return;
  const speed = flickSpeed(up, now);
  const n = cancel ? -1 : flickAim(up, speed);
  flick.up = null;
  const box = $('flick');
  const end = () => { box.hidden = true; up.row.classList.remove('is-lifted'); up.held.replaceChildren(); };
  const at = (x, y, turn, size) => `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${size})`;
  if (n < 0) {
    if (!motionOn()) { end(); return; }
    const [x, y] = [up.from.left + up.from.width / 2, up.from.top + up.from.height / 2];
    up.held.animate([{ transform: at(up.x, up.y - 54, 0, 1) }, { transform: at(x, y, 0, 0.6) }], { duration: 260, easing: EASE_OUT, fill: 'forwards' }).finished.then((a) => { end(); a.cancel(); }, end);
    return;
  }
  $('flick-note').textContent = '';
  up.els.forEach((el, i) => el.classList.toggle('is-near', i === n));
  haptic([10, 60, 24]);
  playEvent('soundFiles');
  const give = () => { end(); up.targets[n].go(up.uid); };
  if (!motionOn()) { give(); return; }
  const [x, y] = middleOf(up.els[n].firstChild);
  const fly = up.held.animate([{ transform: at(up.x, up.y - 54, 0, 1), easing: 'cubic-bezier(0.2, 0.5, 0.4, 1)' }, { transform: at(x + (up.x - x) * 0.25 + speed[0] * 24, y + (up.y - 54 - y) * 0.25, 200, 0.85), offset: 0.55 }, { transform: at(x, y, 360, 0.1) }], { duration: 420, fill: 'forwards' });
  up.els[n].firstChild.animate([{ transform: 'none' }, { transform: 'none', offset: 0.35 }, { transform: 'scale(1.16)', offset: 0.55 }, { transform: 'none' }], { duration: 820, delay: 60 });
  setTimeout(() => {
    const bits = box.querySelector('.flick-bits');
    bits.style.transform = `translate(${x}px, ${y}px)`;
    throwBits(bits, 14, 0, 80);
  }, 380);
  setTimeout(() => { give(); fly.cancel(); }, 950);
}

function installPeople() {
  const list = $('drop-file-list');
  const stop = () => { if (flick.press) { clearTimeout(flick.press.timer); flick.press = null; } };
  list.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('.file-row[data-uid]');
    stop();
    if (!row || e.pointerType !== 'touch' || !e.isPrimary || flick.up || !$('flick').hidden || e.target.closest('button, select, input, a')) return;
    const press = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: 0 };
    press.timer = setTimeout(() => {
      flick.press = null;
      if (!flickTargets().length) return;
      dispatchEvent(new PointerEvent('pointercancel', { pointerId: press.id })); // swiping to the side ends here
      liftFile(row, Number(row.dataset.uid), press.x, press.y);
      if (flick.up) flick.up.id = press.id;
    }, FLICK_HOLD_MS);
    flick.press = press;
  });
  addEventListener('pointermove', (e) => {
    const { press, up } = flick;
    if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > 9) stop();
    if (up && e.pointerId === up.id) carryFile(e.clientX, e.clientY, e.timeStamp);
  });
  addEventListener('pointerup', (e) => {
    stop();
    if (!flick.up || e.pointerId !== flick.up.id) return;
    const quiet = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; // the end of it is no tap
    addEventListener('click', quiet, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', quiet, { capture: true }), 400);
    dropFile(false, e.timeStamp);
  });
  addEventListener('pointercancel', (e) => { stop(); if (flick.up && e.isTrusted && e.pointerId === flick.up.id) dropFile(true); });
  list.addEventListener('touchmove', (e) => { if (flick.up) e.preventDefault(); }, { passive: false }); // or the page would scroll along
  list.addEventListener('contextmenu', (e) => { if (flick.up || flick.press) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); dropFile(true); } });
}
