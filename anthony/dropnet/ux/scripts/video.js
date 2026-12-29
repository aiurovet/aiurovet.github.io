/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Pictures in a call with one person. The way for them is opened with every call, so the camera can
// be turned on and off at any time. Nobody's camera is ever turned on by the other side.

'use strict';

/* VIDEO CALLS */

const CLOSE_UP = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } };
const CLOSE_UP_SMALL = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 24 } };
const video = { cam: null, run: 0, busy: false, facing: 'user', several: false, sender: null, theirs: false, small: false };

function onMobileData() {
  const { connection } = navigator;
  return !!connection && (connection.type === 'cellular' || connection.saveData === true);
}

// Both sides, while the call is being set up.
function openVideoWay(pc, first) {
  const way = first ? pc.addTransceiver('video', { direction: 'sendrecv' }) : pc.getTransceivers().find((x) => x.receiver.track.kind === 'video');
  if (!way) return;
  way.direction = 'sendrecv';
  video.sender = way.sender;
  sendPicture();
}

function sendPicture() {
  const { sender, cam } = video;
  if (!sender) return;
  sender.replaceTrack(cam ? cam.getVideoTracks()[0] : null).then(() => {
    if (!cam || video.cam !== cam) return;
    const p = sender.getParameters();
    if (!p.encodings || !p.encodings.length) return;
    p.encodings[0].maxBitrate = onMobileData() ? 800000 : 2000000;
    return sender.setParameters(p);
  }).catch(() => {});
  sayCall(call.link, 'cam', { on: !!cam });
}

async function cameraOn() {
  if (!call.step || call.step === 'ringing' || video.busy) return;
  const run = ++video.run;
  video.busy = true;
  video.small = false;
  showVideo();
  let cam = null;
  try {
    cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: video.facing, ...(onMobileData() ? CLOSE_UP_SMALL : CLOSE_UP) }, audio: false });
  } catch (err) { /* told below */ }
  if (video.run !== run) { stopTracks(cam); return; }
  video.busy = false;
  video.cam = cam;
  if (cam) {
    const track = cam.getVideoTracks()[0];
    const { facingMode } = track.getSettings();
    $('video-mine').classList.toggle('mirrored', (facingMode || video.facing) === 'user');
    $('video-mine').srcObject = cam;
    $('video-mine').play().catch(() => {});
    track.onended = () => { if (video.cam === cam) cameraOff(); }; // unplugged, or another app took it
    // Phones stop the camera while another app is open. The other side is told, instead of seeing a still picture.
    track.onmute = () => { if (video.cam === cam) sayCall(call.link, 'cam', { on: false }); };
    track.onunmute = () => { if (video.cam === cam) sayCall(call.link, 'cam', { on: true }); };
    if (onMobileData()) toast(t('You are using mobile data'), true);
    navigator.mediaDevices.enumerateDevices().then((list) => { video.several = list.filter((x) => x.kind === 'videoinput').length > 1; showVideo(); }).catch(() => {});
  } else toast(t('Could not open the camera - check its permission in your browser'), true);
  sendPicture();
  showVideo();
}

function cameraOff() {
  video.run++;
  video.busy = false;
  stopTracks(video.cam);
  video.cam = null;
  $('video-mine').srcObject = null;
  sendPicture();
  showVideo();
}

function toggleCamera() {
  if (video.cam || video.busy) cameraOff(); else cameraOn();
}

function flipCallCamera() {
  if (!video.cam || video.busy) return;
  video.facing = video.facing === 'user' ? 'environment' : 'user';
  stopTracks(video.cam); // most phones cannot open two at once
  cameraOn();
}

function onTheirCamera(on) {
  video.theirs = on === true;
  showVideo();
}

function onTheirPicture(track) {
  $('video-theirs').srcObject = new MediaStream([track]);
  $('video-theirs').play().catch(() => {});
}

function endVideo() {
  video.run++;
  stopTracks(video.cam);
  $('video-mine').srcObject = $('video-theirs').srcObject = null;
  Object.assign(video, { cam: null, busy: false, facing: 'user', sender: null, theirs: false, small: false });
}

function shrinkVideo(small) {
  video.small = small;
  showVideo();
  $(small ? 'btn-call-video' : 'btn-video-small').focus();
}

// Fills the screen while anyone's camera is on. It can be made small to use DropNet during the call.
function showVideo() {
  const going = !!call.step && call.step !== 'ringing';
  const any = going && (!!video.cam || video.busy || video.theirs);
  const open = any && !video.small;
  const stage = $('video-stage');
  const was = !stage.hidden;
  stage.hidden = !open;
  for (const el of [document.querySelector('.app-bar'), $('call-bar'), $('screens')]) el.inert = open; // nothing behind it can be reached
  document.documentElement.classList.toggle('no-scroll', open);
  const bar = $('btn-call-video');
  const label = t(any ? 'Show video' : 'Turn camera on');
  bar.hidden = !going || !canCall();
  bar.title = label;
  bar.setAttribute('aria-label', label);
  if (!open) {
    if (was && document.activeElement === document.body && going) bar.focus();
    return;
  }
  $('video-who').textContent = callName();
  $('video-state').textContent = $('call-state').textContent;
  $('video-theirs').hidden = !video.theirs;
  $('video-away').hidden = video.theirs;
  if (!video.theirs && $('video-face').dataset.of !== call.id) {
    $('video-face').dataset.of = call.id;
    $('video-face').replaceChildren(faceEl(personFace(personOf(call.person)), callName()));
  }
  $('video-note').textContent = call.step === 'talking' ? t('Camera is off') : '';
  $('video-mine').hidden = !video.cam;
  $('btn-video-flip').hidden = !video.cam || !video.several;
  for (const [id, off, text] of [['btn-video-mic', call.muted, call.muted ? 'Unmute' : 'Mute'], ['btn-video-cam', !video.cam, video.cam ? 'Turn camera off' : 'Turn camera on']]) {
    $(id).classList.toggle('is-off', off);
    $(id).title = t(text);
    $(id).setAttribute('aria-label', t(text));
  }
  $('btn-video-mic').disabled = !call.mic;
  if (!was) $('btn-video-small').focus();
}

function onCallVideoButton() {
  if (video.cam || video.busy || video.theirs) shrinkVideo(false); else cameraOn();
}
