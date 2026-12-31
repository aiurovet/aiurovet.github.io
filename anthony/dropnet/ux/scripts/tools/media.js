/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changing songs and videos. See ux/scripts/tools.js
// An MP3 and the picture of a video are not made anew: what is kept is copied as it is, so they stay as good as they were.

'use strict';

/* THE TWO ENDS: a strip with a grip on each side, and buttons for small steps */

const mediaTime = (s) => `${Math.floor(s / 60)}:${(Math.floor(s * 10 + 0.001) % 600 / 10).toFixed(1).padStart(4, '0')}`;

const cutHtml = (id) => `<div class="tl-cut" id="tl-cut" dir="ltr"><canvas id="${id}" aria-hidden="true"></canvas><i class="is-off" id="tl-off-a"></i><i class="is-off" id="tl-off-b"></i><i id="tl-head"></i>${[['a', 'Start'], ['b', 'End']].map(([x, name]) => `<button type="button" class="tl-grip is-${x}" data-grip="${x}" role="slider" aria-label="${escapeHtml(t(name))}" aria-valuemin="0" aria-valuemax="100"></button>`).join('')}</div>
  <div class="tl-ends" dir="ltr">${[['a', 'Start', 'Start a little earlier', 'Start a little later'], ['b', 'End', 'End a little earlier', 'End a little later']].map(([x, name, less, more]) => `<div>${tlBtn(x + '-less', less, 'minus')}<b><small>${escapeHtml(t(name))}</small><span id="tl-at-${x}" dir="ltr"></span></b>${tlBtn(x + '-more', more, 'add')}</div>`).join('')}</div>`;

// `it` has: length, st with a and b in seconds, least, history, put(which, seconds) and moved(which)
function cutMount(it) {
  const box = $('tl-cut');
  let grip = '';
  const at = (e) => { const r = box.getBoundingClientRect(); const pad = 22; return Math.min(1, Math.max(0, (e.clientX - r.left - pad) / (r.width - 2 * pad))) * it.length(); };
  box.addEventListener('pointerdown', (e) => {
    if (e.button || grip) return;
    e.preventDefault();
    const x = at(e);
    const { a, b } = it.st();
    grip = e.target.dataset.grip || (Math.abs(x - a) < Math.abs(x - b) ? 'a' : 'b');
    box.setPointerCapture(e.pointerId);
    it.history.push();
    if (!e.target.dataset.grip) it.put(grip, x);
    box.querySelector(`[data-grip="${grip}"]`).focus({ preventScroll: true });
    syncTool();
  });
  box.addEventListener('pointermove', (e) => { if (grip) { it.put(grip, at(e)); syncTool(); } });
  for (const x of ['pointerup', 'pointercancel']) box.addEventListener(x, () => { if (grip) { const was = grip; grip = ''; it.moved(was); syncTool(); } });
  box.addEventListener('keydown', (e) => {
    const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
    if (!way || !e.target.dataset.grip) return;
    e.preventDefault();
    e.stopPropagation();
    cutStep(it, e.target.dataset.grip, way);
    syncTool();
  });
}

function cutStep(it, which, way) {
  it.history.push();
  if (it.step) it.step(which, way); else it.put(which, it.st()[which] + way * 0.1);
  it.moved(which);
}

function cutSync(it) {
  const { a, b } = it.st();
  const all = it.length() || 1;
  const place = (share) => `calc(22px + ${share} * (100% - 44px))`;
  for (const [x, s] of [['a', a], ['b', b]]) {
    const grip = $('tl-cut').querySelector(`[data-grip="${x}"]`);
    grip.style.left = place(s / all);
    grip.setAttribute('aria-valuenow', Math.round(s / all * 100));
    grip.setAttribute('aria-valuetext', mediaTime(s));
    $('tl-at-' + x).textContent = mediaTime(s);
  }
  $('tl-off-a').style.width = place(a / all);
  $('tl-off-b').style.left = place(b / all);
}

const cutHead = (share) => { $('tl-head').style.left = `calc(22px + ${share} * (100% - 44px))`; };

function setPlayButton(on) {
  const btn = $('tool').querySelector('[data-act="play"]');
  btn.querySelector('path').setAttribute('d', TOOL_ICONS[on ? 'pause' : 'play'][1] || TOOL_ICONS[on ? 'pause' : 'play'][0]);
  btn.setAttribute('aria-label', t(on ? 'Pause' : 'Play'));
  btn.title = t(on ? 'Pause' : 'Play');
}

/* MP3: its parts (frames) of 26 ms each */

