/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Group chat.

'use strict';

/* CHAT - everyone in the room, relayed by the sender, never stored */

// The messages on the screen: of the room, or of one person (see dm.js).
function chatLog() {
  return state.dm ? dmLog(state.dm) : state.chat;
}

function chatOnline() {
  if (state.dm) return !dmStatus(state.dm);
  if (state.live) return true;
  return !!(state.rx.token && state.rx.conn && state.rx.conn.open && !state.rx.reconnecting && !state.rx.asking);
}

function wireChat(x, sound = true) {
  const { voice: v, photo } = x;
  return { id: x.id, name: x.name, text: x.text, quote: x.quote, at: x.at, who: x.who || '', ...(v ? { voice: { type: v.type, secs: v.secs, ...(sound && v.data ? { data: v.data } : {}) } } : {}), ...(photo ? { photo: wirePhoto(photo, sound) } : {}) };
}

// Older versions show only this text.
function chatFor(conn, x, sound = true) {
  if (x.photo && !supports(conn, EXTRAS_SINCE)) return { ...wireChat({ ...x, photo: null }), text: 'Photo. Update DropNet to see it.' };
  return x.voice && !supports(conn, '0.2.78') ? { ...wireChat({ ...x, voice: null }), text: 'Voice message. Update DropNet to hear it.' } : wireChat(x, sound);
}

function cleanChat(x) {
  if (!x || typeof x.text !== 'string' || typeof x.id !== 'string') return null;
  const text = x.text.trim().slice(0, MAX_CHAT_LEN);
  if (!text) return null;
  return {
    id: x.id.slice(0, 64), text,
    name: String(x.name || '').slice(0, 60),
    who: typeof x.who === 'string' ? x.who.slice(0, 40) : '',
    quote: typeof x.quote === 'string' ? x.quote.slice(0, 200) : '',
    at: Number.isFinite(x.at) ? x.at : Date.now(),
    voice: cleanVoice(x.voice),
    photo: cleanPhoto(x.photo),
  };
}

function pushChat(entry) {
  state.chat.push(entry);
  if (state.chat.length > MAX_CHAT_LOG) {
    const old = state.chat.shift();
    stopVoicePlayer(old);
    dropPhotoUrl(old);
  }
  trimVoices();
  trimPhotos();
}

function sendChat() {
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text) return;
  if (text.length > MAX_CHAT_LEN) { toast(t('That text is too long')); return; }
  if (!chatOnline()) { toast(t('Not connected')); return; }
  input.value = '';
  postChat(text);
  input.focus();
}

function postChat(text, more = {}) {
  if (state.dm) { postDm(text, more); return; }
  const entry = {
    ...more, id: secureToken(), text, quote: state.chatQuote, at: Date.now(), mine: true, sent: state.live,
    name: state.live ? state.hostName : myName(), who: state.live ? HOST_ID : '',
  };
  pushChat(entry);
  if (state.live) relayChat(entry);
  else state.rx.conn.send({ t: 'chat', msg: wireChat(entry) });
  state.chatQuote = '';
  renderChat();
}

function relayChat(entry, from) {
  for (const conn of state.conns.values()) {
    if (!conn.open || !supports(conn, '0.2.61')) continue;
    conn.send({ t: 'chat', msg: conn === from ? wireChat(entry, false) : chatFor(conn, entry) }); // its author has the sound
  }
}

// The name and time come from the sender's own list, so a device cannot pose as another.
function hostChat(conn, raw) {
  const msg = cleanChat(raw);
  if (!msg) return;
  const known = state.chat.find((x) => x.id === msg.id);
  if (known) { conn.send({ t: 'chat', msg: wireChat(known, false) }); return; }
  msg.name = state.devices.get(conn.peer) || '';
  msg.who = idOf(conn);
  msg.at = Date.now();
  msg.by = conn._token;
  pushChat(msg);
  relayChat(msg, conn);
  onNewChat([msg]);
}

function receiveChat(list, isLog) {
  const fresh = [];
  for (const raw of list) {
    const msg = cleanChat(raw);
    if (!msg) continue;
    const known = state.chat.find((x) => x.id === msg.id);
    if (known) {
      known.sent = true;
      known.at = msg.at;
      if (msg.voice && msg.voice.data && known.voice && !known.voice.data) known.voice = msg.voice;
      if (msg.photo && msg.photo.data && known.photo && !known.photo.data) known.photo = msg.photo;
      continue;
    }
    if (msg.voice && !msg.voice.data) { // the log lists it without the sound
      msg.voice.asked = true;
      state.rx.conn.send({ t: 'voice-get', id: msg.id });
    }
    if (msg.photo && !msg.photo.data) {
      msg.photo.asked = true;
      state.rx.conn.send({ t: 'voice-get', id: msg.id });
    }
    if (raw.own === true) { msg.mine = true; msg.sent = true; } // written here before the app was closed
    pushChat(msg);
    if (!msg.mine) fresh.push(msg);
  }
  state.chat.sort((a, b) => a.at - b.at);
  // Anything that was lost with the old connection goes out again; the sender skips repeats.
  if (isLog) {
    for (const x of state.chat) if (x.mine && !x.sent && chatOnline()) state.rx.conn.send({ t: 'chat', msg: wireChat(x) });
  }
  onNewChat(fresh);
}

// Room: a returning device asks for the sound or the photo of an older message.
function sendVoiceTo(conn, id) {
  const member = memberOf(conn);
  const x = state.chat.find((y) => y.id === id);
  const media = x && (x.voice || x.photo);
  if (member && media && media.data && x.at >= member.joinedAt) conn.send({ t: 'chat', msg: wireChat(x) });
}

