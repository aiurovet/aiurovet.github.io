/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Changing Excel files (.xlsx). The opened file stays in memory, and saving only touches the cells that were changed.
// A formula that is not known here keeps what Excel worked out last, and Excel works everything out again when it opens the file.

'use strict';

/* FORMULAS */

class CellError extends Error {}             // #DIV/0! and the like: what a cell shows

const sheetMath = (() => {
  const COLS = 16384;
  const unknown = (what) => Object.assign(new Error(what), { unknown: true });
  const bad = (what) => new CellError(what);

  const colName = (i) => { let s = ''; for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; };
  const colAt = (s) => [...s.toUpperCase()].reduce((n, x) => n * 26 + x.charCodeAt(0) - 64, 0) - 1;
  const keyOf = (r, c) => r * COLS + c;
  const nameOf = (key) => colName(key % COLS) + (Math.floor(key / COLS) + 1);
  const keyAt = (name) => { const m = /^([A-Z]+)(\d+)$/i.exec(name); return m ? keyOf(Number(m[2]) - 1, colAt(m[1])) : -1; };

  const TOKEN = /\s+|"(?:[^"]|"")*"|(?:'(?:[^']|'')+'|[\p{L}_][\p{L}\d_.]*)!|\$?[A-Za-z]{1,3}\$?\d+(?![\p{L}\d_(.])|\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3}(?![\p{L}\d_(])|\d+(?:\.\d*)?(?:[Ee][+-]?\d+)?|\.\d+|[\p{L}_\\][\p{L}\d_.]*|#[A-Z/0!?]+|<>|<=|>=|[-+*/^&=<>%(),;:{}]|./gu;
  const isRef = (x) => /^\$?[A-Za-z]{1,3}\$?\d+$/.test(x);

  // Gives every place in a formula that points at a cell to `change`
  function eachRef(formula, change) {
    let sheet = null;
    return (formula.match(TOKEN) || []).map((x) => {
      if (/!$/.test(x) && x.length > 1 && x[0] !== '#') { sheet = x.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'"); return x; }
      if (isRef(x)) { const m = /^(\$?)([A-Za-z]+)(\$?)(\d+)$/.exec(x); return change(x, { sheet, fixC: !!m[1], c: colAt(m[2]), fixR: !!m[3], r: Number(m[4]) - 1 }); }
      if (x !== ':' && !/^\s/.test(x)) sheet = null;
      return x;
    }).join('');
  }

  const moved = (formula, dr, dc) => eachRef(formula, (x, at) => { const [r, c] = [at.fixR ? at.r : at.r + dr, at.fixC ? at.c : at.c + dc]; return r < 0 || c < 0 ? '#REF!' : `${at.fixC ? '$' : ''}${colName(c)}${at.fixR ? '$' : ''}${r + 1}`; });

  // From a formula to a tree
  function parse(formula) {
    const all = (formula.match(TOKEN) || []).filter((x) => x.trim());
    let i = 0;
    const need = (x) => { if (all[i] !== x) throw unknown('expected ' + x); i++; };
    const at = (x) => { const m = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(x); return [Number(m[2]) - 1, colAt(m[1])]; };
    const level = (next, signs) => () => { let a = next(); while (signs.includes(all[i])) { const how = all[i++]; a = { how, a, b: next() }; } return a; };
    function atom() {
      const x = all[i++];
      if (x === undefined) throw unknown('end');
      if (x === '(') { const a = any(); need(')'); return a; }
      if (x === '-' || x === '+') return { how: 'sign', by: x === '-' ? -1 : 1, a: percent() };
      if (x[0] === '"') return { value: x.slice(1, -1).replace(/""/g, '"') };
      if (x[0] === '#') return { error: x };
      if (/^[\d.]/.test(x)) return { value: Number(x) };
      let sheet = null;
      let ref = x;
      if (/!$/.test(x)) { sheet = x.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'"); ref = all[i++] || ''; }
      if (isRef(ref)) {
        const a = at(ref);
        let b = a;
        if (all[i] === ':' && isRef(all[i + 1] || '')) { b = at(all[i + 1]); i += 2; }
        return { sheet, from: [Math.min(a[0], b[0]), Math.min(a[1], b[1])], to: [Math.max(a[0], b[0]), Math.max(a[1], b[1])], one: b === a };
      }
      const cols = /^\$?([A-Za-z]{1,3}):\$?([A-Za-z]{1,3})$/.exec(ref);
      if (cols) return { sheet, from: [0, colAt(cols[1])], to: [Infinity, colAt(cols[2])] };
      if (sheet !== null) throw unknown(ref);
      if (all[i] === '(') {
        i++;
        const list = [];
        while (all[i] !== ')') {
          if (all[i] === ',' || all[i] === ';') { list.push({ value: null }); i++; continue; }
          list.push(any());
          if (all[i] === ',' || all[i] === ';') { i++; if (all[i] === ')') list.push({ value: null }); } else if (all[i] !== ')') throw unknown('list');
        }
        i++;
        return { call: x.toUpperCase().replace(/^_XLFN\.(_XLWS\.)?/, ''), list };
      }
      if (/^(TRUE|FALSE)$/i.test(x)) return { value: /^TRUE$/i.test(x) };
      throw unknown(x);
    }
    const percent = () => { let a = atom(); while (all[i] === '%') { i++; a = { how: '/', a, b: { value: 100 } }; } return a; };
    const any = level(level(level(level(level(percent, ['^']), ['*', '/']), ['+', '-']), ['&']), ['=', '<>', '<', '>', '<=', '>=']);
    const tree = any();
    if (i < all.length) throw unknown(all[i]);
    return tree;
  }

  const num = (x) => {
    if (typeof x === 'number') return x;
    if (x === null || x === '') return x === null ? 0 : (() => { throw bad('#VALUE!'); })();
    if (typeof x === 'boolean') return x ? 1 : 0;
    const n = Number(x);
    if (!Number.isFinite(n)) throw bad('#VALUE!');
    return n;
  };
  const words = (x) => (x === null ? '' : typeof x === 'boolean' ? String(x).toUpperCase() : typeof x === 'number' ? String(Number(x.toPrecision(15))) : x);
  const yes = (x) => { if (typeof x === 'string') { if (/^true$/i.test(x)) return true; if (/^false$/i.test(x)) return false; throw bad('#VALUE!'); } return !!x; };
  const kind = (x) => (typeof x === 'number' ? 0 : typeof x === 'string' ? 1 : 2);
  function compare(a, b) {
    if (a === null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
    if (b === null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
    if (kind(a) !== kind(b)) return kind(a) - kind(b);
    if (typeof a === 'string') { [a, b] = [a.toLowerCase(), b.toLowerCase()]; return a < b ? -1 : a > b ? 1 : 0; }
    return a - b;
  }
  // ">5", "milk", "mi*"
  function test(rule) {
    if (typeof rule !== 'string') return (x) => x !== null && compare(x, rule) === 0;
    const [, sign, rest] = /^(<>|<=|>=|=|<|>)?(.*)$/s.exec(rule);
    const right = rest !== '' && Number.isFinite(Number(rest)) ? Number(rest) : rest;
    if (typeof right === 'string' && (!sign || sign === '=' || sign === '<>')) {
      const like = new RegExp('^' + right.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/~([*?])/g, '\\$1').replace(/(?<!\\)\*/g, '.*').replace(/(?<!\\)\?/g, '.') + '$', 'is');
      return (x) => like.test(words(x)) !== (sign === '<>');
    }
    return (x) => { if (sign === '<>') return x === null || compare(x, right) !== 0; if (x === null || kind(x) !== kind(right)) return false; const d = compare(x, right); return { '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[sign] ?? d === 0; };
  }
  const round = (x, n, how = Math.round) => { const by = 10 ** Math.trunc(n); const y = Math.abs(x) * by; const near = Math.round(y); return Math.sign(x) * (Math.abs(y - near) < 1e-9 * Math.max(1, y) ? near : how(y)) / by; };
  const DAY = 86400000;
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY + 25569; };
  const dateOf = (n) => new Date(Math.round((num(n) - 25569) * DAY));

  // `book` has cell(sheet, r, c) → value, and last(sheet) → how many rows are in use
  function work(tree, book, here) {
    const range = (x) => {
      const out = [];
      const sheet = x.sheet ?? here;
      const end = Math.min(x.to[0], book.last(sheet) - 1);
      for (let r = x.from[0]; r <= end; r++) for (let c = x.from[1]; c <= x.to[1]; c++) out.push(book.cell(sheet, r, c));
      return out;
    };
    const run = (x) => {
      if (x.error) throw bad(x.error);
      if ('value' in x) return x.value;
      if (x.from) { if (!x.one && (x.from[0] !== x.to[0] || x.from[1] !== x.to[1])) throw unknown('a range'); return book.cell(x.sheet ?? here, ...x.from); }
      if (x.call) { const f = CALLS[x.call]; if (!f) throw unknown(x.call); return f(x.list); }
      if (x.how === 'sign') return x.by * num(run(x.a));
      const [a, b] = [run(x.a), run(x.b)];
      switch (x.how) {
        case '+': return num(a) + num(b);
        case '-': { const d = num(a) - num(b); return Math.abs(d) < 1e-15 * Math.max(Math.abs(a), Math.abs(b)) * 4 ? 0 : d; }
        case '*': return num(a) * num(b);
        case '/': if (num(b) === 0) throw bad('#DIV/0!'); return num(a) / num(b);
        case '^': { const p = num(a) ** num(b); if (!Number.isFinite(p)) throw bad('#NUM!'); return p; }
        case '&': return words(a) + words(b);
        case '=': return compare(a, b) === 0;
        case '<>': return compare(a, b) !== 0;
        case '<': return compare(a, b) < 0;
        case '>': return compare(a, b) > 0;
        case '<=': return compare(a, b) <= 0;
        default: return compare(a, b) >= 0;
      }
    };
    const list = (x) => (x.from ? range(x) : [run(x)]);
    // Words in cells do not count, words in the formula do.
    const nums = (xs) => xs.flatMap((x) => (x.from ? range(x).filter((y) => typeof y === 'number') : [num(run(x))]));
    const n = (x, was) => (x === undefined ? was : num(run(x)));
    const s = (x) => words(run(x));
    const some = (xs) => { if (!xs.length) throw bad('#DIV/0!'); return xs; };
    const sum = (xs) => xs.reduce((a, b) => a + b, 0);
    const table = (x) => { if (!x.from) throw unknown('a table'); const wide = x.to[1] - x.from[1] + 1; const all = range(x); return Array.from({ length: all.length / wide }, (_, i) => all.slice(i * wide, (i + 1) * wide)); };
    const spot = (row, what, how) => {
      if (how === 0) { const is = test(typeof what === 'string' ? '=' + what : what); return row.findIndex(is); }
      let at = -1;
      row.forEach((x, i) => { if (x !== null && kind(x) === kind(what) && (how > 0 ? compare(x, what) <= 0 : compare(x, what) >= 0)) at = i; });
      return at;
    };
    const found = (i) => { if (i < 0) throw bad('#N/A'); return i; };
    const pairs = (xs) => { const tests = []; for (let i = 0; i + 1 < xs.length; i += 2) tests.push([range(xs[i]), test(run(xs[i + 1]))]); return (i) => tests.every(([row, is]) => is(row[i] ?? null)); };
    const same = (list_, what) => { const is = pairs(what); return list_.filter((x, i) => is(i) && typeof x === 'number'); };
    const orElse = (x, more, only) => { try { return run(x); } catch (err) { if (!(err instanceof CellError) || (only && err.message !== only)) throw err; return run(more); } };
    const median = (xs) => { const a = [...some(xs)].sort((x, y) => x - y); const m = a.length >> 1; return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
    const spread = (xs, less) => { if (xs.length <= less) throw bad('#DIV/0!'); const mid = sum(xs) / xs.length; return sum(xs.map((x) => (x - mid) ** 2)) / (xs.length - less); };
    const CALLS = {
      SUM: (xs) => sum(nums(xs)), PRODUCT: (xs) => nums(xs).reduce((a, b) => a * b, 1),
      AVERAGE: (xs) => { const a = some(nums(xs)); return sum(a) / a.length; }, MEDIAN: (xs) => median(nums(xs)),
      MIN: (xs) => { const a = nums(xs); return a.length ? a.reduce((x, y) => Math.min(x, y)) : 0; }, MAX: (xs) => { const a = nums(xs); return a.length ? a.reduce((x, y) => Math.max(x, y)) : 0; },
      COUNT: (xs) => xs.flatMap((x) => (x.from ? range(x) : [run(x)])).filter((x) => typeof x === 'number').length,
      COUNTA: (xs) => xs.flatMap(list).filter((x) => x !== null).length, COUNTBLANK: (xs) => range(xs[0]).filter((x) => x === null || x === '').length,
      COUNTIF: ([a, b]) => range(a).filter(test(run(b))).length, COUNTIFS: (xs) => { const is = pairs(xs); return range(xs[0]).filter((_, i) => is(i)).length; },
      SUMIF: ([a, b, c]) => sum(same(range(c || a), [a, b])), SUMIFS: ([a, ...more]) => sum(same(range(a), more)),
      AVERAGEIF: ([a, b, c]) => { const x = some(same(range(c || a), [a, b])); return sum(x) / x.length; }, AVERAGEIFS: ([a, ...more]) => { const x = some(same(range(a), more)); return sum(x) / x.length; },
      MAXIFS: ([a, ...more]) => { const x = same(range(a), more); return x.length ? x.reduce((p, q) => Math.max(p, q)) : 0; }, MINIFS: ([a, ...more]) => { const x = same(range(a), more); return x.length ? x.reduce((p, q) => Math.min(p, q)) : 0; },
      SUMPRODUCT: (xs) => { const rows = xs.map(range); return sum(rows[0].map((_, i) => rows.reduce((p, row) => p * (typeof row[i] === 'number' ? row[i] : 0), 1))); },
      LARGE: ([a, k]) => { const x = nums([a]).sort((p, q) => q - p)[n(k) - 1]; if (x === undefined) throw bad('#NUM!'); return x; }, SMALL: ([a, k]) => { const x = nums([a]).sort((p, q) => p - q)[n(k) - 1]; if (x === undefined) throw bad('#NUM!'); return x; },
      STDEV: (xs) => Math.sqrt(spread(nums(xs), 1)), 'STDEV.S': (xs) => Math.sqrt(spread(nums(xs), 1)), 'STDEV.P': (xs) => Math.sqrt(spread(nums(xs), 0)), VAR: (xs) => spread(nums(xs), 1),
      RANK: ([a, b, c]) => { const all = nums([b]); const x = n(a); if (!all.includes(x)) throw bad('#N/A'); return 1 + all.filter((y) => (n(c, 0) ? y < x : y > x)).length; },
      ROUND: ([a, b]) => round(n(a), n(b, 0)), ROUNDUP: ([a, b]) => round(n(a), n(b, 0), Math.ceil), ROUNDDOWN: ([a, b]) => round(n(a), n(b, 0), Math.floor), TRUNC: ([a, b]) => round(n(a), n(b, 0), Math.floor),
      INT: ([a]) => Math.floor(n(a)), ABS: ([a]) => Math.abs(n(a)), SIGN: ([a]) => Math.sign(n(a)), PI: () => Math.PI, EXP: ([a]) => Math.exp(n(a)),
      SQRT: ([a]) => { if (n(a) < 0) throw bad('#NUM!'); return Math.sqrt(n(a)); }, POWER: ([a, b]) => run({ how: '^', a, b }),
      MOD: ([a, b]) => { const [x, y] = [n(a), n(b)]; if (!y) throw bad('#DIV/0!'); return x - y * Math.floor(x / y); },
      LN: ([a]) => { if (n(a) <= 0) throw bad('#NUM!'); return Math.log(n(a)); }, LOG10: ([a]) => { if (n(a) <= 0) throw bad('#NUM!'); return Math.log10(n(a)); },
      IF: ([a, b, c]) => (yes(run(a)) ? run(b) ?? 0 : c ? run(c) ?? 0 : false),
      IFS: (xs) => { for (let i = 0; i + 1 < xs.length; i += 2) if (yes(run(xs[i]))) return run(xs[i + 1]); throw bad('#N/A'); },
      SWITCH: ([a, ...xs]) => { const x = run(a); for (let i = 0; i + 1 < xs.length; i += 2) if (compare(x, run(xs[i])) === 0) return run(xs[i + 1]); if (xs.length % 2) return run(xs[xs.length - 1]); throw bad('#N/A'); },
      AND: (xs) => xs.flatMap(list).filter((x) => x !== null && typeof x !== 'string').every(Boolean), OR: (xs) => xs.flatMap(list).filter((x) => x !== null && typeof x !== 'string').some(Boolean), NOT: ([a]) => !yes(run(a)), TRUE: () => true, FALSE: () => false,
      IFERROR: ([a, b]) => orElse(a, b), IFNA: ([a, b]) => orElse(a, b, '#N/A'), ISBLANK: ([a]) => run(a) === null, ISNUMBER: ([a]) => typeof run(a) === 'number', ISTEXT: ([a]) => typeof run(a) === 'string',
      CONCATENATE: (xs) => xs.map(s).join(''), CONCAT: (xs) => xs.flatMap(list).map(words).join(''), TEXTJOIN: ([a, b, ...xs]) => { const all = xs.flatMap(list).map(words); return (yes(run(b)) ? all.filter(Boolean) : all).join(s(a)); },
      LEN: ([a]) => s(a).length, UPPER: ([a]) => s(a).toUpperCase(), LOWER: ([a]) => s(a).toLowerCase(), TRIM: ([a]) => s(a).trim().replace(/ +/g, ' '), PROPER: ([a]) => s(a).toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, p, q) => p + q.toUpperCase()),
      LEFT: ([a, b]) => s(a).slice(0, n(b, 1)), RIGHT: ([a, b]) => { const k = n(b, 1); return k ? s(a).slice(-k) : ''; }, MID: ([a, b, c]) => s(a).substr(n(b) - 1, n(c)), REPT: ([a, b]) => s(a).repeat(Math.max(0, Math.min(1000, n(b)))),
      SUBSTITUTE: ([a, b, c, d]) => { if (d) throw unknown('SUBSTITUTE with a number'); return s(b) ? s(a).split(s(b)).join(s(c)) : s(a); }, VALUE: ([a]) => num(s(a).trim()),
      FIND: ([a, b, c]) => { const i = s(b).indexOf(s(a), n(c, 1) - 1); if (i < 0) throw bad('#VALUE!'); return i + 1; }, SEARCH: ([a, b, c]) => { const i = s(b).toLowerCase().indexOf(s(a).toLowerCase(), n(c, 1) - 1); if (i < 0) throw bad('#VALUE!'); return i + 1; },
      VLOOKUP: ([a, b, c, d]) => { const rows = table(b); const r = rows[found(spot(rows.map((x) => x[0]), run(a), d && !yes(run(d)) ? 0 : 1))]; if (n(c) > r.length) throw bad('#REF!'); return r[n(c) - 1] ?? 0; },
      HLOOKUP: ([a, b, c, d]) => { const rows = table(b); const i = found(spot(rows[0], run(a), d && !yes(run(d)) ? 0 : 1)); if (n(c) > rows.length) throw bad('#REF!'); return rows[n(c) - 1][i] ?? 0; },
      MATCH: ([a, b, c]) => found(spot(range(b), run(a), n(c, 1))) + 1,
      INDEX: ([a, b, c]) => { const rows = table(a); let [r, k] = [n(b), n(c, 1)]; if (!c && rows.length === 1) [r, k] = [1, r]; if (!r || !k) throw unknown('a whole row'); const x = rows[r - 1]; if (!x || k > x.length) throw bad('#REF!'); return x[k - 1] ?? 0; },
      XLOOKUP: ([a, b, c, d, e]) => { if (e && n(e) !== 0) throw unknown('XLOOKUP'); const i = spot(range(b), run(a), 0); if (i < 0) { if (d) return run(d); throw bad('#N/A'); } return range(c)[i] ?? 0; },
      TODAY: today, NOW: () => { const d = new Date(); return today() + (d.getHours() * 60 + d.getMinutes()) / 1440; },
      DATE: ([a, b, c]) => { const y = n(a); return Date.UTC(y < 1900 ? y + 1900 : y, n(b) - 1, n(c)) / DAY + 25569; }, YEAR: ([a]) => dateOf(run(a)).getUTCFullYear(), MONTH: ([a]) => dateOf(run(a)).getUTCMonth() + 1, DAY: ([a]) => dateOf(run(a)).getUTCDate(),
      DAYS: ([a, b]) => n(a) - n(b), WEEKDAY: ([a, b]) => { const d = dateOf(run(a)).getUTCDay(); const how = n(b, 1); if (how === 1) return d + 1; if (how === 2) return (d + 6) % 7 + 1; throw unknown('WEEKDAY'); },
      EDATE: ([a, b]) => { const d = dateOf(run(a)); const to = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n(b) + 1, 0)); return Date.UTC(to.getUTCFullYear(), to.getUTCMonth(), Math.min(d.getUTCDate(), to.getUTCDate())) / DAY + 25569; },
      EOMONTH: ([a, b]) => { const d = dateOf(run(a)); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n(b) + 1, 0) / DAY + 25569; },
    };
    CALLS['RANK.EQ'] = CALLS.RANK;
    const out = run(tree);
    if (typeof out === 'number' && !Number.isFinite(out)) throw bad('#NUM!');
    return out === null ? 0 : out;
  }

  return { COLS, colName, colAt, keyOf, nameOf, keyAt, eachRef, moved, parse, work };
})();

