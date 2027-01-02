/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Camera photos (RAW), TIFF pictures and Photoshop files, which no browser can show. They are opened by develop-worker.js.

'use strict';

/* WHICH FILES THESE ARE. Phones have many names for them or none, so the ending counts. */

const RAW_ENDS = /\.(cr2|cr3|crw|nef|nrw|arw|sr2|srf|dng|orf|raf|rw2|rwl|pef|srw|x3f|mrw|3fr|fff|iiq|mos|mef|erf|kdc|dcr|gpr)$/i;
const PSD_ENDS = /\.(psd|psb)$/i;
const TIFF_ENDS = /\.tiff?$/i;
const RAW_TYPE = 'image/x-raw';
const PSD_TYPE = 'image/vnd.adobe.photoshop';
const TIFF_TYPE = 'image/tiff';
const ODD_TYPES = [RAW_TYPE, PSD_TYPE, TIFF_TYPE];
const ODD_MAX = 400 * 1024 * 1024;

const isRaw = (file, name) => typeOf(file, name) === RAW_TYPE;
const isTiff = (file, name) => typeOf(file, name) === TIFF_TYPE;
const isOdd = (file, name) => ODD_TYPES.includes(typeOf(file, name));
const hasJpg = (file, name) => isHeic(file, name) || isOdd(file, name); // can become a JPG that everyone can open
const photoMax = (file, name) => (isOdd(file, name) ? ODD_MAX : THUMB_SOURCE_MAX);

/* A HELPER AT THE SIDE */

// `rest`: after this time without work it goes, and its memory with it
function photoHelper(rest = 0) {
  const own = { worker: null, asked: new Map(), id: 0, timer: 0 };
  own.stop = () => {
    clearTimeout(own.timer);
    if (own.worker) own.worker.terminate();
    own.worker = null;
    for (const one of own.asked.values()) one.no(new Error('stopped'));
    own.asked.clear();
  };
  own.ask = (job, data) => {
    clearTimeout(own.timer);
    if (!own.worker) {
      own.worker = new Worker(`ux/scripts/develop-worker.js?v=${VERSION}`);
      own.worker.onmessage = ({ data: answer }) => {
        const one = own.asked.get(answer.id);
        own.asked.delete(answer.id);
        if (!own.asked.size && rest) own.timer = setTimeout(own.stop, rest);
        if (!one) return;
        if (answer.error) one.no(new Error(answer.error)); else one.yes(answer);
      };
      own.worker.onerror = own.stop;
    }
    return new Promise((yes, no) => {
      own.asked.set(++own.id, { yes, no });
      own.worker.postMessage({ id: own.id, job, ...data });
    });
  };
  return own;
}

const developer = photoHelper(10000);
developer.last = null;

/* ONE PHOTO */

// A canvas, turned the way it should stand
function upright(bitmap, way = 1) {
  const canvas = document.createElement('canvas');
  const side = way > 4;
  canvas.width = side ? bitmap.height : bitmap.width;
  canvas.height = side ? bitmap.width : bitmap.height;
  const ctx = canvas.getContext('2d');
  const [w, h] = [canvas.width, canvas.height];
  ctx.setTransform(...({ 2: [-1, 0, 0, 1, w, 0], 3: [-1, 0, 0, -1, w, h], 4: [1, 0, 0, -1, 0, h], 5: [0, 1, 1, 0, 0, 0], 6: [0, 1, -1, 0, w, 0], 7: [0, -1, -1, 0, w, h], 8: [0, -1, 1, 0, 0, h] }[way] || [1, 0, 0, 1, 0, 0]));
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  return canvas;
}

// What a browser can show: an image bitmap or a canvas. A TIFF can have many pages.
async function oddPhoto(file, side = 0, tiff = isTiff(file), page = 0) {
  const { bitmap, way, jpg } = await developer.ask('photo', { file, side, tiff, page });
  if (jpg) return createImageBitmap(jpg, { imageOrientation: 'from-image' });
  return way > 1 ? upright(bitmap, way) : bitmap;
}

// The photo as a file for everyone: a JPG, or a PNG when one can see through and `clear` is wanted. The latest one is kept.
async function oddJpg(file, clear = false, tiff = isTiff(file)) {
  const was = developer.last;
  if (was && was.file === file && was.clear === clear) return was.made;
  const answer = await developer.ask('photo', { file, side: 0, tiff });
  let blob = answer.jpg;
  if (!blob) {
    let canvas = upright(answer.bitmap, answer.way);
    const png = clear && seeThrough(canvas);
    if (!png && seeThrough(canvas)) { // a JPG has no holes, so they get white
      const white = document.createElement('canvas');
      white.width = canvas.width;
      white.height = canvas.height;
      const ctx = white.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, white.width, white.height);
      ctx.drawImage(canvas, 0, 0);
      canvas = white;
    }
    blob = await new Promise((resolve) => canvas.toBlob(resolve, png ? 'image/png' : 'image/jpeg', 0.94));
    canvas.width = canvas.height = 0;
    if (!blob) throw new Error('no photo');
    if (answer.exif && !png) blob = new Blob(jpgWith(blob, answer.exif), { type: 'image/jpeg' });
  }
  const made = new File([blob], (file.name || 'photo').replace(/\.[^.]*$/, '') + (blob.type === 'image/png' ? '.png' : '.jpg'), { type: blob.type, lastModified: file.lastModified });
  developer.last = { file, clear, made, many: answer.many || 1 };
  return made;
}

// A JPG of any photo that needs help, with its details unless they are not wanted
const photoJpg = (file, name) => (isOdd(file, name) ? oddJpg(file, false, isTiff(file, name)) : heicJpg(file));
