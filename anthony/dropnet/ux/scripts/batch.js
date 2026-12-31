/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Picking up several files, or big ones: how long it takes, which one comes first, and a panel with all of them.

'use strict';

/* HOW LONG IT TAKES */

const ABOUT_FROM_SIZE = 20 * 1024 * 1024;
const ABOUT_FROM_S = 10;

// Measured in this room: while a file arrives, or by Test connection.
function noteRate(speed, bytes, ms) {
  if (bytes < 2 * 1024 * 1024 || ms < 1200 || !(speed > 0)) return;
  const { rx } = state;
  rx.rate = rx.rate ? rx.rate * 0.7 + speed * 0.3 : speed;
}

function aboutTime(size) {
  const { rate } = state.rx;
  const s = rate ? size / rate : 0;
  if (size < ABOUT_FROM_SIZE || s < ABOUT_FROM_S) return '';
  const [n, unit] = s < 55 ? [Math.ceil(s / 10) * 10, 'second'] : s < 3300 ? [Math.max(1, Math.round(s / 60)), 'minute'] : [Math.round(s / 360) / 10, 'hour'];
  return t('about {time}', { time: new Intl.NumberFormat(I18N.current, { style: 'unit', unit, unitDisplay: 'short' }).format(n) });
}

/* WHICH ONE COMES FIRST */

// Called before the next one is taken. What was asked for by hand stays in front.
function orderQueue() {
  const { rx } = state;
  if (!state.settings.smallFirst || rx.queue.length < 2 || rx.checking) return;
  const size = new Map(rx.files.map((f) => [f.uid, f.size]));
  rx.queue.sort((a, b) => (b.first || 0) - (a.first || 0) || (a.first ? 0 : (size.get(a.uid) || 0) - (size.get(b.uid) || 0)));
}

// A big file that is arriving now makes room, and goes on right afterwards.
function pickNext(uid) {
  const { rx } = state;
  const at = rx.queue.findIndex((q) => q.uid === uid);
  if (at < 0) return;
  const [item] = rx.queue.splice(at, 1);
  item.first = Date.now();
  rx.queue.unshift(item);
  const act = rx.active;
  if (act && !act.held && !act.finishing && !act.cancelled && act.size >= PAUSE_FROM) {
    act.later = true;
    pauseRxFile(act.uid);
  }
  haptic([12]);
  renderRxList();
  renderQueueSheet(true);
  pumpQueue();
}

// The one that made room is behind the one that was preferred.
function queueAgain(act) {
  if (!act.later) return;
  act.later = false;
  const { queue } = state.rx;
  if (queue.some((q) => q.uid === act.uid)) return;
  const behind = queue.filter((q) => q.first).length;
  queue.splice(Math.max(1, behind), 0, { uid: act.uid, manual: act.manual, cleared: true, first: behind ? 1 : 0 });
}

/* THE PANEL */

const queueSheet = { look: '' };

function openQueueSheet() {
  queueSheet.look = '';
  renderQueueSheet(true);
  openCard('queue-sheet');
  $('btn-queue-close').focus({ preventScroll: true });
  if (motionOn()) $('queue-sheet').querySelector('.sheet-card').animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' });
}

function closeQueueSheet() {
  slideAway('queue-sheet');
  closeCard('queue-sheet');
}

function queueRow(f, part, button) {
  const row = document.createElement('div');
  row.className = 'queue-row';
  row.innerHTML = `<span class="file-icon">${icon(byCat(f.category).icon)}</span><div class="queue-main"><b></b><small></small></div>`;
  row.querySelector('b').textContent = f.name;
  row.querySelector('small').textContent = [part ? `${t('Paused')} \u00b7 ${formatSize(part.received)} / ${formatSize(f.size)}` : formatSize(f.size), aboutTime(f.size - (part ? part.received : 0))].filter(Boolean).join(' \u00b7 ');
  if (button) row.appendChild(button);
  return row;
}

