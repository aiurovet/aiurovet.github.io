/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The list in Settings. A trusted device is shown by its own name. Once it is given another name
// here, it is shown as a trusted person.

'use strict';

/* TRUSTED DEVICES AND PEOPLE */

let openedPair = '';                        // the one whose card is open

function isPerson(pair) {
  return !!pair.label;
}

function deviceName(pair) {
  return pair.device || pair.name;
}

function pairName(pair) {
  return pair.label || deviceName(pair);
}

// People first, then by name.
function sortedPairs() {
  return trustedPairs().sort((a, b) => (isPerson(b) - isPerson(a)) || pairName(a).localeCompare(pairName(b)));
}

function changePair(id, change) {
  savePairs(trustedPairs().map((p) => (p.id === id ? { ...p, ...change } : p)));
}

// What a trusted device says about itself now.
function rememberProfile(pair, { name, device, plat }) {
  const known = trustedPairs().find((p) => p.id === pair.id);
  if (!known || (known.name === name && known.device === device && (known.plat || '') === plat)) return;
  changePair(pair.id, { name, device, plat });
}

// 0.2.81 to 0.2.90 had people with devices, chats and invitations. Their trusted devices stay, and
// whoever had a name of their own there keeps it. The rest is no longer used and is removed.
function leavePeopleBehind() {
  try {
    const old = localStorage.getItem('dropnet-people');
    if (old !== null) {
      let people = [];
      try { people = JSON.parse(old); } catch (err) { /* names are lost, devices stay */ }
      const pairs = trustedPairs();
      savePairs(pairs.map(({ person, face, intro, told, ...pair }) => {
        const owner = (Array.isArray(people) ? people : []).find((x) => x && x.id === person);
        const name = owner && typeof owner.name === 'string' ? owner.name.trim().slice(0, 40) : '';
        if (!name || name === deviceName(pair)) return pair;
        const several = pairs.filter((p) => p.person === person).length > 1;
        return { ...pair, label: several ? `${name} (${pair.label || deviceName(pair)})`.slice(0, 60) : name };
      }));
    }
    for (const key of ['people', 'groups', 'chats', 'met', 'invites', 'vouch', 'notices']) localStorage.removeItem('dropnet-' + key);
    if ('caches' in window) caches.delete('dropnet-chat-photos').catch(() => {});
  } catch (err) { /* storage blocked */ }
}

// 'online' | 'blocked' (DropNet is open there, but a network is in the way) | 'offline'
function pairStatus(pair) {
  if (linksOf(pair.id).length) return 'online';
  return Date.now() - (nearby.blocked.get(pair.id) || 0) < BLOCKED_FOR_MS ? 'blocked' : 'offline';
}

function statusText(pair) {
  const status = pairStatus(pair);
  if (status !== 'online') return t(status === 'blocked' ? 'Can\u2019t connect' : 'Offline');
  return t('Online') + (linksOf(pair.id).every((x) => x.network === 'other') ? ` \u00b7 ${t('Another network')}` : '');
}

// A letter for a person, a small drawing for a device.
function pairPicture(pair) {
  const el = document.createElement('span');
  el.className = 'face' + (isPerson(pair) ? '' : ' is-device');
  el.setAttribute('aria-hidden', 'true');
  if (isPerson(pair)) {
    let hue = 0;
    for (const c of pair.label) hue = (hue * 31 + c.codePointAt(0)) % 360;
    el.dataset.text = [...pair.label.trim()][0].toUpperCase(); // drawn by the style sheet, so it is not read out with the name
    el.style.setProperty('--hue', hue);
  } else el.innerHTML = icon(/phone|android|ipad|tablet/i.test(pair.plat || deviceName(pair)) ? 'phone' : 'monitor');
  return el;
}

function renderTrusted() {
  if (currentScreen() === 'settings') {
    const list = $('trusted-list');
    const at = list.contains(document.activeElement) ? document.activeElement.dataset.key : '';
    list.replaceChildren(...sortedPairs().map(trustedRow));
    $('trusted-empty').hidden = list.childElementCount > 0;
    // Drawing the list again must not lose the place of someone who uses the keyboard.
    const again = at && [...list.querySelectorAll('button')].find((b) => b.dataset.key === at);
    if (again) again.focus({ preventScroll: true });
  }
  if (!$('device-overlay').hidden) showDevice();
}

