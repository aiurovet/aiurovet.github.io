/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Keyboard and screen reader focus: into a dialog when it opens, and back when it closes.

'use strict';

/* FOCUS */

const focusBack = { el: null };

function openDialogs() {
  return [...document.querySelectorAll('.join-request-overlay')].filter((x) => !x.hidden && !x.classList.contains('is-mini'));
}

function followDialogs() {
  const open = openDialogs();
  const behind = [document.querySelector('.app-bar'), $('screens'), $('dock')];
  const at = document.activeElement;
  if (open.length) {
    if (at && behind.some((x) => x.contains(at))) focusBack.el = at;
    for (const x of behind) x.inert = true;
    const top = open[open.length - 1];
    if (top.contains(document.activeElement)) return;
    const card = top.querySelector('[role="dialog"], .join-request-card') || top;
    card.tabIndex = -1;
    card.focus({ preventScroll: true });
    return;
  }
  for (const x of behind) x.inert = false;
  const { el } = focusBack;
  focusBack.el = null;
  if (el && el.isConnected && el.offsetParent && (!at || at === document.body || !at.offsetParent)) el.focus({ preventScroll: true });
}

function installDialogFocus() {
  const watch = new MutationObserver(followDialogs);
  for (const x of document.querySelectorAll('.join-request-overlay')) watch.observe(x, { attributes: true, attributeFilter: ['hidden'] });
}

// Tells a screen reader where it is after the screen has changed.
function focusTitle() {
  const title = $('app-bar-title');
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
}

// Lists are built anew after every change; this keeps the focus on the same control.
function keepFocus(list, build) {
  const at = document.activeElement;
  const row = at && list.contains(at) ? at.closest('.file-row[data-uid]') : null;
  const whole = row && row === at;
  const part = row && at.dataset.part;
  const uid = row && row.dataset.uid;
  const before = rowPlaces(list);
  build();
  glideRows(list, before);
  if (!part && !whole) return;
  const again = list.querySelector(`.file-row[data-uid="${uid}"]${whole ? '' : ` [data-part="${part}"]`}`);
  if (again) again.focus({ preventScroll: true });
}
