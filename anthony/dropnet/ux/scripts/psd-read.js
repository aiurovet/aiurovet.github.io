/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

/* Reads Photoshop files (PSD and PSB), puts their layers together and writes them back. Runs inside develop-worker.js. */

'use strict';

const psdFile = (() => {
  const LONG = new Set(['LMsk', 'Lr16', 'Lr32', 'Layr', 'Mt16', 'Mt32', 'Mtrn', 'Alph', 'FMsk', 'lnk2', 'FEid', 'FXid', 'PxSD']); // these have long sizes in a PSB
  const CHANGES = new Set(['levl', 'curv', 'brit', 'blnc', 'hue ', 'hue2', 'selc', 'mixr', 'grdm', 'phfl', 'expA', 'vibA', 'blwh', 'CgEd', 'nvrt', 'post', 'thrs', 'clrL']);
  const MODES = { 0: 'Bitmap', 1: 'Gray', 2: 'Indexed', 3: 'RGB', 4: 'CMYK', 7: 'CMYK', 8: 'Gray', 9: 'Lab' };
  const BAD = () => new Error('not a Photoshop file');

  /* SMALL HELPERS */

  function reader(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const r = {
      at: 0,
      u8: () => v.getUint8(r.at++),
      u16: () => { r.at += 2; return v.getUint16(r.at - 2); },
      i16: () => { r.at += 2; return v.getInt16(r.at - 2); },
      u32: () => { r.at += 4; return v.getUint32(r.at - 4); },
      i32: () => { r.at += 4; return v.getInt32(r.at - 4); },
      size: (long) => (long ? r.u32() * 2 ** 32 + r.u32() : r.u32()),
      text: (n) => { r.at += n; return String.fromCharCode(...b.subarray(r.at - n, r.at)); },
    };
    return r;
  }

  // Everything that can be unpacked, even when something odd follows it
  async function inflate(bytes, length) {
    const out = new Uint8Array(length);
    const from = new Response(bytes).body.pipeThrough(new DecompressionStream('deflate')).getReader();
    let at = 0;
    try {
      while (at < length) {
        const { done, value } = await from.read();
        if (done) break;
        out.set(value.subarray(0, length - at), at);
        at += value.length;
      }
    } catch (err) { if (!at) throw err; }
    from.cancel().catch(() => {});
    return out;
  }

  function unpackRow(b, at, end, out, to, length) {
    const stop = to + length;
    while (at < end && to < stop) {
      const n = b[at++];
      if (n < 128) { for (let i = 0; i <= n && to < stop; i++) out[to++] = b[at++]; } else if (n > 128) { out.fill(b[at++], to, Math.min(stop, to + 257 - n)); to += 257 - n; }
    }
  }

  function packRow(row, out) {
    let i = 0;
    while (i < row.length) {
      let n = 1;
      while (n < 128 && i + n < row.length && row[i + n] === row[i]) n++;
      if (n > 2) { out.push(257 - n, row[i]); i += n; continue; }
      let j = i;
      while (j < row.length && j - i < 128 && !(j + 2 < row.length && row[j] === row[j + 1] && row[j] === row[j + 2])) j++;
      out.push(j - i - 1);
      for (; i < j; i++) out.push(row[i]);
    }
  }

  // One channel as bytes, whatever was written down. `way`: 0 as it is, 1 runs, 2 zip, 3 zip with differences.
  async function plane(doc, way, at, end, w, h, sizes) {
    const { b, depth } = doc;
    const wide = depth === 1 ? Math.ceil(w / 8) : w * depth / 8;
    let raw = new Uint8Array(wide * h);
    if (way === 0) raw.set(b.subarray(at, Math.min(end, at + raw.length)));
    else if (way === 1) {
      let lengths = sizes;
      if (!lengths) { const r = reader(b); r.at = at; lengths = Array.from({ length: h }, () => (doc.large ? r.u32() : r.u16())); at = r.at; }
      for (let y = 0; y < h; y++) { unpackRow(b, at, Math.min(b.length, at + lengths[y]), raw, y * wide, wide); at += lengths[y]; }
    } else raw = await inflate(b.subarray(at, end), raw.length);
    if (way === 3) {
      for (let y = 0; y < h; y++) {
        const o = y * wide;
        if (depth === 16) {
          for (let x = 2; x < wide; x += 2) { const s = raw[o + x - 2] * 256 + raw[o + x - 1] + raw[o + x] * 256 + raw[o + x + 1]; raw[o + x] = s >> 8; raw[o + x + 1] = s; }
        } else for (let x = 1; x < wide; x++) raw[o + x] += raw[o + x - 1];
        if (depth === 32) { // the first bytes of all numbers, then all the second ones and so on
          const row = raw.slice(o, o + wide);
          for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) raw[o + x * 4 + k] = row[x + k * w];
        }
      }
    }
    if (depth === 8) return raw;
    const out = new Uint8Array(w * h);
    if (depth === 1) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[y * w + x] = raw[y * wide + (x >> 3)] & (128 >> (x & 7)) ? 0 : 255;
    else if (depth === 16) for (let i = 0; i < out.length; i++) out[i] = (raw[i * 2] * 256 + raw[i * 2 + 1]) / 257 + 0.5;
    else {
      const v = new DataView(raw.buffer);
      for (let i = 0; i < out.length; i++) out[i] = tone(v.getFloat32(i * 4)) * 255 + 0.5;
      out.linear = v;
    }
    return out;
  }

  const tone = (x) => (x <= 0.0031308 ? Math.max(0, x) * 12.92 : Math.min(1, 1.055 * x ** (1 / 2.4) - 0.055));

  /* COLORS */

  // What the inks of a printer look like on paper, alone and on top of each other: c, m, y, k.
  const INKS = [[255, 255, 255], [0, 174, 239], [236, 0, 140], [46, 49, 146], [255, 242, 0], [0, 166, 81], [237, 28, 36], [54, 54, 57], [35, 31, 32], [0, 20, 28], [30, 0, 12], [8, 4, 18], [28, 26, 0], [0, 18, 8], [26, 4, 0], [0, 0, 0]];
  function fromInk(c, m, y, k, out, at) {
    let [r, g, b] = [0, 0, 0];
    for (let i = 0; i < 16; i++) {
      const share = (i & 1 ? c : 1 - c) * (i & 2 ? m : 1 - m) * (i & 4 ? y : 1 - y) * (i & 8 ? k : 1 - k);
      if (!share) continue;
      r += share * INKS[i][0];
      g += share * INKS[i][1];
      b += share * INKS[i][2];
    }
    out[at] = r + 0.5;
    out[at + 1] = g + 0.5;
    out[at + 2] = b + 0.5;
  }

  function fromLab(l, a, b, out, at) {
    const y = (l + 16) / 116;
    const back = (x) => (x ** 3 > 0.008856 ? x ** 3 : (x - 16 / 116) / 7.787);
    const [X, Y, Z] = [0.9642 * back(y + a / 500), back(y), 0.8249 * back(y - b / 200)];
    out[at] = tone(3.1339 * X - 1.6169 * Y - 0.4906 * Z) * 255 + 0.5;
    out[at + 1] = tone(-0.9788 * X + 1.9161 * Y + 0.0335 * Z) * 255 + 0.5;
    out[at + 2] = tone(0.0719 * X - 0.2290 * Y + 1.4052 * Z) * 255 + 0.5;
  }

  // Channels to red, green, blue and how solid it is
  function mixed(doc, planes, alpha, n) {
    const out = new Uint8ClampedArray(n * 4);
    const [p, q, s, u] = planes;
    const none = new Uint8Array(0);
    const kind = MODES[doc.mode];
    if (kind === 'CMYK') {
      let was = -1;
      const k = u || none;
      for (let i = 0, o = 0; i < n; i++, o += 4) {
        const key = ((p[i] << 24) | (q[i] << 16) | (s[i] << 8) | (u ? k[i] : 255)) >>> 0;
        if (key === was) { out[o] = out[o - 4]; out[o + 1] = out[o - 3]; out[o + 2] = out[o - 2]; } else fromInk(1 - p[i] / 255, 1 - q[i] / 255, 1 - s[i] / 255, u ? 1 - k[i] / 255 : 0, out, o);
        was = key;
      }
    } else if (kind === 'Lab') for (let i = 0; i < n; i++) fromLab(p[i] / 2.55, q[i] - 128, s[i] - 128, out, i * 4);
    else if (kind === 'Indexed') for (let i = 0, o = 0; i < n; i++, o += 4) { out[o] = doc.colors[p[i]]; out[o + 1] = doc.colors[256 + p[i]]; out[o + 2] = doc.colors[512 + p[i]]; }
    else for (let i = 0, o = 0; i < n; i++, o += 4) { out[o] = p[i]; out[o + 1] = q ? q[i] : p[i]; out[o + 2] = s ? s[i] : p[i]; }
    if (kind === 'Indexed' && doc.clearColor >= 0 && !alpha) for (let i = 0; i < n; i++) out[i * 4 + 3] = p[i] === doc.clearColor ? 0 : 255;
    else for (let i = 0; i < n; i++) out[i * 4 + 3] = alpha ? alpha[i] : 255;
    return out;
  }

  const MAIN = { Bitmap: 1, Gray: 1, Indexed: 1, RGB: 3, Lab: 3, CMYK: 4 };
  const mainOf = (doc) => Math.min(MAIN[MODES[doc.mode]], doc.channels);

  // The colors of a camera or a screen with more of them (Adobe RGB, Display P3 and so on) in those of the web
  function toWeb(profile) {
    try {
      const v = new DataView(profile.buffer, profile.byteOffset, profile.byteLength);
      const tags = {};
      for (let i = 0; i < v.getUint32(128); i++) tags[v.getUint32(132 + i * 12)] = v.getUint32(136 + i * 12);
      const tag = (s) => tags[[...s].reduce((a, c) => a * 256 + c.charCodeAt(0), 0)];
      const s15 = (at) => v.getInt32(at) / 65536;
      const xyz = ['rXYZ', 'gXYZ', 'bXYZ'].map((x) => [0, 1, 2].map((k) => s15(tag(x) + 8 + k * 4)));
      const curves = ['rTRC', 'gTRC', 'bTRC'].map((x) => {
        const at = tag(x);
        let f;
        if (v.getUint32(at) === 0x70617261) {
          const kind = v.getUint16(at + 8);
          const p = Array.from({ length: [1, 3, 4, 5, 7][kind] }, (_, i) => s15(at + 12 + i * 4));
          const [g, a = 1, b = 0, c = 0, d = kind === 1 || kind === 2 ? -b / a : 0, e = 0, h = 0] = p;
          if (kind === 2) f = (x_) => (x_ >= -b / a ? (a * x_ + b) ** g + c : c);
          else if (kind === 1) f = (x_) => (x_ >= d ? (a * x_ + b) ** g : 0);
          else f = (x_) => (x_ >= d ? (a * x_ + b) ** g + e : c * x_ + h);
        } else {
          const n = v.getUint32(at + 8);
          if (n < 2) { const g = n ? v.getUint16(at + 12) / 256 : 1; f = (x_) => x_ ** g; } else f = (x_) => { const q = x_ * (n - 1); const i = Math.min(n - 2, Math.floor(q)); const a = v.getUint16(at + 12 + i * 2); return (a + (v.getUint16(at + 14 + i * 2) - a) * (q - i)) / 65535; };
        }
        return Float32Array.from({ length: 256 }, (_, i) => f(i / 255));
      });
      const back = [[3.1339, -1.6169, -0.4906], [-0.9788, 1.9161, 0.0335], [0.0719, -0.2290, 1.4052]];
      const m = back.map((row) => xyz.map((c) => row[0] * c[0] + row[1] * c[1] + row[2] * c[2]));
      const out = new Uint8Array(4097);
      for (let i = 0; i <= 4096; i++) out[i] = tone(i / 4096) * 255 + 0.5;
      const one = (r, g, b) => { const c = [curves[0][r], curves[1][g], curves[2][b]]; return m.map((row) => out[Math.max(0, Math.min(4096, Math.round((row[0] * c[0] + row[1] * c[1] + row[2] * c[2]) * 4096)))]); };
      if ([[200, 60, 60], [60, 200, 60], [60, 60, 200], [128, 128, 128]].every((c) => one(...c).every((x, i) => Math.abs(x - c[i]) < 5))) return null; // the same already
      return (d) => {
        for (let i = 0; i < d.length; i += 4) {
          const [r, g, b] = [curves[0][d[i]], curves[1][d[i + 1]], curves[2][d[i + 2]]];
          for (let k = 0; k < 3; k++) d[i + k] = out[Math.max(0, Math.min(4096, (m[k][0] * r + m[k][1] * g + m[k][2] * b) * 4096 + 0.5)) | 0];
        }
      };
    } catch (err) { return null; }
  }

  /* READING */

  function open(b) {
    const r = reader(b);
    if (b.length < 40 || r.text(4) !== '8BPS') throw BAD();
    const version = r.u16();
    if (version !== 1 && version !== 2) throw BAD();
    r.at += 6;
    const doc = { b, large: version === 2, channels: r.u16(), h: r.u32(), w: r.u32(), depth: r.u16(), mode: r.u16(), layers: [], clearColor: -1, real: true, profile: null, light: 120, lightUp: 30, patterns: new Map(), ownAlpha: false };
    if (!MODES[doc.mode] || ![1, 8, 16, 32].includes(doc.depth) || !doc.w || !doc.h || !doc.channels) throw BAD();
    let n = r.u32();
    doc.colors = b.subarray(r.at, r.at + 768);
    r.at += n;
    n = r.u32();
    const end = r.at + n;
    while (r.at + 12 <= end) {
      if (!/^(8BIM|MeSa|AgHg|PHUT|DCSR)$/.test(r.text(4))) break;
      const id = r.u16();
      const name = r.u8();
      r.at += name + (name % 2 ? 0 : 1);
      const size = r.u32();
      if (id === 1037 && size >= 4) doc.light = new DataView(b.buffer, b.byteOffset + r.at, 4).getInt32(0);
      if (id === 1049 && size >= 4) doc.lightUp = new DataView(b.buffer, b.byteOffset + r.at, 4).getInt32(0);
      if (id === 1039) doc.profile = b.subarray(r.at, r.at + size);
      if (id === 1047 && size >= 2) doc.clearColor = b[r.at] * 256 + b[r.at + 1];
      if (id === 1057 && size >= 5) { doc.realAt = r.at + 4; doc.real = !!b[r.at + 4]; }
      r.at += size + size % 2;
    }
    r.at = end;
    n = r.size(doc.large);
    const over = r.at + n;
    if (n) {
      try {
        const size = r.size(doc.large);
        const next = r.at + size;
        if (size) records(doc, r);
        r.at = next;
        if (r.at + 4 <= over) { r.at += r.u32(); blocks(doc, r, over, (key, at, len) => { if (/^(Lr16|Lr32|Layr)$/.test(key) && len && !doc.layers.length) { const s = reader(b); s.at = at; records(doc, s); } if (/^Pat[t23]$/.test(key)) for (const [id, x] of psdEffects.patternsIn(b, at, len, { unpackRow, mixed })) doc.patterns.set(id, x); if (key === 'Mt16' || key === 'Mt32' || key === 'Mtrn') doc.ownAlpha = true; }, 4); }
      } catch (err) { if (!(err instanceof RangeError)) throw err; }
    }
    doc.dataAt = over;
    tree(doc);
    return doc;
  }

  function blocks(doc, r, end, found, even = 2) {
    while (r.at + 12 <= end) {
      const sign = r.text(4);
      if (sign !== '8BIM' && sign !== '8B64') { r.at -= 3; continue; } // some programs leave gaps
      const key = r.text(4);
      const size = r.size(doc.large && (sign === '8B64' || LONG.has(key)));
      if (r.at + size > end + 4) return;
      found(key, r.at, size);
      r.at += size + (even === 4 ? (4 - size % 4) % 4 : size % 2);
    }
  }

  function records(doc, r) {
    const { b } = doc;
    let many = r.i16();
    if (many < 0) { doc.ownAlpha = true; many = -many; }
    for (let i = 0; i < many; i++) {
      const [top, left, bottom, right] = [r.i32(), r.i32(), r.i32(), r.i32()];
      const one = { i, x: left, y: top, w: Math.max(0, right - left), h: Math.max(0, bottom - top), parts: [], name: '', mask: null, group: 0, fill: 255, kind: 'picture', fx: false, color: null, blend: 'norm' };
      for (let k = r.u16(); k > 0; k--) one.parts.push({ id: r.i16(), size: r.size(doc.large) });
      if (!/^8B/.test(r.text(4))) throw BAD();
      one.blend = r.text(4);
      one.opacityAt = r.at;
      one.opacity = r.u8();
      one.clip = !!r.u8();
      one.flagsAt = r.at;
      one.hidden = !!(r.u8() & 2);
      r.at++;
      const end = r.u32() + r.at;
      let n = r.u32();
      const next = r.at + n;
      if (n >= 18) {
        const [t, l, d, e] = [r.i32(), r.i32(), r.i32(), r.i32()];
        one.mask = { x: l, y: t, w: Math.max(0, e - l), h: Math.max(0, d - t), rest: r.u8(), flags: r.u8(), thick: 255, soft: 0, lineThick: 255 };
        if (one.mask.flags & 16) {
          const has = r.u8();
          if (has & 1) one.mask.thick = r.u8();
          if (has & 2) { one.mask.soft = new DataView(b.buffer, b.byteOffset + r.at, 8).getFloat64(0); r.at += 8; }
          if (has & 4) one.mask.lineThick = r.u8();
          if (has & 8) one.mask.lineSoft = new DataView(b.buffer, b.byteOffset + r.at, 8).getFloat64(0);
        }
      }
      r.at = next;
      n = r.u32();
      r.at += n;
      n = r.u8();
      one.name = new TextDecoder('windows-1252').decode(b.subarray(r.at, r.at + n));
      r.at += n + (3 - n % 4);
      blocks(doc, r, end, (key, at, size) => {
        const s = reader(b);
        s.at = at;
        if (key === 'luni') { const len = s.u32(); let name = ''; for (let k = 0; k < len && s.at < at + size; k++) name += String.fromCharCode(s.u16()); one.name = name.replace(/\0+$/, ''); } else if (key === 'lsct' || key === 'lsdk') { one.group = s.u32(); if (size >= 12) { s.at += 4; one.blend = s.text(4); } } else if (key === 'iOpa') one.fill = s.u8();
        else if (key === 'TySh' || key === 'tySh') one.kind = 'text';
        else if (key === 'SoLd' || key === 'PlLd' || key === 'SoLE') one.kind = 'smart';
        else if (CHANGES.has(key)) { one.kind = 'change'; if (!one.change || key === 'CgEd') one.change = { key, bytes: b.subarray(at, at + size) }; }
        else if (key === 'SoCo') { one.kind = 'fill'; one.color = plainColor(b.subarray(at, at + size)); } else if (key === 'GdFl' || key === 'PtFl') { one.kind = 'pattern'; try { one.ink = { key, set: psdEffects.listIn(b.subarray(at, at + size), 4) }; } catch (err) { /* nothing to paint with */ } }
        else if (key === 'vscg') { one.kind = 'fill'; one.color = one.color || plainColor(b.subarray(at, at + size)); }
        else if (key === 'vmsk' || key === 'vsms') one.shape = b.subarray(at, at + size);
        else if (key === 'lfx2' ? !one.effects : key === 'lmfx' || key === 'lfxs') one.effects = psdEffects.read(b.subarray(at, at + size), key !== 'lfx2');
        else if (key === 'artb' || key === 'artd') { try { one.board = psdEffects.listIn(b.subarray(at, at + size), 4); } catch (err) { /* a group then */ } }
        else if (key === 'clbl') one.apart = !b[at];
        else if (key === 'infx') one.baked = !!b[at];
        else if (key === 'tsly') one.shapes = !!b[at];
        else if (key === 'fxrp' && size >= 16) { const v = new DataView(b.buffer, b.byteOffset + at, 16); one.fixed = [v.getFloat64(0), v.getFloat64(8)]; }
      });
      if (one.effects && !one.effects.list.length) one.effects = null;
      one.fx = !!one.effects;
      r.at = end;
      doc.layers.push(one);
    }
    for (const one of doc.layers) for (const part of one.parts) { part.at = r.at; r.at += part.size; }
  }

  const findText = (b, text, from = 0) => { outer: for (let i = b.indexOf(text.charCodeAt(0), from); i >= 0; i = b.indexOf(text.charCodeAt(0), i + 1)) { for (let k = 1; k < text.length; k++) if (b[i + k] !== text.charCodeAt(k)) continue outer; return i; } return -1; };

  function plainColor(b) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const number = (key) => { const at = findText(b, key + 'doub'); return at < 0 ? null : v.getFloat64(at + 8); };
    const rgb = ['Rd  ', 'Grn ', 'Bl  '].map(number);
    if (rgb.every((x) => x !== null)) return rgb;
    const gray = number('Gry ');
    if (gray !== null) return [255 - gray * 2.55, 255 - gray * 2.55, 255 - gray * 2.55];
    const ink = ['Cyn ', 'Mgnt', 'Ylw ', 'Blck'].map(number);
    if (ink.every((x) => x !== null)) { const out = []; fromInk(...ink.map((x) => x / 100), out, 0); return out; }
    return null;
  }

  // Groups come as two records, from the bottom to the top: where it ends, and then the folder itself.
  function tree(doc) {
    const root = { children: [] };
    const open_ = [root];
    for (const one of doc.layers) {
      if (one.group === 3) { open_.push({ children: [] }); continue; }
      if (one.group === 1 || one.group === 2) { const box = open_.length > 1 ? open_.pop() : { children: [] }; one.children = box.children; one.kind = 'group'; }
      open_[open_.length - 1].children.push(one);
    }
    while (open_.length > 1) { const box = open_.pop(); open_[open_.length - 1].children.push(...box.children); } // broken groups
    doc.tree = root.children;
  }

  /* THE PICTURE THAT PHOTOSHOP PUT IN THE FILE */

  async function planes(doc) {
    const r = reader(doc.b);
    r.at = doc.dataAt;
    if (r.at + 2 > doc.b.length) return null;
    const way = r.u16();
    const n = doc.w * doc.h;
    const wide = doc.depth === 1 ? Math.ceil(doc.w / 8) : doc.w * doc.depth / 8;
    const out = [];
    if (way === 1) {
      const sizes = Array.from({ length: doc.channels * doc.h }, () => (doc.large ? r.u32() : r.u16()));
      for (let c = 0; c < doc.channels; c++) {
        const own = sizes.slice(c * doc.h, (c + 1) * doc.h);
        const size = own.reduce((a, x) => a + x, 0);
        out.push(await plane(doc, 1, r.at, r.at + size, doc.w, doc.h, own));
        r.at += size;
      }
    } else if (way === 0) for (let c = 0; c < doc.channels; c++) { if (r.at >= doc.b.length) return null; out.push(await plane(doc, 0, r.at, doc.b.length, doc.w, doc.h)); r.at += wide * doc.h; }
    else { // all channels in one
      const all = await inflate(doc.b.subarray(r.at), wide * doc.h * doc.channels);
      for (let c = 0; c < doc.channels; c++) out.push(await plane({ ...doc, b: way === 3 ? undoDifferences(all.subarray(c * wide * doc.h, (c + 1) * wide * doc.h), doc, wide) : all.subarray(c * wide * doc.h, (c + 1) * wide * doc.h) }, 0, 0, wide * doc.h, doc.w, doc.h));
    }
    return n && out;
  }

  function undoDifferences(raw, doc, wide) {
    const out = raw.slice();
    for (let y = 0; y < doc.h; y++) {
      const o = y * wide;
      if (doc.depth === 16) for (let x = 2; x < wide; x += 2) { const s = out[o + x - 2] * 256 + out[o + x - 1] + out[o + x] * 256 + out[o + x + 1]; out[o + x] = s >> 8; out[o + x + 1] = s; } else for (let x = 1; x < wide; x++) out[o + x] += out[o + x - 1];
    }
    return out;
  }

  // As it was saved, or null when the file has none
  async function merged(doc) {
    if (!doc.real && doc.tree.length) return null;
    const all = await planes(doc).catch(() => null);
    if (!all) return null;
    const main = mainOf(doc);
    const alpha = doc.ownAlpha && all.length > main ? all[main] : null;
    const data = mixed(doc, all.slice(0, main), alpha, doc.w * doc.h);
    if (alpha) { // it was put on white
      for (let i = 0; i < data.length; i += 4) { const a = data[i + 3]; if (a && a < 255) for (let k = 0; k < 3; k++) data[i + k] = (data[i + k] - 255 + a) * 255 / a; }
    }
    return { x: 0, y: 0, w: doc.w, h: doc.h, data, planes: all };
  }

  const smaller = (one, s) => {
    if (s === 1) return one;
    const [x0, y0] = [Math.floor(one.x / s), Math.floor(one.y / s)];
    const [w, h] = [Math.ceil((one.x + one.w) / s) - x0, Math.ceil((one.y + one.h) / s) - y0];
    const sum = new Uint32Array(w * h * 4);
    const { data } = one;
    for (let y = 0, i = 0; y < one.h; y++) {
      const row = (Math.floor((one.y + y) / s) - y0) * w;
      for (let x = 0; x < one.w; x++, i += 4) {
        const a = data[i + 3];
        if (!a) continue;
        const o = (row + Math.floor((one.x + x) / s) - x0) * 4;
        sum[o] += data[i] * a;
        sum[o + 1] += data[i + 1] * a;
        sum[o + 2] += data[i + 2] * a;
        sum[o + 3] += a;
      }
    }
    const out = new Uint8ClampedArray(w * h * 4);
    for (let o = 0; o < sum.length; o += 4) {
      const a = sum[o + 3];
      if (!a) continue;
      out[o] = sum[o] / a;
      out[o + 1] = sum[o + 1] / a;
      out[o + 2] = sum[o + 2] / a;
      out[o + 3] = a / (s * s);
    }
    return { x: x0, y: y0, w, h, data: out };
  };

  /* LAYERS */

  // The pixels of a layer inside the picture, with its mask, `s` times smaller. Null: it has none.
  async function pixels(doc, one, s = 1) {
    if (one.kind === 'group' || one.kind === 'change') return null;
    const part = (id) => one.parts.find((x) => x.id === id);
    let [x, y, w, h] = [one.x, one.y, one.w, one.h];
    let data;
    let cover_ = null;
    const load = async (p, pw, ph) => (p && p.size > 2 ? plane(doc, doc.b[p.at] * 256 + doc.b[p.at + 1], p.at + 2, p.at + p.size, pw, ph) : null);
    if (w && h && w * h < 4e8) {
      const main = mainOf(doc);
      const all = [];
      for (let c = 0; c < main; c++) all.push(await load(part(c), w, h) || new Uint8Array(w * h));
      data = mixed(doc, all, await load(part(-1), w, h), w * h);
      if (one.shape && one.kind !== 'fill' && one.kind !== 'pattern' && !(one.mask && one.mask.flags & 8)) cutShape(doc, one, data, x, y, w, h);
    } else if (one.color || one.ink) {
      [x, y, w, h] = [0, 0, doc.w, doc.h];
      data = new Uint8ClampedArray(w * h * 4);
      if (one.color) for (let i = 0; i < data.length; i += 4) { data[i] = one.color[0]; data[i + 1] = one.color[1]; data[i + 2] = one.color[2]; data[i + 3] = 255; }
      let box = { x: 0, y: 0, w, h };
      if (one.shape) {
        const cover = one.color ? data : new Uint8ClampedArray(data.length).fill(255);
        cutShape(doc, one, cover, 0, 0, w, h);
        if (one.ink) { box = boundsOf({ x: 0, y: 0, w, h, data: cover }); for (let i = 3; i < data.length; i += 4) data[i] = cover[i]; }
      } else if (one.ink) for (let i = 3; i < data.length; i += 4) data[i] = 255;
      if (one.ink) {
        const { set } = one.ink;
        const color = one.ink.key === 'GdFl' ? psdEffects.gradientInk(set, set.Algn === false ? { x: 0, y: 0, w, h } : box, 1, fromInk) : psdEffects.patternInk(set, box, 1, doc, one.fixed);
        if (!color) return null;
        const c = [0, 0, 0, 0];
        cover_ = data.slice();
        for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 4) { if (!data[i + 3]) continue; color(k, j, c); data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] *= c[3]; }
      }
    } else return null;
    if (data && !cover_ && one.ink && one.shape && one.effects) { cover_ = new Uint8ClampedArray(w * h * 4).fill(255); cutShape(doc, one, cover_, x, y, w, h); }
    const m = one.mask;
    const own = part(-2);
    // (8: Photoshop made this one of everything that hides the layer. The pixels of a shape may have it already.)
    const twice = m && m.flags & 8 && one.kind === 'fill' && m.x === one.x && m.y === one.y && m.w === one.w && m.h === one.h;
    if (m && !(m.flags & 2) && own && !twice) {
      const at = await maskOf(doc, m.flags & 8 ? { ...m, thick: part(-3) ? 255 : m.lineThick, soft: 0 } : m, own);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = at(x + i, y + j); if (v < 1) { const o = (j * w + i) * 4 + 3; data[o] *= v; if (cover_) cover_[o] *= v; } }
    }
    const out = smaller({ x, y, w, h, data }, s);
    if (cover_) out.cover = smaller({ x, y, w, h, data: cover_ }, s);
    return out;
  }

  // How much of a place a mask lets through, from 0 to 1
  async function maskOf(doc, m, part) {
    let { x, y, w, h } = m;
    let cover = w && h && part.size > 2 ? await plane(doc, doc.b[part.at] * 256 + doc.b[part.at + 1], part.at + 2, part.at + part.size, w, h) : null;
    const soft = Math.min(250, m.soft);
    if (cover && soft >= 0.5 && x <= 0 && y <= 0 && x + w >= doc.w && y + h >= doc.h) cover = psdEffects.blurred(Float32Array.from(cover), w, h, soft);
    else if (cover && soft >= 0.5) { // three times the middle of its neighbors is soft enough
      const room = Math.ceil(soft * 2.5);
      const [W, H] = [w + room * 2, h + room * 2];
      let now = new Float32Array(W * H).fill(m.rest);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) now[(j + room) * W + i + room] = cover[j * w + i];
      const k = Math.max(1, Math.round((Math.sqrt(4 * soft * soft + 1) - 1) / 2));
      for (const [many, step, lines, jump] of [[W, 1, H, W], [H, W, W, 1]]) {
        for (let turn = 0; turn < 3; turn++) {
          const next = new Float32Array(W * H);
          for (let l = 0; l < lines; l++) {
            const o = l * jump;
            let sum = m.rest * (k + 1);
            for (let i = 0; i < k; i++) sum += i < many ? now[o + i * step] : m.rest;
            for (let i = 0; i < many; i++) {
              sum += (i + k < many ? now[o + (i + k) * step] : m.rest) - (i - k - 1 >= 0 ? now[o + (i - k - 1) * step] : m.rest);
              next[o + i * step] = sum / (2 * k + 1);
            }
          }
          now = next;
        }
      }
      [cover, x, y, w, h] = [now, x - room, y - room, W, H];
    }
    return (px, py) => {
      const [i, j] = [px - x, py - y];
      const v = cover && i >= 0 && j >= 0 && i < w && j < h ? cover[j * w + i] : m.rest;
      return 1 - (1 - v / 255) * m.thick / 255;
    };
  }

  // What is outside of a shape of lines and curves goes
  function cutShape(doc, { shape: b, mask }, data, x, y, w, h) {
    if (typeof OffscreenCanvas === 'undefined') return;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const flags = v.getUint32(4);
    if (flags & 4) return;
    const ctx = new OffscreenCanvas(w, h).getContext('2d');
    ctx.translate(-x, -y);
    const spot = (at) => [v.getInt32(at + 4) / 2 ** 24 * doc.w, v.getInt32(at) / 2 ** 24 * doc.h];
    const paths = [];                       // { how, lines: [{ closed, knots }] }
    for (let at = 8; at + 26 <= b.length; at += 26) {
      const kind = v.getUint16(at);
      if (kind === 0 || kind === 3) {
        const how = v.getInt16(at + 4);
        if (how >= 0 || !paths.length) paths.push({ how: Math.max(0, how), lines: [] });
        paths[paths.length - 1].lines.push({ closed: kind === 0, knots: [] });
      } else if ([1, 2, 4, 5].includes(kind) && paths.length) paths[paths.length - 1].lines.slice(-1)[0].knots.push([spot(at + 2), spot(at + 10), spot(at + 18)]);
    }
    if (paths.length && paths[0].how === 2) ctx.fillRect(x, y, w, h);
    paths.forEach(({ how, lines }, i) => {
      ctx.globalCompositeOperation = (i ? ['xor', 'source-over', 'destination-out', 'destination-in'] : ['source-over', 'source-over', 'destination-out', 'source-over'])[how];
      ctx.beginPath();
      for (const { closed, knots } of lines) {
        if (!knots.length) continue;
        ctx.moveTo(...knots[0][1]);
        for (let k = 1; k <= knots.length - (closed ? 0 : 1); k++) { const [a, c] = [knots[k - 1], knots[k % knots.length]]; ctx.bezierCurveTo(...a[2], ...c[0], ...c[1]); }
        if (closed) ctx.closePath();
      }
      ctx.fill('evenodd');
    });
    const cover = ctx.getImageData(0, 0, w, h).data;
    const thick = mask ? mask.lineThick : 255;
    if (mask && mask.lineSoft >= 0.5) {
      let line = new Float32Array(w * h);
      for (let i = 0; i < line.length; i++) line[i] = cover[i * 4 + 3];
      line = psdEffects.blurred(line, w, h, mask.lineSoft);
      for (let i = 0; i < line.length; i++) cover[i * 4 + 3] = line[i];
    }
    for (let i = 3; i < data.length; i += 4) data[i] = data[i] * (255 - (flags & 1 ? cover[i] : 255 - cover[i]) * thick / 255) / 255;
  }

  /* PUTTING THEM TOGETHER. b is what is below, s is what comes on top, both from 0 to 1. */

  const burn = (b, s) => (b >= 1 ? 1 : s <= 0 ? 0 : Math.max(0, 1 - (1 - b) / s));
  const dodge = (b, s) => (b <= 0 ? 0 : s >= 1 ? 1 : Math.min(1, b / (1 - s)));
  const hard = (b, s) => (s <= 0.5 ? 2 * b * s : 1 - 2 * (1 - b) * (1 - s));
  const BLENDS = {
    'dark': Math.min, 'lite': Math.max,
    'mul ': (b, s) => b * s, 'scrn': (b, s) => b + s - b * s,
    'over': (b, s) => hard(s, b), 'hLit': hard,
    'sLit': (b, s) => (s <= 0.5 ? b - (1 - 2 * s) * b * (1 - b) : b + (2 * s - 1) * (Math.sqrt(b) - b)),
    'idiv': burn, 'div ': dodge,
    'lbrn': (b, s) => Math.max(0, b + s - 1), 'lddg': (b, s) => Math.min(1, b + s),
    'vLit': (b, s) => (s <= 0 ? 0 : s >= 1 ? 1 : s <= 0.5 ? burn(b, 2 * s) : dodge(b, 2 * s - 1)),
    'lLit': (b, s) => Math.max(0, Math.min(1, b + 2 * s - 1)),
    'pLit': (b, s) => (s <= 0.5 ? Math.min(b, 2 * s) : Math.max(b, 2 * s - 1)),
    'hMix': (b, s) => (b + s >= 1 ? 1 : 0),
    'diff': (b, s) => Math.abs(b - s), 'smud': (b, s) => b + s - 2 * b * s,
    'fsub': (b, s) => Math.max(0, b - s), 'fdiv': (b, s) => (s <= 0 ? (b <= 0 ? 0 : 1) : Math.min(1, b / s)),
  };
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const sat = (c) => Math.max(...c) - Math.min(...c);
  function setLum(c, l) {
    const d = l - lum(c);
    const o = [c[0] + d, c[1] + d, c[2] + d];
    const [low, high] = [Math.min(...o), Math.max(...o)];
    if (low < 0) return o.map((x) => l + (x - l) * l / (l - low));
    if (high > 1) return o.map((x) => l + (x - l) * (1 - l) / (high - l));
    return o;
  }
  function setSat(c, s) {
    const [low, high] = [Math.min(...c), Math.max(...c)];
    return high > low ? c.map((x) => (x - low) * s / (high - low)) : [0, 0, 0];
  }
  const WHOLE = {
    'hue ': (b, s) => setLum(setSat(s, sat(b)), lum(b)), 'sat ': (b, s) => setLum(setSat(b, sat(s)), lum(b)),
    'colr': (b, s) => setLum(s, lum(b)), 'lum ': (b, s) => setLum(b, lum(s)),
    'dkCl': (b, s) => (lum(s) < lum(b) ? s : b), 'lgCl': (b, s) => (lum(s) > lum(b) ? s : b),
  };

  // `keep`: how solid it is below does not change (layers that are clipped to the one below)
  function put(to, one, blend, strength, keep) {
    if (!one || strength <= 0) return;
    const each = BLENDS[blend];
    const whole = WHOLE[blend];
    const [x0, y0, x1, y1] = [Math.max(0, one.x - to.x), Math.max(0, one.y - to.y), Math.min(to.w, one.x - to.x + one.w), Math.min(to.h, one.y - to.y + one.h)];
    const [d, s] = [to.data, one.data];
    for (let y = y0; y < y1; y++) {
      let i = (y * to.w + x0) * 4;
      let j = ((y + to.y - one.y) * one.w + x0 + to.x - one.x) * 4;
      for (let x = x0; x < x1; x++, i += 4, j += 4) {
        let as = s[j + 3] / 255 * strength;
        if (as <= 0) continue;
        const ab = d[i + 3] / 255;
        if (blend === 'diss') { if (((x * 7919 + y * 104729) ^ (x * y * 31)) % 256 / 255 > as) continue; as = 1; }
        if (keep) {
          if (!ab) continue;
          if (whole) { const c = whole([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], [s[j] / 255, s[j + 1] / 255, s[j + 2] / 255]); for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - as) + c[k] * 255 * as; } else for (let k = 0; k < 3; k++) d[i + k] = d[i + k] * (1 - as) + (each ? each(d[i + k] / 255, s[j + k] / 255) * 255 : s[j + k]) * as;
          continue;
        }
        if (as >= 1 && !each && !whole) { d[i] = s[j]; d[i + 1] = s[j + 1]; d[i + 2] = s[j + 2]; d[i + 3] = 255; continue; }
        const ar = as + ab - as * ab;
        const c = whole && ab ? whole([d[i] / 255, d[i + 1] / 255, d[i + 2] / 255], [s[j] / 255, s[j + 1] / 255, s[j + 2] / 255]) : null;
        for (let k = 0; k < 3; k++) {
          const mix = c ? c[k] * 255 : each && ab ? each(d[i + k] / 255, s[j + k] / 255) * 255 : s[j + k];
          d[i + k] = ((1 - ab) * as * s[j + k] + ab * as * mix + (1 - as) * ab * d[i + k]) / ar;
        }
        d[i + 3] = ar * 255;
      }
    }
  }

  // The part of a picture that is not empty
  function boundsOf(one) {
    let [x0, y0, x1, y1] = [one.w, one.h, -1, -1];
    for (let y = 0, i = 3; y < one.h; y++) for (let x = 0; x < one.w; x++, i += 4) if (one.data[i] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    return x1 < 0 ? { x: one.x, y: one.y, w: 0, h: 0 } : { x: one.x + x0, y: one.y + y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  }

  // In these ways of mixing Fill makes the color itself weaker and not the layer see-through
  const WEAKER = { 'idiv': 1, 'lbrn': 1, 'div ': 0, 'lddg': 0, 'diff': 0, 'vLit': 0.5, 'lLit': 0.5 };

  // Puts a layer on what is below it, with its effects. `clips` puts the layers on it that are clipped to it.
  // Photoshop first mixes all colors inside of the layer, and only then how solid its edge and the whole layer are.
  async function place(doc, one, own, to, s, opacity, blend, keep, clips) {
    let fill = one.fill / 255;
    if (fill < 1 && WEAKER[blend] !== undefined && one.shapes !== false && !(clips && !one.apart)) {
      const rest = WEAKER[blend] * 255 * (1 - fill);
      own = copyOf(own);
      for (let i = 0; i < own.data.length; i += 4) for (let k = 0; k < 3; k++) own.data[i + k] = own.data[i + k] * fill + rest;
      fill = 1;
    }
    const alone = clips && one.apart && blend !== 'norm' ? clips : null; // these look at what is under the layer too
    const early = one.baked && one.effects; // the effects are part of the layer, before anything is mixed
    if (clips && !alone && !(early && one.apart)) own = await clips(copyOf(own));
    if (early) {
      const all = psdEffects.draw(doc, one.effects, own, s, fromInk, boundsOf(own), one.fixed);
      own = copyOf(own);
      for (const x of all) if (x.inside) put(own, x, x.mode, x.opacity, true);
      if (clips && !alone && one.apart) own = await clips(own);
    }
    if (!one.effects && !alone) { put(to, own, blend, opacity * fill, keep); return; }
    const box = boundsOf(own.cover || own);
    if (!box.w || opacity <= 0) return;
    const fx = one.effects ? psdEffects.draw(doc, one.effects, own, s, fromInk, box, one.fixed).filter((x) => !early || !x.inside) : [];
    const before = blend !== 'norm' || fill < 1 || (own.cover && fx.length) || fx.some((x) => x.inside) || alone ? partOf(to, box) : null;
    for (const x of fx) if (x.under) { put(to, x, x.mode, x.opacity * opacity, keep); if (before && x.through) put(before, x, x.mode, x.opacity); }
    if (!before) put(to, own, blend, opacity, keep);
    else {
      const full = partOf(own, box);
      const shape = partOf(own.cover || own, box);
      for (let i = 3; i < full.data.length; i += 4) if (full.data[i]) full.data[i] = own.cover ? full.data[i] * 255 / shape.data[i] : 255;
      put(before, full, blend, fill, keep);
      if (alone) await alone(before);
      for (const x of fx) if (x.inside) put(before, x, x.mode, x.opacity, keep);
      const [x0, y0, x1, y1] = [Math.max(0, box.x - to.x), Math.max(0, box.y - to.y), Math.min(to.w, box.x - to.x + box.w), Math.min(to.h, box.y - to.y + box.h)];
      for (let y = y0; y < y1; y++) {
        for (let x = x0, i = (y * to.w + x0) * 4, j = ((y + to.y - box.y) * box.w + x0 + to.x - box.x) * 4; x < x1; x++, i += 4, j += 4) {
          const k = shape.data[j + 3] / 255 * opacity;
          if (!k) continue;
          const [p, q] = [to.data[i + 3] * (1 - k), before.data[j + 3] * k];
          const sum = p + q;
          if (!sum) continue;
          for (let c = 0; c < 3; c++) to.data[i + c] = (to.data[i + c] * p + before.data[j + c] * q) / sum;
          if (!keep) to.data[i + 3] = sum;
        }
      }
    }
    for (const x of fx) if (!x.under && !x.inside) put(to, x, x.mode, x.opacity * opacity, keep);
  }

  function partOf(one, box) {
    const data = new Uint8ClampedArray(box.w * box.h * 4);
    for (let y = Math.max(box.y, one.y); y < Math.min(box.y + box.h, one.y + one.h); y++) {
      const [x0, x1] = [Math.max(box.x, one.x), Math.min(box.x + box.w, one.x + one.w)];
      if (x1 > x0) data.set(one.data.subarray(((y - one.y) * one.w + x0 - one.x) * 4, ((y - one.y) * one.w + x1 - one.x) * 4), ((y - box.y) * box.w + x0 - box.x) * 4);
    }
    return { x: box.x, y: box.y, w: box.w, h: box.h, data };
  }

  // A layer that only changes the colors below it
  async function recolor(doc, one, to, s, strength) {
    const how = changer(doc, one);
    if (!how || strength <= 0) return;
    const now = copyOf(to);
    how(now.data);
    const part = one.mask && !(one.mask.flags & 2) && one.parts.find((x) => x.id === -2);
    const at = part ? await maskOf(doc, one.mask, part) : null;
    let shape = null;
    if (one.shape && !(one.mask && one.mask.flags & 8)) { const d = new Uint8ClampedArray(doc.w * doc.h * 4).fill(255); cutShape(doc, one, d, 0, 0, doc.w, doc.h); shape = smaller({ x: 0, y: 0, w: doc.w, h: doc.h, data: d }, s); }
    for (let y = 0, i = 3; y < now.h; y++) {
      for (let x = 0; x < now.w; x++, i += 4) {
        let v = at ? at((x + now.x) * s, (y + now.y) * s) : 1;
        if (shape) { const [px, py] = [x + now.x, y + now.y]; v *= px >= 0 && py >= 0 && px < shape.w && py < shape.h ? shape.data[(py * shape.w + px) * 4 + 3] / 255 : 0; }
        now.data[i] = v * 255 + 0.5;
      }
    }
    put(to, now, one.blend, strength, true);
  }
  function changer(doc, one) {
    if (one.changer === undefined) { try { one.changer = psdEffects.change(one.change.key, one.change.bytes, fromInk, doc.mode); } catch (err) { one.changer = null; } }
    return one.changer;
  }

  // Something in this layer can only be drawn by Photoshop
  const lacks = (doc, one) => !!(one.effects && one.effects.lack) || (one.kind === 'change' && !changer(doc, one)) || (one.kind === 'pattern' && !(one.w && one.h) && (!one.ink || (one.ink.key === 'GdFl' && !(one.ink.set.Grad || {}).Clrs)))
    || [one.ink && one.ink.key === 'PtFl' ? one.ink.set : null, ...(one.effects ? one.effects.list.map((x) => (x.kind === 'pattern' || x.set.PntT === 'Ptrn' ? x.set : null)) : [])].some((x) => x && !doc.patterns.has((x.Ptrn || {}).Idnt));

  const empty = (doc, s) => { const [w, h] = [Math.ceil(doc.w / s), Math.ceil(doc.h / s)]; return { x: 0, y: 0, w, h, data: new Uint8ClampedArray(w * h * 4) }; };
  const copyOf = (one) => ({ ...one, data: one.data.slice() });

  // `get(layer)` gives its pixels; `say(layer)` gives { hidden, opacity }.
  async function together(doc, list, to, s, get, say) {
    for (let i = 0; i < list.length; i++) {
      const one = list[i];
      const on = [];
      while (i + 1 < list.length && list[i + 1].clip) on.push(list[++i]);
      if (say(one).hidden) continue;
      const opacity = say(one).opacity / 255;
      const strength = opacity * one.fill / 255;
      if (one.kind === 'change') { await recolor(doc, one, to, s, strength); continue; }
      const live = on.some((x) => !say(x).hidden);
      const clips = live ? async (x) => { await clipped(doc, on, x, s, get, say); return x; } : null;
      if (one.kind === 'group') {
        const mask = one.mask && !(one.mask.flags & 2) && one.parts.find((x) => x.id === -2);
        const through = one.blend === 'pass' && !on.length && !one.effects && !one.board && one.fill === 255;
        if (through && strength >= 1 && !mask) { await together(doc, one.children, to, s, get, say); continue; }
        const box = through ? copyOf(to) : empty(doc, s);
        if (one.board) floor(one.board, box, s);
        await together(doc, one.children, box, s, get, say);
        if (one.board) floor(one.board, box, s, through ? to : true);
        if (mask) await cutGroup(doc, one, mask, box, through ? to : null, s);
        if (through) { // somewhere between before and after
          for (let k = 0; k < box.data.length; k++) to.data[k] += (box.data[k] - to.data[k]) * strength;
          continue;
        }
        await place(doc, one, box, to, s, opacity, one.blend === 'pass' ? 'norm' : one.blend, false, clips);
        continue;
      }
      const own = await get(one);
      if (own) await place(doc, one, own, to, s, opacity, one.blend, false, clips);
    }
  }

  // An artboard has a color of its own, and nothing of it can be seen outside
  function floor(board, box, s, after) {
    const at = board.artboardRect;
    if (!at) return;
    const [x0, y0, x1, y1] = [at.Left, at['Top '], at.Rght, at.Btom].map((x) => Math.round(x / s));
    const color = { 1: [255, 255, 255], 2: [0, 0, 0], 4: psdEffects.colorOf(board['Clr '], fromInk) }[board.artboardBackgroundType];
    for (let y = 0, i = 0; y < box.h; y++) {
      for (let x = 0; x < box.w; x++, i += 4) {
        const inside = x >= x0 && x < x1 && y >= y0 && y < y1;
        if (after) { if (!inside) box.data[i + 3] = 0; } else if (inside && color) { box.data[i] = color[0]; box.data[i + 1] = color[1]; box.data[i + 2] = color[2]; box.data[i + 3] = 255; }
      }
    }
  }

  async function clipped(doc, list, to, s, get, say) {
    for (const one of list) {
      if (say(one).hidden) continue;
      if (one.kind === 'change') { await recolor(doc, one, to, s, say(one).opacity / 255 * one.fill / 255); continue; }
      let own = null;
      if (one.kind === 'group') {
        own = empty(doc, s);
        await together(doc, one.children, own, s, get, say);
        const mask = one.mask && !(one.mask.flags & 2) && one.parts.find((x) => x.id === -2);
        if (mask) await cutGroup(doc, one, mask, own, null, s);
      } else own = await get(one);
      if (own) await place(doc, one, own, to, s, say(one).opacity / 255, one.blend === 'pass' ? 'norm' : one.blend, true, null);
    }
  }

  async function cutGroup(doc, one, part, box, below, s) {
    const at = await maskOf(doc, one.mask, part);
    for (let y = 0, i = 0; y < box.h; y++) {
      for (let x = 0; x < box.w; x++, i += 4) {
        const v = at(x * s, y * s);
        if (v === 1) continue;
        if (below) for (let k = 0; k < 4; k++) box.data[i + k] = below.data[i + k] + (box.data[i + k] - below.data[i + k]) * v;
        else box.data[i + 3] *= v;
      }
    }
  }

  /* WRITING: the same file with other layers on or off, and the new picture at its end */

  const canWrite = (doc) => (doc.mode === 1 || doc.mode === 3) && (doc.depth === 8 || doc.depth === 16);

  async function write(doc, say, one) {
    const was = await planes(doc).catch(() => null);
    const head = doc.b.slice(0, doc.dataAt);
    for (const x of doc.layers) {
      const now = say(x);
      head[x.opacityAt] = now.opacity;
      head[x.flagsAt] = head[x.flagsAt] & ~2 | (now.hidden ? 2 : 0);
    }
    if (doc.realAt) head[doc.realAt] = 1;
    const main = mainOf(doc);
    const n = doc.w * doc.h;
    const sizes = [];
    const body = [];
    for (let c = 0; c < doc.channels; c++) {
      const own = new Uint8Array(n);
      if (c < main) for (let i = 0; i < n; i++) { const a = one.data[i * 4 + 3]; own[i] = doc.mode === 1 ? gray(one.data, i * 4) * a / 255 + 255 - a : one.data[i * 4 + c] * a / 255 + 255 - a; } else if (c === main && doc.ownAlpha) for (let i = 0; i < n; i++) own[i] = one.data[i * 4 + 3];
      else if (was && was[c]) own.set(was[c]);
      for (let y = 0; y < doc.h; y++) {
        let row = own.subarray(y * doc.w, (y + 1) * doc.w);
        if (doc.depth === 16) { const two = new Uint8Array(doc.w * 2); for (let x = 0; x < doc.w; x++) two[x * 2] = two[x * 2 + 1] = row[x]; row = two; }
        const out = [];
        packRow(row, out);
        sizes.push(out.length);
        body.push(Uint8Array.from(out));
      }
    }
    const table = new DataView(new ArrayBuffer(2 + sizes.length * (doc.large ? 4 : 2)));
    table.setUint16(0, 1);
    sizes.forEach((x, i) => (doc.large ? table.setUint32(2 + i * 4, x) : table.setUint16(2 + i * 2, x)));
    return new Blob([head, table.buffer, ...body], { type: 'image/vnd.adobe.photoshop' });
  }
  const gray = (d, i) => Math.round(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]);

  const webColors = (doc) => (MODES[doc.mode] === 'RGB' && doc.profile ? toWeb(doc.profile) : null);

  return { fromInk, fromLab, open, lacks, merged, smaller, pixels, together, empty, canWrite, write, webColors, kinds: MODES };
})();
