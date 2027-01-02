/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The glass bar at the bottom, and the menu that grows out of its More button.

'use strict';

/* DOCK */

const dock = { open: false, away: null, photos: 0, newPhotos: false };

// Buttons keep their icon: only the word beside it changes.
function setWord(id, text) {
  const el = $(id);
  (el.querySelector('.word') || el).textContent = text;
}

const NAV_TABS = { home: 'nav-home', learn: 'nav-learn', settings: 'nav-settings' };

// Which buttons the bar has on this screen.
function dockKind(screen) {
  if (NAV_TABS[screen]) return 'nav';
  if (['album', 'board'].includes(screen)) return screen;
  if (screen === 'drop' && state.live) return 'drop';
  return screen === 'browse' && sessionScreen() === 'browse' ? 'browse' : '';
}

function refreshDock() {
  refreshSide();
  const screen = currentScreen();
  const kind = dockKind(screen);
  const bar = $('dock').querySelector('.dock-bar');
  const was = document.body.dataset.bar || '';
  const wide = was && was !== kind ? bar.offsetWidth : 0;
  for (const el of document.querySelectorAll('[data-dock]')) el.hidden = el.dataset.dock !== kind;
  $('btn-dock-add').hidden = !(kind === 'drop' || (kind === 'browse' && guestCanShare()));
  $('btn-dock-more').hidden = ![...document.querySelectorAll(`#dock-menu [data-dock="${kind}"] button`)].some((x) => !x.hidden);
  const any = kind && [...bar.querySelectorAll('button:not([hidden])')].some((x) => !x.closest('[data-dock][hidden]'));
  $('dock').hidden = !any;
  $('btn-dock-more').classList.toggle('has-news', kind !== 'board' && (board.news || dock.newPhotos));
  document.body.classList.toggle('has-dock', !!any);
  document.body.dataset.bar = any ? kind : '';
  if (was !== kind) closeDockMenu(true);
  if (!any) return;
  if (was !== kind) $('dock').classList.remove('is-small');
  setWord('nav-home', t(sessionScreen() ? 'Room' : 'Home'));
  $('nav-home').classList.toggle('is-live', !!sessionScreen());
  for (const [name, id] of Object.entries(NAV_TABS)) {
    if (name === screen) $(id).setAttribute('aria-current', 'page'); else $(id).removeAttribute('aria-current');
  }
  fitDock();
  placePill(was === 'nav');
  if (was !== kind) moveDock(bar, wide);
}

// The mark behind the chosen one slides to it.
function placePill(slide) {
  const at = document.querySelector('.dock-nav [aria-current]');
  if (!at || !at.offsetWidth) return;
  const pill = $('dock-pill');
  const from = pill.getBoundingClientRect();
  pill.style.width = at.offsetWidth + 'px';
  pill.style.transform = `translateX(${at.offsetLeft}px)`;
  const to = pill.getBoundingClientRect();
  if (!slide || !motionOn() || !from.width || Math.abs(from.left - to.left) < 1) return;
  const put = `translateX(${at.offsetLeft}px)`;
  pill.animate([{ transform: `translateX(${at.offsetLeft + from.left - to.left}px) scaleY(0.82)` }, { transform: `${put} scaleY(1)` }], { duration: 460, easing: 'cubic-bezier(0.3, 1.25, 0.4, 1)' });
}

// The bar rises when it is new here, and stretches when only its buttons are.
function moveDock(bar, wide) {
  if (!motionOn() || state.firstShow) return;
  for (const x of bar.getAnimations()) if (!x.transitionProperty) x.cancel();
  if (!wide) {
    bar.animate([{ opacity: 0, transform: 'translateY(5em) scale(0.8)' }, { opacity: 1, transform: 'none' }], { duration: 460, easing: 'cubic-bezier(0.2, 1.15, 0.35, 1)' });
    return;
  }
  bar.animate([{ transform: `scaleX(${(wide / bar.offsetWidth).toFixed(3)})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.2, 1.15, 0.35, 1)' });
  [...bar.querySelectorAll('button')].filter((x) => x.offsetWidth).forEach((x, i) => {
    x.animate([{ opacity: 0, transform: 'translateY(0.7em) scale(0.8)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 40 + i * 35, fill: 'backwards', easing: EASE_OUT });
  });
}

function navTo(screen) {
  if (screen === 'settings' && currentScreen() === 'settings' && !isWide() && state.settingsTab !== 'menu') openSettingsPage('menu', true);
  else if (currentScreen() === screen) window.scrollTo({ top: 0, behavior: motionOn() ? 'smooth' : 'auto' });
  else if (screen === 'learn') Main.onClickLearn();
  else Main.onClickSettings();
}

// Home, or the open room.
function navHome() {
  if (currentScreen() === 'home') return;
  learnFrom = '';
  Main.onClickBack();
}

// Long words on a narrow phone: More, then Chat, go without theirs.
function fitDock() {
  const bar = $('dock');
  bar.classList.remove('is-tight', 'is-tighter', 'is-squeezed');
  for (const x of ['is-tight', 'is-tighter', 'is-squeezed']) if (bar.offsetWidth > innerWidth - 12) bar.classList.add(x);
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

// The menu grows out of the button, and melts back into it.
function growFrom(from, menu, back) {
  if (!motionOn()) return Promise.resolve();
  calmGlow();
  for (const x of menu.getAnimations()) x.cancel();
  const a = from.getBoundingClientRect();
  const b = menu.getBoundingClientRect();
  menu.style.transformOrigin = `${Math.round(a.left + a.width / 2 - b.left)}px ${Math.round(a.top + a.height / 2 - b.top)}px`;
  const small = { opacity: 0, transform: 'scale(0.25)' };
  const full = { opacity: 1, transform: 'none' };
  if (!back) {
    [...menu.querySelectorAll('[data-dock]:not([hidden]) button:not([hidden])')].reverse().forEach((x, i) => {
      x.animate([{ opacity: 0, transform: 'translateY(1.2em)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 40 + i * 30, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)' });
    });
  }
  return menu.animate(back ? [full, small] : [small, { opacity: 1, offset: 0.35 }, full], { duration: back ? 180 : 400, easing: back ? 'cubic-bezier(0.4, 0, 1, 1)' : 'cubic-bezier(0.2, 1.2, 0.35, 1)', fill: back ? 'forwards' : 'none' }).finished
    .then((x) => { if (back) setTimeout(() => x.cancel(), 0); });
}

function installDock() {
  // The words get longer or shorter in another language
  if (window.ResizeObserver) new ResizeObserver(() => placePill(false)).observe(document.querySelector('.dock-nav'));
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
  window.addEventListener('resize', () => { if (!$('dock').hidden) { fitDock(); placePill(false); } });
  refreshDock();
}
