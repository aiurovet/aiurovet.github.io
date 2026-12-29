/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Names and pictures: our own profile, and what the others in the room chose for theirs.

'use strict';

/* PICTURES. { k: 'photo', data } | { k: 'emoji', v } | { k: 'color', hue } */

const FACE_SIDE = 96;
const FACE_MAX = 16000;                     // characters
const FACE_EMOJI = ['😀', '😎', '🥳', '🤩', '😺', '🐶', '🐱', '🦊', '🐻', '🐼', '🐸', '🐵', '🦄', '🐝', '🦋', '🐢', '🌻', '🌈', '⭐', '🔥', '🍕', '🍩', '⚽', '🎮', '🎸', '🎨', '🚀', '💻', '👑', '❤️', '👩', '👨'];
const FACE_HUES = [0, 28, 48, 120, 170, 210, 265, 320];

function cleanFace(a) {
  if (!a || typeof a !== 'object') return null;
  if (a.k === 'photo' && typeof a.data === 'string' && a.data.length <= FACE_MAX && THUMB_FORMAT.test(a.data)) return { k: 'photo', data: a.data };
  if (a.k === 'emoji' && typeof a.v === 'string' && a.v.length <= 16 && /^\p{Extended_Pictographic}/u.test(a.v)) return { k: 'emoji', v: a.v };
  if (a.k === 'color' && Number.isFinite(a.hue)) return { k: 'color', hue: ((Math.round(a.hue) % 360) + 360) % 360 };
  return null;
}

function nameHue(name) {
  let n = 0;
  for (const c of String(name)) n = (n * 31 + c.codePointAt(0)) % 360;
  return n;
}

// Without a picture there is a circle with the first letter.
function faceEl(face, name) {
  const el = document.createElement('span');
  el.className = 'face';
  el.setAttribute('aria-hidden', 'true');
  if (face && face.k === 'photo') {
    const img = document.createElement('img');
    img.src = face.data;
    img.alt = '';
    el.appendChild(img);
  } else {
    // Drawn by the style sheet, so it is not read out or copied together with the name.
    el.dataset.text = face && face.k === 'emoji' ? face.v : ([...String(name || '?').trim()][0] || '?').toUpperCase();
    el.classList.toggle('is-emoji', !!face && face.k === 'emoji');
    el.style.setProperty('--hue', face && face.k === 'color' ? face.hue : nameHue(name));
  }
  return el;
}

async function facePhoto(file) {
  const source = await openPhoto(file);
  if (!source) return null;
  try {
    const side = Math.min(source.width, source.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = FACE_SIDE;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, FACE_SIDE, FACE_SIDE);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, (source.width - side) / 2, (source.height - side) / 2, side, side, 0, 0, FACE_SIDE, FACE_SIDE);
    for (const q of [0.85, 0.7, 0.5]) {
      const face = cleanFace({ k: 'photo', data: canvas.toDataURL('image/jpeg', q) });
      if (face) return face;
    }
    return null;
  } finally {
    if (source.close) source.close();
  }
}

/* Our own profile */

function myDevice() {
  return state.settings.deviceName || guessDeviceName();
}

function myName() {
  return state.settings.profileName || myDevice();
}

function myProfile() {
  return { t: 'profile', name: myName(), device: myDevice(), plat: platformInfo().label, v: VERSION, face: cleanFace(state.settings.face) };
}

function onProfileChanged() {
  saveSettings();
  renderPeople();
  for (const link of nearby.links.values()) if (link.conn.open) link.conn.send(myProfile());
  if (state.live) {
    state.hostName = myName();
    for (const conn of state.conns.values()) if (conn.open && supports(conn, '0.2.81')) conn.send(myProfile());
    broadcastManifest();
  } else if (state.rx.token && state.rx.conn && state.rx.conn.open) {
    state.rx.conn.send(myProfile());
  }
}

/* Theirs */

function cleanProfile(msg) {
  const text = (x) => String(typeof x === 'string' ? x : '').trim().slice(0, 40);
  const device = text(msg.device);
  return { name: text(msg.name) || device || t('A device'), device, plat: text(msg.plat), v: text(msg.v), face: cleanFace(msg.face) };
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
    state.faces.set(HOST_ID, profile.face);
    if (state.rx.pair) rememberProfile(state.rx.pair, profile);
    return;
  }
  if (conn._pair) rememberProfile(conn._pair, profile);
  if (state.activeJoinRequest && state.activeJoinRequest.conn === conn) paintJoinFace(state.activeJoinRequest);
  const member = memberOf(conn);
  if (!member || member.conn !== conn) return; // still waiting to be let in
  state.faces.set(member.id, profile.face);
  const name = freeName(profile.name, profile.device, conn._token);
  if (name !== member.name) {
    member.name = name;
    state.devices.set(conn.peer, name);
    for (const f of state.guestFiles) if (f.ownerId === member.id) f.from = name;
    broadcastManifest();
  }
  shareFaces();
  renderDevices();
}

