/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// iPhone photos (HEIC) in browsers that cannot open them, and the hidden details in a photo: when, where and with what it was taken.

'use strict';

/* IPHONE PHOTOS */

const HEIC_SIDE = 9000;                     // points; larger ones are opened smaller
const HEIC_REST_MS = 10000;                 // then the worker goes, and its memory with it
const heic = { worker: null, asked: new Map(), id: 0, timer: 0, last: null, needed: false };

const isHeic = (file, name) => /^image\/hei[cf]/.test(typeOf(file, name));

function askHeic(job, file, side = 0) {
  clearTimeout(heic.timer);
  if (!heic.worker) {
    heic.worker = new Worker(`ux/scripts/heic-worker.js?v=${VERSION}`);
    heic.worker.onmessage = ({ data }) => {
      const one = heic.asked.get(data.id);
      heic.asked.delete(data.id);
      if (!heic.asked.size) heic.timer = setTimeout(stopHeic, HEIC_REST_MS);
      if (data.error) one.no(new Error(data.error)); else one.yes(data);
    };
    heic.worker.onerror = stopHeic;
  }
  return new Promise((yes, no) => {
    heic.asked.set(++heic.id, { yes, no });
    heic.worker.postMessage({ id: heic.id, job, file, side });
  });
}

function stopHeic() {
  if (heic.worker) heic.worker.terminate();
  heic.worker = null;
  for (const one of heic.asked.values()) one.no(new Error('stopped'));
  heic.asked.clear();
}

// For browsers that cannot open it themselves. `side`: a small one is enough, which is quicker.
async function heicBitmap(file, side = HEIC_SIDE) {
  const { bitmap } = await askHeic('photo', file, side);
  heic.needed = true; // this browser need not try the next one
  return bitmap;
}

// The photo as a JPG, with its details unless they are not wanted. The latest one is kept for the next button.
async function heicJpg(file, keep = true) {
  if (!heic.last || heic.last.file !== file || heic.last.keep !== keep) {
    const { bitmap, exif } = await askHeic('photo', file, HEIC_SIDE);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    canvas.width = canvas.height = 0;
    if (!blob || blob.type !== 'image/jpeg') throw new Error('no JPG');
    heic.last = { file, keep, made: new File(keep ? jpgWith(blob, exif) : [blob], (file.name || 'photo').replace(/\.[^.]*$/, '') + '.jpg', { type: 'image/jpeg', lastModified: file.lastModified }) };
  }
  return heic.last.made;
}

// The details go right after the first two bytes. The photo stands upright already, so nothing may turn it again.
function jpgWith(blob, exif) {
  if (exif.length < 14 || exif.length > 65000) return [blob];
  const tiff = exif.slice();
  const way = tagsIn(tiff)[0x0112];
  if (way) new DataView(tiff.buffer).setUint16(way.at, 1, way.little);
  const size = tiff.length + 8;
  return [new Uint8Array([0xff, 0xd8, 0xff, 0xe1, size >> 8, size & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]), tiff, blob.slice(2)];
}

/* READING THE DETAILS */

// Every number, text and place in them, by its number. `at` is where its value is.
function tagsIn(bytes) {
  const tags = {};
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (v.byteLength < 14) return tags;
  const little = v.getUint16(0) === 0x4949;
  const sizes = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];
  const read = (dir, base) => {
    if (!dir || dir + 2 > v.byteLength) return;
    const many = Math.min(v.getUint16(dir, little), 500);
    for (let i = 0; i < many && dir + 14 + i * 12 <= v.byteLength; i++) {
      const p = dir + 2 + i * 12;
      const kind = v.getUint16(p + 2, little);
      const count = v.getUint32(p + 4, little);
      const length = (sizes[kind] || 0) * count;
      const at = length > 4 ? v.getUint32(p + 8, little) : p + 8;
      if (!length || at + length > v.byteLength) continue;
      const one = (k) => {
        const q = at + k * sizes[kind];
        if (kind === 3) return v.getUint16(q, little);
        if (kind === 4 || kind === 9) return v.getUint32(q, little);
        if (kind === 5) return v.getUint32(q, little) / v.getUint32(q + 4, little);
        if (kind === 10) return v.getInt32(q, little) / v.getInt32(q + 4, little);
        if (kind === 11) return v.getFloat32(q, little);
        if (kind === 12) return v.getFloat64(q, little);
        return v.getUint8(q);
      };
      tags[base + v.getUint16(p, little)] = {
        at, little,
        value: kind === 2 ? new TextDecoder().decode(bytes.subarray(at, at + Math.min(count, 300))).split('\0')[0].trim() : Array.from({ length: Math.min(count, 4) }, (_, k) => one(k)),
      };
    }
  };
  read(v.getUint32(4, little), 0);
  const number = (id) => (tags[id] && Array.isArray(tags[id].value) ? tags[id].value[0] : 0);
  const [more, place] = [number(0x8769), number(0x8825)];
  read(more, 0);
  read(place, 0x10000); // the numbers of a place are 1, 2, 3 and so on
  return tags;
}

