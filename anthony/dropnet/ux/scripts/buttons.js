/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Your own buttons, what a tap does, left-handed, favourite settings and resetting one page.

'use strict';

/* THE BUTTONS UNDER "ADD FILES" */

const TILES = { camera: ['btn-camera', 'Camera'], paste: ['btn-paste', 'Paste'], folder: ['btn-add-folder', 'Folder'], text: ['btn-add-text', 'Text or link'] };
const TAPS = { tapOwn: ['preview', 'edit', 'options'], tapGot: ['preview', 'edit'] };
const PINS_MAX = 8;
const pins = { at: null, unit: null, editing: false };  // `at`: where the finger went down

function cleanButtons(s) {
  const known = Object.keys(TILES);
  const list = (x) => [...new Set(Array.isArray(x) ? x : [])].filter((y) => known.includes(y));
  s.tiles = [...new Set([...list(s.tiles), ...known])];
  s.tilesOff = list(s.tilesOff);
  for (const [k, ways] of Object.entries(TAPS)) if (!ways.includes(s[k])) s[k] = DEFAULT_SETTINGS[k];
  s.leftHand = s.leftHand === true;
  s.pins = [...new Set(Array.isArray(s.pins) ? s.pins : [])].filter((x) => typeof x === 'string' && /^[\w-]{1,40}$/.test(x)).slice(0, PINS_MAX);
}

function applyButtons() {
  const { tiles, tilesOff, leftHand } = state.settings;
  const box = $('btn-camera').parentElement;
  tiles.forEach((id, i) => {
    const btn = $(TILES[id][0]);
    btn.classList.toggle('tile-off', tilesOff.includes(id));
    if (box.children[i] !== btn) box.insertBefore(btn, box.children[i] || null);
  });
  // With nothing to press there is no empty space either
  box.classList.toggle('tile-off', [...box.children].every((x) => x.hidden || x.classList.contains('tile-off')));
  document.documentElement.dataset.hand = leftHand ? 'left' : 'right';
}

function moveTile(id, by) {
  const tiles = [...state.settings.tiles];
  const shown = tiles.filter((x) => !$(TILES[x][0]).hidden); // some devices have no camera or folders
  const other = shown[shown.indexOf(id) + by];
  if (!other) return;
  const [a, b] = [tiles.indexOf(id), tiles.indexOf(other)];
  [tiles[a], tiles[b]] = [other, id];
  Main.onClickSetting('tiles', tiles);
  const btn = $('tile-list').querySelector(`[data-tile="${id}"] [data-by="${by}"]`);
  (btn.disabled ? btn.parentElement.querySelector('button:not(:disabled)') : btn).focus({ preventScroll: true });
}

function switchTile(id, on) {
  const off = state.settings.tilesOff.filter((x) => x !== id);
  Main.onClickSetting('tilesOff', on ? off : [...off, id]);
}

function renderTiles() {
  const { tiles, tilesOff } = state.settings;
  const shown = tiles.filter((x) => !$(TILES[x][0]).hidden);
  const now = document.activeElement && document.activeElement.closest('#tile-list [data-tile]');
  const at = now && document.activeElement.type === 'checkbox' ? now.dataset.tile : '';
  $('tile-list').innerHTML = shown.map((id, i) => {
    const name = escapeHtml(t(TILES[id][1]));
    return `<div class="tile-row" data-tile="${id}"><button type="button" data-by="-1" ${i ? '' : 'disabled'} aria-label="${escapeHtml(t('Earlier'))}: ${name}">&#8593;</button><button type="button" data-by="1" ${i < shown.length - 1 ? '' : 'disabled'} aria-label="${escapeHtml(t('Later'))}: ${name}">&#8595;</button><b>${name}</b>
      <label class="switch"><input type="checkbox" aria-label="${name}" ${tilesOff.includes(id) ? '' : 'checked'}><span class="switch-track"><span class="switch-thumb"></span></span></label></div>`;
  }).join('');
  for (const row of $('tile-list').children) {
    const id = row.dataset.tile;
    for (const btn of row.querySelectorAll('button')) btn.onclick = () => moveTile(id, Number(btn.dataset.by));
    row.querySelector('input').onchange = (e) => switchTile(id, e.target.checked);
  }
  if (at) $('tile-list').querySelector(`[data-tile="${at}"] input`).focus({ preventScroll: true });
  $('set-left').checked = state.settings.leftHand;
  $('left-row').hidden = isRtl();           // there the buttons are on the left anyway
}

