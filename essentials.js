// Booth essentials for "จัดบูธเอง" (Claude, 2026-12-19): the practical things a mall booth needs — safety, queue
// posts, signage, CCTV demo gear, sales-desk items, wall screens. Real size in metres, origin on the footprint centre
// at platform level, front = +Z (wall pieces: back on z = 0). Everything stays at or below 2,360 above the platform.
// Sign artwork uses the CI logo (assets/pixels-logo.png) and general wording only: no prices, no promotions.
import * as THREE from 'three';

export const ESS = 'ของจำเป็นในบูธ';
const TOPS = 'ของบนโต๊ะ', WALLS = 'ของติดผนัง';
const TEAL = '#00b5b8', INK = '#1f2328';
const FONT = '"IBM Plex Sans Thai", sans-serif';

const logoImg = new Image(); logoImg.src = 'assets/pixels-logo.png';
// the logo at (x, y) and width w; dark = white letters (teal dot kept) for dark backgrounds
export function drawLogo(g, x, y, w, dark = false) {
  if (!logoImg.naturalWidth) return;
  const h = w * logoImg.naturalHeight / logoImg.naturalWidth;
  if (!dark) { g.drawImage(logoImg, x, y, w, h); return; }
  const o = document.createElement('canvas'); o.width = Math.ceil(w); o.height = Math.ceil(h);
  const og = o.getContext('2d'); og.drawImage(logoImg, 0, 0, w, h);
  og.globalCompositeOperation = 'source-in'; og.fillStyle = '#fff'; og.fillRect(0, 0, w, h);
  og.globalCompositeOperation = 'source-over'; og.fillStyle = TEAL; og.beginPath(); og.arc(w * 46 / 1896, h * 188 / 308, h * 46 / 308, 0, 7); og.fill();
  g.drawImage(o, x, y);
}
// canvas artwork, painted again once the web fonts and the logo have loaded
export function art(w, h, paint, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  const run = () => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); paint(g, w, h); t.needsUpdate = true; };
  run(); document.fonts?.ready.then(run);
  if (!logoImg.naturalWidth) logoImg.addEventListener('load', run, {once: true});
  return t;
}
export const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const text = (g, s, x, y, size, color = INK, weight = 600, align = 'left') => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };

