/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Moving between screens, keyboard shortcuts and the opening animation.

'use strict';

/* SCREENS */

const SCREEN_TITLES = {
  home: null, drop: null, pick: 'Pick up files', browse: 'Pick up files', chat: 'Chat',
  settings: 'Settings', learn: 'Learn', album: 'Album', board: 'Drawing board',
};

function currentScreen() {
  for (const el of document.querySelectorAll('.screen')) {
    if (!el.hidden) return el.id.replace('screen-', '');
  }
  return 'home';
}

function getShortcuts() {
  return { ...DEFAULT_SHORTCUTS, ...(state.settings.shortcuts || {}) };
}

function normalizeShortcutKey(value) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (!v || v.length > 12) return null;
  const low = v.toLowerCase();
  if (['ctrl+enter', 'cmd+enter', 'escape', 'space'].includes(low)) return low === 'ctrl+enter' ? 'Ctrl+Enter' : low === 'cmd+enter' ? 'Cmd+Enter' : low === 'escape' ? 'Escape' : 'Space';
  if (/^f\d{1,2}$/.test(low)) return 'F' + low.slice(1);
  if (v.length === 1 && v !== ' ') return v.toUpperCase();
  return null;
}

function shortcutFromEvent(e) {
  if (['Shift', 'Control', 'Alt', 'Meta', 'Dead', 'Process'].includes(e.key)) return null;
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.altKey) return e.metaKey ? 'Cmd+Enter' : 'Ctrl+Enter';
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  return normalizeShortcutKey(e.key === ' ' ? 'Space' : e.key);
}

function shortcutMatches(e, value) {
  const key = normalizeShortcutKey(value);
  if (!key) return false;
  const low = key.toLowerCase();
  if (low === 'ctrl+enter') return (e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.altKey;
  if (low === 'cmd+enter') return e.metaKey && e.key === 'Enter' && !e.altKey;
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  if (low === 'escape') return e.key === 'Escape';
  if (low === 'space') return e.key === ' ';
  return e.key.toLowerCase() === low;
}

function formatShortcut(value) {
  const key = normalizeShortcutKey(value) || '';
  if (key === 'Space') return 'Space';
  if (key === 'Escape') return 'Esc';
  return key;
}

function addShortcutHints() {
  const hints = [
    { sel: '#screen-home .action-card[onclick*="Drop"] .action-card-title', id: 'drop' },
    { sel: '#screen-home .action-card[onclick*="Pick"] .action-card-title', id: 'pick' },
    { sel: '#nav-settings .word', id: 'settings' },
    { sel: '#btn-go-live', id: 'share' },
    { sel: '#settings-look [onclick*="Shortcuts"]', id: 'shortcuts', pos: 'after' },
  ];
  for (const h of hints) {
    const el = document.querySelector(h.sel);
    if (!el || el.querySelector('.kbd-hint') || el.nextElementSibling?.classList?.contains('kbd-hint')) continue;
    const k = document.createElement('span');
    k.className = 'kbd-hint';
    k.dataset.hint = h.id;
    k.textContent = formatShortcut(getShortcuts()[h.id]);
    k.setAttribute('aria-hidden', 'true');
    if (h.pos === 'after') el.insertAdjacentElement('afterend', k);
    else el.appendChild(k);
  }
  refreshShortcutHints();
}

function refreshShortcutHints() {
  const sc = getShortcuts();
  document.querySelectorAll('.kbd-hint[data-hint]').forEach((el) => {
    el.textContent = formatShortcut(sc[el.dataset.hint]);
  });
}

function renderShortcuts() {
  const list = $('shortcut-list');
  if (!list) return;
  const sc = getShortcuts();
  list.innerHTML = '';
  for (const action of SHORTCUT_ACTIONS) {
    const row = document.createElement('div');
    row.className = 'shortcut-row';
    const name = document.createElement('span');
    name.textContent = t(action.label);
    const keys = document.createElement('span');
    keys.className = 'shortcut-keys';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shortcut-key shortcut-edit' + (list.dataset.listening === action.id ? ' listening' : '');
    btn.dataset.action = action.id;
    btn.onclick = () => Main.onClickEditShortcut(action.id);
    btn.textContent = list.dataset.listening === action.id ? t('Press a key…') : formatShortcut(sc[action.id]);
    btn.setAttribute('aria-label', t('Press a key') + ' — ' + t(action.label));
    keys.appendChild(btn);
    row.append(name, keys);
    list.appendChild(row);
  }
}

let shortcutCaptureHandler = null;

function stopShortcutCapture() {
  if (shortcutCaptureHandler) {
    document.removeEventListener('keydown', shortcutCaptureHandler, true);
    shortcutCaptureHandler = null;
  }
  const list = $('shortcut-list');
  if (list) delete list.dataset.listening;
  renderShortcuts();
}

function applyShortcut(actionId, key) {
  const normalized = normalizeShortcutKey(key);
  if (!normalized) return;
  const sc = getShortcuts();
  const conflict = SHORTCUT_ACTIONS.find((a) => a.id !== actionId && sc[a.id].toLowerCase() === normalized.toLowerCase());
  if (conflict) sc[conflict.id] = sc[actionId]; // swap so neither action is left blank
  sc[actionId] = normalized;
  state.settings.shortcuts = sc;
  saveSettings();
  renderSettings();
  refreshShortcutHints();
  toast(conflict ? t('Shortcut swapped with') + ' ' + t(conflict.label) : t('Shortcut saved') + ': ' + formatShortcut(normalized), true);
}

function startShortcutCapture(actionId) {
  stopShortcutCapture();
  if (!SHORTCUT_ACTIONS.some((a) => a.id === actionId)) return;
  const list = $('shortcut-list');
  if (list) list.dataset.listening = actionId;
  renderShortcuts();
  shortcutCaptureHandler = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stopShortcutCapture();
      return;
    }
    if (e.key === 'Backspace' || e.key === 'Delete') {
      e.preventDefault();
      e.stopImmediatePropagation();
      stopShortcutCapture();
      applyShortcut(actionId, DEFAULT_SHORTCUTS[actionId]);
      return;
    }
    const key = shortcutFromEvent(e);
    if (!key) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    stopShortcutCapture();
    applyShortcut(actionId, key);
  };
  document.addEventListener('keydown', shortcutCaptureHandler, true);
}

