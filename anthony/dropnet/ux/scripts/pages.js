/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Settings: one list, and a page for each of its lines.

'use strict';

// `card`: a part of the General section that has a page of its own.
const SETTINGS_PAGES = [
  [{ id: 'general', name: 'General', icon: 'sliders' }, { id: 'trusted', name: 'Trusted devices', icon: 'lock' }],
  [{ id: 'sharing', name: 'Sharing', icon: 'upload', card: 'sharing-card' }, { id: 'buttons', name: 'Buttons and taps', icon: 'finger', card: 'buttons-card' }, { id: 'notify', name: 'Notifications', icon: 'bell', card: 'notify-card' }, { id: 'sounds', name: 'Sounds', icon: 'audio', card: 'sounds-card' }],
  [{ id: 'look', name: 'Appearance', icon: 'palette' }, { id: 'player', name: 'Player', icon: 'video', card: 'player-card' }],
  [{ id: 'history', name: 'History', icon: 'speed' }, { id: 'backup', name: 'Backup and help', icon: 'archive', card: 'backup-card' }, { id: 'about', name: 'About', icon: 'spark' }],
];
const SETTINGS_UP = { shortcuts: 'look' };  // pages that belong to another one

// With two columns there is always a page beside the list.
function settingsTabNow() {
  return state.settingsTab === 'menu' && isWide() ? 'general' : state.settingsTab;
}

function settingsPage(id) {
  return SETTINGS_PAGES.flat().find((x) => x.id === id);
}

// The titles that are on the page say best what is there.
function pageSummary(page) {
  const box = page.card ? $(page.card) : $('settings-' + page.id);
  const names = [...box.querySelectorAll('.settings-title')]
    .filter((x) => (page.id === 'general' ? !x.closest('.settings-group') : true))
    .map((x) => (x.querySelector('label') || x).textContent.trim()).filter((x) => x && x !== t(page.name));
  const about = box.querySelector('.settings-desc');
  return [...new Set(names)].slice(0, 4).join(', ') || (about ? about.textContent.trim() : '');
}

function renderSettingsMenu() {
  const menu = $('settings-menu');
  const at = menu.contains(document.activeElement) ? document.activeElement.dataset.page : '';
  menu.replaceChildren(favouriteCard(), ...SETTINGS_PAGES.map((group) => {
    const card = document.createElement('div');
    card.className = 'card menu-card';
    for (const page of group) {
      const btn = document.createElement('button');
      btn.className = 'menu-row';
      btn.dataset.page = page.id;
      btn.innerHTML = `<span class="menu-icon">${icon(page.icon)}</span><span class="menu-text"><b></b><small></small></span><span class="menu-go">${icon('chevron')}</span>`;
      btn.querySelector('b').textContent = t(page.name);
      btn.querySelector('small').textContent = pageSummary(page);
      if (isWide() && !state.settingsSearch && [settingsTabNow(), SETTINGS_UP[state.settingsTab]].includes(page.id)) btn.setAttribute('aria-current', 'page');
      btn.onclick = () => openSettingsPage(page.id);
      card.appendChild(btn);
    }
    return card;
  }));
  if (at) menu.querySelector(`[data-page="${at}"]`).focus({ preventScroll: true });
}

function openSettingsPage(id, back) {
  const from = state.settingsTab;
  if (id !== 'shortcuts') stopShortcutCapture();
  state.settingsTab = id;
  state.settingsSearch = '';
  renderSettings();
  followTitle();
  followAbout();
  followTiny();
  if (from === id) return;
  window.scrollTo(0, 0);
  const el = id === 'menu' ? $('settings-menu') : $('settings-pages');
  const side = (back ? -1 : 1) * (isRtl() ? -1 : 1);
  if (motionOn()) el.animate([{ opacity: 0, transform: `translateX(${side * 28}px)` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: EASE_OUT });
  if (isWide() && $('settings-menu').contains(document.activeElement)) return; // the list is still there
  // For the keyboard and for screen readers
  const to = id === 'menu' ? $('settings-menu').querySelector(`[data-page="${from}"]`) : $('settings-page-title');
  if (to) to.focus({ preventScroll: true });
}

// One step up: from the shortcuts to Appearance, from a page to the list.
function settingsUp() {
  openSettingsPage(SETTINGS_UP[state.settingsTab] || 'menu', true);
}

// Which cards are there: those of the page, or those that were searched for.
function showSettingsPage(searching) {
  const id = settingsTabNow();
  const wide = isWide();
  const page = settingsPage(id);
  const list = !searching && !page && !SETTINGS_UP[id];
  $('settings-menu').hidden = !list && !wide;
  $('settings-search-wrap').hidden = !searching && !list && !wide;
  $('btn-settings-up').hidden = wide && !SETTINGS_UP[id];
  $('settings-page-head').hidden = searching || list;
  dressPageHead(page);
  $('settings-page-title').textContent = t(id === 'shortcuts' ? 'Keyboard shortcuts' : page ? page.name : 'Settings');
  $('settings-back-text').textContent = t(SETTINGS_UP[id] ? settingsPage(SETTINGS_UP[id]).name : 'Settings');
  for (const group of SETTINGS_PAGES.flat()) if (group.card) $(group.card).classList.toggle('is-page', !searching && group.id === id);
  renderPageReset(!searching && page ? page.id : '');
  if (list || wide) renderSettingsMenu();
  if (searching || list) { if (list) for (const x of document.querySelectorAll('#settings-pages > div')) x.hidden = true; return; }
  for (const card of $('settings-general').querySelectorAll('.settings-card')) card.hidden = page && page.card ? card.id !== page.card : card.classList.contains('settings-group');
  if (page && page.card) $(page.card).open = true;
  $('settings-general').hidden = !(id === 'general' || (page && page.card));
}
