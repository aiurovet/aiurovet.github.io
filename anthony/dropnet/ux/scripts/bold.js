/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// The bold look: large type, shapes that turn into each other, and strong colors. With "Glass" DropNet looks as it did before.

'use strict';

/* COLORS */

// From a color the way we see it (lightness 0-1, chroma, hue) to one that every browser and every check knows
function seenColor(l, c, h) {
  const a = h * Math.PI / 180;
  const linear = (k) => {
    const [x, y] = [c * k * Math.cos(a), c * k * Math.sin(a)];
    const [p, q, r] = [(l + 0.3963377774 * x + 0.2158037573 * y) ** 3, (l - 0.1055613458 * x - 0.0638541728 * y) ** 3, (l - 0.0894841775 * x - 1.291485548 * y) ** 3];
    return [4.0767416621 * p - 3.3077115913 * q + 0.2309699292 * r, -1.2684380046 * p + 2.6097574011 * q - 0.3413193965 * r, -0.0041960863 * p - 0.7034186147 * q + 1.707614701 * r];
  };
  let k = 1;
  while (k > 0 && linear(k).some((v) => v < -0.0005 || v > 1.0005)) k -= 0.04; // less strong, until a screen can show it
  return `rgb(${linear(Math.max(0, k)).map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055))).join(' ')})`;
}

// The hues of the accent colors are those of hsl(): this is where the eye sees them
function seenHue(hue) {
  const f = (n) => { const k = (n + hue / 30) % 12; const v = 0.45 - 0.27 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const [r, g, b] = [f(0), f(8), f(4)];
  const [l, m, s] = [Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)];
  return (Math.atan2(0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s) * 180 / Math.PI + 360) % 360;
}

const isBold = (s = state.settings) => s.style !== 'glass' && !s.easyRead;

// What changes in the palette. --bo-...: page, second and third color, and a dark field for the room code
function boldColors(accent, dark, black, power) {
  const h = seenHue(accent.hue);
  const much = (accent.chroma == null ? 1 : accent.chroma) * (power === 'calm' ? 0.45 : 1);
  const own = (l, c) => seenColor(l, c * much, h);
  const side = (l, c, by) => seenColor(l, c * (0.25 + 0.75 * much), (h + by + 360) % 360);
  const [T, Y] = [75, -62];
  const loud = power === 'loud';
  const set = (x) => ({
    '--surface': x.c, '--surface-container': x.c2, '--surface-container-high': x.c3, '--surface-container-highest': x.s,
    '--primary-container': x.s2, '--primary-container-hover': x.s, '--on-primary-container': x.n,
    '--secondary-container': x.s, '--on-secondary-container': x.n,
    '--tertiary-container': x.t, '--on-tertiary-container': x.u,
    '--on-surface': x.n, '--on-surface-variant': x.m, '--outline': x.l, '--outline-variant': x.l2, '--inverse-surface': x.n, '--inverse-on-surface': x.b,
    ...(x.p ? { '--primary': x.p, '--on-primary': x.o } : {}),
    '--bo-b': x.b, '--bo-p2': x.p2, '--bo-t2': x.t2, '--bo-y': x.y, '--bo-yu': x.yu, '--bo-field': x.field, '--bo-on-field': own(0.97, 0.03),
  });
  if (dark && loud) {
    return set({ b: black ? '#000' : own(0.24, 0.085), c: own(0.31, 0.1), c2: own(0.34, 0.1), c3: own(0.38, 0.105), s: own(0.43, 0.12), s2: own(0.41, 0.115), n: own(0.97, 0.025), m: own(0.85, 0.045), l: own(0.68, 0.07), l2: own(0.47, 0.08),
      p: side(0.86, 0.17, T), o: side(0.25, 0.08, T), p2: side(0.78, 0.17, T), t: own(0.9, 0.09), u: own(0.26, 0.09), t2: own(0.83, 0.11), y: side(0.9, 0.15, Y), yu: side(0.27, 0.075, Y), field: own(0.37, 0.115) });
  }
  if (dark) {
    return set({ b: black ? '#000' : own(0.18, 0.035), c: own(0.25, 0.045), c2: own(0.275, 0.05), c3: own(0.315, 0.06), s: own(0.37, 0.075), s2: own(0.35, 0.075), n: own(0.95, 0.025), m: own(0.79, 0.04), l: own(0.62, 0.05), l2: own(0.4, 0.05),
      p2: own(0.68, 0.15), t: side(0.8, 0.15, T), u: side(0.23, 0.07, T), t2: side(0.72, 0.145, T), y: side(0.87, 0.14, Y), yu: side(0.27, 0.075, Y), field: own(0.34, 0.085) });
  }
  if (loud) {
    return set({ b: own(0.44, 0.17), c: own(0.37, 0.14), c2: own(0.36, 0.135), c3: own(0.34, 0.13), s: own(0.31, 0.12), s2: own(0.32, 0.12), n: own(0.97, 0.03), m: own(0.89, 0.05), l: own(0.72, 0.08), l2: own(0.5, 0.1),
      p: side(0.86, 0.17, T), o: side(0.25, 0.08, T), p2: side(0.79, 0.17, T), t: own(0.94, 0.06), u: own(0.28, 0.1), t2: own(0.87, 0.09), y: side(0.9, 0.15, Y), yu: side(0.27, 0.075, Y), field: own(0.31, 0.12) });
  }
  return set({ b: own(0.94, 0.045), c: own(0.985, 0.014), c2: own(0.965, 0.024), c3: own(0.925, 0.045), s: own(0.87, 0.082), s2: own(0.89, 0.08), n: own(0.24, 0.07), m: own(0.4, 0.05), l: own(0.6, 0.06), l2: own(0.85, 0.045),
    p2: own(0.51, 0.15), t: side(0.83, 0.125, T), u: side(0.25, 0.08, T), t2: side(0.89, 0.1, T), y: side(0.88, 0.125, Y), yu: side(0.27, 0.075, Y), field: own(0.36, 0.115) });
}