const mp3Parts = (() => {
  const RATES = [[11025, 12000, 8000], null, [22050, 24000, 16000], [44100, 48000, 32000]];
  const KBPS = [[0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]];
  const seven = (b, p) => (b[p] & 127) << 21 | (b[p + 1] & 127) << 14 | (b[p + 2] & 127) << 7 | (b[p + 3] & 127);

  function head(b, p) {
    if (b[p] !== 0xFF || (b[p + 1] & 0xE0) !== 0xE0 || (b[p + 1] >> 1 & 3) !== 1) return null;
    const version = b[p + 1] >> 3 & 3;
    const kbps = KBPS[version === 3 ? 0 : 1][b[p + 2] >> 4];
    const rate = RATES[version] && RATES[version][b[p + 2] >> 2 & 3];
    if (!kbps || !rate) return null;
    const samples = version === 3 ? 1152 : 576;
    const mono = b[p + 3] >> 6 === 3;
    return { at: p, size: Math.floor(samples / 8 * kbps * 1000 / rate) + (b[p + 2] >> 1 & 1), rate, samples, mono, kbps, old: version !== 3, crc: !(b[p + 1] & 1), side: version === 3 ? (mono ? 17 : 32) : (mono ? 9 : 17) };
  }

  function read(b) {
    let p = 0;
    while (b[p] === 0x49 && b[p + 1] === 0x44 && b[p + 2] === 0x33) p += 10 + seven(b, p + 6);
    const list = [];
    let lost = 0;
    let first = null;
    while (p + 4 < b.length) {
      const h = head(b, p);
      const next = h && p + h.size;
      if (h && (!first || (h.rate === first.rate && h.samples === first.samples && h.mono === first.mono)) && (next >= b.length - 4 || head(b, next) || (first && next <= b.length))) {
        if (next > b.length) break;
        first = first || h;
        list.push(h);
        p = next;
      } else { p++; lost++; if (!first && lost > 200000) break; }
    }
    if (list.length < 3 || lost > b.length / 4) throw new Error('not an MP3');
    // The first one can hold only numbers about the song
    const word = String.fromCharCode(...b.subarray(list[0].at + 4 + (list[0].crc ? 2 : 0) + list[0].side, list[0].at + 8 + (list[0].crc ? 2 : 0) + list[0].side));
    let skip = 0;
    const counted = word === 'Xing' || word === 'Info';
    if (counted) {
      const q = list[0].at + 4 + (list[0].crc ? 2 : 0) + list[0].side;
      const flags = b[q + 7];
      const more = q + 8 + (flags & 1 ? 4 : 0) + (flags & 2 ? 4 : 0) + (flags & 4 ? 100 : 0) + (flags & 8 ? 4 : 0);
      if (/^(LAME|Lav[cf])/.test(String.fromCharCode(...b.subarray(more, more + 4)))) skip = (b[more + 21] << 4 | b[more + 22] >> 4) + 529;
      list.shift();
    }
    return { list, first, skip, vary: counted || list.some((x) => x.kbps !== first.kbps) };
  }

  const bits = (b, at, many) => { let x = 0; for (let i = at; i < at + many; i++) x = x << 1 | b[i >> 3] >> (7 - (i & 7)) & 1; return x; };
  const putBits = (b, at, many, x) => { for (let i = 0; i < many; i++) { const j = at + i; const m = 128 >> (j & 7); if (x >> (many - 1 - i) & 1) b[j >> 3] |= m; else b[j >> 3] &= ~m; } };

  function check(b, h) {
    let sum = 0xFFFF;
    const add = (byte) => { for (let i = 7; i >= 0; i--) { const top = sum >> 15 ^ byte >> i & 1; sum = sum << 1 & 0xFFFF; if (top) sum ^= 0x8005; } };
    add(b[2]); add(b[3]);
    for (let i = 0; i < h.side; i++) add(b[6 + i]);
    b[4] = sum >> 8; b[5] = sum & 255;
  }

  // Loudness is a number in every part. One step more is 2^(1/4) as loud. `steps` gets the share of the part, 0 or 0.5.
  function louder(b, h, steps) {
    const from = (4 + (h.crc ? 2 : 0)) * 8;
    const ways = h.mono ? 1 : 2;
    let at = from + (h.old ? 8 + ways : 9 + (h.mono ? 5 : 3) + 4 * ways);
    for (let g = 0; g < (h.old ? 1 : 2); g++) {
      const by = steps(g / 2);
      for (let c = 0; c < ways; c++) {
        const now = bits(b, at + 21, 8);
        putBits(b, at + 21, 8, by === -Infinity ? 0 : Math.min(255, Math.max(0, now + by)));
        at += h.old ? 63 : 59;
      }
    }
    if (h.crc) check(b, h);
  }

  // Without this, players guess wrong how long a song with changing sizes is.
  function numbers(b, list, size) {
    const big = list.reduce((m, x) => (x.size > m.size ? x : m));
    const out = new Uint8Array(big.size);
    out.set(b.subarray(big.at, big.at + 4));
    out[1] |= 1;
    const v = new DataView(out.buffer);
    const at = 4 + big.side;
    if (at + 16 > out.length) return new Uint8Array(0);
    out.set([88, 105, 110, 103, 0, 0, 0, 3], at);
    v.setUint32(at + 8, list.length);
    v.setUint32(at + 12, size + out.length);
    return out;
  }

  // From `a` to `b` seconds, `gain(seconds)` in steps
  function cut(bytes, song, a, b, gain) {
    const { list, first, skip, vary } = song;
    const each = first.samples / first.rate;
    const early = skip / first.rate;
    const from = Math.max(0, Math.min(list.length - 1, Math.floor((a + early) / each)));
    const to = Math.max(from + 1, Math.min(list.length, Math.ceil((b + early) / each)));
    // A part can use what is left over in the two before it. Those come along without a sound.
    const lead = Math.max(0, from - 2);
    const kept = list.slice(lead, to);
    const pieces = kept.map((h, i) => {
      const part = bytes.slice(h.at, h.at + h.size);
      const k = lead + i;
      louder(part, h, (share) => (k < from ? -Infinity : gain((k + share) * each - early)));
      return part;
    });
    const size = pieces.reduce((n, x) => n + x.length, 0);
    return [...(vary ? [numbers(bytes, kept, size)] : []), ...pieces];
  }

  return { read, cut };
})();

