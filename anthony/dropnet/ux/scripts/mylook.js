/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Saved looks, a surprise, dark at night, easy to read, and how fast things move.

'use strict';

/* WHAT A LOOK IS */

const LOOKS_MAX = 6;
const LOOK_PICS_KEY = 'dropnet-look-pictures';
// What each one may be: a list, [from, to] for numbers, or true for on and off
const LOOK_RULES = {
  style: { list: ['bold', 'both', 'glass'] }, power: { list: ['calm', 'vivid', 'loud'] }, shape: { list: ['cookie', 'clover', 'flower', 'star', 'circle'] }, photoShapes: {},
  theme: { list: ['system', 'light', 'dark', 'night'] }, nightFrom: { to: 1439 }, nightTo: { to: 1439 }, trueBlack: {},
  accent: { list: ACCENTS.map((x) => x.id) }, accentSource: { list: ['manual', 'device', 'wallpaper', 'own'] }, customAccentHue: { to: 360 }, ownHue: { to: 359 }, ownStrength: { to: 100 },
  codeFont: { list: CODE_FONTS }, codeColor: { list: CODE_COLORS }, codeTiles: {},
  wallpaper: { list: ['none', ...Object.keys(WALLPAPERS), 'custom'] }, wallBlur: { to: 100 }, wallDim: { to: 100 },
  font: { list: Object.keys(FONT_FAMILIES) }, corners: { list: ['natural', 'full', 'sharp'] }, glass: { list: ['off', 'soft', 'deep', 'ultra'] },
  blobs: {}, flowSpeed: { list: Object.keys(FLOW_SPEEDS) }, glow: { list: Object.keys(GLOW_LEVELS) }, bounce: {}, speed: { list: ['calm', 'normal', 'quick'] },
};
const looks = { pics: {}, before: null };   // `before`: the look to go back to

const fitsLook = (key, v) => {
  const rule = LOOK_RULES[key];
  return rule.list ? rule.list.includes(v) : rule.to ? Number.isFinite(v) && v >= 0 && v <= rule.to : typeof v === 'boolean';
};
const cleanLook = (from) => Object.fromEntries(Object.keys(LOOK_RULES).map((k) => [k, from && fitsLook(k, from[k]) ? from[k] : DEFAULT_SETTINGS[k]]));

// A backup can come from anywhere, so nothing is taken as it is.
function cleanMyLook(s) {
  for (const k of ['style', 'power', 'shape', 'photoShapes', 'theme', 'nightFrom', 'nightTo', 'trueBlack', 'wallBlur', 'wallDim', 'speed', 'font', 'corners', 'blobs']) if (!fitsLook(k, s[k])) s[k] = DEFAULT_SETTINGS[k];
  s.easyRead = s.easyRead === true;
  s.looks = (Array.isArray(s.looks) ? s.looks : []).filter((x) => x && typeof x === 'object' && /^\w{1,20}$/.test(x.id)).slice(0, LOOKS_MAX)
    .map((x) => ({ id: x.id, name: String(x.name || '').trim().slice(0, 30) || t('My look'), set: cleanLook(x.set) }));
  if (typeof s.lookUsed !== 'string') s.lookUsed = '';
  try { looks.pics = cleanPics(JSON.parse(localStorage.getItem(LOOK_PICS_KEY))); } catch (err) { looks.pics = {}; }
}
const cleanPics = (raw) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' ? raw : {}).filter(([id, x]) => /^\w{1,20}$/.test(id) && typeof x === 'string' && PICTURE_FORMAT.test(x)).slice(0, LOOKS_MAX));

function savePics() {
  const used = state.settings.looks.map((x) => x.id);
  for (const id of Object.keys(looks.pics)) if (!used.includes(id)) delete looks.pics[id];
  try {
    if (Object.keys(looks.pics).length) localStorage.setItem(LOOK_PICS_KEY, JSON.stringify(looks.pics)); else localStorage.removeItem(LOOK_PICS_KEY);
    return true;
  } catch (err) { return false; }
}

/* SAVING AND SWITCHING */

