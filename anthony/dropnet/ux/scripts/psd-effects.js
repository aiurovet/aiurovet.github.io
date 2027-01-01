/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

/*
  Draws what Photoshop adds to layers: shadows, glows, outlines, gradients, patterns, raised edges, and layers that only
  change the colors below. For psd-read.js.
*/

'use strict';

const psdEffects = (() => {
  /* THE LISTS WITH NAMES that Photoshop writes its settings in */

  // Newer versions write some names in full
  const SHORT = { normal: 'Nrml', multiply: 'Mltp', screen: 'Scrn', overlay: 'Ovrl', darken: 'Drkn', lighten: 'Lghn', colorDodge: 'CDdg', colorBurn: 'CBrn', hardLight: 'HrdL', softLight: 'SftL', difference: 'Dfrn', exclusion: 'Xclu', hue: 'H   ', saturation: 'Strt', color: 'Clr ', luminosity: 'Lmns', dissolve: 'Dslv', linear: 'Lnr ', radial: 'Rdl ', angle: 'Angl', reflected: 'Rflc', diamond: 'Dmnd', shapeburst: 'shpb', outsetFrame: 'OutF', insetFrame: 'InsF', centeredFrame: 'CtrF', gradientFill: 'GrFl', solidColor: 'SClr', pattern: 'Ptrn', softMatte: 'SfBL', preciseMatte: 'PrBL', edgeGlow: 'SrcE', centerGlow: 'SrcC', innerBevel: 'InrB', outerBevel: 'OtrB', emboss: 'Embs', pillowEmboss: 'PlEb', stampIn: 'In  ', stampOut: 'Out ' };

  function listIn(b, from) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let at = from;
    const u32 = () => { at += 4; return v.getUint32(at - 4); };
    const text = (n) => { at += n; return String.fromCharCode(...b.subarray(at - n, at)); };
    const key = () => { const n = u32(); return text(n || 4); };
    const words = () => { const n = u32(); let s = ''; for (let i = 0; i < n; i++) { s += String.fromCharCode(v.getUint16(at)); at += 2; } return s.replace(/\0+$/, ''); };
    const f64 = () => { at += 8; return v.getFloat64(at - 8); };
    const list = () => {
      words();
      const out = { is: key() };
      for (let n = u32(); n > 0; n--) { const k = key(); out[k] = one(text(4)); }
      return out;
    };
    const one = (kind) => {
      switch (kind) {
        case 'Objc': case 'GlbO': return list();
        case 'VlLs': return Array.from({ length: u32() }, () => one(text(4)));
        case 'doub': return f64();
        case 'UntF': { const unit = text(4); const x = f64(); return unit === '#Pxl' || unit === '#Ang' || unit === '#Prc' ? x : x; }
        case 'UnFl': { text(4); return Array.from({ length: u32() }, f64); }
        case 'TEXT': return words();
        case 'enum': { key(); const x = key(); return SHORT[x] || x; }
        case 'long': at += 4; return v.getInt32(at - 4);
        case 'comp': at += 8; return Number(v.getBigInt64(at - 8));
        case 'bool': at += 1; return !!b[at - 1];
        case 'type': case 'GlbC': words(); return key();
        case 'alis': case 'tdta': case 'Pth ': { const n = u32(); at += n; return b.subarray(at - n, at); }
        default: throw new Error('odd list ' + kind);
      }
    };
    return list();
  }

  const num = (x, other = 0) => (Number.isFinite(x) ? x : other);

  // A color in any of the ways it can be written, as red, green and blue from 0 to 255
  function colorOf(c, ink) {
    if (!c) return [0, 0, 0];
    if (c['Rd  '] !== undefined) return [c['Rd  '], c['Grn '], c['Bl  ']];
    if (c.redFloat !== undefined) return [c.redFloat * 255, c.greenFloat * 255, c.blueFloat * 255];
    if (c['Gry '] !== undefined) return [255, 255, 255].map((x) => x * (1 - c['Gry '] / 100));
    if (c['Cyn '] !== undefined) { const out = []; ink(c['Cyn '] / 100, c.Mgnt / 100, c['Ylw '] / 100, c.Blck / 100, out, 0); return out; }
    if (c['Strt'] !== undefined) return fromHue(c['H   '] / 360, c.Strt / 100, c.Brgh / 100);
    return [0, 0, 0];
  }
  function fromHue(h, s, v) {
    const f = (n) => { const k = (n + h * 6) % 6; return (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255; };
    return [f(5), f(3), f(1)];
  }

  const MODES = { Nrml: 'norm', Mltp: 'mul ', Scrn: 'scrn', Ovrl: 'over', Drkn: 'dark', Lghn: 'lite', CDdg: 'div ', CBrn: 'idiv', HrdL: 'hLit', SftL: 'sLit', Dfrn: 'diff', Xclu: 'smud', 'H   ': 'hue ', Strt: 'sat ', 'Clr ': 'colr', Lmns: 'lum ', linearBurn: 'lbrn', linearDodge: 'lddg', vividLight: 'vLit', linearLight: 'lLit', pinLight: 'pLit', hardMix: 'hMix', Dslv: 'diss', darkerColor: 'dkCl', lighterColor: 'lgCl', blendSubtraction: 'fsub', blendDivide: 'fdiv' };
  const modeOf = (x) => MODES[x] || 'norm';

  /* SHAPES. A sheet is { x, y, w, h, a }: how solid each point is, from 0 to 1. */

  function sheetOf(one, room, doc, s) {
    const [W, H] = [Math.ceil(doc.w / s), Math.ceil(doc.h / s)];
    const edge = room + 2;
    const x = Math.max(one.x - edge, -edge);
    const y = Math.max(one.y - edge, -edge);
    const w = Math.min(one.x + one.w + edge, W + edge) - x;
    const h = Math.min(one.y + one.h + edge, H + edge) - y;
    if (w < 1 || h < 1) return null;
    const from = (one.cover || one).data;
    const a = new Float32Array(w * h);
    const [x0, x1, y0, y1] = [Math.max(x, one.x), Math.min(x + w, one.x + one.w), Math.max(y, one.y), Math.min(y + h, one.y + one.h)];
    for (let j = y0; j < y1; j++) for (let i = x0, p = (j - y) * w + x0 - x, q = ((j - one.y) * one.w + x0 - one.x) * 4 + 3; i < x1; i++, p++, q += 4) a[p] = from[q] / 255;
    return { x, y, w, h, a };
  }

  // Blurs like Photoshop: three times the middle of the neighbors. `soft` is how far it reaches.
  function blurred(a, w, h, soft) {
    if (soft < 0.3) return a;
    let now = a;
    const sigma = soft * SOFT;
    const ideal = Math.sqrt(12 * sigma * sigma / 3 + 1);
    const low = Math.floor(ideal) - (Math.floor(ideal) % 2 ? 0 : 1);
    const many = Math.round((12 * sigma * sigma - 3 * low * low - 12 * low - 9) / (-4 * low - 4));
    for (let turn = 0; turn < 3; turn++) {
      const k = Math.max(0, ((turn < many ? low : low + 2) - 1) / 2);
      if (!k) continue;
      for (const [length, step, lines, jump] of [[w, 1, h, w], [h, w, w, 1]]) {
        const next = new Float32Array(w * h);
        const part = 1 / (2 * k + 1);
        for (let l = 0; l < lines; l++) {
          const o = l * jump;
          const [first, last] = [now[o], now[o + (length - 1) * step]];
          let sum = first * (k + 1);
          for (let i = 0; i < k; i++) sum += i < length ? now[o + i * step] : last;
          for (let i = 0; i < length; i++) {
            sum += (i + k < length ? now[o + (i + k) * step] : last) - (i - k - 1 >= 0 ? now[o + (i - k - 1) * step] : first);
            next[o + i * step] = sum * part;
          }
        }
        now = next;
      }
    }
    return now;
  }

  // How far each point is from the edge: more than 0 outside, less inside
  function distance(a, w, h) {
    const FAR = 1e20;
    const n = w * h;
    const [out, in_] = [new Float64Array(n), new Float64Array(n)];
    for (let i = 0; i < n; i++) {
      const v = a[i];
      if (v >= 0.996) { out[i] = 0; in_[i] = FAR; } else if (v <= 0.004) { out[i] = FAR; in_[i] = 0; } else { const d = 0.5 - v; out[i] = d > 0 ? d * d : 0; in_[i] = d < 0 ? d * d : 0; }
    }
    const most = Math.max(w, h);
    const [f, z, v] = [new Float64Array(most), new Float64Array(most + 1), new Int32Array(most)];
    const line = (g, o, step, length) => {
      v[0] = 0;
      z[0] = -FAR;
      z[1] = FAR;
      f[0] = g[o];
      for (let q = 1, k = 0; q < length; q++) {
        f[q] = g[o + q * step];
        let r;
        do { const u = v[k]; r = (f[q] - f[u] + q * q - u * u) / (q - u) / 2; } while (r <= z[k] && --k > -1);
        k++;
        v[k] = q;
        z[k] = r;
        z[k + 1] = FAR;
      }
      for (let q = 0, k = 0; q < length; q++) { while (z[k + 1] < q) k++; const u = v[k]; g[o + q * step] = f[u] + (q - u) * (q - u); }
    };
    for (const g of [out, in_]) { for (let x = 0; x < w; x++) line(g, x, w, h); for (let y = 0; y < h; y++) line(g, y * w, 1, w); }
    const d = new Float32Array(n);
    for (let i = 0; i < n; i++) d[i] = a[i] > 0.004 && a[i] < 0.996 ? 0.5 - a[i] : a[i] >= 0.996 ? 0.5 - Math.min(1e6, Math.sqrt(in_[i])) : Math.min(1e6, Math.sqrt(out[i])) - 0.5;
    return d;
  }

  const SOFT = 0.42;                        // how Photoshop's sizes turn into a blur
  const cut = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

  // Larger by a part of its size, and blurred by the rest of it
  function spread(a, w, h, size, part) {
    const grow = size * part;
    let now = a;
    if (grow > 0.3) { const d = distance(a, w, h); now = new Float32Array(a.length); for (let i = 0; i < now.length; i++) now[i] = cut(grow + 0.5 - d[i]); }
    return blurred(now, w, h, size - grow);
  }

  // The line that says how strong an effect is at each step
  function curveOf(shape) {
    const list = shape && shape['Crv '];
    if (!list || list.length < 2) return null;
    const p = list.map((x) => [x.Hrzn, x.Vrtc]).sort((x, y) => x[0] - y[0]);
    if (p.length === 2 && p[0].join() === '0,0' && p[1].join() === '255,255') return null;
    return tableOf(p).map((x) => x / 255);
  }

  // 256 steps through these points, as smooth as Photoshop draws them
  function tableOf(p) {
    const n = p.length;
    const out = new Float32Array(256);
    if (!n) { for (let i = 0; i < 256; i++) out[i] = i; return out; }
    const m = new Float64Array(n);
    const u = new Float64Array(n);
    for (let i = 1; i < n - 1; i++) {
      const k = (p[i][0] - p[i - 1][0]) / (p[i + 1][0] - p[i - 1][0]);
      const q = k * m[i - 1] + 2;
      m[i] = (k - 1) / q;
      u[i] = (6 * ((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]) - (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0])) / (p[i + 1][0] - p[i - 1][0]) - k * u[i - 1]) / q;
    }
    for (let i = n - 2; i >= 0; i--) m[i] = m[i] * m[i + 1] + u[i];
    for (let x = 0, i = 0; x < 256; x++) {
      if (x <= p[0][0]) { out[x] = p[0][1]; continue; }
      if (x >= p[n - 1][0]) { out[x] = p[n - 1][1]; continue; }
      while (i < n - 2 && x > p[i + 1][0]) i++;
      const wide = p[i + 1][0] - p[i][0];
      const [a, b] = [(p[i + 1][0] - x) / wide, (x - p[i][0]) / wide];
      out[x] = Math.max(0, Math.min(255, a * p[i][1] + b * p[i + 1][1] + ((a ** 3 - a) * m[i] + (b ** 3 - b) * m[i + 1]) * wide * wide / 6));
    }
    return out;
  }

  /* GRADIENTS AND PATTERNS */

  // 1024 steps of a gradient, each with red, green, blue and how solid
  function rampOf(g, ink, back) {
    const out = new Float32Array(1025 * 4);
    if (!g || !g.Clrs) return null;
    const colors = g.Clrs.map((x) => ({ at: x.Lctn / 4096, mid: num(x.Mdpn, 50) / 100, v: colorOf(x['Clr '], ink) })).sort((x, y) => x.at - y.at);
    const solid = (g.Trns || []).map((x) => ({ at: x.Lctn / 4096, mid: num(x.Mdpn, 50) / 100, v: [num(x.Opct, 100) / 100] })).sort((x, y) => x.at - y.at);
    const smooth = num(g.Intr, 4096) / 4096;
    const pick = (list, t) => {
      if (t <= list[0].at) return list[0].v;
      const last = list[list.length - 1];
      if (t >= last.at) return last.v;
      let i = 0;
      while (t > list[i + 1].at) i++;
      const [p, q] = [list[i], list[i + 1]];
      const u = (t - p.at) / (q.at - p.at || 1);
      const mid = Math.max(0.01, Math.min(0.99, q.mid));
      let k = u < mid ? u / mid / 2 : 0.5 + (u - mid) / (1 - mid) / 2;
      k += (k * k * (3 - 2 * k) - k) * smooth * 0.5;
      return p.v.map((x, c) => x + (q.v[c] - x) * k);
    };
    for (let i = 0; i <= 1024; i++) { const t = back ? 1 - i / 1024 : i / 1024; const c = pick(colors, t); out.set([c[0], c[1], c[2], solid.length ? pick(solid, t)[0] : 1], i * 4); }
    return out;
  }

  // Paints every point of a sheet: color(x, y, out) puts the color at out
  function gradientInk(set, box, s, ink) {
    const ramp = rampOf(set.Grad, ink, set.Rvrs);
    if (!ramp) return null;
    const turn = num(set.Angl, 90) * Math.PI / 180;
    const [c, n] = [Math.cos(turn), Math.sin(turn)];
    const scale = num(set['Scl '], 100) / 100;
    const move = set.Ofst || {};
    const [mx, my] = [box.x + box.w * (0.5 + num(move.Hrzn) / 100), box.y + box.h * (0.5 + num(move.Vrtc) / 100)];
    // from one side to the other through the middle
    const long = Math.max(1e-6, Math.min(Math.abs(c) > 1e-6 ? box.w / Math.abs(c) : Infinity, Math.abs(n) > 1e-6 ? box.h / Math.abs(n) : Infinity)) * scale;
    const kind = set.Type;
    const at = (x, y) => {
      const [dx, dy] = [x + 0.5 - mx, my - y - 0.5];
      const along = (dx * c + dy * n) / long;
      if (kind === 'Rdl ') return Math.hypot(dx, dy) / long * 2;
      if (kind === 'Rflc') return Math.abs(along) * 2;
      if (kind === 'Dmnd') return (Math.abs(dx * c + dy * n) + Math.abs(dy * c - dx * n)) / long * 2;
      if (kind === 'Angl') { const q = (Math.atan2(dy, dx) - turn) / (2 * Math.PI); return q - Math.floor(q); }
      return along + 0.5;
    };
    return (x, y, out) => { const i = Math.round(cut(at(x, y)) * 1024) * 4; out[0] = ramp[i]; out[1] = ramp[i + 1]; out[2] = ramp[i + 2]; out[3] = ramp[i + 3]; };
  }

  // All patterns of a file: name → { w, h, data }
  function patternsIn(b, from, size, tools) {
    const all = new Map();
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    let at = from;
    while (at + 12 < from + size) {
      const length = v.getUint32(at);
      const end = at + 4 + ((length + 3) & ~3);
      try {
        let p = at + 8;
        const mode = v.getUint32(p);
        p += 8;
        const n = v.getUint32(p);
        p += 4 + n * 2;
        const idn = b[p];
        const id = String.fromCharCode(...b.subarray(p + 1, p + 1 + idn));
        p += 1 + idn;
        let colors = null;
        if (mode === 2) { colors = b.subarray(p, p + 768); p += 772; }
        p += 8; // version, length
        const [top, left, bottom, right] = [0, 4, 8, 12].map((x) => v.getInt32(p + x));
        p += 16;
        const many = v.getUint32(p);
        p += 4;
        const [w, h] = [right - left, bottom - top];
        const planes = [];
        for (let i = 0; i < many + 2 && p + 8 < end; i++) {
          const is = v.getUint32(p);
          const size_ = v.getUint32(p + 4);
          if (!is || !size_) { planes.push(null); p += is ? 8 : 4; if (!is) continue; continue; }
          const depth = v.getUint32(p + 8);
          const way = b[p + 30];
          const plain = new Uint8Array(w * h);
          const o = p + 31;
          const stop = p + 8 + size_;
          const wide = w * depth / 8;
          const raw = new Uint8Array(wide * h);
          if (way === 1) { let q = o + h * 2; for (let y = 0; y < h; y++) { const l = v.getUint16(o + y * 2); tools.unpackRow(b, q, q + l, raw, y * wide, wide); q += l; } } else raw.set(b.subarray(o, Math.min(stop, o + raw.length)));
          for (let k = 0; k < plain.length; k++) plain[k] = raw[k * depth / 8];
          planes.push(plain);
          p = stop;
        }
        const main = { 1: 1, 2: 1, 3: 3, 4: 4, 9: 3 }[mode] || 1;
        const alpha = planes.slice(main).find(Boolean) || null;
        if (planes[0]) all.set(id, { w, h, data: tools.mixed({ mode, colors, clearColor: -1 }, planes.slice(0, main).map((x) => x || new Uint8Array(w * h)), alpha, w * h) });
      } catch (err) { /* this one stays away */ }
      at = end;
    }
    return all;
  }

  function patternInk(set, box, s, doc, fixed) {
    const one = doc.patterns && doc.patterns.get((set.Ptrn || {}).Idnt);
    if (!one) return null;
    const scale = num(set['Scl '], 100) / 100 / s;
    const phase = set.phase || {};
    const from = fixed || [0, 0];
    const [ox, oy] = [(from[0] + num(phase.Hrzn)) / s, (from[1] + num(phase.Vrtc)) / s];
    const { w, h, data } = one;
    const mod = (x, n) => ((x % n) + n) % n;
    if (scale > 0.999 && scale < 1.001) return (x, y, out) => { const i = (mod(Math.round(y - oy), h) * w + mod(Math.round(x - ox), w)) * 4; out[0] = data[i]; out[1] = data[i + 1]; out[2] = data[i + 2]; out[3] = data[i + 3] / 255; };
    const step = Math.max(1, Math.min(6, Math.ceil(1 / scale)));
    return (x, y, out) => { // the middle of all points that fall into this one
      let [r, g, bl, a] = [0, 0, 0, 0];
      for (let j = 0; j < step; j++) for (let i = 0; i < step; i++) {
        const k = (Math.floor(mod((y - oy + (j + 0.5) / step) / scale, h)) * w + Math.floor(mod((x - ox + (i + 0.5) / step) / scale, w))) * 4;
        const q = data[k + 3];
        r += data[k] * q; g += data[k + 1] * q; bl += data[k + 2] * q; a += q;
      }
      out[0] = a ? r / a : 0; out[1] = a ? g / a : 0; out[2] = a ? bl / a : 0; out[3] = a / (255 * step * step);
    };
  }

  /* THE EFFECTS OF A LAYER */

  // Reads them: a list from the bottom to the top, and if there is one that cannot be drawn here
  function read(bytes, many) {
    let all;
    try { all = listIn(bytes, 8); } catch (err) { return { list: [], lack: true }; }
    if (all.masterFXSwitch === false) return { list: [], lack: false };
    const get = (one, more) => (many && Array.isArray(all[more]) ? all[more] : all[one] ? [all[one]] : []).filter((x) => x && x.enab !== false && x.present !== false).reverse();
    const list = [];
    const add = (kind, one, more) => { for (const set of get(one, more)) list.push({ kind, set }); };
    add('shadow', 'DrSh', 'dropShadowMulti');
    add('glow', 'OrGl');
    add('pattern', 'patternFill');
    add('gradient', 'GrFl', 'gradientFillMulti');
    add('color', 'SoFi', 'solidFillMulti');
    add('satin', 'ChFX');
    add('inglow', 'IrGl');
    add('inshadow', 'IrSh', 'innerShadowMulti');
    add('stroke', 'FrFX', 'frameFXMulti');
    add('bevel', 'ebbl');
    return { list, lack: list.some(({ set }) => [set, ...(set.PntT === 'GrFl' ? [set] : [])].some((x) => x.Grad && !x.Grad.Clrs)) };
  }

  const UNDER = new Set(['shadow', 'glow']);
  const INSIDE = new Set(['color', 'gradient', 'pattern', 'inshadow', 'inglow', 'satin']);
  const paint = (sheet, a, color, mode, opacity, kind) => {
    const data = new Uint8ClampedArray(a.length * 4);
    const fixed = typeof color !== 'function';
    const c = fixed ? [...color, 1] : [0, 0, 0, 1];
    for (let y = 0, i = 0, o = 0; y < sheet.h; y++) {
      for (let x = 0; x < sheet.w; x++, i++, o += 4) {
        if (a[i] <= 0) continue;
        if (!fixed) color(x + sheet.x, y + sheet.y, c);
        data[o] = c[0];
        data[o + 1] = c[1];
        data[o + 2] = c[2];
        data[o + 3] = a[i] * c[3] * 255 + 0.5;
      }
    }
    return { x: sheet.x, y: sheet.y, w: sheet.w, h: sheet.h, data, mode, opacity, kind, under: UNDER.has(kind), inside: INSIDE.has(kind) };
  };

  // All effects of a layer as pictures, in the order they are put on. The layer covers those that are under it, and its edge
  // cuts those that are inside, so neither is cut here. `through`: this one can be seen through a layer that is not solid.
  function draw(doc, fx, one, s, ink, box, fixed) {
    const px = (x) => num(x) / s;
    const light = (set) => num(set.uglg ? doc.light : set.lagl, 120) * Math.PI / 180;
    let room = 0;
    for (const { kind, set } of fx.list) {
      if (kind === 'shadow') room = Math.max(room, px(set.blur) * 1.6 + px(set.Dstn) + 2);
      if (kind === 'glow') room = Math.max(room, px(set.blur) * 1.6 + 2);
      if (kind === 'stroke') room = Math.max(room, px(set['Sz  ']) + 2);
      if (kind === 'bevel') room = Math.max(room, px(set.blur) + px(set.Sftn) + 2);
    }
    const sheet = sheetOf(one, Math.ceil(room), doc, s);
    if (!sheet) return [];
    const { w, h, a } = sheet;
    const n = w * h;
    let far = null;
    const edge = () => far || (far = distance(a, w, h));
    const out = [];
    const within = (m) => { for (let i = 0; i < n; i++) if (!a[i]) m[i] = 0; return m; };
    const whole = () => within(new Float32Array(n).fill(1));

    // The same sheet, moved
    const moved = (m, dx, dy, rest) => {
      const to = new Float32Array(n);
      const [ix, iy] = [Math.floor(dx), Math.floor(dy)];
      const [fx_, fy] = [dx - ix, dy - iy];
      const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? rest : m[y * w + x]);
      for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
        const [px_, py] = [x - ix, y - iy];
        to[i] = (at(px_, py) * (1 - fx_) + at(px_ - 1, py) * fx_) * (1 - fy) + (at(px_, py - 1) * (1 - fx_) + at(px_ - 1, py - 1) * fx_) * fy;
      }
      return to;
    };

    for (const { kind, set } of fx.list) {
      const opacity = num(set.Opct, 100) / 100;
      const mode = modeOf(set['Md  ']);
      const strong = curveOf(set.TrnS);
      const shaped = (m) => { if (strong) for (let i = 0; i < n; i++) m[i] = strong[Math.round(cut(m[i]) * 255)]; return m; };
      if (kind === 'color') out.push(paint(sheet, whole(), colorOf(set['Clr '], ink), mode, opacity, kind));
      else if (kind === 'gradient' || kind === 'pattern') {
        const color = kind === 'gradient' ? gradientInk(set, set.Algn === false ? { x: 0, y: 0, w: doc.w / s, h: doc.h / s } : box, s, ink) : patternInk(set, box, s, doc, set.Algn === false ? null : fixed);
        if (color) out.push(paint(sheet, whole(), color, mode, opacity, kind));
      } else if (kind === 'shadow' || kind === 'inshadow') {
        const [turn, far_, size] = [light(set), px(set.Dstn), px(set.blur)];
        const [dx, dy] = [-Math.cos(turn) * far_, Math.sin(turn) * far_];
        const inside = kind === 'inshadow';
        let m = a;
        if (inside) { m = new Float32Array(n); for (let i = 0; i < n; i++) m[i] = 1 - a[i]; }
        m = shaped(moved(spread(m, w, h, size, num(set.Ckmt) / 100), dx, dy, inside ? 1 : 0));
                out.push({ ...paint(sheet, inside ? within(m) : m, colorOf(set['Clr '], ink), mode, opacity, kind), through: set.layerConceals === false });
      } else if (kind === 'glow' || kind === 'inglow') {
        const inside = kind === 'inglow';
        const middle = inside && set.glwS === 'SrcC';
        const size = px(set.blur);
        const part = num(set.Ckmt) / 100;
        const range = Math.max(0.01, num(set.Inpr, 50) / 100);
        let m;
        if (set.GlwT === 'PrBL') { const d = edge(); m = new Float32Array(n); for (let i = 0; i < n; i++) { const q = inside ? -d[i] : d[i]; m[i] = cut(1 - (q - size * part) / Math.max(0.5, size * (1 - part))); } } else {
          let from = a;
          if (inside) { from = new Float32Array(n); for (let i = 0; i < n; i++) from[i] = 1 - a[i]; }
          m = spread(from, w, h, size, part).slice();
        }
        for (let i = 0; i < n; i++) { let q = m[i]; if (middle) q = 1 - q; m[i] = cut(q / range * (set.GlwT === 'PrBL' ? 0.5 : 1)); }
        shaped(m);
        const ramp = set.Grad && set.Grad.Clrs ? rampOf(set.Grad, ink, false) : null;
        if (ramp) { // the color tells how near the edge is
          const data = new Uint8ClampedArray(n * 4);
          for (let i = 0; i < n; i++) { const k = Math.round((1 - cut(m[i])) * 1024) * 4; const o = i * 4; data[o] = ramp[k]; data[o + 1] = ramp[k + 1]; data[o + 2] = ramp[k + 2]; data[o + 3] = ramp[k + 3] * (inside && !a[i] ? 0 : 1) * (m[i] > 0 ? 1 : 0) * 255 + 0.5; }
          out.push({ x: sheet.x, y: sheet.y, w, h, data, mode, opacity, kind, under: !inside, inside });
        } else { out.push(paint(sheet, inside ? within(m) : m, colorOf(set['Clr '], ink), mode, opacity, kind)); }
      } else if (kind === 'satin') { // the layer moved both ways, and where the two differ
        const [turn, far_] = [num(set.lagl, 19) * Math.PI / 180, px(set.Dstn)];
        const soft = blurred(a, w, h, px(set.blur));
        const [p, q] = [moved(soft, Math.cos(turn) * far_, -Math.sin(turn) * far_, 0), moved(soft, -Math.cos(turn) * far_, Math.sin(turn) * far_, 0)];
        const m = new Float32Array(n);
        const line = curveOf(set.MpgS);
        for (let i = 0; i < n; i++) { let v = Math.abs(p[i] - q[i]); if (line) v = line[Math.round(cut(v) * 255)]; m[i] = set.Invr === false ? v : 1 - v; }
        out.push(paint(sheet, within(m), colorOf(set['Clr '], ink), mode, opacity, kind));
      } else if (kind === 'stroke') {
        const size = px(set['Sz  ']);
        const d = edge();
        const [low, high] = { OutF: [0, size], InsF: [-size, 0], CtrF: [-size / 2, size / 2] }[set.Styl] || [0, size];
        const m = new Float32Array(n);
        for (let i = 0; i < n; i++) m[i] = cut(high + 0.5 - d[i]) * (set.Styl === 'OutF' ? 1 : set.Styl === 'InsF' ? cut(d[i] - low + 0.5) * (a[i] > 0 ? 1 : 0) : cut(d[i] - low + 0.5));
        if (set.Styl === 'InsF') for (let i = 0; i < n; i++) m[i] = Math.min(m[i], a[i]);
        const reach = high;
        const wide = { x: box.x - reach, y: box.y - reach, w: box.w + reach * 2, h: box.h + reach * 2 };
        const burst = set.PntT === 'GrFl' && set.Type === 'shpb' ? rampOf(set.Grad, ink, set.Rvrs) : null;
        const color = burst ? (x, y, c) => { const k = Math.round(cut((high - d[(y - sheet.y) * w + x - sheet.x]) / Math.max(1e-6, high - low)) * 1024) * 4; c[0] = burst[k]; c[1] = burst[k + 1]; c[2] = burst[k + 2]; c[3] = burst[k + 3]; } : set.PntT === 'GrFl' ? gradientInk(set, wide, s, ink) : set.PntT === 'Ptrn' ? patternInk(set, box, s, doc, fixed) : colorOf(set['Clr '], ink);
        if (color) out.push({ ...paint(sheet, m, color, mode, opacity, kind), under: set.Styl === 'OutF', inside: false });
      } else if (kind === 'bevel') {
        for (const x of bevel(set, { sheet, a, w, h, n, px, light, edge, ink, doc })) out.push(x);
      }
    }
    return out;
  }

  // Raised edges: light on the sides that look at the lamp and shadow on the others
  function bevel(set, { sheet, a, w, h, n, px, light, edge, ink, doc }) {
    const size = Math.max(1, px(set.blur));
    const style = set.bvlS;
    const d = edge();
    const up = new Float32Array(n);
    if (set.bvlT === 'SfBL' || !set.bvlT) { const m = blurred(a, w, h, size); for (let i = 0; i < n; i++) up[i] = m[i] * size; } else for (let i = 0; i < n; i++) up[i] = style === 'OtrB' ? cut(1 - d[i] / size) * size : style === 'InrB' ? cut(-d[i] / size) * size : cut(0.5 - d[i] / size) * size;
    const soft = blurred(up, w, h, px(set.Sftn));
    const turn = light(set);
    const tall = num(set.uglg ? doc.lightUp : set.Lald, 30) * Math.PI / 180;
    const lamp = [Math.cos(turn) * Math.cos(tall), -Math.sin(turn) * Math.cos(tall), Math.sin(tall)];
    const deep = num(set.srgR, 100) / 100 * (set.bvlD === 'Out ' ? -1 : 1);
    const [hi, lo] = [new Float32Array(n), new Float32Array(n)];
    const flat = lamp[2];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = (soft[i + 1] - soft[i - 1]) / 2 * deep;
      const gy = (soft[i + w] - soft[i - w]) / 2 * deep;
      const lit = (-gx * lamp[0] - gy * lamp[1] + lamp[2]) / Math.sqrt(gx * gx + gy * gy + 1) - flat;
      const where = style === 'InrB' ? a[i] : style === 'OtrB' ? 1 - a[i] : 1;
      if (lit > 0) hi[i] = cut(lit / (1 - flat)) * where; else lo[i] = cut(-lit / Math.max(0.2, flat)) * where;
    }
    return [
      { ...paint(sheet, hi, colorOf(set.hglC, ink), modeOf(set.hglM), num(set.hglO, 75) / 100, 'bevel') },
      { ...paint(sheet, lo, colorOf(set.sdwC, ink), modeOf(set.sdwM), num(set.sdwO, 75) / 100, 'bevel') },
    ];
  }

  /* LAYERS THAT CHANGE THE COLORS BELOW. Each gives a function for a whole picture: it changes red, green and blue. */

  const clamp = (x) => (x < 0 ? 0 : x > 255 ? 255 : x);
  const byTable = (tables) => (d) => { const [r, g, b] = tables; for (let i = 0; i < d.length; i += 4) { d[i] = r[d[i]]; d[i + 1] = g[d[i + 1]]; d[i + 2] = b[d[i + 2]]; } };
  const gray = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
  const each = (f) => (d) => { const o = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { f(d[i], d[i + 1], d[i + 2], o); d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; } };

  function change(key, b, ink, mode) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const u = (i) => v.getUint16(i);
    const i16 = (i) => v.getInt16(i);
    const join = (all) => byTable((mode === 1 ? [1, 1, 1] : [1, 2, 3]).map((c) => Float32Array.from({ length: 256 }, (_, i) => all[0][Math.round(all[c][i])]))); // each color, then all
    if (mode === 4) return null; // made for inks
    switch (key) {
      case 'nvrt': return each((r, g, bl, o) => { o[0] = 255 - r; o[1] = 255 - g; o[2] = 255 - bl; });
      case 'post': { const n = u(0); const t = Float32Array.from({ length: 256 }, (_, i) => Math.round(Math.min(n - 1, Math.floor(i * n / 256)) * 255 / (n - 1))); return byTable([t, t, t]); }
      case 'thrs': { const n = u(0); return each((r, g, bl, o) => { o[0] = o[1] = o[2] = Math.round(gray(r, g, bl)) >= n ? 255 : 0; }); }
      case 'levl': {
        const one = (c) => { const p = 2 + c * 10; const [l, h, ol, oh, g] = [u(p), u(p + 2), u(p + 4), u(p + 6), u(p + 8) / 100]; return Float32Array.from({ length: 256 }, (_, i) => clamp(ol + cut((i - l) / Math.max(1, h - l)) ** (1 / (g || 1)) * (oh - ol))); };
        return join([0, 1, 2, 3].map(one));
      }
      case 'curv': {
        const all = [0, 1, 2, 3].map(() => tableOf([]));
        const table = b[0] === 1 || false;
        const bits = v.getUint32(3);
        let p = 7;
        for (let c = 0; c < 32 && p < b.length - 1; c++) {
          if (!(bits >>> c & 1)) continue;
          if (table) { if (c < 4) all[c] = Float32Array.from(b.subarray(p, p + 256)); p += 256; continue; }
          const n = u(p);
          p += 2;
          const list = [];
          for (let k = 0; k < n; k++, p += 4) list.push([u(p + 2), u(p)]);
          if (c < 4 && n > 1) all[c] = tableOf(list);
        }
        return join(all);
      }
      case 'brit': case 'CgEd': {
        const set = key === 'CgEd' ? listIn(b, 4) : { Brgh: i16(0), Cntr: i16(2), useLegacy: true };
        const [br, co] = [num(set.Brgh), num(set.Cntr)];
        let t;
        if (set.useLegacy) t = Float32Array.from({ length: 256 }, (_, i) => { const x = i + br; const m = 127; return clamp(co >= 100 ? (x > m ? 255 : 0) : (x - m) * (co < 0 ? 1 + co / 100 : 1 / (1 - co / 100)) + m); });
        else {
          // the lighter and darker parts stay, the middle moves
          const a = tableOf(br >= 0 ? [[0, 0], [130 - br * 0.26, 130 + br * 0.51], [255, 255]] : [[0, 0], [130 - br * 0.51, 130 + br * 0.26], [255, 255]]);
          const c = tableOf([[0, 0], [64, clamp(64 - co * 0.3)], [192, clamp(192 + co * 0.3)], [255, 255]]);
          t = a.map((x) => c[Math.round(x)]);
        }
        return byTable([t, t, t]);
      }
      case 'expA': { const [e, o, g] = [v.getFloat32(2), v.getFloat32(6), v.getFloat32(10)]; const t = Float32Array.from({ length: 256 }, (_, i) => clamp((Math.max(0, (i / 255) ** 2.2 * 2 ** e + o) ** (1 / (g || 1))) ** (1 / 2.2) * 255)); return byTable([t, t, t]); }
      case 'blnc': {
        const s = [0, 1, 2].map((k) => [0, 1, 2].map((c) => i16(k * 6 + c * 2)));
        const keep = b[18];
        const part = (x, k) => (k === 0 ? cut((x - 85) / -64 + 0.5) * 0.7 : k === 2 ? cut((x + 85 - 255) / 64 + 0.5) * 0.7 : cut((x - 85) / 64 + 0.5) * cut((x + 85 - 255) / -64 + 0.5) * 0.7);
        const t = [0, 1, 2].map((c) => Float32Array.from({ length: 256 }, (_, i) => clamp(i + [0, 1, 2].reduce((n, k) => n + s[k][c] * part(i, k), 0))));
        return each((r, g, bl, o) => {
          o[0] = t[0][r]; o[1] = t[1][g]; o[2] = t[2][bl];
          if (!keep) return;
          const l = (Math.max(r, g, bl) + Math.min(r, g, bl)) / 510;
          const now = toHsl(o[0], o[1], o[2]);
          fromHsl(now[0], now[1], l, o);
        });
      }
      case 'hue2': case 'hue ': {
        const paint_ = b[2];
        const [ch, cs, cl] = [i16(4), i16(6), i16(8)];
        const [mh, ms, ml] = [i16(10), i16(12), i16(14)];
        const lightly = (o, l) => { const k = l / 100; for (let c = 0; c < 3; c++) o[c] = k < 0 ? o[c] * (1 + k) : o[c] + (255 - o[c]) * k; };
        if (paint_) return each((r, g, bl, o) => { fromHsl((ch + 360) % 360 / 360, cs / 100, (Math.max(r, g, bl) + Math.min(r, g, bl)) / 510, o); lightly(o, cl); });
        const parts = [];
        for (let k = 0, p = 16; k < 6 && p + 14 <= b.length; k++, p += 14) { const x = [0, 2, 4, 6, 8, 10, 12].map((q) => i16(p + q)); if (x[4] || x[5] || x[6]) parts.push(x); }
        return each((r, g, bl, o) => {
          const [hh, ss, ll] = toHsl(r, g, bl);
          let [dh, ds, dl] = [mh, ms, ml];
          for (const [a, b_, c, d, x, y, z] of parts) {
            const q = hh * 360;
            const from = (p) => (((p - a) % 360) + 360) % 360;
            const [e, f, k, m] = [from(q), from(b_), from(c), from(d)];
            const how = e < f ? e / (f || 1) : e <= k ? 1 : e < m ? 1 - (e - k) / (m - k || 1) : 0;
            dh += x * how; ds += y * how * (ss > 0 ? 1 : 0); dl += z * how * (Math.max(r, g, bl) - Math.min(r, g, bl)) / 255;
          }
          const more = ds / 100;
          fromHsl((((hh + dh / 360) % 1) + 1) % 1, cut(more < 0 ? ss * (1 + more) : more >= 1 ? (ss > 0 ? 1 : 0) : ss / Math.max(1e-3, 1 - more)), ll, o);
          lightly(o, dl);
        });
      }
      case 'phfl': {
        const ver = u(0);
        let c;
        let p;
        if (ver === 3) { const [X, Y, Z] = [2, 6, 10].map((q) => v.getInt32(q) / 65536 / 100); c = [3.1339 * X - 1.6169 * Y - 0.4906 * Z, -0.9788 * X + 1.9161 * Y + 0.0335 * Z, 0.0719 * X - 0.2290 * Y + 1.4052 * Z].map((x) => cut(x) ** (1 / 2.2)); p = 14; } else { const sp = u(2); const q = [4, 6, 8, 10].map((x) => u(x)); c = sp === 0 ? q.slice(0, 3).map((x) => x / 65535) : sp === 7 ? labOf(q[0] / 100, i16(6) / 100, i16(8) / 100) : [1, 1, 1]; p = 12; }
        const thick = v.getUint32(p) / 100;
        const keep = b[p + 4];
        return each((r, g, bl, o) => {
          const was = [r, g, bl];
          for (let k = 0; k < 3; k++) o[k] = was[k] * (1 - thick + thick * c[k]);
          if (keep) { const d = gray(r, g, bl) / Math.max(1, gray(...o)); for (let k = 0; k < 3; k++) o[k] = clamp(o[k] * d); }
        });
      }
      case 'mixr': {
        const mono = u(2);
        const rows = [0, 1, 2].map((k) => { const q = 4 + (mono ? 0 : k) * 10; return [i16(q) / 100, i16(q + 2) / 100, i16(q + 4) / 100, i16(q + 8) / 100 * 255]; });
        return each((r, g, bl, o) => { for (let k = 0; k < 3; k++) o[k] = clamp(rows[k][0] * r + rows[k][1] * g + rows[k][2] * bl + rows[k][3]); });
      }
      case 'selc': {
        const whole = u(2);
        const at = (k) => [0, 2, 4, 6].map((q) => i16(4 + k * 8 + q) / 100);
        const sets = Array.from({ length: 10 }, (_, k) => at(k));
        return each((r, g, bl, o) => {
          const [x, y] = [Math.max(r, g, bl), Math.min(r, g, bl)];
          const m = r + g + bl - x - y;
          const was = [r, g, bl];
          const to = [r, g, bl];
          const add = (set, much) => { if (much <= 0) return; for (let c = 0; c < 3; c++) { const q = 1 - was[c] / 255; const d = (-1 - set[c]) * set[3] - set[c]; to[c] += Math.max(-q * 0 - was[c] / 255, Math.min(1 - was[c] / 255, d * (whole ? 1 : q))) * much; } };
          const key_ = [r === x ? 1 : 0, r === y ? 4 : 0, g === x ? 3 : 0, g === y ? 6 : 0, bl === x ? 5 : 0, bl === y ? 2 : 0];
          for (const k of key_) if (k) add(sets[k], k % 2 ? x - m : m - y);
          if (y > 127) add(sets[7], (y - 127.5) * 2);
          if (x > 0 && y < 255) add(sets[8], 255 - (Math.abs(x - 127.5) + Math.abs(y - 127.5)));
          if (x < 128) add(sets[9], (127.5 - x) * 2);
          for (let c = 0; c < 3; c++) o[c] = clamp(to[c]);
        });
      }
      case 'blwh': {
        const set = listIn(b, 4);
        const k = ['Rd  ', 'Yllw', 'Grn ', 'Cyn ', 'Bl  ', 'Mgnt'].map((x) => num(set[x], 50) / 100);
        const tint = set.useTint ? toHsl(...colorOf(set.tintColor, ink)) : null;
        return each((r, g, bl, o) => {
          const [x, y] = [Math.max(r, g, bl), Math.min(r, g, bl)];
          const m = r + g + bl - x - y;
          const main = r === x ? 0 : g === x ? 2 : 4;
          const pair = bl === y ? 1 : r === y ? 3 : 5;
          const q = clamp(y + (x - m) * k[main] + (m - y) * k[pair]);
          if (tint) fromHsl(tint[0], tint[1], q / 255, o); else o[0] = o[1] = o[2] = q;
        });
      }
      case 'vibA': {
        const set = listIn(b, 4);
        const [vi, sa] = [num(set.vibrance) / 100, num(set.Strt) / 100];
        return each((r, g, bl, o) => {
          const l = gray(r, g, bl);
          const s = (Math.max(r, g, bl) - Math.min(r, g, bl)) / 255;
          const k = (1 + sa) * (1 + vi * (vi > 0 ? (1 - s) * 0.9 : 0.6));
          o[0] = clamp(l + (r - l) * k); o[1] = clamp(l + (g - l) * k); o[2] = clamp(l + (bl - l) * k);
        });
      }
      case 'grdm': {
        // written down in its own way
        let p = 2;
        const back = b[p];
        p += 2;
        const ver = u(0);
        if (ver === 3) p += 4;
        const n = v.getUint32(p);
        p += 4 + n * 2;
        const many = u(p);
        p += 2;
        const colors = [];
        for (let k = 0; k < many; k++, p += 20) { const sp = u(p + 8); const q = [10, 12, 14, 16].map((x) => u(p + x)); colors.push({ Lctn: v.getUint32(p), Mdpn: v.getUint32(p + 4), 'Clr ': sp === 0 ? { 'Rd  ': q[0] / 257, 'Grn ': q[1] / 257, 'Bl  ': q[2] / 257 } : sp === 1 ? { 'H   ': q[0] / 65535 * 360, Strt: q[1] / 655.35, Brgh: q[2] / 655.35 } : sp === 8 ? { 'Gry ': 100 - q[0] / 100 } : { 'Rd  ': 0, 'Grn ': 0, 'Bl  ': 0 } }); }
        const most = Math.max(4096, ...colors.map((x) => x.Lctn));
        const ramp = rampOf({ Clrs: colors.map((x) => ({ ...x, Lctn: x.Lctn / most * 4096 })), Intr: 4096 }, ink, back);
        return each((r, g, bl, o) => { const k = Math.round(gray(r, g, bl) / 255 * 1024) * 4; o[0] = ramp[k]; o[1] = ramp[k + 1]; o[2] = ramp[k + 2]; });
      }
      default: return null;
    }
  }

  const labOf = (l, a, b) => { const y = (l + 16) / 116; const back = (x) => (x ** 3 > 0.008856 ? x ** 3 : (x - 16 / 116) / 7.787); const [X, Y, Z] = [0.9642 * back(y + a / 500), back(y), 0.8249 * back(y - b / 200)]; return [3.1339 * X - 1.6169 * Y - 0.4906 * Z, -0.9788 * X + 1.9161 * Y + 0.0335 * Z, 0.0719 * X - 0.2290 * Y + 1.4052 * Z].map((x) => cut(x) ** (1 / 2.2)); };
  function toHsl(r, g, b) {
    const [x, y] = [Math.max(r, g, b), Math.min(r, g, b)];
    const l = (x + y) / 510;
    const d = (x - y) / 255;
    if (d <= 0) return [0, 0, l];
    const h = x === r ? (g - b) / (x - y) + (g < b ? 6 : 0) : x === g ? (b - r) / (x - y) + 2 : (r - g) / (x - y) + 4;
    return [h / 6, Math.min(1, d / (1 - Math.abs(2 * l - 1) || 1)), l];
  }
  function fromHsl(h, s, l, o) {
    const a = s * Math.min(l, 1 - l);
    const f = (n) => { const k = (n + h * 12) % 12; return (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
    o[0] = f(0); o[1] = f(8); o[2] = f(4);
  }

  return { read, draw, blurred: (a, w, h, sigma) => blurred(a, w, h, sigma / SOFT), change, listIn, colorOf, patternsIn, gradientInk, patternInk };
})();
