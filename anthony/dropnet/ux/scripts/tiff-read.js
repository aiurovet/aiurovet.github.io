/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

/* Opens TIFF pictures: scans, faxes and photos, also with many pages. Runs inside develop-worker.js. */

'use strict';

const tiffFile = (() => {
  /* THE LISTS: one for each page */

  function open(b) {
    const little = b[0] === 0x49;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const u16 = (at) => v.getUint16(at, little);
    const u32 = (at) => v.getUint32(at, little);
    const u64 = (at) => Number(v.getBigUint64(at, little));
    const kind = b.length > 16 ? u16(2) : 0;
    if (!((b[0] === 0x49 && b[1] === 0x49) || (b[0] === 0x4d && b[1] === 0x4d)) || (kind !== 42 && kind !== 43)) throw new Error('not a TIFF');
    const big = kind === 43;
    const sizes = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8, 13: 4, 16: 8, 17: 8, 18: 8 };
    const pages = [];
    const seen = new Set();
    let at = big ? u64(8) : u32(4);
    while (at && at + 2 < b.length && !seen.has(at) && pages.length < 5000) {
      seen.add(at);
      const n = big ? u64(at) : u16(at);
      const first = at + (big ? 8 : 2);
      const wide = big ? 20 : 12;
      const list = new Map();
      for (let i = 0; i < n && first + (i + 1) * wide <= b.length; i++) {
        const p = first + i * wide;
        const type = u16(p + 2);
        const many = big ? u64(p + 4) : u32(p + 4);
        const spot = p + (big ? 12 : 8);
        list.set(u16(p), { type, many, from: (sizes[type] || 1) * many > (big ? 8 : 4) ? (big ? u64(spot) : u32(spot)) : spot });
      }
      const all = (id) => {
        const x = list.get(id);
        const size = x && sizes[x.type];
        if (!x || !size || x.from + size * x.many > b.length) return [];
        const get = { 1: (q) => b[q], 2: (q) => b[q], 3: u16, 4: u32, 5: (q) => u32(q) / (u32(q + 4) || 1), 6: (q) => v.getInt8(q), 7: (q) => b[q], 8: (q) => v.getInt16(q, little), 9: (q) => v.getInt32(q, little), 10: (q) => v.getInt32(q, little) / (v.getInt32(q + 4, little) || 1), 11: (q) => v.getFloat32(q, little), 12: (q) => v.getFloat64(q, little), 13: u32, 16: u64, 17: u64, 18: u64 }[x.type];
        return Array.from({ length: x.many }, (_, i) => get(x.from + i * size));
      };
      const page = { b, little, all, one: (id, other) => { const x = all(id); return x.length ? x[0] : other; }, bytes: (id) => { const x = list.get(id); return x ? b.subarray(x.from, x.from + x.many) : null; } };
      page.w = page.one(256, 0);
      page.h = page.one(257, 0);
      // Small copies and masks are no pages of their own
      if (page.w && page.h && !(page.one(254, 0) & 5 && pages.length)) pages.push(page);
      const next = first + n * wide;
      at = next + (big ? 8 : 4) <= b.length ? (big ? u64(next) : u32(next)) : 0;
    }
    if (!pages.length) throw new Error('no pages');
    return pages;
  }

  /* UNPACKING */

  function unpackBits(src, size) {
    const out = new Uint8Array(size);
    for (let i = 0, o = 0; i < src.length && o < size;) {
      const n = src[i++];
      if (n < 128) { const part = src.subarray(i, i + Math.min(n + 1, size - o)); out.set(part, o); i += n + 1; o += n + 1; } else if (n > 128) { out.fill(src[i++], o, o + 257 - n); o += 257 - n; }
    }
    return out;
  }

  function lzw(src, size) {
    const out = new Uint8Array(size);
    const old = src[0] === 0 && src[1] & 1;   // very old files have their bits the other way round
    const [from, long] = [new Uint32Array(4097), new Uint32Array(4097)];
    let [o, next, bits, was] = [0, 258, 9, -1];
    let [hold, left, i] = [0, 0, 0];
    for (;;) {
      while (left < bits) { if (i >= src.length) return out; if (old) hold |= src[i++] << left; else hold = (hold << 8 | src[i++]) & 0xffffff; left += 8; }
      let code;
      if (old) { code = hold & (1 << bits) - 1; hold >>>= bits; } else code = hold >>> left - bits & (1 << bits) - 1;
      left -= bits;
      if (code === 257 || o >= size) return out;
      if (code === 256) { next = 258; bits = 9; was = -1; continue; }
      const start = o;
      if (code < 256) out[o++] = code;
      else {
        if (was < 0 || code > next) return out;
        const [p, n] = code < next ? [from[code], long[code]] : [from[4096], long[4096] + 1];
        for (let k = 0; k < n && o < size; k++) out[o++] = out[p + k];
      }
      if (was >= 0 && next < 4096) { from[next] = from[4096]; long[next] = long[4096] + 1; next++; }
      from[4096] = start;
      long[4096] = o - start;
      was = code;
      const edge = next + (old ? 0 : 1);
      if (edge >= 1 << bits && bits < 12) bits++;
    }
  }

  async function inflate(src, size) {
    const out = new Uint8Array(size);
    const from = new Response(src).body.pipeThrough(new DecompressionStream('deflate')).getReader();
    let at = 0;
    try {
      while (at < size) { const { done, value } = await from.read(); if (done) break; out.set(value.subarray(0, size - at), at); at += value.length; }
    } catch (err) { if (!at) throw err; }
    from.cancel().catch(() => {});
    return out;
  }

  /* FAX: black and white as lengths of runs */

  const WHITE = '00110101 000111 0111 1000 1011 1100 1110 1111 10011 10100 00111 01000 001000 000011 110100 110101 101010 101011 0100111 0001100 0001000 0010111 0000011 0000100 0101000 0101011 0010011 0100100 0011000 00000010 00000011 00011010 00011011 00010010 00010011 00010100 00010101 00010110 00010111 00101000 00101001 00101010 00101011 00101100 00101101 00000100 00000101 00001010 00001011 01010010 01010011 01010100 01010101 00100100 00100101 01011000 01011001 01011010 01011011 01001010 01001011 00110010 00110011 00110100'.split(' ');
  const WHITE_MORE = '11011 10010 010111 0110111 00110110 00110111 01100100 01100101 01101000 01100111 011001100 011001101 011010010 011010011 011010100 011010101 011010110 011010111 011011000 011011001 011011010 011011011 010011000 010011001 010011010 011000 010011011'.split(' ');
  const BLACK = '0000110111 010 11 10 011 0011 0010 00011 000101 000100 0000100 0000101 0000111 00000100 00000111 000011000 0000010111 0000011000 0000001000 00001100111 00001101000 00001101100 00000110111 00000101000 00000010111 00000011000 000011001010 000011001011 000011001100 000011001101 000001101000 000001101001 000001101010 000001101011 000011010010 000011010011 000011010100 000011010101 000011010110 000011010111 000001101100 000001101101 000011011010 000011011011 000001010100 000001010101 000001010110 000001010111 000001100100 000001100101 000001010010 000001010011 000000100100 000000110111 000000111000 000000100111 000000101000 000001011000 000001011001 000000101011 000000101100 000001011010 000001100110 000001100111'.split(' ');
  const BLACK_MORE = '0000001111 000011001000 000011001001 000001011011 000000110011 000000110100 000000110101 0000001101100 0000001101101 0000001001010 0000001001011 0000001001100 0000001001101 0000001110010 0000001110011 0000001110100 0000001110101 0000001110110 0000001110111 0000001010010 0000001010011 0000001010100 0000001010101 0000001011010 0000001011011 0000001100100 0000001100101'.split(' ');
  const MORE = '00000001000 00000001100 00000001101 000000010010 000000010011 000000010100 000000010101 000000010110 000000010111 000000011100 000000011101 000000011110 000000011111'.split(' ');
  let tables = null;

  // 13 bits → the run and how many bits it took
  function tableOf(short, long) {
    const out = new Int32Array(8192).fill(-1);
    const put = (code, run) => { const from = parseInt(code, 2) << 13 - code.length; out.fill(run << 4 | code.length, from, from + (1 << 13 - code.length)); };
    short.forEach((x, i) => put(x, i));
    long.forEach((x, i) => put(x, (i + 1) * 64));
    MORE.forEach((x, i) => put(x, 1792 + i * 64));
    return out;
  }

  // `way`: 2 rows by themselves, 3 fax, 4 fax where every row leans on the one above. 1 in the answer is black.
  function fax(src, w, h, way, options) {
    tables = tables || [tableOf(WHITE, WHITE_MORE), tableOf(BLACK, BLACK_MORE)];
    const wide = Math.ceil(w / 8);
    const out = new Uint8Array(wide * h);
    let at = 0;                               // in bits
    const end = src.length * 8;
    const peek = (n) => { let x = 0; const p = at >> 3; x = (src[p] || 0) << 16 | (src[p + 1] || 0) << 8 | (src[p + 2] || 0); return x >> 24 - (at & 7) - n & (1 << n) - 1; };
    const run = (black) => {
      let sum = 0;
      for (;;) {
        const x = tables[black][peek(13)];
        if (x < 0) return -1;
        at += x & 15;
        sum += x >> 4;
        if (x >> 4 < 64) return sum;
      }
    };
    let above = [w, w];
    const two = way === 4 || (way === 3 && options & 1);
    for (let y = 0; y < h && at < end; y++) {
      let flat = !two;
      if (way === 2) at = at + 7 & ~7;
      if (way === 3) { // rows begin with a mark that has eleven zeros
        let zeros = 0;
        let p = at;
        while (p < end && !(src[p >> 3] >> 7 - (p & 7) & 1)) { p++; zeros++; }
        if (zeros >= 11) { at = p + 1; if (two) { flat = !!peek(1); at++; } } else if (two) flat = y === 0;
      }
      const now = [];
      let a = 0;
      let black = 0;
      let k = 0;
      let bad = false;
      if (flat) {
        while (a < w) { const n = run(black); if (n < 0) { bad = true; break; } a += n; now.push(Math.min(a, w)); black ^= 1; }
      } else {
        let a0 = -1;
        while (a < w) {
          // the next change above, of the other color and to the right
          k = 0;
          while (k < above.length && (above[k] <= a0 || (k & 1) !== black)) k++;
          const b1 = k < above.length ? above[k] : w;
          const b2 = k + 1 < above.length ? above[k + 1] : w;
          let d = null;
          if (peek(1)) { at += 1; d = 0; } else if (peek(3) === 3) { at += 3; d = 1; } else if (peek(3) === 2) { at += 3; d = -1; } else if (peek(3) === 1) { // both runs are written out
            at += 3;
            const n = run(black);
            const m = n < 0 ? -1 : run(black ^ 1);
            if (m < 0) { bad = true; break; }
            now.push(Math.min(w, a + n), Math.min(w, a + n + m));
            a += n + m;
            a0 = a;
            continue;
          } else if (peek(4) === 1) { at += 4; a = b2; a0 = a; continue; } else if (peek(6) === 3) { at += 6; d = 2; } else if (peek(6) === 2) { at += 6; d = -2; } else if (peek(7) === 3) { at += 7; d = 3; } else if (peek(7) === 2) { at += 7; d = -3; } else { bad = true; break; }
          a = Math.max(0, Math.min(w, b1 + d));
          a0 = a;
          now.push(a);
          black ^= 1;
        }
      }
      if (bad && way === 4) break;
      if (bad && way === 3) { // the next row begins after the next mark
        let zeros = 0;
        while (at < end) { if (src[at >> 3] >> 7 - (at & 7) & 1) { if (zeros >= 11) { at -= 11; break; } zeros = 0; } else zeros++; at++; }
      } else if (bad && !now.length) at += 1;
      for (let i = 0; i < now.length; i += 2) {
        const stop = i + 1 < now.length ? now[i + 1] : w;
        if (bad && i + 1 >= now.length) break;
        for (let x = now[i]; x < stop; x++) out[y * wide + (x >> 3)] |= 128 >> (x & 7);
      }
      above = now;
    }
    return out;
  }

  /* ONE PAGE */

  async function jpegPart(page, part) {
    const own = page.bytes(347);              // what all parts have in common stands only once
    const bytes = own && own.length > 4 ? [own.subarray(0, own.length - 2), part.subarray(2)] : [part];
    // Plain colors look like others without this mark
    if (page.one(262, 6) === 2 && page.one(277, 1) === 3) bytes.splice(0, 1, bytes[0].subarray(0, 2), new Uint8Array([0xff, 0xee, 0, 14, 0x41, 0x64, 0x6f, 0x62, 0x65, 0, 100, 0, 0, 0, 0, 0]), bytes[0].subarray(2));
    return createImageBitmap(new Blob(bytes, { type: 'image/jpeg' }));
  }

  async function read(page) {
    const { w, h, b, little } = page;
    if (w * h > 2e8) throw new Error('too large');
    const many = page.one(277, 1);
    const bits = page.one(258, 1);
    const way = page.one(259, 1);
    const kind = page.one(262, 1);
    const apart = page.one(284, 1) === 2 && many > 1;
    const guess = page.one(317, 1);
    const form = page.one(339, 1);
    const tiles = page.one(322, 0) > 0 && page.one(323, 0) > 0; // some put the tiles where others have strips
    const [tw, th] = tiles ? [page.one(322, w), page.one(323, h)] : [w, Math.min(h, page.one(278, h) || h)];
    const from = tiles && page.all(324).length ? page.all(324) : page.all(273);
    let sizes = tiles && page.all(325).length ? page.all(325) : page.all(279);
    if (!sizes.length) sizes = from.map((x, i) => (from[i + 1] || b.length) - x);
    const out = new Uint8ClampedArray(w * h * 4);
    const across = Math.ceil(w / tw);
    const each = across * Math.ceil(h / th);

    if (way === 6 || way === 7) { // the browser knows JPEG
      if (typeof OffscreenCanvas === 'undefined') throw new Error('no canvas');
      const ctx = new OffscreenCanvas(w, h).getContext('2d');
      if (way === 6) { // the old way: a whole JPEG, or its parts all over the file
        const at = page.one(513, 0);
        const bitmap = await createImageBitmap(new Blob([b.subarray(at || from[0], at ? at + page.one(514, b.length) : undefined)], { type: 'image/jpeg' }));
        ctx.drawImage(bitmap, 0, 0, w, h);
      } else {
        let good = 0;
        for (let i = 0; i < from.length; i++) {
          const bitmap = await jpegPart(page, b.subarray(from[i], from[i] + sizes[i])).catch(() => null); // one damaged part is no reason to show nothing
          if (bitmap) { good++; ctx.drawImage(bitmap, i % across * tw, Math.floor(i / across) * th); bitmap.close(); }
        }
        if (!good) throw new Error('no part can be read');
      }
      return turned({ w, h, data: ctx.getImageData(0, 0, w, h).data }, page.one(274, 1));
    }

    const per = apart ? 1 : many;
    const sheets = Array.from({ length: apart ? Math.min(many, 5) : 1 }, () => (form === 3 ? new Float32Array(w * h * per) : new Uint8ClampedArray(w * h * per)));
    const swap = page.one(266, 1) === 2;
    for (let n = 0; n < from.length; n++) {
      const sheet = sheets[apart ? Math.floor(n / each) : 0];
      if (!sheet) break;
      const [x0, y0] = [n % each % across * tw, Math.floor(n % each / across) * th];
      const tall = tiles ? th : Math.min(th, h - y0);
      const wide = Math.ceil(tw * per * bits / 8);
      const size = wide * tall;
      let raw = b.subarray(from[n], from[n] + (way === 1 ? size : sizes[n]));
      if (swap) { raw = raw.slice(); for (let i = 0; i < raw.length; i++) { const x = raw[i]; raw[i] = (x & 1) << 7 | (x & 2) << 5 | (x & 4) << 3 | (x & 8) << 1 | (x & 16) >> 1 | (x & 32) >> 3 | (x & 64) >> 5 | (x & 128) >> 7; } }
      if (way === 5) raw = lzw(raw, size);
      else if (way === 8 || way === 32946) raw = await inflate(raw, size);
      else if (way === 32773) raw = unpackBits(raw, size);
      else if (way >= 2 && way <= 4) raw = fax(raw, tw, tall, way, page.one(292, 0));
      else if (way !== 1) throw new Error('odd kind ' + way);
      if (kind === 6 && !apart && bits === 8 && (page.all(530)[0] || 2) * (page.all(530)[1] || 2) > 1) { colorParts(page, raw, out, x0, y0, tw, tall); continue; }
      const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
      for (let y = 0; y < tall && y0 + y < h; y++) {
        const o = y * wide;
        const line = Math.min(tw, w - x0) * per;
        const to = ((y0 + y) * w + x0) * per;
        if (bits === 8) {
          if (guess === 2) { if (raw.buffer === b.buffer) raw = raw.slice(); for (let x = per; x < wide; x++) raw[o + x] += raw[o + x - per]; }
          for (let x = 0; x < line && o + x < raw.length; x++) sheet[to + x] = raw[o + x];
        } else if (bits < 8) {
          const most = (1 << bits) - 1;
          const k = kind === 3 ? 1 : 255 / most;
          for (let x = 0; x < line; x++) { const p = x * bits; sheet[to + x] = (raw[o + (p >> 3)] >> 8 - bits - (p & 7) & most) * k; }
        } else if (bits === 16 || (bits === 32 && form !== 3)) {
          const step = bits / 8;
          const top = bits === 16 ? 65536 : 2 ** 32;
          const last = new Float64Array(per);
          for (let x = 0; x < tw * per && o + (x + 1) * step <= raw.length; x++) {
            let z = bits === 16 ? v.getUint16(o + x * 2, little) : v.getUint32(o + x * 4, little);
            if (guess === 2) { z = (z + last[x % per]) % top; last[x % per] = z; }
            if (form === 2) z = (z + top / 2) % top;
            if (x < line) sheet[to + x] = z / (top - 1) * 255;
          }
        } else if (form === 3) {
          const step = bits / 8;
          if (guess === 3) { // the first bytes of all numbers, then the second ones and so on
            if (raw.buffer === b.buffer) raw = raw.slice();
            for (let x = per; x < wide; x++) raw[o + x] += raw[o + x - per];
            const row = raw.slice(o, o + wide);
            const n_ = wide / step;
            for (let x = 0; x < n_; x++) for (let k = 0; k < step; k++) raw[o + x * step + k] = row[(little ? step - 1 - k : k) * n_ + x];
          }
          const d = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
          for (let x = 0; x < line && o + (x + 1) * step <= raw.length; x++) sheet[to + x] = bits === 64 ? d.getFloat64(o + x * 8, little) : bits === 32 ? d.getFloat32(o + x * 4, little) : 0;
        } else throw new Error('odd depth');
      }
    }
    if (!(kind === 6 && !apart && bits === 8 && (page.all(530)[0] || 2) * (page.all(530)[1] || 2) > 1)) paint(page, sheets, apart, many, kind, bits, form, out);
    return turned({ w, h, data: out }, page.one(274, 1));
  }

  // Light for every point, color only for some of them
  function colorParts(page, raw, out, x0, y0, tw, tall) {
    const [sx, sy] = [page.all(530)[0] || 2, page.all(530)[1] || 2];
    const unit = sx * sy + 2;
    const rows = Math.ceil(tw / sx) * unit;
    for (let y = 0; y < tall && y0 + y < page.h; y++) {
      for (let x = 0; x < tw && x0 + x < page.w; x++) {
        const p = Math.floor(y / sy) * rows + Math.floor(x / sx) * unit;
        fromLight(raw[p + y % sy * sx + x % sx], raw[p + unit - 2], raw[p + unit - 1], out, ((y0 + y) * page.w + x0 + x) * 4);
      }
    }
  }
  function fromLight(y, cb, cr, out, o) {
    out[o] = y + 1.402 * (cr - 128);
    out[o + 1] = y - 0.344136 * (cb - 128) - 0.714136 * (cr - 128);
    out[o + 2] = y + 1.772 * (cb - 128);
    out[o + 3] = 255;
  }

  function paint(page, sheets, apart, many, kind, bits, form, out) {
    const n = page.w * page.h;
    const get = apart ? (i, c) => (sheets[c] ? sheets[c][i] : 255) : (i, c) => sheets[0][i * many + c];
    if (form === 3) { // measured light has no end, so the brightest part becomes white
      let [low, high] = [Infinity, -Infinity];
      for (const s of sheets) for (let i = 0; i < s.length; i++) { const x = s[i]; if (Number.isFinite(x)) { if (x < low) low = x; if (x > high) high = x; } }
      if (low >= 0 && high <= 1.001) [low, high] = [0, 1];
      for (const s of sheets) for (let i = 0; i < s.length; i++) s[i] = (s[i] - low) / (high - low || 1) * 255;
    }
    const main = { 2: 3, 5: 4, 6: 3, 8: 3 }[kind] || 1;
    const extra = page.all(338)[0];
    const alpha = many > main && (extra === 1 || extra === 2 || (extra === undefined && kind === 2 && many === 4));
    const colors = kind === 3 ? page.all(320) : null;
    const size = colors ? colors.length / 3 : 0;
    const k = colors && Math.max(...colors) > 255 ? 256 : 1; // 16 bits for each, or only 8 in old files
    const ink = [0, 0, 0];
    for (let i = 0, o = 0; i < n; i++, o += 4) {
      out[o + 3] = 255;
      const x = get(i, 0);
      if (colors) { out[o] = Math.floor(colors[x] / k); out[o + 1] = Math.floor(colors[size + x] / k); out[o + 2] = Math.floor(colors[size * 2 + x] / k); } else if (main === 1) out[o] = out[o + 1] = out[o + 2] = kind === 0 ? 255 - x : x;
      else if (kind === 2) { out[o] = x; out[o + 1] = get(i, 1); out[o + 2] = get(i, 2); } else if (kind === 5) { psdFile.fromInk(x / 255, get(i, 1) / 255, get(i, 2) / 255, get(i, 3) / 255, ink, 0); out[o] = ink[0]; out[o + 1] = ink[1]; out[o + 2] = ink[2]; } else if (kind === 6) fromLight(x, get(i, 1), get(i, 2), out, o);
      else { const s = (q) => (bits === 8 ? (q > 127 ? q - 256 : q) : (q > 127.5 ? q - 255 : q)); psdFile.fromLab(x / 2.55, s(get(i, 1)), s(get(i, 2)), ink, 0); out[o] = ink[0]; out[o + 1] = ink[1]; out[o + 2] = ink[2]; }
      if (alpha) { const a = get(i, main); out[o + 3] = a; if (extra === 1 && a && a < 255) for (let c = 0; c < 3; c++) out[o + c] = out[o + c] * 255 / a; }
    }
  }

  function turned(one, way) {
    if (way < 2 || way > 8) return one;
    const { w, h, data } = one;
    const side = way > 4;
    const [W, H] = side ? [h, w] : [w, h];
    const from = new Uint32Array(data.buffer, data.byteOffset, w * h);
    const to = new Uint32Array(w * h);
    const spot = { 2: (x, y) => [w - 1 - x, y], 3: (x, y) => [w - 1 - x, h - 1 - y], 4: (x, y) => [x, h - 1 - y], 5: (x, y) => [y, x], 6: (x, y) => [h - 1 - y, x], 7: (x, y) => [h - 1 - y, w - 1 - x], 8: (x, y) => [y, w - 1 - x] }[way];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, c] = spot(x, y); to[c * W + a] = from[y * w + x]; }
    return { w: W, h: H, data: new Uint8ClampedArray(to.buffer) };
  }

  return { open, read };
})();