/* THE WORKER that makes an MP3. `alive` says if it is still wanted, `say` how far it is. */

const saveWord = (word) => { const btn = $('tool').querySelector('.tl-main-btn'); if (btn) btn.textContent = word; };

async function withSoundWorker(run) {
  const worker = new Worker(`ux/scripts/tools/mp3-worker.js?v=${VERSION}`);
  const ask = (message, send = []) => new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data));
    worker.onerror = () => reject(new Error('no worker'));
    worker.postMessage(message, send);
  });
  try { return await run(ask, worker); } finally { worker.terminate(); }
}

// `parts` gives [samples, how much is done], again and again.
async function writeMp3(ask, worker, { rate, channels, parts, alive }) {
  worker.postMessage({ start: { rate, channels, kbps: 256 } });
  for (const [part, share] of parts) {
    await ask({ samples: part }, [part.buffer]);
    if (!alive()) throw new Error('closed');
    saveWord(`${Math.round(share * 100)} %`);
  }
  return (await ask({ end: true })).song;
}

/* THE WORDS inside an MP3 (ID3): title, artist and cover are new, the rest stays */

async function songWords(blob, { title, artist, cover }) {
  const seven = (n) => [n >> 21 & 127, n >> 14 & 127, n >> 7 & 127, n & 127];
  const plain = (n) => [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255];
  const read7 = (b, p) => (b[p] & 127) << 21 | (b[p + 1] & 127) << 14 | (b[p + 2] & 127) << 7 | (b[p + 3] & 127);
  const old = blob ? new Uint8Array(await blob.slice(0, 10).arrayBuffer()) : [];
  let four = false;
  const parts = [];
  if (old[0] === 0x49 && old[1] === 0x44 && old[2] === 0x33 && (old[3] === 3 || old[3] === 4) && !(old[5] & 0xC0)) {
    four = old[3] === 4;
    const b = new Uint8Array(await blob.slice(10, 10 + read7(old, 6)).arrayBuffer());
    for (let p = 0; p + 10 < b.length && b[p];) {
      const id = String.fromCharCode(...b.subarray(p, p + 4));
      const size = four ? read7(b, p + 4) : new DataView(b.buffer).getUint32(p + 4);
      if (!size || p + 10 + size > b.length) break;
      if (!['TIT2', 'TPE1', 'APIC', 'TLEN'].includes(id)) parts.push(b.slice(p, p + 10 + size));
      p += 10 + size;
    }
  }
  const add = (id, body) => { const out = new Uint8Array(10 + body.length); out.set([...id].map((c) => c.charCodeAt(0))); out.set((four ? seven : plain)(body.length), 4); out.set(body, 10); parts.unshift(out); };
  const text = (s) => {
    if (four) return new Uint8Array([3, ...new TextEncoder().encode(s)]);
    const v = new DataView(new ArrayBuffer(3 + s.length * 2));
    v.setUint8(0, 1); v.setUint16(1, 0xFFFE);
    for (let i = 0; i < s.length; i++) v.setUint16(3 + i * 2, s.charCodeAt(i), true);
    return new Uint8Array(v.buffer);
  };
  if (cover) add('APIC', new Uint8Array(await new Blob([new Uint8Array([0, ...new TextEncoder().encode(cover.type), 0, 3, 0]), cover]).arrayBuffer()));
  if (artist) add('TPE1', text(artist));
  if (title) add('TIT2', text(title));
  const size = parts.reduce((n, x) => n + x.length, 0);
  return size ? [new Uint8Array([0x49, 0x44, 0x33, four ? 4 : 3, 0, 0, ...seven(size)]), ...parts] : [];
}

/* SONGS */

