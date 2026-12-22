// The shopping mall around the booth, after photos of the real places: a white ceiling with a dark open oval over the
// pop-up area, pale polished terrazzo, a ring of broken-marble mosaic round a grey carpet, round concrete columns and lit shops.
// Cheap on purpose: no lights of its own, shop interiors are one painted picture, everything repeated is instanced.
import * as THREE from 'three';

// Inner faces of the hall (m). The booth's back-left corner stays near (-1.5, -1.5) and grows to +x / +z.
export const HALL = {minX: -21, maxX: 25, minZ: -11, maxZ: 25, high: 4.3};
const midX = (HALL.minX + HALL.maxX) / 2, midZ = (HALL.minZ + HALL.maxZ) / 2;

function random(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function picture(w, h, paint, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.setScalar(repeat); }
  return t;
}
const lit = (color, roughness = 0.65, more = {}) => new THREE.MeshStandardMaterial({color, roughness, envMapIntensity: 0.45, ...more});
const glow = (color, more = {}) => new THREE.MeshBasicMaterial({color, ...more});

// ---- floors ----
// pale terrazzo with fine chips and hairline joints; one picture = 2.4 m
export const terrazzo = size => picture(1024, 1024, (g, w) => {
  const r = random(11); g.fillStyle = '#dcd8d1'; g.fillRect(0, 0, w, w);
  const tones = ['#c3beb6', '#b2ada6', '#efece7', '#cfc6ba', '#a09b95', '#e8e4dd'];
  for (let i = 0; i < 5200; i++) { const s = 1 + r() * r() * 5; g.fillStyle = tones[Math.floor(r() * 6)]; g.beginPath(); g.ellipse(r() * w, r() * w, s, s * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = '#b9b3aa'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, w); g.moveTo(0, w / 2); g.lineTo(w, w / 2); g.stroke();
}, size / 2.4);
// broken grey marble set in white grout; one picture = 3 m, tiles without a seam
const mosaic = () => picture(1024, 1024, (g, w) => {
  const r = random(29), n = 9, cell = w / n, seeds = [];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) seeds.push([(i + 0.1 + r() * 0.8) * cell, (j + 0.1 + r() * 0.8) * cell, r()]);
  g.fillStyle = '#efece6'; g.fillRect(0, 0, w, w);
  const near = []; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) for (const s of seeds) near.push([s[0] + di * w, s[1] + dj * w, s[2]]);
  for (const s of near) {
    if (s[0] < -cell * 2 || s[0] > w + cell * 2 || s[1] < -cell * 2 || s[1] > w + cell * 2) continue;
    let poly = [[s[0] - cell * 2, s[1] - cell * 2], [s[0] + cell * 2, s[1] - cell * 2], [s[0] + cell * 2, s[1] + cell * 2], [s[0] - cell * 2, s[1] + cell * 2]];
    for (const o of near) {   // keep the side nearer to this stone, less half a grout line
      const dx = o[0] - s[0], dy = o[1] - s[1], d = Math.hypot(dx, dy); if (d < 1e-6 || d > cell * 4) continue;
      const side = p => (p[0] - s[0]) * dx / d + (p[1] - s[1]) * dy / d - (d / 2 - 5.5), out = [];
      for (let k = 0; k < poly.length; k++) { const a = poly[k], b = poly[(k + 1) % poly.length], da = side(a), db = side(b); if (da <= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
      poly = out; if (poly.length < 3) break;
    }
    if (poly.length < 3) continue;
    const v = 138 + Math.floor(s[2] * 40); g.save(); g.beginPath(); poly.forEach((p, k) => k ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fillStyle = `rgb(${v},${v - 2},${v - 5})`; g.fill(); g.clip();
    const a = s[2] * 6.3; g.lineWidth = 5; for (let k = -3; k < 4; k += 2) { g.strokeStyle = k > 0 ? '#ffffff1c' : '#4a464014'; const u = k * 15 + s[2] * 22; g.beginPath(); g.moveTo(s[0] + Math.cos(a) * -160 - Math.sin(a) * u, s[1] + Math.sin(a) * -160 + Math.cos(a) * u); g.lineTo(s[0] + Math.cos(a) * 160 - Math.sin(a) * (u + 12), s[1] + Math.sin(a) * 160 + Math.cos(a) * (u + 12)); g.stroke(); }
    g.restore();
  }
}, 1 / 3);
const carpet = () => picture(256, 256, (g, w) => { const r = random(5), d = g.createImageData(w, w); for (let i = 0; i < d.data.length; i += 4) { const v = 128 + r() * 34; d.data.set([v, v + 1, v + 3, 255], i); } g.putImageData(d, 0, 0); }, 1.6);

// ---- shops ----
const SHOPS = [
  {name: 'FASHION', wall: ['#fbf7f1', '#eadfd2'], goods: ['#e9d7cf', '#c9d3dc', '#d8c1a7', '#8e9aa6', '#f4efe8', '#b7a596'], kind: 'rack'},
  {name: 'HOME & LIVING', wall: ['#f3eadc', '#e0cfb6'], goods: ['#c8b08e', '#8a9a83', '#e9e2d5', '#b98c6a', '#dcd3c2'], kind: 'shelf'},
  {name: 'BEAUTY', wall: ['#fdf3f1', '#f0d9d4'], goods: ['#e9b8b0', '#f7e3de', '#c98f8a', '#ffffff', '#d9b98f'], kind: 'shelf'},
  {name: 'CAFE', wall: ['#e7d8c3', '#c5a785'], goods: ['#7a5a42', '#e9dcc8', '#a57d58', '#54655a'], kind: 'cafe'},
  {name: 'SPORT', wall: ['#f4f6f8', '#d8dee4'], goods: ['#e2725b', '#46525e', '#8fb2c7', '#f2f2f0', '#d9a441'], kind: 'rack'},
  {name: 'BOOKS', wall: ['#efe7da', '#d9c9b0'], goods: ['#a35d4b', '#5f7c86', '#d8b56a', '#7f8f6d', '#e6ddcc', '#6a5a68'], kind: 'shelf'},
  {name: 'KIDS', wall: ['#eef4f8', '#d3e1ec'], goods: ['#f0c8c0', '#bcd6e6', '#f4e3ae', '#cfe0c5', '#ffffff'], kind: 'rack'},
  {name: 'OPTIC', wall: ['#ffffff', '#e5e8ea'], goods: ['#53606b', '#b9c4cb', '#c8a883', '#eef1f3'], kind: 'shelf'},
  {name: 'BAKERY', wall: ['#f8ecd8', '#e6cba2'], goods: ['#b97f46', '#e8c791', '#8a5a34', '#f7efe0'], kind: 'cafe'}];
const CW = 682, CH = 340;
function paintShop(g, x0, y0, shop, r) {
  const w = CW, h = CH, px = v => x0 + v * w, py = v => y0 + v * h, pick = () => shop.goods[Math.floor(r() * shop.goods.length)], box = (x, y, a, b, c) => { g.fillStyle = c; g.fillRect(px(x), py(y), a * w, b * h); };
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  const wall = g.createLinearGradient(0, y0, 0, y0 + h); wall.addColorStop(0, shop.wall[0]); wall.addColorStop(1, shop.wall[1]); g.fillStyle = wall; g.fillRect(x0, y0, w, h);
  box(0, 0, 1, 0.09, '#3c3835'); for (let k = 0; k < 13; k++) { g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(px(0.04 + k * 0.077), py(0.075), 7, 3.5, 0, 0, 7); g.fill(); const q = g.createLinearGradient(0, py(0.08), 0, py(0.5)); q.addColorStop(0, '#fff6e24d'); q.addColorStop(1, '#fff6e200'); g.fillStyle = q; g.beginPath(); g.moveTo(px(0.035 + k * 0.077), py(0.08)); g.lineTo(px(0.045 + k * 0.077), py(0.08)); g.lineTo(px(0.085 + k * 0.077), py(0.5)); g.lineTo(px(k * 0.077 - 0.005), py(0.5)); g.fill(); }
  box(0, 0.86, 1, 0.14, '#cdc6bb');
  const shelf = (x, a, rows) => { box(x, 0.2, a, 0.64, '#ffffff9e'); for (let n = 0; n < rows; n++) { const y = 0.2 + 0.64 * (n + 1) / rows, room = 0.64 / rows; box(x, y - 0.012, a, 0.012, '#a08b72'); box(x, y - room + 0.004, a, 0.012, '#fffdf6'); for (let u = x + 0.006; u < x + a - 0.012;) { const b = 0.008 + r() * 0.016, t = room * (0.35 + r() * 0.42); box(u, y - 0.012 - t, b, t, pick()); u += b + 0.004; } } };
  const rack = (x, a, y) => { box(x, y, a, 0.008, '#6d6a66'); box(x, y, 0.004, 0.86 - y, '#6d6a66'); box(x + a, y, 0.004, 0.86 - y, '#6d6a66'); for (let u = x + 0.01; u < x + a - 0.012; u += 0.0135) { const t = 0.19 + r() * 0.1; g.fillStyle = pick(); g.beginPath(); g.moveTo(px(u + 0.004), py(y + 0.01)); g.lineTo(px(u + 0.011), py(y + 0.01)); g.lineTo(px(u + 0.016), py(y + t)); g.lineTo(px(u), py(y + t)); g.fill(); } };
  const dummy = x => { const c = pick(); g.fillStyle = '#f6f3ee'; g.beginPath(); g.ellipse(px(x), py(0.36), 7, 11, 0, 0, 7); g.fill(); box(x - 0.008, 0.62, 0.006, 0.24, '#f0ece5'); box(x + 0.004, 0.62, 0.006, 0.24, '#f0ece5'); g.fillStyle = c; g.beginPath(); g.moveTo(px(x - 0.017), py(0.41)); g.lineTo(px(x + 0.017), py(0.41)); g.lineTo(px(x + 0.022), py(0.67)); g.lineTo(px(x - 0.022), py(0.67)); g.fill(); };
  const table = (x, a) => { box(x, 0.7, a, 0.022, '#faf7f1'); box(x + 0.008, 0.72, a - 0.016, 0.17, '#e2d9cb'); for (let u = x + 0.01; u < x + a - 0.02; u += 0.026) box(u, 0.7 - 0.03 - r() * 0.05, 0.02, 0.08, pick()); };
  if (shop.kind === 'rack') { shelf(0.03, 0.2, 4); rack(0.27, 0.19, 0.46); rack(0.52, 0.17, 0.46); shelf(0.76, 0.21, 4); dummy(0.25); dummy(0.485); dummy(0.72); table(0.34, 0.14); }
  else if (shop.kind === 'shelf') { shelf(0.02, 0.22, 5); shelf(0.27, 0.22, 5); shelf(0.52, 0.22, 5); shelf(0.77, 0.21, 5); table(0.14, 0.16); table(0.62, 0.18); }
  else { box(0.05, 0.16, 0.9, 0.2, '#4a3c33'); for (let k = 0; k < 5; k++) { box(0.08 + k * 0.175, 0.19, 0.13, 0.13, '#5d4c40'); for (let n = 0; n < 3; n++) box(0.09 + k * 0.175, 0.215 + n * 0.035, 0.05 + r() * 0.055, 0.009, '#f3e6d3'); } shelf(0.64, 0.3, 4); box(0.06, 0.6, 0.54, 0.27, '#f3eadd'); box(0.06, 0.585, 0.54, 0.022, '#8d6b4c'); for (let k = 0; k < 9; k++) box(0.09 + k * 0.055, 0.535, 0.036, 0.05, pick()); for (const u of [0.15, 0.32, 0.5]) { box(u, 0.09, 0.003, 0.3, '#2f2a26'); g.fillStyle = '#ffe9bf'; g.beginPath(); g.ellipse(px(u), py(0.41), 13, 11, 0, 0, 7); g.fill(); } }
  g.restore();
}
const interiors = () => picture(2048, 1024, g => { const r = random(77); SHOPS.forEach((s, k) => paintShop(g, 1 + (k % 3) * CW, 1 + Math.floor(k / 3) * CH, s, r)); });
const signs = () => picture(1024, 1152, g => { SHOPS.forEach((s, k) => { g.fillStyle = '#000'; g.fillRect(0, k * 128, 1024, 128); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 76px "Space Grotesk","IBM Plex Sans Thai",sans-serif'; g.letterSpacing = '10px'; g.fillText(s.name, 512, k * 128 + 66); }); });

// outline of the pop-up area: a soft oval that holds the whole booth with room to walk
const oval = (cx, cz, A, B, n = 2.5, N = 88) => Array.from({length: N}, (_, k) => { const t = k / N * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [cx + A * Math.sign(c) * Math.abs(c) ** (2 / n), cz + B * Math.sign(s) * Math.abs(s) ** (2 / n)]; });
const shape = pts => new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));

export function buildMall() {
  const mall = new THREE.Group(); mall.name = 'Mall architecture';
  const part = {}, group = name => { const g = part[name] = new THREE.Group(); g.name = name; mall.add(g); return g; };
  const unit = new THREE.BoxGeometry(), dummy = new THREE.Object3D(), tint = new THREE.Color();
  const instances = (geometry, material, list, parent) => {   // [x, y, z, w, h, d, turn, colour]
    const m = new THREE.InstancedMesh(geometry, material, list.length); m.frustumCulled = false;
    list.forEach(([x, y, z, w, h, d, turn = 0, color], i) => { dummy.position.set(x, y, z); dummy.rotation.y = turn; dummy.scale.set(w, h, d); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (color != null) m.setColorAt(i, tint.set(color)); });
    m.computeBoundingSphere(); parent.add(m); return m;
  };

  // ---- four rows of shops ----
  const shopMat = glow(new THREE.Color(1.22, 1.2, 1.15), {map: interiors()}), signMat = glow(0xffffff, {map: signs(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}), solid = lit(0xffffff, 0.6, {envMapIntensity: 0.75, emissive: 0x3a3631}), lamp = glow(new THREE.Color(2.2, 2, 1.65));
  // the sign font may arrive after the page has started: paint the signs again then
  document.fonts?.load('600 76px "Space Grotesk"').then(() => { const t = signs(); signMat.map.image = t.image; signMat.map.needsUpdate = true; }).catch(() => {});
  const pane = glow(0xdfe6e6, {transparent: true, opacity: 0.06, depthWrite: false});
  const r = random(41), WHITE = 0xe9e4dc, SIGN = [0x2f3336, 0x6d5a49, 0xb7a8a0, 0x3d352f, 0x9d4a3c, 0x4b5a52, 0x6f8799, 0x24282b, 0x7a4f2d];
  function row(name, ox, oz, turn, length, first) {   // stands at (ox, oz), faces its own +z
    const g = group(name), boxes = [], lamps = [], glass = [], P = [], U = [], SP = [], SU = [], c = Math.cos(turn), s = Math.sin(turn);
    const at = (u, y, q) => [ox + u * c + q * s, y, oz - u * s + q * c], put = (list, u, y, q, w, h, d, color) => list.push([...at(u, y, q), w, h, d, turn, color]);
    const quad = (pos, uv, u, y, q, w, h, a) => { const b = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]; for (const [i, j] of b) { pos.push(...at(u + i * w / 2, y + j * h / 2, q)); uv.push(i < 0 ? a[0] : a[2], j < 0 ? a[1] : a[3]); } };
    const n = Math.round(length / 7.6), bay = length / n;
    put(boxes, 0, 3.96, 0, length + 1, 0.74, 0.5, WHITE); put(lamps, 0, 3.575, 0.2, length, 0.03, 0.05);
    for (let k = 0; k < n; k++) {
      const u = -length / 2 + (k + 0.5) * bay, id = (k + first) % 9, shop = SHOPS[id], w = bay - 0.7;
      put(boxes, u - bay / 2, 1.8, 0, 0.7, 3.6, 0.5, WHITE); put(boxes, u, 3.32, -0.05, w, 0.52, 0.3, SIGN[id]);
      const cx = 1 + (id % 3) * CW, cy = 1 + Math.floor(id / 3) * CH; quad(P, U, u, 1.53, -2.3, bay - 0.1, 3.1, [(cx + 2) / 2048, 1 - (cy + CH - 2) / 1024, (cx + CW - 2) / 2048, 1 - (cy + 2) / 1024]);
      quad(SP, SU, u, 3.32, 0.115, 3.7, 0.46, [0, 1 - (id + 1) / 9, 1, 1 - id / 9]);
      put(boxes, u - bay / 2 + 0.05, 1.6, -1.2, 0.1, 3.2, 2.2, shop.wall[1]); put(boxes, u, 3.12, -1.2, bay, 0.08, 2.2, 0xf4efe7); put(boxes, u, 0.02, -1.2, bay, 0.05, 2.3, 0xcbbfae);
      for (const e of [-1, 1]) { put(glass, u + e * w * 0.32, 1.55, 0, w * 0.34, 3.05, 0.02); put(boxes, u + e * w * 0.15, 1.55, 0, 0.05, 3.05, 0.07, 0x57524c); put(lamps, u + e * w * 0.3, 3.07, -1.0, w * 0.3, 0.02, 0.06); }
      for (const e of [-1, 1]) {   // a table with things on it, for depth behind the glass
        const x = u + e * w * 0.31; put(boxes, x, 0.4, -0.95, 1.3, 0.8, 0.6, 0xe6dccd);
        for (let i = 0; i < 4; i++) { const h = 0.14 + r() * 0.3; put(boxes, x - 0.45 + i * 0.3, 0.8 + h / 2, -0.95 + r() * 0.2, 0.2, h, 0.2, shop.goods[Math.floor(r() * shop.goods.length)]); }
      }
    }
    put(boxes, length / 2, 1.8, 0, 0.7, 3.6, 0.5, WHITE);
    instances(unit, solid, boxes, g); instances(unit, lamp, lamps, g); instances(unit, pane, glass, g);
    for (const [pos, uv, mat] of [[P, U, shopMat], [SP, SU, signMat]]) { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); g.add(new THREE.Mesh(geo, mat)); }
  }
  const W = HALL.maxX - HALL.minX, D = HALL.maxZ - HALL.minZ;
  row('back', midX, HALL.minZ, 0, W, 0); row('front', midX, HALL.maxZ, Math.PI, W, 4);
  row('left', HALL.minX, midZ, Math.PI / 2, D, 6); row('right', HALL.maxX, midZ, -Math.PI / 2, D, 2);

  // ---- round columns and big planters: each is its own part ----
  const posts = [], shaft = new THREE.CylinderGeometry(0.42, 0.42, HALL.high, 28), foot = new THREE.CylinderGeometry(0.435, 0.435, 0.12, 28);
  const concrete = lit(0xb9b4ac, 0.8, {map: picture(256, 256, (g, w) => { const q = random(3); g.fillStyle = '#e4e1dc'; g.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { g.fillStyle = q() > 0.5 ? '#ffffff16' : '#6b66600f'; g.beginPath(); g.ellipse(q() * w, q() * w, 8 + q() * 34, 5 + q() * 16, q() * 3, 0, 7); g.fill(); } }, 1)}), sage = lit(0x7d8f73, 0.75), steel = lit(0x8b8680, 0.4);
  const post = (name, x, z, radius, ...meshes) => { const g = group(name); g.position.set(x, 0, z); g.add(...meshes); posts.push({name, x, z, radius}); };
  // the round things a visitor cannot walk through (columns, pots); none while the hall is switched off
  mall.userData.solids = () => !mall.visible ? [] : posts.filter(c => !inBooth(c)).map(c => { const R = c.radius > .5 ? .4 : c.radius; return {id: c.name, big: true, y0: 0, y1: c.radius > .5 ? 1.6 : HALL.high, pts: Array.from({length: 16}, (_, k) => [c.x + R * Math.cos(k * Math.PI / 8), c.z + R * Math.sin(k * Math.PI / 8)])}; });
  [[-13, -5.5], [-13, 7], [-13, 19.5], [18, -6], [18, 7], [18, 19.5], [9.4, -7.2, 1]].forEach(([x, z, green], k) => {
    const a = new THREE.Mesh(shaft, green ? sage : concrete), b = new THREE.Mesh(foot, steel); a.position.y = HALL.high / 2; b.position.y = 0.06; post('column ' + k, x, z, 0.42, a, b);
  });
  const leaf = picture(256, 256, (g, w) => { const q = random(17); for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (q() - 0.5) * 2.5, l = 70 + q() * 60; g.save(); g.translate(w / 2 + (q() - 0.5) * 16, w * 0.98 - q() * 95); g.rotate(a); g.fillStyle = ['#4f6b45', '#66835a', '#3f5a3b', '#7b9468'][Math.floor(q() * 4)]; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.5, -11, l, 0); g.quadraticCurveTo(l * 0.5, 11, 0, 0); g.fill(); g.restore(); } });
  const leaves = new THREE.MeshStandardMaterial({map: leaf, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.7, envMapIntensity: 0.5}), pot = lit(0x6f7072, 0.6), potGeo = new THREE.CylinderGeometry(0.36, 0.24, 0.72, 24), blade = new THREE.PlaneGeometry(1.7, 1.7);
  [[-14.6, -4.4], [-14.7, 8.3], [16.4, -7.2], [19.4, 8.2], [-8.6, -8.6], [9, 21]].forEach(([x, z], k) => {
    const p = new THREE.Mesh(potGeo, pot); p.position.y = 0.36; const fan = new THREE.InstancedMesh(blade, leaves, 4); for (let i = 0; i < 4; i++) { dummy.position.set(0, 1.5, 0); dummy.rotation.y = i * Math.PI / 4 + k; dummy.scale.setScalar(1); dummy.updateMatrix(); fan.setMatrixAt(i, dummy.matrix); } fan.frustumCulled = false; post('planter ' + k, x, z, 0.75, p, fan);
  });

  // ---- pop-up area on the floor, and the open oval in the ceiling above it: both follow the booth size ----
  const area = new THREE.Mesh(new THREE.BufferGeometry(), lit(0xffffff, 0.96, {map: carpet(), envMapIntensity: 0.25, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}));
  const ring = new THREE.Mesh(new THREE.BufferGeometry(), lit(0xffffff, 0.3, {map: mosaic(), envMapIntensity: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}));
  for (const [m, y] of [[ring, 0.002], [area, 0.003]]) { m.rotation.x = -Math.PI / 2; m.position.y = y; m.receiveShadow = true; mall.add(m); }
  const over = group('over'), white = glow(new THREE.Color(1.02, 0.97, 0.9), {side: THREE.DoubleSide}), black = glow(0x17181a, {side: THREE.DoubleSide});
  const ceiling = new THREE.Mesh(new THREE.BufferGeometry(), white), lip = new THREE.Mesh(new THREE.BufferGeometry(), glow(new THREE.Color(1.5, 1.42, 1.28), {side: THREE.DoubleSide})), well = new THREE.Mesh(new THREE.BufferGeometry(), black), lid = new THREE.Mesh(new THREE.PlaneGeometry(70, 60), black);
  ceiling.rotation.x = -Math.PI / 2; ceiling.position.y = HALL.high; lid.rotation.x = Math.PI / 2; lid.position.set(midX, 6.1, midZ); over.add(ceiling, lip, well, lid);
  const inside = new THREE.Group(); over.add(inside);   // ducts, cans and lamps in the dark opening
  const dark = lit(0x2b2d30, 0.7), round = new THREE.CylinderGeometry(0.5, 0.5, 1, 20), lamps = [], cans = [];
  instances(unit, dark, [[0, 5.5, -1.7, 10, 0.42, 0.6], [1.6, 5.6, 1.5, 0.55, 0.36, 9], [-2.6, 5.75, 0.3, 0.3, 0.3, 10], [0, 5.85, 2.6, 11, 0.12, 0.12], [0, 5.8, 0.4, 11, 0.08, 0.08], [3.7, 5.3, -0.4, 2.4, 0.4, 0.7]], inside);
  for (const [x, z] of [[-3.4, -2.2], [-1.1, 1.9], [1.3, -2.6], [3.4, 1.7], [-3.5, 2.1], [3.5, -2.4], [0.2, 3.2], [-0.4, -3.4]]) { cans.push([x, 4.85, z, 0.15, 0.26, 0.15], [x, 5.5, z, 0.014, 1.1, 0.014]); lamps.push([x, 4.715, z, 0.11, 0.012, 0.11]); }
  for (const [x, z] of [[-1.9, -1.7], [2.2, -1.7], [1.6, 3], [3.7, 0.1]]) cans.push([x, 5.2, z, 0.62, 0.12, 0.62], [x, 5.4, z, 0.4, 0.3, 0.4]);
  instances(round, dark, cans, inside); instances(round, glow(new THREE.Color(5, 4.6, 3.8)), lamps, inside);
  const spots = []; { const q = random(8); for (let x = HALL.minX + 1.4; x < HALL.maxX - 0.6; x += 2.3) for (let z = HALL.minZ + 1.3; z < HALL.maxZ - 0.6; z += 2.3) spots.push([x + (q() - 0.5) * 1.1, z + (q() - 0.5) * 1.1]); }
  const downlights = instances(round, glow(new THREE.Color(4.5, 4.2, 3.7)), spots.map(([x, z]) => [x, HALL.high - 0.008, z, 0.15, 0.012, 0.15]), over);

  // ---- nothing of the hall ever stands in front of the booth ----
  let booth;
  function inBooth(c) { const R = c.radius; return c.x + R > booth.minX - 0.4 && c.x - R < booth.maxX + 0.4 && c.z + R > booth.minZ - 0.4 && c.z - R < booth.maxZ + 0.4; }
  mall.userData.fitBooth = b => {   // platform bounds, m
    booth = b; const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, A = ((b.maxX - b.minX) / 2 + 0.45) * 1.32, B = ((b.maxZ - b.minZ) / 2 + 0.45) * 1.32;
    const set = (m, geo) => { m.geometry.dispose(); m.geometry = geo; }, flat = (outer, hole) => { const f = shape(outer); if (hole) f.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z)))); return new THREE.ShapeGeometry(f); };
    const wall = (pts, y0, y1) => { const p = []; pts.forEach((a, k) => { const c = pts[(k + 1) % pts.length]; p.push(a[0], y0, a[1], c[0], y0, c[1], c[0], y1, c[1], a[0], y0, a[1], c[0], y1, c[1], a[0], y1, a[1]); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return g; };
    set(area, flat(oval(cx, cz, A, B))); set(ring, flat(oval(cx, cz, A + 1.7, B + 1.7), oval(cx, cz, A - 0.01, B - 0.01)));
    const E = A + 2.1, F = B + 1.9, hole = oval(cx, cz, E, F, 2.3), m = 3; set(ceiling, flat([[HALL.minX - m, HALL.minZ - m], [HALL.maxX + m, HALL.minZ - m], [HALL.maxX + m, HALL.maxZ + m], [HALL.minX - m, HALL.maxZ + m]], hole));
    set(lip, wall(hole, HALL.high, HALL.high + 0.2)); set(well, wall(hole, HALL.high + 0.2, 6.1)); inside.position.set(cx, 0, cz); inside.scale.set(E / 5, 1, F / 5);
    spots.forEach(([x, z], i) => { const u = Math.abs((x - cx) / (E + 0.3)) ** 2.3 + Math.abs((z - cz) / (F + 0.3)) ** 2.3 < 1; dummy.rotation.y = 0; dummy.position.set(x, HALL.high - 0.008, z); dummy.scale.set(u ? 0 : 0.15, u ? 0 : 0.012, u ? 0 : 0.15); dummy.updateMatrix(); downlights.setMatrixAt(i, dummy.matrix); }); downlights.instanceMatrix.needsUpdate = true;
  };
  // left out of the floor reflection (index.html puts the rest on layer 1): things nobody would notice missing there
  mall.userData.noMirror = [area, ring, well, lid, inside, ...Object.values(part).flatMap(g => g.children.filter(m => m.material === pane))];
  mall.userData.fitBooth({minX: -1.4, maxX: 1.4, minZ: -1.4, maxZ: 1.4});
  // Called with the camera every frame. The ceiling goes when the camera rises to it, a wall when the camera is at or behind
  // it, a column when it covers any part of the booth (or stands in it). Returns true when something changed.
  mall.userData.clearView = (p, walking = false) => {
    let changed = false; const show = (name, on) => { if (part[name].visible !== on) { part[name].visible = on; changed = true; } };
    show('over', p.y < HALL.high - 0.1); show('left', p.x > HALL.minX + 0.6); show('right', p.x < HALL.maxX - 0.6); show('back', p.z > HALL.minZ + 0.6); show('front', p.z < HALL.maxZ - 0.6);
    for (const c of posts) {
      const R = c.radius;
      let hide = inBooth(c) || !walking && Math.hypot(p.x - c.x, p.z - c.z) < R + 0.5;
      if (!hide && !walking) for (let i = 0; i <= 6 && !hide; i++) for (let j = 0; j <= 6 && !hide; j++) {
        const dx = booth.minX + (booth.maxX - booth.minX) * i / 6 - p.x, dz = booth.minZ + (booth.maxZ - booth.minZ) * j / 6 - p.z, t = ((c.x - p.x) * dx + (c.z - p.z) * dz) / (dx * dx + dz * dz || 1);
        hide = t > 0 && t < 1 && Math.hypot(p.x + dx * t - c.x, p.z + dz * t - c.z) < R + 0.18;
      }
      show(c.name, !hide);
    }
    return changed;
  };
  return mall;
}
