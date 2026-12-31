/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Cuts a piece out of an MP4 or MOV without changing the picture: the kept data is copied as it is and gets a new index.
// The rest is really gone, and so is where it was filmed. Nothing large is read into memory.

'use strict';

/* READING THE INDEX */

const INDEX_MAX = 64 * 1024 * 1024;
const cannotTrim = (why) => Object.assign(new Error(why), { cannotTrim: true });

function* boxesIn(view, from, to) {
  for (let at = from; at + 8 <= to;) {
    let size = view.getUint32(at);
    const type = String.fromCharCode(view.getUint8(at + 4), view.getUint8(at + 5), view.getUint8(at + 6), view.getUint8(at + 7));
    let head = 8;
    if (size === 1) { size = Number(view.getBigUint64(at + 8)); head = 16; }
    if (!size) size = to - at;
    if (size < head || at + size > to) throw cannotTrim('broken');
    yield { type, at, size, body: at + head, end: at + size };
    at += size;
  }
}

const childOf = (view, box, ...path) => path.reduce((up, type) => up && [...boxesIn(view, up.body, up.end)].find((x) => x.type === type), box);

async function readIndex(file) {
  let moov = null;
  let ftyp = null;
  for (let at = 0; at < file.size;) {
    const view = new DataView(await file.slice(at, at + 16).arrayBuffer());
    if (view.byteLength < 8) break;
    let size = view.getUint32(0);
    const type = String.fromCharCode(...new Uint8Array(view.buffer, 4, 4));
    if (!at && !['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'].includes(type)) throw cannotTrim('not an mp4');
    if (size === 1 && view.byteLength >= 16) size = Number(view.getBigUint64(8));
    if (!size) size = file.size - at;
    if (size < 8 || at + size > file.size) throw cannotTrim('broken');
    if (type === 'moof') throw cannotTrim('in fragments');
    if (type === 'ftyp') ftyp = file.slice(at, at + size);
    if (type === 'moov') {
      if (size > INDEX_MAX) throw cannotTrim('too long');
      moov = new DataView(await file.slice(at, at + size).arrayBuffer());
    }
    at += size;
  }
  if (!moov) throw cannotTrim('no index');
  const [top] = boxesIn(moov, 0, moov.byteLength);
  if (childOf(moov, top, 'mvex')) throw cannotTrim('in fragments');
  const mvhd = childOf(moov, top, 'mvhd');
  const long = moov.getUint8(mvhd.body) === 1;
  const scale = moov.getUint32(mvhd.body + (long ? 20 : 12));
  const tracks = [...boxesIn(moov, top.body, top.end)].filter((x) => x.type === 'trak').map((x) => readTrack(moov, x, scale)).filter(Boolean);
  const video = tracks.find((x) => x.kind === 'vide');
  if (!video || !video.count) throw cannotTrim('no video');
  return { file, view: moov, ftyp, mvhd, scale, tracks, video };
}

