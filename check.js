// "ตรวจแบบ": looks at the real shapes of every visible piece, not at their outer boxes.
//  · pieces that go into each other   · pieces past the raised floor or the rented area   · pieces with nothing under or behind them
//  · tops above the height limit      · the way in and the way behind the counter, against the width the user asks for
import * as THREE from 'three';
import {solids, isGlow} from './resize.js';
import {mm, fmt, title, FLOOR, MARGIN, booth, dimensions} from './sizes.js';

const SOFT = ['พรม'];                                        // lie flat, everything stands on them
const PLANT = i => i.group === 'ต้นไม้' || /^(plant|palm[12])$/.test(i.type);
const SKIP = i => ['platform', 'laminate', 'cove'].includes(i.type) || SOFT.includes(i.group) || /^(gSpot|cat_floorDecal|cat_cableCover)$/.test(i.type);
const WALLS = ['back', 'side', 'curve'];
const HANG = i => i.wall || i.group === 'ของติดผนัง';
const v = new THREE.Vector3();

// every separate solid of a piece in world space: box, triangles, and whether the box is a fair stand-in for the shape
function shapeOf(item) {
  const list = [], all = new THREE.Box3();
  for (const part of item.parts) {
    if (part.object.isLight) continue;
    part.object.updateWorldMatrix(true, true);
    part.object.traverse(o => {
      if (!o.isMesh || !o.geometry?.attributes.position || isGlow(o.geometry) || o.material.isMeshBasicMaterial && o.material.depthWrite === false) return;   // painted light
      for (let p = o; p; p = p.parent) if (!p.visible) return;
      if (o.isInstancedMesh) { all.expandByObject(o); return; }   // palm leaves: count for the height only
      const P = o.geometry.attributes.position, s = solids(o.geometry), ix = o.geometry.index, M = ix ? ix.count : P.count, at = k => ix ? ix.getX(k) : k;
      const pts = new Float32Array(P.count * 3), own = Array.from({length: s.count}, () => ({box: new THREE.Box3(), tri: [], pts, vol: 0}));
      for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld).toArray(pts, k * 3); own[s.of[k]].box.expandByPoint(v); }
      for (let k = 0; k + 2 < M; k += 3) {
        const a = at(k), b = at(k + 1), c = at(k + 2), u = own[s.of[a]]; u.tri.push(a, b, c);
        const [ax, ay, az, bx, by, bz, cx, cy, cz] = [a, b, c].flatMap(q => [pts[q * 3], pts[q * 3 + 1], pts[q * 3 + 2]]);
        u.vol += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
      }
      for (const u of own) { all.union(u.box); list.push(u); }
    });
  }
  // rotated pieces: boxes in the piece's own direction
  const turn = item.type === 'curve' ? 0 : item.pose[2];
  for (const u of list) { u.a = turn; frame(u); }
  const r = {item, box: all, solids: PLANT(item) ? list.filter(u => u.box.min.y < all.min.y + 0.3 && u.fill > 0.45) : list};
  return r;
}
function frame(u) {   // tight box along the piece's own axes
  const c = Math.cos(u.a), s = Math.sin(u.a), lo = [Infinity, Infinity], hi = [-Infinity, -Infinity], seen = new Set(u.tri);
  for (const k of seen) { const x = u.pts[k * 3], z = u.pts[k * 3 + 2], p = x * c - z * s, q = x * s + z * c; if (p < lo[0]) lo[0] = p; if (p > hi[0]) hi[0] = p; if (q < lo[1]) lo[1] = q; if (q > hi[1]) hi[1] = q; }
  const m = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
  Object.assign(u, {c, s, hx: (hi[0] - lo[0]) / 2, hz: (hi[1] - lo[1]) / 2, x: m[0] * c + m[1] * s, z: -m[0] * s + m[1] * c, y0: u.box.min.y, y1: u.box.max.y});
  const vol = 8 * u.hx * u.hz * (u.y1 - u.y0) / 2;
  u.fill = vol > 1e-9 ? Math.abs(u.vol) / vol : 1;
}
const grown = (u, e, f = e) => ({...u, hx: u.hx + e, hz: u.hz + e, y0: u.y0 - f, y1: u.y1 + f});
const near = (a, b, e) => a.min.x - e < b.max.x && b.min.x - e < a.max.x && a.min.y - e < b.max.y && b.min.y - e < a.max.y && a.min.z - e < b.max.z && b.min.z - e < a.max.z;

