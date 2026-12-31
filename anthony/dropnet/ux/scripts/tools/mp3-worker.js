/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Writes an MP3 next to the page, so that the page stays quick. The work is done by ux/wasm/mp3.wasm (see rust/mp3).

'use strict';

let mp3 = null;

async function load() {
  const res = await fetch('../../wasm/mp3.wasm' + self.location.search);
  if (!res.ok) throw new Error('no mp3.wasm');
  ({ instance: { exports: mp3 } } = await WebAssembly.instantiate(await res.arrayBuffer(), {}));
}

// { start: { rate, channels, kbps } }, then { samples } again and again, then { end: true }
let work = Promise.resolve();
self.onmessage = ({ data }) => {
  work = work.then(async () => {
    if (data.start) {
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
