/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Asks first: before closing in the middle of something, before a file that may not fit, and before using mobile data.

'use strict';

/* CLOSING DROPNET. The browser asks in its own words, and only after the page was used. */

function busyNow() {
  const { rx } = state;
  return state.live || !!rx.active || rx.waiting !== null || rx.queue.length > 0 || [...state.sendStatus.values()].some((x) => !x.done);
}

window.addEventListener('beforeunload', (event) => {
  if (!busyNow()) return;
  event.preventDefault();
  event.returnValue = ''; // for older browsers
});

/* MOBILE DATA. Only browsers on Android tell what the connection is. */

const DATA_FROM = 50 * 1024 * 1024;
let dataAgreed = false;                     // until the room is left

function knowsMobileData() {
  return 'connection' in navigator && 'type' in navigator.connection;
}

function mustAskData(size) {
  return knowsMobileData() && navigator.connection.type === 'cellular' && size >= DATA_FROM && state.settings.dataWarning && !dataAgreed;
}

async function mayUseData(size) {
  if (!mustAskData(size)) return true;
  const answer = await askInTurn({
    title: t('Use mobile data?'),
    text: t('This is about {size}. You are not on Wi‑Fi, so it may use your mobile data.', { size: formatSize(size) }),
    yes: t('Continue'), no: t('Cancel'), extra: t('Continue, and don’t ask again'),
  });
  if (answer === 'extra') { state.settings.dataWarning = false; saveSettings(); }
  if (answer !== 'no') dataAgreed = true;
  return answer !== 'no';
}

/* FREE SPACE. What the browser says is free can be far off, so a file of that size is tried for real. */

async function fitsOnDisk(root, size) {
  const handle = await root.getFileHandle('dropnet-probe', { create: true });
  const writer = await handle.createWritable();
  try {
    await writer.truncate(size);
    return true;
  } catch (err) {
    if (err && err.name === 'QuotaExceededError') return false;
    throw err;
  } finally {
    await writer.abort().catch(() => {});
  }
}

// Resolves to null when there is room, or when nobody can tell. Otherwise to what is free.
async function freeIfShort(need) {
  try {
    const root = await navigator.storage.getDirectory();
    if (await fitsOnDisk(root, need)) return null;
    let [low, high] = [0, need];
    for (let i = 0; i < 9; i++) {
      const middle = Math.floor((low + high) / 2);
      if (await fitsOnDisk(root, middle)) low = middle; else high = middle;
    }
    return low;
  } catch (err) {
    return null;
  } finally {
    navigator.storage.getDirectory().then((root) => root.removeEntry('dropnet-probe')).catch(() => {});
  }
}

async function mayFillDisk(file) {
  if (file.size < DISK_MIN_SIZE || !canStream()) return true;
  const need = file.size * 2;               // the copy that arrives, and the one that is saved
  const free = await freeIfShort(need);
  if (free === null) return true;
  return await askInTurn({
    title: t('This file may not fit'),
    text: t('{file} needs about {need} while it is being saved, but only about {free} is free.', { file: file.name, need: formatSize(need), free: formatSize(free) }),
    yes: t('Try anyway'), no: t('Cancel'),
  }) === 'yes';
}

/* ASKING */

// Waits for another question that is open, instead of pushing it aside.
async function askInTurn(card) {
  while (!$('ask-overlay').hidden) await new Promise((resolve) => setTimeout(resolve, 300));
  return askCard(card);
}

// The next file in the queue waits here until its questions are answered.
async function clearNext() {
  const { rx } = state;
  const item = rx.queue[0];
  if (rx.checking) return;
  const file = rx.files.find((f) => f.uid === item.uid);
  if (!file || partialOf(item.uid)) { item.cleared = true; pumpQueue(); return; }
  rx.checking = item;
  const waiting = rx.files.filter((f) => rx.queue.some((q) => q.uid === f.uid));
  const data = await mayUseData(waiting.reduce((sum, f) => sum + f.size, 0));
  const ok = data && await mayFillDisk(file) && await mayUseBattery(waiting.reduce((sum, f) => sum + f.size, 0));
  if (rx.checking !== item) return;         // the room was left meanwhile
  rx.checking = null;
  item.cleared = ok;
  if (!ok) {
    const gone = data ? [item] : rx.queue;  // no mobile data: none of them
    rx.queue = rx.queue.filter((q) => !gone.includes(q));
    for (const q of gone) settleZip(q.uid);
    renderRxList();
  }
  pumpQueue();
}
