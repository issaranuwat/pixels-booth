// Logos and lettering that follow a bent surface: a curved counter, a rounded wall corner, a wavy or slatted wall.
// The surface behind the sign is felt out with rays, so nothing has to know how it was built, and only the wish to follow it
// is saved: change the wall or the counter and the sign bends again to fit.
import * as THREE from 'three';
import {meshesOf, swap, isGlow} from './resize.js';

export const bendable = i => !!i && (/^(front|large|header|logoF|archLogo|text\d)$/.test(i.type) || i.type === 'cat_lightboxLogo');
const DS = .02, GAP = .002, ray = new THREE.Raycaster(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3(), n3 = new THREE.Vector3();

// everything of a piece that a sign can lie on
export function skin(item) {
  const out = [];
  for (const p of item?.parts || []) p.object.traverse(o => { if (o.isMesh && o.geometry && !o.userData.base && !o.material?.transparent && !isGlow(o.geometry)) out.push(o); });
  return out;
}
// one look at the surface from (x, z), standing off by `from` along the normal at angle a: where it is and which way it faces
export function feel(meshes, x, y, z, a, from = .1, far = .06) {
  ray.set(o3.set(x + Math.sin(a) * from, y, z + Math.cos(a) * from), d3.set(-Math.sin(a), 0, -Math.cos(a))); ray.near = 0; ray.far = from + far;
  for (const h of ray.intersectObjects(meshes, false)) {
    if (!h.face) continue; n3.copy(h.face.normal).transformDirection(h.object.matrixWorld); if (Math.abs(n3.y) > .5) continue;
    const b = Math.atan2(n3.x, n3.z); if (Math.cos(b - a) > .8) return {x: h.point.x, z: h.point.z, a: b, off: from - h.distance, object: h.object};
  }
  return null;
}
const near = (b, a) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a));

// the surface to the left and right of a point, as an even row of points; null when it is flat there
export function trace(meshes, x, y, z, a, half) {
  const walk = dir => {
    const out = []; let p = {x, z}, t = a, lost = 0;
    for (let s = DS; s <= half + DS; s += DS) {
      const gx = p.x + Math.cos(t) * DS * dir, gz = p.z - Math.sin(t) * DS * dir, h = feel(meshes, gx, y, gz, t);
      if (h && Math.abs(h.off) < .008 + lost * .002 && Math.cos(h.a - t) > .92) {   // not the rounded edge of a slat
        const q = {x: h.x, z: h.z}, from = out.length > lost ? out[out.length - lost - 1] : {x, z};   // bridge the gap with a straight line
        for (let k = 0; k < lost; k++) { const m = (k + 1) / (lost + 1); out[out.length - lost + k] = {x: from.x + (q.x - from.x) * m, z: from.z + (q.z - from.z) * m}; }
        p = q; t = near(h.a, t); lost = 0;
      }
      else { if (++lost > 5) break; p = {x: gx, z: gz}; }   // the gap between two slats
      out.push(p);
    }
    return lost ? out.slice(0, out.length - lost) : out;
  };
  const right = walk(1), left = walk(-1), N = Math.ceil(half / DS) + 1;
  let pts = [...left.reverse(), {x, z}, ...right], at = left.length;
  // past the end of the surface the sign goes on the way it was turning
  const angle = (p, q) => Math.atan2(-(q.z - p.z), q.x - p.x);
  const extend = (list, count) => {   // list ends at the edge; returns more points
    const n = list.length, k = Math.min(6, Math.floor((n - 1) / 2)); if (k < 1) return Array.from({length: count}, () => null);
    const a1 = angle(list[n - 1 - 2 * k], list[n - 1 - k]), a2 = near(angle(list[n - 1 - k], list[n - 1]), a1), turn = Math.abs(a2 - a1) < .012 ? 0 : (a2 - a1) / k;
    let t = a2 + turn * (k + 1) / 2, p = list[n - 1]; const out = [];
    for (let i = 0; i < count; i++) { p = {x: p.x + Math.cos(t) * DS, z: p.z - Math.sin(t) * DS}; t += turn; out.push(p); }
    return out;
  };
  const flip = list => list.map(p => p && {x: -p.x, z: p.z}).reverse(), more = Math.max(0, N + 4 - (pts.length - 1 - at)), less = Math.max(0, N + 4 - at);
  if (pts.length < 5) return null;
  const tail = extend(pts, more), head = flip(extend(flip(pts), less));
  pts = [...head, ...pts, ...tail]; at += head.length;
  const f = pts.map((_, i) => { const lo = Math.max(0, i - 3), hi = Math.min(pts.length - 1, i + 3); return angle(pts[lo], pts[hi]); });
  for (let i = 1; i < f.length; i++) f[i] = near(f[i], f[i - 1]);
  const mid = f.slice(at - N, at + N + 1), turn = Math.max(...mid) - Math.min(...mid);
  return turn < .035 ? null : turn > 5 ? 'long' :   // longer than the way round a column
    {pts, f, at, a: near(f[at], a), n: N};
}
// the same row seen from a piece standing at (x, z) and turned by a
export function local(row, x, z, a) {
  const c = Math.cos(a), s = Math.sin(a), X = [], Z = [], F = [], shift = near(row.f[row.at], a) - row.f[row.at];
  for (let i = row.at - row.n - 2; i <= row.at + row.n + 2; i++) { const p = row.pts[i], u = p.x - x, v = p.z - z; X.push(u * c - v * s); Z.push(u * s + v * c); F.push(row.f[i] + shift - a); }
  let bend = 0; for (let i = 1; i < F.length; i++) bend = Math.max(bend, Math.abs(F[i] - F[i - 1]));
  const mean = Math.abs(F.at(-3) - F[2]) / ((F.length - 5) * DS), even = F.every((v, i) => i < 2 || i > F.length - 3 || Math.abs(v - F[2] - (F.at(-3) - F[2]) * (i - 2) / (F.length - 5)) < .06);
  return {X, Z, F, mid: row.n + 2, steep: bend / DS, r: even && mean > 0 ? 1 / mean : 0, key: [...X, ...Z].filter((_, i) => i % 4 === 0).map(v => Math.round(v * 2000)).join()};
}
// place and direction of the surface at a distance s along it
function where(P, s) {
  const t = Math.min(P.X.length - 1, Math.max(0, s / DS + P.mid)), i = Math.min(P.X.length - 2, Math.floor(t)), k = t - i, rest = s - (t - P.mid) * DS, f = P.F[i] + (P.F[i + 1] - P.F[i]) * k;
  return [P.X[i] + (P.X[i + 1] - P.X[i]) * k + Math.cos(f) * rest, P.Z[i] + (P.Z[i + 1] - P.Z[i]) * k - Math.sin(f) * rest, f];
}

