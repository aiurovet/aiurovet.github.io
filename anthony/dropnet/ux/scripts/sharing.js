/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Files both ways: guests offer files, and the device that opened the room passes them on.

'use strict';

/* SHARING */

// Who is who: every member has a short public id that others may see. Tokens stay secret.
const HOST_ID = 'host';
const RELAY_WINDOW = 8 * 1024 * 1024; // how far a guest may run ahead of the device it sends to

// True while this device is a guest in somebody's room.
function isGuest() {
  return state.role === 'pick' && !state.live;
}

function guestCanShare() {
  return isGuest() && !!state.rx.token && state.rx.hostCanTake;
}

// The list that newly added files go to: our own room, or what we offer in someone else's.
function myShares() {
  return isGuest() ? state.offers : state.files;
}

function shareByUid(uid) {
  return state.files.find((f) => f.uid === uid) || state.offers.find((f) => f.uid === uid);
}

function onSharesChanged() {
  if (isGuest()) sendOffers();
  else onHostFilesChanged();
}

/* Guest: offering files */

function sendOffers() {
  const conn = state.rx.conn;
  if (!guestCanShare() || !conn || !conn.open) return;
  conn.send({ t: 'offer', files: state.offers.map((f) => ({ uid: f.uid, name: f.name, size: f.size, mime: f.mime, category: f.category, to: f.to || '', note: f.note || '', at: f.taken || 0, play: !isOnce(f), ...lifeFor(f) })) });
}

// The room asks for one of our files, for itself or for another guest.
function onPull(conn, msg) {
  if (msg.t === 'pull') {
    if (state.offers.some((f) => f.uid === msg.uid)) {
      queueFile(conn, msg.uid, msg.offset, true);
      conn._jobs[conn._jobs.length - 1].who = String(msg.who || '').slice(0, 40);
      conn._jobs[conn._jobs.length - 1].passed = msg.here !== true; // the room only hands it on
    } else conn.send({ t: 'file-cancel', uid: msg.uid, reason: 'gone' });
    return;
  }
  for (const job of conn._jobs || []) {
    if (job.uid !== msg.uid) continue;
    if (msg.t === 'pull-ack' && Number.isFinite(msg.got)) job.acked = Math.max(job.acked, msg.got);
    if (msg.t === 'pull-cancel') job.cancelled = job.cancelled || 'receiver';
  }
}

/* Room: taking offers */

function memberOf(conn) {
  return state.members.get(conn._token);
}

function idOf(conn) {
  if (conn === hostPort) return HOST_ID;
  const member = memberOf(conn);
  return member ? member.id : '';
}

function canSee(file, id) {
  return !!id && (!file.to || toList(file).includes(id) || file.ownerId === id) && meantFor(file, id);
}

function takeOffers(conn, list) {
  const member = memberOf(conn);
  if (!member || !Array.isArray(list)) return;
  member.map = member.map || new Map(); // their uid -> ours, so a file keeps its number when they come back
  const before = new Set(state.guestFiles.filter((f) => f.ownerId === member.id).map((f) => f.uid));
  const now = [];
  const claims = new Map(state.guestFiles.map((f) => [f.uid, f.takenBy]));
  for (const raw of list.slice(0, 2000)) {
    if (!raw || !Number.isSafeInteger(raw.uid) || !Number.isSafeInteger(raw.size) || raw.size < 0 || typeof raw.name !== 'string') continue;
    if (!member.map.has(raw.uid)) member.map.set(raw.uid, ++state.uidSeq);
    now.push({
      uid: member.map.get(raw.uid), ref: raw.uid, ownerId: member.id, from: member.name, size: raw.size,
      name: raw.name.slice(0, 255) || 'unnamed', mime: String(raw.mime || '').slice(0, 100),
      category: byCat(raw.category).id, to: typeof raw.to === 'string' ? raw.to.slice(0, 1000) : '',
      note: cleanNote(raw.note), taken: countOf(raw.at),
      trusted: !!(conn._pair && conn._pair.admit),
      play: raw.play === true && raw.once !== true,
      ...takeLife(raw),
      takenBy: claims.get(member.map.get(raw.uid)) || '',
      thumb: member.thumbs && member.thumbs.get(raw.uid),
    });
  }
  state.guestFiles = [...state.guestFiles.filter((f) => f.ownerId !== member.id), ...now];
  const fresh = now.filter((f) => !before.has(f.uid) && canSee(f, HOST_ID));
  if (fresh.length) {
    const text = `${shownName(member.id, member.name)}: ${fresh.length === 1 ? fresh[0].name : t('{n} new files in the room', { n: fresh.length })}`;
    toast(text);
    if (state.settings.notifyFiles) notifyHidden('files', t('New files in DropNet'), text, 'new-files', 'drop');
  }
  broadcastManifest();
}

