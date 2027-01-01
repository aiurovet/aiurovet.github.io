/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* Opens iPhone photos (HEIC) next to the page, so that the page stays quick. The work is done by ux/wasm/heic.wasm (see rust/heic). Started by details.js. */

'use strict';

const MEMORY = 200 * 1024 * 1024; // start afresh when a large photo took more than this

let rust = null;

const code = (async () => {
  const res = await fetch('../wasm/heic.wasm' + self.location.search);
  if (!res.ok) throw new Error('no heic.wasm');
  return WebAssembly.compile(await res.arrayBuffer());
})();
code.catch(() => {});

const out = (length) => new Uint8Array(rust.memory.buffer, rust.output(), length);

async function work({ job, file, side }) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!rust) rust = (await WebAssembly.instantiate(await code)).exports;
  const at = rust.start(bytes.length);
  new Uint8Array(rust.memory.buffer, at, bytes.length).set(bytes);
  if (job === 'clean') {
    const length = rust.clean();
    if (!length) throw new Error('not cleaned');
    return { bytes: out(length).slice() };
  }
  const answer = {};
  if (job === 'photo') {
    if (!rust.photo(side)) throw new Error('not opened');
    const [w, h] = [rust.width(), rust.height()];
    answer.bitmap = await createImageBitmap(new ImageData(new Uint8ClampedArray(rust.memory.buffer, rust.output(), w * h * 4), w, h));
  }
  answer.exif = out(rust.details()).slice();
  return answer;
}

// One after another: they share one memory.
let last = Promise.resolve();
self.onmessage = ({ data }) => {
  last = last.then(async () => {
    try {
      const answer = await work(data);
      self.postMessage({ id: data.id, ...answer }, answer.bitmap ? [answer.bitmap] : []);
    } catch (err) {
      rust = null; // it cannot go on after a mistake
      self.postMessage({ id: data.id, error: String((err && err.message) || err) });
    }
    if (rust && rust.memory.buffer.byteLength > MEMORY) rust = null;
  });
};
