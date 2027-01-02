/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// What DropNet is, for people who know AirDrop or Quick Share, and everything it opens. In Settings, under About.

'use strict';

/* WHAT IT SAYS */

const ABOUT_ICONS = {
  laptop: '<path d="M5 5.5h14v10.5H5z"/><path d="M2.5 19.5h19"/>',
  terminal: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="m7 9.5 3 2.5-3 2.5M12.5 15h4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  minus: '<path d="M7 12h10"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
};
const aboutIcon = (name) => (ABOUT_ICONS[name] ? `<svg class="icon-svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ABOUT_ICONS[name]}</svg>` : icon(name));
const ABOUT_DEVICES = [['Android', 'phone'], ['iPhone', 'phone'], ['Windows', 'monitor'], ['Mac', 'laptop'], ['Linux', 'terminal'], ['Chromebook', 'laptop'], ['Googlebook', 'laptop'], ['Any browser', 'globe']];
const ABOUT_TRIPS = [[0, 3, 'image'], [4, 1, 'document'], [2, 6, 'audio'], [1, 5, 'image'], [3, 0, 'video'], [6, 4, 'other']];
const ABOUT_TWINS = [
  { name: 'Quick Share', icon: 'link', same: ['Files go straight to a device near you', 'You say yes before anything arrives', 'A QR code helps when a device does not show up', 'Devices you know appear by name, and one tap sends', 'You see it when a device connects', 'You can send text and links too, not only files'],
    other: 'Quick Share is made for Android, Chromebooks and Windows. It finds devices over Bluetooth, even without internet. DropNet needs the internet to connect, but it also works on Mac and Linux.' },
  { name: 'AirDrop', icon: 'radar', same: ['Send photos, videos and documents without a cable', 'You can say yes or no to each person', 'What you send is encrypted on the way', 'A short code lets in someone you do not know yet', 'People you know appear by name', 'A big animation when two devices meet'],
    other: 'AirDrop is built into Apple devices, and some Android phones can use it too. It finds devices over Bluetooth. DropNet needs the internet to connect, but any device with a modern browser can join.' },
];
// DropNet, Quick Share, AirDrop: 1 yes, 0 no, 2 some
const ABOUT_TABLE = [['Android', 1, 1, 2], ['iPhone, iPad', 1, 2, 1], ['Windows', 1, 1, 0], ['Mac', 1, 2, 1], ['Chromebook', 1, 1, 0], ['Linux', 1, 0, 0], ['Sends from any browser', 1, 0, 0], ['Works without internet', 0, 1, 1], ['Chat in the room', 1, 0, 0], ['Edits files too', 1, 0, 0]];
const ABOUT_STEPS = [['Drop', 'Add files and open a room'], ['Connect', 'Type the code or scan the QR code'], ['Pick up', 'Tap a file and it comes over']];
const ABOUT_PLACES = { gallery: 'The Photos or Gallery app', downloads: 'Downloads', mail: 'Your mail', docs: 'The Documents folder', cloud: 'Online storage', card: 'The memory card of a camera', scanner: 'A scanner or printer app', music: 'The Music folder', recorder: 'The voice recorder app', movies: 'The Movies or Videos folder', shops: 'Online shops', web: 'Websites', paint: 'Drawing and photo programs', notes: 'Note apps', fonts: 'The Fonts folder of a computer', print3d: 'Websites for 3D printing', project: 'Project folders' };
const ABOUT_PLACE_ICONS = { gallery: 'image', downloads: 'download', mail: 'chat', docs: 'other', cloud: 'upload', card: 'camera', scanner: 'document', music: 'audio', recorder: 'mic', movies: 'video', shops: 'tag', web: 'globe', paint: 'palette', notes: 'text', fonts: 'text', print3d: 'software', project: 'code' };
// short word, name, icon, endings on the card, rarer ones, where, what you can do
const ABOUT_TYPES = [
  ['JPG', 'Photos', 'image', 'jpg png webp gif avif bmp', 'jpeg jfif', 'gallery downloads web', 'Look at them big, crop, draw, add words and change the colors.'],
  ['HEIC', 'iPhone photos', 'camera', 'heic heif', 'hif', 'gallery cloud mail', 'See them on any device, edit them, and send them as JPG.'],
  ['RAW', 'Camera photos', 'camera', 'dng cr2 cr3 nef arw raf orf rw2 pef', 'crw nrw sr2 srf rwl srw x3f mrw 3fr fff iiq mos mef erf kdc dcr gpr', 'card project cloud', 'See photos of nearly every camera, edit them and turn them into JPG.'],
  ['MP4', 'Videos', 'video', 'mp4 mov m4v webm 3gp', '', 'gallery movies downloads', 'Play them in six styles. Trim and edit MP4, MOV, M4V and 3GP.'],
  ['PDF', 'PDFs', 'document', 'pdf', '', 'mail downloads scanner', 'Read, sign, highlight, turn and move pages, and join several into one.'],
  ['Word', 'Word files', 'document', 'docx docm', '', 'docs cloud mail', 'Read and change them, with bold words, lists and pictures.'],
  ['Excel', 'Excel files', 'all', 'xlsx xlsm csv', 'tsv', 'docs cloud downloads', 'Change cells, use formulas, sort and color them. CSV opens as plain text.'],
  ['PowerPoint', 'Presentations', 'monitor', 'pptx pptm ppsx', '', 'docs cloud mail', 'Change words, pictures and colors, move slides, and show them on the whole screen.'],
  ['Photoshop', 'Photoshop files', 'palette', 'psd psb', '', 'project paint web', 'Turn layers on and off, make them see-through, and save the picture or one layer.'],
  ['TIFF', 'TIFF pictures', 'image', 'tif tiff', '', 'scanner paint card', 'Open and edit them, turn them into JPG, and put all pages in one PDF.'],
  ['MP3', 'Songs', 'audio', 'mp3 m4a wav flac ogg opus', 'aac', 'music recorder downloads', 'Play them with covers and words, trim them and change their speed.'],
  ['TTF', 'Fonts', 'text', 'ttf otf ttc woff woff2', 'otc', 'fonts web downloads', 'Try your own words, see all letters, and turn a web font into a plain one.'],
  ['ZIP', 'ZIP files', 'archive', 'zip', '', 'downloads mail cloud', 'Look inside and take out only what you need.'],
  ['EPUB', 'E-books', 'book', 'epub', '', 'shops web downloads', 'Read, search, set bookmarks and change the size of the words.'],
  ['CBZ', 'Comics', 'book', 'cbz', '', 'shops web scanner', 'Read page by page. It keeps your place.'],
  ['3D', '3D models', 'software', 'stl obj glb gltf 3mf', '', 'print3d project downloads', 'Turn them with your finger, change their size and take a picture.'],
  ['SVG', 'Drawings', 'palette', 'svg', 'gpl', 'paint web project', 'See them, change their colors and save them as a picture.'],
  ['TXT', 'Notes', 'text', 'txt md', 'markdown log srt vtt', 'notes docs mail', 'Write and change them, with headings, lists and boxes to tick off.'],
  ['HTML', 'Code', 'code', 'html css js json py java c', 'htm scss less mjs cjs jsx ts tsx kt h cc cpp hpp cs go rs rb php swift dart lua sql sh bat ps1 yaml yml toml ini cfg conf env properties gitignore jsonl xml', 'project web downloads', 'Read it in colors and change it.'],
];