function editableTarget(target) {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'INPUT' && ['checkbox', 'radio'].includes(target.type)) return false; // nothing to type there
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function onGlobalKeydown(e) {
  if (e.defaultPrevented) return;
  if (onToolKey(e)) return;
  if (e.key === 'Escape' && $('quick-overlay').contains(e.target)) { closeQuick(); e.preventDefault(); return; }
  if (!$('details-overlay').hidden) { if (e.key === 'Escape') { closeDetails(); e.preventDefault(); } return; }
  if (e.key === 'Escape' && $('file-sheet').contains(e.target)) { closeSheet(); e.preventDefault(); return; }
  if (editableTarget(e.target)) return;
  const ov = $('setting-info-overlay');
  if (ov && ov.classList.contains('open')) return;
  if (state.activeJoinRequest) return;
  if (onPlayerKey(e)) return;
  if (!$('preview-overlay').hidden && !player.mini) {
    if (e.key === 'Escape') { closePreview(); e.preventDefault(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (stepPhoto(e.key === 'ArrowLeft' ? -1 : 1)) e.preventDefault(); }
    return;
  }
  if (!$('tour-overlay').hidden) { onTourKey(e); return; }
  for (const [id, close] of [['qr-overlay', closeBigQr], ['ask-overlay', () => answerCard('no')], ['join-overlay', closeJoin], ['device-overlay', closeDevice], ['pairing-overlay', closePairing], ['blocked-overlay', () => closeCard('blocked-overlay')],
    ['check-overlay', closeCheck], ['wifi-overlay', closeWifi], ['stats-overlay', closeStatsPicture], ['crop-overlay', closeCrop], ['trim-overlay', closeTrim], ['backup-overlay', closeBackup], ['file-sheet', closeSheet], ['queue-sheet', closeQueueSheet], ['quick-overlay', closeQuick]]) {
    if (!$(id).hidden) { if (e.key === 'Escape') { close(); e.preventDefault(); } return; }
  }
  if (!$('speed-overlay').hidden) { if (e.key === 'Escape') { closeSpeedTest(); e.preventDefault(); } return; }
  if (!$('camera-overlay').hidden) { if (e.key === 'Escape') { closeCamera(); e.preventDefault(); } return; }
  if (!$('scan-overlay').hidden) { if (e.key === 'Escape') { stopScan(); e.preventDefault(); } return; }
  const screen = currentScreen();
  const sc = getShortcuts();
  if (onFileKeys(e, screen)) { e.preventDefault(); return; }

  if (shortcutMatches(e, sc.share)) {
    if (screen === 'drop' && !state.live) { Main.onClickGoLive(); e.preventDefault(); }
    return;
  }
  if (shortcutMatches(e, sc.back)) {
    if (screen === 'settings' && (isWide() ? SETTINGS_UP[state.settingsTab] : state.settingsTab !== 'menu')) { settingsUp(); e.preventDefault(); }
    else if (screen !== 'home') { Main.onClickBack(); e.preventDefault(); }
    return;
  }
  if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'z' && ['drop', 'browse', 'board'].includes(screen)) {
    if (screen === 'board') { e.preventDefault(); undoLine(); } else if (undoLast()) e.preventDefault();
    return;
  }
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (shortcutMatches(e, sc.settings) && screen !== 'settings') { Main.onClickSettings(); e.preventDefault(); return; }
  if (shortcutMatches(e, sc.drop) && screen === 'home') { Main.onClickDrop(); e.preventDefault(); return; }
  if (shortcutMatches(e, sc.pick) && screen === 'home') { Main.onClickPick(); e.preventDefault(); return; }
  if (shortcutMatches(e, sc.shortcuts)) { Main.onClickSettings(); Main.onClickShortcuts(); e.preventDefault(); }
}

