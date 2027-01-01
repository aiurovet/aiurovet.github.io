/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Font files: try your own words in them, see all their letters and turn web fonts into plain ones. See ux/scripts/tools.js

'use strict';

fileTools.font = (() => {
  const SAMPLES = {
    en: 'The quick brown fox jumps over the lazy dog',
    es: 'El pingüino Wenceslao hizo kilómetros bajo exhaustiva lluvia y frío',
    fr: 'Portez ce vieux whisky au juge blond qui fume',
    de: 'Zwölf Boxkämpfer jagen Viktor quer über den großen Sylter Deich',
    pt: 'À noite, vovô Kowalsky vê o ímã cair no pé do pinguim',
    it: 'Quel vituperabile xenofobo zelante assaggia il whisky ed esclama',
    nl: 'Pa’s wijze lynx bezag vroom het fikse aquaduct',
    pl: 'Zażółć gęślą jaźń',
    tr: 'Pijamalı hasta yağız şoföre çabucak güvendi',
    ru: 'Съешь ещё этих мягких французских булок, да выпей чаю',
    uk: 'Чуєш їх, доцю, га? Кумедна ж ти, прощайся без ґольфів!',
    ja: 'いろはにほへと ちりぬるを',
    ko: '다람쥐 헌 쳇바퀴에 타고파',
    'zh-CN': '天地玄黄 宇宙洪荒',
    ar: 'صِف خَلقَ خَودٍ كَمِثلِ الشَمسِ إِذ بَزَغَت',
    hi: 'ऋषियों को सताने वाले दुष्ट राक्षसों',
    el: 'Ξεσκεπάζω την ψυχοφθόρα βδελυγμία',
    he: 'דג סקרן שט בים מאוכזב ולפתע מצא חברה',
    th: 'เป็นมนุษย์สุดประเสริฐเลิศคุณค่า',
  };
  const AXES = { wght: 'Thickness', wdth: 'Width', slnt: 'Slant', ital: 'Slant', opsz: 'Made for this size', GRAD: 'Strength' };
  const GROUPS = [['all', 'All'], ['letters', 'Letters'], ['numbers', 'Numbers'], ['signs', 'Signs']];
  const IN_GROUP = { all: () => true, letters: (c) => /[\p{L}\p{M}]/u.test(c), numbers: (c) => /\p{N}/u.test(c), signs: (c) => !/[\p{L}\p{M}\p{N}]/u.test(c) };
  const BATCH = 240;
  const MOST = 400;                         // letters in the words
  const history = new ToolHistory(() => null, () => {});

  let bytes = null;                         // the plain font, or the whole collection
  let fonts = [];                           // where each font of a collection starts
  let web = false;
  let now = null;                           // what the chosen font says about itself
  let face = null;
  let family = '';
  let count = 0;
  let words = '';
  let size = 48;
  let panel = '';
  let group = 'all';
  let pick = 0;
  let at = {};                              // how the sliders of a changeable font stand
  let shown = 0;
  let list = [];

  const sorry = (say) => Object.assign(new Error(say), { say });

  /* WEB FONTS (WOFF, WOFF2) are unpacked in Rust (rust/font). */

  async function unpack(packed) {
    const res = await fetch(`ux/wasm/font.wasm?v=${VERSION}`).catch(() => null);
    if (!res || !res.ok) throw sorry(TOOL_OFFLINE);
    const rust = (await WebAssembly.instantiate(await res.arrayBuffer())).instance.exports;
    const start = rust.start(packed.length);
    new Uint8Array(rust.memory.buffer, start, packed.length).set(packed);
    const length = rust.unpack();
    if (!length) throw sorry('This file cannot be opened here');
    return new Uint8Array(rust.memory.buffer, rust.output(), length).slice();
  }

  /* WHAT A FONT SAYS ABOUT ITSELF */

  function read(b, from) {
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const tables = {};
    const many = v.getUint16(from + 4);
    for (let i = 0; i < many; i++) { const p = from + 12 + i * 16; tables[String.fromCharCode(...b.subarray(p, p + 4))] = { at: v.getUint32(p + 8), size: v.getUint32(p + 12), sum: v.getUint32(p + 4) }; }
    const one = { tables, kind: v.getUint32(from), names: {}, chars: [], axes: [], glyphs: tables.maxp ? v.getUint16(tables.maxp.at + 4) : 0, weight: [400, 400] };

    if (tables.name) {
      const n = tables.name.at;
      const words_ = n + v.getUint16(n + 4);
      const found = {};
      for (let i = 0; i < v.getUint16(n + 2); i++) {
        const p = n + 6 + i * 12;
        const [who, , lang, id, length, off] = [0, 2, 4, 6, 8, 10].map((x) => v.getUint16(p + x));
        const raw = b.subarray(words_ + off, words_ + off + length);
        const text = who === 1 ? new TextDecoder('macintosh').decode(raw) : new TextDecoder('utf-16be').decode(raw);
        const good = (who === 3 && lang === 0x409 ? 3 : who === 0 ? 2 : who === 3 ? 1 : lang === 0 ? 1.5 : 0) + (text.trim() ? 0 : -9);
        if (!found[id] || found[id][0] < good) found[id] = [good, text.trim()];
      }
      for (const [id, x] of Object.entries(found)) one.names[id] = x[1];
    }

    if (tables.cmap) {
      const c = tables.cmap.at;
      let best = null;
      for (let i = 0; i < v.getUint16(c + 2); i++) {
        const p = c + 4 + i * 8;
        const [who, how] = [v.getUint16(p), v.getUint16(p + 2)];
        const q = c + v.getUint32(p + 4);
        const kind = v.getUint16(q);
        const good = kind === 12 ? 5 : kind === 13 ? 1 : kind === 4 ? (who === 3 && how === 0 ? 2 : 4) : kind === 6 || kind === 0 ? 1 : 0;
        if (good && (!best || best.good < good)) best = { good, q, kind, signs: who === 3 && how === 0 };
      }
      const set = new Set();
      const put = (code, glyph) => { if (glyph && code > 32 && code < 0x110000 && !(code >= 0xd800 && code < 0xe000) && !(code >= 0x7f && code < 0xa1)) set.add(code); };
      if (best) {
        const { q, kind } = best;
        if (kind === 12 || kind === 13) for (let i = 0; i < v.getUint32(q + 12); i++) { const p = q + 16 + i * 12; const [a, z, g] = [v.getUint32(p), v.getUint32(p + 4), v.getUint32(p + 8)]; for (let code = a; code <= z && code - a < 70000; code++) put(code, kind === 13 ? g : g + code - a); }
        if (kind === 4) {
          const n = v.getUint16(q + 6) / 2;
          for (let i = 0; i < n; i++) {
            const [z, a, d] = [v.getUint16(q + 14 + i * 2), v.getUint16(q + 16 + (n + i) * 2), v.getUint16(q + 16 + (2 * n + i) * 2)];
            const p = q + 16 + (3 * n + i) * 2;
            const o = v.getUint16(p);
            for (let code = a; code <= z && code < 0xffff; code++) {
              const spot = p + o + (code - a) * 2;
              const raw = o ? (spot + 2 <= b.length ? v.getUint16(spot) : 0) : code;
              put(code, raw ? (raw + d) & 0xffff : 0);
            }
          }
        }
        if (kind === 6) for (let i = 0; i < v.getUint16(q + 8); i++) put(v.getUint16(q + 6) + i, v.getUint16(q + 10 + i * 2));
        if (kind === 0) for (let i = 0; i < 256; i++) put(i, b[q + 6 + i]);
      }
      one.chars = [...set].sort((x, y) => x - y);
      one.has = set;
    } else one.has = new Set();

    if (tables.fvar) {
      const f = tables.fvar.at;
      const first = f + v.getUint16(f + 4);
      const wide = v.getUint16(f + 10);
      const n = v.getUint16(f + 8);
      for (let i = 0; i < n; i++) {
        const p = first + i * wide;
        const num = (x) => v.getInt32(p + x) / 65536;
        if (!(v.getUint16(p + 16) & 1) && num(4) < num(12)) one.axes.push({ tag: String.fromCharCode(...b.subarray(p, p + 4)), low: num(4), was: num(8), high: num(12), name: one.names[v.getUint16(p + 18)] || '' });
      }
    }
    if (tables['OS/2']) one.weight = [v.getUint16(tables['OS/2'].at + 4), v.getUint16(tables['OS/2'].at + 4)];
    return one;
  }

  // One font of a collection as a file of its own, which is all that browsers open
  function alone(b, from) {
    if (!from && fonts.length < 2) return b;
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    const many = v.getUint16(from + 4);
    const parts = [];
    let end = 12 + many * 16;
    for (let i = 0; i < many; i++) { const p = from + 12 + i * 16; const length = v.getUint32(p + 12); parts.push({ p, at: v.getUint32(p + 8), length, to: end }); end += (length + 3) & ~3; }
    const out = new Uint8Array(end);
    const w = new DataView(out.buffer);
    out.set(b.subarray(from, from + 12));
    parts.forEach((x, i) => {
      out.set(b.subarray(x.p, x.p + 8), 12 + i * 16);
      w.setUint32(12 + i * 16 + 8, x.to);
      w.setUint32(12 + i * 16 + 12, x.length);
      out.set(b.subarray(x.at, x.at + x.length), x.to);
    });
    return out;
  }

  async function use(from) {
    now = read(bytes, from);
    now.plain = alone(bytes, from);
    now.from = from;
    if (face) document.fonts.delete(face);
    family = `dropnet-try-${++count}`;
    const thick = now.axes.find((x) => x.tag === 'wght');
    const mine = new FontFace(family, now.plain, thick ? { weight: `${Math.max(1, Math.round(thick.low))} ${Math.min(1000, Math.round(thick.high))}` } : {});
    try { await mine.load(); } catch (err) { throw sorry('This file cannot be opened here'); }
    face = mine;
    document.fonts.add(face);
    at = Object.fromEntries(now.axes.map((x) => [x.tag, x.was]));
    list = [];
    pick = 0;
  }

  const can = (text) => [...text].every((c) => /\s/.test(c) || now.has.has(c.codePointAt(0)));
  function sample() {
    const mine = SAMPLES[document.documentElement.lang] || SAMPLES.en;
    const found = [mine, SAMPLES.en, ...Object.values(SAMPLES)].find(can);
    return found || now.chars.slice(0, 24).map((c) => String.fromCodePoint(c)).join('');
  }

  /* SHOWING IT */

  const moved = () => now.axes.map((x) => `"${x.tag}" ${at[x.tag]}`).join(', ') || 'normal';
  function dress() {
    const view = $('fn-view');
    if (!view) return;
    view.style.setProperty('--fn', `"${family}"`);
    view.style.setProperty('--fn-moved', moved());
    const thick = at.wght;
    view.style.setProperty('--fn-weight', thick ? Math.round(thick) : 'normal');
    view.style.setProperty('--fn-size', size + 'px');
    view.classList.toggle('is-white', toolSetting('font', 'paper') === 'white');
    view.classList.toggle('is-black', toolSetting('font', 'paper') === 'black');
  }

  const codeOf = (c) => 'U+' + c.toString(16).toUpperCase().padStart(4, '0');
  const charOf = (c) => (/\p{M}/u.test(String.fromCodePoint(c)) ? '\u25cc' : '') + String.fromCodePoint(c);

  function more() {
    const box = $('fn-all');
    if (!box) return;
    const end = $('fn-end');
    const html = list.slice(shown, shown + BATCH).map((c) => `<button type="button" data-letter="${c}" aria-label="${escapeHtml(String.fromCodePoint(c))} ${codeOf(c)}">${escapeHtml(charOf(c))}</button>`).join('');
    shown += BATCH;
    end.insertAdjacentHTML('beforebegin', html);
    end.hidden = shown >= list.length;
  }

  function letters() {
    list = now.chars.filter((c) => IN_GROUP[group](String.fromCodePoint(c)));
    shown = 0;
    $('fn-all').innerHTML = '<i id="fn-end"></i>';
    $('fn-all').scrollTop = 0;
    more();
    new IntersectionObserver((all) => { if (all.some((x) => x.isIntersecting) && shown < list.length) more(); }, { root: $('fn-all'), rootMargin: '600px' }).observe($('fn-end'));
    if (!list.includes(pick)) pick = list[0] || 0;
  }

  function facts() {
    const n = now.names;
    const first = [
      ['Name', n[16] || n[1]], ['Look', n[17] || n[2]], ['Made by', n[9] || n[8]], ['Version', (n[5] || '').replace(/^version\s*/i, '').slice(0, 60)],
      ['Letters and signs', now.chars.length.toLocaleString(document.documentElement.lang || undefined)], ['Can be changed', now.axes.map((x) => axisName(x)).join(', ')], ['License', (n[13] || '').slice(0, 900)], ['Rights', (n[0] || '').slice(0, 300)],
    ];
    return first.filter((x) => x[1]).map(([a, b]) => `<dt>${escapeHtml(t(a))}</dt><dd dir="auto">${escapeHtml(b)}</dd>`).join('');
  }

  const axisName = (x) => (AXES[x.tag] ? t(AXES[x.tag]) : x.name || x.tag);

  function paint() {
    const view = $('fn-view');
    if (!view) return;
    view.className = `fn-view is-${panel || 'words'}`;
    view.innerHTML = panel === 'info' ? `<dl class="fn-info">${facts()}</dl>`
      : panel === 'letters' ? `<div class="fn-one"><b id="fn-big"></b><div><span id="fn-code" dir="ltr"></span><button type="button" data-act="copy" data-icon="both">${tlIcon('both')}<span>${escapeHtml(t('Copy'))}</span></button><button type="button" data-act="use" data-icon="add">${tlIcon('add')}<span>${escapeHtml(t('Add to my words'))}</span></button></div></div>
        <div class="fn-groups" role="group">${GROUPS.map(([id, name]) => `<button type="button" data-group="${id}">${escapeHtml(t(name))}</button>`).join('')}</div><div class="fn-all" id="fn-all" dir="ltr"></div>`
        : `<textarea id="fn-words" maxlength="${MOST}" dir="auto" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${escapeHtml(t('Your words'))}" placeholder="${escapeHtml(t('Your words'))}"></textarea>`;
    if (panel === 'letters') letters();
    if (!panel) { $('fn-words').value = words; }
    dress();
  }

  /* A PICTURE OF THE WORDS */

  async function picture() {
    const box = $('fn-words');
    const look = getComputedStyle(box);
    const wide = box.clientWidth - parseFloat(look.paddingLeft) - parseFloat(look.paddingRight);
    const k = 3;
    const text = box.value || sample();
    const paper = toolSetting('font', 'paper');
    const ink = paper === 'black' ? '#ffffff' : '#1b1b1f';
    const back = paper === 'black' ? '#101014' : '#ffffff';
    let canvas = document.createElement('canvas');
    let ctx = canvas.getContext('2d');
    const font = `${at.wght ? Math.round(at.wght) : 'normal'} ${size}px "${family}"`;
    ctx.font = font;
    // A canvas does not know how wide a changed font is, the page does
    const ruler = Object.assign(document.createElement('span'), { ariaHidden: 'true' });
    Object.assign(ruler.style, { position: 'fixed', left: '0', top: '0', visibility: 'hidden', whiteSpace: 'pre', fontFamily: look.fontFamily, fontSize: look.fontSize, fontWeight: look.fontWeight, fontVariationSettings: look.fontVariationSettings });
    $('tool').append(ruler);
    const long = (x) => { ruler.textContent = x; return ruler.getBoundingClientRect().width; };
    const right = look.direction === 'rtl';
    // The same lines as on the screen
    const lines = [];
    for (const part of text.split('\n')) {
      let line = '';
      for (const word of part.split(/(?<=\s)/)) {
        if (line && long((line + word).trimEnd()) > wide) { lines.push(line.trimEnd()); line = ''; }
        line += word;
        while ([...line].length > 1 && long(line.trimEnd()) > wide) { const all = [...line]; let n = all.length - 1; while (n > 1 && long(all.slice(0, n).join('')) > wide) n--; lines.push(all.slice(0, n).join('')); line = all.slice(n).join(''); }
      }
      lines.push(line.trimEnd());
    }
    const gap = size * 1.35;
    const pad = Math.max(24, size * 0.5);
    const most = Math.max(20, ...lines.map(long));
    ruler.remove();
    const [w, h] = [Math.ceil(most + pad * 2), Math.ceil(gap * lines.length + pad * 2)];
    const others = now.axes.some((x) => x.tag !== 'wght' && at[x.tag] !== x.was);
    canvas.width = w * k;
    canvas.height = h * k;
    ctx = canvas.getContext('2d');
    ctx.fillStyle = back;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (others && await drawChanged(ctx, { lines, w, h, k, gap, pad, ink, right }).catch(() => false)) return toPng(canvas);
    ctx.scale(k, k);
    ctx.font = font;
    ctx.fillStyle = ink;
    ctx.direction = right ? 'rtl' : 'ltr';
    ctx.textBaseline = 'middle';
    ctx.textAlign = right ? 'right' : 'left';
    lines.forEach((x, i) => ctx.fillText(x, right ? w - pad : pad, pad + gap * (i + 0.5)));
    return toPng(canvas);
  }

  // A canvas knows only how thick a changeable font is. For the rest the words are drawn as a small page with the font inside.
  async function drawChanged(ctx, { lines, w, h, k, gap, pad, ink, right }) {
    const url = await new Promise((yes, no) => { const r = new FileReader(); r.onload = () => yes(r.result); r.onerror = no; r.readAsDataURL(new Blob([now.plain], { type: 'font/ttf' })); });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}"><style>@font-face{font-family:mine;src:url(${url});font-weight:1 1000}text{font-family:mine;font-size:${size}px;font-weight:${at.wght ? Math.round(at.wght) : 400};font-variation-settings:${moved().replace(/"/g, "'")};fill:${ink};white-space:pre}</style>${lines.map((x, i) => `<text x="${right ? w - pad : pad}" y="${pad + gap * (i + 0.5)}" dominant-baseline="central" direction="${right ? 'rtl' : 'ltr'}">${escapeHtml(x)}</text>`).join('')}</svg>`;
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    await img.decode();
    await new Promise((r) => setTimeout(r, 60)); // some browsers read the font a moment later
    ctx.drawImage(img, 0, 0);
    return true;
  }

  const toPng = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  const plainName = () => tool.name.replace(/\.[^.]*$/, '');
  const endOf = () => (now.kind === 0x4f54544f ? '.otf' : '.ttf');

  return {
    history,
    settings: [{ key: 'paper', name: 'Background', was: 'white', list: [['white', 'White'], ['black', 'Black'], ['tool', 'Color']] }],
    tour: [
      ['#fn-words', 'Write your own words here to try the font.'],
      ['#fn-size', 'Makes the words larger or smaller.'],
      ['[data-act="letters"]', 'Shows every letter and sign. Tap one to see it large and copy it.'],
    ],
    colors: () => playerColors({ h: 330, c: 0.15, h2: 60 }, 'dark'),
    changed: dress,

    async open(blob) {
      bytes = new Uint8Array(await blob.arrayBuffer());
      const sign = String.fromCharCode(...bytes.subarray(0, 4));
      web = sign === 'wOFF' || sign === 'wOF2';
      if (web) bytes = await unpack(bytes);
      const v = new DataView(bytes.buffer);
      try {
        fonts = v.getUint32(0) === 0x74746366 ? Array.from({ length: Math.min(200, v.getUint32(8)) }, (_, i) => v.getUint32(12 + i * 4)) : [0];
        await use(fonts[0]);
      } catch (err) { throw err.say ? err : sorry('This file cannot be opened here'); }
      words = sample();
      size = 48;
      panel = '';
      group = 'all';
      history.clear();
    },

    html: () => `<div class="tl-view is-font"><div class="fn-view" id="fn-view"></div></div>
      <div class="tl-side">
      ${fonts.length > 1 ? `<div class="fn-fonts" id="fn-fonts">${fonts.map((from, i) => { const n = read(bytes, from).names; return `<button type="button" data-font="${from}">${escapeHtml(n[4] || n[1] || String(i + 1))}</button>`; }).join('')}</div>` : ''}
      <div class="fn-sliders" id="fn-sliders"></div>
      ${tlWords([['letters', 'Letters', 'case'], ['info', 'Info', 'file'], ['shoot', 'Take a picture', 'pic']])}
      ${web ? tlFoot('Save as a plain font') : ''}</div>`,

    mount() { this.sliders(); paint(); },
    sliders() {
      $('fn-sliders').innerHTML = `<label class="bk-way"><span>${escapeHtml(t('Size'))}</span>${tlRange('fn-size', size, 'Size', 12, 200)}<b id="fn-size-now" dir="ltr"></b></label>`
        + now.axes.slice(0, 12).map((x, i) => `<label class="bk-way"><span>${escapeHtml(axisName(x))}</span>${tlRange('fn-axis-' + i, Math.round((at[x.tag] - x.low) / (x.high - x.low) * 1000), axisName(x), 0, 1000)}<b id="fn-axis-${i}-now" dir="ltr"></b></label>`).join('');
    },
    resize() {},

    sync() {
      $('fn-size-now').textContent = size;
      now.axes.slice(0, 12).forEach((x, i) => { $(`fn-axis-${i}-now`).textContent = Math.abs(x.high - x.low) < 20 ? Math.round(at[x.tag] * 10) / 10 : Math.round(at[x.tag]); });
      for (const btn of $('tool').querySelectorAll('[data-font]')) btn.setAttribute('aria-pressed', Number(btn.dataset.font) === now.from);
      for (const btn of $('tool').querySelectorAll('[data-group]')) btn.setAttribute('aria-pressed', btn.dataset.group === group);
      if (panel === 'letters') {
        for (const x of $('fn-all').querySelectorAll('[aria-pressed="true"]')) if (Number(x.dataset.letter) !== pick) x.removeAttribute('aria-pressed');
        const mine = $('fn-all').querySelector(`[data-letter="${pick}"]`);
        if (mine) mine.setAttribute('aria-pressed', 'true');
        $('fn-big').textContent = pick ? charOf(pick) : '';
        $('fn-code').textContent = pick ? codeOf(pick) : '';
      }
    },
    isOn: (act) => (act === 'letters' || act === 'info' ? panel === act : undefined),

    async click(act, btn) {
      const d = btn.dataset;
      if (d.letter) { pick = Number(d.letter); return; }
      if (d.group) { group = d.group; letters(); dress(); return; }
      if (d.font) { const mine = count; await use(Number(d.font)).catch((err) => toast(t(err.say || 'This file cannot be opened here'), true)); if (count === mine || tool.on !== this) return; if (!can(words)) words = sample(); this.sliders(); paint(); syncTool(); return; }
      if (act === 'letters' || act === 'info') { panel = panel === act ? '' : act; paint(); }
      if (act === 'copy' && pick) copyText(String.fromCodePoint(pick), t('Copied'));
      if (act === 'use' && pick) { words = (words + String.fromCodePoint(pick)).slice(0, MOST); panel = ''; paint(); }
      if (act === 'shoot') {
        if (panel) { panel = ''; paint(); }
        const blob = await picture().catch(() => null);
        if (blob) saveCopy(blob, plainName() + '.png'); else toast(t('Something went wrong. The original is still there.'), true);
      }
    },
    input(el) {
      if (el.id === 'fn-words') { words = el.value; return; }
      if (el.id === 'fn-size') { size = Number(el.value); dress(); return; }
      const x = now.axes[Number((el.id.match(/^fn-axis-(\d+)$/) || [])[1])];
      if (x) { at = { ...at, [x.tag]: x.low + (x.high - x.low) * el.value / 1000 }; dress(); }
    },
    escape() { if (!panel) return false; panel = ''; paint(); return true; },

    save: async () => new File([now.plain], 'file' + endOf(), { type: endOf() === '.otf' ? 'font/otf' : 'font/ttf', lastModified: Date.now() }),
    leave() { if (face) document.fonts.delete(face); face = null; bytes = null; now = null; list = []; },
    state: () => ({ words, size, panel, group, pick, at, web, fonts: fonts.length, shown: Math.min(shown, list.length), many: now.chars.length, glyphs: now.glyphs, name: now.names[4], axes: now.axes.map((x) => x.tag), family, end: endOf() }),
  };
})();
