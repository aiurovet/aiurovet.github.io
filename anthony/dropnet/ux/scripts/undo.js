/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Files and texts that were taken out of a list can be put back for a few seconds.

'use strict';

/* UNDO */

const UNDO_MS = 7000;
let removed = [];                           // { list, item, at }, in the order they were removed
let undoTimer = null;

// list is 'files', 'texts' or 'offers'.
function removeItem(list, uid) {
  removeItems(list, [uid]);
}

function removeItems(list, uids) {
  let any = false;
  for (const uid of uids) {
    const at = state[list].findIndex((x) => x.uid === uid);
    if (at < 0) continue;
    const [item] = state[list].splice(at, 1);
    removed.push({ list, item, at });
    any = true;
  }
  if (!any) return;
  onSharesChanged();
  showUndo();
}

function showUndo() {
  const last = removed[removed.length - 1];
  const bar = $('undo-bar');
  bar.hidden = !last;
  $('btn-undo-remove').textContent = t('Undo');
  clearTimeout(undoTimer);
  if (!last) return;
  $('undo-text').textContent = removed.length > 1 ? t('{n} items removed', { n: removed.length })
    : t('{name} removed', { name: last.item.name || last.item.text.trim().replace(/\s+/g, ' ').slice(0, 60) });
  // The big button may be at the bottom too: below it if there is room, otherwise above it.
  const big = $('drop-actions').getBoundingClientRect();
  const below = innerHeight - big.bottom;
  const tall = bar.offsetHeight;
  const bar0 = $('dock').hidden ? 24 : innerHeight - $('dock').getBoundingClientRect().top + 10;
  const up = !big.height || below > tall + 60 ? bar0 : below > tall + 12 ? (below - tall) / 2 : innerHeight - big.top + 8;
  document.body.style.setProperty('--undo-up', Math.round(up) + 'px');
  const over = () => { if (bar.matches(':hover, :focus-within')) undoTimer = setTimeout(over, 1000); else forgetUndo(); };
  undoTimer = setTimeout(over, UNDO_MS);
}

function undoRemove() {
  const back = removed.reverse();
  forgetUndo();
  for (const { list, item, at } of back) {
    if (!state[list].some((x) => x.uid === item.uid)) state[list].splice(at, 0, item);
  }
  onSharesChanged();
}

// Without a list: all of them. What was removed from another room or share must not come back here.
function forgetUndo(list) {
  removed = list ? removed.filter((x) => x.list !== list) : [];
  if (!removed.length) { clearTimeout(undoTimer); $('undo-bar').hidden = true; }
}