function dropOffers(memberId) {
  if (!state.guestFiles.some((f) => f.ownerId === memberId)) return;
  state.guestFiles = state.guestFiles.filter((f) => f.ownerId !== memberId);
  if (state.live) broadcastManifest();
}

// Each device gets its own list: only what it may see, with its own files marked.
function manifestFor(conn) {
  const id = idOf(conn);
  const list = [...state.files, ...state.guestFiles].filter((f) => canSee(f, id));
  return list.map((f) => ({
    uid: f.uid, name: f.name, size: f.size, mime: f.mime, category: f.category,
    ...(f.from && f.ownerId !== id ? { from: f.from } : {}),
    ...((f.file || f.play) && !isOnce(f) ? { play: true } : {}),
    ...lifeFor(f),
    ...(f.ownerId === id ? { own: true, ref: f.ref } : {}),
    ...(toList(f).includes(id) ? (toList(f).length > 1 ? { some: true } : { forYou: true }) : {}),
    ...(f.note ? { note: f.note } : {}),
    ...(f.taken ? { at: f.taken } : {}),
  }));
}

function peopleFor(conn) {
  const id = idOf(conn);
  const list = [{ id: HOST_ID, name: state.hostName, look: myLook() }];
  for (const member of state.members.values()) list.push({ id: member.id, name: member.name, ...(member.look ? { look: member.look } : {}) });
  return list.filter((p) => p.id !== id);
}

/* Room: passing files on */

// The list is made anew whenever its owner changes something.
function guestFileNow(file) {
  return state.guestFiles.find((f) => f.uid === file.uid) || file;
}

function relayFile(conn, job, file) {
  const owner = [...state.members.values()].find((x) => x.id === file.ownerId);
  const src = owner && owner.conn;
  if (!src || !src.open) { stopFile(conn, job.uid, 'gone'); return Promise.resolve(); }
  // One file at a time from each guest, for the same reason as in queueFile().
  const run = (src._pulling || Promise.resolve()).then(() => new Promise((resolve) => {
    if (!conn.open || job.cancelled || !src.open) { stopFile(conn, job.uid, job.cancelled || 'gone'); resolve(); return; }
    const relay = { conn, job, file, got: job.offset, sent: job.offset, acked: job.offset, startedAt: Date.now(), chain: Promise.resolve() };
    relay.finish = () => { clearInterval(relay.timer); if (src._relay === relay) src._relay = null; resolve(); };
    // Watches for a cancel, or for either side leaving.
    relay.timer = setInterval(() => {
      if (!src.open) { relay.dead = true; stopFile(conn, job.uid, 'error'); relay.finish(); return; }
      if ((job.cancelled || !conn.open) && !relay.stopping) {
        relay.stopping = true;
        src.send({ t: 'pull-cancel', uid: file.ref });
      }
    }, 200);
    src._relay = relay;
    src.send({ t: 'pull', uid: file.ref, offset: job.offset, who: conn === hostPort ? state.hostName : state.devices.get(conn.peer) || '', here: conn === hostPort }); // not our own name for them
  }));
  src._pulling = run;
  return run;
}

// Everything a guest sends while we are pulling a file from it.
function onRelayData(src, msg) {
  const relay = src._relay;
  if (!relay) return false;
  const { conn, job, file } = relay;
  if (msg instanceof ArrayBuffer || ArrayBuffer.isView(msg)) {
    if (relay.stopping) return true;
    const size = msg.byteLength;
    relay.got += size;
    if (relay.got > file.size) { relay.stopping = true; job.cancelled = 'error'; src.send({ t: 'pull-cancel', uid: file.ref }); return true; }
    relay.chain = relay.chain.then(async () => {
      const dc = conn.dataChannel;
      while (conn.open && ((dc && dc.bufferedAmount > warmth(conn, HIGH_WATER)) || conn.bufferSize > 0)) await new Promise((r) => setTimeout(r, 15));
      if (!conn.open || relay.stopping || relay.dead) return;
      conn.send(msg);
      relay.sent += size;
      if (relay.sent - relay.acked >= DISK_BATCH / 4 && src.open) {
        relay.acked = relay.sent;
        src.send({ t: 'pull-ack', uid: file.ref, got: relay.sent });
      }
      if (conn !== hostPort) updateSendProgress(conn, job.uid, relay.sent, file.size, relay.startedAt);
    });
    return true;
  }
  if (!msg || msg.uid !== file.ref) return false;
  if (msg.t === 'file-start') {
    if (relay.got !== msg.offset) relay.got = relay.sent = relay.acked = Number(msg.offset) || 0;
    conn.send({ t: 'file-start', uid: job.uid, name: file.name, mime: file.mime, size: file.size, offset: relay.got });
    return true;
  }
  if (msg.t === 'file-end') {
    relay.chain = relay.chain.then(() => {
      if (relay.dead) return;
      if (conn.open) conn.send({ t: 'file-end', uid: job.uid });
      if (conn !== hostPort) finishSendStatus(conn, job.uid, file, relay.startedAt);
      job.whole = true;
      finishOnce(conn, job.uid, guestFileNow(file));
      relay.finish();
    });
    return true;
  }
  if (msg.t === 'file-cancel') {
    stopFile(conn, job.uid, job.cancelled || msg.reason);
    relay.finish();
    return true;
  }
  return false;
}

