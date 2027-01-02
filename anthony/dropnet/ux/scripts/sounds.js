/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Which sound is played when, and a sound of your own. Your own is kept on this device and only heard here.

'use strict';

/* SOUNDS */

// f: pitch, to: where it slides, at: when, dur: how long, vol: how loud, type: the wave
const SOUNDS = {
  bells: ['Bells', [{ f: 523.25, at: 0, dur: 0.36, vol: 0.055 }, { f: 659.25, at: 0.06, dur: 0.4, vol: 0.065 }, { f: 783.99, at: 0.12, dur: 0.44, vol: 0.07 }, { f: 1046.5, at: 0.2, dur: 0.55, vol: 0.06 }]],
  two: ['Two notes', [{ f: 659.25, at: 0, dur: 0.22, vol: 0.055 }, { f: 987.77, at: 0.075, dur: 0.3, vol: 0.075 }]],
  pop: ['Pop', [{ f: 340, to: 920, at: 0, dur: 0.1, vol: 0.13 }]],
  drop: ['Water drop', [{ f: 420, to: 1500, at: 0, dur: 0.13, vol: 0.11 }, { f: 620, to: 1900, at: 0.16, dur: 0.1, vol: 0.06 }]],
  marimba: ['Marimba', [{ f: 392, at: 0, dur: 0.2, vol: 0.11 }, { f: 587.33, at: 0.11, dur: 0.2, vol: 0.11 }, { f: 783.99, at: 0.22, dur: 0.3, vol: 0.1 }]],
  arcade: ['Arcade', [{ f: 987.77, at: 0, dur: 0.09, vol: 0.035, type: 'square' }, { f: 1318.5, at: 0.09, dur: 0.32, vol: 0.035, type: 'square' }]],
  harp: ['Harp', [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1318.5].map((f, i) => ({ f, at: i * 0.055, dur: 0.5, vol: 0.045 }))],
  none: ['No sound', []],
};
const SOUND_IDS = () => [...Object.entries(SOUND_SETS), ...Object.entries(SOUNDS).map(([id, [name]]) => [id, name])];
const SOUND_EVENTS = { soundFiles: 'bells', soundJoin: 'meet', soundLeave: 'meet', soundChat: 'none', soundDone: 'harp' }; // the settings, and what they start with
const OWN_SOUND_KEY = 'dropnet-sound';
const OWN_SOUND_MS = 3000;
const ownSound = { buffer: null, from: '', step: '', recorder: null, stream: null, timer: 0, until: 0 };

function playEvent(event) {
  playSound(state.settings[event], SOUND_EVENTS[event], event);
}

function readyAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  audioCtx = audioCtx || new Ctx();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playSound(id, otherwise = 'bells', event = 'soundFiles') {
  if (SOUND_SETS[id]) { playSet(id, event); return; }
  if (id === 'own') {
    playOwnSound().then((ok) => { if (!ok) playSound(otherwise, 'bells', event); });
    return;
  }
  try {
    const ctx = readyAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.015;
    for (const tone of (SOUNDS[id] || SOUNDS[otherwise])[1]) {
      const start = t0 + tone.at;
      // A quiet second wave an octave higher makes it sound like a bell.
      for (const [times, level] of tone.type || tone.to ? [[1, 1]] : [[1, 1], [2, 0.22]]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = tone.type || (times === 1 ? 'sine' : 'triangle');
        osc.frequency.setValueAtTime(tone.f * times, start);
        if (tone.to) osc.frequency.exponentialRampToValueAtTime(tone.to, start + tone.dur);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(tone.vol * level, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.dur);
        osc.connect(gain);
        gain.connect(soundOut(ctx));
        osc.start(start);
        osc.stop(start + tone.dur + 0.02);
      }
    }
  } catch (err) { /* no sound here */ }
}

/* Your own */

function ownSoundData() {
  try {
    const data = localStorage.getItem(OWN_SOUND_KEY) || '';
    return /^data:audio\/(mp4|webm|ogg);base64,[A-Za-z0-9+/=]+$/.test(data) ? data : '';
  } catch (err) { return ''; }
}

async function openOwnSound() {
  const data = ownSoundData();
  const ctx = data && readyAudio();
  if (!ctx) return null;
  if (ownSound.from !== data) {
    const bytes = Uint8Array.from(atob(data.split(',')[1]), (c) => c.charCodeAt(0));
    ownSound.buffer = await ctx.decodeAudioData(bytes.buffer);
    ownSound.from = data;
  }
  return ownSound.buffer;
}

// Where the sound really starts, and how loud it gets
function heardIn(buffer) {
  const wave = buffer.getChannelData(0);
  let top = 0;
  for (const x of wave) top = Math.max(top, Math.abs(x));
  const first = wave.findIndex((x) => Math.abs(x) > top * 0.12);
  return { top, from: Math.max(0, first / buffer.sampleRate - 0.03) };
}

