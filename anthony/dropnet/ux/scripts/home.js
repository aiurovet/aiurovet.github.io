/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The home screen: you, your people, and what can be done with them.

'use strict';

/* HOME: PEOPLE */

const home = { person: '', group: '', learnFrom: '' };
const NOTICES_KEY = 'dropnet-notices';

// 'online' | 'blocked' (DropNet is open there, but a network is in the way) | 'offline'
function pairStatus(pair) {
  if (linksOf(pair.id).length) return 'online';
  return Date.now() - (nearby.blocked.get(pair.id) || 0) < BLOCKED_FOR_MS ? 'blocked' : 'offline';
}

function pairsOf(personId) {
  return trustedPairs().filter((p) => p.person === personId);
}

function personStatus(personId) {
  const all = pairsOf(personId).map(pairStatus);
  return all.includes('online') ? 'online' : all.includes('blocked') ? 'blocked' : 'offline';
}

function statusText(personId) {
  const status = personStatus(personId);
  if (status === 'blocked') return t('Can\u2019t connect');
  if (status === 'offline') return t(pairsOf(personId).length ? 'Offline' : 'No devices yet');
  const links = pairsOf(personId).flatMap((p) => linksOf(p.id));
  return t('Online') + (links.every((x) => x.network === 'other') ? ` \u00b7 ${t('Another network')}` : '');
}

function dotted(face, name, status) {
  const box = document.createElement('span');
  box.className = `dotted is-${status}`;
  box.appendChild(faceEl(face, name));
  return box;
}

function personFace(person) {
  return person.face || cleanFace((pairsOf(person.id).find((p) => p.face) || {}).face);
}

function textBox(title, sub) {
  const main = document.createElement('span');
  main.className = 'person-main';
  const a = document.createElement('b');
  a.textContent = title;
  const b = document.createElement('span');
  b.className = 'settings-desc';
  b.textContent = sub;
  main.append(a, b);
  return main;
}

// Called whenever people, devices or connections change.
function renderPeople() {
  if (currentScreen() === 'home') renderHome();
  if (!$('person-overlay').hidden) showPersonDevices();
  if (state.dm && currentScreen() === 'chat') refreshChatButtons();
  if (currentScreen() === 'settings') renderSync();
}

function focusKey(el) {
  return el.dataset.key || el.getAttribute('aria-label') || '';
}

function renderHome() {
  const at = document.activeElement && $('screen-home').contains(document.activeElement) ? focusKey(document.activeElement) : '';
  $('home-me').replaceChildren(faceEl(cleanFace(state.settings.face), myName()), textBox(myName(), t('Your profile')));
  showNotices();
  renderClip();
  const list = $('people-list');
  list.replaceChildren();
  for (const person of sortedPeople()) list.appendChild(personRow(person));
  const mine = pairsOf(ME);
  if (mine.length) list.appendChild(personRow({ ...personOf(ME), name: t('My devices') }));
  for (const pair of trustedPairs().filter((p) => !p.admit)) list.appendChild(waitingRow(pair));
  $('people-empty').hidden = list.childElementCount > 0;
  const groups = $('group-list');
  groups.replaceChildren();
  for (const group of readGroups()) groups.appendChild(groupRow(group));
  $('btn-add-group').hidden = readPeople().length < 2;
  showInvites();
  // Drawing the list again must not lose the place of someone who uses the keyboard.
  const again = at && [...$('screen-home').querySelectorAll('button')].find((b) => focusKey(b) === at);
  if (again && document.activeElement === document.body) again.focus({ preventScroll: true });
}

function personRow(person) {
  const status = personStatus(person.id);
  const row = document.createElement('div');
  row.className = 'person-row';
  row.dataset.person = person.id;
  const open = document.createElement('button');
  open.className = 'person-open';
  open.dataset.key = 'person ' + person.id;
  open.append(dotted(personFace(person), person.name, status), textBox((person.pin && person.id !== ME ? '\u2605 ' : '') + person.name, statusText(person.id)));
  open.onclick = () => openPerson(person.id);
  const unread = dm.unread.get(person.id) || 0;
  const chat = smallButton(`btn small ${unread ? 'filled' : 'tonal'} person-chat`, `${t('Chat')}: ${person.name}`, t('Chat') + (unread ? ` \u00b7 ${unread}` : ''), () => openDm(person.id));
  const share = smallButton('btn small tonal person-share' + (status === 'online' ? '' : ' is-off'), `${t('Share')}: ${person.name}`, t('Share'), () => shareWith(person.id));
  row.append(open, chat, share);
  if (person.id !== ME) row.append(smallButton('file-x', `${t('Remove')}: ${person.name}`, '\u2715', () => askRemovePerson(person.id)));
  return row;
}

