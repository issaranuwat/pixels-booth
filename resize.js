// Resizing a piece the way a workshop would: legs, posts, frames and board thicknesses keep their real section while tops,
// beams and panels grow. Also decides which pieces may be resized at all.
import * as THREE from 'three';

// 'x' length, 'z' depth, 'y' height, 'p' keeps its proportions, '' real product: comes in one size
const ROUND = /^cat_(barTable|sideTable|roundOak|marbleRound|coffeeStone|sideCylinder|pouf|woodStool|plinthRound|rugRound|rugCream|rugTeal|floorSticker|floorDecal|columnRound|haloRing|camPlinth|domeCase|bladeSign|giantCam|crownRing)$/;
const FIXED = /^cat_(tvEasel|speaker|waterDispenser|monitor24|monitorWall|router4g|edc|signTotem|tabletStand|phoneStand|fireExt|person|sanitizer|powerTower|kiosk|camPanel|demoPole|nightBox|tickerBar|bell|cardHolder|specStand|trackSpot|queuePosts|videoWall4|arcWall|townTable|quadTower)$/;
const BUILT_IN = {cart: 'x', portal: 'xz', arch: 'x', header: 'p', front: 'p', large: 'p', logoF: 'p', text0: 'p', text1: 'p', gSpot: 'p', plant: 'p', palm1: 'p', palm2: 'p', bin: 'p',
  badge0: 'p', badge1: 'p', badge2: 'p', curve: 'xz', back: 'x', side: 'z'};
const FREE = {'ผนังและกั้นห้อง': 'xyz', 'ไม้ระแนง': 'xy', 'โต๊ะ': 'xyz', 'ชั้นวางและโชว์': 'xyz', 'หลังคาและเพดาน': 'xyz', 'พรม': 'xz', 'เก้าอี้และโซฟา': 'p', 'ต้นไม้': 'p', 'ไฟส่องสว่าง': 'p',
  'ของบนโต๊ะ': 'p', 'ของติดผนัง': 'xy', 'ป้ายและตกแต่ง': 'p', 'ของจำเป็นในบูธ': 'p'};
const OWN = {wallCurve: 'y', slatCurve: 'y', curtain: 'xy', plinthTrio: 'xyz', plinthSet: 'p', plinthRound: 'xyz', columnRound: 'xyz', sofa2: 'x', sofa3: 'x', sofaLeather: 'x', bench: 'xyz', benchPad: 'xz', bamboo: 'xz', grassBox: 'xz',
  greenWall: 'xy', ledLine: 'x', ledLineTeal: 'x', ledPole: 'y', cableCover: 'x', floorDecal: 'xz', rollup: 'xy', aFrame: 'xy', haloRing: 'xz', headerFascia: 'xy', hangingPlant: 'p', slatTotem: 'xy', mirrorRound: 'p', clock: 'p', qrPanel: 'p',
  lightboxLogo: 'p', slatCeiling: 'xz', woodBeams: 'xz', barrelRoof: 'xyz', archGate: 'xy', curvedCounter: 'xyz', wallShelf: 'xz', floorSticker: 'xz', leadBox: 'xyz', partition: 'xy', slatHorizontal: 'xy',
  lensWall: 'p', gableHouse: 'xy', ribWave: 'xy', nicheWall: 'xy', portalNest: 'xyz', ringCanopy: 'xz', flutedCounter: 'x', appBar: 'x', camPlinth: 'xyz', domeCase: 'p', bladeSign: 'p', giantCam: 'p', segLight: 'p', edgeLight: 'x',
  archAlcove: 'xy', infinityGate: 'xy', cubeFrame: 'xz', crownRing: 'xz', solarCanopy: 'xz', barCanopy: 'x', techBar: 'x', controlDesk: 'x', giantPhone: 'p'};
export const isRound = type => ROUND.test(type);
export function stretchFor(t) {
  if (BUILT_IN[t.id] !== undefined) return BUILT_IN[t.id];
  if (!t.id.startsWith('cat_') || FIXED.test(t.id)) return '';
  return OWN[t.id.slice(4)] ?? FREE[t.group] ?? '';
}
export const axesOf = i => i?.stretch === 'p' ? 'xy' : i?.stretch || '';

