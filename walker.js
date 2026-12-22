// Walking through the scene the way a building game does it: W A S D, the mouse looks round, Space up, Shift down.
// The visitor is a body with a height, not a point: it stops at walls and big pieces, slides along them, can stand on a counter
// after flying up, and never leaves the hall or sinks into the floor. Used by the normal view, the arranging view and phones.
import * as THREE from 'three';

export const EYE = 1.6;                                   // eye level when standing on the mall floor
const BODY = 1.5, HEAD = .12, LOW = .4, SKY = 9;           // body below the eye, above it, lowest crouch, highest flight
const WIDE = .2, SLIM = .07, STEP = .04, MARGIN = .7;      // body radius at big and at small things, longest step, gap to the shops
const WALK = 2.1, RUN = 4.4, RISE = 1.7, FOV = 58, SENSE = .0022;
const MOVES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const clamp = THREE.MathUtils.clamp;

// smallest shift that takes a circle out of a convex outline (null = not touching)
export function pushOut(x, z, pts, r) {
  let area = 0; for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const turn = area > 0 ? 1 : -1; let deep = -Infinity, nx = 0, nz = 0, near = Infinity, px = 0, pz = 0;
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k], b = pts[(k + 1) % pts.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 1e-6) continue;
    const ox = ez / l * turn, oz = -ex / l * turn, d = (x - a[0]) * ox + (z - a[1]) * oz; if (d > deep) { deep = d; nx = ox; nz = oz; }
    const t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (l * l), 0, 1), qx = x - a[0] - ex * t, qz = z - a[1] - ez * t, q = Math.hypot(qx, qz); if (q < near) { near = q; px = qx; pz = qz; }
  }
  if (deep <= 0) return [nx * (r - deep), nz * (r - deep)];
  if (near >= r) return null;
  return near > 1e-7 ? [px / near * (r - near), pz / near * (r - near)] : [nx * r, nz * r];
}