// Trusts us, but was never added back.
function waitingRow(pair) {
  const row = document.createElement('div');
  row.className = 'person-row';
  row.append(faceEl(cleanFace(pair.face), pair.name), textBox(pair.name, t('Wants to be added')),
    smallButton('btn small filled trust-back', `${t('Add')}: ${pair.name}`, t('Add'), () => trustPair(pair.id)),
    smallButton('file-x', `${t('Remove')}: ${pair.name}`, '\u2715', () => removePair(pair.id)));
  return row;
}

function groupRow(group) {
  const online = group.people.filter((id) => personStatus(id) === 'online').length;
  const row = document.createElement('div');
  row.className = 'person-row';
  const open = document.createElement('button');
  open.className = 'person-open';
  open.dataset.key = 'group ' + group.id;
  open.append(faceEl(null, group.name), textBox(group.name, t('{n} of {all} online', { n: online, all: group.people.length })));
  open.onclick = () => openGroup(group.id);
  row.append(open, smallButton('btn small tonal group-share' + (online ? '' : ' is-off'), `${t('Share')}: ${group.name}`, t('Share'), () => shareWithGroup(group.id)),
    smallButton('file-x', `${t('Remove')}: ${group.name}`, '\u2715', () => writeList(GROUPS_KEY, readGroups().filter((g) => g.id !== group.id))));
  return row;
}

async function askRemovePerson(id) {
  const person = personOf(id);
  if (!person) return;
  const answer = await askCard({
    title: t('Remove {name}?', { name: person.name }),
    text: t('You can no longer chat or share without a code. Files that were already shared stay.'),
    yes: t('Remove'), no: t('Cancel'), danger: true,
  });
  if (answer !== 'yes') return;
  if (home.person === id) closePerson();
  removePerson(id);
}

/* One question with two or three answers. Resolves to 'yes', 'no' or 'extra'. */

let askDone = null;

function askCard({ title, text, yes, no, extra, danger }) {
  answerCard('no');
  $('ask-title').textContent = title;
  $('ask-text').textContent = text;
  $('btn-ask-yes').textContent = yes;
  $('btn-ask-yes').className = danger ? 'btn outlined danger' : 'btn filled';
  $('btn-ask-no').textContent = no;
  $('btn-ask-extra').hidden = !extra;
  $('btn-ask-extra').textContent = extra || '';
  openCard('ask-overlay');
  return new Promise((resolve) => { askDone = resolve; });
}

function answerCard(answer) {
  const done = askDone;
  askDone = null;
  closeCard('ask-overlay');
  if (done) done(answer);
}

/* What one person looks like from close up */

function openPerson(id) {
  const person = personOf(id);
  if (!person) return;
  home.person = id;
  const me = id === ME;
  $('person-name').value = me ? state.settings.profileName : person.name;
  $('person-name').placeholder = me ? myDevice() : '';
  $('person-note').hidden = !me;
  $('btn-person-pin').hidden = $('btn-person-remove').hidden = $('person-actions').hidden = me;
  $('btn-person-call').hidden = $('btn-person-video').hidden = !canCall();
  $('btn-my-device').hidden = !me;
  $('btn-person-device').hidden = me;
  $('person-devices').open = me;
  showPersonFace();
  showPersonDevices();
  openCard('person-overlay');
}

function closePerson() {
  home.person = '';
  closeCard('person-overlay');
}

function showPersonFace() {
  const person = personOf(home.person);
  if (!person) return;
  $('btn-person-face').replaceChildren(faceEl(person.id === ME ? person.face : personFace(person), person.id === ME ? myName() : person.name));
  $('btn-person-pin').textContent = person.pin ? `\u2605 ${t('Favorite')}` : `\u2606 ${t('Favorite')}`;
  $('btn-person-pin').setAttribute('aria-pressed', String(!!person.pin));
}

