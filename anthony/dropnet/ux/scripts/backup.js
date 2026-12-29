/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Backup and sync: what DropNet knows, in one file or straight to another device of mine.
//
// The file never holds keys, room codes or addresses. It only holds a ticket, with which another device
// may ask this one for its people. Nothing happens then unless the same PIN is confirmed on both.

'use strict';

/* BACKUP AND SYNC */

const BACKUP_FORMAT = 1;
const BACKUP_MAX = 30 * 1024 * 1024;
const TICKET_DAYS = 30;
const TICKET_WAIT_MS = 180000;              // time to walk to the other device and compare the PIN
const NOT_IN_BACKUP = ['deviceName', 'profileName', 'face'];
const PICTURE_FORMAT = /^data:image\/(?:jpeg|png|webp|gif|avif|bmp);base64,[A-Za-z0-9+/=]+$/;

const BACKUP_PARTS = [
  // t() texts, translated when shown
  { id: 'settings', title: 'Settings', text: 'Appearance, notifications and keyboard shortcuts' },
  { id: 'profile', title: 'Your profile', text: 'Your name and picture' },
  { id: 'people', title: 'People and groups', text: 'Names, pictures and favorites, without their devices' },
  { id: 'wallpaper', title: 'Your own wallpaper', text: 'The picture you chose yourself' },
  { id: 'history', title: 'Transfer history', text: 'What you sent and received' },
  { id: 'chats', title: 'Chats with people', text: 'Text only, without voice messages and photos', off: true },
];

const backup = { step: '', data: null, link: null, asked: null, pin: null };

/* Making one */

function backupParts(chosen) {
  const { settings } = state;
  const parts = {};
  if (chosen.includes('settings')) parts.settings = Object.fromEntries(Object.keys(DEFAULT_SETTINGS).filter((k) => !NOT_IN_BACKUP.includes(k)).map((k) => [k, settings[k]]));
  if (chosen.includes('profile')) parts.profile = { name: settings.profileName, face: cleanFace(settings.face) };
  if (chosen.includes('people')) {
    parts.people = readPeople().map((p) => ({ id: p.id, name: p.name, face: cleanFace(p.face), pin: !!p.pin }));
    parts.groups = readGroups().map((g) => ({ id: g.id, name: g.name, people: g.people }));
  }
  if (chosen.includes('wallpaper') && state.wallpaperData) parts.wallpaper = state.wallpaperData;
  if (chosen.includes('history')) parts.history = readHistory();
  if (chosen.includes('chats')) {
    parts.chats = [...dmLogs()].map(([id, list]) => ({ id, name: (personOf(id) || { name: '' }).name, list: list.filter((x) => !x.voice && !x.photo).map((x) => ({ id: x.id, text: x.text, at: x.at, mine: x.mine })) })).filter((x) => x.list.length);
  }
  return parts;
}

function makeBackup(chosen, ticket) {
  return { app: 'DropNet', kind: 'backup', format: BACKUP_FORMAT, version: VERSION, at: Date.now(), from: myDevice(), ...(ticket ? { ticket } : {}), parts: backupParts(chosen) };
}

// One ticket for all files, good for 30 days after the last one. It opens nothing by itself.
function backupTicket() {
  if (!trustAvailable() || !window.Peer) return '';
  const old = readInvites().find((x) => x.ticket && x.role === 'host');
  const ticket = { ...(old || { id: secureToken(), key: secureToken(), role: 'host', mine: true, ticket: true, person: ME }), at: Date.now() };
  saveInvites([...readInvites().filter((x) => x.id !== ticket.id), ticket]);
  lookForInvited();
  return ticket.key;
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
  if (parts.profile && typeof parts.profile === 'object') out.profile = { name: text(parts.profile.name, 32), face: cleanFace(parts.profile.face) };
  const id = (x) => (typeof x === 'string' && /^[0-9a-z]{1,64}$/i.test(x) && x !== ME ? x : '');
  if (list(parts.people)) {
    out.people = list(parts.people).map((p) => ({ id: id(p.id), name: text(p.name, 40), face: cleanFace(p.face), pin: p.pin === true })).filter((p) => p.id && p.name);
    out.groups = (list(parts.groups) || []).map((g) => ({ id: id(g.id), name: text(g.name, 40), people: (Array.isArray(g.people) ? g.people : []).map(id).filter(Boolean) })).filter((g) => g.id && g.name);
  }
  if (typeof parts.wallpaper === 'string' && PICTURE_FORMAT.test(parts.wallpaper)) out.wallpaper = parts.wallpaper;
  if (list(parts.history)) {
    out.history = list(parts.history).map((x) => ({ dir: x.dir === 'out' ? 'out' : 'in', name: text(x.name, 300), size: Number(x.size) || 0, who: text(x.who, 80), at: Number(x.at) || 0 })).filter((x) => x.name && x.at > 0 && x.at < 8e15);
  }
  if (list(parts.chats)) {
    out.chats = list(parts.chats).map((x) => ({ id: x.id === ME ? ME : id(x.id), name: text(x.name, 40), list: (list(x.list) || []).map((m) => ({ ...cleanChat(m), mine: m.mine === true, sent: true })).filter((m) => m.id && m.text) })).filter((x) => x.id && x.list.length);
  }
  return { from: text(raw.from, 40) || t('A device'), at: Number(raw.at) || 0, ticket: KEY_FORMAT.test(raw.ticket || '') ? raw.ticket : '', parts: out };
}

