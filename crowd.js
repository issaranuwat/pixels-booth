// Visitors who stroll past the booth while you walk through the hall ("เดินดู"). Drawn as a handful of instanced parts, so ten people
// cost about as much as one; no lights and no real shadows (a soft disc on the floor instead). They keep off the platform, go round
// columns, the other stalls, each other and you, and now and then stop to look at the booth. The people of the stalls just stand there.
import * as THREE from 'three';

const TOPS = [0xe9e5de, 0xcdbfa8, 0x3c4a5c, 0x7d8b78, 0x3a3b3e, 0xc9a9a0, 0x8d9aa6, 0xf2efe9, 0x5f5248, 0xb8c4c2], LEGS = [0x2c2e33, 0x43536b, 0x8c7d68, 0x3a3a3d, 0xb3a792, 0x56606b], SKIN = [0xe3b996, 0xd2a07a, 0xc08c66, 0xecc7a8], HAIR = [0x17130f, 0x241a13, 0x3a281b, 0x5a4433], SHOE = [0xefece6, 0x26262a, 0x6b5342], BAG = [0xf1ede4, 0xc7a97f, 0x3a3d42, 0xa8b7ae];
const THIGH = .42, SHIN = .40, SOLE = .075, STRIDE = 1.32, KEEP = .72, R = .26;   // STRIDE: metres per two steps; KEEP: gap to the platform (pieces may stick out 0.35)
const pick = a => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.random() * (b - a), clamp = THREE.MathUtils.clamp;

