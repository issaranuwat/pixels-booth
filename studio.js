// Booth styling for "จัดบูธเอง": floor finish, wall colour, wall shape and wall height, saved per layout.
import {EMPTY,presetOf} from './presets.js';
import {save as persist,get as stored} from './projects.js';
import * as THREE from 'three';

const MAX_H = 2.40;   // mall rule: nothing above 2,400 mm from the mall floor
const MIN_H = 1.80;
export const WALL0 = {back: 2.8, side: 1.1};   // wall lengths as designed
export const RADIUS = [0.15, 0.60];   // curved wall corner, to the middle of the wall

export const FLOORS = [
  ['', 'ตามแบบ'], ['oak', 'ลามิเนตโอ๊ก'], ['walnut', 'ไม้วอลนัท'], ['white', 'อีพ็อกซี่ขาว'],
  ['concrete', 'ปูนขัดมัน'], ['terrazzo', 'หินขัด'], ['carpet', 'พรมเทาเข้ม']
];
export const WALLS = [
  ['', 'ตามแบบ', null], ['white', 'ขาวด้าน', 0xf1f0ec], ['cream', 'ครีม', 0xe7dfd0], ['greige', 'เทาอุ่น', 0xb9b2a6],
  ['graphite', 'กราไฟต์', 0x2a2c31], ['sage', 'เขียวเสจ', 0x9aa590], ['teal', 'เขียว CI', 0x00a9ac], ['oak', 'ไม้โอ๊ก', null]
];
// booth footprint: the 3 × 3 m space grows to the right (+x) and towards the aisle (+z)
export const SIZES = [['3x3', '3 × 3 ม.', 3, 3], ['6x3', '6 × 3 ม.', 6, 3], ['6x6', '6 × 6 ม.', 6, 6], ['9x3', '9 × 3 ม.', 9, 3], ['9x6', '9 × 6 ม.', 9, 6], ['12x6', '12 × 6 ม.', 12, 6]];
// 'WxD' in metres, 10 cm steps: up to 16 wide × 15 deep (the mall hall; columns inside the booth hide themselves)
export const SIZE_LIMIT = {w: [3, 16], d: [3, 15]};
export function parseSize(id) {
  const m = /^(\d+(?:\.\d+)?)x(\d+(?:\.\d+)?)$/.exec(id || '');
  if (!m) return [3, 3];
  const c = (v, [lo, hi]) => Math.min(hi, Math.max(lo, Math.round(+v * 10) / 10));
  return [c(m[1], SIZE_LIMIT.w), c(m[2], SIZE_LIMIT.d)];
}
export const SHAPES = [
  ['L', 'ตัว L มุมฉาก'], ['round', 'ตัว L มุมโค้ง'], ['U', 'โค้งเว้า 2 ข้าง'], ['I', 'ผนังหลังอย่างเดียว'], ['N', 'ไม่มีผนัง']   // the last one only in a booth built from scratch
];

function canvasTex(size, draw, repeat) {
  const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); t.anisotropy = 8;
  return t;
}
function speckle(g, n, colors, rmin, rmax, seed) {
  let s = seed; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < n; i++) { g.fillStyle = colors[Math.floor(r() * colors.length)]; g.beginPath(); g.ellipse(r() * g.canvas.width, r() * g.canvas.height, rmin + r() * (rmax - rmin), rmin + r() * (rmax - rmin), r() * 3, 0, 7); g.fill(); }
}