// does the solid `t` (triangles) reach into the box `b`?
function hits(t, b) {
  const hy = (b.y1 - b.y0) / 2, cy = (b.y0 + b.y1) / 2, h = [b.hx, hy, b.hz]; if (h.some(k => k <= 0)) return false;
  const q = (k, out) => { const x = t.pts[k * 3] - b.x, z = t.pts[k * 3 + 2] - b.z; out[0] = x * b.c - z * b.s; out[1] = t.pts[k * 3 + 1] - cy; out[2] = x * b.s + z * b.c; };
  const A = [0, 0, 0], B = [0, 0, 0], C = [0, 0, 0];
  for (let k = 0; k < t.tri.length; k += 3) {
    q(t.tri[k], A); q(t.tri[k + 1], B); q(t.tri[k + 2], C);
    if (triBox(A, B, C, h)) return true;
  }
  return false;
}
function triBox(A, B, C, h) {
  for (let k = 0; k < 3; k++) if (Math.min(A[k], B[k], C[k]) > h[k] || Math.max(A[k], B[k], C[k]) < -h[k]) return false;
  const e = [[B[0] - A[0], B[1] - A[1], B[2] - A[2]], [C[0] - B[0], C[1] - B[1], C[2] - B[2]], [A[0] - C[0], A[1] - C[1], A[2] - C[2]]];
  const test = (x, y, z) => { const p = A[0] * x + A[1] * y + A[2] * z, q = B[0] * x + B[1] * y + B[2] * z, r = C[0] * x + C[1] * y + C[2] * z, R = h[0] * Math.abs(x) + h[1] * Math.abs(y) + h[2] * Math.abs(z); return Math.min(p, q, r) > R || Math.max(p, q, r) < -R; };
  const [a, b] = e; if (test(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])) return false;
  for (const d of e) if (test(0, -d[2], d[1]) || test(d[2], 0, -d[0]) || test(-d[1], d[0], 0)) return false;
  return true;
}
const inside = (u, b) => { const x = u.x - b.x, z = u.z - b.z, y = (u.y0 + u.y1) / 2; return Math.abs(x * b.c - z * b.s) < b.hx && Math.abs(x * b.s + z * b.c) < b.hz && y > b.y0 && y < b.y1; };
const boxy = u => u.fill > 0.5;

// two pieces share space by more than `tol`
function collide(A, B, tol) {
  for (const p of A.solids) for (const q of B.solids) {
    if (!near(p.box, q.box, -tol)) continue;
    if (boxy(q) && (hits(p, grown(q, -tol)) || boxy(q) && inside(p, grown(q, -tol)))) return true;
    if (boxy(p) && (hits(q, grown(p, -tol)) || inside(q, grown(p, -tol)))) return true;
  }
  return false;
}
// `A` touches `B` from above (feet on something) or, for hung pieces, from any side
function touches(A, B, any) {
  const low = A.box.min.y;
  for (const p of A.solids) {
    if (!any && p.y0 > low + 0.02) continue;
    const reach = any ? grown(p, 0.03) : {...p, y0: p.y0 - 0.014, y1: p.y0 + 0.014};
    const area = new THREE.Box3(new THREE.Vector3(p.box.min.x - 0.03, reach.y0, p.box.min.z - 0.03), new THREE.Vector3(p.box.max.x + 0.03, reach.y1, p.box.max.z + 0.03));
    for (const q of B.solids) if (near(area, q.box, 0) && (hits(q, reach) || boxy(q) && inside({...p, y0: reach.y0, y1: reach.y1}, q))) return true;
  }
  return false;
}

