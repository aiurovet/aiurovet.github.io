/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changing a photo: light, color, filters, crop, turn and draw. See ux/scripts/tools.js

'use strict';

fileTools.photo = (() => {
  const FILTERS = [
    ['Real', null],
    ['Mono', [0.3, 0.59, 0.11, 0.3, 0.59, 0.11, 0.3, 0.59, 0.11]],
    ['Old', [0.42, 0.7, 0.18, 0.34, 0.62, 0.16, 0.26, 0.5, 0.14]],
    ['Pop', [1.32, -0.2, -0.06, -0.14, 1.3, -0.1, -0.12, -0.22, 1.4]],
    ['Night', [0.72, 0.06, 0.06, 0.04, 0.82, 0.14, 0.12, 0.24, 1.12]],
  ];
  const PENS = ['#ffffff', '#ffd36b', '#ff5a7d', '#4fd6c0', '#12032c'];
  const SLIDERS = { light: 'Brightness', contrast: 'Contrast', color: 'Color', warm: 'Warmth' };
  const PIXELS = Math.min(24e6, PHOTO_PIXELS); // more would make a phone wait
  const LEAST = 0.06;

  // `box` is the part that is kept, as the photo is turned now. `ink` is in parts of the photo as it came.
  const fresh = () => ({ light: 50, contrast: 50, color: 50, warm: 50, filter: 0, turn: 0, flip: false, ink: [], box: { x: 0, y: 0, w: 1, h: 1 } });
  let source = null;
  let type = '';
  let name = '';
  let st = fresh();
  let mode = 'light';
  let pen = PENS[1];
  let drawing = null;
  let moving = null;
  let sliding = false;
  let frame = 0;
  const history = new ToolHistory(() => st, (x) => { st = x; show(); });

  const stage = () => $('tl-photo');
  const canvas = () => $('tl-canvas');
  const whole = { x: 0, y: 0, w: 1, h: 1 };
  const shownBox = () => (mode === 'crop' ? whole : st.box);

  const toView = ([x, y]) => {
    const [u, v] = [[x, y], [1 - y, x], [1 - x, 1 - y], [y, 1 - x]][st.turn];
    return [st.flip ? 1 - u : u, v];
  };
  const toSource = (u, v) => {
    if (st.flip) u = 1 - u;
    return [[u, v], [v, 1 - u], [1 - u, 1 - v], [1 - v, u]][st.turn];
  };

  // Light, contrast, color, warmth and the filter
  function tint(ctx, w, h, o) {
    const m = FILTERS[o.filter][1];
    const light = 1 + (o.light - 50) * 0.014;
    const contrast = 0.4 + o.contrast * 0.012;
    const color = o.color / 50;
    const warm = (o.warm - 50) * 0.9;
    if (!m && light === 1 && contrast === 1 && color === 1 && !warm) return;
    const image = ctx.getImageData(0, 0, w, h);
    const { data } = image;
    for (let i = 0; i < data.length; i += 4) {
      let r = data[i];
      let g = data[i + 1];
      let b = data[i + 2];
      if (m) [r, g, b] = [r * m[0] + g * m[1] + b * m[2], r * m[3] + g * m[4] + b * m[5], r * m[6] + g * m[7] + b * m[8]];
      r = (r * light - 128) * contrast + 128 + warm;
      g = (g * light - 128) * contrast + 128;
      b = (b * light - 128) * contrast + 128 - warm;
      const grey = r * 0.3 + g * 0.59 + b * 0.11;
      data[i] = grey + (r - grey) * color;
      data[i + 1] = grey + (g - grey) * color;
      data[i + 2] = grey + (b - grey) * color;
    }
    ctx.putImageData(image, 0, 0);
  }

  // The part `box` of the photo on `c`. `k` is the scale: 1 is as large as the photo itself.
  function paint(c, k, o, box, ink = true) {
    const [W, H] = (o.turn % 2 ? [source.height, source.width] : [source.width, source.height]).map((x) => x * k);
    c.width = Math.max(1, Math.round(W * box.w));
    c.height = Math.max(1, Math.round(H * box.h));
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(W / 2 - box.x * W, H / 2 - box.y * H);
    if (o.flip) ctx.scale(-1, 1);
    ctx.rotate(o.turn * Math.PI / 2);
    ctx.drawImage(source, -source.width * k / 2, -source.height * k / 2, source.width * k, source.height * k);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    tint(ctx, c.width, c.height, o);
    if (!ink) return;
    ctx.lineCap = ctx.lineJoin = 'round';
    for (const line of o.ink) {
      ctx.strokeStyle = line.color;
      ctx.lineWidth = Math.min(W, H) * line.width;
      ctx.beginPath();
      line.points.forEach((p, i) => {
        const [x, y] = toView(p);
        ctx[i ? 'lineTo' : 'moveTo']((x - box.x) * W, (y - box.y) * H);
        if (line.points.length === 1) ctx.lineTo((x - box.x) * W + 0.1, (y - box.y) * H);
      });
      ctx.stroke();
    }
  }

  function show() {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!canvas() || !source) return;
      const box = shownBox();
      const [W, H] = (st.turn % 2 ? [source.height, source.width] : [source.width, source.height]);
      const room = stage().getBoundingClientRect();
      const pad = mode === 'crop' ? 20 : 0;
      const fit = Math.min((room.width - pad) / (W * box.w), (room.height - pad) / (H * box.h));
      const sharp = Math.min(2, devicePixelRatio || 1);
      paint(canvas(), Math.min(1, fit * sharp, 1400 / Math.max(W * box.w, H * box.h)), st, box);
      const holder = $('tl-holder');
      holder.style.width = W * box.w * fit + 'px';
      holder.style.height = H * box.h * fit + 'px';
      placeBox();
    });
  }

  function placeBox() {
    const el = $('tl-crop');
    el.hidden = mode !== 'crop';
    for (const [k, v] of [['left', 'x'], ['top', 'y'], ['width', 'w'], ['height', 'h']]) el.style[k] = st.box[v] * 100 + '%';
  }

  function paintFilters() {
    const k = 150 / Math.min(source.width, source.height);
    $('tool').querySelectorAll('[data-filter] canvas').forEach((c, i) => paint(c, Math.min(1, k), { ...fresh(), filter: i }, whole, false));
  }

  // What is under the photo: a slider, the pens or the shapes to crop to
  function options() {
    const box = $('tl-options');
    if (mode === 'draw') box.innerHTML = `<div class="tl-pens">${PENS.map((c, i) => `<button type="button" data-pen="${c}" aria-label="${escapeHtml(t('Pen'))} ${i + 1}" style="background: ${c}"></button>`).join('')}</div>`;
    else if (mode === 'crop') box.innerHTML = `<div class="tl-bar has-words is-low">${[['0', 'Free'], ['1', '1:1'], [String(4 / 3), '4:3'], [String(16 / 9), '16:9']].map(([r, x]) => `<button type="button" data-shape="${r}">${escapeHtml(x === 'Free' ? t(x) : x)}</button>`).join('')}</div>`;
    else box.innerHTML = tlRange('tl-slide', st[mode], SLIDERS[mode]);
    canvas().style.cursor = mode === 'draw' ? 'crosshair' : '';
    canvas().style.touchAction = mode === 'draw' ? 'none' : '';
  }

  function shape(ratio) {
    history.push();
    if (!ratio) { st.box = { ...whole }; show(); return; }
    const [W, H] = st.turn % 2 ? [source.height, source.width] : [source.width, source.height];
    const r = (W < H ? 1 / ratio : ratio) * H / W;
    const w = Math.min(1, r);
    st.box = { x: (1 - w) / 2, y: (1 - w / r) / 2, w, h: w / r };
    show();
  }

  const between = (x, low, high) => Math.min(high, Math.max(low, x));

  function moveBox(from, corner, dx, dy) {
    if (!corner) { st.box = { ...from, x: between(from.x + dx, 0, 1 - from.w), y: between(from.y + dy, 0, 1 - from.h) }; return; }
    let { x, y } = from;
    let x2 = x + from.w;
    let y2 = y + from.h;
    if (corner.includes('w')) x = between(x + dx, 0, x2 - LEAST); else x2 = between(x2 + dx, x + LEAST, 1);
    if (corner.includes('n')) y = between(y + dy, 0, y2 - LEAST); else y2 = between(y2 + dy, y + LEAST, 1);
    st.box = { x, y, w: x2 - x, h: y2 - y };
  }

  function mount() {
    paintFilters();
    options();
    show();
    const c = canvas();
    const at = (e) => {
      const r = c.getBoundingClientRect();
      const box = shownBox();
      return toSource(box.x + (e.clientX - r.left) / r.width * box.w, box.y + (e.clientY - r.top) / r.height * box.h);
    };
    c.addEventListener('pointerdown', (e) => {
      if (mode !== 'draw' || e.button) return;
      c.setPointerCapture(e.pointerId);
      history.push();
      drawing = { color: pen, width: { thin: 0.012, normal: 0.024, thick: 0.05 }[toolSetting('photo', 'pen')] * Math.max(st.box.w, st.box.h), points: [at(e)] };
      st.ink.push(drawing);
      show();
      syncTool();
    });
    c.addEventListener('pointermove', (e) => {
      if (!drawing) return;
      const all = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const x of all.length ? all : [e]) drawing.points.push(at(x));
      show();
    });
    for (const x of ['pointerup', 'pointercancel']) c.addEventListener(x, () => { drawing = null; });
    const box = $('tl-crop');
    box.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      e.preventDefault();
      box.setPointerCapture(e.pointerId);
      history.push();
      moving = { from: { ...st.box }, corner: e.target.dataset.corner || '', x: e.clientX, y: e.clientY };
      syncTool();
    });
    box.addEventListener('pointermove', (e) => {
      if (!moving) return;
      const r = c.getBoundingClientRect();
      moveBox(moving.from, moving.corner, (e.clientX - moving.x) / r.width, (e.clientY - moving.y) / r.height);
      placeBox();
    });
    for (const x of ['pointerup', 'pointercancel']) box.addEventListener(x, () => { moving = null; });
    box.addEventListener('keydown', (e) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!way) return;
      e.preventDefault();
      history.push();
      moveBox({ ...st.box }, e.target.dataset.corner || '', way[0] * 0.02, way[1] * 0.02);
      placeBox();
      syncTool();
    });
  }

  return {
    history,
    settings: [{ key: 'quality', name: 'Saved photo', was: 'normal', list: [['small', 'Small file'], ['normal', 'Normal'], ['best', 'Best']] }, { key: 'pen', name: 'Pen', was: 'normal', list: [['thin', 'Thin'], ['normal', 'Normal'], ['thick', 'Thick']] }],
    tour: [
      ['.tl-filters', 'Tap a look for your photo.'],
      ['.tl-side > .tl-bar', 'Pick light, color, draw or crop, then use what comes up above.'],
      ['[data-act="turn"]', 'Turn the photo here, or mirror it with the button beside it.'],
    ],
    colors: () => { const seed = seedOf(source); return playerColors(seed.weak ? accentSeed() : seed, 'dark'); },

    async open(blob, fileName) {
      const photo = await openPhoto(blob, fileName);
      if (!photo || !photo.width) throw Object.assign(new Error('photo'), { say: 'This photo cannot be opened here' });
      const k = Math.min(1, Math.sqrt(PIXELS / (photo.width * photo.height)));
      source = document.createElement('canvas');
      source.width = Math.round(photo.width * k);
      source.height = Math.round(photo.height * k);
      const ctx = source.getContext('2d');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(photo, 0, 0, source.width, source.height);
      if (photo.close) photo.close();
      name = fileName;
      type = typeOf(blob, fileName);
      st = fresh();
      mode = 'light';
      history.clear();
    },

    html: () => `<div class="tl-view" id="tl-photo"><div id="tl-holder" class="tl-holder"><canvas id="tl-canvas" role="img" aria-label="${escapeHtml(name)}"></canvas><div id="tl-crop" class="tl-crop" tabindex="0" role="group" aria-label="${escapeHtml(t('Crop'))}" hidden>${['nw', 'ne', 'sw', 'se'].map((c) => `<i data-corner="${c}" class="is-${c}"></i>`).join('')}</div></div></div>
      <div class="tl-side"><div class="tl-filters">${FILTERS.map(([x], i) => `<button type="button" data-filter="${i}" aria-label="${escapeHtml(t(x))}" title="${escapeHtml(t(x))}"><canvas></canvas><span>${escapeHtml(t(x))}</span></button>`).join('')}</div>
      <div id="tl-options" class="tl-options"></div>
      ${tlBar([...Object.entries(SLIDERS), ['draw', 'Draw'], ['crop', 'Crop']])}
      ${tlFoot('Save', tlBtn('turn', 'Turn') + tlBtn('flip', 'Mirror'))}</div>`,
    mount,
    resize: show,

    sync() {
      const all = (what, on) => $('tool').querySelectorAll(`[data-${what}]`).forEach((b) => b.setAttribute('aria-pressed', on(b.dataset[what])));
      all('filter', (x) => Number(x) === st.filter);
      all('pen', (x) => x === pen);
      const slide = $('tl-slide');
      if (slide && !sliding) setRange(slide, st[mode]);
    },
    isOn: (act) => (act in SLIDERS || act === 'draw' || act === 'crop' ? mode === act : act === 'turn' ? st.turn > 0 : act === 'flip' ? st.flip : undefined),

    input(el) {
      if (el.id !== 'tl-slide') return;
      if (!sliding) { history.push(); sliding = true; }
      st[mode] = Math.abs(el.value - 50) < 3 ? 50 : Number(el.value); // the middle is easy to find again
      show();
    },
    change() { sliding = false; },

    click(act, btn) {
      if (btn.dataset.filter) { history.push(); st.filter = Number(btn.dataset.filter); show(); return; }
      if (btn.dataset.pen) { pen = btn.dataset.pen; return; }
      if (btn.dataset.shape) { shape(Number(btn.dataset.shape)); return; }
      if (act === 'turn') {
        history.push();
        const { x, y, w, h } = st.box;
        st.turn = (st.turn + (st.flip ? 3 : 1)) % 4;
        st.box = { x: 1 - y - h, y: x, w: h, h: w };
        show();
      } else if (act === 'flip') {
        history.push();
        st.flip = !st.flip;
        st.box.x = 1 - st.box.x - st.box.w;
        show();
      } else if (act) { mode = act; options(); show(); }
    },

    async save() {
      const c = document.createElement('canvas');
      paint(c, 1, st, st.box);
      const to = type === 'image/png' || type === 'image/webp' ? type : seeThrough(c) ? 'image/png' : 'image/jpeg';
      const blob = await new Promise((resolve) => c.toBlob(resolve, to, { small: 0.75, normal: 0.93, best: 0.98 }[toolSetting('photo', 'quality')]));
      c.width = c.height = 0;
      if (!blob || !blob.size) return null;
      const ending = { 'image/png': '.png', 'image/webp': '.webp', 'image/jpeg': '.jpg' }[blob.type];
      return new File([blob], 'photo' + (blob.type === type ? endingOf(name) || ending : ending), { type: blob.type, lastModified: Date.now() });
    },
    leave() { source = null; history.clear(); },
    state: () => st,
  };
})();
