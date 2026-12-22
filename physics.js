// Simple booth physics: walls are solid, and what stood on something never ends up hanging in the air.
// Works on footprints: each piece is a few convex outlines (one per height band) taken from its real mesh, each wall a set of
// upright slabs (a bent wall is a row of short ones).
import * as THREE from 'three';
import {solids, isGlow} from './resize.js';

const BANDS = [0, .45, .9, 1.35, 1.8, 9], SKIN = .001, STEP = .02;
const MAIN = ['back', 'side', 'curve'], STILL = new Set([...MAIN, 'platform', 'laminate', 'cove', 'portal', 'arch', 'panelLight']);
const OPEN = /^cat_(wallDoor|wallArch|wallWindow|wallCurve|wallWave|curtain)/;
const v = new THREE.Vector3(), m4 = new THREE.Matrix4(), box = new THREE.Box3();

function hull(pts) {
  if (pts.length < 3) return pts;
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = list => { const h = []; for (const p of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(pts), ...half([...pts].reverse())];
}
const solidMesh = o => o.isMesh && o.geometry && !(o.material?.isMeshBasicMaterial && o.material.depthWrite === false) && !isGlow(o.geometry);

export function createPhysics({items, find, visible, descendants, relocate, bounds, isFlat, segments}) {
  const cache = new Map();
  const key = i => [i.type, i.sx, i.sy, i.sz, i.rx, i.rz, !!i.wall, i.path?.key].join('|');
  const isWall = i => MAIN.includes(i.type) || i.group === 'ผนังและกั้นห้อง';
  const free = i => !STILL.has(i.type) && !isFlat(i);

  // outline of a piece per height band, in its own directions, seen from its reference point
  function outline(i) {
    const k = key(i); if (cache.has(k)) return cache.get(k);
    if (cache.size > 500) cache.clear();
    const [x, z, a, y] = i.pose, c = Math.cos(a), s = Math.sin(a), sets = BANDS.slice(1).map(() => new Map());
    const local = p => [(p.x - x) * c - (p.z - z) * s, (p.x - x) * s + (p.z - z) * c, p.y - y];
    const put = (pts) => {
      let lo = Infinity, hi = -Infinity; for (const p of pts) { lo = Math.min(lo, p[2]); hi = Math.max(hi, p[2]); }
      for (let b = 0; b < sets.length; b++) if (hi >= BANDS[b] - .002 && lo <= BANDS[b + 1] + .002) for (const p of pts) sets[b].set(Math.round(p[0] * 1000) * 1e5 + Math.round(p[1] * 1000), p);
    };
    const corners = (b, m) => { const out = []; for (let n = 0; n < 8; n++) out.push(local(v.set(n & 1 ? b.max.x : b.min.x, n & 2 ? b.max.y : b.min.y, n & 4 ? b.max.z : b.min.z).applyMatrix4(m))); return out; };
    for (const part of i.parts) part.object.traverse(o => {
      if (!solidMesh(o) || i.wall && o.userData.base) return;
      const g = o.geometry, P = g.attributes.position, ix = g.index, M = ix ? ix.count : P.count; g.boundingBox || g.computeBoundingBox();
      if (o.isInstancedMesh) { for (let n = 0; n < o.count; n++) { o.getMatrixAt(n, m4); put(corners(g.boundingBox, m4.premultiply(o.matrixWorld))); } return; }
      if (P.count > 9000 || M > 40000) { put(corners(g.boundingBox, o.matrixWorld)); return; }
      const pts = Array.from({length: P.count}, (_, n) => local(v.fromBufferAttribute(P, n).applyMatrix4(o.matrixWorld)));
      for (let n = 0; n + 2 < M; n += 3) put(ix ? [pts[ix.getX(n)], pts[ix.getX(n + 1)], pts[ix.getX(n + 2)]] : [pts[n], pts[n + 1], pts[n + 2]]);
    });
    const out = sets.map(s => { let h = hull([...s.values()].map(p => [p[0], p[1]])); while (h.length > 40) h = h.filter((_, n) => n % 2 === 0); return h; });
    cache.set(k, out); return out;
  }
  // upright slabs of one wall
  function slabs(w) {
    if (w.type === 'curve') return segments(w).map(s => slab(w, s.pose[0], s.pose[1], s.pose[2], s.w / 2, s.d / 2, w.pose[3], w.pose[3] + w.h));
    const [x, z, a, y] = w.pose;
    if (MAIN.includes(w.type)) return [slab(w, x, z, a, w.w / 2, w.d / 2, y, y + w.h)];
    const k = 'slabs|' + key(w); let list = cache.get(k);
    if (!list) {   // screens and partitions: one slab per board, so a doorway stays open
      list = []; const c = Math.cos(a), s = Math.sin(a);
      for (const part of w.parts) part.object.traverse(o => {
        if (!solidMesh(o) || o.isInstancedMesh) return;
        if (OPEN.test(w.type)) return cells(o, x, z, y, c, s, list);
        const S = solids(o.geometry), P = o.geometry.attributes.position, bs = Array.from({length: S.count}, () => new THREE.Box3());
        for (let n = 0; n < P.count; n++) { v.fromBufferAttribute(P, n).applyMatrix4(o.matrixWorld); bs[S.of[n]].expandByPoint(v.set((v.x - x) * c - (v.z - z) * s, v.y - y, (v.x - x) * s + (v.z - z) * c)); }
        for (const b of bs) list.push([(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2, (b.max.x - b.min.x) / 2, (b.max.z - b.min.z) / 2, b.min.y, b.max.y]);
      });
      cache.set(k, list);
    }
    const c = Math.cos(a), s = Math.sin(a);
    return list.map(([u, q, hw, hd, y0, y1]) => slab(w, x + u * c + q * s, z - u * s + q * c, a, hw, hd, y + y0, y + y1));
  }
  // arches, round windows, bent and wavy walls: sampled into small upright cells that follow the real surface
  function cells(o, x, z, y, c, s, list) {
    const P = o.geometry.attributes.position, ix = o.geometry.index, M = ix ? ix.count : P.count, map = new Map();
    const at = n => { v.fromBufferAttribute(P, ix ? ix.getX(n) : n).applyMatrix4(o.matrixWorld); return [(v.x - x) * c - (v.z - z) * s, (v.x - x) * s + (v.z - z) * c, v.y - y]; };
    for (let n = 0; n + 2 < M; n += 3) {
      const A = at(n), B = at(n + 1), C = at(n + 2); if (Math.max(A[2], B[2], C[2]) < .005) continue;   // the underside, which also spans the doorway
      const long = Math.max(...[[A, B], [B, C], [C, A]].map(([p, q]) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))), k = Math.min(80, Math.ceil(long / .05));
      for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) {
        const f = i / k, g = j / k, h = 1 - f - g, u = A[0] * h + B[0] * f + C[0] * g, q = A[1] * h + B[1] * f + C[1] * g, t = A[2] * h + B[2] * f + C[2] * g, id = Math.floor(u / .06) + ',' + Math.floor(q / .12);
        let e = map.get(id); if (!e) map.set(id, e = [u, u, q, q, new Set()]);
        if (u < e[0]) e[0] = u; if (u > e[1]) e[1] = u; if (q < e[2]) e[2] = q; if (q > e[3]) e[3] = q; e[4].add(Math.floor(t / .1));
      }
    }
    for (const [u0, u1, q0, q1, ys] of map.values()) {
      const row = [...ys].sort((p, q) => p - q);
      for (let n = 0, from = 0; n < row.length; n++) if (n === row.length - 1 || row[n + 1] > row[n] + 1) { list.push([(u0 + u1) / 2, (q0 + q1) / 2, (u1 - u0) / 2 + .002, (q1 - q0) / 2 + .002, row[from] * .1, row[n] * .1 + .1]); from = n + 1; }
    }
  }
  // What a walking visitor bumps into: convex outlines with their heights. Things you could step over or that lie on a table
  // are left out; of a plant only the pot counts; frames and arches are followed closely, so you can walk through them.
  function barriers(leave = new Set()) {
    const out = [], rect = s => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => [s.x + s.ax[0] * s.hw * p + s.az[0] * s.hd * q, s.z + s.ax[1] * s.hw * p + s.az[1] * s.hd * q]);
    for (const i of items()) {
      if (!visible(i) || leave.has(i) || ['platform', 'laminate', 'cove', 'panelLight'].includes(i.type)) continue;
      const [x, z, a, y] = i.pose, c = Math.cos(a), s = Math.sin(a);
      if (isWall(i)) { slabs(i).forEach((q, n) => out.push({id: i.id + '/' + n, pts: rect(q), y0: q.y0, y1: q.y1, big: true})); continue; }
      if (i.h < .45) continue;
      if (i.h > 1.8 && Math.max(i.w, i.d) > 1) {
        const k = 'cells|' + key(i); let list = cache.get(k);
        if (!list) { list = []; for (const part of i.parts) part.object.traverse(o => { if (solidMesh(o) && !o.isInstancedMesh && !(i.wall && o.userData.base)) cells(o, x, z, y, c, s, list); }); cache.set(k, list); }
        list.forEach(([u, q, hw, hd, y0, y1], n) => out.push({id: i.id + '/' + n, pts: rect(slab(i, x + u * c + q * s, z - u * s + q * c, a, hw, hd)), y0: y + y0, y1: y + y1, big: true}));
        continue;
      }
      const plant = (i.group === 'ต้นไม้' || /^(plant|palm)/.test(i.type)) && !/wall|hedge|planter|box/i.test(i.type);
      outline(i).forEach((h, b) => { if (h.length > 2 && !(plant && b)) out.push({id: i.id + '/' + b, pts: h.map(([u, q]) => [x + u * c + q * s, z - u * s + q * c]), y0: y + BANDS[b], y1: Math.min(y + i.h, y + BANDS[b + 1]), big: !plant && Math.max(i.w, i.d) >= .5}); });
    }
    return out;
  }
  const slab = (item, x, z, a, hw, hd, y0, y1) => ({item, x, z, a, ax: [Math.cos(a), -Math.sin(a)], az: [Math.sin(a), Math.cos(a)], hw, hd, y0, y1, r: Math.hypot(hw, hd)});

  // everything that moves together, as outlines around the point (0, 0) = present position
  function body(list) {
    const fam = new Set(list.flatMap(i => [...descendants(i)])), rows = [];
    for (const i of fam) {
      if (!visible(i) || STILL.has(i.type)) continue;
      const [x, z, a, y] = i.pose, c = Math.cos(a), s = Math.sin(a);
      outline(i).forEach((h, b) => { if (h.length) rows.push({y0: y + BANDS[b], y1: Math.min(y + i.h, y + BANDS[b + 1]), pts: h.map(([u, q]) => [x + u * c + q * s, z - u * s + q * c])}); });
    }
    return {fam, rows};
  }
  function against(list) {
    const b = body(list), hung = new Set(); for (const i of list) for (let p = find(i.parent); p && !hung.has(p); p = find(p.parent)) hung.add(p);
    const out = [];
    for (const w of items()) {
      if (!isWall(w) || b.fam.has(w) || !visible(w) || list.some(i => i.path && i.parent === w.id)) continue;   // a sign bent round a wall lies on it
      for (const s of slabs(w)) {
        const pts = b.rows.filter(r => r.y1 > s.y0 + .004 && r.y0 < s.y1 - .004).flatMap(r => r.pts); if (!pts.length) continue;
        const h = hull(pts.slice()); if (h.length < 3) continue;
        let cx = 0, cz = 0; for (const p of h) { cx += p[0] / h.length; cz += p[1] / h.length; }
        out.push({s, h, c: [cx, cz], r: Math.max(...h.map(p => Math.hypot(p[0] - cx, p[1] - cz))), hung: hung.has(w), allow: SKIN});
      }
    }
    return out;
  }
  // how deep an outline moved by (dx, dz) sits in a slab, and the shortest way out
  function depth({s, h, c, r}, dx, dz, inward) {
    if (Math.hypot(c[0] + dx - s.x, c[1] + dz - s.z) > r + s.r) return null;
    let best = null; const axes = [s.ax, s.az];
    for (let n = 0; n < h.length; n++) { const p = h[n], q = h[(n + 1) % h.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > .004) axes.push([(q[1] - p[1]) / l, -(q[0] - p[0]) / l]); }
    for (let n = 0; n < axes.length; n++) {
      const [ax, az] = axes[n], sc = s.x * ax + s.z * az, sr = s.hw * Math.abs(s.ax[0] * ax + s.ax[1] * az) + s.hd * Math.abs(s.az[0] * ax + s.az[1] * az);
      let lo = Infinity, hi = -Infinity; for (const p of h) { const t = (p[0] + dx) * ax + (p[1] + dz) * az; if (t < lo) lo = t; if (t > hi) hi = t; }
      const right = sc + sr - lo, left = hi - (sc - sr); if (right <= 0 || left <= 0) return null;
      let d = Math.min(right, left), sign = right < left ? 1 : -1;
      if (inward) {   // out of a main wall means into the booth, never behind it
        const side = (inward[0] - s.x) * s.az[0] + (inward[1] - s.z) * s.az[1] > 0 ? 1 : -1, into = (ax * s.az[0] + az * s.az[1]) * side;
        if (Math.abs(into) > .1) { sign = into > 0 ? 1 : -1; d = sign > 0 ? right : left; } else if (s.item.type === 'curve') continue;
      }
      if (!best || d < best.d) best = {d, x: ax * sign, z: az * sign};
    }
    return best;
  }
  const centre = () => { const B = bounds(); return [(B.minX + B.maxX) / 2, (B.minZ + B.maxZ) / 2]; };
  const worst = (list, dx = 0, dz = 0) => { let m = 0; for (const o of list) { const q = depth(o, dx, dz); if (q && q.d - o.allow > m) m = q.d - o.allow; } return m; };
  function pushOut(list, dx, dz, rounds, inward) {
    for (let n = 0; n < rounds; n++) {
      let hit = false;
      for (const o of list) { const q = depth(o, dx, dz, inward && MAIN.includes(o.s.item.type) ? inward : null); if (q && q.d > o.allow + 1e-5) { dx += q.x * (q.d - o.allow + 1e-5); dz += q.z * (q.d - o.allow + 1e-5); hit = true; } }
      if (!hit) return [dx, dz];
    }
    return worst(list, dx, dz) < 5e-4 ? [dx, dz] : null;
  }
  const movable = list => list.length && !list.some(i => isWall(i) || STILL.has(i.type) || isFlat(i));
  // pieces that belong on a wall, or were designed to touch it, keep the overlap they have
  const grant = (list, all) => { for (const o of all) if (o.hung || list.every(i => !i.copy && i.base.every((n, k) => Math.abs(n - i.pose[k]) < 1e-3))) { const q = depth(o, 0, 0); if (q) o.allow = q.d + SKIN; } return all; };

  // slide from here towards (dx, dz): stops at a wall, slips along it, goes round its end — never through it
  function sweep(list, dx, dz) {
    if (!movable(list) || !dx && !dz) return [dx, dz];
    let all = grant(list, against(list)); const far = Math.hypot(dx, dz);
    all = all.filter(o => { const l2 = far * far, t = Math.min(1, Math.max(0, ((o.s.x - o.c[0]) * dx + (o.s.z - o.c[1]) * dz) / l2)); return Math.hypot(o.c[0] + dx * t - o.s.x, o.c[1] + dz * t - o.s.z) < o.r + o.s.r + far * .5; });
    if (!all.length) return [dx, dz];
    let x = 0, z = 0;
    if (worst(all) > 5e-4) { const out = pushOut(all, 0, 0, 30, centre()); if (!out) return [dx, dz]; [x, z] = out; }   // was inside a wall in an old save
    for (let n = 0; n < 900; n++) {
      const rx = dx - x, rz = dz - z, l = Math.hypot(rx, rz); if (l < 1e-5) break;
      const f = Math.min(1, STEP / l), t = pushOut(all, x + rx * f, z + rz * f, 6); if (!t) break;
      if (Math.hypot(dx - t[0], dz - t[1]) > l - 2e-4 * Math.min(1, l * 100)) break;
      [x, z] = t;
    }
    return [x, z];
  }
  // where the pieces must go so that they no longer cut into a wall; null = there is no room
  function resolve(list) {
    if (!movable(list)) return [0, 0];
    const all = grant(list, against(list)); return worst(all) < 5e-4 ? [0, 0] : pushOut(all, 0, 0, 40, centre());
  }
  const inWall = list => movable(list) ? worst(against(list).filter(o => !o.hung)) : 0;

  // ---- what holds each piece ----
  const floorAt = (x, z) => { const B = bounds(), p = find('platform'); return p && !p.removed && x >= B.minX - .005 && x <= B.maxX + .005 && z >= B.minZ - .005 && z <= B.maxZ + .005 ? .04 : 0; };
  const over = (h, x, z) => { const [cx, cz, b] = h.pose, dx = x - cx, dz = z - cz; return Math.abs(dx * Math.cos(b) - dz * Math.sin(b)) <= h.w / 2 + 1e-4 && Math.abs(dx * Math.sin(b) + dz * Math.cos(b)) <= h.d / 2 + 1e-4; };
  // the highest table top (or the floor) under a point, at or below a height
  function under(i, x = i.pose[0], z = i.pose[1], y = i.pose[3]) {
    const fam = descendants(i), host = items().filter(h => h.top && visible(h) && !fam.has(h) && over(h, x, z) && h.pose[3] + h.h <= y + .012).sort((p, q) => q.pose[3] + q.h - p.pose[3] - p.h)[0];
    const f = floorAt(x, z); return host && host.pose[3] + host.h > f ? {host, y: host.pose[3] + host.h} : {host: null, y: f};
  }
  function rest(i) {
    if (i.wall) return 'hung';
    const u = under(i); if (Math.abs(i.pose[3] - u.y) < .012) return u.host ? u.host.id : 'floor';
    return i.parent && find(i.parent) && !find(i.parent).removed ? 'hung' : 'air';
  }
  let known = null;   // id → {on, deep} after the last edit
  const record = () => { known = new Map(items().filter(i => !i.removed).map(i => { const f = onFace(i); return [i.id, {on: rest(i), gap: i.pose[3] - under(i).y, deep: free(i) && near(i) ? inWall([i]) : 0, face: !!f && f.every((n, k) => Math.abs(n - [i.pose[0], i.pose[1], i.pose[3]][k]) < .006)}]; })); };
  // a piece hung on a straight main wall stays on that wall's face: [x, z, y] nearest to where it is wanted
  function onFace(i, x = i.pose[0], z = i.pose[1], y = i.pose[3]) {
    const w = find(i.parent); if (!w || w.removed || !['back', 'side'].includes(w.type)) return null;
    const [cx, cz, b, wy] = w.pose, c = Math.cos(b), s = Math.sin(b), t = i.pose[2] - b, along = w.type === 'back', len = along ? w.w : w.d;
    const half = (along ? i.w * Math.abs(Math.cos(t)) + i.d * Math.abs(Math.sin(t)) : i.d * Math.abs(Math.cos(t)) + i.w * Math.abs(Math.sin(t))) / 2, lim = Math.max(0, len / 2 - half);
    let u = (x - cx) * c - (z - cz) * s, q = (x - cx) * s + (z - cz) * c; if (along) u = THREE.MathUtils.clamp(u, -lim, lim); else q = THREE.MathUtils.clamp(q, -lim, lim);
    return [cx + u * c + q * s, cz - u * s + q * c, Math.max(Math.min(y, Math.max(wy, wy + w.h - i.h)), .04)];
  }
  const near = i => { const r = Math.hypot(i.w, i.d) / 2 + .1; return items().some(w => isWall(w) && w !== i && visible(w) && Math.hypot(w.pose[0] - i.pose[0], w.pose[1] - i.pose[1]) < r + Math.hypot(w.w, w.d) / 2); };

  // after an edit: out of the walls, back onto the table, down to what is below. Returns the falls [{item, from}] for the animation.
  function settle({lifted = new Set(), moved = new Set(), must = new Set(), gravity = true} = {}) {
    const falls = [], stuck = [], was = new Map(known || []), HANG = ['ของติดผนัง', 'หลังคาและเพดาน', 'ไฟส่องสว่าง'];
    for (const i of items()) if (!i.removed && !was.has(i.id)) was.set(i.id, {on: rest(i) === 'hung' ? 'hung' : HANG.includes(i.group) ? 'air' : 'floor', deep: 0});   // just added
    for (const i of items()) {   // the wall got lower or shorter: what hangs on it comes along
      if (i.removed || i.locked || !was.get(i.id)?.face || i.wall && moved.has(i)) continue;
      const f = onFace(i); if (f && (Math.abs(f[0] - i.pose[0]) > .001 || Math.abs(f[1] - i.pose[1]) > .001 || i.pose[3] - f[2] > .001)) relocate(i, [f[0], f[1], i.pose[2], f[2]]);
    }
    const list = items().filter(i => visible(i) && free(i) && !isWall(i) && !i.locked);
    for (const i of list) {
      const w = was.get(i.id); if (i.wall || w?.on === 'hung' || find(i.parent) && (w ? w.on !== 'floor' : rest(i) === 'hung') || !near(i)) continue;
      const deep = inWall([i]); if (deep <= Math.max(5e-4, (w?.deep || 0) + 5e-4)) continue;
      const o = resolve([i]), B = bounds();
      if (o) { const x = i.pose[0] + o[0], z = i.pose[1] + o[1]; relocate(i, [x, z, i.pose[2], i.pose[3]]); if (x < B.minX - .1 || x > B.maxX + .1 || z < B.minZ - .1 || z > B.maxZ + .1) stuck.push(i); } else stuck.push(i);
    }
    if (gravity) for (const i of list) {
      const w = was.get(i.id); if (!must.has(i) && (i.wall || w.on === 'hung' || w.on === 'air' || lifted.has(i))) continue;
      let [x, z, a, y] = i.pose; const host = w.on !== 'floor' && find(w.on);
      if (host && visible(host) && !lifted.has(host) && i.parent === host.id && !over(host, x, z) && !moved.has(i)) {   // the table got smaller: slide in from the edge
        const [cx, cz, b] = host.pose, c = Math.cos(b), s = Math.sin(b), lim = (h, m) => Math.max(0, h / 2 - m / 2), t = a - b, ew = i.w * Math.abs(Math.cos(t)) + i.d * Math.abs(Math.sin(t)), ed = i.d * Math.abs(Math.cos(t)) + i.w * Math.abs(Math.sin(t));
        const u = THREE.MathUtils.clamp((x - cx) * c - (z - cz) * s, -lim(host.w, ew), lim(host.w, ew)), q = THREE.MathUtils.clamp((x - cx) * s + (z - cz) * c, -lim(host.d, ed), lim(host.d, ed));
        x = cx + u * c + q * s; z = cz - u * s + q * c; relocate(i, [x, z, a, y]);
      }
      const u = under(i), f = floorAt(x, z), same = (u.host?.id || 'floor') === w?.on, to = y < f - .012 ? f : u.y + (same && Math.abs(w.gap || 0) < .012 ? w.gap || 0 : 0);   // a label drawn 2 mm proud stays 2 mm proud
      if (Math.abs(to - y) < .0005) continue;
      if (w?.on === rest(i) && Math.abs(to - y) < .012) { relocate(i, [x, z, a, to]); continue; }
      if (to < y - .0005 || y < f) { i.parent = u.host?.id || ''; relocate(i, [x, z, a, to]); if (y > to + .01) falls.push({item: i, from: y}); }
    }
    return {falls, stuck};
  }
  return {barriers, onFace, sweep, resolve, inWall, settle, record, rest, under, floorAt, over, forget() { known = null; }, isWall, movable, get known() { return known; }};
}