export function check(editor, {limit = 2400, gap = 800} = {}) {
  const items = editor.visibleItems(), issues = [], B = globalThis.boothBounds, b = booth();
  const shapes = items.filter(i => !SKIP(i)).map(shapeOf).filter(s => !s.box.isEmpty()), byId = new Map(shapes.map(s => [s.item.id, s]));
  const add = (kind, level, item, text, other, at) => issues.push({kind, level, id: item?.id, other: other?.id, at, text: (item ? title(item) + ' · ' : '') + text});
  const kin = (a, c) => { for (let p = a; p; p = byId.get(p.parent)?.item) if (p.id === c.id) return true; for (let p = c; p; p = byId.get(p.parent)?.item) if (p.id === a.id) return true; return false; };

  const TOL = 0.008;   // building tolerance
  // above the height limit, past the edges
  for (const s of shapes) {
    const i = s.item, top = s.box.max.y;
    if (mm(top) > limit) add('height', 'error', i, 'สูง ' + fmt(top) + ' มม. เกินค่าที่ตั้งไว้ ' + limit.toLocaleString('en-US') + ' อยู่ ' + (mm(top) - limit).toLocaleString('en-US') + ' มม.');
    const out = Math.max(B.minX - MARGIN - s.box.min.x, s.box.max.x - B.maxX - MARGIN, B.minZ - MARGIN - s.box.min.z, s.box.max.z - B.maxZ - MARGIN);
    if (out > 0.005) {
      if (PLANT(i)) add('edge', 'warn', i, 'ใบยื่นออกนอกพื้นที่เช่า ' + fmt(out) + ' มม. ขยับเข้าหรือตัดแต่งใบ');
      else { add('edge', 'error', i, 'ล้ำออกนอกพื้นที่เช่า ' + fmt(out) + ' มม.'); continue; }
    }
    let foot = 0;
    for (const u of s.solids) if (u.y0 < FLOOR + 0.05) foot = Math.max(foot, B.minX - u.box.min.x, u.box.max.x - B.maxX, B.minZ - u.box.min.z, u.box.max.z - B.maxZ);
    if (foot > 0.01) add('edge', 'error', i, 'ฐานเลยขอบพื้นยก ' + fmt(foot) + ' มม.');
  }
  // pieces going into each other
  for (let m = 0; m < shapes.length; m++) for (let n = m + 1; n < shapes.length; n++) {
    const a = shapes[m], c = shapes[n];
    if (!near(a.box, c.box, -TOL) || kin(a.item, c.item) || WALLS.includes(a.item.type) && WALLS.includes(c.item.type)) continue;
    if (a.item.gid && a.item.gid === c.item.gid && a.item.type === c.item.type) continue;
    if (!collide(a, c, TOL)) continue;
    const wall = [a.item, c.item].find(i => WALLS.includes(i.type)), other = wall === a.item ? c.item : a.item;
    if (wall && (WALLS.includes(other.parent) || ['portal', 'arch'].includes(other.type))) add('joint', 'warn', other, 'ซ้อนเข้าไปใน' + title(wall) + ' ต้องตัดหรือบากเข้ามุม', wall);
    else add('clash', 'error', a.item, 'ชนกับ ' + title(c.item), c.item);
  }
  // supported? from the raised floor upwards through everything that touches
  const held = new Set(), queue = [];
  for (const s of shapes) if (s.solids.some(u => u.y0 < FLOOR + 0.014 && u.y0 > FLOOR - 0.05) || PLANT(s.item) && Math.abs(s.box.min.y - FLOOR) < 0.02) { held.add(s); queue.push(s); }
  while (queue.length) {
    const h = queue.shift();
    for (const s of shapes) if (!held.has(s) && near(s.box, h.box, 0.04) && (touches(s, h, HANG(s.item) || s.item.parent === h.item.id) || HANG(h.item) && s.item.parent === h.item.id && near(s.box, h.box, 0.01))) { held.add(s); queue.push(s); }
  }
  for (const s of shapes) if (!held.has(s)) {
    const i = s.item;
    if (byId.get(i.parent) && !held.has(byId.get(i.parent)) && touches(s, byId.get(i.parent), true)) continue;   // its host is already on the list
    if (HANG(i)) add('wall', 'error', i, 'ไม่ได้ติดกับผนังหรือโครงใด');
    else if (i.group === 'หลังคาและเพดาน' || /แขวน|สปอตราง/.test(i.name)) add('hang', 'warn', i, 'แขวนลอย ต้องมีโครงหรือจุดแขวนรองรับ');
    else add('float', 'error', i, 'ลอยอยู่ ไม่มีอะไรรองรับ (ใต้ชิ้นสูงจากพื้นยก ' + fmt(s.box.min.y - FLOOR) + ' มม.)');
  }
  const ways = walkways(shapes, B);
  const tight = ways.filter(w => w.width < gap - 5).filter((w, n, all) => {   // the same narrow spot on the way to two places: said once
    const same = all.slice(0, n).find(q => Math.abs(q.width - w.width) < 5); if (same) (same.also ??= []).push(w.name); return !same;
  });
  for (const w of tight) add('gap', 'warn', null, [w.name, ...(w.also || [])].join(' และ') + (w.width <= 60 ? ' ไม่มีทางผ่าน' : ' แคบสุด ' + (Math.round(w.width / 10) * 10).toLocaleString('en-US') + ' มม. น้อยกว่าที่ตั้งไว้ ' + gap.toLocaleString('en-US')), null, w.at);
  const rank = {error: 0, warn: 1};
  issues.sort((a, c) => rank[a.level] - rank[c.level]);
  return {issues, ways, size: b};
}

