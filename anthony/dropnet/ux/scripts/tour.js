/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The tour for people who are new here. It can be taken again in Settings, under About.

'use strict';

/* TOUR */

const TOUR_KEY = 'dropnet-tour';            // 'new' until it was shown, then 'seen'
// Skip goes to the first step of the next topic.
const TOUR = [
  { topic: 'welcome', icon: 'spark', title: 'Welcome to DropNet', text: 'Send files straight between devices near you. They are never stored on a server.' },
  { topic: 'send', icon: 'upload', title: 'Choose what to send', text: 'Tap Drop files, then add files, folders, photos, videos or text. You can also use the camera or paste.' },
  { topic: 'send', icon: 'monitor', title: 'Open the room', text: 'Tap Drop on the network. You get a room code, a QR code and a link for the other device.' },
  { topic: 'pick', icon: 'phone', title: 'Join on the other device', text: 'Tap Pick up files, then type the code or scan the QR code. The sender checks the PIN and taps Accept.' },
  { topic: 'pick', icon: 'eye', title: 'Look first, then keep', text: 'Tap a photo or video to look at it. Tap Pick up file to save it on your device.' },
  { topic: 'chat', icon: 'mic', title: 'Chat in the room', text: 'Write messages, or hold the microphone to send a voice message. The chat is cleared when the room closes.' },
  { topic: 'trust', icon: 'lock', title: 'Trust your own devices', text: 'Trusted devices can join without a PIN, and you can send to them without typing a code.' },
  { topic: 'vanish', icon: 'tag', title: 'Files that disappear', text: 'Choose for each file whether it goes after one pick-up or after some time. Copies that were already picked up stay.' },
  { topic: 'end', icon: 'check', title: 'You are ready', text: 'You can take this tour again in Settings, under About.' },
];

const tour = { at: -1, back: null };

function tourFlag(value) {
  try {
    if (value) localStorage.setItem(TOUR_KEY, value);
    return localStorage.getItem(TOUR_KEY);
  } catch (err) {
    return 'seen'; // without storage it would come up every time
  }
}

// Runs before anything is saved, so whoever has used DropNet before is not interrupted.
function noteNewcomer() {
  if (tourFlag()) return;
  let used = true;
  try { used = Object.keys(localStorage).some((k) => k.startsWith('dropnet')); } catch (err) { /* storage blocked */ }
  tourFlag(used ? 'seen' : 'new');
}

// Waits for a quiet moment on the home screen: someone who came with a room link is busy.
function offerTour() {
  if (tourFlag() !== 'new') return;
  const timer = setInterval(() => {
    if (tourFlag() !== 'new') { clearInterval(timer); return; }
    const busy = document.hidden || state.live || state.rx.token || currentScreen() !== 'home' || !$('intro').hidden || readInvites().some((x) => x.role === 'guest')
      || document.querySelector('.join-request-overlay:not([hidden])');
    if (busy) return;
    clearInterval(timer);
    startTour();
  }, 1200);
}

function startTour() {
  tourFlag('seen');
  tour.back = document.activeElement;
  const ov = $('tour-overlay');
  ov.hidden = false;
  void ov.offsetWidth;
  ov.classList.add('open');
  showTour(0);
}

function nextTopic() {
  const { topic } = TOUR[tour.at];
  return TOUR.findIndex((x, i) => i > tour.at && x.topic !== topic);
}

function showTour(i) {
  const step = TOUR[i];
  if (!step) return;
  tour.at = i;
  const last = i === TOUR.length - 1;
  $('tour-icon').innerHTML = icon(step.icon);
  $('tour-title').textContent = t(step.title);
  $('tour-text').textContent = t(step.text);
  $('tour-count').textContent = t('{n} of {all}', { n: i + 1, all: TOUR.length });
  $('btn-tour-back').hidden = i === 0;
  $('btn-tour-skip').hidden = last;
  $('btn-tour-exit').hidden = last;
  $('btn-tour-next').textContent = t(last ? 'Done' : 'Next');
  $('btn-tour-next').focus({ preventScroll: true });
}

function stepTour(how) {
  if (how === 'back') showTour(tour.at - 1);
  else if (how === 'skip') showTour(nextTopic());
  else if (tour.at === TOUR.length - 1) endTour();
  else showTour(tour.at + 1);
}

function endTour() {
  const ov = $('tour-overlay');
  ov.classList.remove('open');
  ov.hidden = true;
  tour.at = -1;
  if (tour.back && tour.back.isConnected && tour.back !== document.body) tour.back.focus({ preventScroll: true });
  tour.back = null;
}

function onTourKey(e) {
  if (e.key === 'Escape') endTour();
  else if (e.key === 'ArrowRight' && tour.at < TOUR.length - 1) stepTour('next');
  else if (e.key === 'ArrowLeft') stepTour('back');
  else return;
  e.preventDefault();
}