const v = new THREE.Vector3(), n = new THREE.Vector3(), AX = ['x', 'y', 'z'];
const parsed = new WeakMap();   // original geometry → its separate solids

// split a (merged) geometry into the separate solids it was built from
export function solids(geo) {
  if (parsed.has(geo)) return parsed.get(geo);
  const p = geo.attributes.position, N = p.count, same = new Map(), root = new Int32Array(N);
  const up = i => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let i = 0; i < N; i++) {
    const k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4);
    if (same.has(k)) root[i] = same.get(k); else { same.set(k, i); root[i] = i; }
  }
  const ix = geo.index, M = ix ? ix.count : N, at = k => ix ? ix.getX(k) : k;
  for (let k = 0; k + 2 < M; k += 3) { const a = up(at(k)), b = up(at(k + 1)), c = up(at(k + 2)); root[b] = a; root[up(c)] = a; }
  const ids = new Map(), of = new Int32Array(N);
  for (let i = 0; i < N; i++) { const r = up(i); if (!ids.has(r)) ids.set(r, ids.size); of[i] = ids.get(r); }
  const out = {of, count: ids.size}; parsed.set(geo, out); return out;
}
export const isGlow = g => hollowBox(g);
const hollowBox = g => g.boundingBox && g.boundingBox.min.equals(g.boundingBox.max);   // glows: kept out of every measurement

export function meshesOf(item) {
  if (item.solid) return item.solid;
  const frame = new THREE.Matrix4().makeRotationY(item.base[2]).setPosition(item.base[0], item.base[3], item.base[1]).invert(), list = [];
  for (const p of item.parts) {
    p.object.updateMatrixWorld(true);
    const inv = p.object.matrixWorld.clone().invert();
    p.object.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh) return;
      const m = new THREE.Matrix4().multiplyMatrices(frame, p.matrix0).multiply(inv.clone().multiply(o.matrixWorld));
      list.push({o, m0: item.materialOf(o), g0: o.geometry, m, back: m.clone().invert(), nm: new THREE.Matrix3().getNormalMatrix(m), nb: new THREE.Matrix3().getNormalMatrix(m.clone().invert())});
    });
  }
  const box = new THREE.Box3();
  for (const e of list) {
    const P = e.g0.attributes.position, pts = e.pts = new Float32Array(P.count * 3), s = e.s = solids(e.g0);
    s.box = e.box = Array.from({length: s.count}, () => new THREE.Box3());
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(e.m); v.toArray(pts, i * 3); e.box[s.of[i]].expandByPoint(v); }
    if (!hollowBox(e.g0)) e.box.forEach(b => box.union(b));
    // every vertex sits at one end of its solid (a board, a rounded box): then the ends move and the edges keep their radius
    e.ends = e.box.map(() => [true, true, true]);
    for (let i = 0; i < P.count; i++) for (let k = 0; k < 3; k++) {
      const b = e.box[s.of[i]], lo = b.min.getComponent(k), hi = b.max.getComponent(k), q = pts[i * 3 + k], near = Math.max(0.03, (hi - lo) * 0.14);
      if (q - lo > near && hi - q > near) e.ends[s.of[i]][k] = false;
    }
  }
  item.solid = list; item.solidBox = box;
  return list;
}

// how one solid maps along one axis: [new lower end, new upper end]
function map(lo, hi, L, H, s, up) {
  const size = H - L, d = (s - 1) * size, len = hi - lo, mid = (lo + hi) / 2, c = up ? L : 0;
  const move = e => up ? (e - L > size / 2 ? d : 0) : e > (L + H) / 2 ? d / 2 : -d / 2;
  if (len >= size * 0.45) { const a = lo + move(lo), b = hi + move(hi); if (b - a > 0.012) return [a, b]; }
  else if (len < size * 0.18) {
    const edge = Math.min(mid - L, H - mid) < size * 0.15, to = edge ? mid + move(mid) : c + (mid - c) * s;
    return [to - len / 2, to + len / 2];
  }
  return [c + (lo - c) * s, c + (hi - c) * s];
}

