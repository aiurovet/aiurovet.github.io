/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Photos in the chat, reactions to messages, and replies.

'use strict';

/* CHAT PHOTOS */

const CHAT_PHOTO_SIDE = 1600;
const CHAT_PHOTO_MAX = 2 * 1024 * 1024;
const CHAT_PHOTOS_MAX = 60 * 1024 * 1024;   // older messages in a room lose their photo after this
const CHAT_PHOTOS_AT_ONCE = 10;
const DM_PHOTO_CACHE = 'dropnet-chat-photos'; // chats with people keep theirs on this device
const EXTRAS_SINCE = '0.2.88';

// Can the other side take photos and reactions?
function chatHasExtras() {
  if (state.dm) return dmLinks(state.dm).some(linkHasExtras);
  return state.live || !!state.rx.hostHasExtras;
}

function linkHasExtras(link) {
  return compareVersions(link.version, EXTRAS_SINCE) >= 0;
}

function cleanPhoto(p) {
  if (!p || !/^image\/(jpeg|png|webp)$/.test(p.type)) return null;
  let data = null;
  if (p.data instanceof ArrayBuffer) data = p.data;
  else if (ArrayBuffer.isView(p.data)) data = p.data.buffer.slice(p.data.byteOffset, p.data.byteOffset + p.data.byteLength);
  if (data && (!data.byteLength || data.byteLength > CHAT_PHOTO_MAX)) return null;
  const side = (n) => (Number.isFinite(n) ? Math.max(1, Math.min(10000, Math.round(n))) : 1);
  return { type: p.type, w: side(p.w), h: side(p.h), data };
}

// Without the picture for a list, with it for the one who still needs it.
function wirePhoto(p, full) {
  return { type: p.type, w: p.w, h: p.h, ...(full && p.data ? { data: p.data } : {}) };
}

async function chatPhotoFrom(file) {
  const source = await openPhoto(file);
  if (!source) return null;
  const k = Math.min(1, CHAT_PHOTO_SIDE / Math.max(source.width, source.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * k));
  canvas.height = Math.max(1, Math.round(source.height * k));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // a JPEG has no see-through parts
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if (source.close) source.close();
  return chatPhotoOf(canvas);
}

async function chatPhotoOf(canvas) {
  for (const quality of [0.85, 0.7, 0.5]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= CHAT_PHOTO_MAX) return { type: 'image/jpeg', w: canvas.width, h: canvas.height, data: await blob.arrayBuffer() };
  }
  return null;
}

async function sendChatPhotos(files) {
  const pictures = [...files].filter((f) => typeOf(f).startsWith('image/'));
  if (!pictures.length) { toast(t('Pick an image file')); return; }
  if (pictures.length > CHAT_PHOTOS_AT_ONCE) toast(t('Only the first {n} photos are sent', { n: CHAT_PHOTOS_AT_ONCE }), true);
  const to = state.dm; // the chat may be left while a photo is made smaller
  for (const file of pictures.slice(0, CHAT_PHOTOS_AT_ONCE)) {
    const photo = await chatPhotoFrom(file).catch(() => null);
    if (!photo) { toast(t('Could not load that image')); continue; }
    if (currentScreen() !== 'chat' || state.dm !== to) return;
    if (!chatOnline()) { toast(t('Not connected')); return; }
    postChat('Photo', { photo });
  }
}

function dropPhotoUrl(entry) {
  if (!entry || !entry.photoUrl) return;
  URL.revokeObjectURL(entry.photoUrl);
  entry.photoUrl = '';
}

function trimPhotos() {
  let sum = 0;
  for (let i = state.chat.length - 1; i >= 0; i--) {
    const { photo } = state.chat[i];
    if (!photo || !photo.data) continue;
    sum += photo.data.byteLength;
    if (sum > CHAT_PHOTOS_MAX) { dropPhotoUrl(state.chat[i]); photo.data = null; }
  }
}

