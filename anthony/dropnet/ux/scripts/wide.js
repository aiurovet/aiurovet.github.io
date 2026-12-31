/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/


// Big screens: the chat stands beside the files, and Settings shows its list beside the page.

'use strict';

/* BIG SCREENS */

const WIDE = window.matchMedia('(min-width: 900px)');

// A phone held sideways is wide too, but far too low for two columns.
function isWide() {
  return WIDE.matches && Math.min(screen.width, screen.height) >= 560;
}

// On the screen, on its own or beside the files.
function chatSeen() {
  return !$('screen-chat').hidden;
}

function hasSide() {
  return document.body.classList.contains('has-side');
}

function typingInChat() {
  return currentScreen() === 'chat' || (hasSide() && $('screen-chat').contains(document.activeElement));
}

// Which screens have the chat beside them.
function sideWanted(name) {
  return isWide() && state.settings.sideChat !== false && !!name && name === sessionScreen()
    && (state.live || !!state.rx.token || state.chat.length > 0);
}

function refreshSide() {
  const name = currentScreen();
  const body = document.body.classList;
  body.toggle('has-panes', name === 'settings' && isWide());
  const el = $('screen-chat');
  const side = sideWanted(name);
  const was = hasSide();
  $('btn-chat-host').hidden = side;
  if (side === was && (!side || !el.hidden)) { if (side) placeSideDock(); return; }
  body.toggle('has-side', side);
  if (!side) {
    if (name !== 'chat') el.hidden = true;
    document.body.style.removeProperty('--dock-at');
    refreshChatButtons();
    return;
  }
  el.hidden = false;
  state.chatUnread = 0;
  sizeChat();
  renderChat();
  placeSideDock();
  if (!was && motionOn()) el.animate([{ opacity: 0, transform: `translateX(${isRtl() ? -36 : 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE_OUT });
}

// The bar at the bottom belongs to the files, so it stays in the middle of them.
function placeSideDock() {
  const box = $('screen-' + currentScreen()).getBoundingClientRect();
  document.body.style.setProperty('--dock-at', Math.round(box.left + box.width / 2) + 'px');
}

function hideSideChat() {
  state.settings.sideChat = false;
  saveSettings();
  refreshDock();
  $('btn-chat-' + (state.live ? 'host' : 'rx')).focus({ preventScroll: true });
}

// The Chat button brings it back. Says whether there is room for it.
function openSideChat() {
  if (!isWide()) return false;
  state.settings.sideChat = true;
  saveSettings();
  const back = sessionScreen();
  if (!sideWanted(back)) return false;
  if (currentScreen() !== back) Main.onClickBack(); else refreshDock();
  return hasSide();
}

// The window got wider or narrower: what was being written stays in view.
let wideWas = false;

function onWideChange() {
  const now = isWide();
  if (now === wideWas) { if (hasSide()) placeSideDock(); return; }
  wideWas = now;
  const name = currentScreen();
  if (name === 'settings') { refreshDock(); renderSettings(); return; }
  const typing = $('screen-chat').contains(document.activeElement);
  if (now && name === 'chat') {
    if (state.settings.sideChat !== false) Main.onClickBack();
  } else if (!now && hasSide() && typing) {
    document.body.classList.remove('has-side');
    showScreen('chat');
    renderChat();
  } else refreshDock();
  if (typing && chatSeen()) $('chat-input').focus({ preventScroll: true });
}

function installWide() {
  wideWas = isWide();
  addEventListener('resize', onWideChange);
}
