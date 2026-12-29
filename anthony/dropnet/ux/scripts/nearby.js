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
const LINK_LOST_MS = 25000;
const DIAL_EVERY_MS = 20000;
const INVITE_WAIT_MS = 8000;

// A device may have DropNet open more than once, so links are kept per connection, not per device.
const nearby = { peer: null, door: null, doorAt: 0, doorWait: DIAL_EVERY_MS, meetWaits: new Map(), fails: 0, calmUntil: 0, links: new Map(), dialing: new Set(), dialedAt: 0, meets: new Map(), timer: null, invited: new Map(), invite: null, blocked: new Map() };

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
  return trustAvailable() && !!window.Peer && linkPairs().length > 0 && !!myInbox();
}

function rememberInbox(pair, inbox) {
  if (!pair || !INBOX_FORMAT.test(inbox || '') || inbox === myInbox()) return;
  // The same device trusted twice: the newer pair replaces the older one.
  savePairs(trustedPairs().filter((p) => p.id === pair.id || p.inbox !== inbox).map((p) => (p.id === pair.id ? { ...p, inbox } : p)));
  startNearby();
}

// The free service that introduces devices is shared by many. When it does not answer, all of this waits
// longer and longer, or DropNet itself would add to the trouble. What the user asks for is always tried.
function serviceFailed(err) {
  if (err && !['network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) return;
  if (Date.now() < nearby.calmUntil) return; // several connections notice the same trouble
  nearby.fails++;
  nearby.calmUntil = Date.now() + Math.min(120000, 5000 * 2 ** Math.min(nearby.fails, 5)) * (0.8 + Math.random() * 0.4);
}

function serviceAnswered() {
  if (nearby.fails) nearby.meetWaits.clear();
  nearby.fails = 0;
  nearby.calmUntil = 0;
}

function serviceBusy() {
  return Date.now() < nearby.calmUntil;
}

function startNearby(id = myInbox()) {
  if (!nearbyWanted()) { stopNearby(); return; }
  if (!nearby.timer) nearby.timer = setInterval(nearbyTick, 5000);
  if (document.hidden) return;
  const peer = nearby.peer;
  if (peer && !peer.destroyed) {
    if (peer.disconnected && !serviceBusy()) { try { peer.reconnect(); } catch (err) { /* the next tick tries again */ } }
    dialTrusted();
    return;
  }
  if (serviceBusy()) return;
  const options = { debug: 0, config: PEER_CONFIG };
  const fresh = id ? new Peer(id, options) : new Peer(options);
  nearby.peer = fresh;
  fresh.on('open', () => { serviceAnswered(); nearby.dialedAt = 0; dialTrusted(); });
  fresh.on('connection', (conn) => setUpLink(conn, null));
  fresh.on('error', (err) => {
    serviceFailed(err);
    // An offline device gives 'peer-unavailable', which is normal here.
    if (err.type !== 'unavailable-id' || nearby.peer !== fresh) return;
    // Another DropNet window here already has our address (or it was closed a moment ago).
    // This one can still call others, so go on without an address, and ask for it again later.
    fresh.destroy();
    nearby.peer = null;
    startNearby('');
  });
}

// Back from sleep or from another app: old connections are often dead without knowing it.
function onNearbyReturn() {
  if (document.hidden) return;
  const now = Date.now();
  for (const link of [...nearby.links.values()]) {
    if (now - link.seen > 8000) closeLink(link);
    else sendPing(link);
  }
  nearby.dialedAt = 0;
  nearby.meetWaits.clear();
  startNearby();
}

// A window without our address cannot be called. The one that has it may close or fall asleep, and the
// room service remembers an address for a while after that, so keep asking for it at the side.
function claimAddress() {
  if (serviceBusy()) return;
  const { door, peer } = nearby;
  if (door && !door.destroyed) {
    if (door.disconnected) { try { door.reconnect(); } catch (err) { dropDoor(); } }
    return;
  }
  if (!peer || !peer.open || peer.id === myInbox() || Date.now() - nearby.doorAt < nearby.doorWait) return;
  nearby.doorAt = Date.now();
  nearby.doorWait = Math.min(120000, nearby.doorWait * 2); // the other window is probably still there
  const fresh = new Peer(myInbox(), { debug: 0, config: PEER_CONFIG });
  nearby.door = fresh;
  fresh.on('open', () => { nearby.doorWait = DIAL_EVERY_MS; });
  fresh.on('connection', (conn) => setUpLink(conn, null));
  fresh.on('error', (err) => {
    serviceFailed(err);
    if (nearby.door === fresh && ['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(err.type)) dropDoor();
  });
}

function dropDoor() {
  const { door } = nearby;
  nearby.door = null;
  if (door && !door.destroyed) door.destroy();
}

function stopNearby() {
  clearInterval(nearby.timer);
  nearby.timer = null;
  for (const link of [...nearby.links.values()]) closeLink(link);
  for (const id of [...nearby.meets.keys()]) stopMeeting(id);
  dropDoor();
  if (nearby.peer) nearby.peer.destroy();
  nearby.peer = null;
  renderNearby();
}

function nearbyTick() {
  const now = Date.now();
  // Our own sleep is not their silence.
  if (nearby.tickedAt && now - nearby.tickedAt > 15000) for (const link of nearby.links.values()) link.seen = Math.max(link.seen, now - LINK_LOST_MS + 6000);
  nearby.tickedAt = now;
  for (const link of [...nearby.links.values()]) {
    if (now - link.seen > LINK_LOST_MS || !link.conn.open) closeLink(link);
    else sendPing(link);
  }
  if (!nearby.peer || nearby.peer.destroyed || nearby.peer.disconnected) startNearby();
  else if (!document.hidden) { claimAddress(); dialTrusted(); }
}

function sendPing(link) {
  if (link.conn.open) link.conn.send({ t: 'ping', seen: !document.hidden });
}

function linksOf(pairId) {
  return [...nearby.links.values()].filter((x) => x.pair.id === pairId && x.conn.open);
}

// The window of that device that is on screen, or else the one we heard from last.
function bestLink(pairId) {
  return linksOf(pairId).sort((a, b) => (b.onScreen - a.onScreen) || (b.since - a.since))[0];
}

function dialTrusted() {
  const peer = nearby.peer;
  const now = Date.now();
  if (!peer || peer.destroyed || peer.disconnected || !peer.open || now - nearby.dialedAt < DIAL_EVERY_MS) return;
  nearby.dialedAt = now;
  for (const pair of linkPairs()) {
    if (linksOf(pair.id).length || nearby.dialing.has(pair.id)) continue;
    if (pair.inbox) dial(pair, pair.inbox);
    else meetPair(pair).catch(() => {});
  }
}

function dial(pair, address) {
  const peer = nearby.peer;
  if (!peer || peer.destroyed || !peer.open) return;
  const conn = peer.connect(address, { reliable: true, serialization: 'binary', metadata: { version: VERSION } });
  if (conn) setUpLink(conn, pair);
}

// Two devices that trust each other but never swapped addresses can both work out the same meeting
// place from their secret. The first to arrive waits there, and the second calls it.
async function meetPair(pair) {
  if (nearby.meets.has(pair.id) || serviceBusy()) return;
  // Someone who is not there is looked for less and less often. An invitation is always urgent.
  const again = nearby.meetWaits.get(pair.id) || { at: 0, wait: DIAL_EVERY_MS / 2 };
  if (!pair.role && Date.now() < again.at) return;
  const wait = Math.min(120000, again.wait * 2);
  nearby.meetWaits.set(pair.id, { at: Date.now() + wait - 1000, wait });
  nearby.meets.set(pair.id, null);
  const place = 'dropnet-in-' + (await keyedHash(pair.key, 'meeting place')).slice(0, 32);
  if (!nearby.peer || !nearby.meets.has(pair.id)) { nearby.meets.delete(pair.id); return; }
  const waiting = new Peer(place, { debug: 0, config: PEER_CONFIG });
  nearby.meets.set(pair.id, waiting);
  waiting.on('connection', (conn) => setUpLink(conn, null));
  waiting.on('disconnected', () => stopMeeting(pair.id));
  waiting.on('error', (err) => {
    serviceFailed(err);
    stopMeeting(pair.id);
    if (err.type === 'unavailable-id') dial(pair, place);
  });
}

function stopMeeting(id) {
  const waiting = nearby.meets.get(id);
  nearby.meets.delete(id);
  if (waiting && !waiting.destroyed) waiting.destroy();
}

function closeLink(link) {
  nearby.links.delete(link.conn.connectionId);
  try { link.conn.close(); } catch (err) { /* already gone */ }
  onInviteLinkGone(link);
  renderNearby();
}

// `pair` is known when we called; when they called, their proof tells us who it is.
function setUpLink(conn, pair) {
  const dialed = !!pair;
  const target = dialed ? pair.id : '';
  const nonce = secureToken();
  let link = null;
  let theirNonce = '';
  let work = Promise.resolve();
  let opened = false;
  const began = Date.now();
  const pc = conn.peerConnection; // PeerJS forgets it when the connection closes
  conn.on('open', () => { opened = true; });
  if (dialed) nearby.dialing.add(target);
  const settled = () => { clearTimeout(giveUp); if (dialed) nearby.dialing.delete(target); };
  const giveUp = setTimeout(() => { settled(); if (!link) { noteFailedCall(conn, pc, target, opened || conn.open); try { conn.close(); } catch (err) { /* never opened */ } } }, 12000);
  const hello = () => conn.send({ t: 'hi', nonce });
  if (conn.open) hello(); else conn.on('open', hello);

  const prove = async () => {
    if (conn.open) conn.send({ t: 'link-proof', mac: await proofFor(pair.key, dialed ? 'dial' : 'answer', theirNonce, conn, 'link') });
  };
  const handle = async (msg) => {
    if (!msg || typeof msg !== 'object') return;
    if (link) { onLinkMessage(link, msg); return; }
    if (msg.t === 'hi' && !theirNonce) {
      theirNonce = String(msg.nonce);
      if (dialed) await prove();
    } else if (msg.t === 'link-proof' && theirNonce) {
      const found = await findPair([msg.mac], dialed ? 'answer' : 'dial', nonce, conn, 'link');
      if (!found || (dialed && found.id !== target)) { conn.close(); return; }
      pair = found;
      if (!dialed) await prove();
      settled();
      const now = Date.now();
      link = { conn, pair, seen: now, since: now, onScreen: true };
      nearby.links.set(conn.connectionId, link);
      conn.send({ t: 'inbox', inbox: myInbox() });
      conn.send(myProfile());
      nearby.blocked.delete(pair.id);
      nearby.meetWaits.delete(pair.id);
      if (pair.intro) changePair(pair.id, { intro: false }, true);
      noteLinkNetwork(link);
      renderNearby();
    }
  };
  // Strictly one after another: checking a proof takes a moment, and an invitation may follow at once.
  conn.on('data', (msg) => { work = work.then(() => handle(msg)).catch(() => conn.close()); });
  const gone = () => {
    settled();
    // Some browsers give up before we do. Closing DropNet or a very short attempt says nothing about the network.
    if (!link && Date.now() - began > 3000 && !(conn.provider && conn.provider.disconnected)) noteFailedCall(conn, pc, target, opened);
    if (link && nearby.links.has(conn.connectionId)) closeLink(link);
  };
  conn.on('close', gone);
  conn.on('error', gone);
}

function onLinkMessage(link, msg) {
  link.seen = Date.now();
  if (msg.t === 'ping') {
    link.onScreen = msg.seen !== false;
    if (link.conn.open) link.conn.send({ t: 'pong' });
  }
  if (link.pair.role) { onInviteMessage(link, msg); return; }
  if (msg.t === 'inbox') onLinkAddress(link, msg.inbox);
  if (msg.t === 'profile') {
    const profile = cleanProfile(msg);
    link.version = profile.v;
    rememberProfile(link.pair, profile);
    const { person, admit } = trustedPairs().find((p) => p.id === link.pair.id) || {};
    flushDms(person);
    if (admit && person) sendDmBoard(link, person);
    if (person && state.dm === person) tellSeen(true); else seenTold.delete(person);
    flushVouches(link.pair.id);
    introduceAll(link);
    renderPeople();
  }
  if (['dm', 'dm-got', 'dm-react', 'dm-react-got', 'dm-typing', 'dm-seen', 'dm-draw', 'dm-board'].includes(msg.t)) onDm(link, msg);
  if (msg.t === 'clip') onClip(link, msg);
  if (msg.t === 'call') onCallMessage(link, msg);
  if (msg.t === 'sync') onSync(link, msg).catch(() => {});
  if (msg.t === 'mine') onMine(link, msg);
  if (msg.t === 'mine-ok') onMineOk(link, msg);
  if (msg.t === 'vouch') onVouch(link, msg);
  if (msg.t === 'vouch-got') onVouchGot(msg);
  if (msg.t === 'invite') onInvite(link, String(msg.code || ''));
  if (msg.t === 'got-invite') { const x = nearby.invited.get(link.pair.id); if (x) clearTimeout(x.timer); }
  if (msg.t === 'busy') {
    forgetInvite(link.pair.id);
    toast(t('{name} is busy right now', { name: linkName(link) }));
  }
}

function onLinkAddress(link, inbox) {
  if (inbox === myInbox()) { closeLink(link); return; } // another window of this same device
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || pair.inbox === inbox || !INBOX_FORMAT.test(inbox || '')) return;
  rememberInbox(pair, inbox);
  // The meeting place is no longer needed; give the link that came through it time to move.
  if (nearby.meets.has(pair.id)) setTimeout(() => { stopMeeting(pair.id); nearby.dialedAt = 0; }, 1500);
}

function linkName(link) {
  return pairName(trustedPairs().find((p) => p.id === link.pair.id) || link.pair);
}

function forgetInvite(pairId) {
  const x = nearby.invited.get(pairId);
  if (x) clearTimeout(x.timer);
  nearby.invited.delete(pairId);
  renderNearby();
}

/* Sending */

function onlineTrusted() {
  return trustedPairs().filter((p) => p.admit && linksOf(p.id).length);
}

async function sendToTrusted(pairId, quiet) {
  if (!state.files.length && !state.texts.length) { toast(t('Add some files first')); return; }
  if (!state.live) await Main.onClickGoLive();
  const link = bestLink(pairId);
  if (!state.live || !link) return;
  const name = linkName(link);
  const { person } = trustedPairs().find((p) => p.id === pairId) || {};
  if (person && person !== ME) changePerson(person, { last: pairId }, true);
  forgetInvite(pairId);
  // A sleeping phone looks connected for a few seconds, so say when nothing comes back.
  const timer = setTimeout(() => {
    closeLink(link);
    forgetInvite(pairId);
    toast(t('{name} did not answer - open DropNet on it and try again', { name }), true);
  }, INVITE_WAIT_MS);
  nearby.invited.set(pairId, { code: state.code, timer });
  link.conn.send({ t: 'invite', code: state.code });
  if (!quiet) toast(t('Waiting for {name}…', { name }));
  renderNearby();
}

function pairInRoom(pairId) {
  return [...state.conns.values()].some((c) => c.open && c._pair && c._pair.id === pairId);
}

function renderNearby() {
  renderPeople();
  const box = $('nearby');
  const has = state.settings.findable && trustedPairs().some((p) => p.admit);
  box.hidden = !!state.share || !trustAvailable() || !window.Peer;
  if (box.hidden) return;
  const list = $('nearby-list');
  list.innerHTML = '';
  const online = has ? onlineTrusted() : [];
  const chip = (cls, face, name, note, onclick, off) => {
    const btn = document.createElement('button');
    btn.className = 'chip ' + cls + (off ? ' selected' : '');
    const text = document.createElement('span');
    text.textContent = name + note;
    btn.append(faceEl(face, name), text);
    btn.disabled = !!off;
    btn.onclick = onclick;
    list.appendChild(btn);
    return btn;
  };
  const device = (pair, name, cls = '') => {
    const inRoom = state.live && pairInRoom(pair.id);
    const invite = nearby.invited.get(pair.id);
    if (inRoom && invite) { clearTimeout(invite.timer); nearby.invited.delete(pair.id); }
    const waiting = state.live && invite && invite.code === state.code;
    chip('nearby-device' + cls, pairFace(pair), name, inRoom ? ` \u00b7 ${t('In the room')}` : waiting ? ' \u2026' : '', () => sendToTrusted(pair.id), inRoom);
  };
  for (const group of readGroups()) {
    const count = group.people.filter((id) => online.some((p) => p.person === id)).length;
    if (count) chip('nearby-group', null, group.name, ` \u00b7 ${count}`, () => sendToGroup(group.id)).setAttribute('aria-label', `${group.name}, ${t('{n} online', { n: count })}`);
  }
  for (const person of [personOf(ME), ...sortedPeople()]) {
    const pairs = online.filter((p) => p.person === person.id);
    if (pairs.length === 1) device(pairs[0], person.id === ME ? deviceLabel(pairs[0]) : person.name);
    if (pairs.length < 2) continue;
    // Several devices: the person is a heading that opens to choose one.
    const open = nearby.open === person.id;
    const btn = chip('nearby-person', person.face || pairFace(pairs[0]), person.name, open ? ' \u25be' : ' \u25b8', () => { nearby.open = open ? '' : person.id; renderNearby(); });
    btn.setAttribute('aria-expanded', String(open));
    if (open) for (const pair of pairs) device(pair, deviceLabel(pair), ' nearby-choice');
  }
  for (const pair of online.filter((p) => !personOf(p.person))) device(pair, pairName(pair));
  const invite = document.createElement('button');
  invite.className = 'chip invite-chip';
  invite.textContent = t('+ Invite someone');
  invite.onclick = () => makeInvite();
  list.appendChild(invite);
  $('nearby-empty').hidden = !has || online.length > 0;
}

/* Receiving */

function onInvite(link, code) {
  if (code.length !== CODE_LEN || [...code].some((c) => !CODE_ALPHABET.includes(c))) return;
  if (link.conn.open) link.conn.send({ t: 'got-invite' });
  if (isGuest() && state.rx.token && state.code === code) return; // already there
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair) return;
  const idle = !state.live && !state.peer && !sessionScreen() && ['home', 'pick', 'learn'].includes(currentScreen());
  const text = t(pair.admit && idle ? '{name} is sharing with you' : '{name} wants to send you files', { name: pairName(pair) });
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
