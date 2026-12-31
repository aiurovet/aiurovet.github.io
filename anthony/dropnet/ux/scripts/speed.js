/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Measures the link between two devices, in both directions, with made-up data.

'use strict';

/* CONNECTION TEST */

const SPEED_BLOCK = 256 * 1024;
const SPEED_MS_EACH = 3000;                 // for each direction
const SPEED_WARM_MS = 600;                  // links start slowly, so this part does not count
const SPEED_ASKS = 6;
const SPEED_WAIT_MS = 8000;
const SPEED_LEVELS = [                      // bytes per second in the slower direction
  [7.5e6, 'Very fast. Good for 4K videos and big files'],
  [2.5e6, 'Good for normal videos and big files. 4K videos may be too slow to play before pick-up'],
  [6e5, 'Good for photos and documents. Pick up videos before playing them'],
  [0, 'Slow. Move both devices closer to the Wi-Fi router, or put them on the same Wi-Fi'],
];

const speed = { run: 0, next: 0, waiting: new Map() };

function speedTargets() {
  if (state.live) return [...state.conns.values()].filter((c) => c.open).map((conn) => ({ conn, name: sendName(conn), able: supports(conn, '0.2.79') }));
  const { rx } = state;
  return rx.token && rx.conn && rx.conn.open ? [{ conn: rx.conn, name: sendName(rx.conn), able: rx.hostHasSpeed }] : [];
}

// One question and its answer. "want" bytes come back; "data" goes along.
function speedAsk(conn, want, data) {
  return new Promise((resolve, reject) => {
    const id = ++speed.next;
    const over = (err) => { clearTimeout(timer); speed.waiting.delete(id); conn.off('close', lost); if (err) reject(err); else resolve(); };
    const lost = () => over(new Error('lost'));
    const timer = setTimeout(lost, SPEED_WAIT_MS);
    conn.on('close', lost);
    speed.waiting.set(id, { conn, over });
    conn.send({ t: 'speed', id, want, ...(data ? { data } : {}) });
  });
}

function onSpeed(conn, msg) {
  if (!Number.isSafeInteger(msg.id) || !conn.open) return;
  if (msg.t === 'speed') {
    const want = Number.isSafeInteger(msg.want) ? Math.max(0, Math.min(SPEED_BLOCK, msg.want)) : 0;
    // Whoever does not take the answers gets no more of them.
    if (want && conn.dataChannel && conn.dataChannel.bufferedAmount > 2 * HIGH_WATER) return;
    conn.send({ t: 'speed-back', id: msg.id, ...(want ? { data: speedNoise(want) } : {}) });
    return;
  }
  const ask = speed.waiting.get(msg.id);
  if (ask && ask.conn === conn) ask.over();
}

function speedNoise(size) {
  const out = new Uint8Array(size);
  for (let i = 0; i < size; i += 65536) crypto.getRandomValues(out.subarray(i, Math.min(size, i + 65536)));
  return out.buffer;
}

async function speedDelay(conn) {
  const times = [];
  for (let i = 0; i < 6; i++) {
    const at = performance.now();
    await speedAsk(conn, 0);
    times.push(performance.now() - at);
  }
  return times.sort((a, b) => a - b)[2];
}

async function speedOneWay(conn, down, going) {
  const data = down ? null : speedNoise(SPEED_BLOCK);
  const began = performance.now();
  let counted = 0;
  let from = 0;
  let last = 0;
  // All at once would choke a connection that has just been made.
  const lane = async (_, k) => {
    await new Promise((r) => setTimeout(r, k * 80));
    while (going() && performance.now() - began < SPEED_MS_EACH) {
      await speedAsk(conn, down ? SPEED_BLOCK : 0, data);
      last = performance.now();
      if (!from) { if (last - began > SPEED_WARM_MS) from = last; } else counted += SPEED_BLOCK;
    }
  };
  await Promise.all(Array.from({ length: SPEED_ASKS }, lane));
  if (counted && last > from) return counted * 1000 / (last - from);
  return last ? SPEED_BLOCK * 1000 / (last - began) : 0; // very slow: hardly anything came
}

function speedLevel(rate) {
  return SPEED_LEVELS.find((x) => rate >= x[0])[1];
}

function speedTime(seconds) {
  const s = Math.max(1, Math.round(seconds));
  return s < 90 ? t('{n} seconds', { n: s }) : t('{n} minutes', { n: Math.round(s / 60) });
}

async function runSpeedTest() {
  const targets = speedTargets();
  if (!targets.length) { toast(t(state.live ? 'Nobody else is in the room yet' : 'Not connected')); return; }
  const run = ++speed.run;
  const going = () => run === speed.run;
  const list = $('speed-list');
  const ov = $('speed-overlay');
  list.innerHTML = '';
  ov.hidden = false;
  void ov.offsetWidth;
  ov.classList.add('open');
  $('btn-speed-again').disabled = true;
  $('speed-busy').hidden = !(state.rx.active || state.rx.waiting !== null || [...state.sendStatus.values()].some((x) => !x.done));
  const rows = targets.map(({ name }) => {
    const row = document.createElement('div');
    row.className = 'speed-row';
    row.innerHTML = '<b></b><p class="speed-numbers"></p><p class="footnote"></p><div class="progress is-indeterminate" hidden><div class="progress-fill" style="width:35%"></div></div>';
    row.querySelector('b').textContent = name;
    list.appendChild(row);
    const [numbers, note] = row.querySelectorAll('p');
    return { numbers, note, bar: row.querySelector('.progress') };
  });
  // One after another, or they would slow each other down.
  for (let i = 0; i < targets.length && going(); i++) {
    const { conn, able } = targets[i];
    const { numbers, note, bar } = rows[i];
    if (!able) { note.textContent = t('This device needs a newer version of DropNet for the test'); continue; }
    bar.hidden = false;
    note.textContent = t('Testing\u2026');
    try {
      const delay = await speedDelay(conn);
      const down = going() ? await speedOneWay(conn, true, going) : 0;
      if (going()) numbers.textContent = `\u2193 ${formatSpeed(down)}`;
      if (down > 0 && conn === state.rx.conn) { state.rx.rate = down; renderRxList(); }
      const up = going() ? await speedOneWay(conn, false, going) : 0;
      if (!going()) return;
      const slow = Math.min(down, up);
      numbers.textContent = `\u2193 ${formatSpeed(down)}   \u2191 ${formatSpeed(up)}   ${t('Delay: {n} ms', { n: Math.max(1, Math.round(delay)) })}`;
      note.textContent = `${t(speedLevel(slow))}. ${t('A 1 GB file takes about {time}', { time: speedTime(1073741824 / Math.max(1, slow)) })}.`;
    } catch (err) {
      if (!going()) return;
      note.textContent = t('The connection was lost during the test');
    }
    bar.hidden = true;
  }
  if (going()) $('btn-speed-again').disabled = false;
}

function closeSpeedTest() {
  speed.run++;
  const ov = $('speed-overlay');
  ov.classList.remove('open');
  ov.hidden = true;
}