export function createWalker({camera, canvas, hall, solids, signature, allow, where = () => ({}), onEnter, onLeave, onLock, sticky = () => true}) {
  const capture = canvas.setPointerCapture.bind(canvas); canvas.setPointerCapture = id => { try { capture(id); } catch {} };   // refused while the mouse is hidden
  const pos = new THREE.Vector3(), vel = new THREE.Vector3(), wish = new THREE.Vector3(), dir = new THREE.Vector3(), keys = new Set(), pad = {}, passing = new Set();
  const fov0 = camera.fov, box = {x0: hall.minX + MARGIN, x1: hall.maxX - MARGIN, z0: hall.minZ + MARGIN, z1: hall.maxZ - MARGIN}, top = hall.high - .3;
  let on = false, locked = false, yaw = 0, pitch = 0, run = false, lastW = -1e9, shiftAt = 0, shiftUsed = false, rest = false, list = [], sig = null, checked = 0, turned = 0, grab = null, freed = -1e9, still = true;

  const feet = y => Math.max(0, y - BODY), radius = s => s.big ? WIDE : SLIM;
  const level = (s, y) => s.y1 > feet(y) + .01 && s.y0 < y + HEAD - .01;
  const hits = (s, x, z, r = radius(s)) => Math.abs(x - s.cx) > s.rad + r || Math.abs(z - s.cz) > s.rad + r ? null : pushOut(x, z, s.pts, r);

  // the things in the way, read again whenever a piece was moved, added or hidden
  function refresh(force) {
    const now = performance.now(); if (!force && now - checked < 200) return; checked = now;
    const s = signature(); if (!force && s === sig) return; sig = s;
    list = solids().filter(s => s.pts.length > 2 && s.y1 > .45);
    for (const s of list) { let cx = 0, cz = 0; for (const p of s.pts) { cx += p[0] / s.pts.length; cz += p[1] / s.pts.length; } s.cx = cx; s.cz = cz; s.rad = Math.max(...s.pts.map(p => Math.hypot(p[0] - cx, p[1] - cz))); }
    if (on) settle();
  }
  // Starting over a counter (the eye above it) is fine: that piece lets go of you until you are off it. Anything at eye level pushes you out.
  function settle() {
    passing.clear();
    for (const s of list) if (level(s, pos.y) && hits(s, pos.x, pos.z) && (pos.y > s.y1 + .02 || pos.y < s.y0 - .02)) passing.add(s.id);
    const free = (x, z) => x >= box.x0 && x <= box.x1 && z >= box.z0 && z <= box.z1 && !list.some(s => !passing.has(s.id) && level(s, pos.y) && (hits(s, x, z, radius(s) - .002)));
    pos.x = clamp(pos.x, box.x0, box.x1); pos.z = clamp(pos.z, box.z0, box.z1);
    if (free(pos.x, pos.z)) return;
    for (let r = .04; r < 6; r += .04) for (let k = 0, n = Math.max(12, Math.round(r * 40)); k < n; k++) { const x = pos.x + Math.cos(k / n * 6.2832) * r, z = pos.z + Math.sin(k / n * 6.2832) * r; if (free(x, z)) { pos.x = x; pos.z = z; return; } }
  }
  function slide(dx, dz) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / STEP)), close = list.filter(s => level(s, pos.y) && !passing.has(s.id) && Math.hypot(pos.x - s.cx, pos.z - s.cz) < s.rad + 1 + Math.hypot(dx, dz));
    for (let i = 0; i < n; i++) {
      let x = clamp(pos.x + dx / n, box.x0, box.x1), z = clamp(pos.z + dz / n, box.z0, box.z1), ok = false;
      for (let k = 0; k < 8 && !ok; k++) { ok = true; for (const s of close) { const m = hits(s, x, z); if (m && Math.hypot(m[0], m[1]) > 1e-5) { x = clamp(x + m[0], box.x0, box.x1); z = clamp(z + m[1], box.z0, box.z1); ok = false; } } }
      if (!ok || Math.hypot(x - pos.x, z - pos.z) > STEP * 2.5) return;   // squeezed between two things: stay
      pos.x = x; pos.z = z;
    }
  }
  function climb(dy) {
    let y = pos.y + dy; const under = list.filter(s => hits(s, pos.x, pos.z, radius(s) * .95) && !passing.has(s.id));
    for (const s of under) {
      if (dy > 0 && pos.y + HEAD <= s.y0 + .012) y = Math.min(y, s.y0 - HEAD);
      if (dy < 0 && feet(pos.y) >= s.y1 - .012) y = Math.max(y, s.y1 + BODY);
    }
    if (dy < 0 && pos.y > EYE + 1e-4 && y <= EYE) { y = EYE; rest = true; }          // coming down stops at eye level; press again to crouch
    if (dy > 0 && pos.y <= top) y = Math.min(y, top);                                  // the ceiling
    y = clamp(y, LOW, SKY);
    if (Math.abs(y - pos.y) > 1e-6 && !list.some(s => !passing.has(s.id) && level(s, y) && !level(s, pos.y) && hits(s, pos.x, pos.z, radius(s) * .95))) pos.y = y;
    for (const s of list) if (passing.has(s.id) && !(level(s, pos.y) && hits(s, pos.x, pos.z))) passing.delete(s.id);
  }
  const aim = () => { camera.position.copy(pos); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateMatrixWorld(); };
  function look(dx, dy, k = SENSE) { yaw -= dx * k; pitch = clamp(pitch - dy * k, -1.5, 1.5); turned += (Math.abs(dx) + Math.abs(dy)) * k; still = false; }

  // one frame; true = the view changed
  function step(dt) {
    const want = on ? FOV : fov0;
    if (Math.abs(camera.fov - want) > .01) { camera.fov += (want - camera.fov) * Math.min(1, dt * 9); if (Math.abs(camera.fov - want) < .05) camera.fov = want; camera.updateProjectionMatrix(); still = false; if (!on) return true; }
    if (!on) return false;
    refresh();
    const K = c => keys.has(c) ? 1 : 0, now = performance.now();
    const f = Math.min(1, K('KeyW') + (pad.f ? 1 : 0)) - Math.min(1, K('KeyS') + (pad.b ? 1 : 0)), s = Math.min(1, K('KeyD') + (pad.r ? 1 : 0)) - Math.min(1, K('KeyA') + (pad.l ? 1 : 0));
    const shift = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && !shiftUsed && now - shiftAt > 160, down = shift || K('KeyC') || pad.d, up = K('Space') || pad.u;
    if (!down) rest = false;
    look((K('ArrowRight') - K('ArrowLeft')) * 1.5 * dt, (K('ArrowDown') - K('ArrowUp')) * dt, 1);
    const l = Math.hypot(f, s) || 1, speed = run && f > 0 ? RUN : WALK;
    wish.set((-Math.sin(yaw) * f + Math.cos(yaw) * s) / l * speed, ((up ? 1 : 0) - (down && !rest ? 1 : 0)) * RISE, (-Math.cos(yaw) * f - Math.sin(yaw) * s) / l * speed);
    vel.lerp(wish, 1 - Math.exp(-dt * (wish.lengthSq() ? 14 : 18))); if (!wish.lengthSq() && vel.lengthSq() < 1e-4) vel.set(0, 0, 0);
    if (rest) vel.y = 0;
    const x = pos.x, y = pos.y, z = pos.z;
    if (vel.x || vel.z) slide(vel.x * dt, vel.z * dt);
    if (vel.y) climb(vel.y * dt); else if (passing.size) climb(0);
    const moved = Math.hypot(pos.x - x, pos.y - y, pos.z - z); turned += moved * .6;
    const changed = moved > 1e-6 || !still; still = true; aim(); return changed;
  }

  function enter({from, face, flat} = {}) {
    if (on) return; on = true; vel.set(0, 0, 0); passing.clear(); run = false; rest = false; still = false;
    camera.getWorldDirection(dir); yaw = face ?? (Math.hypot(dir.x, dir.z) < 1e-4 ? 0 : Math.atan2(-dir.x, -dir.z)); pitch = flat ? 0 : clamp(Math.asin(clamp(dir.y, -1, 1)), -1.2, 1.2);
    pos.copy(from || camera.position); pos.y = clamp(pos.y, LOW, SKY); refresh(true); aim(); onEnter?.();
  }
  function leave() {
    if (!on) return; on = false; keys.clear(); for (const k in pad) pad[k] = false; grab = null; still = false; free();
    camera.getWorldDirection(dir); onLeave?.(dir);
  }
  // the mouse disappears and turns the head, as in a game; Esc gives it back (the browser does that)
  function lock() {
    if (!on || locked || !sticky() || !canvas.requestPointerLock || !matchMedia('(pointer:fine)').matches || performance.now() - freed < 1300) return;
    try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {}
  }
  const free = () => { if (document.pointerLockElement === canvas) document.exitPointerLock(); };
  document.addEventListener('pointerlockchange', () => {
    const was = locked; locked = document.pointerLockElement === canvas; if (was === locked) return;
    if (locked && !on) return free();
    document.body.classList.toggle('aiming', locked); if (locked) { grab = null; refused = false; } else keys.clear(); if (!locked) freed = performance.now(); onLock?.(locked);
  });
  let refused = false; document.addEventListener('pointerlockerror', () => { if (performance.now() - freed > 2500 && !refused) { refused = true; onLock?.(false); } });   // some browsers do not allow it: drag instead
  document.addEventListener('mousemove', e => { if (locked && on) look(clamp(e.movementX, -180, 180), clamp(e.movementY, -180, 180)); });   // some mice report a wild jump now and then
  // while the mouse is hidden every click lands on the cross in the middle of the picture
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'click', 'contextmenu']) addEventListener(type, e => { if (!locked) return; const r = canvas.getBoundingClientRect(); Object.defineProperties(e, {clientX: {value: r.left + r.width / 2}, clientY: {value: r.top + r.height / 2}}); }, true);

  // without the hidden mouse (phones, or after Esc): drag to look round
  function hold(e) { if (!on || locked || grab) return; grab = {id: e.pointerId, x: e.clientX, y: e.clientY, k: e.pointerType === 'touch' ? .005 : .004}; canvas.setPointerCapture(e.pointerId); }
  canvas.addEventListener('pointermove', e => { if (!grab || grab.id !== e.pointerId) return; look(e.clientX - grab.x, e.clientY - grab.y, grab.k); grab.x = e.clientX; grab.y = e.clientY; });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, e => { if (grab?.id === e.pointerId) grab = null; });

  addEventListener('keydown', e => {
    const c = e.code; if (!MOVES.has(c)) { if (on && keys.size) shiftUsed = true; return; }
    if (/^Arrow/.test(c) && (!on || e.shiftKey || !allow(e, on))) { shiftUsed = true; return; }   // the chosen piece takes it; Shift + arrow is not "go down"
    if (e.metaKey || e.ctrlKey || e.altKey || !allow(e, on)) return;
    if (/^Shift/.test(c)) { if (on && !e.repeat) { shiftAt = performance.now(); shiftUsed = false; keys.add(c); } return; }
    e.preventDefault(); if (document.activeElement?.tagName === 'BUTTON') document.activeElement.blur();   // Space would press it
    if (!on) enter(where()); if (!e.repeat) lock();
    if (c === 'KeyW' && !e.repeat) { const t = performance.now(); run = t - lastW < 300; lastW = t; }
    keys.add(c);
  });
  addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyW') run = false; if (/^Shift/.test(e.code)) shiftUsed = false; });
  addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => keys.clear());
  canvas.addEventListener('pointerdown', () => { turned = 0; shiftUsed = true; }, true);

  // the orbiting camera keeps to the same world: inside the hall, above the floor, not inside a wall
  function contain(target) {
    target.x = clamp(target.x, box.x0, box.x1); target.z = clamp(target.z, box.z0, box.z1); target.y = clamp(target.y, 0, 5);
    const p = camera.position, ox = p.x - target.x, oy = p.y - target.y, oz = p.z - target.z; let t = 1;
    if (p.x > box.x1) t = Math.min(t, (box.x1 - target.x) / ox); if (p.x < box.x0) t = Math.min(t, (box.x0 - target.x) / ox);
    if (p.z > box.z1) t = Math.min(t, (box.z1 - target.z) / oz); if (p.z < box.z0) t = Math.min(t, (box.z0 - target.z) / oz);
    if (t < 1) p.set(target.x + ox * t, target.y + oy * t, target.z + oz * t);
    if (p.y < .12) p.y = .12;
    refresh(); let hit = false;
    for (let k = 0; k < 6; k++) { let again = false; for (const s of list) if (p.y > s.y0 - .06 && p.y < s.y1 + .06) { const m = hits(s, p.x, p.z, SLIM); if (m && Math.hypot(m[0], m[1]) > 1e-5) { p.x += m[0]; p.z += m[1]; again = hit = true; } } if (!again) break; }
    if (hit || t < 1) camera.lookAt(target);
  }
  return {step, enter, leave, look, lock, free, hold, contain, pad, keys, pos, fov0, refresh: () => refresh(true), solids: () => list, passing,
    get on() { return on; }, get locked() { return locked; }, get turned() { return turned; }, get freed() { return freed; }, get refused() { return refused; }, get busy() { return on && (!still || vel.lengthSq() > 0 || keys.size > 0) || camera.fov !== (on ? FOV : fov0); },
    get yaw() { return yaw; }, set yaw(v) { yaw = v; still = false; }, get pitch() { return pitch; }, set pitch(v) { pitch = v; still = false; }};
}
