/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Trusted devices: a shared secret lets two devices recognise each other without a PIN.

'use strict';

/* TRUSTED DEVICES */

// Each pair is { id, key, name, at, admit }. `admit` means that device may join rooms here without
// a PIN, and that its files may be saved automatically. The key itself is sent only once, over the
// encrypted connection, after the PIN was checked by a person.
const TRUST_KEY = 'dropnet-trusted';
const TRUST_MAX = 50;

function trustAvailable() {
  return !!(window.crypto && crypto.subtle); // needs https or localhost
}

function trustedPairs() {
  try {
    const list = JSON.parse(localStorage.getItem(TRUST_KEY) || '[]');
    return Array.isArray(list) ? list.filter((p) => p && /^[0-9a-f]{48}$/.test(p.key)) : [];
  } catch (err) { return []; }
}

function savePairs(list) {
  try { localStorage.setItem(TRUST_KEY, JSON.stringify(list.slice(-TRUST_MAX))); } catch (err) { /* storage blocked */ }
  renderPeople();
  renderNearby();
}

function removePair(id) {
  savePairs(trustedPairs().filter((p) => p.id !== id));
  for (const link of linksOf(id)) closeLink(link);
  stopMeeting(id);
}

// Ties every proof to this one connection and room, so it is useless anywhere else.
function connectionId(conn) {
  const pc = conn.peerConnection;
  const print = (d) => ((d && d.sdp.match(/a=fingerprint:(\S+ \S+)/i)) || [])[1] || '';
  if (!pc) return '';
  const both = [print(pc.localDescription), print(pc.remoteDescription)];
  return both.every(Boolean) ? both.map((x) => x.toLowerCase()).sort().join('|') : '';
}

