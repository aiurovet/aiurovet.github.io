/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changes the speed of a sound and writes an MP3, next to the page, so that the page stays quick. The work is done by ux/wasm/mp3.wasm (see rust/mp3).

'use strict';

let mp3 = null;

async function load() {
  const res = await fetch('../../wasm/mp3.wasm' + self.location.search);
  if (!res.ok) throw new Error('no mp3.wasm');
  ({ instance: { exports: mp3 } } = await WebAssembly.instantiate(await res.arrayBuffer(), {}));
}

// The same voices, only quicker or slower: short pieces are laid over each other, each one where it fits best (WSOLA).
function sameVoice(all, speed) {
  const [size, half, reach] = [2048, 1024, 640];
  const long = all[0].length;
  const mix = all.length === 1 ? all[0] : all[0].map((x, i) => x + all[1][i]);
  const out = all.map(() => new Float32Array(Math.ceil(long / speed) + size));
  const fade = Float32Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / size));
  let last = 0;                             // where the piece before came from
  for (let to = 0; to < out[0].length - size; to += half) {
    let from = Math.round(to * speed);
    if (to) {
      const want = last + half;             // this would go on without a gap
      const likeness = (at, step) => {
        let [same, loud] = [0, 1e-9];
        for (let i = 0; i < size; i += step) { const x = mix[at + i] || 0; same += x * (mix[want + i] || 0); loud += x * x; }
        return same / Math.sqrt(loud);
      };
      const best = (a, b, by, step) => { let [top, at] = [-Infinity, a]; for (let k = Math.max(0, a); k <= b; k += by) { const x = likeness(k, step); if (x > top) { top = x; at = k; } } return at; };
      const about = best(from - reach, from + reach, 6, 9);
      from = best(about - 6, about + 6, 1, 3);
    }
    last = from;
    all.forEach((x, c) => { for (let i = 0; i < size; i++) out[c][to + i] += (x[from + i] || 0) * (to || i > half ? fade[i] : 1); });
  }
  return out;
}

// As when a tape runs quicker or slower: higher or deeper voices. What gets too high to be heard is taken out first.
function otherVoice(all, speed) {
  const top = Math.min(1, 1 / speed) * 0.95;
  const reach = Math.ceil(12 / top);
  return all.map((x) => {
    const out = new Float32Array(Math.floor(x.length / speed));
    for (let i = 0; i < out.length; i++) {
      const at = i * speed;
      const mid = Math.floor(at);
      let sum = 0;
      for (let k = mid - reach + 1; k <= mid + reach; k++) {
        const d = at - k;
        const w = 0.5 + 0.5 * Math.cos(Math.PI * d / reach);
        const s = d ? Math.sin(Math.PI * d * top) / (Math.PI * d) : top;
        sum += (x[k] || 0) * s * w;
      }
      out[i] = sum;
    }
    return out;
  });
}

// { stretch: { all, speed, same } }, and { start: { rate, channels, kbps } }, then { samples } again and again, then { end: true }
let work = Promise.resolve();
self.onmessage = ({ data }) => {
  work = work.then(async () => {
    if (data.stretch) {
      const all = (data.stretch.same ? sameVoice : otherVoice)(data.stretch.all, data.stretch.speed);
      self.postMessage({ all }, all.map((x) => x.buffer));
    } else if (data.start) {
      await load();
      if (!mp3.start(data.start.rate, data.start.channels, data.start.kbps)) throw new Error('cannot be an MP3');
    } else if (data.samples) {
      const room = mp3.room();
      for (let at = 0; at < data.samples.length; at += room) {
        const part = data.samples.subarray(at, at + room);
        new Int16Array(mp3.memory.buffer, mp3.input(), part.length).set(part);
        if (!mp3.put(part.length)) throw new Error('stopped');
      }
      self.postMessage({ more: true });
    } else if (data.end) {
      const size = mp3.finish();
      if (!size) throw new Error('nothing came out');
      const song = new Uint8Array(mp3.memory.buffer, mp3.output(), size).slice();
      self.postMessage({ song }, [song.buffer]);
    }
  }).catch((err) => self.postMessage({ error: String(err) }));
};
