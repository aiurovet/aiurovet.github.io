/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/


// Files with a mouse and with the keyboard: choose several, drag them, and the menu of the right button.

'use strict';

/* CHOOSING */

const FILE_LISTS = ['drop-file-list', 'rx-file-list', 'guest-file-list'];
const marks = { list: '', uids: new Set(), from: 0 };
let lastPointer = 'mouse';

function rowOf(uid, list = marks.list) {
  return list ? $(list).querySelector(`.file-row[data-uid="${uid}"]`) : null;
}

// What a line stands for. `ref` is the number of one's own file.
function fileOfRow(row) {
  const uid = Number(row.dataset.uid);
  if (row.parentElement.id === 'drop-file-list') return { uid, ref: uid, own: true, file: state.files.find((f) => f.uid === uid) };
  const file = state.rx.files.find((f) => f.uid === uid);
  return { uid, ref: file && file.ref, own: !!(file && file.own), file };
}

function fileRows(list) {
  return [...list.querySelectorAll('.file-row[data-uid]')];
}

function canMark(list) {
  return !(state.rx.selecting && list.id === 'rx-file-list'); // there the lines have boxes to tick
}

function markRow(row, how) {
  const list = row.parentElement;
  const uid = Number(row.dataset.uid);
  if (marks.list !== list.id) { marks.list = list.id; marks.uids.clear(); marks.from = uid; }
  if (how === 'toggle') {
    if (marks.uids.has(uid)) marks.uids.delete(uid); else marks.uids.add(uid);
    marks.from = uid;
  } else if (how === 'range') {
    const all = fileRows(list).map((x) => Number(x.dataset.uid));
    const a = Math.max(0, all.indexOf(marks.from));
    const b = all.indexOf(uid);
    marks.uids = new Set(all.slice(Math.min(a, b), Math.max(a, b) + 1));
  } else {
    marks.uids = new Set([uid]);
    marks.from = uid;
  }
  paintMarks();
}

function clearMarks() {
  if (!marks.uids.size) return;
  marks.uids.clear();
  paintMarks();
}

// After each new list as well: the lines are made anew.
function paintMarks() {
  for (const id of FILE_LISTS) {
    const rows = fileRows($(id));
    if (id === marks.list) {
      const there = new Set(rows.map((x) => Number(x.dataset.uid)));
      for (const uid of marks.uids) if (!there.has(uid)) marks.uids.delete(uid);
      if ($(id).offsetParent === null || !canMark($(id))) marks.uids.clear();
    }
    for (const row of rows) {
      const on = id === marks.list && marks.uids.has(Number(row.dataset.uid));
      row.classList.toggle('is-marked', on);
      if (row.hasAttribute('role')) continue;
      row.tabIndex = -1;
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', row.querySelector('.file-name').textContent);
    }
  }
  const several = marks.uids.size > 1;
  $('marks-bar').hidden = !several;
  if (!several) return;
  const all = markedFiles();
  $('marks-count').textContent = t('{n} selected', { n: all.length });
  $('btn-marks-pick').textContent = t('Pick up selected');
  $('btn-marks-remove').textContent = t('Remove selected');
  $('btn-marks-clear').setAttribute('aria-label', t('Clear'));
  $('btn-marks-pick').hidden = !all.some(canPick);
  $('btn-marks-remove').hidden = !all.some((x) => x.own);
}

function markedFiles() {
  return $(marks.list || FILE_LISTS[0]) && marks.list ? fileRows($(marks.list)).filter((x) => marks.uids.has(Number(x.dataset.uid))).map(fileOfRow).filter((x) => x.file) : [];
}

function canPick(x) {
  return !x.own && !state.rx.saves.has(x.uid);
}

function pickMarked() {
  const all = markedFiles().filter(canPick);
  clearMarks();
  for (const x of all) Main.onSaveFile(x.uid);
}