function photoBox(entry) {
  const { photo } = entry;
  const btn = document.createElement('button');
  btn.className = 'chat-photo';
  btn.setAttribute('aria-label', t('Photo'));
  btn.style.aspectRatio = `${photo.w} / ${photo.h}`;
  btn.style.setProperty('--ratio', String(photo.w / photo.h));
  if (!photo.data) {
    btn.disabled = true;
    btn.textContent = t(entry.photo.asked ? 'Loading\u2026' : 'No longer available');
    if (state.dm && !photo.looked) loadDmPhoto(entry);
    return btn;
  }
  if (!entry.photoUrl) entry.photoUrl = URL.createObjectURL(new Blob([photo.data], { type: photo.type }));
  const img = document.createElement('img');
  img.src = entry.photoUrl;
  img.alt = '';
  btn.appendChild(img);
  btn.onclick = () => openPreview({ file: new Blob([photo.data], { type: photo.type }), name: photoName(entry) });
  return btn;
}

function photoName(entry) {
  const at = new Date(entry.at);
  const two = (n) => String(n).padStart(2, '0');
  return `DropNet photo ${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())} ${two(at.getHours())}-${two(at.getMinutes())}-${two(at.getSeconds())}.${entry.photo.type.split('/')[1].replace('jpeg', 'jpg')}`;
}

function saveChatPhoto(entry) {
  if (entry.photoUrl) triggerDownload(entry.photoUrl, photoName(entry));
}

/* Photos of chats with people stay on this device, outside the small storage for texts */

const dmPhotoKey = (id) => new URL('chat-photo/' + encodeURIComponent(id), location.href).href;

async function keepDmPhoto(entry) {
  if (!('caches' in window) || !entry.photo || !entry.photo.data) return;
  try { await (await caches.open(DM_PHOTO_CACHE)).put(dmPhotoKey(entry.id), new Response(new Blob([entry.photo.data], { type: entry.photo.type }))); } catch (err) { /* no space: it stays until DropNet is closed */ }
}

async function readDmPhoto(entry) {
  const { photo } = entry;
  photo.looked = true;
  if (photo.data || !('caches' in window)) return !!photo.data;
  try {
    const hit = await (await caches.open(DM_PHOTO_CACHE)).match(dmPhotoKey(entry.id));
    if (hit) photo.data = await hit.arrayBuffer();
  } catch (err) { /* storage blocked */ }
  return !!photo.data;
}

async function loadDmPhoto(entry) {
  if (await readDmPhoto(entry) && state.dm && currentScreen() === 'chat' && chatLog().includes(entry)) renderChat();
}

function forgetDmPhotos(entries) {
  const ids = entries.filter((x) => x && x.photo).map((x) => { dropPhotoUrl(x); return x.id; });
  if (ids.length && 'caches' in window) caches.open(DM_PHOTO_CACHE).then((cache) => Promise.all(ids.map((id) => cache.delete(dmPhotoKey(id))))).catch(() => {});
}

/* REACTIONS. A message has a list of { who, e, me, name }; everyone has one reaction at most. */

const REACTIONS = ['\u{1F44D}', '\u2764\uFE0F', '\u{1F602}', '\u{1F62E}', '\u{1F622}', '\u{1F389}'];
const reacting = { id: '' };                // the message whose choices are open

function cleanReacts(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 100).filter((x) => x && REACTIONS.includes(x.e)).map((x) => ({ who: String(x.who || '').slice(0, 40), e: x.e, me: x.me === true, name: String(x.name || '').slice(0, 60) }));
}

function reactTo(entry, e) {
  reacting.id = '';
  if (!chatOnline()) { toast(t('Not connected')); return; }
  const mine = (entry.reacts || []).find((x) => x.me);
  const next = mine && mine.e === e ? '' : e; // the same again takes it back
  if (state.dm) reactInDm(state.dm, entry, next);
  else if (state.live) hostReact(HOST_ID, entry.id, next);
  else state.rx.conn.send({ t: 'react', id: entry.id, e: next });
  renderChat();
}

// Room: only the one who opened it keeps the count, so nobody can react for someone else.
function hostReact(who, id, e) {
  const entry = state.chat.find((x) => x.id === id);
  if (!entry || (e && !REACTIONS.includes(e))) return;
  const name = who === HOST_ID ? state.hostName : ([...state.members.values()].find((x) => x.id === who) || {}).name || '';
  entry.reacts = (entry.reacts || []).filter((x) => x.who !== who);
  if (e) entry.reacts.push({ who, e, me: who === HOST_ID, name });
  for (const conn of state.conns.values()) sendReacts(conn, entry);
  if (currentScreen() === 'chat' && !state.dm) renderChat();
}

