/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

'use strict';

/* SMALL BUILDING BLOCKS */

function smallButton(cls, label, text, onclick) {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = text;
  b.setAttribute('aria-label', label);
  b.title = label;
  b.onclick = onclick;
  return b;
}

function textBox(title, sub) {
  const main = document.createElement('span');
  main.className = 'person-main';
  const a = document.createElement('b');
  a.textContent = title;
  const b = document.createElement('span');
  b.className = 'settings-desc';
  b.textContent = sub;
  main.append(a, b);
  return main;
}

/* CARDS */

function openCard(id) {
  const ov = $(id);
  ov.hidden = false;
  void ov.offsetWidth;
  ov.classList.add('open');
}

function closeCard(id) {
  $(id).classList.remove('open');
  $(id).hidden = true;
}

/* One question with two or three answers. Resolves to 'yes', 'no' or 'extra'. */

let askDone = null;

function askCard({ title, text, yes, no, extra, danger }) {
  answerCard('no');
  $('ask-title').textContent = title;
  $('ask-text').textContent = text;
  $('btn-ask-yes').textContent = yes;
  $('btn-ask-yes').className = danger ? 'btn outlined danger' : 'btn filled';
  $('btn-ask-no').textContent = no;
  $('btn-ask-extra').hidden = !extra;
  $('btn-ask-extra').textContent = extra || '';
  openCard('ask-overlay');
  return new Promise((resolve) => { askDone = resolve; });
}

function answerCard(answer) {
  const done = askDone;
  askDone = null;
  closeCard('ask-overlay');
  if (done) done(answer);
}

/* LEARN */

let learnFrom = '';                         // the screen it was opened from

function openLearn(part) {
  for (const id of ['device-overlay', 'blocked-overlay']) closeCard(id);
  learnFrom = currentScreen();
  showScreen('learn');
  for (const el of document.querySelectorAll('#screen-learn details')) el.open = el.id === 'learn-' + part;
  if (part) $('learn-' + part).scrollIntoView({ block: 'start' });
}