function trustedRow(pair) {
  const name = pairName(pair);
  const row = document.createElement('div');
  row.className = 'person-row';
  const add = (btn, what) => { btn.dataset.key = `${what} ${pair.id}`; row.appendChild(btn); };
  if (pair.admit) {
    const status = pairStatus(pair);
    const open = document.createElement('button');
    open.className = 'person-open';
    const dotted = document.createElement('span');
    dotted.className = `dotted is-${status}`;
    dotted.appendChild(pairPicture(pair));
    open.append(dotted, textBox(name, (isPerson(pair) ? `${deviceName(pair)} \u00b7 ` : '') + statusText(pair)));
    open.onclick = () => openDevice(pair.id);
    add(open, 'open');
    add(smallButton('btn small tonal person-share' + (status === 'online' ? '' : ' is-off'), `${t('Share')}: ${name}`, t('Share'), () => shareWith(pair.id)), 'share');
  } else { // it trusts us, but was never trusted back
    row.append(pairPicture(pair), textBox(name, t('Trusts this device')));
    add(smallButton('btn small filled trust-back', `${t('Trust')}: ${name}`, t('Trust'), () => trustPair(pair.id)), 'trust');
  }
  add(smallButton('file-x', `${t('Remove')}: ${name}`, '\u2715', () => askRemoveDevice(pair.id)), 'remove');
  return row;
}

async function askRemoveDevice(id) {
  const pair = trustedPairs().find((p) => p.id === id);
  if (!pair) return;
  const answer = await askCard({ title: t('Remove {name}?', { name: pairName(pair) }), text: t('This device can no longer connect without a code.'), yes: t('Remove'), no: t('Cancel'), danger: true });
  if (answer === 'yes') removePair(id);
}

/* One of them from close up */

function openDevice(id) {
  const pair = trustedPairs().find((p) => p.id === id);
  if (!pair) return;
  openedPair = id;
  $('device-name').value = pair.label || '';
  $('device-name').placeholder = deviceName(pair);
  openCard('device-overlay');
  showDevice();
}

function showDevice() {
  const pair = trustedPairs().find((p) => p.id === openedPair);
  if (!pair) { closeDevice(); return; }
  $('device-picture').replaceChildren(pairPicture(pair));
  $('device-title').textContent = pairName(pair);
  $('device-status').textContent = [isPerson(pair) ? deviceName(pair) : '', pair.plat, statusText(pair)].filter(Boolean).join(' \u00b7 ');
  $('btn-device-help').hidden = pairStatus(pair) !== 'blocked';
}

function closeDevice() {
  openedPair = '';
  closeCard('device-overlay');
}

// Without a name, or with its own, it is a device again.
function nameDevice(value) {
  const pair = trustedPairs().find((p) => p.id === openedPair);
  if (!pair) return;
  const name = value.trim().slice(0, 40);
  changePair(pair.id, { label: name === deviceName(pair) ? '' : name });
}

/* SHARING WITH ONE OF THEM. state.share is { name, pairs } while files are being chosen. */

function shareWith(id) {
  const pair = trustedPairs().find((p) => p.id === id && p.admit);
  if (!pair) return;
  const name = pairName(pair);
  const status = pairStatus(pair);
  if (status === 'blocked') { showBlocked(name); return; }
  if (status !== 'online') { sendFailed(id, t('{name} is offline. Open DropNet there and keep it on the screen, then try again.', { name }), true); return; }
  closeDevice();
  // Whatever is still in the list was meant for someone else.
  forgetUndo();
  state.files = [];
  state.texts = [];
  Main.onClickDrop();
  state.share = { name, pairs: [id] };
  showShareBar();
  $('file-input').click();
}

function showShareBar() {
  $('share-bar').hidden = !state.share;
  if (state.share) $('share-bar-text').textContent = t('Sharing with {name}', { name: state.share.name });
  $('btn-go-live').hidden = !!state.share;
  $('live-join').hidden = !!state.share && !state.codeShown;
  $('btn-show-code').hidden = !state.share || !!state.codeShown;
  renderNearby();
}

// Something was added while sharing with someone: only they may see it.
function markShare(items) {
  if (!state.share || isGuest()) return;
  for (const x of items) { x.toPairs = state.share.pairs; x.toName = state.share.name; }
}

async function deliverShare() {
  if (!state.share || isGuest() || (!state.files.length && !state.texts.length)) return;
  warnMobileData();
  const { name, pairs } = state.share;
  if (!state.live) await Main.onClickGoLive();
  if (!state.live) return;
  let asked = 0;
  for (const id of pairs) {
    const invite = nearby.invited.get(id);
    if (pairInRoom(id) || (invite && invite.code === state.code)) continue;
    if (bestLink(id)) { sendToTrusted(id, true); asked++; }
  }
  if (asked) toast(t('Waiting for {name}\u2026', { name }));
  else if (!pairs.some(pairInRoom) && !nearby.invited.size) sendFailed(pairs[0], t('{name} is offline. Open DropNet there and keep it on the screen, then try again.', { name }));
}

function endShare() {
  state.share = null;
  state.codeShown = false;
  showShareBar();
}

// Files for one of them are shown to nobody else, also when others are in the room.
function meantFor(item, id) {
  if (!item.toPairs) return true;
  const member = [...state.members.values()].find((x) => x.id === id);
  return !!member && item.toPairs.includes(member.pairId);
}

function warnMobileData() {
  const { connection } = navigator;
  const size = state.files.reduce((sum, f) => sum + f.size, 0);
  if (connection && connection.type === 'cellular' && size > 50 * 1024 * 1024) toast(t('You are using mobile data'), true);
}
