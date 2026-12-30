/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The installed app on a computer: files opened with DropNet, and starts while it is already open.

'use strict';

/* OPENED BY THE COMPUTER */

const startedAt = location.href;            // before main.js tidies the address
let firstLaunch = true;

async function onLaunch(launch) {
  const files = (await Promise.all([...(launch.files || [])].map((x) => x.getFile().catch(() => null)))).filter(Boolean);
  const fresh = firstLaunch && (!launch.targetURL || launch.targetURL === startedAt);
  firstLaunch = false;
  if (files.length) { takeOpened(files); return; }
  if (!fresh && launch.targetURL) goThere(new URL(launch.targetURL)); // the page itself has seen to a fresh start
}

function takeOpened(files) {
  const open = sessionScreen();
  if (open) showScreen(open); else if (currentScreen() !== 'drop') Main.onClickDrop();
  Main.onFilesChosen(files);
}

// Without starting again, which would close a room.
function goThere({ href, searchParams }) {
  const open = sessionScreen();
  const id = searchParams.get('go');
  if (searchParams.has('room')) { location.href = href; return; } // asks first when a room is open
  if (!id) return;
  if (id === 'camera' && open) { showScreen(open); openCamera(); return; }
  if (open && ['drop', 'pick', 'scan'].includes(id)) { showScreen(open); return; }
  if (openFromIcon(id)) return;
  if (id === 'drop') Main.onClickDrop();
  if (id === 'pick') Main.onClickPick();
}

function installLaunch() {
  if (window.launchQueue) window.launchQueue.setConsumer((launch) => { onLaunch(launch).catch(() => {}); });
}
