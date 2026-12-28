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
// Films that need more than the connection gives are loaded ahead before they play.
// Most that is loaded ahead. Chrome and its relatives keep large Blobs on disk; others may not.
const LEAD_MAX = (navigator.userAgentData || /Chrome\//.test(navigator.userAgent) ? 2048 : 384) * 1024 * 1024;
const QUICK_S = 10;                         // a quick start waits this long, then loads on while playing
const LEAD_SPARE = 1.15;
const SPEED_MS = 6000;                      // measured over this long
const PICTURE_STREAM_MAX = 40 * 1024 * 1024;
const PAGE_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);

const ranges = { waiting: new Map(), blocks: new Map(), next: 0, serving: new Map(), servedAt: 0, queue: [], active: 0, cameAt: 0, came: [], total: 0, busyAt: 0, ready: new Set(), base: null };

function canStreamFile(f) {
  return couldStreamFile(f) && !!navigator.serviceWorker.controller;
}

// Right after the first start the service worker may not serve this page yet.
async function streamReady() {
  const sw = navigator.serviceWorker;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = Date.now() + 10000;
  while (!sw.controller && Date.now() < until) {
    const reg = await sw.getRegistration().catch(() => null);
    if (reg && reg.active) reg.active.postMessage({ t: 'dropnet-claim' });
    await wait(250);
  }
  return !!sw.controller;
}

function couldStreamFile(f) {
  if (!f || f.own || f.file || !f.play || !f.size || !navigator.serviceWorker) return false;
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
        if (data && data.byteLength === length) { ranges.cameAt = Date.now(); ranges.came.push([ranges.cameAt, length]); ranges.total += length; resolve(data); } else again('refused');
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
  wanted.then(() => { if (ranges.blocks.get(key) === wanted) ranges.ready.add(key); }, () => { if (ranges.blocks.get(key) === wanted) ranges.blocks.delete(key); });
  nextAsk();
  dropOld();
  return wanted;
}

function dropOld() {
  const lead = ranges.base === null ? 0 : LEAD_MAX / BLOCK;
  while (ranges.blocks.size > BLOCKS_KEPT + lead) {
    let key = ranges.blocks.keys().next().value; // the one used longest ago
    if (lead) { // or else the one farthest behind the player
      let least = ranges.base - BLOCKS_AHEAD;
      for (const k of ranges.blocks.keys()) { const n = Number(k.split(':')[1]); if (n < least) { least = n; key = k; } }
    }
    ranges.blocks.delete(key);
    ranges.ready.delete(key);
  }
}

function nextAsk() {
  while (ranges.active < ASKS_MAX && ranges.queue.length) {
    const job = ranges.queue.reduce((a, b) => (b.urgent > a.urgent ? b : a)); // else the oldest
    ranges.queue.splice(ranges.queue.indexOf(job), 1);
    if (!ranges.active++) ranges.busyAt = Date.now();
    // As a Blob the browser may keep it on disk instead of in memory.
    job.ask().then((data) => job.resolve(new Blob([data])), job.reject).finally(() => { ranges.active--; nextAsk(); });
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
    let block = await wanted;
    const from = msg.start - n * BLOCK;
    const to = Math.min(block.size, msg.end === null ? Infinity : msg.end + 1 - n * BLOCK);
    let data;
    try {
      data = await block.slice(from, to).arrayBuffer();
    } catch (err) { // the browser ran out of room and lost it
      ranges.blocks.delete(`${f.uid}:${n}`);
      ranges.ready.delete(`${f.uid}:${n}`);
      block = await streamBlock(f, n, true);
      data = await block.slice(from, to).arrayBuffer();
    }
    port.postMessage({ size: f.size, type: typeOf({ type: f.mime }, f.name), data }, [data]);
  } catch (err) {
    port.postMessage({ size: f.size });
  }
}

function forgetBlocks() {
  dropQueued(() => true);
  ranges.blocks.clear();
  ranges.ready.clear();
  ranges.base = null;
}

/* Loading ahead, for films that need more than the connection gives */

// Bytes per second lately; 0 when it is not known, as when little was asked for.
function streamSpeed(since) {
  const now = Date.now();
  const from = Math.max(since, now - SPEED_MS, ranges.active ? ranges.busyAt : now);
  ranges.came = ranges.came.filter((x) => x[0] > now - SPEED_MS);
  const bytes = ranges.came.reduce((sum, x) => sum + (x[0] > from ? x[1] : 0), 0);
  return now - from < 700 || bytes < 2 * BLOCK ? 0 : bytes * 1000 / (now - from);
}

