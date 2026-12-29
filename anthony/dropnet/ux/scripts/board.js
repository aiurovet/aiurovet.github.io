/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// The drawing board of a room: everyone draws on the same sheet at the same time.

'use strict';

/* DRAWING BOARD */

const BOARD_SIDE = 1200;                    // the sheet is a square with these units on every screen
const BOARD_COLORS = [['#1b1b1b', 'Black'], ['#d62828', 'Red'], ['#f08c00', 'Orange'], ['#2f9e44', 'Green'], ['#1c6dd0', 'Blue'], ['#9c36b5', 'Violet']];
const BOARD_SIZES = [[6, 'Thin'], [16, 'Medium'], [40, 'Thick']];
const RUBBER = -1;
const STROKES_MAX = 4000;
const POINTS_MAX = 500000;                  // numbers in all lines together
const LINE_MAX = 6000;                      // numbers in one line; a longer one goes on as the next
const DRAW_EVERY_MS = 50;

// Lines are { id, by, mine, c, w, p: [x, y, x, y, ...] } in the order in which they were begun.
const board = { lines: new Map(), points: 0, color: 0, size: 1, rubber: false, line: null, unsent: [], timer: null, news: false };

function boardOnline() {
  return state.live || !!(state.rx.hostHasExtras && state.rx.token && state.rx.conn && state.rx.conn.open && !state.rx.reconnecting && !state.rx.asking);
}

function openBoard() {
  if (!sessionScreen()) return;
  board.news = false;
  showScreen('board');
  buildBoardTools();
  paintBoard();
  refreshBoard();
}

function refreshBoard() {
  for (const id of ['btn-board-host', 'btn-board-rx']) {
    $(id).textContent = t('Drawing board') + (board.news ? ' \u2022' : '');
    $(id).classList.toggle('filled', board.news);
    $(id).classList.toggle('tonal', !board.news);
  }
  $('btn-board-rx').hidden = !(state.rx.token && state.rx.hostHasExtras);
  const online = boardOnline();
  $('board-status').hidden = online;
  $('board-status').textContent = online ? '' : t(state.rx.reconnecting ? 'Connection lost - reconnecting\u2026' : 'Not connected');
  $('btn-board-undo').disabled = !online || ![...board.lines.values()].some((x) => x.mine);
  $('btn-board-clear').disabled = !online || !board.lines.size;
  $('btn-board-save').disabled = $('btn-board-chat').disabled = !board.lines.size;
  $('board').classList.toggle('is-off', !online);
}

function buildBoardTools() {
  const colors = $('board-colors');
  colors.replaceChildren();
  BOARD_COLORS.forEach(([value, name], i) => {
    const btn = smallButton('board-color', t(name), '', () => { board.color = i; board.rubber = false; buildBoardTools(); });
    btn.style.background = value;
    btn.setAttribute('aria-pressed', String(!board.rubber && board.color === i));
    btn.dataset.part = 'color' + i;
    colors.appendChild(btn);
  });
  const sizes = $('board-sizes');
  sizes.replaceChildren();
  BOARD_SIZES.forEach(([width, name], i) => {
    const btn = smallButton('board-size', t(name), '', () => { board.size = i; buildBoardTools(); });
    const dot = document.createElement('i');
    dot.style.width = dot.style.height = `${[0.35, 0.65, 1.05][i]}em`;
    btn.appendChild(dot);
    btn.setAttribute('aria-pressed', String(board.size === i));
    sizes.appendChild(btn);
  });
  const rubber = smallButton('btn small ' + (board.rubber ? 'filled' : 'tonal'), t('Eraser'), t('Eraser'), () => { board.rubber = !board.rubber; buildBoardTools(); });
  rubber.id = 'btn-board-rubber';
  rubber.setAttribute('aria-pressed', String(board.rubber));
  sizes.appendChild(rubber);
}

/* Painting */

function lineStyle(ctx, line, k) {
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.lineWidth = line.w * k;
  ctx.globalCompositeOperation = line.c === RUBBER ? 'destination-out' : 'source-over';
  ctx.strokeStyle = line.c === RUBBER ? '#000' : (BOARD_COLORS[line.c] || BOARD_COLORS[0])[0];
}

// From one point on, so that a growing line is not painted again as a whole.
function strokeLine(ctx, line, k, from = 0) {
  const { p } = line;
  lineStyle(ctx, line, k);
  ctx.beginPath();
  const start = Math.max(0, from - 2);
  ctx.moveTo(p[start] * k, p[start + 1] * k);
  if (p.length - start <= 2) ctx.lineTo(p[start] * k + 0.01, p[start + 1] * k);
  for (let i = start + 2; i < p.length; i += 2) ctx.lineTo(p[i] * k, p[i + 1] * k);
  ctx.stroke();
}