function onNewChat(fresh) {
  const open = currentScreen() === 'chat' && !state.dm;
  if (fresh.length) {
    const last = fresh[fresh.length - 1];
    const name = shownName(last.who, last.name);
    const text = last.voice ? t('Voice message') : last.photo ? t('Photo') : last.text;
    if (!open || document.hidden) {
      if (!open) state.chatUnread += fresh.length;
      if (!open) toast(`${name}: ${text.slice(0, 80)}`);
      haptic([12]);
      notifyHidden('chat', name || 'DropNet', text.slice(0, 160), 'chat', 'chat');
    }
  }
  if (open) renderChat();
  refreshChatButtons();
}

function chatTime(at) {
  return new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function refreshChatButtons() {
  const label = t('Chat') + (state.chatUnread ? ` \u00b7 ${state.chatUnread}` : '');
  for (const id of ['btn-chat-host', 'btn-chat-rx']) {
    $(id).textContent = label;
    $(id).classList.toggle('filled', state.chatUnread > 0);
    $(id).classList.toggle('tonal', !state.chatUnread);
  }
  $('btn-chat-rx').hidden = !(state.rx.token || state.chat.length);
  const online = chatOnline();
  $('btn-chat-send').disabled = !online;
  $('btn-voice').hidden = !canRecordVoice() || !(state.dm || state.live || state.rx.hostHasVoice);
  $('btn-voice').disabled = !online && !voice.step;
  $('btn-chat-photo').hidden = !chatHasExtras();
  $('btn-chat-photo').disabled = !online;
  showVoice();
  showDmButtons();
  showTyping();
  const status = $('chat-status');
  status.hidden = online;
  status.textContent = online ? '' : state.dm ? dmStatus(state.dm) : t(state.rx.reconnecting ? 'Connection lost - reconnecting\u2026' : 'Not connected');
}

function renderChatQuote() {
  $('chat-quote').hidden = !state.chatQuote;
  $('chat-quote-text').textContent = state.chatQuote;
}

function renderChat() {
  const list = $('chat-list');
  const extras = chatHasExtras();
  // Someone who is reading further up stays there.
  const atEnd = list.scrollHeight - list.scrollTop - list.clientHeight < 60 || list.dataset.of !== (state.dm || 'room') || !list.childElementCount;
  const was = list.scrollTop;
  const count = Number(list.dataset.count || 0);
  list.dataset.of = state.dm || 'room';
  list.innerHTML = '';
  const person = state.dm ? personOf(state.dm) : null;
  $('chat-note').hidden = !!person;
  $('dm-note').hidden = !person;
  $('btn-dm-clear').hidden = !person || !chatLog().length;
  for (const x of chatLog()) {
    const el = document.createElement('div');
    el.className = 'chat-msg' + (x.mine ? ' mine' : '') + (x.mine && !x.sent ? ' pending' : '');
    el.innerHTML = `<div class="chat-head"><b></b><span></span></div>
      <div class="chat-quoted"></div><div class="chat-text"></div>
      <div class="chat-tools"></div>`;
    el.dataset.id = x.id;
    const tools = el.querySelector('.chat-tools');
    const end = () => {
      const reacts = reactRow(x);
      if (reacts) el.appendChild(reacts);
      list.appendChild(el);
    };
    if (extras && !x.note) tools.append(chatTool(t('React'), () => { reacting.id = reacting.id === x.id ? '' : x.id; renderChat(); }));
    tools.append(chatTool(t('Reply'), () => replyTo(x)));
    if (x.mine) el.querySelector('b').textContent = t('You');
    else if (person) el.querySelector('b').replaceChildren(faceEl(personFace(person), person.name), person.id === ME ? t('My devices') : person.name);
    else showWho(el.querySelector('b'), x.who, x.name);
    el.querySelector('.chat-head > span').textContent = x.mine && !x.sent ? t('sending\u2026') : chatTime(x.at);
    const seen = seenMark(x);
    if (seen) el.querySelector('.chat-head > span').appendChild(seen);
    if (x.quote) el.querySelector('.chat-quoted').textContent = x.quote;
    else el.querySelector('.chat-quoted').remove();
    if (x.voice) {
      el.querySelector('.chat-text').replaceWith(voiceBox(x));
      end();
      continue;
    }
    if (x.photo) {
      el.querySelector('.chat-text').replaceWith(photoBox(x));
      if (x.photo.data) tools.append(chatTool(t('Save'), () => saveChatPhoto(x)));
      end();
      continue;
    }
    el.querySelector('.chat-text').textContent = x.text;
    tools.append(chatTool(t('Copy'), () => copyText(x.text, t('Text copied'))));
    const link = linkOf(x.text);
    if (link) {
      const a = document.createElement('a');
      a.className = 'chat-tool';
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = t('Open link');
      tools.appendChild(a);
    }
    end();
  }
  $('chat-empty').hidden = chatLog().length > 0;
  renderChatQuote();
  refreshChatButtons();
  const last = chatLog()[chatLog().length - 1];
  const grew = chatLog().length > count && last && last.mine; // my own message is always shown
  list.dataset.count = chatLog().length;
  list.scrollTop = atEnd || grew ? list.scrollHeight : was;
  tellSeen();
}

function clearChat() {
  cancelVoice();
  state.chat.forEach(stopVoicePlayer);
  state.chat.forEach(dropPhotoUrl);
  clearBoard();
  state.chat = [];
  state.chatUnread = 0;
  state.chatQuote = '';
  $('chat-input').value = '';
  refreshChatButtons();
}