/* THE PAGE */

const aboutNow = { lang: '', timers: [], trip: 0, step: 0, moving: false };

function renderAbout() {
  const box = $('about-show');
  if (aboutNow.lang === I18N.current && box.children.length) return;
  aboutNow.lang = I18N.current;
  const e = (x) => escapeHtml(t(x));
  const yes = (who) => `<i class="ab-yes">${icon('check')}</i><span class="sr-only">${who}: ${e('Yes')}</span>`;
  const no = (who) => `<i class="ab-no">${aboutIcon('minus')}</i><span class="sr-only">${who}: ${e('No')}</span>`;
  const half = Math.ceil(ABOUT_TYPES.length / 2);
  const chips = (list, from) => list.map((x, i) => `<button data-type="${from + i}">${icon(x[2])}${x[0]}</button>`).join('');
  const row = (list, from) => `<div>${chips(list, from)}<span aria-hidden="true">${chips(list, from).replaceAll('<button', '<button tabindex="-1"')}</span></div>`;
  box.innerHTML = `
    <section class="ab-hello"><i></i><h3>${e('Like AirDrop and Quick Share, but for every device')}</h3><p>${e('Share files right in the browser, straight from one device to the other.')}</p><b>${icon('check')}<span>${e('No installing needed')}</span></b></section>
    <div class="ab-stage" aria-hidden="true"><svg><path/></svg><div class="ab-dev"><i></i><b></b></div><div class="ab-dev"><i></i><b></b></div><div class="ab-fly"></div><div class="ab-bits"></div></div>
    <div class="ab-duo"><button>${icon('spark')}<span>${e('Someone joins')}</span></button><button>${icon('flow')}<span>${e('Someone leaves')}</span></button></div>
    <div class="card settings-card ab-devices">${ABOUT_DEVICES.map(([name, pic]) => `<div><i>${aboutIcon(pic)}</i><span>${e(name)}</span></div>`).join('')}</div>
    <div class="ab-folds">${ABOUT_TWINS.map((x) => `<details class="card settings-card ab-fold"><summary><i>${aboutIcon(x.icon)}</i><span><b>${x.name}</b><small>${e('What DropNet has in common with it')}</small></span><em>${icon('chevron')}</em></summary><ul>${x.same.map((y) => `<li><i>${icon('check')}</i><span>${e(y)}</span></li>`).join('')}</ul><div class="ab-other"><b>${e('What is different')}</b><p>${e(x.other)}</p></div></details>`).join('')}</div>
    <div class="card settings-card ab-side"><div class="settings-title">${e('Side by side')}</div><table><thead><tr><td></td>${[['DropNet', 'upload'], ['Quick Share', 'link'], ['AirDrop', 'radar']].map(([name, pic]) => `<th scope="col"><i>${aboutIcon(pic)}</i>${name}</th>`).join('')}</tr></thead><tbody>${ABOUT_TABLE.map(([name, ...has]) => `<tr><th scope="row">${e(name)}</th>${has.map((v, i) => `<td>${v === 2 ? `<em>${e('Some')}</em>` : (v ? yes : no)(['DropNet', 'Quick Share', 'AirDrop'][i])}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="settings-desc">${e('“Some” means it works with newer phones that can do both.')}</p></div>
    <h3 class="ab-title">${e('How it works')}</h3>
    <ol class="ab-steps">${ABOUT_STEPS.map(([a, b], i) => `<li><i>${i + 1}</i><span><b>${e(a)}</b><small>${e(b)}</small></span></li>`).join('')}</ol>
    <h3 class="ab-title">${e('Opens all of these')}</h3><p class="ab-note">${e('Tap one to see its endings and where to find it.')}</p>
    <div class="ab-belt">${row(ABOUT_TYPES.slice(0, half), 0)}${row(ABOUT_TYPES.slice(half), half)}</div>
    <div class="card settings-card"><div class="settings-title">${e('Can it open this?')}</div><label class="ab-dot"><b>.</b><input id="about-ending" placeholder="cr3" aria-label="${e('Ending of the file')}" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false"></label><div id="about-answer" role="status"></div></div>
    <p class="ab-tiny">${e('AirDrop belongs to Apple and Quick Share to Google. DropNet is not connected to either of them.')}</p>`;
  for (const btn of box.querySelectorAll('.ab-belt button')) btn.onclick = () => openTypeCard(Number(btn.dataset.type));
  const [joins, leaves] = box.querySelectorAll('.ab-duo button');
  joins.onclick = () => showArrivalOr('Nia');
  leaves.onclick = () => showLeaving('Nia', null, true);
  $('about-ending').oninput = answerEnding;
  $('about-answer').onclick = (ev) => { const btn = ev.target.closest('[data-end]'); if (btn) { $('about-ending').value = btn.dataset.end; answerEnding(); } };
  box.querySelector('.ab-belt').addEventListener('pointerdown', () => holdBelt(true), { passive: true });
  answerEnding();
  dressStage(0, 3, 'image');
}

// The button shows it in every style, as long as things may move.
function showArrivalOr(name) {
  const { soundJoin } = state.settings;
  if (motionOn()) showArrival(name); else toast(t('{name} joined', { name }));
  if (SOUND_SETS[soundJoin] && motionOn()) playSet(soundJoin, 'soundJoin', ARRIVE_MS * ARRIVE_HIT / 1000); else playEvent('soundJoin');
}

/* A FILE FLIES FROM DEVICE TO DEVICE, as long as the page is on the screen */

function dressStage(a, b, what) {
  const box = $('about-show');
  const all = [...box.querySelectorAll('.ab-devices > div')];
  [...box.querySelectorAll('.ab-dev')].forEach((el, i) => {
    const from = all[i ? b : a];
    el.firstElementChild.innerHTML = from.querySelector('i').innerHTML;
    el.firstElementChild.className = 'tone' + (i ? b : a) % 4;
    el.lastElementChild.textContent = ABOUT_DEVICES[i ? b : a][0];
  });
  all.forEach((x, i) => { x.classList.toggle('on', i === a || i === b); });
  box.querySelector('.ab-fly').innerHTML = icon(what);
}

function runTrip() {
  const stage = document.querySelector('.ab-stage');
  if (!stage || !stage.offsetWidth || document.hidden) return;
  const box = stage.getBoundingClientRect();
  if (box.bottom < 0 || box.top > innerHeight) return;
  const [a, b, what] = ABOUT_TRIPS[aboutNow.trip++ % ABOUT_TRIPS.length];
  dressStage(a, b, what);
  const [from, to] = stage.querySelectorAll('.ab-dev > i');
  const at = (el) => { const r = el.getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height / 2]; };
  const [x1, y] = at(from);
  const [x2] = at(to);
  const fly = stage.querySelector('.ab-fly');
  const path = stage.querySelector('path');
  path.setAttribute('d', `M${x1} ${y}Q${(x1 + x2) / 2} ${y - 120} ${x2} ${y}`);
  const spring = 'cubic-bezier(0.3, 1.6, 0.5, 1)';
  [from, to].forEach((el, i) => el.animate([{ opacity: 0, transform: 'scale(0.3)' }, { opacity: 1, transform: 'none' }], { duration: 550, delay: i * 120, easing: spring, fill: 'backwards' }));
  const place = (q, size) => `translate(${(x1 + (x2 - x1) * q).toFixed(1)}px, ${(y - 240 * q * (1 - q)).toFixed(1)}px) scale(${size})`;
  const way = Array.from({ length: 17 }, (_, i) => { const q = i / 16; const ease = q * q * (3 - 2 * q); return { transform: place(ease, 1), offset: 0.26 + q * 0.64 }; });
  fly.animate([{ transform: place(0, 0), easing: spring }, ...way, { transform: place(1, 0) }], { duration: 2300, delay: 350, fill: 'both' }).finished.then(() => {
    to.animate([{ transform: 'none' }, { transform: 'scale(1.3) rotate(18deg)', offset: 0.35 }, { transform: 'none' }], { duration: 650 });
    const bits = stage.querySelector('.ab-bits');
    bits.style.transform = `translate(${x2}px, ${y}px)`;
    throwBits(bits, 10, 0, 60);
  }).catch(() => {});
}

function aboutMoves(on) {
  for (const x of aboutNow.timers) clearInterval(x);
  aboutNow.timers = [];
  aboutNow.moving = on;
  if (!on) return;
  renderAbout();
  holdBelt(false);
  if (!motionOn()) { dressStage(0, 3, 'image'); return; }
  runTrip();
  const step = () => { [...document.querySelectorAll('.ab-steps li')].forEach((x, i) => x.classList.toggle('on', i === aboutNow.step % 3)); aboutNow.step++; };
  step();
  aboutNow.timers = [setInterval(runTrip, 4100), setInterval(step, 2400)];
}

const followAbout = () => {
  const on = currentScreen() === 'settings' && !$('settings-about').hidden && !state.settingsSearch;
  if (on !== aboutNow.moving || (on && aboutNow.lang !== I18N.current)) aboutMoves(on);
};

const holdBelt = (on) => { document.querySelector('.ab-belt').classList.toggle('is-held', on); };

/* FILE TYPES */

function openTypeCard(n) {
  const [, name, pic, ends, , where, can] = ABOUT_TYPES[n];
  const box = $('type-card');
  const e = (x) => escapeHtml(t(x));
  box.innerHTML = `<div class="tc-head"><i>${icon(pic)}</i><h2 id="type-name">${e(name)}</h2><button class="file-x" aria-label="${e('Close')}">&#10005;</button></div>
    <h3>${e('Endings')}</h3><div class="tc-ends">${ends.split(' ').map((x) => `<b>.${x}</b>`).join('')}</div>
    <h3>${e('Where you find them')}</h3><ul>${where.split(' ').map((x) => `<li><i>${aboutIcon(ABOUT_PLACE_ICONS[x])}</i><span>${e(ABOUT_PLACES[x])}</span></li>`).join('')}</ul>
    <h3>${e('In DropNet you can')}</h3><p>${e(can)}</p>`;
  box.querySelector('button').onclick = closeTypeCard;
  holdBelt(true);
  openCard('type-overlay');
  box.scrollTop = 0;
  box.querySelector('button').focus({ preventScroll: true });
}

function closeTypeCard() {
  if ($('type-overlay').hidden) return false;
  closeCard('type-overlay');
  holdBelt(false);
  return true;
}

const typeOfEnding = (end) => ABOUT_TYPES.findIndex((x) => x[3].split(' ').includes(end) || x[4].split(' ').includes(end));

function answerEnding() {
  const end = $('about-ending').value.trim().toLowerCase().split('.').pop().replace(/[^a-z0-9]/g, '').slice(0, 12);
  const box = $('about-answer');
  const buttons = (list) => `<div class="ab-more">${list.map((x) => `<button data-end="${x}">.${x}</button>`).join('')}</div>`;
  if (!end) { box.innerHTML = buttons(['heic', 'psd', 'epub', 'stl']); return; }
  const n = typeOfEnding(end);
  const more = ABOUT_TYPES.flatMap((x) => `${x[3]} ${x[4]}`.trim().split(' ')).filter((x) => x !== end && x.startsWith(end)).slice(0, 5);
  const shown = isRtl() ? `\u2066.${end}\u2069` : '.' + end; // or the dot moves to the other side
  box.replaceChildren();
  if (n >= 0 || !more.length) {
    const el = document.createElement(n >= 0 ? 'button' : 'div');
    el.className = 'ab-answer' + (n >= 0 ? '' : ' is-no');
    el.innerHTML = `<i>${icon(n >= 0 ? ABOUT_TYPES[n][2] : 'upload')}</i><span><b></b><small></small></span>`;
    el.querySelector('b').textContent = n >= 0 ? t('Yes, {end} opens', { end: shown }) : t('It can still send {end}', { end: shown });
    el.querySelector('small').textContent = n >= 0 ? t(ABOUT_TYPES[n][1]) : t('DropNet cannot open it yet, but any file can be sent.');
    if (n >= 0) el.onclick = () => openTypeCard(n);
    box.append(el);
  }
  if (more.length) box.insertAdjacentHTML('beforeend', buttons(more));
}

/* A TINY DROPNET in Appearance: it shows every change at once, and how it was before */

const tiny = { before: null, held: null };

function renderTiny() {
  const box = $('tiny-screens');
  if (!box.children.length) {
    const page = (inner, at) => `<div class="ti-page ti-${at}"><u></u>${inner}<div class="ti-dock">${'<i></i>'.repeat(3)}</div></div>`;
    const line = (n) => `<div class="ti-row"><i class="ti-pic${n}"></i><s></s></div>`;
    box.innerHTML = page('<div class="ti-a"><i></i><b></b></div><div class="ti-b"><i></i><b></b></div>', 1) + page(`<div class="ti-add"><i></i><s></s></div>${line(1)}${line(2)}${line(3)}`, 2) + page('<p>Aa</p><p>Abc</p><p class="me">Aa</p><p class="me">Abc</p>', 3);
  }
  const words = box.querySelectorAll('.ti-a b, .ti-b b');
  words[0].textContent = t('Drop');
  words[1].textContent = t('Pick up');
  if (tiny.held) return;
  const same = !tiny.before || (JSON.stringify(tiny.before.set) === JSON.stringify(lookNow().set) && tiny.before.pic === lookNow().pic && tiny.before.text === state.settings.textSize);
  $('btn-tiny').disabled = same;
  $('btn-tiny').textContent = t(same ? 'Change something and compare' : 'Hold to see how it was');
}

const fullLook = () => ({ ...lookNow(), text: state.settings.textSize });

// Only what is seen changes: nothing is saved, and the settings below stay where they are.
function dressAs(look) {
  Object.assign(state.settings, look.set, { textSize: look.text });
  if (look.set.wallpaper === 'custom' && look.pic) state.wallpaperData = look.pic;
  applySettings(true);
}

function holdTiny(on) {
  const btn = $('btn-tiny');
  if (on) {
    if (tiny.held || btn.disabled || !tiny.before) return;
    tiny.held = fullLook();
    dressAs(tiny.before);
    btn.textContent = t('This is how it was');
  } else if (tiny.held) {
    const back = tiny.held;
    tiny.held = null;
    dressAs(back);
    renderTiny();
  }
  btn.classList.toggle('is-held', !!tiny.held);
}

function followTiny() {
  const on = currentScreen() === 'settings' && settingsTabNow() === 'look' && !state.settingsSearch;
  if (on && !tiny.before) tiny.before = fullLook();
  if (!on) { holdTiny(false); tiny.before = null; }
  renderTiny();
}

function installAbout() {
  const btn = $('btn-tiny');
  // The button, or the little screens, which stay in sight
  for (const el of [btn, $('tiny-screens')]) {
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); holdTiny(true); });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    for (const what of ['pointerup', 'pointercancel']) el.addEventListener(what, () => holdTiny(false));
  }
  for (const what of ['blur', 'keyup']) btn.addEventListener(what, () => holdTiny(false));
  btn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); holdTiny(true); } });
  window.addEventListener('scroll', () => { $('tiny').classList.toggle('is-small', window.scrollY > 150); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden) holdTiny(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && closeTypeCard()) { e.preventDefault(); e.stopPropagation(); } }, true);
}
