/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Looking inside ZIPs and changing them. Word and Excel files are ZIPs too, see word.js and sheet.js.
// Files are read one at a time, when they are needed, and what was not changed is copied as it is.

'use strict';

// "5 files", and in languages with more forms "Files: 5"
const countWords = (n, one, many, name) => (I18N.current === 'en' ? `${n} ${n === 1 ? one : many}` : `${t(name)}: ${n}`);

const cannotOpen = (say) => Object.assign(new Error(say), { say });

// Gives { entries: [{ path, size, packed, how, sum, at, time, date }], raw(entry), read(entry), has, text, xml }
async function openZip(blob) {
  const tail = new DataView(await blob.slice(Math.max(0, blob.size - 65557)).arrayBuffer());
  let end = tail.byteLength - 22;
  while (end >= 0 && tail.getUint32(end, true) !== 0x06054B50) end--;
  if (end < 0) {
    // Old Office files, and new ones with a password, start like this
    const old = tail.byteLength > 8 && new DataView(await blob.slice(0, 4).arrayBuffer()).getUint32(0) === 0xD0CF11E0;
    throw cannotOpen(old ? 'This file has a password or is from a very old program' : 'This file cannot be opened here');
  }
  const many = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const from = tail.getUint32(end + 16, true);
  if (many === 0xFFFF || from === 0xFFFFFFFF) throw cannotOpen('This ZIP is too large to open here');
  const start = blob.size - tail.byteLength + end - size;
  const before = start - from;              // some have a program in front
  const list = new Uint8Array(await blob.slice(start, start + size).arrayBuffer());
  const v = new DataView(list.buffer);
  const entries = [];
  for (let i = 0, p = 0; i < many && p + 46 <= list.length && v.getUint32(p, true) === 0x02014B50; i++) {
    const u16 = (at) => v.getUint16(p + at, true);
    const u32 = (at) => v.getUint32(p + at, true);
    const name = list.subarray(p + 46, p + 46 + u16(28));
    let path;
    try { path = new TextDecoder('utf-8', { fatal: true }).decode(name); } catch (err) { path = new TextDecoder('windows-1252').decode(name); }
    path = path.replace(/\\/g, '/');
    if (!path.endsWith('/')) entries.push({ path: path.split('/').filter((x) => x && x !== '.' && x !== '..').join('/') || 'file', size: u32(24), packed: u32(20), how: u16(10), sum: u32(16), at: u32(42) + before, time: u16(12), date: u16(14), locked: (u16(8) & 1) === 1 });
    p += 46 + u16(28) + u16(30) + u16(32);
  }

  // As it lies in the ZIP
  async function raw(entry) {
    const head = new DataView(await blob.slice(entry.at, entry.at + 30).arrayBuffer());
    if (head.byteLength < 30 || head.getUint32(0, true) !== 0x04034B50) throw new Error('broken ZIP');
    const at = entry.at + 30 + head.getUint16(26, true) + head.getUint16(28, true);
    return blob.slice(at, at + entry.packed);
  }

  async function read(entry) {
    if (entry.locked) throw cannotOpen('This file has a password');
    if (entry.how && entry.how !== 8) throw cannotOpen('This file cannot be opened here');
    const body = await raw(entry);
    if (!entry.how) return body;
    const parts = [];
    let left = entry.size;
    const reader = body.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      left -= value.length;
      if (left < 0) { reader.cancel(); throw new Error('larger than it says'); }
      parts.push(value);
    }
    if (left) throw new Error('broken ZIP');
    return new Blob(parts);
  }

  const find = (path) => entries.find((x) => x.path.toLowerCase() === path.toLowerCase());
  return {
    entries, raw, read, find,
    has: (path) => !!find(path),
    async xml(path, most = 80 * 1024 * 1024) {
      const entry = find(path);
      if (!entry) return null;
      if (entry.size > most) throw cannotOpen('This file is too large to change here');
      const bytes = new Uint8Array(await (await read(entry)).arrayBuffer());
      const words = new TextDecoder(bytes[0] === 0xFF ? 'utf-16le' : 'utf-8').decode(bytes);
      const doc = new DOMParser().parseFromString(words, 'application/xml');
      if (doc.getElementsByTagName('parsererror').length) throw new Error('broken XML');
      return doc;
    },
  };
}