function removeMarked() {
  const own = markedFiles().filter((x) => x.own);
  if (!own.length) return;
  const row = rowOf(own[own.length - 1].uid);
  const rows = fileRows(row.parentElement);
  const gone = new Set(own.map((x) => String(x.uid)));
  const next = rows.slice(rows.indexOf(row)).concat(rows.slice(0, rows.indexOf(row)).reverse()).find((x) => !gone.has(x.dataset.uid));
  const to = next && next.dataset.uid;
  const list = marks.list;
  marks.uids.clear();
  removeItems(list === 'drop-file-list' ? 'files' : 'offers', own.map((x) => x.ref));
  // The list of a guest is made anew when the room has answered
  const at = to && rowOf(to, list);
  if (at) at.focus({ preventScroll: true });
}

/* IN YOUR OWN ORDER */

// Puts files before another one, or at the end of those that are shown.
function moveFiles(uids, before) {
  const all = sortFiles(state.files);
  const shown = all.filter((f) => state.filter === 'all' || f.category === state.filter);
  const moving = all.filter((f) => uids.includes(f.uid));
  const rest = all.filter((f) => !uids.includes(f.uid));
  const last = shown.filter((f) => !uids.includes(f.uid)).pop();
  const at = before ? rest.findIndex((f) => f.uid === before) : last ? rest.indexOf(last) + 1 : rest.length;
  const next = [...rest.slice(0, at), ...moving, ...rest.slice(at)];
  if (next.every((f, i) => f === all[i])) return false;
  state.files.splice(0, state.files.length, ...next);
  if (state.settings.sort !== 'added') {
    state.settings.sort = 'added';
    saveSettings();
    toast(t('Your files are in your own order now'));
  }
  if (removed.length) keepUndo();
  onHostFilesChanged();
  return true;
}

function stepFile(row, way) {
  const uid = Number(row.dataset.uid);
  const rows = fileRows(row.parentElement).map((x) => Number(x.dataset.uid));
  const at = rows.indexOf(uid);
  if (at + way < 0 || at + way >= rows.length) return;
  moveFiles([uid], way < 0 ? rows[at - 1] : rows[at + 2]);
  const now = rowOf(uid, 'drop-file-list');
  now.focus({ preventScroll: true });
  now.scrollIntoView({ block: 'nearest' });
}

/* DRAGGING */

const DRAG_FROM = 6;                        // pixels
const drag = { on: false };