async function keyedHash(key, text) {
  const bytes = new TextEncoder();
  const secret = await crypto.subtle.importKey('raw', bytes.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', secret, bytes.encode(text));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function proofFor(key, side, nonce, conn, room = state.code) {
  return keyedHash(key, [side, nonce, room, connectionId(conn)].join('\n'));
}

// Which of our pairs made this proof? The other side never has to say who it claims to be.
async function findPair(macs, side, nonce, conn, room) {
  if (!Array.isArray(macs) || !connectionId(conn)) return null;
  const given = new Set(macs.slice(0, TRUST_MAX));
  for (const pair of room === 'link' ? linkPairs() : trustedPairs()) {
    if (given.has(await proofFor(pair.key, side, nonce, conn, room))) return pair;
  }
  return null;
}

async function allProofs(side, nonce, conn) {
  if (!connectionId(conn)) return [];
  return Promise.all(trustedPairs().map((p) => proofFor(p.key, side, nonce, conn)));
}

/* Sender side */

// A device says it knows us: let it prove that before showing the PIN question.
function challengeDevice(conn, otherwise) {
  let settled = false;
  const done = (pair) => {
    if (settled) return;
    settled = true;
    conn._pair = pair;
    if (pair && conn._profile) rememberProfile(pair, conn._profile);
    if (!state.live || !conn.open) return;
    if (pair && pair.admit) {
      admit(conn, joinInfoFromConn(conn).name);
      highlightPairedDevice(conn.peer);
      playChime('pair');
      const text = t('{name} joined', { name: pairName(pair) });
      toast(text);
      notifyHidden('transfers', text, t('One of your people'), 'device-' + conn._token.slice(0, 12), 'drop');
    } else {
      otherwise();
    }
  };
  const nonce = secureToken();
  conn._onProof = (msg) => findPair(msg.macs, 'join', nonce, conn).then(done, () => done(null));
  const ask = () => conn.send({ t: 'challenge', nonce });
  if (conn.open) ask(); else conn.on('open', ask);
  setTimeout(() => done(null), 8000);
}

// Proves to a trusted device that this really is us.
async function answerVerify(conn, msg) {
  if (!trustAvailable() || typeof msg.nonce !== 'string') return;
  const pair = await findPair(msg.macs, 'who', msg.nonce, conn);
  if (!pair) return;
  conn._pair = pair;
  if (conn._profile) rememberProfile(pair, conn._profile);
  const member = memberOf(conn);
  if (member && member.pairId !== pair.id) {
    member.pairId = pair.id;
    if ([...state.files, ...state.texts].some((x) => x.toPairs) && conn.open) conn.send(manifestMessage(conn)); // what is only for them
  }
  renderDevices();
  const id = conn._memberId;
  if (pair.admit && state.guestFiles.some((f) => f.ownerId === id && !f.trusted)) {
    for (const f of state.guestFiles) if (f.ownerId === id) f.trusted = true;
    refreshHostReceiver();
  }
  if (conn.open) conn.send({ t: 'trusted', mac: await proofFor(pair.key, 'host', msg.nonce, conn), inbox: myInbox() });
  renderNearby();
}

function offerTrust(conn, name, person) {
  if (conn._pair) { trustPair(conn._pair.id, person); return; } // it already trusts us, so the secret exists
  const { device, plat, face } = conn._profile || { device: '', plat: '', face: null };
  const pair = { id: secureToken(), key: secureToken(), name, device, plat, face, at: Date.now(), admit: true };
  conn._pair = pair;
  if (memberOf(conn)) memberOf(conn).pairId = pair.id;
  savePairs([...trustedPairs(), pair]);
  conn.send({ t: 'trust', key: pair.key, name: state.hostName, inbox: myInbox() });
  sortNewPair(pair.id, person);
  renderDevices();
  toast(t('Waiting for {name}\u2026', { name: pairName(trustedPairs().find((p) => p.id === pair.id) || pair) }));
}

// What they said to our offer.
function onTrustAnswer(conn, yes) {
  const pair = conn._pair;
  if (!pair) return;
  const name = pairName(trustedPairs().find((p) => p.id === pair.id) || pair);
  if (yes) { toast(t('{name} is now in your people', { name })); return; }
  const { person } = trustedPairs().find((p) => p.id === pair.id) || {};
  conn._pair = null;
  if (memberOf(conn)) memberOf(conn).pairId = '';
  removePair(pair.id);
  if (person && person !== ME && !pairsOf(person).length) removePerson(person);
  renderDevices();
  toast(t('{name} did not add you', { name }), true);
}

// Trust back a device that already trusts this one.
function trustPair(id, person) {
  const pair = trustedPairs().find((p) => p.id === id);
  if (!pair) return;
  savePairs(trustedPairs().map((p) => (p.id === id ? { ...p, admit: true } : p)));
  if (state.rx.pair && state.rx.pair.id === id) state.rx.pair = { ...state.rx.pair, admit: true };
  for (const conn of state.conns.values()) if (conn._pair && conn._pair.id === id) conn._pair = { ...conn._pair, admit: true };
  sortNewPair(id, person);
  toast(t('{name} is now in your people', { name: pairName(trustedPairs().find((p) => p.id === id) || pair) }));
  startNearby();
  autoSaveTrusted();
}

/* Receiver side */

async function answerChallenge(conn, msg) {
  const macs = trustAvailable() ? await allProofs('join', String(msg.nonce), conn).catch(() => []) : [];
  if (conn.open) conn.send({ t: 'proof', macs });
}

// Asked after every (re)connection, so files are only saved automatically from the real device.
async function verifySender(conn) {
  if (!trustAvailable() || !trustedPairs().length) return;
  const nonce = secureToken();
  state.rx.verifyNonce = nonce;
  const macs = await allProofs('who', nonce, conn);
  if (conn.open) conn.send({ t: 'verify', nonce, macs });
}

async function onSenderProof(conn, msg) {
  const nonce = state.rx.verifyNonce;
  if (!nonce) return;
  const pair = await findPair([msg.mac], 'host', nonce, conn);
  if (!pair || state.rx.conn !== conn) return;
  state.rx.pair = pair;
  if (conn._profile) rememberProfile(pair, conn._profile);
  conn.send({ t: 'inbox', inbox: myInbox() });
  rememberInbox(pair, msg.inbox);
  if (!pair.admit && !pair.asked) showTrustOffer(pair);
  autoSaveTrusted();
}

function onTrustOffer(msg) {
  if (!trustAvailable() || !/^[0-9a-f]{48}$/.test(msg.key)) return;
  const { device, plat, face } = state.rx.conn._profile || { device: '', plat: '', face: null };
  const pair = { id: secureToken(), key: msg.key, name: String(msg.name || t('A device')).slice(0, 40), device, plat, face, at: Date.now(), admit: false };
  savePairs([...trustedPairs(), pair]);
  state.rx.pair = pair;
  state.rx.conn._pairOffered = pair.id;
  state.rx.conn.send({ t: 'inbox', inbox: myInbox() });
  rememberInbox(pair, msg.inbox);
  showTrustOffer(pair);
}

function showTrustOffer(pair) {
  $('trust-offer-text').textContent = t('{name} wants to add you to their people. Add them too?', { name: pairName(pair) });
  $('trust-offer').hidden = false;
}

function answerTrustOffer(yes) {
  $('trust-offer').hidden = true;
  const pair = state.rx.pair;
  if (!pair) return;
  const { conn } = state.rx;
  const answers = conn && conn.open && conn._profile && compareVersions(conn._profile.v || '0', '0.2.83') >= 0;
  if (answers) conn.send({ t: yes ? 'trust-yes' : 'trust-no' });
  if (!yes && answers && conn._pairOffered === pair.id) { // both agree, or neither has the other
    state.rx.pair = null;
    removePair(pair.id);
    return;
  }
  if (!yes) { savePairs(trustedPairs().map((p) => (p.id === pair.id ? { ...p, asked: true } : p))); return; }
  trustPair(pair.id);
}

function autoSaveTrusted() {
  const rx = state.rx;
  if (!state.settings.autoTrusted) return;
  const sender = !state.live && rx.pair && rx.pair.admit;
  let any = false;
  for (const f of rx.files) {
    // Only files that come from the trusted device itself, not from others in its room.
    if (rx.seen.has(f.uid) || f.own || !(f.trusted || (sender && !f.from))) continue;
    if (f.size >= MEMORY_WARN_SIZE && !canStream()) continue; // needs a person to say yes
    rx.seen.add(f.uid);
    if (rx.saves.has(f.uid) || rx.waiting === f.uid || (rx.active && rx.active.uid === f.uid)) continue;
    if (!rx.queue.some((q) => q.uid === f.uid)) rx.queue.push({ uid: f.uid, manual: true });
    any = true;
  }
  if (!any) return;
  renderRxList();
  pumpQueue();
}
