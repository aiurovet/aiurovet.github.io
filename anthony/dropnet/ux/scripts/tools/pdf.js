/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Reading and changing a PDF: sign, highlight, turn, move, add and delete pages. See ux/scripts/tools.js
// PDF.js shows the pages and pdf-lib writes the file (both in ux/scripts/vendor/pdf).

'use strict';

fileTools.pdf = (() => {
  const LIBS = PDF_LIBS;
  const ZOOMS = [1, 1.7, 2.8];
  const INKS = [['#14213d', 'Dark blue'], ['#111111', 'Black'], ['#1d4fd8', 'Blue']];
  const MARKS = ['#ffd000', '#5fd35f', '#ff7ab8', '#4db8ff'];
  const PENS = { thin: 3, normal: 5, thick: 8 };
  const KEPT = 'dropnet-signature';         // only on this device, and only if it is asked for
  const PAD = [340, 200];                   // what a signature is drawn on

  let show = null;                          // PDF.js
  let files = [];                           // { bytes, doc }: the file itself, then the ones whose pages were added
  let pages = [];                           // { s, n, turn, art: [{ kind, width, lines }] } with lines in points of the page. `s` is its place in `files`.
  let at = 0;
  let mode = '';                            // '' | 'sign' | 'mark' | 'pages'
  let marker = MARKS[0];
  let picked = -1;                          // which art is selected
  let zoom = 0;
  let view = null;                          // the page as it is shown: turns points on the screen into points of the page
  let pad = [];
  let drag = null;
  let run = 0;
  let strip = 0;
  const small = new Map();
  const history = new ToolHistory(() => pages, (x) => { pages = x; at = Math.min(at, pages.length - 1); picked = -1; paintAll(); });

  const page = () => pages[at];
  const ink = () => toolSetting('pdf', 'ink');
  const pen = () => PENS[toolSetting('pdf', 'pen')];
  const copy = (x) => JSON.parse(JSON.stringify(x));
  const path = (lines, turn = (p) => p) => lines.map((line) => 'M' + line.map((p) => turn(p).map((x) => x.toFixed(1)).join(' ')).join('L') + 'l0.01 0').join('');

  async function libs() {
    if (show) return;
    try {
      const lib = await import(LIBS + 'pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc = LIBS + 'pdf.worker.min.mjs';
      show = lib;
    } catch (err) { throw Object.assign(err, { say: TOOL_OFFLINE }); }
  }

  const reader = (bytes) => show.getDocument({ data: bytes.slice(), cMapUrl: LIBS + 'cmaps/', cMapPacked: true, isEvalSupported: false, verbosity: 0 }).promise;
  const shut = () => { for (const x of files) x.doc.destroy(); files = []; };

  // The page and its size when it fits into w x h
  async function fitted(p, w, h, k = 1) {
    const one = await files[p.s].doc.getPage(p.n + 1);
    const rotation = (one.rotate + p.turn) % 360;
    const { width, height } = one.getViewport({ scale: 1, rotation });
    return [one, one.getViewport({ scale: Math.min(w / width, h / height) * k, rotation })];
  }

  /* SHOWING */

  // The file can be closed while a page is still being drawn. Then nobody waits for it.
  const unless = (gone, work) => work.catch((err) => { if (!gone()) throw err; });

  function paint() {
    const me = ++run;
    return unless(() => me !== run, paintPage(me));
  }

  async function paintPage(me) {
    const room = $('tl-pdf');
    if (!room || !page()) return;
    const [one, port] = await fitted(page(), room.clientWidth - 8, room.clientHeight - 8, ZOOMS[zoom]);
    const sharp = Math.min(2.5, (devicePixelRatio || 1) * 1.25, 4000 / Math.max(port.width, port.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(port.width * sharp));
    c.height = Math.max(1, Math.round(port.height * sharp));
    await one.render({ canvasContext: c.getContext('2d'), viewport: port, transform: [sharp, 0, 0, sharp, 0, 0] }).promise;
    if (me !== run || !$('tl-page')) return;
    view = port;
    const holder = $('tl-page');
    holder.style.width = port.width + 'px';
    holder.style.height = port.height + 'px';
    holder.querySelector('canvas').replaceWith(c);
    c.setAttribute('role', 'img');
    c.setAttribute('aria-label', `${t('Page')} ${at + 1}`);
    paintArt();
    readPage(one, me);
  }

  // The words of the page for a screen reader
  async function readPage(one, me) {
    const { items } = await one.getTextContent().catch(() => ({ items: [] }));
    if (me === run && $('tl-page')) $('tl-words').textContent = items.map((x) => x.str + (x.hasEOL ? '\n' : '')).join('').slice(0, 20000);
  }

  function boxOf(art) {
    const all = art.lines.flat().map((p) => view.convertToViewportPoint(...p));
    const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
    return [Math.min(...xs) - 10, Math.min(...ys) - 10, Math.max(...xs) + 10, Math.max(...ys) + 10];
  }

  function paintArt() {
    const over = $('tl-over');
    if (!over || !view || !page()) return;
    over.setAttribute('viewBox', `0 0 ${view.width} ${view.height}`);
    const turn = (p) => view.convertToViewportPoint(...p);
    let html = page().art.map((a) => `<path d="${path(a.lines, turn)}" fill="none" stroke="${a.color}" stroke-opacity="${a.kind === 'mark' ? 0.45 : 1}" stroke-width="${a.width * view.scale}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    const a = page().art[picked];
    if (a) {
      const [x, y, x2, y2] = boxOf(a);
      html += `<rect x="${x}" y="${y}" width="${x2 - x}" height="${y2 - y}" rx="10" class="tl-picked"/><circle cx="${x2}" cy="${y2}" r="14" class="tl-size"/><circle cx="${x}" cy="${y}" r="14" class="tl-gone"/><path d="M${x - 5} ${y - 5}l10 10m0 -10l-10 10" class="tl-cross"/>`;
    }
    over.innerHTML = html;
    // With nothing to draw or move, a finger moves the page itself.
    $('tl-page').style.touchAction = mode === 'mark' || a ? 'none' : '';
    $('tl-page').style.cursor = mode === 'mark' ? 'crosshair' : '';
  }

  async function paintStrip() {
    const me = ++strip;
    const box = $('tl-strip');
    if (!box) return;
    box.innerHTML = pages.map((p, i) => `<button type="button" data-page="${i}" aria-label="${escapeHtml(t('Page'))} ${i + 1}" aria-pressed="${i === at}"><canvas width="50" height="70"></canvas><span>${i + 1}</span></button>`).join('');
    showPicked();
    const seen = new IntersectionObserver((list) => {
      for (const x of list) if (x.isIntersecting) { seen.unobserve(x.target); unless(() => me !== strip, fill(x.target, Number(x.target.dataset.page))); }
    }, { root: box, rootMargin: '300px' });
    const fill = async (btn, i) => {
      const p = pages[i];
      const key = `${p.s}/${p.n}/${p.turn}`;
      if (!small.has(key)) {
        const [one, port] = await fitted(p, 130, 130);
        const c = document.createElement('canvas');
        c.width = port.width;
        c.height = port.height;
        await one.render({ canvasContext: c.getContext('2d'), viewport: port }).promise;
        small.set(key, c);
      }
      if (me !== strip || !btn.isConnected) return;
      const from = small.get(key);
      const c = btn.querySelector('canvas');
      c.width = from.width;
      c.height = from.height;
      c.getContext('2d').drawImage(from, 0, 0);
    };
    for (const btn of box.children) seen.observe(btn);
  }

  function showPicked() {
    const btn = $('tl-strip').children[at];
    if (btn) btn.scrollIntoView({ block: 'nearest', inline: 'center', behavior: motionOn() ? 'smooth' : 'auto' });
  }

  function paintAll() {
    paintStrip();
    return paint();
  }

  const paintPad = () => { $('tl-pad').innerHTML = `<path d="${path(pad)}" fill="none" stroke="${ink()}" stroke-width="${pen()}" stroke-linecap="round" stroke-linejoin="round"/>`; };

  function go(to) {
    if (!pages[to] || to === at) return false;
    at = to;
    picked = -1;
    $('tl-strip').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === at));
    $('tl-pdf').scrollTo(0, 0);
    showPicked();
    paint();
    return true;
  }

  /* TOUCHING THE PAGE */

  function mount() {
    mode = '';
    picked = -1;
    zoom = 0;
    paintAll();
    const el = $('tl-page');
    const point = (e) => { const r = el.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * view.width, (e.clientY - r.top) / r.height * view.height]; };
    let down = null;
    el.addEventListener('pointerdown', (e) => {
      if (!view || !page() || e.button) return;
      const [x, y] = point(e);
      down = [e.clientX, e.clientY];
      if (mode === 'mark') {
        el.setPointerCapture(e.pointerId);
        history.push();
        const line = [view.convertToPdfPoint(x, y)];
        page().art.push({ kind: 'mark', color: marker, width: 14, lines: [line] });
        drag = { line, x, y };
        paintArt();
        syncTool();
        return;
      }
      const a = page().art[picked];
      if (!a) return;
      const box = boxOf(a);
      if (Math.hypot(x - box[0], y - box[1]) < 24) {
        history.push();
        page().art.splice(picked, 1);
        picked = -1;
        down = null;
        paintArt();
        syncTool();
        return;
      }
      const sizes = Math.hypot(x - box[2], y - box[3]) < 26;
      if (!sizes && !(x > box[0] && x < box[2] && y > box[1] && y < box[3])) return;
      el.setPointerCapture(e.pointerId);
      drag = { box: sizes ? box : null, from: copy(a), x, y, moved: false };
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const [x, y] = point(e);
      if (drag.line) {
        // A line of words is straight, a finger is not.
        if (toolSetting('pdf', 'straight') && Math.abs(x - drag.x) > 1.2 * Math.abs(y - drag.y)) drag.line.splice(1, Infinity, view.convertToPdfPoint(x, drag.y));
        else drag.line.push(view.convertToPdfPoint(x, y));
        paintArt();
        return;
      }
      if (!drag.moved) { if (Math.hypot(x - drag.x, y - drag.y) < 3) return; history.push(); drag.moved = true; syncTool(); }
      const a = page().art[picked];
      let to = ([X, Y]) => [X + x - drag.x, Y + y - drag.y];
      if (drag.box) {
        const [bx, by, bx2] = drag.box;
        const k = Math.min(5, Math.max(0.25, (x - bx) / (bx2 - bx)));
        a.width = drag.from.width * k;
        to = ([X, Y]) => [bx + (X - bx) * k, by + (Y - by) * k];
      }
      a.lines = drag.from.lines.map((line) => line.map((p) => view.convertToPdfPoint(...to(view.convertToViewportPoint(...p)))));
      paintArt();
    });
    const up = (e) => {
      const was = drag;
      drag = null;
      if (was || !down || e.type === 'pointercancel' || mode) return;
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) {
        // Not zoomed in: a swipe goes to the next page.
        const dx = e.clientX - down[0];
        if (!zoom && Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - down[1]) && go(at + ((dx < 0) !== isRtl() ? 1 : -1))) syncTool();
        return;
      }
      const [x, y] = point(e);
      picked = page().art.findLastIndex((a) => { const b = boxOf(a); return x > b[0] && x < b[2] && y > b[1] && y < b[3]; });
      paintArt();
      syncTool();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);

    const sign = $('tl-pad');
    const spot = (e) => { const r = sign.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PAD[0], (e.clientY - r.top) / r.height * PAD[1]]; };
    let on = false;
    sign.addEventListener('pointerdown', (e) => { on = true; sign.setPointerCapture(e.pointerId); pad.push([spot(e)]); paintPad(); syncTool(); });
    sign.addEventListener('pointermove', (e) => {
      if (!on) return;
      const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const x of all.length ? all : [e]) pad[pad.length - 1].push(spot(x));
      paintPad();
    });
    for (const x of ['pointerup', 'pointercancel']) sign.addEventListener(x, () => { on = false; });
  }

  function keepSignature() {
    try {
      if (toolSetting('pdf', 'keep') && pad.length) localStorage.setItem(KEPT, JSON.stringify(pad.map((line) => line.map((p) => p.map(Math.round)))));
      if (!toolSetting('pdf', 'keep')) localStorage.removeItem(KEPT);
    } catch (err) { /* storage blocked */ }
  }

  function keptSignature() {
    try { return (toolSetting('pdf', 'keep') && JSON.parse(localStorage.getItem(KEPT))) || []; } catch (err) { return []; }
  }

  // The signature goes near the end of the page, and can be moved from there.
  function putSignature() {
    if (!pad.length || !view) return;
    history.push();
    const all = pad.flat();
    const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
    const w = Math.max(20, Math.max(...xs) - x0);
    const h = Math.max(1, Math.max(...ys) - y0);
    const room = $('tl-pad').getBoundingClientRect();
    const tall = (room.height / PAD[1]) / (room.width / PAD[0]); // the pad is not always as wide as it was planned
    const k = Math.min(view.width * 0.42 / w, view.height * 0.16 / (h * tall));
    const left = view.width * 0.1;
    const top = view.height * 0.86 - h * k * tall;
    page().art.push({ kind: 'pen', color: ink(), width: pen() * k / view.scale, lines: pad.map((line) => line.map(([x, y]) => view.convertToPdfPoint(left + (x - x0) * k, top + (y - y0) * k * tall))) });
    picked = page().art.length - 1;
    keepSignature();
    pad = [];
    mode = '';
    toast(t('Drag it where you want it'));
  }

  // More pages, after the one that is shown
  async function add(list) {
    const more = [];
    try {
      for (const { file, name } of list) {
        const bytes = await pdfOf(file, name);
        const doc = await reader(bytes).catch((err) => { throw Object.assign(err, { say: t('{file} cannot be opened here', { file: name }) }); });
        more.push({ bytes, doc });
      }
    } catch (err) { for (const x of more) x.doc.destroy(); throw err; }
    if (!files.length) { for (const x of more) x.doc.destroy(); return; } // closed meanwhile
    history.push();
    const fresh = more.flatMap(({ doc }, i) => Array.from({ length: doc.numPages }, (_, n) => ({ s: files.length + i, n, turn: 0, art: [] })));
    files.push(...more);
    pages.splice(at + 1, 0, ...fresh);
    at++;
    picked = -1;
    paintAll();
    syncTool();
    toast(t(fresh.length === 1 ? 'Added 1 page' : 'Added {n} pages', { n: fresh.length }));
  }

  /* SAVING */

  async function save() {
    const color = (hex) => rgb(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255));
    const { PDFDocument, degrees, rgb, LineCapStyle } = await pdfWriter();
    let to;
    try { to = await PDFDocument.load(files[0].bytes); } catch (err) { throw Object.assign(err, { say: 'This PDF is protected and cannot be changed' }); }
    // Pages in their old order stay where they are, so forms, links and bookmarks go on working. New ones go in between.
    const old = pages.filter((p) => !p.s);
    const same = old.length === to.getPageCount() && old.every((p, i) => p.n === i);
    const own = same ? to.getPages() : [];
    if (!same) to = await PDFDocument.create();
    const copies = new Map();
    for (let s = same ? 1 : 0; s < files.length; s++) {
      const mine = pages.filter((p) => p.s === s);
      if (!mine.length) continue;
      const made = s ? await pagesFor(to, files[s].bytes, mine.map((p) => p.n)) : await to.copyPages(await PDFDocument.load(files[0].bytes), mine.map((p) => p.n));
      mine.forEach((p, i) => copies.set(p, made[i]));
    }
    pages.forEach((p, i) => {
      const one = copies.has(p) ? to.insertPage(i, copies.get(p)) : own[p.n];
      if (p.turn) one.setRotation(degrees((one.getRotation().angle + p.turn) % 360));
      for (const a of p.art) {
        for (const line of a.lines) {
          one.drawSvgPath('M' + line.map(([x, y]) => `${x.toFixed(2)} ${(-y).toFixed(2)}`).join('L') + (line.length < 2 ? 'l0.01 0' : ''), {
            x: 0, y: 0, borderColor: color(a.color), borderWidth: a.width, borderOpacity: a.kind === 'mark' ? 0.45 : 1, borderLineCap: LineCapStyle.Round,
          });
        }
      }
    });
    return new File([await to.save()], 'file.pdf', { type: 'application/pdf', lastModified: Date.now() });
  }

  return {
    history,
    settings: [
      { key: 'ink', name: 'Color of the signature', was: INKS[0][0], list: INKS },
      { key: 'pen', name: 'Pen', was: 'normal', list: [['thin', 'Thin'], ['normal', 'Normal'], ['thick', 'Thick']] },
      { key: 'keep', name: 'Remember my signature on this device', was: false },
      { key: 'straight', name: 'Straight highlights', was: true },
    ],
    tour: [
      ['[data-act="sign"]', 'Draw your name here, then drag it to the right place.', () => { mode = ''; }],
      ['[data-act="mark"]', 'Mark words with your finger, in four colors.'],
      ['[data-act="pages"]', 'Turn, move, add or delete pages in here.'],
      ['.tl-pager', 'Go to another page, or zoom in to read.'],
    ],
    changed(key) { if (key === 'keep') keepSignature(); paintPad(); },
    colors: () => playerColors({ h: 36, c: 0.15, h2: 128 }, 'light'),

    async open(blob) {
      await libs();
      const bytes = new Uint8Array(await blob.arrayBuffer());
      shut();
      let doc;
      try { doc = await reader(bytes); } catch (err) { throw Object.assign(err, { say: err.name === 'PasswordException' ? 'This PDF has a password' : 'This file cannot be opened here' }); }
      files = [{ bytes, doc }];
      pages = Array.from({ length: doc.numPages }, (_, n) => ({ s: 0, n, turn: 0, art: [] }));
      at = 0;
      pad = [];
      view = null;
      small.clear();
      history.clear();
      pdfWriter().catch(() => {}); // so that saving works later without internet too
    },

    html: () => `<div class="tl-view is-pdf" id="tl-pdf"><div id="tl-page" class="tl-page"><canvas width="1" height="1"></canvas><svg id="tl-over" aria-hidden="true"></svg></div><div id="tl-words" class="sr-only"></div></div>
      <div class="tl-side"><div class="tl-pager">${tlBtn('before', 'Previous page', 'left')}<b id="tl-at" dir="ltr" role="status"></b>${tlBtn('after', 'Next page', 'right')}${tlBtn('zoom', 'Zoom')}</div>
      <div id="tl-strip" class="tl-strip"></div>
      <div id="tl-sign" class="tl-sign"><b>${escapeHtml(t('Sign here'))}</b><button type="button" data-act="clear">${escapeHtml(t('Clear'))}</button><i></i><svg id="tl-pad" viewBox="0 0 ${PAD.join(' ')}" preserveAspectRatio="none" role="img" aria-label="${escapeHtml(t('Draw your signature here'))}"></svg></div>
      <div class="tl-marks"><span>${escapeHtml(t('Slide over the words'))}</span><div class="tl-pens">${MARKS.map((c, i) => `<button type="button" data-mark="${c}" aria-label="${escapeHtml(t('Color'))} ${i + 1}" style="background: ${c}"></button>`).join('')}</div></div>
      <div class="tl-page-tools">${tlWords([['turn', 'Turn'], ['left', 'Earlier'], ['right', 'Later'], ['add', 'Add'], ['del', 'Delete']])}</div>
      <div class="tl-start">${tlWords([['sign', 'Sign'], ['mark', 'Highlight'], ['pages', 'Pages']])}</div>
      ${tlFoot('Save', tlBtn('back', 'Back', 'close'))}</div>`,
    mount,
    resize: () => { if (view) paint(); },
    escape() { if (!mode) return false; mode = ''; pad = []; return true; },

    sync() {
      const parts = { '.tl-pager': mode !== 'sign' && mode !== 'pages', '#tl-strip': mode === 'pages', '#tl-sign': mode === 'sign', '.tl-marks': mode === 'mark', '.tl-page-tools': mode === 'pages', '.tl-start': !mode, '[data-act="back"]': mode === 'sign' };
      let moved = false;
      for (const [part, on] of Object.entries(parts)) {
        const el = $('tool').querySelector(part);
        if (el.hidden === on) moved = true;
        el.hidden = !on;
      }
      if (moved) { if (mode === 'pages') showPicked(); paint(); } // there is more or less room for the page now
      const btn = $('tool').querySelector('.tl-main-btn');
      btn.textContent = mode === 'mark' || mode === 'pages' ? sayDone() : t(!mode ? 'Save' : pad.length ? 'Put it on the page' : 'Draw your name above');
      btn.disabled = mode === 'sign' && !pad.length;
      if (mode === 'sign') paintPad();
      $('tl-at').textContent = `${at + 1} / ${pages.length}`;
      $('tl-strip').querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', i === at));
      for (const b of $('tool').querySelectorAll('[data-mark]')) b.setAttribute('aria-pressed', b.dataset.mark === marker);
      for (const [act, on] of [['left', at > 0], ['right', at < pages.length - 1], ['before', at > 0], ['after', at < pages.length - 1], ['del', pages.length > 1]]) $('tool').querySelector(`[data-act="${act}"]`).disabled = !on;
      paintArt();
    },
    isOn: (act) => (act === 'zoom' ? zoom > 0 : undefined),

    ownSave: () => !!mode,
    click(act, btn) {
      if (btn.dataset.page) { go(Number(btn.dataset.page)); return; }
      if (btn.dataset.mark) { marker = btn.dataset.mark; return; }
      if (act === 'save') { if (mode === 'sign') putSignature(); else mode = ''; return; }
      if (act === 'sign' || act === 'mark' || act === 'pages') { mode = act; picked = -1; pad = act === 'sign' ? keptSignature() : []; }
      if (act === 'back') { mode = ''; pad = []; }
      if (act === 'before' || act === 'after') go(at + (act === 'before' ? -1 : 1));
      if (act === 'clear') pad = [];
      if (act === 'zoom') { zoom = (zoom + 1) % ZOOMS.length; paint(); }
      if (act === 'turn') { history.push(); page().turn = (page().turn + 90) % 360; picked = -1; paintAll(); }
      if (act === 'left' || act === 'right') {
        const to = at + (act === 'left' ? -1 : 1);
        if (!pages[to]) return;
        history.push();
        [pages[at], pages[to]] = [pages[to], pages[at]];
        at = to;
        paintStrip();
      }
      if (act === 'add') openJoin({ title: 'Add pages', name: 'Add {n}', go: add });
      if (act === 'del' && pages.length > 1) { history.push(); pages.splice(at, 1); at = Math.min(at, pages.length - 1); picked = -1; paintAll(); }
    },
    key(e) {
      if ($('tl-page').contains(e.target) || !['ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Delete'].includes(e.key)) return false;
      if (e.key === 'Delete') { if (picked < 0) return false; history.push(); page().art.splice(picked, 1); picked = -1; return true; }
      const next = e.key === 'PageDown' || e.key === (isRtl() ? 'ArrowLeft' : 'ArrowRight');
      return go(at + (next ? 1 : -1));
    },

    canUndo: () => (mode === 'sign' ? pad.length > 0 : history.list.length > 0),
    undo() { if (mode === 'sign') pad.pop(); else history.undo(); },
    save,
    leave() { run++; strip++; shut(); view = null; pages = []; small.clear(); history.clear(); },
    state: () => ({ pages, at, mode, picked, view }),
  };
})();