fileTools.song = (() => {
  const LONGEST = 20 * 60;                  // seconds: all of it has to fit into the memory of a phone
  const RATE = 44100;
  const LEAST = 0.5;
  const BARS = 90;
  let name = '';
  let blob = null;
  let bytes = null;
  let parts = null;                         // of an MP3
  let sound = null;                         // AudioBuffer
  let top = 1;                              // the loudest place
  let bars = [];
  let st = {};
  let shows = false;                        // the slider for the volume
  let sliding = false;
  let ctx = null;
  let source = null;
  let from = 0;
  let since = 0;
  let frame = 0;
  let coverUrl = '';
  let pressed = 0;
  const history = new ToolHistory(() => st, (x) => { st = x; fill(); again(); });
  const typing = { last: 0, at() { const now = Date.now(); if (now - this.last > 900) history.push(); this.last = now; } };

  const fade = () => Number(toolSetting('song', 'fade'));
  const times = () => 2 ** (st.volume / 4);
  const clips = () => times() * top > 1.02;
  // Above 0.8 it bends instead of breaking
  const soft = (x) => { const y = Math.abs(x); return y <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((y - 0.8) / 0.2)); };

  function shareAt(s) {
    let k = 1;
    const long = Math.min(fade(), (st.b - st.a) / 2);
    if (st.in) k = Math.min(k, (s - st.a) / long);
    if (st.out) k = Math.min(k, (st.b - s) / long);
    return Math.max(0, k);
  }

  const it = {
    length: () => sound.duration, st: () => st, history,
    put(which, s) {
      if (which === 'a') st.a = Math.min(st.b - LEAST, Math.max(0, s)); else st.b = Math.max(st.a + LEAST, Math.min(sound.duration, s));
    },
    // The new start, or the last two seconds: that is what one wants to hear.
    moved(which) { if (source) { stop(); play(which === 'a' ? st.a : Math.max(st.a, st.b - 2)); } else from = which === 'a' ? st.a : Math.max(st.a, st.b - 2); },
  };

  const soundLength = (file) => new Promise((resolve) => {
    const el = new Audio();
    const src = URL.createObjectURL(file);
    const done = (long) => { URL.revokeObjectURL(src); resolve(long); };
    el.onloadedmetadata = () => done(el.duration);
    el.onerror = () => done(0);
    setTimeout(() => done(0), 4000);
    el.src = src;
  });

  /* Playing */

  const place = () => (source ? from + ctx.currentTime - since : from);

  function stop() {
    cancelAnimationFrame(frame);
    if (!source) return;
    from = Math.min(st.b, place());
    source.onended = null;
    try { source.stop(); } catch (err) { /* it was over */ }
    source = null;
  }

  function play(at = from) {
    if (at < st.a - 0.01 || at >= st.b - 0.15) at = st.a;
    from = at;
    ctx.resume();
    source = ctx.createBufferSource();
    source.buffer = sound;
    const gain = ctx.createGain();
    const bend = ctx.createWaveShaper();
    const curve = new Float32Array(4097);
    const bends = clips();
    for (let i = 0; i < curve.length; i++) { const x = (i / 2048 - 1) * 4; curve[i] = bends ? soft(x) : x; }
    bend.curve = curve; // it takes -1 to 1, so all is a quarter of it
    since = ctx.currentTime + 0.02;
    const loud = times() / 4;
    const long = Math.min(fade(), (st.b - st.a) / 2);
    gain.gain.setValueAtTime(loud * shareAt(at), since);
    for (const s of [st.in && st.a + long, st.out && st.b - long, st.b].filter((x) => x && x > at).sort((x, y) => x - y)) gain.gain.linearRampToValueAtTime(loud * shareAt(s), since + s - at);
    source.connect(gain).connect(bend).connect(ctx.destination);
    source.onended = () => { source = null; from = st.a; syncTool(); };
    source.start(since, at, st.b - at);
    frame = requestAnimationFrame(tick);
  }

  function again() { if (source) { stop(); play(); } }

  function tick() {
    if (!$('tl-head') || !source) return;
    cutHead(Math.max(0, place()) / sound.duration);
    $('tl-now').textContent = mediaTime(Math.max(0, place()));
    frame = requestAnimationFrame(tick);
  }

  /* Showing */

  function measure() {
    const all = Array.from({ length: Math.min(2, sound.numberOfChannels) }, (_, c) => sound.getChannelData(c));
    const wide = Math.floor(sound.length / BARS);
    const step = Math.max(1, Math.floor(wide / 1200));
    top = 0.001;
    for (const d of all) for (let i = 0; i < d.length; i++) { const x = d[i] < 0 ? -d[i] : d[i]; if (x > top) top = x; }
    bars = Array.from({ length: BARS }, (_, i) => { let m = 0; for (let k = i * wide; k < (i + 1) * wide; k += step) m = Math.max(m, Math.abs(all[0][k])); return m / top; });
  }

  function paint() {
    const c = $('tl-wave');
    if (!c || !c.clientWidth) return;
    const sharp = devicePixelRatio || 1;
    c.width = c.clientWidth * sharp;
    c.height = c.clientHeight * sharp;
    const g = c.getContext('2d');
    const css = getComputedStyle($('tool'));
    const [main, quiet] = [css.getPropertyValue('--tl-p'), css.getPropertyValue('--tl-n')];
    const wide = c.width / BARS;
    bars.forEach((x, i) => {
      const s = (i + 0.5) / BARS * sound.duration;
      const kept = s >= st.a && s <= st.b;
      const h = Math.max(4 * sharp, Math.min(1, (kept ? shareAt(s) * times() : 1) * x) * c.height * 0.92);
      g.globalAlpha = kept ? 1 : 0.3;
      g.fillStyle = kept ? main : quiet;
      g.beginPath();
      const w = Math.max(2, wide * 0.62);
      if (g.roundRect) g.roundRect(i * wide + (wide - w) / 2, (c.height - h) / 2, w, h, w / 2); else g.rect(i * wide, (c.height - h) / 2, w, h);
      g.fill();
    });
  }

  function fill() {
    if (!$('tl-title')) return;
    $('tl-title').value = st.title;
    $('tl-artist').value = st.artist;
    showCover();
  }

  function showCover() {
    if (coverUrl) URL.revokeObjectURL(coverUrl);
    coverUrl = st.cover ? URL.createObjectURL(st.cover) : '';
    $('tl-cover-img').src = coverUrl || drawnCover([...name].reduce((n, ch) => (n * 31 + ch.codePointAt(0)) >>> 0, 7) % COVER_ARTS.length);
  }

  async function newCover(file) {
    const photo = file && await openPhoto(file).catch(() => null);
    if (!photo || !$('tl-title')) { if (file) toast(t('This photo cannot be opened here'), true); return; }
    // A square from the middle, as all music apps show it
    const c = document.createElement('canvas');
    const side = Math.min(photo.width, photo.height);
    c.width = c.height = Math.min(800, side);
    c.getContext('2d').drawImage(photo, (photo.width - side) / 2, (photo.height - side) / 2, side, side, 0, 0, c.width, c.height);
    const cover = await new Promise((resolve) => c.toBlob(resolve, 'image/jpeg', 0.9));
    if (!cover || !$('tl-title')) return;
    history.push();
    st.cover = cover;
    showCover();
    syncTool();
  }

  /* Saving */

  // The finished sound, a second at a time, left and right in turns
  function* samples() {
    const ways = Math.min(2, sound.numberOfChannels);
    const all = Array.from({ length: ways }, (_, c) => sound.getChannelData(c));
    const [first, last] = [Math.round(st.a * sound.sampleRate), Math.min(sound.length, Math.round(st.b * sound.sampleRate))];
    const loud = times();
    const bends = clips();
    for (let at = first; at < last; at += RATE) {
      const many = Math.min(RATE, last - at);
      const out = new Int16Array(many * ways);
      for (let i = 0; i < many; i++) {
        const k = loud * shareAt((at + i) / sound.sampleRate);
        for (let c = 0; c < ways; c++) { const x = all[c][at + i] * k; out[i * ways + c] = Math.max(-1, Math.min(1, bends ? soft(x) : x)) * 32767; }
      }
      yield [out, (at + many - first) / (last - first)];
    }
  }

  function toMp3() {
    const run = ++pressed;
    return withSoundWorker((ask, worker) => writeMp3(ask, worker, { rate: sound.sampleRate, channels: Math.min(2, sound.numberOfChannels), parts: samples(), alive: () => run === pressed }));
  }

  function toWav() {
    const all = [...samples()].map(([x]) => x);
    const ways = Math.min(2, sound.numberOfChannels);
    const size = all.reduce((n, x) => n + x.byteLength, 0);
    const v = new DataView(new ArrayBuffer(44));
    const word = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0)));
    word(0, 'RIFF'); v.setUint32(4, 36 + size, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, ways, true);
    v.setUint32(24, sound.sampleRate, true); v.setUint32(28, sound.sampleRate * ways * 2, true); v.setUint16(32, ways * 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, size, true);
    return new File([v, ...all], 'song.wav', { type: 'audio/wav', lastModified: Date.now() });
  }

  async function save() {
    stop();
    syncTool();
    try {
      if (toolSetting('song', 'kind') === 'wav') return toWav();
      const words = await songWords(parts ? blob : null, st);
      let song;
      // Louder than there is room for: then it has to be made anew, softly bent.
      if (parts && !clips()) {
        const whole = st.a <= 0.001 && st.b >= sound.duration - 0.001;
        song = mp3Parts.cut(bytes, parts, whole ? -1 : st.a, whole ? Infinity : st.b, (s) => { const k = shareAt(Math.min(st.b, Math.max(st.a, s))); return k < 0.001 ? -Infinity : Math.round(st.volume + 4 * Math.log2(k)); });
      } else song = [await toMp3()];
      return new File([...words, ...song], 'song.mp3', { type: 'audio/mpeg', lastModified: Date.now() });
    } finally { saveWord(t('Save')); }
  }

  return {
    history,
    settings: [
      { key: 'fade', name: 'A fade takes', was: '2', list: [['1', '1 s'], ['2', '2 s'], ['5', '5 s']] },
      { key: 'kind', name: 'Save the song as', was: 'mp3', list: [['mp3', 'MP3'], ['wav', 'WAV']] },
    ],
    tour: [
      ['.tl-cut', 'Drag the two ends to choose what stays.'],
      ['.tl-ends', 'Move an end by a tiny step.'],
      ['.tl-side .tl-bar', 'Start and end softly, or change how loud it is.'],
      ['.tl-card', 'Change the title and artist. Tap the picture for a new cover.'],
      ['[data-act="play"]', 'Hear how it will sound.'],
    ],
    changed: () => { again(); paint(); },
    colors: () => playerColors({ h: 205, c: 0.13, h2: 40 }, 'dark'),

    async open(file, fileName) {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: RATE });
      const data = await file.arrayBuffer();
      parts = null;
      bytes = new Uint8Array(data.slice(0));
      if (/\.mp3$/i.test(fileName) || file.type === 'audio/mpeg') try { parts = mp3Parts.read(bytes); } catch (err) { /* then it is made anew */ }
      if (!parts) bytes = null;
      const length = parts ? parts.list.length * parts.first.samples / parts.first.rate : await soundLength(file);
      if (length > LONGEST && Number.isFinite(length)) throw Object.assign(new Error('long'), { say: 'This song is too long to change here' });
      sound = await ctx.decodeAudioData(data);
      if (sound.duration < LEAST) throw new Error('short');
      const tags = await readTags(file);
      blob = file;
      name = fileName;
      measure();
      st = { a: 0, b: sound.duration, in: false, out: false, volume: 0, title: tags.title || '', artist: tags.artist || '', cover: tags.cover || null };
      from = 0;
      shows = false;
      history.clear();
    },

    html: () => `<div class="tl-view is-media"><div class="tl-card"><button type="button" class="tl-cover" data-act="cover" aria-label="${escapeHtml(t('New cover'))}" title="${escapeHtml(t('New cover'))}"><img id="tl-cover-img" alt=""><span>${tlIcon('pic')}</span></button><div><input type="text" id="tl-title" dir="auto" maxlength="200" placeholder="${escapeHtml(t('Title'))}" aria-label="${escapeHtml(t('Title'))}" autocomplete="off"><input type="text" id="tl-artist" dir="auto" maxlength="200" placeholder="${escapeHtml(t('Artist'))}" aria-label="${escapeHtml(t('Artist'))}" autocomplete="off"></div></div>
      <div class="tl-counts is-big"><b id="tl-now" dir="ltr">${mediaTime(0)}</b><b id="tl-long" dir="ltr"></b></div>${cutHtml('tl-wave')}<input type="file" id="tl-cover-file" accept="image/*" hidden></div>
      <div class="tl-side"><div id="tl-loud"><div class="tl-counts"><b>${escapeHtml(t('Volume'))}</b><b id="tl-loud-text" dir="ltr"></b></div>${tlRange('tl-volume', st.volume, 'Volume', -8, 6)}</div>
      ${tlWords([['in', 'Fade in'], ['out', 'Fade out'], ['loud', 'Volume']])}${tlFoot('Save', tlBtn('play', 'Play'))}</div>`,
    mount() {
      cutMount(it);
      fill();
      paint();
      $('tl-cover-file').addEventListener('change', (e) => newCover(e.target.files[0]));
    },
    resize: paint,

    sync() {
      cutSync(it);
      if (!source) { cutHead(from / sound.duration); $('tl-now').textContent = mediaTime(from); }
      $('tl-long').textContent = `${mediaTime(st.b - st.a)}`;
      $('tl-loud').hidden = !shows;
      $('tl-loud-text').textContent = `${Math.round(times() * 100)} %`;
      if (!sliding) setRange($('tl-volume'), st.volume);
      setPlayButton(!!source);
      paint();
    },
    isOn: (act) => ({ in: st.in, out: st.out, loud: shows || st.volume !== 0 }[act]),

    input(el) {
      if (el.id === 'tl-volume') { if (!sliding) { history.push(); sliding = true; } st.volume = Number(el.value); return; }
      if (el.id !== 'tl-title' && el.id !== 'tl-artist') return;
      typing.at();
      st[el.id === 'tl-title' ? 'title' : 'artist'] = el.value.trim();
    },
    change(el) { if (el.id === 'tl-volume') { sliding = false; again(); } typing.last = 0; },

    click(act) {
      if (act === 'play') { if (source) stop(); else play(); }
      if (act === 'in' || act === 'out') { history.push(); st[act] = !st[act]; again(); }
      if (act === 'loud') shows = !shows;
      if (act === 'cover') $('tl-cover-file').click();
      const m = /^([ab])-(less|more)$/.exec(act);
      if (m) cutStep(it, m[1], m[2] === 'more' ? 1 : -1);
    },
    key(e) { if (e.key !== ' ' || e.target.closest('button')) return false; if (source) stop(); else play(); return true; },
    ownUndo: true,
    undo() { typing.last = 0; history.undo(); },
    save,
    leave() { stop(); pressed++; if (coverUrl) URL.revokeObjectURL(coverUrl); coverUrl = ''; blob = bytes = parts = sound = null; bars = []; history.clear(); },
    state: () => ({ ...st, length: sound.duration, lossless: !!parts && !clips(), playing: !!source, top }),
  };
})();

