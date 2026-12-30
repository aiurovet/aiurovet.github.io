/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Small surprises. They are only for show: nothing here touches a file, a room or a setting that was chosen.

'use strict';

/* HELPERS */

const eggWait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Everything is drawn in one layer that lets taps through and is gone when it is empty.
function eggLayer() {
  let layer = $('egg-layer');
  if (!layer) {
    layer = document.createElement('div');
    layer.id = 'egg-layer';
    document.body.appendChild(layer);
  }
  return layer;
}

function eggAdd(className, html = '', tag = 'div') {
  const el = document.createElement(tag);
  el.className = className;
  el.innerHTML = html;
  if (tag !== 'button') el.setAttribute('aria-hidden', 'true');
  eggLayer().appendChild(el);
  return el;
}

// One note, sliding from one pitch to another.
function eggNote(from, to, at, dur, vol = 0.06, type = 'triangle') {
  try {
    unlockAudio();
    const t0 = audioCtx.currentTime + at + 0.02;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(0.05, dur / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (err) { /* no sound here */ }
}

/* THE RUNAWAY TRUCK: tap the icon on the start screen 7 times */

const TRUCK_TAPS = 7;
const TRUCK_BACK_MS = 20000;                // Drop files never stays shut longer than this
const TRUCK = `<img class="egg-cargo" src="ux/images/dropnet.svg?v=${VERSION}" alt="">
  <svg viewBox="0 0 132 74" aria-hidden="true">
    <path d="M4 30h68v28H4z" fill="#d9822b"/><path d="M4 30h68v6H4z" fill="#f0a04b"/><path d="M20 38v18M38 38v18M56 38v18" stroke="#a85f17" stroke-width="2.500"/>
    <path d="M76 16h26c3 0 5 1 7 4l13 19c1 2 2 4 2 6v13H76z" fill="#2f6fde"/><path d="M84 23h17l10 15H84z" fill="#d7ebff"/><path d="M117 44h7v6h-7z" fill="#ffe27a"/>
    <path d="M2 56h124v5H2z" fill="#3a4350"/>
    <g class="egg-wheel"><circle cx="24" cy="62" r="11" fill="#20262e"/><circle cx="24" cy="62" r="4.500" fill="#cfd6de"/></g>
    <g class="egg-wheel"><circle cx="100" cy="62" r="11" fill="#20262e"/><circle cx="100" cy="62" r="4.500" fill="#cfd6de"/></g>
  </svg>`;
const truck = { taps: 0, last: 0, gone: false, timer: 0, el: null };

function tapIcon(event) {
  if (truck.gone || currentScreen() !== 'home' || !event.target.closest('.app-bar-logo')) return;
  const now = Date.now();
  truck.taps = now - truck.last < 1500 ? truck.taps + 1 : 1;
  truck.last = now;
  if (motionOn()) event.target.animate([{ transform: 'scale(1)' }, { transform: `scale(${1 - truck.taps * 0.04}) rotate(${truck.taps % 2 ? 6 : -6}deg)` }, { transform: 'scale(1)' }], 160);
  if (truck.taps >= TRUCK_TAPS) loadTruck(event.target);
}

async function loadTruck(logo) {
  Object.assign(truck, { taps: 0, gone: true });
  truck.timer = setTimeout(() => iconBack('Wrong address. Returned to sender.'), TRUCK_BACK_MS);
  if (motionOn()) {
    const box = logo.getBoundingClientRect();
    const el = truck.el = eggAdd('egg-truck', TRUCK);
    const cargo = el.querySelector('.egg-cargo');
    el.style.left = box.left + box.width / 2 - 38 + 'px';
    el.style.top = box.bottom + 46 + 'px';
    cargo.style.opacity = 0;
    eggNote(70, 95, 0, 0.9, 0.05, 'sawtooth');
    await el.animate([{ transform: `translateX(-${box.right + 160}px)` }, { transform: 'none' }], { duration: 900, easing: 'ease-out' }).finished;
    if (truck.el !== el) return;
    const drop = eggAdd('egg-falling', `<img src="${logo.src}" alt="">`);
    const goal = cargo.getBoundingClientRect();
    Object.assign(drop.style, { left: box.left + 'px', top: box.top + 'px', width: box.width + 'px' });
    logo.style.visibility = 'hidden';
    eggNote(900, 200, 0, 0.45);
    await drop.animate([{ transform: 'none' }, { transform: `translate(${goal.left - box.left}px, ${goal.top - box.top}px) rotate(360deg)` }], { duration: 480, easing: 'ease-in' }).finished;
    drop.remove();
    if (truck.el !== el) return;
    cargo.style.opacity = 1;
    eggNote(330, 330, 0.15, 0.12, 0.05, 'square');
    eggNote(330, 330, 0.35, 0.2, 0.05, 'square');
    el.classList.add('is-moving');
    toast(t('Now you can’t drop on the network!'), true);
    await el.animate([{ transform: 'none' }, { transform: 'translateX(-14px)', offset: 0.18 }, { transform: `translateX(${innerWidth + 60}px)` }], { duration: 2400, easing: 'ease-in' }).finished;
    if (truck.el === el) { el.remove(); truck.el = null; }
  } else {
    logo.style.visibility = 'hidden';
    toast(t('Now you can’t drop on the network!'), true);
  }
}

// True while the icon is away: Drop files then sends the truck past instead of opening.
function dropIsGone() {
  if (!truck.gone || currentScreen() !== 'home') return false;
  if (!truck.el) { toast(t('Sorry, your drop has left the building. Quick, catch that truck!'), true); truckPast(); }
  return true;
}

async function truckPast() {
  const el = truck.el = eggAdd('egg-truck is-moving is-chase', TRUCK, 'button');
  el.setAttribute('aria-label', t('Catch the truck'));
  el.onclick = () => iconBack('Got it! You can drop again. Please stop poking it.');
  if (!motionOn()) { el.classList.add('is-still'); return; }
  while (truck.el === el) {
    eggNote(330, 330, 0, 0.12, 0.05, 'square');
    eggNote(330, 330, 0.2, 0.2, 0.05, 'square');
    await el.animate([{ transform: 'translateX(-160px)' }, { transform: `translateX(${innerWidth + 20}px)` }], { duration: Math.max(3600, innerWidth * 4.5), fill: 'forwards' }).finished.catch(() => {});
    if (truck.el !== el) return;
    toast(t('Too slow! It’s coming round again…'), true);
    await eggWait(900);
  }
}

function iconBack(why) {
  if (!truck.gone) return;
  clearTimeout(truck.timer);
  if (truck.el) truck.el.remove();
  Object.assign(truck, { gone: false, el: null, taps: 0 });
  const logo = document.querySelector('.app-bar-logo');
  if (logo) {
    logo.style.visibility = '';
    if (why && motionOn()) logo.animate([{ transform: 'translateY(-60px) rotate(-200deg)' }, { transform: 'translateY(6px)', offset: 0.7 }, { transform: 'none' }], { duration: 600, easing: 'ease-out' });
  }
  if (why) { haptic([20, 40, 20]); toast(t(why), true); }
}

/* RARE ROOM CODES */

// Words that a code can be: DropNet never uses I, L, O, 0 or 1.
const CODE_WORDS = {
  DUCKS: '🦆', PANDA: '🐼', ZEBRA: '🦓', SHEEP: '🐑', SNAKE: '🐍', SHARK: '🦈', BUNNY: '🐰', PUPPY: '🐶', HARES: '🐇', BEARS: '🐻',
  BREAD: '🍞', GRAPE: '🍇', PEACH: '🍑', CREAM: '🍦', CANDY: '🍬', PASTA: '🍝', BERRY: '🍓', SUGAR: '🍭', STEAK: '🥩', CAKES: '🍰', PEARS: '🍐', CURRY: '🍛', SWEET: '🧁', TREAT: '🍩', YUMMY: '😋',
  BEACH: '🏖️', SUNNY: '☀️', EARTH: '🌍', WATER: '💧', WAVES: '🌊', TREES: '🌳', SPACE: '🚀', STARS: '⭐', GRASS: '🌿', SEEDS: '🌱', EMBER: '🔥', SPARK: '✨',
  PARTY: '🎉', HAPPY: '😄', DANCE: '💃', GAMES: '🎮', DRUMS: '🥁', JAZZY: '🎷', FUNNY: '😂', FUZZY: '🧸', CHAMP: '🏆', GREAT: '👍', SUPER: '🦸', SMART: '🧠', DREAM: '💭', HEART: '❤️', QUEEN: '👑',
  TRUCK: '🚚', BUSES: '🚌', WATCH: '⌚', PAPER: '📄', TEETH: '🦷', DRESS: '👗', PANTS: '👖', SHARE: '📤', SANTA: '🎅', NEVER: '🙈', SEVEN: '🎲',
};
// Out of 31^5 codes. A code that fits several is the rarest of them.
const CODE_KINDS = {
  same:     { level: 'Mythic code!', dot: '🌈', one: 923521 },
  order:    { level: 'Mythic code!', dot: '🌈', one: 954305 },
  word:     { level: 'Mythic code!', dot: '🌈', one: Math.round(31 ** 5 / Object.keys(CODE_WORDS).length) },
  four:     { level: 'Legendary code!', dot: '🟠', one: 15392 },
  two:      { level: 'Epic code!', dot: '🟣', one: 3078 },
  mirror:   { level: 'Rare code!', dot: '🔵', one: 962 },
  numbers:  { level: 'Rare code!', dot: '🔵', one: 874 },
  three:    { level: 'Lucky code!', dot: '🟢', one: 335 },
};

function kindOfCode(code) {
  const c = [...String(code)];
  const run = Math.max(...c.map((x, i) => { let n = 1; while (c[i + n] === x) n++; return n; }));
  const step = (d) => c.every((x, i) => !i || x.charCodeAt(0) - c[i - 1].charCodeAt(0) === d);
  const counts = [...new Set(c)].map((x) => c.filter((y) => y === x).length);
  if (c.length !== CODE_LEN) return '';
  if (run === 5) return 'same';
  if (step(1) || step(-1)) return 'order';
  if (CODE_WORDS[code]) return 'word';
  if (run === 4) return 'four';
  if (counts.length === 2 && Math.max(...counts) === 3) return 'two';
  if (c[0] === c[4] && c[1] === c[3]) return 'mirror';
  if (c.every((x) => x >= '0' && x <= '9')) return 'numbers';
  return run === 3 ? 'three' : '';
}

const between = (a, b) => a + Math.random() * (b - a);

// Things that fall, each with its own speed and sway.
function eggRain(items, count, className = '') {
  if (!motionOn()) return;
  const rain = eggAdd('egg-rain ' + className, Array.from({ length: count }, (x, i) => `<i style="left:${between(-2, 98).toFixed(1)}%;--d:${between(0, 1.8).toFixed(2)}s;--t:${between(2.4, 4.2).toFixed(2)}s;--w:${between(-60, 60).toFixed(0)}px;--r:${between(-540, 540).toFixed(0)}deg;--s:${between(0.8, 1.5).toFixed(2)};--h:${Math.round(i * 47) % 360}">${items ? items[i % items.length] : ''}</i>`).join(''));
  setTimeout(() => rain.remove(), 6300);
}

function eggFireworks(times = 4) {
  if (!motionOn()) return;
  for (let n = 0; n < times; n++) {
    setTimeout(() => {
      const el = eggAdd('egg-burst', Array.from({ length: 18 }, (x, i) => `<i style="--a:${i * 20}deg;--f:${Math.round(between(70, 130))}px;--h:${(n * 85 + i * 6) % 360}"></i>`).join(''));
      el.style.left = between(18, 82) + '%';
      el.style.top = between(16, 55) + '%';
      eggNote(180, 60, 0, 0.35, 0.07);
      setTimeout(() => el.remove(), 1500);
    }, n * 520);
  }
}

// A sign that is read out, over whatever happens behind it.
function eggSign(html, className = '', ms = 6500) {
  for (const old of document.querySelectorAll('.egg-sign')) old.remove();
  const el = eggAdd('egg-sign ' + className, html);
  el.removeAttribute('aria-hidden');
  el.setAttribute('role', 'status');
  setTimeout(() => el.remove(), ms);
  return el;
}

// On the device that opened the room, and on each one that joins it.
function celebrateCode(code) {
  const kind = kindOfCode(code);
  if (!kind) return false;
  const { level, dot, one } = CODE_KINDS[kind];
  const n = Number(one.toPrecision(2)).toLocaleString(I18N.current);
  const shown = kind === 'mirror' ? `<b class="egg-code">${code}</b><b class="egg-code is-mirror" aria-hidden="true">${code}</b>` : `<b class="egg-code">${code}</b>`;
  eggSign(`<span>${dot} ${escapeHtml(t(level))}</span>${shown}<small>${escapeHtml(t('About 1 in {n} rooms', { n }))}</small>`, 'is-' + kind);
  if (kind === 'three') eggRain(null, 60, 'is-confetti');
  if (kind === 'numbers') eggRain([...'23456789'], 45, 'is-numbers');
  if (kind === 'two') eggFireworks(6);
  if (kind === 'four') eggRain(null, 50, 'is-coins');
  if (kind === 'word') eggRain([CODE_WORDS[code]], 40);
  if (kind === 'order' || kind === 'same') {
    const sky = eggAdd(kind === 'order' ? 'egg-rainbow' : 'egg-gold');
    setTimeout(() => sky.remove(), 6500);
    eggFireworks(5);
  }
  playChime('arrival');
  haptic([20, 50, 20, 50, 60]);
  return true;
}

/* THE GOLDEN TICKET: 1 room in 1,000. What is on it is never a room code. */

const TICKET_ONE_IN = 1000;
const TICKETS = {
  LUCKY:  { rain: ['🍀'] },
  MAGIC:  { rain: ['✨', '⭐', '🪄'] },
  PIZZA:  { rain: ['🍕'] },
  TIGER:  { walks: '🐅' },
  SPOOKY: { walks: '👻' },
  GOLDEN: { rain: null },                   // the rarest one: 15 of 100 tickets
};
const GOLD_KEY = 'dropnet-gold';
const GOLD_ACCENT = { id: 'gold', name: 'Golden', hue: 46, chroma: 1.3, swatch: [46, 95, 50] };

function hasGold() {
  try { return !!localStorage.getItem(GOLD_KEY); } catch (err) { return false; }
}
if (hasGold()) ACCENTS.push(GOLD_ACCENT);   // before the settings are read

function roomOpened(code) {
  if (state.share || celebrateCode(code)) return;
  if (!randomInt(TICKET_ONE_IN)) showTicket(randomInt(100) < 15 ? 'GOLDEN' : ['LUCKY', 'MAGIC', 'PIZZA', 'TIGER', 'SPOOKY'][randomInt(5)]);
}

function showTicket(word) {
  const golden = word === 'GOLDEN';
  const el = eggSign(`<span>${escapeHtml(t('You found a golden ticket!'))}</span><b class="egg-code">${word}</b>
    <small>${escapeHtml(t('Just for fun, not your room code'))}</small>
    <div class="egg-ticket-buttons">${golden ? `<button class="is-main">${escapeHtml(t('Use the gold theme'))}</button>` : ''}<button>${escapeHtml(t('Close'))}</button></div>`, 'is-ticket', golden ? 30000 : 12000);
  const buttons = [...el.querySelectorAll('button')];
  buttons.pop().onclick = () => el.remove();
  if (golden) {
    if (!ACCENTS.includes(GOLD_ACCENT)) ACCENTS.push(GOLD_ACCENT);
    try { localStorage.setItem(GOLD_KEY, '1'); } catch (err) { /* then only until DropNet is closed */ }
    buttons[0].onclick = () => { el.remove(); Main.onClickAccent('gold'); };
  }
  const { rain, walks } = TICKETS[word];
  if (walks && motionOn()) {
    const animal = eggAdd('egg-walk is-' + word.toLowerCase(), `<i>${walks}</i>`);
    setTimeout(() => animal.remove(), 6500);
  } else if (!walks) eggRain(rain, 42, golden ? 'is-coins' : '');
  playChime('arrival');
  haptic([30, 60, 30, 60, 90]);
}

// Typed in by someone who hopes for a surprise. None of these can be a room: they have letters that codes never use.
function isTicketWord(code) {
  if (!TICKETS[code]) return false;
  setPickStatus(t('Nice try! You can’t make your own luck.'));
  if (code === 'LUCKY') eggRain(['🍀'], 3);
  return true;
}

/* THE SLEEPY SNAIL: a file that was paused and resumed 5 times */

const SNAIL_NAPS = 5;

function isSnail(act) {
  return !!act && act.naps >= SNAIL_NAPS;
}

// On the device that picks it up.
function countNap(act) {
  act.naps = (act.naps || 0) + 1;
  if (act.naps === SNAIL_NAPS) toast('🐌 ' + t('I was having a nap.'), true);
}

// The device that sends it is told about each pause.
function countNapOf(conn, uid) {
  conn._naps = conn._naps || new Map();
  conn._naps.set(uid, (conn._naps.get(uid) || 0) + 1);
}

function isSnailOf(conn, uid) {
  return !!conn && !!conn._naps && conn._naps.get(uid) >= SNAIL_NAPS;
}

/* THE CAT: a picture with "cat" in its name has arrived */

function greetCat(name, mime) {
  if (!/^image\//.test(mime || '') || !/(^|[^a-z])cats?([^a-z]|$)/i.test(name)) return;
  eggNote(520, 1050, 0, 0.16, 0.07);        // "me-"
  eggNote(1050, 430, 0.16, 0.42, 0.08);     // "-ow"
  for (const old of document.querySelectorAll('.egg-cat')) old.remove();
  const cat = eggAdd('egg-cat', `<div><b>${escapeHtml(t('Meow!'))}</b><svg viewBox="0 0 120 84">
    <path d="M18 44 14 8l28 16M102 44l4-36-28 16" fill="#f2a24a" stroke="#c97a22" stroke-width="3" stroke-linejoin="round"/>
    <path d="M12 84V56c0-22 20-36 48-36s48 14 48 36v28z" fill="#f2a24a"/><path d="M52 21l3 14M60 20v15M68 21l-3 14" stroke="#c97a22" stroke-width="4" stroke-linecap="round"/>
    <g class="egg-cat-eyes"><ellipse cx="40" cy="52" rx="7" ry="8.500" fill="#fff"/><ellipse cx="80" cy="52" rx="7" ry="8.500" fill="#fff"/><ellipse cx="41" cy="53" rx="3" ry="6" fill="#20262e"/><ellipse cx="79" cy="53" rx="3" ry="6" fill="#20262e"/></g>
    <path d="M55 63h10l-5 5z" fill="#e26a7c"/><path d="M60 68v3c0 5-9 6-11 1M60 71c0 5 9 6 11 1" fill="none" stroke="#7a4a14" stroke-width="2.500" stroke-linecap="round"/>
    <path d="M30 65 8 61M30 70 9 73M90 65l22-4M90 70l21 3" stroke="#7a4a14" stroke-width="2" stroke-linecap="round"/></svg></div>`);
  setTimeout(() => { // behind the message, if there is one
    const note = $('toast');
    if (!note.hidden) cat.style.bottom = innerHeight - note.getBoundingClientRect().top - 6 + 'px';
  }, 60);
  setTimeout(() => cat.remove(), 3500);
}