function showScreen(name) {
  closeFileMenu();
  clearMarks();
  closeSheet();
  hidePickHelp();
  forgetUndo();
  if (name !== 'home') iconBack();
  closeSettingInfo();
  if (scan.stream || !$('scan-overlay').hidden) stopScan();
  if (name !== 'settings') stopShortcutCapture();
  const prev = state.firstShow ? null : currentScreen();
  for (const el of document.querySelectorAll('.screen')) {
    if (el.id === 'screen-chat' && hasSide() && sideWanted(name)) continue; // it stays where it is
    el.hidden = el.id !== 'screen-' + name;
  }
  const title = SCREEN_TITLES[name] ? t(SCREEN_TITLES[name]) : null;
  $('app-bar-title').innerHTML = title
    ? `<span>${title}</span>`
    : `<img class="app-bar-logo" src="ux/images/dropnet.svg?v=${VERSION}" alt=""><span>DropNet</span>`;
  if (name === 'home') endShare();
  $('btn-close').hidden = name === 'home';
  $('btn-settings').hidden = ['home', 'learn', 'settings'].includes(name); // there it is in the bar
  if (prev && prev !== name) {
    calmGlow();
    if (name === 'home' && state.settings.intro) playMorph(); else slideScreen(name, prev);
  }
  if (prev && prev !== name) focusTitle();
  state.firstShow = false;
  if (name === 'home') { refreshLastRoom(); renderPiece(); renderHomePeople(); }
  refreshDock();
  window.scrollTo(0, 0);
  followTitle();
  followAbout();
  followTiny();
  if (name === 'chat') sizeChat();
  if (name === 'pick' || name === 'home') askRooms();
}

/* INTRO & MORPH */

function playIntro() {
  if (!state.settings.intro) return;
  const el = $('intro');
  if (!el) return;
  const style = state.settings.introStyle || 'standard-glow';
  const detail = introStyleDetail(style);
  document.documentElement.dataset.introDetail = detail;
  document.documentElement.dataset.introStyle = style;
  el.hidden = false;
  el.classList.remove('fade');
  void el.offsetWidth; // restart animations
  const total = detail === 'rich' ? 2900 : detail === 'simple' ? 1500 : 2100;
  clearTimeout(state.introTimer);
  state.introTimer = setTimeout(() => {
    el.classList.add('fade');
    state.introTimer = setTimeout(() => {
      el.hidden = true;
      el.classList.remove('fade');
      delete document.documentElement.dataset.introDetail;
      delete document.documentElement.dataset.introStyle;
    }, 540);
  }, total);
}

function playMorph() {
  if (!state.settings.intro) return;
  const html = document.documentElement;
  const style = state.settings.introStyle || 'standard-glow';
  const detail = introStyleDetail(style);
  html.dataset.introDetail = detail;
  html.dataset.introStyle = style;
  html.dataset.morph = 'play';
  clearTimeout(state.morphTimer);
  const duration = detail === 'rich' ? 950 : detail === 'simple' ? 380 : 650;
  state.morphTimer = setTimeout(() => {
    delete html.dataset.morph;
    delete html.dataset.introDetail;
    delete html.dataset.introStyle;
  }, duration);
}