const startsWith = (b, text, at = 0) => [...text].every((c, i) => b[at + i] === c.charCodeAt(0));

// Where the parts of a JPEG, PNG or WebP are: [kind, start, end]. Everything after the picture is left out.
function photoParts(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const parts = [];
  if (b[0] === 0xff && b[1] === 0xd8) {
    let at = 2;
    while (at + 4 <= b.length) {
      if (b[at] !== 0xff) return null;
      const mark = b[at + 1];
      if (mark === 0xff) { at++; continue; }
      if (mark === 0xd9) { parts.push(['end', at, at + 2]); return parts; }
      let end = at + 2 + v.getUint16(at + 2);
      if (mark === 0xda) { // the picture itself goes on until the next mark
        for (;;) {
          end = b.indexOf(0xff, end);
          if (end < 0 || end + 1 >= b.length) { end = b.length; break; }
          if (b[end + 1] && (b[end + 1] < 0xd0 || b[end + 1] > 0xd7) && b[end + 1] !== 0xff) break;
          end += b[end + 1] === 0xff ? 1 : 2;
        }
      }
      parts.push([mark, at, Math.min(end, b.length)]);
      at = end;
    }
    if (at + 2 <= b.length && b[at] === 0xff && b[at + 1] === 0xd9) parts.push(['end', at, at + 2]);
    return parts;
  }
  const png = b[0] === 0x89 && startsWith(b, 'PNG', 1);
  if (!png && !(startsWith(b, 'RIFF') && startsWith(b, 'WEBP', 8))) return null;
  for (let at = png ? 8 : 12; at + 8 <= b.length;) {
    const size = png ? v.getUint32(at) : v.getUint32(at + 4, true);
    const end = Math.min(b.length, at + (png ? 12 + size : 8 + size + size % 2));
    const kind = String.fromCharCode(...b.subarray(png ? at + 4 : at, png ? at + 8 : at + 4));
    parts.push([kind, at, end]);
    if (kind === 'IEND') break;
    at = end;
  }
  return parts;
}

const jpgDetails = (b, [mark, at]) => mark === 0xe1 && startsWith(b, 'Exif', at + 4);

// The details as they are in the file, or nothing
async function exifOf(file, name) {
  const type = typeOf(file, name);
  if (/hei[cf]|avif/.test(type)) return (await askHeic('details', file)).exif;
  // In a JPEG they are near the start, in the others they can be at the end.
  const b = new Uint8Array(await (type === 'image/jpeg' ? file.slice(0, 256 * 1024) : file).arrayBuffer());
  const parts = photoParts(b) || [];
  const part = parts.find((x) => jpgDetails(b, x) || x[0] === 'eXIf' || x[0] === 'EXIF');
  if (!part) return new Uint8Array();
  const [kind, at, end] = part;
  const from = kind === 'EXIF' && startsWith(b, 'Exif', at + 8) ? at + 14 : at + (kind === 0xe1 ? 10 : 8);
  return b.slice(from, kind === 'eXIf' ? end - 4 : end);
}

function timeIn(tags) {
  const m = /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(((tags[0x9003] || tags[0x0132] || {}).value) || '');
  const time = m ? new Date(m[1], m[2] - 1, m[3], m[4], m[5], m[6]).getTime() : 0;
  return time > 0 ? time : 0;
}

const takenAt = async (file, name) => timeIn(tagsIn(await exifOf(file, name)));