const lookNow = () => ({ set: cleanLook(state.settings), pic: state.settings.wallpaper === 'custom' ? state.wallpaperData : '' });
const isLookNow = (look) => Object.keys(LOOK_RULES).every((k) => look.set[k] === state.settings[k]) && (look.set.wallpaper !== 'custom' || looks.pics[look.id] === state.wallpaperData);

function wearLook({ set, pic }) {
  if (set.wallpaper === 'custom' && pic && pic !== state.wallpaperData) {
    state.wallpaperData = pic;
    state.customWallpaperHue = undefined;
    try { localStorage.setItem(WALLPAPER_KEY, pic); } catch (err) { /* for now it is only here */ }
  }
  Object.assign(state.settings, set);
  saveSettings();
  spreadColors(() => { applySettings(true); renderSettings(); });
}

function keepPic(look) {
  const { pic } = lookNow();
  if (pic) looks.pics[look.id] = pic; else delete looks.pics[look.id];
  if (savePics()) return;
  // No room for another picture: the look goes on without it
  delete looks.pics[look.id];
  savePics();
  look.set.wallpaper = 'none';
  toast(t('This browser has no room for the picture, so the look was saved without it'), true);
}

function saveLook() {
  const { looks: list } = state.settings;
  if (list.length >= LOOKS_MAX) return;
  let n = list.length + 1;
  while (list.some((x) => x.name === t('Look {n}', { n }))) n++;
  const look = { id: Date.now().toString(36), name: t('Look {n}', { n }), set: lookNow().set };
  list.push(look);
  keepPic(look);
  state.settings.lookUsed = look.id;
  saveSettings();
  renderSettings();
  toast(t('Saved as “{name}”', { name: look.name }));
}

function useLook(id) {
  const look = state.settings.looks.find((x) => x.id === id);
  if (!look || isLookNow(look)) return;
  if (!state.settings.looks.some(isLookNow)) looks.before = lookNow();
  state.settings.lookUsed = id;
  wearLook({ set: look.set, pic: looks.pics[id] });
}

function updateLook() {
  const look = state.settings.looks.find((x) => x.id === state.settings.lookUsed);
  if (!look) return;
  look.set = lookNow().set;
  keepPic(look);
  saveSettings();
  renderSettings();
  toast(t('Saved as “{name}”', { name: look.name }));
}

function nameLook(name) {
  const look = state.settings.looks.find(isLookNow);
  if (!look || !name.trim()) { renderLooks(); return; }
  look.name = name.trim().slice(0, 30);
  saveSettings();
  renderLooks();
}

async function removeLook() {
  const look = state.settings.looks.find(isLookNow);
  if (!look || await askCard({ title: t('Remove “{name}”?', { name: look.name }), text: t('DropNet keeps looking like this until you change it.'), yes: t('Remove'), no: t('Cancel'), danger: true }) !== 'yes') return;
  state.settings.looks = state.settings.looks.filter((x) => x !== look);
  savePics();
  saveSettings();
  renderSettings();
}

/* SURPRISE ME */

const anyOf = (list) => list[Math.floor(Math.random() * list.length)];

// Dark or light, the speed and easy to read stay as they are. They are about comfort, not about looks.
function surpriseLook() {
  if (!looks.before) looks.before = lookNow();
  const was = state.settings;
  const walls = Object.keys(WALLPAPERS).filter((x) => x !== was.wallpaper);
  const hue = Math.round(was.ownHue + 50 + Math.random() * 260) % 360;
  wearLook({
    set: {
      ...cleanLook(was), accentSource: 'own', ownHue: hue, ownStrength: 55 + Math.round(Math.random() * 45),
      wallpaper: Math.random() < 0.5 ? anyOf(walls) : 'none', wallBlur: 0, wallDim: 0, blobs: true, glow: anyOf(Object.keys(GLOW_LEVELS)),
      font: anyOf(LOOK_RULES.font.list), corners: anyOf(LOOK_RULES.corners.list), glass: anyOf(['soft', 'deep', 'ultra']),
      style: was.style === 'glass' ? 'glass' : anyOf(['bold', 'both', 'both']), power: anyOf(['calm', 'vivid', 'vivid', 'loud']), shape: anyOf(Object.keys(MY_SHAPES)),
      codeFont: anyOf(CODE_FONTS), codeColor: anyOf(CODE_COLORS), codeTiles: Math.random() < 0.4,
    },
  });
}