/* HOW A NUMBER LOOKS: "#,##0.00", "d mmm yyyy", "0%" */

const sheetLook = (() => {
  const BUILT = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 5: '$#,##0', 6: '$#,##0', 7: '$#,##0.00', 8: '$#,##0.00', 9: '0%', 10: '0.00%', 11: '0.00E+00', 37: '#,##0;(#,##0)', 38: '#,##0;(#,##0)', 39: '#,##0.00;(#,##0.00)', 40: '#,##0.00;(#,##0.00)', 41: '#,##0', 42: '$#,##0', 43: '#,##0.00', 44: '$#,##0.00', 14: 'SHORT', 15: 'd-mmm-yy', 16: 'd-mmm', 17: 'mmm-yy', 18: 'h:mm AM/PM', 19: 'h:mm:ss AM/PM', 20: 'h:mm', 21: 'h:mm:ss', 22: 'SHORT h:mm', 45: 'mm:ss', 46: '[h]:mm:ss', 47: 'mm:ss' };
  const bare = (code) => code.replace(/"[^"]*"|\\.|\[[^\]]*\]|_.|\*./g, '');
  const isDate = (code) => code.startsWith('SHORT') || (/[ymdhs]/i.test(bare(code)) && !/General|[0#?]/i.test(bare(code).replace(/\.0+/g, '')));
  const lang = () => I18N.current;

  const general = (n) => {
    const size = Math.abs(n);
    if (size && (size >= 1e15 || size < 1e-6)) return n.toExponential(4).replace(/\.?0+e/, 'E').replace('e', 'E');
    return new Intl.NumberFormat(lang(), { maximumSignificantDigits: 11, useGrouping: false }).format(n);
  };

  function date(n, code) {
    const d = new Date(Math.round((n - 25569) * 86400000));
    const say = (options) => new Intl.DateTimeFormat(lang(), { timeZone: 'UTC', ...options }).format(d);
    const two = (x) => String(x).padStart(2, '0');
    const half = /AM\/PM|A\/P/i.test(code);
    let hours = false;
    return code.replace(/SHORT|"([^"]*)"|\\(.)|\[(h+|m+|s+)\]|\[[^\]]*\]|AM\/PM|A\/P|y+|m+|d+|h+|s+|_.|\*./gi, (x, quoted, one, all, at) => {
      if (x === 'SHORT') return say({ dateStyle: 'short' });
      if (quoted !== undefined) return quoted;
      if (one !== undefined) return one;
      if (all) { hours = true; return String(Math.floor(n * { h: 24, m: 1440, s: 86400 }[all[0].toLowerCase()] + 1e-6)); }
      const c = x[0].toLowerCase();
      if (/^[[_*]/.test(x)) return x[0] === '_' ? ' ' : '';
      if (/\//.test(x)) return d.getUTCHours() < 12 ? 'AM' : 'PM';
      if (c === 'y') return x.length > 2 ? String(d.getUTCFullYear()) : two(d.getUTCFullYear() % 100);
      if (c === 'd') return x.length > 2 ? say({ weekday: x.length > 3 ? 'long' : 'short' }) : x.length > 1 ? two(d.getUTCDate()) : String(d.getUTCDate());
      if (c === 'h') { hours = true; const h = half ? d.getUTCHours() % 12 || 12 : d.getUTCHours(); return x.length > 1 ? two(h) : String(h); }
      if (c === 's') return x.length > 1 ? two(d.getUTCSeconds()) : String(d.getUTCSeconds());
      if (x.length < 3 && (hours || /^[^a-z]*s/i.test(code.slice(at + x.length)))) { hours = false; return x.length > 1 ? two(d.getUTCMinutes()) : String(d.getUTCMinutes()); }
      return x.length > 2 ? say({ month: x.length > 3 ? 'long' : 'short' }) : x.length > 1 ? two(d.getUTCMonth() + 1) : String(d.getUTCMonth() + 1);
    }).trim();
  }

  function number(n, code) {
    const parts = code.match(/(?:"[^"]*"|\\.|\[[^\]]*\]|[^;])+/g) || ['General'];
    let part = parts[0];
    let value = n;
    if (n < 0 && parts.length > 1) { part = parts[1]; value = -n; } else if (n === 0 && parts.length > 2) [, , part] = parts;
    if (/General/i.test(part)) return part.replace(/"([^"]*)"|\\(.)|\[[^\]]*\]|General/gi, (x, a, b) => a ?? b ?? (/^G/i.test(x) ? general(value) : ''));
    const text = part.replace(/\[\$([^\]-]*)[^\]]*\]/g, '"$1"').replace(/\[[^\]]*\]/g, '');
    const plain = bare(text);
    if (/%/.test(plain)) value *= 100;
    const digits = /[#0?][#0?,.\s]*/.exec(plain);
    let shown = '';
    if (digits) {
      const [whole, after = ''] = digits[0].trim().split('.');
      const by = /,+$/.exec(whole);
      if (by) value /= 1000 ** by[0].length;
      const options = { minimumFractionDigits: Math.min(20, (after.match(/0/g) || []).length), maximumFractionDigits: Math.min(20, (after.match(/[0#?]/g) || []).length), minimumIntegerDigits: Math.max(1, Math.min(21, (whole.match(/0/g) || []).length)), useGrouping: /,[#0?]/.test(whole) };
      if (/E[+-]/i.test(plain)) shown = value.toExponential(options.maximumFractionDigits).toUpperCase().replace(/([+-])(\d)$/, '$10$2');
      else if (/[#?0]\s*\/\s*[#?0-9]/.test(plain)) shown = general(value);
      else shown = new Intl.NumberFormat(lang(), options).format(value);
    }
    let put = false;
    return text.replace(/"([^"]*)"|\\(.)|_.|\*.|E[+-]0+|[#0?][#0?,./]*|./gi, (x, a, b) => {
      if (a !== undefined) return a;
      if (b !== undefined) return b;
      if (/^[_*]/.test(x) && x.length > 1) return '';
      if (/^[#0?]/.test(x)) { if (put) return ''; put = true; return shown; }
      return /^E[+-]/i.test(x) ? '' : x;
    }).trim();
  }

  return { BUILT, isDate, show: (n, code) => (!code || code === 'General' ? general(n) : isDate(code) ? date(n, code) : number(n, code)) };
})();

/* THE TOOL */

fileTools.sheet = (() => {
  const M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  const { COLS, colName, colAt, keyOf, nameOf, keyAt, eachRef, moved, parse, work } = sheetMath;
  const HEAD = 30;
  const SIDE = 44;
  const YELLOW = 'FFFFD98A';
  let zip = null;
  let book = null;
  let at = 0;                               // which sheet
  let here = 0;                             // which cell
  let log = [];                             // what was changed, in order
  let values = new Map();
  let trees = new Map();
  let editing = false;
  let painting = 0;

  const kids = (el, name) => (el ? [...el.children].filter((x) => x.localName === name) : []);
  const inM = (el, name) => [...el.getElementsByTagNameNS(M, name)];
  const sheet = () => book.sheets[at];
  const cellAt = (key = here) => sheet().cells.get(key);
  const rowOf = (key) => Math.floor(key / COLS);
  const colOf = (key) => key % COLS;

  const history = new ToolHistory(() => ({ many: log.length, at, here }), (x) => {
    while (log.length > x.many) takeBack(log.pop());
    ({ at, here } = x);
    values.clear();
    editing = false;
    draw(true);
  });

  /* Working out */

  const wants = {
    last: (name) => { const s = typeof name === 'number' ? book.sheets[name] : book.byName.get(name.toLowerCase()); if (!s) throw new CellError('#REF!'); return s.rows; },
    cell(name, r, c) {
      const i = typeof name === 'number' ? name : book.sheets.indexOf(book.byName.get(name.toLowerCase()));
      if (i < 0) throw new CellError('#REF!');
      const { value, old } = valueOf(i, keyOf(r, c));
      if (old) throw Object.assign(new Error('not known here'), { unknown: true });
      if (value instanceof CellError) throw value;
      return value;
    },
  };

  // { value } or { value, old: true }: worked out by Excel, and not again since
  function valueOf(i, key) {
    const cell = book.sheets[i].cells.get(key);
    if (!cell || (cell.v === null && !cell.f)) return { value: null };
    if (!cell.f) return { value: cell.v };
    const id = i + ':' + key;
    const known = values.get(id);
    if (known) return known;
    values.set(id, { value: new CellError('#LOOP') });
    let out;
    try {
      if (cell.fixed) throw Object.assign(new Error('a table'), { unknown: true });
      if (!trees.has(cell.f)) trees.set(cell.f, parse(cell.f));
      out = { value: work(trees.get(cell.f), wants, i) };
    } catch (err) {
      if (err instanceof CellError) out = { value: err };
      else out = { value: cell.v, old: true }; // also when there are too many steps
    }
    values.set(id, out);
    return out;
  }

  const styleOf = (cell) => book.styles[cell ? cell.s : 0] || book.styles[0] || { code: 'General' };

  function shown(cell, i, key) {
    if (!cell) return { text: '' };
    const { value, old } = valueOf(i, key);
    if (value === null) return { text: '', old };
    if (value instanceof CellError) return { text: value.message, wrong: true };
    if (typeof value === 'boolean') return { text: String(value).toUpperCase(), side: 'center' };
    if (typeof value === 'number') return { text: sheetLook.show(book.d1904 && sheetLook.isDate(styleOf(cell).code) ? value + 1462 : value, styleOf(cell).code), side: 'right', old };
    return { text: value, old };
  }

  // In the file, functions that came after Excel 2007 have a longer name.
  const NEWER = /^(IFS|SWITCH|TEXTJOIN|CONCAT|XLOOKUP|XMATCH|MAXIFS|MINIFS|STDEV\.[SP]|VAR\.[SP]|RANK\.EQ|IFNA|DAYS|NORM\.\w+(\.\w+)?|PERCENTILE\.\w+|QUARTILE\.\w+|MODE\.\w+)$/i;

  /* Typing: from what is shown in the field to a cell, and back */

  const comma = () => (new Intl.NumberFormat(I18N.current).formatToParts(1.5).find((x) => x.type === 'decimal') || {}).value || '.';

  function rawOf(cell) {
    if (!cell) return '';
    if (cell.f) return '=' + cell.f.replace(/_xlfn\.(_xlws\.)?/gi, '');
    if (cell.v === null) return '';
    if (typeof cell.v === 'boolean') return String(cell.v).toUpperCase();
    if (typeof cell.v === 'string') return numberIn(cell.v) || /^[='']/.test(cell.v) ? "'" + cell.v : cell.v;
    const { code } = styleOf(cell);
    if (sheetLook.isDate(code)) {
      const n = cell.v + (book.d1904 ? 1462 : 0);
      const iso = new Date(Math.round((n - 25569) * 86400000)).toISOString();
      return n < 1 ? iso.slice(11, 16) : n % 1 ? iso.slice(0, 16).replace('T', ' ') : iso.slice(0, 10);
    }
    const n = /%/.test(code) ? Number((cell.v * 100).toPrecision(15)) + '%' : String(Number(cell.v.toPrecision(15)));
    return n.replace('.', comma());
  }

  // { v, how }: a number, a date, money or percent. null: these are words.
  function numberIn(text) {
    const s = text.trim();
    let m = /^(\d{4})-(\d\d?)-(\d\d?)(?:[ T](\d\d?):(\d\d))?$/.exec(s);
    if (m) {
      const ms = Date.UTC(m[1], m[2] - 1, m[3], m[4] || 0, m[5] || 0);
      return new Date(ms).getUTCMonth() === m[2] - 1 && Number(m[1]) >= 1900 ? { v: ms / 86400000 + 25569 - (book.d1904 ? 1462 : 0), how: 'date' } : null;
    }
    m = /^(\d\d?):(\d\d)$/.exec(s);
    if (m && m[1] < 24 && m[2] < 60) return { v: (m[1] * 60 + Number(m[2])) / 1440, how: 'time' };
    m = /^([-+]?)\s*([$\u20ac\u00a3\u00a5]?)\s*([-+]?)([\d.,\s\u00a0\u202f']*\d[.,]?)\s*([$\u20ac\u00a3\u00a5%]?)$/.exec(s);
    if (!m) return null;
    const dot = comma();
    const digits = m[4].replace(dot === ',' ? /[.\s\u00a0\u202f'](?=\d{3}(?!\d))/g : /[,\s\u00a0\u202f'](?=\d{3}(?!\d))/g, '').replace(dot, '.');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(digits)) return null;
    const v = Number(digits) * (m[1] === '-' || m[3] === '-' ? -1 : 1);
    return m[5] === '%' ? { v: Number((v / 100).toPrecision(15)), how: 'percent' } : { v, how: m[2] || (m[5] ? m[5] : '') };
  }

  function cellFrom(text, old) {
    const s = old ? old.s : 0;
    if (text === '') return old && s ? { s, v: null } : null;
    if (text[0] === '=' && text.length > 1) {
      let f = text.slice(1).trim().replace(/"[^"]*"|;/g, (x) => (x === ';' ? ',' : x));
      f = f.replace(/"[^"]*"|'[^']*'!|([A-Za-z.]+)(?=\()|(\$?[A-Za-z]{1,3}\$?\d+)(?![\w(!])/g, (x, a, b) => (a || b ? (NEWER.test(x) ? '_xlfn.' : '') + x.toUpperCase() : x));
      return { s, v: null, f };
    }
    if (text[0] === "'") return { s, v: text.slice(1) };
    if (/^(true|false)$/i.test(text.trim())) return { s, v: /^true$/i.test(text.trim()) };
    const n = numberIn(text);
    if (!n) return { s, v: text };
    const { code } = styleOf(old);
    let to = s;
    if (n.how === 'date' && !sheetLook.isDate(code)) to = styleWith(s, { code: 14 });
    else if (n.how === 'time' && !sheetLook.isDate(code)) to = styleWith(s, { code: 20 });
    else if (n.how === 'percent' && !/%/.test(code)) to = styleWith(s, { code: n.v * 100 % 1 ? 10 : 9 });
    else if (/^[^a-z]$/.test(n.how) && code === 'General') to = styleWith(s, { code: `"${n.how}"#,##0.00` });
    else if (!n.how && /%/.test(code)) return { s, v: Number((n.v / 100).toPrecision(15)) }; // 5 in a cell with percent is 5 %
    return { s: to, v: n.v };
  }

  /* The look of cells. New looks are added to those of the file. */

  function readStyles(d) {
    const root = d.documentElement;
    const codes = {};
    for (const x of kids(xmlKid(root, 'numFmts'), 'numFmt')) codes[x.getAttribute('numFmtId')] = x.getAttribute('formatCode');
    const fonts = kids(xmlKid(root, 'fonts'), 'font');
    const fills = kids(xmlKid(root, 'fills'), 'fill');
    return kids(xmlKid(root, 'cellXfs'), 'xf').map((x) => readStyle(x, codes, fonts, fills));
  }

  function readStyle(x, codes, fonts, fills) {
    const id = Number(x.getAttribute('numFmtId'));
    const font = fonts[Number(x.getAttribute('fontId'))];
    const rgb = (el) => { const c = el && el.getAttribute('rgb'); return c && /^[0-9a-f]{8}$/i.test(c) ? '#' + c.slice(2) : ''; };
    const is = (name) => { const el = xmlKid(font, name); return !!el && !['0', 'false', 'none'].includes(el.getAttribute('val')); };
    const pattern = xmlKid(fills[Number(x.getAttribute('fillId'))], 'patternFill');
    const solid = !!pattern && !!pattern.getAttribute('patternType') && !['none', 'gray125'].includes(pattern.getAttribute('patternType'));
    const side = xmlKid(x, 'alignment');
    return { code: codes[id] || sheetLook.BUILT[id] || 'General', bold: is('b'), italic: is('i'), under: is('u'), ink: rgb(xmlKid(font, 'color')), filled: solid, fill: solid ? rgb(xmlKid(pattern, 'fgColor')) : '', side: { left: 'left', right: 'right', center: 'center' }[side && side.getAttribute('horizontal')] || '' };
  }

  // The number of a style like `s`, but bold, filled or with another code
  function styleWith(s, change) {
    const key = s + JSON.stringify(change);
    if (book.made.has(key)) return book.made.get(key);
    const d = book.styleDoc;
    if (!d) return s;
    const root = d.documentElement;
    const make = (name, more = {}) => { const el = d.createElementNS(M, name); for (const [k, v] of Object.entries(more)) el.setAttribute(k, v); return el; };
    const group = (name) => xmlKid(root, name);
    const add = (name, el) => { const g = group(name); g.append(el); g.setAttribute('count', g.children.length); return g.children.length - 1; };
    const xf = (kids(group('cellXfs'), 'xf')[s] || kids(group('cellXfs'), 'xf')[0]).cloneNode(true);
    if ('bold' in change) {
      const font = kids(group('fonts'), 'font')[Number(xf.getAttribute('fontId'))].cloneNode(true);
      const was = xmlKid(font, 'b');
      if (was) was.remove();
      if (change.bold) font.prepend(make('b'));
      xf.setAttribute('fontId', add('fonts', font));
      xf.setAttribute('applyFont', '1');
    }
    if ('fill' in change) {
      let id = 0;
      if (change.fill) { const fill = make('fill'); const p = make('patternFill', { patternType: 'solid' }); p.append(make('fgColor', { rgb: YELLOW }), make('bgColor', { indexed: '64' })); fill.append(p); id = add('fills', fill); }
      xf.setAttribute('fillId', id);
      xf.setAttribute('applyFill', '1');
    }
    if ('code' in change) {
      let id = change.code;
      if (typeof id === 'string') {
        let g = group('numFmts');
        if (!g) { g = make('numFmts'); root.prepend(g); }
        const old = kids(g, 'numFmt').find((x) => x.getAttribute('formatCode') === change.code);
        id = old ? old.getAttribute('numFmtId') : String(Math.max(163, ...kids(g, 'numFmt').map((x) => Number(x.getAttribute('numFmtId')))) + 1);
        if (!old) add('numFmts', make('numFmt', { numFmtId: id, formatCode: change.code }));
      }
      xf.setAttribute('numFmtId', id);
      xf.setAttribute('applyNumberFormat', '1');
    }
    const to = add('cellXfs', xf);
    book.styles = readStyles(d);
    book.stylesChanged = true;
    book.made.set(key, to);
    return to;
  }

  /* Changing. Every change is in the log, so that it can be taken back, and done to the file when it is saved. */

  function put(changes) {
    const all = changes.map(([key, now]) => ({ key, was: sheet().cells.get(key) || null, now }));
    log.push({ sheet: at, cells: all, rows: sheet().rows });
    for (const { key, now } of all) setCell(sheet(), key, now);
    values.clear();
  }

  function setCell(s, key, cell) {
    if (cell) { s.cells.set(key, cell); s.rows = Math.max(s.rows, rowOf(key) + 1); s.cols = Math.max(s.cols, colOf(key) + 1); } else s.cells.delete(key);
  }

  function takeBack(x) {
    const s = book.sheets[x.sheet];
    if (x.row !== undefined) { book.sheets.forEach((y, i) => { y.cells = x.all[i]; }); Object.assign(s, x.old); return; }
    for (const { key, was } of x.cells) setCell(s, key, was);
    s.rows = x.rows;
  }

  // A reference after a row was put in (by = 1) or taken out (by = -1)
  const shiftRow = (r, row, by) => (by > 0 ? (r >= row ? r + 1 : r) : r > row ? r - 1 : r);
  function shiftFormula(f, row, by, name, mine) {
    // Of an area, a taken out end moves to the next row that is left.
    const parts = f.split(/("(?:[^"]|"")*")/);
    return parts.map((part, i) => {
      if (i % 2) return part;
      const areas = [];
      const held = part.replace(/((?:'(?:[^']|'')+'|[\p{L}_][\p{L}\d_.]*)!)?(\$?[A-Za-z]{1,3}\$?)(\d+):(\$?[A-Za-z]{1,3}\$?)(\d+)/gu, (x, s, a, r1, b, r2) => {
        const to = s ? s.slice(0, -1).replace(/^'|'$/g, '').replace(/''/g, "'") : null;
        if (to === null ? !mine : to.toLowerCase() !== name.toLowerCase()) { areas.push(x); return `\u0001${areas.length - 1}\u0002`; }
        let [p, q] = [Number(r1) - 1, Number(r2) - 1];
        if (by < 0 && p === row && q === row) { areas.push('#REF!'); return `\u0001${areas.length - 1}\u0002`; }
        if (by > 0) { if (p >= row) p++; if (q >= row) q++; } else { if (p > row) p--; if (q >= row) q--; }
        areas.push(`${s || ''}${a}${p + 1}:${b}${q + 1}`);
        return `\u0001${areas.length - 1}\u0002`;
      });
      return held.split(/(\u0001\d+\u0002)/).map((x) => {
        const m = /^\u0001(\d+)\u0002$/.exec(x);
        if (m) return areas[Number(m[1])];
        return eachRef(x, (ref, to) => {
          if (to.sheet === null ? !mine : to.sheet.toLowerCase() !== name.toLowerCase()) return ref;
          if (by < 0 && to.r === row) return '#REF!';
          return `${to.fixC ? '$' : ''}${colName(to.c)}${to.fixR ? '$' : ''}${shiftRow(to.r, row, by) + 1}`;
        });
      }).join('');
    }).join('');
  }

  function shiftArea(ref, row, by) {
    return ref.split(' ').map((x) => {
      const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(x);
      if (!m) return x;
      let [p, q] = [Number(m[2]) - 1, Number(m[4] || m[2]) - 1];
      if (by < 0 && p === row && q === row) return '';
      if (by > 0) { if (p >= row) p++; if (q >= row) q++; } else { if (p > row) p--; if (q >= row) q--; }
      return m[3] ? `${m[1]}${p + 1}:${m[3]}${q + 1}` : m[1] + (p + 1);
    }).filter(Boolean).join(' ');
  }

  function moveRows(row, by) {
    const s = sheet();
    if (book.fixed) { toast(t('This file has charts or tables, so rows cannot be moved here'), true); return; }
    history.push();
    log.push({ sheet: at, row, by, all: book.sheets.map((x) => x.cells), old: { rows: s.rows, merged: s.merged, high: s.high } });
    book.sheets.forEach((x, i) => {
      const cells = new Map();
      for (const [key, cell] of x.cells) {
        const r = rowOf(key);
        if (i === at && by < 0 && r === row) continue;
        let now = cell;
        if (cell.f && !cell.fixed) { const f = shiftFormula(cell.f, row, by, s.name, i === at); if (f !== cell.f) now = { ...cell, f, moved: true }; }
        cells.set(i === at ? keyOf(shiftRow(r, row, by), colOf(key)) : key, now);
      }
      x.cells = cells;
    });
    // A new row looks like the one above.
    if (by > 0 && row) for (let c = 0; c < s.cols; c++) { const above = s.cells.get(keyOf(row - 1, c)); if (above && above.s) s.cells.set(keyOf(row, c), { s: above.s, v: null }); }
    s.rows = Math.max(1, s.rows + by);
    s.merged = s.merged.map((x) => shiftArea(x, row, by)).filter((x) => x.includes(':') && x.split(':')[0] !== x.split(':')[1]);
    values.clear();
  }

  /* Showing. Only the cells that can be seen are there. */

  const zoom = () => ({ small: 0.86, normal: 1, large: 1.3 }[toolSetting('sheet', 'size')]);
  const rowTall = () => Math.round(42 * zoom());
  function widths() {
    const s = sheet();
    const many = Math.min(COLS, Math.max(s.cols + 3, 8, colOf(here) + 2));
    const room = $('xl-box').clientWidth;
    const now = [many, room, zoom()].join();
    if (s.placesFor === now) return s.places;
    const out = [0];
    for (let c = 0; c < many || (out[c] < room && c < COLS); c++) out.push(out[c] + Math.round((s.wide[c] === 0 ? 0 : Math.min(300, Math.max(58, (s.wide[c] || 11) * 6.9 + 10))) * zoom()));
    s.places = out;
    s.placesFor = now;
    return out;
  }
  const rowsShown = () => Math.min(1048576, Math.max(sheet().rows + 12, rowOf(here) + 4, 24));

  function areas() {
    const s = sheet();
    if (s.areasOf !== s.merged) { s.areasOf = s.merged; s.areas = s.merged.map((x) => { const [a, b] = x.split(':').map(keyAt); return { r: rowOf(a), c: colOf(a), r2: rowOf(b), c2: colOf(b) }; }); }
    return s.areas;
  }

  // From top to bottom, so that a long column in which every cell needs the one above is not one deep dive
  function warm() {
    if (values.size) return;
    const until = Date.now() + 800;
    book.sheets.forEach((s, i) => { for (const [key, cell] of s.cells) { if (Date.now() > until) return; if (cell.f) valueOf(i, key); } });
  }

  function paint() {
    painting = 0;
    const box = $('xl-box');
    if (!box) return;
    warm();
    const s = sheet();
    const x = widths();
    const tall = rowTall();
    const top = Math.max(0, Math.floor(box.scrollTop / tall) - 2);
    const bottom = Math.min(rowsShown(), Math.ceil((box.scrollTop + box.clientHeight) / tall) + 2);
    let left = 0;
    while (left < x.length - 2 && x[left + 1] < box.scrollLeft - 60) left++;
    let right = left;
    while (right < x.length - 1 && x[right] < box.scrollLeft + box.clientWidth) right++;
    const more = areas();
    const covered = (r, c) => more.find((m) => r >= m.r && r <= m.r2 && c >= m.c && c <= m.c2);
    const cells = [];
    const one = (r, c, r2 = r, c2 = c) => {
      const key = keyOf(r, c);
      const cell = s.cells.get(key);
      const look = styleOf(cell);
      const { text, side, wrong, old } = shown(cell, at, key);
      const on = key === here;
      const w = x[Math.min(c2, x.length - 2) + 1] - x[c];
      if (!w) return;
      let css = `left:${SIDE + x[c]}px;top:${HEAD + r * tall}px;width:${w - 3}px;height:${(r2 - r + 1) * tall - 3}px;text-align:${look.side || side || 'left'};`;
      if (look.fill && !on) { const n = parseInt(look.fill.slice(1), 16); css += `background:${look.fill};color:${(n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11 > 140 ? '#111' : '#fff'};`; }
      cells.push(`<div class="xl-cell${on ? ' is-on' : ''}${cell ? '' : ' is-blank'}${look.bold ? ' is-bold' : ''}${look.italic ? ' is-slanted' : ''}${look.filled && !look.fill ? ' is-filled' : ''}${wrong ? ' is-wrong' : ''}${old && log.length ? ' is-old' : ''}" id="xl-${key}" role="gridcell" aria-selected="${on}" aria-label="${escapeHtml(nameOf(key) + ' ' + text)}" data-cell="${key}" style="${css}"><span dir="auto">${escapeHtml(text)}</span></div>`);
    };
    for (let r = top; r < bottom; r++) for (let c = left; c < right; c++) if (!more.length || !covered(r, c)) one(r, c);
    for (const m of more) if (m.r < bottom && m.r2 >= top && m.c < right && m.c2 >= left) one(m.r, m.c, m.r2, m.c2);
    $('xl-cells').innerHTML = cells.join('');
    $('xl-tops').innerHTML = Array.from({ length: right - left }, (_, i) => i + left).filter((c) => x[c + 1] > x[c]).map((c) => `<b class="${c === colOf(here) ? 'is-on' : ''}" style="left:${x[c]}px;width:${x[c + 1] - x[c]}px">${colName(c)}</b>`).join('');
    $('xl-sides').innerHTML = Array.from({ length: bottom - top }, (_, i) => i + top).map((r) => `<b class="${r === rowOf(here) ? 'is-on' : ''}" style="top:${r * tall}px;height:${tall}px;line-height:${tall - 3}px">${r + 1}</b>`).join('');
    $('xl-room').style.width = SIDE + x[x.length - 1] + 'px';
    $('xl-room').style.height = HEAD + rowsShown() * tall + 'px';
  }

  const later = () => { if (!painting) painting = requestAnimationFrame(paint); };

  function draw(see) {
    if (!$('xl-box')) return;
    $('xl-tabs').hidden = book.sheets.length < 2;
    [...$('xl-tabs').children].forEach((x, i) => { x.setAttribute('aria-pressed', i === at); });
    if (!editing) $('xl-in').value = rawOf(cellAt());
    $('xl-name').textContent = nameOf(here);
    $('xl-box').setAttribute('aria-activedescendant', 'xl-' + here);
    if (see) show();
    paint();
    const { old } = cellAt() && cellAt().f ? valueOf(at, here) : {};
    $('xl-note').hidden = !(old && log.length);
  }

  function show() {
    const box = $('xl-box');
    paint();                                // so that the room is large enough
    const x = widths();
    const tall = rowTall();
    const [l, tp] = [x[colOf(here)], rowOf(here) * tall];
    const r = x[colOf(here) + 1];
    if (l < box.scrollLeft) box.scrollLeft = l; else if (r + SIDE > box.scrollLeft + box.clientWidth) box.scrollLeft = r + SIDE - box.clientWidth + 6;
    if (tp < box.scrollTop) box.scrollTop = tp; else if (tp + tall + HEAD > box.scrollTop + box.clientHeight) box.scrollTop = tp + tall + HEAD - box.clientHeight + 6;
  }

  function commit() {
    if (!editing) return;
    editing = false;
    const text = $('xl-in').value;
    const old = cellAt() || null;
    if (text === rawOf(old)) return;
    history.push();
    put([[here, cellFrom(text, old)]]);
  }

  function pick(key, see = true) {
    commit();
    // Part of a merged cell: the whole of it
    const m = areas().find((x) => rowOf(key) >= x.r && rowOf(key) <= x.r2 && colOf(key) >= x.c && colOf(key) <= x.c2);
    here = m ? keyOf(m.r, m.c) : key;
    draw(see);
    syncTool();
  }

  function go(dr, dc) {
    const m = areas().find((x) => rowOf(here) === x.r && colOf(here) === x.c);
    const r = Math.min(1048575, Math.max(0, rowOf(here) + dr + (dr > 0 && m ? m.r2 - m.r : 0)));
    const c = Math.min(COLS - 1, Math.max(0, colOf(here) + dc + (dc > 0 && m ? m.c2 - m.c : 0)));
    pick(keyOf(r, c));
  }

  function type(text) {
    const el = $('xl-in');
    el.focus({ preventScroll: true });
    editing = true;
    if (text !== undefined) el.value = text;
    el.setSelectionRange(el.value.length, el.value.length);
  }

  function insert(text) {
    const el = $('xl-in');
    if (document.activeElement !== el) type();
    editing = true;
    el.setRangeText(text, el.selectionStart, el.selectionEnd, 'end');
  }

  // Is a cell wanted at the cursor, as in "=A1+"?
  const wantsCell = () => { const el = $('xl-in'); return editing && document.activeElement === el && /^=.*[-+*/^&=<>(,;:]$|^=$/.test(el.value.slice(0, el.selectionStart)); };

  // The numbers above, or else those to the left
  function sumHere() {
    const { cells } = sheet();
    const isNumber = (r, c) => { if (r < 0 || c < 0) return false; const { value } = valueOf(at, keyOf(r, c)); return cells.has(keyOf(r, c)) && typeof value === 'number'; };
    const [r, c] = [rowOf(here), colOf(here)];
    let k = r;
    while (isNumber(k - 1, c)) k--;
    if (k < r) return `=SUM(${colName(c)}${k + 1}:${colName(c)}${r})`;
    k = c;
    while (isNumber(r, k - 1)) k--;
    return k < c ? `=SUM(${colName(k)}${r + 1}:${colName(c - 1)}${r + 1})` : '=SUM(';
  }

  /* Reading and saving */

  async function readSheet(name, path, strings) {
    const doc = await zip.xml(path);
    if (!doc) throw new Error('no sheet');
    const s = { name, path, cells: new Map(), rows: 1, cols: 1, merged: [], wide: [], shared: [] };
    const starts = {};
    let r = -1;
    for (const row of kids(xmlKid(doc.documentElement, 'sheetData'), 'row')) {
      r = row.getAttribute('r') ? Number(row.getAttribute('r')) - 1 : r + 1;
      let c = -1;
      for (const el of kids(row, 'c')) {
        const ref = el.getAttribute('r');
        c = ref ? colAt(ref.replace(/\d+/, '')) : c + 1;
        const key = keyOf(r, c);
        const type_ = el.getAttribute('t') || 'n';
        const f = xmlKid(el, 'f');
        const v = xmlKid(el, 'v');
        const cell = { s: Number(el.getAttribute('s')) || 0, v: null };
        if (type_ === 's' && v) cell.v = strings[Number(v.textContent)] ?? '';
        else if (type_ === 'inlineStr') cell.v = [...el.getElementsByTagNameNS(M, 't')].map((x) => x.textContent).join('');
        else if (v && v.textContent !== '') cell.v = type_ === 'n' ? Number(v.textContent) : type_ === 'b' ? v.textContent === '1' : v.textContent;
        if (f) {
          const kind = f.getAttribute('t');
          const si = f.getAttribute('si');
          cell.f = f.textContent;
          if (kind === 'shared') { s.shared.push(key); if (cell.f) starts[si] = [cell.f, r, c]; else if (starts[si]) cell.f = moved(starts[si][0], r - starts[si][1], c - starts[si][2]); }
          if (kind === 'array' || kind === 'dataTable' || !cell.f) { cell.f = cell.f || '?'; cell.fixed = true; }
        }
        if (cell.v === null && !cell.f && !cell.s) continue;
        cell.from = true;                   // it is in the file like this
        s.cells.set(key, cell);
        if (cell.v !== null || cell.f) { s.rows = Math.max(s.rows, r + 1); s.cols = Math.max(s.cols, c + 1); }
      }
    }
    for (const x of kids(xmlKid(doc.documentElement, 'cols'), 'col')) {
      const wide = x.getAttribute('hidden') === '1' ? 0 : Number(x.getAttribute('width')) || undefined;
      for (let c = Number(x.getAttribute('min')) - 1; c < Math.min(Number(x.getAttribute('max')), 300); c++) s.wide[c] = wide;
    }
    s.merged = kids(xmlKid(doc.documentElement, 'mergeCells'), 'mergeCell').map((x) => x.getAttribute('ref')).filter((x) => /^[A-Z]+\d+:[A-Z]+\d+$/.test(x));
    return s;
  }

  // Does to the XML what was done to the rows, and then writes the cells that are not as in the file.
  function writeSheet(doc, s, i) {
    const root = doc.documentElement;
    const data = xmlKid(root, 'sheetData');
    const rowMoves = log.filter((x) => x.row !== undefined);
    for (const x of rowMoves) {
      const name = book.sheets[x.sheet].name;
      if (x.sheet === i) {
        for (const row of kids(data, 'row')) {
          const r = Number(row.getAttribute('r')) - 1;
          if (x.by < 0 && r === x.row) { row.remove(); continue; }
          const to = shiftRow(r, x.row, x.by);
          if (to === r) continue;
          row.setAttribute('r', to + 1);
          for (const c of kids(row, 'c')) c.setAttribute('r', c.getAttribute('r').replace(/\d+/, to + 1));
        }
      }
      for (const el of [...root.getElementsByTagName('*')]) {
        if (data.contains(el)) continue;
        if (x.sheet === i) for (const a of ['ref', 'sqref', 'activeCell', 'topLeftCell']) if (el.hasAttribute(a)) { const to = shiftArea(el.getAttribute(a), x.row, x.by); if (to) el.setAttribute(a, to); else if (a === 'activeCell' || a === 'topLeftCell') el.removeAttribute(a); else el.remove(); }
        if (/^formula[12]?$/.test(el.localName)) el.textContent = shiftFormula(el.textContent, x.row, x.by, name, x.sheet === i);
      }
    }
    const merged = xmlKid(root, 'mergeCells');
    if (merged) { for (const x of kids(merged, 'mergeCell')) if (!s.merged.includes(x.getAttribute('ref'))) x.remove(); if (merged.children.length) merged.setAttribute('count', merged.children.length); else merged.remove(); }
    for (const name of ['conditionalFormatting', 'dataValidations', 'hyperlinks']) for (const x of kids(root, name)) if (!x.children.length) x.remove();

    const rows = new Map();
    const cells = new Map();
    let changed = rowMoves.length > 0;
    let r0 = -1;
    for (const row of kids(data, 'row')) {
      const r = row.getAttribute('r') ? Number(row.getAttribute('r')) - 1 : r0 + 1;
      r0 = r;
      row.setAttribute('r', r + 1);
      rows.set(r, row);
      let c = -1;
      for (const el of kids(row, 'c')) { c = el.getAttribute('r') ? colAt(el.getAttribute('r').replace(/\d+/, '')) : c + 1; el.setAttribute('r', colName(c) + (r + 1)); cells.set(keyOf(r, c), el); }
    }
    const make = (name, text) => { const el = doc.createElementNS(M, name); if (text !== undefined) el.textContent = text; return el; };
    const result = (el, key) => {
      const { value, old } = valueOf(i, key);
      if (old) { const { v } = s.cells.get(key); if (typeof v === 'number' && !xmlKid(el, 'v')) el.append(make('v', String(v))); return false; }
      const kind = value instanceof CellError ? 'e' : typeof value === 'number' ? '' : typeof value === 'boolean' ? 'b' : 'str';
      const text = value instanceof CellError ? (value.message === '#LOOP' ? '#VALUE!' : value.message) : typeof value === 'boolean' ? String(Number(value)) : String(value ?? '');
      const was = xmlKid(el, 'v');
      if (was && was.textContent !== '' && (el.getAttribute('t') || '').replace(/^n$/, '') === kind && (was.textContent === text || (kind === '' && Math.abs(Number(was.textContent) - value) <= 1e-12 * Math.abs(value)))) return false;
      if (was) was.remove();
      if (kind) el.setAttribute('t', kind); else el.removeAttribute('t');
      const f = xmlKid(el, 'f');
      if (f) f.after(make('v', text)); else el.append(make('v', text));
      return true;
    };
    const touched = changed || [...s.cells.values()].some((x) => !x.from || x.moved);
    if (touched) for (const el of cells.values()) {
      // Formulas that lean on another one get their own words.
      const f = xmlKid(el, 'f');
      if (!f || f.getAttribute('t') !== 'shared') continue;
      const cell = s.cells.get(keyAt(el.getAttribute('r')));
      if (cell && cell.f) f.textContent = cell.f;
      for (const a of ['t', 'si', 'ref']) f.removeAttribute(a);
    }
    for (const [key, el] of cells) if (!s.cells.has(key) && (el.children.length || el.getAttribute('s'))) { el.remove(); cells.delete(key); changed = true; }
    const order = [...rows.keys()].sort((a, b) => a - b);
    for (const key of [...s.cells.keys()].sort((a, b) => a - b)) {
      const cell = s.cells.get(key);
      const el = cells.get(key);
      if (cell.from && el) {
        if (cell.moved) { xmlKid(el, 'f').textContent = cell.f; changed = true; }
        if (cell.f && !cell.fixed && result(el, key)) changed = true;
        continue;
      }
      changed = true;
      const now = make('c');
      now.setAttribute('r', nameOf(key));
      if (cell.s) now.setAttribute('s', cell.s);
      if (cell.f) { now.append(make('f', cell.f)); result(now, key); } else if (typeof cell.v === 'number') now.append(make('v', String(cell.v)));
      else if (typeof cell.v === 'boolean') { now.setAttribute('t', 'b'); now.append(make('v', String(Number(cell.v)))); } else if (cell.v !== null) {
        now.setAttribute('t', 'inlineStr');
        const words = make('t', cell.v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, ''));
        words.setAttributeNS(XML_NS, 'xml:space', 'preserve');
        const is = make('is');
        is.append(words);
        now.append(is);
      }
      if (el) { el.replaceWith(now); continue; }
      const r = rowOf(key);
      let row = rows.get(r);
      if (!row) {
        row = make('row');
        row.setAttribute('r', r + 1);
        const next = order.findIndex((x) => x > r);
        data.insertBefore(row, next < 0 ? null : rows.get(order[next]));
        order.splice(next < 0 ? order.length : next, 0, r);
        rows.set(r, row);
      }
      row.removeAttribute('spans');
      row.insertBefore(now, kids(row, 'c').find((x) => keyAt(x.getAttribute('r')) > key) || null);
    }
    const size = xmlKid(root, 'dimension');
    if (changed && size) size.setAttribute('ref', `A1:${colName(s.cols - 1)}${s.rows}`);
    return changed;
  }

  async function save() {
    commit();
    warm();
    const now = {};
    for (const [i, s] of book.sheets.entries()) { const doc = await zip.xml(s.path); if (writeSheet(doc, s, i)) now[s.path] = xmlFile(doc, s.path); }
    if (book.stylesChanged) now[book.stylePath] = xmlFile(book.styleDoc, book.stylePath);
    const main = book.doc.cloneNode(true);
    const root = main.documentElement;
    for (const x of log.filter((y) => y.row !== undefined)) for (const el of kids(xmlKid(root, 'definedNames'), 'definedName')) el.textContent = shiftFormula(el.textContent, x.row, x.by, book.sheets[x.sheet].name, false);
    let calc = xmlKid(root, 'calcPr');
    if (!calc) { calc = main.createElementNS(M, 'calcPr'); root.insertBefore(calc, [...root.children].find((x) => ['oleSize', 'customWorkbookViews', 'pivotCaches', 'smartTagPr', 'smartTagTypes', 'webPublishing', 'fileRecoveryPr', 'webPublishObjects', 'extLst'].includes(x.localName)) || null); }
    calc.setAttribute('fullCalcOnLoad', '1');
    now[book.path] = xmlFile(main, book.path);
    // The order that Excel worked in. It makes a new one.
    const [id, chain] = Object.entries(book.rels).find(([, x]) => x.type === 'calcChain') || [];
    if (chain) {
      const rels = await zip.xml(relsPath(book.path));
      for (const x of [...rels.getElementsByTagName('Relationship')]) if (x.getAttribute('Id') === id) x.remove();
      now[relsPath(book.path)] = xmlFile(rels, 'rels.xml');
      const types = await zip.xml('[Content_Types].xml');
      for (const x of [...types.getElementsByTagName('Override')]) if (x.getAttribute('PartName').toLowerCase() === '/' + chain.path.toLowerCase()) x.remove();
      now['[Content_Types].xml'] = xmlFile(types, 'types.xml');
    }
    const items = zip.entries.filter((x) => !chain || x.path !== chain.path).map((entry) => (now[entry.path] ? { path: entry.path, file: now[entry.path] } : { path: entry.path, entry }));
    const type_ = /\.xlsm$/i.test(tool.name) ? 'application/vnd.ms-excel.sheet.macroEnabled.12' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    return new File([await packZip(zip, items, type_)], 'file' + endingOf(tool.name), { type: type_, lastModified: Date.now() });
  }

  const KEYS = ['=', '(', ')', '+', '-', '*', '/', ':', ',', 'SUM(', 'IF('];
  const MONEY = () => `"${{ de: '\u20ac', fr: '\u20ac', es: '\u20ac', it: '\u20ac', nl: '\u20ac', pt: '\u20ac', ja: '\u00a5', 'zh-CN': '\u00a5' }[I18N.current] || '$'}"#,##0.00`;
  const isMoney = (code) => /[$\u20ac\u00a3\u00a5]/.test(code);

  return {
    history,
    settings: [TEXT_SIZES, { key: 'down', name: 'After Enter, go to the next cell down', was: true }, { key: 'lines', name: 'Show empty cells', was: true }],
    tour: [
      ['#xl-box', 'Tap a cell to pick it. Tap it again to write in it.'],
      ['.xl-bar', 'Write a number, words or a formula here, such as =A1+B1.'],
      ['.tl-side [data-act="sum"]', 'Add up the numbers above.'],
      ['.tl-side [data-act="rowin"]', 'Put in a new row, or take this one out.'],
      ['#xl-tabs', 'This file has more than one sheet. Change between them here.'],
    ],
    colors: () => playerColors({ h: 158, c: 0.12, h2: 80 }, 'light'),
    changed() { $('xl-box').classList.toggle('no-lines', !toolSetting('sheet', 'lines')); $('xl-box').style.setProperty('--zoom', zoom()); draw(true); },

    async open(blob) {
      zip = await openZip(blob);
      const main = Object.values(await relsOf(zip, '')).find((x) => x.type === 'officeDocument');
      const path = main ? main.path : 'xl/workbook.xml';
      const doc = await zip.xml(path);
      if (!doc || doc.documentElement.localName !== 'workbook') throw cannotOpen('This file cannot be opened here');
      const rels = await relsOf(zip, path);
      const part = (type_) => (Object.values(rels).find((x) => x.type === type_) || {}).path || '';
      const texts = part('sharedStrings') ? await zip.xml(part('sharedStrings')) : null;
      const strings = texts ? kids(texts.documentElement, 'si').map((x) => inM(x, 't').filter((y) => y.parentElement.localName !== 'rPh').map((y) => y.textContent).join('')) : [];
      const stylePath = part('styles');
      const styleDoc = stylePath ? await zip.xml(stylePath) : null;
      const pr = xmlKid(doc.documentElement, 'workbookPr');
      book = {
        path, doc, rels, stylePath, styleDoc, styles: styleDoc ? readStyles(styleDoc) : [], made: new Map(), sheets: [], byName: new Map(), d1904: !!pr && /^(1|true)$/.test(pr.getAttribute('date1904') || ''),
        fixed: zip.entries.some((x) => /^xl\/(charts|tables|pivotTables|pivotCache|drawings|comments|threadedComments)/i.test(x.path)),
      };
      for (const x of inM(doc, 'sheet')) {
        const to = rels[x.getAttributeNS(REL_NS, 'id')];
        if (!to || to.type !== 'worksheet') continue;
        const s = await readSheet(x.getAttribute('name'), to.path, strings);
        s.hidden = /hidden/i.test(x.getAttribute('state') || '');
        book.sheets.push(s);
        if ([...s.cells.values()].some((c) => c.fixed)) book.fixed = true;
        book.byName.set(s.name.toLowerCase(), s);
      }
      if (!book.sheets.length) throw cannotOpen('This file cannot be opened here');
      at = Math.max(0, book.sheets.findIndex((x) => !x.hidden));
      here = 0;
      log = [];
      values = new Map();
      trees = new Map();
      editing = false;
      history.clear();
    },

    html: () => `<div class="tl-view is-sheet"><div class="xl-tabs" id="xl-tabs">${book.sheets.map((x, i) => `<button type="button" data-tab="${i}" dir="auto" ${x.hidden ? 'hidden' : ''}>${escapeHtml(x.name)}</button>`).join('')}</div>
      <div class="xl-box" id="xl-box" tabindex="0" role="grid" aria-label="${escapeHtml(tool.name)}" dir="ltr"><div class="xl-room" id="xl-room"><div class="xl-tops"><i></i><div id="xl-tops"></div></div><div class="xl-sides" id="xl-sides"></div><div id="xl-cells"></div></div></div>
      <p class="xl-note" id="xl-note" hidden>${escapeHtml(t('Excel works this one out when you open the file there.'))}</p>
      <div class="xl-bar" dir="ltr"><b id="xl-name"></b><input type="text" id="xl-in" dir="auto" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="${escapeHtml(t('What is in the cell'))}"></div></div>
      <div class="tl-side"><div class="tl-keys" dir="ltr">${KEYS.map((x) => `<button type="button" data-key="${x}">${x.replace(/\($/, '') || x}</button>`).join('')}</div>${tlBar([['bold', 'Bold'], ['fill', 'Fill color'], ['money', 'Money'], ['sum', 'Add up'], ['rowin', 'New row'], ['del', 'Remove this row']])}${tlFoot('Save')}</div>`,
    mount() {
      const box = $('xl-box');
      const el = $('xl-in');
      box.addEventListener('scroll', later, { passive: true });
      box.addEventListener('mousedown', (e) => { if (e.target.closest('[data-cell]') && wantsCell()) e.preventDefault(); });
      box.addEventListener('click', (e) => {
        const cell = e.target.closest('[data-cell]');
        if (!cell || $('tl-guide')) return;
        const key = Number(cell.dataset.cell);
        if (wantsCell() && key !== here) { insert(nameOf(key)); return; }
        if (key === here) { type(); syncTool(); return; }
        pick(key, false);
        box.focus({ preventScroll: true });
      });
      box.addEventListener('keydown', (e) => {
        const by = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1], PageDown: [12, 0], PageUp: [-12, 0] }[e.key];
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (by) go(...by);
        else if (e.key === 'Tab') go(0, e.shiftKey ? -1 : 1);
        else if (e.key === 'Enter' || e.key === 'F2') type();
        else if ((e.key === 'Delete' || e.key === 'Backspace') && cellAt()) { history.push(); put([[here, cellFrom('', cellAt())]]); draw(); syncTool(); } else if (e.key.length === 1) type(e.key);
        else return;
        e.preventDefault();
        e.stopPropagation();
      });
      el.addEventListener('focus', () => { editing = true; });
      el.addEventListener('blur', () => { if (editing && $('xl-in')) { commit(); draw(); syncTool(); } });
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { editing = false; draw(); box.focus({ preventScroll: true }); e.preventDefault(); e.stopPropagation(); return; }
        if (e.key !== 'Enter' && e.key !== 'Tab') return;
        e.preventDefault();
        const stay = document.documentElement.scrollHeight && keyboard.tall - (window.visualViewport || {}).height > 130;
        const down = toolSetting('sheet', 'down');
        go(...(e.key === 'Tab' ? [0, e.shiftKey ? -1 : 1] : down ? [e.shiftKey ? -1 : 1, 0] : [0, 0]));
        // On a phone the keyboard stays for the next number.
        if (stay && down) { type(); el.select(); } else box.focus({ preventScroll: true });
      });
      this.changed();
    },
    resize: () => { if ($('xl-box')) draw(true); },
    sync() { const { rows } = sheet(); $('tool').querySelector('[data-act="del"]').disabled = rowOf(here) >= rows; },
    isOn: (act) => { const look = styleOf(cellAt()); return { bold: !!look.bold, fill: !!look.filled, money: isMoney(look.code) }[act]; },
    input(el) { if (el.id === 'xl-in') editing = true; },
    click(act, btn) {
      if (btn.dataset.key) { insert(btn.dataset.key); return; }
      if (btn.dataset.tab) { commit(); at = Number(btn.dataset.tab); here = 0; $('xl-box').scrollTo(0, 0); draw(true); return; }
      if (act === 'sum' && wantsCell()) { insert('SUM('); return; }
      if (['bold', 'fill', 'money', 'rowin', 'del'].includes(act)) commit();
      const cell = cellAt();
      const look = styleOf(cell);
      const change = { bold: { bold: !look.bold }, fill: { fill: !look.filled }, money: { code: isMoney(look.code) ? 0 : MONEY() } }[act];
      if (change) { history.push(); put([[here, { ...(cell || { v: null }), s: styleWith(cell ? cell.s : 0, change), from: false }]]); }
      if (act === 'sum') {
        const f = sumHere();
        if (/\)$/.test(f)) { editing = false; history.push(); put([[here, cellFrom(f, cell)]]); } else type(f);
      }
      if (act === 'rowin') { moveRows(rowOf(here) + 1, 1); if (!book.fixed) { here = keyOf(rowOf(here) + 1, 0); draw(true); } }
      if (act === 'del') moveRows(rowOf(here), -1);
      draw();
      if (!editing) $('xl-box').focus({ preventScroll: true }); // ready to type
    },
    ownUndo: true,
    undo() { if (editing) { editing = false; if ($('xl-in').value !== rawOf(cellAt())) { draw(); return; } } history.undo(); },
    canUndo: () => history.list.length > 0 || (editing && $('xl-in').value !== rawOf(cellAt())),
    save,
    leave() { cancelAnimationFrame(painting); painting = 0; editing = false; zip = book = null; log = []; values = new Map(); trees = new Map(); history.clear(); },
    state: () => ({ cell: nameOf(here), raw: rawOf(cellAt()), shown: shown(cellAt(), at, here).text, sheets: book.sheets.map((x) => x.name), rows: sheet().rows }),
    look: (name) => { const key = keyAt(name); return shown(sheet().cells.get(key), at, key).text; },
    pickCell: (name) => pick(keyAt(name)),
  };
})();
