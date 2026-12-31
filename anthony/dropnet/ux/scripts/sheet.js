/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The options of a file, in a panel that slides up from the bottom. And swiping a file.

'use strict';

/* THE PANEL */

// The lists say what can be set for each file; here it is shown for the one in openOptions.
const optionMakers = new Map();             // uid -> { file, controls }
const sheet = { uid: null };

function sheetFile() {
  const made = optionMakers.get([...openOptions][0]);
  return made && (state.files.includes(made.file) || state.offers.includes(made.file)) ? made : null;
}

function openSheet(uid) {
  openOptions.clear();
  openOptions.add(uid);
  sheet.uid = null;
  refreshSheet();
  if ($('file-sheet').hidden) return;
  $('btn-sheet-close').focus({ preventScroll: true });
  haptic([8]);
  if (!motionOn()) { showWholePicture(); return; }
  calmGlow();
  const card = $('file-sheet').querySelector('.sheet-card');
  $('file-sheet').querySelector('.join-request-scrim').animate([{ opacity: 0 }, { opacity: 1 }], 200);
  card.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }).finished.then(showWholePicture, () => {});
}

function closeSheet() {
  const [uid] = openOptions;
  if (uid === undefined) return;
  if ($('file-sheet').contains(document.activeElement)) document.activeElement.blur(); // what was typed counts
  slideAway('file-sheet');
  const [now] = openOptions;
  openOptions.clear();
  refreshSheet();
  followDialogs(); // now, so that the list can have the focus again
  const row = document.querySelector(`.file-row[data-options="${now}"]`);
  if (row && row.querySelector('.file-more')) row.querySelector('.file-more').focus({ preventScroll: true });
}

// After every change of a list, as the file may have changed too.
function refreshSheet() {
  const made = sheetFile();
  if (!made) {
    openOptions.clear();
    sheet.uid = null;
    if (!$('file-sheet').hidden) closeCard('file-sheet');
    $('sheet-options').replaceChildren();
    return;
  }
  const { file, controls } = made;
  const fresh = sheet.uid !== file.uid;
  $('sheet-name').textContent = file.name;
  $('sheet-info').textContent = [formatSize(file.size), ...optionsText(file)].join(' \u00b7 ');
  if (fresh) showSheetPicture(file);
  sheet.uid = file.uid;
  const at = document.activeElement;
  const box = $('sheet-options');
  const inside = box.contains(at);
  if (!fresh && inside && at.matches('input[type="text"], input:not([type]), textarea') && at.value !== at.defaultValue) return; // still typing
  const part = inside && at.closest('[data-part]');
  const name = part && part.dataset.part;
  fillOptions(box, controls);
  for (const x of box.querySelectorAll('.text-input')) x.defaultValue = x.value;
  if (name) {
    const again = [...box.querySelectorAll('[data-part]')].find((x) => x.dataset.part === name);
    const to = again && (again.tagName === 'DIV' ? again.querySelector('button') : again);
    if (to) to.focus({ preventScroll: true });
  }
  if ($('file-sheet').hidden) openCard('file-sheet');
}

function showSheetPicture(file) {
  const box = $('sheet-picture');
  const thumb = thumbOf(file);
  box.classList.toggle('is-icon', !thumb);
  if (!thumb) { box.innerHTML = icon(byCat(file.category).icon); return; }
  const img = new Image();
  img.alt = '';
  img.src = thumb;
  box.replaceChildren(img);
}

// The small one is there at once. The whole photo is made ready at the side, when nothing moves any more.
async function showWholePicture() {
  const made = sheetFile();
  const img = $('sheet-picture').querySelector('img');
  if (!made || !img) return;
  const { file } = made;
  if (!file.file || file.category !== 'images' || file.size > 30 * 1024 * 1024) return;
  const bitmap = await createImageBitmap(file.file, { resizeWidth: 1000, resizeQuality: 'medium' }).catch(() => null);
  if (!bitmap) return;
  if (sheet.uid === file.uid && img.isConnected) {
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    img.replaceWith(canvas);
  }
  bitmap.close();
}

function fillOptions(box, controls) {
  box.replaceChildren();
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
}

function removeFromSheet() {
  const made = sheetFile();
  if (!made) return;
  closeSheet();
  if (state.offers.includes(made.file)) Main.onRemoveOffer(made.file.uid); else Main.onRemoveFile(made.file.uid);
}

