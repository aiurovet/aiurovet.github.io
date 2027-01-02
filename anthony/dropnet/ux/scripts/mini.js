/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Small pages of DropNet that show a look, and more of the bold look: headers, sliders and your people on the first page.

'use strict';

/* LITTLE PICTURES */

const MINI_ART = {
  cabin: '<svg viewBox="0 0 62 62" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="@" x2="0" y2="1"><stop stop-color="#4b2a78"/><stop offset="1" stop-color="#ff9a5a"/></linearGradient></defs><rect width="62" height="62" fill="url(#@)"/><circle cx="33" cy="31" r="12" fill="#ffe08a"/><path d="M0 46q16-10 32-3t30-4v23H0z" fill="#5d2c5e"/><path d="M13 50l7-17 7 17zM40 48v-8l7-6 7 6v8z" fill="#1f3340"/></svg>',
};
let artCount = 0;
const miniArt = (name) => MINI_ART[name].replaceAll('@', `art${++artCount}`); // each needs colors with a name of their own

/* THE TINY DROPNET: four real pages beside each other. The one that is tapped gets wide. */

const miniNow = { at: 0, lang: '', timer: 0, held: false };

function buildMini() {
  const e = (x) => escapeHtml(t(x));
  const bar = (title) => `<u><svg viewBox="0 0 24 24"><path d="M12 5v9M8 10.500l4 4 4-4M6 18.500h12"/></svg>${title}</u>`;
  const dockAt = (n) => `<div class="mi-dock">${['home', 'book', 'settings'].map((x, i) => `<i${i === n ? ' class="on"' : ''}>${icon(x)}</i>`).join('')}</div>`;
  const row = (pic, name, size) => `<div class="mi-row"><i class="mi-pic">${pic}</i><span><b>${name}</b><small>${size}</small></span></div>`;
  const nia = (x) => `<p class="mi-nia">${x}</p>`;
  const pages = [
    `${bar('DropNet')}<div class="mi-block"><i class="mi-big"></i><i class="mi-shape">${icon('upload')}</i><b>${e('Drop files')}</b></div><div class="mi-block"><i class="mi-big"></i><i class="mi-shape">${icon('download')}</i><b>${e('Pick up files')}</b></div>${dockAt(0)}`,
    `${bar('DropNet')}<h6>${e('Drop files')}</h6><div class="mi-add"><i class="mi-shape">${icon('upload')}</i><b>${e('Add files')}</b></div><div class="mi-rows">${row(miniArt('cabin'), e('Cabin photo'), '700 KB')}${row(icon('document'), e('Trip plan'), '100 KB')}</div><div class="mi-go">${e('Drop on the network')}</div>`,
    `${bar('DropNet')}<div class="mi-code"><i></i><b>K7M2X</b></div><div class="mi-two"><span>${e('Copy link')}</span><span>${icon('link')}</span></div><div class="mi-row"><i class="mi-pic mi-who">N</i><span><b>Nia</b><small>${icon('check')}</small></span></div>`,
    `${bar(e('Chat'))}<div class="mi-chat">${nia(e('Got it!'))}<i class="mi-photo">${miniArt('cabin')}</i>${nia(e('Wait a sec'))}<p class="me">${e('Thanks')}!</p><p class="me">OK</p></div>`,
  ];
  const box = $('tiny-screens');
  box.innerHTML = pages.map((x, i) => `<div class="mi-item" data-n="${i}"><div class="mi-page">${x}</div><div class="mi-cover"><i class="mi-shape">${icon(['home', 'upload', 'link', 'chat'][i])}</i></div></div>`).join('');
  box.querySelectorAll('.mi-who, .mi-nia').forEach((x) => dressWho(x, guessWho('Nia')));
}

function showMini(n) {
  miniNow.at = n;
  for (const el of $('tiny-screens').children) {
    const far = Math.abs(Number(el.dataset.n) - n);
    el.dataset.far = Math.min(far, 2);
  }
}

function renderMini() {
  if (miniNow.lang === I18N.current && $('tiny-screens').children.length) return;
  miniNow.lang = I18N.current;
  buildMini();
  showMini(miniNow.at);
}

