// Furniture catalogue for the "จัดบูธเอง" studio: procedural, real-world size (metres), origin = footprint centre on the floor.
// Every piece is built once into a hidden group; the editor clones it when the user adds one.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildMore} from './decor.js';
import {buildEssentials} from './essentials.js';
import {buildSignature} from './signature.js';

// Merge the meshes of one piece that share a material into a single mesh: far fewer draw calls per piece
// (each draw costs ~0.05 ms on Apple GPUs in Chrome, and the scene is drawn up to three times a frame).
function mergeByMaterial(g) {
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), buckets = new Map();
  g.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.material.transparent) return;
    const k = o.material.uuid + (o.castShadow ? 's' : '') + (o.userData.base ? 'b' : '');   // bases stay separate (hidden on a wall)
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(o);
  });
  for (const list of buckets.values()) {
    if (list.length < 2) continue;
    const geos = list.map(o => {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      for (const n of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(n)) geo.deleteAttribute(n);
      if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
      geo.clearGroups();
      return geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    });
    const merged = mergeGeometries(geos, false);
    if (!merged) continue;
    const m = new THREE.Mesh(merged, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = true;
    if (list[0].userData.base) m.userData.base = true;
    list.forEach(o => o.removeFromParent());
    g.add(m);
  }
  // drop groups left empty by the merge
  const empty = []; g.traverse(o => { if (o !== g && o.isGroup && !o.children.length) empty.push(o); }); empty.forEach(o => o.removeFromParent());
}

