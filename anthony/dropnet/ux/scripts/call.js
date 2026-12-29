/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Calls with one person (the pictures are in video.js). The sound goes straight between the two devices, encrypted, like everything else.
// The two arrange the call over the connection they already have, so no other service is involved.

'use strict';

/* CALLS */

const RING_MS = 40000;
const CALL_ID = /^[0-9a-f]{48}$/;
// step: '' | 'calling' | 'ringing' | 'joining' | 'talking'
const call = { step: '', id: '', person: '', link: null, asked: [], pc: null, mic: null, muted: false, since: 0, timer: null, ring: null, ice: [], lost: null, awake: null, video: false, wants: false };

function canCall() {
  return canUseCamera() && !!window.RTCPeerConnection;
}

function callLinks(personId) {
  return pairsOf(personId).filter((p) => p.admit).flatMap((p) => linksOf(p.id)).filter(linkIsNew);
}

function callName() {
  return (personOf(call.person) || { name: '' }).name;
}

function sayCall(link, op, more = {}) {
  if (!link) return;
  const way = link.conn.open ? link : linksOf(link.pair.id).find((x) => x.conn.open); // the two may have connected anew meanwhile
  if (way) way.conn.send({ t: 'call', op, id: call.id, ...more });
}

async function openMic() {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch (err) {
    toast(t('Could not use the microphone - check its permission in your browser'), true);
    return null;
  }
}

async function startCall(personId, withVideo = false) {
  const person = personOf(personId);
  if (!person || personId === ME) return;
  if (call.step === 'ringing' && call.person === personId) { answerCall(withVideo); return; } // they were faster
  if (call.step) { toast(t('You are already in a call')); return; }
  if (!canCall()) { toast(t('This browser cannot make calls')); return; }
  if (!callLinks(personId).length) {
    const status = personStatus(personId);
    if (status === 'blocked') showBlocked(person.name);
    else toast(status === 'online' ? t('{name} needs a newer version of DropNet for calls', { name: person.name }) : t('{name} is offline. They need to have DropNet open', { name: person.name }), true);
    return;
  }
  closePerson();
  cancelVoice();
  call.step = 'calling';
  call.id = secureToken();
  call.person = personId;
  call.wants = withVideo;
  const { id } = call;
  showCall();
  const mic = await openMic();
  if (call.id !== id) { stopTracks(mic); return; }
  if (!mic) { endCall(''); return; }
  call.mic = mic;
  if (withVideo) cameraOn();
  call.asked = callLinks(personId);
  if (!call.asked.length) { endCall(t('Not connected')); return; }
  for (const link of call.asked) sayCall(link, 'ring', { video: withVideo });
  call.timer = setTimeout(() => endCall(t('No answer')), RING_MS);
}

function ringOn() {
  const once = () => { playChime('done'); haptic([200, 120, 200]); };
  once();
  call.ring = setInterval(once, 3000);
}

function ringOff() {
  clearInterval(call.ring);
  call.ring = null;
}

function onCallMessage(link, msg) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || !pair.admit || !personOf(pair.person) || pair.person === ME || !CALL_ID.test(msg.id || '')) return;
  if (msg.op === 'ring') { onRing(link, pair.person, msg.id, msg.video === true); return; }
  if (msg.id !== call.id) return;
  if (call.step === 'calling' && call.asked.includes(link)) {
    if (msg.op === 'accept') { joinCall(link, true); return; }
    if (msg.op === 'no' || msg.op === 'busy') {
      call.asked = call.asked.filter((x) => x !== link);
      if (msg.op === 'no') { for (const x of call.asked) sayCall(x, 'end', { taken: true }); call.asked = []; }
      if (!call.asked.length) endCall(t(msg.op === 'no' ? '{name} did not answer' : '{name} is busy right now', { name: callName() }));
    }
    return;
  }
  if (!call.link || link.pair.id !== call.link.pair.id) return;
  call.link = link;
  if (msg.op === 'end') endCall(call.step === 'ringing' ? '' : t('Call ended'), call.step === 'ringing' && !msg.taken);
  if (msg.op === 'cam' && call.step !== 'ringing') onTheirCamera(msg.on);
  if (msg.op === 'sdp' && call.pc) takeSdp(msg).catch(() => endCall(t('The call could not be connected')));
  if (msg.op === 'ice' && call.pc) takeIce(msg.c);
}

function ringText() {
  return t(call.video ? '{name} is calling you with video' : '{name} is calling you', { name: callName() });
}

