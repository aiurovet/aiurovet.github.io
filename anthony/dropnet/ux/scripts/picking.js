/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Between choosing a file and getting it. A phone can need a while for a big one, or close DropNet meanwhile.

'use strict';

const PICKING_KEY = 'dropnet-picking';
const PICKING_SAY_MS = 700;                 // a quick phone needs no message
const PICKING_LONG_MS = 12000;
const PICKING_ENDS_MS = 180000;
const picking = { on: false, at: 0, back: 0, timer: 0 };

function startPicking() {
  endPicking();
  picking.on = true;
  picking.at = Date.now();
  picking.back = 0;
  try { sessionStorage.setItem(PICKING_KEY, String(Date.now())); } catch (err) { /* blocked */ }
}

// The files are here, or nothing was chosen.
function endPicking(what) {
  const said = picking.back && Date.now() - picking.back >= PICKING_SAY_MS;
  const { on, at } = picking;
  clearTimeout(picking.timer);
  picking.on = false;
  picking.back = 0;
  try { sessionStorage.removeItem(PICKING_KEY); } catch (err) { /* blocked */ }
  if (said) $('toast').hidden = true;
  if (on && what && Date.now() - at >= HELP_FROM_MS) showPickHelp(what, Date.now() - at);
  else if (!what) hidePickHelp();
}

// Back from the file manager, but the browser has not said yet what was chosen.
function backFromPicking() {
  if (!picking.on || picking.back || document.hidden) return;
  picking.back = Date.now();
  const say = () => {
    const ms = Date.now() - picking.back;
    if (!picking.on) return;
    if (ms > PICKING_LONG_MS) showPickHelp('waiting', Date.now() - picking.at);
    if (ms > PICKING_ENDS_MS) { endPicking(); return; } // an older browser does not say when nothing was chosen
    if (!document.hidden) toast(t(ms > PICKING_LONG_MS ? 'Still getting your file ready. Big files take longer. Keep DropNet open' : 'Getting your file ready\u2026'), true);
    picking.timer = setTimeout(say, 2500);
  };
  picking.timer = setTimeout(say, PICKING_SAY_MS);
}

function installPicking() {
  for (const id of ['file-input', 'folder-input', 'album-input']) {
    const input = $(id);
    input.addEventListener('click', startPicking);
    input.addEventListener('change', () => endPicking(input.files.length ? '' : 'empty'), { capture: true });
    input.addEventListener('cancel', () => endPicking('cancel'));
  }
  document.addEventListener('visibilitychange', () => { if (picking.on && document.hidden) { clearTimeout(picking.timer); picking.back = 0; } else backFromPicking(); });
  window.addEventListener('focus', backFromPicking);
  // Started again while the file manager was open: the phone needed the memory.
  let at = 0;
  try { at = Number(sessionStorage.getItem(PICKING_KEY)); sessionStorage.removeItem(PICKING_KEY); } catch (err) { /* blocked */ }
  if (at && Date.now() - at < 30 * 60000) failCard(t('Your file did not make it'), t('Your phone closed DropNet while you were choosing a file. That can happen with big files when memory is low. Close other apps, then choose it again.'), () => { if (currentScreen() !== 'drop' && !sessionScreen()) Main.onClickDrop(); });
}
