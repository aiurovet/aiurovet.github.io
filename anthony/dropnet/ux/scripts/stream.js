/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Playing a file that is still on the other device.
//
// The player asks for parts of an address that exists only inside this browser (see "stream/" in
// sw.js). The service worker passes each question to this page, which fetches that part from the
// owner over the room's own connection. Nothing is saved.

'use strict';

/* STREAMING */

const BLOCK = 512 * 1024;
const BLOCKS_AHEAD = 8;                     // fetched before the player asks
const BLOCKS_KEPT = 64;                     // 32 MB
const RANGE_MAX = 1024 * 1024;              // most that one question may ask for
const ASKS_MAX = 6;                         // questions under way at a time
const RANGE_WAIT_MS = 60000;                // a closed connection is noticed at once, without this
const RECONNECT_WAIT_MS = 60000;
const PICTURE_STREAM_MAX = 40 * 1024 * 1024;
const PAGE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

const ranges = { waiting: new Map(), blocks: new Map(), next: 0, serving: new Map(), servedAt: 0, queue: [], active: 0, cameAt: 0 };

function canStreamFile(f) {
  if (!f || f.own || f.file || !f.play || !f.size) return false;
  if (!navigator.serviceWorker || !navigator.serviceWorker.controller) return false;
  const type = typeOf({ type: f.mime }, f.name);
  return /^(video|audio)\//.test(type) || (/^image\/(?!svg)/.test(type) && f.size <= PICTURE_STREAM_MAX);
}

function streamUrl(f) {
  return `stream/${PAGE_ID}/${f.uid}/${encodeURIComponent(f.name)}`;
}

/* Asking the owner for a part */

function askRange(getConn, uid, start, length, tries = 4, until = Date.now() + RECONNECT_WAIT_MS) {
  return new Promise((resolve, reject) => {
    const again = (why) => {
      if (tries <= 1) { reject(new Error(why)); return; }
      setTimeout(() => askRange(getConn, uid, start, length, tries - 1).then(resolve, reject), 1000);
    };
    const conn = getConn();
    if (conn === null) { reject(new Error('gone')); return; }
    if (!conn || !conn.open) { // reconnecting
      if (Date.now() > until) { reject(new Error('no answer')); return; }
      setTimeout(() => askRange(getConn, uid, start, length, tries, until).then(resolve, reject), 300);
      return;
    }
    const id = ++ranges.next;
    const over = () => { clearTimeout(timer); ranges.waiting.delete(id); conn.off('close', lost); };
    const lost = () => { over(); again('no answer'); };
    const timer = setTimeout(lost, RANGE_WAIT_MS);
    conn.on('close', lost);
    ranges.waiting.set(id, {
      conn,
      done(msg) {
        over();
        const data = msg.data instanceof ArrayBuffer ? msg.data
          : ArrayBuffer.isView(msg.data) ? msg.data.buffer.slice(msg.data.byteOffset, msg.data.byteOffset + msg.data.byteLength) : null;
        if (data && data.byteLength === length) { ranges.cameAt = Date.now(); resolve(data); } else again('refused');
      },
    });
    conn.send({ t: 'range', id, uid, start, length });
  });
}

function onRangeData(conn, msg) {
  const x = ranges.waiting.get(msg.id);
  if (x && x.conn === conn) x.done(msg);
}

/* Answering for our own files, or for a guest's file in our room */

async function onRange(conn, msg) {
  const { id, uid, start, length } = msg;
  const refuse = () => { if (conn.open) conn.send({ t: 'range-data', id }); };
  const busy = ranges.serving.get(conn) || 0;
  if (![id, uid, start, length].every(Number.isSafeInteger) || start < 0 || length < 1 || length > RANGE_MAX || busy > 64) { refuse(); return; }
  ranges.serving.set(conn, busy + 1);
  ranges.servedAt = Date.now();
  try {
    let data = null;
    if (state.live) {
      const who = idOf(conn);
      const own = state.files.find((f) => f.uid === uid && canSee(f, who));
      const guest = state.guestFiles.find((f) => f.uid === uid && canSee(f, who));
      const f = own || guest;
      if (!f || start + length > f.size) { refuse(); return; }
      data = own ? await own.file.slice(start, start + length).arrayBuffer() : await askRange(() => ownerConn(guest), guest.ref, start, length, 2);
    } else {
      const f = state.offers.find((x) => x.uid === uid);
      if (!f || start + length > f.size) { refuse(); return; }
      data = await f.file.slice(start, start + length).arrayBuffer();
    }
    while (conn.open && conn.dataChannel && conn.dataChannel.bufferedAmount > HIGH_WATER) await drain(conn.dataChannel);
    if (conn.open) conn.send({ t: 'range-data', id, data });
  } catch (err) {
    refuse();
  } finally {
    const left = (ranges.serving.get(conn) || 1) - 1;
    if (left) ranges.serving.set(conn, left); else ranges.serving.delete(conn);
  }
}