function lookBack() {
  const { before } = looks;
  looks.before = null;
  if (before) wearLook(before);
}

/* SHOWING THEM */

// A little picture of DropNet: wallpaper, bar, card and button
function lookPicture(look) {
  const { set } = look;
  const accent = getActiveAccent(set);
  const bold = isBold(set);
  const colors = buildPalette(accent, isDarkNow(set), set.trueBlack);
  if (bold) Object.assign(colors, boldColors(accent, isDarkNow(set), set.trueBlack && isDarkNow(set), set.power));
  const el = document.createElement('i');
  const wall = set.wallpaper === 'custom' ? (looks.pics[look.id] ? `url("${looks.pics[look.id]}")` : '') : (WALLPAPERS[set.wallpaper] || {}).css;
  el.style.background = colors[bold ? '--bo-b' : '--surface'];
  if (wall) el.style.backgroundImage = wall;
  el.style.borderRadius = { natural: '16px', full: '26px', sharp: '5px' }[set.corners];
  el.style.fontFamily = FONT_FAMILIES[set.font];
  el.innerHTML = '<u></u><s>Aa</s><em></em>';
  const [bar, card, btn] = el.children;
  bar.style.background = colors[bold ? '--primary' : '--primary-container'];
  if (bold) {
    el.classList.add('is-bold');
    btn.style.clipPath = `var(--round-${set.shape})`;
  }
  card.style.background = colors['--surface-container-high'];
  card.style.color = colors['--on-surface'];
  btn.style.background = colors['--primary'];
  return el;
}

function renderLooks() {
  const { looks: list, lookUsed } = state.settings;
  const now = list.find(isLookNow);
  const tile = (name, pic, on, click) => {
    const btn = document.createElement('button');
    btn.className = 'look-tile';
    btn.setAttribute('aria-pressed', String(on));
    const label = document.createElement('span');
    label.textContent = name;
    btn.append(pic, label);
    btn.onclick = click;
    return btn;
  };
  const tiles = list.map((x) => tile(x.name, lookPicture(x), x === now, () => useLook(x.id)));
  if (!now && list.length < LOOKS_MAX) {
    const plus = document.createElement('i');
    plus.className = 'look-plus';
    plus.textContent = '+';
    const add = tile(t('Save this look'), plus, false, saveLook);
    add.id = 'btn-save-look';
    tiles.push(add);
  }
  $('look-tiles').replaceChildren(...tiles);
  $('look-edit').hidden = !now;
  if (now && document.activeElement !== $('look-name')) $('look-name').value = now.name;
  $('look-full').hidden = !!now || list.length < LOOKS_MAX;
  $('look-full').textContent = t('You can keep {n} looks. Remove one to save another.', { n: LOOKS_MAX });
  const used = list.find((x) => x.id === lookUsed);
  $('btn-look-update').hidden = !!now || !used;
  if (used) $('btn-look-update').textContent = t('Update “{name}”', { name: used.name });
  $('btn-look-back').hidden = !looks.before;
}

/* DARK AT NIGHT */