function startFileDrag(e) {
  const row = e.target.closest('.file-row[data-uid]');
  if (!row || drag.on || e.button !== 0 || e.pointerType === 'touch' || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('button, input, select, a')) return;
  const list = $('drop-file-list');
  const uid = Number(row.dataset.uid);
  const s = { moved: false, ghost: null, uids: [], before: 0, card: null, over: false, x: e.clientX, y: e.clientY, timer: 0 };
  drag.on = true;
  const look = () => {
    s.ghost.style.transform = `translate(${s.x + 14}px, ${s.y + 10}px)`;
    const under = document.elementFromPoint(s.x, s.y);
    const card = under && under.closest('#live-devices .live-device-card[data-peer]');
    if (card !== s.card) {
      if (s.card) s.card.classList.remove('is-target');
      if (card) card.classList.add('is-target');
      s.card = card || null;
    }
    const box = list.getBoundingClientRect();
    s.over = !card && s.x > box.left - 30 && s.x < box.right + 30 && s.y > box.top - 40 && s.y < box.bottom + 40;
    const rows = fileRows(list);
    const next = rows.find((x) => { const r = x.getBoundingClientRect(); return s.y < r.top + r.height / 2; });
    s.before = next ? Number(next.dataset.uid) : 0;
    const line = $('drop-line');
    line.hidden = !s.over || !rows.length;
    if (line.hidden) return;
    const by = (next || rows[rows.length - 1]).getBoundingClientRect();
    line.style.width = box.width + 'px';
    line.style.transform = `translate(${box.left}px, ${(next ? by.top - 3 : by.bottom + 1)}px)`;
  };
  const begin = () => {
    s.moved = true;
    if (!(marks.list === list.id && marks.uids.has(uid))) markRow(row, 'one');
    s.uids = markedFiles().map((x) => x.uid);
    s.ghost = document.createElement('div');
    s.ghost.className = 'drag-ghost';
    s.ghost.setAttribute('aria-hidden', 'true');
    s.ghost.innerHTML = icon(s.uids.length > 1 ? 'all' : 'document');
    const word = document.createElement('b');
    word.textContent = s.uids.length > 1 ? t('{n} selected', { n: s.uids.length }) : row.querySelector('.file-name').textContent;
    s.ghost.appendChild(word);
    document.body.appendChild(s.ghost);
    document.body.classList.add('is-dragging');
    getSelection().removeAllRanges();
    // Near an edge the page goes on by itself
    s.timer = setInterval(() => {
      const by = s.y < 90 ? -14 : s.y > innerHeight - 60 ? 14 : 0;
      if (by) { scrollBy(0, by); look(); }
    }, 16);
  };
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (!s.moved && Math.hypot(ev.clientX - e.clientX, ev.clientY - e.clientY) < DRAG_FROM) return;
    s.x = ev.clientX;
    s.y = ev.clientY;
    if (!s.moved) begin();
    look();
  };
  const end = (go) => {
    clearInterval(s.timer);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', stop);
    removeEventListener('blur', stop);
    removeEventListener('keydown', key, true);
    drag.on = false;
    if (!s.moved) return;
    // The button is let go over something: that is no click.
    const quiet = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    addEventListener('click', quiet, { capture: true, once: true });
    setTimeout(() => removeEventListener('click', quiet, { capture: true }), 0);
    s.ghost.remove();
    $('drop-line').hidden = true;
    document.body.classList.remove('is-dragging');
    const peer = s.card && s.card.dataset.peer;
    if (s.card) s.card.classList.remove('is-target');
    if (go && peer) sendOnlyTo(s.uids, peer);
    else if (go && s.over) moveFiles(s.uids, s.uids.includes(s.before) ? nextOutside(s.uids, s.before) : s.before);
    if (s.uids.length === 1) clearMarks();
  };
  const up = (ev) => { if (ev.pointerId === e.pointerId) end(true); };
  const stop = () => end(false);
  const key = (ev) => { if (ev.key === 'Escape' && s.moved) { ev.preventDefault(); ev.stopPropagation(); end(false); } };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', stop);
  addEventListener('blur', stop);
  addEventListener('keydown', key, true);
}

// Let go over one of those that move: before the first one after it that stays.
function nextOutside(uids, from) {
  const all = fileRows($('drop-file-list')).map((x) => Number(x.dataset.uid));
  return all.slice(all.indexOf(from)).find((x) => !uids.includes(x)) || 0;
}

// Dropped on a device: only that one gets to see them.
function sendOnlyTo(uids, peer) {
  const conn = state.conns.get(peer);
  const id = conn && idOf(conn);
  if (!id) return;
  for (const f of state.files) if (uids.includes(f.uid)) { f.to = id; f.toPairs = null; }
  onHostFilesChanged();
  toast(t('Only for {name}', { name: shownName(id, state.devices.get(peer)) }));
}

/* THE MENU OF THE RIGHT BUTTON */

const fileMenu = { back: null };

