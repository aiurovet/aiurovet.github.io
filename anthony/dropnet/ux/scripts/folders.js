/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Sender: text, paste, folders, ZIP and Android share.

'use strict';

/* HOST: TEXT, PASTE AND FOLDERS */

function addText(value) {
  const text = String(value || '').trim();
  if (!text) return false;
  if (text.length > MAX_TEXT_LEN) { toast(t('That text is too long')); return false; }
  const entry = { uid: ++state.uidSeq, text };
  markShare([entry]);
  state.texts.push(entry);
  onHostFilesChanged();
  deliverShare();
  return true;
}

// Returns a safe web address when the whole text is a link, otherwise ''.
function linkOf(text) {
  const s = String(text || '').trim();
  if (!/^https?:\/\/\S+$/i.test(s)) return '';
  try { return new URL(s).href; } catch (err) { return ''; }
}

function onGlobalPaste(e) {
  // A picture pasted while chatting goes into the chat.
  if (currentScreen() === 'chat' && e.clipboardData && e.clipboardData.files.length && chatHasExtras()) {
    e.preventDefault();
    sendChatPhotos(e.clipboardData.files);
    return;
  }
  if (editableTarget(e.target) || !e.clipboardData) return;
  const screen = currentScreen();
  const guest = screen === 'browse' && guestCanShare();
  if (screen !== 'drop' && screen !== 'home' && !guest) return;
  const files = [...e.clipboardData.files].map((f) => {
    // Browsers call every pasted screenshot "image.png".
    if (!/^image\.\w+$/i.test(f.name)) return f;
    return new File([f], pastedImageName(f.type || 'image/png'), { type: f.type });
  });
  const text = files.length ? '' : e.clipboardData.getData('text/plain').trim();
  if (!files.length && (!text || guest)) return;
  e.preventDefault();
  if (screen === 'home') Main.onClickDrop();
  if (files.length) Main.onFilesChosen(files);
  else addText(text);
}

async function onDropItems(dt) {
  // Entries must be collected before the first await, or the browser clears them.
  const entries = [...(dt.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean);
  const files = [...dt.files];
  const dirs = entries.filter((en) => en.isDirectory);
  if (!dirs.length) {
    if (files.length) Main.onFilesChosen(files);
    return;
  }
  const loose = [];
  for (const en of entries) {
    if (en.isFile) loose.push(await new Promise((res, rej) => en.file(res, rej)).catch(() => null));
  }
  if (loose.some(Boolean)) Main.onFilesChosen(loose.filter(Boolean));
  for (const dir of dirs) {
    const list = [];
    try { await walkEntry(dir, dir.name, list); } catch (err) { /* keep what was readable */ }
    if (list.length) await addFolder(dir.name, list);
    else toast(t('That folder is empty'));
  }
}

async function walkEntry(dir, path, out) {
  const reader = dir.createReader();
  for (;;) {
    const batch = await new Promise((res, rej) => reader.readEntries(res, rej));
    if (!batch.length) return;
    for (const en of batch) {
      const p = path + '/' + en.name;
      if (en.isDirectory) await walkEntry(en, p, out);
      else out.push({ path: p, file: await new Promise((res, rej) => en.file(res, rej)) });
    }
  }
}

async function addFolder(name, items) {
  const total = items.reduce((sum, it) => sum + it.file.size, 0);
  if (total > ZIP_MAX_SIZE || items.length > ZIP_MAX_FILES) {
    Main.onFilesChosen(items.map((it) => it.file));
    toast(t('That folder is too big for one ZIP, so its files were added separately'));
    return;
  }
  toast(t('Preparing folder…'));
  try {
    const blob = await makeZip(items);
    Main.onFilesChosen([new File([blob], name + '.zip', { type: 'application/zip' })]);
  } catch (err) {
    toast(t('Something went wrong - try again'));
  }
}

let crcTable = null;

function crc32(crc, bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = crc;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return c;
}

// Uncompressed ZIP. File contents are referenced, not copied, so big folders stay on disk.
async function makeZip(items) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const { path, file } of items) {
    let crc = 0xFFFFFFFF;
    for (let pos = 0; pos < file.size; pos += DISK_BATCH) {
      crc = crc32(crc, new Uint8Array(await file.slice(pos, pos + DISK_BATCH).arrayBuffer()));
    }
    crc = (crc ^ 0xFFFFFFFF) >>> 0;
    const nameBytes = new TextEncoder().encode(path);
    const d = new Date(file.lastModified || Date.now());
    const year = Math.min(Math.max(d.getFullYear(), 1980), 2107);
    const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    const date = ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const header = (isCentral) => {
      const v = new DataView(new ArrayBuffer(isCentral ? 46 : 30));
      let p = 0;
      const u16 = (x) => { v.setUint16(p, x, true); p += 2; };
      const u32 = (x) => { v.setUint32(p, x, true); p += 4; };
      u32(isCentral ? 0x02014b50 : 0x04034b50);
      if (isCentral) u16(20);
      u16(20); u16(0x0800); u16(0); u16(time); u16(date);
      u32(crc); u32(file.size); u32(file.size);
      u16(nameBytes.length); u16(0);
      if (isCentral) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
      return v.buffer;
    };
    central.push(header(true), nameBytes);
    parts.push(header(false), nameBytes, file);
    offset += 30 + nameBytes.length + file.size;
  }
  const dir = new Blob(central);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, items.length, true);
  end.setUint16(10, items.length, true);
  end.setUint32(12, dir.size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, dir, end.buffer], { type: 'application/zip' });
}

// Items sent from the Android Share menu are parked in a cache by sw.js.
async function takeSharedItems() {
  if (!('caches' in window)) return;
  try {
    const cache = await caches.open(SHARE_CACHE);
    const files = [];
    let text = '';
    for (const req of await cache.keys()) {
      const res = await cache.match(req);
      if (new URL(req.url).pathname.endsWith('/shared-text')) {
        text = await res.text();
      } else {
        const blob = await res.blob();
        const name = decodeURIComponent(res.headers.get('X-File-Name') || 'file');
        files.push(new File([blob], name, { type: blob.type }));
      }
    }
    if (files.length) Main.onFilesChosen(files);
    if (text) addText(text);
    // The files above still read from the cache, so only drop its entries once the page closes.
    window.addEventListener('pagehide', () => { caches.delete(SHARE_CACHE); });
  } catch (err) { /* nothing was shared */ }
}
