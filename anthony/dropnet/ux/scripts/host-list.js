/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Sender: the list of files and texts.

'use strict';

/* HOST: RENDERING */

const CHIPS_FROM = 8;                       // a shorter list is seen at a glance

function renderChips(containerId, files, filter) {
  const el = $(containerId);
  el.innerHTML = '';
  // One kind of file needs no filter.
  el.hidden = filter === 'all' && (files.length < CHIPS_FROM || new Set(files.map((f) => f.category)).size < 2);
  const counts = { all: files.length };
  for (const f of files) counts[f.category] = (counts[f.category] || 0) + 1;
  const chips = [{ id: 'all', icon: 'all', name: t('All') }, ...CATEGORIES];
  for (const cat of chips) {
    const count = counts[cat.id] || 0;
    if (!count && filter !== cat.id) continue;
    const btn = document.createElement('button');
    btn.className = 'chip' + (filter === cat.id ? ' selected' : '');
    btn.setAttribute('aria-pressed', String(filter === cat.id));
    btn.onclick = () => Main.onClickFilter(cat.id);
    btn.innerHTML = `<span class="icon">${icon(cat.icon)}</span>${t(cat.name)}` + (count ? ` &middot; ${count}` : '');
    el.appendChild(btn);
  }
}

function sortFiles(files) {
  const list = [...files];
  switch (state.settings.sort) {
    case 'name': list.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'size': list.sort((a, b) => b.size - a.size); break;
    case 'date': list.sort((a, b) => (b.taken || 0) - (a.taken || 0)); break;
    default: break; // 'added' - keep insertion order
  }
  return list;
}

/* What can be set for a file sits behind its Options button */

const openOptions = new Set();              // uids

function fileOptions(row, file, controls) {
  const btn = document.createElement('button');
  btn.className = 'file-btn file-more';
  btn.textContent = t('Options');
  btn.dataset.part = 'options';
  const box = document.createElement('div');
  box.className = 'file-options';
  const fill = () => {
    for (const [name, el] of controls()) {
      if (!el) continue;
      const group = el.tagName === 'DIV'; // several buttons, so not a label
      const label = document.createElement(group ? 'div' : 'label');
      if (group) {
        label.className = 'file-option';
        el.setAttribute('role', 'group');
        el.setAttribute('aria-label', t(name));
      }
      const text = document.createElement('span');
      text.textContent = t(name);
      if (!group) el.removeAttribute('aria-label');
      el.dataset.part = name;
      label.append(text, el);
      box.appendChild(label);
    }
  };
  const show = () => {
    const on = openOptions.has(file.uid);
    if (on && !box.childElementCount) fill();
    box.hidden = !on;
    btn.setAttribute('aria-expanded', String(on));
    btn.classList.toggle('saved', on);
  };
  btn.onclick = () => { if (!openOptions.delete(file.uid)) openOptions.add(file.uid); show(); };
  show();
  row.classList.add('has-options');
  row.insertBefore(btn, row.querySelector('.file-x'));
  row.appendChild(box);
}

// Whatever differs from the usual, so it is seen without opening Options.
function optionsText(file) {
  const to = file.toPairs || file.to ? `\u2192 ${toNames(file)}` : '';
  const life = lifeText(file) || (file.life ? t(LIVES.find((x) => x[0] === file.life)[1]) : '');
  return [to, life].filter(Boolean);
}

function renderDropList() {
  keepFocus($('drop-file-list'), buildDropList);
}