export function createCrowd({count = 12, still = 0, bounds, solids, hall, camera, stalls = () => [], standing = () => []}) {
  const all = count + still;
  const group = new THREE.Group(); group.name = 'Visitors'; group.visible = false;
  // ---- one figure, 1.70 m, facing +z: joints and the part that hangs on each ----
  const rig = new THREE.Object3D(), J = {}, parts = [];
  const joint = (name, parent, x, y, z) => { const o = J[name] = new THREE.Object3D(); o.position.set(x, y, z); (parent ? J[parent] : rig).add(o); return o; };
  const lathe = (pts, deep, n = 22) => { const g = new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(18), n); g.scale(1, 1, deep); return g; };
  // a limb ends in a ball at each joint, the size of the next limb's: no seam however it bends
  const limb = (r0, r1, len, mid = (r0 + r1) / 2) => { const p = []; for (let k = 0; k <= 5; k++) p.push(new THREE.Vector2(Math.max(.0005, r0 * Math.sin(k * Math.PI / 10)), r0 * Math.cos(k * Math.PI / 10))); for (const t of [.25, .5, .75]) p.push(new THREE.Vector2(t < .5 ? (r0 + mid) / 2 : t === .5 ? mid : (mid + r1) / 2, -len * t)); for (let k = 0; k <= 5; k++) p.push(new THREE.Vector2(Math.max(.0005, r1 * Math.cos(k * Math.PI / 10)), -len - r1 * Math.sin(k * Math.PI / 10))); return new THREE.LatheGeometry(p.reverse(), 16); };
  const part = (at, geometry, ink, rough = .8) => { const m = new THREE.InstancedMesh(geometry, new THREE.MeshStandardMaterial({color: 0xffffff, roughness: rough, envMapIntensity: .6}), all); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; group.add(m); parts.push({at, m, ink}); return m; };
  joint('hips', '', 0, .9, 0); joint('chest', 'hips', 0, .08, 0); joint('neck', 'chest', 0, .5, 0);
  for (const [s, x] of [['L', 1], ['R', -1]]) { joint('hip' + s, 'hips', x * .08, 0, 0); joint('knee' + s, 'hip' + s, 0, -THIGH, 0); joint('foot' + s, 'knee' + s, 0, -SHIN, 0); joint('arm' + s, 'chest', x * .174, .412, 0); joint('elbow' + s, 'arm' + s, 0, -.275, 0); }
  joint('bag', 'elbowR', 0, -.25, 0);
  part('hips', lathe([[.001, -.1], [.09, -.09], [.15, -.03], [.152, .03], [.13, .1], [.001, .12]], .66), 'legs');
  part('chest', lathe([[.001, -.1], [.158, -.105], [.166, -.09], [.162, -.02], [.147, .1], [.16, .25], [.182, .35], [.176, .42], [.1, .47], [.055, .49], [.001, .495]], .68, 28), 'top');
  part('neck', lathe([[.045, -.03], [.044, .05], [.05, .09]], 1, 14), 'skin', .6);
  const head = new THREE.SphereGeometry(.1, 22, 16); head.scale(.8, 1.12, .94); head.translate(0, .155, .012); part('neck', head, 'skin', .6);
  const cap = new THREE.SphereGeometry(.108, 22, 12, 0, Math.PI * 2, 0, 1.75); cap.scale(.85, 1.14, 1.06); cap.rotateX(-.5); cap.translate(0, .163, 0); part('neck', cap, 'hair', .7);
  const long = lathe([[.001, .2], [.07, .19], [.088, .1], [.09, -.02], [.07, -.1], [.001, -.12]], .55, 16); long.translate(0, .03, -.058); part('neck', long, 'long', .7);
  for (const s of ['L', 'R']) {
    part('hip' + s, limb(.078, .056, THIGH, .073), 'legs'); part('knee' + s, limb(.056, .04, SHIN, .053), 'legs');
    const shoe = new THREE.CapsuleGeometry(.045, .15, 6, 12); shoe.rotateX(Math.PI / 2); shoe.scale(.95, .8, 1); shoe.translate(0, -.038, .045); part('foot' + s, shoe, 'shoe', .6);
    part('arm' + s, limb(.054, .039, .275, .047), 'top'); part('elbow' + s, limb(.0385, .026, .24, .034), 'sleeve', .65);
    const hand = new THREE.SphereGeometry(.036, 12, 8); hand.scale(.7, 1.25, .95); hand.translate(0, -.275, .004); part('elbow' + s, hand, 'skin', .6);
  }
  const bag = new THREE.BoxGeometry(.24, .28, .1); bag.translate(0, -.32, .02); part('bag', bag, 'bag', .75);
  // the soft shadow under each
  const disc = document.createElement('canvas'); disc.width = disc.height = 64; { const g = disc.getContext('2d'), k = g.createRadialGradient(32, 32, 2, 32, 32, 31); k.addColorStop(0, 'rgba(40,34,28,.55)'); k.addColorStop(.45, 'rgba(40,34,28,.26)'); k.addColorStop(1, 'rgba(40,34,28,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }
  const flat = new THREE.PlaneGeometry(.95, .95); flat.rotateX(-Math.PI / 2); const shade = new THREE.InstancedMesh(flat, new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(disc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4}), all); shade.frustumCulled = false; group.add(shade);

  // ---- the people ----
  const everyone = Array.from({length: all}, (_, i) => ({i, x: 0, z: 0, a: 0, v: 0, pace: rnd(.85, 1.25), size: rnd(.92, 1.06), phase: rnd(0, 6), way: [], wait: 0, stood: 1, swing: rnd(.85, 1.1), slim: rnd(.92, 1.08), bag: Math.random() < .35, side: Math.random() < .5 ? 1 : -1})), people = everyone.slice(0, count), folk = everyone.slice(count); let here = [];
  const ink = new THREE.Color(), none = new THREE.Matrix4().makeScale(0, 0, 0);
  for (const q of everyone) { q.look = {top: pick(TOPS), legs: pick(LEGS), skin: pick(SKIN), hair: pick(HAIR), shoe: pick(SHOE), bag: pick(BAG)}; q.long = q.i % 5 < 2; q.look.long = q.look.hair; q.look.sleeve = Math.random() < .5 ? q.look.top : q.look.skin; for (const {m, ink: k} of parts) m.setColorAt(q.i, ink.set(q.look[k])); }

  let box, posts = [], checked = -1, blocks = [], nodes = [], links = [], mapped = '';
  function room() {   // the booth with its margin, and the round things; read again twice a second (the booth may have grown)
    const b = bounds(); box = {x0: b.minX - KEEP, x1: b.maxX + KEEP, z0: b.minZ - KEEP, z1: b.maxZ + KEEP};
    posts = solids().map(s => { let x = 0, z = 0; for (const p of s.pts) { x += p[0] / s.pts.length; z += p[1] / s.pts.length; } return {x, z, r: Math.max(...s.pts.map(p => Math.hypot(p[0] - x, p[1] - z)))}; });
    const G = R + .14; blocks = [box, ...stalls().map(s => ({x0: s.x0 - G, x1: s.x1 + G, z0: s.z0 - G, z1: s.z1 + G}))];
    const key = JSON.stringify(blocks); if (key === mapped) return; mapped = key;
    // the corners people can turn at, and which of them see each other
    nodes = blocks.flatMap((b, k) => { const e = k ? .1 : .25; return [[b.x0 - e, b.z0 - e], [b.x1 + e, b.z0 - e], [b.x1 + e, b.z1 + e], [b.x0 - e, b.z1 + e]]; }).filter(([x, z]) => x > hall.minX + 1.5 && x < hall.maxX - 1.5 && z > hall.minZ + 1.5 && z < hall.maxZ - 1.5 && !blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1));
    links = nodes.map((a, i) => nodes.map((b, j) => i !== j && !crosses(...a, ...b) ? Math.hypot(a[0] - b[0], a[1] - b[1]) : 0));
  }
  const cuts = (box, ax, az, bx, bz, g = .02) => {   // does the straight way cut this booth?
    let t0 = 0, t1 = 1; for (const [p, d, lo, hi] of [[ax, bx - ax, box.x0 + g, box.x1 - g], [az, bz - az, box.z0 + g, box.z1 - g]]) { if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) return false; continue; } const a = (lo - p) / d, b = (hi - p) / d; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } return t0 < t1;
  };
  function crosses(...line) { return blocks.some(b => cuts(b, ...line)); }
  function route(q, x, z) {   // straight, or the shortest way round the corners of the booths
    if (!crosses(q.x, q.z, x, z)) return [[x, z]];
    const N = nodes.length, best = nodes.map(p => crosses(q.x, q.z, ...p) ? Infinity : Math.hypot(p[0] - q.x, p[1] - q.z)), from = Array(N).fill(-1), done = Array(N).fill(false);
    for (;;) { let k = -1; for (let i = 0; i < N; i++) if (!done[i] && best[i] < Infinity && (k < 0 || best[i] < best[k])) k = i; if (k < 0) break; done[k] = true; for (let i = 0; i < N; i++) if (links[k][i] && best[k] + links[k][i] < best[i]) { best[i] = best[k] + links[k][i]; from[i] = k; } }
    let end = -1, far = Infinity; nodes.forEach((p, i) => { const l = best[i] + Math.hypot(p[0] - x, p[1] - z); if (l < far && !crosses(...p, x, z)) { far = l; end = i; } });
    const way = [[x, z]]; for (let k = end; k >= 0; k = from[k]) way.unshift(nodes[k]); return way;
  }
  const inHall = (x, z) => [clamp(x, hall.minX + 1.6, hall.maxX - 1.6), clamp(z, hall.minZ + 1.6, hall.maxZ - 1.6)];
  function away() {   // somewhere along the walkways round the booth
    const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2, w = (box.x1 - box.x0) / 2, d = (box.z1 - box.z0) / 2;
    for (let n = 0; n < 12; n++) { const s = Math.floor(rnd(0, 4)), near = rnd(1, 4.5), along = rnd(-1, 1); const [x, z] = inHall(...(s < 2 ? [cx + (s ? 1 : -1) * (w + rnd(5, 10)), cz + along * (d + 4)] : [cx + along * (w + 5), cz + (s === 2 ? 1 : -1) * (d + near + rnd(0, 5))])); if (!posts.some(p => Math.hypot(p.x - x, p.z - z) < p.r + .6) && !blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) return [x, z]; }
    return inHall(cx, box.z1 + 3);
  }
  function spot(q) {   // a place to stand and look, not in front of you and not beside someone
    const cx = (box.x0 + box.x1) / 2, cz = (box.z0 + box.z1) / 2;
    for (let n = 0; n < 14; n++) {
      const s = pick([0, 0, 1, 2]), o = rnd(.15, .9), x = s === 0 ? rnd(box.x0, box.x1) : s === 1 ? box.x1 + o : box.x0 - o, z = s === 0 ? box.z1 + o : rnd(cz - .4, box.z1), [vx, vz] = [cx - camera.position.x, cz - camera.position.z], t = clamp(((x - camera.position.x) * vx + (z - camera.position.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
      if (Math.hypot(camera.position.x + vx * t - x, camera.position.z + vz * t - z) < .8 || blocks.some((b, i) => i && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) || people.some(p => p !== q && (Math.hypot(p.x - x, p.z - z) < .8 || p.to && Math.hypot(p.to[0] - x, p.to[1] - z) < .8))) continue; return [x, z];
    }
    return null;
  }
  function next(q) { const s = Math.random() < .38 && people.filter(p => p.stop).length < Math.ceil(count / 4) && spot(q); q.stop = !!s; q.to = s || away(); q.way = route(q, ...q.to); q.stuck = 0; }

  function out(q) {   // whatever happens: never on the platform, in a column or in the shops
    [q.x, q.z] = inHall(q.x, q.z);
    for (const p of posts) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1e-6, r = p.r + R; if (d < r) { q.x = p.x + dx / d * r; q.z = p.z + dz / d * r; } }
    for (const box of blocks) if (q.x > box.x0 && q.x < box.x1 && q.z > box.z0 && q.z < box.z1) { const m = [q.x - box.x0, box.x1 - q.x, q.z - box.z0, box.z1 - q.z], k = m.indexOf(Math.min(...m)); if (k === 0) q.x = box.x0; else if (k === 1) q.x = box.x1; else if (k === 2) q.z = box.z0; else q.z = box.z1; }
  }
  function walk(q, dt) {
    let want = 0, dir = q.a;
    if (q.wait > 0) { q.wait -= dt; dir = Math.atan2((box.x0 + box.x1) / 2 - q.x, (box.z0 + box.z1) / 2 - q.z); if (q.wait <= 0) next(q); }
    else {
      const to = q.way[0]; if (!to) { next(q); return; }
      let dx = to[0] - q.x, dz = to[1] - q.z; const d = Math.hypot(dx, dz);
      if (d < (q.way.length > 1 ? .35 : .12)) { q.way.shift(); if (!q.way.length) { if (q.stop) q.wait = rnd(4, 10); else next(q); } return; }
      dx /= d; dz /= d; want = q.pace * (q.stop && q.way.length === 1 ? clamp(d / .8, .35, 1) : 1);
      // step aside for columns, other people and you: a push away plus a turn to one side
      for (const o of [...posts.map(p => [p.x, p.z, p.r + R + .1, .9]), ...people.filter(p => p !== q).map(p => [p.x, p.z, .55, .75]), ...here.map(p => [p.x, p.z, .55, .5]), [camera.position.x, camera.position.z, .75, 1.1]]) {
        const ox = q.x - o[0], oz = q.z - o[1], l = Math.hypot(ox, oz) || 1e-6, k = 1 - (l - o[2]) / o[3]; if (k <= 0 || -(ox * dx + oz * dz) / l < -.35 && l > o[2]) continue;
        const f = Math.min(1.4, k), s = Math.sign(ox * dz - oz * dx) || q.side; dx += (ox / l * .7 + dz * s * .9) * f; dz += (oz / l * .7 - dx * s * .35) * f;
      }
      dir = Math.atan2(dx, dz);
    }
    let turn = dir - q.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); q.a += turn * Math.min(1, dt * 4.5); q.turn = turn;
    want *= clamp(1.25 - Math.abs(turn) * .8, .15, 1); q.v += (want - q.v) * Math.min(1, dt * 4);
    const x = q.x, z = q.z; q.x += Math.sin(q.a) * q.v * dt; q.z += Math.cos(q.a) * q.v * dt;
    const cx = q.x - camera.position.x, cz = q.z - camera.position.z, c = Math.hypot(cx, cz); if (c < .6 && camera.position.y < 2.4) { q.x = camera.position.x + cx / (c || 1) * .6; q.z = camera.position.z + cz / (c || 1) * .6; }
    out(q);
    // no squeezing through between you and the booth: turn round and go another way
    const nx = q.x - camera.position.x, nz = q.z - camera.position.z, now = Math.hypot(nx, nz); if (now < .75 && now < Math.hypot(x - camera.position.x, z - camera.position.z) && camera.position.y < 2.4) { q.x = x; q.z = z; q.stop = false; const [a, b] = inHall(q.x + nx / now * 3, q.z + nz / now * 3); q.to = [a, b]; q.way = route(q, a, b); q.v *= .5; }
    const went = Math.hypot(q.x - x, q.z - z); q.phase += went / (STRIDE * q.size) * 6.2832; q.stood += ((q.v < .12 ? 1 : 0) - q.stood) * Math.min(1, dt * 6);
    if (!q.wait || q.wait <= 0) { q.stuck = went < q.pace * dt * .15 ? (q.stuck || 0) + dt : 0; if (q.stuck > 1.6) next(q); }
  }
  function pose(q, t) {
    const go = 1 - q.stood, A = .4 * go * Math.min(1, .55 + q.v * .45), legs = [];
    for (const [s, off] of [['L', 0], ['R', Math.PI]]) {
      const f = q.phase + off, th = A * Math.sin(f) + .03 * go, bend = go * (.1 + .85 * Math.max(0, Math.cos(f)) ** 1.6) + .02; J['hip' + s].rotation.x = -th; J['knee' + s].rotation.x = bend; J['foot' + s].rotation.x = clamp(th - bend, -.5, .35) * .75 + (Math.sin(f) < -.55 ? .35 * go * (-Math.sin(f) - .55) : 0); legs.push(THIGH * Math.cos(th) + SHIN * Math.cos(th - bend));
      const arm = -A * .85 * q.swing * Math.sin(f); J['arm' + s].rotation.set(-arm + .02, 0, (s === 'L' ? 1 : -1) * .075); J['elbow' + s].rotation.x = -.16 - Math.max(0, arm) * .7 - .1 * q.stood;
    }
    if (q.bag) { J.armR.rotation.x *= .35; J.elbowR.rotation.x = -.06; } J.bag.rotation.x = -J.elbowR.rotation.x - J.armR.rotation.x;
    J.hips.position.y = Math.max(...legs) + SOLE; J.hips.rotation.set(.03 * go, .1 * go * Math.sin(q.phase), .02 * go * Math.cos(q.phase)); J.chest.rotation.set(0, -.17 * go * Math.sin(q.phase), 0);
    J.neck.rotation.set(.04, clamp((q.turn || 0) * .5, -.6, .6) + q.stood * .35 * Math.sin(t * .0006 + q.i * 2), 0);
    rig.position.set(q.x, 0, q.z); rig.rotation.y = q.a; rig.scale.set(q.size * q.slim, q.size, q.size * q.slim); rig.updateMatrixWorld(true);
    for (const {at, m, ink: k} of parts) m.setMatrixAt(q.i, k === 'long' && !q.long || k === 'bag' && !q.bag ? none : J[at].matrixWorld);
    flatAt.makeTranslation(q.x, .006, q.z); shade.setMatrixAt(q.i, flatAt);
  }
  const flatAt = new THREE.Matrix4();
  // start spread out round the booth, already on their way
  function scatter() { room(); const at = standing(); here = folk.slice(0, at.length); here.forEach((q, i) => { Object.assign(q, at[i], {v: 0, stood: 1}); }); for (const {m} of parts) m.count = count + here.length; shade.count = count + here.length; for (const q of people) { [q.x, q.z] = away(); q.stop = false; q.wait = 0; q.v = q.pace; q.stood = 0; q.to = null; } for (const q of people) { next(q); const w = q.way[0], k = Math.random() * .8; q.x += (w[0] - q.x) * k; q.z += (w[1] - q.z) * k; q.a = Math.atan2(w[0] - q.x, w[1] - q.z); out(q); q.way = route(q, ...q.to); } }
  return {group, people, folk: () => here, blocks: () => blocks, get on() { return group.visible; }, get box() { return box; },
    show(on) { if (on === group.visible) return; group.visible = on; if (on) scatter(); },
    step(dt, t) { if (!group.visible) return; if (t - checked > 500) { checked = t; room(); } for (const q of people) { walk(q, dt); pose(q, t); } for (const q of here) pose(q, t); for (const {m} of parts) m.instanceMatrix.needsUpdate = true; shade.instanceMatrix.needsUpdate = true; }};
}