export function createStudio({scene, oakTex, walls, headerLogo, laminate, invalidate, onChange, onBefore}) {
  const key = id => 'pixels.style.v1.' + id;
  const defaults = id => ({floor: '', wall: '', shape: 'L', h: MAX_H, size: '3x3', ...presetOf(id)?.s});
  const memory = new Map();
  let layout = null, info = null;

  // ---- floor finishes ----
  const oakFloor = oakTex.clone(); oakFloor.needsUpdate = true; oakFloor.wrapS = oakFloor.wrapT = THREE.RepeatWrapping; oakFloor.repeat.set(3, 3); oakFloor.rotation = Math.PI / 2;
  const concrete = canvasTex(512, (g, n) => {
    g.fillStyle = '#9d9b97'; g.fillRect(0, 0, n, n);
    speckle(g, 2600, ['rgba(70,68,64,.08)', 'rgba(255,255,255,.07)', 'rgba(120,115,108,.1)'], 4, 26, 11);
    speckle(g, 5000, ['rgba(40,40,40,.12)', 'rgba(255,255,255,.12)'], 0.4, 1.4, 5);
  }, 2);
  const terrazzo = canvasTex(512, (g, n) => {
    g.fillStyle = '#e4e1db'; g.fillRect(0, 0, n, n);
    speckle(g, 900, ['#b9b4ab', '#8f8a82', '#d0c8bb', '#6f6c68', '#f4f2ee'], 1.5, 6, 23);
    speckle(g, 140, ['#a39d93', '#c9c1b4', '#5e5c59'], 6, 11, 41);
  }, 6);
  const carpetBump = canvasTex(256, (g, n) => { g.fillStyle = '#808080'; g.fillRect(0, 0, n, n); speckle(g, 9000, ['#5a5a5a', '#a8a8a8'], 0.4, 1.1, 3); }, 10);
  const pm = o => new THREE.MeshPhysicalMaterial(o);
  const floorMats = {
    oak: pm({map: oakFloor, roughness: 0.52, clearcoat: 0.12, clearcoatRoughness: 0.4, envMapIntensity: 0.6}),
    walnut: pm({map: oakFloor, color: 0x6f5340, roughness: 0.48, clearcoat: 0.18, clearcoatRoughness: 0.35, envMapIntensity: 0.6}),
    white: pm({color: 0xf0efeb, roughness: 0.14, clearcoat: 0.8, clearcoatRoughness: 0.1, envMapIntensity: 0.85}),
    concrete: pm({map: concrete, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.35, envMapIntensity: 0.55}),
    terrazzo: pm({map: terrazzo, roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.18, envMapIntensity: 0.7}),
    carpet: pm({color: 0x45484d, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x8a8d93), sheenRoughness: 0.85, bumpMap: carpetBump, bumpScale: 0.0015, envMapIntensity: 0.2})
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.79, 2.79), floorMats.oak);
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.04 + 0.0012; floor.receiveShadow = true; floor.visible = false; floor.name = 'Style floor';
  scene.add(floor);

  // ---- bigger booth: extra platform slabs (same finish as the original platform) ----
  const ext = new THREE.Group(); ext.name = 'Style platform'; scene.add(ext);
  let platformMat = null, edgeMat = null, pb = null;
  function sizeBooth(id) {
    const [W, D] = parseSize(id);
    ext.children.forEach(o=>o.geometry.dispose());ext.clear();
    if (!platformMat) {
      const p = scene.getObjectByName('Platform');
      platformMat = p?.material || new THREE.MeshStandardMaterial({color: 0xe9e7e2, roughness: 0.7});
      edgeMat = platformMat;
      pb = p ? new THREE.Box3().setFromObject(p) : new THREE.Box3(new THREE.Vector3(-1.4, 0, -1.4), new THREE.Vector3(1.4, 0.04, 1.4));
    }
    const e = 1.5 - pb.max.x, top = pb.max.y;   // margin of the 3 m space around the platform
    const slab = (x0, x1, z0, z1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, top, z1 - z0), platformMat);
      m.position.set((x0 + x1) / 2, top / 2, (z0 + z1) / 2); m.receiveShadow = true; m.castShadow = false; m.layers.enable(1); ext.add(m);
    };
    // one continuous platform: same depth and edge margin as the original slab, overlapping it slightly
    if (W > 3) slab(pb.max.x - 0.03, -1.5 + W - e, pb.min.z, pb.max.z);
    if (D > 3) slab(pb.min.x, -1.5 + W - e, pb.max.z - 0.03, -1.5 + D - e);
    // floor finish covers the whole platform
    floor.geometry.dispose(); floor.geometry = new THREE.PlaneGeometry(W - 2 * e - 0.01, D - 2 * e - 0.01);
    floor.position.x = (W - 3) / 2; floor.position.z = (D - 3) / 2;
    globalThis.boothBounds = {minX: -1.4, maxX: -1.5 + W - 0.1, minZ: -1.4, maxZ: -1.5 + D - 0.1};
    globalThis.fitMall?.(globalThis.boothBounds);   // hall columns standing inside the booth step aside
    globalThis.boothSize = {W, D};
    return {W, D};
  }

  const mmText = v => Math.round(v * 1000).toLocaleString('en-US');
  // ---- wall paint ----
  const wallMats = {};
  for (const [id, , color] of WALLS) if (id) wallMats[id] = id === 'oak'
    ? pm({map: (() => { const t = oakTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.rotation = Math.PI / 2; return t; })(), roughness: 0.55, envMapIntensity: 0.5})
    : pm({color, roughness: 0.84, envMapIntensity: 0.35});

  // ---- generated (curved) walls ----
  const gen = new THREE.Group(); gen.name = 'Style walls'; scene.add(gen);
  let len = {...WALL0}, curved = null;   // the generated wall: meshes, centre line, radius, flat stretch of the back wall
  function measure() {
    if (info) return info;
    const [back, side] = ['Back wall', 'Side wall'].map(n => walls.filter(o => o.name.replace(/_/g, ' ').startsWith(n)));
    const keep = o => { o.userData.st = {sy: o.scale.y, py: o.position.y, sx: o.scale.x, px: o.position.x, sz: o.scale.z, pz: o.position.z}; };
    walls.forEach(keep);
    const bb = new THREE.Box3(), sb = new THREE.Box3();
    back.forEach(o => bb.expandByObject(o)); side.forEach(o => sb.expandByObject(o));
    // black skirting under both walls (kept straight in the glb): replaced by a curved one with the curved wall
    const skirt = []; scene.traverse(o => { if (o.isMesh && /^(Back|Side) wall base/.test(o.name.replace(/_/g, ' '))) skirt.push(o); });
    skirt.forEach(keep);
    const kb = new THREE.Box3(); skirt.forEach(o => kb.expandByObject(o));
    info = {back, side, skirt, kb, bb, sb, bottom: Math.min(bb.min.y, sb.min.y), top: bb.max.y, t: bb.max.z - bb.min.z};
    return info;
  }
  // wall lengths: a number, or 'full' = as long as the raised floor (then they follow the booth size)
  const lengths = s => {
    const [W, D] = parseSize(s.size), pick = (v, was, max) => v === 'full' ? max : Math.min(max, Math.max(0.5, v || was));
    return {back: pick(s.bw, WALL0.back, W - 0.2), side: pick(s.sl, WALL0.side, D - 0.2)};
  };
  const radius = s => Math.min(RADIUS[1], Math.max(RADIUS[0], s.r || (s.shape === 'U' ? 0.55 : 0.25)));
  function centerline(shape, R) {
    const {bb, sb, t} = info;
    const cz = (bb.min.z + bb.max.z) / 2, cx = (sb.min.x + sb.max.x) / 2, rx = bb.min.x + len.back - t / 2, fz = sb.min.z + len.side;
    const pts = [], arc = (ox, oz, r, a0, a1) => { for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14; pts.push([ox + Math.cos(a) * r, oz + Math.sin(a) * r]); } };
    pts.push([cx, fz]);
    arc(cx + R, cz + R, R, Math.PI, Math.PI * 1.5);
    if (shape === 'U') { arc(rx - R, cz + R, R, Math.PI * 1.5, Math.PI * 2); pts.push([rx, cz + Math.max(R + 0.2, 0.75)]); }
    else pts.push([bb.min.x + len.back, cz]);
    return pts;
  }
  function wallGeometry(pts, t, bottom, top, over = 0) {
    const L = [], Rr = [];
    if (over) {   // skirting runs a hair past both ends, like the straight one
      const push = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + (a[0] - b[0]) / l * over, a[1] + (a[1] - b[1]) / l * over]; };
      pts = [push(pts[0], pts[1]), ...pts.slice(1, -1), push(pts.at(-1), pts.at(-2))];
    }
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      let dx = b[0] - a[0], dz = b[1] - a[1]; const l = Math.hypot(dx, dz); dx /= l; dz /= l;
      L.push(new THREE.Vector2(p[0] - dz * t / 2, p[1] + dx * t / 2)); Rr.push(new THREE.Vector2(p[0] + dz * t / 2, p[1] - dx * t / 2));
    });
    const shape = new THREE.Shape([...L, ...Rr.reverse()]);
    const geo = new THREE.ExtrudeGeometry(shape, {depth: top - bottom, bevelEnabled: false, curveSegments: 1});
    geo.rotateX(Math.PI / 2); geo.translate(0, top, 0); geo.computeVertexNormals();
    return geo;
  }

  function load(id) {
    if (!memory.has(id)) {
      let s = defaults(id);
      try { s = {...s, ...stored(id,'s')}; } catch {}
      memory.set(id, s);
    }
    return memory.get(id);
  }
  function save(id, s) { memory.set(id, s); try { persist(id,'s',s); } catch {} }

  // called by the page right after each layout placement (walls already shown or hidden for the layout)
  function apply(current) {
    layout = current;
    const s = load(layout.id), m = measure();
    if (s.shape === 'N') walls.concat(m.skirt).forEach(o => { o.visible = false; });
    const wallsOn = walls.some(o => o.visible);
    const h = Math.min(MAX_H, Math.max(MIN_H, s.h || MAX_H));
    // straight walls: resize the original panels, keep their foot on the platform
    len = lengths(s);
    globalThis.boothWalls = wallsOn ? {...len, t: m.t, h: h - m.bottom, shape: s.shape} : null;
    // both walls grow from the back-left corner
    for (const o of [...walls, ...m.skirt]) {
      const st = o.userData.st, isBack = /^Back/.test(o.name);
      if (isBack) { o.scale.x = st.sx * len.back / WALL0.back; o.position.x = st.px + (len.back - WALL0.back) / 2; }
      else { o.scale.z = st.sz * len.side / WALL0.side; o.position.z = st.pz + (len.side - WALL0.side) / 2; }
      o.updateMatrixWorld(true);
    }
    wallMats.oak.map.repeat.set(2 * len.back / WALL0.back, 1);
    walls.forEach(o => {
      const st = o.userData.st; o.scale.y = st.sy; o.position.y = st.py; o.updateMatrixWorld(true);
      if (h < m.top - 0.001) {
        const b0 = new THREE.Box3().setFromObject(o);
        o.scale.y = st.sy * (h - b0.min.y) / (b0.max.y - b0.min.y); o.updateMatrixWorld(true);
        const b1 = new THREE.Box3().setFromObject(o); o.position.y += b0.min.y - b1.min.y; o.updateMatrixWorld(true);
      }
      if (s.wall) o.material = wallMats[s.wall];
    });
    // header logo stays the same distance below the top edge
    headerLogo.forEach(o => { o.position.y += h - m.top; o.updateMatrixWorld(true); });
    gen.children.forEach(o=>o.geometry.dispose());gen.clear(); curved = null;
    if (wallsOn && (s.shape === 'round' || s.shape === 'U')) {
      m.back.concat(m.side, m.skirt).forEach(o => { o.visible = false; });
      const mat = s.wall ? wallMats[s.wall] : m.back[0].material, R = radius(s), path = centerline(s.shape, R);
      const w = new THREE.Mesh(wallGeometry(path, m.t, m.bottom, h), mat);
      w.castShadow = w.receiveShadow = true; w.name = 'Style wall';
      const k = new THREE.Mesh(wallGeometry(path, m.t + 0.006, m.kb.min.y, m.kb.max.y, 0.001), m.skirt[0]?.material || mat);
      k.receiveShadow = true; k.name = 'Style wall skirting';
      const mid = new THREE.Box3().setFromObject(w).getCenter(new THREE.Vector3());
      for (const o of [w, k]) { o.geometry.translate(-mid.x, 0, -mid.z); o.position.set(mid.x, 0, mid.z); }
      gen.add(w, k); gen.updateMatrixWorld(true);
      const flat = [m.sb.min.x + m.t / 2 + R, m.bb.min.x + len.back - (s.shape === 'U' ? m.t / 2 + R : 0)];
      let length = 0; path.forEach((p, i) => { if (i) length += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]); });
      curved = {shape: s.shape, parts: [w, k], path, t: m.t, r: R, flat, face: m.bb.max.z, length, h: h - m.bottom,
        size: [len.back, Math.max(len.side, s.shape === 'U' ? Math.max(R + 0.2, 0.75) + m.t / 2 : 0), h - m.bottom]};
    } else if (wallsOn && s.shape === 'I') m.side.concat(m.skirt.filter(o => /^Side/.test(o.name))).forEach(o => { o.visible = false; });
    globalThis.boothCurve = curved;
    // footprint + floor finish
    const {W, D} = sizeBooth(s.size);
    // a bigger booth keeps the layout's oak laminate: the overlay carries it over the whole platform
    const finish = s.floor || ((W > 3 || D > 3) && laminate?.visible ? 'oak' : '');
    floor.visible = !!finish;
    if (finish) { floor.material = floorMats[finish]; if (laminate) laminate.visible = false; }
    globalThis.boothWallNote = wallsOn
      ? `ผนัง${SHAPES.find(x => x[0] === s.shape)[1]} หลังยาว ${mmText(len.back)}${s.shape === 'I' ? '' : ' ข้างยาว ' + mmText(len.side)}${curved ? ' รัศมีมุม ' + mmText(curved.r) : ''} สูง ${Math.round((h - 0.04) * 1000).toLocaleString('en-US')} + พื้นยก 40 = ${Math.round(h * 1000).toLocaleString('en-US')} มม. จากพื้นห้าง`
      : 'แปลนนี้ไม่มีผนัง • ความสูงรวมไม่เกิน 2,400 มม. จากพื้นห้าง';
    if (W > 3 || D > 3) globalThis.boothWallNote += ` • บูธขยายเป็น ${W} × ${D} ม.`;
    globalThis.boothWallFinish = s.wall ? WALLS.find(x => x[0] === s.wall)[1] : '';
    invalidate();
  }

  // ---- panel UI ----
  const panel = document.querySelector('#stylePanel');
  function render() {
    if (!layout || !panel) return;
    const s = load(layout.id);
    const sw = (list, field) => list.map(([id, label, color]) => {
      const bg = field === 'floor' ? `var(--fl-${id || 'def'})` : color != null ? '#' + color.toString(16).padStart(6, '0') : id === 'oak' ? 'var(--fl-oak)' : 'var(--fl-def)';
      return `<button data-${field}="${id}" aria-pressed="${s[field] === id}" title="${label}"><i style="background:${bg}"></i>${label}</button>`;
    }).join('');
    panel.querySelector('#stFloor').innerHTML = sw(FLOORS, 'floor');
    panel.querySelector('#stWall').innerHTML = sw(WALLS, 'wall');
    panel.querySelector('#stSize').innerHTML = SIZES.map(([id, label]) => `<button data-size="${id}" aria-pressed="${(s.size || '3x3') === id}">${label}</button>`).join('');
    const [W, D] = parseSize(s.size);
    const inW = panel.querySelector('#stW'), inD = panel.querySelector('#stD');
    if (document.activeElement !== inW) inW.value = W;
    if (document.activeElement !== inD) inD.value = D;
    panel.querySelector('#stShape').innerHTML = SHAPES.filter(x => x[0] !== 'N' || EMPTY(layout.id)).map(([id, label]) => `<button data-shape="${id}" aria-pressed="${s.shape === id}">${label}</button>`).join('');
    const hasWall = !!globalThis.boothWalls, now = lengths(s);
    panel.querySelector('#stLen').hidden = !hasWall;
    for (const [id, key, v, max] of [['stBW', 'bw', now.back, W - 0.2], ['stSL', 'sl', now.side, D - 0.2]]) {
      const el = panel.querySelector('#' + id), full = panel.querySelector(`[data-full="${key}"]`);
      el.max = Math.round(max * 1000); if (document.activeElement !== el) el.value = Math.round(v * 1000);
      el.closest('.len').hidden = key === 'sl' && s.shape === 'I';
      full.setAttribute('aria-pressed', Math.abs(v - max) < 0.0005);
    }
    const cr = panel.querySelector('#stRrow'), rr = panel.querySelector('#stR'), curvy = s.shape === 'round' || s.shape === 'U';
    if (cr) { cr.hidden = !curvy; rr.value = Math.round(radius(s) * 1000); panel.querySelector('#stRv').textContent = rr.value + ' มม.'; }
    const r = panel.querySelector('#stH'); r.value = Math.round(s.h * 1000);
    panel.querySelector('#stHv').textContent = Math.round(s.h * 1000).toLocaleString('en-US') + ' มม.';
    panel.querySelector('#stNote').textContent = layout && walls.some(o => o.visible) || gen.children.length ? '' : EMPTY(layout.id) ? 'ตอนนี้ไม่มีผนัง เลือกทรงผนังด้านบนเพื่อเพิ่มได้' : 'แบบ ' + layout.id + ' ไม่มีผนัง เลือกได้แค่พื้น (ผนังใช้กับแบบ A C D F G)';
  }
  function change(patch) {
    const prev = {...load(layout.id)};
    const s = {...prev, ...patch};
    if (JSON.stringify(s) === JSON.stringify(prev)) return;
    onBefore?.(prev);   // lets the editor undo / redo style changes
    save(layout.id, s);
    onChange({size: prev.size !== s.size, wall: ['shape', 'r', 'bw', 'sl', 'size'].some(k => prev[k] !== s[k]), prev});   // the page re-runs placement + apply()
    render();
  }
  if (panel) {
    panel.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('floor' in b.dataset) change({floor: b.dataset.floor});
      else if ('wall' in b.dataset) change({wall: b.dataset.wall});
      else if ('shape' in b.dataset) change({shape: b.dataset.shape, r: undefined});
      else if ('size' in b.dataset) change({size: b.dataset.size});
      else if ('full' in b.dataset) change({[b.dataset.full]: b.getAttribute('aria-pressed') === 'true' ? undefined : 'full'});
      else if (b.id === 'stReset') change(defaults(layout.id));
      else if (b.id === 'stClose') panel.hidden = true;
    });
    const r = panel.querySelector('#stH');
    r.min = MIN_H * 1000; r.max = MAX_H * 1000; r.step = 50;
    r.addEventListener('input', () => { panel.querySelector('#stHv').textContent = Number(r.value).toLocaleString('en-US') + ' มม.'; });
    r.addEventListener('change', () => change({h: Number(r.value) / 1000}));
    for (const [id, key] of [['stBW', 'bw'], ['stSL', 'sl']]) {
      const el = panel.querySelector('#' + id);
      el.addEventListener('change', () => { const v = Number(el.value) / 1000; if (v > 0) change({[key]: Math.round(v * 100) / 100}); else render(); });
    }
    const rr = panel.querySelector('#stR');
    if (rr) {
      rr.min = RADIUS[0] * 1000; rr.max = RADIUS[1] * 1000; rr.step = 10;
      rr.addEventListener('input', () => { panel.querySelector('#stRv').textContent = rr.value + ' มม.'; });
      rr.addEventListener('change', () => change({r: Number(rr.value) / 1000}));
    }
    // custom booth size, half-metre steps
    const sw = panel.querySelector('#stW'), sd = panel.querySelector('#stD');
    sw.min = SIZE_LIMIT.w[0]; sw.max = SIZE_LIMIT.w[1]; sd.min = SIZE_LIMIT.d[0]; sd.max = SIZE_LIMIT.d[1];
    const custom = () => { const [W, D] = parseSize(`${Number(sw.value) || 3}x${Number(sd.value) || 3}`); change({size: `${W}x${D}`}); };
    sw.addEventListener('change', custom); sd.addEventListener('change', custom);
  }
  return {
    overlay:()=>floor.visible, curve:()=>curved, apply, render,
    patch: (id, p) => save(id, {...load(id), ...p}),
    get: id => ({...load(id)}),
    set: (id, s) => save(id, {...defaults(id), ...s}),
    isDefault: id => JSON.stringify({...defaults(id), ...load(id)}) === JSON.stringify(defaults(id))
  };
}