/* Room: picking up files ourselves */

// Looks like a connected guest, but lives on this device, so the room can use the receiver code.
const hostPort = {
  peer: 'this-device', open: true, bufferSize: 0, metadata: { version: VERSION }, _token: HOST_ID,
  send(msg) { queueMicrotask(() => { if (state.live) onRxData(msg); }); },
};
const hostRequests = {
  open: true, peer: 'this-device',
  send(msg) {
    if (msg.t === 'get') queueFile(hostPort, msg.uid, msg.offset);
    if (msg.t === 'cancel') cancelJobs(hostPort, msg.uid);
    if (msg.t === 'got') onGot(hostPort, msg.uid);
    if (msg.t === 'sum-get') answerSum(hostPort, msg.uid);
    if (msg.t === 'sum-ok') noteSumOk(hostPort, msg);
  },
  close() {},
};

function startHostReceiver() {
  resetReceiver();
  state.guestFiles = [];
  state.offers = [];
  hostPort._jobs = [];
  hostPort._serving = Promise.resolve();
  state.rx.conn = hostRequests;
  state.rx.hostHasSums = true;
  refreshHostReceiver();
}

function refreshHostReceiver() {
  const rx = state.rx;
  rx.files = keepPicked(rx.files, state.guestFiles.filter((f) => canSee(f, HOST_ID)));
  rx.queue = rx.queue.filter((q) => rx.files.some((f) => f.uid === q.uid));
  renderRxList();
  autoSaveTrusted();
}

function cancelJobs(conn, uid) {
  for (const job of conn._jobs || []) if (job.uid === uid) job.cancelled = job.cancelled || 'receiver';
}

/* Choosing who gets a file */

function knownPeople() {
  if (isGuest()) return state.rx.people.map((p) => ({ id: p.id, name: shownName(p.id, p.name) }));
  return [...state.members.values()].map((x) => ({ id: x.id, name: shownName(x.id, x.name) }));
}

// Everyone, or one or more people: the ids in "to" have a comma between them.
function toList(file) {
  return file.to ? file.to.split(',') : [];
}

function toNames(file) {
  if (file.toPairs) return file.toName;
  const people = knownPeople();
  const names = toList(file).map((id) => (people.find((p) => p.id === id) || {}).name || t('Device that left'));
  return names.length > 3 ? `${names.slice(0, 2).join(', ')} +${names.length - 2}` : names.join(', ');
}

// Returns a picker for one of our own files, or null when there is nobody to choose from.
function recipientPicker(file) {
  const people = knownPeople();
  if (!people.length && !file.to && !file.toPairs) return null;
  const several = !isGuest() || state.rx.hostHasSeveral; // an older room knows one or everyone
  const el = document.createElement('div');
  el.className = 'file-to';
  const paint = () => {
    const at = el.contains(document.activeElement) ? document.activeElement.dataset.part : '';
    const chosen = toList(file);
    const add = (id, label, on, pick) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (on ? ' selected' : '');
      btn.dataset.part = 'to-' + id;
      btn.textContent = label;
      btn.setAttribute('aria-pressed', String(on));
      btn.onclick = () => { if (!pick()) return; file.toPairs = null; paint(); onSharesChanged(); };
      el.appendChild(btn);
    };
    el.replaceChildren();
    if (file.toPairs) add('share', file.toName, true, () => false);
    add('all', t('Everyone'), !file.to && !file.toPairs, () => { file.to = ''; return true; });
    const known = people.map((p) => [p.id, p.name]);
    for (const id of chosen) if (!people.some((p) => p.id === id)) known.push([id, t('Device that left')]); // stays private
    for (const [id, name] of known) {
      const on = chosen.includes(id);
      add(id, name, on, () => {
        // Taking away the last one must not show the file to everyone: that takes a tap on Everyone.
        if (on && chosen.length === 1) return false;
        file.to = (on ? chosen.filter((x) => x !== id) : several ? [...chosen, id] : [id]).join(',');
        return true;
      });
    }
    if (at) el.querySelector(`[data-part="${at}"]`)?.focus({ preventScroll: true });
  };
  paint();
  return el;
}

/* A note that is shown under the name */

const NOTE_MAX = 120;

function cleanNote(text) {
  return typeof text === 'string' ? text.replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX) : '';
}