function sendReacts(conn, entry) {
  const member = memberOf(conn);
  if (!conn.open || !member || !supports(conn, EXTRAS_SINCE) || entry.at < member.joinedAt) return;
  const self = idOf(conn);
  conn.send({ t: 'reacts', id: entry.id, list: (entry.reacts || []).map((x) => ({ who: x.who, e: x.e, name: x.name, me: x.who === self })) });
}

function takeReacts(msg) {
  const entry = state.chat.find((x) => x.id === msg.id);
  if (!entry) return;
  entry.reacts = cleanReacts(msg.list);
  if (currentScreen() === 'chat' && !state.dm) renderChat();
}

function setDmReact(entry, who, e) {
  entry.reacts = (entry.reacts || []).filter((x) => x.who !== who);
  if (e) entry.reacts.push({ who, e, me: who === 'me', name: '' });
}

function reactInDm(personId, entry, e) {
  setDmReact(entry, 'me', e);
  entry.reactNews = true; // until they have it
  saveDms();
  sendDmReact(personId, entry);
}

function sendDmReact(personId, entry) {
  const mine = (entry.reacts || []).find((x) => x.me);
  for (const link of dmLinks(personId)) if (linkHasExtras(link)) link.conn.send({ t: 'dm-react', id: entry.id, e: mine ? mine.e : '' });
}

function onDmReact(link, personId, msg) {
  const entry = dmLog(personId).find((x) => x.id === msg.id);
  if (msg.t === 'dm-react-got') { if (entry) { entry.reactNews = false; saveDms(); } return; }
  if (link.conn.open) link.conn.send({ t: 'dm-react-got', id: String(msg.id) });
  if (!entry || (msg.e && !REACTIONS.includes(msg.e))) return;
  setDmReact(entry, 'them', msg.e);
  saveDms();
  if (state.dm === personId && currentScreen() === 'chat') renderChat();
}

// Under a message: what others chose, and the choices themselves when they are open.
function reactRow(entry) {
  const row = document.createElement('div');
  row.className = 'chat-reacts';
  const person = state.dm ? personOf(state.dm) : null;
  for (const e of REACTIONS) {
    const all = (entry.reacts || []).filter((x) => x.e === e);
    if (!all.length) continue;
    const btn = document.createElement('button');
    btn.className = 'react-chip' + (all.some((x) => x.me) ? ' mine' : '');
    btn.textContent = e + (all.length > 1 ? ` ${all.length}` : '');
    const names = all.map((x) => (x.me ? t('You') : person ? person.name : shownName(x.who, x.name))).join(', ');
    btn.title = names;
    btn.setAttribute('aria-label', `${e} ${names}`);
    btn.setAttribute('aria-pressed', String(all.some((x) => x.me)));
    btn.onclick = () => reactTo(entry, e);
    row.appendChild(btn);
  }
  if (reacting.id === entry.id) {
    const pick = document.createElement('div');
    pick.className = 'react-pick';
    pick.setAttribute('role', 'group');
    pick.setAttribute('aria-label', t('React'));
    for (const e of REACTIONS) {
      const btn = document.createElement('button');
      btn.className = 'react-choice';
      btn.textContent = e;
      btn.setAttribute('aria-label', `${t('React')}: ${e}`);
      btn.onclick = () => reactTo(entry, e);
      pick.appendChild(btn);
    }
    row.appendChild(pick);
  }
  return row.childElementCount ? row : null;
}

function chatTool(text, onclick, label) {
  const btn = document.createElement('button');
  btn.className = 'chat-tool';
  btn.textContent = text;
  if (label) btn.setAttribute('aria-label', label);
  btn.onclick = onclick;
  return btn;
}

/* REPLIES */

// With one person it is clear who said it. In a room the name others see goes along, never my own name for them.
function replyTo(entry) {
  const what = entry.photo ? t('Photo') : entry.voice ? t('Voice message') : entry.text;
  const name = entry.mine ? (state.live ? state.hostName : myName()) : entry.name;
  state.chatQuote = (state.dm || !name ? what : `${name}: ${what}`).slice(0, 200);
  renderChatQuote();
  $('chat-input').focus();
}