function onRing(link, personId, id, withVideo) {
  if (call.step === 'calling' && call.person === personId) {
    // Both called each other at the same moment. The smaller number wins, and nobody has to answer.
    if (call.id < id) return;
    for (const x of call.asked) if (x !== link) sayCall(x, 'end', { taken: true });
    clearTimeout(call.timer);
    call.id = id;
    call.link = link;
    call.asked = [];
    if (call.mic) { sayCall(link, 'accept'); joinCall(link, false); if (call.wants && !video.cam && !video.busy) cameraOn(); } else { call.step = 'ringing'; answerCall(call.wants); } // the microphone is still being opened
    showCall();
    return;
  }
  if (call.step || !canCall()) { if (link.conn.open) link.conn.send({ t: 'call', op: 'busy', id }); return; }
  Object.assign(call, { step: 'ringing', id, person: personId, link, video: withVideo });
  call.timer = setTimeout(() => endCall('', true), RING_MS + 5000);
  ringOn();
  notifyHidden('chat', callName(), ringText(), 'call', 'home', { requireInteraction: true });
  showCall();
}

async function answerCall(withVideo = false) {
  if (call.step !== 'ringing') return;
  const { id, link } = call;
  ringOff();
  cancelVoice();
  call.step = 'joining';
  clearTimeout(call.timer);
  showCall();
  const mic = await openMic();
  if (call.id !== id) { stopTracks(mic); return; }
  if (!mic) { sayCall(link, 'no'); endCall(''); return; }
  call.mic = mic;
  sayCall(link, 'accept');
  joinCall(link, false);
  if (withVideo) cameraOn();
}

function hangUp() {
  if (!call.step) return;
  if (call.step === 'ringing') sayCall(call.link, 'no');
  else for (const link of call.link ? [call.link] : call.asked) sayCall(link, 'end');
  endCall(call.step === 'talking' ? t('Call ended') : '');
}

// Both sides, as soon as the call was answered. The one who called makes the first move.
function joinCall(link, first) {
  clearTimeout(call.timer);
  ringOff();
  for (const x of call.asked) if (x !== link) sayCall(x, 'end', { taken: true });
  call.asked = [];
  call.link = link;
  call.step = 'joining';
  call.ice = [];
  const { id } = call;
  const pc = new RTCPeerConnection(PEER_CONFIG);
  call.pc = pc;
  for (const track of call.mic.getTracks()) pc.addTrack(track, call.mic);
  if (first) openVideoWay(pc, true);
  pc.onicecandidate = (e) => { if (e.candidate && call.pc === pc) sayCall(link, 'ice', { c: { candidate: e.candidate.candidate, sdpMid: e.candidate.sdpMid, sdpMLineIndex: e.candidate.sdpMLineIndex } }); };
  pc.ontrack = (e) => {
    if (e.track.kind === 'video') { onTheirPicture(e.track); return; }
    const audio = $('call-audio');
    audio.srcObject = e.streams[0] || new MediaStream([e.track]);
    audio.play().catch(() => {});
  };
  pc.onconnectionstatechange = () => {
    if (call.pc !== pc) return;
    clearTimeout(call.lost);
    if (pc.connectionState === 'connected') {
      if (call.step !== 'talking') { call.step = 'talking'; call.since = Date.now(); clearTimeout(call.timer); call.timer = setInterval(showCall, 1000); stayAwake(); }
      showCall();
    }
    if (pc.connectionState === 'disconnected') { showCall(); call.lost = setTimeout(() => endCall(t('The call was cut off')), 12000); }
    if (pc.connectionState === 'failed') endCall(t(call.step === 'talking' ? 'The call was cut off' : 'The call could not be connected'));
  };
  call.timer = setTimeout(() => { if (call.id === id && call.step === 'joining') { sayCall(link, 'end'); endCall(t('The call could not be connected')); } }, 20000);
  if (first) pc.createOffer().then((d) => pc.setLocalDescription(d)).then(() => sayCall(link, 'sdp', { kind: 'offer', sdp: pc.localDescription.sdp })).catch(() => endCall(t('The call could not be connected')));
  showCall();
}

async function takeSdp(msg) {
  const { pc, link } = call;
  if (!['offer', 'answer'].includes(msg.kind) || typeof msg.sdp !== 'string' || msg.sdp.length > 50000) return;
  await pc.setRemoteDescription({ type: msg.kind, sdp: msg.sdp });
  for (const c of call.ice.splice(0)) pc.addIceCandidate(c).catch(() => {});
  if (msg.kind !== 'offer') return;
  openVideoWay(pc, false);
  await pc.setLocalDescription(await pc.createAnswer());
  if (call.pc === pc) sayCall(link, 'sdp', { kind: 'answer', sdp: pc.localDescription.sdp });
}