function buildDropList() {
  const list = $('drop-file-list');
  const visible = sortFiles(state.files.filter((f) => state.filter === 'all' || f.category === state.filter));
  list.innerHTML = '';
  for (const f of visible) {
    const row = document.createElement('div');
    row.className = 'file-row';
    row.dataset.uid = f.uid;
    row.dataset.share = '1';
    row.innerHTML = `
      <div class="file-icon">${icon(byCat(f.category).icon)}</div>
      <div class="file-main">
        <div class="file-name"></div>
        <div class="file-sub">${escapeHtml([formatSize(f.size), ...optionsText(f)].join(' \u00b7 '))}</div>
      </div>
      <button class="file-x" onclick="Main.onRemoveFile(${f.uid});" aria-label="${t('Remove')}">&#10005;</button>`;
    row.querySelector('.file-name').textContent = f.name;
    showNote(row, f.note);
    fillIcon(row, f);
    if (f.goodFor) row.querySelector('.file-sub').after(goodMark([...f.goodFor].join(', ')));
    row.querySelector('.file-x').setAttribute('aria-label', `${t('Remove')}: ${f.name}`);
    fileOptions(row, f, () => [['Name', nameBox(f)], ['Note', noteBox(f)], ['Edit', editBox(f)], ['Send to', state.live ? recipientPicker(f) : null], ['How long this file is available', lifePicker(f)], ['Category', categoryPicker(f)]]);
    list.appendChild(row);
  }
  renderDropTexts();
  const hasItems = state.files.length > 0 || state.texts.length > 0;
  $('drop-empty').hidden = hasItems;
  $('drop-actions').hidden = state.live;
  showShareBar();
  refreshAlbum();
  refreshBoard();
  $('shrink-row').hidden = !(state.settings.shrinkPhotos || !state.files.length || state.files.some((f) => f.category === 'images'));
  showShrinkSwitches();
  setWord('btn-go-live', t(hasItems ? 'Drop on the network' : 'Open an empty room'));
}

// The ending stays, because the other device needs it to know what the file is.
function endingOf(name) {
  const found = /[^.]\.([A-Za-z0-9]{1,8})$/.exec(name);
  return found ? '.' + found[1] : '';
}

function cleanName(text, before) {
  const ending = endingOf(before);
  let name = String(text).replace(/[\\/:*?"<>|\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+/, '').trim();
  if (ending && name.toLowerCase().endsWith(ending.toLowerCase())) name = name.slice(0, -ending.length).trim();
  return name ? name.slice(0, 150) + ending : before;
}

function nameBox(file) {
  const el = document.createElement('input');
  el.className = 'text-input';
  el.maxLength = 150;
  el.autocomplete = 'off';
  el.spellcheck = false;
  const ending = endingOf(file.name);
  el.value = ending ? file.name.slice(0, -ending.length) : file.name;
  el.onkeydown = (e) => { if (e.key === 'Enter') el.blur(); };
  el.onchange = () => {
    file.name = cleanName(el.value, file.name);
    if (!isGuest()) renderDropList();
    onSharesChanged();
    renderRxList();
  };
  return el;
}

function categoryPicker(file) {
  const el = document.createElement('select');
  el.className = 'file-cat';
  for (const c of CATEGORIES) {
    const o = document.createElement('option');
    o.value = c.id;
    o.textContent = t(c.name);
    el.appendChild(o);
  }
  el.value = file.category;
  el.onchange = () => Main.onFileCategoryChange(file.uid, el.value);
  return el;
}

function onHostFilesChanged() {
  renderChips('drop-chips', state.files, state.filter);
  renderDropList();
  if (state.live) broadcastManifest();
  keepRoom();
}

function renderDropTexts() {
  const list = $('drop-text-list');
  list.innerHTML = '';
  for (const x of state.texts) {
    const row = document.createElement('div');
    row.className = 'file-row text-row';
    row.innerHTML = `
      <div class="file-icon">${icon(linkOf(x.text) ? 'link' : 'document')}</div>
      <div class="file-main"><div class="text-body"></div></div>
      <button class="file-x" aria-label="${t('Remove')}">&#10005;</button>`;
    row.querySelector('.text-body').textContent = x.text;
    row.querySelector('.file-x').onclick = () => Main.onRemoveText(x.uid);
    list.appendChild(row);
  }
}
