/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// People and groups. Trusted devices belong to people; the names given here stay on this device.

'use strict';

/* PEOPLE */

// A person is { id, name, face, pin, last }; `last` is the device that was sent to most recently.
// A trusted pair points to its person with `person`, and `label` is our own name for the device.
const PEOPLE_KEY = 'dropnet-people';
const GROUPS_KEY = 'dropnet-groups';
const PEOPLE_MAX = 200;
const ME = 'me';

function readList(key) {
  try {
    const list = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(list) ? list.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string') : [];
  } catch (err) { return []; }
}

function writeList(key, list, quiet) {
  try { localStorage.setItem(key, JSON.stringify(list.slice(0, PEOPLE_MAX))); } catch (err) { /* storage full or blocked */ }
  if (!quiet && currentScreen() === 'settings') renderPeople();
  renderNearby();
}

const readPeople = () => readList(PEOPLE_KEY);
const readGroups = () => readList(GROUPS_KEY).map((g) => ({ ...g, people: Array.isArray(g.people) ? g.people : [] }));

function personOf(id) {
  if (!id) return null;
  if (id === ME) return { id: ME, name: t('Me'), face: cleanFace(state.settings.face), pin: true };
  return readPeople().find((p) => p.id === id) || null;
}

// Favorites first, then by name.
function sortedPeople() {
  return readPeople().sort((a, b) => (!!b.pin - !!a.pin) || a.name.localeCompare(b.name));
}

function changePerson(id, change, quiet) {
  writeList(PEOPLE_KEY, readPeople().map((p) => (p.id === id ? { ...p, ...change } : p)), quiet);
}

function addPerson(name) {
  const person = { id: secureToken().slice(0, 16), name: String(name).trim().slice(0, 40) || t('New person'), face: null, pin: false };
  writeList(PEOPLE_KEY, [...readPeople(), person]);
  return person;
}

function removePerson(id) {
  writeList(GROUPS_KEY, readGroups().map((g) => ({ ...g, people: g.people.filter((x) => x !== id) })), true);
  writeList(PEOPLE_KEY, readPeople().filter((p) => p.id !== id), true);
  savePairs(trustedPairs().map((p) => (p.person === id ? { ...p, person: '' } : p)));
}

/* Devices of people */

function deviceLabel(pair) {
  return pair.label || pair.device || pair.name;
}

function pairName(pair) {
  const person = personOf(pair.person);
  if (!person) return pair.label || pair.name;
  // Several devices of one person need to be told apart.
  return trustedPairs().filter((p) => p.person === pair.person).length > 1 ? `${person.name} \u00b7 ${deviceLabel(pair)}` : person.name;
}

function pairFace(pair) {
  const person = personOf(pair.person);
  return cleanFace((person && person.face) || pair.face);
}

function changePair(id, change, quiet) {
  const list = trustedPairs().map((p) => (p.id === id ? { ...p, ...change } : p));
  if (quiet) {
    try { localStorage.setItem(TRUST_KEY, JSON.stringify(list)); } catch (err) { /* storage blocked */ }
    renderNearby();
  } else savePairs(list);
}

// What a trusted device says about itself now.
function rememberProfile(pair, profile) {
  const known = trustedPairs().find((p) => p.id === pair.id);
  if (!known || (known.name === profile.name && known.device === profile.device && JSON.stringify(known.face || null) === JSON.stringify(profile.face))) return;
  changePair(pair.id, { name: profile.name, device: profile.device, face: profile.face });
}

// Someone who chose a name becomes a person by itself. An existing person of that name is left
// alone, because anyone can call themselves anything.
function sortNewPair(id, choice) {
  const pair = trustedPairs().find((p) => p.id === id);
  if (!pair || pair.person) return;
  let person = choice;
  if (choice === undefined) person = pair.device && pair.name !== pair.device && !readPeople().some((p) => p.name === pair.name) ? 'new' : '';
  if (person === 'new') person = addPerson(pair.name).id;
  if (person) changePair(id, { person });
}

// A menu of everyone a device can belong to.
function personPicker(value) {
  const el = document.createElement('select');
  el.className = 'file-cat';
  fillPersonPicker(el, value);
  return el;
}

