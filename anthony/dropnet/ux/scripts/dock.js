/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The glass bar at the bottom of an open room, and the menu that grows out of its More button.

'use strict';

/* DOCK */

const dock = { open: false, away: null, photos: 0, newPhotos: false };

// Buttons keep their icon: only the word beside it changes.
function setWord(id, text) {
  const el = $(id);
  (el.querySelector('.word') || el).textContent = text;
}

function refreshDock() {
  const screen = currentScreen();
  const kind = screen === 'drop' && state.live ? 'drop' : screen === 'browse' && sessionScreen() === 'browse' ? 'browse' : '';
  for (const el of document.querySelectorAll('[data-dock]')) el.hidden = el.dataset.dock !== kind;
  $('btn-dock-add').hidden = kind === 'browse' && !guestCanShare();
  $('btn-dock-more').hidden = ![...document.querySelectorAll(`#dock-menu [data-dock="${kind}"] button`)].some((x) => !x.hidden);
  $('dock').hidden = !kind || $('dock').querySelectorAll('.dock-bar button:not([hidden])').length < 1;
  $('btn-dock-more').classList.toggle('has-news', board.news || dock.newPhotos);
  document.body.classList.toggle('has-dock', !$('dock').hidden);
  if (!kind) closeDockMenu(true); else fitDock();
}

// Long words on a narrow phone: More, then Chat, go without theirs.
function fitDock() {
  const bar = $('dock');
  bar.classList.remove('is-tight', 'is-tighter');
  for (const x of ['is-tight', 'is-tighter']) if (bar.offsetWidth > innerWidth - 12) bar.classList.add(x);
}

// Someone else added a photo: More gets a dot until the menu or the album was opened.
function noteAlbum(list) {
  const count = list.filter((x) => !x.f.own && !state.files.includes(x.f)).length;
  if (count > dock.photos && (state.live || state.rx.dropAnimated) && currentScreen() !== 'album') dock.newPhotos = true;
  if (!count) dock.newPhotos = false;
  dock.photos = count;
}

function toggleDockMenu() {
  if (dock.open) closeDockMenu(); else openDockMenu();
}

function openDockMenu() {
  const menu = $('dock-menu');
  dock.open = true;
  dock.newPhotos = false;
  menu.hidden = false;
  if (!board.news) $('btn-dock-more').classList.remove('has-news');
  $('btn-dock-more').setAttribute('aria-expanded', 'true');
  growFrom($('btn-dock-more'), menu, false).catch(() => {}); // closed again before it was open
  haptic([8]);
  const first = menu.querySelector('[data-dock]:not([hidden]) button:not([hidden])');
  if (first) first.focus({ preventScroll: true });
}

function closeDockMenu(now) {
  if (!dock.open) return;
  dock.open = false;
  const menu = $('dock-menu');
  const more = $('btn-dock-more');
  more.setAttribute('aria-expanded', 'false');
  if (menu.contains(document.activeElement)) more.focus({ preventScroll: true });
  const done = () => { if (!dock.open) menu.hidden = true; };
  if (now) done(); else growFrom(more, menu, true).then(done, done);
}

// The button stretches into the menu, and melts back into it.
function growFrom(from, menu, back) {
  if (!motionOn()) return Promise.resolve();
  const a = from.getBoundingClientRect();
  const b = menu.getBoundingClientRect();
  const small = { clipPath: `inset(${Math.max(0, a.top - b.top)}px ${Math.max(0, b.right - a.right)}px ${Math.min(0, b.bottom - a.bottom)}px ${Math.max(0, a.left - b.left)}px round 1.6em)`, opacity: 0.2, transform: 'translateY(1.2em) scale(0.9)' };
  const full = { clipPath: 'inset(-2em -2em -2em -2em round 2em)', opacity: 1, transform: 'none' };
  for (const x of menu.getAnimations()) x.cancel();
  if (!back) {
    [...menu.querySelectorAll('[data-dock]:not([hidden]) button:not([hidden])')].forEach((x, i) => {
      x.animate([{ opacity: 0, transform: 'translateY(0.8em)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 50 + i * 28, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)' });
    });
  }
  return menu.animate(back ? [full, small] : [small, full], { duration: back ? 170 : 360, easing: back ? 'ease-in' : 'cubic-bezier(0.25, 1.25, 0.4, 1)', fill: back ? 'forwards' : 'none' }).finished
    .then((x) => { if (back) setTimeout(() => x.cancel(), 0); });
}

function installDock() {
  document.addEventListener('pointerdown', (e) => {
    if (dock.open && !e.target.closest('#dock-menu, #btn-dock-more')) closeDockMenu();
  });
  $('dock-menu').addEventListener('click', (e) => { if (e.target.closest('button')) closeDockMenu(true); }, { capture: true });
  document.addEventListener('keydown', (e) => {
    if (!dock.open || e.key !== 'Escape') return;
    e.preventDefault();
    closeDockMenu();
  }, { capture: true });
  // Going down it makes room, going up it is back.
  let last = 0;
  window.addEventListener('scroll', () => {
    const at = Math.max(0, scrollY);
    if (Math.abs(at - last) < 14) return;
    $('dock').classList.toggle('is-small', at > last && at > 60 && !dock.open);
    last = at;
  }, { passive: true });
  window.addEventListener('resize', () => { if (!$('dock').hidden) fitDock(); });
  refreshDock();
}
