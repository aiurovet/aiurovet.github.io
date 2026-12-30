/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Two devices trust each other after one scans a QR code on the other. The code holds a secret that is
// never sent anywhere: both sides only prove that they know it, over their own encrypted connection.

'use strict';

/* TRUST WITH A QR CODE */

const TICKET_FORMAT = /^[0-9a-f]{32}$/;
const PAIRING_WAIT_MS = 15000;
const pairing = { ticket: '', peer: null, busy: false };

async function pairingPlace(ticket) {
  return 'dropnet-in-' + (await keyedHash(ticket, 'pairing place')).slice(0, 32);
}

function pairingLink(ticket) {
  return `${location.origin}${location.pathname}#trust=${ticket}`; // what follows # is not sent to the website
}

function ticketFrom(text) {
  const found = /#trust=([0-9a-f]{32})$/.exec(String(text || '').trim());
  return found ? found[1] : '';
}

// The new pair replaces an older one with the same device, but the name given to it stays.
function addPair(key, msg) {
  const { name, device, plat } = cleanProfile(msg);
  const inbox = INBOX_FORMAT.test(msg.inbox || '') && msg.inbox !== myInbox() ? msg.inbox : '';
  const before = inbox && trustedPairs().find((p) => p.inbox === inbox);
  const pair = { id: secureToken(), key, name, device, plat, at: Date.now(), admit: true, ...(inbox ? { inbox } : {}), ...(before && before.label ? { label: before.label } : {}) };
  if (before) removePair(before.id);
  savePairs([...trustedPairs(), pair]);
  startNearby();
  nearby.dialedAt = 0;
  playChime('pair');
  haptic([18, 40, 26]);
  toast(t('{name} is now trusted', { name: pairName(pair) }), true);
}

/* The side that shows the code */

async function openPairing() {
  if (!trustAvailable() || !window.Peer) { toast(t('Network library failed to load - check the connection'), true); return; }
  stopPairing();
  const ticket = secureToken().slice(0, 32);
  pairing.ticket = ticket;
  drawQr($('pairing-qr'), pairingLink(ticket));
  openCard('pairing-overlay');
  const place = await pairingPlace(ticket);
  if (pairing.ticket !== ticket) return;
  const peer = new Peer(place, { debug: 0, config: PEER_CONFIG });
  pairing.peer = peer;
  peer.on('connection', (conn) => showSide(conn, ticket));
  peer.on('disconnected', () => { setTimeout(() => { if (pairing.peer === peer && !peer.destroyed) { try { peer.reconnect(); } catch (err) { /* tried again next time */ } } }, 1500); });
  peer.on('error', (err) => {
    if (pairing.peer !== peer || !serviceTrouble(err)) return;
    closePairing();
    failCard(t('Could not connect to the other device'), t('Keep the QR code open on the other device and check that both are online. If it was closed, show a new one.'), openPairing);
  });
}

function stopPairing() {
  pairing.ticket = '';
  const { peer } = pairing;
  pairing.peer = null;
  if (peer) setTimeout(() => peer.destroy(), 500); // the last message may still be on its way
}

function closePairing() {
  closeBigQr();
  stopPairing();
  closeCard('pairing-overlay');
}

function showSide(conn, ticket) {
  const nonce = secureToken();
  let key = '';
  let work = Promise.resolve();
  const hello = () => conn.send({ t: 'hi', nonce });
  if (conn.open) hello(); else conn.on('open', hello);
  const handle = async (msg) => {
    if (!msg || pairing.ticket !== ticket) { conn.close(); return; }
    if (msg.t === 'ticket' && !key) {
      if (!connectionId(conn) || msg.mac !== await proofFor(ticket, 'scan', nonce, conn, 'pairing')) { conn.close(); return; }
      key = secureToken();
      conn.send({ ...myProfile(), t: 'pair', key, inbox: myInbox(), mac: await proofFor(ticket, 'show', String(msg.nonce), conn, 'pairing') });
    } else if (msg.t === 'paired' && key) {
      closePairing(); // works once
      addPair(key, msg);
    }
  };
  conn.on('data', (msg) => { work = work.then(() => handle(msg)).catch(() => conn.close()); });
}

/* The side that scanned it */

function scanSide(ticket) {
  return new Promise((resolve, reject) => {
    const peer = new Peer({ debug: 0, config: PEER_CONFIG });
    const nonce = secureToken();
    let settled = false;
    let asked = false;
    let work = Promise.resolve();
    const end = (how) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      setTimeout(() => peer.destroy(), 500);
      how();
    };
    const timer = setTimeout(() => end(reject), PAIRING_WAIT_MS);
    peer.on('error', () => end(reject));
    peer.on('open', async () => {
      const conn = peer.connect(await pairingPlace(ticket), { reliable: true, serialization: 'binary', metadata: { version: VERSION } });
      if (!conn) { end(reject); return; }
      const handle = async (msg) => {
        if (settled || !msg) return;
        if (msg.t === 'hi' && !asked) {
          asked = true;
          conn.send({ t: 'ticket', nonce, mac: await proofFor(ticket, 'scan', String(msg.nonce), conn, 'pairing') });
        } else if (msg.t === 'pair' && asked) {
          if (!connectionId(conn) || msg.mac !== await proofFor(ticket, 'show', nonce, conn, 'pairing') || !/^[0-9a-f]{48}$/.test(msg.key)) { end(reject); return; }
          conn.send({ ...myProfile(), t: 'paired', inbox: myInbox() });
          end(() => { addPair(msg.key, msg); resolve(); });
        }
      };
      conn.on('data', (msg) => { work = work.then(() => handle(msg)).catch(() => end(reject)); });
      conn.on('close', () => end(reject));
      conn.on('error', () => end(reject));
    });
  });
}

async function useTicket(ticket) {
  if (pairing.busy || !TICKET_FORMAT.test(ticket) || !trustAvailable() || !window.Peer) return;
  if (ticket === pairing.ticket) return; // our own code
  pairing.busy = true;
  toast(t('Connecting\u2026'), true);
  const good = await scanSide(ticket).then(() => true, () => false);
  pairing.busy = false;
  if (!good) {
    failCard(t('Could not connect to the other device'), t('Keep the QR code open on the other device and check that both are online. If it was closed, show a new one.'), () => useTicket(ticket));
    return;
  }
  if (!sessionScreen()) {
    Main.onClickSettings();
    Main.onClickSettingsTab('trusted');
  }
}

// A phone's own camera opens DropNet with the code in the address. Opening a link is not enough to trust someone.
async function takeTicketLink() {
  const ticket = ticketFrom(location.hash);
  if (!ticket) return;
  history.replaceState(null, '', location.pathname + location.search);
  const answer = await askCard({ title: t('Trust the device that shows this QR code?'), text: t('After that, both devices can share with each other without a code or PIN.'), yes: t('Trust'), no: t('Cancel') });
  if (answer === 'yes') useTicket(ticket);
}
