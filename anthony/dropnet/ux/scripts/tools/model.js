/*
  Copyright (C) Alexander Iurovetski 2026
  All rights reserved under MIT license (see LICENSE file)
*/

// Looking at 3D models (.stl, .obj, .glb, .gltf, .3mf), turning them over and changing their size. Every kind is read
// into plain triangles. Saving puts the new size and side into the file itself, so colors, parts and names stay.

'use strict';

fileTools.model = (() => {
  const MOST = 4000000;                     // triangles
  const UNITS = { micron: 0.001, millimeter: 1, centimeter: 10, inch: 25.4, foot: 304.8, meter: 1000 };
  const LOOKS = [['', 'As it is'], ['#e8e4dc', 'White'], ['#8d99ae', 'Gray'], ['#ff8a3d', 'Orange'], ['#ffd54a', 'Yellow'], ['#57c785', 'Green'], ['#4da3ff', 'Blue'], ['#a07bff', 'Purple'], ['#ff6f91', 'Pink']];
  let kind = '';
  let own = null;                           // { parts: [{ pos, nor, col, uv, paint, pic }], tall: 'y' or 'z', mm, box, many, … }
  let st = { size: 100, side: [1, 0, 0, 0, 1, 0, 0, 0, 1] }; // side: how it was turned over, as rows
  let gl = null;
  let look = null;                          // { turn, tip, near, x, y }
  let lines = false;
  let spins = false;
  let paint = 0;
  let asked = 0;
  let speed = [0, 0];
  const fingers = new Map();
  const history = new ToolHistory(() => st, (x) => { st = x; place(); draw(); });

  /* NUMBERS: 3 x 3 as rows, 4 x 4 as columns like in the files */

  const mul3 = (a, b) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]));
  const mul4 = (a, b) => Array.from({ length: 16 }, (_, i) => { const [c, r] = [i >> 2, i & 3]; return a[r] * b[c * 4] + a[r + 4] * b[c * 4 + 1] + a[r + 8] * b[c * 4 + 2] + a[r + 12] * b[c * 4 + 3]; });
  const ONE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const UP = { y: [1, 0, 0, 0, 1, 0, 0, 0, 1], z: [1, 0, 0, 0, 0, 1, 0, -1, 0] }; // from the file to the screen, where up is y
  const back3 = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
  const same = (m) => m.every((x, i) => Math.abs(x - (i % 4 ? 0 : 1)) < 1e-6);
  const hex = (s) => [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16) / 255);

  function boxOf(parts, side = null) {
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const { pos } of parts) {
      for (let i = 0; i < pos.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          const v = side ? side[k * 3] * pos[i] + side[k * 3 + 1] * pos[i + 1] + side[k * 3 + 2] * pos[i + 2] : pos[i + k];
          if (v < lo[k]) lo[k] = v;
          if (v > hi[k]) hi[k] = v;
        }
      }
    }
    return { lo, hi };
  }

  // One direction for each triangle
  function flat(pos) {
    const nor = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 9) {
      const [ax, ay, az] = [pos[i + 3] - pos[i], pos[i + 4] - pos[i + 1], pos[i + 5] - pos[i + 2]];
      const [bx, by, bz] = [pos[i + 6] - pos[i], pos[i + 7] - pos[i + 1], pos[i + 8] - pos[i + 2]];
      const n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      const l = Math.hypot(...n) || 1;
      for (let k = 0; k < 9; k++) nor[i + k] = n[k % 3] / l;
    }
    return nor;
  }

  const tooMany = (n) => { if (n > MOST) throw cannotOpen('This model has too many parts to open here'); };

  /* STL */

  function readStl(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const n = bytes.length > 84 ? v.getUint32(80, true) : 0;
    if (n && 84 + n * 50 <= bytes.length + 2) {
      tooMany(n);
      const pos = new Float32Array(n * 9);
      for (let i = 0; i < n; i++) for (let k = 0; k < 9; k++) pos[i * 9 + k] = v.getFloat32(84 + i * 50 + 12 + k * 4, true);
      return { parts: [{ pos }], tall: 'z', mm: 1 };
    }
    const words = new TextDecoder().decode(bytes);
    if (!/^\s*solid/i.test(words)) throw new Error('no STL');
    const list = [];
    for (const m of words.matchAll(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)) list.push(+m[1], +m[2], +m[3]);
    if (!list.length || list.length % 9 || !list.every(Number.isFinite)) throw new Error('no STL');
    tooMany(list.length / 9);
    return { parts: [{ pos: new Float32Array(list) }], tall: 'z', mm: 1 };
  }

  function writeStl(at) {
    const n = own.many;
    const out = new DataView(new ArrayBuffer(84 + n * 50));
    out.setUint32(80, n, true);
    let p = 84;
    for (const { pos } of own.parts) {
      const to = new Float32Array(pos.length);
      for (let i = 0; i < pos.length; i += 3) to.set(at(pos[i], pos[i + 1], pos[i + 2]), i);
      const nor = flat(to);
      for (let i = 0; i < to.length; i += 9) {
        for (let k = 0; k < 3; k++) out.setFloat32(p + k * 4, nor[i + k], true);
        for (let k = 0; k < 9; k++) out.setFloat32(p + 12 + k * 4, to[i + k], true);
        p += 50;
      }
    }
    return [out.buffer, 'model/stl'];
  }

  /* OBJ */

  function readObj(bytes) {
    const words = new TextDecoder().decode(bytes);
    const [v, vn, vc] = [[], [], []];
    const [pos, nor, col] = [[], [], []];
    let all = true;                         // every corner has its direction
    let colors = false;
    for (const line of words.replace(/\\\r?\n/g, ' ').split('\n')) {
      const x = line.trim().split(/\s+/);
      if (x[0] === 'v') { v.push(+x[1], +x[2], +x[3]); if (x.length >= 7) { colors = true; vc[v.length / 3 - 1] = [+x[4], +x[5], +x[6]]; } } else if (x[0] === 'vn') vn.push(+x[1], +x[2], +x[3]);
      else if (x[0] === 'f') {
        const corners = x.slice(1).map((c) => { const [a, , n] = c.split('/'); return [a < 0 ? v.length / 3 + Number(a) : a - 1, n ? (n < 0 ? vn.length / 3 + Number(n) : n - 1) : -1]; });
        for (let i = 2; i < corners.length; i++) {
          for (const [a, n] of [corners[0], corners[i - 1], corners[i]]) {
            if (!(a >= 0 && a * 3 < v.length)) throw new Error('broken OBJ');
            pos.push(v[a * 3], v[a * 3 + 1], v[a * 3 + 2]);
            if (n >= 0 && n * 3 < vn.length) nor.push(vn[n * 3], vn[n * 3 + 1], vn[n * 3 + 2]); else all = false;
            col.push(...(vc[a] || [0.8, 0.8, 0.8]));
          }
        }
        if (pos.length / 9 > MOST) tooMany(Infinity);
      }
    }
    if (!pos.length) throw new Error('no OBJ');
    return { parts: [{ pos: new Float32Array(pos), nor: all ? new Float32Array(nor) : null, col: colors ? new Float32Array(col) : null }], tall: 'y', mm: 0, words };
  }

  // Only the lines with places and directions are written anew.
  function writeObj(at, turn) {
    const say = (x) => String(Number(x.toFixed(6)));
    const out = own.words.replace(/^([ \t]*)(vn?)[ \t]+([^\r\n]+)/gm, (_, gap, name, rest) => {
      const x = rest.trim().split(/\s+/);
      const to = (name === 'v' ? at : turn)(+x[0], +x[1], +x[2]);
      return `${gap}${name} ${[...to.map(say), ...x.slice(3)].join(' ')}`;
    });
    return [out, 'model/obj'];
  }

  /* GLB and glTF */

  async function readGltf(bytes) {
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let json = null;
    let bin = null;
    if (v.byteLength > 20 && v.getUint32(0, true) === 0x46546C67) {
      for (let p = 12; p + 8 <= bytes.length;) {
        const size = v.getUint32(p, true);
        const type = v.getUint32(p + 4, true);
        const body = bytes.subarray(p + 8, p + 8 + size);
        if (type === 0x4E4F534A) json = JSON.parse(new TextDecoder().decode(body)); else if (type === 0x004E4942 && !bin) bin = body;
        p += 8 + size + (4 - size % 4) % 4;
      }
    } else json = JSON.parse(new TextDecoder().decode(bytes));
    if (!json || !json.meshes) throw new Error('no model');
    const needs = json.extensionsRequired || [];
    if (needs.some((x) => /draco|meshopt/i.test(x))) throw cannotOpen('This model is packed in a way that cannot be opened here');
    const data = (uri) => { if (!/^data:/.test(uri)) throw cannotOpen('This model needs other files that are not here'); const s = atob(uri.slice(uri.indexOf(',') + 1)); return Uint8Array.from(s, (c) => c.charCodeAt(0)); };
    const buffers = (json.buffers || []).map((x, i) => (x.uri ? data(x.uri) : i === 0 ? bin : null));
    const view = (i) => { const x = json.bufferViews[i]; return buffers[x.buffer].subarray(x.byteOffset || 0, (x.byteOffset || 0) + x.byteLength); };

    const KINDS = { 5120: ['getInt8', 1, 127], 5121: ['getUint8', 1, 255], 5122: ['getInt16', 2, 32767], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 1], 5126: ['getFloat32', 4, 1] };
    const SIZES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
    const numbers = (i) => {
      const a = json.accessors[i];
      const [get, size, whole] = KINDS[a.componentType];
      const wide = SIZES[a.type];
      const out = new (a.componentType === 5125 ? Float64Array : Float32Array)(a.count * wide);
      if (a.bufferView !== undefined) {
        const body = view(a.bufferView);
        const from = new DataView(body.buffer, body.byteOffset, body.byteLength);
        const step = json.bufferViews[a.bufferView].byteStride || size * wide;
        for (let k = 0; k < a.count; k++) for (let c = 0; c < wide; c++) { const x = from[get]((a.byteOffset || 0) + k * step + c * size, true); out[k * wide + c] = a.normalized ? Math.max(-1, x / whole) : x; }
      }
      if (a.sparse) {
        const read = (bv, off, type, n) => { const body = view(bv); const from = new DataView(body.buffer, body.byteOffset, body.byteLength); return Array.from({ length: n }, (_, k) => from[KINDS[type][0]]((off || 0) + k * KINDS[type][1], true)); };
        const { count, indices, values } = a.sparse;
        const where = read(indices.bufferView, indices.byteOffset, indices.componentType, count);
        const what = read(values.bufferView, values.byteOffset, a.componentType, count * wide);
        where.forEach((w, k) => { for (let c = 0; c < wide; c++) out[w * wide + c] = what[k * wide + c]; });
      }
      return { list: out, wide, count: a.count };
    };

    const local = (x) => {
      if (x.matrix) return x.matrix;
      const [tx, ty, tz] = x.translation || [0, 0, 0];
      const [qx, qy, qz, qw] = x.rotation || [0, 0, 0, 1];
      const [sx, sy, sz] = x.scale || [1, 1, 1];
      return [(1 - 2 * (qy * qy + qz * qz)) * sx, 2 * (qx * qy + qz * qw) * sx, 2 * (qx * qz - qy * qw) * sx, 0, 2 * (qx * qy - qz * qw) * sy, (1 - 2 * (qx * qx + qz * qz)) * sy, 2 * (qy * qz + qx * qw) * sy, 0, 2 * (qx * qz + qy * qw) * sz, 2 * (qy * qz - qx * qw) * sz, (1 - 2 * (qx * qx + qy * qy)) * sz, 0, tx, ty, tz, 1];
    };
    const nodes = json.nodes || [];
    const scene = (json.scenes || [])[json.scene || 0];
    const roots = scene ? scene.nodes || [] : nodes.map((_, i) => i);
    const world = {};
    const walk = (i, m, deep) => { if (world[i] || deep > 200 || !nodes[i]) return; world[i] = mul4(m, local(nodes[i])); for (const c of nodes[i].children || []) walk(c, world[i], deep + 1); };
    for (const i of roots) walk(i, ONE, 0);

    const pics = {};
    const pic = async (i) => {
      const t_ = (json.textures || [])[i];
      const n = t_ && (t_.source ?? t_.extensions?.EXT_texture_webp?.source);
      const x = (json.images || [])[n];
      if (!x) return null;
      if (pics[n] === undefined) pics[n] = createImageBitmap(new Blob([x.uri ? data(x.uri) : view(x.bufferView)], { type: x.mimeType || '' }), { colorSpaceConversion: 'none' }).catch(() => null);
      return pics[n];
    };

    const parts = [];
    let many = 0;
    for (const [i, m] of Object.entries(world)) {
      const node = nodes[i];
      const mesh = json.meshes[node.mesh];
      if (!mesh) continue;
      // A figure with bones stands the way its bones are.
      const skin = node.skin === undefined ? null : json.skins[node.skin];
      const binds = skin && skin.inverseBindMatrices !== undefined ? numbers(skin.inverseBindMatrices).list : null;
      const bones = skin && skin.joints.map((j, k) => mul4(world[j] || ONE, binds ? Array.from(binds.subarray(k * 16, k * 16 + 16)) : ONE));
      for (const p of mesh.primitives) {
        const mode = p.mode ?? 4;
        if (mode < 4 || p.attributes.POSITION === undefined) continue;
        const from = numbers(p.attributes.POSITION);
        const nor = p.attributes.NORMAL === undefined ? null : numbers(p.attributes.NORMAL);
        const col = p.attributes.COLOR_0 === undefined ? null : numbers(p.attributes.COLOR_0);
        const mat = (json.materials || [])[p.material] || {};
        const base = mat.pbrMetallicRoughness || {};
        const old = mat.extensions?.KHR_materials_pbrSpecularGlossiness || {};
        const tex = base.baseColorTexture || old.diffuseTexture;
        const uv = tex && p.attributes['TEXCOORD_' + (tex.texCoord || 0)] !== undefined ? numbers(p.attributes['TEXCOORD_' + (tex.texCoord || 0)]) : null;
        const joints = bones && p.attributes.JOINTS_0 !== undefined ? numbers(p.attributes.JOINTS_0).list : null;
        const weights = joints ? numbers(p.attributes.WEIGHTS_0).list : null;
        let order = p.indices === undefined ? Array.from({ length: from.count }, (_, k) => k) : numbers(p.indices).list;
        if (mode > 4) { const list = []; for (let k = 2; k < order.length; k++) list.push(...(mode === 6 ? [order[0], order[k - 1], order[k]] : k % 2 ? [order[k - 1], order[k - 2], order[k]] : [order[k - 2], order[k - 1], order[k]])); order = list; }
        const n = order.length - order.length % 3;
        many += n / 3;
        tooMany(many);
        const part = { pos: new Float32Array(n * 3), nor: nor && new Float32Array(n * 3), col: col && new Float32Array(n * 3), uv: uv && new Float32Array(n * 2), paint: base.baseColorFactor || old.diffuseFactor || [1, 1, 1, 1], pic: uv ? await pic(tex.index) : null, wrap: uv ? (json.samplers || [])[(json.textures[tex.index] || {}).sampler] || {} : {}, clear: mat.alphaMode === 'BLEND', cut: mat.alphaMode === 'MASK' ? mat.alphaCutoff ?? 0.5 : 0, linear: true };
        for (let k = 0; k < n; k++) {
          const a = order[k];
          let to = m;
          if (joints) {
            to = Array(16).fill(0);
            for (let b = 0; b < 4; b++) { const w = weights[a * 4 + b]; const bone = bones[joints[a * 4 + b]]; if (w && bone) for (let c = 0; c < 16; c++) to[c] += bone[c] * w; }
          }
          const put = (x, out, w) => {
            const [X, Y, Z] = [x[a * 3], x[a * 3 + 1], x[a * 3 + 2]];
            out[k * 3] = to[0] * X + to[4] * Y + to[8] * Z + to[12] * w;
            out[k * 3 + 1] = to[1] * X + to[5] * Y + to[9] * Z + to[13] * w;
            out[k * 3 + 2] = to[2] * X + to[6] * Y + to[10] * Z + to[14] * w;
          };
          put(from.list, part.pos, 1);
          if (nor) put(nor.list, part.nor, 0);
          if (col) for (let c = 0; c < 3; c++) part.col[k * 3 + c] = col.list[a * col.wide + c];
          if (uv) for (let c = 0; c < 2; c++) part.uv[k * 2 + c] = uv.list[a * 2 + c];
        }
        parts.push(part);
      }
    }
    if (!parts.length) throw new Error('no model');
    return { parts, tall: 'y', mm: 1000, json, bin };
  }

  // Everything gets one holder, and that one is turned and sized.
  function writeGltf(at) {
    const json = structuredClone(own.json);
    const o = at(0, 0, 0);
    const cols = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((c) => c.map((x, i) => x - o[i]));
    json.nodes = json.nodes || [];
    if (!json.scenes || !json.scenes.length) { const kids_ = new Set(json.nodes.flatMap((x) => x.children || [])); json.scenes = [{ nodes: json.nodes.map((_, i) => i).filter((i) => !kids_.has(i)) }]; json.scene = 0; }
    const scene = json.scenes[json.scene || 0];
    json.nodes.push({ name: 'DropNet', matrix: [...cols[0], 0, ...cols[1], 0, ...cols[2], 0, ...o, 1], children: scene.nodes || [] });
    scene.nodes = [json.nodes.length - 1];
    if (kind === 'gltf') return [JSON.stringify(json), 'model/gltf+json'];
    const pad = (x, fill) => { const out = new Uint8Array(Math.ceil(x.length / 4) * 4).fill(fill); out.set(x); return out; };
    const words = pad(new TextEncoder().encode(JSON.stringify(json)), 32);
    const body = own.bin ? pad(own.bin, 0) : null;
    const head = new DataView(new ArrayBuffer(20));
    [0x46546C67, 2, 20 + words.length + (body ? 8 + body.length : 0), words.length, 0x4E4F534A].forEach((x, i) => head.setUint32(i * 4, x, true));
    const list = [head.buffer, words];
    if (body) { const h = new DataView(new ArrayBuffer(8)); h.setUint32(0, body.length, true); h.setUint32(4, 0x004E4942, true); list.push(h.buffer, body); }
    return [new Blob(list), 'model/gltf-binary'];
  }

  /* 3MF: a ZIP with triangles in XML. Its places are rows: (x y z 1) times twelve numbers. */

  const twelve = (s) => { const x = (s || '').trim().split(/\s+/).map(Number); return x.length === 12 && x.every(Number.isFinite) ? [x[0], x[1], x[2], 0, x[3], x[4], x[5], 0, x[6], x[7], x[8], 0, x[9], x[10], x[11], 1] : ONE; };

  async function read3mf(file) {
    const zip = await openZip(file);
    const main = Object.values(await relsOf(zip, '')).find((x) => x.type === '3dmodel');
    const path = main ? main.path : zip.entries.map((x) => x.path).find((x) => /\.model$/i.test(x));
    const docs = {};
    const load = async (p) => { const key = p.replace(/^\//, ''); if (!docs[key]) docs[key] = await zip.xml(key, 400 * 1024 * 1024); return docs[key]; };
    const doc = path && await load(path);
    if (!doc) throw new Error('no 3MF');
    const all = (el, name) => [...el.getElementsByTagNameNS('*', name)];
    const other = (el, name) => { const a = [...el.attributes].find((x) => x.localName === name); return a ? a.value : ''; };
    const parts = [];
    let many = 0;
    const colorsOf = (d) => { const out = {}; for (const x of [...all(d, 'basematerials'), ...all(d, 'colorgroup')]) out[x.getAttribute('id')] = [...x.children].map((y) => hex((y.getAttribute('displaycolor') || y.getAttribute('color') || '#cccccc').padEnd(7, 'c'))); return out; };
    const add = async (where, id, m, deep) => {
      const d = await load(where);
      const el = d && all(d, 'object').find((x) => x.getAttribute('id') === id);
      if (!el || deep > 20) return;
      const mesh = xmlKid(el, 'mesh');
      for (const c of all(el, 'component')) await add(other(c, 'path') || where, c.getAttribute('objectid'), mul4(m, twelve(c.getAttribute('transform'))), deep + 1);
      if (!mesh) return;
      const v = [...xmlKid(mesh, 'vertices').children].map((x) => ['x', 'y', 'z'].map((k) => Number(x.getAttribute(k))));
      const t_ = [...xmlKid(mesh, 'triangles').children].filter((x) => x.localName === 'triangle');
      many += t_.length;
      tooMany(many);
      const paints = d.paints = d.paints || colorsOf(d);
      const pos = new Float32Array(t_.length * 9);
      const col = new Float32Array(t_.length * 9).fill(0.8);
      let has = false;
      t_.forEach((x, i) => {
        const group = paints[x.getAttribute('pid') || el.getAttribute('pid')];
        ['v1', 'v2', 'v3'].forEach((k, j) => {
          const p = v[Number(x.getAttribute(k))];
          if (!p) throw new Error('broken 3MF');
          for (let r = 0; r < 3; r++) pos[i * 9 + j * 3 + r] = m[r] * p[0] + m[r + 4] * p[1] + m[r + 8] * p[2] + m[r + 12];
          const c = group && (group[Number(x.getAttribute('p' + (j + 1)) ?? x.getAttribute('p1') ?? el.getAttribute('pindex') ?? 0)] || group[0]);
          if (c) { has = true; col.set(c, i * 9 + j * 3); }
        });
      });
      if (pos.length) parts.push({ pos, col: has ? col : null });
    };
    for (const x of all(doc, 'item')) await add(other(x, 'path') || path, x.getAttribute('objectid'), twelve(x.getAttribute('transform')), 0);
    if (!parts.length) throw new Error('no 3MF');
    return { parts, tall: 'z', mm: UNITS[doc.documentElement.getAttribute('unit') || 'millimeter'] || 1, zip, doc, path };
  }

  async function write3mf(at) {
    const doc = own.doc.cloneNode(true);
    const o = at(0, 0, 0);
    const [a, b, c] = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((x) => x.map((y, i) => y - o[i]));
    const m = [...a, 0, ...b, 0, ...c, 0, ...o, 1];
    for (const x of doc.getElementsByTagNameNS('*', 'item')) { const to = mul4(m, twelve(x.getAttribute('transform'))); x.setAttribute('transform', [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14].map((i) => String(Number(to[i].toFixed(6)))).join(' ')); }
    const type = 'model/3mf';
    return [await packZip(own.zip, own.zip.entries.map((entry) => (entry.path.toLowerCase() === own.path.toLowerCase() ? { path: entry.path, file: xmlFile(doc, '3dmodel.model') } : { path: entry.path, entry })), type), type];
  }

  /* WHERE IT STANDS */

  // From the file to the same file with its new side and size. It stands as high above the ground as before.
  function mover() {
    const k = st.size / 100;
    const r = st.side;
    const up = own.tall === 'z' ? 2 : 1;
    const turned = !same([...r.slice(0, 3), 0, ...r.slice(3, 6), 0, ...r.slice(6), 0, 0, 0, 0, 1]);
    const off = [0, 0, 0];
    if (turned) {
      const now = boxOf(own.parts, r);
      for (let i = 0; i < 3; i++) off[i] = i === up ? own.box.lo[i] - now.lo[i] : (own.box.lo[i] + own.box.hi[i] - now.lo[i] - now.hi[i]) / 2;
    }
    const turn = (x, y, z) => [0, 1, 2].map((i) => r[i * 3] * x + r[i * 3 + 1] * y + r[i * 3 + 2] * z);
    return { turn, at: (x, y, z) => turn(x, y, z).map((v, i) => (v + off[i]) * k) };
  }

  function place() {
    const side = mul3(UP[own.tall], st.side);
    const box = boxOf(own.parts, side);
    own.now = { side, box, mid: box.lo.map((x, i) => (x + box.hi[i]) / 2), far: Math.hypot(...box.hi.map((x, i) => x - box.lo[i])) / 2 || 1 };
    sayBox();
  }

  function sayBox() {
    const el = $('md-box');
    if (!el) return;
    const k = st.size / 100;
    const size = own.now.box.hi.map((x, i) => (x - own.now.box.lo[i]) * k);
    const show = ([w, h, d]) => {
      const most = Math.max(w, h, d) * (own.mm || 1);
      const [by, unit] = !own.mm ? [1, ''] : most >= 1000 ? [0.001, ' m'] : most >= 100 && own.mm === 1000 ? [0.1, ' cm'] : [1, ' mm'];
      return [w, d, h].map((x) => Number((x * (own.mm || 1) * by).toPrecision(3)).toLocaleString(I18N.current)).join(' \u00d7 ') + unit;
    };
    el.textContent = show(size);
    setRange($('md-size'), st.size);
    $('md-much').textContent = Math.round(st.size) + '%';
  }

  /* DRAWING */

  const VERTEX = `#version 300 es
    in vec3 pos; in vec3 nor; in vec3 col; in vec2 uv;
    uniform mat4 view; uniform mat3 side; uniform mat3 turn; uniform vec3 mid;
    out vec3 n; out vec3 c; out vec2 t; out vec3 edge;
    void main() {
      gl_Position = view * vec4(side * pos - mid, 1.0);
      n = turn * side * nor; c = col; t = uv;
      int k = gl_VertexID % 3; edge = vec3(k == 0, k == 1, k == 2);
    }`;
  const COLOR = `#version 300 es
    precision highp float;
    in vec3 n; in vec3 c; in vec2 t; in vec3 edge;
    uniform vec4 paint; uniform sampler2D pic; uniform float cut; uniform vec4 mode; // plain, lines, picture, straight numbers
    out vec4 to;
    void main() {
      vec4 base = paint * vec4(c, 1.0);
      if (mode.w > 0.5) base.rgb = pow(max(base.rgb, 0.0), vec3(1.0 / 2.2));
      if (mode.z > 0.5) { vec4 p = texture(pic, t); base = vec4(base.rgb * p.rgb, base.a * p.a); }
      if (base.a < cut || base.a < 0.004) discard;
      if (mode.x > 0.5) { to = base; return; }
      vec3 m = normalize(n); if (!gl_FrontFacing) m = -m;
      float front = max(dot(m, normalize(vec3(0.35, 0.6, 0.75))), 0.0);
      float back = max(dot(m, normalize(vec3(-0.7, 0.1, 0.3))), 0.0);
      float shine = pow(max(dot(m, normalize(vec3(0.2, 0.45, 1.0))), 0.0), 40.0);
      vec3 light = vec3(0.42) + 0.13 * (m.y * 0.5 + 0.5) + 0.54 * front + vec3(0.10, 0.12, 0.17) * back;
      vec3 rgb = base.rgb * light + 0.08 * shine + 0.07 * front * (1.0 - base.rgb);
      if (mode.y > 0.5) { vec3 d = fwidth(edge); vec3 e = smoothstep(d * 0.4, d * 1.5, edge); rgb = mix(vec3(0.07, 0.07, 0.14), rgb, 0.25 + 0.75 * min(min(e.x, e.y), e.z)); }
      to = vec4(rgb, base.a);
    }`;

  function start() {
    const canvas = $('md-canvas');
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) return false;
    const piece = (type, words) => { const s = gl.createShader(type); gl.shaderSource(s, words); gl.compileShader(s); return s; };
    const program = gl.createProgram();
    gl.attachShader(program, piece(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, piece(gl.FRAGMENT_SHADER, COLOR));
    ['pos', 'nor', 'col', 'uv'].forEach((x, i) => gl.bindAttribLocation(program, i, x));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl = null; return false; }
    gl.useProgram(program);
    own.at = Object.fromEntries(['view', 'side', 'turn', 'mid', 'paint', 'pic', 'cut', 'mode'].map((x) => [x, gl.getUniformLocation(program, x)]));
    const buffer = (list, i, wide) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, list, gl.STATIC_DRAW); gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, wide, gl.FLOAT, false, 0, 0); };
    const most = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    for (const p of own.parts) {
      p.vao = gl.createVertexArray();
      gl.bindVertexArray(p.vao);
      buffer(p.pos, 0, 3);
      buffer(p.nor || flat(p.pos), 1, 3);
      if (p.col) buffer(p.col, 2, 3);
      if (p.uv) buffer(p.uv, 3, 2);
      if (p.pic && Math.max(p.pic.width, p.pic.height) <= most) {
        p.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, p.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.pic);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, p.wrap.wrapS || gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, p.wrap.wrapT || gl.REPEAT);
      }
    }
    // The ground: lines that get lost at the edge
    const grid = [];
    const shade = [];
    for (let i = -10; i <= 10; i++) for (let k = -10; k < 10; k++) for (const [a, b] of [[[i, k], [i, k + 1]], [[k, i], [k + 1, i]]]) for (const [x, z] of [a, b]) { grid.push(x / 10, 0, z / 10); shade.push(Math.max(0, 1 - Math.hypot(x, z) / 10)); }
    own.grid = { vao: gl.createVertexArray(), many: grid.length / 3, shade };
    gl.bindVertexArray(own.grid.vao);
    buffer(new Float32Array(grid), 0, 3);
    own.grid.col = gl.createBuffer();
    gl.bindVertexArray(null);
    gl.enable(gl.DEPTH_TEST);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    return true;
  }

  const draw = () => { if (!asked) asked = requestAnimationFrame(frame); };
  let was = 0;

  function frame(now) {
    asked = 0;
    const canvas = $('md-canvas');
    if (!gl || !canvas || gl.isContextLost()) return;
    const step = Math.min(50, now - was || 16);
    was = now;
    if (!fingers.size) {
      if (spins && motionOn()) look.turn += step * 0.0006;
      look.turn += speed[0] * step;
      look.tip = Math.max(-1.55, Math.min(1.55, look.tip + speed[1] * step));
      speed = speed.map((x) => (Math.abs(x) < 0.00004 ? 0 : x * 0.94 ** (step / 16)));
      if (speed[0] || speed[1] || (spins && motionOn())) draw();
    }
    paintInto(canvas.width, canvas.height);
  }

  function paintInto(w, h) {
    gl.viewport(0, 0, w, h);
    const paper = own.paper;
    gl.clearColor(...paper, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const { side, mid, far, box } = own.now;
    const [a, b] = [look.turn, -look.tip];   // a positive tip looks from above
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    const turn = [ca, 0, -sa, sb * sa, cb, sb * ca, cb * sa, -sb, cb * ca]; // rows
    const open = 0.6;                       // how wide the eye sees
    const k = 1 / Math.tan(open / 2);
    const long = far / Math.sin(open / 2) * 1.08 * look.near * Math.max(1, h / w);
    const [n, f] = [Math.max(long * 0.01, long - far * 9), long + far * 12];
    const eye = [turn[0], turn[3], turn[6], 0, turn[1], turn[4], turn[7], 0, turn[2], turn[5], turn[8], 0, look.x * far, look.y * far, -long, 1];
    const lens = [k * h / w, 0, 0, 0, 0, k, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
    gl.uniformMatrix4fv(own.at.view, false, mul4(lens, eye));
    gl.uniformMatrix3fv(own.at.side, false, back3(side));
    gl.uniformMatrix3fv(own.at.turn, false, back3(turn));
    gl.uniform3fv(own.at.mid, mid);
    gl.uniform1i(own.at.pic, 0);
    for (const clear of [false, true]) {
      if (clear) { gl.enable(gl.BLEND); gl.depthMask(false); }
      for (const p of own.parts) {
        if (!!p.clear !== clear) continue;
        const own_ = paint > 0;
        gl.bindVertexArray(p.vao);
        if (!p.col || own_) gl.disableVertexAttribArray(2); else gl.enableVertexAttribArray(2);
        gl.vertexAttrib3f(2, 1, 1, 1);
        gl.uniform4fv(own.at.paint, own_ ? [...hex(LOOKS[paint][0]), 1] : p.paint || (p.col ? [1, 1, 1, 1] : [0.93, 0.62, 0.30, 1]));
        gl.uniform1f(own.at.cut, own_ ? 0 : p.cut || 0);
        const pic = p.tex && !own_;
        if (pic) gl.bindTexture(gl.TEXTURE_2D, p.tex);
        gl.uniform4f(own.at.mode, 0, lines ? 1 : 0, pic ? 1 : 0, p.linear && !own_ ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, p.pos.length / 3);
      }
    }
    gl.depthMask(true);
    if (toolSetting('model', 'ground')) {
      gl.enable(gl.BLEND);
      gl.bindVertexArray(own.grid.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, own.grid.col);
      if (!own.grid.done) { const ink = own.ink; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(own.grid.shade.flatMap((s) => paper.map((x, i) => x + (ink[i] - x) * s * 0.45))), gl.STATIC_DRAW); own.grid.done = true; }
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 0, 0);
      const wide = far * 2.4;
      gl.uniformMatrix3fv(own.at.side, false, [wide, 0, 0, 0, wide, 0, 0, 0, wide]);
      gl.uniform3fv(own.at.mid, [0, mid[1] - box.lo[1] + far * 0.002, 0]);
      gl.uniform4f(own.at.paint, 1, 1, 1, 1);
      gl.uniform1f(own.at.cut, 0);
      gl.uniform4f(own.at.mode, 1, 0, 0, 0);
      gl.drawArrays(gl.LINES, 0, own.grid.many);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  }

  function fit() {
    const canvas = $('md-canvas');
    if (!canvas) return;
    const box = $('md-view');
    const k = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.max(1, Math.round(box.clientWidth * k)), Math.max(1, Math.round(box.clientHeight * k))];
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    draw();
  }

  /* FINGERS */

  const home = () => { look = { turn: -0.6, tip: 0.42, near: 1, x: 0, y: 0 }; speed = [0, 0]; };
  const nearer = (by) => { look.near = Math.max(0.08, Math.min(5, look.near * by)); };

  function down(e) { $('md-canvas').setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, at: e.timeStamp }); speed = [0, 0]; }

  function move(e) {
    const one = fingers.get(e.pointerId);
    if (!one) return;
    const [dx, dy] = [e.clientX - one.x, e.clientY - one.y];
    const size = $('md-view').clientHeight || 1;
    if (fingers.size === 1 && !(e.shiftKey || e.buttons === 2 || e.buttons === 4)) {
      look.turn += dx * 0.009;
      look.tip = Math.max(-1.55, Math.min(1.55, look.tip + dy * 0.009));
      const t_ = Math.max(4, e.timeStamp - one.at);
      speed = [dx * 0.009 / t_, dy * 0.009 / t_];
    } else {
      const shift = (x, y) => { look.x += x / size * 2.1 * look.near; look.y -= y / size * 2.1 * look.near; };
      if (fingers.size === 1) shift(dx, dy);
      else {
        const other = [...fingers].find(([id]) => id !== e.pointerId)[1];
        const [a, b] = [Math.hypot(one.x - other.x, one.y - other.y), Math.hypot(e.clientX - other.x, e.clientY - other.y)];
        if (a > 10 && b > 10) nearer(a / b);
        shift(dx / 2, dy / 2);
      }
      speed = [0, 0];
    }
    Object.assign(one, { x: e.clientX, y: e.clientY, at: e.timeStamp });
    draw();
  }

  function up(e) {
    const one = fingers.get(e.pointerId);
    fingers.delete(e.pointerId);
    if (fingers.size || (one && e.timeStamp - one.at > 80) || !motionOn()) speed = [0, 0];
    draw();
  }

  /* CHANGING */

  function tip(way) {
    history.push();
    const turn = way === 'over' ? [1, 0, 0, 0, 0, -1, 0, 1, 0] : [0, -1, 0, 1, 0, 0, 0, 0, 1];
    const up_ = UP[own.tall];
    st = { ...st, side: mul3(mul3(back3(up_), mul3(turn, up_)), st.side).map((x) => Math.round(x)) };
    place();
    draw();
  }

  async function shoot() {
    const view = $('md-view');
    paintInto($('md-canvas').width, $('md-canvas').height);
    const made = await new Promise((done) => $('md-canvas').toBlob(done, 'image/png'));
    if (made && view.isConnected) saveCopy(made, tool.name.replace(/\.[^.]*$/, '') + '.png');
  }

  async function save() {
    const { at, turn } = mover();
    const [body, type] = await { stl: writeStl, obj: writeObj, glb: writeGltf, gltf: writeGltf, '3mf': write3mf }[kind](at, turn);
    return new File([body], 'file' + endingOf(tool.name), { type, lastModified: Date.now() });
  }

  return {
    history,
    settings: [{ key: 'ground', name: 'Show the ground', was: true }, { key: 'night', name: 'Dark background', was: false }],
    tour: [
      ['#md-view', 'Drag to turn it. Use two fingers to come closer or to move it.'],
      ['#md-size', 'Makes the model itself larger or smaller. Its new size stands above.'],
      ['[data-act="over"]', 'Lays the model on another side.'],
      ['[data-act="shoot"]', 'Saves a picture of what you see now.'],
    ],
    colors: () => playerColors({ h: 195, c: 0.12, h2: 60 }, 'light'),
    changed() { tint(); draw(); },

    async open(file, name) {
      kind = name.split('.').pop().toLowerCase();
      const bytes = kind === '3mf' ? null : new Uint8Array(await file.arrayBuffer());
      own = kind === 'stl' ? readStl(bytes) : kind === 'obj' ? readObj(bytes) : kind === '3mf' ? await read3mf(file) : await readGltf(bytes);
      own.many = own.parts.reduce((n, p) => n + p.pos.length / 9, 0);
      own.box = boxOf(own.parts);
      if (![...own.box.lo, ...own.box.hi].every(Number.isFinite)) throw new Error('broken model');
      st = { size: 100, side: [1, 0, 0, 0, 1, 0, 0, 0, 1] };
      paint = 0;
      lines = false;
      spins = false;
      home();
      fingers.clear();
      history.clear();
      place();
    },

    html: () => `<div class="tl-view is-model"><div class="md-view" id="md-view"><canvas id="md-canvas" role="img" tabindex="0" aria-label="${escapeHtml(tool.name)}"></canvas><b id="md-box" class="md-box" dir="ltr" role="status"></b><span class="md-many">${escapeHtml(t('Triangles'))}: ${own.many.toLocaleString(I18N.current)}</span></div></div>
      <div class="tl-side"><div class="tl-strip is-colors sd-inks" id="md-inks">${LOOKS.map(([c, name], i) => `<button type="button" data-paint="${i}" aria-label="${escapeHtml(t(name))}" title="${escapeHtml(t(name))}" ${c ? `style="background: ${c}"` : ''}>${c ? '' : tlIcon('none')}</button>`).join('')}</div>
      <div class="bk-way">${tlRange('md-size', 100, 'Size', 10, 300)}<b id="md-much" dir="ltr"></b></div>
      ${tlWords([['over', 'Tip over', 'tip'], ['aside', 'Tip sideways', 'aside'], ['home', 'Start view', 'reset']])}
      ${tlWords([['spin', 'Spin', 'spin'], ['lines', 'Lines', 'mesh'], ['shoot', 'Take a picture', 'pic']])}${tlFoot()}</div>`,

    mount() {
      tint();
      if (!start()) { toast(t('This device cannot show 3D models'), true); return; }
      const canvas = $('md-canvas');
      canvas.addEventListener('pointerdown', down);
      canvas.addEventListener('pointermove', move);
      for (const x of ['pointerup', 'pointercancel']) canvas.addEventListener(x, up);
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      canvas.addEventListener('wheel', (e) => { e.preventDefault(); nearer(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); draw(); }, { passive: false });
      canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
      canvas.addEventListener('webglcontextrestored', () => { if (own && start()) draw(); });
      sayBox();
      fit();
    },

    sync() { for (const x of $('tool').querySelectorAll('[data-paint]')) x.setAttribute('aria-pressed', Number(x.dataset.paint) === paint); },
    isOn: (act) => (act === 'spin' ? spins : act === 'lines' ? lines : undefined),
    click(act, btn) {
      if (btn.dataset.paint !== undefined) { paint = Number(btn.dataset.paint); draw(); return; }
      if (act === 'over' || act === 'aside') tip(act);
      if (act === 'home') { home(); draw(); }
      if (act === 'spin') { spins = !spins; was = 0; draw(); }
      if (act === 'lines') { lines = !lines; draw(); }
      if (act === 'shoot') shoot();
    },
    input(el) {
      if (el.id !== 'md-size') return;
      if (!this.slides) { history.push(); this.slides = true; }
      const v = Number(el.value);
      st = { ...st, size: Math.abs(v - 100) < 4 ? 100 : v };
      sayBox();
    },
    change(el) { if (el.id === 'md-size') this.slides = false; },
    key(e) {
      const by = { ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, -0.15], ArrowDown: [0, 0.15] }[e.key];
      if (by) { look.turn += by[0]; look.tip = Math.max(-1.55, Math.min(1.55, look.tip + by[1])); draw(); return true; }
      if (e.key === '+' || e.key === '=') { nearer(0.85); draw(); return true; }
      if (e.key === '-') { nearer(1.18); draw(); return true; }
      return false;
    },
    resize: () => fit(),
    save,
    leave() {
      cancelAnimationFrame(asked);
      asked = 0;
      if (gl) { const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
      if (own) for (const p of own.parts) if (p.pic) p.pic.close();
      gl = own = null;
      fingers.clear();
      history.clear();
    },
    state: () => ({ kind, many: own.many, parts: own.parts.length, box: $('md-box') && $('md-box').textContent, lo: own.box.lo, hi: own.box.hi, st, look, steps: history.list.length, pics: own.parts.filter((p) => p.tex).length, error: gl ? gl.getError() : -1 }),
  };

  function tint() {
    const night = toolSetting('model', 'night');
    own.paper = night ? [0.07, 0.08, 0.11] : [0.93, 0.965, 0.975];
    own.ink = night ? [0.55, 0.65, 0.75] : [0.25, 0.42, 0.5];
    if (own.grid) own.grid.done = false;
    $('md-view').classList.toggle('is-night', night);
  }
})();
