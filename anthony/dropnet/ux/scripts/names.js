/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// What this device says about itself, and what the others are called.

'use strict';

/* NAMES */

function myDevice() {
  return state.settings.deviceName || guessDeviceName();
}

// Versions from 0.2.81 to 0.2.90 expect a name and a picture as well.
function myProfile() {
  return { t: 'profile', name: myDevice(), device: myDevice(), plat: platformInfo().label, v: VERSION, face: null, look: myLook() };
}

function onNameChanged() {
  saveSettings();
  if (state.live) state.hostName = myDevice();
  tellProfile();
}

// Name, device and look, to everyone who is connected
function tellProfile() {
  for (const link of nearby.links.values()) if (link.conn.open) link.conn.send(myProfile());
  if (state.live) {
    for (const conn of state.conns.values()) if (conn.open && supports(conn, '0.2.81')) conn.send(myProfile());
    broadcastManifest();
  } else if (state.rx.token && state.rx.conn && state.rx.conn.open) {
    state.rx.conn.send(myProfile());
  }
}

function cleanProfile(msg) {
  const text = (x) => String(typeof x === 'string' ? x : '').trim().slice(0, 40);
  const device = text(msg.device);
  return { name: text(msg.name) || device || t('A device'), device, plat: text(msg.plat), v: text(msg.v), look: cleanWho(msg.look) };
}

// Room: two devices with the same name can still be told apart.
function freeName(name, device, token) {
  for (const [other, member] of state.members) if (other !== token && member.name === name && device && device !== name) return `${name} (${device})`.slice(0, 60);
  return name;
}

function takeProfile(conn, msg) {
  const profile = cleanProfile(msg);
  conn._profile = profile;
  if (conn === state.rx.conn) {
    state.rx.hostLook = profile.look;
    if (state.rx.pair) rememberProfile(state.rx.pair, profile);
    return;
  }
  if (conn._pair) rememberProfile(conn._pair, profile);
  const member = memberOf(conn);
  if (!member || member.conn !== conn) return; // still waiting to be let in
  const name = freeName(profile.name, profile.device, conn._token);
  const look = JSON.stringify(profile.look) !== JSON.stringify(member.look || null);
  member.look = profile.look;
  if (look && name === member.name) broadcastManifest();
  if (name !== member.name) {
    member.name = name;
    state.devices.set(conn.peer, name);
    for (const f of state.guestFiles) if (f.ownerId === member.id) f.from = name;
    broadcastManifest();
  }
  renderDevices();
}

/* Who is this? The name given here comes first, but only for devices that have proved who they are. */

function pairOfId(id) {
  let pair = null;
  if (state.live) {
    const member = [...state.members.values()].find((x) => x.id === id);
    pair = member && ((member.conn && member.conn._pair) || (member.pairId && { id: member.pairId }));
  } else if (id === HOST_ID) pair = state.rx.pair;
  return pair ? trustedPairs().find((p) => p.id === pair.id) || null : null;
}

function shownName(id, publicName) {
  const pair = pairOfId(id);
  return pair ? pairName(pair) : publicName;
}

// Fills an element with the name, and a mark for trusted ones.
function showWho(el, id, publicName) {
  const pair = pairOfId(id);
  const text = document.createElement('span');
  text.textContent = shownName(id, publicName);
  el.replaceChildren(text);
  if (!pair) return;
  const mark = document.createElement('span');
  mark.className = 'trust-mark';
  mark.innerHTML = icon('check');
  mark.title = t(isPerson(pair) ? 'Trusted person' : 'Trusted device');
  mark.setAttribute('role', 'img');
  mark.setAttribute('aria-label', mark.title);
  el.appendChild(mark);
}
