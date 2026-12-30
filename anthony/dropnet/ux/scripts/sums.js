/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// After a file has arrived, both devices work out a fingerprint of it. When they match, both show a tick.

'use strict';

/* ARRIVED PERFECTLY */

const SUMS_SINCE = '0.2.98';
const SUM_BLOCK = 4 * 1024 * 1024;          // read in blocks, so a big file never fills memory
let sumLine = Promise.resolve();            // one file at a time

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

// The fingerprint of the fingerprints of all blocks. Resolves to '' when the file cannot be read.
function sumOf(blob, wanted = () => true) {
  const run = sumLine.then(async () => {
    const sums = [];
    for (let at = 0; at < blob.size; at += SUM_BLOCK) {
      if (!wanted()) return '';
      sums.push(await crypto.subtle.digest('SHA-256', await blob.slice(at, at + SUM_BLOCK).arrayBuffer()));
    }
    return toHex(await crypto.subtle.digest('SHA-256', await new Blob([String(blob.size), ...sums]).arrayBuffer()));
  }).catch(() => '');
  sumLine = run;
  return run;
}

/* The device that picked it up */

function checkArrival(uid) {
  const { rx } = state;
  const save = rx.saves.get(uid);
  if (!save || !trustAvailable() || !askSum(uid)) return;
  save.check = 'busy';
  sumOf(save.blob, () => rx === state.rx && rx.saves.get(uid) === save).then((sum) => {
    save.sum = sum;
    compareSums(uid, save);
  });
}

function askSum(uid) {
  const { rx } = state;
  if (!rx.hostHasSums || !rx.conn || !rx.conn.open) return false;
  rx.conn.send({ t: 'sum-get', uid });
  return true;
}

// Back after a lost connection: the answers may have been lost with it.
function askSumsAgain() {
  for (const [uid, save] of state.rx.saves) if (save.check === 'busy' && save.theirs === undefined) askSum(uid);
}

function takeSum(msg) {
  const save = state.rx.saves.get(msg.uid);
  if (!save || save.check !== 'busy' || typeof msg.sum !== 'string') return;
  save.theirs = msg.sum;
  compareSums(msg.uid, save);
}

function compareSums(uid, save) {
  const { rx } = state;
  if (save.sum === undefined || save.theirs === undefined || rx.saves.get(uid) !== save) return;
  save.check = !save.sum || !save.theirs ? '' : save.sum === save.theirs ? 'good' : 'bad'; // '' - could not be checked
  if (save.check === 'good' && rx.conn && rx.conn.open) rx.conn.send({ t: 'sum-ok', uid });
  if (save.check === 'bad') {
    const file = rx.files.find((f) => f.uid === uid);
    rx.saves.delete(uid);
    URL.revokeObjectURL(save.url);
    if (save.diskName) removeDiskFile(save.diskName);
    pickUpFailed(uid, t('The copy of {file} is not the same as the original. Delete it and pick it up again.', { file: (file || save).name }));
  }
  renderRxList();
}

/* The device that sent it */

function answerSum(conn, uid) {
  const reply = (sum) => { if (conn.open) conn.send({ t: 'sum', uid, sum }); };
  const own = isGuest() ? state.offers.find((f) => f.uid === uid) : state.files.find((f) => f.uid === uid && canSee(f, idOf(conn)));
  if (own) {
    own.sum = own.sum || sumOf(own.file);
    own.sum.then(reply);
    return;
  }
  // A guest's file: only its owner can tell.
  const file = state.guestFiles.find((f) => f.uid === uid);
  const owner = file && canSee(file, idOf(conn)) && ownerConn(file);
  if (!owner || !owner.open || !supports(owner, SUMS_SINCE)) { reply(''); return; }
  owner._sums = (owner._sums || []).filter((x) => x.conn.open);
  owner._sums.push({ conn, uid, ref: file.ref, name: conn === hostPort ? state.hostName : state.devices.get(conn.peer) || '' });
  owner.send({ t: 'sum-get', uid: file.ref });
}

// The owner has answered: on to everyone who asked.
function passSum(owner, msg) {
  for (const x of owner._sums || []) {
    if (x.ref !== msg.uid || x.told || typeof msg.sum !== 'string') continue;
    x.told = true;
    if (x.conn.open) x.conn.send({ t: 'sum', uid: x.uid, sum: msg.sum });
  }
}

function noteSumOk(conn, msg) {
  const own = shareByUid(msg.uid);
  if (own) {
    own.goodFor = own.goodFor || new Set();
    own.goodFor.add(isGuest() ? String(msg.who || sendName(conn)).slice(0, 40) : sendName(conn));
    if (isGuest()) renderRxList(); else renderDropSoon();
    return;
  }
  for (const owner of [...state.conns.values()]) {
    const x = (owner._sums || []).find((y) => y.conn === conn && y.uid === msg.uid);
    if (!x) continue;
    owner._sums = owner._sums.filter((y) => y !== x);
    if (owner.open) owner.send({ t: 'sum-ok', uid: x.ref, who: x.name });
  }
}

/* Showing it */

function goodMark(who) {
  const el = document.createElement('div');
  el.className = 'file-good';
  el.textContent = ['\u2713 ' + t('Arrived perfectly'), who].filter(Boolean).join(' \u00b7 ');
  return el;
}
