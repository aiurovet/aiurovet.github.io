/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changing PowerPoint files (.pptx). slideview.js draws them. Only the slides that were changed are written anew,
// so animations, notes, charts and everything that is not shown here are still there afterwards.

'use strict';

fileTools.slides = (() => {
  const { PX, num, all, kids, link, draw, themeOf, chainOf, placeOf, phOf, bodyOf, SHOWN } = slideView;
  const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const TYPE = 'application/vnd.openxmlformats-officedocument.presentationml.';
  const SHARED = ['slideLayout', 'image', 'media', 'video', 'audio', 'hyperlink', 'slide', 'theme', 'tags', 'font']; // the rest belongs to one slide only
  const MOST_PIC = 2400;                    // points wide or high
  let zip = null;
  let own = null;                           // what the whole file has
  let slides = [];                          // { path, xml, rels, from }: never changed, only replaced
  let at = 0;
  let live = null;                          // the slide that is shown: { slide, doc, el, things, texts, scale }
  let pick = -1;                            // the thing that is chosen
  let writing = null;                       // the words that are being changed
  let panel = '';                           // 'color' or 'fill'
  let ink = '';
  let range = null;
  let last = 0;
  let run = 0;
  let drag = null;
  let docs = new WeakMap();
  let drawnOnes = new WeakMap();
  let timer = 0;

  // Slides are not copied for every step, as they never change.
  const history = new ToolHistory(() => null, (x) => { slides = x.slides; at = Math.min(x.at, slides.length - 1); stopWriting(true); pick = -1; paintAll(); });
  history.push = function push() {
    this.list.push([this.now, { slides: slides.slice(), at }]);
    if (this.list.length > 80) this.list.shift();
    this.now = ++this.last;
  };
  history.undo = function undo() {
    if (!this.list.length) return;
    const [now, was] = this.list.pop();
    this.now = now;
    this.set(was);
  };

  const cur = () => slides[at];
  const view = () => $('sd-view');
  const chosen = () => (live && live.things[pick] ? live.things[pick][0] : null);
  const textsOf = (n) => (live && live.things[n] ? [...live.things[n][1].querySelectorAll('[data-b]')] : []);

  /* READING */

  // { rId1: { type, kind, path, target, out } }. `kind` is the end of `type`.
  async function relsIn(path) {
    if (own.rels[path]) return own.rels[path];
    const doc = await zip.xml(relsPath(path));
    const found = await relsOf(zip, path);
    const list = {};
    for (const x of doc ? doc.getElementsByTagName('Relationship') : []) {
      const id = x.getAttribute('Id');
      list[id] = { type: x.getAttribute('Type') || '', kind: found[id].type, path: found[id].out ? '' : found[id].path, target: x.getAttribute('Target') || '', out: found[id].out };
    }
    own.rels[path] = list;
    return list;
  }

  const relsNow = async (slide) => slide.rels || relsIn(slide.path);

  async function docOf(slide) {
    let doc = docs.get(slide);
    if (!doc) {
      doc = slide.xml ? new DOMParser().parseFromString(slide.xml, 'application/xml') : await zip.xml(slide.path);
      if (!doc) throw cannotOpen('This file cannot be opened here');
      docs.set(slide, doc);
    }
    return doc;
  }

  async function urlOf(path) {
    if (own.urls[path] === undefined) {
      const type = typeOf({ type: '' }, path) || '';
      const entry = own.media[path] || (zip.has(path) ? await zip.read(zip.find(path)) : null);
      own.urls[path] = entry && /^image\/(png|jpeg|gif|webp|bmp|svg)/.test(type) ? URL.createObjectURL(entry.slice(0, entry.size, type)) : '';
    }
    return own.urls[path];
  }

  async function picsOf(rels) {
    const out = {};
    for (const [id, x] of Object.entries(rels)) if (x.kind === 'image' && !x.out) out[id] = await urlOf(x.path);
    return out;
  }

  // A layout or a master, with its pictures
  async function part(path) {
    if (!path) return null;
    if (!own.parts[path]) {
      const rels = await relsIn(path);
      own.parts[path] = { doc: await zip.xml(path), pics: await picsOf(rels), up: (Object.values(rels).find((x) => x.kind === 'slideMaster') || {}).path, theme: (Object.values(rels).find((x) => x.kind === 'theme') || {}).path };
    }
    return own.parts[path];
  }

  async function partsOf(rels) {
    const out = {};
    const drawings = Object.entries(rels).filter(([, x]) => x.kind === 'diagramDrawing');
    for (const [id, x] of Object.entries(rels)) {
      if (x.kind === 'chart') out[id] = await zip.xml(x.path).catch(() => null);
      if (x.kind === 'diagramData' && drawings.length) {
        const data = await zip.xml(x.path).catch(() => null);
        const to = data && all(data, 'dataModelExt').map((y) => y.getAttribute('relId')).find(Boolean);
        out[id] = await zip.xml((rels[to] || drawings[0][1]).path).catch(() => null);
      }
    }
    return out;
  }

  async function drawOne(slide, number, texts) {
    const doc = await docOf(slide);
    const rels = await relsNow(slide);
    const layout = await part((Object.values(rels).find((x) => x.kind === 'slideLayout') || {}).path);
    const master = await part(layout && layout.up);
    const theme = master && master.theme ? own.themes[master.theme] = own.themes[master.theme] || themeOf(await zip.xml(master.theme)) : { colors: {}, major: 'sans-serif', minor: 'sans-serif', backs: [] };
    const clr = master && xmlKid(master.doc.documentElement, 'clrMap');
    const made = draw({
      doc, layout: layout && layout.doc, master: master && master.doc, theme, map: clr ? Object.fromEntries([...clr.attributes].map((a) => [a.name, a.value])) : {},
      pics: await picsOf(rels), layoutPics: layout ? layout.pics : {}, masterPics: master ? master.pics : {}, parts: await partsOf(rels),
      tables: own.tables, words: own.words, number, w: own.w, h: own.h, texts,
    });
    return { ...made, theme, above: [layout, master].filter(Boolean).map((x) => x.doc.documentElement) };
  }

  /* SHOWING */

  function fit() {
    if (!live || !view()) return;
    const box = view().getBoundingClientRect();
    live.scale = Math.max(0.05, Math.min((box.width - 4) / own.w, (box.height - 4) / own.h));
    const stage = $('sd-stage');
    Object.assign(stage.style, { width: own.w * live.scale + 'px', height: own.h * live.scale + 'px' });
    live.el.style.transform = `scale(${live.scale})`;
    frame();
  }

  async function paint() {
    const mine = ++run;
    const slide = cur();
    const texts = [];
    let made;
    try { made = await drawOne(slide, at + 1, texts); } catch (err) { if (mine === run && view()) toast(t('This file cannot be opened here'), true); return; }
    if (mine !== run || !view() || slide !== cur()) return;
    live = { slide, doc: docs.get(slide), texts, scale: 1, ...made };
    for (const x of texts) x.html = [...x.el.children].map((p) => p.outerHTML);
    for (const [xml, el] of live.things) {
      const ph = xml.localName === 'sp' && phOf(xml);
      const box = el.querySelector('.sd-words');
      const first = box && box.querySelector('[data-r]');
      if (ph && box && !box.textContent.trim() && !['dt', 'ftr', 'sldNum'].includes(ph.getAttribute('type'))) { box.dataset.say = t('Tap here to write'); box.style.color = first ? first.style.color : ''; }
    }
    $('sd-stage').replaceChildren(live.el, $('sd-lines'), $('sd-pick'));
    if (pick >= live.things.length) pick = -1;
    fit();
    syncTool();
  }

  function strip() {
    const list = $('tl-strip');
    if (!list) return;
    const buttons = slides.map((slide, i) => {
      let btn = drawnOnes.get(slide);
      if (!btn) {
        btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'sd-mini';
        btn.style.width = 66 * own.w / own.h + 8 + 'px';
        btn.append(document.createElement('div'), document.createElement('span'));
        btn.slide = slide;
        drawnOnes.set(slide, btn);
        own.watch.observe(btn);
      }
      btn.dataset.slide = i;
      btn.setAttribute('aria-label', t('{n} of {all}', { n: i + 1, all: slides.length }));
      btn.setAttribute('aria-pressed', i === at);
      btn.lastChild.textContent = i + 1;
      return btn;
    });
    const same = list.children.length === buttons.length && buttons.every((x, i) => list.children[i] === x);
    if (!same) list.replaceChildren(...buttons);
    if (own.shownAt !== at) { own.shownAt = at; const btn = list.children[at]; if (btn) list.scrollLeft = btn.offsetLeft - list.clientWidth / 2 + btn.offsetWidth / 2; }
  }

  async function mini(btn) {
    if (btn.done) return;
    btn.done = true;
    own.watch.unobserve(btn);
    const made = await drawOne(btn.slide, Number(btn.dataset.slide) + 1, null).catch(() => null);
    if (!made || !own) return;
    made.el.style.transform = `scale(${66 / own.h})`;
    btn.firstChild.replaceChildren(made.el);
  }

  function paintAll() { strip(); return paint(); }

  // After a change in the slide that is shown
  function commit(again = true) {
    const was = cur();
    const next = { ...was, xml: new XMLSerializer().serializeToString(live.doc) };
    docs.delete(was);                       // that one is read again if it comes back
    docs.set(next, live.doc);
    slides = slides.map((x) => (x === was ? next : x));
    live.slide = next;
    // While typing, the small one waits.
    const old = drawnOnes.get(was);
    if (again) { strip(); return paint(); }
    clearTimeout(timer);
    drawnOnes.set(next, old);
    timer = setTimeout(() => { if (cur() === next) { drawnOnes.delete(next); strip(); } }, 700);
    return null;
  }

  /* CHOOSING AND MOVING */

  function frame() {
    const box = $('sd-pick');
    const thing = live && live.things[pick];
    box.hidden = !thing;
    if (!thing) return;
    const el = thing[1];
    const s = live.scale;
    const [x, y, w, h] = ['left', 'top', 'width', 'height'].map((k) => parseFloat(el.style[k]) * s);
    const high = el.querySelector(':scope > table') ? el.firstChild.offsetHeight * s : h;
    Object.assign(box.style, { left: x - 3 + 'px', top: y - 3 + 'px', width: w + 6 + 'px', height: high + 6 + 'px', transform: el.style.transform.replace(/scale\(.*\)/, '') });
    box.classList.toggle('no-size', !canSize(thing[0]) || !!writing);
  }

  const canMove = (xml) => ['sp', 'pic', 'cxnSp', 'grpSp', 'graphicFrame'].includes(xml.localName);
  const canSize = (xml) => ['sp', 'pic', 'cxnSp', 'grpSp'].includes(xml.localName);
  const aNs = () => own.a;

  function make(name, attrs = {}) {
    const el = live.doc.createElementNS(aNs(), 'a:' + name);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    return el;
  }

  // Its own place in the file. One that it only has from the layout is copied first.
  function placeIn(xml) {
    const chain = chainOf(xml, { above: live.above });
    const now = placeOf(chain);
    if (!now) return null;
    const holder = xml.localName === 'graphicFrame' ? xml : xmlKid(xml, xml.localName === 'grpSp' ? 'grpSpPr' : 'spPr');
    let f = xmlKid(holder, 'xfrm');
    if (!f || !xmlKid(f, 'off')) { if (f) f.remove(); f = live.doc.importNode(now.f, true); holder.prepend(f); }
    return f;
  }

  function movePick(to) {
    const f = placeIn(chosen());
    const whole = (x) => String(Math.round(x * PX));
    xmlKid(f, 'off').setAttribute('x', whole(to.x));
    xmlKid(f, 'off').setAttribute('y', whole(to.y));
    if (to.w === undefined) return;
    xmlKid(f, 'ext').setAttribute('cx', whole(to.w));
    xmlKid(f, 'ext').setAttribute('cy', whole(to.h));
  }

  const placeNow = () => { const s = live.things[pick][1].style; return { x: parseFloat(s.left), y: parseFloat(s.top), w: parseFloat(s.width), h: parseFloat(s.height) }; };

  function choose(n) {
    if (n !== pick) { stopWriting(); panel = ''; }
    pick = n;
    frame();
    syncTool();
  }

  function down(e) {
    if (!live || e.button > 0 || (writing && writing.el.contains(e.target))) return;
    const size = e.target.closest('#sd-pick i');
    const hit = e.target.closest('[data-n]');
    const n = size ? pick : hit ? Number(hit.dataset.n) : -1;
    if (writing) stopWriting();
    if (n < 0) { choose(-1); return; }
    const was = pick === n;
    if (!was) choose(n);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, was, size: !!size, from: placeNow(), to: null, can: size || canMove(chosen()) };
    $('sd-stage').setPointerCapture(e.pointerId);
  }

  function move(e) {
    if (!drag || drag.id !== e.pointerId || !drag.can) return;
    const [dx, dy] = [(e.clientX - drag.x) / live.scale, (e.clientY - drag.y) / live.scale];
    if (!drag.to && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    const { from } = drag;
    const el = live.things[pick][1];
    let to;
    const lines = [];
    if (drag.size) {
      to = { ...from, w: Math.max(12, from.w + dx), h: Math.max(chosen().localName === 'cxnSp' ? 0 : 12, from.h + dy) };
      if (chosen().localName === 'pic') { const k = Math.max(12 / Math.min(from.w, from.h), (to.w / from.w + to.h / from.h) / 2); to.w = from.w * k; to.h = from.h * k; }
      Object.assign(el.style, { width: to.w + 'px', height: to.h + 'px' });
    } else {
      to = { x: from.x + dx, y: from.y + dy };
      if (toolSetting('slides', 'snap')) {
        const near = 7 / live.scale;
        if (Math.abs(to.x + from.w / 2 - own.w / 2) < near) { to.x = (own.w - from.w) / 2; lines.push('<i class="is-x"></i>'); }
        if (Math.abs(to.y + from.h / 2 - own.h / 2) < near) { to.y = (own.h - from.h) / 2; lines.push('<i class="is-y"></i>'); }
      }
      // A part of it stays where a finger can find it.
      to.x = Math.min(own.w - 24, Math.max(24 - from.w, to.x));
      to.y = Math.min(own.h - 24, Math.max(24 - from.h, to.y));
      Object.assign(el.style, { left: to.x + 'px', top: to.y + 'px' });
    }
    drag.to = to;
    $('sd-lines').innerHTML = lines.join('');
    frame();
  }

  function up(e) {
    if (!drag || drag.id !== e.pointerId) return;
    const { to, was } = drag;
    drag = null;
    $('sd-lines').innerHTML = '';
    if (to && e.type !== 'pointercancel') { history.push(); movePick(to); commit(); syncTool(); return; }
    if (to) { paint(); return; }
    // The second tap on words changes them.
    if (was) {
      const under = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest('[data-b]')).find((x) => x && textsOf(pick).includes(x));
      write(under || textsOf(pick)[0], e);
    }
  }

  /* WRITING */

  function write(el, point) {
    const text = el && live.texts[Number(el.dataset.b)];
    if (!text) return;
    writing = text;
    delete el.dataset.say;
    el.contentEditable = 'true';
    el.spellcheck = toolSetting('slides', 'spell');
    el.setAttribute('role', 'textbox');
    el.setAttribute('aria-multiline', 'true');
    document.execCommand('defaultParagraphSeparator', false, 'p');
    el.focus({ preventScroll: true });
    const r = point && document.caretRangeFromPoint ? document.caretRangeFromPoint(point.clientX, point.clientY) : null;
    const to = document.createRange();
    if (r && el.contains(r.startContainer)) to.setStart(r.startContainer, r.startOffset); else { to.selectNodeContents(el); to.collapse(false); }
    getSelection().removeAllRanges();
    getSelection().addRange(to);
    last = 0;
    frame();
    syncTool();
    follow();
  }

  function stopWriting(quiet) {
    if (!writing) return;
    const { el } = writing;
    writing = null;
    range = null;
    if (el.isConnected) { el.contentEditable = 'false'; el.removeAttribute('contenteditable'); el.blur(); }
    clearTimeout(timer);
    if (quiet || !live || live.slide !== cur()) return;
    if (drawnOnes.get(cur()) && drawnOnes.get(cur()).slide !== cur()) drawnOnes.delete(cur());
    paintAll();
  }

  // On a phone the slide goes up, so that the words are above the keyboard.
  function follow() {
    const box = view();
    if (!box) return;
    box.scrollTop = 0;
    if (!writing) return;
    const a = writing.el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    if (a.bottom > b.bottom) box.scrollTop = Math.min(a.bottom - b.bottom + 12, a.top - b.top);
  }

  const norm = (css) => { const x = norm.el = norm.el || document.createElement('i'); x.style.color = ''; x.style.color = css; return x.style.color; };
  const hexOf = (css) => (norm(css).match(/\d+/g) || [0, 0, 0]).slice(0, 3).map((x) => Number(x).toString(16).padStart(2, '0')).join('').toUpperCase();

  // How words look now, and which of it was said where they stand
  function seen(node, top) {
    const el = node.nodeType === 1 ? node : node.parentElement;
    const css = getComputedStyle(el);
    const out = { bold: Number(css.fontWeight) >= 600, ital: css.fontStyle === 'italic', line: false, color: '', size: 0 };
    for (let x = el; x && x !== top; x = x.parentElement) {
      if (/underline/.test(x.style.textDecorationLine || x.style.textDecoration) || x.tagName === 'U') out.line = true;
      if (!out.color && x.style.color) out.color = norm(x.style.color);
      if (!out.size && /px$/.test(x.style.fontSize)) out.size = parseFloat(x.style.fontSize);
    }
    return out;
  }

  // The look of a run in the file, with what was changed here
  function lookFor(base, now, scale) {
    const from = base && base.rPr;
    const pr = make('rPr');
    if (from) { for (const a of from.attributes) if (a.name !== 'err') pr.setAttributeNS(a.namespaceURI, a.name, a.value); for (const c of from.children) pr.append(live.doc.importNode(c, true)); }
    const was = base ? base.look : { bold: false, ital: false, line: '', color: '', size: 0, base: 0 };
    if (now.bold !== was.bold) pr.setAttribute('b', now.bold ? '1' : '0');
    if (now.ital !== was.ital) pr.setAttribute('i', now.ital ? '1' : '0');
    if (now.line !== /underline/.test(was.line)) pr.setAttribute('u', now.line ? 'sng' : 'none');
    if (now.size && !was.base && Math.abs(now.size - was.size) > 0.3) pr.setAttribute('sz', String(Math.min(400000, Math.max(100, Math.round(now.size * 0.75 / scale * 2) * 50))));
    if (now.color && now.color !== norm(was.color)) putFill(pr, hexOf(now.color));
    return pr;
  }

  function putFill(pr, hex) {
    for (const x of kids(pr)) if (/Fill$/.test(x.localName)) x.remove();
    const fill = make('solidFill');
    fill.append(make('srgbClr', { val: hex }));
    pr.insertBefore(fill, kids(pr).find((x) => !['ln', 'xfrm', 'custGeom', 'prstGeom'].includes(x.localName) || (x.localName === 'ln' && pr.localName === 'spPr')) || null);
  }

  // From the page back into the slide. A line that is as it was keeps all that it had.
  function put(text) {
    const { body, el, paras, looks, atoms, html } = text;
    const scale = num(xmlKid(xmlKid(body, 'bodyPr'), 'normAutofit'), 'fontScale', 100000) / 100000;
    const used = new Set();
    const out = [];
    for (const row of el.children) {
      const n = row.dataset.p === undefined ? -1 : Number(row.dataset.p);
      const src = paras[n];
      if (src && !used.has(n) && row.outerHTML === html[n]) { used.add(n); out.push(src); continue; }
      used.add(n);
      const p = make('p');
      const pr = src && xmlKid(src, 'pPr');
      if (pr) p.append(live.doc.importNode(pr, true));
      let base = null;
      let was = null;
      const first = row.querySelector('[data-r]');
      const parts = [];
      const walk = (node) => {
        for (const c of node.childNodes) {
          if (c.nodeType === 1 && c.dataset.a !== undefined) { parts.push(live.doc.importNode(atoms[Number(c.dataset.a)], true)); was = null; continue; }
          if (c.nodeType === 1 && c.tagName !== 'BR') { walk(c); continue; }
          if (c.nodeType !== 1 && c.nodeType !== 3) continue;
          const holder = c.parentElement.closest('[data-r]') || first;
          base = holder && row.contains(holder) ? looks[Number(holder.dataset.r)] : base || looks[0];
          const look = lookFor(base, seen(c, row), scale);
          if (c.nodeType === 1) { const br = make('br'); br.append(look); parts.push(br); was = null; continue; }
          const words = c.data.replace(/[\u0000-\u0008\u000b-\u001f\ufffe\uffff]/g, '');
          if (!words) continue;
          const key = look.outerHTML;
          if (was && was.key === key) { was.t.textContent += words; continue; }
          const r = make('r');
          const t_ = make('t');
          t_.textContent = words;
          r.append(look, t_);
          parts.push(r);
          was = { key, t: t_ };
        }
      };
      walk(row);
      const tail = parts[parts.length - 1];
      let end = null;
      if (tail && tail.localName === 'br') { end = xmlKid(tail, 'rPr'); parts.pop(); } // an empty line needs one to be seen
      p.append(...parts);
      const old = src && xmlKid(src, 'endParaRPr');
      if (end || old) { const x = make('endParaRPr'); for (const a of (end || old).attributes) x.setAttributeNS(a.namespaceURI, a.name, a.value); for (const c of (end || old).children) x.append(live.doc.importNode(c, true)); p.append(x); }
      out.push(p);
    }
    for (const x of kids(body, 'p')) x.remove();
    body.append(...(out.length ? out : [make('p')]));
  }

  // The box holds only lines. Browsers do not always keep to that.
  function tidy(el) {
    for (const c of [...el.childNodes]) {
      if (c.nodeType === 1 && c.tagName === 'P') continue;
      if (c.nodeType === 3 && !c.data) { c.remove(); continue; }
      const p = document.createElement('p');
      p.dataset.p = 0;
      if (c.nodeType === 1 && c.tagName === 'DIV') { p.append(...c.childNodes); c.replaceWith(p); } else { c.before(p); p.append(c); }
    }
    if (!el.children.length) {
      const { looks } = writing;
      const p = document.createElement('p');
      p.dataset.p = 0;
      p.innerHTML = '<span data-r="0"><br></span>';
      if (looks[0]) { p.firstChild.style.fontSize = looks[0].look.size + 'px'; p.firstChild.style.color = looks[0].look.color; }
      el.append(p);
    }
  }

  function beforeTyping(e) {
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') { e.preventDefault(); if (e.inputType === 'historyUndo') undoTool(); return; }
    if (/^insertFromDrop|^deleteByDrag/.test(e.inputType)) { e.preventDefault(); return; }
    const now = Date.now();
    if (now - last > 900 || e.inputType === 'insertParagraph') history.push();
    last = now;
  }

  function typed() {
    if (!writing) return;
    const loose = [...writing.el.childNodes].some((x) => x.nodeType !== 1 || x.tagName !== 'P') || !writing.el.children.length;
    if (loose) { tidy(writing.el); const r = getSelection(); if (!writing.el.contains(r.anchorNode) || r.anchorNode === writing.el) { r.selectAllChildren(writing.el.lastElementChild); r.collapseToEnd(); } }
    put(writing);
    commit(false);
    syncTool();
    requestAnimationFrame(follow);
  }

  function picked() {
    const s = getSelection();
    if (writing && s.rangeCount && writing.el.contains(s.anchorNode)) range = s.getRangeAt(0).cloneRange();
    return writing && range && writing.el.contains(range.startContainer) ? range : null;
  }

  /* THE LOOK OF WORDS: of those that are selected, or of all in what is chosen */

  const spansIn = () => textsOf(pick).flatMap((el) => [...el.querySelectorAll('[data-r]')]);

  function isNow(act) {
    const r = picked();
    if (r && !r.collapsed) { let node = r.startContainer; if (node.nodeType === 1) node = node.childNodes[r.startOffset] || node; else if (r.startOffset === node.length) { const w = document.createTreeWalker(writing.el, NodeFilter.SHOW_TEXT); w.currentNode = node; node = w.nextNode() || node; } return seen(node, writing.el)[act]; }
    if (r && document.activeElement === writing.el) return document.queryCommandState({ bold: 'bold', ital: 'italic', line: 'underline' }[act]);
    const list = spansIn().filter((x) => x.textContent.trim());
    return list.length > 0 && list.every((x) => seen(x, x.parentElement)[act]);
  }

  function restyle(act, value) {
    const r = picked();
    if (r && !r.collapsed) {
      writing.el.focus({ preventScroll: true });
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      history.push();
      last = 0;
      document.execCommand('styleWithCSS', false, true);
      if (act === 'size') {
        // The browser knows only seven sizes. Its largest one marks the words, which then get the real one.
        const marked = () => [...writing.el.querySelectorAll('[style*="xxx-large"]')];
        const sizes = new Map(spansIn().map((x) => [x, parseFloat(x.style.fontSize)]));
        const first = writing.looks.map((x) => x.look.size);
        document.execCommand('fontSize', false, 7);
        for (const x of marked()) { const holder = x.dataset.r !== undefined ? x : x.closest('[data-r]'); x.style.fontSize = (sizes.get(holder) || first[Number(holder ? holder.dataset.r : 0)] || 24) * value + 'px'; }
      } else document.execCommand({ bold: 'bold', ital: 'italic', line: 'underline', color: 'foreColor' }[act], false, value);
      put(writing);
      commit(false);
      picked();
      return;
    }
    const boxes = writing ? [writing.el] : textsOf(pick);
    if (!boxes.length) return;
    const want = ['bold', 'ital', 'line'].includes(act) ? !isNow(act) : value;
    history.push();
    last = 0;
    for (const el of boxes) {
      for (const x of el.querySelectorAll('[data-r]')) {
        for (const y of [x, ...x.querySelectorAll('*')]) {
          if (act === 'size') { if (y.style.fontSize) y.style.fontSize = Math.max(6, parseFloat(y.style.fontSize) * value) + 'px'; continue; }
          if (y !== x && !y.style.cssText) continue;
          if (act === 'bold') y.style.fontWeight = want ? '700' : '400';
          if (act === 'ital') y.style.fontStyle = want ? 'italic' : 'normal';
          if (act === 'line') y.style.textDecoration = want ? 'underline' : 'none';
          if (act === 'color') y.style.color = want;
        }
      }
      put(live.texts[Number(el.dataset.b)]);
    }
    commit(!writing);
  }

  function paper(hex) {
    const xml = chosen();
    const pr = xmlKid(xml, 'spPr');
    if (!pr) return;
    history.push();
    if (xml.localName === 'cxnSp') {
      let ln = xmlKid(pr, 'ln');
      if (!ln) { ln = make('ln'); pr.append(ln); }
      putFill(ln, hex);
      ln.prepend(xmlKid(ln, 'solidFill'));
    } else if (hex) putFill(pr, hex); else { putFill(pr, '000000'); xmlKid(pr, 'solidFill').replaceWith(make('noFill')); }
    commit();
  }

  /* ADDING AND TAKING AWAY */

  const nextId = () => Math.max(1, ...all(live.doc, 'cNvPr').map((x) => num(x, 'id'))) + 1;
  const tree = () => xmlKid(live.doc.documentElement, 'cSld', 'spTree');

  function addXml(words) {
    const d = new DOMParser().parseFromString(`<x xmlns:a="${own.a}" xmlns:p="${own.p}" xmlns:r="${own.r}">${words}</x>`, 'application/xml');
    const el = live.doc.importNode(d.documentElement.firstElementChild, true);
    tree().insertBefore(el, kids(tree(), 'extLst')[0] || null);
    return el;
  }

  const emu = (x) => Math.round(x * PX);
  const spot = (w, h) => `<a:off x="${emu((own.w - w) / 2)}" y="${emu((own.h - h) / 2)}"/><a:ext cx="${emu(w)}" cy="${emu(h)}"/>`;

  async function addWords() {
    stopWriting();
    const [w, h, id] = [own.w * 0.5, own.h * 0.11, nextId()];
    history.push();
    addXml(`<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm>${spot(w, h)}</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" anchor="ctr"/><a:lstStyle/><a:p><a:pPr algn="ctr"/><a:endParaRPr sz="2800"/></a:p></p:txBody></p:sp>`);
    await commit();
    choose(live.things.length - 1);
    write(textsOf(pick)[0]);
  }

  // A picture that PowerPoint knows. Others become one, and very large ones smaller.
  async function pictureOf(file) {
    const source = await openPhoto(file);
    if (!source) throw new Error('not opened');
    const [w, h] = [source.width, source.height];
    const k = Math.min(1, MOST_PIC / Math.max(w, h));
    let [blob, end] = [file, { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif' }[typeOf(file, file.name)]];
    if (!end || k < 1) {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * k);
      canvas.height = Math.round(h * k);
      canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height);
      end = seeThrough(canvas) ? 'png' : 'jpg';
      blob = await new Promise((resolve) => canvas.toBlob(resolve, end === 'png' ? 'image/png' : 'image/jpeg', 0.9));
    }
    if (source.close) source.close();
    const path = `ppt/media/dropnet${Date.now().toString(36)}${Object.keys(own.media).length}.${end}`;
    own.media[path] = new File([blob], path.split('/').pop(), { lastModified: Date.now() });
    return { path, w, h };
  }

  async function addPicture(file) {
    const slide = cur();
    const swap = chosen() && chosen().localName === 'pic' ? pick : -1;
    let pic;
    try { pic = await pictureOf(file); } catch (err) { toast(t('This photo cannot be opened here'), true); return; }
    if (cur() !== slide || !live) return;
    const rels = await relsNow(slide);
    const id = 'rIdDropNet' + pic.path.replace(/\W/g, '').slice(-14);
    history.push();
    slides = slides.map((x) => (x === slide ? { ...slide, rels: { ...rels, [id]: { type: own.r + '/image', kind: 'image', path: pic.path, target: '', out: false } } } : x));
    docs.set(cur(), live.doc);
    docs.delete(slide);
    live.slide = cur();
    if (swap >= 0) {
      const fill = xmlKid(live.things[swap][0], 'blipFill');
      const blip = xmlKid(fill, 'blip');
      blip.replaceChildren();
      blip.setAttributeNS(own.r, 'r:embed', id);
      if (xmlKid(fill, 'srcRect')) xmlKid(fill, 'srcRect').remove();
      // The new one fills the place of the old one. What is too much is cut off.
      const s = live.things[swap][1].style;
      const k = (pic.w / pic.h) / (parseFloat(s.width) / parseFloat(s.height));
      const cut = make('srcRect');
      const off = String(Math.round(50000 * (1 - (k > 1 ? 1 / k : k))));
      for (const x of k > 1 ? ['l', 'r'] : ['t', 'b']) cut.setAttribute(x, off);
      blip.after(cut);
      await commit();
      return;
    }
    const k = Math.min(own.w * 0.5 / pic.w, own.h * 0.6 / pic.h);
    const n = nextId();
    addXml(`<p:pic><p:nvPicPr><p:cNvPr id="${n}" name="Picture ${n}"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr><p:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></p:blipFill><p:spPr><a:xfrm>${spot(pic.w * k, pic.h * k)}</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>`);
    await commit();
    choose(live.things.length - 1);
  }

  function removePick() {
    if (!chosen()) return;
    stopWriting(true);
    history.push();
    chosen().remove();
    pick = -1;
    commit();
  }

  function put2(next, to) { // another list of slides
    stopWriting(true);
    history.push();
    slides = next;
    at = to;
    pick = -1;
    paintAll();
  }

  async function addSlide() {
    const rels = await relsNow(cur());
    const now = (Object.values(rels).find((x) => x.kind === 'slideLayout') || {}).path;
    const above = await part(now);
    // The one with a title and words, if there is one
    let path = now;
    for (const x of Object.values(above && above.up ? await relsIn(above.up) : {})) {
      if (x.kind !== 'slideLayout') continue;
      const doc = await zip.xml(x.path);
      if (doc && doc.documentElement.getAttribute('type') === 'obj') { path = x.path; break; }
    }
    const layout = (await part(path)).doc;
    const holders = all(layout, 'sp').filter((x) => { const ph = phOf(x); return ph && !['dt', 'ftr', 'sldNum', 'pic', 'tbl', 'chart', 'dgm', 'media', 'clipArt'].includes(ph.getAttribute('type')); });
    const words = holders.map((x, i) => { const ph = phOf(x); return `<p:sp><p:nvSpPr><p:cNvPr id="${i + 2}" name="${ph.getAttribute('type') === 'title' ? 'Title' : 'Text'} ${i + 2}"/><p:cNvSpPr><a:spLocks noGrp="1"/></p:cNvSpPr><p:nvPr><p:ph${['type', 'sz', 'idx'].map((k) => (ph.hasAttribute(k) ? ` ${k}="${ph.getAttribute(k)}"` : '')).join('')}/></p:nvPr></p:nvSpPr><p:spPr/><p:txBody><a:bodyPr/><a:lstStyle/><a:p/></p:txBody></p:sp>`; }).join('');
    const xml = `<p:sld xmlns:a="${own.a}" xmlns:r="${own.r}" xmlns:p="${own.p}"><p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${words}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>`;
    const one = { path: '', from: '', xml, rels: { rId1: { type: own.r + '/slideLayout', kind: 'slideLayout', path, target: '', out: false } } };
    put2([...slides.slice(0, at + 1), one, ...slides.slice(at + 1)], at + 1);
  }

  async function copySlide() {
    const was = cur();
    const rels = Object.fromEntries(Object.entries(await relsNow(was)).filter(([, x]) => !/^(notesSlide|comments)$/.test(x.kind)));
    const one = { path: '', from: was.path || was.from, xml: was.xml || new XMLSerializer().serializeToString(await docOf(was)), rels };
    put2([...slides.slice(0, at + 1), one, ...slides.slice(at + 1)], at + 1);
  }

  function goTo(n) {
    if (n === at || n < 0 || n >= slides.length) return;
    stopWriting(true);
    strip();
    at = n;
    pick = -1;
    panel = '';
    paintAll();
  }

  /* SHOWING THEM TO OTHERS */

  function play() {
    stopWriting();
    choose(-1);
    $('tool').insertAdjacentHTML('beforeend', `<div class="sd-play" id="sd-play" tabindex="0" role="group" aria-label="${escapeHtml(t('Play'))}"><div></div><b aria-live="polite"></b><button type="button" data-act="play-end" aria-label="${escapeHtml(t('Close'))}">${tlIcon('close')}</button></div>`);
    const box = $('sd-play');
    let from = null;
    box.addEventListener('pointerdown', (e) => { from = e; });
    box.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      const way = from && Math.abs(e.clientX - from.clientX) > 40 ? Math.sign(from.clientX - e.clientX) : e.clientX < box.clientWidth * 0.3 ? -1 : 1;
      turn(isRtl() ? -way : way);
    });
    box.focus();
    if (box.requestFullscreen) box.requestFullscreen().then(() => { const s = window.screen.orientation; if (own && own.w > own.h && s && s.lock) s.lock('landscape').catch(() => {}); }).catch(() => {});
    own.full = () => { if (!document.fullscreenElement) endPlay(); else showPlay(); };
    document.addEventListener('fullscreenchange', own.full);
    showPlay();
  }

  function turn(way) { if (at + way >= slides.length) { endPlay(); return; } if (at + way < 0) return; at += way; showPlay(); }

  async function showPlay() {
    const box = $('sd-play');
    const n = at;
    if (!box) return;
    const made = await drawOne(slides[n], n + 1, null).catch(() => null);
    if (!made || n !== at || !$('sd-play')) return;
    const k = Math.min(box.clientWidth / own.w, box.clientHeight / own.h);
    made.el.style.transform = `translate(-50%, -50%) scale(${k})`;
    box.firstChild.replaceChildren(made.el);
    box.children[1].textContent = `${n + 1} / ${slides.length}`;
    if (motionOn()) made.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  }

  function endPlay() {
    if (!$('sd-play')) return;
    document.removeEventListener('fullscreenchange', own.full);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    $('sd-play').remove();
    paintAll();
    syncTool();
  }

  /* SAVING */

  const typeDoc = (doc) => ({
    say(path, type) { const el = doc.createElementNS(doc.documentElement.namespaceURI, 'Override'); el.setAttribute('PartName', '/' + path); el.setAttribute('ContentType', type); doc.documentElement.append(el); },
    of: (path) => { const x = kids(doc.documentElement, 'Override').find((y) => y.getAttribute('PartName').toLowerCase() === '/' + path.toLowerCase()); return x ? x.getAttribute('ContentType') : ''; },
    drop(path) { for (const x of kids(doc.documentElement, 'Override')) if (x.getAttribute('PartName').toLowerCase() === '/' + path.toLowerCase()) x.remove(); },
    ending(end, type) { if (!kids(doc.documentElement, 'Default').some((x) => x.getAttribute('Extension').toLowerCase() === end)) { const el = doc.createElementNS(doc.documentElement.namespaceURI, 'Default'); el.setAttribute('Extension', end); el.setAttribute('ContentType', type); doc.documentElement.prepend(el); } },
  });

  const relsFile = (rels) => {
    const doc = new DOMParser().parseFromString(`<Relationships xmlns="${REL}"/>`, 'application/xml');
    for (const [id, x] of Object.entries(rels)) {
      const el = doc.createElementNS(REL, 'Relationship');
      el.setAttribute('Id', id);
      el.setAttribute('Type', x.type);
      el.setAttribute('Target', x.out ? x.target : '/' + x.path);
      if (x.out) el.setAttribute('TargetMode', 'External');
      doc.documentElement.append(el);
    }
    return xmlFile(doc, 'x.rels');
  };

  async function save() {
    const files = {};                       // what is new or changed
    const gone = new Set();
    const typesXml = await zip.xml('[Content_Types].xml');
    const types = typeDoc(typesXml);
    const main = (await zip.xml(own.path));
    const mainRels = { ...await relsIn(own.path) };
    const free = (path) => { const [, a, b] = /^(.*?)\d*(\.[^./]+)$/.exec(path); let n = 1; while (zip.has(a + n + b) || files[a + n + b]) n++; return a + n + b; };

    // A chart belongs to one slide, so a copy of a slide gets its own.
    const twin = async (path) => {
      const to = free(path);
      files[to] = await zip.read(zip.find(path));
      const type = types.of(path);
      if (type) types.say(to, type);
      const rels = { ...await relsIn(path) };
      if (Object.keys(rels).length) {
        for (const [id, x] of Object.entries(rels)) if (!x.out && !SHARED.includes(x.kind) && zip.has(x.path)) rels[id] = { ...x, path: await twin(x.path) };
        files[relsPath(to)] = relsFile(rels);
      }
      return to;
    };

    const kept = new Set(slides.map((x) => x.path).filter(Boolean));
    const removed = own.first.filter((x) => !kept.has(x.path));
    for (const x of removed) {
      for (const y of Object.values(await relsIn(x.path))) if (y.kind === 'notesSlide') { gone.add(y.path).add(relsPath(y.path)); types.drop(y.path); }
      gone.add(x.path).add(relsPath(x.path));
      types.drop(x.path);
      delete mainRels[x.rid];
    }
    const used = new Set();
    const list = xmlKid(main.documentElement, 'sldIdLst');
    const old = new Map(kids(list, 'sldId').map((x) => [link(x, 'id'), x]));
    let top = Math.max(255, ...[...old.values()].map((x) => num(x, 'id')));
    const order = [];                       // [id, the slide before when it is new]
    for (const slide of slides) {
      let { path } = slide;
      const first = path && own.first.find((x) => x.path === path);
      let el = first && old.get(first.rid);
      let rels = slide.rels;
      if (!path) {
        path = free('ppt/slides/slide1.xml');
        types.say(path, TYPE + 'slide+xml');
        rels = { ...rels };
        if (slide.from) for (const [id, x] of Object.entries(rels)) if (!x.out && !SHARED.includes(x.kind) && zip.has(x.path)) rels[id] = { ...x, path: await twin(x.path) };
        const rid = 'rIdDropNet' + (top + 1);
        mainRels[rid] = { type: own.r + '/slide', kind: 'slide', path, target: '', out: false };
        el = main.createElementNS(own.p, 'p:sldId');
        el.setAttribute('id', String(++top));
        el.setAttributeNS(own.r, 'r:id', rid);
      }
      order.push([el.getAttribute('id'), !first]);
      if (slide.xml) files[path] = new File([slide.xml.startsWith('<?xml') ? slide.xml : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${slide.xml}`], 'slide.xml', { lastModified: Date.now() });
      // A link to a slide that is gone goes to the first one.
      const now = rels || await relsIn(path);
      const lost = Object.entries(now).filter(([, x]) => x.kind === 'slide' && removed.some((y) => y.path === x.path));
      if (rels || lost.length) {
        const fixed = { ...now };
        for (const [id, x] of lost) fixed[id] = { ...x, path: slides[0].path || path };
        files[relsPath(path)] = relsFile(fixed);
        for (const x of Object.values(fixed)) if (own.media[x.path]) used.add(x.path);
      }
      list.append(el);
    }
    for (const x of removed) if (old.get(x.rid)) old.get(x.rid).remove();
    for (const path of used) { files[path] = own.media[path]; const end = path.split('.').pop(); types.ending(end, { jpg: 'image/jpeg', png: 'image/png', gif: 'image/gif' }[end]); }

    // Sections name their slides, in the same order.
    const sections = all(main, 'section');
    if (sections.length) {
      const home = {};
      sections.forEach((x, i) => all(x, 'sldId').forEach((y) => { home[y.getAttribute('id')] = i; }));
      const ns = sections[0].namespaceURI;
      const lists = sections.map((x) => xmlKid(x, 'sldIdLst') || x.appendChild(main.createElementNS(ns, 'p14:sldIdLst')));
      for (const x of lists) x.replaceChildren();
      let here = 0;
      for (const [id] of order) { here = Math.max(here, home[id] ?? here); const el = main.createElementNS(ns, 'p14:sldId'); el.setAttribute('id', id); lists[here].append(el); }
    }
    for (const x of all(main, 'custShow').flatMap((y) => all(y, 'sld'))) if (!mainRels[link(x, 'id')]) x.remove();
    files[own.path] = xmlFile(main, 'presentation.xml');
    files[relsPath(own.path)] = relsFile(mainRels);
    files['[Content_Types].xml'] = xmlFile(typesXml, 'types.xml');

    const items = zip.entries.filter((x) => !gone.has(x.path)).map((entry) => { const file = files[entry.path]; delete files[entry.path]; return file ? { path: entry.path, file } : { path: entry.path, entry }; });
    for (const [path, file] of Object.entries(files)) items.push({ path, file });
    const type = /\.pptm$/i.test(tool.name) ? 'application/vnd.ms-powerpoint.presentation.macroEnabled.12' : /\.ppsx$/i.test(tool.name) ? TYPE + 'slideshow' : TYPE + 'presentation';
    return new File([await packZip(zip, items, type)], 'file' + endingOf(tool.name), { type, lastModified: Date.now() });
  }

  /* THE TOOL */

  const LOOKS = [['bold', 'Bold'], ['ital', 'Italic'], ['under', 'Underline'], ['less', 'Smaller words', 'minus'], ['more', 'Larger words', 'add'], ['color', 'Color']];

  function swatches() {
    const c = (live && live.theme.colors) || {};
    const list = [...new Set([c.dk1, c.lt1, c.dk2, c.lt2, c.accent1, c.accent2, c.accent3, c.accent4, c.accent5, c.accent6, 'd92d20', 'f79009', 'fdb022', '12b76a', '2e90fa', '7a5af8'].filter(Boolean).map((x) => x.toLowerCase()))];
    return `${panel === 'fill' && chosen() && chosen().localName === 'sp' ? `<button type="button" data-ink="" class="is-none" aria-label="${escapeHtml(t('No color'))}">${tlIcon('none')}</button>` : ''}${list.map((x) => `<button type="button" data-ink="${x}" aria-label="#${x}" style="background: #${x}"></button>`).join('')}`;
  }

  return {
    history,
    settings: [{ key: 'snap', name: 'Snap to the middle', was: true }, { key: 'spell', name: 'Check the spelling', was: false }],
    tour: [
      ['#sd-stage', 'Tap something to choose it. Drag it to move it. Tap words once more to change them.'],
      ['#tl-strip', 'All slides are here. Tap one to open it.'],
      ['[data-act="words"]', 'Put words or a picture on this slide.', () => choose(-1)],
      ['[data-act="play"]', 'Shows the slides on the whole screen. Tap to go on.'],
    ],
    colors: () => playerColors({ h: 42, c: 0.14, h2: 250 }, 'light'),
    changed() { if (writing) writing.el.spellcheck = toolSetting('slides', 'spell'); },

    async open(blob) {
      zip = await openZip(blob);
      const main = Object.values(await relsOf(zip, '')).find((x) => x.type === 'officeDocument');
      const path = main ? main.path : 'ppt/presentation.xml';
      const doc = await zip.xml(path);
      if (!doc || doc.documentElement.localName !== 'presentation') throw cannotOpen('This file cannot be opened here');
      const root = doc.documentElement;
      const size = xmlKid(root, 'sldSz');
      own = { path, p: root.namespaceURI, rels: {}, parts: {}, themes: {}, urls: {}, media: {}, tables: {}, words: xmlKid(root, 'defaultTextStyle'), w: num(size, 'cx', 12192000) / PX, h: num(size, 'cy', 6858000) / PX, first: [] };
      own.strict = /purl\.oclc\.org/.test(own.p);
      own.r = own.strict ? 'http://purl.oclc.org/ooxml/officeDocument/relationships' : REL_NS;
      own.a = own.strict ? 'http://purl.oclc.org/ooxml/drawingml/main' : 'http://schemas.openxmlformats.org/drawingml/2006/main';
      const rels = await relsIn(path);
      own.first = kids(xmlKid(root, 'sldIdLst'), 'sldId').map((x) => ({ rid: link(x, 'id'), path: (rels[link(x, 'id')] || {}).path })).filter((x) => x.path && zip.has(x.path));
      if (!own.first.length) throw cannotOpen('This file has no slides');
      const styles = Object.values(rels).find((x) => x.kind === 'tableStyles');
      for (const x of styles ? all(await zip.xml(styles.path), 'tblStyle') : []) own.tables[x.getAttribute('styleId')] = x;
      slides = own.first.map((x) => ({ path: x.path, xml: '', rels: null, from: '' }));
      docs = new WeakMap();
      drawnOnes = new WeakMap();
      at = 0;
      pick = -1;
      live = writing = range = drag = null;
      panel = '';
      history.clear();
      await docOf(slides[0]);
    },

    html: () => `<div class="tl-view is-slides" id="sd-view"><div class="sd-stage" id="sd-stage" dir="ltr"><div id="sd-lines"></div><div id="sd-pick" hidden><i></i></div></div></div>
      <div class="tl-side"><div class="tl-keys">${LOOKS.map((x) => tlBtn(...x)).join('')}</div>
      <div class="tl-strip sd-strip" id="tl-strip" dir="${isRtl() ? 'rtl' : 'ltr'}"></div>
      <div class="tl-strip is-colors sd-inks" id="sd-inks" hidden></div>
      <div id="sd-for-slide">${tlWords([['words', 'Words', 'head'], ['pic', 'Picture'], ['new', 'New slide', 'add'], ['play', 'Play']])}<div class="sd-gap"></div>${tlWords([['copy', 'Copy'], ['left', 'Earlier'], ['right', 'Later'], ['del', 'Delete']])}</div>
      <div id="sd-for-thing" hidden>${tlBar(LOOKS)}<div class="sd-gap"></div>${tlWords([['write', 'Write'], ['swap', 'Change picture', 'pic'], ['fill', 'Fill color'], ['gone', 'Delete', 'del']])}</div>
      <input type="file" id="sd-file" accept="image/*,.heic,.heif" hidden>${tlFoot('Save', '<span class="wd-count" id="sd-count"></span>')}</div>`,

    mount() {
      own.watch = new IntersectionObserver((list) => { for (const x of list) if (x.isIntersecting) mini(x.target); }, { root: $('tl-strip'), rootMargin: '0px 300px' });
      const stage = $('sd-stage');
      stage.addEventListener('pointerdown', down);
      stage.addEventListener('pointermove', move);
      for (const x of ['pointerup', 'pointercancel']) stage.addEventListener(x, up);
      view().addEventListener('pointerdown', (e) => { if (e.target === view()) choose(-1); });
      stage.addEventListener('beforeinput', beforeTyping);
      stage.addEventListener('input', (e) => { e.stopPropagation(); typed(); });
      stage.addEventListener('drop', (e) => e.preventDefault());
      stage.addEventListener('dragstart', (e) => e.preventDefault());
      stage.addEventListener('paste', (e) => {
        e.preventDefault();
        history.push();
        last = Date.now();
        e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n').split('\n').forEach((x, i) => { if (i) document.execCommand('insertParagraph'); if (x) document.execCommand('insertText', false, x); });
      });
      for (const x of ['keyup', 'pointerup']) stage.addEventListener(x, () => { if (writing) requestAnimationFrame(syncTool); });
      paintAll();
    },

    sync() {
      if (!live) return;
      picked();
      const xml = chosen();
      const has = textsOf(pick).length > 0;
      $('sd-for-slide').hidden = !!xml;
      $('sd-for-thing').hidden = !xml;
      $('tl-strip').hidden = !!panel;
      $('sd-inks').hidden = !panel;
      if (panel && $('sd-inks').dataset.for !== panel + pick) { $('sd-inks').innerHTML = swatches(); $('sd-inks').dataset.for = panel + pick; }
      if (!panel) $('sd-inks').dataset.for = '';
      const show = (act, is) => { const btn = $('sd-for-thing').querySelector(`[data-act="${act}"]`); btn.hidden = !is; };
      show('write', has);
      show('swap', !!xml && xml.localName === 'pic');
      show('fill', !!xml && ['sp', 'cxnSp'].includes(xml.localName));
      $('sd-for-thing').querySelector('.tl-bar').hidden = !has;
      const can = (act, is) => { $('sd-for-slide').querySelector(`[data-act="${act}"]`).disabled = !is; };
      can('left', at > 0);
      can('right', at < slides.length - 1);
      can('del', slides.length > 1);
      $('sd-count').textContent = `${at + 1} / ${slides.length}`;
    },

    isOn(act) {
      if (!live) return undefined;
      if (act === 'bold' || act === 'ital') return isNow(act);
      if (act === 'under') return isNow('line');
      if (act === 'color' || act === 'fill') return panel === act;
      if (act === 'write') return !!writing;
      return undefined;
    },

    click(act, btn) {
      if (btn.dataset.slide !== undefined) { goTo(Number(btn.dataset.slide)); return; }
      if (act === 'play-end') { endPlay(); return; }
      if (!live) return;
      if (btn.dataset.ink !== undefined) { ink = btn.dataset.ink; if (panel === 'fill') paper(ink.toUpperCase()); else restyle('color', '#' + ink); return; }
      if (act === 'bold' || act === 'ital') restyle(act);
      if (act === 'under') restyle('line');
      if (act === 'less' || act === 'more') restyle('size', act === 'more' ? 1.15 : 1 / 1.15);
      if (act === 'color' || act === 'fill') panel = panel === act ? '' : act;
      if (act === 'write') { if (writing) stopWriting(); else write(textsOf(pick)[0]); }
      if (act === 'words') addWords();
      if (act === 'pic' || act === 'swap') $('sd-file').click();
      if (act === 'gone') removePick();
      if (act === 'new') addSlide();
      if (act === 'copy') copySlide();
      if (act === 'play') play();
      if (act === 'del' && slides.length > 1) put2(slides.filter((_, i) => i !== at), Math.min(at, slides.length - 2));
      if (act === 'left' || act === 'right') { const to = at + (act === 'left' ? -1 : 1); if (!slides[to]) return; const next = slides.slice(); [next[at], next[to]] = [next[to], next[at]]; put2(next, to); }
    },

    change(el) { if (el.id === 'sd-file') { const [file] = el.files; el.value = ''; if (file) addPicture(file); } },
    escape() { if ($('sd-play')) { endPlay(); return true; } if (panel) { panel = ''; return true; } if (writing) { stopWriting(); return true; } if (pick >= 0) { choose(-1); return true; } return false; },
    key(e) {
      if ($('sd-play')) {
        if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { turn(1); return true; }
        if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { turn(-1); return true; }
        return false;
      }
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (chosen()) {
        if (e.key === 'Delete' || e.key === 'Backspace') { removePick(); return true; }
        if (e.key === 'Enter' && !e.target.closest('button') && textsOf(pick).length) { write(textsOf(pick)[0]); return true; }
        if (way && canMove(chosen())) { const p = placeNow(); const by = e.shiftKey ? 20 : 4; if (!e.repeat) history.push(); movePick({ x: p.x + way[0] * by, y: p.y + way[1] * by }); commit(); return true; }
        return false;
      }
      if (e.key === 'PageDown' || e.key === 'ArrowRight') { goTo(at + 1); return true; }
      if (e.key === 'PageUp' || e.key === 'ArrowLeft') { goTo(at - 1); return true; }
      return false;
    },
    resize() { if ($('sd-play')) showPlay(); fit(); },
    follow,
    ownUndo: true,
    save() { if (writing) { put(writing); commit(false); } return save(); },
    leave() {
      endPlay();
      clearTimeout(timer);
      run++;
      if (own) { if (own.watch) own.watch.disconnect(); for (const x of Object.values(own.urls)) if (x) URL.revokeObjectURL(x); }
      zip = own = live = writing = range = drag = null;
      slides = [];
      docs = new WeakMap();
      drawnOnes = new WeakMap();
      history.list = [];
      history.clear();
    },
    state: () => ({ at, many: slides.length, pick, writing: !!writing, kind: chosen() && chosen().localName, things: live ? live.things.map(([x]) => [x.localName, bodyOf(x) ? kids(bodyOf(x), 'p').map((p) => all(p, 't').map((y) => y.textContent).join('')).join('\n') : '']) : [], place: live && pick >= 0 ? placeNow() : null, steps: history.list.length }),
  };
})();
