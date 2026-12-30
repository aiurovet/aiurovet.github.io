/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// How far it is, in the title of the browser tab, and a summary after a large pick-up.

'use strict';

/* PROGRESS IN THE TAB */

function workNow() {
  let got = 0;
  let size = 0;
  const { batch } = state.rx;
  if (batch && batch.sum && batch.sum.running) { got += batch.sum.got; size += batch.sum.size; }
  for (const [peer, st] of state.sendStatus) {
    if (!st || st.done) continue;
    const conn = state.conns.get(peer);
    const all = conn && conn._total;
    got += all ? all.got : st.sent;
    size += all ? all.size : st.total;
  }
  return size ? Math.min(99, Math.floor(got / size * 100)) : -1;
}

function refreshTitle() {
  const done = workNow();
  const title = done < 0 ? t('DropNet - drop files on the network') : `${done}% \u00b7 DropNet`;
  if (document.title !== title) document.title = title;
}

/* ALL DONE */

const DONE_FROM_SIZE = 50 * 1024 * 1024;
const DONE_FROM_FILES = 10;
const DONE_STAYS_MS = 12000;
let doneTimer = 0;

// 0:07, 12:30 or 1:02:05
function clockText(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  const two = (n) => String(n).padStart(2, '0');
  const h = Math.floor(s / 3600);
  return h ? `${h}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}` : `${Math.floor(s / 60)}:${two(s % 60)}`;
}

// With a name it is about what was sent to someone.
function showDone({ all, done, size }, ms, sentTo) {
  if (!all || done < all || (size < DONE_FROM_SIZE && all < DONE_FROM_FILES)) return;
  $('done-title').textContent = sentTo ? t('Sent to {name}', { name: sentTo }) : t('All done!');
  $('btn-thanks').hidden = !!sentTo || !canThank();
  $('done-files').textContent = `${t('Files: {n}', { n: all })} \u00b7 ${formatSize(size)}`;
  $('done-speed').textContent = `${clockText(ms)} \u00b7 ${formatSpeed(size / Math.max(1, ms / 1000))}`;
  const card = $('done-card');
  $('toast').hidden = true;
  card.hidden = false;
  clearTimeout(doneTimer);
  doneTimer = setTimeout(hideDone, DONE_STAYS_MS);
  if (!motionOn()) return;
  card.animate([{ opacity: 0, transform: 'translate(-50%, 6em) scale(0.8)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], { duration: 520, easing: 'cubic-bezier(0.2, 1.2, 0.35, 1)' });
  $('done-mark').animate([{ transform: 'scale(0.2) rotate(-200deg)' }, { transform: 'none' }], { duration: 900, delay: 120, fill: 'backwards', easing: 'cubic-bezier(0.2, 1.3, 0.35, 1)' });
}

function hideDone() {
  clearTimeout(doneTimer);
  $('done-card').hidden = true;
}