/* WHAT A TAP DOES */

const isOwnRow = (f, row) => !!row && (row.dataset.share === '1' || !!f.own);
const tapOf = (f, row) => state.settings[isOwnRow(f, row) ? 'tapOwn' : 'tapGot'];
const hasOptions = (f, row) => isOwnRow(f, row) && !!row.dataset.options;

// The editor for a photo, a song or a video. Everything else opens in its own tool, where it can be changed too.
function editorFor(f) {
  return canEditPhoto(f) ? 'photo' : canEditVideo(f) ? 'video' : canEditSong(f) ? 'song' : '';
}

function tapFile(f, row) {
  const how = tapOf(f, row);
  if (how === 'options' && hasOptions(f, row)) { openSheet(Number(row.dataset.options)); return; }
  const id = how === 'edit' ? editorFor(f) : '';
  if (id) openTool(f, id); else if (how !== 'options' || row.querySelector('.can-preview')) openPreview(f, row);
}

/* FAVOURITE SETTINGS */

// A setting is known by the first thing in it that has a name
const unitOf = (el) => el && (el.closest('#settings-pages .settings-row, #settings-pages .settings-part, #setting-info-body .settings-row, #setting-info-body .settings-part') || el.closest('.settings-card'));
const keyOf = (unit) => unit.id || (unit.querySelector('[id]') || {}).id || '';
const unitFor = (key) => unitOf($(key));

function titleOf(unit) {
  const title = unit.querySelector('.settings-title');
  return title ? (title.querySelector('label') || title).textContent.trim() : '';
}

function pageOf(unit) {
  const card = unit.closest('.settings-card');
  const own = SETTINGS_PAGES.flat().find((x) => x.card === card.id);
  if (own) return own;
  const box = card.closest('#settings-pages > div');
  return box && settingsPage(box.id.replace('settings-', ''));
}

// Under the setting that was held
function renderPin() {
  let unit = unitOf(pins.at);
  const btn = $('btn-pin');
  if (!unit || !activeInfoCard || !activeInfoCard.contains(unit) || !keyOf(unit) || unitFor(keyOf(unit)) !== unit) unit = activeInfoCard;
  const key = unit && keyOf(unit);
  pins.unit = key && !['settings-shortcuts', 'settings-about', 'settings-history'].some((x) => activeInfoReturn && activeInfoReturn.parent.closest && activeInfoReturn.parent.closest('#' + x)) ? key : null;
  btn.hidden = !pins.unit;
  if (btn.hidden) return;
  const on = state.settings.pins.includes(key);
  btn.textContent = t(on ? 'Unpin “{name}”' : 'Pin “{name}” to the top', { name: titleOf(unit) });
}

function togglePin() {
  const { pins: list } = state.settings;
  const key = pins.unit;
  if (!key) return;
  if (!list.includes(key) && list.length >= PINS_MAX) { toast(t('You can pin {n} settings. Unpin one first.', { n: PINS_MAX }), true); return; }
  state.settings.pins = list.includes(key) ? list.filter((x) => x !== key) : [...list, key];
  saveSettings();
  const on = state.settings.pins.includes(key);
  closeSettingInfo();
  renderSettings();
  toast(t(on ? 'Pinned to the top of Settings' : 'Unpinned'));
}

function goToSetting(key) {
  const unit = unitFor(key);
  const page = unit && pageOf(unit);
  if (!page) return;
  openSettingsPage(page.id);
  for (let box = unit.closest('details'); box; box = box.parentElement.closest('details')) box.open = true;
  requestAnimationFrame(() => {
    unit.scrollIntoView({ block: 'center' });
    unit.classList.add('is-found');
    setTimeout(() => unit.classList.remove('is-found'), 1800);
  });
}

function favouriteCard() {
  const found = state.settings.pins.map((key) => [key, unitFor(key)]).filter(([, unit]) => unit && !unit.hidden && pageOf(unit));
  if (!found.length) {
    pins.editing = false;
    const tip = document.createElement('p');
    tip.className = 'footnote pin-tip';
    tip.textContent = t('Hold a setting, or right-click it, to pin it here.');
    return tip;
  }
  const card = document.createElement('div');
  card.className = 'card menu-card fav-card';
  const head = document.createElement('div');
  head.className = 'fav-head';
  head.innerHTML = '<b></b><button type="button" class="link-button"></button>';
  head.firstChild.textContent = t('Favorites');
  head.lastChild.textContent = t(pins.editing ? 'Done' : 'Edit');
  head.lastChild.onclick = () => { pins.editing = !pins.editing; renderSettingsMenu(); $('settings-menu').querySelector('.fav-head button').focus({ preventScroll: true }); };
  card.append(head, ...found.map(([key, unit]) => favouriteRow(key, unit)));
  return card;
}

