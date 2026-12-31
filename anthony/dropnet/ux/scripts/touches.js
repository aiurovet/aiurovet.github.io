/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Little things: panels that slide away, a hint that files can be swiped, who has a file, and quick replies.

'use strict';

/* PANELS SLIDE AWAY */

// The real one is closed at once, so that nothing has to wait. What slides away is only a picture of it.
function slideAway(id) {
  const real = $(id);
  if (real.hidden || !motionOn()) return;
  const card = real.querySelector('.sheet-card');
  const ghost = real.cloneNode(true);
  ghost.removeAttribute('id');
  ghost.className = 'sheet-ghost';
  ghost.inert = true;
  ghost.setAttribute('aria-hidden', 'true');
  const pairs = (q) => [[...real.querySelectorAll(q)], [...ghost.querySelectorAll(q)]];
  const [was, now] = pairs('input, select, textarea');
  was.forEach((x, i) => { now[i].value = x.value; now[i].checked = x.checked; });
  const [seen, copy] = pairs('canvas');
  seen.forEach((x, i) => { copy[i].width = x.width; copy[i].height = x.height; if (x.width) copy[i].getContext('2d').drawImage(x, 0, 0); });
  for (const x of ghost.querySelectorAll('[id], [name], [for]')) for (const a of ['id', 'name', 'for', 'role']) x.removeAttribute(a);
  document.body.appendChild(ghost);
  const face = ghost.querySelector('.sheet-card');
  face.scrollTop = card.scrollTop;
  const from = getComputedStyle(card).transform;
  ghost.querySelector('.join-request-scrim').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
  const gone = () => ghost.remove();
  face.animate([{ transform: from === 'none' ? 'none' : from }, { transform: 'translateY(100%)' }], { duration: 230, easing: 'cubic-bezier(0.4, 0, 0.9, 0.6)', fill: 'forwards' }).finished.then(gone, gone);
}

/* FILES CAN BE SWIPED */

const HINT_KEY = 'dropnet-swipe-hint';      // 'pick,remove': shown, or no longer needed
const HINT_WAITS_MS = 1600;
const hint = { timer: 0 };

function hintsSeen() {
  try { return (localStorage.getItem(HINT_KEY) || '').split(','); } catch (err) { return ['pick', 'remove']; }
}

function noteHint(kind) {
  const seen = hintsSeen();
  if (seen.includes(kind)) return;
  try { localStorage.setItem(HINT_KEY, [...seen.filter(Boolean), kind].join(',')); } catch (err) { /* blocked */ }
}

function hintSoon() {
  if (hint.timer || !motionOn() || !matchMedia('(pointer: coarse)').matches || hintsSeen().length > 1) return;
  hint.timer = setTimeout(() => { hint.timer = 0; showHint(); }, HINT_WAITS_MS);
}

// The first row moves a little to the side and back, once for each direction.
function showHint() {
  const list = currentScreen() === 'browse' ? $('rx-file-list') : currentScreen() === 'drop' ? $('drop-file-list') : null;
  if (!list || openDialogs().length || swipe.row || state.rx.selecting || rushing()) return;
  const kind = list.id === 'rx-file-list' ? 'pick' : 'remove';
  if (hintsSeen().includes(kind)) return;
  const row = [...list.children].find((x) => swipeButton(x, kind === 'pick' ? 1 : -1));
  if (!row) return;
  const box = row.getBoundingClientRect();
  if (box.top < 60 || box.bottom > innerHeight - 90) return; // nobody would see it: next time
  noteHint(kind);
  const way = (kind === 'pick' ? 1 : -1) * (isRtl() ? -1 : 1);
  const under = document.createElement('div');
  under.className = `swipe-under is-${kind}`;
  under.setAttribute('aria-hidden', 'true');
  under.innerHTML = icon(kind === 'pick' ? 'download' : 'close');
  under.style.width = '72px';
  row.appendChild(under);
  row.classList.add('is-swiped');
  const end = () => { under.remove(); row.classList.remove('is-swiped'); };
  row.animate([{ transform: 'none' }, { transform: `translateX(${way * 72}px)`, offset: 0.3 }, { transform: `translateX(${way * 72}px)`, offset: 0.6 }, { transform: 'none' }], { duration: 1500, easing: 'ease-in-out' }).finished.then(end, end);
}

