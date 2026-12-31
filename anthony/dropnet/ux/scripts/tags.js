/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The title, artist and cover that are written inside a song: MP3 (ID3), M4A and FLAC.

'use strict';

const TAGS_MAX = 24 * 1024 * 1024;   // a cover can be big, but not this big
const COVER_TYPE = /^image\/(jpeg|png|webp|gif)$/;

const tagText = (s) => s.replace(/\0+$/, '').split('\0')[0].trim().slice(0, 300);

function tagCover(type, bytes) {
  if (bytes[0] === 0xFF && bytes[1] === 0xD8) type = 'image/jpeg';
  else if (bytes[0] === 0x89 && bytes[1] === 0x50) type = 'image/png';
  return COVER_TYPE.test(type) && bytes.length > 100 ? new Blob([bytes], { type }) : null;
}

// Gives { title, artist, cover }, each of them possibly missing. Never fails.
async function readTags(file) {
  try {
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const word = String.fromCharCode(...head);
    if (word.startsWith('ID3')) return await tagsOfMp3(file, head);
    if (word.startsWith('fLaC')) return await tagsOfFlac(file);
    if (word.slice(4, 8) === 'ftyp') return await tagsOfM4a(file);
  } catch (err) { /* a song without them plays just as well */ }
  return {};
}

async function tagsOfMp3(file, head) {
  const seven = (b, p) => (b[p] & 127) << 21 | (b[p + 1] & 127) << 14 | (b[p + 2] & 127) << 7 | (b[p + 3] & 127);
  const size = seven(head, 6);
  if (size > TAGS_MAX) return {};
  const ver = head[3];
  let b = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer());
  const whole = (x) => { // bytes that look like the start of a sound are written with a zero in between
    const o = new Uint8Array(x.length);
    let n = 0;
    for (let i = 0; i < x.length; i++) { o[n++] = x[i]; if (x[i] === 0xFF && x[i + 1] === 0) i++; }
    return o.subarray(0, n);
  };
  if (head[5] & 0x80 && ver < 4) b = whole(b);
  let p = head[5] & 0x40 ? (ver === 4 ? seven(b, 0) : ((b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) >>> 0) + 4) : 0;
  const out = {};
  const idLen = ver === 2 ? 3 : 4;
  const names = { TIT2: 'title', TT2: 'title', TPE1: 'artist', TP1: 'artist' };
  const say = (kind, bytes) => new TextDecoder(['windows-1252', 'utf-16', 'utf-16be', 'utf-8'][kind] || 'utf-8').decode(bytes);
  while (p + idLen * 2 < b.length && b[p]) {
    const id = String.fromCharCode(...b.subarray(p, p + idLen));
    const len = ver === 2 ? b[p + 3] << 16 | b[p + 4] << 8 | b[p + 5] : ver === 4 ? seven(b, p + 4) : (b[p + 4] << 24 | b[p + 5] << 16 | b[p + 6] << 8 | b[p + 7]) >>> 0;
    const flags = ver === 4 ? b[p + 9] : 0;
    const from = p + (ver === 2 ? 6 : 10);
    if (!len || from + len > b.length) break;
    let d = b.subarray(from, from + len);
    if (flags & 1) d = d.subarray(4);
    if (flags & 2) d = whole(d);
    if (names[id]) out[names[id]] = tagText(say(d[0], d.subarray(1)));
    if ((id === 'APIC' || id === 'PIC') && !out.cover) {
      let i = 1;
      let type = '';
      if (id === 'PIC') { type = 'image/' + String.fromCharCode(...d.subarray(1, 4)).toLowerCase().replace('jpg', 'jpeg'); i = 4; }
      else { while (d[i]) type += String.fromCharCode(d[i++]); i++; }
      i++; // which side of the album it is
      if (d[0] === 1 || d[0] === 2) { while (i < d.length && (d[i] || d[i + 1])) i += 2; i += 2; } else { while (d[i]) i++; i++; }
      out.cover = tagCover(type, d.slice(i));
    }
    p = from + len;
  }
  return out;
}

async function tagsOfFlac(file) {
  const out = {};
  for (let p = 4, last = false, n = 0; !last && n < 64; n++) {
    const h = new Uint8Array(await file.slice(p, p + 4).arrayBuffer());
    if (h.length < 4) break;
    last = !!(h[0] & 128);
    const kind = h[0] & 127;
    const len = h[1] << 16 | h[2] << 8 | h[3];
    if (kind === 4 || (kind === 6 && !out.cover)) {
      const buf = await file.slice(p + 4, p + 4 + len).arrayBuffer();
      const v = new DataView(buf);
      const text = (at, size) => new TextDecoder().decode(new Uint8Array(buf, at, size));
      if (kind === 4) {
        let i = 4 + v.getUint32(0, true);
        for (let k = v.getUint32(i, true), at = i += 4; k > 0 && at < len; k--) {
          const size = v.getUint32(at, true);
          const m = /^(title|artist)=([\s\S]*)$/i.exec(text(at + 4, size));
          if (m && !out[m[1].toLowerCase()]) out[m[1].toLowerCase()] = tagText(m[2]);
          at += 4 + size;
        }
      } else {
        const typeLen = v.getUint32(4);
        const type = text(8, typeLen);
        const at = 8 + typeLen + 4 + v.getUint32(8 + typeLen) + 16;
        out.cover = tagCover(type, new Uint8Array(buf.slice(at + 4, at + 4 + v.getUint32(at))));
      }
    }
    p += 4 + len;
  }
  return out;
}

async function tagsOfM4a(file) {
  // Boxes in boxes: moov, udta, meta, ilst, and then one for each word.
  const boxes = (v, from, to) => {
    const list = [];
    for (let p = from; p + 8 <= to;) {
      const size = v.getUint32(p) || to - p;
      if (size < 8 || p + size > to) break;
      list.push({ name: String.fromCharCode(...[4, 5, 6, 7].map((i) => v.getUint8(p + i))), from: p + 8, to: p + size });
      p += size;
    }
    return list;
  };
  let moov = null;
  for (let p = 0, n = 0; p < file.size && n < 200; n++) {
    const v = new DataView(await file.slice(p, p + 16).arrayBuffer());
    if (v.byteLength < 8) break;
    let size = v.getUint32(0);
    if (size === 1) size = Number(v.getBigUint64(8));
    if (!size) size = file.size - p;
    if (v.getUint32(4) === 0x6D6F6F76) { moov = size <= TAGS_MAX ? await file.slice(p, p + size).arrayBuffer() : null; break; }
    if (size < 8) break;
    p += size;
  }
  if (!moov) return {};
  const v = new DataView(moov);
  const go = (at, name, skip = 0) => at && boxes(v, at.from + skip, at.to).find((x) => x.name === name);
  const list = go(go(go({ from: 8, to: moov.byteLength }, 'udta'), 'meta'), 'ilst', 4) || go(go(go({ from: 8, to: moov.byteLength }, 'udta'), 'meta'), 'ilst');
  const out = {};
  for (const x of list ? boxes(v, list.from, list.to) : []) {
    const data = go(x, 'data');
    if (!data) continue;
    const bytes = new Uint8Array(moov.slice(data.from + 8, data.to));
    if (x.name === '\xA9nam') out.title = tagText(new TextDecoder().decode(bytes));
    if (x.name === '\xA9ART') out.artist = tagText(new TextDecoder().decode(bytes));
    if (x.name === 'covr') out.cover = tagCover('', bytes);
  }
  return out;
}