function fillPersonPicker(el, value, newName) {
  el.replaceChildren();
  const add = (v, label) => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = label;
    el.appendChild(o);
  };
  add('', t('No one, just a device'));
  add(ME, t('Me'));
  for (const p of sortedPeople()) add(p.id, p.name);
  add('new', newName ? t('New person: {name}', { name: newName }) : t('New person\u2026'));
  el.value = value || '';
}

/* Sending to people and groups */

function onlinePairs(personId) {
  return onlineTrusted().filter((p) => p.person === personId);
}

// For a group: the device we sent to last, or else the one we heard from last.
function bestPair(personId) {
  const online = onlinePairs(personId);
  const person = personOf(personId);
  const since = (p) => (bestLink(p.id) || { since: 0 }).since;
  return online.find((p) => person && p.id === person.last) || online.sort((a, b) => since(b) - since(a))[0];
}

async function sendToGroup(id) {
  const group = readGroups().find((g) => g.id === id);
  if (!group) return;
  if (!state.files.length && !state.texts.length) { toast(t('Add some files first')); return; }
  const pairs = group.people.map(bestPair).filter(Boolean);
  if (!state.live) await Main.onClickGoLive();
  if (!state.live) return;
  for (const pair of pairs) if (!pairInRoom(pair.id)) sendToTrusted(pair.id, true);
  toast(t('Waiting for {name}\u2026', { name: group.name }));
}

/* Settings: People */

const peopleTab = { later: null };

// Typing is not interrupted when a device reports something meanwhile.
function renderPeople() {
  const tab = $('settings-people');
  const at = document.activeElement;
  if (at && tab.contains(at) && at.matches('input:not([type=checkbox]), select')) { peopleTab.later = true; return; }
  peopleTab.later = null;
  showProfile();
  showPeople();
  showInvites();
  renderTrusted();
  showGroups();
}

function installPeopleTab() {
  $('settings-people').addEventListener('focusout', () => {
    // Not at once, or the button that is being tapped would be replaced under the finger.
    if (peopleTab.later) setTimeout(() => { if (peopleTab.later) renderPeople(); }, 400);
  });
}

function showProfile() {
  $('btn-my-face').replaceChildren(faceEl(cleanFace(state.settings.face), myName()));
  $('profile-name').value = state.settings.profileName;
  $('profile-name').placeholder = myDevice();
}

function smallButton(cls, label, text, onclick) {
  const b = document.createElement('button');
  b.className = cls;
  b.textContent = text;
  b.setAttribute('aria-label', label);
  b.title = label;
  b.onclick = onclick;
  return b;
}

function nameBox(value, label, onchange) {
  const el = document.createElement('input');
  el.className = 'text-input';
  el.maxLength = 40;
  el.value = value;
  el.autocomplete = 'off';
  el.setAttribute('aria-label', label);
  el.onchange = () => { const v = el.value.trim(); if (v) onchange(v); else el.value = value; };
  return el;
}

function showPeople() {
  const list = $('people-list');
  list.replaceChildren();
  const pairs = trustedPairs();
  for (const person of [personOf(ME), ...sortedPeople()]) {
    const devices = pairs.filter((p) => p.person === person.id);
    if (person.id === ME && !devices.length) continue;
    const row = document.createElement('div');
    row.className = 'person-row';
    row.dataset.person = person.id;
    const main = document.createElement('div');
    main.className = 'person-main';
    const sub = document.createElement('span');
    sub.className = 'settings-desc';
    sub.textContent = devices.length ? devices.map((p) => deviceLabel(p) + (linksOf(p.id).length ? ` (${t('online')})` : '')).join(', ') : t('No devices yet');
    if (person.id === ME) {
      const name = document.createElement('span');
      name.className = 'settings-title';
      name.textContent = person.name;
      main.append(name, sub);
      row.append(faceEl(person.face, myName()), main);
    } else {
      const theirs = person.face || (devices.find((p) => p.face) || {}).face;
      const face = smallButton('face-button', t('Change picture') + ': ' + person.name, '', () => editFace(person.name, person.face, (v) => changePerson(person.id, { face: v })));
      face.replaceChildren(faceEl(cleanFace(theirs), person.name));
      main.append(nameBox(person.name, t('Name'), (v) => { person.name = v; changePerson(person.id, { name: v }, true); }), sub);
      const pin = smallButton('file-x person-pin', t(person.pin ? 'Remove from favorites' : 'Add to favorites') + ': ' + person.name, person.pin ? '\u2605' : '\u2606', () => changePerson(person.id, { pin: !person.pin }));
      pin.setAttribute('aria-pressed', String(!!person.pin));
      if (!devices.length) main.append(smallButton('btn small tonal person-invite', t('Invite') + ': ' + person.name, t('Invite'), () => makeInvite(person.id)));
      row.append(face, main, pin, smallButton('file-x', t('Remove') + ': ' + person.name, '\u2715', () => removePerson(person.id)));
    }
    list.appendChild(row);
  }
  $('people-empty').hidden = list.childElementCount > 0;
}

