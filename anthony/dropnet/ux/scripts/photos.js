/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Making photos smaller before sending, and the Paste button.

'use strict';

/* SMALLER PHOTOS */

const PHOTO_MIN = 400 * 1024;               // smaller files are left alone

function canShrink(file) {
  return /^image\/(jpeg|png|webp|heic|heif|avif|bmp)$/.test(typeOf(file)) && file.size >= PHOTO_MIN && file.size <= THUMB_SOURCE_MAX;
}

// A new JPEG, or null when the photo should be sent as it is. The original is only read.
async function smallerPhoto(file) {
  const source = await openPhoto(file);
  if (!source) return null;
  try {
    const w = source.width;
    const h = source.height;
    const [side, quality] = PHOTO_SIZES[state.settings.photoSize];
    const k = Math.min(1, side / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * k));
    canvas.height = Math.max(1, Math.round(h * k));
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    if (!/jpeg$/.test(typeOf(file)) && seeThrough(canvas)) return null; // a JPEG would lose that
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    canvas.width = canvas.height = 0;
    if (!blob || blob.type !== 'image/jpeg' || blob.size > file.size * 0.9) return null;
    return new File([blob], file.name.replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified });
  } finally {
    if (source.close) source.close();
  }
}

async function openPhoto(file, name) {
  if (isOdd(file, name)) return oddPhoto(file, 0, isTiff(file, name)).catch(() => null);
  const other = isHeic(file);
  if (other && heic.needed) return heicBitmap(file).catch(() => null);
  try { return await createImageBitmap(file); } catch (err) { /* Safari opens HEIC photos only as below */ }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch (err) {
    return other ? heicBitmap(file).catch(() => null) : null;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}

function seeThrough(canvas) {
  const probe = document.createElement('canvas');
  probe.width = probe.height = 64;
  const ctx = probe.getContext('2d');
  ctx.drawImage(canvas, 0, 0, 64, 64);
  const { data } = ctx.getImageData(0, 0, 64, 64);
  for (let i = 3; i < data.length; i += 4) if (data[i] < 250) return true;
  return false;
}

function showShrinkSwitches() {
  $('drop-shrink').checked = state.settings.shrinkPhotos;
  $('shrink-note').hidden = !state.settings.shrinkPhotos || $('shrink-row').hidden;
}

/* PASTE BUTTON */

function canPasteButton() {
  return !!(navigator.clipboard && navigator.clipboard.read);
}

// Browsers call every pasted screenshot "image.png".
function pastedImageName(type) {
  const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '-');
  return `Pasted image ${stamp}.${type.split('/')[1].replace('jpeg', 'jpg')}`;
}

async function pasteFromButton() {
  const files = [];
  let text = '';
  try {
    for (const item of await navigator.clipboard.read()) {
      const image = item.types.find((x) => /^image\/(png|jpeg|webp|gif)$/.test(x));
      if (image) files.push(new File([await item.getType(image)], pastedImageName(image), { type: image }));
      else if (item.types.includes('text/plain')) text = text || (await (await item.getType('text/plain')).text()).trim();
    }
  } catch (err) {
    toast(t(err && err.name === 'NotAllowedError' ? 'Allow DropNet to use the clipboard, then try again' : 'Nothing to paste. Copy a picture or text first'), true);
    return;
  }
  if (files.length) Main.onFilesChosen(files);
  else if (text && !isGuest()) addText(text);
  else toast(t(text ? 'Only pictures can be pasted here. Send text in the chat' : 'Nothing to paste. Copy a picture or text first'), true);
}
