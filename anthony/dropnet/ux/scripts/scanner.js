/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// QR code scanner.

'use strict';

/* RECEIVER: QR SCANNER */

const scan = { stream: null, timer: null, run: 0 };
const QR_TRIES = [1000, 1600, 600];         // the longest side at which a picture is searched

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = resolve;
    el.onerror = reject;
    document.head.appendChild(el);
  });
}

// Accepts a DropNet link or a bare room code. Only the code is used, never the address.
function codeFromQr(text) {
  let code = String(text || '').trim();
  try { code = new URL(code).searchParams.get('room') || ''; } catch (err) { /* not a link */ }
  code = code.toUpperCase();
  return code.length === CODE_LEN && [...code].every((c) => CODE_ALPHABET.includes(c)) ? code : '';
}

async function makeQrReader() {
  if ('BarcodeDetector' in window) {
    try {
      if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
        const detector = new BarcodeDetector({ formats: ['qr_code'] });
        return async (video) => ((await detector.detect(video))[0] || {}).rawValue || '';
      }
    } catch (err) { /* use the bundled reader */ }
  }
  if (!window.jsQR) await loadScript('ux/scripts/vendor/jsqr.min.js?v=' + VERSION);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  return async (video) => {
    const k = Math.min(1, 640 / Math.max(video.videoWidth, video.videoHeight));
    canvas.width = Math.round(video.videoWidth * k);
    canvas.height = Math.round(video.videoHeight * k);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const hit = window.jsQR(img.data, img.width, img.height);
    return hit ? hit.data : '';
  };
}

// The text of the QR code in a photo or a screenshot, or '' when there is none.
async function qrInPicture(file) {
  if (!window.jsQR) await loadScript('ux/scripts/vendor/jsqr.min.js?v=' + VERSION);
  const pic = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  try {
    for (const side of QR_TRIES) {
      const k = Math.min(1, side / Math.max(pic.width, pic.height));
      canvas.width = Math.max(1, Math.round(pic.width * k));
      canvas.height = Math.max(1, Math.round(pic.height * k));
      ctx.fillStyle = '#ffffff'; // behind a see-through picture
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(pic, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const hit = window.jsQR(img.data, img.width, img.height);
      if (hit && hit.data) return hit.data;
    }
  } finally { pic.close(); }
  return '';
}

// "take" gets the text of another kind of code. It returns '' when it could use it, or else what to say.
async function startScan(take) {
  stopScan();
  const run = scan.run;
  const ov = $('scan-overlay');
  const video = $('scan-video');
  $('scan-status').textContent = '';
  ov.hidden = false;
  ov.classList.add('open');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (run !== scan.run) { stream.getTracks().forEach((x) => x.stop()); return; }
    scan.stream = stream;
    video.srcObject = stream;
    await video.play();
    const read = await makeQrReader();
    const tick = async () => {
      if (run !== scan.run) return;
      let text = '';
      try { if (video.videoWidth) text = await read(video); } catch (err) { /* try the next frame */ }
      if (run !== scan.run) return;
      if (typeof take === 'function') {
        const why = text ? take(text) : null;
        if (why === '') { stopScan(); return; }
        if (why) $('scan-status').textContent = why;
        scan.timer = setTimeout(tick, 150);
        return;
      }
      const ticket = ticketFrom(text);
      const code = codeFromQr(text);
      if (ticket || code) {
        stopScan();
        haptic([18]);
        if (ticket) useTicket(ticket);
        else if (currentScreen() === 'pick') { // keeps the name typed there
          $('code-input').value = code;
          Main.onClickJoin();
        } else joinByCode(code);
        return;
      }
      if (text) $('scan-status').textContent = t('That is not a DropNet QR code');
      scan.timer = setTimeout(tick, 150);
    };
    tick();
  } catch (err) {
    if (run !== scan.run) return;
    stopScan();
    const why = t('Could not open the camera - check its permission in your browser');
    if (currentScreen() === 'pick') setPickStatus(why, true); else toast(why, true);
  }
}

function stopScan() {
  scan.run++;
  clearTimeout(scan.timer);
  if (scan.stream) scan.stream.getTracks().forEach((x) => x.stop());
  scan.stream = null;
  $('scan-video').srcObject = null;
  const ov = $('scan-overlay');
  ov.classList.remove('open');
  ov.hidden = true;
}