/* Putting it back. `replace` starts from the file, otherwise it is added to what is here. */

function applyBackup(data, chosen, replace) {
  const { parts } = data;
  const has = (id) => chosen.includes(id) && parts[id];
  let full = false;
  const keep = (key, value) => { try { localStorage.setItem(key, value); } catch (err) { full = true; } };
  if (has('wallpaper')) { keep(WALLPAPER_KEY, parts.wallpaper); state.customWallpaperHue = undefined; }
  const settings = { ...state.settings, ...(has('settings') ? parts.settings : {}) };
  if (settings.wallpaper === 'custom' && !localStorage.getItem(WALLPAPER_KEY)) settings.wallpaper = 'none';
  if (has('profile')) Object.assign(settings, { profileName: parts.profile.name, face: parts.profile.face });
  keep(SETTINGS_KEY, JSON.stringify(settings));

  // The same person may have another number on this device. My own list of names tells who is meant.
  const same = new Map();
  const known = (id, name) => {
    if (id === ME || readPeople().some((p) => p.id === id)) return id;
    if (same.has(id)) return same.get(id);
    const found = readPeople().filter((p) => p.name.toLowerCase() === String(name).toLowerCase());
    if (found.length === 1) { same.set(id, found[0].id); return found[0].id; }
    return '';
  };
  if (has('people')) {
    const from = parts.people.map((p) => ({ ...p, id: known(p.id, p.name) || p.id }));
    const here = readPeople();
    const merged = here.filter((p) => !replace || pairsOf(p.id).length || from.some((x) => x.id === p.id)).map((p) => {
      const x = from.find((y) => y.id === p.id);
      return x && replace ? { ...p, name: x.name, face: x.face, pin: x.pin } : x ? { ...p, face: p.face || x.face, pin: p.pin || x.pin } : p;
    });
    for (const x of from) if (!merged.some((p) => p.id === x.id)) merged.push(x);
    const groups = parts.groups.map((g) => ({ ...g, people: [...new Set(g.people.map((id) => same.get(id) || id))].filter((id) => merged.some((p) => p.id === id)) }));
    const mine = replace ? [] : readGroups();
    for (const g of groups) {
      const old = mine.find((x) => x.id === g.id || x.name.toLowerCase() === g.name.toLowerCase());
      if (old) old.people = [...new Set([...old.people, ...g.people])]; else mine.push(g);
    }
    keep(PEOPLE_KEY, JSON.stringify(merged.slice(0, PEOPLE_MAX)));
    keep(GROUPS_KEY, JSON.stringify(mine.slice(0, PEOPLE_MAX)));
  }
  if (has('history')) {
    const seen = new Set();
    const all = [...(replace ? [] : readHistory()), ...parts.history].filter((x) => { const k = [x.dir, x.name, x.at].join('|'); return !seen.has(k) && seen.add(k); });
    keep(HISTORY_KEY, JSON.stringify(all.sort((a, b) => b.at - a.at).slice(0, HISTORY_MAX)));
  }
  if (has('chats')) {
    if (replace) for (const id of [...dmLogs().keys()]) forgetDms(id);
    for (const x of parts.chats) {
      const id = known(x.id, x.name);
      if (!id) continue; // a chat needs its person
      const list = dmLog(id);
      for (const m of x.list) if (!list.some((y) => y.id === m.id)) list.push(m);
      list.sort((a, b) => a.at - b.at).splice(0, Math.max(0, list.length - DM_MAX));
    }
    saveDms();
  }
  loadSettings();
  onProfileChanged();
  applySettings();
  renderSettings();
  renderPeople();
  startNearby();
  return !full;
}

/* The dialog: 'save' to a file, 'send' to a device of mine, or 'restore' */

