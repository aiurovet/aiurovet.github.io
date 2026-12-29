/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The shared clipboard: text from one of my devices to the others, with one tap on each side.

'use strict';

/* SHARED CLIPBOARD */

// Never written down anywhere, because a clipboard often holds something private.
const CLIP_MAX = 200000;
const CLIP_MINUTES = 10;
const V90 = '0.2.90';
const clip = { text: '', from: '', timer: null };

function linkIsNew(link) {
  return !!link.version && compareVersions(link.version, V90) >= 0;
}

function clipLinks() {
  return pairsOf(ME).filter((p) => p.admit).map((p) => bestLink(p.id)).filter((x) => x && linkIsNew(x));
}

function renderClip() {
  const mine = pairsOf(ME).length > 0;
  $('clip-card').hidden = !mine;
  if (!mine) return;
  const n = clipLinks().length;
  $('clip-desc').textContent = n ? t('Copy something, then send it to your other devices.') : t('None of your other devices is online');
  $('btn-clip-send').classList.toggle('is-off', !n);
  $('clip-in').hidden = !clip.text;
  if (!clip.text) return;
  $('clip-from').textContent = t('From {name}', { name: clip.from });
  $('clip-text').textContent = clip.text.length > 300 ? clip.text.slice(0, 300) + '\u2026' : clip.text;
  const link = linkOf(clip.text);
  $('clip-open').hidden = !link;
  if (link) $('clip-open').href = link; else $('clip-open').removeAttribute('href');
}

// Browsers let a page read the clipboard only right after a tap, and some not at all.
async function sendClip() {
  if (!clipLinks().length) { toast(t('None of your other devices is online')); return; }
  let text = null;
  try { text = await navigator.clipboard.readText(); } catch (err) { /* not allowed here */ }
  if (text === null) {
    $('clip-input').value = '';
    openCard('clip-overlay');
    return;
  }
  if (!text.trim()) { toast(t('There is no text on the clipboard')); return; }
  giveClip(text);
}

function giveClip(text) {
  if (text.length > CLIP_MAX) { toast(t('That text is too long. Send it as a file')); return; }
  const links = clipLinks();
  for (const link of links) link.conn.send({ t: 'clip', text });
  toast(links.length ? t('Sent to {name}', { name: links.map(linkName).join(', ') }) : t('None of your other devices is online'));
}

function confirmClip() {
  const text = $('clip-input').value;
  if (!text.trim()) return;
  closeCard('clip-overlay');
  $('clip-input').value = '';
  giveClip(text);
}

function onClip(link, msg) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || !pair.admit || pair.person !== ME || typeof msg.text !== 'string' || !msg.text.trim() || msg.text.length > CLIP_MAX) return;
  clip.text = msg.text;
  clip.from = deviceLabel(pair);
  clearTimeout(clip.timer);
  clip.timer = setTimeout(forgetClip, CLIP_MINUTES * 60000);
  renderClip();
  haptic([12]);
  // The text itself is not shown in a notification: others may see the screen.
  const news = t('Text from {name}. Tap Copy to use it here', { name: clip.from });
  if (currentScreen() === 'home') { $('clip-card').scrollIntoView({ block: 'nearest' }); toast(news); } else {
    toast(news, true);
  }
  notifyHidden('transfers', 'DropNet', news, 'clip', 'home');
}

function copyClip() {
  if (clip.text) copyText(clip.text, t('Text copied'));
}

function forgetClip() {
  clearTimeout(clip.timer);
  clip.text = clip.from = '';
  renderClip();
}
