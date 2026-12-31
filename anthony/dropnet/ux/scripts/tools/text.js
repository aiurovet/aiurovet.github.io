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

/* CODE and plain text */

fileTools.code = (() => {
  const COLORED_MAX = 150000;               // longer files stay one color, or typing gets slow
  const WORDS = 'abstract as async await break case catch class const continue def default delete do elif else enum export extends False final finally fn for from func function if implements import in instanceof int interface let match mut new nil None not null of or and pass private public pub raise return self static struct super switch this throw True true false try type typeof use val var void while with yield'.split(' ').join('|');
  let name = '';
  let lines = '\n';
  let words = '';
  let find = '';
  let into = '';
  let exact = false;
  let wrap = false;
  const history = new ToolHistory(() => words, (x) => { words = x; $('tl-text').value = x; show(); });
  const typing = typingSteps(history);

  function colored(text) {
    if (text.length > COLORED_MAX || /\.(txt|log|csv|tsv)$/i.test(name)) return escapeHtml(text);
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

  const search = () => new RegExp(find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), exact ? 'g' : 'gi');
  const hits = () => (find ? (words.match(search()) || []).length : 0);

  function show() {
    $('tl-colored').innerHTML = colored(words) + '\n';
    $('tl-numbers').textContent = Array.from({ length: words.split('\n').length }, (_, i) => i + 1).join('\n');
  }

  function change(text) {
    if (text === words) return;
    typing.stop();
    history.push();
    words = text;
    $('tl-text').value = text;
    show();
  }

  function next() {
    if (!hits()) { toast(t(find ? 'Not found' : 'Type what to look for')); return; }
    const el = $('tl-text');
    const mark = search();
    mark.lastIndex = el.selectionEnd;
    let found = mark.exec(words);
    if (!found) { mark.lastIndex = 0; found = mark.exec(words); }
    el.focus({ preventScroll: true });
    el.setSelectionRange(found.index, found.index + found[0].length);
    const row = words.slice(0, found.index).split('\n').length;
    const box = $('tl-code');
    box.scrollTop = Math.max(0, row * 21 - box.clientHeight / 2);
    if (!wrap) box.scrollLeft = Math.max(0, (found.index - words.lastIndexOf('\n', found.index - 1)) * 8 - box.clientWidth / 2);
  }

  return {
    history,
    colors: () => playerColors({ h: 270, c: 0.14, h2: 55 }, 'dark'),
    async open(blob, fileName) {
      ({ words, lines } = await readWords(blob));
      name = fileName;
      find = into = '';
      wrap = /\.(txt|log)$/i.test(name);
      history.clear();
      typing.stop();
    },
    html: () => `<div class="tl-view is-code"><div class="tl-find"><input type="search" id="tl-find" placeholder="${escapeHtml(t('Search'))}" aria-label="${escapeHtml(t('Search'))}" enterkeyhint="search" autocapitalize="off"><input type="text" id="tl-into" placeholder="${escapeHtml(t('Change to'))}" aria-label="${escapeHtml(t('Change to'))}" autocapitalize="off"></div>
      <div class="tl-counts"><span id="tl-found" role="status"></span><span id="tl-lines"></span></div>
      <div id="tl-code" class="tl-code${wrap ? ' is-wrapped' : ''}" dir="ltr"><pre id="tl-numbers" aria-hidden="true"></pre><div><pre id="tl-colored" aria-hidden="true"></pre><textarea id="tl-text" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="${wrap ? 'soft' : 'off'}" aria-label="${escapeHtml(name)}"></textarea></div></div></div>
      <div class="tl-side">${tlBar([['next', 'Next match'], ['swap', 'Change all'], ['case', 'Match capitals'], ['wrap', 'Wrap long lines'], ...(/\.json$/i.test(name) ? [['tidy', 'Tidy up']] : [])])}${tlFoot()}</div>`,
    mount() {
      const el = $('tl-text');
      el.value = words;
      show();
      el.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        typing.type();
        el.setRangeText('  ', el.selectionStart, el.selectionEnd, 'end');
        words = el.value;
        show();
        syncTool();
      });
      $('tl-find').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } });
    },
    input(el) {
      if (el.id === 'tl-find') find = el.value;
      if (el.id === 'tl-into') into = el.value;
      if (el.id === 'tl-text') { typing.type(); words = el.value; show(); }
    },
    sync() {
      $('tl-found').textContent = find ? `${t('Found')}: ${hits()}` : '';
      $('tl-lines').textContent = `${t('Lines')}: ${words.split('\n').length}`;
    },
    isOn: (act) => ({ case: exact, wrap }[act]),
    click(act) {
      if (act === 'case') exact = !exact;
      if (act === 'wrap') { wrap = !wrap; $('tl-code').classList.toggle('is-wrapped', wrap); $('tl-text').wrap = wrap ? 'soft' : 'off'; }
      if (act === 'next') next();
      if (act === 'swap') {
        const many = hits();
        if (!many) { toast(t(find ? 'Not found' : 'Type what to look for')); return; }
        change(words.replace(search(), () => into));
        toast(`${t('Changed')}: ${many}`);
      }
      if (act === 'tidy') { try { change(JSON.stringify(JSON.parse(words), null, 2) + '\n'); } catch (err) { toast(t('There is a mistake in this file, so it cannot be tidied up'), true); } }
    },
    save: async () => textFile(words, lines, endingOf(name), typeOf({ type: '' }, name) || 'text/plain'),
    ownUndo: true,
    undo() { typing.stop(); history.undo(); },
    leave() { words = ''; history.clear(); },
    state: () => ({ words, find, wrap }),
  };
})();