// Widest way from the aisle to a spot inside, measured between the pieces that stand on the floor (up to 1.2 m high).
// A side counts as open wherever no wall stands on it.
function walkways(shapes, B) {
  const step = 0.05, pad = 0.6, x0 = B.minX - pad, z0 = B.minZ - pad, nx = Math.ceil((B.maxX - B.minX + 2 * pad) / step), nz = Math.ceil((B.maxZ - B.minZ + 2 * pad) / step);
  // staff stools are pushed aside by whoever walks there, so they do not count as an obstacle
  const solid = shapes.filter(s => !/^stool/.test(s.item.type)).flatMap(s => s.solids.filter(u => u.y0 < 1.2 && u.y1 > FLOOR + 0.06).map(u => ({u, item: s.item})));
  // hollow outlines (an arch, a frame) are taken triangle by triangle: people walk through them
  const boxes = solid.flatMap(({u}) => boxy(u) || u.tri.length > 90000 ? [u] : slices(u));
  const dist = (x, z, b) => { const p = (x - b.x) * b.c - (z - b.z) * b.s, q = (x - b.x) * b.s + (z - b.z) * b.c; return Math.hypot(Math.max(0, Math.abs(p) - b.hx), Math.max(0, Math.abs(q) - b.hz)); };
  const D = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) { let d = 1; const x = x0 + k * step, z = z0 + j * step; for (const b of boxes) { if (Math.abs(b.x - x) - b.hx - b.hz > d || Math.abs(b.z - z) - b.hx - b.hz > d) continue; d = Math.min(d, dist(x, z, b)); if (d <= 0) break; } D[j * nx + k] = d; }
  // widest path: grow from the aisle, always through the roomiest cell first
  const best = new Float32Array(nx * nz).fill(-1), from = new Int32Array(nx * nz).fill(-1), heap = Array.from({length: 41}, () => []);
  const push = (c, w) => heap[Math.max(0, Math.min(40, Math.floor(w * 40)))].push([c, w]);
  for (let k = 0; k < nx; k++) for (const j of [nz - 1]) { best[j * nx + k] = D[j * nx + k]; push(j * nx + k, D[j * nx + k]); }
  for (let lv = 40; lv >= 0; lv--) while (heap[lv].length) {
    const [c, w] = heap[lv].pop(); if (w < best[c]) continue;
    const k = c % nx, j = (c - k) / nx;
    for (const [dk, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const kk = k + dk, jj = j + dj; if (kk < 0 || jj < 0 || kk >= nx || jj >= nz) continue;
      const n = jj * nx + kk, nw = Math.min(w, D[n]); if (nw > best[n] && nw > 0.02) { best[n] = nw; from[n] = c; const l = Math.min(lv, Math.max(0, Math.floor(nw * 40))); heap[l].push([n, nw]); }
    }
  }
  const at = (x, z) => Math.round((z - z0) / step) * nx + Math.round((x - x0) / step);
  const report = (name, c, reach) => {
    // the narrowest spot on the way in, measured exactly between the two pieces that make it
    let cell = c, low = c; while (cell >= 0) { if (D[cell] < D[low] && best[cell] <= best[c] + 1e-6) low = cell; cell = from[cell]; }
    if (best[c] < 0) return {name, width: 0, at: [reach.x, reach.z]};
    const x = x0 + low % nx * step, z = z0 + Math.floor(low / nx) * step, sides = boxes.map(b => { const px = (x - b.x) * b.c - (z - b.z) * b.s, pz = (x - b.x) * b.s + (z - b.z) * b.c, qx = Math.max(-b.hx, Math.min(b.hx, px)), qz = Math.max(-b.hz, Math.min(b.hz, pz)); const dx = px - qx, dz = pz - qz; return {d: Math.hypot(dx, dz), x: dx * b.c + dz * b.s, z: -dx * b.s + dz * b.c}; }).sort((a, b) => a.d - b.d);
    const s = sides[0], t = s && sides.find(o => o.x * s.x + o.z * s.z < -0.3 * o.d * s.d);
    return {name, width: mm(Math.min(2, s ? s.d + (t ? t.d : 1) : 2)), at: [x, z]};
  };
  const out = [];
  // the roomiest spot on the raised floor away from its open edges
  let mid = -1, w = 0; for (let j = 0; j < nz; j++) for (let k = 0; k < nx; k++) { const x = x0 + k * step, z = z0 + j * step; if (x < B.minX + 0.35 || x > B.maxX - 0.35 || z < B.minZ + 0.35 || z > B.maxZ - 0.35) continue; const d = D[j * nx + k]; if (d > w) { w = d; mid = j * nx + k; } }
  if (mid >= 0) out.push(report('ทางเข้าบูธ', mid, {x: x0 + mid % nx * step, z: z0 + Math.floor(mid / nx) * step}));
  // behind the counter
  for (const s of shapes.filter(s => /^(cart|oldCtr|cat_curvedCounter|cat_slatCounter)$/.test(s.item.type))) {
    const [x, z, a] = s.item.pose, d = dimensions(s.item)[1] / 2 + 0.35, cx = x - Math.sin(a) * d, cz = z - Math.cos(a) * d; let c = -1, room = -1;
    for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) { const n = at(cx + k * step, cz + j * step); if (n >= 0 && n < D.length && D[n] > room) { room = D[n]; c = n; } }
    if (c >= 0) out.push(report('ทางเข้าหลัง' + title(s.item), c, {x: cx, z: cz}));
  }
  return out;
}
function slices(u) {   // a hollow solid as small upright boxes around its triangles below 1.2 m
  const cells = new Map(), g = 0.1;
  for (let k = 0; k < u.tri.length; k += 3) {
    const [a, b, c] = [u.tri[k], u.tri[k + 1], u.tri[k + 2]], y = Math.min(u.pts[a * 3 + 1], u.pts[b * 3 + 1], u.pts[c * 3 + 1]); if (y > 1.2) continue;
    const X = [a, b, c].map(i => u.pts[i * 3]), Z = [a, b, c].map(i => u.pts[i * 3 + 2]), x0 = Math.min(...X), x1 = Math.max(...X), zz0 = Math.min(...Z), z1 = Math.max(...Z);
    const key = [x0, x1, zz0, z1].map(q => Math.round(q / g)).join(); if (!cells.has(key)) cells.set(key, {x0, x1, z0: zz0, z1}); else { const e = cells.get(key); e.x0 = Math.min(e.x0, x0); e.x1 = Math.max(e.x1, x1); e.z0 = Math.min(e.z0, zz0); e.z1 = Math.max(e.z1, z1); }
  }
  // a triangle that spans the whole opening lies high up on the arch: its foot is what counts
  return [...cells.values()].filter(e => Math.min(e.x1 - e.x0, 9) < 1 || e.z1 - e.z0 < 0.4 && e.x1 - e.x0 < 1).map(e => ({x: (e.x0 + e.x1) / 2, z: (e.z0 + e.z1) / 2, hx: (e.x1 - e.x0) / 2, hz: (e.z1 - e.z0) / 2, c: 1, s: 0}));
}
