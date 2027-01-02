/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Glass effect and the Settings screen.

'use strict';

/* LIQUID GLASS LIGHT RESPONSE */

const GLASS_SURFACE_SELECTOR = '.card:not(.setting-info-card), .chip:not(.selected), .file-row, .segmented, .app-bar-action, .btn:not(.filled):not(.tonal):not(.outlined), .settings-tabs, .dropzone';
let glassTrackRaf = 0;
let glassTrackEl = null;
let glassTrackX = 0;
let glassTrackY = 0;

function installGlassSheen() {
  document.addEventListener('pointermove', (e) => {
    if (document.documentElement.dataset.glass !== 'on') return;
    const el = e.target.closest && e.target.closest(GLASS_SURFACE_SELECTOR);
    if (!el) return;
    const r = el.getBoundingClientRect();
    glassTrackEl = el;
    glassTrackX = e.clientX - r.left;
    glassTrackY = e.clientY - r.top;
    if (!glassTrackRaf) {
      glassTrackRaf = requestAnimationFrame(() => {
        glassTrackRaf = 0;
        if (!glassTrackEl) return;
        glassTrackEl.style.setProperty('--glass-x', glassTrackX.toFixed(1) + 'px');
        glassTrackEl.style.setProperty('--glass-y', glassTrackY.toFixed(1) + 'px');
      });
    }
  }, { passive: true });
}

let settingsInfoTimer = null;
let pressFeedbackCard = null;

function startPressFeedback(card) {
  clearPressFeedback();
  const bar = document.createElement('span');
  bar.className = 'setting-press-bar';
  card.appendChild(bar);
  card.classList.add('setting-pressing');
  pressFeedbackCard = card;
}

function clearPressFeedback() {
  if (!pressFeedbackCard) return;
  pressFeedbackCard.classList.remove('setting-pressing');
  const bar = pressFeedbackCard.querySelector(':scope > .setting-press-bar');
  if (bar) bar.remove();
  pressFeedbackCard = null;
}

function settingCardText(card) {
  const all = card.classList.contains('settings-group'); // also what is folded away
  return ((all ? card.textContent : card.innerText || card.textContent) || '').replace(/\s+/g, ' ').trim().toLowerCase();
}

function ensureSettingsMeta() {
  document.querySelectorAll('.settings-card').forEach((card, i) => {
    if (!card.dataset.settingId) card.dataset.settingId = 'setting-' + (i + 1);
    if (!card.hasAttribute('tabindex')) card.tabIndex = 0;
    const t = card.querySelector('.settings-title');
    const d = card.querySelector('.settings-desc');
    if (t && !card.dataset.settingTitle) card.dataset.settingTitle = t.textContent.trim();
    // What belongs to one of several rows says nothing about the whole card
    if (d && !card.dataset.settingDesc && !(d.closest('.settings-row') && card.querySelector('.segmented'))) card.dataset.settingDesc = d.textContent.trim();
  });
}

let activeInfoCard = null;
let activeInfoReturn = null;
let suppressInfoClick = false;

function restoreInfoCard() {
  if (!activeInfoCard) return;
  const card = activeInfoCard;
  activeInfoCard = null;
  card.classList.remove('setting-info-clone', 'setting-info-enter', 'setting-pressing');
  const spot = activeInfoReturn;
  activeInfoReturn = null;
  if (spot && spot.parent && spot.parent.isConnected) {
    const anchor = spot.nextSibling && spot.nextSibling.parentNode === spot.parent ? spot.nextSibling : null;
    spot.parent.insertBefore(card, anchor);
  }
}

function closeSettingInfo() {
  const ov = document.getElementById('setting-info-overlay');
  if (!ov || (ov.hidden && !ov.classList.contains('open'))) return;
  ov._infoToken = (ov._infoToken || 0) + 1;
  ov.classList.remove('open', 'opening');
  document.body.classList.remove('setting-info-open');
  clearTimeout(ov._hideTimer);
  clearTimeout(ov._openTimer);
  restoreInfoCard();
  const delay = document.documentElement.dataset.bounce === 'on' ? 460 : 300;
  ov._hideTimer = setTimeout(() => { if (!ov.classList.contains('open')) ov.hidden = true; }, delay);
}