// Pulled down by its head, it closes.
function installSheet() {
  // What was typed and finished is no longer being typed
  $('sheet-options').addEventListener('change', (e) => { if (e.target.matches('.text-input')) e.target.defaultValue = e.target.value; }, { capture: true });
  const card = $('file-sheet').querySelector('.sheet-card');
  const head = $('sheet-head');
  let from = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    from = e.clientY;
    card.style.transition = 'none';
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', (e) => { if (from !== null) card.style.transform = `translateY(${Math.max(0, e.clientY - from)}px)`; });
  const end = (e) => {
    if (from === null) return;
    const far = e.type === 'pointerup' && e.clientY - from > 90;
    from = null;
    const was = card.style.transform;
    card.style.transform = '';
    card.style.transition = '';
    if (far) closeSheet();
    else if (motionOn() && was) card.animate([{ transform: was }, { transform: 'none' }], { duration: 220, easing: EASE_OUT });
  };
  head.addEventListener('pointerup', end);
  head.addEventListener('pointercancel', end);
}

/* SWIPING A FILE */

// Towards the end of the line: pick it up. The other way: take out one's own. In Arabic both are the other way round.
const SWIPE_EDGE = 26;                      // Android goes back when a finger starts at the edge
const SWIPE_LOCK = 12;
const swipe = { row: null };

function swipeButton(row, way) {
  if (state.rx.selecting && row.dataset.share !== '1') return null;
  const btn = way > 0 ? row.querySelector('[data-swipe="pick"]') : row.querySelector('[data-swipe="remove"]');
  return btn && !btn.disabled ? btn : null;
}

function installSwipe() {
  for (const id of ['drop-file-list', 'rx-file-list', 'guest-file-list']) $(id).addEventListener('pointerdown', startSwipe);
}

function startSwipe(e) {
  const row = e.target.closest('.file-row');
  if (swipe.row || !row || e.pointerType !== 'touch' || !e.isPrimary || e.target.closest('input, select')) return;
  if (e.clientX < SWIPE_EDGE || e.clientX > innerWidth - SWIPE_EDGE) return;
  const sign = isRtl() ? -1 : 1;
  const s = { row, x: e.clientX, y: e.clientY, way: 0, btn: null, dx: 0, ready: false, under: null };
  swipe.row = row;
  const need = Math.min(130, row.offsetWidth * 0.32);
  const move = (ev) => {
    if (ev.pointerId !== e.pointerId) return;
    if (!row.isConnected) { finish(false); return; } // the list was made anew
    const dx = ev.clientX - s.x;
    const dy = ev.clientY - s.y;
    if (!s.way) {
      if (Math.abs(dy) > SWIPE_LOCK && Math.abs(dy) > Math.abs(dx)) { finish(false); return; }
      if (Math.abs(dx) < SWIPE_LOCK) return;
      s.way = Math.sign(dx) * sign;
      s.btn = swipeButton(row, s.way);
      if (!s.btn) { finish(false); return; }
      s.under = document.createElement('div');
      s.under.className = `swipe-under ${s.way > 0 ? 'is-pick' : 'is-remove'}`;
      s.under.setAttribute('aria-hidden', 'true');
      s.under.innerHTML = icon(s.way > 0 ? 'download' : 'close');
      row.appendChild(s.under);
      row.classList.add('is-swiped');
    }
    const far = Math.max(0, dx * sign * s.way - SWIPE_LOCK);
    s.dx = far > need ? need + (far - need) * 0.35 : far;
    row.style.transform = `translateX(${s.dx * sign * s.way}px)`;
    s.under.style.width = s.dx + 'px';
    const ready = far >= need;
    if (ready !== s.ready) {
      s.ready = ready;
      s.under.classList.toggle('is-ready', ready);
      if (ready) haptic([12]);
    }
  };
  const finish = (go) => {
    if (go && s.btn) noteHint(s.way > 0 ? 'pick' : 'remove'); // found by themselves
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', cancel);
    swipe.row = null;
    if (!s.way || !s.btn) return;
    // The finger ends on the row: that is no tap.
    const quiet = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    row.addEventListener('click', quiet, { capture: true, once: true });
    const at = row.style.transform;
    const rest = () => {
      row.removeEventListener('click', quiet, { capture: true });
      row.style.transform = '';
      row.classList.remove('is-swiped');
      if (s.under) s.under.remove();
    };
    const act = () => { rest(); if (go && s.btn.isConnected && !s.btn.disabled) s.btn.click(); };
    if (!motionOn() || !row.isConnected) { setTimeout(act, 0); return; }
    const out = go && s.way < 0;
    if (!out) s.under.animate([{ width: s.dx + 'px' }, { width: '0px' }], { duration: 220, easing: EASE_OUT, fill: 'forwards' });
    row.animate([{ transform: at }, { transform: out ? `translateX(${-sign * row.offsetWidth}px)` : 'none' }], { duration: 220, easing: EASE_OUT, fill: 'forwards' }).finished
      .then((x) => { act(); x.cancel(); }, act);
  };
  const up = (ev) => { if (ev.pointerId === e.pointerId) finish(s.ready); };
  const cancel = (ev) => { if (ev.pointerId === e.pointerId) finish(false); };
  addEventListener('pointermove', move);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', cancel);
}
