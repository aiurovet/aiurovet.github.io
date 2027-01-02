/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Start-up.

'use strict';

/* WAKE LOCK */

async function requestWakeLock() {
  if (!state.settings.wakeLock || !navigator.wakeLock) return;
  if (state.wakeLock && !state.wakeLock.released) return;
  try {
    state.wakeLock = await navigator.wakeLock.request('screen');
  } catch (err) { /* unsupported or denied */ }
}

function releaseWakeLock() {
  if (state.wakeLock) {
    try { state.wakeLock.release(); } catch (err) { /* ignore */ }
    state.wakeLock = null;
  }
}

/* DRAG AND DROP */

// Files can be dropped anywhere on the Home, Drop files and Chat screens.
function installDropAnywhere() {
  const veil = $('drop-veil');
  const wanted = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  const allowed = () => (state.role !== 'pick' && ['home', 'drop'].includes(currentScreen()))
    || (state.live && ['chat', 'album'].includes(currentScreen()))
    || (guestCanShare() && ['browse', 'chat', 'album'].includes(currentScreen()));
  let depth = 0;
  const hide = () => { depth = 0; veil.hidden = true; };
  document.addEventListener('dragenter', (e) => {
    if (!wanted(e)) return;
    e.preventDefault();
    depth++;
    if (allowed()) veil.hidden = false;
  });
  document.addEventListener('dragleave', (e) => {
    if (wanted(e) && --depth <= 0) hide();
  });
  document.addEventListener('dragover', (e) => { if (wanted(e)) e.preventDefault(); });
  document.addEventListener('drop', (e) => {
    if (!wanted(e)) return;
    e.preventDefault();
    const ok = allowed();
    hide();
    if (!ok) return;
    if (currentScreen() === 'home') Main.onClickDrop();
    onDropItems(e.dataTransfer);
  });
}

/* INIT */

