/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// A list of what was sent and received. It never leaves this device.

'use strict';

/* TRANSFER HISTORY */

const HISTORY_KEY = 'dropnet-history';
const HISTORY_MAX = 200;

function readHistory() {
  try {
    const list = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => x && typeof x.name === 'string') : [];
  } catch (err) { return []; }
}

function addHistory(dir, name, size, who, speed) {
  countTransfer(dir, size, speed);
  if (!state.settings.keepHistory) return;
  const list = [{ dir, name, size, who: who || '', at: Date.now() }, ...readHistory()].slice(0, HISTORY_MAX);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list)); } catch (err) { /* storage full or blocked */ }
  if (currentScreen() === 'settings') renderHistory();
}

function clearHistory() {
  try { localStorage.removeItem(HISTORY_KEY); } catch (err) { /* ignore */ }
  renderHistory();
}

function renderHistory() {
  renderStats();
  const box = $('history-list');
  const list = readHistory();
  box.innerHTML = '';
  let day = '';
  for (const x of list) {
    const date = new Date(x.at);
    const label = date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    if (label !== day) {
      day = label;
      const head = document.createElement('div');
      head.className = 'live-label history-day';
      head.textContent = label;
      box.appendChild(head);
    }
    const row = document.createElement('div');
    row.className = 'history-row';
    row.innerHTML = `<span class="file-icon">${icon(x.dir === 'out' ? 'upload' : 'download')}</span>
      <span class="settings-row-text"><span class="settings-title"></span><span class="settings-desc"></span></span>`;
    row.querySelector('.settings-title').textContent = x.name;
    const who = x.who ? t(x.dir === 'out' ? 'to {name}' : 'from {name}', { name: x.who }) : '';
    row.querySelector('.settings-desc').textContent = [t(x.dir === 'out' ? 'Sent' : 'Received'), who, formatSize(x.size || 0),
      date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })].filter(Boolean).join(' \u00b7 ');
    box.appendChild(row);
  }
  $('history-empty').hidden = list.length > 0;
  $('btn-clear-history').hidden = !list.length;
}
