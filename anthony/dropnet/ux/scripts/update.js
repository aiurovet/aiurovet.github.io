/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Says when there is a new version, and what is new in it. Waits for a quiet moment, and never pushes.

'use strict';

/* UPDATES */

const UPDATE_EVERY_MS = 30 * 60000;
const news = { kind: '', version: '', list: [], at: -Infinity, timer: 0 }; // kind: 'new' is waiting, 'done' has just come

function stored(key, value) {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key) || '';
  } catch (err) { return ''; }
}

const isVersion = (x) => typeof x === 'string' && /^\d+(\.\d+)*$/.test(x);

// [[version, [note, ...]], ...] as it came from the internet: anything odd is left out.
function cleanNews(raw) {
  return (Array.isArray(raw) ? raw : []).slice(0, 10)
    .filter((x) => Array.isArray(x) && isVersion(x[0]) && Array.isArray(x[1]))
    .map(([version, notes]) => [version, notes.filter((n) => typeof n === 'string').slice(0, 15).map((n) => n.slice(0, 300))]);
}

function newsOfThisPage() {
  return [...document.querySelectorAll('.version-details')].map((x) => [
    x.querySelector('.version-summary').textContent.trim(),
    [...x.querySelectorAll('li')].map((li) => li.textContent.replace(/\s+/g, ' ').trim()),
  ]).filter((x) => isVersion(x[0]));
}

const newerThan = (list, version) => list.filter((x) => compareVersions(x[0], version) > 0);

async function lookForUpdate() {
  if (!/^https?:$/.test(location.protocol) || !navigator.onLine || performance.now() - news.at < UPDATE_EVERY_MS / 3) return;
  news.at = performance.now();
  try {
    const res = await fetch('version.json?check=' + Date.now(), { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    if (!isVersion(data.version) || compareVersions(data.version, VERSION) <= 0 || stored('dropnet-skip') === data.version) return;
    announce('new', data.version, newerThan(cleanNews(data.news), VERSION));
  } catch (err) { /* offline or not reachable: next time */ }
}

// DropNet always starts with the newest version, so most updates have already happened.
function noteUpdated() {
  const was = stored('dropnet-version') || (tourFlag() === 'new' ? VERSION : '0.7'); // 0.7 did not write it down
  if (!isVersion(was) || compareVersions(VERSION, was) <= 0) { stored('dropnet-version', VERSION); return; }
  announce('done', VERSION, newerThan(newsOfThisPage(), was));
}

function announce(kind, version, list) {
  if (news.kind === kind && news.version === version) return;
  Object.assign(news, { kind, version, list });
  hideNews();
  clearInterval(news.timer);
  news.timer = setInterval(followNews, 1000);
}

// Updating starts the page again, so not while there is a room, a file or a question.
function quietNow() {
  return !document.hidden && ['home', 'settings', 'learn'].includes(currentScreen()) && !sessionScreen() && !state.opening
    && !state.files.length && !state.texts.length && $('intro').hidden && !openDialogs().length && tourFlag() !== 'new';
}

function followNews() {
  const bar = $('update-bar');
  if (!news.kind) { clearInterval(news.timer); return; }
  if (quietNow() === !bar.hidden) return;
  if (!bar.hidden) { hideNews(); return; }
  $('update-title').textContent = t(news.kind === 'new' ? 'DropNet {version} is here' : 'Updated to DropNet {version}', { version: news.version });
  $('btn-update-now').hidden = news.kind !== 'new';
  $('btn-update-news').hidden = !news.list.length;
  fillNews();
  bar.hidden = false;
  if (news.kind === 'done') stored('dropnet-version', VERSION); // said once
  if (!motionOn()) return;
  const high = bar.offsetHeight + 14;
  bar.animate([{ opacity: 0, transform: `translateY(-${high}px) scale(0.9)`, pointerEvents: 'none' }, { opacity: 1, transform: 'none', pointerEvents: 'none' }], { duration: 480, easing: 'cubic-bezier(0.2, 1.15, 0.35, 1)' });
  $('screen-' + currentScreen()).animate([{ transform: `translateY(-${high}px)`, pointerEvents: 'none' }, { transform: 'none', pointerEvents: 'none' }], { duration: 420, easing: EASE_OUT });
}

function fillNews() {
  const box = $('update-list');
  box.hidden = true;
  $('btn-update-news').setAttribute('aria-expanded', 'false');
  box.replaceChildren(...news.list.flatMap(([version, notes]) => {
    const title = document.createElement('b');
    title.textContent = version;
    const list = document.createElement('ul');
    list.append(...notes.map((x) => Object.assign(document.createElement('li'), { textContent: x })));
    return news.list.length > 1 ? [title, list] : [list];
  }));
}

function toggleNews() {
  const box = $('update-list');
  const on = box.hidden;
  $('btn-update-news').setAttribute('aria-expanded', String(on));
  const before = $('screen-' + currentScreen()).getBoundingClientRect().top;
  box.hidden = !on;
  if (!motionOn()) return;
  const moved = before - $('screen-' + currentScreen()).getBoundingClientRect().top;
  $('screen-' + currentScreen()).animate([{ transform: `translateY(${moved}px)` }, { transform: 'none' }], { duration: 340, easing: EASE_OUT });
  if (on) box.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: EASE_OUT });
}

function hideNews() {
  $('update-bar').hidden = true;
}

function closeNews() {
  if (news.kind === 'new') stored('dropnet-skip', news.version);
  news.kind = '';
  hideNews();
}

function updateNow() {
  stored('dropnet-version', news.version); // they have seen what is new
  location.href = location.pathname + '?v=' + encodeURIComponent(news.version);
}

function installUpdates() {
  noteUpdated();
  setTimeout(lookForUpdate, 3000);
  setInterval(lookForUpdate, UPDATE_EVERY_MS);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) lookForUpdate(); });
}
