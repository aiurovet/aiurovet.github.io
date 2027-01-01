/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Sender: text, paste, folders and Android share.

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
  if (typingInChat() && e.clipboardData && e.clipboardData.files.length && chatHasExtras()) {
    e.preventDefault();
    sendChatPhotos(e.clipboardData.files);
    return;
  }
  if (editableTarget(e.target) || !e.clipboardData || toolOpen()) return;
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
    if (items.some((it) => needsReady(it.file, false))) { // chosen in Settings, so it counts for photos in folders too
      const made = await readyPhotos(items.map((it) => it.file), false);
      items = items.map((it, i) => (made.files[i] === it.file ? it : { path: swapEnding(it.path, made.files[i].name), file: made.files[i] }));
      if (made.not) sayReady(made);
    }
    const blob = await makeZip(items, t('Preparing folder…'));
    Main.onFilesChosen([new File([blob], name + '.zip', { type: 'application/zip' })]);
    const n = zipSaved(items, blob);
    if (n) toast(t('Folder ready, {n}% smaller', { n }));
  } catch (err) {
    toast(t('Something went wrong - try again'));
  }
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