function noiseTexture(size, seed, lo, hi, blur = 0) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  let s = seed;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const v = lo + ((s >>> 24) / 255) * (hi - lo);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  if (blur) { g.filter = `blur(${blur}px)`; g.drawImage(c, 0, 0); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export function buildFurniture({oakTex, screenMat, PH = 0.04, mascot, products}) {
  const root = new THREE.Group(); root.name = 'Furniture catalogue'; root.visible = false;
  const pm = o => new THREE.MeshPhysicalMaterial(o);
  const weave = noiseTexture(256, 913, 70, 190, 0.6); weave.repeat.set(6, 6);
  const fine = noiseTexture(256, 377, 110, 150); fine.repeat.set(3, 3);
  const M = {
    white: pm({color: 0xf2f1ed, roughness: 0.44, clearcoat: 0.12, clearcoatRoughness: 0.5, bumpMap: fine, bumpScale: 0.0002, envMapIntensity: 0.6}),
    gloss: pm({color: 0xf6f6f4, roughness: 0.16, clearcoat: 0.7, clearcoatRoughness: 0.12, envMapIntensity: 0.8}),
    graphite: pm({color: 0x2b2e34, roughness: 0.46, metalness: 0.3, envMapIntensity: 0.7}),
    black: pm({color: 0x151619, roughness: 0.34, metalness: 0.55, envMapIntensity: 0.8}),
    steel: pm({color: 0xc8cbcf, roughness: 0.26, metalness: 1, envMapIntensity: 1}),
    oak: pm({map: oakTex, roughness: 0.5, clearcoat: 0.18, clearcoatRoughness: 0.4, envMapIntensity: 0.7}),
    walnut: pm({map: oakTex, color: 0x7d5c43, roughness: 0.48, clearcoat: 0.2, clearcoatRoughness: 0.4, envMapIntensity: 0.65}),
    fabric: pm({color: 0x8e8f8f, roughness: 0.96, sheen: 1, sheenColor: new THREE.Color(0xc9c9c6), sheenRoughness: 0.75, bumpMap: weave, bumpScale: 0.0009, envMapIntensity: 0.35}),
    oat: pm({color: 0xd8cfbf, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xf3ecdf), sheenRoughness: 0.7, bumpMap: weave, bumpScale: 0.0009, envMapIntensity: 0.35}),
    glass: pm({color: 0xf6fffb, roughness: 0.04, transparent: true, opacity: 0.14, depthWrite: false, ior: 1.5, envMapIntensity: 1.1}),   // no transmission: it costs a second scene pass
    acrylic: pm({color: 0xffffff, roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false, ior: 1.49, envMapIntensity: 1.1}),
    teal: pm({color: 0x00b5b8, roughness: 0.32, metalness: 0.4}),
    led: new THREE.MeshBasicMaterial({color: 0xfff0d4}),
    skin: pm({color: 0xd9d6d0, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.55}),
    shadow: pm({color: 0x1c1d20, roughness: 0.9})
  };
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 10, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,226,180,.55)'); gr.addColorStop(1, 'rgba(255,226,180,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();

  const mesh = (geo, m, x, y, z, par) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
  const box = (w, h, d, m, x, y, z, par, r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
  const cyl = (rt, rb, h, m, x, y, z, par, seg = 48) => mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, par);
  // rounded-edge disc / drum (lathe profile)
  const drum = (r, h, e, m, x, y, z, par) => {
    const pts = [new THREE.Vector2(0, 0)];
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(r - e + Math.cos(a) * e, e + Math.sin(a) * e)); }
    for (let i = 0; i <= 6; i++) { const a = i / 6 * Math.PI / 2; pts.push(new THREE.Vector2(r - e + Math.cos(a) * e, h - e + Math.sin(a) * e)); }
    pts.push(new THREE.Vector2(0, h));
    return mesh(new THREE.LatheGeometry(pts, 64), m, x, y, z, par);
  };
  const rod = (a, b, r, m, par) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B);
    const o = mesh(new THREE.CylinderGeometry(r, r, len, 16), m, 0, 0, 0, par);
    o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    return o;
  };
  const glow = (w, d, y, par) => { const geo = new THREE.PlaneGeometry(w, d); geo.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3()); const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: glowTex, transparent: true, depthWrite: false})); o.rotation.x = -Math.PI / 2; o.position.y = y; par.add(o); return o; };
  const canvasMat = (w, h, draw, opt = {}) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return pm({map: t, roughness: 0.5, ...opt});
  };

  const items = [];
  const item = (id, name, group, build, opt = {}) => {
    const g = new THREE.Group(); g.name = 'Furniture ' + id; g.position.y = opt.y ?? PH; root.add(g);
    build(g);
    mergeByMaterial(g);
    // pieces made of repeated slats are rebuilt at a new size (same slat, more of them) instead of being stretched
    const remake = opt.sized && ((w, h) => { const n = new THREE.Group(); build(n, w, h); mergeByMaterial(n); return n; });
    items.push({id: 'cat_' + id, remake, name, group, object: g, top: !!opt.top, detail: opt.detail || '', stretch: opt.stretch || '', tags: opt.tags || []});
  };
  const seat = 'เก้าอี้และโซฟา', table = 'โต๊ะ', show = 'ชั้นวางและโชว์', deco = 'ป้ายและตกแต่ง';

  // ---- tables & seating ----
  item('barTable', 'โต๊ะบาร์กลม Ø600', table, g => {
    drum(0.30, 0.025, 0.008, M.white, 0, 1.025, 0, g);
    cyl(0.03, 0.03, 1.0, M.graphite, 0, 0.525, 0, g);
    drum(0.22, 0.014, 0.005, M.black, 0, 0, 0, g);
  }, {top: true, detail: 'ท็อปขาวด้าน Ø600 • ขาเหล็กกราไฟต์ • สูง 1,050'});
  item('demoTable', 'โต๊ะเดโม 1,200 × 600', table, g => {
    box(1.2, 0.03, 0.6, M.oak, 0, 0.735, 0, g, 0.006);
    [[-0.56, -0.26], [0.56, -0.26], [-0.56, 0.26], [0.56, 0.26]].forEach(([x, z]) => box(0.03, 0.72, 0.03, M.white, x, 0.36, z, g, 0.004));
    box(1.1, 0.06, 0.02, M.white, 0, 0.69, -0.26, g, 0.004);
  }, {top: true, detail: 'ท็อปไม้โอ๊ก • ขาเหล็กพ่นขาว • สูง 750'});
  item('sideTable', 'โต๊ะกลางไม้โอ๊ก Ø500', table, g => {
    drum(0.25, 0.03, 0.01, M.oak, 0, 0.42, 0, g);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; rod([Math.cos(a) * 0.16, 0.42, Math.sin(a) * 0.16], [Math.cos(a) * 0.21, 0, Math.sin(a) * 0.21], 0.008, M.black, g); }
  }, {top: true, detail: 'ไม้โอ๊ก Ø500 • ขาเหล็กดำ • สูง 450'});
  item('bench', 'ม้านั่งไม้ 1,200', seat, g => {
    box(1.2, 0.04, 0.38, M.oak, 0, 0.43, 0, g, 0.008);
    [-0.5, 0.5].forEach(x => { box(0.03, 0.41, 0.03, M.graphite, x, 0.205, -0.16, g); box(0.03, 0.41, 0.03, M.graphite, x, 0.205, 0.16, g); box(0.03, 0.03, 0.35, M.graphite, x, 0.395, 0, g); });
  }, {top: true, detail: 'ไม้โอ๊ก • ขาเหล็กกราไฟต์ • สูง 450'});
  item('lounge', 'เก้าอี้นวมรับแขก', seat, g => {
    box(0.72, 0.16, 0.7, M.fabric, 0, 0.21, 0, g, 0.04);
    box(0.6, 0.11, 0.56, M.fabric, 0, 0.33, 0.04, g, 0.05);
    const back = box(0.72, 0.44, 0.14, M.fabric, 0, 0.5, -0.29, g, 0.05); back.rotation.x = -0.12;
    [-0.33, 0.33].forEach(x => box(0.1, 0.24, 0.66, M.fabric, x, 0.38, 0, g, 0.04));
    [[-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28]].forEach(([x, z]) => cyl(0.016, 0.012, 0.13, M.oak, x, 0.065, z, g, 16));
  }, {detail: 'เบาะผ้าสีเทา • ขาไม้โอ๊ก • สูง 780'});
  item('chair', 'เก้าอี้ลูกค้า', seat, g => {
    const s = box(0.46, 0.03, 0.44, M.white, 0, 0.45, 0, g, 0.012); s.rotation.x = -0.04;
    const b = box(0.44, 0.3, 0.025, M.white, 0, 0.66, -0.22, g, 0.01); b.rotation.x = -0.18;
    [[-0.19, -0.17, -0.22, -0.21], [0.19, -0.17, 0.22, -0.21], [-0.19, 0.17, -0.22, 0.21], [0.19, 0.17, 0.22, 0.21]].forEach(([x, z, fx, fz]) => rod([x, 0.44, z], [fx, 0, fz], 0.011, M.oak, g));
  }, {detail: 'เปลือกพลาสติกขาว • ขาไม้โอ๊ก • สูงเบาะ 450'});
  item('barStool', 'เก้าอี้บาร์ไม้', seat, g => {
    drum(0.18, 0.04, 0.012, M.oak, 0, 0.71, 0, g);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; rod([Math.cos(a) * 0.12, 0.71, Math.sin(a) * 0.12], [Math.cos(a) * 0.19, 0, Math.sin(a) * 0.19], 0.011, M.black, g); }
    const ring = mesh(new THREE.TorusGeometry(0.165, 0.007, 8, 48), M.black, 0, 0.27, 0, g); ring.rotation.x = Math.PI / 2;
  }, {detail: 'เบาะไม้โอ๊ก Ø360 • ขาเหล็กดำ • สูง 750'});
  item('pouf', 'สตูลผ้ากลม', seat, g => drum(0.21, 0.42, 0.06, M.oat, 0, 0, 0, g), {detail: 'ผ้าสีครีม Ø420 • สูง 420'});

  // ---- product display ----
  item('plinthTall', 'แท่นโชว์สูง 1,000', show, g => {
    box(0.37, 0.014, 0.37, M.shadow, 0, 0.007, 0, g);
    box(0.4, 0.946, 0.4, M.white, 0, 0.014 + 0.473, 0, g, 0.006);
    box(0.4, 0.04, 0.4, M.oak, 0, 0.98, 0, g, 0.004);
    glow(0.7, 0.7, 0.002, g);
  }, {top: true, detail: 'ผิวขาวด้าน + ท็อปไม้โอ๊ก • ไฟซ่อนฐาน • 400 × 400 × 1,000'});
  item('plinthRound', 'แท่นโชว์กลม Ø400', show, g => {
    cyl(0.185, 0.185, 0.014, M.shadow, 0, 0.007, 0, g);
    drum(0.2, 0.85, 0.006, M.white, 0, 0.014, 0, g);
    cyl(0.2, 0.2, 0.036, M.oak, 0, 0.882, 0, g);
    const ring = mesh(new THREE.TorusGeometry(0.2, 0.003, 8, 64), M.teal, 0, 0.864, 0, g); ring.rotation.x = Math.PI / 2;
    glow(0.7, 0.7, 0.002, g);
  }, {top: true, detail: 'ผิวขาวด้าน + ท็อปไม้โอ๊ก • เส้นเขียว CI • Ø400 × 900'});
  item('plinthTrio', 'แท่นโชว์ 3 ระดับ', show, g => {
    [[-0.27, 0.6], [0, 0.8], [0.27, 0.7]].forEach(([x, h]) => {
      box(0.25, h - 0.03, 0.3, M.white, x, (h - 0.03) / 2, 0, g, 0.005);
      box(0.25, 0.03, 0.3, M.oak, x, h - 0.015, 0, g, 0.003);
    });
  }, {top: true, detail: 'กล่องขาวด้าน 3 ระดับ (600 / 800 / 700) + ท็อปไม้โอ๊ก'});
  item('glassCase', 'ตู้โชว์กระจก', show, g => {
    box(0.6, 0.86, 0.6, M.white, 0, 0.45, 0, g, 0.006);
    box(0.56, 0.02, 0.56, M.shadow, 0, 0.01, 0, g);
    box(0.6, 0.02, 0.6, M.oak, 0, 0.89, 0, g, 0.003);
    const gl = box(0.58, 0.32, 0.58, M.glass, 0, 1.06, 0, g); gl.castShadow = false;
    box(0.6, 0.02, 0.6, M.white, 0, 1.23, 0, g, 0.004);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.012), M.led); led.rotation.x = Math.PI / 2; led.position.set(0, 1.218, 0.24); g.add(led);
  }, {top: true, detail: 'ฐานขาวด้าน + กระจกใส 4 ด้าน • ไฟ LED ด้านบน • 600 × 600 × 1,240'});
  item('kiosk', 'คีออสก์จอสัมผัส', show, g => {
    box(0.46, 0.012, 0.4, M.black, 0, 0.006, 0, g, 0.004);
    box(0.12, 1.1, 0.07, M.graphite, 0, 0.56, -0.04, g, 0.01);
    const head = new THREE.Group(); head.position.set(0, 1.28, 0); head.rotation.x = -0.26; g.add(head);
    box(0.5, 0.36, 0.045, M.white, 0, 0, 0, head, 0.012);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.27), screenMat || M.black); scr.position.set(0, 0.012, 0.0232); head.add(scr);
    const tl = new THREE.Mesh(new THREE.CircleGeometry(0.004, 16), M.teal); tl.position.set(0, -0.155, 0.0232); head.add(tl);
  }, {detail: 'จอสัมผัส 21.5" บนเสา • ไว้ให้ลูกค้าลองแอป • สูง 1,500'});

  // ---- signs & decor ----
  const rollGraphic = canvasMat(800, 2000, (g, w, h) => {
    g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#25282d'; g.fillRect(0, 0, w, 560);
    g.fillStyle = '#00b5b8'; g.fillRect(0, 560, w, 14);
    g.fillStyle = '#ffffff'; g.font = '700 150px "Space Grotesk", sans-serif'; g.textAlign = 'center'; g.fillText('PIXELS', w / 2 + 20, 330);
    g.fillStyle = '#00b5b8'; g.beginPath(); g.arc(w / 2 - 272, 330 - 104, 20, 0, 7); g.fill();
    g.fillStyle = '#ffffff'; g.font = '500 44px "IBM Plex Sans Thai", sans-serif'; g.fillText('กล้องวงจรปิดอัจฉริยะ', w / 2, 440);
    g.fillStyle = '#25282d'; g.font = '700 84px "IBM Plex Sans Thai", sans-serif'; g.fillText('ดูบ้านได้', w / 2, 760); g.fillText('ทุกที่ ทุกเวลา', w / 2, 870);
    g.font = '400 40px "IBM Plex Sans Thai", sans-serif'; g.fillStyle = '#5b5f66'; g.fillText('ภาพคมชัด · ดูผ่านแอป · ชัดกลางคืน', w / 2, 960);
    g.textAlign = 'left';
    [['ดูภาพสดผ่านมือถือ', 'แจ้งเตือนทันทีเมื่อมีคนเข้าบ้าน'], ['ชัดทั้งกลางวันกลางคืน', 'ภาพสีแม้ในที่แสงน้อย'], ['ติดตั้งง่าย ไร้สาย', 'ทีมช่างนัดติดตั้งถึงบ้าน']].forEach(([t1, t2], i) => {
      const y = 1180 + i * 210;
      g.fillStyle = '#00b5b8'; g.beginPath(); g.arc(120, y - 18, 22, 0, 7); g.fill();
      g.fillStyle = '#25282d'; g.font = '600 52px "IBM Plex Sans Thai", sans-serif'; g.fillText(t1, 170, y);
      g.fillStyle = '#6b7078'; g.font = '400 36px "IBM Plex Sans Thai", sans-serif'; g.fillText(t2, 170, y + 56);
    });
    g.textAlign = 'center';
    g.fillStyle = '#25282d'; g.fillRect(0, h - 150, w, 150);
    g.fillStyle = '#ffffff'; g.font = '500 40px "IBM Plex Sans Thai", sans-serif'; g.fillText('สอบถามได้ที่บูธ', w / 2, h - 62);
  }, {roughness: 0.62, side: THREE.FrontSide});
  item('rollup', 'ป้ายโรลอัพ 800 × 2,000', deco, g => {
    box(0.86, 0.07, 0.16, M.steel, 0, 0.035, 0, g, 0.02);
    const bn = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.0), rollGraphic); bn.position.set(0, 1.07, 0.01); bn.castShadow = true; g.add(bn);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.0), M.white); back.rotation.y = Math.PI; back.position.set(0, 1.07, 0.009); g.add(back);
    box(0.8, 0.014, 0.014, M.steel, 0, 2.075, 0.01, g);
    rod([0, 0.07, -0.02], [0, 2.07, 0], 0.006, M.steel, g);
  }, {detail: 'ป้ายโรลอัพ 800 × 2,000 • ฐานอะลูมิเนียม • กราฟิกตัวอย่าง'});
  const signMat = canvasMat(300, 420, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#25282d'; g.font = '700 30px "IBM Plex Sans Thai", sans-serif'; g.textAlign = 'center';
    g.fillText('สแกนดูแอป', w / 2, 56);
    g.strokeStyle = '#25282d'; g.lineWidth = 4; g.setLineDash([12, 8]); g.strokeRect(60, 92, 180, 180); g.setLineDash([]);
    g.fillStyle = '#8b9096'; g.font = '500 24px "IBM Plex Sans Thai", sans-serif'; g.fillText('ใส่ QR จริง', w / 2, 190);
    g.fillStyle = '#00b5b8'; g.fillRect(0, h - 60, w, 60);
    g.fillStyle = '#ffffff'; g.font = '700 30px "Space Grotesk", sans-serif'; g.fillText('PIXELS', w / 2, h - 20);
  }, {roughness: 0.3, clearcoat: 0.6});
  item('tableSign', 'ป้ายตั้งโต๊ะ QR', 'ของบนโต๊ะ', g => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.21), signMat); p.position.set(0, 0.112, 0.003); p.rotation.x = -0.12; g.add(p);
    const a = box(0.16, 0.22, 0.004, M.acrylic, 0, 0.11, 0, g); a.rotation.x = -0.12; a.castShadow = false;
    box(0.16, 0.004, 0.07, M.acrylic, 0, 0.002, -0.02, g).castShadow = false;
  }, {y: PH, detail: 'อะคริลิกใส A5 • ใส่ QR code จริงก่อนพิมพ์'});
  const rugMat = (round) => canvasMat(1024, round ? 1024 : 720, (g, w, h) => {
    g.fillStyle = '#3a3d42'; g.fillRect(0, 0, w, h);
    const img = g.getImageData(0, 0, w, h); let s = 7;
    for (let i = 0; i < img.data.length; i += 4) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const v = (s >>> 26) - 32; img.data[i] += v; img.data[i + 1] += v; img.data[i + 2] += v; }
    g.putImageData(img, 0, 0);
    g.strokeStyle = '#00a5a8'; g.lineWidth = 10;
    if (round) { g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 40, 0, 7); g.stroke(); } else g.strokeRect(36, 36, w - 72, h - 72);
  }, {roughness: 1, sheen: 1, sheenColor: new THREE.Color(0x7d8088), sheenRoughness: 0.8, bumpMap: weave, bumpScale: 0.0012, envMapIntensity: 0.25});
  item('rugRound', 'พรมกลม Ø1,600', 'พรม', g => { const r = mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.008, 96), rugMat(true), 0, 0.004, 0, g); r.castShadow = false; }, {detail: 'พรมขนสั้นสีเทาเข้ม ขอบเขียว CI • Ø1,600'});
  item('rugRect', 'พรมสี่เหลี่ยม 2,000 × 1,400', 'พรม', g => { const r = box(2.0, 0.008, 1.4, rugMat(false), 0, 0.004, 0, g); r.castShadow = false; }, {detail: 'พรมขนสั้นสีเทาเข้ม ขอบเขียว CI • 2,000 × 1,400'});
  item('floorLamp', 'โคมไฟตั้งพื้น', 'ไฟส่องสว่าง', g => {
    drum(0.15, 0.025, 0.008, M.black, 0, 0, 0, g);
    cyl(0.009, 0.009, 1.32, M.steel, 0, 0.68, 0, g, 16);
    const shade = mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.3, 48, 1, true), new THREE.MeshPhysicalMaterial({color: 0xf1e9dc, roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a8, emissiveIntensity: 0.6}), 0, 1.47, 0, g);
    shade.castShadow = false;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 8), M.led); bulb.position.y = 1.44; g.add(bulb);
    glow(0.9, 0.9, 0.002, g);   // no real light: every extra light slows the whole scene down
  }, {detail: 'โคมผ้าสีครีม • เสาสเตนเลส • สูง 1,620'});
  item('partition', 'ฉากกั้นระแนงไม้', 'ไม้ระแนง', (g, w = 0.9, h = 2.02) => {
    const n = Math.max(2, Math.round((w - 0.06) / 0.07) + 1);
    for (let i = 0; i < n; i++) box(0.04, h - 0.02, 0.03, M.oak, -(w - 0.06) / 2 + i * (w - 0.06) / (n - 1), h / 2 + 0.01, 0, g, 0.003);
    box(w, 0.02, 0.03, M.graphite, 0, h - 0.12, -0.025, g); box(w, 0.02, 0.03, M.graphite, 0, 0.2, -0.025, g);
    [-w / 2 + 0.05, w / 2 - 0.05].forEach(x => { box(0.05, 0.02, 0.36, M.graphite, x, 0.01, 0, g, 0.005).userData.base = true; });
  }, {sized: true, detail: 'ระแนงไม้โอ๊ก 13 ซี่ 40 × 30 • ขาเหล็กกราไฟต์ • 900 × 2,020'});
  item('wallShelf', 'ชั้นลอยติดผนัง', 'ของติดผนัง', g => {
    box(0.9, 0.03, 0.25, M.oak, 0, 0.015, 0, g, 0.004);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.008), M.led); led.rotation.x = Math.PI / 2; led.position.set(0, -0.001, 0.1); g.add(led);
  }, {y: PH + 1.4, top: true, detail: 'ชั้นไม้โอ๊ก 900 × 250 • ขายึดซ่อน • ไฟ LED ใต้ชั้น'});
  item('person', 'หุ่นคนเทียบขนาด 1,700', 'เทียบสเกล', g => {
    // smooth display-mannequin silhouette, 1,700 tall
    const limb = (a, b, r) => {
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), len = A.distanceTo(B) - 2 * r;
      const o = mesh(new THREE.CapsuleGeometry(r, Math.max(0.01, len), 8, 20), M.skin, 0, 0, 0, g);
      o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    };
    [-1, 1].forEach(sd => {
      limb([sd * 0.085, 0.07, 0.0], [sd * 0.095, 0.5, 0.0], 0.055);
      limb([sd * 0.095, 0.46, 0.0], [sd * 0.1, 0.9, 0.0], 0.075);
      box(0.09, 0.05, 0.24, M.skin, sd * 0.085, 0.025, 0.04, g, 0.022);
      limb([sd * 0.2, 1.4, 0], [sd * 0.235, 1.12, 0.01], 0.042);
      limb([sd * 0.235, 1.12, 0.01], [sd * 0.25, 0.86, 0.04], 0.035);
    });
    const prof = [[0, 0.86], [0.165, 0.86], [0.18, 0.95], [0.14, 1.07], [0.155, 1.2], [0.175, 1.32], [0.2, 1.4], [0.16, 1.455], [0.07, 1.48], [0.05, 1.5], [0, 1.5]].map(([x, y]) => new THREE.Vector2(x, y));
    const torso = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(40), 48), M.skin, 0, 0, 0, g); torso.scale.z = 0.6;
    cyl(0.042, 0.048, 0.08, M.skin, 0, 1.52, 0, g, 20);
    const head = mesh(new THREE.SphereGeometry(0.1, 40, 20), M.skin, 0, 1.6, 0.012, g); head.scale.set(0.82, 1.08, 0.94);
  }, {detail: 'หุ่นเทียบขนาด สูง 1,700 (ไม่ต้องผลิต)'});

  buildMore({item, M, mesh, box, cyl, drum, rod, glow, canvasMat, screenMat, PH, oakTex});
  buildEssentials({item, M, mesh, box, cyl, drum, rod, screenMat, PH, oakTex});
  buildSignature({item, M, mesh, box, cyl, drum, rod, screenMat, PH, products});
  // PIXELS mascot (blender/products/build_mascot.py): a big one for the floor, a small one for the counter; both keep their proportions
  if (mascot) for (const [id, name, group, tall, more] of [['mascot', 'มาสคอต PIXELS', deco, 1.2, {}], ['mascotSmall', 'มาสคอต PIXELS ตั้งโต๊ะ', 'ของบนโต๊ะ', 0.3, {}]])
    item(id, name, group, g => { const m = mascot.clone(true); m.scale.multiplyScalar(tall / 1.2); g.add(m); }, {...more, tags: ['ของจำเป็นในบูธ'], detail: 'หุ่นมาสคอตหัวเลนส์กล้อง เสื้อเขียว CI ตราตัว P รองเท้าขาว • สูง ' + (tall * 1000).toLocaleString('en-US')});
  return {root, items, materials: M};
}
