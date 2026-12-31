/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Drawings (SVG) and color palettes (GPL). See ux/scripts/tools.js

'use strict';

/* DRAWINGS */

fileTools.drawing = (() => {
  const SVG = 'http://www.w3.org/2000/svg';
  const COLORS = /((?:fill|stroke|stop-color|flood-color|(?<![\w-])color)\s*(?:=\s*["']\s*|:\s*))(#[0-9a-f]{3,8}\b|rgba?\([^)]*\)|hsla?\([^)]*\)|[a-z]+)/gi;
  const BACKS = { none: '', white: '#ffffff', dark: '#141218' };
  const probe = document.createElement('canvas').getContext('2d');
  let name = '';
  let source = '';
  let sides = [1, 1];
  let st = { map: {}, wide: 1000, back: '' };
  let url = '';
  let live = false;
  const history = new ToolHistory(() => st, (x) => { st = x; show(); });

  function hexOf(color) {
    if (/^(none|currentcolor|inherit|transparent|url|context|initial|unset)/i.test(color)) return '';
    probe.fillStyle = '#010203';
    probe.fillStyle = color;
    return probe.fillStyle === '#010203' || probe.fillStyle[0] !== '#' ? '' : probe.fillStyle;
  }

  const found = () => [...new Set([...source.matchAll(COLORS)].map((m) => hexOf(m[2])).filter(Boolean))].slice(0, 60);
  const recolored = () => source.replace(COLORS, (all, start, color) => { const hex = hexOf(color); return st.map[hex] ? start + st.map[hex] : all; });
  const tall = (wide) => Math.max(1, Math.round(wide * sides[1] / sides[0]));

  function written(wide) {
    const root = new DOMParser().parseFromString(recolored(), 'image/svg+xml').documentElement;
    if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', `0 0 ${sides[0]} ${sides[1]}`);
    root.setAttribute('width', wide);
    root.setAttribute('height', tall(wide));
    if (st.back) {
      const rect = document.createElementNS(SVG, 'rect');
      const view = root.getAttribute('viewBox').trim().split(/[\s,]+/);
      ['x', 'y', 'width', 'height'].forEach((k, i) => rect.setAttribute(k, view[i]));
      rect.setAttribute('fill', st.back);
      root.insertBefore(rect, [...root.children].find((x) => !/^(defs|title|desc|style|metadata)$/.test(x.localName)) || null);
    }
    return new XMLSerializer().serializeToString(root);
  }

  const asBlob = (wide) => new Blob([written(wide)], { type: 'image/svg+xml' });

  function show() {
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(asBlob(1000));
    $('tl-svg').src = url;
  }

  // Nothing in a drawing may run or ask the internet for something.
  function clean(text) {
    const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
    const root = doc.documentElement;
    if (root.localName !== 'svg' || doc.querySelector('parsererror')) throw new Error('not a drawing');
    for (const x of doc.querySelectorAll('script, foreignObject, iframe')) x.remove();
    for (const x of doc.querySelectorAll('*')) for (const a of [...x.attributes]) if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) x.removeAttributeNode(a);
    return root;
  }

  async function picture() {
    const from = URL.createObjectURL(asBlob(st.wide));
    try {
      const img = new Image();
      img.src = from;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = st.wide;
      c.height = tall(st.wide);
      const jpg = toolSetting('drawing', 'picture') === 'jpg';
      const ctx = c.getContext('2d');
      if (jpg) { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); } // a JPG cannot be see-through
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((resolve) => c.toBlob(resolve, jpg ? 'image/jpeg' : 'image/png', 0.93));
      if (!blob) throw new Error('too big');
      saveCopy(blob, name.replace(/\.svg$/i, '') + (jpg ? '.jpg' : '.png'));
    } catch (err) { toast(t('This drawing cannot be made into a picture'), true); } finally { URL.revokeObjectURL(from); }
  }

  return {
    history,
    settings: [{ key: 'picture', name: 'Save the picture as', was: 'png', list: [['png', 'PNG'], ['jpg', 'JPG']] }, { key: 'squares', name: 'Squares behind the drawing', was: true }],
    tour: [
      ['.tl-strip', 'Tap a color to give it another one.'],
      ['#tl-wide', 'Choose how large the drawing is.'],
      ['[data-act="png"]', 'Save it as a picture that every app can open.'],
    ],
    changed: () => $('tool').querySelector('.tl-view').classList.toggle('no-squares', !toolSetting('drawing', 'squares')),
    colors: () => playerColors({ h: 278, c: 0.13, h2: 88 }, 'light'),
    async open(blob, fileName) {
      const root = clean((await readWords(blob)).words);
      const view = (root.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
      sides = view.length === 4 && view[2] > 0 && view[3] > 0 ? [view[2], view[3]] : [parseFloat(root.getAttribute('width')) || 300, parseFloat(root.getAttribute('height')) || 150];
      source = new XMLSerializer().serializeToString(root);
      name = fileName;
      st = { map: {}, wide: 1000, back: '' };
      history.clear();
    },
    html: () => `<div class="tl-view is-drawing"><img id="tl-svg" alt="${escapeHtml(name)}"></div>
      <div class="tl-side"><div class="tl-counts"><b>${escapeHtml(t(found().length ? 'Tap a color to change it' : 'No colors to change in this one'))}</b></div>
      <div class="tl-strip is-colors" ${found().length ? '' : 'hidden'}>${found().map((c) => `<label class="tl-color"><input type="color" data-color="${c}" value="${c}" aria-label="${escapeHtml(t('Color'))} ${c}"></label>`).join('')}</div>
      <div class="tl-counts"><b>${escapeHtml(t('Size'))}</b><b id="tl-size" dir="ltr"></b></div>${tlRange('tl-wide', st.wide, 'Size', 100, 4000)}
      ${tlWords([['none', 'See-through'], ['white', 'White', 'back'], ['dark', 'Dark', 'back']])}${tlFoot('Save', tlBtn('png', 'Save as a picture', 'pic'))}</div>`,
    mount() { this.changed(); show(); },
    sync() {
      $('tl-size').textContent = `${st.wide} \u00d7 ${tall(st.wide)}`;
      if (!live) setRange($('tl-wide'), st.wide);
      for (const x of $('tool').querySelectorAll('[data-color]')) if (document.activeElement !== x || !live) x.value = st.map[x.dataset.color] || x.dataset.color;
    },
    isOn: (act) => (act in BACKS ? st.back === BACKS[act] : undefined),
    input(el) {
      if (!live) { history.push(); live = true; }
      if (el.dataset.color) { st.map = { ...st.map, [el.dataset.color]: el.value }; show(); } else st.wide = Math.round(el.value / 10) * 10;
    },
    change() { live = false; },
    click(act) {
      if (act === 'png') { picture(); return; }
      if (act in BACKS && st.back !== BACKS[act]) { history.push(); st.back = BACKS[act]; show(); }
    },
    save: async () => new File([asBlob(st.wide)], 'drawing.svg', { type: 'image/svg+xml', lastModified: Date.now() }),
    leave() { if (url) URL.revokeObjectURL(url); url = source = ''; history.clear(); },
    state: () => ({ ...st, found, written }),
  };
})();

/* COLORS */

fileTools.colors = (() => {
  const MOST = 48;
  const NAMES = ['Red', 'Orange', 'Yellow', 'Lime', 'Green', 'Mint', 'Teal', 'Blue', 'Deep blue', 'Purple', 'Pink', 'Rose'];
  let name = '';
  let list = [];
  let picked = 0;
  let hsl = [0, 0, 0];
  let live = false;
  const history = new ToolHistory(() => list, (x) => { list = x; pick(picked); });

  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const joined = (rgb) => '#' + rgb.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('');

  function toHsl(hex) {
    const [r, g, b] = parts(hex).map((x) => x / 255);
    const high = Math.max(r, g, b);
    const low = Math.min(r, g, b);
    const d = high - low;
    const l = (high + low) / 2;
    const h = !d ? 0 : high === r ? ((g - b) / d + 6) % 6 : high === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [Math.round(h * 60), Math.round((d ? d / (1 - Math.abs(2 * l - 1)) : 0) * 100), Math.round(l * 100)];
  }

  function toHex([h, s, l]) {
    const f = (n) => { const k = (n + h / 30) % 12; return (l / 100 - (s / 100) * Math.min(l / 100, 1 - l / 100) * Math.max(-1, Math.min(k - 3, 9 - k, 1))) * 255; };
    return joined([f(0), f(8), f(4)]);
  }

  const light = (hex) => { const [r, g, b] = parts(hex).map((x) => x / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return r * 0.2126 + g * 0.7152 + b * 0.0722; };
  const inkOn = (hex) => ((light(hex) + 0.05) / 0.05 > 1.05 / (light(hex) + 0.05) ? '#000000' : '#ffffff');

  // [name, 'Light' or 'Dark' or '']
  function nameOf(hex) {
    const [h, s, l] = toHsl(hex);
    if (l < 10) return ['Black', ''];
    if (l > 94) return ['White', ''];
    if (s < 12) return ['Grey', ''];
    return [NAMES[Math.round(h / 30) % 12], l < 30 ? 'Dark' : l > 76 ? 'Light' : ''];
  }
  const said = (hex) => { const [x, more] = nameOf(hex); return more ? `${t(x)} (${t(more)})` : t(x); };

  function pick(i) {
    picked = Math.min(list.length - 1, Math.max(0, i));
    hsl = toHsl(list[picked]);
  }

  function picture() {
    const c = document.createElement('canvas');
    c.width = list.length * 240;
    c.height = 480;
    const ctx = c.getContext('2d');
    ctx.font = "700 34px 'Player Text', sans-serif";
    ctx.textAlign = 'center';
    list.forEach((x, i) => {
      ctx.fillStyle = x;
      ctx.fillRect(i * 240, 0, 240, 480);
      ctx.fillStyle = inkOn(x);
      ctx.fillText(x.toUpperCase(), i * 240 + 120, 440);
    });
    c.toBlob((blob) => { if (blob) saveCopy(blob, name.replace(/\.gpl$/i, '') + '.png'); });
  }

  return {
    history,
    settings: [{ key: 'codes', name: 'Show the codes', was: false }, { key: 'copy', name: 'Copy as', was: 'hex', list: [['hex', '#FF5A7D'], ['rgb', 'rgb(255, 90, 125)']] }],
    tour: [
      ['.tl-colors', 'Tap a color to pick it.'],
      ['.tl-range', 'Slide to change it.'],
      ['.tl-bar', 'Copy it, add another one, or mix it with the next one.'],
    ],
    colors: () => playerColors({ h: 300, c: 0.1, h2: 88 }, 'light'),
    async open(blob, fileName) {
      const { words } = await readWords(blob);
      list = [...words.matchAll(/^\s*(\d{1,3})\s+(\d{1,3})\s+(\d{1,3})/gm)].map((m) => joined(m.slice(1).map(Number))).slice(0, MOST);
      if (!list.length) throw new Error('no colors');
      name = fileName;
      pick(0);
      history.clear();
    },
    html: () => `<div class="tl-view is-colors"><div id="tl-colors" class="tl-colors" dir="ltr"></div></div>
      <div class="tl-side"><div class="tl-counts is-big"><b id="tl-called"></b><b id="tl-hex" dir="ltr"></b></div>
      ${[['Color', 360], ['Strength', 100], ['Lightness', 100]].map(([x, most], i) => `<input type="range" class="tl-range is-colors" data-part="${i}" min="0" max="${most}" dir="ltr" aria-label="${escapeHtml(t(x))}">`).join('')}
      ${tlWords([['copy', 'Copy'], ['add', 'Add'], ['mix', 'Mix'], ['del', 'Delete']])}${tlFoot('Save', tlBtn('png', 'Save as a picture', 'pic'))}</div>`,
    mount() {},
    sync() {
      const now = list[picked];
      const had = $('tl-colors').contains(document.activeElement);
      $('tl-colors').innerHTML = list.map((c, i) => `<button type="button" data-pick="${i}" aria-label="${escapeHtml(said(c))} ${c}" aria-pressed="${i === picked}" style="background: ${c}; color: ${inkOn(c)}">${toolSetting('colors', 'codes') ? `<small>${c.slice(1).toUpperCase()}</small>` : ''}</button>`).join('');
      if (had) $('tl-colors').children[picked].focus();
      $('tl-called').textContent = said(now);
      $('tl-hex').textContent = now.toUpperCase();
      $('tool').querySelectorAll('[data-part]').forEach((el, i) => {
        if (Number(el.value) !== hsl[i]) el.value = hsl[i];
        const stops = Array.from({ length: 13 }, (_, k) => { const x = [...hsl]; x[i] = k / 12 * el.max; return toHex(x); });
        el.style.setProperty('--track', `linear-gradient(90deg, ${stops.join(', ')})`);
      });
    },
    input(el) {
      if (!el.dataset.part) return;
      if (!live) { history.push(); live = true; }
      hsl[Number(el.dataset.part)] = Number(el.value);
      list[picked] = toHex(hsl);
    },
    change() { live = false; },
    click(act, btn) {
      if (btn.dataset.pick) { pick(Number(btn.dataset.pick)); return; }
      if (act === 'copy') { copyText(toolSetting('colors', 'copy') === 'rgb' ? `rgb(${parts(list[picked]).join(', ')})` : list[picked].toUpperCase(), t('Color copied')); return; }
      if (act === 'png') { picture(); return; }
      if (act === 'del' && list.length < 2) { toast(t('Keep at least one')); return; }
      if ((act === 'add' || act === 'mix') && list.length >= MOST) return;
      if (!['add', 'mix', 'del'].includes(act)) return;
      history.push();
      if (act === 'add') list.splice(picked + 1, 0, toHex([(hsl[0] + 30) % 360, Math.max(30, hsl[1]), hsl[2]]));
      if (act === 'mix') { const other = parts(list[(picked + 1) % list.length]); list.splice(picked + 1, 0, joined(parts(list[picked]).map((x, i) => (x + other[i]) / 2))); }
      if (act === 'del') list.splice(picked, 1);
      pick(act === 'del' ? picked : picked + 1);
    },
    save: async () => new File([`GIMP Palette\nName: ${name.replace(/\.gpl$/i, '')}\nColumns: ${list.length}\n#\n${list.map((c) => `${parts(c).map((x) => String(x).padStart(3)).join(' ')}\t${nameOf(c).reverse().join(' ').trim()} ${c}`).join('\n')}\n`], 'colors.gpl', { type: 'text/plain', lastModified: Date.now() }),
    leave() { history.clear(); },
    state: () => ({ list, picked }),
  };
})();
