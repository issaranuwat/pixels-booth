// Booth styling for "จัดบูธเอง": floor finish, wall colour, wall shape and wall height, saved per layout.
import * as THREE from 'three';

const MAX_H = 2.40;   // mall rule: nothing above 2,400 mm from the mall floor
const MIN_H = 1.80;

export const FLOORS = [
  ['', 'ตามแบบ'], ['oak', 'ลามิเนตโอ๊ก'], ['walnut', 'ไม้วอลนัท'], ['white', 'อีพ็อกซี่ขาว'],
  ['concrete', 'ปูนขัดมัน'], ['terrazzo', 'หินขัด'], ['carpet', 'พรมเทาเข้ม']
];
export const WALLS = [
  ['', 'ตามแบบ', null], ['white', 'ขาวด้าน', 0xf1f0ec], ['cream', 'ครีม', 0xe7dfd0], ['greige', 'เทาอุ่น', 0xb9b2a6],
  ['graphite', 'กราไฟต์', 0x2a2c31], ['sage', 'เขียวเสจ', 0x9aa590], ['teal', 'เขียว CI', 0x00a9ac], ['oak', 'ไม้โอ๊ก', null]
];
export const SHAPES = [
  ['L', 'ตัว L มุมฉาก'], ['round', 'ตัว L มุมโค้ง'], ['U', 'โค้งเว้า 2 ข้าง'], ['I', 'ผนังหลังอย่างเดียว']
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

export function createStudio({scene, oakTex, walls, headerLogo, laminate, invalidate, onChange}) {
  const key = id => 'pixels.style.v1.' + id;
  const defaults = () => ({floor: '', wall: '', shape: 'L', h: MAX_H});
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

  // ---- wall paint ----
  const wallMats = {};
  for (const [id, , color] of WALLS) if (id) wallMats[id] = id === 'oak'
    ? pm({map: (() => { const t = oakTex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); t.rotation = Math.PI / 2; return t; })(), roughness: 0.55, envMapIntensity: 0.5})
    : pm({color, roughness: 0.84, envMapIntensity: 0.35});

  // ---- generated (curved) walls ----
  const gen = new THREE.Group(); gen.name = 'Style walls'; scene.add(gen);
  function measure() {
    if (info) return info;
    const [back, side] = ['Back wall', 'Side wall'].map(n => walls.filter(o => o.name.replace(/_/g, ' ').startsWith(n)));
    walls.forEach(o => { o.userData.st = {sy: o.scale.y, py: o.position.y}; });
    const bb = new THREE.Box3(), sb = new THREE.Box3();
    back.forEach(o => bb.expandByObject(o)); side.forEach(o => sb.expandByObject(o));
    info = {back, side, bb, sb, bottom: Math.min(bb.min.y, sb.min.y), top: bb.max.y, t: bb.max.z - bb.min.z};
    return info;
  }
  function centerline(shape) {
    const {bb, sb, t} = info;
    const cz = (bb.min.z + bb.max.z) / 2, cx = (sb.min.x + sb.max.x) / 2, rx = bb.max.x - t / 2, fz = sb.max.z;
    const pts = [], arc = (ox, oz, r, a0, a1) => { for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14; pts.push([ox + Math.cos(a) * r, oz + Math.sin(a) * r]); } };
    const R = shape === 'U' ? 0.55 : 0.4;
    pts.push([cx, fz]);
    arc(cx + R, cz + R, R, Math.PI, Math.PI * 1.5);
    if (shape === 'U') { arc(rx - R, cz + R, R, Math.PI * 1.5, Math.PI * 2); pts.push([rx, cz + R + 0.2]); }
    else pts.push([bb.max.x, cz]);
    return pts;
  }
  function wallGeometry(pts, t, bottom, top) {
    const L = [], Rr = [];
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
      let s = defaults();
      try { s = {...s, ...JSON.parse(localStorage.getItem(key(id)) || '{}')}; } catch {}
      memory.set(id, s);
    }
    return memory.get(id);
  }
  function save(id, s) { memory.set(id, s); try { localStorage.setItem(key(id), JSON.stringify(s)); } catch {} }

  // called by the page right after each layout placement (walls already shown or hidden for the layout)
  function apply(current) {
    layout = current;
    const s = load(layout.id), m = measure();
    const wallsOn = walls.some(o => o.visible);
    const h = Math.min(MAX_H, Math.max(MIN_H, s.h || MAX_H));
    // straight walls: resize the original panels, keep their foot on the platform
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
    gen.clear();
    if (wallsOn && (s.shape === 'round' || s.shape === 'U')) {
      m.back.concat(m.side).forEach(o => { o.visible = false; });
      const mat = s.wall ? wallMats[s.wall] : m.back[0].material;
      const w = new THREE.Mesh(wallGeometry(centerline(s.shape), m.t, m.bottom, h), mat);
      w.castShadow = w.receiveShadow = true; w.name = 'Style wall'; gen.add(w);
    } else if (wallsOn && s.shape === 'I') m.side.forEach(o => { o.visible = false; });
    // floor finish
    floor.visible = !!s.floor;
    if (s.floor) { floor.material = floorMats[s.floor]; if (laminate) laminate.visible = false; }
    globalThis.boothWallNote = wallsOn
      ? `ผนัง${SHAPES.find(x => x[0] === s.shape)[1]} สูง ${Math.round((h - 0.04) * 1000).toLocaleString('en-US')} + พื้นยก 40 = ${Math.round(h * 1000).toLocaleString('en-US')} มม. จากพื้นห้าง`
      : 'แปลนนี้ไม่มีผนัง • ความสูงรวมไม่เกิน 2,400 มม. จากพื้นห้าง';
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
    panel.querySelector('#stShape').innerHTML = SHAPES.map(([id, label]) => `<button data-shape="${id}" aria-pressed="${s.shape === id}">${label}</button>`).join('');
    const r = panel.querySelector('#stH'); r.value = Math.round(s.h * 1000);
    panel.querySelector('#stHv').textContent = Math.round(s.h * 1000).toLocaleString('en-US') + ' มม.';
    panel.querySelector('#stNote').textContent = layout && walls.some(o => o.visible) || gen.children.length ? '' : 'แบบ ' + layout.id + ' ไม่มีผนัง เลือกได้แค่พื้น (ผนังใช้กับแบบ A C D F G)';
  }
  function change(patch) {
    const s = {...load(layout.id), ...patch};
    save(layout.id, s);
    onChange();   // the page re-runs placement + apply()
    render();
  }
  if (panel) {
    panel.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if ('floor' in b.dataset) change({floor: b.dataset.floor});
      else if ('wall' in b.dataset) change({wall: b.dataset.wall});
      else if ('shape' in b.dataset) change({shape: b.dataset.shape});
      else if (b.id === 'stReset') change(defaults());
      else if (b.id === 'stClose') panel.hidden = true;
    });
    const r = panel.querySelector('#stH');
    r.min = MIN_H * 1000; r.max = MAX_H * 1000; r.step = 50;
    r.addEventListener('input', () => { panel.querySelector('#stHv').textContent = Number(r.value).toLocaleString('en-US') + ' มม.'; });
    r.addEventListener('change', () => change({h: Number(r.value) / 1000}));
  }
  return {
    apply, render,
    get: id => ({...load(id)}),
    set: (id, s) => save(id, {...defaults(), ...s}),
    isDefault: id => JSON.stringify(load(id)) === JSON.stringify(defaults())
  };
}