function openBackup(step, more = {}) {
  Object.assign(backup, { step, data: null, link: null }, more);
  const { data, link } = backup;
  const restore = step === 'restore';
  $('backup-title').textContent = restore ? t('Restore from {name}', { name: data.from }) : step === 'send' ? t('Sync to {name}', { name: linkName(link) }) : t('Back up');
  $('backup-text').textContent = restore ? [data.at ? new Date(data.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '', t('Choose what to restore')].filter(Boolean).join(' \u00b7 ') : t('Choose what to include');
  const box = $('backup-parts');
  box.replaceChildren();
  for (const part of BACKUP_PARTS) {
    if (restore ? !data.parts[part.id] : part.id === 'wallpaper' && !state.wallpaperData) continue;
    const row = document.createElement('label');
    row.className = 'backup-part';
    const tick = document.createElement('input');
    tick.type = 'checkbox';
    tick.className = 'file-check';
    tick.value = part.id;
    tick.checked = restore || !part.off;
    tick.onchange = checkBackupChoice;
    row.append(tick, textBox(t(part.title), t(part.text)));
    box.appendChild(row);
  }
  $('backup-how').hidden = !restore;
  $('backup-merge').checked = true;
  $('backup-safe').hidden = step !== 'save';
  $('btn-backup-yes').textContent = t(restore ? 'Restore' : step === 'send' ? 'Send' : 'Save file');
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
  backup.step = '';
  backup.data = backup.link = null;
}

async function confirmBackup() {
  const { step, data, link } = backup;
  const chosen = chosenParts();
  const replace = $('backup-replace').checked;
  closeBackup();
  if (step === 'save') {
    const blob = new Blob([JSON.stringify(makeBackup(chosen, chosen.includes('people') ? backupTicket() : ''), null, 1)], { type: 'application/json' });
    const day = new Date();
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `DropNet backup ${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.json`);
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    toast(t('Backup saved. Keep the file somewhere safe'), true);
  }
  if (step === 'send') {
    const now = bestLink(link.pair.id);
    if (!now) { toast(t('Not connected')); return; }
    now.conn.send({ t: 'sync', backup: makeBackup(chosen) });
    toast(t('Sent. Confirm it on {name}', { name: linkName(now) }), true);
  }
  if (step === 'restore') {
    const good = applyBackup(data, chosen, replace);
    toast(good ? t('Restored') : t('Not everything could be restored: this browser has no space left'), true);
    askToCarry(data);
  }
}

async function onBackupFile(file) {
  if (!file) return;
  let data = null;
  try { if (file.size <= BACKUP_MAX) data = cleanBackup(JSON.parse(await file.text())); } catch (err) { /* not one of ours */ }
  if (data && data.newer) { toast(t('This backup needs a newer version of DropNet'), true); return; }
  if (!data || !Object.keys(data.parts).length) { toast(t('This is not a DropNet backup'), true); return; }
  openBackup('restore', { data });
}

/* Straight to another device of mine */

function syncLinks() {
  return pairsOf(ME).filter((p) => p.admit).map((p) => bestLink(p.id)).filter((x) => x && x.version && compareVersions(x.version, '0.2.86') >= 0);
}

function renderSync() {
  const box = $('sync-list');
  box.replaceChildren();
  const links = syncLinks();
  const mine = pairsOf(ME).length;
  $('sync-none').hidden = links.length > 0;
  $('sync-none-text').textContent = t(mine ? 'To sync, open DropNet on your other device too. Both need the newest version.' : 'To sync, add your other device first.');
  $('btn-sync-add').hidden = mine > 0;
  for (const link of links) box.appendChild(smallButton('btn small tonal sync-to', t('Sync to {name}', { name: linkName(link) }), t('Sync to {name}', { name: linkName(link) }), () => openBackup('send', { link })));
}

async function onSync(link, msg) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || !pair.admit || pair.person !== ME) return;
  const data = cleanBackup(msg.backup);
  if (!data || data.newer || !Object.keys(data.parts).length) return;
  data.ticket = '';
  data.from = deviceLabel(pair);
  notifyHidden('transfers', 'DropNet', t('{name} wants to sync with this device', { name: data.from }), 'sync', 'home');
  const answer = await askCard({ title: t('{name} wants to sync with this device', { name: data.from }), text: t('You can choose what to take over.'), yes: t('Continue'), no: t('Not now') });
  if (answer === 'yes') openBackup('restore', { data });
}

/* Carrying over the people, with the first device's approval */

