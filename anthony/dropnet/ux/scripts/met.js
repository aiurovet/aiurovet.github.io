/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// People we keep sharing with by code. After a few times DropNet offers to add them.

'use strict';

/* COUNTING SHARES */

// A name proves nothing, so two devices that shared once keep a secret for recognizing each other.
// It is used for counting only: it opens no room and gives no access.
const MET_KEY = 'dropnet-met';
const MET_MAX = 100;
const MET_DAYS = 365;
const MET_ASK_EVERY = 3;

function readMet() {
  return readList(MET_KEY).filter((x) => KEY_FORMAT.test(x.key) && Date.now() - x.at < MET_DAYS * 86400000);
}

function saveMet(list) {
  try { localStorage.setItem(MET_KEY, JSON.stringify(list.slice(-MET_MAX))); } catch (err) { /* storage blocked */ }
}

function changeMet(id, change) {
  saveMet(readMet().map((x) => (x.id === id ? { ...x, ...change, at: Date.now() } : x)));
}

async function findMet(macs, side, nonce, conn) {
  if (!Array.isArray(macs) || !connectionId(conn)) return null;
  const given = new Set(macs.slice(0, MET_MAX));
  for (const x of readMet()) if (given.has(await proofFor(x.key, side, nonce, conn))) return x;
  return null;
}

function rememberMet(conn, key, name) {
  const entry = { id: secureToken().slice(0, 16), key, name: String(name).slice(0, 60), count: 0, at: Date.now() };
  saveMet([...readMet(), entry]);
  conn._met = entry.id;
}

// Room: asked a moment after someone was let in by PIN.
function startMet(conn) {
  if (!trustAvailable() || !supports(conn, '0.2.83')) return;
  setTimeout(async () => {
    if (!conn.open || conn._pair || conn._met) return;
    conn._metNonce = secureToken();
    const macs = await Promise.all(readMet().map((x) => proofFor(x.key, 'met-room', conn._metNonce, conn)));
    if (conn.open) conn.send({ t: 'met', nonce: conn._metNonce, macs });
  }, 2500);
}

// Guest: do we know this room's owner?
async function onMet(conn, msg) {
  if (msg.t === 'met-new' && KEY_FORMAT.test(msg.key)) { rememberMet(conn, msg.key, sendName(conn)); return; }
  if (msg.t === 'met-count' && conn._met) { countMet(conn._met, sendName(conn)); return; }
  if (msg.t !== 'met') return;
  const known = await findMet(msg.macs, 'met-room', String(msg.nonce), conn);
  if (known) conn._met = known.id;
  if (conn.open) conn.send({ t: 'met-is', mac: known ? await proofFor(known.key, 'met-guest', String(msg.nonce), conn) : '' });
}

async function onMetIs(conn, msg) {
  if (!conn._metNonce || conn._met) return;
  const nonce = conn._metNonce;
  conn._metNonce = '';
  const known = msg.mac ? await findMet([msg.mac], 'met-guest', nonce, conn) : null;
  if (known) { conn._met = known.id; return; }
  const key = secureToken();
  rememberMet(conn, key, state.devices.get(conn.peer) || '');
  if (conn.open) conn.send({ t: 'met-new', key });
}

function countMet(id, name) {
  const entry = readMet().find((x) => x.id === id);
  if (!entry) return 0;
  changeMet(id, { count: (entry.count || 0) + 1, ...(name ? { name } : {}) });
  return (entry.count || 0) + 1;
}

// Room: a file has arrived, in either direction. Each visit counts once, however many files.
function countShare(conn) {
  const member = conn && memberOf(conn);
  if (!member || member.counted || conn._pair) return;
  if (!conn._met) { if (supports(conn, '0.2.83')) setTimeout(() => { if (conn._met) countShare(conn); }, 4000); return; }
  member.counted = true;
  const count = countMet(conn._met, member.name);
  if (conn.open) conn.send({ t: 'met-count' });
  const entry = readMet().find((x) => x.id === conn._met);
  if (entry && !entry.never && count >= MET_ASK_EVERY && count % MET_ASK_EVERY === 0) setTimeout(askToAdd, 2500, conn, count);
}

async function askToAdd(conn, count) {
  const busy = () => openDialogs().length || document.hidden;
  for (let i = 0; i < 60 && busy() && conn.open; i++) await new Promise((r) => setTimeout(r, 1000));
  const member = memberOf(conn);
  if (busy() || !conn.open || !state.live || !member || conn._pair) return;
  const { name } = member;
  const answer = await askCard({
    title: t('Add {name} to your people?', { name }),
    text: t('You have shared with {name} {n} times. Once added, you can chat and share without a code.', { name, n: count }),
    yes: t('Add'), no: t('Not now'), extra: t('Don\u2019t ask again'),
  });
  if (answer === 'extra') changeMet(conn._met, { never: true });
  if (answer !== 'yes') return;
  if (!conn.open) { toast(t('Not connected')); return; }
  saveMet(readMet().filter((x) => x.id !== conn._met));
  offerTrust(conn, name, 'new');
}
