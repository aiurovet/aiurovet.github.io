/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Voice messages in the chat.

'use strict';

/* VOICE MESSAGES */

const VOICE_TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm', 'audio/ogg'];
const VOICE_MAX_S = 120;
const VOICE_MAX = 3 * 1024 * 1024;
const VOICE_LOG_MAX = 24 * 1024 * 1024;     // older messages lose their sound after this
const VOICE_HOLD_MS = 500;

const voice = { run: 0, step: '', dm: '', down: null, recorder: null, stream: null, chunks: [], began: 0, timer: null, made: null, playing: null };

function canRecordVoice() {
  return canUseCamera() && !!window.MediaRecorder;
}

function cleanVoice(v) {
  if (!v || !/^audio\/(mp4|webm|ogg)$/.test(v.type) || !Number.isFinite(v.secs)) return null;
  let data = null;
  if (v.data instanceof ArrayBuffer) data = v.data;
  else if (ArrayBuffer.isView(v.data)) data = v.data.buffer.slice(v.data.byteOffset, v.data.byteOffset + v.data.byteLength);
  if (data && (!data.byteLength || data.byteLength > VOICE_MAX)) return null;
  return { type: v.type, secs: Math.max(1, Math.min(VOICE_MAX_S, Math.round(v.secs))), data };
}

function trimVoices() {
  let sum = 0;
  for (let i = state.chat.length - 1; i >= 0; i--) {
    const v = state.chat[i].voice;
    if (!v || !v.data) continue;
    sum += v.data.byteLength;
    if (sum > VOICE_LOG_MAX) { stopVoicePlayer(state.chat[i]); v.data = null; }
  }
}

function minutes(s) {
  const n = Math.max(0, Math.floor(s));
  return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

/* Recording. step: '' | 'opening' | 'recording' | 'ready' */

function showVoice() {
  $('voice-bar').hidden = !voice.step;
  $('btn-voice').classList.toggle('filled', voice.step === 'recording');
  $('btn-voice').classList.toggle('tonal', voice.step !== 'recording');
  const secs = voice.step === 'recording' ? (Date.now() - voice.began) / 1000 : voice.made ? voice.made.secs : 0;
  $('voice-time').textContent = voice.step === 'opening' ? '' : (voice.step === 'recording' ? '\u25cf ' : '') + minutes(secs);
  $('voice-hint').textContent = voice.down && voice.step === 'recording' ? t('Let go to send, slide away to cancel') : '';
  $('btn-voice-cancel').hidden = $('btn-voice-send').hidden = !!voice.down;
  $('btn-voice-send').disabled = voice.step === 'opening' || !chatOnline();
}

async function startVoice() {
  if (voice.step) return;
  if (!chatOnline()) { toast(t('Not connected')); return; }
  const run = ++voice.run;
  voice.step = 'opening';
  voice.dm = state.dm;
  stopVoicePlayer(voice.playing);
  showVoice();
  let stream = null;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (run !== voice.run) { stopTracks(stream); return; }
    const type = VOICE_TYPES.find((x) => MediaRecorder.isTypeSupported(x));
    const recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 32000 });
    voice.stream = stream;
    voice.recorder = recorder;
    voice.chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size && run === voice.run) voice.chunks.push(e.data); };
    recorder.start(500);
  } catch (err) {
    stopTracks(stream);
    if (run !== voice.run) return;
    cancelVoice();
    toast(t('Could not use the microphone - check its permission in your browser'), true);
    return;
  }
  voice.step = 'recording';
  voice.began = Date.now();
  haptic([18]);
  voice.timer = setInterval(() => {
    if (Date.now() - voice.began >= VOICE_MAX_S * 1000 || document.hidden || currentScreen() !== 'chat') endVoice(false);
    else showVoice();
  }, 250);
  showVoice();
}