function init() {
  noteNewcomer();
  leavePeopleBehind();
  hydrateStaticIcons();
  addShortcutHints();
  loadSettings();
  applySettings();
  installBold();
  installAbout();
  installPeople();
  followDevice();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) followDevice(); });
  installLooks();
  installTry();
  installMyLook();
  installButtons();
  installGlassSheen();
  installSettingsInfoHandlers();
  document.addEventListener('keydown', onGlobalKeydown);

  // PWA manifest only works over http(s); skip it on file:// to avoid CORS errors
  if (/^https?:$/.test(location.protocol)) {
    const link = document.createElement('link');
    link.rel = 'manifest';
    link.href = 'manifest.json?v=' + VERSION;
    saveLaunch().then(() => document.head.appendChild(link));
  } else if (location.protocol === 'file:') {
    setTimeout(() => toast(t('Opened as a local file - for pairing, serve the app over http or host it online')), 600);
  }

  // Service worker is only used to send real notifications; it does not cache files.
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js?v=' + VERSION, { scope: './' }).catch(() => {});
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.installPrompt = e;
    refreshInstallButton();
  });
  window.addEventListener('appinstalled', () => {
    state.installPrompt = null;
    refreshInstallButton();
    toast(t('DropNet installed'), true);
  });

  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.settings.theme === 'system') applySettings();
  });

  // Drop screen
  const dz = $('dropzone');
  const input = $('file-input');
  dz.addEventListener('click', () => chooseFiles());
  dz.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') chooseFiles(); });
  wireFileInput(input);
  installDropAnywhere();
  const folderInput = $('folder-input');
  folderInput.addEventListener('change', () => {
    const chosen = [...folderInput.files];
    folderInput.value = '';
    Main.onFolderChosen(chosen);
  });
  $('btn-add-folder').hidden = !('webkitdirectory' in folderInput);
  $('btn-camera').hidden = !canUseCamera();
  $('btn-paste').hidden = !canPasteButton();
  applyButtons();
  showShrinkSwitches();
  installPhotoSwipe();
  installPlayer();
  installTools();
  $('btn-scan').hidden = $('btn-scan-trust').hidden = !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  $('btn-show-trust').hidden = !trustAvailable();
  document.addEventListener('paste', onGlobalPaste);
  document.addEventListener('visibilitychange', onReturn);
  window.addEventListener('online', onReturn);
  window.addEventListener('pageshow', onReturn);
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (!e.data) return;
      if (e.data.t === 'dropnet-open') openFromNotification(e.data.screen);
      if (e.data.t === 'dropnet-answer') answerFromNotification(e.data.request, e.data.action);
    });
  }
  $('chat-input').addEventListener('input', renderQuick);
  $('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendChat(); }
  });
  installVoiceButton();
  installBoard();
  installDialogFocus();
  sweepDiskFiles();

  // Join approval overlay
  const joinOv = $('join-request-overlay');
  if (joinOv) {
    joinOv.addEventListener('click', (e) => {
      if (e.target === joinOv || e.target.closest('[data-join-close]')) declineJoinRequest();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.activeJoinRequest) declineJoinRequest();
    });
  }



  // Pick screen
  $('code-input').addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
  });
  $('code-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') Main.onClickJoin();
  });


  // About versions
  // (removed - version info lives in the What's new tab)

  // Version tags
  $('home-version').textContent = 'DropNet v' + VERSION;
  $('about-version').textContent = 'v' + VERSION;
  refreshInstallButton();

  // Deep link ?room=CODE
  const params = new URLSearchParams(location.search);
  const room = params.get('room');
  const start = params.get('go') || state.settings.startScreen; // 'go': see openAt
  if (params.has('go')) history.replaceState(null, '', location.pathname);
  if (params.has('shared')) {
    history.replaceState(null, '', location.pathname);
    Main.onClickDrop();
    takeSharedItems();
  } else if (openAt(params.get('go'))) {
    // opened from the menu of the app icon
  } else if (room) {
    Main.onClickPick();
    $('code-input').value = room.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LEN);
    const code = $('code-input').value;
    showScreen('pick');
    state.role = null;
    returnToRoom(code).then((back) => {
      if (back || state.role) return;
      state.role = 'pick';
      if (code.length === CODE_LEN && state.settings.autoJoin && !state.peer) Main.onClickJoin();
    });
  } else if (start === 'drop') {
    Main.onClickDrop();
    if (!params.has('go')) { // asked for just now, so not back to an earlier room
      state.role = null;
      returnToRoom().then((back) => { if (!back && !state.role) state.role = 'drop'; });
    }
  } else if (start === 'pick') {
    Main.onClickPick();
    state.role = null;
    returnToRoom().then((back) => { if (!back && !state.role) state.role = 'pick'; });
  } else {
    showScreen('home');
    returnToRoom();
  }
  takeTicketLink();
  window.addEventListener('hashchange', takeTicketLink);
  keepLanguage();
  installRest();
  installLearn();
  installShapes();
  installMotion();
  installUpdates();
  installCrop();
  installTrim();
  setInterval(refreshTitle, 1000);
  installDock();
  installSheet();
  installPicking();
  installBatch();
  installSwipe();
  installMouse();
  installRooms();
  installLaunch();
  $('app-bar-title').addEventListener('click', tapIcon);
  if (!params.has('go')) playIntro();
  offerTour();
  startNearby();
  document.addEventListener('visibilitychange', onNearbyReturn);
  window.addEventListener('online', () => { serviceAnswered(); onNearbyReturn(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) onNearbyReturn(); });
}

// On the first visit the page is loaded before there is a cache for it.
function keepLanguage() {
  if (I18N.current === 'en' || !('caches' in window) || location.protocol === 'file:') return;
  caches.open('dropnet-shell-' + VERSION).then(async (c) => { const url = I18N.file(I18N.current); if (!await c.match(url)) await c.add(url); }).catch(() => {});
}

document.addEventListener('DOMContentLoaded', init);