/* YOUR SHAPE */

const MY_SHAPES = { cookie: 'Cookie', clover: 'Clover', flower: 'Flower', star: 'Star', circle: 'Circle' };

function applyBold(bold) {
  const { dataset, style } = document.documentElement;
  const s = state.settings;
  dataset.bold = bold ? 'on' : 'off';
  dataset.style = bold ? s.style : 'glass';
  dataset.photoShapes = s.photoShapes ? 'on' : 'off';
  style.setProperty('--my-shape', `var(--round-${s.shape}, circle(48%))`);
  followTitle();
  lookChanged();
}

function renderBold() {
  const s = state.settings;
  const box = $('shape-row');
  if (!box.children.length) {
    for (const id of Object.keys(MY_SHAPES)) {
      const btn = document.createElement('button');
      btn.dataset.shape = id;
      btn.innerHTML = '<i></i>';
      btn.firstChild.style.clipPath = `var(--round-${id})`;
      btn.onclick = () => Main.onClickSetting('shape', id);
      box.append(btn);
    }
  }
  for (const btn of box.children) {
    btn.setAttribute('aria-pressed', String(btn.dataset.shape === s.shape));
    btn.setAttribute('aria-label', t(MY_SHAPES[btn.dataset.shape]));
  }
  $('style-seg').children[0].textContent = I18N.current === 'en' ? 'Bold' : t('Bold style'); // in Word "Bold" is another word
  renderMe();
  requestAnimationFrame(fillRanges);
  $('bold-more').hidden = s.style === 'glass';
  $('bold-easy').hidden = !(s.easyRead && s.style !== 'glass');
  $('set-photoshapes').checked = s.photoShapes;
}

/* TITLES. Large on the page; as soon as they are scrolled away, the bar at the top takes them over. */

function followTitle() {
  const title = [...document.querySelectorAll('.bold-title')].find((x) => x.offsetHeight);
  const up = isBold() && !!title && window.scrollY < 64;
  document.documentElement.dataset.titled = up ? 'on' : 'off';
  if (title && isBold()) {
    const k = Math.min(1, Math.max(0, window.scrollY / 74));
    title.style.transform = k ? `scale(${(1 - k * 0.4).toFixed(3)})` : '';
    title.style.opacity = k ? (1 - k).toFixed(3) : '';
  }
}

