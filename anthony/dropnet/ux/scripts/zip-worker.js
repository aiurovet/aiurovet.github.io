/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* Adds up and squeezes the files of a ZIP away from the page, in Rust (see rust/zip). Started by zip.js. */

'use strict';

const LEVEL = 5;                 // harder than this takes much longer and saves next to nothing
const READ = 4 * 1024 * 1024;    // read from the disk at a time
const TASTE = 128 * 1024;        // tried first, to see if squeezing is worth it
const WORTH = 0.95;              // keep a file as it is unless it gets smaller than this

let rust = null;

const ready = (async () => {
  const res = await fetch('../wasm/zip.wasm' + self.location.search);
  if (!res.ok) throw new Error('no zip.wasm');
  rust = (await WebAssembly.instantiate(await res.arrayBuffer())).instance.exports;
})();

// Gives all bytes of a file to Rust. Returns the squeezed parts, or null at level 0.
async function run(file, level, onStep) {
  const room = rust.room();
  const parts = [];
  let left = file.size;
  const pull = (last) => {
    for (;;) {
      const n = rust.pull(last);
      if (n < 0) throw new Error('squeezing failed');
      if (!n) return;
      parts.push(new Uint8Array(rust.memory.buffer, rust.output(), n).slice());
    }
  };
  rust.start(level);
  for (let pos = 0; pos < file.size; pos += READ) {
    const bytes = new Uint8Array(await file.slice(pos, pos + READ).arrayBuffer());
    if (bytes.length !== Math.min(READ, file.size - pos)) throw new Error('the file changed');
    for (let at = 0; at < bytes.length; at += room) {
      const piece = bytes.subarray(at, at + room);
      new Uint8Array(rust.memory.buffer, rust.input(), room).set(piece);
      rust.put(piece.length);
      left -= piece.length;
      if (level) pull(!left);
    }
    // Finished parts go into a blob, which the browser may keep on the disk
    if (level && parts.length > 64) parts.splice(0, parts.length, new Blob(parts));
    if (onStep) onStep(bytes.length);
  }
  return level ? new Blob(parts) : null;
}

// Photos, videos and songs are squeezed already. Trying a little of a file is quicker than all of it.
async function worthIt(file) {
  if (file.size < 64) return false;
  const middle = Math.floor(file.size / 2);
  const tastes = file.size > 4 * TASTE ? [file.slice(0, TASTE), file.slice(middle, middle + TASTE)] : [file.slice(0, TASTE)];
  for (const taste of tastes) {
    if ((await run(taste, 1)).size < taste.size * WORTH) return true;
  }
  return false;
}

self.onmessage = async ({ data: { id, file } }) => {
  try { await ready; } catch (err) { self.postMessage({ id, unable: true }); return; }
  try {
    const squeezed = await run(file, (await worthIt(file)) ? LEVEL : 0, (step) => self.postMessage({ id, step }));
    const smaller = squeezed && squeezed.size < file.size * WORTH ? squeezed : null;
    self.postMessage({ id, sum: rust.sum() >>> 0, squeezed: smaller });
  } catch (err) { self.postMessage({ id, failed: true }); }
};