// bend every mesh of the piece along its path (after its size); flat faces are first cut into strips narrow enough to turn
export function bend(item) {
  const P = item.path, S = [item.sx || 1, item.sy || 1, item.sz || 1], key = 'bent' + S.map(v => v.toFixed(5)).join() + P.key;
  if (item.shaped === key) return;
  item.shaped = key; const list = meshesOf(item), step = Math.min(.2, Math.max(.008, .035 / Math.max(P.steep, .01))), v = new THREE.Vector3(), n = new THREE.Vector3();
  let back = Infinity; for (const e of list) for (let i = 2; i < e.pts.length; i += 3) back = Math.min(back, e.pts[i] * S[2]);
  for (const e of list) {
    const g = e.g0, ix = g.index, M = ix ? ix.count : g.attributes.position.count, at = k => ix ? ix.getX(k) : k, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, W = 6 + (U ? 2 : 0) + (C ? 3 : 0);
    const read = i => { const q = [e.pts[i * 3] * S[0], e.pts[i * 3 + 1] * S[1], e.pts[i * 3 + 2] * S[2]]; if (N) { n.fromBufferAttribute(N, i).applyMatrix3(e.nm).normalize(); q.push(n.x, n.y, n.z); } else q.push(0, 0, 1); if (U) q.push(U.getX(i), U.getY(i)); if (C) q.push(C.getX(i), C.getY(i), C.getZ(i)); return q; };
    const mix = (p, q, x) => { const t = (x - p[0]) / (q[0] - p[0]); return p.map((w, k) => k ? w + (q[k] - w) * t : x); };
    const cut = (poly, x, keep) => { const out = []; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = (p[0] - x) * keep >= 0, b = (q[0] - x) * keep >= 0; if (a) out.push(p); if (a !== b && p[0] !== x && q[0] !== x) out.push(mix(p, q, x)); } return out; };
    const verts = [], groups = [], put = (from, to) => {
      for (let k = from; k + 2 < to; k += 3) {
        const tri = [read(at(k)), read(at(k + 1)), read(at(k + 2))], a = Math.floor(Math.min(tri[0][0], tri[1][0], tri[2][0]) / step + 1e-6), b = Math.ceil(Math.max(tri[0][0], tri[1][0], tri[2][0]) / step - 1e-6);
        if (b - a <= 1) { verts.push(...tri); continue; }
        let rest = tri; for (let j = a + 1; j <= b && rest.length > 2; j++) { const strip = j < b ? cut(rest, j * step, -1) : rest; for (let q = 1; q + 1 < strip.length; q++) verts.push(strip[0], strip[q], strip[q + 1]); if (j < b) rest = cut(rest, j * step, 1); }
      }
    };
    if (g.groups.length) for (const q of g.groups) { const from = verts.length; put(q.start, Math.min(M, q.start + q.count)); groups.push([from, verts.length - from, q.materialIndex]); } else put(0, M);
    const pos = new Float32Array(verts.length * 3), nor = new Float32Array(verts.length * 3), uv = U && new Float32Array(verts.length * 2), col = C && new Float32Array(verts.length * 3);
    verts.forEach((q, i) => {
      const [x, z, f] = where(P, q[0]), off = q[2] - back + GAP, c = Math.cos(f), s = Math.sin(f);
      v.set(x + s * off, q[1], z + c * off).applyMatrix4(e.back).toArray(pos, i * 3);
      n.set(q[3] * c + q[5] * s, q[4], q[5] * c - q[3] * s).applyMatrix3(e.nb).normalize().toArray(nor, i * 3);
      if (uv) { uv[i * 2] = q[6]; uv[i * 2 + 1] = q[7]; } if (col) col.set(q.slice(W - 3), i * 3);
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); groups.forEach(q => geo.addGroup(...q));
    if (isGlow(g)) { geo.boundingBox = g.boundingBox.clone(); geo.computeBoundingSphere(); } else geo.computeBoundingBox();
    swap(e, geo);
  }
}
// how it is written in lists and drawings
export const bentText = i => !i.path ? '' : i.path.r ? 'ดัดโค้งตามผิว รัศมีประมาณ ' + (Math.round(i.path.r * 100) * 10).toLocaleString('en-US') : 'ดัดโค้งตามผิว';
// outline of a bent sign seen from above, in its own directions
export function bentLine(i) { const out = [], h = i.w / 2; for (let k = 0; k <= 24; k++) out.push(where(i.path, -h + i.w * k / 24).slice(0, 2)); return out; }
