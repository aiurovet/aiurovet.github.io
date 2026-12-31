/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Receiver: the queue and the list of files and texts.

'use strict';

function setBrowseStatus(text, isError) {
  const el = $('browse-status');
  el.hidden = !text;
  el.textContent = text || '';
  el.classList.toggle('error', !!isError);
  const waits = !!text && (state.rx.reconnecting || state.rx.asking);
  if (waits === $('browse-blob').hidden) showBlob('browse-blob', waits);
}

function pumpQueue() {
  const rx = state.rx;
  saveRoom();
  if (rx.active || rx.waiting !== null || rx.queue.length === 0) return;
  if (rx.reconnecting || rx.asking || (rx.token && !rx.conn)) return; // resumes after reconnecting
  orderQueue();
  if (!rx.queue[0].cleared) { clearNext(); return; }
  const item = rx.queue.shift();
  const uid = item && item.uid ? item.uid : item;
  const manual = !!(item && item.manual);
  if (!rx.conn || !rx.conn.open) {
    toast(t('Not connected'));
    return;
  }
  const file = rx.files.find((f) => f.uid === uid);
  if (!file) { pumpQueue(); return; }
  const part = partialOf(uid);
  if (!part && file.size >= MEMORY_WARN_SIZE && !canStream() && !window.confirm(
    t('{name} is {size}. This browser has to hold the whole file in memory, so it may fail. Continue?', { name: file.name, size: formatSize(file.size) }))) {
    renderRxList();
    pumpQueue();
    return;
  }
  rx.waiting = uid;
  rx.pendingManual = rx.pendingManual || new Set();
  if (manual) rx.pendingManual.add(uid);
  rx.conn.send({ t: 'get', uid, offset: part ? part.received : 0 });
  renderRxList();
}

