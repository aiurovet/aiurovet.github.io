/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changing Word files (.docx). The opened file stays in memory, and saving only rewrites the paragraphs that were
// changed. So whatever is not shown here (margins, headers, comments, fonts, …) is still there afterwards.

'use strict';

fileTools.word = (() => {
  const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const MOST = 8000;                        // paragraphs
  const MARKER = '#ffe27a';
  const HEADS = ['h1', 'h2', 'h3'];
  // The order that Word wants inside of the look of some words
  const ORDER = 'rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang'.split(' ');
  let zip = null;
  let doc = null;
  let own = null;                           // the parts of the file that the page points at with numbers
  let html = '';
  let hold = null;                          // the marker is on, but nothing was written with it yet
  let last = 0;
  let range = null;                         // what was selected before a button was tapped

  const page = () => $('wd-page');
  const history = new ToolHistory(() => ({ html: page().innerHTML, at: spot() }), (x) => { clearTimeout(marking); page().innerHTML = x.html; last = 0; putSpot(x.at); });
  let marking = 0;

  function step() {
    history.push();
    // A long document takes much memory for every step.
    const most = html.length > 600000 ? 12 : 60;
    if (history.list.length > most) history.list.splice(0, history.list.length - most);
  }

  /* Reading */

  const val = (el) => (el ? el.getAttributeNS(W, 'val') || '' : '');
  const isOn = (el) => (el ? !['0', 'false', 'off', 'none'].includes(val(el)) : undefined);
  const inW = (el, name) => [...el.getElementsByTagNameNS(W, name)];
  const above = (el, name) => { for (let x = el.parentElement; x; x = x.parentElement) if (x.localName === name && x.namespaceURI === W) return x; return null; };

  // What a style and those it is based on say
  function styleSays(id, name) {
    for (let n = 0; id && n < 12; n++) {
      const style = own.styles[id];
      if (!style) return undefined;
      const is = isOn(xmlKid(style, 'rPr', name));
      if (is !== undefined) return is;
      id = val(xmlKid(style, 'basedOn'));
    }
    return undefined;
  }

  function headOf(id) {
    for (let n = 0; id && n < 12; n++) {
      const style = own.styles[id];
      if (!style) return '';
      const m = /^(?:heading (\d)|(title))$/i.exec(val(xmlKid(style, 'name')));
      if (m) return HEADS[Math.min(3, Number(m[1] || 1)) - 1];
      id = val(xmlKid(style, 'basedOn'));
    }
    return '';
  }

  function listOf(p) {
    const pr = xmlKid(p, 'pPr');
    let num = xmlKid(pr, 'numPr');
    for (let id = val(xmlKid(pr, 'pStyle')), n = 0; !num && own.styles[id] && n < 12; n++) { num = xmlKid(own.styles[id], 'pPr', 'numPr'); id = val(xmlKid(own.styles[id], 'basedOn')); }
    const id = val(xmlKid(num, 'numId'));
    return id && id !== '0' && own.lists[id] ? { id, level: Number(val(xmlKid(num, 'ilvl'))) || 0 } : null;
  }

  // The words of a paragraph with their look. Everything that is not words becomes one piece that cannot be typed into.
  function inline(p, to, style) {
    const head = /^h/.test(p.kind || '');
    const paint = (span, look) => {
      const s = span.style;
      if (look.b !== head) s.fontWeight = look.b ? '700' : '400';
      if (look.i) s.fontStyle = 'italic';
      const lines = [look.u && 'underline', look.s && 'line-through'].filter(Boolean).join(' ');
      if (lines) s.textDecoration = lines;
      if (look.h) s.backgroundColor = MARKER;
      if (look.color) s.color = look.color;
      if (look.size) s.fontSize = look.size + 'em';
      if (look.up) s.verticalAlign = look.up;
    };
    const run = (r, into) => {
      const pr = xmlKid(r, 'rPr');
      const kid = (name) => xmlKid(pr, name);
      const rs = val(kid('rStyle'));
      const by = (name) => styleSays(rs, name) ?? styleSays(style, name);
      const def = { b: by('b') ?? head, i: !!by('i'), u: !!by('u'), h: false };
      const color = val(kid('color'));
      const bright = /^[0-9a-f]{6}$/i.test(color) ? [0, 2, 4].reduce((n, i) => n + parseInt(color.substr(i, 2), 16) * [0.3, 0.59, 0.11][i / 2], 0) : 999;
      const size = Number(val(kid('sz')));
      const look = {
        b: isOn(kid('b')) ?? def.b, i: isOn(kid('i')) ?? def.i, u: isOn(kid('u')) ?? def.u, h: isOn(kid('highlight')) ?? false, s: isOn(kid('strike')),
        color: bright < 170 && bright > 25 ? '#' + color : '', size: size && !head ? Math.min(2.2, Math.max(0.8, size / own.size)) : 0, up: { superscript: 'super', subscript: 'sub' }[val(kid('vertAlign'))],
      };
      let span = null;
      const words = (s) => {
        if (!span) { span = document.createElement('span'); span.dataset.r = own.looks.push({ pr, def, styled: by('b') !== undefined }) - 1; paint(span, look); into.append(span); }
        span.append(s);
      };
      for (const c of r.children) {
        const name = c.localName;
        if (name === 't') words(c.textContent);
        else if (name === 'tab') words('\t');
        else if (name === 'noBreakHyphen') words('\u2011');
        else if (name === 'softHyphen') words('\u00ad');
        else if ((name === 'br' && !['page', 'column'].includes(c.getAttributeNS(W, 'type'))) || name === 'cr') words(document.createElement('br'));
        else if (name !== 'rPr' && name !== 'lastRenderedPageBreak') { into.append(piece(r, c)); span = null; }
      }
    };
    const walk = (el, into) => {
      for (const c of el.children) {
        const name = c.localName;
        if (name === 'r') run(c, into);
        else if (['hyperlink', 'ins', 'moveTo', 'smartTag', 'fldSimple', 'sdt'].includes(name)) {
          const box = document.createElement('span');
          box.dataset.w = own.wraps.push(c) - 1;
          if (name === 'hyperlink') box.className = 'is-link';
          walk(name === 'sdt' ? xmlKid(c, 'sdtContent') || c : c, box);
          into.append(box);
        } else if (/^oMath/.test(name)) into.append(piece(null, c));
      }
    };
    walk(p, to);
    if (!to.textContent && !to.querySelector('br, [data-a]')) to.append(document.createElement('br'));
  }

  function piece(r, el) {
    const span = document.createElement('span');
    span.dataset.a = own.pieces.push([r, el]) - 1;
    span.contentEditable = 'false';
    const name = el.localName;
    if (['fldChar', 'instrText', 'commentReference', 'annotationRef', 'footnoteRef', 'endnoteRef', 'ptab', 'delText'].includes(name)) { span.className = 'is-hidden'; return span; }
    const blip = [...el.getElementsByTagNameNS('*', 'blip')][0] || [...el.getElementsByTagNameNS('*', 'imagedata')][0];
    const src = blip && own.pics[blip.getAttributeNS(REL_NS, 'embed') || blip.getAttributeNS(REL_NS, 'id')];
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = t('Picture');
      const size = [...el.getElementsByTagNameNS('*', 'extent')][0];
      if (size) img.style.width = Math.max(16, Math.round(size.getAttribute('cx') / 9525)) + 'px';
      span.append(img);
      return span;
    }
    span.className = 'is-piece';
    span.textContent = /Reference$/.test(name) ? '*' : name === 'br' ? t('New page') : /^oMath/.test(name) ? el.textContent || '\u2211' : name === 'sym' ? '\u25a1' : t('Picture');
    return span;
  }

  function blocks(el, to) {
    for (const c of el.children) {
      const name = c.localName;
      if (name === 'p') {
        const p = document.createElement('p');
        const style = val(xmlKid(c, 'pPr', 'pStyle'));
        const list = listOf(c);
        const kind = headOf(style) || (list ? 'li' : 'p');
        own.kinds[own.paras.length] = kind;
        p.dataset.p = own.paras.push(c) - 1;
        p.dataset.k = kind;
        if (list && kind === 'li') { p.dataset.n = list.id; p.dataset.l = Math.min(5, list.level); }
        const side = { center: 'center', right: 'end', end: 'end', both: 'justify' }[val(xmlKid(c, 'pPr', 'jc'))];
        if (side) p.style.textAlign = side;
        c.kind = kind;
        inline(c, p, style);
        own.html.push(p.innerHTML);
        to.append(p);
        if (own.paras.length > MOST) throw cannotOpen('This file is too large to change here');
      } else if (name === 'tbl') {
        const table = document.createElement('table');
        table.dataset.t = own.tables.push(c) - 1;
        const rows = [];
        const look = (x) => { for (const y of x.children) { if (y.localName === 'tr') rows.push(y); else if (['sdt', 'sdtContent', 'customXml'].includes(y.localName)) look(y); } };
        look(c);
        for (const r of rows) {
          const tr = table.insertRow();
          const cells = (x) => {
            for (const y of x.children) {
              if (['sdt', 'sdtContent', 'customXml'].includes(y.localName)) cells(y);
              if (y.localName !== 'tc') continue;
              const td = tr.insertCell();
              const wide = Number(val(xmlKid(y, 'tcPr', 'gridSpan')));
              if (wide > 1) td.colSpan = Math.min(wide, 60);
              td.dataset.c = own.cells.push(y) - 1;
              blocks(y, td);
            }
          };
          cells(r);
        }
        to.append(table);
      } else if (['sdt', 'sdtContent', 'customXml', 'ins', 'moveTo'].includes(name)) blocks(c, to);
    }
  }

  // The numbers and dots in front of lists
  function marks() {
    const counts = {};
    const say = (n, how) => {
      if (/Letter$/.test(how)) { const x = String.fromCharCode(97 + (n - 1) % 26).repeat(Math.ceil(n / 26)); return how[0] === 'u' ? x.toUpperCase() : x; }
      if (/Roman$/.test(how)) { let s = ''; let left = n; for (const [v, x] of [[1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'], [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'], [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i']]) while (left >= v) { s += x; left -= v; } return how[0] === 'u' ? s.toUpperCase() : s; }
      return String(n);
    };
    for (const p of page().querySelectorAll('p[data-k="li"]')) {
      const levels = own.lists[p.dataset.n] || [];
      const l = Number(p.dataset.l) || 0;
      const one = levels[l] || { how: 'bullet' };
      let mark = ['\u2022', '\u25e6', '\u25aa'][l % 3];
      if (one.how !== 'bullet') {
        const n = counts[p.dataset.n] = counts[p.dataset.n] || [];
        n.length = Math.min(n.length, l + 1);
        for (let i = 0; i <= l; i++) if (n[i] === undefined) n[i] = ((levels[i] || {}).start ?? 1) - (i === l ? 1 : 0);
        n[l]++;
        mark = one.how === 'none' ? '' : (one.text || `%${l + 1}.`).replace(/%(\d)/g, (_, i) => say(n[i - 1] || 1, (levels[i - 1] || one).how));
      }
      if (p.dataset.mark !== mark) p.dataset.mark = mark;
    }
  }

  /* Where the cursor is */

  const inPage = (node) => !!page() && page().contains(node);
  function picked() {
    const s = getSelection();
    if (s.rangeCount && inPage(s.anchorNode)) range = s.getRangeAt(0).cloneRange();
    return range && inPage(range.startContainer) ? range : null;
  }

  function spot() {
    const r = page() && picked();
    if (!r) return null;
    const to = document.createRange();
    to.selectNodeContents(page());
    const count = (node, at) => { to.setEnd(node, at); return to.toString().length; };
    const all = [...page().querySelectorAll('p')];
    return { from: count(r.startContainer, r.startOffset), to: count(r.endContainer, r.endOffset), p: all.indexOf(blockAt(r.startContainer)) };
  }

  function putSpot(at) {
    if (!at || !page()) return;
    const find = (left) => {
      const walk = document.createTreeWalker(page(), NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) { if (left <= node.length) return [node, left]; left -= node.length; }
      return [page(), page().childNodes.length];
    };
    const r = document.createRange();
    const p = page().querySelectorAll('p')[at.p];
    if (p && !p.textContent) r.setStart(p, 0); else { r.setStart(...find(at.from)); r.setEnd(...find(at.to)); }
    choose(r);
  }

  function choose(r) {
    page().focus({ preventScroll: true });
    getSelection().removeAllRanges();
    getSelection().addRange(r);
    range = r.cloneRange();
  }

  const blockAt = (node) => { for (let x = node; x && x !== page(); x = x.parentNode) if (x.nodeType === 1 && /^(P|DIV)$/.test(x.tagName)) return x; return null; };
  const pickedBlocks = () => { const r = picked(); return r ? [...page().querySelectorAll('p')].filter((p) => r.intersectsNode(p) && (r.collapsed ? p.contains(r.startContainer) : true)) : []; };

  /* The look of the words */

  // Underline and marker do not show in the computed style of what is inside.
  function lookAt(node) {
    const el = node.nodeType === 1 ? node : node.parentElement;
    const css = getComputedStyle(el);
    let [u, h] = [false, null];
    for (let x = el; x && x !== page() && x.tagName !== 'P'; x = x.parentElement) {
      if (/underline/.test(x.style.textDecorationLine || x.style.textDecoration) || x.tagName === 'U') u = true;
      if (h === null && x.style.backgroundColor) h = x.style.backgroundColor !== 'transparent' && !/, 0\)$/.test(x.style.backgroundColor);
    }
    return { b: Number(css.fontWeight) >= 600, i: css.fontStyle === 'italic', u, h: !!h };
  }

  function change(command, value) {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(command, false, value);
  }

  function setKind(p, kind) {
    p.dataset.k = kind;
    for (const x of ['n', 'l', 'mark']) if (kind !== 'li') delete p.dataset[x];
    if (kind === 'li' && !p.dataset.n) Object.assign(p.dataset, { n: 'new', l: 0 });
  }

  // The page holds only paragraphs and tables. Browsers do not always keep to that.
  function tidy() {
    for (const box of [page(), ...page().querySelectorAll('td')]) {
      let loose = null;
      for (const c of [...box.childNodes]) {
        if (c.nodeType === 1 && c.tagName === 'DIV') {
          const p = document.createElement('p');
          p.dataset.k = 'p';
          p.append(...c.childNodes);
          c.replaceWith(p);
          loose = null;
        } else if (c.nodeType === 1 && /^(P|TABLE)$/.test(c.tagName)) { loose = null; if (c.tagName === 'P' && !c.dataset.k) c.dataset.k = 'p'; } else {
          if (!loose) { loose = document.createElement('p'); loose.dataset.k = 'p'; c.before(loose); }
          loose.append(c);
        }
      }
      if (!box.children.length) { const p = document.createElement('p'); p.dataset.k = 'p'; p.append(document.createElement('br')); box.append(p); }
    }
  }

  function beforeTyping(e) {
    if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') { e.preventDefault(); if (e.inputType === 'historyUndo') undoTool(); return; }
    if (/^insertFromDrop|^deleteByDrag/.test(e.inputType)) { e.preventDefault(); return; }
    const now = Date.now();
    if (now - last > 900 || e.inputType === 'insertParagraph') step();
    last = now;
    const [p] = pickedBlocks();
    if (e.inputType === 'insertParagraph' && p && p.dataset.k === 'li' && !p.textContent) { e.preventDefault(); setKind(p, 'p'); syncTool(); }
  }

  function typed(e) {
    hold = null;
    const r = picked();
    if (r && [...page().childNodes].some((x) => x.nodeType !== 1 || !/^(P|TABLE)$/.test(x.tagName))) { const at = spot(); tidy(); putSpot(at); }
    if (e.inputType === 'insertParagraph') {
      const [p] = pickedBlocks();
      if (p && !p.textContent && HEADS.includes(p.dataset.k)) { setKind(p, 'p'); delete p.dataset.p; }
    }
    clearTimeout(marking);
    marking = setTimeout(() => { if (page()) marks(); }, /Paragraph|delete/.test(e.inputType || '') ? 0 : 400);
    requestAnimationFrame(follow);
  }

  function follow() {
    const r = page() && document.activeElement === page() && picked();
    if (!r) return;
    const at = r.getClientRects()[0] || (blockAt(r.startContainer) || page()).getBoundingClientRect();
    const box = $('wd-paper');
    const b = box.getBoundingClientRect();
    if (at.bottom > b.bottom - 20) box.scrollTop += at.bottom - b.bottom + 44; else if (at.top < b.top + 8) box.scrollTop -= b.top + 24 - at.top;
  }

  /* Saving */

  const make = (d, name, value) => { const el = d.createElementNS(W, 'w:' + name); if (value !== undefined) el.setAttributeNS(W, 'w:val', value); return el; };

  function putLook(pr, name, value) {
    const old = xmlKid(pr, name);
    if (old) old.remove();
    if (value === undefined) return;
    const el = make(pr.ownerDocument, name, value === '' ? undefined : value);
    const place = ORDER.indexOf(name);
    pr.insertBefore(el, [...pr.children].find((x) => ORDER.indexOf(x.localName) > place || !ORDER.includes(x.localName)) || null);
  }

  // The words of a block: [{ text } or { br } or { a }], with their look and what is around them
  function wordsOf(p) {
    const out = [];
    const walk = (el, wraps) => {
      for (const c of el.childNodes) {
        if (c.nodeType === 3) {
          if (!c.data) continue;
          const base = c.parentElement.closest('[data-r]');
          const now = { text: c.data, r: base ? Number(base.dataset.r) : -1, look: lookAt(c), wraps };
          const was = out[out.length - 1];
          if (was && was.text !== undefined && was.r === now.r && was.wraps.join() === wraps.join() && JSON.stringify(was.look) === JSON.stringify(now.look)) was.text += now.text; else out.push(now);
        } else if (c.nodeType === 1) {
          if (c.dataset.a !== undefined) out.push({ a: Number(c.dataset.a), wraps });
          else if (c.tagName === 'BR') out.push({ br: true, wraps, r: -1 });
          else walk(c, c.dataset.w === undefined ? wraps : [...wraps, Number(c.dataset.w)]);
        }
      }
    };
    walk(p, []);
    if (out.length && out[out.length - 1].br) out.pop(); // an empty line needs one to be seen
    return out;
  }

  function styleFor(kind) {
    const level = HEADS.indexOf(kind) + 1;
    const found = Object.entries(own.styles).find(([, x]) => x.getAttributeNS(W, 'type') === 'paragraph' && val(xmlKid(x, 'name')).toLowerCase() === 'heading ' + level);
    if (found) return found[0];
    if (!own.styleDoc) return '';
    const d = own.styleDoc;
    const style = make(d, 'style');
    const id = own.styles['Heading' + level] ? 'DropNetHeading' + level : 'Heading' + level;
    style.setAttributeNS(W, 'w:type', 'paragraph');
    style.setAttributeNS(W, 'w:styleId', id);
    const pPr = make(d, 'pPr');
    const space = make(d, 'spacing');
    space.setAttributeNS(W, 'w:before', '240');
    space.setAttributeNS(W, 'w:after', '80');
    pPr.append(make(d, 'keepNext'), space, make(d, 'outlineLvl', String(level - 1)));
    const rPr = make(d, 'rPr');
    const size = String([36, 30, 26][level - 1]);
    rPr.append(make(d, 'b'), make(d, 'bCs'), make(d, 'sz', size), make(d, 'szCs', size));
    style.append(make(d, 'name', 'heading ' + level), ...[own.normal && make(d, 'basedOn', own.normal), own.normal && make(d, 'next', own.normal)].filter(Boolean), make(d, 'qFormat'), pPr, rPr);
    d.documentElement.append(style);
    own.styles[id] = style;
    own.changed.add('styles');
    return id;
  }

  // A list with dots: one that is there, or a new one
  function dots() {
    const found = Object.entries(own.lists).find(([, x]) => x[0] && x[0].how === 'bullet');
    if (found) return found[0];
    if (!own.listDoc) {
      own.listDoc = new DOMParser().parseFromString(`<w:numbering xmlns:w="${W}"/>`, 'application/xml');
      own.listPath = own.path.replace(/[^/]+$/, 'numbering.xml');
      own.newList = true;
    }
    const d = own.listDoc;
    const next = (name, key) => String(Math.max(0, ...inW(d, name).map((x) => Number(x.getAttributeNS(W, key)) || 0)) + 1);
    const kind = make(d, 'abstractNum');
    const [kindId, id] = [next('abstractNum', 'abstractNumId'), next('num', 'numId')];
    kind.setAttributeNS(W, 'w:abstractNumId', kindId);
    const level = make(d, 'lvl');
    level.setAttributeNS(W, 'w:ilvl', '0');
    const pPr = make(d, 'pPr');
    const ind = make(d, 'ind');
    ind.setAttributeNS(W, 'w:left', '720');
    ind.setAttributeNS(W, 'w:hanging', '360');
    pPr.append(ind);
    level.append(make(d, 'start', '1'), make(d, 'numFmt', 'bullet'), make(d, 'lvlText', '\u2022'), make(d, 'lvlJc', 'left'), pPr);
    kind.append(make(d, 'multiLevelType', 'hybridMultilevel'), level);
    d.documentElement.insertBefore(kind, xmlKid(d.documentElement, 'num'));
    const num = make(d, 'num');
    num.setAttributeNS(W, 'w:numId', id);
    num.append(make(d, 'abstractNumId', kindId));
    d.documentElement.insertBefore(num, xmlKid(d.documentElement, 'numIdMacAtCleanup'));
    own.lists[id] = [{ how: 'bullet' }];
    own.changed.add('lists');
    return id;
  }

  function putKind(p, kind, was) {
    if (kind === was) return;
    let pr = xmlKid(p, 'pPr');
    if (!pr) { pr = make(p.ownerDocument, 'pPr'); p.prepend(pr); }
    for (const name of ['pStyle', 'numPr']) if (xmlKid(pr, name) && (name === 'numPr' || was !== 'p' || HEADS.includes(kind))) xmlKid(pr, name).remove();
    const d = p.ownerDocument;
    if (HEADS.includes(kind)) { const id = styleFor(kind); if (id) pr.prepend(make(d, 'pStyle', id)); }
    if (kind === 'li') {
      const num = make(d, 'numPr');
      num.append(make(d, 'ilvl', '0'), make(d, 'numId', dots()));
      const before = ['pStyle', 'keepNext', 'keepLines', 'pageBreakBefore', 'framePr', 'widowControl'];
      pr.insertBefore(num, [...pr.children].find((x) => !before.includes(x.localName)) || null);
    }
    if (!pr.children.length) pr.remove();
  }

  function putWords(p, words, kind) {
    const d = p.ownerDocument;
    const keep = (names) => [...p.getElementsByTagNameNS(W, '*')].filter((x) => names.includes(x.localName) && above(x, 'p') === p);
    const starts = keep(['bookmarkStart', 'commentRangeStart', 'permStart']);
    const ends = keep(['bookmarkEnd', 'commentRangeEnd', 'permEnd']);
    for (const c of [...p.childNodes]) if (c.localName !== 'pPr') c.remove();
    p.append(...starts);
    const near = words.find((x) => x.r >= 0);
    let open = [];                          // [number, element, where to put more]
    let base = near ? near.r : -1;
    for (const x of words) {
      let same = 0;
      while (same < open.length && open[same][0] === x.wraps[same]) same++;
      open = open.slice(0, same);
      for (const w of x.wraps.slice(same)) {
        const el = d.importNode(own.wraps[w], false);
        let into = el;
        if (el.localName === 'sdt') { const pr = xmlKid(own.wraps[w], 'sdtPr'); if (pr) el.append(d.importNode(pr, true)); into = make(d, 'sdtContent'); el.append(into); }
        (open.length ? open[open.length - 1][2] : p).append(el);
        open.push([w, el, into]);
      }
      const to = open.length ? open[open.length - 1][2] : p;
      if (x.a !== undefined) {
        const [r, el] = own.pieces[x.a];
        if (!r) { to.append(d.importNode(el, true)); continue; }
        const run = d.importNode(r, false);
        const pr = xmlKid(r, 'rPr');
        if (pr) run.append(d.importNode(pr, true));
        run.append(d.importNode(el, true));
        to.append(run);
        continue;
      }
      if (x.r >= 0) base = x.r;
      const from = own.looks[base];
      const run = make(d, 'r');
      const pr = from && from.pr ? d.importNode(from.pr, true) : make(d, 'rPr');
      const head = HEADS.includes(kind);
      const def = from ? { ...from.def } : { b: head, i: false, u: false };
      if (from && !from.styled) def.b = head; // the line can have become a heading
      if (x.look) {
        const set = (name, more, is, on) => {
          const old = xmlKid(pr, name);
          if ((old ? isOn(old) : def[name] || false) === is) return;
          for (const y of [name, more]) if (y) putLook(pr, y, is === !!def[name] ? undefined : is ? on : name === 'b' || name === 'i' ? '0' : 'none');
        };
        set('b', 'bCs', x.look.b, '');
        set('i', 'iCs', x.look.i, '');
        set('u', '', x.look.u, 'single');
        set('highlight', '', x.look.h, 'yellow');
      }
      if (pr.children.length) run.append(pr);
      if (x.br) run.append(make(d, 'br'));
      else {
        for (const part of x.text.split(/([\t\u2011\u00ad\n])/)) {
          if (part === '\t') run.append(make(d, 'tab'));
          else if (part === '\u2011') run.append(make(d, 'noBreakHyphen'));
          else if (part === '\u00ad') run.append(make(d, 'softHyphen'));
          else if (part === '\n') run.append(make(d, 'br'));
          else if (part) {
            const words_ = make(d, 't');
            words_.textContent = part.replace(/[\u0000-\u001f\ufffe\uffff]/g, '');
            words_.setAttributeNS(XML_NS, 'xml:space', 'preserve');
            run.append(words_);
          }
        }
      }
      to.append(run);
    }
    p.append(...ends);
  }

  // Fields, bookmarks and comments have a start and an end. One without the other breaks a file.
  function mend(d) {
    for (const [a, b] of [['bookmarkStart', 'bookmarkEnd'], ['commentRangeStart', 'commentRangeEnd'], ['permStart', 'permEnd']]) {
      const ids = (name) => new Set(inW(d, name).map((x) => x.getAttributeNS(W, 'id')));
      const [starts, ends] = [ids(a), ids(b)];
      for (const x of inW(d, a)) if (!ends.has(x.getAttributeNS(W, 'id'))) x.remove();
      for (const x of inW(d, b)) if (!starts.has(x.getAttributeNS(W, 'id'))) x.remove();
    }
    const open = [];
    for (const x of [...d.getElementsByTagNameNS(W, '*')].filter((y) => ['fldChar', 'instrText'].includes(y.localName))) {
      const type = x.localName === 'fldChar' ? x.getAttributeNS(W, 'fldCharType') : '';
      if (type === 'begin') open.push([x]);
      else if (!open.length) x.parentElement.remove();
      else { open[open.length - 1].push(x); if (type === 'end') open.pop(); }
    }
    for (const x of open.flat()) if (x.parentElement) x.parentElement.remove();
  }

  function written() {
    tidy();
    const d = doc.cloneNode(true);
    const same = (list) => { const name = list.length ? list[0].localName : ''; const from = new Map(name ? inW(doc, name).map((x, i) => [x, i]) : []); const to = name ? inW(d, name) : []; return list.map((x) => to[from.get(x)]); };
    const [paras, tables, cells] = [same(own.paras), same(own.tables), same(own.cells)];
    const seen = new Set();
    const tableSeen = new Set();
    const fill = (box, into) => {
      let before = null;
      for (const el of box.children) {
        if (el.tagName === 'TABLE') {
          const table = tables[Number(el.dataset.t)];
          if (!table || tableSeen.has(table)) continue;
          tableSeen.add(table);
          for (const td of el.querySelectorAll('td')) if (td.closest('table') === el && cells[Number(td.dataset.c)]) fill(td, cells[Number(td.dataset.c)]);
          before = table;
          continue;
        }
        const n = el.dataset.p === undefined ? -1 : Number(el.dataset.p);
        const kind = el.dataset.k || 'p';
        let p = paras[n];
        if (p && !seen.has(n)) {
          seen.add(n);
          if (el.innerHTML !== own.html[n] || kind !== own.kinds[n]) { putKind(p, kind, own.kinds[n]); putWords(p, wordsOf(el), kind); }
        } else {
          p = make(d, 'p');
          const like = own.paras[n] || (before && before.localName === 'p' ? before : null);
          const wasKind = own.paras[n] ? own.kinds[n] : 'p';
          const pr = like && xmlKid(like, 'pPr');
          if (pr && (own.paras[n] || kind === 'p')) {
            const copy = d.importNode(pr, true);
            for (const x of ['sectPr', 'pPrChange']) if (xmlKid(copy, x)) xmlKid(copy, x).remove();
            if (!own.paras[n]) for (const x of ['pStyle', 'numPr']) if (xmlKid(copy, x)) xmlKid(copy, x).remove();
            if (copy.children.length) p.append(copy);
          }
          putKind(p, kind, wasKind);
          putWords(p, wordsOf(el), kind);
          if (before) before.after(p); else into.insertBefore(p, [...into.children].find((x) => !/Pr$/.test(x.localName)) || null);
        }
        before = p;
      }
    };
    fill(page(), inW(d, 'body')[0]);
    tables.forEach((x) => { if (!tableSeen.has(x)) x.remove(); });
    paras.forEach((p, n) => {
      if (seen.has(n) || !d.contains(p)) return;
      if (xmlKid(p, 'pPr', 'sectPr')) putWords(p, [], 'p'); else p.remove();
    });
    // A cell always ends with a paragraph.
    for (const x of inW(d, 'tc')) if (!x.lastElementChild || !['p', 'sdt'].includes(x.lastElementChild.localName)) x.append(make(d, 'p'));
    mend(d);
    return d;
  }

  async function save() {
    const now = { [own.path]: xmlFile(written(), own.path) };
    if (own.changed.has('styles')) now[own.stylePath] = xmlFile(own.styleDoc, own.stylePath);
    if (own.changed.has('lists')) now[own.listPath] = xmlFile(own.listDoc, own.listPath);
    if (own.newList) {
      const types = await zip.xml('[Content_Types].xml');
      const el = types.createElementNS(types.documentElement.namespaceURI, 'Override');
      el.setAttribute('PartName', '/' + own.listPath);
      el.setAttribute('ContentType', 'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml');
      types.documentElement.append(el);
      now['[Content_Types].xml'] = xmlFile(types, 'types.xml');
      const path = relsPath(own.path);
      const rels = await zip.xml(path) || new DOMParser().parseFromString('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>', 'application/xml');
      const rel = rels.createElementNS(rels.documentElement.namespaceURI, 'Relationship');
      rel.setAttribute('Id', 'rIdDropNetList');
      rel.setAttribute('Type', REL_NS + '/numbering');
      rel.setAttribute('Target', 'numbering.xml');
      rels.documentElement.append(rel);
      now[path] = xmlFile(rels, 'rels.xml');
    }
    const items = zip.entries.map((entry) => { const file = now[entry.path]; delete now[entry.path]; return file ? { path: entry.path, file } : { path: entry.path, entry }; });
    for (const [path, file] of Object.entries(now)) items.push({ path, file });
    const type = /\.docm$/i.test(tool.name) ? 'application/vnd.ms-word.document.macroEnabled.12' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    return new File([await packZip(zip, items, type)], 'file' + endingOf(tool.name), { type, lastModified: Date.now() });
  }

  const TOOLS = [['bold', 'Bold'], ['ital', 'Italic'], ['under', 'Underline'], ['mark', 'Marker'], ['list', 'List'], ['head', 'Heading']];
  const many = () => { const n = (page().textContent.length ? page().innerText : '').split(/\s+/).filter(Boolean).length; return countWords(n, 'word', 'words', 'Words'); };
  let counted = 0;

  return {
    history,
    settings: [TEXT_SIZES, { key: 'spell', name: 'Check the spelling', was: true }, { key: 'count', name: 'Count the words', was: true }],
    tour: [
      ['#wd-paper', 'Tap the words and type.'],
      ['.tl-side .tl-bar', 'Select some words. Then make them bold, slanted, underlined or marked.'],
      ['.tl-side [data-act="head"]', 'Make a line a heading. Tap again for a smaller one.'],
    ],
    colors: () => playerColors({ h: 258, c: 0.13, h2: 80 }, 'light'),
    changed() { page().dataset.size = toolSetting('word', 'size'); page().spellcheck = toolSetting('word', 'spell'); $('wd-count').hidden = !toolSetting('word', 'count'); },

    async open(blob) {
      zip = await openZip(blob);
      const main = Object.values(await relsOf(zip, '')).find((x) => x.type === 'officeDocument');
      const path = main ? main.path : 'word/document.xml';
      doc = await zip.xml(path);
      const body = doc && inW(doc, 'body')[0];
      if (!body) throw cannotOpen('This file cannot be opened here');
      const rels = await relsOf(zip, path);
      const part = (type) => (Object.values(rels).find((x) => x.type === type) || {}).path || '';
      own = { path, paras: [], kinds: [], html: [], tables: [], cells: [], looks: [], wraps: [], pieces: [], pics: {}, styles: {}, lists: {}, size: 22, normal: '', changed: new Set(), stylePath: part('styles'), listPath: part('numbering') };
      own.styleDoc = own.stylePath ? await zip.xml(own.stylePath) : null;
      own.listDoc = own.listPath ? await zip.xml(own.listPath) : null;
      if (own.styleDoc) {
        for (const x of inW(own.styleDoc, 'style')) {
          own.styles[x.getAttributeNS(W, 'styleId')] = x;
          if (x.getAttributeNS(W, 'type') === 'paragraph' && /^(1|true|on)$/.test(x.getAttributeNS(W, 'default'))) own.normal = x.getAttributeNS(W, 'styleId');
        }
        own.size = Number(val(xmlKid(own.styles[own.normal], 'rPr', 'sz')) || val(xmlKid(own.styleDoc.documentElement, 'docDefaults', 'rPrDefault', 'rPr', 'sz'))) || 20;
      }
      if (own.listDoc) {
        const kinds = {};
        for (const x of inW(own.listDoc, 'abstractNum')) {
          const levels = kinds[x.getAttributeNS(W, 'abstractNumId')] = [];
          for (const l of inW(x, 'lvl')) levels[Number(l.getAttributeNS(W, 'ilvl'))] = { how: val(xmlKid(l, 'numFmt')) || 'decimal', text: val(xmlKid(l, 'lvlText')), start: Number(val(xmlKid(l, 'start')) || 1) };
        }
        for (const x of inW(own.listDoc, 'num')) own.lists[x.getAttributeNS(W, 'numId')] = kinds[val(xmlKid(x, 'abstractNumId'))] || [];
      }
      for (const [id, x] of Object.entries(rels)) {
        if (x.type !== 'image' || x.out || !/\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(x.path) || !zip.has(x.path)) continue;
        const file = await zip.read(zip.find(x.path));
        own.pics[id] = URL.createObjectURL(file.slice(0, file.size, typeOf({ type: '' }, x.path) || 'image/png'));
      }
      const box = document.createElement('div');
      blocks(body, box);
      html = box.innerHTML;
      range = null;
      hold = null;
      last = 0;
      history.clear();
    },

    html: () => `<div class="tl-view is-paper"><div class="wd-paper" id="wd-paper"><div class="wd-page" id="wd-page" contenteditable="true" role="textbox" aria-multiline="true" aria-label="${escapeHtml(tool.name)}" dir="auto" autocapitalize="sentences"></div></div></div>
      <div class="tl-side"><div class="tl-keys">${TOOLS.map((x) => tlBtn(...x)).join('')}</div>${tlBar(TOOLS)}${tlFoot('Save', '<span class="wd-count" id="wd-count"></span>')}</div>`,
    mount() {
      const el = page();
      el.innerHTML = html;
      document.execCommand('defaultParagraphSeparator', false, 'p');
      el.addEventListener('beforeinput', beforeTyping);
      el.addEventListener('input', typed);
      el.addEventListener('paste', (e) => {
        e.preventDefault();
        const words = e.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n');
        step();
        last = Date.now();
        words.split('\n').forEach((x, i) => { if (i) document.execCommand('insertParagraph'); if (x) document.execCommand('insertText', false, x); });
      });
      el.addEventListener('drop', (e) => e.preventDefault());
      $('wd-paper').addEventListener('click', (e) => { if (e.target.id === 'wd-paper') { const r = document.createRange(); r.selectNodeContents(el.lastElementChild); r.collapse(false); choose(r); } });
      for (const x of ['keyup', 'pointerup']) el.addEventListener(x, () => { hold = null; requestAnimationFrame(syncTool); });
      this.changed();
      marks();
    },
    sync() {
      picked();
      clearTimeout(counted);
      counted = setTimeout(() => { if (page()) $('wd-count').textContent = many(); }, $('wd-count').textContent ? 300 : 0);
    },
    isOn(act) {
      const r = page() && picked();
      if (!TOOLS.some(([x]) => x === act)) return undefined;
      if (!r) return false;
      if (act === 'list' || act === 'head') { const [p] = pickedBlocks(); return !!p && (act === 'list' ? p.dataset.k === 'li' : HEADS.includes(p.dataset.k)); }
      if (document.activeElement === page() && act !== 'mark') return document.queryCommandState({ bold: 'bold', ital: 'italic', under: 'underline' }[act]);
      if (act === 'mark' && hold !== null) return hold;
      let node = r.startContainer;
      if (node.nodeType === 1) node = node.childNodes[r.startOffset] || node;
      else if (!r.collapsed && r.startOffset === node.length) { const w = document.createTreeWalker(page(), NodeFilter.SHOW_TEXT); w.currentNode = node; node = w.nextNode() || node; }
      return lookAt(node)[{ bold: 'b', ital: 'i', under: 'u', mark: 'h' }[act]];
    },
    click(act) {
      if (!TOOLS.some(([x]) => x === act)) return;
      let r = picked();
      if (!r) { r = document.createRange(); r.selectNodeContents(page().lastElementChild); r.collapse(false); }
      const on = this.isOn(act);
      choose(r);
      step();
      last = 0;
      if (act === 'list') { for (const p of pickedBlocks()) setKind(p, on ? 'p' : 'li'); marks(); return; }
      if (act === 'head') { const now = HEADS.indexOf(pickedBlocks()[0]?.dataset.k); for (const p of pickedBlocks()) setKind(p, HEADS[now + 1] || 'p'); marks(); return; }
      if (act === 'mark') { change('hiliteColor', on ? 'transparent' : MARKER); hold = r.collapsed ? !on : null; } else change({ bold: 'bold', ital: 'italic', under: 'underline' }[act]);
    },
    follow,
    ownUndo: true,
    save,
    leave() {
      clearTimeout(marking);
      clearTimeout(counted);
      if (own) for (const x of Object.values(own.pics)) URL.revokeObjectURL(x);
      zip = doc = own = range = null;
      html = '';
      history.list = [];
      history.clear();
    },
    state: () => ({ text: page().innerText, blocks: [...page().querySelectorAll('p')].map((p) => [p.dataset.k, p.textContent]), steps: history.list.length }),
  };
})();
