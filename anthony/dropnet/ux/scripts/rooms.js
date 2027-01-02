/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The open room in one slim line, the chat as high as the screen, and open rooms of trusted devices.

'use strict';

/* THE ROOM IN ONE LINE */

// As soon as someone is in the room the files matter more than the code. null: not chosen by hand yet.
function refreshRoomBar() {
  const joined = state.live && state.devices.size > 0;
  if (!joined) state.panelOpen = null;
  const slim = joined && !state.panelOpen;
  const panel = $('live-panel');
  const was = panel.classList.contains('is-slim');
  $('room-bar').hidden = !joined;
  panel.classList.toggle('is-slim', slim);
  $('room-bar').setAttribute('aria-expanded', String(joined && !slim));
  const code = !state.share || state.codeShown;
  $('room-bar-text').textContent = code && state.code ? state.code : t('On the network');
  $('room-bar-text').classList.toggle('is-code', !!(code && state.code));
  // Camera, Paste and the rest go below the files, but never while something is typed there
  const tools = $('add-tools');
  if (!tools.contains(document.activeElement)) {
    const after = slim ? $('drop-empty') : $('folder-input');
    if (after.nextElementSibling !== tools) after.after(tools);
  }
  if (was !== slim && motionOn() && panel.offsetParent) panel.animate([{ opacity: 0.5, transform: 'scale(0.985)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE_OUT });
}

function toggleRoomBar() {
  state.panelOpen = $('live-panel').classList.contains('is-slim');
  refreshRoomBar();
}

/* THE CHAT */

// What is left of the screen below the bar, also when the keyboard is open.
function sizeChat() {
  const el = $('screen-chat');
  if (el.hidden) return;
  const list = $('chat-list');
  const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60; // before it gets lower
  const seen = window.visualViewport ? visualViewport.height : innerHeight;
  const bar = document.querySelector('.app-bar').offsetHeight;
  el.style.setProperty('--chat-high', Math.max(260, Math.round(seen - bar - (hasSide() ? 32 : 42))) + 'px');
  if (atEnd) list.scrollTop = list.scrollHeight;
}

/* OPEN ROOMS OF TRUSTED DEVICES */

const ROOMS_SINCE = '1.6';
const ROOMS_EVERY_MS = 4000;
const openRooms = new Map();                // pair id -> { code, at }

function askRooms() {
  if (!['pick', 'home'].includes(currentScreen()) || document.hidden) return;
  for (const [id, room] of openRooms) if (Date.now() - room.at > ROOMS_EVERY_MS * 3 || !linksOf(id).length) openRooms.delete(id);
  for (const link of nearby.links.values()) {
    if (link.conn.open && link.version && compareVersions(link.version, ROOMS_SINCE) >= 0) link.conn.send({ t: 'rooms?' });
  }
  renderRooms();
  renderHomeRoom();
}

// Told only to a device that may come in without asking, and not when the room is meant for someone else.
function onRoomsAsked(link) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  const tell = pair && pair.admit && state.live && !state.locked && (!state.share || state.share.pairs.includes(pair.id));
  if (link.conn.open) link.conn.send({ t: 'room', code: tell ? state.code : '' });
}

function onRoomTold(link, code) {
  if (/^[A-Z0-9]{5}$/.test(code)) openRooms.set(link.pair.id, { code, at: Date.now() }); else openRooms.delete(link.pair.id);
  if (currentScreen() === 'pick') renderRooms();
  if (currentScreen() === 'home') renderHomeRoom();
}

function renderRooms() {
  const wanted = nearbyWanted() && trustedPairs().some((p) => p.admit);
  $('pick-rooms').hidden = !wanted;
  if (!wanted) return;
  const list = $('pick-room-list');
  const rooms = sortedPairs().filter((p) => p.admit && openRooms.has(p.id));
  const look = JSON.stringify([rooms.map((p) => [p.id, pairName(p), openRooms.get(p.id).code]), I18N.current]);
  $('pick-rooms-empty').hidden = rooms.length > 0;
  if (list.dataset.look === look) return; // or the finger would lose its button
  list.dataset.look = look;
  list.replaceChildren(...rooms.map((pair) => {
    const btn = document.createElement('button');
    btn.className = 'pick-room';
    const name = document.createElement('b');
    name.textContent = pairName(pair);
    const go = document.createElement('span');
    go.className = 'pick-room-go';
    go.textContent = t('Join');
    btn.append(pairPicture(pair), name, go);
    btn.onclick = () => joinOpenRoom(pair.id);
    return btn;
  }));
}

function joinOpenRoom(id) {
  const room = openRooms.get(id);
  if (!room || $('btn-join').disabled) return;
  $('code-input').value = room.code;
  Main.onClickJoin();
}

function installRooms() {
  setInterval(askRooms, ROOMS_EVERY_MS);
  installWide();
  addEventListener('resize', sizeChat);
  if (window.visualViewport) visualViewport.addEventListener('resize', sizeChat);
}