// Only made anew when the order changes, so that no button moves away under a finger.
function renderQueueSheet(open) {
  if (!open && $('queue-sheet').hidden) return;
  const { rx } = state;
  const now = rx.active ? rx.active.uid : rx.waiting;
  const file = (uid) => rx.files.find((f) => f.uid === uid);
  const queue = rx.queue.map((q) => file(q.uid)).filter(Boolean);
  const sum = rx.batch && rx.batch.sum;
  $('queue-sum').textContent = sum && sum.all ? [t('{n} of {all} files', { n: sum.done, all: sum.all }), sum.running && sum.eta ? formatEta(sum.eta) : ''].filter(Boolean).join(' \u00b7 ') : '';
  const look = JSON.stringify([now, queue.map((f) => [f.uid, !!partialOf(f.uid)]), I18N.current]);
  if (look !== queueSheet.look) {
    queueSheet.look = look;
    const f = file(now);
    $('queue-now').hidden = !f;
    if (f) $('queue-now-row').replaceChildren(queueRow(f, null, null));
    $('queue-next').hidden = !queue.length;
    $('queue-list').replaceChildren(...queue.slice(0, 200).map((x, i) => {
      const btn = document.createElement('button');
      btn.className = 'file-btn';
      btn.textContent = t('Get first');
      btn.setAttribute('aria-label', `${t('Get first')}: ${x.name}`);
      btn.onclick = () => pickNext(x.uid);
      return queueRow(x, partialOf(x.uid), i || (rx.active && rx.active.size >= PAUSE_FROM) ? btn : null);
    }));
    $('queue-empty').hidden = !!f || queue.length > 0;
  }
  const line = $('queue-now-row').querySelector('small');
  if (rx.active && line) {
    const { pct, eta, speed: rate, received, total } = transferStats(rx.active);
    line.textContent = `${formatSize(received)} / ${formatSize(total)}${eta ? ` \u00b7 ${formatSpeed(rate)} \u00b7 ${formatEta(eta)}` : ''}`;
    $('queue-now-bar').style.width = pct + '%';
  } else $('queue-now-bar').style.width = '0%';
  $('queue-small').checked = !!state.settings.smallFirst;
}

function onSmallFirst(on) {
  state.settings.smallFirst = on;
  saveSettings();
  $('queue-small').checked = $('set-smallfirst').checked = on;
  orderQueue();
  renderRxList();
  renderQueueSheet();
}

// Holding a file that waits opens the panel too.
function installBatch() {
  for (const id of ['rx-file-list', 'guest-file-list']) {
    let timer = 0;
    let at = null;
    const stop = () => { clearTimeout(timer); at = null; };
    $(id).addEventListener('pointerdown', (e) => {
      const row = e.target.closest('.file-row');
      stop();
      if (!row || e.target.closest('button') || !state.rx.queue.some((q) => q.uid === Number(row.dataset.uid))) return;
      at = [e.clientX, e.clientY];
      timer = setTimeout(() => { stop(); haptic([14]); openQueueSheet(); }, 550);
    });
    $(id).addEventListener('pointermove', (e) => { if (at && Math.hypot(e.clientX - at[0], e.clientY - at[1]) > 10) stop(); });
    for (const x of ['pointerup', 'pointercancel']) $(id).addEventListener(x, stop);
    $(id).addEventListener('contextmenu', (e) => { const row = e.target.closest('.file-row'); if (row && state.rx.queue.some((q) => q.uid === Number(row.dataset.uid))) e.preventDefault(); });
  }
  for (const id of ['rx-total', 'guest-total']) $(id).addEventListener('click', openQueueSheet);
}

/* WHEN ALL OF IT IS THERE */

const DONE_SOUND_FROM = 50 * 1024 * 1024;

function soundWhenDone(sum) {
  if (sum.all && sum.done === sum.all && (sum.all > 1 || sum.size >= DONE_SOUND_FROM)) playEvent('soundDone');
}

/* A SLOW CONNECTION */

const SLOW_BELOW = 1.5 * 1024 * 1024;       // bytes a second
const SLOW_AFTER_MS = 15000;
const SLOW_LEFT_S = 90;
const slow = { since: 0, told: '' };        // one tip for each room

function lookForSlow(act) {
  const { eta, speed: rate } = transferStats(act);
  const is = rate > 0 && rate < SLOW_BELOW && eta > SLOW_LEFT_S;
  if (!is) { slow.since = 0; return; }
  if (!slow.since) slow.since = Date.now();
  if (Date.now() - slow.since < SLOW_AFTER_MS || slow.told === state.code) return;
  slow.told = state.code;
  showSlowTip();
}

function showSlowTip() {
  const mobile = navigator.connection && navigator.connection.type === 'cellular';
  $('slow-tip-text').textContent = t(mobile ? 'You are on mobile data. On Wi-Fi it is usually faster.'
    : !$('net-note').hidden ? 'You are on different networks. On the same Wi-Fi it is much faster.'
      : 'Move both devices closer to the Wi-Fi router, and pause other downloads.');
  $('slow-tip').hidden = false;
}

/* A LOW BATTERY */

const BATTERY_LOW = 0.15;
const BATTERY_FROM = 300 * 1024 * 1024;
const battery = { asked: false };

async function mayUseBattery(size) {
  if (battery.asked || size < BATTERY_FROM || !navigator.getBattery) return true;
  const now = await navigator.getBattery().catch(() => null);
  if (!now || now.charging || now.level > BATTERY_LOW) return true;
  battery.asked = true;                     // once is enough until DropNet is opened again
  const answer = await askInTurn({
    title: t('Your battery is low'),
    text: t('It is at {n}%, and this is about {size}. Connect a charger, or it may stop halfway.', { n: Math.round(now.level * 100), size: formatSize(size) }),
    yes: t('Continue'), no: t('Cancel'),
  });
  if (answer === 'no') battery.asked = false;
  return answer !== 'no';
}