// items: [{ path, entry }] for what stays as it was, [{ path, file }] for what is new
async function packZip(zip, items, type = 'application/zip') {
  const files = items.filter((x) => x.file).map((x) => x.file);
  let done = await squeezeAll(files, () => {});
  if (!done) { done = []; for (const file of files) done.push(await sumHere(file, () => {})); }
  const pieces = [];
  for (const x of items) {
    if (x.file) pieces.push({ path: x.path, ...zipPiece(x.file, done.shift()) });
    else pieces.push({ path: x.path, body: await zip.raw(x.entry), sum: x.entry.sum, size: x.entry.size, how: x.entry.how, time: x.entry.time, date: x.entry.date, locked: x.entry.locked });
  }
  return joinZip(pieces, type);
}

/* OFFICE FILES: parts of XML that point at each other */

const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';
const xmlKid = (el, ...names) => names.reduce((e, name) => e && [...e.children].find((x) => x.localName === name), el) || null;
const xmlFile = (doc, path) => {
  const words = new XMLSerializer().serializeToString(doc);
  return new File([words.startsWith('<?xml') ? words : `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${words}`], path.split('/').pop(), { lastModified: Date.now() });
};
const relsPath = (path) => (path ? path.replace(/([^/]+)$/, '_rels/$1.rels') : '_rels/.rels');

// { rId1: { path, type, out } } of a part
async function relsOf(zip, path) {
  const doc = await zip.xml(relsPath(path));
  const all = {};
  for (const x of doc ? doc.getElementsByTagName('Relationship') : []) {
    const to = x.getAttribute('Target') || '';
    const way = to.startsWith('/') ? [] : path.split('/').slice(0, -1);
    for (const step of to.split('/')) { if (step === '..') way.pop(); else if (step && step !== '.') way.push(step); }
    all[x.getAttribute('Id')] = { path: way.join('/'), type: (x.getAttribute('Type') || '').split('/').pop(), out: x.getAttribute('TargetMode') === 'External' };
  }
  return all;
}

/* THE ZIP ITSELF */

