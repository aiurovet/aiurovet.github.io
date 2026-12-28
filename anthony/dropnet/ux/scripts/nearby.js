/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Trusted devices that have DropNet open find each other, so files can be sent by name.

'use strict';

/* NEARBY TRUSTED DEVICES */

// Every device has a secret address that only trusted devices are told. Knowing the address is
// not enough: both sides must also prove the pair's secret before anything else happens.
const INBOX_KEY = 'dropnet-inbox';
const INBOX_FORMAT = /^dropnet-in-[0-9a-f]{32}$/;
const LINK_LOST_MS = 35000;

const nearby = { peer: null, links: new Map(), timer: null, blockedUntil: 0, invited: new Map(), invite: null };

function myInbox() {
  try {
    let id = localStorage.getItem(INBOX_KEY);
    if (!INBOX_FORMAT.test(id || '')) {
      id = 'dropnet-in-' + secureToken().slice(0, 32);
      localStorage.setItem(INBOX_KEY, id);
    }
    return id;
  } catch (err) { return ''; }
}

function nearbyWanted() {
  return state.settings.findable && trustAvailable() && !!window.Peer && trustedPairs().length > 0 && !!myInbox();
}

function rememberInbox(pair, inbox) {
  if (!pair || !INBOX_FORMAT.test(inbox || '') || inbox === myInbox()) return;
  savePairs(trustedPairs().map((p) => (p.id === pair.id ? { ...p, inbox } : p)));
  startNearby();
}

function startNearby() {
  if (!nearbyWanted()) { stopNearby(); return; }
  if (!nearby.timer) nearby.timer = setInterval(nearbyTick, 10000);
  if (document.hidden || Date.now() < nearby.blockedUntil) return;
  const peer = nearby.peer;
  if (peer && !peer.destroyed) {
    if (peer.disconnected) { try { peer.reconnect(); } catch (err) { /* the next tick tries again */ } }
    dialTrusted();
    return;
  }
  const fresh = new Peer(myInbox(), { debug: 0, config: PEER_CONFIG });
  nearby.peer = fresh;
  fresh.on('open', dialTrusted);
  fresh.on('connection', (conn) => setUpLink(conn, null));
  fresh.on('error', (err) => {
    // An offline device gives 'peer-unavailable', which is normal here.
    if (err.type !== 'unavailable-id') return;
    fresh.destroy(); // another DropNet tab on this device is already listening
    nearby.blockedUntil = Date.now() + 30000;
  });
}

function stopNearby() {
  clearInterval(nearby.timer);
  nearby.timer = null;
  for (const link of nearby.links.values()) link.conn.close();
  nearby.links.clear();
  if (nearby.peer) nearby.peer.destroy();
  nearby.peer = null;
  renderNearby();
}

function nearbyTick() {
  const now = Date.now();
  for (const [id, link] of nearby.links) {
    if (now - link.seen > LINK_LOST_MS) { link.conn.close(); dropLink(id, link); continue; }
    if (link.conn.open) link.conn.send({ t: 'ping' });
  }
  if (!nearby.peer || nearby.peer.destroyed || nearby.peer.disconnected) startNearby();
}

function dialTrusted() {
  const peer = nearby.peer;
  if (!peer || peer.destroyed || peer.disconnected || !peer.open) return;
  for (const pair of trustedPairs()) {
    if (!pair.inbox || nearby.links.has(pair.id)) continue;
    const conn = peer.connect(pair.inbox, { reliable: true, serialization: 'binary', metadata: { version: VERSION } });
    if (conn) setUpLink(conn, pair);
  }
}

function dropLink(id, link) {
  if (nearby.links.get(id) !== link) return;
  nearby.links.delete(id);
  renderNearby();
}

// `pair` is known when we called; when they called, their proof tells us who it is.
function setUpLink(conn, pair) {
  const dialed = !!pair;
  const nonce = secureToken();
  let link = null;
  let theirNonce = '';
  const giveUp = setTimeout(() => { if (!link) conn.close(); }, 15000);
  const hello = () => conn.send({ t: 'hi', nonce });
  if (conn.open) hello(); else conn.on('open', hello);

  const prove = async () => {
    if (pair && theirNonce && conn.open) {
      conn.send({ t: 'link-proof', mac: await proofFor(pair.key, dialed ? 'dial' : 'answer', theirNonce, conn, 'link') });
    }
  };
  conn.on('data', async (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (link) { onLinkMessage(link, msg); return; }
    try {
      if (msg.t === 'hi' && !theirNonce) {
        theirNonce = String(msg.nonce);
        if (dialed) await prove();
      } else if (msg.t === 'link-proof') {
        const found = await findPair([msg.mac], dialed ? 'answer' : 'dial', nonce, conn, 'link');
        if (!found || (dialed && found.id !== pair.id)) { conn.close(); return; }
        pair = found;
        if (!dialed) await prove();
        clearTimeout(giveUp);
        const old = nearby.links.get(pair.id);
        link = { conn, pair, seen: Date.now() };
        nearby.links.set(pair.id, link);
        if (old) setTimeout(() => old.conn.close(), 2000); // both sides called at once
        renderNearby();
      }
    } catch (err) { conn.close(); }
  });
  const gone = () => { clearTimeout(giveUp); if (link) dropLink(pair.id, link); };
  conn.on('close', gone);
  conn.on('error', gone);
}