export function shape(item) {
  const s = [item.sx || 1, item.sy || 1, item.sz || 1], key = s.map(k => k.toFixed(5)).join();
  if ((item.shaped || '1.00000,1.00000,1.00000') === key) return;
  if (key === '1.00000,1.00000,1.00000') { unshape(item); return; }
  item.shaped = key;
  const list = meshesOf(item);
  if (item.remake) {   // slats: more or fewer of them, never wider ones
    const g = item.remake(item.w0 * s[0], item.h0 * s[1], item.d0 * s[2]), fresh = [];
    g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh) fresh.push(o); });
    for (const e of list) {
      const k = fresh.findIndex(o => o.material === e.m0 && !!o.userData.base === !!e.o.userData.base); if (k < 0) continue;
      const o = fresh.splice(k, 1)[0], geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(new THREE.Matrix4().copy(e.o.matrix).invert(), o.matrixWorld));
      swap(e, geo); o.geometry.dispose();
    }
    return;
  }
  const L = item.solidBox.min.toArray(), H = item.solidBox.max.toArray();
  for (const e of list) {
    const geo = e.g0.clone(), P = geo.attributes.position, Nn = geo.attributes.normal, of = e.s.of;
    const plan = e.box.map((b, c) => AX.map((_, k) => { const lo = b.min.getComponent(k), hi = b.max.getComponent(k), t = map(lo, hi, L[k], H[k], s[k], k === 1); return {lo, hi, a: t[0], b: t[1], ends: e.ends[c][k], f: hi - lo > 1e-5 ? (t[1] - t[0]) / (hi - lo) : 1}; }));
    for (let i = 0; i < P.count; i++) {
      const pl = plan[of[i]]; let bent = false;
      for (let k = 0; k < 3; k++) {
        const q = e.pts[i * 3 + k], t = pl[k];
        v.setComponent(k, t.ends ? (q - t.lo <= t.hi - q ? t.a + (q - t.lo) : t.b - (t.hi - q)) : t.a + (q - t.lo) * t.f);
        if (!t.ends && Math.abs(t.f - 1) > 1e-4) bent = true;
      }
      v.applyMatrix4(e.back); P.setXYZ(i, v.x, v.y, v.z);
      if (bent && Nn) { n.fromBufferAttribute(Nn, i).applyMatrix3(e.nm); for (let k = 0; k < 3; k++) if (!pl[k].ends) n.setComponent(k, n.getComponent(k) / Math.max(0.01, pl[k].f)); n.applyMatrix3(e.nb).normalize(); Nn.setXYZ(i, n.x, n.y, n.z); }
    }
    grain(e, geo, plan);
    if (!hollowBox(e.g0)) geo.boundingBox = null;
    geo.boundingSphere = null; swap(e, geo);
  }
}
// wood grain and fabric keep their scale on the stretched faces
function grain(e, geo, plan) {
  const map = e.o.material.map, uv = geo.attributes.uv; if (!map || !uv || map.wrapS !== THREE.RepeatWrapping) return;
  const ix = geo.index, M = ix ? ix.count : uv.count, at = k => ix ? ix.getX(k) : k, done = new Uint8Array(uv.count), src = e.g0.attributes.uv;
  for (let t = 0; t + 2 < M; t += 3) {
    const [a, b, c] = [at(t), at(t + 1), at(t + 2)], pl = plan[e.s.of[a]];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(pl[k].f - 1) < 0.02) continue;
      // which texture direction runs along this axis on this triangle
      const x = i => e.pts[i * 3 + k], d1 = x(b) - x(a), d2 = x(c) - x(a); if (Math.abs(d1) + Math.abs(d2) < 1e-6) continue;
      const g = w => Math.abs((src.getComponent(b, w) - src.getComponent(a, w)) * d1 + (src.getComponent(c, w) - src.getComponent(a, w)) * d2), w = g(0) >= g(1) ? 0 : 1;
      for (const i of [a, b, c]) if (!(done[i] & 1 << k)) { done[i] |= 1 << k; uv.setComponent(i, w, uv.getComponent(i, w) * pl[k].f); }
    }
  }
}
export function swap(e, geo) { if (e.o.geometry !== e.g0) e.o.geometry.dispose(); e.o.geometry = geo; }
export function unshape(item) {
  if (item.solid) for (const e of item.solid) if (e.o.geometry !== e.g0) { e.o.geometry.dispose(); e.o.geometry = e.g0; }
  item.shaped = '';
}
