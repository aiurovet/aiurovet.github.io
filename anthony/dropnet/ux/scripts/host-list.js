/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Sender: the list of files and texts.

'use strict';

/* HOST: RENDERING */

function renderChips(containerId, files, filter) {
  const el = $(containerId);
  el.innerHTML = '';
  const counts = { all: files.length };
  for (const f of files) counts[f.category] = (counts[f.category] || 0) + 1;
  const chips = [{ id: 'all', icon: 'all', name: t('All') }, ...CATEGORIES];
  for (const cat of chips) {
    const count = counts[cat.id] || 0;
    const btn = document.createElement('button');
    btn.className = 'chip' + (filter === cat.id ? ' selected' : '');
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
    default: break; // 'added' - keep insertion order
  }
  return list;
}

function renderDropList() {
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
        <div class="file-sub">${[formatSize(f.size), f.goesAt ? lifeText(f) : ''].filter(Boolean).join(' \u00b7 ')}</div>
      </div>
      <select class="file-cat" onchange="Main.onFileCategoryChange(${f.uid}, this.value);"
        aria-label="${t('Categories')}">
        ${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === f.category ? 'selected' : ''}>${t(c.name)}</option>`).join('')}
      </select>
      <button class="file-x" onclick="Main.onRemoveFile(${f.uid});" aria-label="${t('Remove')}">&#10005;</button>`;
    row.querySelector('.file-name').textContent = f.name;
    fillIcon(row, f);
    const to = state.live ? recipientPicker(f) : null;
    if (to) row.querySelector('.file-main').appendChild(to);
    row.classList.add('has-life');
    row.appendChild(lifePicker(f));
    list.appendChild(row);
  }
  renderDropTexts();
  const hasItems = state.files.length > 0 || state.texts.length > 0;
  $('drop-empty').hidden = hasItems;
  $('btn-go-live').textContent = state.live ? t('Room is open \u2193') : t(hasItems ? 'Drop on the network' : 'Open an empty room');
}

function onHostFilesChanged() {
  renderChips('drop-chips', state.files, state.filter);
  renderDropList();
  if (state.live) broadcastManifest();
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