/* A CARD GROWS INTO ITS PAGE */

const grown = { box: null, color: '', radius: '', at: 0 };

// Called instead of sliding: false when the page was not opened with one of the two cards.
function growPage(name) {
  const from = grown;
  if (!isBold() || !from.box || performance.now() - from.at > 1200 || !['drop', 'pick', 'browse'].includes(name)) return false;
  const { box } = from;
  from.box = null;
  const el = document.createElement('div');
  el.className = 'bold-grow';
  el.style.background = from.color;
  document.body.append(el);
  // The layer has the size of the screen, and is cut down to the card. That moves without drawing anything again.
  const cut = `inset(${box.top}px ${innerWidth - box.right}px ${innerHeight - box.bottom}px ${box.left}px round ${from.radius})`;
  el.animate([{ clipPath: cut }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: 300, easing: 'cubic-bezier(0.3, 0, 0.1, 1)', fill: 'forwards' });
  el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 280, fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove());
  setTimeout(() => el.remove(), 1500);
  [...$('screen-' + name).children].filter((x) => !x.hidden && x.offsetHeight).slice(0, 7).forEach((x, i) => {
    x.animate([{ transform: `translateY(${34 + i * 12}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 460, delay: 210 + i * 26, easing: EASE_OUT, fill: 'backwards' });
  });
  return true;
}

function installBold() {
  installNaps();
  document.addEventListener('click', (e) => {
    const row = e.target.closest && e.target.closest('.file-row[data-uid]');
    if (row) Object.assign(lastTap, { uid: row.dataset.uid, share: row.dataset.share || '', at: performance.now() });
  }, true);
  window.addEventListener('scroll', followTitle, { passive: true });
  document.addEventListener('click', (e) => {
    const card = e.isTrusted && e.target.closest && e.target.closest('.action-card');
    if (!card) return;
    const look = getComputedStyle(card);
    Object.assign(grown, { box: card.getBoundingClientRect(), color: look.backgroundColor, radius: look.borderTopLeftRadius, at: performance.now() });
  }, true);
}

/* A FILE GROWS OUT OF ITS SHAPE until it fills the screen, and a photo goes back into it */

const lastTap = { uid: 0, share: '', at: 0 };

function shapeAt(x, y, size) { // the same points as roundShape(), but in pixels
  const r = SHAPES_ROUND[state.settings.shape] || SHAPES_ROUND.cookie;
  return `polygon(${Array.from({ length: SHAPE_POINTS }, (_, i) => { const a = i / SHAPE_POINTS * 2 * Math.PI; const d = r(a) * size / 2; return `${(x + d * Math.sin(a)).toFixed(1)}px ${(y - d * Math.cos(a)).toFixed(1)}px`; }).join(', ')})`;
}

function screenAt(w, h) {
  return `polygon(${Array.from({ length: SHAPE_POINTS }, (_, i) => { const a = i / SHAPE_POINTS * 2 * Math.PI; const [p, q] = [Math.sin(a), Math.cos(a)]; const k = Math.min(w / 2 / Math.max(1e-6, Math.abs(p)), h / 2 / Math.max(1e-6, Math.abs(q))); return `${(w / 2 + k * p).toFixed(1)}px ${(h / 2 - k * q).toFixed(1)}px`; }).join(', ')})`;
}

const iconOf = (uid, share) => [...document.querySelectorAll(`.file-row[data-uid="${uid}"]`)].filter((x) => !share || (x.dataset.share || '') === share).map((x) => x.querySelector('.file-icon')).find((x) => x && x.offsetWidth);

// The file whose picture was tapped last, or nothing when it is out of sight
function tappedIcon() {
  if (!isBold() || !motionOn() || performance.now() - lastTap.at > 1500) return null;
  const box = iconOf(lastTap.uid, lastTap.share)?.getBoundingClientRect();
  return box && box.bottom > 40 && box.top < innerHeight - 40 ? box : null;
}

function growFile(overlay, inner) {
  const box = tappedIcon();
  lastTap.at = 0;
  if (!box) return;
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  const how = { duration: 480, easing: 'cubic-bezier(0.25, 0.8, 0.2, 1)' };
  overlay.classList.add('is-growing');
  const end = () => overlay.classList.remove('is-growing');
  overlay.animate([{ clipPath: shapeAt(x, y, box.width) }, { clipPath: screenAt(innerWidth, innerHeight) }], how).finished.then(end, end);
  if (!inner) return;
  const to = inner.getBoundingClientRect();
  const small = Math.max(0.1, box.width / Math.max(box.width, Math.min(to.width, to.height)));
  inner.animate([{ transform: `translate(${x - to.left - to.width / 2}px, ${y - to.top - to.height / 2}px) scale(${small.toFixed(3)})` }, { transform: 'none' }], how);
}

// The preview is closed at once. What flies back is only a picture of the photo.
function shrinkPhoto() {
  const overlay = $('preview-overlay');
  const img = overlay.classList.contains('is-photo') && $('preview-body').querySelector('img');
  if (!img || !isBold() || !motionOn()) return;
  const to = iconOf(album.uid, '')?.getBoundingClientRect();
  const from = img.getBoundingClientRect();
  if (!to || !from.width || to.bottom < 0 || to.top > innerHeight) return;
  const fly = document.createElement('div');
  fly.className = 'bold-fly';
  fly.style.cssText = `height:${from.height}px;left:${from.left}px;top:${from.top}px;width:${from.width}px`;
  const copy = new Image();
  copy.src = iconOf(album.uid, '').querySelector('img')?.src || img.src;
  copy.alt = '';
  fly.append(copy);
  document.body.append(fly);
  const k = Math.max(to.width / from.width, to.height / from.height);
  const [cx, cy] = [from.width / 2, from.height / 2];
  const all = Math.max(from.width, from.height) * 1.6;
  fly.animate([{ clipPath: shapeAt(cx, cy, all), transform: 'none' }, { clipPath: shapeAt(cx, cy, to.width / k), transform: `translate(${to.left + to.width / 2 - from.left - cx}px, ${to.top + to.height / 2 - from.top - cy}px) scale(${k})` }], { duration: 340, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' }).finished.then(() => fly.remove(), () => fly.remove());
  setTimeout(() => fly.remove(), 1200);
}

/* SLEEPY when there is nothing to do. It wakes up as soon as something comes. */

const NAP = '<span class="nap-face"><svg viewBox="0 0 60 60"><path class="nap-shut" d="M15 27q5 6 10 0M35 27q5 6 10 0"/><g class="nap-open"><circle cx="20" cy="26" r="4.2"/><circle cx="40" cy="26" r="4.2"/></g><path class="nap-mouth" d="M25 38q5 4 10 0"/><path class="nap-smile" d="M21 36q9 11 18 0"/></svg></span><i>z</i><i>z</i><i>z</i>';

function installNaps() {
  for (const id of ['drop-empty', 'rx-empty', 'chat-empty', 'browse-status']) {
    const text = $(id);
    const nap = document.createElement('div');
    nap.className = 'nap';
    nap.setAttribute('aria-hidden', 'true');
    nap.innerHTML = NAP;
    text.before(nap);
    let box = null;
    const seen = () => { box = nap.offsetWidth ? nap.getBoundingClientRect() : null; };
    new MutationObserver(() => {
      if (nap.offsetWidth) { requestAnimationFrame(seen); return; }
      if (!box || !isBold() || !motionOn() || document.hidden || !text.parentElement.offsetWidth) { box = null; return; }
      const up = nap.cloneNode(true);
      up.classList.add('is-awake');
      up.style.cssText = `height:${box.height}px;left:${box.left}px;top:${box.top}px;width:${box.width}px`;
      box = null;
      document.body.append(up);
      up.animate([{ transform: 'none' }, { transform: 'translateY(-34px) rotate(-8deg) scale(1.08)', offset: 0.35 }, { transform: 'none', opacity: 1, offset: 0.7 }, { transform: 'scale(0.4)', opacity: 0 }], { duration: 760, easing: 'ease-out' }).finished.then(() => up.remove(), () => up.remove());
      setTimeout(() => up.remove(), 2500);
    }).observe(text, { attributes: true, attributeFilter: ['hidden', 'class'] });
    window.addEventListener('scroll', seen, { passive: true });
  }
}
