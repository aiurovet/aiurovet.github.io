/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Reading books (.epub) and comics (.cbz). A book is web pages in a ZIP. Nothing in them may run, load from the
// internet or reach DropNet: only known elements are taken over, one by one. The place in a book stays on this device.

'use strict';

const bookShelf = {
  KEY: 'dropnet-books',                     // { id: { at, marks, when } }
  MOST: 60,
  read() { try { return JSON.parse(localStorage.getItem(this.KEY)) || {}; } catch (err) { return {}; } },
  get(id) { const x = this.read()[id]; return x && Array.isArray(x.at) ? { at: x.at.map(Number), marks: Array.isArray(x.marks) ? x.marks : [] } : { at: [0, 0], marks: [] }; },
  put(id, at, marks) {
    const all = this.read();
    all[id] = { at, marks, when: Date.now() };
    const old = Object.keys(all).sort((a, b) => all[b].when - all[a].when).slice(this.MOST);
    for (const x of old) delete all[x];
    try { localStorage.setItem(this.KEY, JSON.stringify(all)); } catch (err) { /* full or blocked: it opens at the start */ }
  },
};

// Tapping the sides, swiping and keys turn the page.
function turnsPages(box, turn, still = () => false) {
  let from = null;
  box.addEventListener('pointerdown', (e) => { from = e.isPrimary ? { x: e.clientX, y: e.clientY, at: Date.now() } : null; });
  box.addEventListener('click', (e) => {
    const was = from;
    from = null;
    if (e.target.closest('a, button') || String(getSelection()) || still() || !was || $('tl-guide')) return;
    const r = box.getBoundingClientRect();
    if (Math.abs(e.clientX - was.x) > 30 || Date.now() - was.at > 600) return;
    turn(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
  });
  box.addEventListener('touchend', (e) => {
    if (!from || e.touches.length || still() || String(getSelection()) || $('tl-guide')) return;
    const t_ = e.changedTouches[0];
    const [dx, dy] = [t_.clientX - from.x, t_.clientY - from.y];
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { from = null; turn(dx < 0 ? 1 : -1); return; }
    // right after a swipe some browsers leave the click of a tap out
    if (Math.hypot(dx, dy) > 12 || Date.now() - from.at > 350 || e.target.closest('a, button')) return;
    from = null;
    const r = box.getBoundingClientRect();
    turn(t_.clientX - r.left < r.width * 0.3 ? -1 : 1);
  }, { passive: true });
}

fileTools.book = (() => {
  const TAGS = new Set('p div span h1 h2 h3 h4 h5 h6 em i strong b u s small sub sup br hr ul ol li dl dt dd blockquote pre code kbd samp var cite q abbr dfn mark ins del table thead tbody tfoot tr td th caption colgroup col figure figcaption section article aside header footer main nav address time ruby rt rp rb bdi bdo center big tt a img image svg'.split(' '));
  const SKIP = new Set('script style link meta title head iframe object embed form input button select textarea audio video source track canvas template noscript math'.split(' '));
  const LOOKS = ['font-style', 'font-weight', 'font-variant', 'text-align', 'text-indent', 'text-decoration', 'text-transform', 'letter-spacing', 'vertical-align', 'display', 'margin-left', 'margin-right', 'margin-top', 'margin-bottom', 'white-space', 'list-style-type', 'page-break-before', 'break-before'];
  const PAPERS = [['white', 'White'], ['cream', 'Cream'], ['night', 'Night']];
  const SIZES = [14, 16, 18, 20, 23, 26, 30, 35];
  let zip = null;
  let own = null;                           // { opf, path, items, spine, toc, id, sizes, words, css }
  let st = { title: '', author: '', cover: null };
  let at = [0, 0];                          // chapter, and how far in it from 0 to 1
  let page = 0;
  let many = 1;
  let marks = [];
  let panel = '';                           // 'list', 'find' or 'info'
  let found = [];
  let asked = '';
  let run = 0;
  let urls = {};
  let keep = 0;
  const history = new ToolHistory(() => st, (x) => { st = x; fillInfo(); });
  const typing = { last: 0, push() { const now = Date.now(); if (now - this.last > 900) history.push(); this.last = now; } };

  const join = (base, to) => {
    const way = to.startsWith('/') ? [] : base.split('/').slice(0, -1);
    for (const x of to.split('/')) { if (x === '..') way.pop(); else if (x && x !== '.') way.push(x); }
    return way.join('/');
  };
  const plain = (x) => { try { return decodeURIComponent(x); } catch (err) { return x; } };
  const byName = (el, name) => [...el.getElementsByTagNameNS('*', name)];
  const text = async (path) => { const entry = zip.find(path); if (!entry) return ''; if (entry.size > 30 * 1024 * 1024) throw cannotOpen('This file is too large to change here'); return new TextDecoder().decode(await (await zip.read(entry)).arrayBuffer()); };

  async function pageDoc(path) {
    const words = await text(path);
    let doc = new DOMParser().parseFromString(words, 'application/xhtml+xml');
    if (doc.getElementsByTagName('parsererror').length) doc = new DOMParser().parseFromString(words, 'text/html');
    return doc;
  }

  async function urlOf(path) {
    if (urls[path] === undefined) {
      const entry = zip.find(path);
      const type = typeOf({ type: '' }, path) || (own.items[path] || {}).type || '';
      urls[path] = entry && /^image\//.test(type) ? URL.createObjectURL((await zip.read(entry)).slice(0, entry.size, type)) : '';
    }
    return urls[path];
  }

  /* READING THE FILE */

  async function contents(opf, path, items) {
    const out = [];
    const nav = Object.entries(items).find(([, x]) => / nav /.test(` ${x.props} `));
    if (nav) {
      const doc = await pageDoc(nav[0]).catch(() => null);
      const all = doc ? [...doc.querySelectorAll('nav')] : [];
      const main = all.find((x) => /toc/.test(x.getAttribute('epub:type') || x.getAttributeNS('http://www.idpf.org/2007/ops', 'type') || '')) || all[0];
      for (const a of main ? main.querySelectorAll('a[href]') : []) {
        let deep = -1;
        for (let x = a; x && x !== main; x = x.parentElement) if (x.localName === 'ol') deep++;
        out.push({ name: a.textContent.replace(/\s+/g, ' ').trim(), to: join(nav[0], plain(a.getAttribute('href').split('#')[0])) || nav[0], part: plain(a.getAttribute('href').split('#')[1] || ''), deep });
      }
    }
    if (!out.length) {
      const id = byName(opf, 'spine')[0]?.getAttribute('toc');
      const ncx = Object.entries(items).find(([, x]) => x.id === id || x.type === 'application/x-dtbncx+xml');
      const doc = ncx && await zip.xml(ncx[0]).catch(() => null);
      for (const p of doc ? byName(doc, 'navPoint') : []) {
        const src = xmlKid(p, 'content')?.getAttribute('src') || '';
        let deep = -1;
        for (let x = p; x; x = x.parentElement) if (x.localName === 'navPoint') deep++;
        out.push({ name: (xmlKid(p, 'navLabel')?.textContent || '').trim(), to: join(ncx[0], plain(src.split('#')[0])), part: plain(src.split('#')[1] || ''), deep });
      }
    }
    return out.filter((x) => x.name);
  }

  async function open(blob) {
    zip = await openZip(blob);
    const box = await zip.xml('META-INF/container.xml');
    const path = box && byName(box, 'rootfile')[0]?.getAttribute('full-path');
    const opf = path && await zip.xml(path);
    if (!opf) throw cannotOpen('This file cannot be opened here');
    // Fonts are often mixed up on purpose. Pages that are mean a lock by the shop.
    const locks = await zip.xml('META-INF/encryption.xml').catch(() => null);
    if (locks && byName(locks, 'CipherReference').some((x) => /\.(x?html?|xml|css|jpe?g|png)$/i.test(x.getAttribute('URI') || ''))) throw cannotOpen('This book is locked by the shop it comes from');
    const items = {};
    for (const x of byName(opf, 'item')) items[join(path, plain(x.getAttribute('href') || ''))] = { id: x.getAttribute('id'), type: x.getAttribute('media-type') || '', props: x.getAttribute('properties') || '' };
    const spine = byName(opf, 'itemref').map((x) => Object.keys(items).find((p) => items[p].id === x.getAttribute('idref'))).filter((p) => p && zip.has(p) && /html|xml/.test(items[p].type));
    if (!spine.length) throw cannotOpen('This file cannot be opened here');
    const meta = byName(opf, 'metadata')[0];
    const say = (name) => (meta ? byName(meta, name)[0]?.textContent.trim() || '' : '');
    const coverId = meta && byName(meta, 'meta').find((x) => x.getAttribute('name') === 'cover')?.getAttribute('content');
    const sizes = spine.map((p) => zip.find(p).size);
    own = {
      opf, path, items, spine, sizes, all: sizes.reduce((a, b) => a + b, 0) || 1, words: [], looks: {},
      toc: await contents(opf, path, items), lang: say('language'), id: `${say('identifier') || say('title')}|${blob.size}`.slice(0, 200),
      cover: Object.keys(items).find((p) => / cover-image /.test(` ${items[p].props} `)) || Object.keys(items).find((p) => items[p].id === coverId && /^image\//.test(items[p].type)) || '',
      back: byName(opf, 'spine')[0]?.getAttribute('page-progression-direction') === 'rtl',
    };
    st = { title: say('title'), author: say('creator'), cover: null };
    ({ at, marks } = bookShelf.get(own.id));
    if (!(at[0] >= 0 && at[0] < spine.length)) at = [0, 0];
    panel = '';
    found = [];
    asked = '';
    history.clear();
  }

  // What a book says about slanted words, the middle and so on. Nothing that could load or cover something.
  async function looksOf(path) {
    if (own.looks[path] !== undefined) return own.looks[path];
    let out = '';
    try {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync((await text(path)).replace(/@import[^;]*;/g, '').replace(/@font-face\s*\{[^}]*\}/g, ''));
      for (const rule of sheet.cssRules) {
        if (!(rule instanceof CSSStyleRule) || /::|:(hover|root|before|after)/.test(rule.selectorText)) continue;
        const says = LOOKS.map((x) => [x, rule.style.getPropertyValue(x)]).filter(([x, v]) => v && !/url|var\(/i.test(v) && !(x === 'display' && !/^(none|block|inline|inline-block|list-item)$/.test(v)) && !(/^margin/.test(x) && /-|vh|vw/.test(v)));
        if (says.length) out += `#bk-page :is(${rule.selectorText}) { ${says.map(([x, v]) => `${x}: ${v}`).join('; ')} }\n`;
      }
    } catch (err) { /* plain then */ }
    own.looks[path] = out;
    return out;
  }

  function clean(from, to, base, waits) {
    for (const c of from.childNodes) {
      if (c.nodeType === 3) { to.append(c.data); continue; }
      if (c.nodeType !== 1) continue;
      const name = c.localName.toLowerCase();
      if (SKIP.has(name)) { if (name === 'math') to.append(c.textContent); continue; }
      if (!TAGS.has(name)) { clean(c, to, base, waits); continue; }
      if (name === 'svg') { for (const x of byName(c, 'image')) clean({ childNodes: [x] }, to, base, waits); if (!byName(c, 'image').length && c.textContent.trim()) to.append(c.textContent); continue; }
      const pic = name === 'img' || name === 'image';
      const el = document.createElement(pic ? 'img' : name);
      for (const x of ['class', 'lang', 'dir', 'title', 'colspan', 'rowspan', 'start', 'value', 'alt']) if (c.hasAttribute(x)) el.setAttribute(x, c.getAttribute(x));
      const id = c.getAttribute('id') || (name === 'a' && c.getAttribute('name'));
      if (id) el.dataset.id = id;
      if (pic) {
        const src = c.getAttribute('src') || c.getAttribute('href') || c.getAttributeNS('http://www.w3.org/1999/xlink', 'href') || '';
        if (!src || /^[a-z]+:/i.test(src)) continue; // from the internet: not without asking
        waits.push(urlOf(join(base, plain(src))).then((url) => { if (url) { el.src = url; return el.decode().catch(() => {}); } el.remove(); return null; }).catch(() => el.remove()));
      }
      if (name === 'a') {
        const href = c.getAttribute('href') || '';
        if (/^https?:/i.test(href)) Object.assign(el, { href, target: '_blank', rel: 'noopener noreferrer' });
        else if (href && !/^[a-z]+:/i.test(href)) { const [p, part] = href.split('#'); el.dataset.to = p ? join(base, plain(p)) : base; el.dataset.part = plain(part || ''); el.href = '#'; }
      }
      clean(c, el, base, waits);
      to.append(el);
    }
  }

  /* SHOWING */

  const inner = () => $('bk-page');
  const wide = () => $('bk-view').clientWidth;
  const way = () => (inner().dir === 'rtl' ? -1 : 1);

  function style() {
    const view = $('bk-view');
    if (!view) return;
    $('tl-book').dataset.paper = toolSetting('book', 'paper');
    view.dataset.font = toolSetting('book', 'font');
    inner().style.fontSize = SIZES[toolSetting('book', 'size')] + 'px';
  }

  // Each chapter flows through columns as wide as the screen, or two of them side by side.
  function lay() {
    const view = $('bk-view');
    if (!view || !inner()) return;
    const [w, h] = [view.clientWidth, view.clientHeight];
    if (!w || !h) return;
    const two = w > 860;
    const gap = two ? 64 : 48;
    const one = two ? (w - gap * 2) / 2 : w - gap;
    Object.assign(inner().style, { height: h - 44 + 'px', width: w - gap + 'px', columnWidth: one + 'px', columnGap: gap + 'px', left: gap / 2 + 'px' });
    inner().style.setProperty('--tall', h - 48 + 'px');
    many = Math.max(1, Math.round((inner().scrollWidth + gap) / w));
    show(Math.min(many - 1, Math.floor(at[1] * many + 1e-6)), false);
  }

  function show(n, moves = true) {
    page = Math.max(0, Math.min(many - 1, n));
    const el = inner();
    el.style.transition = moves && motionOn() ? '' : 'none';
    el.style.transform = `translateX(${-page * wide() * way()}px)`;
    tell();
  }

  const whole = () => Math.min(1, (own.sizes.slice(0, at[0]).reduce((a, b) => a + b, 0) + own.sizes[at[0]] * (many > 1 ? page / (many - 1) : at[0] === own.spine.length - 1 ? 1 : 0)) / own.all);

  function tell() {
    const range_ = $('bk-range');
    if (!range_) return;
    setRange(range_, Math.round(whole() * 1000));
    $('bk-much').textContent = Math.round(whole() * 100) + '%';
    const here = own.toc.filter((x) => own.spine.indexOf(x.to) <= at[0] && own.spine.indexOf(x.to) >= 0).pop();
    $('bk-head').textContent = here ? here.name : st.title;
    $('bk-foot').textContent = `${page + 1} / ${many}`;
  }

  function remember() {
    at = [at[0], page / many];
    clearTimeout(keep);
    const [id, now, list] = [own.id, at, marks];
    keep = setTimeout(() => bookShelf.put(id, now, list), 300);
    syncTool();
  }

  // `to`: a number from 0 to 1, 'end', or { part } for a place with a name, or { word, n } for what was found
  async function chapter(n, to = 0) {
    const mine = ++run;
    const path = own.spine[n];
    const doc = await pageDoc(path).catch(() => null);
    if (mine !== run || !own) return;
    const body = doc && (doc.body || byName(doc, 'body')[0]);
    const box = document.createElement('div');
    const waits = [];
    if (body) clean(body, box, path, waits);
    let css = '';
    for (const x of doc ? byName(doc, 'link') : []) if (/stylesheet/.test(x.getAttribute('rel') || '')) css += await looksOf(join(path, plain(x.getAttribute('href') || '')));
    await Promise.race([Promise.all(waits), new Promise((done) => setTimeout(done, 4000))]);
    if (mine !== run || !inner()) return;
    $('bk-looks').textContent = css;
    const el = inner();
    el.lang = (doc && (doc.documentElement.getAttribute('lang') || doc.documentElement.getAttribute('xml:lang'))) || own.lang || '';
    el.dir = (body && body.getAttribute('dir')) || (doc && doc.documentElement.getAttribute('dir')) || (own.back || /^(ar|he|fa|ur)\b/.test(el.lang) ? 'rtl' : 'ltr');
    el.replaceChildren(...box.childNodes);
    at = [n, typeof to === 'number' ? to : 0];
    lay();
    if (to === 'end') show(many - 1, false);
    if (to && to.part) { const there = el.querySelector(`[data-id="${CSS.escape(to.part)}"]`); if (there) show(pageOf(there), false); }
    if (to && to.word) { const r = rangeOf(to.word, to.n); if (r) { show(pageOf(r), false); glow(r); } }
    if (motionOn()) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 });
    remember();
  }

  function pageOf(x) {
    const a = x.getBoundingClientRect();
    const b = $('bk-view').getBoundingClientRect();
    const shift = way() > 0 ? a.left - b.left : b.right - a.right;
    return Math.max(0, Math.floor((shift + page * wide() + 2) / wide()));
  }

  function turn(by) {
    if (!own || !inner()) return;
    if (page + by >= 0 && page + by < many) { show(page + by); remember(); return; }
    const n = at[0] + by;
    if (n >= 0 && n < own.spine.length) chapter(n, by < 0 ? 'end' : 0);
  }

  function goTo(part) { // 0 to 1 in the whole book
    let left = part * own.all;
    let n = 0;
    while (n < own.spine.length - 1 && left > own.sizes[n]) left -= own.sizes[n++];
    const to = Math.min(0.999, left / own.sizes[n]);
    if (n === at[0]) { show(Math.floor(to * many), false); remember(); } else chapter(n, to);
  }

  function follow(a) {
    const n = own.spine.indexOf(a.dataset.to);
    if (n < 0) return;
    chapter(n, a.dataset.part ? { part: a.dataset.part } : 0);
  }

  /* SEARCH */

  async function wordsOf(n) {
    if (own.words[n] === undefined) {
      const box = document.createElement('div');
      const doc = await pageDoc(own.spine[n]).catch(() => null);
      const body = doc && (doc.body || byName(doc, 'body')[0]);
      if (body) { for (const x of body.querySelectorAll('script, style')) x.remove(); for (const x of body.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6, td, th, br, blockquote, section')) x.after(' '); }
      box.textContent = body ? body.textContent : '';
      own.words[n] = box.textContent;
    }
    return own.words[n];
  }

  let looking = 0;
  async function search(word) {
    const mine = ++looking;
    asked = word.trim();
    found = [];
    if (asked.length > 1) {
      const low = asked.toLowerCase();
      for (let n = 0; n < own.spine.length && found.length < 100; n++) {
        if (/ nav /.test(` ${own.items[own.spine[n]].props} `)) continue; // the list of chapters itself
        const words = await wordsOf(n);
        if (mine !== looking || !own) return;
        const all = words.toLowerCase();
        for (let i = all.indexOf(low), k = 0; i >= 0 && found.length < 100; i = all.indexOf(low, i + low.length), k++) found.push({ n, k, before: words.slice(Math.max(0, i - 34), i).replace(/\s+/g, ' ').replace(/^\S* (?=\S)/, ''), word: words.slice(i, i + asked.length), after: words.slice(i + asked.length, i + asked.length + 50).replace(/\s+/g, ' ').replace(/(\S) \S*$/, '$1') });
      }
    }
    if ($('bk-found')) $('bk-found').innerHTML = results();
  }

  // The nth time that a word is there, even when its letters look different from each other
  function rangeOf(word, n) {
    const walk = document.createTreeWalker(inner(), NodeFilter.SHOW_TEXT);
    const nodes = [];
    let all = '';
    for (let x = walk.nextNode(); x; x = walk.nextNode()) { nodes.push([x, all.length]); all += x.data; }
    const low = all.toLowerCase();
    let i = low.indexOf(word.toLowerCase());
    while (n-- > 0 && i >= 0) i = low.indexOf(word.toLowerCase(), i + word.length);
    if (i < 0) return null;
    const place = (k, end) => { const hit = nodes.filter(([, from]) => (end ? from < k : from <= k)).pop(); return [hit[0], Math.min(hit[0].length, k - hit[1])]; };
    const r = document.createRange();
    r.setStart(...place(i));
    r.setEnd(...place(i + word.length, true));
    return r;
  }

  function glow(r) {
    if (!window.Highlight || !CSS.highlights) return;
    CSS.highlights.set('bk-found', new Highlight(r));
  }
  const noGlow = () => { if (window.Highlight && CSS.highlights) CSS.highlights.delete('bk-found'); };

  /* THE PANELS */

  const none = (words) => `<p class="bk-none">${escapeHtml(t(words))}</p>`;
  const results = () => found.map((x, i) => `<button type="button" data-found="${i}" dir="auto"><span>\u2026${escapeHtml(x.before)}<b>${escapeHtml(x.word)}</b>${escapeHtml(x.after)}\u2026</span></button>`).join('') || (asked.length > 1 ? none('Nothing found') : '');

  function fillPanel() {
    const box = $('bk-panel');
    box.hidden = !panel;
    box.className = `bk-panel is-${panel}`;
    if (!panel) { box.innerHTML = ''; return; }
    if (panel === 'list') {
      const now = own.toc.filter((x) => own.spine.indexOf(x.to) <= at[0] && own.spine.indexOf(x.to) >= 0).pop();
      box.innerHTML = `${marks.length ? `<h3>${escapeHtml(t('Bookmarks'))}</h3>${marks.map((x, i) => `<div class="bk-row"><button type="button" data-mark="${i}" dir="auto"><span>${escapeHtml(x.name)}</span><small>${Math.round(x.much * 100)}%</small></button>${tlBtn('unmark', 'Delete', 'close', `data-i="${i}"`)}</div>`).join('')}<h3>${escapeHtml(t('Contents'))}</h3>` : ''}${own.toc.map((x, i) => `<button type="button" data-toc="${i}" dir="auto" style="--deep: ${Math.min(4, x.deep)}" aria-current="${x === now}"><span>${escapeHtml(x.name)}</span></button>`).join('') || own.spine.map((x, i) => `<button type="button" data-spine="${i}" aria-current="${i === at[0]}"><span>${escapeHtml(t('Part {n}', { n: i + 1 }))}</span></button>`).join('')}`;
      const here = box.querySelector('[aria-current="true"]');
      if (here) here.scrollIntoView({ block: 'center' });
    }
    if (panel === 'find') { box.innerHTML = `<input type="text" id="bk-ask" maxlength="100" value="${escapeHtml(asked)}" placeholder="${escapeHtml(t('Search'))}" aria-label="${escapeHtml(t('Search'))}" autocomplete="off" enterkeyhint="search"><div id="bk-found" role="status">${results()}</div>`; $('bk-ask').focus({ preventScroll: true }); }
    if (panel === 'info') {
      box.innerHTML = `<div class="bk-cover"><img alt="" id="bk-cover"><button type="button" data-act="cover">${tlIcon('pic')}<span>${escapeHtml(t('Change picture'))}</span></button></div><label><span>${escapeHtml(t('Title'))}</span><input type="text" id="bk-title" dir="auto" maxlength="300" autocomplete="off"></label><label><span>${escapeHtml(t('Author'))}</span><input type="text" id="bk-author" dir="auto" maxlength="300" autocomplete="off"></label>${tlFoot()}`;
      fillInfo();
    }
  }

  async function fillInfo() {
    if (!$('bk-title')) return;
    for (const [id, key] of [['bk-title', 'title'], ['bk-author', 'author']]) if ($(id).value !== st[key]) $(id).value = st[key];
    const img = $('bk-cover');
    const was = st.cover;
    const url = was ? urls[was.name + was.size] = urls[was.name + was.size] || URL.createObjectURL(was) : own.cover ? await urlOf(own.cover).catch(() => '') : '';
    if (img.isConnected && st.cover === was) { img.hidden = !url; if (url) img.src = url; }
  }

  async function newCover(file) {
    const made = await openPhoto(file);
    if (!made) { toast(t('This photo cannot be opened here'), true); return; }
    const k = Math.min(1, 1600 / Math.max(made.width, made.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(made.width * k);
    canvas.height = Math.round(made.height * k);
    canvas.getContext('2d').drawImage(made, 0, 0, canvas.width, canvas.height);
    if (made.close) made.close();
    const png = /\.png$/i.test(own.cover);
    const blob = await new Promise((done) => canvas.toBlob(done, png ? 'image/png' : 'image/jpeg', 0.9));
    if (!own || !blob) return;
    history.push();
    st = { ...st, cover: new File([blob], 'cover' + Date.now() + (png ? '.png' : '.jpg'), { type: blob.type }) };
    fillInfo();
    syncTool();
  }

  function mark() {
    const i = marks.findIndex((x) => x.at[0] === at[0] && Math.floor(x.at[1] * many + 1e-6) === page);
    if (i >= 0) marks = marks.filter((_, k) => k !== i);
    else marks = [...marks, { at: [...at], much: whole(), name: $('bk-head').textContent || st.title }].sort((a, b) => a.much - b.much);
    remember();
  }

  async function save() {
    const opf = own.opf.cloneNode(true);
    const meta = byName(opf, 'metadata')[0];
    const put = (name, value) => {
      let el = byName(meta, name)[0];
      if (!el) { if (!value) return; el = opf.createElementNS('http://purl.org/dc/elements/1.1/', 'dc:' + name); meta.append(el); }
      if (el.textContent.trim() !== value) el.textContent = value;
    };
    put('title', st.title.trim() || t('Book'));
    put('creator', st.author.trim());
    const files = {};
    if (st.cover) {
      let path = own.cover;
      if (!path) {
        path = join(own.path, `dropnet-${st.cover.name}`);
        const el = opf.createElementNS(opf.documentElement.namespaceURI, 'item');
        for (const [k, v] of Object.entries({ id: 'dropnet-cover', href: path.split('/').pop(), 'media-type': st.cover.type, properties: 'cover-image' })) el.setAttribute(k, v);
        byName(opf, 'manifest')[0].append(el);
        const old = opf.createElementNS(opf.documentElement.namespaceURI, 'meta');
        old.setAttribute('name', 'cover');
        old.setAttribute('content', 'dropnet-cover');
        meta.append(old);
      } else if (own.items[path].type !== st.cover.type) for (const x of byName(opf, 'item')) if (x.getAttribute('id') === own.items[path].id) x.setAttribute('media-type', st.cover.type);
      files[path] = st.cover;
    }
    files[own.path] = xmlFile(opf, 'content.opf');
    const items = zip.entries.map((entry) => { const file = files[entry.path]; delete files[entry.path]; return file ? { path: entry.path, file } : { path: entry.path, entry }; });
    for (const [path, file] of Object.entries(files)) items.push({ path, file });
    return new File([await packZip(zip, items, 'application/epub+zip')], 'file.epub', { type: 'application/epub+zip', lastModified: Date.now() });
  }

  const open_ = (what) => { panel = panel === what ? '' : what; noGlow(); fillPanel(); };

  return {
    history,
    settings: [{ key: 'size', name: 'Text size', was: 2, list: SIZES.map((_, i) => [i, String(i + 1)]) }, { key: 'font', name: 'Letters', was: 'serif', list: [['serif', 'Book'], ['sans', 'Plain']] }, { key: 'paper', name: 'Paper', was: 'cream', list: PAPERS }],
    tour: [
      ['#bk-view', 'Tap the right side for the next page and the left side to go back. You can swipe too.', () => { panel = ''; fillPanel(); }],
      ['#bk-range', 'Drag this to go anywhere in the book. Your place is kept for next time.'],
      ['[data-act="list"]', 'The chapters and your bookmarks are here.'],
      ['[data-act="info"]', 'Change the title, the author or the cover.'],
    ],
    colors: () => playerColors({ h: 75, c: 0.11, h2: 200 }, 'light'),
    changed() { style(); lay(); remember(); },
    open,
    html: () => `<style id="bk-looks"></style><div class="tl-view is-book" id="tl-book"><div class="bk-view" id="bk-view" tabindex="0" role="group" aria-label="${escapeHtml(st.title || tool.name)}"><b id="bk-head" class="bk-head" dir="auto"></b><div class="bk-page" id="bk-page"></div><span id="bk-foot" class="bk-foot" dir="ltr"></span></div><div class="bk-panel" id="bk-panel" hidden></div></div>
      <div class="tl-side"><div class="bk-way">${tlRange('bk-range', 0, 'Place in the book', 0, 1000)}<b id="bk-much" dir="ltr"></b></div>
      ${tlWords([['list', 'Contents'], ['find', 'Search'], ['mark', 'Bookmark', 'ribbon'], ['info', 'Book info', 'book']])}
      <div class="tl-bar">${tlBtn('less', 'Smaller words', 'minus')}${tlBtn('more', 'Larger words', 'add')}${PAPERS.map(([id, name]) => `<button type="button" class="bk-ink is-${id}" data-paper="${id}" aria-label="${escapeHtml(t(name))}" title="${escapeHtml(t(name))}">Aa</button>`).join('')}</div>
      <input type="file" id="bk-file" accept="image/*,.heic,.heif" hidden></div>`,
    mount() {
      const view = $('bk-view');
      turnsPages(view, (by) => { noGlow(); turn(by * way()); });
      view.addEventListener('click', (e) => { const a = e.target.closest('a[data-to]'); if (a) { e.preventDefault(); follow(a); } });
      style();
      chapter(at[0], at[1]);
    },
    sync() {
      if (!$('bk-view')) return;
      for (const x of $('tool').querySelectorAll('[data-paper].bk-ink')) x.setAttribute('aria-pressed', x.dataset.paper === toolSetting('book', 'paper'));
      const size = toolSetting('book', 'size');
      $('tool').querySelector('[data-act="less"]').disabled = size === 0;
      $('tool').querySelector('[data-act="more"]').disabled = size === SIZES.length - 1;
    },
    isOn: (act) => (['list', 'find', 'info'].includes(act) ? panel === act : act === 'mark' ? marks.some((x) => x.at[0] === at[0] && Math.floor(x.at[1] * many + 1e-6) === page) : undefined),
    click(act, btn) {
      const { toc, spine, mark: m, found: f, paper } = btn.dataset;
      const go = (n, to) => { panel = ''; fillPanel(); chapter(n, to); };
      if (toc !== undefined) { const x = own.toc[toc]; const n = own.spine.indexOf(x.to); if (n >= 0) go(n, x.part ? { part: x.part } : 0); return; }
      if (spine !== undefined) { go(Number(spine), 0); return; }
      if (m !== undefined) { go(...marks[m].at); return; }
      if (f !== undefined) { const x = found[f]; go(x.n, { word: x.word, n: x.k }); return; }
      if (paper) { changeToolSetting('paper', paper); return; }
      if (act === 'unmark') { marks = marks.filter((_, i) => i !== Number(btn.dataset.i)); remember(); fillPanel(); return; }
      if (['list', 'find', 'info'].includes(act)) open_(act);
      if (act === 'mark') mark();
      if (act === 'less' || act === 'more') changeToolSetting('size', Math.max(0, Math.min(SIZES.length - 1, toolSetting('book', 'size') + (act === 'more' ? 1 : -1))));
      if (act === 'cover') $('bk-file').click();
    },
    input(el) {
      if (el.id === 'bk-range') { $('bk-much').textContent = Math.round(el.value / 10) + '%'; clearTimeout(this.slide); this.slide = setTimeout(() => { if (own) goTo(el.value / 1000); }, 120); }
      if (el.id === 'bk-ask') { clearTimeout(this.ask); this.ask = setTimeout(() => { if (own) search(el.value); }, 250); }
      if (el.id === 'bk-title' || el.id === 'bk-author') { typing.push(); st = { ...st, [el.id.slice(3)]: el.value }; }
    },
    change(el) { if (el.id === 'bk-file') { const [file] = el.files; el.value = ''; if (file) newCover(file); } },
    escape() { if (!panel) return false; panel = ''; fillPanel(); $('bk-view').focus(); return true; },
    key(e) {
      if (panel) return false;
      const by = { ArrowRight: way(), ArrowLeft: -way(), PageDown: 1, PageUp: -1, ' ': e.target.closest('button') ? 0 : 1 }[e.key];
      if (by) { noGlow(); turn(by); return true; }
      if (e.key === 'Home') { goTo(0); return true; }
      if (e.key === 'End') { chapter(own.spine.length - 1, 'end'); return true; }
      return false;
    },
    resize() { if (own) lay(); },
    save,
    leave() {
      clearTimeout(keep);
      if (own && page >= 0) bookShelf.put(own.id, at, marks);
      run++;
      looking++;
      noGlow();
      for (const x of Object.values(urls)) if (x) URL.revokeObjectURL(x);
      urls = {};
      zip = own = null;
      found = [];
      history.clear();
    },
    state: () => ({ at, page, many, marks: marks.length, panel, found: found.length, title: st.title, author: st.author, head: $('bk-head') && $('bk-head').textContent, much: own ? whole() : 0, parts: own ? own.spine.length : 0, toc: own ? own.toc.map((x) => [x.name, x.deep]) : [] }),
  };
})();

/* COMICS: a ZIP with one picture for each page */

fileTools.comic = (() => {
  let zip = null;
  let pages = [];
  let at = 0;
  let big = false;
  let id = '';
  let run = 0;
  const urls = new Map();                   // only the pages near this one stay
  const history = new ToolHistory(() => null, () => {});

  async function urlOf(n) {
    if (!pages[n]) return '';
    if (!urls.has(n)) {
      const entry = pages[n];
      urls.set(n, zip.read(entry).then((x) => URL.createObjectURL(x.slice(0, x.size, typeOf({ type: '' }, entry.path)))));
    }
    return urls.get(n);
  }

  function forget(all) {
    for (const [n, x] of urls) if (all || Math.abs(n - at) > 3) { x.then((url) => URL.revokeObjectURL(url), () => {}); urls.delete(n); }
  }

  const way = () => (toolSetting('comic', 'back') ? -1 : 1);

  async function show(n) {
    at = Math.max(0, Math.min(pages.length - 1, n));
    const mine = ++run;
    setRange($('cm-range'), at);
    $('cm-much').textContent = `${at + 1} / ${pages.length}`;
    bookShelf.put(id, [at, 0], []);
    const url = await urlOf(at).catch(() => '');
    if (mine !== run || !$('cm-pic')) return;
    const img = $('cm-pic');
    img.hidden = !url;
    $('cm-none').hidden = !!url;
    if (url) { img.src = url; await img.decode().catch(() => {}); }
    if (mine !== run || !$('cm-view')) return;
    $('cm-view').scrollTo(way() < 0 ? 1e6 : 0, 0);
    forget();
    urlOf(at + 1).catch(() => {});
    syncTool();
  }

  const turn = (by) => { if (pages[at + by]) show(at + by); };

  return {
    history,
    settings: [{ key: 'back', name: 'Read from right to left', was: false }],
    tour: [['#cm-view', 'Tap the right side for the next page and the left side to go back. You can swipe too.'], ['[data-act="zoom"]', 'Makes the page as wide as the screen.']],
    colors: () => playerColors({ h: 20, c: 0.14, h2: 90 }, 'dark'),
    changed() { show(at); },
    async open(blob, name) {
      zip = await openZip(blob);
      const order = new Intl.Collator('en', { numeric: true });
      pages = zip.entries.filter((x) => /\.(jpe?g|png|gif|webp|avif|bmp)$/i.test(x.path) && !/(^|\/)(__MACOSX|\.)/.test(x.path)).sort((a, b) => order.compare(a.path, b.path));
      if (!pages.length) throw cannotOpen('There are no pictures in this file');
      id = `${name}|${blob.size}`;
      at = Math.min(pages.length - 1, Math.max(0, bookShelf.get(id).at[0] || 0));
      big = false;
      history.clear();
    },
    html: () => `<div class="tl-view is-comic"><div class="cm-view" id="cm-view" tabindex="0" role="group" aria-label="${escapeHtml(tool.name)}"><img id="cm-pic" alt="" draggable="false"><p id="cm-none" class="bk-none" hidden>${escapeHtml(t('This photo cannot be opened here'))}</p></div></div>
      <div class="tl-side"><div class="bk-way">${tlRange('cm-range', at, 'Page', 0, Math.max(1, pages.length - 1))}<b id="cm-much" dir="ltr"></b></div>${tlWords([['left', 'Back'], ['zoom', 'Zoom'], ['right', 'Next']])}</div>`,
    mount() { turnsPages($('cm-view'), (by) => turn(by * way()), () => false); show(at); },
    sync() { if ($('cm-view')) $('cm-view').classList.toggle('is-big', big); },
    isOn: (act) => (act === 'zoom' ? big : undefined),
    click(act) { if (act === 'zoom') big = !big; if (act === 'left') turn(-1); if (act === 'right') turn(1); },
    input(el) { if (el.id === 'cm-range') show(Number(el.value)); },
    key(e) { const by = { ArrowRight: way(), ArrowLeft: -way(), PageDown: 1, PageUp: -1, ' ': e.target.closest('button') ? 0 : 1 }[e.key]; if (by) turn(by); return !!by; },
    save: async () => null,
    leave() { run++; forget(true); zip = null; pages = []; },
    state: () => ({ at, many: pages.length, big }),
  };
})();