function readTrack(view, trak, movieScale) {
  const mdia = childOf(view, trak, 'mdia');
  const hdlr = childOf(view, mdia, 'hdlr');
  const kind = String.fromCharCode(...new Uint8Array(view.buffer, view.byteOffset + hdlr.body + 8, 4));
  if (kind !== 'vide' && kind !== 'soun') return null; // places, captions and the like are left out
  const mdhd = childOf(view, mdia, 'mdhd');
  const scale = view.getUint32(mdhd.body + (view.getUint8(mdhd.body) === 1 ? 20 : 12));
  const minf = childOf(view, mdia, 'minf');
  const stbl = childOf(view, minf, 'stbl');
  const table = Object.fromEntries([...boxesIn(view, stbl.body, stbl.end)].map((x) => [x.type, x]));
  if (!table.stsz || !table.stsc || !table.stts || !(table.stco || table.co64)) throw cannotTrim('no table');
  const same = view.getUint32(table.stsz.body + 4);
  const count = view.getUint32(table.stsz.body + 8);
  const size = (i) => same || view.getUint32(table.stsz.body + 12 + i * 4);
  const sizes = new Uint32Array(count);
  const offsets = new Float64Array(count);
  const chunkOf = new Uint32Array(count);
  const looks = new Uint8Array(count); // which description it uses
  const wide = !table.stco;
  const chunks = table.stco || table.co64;
  const chunkCount = view.getUint32(chunks.body + 4);
  const runs = view.getUint32(table.stsc.body + 4);
  let i = 0;
  for (let run = 0; run < runs; run++) {
    const p = table.stsc.body + 8 + run * 12;
    const next = run + 1 < runs ? view.getUint32(p + 12) : chunkCount + 1;
    const per = view.getUint32(p + 4);
    for (let c = view.getUint32(p); c < next && i < count; c++) {
      let at = wide ? Number(view.getBigUint64(chunks.body + 8 + (c - 1) * 8)) : view.getUint32(chunks.body + 8 + (c - 1) * 4);
      for (let k = 0; k < per && i < count; k++, i++) {
        sizes[i] = size(i);
        offsets[i] = at;
        chunkOf[i] = c;
        looks[i] = view.getUint32(p + 8);
        at += sizes[i];
      }
    }
  }
  if (i < count) throw cannotTrim('broken table');
  // When each one is decoded and shown, in the time of this track
  const decode = new Float64Array(count);
  const lasts = new Uint32Array(count);
  let n = 0;
  let now = 0;
  for (let e = 0; e < view.getUint32(table.stts.body + 4); e++) {
    const many = view.getUint32(table.stts.body + 8 + e * 8);
    const step = view.getUint32(table.stts.body + 12 + e * 8);
    for (let k = 0; k < many && n < count; k++, n++) { decode[n] = now; lasts[n] = step; now += step; }
  }
  const show = Float64Array.from(decode);
  if (table.ctts) {
    n = 0;
    for (let e = 0; e < view.getUint32(table.ctts.body + 4); e++) {
      const many = view.getUint32(table.ctts.body + 8 + e * 8);
      const shift = view.getInt32(table.ctts.body + 12 + e * 8);
      for (let k = 0; k < many && n < count; k++, n++) show[n] += shift;
    }
  }
  let keys = null;
  if (table.stss) {
    keys = new Set();
    for (let e = 0; e < view.getUint32(table.stss.body + 4); e++) keys.add(view.getUint32(table.stss.body + 8 + e * 4) - 1);
  }
  // Where the track starts in the film
  let zero = 0;
  let delay = 0;
  const elst = childOf(view, trak, 'edts', 'elst');
  if (elst) {
    const big = view.getUint8(elst.body) === 1;
    let real = 0;
    for (let e = 0; e < view.getUint32(elst.body + 4); e++) {
      const p = elst.body + 8 + e * (big ? 20 : 12);
      const lasting = big ? Number(view.getBigUint64(p)) : view.getUint32(p);
      const from = big ? Number(view.getBigInt64(p + 8)) : view.getInt32(p + 4);
      if (from === -1) { if (!real) delay += lasting / movieScale; } else if (!real++) zero = from;
    }
    if (real > 1) throw cannotTrim('several pieces');
  }
  const seconds = (i2) => (show[i2] - zero) / scale + delay;
  return { kind, trak, mdhd, minf, stsd: table.stsd, scale, count, sizes, offsets, chunkOf, looks, decode, lasts, show, keys, seconds };
}

// The moments where the video can start, in seconds.
function startPoints(index) {
  const { video } = index;
  const out = [];
  for (let i = 0; i < video.count; i++) if (!video.keys || video.keys.has(i)) out.push(Math.max(0, video.seconds(i)));
  return out.sort((a, b) => a - b);
}

/* WRITING */

const joinBytes = (parts) => {
  const out = new Uint8Array(parts.reduce((n, x) => n + x.length, 0));
  let at = 0;
  for (const x of parts) { out.set(x, at); at += x.length; }
  return out;
};
const u32 = (...list) => { const v = new DataView(new ArrayBuffer(list.length * 4)); list.forEach((x, i) => v.setUint32(i * 4, x)); return new Uint8Array(v.buffer); };
const newBox = (type, ...parts) => joinBytes([u32(8 + parts.reduce((n, x) => n + x.length, 0)), Uint8Array.from(type, (c) => c.charCodeAt(0)), ...parts]);
const oldBox = (view, box) => new Uint8Array(view.buffer.slice(view.byteOffset + box.at, view.byteOffset + box.end));

