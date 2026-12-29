/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// "Mum is typing" and "seen" in chats with one person.

'use strict';

/* TYPING AND SEEN */

// It goes both ways: whoever does not show it does not see it either.
const TYPING_TELL_MS = 3000;
const TYPING_SHOW_MS = 7000;
const typing = { from: new Map(), toldAt: 0, told: '', timer: null };
const seenTold = new Map();                 // person -> the last message I have said I saw

function tellsSeen() {
  return state.settings.receipts !== false;
}

function sayTo(personId, msg) {
  for (const link of dmLinks(personId)) if (linkIsNew(link)) link.conn.send(msg);
}

function onTyping() {
  if (!state.dm || !tellsSeen()) return;
  const text = $('chat-input').value.trim();
  if (!text) { stopTyping(); return; }
  if (typing.told === state.dm && Date.now() - typing.toldAt < TYPING_TELL_MS) return;
  typing.told = state.dm;
  typing.toldAt = Date.now();
  sayTo(state.dm, { t: 'dm-typing', on: true });
}

function stopTyping() {
  if (typing.told && tellsSeen()) sayTo(typing.told, { t: 'dm-typing', on: false });
  typing.told = '';
}

function onTheyType(personId, on) {
  if (!tellsSeen()) return;
  if (on) typing.from.set(personId, Date.now()); else typing.from.delete(personId);
  showTyping();
}

function showTyping() {
  clearTimeout(typing.timer);
  const at = state.dm ? typing.from.get(state.dm) || 0 : 0;
  const left = at + TYPING_SHOW_MS - Date.now();
  const on = left > 0 && currentScreen() === 'chat' && chatOnline();
  const person = personOf(state.dm);
  $('chat-typing').textContent = on && person ? t('{name} is typing\u2026', { name: state.dm === ME ? t('My devices') : person.name }) : '';
  if (on) typing.timer = setTimeout(showTyping, left + 50);
}

// Says how far I have read, once for each new message.
function tellSeen(again) {
  const id = state.dm;
  if (!id || document.hidden || currentScreen() !== 'chat' || !tellsSeen()) return;
  const last = dmLog(id).filter((x) => !x.mine && !x.note).pop();
  if (!last || (!again && seenTold.get(id) === last.id) || !dmLinks(id).some(linkIsNew)) return;
  seenTold.set(id, last.id);
  sayTo(id, { t: 'dm-seen', id: last.id });
}

function onTheySaw(personId, id) {
  if (!tellsSeen()) return;
  const list = dmLog(personId);
  const at = list.findIndex((x) => x.mine && x.id === id);
  let news = false;
  for (let i = 0; i <= at; i++) if (list[i].mine && !list[i].seen) { list[i].seen = list[i].sent = news = true; }
  if (!news) return;
  saveDms();
  if (state.dm === personId && currentScreen() === 'chat') renderChat();
}

// After the time of my own message: one tick when it has arrived, two when it was seen.
function seenMark(entry) {
  if (!state.dm || !entry.mine || !entry.sent || entry.note) return null;
  const seen = !!entry.seen && tellsSeen();
  const mark = document.createElement('span');
  mark.className = 'seen-mark' + (seen ? ' is-seen' : '');
  mark.textContent = seen ? ' \u2713\u2713' : ' \u2713';
  mark.title = t(seen ? 'Seen' : 'Delivered');
  mark.setAttribute('role', 'img');
  mark.setAttribute('aria-label', mark.title);
  return mark;
}