function openFileMenu(e) {
  const row = e.target.closest('.file-row[data-uid]');
  if (!row || lastPointer === 'touch' || e.target.closest('input, select') || !canMark(row.parentElement)) return;
  const at = fileOfRow(row);
  if (!at.file) return;
  e.preventDefault();
  if (!(marks.list === row.parentElement.id && marks.uids.has(at.uid))) markRow(row, 'one');
  const all = markedFiles();
  const items = [];
  const add = (name, pic, act, danger) => items.push([name, pic, act, danger]);
  if (all.length > 1) {
    if (all.some(canPick)) add('Pick up selected', 'download', pickMarked);
    const own = all.filter((x) => x.own).map((x) => shareByUid(x.uid)).filter((x) => x && canJoin(x.file, x.name));
    if (own.length > 1 && own.length === all.length) add('Join into one PDF', 'all', () => joinShares(own));
    if (all.some((x) => x.own)) add('Remove selected', 'close', removeMarked, true);
  } else {
    const open = row.querySelector('.file-icon[role="button"]');
    if (open) add('Preview', 'image', () => open.click());
    if (at.own && row.dataset.options) {
      add('Rename', 'text', () => editInSheet(row, 'Name'));
      add('Note', 'chat', () => editInSheet(row, 'Note'));
      add('Options', 'sliders', () => openSheet(Number(row.dataset.options)));
    }
    if (at.own) add('Remove', 'close', removeMarked, true);
    else for (const btn of row.querySelectorAll('.file-btn:not(:disabled), .file-x')) add(btn.textContent === '\u2715' ? 'Cancel' : btn.textContent, btn.dataset.swipe === 'pick' ? 'download' : btn.matches('.file-x') ? 'close' : 'all', () => btn.click());
  }
  if (!items.length) return;
  // With the keyboard there is no place of a pointer
  const box = row.getBoundingClientRect();
  showMenu(items, all.length > 1 ? t('{n} selected', { n: all.length }) : at.file.name, e.clientX || box.left + 60, e.clientY || box.top + box.height / 2, () => (row.isConnected ? row : rowOf(at.uid)));
}

// items: [name, icon, what it does, danger]. back() says where the focus goes afterwards.
function showMenu(items, label, x, y, back, faces) {
  const menu = $('file-menu');
  menu.replaceChildren(...(faces ? [faces] : []), ...items.map(([name, pic, act, danger]) => {
    const btn = document.createElement('button');
    btn.setAttribute('role', 'menuitem');
    btn.innerHTML = icon(pic);
    const word = document.createElement('span');
    word.textContent = t(name);
    btn.appendChild(word);
    btn.classList.toggle('danger', !!danger);
    btn.onclick = () => { closeFileMenu(); act(); };
    return btn;
  }));
  menu.setAttribute('aria-label', label);
  fileMenu.back = back;
  menu.hidden = false;
  const left = Math.max(8, Math.min(isRtl() ? x - menu.offsetWidth : x, innerWidth - menu.offsetWidth - 8));
  const top = y + menu.offsetHeight > innerHeight - 8 ? Math.max(8, y - menu.offsetHeight) : y;
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
  if (motionOn()) menu.animate([{ opacity: 0, transform: 'scale(0.9)' }, { opacity: 1, transform: 'none' }], { duration: 160, easing: EASE_OUT });
  menu.querySelector('button').focus({ preventScroll: true });
}

/* THE MENU OF A MESSAGE */

function openChatMenu(id, x, y) {
  const entry = state.chat.find((m) => m.id === id);
  if (!entry) return;
  const items = [['Reply', 'chat', () => replyTo(entry)]];
  if (entry.photo) { if (entry.photo.data) items.push(['Save', 'download', () => saveChatPhoto(entry)]); }
  else if (!entry.voice) items.push(['Copy', 'paste', () => copyText(entry.text, t('Text copied'))]);
  let faces = null;
  if (chatHasExtras()) {
    faces = document.createElement('div');
    faces.className = 'menu-faces';
    faces.setAttribute('role', 'group');
    faces.setAttribute('aria-label', t('React'));
    for (const e of REACTIONS) {
      const btn = document.createElement('button');
      btn.setAttribute('role', 'menuitem');
      btn.textContent = e;
      btn.setAttribute('aria-label', `${t('React')}: ${e}`);
      btn.classList.toggle('mine', (entry.reacts || []).some((r) => r.me && r.e === e));
      btn.onclick = () => { closeFileMenu(); reactTo(entry, e); };
      faces.appendChild(btn);
    }
  }
  const more = () => [...$('chat-list').children].find((el) => el.dataset.id === id)?.querySelector('.chat-more');
  showMenu(items, t('Message options'), x, y, more, faces);
}