async function askToCarry(data) {
  if (!data.ticket || !trustAvailable() || !window.Peer || readInvites().some((x) => x.key === data.ticket && x.role === 'host')) return;
  const answer = await askCard({
    title: t('Carry over your trusted people too?'),
    text: t('Then you can chat and share from this device without inviting everyone again. {name} has to approve it, so open DropNet there.', { name: data.from }),
    yes: t('Yes'), no: t('No'),
  });
  if (answer !== 'yes') return;
  const ask = { id: secureToken(), key: data.ticket, role: 'guest', mine: true, ticket: true, at: Date.now(), from: data.from };
  saveInvites([...readInvites().filter((x) => x.key !== ask.key), ask]);
  backup.asked = ask;
  showPin({ title: t('Waiting for {name}\u2026', { name: data.from }), text: t('Open DropNet on {name} and keep it open here too.', { name: data.from }), pin: '', yes: '', no: t('Cancel') }, () => stopAsking(ask.id));
  lookForInvited();
}

function stopAsking(id) {
  if (backup.asked && backup.asked.id === id) backup.asked = null;
  removeInvite(id);
}

// Bound to this very connection, so it differs if anyone sits in between.
async function syncPin(link) {
  const n = parseInt((await proofFor(link.pair.key, 'sync-pin', '', link.conn, 'link')).slice(0, 12), 16) % 1000000;
  const text = String(n).padStart(6, '0');
  return `${text.slice(0, 3)} ${text.slice(3)}`;
}

function showPin({ title, text, pin, yes, no }, onNo, onYes) {
  Object.assign(backup, { pin: { onNo, onYes } });
  $('sync-title').textContent = title;
  $('sync-text').textContent = text;
  $('sync-pin').textContent = pin;
  $('sync-pin').hidden = !pin;
  $('btn-sync-yes').textContent = yes;
  $('btn-sync-yes').hidden = !yes;
  $('btn-sync-no').textContent = no;
  openCard('sync-overlay');
}

function answerPin(yes) {
  const { pin } = backup;
  if (yes && !(pin && pin.onYes)) return;
  backup.pin = null;
  closeCard('sync-overlay');
  const done = pin && (yes ? pin.onYes : pin.onNo);
  if (done) done();
}

// Both devices have met with the ticket of a backup. `link.pair` is that invitation.
async function onTicket(link) {
  if (link.asked) return;
  link.asked = true;
  const host = link.pair.role === 'host';
  const { name, device } = link.profile;
  const other = host ? device || name : link.pair.from;
  if (host && !$('sync-overlay').hidden) { link.asked = false; return; } // one at a time
  const pin = await syncPin(link);
  if (!link.conn.open) return;
  backup.link = link;
  if (host) {
    playChime('pair');
    notifyHidden('transfers', 'DropNet', t('{name} asks for your people', { name: other }), 'ticket', 'home');
    showPin({ title: t('{name} asks for your people', { name: other }), text: t('A backup from this device was restored there. Approve only if it is your own device and shows this PIN.'), pin, yes: t('Approve'), no: t('Do not approve') }, () => {
      if (link.conn.open) link.conn.send({ t: 'not-added' });
      setTimeout(closeLink, 500, link);
    }, () => {
      toast(t('Waiting for {name}\u2026', { name: other }), true);
      finishNewcomer(link, ME, TICKET_WAIT_MS);
    });
    return;
  }
  showPin({ title: t('Compare the PIN'), text: t('{name} must show the same PIN. Approve it there, then tap Same PIN here.', { name: other }), pin, yes: t('Same PIN'), no: t('Cancel') }, () => stopAsking(link.pair.id), () => {
    link.same = true;
    if (link.newKey) takeTicketKey(link);
    else toast(t('Waiting for {name}\u2026', { name: other }), true);
  });
}

// The key comes when the first device approves, and is used once the PIN was confirmed here as well.
function onTicketKey(link, key) {
  link.newKey = key;
  if (link.same) takeTicketKey(link);
}

function takeTicketKey(link) {
  const { newKey } = link;
  link.newKey = '';
  if (!link.conn.open) { toast(t('Not connected')); return; }
  link.conn.send({ t: 'got-added' });
  backup.asked = null;
  addInvited(link, newKey, ME);
}

function onTicketRefused(link) {
  backup.asked = backup.link = backup.pin = null;
  closeCard('sync-overlay');
  toast(t('{name} did not approve it', { name: link.pair.from }), true);
  removeInvite(link.pair.id);
}

function onTicketLinkGone(link) {
  if (backup.link !== link || !link.pair.ticket) return;
  backup.link = null;
  if (backup.pin) { backup.pin = null; closeCard('sync-overlay'); toast(t('The connection was lost'), true); }
}
