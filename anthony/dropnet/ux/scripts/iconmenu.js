/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The menu of the installed app's icon (hold it down, or right-click it on a computer).

'use strict';

/* APP ICON MENU */

const ICON_MENU = [
  { id: 'drop',     label: 'Drop files' },
  { id: 'pick',     label: 'Pick up files' },
  { id: 'settings', label: 'Settings' },
  { id: 'scan',     label: 'Scan QR code' },
  { id: 'camera',   label: 'Take photo or video' },
  { id: 'trusted',  label: 'Trusted devices' },
  { id: 'history',  label: 'Transfer history' },
  { id: 'wifi',     label: 'Share Wi-Fi' },
];
const ICON_MENU_CACHE = 'dropnet-menu';     // sw.js puts what is in here into manifest.json
const ICON_MENU_PHONE = 3;                  // Android shows no more than this

// settings.iconMenu lists all of them in their order, with a minus before those that are off.
function iconMenu() {
  const saved = String(state.settings.iconMenu || '').split(',');
  const find = (x) => ICON_MENU.find((m) => m.id === x.replace('-', ''));
  const list = saved.filter(find).map((x) => ({ ...find(x), on: x[0] !== '-' }));
  for (const m of ICON_MENU) if (!list.some((x) => x.id === m.id)) list.push({ ...m, on: false });
  return list.filter((x, i) => list.findIndex((y) => y.id === x.id) === i);
}

function setIconMenu(list) {
  state.settings.iconMenu = list.map((x) => (x.on ? '' : '-') + x.id).join(',');
  saveSettings();
  renderIconMenu();
}

// The names are in the language of the app, which manifest.json cannot know.
async function saveIconMenu() {
  if (!('caches' in window)) return;
  const text = JSON.stringify(iconMenu().filter((x) => x.on).map((x) => ({
    name: t(x.label),
    url: 'index.html?go=' + x.id,
    icons: [{ src: `ux/images/shortcut-${x.id}.png?v=${VERSION}`, sizes: '192x192', type: 'image/png' }],
  })));
  if (saveIconMenu.last === text) return;
  saveIconMenu.last = text;
  try {
    const cache = await caches.open(ICON_MENU_CACHE);
    await cache.put('icon-menu', new Response(text));
    // On a computer every start goes to the window that is open (see launch.js). On Android that would break the Share menu.
    if (!/Android/i.test(navigator.userAgent)) await cache.put('launch-handler', new Response('{"client_mode":["focus-existing","auto"]}'));
  } catch (err) { /* the usual menu stays */ }
}

function renderIconMenu() {
  saveIconMenu();
  const card = $('icon-menu-card');
  if (!card) return;
  if (!('BeforeInstallPromptEvent' in window)) { card.remove(); return; } // no such menu in this browser
  const phone = /Android/i.test(navigator.userAgent);
  $('icon-menu-phone').hidden = !phone;
  const list = iconMenu();
  let on = 0;
  $('icon-menu-list').replaceChildren(...list.map((x, i) => {
    const row = document.createElement('div');
    row.className = 'icon-menu-row';
    row.innerHTML = `<img src="ux/images/shortcut-${x.id}.png?v=${VERSION}" alt=""><span class="settings-row-text"><span></span><span class="settings-desc" hidden></span></span>
      <button class="icon-menu-up">\u2191</button>
      <label class="switch"><input type="checkbox"><span class="switch-track"><span class="switch-thumb"></span></span></label>`;
    const [name, note] = row.querySelectorAll('.settings-row-text span');
    name.textContent = t(x.label);
    if (x.on) on++;
    note.hidden = !(phone && x.on && on > ICON_MENU_PHONE);
    note.textContent = t('Not shown, only the first 3 fit');
    const up = row.querySelector('button');
    up.disabled = !i;
    up.dataset.id = x.id;
    up.setAttribute('aria-label', `${t('Move up')}: ${t(x.label)}`);
    up.onclick = () => {
      list.splice(i - 1, 0, ...list.splice(i, 1));
      setIconMenu(list);
      const again = $('icon-menu-list').querySelector(`button[data-id="${x.id}"]`);
      (again.disabled ? again.parentElement.querySelector('input') : again).focus();
    };
    const box = row.querySelector('input');
    box.checked = x.on;
    box.dataset.id = x.id;
    box.setAttribute('aria-label', t(x.label));
    box.onchange = () => {
      x.on = box.checked;
      setIconMenu(list);
      $('icon-menu-list').querySelector(`input[data-id="${x.id}"]`).focus();
    };
    return row;
  }));
}

// DropNet was opened from the menu. Drop files and Pick up files are handled like a chosen start screen.
function openFromIcon(id) {
  if (id === 'scan') { Main.onClickPick(); startScan(); return true; }
  if (id === 'camera') { Main.onClickDrop(); openCamera(); return true; }
  if (id === 'wifi') { openWifi(); return true; }
  if (!['settings', 'trusted', 'history'].includes(id)) return false;
  Main.onClickSettings();
  if (id !== 'settings') Main.onClickSettingsTab(id);
  return true;
}