// Ends the recording and sends it, or keeps it until the person decides.
function endVoice(send) {
  if (voice.step === 'ready') { if (send) sendVoice(); return; }
  if (voice.step !== 'recording') return;
  const { run, recorder } = voice;
  const secs = (Date.now() - voice.began) / 1000;
  clearInterval(voice.timer);
  voice.step = 'opening'; // until the last piece has come
  voice.down = null;
  recorder.onstop = async () => {
    stopTracks(voice.stream);
    voice.stream = voice.recorder = null;
    if (run !== voice.run) return;
    const type = (recorder.mimeType || 'audio/webm').split(';')[0];
    const data = await new Blob(voice.chunks).arrayBuffer();
    if (run !== voice.run) return;
    voice.made = cleanVoice({ type, secs, data });
    if (!voice.made) { cancelVoice(); toast(t('Something went wrong - try again')); return; }
    voice.step = 'ready';
    if (send) sendVoice();
    else showVoice();
  };
  recorder.stop();
  showVoice();
}

function sendVoice() {
  if (!voice.made) return;
  if (!chatOnline()) { showVoice(); toast(t('Not connected')); return; }
  const { made } = voice;
  cancelVoice();
  postChat('Voice message', { voice: made });
}

// A recording belongs to the chat it was made in, and must never end up in another one.
function checkVoiceChat() {
  if (voice.step && voice.dm !== state.dm) cancelVoice();
}

function cancelVoice() {
  voice.run++;
  clearInterval(voice.timer);
  if (voice.recorder && voice.recorder.state !== 'inactive') { voice.recorder.onstop = null; voice.recorder.stop(); }
  stopTracks(voice.stream);
  voice.stream = voice.recorder = voice.made = voice.down = null;
  voice.chunks = [];
  voice.step = '';
  showVoice();
}

// Hold to talk and let go to send. A short tap, or the keyboard, records without holding.
function installVoiceButton() {
  const btn = $('btn-voice');
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  btn.addEventListener('pointerdown', (e) => {
    if (e.button || btn.disabled) return;
    if (voice.step) { endVoice(true); return; }
    voice.down = { at: Date.now(), x: e.clientX, y: e.clientY };
    try { btn.setPointerCapture(e.pointerId); } catch (err) { /* works without */ }
    startVoice();
  });
  btn.addEventListener('pointerup', (e) => {
    const { down } = voice;
    if (!down) return;
    voice.down = null;
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 80) { cancelVoice(); return; }
    if (voice.step === 'recording' && Date.now() - Math.max(down.at, voice.began) > VOICE_HOLD_MS) endVoice(true);
    else showVoice(); // goes on until Send is tapped
  });
  btn.addEventListener('pointercancel', () => { voice.down = null; showVoice(); });
  btn.addEventListener('click', (e) => { if (e.detail === 0) { if (voice.step) endVoice(true); else startVoice(); } });
}

/* Playing */

function stopVoicePlayer(entry) {
  if (!entry || !entry.audio) return;
  entry.audio.pause();
  URL.revokeObjectURL(entry.audio.src);
  entry.audio = null;
  if (voice.playing === entry) voice.playing = null;
}

function voiceBox(entry) {
  const box = document.createElement('div');
  box.className = 'voice-msg';
  box.innerHTML = '<button class="btn small tonal voice-play"></button><progress max="1" value="0"></progress><span></span>';
  const btn = box.querySelector('button');
  const paint = () => {
    const { audio } = entry;
    const on = !!audio && !audio.paused && !audio.ended;
    const at = audio && !audio.ended ? audio.currentTime : 0;
    btn.textContent = on ? '\u275a\u275a' : '\u25b6\ufe0e';
    btn.setAttribute('aria-label', t(on ? 'Pause' : 'Play'));
    box.querySelector('progress').value = Math.min(1, at / entry.voice.secs);
    box.querySelector('span').textContent = entry.voice.data ? minutes(at || entry.voice.secs) : t(entry.voice.asked ? 'Loading\u2026' : 'No longer available');
  };
  entry.paint = paint; // a new message redraws the list while this one plays
  btn.disabled = !entry.voice.data;
  btn.onclick = () => {
    if (entry.audio && !entry.audio.paused) { entry.audio.pause(); return; }
    if (voice.playing && voice.playing !== entry && voice.playing.audio) voice.playing.audio.pause();
    if (!entry.audio) {
      entry.audio = new Audio(URL.createObjectURL(new Blob([entry.voice.data], { type: entry.voice.type })));
      for (const ev of ['play', 'pause', 'ended', 'timeupdate']) entry.audio.addEventListener(ev, () => entry.paint());
    }
    voice.playing = entry;
    entry.audio.play().catch(() => toast(t('This browser cannot play this voice message'), true));
  };
  paint();
  return box;
}