function paintBoard() {
  const canvas = $('board');
  const side = Math.round(canvas.clientWidth * Math.min(3, window.devicePixelRatio || 1));
  if (!side) return;
  if (canvas.width !== side) canvas.width = canvas.height = side;
  const ctx = canvas.getContext('2d');
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, side, side);
  for (const line of board.lines.values()) strokeLine(ctx, line, side / BOARD_SIDE);
}

function paintNew(line, from) {
  const canvas = $('board');
  if (currentScreen() === 'board' && canvas.width) strokeLine(canvas.getContext('2d'), line, canvas.width / BOARD_SIDE, from);
}

/* Lines. What comes from outside is checked by takeLine. */

function addToLine({ id, c, w, p }, by, mine) {
  let line = board.lines.get(id);
  if (line && line.by !== by) return null;
  if (board.points + p.length > POINTS_MAX || (!line && board.lines.size >= STROKES_MAX)) return null;
  if (!line) {
    line = { id, by, mine, c, w, p: [] };
    board.lines.set(id, line);
  }
  if (line.p.length + p.length > LINE_MAX * 2) return null;
  const from = line.p.length;
  line.p.push(...p);
  board.points += p.length;
  paintNew(line, from);
  return line;
}

function removeLine(id) {
  const line = board.lines.get(id);
  if (!line) return;
  board.points -= line.p.length;
  board.lines.delete(id);
}

function takeLine(x) {
  if (!x || typeof x.id !== 'string' || !/^[0-9a-f]{8,48}$/.test(x.id)) return null;
  if (!Number.isInteger(x.c) || x.c < RUBBER || x.c >= BOARD_COLORS.length) return null;
  if (!Number.isFinite(x.w) || x.w < 1 || x.w > 200) return null;
  if (!Array.isArray(x.p) || !x.p.length || x.p.length % 2 || x.p.length > LINE_MAX * 2) return null;
  if (!x.p.every((n) => Number.isInteger(n) && n >= -200 && n <= BOARD_SIDE + 200)) return null;
  return { id: x.id, c: x.c, w: x.w, p: x.p };
}

function tellBoard(msg, except) {
  if (!state.live) { if (boardOnline()) state.rx.conn.send(msg); return; }
  for (const conn of state.conns.values()) if (conn !== except && conn.open && memberOf(conn) && supports(conn, EXTRAS_SINCE)) conn.send(msg);
}

function noteBoard() {
  if (currentScreen() !== 'board' && !board.news) { board.news = true; toast(t('Someone is drawing on the board')); }
  refreshBoard();
}

// Room: a drawing from a guest. Each may take back only their own lines.
function hostDraw(conn, msg) {
  const by = idOf(conn);
  if (!by) return;
  if (msg.op === 'add') {
    const line = takeLine(msg.line);
    if (!line || !addToLine(line, by, false)) return;
    tellBoard({ t: 'draw', op: 'add', line }, conn);
    noteBoard();
  }
  if (msg.op === 'undo') {
    const line = board.lines.get(msg.id);
    if (!line || line.by !== by) return;
    removeLine(msg.id);
    tellBoard({ t: 'draw', op: 'undo', id: msg.id }, conn);
    paintBoard();
    refreshBoard();
  }
  if (msg.op === 'clear') { wipeBoard(); tellBoard({ t: 'draw', op: 'clear' }, conn); }
}

function takeDraw(msg) {
  if (msg.op === 'add') {
    const line = takeLine(msg.line);
    if (line && addToLine(line, 'room', false)) noteBoard();
  }
  if (msg.op === 'undo') { removeLine(msg.id); paintBoard(); refreshBoard(); }
  if (msg.op === 'clear') wipeBoard();
}

// Someone who comes in, or comes back, gets the sheet as it is.
function sendBoard(conn) {
  if (!supports(conn, EXTRAS_SINCE)) return;
  const self = idOf(conn);
  conn.send({ t: 'board', list: [...board.lines.values()].map((x) => ({ id: x.id, c: x.c, w: x.w, p: x.p, mine: x.by === self })) });
}

