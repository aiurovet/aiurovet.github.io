/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// When the browser says that nothing was chosen although something was: another way to open files.

'use strict';

const OTHER_WAY_KEY = 'dropnet-picker';     // '1': the other way worked here, so it comes first
const HELP_FROM_MS = 1500;                  // away for less: nobody chose a file in that time
const HELP_STAYS_MS = 30000;
const help = { timer: 0, details: '' };

function hasOtherWay() {
  return typeof window.showOpenFilePicker === 'function';
}

function otherWayFirst() {
  try { return hasOtherWay() && localStorage.getItem(OTHER_WAY_KEY) === '1'; } catch (err) { return false; }
}

function browserName() {
  const found = /(SamsungBrowser|Firefox|EdgA?|OPR|Chrome)\/(\d+)/.exec(navigator.userAgent.replace(/Chrome(?=.*(SamsungBrowser|EdgA?|OPR))/, 'x'));
  return found ? `${found[1]} ${found[2]}` : 'browser';
}

// `what` is what the browser said, for the one who has to find the cause.
function showPickHelp(what, ms) {
  help.details = `${what}, ${Math.round(ms / 1000)} s, ${browserName()}, ${VERSION}`;
  $('pick-help-text').textContent = t('Is your file missing?');
  $('pick-help-details').textContent = help.details;
  $('btn-pick-other').textContent = t('Try another way');
  $('pick-help').hidden = false;
  clearTimeout(help.timer);
  help.timer = setTimeout(hidePickHelp, HELP_STAYS_MS);
}

function hidePickHelp() {
  clearTimeout(help.timer);
  $('pick-help').hidden = true;
}

async function pickOtherWay() {
  hidePickHelp();
  if (!hasOtherWay()) { showShareTip(); return; }
  const from = Date.now();
  let handles = [];
  try {
    handles = await window.showOpenFilePicker({ multiple: true });
  } catch (err) {
    if (Date.now() - from >= HELP_FROM_MS || err.name !== 'AbortError') showShareTip(`${err.name}, ${Math.round((Date.now() - from) / 1000)} s`);
    return;
  }
  const waiting = setTimeout(() => toast(t('Getting your file ready\u2026'), true), 700);
  const files = [];
  let why = '';
  for (const handle of handles) {
    try { files.push(await handle.getFile()); } catch (err) { why = `${err.name}: ${err.message}`.slice(0, 120); }
  }
  clearTimeout(waiting);
  if (files.length) {
    try { localStorage.setItem(OTHER_WAY_KEY, '1'); } catch (err) { /* asked again next time */ }
    Main.onFilesChosen(files);
  }
  if (why) showShareTip(why);
}

// The last way: from the file manager itself.
function showShareTip(details = '') {
  try { localStorage.removeItem(OTHER_WAY_KEY); } catch (err) { /* blocked */ }
  const said = details ? `${details}, ${browserName()}` : help.details;
  askCard({
    title: t('Your browser could not open the file'),
    text: t('Open your file manager, hold down the file, tap Share and choose DropNet. DropNet has to be installed for that.') + (said ? ` (${said})` : ''),
    yes: t('Try again'), no: t('Close'),
  }).then((answer) => { if (answer === 'yes') chooseFiles(true); });
}

// Every button that adds files comes here.
function chooseFiles(usual) {
  if (!usual && otherWayFirst()) pickOtherWay(); else $('file-input').click();
}