// The button that shows when the mouse is over a message. It is there for the keyboard too.
function chatMore(entry) {
  const btn = document.createElement('button');
  btn.className = 'chat-more';
  btn.innerHTML = icon('more');
  btn.setAttribute('aria-label', t('Message options'));
  btn.setAttribute('aria-haspopup', 'menu');
  btn.onclick = () => {
    const at = btn.getBoundingClientRect();
    openChatMenu(entry.id, isRtl() ? at.right : at.left, at.bottom + 4);
  };
  return btn;
}

function onChatMenu(e) {
  const el = e.target.closest('.chat-msg');
  if (!el || lastPointer === 'touch' || e.target.closest('a')) return;
  const picked = getSelection();
  if (!picked.isCollapsed && picked.containsNode(el, true)) return; // the words that were selected are to be copied
  e.preventDefault();
  const at = el.getBoundingClientRect();
  openChatMenu(el.dataset.id, e.clientX || at.left + 30, e.clientY || at.top + 30);
}

function closeFileMenu() {
  const menu = $('file-menu');
  if (menu.hidden) return;
  const inside = menu.contains(document.activeElement);
  menu.hidden = true;
  const to = inside && fileMenu.back && fileMenu.back();
  if (to) to.focus({ preventScroll: true });
  fileMenu.back = null;
}

function onFileMenuKey(e) {
  const all = [...$('file-menu').querySelectorAll('button')];
  const at = all.indexOf(document.activeElement);
  const face = all[at] && all[at].closest('.menu-faces');
  const side = isRtl() ? -1 : 1;
  const to = { ArrowDown: face ? face.children.length : at + 1, ArrowUp: face ? -1 : at - 1, ArrowRight: face ? at + side : undefined, ArrowLeft: face ? at - side : undefined, Home: 0, End: all.length - 1 }[e.key];
  if (to !== undefined) all[(to + all.length) % all.length].focus();
  else if (e.key === 'Escape' || e.key === 'Tab') closeFileMenu();
  else return;
  e.preventDefault();
  e.stopPropagation();
}

function editInSheet(row, part) {
  openSheet(Number(row.dataset.options));
  const el = [...$('sheet-options').querySelectorAll('[data-part]')].find((x) => x.dataset.part === part);
  if (!el) return;
  el.focus({ preventScroll: true });
  el.select();
}

/* KEYS */

const FIND_MS = 900;                        // a longer rest starts a new word
const finding = { word: '', at: 0 };

// The first letters of a name lead to that file; the same letter again to the next one with it.
function findFile(key, row, rows) {
  const now = performance.now();
  finding.word = now - finding.at < FIND_MS ? finding.word + key : key;
  finding.at = now;
  const low = (x) => x.toLocaleLowerCase();
  const same = [...finding.word].every((x) => low(x) === low(finding.word[0]));
  const names = rows.map((x) => low(x.querySelector('.file-name').textContent));
  const i = rows.indexOf(row);
  const look = (word, from) => rows.map((x, n) => (n + from) % rows.length).find((n) => names[n].startsWith(low(word)));
  let to = look(finding.word, finding.word.length > 1 ? i : i + 1);
  if (to === undefined && same) to = look(finding.word[0], i + 1);
  if (to === undefined || to === i) return;
  rows[to].focus({ preventScroll: true });
  rows[to].scrollIntoView({ block: 'nearest', behavior: 'auto' });
  markRow(rows[to], 'one');
}

