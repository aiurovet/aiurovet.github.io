/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// "Add my device": two devices of one person. Each then introduces the other to everyone it knows.
//
// No key is ever copied. For every device of every friend the introducing device makes a new key,
// gives one half of the news to the new device and the other half to the friend, and forgets the key.

'use strict';

/* MY OWN DEVICES */

const VOUCH_KEY = 'dropnet-vouch';          // news that friends have not received yet
const VOUCH_DAYS = 60;
const INTROS_MAX = 100;
const KEY_FORMAT = /^[0-9a-f]{48}$/;

function readVouches() {
  try {
    const list = JSON.parse(localStorage.getItem(VOUCH_KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => x && KEY_FORMAT.test(x.key) && Date.now() - x.at < VOUCH_DAYS * 86400000) : [];
  } catch (err) { return []; }
}

function saveVouches(list) {
  try { localStorage.setItem(VOUCH_KEY, JSON.stringify(list.slice(-500))); } catch (err) { /* storage blocked */ }
}

// Whenever two own devices meet: who I am, and whom the other one has not heard of yet. Everybody is
// mentioned once, so that someone removed on one device does not come back by itself.
function introduceAll(link) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || pair.person !== ME || !link.conn.open) return;
  if (link.intros) { link.introAgain = true; return; }
  const heard = (p) => (p.told || []).includes(pair.id);
  const intros = trustedPairs().filter((p) => p.id !== pair.id && p.admit && p.inbox && personOf(p.person) && !heard(p)).slice(0, INTROS_MAX).map((p) => {
    const person = personOf(p.person);
    return {
      key: secureToken(), inbox: p.inbox, to: p.id,
      device: { name: p.name, device: p.device || '', plat: p.plat || '', label: p.label || '', face: p.face || null },
      person: p.person === ME ? { id: ME } : { id: person.id, name: person.name, face: person.face || null, pin: !!person.pin },
    };
  });
  link.intros = intros;
  if (!intros.length && link.introduced) { link.intros = null; return; }
  link.introduced = true;
  link.conn.send({ t: 'mine', name: state.settings.profileName, face: cleanFace(state.settings.face), intros: intros.map(({ to, ...x }) => x) });
}

// The other own device tells whom it knows. Answers with the ones that were new here.
function onMine(link, msg) {
  const by = trustedPairs().find((p) => p.id === link.pair.id);
  if (!by || by.person !== ME) return;
  if (!state.settings.profileName && typeof msg.name === 'string' && msg.name.trim()) {
    state.settings.profileName = msg.name.trim().slice(0, 32);
    if (!state.settings.face) state.settings.face = cleanFace(msg.face);
    onProfileChanged();
  }
  const taken = [];
  for (const x of Array.isArray(msg.intros) ? msg.intros.slice(0, INTROS_MAX) : []) {
    if (!x || !KEY_FORMAT.test(x.key) || !INBOX_FORMAT.test(x.inbox || '') || x.inbox === myInbox() || !x.person || typeof x.person.id !== 'string') continue;
    // `intro` means that we never got through yet: then the newest key is the one that counts.
    const known = trustedPairs().find((p) => p.inbox === x.inbox);
    if (known && !known.intro) continue;
    if (known) savePairs(trustedPairs().filter((p) => p.id !== known.id));
    const d = x.device || {};
    const profile = cleanProfile(d);
    let person = ME;
    if (x.person.id !== ME) {
      person = x.person.id.slice(0, 40);
      // Restored from a backup, the same person may have another number here.
      const same = readPeople().filter((p) => p.name.toLowerCase() === String(x.person.name || '').toLowerCase() && !pairsOf(p.id).length);
      if (!personOf(person) && same.length === 1) person = same[0].id;
      if (!personOf(person)) writeList(PEOPLE_KEY, [...readPeople(), { id: person, name: String(x.person.name || profile.name).slice(0, 40), face: cleanFace(x.person.face), pin: x.person.pin === true }], true);
    }
    savePairs([...trustedPairs(), { id: secureToken(), key: x.key, ...profile, label: String(d.label || '').slice(0, 40), inbox: x.inbox, at: Date.now(), admit: true, intro: true, person }]);
    taken.push(x.key);
  }
  if (link.conn.open) link.conn.send({ t: 'mine-ok', keys: taken });
  lookForInvited();
  renderPeople();
}

function onMineOk(link, msg) {
  const pair = trustedPairs().find((p) => p.id === link.pair.id);
  if (!pair || pair.person !== ME || !link.intros || !Array.isArray(msg.keys)) return;
  const news = link.intros.filter((x) => msg.keys.includes(x.key)).map((x) => ({
    to: x.to, key: x.key, at: Date.now(),
    device: { name: pair.name, device: pair.device || '', plat: pair.plat || '', face: pair.face || null, inbox: pair.inbox || link.inbox },
  })).filter((x) => INBOX_FORMAT.test(x.device.inbox || ''));
  const told = new Set(link.intros.map((x) => x.to));
  link.intros = null;
  saveVouches([...readVouches(), ...news]);
  savePairs(trustedPairs().map((p) => (told.has(p.id) ? { ...p, told: [...(p.told || []), pair.id].slice(-20) } : p)));
  for (const x of news) flushVouches(x.to);
  if (link.introAgain) { link.introAgain = false; introduceAll(link); }
}

// Someone was added here: my other devices should know them too.
function tellMyDevices() {
  for (const link of nearby.links.values()) introduceAll(link);
}

function flushVouches(pairId) {
  const link = bestLink(pairId);
  if (!link || !link.conn.open) return;
  for (const x of readVouches()) if (x.to === pairId) link.conn.send({ t: 'vouch', key: x.key, device: x.device });
}

// A friend's device brings a new device of the same friend.
function onVouch(link, msg) {
  const by = trustedPairs().find((p) => p.id === link.pair.id);
  const inbox = (msg.device || {}).inbox || '';
  if (!by || !by.admit || !personOf(by.person) || !KEY_FORMAT.test(msg.key) || !INBOX_FORMAT.test(inbox) || inbox === myInbox()) return;
  if (link.conn.open) link.conn.send({ t: 'vouch-got', key: msg.key });
  if (trustedPairs().some((p) => p.key === msg.key)) return;
  const pair = { id: secureToken(), key: msg.key, ...cleanProfile(msg.device), inbox, at: Date.now(), admit: true, person: by.person };
  const old = trustedPairs().find((p) => p.inbox === inbox);
  if (old && old.person !== by.person) return; // nobody can take over a device of someone else
  savePairs([...trustedPairs().filter((p) => p !== old && p.inbox !== inbox), pair]);
  if (old) return;
  addNotice(by.person, pair);
  toast(t('{name} added a device: {device}', { name: by.person === ME ? t('Me') : personOf(by.person).name, device: deviceLabel(pair) }), true);
  lookForInvited();
}

function onVouchGot(msg) {
  saveVouches(readVouches().filter((x) => x.key !== msg.key));
}