function favouriteRow(key, unit) {
  const row = document.createElement('div');
  row.className = 'fav-row';
  const go = document.createElement('button');
  go.type = 'button';
  go.className = 'fav-go';
  go.innerHTML = '<b></b><small></small>';
  const title = titleOf(unit);
  go.firstChild.textContent = title;
  const real = unit.matches('.settings-row') ? unit.querySelector('.switch input') : null;
  const chosen = unit.querySelector('.segmented .selected');
  go.lastChild.textContent = [t(pageOf(unit).name), real ? '' : chosen ? chosen.textContent.trim() : ''].filter(Boolean).join(' \u00b7 ');
  go.onclick = () => goToSetting(key);
  row.append(go);
  if (pins.editing) {
    const no = document.createElement('button');
    no.type = 'button';
    no.className = 'file-x';
    no.textContent = '\u2715';
    no.setAttribute('aria-label', t('Unpin “{name}”', { name: title }));
    no.onclick = () => { state.settings.pins = state.settings.pins.filter((x) => x !== key); saveSettings(); renderSettingsMenu(); };
    row.append(no);
  } else if (real) {
    // A second switch for the same setting
    const label = document.createElement('label');
    label.className = 'switch';
    label.innerHTML = '<input type="checkbox"><span class="switch-track"><span class="switch-thumb"></span></span>';
    const box = label.firstChild;
    box.checked = real.checked;
    box.setAttribute('aria-label', title);
    box.onchange = () => { if (real.checked !== box.checked) real.click(); };
    row.append(label);
  } else {
    const more = document.createElement('span');
    more.className = 'menu-go';
    more.innerHTML = icon('chevron');
    row.append(more);
  }
  return row;
}

/* RESETTING ONE PAGE */

// The language, the name of this device, saved looks and your own sound stay
const PAGE_KEYS = {
  general: ['wakeLock', 'dataWarning'],
  trusted: ['autoTrusted', 'findable'],
  sharing: ['sort', 'smallFirst', 'nameAdd', 'photoSize', 'cleanPhotos', 'photosToJpg', 'autoJoin', 'autoCopyCode', 'rememberCode', 'rememberRoom', 'autoDownload'],
  buttons: ['tiles', 'tilesOff', 'tapOwn', 'tapGot', 'leftHand'],
  notify: ['notifyFiles', 'notifyTransfers', 'notifyChat', 'toasts'],
  sounds: [...Object.keys(SOUND_EVENTS), 'volume', 'vibration'],
  look: ['textSize', 'easyRead', 'compactList', 'startScreen', 'intro', 'introStyle', 'introDetail'],
  player: ['songLook', 'filmLook', 'player'],
};
const pageKeys = (id) => [...(PAGE_KEYS[id] || []), ...(id === 'look' ? Object.keys(LOOK_RULES) : [])];
const sameValue = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function renderPageReset(id) {
  const keys = id ? pageKeys(id) : [];
  $('btn-page-reset').hidden = !keys.length;
  $('btn-page-reset').disabled = keys.every((k) => sameValue(state.settings[k], DEFAULT_SETTINGS[k]));
}

async function resetPage() {
  const id = settingsTabNow();
  const page = settingsPage(id);
  const keys = pageKeys(id);
  if (!page || !keys.length) return;
  const stays = id === 'look' ? t('Your saved looks stay.') : id === 'general' ? t('The language and the name of this device stay.') : t('The other pages stay as they are.');
  if (await askCard({ title: t('Reset “{name}”?', { name: t(page.name) }), text: stays, yes: t('Reset'), no: t('Cancel'), danger: true }) !== 'yes') return;
  if (id === 'look') looks.before = lookNow();
  for (const k of keys) state.settings[k] = structuredClone(DEFAULT_SETTINGS[k]);
  saveSettings();
  applySettings(true);
  renderSettings();
  renderDropList();
  if (state.rx) renderRxList();
  toast(t('Settings reset'));
}

function installButtons() {
  applyButtons();
  for (const what of ['pointerdown', 'contextmenu', 'keydown']) $('screen-settings').addEventListener(what, (e) => { pins.at = e.target; }, { capture: true, passive: true });
}
