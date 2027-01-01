/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Draws the slides of a PowerPoint file (.pptx) as a part of the page. Used by slides.js, which changes them.
// A slide takes much from its layout, and that from its master: places, sizes of words, colors. `chain` is that line.

'use strict';

const slideView = (() => {
  const PX = 9525;                          // of the units of PowerPoint in one point of the screen
  const SHOWN = ['sp', 'pic', 'graphicFrame', 'grpSp', 'cxnSp', 'AlternateContent', 'contentPart'];
  const NAMED = { black: '000000', white: 'ffffff', red: 'ff0000', green: '008000', blue: '0000ff', yellow: 'ffff00', gray: '808080', orange: 'ffa500', purple: '800080' };
  const DASH = { dash: [4, 3], lgDash: [8, 3], dashDot: [4, 3, 1, 3], lgDashDot: [8, 3, 1, 3], sysDash: [3, 1], sysDot: [1, 1], dot: [1, 3], sysDashDot: [3, 1, 1, 1] };

  const num = (el, name, or = 0) => { const x = el ? el.getAttribute(name) : null; return x === null || x === '' || Number.isNaN(Number(x)) ? or : Number(x); };
  const on = (el, name) => { const x = el ? el.getAttribute(name) : null; return x === null ? undefined : x === '1' || x === 'true'; };
  const all = (el, name) => (el ? [...el.getElementsByTagNameNS('*', name)] : []);
  const kids = (el, name) => (el ? [...el.children].filter((x) => !name || x.localName === name) : []);
  // rIds, in the namespace of the file
  const link = (el, name = 'embed') => { const x = el && [...el.attributes].find((a) => a.localName === name && a.namespaceURI); return x ? x.value : ''; };
  const px = (x) => Math.round(x / PX * 100) / 100;

  /* COLORS */

  function toHsl([r, g, b]) {
    [r, g, b] = [r / 255, g / 255, b / 255];
    const [hi, lo] = [Math.max(r, g, b), Math.min(r, g, b)];
    const d = hi - lo;
    const l = (hi + lo) / 2;
    const h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  }

  function toRgb([h, s, l]) {
    const a = s * Math.min(l, 1 - l);
    const f = (n) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
    return [f(0), f(8), f(4)];
  }

  // `el` holds a color: srgbClr, schemeClr and so on. Gives rgb() or nothing.
  function color(el, ctx) {
    const c = el && [...el.children].find((x) => /Clr$/.test(x.localName));
    if (!c) return '';
    const val = c.getAttribute('val') || '';
    let hex = '';
    if (c.localName === 'srgbClr') hex = val;
    else if (c.localName === 'sysClr') hex = c.getAttribute('lastClr') || (val === 'window' ? 'ffffff' : '000000');
    else if (c.localName === 'prstClr') hex = NAMED[val] || '808080';
    else if (c.localName === 'scrgbClr') hex = ['r', 'g', 'b'].map((x) => Math.round(255 * (num(c, x) / 100000) ** (1 / 2.2)).toString(16).padStart(2, '0')).join('');
    else if (c.localName === 'hslClr') hex = toRgb([num(c, 'hue') / 60000, num(c, 'sat') / 100000, num(c, 'lum') / 100000]).map((x) => x.toString(16).padStart(2, '0')).join('');
    else if (val === 'phClr') hex = ctx.ph || '000000';
    else hex = ctx.theme.colors[ctx.map[val] || val] || '000000';
    let rgb = [0, 2, 4].map((i) => parseInt(hex.substr(i, 2), 16) || 0);
    let clear = 1;
    for (const x of c.children) {
      const v = num(x, 'val') / 100000;
      const name = x.localName;
      if (name === 'alpha') clear = v;
      else if (name === 'tint') rgb = rgb.map((y) => Math.round(y * v + 255 * (1 - v)));
      else if (name === 'shade') rgb = rgb.map((y) => Math.round(y * v));
      else if (/^(lum|sat)(Mod|Off)$/.test(name)) {
        const hsl = toHsl(rgb);
        const at = name.startsWith('lum') ? 2 : 1;
        hsl[at] = Math.min(1, Math.max(0, name.endsWith('Mod') ? hsl[at] * v : hsl[at] + v));
        rgb = toRgb(hsl);
      }
    }
    return clear < 1 ? `rgba(${rgb.join(', ')}, ${clear})` : `rgb(${rgb.join(', ')})`;
  }

  const hexOf = (css) => (css.match(/\d+/g) || [0, 0, 0]).slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join('');

  // The fill of a shape: { css } for a box, and { color } when it is only one. null: none is named.
  function fillOf(el, ctx) {
    const f = el && [...el.children].find((x) => /Fill$/.test(x.localName));
    if (!f) return null;
    if (f.localName === 'solidFill') { const c = color(f, ctx); return c ? { css: c, color: c } : null; }
    if (f.localName === 'noFill') return { css: '', color: '' };
    if (f.localName === 'grpFill') return ctx.group || { css: '', color: '' };
    if (f.localName === 'pattFill') { const c = color(xmlKid(f, 'bgClr'), ctx) || color(xmlKid(f, 'fgClr'), ctx); return { css: c, color: c }; }
    if (f.localName === 'blipFill') { const src = ctx.pics[link(xmlKid(f, 'blip'))]; return { css: src ? `center / ${xmlKid(f, 'tile') ? 'auto' : '100% 100%'} url("${src}")` : '', color: '' }; }
    const stops = kids(xmlKid(f, 'gsLst'), 'gs').map((x) => [num(x, 'pos') / 1000, color(x, ctx)]).sort((a, b) => a[0] - b[0]);
    if (!stops.length) return null;
    const list = stops.map(([at, c]) => `${c} ${at}%`).join(', ');
    return { css: xmlKid(f, 'path') ? `radial-gradient(${stops.map(([at, c]) => `${c} ${at}%`).join(', ')})` : `linear-gradient(${num(xmlKid(f, 'lin'), 'ang') / 60000 + 90}deg, ${list})`, color: stops[stops.length >> 1][1] };
  }

  /* SHAPES */

  // How much of a shape is not for words: left, top, right, bottom
  const ROOM = {
    ellipse: [0.146, 0.146, 0.146, 0.146], flowChartConnector: [0.146, 0.146, 0.146, 0.146], diamond: [0.25, 0.25, 0.25, 0.25], flowChartDecision: [0.25, 0.25, 0.25, 0.25],
    triangle: [0.25, 0.5, 0.25, 0], rtTriangle: [0.083, 0.583, 0.417, 0.083], star5: [0.31, 0.38, 0.31, 0.25], star4: [0.36, 0.36, 0.36, 0.36], star6: [0.25, 0.25, 0.25, 0.25], star8: [0.15, 0.15, 0.15, 0.15],
    hexagon: [0.12, 0.12, 0.12, 0.12], pentagon: [0.19, 0.24, 0.19, 0], heart: [0.17, 0.25, 0.17, 0.33], can: [0, 0.24, 0, 0], donut: [0.146, 0.146, 0.146, 0.146],
  };

  const poly = (list) => 'M' + list.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L') + 'Z';

  // The outline of a shape as an SVG path
  function outline(pr, w, h) {
    const g = xmlKid(pr, 'prstGeom');
    if (!g) {
      const own = xmlKid(pr, 'custGeom', 'pathLst');
      return own ? freeform(own, w, h) : poly([[0, 0], [w, 0], [w, h], [0, h]]);
    }
    const least = Math.min(w, h);
    const adj = (i, or) => { const x = kids(xmlKid(g, 'avLst'), 'gd')[i]; const m = x && /val (-?\d+)/.exec(x.getAttribute('fmla')); return (m ? Number(m[1]) : or) / 100000; };
    const p = (...list) => poly(list.map(([x, y]) => [x * w, y * h]));
    const round = (a, b = a, c = a, d = a) => `M${a} 0H${w - b}A${b} ${b} 0 0 1 ${w} ${b}V${h - c}A${c} ${c} 0 0 1 ${w - c} ${h}H${d}A${d} ${d} 0 0 1 0 ${h - d}V${a}A${a} ${a} 0 0 1 ${a} 0Z`;
    const oval = (a = w / 2, b = h / 2) => `M${w / 2 - a} ${h / 2}a${a} ${b} 0 1 0 ${a * 2} 0a${a} ${b} 0 1 0 ${-a * 2} 0Z`;
    const star = (n, inner) => poly(Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? inner : 1; const t_ = Math.PI * (i / n - 0.5); return [w / 2 * (1 + r * Math.cos(t_)), h / 2 * (1 + r * Math.sin(t_))]; }));
    const regular = (n, turn = -0.5) => poly(Array.from({ length: n }, (_, i) => { const t_ = Math.PI * (2 * i / n + turn); return [w / 2 * (1 + Math.cos(t_)), h / 2 * (1 + Math.sin(t_))]; }));
    const kind = g.getAttribute('prst');
    const head = (wide, high) => Math.min(0.9, adj(1, 50000) * high / wide);
    const thin = (1 - adj(0, 50000)) / 2;
    switch (kind) {
      case 'roundRect': case 'flowChartAlternateProcess': case 'wedgeRoundRectCallout': return round(least * Math.min(0.5, kind === 'roundRect' ? adj(0, 16667) : 0.16667));
      case 'round2SameRect': { const r = least * adj(0, 16667); return round(r, r, 0, 0); }
      case 'round1Rect': return round(0, least * adj(0, 16667), 0, 0);
      case 'round2DiagRect': { const r = least * adj(0, 16667); return round(r, 0, r, 0); }
      case 'snip1Rect': { const r = least * adj(0, 16667); return poly([[0, 0], [w - r, 0], [w, r], [w, h], [0, h]]); }
      case 'flowChartTerminator': return round(least / 2);
      case 'ellipse': case 'flowChartConnector': case 'wedgeEllipseCallout': return oval();
      case 'donut': { const r = least * adj(0, 25000); return oval() + oval(Math.max(0, w / 2 - r), Math.max(0, h / 2 - r)); }
      case 'frame': { const r = least * adj(0, 12500); return poly([[0, 0], [w, 0], [w, h], [0, h]]) + poly([[r, r], [r, h - r], [w - r, h - r], [w - r, r]]); }
      case 'triangle': case 'flowChartExtract': return p([kind === 'triangle' ? adj(0, 50000) : 0.5, 0], [1, 1], [0, 1]);
      case 'rtTriangle': return p([0, 0], [1, 1], [0, 1]);
      case 'diamond': case 'flowChartDecision': return p([0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]);
      case 'parallelogram': case 'flowChartInputOutput': { const r = least * adj(0, 25000) / w; return p([r, 0], [1, 0], [1 - r, 1], [0, 1]); }
      case 'trapezoid': { const r = least * adj(0, 25000) / w; return p([r, 0], [1 - r, 0], [1, 1], [0, 1]); }
      case 'pentagon': return regular(5);
      case 'hexagon': { const r = least * adj(0, 25000) / w; return p([r, 0], [1 - r, 0], [1, 0.5], [1 - r, 1], [r, 1], [0, 0.5]); }
      case 'octagon': { const r = least * adj(0, 29289); return poly([[r, 0], [w - r, 0], [w, r], [w, h - r], [w - r, h], [r, h], [0, h - r], [0, r]]); }
      case 'homePlate': { const r = 1 - least * adj(0, 50000) / w; return p([0, 0], [r, 0], [1, 0.5], [r, 1], [0, 1]); }
      case 'chevron': { const r = least * adj(0, 50000) / w; return p([0, 0], [1 - r, 0], [1, 0.5], [1 - r, 1], [0, 1], [r, 0.5]); }
      case 'rightArrow': { const r = 1 - head(w, least); return p([0, thin], [r, thin], [r, 0], [1, 0.5], [r, 1], [r, 1 - thin], [0, 1 - thin]); }
      case 'leftArrow': { const r = head(w, least); return p([1, thin], [r, thin], [r, 0], [0, 0.5], [r, 1], [r, 1 - thin], [1, 1 - thin]); }
      case 'downArrow': { const r = 1 - head(h, least); return p([thin, 0], [thin, r], [0, r], [0.5, 1], [1, r], [1 - thin, r], [1 - thin, 0]); }
      case 'upArrow': { const r = head(h, least); return p([thin, 1], [thin, r], [0, r], [0.5, 0], [1, r], [1 - thin, r], [1 - thin, 1]); }
      case 'leftRightArrow': { const r = Math.min(0.5, head(w, least)); return p([0, 0.5], [r, 0], [r, thin], [1 - r, thin], [1 - r, 0], [1, 0.5], [1 - r, 1], [1 - r, 1 - thin], [r, 1 - thin], [r, 1]); }
      case 'mathPlus': case 'plus': { const r = (kind === 'plus' ? adj(0, 25000) : 0.38) * least; return poly([[r, 0], [w - r, 0], [w - r, r], [w, r], [w, h - r], [w - r, h - r], [w - r, h], [r, h], [r, h - r], [0, h - r], [0, r], [r, r]]); }
      case 'star4': return star(4, 0.38);
      case 'star5': return star(5, 0.382);
      case 'star6': return star(6, 0.577);
      case 'star8': return star(8, 0.75);
      case 'heart': return `M${w / 2} ${h / 4}C${w * 0.72} ${-h * 0.2} ${w * 1.25} ${h / 4} ${w / 2} ${h}C${-w * 0.25} ${h / 4} ${w * 0.28} ${-h * 0.2} ${w / 2} ${h / 4}Z`;
      case 'line': case 'straightConnector1': return `M0 0L${w} ${h}`;
      case 'bentConnector3': { const r = w * adj(0, 50000); return `M0 0H${r}V${h}H${w}`; }
      case 'bentConnector2': return `M0 0H${w}V${h}`;
      case 'curvedConnector3': return `M0 0C${w / 2} 0 ${w / 2} ${h} ${w} ${h}`;
      case 'can': case 'flowChartMagneticDisk': { const r = h * 0.12; return `M0 ${r}A${w / 2} ${r} 0 0 1 ${w} ${r}V${h - r}A${w / 2} ${r} 0 0 1 0 ${h - r}Z`; }
      default: return poly([[0, 0], [w, 0], [w, h], [0, h]]);
    }
  }

  function freeform(list, w, h) {
    let d = '';
    for (const path of kids(list, 'path')) {
      const [sx, sy] = [w / (num(path, 'w') || w * PX), h / (num(path, 'h') || h * PX)];
      const pts = (el) => kids(el, 'pt').map((x) => [num(x, 'x') * sx, num(x, 'y') * sy]);
      let at = [0, 0];
      for (const x of path.children) {
        const q = pts(x);
        const say = q.map((y) => y.map((z) => z.toFixed(2)).join(' ')).join(' ');
        if (x.localName === 'moveTo') d += 'M' + say;
        else if (x.localName === 'lnTo') d += 'L' + say;
        else if (x.localName === 'cubicBezTo') d += 'C' + say;
        else if (x.localName === 'quadBezTo') d += 'Q' + say;
        else if (x.localName === 'close') d += 'Z';
        else if (x.localName === 'arcTo') {
          const [rx, ry] = [num(x, 'wR') * sx, num(x, 'hR') * sy];
          const [a, turn] = [num(x, 'stAng') / 60000 * Math.PI / 180, num(x, 'swAng') / 60000 * Math.PI / 180];
          const to = [at[0] - rx * Math.cos(a) + rx * Math.cos(a + turn), at[1] - ry * Math.sin(a) + ry * Math.sin(a + turn)];
          d += `A${rx} ${ry} 0 ${Math.abs(turn) > Math.PI ? 1 : 0} ${turn > 0 ? 1 : 0} ${to[0].toFixed(2)} ${to[1].toFixed(2)}`;
          q.push(to);
        }
        if (q.length) at = q[q.length - 1];
      }
    }
    return d;
  }

  const SVG = 'http://www.w3.org/2000/svg';
  const svg = (name, attrs) => { const el = document.createElementNS(SVG, name); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v); return el; };
  const box = (cls, css) => { const el = document.createElement('div'); el.className = cls; Object.assign(el.style, css); return el; };

  // A line that lies flat has no height, and then nothing would be drawn.
  function canvas(w, h) {
    const [a, b] = [Math.max(w, 1), Math.max(h, 1)];
    const el = svg('svg', { class: 'sd-shape', viewBox: `0 0 ${a} ${b}` });
    Object.assign(el.style, { width: a + 'px', height: b + 'px' });
    return el;
  }

  // The line around a shape. `style` is the look that the theme gives.
  function lineOf(pr, style, ctx) {
    const ln = xmlKid(pr, 'ln');
    const ref = xmlKid(style, 'lnRef');
    const named = fillOf(ln, ctx);
    if (named && !named.color) return null;
    const c = named ? named.color : num(ref, 'idx') ? color(ref, ctx) : '';
    if (!c) return null;
    const wide = px(num(ln, 'w', [9525, 12700, 19050][Math.max(0, num(ref, 'idx', 1) - 1)] || 9525));
    const dash = DASH[(xmlKid(ln, 'prstDash') || { getAttribute: () => '' }).getAttribute('val')];
    const end = (name) => { const x = xmlKid(ln, name); return !!x && !['none', null].includes(x.getAttribute('type')); };
    return { color: c, wide: Math.max(0.75, wide), dash: dash && dash.map((x) => x * wide).join(' '), head: end('headEnd'), tail: end('tailEnd') };
  }

  let marks = 0;
  function drawn(d, w, h, fill, line) {
    const el = canvas(w, h);
    const one = svg('path', { d, fill: fill && fill.color && fill.css === fill.color ? fill.color : 'none', 'fill-rule': 'evenodd' });
    if (line) {
      for (const [k, v] of Object.entries({ stroke: line.color, 'stroke-width': line.wide, 'stroke-dasharray': line.dash || '' })) if (v) one.setAttribute(k, v);
      if (line.head || line.tail) {
        const id = 'sd-mark' + marks++;
        const m = svg('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 4.5, markerHeight: 4.5, orient: 'auto-start-reverse' });
        m.append(svg('path', { d: 'M0 0L10 5L0 10Z', fill: line.color }));
        el.append(m);
        if (line.head) one.setAttribute('marker-start', `url(#${id})`);
        if (line.tail) one.setAttribute('marker-end', `url(#${id})`);
      }
    }
    el.append(one);
    return el;
  }

  /* WORDS */

  const phOf = (sp) => { for (const x of sp.children) if (/^nv/.test(x.localName)) return xmlKid(x, 'nvPr', 'ph'); return null; };
  const KIN = { ctrTitle: 'title', subTitle: 'body', obj: 'body', '': 'body' };

  // The shape itself, then the one of the layout and the one of the master that it stands in
  function chainOf(sp, ctx) {
    const ph = phOf(sp);
    const chain = [sp];
    if (!ph) return chain;
    let [type, idx] = [ph.getAttribute('type') || '', ph.getAttribute('idx') || '0'];
    for (const part of ctx.above) {
      const list = all(part, 'sp').concat(all(part, 'pic')).map((x) => [x, phOf(x)]).filter(([, p]) => p);
      const found = list.find(([, p]) => (p.getAttribute('idx') || '0') === idx && idx !== '0' && part === ctx.above[0])
        || list.find(([, p]) => (p.getAttribute('type') || '') === type)
        || list.find(([, p]) => (KIN[p.getAttribute('type') || ''] || p.getAttribute('type')) === (KIN[type] || type));
      if (!found) continue;
      chain.push(found[0]);
      type = found[1].getAttribute('type') || type;
      idx = found[1].getAttribute('idx') || idx;
    }
    chain.kind = KIN[type] || type;
    return chain;
  }

  const bodyOf = (sp) => kids(sp).find((x) => x.localName === 'txBody') || null;

  // All that says something about the words of one level, the nearest first
  // The color that the look of a shape gives comes after its own, and before what all slides have.
  function levels(chain, level, ctx) {
    const name = `lvl${level + 1}pPr`;
    const style = { title: 'titleStyle', body: 'bodyStyle' }[chain.kind] || 'otherStyle';
    const near = chain.map((x) => xmlKid(bodyOf(x), 'lstStyle', name)).filter(Boolean);
    return Object.assign([...near, xmlKid(ctx.master, 'txStyles', style, name), chain.kind ? null : xmlKid(ctx.words, name)].filter(Boolean), { near: near.length });
  }

  const fontOf = (face, ctx) => {
    const name = face === '+mj-lt' ? ctx.theme.major : !face || face === '+mn-lt' ? ctx.theme.minor : face;
    const kind = /mono|courier|consolas/i.test(name) ? 'monospace' : /times|georgia|garamond|cambria|serif|palatino|bodoni|baskerville|century|book/i.test(name) && !/sans|gothic/i.test(name) ? 'serif' : "'Player Text', system-ui, sans-serif";
    return `"${String(name).replace(/["\\;{}]/g, '')}", ${kind}`;
  };

  // How words look: everything in points of the screen
  function lookOf(list, ctx, extra = {}) {
    const find = (get) => { for (const x of list) { const v = x ? get(x) : undefined; if (v !== undefined && v !== '' && v !== null) return v; } return undefined; };
    const caps = find((x) => x.getAttribute('cap') || undefined);
    const base = find((x) => (x.hasAttribute('baseline') ? num(x, 'baseline') : undefined)) || 0;
    const inkOf = (x) => { const f = x && fillOf(x, ctx); return f && f.color ? f.color : ''; };
    const fill = list.slice(0, (extra.near || 0) + 1).map(inkOf).find(Boolean) || extra.color || list.map(inkOf).find(Boolean);
    return {
      size: (find((x) => num(x, 'sz') || undefined) || 1800) / 100 * 4 / 3 * (extra.scale || 1),
      bold: find((x) => on(x, 'b')) ?? extra.bold ?? false,
      ital: find((x) => on(x, 'i')) || false,
      line: [!['none', undefined].includes(find((x) => x.getAttribute('u') || undefined)) && 'underline', !['noStrike', undefined].includes(find((x) => x.getAttribute('strike') || undefined)) && 'line-through'].filter(Boolean).join(' '),
      color: extra.link || fill || ctx.ink,
      font: fontOf(find((x) => { const f = xmlKid(x, 'latin'); return f ? f.getAttribute('typeface') : undefined; }) || extra.font, ctx),
      caps: caps === 'all', small: caps === 'small', base,
    };
  }

  function paint(span, look) {
    const s = span.style;
    s.fontSize = Math.round(look.size * 100) / 100 + 'px';
    s.fontWeight = look.bold ? '700' : '400';
    if (look.ital) s.fontStyle = 'italic';
    if (look.line) s.textDecoration = look.line;
    s.color = look.color;
    s.fontFamily = look.font;
    if (look.caps) s.textTransform = 'uppercase';
    if (look.small) s.fontVariantCaps = 'small-caps';
    if (look.base) { s.verticalAlign = look.base / 1000 + '%'; s.fontSize = look.size * 0.66 + 'px'; }
  }

  const COUNT = { alpha: (n) => String.fromCharCode(97 + (n - 1) % 26), roman: (n) => { let s = ''; for (const [v, x] of [[50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (n >= v) { s += x; n -= v; } return s; }, arabic: String };
  function countIn(kind, n) {
    const s = COUNT[/^alpha/.test(kind) ? 'alpha' : /^roman/.test(kind) ? 'roman' : 'arabic'](n);
    const text = /^(alphaUc|romanUc)/.test(kind) ? s.toUpperCase() : s;
    return /ParenBoth$/.test(kind) ? `(${text})` : /ParenR$/.test(kind) ? `${text})` : /Plain$/.test(kind) ? text : `${text}.`;
  }

  // The words of a shape or a cell. What belongs to what goes into ctx.texts, for writing them back.
  function words(body, chain, ctx, { style, w, h, cell, room = [0, 0, 0, 0], extra = {} }) {
    const pr = [cell, ...chain.map((x) => xmlKid(bodyOf(x), 'bodyPr'))].filter(Boolean);
    const said = (name) => { for (const x of pr) if (x.hasAttribute(name)) return x.getAttribute(name); return null; };
    const gap = (name, old, or) => px(Number(said(cell ? old : name) ?? or));
    const auto = xmlKid(xmlKid(body, 'bodyPr'), 'normAutofit');
    const scale = num(auto, 'fontScale', 100000) / 100000;
    const ref = xmlKid(style, 'fontRef');
    const more = { scale, color: color(ref, ctx), font: ref && ref.getAttribute('idx') === 'major' ? '+mj-lt' : undefined, ...extra };
    const el = box('sd-words', { padding: [gap('tIns', 'marT', 45720) + room[1] * (h || 0), gap('rIns', 'marR', 91440) + room[2] * (w || 0), gap('bIns', 'marB', 45720) + room[3] * (h || 0), gap('lIns', 'marL', 91440) + room[0] * (w || 0)].map((x) => x + 'px').join(' ') });
    const turn = said('vert');
    if (!cell) {
      Object.assign(el.style, { width: w + 'px', minHeight: h + 'px', justifyContent: { ctr: 'center', b: 'flex-end' }[said('anchor')] || 'flex-start' });
      // Words that are too many for their box stand out of it on the side that is free.
      if (said('anchor') === 'b') Object.assign(el.style, { bottom: 0, top: 'auto' });
      if (said('anchor') === 'ctr') Object.assign(el.style, { top: '50%', transform: 'translateY(-50%)' });
      if (said('wrap') === 'none') el.classList.add('is-free');
      if (/^vert|Vert/.test(turn || '') && turn !== 'horz') Object.assign(el.style, { writingMode: 'vertical-rl', height: h + 'px', transform: turn === 'vert270' ? 'rotate(180deg)' : '' });
    }
    const text = { body, el, paras: kids(body, 'p'), looks: [], atoms: [] };
    if (ctx.texts) el.dataset.b = ctx.texts.push(text) - 1;
    const counts = [];
    text.paras.forEach((p, i) => {
      const pPr = xmlKid(p, 'pPr');
      const level = num(pPr, 'lvl');
      const above = levels(chain, level, ctx);
      const list = [pPr, ...above];
      more.near = above.near;
      const find = (get) => { for (const x of list) { const v = x ? get(x) : undefined; if (v !== undefined && v !== null) return v; } return undefined; };
      const runs = above.map((x) => xmlKid(x, 'defRPr'));
      const row = document.createElement('p');
      row.dataset.p = i;
      const span = (rPr, words_, atom) => {
        const hot = xmlKid(rPr, 'hlinkClick') && link(xmlKid(rPr, 'hlinkClick'), 'id');
        const look = lookOf([rPr, ...runs], ctx, hot ? { ...more, link: `#${ctx.theme.colors.hlink || '0563c1'}` } : more);
        if (hot) look.line = look.line || 'underline';
        const s = document.createElement('span');
        s.dataset.r = text.looks.push({ rPr, look }) - 1;
        paint(s, look);
        s.append(words_);
        if (atom) { s.dataset.a = text.atoms.push(atom) - 1; s.contentEditable = 'false'; }
        row.append(s);
        return look;
      };
      let first = null;
      for (const x of p.children) {
        let look = null;
        if (x.localName === 'r') { const said_ = xmlKid(x, 't'); if (said_ && said_.textContent) look = span(xmlKid(x, 'rPr'), said_.textContent); } else if (x.localName === 'br') look = span(xmlKid(x, 'rPr'), document.createElement('br'));
        else if (x.localName === 'fld') look = span(xmlKid(x, 'rPr'), /^slidenum/.test(x.getAttribute('type')) ? String(ctx.number) : (xmlKid(x, 't') || x).textContent, x);
        else if (x.localName === 'm' || x.localName === 'AlternateContent') look = span(null, x.textContent.trim() || '\u2211', x);
        first = first || look;
      }
      const empty = !first;
      if (empty) first = span(xmlKid(p, 'endParaRPr'), document.createElement('br'));
      else if (row.lastChild.lastChild.nodeName === 'BR') span(xmlKid(p, 'endParaRPr'), document.createElement('br')).br = true;
      const s = row.style;
      const side = find((x) => x.getAttribute('algn') || undefined);
      if (side && side !== 'l') s.textAlign = { ctr: 'center', r: 'right', just: 'justify', dist: 'justify' }[side] || 'left';
      if (find((x) => on(x, 'rtl'))) row.dir = 'rtl';
      const space = (name) => { const x = find((y) => xmlKid(y, name) || undefined); const [pct, pts] = [xmlKid(x, 'spcPct'), xmlKid(x, 'spcPts')]; return pts ? { px: num(pts, 'val') / 75 * scale } : pct ? { of: num(pct, 'val') / 100000 } : null; };
      const high = space('lnSpc');
      const less = 1 - num(auto, 'lnSpcReduction') / 100000;
      s.lineHeight = high && high.px ? high.px + 'px' : String(Math.round(1.2 * (high ? high.of : 1) * less * 1000) / 1000);
      s.fontSize = first.size + 'px';
      for (const [name, css] of [['spcBef', 'marginTop'], ['spcAft', 'marginBottom']]) { const x = space(name); if (x && (i || css !== 'marginTop')) s[css] = (x.px ?? x.of * first.size * 1.2) + 'px'; }
      const [left, indent] = [px(find((x) => (x.hasAttribute('marL') ? num(x, 'marL') : undefined)) || 0), px(find((x) => (x.hasAttribute('indent') ? num(x, 'indent') : undefined)) || 0)];
      const dot = find((x) => [...x.children].find((y) => /^bu(None|Char|AutoNum|Blip)$/.test(y.localName)));
      if (left) s.paddingInlineStart = Math.max(0, left) + 'px';
      if (!dot || dot.localName === 'buNone') { if (indent) s.textIndent = indent + 'px'; counts.length = Math.min(counts.length, level); } else {
        counts.length = Math.min(counts.length, level + 1);
        counts[level] = (counts[level] || num(dot, 'startAt', 1) - 1) + (empty ? 0 : 1);
        row.dataset.mark = empty ? '' : dot.localName === 'buAutoNum' ? countIn(dot.getAttribute('type') || '', counts[level]) : dot.localName === 'buChar' && !/[\uf000-\uf0ff]/.test(dot.getAttribute('char')) && !/wingdings|symbol/i.test((find((x) => xmlKid(x, 'buFont') || undefined) || row).getAttribute('typeface') || '') ? dot.getAttribute('char') : '\u2022';
        s.setProperty('--at', Math.max(0, left + indent) + 'px');
        s.setProperty('--dot', color(find((x) => xmlKid(x, 'buClr') || undefined), ctx) || first.color);
      }
      el.append(row);
    });
    return el;
  }

  /* TABLES AND CHARTS */

  function table(tbl, ctx) {
    const pr = xmlKid(tbl, 'tblPr');
    const id = (xmlKid(pr, 'tableStyleId') || { textContent: '' }).textContent;
    const style = ctx.tables[id];
    const main = `#${ctx.theme.colors[ctx.map.accent1 || 'accent1'] || '4472c4'}`;
    // The style that most tables have is often only named in the file, not described.
    const plain = { firstRow: { fill: main, bold: true, color: `#${ctx.theme.colors[ctx.map.bg1] || 'ffffff'}` }, band: { fill: `color-mix(in srgb, ${main} 40%, #fff)` }, whole: { fill: `color-mix(in srgb, ${main} 20%, #fff)` } };
    const part = (name) => {
      const x = style && xmlKid(style, name);
      if (!x) return null;
      const f = fillOf(xmlKid(x, 'tcStyle', 'fill'), ctx);
      const tx = xmlKid(x, 'tcTxStyle');
      return { fill: f ? f.css : '', bold: tx && tx.getAttribute('b') === 'on', color: color(tx, ctx) };
    };
    const look = style ? { firstRow: part('firstRow'), band: part('band1H'), whole: part('wholeTbl'), lastRow: part('lastRow'), firstCol: part('firstCol') } : id ? plain : {};
    const el = document.createElement('table');
    el.className = 'sd-table';
    const cols = kids(xmlKid(tbl, 'tblGrid'), 'gridCol').map((x) => px(num(x, 'w')));
    el.style.width = cols.reduce((a, b) => a + b, 0) + 'px';
    const group = document.createElement('colgroup');
    for (const c of cols) { const x = document.createElement('col'); x.style.width = c + 'px'; group.append(x); }
    el.append(group);
    const rows = kids(tbl, 'tr');
    rows.forEach((tr, i) => {
      const row = el.insertRow();
      row.style.height = px(num(tr, 'h')) + 'px';
      kids(tr, 'tc').forEach((tc, j) => {
        if (on(tc, 'hMerge') || on(tc, 'vMerge')) return;
        const td = row.insertCell();
        if (num(tc, 'gridSpan', 1) > 1) td.colSpan = num(tc, 'gridSpan');
        if (num(tc, 'rowSpan', 1) > 1) td.rowSpan = num(tc, 'rowSpan');
        const own = xmlKid(tc, 'tcPr');
        const first = on(pr, 'firstRow') && i === 0;
        const band = on(pr, 'bandRow') && (i - (on(pr, 'firstRow') ? 1 : 0)) % 2 === 0;
        const say = [first && look.firstRow, on(pr, 'lastRow') && i === rows.length - 1 && look.lastRow, on(pr, 'firstCol') && j === 0 && look.firstCol, band && look.band, look.whole].filter(Boolean);
        const named = fillOf(own, ctx);
        td.style.background = named ? named.css : (say.find((x) => x.fill) || { fill: '' }).fill;
        td.style.verticalAlign = { ctr: 'middle', b: 'bottom' }[own && own.getAttribute('anchor')] || 'top';
        for (const [name, css] of [['lnL', 'borderLeft'], ['lnR', 'borderRight'], ['lnT', 'borderTop'], ['lnB', 'borderBottom']]) {
          const ln = xmlKid(own, name);
          const f = fillOf(ln, ctx);
          td.style[css] = ln && f ? (f.color ? `${Math.max(1, px(num(ln, 'w', 12700)))}px solid ${f.color}` : 'none') : id ? '1px solid #fff' : 'none';
        }
        const body = bodyOf(tc);
        if (body) td.append(words(body, [tc], ctx, { cell: own || tc, extra: { bold: !!(say.find((x) => x.bold) || {}).bold, color: (say.find((x) => x.color) || {}).color } }));
      });
    });
    return el;
  }

  // Only the plain kinds: columns, bars, lines and pies, from the numbers that the chart carries with it.
  function chart(doc, w, h, ctx) {
    const plot = all(doc, 'plotArea')[0];
    const kind = plot && kids(plot).find((x) => /Chart$/.test(x.localName));
    if (!kind) return null;
    const el = canvas(w, h);
    const points = (x) => { const out = []; for (const p of all(x, 'pt')) out[num(p, 'idx')] = (xmlKid(p, 'v') || p).textContent; return out; };
    const sers = all(kind, 'ser').map((x, i) => ({
      name: points(xmlKid(x, 'tx'))[0] || '', names: points(xmlKid(x, 'cat')), values: points(xmlKid(x, 'val') || xmlKid(x, 'yVal')).map(Number), from: x,
      color: (fillOf(xmlKid(x, 'spPr'), ctx) || {}).color || (fillOf(xmlKid(x, 'spPr', 'ln'), ctx) || {}).color || `#${ctx.theme.colors['accent' + (i % 6 + 1)]}`,
    }));
    if (!sers.length || !sers.some((x) => x.values.length)) return null;
    const ink = ctx.ink;
    const size = Math.max(9, Math.min(18, h / 20));
    const say = (x, y, s, side = 'middle', big = 1) => { const q = svg('text', { x, y, fill: ink, 'font-size': size * big, 'text-anchor': side }); q.textContent = s; el.append(q); };
    const title = all(xmlKid(doc.documentElement, 'chart', 'title'), 't').map((x) => x.textContent).join('');
    const top = title ? size * 2.4 : size;
    if (title) say(w / 2, size * 1.5, title, 'middle', 1.25);
    const many = Math.max(...sers.map((x) => x.values.length));
    const names = (sers.find((x) => x.names.length) || sers[0]).names;
    const pie = /^(pie|doughnut|ofPie)/.test(kind.localName);
    const legend = pie ? names.map((x, i) => [x, `#${ctx.theme.colors['accent' + (i % 6 + 1)]}`]) : sers.map((x) => [x.name, x.color]);
    const low = xmlKid(doc.documentElement, 'chart', 'legend') ? size * 2.2 : size * 0.5;
    if (low > size) {
      const wide = legend.map(([x]) => String(x || '').length * size * 0.55 + size * 2.2);
      let x = Math.max(4, (w - wide.reduce((a, b) => a + b, 0)) / 2);
      legend.forEach(([s, c], i) => { el.append(svg('rect', { x, y: h - size * 1.4, width: size * 0.8, height: size * 0.8, rx: 2, fill: c })); say(x + size * 1.1, h - size * 0.7, s || '', 'start'); x += wide[i]; });
    }
    if (pie) {
      const r = Math.min(w, h - top - low) / 2 * 0.94;
      const [cx, cy] = [w / 2, top + (h - top - low) / 2];
      const sum = sers[0].values.reduce((a, b) => a + Math.abs(b || 0), 0) || 1;
      let a = -Math.PI / 2;
      sers[0].values.forEach((v, i) => {
        const own = kids(sers[0].from, 'dPt').find((x) => num(xmlKid(x, 'idx'), 'val', -1) === i);
        const b = a + Math.abs(v || 0) / sum * Math.PI * 2 - 1e-4;
        el.append(svg('path', { d: `M${cx} ${cy}L${cx + r * Math.cos(a)} ${cy + r * Math.sin(a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}Z`, fill: (own && (fillOf(xmlKid(own, 'spPr'), ctx) || {}).color) || legend[i]?.[1] || ink, stroke: '#fff', 'stroke-width': 1.5 }));
        a = b;
      });
      if (/^dough/.test(kind.localName)) el.append(svg('circle', { cx, cy, r: r * 0.55, fill: ctx.paper }));
      return el;
    }
    const lying = (xmlKid(kind, 'barDir') || el).getAttribute('val') === 'bar';
    const stacked = /tacked/.test((xmlKid(kind, 'grouping') || el).getAttribute('val') || '');
    const sums = Array.from({ length: many }, (_, i) => sers.reduce((a, s) => a + (s.values[i] || 0), 0));
    const every = stacked ? sums : sers.flatMap((s) => s.values).filter(Number.isFinite);
    const [most, least] = [Math.max(0, ...every), Math.min(0, ...every)];
    const step = (() => { const raw = (most - least || 1) / 5; const ten = 10 ** Math.floor(Math.log10(raw)); return [1, 2, 2.5, 5, 10].map((x) => x * ten).find((x) => x >= raw); })();
    const [hi, lo] = [Math.ceil(most / step) * step, Math.floor(least / step) * step];
    const short = (v) => Number(v.toPrecision(6)).toLocaleString(I18N.current);
    const left = (lying ? Math.max(...names.map((x) => String(x || '').length), 2) * size * 0.55 : Math.max(short(hi).length, short(lo).length) * size * 0.6) + size;
    const at = { x: Math.min(left, w * 0.4), y: top, w: 0, h: h - top - low - size * 1.6 };
    at.w = w - at.x - size;
    const pos = (v) => (v - lo) / (hi - lo || 1);
    for (let v = lo; v <= hi + step / 2; v += step) {
      const q = pos(v);
      if (lying) { el.append(svg('path', { d: `M${at.x + q * at.w} ${at.y}v${at.h}`, stroke: ink, 'stroke-opacity': 0.18 })); say(at.x + q * at.w, at.y + at.h + size * 1.3, short(v)); } else { el.append(svg('path', { d: `M${at.x} ${at.y + at.h * (1 - q)}h${at.w}`, stroke: ink, 'stroke-opacity': 0.18 })); say(at.x - size * 0.4, at.y + at.h * (1 - q) + size * 0.35, short(v), 'end'); }
    }
    const room = (lying ? at.h : at.w) / many;
    for (let i = 0; i < many; i++) if (lying) say(at.x - size * 0.4, at.y + at.h - room * (i + 0.5) + size * 0.35, names[i] ?? i + 1, 'end'); else say(at.x + room * (i + 0.5), at.y + at.h + size * 1.3, names[i] ?? i + 1);
    if (/^bar/.test(kind.localName)) {
      const wide = room * 0.68 / (stacked ? 1 : sers.length);
      const last = Array(many).fill(0);
      sers.forEach((s, k) => s.values.forEach((v, i) => {
        const [a, b] = stacked ? [pos(last[i]), pos(last[i] += v || 0)] : [pos(0), pos(v || 0)];
        const from = room * i + room * 0.16 + (stacked ? 0 : k * wide);
        const [p, q] = [Math.min(a, b), Math.abs(a - b)];
        el.append(svg('rect', lying ? { x: at.x + p * at.w, y: at.y + at.h - from - wide, width: q * at.w, height: wide * 0.94, fill: s.color } : { x: at.x + from, y: at.y + at.h * (1 - p - q), width: wide * 0.94, height: q * at.h, fill: s.color }));
      }));
    } else {
      for (const s of sers) el.append(svg('path', { d: 'M' + s.values.map((v, i) => `${at.x + room * (i + 0.5)} ${at.y + at.h * (1 - pos(v || 0))}`).join('L'), fill: 'none', stroke: s.color, 'stroke-width': Math.max(2, size / 6), 'stroke-linejoin': 'round' }));
    }
    return el;
  }

  /* ONE THING ON A SLIDE */

  // Where it stands, in points of the screen. `to` turns the places in a group into those of the slide.
  function placeOf(chain, to = (x) => x) {
    for (const x of chain) {
      const f = x.localName === 'graphicFrame' ? xmlKid(x, 'xfrm') : xmlKid(x, x.localName === 'grpSp' ? 'grpSpPr' : 'spPr', 'xfrm');
      const [off, ext] = [xmlKid(f, 'off'), xmlKid(f, 'ext')];
      if (off && ext) return to({ x: px(num(off, 'x')), y: px(num(off, 'y')), w: px(num(ext, 'cx')), h: px(num(ext, 'cy')), turn: num(f, 'rot') / 60000, flipH: !!on(f, 'flipH'), flipV: !!on(f, 'flipV'), f });
    }
    return null;
  }

  const label = (words_) => { const el = box('sd-none'); el.textContent = words_; return el; };

  function thing(el, ctx, to) {
    const name = el.localName;
    if (name === 'AlternateContent') {
      const inside = [xmlKid(el, 'Fallback'), xmlKid(el, 'Choice')].filter((x) => x && kids(x).some((y) => SHOWN.includes(y.localName)))[0];
      const list = kids(inside).filter((y) => SHOWN.includes(y.localName)).map((y) => thing(y, ctx, to)).filter(Boolean);
      if (list.length < 2) return list[0] || null;
      const b = box('sd-group');
      b.append(...list);
      return b;
    }
    const chain = name === 'sp' || name === 'pic' ? chainOf(el, ctx) : [el];
    const at = placeOf(chain, to);
    const hidden = on(xmlKid(kids(el).find((x) => /^nv/.test(x.localName)), 'cNvPr'), 'hidden');
    if (!at || hidden) return null;
    const out = box('sd-thing', { left: at.x + 'px', top: at.y + 'px', width: at.w + 'px', height: at.h + 'px' });
    if (at.turn) out.style.transform = `rotate(${at.turn}deg)`;
    const flip = at.flipH || at.flipV ? `scale(${at.flipH ? -1 : 1}, ${at.flipV ? -1 : 1})` : '';
    if (name === 'grpSp') {
      const pr = xmlKid(el, 'grpSpPr');
      const f = xmlKid(pr, 'xfrm');
      const [o, e] = [xmlKid(f, 'chOff'), xmlKid(f, 'chExt')];
      const [sx, sy] = [num(e, 'cx') ? at.w / px(num(e, 'cx')) : 1, num(e, 'cy') ? at.h / px(num(e, 'cy')) : 1];
      const [ox, oy] = [px(num(o, 'x')), px(num(o, 'y'))];
      const group = fillOf(pr, ctx);
      const inner = group ? { ...ctx, group } : ctx;
      for (const x of kids(el)) {
        if (!SHOWN.includes(x.localName)) continue;
        const one = thing(x, inner, (p) => ({ ...p, x: (p.x - ox) * sx, y: (p.y - oy) * sy, w: p.w * sx, h: p.h * sy }));
        if (one) out.append(one);
      }
      if (flip) out.style.transform += ' ' + flip;
      return out;
    }
    if (name === 'graphicFrame') {
      const data = xmlKid(el, 'graphic', 'graphicData');
      const tbl = xmlKid(data, 'tbl');
      if (tbl) { out.append(table(tbl, ctx)); return out; }
      const part = ctx.parts[link(xmlKid(data, 'chart'), 'id')] || ctx.parts[link(xmlKid(data, 'relIds'), 'dm')];
      const isChart = !!xmlKid(data, 'chart');
      if (part && isChart) { const c = chart(part, at.w, at.h, ctx); if (c) { out.append(c); return out; } }
      if (part && !isChart) { for (const x of kids(all(part, 'spTree')[0])) { const one = SHOWN.includes(x.localName) && thing(x, { ...ctx, above: [], texts: null }); if (one) out.append(one); } return out; }
      const pic = all(data, 'blip').map((x) => ctx.pics[link(x)]).find(Boolean);
      if (pic) { const img = document.createElement('img'); img.src = pic; img.alt = ''; img.className = 'sd-fit'; out.append(img); return out; }
      out.append(label(t(isChart ? 'Chart' : 'Picture')));
      return out;
    }
    const pr = xmlKid(el, 'spPr');
    const style = xmlKid(el, 'style');
    const geo = chain.map((x) => xmlKid(x, 'spPr')).find((x) => xmlKid(x, 'prstGeom') || xmlKid(x, 'custGeom')) || pr;
    const d = outline(geo, at.w, at.h);
    if (name === 'pic') {
      const fill = xmlKid(el, 'blipFill');
      const blip = xmlKid(fill, 'blip');
      const better = all(blip, 'svgBlip').map((x) => ctx.pics[link(x)]).find(Boolean);
      const src = better || ctx.pics[link(blip)];
      const cut = xmlKid(fill, 'srcRect');
      const [l, t_, r, b] = ['l', 't', 'r', 'b'].map((x) => num(cut, x) / 100000);
      const hold = box('sd-pic', { transform: flip, clipPath: /^(rect)?$/.test((xmlKid(geo, 'prstGeom') || el).getAttribute('prst') || '') ? '' : `path('${d}')` });
      if (src) {
        const img = document.createElement('img');
        img.src = src;
        img.alt = (xmlKid(el, 'nvPicPr', 'cNvPr') || el).getAttribute('descr') || '';
        img.draggable = false;
        Object.assign(img.style, { width: 100 / (1 - l - r) + '%', height: 100 / (1 - t_ - b) + '%', left: -100 * l / (1 - l - r) + '%', top: -100 * t_ / (1 - t_ - b) + '%' });
        hold.append(img);
      } else hold.append(label(t('Picture')));
      out.append(hold);
      const line = lineOf(pr, style, ctx);
      if (line) out.append(drawn(d, at.w, at.h, null, line));
      return out;
    }
    const ref = xmlKid(style, 'fillRef');
    const named = chain.map((x) => fillOf(xmlKid(x, 'spPr'), ctx)).find(Boolean);
    const fill = named || (num(ref, 'idx') ? { css: color(ref, ctx), color: color(ref, ctx) } : null);
    const line = lineOf(pr, style, ctx) || (chain.length > 1 && !xmlKid(pr, 'ln') ? lineOf(xmlKid(chain[1], 'spPr'), null, ctx) : null);
    if (fill && fill.css && fill.css !== fill.color) out.append(box('sd-fill', { background: fill.css, clipPath: `path('${d}')`, transform: flip }));
    if ((fill && fill.color) || line) { const s = drawn(d, at.w, at.h, fill, line); if (flip) s.style.transform = flip; out.append(s); }
    const body = bodyOf(el);
    if (body && name === 'sp') out.append(words(body, chain, ctx, { style, w: at.w, h: at.h, room: ROOM[(xmlKid(geo, 'prstGeom') || el).getAttribute('prst')] }));
    return out;
  }

  /* A WHOLE SLIDE */

  // ctx: { doc, layout, master, theme, map, pics, layoutPics, masterPics, parts, tables, words, number, w, h, texts }
  // Gives { el, things: [[xml, element]] }. Only with `texts` can words be written back.
  function draw(from) {
    const { doc, layout, master } = from;
    const root = doc.documentElement;
    const own = xmlKid(root, 'clrMapOvr', 'overrideClrMapping') || xmlKid(layout && layout.documentElement, 'clrMapOvr', 'overrideClrMapping');
    const map = own ? Object.fromEntries([...own.attributes].map((a) => [a.name, a.value])) : from.map;
    const ctx = { ...from, map, above: [layout, master].filter(Boolean).map((x) => x.documentElement), master: master && master.documentElement };
    ctx.ink = `#${ctx.theme.colors[map.tx1] || '000000'}`;
    const el = box('sd-slide', { width: from.w + 'px', height: from.h + 'px' });
    const back = [[root, ctx.pics], [layout && layout.documentElement, ctx.layoutPics], [ctx.master, ctx.masterPics]].map(([x, pics]) => {
      const bg = xmlKid(x, 'cSld', 'bg');
      if (!bg) return null;
      const f = fillOf(xmlKid(bg, 'bgPr'), { ...ctx, pics });
      if (f) return f;
      const ref = xmlKid(bg, 'bgRef');
      const c = color(ref, ctx);
      const kind = ctx.theme.backs[num(ref, 'idx') - 1001];
      const holder = kind && { children: [kind] };
      return (holder && c && fillOf(holder, { ...ctx, ph: hexOf(c), pics: {} })) || (c ? { css: c, color: c } : null);
    }).find(Boolean);
    ctx.paper = (back && back.color) || '#fff';
    el.style.background = (back && back.css) || '#fff';
    const under = (part, pics) => {
      for (const x of kids(xmlKid(part, 'cSld', 'spTree'))) {
        if (!SHOWN.includes(x.localName) || phOf(x)) continue;
        const one = thing(x, { ...ctx, pics, texts: null, parts: {} });
        if (one) { one.classList.add('is-under'); el.append(one); }
      }
    };
    if (on(root, 'showMasterSp') !== false) {
      if (!layout || on(layout.documentElement, 'showMasterSp') !== false) under(ctx.master, ctx.masterPics);
      if (layout) under(layout.documentElement, ctx.layoutPics);
    }
    const things = [];
    for (const x of kids(xmlKid(root, 'cSld', 'spTree'))) {
      if (!SHOWN.includes(x.localName)) continue;
      const one = thing(x, ctx);
      if (!one) continue;
      one.dataset.n = things.push([x, one]) - 1;
      el.append(one);
    }
    return { el, things };
  }

  function themeOf(doc) {
    const colors = {};
    for (const x of kids(all(doc, 'clrScheme')[0])) { const c = x.firstElementChild; if (c) colors[x.localName] = (c.getAttribute('lastClr') || c.getAttribute('val') || '000000').toLowerCase(); }
    const font = (name) => { const x = xmlKid(all(doc, name)[0], 'latin'); return (x && x.getAttribute('typeface')) || 'sans-serif'; };
    return { colors, major: font('majorFont'), minor: font('minorFont'), backs: kids(all(doc, 'bgFillStyleLst')[0]) };
  }

  return { PX, px, num, on, all, kids, link, draw, themeOf, chainOf, placeOf, phOf, bodyOf, SHOWN };
})();