function placeIn(tags) {
  const side = (id, minus) => {
    const x = (tags[0x10000 + id] || {}).value;
    if (!Array.isArray(x) || x.length < 3 || !x.slice(0, 3).every(Number.isFinite)) return null;
    return (x[0] + x[1] / 60 + x[2] / 3600) * (String((tags[0x10000 + id - 1] || {}).value).toUpperCase() === minus ? -1 : 1);
  };
  const [north, east] = [side(2, 'S'), side(4, 'W')];
  return north === null || east === null || Math.abs(north) > 90 || Math.abs(east) > 180 || (!north && !east) ? null : [north, east];
}

function photoDetails(tags) {
  const text = (id) => (typeof (tags[id] || {}).value === 'string' ? tags[id].value : '');
  const number = (id) => { const x = (tags[id] || {}).value; return Array.isArray(x) && Number.isFinite(x[0]) ? x[0] : 0; };
  const [make, model] = [text(0x010f), text(0x0110)];
  const [open, time, iso] = [number(0x829d), number(0x829a), number(0x8827)];
  return {
    taken: timeIn(tags),
    camera: model.toLowerCase().startsWith(make.toLowerCase()) ? model : `${make} ${model}`.trim(),
    how: [open && `\u0192/${+open.toFixed(1)}`, time && (time < 0.4 ? `1/${Math.round(1 / time)} s` : `${+time.toFixed(1)} s`), iso && `ISO ${iso}`].filter(Boolean).join(' \u00b7 '),
    place: placeIn(tags),
  };
}

// The name of a city for a place. The list is part of DropNet, so nobody is asked and nobody learns the place.
const cities = { list: null };

async function cityNear([north, east]) {
  cities.list = cities.list || fetch(`ux/data/cities.txt?v=${VERSION}`).then((res) => { if (!res.ok) throw new Error('no list'); return res.text(); });
  const text = await cities.list.catch((err) => { cities.list = null; throw err; });
  let [land, large, close] = ['', null, null];
  for (const line of text.split('\n')) {
    if (line[0] === '=') { land = line.slice(1); continue; }
    const [name, a, b, people] = line.split('\t');
    if (!people || Math.abs(a / 100 - north) > 1) continue;
    const km = 111.2 * Math.hypot(a / 100 - north, ((b / 100 - east + 540) % 360 - 180) * Math.cos(north * Math.PI / 180));
    // In and around a large city its own name says more than that of a suburb.
    if (km < 3 + Math.sqrt(people / 10) && (!large || Number(people) > large.people)) large = { name, land, people: Number(people) };
    if (km < 80 && (!close || km < close.km)) close = { name, land, km };
  }
  const city = large || close;
  if (!city) return '';
  let country = '';
  try { country = new Intl.DisplayNames([I18N.current], { type: 'region' }).of(city.land); } catch (err) { /* only the city then */ }
  return t('Near {place}', { place: country && country !== city.name ? `${city.name}, ${country}` : city.name });
}

/* TAKING THEM OUT. The picture itself is not touched, so it stays exactly as good. */

const canClean = (file, name) => /^image\/(jpeg|png|webp|hei[cf]|avif)/.test(typeOf(file, name)) && file.size <= THUMB_SOURCE_MAX;

// Gives the same file when there is nothing to take out.
async function withoutDetails(file, name = file.name) {
  const type = typeOf(file, name);
  const made = (parts) => new File(parts, name, { type, lastModified: file.lastModified });
  if (/hei[cf]|avif/.test(type)) {
    const { bytes } = await askHeic('clean', file);
    return bytes.length === file.size ? file : made([bytes]);
  }
  const b = new Uint8Array(await file.arrayBuffer());
  const parts = photoParts(b);
  if (!parts || !parts.length) throw new Error('not a photo');
  // Which way is up is needed to show it, so that stays.
  const way = ((tagsIn(await exifOf(file, name))[0x0112] || {}).value || [1])[0];
  const turned = way > 1 && way < 9 ? new Uint8Array([0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, way, 0, 0, 0, 0, 0, 0]) : null;
  const piece = ([, at, end]) => b.subarray(at, end);
  const out = [];
  if (b[0] === 0xff) {
    const stays = ([mark, at]) => !(mark === 0xfe || (mark > 0xe0 && mark < 0xf0 && mark !== 0xee && !(mark === 0xe2 && startsWith(b, 'ICC_PROFILE', at + 4))));
    out.push(b.subarray(0, 2), ...parts.filter(stays).map(piece));
    if (turned) out.splice(mark0(parts) ? 2 : 1, 0, new Uint8Array([0xff, 0xe1, 0, turned.length + 8, 0x45, 0x78, 0x69, 0x66, 0, 0]), turned);
  } else if (b[0] === 0x89) {
    out.push(b.subarray(0, 8), ...parts.filter(([kind]) => !['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME'].includes(kind)).map(piece));
    if (turned) out.splice(2, 0, pngPart('eXIf', turned));
  } else {
    const stays = parts.filter(([kind]) => kind !== 'EXIF' && kind !== 'XMP ').map((x) => (x[0] === 'VP8X' ? flags(piece(x).slice(), turned) : piece(x)));
    if (turned && parts[0][0] === 'VP8X') stays.push(new Uint8Array([0x45, 0x58, 0x49, 0x46, turned.length, 0, 0, 0]), turned);
    const head = b.slice(0, 12);
    new DataView(head.buffer).setUint32(4, 4 + stays.reduce((n, x) => n + x.length, 0), true);
    out.push(head, ...stays);
  }
  const clean = made(out);
  return clean.size === file.size ? file : clean;
}

