/*
  Copyright (C) Alexander Iurovetski 2027
  All rights reserved under MIT license (see LICENSE file)
*/

// Smaller choices in the settings: how loud, how strong, how small and which names.

'use strict';

const PHOTO_SIZES = { small: [1280, 0.78], medium: [2048, 0.82], large: [3200, 0.86] }; // the long side, and how good
const CHOICES = { photoSize: Object.keys(PHOTO_SIZES), vibration: ['off', 'light', 'strong'], nameAdd: ['none', 'date', 'from', 'both'] };

function cleanChoices(s) {
  for (const [k, list] of Object.entries(CHOICES)) if (!list.includes(s[k])) s[k] = DEFAULT_SETTINGS[k];
  s.volume = Number.isFinite(s.volume) ? Math.min(100, Math.max(0, Math.round(s.volume))) : DEFAULT_SETTINGS.volume;
}

/* HOW LOUD */

// Everything DropNet plays goes through here. 50 is as loud as the sounds were made, 100 twice as loud.
function soundOut(ctx) {
  if (!ctx.dropnetOut) {
    ctx.dropnetOut = ctx.createGain();
    ctx.dropnetOut.connect(ctx.destination);
  }
  ctx.dropnetOut.gain.value = state.settings.volume / 50;
  return ctx.dropnetOut;
}

function onVolume(save) {
  state.settings.volume = Number($('set-volume').value);
  showVolume();
  if (!save) return;
  saveSettings();
  playSound(state.settings.soundFiles === 'none' ? 'bells' : state.settings.soundFiles);
}

function showVolume() {
  const { volume } = state.settings;
  $('set-volume').value = volume;
  $('volume-note').textContent = volume ? volume + '%' : t('No sound');
}

/* HOW STRONG */

const canVibrate = () => !!navigator.vibrate && window.matchMedia('(pointer: coarse)').matches;

// Patterns are [buzz, pause, buzz…] and made for "light"
function buzzOf(pattern, how = state.settings.vibration) {
  if (how === 'off') return null;
  return how === 'strong' ? pattern.map((x, i) => (i % 2 ? x : Math.max(32, Math.round(x * 2.4)))) : pattern;
}

function onVibration(how) {
  Main.onClickSetting('vibration', how);
  haptic([18, 60, 18]);
}

/* WHICH NAMES */

// "Photo.jpg" becomes "Photo from Anthony 2027-01-02.jpg". `from` can be empty.
function savedName(name, from, at = Date.now()) {
  const how = state.settings.nameAdd;
  if (how === 'none') return name;
  const dot = name.lastIndexOf('.') > 0 ? name.lastIndexOf('.') : name.length;
  let out = name.slice(0, dot);
  const who = String(from || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40).replace(/\.+$/, '');
  if (how !== 'date' && who) out = t('{name} from {who}', { name: out, who });
  if (how !== 'from') out += ' ' + dayOf(at);
  return out + name.slice(dot);
}

function renderChoices() {
  showVolume();
  $('vibration-part').hidden = !canVibrate();
  $('name-sample').textContent = t('For example: {name}', { name: savedName('Photo.jpg', myDevice()) });
}