const toClock = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const isNight = ({ nightFrom: a, nightTo: b }, now = new Date()) => {
  const n = now.getHours() * 60 + now.getMinutes();
  return a <= b ? n >= a && n < b : n >= a || n < b;
};
const isDarkNow = (s) => s.theme === 'dark' || (s.theme === 'night' ? isNight(s) : s.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

function onNightTime(key, value) {
  const [h, m] = String(value).split(':').map(Number);
  if (Number.isFinite(h) && Number.isFinite(m)) Main.onClickSetting(key, h * 60 + m); else renderMyLook();
}

/* SLIDERS AND SWITCHES */

function onWallSlider(save) {
  state.settings.wallBlur = Number($('wall-blur').value);
  state.settings.wallDim = Number($('wall-dim').value);
  applyWallSoft();
  if (save) { saveSettings(); renderLooks(); }
}

function applyWallSoft() {
  const { style, dataset } = document.documentElement;
  dataset.soft = state.settings.wallBlur || state.settings.wallDim ? 'on' : 'off';
  style.setProperty('--wall-blur', state.settings.wallBlur * 0.3 + 'px');
  style.setProperty('--wall-dim', `rgba(0, 0, 0, ${(state.settings.wallDim * 0.0075).toFixed(3)})`);
}

function renderMyLook() {
  const s = state.settings;
  renderLooks();
  renderTiny();
  $('night-times').hidden = s.theme !== 'night';
  $('night-from').value = toClock(s.nightFrom);
  $('night-to').value = toClock(s.nightTo);
  $('set-black').checked = s.trueBlack;
  $('set-easy').checked = s.easyRead;
  $('wall-soft').hidden = !wallpaperEnabled();
  $('wall-blur').value = s.wallBlur;
  $('wall-dim').value = s.wallDim;
}

// A finger that scrolls over a slider must not move it. Only a tap or a move to the side does.
function installSteadySliders() {
  const held = { el: null, was: '', x: 0, y: 0, way: '' };
  const screen = $('screen-settings');
  const say = (what) => held.el.dispatchEvent(new Event(what, { bubbles: true }));
  screen.addEventListener('touchstart', (e) => {
    const el = e.target.closest('input[type="range"]');
    const at = e.touches[0];
    Object.assign(held, { el, was: el ? el.value : '', x: at.clientX, y: at.clientY, way: '' });
  }, { capture: true, passive: true });
  screen.addEventListener('touchmove', (e) => {
    if (!held.el || held.way) return;
    const dx = Math.abs(e.touches[0].clientX - held.x);
    const dy = Math.abs(e.touches[0].clientY - held.y);
    if (Math.max(dx, dy) > 8) held.way = dx > dy ? 'side' : 'page';
  }, { capture: true, passive: true });
  for (const what of ['input', 'change']) {
    screen.addEventListener(what, (e) => {
      if (!held.el || e.target !== held.el || held.way === 'side' || held.way === 'tap') return;
      held.el.value = held.was;
      e.stopImmediatePropagation();
    }, true);
  }
  const end = (e) => {
    const { el } = held;
    if (!el) return;
    if (!held.way && e.type === 'touchend') {
      held.way = 'tap';
      const box = el.getBoundingClientRect();
      const share = Math.min(1, Math.max(0, (held.x - box.left) / box.width));
      el.value = Number(el.min) + (Number(el.max) - Number(el.min)) * (getComputedStyle(el).direction === 'rtl' ? 1 - share : share);
      say('input');
      say('change');
      held.was = el.value;
      held.way = '';
    }
    setTimeout(() => { if (held.el === el) { if (held.way !== 'side') el.value = held.was; held.el = null; } }, 60); // the browser's own events come after this one
  };
  for (const what of ['touchend', 'touchcancel']) screen.addEventListener(what, end, { capture: true, passive: true });
}

/* HOW FAST THINGS MOVE */

const SPEEDS = { calm: 0.6, normal: 1, quick: 1.7 };
const SPEED_MOVE_MAX = 1500;                // what takes longer is no movement, but a clock or a background

function setPace(move) {
  const pace = SPEEDS[state.settings.speed] || 1;
  const { duration, iterations } = move.effect ? move.effect.getTiming() : {};
  if (pace !== 1 && duration > 0 && duration <= SPEED_MOVE_MAX && iterations !== Infinity) move.playbackRate = pace;
  return move;
}

function installPace() {
  const { animate } = Element.prototype;
  Element.prototype.animate = function pacedAnimate(...args) { return setPace(animate.apply(this, args)); };
  for (const what of ['transitionrun', 'animationstart']) {
    document.addEventListener(what, (e) => {
      if (state.settings.speed === 'normal' || !e.target.getAnimations) return;
      for (const move of e.target.getAnimations({ subtree: !!e.pseudoElement })) if (move.playbackRate === 1) setPace(move);
    }, true);
  }
}

function installMyLook() {
  installPace();
  installSteadySliders();
  let dark = isDarkNow(state.settings);
  const look = () => {
    const now = isDarkNow(state.settings);
    if (now !== dark && state.settings.theme === 'night') { applySettings(true); renderLooks(); }
    dark = now;
  };
  setInterval(look, 20000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
}