/* NOTES (Markdown) */

fileTools.notes = (() => {
  let name = '';
  let lines = '\n';
  let words = '';
  let mode = 'read';
  const history = new ToolHistory(() => words, (x) => { words = x; $('tl-text').value = x; show(); });
  const typing = typingSteps(history);
  const TODO = /^(\s*[-*+]\s+\[)([ xX])(\]\s+)(.*)/;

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
      if (m) { end(); const n = Math.min(3, m[1].length) + 1; html.push(`<h${n}>${inline(m[2])}</h${n}>`); return; }
      m = TODO.exec(line);
      if (m) { item('ul', `<li class="is-todo"><button type="button" data-todo="${i}" role="checkbox" aria-checked="${m[2] !== ' '}" aria-label="${escapeHtml(m[4])}">${tlIcon('todo', m[2] !== ' ')}</button><span>${inline(m[4])}</span></li>`); return; }
      m = /^\s*[-*+]\s+(.*)/.exec(line);
      if (m && !/^(\s*[-*]){3,}\s*$/.test(line)) { item('ul', `<li>${inline(m[1])}</li>`); return; }
      m = /^\s*\d+[.)]\s+(.*)/.exec(line);
      if (m) { item('ol', `<li>${inline(m[1])}</li>`); return; }
      end();
      m = /^>\s?(.*)/.exec(line);
      if (m) html.push(`<blockquote>${inline(m[1])}</blockquote>`);
      else if (/^\s*([-*_]\s*){3,}$/.test(line)) html.push('<hr>');
      else if (line.trim()) html.push(`<p>${inline(line)}</p>`);
    });
    end();
    if (code) html.push(`<pre>${escapeHtml(code.join('\n'))}</pre>`);
    return html.join('');
  }

  const show = () => { $('tl-notes').innerHTML = render(words); };

  // Where the line with the cursor starts and ends
  function row() {
    const at = $('tl-text').selectionStart;
    const end = words.indexOf('\n', at);
    return [words.lastIndexOf('\n', at - 1) + 1, end < 0 ? words.length : end];
  }
  const rowText = () => words.slice(...row());

  function boldHere() {
    const [from] = row();
    const at = $('tl-text').selectionStart - from;
    return [...rowText().matchAll(/\*\*([^*]+)\*\*/g)].find((m) => at >= m.index && at <= m.index + m[0].length);
  }

  function put(text, from, to = from) {
    typing.stop();
    history.push();
    words = text;
    const el = $('tl-text');
    el.value = text;
    el.focus({ preventScroll: true });
    el.setSelectionRange(from, to);
    show();
  }

  function bold() {
    const el = $('tl-text');
    const [from, end] = row();
    const m = boldHere();
    if (m) { const a = from + m.index; put(words.slice(0, a) + m[1] + words.slice(a + m[0].length), a, a + m[1].length); return; }
    let [a, b] = [el.selectionStart, el.selectionEnd];
    if (a === b) { while (a > from && /\S/.test(words[a - 1])) a--; while (b < end && /\S/.test(words[b])) b++; }
    const word = words.slice(a, b) || t('bold');
    put(`${words.slice(0, a)}**${word}**${words.slice(b)}`, a + 2, a + 2 + word.length);
  }

  const kinds = { head: /^#{1,6}\s/, todo: TODO, list: /^\s*[-*+]\s+(?!\[[ xX]\]\s)/ };

  return {
    history,
    colors: () => playerColors({ h: 350, c: 0.15, h2: 150 }, 'light'),
    async open(blob, fileName) {
      ({ words, lines } = await readWords(blob));
      name = fileName;
      mode = 'read';
      history.clear();
      typing.stop();
    },
    html: () => `<div class="tl-view is-notes" id="tl-both">${tlBar([['read', 'Read'], ['both', 'Both'], ['write', 'Write']])}
      <textarea id="tl-text" dir="auto" aria-label="${escapeHtml(name)}"></textarea><div class="tl-paper"><div id="tl-notes" class="tl-notes" dir="auto"></div></div></div>
      <div class="tl-side">${tlBar([['bold', 'Bold'], ['head', 'Heading'], ['list', 'List'], ['todo', 'To-do']])}${tlFoot()}</div>`,
    mount() {
      $('tl-text').value = words;
      show();
      for (const x of ['keyup', 'pointerup', 'select']) $('tl-text').addEventListener(x, syncTool);
    },
    input(el) { if (el.id === 'tl-text') { typing.type(); words = el.value; show(); } },
    sync() { $('tl-both').dataset.mode = mode; },
    isOn: (act) => (['read', 'both', 'write'].includes(act) ? mode === act : mode === 'read' ? (act in kinds || act === 'bold' ? false : undefined) : act === 'bold' ? !!boldHere() : kinds[act] ? kinds[act].test(rowText()) : undefined),
    click(act, btn) {
      if (btn.dataset.todo) {
        const all = words.split('\n');
        const i = Number(btn.dataset.todo);
        typing.stop();
        history.push();
        all[i] = all[i].replace(TODO, (_, a, on, b, x) => a + (on === ' ' ? 'x' : ' ') + b + x);
        words = all.join('\n');
        $('tl-text').value = words;
        show();
        $('tl-notes').querySelector(`[data-todo="${i}"]`).focus({ preventScroll: true });
        return;
      }
      if (['read', 'both', 'write'].includes(act)) { mode = act; return; }
      if (mode === 'read') { mode = 'both'; this.sync(); }
      if (act === 'bold') { bold(); return; }
      const start = { head: '## ', list: '- ', todo: '- [ ] ' }[act];
      if (!start) return;
      const [from, end] = row();
      const text = rowText();
      const line = (kinds[act].test(text) ? '' : start) + text.replace(/^\s*(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?)/, '');
      put(words.slice(0, from) + line + words.slice(end), from + line.length);
    },
    save: async () => textFile(words, lines, endingOf(name), 'text/markdown'),
    ownUndo: true,
    undo() { typing.stop(); history.undo(); },
    leave() { words = ''; history.clear(); },
    state: () => ({ words, mode }),
  };
})();