/* VIDEOS */

fileTools.video = (() => {
  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2, 4];
  const SOUND_MAX = 10 * 60;                // seconds of sound that can get another speed
  const LEAST = 0.5;
  let name = '';
  let index = null;
  let points = [];
  let length = 0;
  let url = '';
  let st = {};
  let shows = false;                        // the speeds
  let run = 0;
  let frame = 0;
  const film = () => $('tl-film');
  const history = new ToolHistory(() => st, (x) => { st = x; film().currentTime = st.a; dress(); });
  const hasSound = () => index.tracks.some((x) => x.kind === 'soun');
  const canSound = () => hasSound() && (st.speed === 1 || (st.speed >= 0.5 && st.speed <= 2 && st.b - st.a <= SOUND_MAX));
  const quiet = () => st.mute || !canSound();

  const it = {
    length: () => length, st: () => st, history,
    // The start goes to the nearest place where a video can be cut, so nothing of what is cut off stays in the file.
    put(which, s) {
      if (which === 'a') {
        const fits = points.filter((x) => x <= st.b - LEAST);
        st.a = fits.reduce((m, x) => (Math.abs(x - s) < Math.abs(m - s) ? x : m), fits[0] || 0);
      } else st.b = Math.max(st.a + LEAST, Math.min(length, s));
      film().pause();
      film().currentTime = which === 'a' ? st.a : Math.max(st.a, st.b - 0.05);
    },
    step(which, way) {
      if (which === 'b') { it.put('b', st.b + way * 0.1); return; }
      const at = points.findIndex((x) => Math.abs(x - st.a) < 0.001);
      it.put('a', points[Math.min(points.length - 1, Math.max(0, at + way))]);
    },
    moved() {},
  };

  function play() {
    const el = film();
    if (!el.paused) { el.pause(); return; }
    if (el.currentTime < st.a - 0.05 || el.currentTime >= st.b - 0.1) el.currentTime = st.a;
    Promise.resolve(el.play()).catch(() => {});
  }

  function tick() {
    const el = film();
    if (!el) return;
    if (!el.paused && el.currentTime >= st.b - 0.03) { if (toolSetting('video', 'again')) el.currentTime = st.a; else { el.pause(); el.currentTime = st.a; } }
    cutHead(Math.min(1, el.currentTime / length));
    $('tl-now').textContent = mediaTime(el.currentTime);
    frame = requestAnimationFrame(tick);
  }

  // How it will look: turned, with or without sound, faster or slower
  function dress() {
    const el = film();
    el.muted = quiet();
    el.playbackRate = st.speed;
    el.preservesPitch = st.voice === 'same';
    const room = $('tl-screen').getBoundingClientRect();
    const side = st.turn % 2 === 1;
    el.style.width = (side ? room.height : room.width) + 'px';
    el.style.height = (side ? room.width : room.height) + 'px';
    el.style.transform = `translate(-50%, -50%) rotate(${st.turn * 90}deg)`;
  }

  async function strip() {
    const me = ++run;
    const el = document.createElement('video');
    const c = $('tl-pics');
    el.muted = el.playsInline = true;
    el.preload = 'auto';
    el.src = url;
    const once = (x) => new Promise((resolve, reject) => { el.addEventListener(x, resolve, { once: true }); el.addEventListener('error', reject, { once: true }); setTimeout(reject, 5000); });
    try {
      await once('loadeddata');
      if (me !== run) return;
      const many = 8;
      const [w, h] = [c.width = c.clientWidth * 2, c.height = c.clientHeight * 2];
      const g = c.getContext('2d');
      for (let i = 0; i < many; i++) {
        const seen = once('seeked');
        el.currentTime = length * (i + 0.5) / many;
        await seen;
        if (me !== run) return;
        const k = Math.max(w / many / el.videoWidth, h / el.videoHeight);
        g.save();
        g.beginPath();
        g.rect(i * w / many, 0, w / many, h);
        g.clip();
        g.drawImage(el, (i + 0.5) * w / many - el.videoWidth * k / 2, (h - el.videoHeight * k) / 2, el.videoWidth * k, el.videoHeight * k);
        g.restore();
      }
    } catch (err) { /* a strip without pictures works as well */ } finally { el.removeAttribute('src'); el.load(); }
  }

  function photo() {
    const el = film();
    const c = document.createElement('canvas');
    const [w, h] = [el.videoWidth, el.videoHeight];
    if (!w) return;
    [c.width, c.height] = st.turn % 2 ? [h, w] : [w, h];
    const g = c.getContext('2d');
    g.translate(c.width / 2, c.height / 2);
    g.rotate(st.turn * Math.PI / 2);
    g.drawImage(el, -w / 2, -h / 2);
    const jpg = toolSetting('video', 'photo') === 'jpg';
    c.toBlob((blob) => { if (blob) saveCopy(blob, `${name.replace(/\.[a-z0-9]+$/i, '')} ${mediaTime(el.currentTime).replace(':', '.')}${jpg ? '.jpg' : '.png'}`); }, jpg ? 'image/jpeg' : 'image/png', 0.93);
  }

  // The kept sound at the new speed, as the parts of an MP3
  function newSound() {
    const me = run;
    const rate = 44100;
    return withSoundWorker(async (ask, worker) => {
      saveWord('0 %');
      const part = trimmed({ ...index, tracks: [index.tracks.find((x) => x.kind === 'soun')] }, st.a, st.b, { alone: true });
      const heard = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await part.arrayBuffer());
      const long = Math.round((st.b - st.a) * rate);
      const old = Array.from({ length: Math.min(2, heard.numberOfChannels) }, (_, c) => { const x = new Float32Array(long); x.set(heard.getChannelData(c).subarray(0, long)); return x; });
      const { all } = await ask({ stretch: { all: old, speed: st.speed, same: st.voice === 'same' } }, old.map((x) => x.buffer));
      const many = Math.round(long / st.speed);
      const parts = (function* samples() {
        for (let at = 0; at < many; at += rate) {
          const out = new Int16Array(Math.min(rate, many - at) * all.length);
          for (let i = 0; i < out.length / all.length; i++) for (let c = 0; c < all.length; c++) out[i * all.length + c] = Math.max(-1, Math.min(1, all[c][at + i] || 0)) * 32767;
          yield [out, Math.min(1, (at + rate) / many)];
        }
      })();
      const song = await writeMp3(ask, worker, { rate, channels: all.length, parts, alive: () => me === run });
      const { list, skip } = mp3Parts.read(song);
      return { frames: list.map((h) => song.subarray(h.at, h.at + h.size)), rate, channels: all.length, skip };
    });
  }

  async function save() {
    film().pause();
    const other = quiet() || st.speed !== 1;
    const some = other ? { ...index, tracks: index.tracks.filter((x) => x.kind === 'vide') } : index;
    let blob;
    try { blob = trimmed(some, st.a, st.b, { turn: st.turn, speed: st.speed, sound: other && !quiet() ? await newSound() : null }); } finally { saveWord(t('Save')); }
    const file = new File([blob], 'video' + (endingOf(name) || '.mp4'), { type: blob.type, lastModified: Date.now() });
    await readIndex(file);
    return film().readyState > 0 && !await opensHere(file) ? null : file;
  }

  return {
    history,
    settings: [
      { key: 'again', name: 'Play again and again', was: true },
      { key: 'photo', name: 'Save a photo as', was: 'jpg', list: [['jpg', 'JPG'], ['png', 'PNG']] },
    ],
    tour: [
      ['.tl-cut', 'Drag the two ends to choose what stays.'],
      ['.tl-ends', 'Move an end by a tiny step.'],
      ['.tl-side [data-act="turn"]', 'Turn a video that lies on its side.'],
      ['.tl-side [data-act="speed"]', 'Make it slower or faster, and choose how voices sound.'],
      ['.tl-side [data-act="photo"]', 'Save the picture you see now as a photo.'],
    ],
    colors: () => playerColors({ h: 240, c: 0.13, h2: 45 }, 'dark'),

    async open(blob, fileName) {
      try { index = await readIndex(blob); } catch (err) { throw Object.assign(err, { say: 'This video cannot be changed here' }); }
      length = videoLength(index);
      if (length <= LEAST) throw Object.assign(new Error('short'), { say: 'This video cannot be changed here' });
      points = startPoints(index).filter((x) => x <= length - LEAST);
      if (!points.length) points = [0];
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(blob);
      name = fileName;
      st = { a: 0, b: length, turn: 0, mute: false, speed: 1, voice: st.voice || 'same' };
      shows = false;
      history.clear();
    },

    html: () => `<div class="tl-view is-media"><div class="tl-screen" id="tl-screen"><video id="tl-film" src="${url}" playsinline preload="auto"></video></div>
      <div class="tl-counts"><b id="tl-now" dir="ltr"></b><b id="tl-long" dir="ltr"></b></div>${cutHtml('tl-pics')}</div>
      <div class="tl-side"><div class="tl-bar is-low" id="tl-speeds" role="group" aria-label="${escapeHtml(t('Speed'))}" dir="ltr">${SPEEDS.map((x) => `<button type="button" data-speed="${x}">${x}\u00d7</button>`).join('')}</div><div class="tl-bar is-low" id="tl-voices" role="group" aria-label="${escapeHtml(t('Sound'))}">${[['same', 'Same voices'], ['other', 'Changed voices']].map(([x, name]) => `<button type="button" data-voice="${x}">${escapeHtml(t(name))}</button>`).join('')}</div>
      ${tlWords([['turn', 'Turn'], ['mute', 'No sound'], ['speed', 'Speed'], ['photo', 'Photo', 'pic']])}${tlFoot('Save', tlBtn('play', 'Play'))}</div>`,
    mount() {
      cutMount(it);
      const el = film();
      for (const x of ['play', 'pause']) el.addEventListener(x, () => setPlayButton(!el.paused));
      el.addEventListener('loadedmetadata', dress);
      dress();
      strip();
      frame = requestAnimationFrame(tick);
    },
    resize: () => { if (film()) dress(); },

    sync() {
      cutSync(it);
      $('tl-long').textContent = `${mediaTime((st.b - st.a) / st.speed)} \u00b7 ${formatSize(trimmedSize(quiet() ? { tracks: [index.video] } : index, st.a, st.b))}`;
      $('tl-speeds').hidden = !shows;
      for (const x of $('tl-speeds').children) x.setAttribute('aria-pressed', Number(x.dataset.speed) === st.speed);
      $('tl-voices').hidden = !shows || st.speed === 1 || quiet();
      for (const x of $('tl-voices').children) x.setAttribute('aria-pressed', x.dataset.voice === st.voice);
      $('tool').querySelector('[data-act="mute"]').disabled = !canSound();
      setPlayButton(!film().paused);
    },
    isOn: (act) => ({ turn: st.turn > 0, mute: quiet(), speed: shows || st.speed !== 1 }[act]),

    click(act, btn) {
      if (btn.dataset.speed) { history.push(); st.speed = Number(btn.dataset.speed); dress(); return; }
      if (btn.dataset.voice) { history.push(); st.voice = btn.dataset.voice; dress(); return; }
      if (act === 'play') play();
      if (act === 'speed') shows = !shows;
      if (act === 'photo') photo();
      if (act === 'turn') { history.push(); st.turn = (st.turn + 1) % 4; dress(); }
      if (act === 'mute') { history.push(); st.mute = !st.mute; dress(); }
      const m = /^([ab])-(less|more)$/.exec(act);
      if (m) cutStep(it, m[1], m[2] === 'more' ? 1 : -1);
    },
    key(e) { if (e.key !== ' ' || e.target.closest('button')) return false; play(); return true; },
    save,
    leave() { run++; cancelAnimationFrame(frame); if (url) URL.revokeObjectURL(url); url = ''; index = null; points = []; history.clear(); },
    state: () => ({ ...st, length, points: points.length }),
  };
})();
