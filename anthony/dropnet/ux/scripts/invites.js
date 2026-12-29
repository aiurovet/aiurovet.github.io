/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Adding people with a link or a QR code instead of a room and a PIN.
//
// The link holds a one-time secret. Both devices work out the same meeting place from it (see
// nearby.js) and prove the secret to each other. Then the inviter is asked whether that really is
// the right person, and only after a yes both get a fresh key. So a link that was used, or that
// someone finds later, opens nothing.

'use strict';

/* INVITING PEOPLE */

// Ours: { id, key, role: 'host', at, person }. One we accepted: { id, key, role: 'guest', at, from }.
const INVITES_KEY = 'dropnet-invites';
const INVITES_MAX = 10;
const INVITE_DAYS = 7;
const ADD_WAIT_MS = 10000;

const adding = { shown: null, link: null, offer: null };

function readInvites() {
  try {
    const list = JSON.parse(localStorage.getItem(INVITES_KEY) || '[]');
    return Array.isArray(list) ? list.filter((x) => x && /^[0-9a-f]{48}$/.test(x.key) && Date.now() - x.at < INVITE_DAYS * 86400000) : [];
  } catch (err) { return []; }
}

function saveInvites(list) {
  try { localStorage.setItem(INVITES_KEY, JSON.stringify(list.slice(-INVITES_MAX))); } catch (err) { /* storage blocked */ }
  if (currentScreen() === 'settings') renderPeople();
}

function removeInvite(id) {
  saveInvites(readInvites().filter((x) => x.id !== id));
  for (const link of linksOf(id)) closeLink(link);
  stopMeeting(id);
}

// Everyone we may link up with: trusted devices, and invitations that are still open.
function linkPairs() {
  return [...(state.settings.findable ? trustedPairs() : []), ...readInvites()];
}

function lookForInvited() {
  nearby.dialedAt = 0;
  startNearby();
}

/* The one who invites */

function inviteLink(invite) {
  // After the #, so it never reaches the web server.
  return `${location.origin}${location.pathname}#add=${invite.key}&from=${encodeURIComponent(myName())}`;
}

function makeInvite(person = '') {
  if (!trustAvailable() || !window.Peer) { toast(t('This only works on a secure (https) page')); return; }
  const invite = { id: secureToken(), key: secureToken(), role: 'host', at: Date.now(), person };
  saveInvites([...readInvites(), invite]);
  showInvite(invite);
  lookForInvited();
}

function showInvite(invite) {
  adding.shown = invite;
  drawQr($('add-qr'), inviteLink(invite));
  $('btn-add-share').hidden = !navigator.share;
  openCard('add-overlay');
}

async function shareInvite() {
  if (!adding.shown) return;
  try {
    await navigator.share({ title: 'DropNet', text: t('{name} invites you to share files with DropNet', { name: myName() }), url: inviteLink(adding.shown) });
  } catch (err) {
    if (!err || err.name !== 'AbortError') copyInvite();
  }
}

function copyInvite() {
  if (adding.shown) copyText(inviteLink(adding.shown), t('Link copied'));
}

function openCard(id) {
  const ov = $(id);
  ov.hidden = false;
  void ov.offsetWidth;
  ov.classList.add('open');
}

function closeCard(id) {
  $(id).classList.remove('open');
  $(id).hidden = true;
}

// Someone came with our link and has told us who they are.
function onInvited(link) {
  if (adding.link || link.asked) return; // one at a time; the others are asked about afterwards
  const { name, device } = link.profile;
  link.asked = true;
  adding.link = link;
  closeCard('add-overlay');
  $('newcomer-face').replaceChildren(faceEl(link.profile.face, name));
  $('newcomer-title').textContent = t('Add {name}?', { name });
  $('newcomer-text').textContent = t('Someone opened your invitation on “{device}”. Add them only if this is who you sent it to.', { device: device || name });
  const known = trustedPairs().find((p) => p.inbox && p.inbox === link.inbox);
  fillPersonPicker($('newcomer-person'), link.pair.person || (known && known.person) || 'new', name);
  if (!$('newcomer-person').value) $('newcomer-person').value = 'new';
  openCard('newcomer-overlay');
  playChime('pair');
  notifyHidden('transfers', 'DropNet', t('{name} accepted your invitation', { name }), 'newcomer', 'home');
}

async function answerNewcomer(yes) {
  const { link } = adding;
  closeCard('newcomer-overlay');
  closeNote('newcomer');
  if (!link) return;
  const invite = link.pair;
  const { name } = link.profile;
  const person = $('newcomer-person').value;
  adding.link = null;
  if (!yes) {
    if (link.conn.open) link.conn.send({ t: 'not-added' });
    setTimeout(() => removeInvite(invite.id), 500);
    askNext();
    return;
  }
  const key = secureToken();
  const heard = new Promise((resolve) => {
    link.onAdded = resolve;
    setTimeout(resolve, ADD_WAIT_MS, false);
  });
  if (link.conn.open) link.conn.send({ t: 'added', key });
  // Not before they have it, or only one side would know the other.
  if (!link.conn.open || !await heard) {
    link.asked = false;
    toast(t('The connection to {name} was lost. Keep DropNet open on both devices to try again', { name }), true);
    closeLink(link);
    lookForInvited();
    return;
  }
  addInvited(link, key, person);
  askNext();
}

