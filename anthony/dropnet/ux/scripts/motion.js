/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// How things move: from screen to screen, in lists, in the chat, and when the colors change.
// Everything here moves with "transform" and "opacity" only, which the phone does without painting again.

'use strict';

/* CALM BACKGROUND */

// The glow behind the page rests while something else is moving, so all the power goes there.
let calmTimer = 0;

function calmGlow() {
  document.body.classList.add('is-moving');
  clearTimeout(calmTimer);
  calmTimer = setTimeout(() => document.body.classList.remove('is-moving'), 700);
}

/* SCREENS */

const EASE_OUT = 'cubic-bezier(0.05, 0.7, 0.1, 1)';
const SCREEN_ORDER = { home: 0, drop: 1, pick: 1, browse: 2, learn: 3, settings: 4, chat: 5, album: 5, board: 5 };

function isRtl() {
  return document.documentElement.dir === 'rtl';
}

// Further in comes from the right, back comes from the left.
function slideScreen(name, prev) {
  if (!motionOn()) return;
  const el = $('screen-' + name);
  const side = Math.sign(SCREEN_ORDER[name] - SCREEN_ORDER[prev]) * (isRtl() ? -1 : 1);
  el.animate([{ opacity: 0, transform: `translateX(${side * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE_OUT });
  [...el.children].filter((x) => !x.hidden && x.offsetHeight).slice(0, 7).forEach((x, i) => {
    if (i) x.animate([{ transform: `translateY(${10 + i * 7}px)` }, { transform: 'none' }], { duration: 380 + i * 30, easing: EASE_OUT });
  });
}

/* LISTS */

function rowPlaces(list) {
  const rows = list.children;
  if (!motionOn() || !list.offsetParent || rows.length > 80) return null;
  return new Map([...rows].map((x) => [x.dataset.uid, x.getBoundingClientRect().top]));
}

// Rows glide to their new place, and new ones grow in.
function glideRows(list, before) {
  if (!before || list.children.length > 80) return;
  const rows = [...list.children].map((x) => [x, x.getBoundingClientRect().top]);
  let fresh = 0;
  for (const [x, top] of rows) {
    if (top > innerHeight + 200 || top < -300) continue;
    const old = before.get(x.dataset.uid);
    if (old !== undefined) {
      if (Math.abs(old - top) > 1) x.animate([{ transform: `translateY(${old - top}px)` }, { transform: 'none' }], { duration: 360, easing: EASE_OUT });
    } else if (x.dataset.share) {
      x.animate([{ opacity: 0, transform: 'translateY(18px) scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: Math.min(fresh++, 9) * 28, easing: EASE_OUT, fill: 'backwards' });
    }
  }
}

/* CHAT */

const popped = { id: '', at: 0 };
const POP_MS = 380;

// The chat is drawn again as soon as a message was sent: then its movement goes on where it was.
function popMessage(el, isNew, mine) {
  if (!el || !motionOn()) return;
  if (isNew) Object.assign(popped, { id: el.dataset.id, at: performance.now() });
  const done = performance.now() - popped.at;
  if (el.dataset.id !== popped.id || done >= POP_MS) return;
  const right = mine !== isRtl();
  el.style.transformOrigin = right ? '100% 100%' : '0 100%';
  el.animate([{ opacity: 0, transform: `translate(${right ? 24 : -24}px, 14px) scale(0.7)` }, { opacity: 1, transform: 'none' }], { duration: POP_MS, easing: 'cubic-bezier(0.3, 1.3, 0.5, 1)' }).currentTime = done;
}

/* COLORS */

// New colors spread over the page from where it was tapped.
function spreadColors(change) {
  const e = window.event;
  if (!document.startViewTransition || !motionOn() || document.hidden || !e || !e.isTrusted || !e.target.closest) { change(); return; }
  const box = (e.target.closest('button') || e.target).getBoundingClientRect();
  const x = Math.round(box.left + box.width / 2);
  const y = Math.round(box.top + box.height / 2);
  const far = Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)));
  calmGlow();
  document.startViewTransition(change).ready.then(() => {
    document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] }, { duration: 560, easing: 'cubic-bezier(0.3, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' });
  }).catch(() => {}); // another tap came first
}

// The logo in the app and on the tab wears the chosen color.
function logoSrc() {
  const { hue, chroma } = getActiveAccent();
  const c = chroma == null ? 1 : chroma;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect x="4" y="4" width="88" height="88" rx="24" fill="hsl(${hue},${100 * c}%,${c ? 25 : 30}%)"/><path d="M48 23v26M35 40l13 13 13-13" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M26 73h44" stroke="hsl(${hue},${70 * c}%,80%)" stroke-width="9" stroke-linecap="round"/></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}

function tintLogo(surface) {
  const src = logoSrc();
  for (const x of document.querySelectorAll('.app-bar-logo, .intro-logo img')) x.src = src;
  document.querySelector('link[rel="shortcut icon"]').href = src;
  document.querySelector('meta[name="theme-color"]').content = surface;
}

/* START */

function installMotion() {
  for (const x of ['pointerdown', 'scroll', 'wheel']) window.addEventListener(x, calmGlow, { passive: true, capture: true });
  // What is folded out slides down from its title.
  document.addEventListener('toggle', (e) => {
    if (!e.target.open || !e.target.matches('details') || !motionOn()) return;
    [...e.target.children].slice(1).forEach((x) => {
      if (x.offsetHeight) x.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE_OUT });
    });
  }, { capture: true });
}