function openSettingInfo(card, opts = {}) {
  if (!card) return;
  ensureSettingsMeta();
  const ov = document.getElementById('setting-info-overlay');
  // Avoid restarting the centered entrance if both contextmenu and long-press fire.
  if (!opts.refresh && ov && ov.classList.contains('open') && activeInfoCard === card) return;
  const title = document.getElementById('setting-info-title');
  const desc = document.getElementById('setting-info-desc');
  const body = document.getElementById('setting-info-body');
  if (!ov || !title || !desc || !body) return;
  clearTimeout(ov._hideTimer);
  clearTimeout(ov._openTimer);
  if (activeInfoCard && activeInfoCard !== card) restoreInfoCard();
  ov.dataset.settingId = card.dataset.settingId || '';
  const infoTitle = card.dataset.settingTitle || card.querySelector('.settings-title')?.textContent.trim() || 'Setting';
  const infoDesc = card.dataset.settingDesc || 'Press and hold (or right-click) a setting to see it here.';
  title.textContent = t(infoTitle);
  desc.textContent = t(infoDesc);
  // Move the real card into the overlay so every control keeps its own handlers,
  // native selects, text inputs, swatches and file pickers work without forwarding.
  if (activeInfoCard !== card) {
    activeInfoReturn = { parent: card.parentNode, nextSibling: card.nextSibling };
    activeInfoCard = card;
    card.classList.add('setting-info-clone');
    if (!opts.refresh) card.classList.add('setting-info-enter');
    body.appendChild(card);
  }
  renderPin();
  ov.hidden = false;
  const token = (ov._infoToken || 0) + 1;
  ov._infoToken = token;
  if (!opts.refresh) {
    // Appear in the center of the screen on both desktop and mobile.
    const infoCard = ov.querySelector('.setting-info-card');
    ov.classList.remove('open', 'opening');
    if (infoCard) {
      infoCard.style.transition = 'none';
      void infoCard.offsetWidth; // restart the centered entrance animation
      infoCard.style.transition = '';
    }
    void ov.offsetWidth;
    requestAnimationFrame(() => {
      if (ov._infoToken !== token) return;
      ov.classList.add('open', 'opening');
      ov._openTimer = setTimeout(() => ov.classList.remove('opening'), 560);
    });
  } else {
    ov.classList.add('open');
  }
  document.body.classList.add('setting-info-open');
}

function refreshSettingInfo() {
  const ov = document.getElementById('setting-info-overlay');
  if (!ov || !ov.classList.contains('open') || ov.hidden || !activeInfoCard) return;
  const card = activeInfoCard;
  const title = document.getElementById('setting-info-title');
  const desc = document.getElementById('setting-info-desc');
  if (title) title.textContent = t(card.dataset.settingTitle || card.querySelector('.settings-title')?.textContent.trim() || 'Setting');
  if (desc) desc.textContent = t(card.dataset.settingDesc || 'Press and hold (or right-click) a setting to see it here.');
}

function installSettingsInfoHandlers() {
  const screen = document.getElementById('screen-settings');
  const ov = document.getElementById('setting-info-overlay');
  if (!screen || screen.dataset.infoReady === '1') {
    return;
  }
  screen.dataset.infoReady = '1';

  const openFromGesture = (card, suppressClick) => {
    if (suppressClick) suppressInfoClick = true;
    clearPressFeedback();
    openSettingInfo(card);
  };

  screen.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.settings-card');
    if (!card) return;
    e.preventDefault();
    openFromGesture(card, false);
  });

  let pressStart = null;
  screen.addEventListener('pointerdown', (e) => {
    suppressInfoClick = false;
    if (e.pointerType === 'mouse') return;
    const card = e.target.closest('.settings-card');
    if (!card) return;
    pressStart = { x: e.clientX, y: e.clientY };
    startPressFeedback(card);
    clearTimeout(settingsInfoTimer);
    settingsInfoTimer = setTimeout(() => {
      settingsInfoTimer = null;
      openFromGesture(card, true);
    }, 420);
  });
  screen.addEventListener('pointermove', (e) => {
    if (!pressStart || !settingsInfoTimer) return;
    const dx = e.clientX - pressStart.x;
    const dy = e.clientY - pressStart.y;
    if (Math.hypot(dx, dy) > 10) {
      clearTimeout(settingsInfoTimer);
      settingsInfoTimer = null;
      clearPressFeedback();
    }
  }, { passive: true });
  ['pointerup','pointercancel','pointerleave','scroll'].forEach((evt) => {
    screen.addEventListener(evt, () => {
      clearTimeout(settingsInfoTimer);
      settingsInfoTimer = null;
      pressStart = null;
      clearPressFeedback();
    }, { passive: true });
  });
  screen.addEventListener('keydown', (e) => {
    if (e.key !== 'ContextMenu') return;
    const card = e.target.closest('.settings-card');
    if (!card) return;
    e.preventDefault();
    openFromGesture(card);
  });

  // Long-press / right-click can be followed by a synthetic click on the same
  // control (even after it was moved into the overlay). Swallow only that click.
  document.addEventListener('pointerdown', () => { suppressInfoClick = false; }, true);
  document.addEventListener('click', (e) => {
    if (!suppressInfoClick) return;
    suppressInfoClick = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);

  if (ov && ov.dataset.ready !== '1') {
    ov.dataset.ready = '1';
    ov.addEventListener('click', (e) => {
      if (e.target.closest('[data-setting-info-close]') || e.target === ov) closeSettingInfo();
    });
    ov.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSettingInfo();
    });
  }
}

