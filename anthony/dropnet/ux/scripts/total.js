/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// One bar for everything that is being picked up, on both devices.

'use strict';

/* TOTAL PROGRESS */

const TOTAL_WINDOW_MS = 8000;               // the speed is taken from this long
const TOTAL_STAYS_MS = 2500;                // "20 of 20 files" can be read before it goes

// rx.batch: { uids, samples, told, over }. It begins with the first file asked for and ends with the last one.
function countTotal() {
  const { rx } = state;
  const busy = new Set([rx.active && rx.active.uid, rx.waiting, ...rx.queue.map((q) => q.uid)]);
  const known = rx.files.filter((f) => busy.has(f.uid));
  const batch = rx.batch || (rx.batch = { uids: new Set(), samples: [], told: 0, over: 0 });
  const running = [...busy].some((x) => x !== null && x !== undefined);
  if (running && batch.over) { batch.uids.clear(); batch.over = batch.start = 0; } // the next batch
  if (running && !batch.start) batch.start = Date.now();
  for (const f of known) batch.uids.add(f.uid);
  if (!batch.over) for (const uid of batch.uids) if (!busy.has(uid) && !rx.saves.has(uid)) batch.uids.delete(uid); // cancelled, paused or failed
  const files = rx.files.filter((f) => batch.uids.has(f.uid));
  const sum = { all: files.length, done: 0, size: 0, got: 0, running };
  for (const f of files) {
    const part = rx.active && rx.active.uid === f.uid ? rx.active : partialOf(f.uid);
    if (rx.saves.has(f.uid)) sum.done++;
    sum.size += f.size;
    sum.got += rx.saves.has(f.uid) ? f.size : part ? Math.min(part.received, f.size) : 0;
  }
  const now = Date.now();
  if (batch.size !== sum.size) batch.samples = []; // more files or fewer: what is here jumps
  batch.size = sum.size;
  const last = batch.samples[batch.samples.length - 1];
  if (!last || now - last[0] >= 400) batch.samples.push([now, sum.got]);
  while (batch.samples.length > 2 && now - batch.samples[0][0] > TOTAL_WINDOW_MS) batch.samples.shift();
  const [from, had] = batch.samples[0];
  const speed = now - from >= 1000 ? (sum.got - had) / (now - from) * 1000 : 0;
  sum.eta = speed > 0 ? (sum.size - sum.got) / speed : 0;
  return sum;
}

function refreshTotal() {
  const { rx } = state;
  const sum = countTotal();
  const { batch } = rx;
  batch.sum = sum;
  if (!sum.running && !batch.over) {
    batch.over = Date.now();
    if (batch.start && !failedNow().length) soundWhenDone(sum);
    if (batch.start && !failedNow().length) showDone(sum, batch.over - batch.start);
    if (sum.all > 1) setTimeout(refreshTotal, TOTAL_STAYS_MS + 50);
  }
  renderThanks();
  document.body.classList.toggle('is-rushing', sum.running && rushing());
  const show = sum.all > 1 && (sum.running || Date.now() - batch.over < TOTAL_STAYS_MS);
  for (const id of ['rx-total', 'guest-total']) {
    const el = $(id);
    el.hidden = !show || (id === 'guest-total') !== state.live;
    if (!el.hidden) paintTotal(el, sum);
  }
  tellTotal(show ? sum : null);
}

function paintTotal(el, { done, all, got, size, eta }) {
  const pct = size ? Math.min(100, got / size * 100) : done / all * 100;
  el.dataset.pct = Math.floor(pct) + '%';
  el.querySelector('.total-text').textContent = t('{n} of {all} files', { n: done, all });
  el.querySelector('.total-left').textContent = eta && done < all ? formatEta(eta) : '';
  const bar = el.querySelector('.progress');
  bar.setAttribute('aria-label', t('Total progress'));
  if (['rx-total', 'guest-total'].includes(el.id) && !el.querySelector('.total-more')) {
    const more = Object.assign(document.createElement('button'), { className: 'total-more link-button', innerHTML: icon('chevron'), title: t('Show what is loading') });
    more.setAttribute('aria-label', t('Show what is loading'));
    el.querySelector('.total-text').after(more);
  }
  bar.setAttribute('aria-valuenow', String(Math.floor(pct)));
  bar.firstElementChild.style.width = pct + '%';
}

// The device that sends only knows about one file at a time, so it is told.
function tellTotal(sum) {
  const { conn, batch } = state.rx;
  if (state.live || !conn || !conn.open) return;
  const now = Date.now();
  const step = sum ? `${sum.done}/${sum.all}` : '';
  if (step === (batch.step || '') && (!sum || now - batch.told < 1000)) return;
  batch.step = step;
  batch.told = now;
  conn.send({ t: 'total', ...(sum ? { done: sum.done, all: sum.all, got: sum.got, size: sum.size, eta: Math.round(sum.eta) } : { all: 0 }) });
}

function noteTotal(conn, msg) {
  const ok = ['done', 'all', 'got', 'size', 'eta'].every((k) => Number.isFinite(msg[k]) && msg[k] >= 0) && msg.all > 1 && msg.done <= msg.all;
  const had = conn._total;
  conn._total = ok ? { done: msg.done, all: msg.all, got: msg.got, size: msg.size, eta: msg.eta } : null;
  const card = [...document.querySelectorAll('.live-device-card')].find((c) => c.dataset.peer === conn.peer);
  const el = card && card.querySelector('.total');
  paintRing(card, conn);
  if (ok && el) paintTotal(el, conn._total);
  else if (ok || had) renderDevices();
}

function totalBox() {
  return '<div class="total"><div class="total-head"><b class="total-text"></b><span class="total-left"></span></div><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill"></div></div></div>';
}