// True when the key was for the files.
function onFileKeys(e, screen) {
  const at = document.activeElement;
  let row = at && at.closest('.file-row[data-uid]');
  const free = !at || at === document.body || at.id === 'app-bar-title';
  if (!['drop', 'browse'].includes(screen) || (!row && !free)) return false;
  const list = row ? row.parentElement : FILE_LISTS.map($).find((x) => x.offsetParent && fileRows(x).length);
  if (!list || !FILE_LISTS.includes(list.id) || !canMark(list)) return false;
  const rows = fileRows(list);
  const mod = e.ctrlKey || e.metaKey;
  if (e.key === 'Escape' && marks.uids.size) { clearMarks(); return true; }
  if (mod && !e.altKey && e.key.toLowerCase() === 'a') {
    marks.list = list.id;
    marks.uids = new Set(rows.map((x) => Number(x.dataset.uid)));
    paintMarks();
    return true;
  }
  if (mod) return false;
  if (e.altKey) {
    if (!row || list.id !== 'drop-file-list' || !['ArrowUp', 'ArrowDown'].includes(e.key)) return false;
    stepFile(row, e.key === 'ArrowUp' ? -1 : 1);
    return true;
  }
  const i = rows.indexOf(row);
  const to = { ArrowDown: i + 1, ArrowUp: i < 0 ? 0 : i - 1, Home: row ? 0 : undefined, End: row ? rows.length - 1 : undefined }[e.key];
  if (to !== undefined) {
    const next = rows[Math.max(0, Math.min(rows.length - 1, to))];
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest', behavior: 'auto' });
    if (e.shiftKey && !marks.uids.size && row) markRow(row, 'one');
    markRow(next, e.shiftKey ? 'range' : 'one');
    return true;
  }
  if (!row) return false;
  if (e.key === 'Delete' || e.key === 'Backspace') {
    if (!marks.uids.has(Number(row.dataset.uid))) markRow(row, 'one');
    removeMarked();
    return true;
  }
  if (row !== at) return false; // a button in the line has these keys itself
  if (e.key === 'F2' && row.dataset.options) { editInSheet(row, 'Name'); return true; }
  const goes = finding.word && performance.now() - finding.at < FIND_MS;
  if ([...e.key].length === 1 && (e.key !== ' ' || goes)) { findFile(e.key, row, rows); return true; }
  if (e.key === ' ') { markRow(row, 'toggle'); return true; }
  if (e.key !== 'Enter') return false;
  if (marks.uids.size > 1 && marks.uids.has(Number(row.dataset.uid)) && markedFiles().some(canPick)) pickMarked();
  else if (row.dataset.options) openSheet(Number(row.dataset.options));
  else if (canPick(fileOfRow(row))) Main.onSaveFile(Number(row.dataset.uid));
  return true;
}

/* START */

function installMouse() {
  document.addEventListener('pointerdown', (e) => {
    lastPointer = e.pointerType || 'mouse';
    if (!e.target.closest('#file-menu')) closeFileMenu();
    if (marks.uids.size && !e.target.closest('.file-row[data-uid], #marks-bar, #file-menu, .join-request-overlay')) clearMarks();
  }, { capture: true });
  for (const id of FILE_LISTS) {
    const list = $(id);
    list.addEventListener('contextmenu', openFileMenu);
    list.addEventListener('dblclick', (e) => {
      const row = e.target.closest('.file-row[data-uid]');
      if (!row || lastPointer === 'touch' || !canMark(list) || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest('button, input, select, a, .can-preview, .file-icon[role="button"]')) return;
      if (canPick(fileOfRow(row))) Main.onSaveFile(Number(row.dataset.uid));
    });
    list.addEventListener('mousedown', (e) => { if (e.shiftKey && !e.target.closest('input')) e.preventDefault(); }); // no text is selected
    list.addEventListener('click', (e) => {
      const row = e.target.closest('.file-row[data-uid]');
      if (!row || lastPointer === 'touch' || !e.detail || !canMark(list) || e.target.closest('button, input, select, a')) return;
      const how = e.ctrlKey || e.metaKey ? 'toggle' : e.shiftKey ? 'range' : 'one';
      if (how === 'one' && e.target.closest('.can-preview, .file-icon[role="button"]')) return; // that opens it
      e.stopPropagation();
      e.preventDefault();
      markRow(row, how);
      row.focus({ preventScroll: true });
    }, { capture: true });
  }
  $('drop-file-list').addEventListener('pointerdown', startFileDrag);
  $('drop-file-list').addEventListener('dragstart', (e) => e.preventDefault()); // of a small picture
  $('chat-list').addEventListener('contextmenu', onChatMenu);
  $('file-menu').addEventListener('keydown', onFileMenuKey);
  $('file-menu').addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('scroll', closeFileMenu, { capture: true, passive: true });
  addEventListener('resize', closeFileMenu);
}