function noteBox(file) {
  const el = document.createElement('input');
  el.className = 'text-input';
  el.maxLength = NOTE_MAX;
  el.autocomplete = 'off';
  el.placeholder = t('Add a short note');
  el.value = file.note || '';
  el.onkeydown = (e) => { if (e.key === 'Enter') el.blur(); };
  el.onchange = () => { file.note = cleanNote(el.value); onSharesChanged(); };
  return el;
}

function showNote(row, note) {
  if (!note) return;
  const el = document.createElement('div');
  el.className = 'file-note';
  el.dir = 'auto';
  el.textContent = note;
  row.querySelector('.file-name').after(el);
}

/* Picking several files */

function toggleSelecting(on) {
  const rx = state.rx;
  rx.selecting = on;
  rx.selected = new Set();
  renderRxList();
}

function refreshSelection() {
  const rx = state.rx;
  const has = rx.files.filter((f) => !f.own).length > 1;
  if (!has) rx.selecting = false;
  const live = new Set(rx.files.map((f) => f.uid));
  rx.selected = new Set([...rx.selected].filter((u) => live.has(u)));
  $('btn-select').hidden = !has || rx.selecting;
  $('select-bar').hidden = !rx.selecting;
  const open = rx.files.filter((f) => !f.own && !rx.saves.has(f.uid) && (rx.filter === 'all' || f.category === rx.filter));
  const wanted = open.length;
  const size = wanted ? ` \u00b7 ${formatSize(open.reduce((sum, f) => sum + f.size, 0))}` : '';
  $('btn-pick-all').hidden = rx.selecting || !rx.files.some((f) => !f.own);
  $('btn-pick-all').disabled = rx.filter !== 'all' && !wanted;
  $('btn-pick-all').textContent = rx.filter === 'all' ? t('Pick up all files') + size : t('Pick up: {what}', { what: `${t(byCat(rx.filter).name)} (${wanted})` }) + size;
  $('btn-pick-selected').textContent = `${t('Pick up selected')} \u00b7 ${rx.selected.size}`;
  $('btn-pick-selected').disabled = $('btn-zip-selected').disabled = !rx.selected.size;
}

function pickSelected(asZip) {
  const rx = state.rx;
  const uids = [...rx.selected];
  const files = rx.files.filter((f) => rx.selected.has(f.uid));
  if (asZip && rx.zip) { toast(t('Preparing ZIP…')); return; }
  toggleSelecting(false);
  if (asZip && files.reduce((sum, f) => sum + f.size, 0) > ZIP_MAX_SIZE) {
    toast(t('Too big for one ZIP, so the files are saved separately'));
    asZip = false;
  }
  if (asZip) {
    rx.zip = { left: new Set(uids), uids };
    toast(t('Preparing ZIP…'));
  }
  for (const uid of uids) {
    if (rx.saves.has(uid)) {
      if (asZip) rx.zip.left.delete(uid);
      else { const save = rx.saves.get(uid); triggerDownload(save.url, savedName(nameOf(uid), save.from, save.at)); }
      continue;
    }
    if (rx.waiting === uid || (rx.active && rx.active.uid === uid) || rx.queue.some((q) => q.uid === uid)) continue;
    rx.queue.push({ uid, manual: true });
  }
  renderRxList();
  pumpQueue();
  finishZip();
}

// Called whenever a file arrives, fails or is cancelled.
function settleZip(uid) {
  const zip = state.rx.zip;
  if (!zip || !zip.left.has(uid)) return false;
  zip.left.delete(uid);
  finishZip();
  return true;
}

async function finishZip() {
  const rx = state.rx;
  const zip = rx.zip;
  if (!zip || zip.left.size) return;
  rx.zip = null;
  const used = new Set();
  const items = [];
  for (const uid of zip.uids) {
    const save = rx.saves.get(uid);
    if (!save) continue;
    const name = savedName(save.name || 'file', save.from, save.at).replace(/[\\/]/g, '_');
    const dot = name.lastIndexOf('.') > 0 ? name.lastIndexOf('.') : name.length;
    let path = name;
    for (let n = 2; used.has(path.toLowerCase()); n++) path = `${name.slice(0, dot)} (${n})${name.slice(dot)}`;
    used.add(path.toLowerCase());
    items.push({ path, file: save.blob });
  }
  if (!items.length) return;
  try {
    const blob = await makeZip(items, t('Preparing ZIP…'));
    const n = zipSaved(items, blob);
    const url = URL.createObjectURL(blob);
    triggerDownload(url, 'DropNet files.zip');
    toast(n ? t('Download started, {n}% smaller', { n }) : t('Download started'));
    setTimeout(() => URL.revokeObjectURL(url), 10 * 60 * 1000);
  } catch (err) {
    toast(t('Something went wrong - try again'));
  }
}