// A copy of a header with another length in it.
function withLength(view, box, at0, at1, value) {
  const bytes = oldBox(view, box);
  const v = new DataView(bytes.buffer);
  const head = box.body - box.at;
  if (v.getUint8(head) === 1) v.setBigUint64(head + at1, BigInt(Math.round(value))); else v.setUint32(head + at0, Math.round(value));
  return bytes;
}

// The clock of a track: how many of its ticks are a second.
function withClock(bytes, box, ticks) {
  const v = new DataView(bytes.buffer);
  const head = box.body - box.at;
  v.setUint32(head + (v.getUint8(head) === 1 ? 20 : 12), Math.max(1, Math.round(ticks)));
  return bytes;
}

// A track header (tkhd) that shows the picture turned. The numbers for that are a matrix: [a b, c d, x y].
function turned(bytes, box, quarters) {
  if (!quarters) return bytes;
  const v = new DataView(bytes.buffer);
  const head = box.body - box.at;
  const at = head + (v.getUint8(head) === 1 ? 52 : 40);
  let [a, b, c, d] = [0, 4, 12, 16].map((x) => v.getInt32(at + x));
  for (let i = 0; i < quarters; i++) [a, b, c, d] = [-b, a, -d, c];
  const [w, h] = [36, 40].map((x) => v.getUint32(at + x) / 65536);
  [0, 4, 12, 16].forEach((x, i) => v.setInt32(at + x, [a, b, c, d][i]));
  // Moved back to where it can be seen
  v.setInt32(at + 24, -Math.min(0, a * w, c * h, a * w + c * h));
  v.setInt32(at + 28, -Math.min(0, b * w, d * h, b * w + d * h));
  return bytes;
}

// [[how many, value], ...] for values that repeat
function inRuns(values) {
  const out = [];
  for (const x of values) { if (out.length && out[out.length - 1][1] === x) out[out.length - 1][0]++; else out.push([1, x]); }
  return out;
}

// What is kept from "from" to "to" seconds. "from" is one of startPoints().
function keptOf(track, from, to) {
  const list = [];
  if (track.kind === 'vide') {
    let first = 0;
    for (let i = 0; i < track.count; i++) if ((!track.keys || track.keys.has(i)) && track.seconds(i) <= from + 0.0005) first = i;
    // Pictures that belong to before the first one cannot be shown without what is cut off.
    for (let i = first; i < track.count; i++) if (track.show[i] >= track.show[first] && track.seconds(i) < to - 0.0005) list.push(i);
    // Between the kept ones, others can still need a picture that is shown later.
    if (!list.length) return list;
    const last = list[list.length - 1];
    const all = [];
    for (let i = first; i <= last; i++) if (track.show[i] >= track.show[first]) all.push(i);
    return all;
  }
  let first = -1;
  for (let i = 0; i < track.count; i++) {
    if (track.seconds(i) >= to) break;
    if (track.seconds(i) + track.lasts[i] / track.scale > from + 0.0005) { if (first < 0) first = i; list.push(i); }
  }
  return list;
}

// How long a video is, in seconds
function videoLength({ video }) {
  const last = (i) => video.seconds(i) + video.lasts[i] / video.scale;
  return Math.max(last(video.count - 1), ...[...video.show.keys()].slice(-20).map(last));
}

