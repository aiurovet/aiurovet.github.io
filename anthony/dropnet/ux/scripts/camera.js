/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Taking a photo or recording a video to send. The camera stays inside this page, because
// phones may close a page that opens the camera app, and the room with it.

'use strict';

/* CAMERA */

const cam = { run: 0, stream: null, facing: 'environment', recorder: null, chunks: [], timer: null, file: null, url: '' };
const VIDEO_TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

function canUseCamera() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

function stopTracks(stream) {
  if (stream) stream.getTracks().forEach((x) => x.stop());
}

// step: 'live' | 'recording' | 'review' | '' while the camera opens
function showCameraStep(step) {
  $('camera-video').hidden = step === 'review';
  $('camera-review').hidden = step !== 'review';
  $('btn-cam-photo').hidden = step !== 'live';
  $('btn-cam-record').hidden = step !== 'live' || !window.MediaRecorder;
  $('btn-cam-stop').hidden = step !== 'recording';
  $('btn-cam-flip').hidden = step !== 'live' || !cam.several;
  $('btn-cam-again').hidden = $('btn-cam-add').hidden = step !== 'review';
}

function sayCamera(text) {
  $('camera-status').textContent = text;
}

async function openCamera() {
  closeCamera();
  const run = cam.run;
  const ov = $('camera-overlay');
  sayCamera('');
  showCameraStep('');
  ov.hidden = false;
  ov.classList.add('open');
  try {
    // Without ImageCapture a photo is a frame of the film, so ask for a larger one.
    const size = 'ImageCapture' in window ? { width: { ideal: 1920 }, height: { ideal: 1080 } } : { width: { ideal: 3840 }, height: { ideal: 2160 } };
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: cam.facing, ...size }, audio: false });
    if (run !== cam.run) { stopTracks(stream); return; }
    cam.stream = stream;
    const video = $('camera-video');
    const { facingMode } = stream.getVideoTracks()[0].getSettings();
    video.classList.toggle('mirrored', (facingMode || cam.facing) === 'user');
    video.srcObject = stream;
    await video.play();
    const list = await navigator.mediaDevices.enumerateDevices().catch(() => []);
    if (run !== cam.run) return;
    cam.several = list.filter((x) => x.kind === 'videoinput').length > 1;
    showCameraStep('live');
  } catch (err) {
    if (run !== cam.run) return;
    closeCamera();
    toast(t('Could not open the camera - check its permission in your browser'), true);
  }
}

function flipCamera() {
  cam.facing = cam.facing === 'user' ? 'environment' : 'user';
  openCamera();
}

function cameraFileName(kind, type) {
  const now = new Date();
  const two = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}-${two(now.getMinutes())}-${two(now.getSeconds())}`;
  return `${kind} ${stamp}.${type.split(';')[0].split('/')[1].replace('jpeg', 'jpg')}`;
}

async function takePhoto() {
  const run = cam.run;
  const track = cam.stream && cam.stream.getVideoTracks()[0];
  if (!track) return;
  showCameraStep('');
  let blob = null;
  if ('ImageCapture' in window) {
    // The camera's own photo is sharper than a frame, but some phones never answer.
    const late = new Promise((resolve) => setTimeout(resolve, 5000, null));
    blob = await Promise.race([new ImageCapture(track).takePhoto().catch(() => null), late]).catch(() => null);
  }
  if (run !== cam.run) return;
  if (!blob || !blob.size || !/^image\/(jpeg|png)$/.test(blob.type)) blob = await cameraFrame();
  if (run !== cam.run) return;
  if (!blob) { showCameraStep('live'); return; }
  haptic([18]);
  reviewCamera(new File([blob], cameraFileName('Photo', blob.type), { type: blob.type }));
}

function cameraFrame() {
  const video = $('camera-video');
  if (!video.videoWidth) return null;
  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
}

async function startRecording() {
  const run = cam.run;
  const track = cam.stream && cam.stream.getVideoTracks()[0];
  if (!track) return;
  showCameraStep('');
  // The microphone is asked for only now, and only for this film.
  const sound = await navigator.mediaDevices.getUserMedia({ audio: true }).catch(() => null);
  if (run !== cam.run) { stopTracks(sound); return; }
  cam.sound = sound;
  await track.applyConstraints({ width: { ideal: 1920 }, height: { ideal: 1080 } }).catch(() => {});
  if (run !== cam.run) return;
  const stream = new MediaStream([track, ...(sound ? sound.getAudioTracks() : [])]);
  const type = VIDEO_TYPES.find((x) => MediaRecorder.isTypeSupported(x));
  let recorder;
  try {
    recorder = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), videoBitsPerSecond: 8000000 });
    cam.chunks = [];
    recorder.ondataavailable = (e) => { if (e.data && e.data.size) cam.chunks.push(e.data); };
    recorder.onstop = () => {
      if (run !== cam.run || cam.recorder !== recorder) return;
      finishRecording(recorder.mimeType || type || 'video/webm');
    };
    recorder.start(1000);
  } catch (err) {
    stopTracks(sound);
    cam.sound = null;
    showCameraStep('live');
    sayCamera(t('This browser cannot record video'));
    return;
  }
  cam.recorder = recorder;
  haptic([18]);
  showCameraStep('recording');
  const began = Date.now();
  const tick = () => {
    const s = Math.floor((Date.now() - began) / 1000);
    sayCamera(`\u25cf ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` + (sound ? '' : ' \u00b7 ' + t('Recording without sound')));
  };
  tick();
  cam.timer = setInterval(tick, 500);
}

function stopRecording() {
  if (cam.recorder && cam.recorder.state !== 'inactive') cam.recorder.stop();
}

function finishRecording(mime) {
  clearInterval(cam.timer);
  stopTracks(cam.sound);
  cam.sound = cam.recorder = null;
  sayCamera('');
  const type = mime.split(';')[0];
  const blob = new Blob(cam.chunks, { type });
  cam.chunks = [];
  if (!blob.size) { showCameraStep('live'); return; }
  reviewCamera(new File([blob], cameraFileName('Video', type), { type }));
}

function reviewCamera(file) {
  stopTracks(cam.stream);
  cam.stream = null;
  $('camera-video').srcObject = null;
  cam.file = file;
  cam.url = URL.createObjectURL(file);
  const film = file.type.startsWith('video/');
  const el = document.createElement(film ? 'video' : 'img');
  if (film) { el.controls = true; el.playsInline = true; } else el.alt = '';
  el.src = cam.url;
  $('camera-review').replaceChildren(el);
  sayCamera(formatSize(file.size));
  showCameraStep('review');
}

function addFromCamera() {
  const { file } = cam;
  closeCamera();
  if (file) Main.onFilesChosen([file]);
}

function closeCamera() {
  cam.run++;
  clearInterval(cam.timer);
  if (cam.recorder && cam.recorder.state !== 'inactive') cam.recorder.stop();
  stopTracks(cam.stream);
  stopTracks(cam.sound);
  cam.stream = cam.sound = cam.recorder = cam.file = null;
  cam.chunks = [];
  $('camera-video').srcObject = null;
  const film = $('camera-review').querySelector('video');
  if (film) stopPlayer(film);
  $('camera-review').replaceChildren();
  if (cam.url) URL.revokeObjectURL(cam.url);
  cam.url = '';
  const ov = $('camera-overlay');
  ov.classList.remove('open');
  ov.hidden = true;
}

// Out of sight the camera goes off. A film that was being recorded is kept.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || $('camera-overlay').hidden) return;
  if (cam.recorder) stopRecording();
  else if (!cam.file) closeCamera();
});