function loadAhead(f, el, say) {
  const box = $('preview-ahead');
  let since = Date.now();       // measured from here
  let holding = false;
  let full = false;             // wait until the rest can play without a stop
  let done = false;             // all of it is here
  let never = false;            // the person chose to play at once
  let ours = false;             // the next "play" event comes from here
  let shown = 0;
  let waits = 0;
  let began = null;             // when this wait began, and what had come by then
  const known = () => Number.isFinite(el.duration) && el.duration > 0;
  const at = () => Math.min(Math.ceil(f.size / BLOCK) - 1, Math.floor(el.currentTime / el.duration * f.size / BLOCK));
  const loaded = () => {
    let n = at();
    const from = n;
    while (ranges.ready.has(`${f.uid}:${n}`)) n++;
    return n * BLOCK >= f.size ? Infinity : (n - from) * BLOCK;
  };
  // How much must be here for the rest to play without a stop, as far as can be told.
  let rate = 0;
  const needed = () => {
    let speed = streamSpeed(since);
    if (!speed) return null;
    // A short burst must not end the wait too early.
    if (began && Date.now() - began.at > SPEED_MS) speed = Math.min(speed * 1.1, (ranges.total - began.total) * 1000 / (Date.now() - began.at));
    rate = speed;
    const left = f.size * (1 - el.currentTime / el.duration) * LEAD_SPARE;
    return Math.max(0, Math.min(left - speed * (el.duration - el.currentTime), LEAD_MAX * 0.9));
  };
  const target = (need) => (full ? need : Math.min(need, rate * QUICK_S));
  const blocks = Math.ceil(f.size / BLOCK);
  const fill = () => {
    if (ranges.base === null || done) return;
    ranges.base = at();
    const most = Math.min(blocks, LEAD_MAX / BLOCK);
    for (let i = 0; i < most && ranges.queue.length < ASKS_MAX; i++) {
      const n = ranges.base + i;
      if (n >= blocks && blocks > most) break;
      if (!ranges.blocks.has(`${f.uid}:${n % blocks}`)) streamBlock(f, n % blocks).catch(() => {}); // the start comes last
    }
  };
  const showLoaded = () => {
    if (done) return;
    if (ranges.ready.size >= blocks) {
      done = true;
      box.hidden = true;
      if (!el.paused) say('Playing from the other device. Pick up the file to keep it.');
      toast(t('Video fully loaded'));
      notifyHidden('transfers', t('Video fully loaded'), f.name, 'film', 'receive');
      return;
    }
    const part = Math.min(99, Math.floor(100 * ranges.ready.size / blocks));
    $('preview-ahead-bar').value = part;
    $('preview-ahead-left').textContent = t('{n}% loaded', { n: part });
    $('btn-play-now').hidden = true;
    const need = never ? null : needed();
    if (never || full) $('btn-wait-smooth').hidden = true;
    else if (need !== null) $('btn-wait-smooth').hidden = loaded() >= need;
    box.hidden = false;
  };
  const hold = () => {
    if (holding || never) return;
    holding = true;
    shown = 0;
    began = { at: Date.now(), total: ranges.total };
    $('preview-ahead-left').textContent = '';
    if (ranges.base === null) ranges.base = at();
    el.pause();
    say(full ? 'This video needs a faster connection. Loading ahead so it plays smoothly.' : 'Loading a little first. The rest loads while you watch.');
    $('preview-ahead-bar').value = 0;
    $('btn-play-now').hidden = false;
    $('btn-wait-smooth').hidden = full;
    box.hidden = false;
    fill();
  };
  const go = () => {
    holding = false;
    began = null;
    say('Playing from the other device. Pick up the file to keep it.');
    showLoaded();
    if (el.paused) { ours = true; Promise.resolve(el.play()).catch(() => { ours = false; }); }
  };
  const check = () => {
    if (holding || never || done || !known()) return;
    const need = needed();
    if (need !== null && need > 2 * BLOCK && loaded() < target(need) * 0.7) hold();
  };
  $('btn-wait-smooth').onclick = () => { full = true; holding = false; hold(); };
  $('btn-play-now').onclick = () => { never = true; go(); };
  // The first decision, as soon as the length of the film and the speed are known.
  let first = 0;
  let deciding = 0;             // paused for a moment, until the speed is known
  el.addEventListener('loadedmetadata', () => {
    if (first) return;
    first = Date.now();
    check();
    if (!holding && needed() === null && !el.paused) { deciding = Date.now(); el.pause(); }
  });
  el.addEventListener('play', () => {
    if (ours) { ours = false; return; }
    deciding = 0;
    if (holding) { never = true; go(); return; } // the player's own button
    check();
  });
  el.addEventListener('waiting', () => { waits = Date.now(); });
  el.addEventListener('playing', () => { waits = 0; if (ranges.base === null && !done && known()) ranges.base = at(); });
  const timer = setInterval(() => {
    if (!el.isConnected) { clearInterval(timer); box.hidden = true; return; }
    if (!known()) return;
    if (deciding) {
      if (needed() !== null || loaded() > 8 * BLOCK || Date.now() - deciding > 1500) {
        deciding = 0;
        check();
        if (!holding) go();
      }
      return;
    }
    if (holding) {
      const need = needed();
      const have = loaded();
      const enough = need === null ? null : target(need);
      if (enough !== null && have < enough && Date.now() - began.at > 2000) $('preview-ahead-left').textContent = formatEta((enough - have) / rate);
      if (enough !== null) shown = Math.max(shown, Math.min(99, 100 * have / Math.max(enough, 1)));
      $('preview-ahead-bar').value = shown;
      const late = !full && have > 4 * BLOCK && Date.now() - began.at > QUICK_S * 1500; // the speed keeps changing
      if (have === Infinity || late || (enough !== null && have >= enough)) go();
    } else if (!el.paused && ((first && Date.now() - first < 4000) || (waits && Date.now() - waits > 300))) check();
    if (!holding && ranges.base !== null) showLoaded();
    fill();
  }, 300);
  return () => holding;
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data && e.data.t === 'dropnet-range' && e.data.page === PAGE_ID && e.ports[0]) answerPlayer(e.data, e.ports[0]);
  });
}