// `turn` is how many quarters to the right. With another `speed`, only the clock changes. The old sound does not go with that:
// give a new one with `sound`: { frames, rate, channels, skip }, an MP3. `alone` is for only the sound of a video.
function trimmed(index, from, to, { turn = 0, speed = 1, sound = null, alone = false } = {}) {
  const { view, file, scale } = index;
  const plans = index.tracks.map((track) => ({ track, kept: keptOf(track, from, to), places: [] })).filter((x) => x.kept.length);
  if (!alone && !plans.some((x) => x.track.kind === 'vide')) throw cannotTrim('nothing left');
  // Groups of samples that lie together, in the order of the file
  const groups = [];
  for (const plan of plans) {
    const { track, kept } = plan;
    let group = null;
    for (const i of kept) {
      if (!group || group.chunk !== track.chunkOf[i] || group.end !== track.offsets[i] || group.look !== track.looks[i]) {
        group = { plan, first: i, chunk: track.chunkOf[i], look: track.looks[i], start: track.offsets[i], end: track.offsets[i], many: 0 };
        groups.push(group);
        plan.places.push(group);
      }
      group.end += track.sizes[i];
      group.many++;
    }
  }
  groups.sort((a, b) => a.start - b.start);
  let dataSize = 0;
  const pieces = [];
  // About a second of the new sound at a time, next to the pictures that it belongs to
  const waiting = sound ? inChunks(sound) : [];
  const chunks = [...waiting];
  const addSound = (until) => {
    while (waiting.length && waiting[0].at <= until) {
      const x = waiting.shift();
      x.to = dataSize;
      dataSize += x.bytes.length;
      pieces.push(x.bytes);
    }
  };
  for (const g of groups) {
    if (g.plan.track.kind === 'vide') addSound((g.plan.track.seconds(g.first) - from) / speed);
    g.to = dataSize;
    dataSize += g.end - g.start;
    if (g.end > file.size) throw cannotTrim('broken');
    const last = pieces[pieces.length - 1];
    if (Array.isArray(last) && last[1] === g.start) last[1] = g.end; else pieces.push([g.start, g.end]);
  }
  addSound(Infinity);
  const long = (to - from) / speed;
  const wide = dataSize > 4000000000;
  const dataHead = wide ? 16 : 8;
  const build = (base) => {
    const traks = plans.map(({ track, kept, places }) => {
      const first = kept[0];
      const trak = [...boxesIn(view, track.trak.body, track.trak.end)];
      const mdia = [...boxesIn(view, ...(({ body, end }) => [body, end])(childOf(view, track.trak, 'mdia')))];
      const steps = kept.map((i, k) => (k + 1 < kept.length ? track.decode[kept[k + 1]] - track.decode[i] : track.lasts[i]));
      const shifts = kept.map((i) => track.show[i] - track.decode[i]);
      const length = steps.reduce((a, b) => a + b, 0);
      // The moment "from", counted from the first decoded sample that is kept
      const starts = Math.round((from - track.seconds(first)) * track.scale + track.show[first] - track.decode[first]);
      const edits = [];
      if (starts < 0) edits.push([Math.round(-starts / track.scale / speed * scale), 0xffffffff]);
      edits.push([Math.round((long + Math.min(0, starts) / track.scale / speed) * scale), Math.max(0, starts)]);
      const stsc = [];
      places.forEach((g, k) => {
        const last = stsc[stsc.length - 1];
        if (!last || last[1] !== g.many || last[2] !== g.look) stsc.push([k + 1, g.many, g.look]);
      });
      const at = places.map((g) => base + dataHead + g.to);
      const tables = [oldBox(view, track.stsd), newBox('stts', u32(0, ...counted(inRuns(steps))))];
      if (shifts.some(Boolean)) tables.push(newBox('ctts', u32(shifts.some((x) => x < 0) ? 0x01000000 : 0, ...counted(inRuns(shifts)))));
      if (track.keys) {
        const keys = kept.flatMap((i, k) => (track.keys.has(i) ? [k + 1] : []));
        tables.push(newBox('stss', u32(0, keys.length, ...keys)));
      }
      tables.push(newBox('stsc', u32(0, stsc.length, ...stsc.flat())));
      tables.push(joinBox('stsz', [0, 0, kept.length], kept.map((i) => track.sizes[i])));
      tables.push(wide ? newBox('co64', u32(0, at.length, ...at.flatMap((x) => [Math.floor(x / 4294967296), x % 4294967296]))) : joinBox('stco', [0, at.length], at));
      const minf = [...boxesIn(view, track.minf.body, track.minf.end)].map((x) => (x.type === 'stbl' ? newBox('stbl', ...tables) : oldBox(view, x)));
      const parts = trak.flatMap((x) => {
        if (x.type === 'tkhd') return [turned(withLength(view, x, 20, 28, long * scale), x, track.kind === 'vide' ? turn : 0), newBox('edts', newBox('elst', u32(0, edits.length, ...edits.flatMap(([a, b]) => [a, b, 0x00010000]))))];
        if (x.type === 'mdia') return [newBox('mdia', ...mdia.filter((y) => ['mdhd', 'hdlr', 'minf'].includes(y.type)).map((y) => (y.type === 'mdhd' ? withClock(withLength(view, y, 16, 24, length), y, track.scale * speed) : y.type === 'minf' ? newBox('minf', ...minf) : oldBox(view, y))))];
        return ['tapt'].includes(x.type) ? [oldBox(view, x)] : [];
      });
      return newBox('trak', ...parts);
    });
    if (sound) traks.push(soundTrack(sound, chunks, base + dataHead, long * scale, wide));
    return newBox('moov', withLength(view, index.mvhd, 16, 24, long * scale), ...traks);
  };
  const before = index.ftyp ? index.ftyp.size : 0;
  const size = build(0).length; // it has the same length whatever the places are
  const moov = build(before + size);
  const head = wide ? joinBytes([u32(1), Uint8Array.from('mdat', (c) => c.charCodeAt(0)), u32(Math.floor((dataSize + 16) / 4294967296), (dataSize + 16) % 4294967296)]) : joinBytes([u32(dataSize + 8), Uint8Array.from('mdat', (c) => c.charCodeAt(0))]);
  return new Blob([...(index.ftyp ? [index.ftyp] : []), moov, head, ...pieces.map((x) => (Array.isArray(x) ? file.slice(...x) : x))], { type: file.type || 'video/mp4' });
}

