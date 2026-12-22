// Show pieces for the ready-made booths L–T, in the library next to the ones of signature.js (tag "ชิ้นเด่นชุดใหม่"). Same rules: made by an
// ordinary booth workshop, real size in metres, origin on the footprint centre at platform level, front = +Z, tops at or below
// 2,360 above the platform, painted light only, no storage cabinets, no prices.
import * as THREE from 'three';
import {art, drawLogo, rr, text} from './essentials.js';

const TEAL = '#00b5b8', TAU = Math.PI * 2;
const WALL = 'ผนังและกั้นห้อง', TABLE = 'โต๊ะ', ROOF = 'หลังคาและเพดาน', DECO = 'ป้ายและตกแต่ง';

export function buildShowcase({item, M, mesh, box, cyl, drum, screenMat, tags, pm, lit, plane, quiet, upright, flat, round, loop, logoDark, logoWhite, logo, teal, warm}) {
  const screen = screenMat || M.black;
  // one of the four live views of the TV picture, as a screen of its own
  const view = (w, h, k, x, y, z, g, ry = 0) => {
    const p = quiet(plane(w, h, screen, x, y, z, g, ry)), uv = p.geometry.attributes.uv, u0 = k % 2 * 0.5, v0 = k < 2 ? 0.5 : 0;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + 0.004 + uv.getX(i) * 0.492, v0 + 0.004 + uv.getY(i) * 0.492);
    return p;
  };
  const arch = (S, w, y0, y1) => { const r = w / 2; S.moveTo(-r, y0); S.lineTo(r, y0); S.lineTo(r, y1 - r); S.absarc(0, y1 - r, r, 0, Math.PI, false); S.lineTo(-r, y0); return S; };
  const slid = (s, x) => { const P = s.getPoints(40).map(p => new THREE.Vector2(p.x + x, p.y)); return P; };

  // ======== walls ========
  item('archAlcove', 'ผนังซุ้มโค้งโชว์กล้อง 3 ช่อง', WALL, g => {
    const W = 1.2, H = 2.32, X = [-0.76, 0, 0.76], f = new THREE.Shape([new THREE.Vector2(-W, 0), new THREE.Vector2(W, 0), new THREE.Vector2(W, H), new THREE.Vector2(-W, H)]);
    for (const x of X) f.holes.push(new THREE.Path(slid(arch(new THREE.Path(), 0.6, 0.9, 1.93), x).reverse()));
    upright(f, 0.03, M.white, g, 0.13, 32);
    for (const x of [-W + 0.015, W - 0.015]) box(0.03, H, 0.27, M.white, x, H / 2, -0.005, g);
    box(2 * W, 0.03, 0.27, M.white, 0, H - 0.015, -0.005, g); box(2 * W, H, 0.02, M.white, 0, H / 2, -0.15, g);
    for (const x of X) {
      const n = new THREE.Group(); n.position.x = x; g.add(n);
      const lining = arch(new THREE.Shape(), 0.64, 0.88, 1.95); lining.holes.push(arch(new THREE.Path(), 0.6, 0.9, 1.93)); upright(lining, 0.27, M.white, n, -0.14, 32);
      upright(arch(new THREE.Shape(), 0.6, 0.9, 1.93), 0.008, M.oak, n, -0.138, 32);
      const line = arch(new THREE.Shape(), 0.6, 0.9, 1.93); line.holes.push(arch(new THREE.Path(), 0.576, 0.912, 1.918)); quiet(upright(line, 0.01, warm, n, -0.128, 32));
      quiet(box(0.1, 0.012, 0.004, teal, 0, 0.87, 0.162, n));
    }
    box(2 * W - 0.06, 0.05, 0.012, M.shadow, 0, 0.026, 0.162, g); logo(0.78, logoDark, 0, 2.12, 0.1615, g);
  }, {tags, stretch: 'xy', detail: 'ผนังพ่นขาวเจาะซุ้มโค้ง 3 ช่อง หลังไม้โอ๊ก ไฟอุ่นซ่อนรอบซุ้ม ชั้นวางสูง 900 ระดับมือจับ • 2,400 × 320 × 2,320'});

  item('videoWall4', 'กำแพงจอ 2 × 2 (55" 4 จอ)', WALL, g => {
    const W = 2.62, H = 2.32, w = 1.215, h = 0.686, cy = 1.45;
    box(W, H, 0.04, M.graphite, 0, H / 2, 0, g, 0.004); for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) box(0.06, H, 0.16, M.graphite, x, H / 2, -0.1, g); box(W - 0.12, 0.06, 0.16, M.graphite, 0, 0.03, -0.1, g); box(W - 0.12, 0.06, 0.16, M.graphite, 0, H - 0.03, -0.1, g);
    box(2 * w + 0.03, 2 * h + 0.03, 0.05, M.black, 0, cy, 0.045, g, 0.004);
    for (let k = 0; k < 4; k++) view(w - 0.004, h - 0.004, k, (k % 2 ? 1 : -1) * w / 2, cy + (k < 2 ? 1 : -1) * h / 2, 0.0712, g);
    const L = loop(w + 0.035, h + 0.035, 0.03, 0.011); const frame = quiet(upright(L, 0.012, teal, g, 0.021)); frame.position.y = cy;
    logo(0.92, logoWhite, 0, 0.45, 0.0215, g); quiet(box(W - 0.2, 0.012, 0.012, teal, 0, 0.012, 0.03, g));
  }, {tags, detail: 'จอ 55" ขอบบาง 4 จอต่อกัน + เฟรมไฟเขียว CI • โครงผนังกราไฟต์ตั้งพื้น มีช่องเปิดหลังไว้เดินสาย ให้ช่างคำนวณน้ำหนักจอ • 2,620 × 250 × 2,320'});

  item('arcWall', 'ผนังโค้งไม้ระแนง + จอกลาง', WALL, g => {
    const R = 1.9, C = 1.65, A = 0.75, H = 2.32, half = 0.72, N = 48, band = (r0, r1) => { const p = []; for (let i = 0; i <= N; i++) { const a = -A + 2 * A * i / N; p.push(new THREE.Vector2(r0 * Math.sin(a), -(C - r0 * Math.cos(a)))); } for (let i = N; i >= 0; i--) { const a = -A + 2 * A * i / N; p.push(new THREE.Vector2(r1 * Math.sin(a), -(C - r1 * Math.cos(a)))); } return new THREE.Shape(p); };
    flat(band(R, R + 0.05), H, M.white, g, 0); quiet(flat(band(R - 0.03, R), 0.012, warm, g, 0.05)); quiet(flat(band(R - 0.03, R), 0.012, warm, g, H - 0.03));
    for (let a = -A + 0.02; a < A; a += 0.0385) { const x = R * Math.sin(a); if (Math.abs(x) < half + 0.02) continue; const s = box(0.036, H - 0.14, 0.03, M.oak, (R - 0.016) * Math.sin(a), H / 2, C - (R - 0.016) * Math.cos(a), g); s.rotation.y = -a; }
    const z = -0.095; box(2 * half, H, 0.03, M.white, 0, H / 2, z, g, 0.004); box(2 * half - 0.04, H, 0.06, M.white, 0, H / 2, z - 0.045, g);
    for (const s of [-1, 1]) quiet(box(0.01, H - 0.02, 0.014, warm, s * (half + 0.007), H / 2, z, g));
    box(1.24, 0.71, 0.04, M.black, 0, 1.36, z + 0.036, g, 0.006); quiet(plane(1.218, 0.685, screen, 0, 1.36, z + 0.0565, g));
    logo(1.06, logoDark, 0, 2.02, z + 0.0165, g); quiet(box(0.5, 0.012, 0.012, teal, 0, 0.9, z + 0.018, g));
  }, {tags, detail: 'ผนังโค้งรัศมี 1,900 ไม้อัดดัด + ระแนงโอ๊กสองปีก ไฟอุ่นซ่อนบนล่าง • กลางเป็นแผงขาวเรียบติดจอ 55" กับโลโก้ • 2,650 × 600 × 2,320'});

  const deep = art(690, 1380, (g, w, h) => {
    g.fillStyle = '#04070a'; g.fillRect(0, 0, w, h); const cx = w / 2, cy = h * 0.47;
    for (let i = 13; i >= 0; i--) {
      const k = 0.955 * Math.pow(0.8, i), a = Math.pow(0.86, i), W = w * k, H = h * k, x = cx - W / 2, y = cy - H * 0.47, c = i % 3 === 1 ? '240,250,250' : '0,214,218';
      g.shadowColor = `rgba(${c},${a})`; g.shadowBlur = 34 * k + 4; g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = Math.max(1.4, 13 * k); rr(g, x + 8 * k, y + 8 * k, W - 16 * k, H - 16 * k, 74 * k); g.stroke();
    }
    g.shadowBlur = 0;
  });
  item('infinityGate', 'ประตูกระจกไฟไม่รู้จบ', WALL, g => {
    const w = 0.6, H = 2.3; upright(loopAt(w + 0.05, H, 0.17, 0.052), 0.15, M.black, g, -0.075, 24); box(2 * w, H - 0.06, 0.02, M.black, 0, H / 2, -0.06, g);
    const s = new THREE.Shape(); round(s, w, H / 2 - 0.05, 0.12); const geo = new THREE.ShapeGeometry(s, 24), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * w), 0.5 + p.getY(i) / (H - 0.1));
    quiet(mesh(geo, lit(deep, 1.05), 0, H / 2, 0.03, g)); quiet(upright(loopAt(w, H - 0.1, 0.12, 0.012, 0.05), 0.006, teal, g, 0.032, 24)); box(1.36, 0.012, 0.42, M.black, 0, 0.006, 0, g, 0.004);
  }, {tags, stretch: 'xy', detail: 'กระจกเงา + กระจกกึ่งเงา ซ้อนกันห่าง 100 มีไฟ LED รอบกรอบ เห็นเป็นอุโมงค์แสงลึกไม่มีที่สิ้นสุด • ใช้กระจกนิรภัยหรืออะคริลิก ยึดฐานเหล็ก • 1,360 × 420 × 2,300'});
  function loopAt(w, h, r, t, y = 0) { const c = s => new THREE.Path(s.getPoints(24).map(p => new THREE.Vector2(p.x, p.y + h / 2 + y))), o = new THREE.Shape(c(round(new THREE.Path(), w, h / 2, r)).getPoints()); o.holes.push(c(round(new THREE.Path(), w - t, h / 2 - t, Math.max(0.01, r - t)))); return o; }

  // ======== frames and roofs ========
  item('cubeFrame', 'โครงลูกบาศก์เส้นไฟ', ROOF, g => {
    const S = 1.37, H = 2.34, t = 0.05, e = S - t / 2;
    for (const x of [-e, e]) for (const z of [-e, e]) { box(t, H, t, M.graphite, x, H / 2, z, g, 0.003); quiet(box(0.012, H - 0.06, 0.006, warm, x, H / 2, z + Math.sign(z) * (t / 2 + 0.002), g)); }
    for (const s of [-e, e]) { box(2 * S - 2 * t, t, t, M.graphite, 0, H - t / 2, s, g, 0.003); box(t, t, 2 * S - 2 * t, M.graphite, s, H - t / 2, 0, g, 0.003); quiet(box(2 * S - 0.06, 0.012, 0.006, s > 0 ? teal : warm, 0, H - t / 2, s + Math.sign(s) * (t / 2 + 0.002), g)); quiet(box(0.006, 0.012, 2 * S - 0.06, warm, s + Math.sign(s) * (t / 2 + 0.002), H - t / 2, 0, g)); }
  }, {tags, stretch: 'xz', detail: 'เหล็กกล่อง 50 × 50 พ่นกราไฟต์ เสา 4 ต้น + ไฟเส้น LED ฝังตามขอบทุกเส้น (คานหน้าเขียว CI) • 2,740 × 2,740 × 2,340'});

  item('crownRing', 'วงไฟครอบหัวเสา Ø1,900', ROOF, g => {
    const hoop = (R, r) => { const s = new THREE.Shape(); s.absarc(0, 0, R, 0, TAU, false); const q = new THREE.Path(); q.absarc(0, 0, r, 0, TAU, true); s.holes.push(q); return s; };
    flat(hoop(0.95, 0.87), 0.1, M.white, g, 0.012, 96); quiet(flat(hoop(0.93, 0.89), 0.006, warm, g, 0.006, 96)); quiet(flat(hoop(0.953, 0.949), 0.014, teal, g, 0.05, 96));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, b = box(1.76, 0.03, 0.03, M.white, 0, 0.055, 0, g); b.rotation.y = a; } drum(0.16, 0.055, 0.004, M.white, 0, 0, 0, g);
  }, {tags, stretch: 'xz', detail: 'วงแหวนอะลูมิเนียมพ่นขาว ไฟอุ่นใต้วง เส้นเขียว CI รอบนอก แขนเหล็ก 8 แขนยึดหัวเสา • Ø1,900 หนา 112'});

  const cells = art(1040, 800, (g, w, h) => { g.fillStyle = '#101a2c'; g.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 6; y++) { const s = g.createLinearGradient(x * 130, y * 133, x * 130 + 130, y * 133 + 133); s.addColorStop(0, '#1d2d4a'); s.addColorStop(1, '#131f36'); g.fillStyle = s; g.fillRect(x * 130 + 3, y * 133.3 + 3, 124, 127); g.fillStyle = '#5b6b86'; for (const q of [30, 64, 98]) g.fillRect(x * 130 + q, y * 133.3 + 3, 1.6, 127); } });
  item('solarCanopy', 'ศาลาไม้หลังคาโซลาร์', ROOF, g => {
    const X = 1.29, Z = 0.66, tilt = 0.12, r = new THREE.Group(); r.position.set(0, 2.215, 0); r.rotation.x = tilt; g.add(r);
    for (const x of [-X, X]) for (const z of [-Z, Z]) { const top = 2.2 - z * Math.tan(tilt); box(0.075, top - 0.06, 0.075, M.oak, x, (top - 0.06) / 2, z, g, 0.004); box(0.12, 0.012, 0.12, M.graphite, x, 0.006, z, g); }
    for (const x of [-X, X]) box(0.06, 0.09, 1.5, M.oak, x, -0.035, 0, r, 0.004); for (const z of [-Z, Z]) { box(2.72, 0.09, 0.06, M.oak, 0, -0.035, z, r, 0.004); quiet(box(2.4, 0.008, 0.014, warm, 0, -0.084, z, r)); }
    for (let i = 0; i < 9; i++) box(0.03, 0.04, 1.26, M.oak, -1.16 + i * 0.29, -0.02, 0, r);
    const face = pm({map: cells, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12, envMapIntensity: 0.8});
    for (const s of [-1, 1]) { box(1.3, 0.03, 1.46, M.steel, s * 0.665, 0.03, 0, r, 0.003); const p = quiet(plane(1.26, 1.42, face, s * 0.665, 0.0456, 0, r)); p.rotation.set(-Math.PI / 2, 0, 0); }
    box(1.1, 0.2, 0.03, M.white, 0, -0.03, 0.76, r, 0.004); logo(0.8, logoDark, 0, -0.03, 0.7765, r);
  }, {tags, stretch: 'xz', detail: 'เสาและคานไม้โอ๊ก 75 × 75 ระแนงใต้หลังคา + แผงโซลาร์ 2 แผง (ตัวโชว์) ไฟอุ่นใต้คาน ป้ายโลโก้หน้า • 2,720 × 1,560 × 2,340'});

  const board = [['ในบ้าน', 'ดูเด็ก ผู้สูงอายุ สัตว์เลี้ยง'], ['นอกบ้าน', 'หน้าบ้าน โรงรถ รอบรั้ว'], ['ร้านค้า', 'หน้าร้าน เคาน์เตอร์ คลังสินค้า']].map(([a, b], i) => art(740, 460, (g, w, h) => {
    g.fillStyle = '#f7f6f2'; g.fillRect(0, 0, w, h); g.fillStyle = TEAL; g.fillRect(44, 54, 70, 9); text(g, a, 44, 140, 86, '#1f2328', 600); text(g, b, 44, 226, 40, '#4b545a', 500);
    g.strokeStyle = '#1f2328'; g.lineWidth = 7; g.lineJoin = 'round'; g.beginPath(); if (i === 0) { g.moveTo(520, 350); g.lineTo(600, 280); g.lineTo(680, 350); g.lineTo(680, 420); g.lineTo(520, 420); g.closePath(); } else if (i === 1) { for (const x of [520, 560, 600, 640, 680]) { g.moveTo(x, 420); g.lineTo(x, 310); } g.moveTo(505, 340); g.lineTo(695, 340); g.moveTo(505, 392); g.lineTo(695, 392); } else { g.rect(525, 330, 150, 90); g.moveTo(505, 330); g.lineTo(695, 330); g.lineTo(675, 285); g.lineTo(525, 285); g.closePath(); } g.stroke(); drawLogo(g, 44, 360, 250);
  }));
  item('barCanopy', 'หลังคาบาร์ + ป้ายไฟ 3 แผ่น', ROOF, g => {
    const slab = (w, d, r) => round(new THREE.Shape(), w, d, r); flat(slab(1.34, 0.78, 0.24), 0.2, M.white, g, 2.14); flat(slab(1.32, 0.76, 0.22), 0.012, M.oak, g, 2.128); quiet(flat(loop(1.26, 0.7, 0.18, 0.018), 0.006, warm, g, 2.122)); quiet(flat(loop(1.343, 0.783, 0.243, 0.02), 0.012, teal, g, 2.155));
    for (const x of [-1.2, 1.2]) for (const z of [-0.62, 0.5]) { cyl(0.025, 0.025, 2.13, M.graphite, x, 1.065, z, g, 24); drum(0.08, 0.012, 0.004, M.graphite, x, 0, z, g); }
    logo(0.98, logoDark, 0, 2.245, 0.7815, g); for (const x of [-1.2, 1.2]) box(0.02, 0.02, 0.02, M.graphite, x, 1.5, -0.62, g);
    box(2.4, 0.025, 0.025, M.graphite, 0, 2.02, -0.62, g); box(2.4, 0.025, 0.025, M.graphite, 0, 1.5, -0.62, g);
    board.forEach((t, i) => { box(0.75, 0.47, 0.04, M.graphite, (i - 1) * 0.785, 1.76, -0.6, g, 0.004); quiet(plane(0.73, 0.45, lit(t, 0.98), (i - 1) * 0.785, 1.76, -0.5795, g)); });
  }, {tags, stretch: 'x', detail: 'หลังคามุมมนพ่นขาว ใต้ไม้โอ๊ก ไฟรอบคาน เสาเหล็ก Ø50 สี่ต้น + กล่องไฟบอกหมวดกล้อง 3 แผ่นถอดเปลี่ยนได้ • 2,690 × 1,570 × 2,340'});

  // ======== counters and tables ========
  item('techBar', 'บาร์ทดลองกล้อง 2,300', TABLE, g => {
    box(2.12, 0.06, 0.44, M.shadow, 0, 0.03, 0, g); box(2.2, 0.85, 0.5, M.white, 0, 0.485, 0, g, 0.01); for (let i = 0; i < 44; i++) box(0.028, 0.79, 0.022, M.oak, -1.075 + i * 0.05, 0.475, 0.26, g);
    box(2.3, 0.04, 0.62, M.white, 0, 0.93, 0.01, g, 0.012); quiet(box(2.16, 0.008, 0.012, warm, 0, 0.905, 0.29, g)); quiet(box(2.16, 0.008, 0.01, teal, 0, 0.066, 0.262, g));
    box(0.86, 0.25, 0.02, M.white, 0, 0.56, 0.281, g, 0.006); logo(0.68, logoDark, 0, 0.56, 0.2925, g);
  }, {tags, top: true, stretch: 'x', detail: 'หน้าระแนงไม้โอ๊ก ท็อปขาวด้าน ไฟอุ่นใต้ท็อป เส้นเขียว CI ที่ฐาน • 2,300 × 620 สูง 950'});

  const pad = art(560, 360, (g, w, h) => { g.fillStyle = '#0c1417'; g.fillRect(0, 0, w, h); text(g, 'หมุนกล้องได้เลย', 34, 58, 44, '#fff', 600); g.strokeStyle = TEAL; g.lineWidth = 8; g.beginPath(); g.arc(150, 220, 92, 0, 7); g.stroke(); g.fillStyle = '#fff'; for (let a = 0; a < 4; a++) { g.save(); g.translate(150, 220); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(-16, -50); g.lineTo(0, -72); g.lineTo(16, -50); g.fill(); g.restore(); } ['ซูม +', 'ซูม −', 'กลับจุดเดิม'].forEach((s, i) => { g.fillStyle = '#1d2b30'; rr(g, 300, 112 + i * 76, 226, 60, 14); g.fill(); text(g, s, 322, 143 + i * 76, 30, '#fff', 500); }); });
  item('controlDesk', 'โต๊ะคุมกล้อง PTZ 2 ที่', TABLE, g => {
    const W = 1.6, side = (P, w, mat) => { const geo = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), {depth: w, bevelEnabled: false}); geo.translate(0, 0, -w / 2); geo.rotateY(-Math.PI / 2); return mesh(geo, mat, 0, 0, 0, g); };
    box(W - 0.12, 0.06, 0.44, M.shadow, 0, 0.03, -0.01, g); side([[-0.27, 0.06], [0.23, 0.06], [0.27, 0.88], [0.27, 0.92], [-0.13, 1.03], [-0.27, 1.03]], W, M.graphite); box(W + 0.04, 0.03, 0.16, M.oak, 0, 1.045, -0.2, g, 0.004);
    quiet(box(W - 0.02, 0.008, 0.01, teal, 0, 0.9, 0.274, g)); quiet(box(W - 0.14, 0.008, 0.01, teal, 0, 0.062, 0.232, g));
    const f = new THREE.Group(); f.position.set(0, 0.5, 0.2535); f.rotation.x = 0.0487; g.add(f); logo(0.78, logoWhite, 0, 0, 0.001, f);
    const s = new THREE.Group(); s.position.set(0, 0.975, 0.07); s.rotation.x = Math.atan2(0.11, 0.4); g.add(s);
    for (const x of [-0.4, 0.4]) {
      box(0.3, 0.012, 0.2, M.black, x - 0.09, 0.006, 0, s, 0.004); const p = quiet(plane(0.28, 0.18, lit(pad, 0.95), x - 0.09, 0.0126, 0, s)); p.rotation.set(-Math.PI / 2, 0, 0);
      drum(0.05, 0.02, 0.005, M.black, x + 0.17, 0, 0.02, s); cyl(0.009, 0.012, 0.07, M.steel, x + 0.17, 0.052, 0.02, s, 16); mesh(new THREE.SphereGeometry(0.022, 24, 16), M.black, x + 0.17, 0.095, 0.02, s); const o = quiet(mesh(new THREE.TorusGeometry(0.052, 0.003, 8, 48), teal, x + 0.17, 0.004, 0.02, s)); o.rotation.x = Math.PI / 2;
    }
  }, {tags, stretch: 'x', detail: 'หน้าโต๊ะเอียงเข้าหาลูกค้า จอยสติ๊ก + จอสัมผัส 2 ชุด บังคับกล้อง PTZ จริงแล้วภาพขึ้นจอใหญ่ • ต้องต่อชุดคุมกล้องจริงหน้างาน • 1,640 × 560 สูง 1,060'});

  const grass = pm({color: 0x9fb08c, roughness: 0.95}), leaf = pm({color: 0x5d7f58, roughness: 0.9}), cream = pm({color: 0xe9dfcc, roughness: 0.8}), beam = new THREE.MeshBasicMaterial({color: 0x36d6d8, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide});
  item('townTable', 'โต๊ะเมืองจำลอง + จุดติดกล้อง', TABLE, g => {
    const T = 0.8; flat(round(new THREE.Shape(), 0.6, 0.35, 0.1), 0.06, M.shadow, g, 0); quiet(flat(round(new THREE.Shape(), 0.63, 0.38, 0.11), 0.008, teal, g, 0.06)); flat(round(new THREE.Shape(), 0.65, 0.4, 0.12), 0.7, M.white, g, 0.068); flat(round(new THREE.Shape(), 0.7, 0.45, 0.14), 0.04, M.oak, g, 0.768); flat(round(new THREE.Shape(), 0.66, 0.41, 0.11), 0.006, grass, g, T + 0.008);
    logo(0.62, logoDark, 0, 0.5, 0.4015, g); const y = T + 0.014;
    box(1.31, 0.003, 0.1, M.graphite, 0, y + 0.001, 0.06, g); box(0.1, 0.003, 0.8, M.graphite, 0.08, y + 0.0012, 0, g); for (let i = 0; i < 9; i++) if (Math.abs(-0.56 + i * 0.14 - 0.08) > 0.09) box(0.05, 0.001, 0.006, M.white, -0.56 + i * 0.14, y + 0.0035, 0.06, g);
    const house = (x, z, w, d, h, wall, a = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = a; g.add(q); box(w, h, d, wall, 0, h / 2, 0, q); const s = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.012, h), new THREE.Vector2(w / 2 + 0.012, h), new THREE.Vector2(0, h + w * 0.42)]); upright(s, d + 0.024, M.graphite, q, -d / 2 - 0.012); quiet(plane(w * 0.24, h * 0.34, warm, -w * 0.24, h * 0.55, d / 2 + 0.001, q)); plane(w * 0.24, h * 0.62, M.oak, w * 0.2, h * 0.31, d / 2 + 0.001, q); };
    house(-0.46, -0.2, 0.2, 0.17, 0.13, M.white); house(-0.18, -0.22, 0.18, 0.15, 0.11, cream); house(0.3, -0.24, 0.2, 0.17, 0.12, M.white); house(0.54, -0.22, 0.14, 0.16, 0.12, cream); house(-0.48, 0.26, 0.18, 0.14, 0.11, cream, Math.PI); house(0.5, 0.25, 0.17, 0.14, 0.11, M.white, Math.PI);
    box(0.24, 0.16, 0.15, M.white, -0.17, y + 0.08, 0.27, g, 0.004); box(0.25, 0.03, 0.17, teal, -0.17, y + 0.145, 0.27, g); quiet(plane(0.2, 0.09, warm, -0.17, y + 0.055, 0.194, g, Math.PI)); box(0.13, 0.26, 0.13, M.graphite, 0.25, y + 0.13, 0.27, g, 0.004); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) quiet(plane(0.032, 0.03, warm, 0.25 + s * 0.028, y + 0.06 + i * 0.052, 0.336, g));
    for (const [x, z, k] of [[-0.6, -0.06, 1], [-0.31, -0.11, 0.9], [0.18, -0.12, 1], [0.44, -0.09, 0.85], [-0.33, 0.2, 0.9], [0.39, 0.18, 1], [0.6, 0.17, 0.9], [-0.61, 0.33, 0.8]]) { cyl(0.005, 0.006, 0.05 * k, M.oak, x, y + 0.025 * k, z, g, 8); mesh(new THREE.IcosahedronGeometry(0.034 * k, 1), leaf, x, y + 0.075 * k, z, g); }
    for (const [x, z, m, a] of [[-0.42, 0.036, M.white, 0], [0.35, 0.084, teal, 0], [0.056, -0.24, M.graphite, Math.PI / 2]]) { const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = a; g.add(c); box(0.075, 0.02, 0.034, m, 0, 0.016, 0, c, 0.006); box(0.042, 0.016, 0.03, M.black, -0.004, 0.033, 0, c, 0.005); }
    for (const [x, z, a, h] of [[-0.3, -0.02, -0.5, 0.2], [0.17, 0.14, 2.4, 0.2], [0.44, -0.02, 0.4, 0.2]]) {
      const c = new THREE.Group(); c.position.set(x, y, z); c.rotation.y = a; g.add(c); cyl(0.004, 0.005, h, M.steel, 0, h / 2, 0, c, 10); box(0.026, 0.02, 0.045, M.white, 0, h, 0.014, c, 0.004); quiet(mesh(new THREE.SphereGeometry(0.0085, 12, 8), teal, 0, h, 0.038, c));
      const L = 0.25, q = new THREE.ConeGeometry(0.11, L, 24, 1, true); q.translate(0, -L / 2, 0); q.rotateX(-0.9); const m = quiet(mesh(q, beam, 0, h - 0.004, 0.036, c)); m.receiveShadow = false;
    }
  }, {tags, detail: 'โมเดลหมู่บ้านย่อส่วน มีบ้าน ร้าน อาคาร ถนน และเสากล้อง 3 จุดพร้อมลำแสงบอกมุมที่กล้องเห็น ใช้อธิบายว่าควรติดกล้องตรงไหน • 1,400 × 900 สูง 1,130'});

  // ======== landmarks ========
  item('quadTower', 'เสาจอ 4 ด้าน + ชั้นวางรอบเสา', DECO, g => {
    const S = 0.66, H = 2.2; box(S - 0.06, 0.06, S - 0.06, M.shadow, 0, 0.03, 0, g); box(S, H - 0.06, S, M.graphite, 0, 0.06 + (H - 0.06) / 2, 0, g, 0.012);
    const shelf = round(new THREE.Shape(), 0.52, 0.52, 0.1); flat(shelf, 0.035, M.oak, g, 0.9); quiet(flat(loop(0.5, 0.5, 0.09, 0.016), 0.006, warm, g, 0.893));
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Group(); s.rotation.y = i * Math.PI / 2; g.add(s); const z = S / 2;
      box(0.55, 0.955, 0.02, M.black, 0, 1.5, z + 0.004, s, 0.004); for (let k = 0; k < 3; k++) view(0.535, 0.31, (i + k) % 4, 0, 1.812 - k * 0.312, z + 0.0146, s);
      logo(0.46, logoWhite, 0, 2.09, z + 0.0015, s); quiet(box(S - 0.1, 0.01, 0.006, teal, 0, 0.075, z + 0.002, s)); logo(0.4, logoWhite, 0, 0.5, z + 0.0015, s);
    }
  }, {tags, detail: 'เสากราไฟต์ จอแนวตั้ง 43" ทั้ง 4 ด้าน + ชั้นไม้โอ๊กรอบเสาสูง 935 วางกล้องให้จับลองได้ทุกฝั่ง เดินดูรอบเสา • 1,040 × 1,040 × 2,200'});

  const ui = art(620, 1330, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0e171b'); s.addColorStop(1, '#13242a'); g.fillStyle = s; g.fillRect(0, 0, w, h); drawLogo(g, 46, 112, 250, true); g.fillStyle = '#ff5a4e'; g.beginPath(); g.arc(462, 134, 11, 0, 7); g.fill(); text(g, 'LIVE', 486, 134, 38, '#fff', 600);
    text(g, 'คุณอยู่ในกล้องแล้ว', 46, 592, 52, '#fff', 600); text(g, 'ลองโบกมือดู', 46, 656, 36, '#b9c9cc', 500);
    ['พูดคุย', 'ถ่ายภาพ', 'บันทึก'].forEach((t, i) => { g.fillStyle = i === 1 ? TEAL : '#22343a'; rr(g, 46 + i * 180, 716, 166, 138, 30); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); if (i === 0) { g.arc(129, 762, 15, Math.PI, 0); g.lineTo(144, 780); g.arc(129, 780, 15, 0, Math.PI); g.closePath(); } else if (i === 1) { g.rect(277, 750, 64, 44); g.moveTo(322, 772); g.arc(309, 772, 13, 0, 7); } else g.arc(489, 772, 21, 0, 7); g.stroke(); text(g, t, 129 + i * 180, 828, 28, '#fff', 500, 'center'); });
    ['พบคนที่หน้าบูธ', 'กล้องหมุนตามอยู่'].forEach((t, i) => { g.fillStyle = '#1b2b30'; rr(g, 46, 892 + i * 146, 528, 122, 28); g.fill(); g.fillStyle = TEAL; g.beginPath(); g.arc(104, 953 + i * 146, 24, 0, 7); g.fill(); text(g, t, 154, 953 + i * 146, 40, '#fff', 500); }); g.fillStyle = '#ffffffb0'; rr(g, 210, 1262, 200, 10, 5); g.fill();
  });
  item('giantPhone', 'มือถือยักษ์ดูภาพสด', DECO, g => {
    const w = 0.53, H = 2.2, y = 0.06 + H / 2, body = round(new THREE.Shape(), w, H / 2, 0.14); const b = upright(body, 0.1, M.graphite, g, -0.05, 32); b.position.y = y; const rim = quiet(upright(loop(w + 0.004, H / 2 + 0.004, 0.144, 0.014), 0.02, teal, g, -0.01, 32)); rim.position.y = y;
    const s = new THREE.Shape(); round(s, w - 0.03, H / 2 - 0.03, 0.115); const geo = new THREE.ShapeGeometry(s, 32), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * w - 0.06), 0.5 + p.getY(i) / (H - 0.06)); quiet(mesh(geo, lit(ui, 1), 0, y, 0.0515, g));
    view(0.92, 0.5175, 1, 0, y + 0.44, 0.0535, g); const cap = round(new THREE.Shape(), 0.12, 0.016, 0.0155), c = quiet(upright(cap, 0.003, M.black, g, 0.0525, 16)); c.position.y = y + H / 2 - 0.085;
    box(1.04, 0.06, 0.5, M.graphite, 0, 0.03, 0, g, 0.006); quiet(box(1.0, 0.008, 0.01, teal, 0, 0.056, 0.252, g));
  }, {tags, stretch: 'p', detail: 'ตัวเครื่องไม้อัด + อะคริลิก จอ LED ด้านใน ต่อกับกล้องจริงให้ลูกค้าเห็นตัวเองบนจอ เป็นจุดถ่ายรูป • ฐานเหล็กถ่วง • 1,060 × 510 × 2,260'});
}