function askNext() {
  const next = [...nearby.links.values()].find((x) => x.pair.role === 'host' && x.profile && !x.asked && x.conn.open);
  if (next) onInvited(next);
}

// Both sides: from now on this is a trusted device like any other.
function addInvited(link, key, person) {
  const invite = link.pair;
  const { name, device, face } = link.profile || { name: invite.from || t('A device'), device: '', face: null };
  const known = link.inbox ? trustedPairs().find((p) => p.inbox === link.inbox) : null; // the same device, added before
  let who = person || '';
  if (person === 'new') who = known && personOf(known.person) ? known.person : addPerson(name).id;
  const pair = { id: secureToken(), key, name, device, face, at: Date.now(), admit: true, person: who, ...(link.inbox ? { inbox: link.inbox } : {}), ...(known && known.label ? { label: known.label } : {}) };
  link.pair = pair;
  savePairs([...trustedPairs().filter((p) => !known || p.id !== known.id), pair]);
  if (known) for (const x of linksOf(known.id)) closeLink(x);
  saveInvites(readInvites().filter((x) => x.id !== invite.id));
  // The meeting place is no longer needed; the link moves to the usual address.
  setTimeout(() => { stopMeeting(invite.id); lookForInvited(); }, 2500);
  haptic([18, 40, 26]);
  toast(t('{name} is added. You can send to each other now', { name: pairName(pair) }), true);
  renderNearby();
  if (currentScreen() === 'settings') renderPeople();
}

/* The one who was invited */

// Opened with a link: #add=<secret>&from=<name>
function takeInviteLink() {
  const params = new URLSearchParams(location.hash.slice(1));
  const key = params.get('add') || '';
  if (!key) return;
  history.replaceState(null, '', location.pathname + location.search); // not kept in the address bar
  if (!/^[0-9a-f]{48}$/.test(key)) { toast(t('This invitation link is not complete'), true); return; }
  const from = String(params.get('from') || '').trim().slice(0, 40) || t('Someone');
  const known = readInvites().find((x) => x.key === key);
  if (known && known.role === 'host') { toast(t('This is your own invitation. Send it to someone else'), true); return; }
  if (known) { toast(t('Waiting for {name}\u2026', { name: from })); lookForInvited(); return; }
  if (!trustAvailable() || !window.Peer) { toast(t('This only works on a secure (https) page'), true); return; }
  adding.offer = { key, from };
  $('offer-title').textContent = t('{name} invites you', { name: from });
  $('offer-name').value = state.settings.profileName;
  $('offer-name').placeholder = myDevice();
  openCard('offer-overlay');
}

function answerInviteLink(yes) {
  const { offer } = adding;
  adding.offer = null;
  closeCard('offer-overlay');
  if (!yes || !offer) return;
  const name = $('offer-name').value.trim();
  if (name !== state.settings.profileName) {
    state.settings.profileName = name;
    onProfileChanged();
  }
  unlockAudio();
  saveInvites([...readInvites(), { id: secureToken(), key: offer.key, role: 'guest', at: Date.now(), from: offer.from }]);
  toast(t('Waiting for {name}\u2026', { name: offer.from }), true);
  lookForInvited();
}

/* Messages on a link that belongs to an invitation */

function onInviteMessage(link, msg) {
  const { role, from } = link.pair;
  if (msg.t === 'inbox' && INBOX_FORMAT.test(msg.inbox || '') && msg.inbox !== myInbox()) link.inbox = msg.inbox;
  if (msg.t === 'profile') {
    link.profile = cleanProfile(msg);
    if (role === 'host') onInvited(link);
  }
  if (role === 'host' && msg.t === 'got-added' && link.onAdded) link.onAdded(true);
  if (role === 'guest' && msg.t === 'added' && /^[0-9a-f]{48}$/.test(msg.key)) {
    link.conn.send({ t: 'got-added' });
    addInvited(link, msg.key, 'new');
  }
  if (role === 'guest' && msg.t === 'not-added') {
    toast(t('{name} did not add you', { name: from }), true);
    removeInvite(link.pair.id);
  }
}

function onInviteLinkGone(link) {
  if (adding.link !== link) return;
  adding.link = null;
  closeCard('newcomer-overlay');
  closeNote('newcomer');
  askNext();
}

/* Settings: invitations that are still open */

function showInvites() {
  const list = $('invite-list');
  list.replaceChildren();
  for (const invite of readInvites()) {
    const row = document.createElement('div');
    row.className = 'person-row';
    const main = document.createElement('div');
    main.className = 'person-main';
    const title = document.createElement('span');
    title.className = 'settings-title';
    const person = invite.person && personOf(invite.person);
    title.textContent = invite.role === 'guest' ? invite.from : person ? person.name : t('Invitation');
    const sub = document.createElement('span');
    sub.className = 'settings-desc';
    sub.textContent = `${t(invite.role === 'guest' ? 'Waiting until both of you have DropNet open' : 'Waiting for someone to accept')} \u00b7 ${t('until {date}', { date: new Date(invite.at + INVITE_DAYS * 86400000).toLocaleDateString() })}`;
    main.append(title, sub);
    row.append(main);
    if (invite.role === 'host') row.append(smallButton('btn small tonal', t('Show link'), t('Show link'), () => showInvite(invite)));
    row.append(smallButton('file-x', t('Remove') + ': ' + title.textContent, '\u2715', () => removeInvite(invite.id)));
    list.appendChild(row);
  }
}