function showPersonDevices() {
  const person = personOf(home.person);
  if (!person) { closePerson(); return; }
  const list = $('person-device-list');
  if (list.contains(document.activeElement) && document.activeElement.matches('input')) return; // someone is typing
  const pairs = pairsOf(person.id);
  $('person-status').textContent = person.id === ME ? '' : statusText(person.id);
  $('person-status').hidden = person.id === ME;
  $('btn-person-help').hidden = personStatus(person.id) !== 'blocked';
  $('person-devices-title').textContent = `${t('Devices')} (${pairs.length + (person.id === ME ? 1 : 0)})`;
  list.replaceChildren();
  if (person.id === ME) {
    const row = document.createElement('div');
    row.className = 'device-row';
    row.append(textBox(myDevice(), [platformInfo().label, t('This device')].join(' \u00b7 ')));
    list.appendChild(row);
  }
  for (const pair of pairs) {
    const row = document.createElement('div');
    row.className = 'device-row';
    row.dataset.pair = pair.id;
    const main = document.createElement('div');
    main.className = 'person-main';
    const sub = document.createElement('span');
    sub.className = 'settings-desc';
    const status = pairStatus(pair);
    sub.textContent = [pair.plat, t(status === 'online' ? 'Online' : status === 'blocked' ? 'Can\u2019t connect' : 'Offline')].filter(Boolean).join(' \u00b7 ');
    main.append(nameBox(deviceLabel(pair), t('Device name'), (v) => changePair(pair.id, { label: v }, true)), sub);
    row.append(main, smallButton('file-x device-remove', `${t('Remove')}: ${deviceLabel(pair)}`, '\u2715', () => askRemoveDevice(pair.id)));
    list.appendChild(row);
  }
}

async function askRemoveDevice(id) {
  const pair = trustedPairs().find((p) => p.id === id);
  if (!pair) return;
  const answer = await askCard({ title: t('Remove {name}?', { name: deviceLabel(pair) }), text: t('This device can no longer connect without a code.'), yes: t('Remove'), no: t('Cancel'), danger: true });
  if (answer === 'yes') removePair(id);
}

function onPersonName(value) {
  const name = value.trim();
  if (home.person === ME) Main.onChangeProfileName(name);
  else if (name) changePerson(home.person, { name });
  else $('person-name').value = (personOf(home.person) || {}).name || '';
  showPersonFace();
}

function onPersonFace() {
  const person = personOf(home.person);
  if (!person) return;
  if (person.id === ME) { Main.onClickMyFace(); return; }
  editFace(person.name, person.face, (face) => { changePerson(person.id, { face }); showPersonFace(); });
}

/* Groups */

function openGroup(id) {
  const group = readGroups().find((g) => g.id === id);
  if (!group) return;
  home.group = id;
  $('group-name').value = group.name;
  showGroupPeople();
  openCard('group-overlay');
}

function showGroupPeople() {
  const group = readGroups().find((g) => g.id === home.group);
  if (!group) return;
  const box = $('group-people');
  box.replaceChildren();
  for (const p of sortedPeople()) {
    const on = group.people.includes(p.id);
    const chip = document.createElement('button');
    chip.className = 'chip' + (on ? ' selected' : '');
    chip.setAttribute('aria-pressed', String(on));
    chip.textContent = (on ? '\u2713 ' : '') + p.name;
    chip.onclick = () => { changeGroup({ people: on ? group.people.filter((x) => x !== p.id) : [...group.people, p.id] }); showGroupPeople(); };
    box.appendChild(chip);
  }
}

function changeGroup(change) {
  writeList(GROUPS_KEY, readGroups().map((g) => (g.id === home.group ? { ...g, ...change } : g)));
}

function addGroup() {
  const group = { id: secureToken().slice(0, 16), name: t('New group'), people: [] };
  writeList(GROUPS_KEY, [...readGroups(), group]);
  openGroup(group.id);
  $('group-name').select();
}

function closeGroup() {
  const group = readGroups().find((g) => g.id === home.group);
  if (group && !group.people.length) writeList(GROUPS_KEY, readGroups().filter((g) => g.id !== group.id)); // nothing was chosen
  home.group = '';
  closeCard('group-overlay');
}

