/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Making a ZIP. Rust in background workers does the work (zip-worker.js), and where a browser
// can't do that, the files are packed here without squeezing them.

'use strict';

const ZIP_WORKERS = 4;

let crcTable = null;

function crc32(crc, bytes) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = crc;
  for (let i = 0; i < bytes.length; i++) c = crcTable[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
  return c;
}

async function sumHere(file, onStep) {
  let crc = 0xFFFFFFFF;
  for (let pos = 0; pos < file.size; pos += DISK_BATCH) {
    const bytes = new Uint8Array(await file.slice(pos, pos + DISK_BATCH).arrayBuffer());
    crc = crc32(crc, bytes);
    onStep(bytes.length);
  }
  return { sum: (crc ^ 0xFFFFFFFF) >>> 0, squeezed: null };
}

// Gives [{ sum, squeezed }] in the order of the files, or null where Rust can't run.
function squeezeAll(files, onStep) {
  if (!('Worker' in window) || !('WebAssembly' in window) || !files.length) return Promise.resolve(null);
  const workers = [];
  return new Promise((resolve, reject) => {
    const results = new Array(files.length);
    const count = Math.min(ZIP_WORKERS, files.length, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
    let next = 0;
    let left = files.length;
    const give = (worker) => {
      if (next < files.length) { worker.postMessage({ id: next, file: files[next] }); next++; }
    };
    for (let i = 0; i < count; i++) {
      const worker = new Worker('ux/scripts/zip-worker.js?v=' + VERSION);
      workers.push(worker);
      worker.onerror = () => resolve(null);
      worker.onmessageerror = () => resolve(null);
      worker.onmessage = ({ data }) => {
        if (data.step) { onStep(data.step); return; }
        if (data.unable) { resolve(null); return; }
        if (data.failed) { reject(new Error('could not read a file')); return; }
        results[data.id] = data;
        if (!--left) resolve(results);
        else give(worker);
      };
      give(worker);
    }
  }).finally(() => { for (const worker of workers) worker.terminate(); });
}

// Says how far it is, once it takes longer than a moment.
function zipProgress(total, words) {
  const from = Date.now();
  let done = 0;
  let said = from;
  return {
    reset() { done = 0; },
    step(n) {
      done += n;
      if (!total || Date.now() - said < 1000) return;
      said = Date.now();
      toast(`${words} ${Math.min(99, Math.floor(done / total * 100))}%`);
    },
  };
}

// items: [{ path, file }]. Files that don't get smaller are referenced, not copied, so they stay on the disk.
async function makeZip(items, words) {
  const files = items.map((it) => it.file);
  const progress = zipProgress(files.reduce((sum, f) => sum + f.size, 0), words);
  let results = await squeezeAll(files, progress.step);
  if (!results) {
    progress.reset();
    results = [];
    for (const file of files) results.push(await sumHere(file, progress.step));
  }
  return joinZip(items.map(({ path, file }, i) => ({ path, ...zipPiece(file, results[i]) })));
}

// How a new file lies in a ZIP
function zipPiece(file, { sum, squeezed }) {
  const d = new Date(file.lastModified || Date.now());
  const year = Math.min(Math.max(d.getFullYear(), 1980), 2107);
  return {
    body: squeezed || file, sum, size: file.size, how: squeezed ? 8 : 0,
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

// pieces: [{ path, body, sum, size, how, time, date, locked }]
function joinZip(items, type = 'application/zip') {
  const parts = [];
  const central = [];
  let offset = 0;
  items.forEach(({ path, body, sum, size, how, time, date, locked }) => {
    const nameBytes = new TextEncoder().encode(path);
    const header = (isCentral) => {
      const v = new DataView(new ArrayBuffer(isCentral ? 46 : 30));
      let p = 0;
      const u16 = (x) => { v.setUint16(p, x, true); p += 2; };
      const u32 = (x) => { v.setUint32(p, x, true); p += 4; };
      u32(isCentral ? 0x02014b50 : 0x04034b50);
      if (isCentral) u16(20);
      u16(20); u16(locked ? 0x0801 : 0x0800); u16(how); u16(time); u16(date);
      u32(sum); u32(body.size); u32(size);
      u16(nameBytes.length); u16(0);
      if (isCentral) { u16(0); u16(0); u16(0); u32(0); u32(offset); }
      return v.buffer;
    };
    central.push(header(true), nameBytes);
    parts.push(header(false), nameBytes, body);
    offset += 30 + nameBytes.length + body.size;
  });
  const dir = new Blob(central);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, items.length, true);
  end.setUint16(10, items.length, true);
  end.setUint32(12, dir.size, true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, dir, end.buffer], { type });
}

// How many percent smaller the ZIP is than its files. 0 when it is hardly worth a word.
function zipSaved(items, zip) {
  const total = items.reduce((sum, it) => sum + it.file.size, 0);
  const n = total ? Math.floor((1 - zip.size / total) * 100) : 0;
  return n >= 5 ? n : 0;
}
