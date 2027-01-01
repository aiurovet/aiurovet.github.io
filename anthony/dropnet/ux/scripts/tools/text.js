/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Files made of words: code, notes and subtitles. See ux/scripts/tools.js

'use strict';

// A step of undo for every pause in typing, not for every letter
function typingSteps(history) {
  let last = 0;
  return { type() { const now = Date.now(); if (now - last > 900) history.push(); last = now; }, stop() { last = 0; } };
}

const textFile = (words, lines, ending, type = 'text/plain') => new File([words.replace(/\n/g, lines)], 'file' + ending, { type, lastModified: Date.now() });

/* THE BOX TO WRITE IN, for code, text and notes. Three layers lie on top of each other: what was found, the words
   in color, and a text field with see-through letters. A file without colors shows the letters of the field itself. */

const wordBox = (() => {
  const MARKED_MAX = 3000;
  let words = '';
  let own = {};                             // { id, plain, wrapped, numbers, colored, enter, changed }
  let find = '';
  let into = '';
  let found = [];                           // where the matches start
  let now = -1;                             // the one that is picked
  let frame = 0;
  const field = () => $('tl-text');

  const history = new ToolHistory(
    () => ({ words, at: field() ? [field().selectionStart, field().selectionEnd] : [0, 0] }),
    (x) => { set(x.words, ...x.at); if (document.activeElement === field()) follow(); },
  );
  const typing = typingSteps(history);

  /* Showing */

  function paint() {
    cancelAnimationFrame(frame);
    if (!field()) return;
    const many = words.split('\n').length;
    if (!own.plain) $('tl-colored').innerHTML = own.colored(words) + '\n';
    else if ($('tl-colored').textContent !== words + '\n') $('tl-colored').textContent = words + '\n';
    if ($('tl-numbers').childElementCount !== many) $('tl-numbers').innerHTML = Array.from({ length: many }, (_, i) => `<i>${i + 1}</i>`).join('');
    paintFound();
    if (own.changed) own.changed();
  }

  const later = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(paint); };

  function set(text, from = 0, to = from) {
    words = text;
    if (!field()) return;
    if (field().value !== text) field().value = text;
    field().setSelectionRange(from, to);
    look();
    paint();
  }

  // A change that was not typed. It can be undone in one step.
  function change(text, from, to) {
    typing.stop();
    history.push();
    set(text, from, to);
  }

  // Where a letter is on the screen
  function rectAt(at) {
    const walk = document.createTreeWalker($('tl-colored'), NodeFilter.SHOW_TEXT);
    let left = at;
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      if (left < node.length) {
        const range = document.createRange();
        range.setStart(node, left);
        range.setEnd(node, left + 1);
        const all = range.getClientRects();
        return all[all.length - 1] || range.getBoundingClientRect();
      }
      left -= node.length;
    }
    return null;
  }

  function showAt(at) {
    const r = rectAt(at);
    const box = $('tl-code');
    if (!r || !box) return;
    const b = box.getBoundingClientRect();
    const room = Math.min(48, b.height / 4);
    if (r.bottom > b.bottom - room) box.scrollTop += r.bottom - b.bottom + room;
    else if (r.top < b.top + 14) box.scrollTop -= b.top + 14 - r.top;
    const side = $('tl-numbers').offsetWidth + 14;
    if (r.right > b.right - 24) box.scrollLeft += r.right - b.right + 60;
    else if (r.left < b.left + side) box.scrollLeft -= b.left + side - r.left + 20;
  }

  function follow() {
    if (!field() || document.activeElement !== field()) return;
    if (frame) paint();
    showAt(field().selectionEnd);
  }

  /* Search */

  const search = () => new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), toolSetting(own.id, 'exact') ? 'g' : 'gi');

  function look() {
    found = finding() && find ? [...words.matchAll(search())].map((m) => m.index) : [];
    now = Math.min(now, found.length - 1);
  }

  const finding = () => !!$('tl-finder') && !$('tl-finder').hidden;

  function paintFound() {
    let html = '';
    let at = 0;
    found.slice(0, MARKED_MAX).forEach((from, i) => {
      html += `${escapeHtml(words.slice(at, from))}<mark${i === now ? ' class="is-now"' : ''}>${escapeHtml(words.slice(from, from + find.length))}</mark>`;
      at = from + find.length;
    });
    $('tl-marks').innerHTML = html ? html + escapeHtml(words.slice(at)) + '\n' : '';
    $('tl-found').textContent = !find ? '' : found.length ? `${now + 1} / ${found.length}` : t('Not found');
    for (const x of $('tl-finder').querySelectorAll('[data-act="up"], [data-act="next"], [data-act="change"], [data-act="swap"]')) x.disabled = !found.length;
  }

  function goTo(i) {
    now = found.length ? (i + found.length) % found.length : -1;
    paintFound();
    if (now >= 0) showAt(found[now]);
  }

  // From where the cursor is, or the first one after it
  function lookAgain() {
    look();
    const from = field().selectionStart;
    const i = found.findIndex((x) => x >= from);
    goTo(i < 0 ? 0 : i);
  }

  function openFinder() {
    const el = field();
    const picked = words.slice(el.selectionStart, el.selectionEnd);
    $('tl-finder').hidden = false;
    if (picked && !picked.includes('\n')) { find = picked; $('tl-find').value = find; }
    $('tl-find').focus({ preventScroll: true });
    $('tl-find').select();
    lookAgain();
  }

  function closeFinder() {
    if (!finding()) return false;
    const at = now >= 0 ? found[now] : field().selectionStart;
    $('tl-finder').hidden = true;
    look();
    paintFound();
    field().setSelectionRange(at, at);
    return true;
  }

  function changeFound(all) {
    if (!found.length) return;
    if (all) {
      let many = 0;
      // "milk" to "oat milk": one that is oat milk already stays as it is.
      const inside = into.length > find.length ? [...into.matchAll(search())].map((m) => m.index) : [];
      const done = words.replace(search(), (x, at) => {
        if (inside.some((k) => at >= k && words.substr(at - k, into.length) === into)) return x;
        many++;
        return into;
      });
      if (many) change(done, field().selectionStart);
      now = found.length ? 0 : -1;
      paintFound();
      toast(`${t('Changed')}: ${many}`);
      return;
    }
    const at = found[now];
    change(words.slice(0, at) + into + words.slice(at + find.length), at + into.length);
    lookAgain();
  }

  /* Typing */

  function typed(e) {
    const el = field();
    typing.type();
    words = el.value;
    const at = el.selectionStart;
    const enter = /^insert(LineBreak|Paragraph)$/.test(e.inputType) || (/^insert/.test(e.inputType || '') && e.data === '\n');
    if (enter && own.enter && at === el.selectionEnd && words[at - 1] === '\n') {
      const from = words.lastIndexOf('\n', at - 2) + 1;
      const start = own.enter(words.slice(from, at - 1));
      if (start === null) el.setRangeText('', from, at, 'end'); // an empty item ends the list
      else if (start) el.setRangeText(start, at, at, 'end');
      words = el.value;
    }
    if (finding()) look();
    later();
    requestAnimationFrame(follow);
  }

  // From the row of keys. A pair goes around what is selected.
  function put(text) {
    const el = field();
    const [from, to] = [el.selectionStart, el.selectionEnd];
    typing.type();
    if (text.length === 2 && text.trim().length === 2) {
      el.setRangeText(text[0] + words.slice(from, to) + text[1], from, to, 'end');
      el.setSelectionRange(from + 1, to + 1);
    } else el.setRangeText(text, from, to, 'end');
    words = el.value;
    paint();
    follow();
  }

  function step(by) {
    const el = field();
    const to = Math.min(words.length, Math.max(0, (by < 0 ? el.selectionStart : el.selectionEnd) + by));
    el.setSelectionRange(to, to);
    typing.stop();
    follow();
  }

  return {
    history,
    get words() { return words; },
    field,
    open(text, options) {
      words = text;
      own = options;
      find = into = '';
      found = [];
      now = -1;
      history.clear();
      typing.stop();
    },
    finder: () => `<div class="tl-finder" id="tl-finder" role="search" hidden>
      <div><input type="text" id="tl-find" placeholder="${escapeHtml(t('Search'))}" aria-label="${escapeHtml(t('Search'))}" enterkeyhint="search" autocapitalize="off" autocomplete="off" spellcheck="false"><span id="tl-found" dir="auto" role="status"></span>${tlBtn('up', 'Previous match')}${tlBtn('next', 'Next match')}${tlBtn('unfind', 'Close search', 'close')}</div>
      <div><input type="text" id="tl-into" placeholder="${escapeHtml(t('Change to'))}" aria-label="${escapeHtml(t('Change to'))}" enterkeyhint="done" autocapitalize="off" autocomplete="off" spellcheck="false"><button type="button" data-act="change">${escapeHtml(t('Change'))}</button><button type="button" data-act="swap">${escapeHtml(t('Change all'))}</button></div></div>`,
    html: (name) => `<div id="tl-code" class="tl-code" dir="${own.prose ? '' : 'ltr'}"><pre id="tl-numbers" aria-hidden="true"></pre><div class="tl-stack"><pre id="tl-marks" aria-hidden="true" ${own.prose ? 'dir="auto"' : ''}></pre><pre id="tl-colored" aria-hidden="true" ${own.prose ? 'dir="auto"' : ''}></pre><textarea id="tl-text" ${own.prose ? 'dir="auto" autocapitalize="sentences" spellcheck="true"' : 'spellcheck="false" autocapitalize="off" autocorrect="off"'} autocomplete="off" aria-label="${escapeHtml(name)}"></textarea></div></div>`,
    mount() {
      const el = field();
      el.value = words;
      el.setSelectionRange(0, 0);
      this.style();
      el.addEventListener('input', typed);
      for (const x of ['keyup', 'pointerup', 'select']) el.addEventListener(x, () => { if (x === 'pointerup') typing.stop(); syncTool(); });
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab' || own.prose || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        put('  ');
        syncTool();
      });
      $('tl-find').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); goTo(now + (e.shiftKey ? -1 : 1)); } });
      $('tl-into').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); changeFound(false); syncTool(); } });
      paint();
    },
    // After opening, and when a setting was changed
    style() {
      const box = $('tl-code');
      const wrap = own.wrapped();
      box.classList.toggle('is-wrapped', wrap);
      box.classList.toggle('is-plain', own.plain);
      box.classList.toggle('is-prose', !!own.prose);
      box.dataset.size = toolSetting(own.id, 'size');
      field().wrap = wrap ? 'soft' : 'off';
      $('tl-numbers').hidden = wrap || !own.numbers || !own.numbers();
      if (finding()) lookAgain();
    },
    input(el) {
      if (el.id === 'tl-find') { find = el.value; lookAgain(); }
      if (el.id === 'tl-into') into = el.value;
    },
    // True: the button was one of this box.
    click(act, btn) {
      if (btn.dataset.key) put(btn.dataset.key);
      else if (act === 'find') { if (!closeFinder()) openFinder(); } else if (act === 'unfind') closeFinder();
      else if (act === 'next') goTo(now + 1);
      else if (act === 'up') goTo(now - 1);
      else if (act === 'change') changeFound(false);
      else if (act === 'swap') changeFound(true);
      else if (act === 'back-one') step(-1);
      else if (act === 'on-one') step(1);
      else return false;
      return true;
    },
    change,
    undo() { typing.stop(); history.undo(); },
    finding,
    closeFinder,
    follow,
    leave() { cancelAnimationFrame(frame); words = ''; found = []; own = {}; history.clear(); },
    state: () => ({ words, find, found: found.length, now }),
  };
})();

