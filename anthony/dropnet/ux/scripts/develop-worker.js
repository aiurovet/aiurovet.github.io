/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* Opens camera photos (RAW), TIFF pictures and Photoshop files next to the page, so that the page stays quick. Started by develop.js. */

'use strict';

importScripts('photo-tags.js' + self.location.search, 'raw-read.js' + self.location.search, 'psd-effects.js' + self.location.search, 'psd-read.js' + self.location.search, 'tiff-read.js' + self.location.search);

const bytesOf = async (file) => new Uint8Array(await file.arrayBuffer());
const bitmapOf = (one) => createImageBitmap(new ImageData(one.data, one.w, one.h));
const stepFor = (doc, side) => (side ? Math.max(1, Math.ceil(Math.max(doc.w, doc.h) / side)) : 1);
const TOO_LARGE = 2e8;                      // points; no phone and hardly a computer has room for more

/* PHOTOSHOP FILES. The one that is open in the tool stays here. */

let held = null;                            // { doc, step, parts: Map of pixels, saved, colors, first }

async function wholePsd(doc, step) {
  if (doc.w * doc.h > TOO_LARGE) throw new Error('too large');
  let one = await psdFile.merged(doc);
  if (one) return psdFile.smaller(one, step);
  one = psdFile.empty(doc, step);
  await psdFile.together(doc, doc.tree, one, step, (x) => psdFile.pixels(doc, x, step), (x) => x);
  return one;
}

const jobs = {
  // A whole photo: { jpg } with its details, { bitmap, way, exif } that still has to become one, or only { bitmap }
  async photo({ file, side, tiff, page = 0 }) {
    const b = await bytesOf(file);
    if (tiff) {
      let pages = null;
      try { pages = tiffFile.open(b); } catch (err) { /* perhaps another kind with this name */ }
      if (pages) { const one = await tiffFile.read(pages[page]); return { bitmap: await bitmapOf(side ? psdFile.smaller({ x: 0, y: 0, ...one }, stepFor(one, side * 2)) : one), many: pages.length }; }
    }
    if (b[0] === 0x38 && b[1] === 0x42) {
      const doc = psdFile.open(b);
      const one = await wholePsd(doc, stepFor(doc, side && side * 2));
      const colors = psdFile.webColors(doc);
      if (colors) colors(one.data);
      return { bitmap: await bitmapOf(one) };
    }
    const { jpeg, whole, made, way, exif } = rawFile.open(b, side);
    if (made) return { bitmap: await bitmapOf(made), way, exif };
    return { jpg: new Blob(whole ? [jpeg] : rawFile.withList(jpeg, exif), { type: 'image/jpeg' }) };
  },

  async pages({ file }) { return { many: tiffFile.open(await bytesOf(file)).length }; },

  async details({ file }) { return { exif: rawFile.open(await bytesOf(file), 1).exif }; },

  async open({ file, side }) {
    const doc = psdFile.open(await bytesOf(file));
    if (doc.w * doc.h > TOO_LARGE) throw new Error('too large');
    held = { doc, step: stepFor(doc, side), parts: new Map(), saved: null, colors: psdFile.webColors(doc) };
    held.saved = await psdFile.merged(doc).then((x) => x && psdFile.smaller(x, held.step));
    const list = [];
    const walk = (all, deep, up) => { for (const x of [...all].reverse()) { list.push({ i: x.i, name: x.name, kind: x.kind, lack: psdFile.lacks(doc, x), deep, up, hidden: x.hidden, opacity: x.opacity, clip: x.clip, size: x.w * x.h }); if (x.children) walk(x.children, deep + 1, x.i); } };
    walk(doc.tree, 0, -1);
    return { w: doc.w, h: doc.h, kind: psdFile.kinds[doc.mode], depth: doc.depth, list, saved: !!held.saved, canWrite: psdFile.canWrite(doc) };
  },

  // The picture with these layers off. `same`: nothing was changed, so it is the one that Photoshop made.
  async show({ off, thick, same, step = held.step }) {
    const one = await drawn(off, thick, same, step);
    const copy = { ...one, data: one.data.slice() };
    if (held.colors) held.colors(copy.data);
    return { bitmap: await bitmapOf(copy) };
  },

  async layer({ i, side }) {
    const { doc } = held;
    const x = doc.layers[i];
    const step = side || x.kind === 'group' ? held.step : 1;
    let own;
    if (x.kind === 'group' || x.effects) { // as it looks by itself
      own = psdFile.empty(doc, step);
      await psdFile.together(doc, [{ ...x, clip: false, blend: 'norm' }], own, step, (y) => pixelsOf(y, step), (y) => (y.i === x.i ? { hidden: false, opacity: 255 } : y));
      own = trimmed(own);
    } else own = await pixelsOf(x, step);
    if (!own) return { none: true };
    let one = { ...own, data: own.data.slice() };
    if (side) one = psdFile.smaller({ ...trimmed(one) }, Math.max(1, Math.floor(Math.max(one.w, one.h) / side)));
    if (!one.w || !one.h) return { none: true };
    if (held.colors) held.colors(one.data);
    return { bitmap: await bitmapOf(one) };
  },

  async write({ off, thick, same }) {
    const say = sayer(off, thick);
    return { blob: await psdFile.write(held.doc, say, await drawn(off, thick, same, 1)) };
  },
};

const sayer = (off, thick) => { const gone = new Set(off); return (x) => ({ hidden: gone.has(x.i), opacity: thick[x.i] === undefined ? x.opacity : thick[x.i] }); };

async function pixelsOf(x, step) {
  if (step !== held.step) return psdFile.pixels(held.doc, x, step);
  if (!held.parts.has(x.i)) held.parts.set(x.i, await psdFile.pixels(held.doc, x, step));
  return held.parts.get(x.i);
}

async function drawn(off, thick, same, step) {
  const { doc } = held;
  if (same && held.saved) return step === held.step ? held.saved : psdFile.smaller(await psdFile.merged(doc), step);
  const one = psdFile.empty(doc, step);
  await psdFile.together(doc, doc.tree, one, step, (x) => pixelsOf(x, step), sayer(off, thick));
  return one;
}

// Without the empty sides, or a small layer could not be seen in its little picture
function trimmed(one) {
  let [x0, y0, x1, y1] = [one.w, one.h, -1, -1];
  for (let y = 0, i = 3; y < one.h; y++) for (let x = 0; x < one.w; x++, i += 4) if (one.data[i] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
  if (x1 < 0) return { x: 0, y: 0, w: 0, h: 0, data: new Uint8ClampedArray(0) };
  const [w, h] = [x1 - x0 + 1, y1 - y0 + 1];
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) data.set(one.data.subarray(((y + y0) * one.w + x0) * 4, ((y + y0) * one.w + x0 + w) * 4), y * w * 4);
  return { x: 0, y: 0, w, h, data };
}

// One after another, in the order they were asked for
let last = Promise.resolve();
self.onmessage = ({ data }) => {
  last = last.then(async () => {
    try {
      const answer = await jobs[data.job](data);
      self.postMessage({ id: data.id, ...answer }, answer.bitmap ? [answer.bitmap] : []);
    } catch (err) { self.postMessage({ id: data.id, error: String((err && err.message) || err) }); }
  });
};