function takeIce(c) {
  if (!c || typeof c.candidate !== 'string' || c.candidate.length > 1000) return;
  if (call.pc.remoteDescription) call.pc.addIceCandidate(c).catch(() => {});
  else if (call.ice.length < 100) call.ice.push(c);
}

async function stayAwake() {
  if (!navigator.wakeLock || document.hidden || call.awake) return;
  try {
    const lock = await navigator.wakeLock.request('screen');
    if (call.step !== 'talking') { lock.release(); return; }
    call.awake = lock;
    lock.addEventListener('release', () => { if (call.awake === lock) call.awake = null; });
  } catch (err) { /* battery saver */ }
}

function endCall(why, missed) {
  const { person } = call;
  if (!call.step) return;
  clearTimeout(call.timer);
  clearInterval(call.timer);
  clearTimeout(call.lost);
  ringOff();
  if (call.pc) { const { pc } = call; call.pc = null; pc.close(); }
  stopTracks(call.mic);
  endVideo();
  if (call.awake) call.awake.release().catch(() => {});
  $('call-audio').srcObject = null;
  closeNote('call');
  Object.assign(call, { step: '', id: '', person: '', link: null, asked: [], mic: null, muted: false, since: 0, ice: [], awake: null, video: false, wants: false });
  showCall();
  if (why) toast(why, true);
  if (missed) noteMissed(person);
}

function noteMissed(personId) {
  const person = personOf(personId);
  if (!person) return;
  pushDm(personId, { id: secureToken(), text: t('Missed call'), quote: '', at: Date.now(), mine: false, sent: true, note: true, name: '', who: '' });
  if (state.dm === personId && currentScreen() === 'chat') renderChat();
  else dm.unread.set(personId, (dm.unread.get(personId) || 0) + 1);
  toast(t('Missed call from {name}', { name: person.name }), true);
  notifyHidden('chat', person.name, t('Missed call'), 'dm-' + personId, 'dm:' + personId);
  renderPeople();
}

function muteCall() {
  if (!call.mic) return;
  call.muted = !call.muted;
  for (const track of call.mic.getAudioTracks()) track.enabled = !call.muted;
  showCall();
}

// A bar on top of every screen while there is a call, and a card while it rings here.
function showCall() {
  const { step } = call;
  const ringing = step === 'ringing';
  $('call-bar').hidden = !step || ringing;
  document.documentElement.toggleAttribute('data-call', !!step && !ringing);
  if (ringing) {
    $('call-title').textContent = ringText();
    $('btn-call-yes').textContent = t(call.video ? 'Without video' : 'Answer');
    $('btn-call-yes').className = 'btn ' + (call.video ? 'tonal' : 'filled');
    $('btn-call-yes-video').hidden = !call.video;
    $('call-face').replaceChildren(faceEl(personFace(personOf(call.person)), callName()));
    if ($('call-overlay').hidden) openCard('call-overlay');
  } else if (!$('call-overlay').hidden) closeCard('call-overlay');
  if (step && !ringing) {
    const cut = call.pc && call.pc.connectionState === 'disconnected';
    $('call-who').textContent = callName();
    $('call-state').textContent = step === 'calling' ? t('Calling\u2026') : step === 'joining' ? t('Connecting\u2026') : cut ? t('Reconnecting\u2026') : minutes((Date.now() - call.since) / 1000);
    const mute = t(call.muted ? 'Unmute' : 'Mute');
    $('btn-call-mute').title = mute;
    $('btn-call-mute').setAttribute('aria-label', mute);
    $('btn-call-mute').classList.toggle('is-off', call.muted);
    $('btn-call-mute').hidden = step !== 'talking';
  }
  showVideo();
  if (state.dm && currentScreen() === 'chat') showDmButtons();
}

/* The buttons on top of a chat with one person */

function showDmButtons() {
  $('dm-actions').hidden = !state.dm;
  if (!state.dm) return;
  const b = dmBoards.get(state.dm);
  $('btn-dm-board').textContent = t('Drawing board') + (b && b.news ? ' \u2022' : '');
  $('btn-dm-board').disabled = !(dmLinks(state.dm).some(linkIsNew) || (b && b.lines.size));
  for (const id of ['btn-dm-call', 'btn-dm-video']) {
    $(id).hidden = state.dm === ME || !canCall();
    $(id).disabled = !!call.step || !callLinks(state.dm).length;
  }
}