function escapeHtml(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function formatEta(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '';
  const s = Math.max(1, Math.round(seconds));
  if (s < 60) return t('{s}s left', { s });
  const m = Math.floor(s / 60);
  const rs = s % 60;
  if (m < 60) return t('{m}m {rs}s left', { m, rs });
  const h = Math.floor(m / 60);
  return t('{h}h {m}m left', { h, m: m % 60 });
}

function formatSpeed(speed) {
  return speed > 0 ? `${formatSize(Math.round(speed))}/s` : '';
}

function transferStats(act) {
  const total = act.size || 0;
  const received = act.received || 0;
  const pct = total > 0 ? Math.min(100, (received / total) * 100) : 0;
  const elapsed = Math.max(0.001, (Date.now() - (act.startedAt || Date.now())) / 1000);
  const speed = Math.max(0, received - (act.base || 0)) / elapsed; // only what came since the last resume
  const eta = speed > 0 && total > received ? (total - received) / speed : 0;
  return { pct, speed, eta, received, total };
}

// The room shows files from guests on its own Drop files screen.
function rxListEl() {
  return $(state.live ? 'guest-file-list' : 'rx-file-list');
}

function paintOfferProgress(uid) {
  const file = state.rx.files.find((f) => f.own && f.ref === uid);
  const sub = file && document.querySelector(`#rx-file-list [data-uid="${file.uid}"] .file-sub`);
  if (sub) sub.textContent = offerStatus(file);
}

function offerStatus(f) {
  const st = state.sendStatus.get(state.rx.conn && state.rx.conn.peer);
  if (st && st.uid === f.ref && !st.done) return `${t('sending\u2026')} ${Math.floor(st.sent / Math.max(1, st.total) * 100)}%`;
  const mine = state.offers.find((x) => x.uid === f.ref);
  return [t('You'), formatSize(f.size), ...(mine ? optionsText(mine) : [])].join(' \u00b7 ');
}

function updateRxProgress(act) {
  const now = performance.now();
  if (now - rxDraw.total > 120) {
    rxDraw.total = now;
    refreshTotal();
  }
  noteRate(transferStats(act).speed, act.received - (act.base || 0), Date.now() - act.startedAt);
  lookForSlow(act);
  renderQueueSheet();
  const row = rxListEl().querySelector(`[data-uid="${act.uid}"]`);
  if (!row || !act) return;
  const fill = row.querySelector('.progress-fill');
  const sub = row.querySelector('.file-sub');
  const { pct, eta, speed, received, total } = transferStats(act);
  if (fill) {
    fill.style.width = (total > 0 ? Math.max(pct, received > 0 ? 2 : 0) : 0) + '%';
  }
  if (sub) {
    const etaText = eta ? ` \u00b7 ${formatSpeed(speed)} \u00b7 ${formatEta(eta)}` : '';
    sub.textContent = `${formatSize(received)} / ${formatSize(total)}${etaText}`;
  }
}

function nameOf(uid) {
  const f = state.rx.files.find((x) => x.uid === uid);
  return f ? f.name : 'file';
}

// Many small files arrive faster than anyone can read: then the list is made anew a few times a second, not for each.
const rxDraw = { at: 0, timer: 0, total: 0 };

function renderRxList() {
  if (rxDraw.timer) return;
  const wait = rushing() ? 300 - (performance.now() - rxDraw.at) : 0;
  if (wait > 0) rxDraw.timer = setTimeout(drawRxList, wait); else drawRxList();
}

function drawRxList() {
  clearTimeout(rxDraw.timer);
  rxDraw.timer = 0;
  keepFocus(rxListEl(), buildRxList);
  rxDraw.at = performance.now();
}

function buildRxList() {
  const rx = state.rx;
  refreshAlbum();
  refreshTotal();
  const list = rxListEl();
  const filter = state.live ? 'all' : rx.filter;
  const visible = sortFiles(rx.files.filter((f) => filter === 'all' || f.category === filter));
  $('guest-files').hidden = !state.live || !rx.files.length;
  renderFailed();
  const rows = [];
  const was = new Map(rxRows);
  rxRows.clear();
  for (const f of visible) {
    const saved = rx.saves.get(f.uid);
    const active = rx.active && rx.active.uid === f.uid ? rx.active : null;
    const queued = rx.queue.some((q) => (q && q.uid ? q.uid : q) === f.uid);
    const held = !queued && rx.waiting !== f.uid && !active ? rx.held.get(f.uid) : null; // paused by someone, not by the connection
    const paused = held || (active ? null : partialOf(f.uid));
    const requested = rx.waiting === f.uid;
    const cancelling = rx.cancelling === f.uid;
    const busy = !!active || queued || requested || !!paused;
    const row = document.createElement('div');
    row.className = 'file-row';
    row.dataset.uid = f.uid;
    const subText = active
      ? `${formatSize(active.received || 0)} / ${formatSize(active.size || f.size)}`
      : paused ? `${t('Paused')} \u00b7 ${formatSize(paused.received)} / ${formatSize(f.size)}`
      : requested ? t('Starting transfer\u2026')
      : f.own ? offerStatus(f)
      : rx.failed.has(f.uid) ? `${t('Did not arrive')} \u00b7 ${formatSize(f.size)}`
      : [formatSize(f.size), saved ? '' : aboutTime(f.size), f.from ? t('from {name}', { name: state.live ? shownName(f.ownerId, f.from) : f.from }) : '', f.some || toList(f).length > 1 ? t('Not for everyone in the room') : f.forYou || (state.live && f.to) ? t('Only for you') : '', lifeText(f)].filter(Boolean).join(' \u00b7 ');
    const isLast = cancelling || (active && active.finishing);
    const look = [subText, !!saved, saved && saved.check, !!held, paused && paused.received, queued, requested, cancelling, rx.selecting, rx.selected.has(f.uid), (thumbOf(f) || '').length, couldStreamFile(f), I18N.current].join('|');
    const old = was.get(f.uid);
    if (old && old.file === f && old.look === look && !active && !f.own) { // nothing changed
      rxRows.set(f.uid, old);
      rows.push(old.row);
      continue;
    }
    rxRows.set(f.uid, { file: f, look, row });
    rows.push(row);
    row.innerHTML = `
      <div class="file-icon">${icon(byCat(f.category).icon)}</div>
      <div class="file-main">
        <div class="file-name"></div>
        <div class="file-sub">${escapeHtml(subText)}</div>
        <div class="progress${requested && !paused ? ' is-indeterminate' : ''}${isSnail(active || paused) ? ' is-snail' : ''}${held ? ' is-napping' : ''}" ${busy ? '' : 'hidden'}><div class="progress-fill" style="width:${active ? '2%' : paused ? Math.round(paused.received / Math.max(1, paused.size) * 100) + '%' : (requested ? '35%' : '0%')}"></div></div>
      </div>
      <button class="file-btn ${saved ? 'saved' : ''}"></button>`;
    row.querySelector('.file-name').textContent = f.name;
    showNote(row, f.note);
    fillIcon(row, f);
    const sent = f.own && state.offers.find((x) => x.uid === f.ref);
    if (sent && sent.goodFor) row.querySelector('.file-sub').after(goodMark([...sent.goodFor].join(', ')));
    if (saved && saved.check === 'good') row.querySelector('.file-sub').after(goodMark());
    if (saved && saved.check === 'busy' && f.size >= DISK_MIN_SIZE) row.querySelector('.file-sub').textContent += ` \u00b7 ${t('Checking…')}`;
    const btn = row.querySelector('.file-btn');
    if (f.own) {
      const mine = state.offers.find((x) => x.uid === f.ref);
      btn.className = 'file-x';
      if (mine) {
        fileOptions(row, mine, () => [['Name', nameBox(mine)], ['Note', noteBox(mine)], ['Edit', editBox(mine)], ['Send to', recipientPicker(mine)], ['How long this file is available', lifePicker(mine)], ['Picked up by', gotBox(mine)]]);
      }
      btn.textContent = '\u2715';
      btn.setAttribute('aria-label', `${t('Remove')}: ${f.name}`);
      btn.dataset.swipe = 'remove';
      btn.onclick = () => Main.onRemoveOffer(f.ref);
    } else if (rx.selecting && !state.live) {
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.className = 'file-check';
      box.checked = rx.selected.has(f.uid);
      box.setAttribute('aria-label', f.name);
      box.onchange = () => { if (box.checked) rx.selected.add(f.uid); else rx.selected.delete(f.uid); refreshSelection(); };
      row.onclick = (e) => { if (e.target !== box) { box.checked = !box.checked; box.onchange(); } };
      btn.replaceWith(box);
    } else if (saved) {
      btn.textContent = t('Save again');
      btn.onclick = () => Main.onSaveFile(f.uid);
    } else if (held || (active && !cancelling && !active.finishing && active.size >= PAUSE_FROM)) {
      btn.textContent = t(held ? 'Resume' : active.held ? 'Paused' : 'Pause');
      btn.disabled = !held && !!active.held;
      btn.dataset.part = 'pause';
      btn.setAttribute('aria-label', `${btn.textContent}: ${f.name}`);
      btn.onclick = () => (held ? resumeRxFile(f.uid) : pauseRxFile(f.uid));
      const x = document.createElement('button');
      x.className = 'file-x';
      x.textContent = '\u2715';
      x.setAttribute('aria-label', `${t('Cancel')}: ${f.name}`);
      x.onclick = () => Main.onCancelFile(f.uid);
      btn.after(x);
    } else if (busy) {
      btn.textContent = t(cancelling ? 'Cancelling…' : 'Cancel');
      btn.disabled = !!isLast;
      btn.onclick = () => Main.onCancelFile(f.uid);
    } else {
      btn.textContent = t('Pick up file');
      btn.setAttribute('aria-label', `${t('Pick up file')}: ${f.name}`);
      btn.dataset.swipe = 'pick';
      btn.onclick = () => Main.onSaveFile(f.uid);
    }
  }
  placeRows(list, rows);
  paintMarks();
  hintSoon();
  renderQueueSheet();
  refreshSheet();
  if (rx.active) updateRxProgress(rx.active);
  if (state.live) return;
  refreshSelection();
  renderRxTexts();
  $('rx-empty').hidden = rx.files.length > 0 || rx.texts.length > 0;
}

function renderRxTexts() {
  const list = $('rx-text-list');
  list.innerHTML = '';
  for (const x of state.rx.texts) {
    const link = linkOf(x.text);
    const row = document.createElement('div');
    row.className = 'file-row text-row';
    row.innerHTML = `
      <div class="file-icon">${icon(link ? 'link' : 'document')}</div>
      <div class="file-main"><div class="text-body"></div></div>
      <div class="text-actions"><button class="file-btn">${t('Copy')}</button></div>`;
    row.querySelector('.text-body').textContent = x.text;
    row.querySelector('.file-btn').onclick = () => copyText(x.text, t('Text copied'));
    if (state.rx.token) {
      const reply = document.createElement('button');
      reply.className = 'file-btn';
      reply.textContent = t('Reply');
      reply.onclick = () => Main.onReplyText(x.text);
      row.querySelector('.text-actions').appendChild(reply);
    }
    if (link) {
      const a = document.createElement('a');
      a.className = 'file-btn';
      a.href = link;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = t('Open link');
      row.querySelector('.text-actions').appendChild(a);
    }
    list.appendChild(row);
  }
}

function resetReceiver() {
  hideJoinWaitOverlay();
  const rx = state.rx;
  for (const s of rx.saves.values()) {
    // A download may still be copying from it, so clear it a little later.
    setTimeout(() => {
      URL.revokeObjectURL(s.url);
      if (s.diskName) removeDiskFile(s.diskName);
    }, 10 * 60 * 1000);
  }
  if (rx.active) discardDiskFile(rx.active);
  dropPartial();
  for (const act of rx.held.values()) discardDiskFile(act);
  rx.held = new Map();
  rx.failed = new Map();
  rx.rate = 0;
  $('slow-tip').hidden = true;
  closeQueueSheet();
  thanks.uids = [];
  renderThanks();
  rxRows.clear();
  document.body.classList.remove('is-rushing');
  stopHeartbeat();
  $('btn-reconnect').hidden = true;
  $('trust-offer').hidden = true;
  rx.pair = null;
  rx.seen = new Set();
  rx.people = [];
  rx.hostCanTake = false;
  rx.hostHasSeveral = false;
  rx.hostHasThanks = false;
  rx.hostHasPreviews = false;
  rx.hostHasVoice = false;
  rx.hostHasExtras = false;
  rx.hostHasSpeed = false;
  rx.hostHasSums = false;
  $('btn-speed-rx').hidden = true;
  closeSpeedTest();
  rx.thumbs = new Map();
  closePreview();
  rx.selecting = false;
  rx.selected = new Set();
  rx.zip = null;
  rx.batch = null;
  rx.checking = null;
  state.offers = [];
  forgetUndo('offers');
  $('rx-add').hidden = true;
  $('net-note').hidden = true;
  rx.token = '';
  rx.texts = [];
  clearChat();
  rx.waiting = null;
  rx.cancelling = null;
  rx.conn = null;
  rx.files = [];
  rx.filter = 'all';
  rx.saves = new Map();
  rx.queue = [];
  rx.active = null;
  rx.deviceCount = 0;
  rx.pendingManual = new Set();
  rx.dropAnimated = false;
}