function installMini() {
  const box = $('tiny-screens');
  const stop = () => { clearTimeout(miniNow.timer); if (miniNow.held) { miniNow.held = false; holdTiny(false); } };
  box.addEventListener('pointerdown', (e) => {
    stop();
    miniNow.timer = setTimeout(() => { miniNow.held = true; holdTiny(true); }, 280);
    miniNow.from = [e.clientX, e.clientY];
  });
  box.addEventListener('pointermove', (e) => { if (!miniNow.held && miniNow.from && Math.hypot(e.clientX - miniNow.from[0], e.clientY - miniNow.from[1]) > 9) stop(); });
  box.addEventListener('pointerup', (e) => {
    const was = miniNow.held;
    const way = miniNow.from ? e.clientX - miniNow.from[0] : 0;
    stop();
    if (was) return;
    const item = e.target.closest('.mi-item');
    if (Math.abs(way) > 30) showMini(Math.max(0, Math.min(3, miniNow.at + (way < 0 !== isRtl() ? 1 : -1))));
    else if (item) { const n = Number(item.dataset.n); showMini(n === miniNow.at ? (n + 1) % 4 : n); haptic([8]); }
  });
  for (const what of ['pointercancel', 'pointerleave']) box.addEventListener(what, stop);
  box.addEventListener('contextmenu', (e) => e.preventDefault());
}

/* COLORED HEADERS */

const LEARN_ICONS = { add: 'lock', dots: 'eye', networks: 'link', hotspot: 'wifi', privacy: 'check', backup: 'archive', remove: 'close' };

// Each group of settings has its own color, and each page its icon.
function dressPageHead(page) {
  const head = $('settings-page-head');
  const group = page ? SETTINGS_PAGES.findIndex((x) => x.some((y) => y.id === page.id)) : 2;
  head.dataset.tone = Math.max(0, group) % 3;
  requestAnimationFrame(fitPageTitle);
  $('settings-page-icon').innerHTML = icon(page ? page.icon : 'finger');
}

// A long word gets smaller letters rather than a break in the middle.
function fitPageTitle() {
  const title = $('settings-page-title');
  title.style.fontSize = '';
  if (!isBold() || !title.clientWidth) return;
  const head = $('settings-page-head');
  head.classList.remove('is-long');
  const box = document.createElement('span');
  box.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
  title.append(box);
  let widest = 0;
  for (const word of title.textContent.split(/\s+/)) { box.textContent = word; widest = Math.max(widest, box.offsetWidth); }
  box.remove();
  if (widest <= title.clientWidth) return;
  head.classList.add('is-long'); // the icon goes up, and the word gets the whole width
  if (widest > title.clientWidth) title.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(title).fontSize) * (title.clientWidth - 2) / widest)}px`;
}

function renderMe() {
  const btn = $('me-card');
  btn.querySelector('b').textContent = myDevice();
  const pic = btn.querySelector('.who-pic');
  pic.textContent = firstLetter(myDevice());
  dressWho(pic, myLook());
}

/* THICK SLIDERS */

const fillRange = (el) => el.style.setProperty('--v', (el.value - el.min) / Math.max(1, el.max - el.min));
const fillRanges = () => { for (const el of $('screen-settings').querySelectorAll('input[type="range"]')) fillRange(el); };

/* YOUR PEOPLE ON THE FIRST PAGE */

const HOME_PEOPLE = 4;

function renderHomePeople() {
  const box = $('home-people');
  const pairs = nearbyWanted() ? sortedPairs().filter((p) => p.admit) : [];
  box.hidden = !pairs.length;
  if (!pairs.length) return;
  const on = (p) => pairStatus(p) === 'online';
  const list = [...pairs].sort((a, b) => on(b) - on(a)).slice(0, HOME_PEOPLE);
  const key = JSON.stringify([list.map((p) => [p.id, pairName(p), on(p), p.look]), I18N.current]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  const add = (name, text, label, click) => {
    const btn = document.createElement('button');
    btn.innerHTML = '<span class="who-pic" aria-hidden="true"></span><span></span>';
    btn.firstChild.innerHTML = text;
    btn.lastChild.textContent = name;
    btn.setAttribute('aria-label', label);
    btn.onclick = click;
    return btn;
  };
  box.replaceChildren(...list.map((p) => {
    const name = pairName(p);
    const btn = add(name, escapeHtml(firstLetter(name)), `${t('Share')}: ${name}, ${statusText(p)}`, () => shareWith(p.id));
    btn.classList.toggle('is-off', !on(p));
    dressWho(btn.firstChild, cleanWho(p.look) || guessWho(name));
    return btn;
  }), add(t('Add'), icon('add'), t('Trusted devices'), () => { Main.onClickSettings(); openSettingsPage('trusted'); }));
  box.lastChild.classList.add('is-add');
}

function installLooks() {
  installMini();
  for (const [id, pic] of Object.entries(LEARN_ICONS)) $('learn-' + id).querySelector('summary').insertAdjacentHTML('afterbegin', `<i class="learn-icon" aria-hidden="true">${icon(pic)}</i>`);
  $('screen-settings').addEventListener('input', (e) => { if (e.target.type === 'range') fillRange(e.target); });
}
