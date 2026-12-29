/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Notifications.

'use strict';

/* NOTIFICATIONS */

// Asks once, from a tap, and only if some kind of notification is switched on.
function askNotifications() {
  const s = state.settings;
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  if (!s.notifyTransfers && !s.notifyChat && !s.notifyFiles) return;
  if (navigator.userActivation && !navigator.userActivation.isActive) return;
  try { Promise.resolve(Notification.requestPermission()).catch(() => {}); } catch (err) { /* unsupported */ }
}

// Only when DropNet is out of sight; on screen, the page itself shows what happened.
// "Out of sight" includes a window that is open but not the one in use.
function notifyHidden(kind, title, body, tag, screen, extra) {
  if (!document.hidden && document.hasFocus()) return;
  if (!state.settings[{ chat: 'notifyChat', files: 'notifyFiles' }[kind] || 'notifyTransfers']) return;
  showSystemNotification(title, { body, tag: 'dropnet-' + tag, renotify: true, data: { screen }, ...extra });
}

// One quiet notification per big file, updated at each quarter. Skipped on iPhone and iPad,
// where every update would arrive as a new alert.
function progressNote(holder, tag, done, total, text, vars, screen) {
  if (total < PROGRESS_NOTE_MIN || done >= total || /iPhone|iPad/i.test(navigator.userAgent)) return;
  if (!document.hidden && document.hasFocus()) { holder.step = undefined; return; }
  const step = Math.floor(done / total * 4) * 25;
  if (holder.step === step) return;
  const first = holder.step === undefined;
  holder.step = step;
  notifyHidden('transfers', t(text, vars), `${Math.floor(done / total * 100)}% \u00b7 ${formatSize(total)}`, tag, screen, { renotify: first, silent: !first });
}

async function closeNote(tag) {
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    for (const note of await reg.getNotifications({ tag: 'dropnet-' + tag })) note.close();
  } catch (err) { /* nothing to close */ }
}

function answerFromNotification(request, action) {
  const req = state.activeJoinRequest;
  if (!req || !req.token || req.id !== request) return;
  if (action === 'keep') acceptJoinRequest();
  if (action === 'stop') declineJoinRequest();
}

function openFromNotification(screen) {
  if (String(screen).startsWith('dm:')) { openDm(String(screen).slice(3)); return; }
  const room = sessionScreen();
  if (!room) return;
  if (screen === 'chat') Main.onClickChat();
  else showScreen(room);
}