function renderSettings() {
  const sset = state.settings;
  const row = $('swatch-row');
  if (row.childElementCount !== ACCENTS.length) {
    row.innerHTML = '';
    for (const a of ACCENTS) {
      const btn = document.createElement('button');
      btn.className = 'swatch';
      btn.title = t(a.name);
      btn.setAttribute('aria-label', t(a.name));
      btn.onclick = () => Main.onClickAccent(a.id);
      row.appendChild(btn);
    }
  }
  [...row.children].forEach((btn, i) => {
    const [h, sat, l] = ACCENTS[i].swatch || [ACCENTS[i].hue, 60, 45];
    btn.style.setProperty('--c', hsl(h, sat, l));
    btn.classList.toggle('selected', sset.accentSource === 'manual' && ACCENTS[i].id === sset.accent);
  });

  const note = $('accent-source-note');
  if (note) {
    if (state.noDeviceColor) note.textContent = t('This browser keeps the color of your device secret. Chrome on Android always does. It can work in the installed app on a computer.');
    else if (sset.accentSource === 'device') note.textContent = t('Using your device colors (when the browser exposes them).');
    else if (sset.accentSource === 'wallpaper') note.textContent = t('Accent is matched to the selected site wallpaper.');
    else note.textContent = t(sset.accentSource === 'own' ? 'Using your own color.' : 'Using a manual accent color.');
  }
  for (const x of ['device', 'wallpaper']) {
    const btn = $('btn-match-' + x);
    btn.classList.toggle('filled', sset.accentSource === x);
    btn.classList.toggle('tonal', sset.accentSource !== x);
    btn.setAttribute('aria-pressed', String(sset.accentSource === x));
  }
  const segKeys = { 'theme-seg': 'theme', 'size-seg': 'textSize', 'corners-seg': 'corners', 'font-seg': 'font', 'sort-seg': 'sort', 'glass-seg': 'glass', 'start-seg': 'startScreen', 'flow-seg': 'flowSpeed', 'glow-seg': 'glow', 'codefont-seg': 'codeFont', 'codecolor-seg': 'codeColor', 'speed-seg': 'speed', 'style-seg': 'style', 'power-seg': 'power', 'vibration-seg': 'vibration', 'photosize-seg': 'photoSize', 'nameadd-seg': 'nameAdd', 'tapown-seg': 'tapOwn', 'tapgot-seg': 'tapGot' };
  renderOwnColor();
  renderBold();
  renderMyLook();
  renderChoices();
  renderTiles();
  renderCodeStyle();
  renderSounds();
  renderPlayerLooks();
  for (const seg of document.querySelectorAll('.segmented')) {
    const key = segKeys[seg.id];
    if (!key) continue;
    for (const btn of seg.children) {
      btn.classList.toggle('selected', btn.dataset.value === sset[key]);
    }
  }
  const introSel = $('set-intro-style');
  if (introSel) introSel.value = sset.introStyle;
  const introDesc = $('intro-detail-desc');
  if (introDesc) introDesc.textContent = (INTRO_STYLES[sset.introStyle] || INTRO_STYLES['standard-glow']).label;
  $('set-motion').checked = sset.bounce;
  $('set-intro').checked = sset.intro;
  $('set-blobs').checked = sset.blobs;
  $('set-autojoin').checked = sset.autoJoin;
  $('set-toasts').checked = sset.toasts;
  $('set-remcode').checked = sset.rememberCode;
  $('set-remroom').checked = sset.rememberRoom;
  $('set-wake').checked = sset.wakeLock;
  if (!knowsMobileData()) $('data-row')?.remove();
  else $('set-data').checked = sset.dataWarning;
  showShrinkSwitches();
  $('set-clean').checked = sset.cleanPhotos;
  $('set-jpg').checked = sset.photosToJpg;
  $('set-notify').checked = sset.notifyFiles;
  $('set-notify-transfers').checked = sset.notifyTransfers;
  $('set-notify-chat').checked = sset.notifyChat;
  $('set-autodl').checked = sset.autoDownload;
  $('set-smallfirst').checked = !!sset.smallFirst;
  $('set-autotrusted').checked = sset.autoTrusted;
  $('set-findable').checked = sset.findable;
  $('set-history').checked = sset.keepHistory;
  renderHistory();
  $('set-autocopy').checked = sset.autoCopyCode;
  $('set-compact').checked = sset.compactList;
  if (document.activeElement !== $('set-name')) $('set-name').value = sset.deviceName || guessDeviceName();
  const langSel = $('set-lang');
  if (langSel) langSel.value = sset.lang || 'auto';
  const liveDevs = $('live-devices');
  if (liveDevs && !liveDevs.querySelector('.live-device-card')) liveDevs.textContent = t('Waiting…');

  const wallOn = wallpaperEnabled();
  for (const btn of document.querySelectorAll('.wallpaper-swatch')) {
    btn.classList.toggle('selected', btn.dataset.wallpaper === sset.wallpaper);
  }
  const customBtn = $('wallpaper-custom');
  if (customBtn) {
    customBtn.classList.toggle('has-image', !!state.wallpaperData);
    customBtn.style.backgroundImage = state.wallpaperData ? `url("${state.wallpaperData}")` : '';
  }
  const clearWall = $('btn-clear-wallpaper');
  if (clearWall) clearWall.hidden = !state.wallpaperData;

  const flowCard = $('flow-card');
  if (flowCard) flowCard.classList.toggle('disabled', wallOn);
  const flowNote = $('flow-note');
  if (flowNote) flowNote.textContent = wallOn
    ? t('Wallpaper is on, so ambient flow is off. Remove the wallpaper to use flow.')
    : t('Drifting color behind the glass. Turn off wallpaper to use flow.');

  refreshInstallButton();
  const tab = settingsTabNow();
  const qRaw = String(state.settingsSearch || '').toLowerCase();
  const q = qRaw.trim().replace(/\s+/g, ' ');
  const searching = q.length > 0;
  const searchInput = $('settings-search');
  if (searchInput && searchInput.value !== (state.settingsSearch || '')) searchInput.value = state.settingsSearch || '';
  ensureSettingsMeta();
  installSettingsInfoHandlers();
  refreshSettingInfo();
  renderShortcuts();
  renderTrusted();

  const sections = ['general', 'trusted', 'look', 'history', 'shortcuts', 'about'];
  let visibleCount = 0;
  for (const id of sections) {
    const sec = $('settings-' + id);
    if (!sec) continue;
    let sectionHas = false;
    sec.querySelectorAll('.settings-card').forEach((card) => {
      const match = !q || settingCardText(card).replace(/\s+/g, ' ').includes(q);
      card.hidden = searching ? !match : false;
      if (card.classList.contains('settings-group')) openGroup(card, searching && match, searching);
      if (match) { visibleCount++; sectionHas = true; }
    });
    // also include non-card about/help blocks in search
    sec.querySelectorAll('.about-card, details.collapsible').forEach((el) => {
      if (el.classList.contains('settings-card')) return;
      const match = !q || settingCardText(el).replace(/\s+/g, ' ').includes(q);
      el.hidden = searching ? !match : false;
      if (match) { visibleCount++; sectionHas = true; }
    });
    sec.hidden = searching ? !sectionHas : id !== tab;
  }
  if (activeInfoCard) {
    const match = !q || settingCardText(activeInfoCard).replace(/\s+/g, ' ').includes(q);
    if (searching) activeInfoCard.hidden = !match;
  }
  const empty = $('settings-search-empty');
  if (empty) empty.hidden = !(searching && visibleCount === 0);
  showSettingsPage(searching);
}