/* SUBTITLES */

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
  let sliding = false;
  const history = new ToolHistory(() => st, (x) => { st = x; picked = Math.min(picked, st.list.length - 1); fillList(); });
  const typing = typingSteps(history);
  const SLOPED = /^<i>[\s\S]*<\/i>$/;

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

  const styled = (text) => escapeHtml(text).replace(/&lt;(\/?)(i|b|u)&gt;/gi, '<$1$2>').replace(/&lt;.*?&gt;/g, '').replace(/\n/g, '<br>');
  const grow = (el) => { el.style.height = '0'; el.style.height = Math.max(46, el.scrollHeight) + 'px'; };

  function fillList() {
    $('tl-subs').innerHTML = st.list.map((x, i) => `<div class="tl-sub" data-row="${i}"><button type="button" data-act="at"></button><textarea rows="1" dir="auto" aria-label="${escapeHtml(t('Subtitle'))} ${i + 1}">${escapeHtml(x.text)}</textarea></div>`).join('');
    $('tl-subs').querySelectorAll('textarea').forEach(grow);
    shown = -2;
  }

  function showNow() {
    const i = st.list.findIndex((x) => at >= x.from + st.shift && at < x.to + st.shift);
    if (i !== shown) { shown = i; $('tl-screen').innerHTML = i < 0 ? '' : `<span dir="auto">${styled(st.list[i].text)}</span>`; }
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

  return {
    history,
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
    html: () => `<div class="tl-view is-subs"><div class="tl-film"><span id="tl-now"></span><div id="tl-screen"></div><i id="tl-line"></i></div><div id="tl-subs" class="tl-subs"></div></div>
      <div class="tl-side"><div class="tl-counts"><b>${escapeHtml(t('Move them all'))}</b><b id="tl-shift-text" dir="ltr"></b></div>${tlRange('tl-shift', st.shift * 10, 'Move them all', -100, 100)}
      ${tlWords([['play', 'Play'], ['ital', 'Italic'], ['add', 'Add'], ['del', 'Delete']])}${tlFoot()}</div>`,
    mount() {
      fillList();
      $('tl-subs').addEventListener('focusin', (e) => { const i = Number(e.target.closest('.tl-sub').dataset.row); if (i !== picked) { picked = i; typing.stop(); syncTool(); } });
    },
    input(el) {
      if (el.id === 'tl-shift') { if (!sliding) { history.push(); sliding = true; } st.shift = Number(el.value) / 10; return; }
      const row = el.closest('.tl-sub');
      if (!row) return;
      typing.type();
      st.list[Number(row.dataset.row)].text = el.value;
      grow(el);
      shown = -2;
    },
    change() { sliding = false; },
    sync() {
      const s = st.shift;
      $('tl-shift-text').textContent = s ? `${s > 0 ? '+' : '\u2212'}${Math.abs(s).toFixed(1)} s` : '0 s';
      if (!sliding) setRange($('tl-shift'), Math.round(s * 10));
      $('tl-subs').querySelectorAll('.tl-sub').forEach((el, i) => { el.classList.toggle('is-on', i === picked); el.firstChild.textContent = short(st.list[i].from + s); });
      const btn = $('tool').querySelector('[data-act="play"]');
      btn.querySelector('path').setAttribute('d', TOOL_ICONS[plays ? 'pause' : 'play'][0]);
      btn.querySelector('span').textContent = t(plays ? 'Pause' : 'Play');
      shown = -2;
      showNow();
    },
    isOn: (act) => (act === 'ital' ? SLOPED.test(st.list[picked].text) : undefined),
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
      if (act === 'ital') { typing.stop(); history.push(); one.text = SLOPED.test(one.text) ? one.text.slice(3, -4) : `<i>${one.text.replace(/<\/?i>/gi, '')}</i>`; fillList(); }
      if (act === 'add') {
        typing.stop();
        history.push();
        const after = st.list[picked + 1];
        const from = one.to + 0.1;
        st.list.splice(++picked, 0, { from, to: after ? Math.max(from + 0.4, Math.min(from + 2, after.from - 0.1)) : from + 2, more: '', text: '' });
        at = from + st.shift;
        fillList();
        const box = $('tl-subs').children[picked].querySelector('textarea');
        box.focus();
        box.scrollIntoView({ block: 'nearest' });
      }
      if (act === 'del') {
        if (st.list.length < 2) { toast(t('Keep at least one')); return; }
        typing.stop();
        history.push();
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