function ownerConn(f) {
  const owner = [...state.members.values()].find((x) => x.id === f.ownerId);
  return owner ? owner.conn : null;
}

/* Feeding the player */

// The part the player waits for goes first; parts fetched ahead for a place it has left are dropped.
function streamBlock(f, n, urgent = false) {
  const key = `${f.uid}:${n}`;
  const known = ranges.blocks.get(key);
  if (known) {
    ranges.blocks.delete(key); // keep the most recently used last
    ranges.blocks.set(key, known);
    const queued = urgent && ranges.queue.find((x) => x.key === key);
    if (queued) queued.urgent = ++ranges.next;
    return known;
  }
  const start = n * BLOCK;
  const length = Math.min(BLOCK, f.size - start);
  const getConn = state.live ? () => ownerConn(f) : () => (state.rx.token ? (state.rx.asking ? undefined : state.rx.conn || undefined) : null);
  const wanted = new Promise((resolve, reject) => {
    ranges.queue.push({
      key, uid: f.uid, n, resolve, reject, urgent: urgent ? ++ranges.next : 0,
      ask: () => askRange(getConn, state.live ? f.ref : f.uid, start, length),
    });
  });
  ranges.blocks.set(key, wanted);
  wanted.catch(() => { if (ranges.blocks.get(key) === wanted) ranges.blocks.delete(key); });
  nextAsk();
  while (ranges.blocks.size > BLOCKS_KEPT) ranges.blocks.delete(ranges.blocks.keys().next().value);
  return wanted;
}

function nextAsk() {
  while (ranges.active < ASKS_MAX && ranges.queue.length) {
    const job = ranges.queue.reduce((a, b) => (b.urgent > a.urgent ? b : a)); // else the oldest
    ranges.queue.splice(ranges.queue.indexOf(job), 1);
    ranges.active++;
    job.ask().then(job.resolve, job.reject).finally(() => { ranges.active--; nextAsk(); });
  }
}

function dropQueued(test) {
  const out = ranges.queue.filter(test);
  ranges.queue = ranges.queue.filter((x) => !out.includes(x));
  for (const x of out) { ranges.blocks.delete(x.key); x.reject(new Error('not needed')); }
}

// One question from the service worker. The answer may be shorter than asked; it then asks on.
async function answerPlayer(msg, port) {
  const f = state.rx.files.find((x) => x.uid === msg.uid);
  if (!canStreamFile(f) || msg.start >= f.size) { port.postMessage({ size: f ? f.size : 0 }); return; }
  try {
    const n = Math.floor(msg.start / BLOCK);
    dropQueued((x) => !x.urgent && x.uid === f.uid && (x.n < n || x.n > n + BLOCKS_AHEAD));
    const wanted = streamBlock(f, n, true);
    if (!/^image\//.test(typeOf({ type: f.mime }, f.name)) || !msg.ranged) {
      for (let i = 1; i <= BLOCKS_AHEAD && (n + i) * BLOCK < f.size; i++) streamBlock(f, n + i).catch(() => {});
    }
    const block = await wanted;
    const from = msg.start - n * BLOCK;
    const to = Math.min(block.byteLength, msg.end === null ? Infinity : msg.end + 1 - n * BLOCK);
    const data = block.slice(from, to);
    port.postMessage({ size: f.size, type: typeOf({ type: f.mime }, f.name), data }, [data]);
  } catch (err) {
    port.postMessage({ size: f.size });
  }
}

function forgetBlocks() {
  dropQueued(() => true);
  ranges.blocks.clear();
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.t === 'dropnet-range' && e.data.page === PAGE_ID && e.ports[0]) answerPlayer(e.data, e.ports[0]);
  });
}