/* WHO HAS A FILE */

function noteTakenBy(entry, name) {
  if (!entry.file) return;
  entry.got = [...(entry.got || []).filter((x) => x.name !== name), { name, at: Date.now() }].slice(-50);
  refreshSheet();
}

function gotBox(file) {
  const box = document.createElement('div');
  box.className = 'got-list';
  if (!(file.got || []).length) { box.textContent = t('Nobody yet'); return box; }
  for (const { name, at } of file.got) {
    const row = document.createElement('div');
    const who = document.createElement('b');
    who.textContent = name;
    const when = document.createElement('small');
    when.textContent = [chatTime(at), file.goodFor && file.goodFor.has(name) ? `\u2713 ${t('Arrived perfectly')}` : ''].filter(Boolean).join(' \u00b7 ');
    row.append(who, when);
    box.appendChild(row);
  }
  return box;
}

/* QUICK REPLIES */

const QUICK_FIRST = ['Got it!', 'Wait a sec', 'Send more, please'];
const QUICK_MOST = 10;
const QUICK_LONG = 60;

// null: nothing was changed, so they are in the language of DropNet.
function quickReplies() {
  const own = state.settings.quickReplies;
  return Array.isArray(own) ? own.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim().slice(0, QUICK_LONG)).slice(0, QUICK_MOST) : QUICK_FIRST.map((x) => t(x));
}

function saveQuick(list) {
  state.settings.quickReplies = list;
  saveSettings();
  renderQuick();
  renderQuickList();
}

function renderQuick() {
  const box = $('chat-quick');
  box.hidden = !chatOnline() || !!$('chat-input').value.trim();
  if (box.hidden) return;
  const look = JSON.stringify([quickReplies(), I18N.current]);
  if (box.dataset.look === look) return;
  box.dataset.look = look;
  const edit = document.createElement('button');
  edit.className = 'chip quick-edit';
  edit.innerHTML = icon('sliders');
  edit.title = t('Your quick replies');
  edit.setAttribute('aria-label', t('Your quick replies'));
  edit.onclick = openQuick;
  box.replaceChildren(...quickReplies().map((text) => {
    const btn = document.createElement('button');
    btn.className = 'chip';
    btn.dir = 'auto';
    btn.textContent = text;
    btn.onclick = () => { if (chatOnline()) postChat(text); };
    return btn;
  }), edit);
}

function openQuick() {
  renderQuickList();
  openCard('quick-overlay');
}

function closeQuick() {
  closeCard('quick-overlay');
}

function renderQuickList() {
  const list = quickReplies();
  $('quick-list').replaceChildren(...list.map((text, i) => {
    const row = document.createElement('div');
    row.className = 'quick-row';
    const words = Object.assign(document.createElement('span'), { textContent: text, dir: 'auto' });
    const x = Object.assign(document.createElement('button'), { className: 'file-x', textContent: '\u2715' });
    x.setAttribute('aria-label', `${t('Remove')}: ${text}`);
    x.onclick = () => { saveQuick(quickReplies().filter((y, j) => j !== i)); $('quick-new').focus(); };
    row.append(words, x);
    return row;
  }));
  $('btn-quick-add').disabled = list.length >= QUICK_MOST;
  $('btn-quick-reset').hidden = !Array.isArray(state.settings.quickReplies);
}

function addQuick() {
  const text = $('quick-new').value.trim().slice(0, QUICK_LONG);
  if (!text || quickReplies().length >= QUICK_MOST) return;
  $('quick-new').value = '';
  if (!quickReplies().includes(text)) saveQuick([...quickReplies(), text]);
  $('quick-new').focus();
}
