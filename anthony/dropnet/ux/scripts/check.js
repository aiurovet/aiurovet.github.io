/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Connection check: tries every step a connection needs, one by one, and says what is wrong in plain words.

'use strict';

/* CONNECTION CHECK */

const checking = { run: 0, rows: [], advice: '', done: false };

function openCheck() {
  closeCard('blocked-overlay');
  openCard('check-overlay');
  runCheck();
}

function closeCheck() {
  checking.run++;
  closeCard('check-overlay');
}

function within(promise, ms) {
  return Promise.race([promise, new Promise((r) => setTimeout(r, ms, null))]).catch(() => null);
}

async function checkInternet() {
  if (navigator.onLine === false) return false;
  const res = await within(fetch('version.json?check=' + Date.now(), { cache: 'no-store' }), 8000);
  return !!(res && res.ok);
}

// How long the free service that introduces devices takes to answer, or 0.
function checkService() {
  if (!window.Peer) return Promise.resolve(0);
  const began = performance.now();
  return new Promise((resolve) => {
    const peer = new Peer({ debug: 0, config: PEER_CONFIG });
    const end = (ok) => { clearTimeout(timer); resolve(ok ? Math.max(1, Math.round(performance.now() - began)) : 0); if (!peer.destroyed) peer.destroy(); };
    const timer = setTimeout(end, 12000, false);
    peer.on('open', () => end(true));
    peer.on('error', () => end(false));
  });
}

// What this network lets through: 'open', 'strict' (every connection gets a new door), or 'closed'.
async function checkNetwork() {
  if (!window.RTCPeerConnection) return 'none';
  const pc = new RTCPeerConnection(PEER_CONFIG);
  const outside = [];
  try {
    pc.createDataChannel('check');
    const gathered = new Promise((resolve) => {
      pc.onicecandidate = (e) => { if (!e.candidate) resolve(); else if (e.candidate.type === 'srflx') outside.push(e.candidate); };
    });
    await pc.setLocalDescription(await pc.createOffer());
    await within(gathered, 7000);
  } catch (err) { /* counts as closed */ }
  pc.close();
  return natKind(outside);
}

function natKind(outside) {
  if (!outside.length) return 'closed';
  const doors = new Map();
  for (const c of outside) {
    const from = `${c.relatedAddress}:${c.relatedPort}`;
    if (!c.relatedPort || c.relatedPort === 9 || String(c.address).includes(':')) continue; // hidden by the browser, or IPv6
    doors.set(from, (doors.get(from) || new Set()).add(c.port));
  }
  return [...doors.values()].some((ports) => ports.size > 1) ? 'strict' : 'open';
}

function setCheckRow(id, mood, title, text) {
  const row = { id, mood, title, text };
  const at = checking.rows.findIndex((x) => x.id === id);
  if (at < 0) checking.rows.push(row); else checking.rows[at] = row;
  renderCheck();
}

async function runCheck() {
  const run = ++checking.run;
  const on = () => run === checking.run;
  checking.rows = [];
  checking.advice = '';
  checking.done = false;
  const wait = t('Checking\u2026');
  setCheckRow('internet', 'wait', t('Internet'), wait);
  const internet = await checkInternet();
  if (!on()) return;
  setCheckRow('internet', internet ? 'good' : 'bad', t('Internet'), t(internet ? 'Works' : 'No connection'));

  setCheckRow('service', 'wait', t('Meeting service'), wait);
  setCheckRow('network', 'wait', t('Your network'), wait);
  const [service, network] = await Promise.all([checkService(), checkNetwork()]);
  if (!on()) return;
  setCheckRow('service', service > 4000 ? 'fair' : service ? 'good' : 'bad', t('Meeting service'), service ? t(service > 4000 ? 'Answers slowly' : 'Answers') : t('No answer'));
  const kinds = { open: ['good', 'Lets connections through'], strict: ['fair', 'Strict: some other networks may not reach you'], closed: ['fair', 'Closed: works on the same Wi-Fi only'], none: ['bad', 'This browser does not support direct connections'] };
  setCheckRow('network', kinds[network][0], t('Your network'), t(kinds[network][1]));

  if (service) {
    serviceAnswered();
    nearby.dialedAt = 0;
    startNearby();
    const mine = trustedPairs().some((p) => p.person === ME) ? [personOf(ME)] : [];
    const people = [...mine, ...sortedPeople().filter((p) => pairsOf(p.id).length)].slice(0, 8);
    const name = (p) => (p.id === ME ? t('My devices') : p.name);
    for (const p of people) setCheckRow('p' + p.id, 'wait', name(p), wait);
    for (let i = 0; i < 12 && people.some((p) => personStatus(p.id) !== 'online'); i++) {
      await new Promise((r) => setTimeout(r, 1000));
      if (!on()) return;
    }
    const moods = { online: 'good', blocked: 'bad', offline: 'off' };
    for (const p of people) setCheckRow('p' + p.id, moods[personStatus(p.id)], name(p), statusText(p.id));
  }
  checking.done = true;
  checking.advice = checkAdvice(internet, service, network, [...document.querySelectorAll('.check-row[data-id^="p"]')].map((x) => x.dataset.mood));
  renderCheck();
}

function checkAdvice(internet, service, network, people) {
  if (!internet && !service) return t('This device has no internet. Check your Wi-Fi or mobile data.');
  if (!service) return t('The meeting service does not answer. Wait a few minutes. If it stays like this, try another Wi-Fi or mobile data, and turn off any VPN or ad blocker.');
  if (network === 'none') return t('Open DropNet in another browser.');
  if (people.includes('bad')) return t('Someone has DropNet open, but one of your networks is in the way. Use the same Wi-Fi, or a hotspot.');
  if (network === 'closed') return t('Your network blocks connections from outside. Use the same Wi-Fi as the other device, or a hotspot.');
  if (network === 'strict') return t('Connecting works on the same Wi-Fi. With people elsewhere it depends on their network too.');
  if (people.includes('off')) return t('Everything works here. Whoever is offline needs to open DropNet and keep it on the screen.');
  return t('Everything works.');
}

function renderCheck() {
  const list = $('check-list');
  list.replaceChildren();
  const signs = { good: '\u2713', fair: '!', bad: '\u2715', off: '\u2013', wait: '\u2026' };
  for (const x of checking.rows) {
    const row = document.createElement('div');
    row.className = 'check-row';
    row.dataset.id = x.id;
    row.dataset.mood = x.mood;
    const sign = document.createElement('i');
    sign.textContent = signs[x.mood];
    sign.setAttribute('aria-hidden', 'true');
    row.append(sign, textBox(x.title, x.text));
    list.appendChild(row);
  }
  $('check-advice').hidden = !checking.advice;
  $('check-advice').textContent = checking.advice;
  $('btn-check-again').disabled = $('btn-check-copy').disabled = !checking.done;
}

// For asking someone for help. Names of people stay out of it.
function copyCheck() {
  const lines = checking.rows.map((x, i) => `${x.id.startsWith('p') ? `Person ${i - 2}` : x.title}: ${x.text}`);
  copyText([`DropNet ${VERSION}, ${platformInfo().label}, ${openedIn()}`, ...lines, checking.advice].join('\n'), t('Result copied'));
}
