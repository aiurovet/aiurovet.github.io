/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Many files in one neat pile, what has landed already, and open rooms on the first page.

'use strict';

/* THE PILE */

const PILE_SHOWS = 6;                        // fewer files lie beside each other anyway
const pile = { on: false, from: 10 };        // as many as this, added at once, become a pile
const isPiled = () => pile.on && !isGuest() && state.files.length >= PILE_SHOWS && state.filter === 'all';
const PILE_WAY = [[-26, -34, 6], [21, 36, 8], [-13, -16, -16], [11, 20, -10], [0, 0, 4]];

function renderPile(fresh) {
  const on = isPiled();
  const box = $('drop-pile');
  box.hidden = !on;
  $('drop-file-list').hidden = on;
  $('btn-pile').hidden = on || isGuest() || state.files.length < pile.from || state.filter !== 'all';
  if (!on) return;
  const top = sortFiles(state.files).slice(0, 5).reverse();
  const key = [state.files.length, ...top.map((f) => `${f.uid} ${(f.thumb || '').length}`), I18N.current].join();
  if (box.dataset.key === key && !fresh) return;
  box.dataset.key = key;
  box.innerHTML = `<span class="heap">${top.map((f, i) => { const [turn, x, y] = PILE_WAY[i + 5 - top.length]; return `<span class="file-icon${f.thumb ? ' has-thumb' : ''}" style="transform:translate(${x}px, ${y}px) rotate(${turn}deg)">${f.thumb ? '<img alt="">' : icon(byCat(f.category).icon)}</span>`; }).join('')}</span><b></b><small></small>`;
  const withPic = top.filter((f) => f.thumb);
  box.querySelectorAll('img').forEach((img, i) => { img.src = withPic[i].thumb; });
  box.querySelector('b').textContent = t('{n} files', { n: state.files.length });
  box.querySelector('small').textContent = t('Tap to spread them out');
  if (!fresh || !motionOn()) return;
  [...box.querySelectorAll('.file-icon')].forEach((x, i) => x.animate([{ opacity: 0, transform: `translate(${i % 2 ? 150 : -150}px, 200px) rotate(${i % 2 ? 120 : -120}deg) scale(0.4)` }, { opacity: 1, transform: x.style.transform }], { duration: 600, delay: i * 70, fill: 'backwards', easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' }));
}

function pileFiles(on) {
  const from = $('drop-pile').getBoundingClientRect();
  pile.on = on;
  renderPile(on);
  renderFlickHint();
  if (on) { $('drop-pile').focus({ preventScroll: true }); return; }
  const rows = [...$('drop-file-list').children];
  if (rows[0]) rows[0].querySelector('.file-icon').focus({ preventScroll: true });
  if (!motionOn()) return;
  rows.slice(0, 16).forEach((x, i) => {
    const r = x.getBoundingClientRect();
    if (r.top > innerHeight + 200) return;
    x.animate([{ opacity: 0, transform: `translateY(${from.top + 90 - r.top - r.height / 2}px) scale(0.5) rotate(${i % 2 ? 9 : -9}deg)` }, { opacity: 1, transform: 'none' }], { duration: 540, delay: i * 30, fill: 'backwards', easing: 'cubic-bezier(0.2, 1.2, 0.4, 1)' });
  });
}

/* FILE BY FILE: what has landed can be opened while the rest is still coming */

const TRAY_MAX = 24;
const tray = { start: 0, uids: [] };

function noteLanded(f) {
  const { batch } = state.rx;
  if (!f || !f.uid || state.live || !batch) return;
  if (tray.start !== batch.start) { tray.start = batch.start; tray.uids = []; $('rx-tray').replaceChildren(); }
  if (tray.uids.includes(f.uid) || tray.uids.length >= TRAY_MAX) return;
  tray.uids.push(f.uid);
  const btn = document.createElement('button');
  const thumb = thumbOf(f);
  btn.className = 'tray-file' + (thumb ? ' has-thumb' : '');
  btn.innerHTML = thumb ? '<img alt="">' : icon(byCat(f.category).icon);
  if (thumb) btn.firstChild.src = thumb;
  btn.setAttribute('aria-label', `${t('Open')}: ${f.name}`);
  btn.title = f.name;
  btn.onclick = (e) => {
    e.stopPropagation(); // the box around it opens the list of what is loading
    const now = state.rx.files.find((x) => x.uid === f.uid);
    if (now) openPreview(now, document.querySelector(`#rx-file-list .file-row[data-uid="${f.uid}"]`));
  };
  const from = iconOf(f.uid, '')?.getBoundingClientRect();
  $('rx-tray').append(btn);
  const to = btn.getBoundingClientRect();
  if (!isBold() || !motionOn() || !to.width || !from || from.bottom < 0 || from.top > innerHeight || document.body.classList.contains('is-rushing')) return;
  const fly = btn.cloneNode(true);
  fly.classList.add('is-flying');
  document.body.append(fly);
  btn.style.opacity = 0;
  const [x1, y1, x2, y2] = [from.left + from.width / 2, from.top + from.height / 2, to.left + to.width / 2, to.top + to.height / 2];
  const end = () => { fly.remove(); btn.style.opacity = ''; };
  fly.animate(Array.from({ length: 17 }, (_, i) => { const q = i / 16; return { transform: `translate(${(x1 + (x2 - x1) * q).toFixed(1)}px, ${(y1 + (y2 - y1) * q - Math.sin(q * Math.PI) * 60).toFixed(1)}px) rotate(${q * 360}deg) scale(${1 + Math.sin(q * Math.PI) * 0.5})` }; }), { duration: 620, easing: 'cubic-bezier(0.45, 0, 0.3, 1)' }).finished.then(end, end);
  setTimeout(end, 1500);
}

/* HOME: a trusted device has a room open */

function renderHomeRoom() {
  const pair = nearbyWanted() && sortedPairs().find((p) => p.admit && openRooms.has(p.id));
  const btn = $('home-room');
  btn.hidden = !pair;
  if (!pair) return;
  const name = pairName(pair);
  $('home-room-text').textContent = t('{name} has a room open', { name });
  const pic = btn.querySelector('.who-pic');
  pic.textContent = firstLetter(name);
  dressWho(pic, cleanWho(pair.look) || guessWho(name));
  btn.onclick = () => { Main.onClickPick(); joinOpenRoom(pair.id); };
}