// Room: everyone gets the pictures of the others, each only once.
function shareFaces() {
  for (const conn of state.conns.values()) {
    if (!conn.open || !supports(conn, '0.2.81')) continue;
    conn._faces = conn._faces || new Map();
    for (const member of state.members.values()) {
      const face = state.faces.get(member.id) || null;
      const text = JSON.stringify(face);
      if (member.id === idOf(conn) || (conn._faces.get(member.id) || 'null') === text) continue;
      conn._faces.set(member.id, text);
      conn.send({ t: 'face', id: member.id, face });
    }
  }
}

function takeFace(msg) {
  if (typeof msg.id !== 'string' || msg.id === HOST_ID) return;
  state.faces.set(msg.id.slice(0, 40), cleanFace(msg.face));
  if (currentScreen() === 'chat') renderChat();
}

/* Who is this? The name we gave them, then the one they chose, then the device name. */

// Only for devices that have proved who they are.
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

function shownFace(id) {
  const pair = pairOfId(id);
  return (pair && pairFace(pair)) || state.faces.get(id) || null;
}

// Fills an element with the picture, the name and a mark for trusted devices.
function showWho(el, id, publicName) {
  const name = shownName(id, publicName);
  const text = document.createElement('span');
  text.textContent = name;
  el.replaceChildren(faceEl(shownFace(id), name), text);
  if (pairOfId(id)) {
    const mark = document.createElement('span');
    mark.className = 'trust-mark';
    mark.innerHTML = icon('check');
    mark.title = t('One of your people');
    mark.setAttribute('role', 'img');
    mark.setAttribute('aria-label', t('One of your people'));
    el.appendChild(mark);
  }
}

function paintJoinFace(req) {
  const pair = req.conn._pair && trustedPairs().find((p) => p.id === req.conn._pair.id);
  const face = (pair && pairFace(pair)) || (req.conn._profile && req.conn._profile.face);
  const box = $('join-request-icon');
  box.classList.toggle('has-face', !!face);
  if (face) box.replaceChildren(faceEl(face, req.info.name));
  else box.innerHTML = icon(req.info.icon);
}

/* Choosing a picture, for ourselves or for someone else */

const faceEdit = { value: null, name: '', save: null };

function editFace(name, value, save) {
  Object.assign(faceEdit, { name, value: cleanFace(value), save });
  const emoji = $('face-emoji');
  if (!emoji.childElementCount) {
    for (const v of FACE_EMOJI) {
      const b = document.createElement('button');
      b.className = 'face-choice';
      b.textContent = v;
      b.onclick = () => pickFace({ k: 'emoji', v });
      emoji.appendChild(b);
    }
    for (const hue of FACE_HUES) {
      const b = document.createElement('button');
      b.className = 'face-choice face-hue';
      b.style.setProperty('--hue', hue);
      b.setAttribute('aria-label', `${t('Color')} ${FACE_HUES.indexOf(hue) + 1}`);
      b.onclick = () => pickFace({ k: 'color', hue });
      $('face-colors').appendChild(b);
    }
  }
  const ov = $('face-overlay');
  ov.hidden = false;
  void ov.offsetWidth;
  ov.classList.add('open');
  pickFace(faceEdit.value);
}

function pickFace(face) {
  faceEdit.value = cleanFace(face);
  $('face-preview').replaceChildren(faceEl(faceEdit.value, faceEdit.name));
  $('btn-face-none').hidden = !faceEdit.value;
}

async function onFaceFile(file) {
  if (!file) return;
  const face = await facePhoto(file).catch(() => null);
  if (face) pickFace(face);
  else toast(t('This browser cannot open that picture'), true);
}

function closeFaceEdit(save) {
  const ov = $('face-overlay');
  ov.classList.remove('open');
  ov.hidden = true;
  if (save && faceEdit.save) faceEdit.save(faceEdit.value);
  faceEdit.save = null;
}