// The latest versions are part of the page. The many older ones are fetched when they are asked for.
async function loadOlderNews(drop) {
  const list = drop.querySelector('.older-list');
  if (!drop.open || list.children.length) return;
  try {
    const res = await fetch('ux/older-versions.html?v=' + VERSION);
    if (!res.ok) throw new Error(res.status);
    list.innerHTML = await res.text();
  } catch (err) {
    drop.open = false; // opening it again tries again
    toast(t('Something went wrong - try again'));
  }
}

// Searching opens the groups with something in them. Afterwards they are as they were.
function openGroup(card, found, searching) {
  if (searching && card.dataset.was === undefined) card.dataset.was = card.open ? '1' : '';
  if (searching) card.open = found;
  else if (card.classList.contains('is-page') || card.closest('#settings-general')) { card.open = false; delete card.dataset.was; }
  else if (card.dataset.was !== undefined) { card.open = !!card.dataset.was; delete card.dataset.was; }
}

function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(state.settings));
  } catch (err) { /* storage unavailable - keep in memory */ }
}

function loadSettings() {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch (err) { /* ignore */ }
  state.settings = { ...DEFAULT_SETTINGS, ...saved };
  if (state.settings.accent === 'purple') state.settings.accent = 'violet'; // 0.1.x migration
  if (!ACCENTS.some((a) => a.id === state.settings.accent)) state.settings.accent = 'green';
  if (typeof state.settings.glass === 'boolean') { // 0.2.0-early migration
    state.settings.glass = state.settings.glass ? 'soft' : 'off';
  }
  if (!['off', 'soft', 'deep', 'ultra'].includes(state.settings.glass)) state.settings.glass = 'soft';
  if (!I18N_LANGS.some((l) => l.id === state.settings.lang)) state.settings.lang = 'auto';
  delete state.settings.mode; // 0.2.x mode selector removed
  if (!('soundLeave' in saved) && saved.soundJoin === 'two') state.settings.soundJoin = 'meet'; // what it starts with is new since 4.9
  cleanYours(state.settings);
  cleanMyLook(state.settings);
  cleanChoices(state.settings);
  cleanButtons(state.settings);
  if (!Number.isFinite(Number(state.settings.customAccentHue))) state.settings.customAccentHue = 120;
  state.settings.customAccentHue = ((Number(state.settings.customAccentHue) % 360) + 360) % 360;
  if (!Number.isFinite(Number(state.settings.customAccentHue))) state.settings.customAccentHue = 120;
  state.settings.customAccentHue = ((Number(state.settings.customAccentHue) % 360) + 360) % 360;
  if (!['slow', 'normal', 'fast'].includes(state.settings.flowSpeed)) state.settings.flowSpeed = 'normal';
  if (!['dim', 'normal', 'bright'].includes(state.settings.glow)) state.settings.glow = 'normal';
  if (!INTRO_STYLES[state.settings.introStyle]) {
    const d = state.settings.introDetail;
    state.settings.introStyle = d === 'simple' ? 'simple-pop' : d === 'rich' ? 'rich-spin' : 'standard-glow';
  }
  state.settings.introDetail = introStyleDetail(state.settings.introStyle);
  if (!['none','aurora','sunset','ocean','forest','dusk','rose','slate','meadow','peach','night','citrus','berry','custom'].includes(state.settings.wallpaper)) state.settings.wallpaper = 'none';
  try { state.wallpaperData = localStorage.getItem(WALLPAPER_KEY) || ''; } catch (err) { state.wallpaperData = ''; }
  if (state.settings.wallpaper === 'custom' && state.wallpaperData && !Number.isFinite(state.customWallpaperHue)) {
    computeCustomWallpaperHue(state.wallpaperData).then((h) => { if (h != null) { state.customWallpaperHue = h; if (state.settings.accentSource === 'wallpaper') { state.settings.customAccentHue = h; applySettings(); renderSettings(); } } });
  }
  if (state.settings.wallpaper === 'custom' && !state.wallpaperData) state.settings.wallpaper = 'none';
  if (typeof state.settings.bounce !== 'boolean') state.settings.bounce = true;
  if (typeof state.settings.rememberCode !== 'boolean') state.settings.rememberCode = false;
  if (typeof state.settings.rememberRoom !== 'boolean') state.settings.rememberRoom = true;
  if (!['home', 'drop', 'pick'].includes(state.settings.startScreen)) state.settings.startScreen = 'home';
  const sc = { ...DEFAULT_SHORTCUTS, ...(state.settings.shortcuts || {}) };
  for (const a of SHORTCUT_ACTIONS) sc[a.id] = normalizeShortcutKey(sc[a.id]) || DEFAULT_SHORTCUTS[a.id];
  state.settings.shortcuts = sc;
}
