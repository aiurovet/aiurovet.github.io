/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Photoshop files: shows their layers, turns them on and off and saves the picture. See ux/scripts/tools.js

'use strict';

fileTools.layers = (() => {
  const SIDE = 1500;                        // points on the screen are enough while looking
  const FOLD = 30;                          // with more layers the groups start closed
  const KINDS = { group: 'folder', text: 'head', change: 'contrast', fill: 'fill', pattern: 'fill', smart: 'pic', picture: 'pic' };
  let helper = null;
  let doc = null;                           // { w, h, list, saved, canWrite, … }
  let st = { off: [], thick: {} };          // the numbers of the layers that are off, and how solid others are now
  let first = '';
  let pick = -1;
  let alone = null;                         // what was off before only one was shown
  let shut = new Set();
  let run = 0;
  let sliding = false;
  let drawing = false;
  let again = false;
  const history = new ToolHistory(() => st, (x) => { st = x; alone = null; show(); });

  const sorry = (say) => Object.assign(new Error(say), { say });
  const byId = (i) => doc.list.find((x) => x.i === i);
  const isOff = (i) => st.off.includes(i);
  const asText = () => JSON.stringify([[...st.off].sort((a, b) => a - b), Object.entries(st.thick).filter(([i, v]) => byId(Number(i)).opacity !== v)]);
  const same = () => asText() === first;
  const thickOf = (x) => (st.thick[x.i] === undefined ? x.opacity : st.thick[x.i]);
  const upOf = (x) => { const all = []; for (let y = byId(x.up); y; y = byId(y.up)) all.push(y); return all; };

  // Some things can only be drawn by Photoshop. They are in the picture it saved, but not in one that is put together here.
  const missing = () => !same() && doc.list.some((x) => x.lack && !isOff(x.i) && !upOf(x).some((y) => isOff(y.i)));

  // As large as there is room for
  function fit() {
    const [box, c] = [$('ly-view'), $('ly-canvas')];
    if (!box || !c) return;
    c.style.display = 'none';
    const k = Math.min(box.clientWidth / doc.w, box.clientHeight / doc.h);
    Object.assign(c.style, { display: '', width: Math.max(1, Math.round(doc.w * k)) + 'px', height: Math.max(1, Math.round(doc.h * k)) + 'px' });
  }

  // One drawing at a time. What was asked for meanwhile is drawn once after it.
  async function show() {
    if (drawing) { again = true; return; }
    drawing = true;
    const mine = run;
    do {
      again = false;
      const answer = await helper.ask('show', { ...st, same: same() }).catch(() => null);
      if (mine !== run || !$('ly-canvas')) return;
      if (answer) {
        const c = $('ly-canvas');
        c.width = answer.bitmap.width;
        c.height = answer.bitmap.height;
        c.getContext('2d').drawImage(answer.bitmap, 0, 0);
        answer.bitmap.close();
        fit();
      } else toast(t('Something went wrong. The original is still there.'), true);
    } while (again);
    drawing = false;
    if ($('ly-note') && $('ly-note').hidden === missing()) { $('ly-note').hidden = !missing(); fit(); }
  }

  const shown = () => doc.list.filter((x) => !upOf(x).some((y) => shut.has(y.i)));

  function rows() {
    const box = $('ly-list');
    const at = box.scrollTop;
    box.innerHTML = shown().map((x) => `<div class="ly-row" data-i="${x.i}" style="--deep: ${Math.min(5, x.deep)}">
      ${x.kind === 'group' ? `<button type="button" class="ly-fold" data-fold="${x.i}" aria-expanded="${!shut.has(x.i)}" aria-label="${escapeHtml(t('Open the group'))}">${tlIcon('next')}</button>` : ''}
      <button type="button" class="ly-name" data-layer="${x.i}"><span class="ly-pic"><canvas></canvas>${tlIcon(KINDS[x.kind])}</span><span dir="auto">${escapeHtml(x.name || t('Layer'))}</span></button>
      <button type="button" class="ly-eye" data-eye="${x.i}" aria-label="${escapeHtml(t('Show this layer'))}">${tlIcon('eye')}</button></div>`).join('') || `<p class="ly-none">${escapeHtml(t('This file has only one picture and no layers.'))}</p>`;
    box.scrollTop = at;
    const rowsNow = new IntersectionObserver((all) => { for (const one of all) if (one.isIntersecting) { rowsNow.unobserve(one.target); little(one.target); } }, { root: box, rootMargin: '200px' });
    for (const row of box.querySelectorAll('.ly-row')) rowsNow.observe(row);
  }

  // The little picture of a layer, only when its row can be seen
  const littles = new Map();
  async function little(row) {
    const i = Number(row.dataset.i);
    const mine = run;
    if (byId(i).kind === 'change') return;
    if (!littles.has(i)) littles.set(i, helper.ask('layer', { i, side: 90 }).catch(() => ({ none: true })));
    const { bitmap } = await littles.get(i);
    if (!bitmap || mine !== run || !row.isConnected) return;
    const c = row.querySelector('canvas');
    const k = Math.min(1, 88 / Math.max(bitmap.width, bitmap.height));
    c.width = Math.max(1, Math.round(bitmap.width * k));
    c.height = Math.max(1, Math.round(bitmap.height * k));
    c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height);
    row.classList.add('has-pic');
  }

  // Only this layer, with what it is in and what is in it
  function only() {
    if (alone) { history.push(); st = { ...st, off: alone }; alone = null; show(); return; }
    const x = byId(pick);
    const keep = new Set([x.i, ...upOf(x).map((y) => y.i)]);
    for (const y of doc.list) if (upOf(y).includes(x) && !isOff(y.i)) keep.add(y.i);
    if (x.clip) { const mates = doc.list.filter((y) => y.up === x.up); const base = mates.slice(mates.indexOf(x)).find((y) => !y.clip); if (base) keep.add(base.i); }
    history.push();
    const was = st.off;
    st = { ...st, off: doc.list.filter((y) => !keep.has(y.i)).map((y) => y.i) };
    alone = was;
    show();
  }

  async function saveLayer() {
    const x = byId(pick);
    const answer = await helper.ask('layer', { i: pick }).catch(() => null);
    if (!answer || !answer.bitmap) { toast(t('There is no picture in this layer'), true); return; }
    const c = document.createElement('canvas');
    c.width = answer.bitmap.width;
    c.height = answer.bitmap.height;
    c.getContext('2d').drawImage(answer.bitmap, 0, 0);
    const blob = await new Promise((resolve) => c.toBlob(resolve, 'image/png'));
    if (blob) saveCopy(blob, (x.name || t('Layer')).replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) + '.png');
  }

  return {
    history,
    settings: [{ key: 'as', name: 'Save as', was: 'psd', list: [['psd', 'Photoshop'], ['png', 'PNG'], ['jpg', 'JPG']] }],
    tour: [
      ['.ly-eye', 'The eye turns a layer on or off.'],
      ['.ly-name', 'Tap a layer to choose it. Then you can make it see-through or save it as a picture.'],
      ['[data-act="only"]', 'Shows only the layer you chose. Tap again to see all.'],
    ],
    colors: () => playerColors({ h: 255, c: 0.13, h2: 330 }, 'dark'),

    async open(blob) {
      if (helper) helper.stop();
      helper = photoHelper();
      run++;
      littles.clear();
      try { doc = await helper.ask('open', { file: blob, side: SIDE }); } catch (err) {
        helper.stop();
        throw err.message === 'too large' ? sorry('This picture is too large to open here') : sorry('This file cannot be opened here');
      }
      st = { off: doc.list.filter((x) => x.hidden).map((x) => x.i), thick: {} };
      first = asText();
      pick = doc.list.length ? doc.list[0].i : -1;
      alone = null;
      drawing = false;
      shut = new Set(doc.list.length > FOLD ? doc.list.filter((x) => x.kind === 'group').map((x) => x.i) : []);
      history.clear();
    },

    html: () => `<div class="tl-view is-layers"><div class="ly-view" id="ly-view"><canvas id="ly-canvas" role="img" aria-label="${escapeHtml(tool.name)}"></canvas></div><p class="ly-note" id="ly-note" hidden>${escapeHtml(t('Some effects are only shown by Photoshop.'))}</p></div>
      <div class="tl-side"><div class="ly-list" id="ly-list"></div>
      ${doc.list.length ? `<div class="bk-way">${tlRange('ly-thick', 100, 'How solid')}<b id="ly-much" dir="ltr"></b></div>${tlWords([['only', 'Only this one', 'eye'], ['out', 'Save this layer', 'save']])}` : ''}${tlFoot()}</div>`,

    mount() { rows(); show(); },
    resize: fit,

    sync() {
      for (const row of $('ly-list').querySelectorAll('.ly-row')) {
        const x = byId(Number(row.dataset.i));
        const off = isOff(x.i);
        row.classList.toggle('is-off', off || upOf(x).some((y) => isOff(y.i)));
        row.querySelector('.ly-name').setAttribute('aria-pressed', x.i === pick);
        const eye = row.querySelector('.ly-eye');
        eye.setAttribute('aria-pressed', !off);
        eye.querySelector('path').setAttribute('d', TOOL_ICONS[off ? 'eyeoff' : 'eye'][0]);
      }
      const x = byId(pick);
      if (x) for (const act of ['only', 'out']) $('tool').querySelector(`[data-act="${act}"]`).disabled = x.kind === 'change' && !alone;
      if (x && !sliding) { setRange($('ly-thick'), Math.round(thickOf(x) / 2.55)); $('ly-much').textContent = Math.round(thickOf(x) / 2.55) + '%'; }
    },
    isOn: (act) => (act === 'only' ? !!alone : undefined),

    click(act, btn) {
      const { layer, eye, fold } = btn.dataset;
      if (fold !== undefined) { const i = Number(fold); if (!shut.delete(i)) shut.add(i); rows(); $('ly-list').querySelector(`[data-fold="${i}"]`).focus({ preventScroll: true }); return; }
      if (layer !== undefined) { pick = Number(layer); return; }
      if (eye !== undefined) { const i = Number(eye); history.push(); st = { ...st, off: isOff(i) ? st.off.filter((x) => x !== i) : [...st.off, i] }; alone = null; pick = i; show(); return; }
      if (act === 'only') only();
      if (act === 'out') saveLayer();
    },
    input(el) {
      if (el.id !== 'ly-thick') return;
      if (!sliding) { history.push(); sliding = true; }
      st = { ...st, thick: { ...st.thick, [pick]: Math.round(el.value * 2.55) } };
      $('ly-much').textContent = el.value + '%';
      show();
    },
    change(el) { if (el.id === 'ly-thick') sliding = false; },

    async save() {
      let as = toolSetting('layers', 'as');
      if (as === 'psd' && !doc.canWrite) as = 'png';
      const ask = { ...st, same: same() };
      if (as === 'psd') {
        const { blob } = await helper.ask('write', ask);
        return new File([blob], 'file' + (endingOf(tool.name) || '.psd'), { type: PSD_TYPE, lastModified: Date.now() });
      }
      const { bitmap } = await helper.ask('show', { ...ask, step: 1 });
      const c = document.createElement('canvas');
      c.width = bitmap.width;
      c.height = bitmap.height;
      const ctx = c.getContext('2d');
      if (as === 'jpg') { ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height); }
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      const blob = await new Promise((resolve) => c.toBlob(resolve, as === 'jpg' ? 'image/jpeg' : 'image/png', 0.94));
      c.width = c.height = 0;
      return blob && new File([blob], 'file.' + as, { type: blob.type, lastModified: Date.now() });
    },

    leave() {
      run++;
      if (helper) helper.stop();
      helper = null;
      littles.clear();
      history.clear();
    },
    state: () => ({ ...st, pick, alone: !!alone, missing: !!doc && missing(), same: same(), drawing, rows: shown().length, doc: { w: doc.w, h: doc.h, kind: doc.kind, depth: doc.depth, layers: doc.list.length, canWrite: doc.canWrite, names: doc.list.map((x) => x.name) } }),
  };
})();