export function buildEssentials({item, M, mesh, box, cyl, drum, rod, screenMat, PH, oakTex}) {
  const pm = o => new THREE.MeshPhysicalMaterial(o);
  const DS = THREE.DoubleSide;
  // ---- materials (the finishes also show up as colour swatches in the editor) ----
  const terrazzoTex = art(512, 512, (g, w) => {
    g.fillStyle = '#ece8e1'; g.fillRect(0, 0, w, w);
    let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const cols = ['#b9b2a6', '#8f8a82', '#d7cbb8', '#5f6064', '#c9a57a', '#9fc9c6'];
    for (let i = 0; i < 900; i++) { g.fillStyle = cols[i % cols.length]; g.beginPath(); const x = r() * w, y = r() * w, k = 2 + r() * 9; g.ellipse(x, y, k, k * (0.5 + r() * 0.5), r() * 3, 0, 7); g.fill(); }
  }, [2, 2]);
  const X = {
    ash: pm({map: oakTex, color: 0xf6ecdb, roughness: 0.5, clearcoat: 0.15, clearcoatRoughness: 0.4, envMapIntensity: 0.65}),
    terrazzo: pm({map: terrazzoTex, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.25, envMapIntensity: 0.7}),
    champagne: pm({color: 0xd8c39a, roughness: 0.3, metalness: 1, envMapIntensity: 1}),
    fireRed: pm({color: 0xc21f27, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, envMapIntensity: 0.7}),
    rubber: pm({color: 0x24262a, roughness: 0.92, envMapIntensity: 0.3}),
    beltTeal: pm({color: 0x00a2a5, roughness: 0.75, envMapIntensity: 0.4}),
    grass: pm({color: 0x6f8f5a, roughness: 0.95, envMapIntensity: 0.3}),
    camWhite: pm({color: 0xf4f4f2, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.7})
  };
  Object.assign(M, X);
  const lens = pm({color: 0x0b0c0e, roughness: 0.08, metalness: 0.4, clearcoat: 1, envMapIntensity: 1.2});
  const printMat = (t, extra = {}) => pm({map: t, roughness: 0.55, envMapIntensity: 0.4, ...extra});
  const litMat = (t, k = 1.15) => { const m = new THREE.MeshBasicMaterial({map: t, toneMapped: false}); m.color.setScalar(k); return m; };
  const plane = (w, h, mat, x, y, z, g, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.rotation.y = ry; p.castShadow = false; p.receiveShadow = true; g.add(p); return p; };
  const grp = (g, x, y, z) => { const n = new THREE.Group(); n.position.set(x, y, z); g.add(n); return n; };
  const tags = [ESS];

  // small procedural cameras (demo pole, wall panel, house model)
  const bullet = (g, x, y, z, yaw = 0, s = 1) => {
    const c = grp(g, x, y, z); c.rotation.set(0.16, yaw, 0, 'YXZ');
    const body = cyl(0.034 * s, 0.034 * s, 0.16 * s, M.camWhite, 0, 0, 0.02 * s, c, 24); body.rotation.x = Math.PI / 2;
    box(0.078 * s, 0.01 * s, 0.2 * s, M.camWhite, 0, 0.039 * s, 0.03 * s, c, 0.004 * s);
    const l = cyl(0.025 * s, 0.025 * s, 0.006 * s, lens, 0, 0, 0.1 * s, c, 24); l.rotation.x = Math.PI / 2;
    rod([0, 0, -0.05 * s], [0, 0, -0.12 * s], 0.012 * s, M.camWhite, c);
    return c;
  };
  const turret = (g, x, y, z, s = 1, face = 0) => {   // eyeball dome on a round base, base on the mount (−Z side)
    const c = grp(g, x, y, z); c.rotation.y = face;
    const b = drum(0.055 * s, 0.02 * s, 0.006 * s, M.camWhite, 0, 0, 0, c); b.rotation.x = Math.PI / 2; b.position.z = 0;
    const ball = mesh(new THREE.SphereGeometry(0.042 * s, 28, 18), M.camWhite, 0, -0.005 * s, 0.045 * s, c);
    const l = cyl(0.018 * s, 0.018 * s, 0.006 * s, lens, 0, -0.012 * s, 0.085 * s, c, 24); l.rotation.x = Math.PI / 2 + 0.25;
    return c;
  };

  // ======== floor pieces ========
  const fireSign = art(256, 360, (g, w, h) => {
    g.fillStyle = '#c21f27'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
    rr(g, 92, 70, 72, 170, 22); g.fill(); g.fillRect(110, 40, 36, 34); g.fillRect(140, 46, 50, 14);
    text(g, 'ถังดับเพลิง', w / 2, 285, 40, '#fff', 600, 'center'); text(g, 'FIRE EXTINGUISHER', w / 2, 330, 22, '#fff', 600, 'center');
  });
  item('fireExt', 'ถังดับเพลิง + ขาตั้ง', ESS, g => {
    box(0.3, 0.02, 0.26, M.graphite, 0, 0.01, 0, g, 0.004);
    box(0.03, 1.1, 0.03, M.graphite, 0, 0.57, -0.1, g, 0.004);
    box(0.2, 0.28, 0.006, M.white, 0, 1.0, -0.085, g, 0.003);
    plane(0.19, 0.27, printMat(fireSign), 0, 1.0, -0.0815, g);
    const body = cyl(0.083, 0.083, 0.46, M.fireRed, 0, 0.26, 0, g, 40);
    mesh(new THREE.SphereGeometry(0.083, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), M.fireRed, 0, 0.49, 0, g);
    cyl(0.022, 0.026, 0.06, M.black, 0, 0.6, 0, g, 20);
    box(0.13, 0.012, 0.03, M.steel, 0.03, 0.645, 0, g, 0.004);
    box(0.11, 0.012, 0.03, M.steel, 0.02, 0.62, 0, g, 0.004).rotation.z = 0.25;
    const gauge = cyl(0.018, 0.018, 0.01, M.white, -0.035, 0.6, 0.012, g, 20); gauge.rotation.x = Math.PI / 2;
    rod([0.02, 0.59, 0.02], [0.09, 0.5, 0.06], 0.008, M.black, g); rod([0.09, 0.5, 0.06], [0.09, 0.2, 0.07], 0.008, M.black, g);
    box(0.05, 0.08, 0.004, M.white, 0, 0.3, 0.083, g, 0.001);
    box(0.06, 0.01, 0.06, M.graphite, 0, 0.62, -0.07, g, 0.003);   // clamp to the post
  }, {tags, detail: 'ถังดับเพลิงผงเคมี 15 ปอนด์ บนขาตั้งพร้อมป้าย • สูง 1,240 (ห้างส่วนใหญ่บังคับให้มี)'});

  item('queuePosts', 'เสากั้นคิว 2 ต้น + สายเทป', ESS, g => {
    for (const x of [-0.6, 0.6]) {
      drum(0.165, 0.03, 0.01, M.graphite, x, 0, 0, g);
      cyl(0.032, 0.032, 0.92, M.steel, x, 0.49, 0, g, 32);
      drum(0.036, 0.03, 0.01, M.steel, x, 0.95, 0, g);
      box(0.07, 0.07, 0.07, M.steel, x, 0.9, 0, g, 0.01);
    }
    const belt = box(1.13, 0.05, 0.004, M.beltTeal, 0, 0.885, 0, g); belt.castShadow = false;
  }, {tags, detail: 'เสาสเตนเลส Ø64 สูง 980 สายเทปสีเขียว CI ยาว 1,200'});

  const aArt = art(600, 920, (g, w, h) => {
    g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, w, h);
    drawLogo(g, 70, 80, 460);
    text(g, 'กล้องวงจรปิดอัจฉริยะ', w / 2, 270, 50, INK, 600, 'center');
    text(g, 'ดูภาพสดผ่านมือถือได้ทุกที่', w / 2, 340, 34, '#4b5056', 500, 'center');
    const icons = [['WiFi', 'ไร้สาย'], ['24h', 'กลางคืนเป็นภาพสี'], ['2-way', 'คุยโต้ตอบได้']];
    icons.forEach(([a, b], i) => { const y = 440 + i * 120; g.fillStyle = TEAL; g.beginPath(); g.arc(120, y, 40, 0, 7); g.fill(); text(g, a, 120, y, 22, '#fff', 600, 'center'); text(g, b, 190, y, 34, INK, 500); });
    g.fillStyle = TEAL; g.fillRect(0, h - 150, w, 150);
    text(g, 'ทดลองใช้งานจริงได้ที่บูธ', w / 2, h - 75, 40, '#fff', 600, 'center');
  });
  item('aFrame', 'ป้าย A-Frame 600 × 900', ESS, g => {
    const th = 0.26;
    for (const side of [1, -1]) {
      const f = grp(g, 0, 0, 0.24 * side); f.rotation.x = -th * side;
      box(0.62, 0.94, 0.02, M.graphite, 0, 0.47, 0, f, 0.006);
      const p = plane(0.58, 0.89, printMat(aArt), 0, 0.475, 0.0105 * side, f); if (side < 0) p.rotation.y = Math.PI;
    }
    rod([-0.25, 0.3, 0.16], [-0.25, 0.3, -0.16], 0.004, M.steel, g); rod([0.25, 0.3, 0.16], [0.25, 0.3, -0.16], 0.004, M.steel, g);
  }, {tags, detail: 'ป้ายขาตั้ง 2 หน้า 600 × 900 พิมพ์โลโก้ + จุดเด่นสินค้า (ไม่มีราคา) • สูง 910'});

  const flagArt = art(400, 1160, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#00c3c6'); gr.addColorStop(1, '#008f92'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2 + 10, h * 0.56); g.rotate(-Math.PI / 2); drawLogo(g, -380, -62, 760, true); g.restore();
    text(g, 'CCTV', w / 2, h * 0.12, 64, '#ffffff', 600, 'center');
  });
  item('featherFlag', 'ธงปีกนก PIXELS 2,300', ESS, g => {
    drum(0.24, 0.07, 0.02, M.graphite, 0, 0, 0, g);
    rod([0, 0.07, 0], [0, 2.3, 0], 0.011, M.black, g);
    const W = 0.58, H = 1.74, s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(W * 0.92, 0); s.lineTo(W, H * 0.7); s.quadraticCurveTo(W * 0.95, H, 0, H); s.lineTo(0, 0);
    const geo = new THREE.ShapeGeometry(s, 24), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); uv.setXY(i, x / W, y / H); p.setZ(i, 0.05 * Math.sin(x / W * Math.PI)); }
    geo.computeVertexNormals();
    const flag = mesh(geo, printMat(flagArt, {side: DS, roughness: 0.8, sheen: 0.4}), 0.012, 0.55, 0, g); flag.castShadow = true;
  }, {tags, detail: 'ธงผ้า 580 × 1,740 บนเสาไฟเบอร์ + ฐานถ่วงน้ำ • สูง 2,300'});

  item('demoPole', 'เสาโชว์กล้อง 4 ตัว', ESS, g => {
    drum(0.22, 0.03, 0.01, M.graphite, 0, 0, 0, g);
    cyl(0.04, 0.045, 1.97, M.white, 0, 1.015, 0, g, 32);
    drum(0.045, 0.02, 0.006, M.white, 0, 2.0, 0, g);
    for (let i = 0; i < 2; i++) {
      const a = i * Math.PI;
      box(0.2, 0.03, 0.03, M.white, Math.sin(a + Math.PI / 2) * 0.12, 1.86, Math.cos(a + Math.PI / 2) * 0.12, g, 0.006).rotation.y = a;
      bullet(g, Math.sin(a + Math.PI / 2) * 0.24, 1.86, Math.cos(a + Math.PI / 2) * 0.24, a + Math.PI / 2);
    }
    turret(g, 0, 1.52, 0.045, 1, 0); turret(g, 0, 1.52, -0.045, 1, Math.PI);
    const plate = art(300, 110, (c, w, h) => { c.fillStyle = '#152029'; c.fillRect(0, 0, w, h); c.fillStyle = '#ff3b3b'; c.beginPath(); c.arc(38, h / 2, 13, 0, 7); c.fill(); text(c, 'LIVE DEMO', 62, h / 2, 38, '#fff', 600); });
    box(0.22, 0.08, 0.012, M.black, 0, 1.25, 0.046, g, 0.003);
    plane(0.21, 0.075, litMat(plate, 1.05), 0, 1.25, 0.0525, g);
  }, {tags, detail: 'เสาเดโมสีขาว Ø80 สูง 2,000 กล้องบูลเล็ต 2 + โดม 2 หันคนละทิศ'});

  const adArt = art(540, 960, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f1a20'); gr.addColorStop(1, '#13363a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    drawLogo(g, 90, 70, 360, true);
    text(g, 'ดูกล้องผ่านมือถือ', w / 2, 220, 46, '#fff', 600, 'center'); text(g, 'ทุกที่ ทุกเวลา', w / 2, 280, 46, '#5fe3e5', 600, 'center');
    rr(g, 150, 360, 240, 440, 34); g.fillStyle = '#0a0c0e'; g.fill(); rr(g, 164, 380, 212, 400, 22); g.fillStyle = '#e9edee'; g.fill();
    const tiles = [['#7c8f86', '#cfd8cf'], ['#6d6a63', '#c7bfb2'], ['#5f7179', '#b9c8cf'], ['#8a7a66', '#ddd0bd']];
    tiles.forEach(([a, b], i) => { const x = 174 + (i % 2) * 100, y = 430 + Math.floor(i / 2) * 120; const t = g.createLinearGradient(x, y, x + 92, y + 110); t.addColorStop(0, a); t.addColorStop(1, b); g.fillStyle = t; g.fillRect(x, y, 92, 110); g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(x + 12, y + 12, 5, 0, 7); g.fill(); });
    g.fillStyle = TEAL; g.fillRect(164, 380, 212, 36); text(g, 'PIXELS', 270, 398, 20, '#fff', 600, 'center');
    text(g, 'แจ้งเตือนทันที · ภาพคมชัด · ติดตั้งง่าย', w / 2, 880, 26, '#cfe9ea', 500, 'center');
  });
  item('signTotem', 'ตู้จอดิจิทัลแนวตั้ง 55"', ESS, g => {
    box(0.56, 0.04, 0.42, M.graphite, 0, 0.02, 0, g, 0.008);
    box(0.78, 1.92, 0.07, M.white, 0, 0.04 + 0.96, 0, g, 0.012);
    box(0.71, 1.26, 0.004, M.black, 0, 1.3, 0.035, g, 0.002);
    plane(0.69, 1.23, litMat(adArt), 0, 1.3, 0.0375, g);
    const fl = art(360, 60, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); drawLogo(c, 90, 14, 180); });
    plane(0.3, 0.05, printMat(fl), 0, 0.45, 0.0355, g);
  }, {tags, detail: 'ตู้จอโฆษณาแนวตั้ง 55" ตัวตู้ 780 × 70 สูง 1,960 • ภาพบนจอเป็นตัวอย่าง'});

  const formArt = art(480, 320, (g, w, h) => {
    g.fillStyle = '#f5f7f7'; g.fillRect(0, 0, w, h); g.fillStyle = TEAL; g.fillRect(0, 0, w, 58);
    text(g, 'นัดช่างติดตั้งถึงบ้าน', 22, 30, 28, '#fff', 600);
    ['ชื่อ', 'เบอร์โทร', 'เขต / จังหวัด'].forEach((s, i) => { const y = 86 + i * 62; text(g, s, 24, y, 18, '#596066', 500); rr(g, 22, y + 12, w - 44, 32, 8); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#cfd6d8'; g.lineWidth = 2; g.stroke(); });
    rr(g, w - 170, h - 54, 148, 40, 20); g.fillStyle = TEAL; g.fill(); text(g, 'ส่งข้อมูล', w - 96, h - 34, 20, '#fff', 600, 'center');
  });
  item('tabletStand', 'ขาตั้งแท็บเล็ตลงทะเบียน', ESS, g => {
    drum(0.18, 0.02, 0.007, M.white, 0, 0, 0, g);
    cyl(0.022, 0.025, 1.0, M.white, 0, 0.52, 0, g, 24);
    const head = grp(g, 0, 1.06, 0.02); head.rotation.x = -0.5;
    box(0.27, 0.19, 0.025, M.graphite, 0, 0, 0, head, 0.012);
    plane(0.235, 0.155, litMat(formArt, 1.0), 0, 0, 0.0128, head);
  }, {tags, detail: 'ขาตั้งอะลูมิเนียมขาว สูง 1,130 + แท็บเล็ต 11" ฟอร์มนัดช่างติดตั้ง (ตัวอย่างหน้าจอ)'});

  item('sanitizer', 'เสาเจลล้างมือ', ESS, g => {
    drum(0.16, 0.02, 0.007, M.white, 0, 0, 0, g);
    cyl(0.02, 0.022, 1.05, M.white, 0, 0.545, 0, g, 24);
    box(0.11, 0.22, 0.1, M.white, 0, 1.06, 0.03, g, 0.02);
    box(0.06, 0.05, 0.004, M.teal, 0, 1.11, 0.081, g, 0.002);
    box(0.03, 0.02, 0.03, M.black, 0, 0.96, 0.06, g, 0.004);
    box(0.1, 0.012, 0.08, M.graphite, 0, 0.86, 0.04, g, 0.004);
  }, {tags, detail: 'เสาตั้งเจลแอลกอฮอล์ แบบกดเท้า/อัตโนมัติ • สูง 1,170'});

  item('cableCover', 'รางครอบสายไฟพื้น 1,000', ESS, g => {
    const s = new THREE.Shape(); s.moveTo(-0.06, 0); s.lineTo(-0.025, 0.015); s.lineTo(0.025, 0.015); s.lineTo(0.06, 0); s.lineTo(-0.06, 0);
    const geo = new THREE.ExtrudeGeometry(s, {depth: 1.0, bevelEnabled: false}); geo.translate(0, 0, -0.5); geo.rotateY(Math.PI / 2);
    mesh(geo, M.rubber, 0, 0.001, 0, g).castShadow = false;
  }, {stretch: 'x', tags, detail: 'รางยางครอบสายไฟ 120 × 15 สีกราไฟต์ (ยืดความยาวได้) • ไม่ให้ลูกค้าสะดุดสาย'});

  item('powerTower', 'ทาวเวอร์ปลั๊กไฟตั้งพื้น', ESS, g => {
    box(0.13, 0.3, 0.13, M.white, 0, 0.15, 0, g, 0.012);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const f = grp(g, 0, 0, 0); f.rotation.y = ry;
      box(0.045, 0.045, 0.004, M.graphite, 0, 0.21, 0.066, f, 0.006); box(0.045, 0.045, 0.004, M.graphite, 0, 0.13, 0.066, f, 0.006);
    }
    box(0.08, 0.012, 0.004, M.teal, 0, 0.275, 0.066, g, 0.002);
  }, {tags, detail: 'ปลั๊กไฟตั้งพื้น 8 ช่อง + USB • 130 × 130 สูง 300 (ใช้กำหนดจุดไฟในแปลน)'});

  const decal = art(800, 800, (g, w) => {
    g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, w);
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 6, 0, 7); g.fill();
    g.strokeStyle = TEAL; g.lineWidth = 34; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 40, 0, 7); g.stroke();
    drawLogo(g, 170, 330, 460);
    text(g, 'จุดทดลองกล้อง', w / 2, 520, 44, '#3c4248', 600, 'center');
  });
  item('floorDecal', 'สติกเกอร์พื้นโลโก้ Ø800', ESS, g => {
    const m = printMat(decal, {transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2});
    const p = new THREE.Mesh(new THREE.CircleGeometry(0.4, 64), m); p.rotation.x = -Math.PI / 2; p.position.y = 0.002; p.receiveShadow = true; g.add(p);
  }, {tags, detail: 'สติกเกอร์พื้นกันลื่น Ø800 พิมพ์โลโก้ "จุดทดลองกล้อง"'});

  item('houseModel', 'บ้านจำลองโชว์จุดติดกล้อง', ESS, g => {
    box(0.8, 0.84, 0.8, M.white, 0, 0.42, 0, g, 0.01);
    box(0.82, 0.025, 0.82, M.oak, 0, 0.8525, 0, g, 0.004);
    const top = 0.865;
    box(0.66, 0.012, 0.5, M.grass, 0, top + 0.006, 0, g, 0.003);
    box(0.2, 0.004, 0.5, M.concrete || M.white, 0.2, top + 0.014, 0, g);
    box(0.34, 0.18, 0.24, M.white, -0.08, top + 0.012 + 0.09, -0.06, g, 0.004);
    const roof = new THREE.Shape(); roof.moveTo(-0.19, 0); roof.lineTo(0.19, 0); roof.lineTo(0, 0.11); roof.lineTo(-0.19, 0);
    const rg = new THREE.ExtrudeGeometry(roof, {depth: 0.28, bevelEnabled: false}); rg.translate(0, 0, -0.14); rg.rotateY(Math.PI / 2);
    mesh(rg, M.graphite, -0.08, top + 0.192, -0.06, g);
    box(0.06, 0.1, 0.004, M.oak, -0.08, top + 0.062, 0.062, g);
    [-0.19, 0.03].forEach(x => box(0.07, 0.06, 0.004, M.glass, x, top + 0.13, 0.062, g));
    box(0.16, 0.12, 0.2, M.white, 0.19, top + 0.072, -0.1, g, 0.003);
    box(0.14, 0.09, 0.004, M.graphite, 0.19, top + 0.057, 0.001, g);
    for (let i = 0; i < 9; i++) box(0.006, 0.04, 0.006, M.oak, -0.3 + i * 0.075, top + 0.032, 0.235, g);
    box(0.62, 0.006, 0.006, M.oak, 0.01, top + 0.045, 0.235, g);
    bullet(g, -0.24, top + 0.165, 0.065, Math.PI / 4, 0.32); bullet(g, 0.08, top + 0.165, 0.065, -Math.PI / 5, 0.32);
    bullet(g, 0.26, top + 0.12, 0.0, -Math.PI / 6, 0.32); turret(g, -0.08, top + 0.15, 0.062, 0.32, 0);
    const cone = new THREE.MeshBasicMaterial({color: 0x00d8db, transparent: true, opacity: 0.16, depthWrite: false, side: DS});
    [[-0.24, 0.165, 0.065, Math.PI / 4], [0.08, 0.165, 0.065, -Math.PI / 5], [0.26, 0.12, 0, -Math.PI / 6]].forEach(([x, y, z, yaw]) => {
      const geo = new THREE.ConeGeometry(0.09, 0.26, 24, 1, true); geo.translate(0, -0.13, 0); geo.rotateX(-Math.PI / 2 - 0.35);
      const c = new THREE.Mesh(geo, cone); c.position.set(x, top + y, z); c.rotation.y = yaw; c.castShadow = false; g.add(c);
    });
  }, {tags, detail: 'แท่นโชว์ 800 × 800 สูง 850 + บ้านจำลองพร้อมกล้องจิ๋วและแนวมุมกล้องสีเขียว • สูงรวม 1,200'});

  // ======== on the counter ========
  const leaflet = art(300, 420, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = TEAL; g.fillRect(0, 0, w, 120); drawLogo(g, 40, 38, 220, true);
    g.fillStyle = '#d9e3e3'; g.fillRect(30, 150, w - 60, 130); g.fillStyle = '#9aa7aa'; for (let i = 0; i < 5; i++) g.fillRect(30, 300 + i * 20, w - 60 - (i % 2) * 70, 9);
  });
  item('brochureTiers', 'ที่ใส่โบรชัวร์ตั้งโต๊ะ 3 ช่อง', TOPS, g => {
    const back = box(0.235, 0.33, 0.005, M.acrylic, 0, 0.17, -0.05, g); back.rotation.x = -0.12;
    box(0.235, 0.005, 0.15, M.acrylic, 0, 0.0025, 0, g);
    for (let i = 0; i < 3; i++) {
      const y = 0.01 + i * 0.1, z = 0.05 - i * 0.04;
      box(0.235, 0.06, 0.004, M.acrylic, 0, y + 0.03, z + 0.018, g);
      const p = plane(0.21, 0.15, printMat(leaflet), 0, y + 0.08, z, g); p.rotation.x = -0.18;
    }
  }, {tags, detail: 'ชั้นอะคริลิกใส A4 3 ช่อง 235 × 150 สูง 330'});

  item('cardHolder', 'ที่ใส่นามบัตร', TOPS, g => {
    box(0.1, 0.004, 0.065, M.acrylic, 0, 0.002, 0, g);
    box(0.1, 0.04, 0.004, M.acrylic, 0, 0.022, -0.03, g); box(0.1, 0.025, 0.004, M.acrylic, 0, 0.0145, 0.03, g);
    const cards = art(180, 100, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); drawLogo(c, 30, 34, 120); });
    const st = grp(g, 0, 0.022, 0); st.rotation.x = -0.25;
    box(0.09, 0.03, 0.052, M.white, 0, 0, 0, st, 0.002);
    const p = plane(0.088, 0.05, printMat(cards), 0, 0.0155, 0, st); p.rotation.x = -Math.PI / 2;
  }, {tags, detail: 'กล่องอะคริลิกใส่นามบัตร 100 × 65'});

  const specArt = art(300, 420, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); drawLogo(g, 30, 28, 150);
    text(g, 'จุดเด่น', 30, 100, 30, INK, 600);
    ['ภาพคมชัดระดับ 2K', 'กลางคืนเป็นภาพสี', 'แจ้งเตือนเข้ามือถือ', 'คุยโต้ตอบ 2 ทาง', 'ติดตั้งโดยช่าง PIXELS'].forEach((s, i) => {
      const y = 150 + i * 46; g.fillStyle = TEAL; g.beginPath(); g.arc(40, y, 7, 0, 7); g.fill(); text(g, s, 58, y, 22, '#3a4046', 500);
    });
    g.fillStyle = TEAL; g.fillRect(0, h - 18, w, 18);
  });
  item('specStand', 'ป้ายอะคริลิก A5 จุดเด่นสินค้า', TOPS, g => {
    box(0.15, 0.004, 0.07, M.acrylic, 0, 0.002, 0, g);
    const f = grp(g, 0, 0.004, -0.02); f.rotation.x = -0.18;
    box(0.15, 0.21, 0.004, M.acrylic, 0, 0.105, 0, f);
    plane(0.148, 0.207, printMat(specArt), 0, 0.105, 0.0025, f);
  }, {tags, detail: 'ป้ายตั้งโต๊ะอะคริลิก A5 148 × 210 • ข้อความตัวอย่าง (ไม่มีราคา)'});

  const appArt = art(300, 620, (g, w, h) => {
    g.fillStyle = '#eef2f3'; g.fillRect(0, 0, w, h); g.fillStyle = TEAL; g.fillRect(0, 0, w, 90); drawLogo(g, 60, 30, 180, true);
    const tiles = [['#7c8f86', '#cfd8cf'], ['#6d6a63', '#c7bfb2'], ['#5f7179', '#b9c8cf'], ['#8a7a66', '#ddd0bd']];
    tiles.forEach(([a, b], i) => { const x = 14 + (i % 2) * 140, y = 110 + Math.floor(i / 2) * 180; const t = g.createLinearGradient(x, y, x + 132, y + 170); t.addColorStop(0, a); t.addColorStop(1, b); g.fillStyle = t; g.fillRect(x, y, 132, 170); g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(x + 14, y + 14, 6, 0, 7); g.fill(); text(g, 'LIVE', x + 26, y + 15, 14, '#fff', 600); });
    rr(g, 30, 500, w - 60, 70, 35); g.fillStyle = TEAL; g.fill(); text(g, 'พูดคุย', w / 2, 535, 26, '#fff', 600, 'center');
  });
  item('phoneStand', 'ขาตั้งมือถือโชว์แอป', TOPS, g => {
    box(0.08, 0.008, 0.09, M.steel, 0, 0.004, 0, g, 0.003);
    const f = grp(g, 0, 0.008, -0.01); f.rotation.x = -0.3;
    box(0.02, 0.11, 0.006, M.steel, 0, 0.055, -0.006, f, 0.002);
    box(0.076, 0.158, 0.008, M.black, 0, 0.1, 0.003, f, 0.006);
    plane(0.07, 0.15, litMat(appArt, 1.0), 0, 0.1, 0.0072, f);
  }, {tags, detail: 'มือถือบนขาตั้งอะลูมิเนียม เปิดแอปดูกล้อง (ภาพจอเป็นตัวอย่าง)'});

  item('monitor24', 'จอ 24" โชว์ภาพกล้อง', TOPS, g => {
    box(0.22, 0.01, 0.16, M.graphite, 0, 0.005, 0, g, 0.004);
    box(0.04, 0.13, 0.02, M.graphite, 0, 0.075, -0.04, g, 0.006);
    box(0.545, 0.32, 0.02, M.black, 0, 0.29, -0.025, g, 0.006);
    plane(0.53, 0.3, screenMat || M.black, 0, 0.29, -0.0145, g);
  }, {tags, detail: 'จอมอนิเตอร์ 24" ต่อ NVR โชว์ภาพสดหลายกล้อง • 545 × 450'});

  item('router4g', 'เราเตอร์ 4G', TOPS, g => {
    box(0.19, 0.035, 0.13, M.white, 0, 0.0175, 0, g, 0.008);
    for (let i = 0; i < 4; i++) box(0.006, 0.003, 0.002, M.teal, -0.04 + i * 0.022, 0.026, 0.066, g);
    [[-0.08, 0.3], [0.08, -0.3]].forEach(([x, r]) => { const a = rod([x, 0.03, -0.055], [x + Math.sin(r) * 0.03, 0.2, -0.065], 0.007, M.black, g); });
  }, {tags, detail: 'เราเตอร์ใส่ซิม 4G สำหรับกล้องในบูธ 190 × 130'});

  item('edc', 'เครื่องรับชำระเงิน (EDC)', TOPS, g => {
    const f = grp(g, 0, 0, 0); f.rotation.x = -0.12;
    box(0.08, 0.045, 0.175, M.graphite, 0, 0.0225, 0, f, 0.012);
    const keys = art(120, 220, (c, w, h) => { c.fillStyle = '#2b2e34'; c.fillRect(0, 0, w, h); c.fillStyle = '#9fd9e0'; c.fillRect(10, 10, w - 20, 70); c.fillStyle = '#d7dadd'; for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { rr(c, 14 + k * 33, 96 + r * 30, 26, 22, 5); c.fill(); } });
    const p = plane(0.07, 0.13, printMat(keys), 0, 0.0455, 0.02, f); p.rotation.x = -Math.PI / 2;
  }, {tags, detail: 'เครื่องรูดบัตร / สแกนจ่าย ขนาดตั้งโต๊ะ'});

  item('leadBox', 'กล่องอะคริลิกใส่นามบัตรลูกค้า', TOPS, g => {
    box(0.24, 0.24, 0.24, M.acrylic, 0, 0.12, 0, g, 0.004);
    box(0.1, 0.004, 0.012, M.graphite, 0, 0.241, 0, g);
    let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 26; i++) { const c = box(0.09, 0.002, 0.055, i % 4 ? M.white : M.teal, (r() - 0.5) * 0.15, 0.005 + r() * 0.06, (r() - 0.5) * 0.15, g); c.rotation.set(r() * 0.4, r() * 3, r() * 0.4); c.castShadow = false; }
    const lb = art(240, 60, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); drawLogo(c, 30, 16, 180); });
    plane(0.2, 0.05, printMat(lb), 0, 0.2, 0.1205, g);
  }, {tags, detail: 'กล่องอะคริลิกใส 240 × 240 ให้ลูกค้าหย่อนนามบัตร / ใบลงทะเบียน'});

  item('bell', 'กระดิ่งเรียกพนักงาน', TOPS, g => {
    drum(0.045, 0.012, 0.004, M.black, 0, 0, 0, g);
    mesh(new THREE.SphereGeometry(0.038, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.steel, 0, 0.012, 0, g);
    cyl(0.004, 0.004, 0.012, M.steel, 0, 0.054, 0, g, 12); drum(0.008, 0.004, 0.002, M.steel, 0, 0.06, 0, g);
  }, {tags, detail: 'กระดิ่งตั้งโต๊ะ Ø90'});

  // ======== on the wall ========
  item('monitorWall', 'จอ 32" ติดผนังโชว์ภาพสด', WALLS, g => {
    box(0.2, 0.2, 0.03, M.graphite, 0, 0, 0.015, g, 0.004);
    box(0.73, 0.43, 0.035, M.black, 0, 0, 0.05, g, 0.006);
    plane(0.71, 0.4, screenMat || M.black, 0, 0, 0.0685, g);
  }, {y: PH + 1.55, tags, detail: 'จอ 32" ขาแขวนผนัง ต่อ NVR โชว์ภาพสด • 730 × 430'});

  const lightArt = art(1200, 400, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); drawLogo(g, 190, 140, 820); });
  item('lightboxLogo', 'กล่องไฟโลโก้ PIXELS 1,200 × 400', WALLS, g => {
    box(1.2, 0.4, 0.08, M.graphite, 0, 0, 0.04, g, 0.006);
    plane(1.17, 0.37, litMat(lightArt, 1.3), 0, 0, 0.0805, g);
  }, {y: PH + 1.9, tags, detail: 'กล่องไฟ LED หน้าอะคริลิกขาวขุ่น โลโก้ CI • 1,200 × 400 หนา 80'});

  const qrArt = art(400, 560, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); drawLogo(g, 90, 34, 220);
    const N = 25, cell = 10, ox = (w - N * cell) / 2, oy = 110; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = INK;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const finder = (x < 8 && y < 8) || (x > N - 9 && y < 8) || (x < 8 && y > N - 9);
      if (!finder && r() > 0.52) g.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    }
    for (const [fx, fy] of [[0, 0], [N - 7, 0], [0, N - 7]]) { g.fillRect(ox + fx * cell, oy + fy * cell, 7 * cell, 7 * cell); g.fillStyle = '#fff'; g.fillRect(ox + (fx + 1) * cell, oy + (fy + 1) * cell, 5 * cell, 5 * cell); g.fillStyle = INK; g.fillRect(ox + (fx + 2) * cell, oy + (fy + 2) * cell, 3 * cell, 3 * cell); }
    text(g, 'สแกนดูรายละเอียดสินค้า', w / 2, 420, 26, INK, 600, 'center'); text(g, '(QR ตัวอย่าง ใส่ลิงก์จริงตอนผลิต)', w / 2, 462, 18, '#80878c', 500, 'center');
    g.fillStyle = TEAL; g.fillRect(0, h - 40, w, 40);
  });
  item('qrPanel', 'ป้าย QR ติดผนัง', WALLS, g => {
    box(0.4, 0.56, 0.01, M.white, 0, 0, 0.005, g, 0.003);
    plane(0.39, 0.55, printMat(qrArt), 0, 0, 0.0105, g);
  }, {y: PH + 1.4, tags, detail: 'ป้ายพลาสวูด 400 × 560 พร้อม QR (ลิงก์ใส่ตอนผลิต)'});

  const plateArt = art(1000, 600, (g, w, h) => {
    g.fillStyle = '#f4f3ef'; g.fillRect(0, 0, w, h); drawLogo(g, 30, 26, 200);
    ['โดม', 'บูลเล็ต', 'PTZ หมุนได้', 'โดม', 'บูลเล็ต', 'ใช้แบตเตอรี่'].forEach((s, i) => text(g, s, 170 + (i % 3) * 330, 260 + Math.floor(i / 3) * 260, 26, '#4b5056', 500, 'center'));
  });
  item('camPanel', 'แผงโชว์กล้องติดผนัง 6 ตัว', WALLS, g => {
    box(1.0, 0.6, 0.02, M.white, 0, 0, 0.01, g, 0.004);
    plane(0.99, 0.59, printMat(plateArt), 0, 0, 0.0205, g);
    for (let i = 0; i < 6; i++) {
      const x = -0.33 + (i % 3) * 0.33, y = 0.12 - Math.floor(i / 3) * 0.26;
      if (i % 3 === 1) bullet(g, x, y, 0.12, 0, 0.9); else turret(g, x, y, 0.022, 0.95, 0);
    }
  }, {y: PH + 1.45, tags, detail: 'แผงขาว 1,000 × 600 ติดกล้องตัวอย่าง 6 ตัว พร้อมป้ายชื่อรุ่น'});
}