const mark0 = (parts) => parts[0][0] === 0xe0;
const flags = (part, turned) => { part[8] = (part[8] & ~0x0c) | (turned ? 8 : 0); return part; };

function pngPart(kind, body) {
  const out = new Uint8Array(12 + body.length);
  const v = new DataView(out.buffer);
  v.setUint32(0, body.length);
  out.set([...kind].map((c) => c.charCodeAt(0)), 4);
  out.set(body, 8);
  let sum = -1;
  for (const x of out.subarray(4, 8 + body.length)) {
    sum ^= x;
    for (let i = 0; i < 8; i++) sum = (sum >>> 1) ^ (sum & 1 ? 0xedb88320 : 0);
  }
  v.setUint32(8 + body.length, ~sum >>> 0);
  return out;
}

// When the file is unusual, a new one is made from the picture.
async function surelyClean(file, name = file.name) {
  try { return await withoutDetails(file, name); } catch (err) { /* a new one then */ }
  const source = await openPhoto(file);
  if (!source) throw new Error('not opened');
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.getContext('2d').drawImage(source, 0, 0);
  if (source.close) source.close();
  const type = seeThrough(canvas) ? 'image/png' : 'image/jpeg';
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, type, 0.92));
  if (!blob) throw new Error('no photo');
  return new File([blob], name.replace(/\.[^.]*$/, '') + (type === 'image/png' ? '.png' : '.jpg'), { type, lastModified: file.lastModified });
}

/* BEFORE SENDING, as chosen in Settings */

function needsReady(file, small = true) {
  const { shrinkPhotos, photosToJpg, cleanPhotos } = state.settings;
  return (small && shrinkPhotos && canShrink(file)) || (photosToJpg && isHeic(file)) || (cleanPhotos && canClean(file));
}

// One after another: phones run out of memory when many large photos are open at once.
async function readyPhotos(files, small = true) {
  const { shrinkPhotos, photosToJpg, cleanPhotos } = state.settings;
  const done = { files: [], before: 0, after: 0, jpg: 0, clean: 0, not: 0 };
  for (const file of files) {
    let now = small && shrinkPhotos && canShrink(file) ? await smallerPhoto(file).catch(() => null) : null; // has no details
    if (now) { done.before += file.size; done.after += now.size; done.files.push(now); continue; }
    now = photosToJpg && isHeic(file) ? await heicJpg(file, !cleanPhotos).catch(() => null) : null;
    if (now) done.jpg++;
    else if (cleanPhotos && canClean(file)) {
      now = await surelyClean(file).catch(() => null);
      if (!now) done.not++; else if (now !== file) done.clean++;
    }
    done.files.push(now || file);
  }
  heic.last = null;
  return done;
}

function sayReady(done) {
  const words = [];
  if (done.before) words.push(t('Photos made smaller: {a} to {b}', { a: formatSize(done.before), b: formatSize(done.after) }));
  if (done.jpg) words.push(t('Turned into JPG: {n}', { n: done.jpg }));
  if (done.clean) words.push(t('Hidden details removed: {n}', { n: done.clean }));
  if (done.not) words.push(t('Hidden details could not be removed: {n}', { n: done.not }));
  if (words.length) toast(words.join(' \u00b7 '), !!done.not);
}

/* ONE PHOTO */

const photoInfo = { file: null, run: 0 };
const PHOTO_ROWS = ['Taken', 'Place', 'Camera', 'Settings used', 'Size'];

