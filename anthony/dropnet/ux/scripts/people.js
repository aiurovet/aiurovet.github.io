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
  if (!quiet) renderPeople();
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
  for (const pair of trustedPairs()) if (pair.person === id) removePair(pair.id);
  forgetDms(id);
  writeList(PEOPLE_KEY, readPeople().filter((p) => p.id !== id));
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
  if (!known || (known.name === profile.name && known.device === profile.device && (known.plat || '') === profile.plat && JSON.stringify(known.face || null) === JSON.stringify(profile.face))) return;
  changePair(pair.id, { name: profile.name, device: profile.device, plat: profile.plat, face: profile.face });
}

// Every device we added belongs to somebody. Someone of the same name is not assumed to be the
// same person, because anyone can call themselves anything.
function sortNewPair(id, choice = 'new') {
  const pair = trustedPairs().find((p) => p.id === id);
  if (!pair || personOf(pair.person)) return;
  changePair(id, { person: choice === 'new' || !personOf(choice) ? addPerson(pair.name).id : choice });
}

// Devices that were trusted before there were people.
function sortOldPairs() {
  for (const pair of trustedPairs()) if (pair.admit && !personOf(pair.person)) changePair(pair.id, { person: addPerson(deviceLabel(pair)).id });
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

/* Small building blocks */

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
