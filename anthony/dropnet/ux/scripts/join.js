/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Several PDFs and photos become one PDF. From the options of a file, from the mouse menu, and for more pages in the PDF tool.

'use strict';

const PDF_LIBS = new URL('ux/scripts/vendor/pdf/', document.baseURI).href;
const PDF_LONG = 842;                       // the long side of a page with a photo, as on A4 paper
const PDF_PHOTO_SIDE = 4200;                // enough for a sharp print
const join = { list: [], picked: [], go: null, run: 0, busy: false };

const pdfWriter = () => import(PDF_LIBS + 'pdf-lib.esm.min.js').catch((err) => { throw Object.assign(err, { say: TOOL_OFFLINE }); });
const isPdf = (file, name) => /\.pdf$/i.test(name || file.name || '') || typeOf(file, name) === 'application/pdf';
const canJoin = (file, name) => !!file && (isPdf(file, name) ? file.size <= ODD_MAX : /^image\/(gif|svg\+xml)$/.test(typeOf(file, name)) || (EDIT_PHOTO.test(typeOf(file, name)) && file.size <= photoMax(file, name)));

/* MAKING IT */

// A page just as large as the photo. JPGs go in as they are, so they lose nothing.
async function photoPage(to, file, name) {
  const type = typeOf(file, name);
  const put = (pic) => {
    const k = PDF_LONG / Math.max(pic.width, pic.height);
    to.addPage([pic.width * k, pic.height * k]).drawImage(pic, { x: 0, y: 0, width: pic.width * k, height: pic.height * k });
  };
  if (type === 'image/jpeg') {
    const way = Number(((tagsIn(await exifOf(file, name).catch(() => new Uint8Array()))[0x0112] || {}).value || [1])[0] || 1);
    if (way === 1) { try { put(await to.embedJpg(await file.arrayBuffer())); return; } catch (err) { /* an odd one: it is drawn anew below */ } }
  }
  const tiff = isTiff(file, name);
  const many = tiff ? (await developer.ask('pages', { file })).many : 1;
  for (let n = 0; n < many; n++) {
    const photo = tiff ? await oddPhoto(file, 0, true, n) : await openPhoto(file, name);
    if (!photo || !photo.width) throw new Error('no photo');
    const k = Math.min(1, PDF_PHOTO_SIDE / Math.max(photo.width, photo.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(photo.width * k));
    canvas.height = Math.max(1, Math.round(photo.height * k));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
    if (photo.close) photo.close();
    const as = (kind) => new Promise((resolve) => canvas.toBlob(resolve, kind, 0.92));
    const jpg = await as('image/jpeg');
    // Scans, drawings and screenshots are smaller and sharper without the tricks of JPG
    const png = type !== 'image/jpeg' && canvas.width * canvas.height < 12e6 ? await as('image/png') : null;
    const small = png && png.size <= jpg.size * 1.1;
    put(small ? await to.embedPng(await png.arrayBuffer()) : await to.embedJpg(await jpg.arrayBuffer()));
    canvas.width = canvas.height = 0;
  }
}

// Any of these files as a PDF of its own
async function pdfOf(file, name = file.name) {
  const { PDFDocument } = await pdfWriter();
  const no = (err, say) => Object.assign(err, { say: t(say, { file: name }) });
  if (!isPdf(file, name)) {
    const to = await PDFDocument.create();
    try { await photoPage(to, file, name); } catch (err) { throw err.say ? err : no(err, '{file} cannot be opened here'); }
    return to.save();
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  let doc;
  try { doc = await PDFDocument.load(bytes); } catch (err) { throw no(err, /encrypted/i.test(err.message) ? '{file} is protected and cannot be joined' : '{file} cannot be opened here'); }
  if (!doc.getPageCount()) throw no(new Error('empty'), '{file} cannot be opened here');
  return bytes;
}

// What was filled in becomes a part of the page, because there can only be one form in a file
async function pagesFor(to, bytes, which) {
  const { PDFDocument } = await pdfWriter();
  let from = await PDFDocument.load(bytes);
  try { if (from.getForm().getFields().length) from.getForm().flatten(); } catch (err) { from = await PDFDocument.load(bytes); }
  return to.copyPages(from, which || from.getPageIndices());
}

async function joinedPdf(files) {
  const { PDFDocument } = await pdfWriter();
  let to = null;                            // the first one stays whole, with its form and its bookmarks
  for (const { file, name } of files) {
    const bytes = await pdfOf(file, name);
    if (!to) to = await PDFDocument.load(bytes);
    else for (const page of await pagesFor(to, bytes)) to.addPage(page);
  }
  return to.save();
}

/* CHOOSING */

// `go` gets the chosen files in their order. `first`: the files that are chosen already.
function openJoin({ title, name, first = [], go }) {
  Object.assign(join, { list: [], picked: [], go, name, run: join.run + 1, busy: false });
  for (const x of myShares()) if (canJoin(x.file, x.name)) join.list.push({ file: x.file, name: x.name, thumb: x.thumb, uid: x.uid });
  for (const entry of first) { const x = join.list.find((y) => y.uid === entry.uid); if (x) join.picked.push(x); }
  $('join-title').textContent = t(title);
  $('join-text').textContent = t('Tap them in the order you want. Your files stay as they are.');
  openCard('join-overlay');
  drawJoin();
}

function closeJoin() {
  if (join.busy) return;
  join.run++;
  closeCard('join-overlay');
  join.list = join.picked = [];
}

function drawJoin() {
  const old = $('join-list').scrollTop;
  $('join-list').innerHTML = join.list.map((x, i) => {
    const at = join.picked.indexOf(x);
    const pic = goodThumb(x.thumb) ? `<img src="${x.thumb}" alt="">` : `<span>${isPdf(x.file, x.name) ? 'PDF' : escapeHtml(endingOf(x.name).slice(1, 5).toUpperCase())}</span>`;
    return `<button type="button" data-join="${i}" aria-pressed="${at >= 0}"><i>${pic}</i><b dir="auto">${escapeHtml(x.name)}</b><em>${at < 0 ? '' : at + 1}</em></button>`;
  }).join('');
  $('join-list').hidden = !join.list.length;
  $('join-list').scrollTop = old;
  $('btn-join-more').textContent = t('From this device');
  $('btn-join-no').textContent = t('Cancel');
  const n = join.picked.length;
  $('btn-join-go').textContent = join.busy ? t('One moment…') : n ? t(join.name, { n }) : t(join.name.replace(' {n}', ''));
  $('btn-join-go').disabled = join.busy || n < (join.name === 'Join {n}' ? 2 : 1);
  $('join-overlay').querySelector('.card').inert = join.busy;
}

function tapJoin(i) {
  const x = join.list[i];
  const at = join.picked.indexOf(x);
  if (at < 0) join.picked.push(x); else join.picked.splice(at, 1);
  drawJoin();
  const btn = $('join-list').children[i];
  if (btn) btn.focus({ preventScroll: true });
}

async function onJoinFiles(files) {
  const { run } = join;
  const good = files.filter((x) => canJoin(x, x.name));
  if (good.length < files.length) toast(t('Only PDFs and photos can be joined'), true);
  const added = good.map((file) => ({ file, name: file.name, thumb: '' }));
  join.list.push(...added);
  join.picked.push(...added);
  drawJoin();
  $('join-list').scrollTop = 1e6;
  for (const x of added) {
    if (!isPdf(x.file, x.name)) x.thumb = await thumbData(x.file, x.name).catch(() => '');
    if (run !== join.run) return;
    drawJoin();
  }
}

async function goJoin() {
  const { picked, go } = join;
  if (join.busy || !picked.length) return;
  join.busy = true;
  drawJoin();
  try {
    await go(picked);
    join.busy = false;
    closeJoin();
  } catch (err) {
    join.busy = false;
    drawJoin();
    toast(t(err.say || 'Something went wrong. The original is still there.'), true);
  }
}

// Several shared files become a new one, which opens so that the pages can be put in order
function joinShares(first) {
  openJoin({
    title: 'Join into one PDF', name: 'Join {n}', first,
    go: async (files) => {
      const bytes = await joinedPdf(files);
      const names = myShares().map((x) => x.name);
      let name = `${t('Joined')}.pdf`;
      for (let n = 2; names.includes(name); n++) name = `${t('Joined')} ${n}.pdf`;
      Main.addFiles([new File([bytes], name, { type: 'application/pdf', lastModified: Date.now() })], true);
      const entry = myShares().find((x) => x.name === name);
      if (entry) openTool(entry).then(() => { if (tool.entry === entry) { tool.on.click('pages', $('tool')); syncTool(); } });
    },
  });
}
