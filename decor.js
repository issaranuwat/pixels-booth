// More catalogue pieces for "จัดบูธเอง" (Claude): walls & partitions, wood slats, tables, seating, plants,
// shelving, light fittings, roof / ceiling pieces, rugs and small decor. Real size in metres, origin on the
// footprint centre at floor level. Lights are emissive only (real lights cost too much on Apple GPUs).
// Everything stays at or below 2,360 above the 40 mm platform (2,400 from the mall floor).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TOP = 2.36;   // highest point above the platform

function rng(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }
function canvasTex(w, h, draw, repeat = [1, 1], srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; return t;
}

export function buildMore({item, M, mesh, box, cyl, drum, rod, glow, canvasMat, screenMat, PH, oakTex}) {
  const pm = o => new THREE.MeshPhysicalMaterial(o);
  const DS = THREE.DoubleSide;
  // ---- extra materials ----
  const marbleTex = (base, vein, seed) => canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = vein.replace('A', (0.05 + r() * 0.22).toFixed(2)); g.lineWidth = 0.6 + r() * 3.2;
      g.beginPath(); let x = r() * w, y = -20; g.moveTo(x, y);
      for (let k = 0; k < 7; k++) { const nx = x + (r() - 0.35) * 260, ny = y + 120 + r() * 120; g.bezierCurveTo(x + (r() - 0.5) * 160, y + 60, nx + (r() - 0.5) * 160, ny - 60, nx, ny); x = nx; y = ny; }
      g.stroke();
    }
  });
  const weaveTex = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#b48a58'; g.fillRect(0, 0, w, w);
    for (let y = 0; y < w; y += 16) for (let x = 0; x < w; x += 16) {
      const o = ((x + y) / 16) % 2; g.fillStyle = o ? '#c79b66' : '#9c7446';
      g.fillRect(x + 1, y + 1, o ? 14 : 6, o ? 6 : 14); g.fillRect(x + (o ? 1 : 9), y + (o ? 9 : 1), o ? 14 : 6, o ? 6 : 14);
    }
  }, [4, 4]);
  const grain = canvasTex(256, 256, (g, w) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, w); const r = rng(5); for (let i = 0; i < 7000; i++) { g.fillStyle = r() > 0.5 ? '#6c6c6c' : '#959595'; g.fillRect(r() * w, r() * w, 1.2, 1.2); } }, [5, 5], false);
  const X = {
    marble: pm({map: marbleTex('#f1efea', 'rgba(120,118,114,A)', 7), roughness: 0.18, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.8}),
    darkMarble: pm({map: marbleTex('#26272a', 'rgba(220,214,204,A)', 19), roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.8}),
    leather: pm({color: 0x7b4b2e, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.5, bumpMap: grain, bumpScale: 0.0006, envMapIntensity: 0.5}),
    blackLeather: pm({color: 0x1d1d1f, roughness: 0.45, clearcoat: 0.35, clearcoatRoughness: 0.45, bumpMap: grain, bumpScale: 0.0006, envMapIntensity: 0.5}),
    linen: pm({color: 0xe9e3d6, roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.7, envMapIntensity: 0.35}),
    curtain: pm({color: 0xe8e1d3, roughness: 0.95, sheen: 0.8, sheenColor: new THREE.Color(0xffffff), side: DS, envMapIntensity: 0.3}),
    charcoal: pm({color: 0x4a4c50, roughness: 0.96, sheen: 1, sheenColor: new THREE.Color(0x8b8e93), sheenRoughness: 0.8, envMapIntensity: 0.3}),
    terracotta: pm({color: 0xb9694a, roughness: 0.85, envMapIntensity: 0.4}),
    ceramic: pm({color: 0xf3f2ee, roughness: 0.22, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.7}),
    concrete: pm({color: 0x9c9a95, roughness: 0.82, bumpMap: grain, bumpScale: 0.001, envMapIntensity: 0.4}),
    brass: pm({color: 0xc9a25a, roughness: 0.28, metalness: 1, envMapIntensity: 1}),
    rattan: pm({map: weaveTex, roughness: 0.75, envMapIntensity: 0.4}),
    walnut: pm({map: oakTex, color: 0x6e5039, roughness: 0.46, clearcoat: 0.2, clearcoatRoughness: 0.4, envMapIntensity: 0.6}),
    tealMatte: pm({color: 0x00a6a9, roughness: 0.6, envMapIntensity: 0.5}),
    canvasWhite: pm({color: 0xf4f2ec, roughness: 0.9, side: DS, sheen: 0.4, envMapIntensity: 0.4}),
    leaf: pm({color: 0x3f6d37, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, side: DS, envMapIntensity: 0.5}),
    leafDark: pm({color: 0x24461f, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.3, side: DS, envMapIntensity: 0.55}),
    leafLight: pm({color: 0x6f9a4c, roughness: 0.6, side: DS, envMapIntensity: 0.45}),
    olive: pm({color: 0x7f8f6a, roughness: 0.7, side: DS, envMapIntensity: 0.45}),
    snake: pm({color: 0x35502c, roughness: 0.5, clearcoat: 0.3, side: DS, envMapIntensity: 0.5}),
    cactus: pm({color: 0x4f7a45, roughness: 0.7, envMapIntensity: 0.4}),
    bamboo: pm({color: 0x9aa65a, roughness: 0.5, clearcoat: 0.3, envMapIntensity: 0.5}),
    trunk: pm({color: 0x6a5642, roughness: 0.9, envMapIntensity: 0.3}),
    soil: pm({color: 0x2c2219, roughness: 1}),
    flower: pm({color: 0xf8f6f2, roughness: 0.6, side: DS, sheen: 0.5}),
    warm: new THREE.MeshStandardMaterial({color: 0x000000, emissive: 0xffd29a, emissiveIntensity: 2.2}),
    cool: new THREE.MeshStandardMaterial({color: 0x000000, emissive: 0xf2f6ff, emissiveIntensity: 2.2}),
    tealGlow: new THREE.MeshStandardMaterial({color: 0x000000, emissive: 0x00e0e3, emissiveIntensity: 2.4}),
    shadeGlow: pm({color: 0xf3ebdc, roughness: 0.9, side: DS, emissive: 0xffd9a8, emissiveIntensity: 0.7})
  };
  Object.assign(M, X);

  // ---- helpers ----
  const g0 = (g, x, y, z, ry = 0) => { const n = new THREE.Group(); n.position.set(x, y, z); n.rotation.y = ry; g.add(n); return n; };
  const pot = (r, h, mat, g, {x = 0, z = 0, taper = 0.82, soil = true} = {}) => {
    const pts = [[0, 0], [r * taper, 0], [r * taper + 0.004, 0.006], [r, h - 0.012], [r, h], [r - 0.012, h], [r * taper - 0.008, 0.02], [0, 0.02]].map(([a, b]) => new THREE.Vector2(a, b));
    mesh(new THREE.LatheGeometry(pts, 48), mat, x, 0, z, g);
    if (soil) cyl(r - 0.014, r - 0.014, 0.01, M.soil, x, h - 0.03, z, g, 32).castShadow = false;
    return h - 0.03;
  };
  const leafGeo = (len, wid, bend = 0.25, fold = 0.3, seg = 8) => {
    const s = new THREE.Shape(); s.moveTo(0, 0);
    s.bezierCurveTo(wid * 0.62, len * 0.18, wid * 0.55, len * 0.78, 0, len);
    s.bezierCurveTo(-wid * 0.55, len * 0.78, -wid * 0.62, len * 0.18, 0, 0);
    const geo = new THREE.ShapeGeometry(s, seg), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, -bend * len * (y / len) ** 2 + Math.abs(x) * fold); }
    geo.computeVertexNormals(); return geo;
  };
  const bladeGeo = (len, wid, bend = 0.35) => {   // grass / sword leaf
    const geo = new THREE.PlaneGeometry(wid, len, 1, 8); geo.translate(0, len / 2, 0); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), t = y / len; p.setX(i, p.getX(i) * (1 - t * 0.85)); p.setZ(i, -bend * len * t * t); }
    geo.computeVertexNormals(); return geo;
  };
  const place = (geo, x, y, z, yaw, tilt, s = 1, roll = 0) => geo.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, roll, 'YXZ')), new THREE.Vector3(s, s, s)));
  const cluster = (g, mat, geos) => { const m = mesh(mergeGeometries(geos), mat, 0, 0, 0, g); return m; };
  const arcSlab = (rIn, rOut, a0, a1, h, mat, y, g) => {
    const s = new THREE.Shape(); s.absarc(0, 0, rOut, a0, a1, false); s.absarc(0, 0, rIn, a1, a0, true); s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {depth: h, bevelEnabled: false, curveSegments: 64}); geo.rotateX(-Math.PI / 2);
    return mesh(geo, mat, 0, y, 0, g);
  };
  const extrudeXY = (shape, depth, mat, g, z = 0) => {   // shape drawn in x (width) / y (height), thickness along z
    const geo = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: 48}); geo.translate(0, 0, -depth / 2 + z);
    return mesh(geo, mat, 0, 0, 0, g);
  };
  const slats = (g, mat, w, h, n, sw, sd, y0 = 0, z = 0, horizontal = false) => {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : -w / 2 + sw / 2 + i * (w - sw) / (n - 1);
      if (horizontal) box(w, sw, sd, mat, 0, y0 + sw / 2 + i * (h - sw) / (n - 1), z, g, 0.003);
      else box(sw, h, sd, mat, t, y0 + h / 2, z, g, 0.003);
    }
  };
  const feet = (g, w, d = 0.36) => [-w / 2 + 0.06, w / 2 - 0.06].forEach(x => { box(0.05, 0.02, d, M.graphite, x, 0.01, 0, g, 0.005).userData.base = true; });
  const emissiveText = (text, w, h, color = '#ffffff', font = '700 150px "Space Grotesk", sans-serif') => {
    const t = canvasTex(1024, Math.round(1024 * h / w), (g, cw, ch) => {
      g.clearRect(0, 0, cw, ch); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = color; g.shadowBlur = 28; g.fillStyle = color; g.fillText(text, cw / 2, ch / 2); g.shadowBlur = 0; g.fillText(text, cw / 2, ch / 2);
    });
    const m = new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}); m.color.setScalar(2.2);
    return m;
  };
  const beam = (g, x0, z0, x1, z1, y, mat, s = 0.08) => { const L = Math.hypot(x1 - x0, z1 - z0); const b = box(L, s, s, mat, (x0 + x1) / 2, y, (z0 + z1) / 2, g); b.rotation.y = -Math.atan2(z1 - z0, x1 - x0); return b; };
  const lightCone = (g, y, len, r) => {   // faint beam of light below a fitting
    const m = new THREE.MeshBasicMaterial({color: 0xffe2b8, transparent: true, opacity: 0.07, depthWrite: false, side: DS, blending: THREE.AdditiveBlending});
    const geo = new THREE.ConeGeometry(r, len, 32, 1, true); geo.translate(0, -len / 2, 0); geo.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
    const c = new THREE.Mesh(geo, m); c.position.y = y; c.castShadow = false; g.add(c); return c;
  };
  const wallWash = (g, w, h, y, z) => {   // soft vertical glow (uplight / wall wash)
    const t = canvasTex(128, 256, (c, cw, ch) => { const gr = c.createLinearGradient(0, ch, 0, 0); gr.addColorStop(0, 'rgba(255,222,176,.55)'); gr.addColorStop(1, 'rgba(255,222,176,0)'); c.fillStyle = gr; c.fillRect(0, 0, cw, ch); c.globalCompositeOperation = 'destination-in'; const gx = c.createLinearGradient(0, 0, cw, 0); gx.addColorStop(0, 'rgba(0,0,0,0)'); gx.addColorStop(0.5, '#000'); gx.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gx; c.fillRect(0, 0, cw, ch); });
    const geo = new THREE.PlaneGeometry(w, h); geo.boundingBox = new THREE.Box3(new THREE.Vector3(), new THREE.Vector3());
    const p = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}));
    p.position.set(0, y, z); g.add(p); return p;
  };

  const WALL = 'ผนังและกั้นห้อง', SLAT = 'ไม้ระแนง', TABLE = 'โต๊ะ', SEAT = 'เก้าอี้และโซฟา', PLANT = 'ต้นไม้',
    SHELF = 'ชั้นวางและโชว์', LIGHT = 'ไฟส่องสว่าง', ROOF = 'หลังคาและเพดาน', RUG = 'พรม', DECO = 'ป้ายและตกแต่ง',
    TOPS = 'ของบนโต๊ะ', WALLS = 'ของติดผนัง';
  const H = TOP; // wall height above the platform

  // =================== walls & partitions (length / height can be stretched in the editor) ===================
  const plainWall = (id, name, w, h, mat, detail) => item(id, name, WALL, g => {
    box(w, h, 0.08, mat, 0, h / 2, 0, g, 0.004);
    box(w - 0.004, 0.06, 0.07, M.shadow, 0, 0.03, 0, g);   // shadow-gap kick
  }, {stretch: 'xyz', detail});   // length, height and thickness ('หนา') can be typed in
  plainWall('wall1000', 'ผนังเบา 1,000', 1.0, H, M.white, 'ผนังโครงเบา หนา 80 ผิวขาวด้าน • สูง 2,360 + พื้นยก = 2,400');
  plainWall('wall500', 'ผนังเบา 500', 0.5, H, M.white, 'ผนังโครงเบา หนา 80 • 500 × 2,360');
  plainWall('wall2000', 'ผนังเบา 2,000', 2.0, H, M.white, 'ผนังโครงเบา หนา 80 • 2,000 × 2,360');
  plainWall('wallLow', 'ผนังเตี้ย 1,200 × 1,100', 1.2, 1.1, M.white, 'ผนังเตี้ยกั้นโซน หนา 80 • สูง 1,100');
  plainWall('wallGraphite', 'ผนังกราไฟต์ 1,000', 1.0, H, M.graphite, 'ผนังหนา 80 ทำสีกราไฟต์ด้าน • 1,000 × 2,360');
  item('wallOak', 'ผนังไม้โอ๊ก 1,000', WALL, g => { box(1.0, H, 0.08, M.oak, 0, H / 2, 0, g, 0.004); }, {stretch: 'xyz', detail: 'ผนังหนา 80 ปิดลามิเนตไม้โอ๊ก • 1,000 × 2,360'});
  item('wallDoor', 'ผนังมีช่องประตู 1,200', WALL, g => {
    const s = new THREE.Shape([[-0.6, 0], [0.6, 0], [0.6, H], [-0.6, H]].map(p => new THREE.Vector2(...p)));
    const hole = new THREE.Path([[-0.42, 0], [-0.42, 2.05], [0.42, 2.05], [0.42, 0]].map(p => new THREE.Vector2(...p))); s.holes.push(hole);
    extrudeXY(s, 0.08, M.white, g);
  }, {stretch: 'y', detail: 'ผนังหนา 80 + ช่องประตู 840 × 2,050 • 1,200 × 2,360'});
  item('wallArch', 'ผนังช่องโค้ง 1,200', WALL, g => {
    const s = new THREE.Shape([[-0.6, 0], [0.6, 0], [0.6, H], [-0.6, H]].map(p => new THREE.Vector2(...p)));
    const hole = new THREE.Path(); hole.moveTo(-0.4, 0); hole.lineTo(-0.4, 1.6); hole.absarc(0, 1.6, 0.4, Math.PI, 0, true); hole.lineTo(0.4, 0); s.holes.push(hole);
    extrudeXY(s, 0.08, M.white, g);
  }, {stretch: 'y', detail: 'ผนังหนา 80 + ช่องทางเดินโค้งด้านบน กว้าง 800 • 1,200 × 2,360'});
  item('wallWindow', 'ผนังช่องวงกลม 1,200', WALL, g => {
    const s = new THREE.Shape([[-0.6, 0], [0.6, 0], [0.6, H], [-0.6, H]].map(p => new THREE.Vector2(...p)));
    const hole = new THREE.Path(); hole.absarc(0, 1.45, 0.38, 0, Math.PI * 2, true); s.holes.push(hole);
    extrudeXY(s, 0.08, M.white, g);
    const ring = mesh(new THREE.TorusGeometry(0.38, 0.006, 8, 96), M.tealGlow, 0, 1.45, 0.041, g); ring.castShadow = false;
  }, {stretch: 'y', detail: 'ผนังหนา 80 + ช่องวงกลม Ø760 ขอบไฟ LED เขียว CI • 1,200 × 2,360'});
  item('wallGlass', 'ผนังกระจกเฟรมดำ 1,000', WALL, g => {
    box(1.0, 0.04, 0.05, M.black, 0, 0.02, 0, g); box(1.0, 0.04, 0.05, M.black, 0, H - 0.02, 0, g);
    [-0.48, 0.48].forEach(x => box(0.04, H, 0.05, M.black, x, H / 2, 0, g));
    box(0.92, 0.02, 0.05, M.black, 0, 1.0, 0, g);
    const gl = box(0.92, H - 0.08, 0.01, M.glass, 0, H / 2, 0, g); gl.castShadow = false;
  }, {stretch: 'xy', detail: 'กระจกใส 10 มม. เฟรมอะลูมิเนียมดำ 40 • 1,000 × 2,360'});
  item('wallCurve', 'ผนังโค้ง R 1,000', WALL, g => { arcSlab(0.96, 1.04, Math.PI * 0.5, Math.PI, H, M.white, 0, g); }, {stretch: 'y', detail: 'ผนังโค้งหนึ่งในสี่วง รัศมี 1,000 หนา 80 • สูง 2,360'});
  item('wallWave', 'ผนังลอนคลื่น 1,200', WALL, g => {
    const pts = []; for (let i = 0; i <= 48; i++) { const x = -0.6 + i / 48 * 1.2; pts.push(new THREE.Vector2(x, Math.sin(i / 48 * Math.PI * 3) * 0.05)); }
    const s = new THREE.Shape([...pts.map(p => new THREE.Vector2(p.x, p.y + 0.03)), ...pts.reverse().map(p => new THREE.Vector2(p.x, p.y - 0.03))]);
    const geo = new THREE.ExtrudeGeometry(s, {depth: H, bevelEnabled: false}); geo.rotateX(-Math.PI / 2);
    mesh(geo, M.white, 0, 0, 0, g);
  }, {stretch: 'xy', detail: 'ผนังลอนคลื่น (ผิวขาวด้าน) หนา 60 • 1,200 × 2,360'});
  item('column', 'เสาเหลี่ยม 300', WALL, g => { box(0.3, H, 0.3, M.white, 0, H / 2, 0, g, 0.01); }, {stretch: 'y', detail: 'เสาตกแต่ง 300 × 300 ผิวขาวด้าน • สูง 2,360'});
  item('columnRound', 'เสากลม Ø300', WALL, g => { cyl(0.15, 0.15, H, M.white, 0, H / 2, 0, g, 48); cyl(0.152, 0.152, 0.04, M.oak, 0, 0.02, 0, g, 48); }, {stretch: 'y', detail: 'เสากลม Ø300 ฐานไม้โอ๊ก • สูง 2,360'});
  item('curtain', 'ม่านผ้ากั้นห้อง 1,200', WALL, g => {
    const geo = new THREE.PlaneGeometry(1.2, 2.2, 72, 1), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.035);
    geo.computeVertexNormals(); mesh(geo, M.curtain, 0, 1.16, 0, g);
    box(1.3, 0.02, 0.02, M.black, 0, 2.29, 0, g);
    [-0.64, 0.64].forEach(x => { box(0.02, 2.3, 0.02, M.black, x, 1.15, 0, g); box(0.04, 0.015, 0.4, M.black, x, 0.008, 0, g); });
  }, {stretch: 'x', detail: 'ม่านผ้าลินินครีม บนราวเหล็กดำตั้งพื้น • 1,300 × 2,300'});

  // =================== wood slats ===================
  // slat pieces are built for a size: a wider one gets more slats, not wider ones
  const count = (w, pitch) => Math.max(2, Math.round((w - 0.04) / pitch) + 1);
  item('slatWall', 'ผนังระแนงไม้ 1,000', SLAT, (g, w = 1.0, h = H) => {
    box(w, h, 0.04, M.graphite, 0, h / 2, -0.03, g);
    slats(g, M.oak, w, h, count(w, 0.0686), 0.04, 0.03, 0, 0.005);
  }, {sized: true, stretch: 'y', detail: 'ระแนงไม้โอ๊ก 40 × 30 บนแผ่นหลังกราไฟต์ • 1,000 × 2,360'});
  item('slatWallWalnut', 'ผนังระแนงวอลนัท 1,000', SLAT, (g, w = 1.0, h = H) => {
    box(w, h, 0.04, M.black, 0, h / 2, -0.03, g);
    slats(g, M.walnut, w, h, count(w, 0.0686), 0.04, 0.03, 0, 0.005);
  }, {sized: true, stretch: 'y', detail: 'ระแนงไม้วอลนัท 40 × 30 บนแผ่นหลังดำ • 1,000 × 2,360'});
  item('slatOpen', 'ระแนงโปร่งตั้งพื้น 1,200', SLAT, (g, w = 1.2, h = H) => {
    slats(g, M.oak, w, h - 0.04, count(w, 0.116), 0.04, 0.06, 0.02, 0);
    box(w, 0.02, 0.06, M.graphite, 0, 0.01, 0, g); box(w, 0.02, 0.06, M.graphite, 0, h - 0.01, 0, g);
    feet(g, w, 0.4);
  }, {sized: true, stretch: 'y', detail: 'ระแนงไม้โอ๊ก 40 × 60 ห่าง 76 มองทะลุได้ • 1,200 × 2,360'});
  item('slatHorizontal', 'ระแนงแนวนอน 1,000', SLAT, (g, w = 1.0, h = H) => {
    box(w, h, 0.03, M.white, 0, h / 2, -0.03, g);
    slats(g, M.oak, w, h - 0.1, Math.max(2, Math.round((h - 0.145) / 0.0886) + 1), 0.045, 0.025, 0.05, 0.0, true);
  }, {sized: true, stretch: 'y', detail: 'ระแนงไม้โอ๊กแนวนอน 45 × 25 บนแผ่นหลังขาว • 1,000 × 2,360'});
  item('slatCurve', 'ระแนงโค้ง R 900', SLAT, g => {
    for (let i = 0; i <= 14; i++) { const a = Math.PI * (0.5 + 0.5 * i / 14); box(0.04, H - 0.04, 0.05, M.oak, Math.cos(a) * 0.9, (H - 0.04) / 2 + 0.02, Math.sin(a) * 0.9 - 0.45, g, 0.003).rotation.y = -a; }
    arcSlab(0.87, 0.93, Math.PI * 0.5, Math.PI, 0.02, M.graphite, 0, g).position.z = -0.45;
  }, {stretch: 'y', detail: 'ระแนงไม้โอ๊กเรียงโค้งหนึ่งในสี่วง รัศมี 900 • สูง 2,360'});
  item('slatPanel', 'แผงระแนงติดผนัง 600', SLAT, (g, w = 0.6, h = 1.8) => {
    slats(g, M.oak, w, h, count(w, 0.07), 0.04, 0.025, 0, 0.0125);
    box(w, h, 0.012, M.black, 0, h / 2, -0.006, g);
  }, {sized: true, y: PH + 0.3, stretch: 'y', detail: 'แผงระแนงไม้โอ๊ก 600 × 1,800 ยึดผนัง'});
  item('slatTotem', 'เสาระแนงป้าย PIXELS', SLAT, g => {
    box(0.5, 0.02, 0.4, M.graphite, 0, 0.01, 0, g, 0.005).userData.base = true;
    slats(g, M.oak, 0.46, 2.1, 8, 0.04, 0.04, 0.02, 0);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.12), emissiveText('PIXELS', 0.4, 0.12, '#ffffff')); logo.position.set(0, 1.75, 0.025); g.add(logo);
  }, {detail: 'เสาระแนงไม้โอ๊ก 460 × 2,120 + ป้ายไฟ PIXELS'});

  // =================== tables ===================
  item('roundOak', 'โต๊ะกลมไม้ Ø800', TABLE, g => {
    drum(0.4, 0.03, 0.01, M.oak, 0, 0.72, 0, g); cyl(0.04, 0.05, 0.7, M.black, 0, 0.36, 0, g, 24); drum(0.25, 0.02, 0.008, M.black, 0, 0, 0, g);
  }, {top: true, detail: 'ท็อปไม้โอ๊ก Ø800 • ขาเดี่ยวเหล็กดำ • สูง 750'});
  item('marbleRound', 'โต๊ะหินอ่อน Ø600', TABLE, g => {
    drum(0.3, 0.025, 0.006, M.marble, 0, 0.725, 0, g); cyl(0.025, 0.025, 0.71, M.brass, 0, 0.36, 0, g, 24); drum(0.2, 0.015, 0.006, M.brass, 0, 0, 0, g);
  }, {top: true, detail: 'ท็อปหินอ่อนขาว Ø600 • ขาทองเหลือง • สูง 750'});
  item('marbleBlack', 'โต๊ะหินอ่อนดำ 1,200 × 600', TABLE, g => {
    box(1.2, 0.03, 0.6, M.darkMarble, 0, 0.735, 0, g, 0.006);
    [-0.45, 0.45].forEach(x => box(0.08, 0.72, 0.45, M.darkMarble, x, 0.36, 0, g, 0.004));
  }, {top: true, detail: 'หินอ่อนดำลายขาวทั้งตัว • 1,200 × 600 × 750'});
  item('coffeeOval', 'โต๊ะกาแฟวงรี', TABLE, g => {
    const t = drum(0.5, 0.03, 0.012, M.oak, 0, 0.34, 0, g); t.scale.z = 0.55;
    [[-0.32, -0.12], [0.32, -0.12], [-0.32, 0.12], [0.32, 0.12]].forEach(([x, z]) => cyl(0.018, 0.014, 0.34, M.oak, x, 0.17, z, g, 16));
  }, {top: true, detail: 'ไม้โอ๊กวงรี 1,000 × 550 • สูง 370'});
  item('coffeeStone', 'โต๊ะกลางทรงกระบอกหิน', TABLE, g => { drum(0.35, 0.38, 0.02, M.concrete, 0, 0, 0, g); }, {top: true, detail: 'ปูนเปลือยทรงกระบอก Ø700 • สูง 380'});
  item('sideCylinder', 'โต๊ะข้างทรงกระบอก', TABLE, g => { drum(0.2, 0.5, 0.01, M.graphite, 0, 0, 0, g); drum(0.2, 0.012, 0.004, M.oak, 0, 0.5, 0, g); }, {top: true, detail: 'กราไฟต์ด้าน + ท็อปไม้ • Ø400 × 510'});
  item('longBar', 'โต๊ะสูงยาว 1,800 × 500', TABLE, g => {
    box(1.8, 0.04, 0.5, M.oak, 0, 1.03, 0, g, 0.008);
    [-0.8, 0.8].forEach(x => { box(0.04, 1.01, 0.42, M.black, x, 0.505, 0, g); });
    box(1.6, 0.03, 0.03, M.black, 0, 0.3, 0.15, g);
  }, {top: true, stretch: 'x', detail: 'ท็อปไม้โอ๊ก 1,800 × 500 • ขาเหล็กดำแผ่น • สูง 1,050'});
  item('desk', 'โต๊ะทำงานมีลิ้นชัก', TABLE, g => {
    box(1.4, 0.03, 0.65, M.white, 0, 0.735, 0, g, 0.005);
    box(0.45, 0.6, 0.6, M.white, 0.45, 0.42, 0, g, 0.005);
    [0.25, 0.45, 0.62].forEach(y => box(0.43, 0.004, 0.002, M.shadow, 0.45, y, 0.301, g));
    [[-0.66, -0.29], [-0.66, 0.29], [0.66, -0.29], [0.66, 0.29]].forEach(([x, z]) => box(0.03, 0.72, 0.03, M.oak, x, 0.36, z, g));
  }, {top: true, detail: 'ท็อปขาว 1,400 × 650 • ตู้ลิ้นชัก 3 ชั้น • ขาไม้ • สูง 750'});
  item('glassTable', 'โต๊ะกลางกระจก', TABLE, g => {
    const gl = box(1.0, 0.012, 0.6, M.glass, 0, 0.4, 0, g); gl.castShadow = false;
    [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]].forEach(([x, z]) => box(0.02, 0.394, 0.02, M.brass, x, 0.197, z, g));
  }, {top: true, detail: 'กระจกนิรภัย 12 มม. • ขาทองเหลือง • 1,000 × 600 × 410'});
  item('curvedCounter', 'เคาน์เตอร์โค้ง 1,600', TABLE, g => {
    arcSlab(0.75, 1.15, Math.PI * 0.25, Math.PI * 0.75, 0.88, M.white, 0.04, g).position.z = -0.95;
    arcSlab(0.73, 1.17, Math.PI * 0.25, Math.PI * 0.75, 0.03, M.oak, 0.92, g).position.z = -0.95;
    arcSlab(0.74, 1.14, Math.PI * 0.25, Math.PI * 0.75, 0.04, M.shadow, 0, g).position.z = -0.95;
    const led = arcSlab(1.15, 1.152, Math.PI * 0.27, Math.PI * 0.73, 0.006, M.warm, 0.905, g); led.position.z = -0.95; led.castShadow = false;
  }, {top: true, detail: 'เคาน์เตอร์โค้ง ผิวขาวด้าน + ท็อปไม้โอ๊ก + ไฟ LED ใต้ท็อป • สูง 950'});
  item('slatCounter', 'เคาน์เตอร์ระแนงไม้ 1,200', TABLE, g => {
    box(1.2, 0.86, 0.5, M.white, 0, 0.45, -0.02, g, 0.004);
    for (let i = 0; i < 24; i++) box(0.035, 0.84, 0.02, M.oak, -0.58 + i * 0.0504, 0.46, 0.24, g, 0.002);
    box(1.24, 0.03, 0.56, M.white, 0, 0.895, 0, g, 0.005);
    box(1.16, 0.04, 0.46, M.shadow, 0, 0.02, -0.02, g);
  }, {top: true, stretch: 'x', detail: 'หน้าระแนงไม้โอ๊ก + ท็อปขาว • 1,240 × 560 × 910'});

  // =================== seating ===================
  const sofa = (id, name, w, mat, detail, legs = M.oak) => item(id, name, SEAT, g => {
    box(w, 0.2, 0.86, mat, 0, 0.22, 0, g, 0.04);
    const n = Math.max(1, Math.round((w - 0.3) / 0.62));
    for (let i = 0; i < n; i++) box((w - 0.32) / n - 0.012, 0.13, 0.66, mat, -((w - 0.32) / 2) + ((w - 0.32) / n) * (i + 0.5), 0.385, 0.06, g, 0.05);
    for (let i = 0; i < n; i++) { const b = box((w - 0.32) / n - 0.012, 0.42, 0.16, mat, -((w - 0.32) / 2) + ((w - 0.32) / n) * (i + 0.5), 0.6, -0.3, g, 0.06); b.rotation.x = -0.14; }
    [-1, 1].forEach(s => box(0.16, 0.5, 0.86, mat, s * (w / 2 - 0.08), 0.37, 0, g, 0.06));
    box(w - 0.04, 0.5, 0.12, mat, 0, 0.47, -0.37, g, 0.05);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => cyl(0.018, 0.013, 0.12, legs, sx * (w / 2 - 0.08), 0.06, sz * 0.36, g, 16));
  }, {detail});
  sofa('sofa2', 'โซฟา 2 ที่นั่ง', 1.6, M.linen, 'ผ้าลินินครีม • ขาไม้โอ๊ก • 1,600 × 860 × 800');
  sofa('sofa3', 'โซฟา 3 ที่นั่ง', 2.2, M.charcoal, 'ผ้าเทาเข้ม • ขาไม้โอ๊ก • 2,200 × 860 × 800');
  sofa('sofaLeather', 'โซฟาหนัง 2 ที่นั่ง', 1.6, M.leather, 'หนังสีคาราเมล • ขาไม้วอลนัท • 1,600 × 860 × 800', M.walnut);
  item('sofaCurve', 'โซฟาโค้ง', SEAT, g => {
    const z = -0.7;
    arcSlab(0.5, 1.2, Math.PI * 0.18, Math.PI * 0.82, 0.22, M.linen, 0.11, g).position.z = z;
    arcSlab(0.56, 1.1, Math.PI * 0.2, Math.PI * 0.8, 0.12, M.linen, 0.33, g).position.z = z;
    arcSlab(0.5, 0.66, Math.PI * 0.18, Math.PI * 0.82, 0.68, M.linen, 0.11, g).position.z = z;
    arcSlab(0.55, 1.15, Math.PI * 0.2, Math.PI * 0.8, 0.11, M.shadow, 0, g).position.z = z;
  }, {detail: 'โซฟาโค้งผ้าลินินครีม • กว้างราว 2,000 • สูง 790'});
  item('armLeather', 'เก้าอี้เลานจ์หนัง', SEAT, g => {
    const s = box(0.62, 0.12, 0.62, M.leather, 0, 0.34, 0.02, g, 0.05); s.rotation.x = -0.05;
    const b = box(0.62, 0.46, 0.12, M.leather, 0, 0.6, -0.28, g, 0.05); b.rotation.x = -0.25;
    [-1, 1].forEach(sx => { rod([sx * 0.33, 0, 0.3], [sx * 0.33, 0.5, 0.25], 0.012, M.black, g); rod([sx * 0.33, 0, -0.3], [sx * 0.33, 0.82, -0.36], 0.012, M.black, g); rod([sx * 0.33, 0.5, 0.25], [sx * 0.33, 0.5, -0.32], 0.012, M.black, g); });
  }, {detail: 'หนังสีคาราเมล • โครงเหล็กดำ • สูง 850'});
  item('rattanChair', 'เก้าอี้หวาย', SEAT, g => {
    const s = box(0.46, 0.04, 0.44, M.rattan, 0, 0.45, 0, g, 0.01);
    const b = box(0.46, 0.36, 0.03, M.rattan, 0, 0.7, -0.22, g, 0.01); b.rotation.x = -0.12;
    [[-0.21, -0.2], [0.21, -0.2], [-0.21, 0.2], [0.21, 0.2]].forEach(([x, z]) => cyl(0.016, 0.014, 0.45, M.oak, x, 0.225, z, g, 16));
    box(0.5, 0.025, 0.025, M.oak, 0, 0.88, -0.24, g, 0.01);
  }, {detail: 'เบาะ/พนักหวายสาน • โครงไม้โอ๊ก • สูงเบาะ 470'});
  item('wireChair', 'เก้าอี้เหล็กดำ', SEAT, g => {
    box(0.44, 0.02, 0.42, M.black, 0, 0.45, 0, g, 0.005);
    for (let i = 0; i < 7; i++) rod([-0.2 + i * 0.0667, 0.46, -0.21], [-0.2 + i * 0.0667, 0.82, -0.25], 0.004, M.black, g);
    rod([-0.21, 0.82, -0.25], [0.21, 0.82, -0.25], 0.008, M.black, g);
    [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].forEach(([x, z]) => rod([x, 0.45, z], [x * 1.08, 0, z * 1.08], 0.009, M.black, g));
  }, {detail: 'เก้าอี้เหล็กพ่นดำด้าน • สูงเบาะ 460'});
  item('barLeather', 'เก้าอี้บาร์หนังมีพนัก', SEAT, g => {
    box(0.4, 0.06, 0.38, M.blackLeather, 0, 0.75, 0, g, 0.025);
    const b = box(0.4, 0.22, 0.04, M.blackLeather, 0, 0.92, -0.17, g, 0.015); b.rotation.x = -0.1;
    [[-0.16, -0.15], [0.16, -0.15], [-0.16, 0.15], [0.16, 0.15]].forEach(([x, z]) => rod([x, 0.73, z], [x * 1.2, 0, z * 1.2], 0.011, M.brass, g));
    box(0.42, 0.012, 0.012, M.brass, 0, 0.3, 0.18, g);
  }, {detail: 'เบาะหนังดำ • ขาทองเหลือง • สูงเบาะ 780'});
  item('beanbag', 'บีนแบ็ก', SEAT, g => {
    const geo = new THREE.SphereGeometry(0.38, 40, 24), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const yy = y < 0 ? y * 0.45 : y * 0.62 - Math.max(0, z) * 0.35 * (y / 0.38); p.setXYZ(i, x * (1 + (y < 0 ? 0.08 : 0)), yy, z); }
    geo.computeVertexNormals(); mesh(geo, M.tealMatte, 0, 0.17, 0, g);
  }, {detail: 'บีนแบ็กผ้าสีเขียว CI • Ø760 • สูงราว 400'});
  item('woodStool', 'สตูลไม้ทรงกระบอก', SEAT, g => { drum(0.17, 0.45, 0.02, M.oak, 0, 0, 0, g); }, {detail: 'ไม้โอ๊กตัน Ø340 • สูง 450'});
  item('benchPad', 'ม้านั่งบุนวม 1,400', SEAT, g => {
    box(1.4, 0.1, 0.42, M.linen, 0, 0.42, 0, g, 0.04); box(1.38, 0.05, 0.4, M.walnut, 0, 0.345, 0, g, 0.01);
    [[-0.64, -0.17], [0.64, -0.17], [-0.64, 0.17], [0.64, 0.17]].forEach(([x, z]) => cyl(0.02, 0.016, 0.32, M.walnut, x, 0.16, z, g, 16));
  }, {stretch: 'x', detail: 'เบาะผ้าครีม บนโครงวอลนัท • 1,400 × 420 × 470'});
  item('eggChair', 'เก้าอี้ทรงไข่', SEAT, g => {
    const pts = []; for (let i = 0; i <= 20; i++) { const a = -Math.PI / 2 + i / 20 * Math.PI * 0.9; pts.push(new THREE.Vector2(Math.cos(a) * 0.42 + 0.0001, Math.sin(a) * 0.55 + 0.55)); }
    const shell = mesh(new THREE.LatheGeometry(pts, 48, Math.PI * 0.7, Math.PI * 1.6), M.white, 0, 0.12, 0, g); shell.material = M.gloss;
    box(0.5, 0.1, 0.45, M.tealMatte, 0, 0.42, 0.02, g, 0.04);
    cyl(0.03, 0.03, 0.12, M.steel, 0, 0.06, 0, g, 16); drum(0.28, 0.02, 0.008, M.steel, 0, 0, 0, g);
  }, {detail: 'เปลือกไฟเบอร์ขาวเงา + เบาะเขียว CI • ฐานหมุนสเตนเลส • สูง 1,200'});

  // =================== plants ===================
  const R = rng(4242);
  item('monstera', 'มอนสเตอร่า', PLANT, g => {
    const top = pot(0.2, 0.36, M.ceramic, g);
    const leaf = leafGeo(0.36, 0.42, 0.18, 0.12), geos = [], stems = [];
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4 + R() * 0.4, t = 0.55 + R() * 0.55, len = 0.35 + R() * 0.45;
      const ex = Math.sin(t) * len, ey = Math.cos(t) * len;
      const x = Math.sin(a) * ex, z = Math.cos(a) * ex, y = top + ey;
      stems.push(place(new THREE.CylinderGeometry(0.006, 0.008, len, 6).translate(0, len / 2, 0), 0, top, 0, a, t));
      geos.push(place(leaf, x, y, z, a, t + 0.7, 0.8 + R() * 0.45));
    }
    cluster(g, M.leafDark, geos); cluster(g, M.leaf, stems);
  }, {detail: 'มอนสเตอร่าใบใหญ่ กระถางเซรามิกขาว Ø400 • สูงราว 1,100'});
  item('fiddle', 'ไทรใบสัก', PLANT, g => {
    const top = pot(0.2, 0.42, M.graphite, g);
    rod([0, top, 0], [0.02, top + 1.1, 0.01], 0.018, M.trunk, g);
    const leaf = leafGeo(0.26, 0.2, 0.1, 0.15), geos = [];
    for (let i = 0; i < 26; i++) { const y = top + 0.45 + R() * 0.85, a = i * 2.39, r = 0.04 + R() * 0.06; geos.push(place(leaf, Math.sin(a) * r, y, Math.cos(a) * r, a, 0.9 + R() * 0.6, 0.85 + R() * 0.4)); }
    cluster(g, M.leafDark, geos);
  }, {detail: 'ไทรใบสัก ทรงต้นเดี่ยว กระถางกราไฟต์ Ø400 • สูงราว 1,700'});
  item('snakePlant', 'ลิ้นมังกร', PLANT, g => {
    const top = pot(0.16, 0.32, M.concrete, g);
    const blade = bladeGeo(0.7, 0.07, 0.05), geos = [];
    for (let i = 0; i < 14; i++) { const a = R() * Math.PI * 2, r = R() * 0.08; geos.push(place(blade, Math.sin(a) * r, top - 0.02, Math.cos(a) * r, a, (R() - 0.3) * 0.25, 0.6 + R() * 0.55)); }
    cluster(g, M.snake, geos);
  }, {detail: 'ลิ้นมังกร กระถางปูนเปลือย Ø320 • สูงราว 900'});
  item('olive', 'ต้นมะกอก', PLANT, g => {
    const top = pot(0.24, 0.45, M.terracotta, g, {taper: 0.7});
    rod([0, top, 0], [0.05, top + 0.55, 0.02], 0.025, M.trunk, g); rod([0.05, top + 0.55, 0.02], [-0.12, top + 1.0, 0.05], 0.016, M.trunk, g); rod([0.05, top + 0.55, 0.02], [0.18, top + 1.05, -0.05], 0.016, M.trunk, g);
    const leaf = leafGeo(0.08, 0.022, 0.1, 0.05, 3), geos = [];
    for (let i = 0; i < 420; i++) { const u = R() * Math.PI * 2, v = Math.acos(2 * R() - 1), r = 0.32 + R() * 0.12; geos.push(place(leaf, Math.cos(u) * Math.sin(v) * r * 1.2, top + 1.12 + Math.cos(v) * r * 0.75, Math.sin(u) * Math.sin(v) * r, R() * 6.28, R() * 3, 1)); }
    cluster(g, M.olive, geos);
  }, {detail: 'ต้นมะกอกเทียม ใบเทาเขียว กระถางดินเผา Ø480 • สูงราว 1,800'});
  item('bamboo', 'ไผ่ในกระบะยาว', PLANT, g => {
    box(1.0, 0.4, 0.3, M.graphite, 0, 0.2, 0, g, 0.006); box(0.96, 0.01, 0.26, M.soil, 0, 0.385, 0, g).castShadow = false;
    const leaf = leafGeo(0.16, 0.03, 0.15, 0.05, 3), geos = [];
    for (let i = 0; i < 9; i++) {
      const x = -0.42 + i * 0.105 + (R() - 0.5) * 0.03, z = (R() - 0.5) * 0.12, h = 1.5 + R() * 0.4;
      rod([x, 0.39, z], [x + (R() - 0.5) * 0.08, 0.39 + h, z], 0.012, M.bamboo, g);
      for (let k = 0; k < 22; k++) geos.push(place(leaf, x, 0.39 + h * (0.45 + R() * 0.55), z, R() * 6.28, 1.1 + R() * 0.6, 0.8 + R() * 0.5));
    }
    cluster(g, M.leafLight, geos);
  }, {stretch: 'x', detail: 'ไผ่เทียมในกระบะเหล็กกราไฟต์ 1,000 × 300 • สูงราว 2,000'});
  item('fern', 'เฟิร์นบนขาตั้ง', PLANT, g => {
    [0, 1, 2].forEach(i => { const a = i * 2.094; rod([Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16], [Math.cos(a) * 0.12, 0.55, Math.sin(a) * 0.12], 0.008, M.oak, g); });
    g0(g, 0, 0.5, 0); const top = 0.5 + 0.2; mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.22, 40), M.ceramic, 0, 0.61, 0, g);
    const frond = bladeGeo(0.5, 0.09, 0.9), geos = [];
    for (let i = 0; i < 30; i++) geos.push(place(frond, 0, top, 0, R() * 6.28, 0.6 + R() * 0.7, 0.7 + R() * 0.5));
    cluster(g, M.leafLight, geos);
  }, {detail: 'เฟิร์นบอสตันในกระถางเซรามิก บนขาไม้ • สูงราว 1,000'});
  item('cactus', 'กระบองเพชรกลุ่ม', PLANT, g => {
    const top = pot(0.22, 0.3, M.ceramic, g, {taper: 0.9});
    [[0, 0, 0.9, 0.07], [0.09, 0.05, 0.6, 0.055], [-0.08, -0.04, 0.45, 0.05]].forEach(([x, z, h, r]) => {
      const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(r * Math.sqrt(Math.max(0.0001, 1 - Math.max(0, t - 0.85) ** 2 / 0.0225)), t * h)); }
      const geo = new THREE.LatheGeometry(pts, 16); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const ang = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.12 * Math.cos(ang * 8); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
      geo.computeVertexNormals(); mesh(geo, M.cactus, x, top, z, g);
    });
  }, {detail: 'กระบองเพชรทรงเสา 3 ต้น กระถางขาว Ø440 • สูงราว 1,200'});
  item('rubber', 'ยางอินเดีย', PLANT, g => {
    const top = pot(0.18, 0.38, M.black, g);
    const leaf = leafGeo(0.2, 0.11, 0.08, 0.1), geos = [];
    [[0.03, 0.9], [-0.05, 1.05], [0.06, 0.75]].forEach(([x, h]) => { rod([0, top, 0], [x, top + h, x * 0.5], 0.009, M.trunk, g); for (let k = 0; k < 9; k++) geos.push(place(leaf, x * (k / 9), top + h * (0.35 + k / 13), x * 0.5 * (k / 9), k * 2.3, 1.0 + R() * 0.4, 0.9 + R() * 0.3)); });
    cluster(g, M.leafDark, geos);
  }, {detail: 'ยางอินเดียใบมัน กระถางดำ Ø360 • สูงราว 1,400'});
  item('birdParadise', 'ปักษาสวรรค์', PLANT, g => {
    const top = pot(0.24, 0.5, M.white, g, {taper: 0.9});
    const leaf = leafGeo(0.55, 0.26, 0.15, 0.08), stems = [], geos = [];
    for (let i = 0; i < 8; i++) { const a = i * 2.4, t = 0.2 + R() * 0.35, len = 0.6 + R() * 0.6; stems.push(place(new THREE.CylinderGeometry(0.007, 0.01, len, 6).translate(0, len / 2, 0), 0, top, 0, a, t)); geos.push(place(leaf, Math.sin(a) * Math.sin(t) * len, top + Math.cos(t) * len, Math.cos(a) * Math.sin(t) * len, a, t + 0.15, 0.9 + R() * 0.3, (R() - 0.5) * 0.4)); }
    cluster(g, M.leaf, geos); cluster(g, M.leaf, stems);
  }, {detail: 'ปักษาสวรรค์ใบพาย กระถางขาวทรงสูง Ø480 • สูงราว 1,900'});
  item('grassBox', 'กระบะหญ้าประดับ 1,200', PLANT, g => {
    box(1.2, 0.45, 0.32, M.oak, 0, 0.225, 0, g, 0.006); box(1.16, 0.01, 0.28, M.soil, 0, 0.435, 0, g).castShadow = false;
    const blade = bladeGeo(0.5, 0.02, 0.6), geos = [];
    for (let i = 0; i < 220; i++) geos.push(place(blade, (R() - 0.5) * 1.1, 0.43, (R() - 0.5) * 0.24, R() * 6.28, (R() - 0.2) * 0.6, 0.6 + R() * 0.7));
    cluster(g, M.leafLight, geos);
  }, {stretch: 'x', detail: 'หญ้าประดับในกระบะไม้โอ๊ก 1,200 × 320 • สูงราว 900'});
  item('greenWall', 'ผนังต้นไม้ 1,000', PLANT, g => {
    box(1.0, H, 0.06, M.graphite, 0, H / 2, -0.03, g);
    const leaf = leafGeo(0.11, 0.07, 0.15, 0.1, 4), geos = [];
    const geos2 = [];
    for (let i = 0; i < 900; i++) { const x = (R() - 0.5) * 0.9, y = 0.14 + R() * (H - 0.3); (i % 3 ? geos : geos2).push(place(leaf, x, y, 0.01, R() * 6.28 * 0.25 - 0.4 + Math.PI, -1.2 - R() * 0.9, 0.7 + R() * 0.8, R() * 6.28)); }
    cluster(g, M.leaf, geos); cluster(g, M.leafLight, geos2);
  }, {stretch: 'y', detail: 'ผนังต้นไม้เทียม (Green wall) บนแผ่นหลัง • 1,000 × 2,360'});
  item('succulent', 'กระถางไม้อวบน้ำ', TOPS, g => {
    const top = pot(0.06, 0.08, M.concrete, g);
    const leaf = leafGeo(0.05, 0.03, 0.2, 0.2, 3), geos = [];
    for (let i = 0; i < 26; i++) { const k = i / 26, a = i * 2.4; geos.push(place(leaf, 0, top + 0.005, 0, a, 0.3 + k * 1.1, 0.6 + (1 - k) * 0.6)); }
    cluster(g, M.olive, geos);
  }, {detail: 'ไม้อวบน้ำ กระถางปูน Ø120 • สูง 130'});
  item('orchid', 'กล้วยไม้ขาว', TOPS, g => {
    const top = pot(0.07, 0.12, M.ceramic, g);
    const leaf = leafGeo(0.16, 0.06, 0.25, 0.2, 4), geos = [];
    for (let i = 0; i < 5; i++) geos.push(place(leaf, 0, top, 0, i * 1.3, 1.2, 1));
    cluster(g, M.leafDark, geos);
    rod([0, top, 0], [0.03, top + 0.4, 0.02], 0.003, M.trunk, g); rod([0.03, top + 0.4, 0.02], [0.14, top + 0.36, 0.05], 0.003, M.trunk, g);
    const petal = leafGeo(0.03, 0.03, 0.1, 0.1, 3), fl = [];
    for (let k = 0; k < 6; k++) { const x = 0.03 + k * 0.02, y = top + 0.4 - k * 0.008; for (let p = 0; p < 5; p++) fl.push(place(petal, x, y, 0.02 + k * 0.006, 0, 0, 1, p * 1.256)); }
    cluster(g, M.flower, fl);
  }, {detail: 'กล้วยไม้ฟาแลนน็อปซิสสีขาว กระถางเซรามิก • สูง 520'});
  item('hangingPlant', 'ไม้แขวนกระถาง', ROOF, g => {
    rod([0, 0.9, 0], [0, 0.32, 0], 0.003, M.black, g);
    const top = 0.3; mesh(new THREE.SphereGeometry(0.13, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.ceramic, 0, top, 0, g);
    const vine = bladeGeo(0.6, 0.05, -0.2), geos = [];
    for (let i = 0; i < 26; i++) geos.push(place(vine, 0, top - 0.02, 0, R() * 6.28, Math.PI - 0.5 - R() * 0.5, 0.6 + R() * 0.6));
    cluster(g, M.leafLight, geos);
  }, {y: PH + 1.46, detail: 'กระถางแขวนจากโครงหลังคา • ไม้เลื้อยห้อย • ยาวรวม 900'});

  // =================== shelving & display ===================
  item('metalShelf', 'ชั้นวางเหล็ก 5 ชั้น', SHELF, g => {
    [[-0.44, -0.16], [0.44, -0.16], [-0.44, 0.16], [0.44, 0.16]].forEach(([x, z]) => box(0.02, 2.0, 0.02, M.black, x, 1.0, z, g));
    [0.05, 0.5, 0.95, 1.4, 1.85].forEach(y => box(0.9, 0.025, 0.35, M.oak, 0, y, 0, g, 0.003));
  }, {top: true, stretch: 'xy', detail: 'โครงเหล็กดำ + ชั้นไม้โอ๊ก 5 ชั้น • 900 × 350 × 2,000'});
  item('ladderShelf', 'ชั้นบันไดพิงผนัง', SHELF, g => {
    [-0.3, 0.3].forEach(x => rod([x, 0, 0.2], [x, 1.8, -0.15], 0.016, M.oak, g));
    [[0.3, 0.13, 0.34], [0.75, 0.05, 0.27], [1.2, -0.03, 0.2], [1.6, -0.1, 0.14]].forEach(([y, z, d]) => box(0.6, 0.02, d, M.oak, 0, y, z, g, 0.003));
  }, {top: true, detail: 'ชั้นไม้โอ๊กทรงบันไดพิงผนัง 4 ชั้น • 640 × 1,800'});
  item('cubeShelf', 'ชั้นช่องตาราง 3 × 3', SHELF, g => {
    const s = 0.36, t = 0.02;
    for (let i = 0; i <= 3; i++) { box(3 * s + t, t, 0.35, M.white, 0, i * s + t / 2, 0, g); box(t, 3 * s + t, 0.35, M.white, -1.5 * s + i * s, 1.5 * s + t / 2, 0, g); }
    box(3 * s, 3 * s, 0.006, M.oak, 0, 1.5 * s + t / 2, -0.172, g);
  }, {top: true, detail: 'ชั้นช่อง 9 ช่อง ขาว + แผ่นหลังไม้โอ๊ก • 1,100 × 350 × 1,100'});
  item('tallShowcase', 'ตู้โชว์กระจกสูง 1,800', SHELF, g => {
    box(0.6, 0.1, 0.45, M.black, 0, 0.05, 0, g); box(0.6, 0.04, 0.45, M.black, 0, 1.8, 0, g);
    [[-0.29, -0.215], [0.29, -0.215], [-0.29, 0.215], [0.29, 0.215]].forEach(([x, z]) => box(0.02, 1.72, 0.02, M.black, x, 0.94, z, g));
    [0.55, 0.95, 1.35].forEach(y => { const sh = box(0.56, 0.008, 0.41, M.glass, 0, y, 0, g); sh.castShadow = false; });
    [[0, 0.215, 0.56, 0], [0, -0.215, 0.56, 0], [0.29, 0, 0.41, Math.PI / 2], [-0.29, 0, 0.41, Math.PI / 2]].forEach(([x, z, w, r]) => { const p = box(w, 1.68, 0.006, M.glass, x, 0.94, z, g); p.rotation.y = r; p.castShadow = false; });
    const led = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.01), M.warm); led.rotation.x = Math.PI / 2; led.position.set(0, 1.775, 0.17); g.add(led);
  }, {top: true, detail: 'ตู้กระจก 4 ด้าน กรอบดำ 3 ชั้นกระจก ไฟ LED บน • 600 × 450 × 1,820'});
  item('plinthSet', 'แท่นกระบอกชุด 3', SHELF, g => {
    [[-0.22, 0, 0.45, 0.14], [0.12, -0.08, 0.7, 0.16], [0.2, 0.22, 0.3, 0.12]].forEach(([x, z, h, r]) => { cyl(r, r, h, M.white, x, h / 2, z, g, 48); cyl(r + 0.002, r + 0.002, 0.012, M.oak, x, h + 0.006, z, g, 48); });
  }, {top: true, detail: 'แท่นทรงกระบอกขาวด้าน 3 ขนาด + ท็อปไม้ • สูง 300 / 450 / 700'});
  item('plinthWalnut', 'แท่นโชว์วอลนัท 600', SHELF, g => {
    box(0.6, 0.6, 0.6, M.walnut, 0, 0.3, 0, g, 0.006); box(0.56, 0.02, 0.56, M.shadow, 0, 0.01, 0, g);
  }, {top: true, stretch: 'y', detail: 'กล่องไม้วอลนัท 600 × 600 × 600'});
  item('plinthMarble', 'แท่นหินอ่อน 400', SHELF, g => { box(0.4, 1.0, 0.4, M.marble, 0, 0.5, 0, g, 0.004); }, {top: true, stretch: 'y', detail: 'แท่นหินอ่อนขาว 400 × 400 × 1,000'});
  item('pegboard', 'แผงเพกบอร์ดติดผนัง', WALLS, g => {
    const t = canvasTex(512, 512, (c, w) => { c.fillStyle = '#d9c3a2'; c.fillRect(0, 0, w, w); c.fillStyle = '#5c4a35'; for (let y = 16; y < w; y += 32) for (let x = 16; x < w; x += 32) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
    box(1.0, 0.8, 0.018, pm({map: t, roughness: 0.7}), 0, 0.4, 0.009, g);
    [[-0.3, 0.55], [0, 0.55], [0.3, 0.55], [-0.15, 0.25], [0.15, 0.25]].forEach(([x, y]) => { box(0.22, 0.012, 0.12, M.oak, x, y, 0.07, g, 0.002); });
  }, {y: PH + 1.0, top: true, detail: 'เพกบอร์ดไม้ 1,000 × 800 + ชั้นวางเล็ก 5 ชิ้น'});

  // =================== light fittings (emissive) ===================
  item('trackSpot', 'ไฟสปอตราง 1,200', LIGHT, g => {
    box(1.2, 0.03, 0.03, M.black, 0, 0, 0, g);
    [-0.45, -0.15, 0.15, 0.45].forEach((x, i) => {
      const h = g0(g, x, -0.015, 0); h.rotation.x = (i % 2 ? 0.25 : -0.25);
      mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 24), M.black, 0, -0.06, 0, h);
      const lens = mesh(new THREE.CircleGeometry(0.028, 24), M.warm, 0, -0.111, 0, h); lens.rotation.x = Math.PI / 2; lens.castShadow = false;
      lightCone(h, -0.11, 1.2, 0.3);
    });
  }, {y: PH + 2.3, detail: 'รางไฟ 1,200 + สปอต LED 4 ดวง (ติดใต้คานหลังคา)'});
  item('ledLine', 'ไฟเส้น LED 1,000', LIGHT, g => {
    box(1.0, 0.014, 0.018, M.steel, 0, 0.007, 0, g);
    const l = box(0.98, 0.006, 0.012, M.warm, 0, 0.016, 0, g); l.castShadow = false;
  }, {y: PH + 1.2, stretch: 'x', detail: 'ไฟเส้น LED อะลูมิเนียม 1,000 แสงวอร์ม (ติดผนัง/ใต้ชั้น)'});
  item('ledLineTeal', 'ไฟเส้น LED เขียว CI', LIGHT, g => {
    box(1.0, 0.014, 0.018, M.steel, 0, 0.007, 0, g);
    const l = box(0.98, 0.006, 0.012, M.tealGlow, 0, 0.016, 0, g); l.castShadow = false;
  }, {y: PH + 1.2, stretch: 'x', detail: 'ไฟเส้น LED 1,000 สีเขียว CI'});
  item('ledPole', 'ไฟเสา LED ตั้งพื้น', LIGHT, g => {
    drum(0.12, 0.02, 0.006, M.black, 0, 0, 0, g); box(0.03, 1.8, 0.03, M.black, 0, 0.92, 0, g);
    const l = box(0.012, 1.7, 0.034, M.warm, 0, 0.94, 0, g); l.castShadow = false;
  }, {detail: 'ไฟเสา LED ตั้งพื้น สูง 1,830'});
  item('pendantGlobe', 'ไฟแขวนลูกแก้ว', LIGHT, g => {
    rod([0, 0.9, 0], [0, 0.2, 0], 0.002, M.black, g); cyl(0.02, 0.02, 0.04, M.brass, 0, 0.19, 0, g, 16);
    const s = mesh(new THREE.SphereGeometry(0.15, 40, 20), new THREE.MeshStandardMaterial({color: 0xfff4e4, emissive: 0xffd8a6, emissiveIntensity: 1.3, roughness: 0.3}), 0, 0.04, 0, g); s.castShadow = false;
    lightCone(g, -0.1, 1.0, 0.45);
  }, {y: PH + 1.46, detail: 'โคมแก้วฝ้า Ø300 แขวนจากโครงหลังคา • สายยาว 900'});
  item('pendantCone', 'ไฟแขวนทรงกรวย', LIGHT, g => {
    rod([0, 0.8, 0], [0, 0.17, 0], 0.002, M.black, g);
    mesh(new THREE.CylinderGeometry(0.03, 0.17, 0.18, 40, 1, true), new THREE.MeshPhysicalMaterial({color: 0x1e1f22, roughness: 0.4, metalness: 0.4, side: DS}), 0, 0.08, 0, g);
    const b = mesh(new THREE.CircleGeometry(0.15, 32), M.warm, 0, -0.005, 0, g); b.rotation.x = Math.PI / 2; b.castShadow = false;
    lightCone(g, -0.01, 1.2, 0.5);
  }, {y: PH + 1.56, detail: 'โคมเหล็กดำทรงกรวย Ø340 แขวนจากโครงหลังคา'});
  item('pendantTrio', 'ไฟแขวนชุด 3 ดวง', LIGHT, g => {
    box(1.1, 0.02, 0.04, M.black, 0, 0.8, 0, g);
    [-0.4, 0, 0.4].forEach(x => {
      rod([x, 0.8, 0], [x, 0.3, 0], 0.002, M.black, g);
      mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.14, 32, 1, true), M.brass, x, 0.24, 0, g);
      const b = mesh(new THREE.CircleGeometry(0.06, 24), M.warm, x, 0.17, 0, g); b.rotation.x = Math.PI / 2; b.castShadow = false;
      lightCone(g.children.at(-1), 0, 0.9, 0.3).position.set(x, 0.17, 0);
    });
  }, {y: PH + 1.5, detail: 'โคมทองเหลือง 3 ดวงบนรางดำ 1,100 (แขวนจากโครงหลังคา)'});
  item('globeLamp', 'โคมไฟลูกโลกตั้งพื้น', LIGHT, g => {
    drum(0.14, 0.025, 0.008, M.brass, 0, 0, 0, g); cyl(0.008, 0.008, 1.2, M.brass, 0, 0.62, 0, g, 12);
    const s = mesh(new THREE.SphereGeometry(0.16, 40, 20), new THREE.MeshStandardMaterial({color: 0xfff4e4, emissive: 0xffd8a6, emissiveIntensity: 1.3, roughness: 0.3}), 0, 1.36, 0, g); s.castShadow = false;
    glow(0.8, 0.8, 0.002, g);
  }, {detail: 'โคมแก้วฝ้า Ø320 บนเสาทองเหลือง • สูง 1,520'});
  item('arcLamp', 'โคมไฟโค้ง', LIGHT, g => {
    box(0.3, 0.06, 0.3, M.marble, 0, 0.03, 0, g, 0.005);
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.06, 0), new THREE.Vector3(0, 2.3, 0.2), new THREE.Vector3(0, 1.7, 1.0));
    mesh(new THREE.TubeGeometry(curve, 48, 0.009, 8), M.steel, 0, 0, 0, g);
    const sh = mesh(new THREE.SphereGeometry(0.18, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({color: 0xd7d9dc, metalness: 1, roughness: 0.25, side: DS}), 0, 1.62, 1.0, g);
    const b = mesh(new THREE.CircleGeometry(0.17, 32), M.warm, 0, 1.62, 1.0, g); b.rotation.x = Math.PI / 2; b.castShadow = false;
    lightCone(g, 1.62, 1.2, 0.5).position.z = 1.0;
  }, {detail: 'โคมไฟโค้งฐานหินอ่อน ยื่นยาว 1,000 • สูง 2,000'});
  item('uplight', 'ไฟส่องผนัง (อัปไลต์)', LIGHT, g => {
    drum(0.06, 0.08, 0.01, M.black, 0, 0, 0, g);
    const l = mesh(new THREE.CircleGeometry(0.045, 24), M.warm, 0, 0.081, 0, g); l.rotation.x = -Math.PI / 2; l.castShadow = false;
    wallWash(g, 0.9, 1.9, 0.98, -0.07);
  }, {detail: 'ไฟส่องขึ้นผนัง (วางชิดผนัง) • Ø120 สูง 80'});
  item('ringLight', 'วงแหวนไฟ LED Ø1,200', LIGHT, g => {
    const r = mesh(new THREE.TorusGeometry(0.6, 0.025, 16, 128), M.black, 0, 0, 0, g);
    const l = mesh(new THREE.TorusGeometry(0.6, 0.012, 8, 128), M.warm, 0, 0, 0.018, g); l.castShadow = false;
  }, {y: PH + 1.4, detail: 'วงแหวนไฟ LED Ø1,200 ติดผนัง (ฉากถ่ายรูป)'});
  item('neonPixels', 'ป้ายไฟนีออน PIXELS', LIGHT, g => {
    const back = box(0.9, 0.26, 0.01, M.acrylic, 0, 0, 0, g); back.castShadow = false;
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.24), emissiveText('PIXELS', 0.86, 0.24, '#ffffff')); t.position.z = 0.007; g.add(t);
    const dot = mesh(new THREE.CircleGeometry(0.012, 24), M.tealGlow, -0.36, 0.055, 0.008, g); dot.castShadow = false;
  }, {y: PH + 1.6, detail: 'ป้ายไฟนีออน LED "PIXELS" บนอะคริลิกใส 900 × 260 (ติดผนัง)'});
  item('neonLive', 'ป้ายไฟนีออน LIVE', LIGHT, g => {
    const back = box(0.5, 0.2, 0.01, M.acrylic, 0, 0, 0, g); back.castShadow = false;
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.18), emissiveText('● LIVE', 0.48, 0.18, '#ff5a4e')); t.position.z = 0.007; g.add(t);
  }, {y: PH + 1.6, detail: 'ป้ายไฟนีออน "● LIVE" สีแดง 500 × 200 (ติดผนัง)'});
  item('tableLamp', 'โคมไฟตั้งโต๊ะ', TOPS, g => {
    mesh(new THREE.SphereGeometry(0.07, 32, 16), M.ceramic, 0, 0.07, 0, g);
    const s = mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.14, 40, 1, true), M.shadeGlow, 0, 0.22, 0, g); s.castShadow = false;
  }, {detail: 'โคมไฟเซรามิก + โป๊ะผ้า • สูง 290'});

  // =================== roof / ceiling (all under 2,400 from the mall floor) ===================
  const alu = M.graphite;
  item('portalBeam', 'ซุ้มเฟรมอะลูมิเนียม 2,800', ROOF, g => {
    [-1.36, 1.36].forEach(x => box(0.08, H - 0.12, 0.08, alu, x, (H - 0.12) / 2, 0, g));
    box(2.8, 0.12, 0.08, alu, 0, H - 0.06, 0, g);
    const l = box(2.6, 0.006, 0.02, M.warm, 0, H - 0.123, 0, g); l.castShadow = false;
  }, {stretch: 'xy', detail: 'เสา + คานอะลูมิเนียมกราไฟต์ 80 × 80 • ไฟ LED ใต้คาน • 2,800 × 2,360'});
  item('roofFrame', 'โครงหลังคาเฟรม 2,800 × 2,800', ROOF, g => {
    const s = 1.36, y = H - 0.06;
    [[-s, -s], [s, -s], [-s, s], [s, s]].forEach(([x, z]) => box(0.08, H - 0.12, 0.08, alu, x, (H - 0.12) / 2, z, g));
    beam(g, -s, -s, s, -s, y, alu); beam(g, -s, s, s, s, y, alu); beam(g, -s, -s, -s, s, y, alu); beam(g, s, -s, s, s, y, alu);
    beam(g, -s, 0, s, 0, y, alu, 0.06);
    [[-s, s, s, s], [s, -s, s, s], [-s, -s, s, -s], [-s, -s, -s, s]].forEach(([a, b, c, d]) => { const l = beam(g, a, b, c, d, y - 0.063, M.warm, 0.012); l.scale.y = 0.4; l.castShadow = false; });
  }, {stretch: 'xyz', detail: 'โครงเสา 4 ต้น + คานรอบ อะลูมิเนียมกราไฟต์ 80 × 80 • ไฟ LED ใต้คาน • สูง 2,360'});
  item('pergola', 'เพอร์โกลาระแนงไม้', ROOF, g => {
    const s = 1.36, y = H - 0.06;
    [[-s, -s], [s, -s], [-s, s], [s, s]].forEach(([x, z]) => box(0.09, H - 0.12, 0.09, M.oak, x, (H - 0.12) / 2, z, g, 0.004));
    beam(g, -s, -s, -s, s, y, M.oak, 0.1); beam(g, s, -s, s, s, y, M.oak, 0.1);
    for (let i = 0; i < 18; i++) { const z = -s + 0.05 + i * (2 * s - 0.1) / 17; box(2.82, 0.08, 0.035, M.oak, 0, y + 0.0, z, g, 0.003); }
  }, {stretch: 'xyz', detail: 'เสาไม้ + ระแนงหลังคาไม้โอ๊ก 18 ซี่ • 2,820 × 2,820 × 2,360'});
  item('slatCeiling', 'แผงระแนงเพดาน 2,800 × 1,400', ROOF, g => {
    for (let i = 0; i < 20; i++) box(0.04, 0.08, 1.4, M.oak, -1.38 + i * (2.76 / 19), 0, 0, g, 0.003);
    [-0.6, 0.6].forEach(z => box(2.8, 0.02, 0.04, M.black, 0, 0.05, z, g));
  }, {y: PH + 2.24, stretch: 'xz', detail: 'แผงระแนงไม้โอ๊ก 40 × 80 ใต้โครงหลังคา • 2,800 × 1,400 (วางบนโครงเฟรม)'});
  item('canopy', 'ผ้าใบหลังคาโค้ง', ROOF, g => {
    const s = 1.36;
    [[-s, -s], [s, -s], [-s, s], [s, s]].forEach(([x, z]) => box(0.06, H - 0.2, 0.06, M.black, x, (H - 0.2) / 2, z, g));
    const geo = new THREE.PlaneGeometry(2.8, 2.8, 32, 32); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 1.4, z = p.getZ(i) / 1.4; p.setY(i, -0.14 * (1 - x * x) * (1 - z * z) - 0.04 * (1 - z * z)); }
    geo.computeVertexNormals(); mesh(geo, M.canvasWhite, 0, H - 0.2, 0, g);
  }, {stretch: 'xyz', detail: 'ผ้าใบขาวขึงหย่อนบนเสาเหล็กดำ 4 ต้น • 2,800 × 2,800 สูง 2,360'});
  item('barrelRoof', 'หลังคาผ้าทรงโค้ง', ROOF, g => {
    const s = 1.36;
    [-s, s].forEach(z => { [-s, s].forEach(x => box(0.05, 1.96, 0.05, M.black, x, 0.98, z, g)); });
    const geo = new THREE.CylinderGeometry(1.4, 1.4, 2.8, 48, 1, true, -Math.PI / 2, Math.PI); geo.rotateZ(Math.PI / 2); geo.rotateY(Math.PI / 2);
    const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.27);
    geo.computeVertexNormals(); mesh(geo, M.canvasWhite, 0, 1.96, 0, g);
    [-s, s].forEach(z => { const a = mesh(new THREE.TorusGeometry(1.4, 0.02, 8, 64, Math.PI), M.black, 0, 1.96, z, g); a.scale.y = 0.27; });
  }, {stretch: 'xz', detail: 'ผ้าใบขาวทรงโค้งบนโครงเหล็กดำ • 2,800 × 2,800 สูง 2,360'});
  item('archGate', 'ซุ้มประตูโค้ง', ROOF, g => {
    const s = new THREE.Shape(); s.moveTo(-1.2, 0); s.lineTo(-1.2, H - 1.2); s.absarc(0, H - 1.2, 1.2, Math.PI, 0, true); s.lineTo(1.2, 0); s.lineTo(0.96, 0); s.lineTo(0.96, H - 1.2); s.absarc(0, H - 1.2, 0.96, 0, Math.PI, false); s.lineTo(-0.96, 0); s.closePath();
    extrudeXY(s, 0.24, M.white, g);
    const t = new THREE.Shape(); t.absarc(0, H - 1.2, 0.97, 0, Math.PI, false); t.absarc(0, H - 1.2, 0.95, Math.PI, 0, true);
    const tg = extrudeXY(t, 0.005, M.tealGlow, g, 0.122); tg.castShadow = false;
  }, {stretch: 'x', detail: 'ซุ้มโค้งผิวขาวด้าน ลึก 240 + เส้นไฟเขียว CI • 2,400 × 2,360'});
  item('headerFascia', 'ป้ายคานหัวบูธ 2,800', ROOF, g => {
    box(2.8, 0.3, 0.06, M.white, 0, 0, 0, g, 0.006);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), new THREE.MeshPhysicalMaterial({map: canvasTex(1024, 228, (c, w, h) => { c.fillStyle = '#25282d'; c.font = '700 170px "Space Grotesk", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PIXELS', w / 2 + 30, h / 2 + 6); c.fillStyle = '#00b5b8'; c.beginPath(); c.arc(w / 2 - 330, h / 2 - 50, 22, 0, 7); c.fill(); }), transparent: true, roughness: 0.5}));
    t.position.z = 0.031; g.add(t);
  }, {y: PH + 2.21, stretch: 'x', detail: 'แผงป้ายหัวบูธ 2,800 × 300 + โลโก้ PIXELS (วางบนคานหน้า)'});
  item('haloRing', 'วงแหวนแขวน Ø2,000', ROOF, g => {
    [0, 1, 2].forEach(i => { const a = i * 2.094; rod([Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0], [Math.cos(a) * 0.3, 0.3, Math.sin(a) * 0.3], 0.002, M.black, g); });
    const r = mesh(new THREE.TorusGeometry(1.0, 0.04, 16, 160), M.white, 0, 0, 0, g); r.rotation.x = Math.PI / 2;
    const l = mesh(new THREE.TorusGeometry(1.0, 0.012, 8, 160), M.warm, 0, -0.035, 0, g); l.rotation.x = Math.PI / 2; l.castShadow = false;
  }, {y: PH + 2.0, detail: 'วงแหวนขาว Ø2,000 ไฟ LED ด้านล่าง แขวนจากโครงหลังคา • ท็อปที่ 2,340'});
  item('woodBeams', 'คานไม้ลอย 5 ตัว', ROOF, g => {
    for (let i = 0; i < 5; i++) box(2.8, 0.12, 0.06, M.oak, 0, 0, -1.0 + i * 0.5, g, 0.004);
  }, {y: PH + 2.2, stretch: 'xz', detail: 'คานไม้โอ๊ก 60 × 120 ห่าง 500 วางบนโครงเฟรม • 2,800 × 2,060'});

  // =================== rugs ===================
  const rugTex = (draw, w = 1024, h = 1024) => canvasTex(w, h, draw);
  const rug = (id, name, geoFn, map, detail, opt = {}) => item(id, name, RUG, g => {
    const m = mesh(geoFn(), pm({map, roughness: 1, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.8, envMapIntensity: 0.2, ...opt}), 0, 0.004, 0, g); m.castShadow = false;
  }, {detail});
  rug('rugCream', 'พรมขนนุ่มครีม Ø2,000', () => new THREE.CylinderGeometry(1.0, 1.0, 0.008, 96), rugTex((c, w) => { c.fillStyle = '#e8e0d0'; c.fillRect(0, 0, w, w); const r = rng(3); for (let i = 0; i < 9000; i++) { c.fillStyle = r() > 0.5 ? 'rgba(255,255,255,.18)' : 'rgba(150,135,110,.12)'; c.fillRect(r() * w, r() * w, 2, 2); } }), 'พรมขนนุ่มสีครีม Ø2,000');
  rug('rugJute', 'พรมเสื่อปอ 1,600 × 2,300', () => new THREE.BoxGeometry(1.6, 0.008, 2.3), rugTex((c, w, h) => { c.fillStyle = '#c3a477'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { c.fillStyle = y % 16 ? 'rgba(90,64,30,.18)' : 'rgba(255,240,210,.15)'; c.fillRect(0, y, w, 4); } c.strokeStyle = '#8d7047'; c.lineWidth = 26; c.strokeRect(20, 20, w - 40, h - 40); }, 1024, 1472), 'พรมเสื่อปอทอมือ 1,600 × 2,300');
  rug('rugStripe', 'พรมลายทาง 1,400 × 2,000', () => new THREE.BoxGeometry(1.4, 0.008, 2.0), rugTex((c, w, h) => { c.fillStyle = '#f0ede6'; c.fillRect(0, 0, w, h); ['#2b2e34', '#00a6a9', '#2b2e34'].forEach((col, i) => { c.fillStyle = col; c.fillRect(0, h * (0.3 + i * 0.16), w, h * 0.04); }); }, 1024, 1462), 'พรมลายทางกราไฟต์ / เขียว CI 1,400 × 2,000');
  rug('rugTeal', 'พรมกลมเขียว CI Ø1,400', () => new THREE.CylinderGeometry(0.7, 0.7, 0.008, 96), rugTex((c, w) => { c.fillStyle = '#0a8f92'; c.fillRect(0, 0, w, w); c.strokeStyle = '#e9f7f6'; c.lineWidth = 14; for (let r = 120; r < w / 2; r += 120) { c.beginPath(); c.arc(w / 2, w / 2, r, 0, 7); c.stroke(); } }), 'พรมกลมสีเขียว CI ลายวง Ø1,400');
  rug('floorSticker', 'สติกเกอร์พื้นวงกลม Ø900', () => new THREE.CylinderGeometry(0.45, 0.45, 0.002, 96), rugTex((c, w) => { c.fillStyle = '#25282d'; c.beginPath(); c.arc(w / 2, w / 2, w / 2, 0, 7); c.fill(); c.strokeStyle = '#00b5b8'; c.lineWidth = 28; c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 40, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.font = '700 120px "IBM Plex Sans Thai", sans-serif'; c.textAlign = 'center'; c.fillText('ยืนตรงนี้', w / 2, w / 2 + 10); c.font = '500 60px "IBM Plex Sans Thai", sans-serif'; c.fillText('ดูตัวเองบนจอ', w / 2, w / 2 + 110); }), 'สติกเกอร์พื้น Ø900 "ยืนตรงนี้"', {sheen: 0, roughness: 0.5});

  // =================== decor & tabletop ===================
  item('vaseBranch', 'แจกันกิ่งไม้', TOPS, g => {
    const pts = [[0, 0], [0.06, 0], [0.09, 0.08], [0.06, 0.22], [0.035, 0.3], [0.04, 0.32]].map(p => new THREE.Vector2(...p));
    mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(24), 40), M.ceramic, 0, 0, 0, g);
    [[0.12, 0.7, 0.05], [-0.1, 0.62, -0.04], [0.02, 0.75, -0.1]].forEach(([x, y, z]) => rod([0, 0.3, 0], [x, y, z], 0.004, M.trunk, g));
  }, {detail: 'แจกันเซรามิกขาว + กิ่งไม้แห้ง • สูง 750'});
  item('books', 'หนังสือกอง', TOPS, g => {
    const cols = [0x2b2e34, 0xe8e2d6, 0x00a6a9, 0xb9694a];
    cols.forEach((c, i) => { const b = box(0.26 - i * 0.02, 0.035, 0.2 - i * 0.012, pm({color: c, roughness: 0.6}), (i % 2) * 0.01, 0.0175 + i * 0.035, 0, g, 0.002); b.rotation.y = (i - 1.5) * 0.08; });
  }, {top: true, detail: 'หนังสือ 4 เล่มวางซ้อน • ตกแต่ง'});
  item('tvEasel', 'ทีวี 65" ขาตั้งพื้น', DECO, g => {
    rod([-0.35, 0, 0.25], [-0.3, 1.9, -0.05], 0.015, M.oak, g); rod([0.35, 0, 0.25], [0.3, 1.9, -0.05], 0.015, M.oak, g); rod([0, 0, -0.35], [0, 1.85, -0.07], 0.015, M.oak, g);
    const tv = g0(g, 0, 1.25, 0.02); tv.rotation.x = -0.08;
    box(1.45, 0.83, 0.03, M.black, 0, 0, 0, tv, 0.004);
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.8), screenMat || M.black); s.position.z = 0.0155; tv.add(s);
  }, {detail: 'ทีวี 65" บนขาตั้งไม้ 3 ขา • สูง 1,900'});
  item('poster', 'กรอบภาพติดผนัง', WALLS, g => {
    box(0.62, 0.86, 0.025, M.black, 0, 0, 0.0125, g, 0.003);
    const t = canvasTex(620, 860, (c, w, h) => { c.fillStyle = '#efece5'; c.fillRect(0, 0, w, h); c.fillStyle = '#00b5b8'; c.beginPath(); c.arc(w * 0.62, h * 0.38, 150, 0, 7); c.fill(); c.fillStyle = '#25282d'; c.fillRect(w * 0.15, h * 0.52, w * 0.5, h * 0.3); c.fillStyle = '#c9a57a'; c.beginPath(); c.moveTo(w * 0.2, h * 0.9); c.lineTo(w * 0.8, h * 0.9); c.lineTo(w * 0.5, h * 0.62); c.fill(); c.fillStyle = '#25282d'; c.font = '600 34px "Space Grotesk", sans-serif'; c.fillText('PEACE OF MIND', 40, 70); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.8), pm({map: t, roughness: 0.6})); p.position.z = 0.026; g.add(p);
  }, {y: PH + 1.5, detail: 'กรอบอะลูมิเนียมดำ 620 × 860 • ภาพกราฟิกตัวอย่าง'});
  item('mirrorRound', 'กระจกกลมติดผนัง', WALLS, g => {
    const f = mesh(new THREE.TorusGeometry(0.4, 0.015, 12, 96), M.brass, 0, 0, 0.015, g);
    mesh(new THREE.CircleGeometry(0.4, 64), pm({color: 0xdfe5e6, metalness: 1, roughness: 0.04, envMapIntensity: 1.2}), 0, 0, 0.012, g);
  }, {y: PH + 1.5, detail: 'กระจกเงากลม Ø800 ขอบทองเหลือง'});
  item('clock', 'นาฬิกาติดผนัง', WALLS, g => {
    drum(0.18, 0.03, 0.008, M.white, 0, 0, 0, g).rotation.x = Math.PI / 2;
    const t = canvasTex(512, 512, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.fillStyle = '#25282d'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.fillRect(w / 2 + Math.sin(a) * 200 - 4, w / 2 - Math.cos(a) * 200 - 14, 8, 28); } c.lineCap = 'round'; c.strokeStyle = '#25282d'; c.lineWidth = 12; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + 90, w / 2 - 60); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 - 40, w / 2 - 160); c.stroke(); c.fillStyle = '#00b5b8'; c.beginPath(); c.arc(w / 2, w / 2, 14, 0, 7); c.fill(); });
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.17, 64), pm({map: t, roughness: 0.5})); f.position.z = 0.031; g.add(f);
  }, {y: PH + 1.8, detail: 'นาฬิกาแขวน Ø360 เข็มเขียว CI'});
  item('cushions', 'หมอนอิง 2 ใบ', TOPS, g => {
    [[-0.12, M.tealMatte, 0.2], [0.12, M.linen, -0.25]].forEach(([x, m, r]) => { const c = box(0.42, 0.42, 0.12, m, x, 0.2, 0, g, 0.05); c.rotation.set(-0.3, r, 0); });
  }, {detail: 'หมอนอิง 420 × 420 สีเขียว CI + ครีม (วางบนโซฟา)'});
  item('speaker', 'ลำโพงตั้งพื้น', DECO, g => {
    box(0.24, 1.0, 0.28, M.walnut, 0, 0.5, 0, g, 0.01);
    const grill = box(0.2, 0.9, 0.006, M.charcoal, 0, 0.52, 0.141, g, 0.002); grill.castShadow = false;
  }, {detail: 'ลำโพงตั้งพื้นตู้ไม้วอลนัท • 240 × 280 × 1,000'});
  item('waterDispenser', 'ตู้น้ำดื่มสำหรับลูกค้า', DECO, g => {
    box(0.32, 1.0, 0.32, M.white, 0, 0.5, 0, g, 0.01);
    const bottle = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.4, 40), M.glass, 0, 1.2, 0, g); bottle.castShadow = false;
    box(0.2, 0.1, 0.02, M.graphite, 0, 0.85, 0.165, g, 0.004);
  }, {detail: 'ตู้กดน้ำ 320 × 320 สูง 1,400'});
}
