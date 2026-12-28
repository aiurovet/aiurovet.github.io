/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Group chat.

'use strict';

/* CHAT - everyone in the room, relayed by the sender, never stored */

function chatOnline() {
  if (state.live) return true;
  return !!(state.rx.token && state.rx.conn && state.rx.conn.open && !state.rx.reconnecting && !state.rx.asking);
}

function wireChat(x) {
  return { id: x.id, name: x.name, text: x.text, quote: x.quote, at: x.at };
}

function cleanChat(x) {
  if (!x || typeof x.text !== 'string' || typeof x.id !== 'string') return null;
  const text = x.text.trim().slice(0, MAX_CHAT_LEN);
  if (!text) return null;
  return {
    id: x.id.slice(0, 64), text,
    name: String(x.name || '').slice(0, 40),
    quote: typeof x.quote === 'string' ? x.quote.slice(0, 200) : '',
    at: Number.isFinite(x.at) ? x.at : Date.now(),
  };
}

function pushChat(entry) {
  state.chat.push(entry);
  if (state.chat.length > MAX_CHAT_LOG) state.chat.shift();
}

function sendChat() {
  const input = $('chat-input');
  const text = input.value.trim();
  if (!text) return;
  if (text.length > MAX_CHAT_LEN) { toast(t('That text is too long')); return; }
  if (!chatOnline()) { toast(t('Not connected')); return; }
  const entry = {
    id: secureToken(), text, quote: state.chatQuote, at: Date.now(), mine: true, sent: state.live,
    name: state.live ? state.hostName : (state.settings.deviceName || guessDeviceName()),
  };
  pushChat(entry);
  if (state.live) relayChat(entry);
  else state.rx.conn.send({ t: 'chat', msg: wireChat(entry) });
  input.value = '';
  state.chatQuote = '';
  renderChat();
  input.focus();
}

function relayChat(entry) {
  for (const conn of state.conns.values()) {
    if (conn.open && supports(conn, '0.2.61')) conn.send({ t: 'chat', msg: wireChat(entry) });
  }
}

// The name and time come from the sender's own list, so a device cannot pose as another.
function hostChat(conn, raw) {
  const msg = cleanChat(raw);
  if (!msg) return;
  const known = state.chat.find((x) => x.id === msg.id);
  if (known) { conn.send({ t: 'chat', msg: wireChat(known) }); return; }
  msg.name = state.devices.get(conn.peer) || '';
  msg.at = Date.now();
  msg.by = conn._token;
  pushChat(msg);
  relayChat(msg);
  onNewChat([msg]);
}

function receiveChat(list, isLog) {
  const fresh = [];
  for (const raw of list) {
    const msg = cleanChat(raw);
    if (!msg) continue;
    const known = state.chat.find((x) => x.id === msg.id);
    if (known) { known.sent = true; known.at = msg.at; continue; }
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

function onNewChat(fresh) {
  const open = currentScreen() === 'chat';
  if (fresh.length) {
    const last = fresh[fresh.length - 1];
    if (!open || document.hidden) {
      if (!open) state.chatUnread += fresh.length;
      if (!open) toast(`${last.name}: ${last.text.slice(0, 80)}`);
      haptic([12]);
      notifyHidden('chat', last.name || 'DropNet', last.text.slice(0, 160), 'chat', 'chat');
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
  const status = $('chat-status');
  status.hidden = online;
  status.textContent = online ? '' : t(state.rx.reconnecting ? 'Connection lost - reconnecting\u2026' : 'Not connected');
}

function renderChatQuote() {
  $('chat-quote').hidden = !state.chatQuote;
  $('chat-quote-text').textContent = state.chatQuote;
}

function renderChat() {
  const list = $('chat-list');
  list.innerHTML = '';
  for (const x of state.chat) {
    const el = document.createElement('div');
    el.className = 'chat-msg' + (x.mine ? ' mine' : '') + (x.mine && !x.sent ? ' pending' : '');
    el.innerHTML = `<div class="chat-head"><b></b><span></span></div>
      <div class="chat-quoted"></div><div class="chat-text"></div>
      <div class="chat-tools"><button class="chat-tool">${t('Copy')}</button></div>`;
    el.querySelector('b').textContent = x.mine ? t('You') : x.name;
    el.querySelector('.chat-head span').textContent = x.mine && !x.sent ? t('sending\u2026') : chatTime(x.at);
    if (x.quote) el.querySelector('.chat-quoted').textContent = x.quote;
    else el.querySelector('.chat-quoted').remove();
    el.querySelector('.chat-text').textContent = x.text;
    el.querySelector('button').onclick = () => copyText(x.text, t('Text copied'));
    const link = linkOf(x.text);
    if (link) {
      const a = document.createElement('a');
      a.className = 'chat-tool';
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = t('Open link');
      el.querySelector('.chat-tools').appendChild(a);
    }
    list.appendChild(el);
  }
  $('chat-empty').hidden = state.chat.length > 0;
  renderChatQuote();
  refreshChatButtons();
  list.scrollTop = list.scrollHeight;
}

function clearChat() {
  state.chat = [];
  state.chatUnread = 0;
  state.chatQuote = '';
  $('chat-input').value = '';
  refreshChatButtons();
}