function renderTrusted() {
  const list = $('trusted-list');
  list.replaceChildren();
  for (const pair of trustedPairs()) {
    const row = document.createElement('div');
    row.className = 'trusted-row';
    row.dataset.pair = pair.id;
    const main = document.createElement('div');
    main.className = 'person-main';
    const sub = document.createElement('span');
    sub.className = 'settings-desc';
    sub.textContent = [new Date(pair.at).toLocaleDateString(), linksOf(pair.id).length ? t('online') : '', pair.admit ? '' : t('Trusts this device')].filter(Boolean).join(' \u00b7 ');
    const label = document.createElement('label');
    label.className = 'belongs';
    const text = document.createElement('span');
    text.textContent = t('Belongs to');
    const who = personPicker(pair.person);
    who.onchange = () => {
      let person = who.value;
      who.blur();
      if (person === 'new') person = addPerson(pair.name).id;
      changePair(pair.id, { person });
      renderPeople();
    };
    label.append(text, who);
    main.append(nameBox(deviceLabel(pair), t('Device name'), (v) => changePair(pair.id, { label: v }, true)), sub, label);
    row.appendChild(main);
    if (!pair.admit) {
      const back = smallButton('btn small filled trust-back', t('Trust'), t('Trust'), () => trustPair(pair.id));
      row.appendChild(back);
    }
    row.appendChild(smallButton('file-x trusted-remove', t('Remove') + ': ' + deviceLabel(pair), '\u2715', () => removePair(pair.id)));
    list.appendChild(row);
  }
  $('trusted-empty').hidden = list.childElementCount > 0;
}

function showGroups() {
  const list = $('group-list');
  list.replaceChildren();
  const people = sortedPeople();
  for (const group of readGroups()) {
    const change = (x, quiet) => writeList(GROUPS_KEY, readGroups().map((g) => (g.id === group.id ? { ...g, ...x } : g)), quiet);
    const row = document.createElement('div');
    row.className = 'group-row';
    const top = document.createElement('div');
    top.className = 'person-row';
    top.append(nameBox(group.name, t('Name'), (v) => change({ name: v }, true)),
      smallButton('file-x', t('Remove') + ': ' + group.name, '\u2715', () => writeList(GROUPS_KEY, readGroups().filter((g) => g.id !== group.id))));
    const chips = document.createElement('div');
    chips.className = 'chips';
    for (const p of people) {
      const on = group.people.includes(p.id);
      const chip = document.createElement('button');
      chip.className = 'chip' + (on ? ' selected' : '');
      chip.setAttribute('aria-pressed', String(on));
      chip.textContent = (on ? '\u2713 ' : '') + p.name;
      chip.onclick = () => change({ people: on ? group.people.filter((x) => x !== p.id) : [...group.people, p.id] });
      chips.appendChild(chip);
    }
    row.append(top, chips);
    list.appendChild(row);
  }
  $('btn-add-group').disabled = !people.length;
  $('groups-note').hidden = people.length > 0;
}

function addGroup() {
  writeList(GROUPS_KEY, [...readGroups(), { id: secureToken().slice(0, 16), name: t('New group'), people: [] }]);
  selectLast('#group-list .group-row:last-child input');
}

function newPerson() {
  const person = addPerson('');
  selectLast(`#people-list [data-person="${person.id}"] input`);
}

function selectLast(selector) {
  const el = document.querySelector(selector);
  if (el) { el.focus(); el.select(); }
}
