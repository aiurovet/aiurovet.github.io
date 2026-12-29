/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Chat with one person. Messages go straight between the two devices, without a room.

'use strict';

/* CHAT WITH ONE PERSON */

// Kept on this device only. Voice messages are forgotten when DropNet is closed.
const DM_KEY = 'dropnet-chats';
const DM_MAX = 200;
const DM_VOICES = 30;
const dm = { logs: null, unread: new Map() };

function dmLogs() {
  if (dm.logs) return dm.logs;
  dm.logs = new Map();
  try {
    for (const [id, list] of Object.entries(JSON.parse(localStorage.getItem(DM_KEY) || '{}'))) {
      dm.logs.set(id, (Array.isArray(list) ? list : []).map((x) => ({ ...cleanChat(x), mine: !!(x && x.mine), sent: !!(x && x.sent), reacts: cleanReacts(x && x.reacts), reactNews: !!(x && x.reactNews), seen: !!(x && x.seen), note: !!(x && x.note) })).filter((x) => x.id));
    }
  } catch (err) { /* start with an empty one */ }
  return dm.logs;
}

function dmLog(personId) {
  if (!dmLogs().has(personId)) dmLogs().set(personId, []);
  return dmLogs().get(personId);
}

function saveDms() {
  const out = {};
  for (const [id, list] of dmLogs()) {
    if (list.length) out[id] = list.map((x) => ({ id: x.id, text: x.text, at: x.at, mine: x.mine, sent: x.sent, ...(x.quote ? { quote: x.quote } : {}), ...(x.reacts && x.reacts.length ? { reacts: x.reacts } : {}), ...(x.reactNews ? { reactNews: true } : {}), ...(x.seen ? { seen: true } : {}), ...(x.note ? { note: true } : {}), ...(x.photo ? { photo: wirePhoto(x.photo) } : {}), ...(x.voice ? { voice: { type: x.voice.type, secs: x.voice.secs } } : {}) }));
  }
  try { localStorage.setItem(DM_KEY, JSON.stringify(out)); } catch (err) { /* storage full or blocked */ }
}

function pushDm(personId, entry) {
  const list = dmLog(personId);
  list.push(entry);
  keepDmPhoto(entry);
  if (list.length > DM_MAX) {
    const old = list.shift();
    stopVoicePlayer(old);
    forgetDmPhotos([old]);
  }
  const voices = list.filter((x) => x.voice && x.voice.data);
  for (const x of voices.slice(0, -DM_VOICES)) { stopVoicePlayer(x); x.voice.data = null; }
  saveDms();
}

// The windows we can write to: one for each of that person's devices.
function dmLinks(personId) {
  return pairsOf(personId).filter((p) => p.admit).map((p) => bestLink(p.id)).filter((x) => x && x.version && compareVersions(x.version, '0.2.83') >= 0);
}

function openDm(personId) {
  const person = personOf(personId);
  if (!person) return;
  closePerson();
  state.dm = personId;
  checkVoiceChat();
  if (typing.told !== personId) stopTyping();
  state.chatQuote = '';
  dm.unread.delete(personId);
  closeNote('dm-' + personId);
  showScreen('chat');
  const name = document.createElement('span');
  name.textContent = personId === ME ? t('My devices') : person.name;
  $('app-bar-title').replaceChildren(name);
  renderChat();
  $('chat-input').focus();
}

function dmStatus(personId) {
  if (dmLinks(personId).length) return '';
  const { name } = personOf(personId) || { name: '' };
  const status = personStatus(personId);
  if (status === 'online') return t('{name} needs a newer version of DropNet to chat', { name });
  if (status === 'blocked') return t('Can\u2019t connect to {name}', { name });
  return t('{name} is offline. They need to have DropNet open', { name });
}

function postDm(text, more) {
  const entry = { ...more, id: secureToken(), text, quote: state.chatQuote, at: Date.now(), mine: true, sent: false, name: myName(), who: '' };
  state.chatQuote = '';
  stopTyping();
  pushDm(state.dm, entry);
  sendDm(state.dm, entry);
  renderChat();
}

function sendDm(personId, entry) {
  const { voice: v } = entry;
  if (v && !v.data) return;
  if (entry.photo && !entry.photo.data) { // written before DropNet was closed
    if (!entry.photo.looked) readDmPhoto(entry).then((found) => { if (found) sendDm(personId, entry); });
    return;
  }
  const { photo } = entry;
  for (const link of dmLinks(personId)) link.conn.send({ t: 'dm', msg: { id: entry.id, text: photo && !linkHasExtras(link) ? 'Photo. Update DropNet to see it.' : entry.text, at: entry.at, ...(entry.quote ? { quote: entry.quote } : {}), ...(photo && linkHasExtras(link) ? { photo: wirePhoto(photo, true) } : {}), ...(v ? { voice: { type: v.type, secs: v.secs, data: v.data } } : {}) } });
}

// After a break, whatever did not arrive goes out again. The other side skips what it has.
function flushDms(personId) {
  if (!personId) return;
  for (const x of dmLog(personId)) {
    if (x.mine && !x.sent) sendDm(personId, x);
    if (x.reactNews) sendDmReact(personId, x);
  }
}

function onDm(link, msg) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || !pair.admit || !personOf(pair.person)) return;
  if (msg.t === 'dm-react' || msg.t === 'dm-react-got') { onDmReact(link, pair.person, msg); return; }
  if (msg.t === 'dm-typing') { onTheyType(pair.person, msg.on === true); return; }
  if (msg.t === 'dm-seen') { onTheySaw(pair.person, String(msg.id)); return; }
  if (msg.t === 'dm-draw' || msg.t === 'dm-board') { onDmDraw(link, pair.person, msg); return; }
  const list = dmLog(pair.person);
  if (msg.t === 'dm-got') {
    const mine = list.find((x) => x.mine && x.id === msg.id);
    if (!mine || mine.sent) return;
    mine.sent = true;
    saveDms();
    if (state.dm === pair.person && currentScreen() === 'chat') renderChat();
    return;
  }
  const entry = cleanChat(msg.msg);
  if (!entry) return;
  if (link.conn.open) link.conn.send({ t: 'dm-got', id: entry.id });
  if (list.some((x) => x.id === entry.id)) return;
  typing.from.delete(pair.person);
  const person = personOf(pair.person);
  entry.at = Math.min(entry.at, Date.now());
  pushDm(pair.person, { ...entry, mine: false, sent: true });
  const open = state.dm === pair.person && currentScreen() === 'chat';
  const text = entry.voice ? t('Voice message') : entry.photo ? t('Photo') : entry.text;
  if (!open) {
    dm.unread.set(pair.person, (dm.unread.get(pair.person) || 0) + 1);
    toast(`${person.name}: ${text.slice(0, 80)}`);
  }
  if (!open || document.hidden) {
    haptic([12]);
    notifyHidden('chat', person.name, text.slice(0, 160), 'dm-' + pair.person, 'dm:' + pair.person);
  }
  if (open) renderChat();
  renderPeople();
}

async function clearDm() {
  const id = state.dm;
  const answer = await askCard({ title: t('Delete this chat?'), text: t('It is deleted on this device only.'), yes: t('Delete'), no: t('Cancel'), danger: true });
  if (answer !== 'yes' || !id) return;
  forgetDms(id);
  if (state.dm === id) renderChat();
}

function forgetDms(personId) {
  dmLog(personId).forEach(stopVoicePlayer);
  forgetDmPhotos(dmLog(personId));
  dmLogs().delete(personId);
  dmBoards.delete(personId);
  dm.unread.delete(personId);
  saveDms();
}