function onLinkMessage(link, msg) {
  link.seen = Date.now();
  if (msg.t === 'ping' && link.conn.open) link.conn.send({ t: 'pong' });
  if (msg.t === 'invite') onInvite(link, String(msg.code || ''));
  if (msg.t === 'busy') {
    nearby.invited.delete(link.pair.id);
    toast(t('{name} is busy right now', { name: link.pair.name }));
    renderNearby();
  }
}

/* Sending */

function onlineTrusted() {
  const admitted = new Map(trustedPairs().filter((p) => p.admit).map((p) => [p.id, p]));
  return [...nearby.links.values()].filter((x) => x.conn.open && admitted.has(x.pair.id)).map((x) => ({ link: x, pair: admitted.get(x.pair.id) }));
}

async function sendToTrusted(pairId) {
  if (!state.files.length && !state.texts.length) { toast(t('Add some files first')); return; }
  if (!state.live) await Main.onClickGoLive();
  const link = nearby.links.get(pairId);
  if (!state.live || !link || !link.conn.open) return;
  nearby.invited.set(pairId, state.code);
  link.conn.send({ t: 'invite', code: state.code });
  toast(t('Waiting for {name}…', { name: link.pair.name }));
  renderNearby();
}

function pairInRoom(pairId) {
  return [...state.conns.values()].some((c) => c.open && c._pair && c._pair.id === pairId);
}

function renderNearby() {
  const box = $('nearby');
  const has = nearbyWanted() && trustedPairs().some((p) => p.admit);
  box.hidden = !has;
  if (!has) return;
  const list = $('nearby-list');
  list.innerHTML = '';
  const online = onlineTrusted();
  for (const { pair } of online) {
    const inRoom = state.live && pairInRoom(pair.id);
    if (inRoom) nearby.invited.delete(pair.id);
    const waiting = state.live && nearby.invited.get(pair.id) === state.code;
    const btn = document.createElement('button');
    btn.className = 'chip nearby-device' + (inRoom ? ' selected' : '');
    btn.innerHTML = '<span class="live-dot"></span><span></span>';
    btn.lastChild.textContent = pair.name + (inRoom ? ` \u00b7 ${t('In the room')}` : waiting ? ' \u2026' : '');
    btn.disabled = inRoom;
    btn.onclick = () => sendToTrusted(pair.id);
    list.appendChild(btn);
  }
  $('nearby-empty').hidden = online.length > 0;
}

/* Receiving */

function onInvite(link, code) {
  if (code.length !== CODE_LEN || [...code].some((c) => !CODE_ALPHABET.includes(c))) return;
  if (isGuest() && state.rx.token && state.code === code) return; // already there
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair) return;
  const idle = !state.live && !state.peer && !sessionScreen() && ['home', 'pick'].includes(currentScreen());
  const text = t(pair.admit && idle ? '{name} is sharing with you' : '{name} wants to send you files', { name: pair.name });
  notifyHidden('transfers', 'DropNet', text, 'invite', 'browse');
  if (pair.admit && idle) {
    toast(text);
    joinByCode(code);
    return;
  }
  nearby.invite = { link, code };
  $('invite-text').textContent = text;
  $('invite-overlay').hidden = false;
  requestAnimationFrame(() => $('invite-overlay').classList.add('open'));
}

function answerInvite(yes) {
  const invite = nearby.invite;
  nearby.invite = null;
  $('invite-overlay').classList.remove('open');
  $('invite-overlay').hidden = true;
  closeNote('invite');
  if (!invite) return;
  if (yes) {
    if (sessionScreen()) Main.onClickHome();
    joinByCode(invite.code);
  } else if (invite.link.conn.open) {
    invite.link.conn.send({ t: 'busy' });
  }
}

function joinByCode(code) {
  Main.onClickPick();
  $('code-input').value = code;
  Main.onClickJoin();
}