function takeBoard(msg) {
  board.lines.clear();
  board.points = 0;
  board.line = null;
  board.unsent = [];
  for (const x of Array.isArray(msg.list) ? msg.list.slice(0, STROKES_MAX) : []) {
    const line = takeLine(x);
    if (line) addToLine(line, x.mine === true ? 'me' : 'room', x.mine === true);
  }
  paintBoard();
  refreshBoard();
}

function wipeBoard() {
  board.lines.clear();
  board.points = 0;
  board.line = null;
  board.unsent = [];
  paintBoard();
  refreshBoard();
}

// The room was left or closed.
function clearBoard() {
  wipeBoard();
  board.news = false;
  refreshBoard();
}

/* Drawing with a finger, pen or mouse */

function boardPoint(e) {
  const box = $('board').getBoundingClientRect();
  const at = (v, from, size) => Math.max(-200, Math.min(BOARD_SIDE + 200, Math.round((v - from) / size * BOARD_SIDE)));
  return [at(e.clientX, box.left, box.width), at(e.clientY, box.top, box.height)];
}

function beginLine(p) {
  const width = BOARD_SIZES[board.size][0];
  const line = addToLine({ id: secureToken(), c: board.rubber ? RUBBER : board.color, w: board.rubber ? width * 2.5 : width, p }, state.live ? HOST_ID : 'me', true);
  if (!line) toast(t('The board is full. Clear it to go on'), true);
  board.line = line;
  board.unsent = line ? [...p] : [];
}

function sendLine() {
  const { line, unsent } = board;
  if (!line || !unsent.length) return;
  board.unsent = [];
  tellBoard({ t: 'draw', op: 'add', line: { id: line.id, c: line.c, w: line.w, p: unsent } });
}

function endLine() {
  if (!board.line) return;
  sendLine();
  clearInterval(board.timer);
  board.line = null;
  refreshBoard();
}

function installBoard() {
  const canvas = $('board');
  let pointer = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (pointer !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!boardOnline()) { toast(t('Not connected')); return; }
    e.preventDefault();
    pointer = e.pointerId;
    try { canvas.setPointerCapture(pointer); } catch (err) { /* already up again */ }
    beginLine(boardPoint(e));
    clearInterval(board.timer);
    board.timer = setInterval(sendLine, DRAW_EVERY_MS);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointer || !board.line) return;
    const steps = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    for (const step of steps.length ? steps : [e]) {
      const [x, y] = boardPoint(step);
      const { p } = board.line;
      if (Math.abs(p[p.length - 2] - x) + Math.abs(p[p.length - 1] - y) < 3) continue;
      if (p.length + 2 > LINE_MAX) { // goes on as a new line, from the same place
        const last = p.slice(-2);
        sendLine();
        beginLine(last);
        if (!board.line) return;
      }
      if (!addToLine({ id: board.line.id, p: [x, y] }, board.line.by, true)) return;
      board.unsent.push(x, y);
    }
  });
  const up = (e) => { if (e.pointerId === pointer) { pointer = null; endLine(); } };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  window.addEventListener('resize', () => { if (currentScreen() === 'board') paintBoard(); });
}

/* Buttons */

function undoLine() {
  const mine = [...board.lines.values()].filter((x) => x.mine).pop();
  if (!mine || !boardOnline()) return;
  removeLine(mine.id);
  tellBoard({ t: 'draw', op: 'undo', id: mine.id });
  paintBoard();
  refreshBoard();
}

async function askClearBoard() {
  const answer = await askCard({ title: t('Clear the board?'), text: t('It is cleared for everyone in the room.'), yes: t('Clear'), no: t('Cancel'), danger: true });
  if (answer !== 'yes' || !boardOnline()) return;
  wipeBoard();
  tellBoard({ t: 'draw', op: 'clear' });
}

function boardPicture() {
  const lines = document.createElement('canvas');
  lines.width = lines.height = BOARD_SIDE;
  const ctx = lines.getContext('2d');
  for (const line of board.lines.values()) strokeLine(ctx, line, 1);
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = BOARD_SIDE;
  const paper = sheet.getContext('2d');
  paper.fillStyle = '#fff';
  paper.fillRect(0, 0, BOARD_SIDE, BOARD_SIDE);
  paper.drawImage(lines, 0, 0);
  return sheet;
}

function saveBoard() {
  boardPicture().toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    triggerDownload(url, 'DropNet drawing.png');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }, 'image/png');
}

async function boardToChat() {
  const photo = await chatPhotoOf(boardPicture());
  if (!photo || !boardOnline()) { toast(t('Not connected')); return; }
  Main.onClickChat();
  postChat('Photo', { photo });
}