fileTools.zip = (() => {
  const MOST = 5000;
  let name = '';
  let zip = null;
  let st = { items: [], picked: [] };
  let back = null;                          // what a file of this ZIP is changed into, while it is open in another tool
  let shown = '';                           // what the list shows now
  const under = [];                         // the ZIPs that lie below, when a file inside is open
  const history = new ToolHistory(() => st, (x) => { st = x; });
  const typing = { last: 0, push() { const now = Date.now(); if (now - this.last > 900) history.push(); this.last = now; } };

  const leaf = (path) => path.split('/').pop();
  const folder = (path) => path.split('/').slice(0, -1).join('/');
  const sizeOf = (x) => (x.file || x.entry).size;
  const isPicked = (x) => st.picked.includes(x.path);
  const pickedOnes = () => st.items.filter(isPicked);
  const icon = (path) => { const type = typeOf({ type: '' }, path) || ''; return /^image\//.test(type) ? 'pic' : /^audio\//.test(type) ? 'loud' : /^video\//.test(type) ? 'play' : 'file'; };

  function free(path) {
    let to = path;
    const end = endingOf(leaf(path));
    for (let n = 2; st.items.some((x) => x.path === to); n++) to = `${path.slice(0, path.length - end.length)} ${n}${end}`;
    return to;
  }

  const fileOf = async (x) => { const blob = x.file || await zip.read(x.entry); return new File([blob], leaf(x.path), { type: typeOf({ type: '' }, x.path) || '', lastModified: Date.now() }); };

  function order() {
    const by = toolSetting('zip', 'sort');
    const list = [...st.items];
    const names = new Intl.Collator(I18N.current, { numeric: true });
    list.sort((a, b) => (by === 'size' ? sizeOf(b) - sizeOf(a) : names.compare(folder(a.path), folder(b.path)) || names.compare(leaf(a.path), leaf(b.path))));
    return list;
  }

  function list() {
    let last = '';
    const heads = toolSetting('zip', 'sort') === 'name';
    return order().map((x) => {
      const at = st.items.indexOf(x);
      const f = folder(x.path);
      const head = heads && f !== last ? `<b class="zp-folder" dir="auto">${tlIcon('folder')}<span>${escapeHtml(f.split('/').join(' \u203a '))}</span></b>` : '';
      last = f;
      const on = isPicked(x);
      return `${head}<div class="zp-row${on ? ' is-on' : ''}"><button type="button" data-open="${at}">${tlIcon(icon(x.path))}<span><b dir="auto">${escapeHtml(leaf(x.path))}</b><small dir="auto">${heads || !f ? '' : escapeHtml(f) + ' \u00b7 '}${formatSize(sizeOf(x))}</small></span></button><button type="button" data-pick="${at}" role="checkbox" aria-checked="${on}" aria-label="${escapeHtml(t('Select') + ': ' + leaf(x.path))}">${tlIcon('todo', on)}</button></div>`;
    }).join('') || `<p class="zp-empty">${escapeHtml(t('This ZIP is empty'))}</p>`;
  }

  // Opens a file of the ZIP. What is changed there comes back into it.
  async function look(at) {
    const x = st.items[at];
    const run = tool.run;
    let file;
    try { file = await fileOf(x); } catch (err) { toast(t(err.say || 'This file cannot be opened here'), true); return; }
    if (run !== tool.run || !tool.on) return;
    const { f } = tool;
    const inside = { name: file.name, size: file.size, uid: 0, file, inside: (now) => { back = now ? { path: x.path, file: now } : {}; openTool(f, 'zip'); } };
    if (toolFor(inside)) openTool(inside);
    else if (PLAYABLE.test(typeOf(file, file.name))) openPreview(inside);
    else { toast(t('Take it out to open it in another app')); st.picked = [x.path]; syncTool(); }
  }

  async function takeOut() {
    const files = pickedOnes();
    try {
      for (const x of files) {
        saveCopy(await fileOf(x), leaf(x.path));
        if (files.length > 1) await new Promise((resolve) => { setTimeout(resolve, 400); });
      }
    } catch (err) { toast(t(err.say || 'Something went wrong. The original is still there.'), true); }
  }

  return {
    history,
    settings: [{ key: 'sort', name: 'Sort by', was: 'name', list: [['name', 'Name'], ['size', 'Size']] }],
    tour: [
      ['.zp-row', 'Tap a file to look at it or change it.'],
      ['.zp-row [data-pick]', 'Tick files to rename them, take them out or remove them.'],
      ['[data-act="add"]', 'Put more files into the ZIP.'],
    ],
    changed: () => { shown = ''; syncTool(); },
    colors: () => playerColors({ h: 88, c: 0.15, h2: 250 }, 'light'),

    async open(blob, fileName) {
      if (back && under.length) {
        const old = under.pop();
        ({ name, zip, st } = old);
        Object.assign(history, old.steps);
        if (back.file) {
          history.push();
          const i = st.items.findIndex((x) => x.path === back.path);
          // A song or a picture can have become another kind of file.
          const path = back.path.slice(0, back.path.length - endingOf(leaf(back.path)).length) + (endingOf(back.file.name) || endingOf(leaf(back.path)));
          if (i >= 0) { st.items[i] = { path: path === back.path ? path : free(path), file: back.file }; toast(t('Changed inside the ZIP. Save to keep it.')); }
        }
        back = null;
        return;
      }
      back = null;
      const all = await openZip(blob);
      if (all.entries.length > MOST) throw cannotOpen('This ZIP is too large to open here');
      zip = all;
      name = fileName;
      st = { items: all.entries.map((entry) => ({ path: entry.path, entry })), picked: [] };
      history.clear();
    },

    html: () => `<div class="tl-view is-list"><div class="zp-head"><b id="zp-many"></b><span id="zp-size"></span></div><div class="zp-list" id="zp-list"></div>
      <div class="zp-name" id="zp-name-row" hidden><input type="text" id="zp-name" dir="auto" maxlength="200" aria-label="${escapeHtml(t('Name'))}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></div><input type="file" id="zp-files" multiple hidden></div>
      <div class="tl-side">${tlWords([['all', 'All', 'todo'], ['add', 'Add'], ['down', 'Take out', 'save'], ['del', 'Remove']])}${tlFoot('Save')}</div>`,
    mount() {
      shown = '';
      $('zp-files').addEventListener('change', (e) => {
        const files = [...e.target.files];
        if (!files.length) return;
        history.push();
        for (const file of files) st.items.push({ path: free(file.name), file });
        e.target.value = '';
        syncTool();
      });
      $('zp-name').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
    },

    sync() {
      const picked = pickedOnes();
      const now = JSON.stringify([st.items.map((x) => [x.path, sizeOf(x)]), st.picked]);
      if (now !== shown) { const { scrollTop } = $('zp-list'); $('zp-list').innerHTML = list(); $('zp-list').scrollTop = scrollTop; shown = now; }
      $('zp-many').textContent = countWords(st.items.length, 'file', 'files', 'Files');
      $('zp-size').textContent = formatSize(st.items.reduce((n, x) => n + sizeOf(x), 0));
      $('zp-name-row').hidden = picked.length !== 1;
      if (picked.length === 1 && document.activeElement !== $('zp-name')) $('zp-name').value = leaf(picked[0].path);
      for (const x of ['down', 'del']) $('tool').querySelector(`[data-act="${x}"]`).disabled = !picked.length;
      $('tool').querySelector('[data-act="all"]').disabled = !st.items.length;
    },
    isOn: (act) => (act === 'all' ? st.items.length > 0 && st.picked.length === st.items.length : undefined),

    input(el) {
      if (el.id !== 'zp-name') return;
      const [x] = pickedOnes();
      const to = el.value.replace(/[/\\]/g, '').trim();
      if (!x || !to || to === leaf(x.path)) return;
      typing.push();
      const i = st.items.indexOf(st.items.find((y) => y.path === x.path));
      const path = (folder(x.path) ? folder(x.path) + '/' : '') + to;
      const others = st.items.some((y, k) => k !== i && y.path === path);
      st.items[i] = { ...st.items[i], path: others ? free(path) : path };
      st.picked = [st.items[i].path];
    },
    click(act, btn) {
      typing.last = 0;
      if (btn.dataset.open) { look(Number(btn.dataset.open)); return; }
      if (btn.dataset.pick) {
        const { path } = st.items[Number(btn.dataset.pick)];
        st.picked = st.picked.includes(path) ? st.picked.filter((x) => x !== path) : [...st.picked, path];
        requestAnimationFrame(() => { const again = $('tool').querySelector(`[data-pick="${btn.dataset.pick}"]`); if (again) again.focus({ preventScroll: true }); });
      }
      if (act === 'all') st.picked = st.picked.length === st.items.length ? [] : st.items.map((x) => x.path);
      if (act === 'add') $('zp-files').click();
      if (act === 'down') takeOut();
      if (act === 'del') { history.push(); st.items = st.items.filter((x) => !isPicked(x)); st.picked = []; }
    },
    ownUndo: true,
    undo() { typing.last = 0; history.undo(); },
    escape() { if ($('preview-overlay').hidden) return false; closePreview(); return true; },
    async save() { return new File([await packZip(zip, st.items)], 'files.zip', { type: 'application/zip', lastModified: Date.now() }); },
    leave(next) {
      if (!back && next && next.inside) { under.push({ name, zip, st, steps: { list: history.list, last: history.last, now: history.now, saved: history.saved } }); history.list = []; } else if (!back) under.length = 0;
      st = { items: [], picked: [] };
      zip = null;
      history.clear();
    },
    state: () => ({ name, paths: st.items.map((x) => x.path), picked: st.picked, under: under.length }),
  };
})();