const FIND_SETTING = { key: 'exact', name: 'Match capitals when searching', was: false };

/* CODE and plain text */

fileTools.code = (() => {
  const COLORED_MAX = 60000;                // longer files stay one color, or typing gets slow
  const WORDS = 'abstract as async await break case catch class const continue def default delete do elif else enum export extends False final finally fn for from func function if implements import in instanceof int interface let match mut new nil None not null of or and pass private public pub raise return self static struct super switch this throw True true false try type typeof use val var void while with yield'.split(' ').join('|');
  const KEYS = ['{}', '()', '[]', '""', "''", ';', ':', '=', '<', '>', '/', '.', ',', '+', '-', '*', '!', '&', '|', '_', '$', '#', '``'];
  let name = '';
  let lines = '\n';
  const isText = () => /\.(txt|log)$/i.test(name);

  function colored(text) {
    const marks = /\.(html?|xml)$/i.test(name)
      ? /(<!--[\s\S]*?-->)|("[^"\n]*"|'[^'\n]*')|(<\/?[\w:-]+|\/?>)|(\b[\w-]+(?==))|(\d+)/g
      : new RegExp(`(\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/${/\.(py|sh|ya?ml|rb|toml|ini|conf|env|ps1)$/i.test(name) ? '|#[^\\n]*' : ''}${/\.(sql|lua)$/i.test(name) ? '|--[^\\n]*' : ''})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|\\b(${WORDS})\\b|([A-Za-z_$][\\w$]*)(?=\\s*\\()|(\\b\\d[\\d.]*\\b)`, 'g');
    let html = '';
    let at = 0;
    for (const x of text.matchAll(marks)) {
      html += `${escapeHtml(text.slice(at, x.index))}<i class="k${x.slice(1).findIndex(Boolean) + 1}">${escapeHtml(x[0])}</i>`;
      at = x.index + x[0].length;
    }
    return html + escapeHtml(text.slice(at));
  }

  return {
    history: wordBox.history,
    settings: [TEXT_SIZES, { key: 'wrap', name: 'Wrap long lines', was: false }, { key: 'numbers', name: 'Line numbers', was: true }, FIND_SETTING],
    tour: [
      ['#tl-code', 'Tap the words and type.'],
      ['.tl-bar [data-act="find"]', 'Find words here, and change one or all of them.'],
    ],
    colors: () => playerColors({ h: 270, c: 0.14, h2: 55 }, 'dark'),
    async open(blob, fileName) {
      const file = await readWords(blob);
      name = fileName;
      ({ lines } = file);
      wordBox.open(file.words, {
        id: 'code',
        plain: isText() || /\.(csv|tsv)$/i.test(name) || file.words.length > COLORED_MAX,
        prose: isText(),
        wrapped: () => isText() || toolSetting('code', 'wrap'),
        numbers: () => toolSetting('code', 'numbers'),
        colored,
        // The next line starts where this one did, and further in after a bracket.
        enter: (line) => (isText() ? '' : /^\s*/.exec(line)[0] + (/[{([:]\s*$/.test(line) ? '  ' : '')),
        changed: () => { $('tl-lines').textContent = `${t('Lines')}: ${wordBox.words.split('\n').length}`; },
      });
    },
    html: () => `<div class="tl-view is-words">${wordBox.finder()}${wordBox.html(name)}</div>
      <div class="tl-side">${isText() ? '' : `<div class="tl-keys" dir="ltr"><button type="button" data-key="  ">Tab</button>${tlBtn('back-one', 'Left', 'left')}${tlBtn('on-one', 'Right', 'right')}${KEYS.map((x) => `<button type="button" data-key="${escapeHtml(x)}">${escapeHtml(x)}</button>`).join('')}</div>`}
      <div class="tl-counts"><span id="tl-lines"></span></div>
      ${tlWords([['find', 'Search'], ...(isText() ? [] : [['wrap', 'Wrap long lines']]), ...(/\.json$/i.test(name) ? [['tidy', 'Tidy up']] : [])])}${tlFoot()}</div>`,
    mount: () => wordBox.mount(),
    changed: () => wordBox.style(),
    input: (el) => wordBox.input(el),
    isOn: (act) => ({ find: wordBox.finding(), wrap: toolSetting('code', 'wrap') }[act]),
    click(act, btn) {
      if (wordBox.click(act, btn)) return;
      if (act === 'wrap') changeToolSetting('wrap', !toolSetting('code', 'wrap'));
      if (act === 'tidy') { try { wordBox.change(JSON.stringify(JSON.parse(wordBox.words), null, 2) + '\n', 0); } catch (err) { toast(t('There is a mistake in this file, so it cannot be tidied up'), true); } }
    },
    escape: () => wordBox.closeFinder(),
    follow: () => wordBox.follow(),
    save: async () => textFile(wordBox.words, lines, endingOf(name), typeOf({ type: '' }, name) || 'text/plain'),
    ownUndo: true,
    undo: () => wordBox.undo(),
    leave: () => wordBox.leave(),
    state: () => wordBox.state(),
  };
})();

/* NOTES (Markdown) */

fileTools.notes = (() => {
  const TODO = /^(\s*[-*+]\s+\[)([ xX])(\]\s+)(.*)/;
  const STYLES = [['bold', 'Bold'], ['head', 'Heading'], ['list', 'List'], ['count', 'Number list'], ['todo', 'To-do'], ['strike', 'Crossed out']];
  let name = '';
  let lines = '\n';
  let mode = 'read';

  const inline = (s) => escapeHtml(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/~~([^~]+)~~/g, '<s>$1</s>')
    .replace(/!?\[([^\]]+)\]\((https?:\/\/[^\s)&]+(?:&amp;[^\s)&]+)*)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');

  function render(text) {
    const html = [];
    let list = '';
    let code = null;
    const end = () => { if (list) html.push(`</${list}>`); list = ''; };
    const item = (tag, x) => { if (list !== tag) { end(); html.push(`<${tag}>`); list = tag; } html.push(x); };
    text.split('\n').forEach((line, i) => {
      if (/^\s*```/.test(line)) {
        if (code) { html.push(`<pre>${escapeHtml(code.join('\n'))}</pre>`); code = null; } else { end(); code = []; }
        return;
      }
      if (code) { code.push(line); return; }
      let m = /^(#{1,6})\s+(.*)/.exec(line);
      if (m) { end(); const n = Math.min(3, m[1].length) + 1; html.push(`<h${n} data-line="${i}">${inline(m[2])}</h${n}>`); return; }
      m = TODO.exec(line);
      if (m) { item('ul', `<li class="is-todo"><button type="button" data-todo="${i}" role="checkbox" aria-checked="${m[2] !== ' '}" aria-label="${escapeHtml(m[4])}">${tlIcon('todo', m[2] !== ' ')}</button><span data-line="${i}">${inline(m[4])}</span></li>`); return; }
      m = /^\s*[-*+]\s+(.*)/.exec(line);
      if (m && !/^(\s*[-*]){3,}\s*$/.test(line)) { item('ul', `<li data-line="${i}">${inline(m[1])}</li>`); return; }
      m = /^\s*\d+[.)]\s+(.*)/.exec(line);
      if (m) { item('ol', `<li data-line="${i}">${inline(m[1])}</li>`); return; }
      end();
      m = /^>\s?(.*)/.exec(line);
      if (m) html.push(`<blockquote data-line="${i}">${inline(m[1])}</blockquote>`);
      else if (/^\s*([-*_]\s*){3,}$/.test(line)) html.push('<hr>');
      else if (line.trim()) html.push(`<p data-line="${i}">${inline(line)}</p>`);
    });
    end();
    if (code) html.push(`<pre>${escapeHtml(code.join('\n'))}</pre>`);
    return html.join('');
  }

  const show = () => { $('tl-notes').innerHTML = render(wordBox.words) || `<p class="is-empty">${escapeHtml(t('Tap here to write'))}</p>`; };

  // Where the line with the cursor starts and ends
  function row() {
    const { words } = wordBox;
    const at = wordBox.field().selectionStart;
    const end = words.indexOf('\n', at);
    return [words.lastIndexOf('\n', at - 1) + 1, end < 0 ? words.length : end];
  }
  const rowText = () => wordBox.words.slice(...row());

  const MARKS = { bold: ['**', /\*\*([^*]+)\*\*/g], strike: ['~~', /~~([^~]+)~~/g] };
  function markHere(act) {
    const at = wordBox.field().selectionStart - row()[0];
    return [...rowText().matchAll(MARKS[act][1])].find((m) => at >= m.index && at <= m.index + m[0].length);
  }

  function put(text, from, to = from) {
    wordBox.change(text, from, to);
    wordBox.field().focus({ preventScroll: true });
    wordBox.follow();
  }

  function mark(act) {
    const [sign] = MARKS[act];
    const { words } = wordBox;
    const el = wordBox.field();
    const [from, end] = row();
    const m = markHere(act);
    if (m) { const a = from + m.index; put(words.slice(0, a) + m[1] + words.slice(a + m[0].length), a, a + m[1].length); return; }
    let [a, b] = [el.selectionStart, el.selectionEnd];
    if (a === b) { while (a > from && /\S/.test(words[a - 1])) a--; while (b < end && /\S/.test(words[b])) b++; }
    const word = words.slice(a, b) || t(act === 'bold' ? 'bold' : 'Words');
    put(`${words.slice(0, a)}${sign}${word}${sign}${words.slice(b)}`, a + 2, a + 2 + word.length);
  }

  const kinds = { head: /^#{1,6}\s/, todo: TODO, list: /^\s*[-*+]\s+(?!\[[ xX]\]\s)/, count: /^\s*\d+[.)]\s/ };

  // The next item of a list. null: this one was empty, so the list is over.
  function nextItem(line) {
    if (!toolSetting('notes', 'lists')) return '';
    const m = /^(\s*)([-*+]\s+(?:\[[ xX]\]\s+)?|(\d+)([.)])\s+|>\s?)(.*)$/.exec(line);
    if (!m) return '';
    if (!m[5].trim()) return null;
    return m[1] + (m[3] ? `${Number(m[3]) + 1}${m[4]} ` : m[2].replace(/\[[xX]\]/, '[ ]'));
  }

  function write(line) {
    mode = 'write';
    $('tl-both').dataset.mode = mode;
    const at = line === undefined ? wordBox.words.length : wordBox.words.split('\n').slice(0, line + 1).join('\n').length;
    wordBox.field().focus({ preventScroll: true });
    wordBox.field().setSelectionRange(at, at);
    wordBox.follow();
  }

  return {
    history: wordBox.history,
    settings: [TEXT_SIZES, { key: 'write', name: 'Open ready to write', was: false }, { key: 'lists', name: 'Continue lists on a new line', was: true }, FIND_SETTING],
    tour: [
      ['.tl-paper', 'Tap any words to change them. Tap a box to tick it off.', () => { mode = 'read'; }],
      ['.tl-modes', 'See the finished note, or write in it.'],
      ['.tl-styles', 'Make words bold, or start a heading, a list or a to-do.', () => { mode = 'write'; }],
    ],
    colors: () => playerColors({ h: 350, c: 0.15, h2: 150 }, 'light'),
    async open(blob, fileName) {
      const file = await readWords(blob);
      name = fileName;
      ({ lines } = file);
      wordBox.open(file.words, { id: 'notes', plain: true, prose: true, wrapped: () => true, enter: nextItem, changed: show });
      mode = toolSetting('notes', 'write') ? 'write' : 'read';
    },
    html: () => `<div class="tl-view is-words is-notes" id="tl-both"><div class="tl-modes">${tlWords([['read', 'Read'], ['write', 'Write'], ['find', 'Search']])}</div>${wordBox.finder()}
      ${wordBox.html(name)}<div class="tl-paper"><div id="tl-notes" class="tl-notes" dir="auto"></div></div></div>
      <div class="tl-side"><div class="tl-keys">${STYLES.map((x) => tlBtn(...x)).join('')}${tlBtn('back-one', 'Left', 'left')}${tlBtn('on-one', 'Right', 'right')}</div><div class="tl-styles">${tlWords(STYLES.slice(0, 3))}<div class="sd-gap"></div>${tlWords(STYLES.slice(3))}</div>${tlFoot()}</div>`,
    mount() {
      $('tl-both').dataset.mode = mode;
      wordBox.mount();
      this.changed();
      // A tap on the finished note: write there.
      $('tl-notes').addEventListener('click', (e) => {
        if (e.target.closest('a, button') || String(getSelection()) || $('tl-guide')) return;
        const line = e.target.closest('[data-line]');
        write(line ? Number(line.dataset.line) : undefined);
        syncTool();
      });
    },
    changed() { wordBox.style(); $('tl-notes').dataset.size = toolSetting('notes', 'size'); },
    input: (el) => wordBox.input(el),
    sync() { $('tl-both').dataset.mode = mode; $('tool').querySelector('.tl-styles').hidden = mode === 'read'; },
    isOn: (act) => (act === 'read' || act === 'write' ? mode === act : act === 'find' ? wordBox.finding() : MARKS[act] ? !!markHere(act) : kinds[act] ? kinds[act].test(rowText()) : undefined),
    click(act, btn) {
      if (btn.dataset.todo) {
        const all = wordBox.words.split('\n');
        const i = Number(btn.dataset.todo);
        all[i] = all[i].replace(TODO, (_, a, on, b, x) => a + (on === ' ' ? 'x' : ' ') + b + x);
        wordBox.change(all.join('\n'), 0);
        $('tl-notes').querySelector(`[data-todo="${i}"]`).focus({ preventScroll: true });
        return;
      }
      if (act === 'read') { mode = act; wordBox.closeFinder(); document.activeElement.blur(); return; }
      if (act === 'write') { write(); return; }
      if (act === 'find') { mode = 'write'; this.sync(); }
      if (wordBox.click(act, btn)) return;
      if (MARKS[act]) { mark(act); return; }
      const before = /^\s*(\d+)[.)]\s/.exec(wordBox.words.slice(0, Math.max(0, row()[0] - 1)).split('\n').pop());
      const start = { head: '## ', list: '- ', count: `${before ? Number(before[1]) + 1 : 1}. `, todo: '- [ ] ' }[act];
      if (!start) return;
      const [from, end] = row();
      const text = rowText();
      const line = (kinds[act].test(text) ? '' : start) + text.replace(/^\s*(#{1,6}\s+|\d+[.)]\s+|[-*+]\s+(\[[ xX]\]\s+)?)/, '');
      put(wordBox.words.slice(0, from) + line + wordBox.words.slice(end), from + line.length);
    },
    escape: () => wordBox.closeFinder(),
    follow: () => wordBox.follow(),
    save: async () => textFile(wordBox.words, lines, endingOf(name), 'text/markdown'),
    ownUndo: true,
    undo: () => wordBox.undo(),
    leave: () => wordBox.leave(),
    state: () => ({ ...wordBox.state(), mode }),
  };
})();

/* SUBTITLES and lyrics */

fileTools.subtitles = (() => {
  let name = '';
  let lines = '\n';
  let web = false;                          // .vtt
  let st = { list: [], shift: 0 };          // { from, to, text, more } in seconds; more is where it stands (.vtt)
  let at = 0;
  let picked = 0;
  let plays = false;
  let shown = -2;
  let last = 0;
  let frame = 0;
  const history = new ToolHistory(() => st, (x) => { st = x; picked = Math.min(picked, st.list.length - 1); fillList(); });
  const typing = typingSteps(history);

  const end = () => Math.max(1, ...st.list.map((x) => x.to + st.shift)) + 0.5;
  const short = (s) => `${Math.floor(Math.max(0, s) / 60)}:${(Math.floor(Math.max(0, s) * 10 % 600) / 10).toFixed(1).padStart(4, '0')}`;

  function long(s) {
    const ms = Math.max(0, Math.round(s * 1000));
    const two = (n) => String(Math.floor(n)).padStart(2, '0');
    return `${two(ms / 36e5)}:${two(ms / 6e4 % 60)}:${two(ms / 1000 % 60)}${web ? '.' : ','}${String(ms % 1000).padStart(3, '0')}`;
  }

  function parse(text) {
    const seconds = (x) => x.replace(',', '.').split(':').reduce((sum, n) => sum * 60 + Number(n), 0);
    const list = [];
    for (const part of text.replace(/^\uFEFF/, '').split(/\n[ \t]*\n/)) {
      const m = /((?:\d+:)?\d+:\d+[.,]\d+)[ \t]*-->[ \t]*((?:\d+:)?\d+:\d+[.,]\d+)([^\n]*)\n?([\s\S]*)/.exec(part);
      if (m) list.push({ from: seconds(m[1]), to: seconds(m[2]), more: m[3].trim(), text: m[4].trim() });
    }
    if (!list.length) throw new Error('no subtitles');
    return list;
  }

  const written = () => (web ? 'WEBVTT\n\n' : '') + st.list.filter((x) => x.to + st.shift > 0)
    .map((x, i) => `${web ? '' : i + 1 + '\n'}${long(x.from + st.shift)} --> ${long(x.to + st.shift)}${x.more ? ' ' + x.more : ''}\n${x.text.replace(/\n\s*\n/g, '\n')}\n`).join('\n');


  /* Nobody has to see the codes in a line, like <i> or {\an8}. They come back when it is written. */
  const START = /^(\{\\[^}]*\})+/;
  const bare = (text) => text.replace(START, '').replace(/<\/?[a-z][^>]*>/gi, '');
  function dressed(text, was) {
    const start = (START.exec(was) || [''])[0];
    const all = /^<([a-z]+)[^>]*>([\s\S]*)<\/\1>$/i.exec(was.slice(start.length));
    if (all && !all[2].includes('<')) return text ? start + was.slice(start.length).replace(all[2], () => text) : start;
    let to = text;
    for (const m of was.matchAll(/<([a-z]+)[^>]*>([^<]+)<\/\1>/gi)) to = to.replace(m[2], () => m[0]);
    return start + to;
  }

  const styled = (text) => escapeHtml(text.replace(START, '')).replace(/&lt;(\/?)(i|b|u)&gt;/gi, '<$1$2>').replace(/&lt;.*?&gt;/g, '').replace(/\n/g, '<br>');
  const grow = (el) => { el.style.height = '0'; el.style.height = el.scrollHeight + 'px'; };

  function fillList() {
    $('tl-subs').innerHTML = st.list.map((x, i) => `<div class="tl-sub" data-row="${i}"><button type="button" data-act="at"></button><textarea rows="1" dir="auto" autocapitalize="sentences" aria-label="${escapeHtml(t('Subtitle'))} ${i + 1}">${escapeHtml(bare(x.text))}</textarea></div>`).join('');
    $('tl-subs').querySelectorAll('textarea').forEach(grow);
    shown = -2;
  }

  function showNow() {
    const i = st.list.findIndex((x) => at >= x.from + st.shift && at < x.to + st.shift);
    if (i !== shown) {
      shown = i;
      $('tl-screen').innerHTML = i < 0 ? '' : `<span dir="auto">${styled(st.list[i].text)}</span>`;
      $('tl-subs').querySelectorAll('.tl-sub').forEach((el, k) => el.classList.toggle('is-now', plays && k === i));
      if (plays && i >= 0) $('tl-subs').children[i].scrollIntoView({ block: 'nearest' });
    }
    $('tl-now').textContent = short(at);
    $('tl-line').style.width = Math.min(100, at / end() * 100) + '%';
  }

  function play(now) {
    if (!plays || !$('tl-now')) return;
    at += Math.min(0.25, (now - last) / 1000);
    last = now;
    if (at >= end()) { plays = false; syncTool(); return; }
    showNow();
    frame = requestAnimationFrame(play);
  }

  function remake() { typing.stop(); history.push(); }

  return {
    history,
    settings: [TEXT_SIZES, { key: 'step', name: 'Earlier and later move by', was: '0.5', list: [['0.1', '0.1 s'], ['0.5', '0.5 s'], ['1', '1 s']] }, { key: 'screen', name: 'Show the player', was: true }],
    tour: [
      ['.tl-sub', 'Tap a line to change its words.'],
      ['.tl-film', 'Press play to see the lines come by.'],
      ['.tl-shift', 'Too early or too late? Move all the lines at once.'],
    ],
    colors: () => playerColors({ h: 88, c: 0.15, h2: 245 }, 'dark'),
    async open(blob, fileName) {
      const file = await readWords(blob);
      st = { list: parse(file.words), shift: 0 };
      lines = file.lines;
      name = fileName;
      web = /\.vtt$/i.test(name);
      at = Math.max(0, st.list[0].from);
      picked = 0;
      plays = false;
      history.clear();
      typing.stop();
    },
    html: () => `<div class="tl-view is-subs"><div class="tl-film">${tlBtn('play', 'Play')}<div id="tl-screen"></div><span id="tl-now" dir="ltr"></span><i id="tl-line"></i></div><div id="tl-subs" class="tl-subs"></div></div>
      <div class="tl-side"><div class="tl-row-tools">${tlWords([['add', 'Add a line'], ['del', 'Delete this line']])}</div>
      <div class="tl-shift"><button type="button" data-act="sooner">${tlIcon('minus')}<span>${escapeHtml(t('Earlier'))}</span></button><b><small>${escapeHtml(t('All lines'))}</small><span id="tl-shift-text" dir="ltr"></span></b><button type="button" data-act="later">${tlIcon('add')}<span>${escapeHtml(t('Later'))}</span></button></div>${tlFoot()}</div>`,
    mount() {
      this.changed();
      $('tl-subs').addEventListener('focusin', (e) => { const i = Number(e.target.closest('.tl-sub').dataset.row); if (i !== picked) { picked = i; typing.stop(); syncTool(); } });
    },
    changed() {
      $('tl-subs').dataset.size = toolSetting('subtitles', 'size');
      $('tool').querySelector('.tl-film').hidden = !toolSetting('subtitles', 'screen');
      if ($('tool').querySelector('.tl-film').hidden) plays = false;
      fillList();
    },
    resize: () => $('tl-subs').querySelectorAll('textarea').forEach(grow),
    follow() { const el = document.activeElement; if (el && el.closest('.tl-sub')) el.closest('.tl-sub').scrollIntoView({ block: 'nearest' }); },
    input(el) {
      const row = el.closest('.tl-sub');
      if (!row) return;
      typing.type();
      const one = st.list[Number(row.dataset.row)];
      one.text = dressed(el.value, one.text);
      grow(el);
      shown = -2;
    },
    sync() {
      const s = st.shift;
      $('tl-shift-text').textContent = s ? `${s > 0 ? '+' : '\u2212'}${Math.abs(s).toFixed(1)} s` : '0 s';
      $('tl-subs').querySelectorAll('.tl-sub').forEach((el, i) => { el.classList.toggle('is-on', i === picked); el.firstChild.textContent = short(st.list[i].from + s); });
      const btn = $('tool').querySelector('[data-act="play"]');
      btn.querySelector('path').setAttribute('d', TOOL_ICONS[plays ? 'pause' : 'play'][1] || TOOL_ICONS[plays ? 'pause' : 'play'][0]);
      btn.setAttribute('aria-label', t(plays ? 'Pause' : 'Play'));
      $('tool').querySelector('[data-act="del"]').disabled = st.list.length < 2;
      shown = -2;
      showNow();
    },
    click(act, btn) {
      const one = st.list[picked];
      if (act === 'play') {
        plays = !plays;
        if (plays && at >= end() - 0.1) at = 0;
        last = performance.now();
        cancelAnimationFrame(frame);
        if (plays) frame = requestAnimationFrame(play);
      }
      if (act === 'at') { picked = Number(btn.parentElement.dataset.row); at = Math.max(0, st.list[picked].from + st.shift); }
      if (act === 'sooner' || act === 'later') { remake(); st.shift = Math.round((st.shift + (act === 'later' ? 1 : -1) * Number(toolSetting('subtitles', 'step'))) * 10) / 10; }
      if (act === 'add') {
        remake();
        const after = st.list[picked + 1];
        const from = one.to + 0.1;
        st.list.splice(++picked, 0, { from, to: after ? Math.max(from + 0.4, Math.min(from + 2, after.from - 0.1)) : from + 2, more: '', text: '' });
        at = from + st.shift;
        fillList();
        const box = $('tl-subs').children[picked].querySelector('textarea');
        box.focus();
        box.scrollIntoView({ block: 'nearest' });
      }
      if (act === 'del' && st.list.length > 1) {
        remake();
        st.list.splice(picked, 1);
        picked = Math.min(picked, st.list.length - 1);
        fillList();
      }
    },
    save: async () => textFile(written(), lines, web ? '.vtt' : '.srt', web ? 'text/vtt' : 'application/x-subrip'),
    ownUndo: true,
    undo() { typing.stop(); history.undo(); },
    leave() { plays = false; cancelAnimationFrame(frame); st = { list: [], shift: 0 }; history.clear(); },
    state: () => ({ ...st, picked, at, written }),
  };
})();