// The share it belongs to, if it is one of ours
function ownShare(f) {
  return [...state.files, ...state.offers].find((x) => x === f || (f.own && x.uid === f.ref)) || null;
}

async function openDetails(f) {
  const run = ++photoInfo.run;
  const blob = fullBlob(f);
  if (!blob) return;
  photoInfo.file = f;
  paintDetails({}, blob, true);
  openCard('details-overlay');
  $('btn-details-close').focus();
  const tags = tagsIn(await exifOf(blob, f.name).catch(() => new Uint8Array()));
  const clean = await withoutDetails(blob, f.name).catch(() => null);
  if (run !== photoInfo.run) return;
  const about = { ...photoDetails(tags), hidden: clean !== blob };
  paintDetails(about, blob);
  if (about.place) {
    about.city = await cityNear(about.place).catch(() => '');
    if (run !== photoInfo.run) return;
    paintDetails(about, blob);
  }
  const source = await openPhoto(isHeic(blob, f.name) && heic.last && heic.last.file === blob ? heic.last.made : blob);
  if (!source) return;
  about.sides = `${source.width} \u00d7 ${source.height}`;
  if (source.close) source.close();
  if (run === photoInfo.run) paintDetails(about, blob);
}

function paintDetails({ taken, place, city, camera, how, sides, hidden }, blob, waiting) {
  const side = (x, plus, minus) => `${Math.abs(x).toLocaleString(I18N.current, { maximumFractionDigits: 4 })}\u00b0 ${x < 0 ? minus : plus}`;
  const values = {
    Taken: taken && new Date(taken).toLocaleString(I18N.current, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
    Place: place && `${side(place[0], 'N', 'S')}, ${side(place[1], 'E', 'W')}`,
    Camera: camera,
    'Settings used': how,
    Size: [sides, formatSize(blob.size)].filter(Boolean).join(' \u00b7 '),
  };
  $('details-list').innerHTML = PHOTO_ROWS.filter((k) => values[k]).map((k) => `<div data-row="${k}"><dt>${escapeHtml(t(k))}</dt><dd>${escapeHtml(values[k])}</dd></div>`).join('');
  if (place) {
    const row = $('details-list').querySelector('[data-row="Place"] dd');
    if (city) row.innerHTML = `${escapeHtml(city)}<small>${row.innerHTML}</small>`;
    const [a, b] = place.map((x) => x.toFixed(5));
    const link = document.createElement('a');
    Object.assign(link, { className: 'btn small tonal', href: `https://www.openstreetmap.org/?mlat=${a}&mlon=${b}#map=16/${a}/${b}`, target: '_blank', rel: 'noopener noreferrer', textContent: t('Show on a map') });
    $('details-list').querySelector('[data-row="Place"]').appendChild(link);
  }
  const own = ownShare(photoInfo.file);
  $('details-note').textContent = waiting ? '' : !hidden ? t('Nothing is hidden in this photo.') : place ? t('Anyone who gets this photo can see where it was taken.') : t('Anyone who gets this photo can see these details.');
  $('btn-details-clean').hidden = waiting || !hidden;
  $('btn-details-clean').textContent = t(own ? 'Remove hidden details' : 'Save a copy without them');
}

function closeDetails() {
  photoInfo.run++;
  photoInfo.file = null;
  closeCard('details-overlay');
}

async function cleanDetails() {
  const f = photoInfo.file;
  const own = ownShare(f);
  const clean = await surelyClean(fullBlob(f), f.name).catch(() => null);
  if (!clean) { toast(t('Something went wrong. The original is still there.'), true); return; }
  closeDetails();
  if (!own) { saveMade(clean); return; }
  closePreview();
  swapShare(own, clean);
  toast(t('Hidden details removed: {n}', { n: 1 }));
}

function saveMade(file) {
  const url = URL.createObjectURL(file);
  triggerDownload(url, file.name);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function saveAsJpg(f) {
  const jpg = await heicJpg(fullBlob(f)).catch(() => null);
  if (!jpg) toast(t('This photo cannot be opened here'), true);
  else saveMade(new File([jpg], swapEnding(f.name, jpg.name), { type: jpg.type }));
}

async function shareAsJpg(entry) {
  const jpg = await heicJpg(entry.file).catch(() => null);
  if (!jpg) toast(t('This photo cannot be opened here'), true);
  else swapShare(entry, jpg);
}
