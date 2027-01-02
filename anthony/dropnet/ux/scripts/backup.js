/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Trusted devices and their keys, room codes and addresses are never in the file.

'use strict';

/* BACKUP */

const BACKUP_FORMAT = 1;
const BACKUP_MAX = 30 * 1024 * 1024;
const NOT_IN_BACKUP = ['deviceName'];
const PICTURE_FORMAT = /^data:image\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/=]+$/;

const BACKUP_PARTS = [
  // t() texts, translated when shown
  { id: 'settings', title: 'Settings', text: 'Appearance, notifications and keyboard shortcuts' },
  { id: 'wallpaper', title: 'Your own wallpaper', text: 'The picture you chose yourself' },
  { id: 'history', title: 'Transfer history', text: 'What you sent and received' },
];

const backup = { step: '', data: null };

/* Making one */

function makeBackup(chosen) {
  const parts = {};
  if (chosen.includes('settings')) parts.settings = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).filter((k) => !NOT_IN_BACKUP.includes(k)).map((k) => [k, state.settings[k]]));
  if (chosen.includes('wallpaper') && state.wallpaperData) parts.wallpaper = state.wallpaperData;
  if (chosen.includes('wallpaper') && Object.keys(looks.pics).length) parts.lookPics = looks.pics;
  if (chosen.includes('history')) parts.history = readHistory();
  return { app: 'DropNet', kind: 'backup', format: BACKUP_FORMAT, version: VERSION, at: Date.now(), from: myDevice(), parts };
}

/* Reading one. A file can come from anywhere, so nothing in it is taken as it is. */

function cleanBackup(raw) {
  if (!raw || raw.app !== 'DropNet' || raw.kind !== 'backup' || !Number.isInteger(raw.format) || !raw.parts || typeof raw.parts !== 'object') return null;
  if (raw.format > BACKUP_FORMAT) return { newer: true };
  const text = (x, max) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
  const list = (x) => (Array.isArray(x) ? x.slice(0, 1000).filter((y) => y && typeof y === 'object') : null);
  const { parts } = raw;
  const out = {};
  if (parts.settings && typeof parts.settings === 'object') {
    out.settings = {};
    for (const [k, was] of Object.entries(DEFAULT_SETTINGS)) {
      const v = parts.settings[k];
      if (NOT_IN_BACKUP.includes(k) || typeof v !== typeof was) continue;
      if (k === 'shortcuts') {
        if (v) out.settings[k] = Object.fromEntries(Object.keys(was).filter((a) => typeof v[a] === 'string').map((a) => [a, v[a].slice(0, 30)]));
      } else if (typeof v !== 'string' || /^[\w-]{1,40}$/.test(v)) out.settings[k] = v;
    }
  }
  if (typeof parts.wallpaper === 'string' && PICTURE_FORMAT.test(parts.wallpaper)) out.wallpaper = parts.wallpaper;
  const pics = cleanPics(parts.lookPics);
  if (Object.keys(pics).length) out.lookPics = pics;
  if (list(parts.history)) {
    out.history = list(parts.history).map((x) => ({ dir: x.dir === 'out' ? 'out' : 'in', name: text(x.name, 300), size: Number(x.size) || 0, who: text(x.who, 80), at: Number(x.at) || 0 })).filter((x) => x.name && x.at > 0 && x.at < 8e15);
  }
  return { from: text(raw.from, 40) || t('A device'), at: Number(raw.at) || 0, parts: out };
}

/* Putting it back. `replace` starts from the file, otherwise it is added to what is here. */

function applyBackup(data, chosen, replace) {
  const { parts } = data;
  const has = (id) => chosen.includes(id) && parts[id];
  let full = false;
  const keep = (key, value) => { try { localStorage.setItem(key, value); } catch (err) { full = true; } };
  if (has('wallpaper')) { keep(WALLPAPER_KEY, parts.wallpaper); state.customWallpaperHue = undefined; }
  if (chosen.includes('wallpaper') && parts.lookPics) keep(LOOK_PICS_KEY, JSON.stringify({ ...looks.pics, ...parts.lookPics }));
  const settings = { ...state.settings, ...(has('settings') ? parts.settings : {}) };
  if (settings.wallpaper === 'custom' && !localStorage.getItem(WALLPAPER_KEY)) settings.wallpaper = 'none';
  keep(SETTINGS_KEY, JSON.stringify(settings));
  if (has('history')) {
    const seen = new Set();
    const all = [...(replace ? [] : readHistory()), ...parts.history].filter((x) => { const k = [x.dir, x.name, x.at].join('|'); return !seen.has(k) && seen.add(k); });
    keep(HISTORY_KEY, JSON.stringify(all.sort((a, b) => b.at - a.at).slice(0, HISTORY_MAX)));
  }
  loadSettings();
  applySettings();
  renderSettings();
  startNearby();
  return !full;
}

/* The dialog: 'save' to a file, or 'restore' */

function openBackup(step, data = null) {
  Object.assign(backup, { step, data });
  const restore = step === 'restore';
  $('backup-title').textContent = restore ? t('Restore from {name}', { name: data.from }) : t('Back up');
  $('backup-text').textContent = restore ? [data.at ? new Date(data.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '', t('Choose what to restore')].filter(Boolean).join(' \u00b7 ') : t('Choose what to include');
  const box = $('backup-parts');
  box.replaceChildren();
  for (const part of BACKUP_PARTS) {
    if (restore ? !data.parts[part.id] && !(part.id === 'wallpaper' && data.parts.lookPics) : part.id === 'wallpaper' && !state.wallpaperData && !Object.keys(looks.pics).length) continue;
    const row = document.createElement('label');
    row.className = 'backup-part';
    const tick = document.createElement('input');
    tick.type = 'checkbox';
    tick.className = 'file-check';
    tick.value = part.id;
    tick.checked = true;
    tick.onchange = checkBackupChoice;
    row.append(tick, textBox(t(part.title), t(part.text)));
    box.appendChild(row);
  }
  $('backup-how').hidden = !restore;
  $('backup-merge').checked = true;
  $('backup-safe').hidden = restore;
  $('btn-backup-yes').textContent = t(restore ? 'Restore' : 'Save file');
  checkBackupChoice();
  openCard('backup-overlay');
}

function chosenParts() {
  return [...$('backup-parts').querySelectorAll('input:checked')].map((x) => x.value);
}

function checkBackupChoice() {
  $('btn-backup-yes').disabled = !chosenParts().length;
}

function closeBackup() {
  closeCard('backup-overlay');
  Object.assign(backup, { step: '', data: null });
}

function confirmBackup() {
  const { step, data } = backup;
  const chosen = chosenParts();
  const replace = $('backup-replace').checked;
  closeBackup();
  if (step === 'save') {
    const blob = new Blob([JSON.stringify(makeBackup(chosen), null, 1)], { type: 'application/json' });
    const day = new Date();
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `DropNet backup ${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(t('Backup saved. Keep the file somewhere safe'), true);
  }
  if (step === 'restore') {
    const good = applyBackup(data, chosen, replace);
    toast(good ? t('Restored') : t('Not everything could be restored: this browser has no space left'), true);
  }
}

async function onBackupFile(file) {
  if (!file) return;
  let data = null;
  try { if (file.size <= BACKUP_MAX) data = cleanBackup(JSON.parse(await file.text())); } catch (err) { /* not one of ours */ }
  if (data && data.newer) { toast(t('This backup needs a newer version of DropNet'), true); return; }
  if (!data || !Object.keys(data.parts).length) { toast(t('This is not a DropNet backup'), true); return; }
  openBackup('restore', data);
}
