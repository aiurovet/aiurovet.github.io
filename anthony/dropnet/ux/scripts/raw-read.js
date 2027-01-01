/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/*
  Opens camera photos (RAW). Nearly every camera puts a finished photo inside, which is taken as it is. Phones often leave
  it out of a DNG file, and then the photo is made here from what the sensor saw. Runs inside develop-worker.js.
*/

'use strict';

const rawFile = (() => {
  const MIN_SHARE = 0.45;                   // a smaller finished photo is only a preview, if a better one can be made

  /* THE FINISHED PHOTO INSIDE */

  // { at, end, w, h } of the JPEG that starts here, or null
  function jpegAt(b, from) {
    let at = from + 2;
    let found = null;
    while (at + 9 < b.length) {
      if (b[at] !== 0xff) return null;
      const mark = b[at + 1];
      if (mark === 0xff) { at++; continue; }
      if (mark === 0xd8 || mark === 0xd9 || mark < 0xc0) return null;
      const size = b[at + 2] * 256 + b[at + 3];
      if (size < 2) return null;
      if (mark >= 0xc0 && mark <= 0xc2) {
        if (b[at + 4] !== 8 || ![1, 3].includes(b[at + 9])) return null;
        found = { at: from, h: b[at + 5] * 256 + b[at + 6], w: b[at + 7] * 256 + b[at + 8] };
      } else if (mark > 0xc2 && mark < 0xd0 && ![0xc4, 0xc8, 0xcc].includes(mark)) return null; // what the sensor saw is often a kind of JPEG too
      at += 2 + size;
      if (mark !== 0xda) continue;
      if (!found) return null;
      for (;;) { // on to the end of the picture
        at = b.indexOf(0xff, at);
        if (at < 0 || at + 1 >= b.length) { found.end = b.length; return found; }
        const next = b[at + 1];
        if (next === 0xd9) { found.end = at + 2; return found; }
        if (next === 0 || next === 0xff || (next >= 0xd0 && next <= 0xd7)) { at += next === 0xff ? 1 : 2; continue; }
        if (next === 0xda || next === 0xc4 || next === 0xdd || next === 0xdb) break; // one more part of it
        found.end = at;
        return found;
      }
    }
    return null;
  }

  // The largest one. With `side` the smallest that is at least that long will do, which is quicker to show.
  function bestJpeg(b, side = 0) {
    let best = null;
    for (let at = b.indexOf(0xff); at >= 0 && at + 3 < b.length; at = b.indexOf(0xff, at + 1)) {
      if (b[at + 1] !== 0xd8 || b[at + 2] !== 0xff) continue;
      const one = jpegAt(b, at);
      if (!one || !one.w || !one.h) continue;
      const enough = (x) => side && Math.max(x.w, x.h) >= side;
      if (!best || (enough(best) ? enough(one) && one.w < best.w : one.w * one.h > best.w * best.h)) best = one;
      if (one.w * one.h > 3e5) at = one.end - 1;
    }
    return best;
  }

  /* THE DETAILS */

  const named = (b, name, to) => { outer: for (let at = b.indexOf(name.charCodeAt(0)); at >= 0 && at < to; at = b.indexOf(name.charCodeAt(0), at + 1)) { for (let i = 1; i < 4; i++) if (b[at + i] !== name.charCodeAt(i)) continue outer; return at; } return -1; };

  function exifIn(b, jpeg) {
    let at = jpeg.at + 2;
    while (at + 10 < jpeg.end && b[at] === 0xff && b[at + 1] !== 0xda) {
      const size = b[at + 2] * 256 + b[at + 3];
      if (b[at + 1] === 0xe1 && b[at + 4] === 0x45 && b[at + 5] === 0x78 && b[at + 6] === 0x69 && b[at + 7] === 0x66) return b.subarray(at + 10, at + 2 + size);
      at += 2 + size;
    }
    return null;
  }

  function tagsOf(b, jpeg) {
    const own = jpeg ? exifIn(b, jpeg) : null;
    const inside = own ? tagsIn(own) : {};
    let around = {};
    const little = b[0] === 0x49 && b[1] === 0x49;
    if (little || (b[0] === 0x4d && b[1] === 0x4d)) around = tagsIn(b);
    else if (b[4] === 0x66 && b[5] === 0x74 && b[6] === 0x79 && b[7] === 0x70) { // Canon CR3: four small lists
      for (const [name, base] of [['CMT1', 0], ['CMT2', 0], ['CMT4', 0x10000]]) {
        const at = named(b, name, 100000);
        if (at < 0) continue;
        for (const [id, x] of Object.entries(tagsIn(b.subarray(at + 4, at + 70000)))) around[base + Number(id)] = x;
      }
    }
    if (typeof (around[0x0110] || {}).value !== 'string' || !around[0x0110].value) return { tags: { ...around, ...inside }, own, inside };
    return { tags: { ...inside, ...around }, own, inside };
  }

  const wayOf = (tags) => { const x = ((tags[0x0112] || {}).value || [1])[0]; return x > 1 && x < 9 ? x : 1; };

  // A short list with what people want to know: which camera, when, how and where
  function shortList(tags, way) {
    const text = (id) => (typeof (tags[id] || {}).value === 'string' && tags[id].value ? [2, tags[id].value.replace(/[^\x20-\x7e]/g, '?').slice(0, 99) + '\0'] : null);
    const parts = (id, n = 1) => { const x = (tags[id] || {}).value; return Array.isArray(x) && x.length >= n && x.slice(0, n).every(Number.isFinite) ? [5, x.slice(0, n)] : null; };
    const short = (id) => { const x = (tags[id] || {}).value; return Array.isArray(x) && x[0] > 0 && x[0] < 65536 ? [3, [x[0]]] : null; };
    const list = (all) => all.filter((x) => x[1]);
    const place = list([[1, text(0x10001)], [2, parts(0x10002, 3)], [3, text(0x10003)], [4, parts(0x10004, 3)]]);
    const more = list([[0x829a, parts(0x829a)], [0x829d, parts(0x829d)], [0x8827, short(0x8827)], [0x9003, text(0x9003) || text(0x0132)], [0x920a, parts(0x920a)], [0xa434, text(0xa434)]]);
    const first = list([[0x010f, text(0x010f)], [0x0110, text(0x0110)], [0x0112, [3, [way]]], [0x0132, text(0x0132)]]);
    const size = (l) => 2 + l.length * 12 + 4;
    const extra = [...(more.length ? [[0x8769, [4, [0]]]] : []), ...(place.length === 4 ? [[0x8825, [4, [0]]]] : [])];
    const main = [...first, ...extra];
    const moreAt = 8 + size(main);
    const placeAt = moreAt + (more.length ? size(more) : 0);
    for (const x of extra) x[1][1][0] = x[0] === 0x8769 ? moreAt : placeAt;
    const lists = [[main, 8], ...(more.length ? [[more, moreAt]] : []), ...(place.length === 4 ? [[place, placeAt]] : [])];
    let end = placeAt + (place.length === 4 ? size(place) : 0);
    const out = new Uint8Array(end + 2000);
    const v = new DataView(out.buffer);
    v.setUint32(0, 0x4d4d002a);
    v.setUint32(4, 8);
    for (const [l, at] of lists) {
      v.setUint16(at, l.length);
      l.forEach(([id, [kind, value]], i) => {
        const p = at + 2 + i * 12;
        const many = value.length;
        const bytes = { 2: 1, 3: 2, 4: 4, 5: 8 }[kind] * many;
        v.setUint16(p, id);
        v.setUint16(p + 2, kind);
        v.setUint32(p + 4, many);
        let to = p + 8;
        if (bytes > 4) { v.setUint32(p + 8, end); to = end; end += bytes + bytes % 2; }
        for (let k = 0; k < many; k++) {
          if (kind === 2) out[to + k] = value.charCodeAt(k);
          else if (kind === 3) v.setUint16(to + k * 2, value[k]);
          else if (kind === 4) v.setUint32(to + k * 4, value[k]);
          else { const under = value[k] > 0 && value[k] < 1 && Math.abs(Math.round(1 / value[k]) * value[k] - 1) < 0.02 ? 0 : value[k] < 4000 ? 1e6 : 1; v.setUint32(to + k * 8, under ? Math.round(Math.abs(value[k]) * under) : 1); v.setUint32(to + k * 8 + 4, under || Math.round(1 / value[k])); }
        }
      });
    }
    return out.slice(0, end);
  }

  /* DNG: WHAT THE SENSOR SAW */

  // Every list of numbers in the file, also those inside of others
  function listsOf(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const little = b[0] === 0x49;
    const sizes = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8, 4];
    const out = [];
    const read = (at, deep) => {
      while (at && at + 2 < v.byteLength && out.length < 40) {
        const n = v.getUint16(at, little);
        const list = new Map();
        for (let i = 0; i < n && at + 14 + i * 12 <= v.byteLength; i++) {
          const p = at + 2 + i * 12;
          const [kind, many] = [v.getUint16(p + 2, little), v.getUint32(p + 4, little)];
          const from = (sizes[kind] || 1) * many > 4 ? v.getUint32(p + 8, little) : p + 8;
          list.set(v.getUint16(p, little), { kind, many, from });
        }
        const numbers = (id) => {
          const x = list.get(id);
          if (!x || x.from + (sizes[x.kind] || 1) * x.many > v.byteLength) return [];
          return Array.from({ length: Math.min(x.many, 70000) }, (_, k) => {
            const q = x.from + k * (sizes[x.kind] || 1);
            switch (x.kind) {
              case 3: return v.getUint16(q, little);
              case 4: case 9: case 13: return v.getUint32(q, little);
              case 5: return v.getUint32(q, little) / (v.getUint32(q + 4, little) || 1);
              case 8: return v.getInt16(q, little);
              case 10: return v.getInt32(q, little) / (v.getInt32(q + 4, little) || 1);
              case 11: return v.getFloat32(q, little);
              case 12: return v.getFloat64(q, little);
              default: return v.getUint8(q);
            }
          });
        };
        const one = { numbers, number: (id, other = 0) => { const x = numbers(id); return x.length ? x[0] : other; }, bytes: (id) => { const x = list.get(id); return x ? b.subarray(x.from, x.from + x.many) : null; }, has: (id) => list.has(id) };
        out.push(one);
        if (deep < 3) for (const x of numbers(0x014a)) read(x, deep + 1);
        at = v.getUint32(at + 2 + n * 12, little);
      }
    };
    read(v.getUint32(4, little), 0);
    return out;
  }

  // JPEG without any loss, as it is used inside DNG files
  function lossless(b) {
    let at = 2;
    const tables = [];
    let [h, w, parts, bits] = [0, 0, 0, 0];
    let pick = [];
    let way = 1;
    let shift = 0;
    for (;;) {
      if (b[at] !== 0xff) throw new Error('odd');
      const mark = b[at + 1];
      const size = b[at + 2] * 256 + b[at + 3];
      const p = at + 4;
      if (mark === 0xc4) {
        for (let q = p; q < at + 2 + size;) {
          const id = b[q++] & 15;
          const counts = b.subarray(q, q + 16);
          q += 16;
          const fast = new Uint16Array(65536);
          let [code, k] = [0, 0];
          for (let l = 1; l <= 16; l++) { for (let i = 0; i < counts[l - 1]; i++, k++) { const from = code << (16 - l); fast.fill((l << 8) | b[q + k], from, from + (1 << (16 - l))); code++; } code <<= 1; }
          q += k;
          tables[id] = fast;
        }
      } else if (mark === 0xc3) { bits = b[p]; h = b[p + 1] * 256 + b[p + 2]; w = b[p + 3] * 256 + b[p + 4]; parts = b[p + 5]; } else if (mark === 0xda) {
        pick = Array.from({ length: b[p] }, (_, i) => tables[b[p + 2 + i * 2] >> 4]);
        way = b[p + 1 + b[p] * 2];
        shift = b[p + 3 + b[p] * 2] & 15;
        at += 2 + size;
        break;
      } else if (mark === 0xdd) throw new Error('odd');
      at += 2 + size;
    }
    const out = new Uint16Array(w * h * parts);
    let [hold, left] = [0, 0];
    const fill = () => { while (left <= 16) { let x = at < b.length ? b[at++] : 0; if (x === 0xff) { if (b[at] === 0) at++; else { at--; x = 0; } } hold = ((hold << 8) | x) & 0xffffffff; left += 8; } };
    const wide = w * parts;
    for (let y = 0; y < h; y++) {
      const row = y * wide;
      for (let x = 0; x < wide; x++) {
        fill();
        const hit = pick[x % parts][(hold >>> (left - 16)) & 0xffff];
        left -= hit >> 8;
        const n = hit & 255;
        let d = 0;
        if (n === 16) d = 32768;
        else if (n) { fill(); d = (hold >>> (left - n)) & ((1 << n) - 1); left -= n; if (d < 1 << (n - 1)) d -= (1 << n) - 1; }
        let guess;
        const i = row + x;
        if (x < parts) guess = y ? out[i - wide] : 1 << (bits - shift - 1);
        else if (!y || way === 1) guess = out[i - parts];
        else {
          const [a, c, e] = [out[i - parts], out[i - wide], out[i - wide - parts]];
          guess = way === 2 ? c : way === 3 ? e : way === 4 ? a + c - e : way === 5 ? a + ((c - e) >> 1) : way === 6 ? c + ((a - e) >> 1) : (a + c) >> 1;
        }
        out[i] = guess + d;
      }
    }
    return { w: wide, h, data: out };
  }

  // All numbers of the sensor in one sheet
  function sensor(b, one) {
    const [w, h, many] = [one.number(256), one.number(257), one.number(277, 1)];
    const bits = one.number(258, 16);
    const packed = one.number(259, 1);
    if (![1, 7].includes(packed) || w * h * many > 3e8 || !w || !h) return null;
    const little = b[0] === 0x49;
    const tiles = one.has(324);
    const [tw, th] = tiles ? [one.number(322), one.number(323)] : [w, Math.min(h, one.number(278, h))];
    const [from, sizes] = tiles ? [one.numbers(324), one.numbers(325)] : [one.numbers(273), one.numbers(279)];
    const across = Math.ceil(w / tw);
    const out = new Uint16Array(w * h * many);
    from.forEach((at, n) => {
      const [x0, y0] = [n % across * tw, Math.floor(n / across) * th];
      const part = b.subarray(at, at + sizes[n]);
      const wide = tw * many;
      let data;
      if (packed === 7) data = lossless(part).data;
      else if (bits === 16) { data = new Uint16Array(part.length >> 1); for (let i = 0; i < data.length; i++) data[i] = little ? part[i * 2] | part[i * 2 + 1] << 8 : part[i * 2] << 8 | part[i * 2 + 1]; } else if (bits === 8) data = part;
      else {
        const row = Math.ceil(wide * bits / 8);
        const rows = Math.floor(part.length / row);
        data = new Uint16Array(wide * rows);
        for (let y = 0; y < rows; y++) for (let x = 0, p = y * row, hold = 0, left = 0; x < wide; x++) { while (left < bits) { hold = (hold << 8 | part[p++]) & 0xffffff; left += 8; } left -= bits; data[y * wide + x] = hold >> left & (1 << bits) - 1; }
      }
      const many_ = Math.min(wide, w * many - x0 * many);
      for (let y = 0; y < th && y0 + y < h && (y + 1) * wide <= data.length + wide - 1; y++) out.set(data.subarray(y * wide, y * wide + many_), (y0 + y) * w * many + x0 * many);
    });
    const line = one.numbers(0xc618); // what the numbers stand for
    if (line.length > 1) for (let i = 0; i < out.length; i++) out[i] = line[Math.min(line.length - 1, out[i])];
    return { w, h, many, data: out };
  }

  // Lenses let less light through at the sides. Phones write down how much.
  function lightMaps(bytes) {
    if (!bytes || bytes.length < 20) return [];
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const maps = [];
    let at = 4;
    for (let n = v.getUint32(0); n > 0 && at + 16 <= v.byteLength; n--) {
      const [id, size] = [v.getUint32(at), v.getUint32(at + 12)];
      const p = at + 16;
      if (id === 9 && size >= 76) {
        const u = (i) => v.getUint32(p + i * 4);
        const [rows, cols] = [u(8), u(9)];
        const f = (i) => v.getFloat64(p + 40 + i * 8);
        const layers = u(18);
        if (rows * cols * layers * 4 <= size) maps.push({ top: u(0), left: u(1), stepY: u(6) || 1, stepX: u(7) || 1, rows, cols, gapY: f(0), gapX: f(1), fromY: f(2), fromX: f(3), layers, at: (r, c) => v.getFloat32(p + 76 + (r * cols + c) * layers * 4) });
      }
      at = p + size;
    }
    return maps;
  }

  function invert([a, b, c, d, e, f, g, h, i]) {
    const k = 1 / (a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g));
    return [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map((x) => x * k);
  }
  const times = (m, n) => Array.from({ length: 9 }, (_, i) => [0, 1, 2].reduce((s, k) => s + m[Math.floor(i / 3) * 3 + k] * n[k * 3 + i % 3], 0));

  // A photo made of what the sensor saw: { w, h, data }, or null when this kind is not known here
  function develop(b, most = 24e6) {
    const lists = listsOf(b);
    const one = lists.filter((x) => [32803, 34892].includes(x.number(262))).sort((x, y) => y.number(256) * y.number(257) - x.number(256) * x.number(257))[0];
    if (!one) return null;
    const sheet = sensor(b, one);
    if (!sheet) return null;
    const first = lists[0];
    const pick = (id) => { const x = one.numbers(id); return x.length ? x : first.numbers(id); };
    const { w, h, many, data } = sheet;
    const colors = one.numbers(33422).slice(0, 4);
    const mosaic = many === 1;
    if (mosaic && (colors.length !== 4 || one.numbers(33421).join() !== '2,2' || [...colors].sort().join() !== '0,1,1,2')) return null;
    if (!mosaic && many !== 3) return null;
    const high = one.numbers(0xc61d);
    const white = (c) => high[Math.min(c, high.length - 1)] || (1 << one.number(258, 16)) - 1;
    const low = one.numbers(0xc61a);
    const [lowH, lowW] = one.numbers(0xc619).length ? one.numbers(0xc619) : [1, 1];
    const black = (x, y, c) => low[((y % lowH) * lowW + x % lowW) * many + c] || low[0] || 0;
    const neutral = pick(0xc628).length === 3 ? pick(0xc628) : [0.5, 1, 0.6];
    const gain = neutral.map((x) => neutral[1] / x);

    // From the colors of the camera to those of the screen
    const camera = pick(0xc622).length === 9 ? pick(0xc622) : pick(0xc621);
    let m = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    if (camera.length === 9) {
      const there = times(camera, [0.4124564, 0.3575761, 0.1804375, 0.2126729, 0.7151522, 0.0721750, 0.0193339, 0.1191920, 0.9503041]);
      for (let r = 0; r < 3; r++) { const s = there[r * 3] + there[r * 3 + 1] + there[r * 3 + 2]; for (let k = 0; k < 3; k++) there[r * 3 + k] /= s; }
      m = invert(there);
    }

    // The numbers from 0 to 1, as bright as each other
    const level = new Float32Array(data.length);
    const maps = mosaic ? lightMaps(one.bytes(0xc741)) : [];
    for (let y = 0; y < h; y++) {
      for (let p = 0; p < 2 * many; p++) { // dark and bright are the same for every second point
        const c = mosaic ? colors[(y & 1) * 2 + p] : p % many;
        const dark = black(mosaic ? p : Math.floor(p / many), y, mosaic ? 0 : c);
        const k = gain[c] / (white(mosaic ? 0 : c) - dark);
        for (let i = y * w * many + p, end = (y + 1) * w * many; i < end; i += 2 * many) { const v = data[i] - dark; level[i] = v > 0 ? v * k : 0; }
      }
    }
    for (const map of maps) {
      for (let y = map.top; y < h; y += map.stepY) {
        const r = Math.max(0, Math.min(map.rows - 1, map.gapY ? (y / h - map.fromY) / map.gapY : 0));
        const r0 = Math.min(Math.floor(r), Math.max(0, map.rows - 2));
        const r1 = Math.min(map.rows - 1, r0 + 1);
        for (let x = map.left; x < w; x += map.stepX) {
          const c = Math.max(0, Math.min(map.cols - 1, map.gapX ? (x / w - map.fromX) / map.gapX : 0));
          const c0 = Math.min(Math.floor(c), Math.max(0, map.cols - 2));
          const c1 = Math.min(map.cols - 1, c0 + 1);
          const [fy, fx] = [r - r0, c - c0];
          level[y * w + x] *= (map.at(r0, c0) * (1 - fx) + map.at(r0, c1) * fx) * (1 - fy) + (map.at(r1, c0) * (1 - fx) + map.at(r1, c1) * fx) * fy;
        }
      }
    }

    // The part that is meant to be seen
    const area = one.numbers(0xc68d).length === 4 ? one.numbers(0xc68d) : [0, 0, h, w];
    const [cropX, cropY] = one.numbers(0xc61f).length === 2 ? one.numbers(0xc61f).map(Math.round) : [0, 0];
    const crop = one.numbers(0xc620).length === 2 ? one.numbers(0xc620).map(Math.round) : [area[3] - area[1], area[2] - area[0]];
    const [left, top] = [area[1] + cropX, area[0] + cropY];
    const [W, H] = [Math.min(crop[0], w - left), Math.min(crop[1], h - top)];
    const half = mosaic && W * H > most;    // four points of the sensor become one
    const [ow, oh] = half ? [W >> 1, H >> 1] : [W, H];
    const rgb = new Float32Array(ow * oh * 3);
    if (!mosaic) for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) for (let k = 0; k < 3; k++) rgb[(y * ow + x) * 3 + k] = level[((y + top) * w + x + left) * 3 + k];
    else if (half) {
      for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) { const o = (y * ow + x) * 3; for (let k = 0; k < 4; k++) { const [px, py] = [left + x * 2 + (k & 1), top + y * 2 + (k >> 1)]; const c = colors[(py & 1) * 2 + (px & 1)]; rgb[o + c] += level[py * w + px] * (c === 1 ? 0.5 : 1); } }
    } else {
      // Each point has one color. The two others come from its neighbors, and how its own color changes there helps.
      const around = (x, most_) => (x < 0 ? -x : x >= most_ ? 2 * most_ - 2 - x : x);
      for (let y = 0; y < oh; y++) {
        const py = y + top;
        const [r0, r1, r2, r3, r4] = [around(py - 2, h) * w, around(py - 1, h) * w, py * w, around(py + 1, h) * w, around(py + 2, h) * w];
        const [even, odd] = [colors[(py & 1) * 2], colors[(py & 1) * 2 + 1]];
        for (let x = 0, o = y * ow * 3; x < ow; x++, o += 3) {
          const px = x + left;
          const inside = px > 1 && px < w - 2;
          const x0 = inside ? px - 2 : around(px - 2, w);
          const x1 = inside ? px - 1 : around(px - 1, w);
          const x3 = inside ? px + 1 : around(px + 1, w);
          const x4 = inside ? px + 2 : around(px + 2, w);
          const c = px & 1 ? odd : even;
          const beside = px & 1 ? even : odd;
          const own = level[r2 + px];
          const up = level[r1 + px] + level[r3 + px];
          const side = level[r2 + x1] + level[r2 + x3];
          const up2 = level[r0 + px] + level[r4 + px];
          const side2 = level[r2 + x0] + level[r2 + x4];
          const cross = level[r1 + x1] + level[r1 + x3] + level[r3 + x1] + level[r3 + x3];
          if (c !== 1) {
            rgb[o + 1] = (2 * (up + side) + 4 * own - up2 - side2) * 0.125;
            rgb[o + 2 - c] = (2 * cross + 6 * own - 1.5 * (up2 + side2)) * 0.125;
            rgb[o + c] = own;
          } else {
            rgb[o + 1] = own;
            rgb[o + beside] = (5 * own + 4 * side - cross - side2 + 0.5 * up2) * 0.125;
            rgb[o + 2 - beside] = (5 * own + 4 * up - cross - up2 + 0.5 * side2) * 0.125;
          }
        }
      }
    }

    // As bright as a photo should be: its brightest parts get close to white, but noise is not pulled up
    const counts = new Uint32Array(1024);
    let seen = 0;
    for (let i = 1; i < rgb.length; i += 3 * 7) { counts[Math.max(0, Math.min(1023, Math.round(Math.sqrt(Math.max(0, rgb[i - 1], rgb[i], rgb[i + 1])) * 700)))]++; seen++; }
    let [k, sum] = [1023, 0];
    while (k > 1 && (sum += counts[k]) < seen * 0.01) k--;
    const wanted = 2 ** Math.max(0, Math.min(3, (first.number(0xc62a) || 0)));
    const bright = Math.max(wanted, Math.min(6, 0.92 / (k / 700) ** 2));
    const curve = new Uint8Array(4097);
    for (let i = 0; i <= 4096; i++) {
      const x = i / 1024;                   // up to 4
      const soft = x < 0.7 ? x : 0.7 + 0.3 * (1 - Math.exp(-(x - 0.7) / 0.3));
      const web = soft <= 0.0031308 ? soft * 12.92 : 1.055 * soft ** (1 / 2.4) - 0.055;
      curve[i] = Math.max(0, Math.min(255, (web + 0.16 * web * (1 - web) * (2 * web - 1) * 2) * 255 + 0.5)); // a little more contrast
    }
    const out = new Uint8ClampedArray(ow * oh * 4);
    const k_ = bright * 1024;
    for (let i = 0, o = 0; i < rgb.length; i += 3, o += 4) {
      const r = rgb[i] > 1 ? 1 : rgb[i];      // full is full: no pink skies
      const g = rgb[i + 1] > 1 ? 1 : rgb[i + 1];
      const bl = rgb[i + 2] > 1 ? 1 : rgb[i + 2];
      const a = (m[0] * r + m[1] * g + m[2] * bl) * k_;
      const c = (m[3] * r + m[4] * g + m[5] * bl) * k_;
      const e = (m[6] * r + m[7] * g + m[8] * bl) * k_;
      out[o] = curve[a < 0 ? 0 : a > 4096 ? 4096 : a | 0];
      out[o + 1] = curve[c < 0 ? 0 : c > 4096 ? 4096 : c | 0];
      out[o + 2] = curve[e < 0 ? 0 : e > 4096 ? 4096 : e | 0];
      out[o + 3] = 255;
    }
    return { w: ow, h: oh, data: out };
  }

  /* WHAT THE WORKER ASKS FOR */

  // { jpeg: bytes of a whole photo } or { made: { w, h, data }, way }, and { exif }: its details
  function open(b, side = 0) {
    const jpeg = bestJpeg(b, side);
    const { tags, own, inside } = tagsOf(b, jpeg);
    const dng = Array.isArray((tags[0xc612] || {}).value);
    if (dng && !(side && jpeg && Math.max(jpeg.w, jpeg.h) >= side)) {
      const sides = listsOf(b).filter((x) => [32803, 34892].includes(x.number(262))).map((x) => Math.max(x.number(256), x.number(257)));
      const wide = Math.max(0, ...sides);
      if (!jpeg || Math.max(jpeg.w, jpeg.h) < wide * MIN_SHARE) {
        let made = null;
        try { made = develop(b); } catch (err) { /* the small one then */ }
        if (made) return { made, way: wayOf(tags), exif: shortList(tags, 1) };
      }
    }
    if (!jpeg) throw new Error('no photo inside');
    const photo = b.subarray(jpeg.at, jpeg.end);
    if (own && inside[0x0112]) return { jpeg: photo, whole: true, exif: shortList(tags, wayOf(inside)), w: jpeg.w, h: jpeg.h };
    // Which way is up stands only around it
    return { jpeg: photo, whole: false, exif: shortList(tags, wayOf(tags)), w: jpeg.w, h: jpeg.h };
  }

  // The photo with a list of details put in front. It is not touched itself, so it stays exactly as good.
  function withList(jpeg, exif) {
    const size = exif.length + 8;
    return [new Uint8Array([0xff, 0xd8, 0xff, 0xe1, size >> 8, size & 255, 0x45, 0x78, 0x69, 0x66, 0, 0]), exif, jpeg.subarray(2)];
  }

  return { open, withList };
})();