/* SHARING WITH PEOPLE. state.share is { name, pairs } while files are being chosen for someone. */

function shareWith(personId) {
  const person = personOf(personId);
  const online = pairsOf(personId).filter((p) => p.admit && pairStatus(p) === 'online');
  if (!online.length) {
    if (personStatus(personId) === 'blocked') showBlocked(person.name);
    else toast(t('{name} is offline. They need to have DropNet open', { name: person.name }), true);
    return;
  }
  if (personId !== ME) closePerson();
  if (online.length === 1) { startShare(personId === ME ? deviceLabel(online[0]) : person.name, [online[0].id], personId); return; }
  const list = $('device-choice');
  list.replaceChildren();
  for (const pair of online) {
    const btn = document.createElement('button');
    btn.className = 'btn tonal';
    btn.textContent = [deviceLabel(pair), pair.plat].filter(Boolean).join(' \u00b7 ');
    btn.onclick = () => { closeCard('device-overlay'); startShare(pairName(pair), [pair.id], personId); };
    list.appendChild(btn);
  }
  $('device-title').textContent = t('Which device?');
  openCard('device-overlay');
}

function shareWithGroup(id) {
  const group = readGroups().find((g) => g.id === id);
  if (!group) return;
  const pairs = group.people.map(bestPair).filter(Boolean).map((p) => p.id);
  if (!pairs.length) { toast(t('Nobody in this group is online'), true); return; }
  startShare(group.name, pairs, '');
}

function startShare(name, pairs, personId) {
  if (personId && personId !== ME) changePerson(personId, { last: pairs[0] }, true);
  // Whatever is still in the list was meant for someone else.
  state.files = [];
  state.texts = [];
  Main.onClickDrop();
  state.share = { name, pairs };
  showShareBar();
  $('file-input').click();
}

function showShareBar() {
  $('share-bar').hidden = !state.share;
  if (state.share) $('share-bar-text').textContent = t('Sharing with {name}', { name: state.share.name });
  $('btn-go-live').hidden = !!state.share;
  $('nearby').hidden = !!state.share || !trustAvailable() || !window.Peer;
  $('live-join').hidden = !!state.share && !state.codeShown;
  $('btn-show-code').hidden = !state.share || !!state.codeShown;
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
  else if (!pairs.some(pairInRoom) && !nearby.invited.size) toast(t('{name} is offline. They need to have DropNet open', { name }), true);
}

function endShare() {
  state.share = null;
  state.codeShown = false;
  showShareBar();
}

// Files for one person are shown to nobody else, also when others are in the room.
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

/* Small news: a person has added a device */

function readNotices() {
  return readList(NOTICES_KEY);
}

function showNotices() {
  const box = $('home-notices');
  box.replaceChildren();
  for (const x of readNotices()) {
    if (!trustedPairs().some((p) => p.id === x.pair)) continue;
    const card = document.createElement('div');
    card.className = 'card notice';
    const text = document.createElement('p');
    text.textContent = t('{name} added a device: {device}', { name: (personOf(x.person) || x).name, device: x.device });
    const row = document.createElement('div');
    row.className = 'share-actions';
    row.append(smallButton('btn small filled notice-ok', 'OK', 'OK', () => dropNotice(x.id)), smallButton('btn small outlined danger notice-remove', t('Remove'), t('Remove'), () => { dropNotice(x.id); removePair(x.pair); }));
    card.append(text, row);
    box.appendChild(card);
  }
}

function addNotice(person, pair) {
  writeList(NOTICES_KEY, [...readNotices().slice(-9), { id: secureToken().slice(0, 16), name: (personOf(person) || { name: '' }).name, person, pair: pair.id, device: deviceLabel(pair) }]);
}

function dropNotice(id) {
  writeList(NOTICES_KEY, readNotices().filter((x) => x.id !== id));
}

/* Learn */

function openLearn(part) {
  for (const id of ['person-overlay', 'blocked-overlay']) closeCard(id);
  home.person = '';
  home.learnFrom = currentScreen();
  showScreen('learn');
  for (const el of document.querySelectorAll('#screen-learn details')) el.open = el.id === 'learn-' + part;
  if (part) $('learn-' + part).scrollIntoView({ block: 'start' });
}