function inChunks({ frames, rate }) {
  const many = Math.max(1, Math.round(rate / MP3_FRAME));
  const out = [];
  for (let i = 0; i < frames.length; i += many) {
    const part = frames.slice(i, i + many);
    out.push({ at: i * MP3_FRAME / rate, many: part.length, bytes: joinBytes(part), to: 0 });
  }
  return out;
}

const MP3_FRAME = 1152;                     // samples in a part of an MP3

// A track with an MP3 in it. Videos may hold one, and players know it since the first MP4.
function soundTrack({ frames, rate, channels, skip }, chunks, base, length, wide) {
  const all = frames.length * MP3_FRAME;
  const word = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  const speed = Math.round(frames.reduce((n, x) => n + x.length, 0) * 8 * rate / all);
  const about = Uint8Array.from([0, 0, 0, 0, 3, 21, 0, 0, 0, 4, 13, 0x6B, 0x15, 0, 6, 0, ...u32(speed, speed), 6, 1, 2]);
  const stsd = newBox('stsd', u32(0, 1), newBox('mp4a', u32(0, 1, 0, 0, channels * 65536 + 16, 0, rate * 65536), newBox('esds', about)));
  const runs = [];
  chunks.forEach((x, i) => { if (!runs.length || runs[runs.length - 1][1] !== x.many) runs.push([i + 1, x.many, 1]); });
  const at = chunks.map((x) => base + x.to);
  const stbl = newBox('stbl', stsd, newBox('stts', u32(0, 1, frames.length, MP3_FRAME)), newBox('stsc', u32(0, runs.length, ...runs.flat())),
    joinBox('stsz', [0, 0, frames.length], frames.map((x) => x.length)),
    wide ? newBox('co64', u32(0, at.length, ...at.flatMap((x) => [Math.floor(x / 4294967296), x % 4294967296]))) : joinBox('stco', [0, at.length], at));
  return newBox('trak',
    newBox('tkhd', u32(3, 0, 0, 0x7F, 0, Math.round(length), 0, 0, 1, 0x01000000, 0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000, 0, 0)),
    newBox('edts', newBox('elst', u32(0, 1, Math.round(length), skip, 0x00010000))),
    newBox('mdia', newBox('mdhd', u32(0, 0, 0, rate, all, 0x55C40000)), newBox('hdlr', u32(0, 0), word('soun'), u32(0, 0, 0), word('Sound\0')),
      newBox('minf', newBox('smhd', u32(0, 0)), newBox('dinf', newBox('dref', u32(0, 1), newBox('url ', u32(1)))), stbl)));
}

const counted = (runs) => [runs.length, ...runs.flatMap(([many, x]) => [many, x >>> 0])];

// Long lists are too many arguments for one call.
function joinBox(type, start, list) {
  const v = new DataView(new ArrayBuffer((start.length + list.length) * 4));
  start.forEach((x, i) => v.setUint32(i * 4, x));
  list.forEach((x, i) => v.setUint32((start.length + i) * 4, x));
  return newBox(type, new Uint8Array(v.buffer));
}

// About how large a piece will be, while the ends are being moved.
function trimmedSize(index, from, to) {
  return index.tracks.reduce((sum, track) => sum + keptOf(track, from, to).reduce((n, i) => n + track.sizes[i], 0), 0);
}