async function playOwnSound() {
  try {
    const buffer = await openOwnSound();
    if (!buffer) return false;
    const { top, from } = heardIn(buffer);
    const ctx = audioCtx;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = Math.min(8, 0.5 / Math.max(0.02, top));
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(soundOut(ctx));
    source.start(0, from, OWN_SOUND_MS / 1000);
    return true;
  } catch (err) { return false; }
}

async function recordOwnSound() {
  if (ownSound.step === 'recording') { ownSound.recorder.stop(); return; }
  if (ownSound.step) return;
  ownSound.step = 'opening';
  let stream = null;
  try {
    readyAudio();
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const type = VOICE_TYPES.find((x) => MediaRecorder.isTypeSupported(x));
    const recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
    const chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = () => {
      clearInterval(ownSound.timer);
      stopTracks(stream);
      ownSound.step = 'keeping';
      keepOwnSound(new Blob(chunks), (recorder.mimeType || 'audio/webm').split(';')[0]).catch(() => false).then((ok) => {
        ownSound.step = '';
        if (!ok) toast(t('Nothing was heard. Try again a little louder.'), true);
        renderSounds();
        if (ok) playOwnSound();
      });
    };
    recorder.start();
    Object.assign(ownSound, { step: 'recording', recorder, stream, until: Date.now() + OWN_SOUND_MS });
    haptic([18]);
    ownSound.timer = setInterval(() => {
      if (Date.now() >= ownSound.until || document.hidden) { if (recorder.state !== 'inactive') recorder.stop(); } else showRecording();
    }, 60);
  } catch (err) {
    stopTracks(stream);
    ownSound.step = '';
    toast(t('Could not use the microphone - check its permission in your browser'), true);
  }
  showRecording();
}

async function keepOwnSound(blob, type) {
  const before = ownSoundData();
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(`data:${type};base64,${String(reader.result).split(',')[1]}`);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
  localStorage.setItem(OWN_SOUND_KEY, data);
  const buffer = await openOwnSound().catch(() => null);
  if (buffer && heardIn(buffer).top > 0.01) return true;
  if (before) localStorage.setItem(OWN_SOUND_KEY, before); else localStorage.removeItem(OWN_SOUND_KEY);
  return false;
}

function forgetOwnSound() {
  try { localStorage.removeItem(OWN_SOUND_KEY); } catch (err) { /* ignore */ }
  for (const event of Object.keys(SOUND_EVENTS)) if (state.settings[event] === 'own') state.settings[event] = SOUND_EVENTS[event];
  saveSettings();
  renderSounds();
}

/* In the settings */

function showRecording() {
  const on = ownSound.step === 'recording';
  $('btn-own-record').textContent = t(on ? 'Stop' : ownSoundData() ? 'Record again' : 'Record');
  $('btn-own-record').classList.toggle('filled', on);
  $('btn-own-record').classList.toggle('tonal', !on);
  $('own-sound-bar').hidden = !on;
  $('own-sound-bar').firstElementChild.style.transform = `scaleX(${on ? Math.min(1, 1 - (ownSound.until - Date.now()) / OWN_SOUND_MS) : 0})`;
}

// One after the other, with the buzz that goes with it, to hear whether they are easy to tell apart.
async function playAllSounds() {
  const btn = $('btn-play-all');
  btn.disabled = true;
  for (const event of Object.keys(SOUND_EVENTS)) {
    if ($('sounds-card').hidden || currentScreen() !== 'settings') break;
    const row = $('set-' + event).closest('.settings-row');
    row.classList.add('sound-row-now');
    playEvent(event);
    if (state.settings[event] !== 'none') haptic([14, 35, 22]);
    await new Promise((resolve) => setTimeout(resolve, state.settings[event] === 'own' ? OWN_SOUND_MS + 200 : state.settings[event] === 'none' ? 500 : 1300));
    row.classList.remove('sound-row-now');
  }
  btn.disabled = false;
}

function renderSounds() {
  const own = !!ownSoundData();
  for (const event of Object.keys(SOUND_EVENTS)) {
    const el = $('set-' + event);
    el.replaceChildren(...[...SOUND_IDS(), ...(own ? [['own', 'My sound']] : [])].map(([id, name]) => new Option(t(name), id)));
    el.value = state.settings[event] === 'own' && !own ? SOUND_EVENTS[event] : state.settings[event];
  }
  renderSoundSets();
  $('own-sound').hidden = !canRecordVoice();
  $('btn-own-play').hidden = $('btn-own-forget').hidden = !own;
  showRecording();
}

function onSound(event, id) {
  state.settings[event] = id;
  saveSettings();
  playEvent(event);
}
