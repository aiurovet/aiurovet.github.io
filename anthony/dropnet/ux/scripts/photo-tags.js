/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* Reads the hidden details in a photo (Exif). For details.js and for develop-worker.js. */

'use strict';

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
