/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Which way two devices reach each other, and what to say when they cannot.

'use strict';

/* NETWORKS */

const BLOCKED_FOR_MS = 75000;               // devices are called again every 20 seconds or so

function isPrivateAddress(a) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|127\.|f[cd]|fe80|::1$)/i.test(a) || a.endsWith('.local');
}

// 'same' | 'other' | '' when it cannot be told. A VPN or a guest network can look like another network.
async function networkOf(conn) {
  const pc = conn && conn.peerConnection;
  if (!pc) return '';
  const stats = await pc.getStats().catch(() => null);
  if (!stats) return '';
  let pair = null;
  for (const x of stats.values()) if (x.type === 'transport' && x.selectedCandidatePairId) pair = stats.get(x.selectedCandidatePairId);
  if (!pair) for (const x of stats.values()) if (x.type === 'candidate-pair' && x.state === 'succeeded' && (x.nominated || x.selected)) pair = x;
  const mine = pair && stats.get(pair.localCandidateId);
  const theirs = pair && stats.get(pair.remoteCandidateId);
  return mine && theirs ? networkFrom(mine, theirs) : '';
}

function networkFrom(mine, theirs) {
  const type = (x) => x.candidateType;
  const at = (x) => String(x.address || x.ip || '');
  if (type(mine) === 'relay' || type(theirs) === 'relay') return 'other';
  if (type(theirs) === 'host') return 'same';
  const a = at(mine);
  const b = at(theirs);
  if (type(theirs) === 'prflx' && (!b || isPrivateAddress(b))) return 'same';
  if (a && a === b) return 'same'; // both behind one router
  if (a.includes(':') && b.includes(':') && a.split(':').slice(0, 4).join() === b.split(':').slice(0, 4).join()) return 'same';
  return 'other';
}

// Asked a little later, when the browser has settled on the best way.
function noteNetwork(conn, done) {
  setTimeout(async () => { if (conn.open) done(await networkOf(conn)); }, 1500);
}

function noteLinkNetwork(link) {
  noteNetwork(link.conn, (kind) => { link.network = kind; renderTrusted(); });
}

function noteRoomNetwork(conn) {
  noteNetwork(conn, (kind) => {
    if (conn._network === kind) return;
    conn._network = kind;
    if (kind === 'other') toast(t('{name} is on another network. Sharing may be slower', { name: sendName(conn) }), true);
    if (state.live && kind === 'other') offerWifi();
    if (state.live) renderDevices();
    else $('net-note').hidden = kind !== 'other';
  });
}

/* DropNet is open on the other side, but the devices cannot reach each other */

function markBlocked(pairId) {
  if (!trustedPairs().some((p) => p.id === pairId) || linksOf(pairId).length) return;
  nearby.blocked.set(pairId, Date.now());
  renderNearby();
}

// A call that was answered but never came through. Without an answer the device is just offline.
function noteFailedCall(conn, pc, pairId, wasOpen) {
  if (wasOpen || !pc || !pc.remoteDescription) return;
  const known = pairId || (trustedPairs().find((p) => p.inbox && p.inbox === conn.peer) || {}).id;
  if (known) markBlocked(known);
}

function showBlocked(name) {
  $('blocked-title').textContent = t('Can\u2019t connect to {name}', { name });
  $('blocked-text').textContent = t('{name} has DropNet open, but one of your networks is blocking the connection.', { name });
  openCard('blocked-overlay');
}

function retryBlocked() {
  closeCard('blocked-overlay');
  nearby.blocked.clear();
  serviceAnswered();
  nearby.dialedAt = 0;
  startNearby();
  renderTrusted();
  toast(t('Trying again\u2026'));
}
