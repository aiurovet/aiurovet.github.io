/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Trying DropNet alone: a pretend phone beside yours. Nothing is sent here.

'use strict';

const TRY_CODE = 'K7M2X';
const TRY_FILES = [['cabin', 'Cabin photo'], ['document', 'Trip plan'], ['audio', 'Campfire song']];
const trying = { run: 0, file: null, typed: '', back: null };

const tryPic = ([pic], more = '') => `<i class="tr-pic ${more}${MINI_ART[pic] ? '' : ' is-' + pic}">${MINI_ART[pic] ? miniArt(pic) : icon(pic)}</i>`;

function tellTry(step, title, text, who) {
  $('try-title').textContent = t(title, { name: 'Sam' });
  $('try-text').textContent = t(text);
  [...$('try-dots').children].forEach((x, i) => x.classList.toggle('on', step === 3 || i === step));
  $('try-mine').parentElement.classList.toggle('is-now', who === 'mine');
  $('try-other').parentElement.classList.toggle('is-now', who === 'other');
  if (motionOn()) $('try-title').animate([{ opacity: 0, transform: `translateX(${isRtl() ? -40 : 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 400, easing: EASE_OUT });
}

function openTry() {
  trying.back = document.activeElement;
  openCard('try-overlay');
  startTry();
}

function closeTry() {
  if ($('try-overlay').hidden) return false;
  trying.run++;
  closeCard('try-overlay');
  if (trying.back && trying.back.isConnected) trying.back.focus({ preventScroll: true });
  return true;
}

function startTry() {
  trying.run++;
  trying.typed = '';
  $('try-end').hidden = true;
  tellTry(0, 'Tap a file to drop it', 'This is your device, with a few files on it.', 'mine');
  $('try-mine').innerHTML = TRY_FILES.map((x, i) => `<button class="tr-file" data-i="${i}">${tryPic(x)}<span>${escapeHtml(t(x[1]))}</span></button>`).join('');
  $('try-other').innerHTML = '<i class="tr-pal who-pic">S</i><b>Sam</b>';
  dressWho($('try-other').firstChild, { s: 'clover', h: 20, c: 100 });
  $('try-mine').firstChild.focus({ preventScroll: true });
}

function tryKeys() {
  const keys = ['2', 'K', 'X', '7', 'M'].map((c) => `<button data-c="${c}"${trying.typed.includes(c) ? ' disabled' : ''}>${c}</button>`).join('');
  $('try-other').innerHTML = `<div class="tr-boxes" dir="ltr">${[...TRY_CODE].map((c, i) => `<b class="${i < trying.typed.length ? 'in' : ''}">${trying.typed[i] || ''}</b>`).join('')}</div><div class="tr-keys" dir="ltr">${keys}<button class="tr-scan" aria-label="${escapeHtml(t('Scan QR code'))}">${icon('camera')}</button></div>`;
}

function onTryMine(e) {
  const btn = e.target.closest('.tr-file');
  if (!btn) return;
  trying.file = TRY_FILES[btn.dataset.i];
  playEvent('soundFiles');
  $('try-mine').innerHTML = `<i class="tr-code">${TRY_CODE}</i><small>${escapeHtml(t('Your room is open'))}</small>`;
  tryKeys();
  tellTry(1, 'Type the code on the other phone', 'Or tap the camera to scan the QR code.', 'other');
}

function onTryOther(e) {
  const btn = e.target.closest('button');
  if (!btn) return;
  if (btn.classList.contains('tr-pick')) { flyTry(btn); return; }
  const { c } = btn.dataset;
  if (c && TRY_CODE[trying.typed.length] !== c) {
    if (motionOn()) btn.animate([0, -7, 7, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), 300);
    return;
  }
  trying.typed = c ? trying.typed + c : TRY_CODE;
  tryKeys();
  if (trying.typed !== TRY_CODE) return;
  const { run } = trying;
  const here = () => run === trying.run && !$('try-overlay').hidden;
  for (const x of $('try-other').querySelectorAll('button')) x.disabled = true;
  const go = () => {
    if (!here()) return;
    tellTry(2, '{name} can see your file', 'Tap Pick up, and it comes over.', 'other');
    $('try-mine').innerHTML = `<i class="tr-pal who-pic">S</i><b>Sam</b><small>${escapeHtml(t('In the room'))}</small>`;
    dressWho($('try-mine').firstChild, { s: 'clover', h: 20, c: 100 });
    $('try-other').innerHTML = `${tryPic(trying.file, 'tr-got')}<b>${escapeHtml(t(trying.file[1]))}</b><button class="tr-pick">${escapeHtml(t('Pick up'))}</button>`;
    $('try-other').querySelector('.tr-pick').focus({ preventScroll: true });
  };
  if (!motionOn()) { playEvent('soundJoin'); setTimeout(go, 400); return; }
  setTimeout(() => {
    if (!here()) return;
    showArrival('Sam', '', { s: 'clover', h: 20, c: 100 });
    const { soundJoin } = state.settings;
    if (SOUND_SETS[soundJoin]) playSet(soundJoin, 'soundJoin', ARRIVE_MS * ARRIVE_HIT / 1000); else playEvent('soundJoin');
    const wait = setInterval(() => { if ($('arrive').hidden) { clearInterval(wait); go(); } }, 120);
  }, 260);
}

function flyTry(btn) {
  const { run } = trying;
  btn.disabled = true;
  const pic = $('try-other').querySelector('.tr-got');
  const box = $('try-pair').getBoundingClientRect();
  const at = (el) => { const [x, y] = middleOf(el); return [x - box.left, y - box.top]; };
  const [x1, y1] = at($('try-mine'));
  const [x2, y2] = at(pic);
  const end = () => {
    if (run !== trying.run) return;
    pic.style.opacity = '';
    btn.remove();
    $('try-other').append(Object.assign(document.createElement('small'), { textContent: t('Saved on the phone') }));
    playEvent('soundDone');
    haptic([14, 50, 20]);
    tellTry(3, 'That is all there is to it', 'With a real phone it works just like this.', '');
    $('try-end').hidden = false;
    $('try-end').lastElementChild.focus({ preventScroll: true });
    if (!motionOn()) return;
    pic.animate([{ transform: 'scale(0.5)' }, { transform: 'scale(1.25) rotate(14deg)', offset: 0.4 }, { transform: 'none' }], 700);
    const bits = $('try-pair').querySelector('.tr-bits');
    bits.style.transform = `translate(${x2}px, ${y2}px)`;
    throwBits(bits, 16, 0, 70);
  };
  if (!motionOn()) { end(); return; }
  pic.style.opacity = 0.25;
  const fly = document.createElement('div');
  fly.className = 'tr-fly';
  fly.innerHTML = tryPic(trying.file);
  $('try-pair').append(fly);
  const done = () => { fly.remove(); end(); };
  fly.animate(Array.from({ length: 21 }, (_, i) => { const q = i / 20; return { transform: `translate(${x1 + (x2 - x1) * q}px, ${y1 + (y2 - y1) * q - Math.sin(q * Math.PI) * 110}px) rotate(${q * 360}deg) scale(${Math.min(1, 0.3 + q * 4)})` }; }), { duration: 1400, easing: 'cubic-bezier(0.5, 0, 0.3, 1)' }).finished.then(done, () => fly.remove());
}

function installTry() {
  $('try-mine').onclick = onTryMine;
  $('try-other').onclick = onTryOther;
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('arrive').hidden && closeTry()) { e.preventDefault(); e.stopPropagation(); } }, true);
}
