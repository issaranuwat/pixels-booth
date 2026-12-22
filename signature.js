// Show pieces for the ready-made 3 × 3 m booths H–K (L–T: showcase.js), also in the library (tag "ชิ้นเด่นชุดใหม่"). Everything here can be made by an
// ordinary booth workshop: CNC-cut plywood, plastwood, aluminium section, LED strip behind a diffuser, fabric light boxes, acrylic.
// Real size in metres, origin on the footprint centre at platform level, front = +Z (wall pieces: back on z = 0).
// Tops stay at or below 2,360 above the platform (2,400 from the mall floor). Closed bases hide cables only: no storage cabinets.
import * as THREE from 'three';
import {art, drawLogo, rr, text} from './essentials.js';
import {brandTeal} from './logo.js';
import {buildShowcase} from './showcase.js';

export const SIGN = 'ชิ้นเด่นชุดใหม่';
const TEAL = '#00b5b8', INK = '#1f2328', tags = [SIGN];
const WALL = 'ผนังและกั้นห้อง', TABLE = 'โต๊ะ', SHELF = 'ชั้นวางและโชว์', ROOF = 'หลังคาและเพดาน', LIGHT = 'ไฟส่องสว่าง', DECO = 'ป้ายและตกแต่ง', TOPS = 'ของบนโต๊ะ', WALLS = 'ของติดผนัง';
let ticker = null, tickerSeen = null;
// the running LED sign moves one lamp at a time, like the real thing
export function tickSignature(t) { if (ticker && tickerSeen?.()) ticker.offset.x = Math.floor(t * 0.015) % 320 / 320; }

// shared drawing helpers for the show pieces here and in showcase.js
function kit({M, mesh}) {
  const pm = o => new THREE.MeshPhysicalMaterial(o), print = t => pm({map: t, roughness: 0.55, envMapIntensity: 0.4});
  const lit = (t, k = 1.1) => { const m = new THREE.MeshBasicMaterial({map: t, toneMapped: false}); m.color.setScalar(k); return m; };
  const plane = (w, h, mat, x, y, z, g, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.rotation.y = ry; p.castShadow = false; p.receiveShadow = true; g.add(p); return p; };
  const quiet = o => { o.castShadow = false; return o; };
  const upright = (shape, depth, mat, g, z = 0, seg = 48) => { const geo = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false, curveSegments: seg}); geo.translate(0, 0, z); return mesh(geo, mat, 0, 0, 0, g); };      // drawn in x / y, from z forwards
  const flat = (shape, h, mat, g, y = 0, seg = 32) => { const geo = new THREE.ExtrudeGeometry(shape, {depth: h, bevelEnabled: false, curveSegments: seg}); geo.rotateX(-Math.PI / 2); return mesh(geo, mat, 0, y, 0, g); };          // drawn in x / z, from y upwards
  const ring = (R, r, cy = 0) => { const s = new THREE.Shape(); s.absarc(0, cy, R, 0, Math.PI * 2, false); const h = new THREE.Path(); h.absarc(0, cy, r, 0, Math.PI * 2, true); s.holes.push(h); return s; };
  const round = (S, w, h, r) => { S.moveTo(-w + r, -h); S.lineTo(w - r, -h); S.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false); S.lineTo(w, h - r); S.absarc(w - r, h - r, r, 0, Math.PI / 2, false); S.lineTo(-w + r, h); S.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false); S.lineTo(-w, -h + r); S.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false); return S; };
  const loop = (w, h, r, t) => { const s = round(new THREE.Shape(), w, h, r); s.holes.push(round(new THREE.Path(), w - t, h - t, Math.max(0.01, r - t))); return s; };
  const logoTex = dark => art(948, 154, (g, w, h) => drawLogo(g, 0, 0, w, dark));
  const logoMat = dark => new THREE.MeshStandardMaterial({map: logoTex(dark), transparent: true, alphaTest: 0.4, roughness: 0.5});
  const logoDark = logoMat(false), logoWhite = new THREE.MeshBasicMaterial({map: logoTex(true), transparent: true, alphaTest: 0.35, toneMapped: false}); logoDark.name = logoWhite.name = 'PIXELS logo';
  const logo = (w, mat, x, y, z, g) => plane(w, w * 308 / 1896, mat, x, y, z, g);
  const teal = brandTeal(), warm = M.warm || M.led;
  return {pm, print, lit, plane, quiet, upright, flat, ring, round, loop, logoDark, logoWhite, logo, teal, warm};
}

export function buildSignature({item, M, mesh, box, cyl, drum, rod, screenMat, PH, products = {}}) {
  const K = kit({M, mesh}), {pm, print, lit, plane, quiet, upright, flat, ring, round, loop, logoDark, logoWhite, logo, teal, warm} = K, TAU = Math.PI * 2;

  // ======== walls and structures ========
  item('lensWall', 'ผนังเลนส์กล้องยักษ์ + จอกลาง', WALL, g => {
    const cy = 1.11, W = 1.11, H = 2.2, f = new THREE.Shape(); f.moveTo(-W, 0); f.lineTo(W, 0); f.lineTo(W, H); f.lineTo(-W, H); f.closePath();
    const hole = new THREE.Path(); hole.absarc(0, cy, 0.42, 0, TAU, true); f.holes.push(hole);
    upright(f, 0.03, M.graphite, g, 0);
    for (const x of [-W + 0.02, W - 0.02]) box(0.04, H, 0.13, M.graphite, x, H / 2, -0.065, g);          // plywood frame behind
    box(2 * W - 0.08, 0.04, 0.13, M.graphite, 0, H - 0.02, -0.065, g); box(2 * W - 0.08, 0.04, 0.13, M.graphite, 0, 0.02, -0.065, g);
    box(2 * W - 0.08, H - 0.08, 0.01, M.black, 0, H / 2, -0.125, g);
    box(1.45, 0.83, 0.05, M.black, 0, cy, -0.06, g);                                                       // the 65" screen
    const face = new THREE.CircleGeometry(0.42, 96), uv = face.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * 0.5625);
    quiet(mesh(face, screenMat || M.black, 0, cy, -0.03, g));
    // rings step towards the middle, a line of light at the foot of each
    for (const [R, r, z, mat] of [[1.05, 0.93, 0.17, M.graphite], [0.89, 0.76, 0.12, M.black], [0.73, 0.62, 0.075, M.graphite]]) {
      upright(ring(R, r, cy), z - 0.03, mat, g, 0.03, 96); quiet(upright(ring(r, r - 0.014, cy), 0.006, teal, g, 0.031, 96));
    }
    const cone = new THREE.LatheGeometry([new THREE.Vector2(0.60, 0.05), new THREE.Vector2(0.585, 0.06), new THREE.Vector2(0.42, 0)], 96); cone.rotateX(Math.PI / 2); quiet(mesh(cone, M.black.clone(), 0, cy, 0.0, g)).material.side = THREE.DoubleSide;
    quiet(upright(ring(0.43, 0.42, cy), 0.004, warm, g, 0.002, 96));
    const mark = quiet(cyl(0.014, 0.014, 0.006, teal, -1.0, 2.1, 0.032, g, 24)); mark.rotation.x = Math.PI / 2;
  }, {tags, detail: 'วงแหวนไม้อัด CNC ซ้อน 3 ชั้น พ่นกราไฟต์ + ไฟเส้น LED เขียว CI • จอ 65" หลังช่องกลม Ø840 • ตั้งพื้นได้เอง 2,220 × 2,200 ลึก 300'});

  item('gableHouse', 'หน้าบ้านจำลองติดกล้อง', WALL, g => {
    const W = 0.7, E = 1.68, A = 2.24, f = new THREE.Shape(); f.moveTo(-W, 0); f.lineTo(W, 0); f.lineTo(W, E); f.lineTo(0, A); f.lineTo(-W, E); f.closePath();
    const cut = (x0, x1, y0, y1) => { const h = new THREE.Path(); h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.closePath(); f.holes.push(h); };
    cut(-0.5, 0.18, 0.012, 1.86 - 0.3 + 0.1); cut(0.3, 0.58, 0.9, 1.42);
    upright(f, 0.08, M.white, g, -0.04);
    for (const x of [-W + 0.02, W - 0.02]) box(0.04, E, 0.26, M.white, x, E / 2, -0.17, g);                // side returns keep it standing
    box(2 * W - 0.08, 0.05, 0.04, M.graphite, 0, 0.025, -0.28, g);
    for (const s of [-1, 1]) { const L = Math.hypot(W + 0.05, (A - E) * (W + 0.05) / W), a = Math.atan2(A - E, W); const r = box(L, 0.045, 0.56, M.graphite, s * (W + 0.05) / 2, A - (A - E) * (W + 0.05) / W / 2 + 0.03, -0.02, g, 0.004); r.rotation.z = -s * a; }
    box(0.66, 1.63, 0.03, M.oak, -0.16, 0.832, -0.015, g, 0.004); for (let i = 1; i < 5; i++) box(0.004, 1.62, 0.002, M.shadow, -0.49 + i * 0.132, 0.832, 0.001, g);
    box(0.018, 0.34, 0.03, M.black, 0.11, 0.92, 0.02, g, 0.006);
    quiet(plane(0.28, 0.52, new THREE.MeshBasicMaterial({color: 0xffe2b4}), 0.44, 1.16, -0.02, g)); box(0.014, 0.52, 0.02, M.graphite, 0.44, 1.16, 0, g); box(0.28, 0.014, 0.02, M.graphite, 0.44, 1.16, 0, g); box(0.34, 0.025, 0.12, M.graphite, 0.44, 0.885, 0.05, g, 0.004);
    box(0.05, 0.12, 0.025, M.black, 0.24, 1.12, 0.052, g, 0.01); const b = quiet(mesh(new THREE.TorusGeometry(0.013, 0.0025, 8, 32), teal, 0.24, 1.09, 0.066, g)); b.name = 'bell';
    box(0.07, 0.03, 0.05, M.graphite, 0.24, 1.44, 0.06, g, 0.004); quiet(cyl(0.026, 0.026, 0.1, warm, 0.24, 1.37, 0.07, g, 24));       // porch lamp
    box(0.62, 0.01, 0.32, M.fabric, -0.16, 0.005, 0.24, g, 0.003);
  }, {tags, stretch: 'xy', detail: 'ผนังหน้าบ้านย่อส่วน หลังคาจั่ว ประตูไม้โอ๊ก หน้าต่างไฟอุ่น กริ่งประตู • ติดกล้องจริงให้ลูกค้าเห็นตำแหน่งใช้งาน • 1,500 × 2,315'});

  item('ribWave', 'ผนังครีบไม้ลอนคลื่น 2,400', WALL, (g, w = 2.4, h = 2.34) => {
    box(w, h, 0.03, M.graphite, 0, h / 2, -0.125, g); const n = Math.max(6, Math.round(w / 0.062));
    const deep = (x, y) => 0.12 + 0.068 * Math.sin(2.3 * x + 1.9 * y - 0.6) + 0.042 * Math.sin(3.6 * x - 2.4 * y + 1.2);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.011 + i * (w - 0.022) / (n - 1), s = new THREE.Shape(), N = 26; s.moveTo(0, 0);
      for (let k = 0; k <= N; k++) { const y = 0.05 + (h - 0.05) * k / N; s.lineTo(deep(x, y), y); } s.lineTo(0, h); s.closePath();
      const geo = new THREE.ExtrudeGeometry(s, {depth: 0.018, bevelEnabled: false}); geo.rotateY(-Math.PI / 2); geo.translate(0.009, 0, 0); mesh(geo, M.oak, x, 0, -0.11, g);
    }
    box(w, 0.05, 0.1, M.shadow, 0, 0.025, -0.06, g); quiet(box(w - 0.02, 0.012, 0.012, warm, 0, 0.066, -0.1, g)); quiet(box(w - 0.02, 0.012, 0.012, warm, 0, h - 0.01, -0.1, g));
  }, {tags, sized: true, stretch: 'xy', detail: 'ครีบไม้อัดโอ๊ก 18 มม. ตัด CNC ระยะ 62 มม. เรียงเป็นลอนคลื่น + ไฟอุ่นซ่อนบนล่าง • 2,400 × 2,340 ลึกสุด 260'});

  item('nicheWall', 'ผนังช่องโชว์กล้อง 12 ช่อง', SHELF, g => {
    const W = 1.64, D = 0.26, T = 0.03, cw = (W - 5 * T) / 4;
    box(W, 0.77, D, M.white, 0, 0.445, 0, g, 0.004); box(W - 0.06, 0.06, D - 0.04, M.shadow, 0, 0.03, 0, g);
    box(W, 0.26, D, M.white, 0, 2.19, 0, g, 0.004); logo(0.66, logoDark, 0, 2.19, D / 2 + 0.002, g);
    box(W, 1.23, 0.016, M.oak, 0, 1.445, -D / 2 + 0.008, g);
    for (let c = 0; c < 5; c++) box(T, 1.23, D, M.white, -W / 2 + T / 2 + c * (cw + T), 1.445, 0, g);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = -W / 2 + T + cw / 2 + c * (cw + T), y = 0.83 + r * 0.41; if (r) box(cw, T, D - 0.016, M.white, x, y - T / 2, 0.008, g);
      quiet(box(cw - 0.02, 0.006, 0.012, warm, x, y + 0.377 - (r === 2 ? -0.03 : 0), 0.08, g)); quiet(box(0.05, 0.012, 0.004, teal, x, y - 0.015, D / 2 + 0.002, g));
    }
  }, {tags, stretch: 'xy', detail: 'ช่องโชว์เปิดหน้า 4 × 3 ช่อง หลังไม้โอ๊ก ไฟอุ่นซ่อนทุกช่อง • ฐานทึบซ่อนสายไฟ (ไม่มีตู้เก็บของ) • 1,640 × 260 × 2,320'});

  item('portalNest', 'อุโมงค์เฟรมแสง 3 ชั้น', ROOF, g => {
    const H = 2.33, frame = (w, t, r) => { const s = new THREE.Shape(); s.moveTo(-w, 0); s.lineTo(-w, H - (1.38 - w) - r); s.absarc(-w + r, H - (1.38 - w) - r, r, Math.PI, Math.PI / 2, true); s.lineTo(w - r, H - (1.38 - w)); s.absarc(w - r, H - (1.38 - w) - r, r, Math.PI / 2, 0, true); s.lineTo(w, 0); s.lineTo(w - t, 0); const q = Math.max(0.02, r - t), v = w - t, top = H - (1.38 - v); s.lineTo(v, top - q); s.absarc(v - q, top - q, q, 0, Math.PI / 2, false); s.lineTo(-v + q, top); s.absarc(-v + q, top - q, q, Math.PI / 2, Math.PI, false); s.lineTo(-v, 0); s.closePath(); return s; };
    for (const z of [-0.72, 0, 0.72]) { upright(frame(1.38, 0.07, 0.34), 0.11, M.white, g, z - 0.055, 24); quiet(upright(frame(1.312, 0.014, 0.272), 0.046, z > 0.5 ? teal : warm, g, z - 0.023, 24)); }
    for (const x of [-0.7, 0.7]) box(0.05, 0.05, 1.44, M.white, x, H - 0.035, 0, g);
    for (const x of [-1.345, 1.345]) box(0.07, 0.012, 1.55, M.white, x, 0.006, 0, g);
  }, {tags, stretch: 'xyz', detail: 'เฟรมมุมโค้ง 3 ชั้น กล่องไม้อัดพ่นขาว 70 × 110 + ไฟเส้น LED ด้านใน (ชั้นหน้าเขียว CI) ยึดกันด้วยคานบนและแผ่นพื้น • 2,760 × 1,550 × 2,330'});

  item('ringCanopy', 'โครงคานมุมโค้ง + ป้ายหน้าบูธ', ROOF, g => {
    const y = 2.23; flat(loop(1.37, 1.37, 0.36, 0.09), 0.09, M.white, g, y); quiet(flat(loop(1.335, 1.335, 0.325, 0.02), 0.005, warm, g, y - 0.005));
    for (const x of [-1, 1]) for (const z of [-1, 1]) { cyl(0.03, 0.03, y, M.white, x * 1.225, y / 2, z * 1.225, g, 32); drum(0.09, 0.012, 0.004, M.white, x * 1.225, 0, z * 1.225, g); }
    box(1.5, 0.27, 0.05, M.graphite, 0, 2.185, 1.396, g, 0.006); logo(0.96, logoWhite, 0, 2.185, 1.423, g); quiet(box(1.44, 0.006, 0.012, teal, 0, 2.047, 1.41, g));
  }, {tags, stretch: 'xz', detail: 'คานเหล็กกล่องดัดมุมโค้ง 90 × 90 พ่นขาว เสา Ø60 สี่ต้น + ไฟอุ่นใต้คาน + ป้ายโลโก้หน้าบูธ 1,500 • 2,740 × 2,790 สูง 2,320'});

  const seg = art(860, 1960, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, w * 0.4, h); s.addColorStop(0, '#ffffff'); s.addColorStop(0.55, '#e9f7f6'); s.addColorStop(1, '#a9dedd'); g.fillStyle = s; g.fillRect(0, 0, w, h);
    drawLogo(g, 90, 130, 520); text(g, 'Peace of Mind', 90, 330, 84, INK, 600); text(g, 'เห็นบ้านได้จากทุกที่', 90, 440, 56, '#3f474d', 500);
    g.lineWidth = 9; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.beginPath(); g.moveTo(90, 1330); g.lineTo(430, 1030); g.lineTo(770, 1330); g.moveTo(160, 1275); g.lineTo(160, 1720); g.lineTo(700, 1720); g.lineTo(700, 1275); g.moveTo(360, 1720); g.lineTo(360, 1460); g.lineTo(500, 1460); g.lineTo(500, 1720); g.stroke();
    g.strokeStyle = TEAL; for (const r of [70, 130, 190]) { g.beginPath(); g.arc(430, 1010, r, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke(); } g.fillStyle = TEAL; g.beginPath(); g.arc(430, 1000, 22, 0, 7); g.fill();
  });
  item('segLight', 'กล่องไฟผ้า 1,000 × 2,300', DECO, g => {
    box(1.0, 2.28, 0.1, M.steel, 0, 1.15, 0, g, 0.004); quiet(plane(0.97, 2.25, lit(seg, 0.98), 0, 1.15, 0.0515, g));
    for (const x of [-0.36, 0.36]) box(0.06, 0.012, 0.4, M.graphite, x, 0.006, 0, g);
  }, {tags, detail: 'เฟรมอะลูมิเนียมลึก 100 ผ้าพิมพ์ขึงตึง (SEG) ไฟ LED ด้านใน ถอดเปลี่ยนผ้าได้ • ข้อความทั่วไป ไม่มีราคา • 1,000 × 2,290'});

  // ======== counters and demo gear ========
  const stadium = (w, d, wave = 0) => { const s = new THREE.Shape(), r = d / 2, L = w - d, per = 2 * L + TAU * r, n = wave ? Math.round(per / 0.0045) : 120, k = Math.round(per / 0.04); for (let i = 0; i < n; i++) { let u = i / n * per, x, z, nx, nz; if (u < L) { x = -L / 2 + u; z = -r; nx = 0; nz = -1; } else if ((u -= L) < Math.PI * r) { const a = -Math.PI / 2 + u / r; nx = Math.cos(a); nz = Math.sin(a); x = L / 2 + nx * r; z = nz * r; } else if ((u -= Math.PI * r) < L) { x = L / 2 - u; z = r; nx = 0; nz = 1; } else { u -= L; const a = Math.PI / 2 + u / r; nx = Math.cos(a); nz = Math.sin(a); x = -L / 2 + nx * r; z = nz * r; } const q = -wave * (1 - Math.abs(Math.sin(i / n * k * Math.PI))); i ? s.lineTo(x + nx * q, z + nz * q) : s.moveTo(x + nx * q, z + nz * q); } s.closePath(); return s; };
  item('flutedCounter', 'เคาน์เตอร์ครีบโค้ง 1,500', TABLE, g => {
    flat(stadium(1.4, 0.5), 0.06, M.shadow, g, 0); quiet(flat(stadium(1.44, 0.54), 0.006, teal, g, 0.06)); flat(stadium(1.5, 0.6, 0.011), 0.846, M.white, g, 0.066);
    quiet(flat(stadium(1.47, 0.57), 0.008, warm, g, 0.912)); flat(stadium(1.56, 0.66), 0.03, M.oak, g, 0.92);
    box(0.78, 0.22, 0.016, M.white, 0, 0.56, 0.304, g, 0.006); logo(0.6, logoDark, 0, 0.56, 0.3135, g);
  }, {tags, top: true, stretch: 'x', detail: 'ปลายมนสองข้าง ผิวครีบพ่นขาวด้าน ท็อปไม้โอ๊ก ไฟอุ่นใต้ท็อป + เส้นไฟเขียว CI ที่ฐาน • 1,560 × 660 × 950'});

  const app = kind => art(300, 620, (g, w, h) => {
    g.fillStyle = '#0f1417'; g.fillRect(0, 0, w, h); text(g, ['ดูภาพสด', 'หมุนกล้อง', 'แจ้งเตือน'][kind], 24, 58, 32, '#fff', 600); g.fillStyle = TEAL; g.beginPath(); g.arc(268, 58, 9, 0, 7); g.fill();
    if (kind === 0) for (let i = 0; i < 3; i++) { const s = g.createLinearGradient(0, 100 + i * 165, w, 250 + i * 165); s.addColorStop(0, ['#6f8f86', '#b49a78', '#59708a'][i]); s.addColorStop(1, ['#d3dccf', '#e8dcc6', '#b9c8d4'][i]); g.fillStyle = s; rr(g, 20, 100 + i * 165, 260, 148, 16); g.fill(); text(g, ['หน้าบ้าน', 'ห้องนั่งเล่น', 'โรงรถ'][i], 36, 224 + i * 165, 24, '#fff', 600); }
    if (kind === 1) { g.fillStyle = '#7f988f'; rr(g, 20, 100, 260, 190, 16); g.fill(); g.strokeStyle = TEAL; g.lineWidth = 6; g.beginPath(); g.arc(150, 440, 96, 0, 7); g.stroke(); g.fillStyle = '#fff'; for (const [x, y, a] of [[150, 372, 0], [218, 440, 1], [150, 508, 2], [82, 440, 3]]) { g.save(); g.translate(x, y); g.rotate(a * Math.PI / 2); g.beginPath(); g.moveTo(-14, 9); g.lineTo(0, -10); g.lineTo(14, 9); g.fill(); g.restore(); } }
    if (kind === 2) ['พบคนที่หน้าบ้าน', 'มีรถเข้าโรงรถ', 'พบการเคลื่อนไหว', 'กริ่งประตูดัง'].forEach((s, i) => { g.fillStyle = '#1e282d'; rr(g, 20, 100 + i * 120, 260, 102, 16); g.fill(); g.fillStyle = TEAL; g.beginPath(); g.arc(50, 151 + i * 120, 13, 0, 7); g.fill(); text(g, s, 76, 151 + i * 120, 25, '#fff', 500); });
  });
  item('appBar', 'โต๊ะทดลองแอป 3 เครื่อง', TABLE, g => {
    box(1.4, 0.04, 0.48, M.oak, 0, 0.96, 0, g, 0.006); for (const x of [-0.64, 0.64]) box(0.04, 0.94, 0.42, M.white, x, 0.47, 0, g, 0.004);
    box(1.24, 0.34, 0.018, M.white, 0, 0.76, -0.12, g); box(1.24, 0.05, 0.12, M.graphite, 0, 0.905, -0.05, g, 0.004); quiet(box(1.22, 0.006, 0.01, teal, 0, 0.937, 0.2, g));
    [-0.42, 0, 0.42].forEach((x, i) => {
      const c = new THREE.Group(); c.position.set(x, 0.98, 0.13); g.add(c); box(0.1, 0.014, 0.09, M.graphite, 0, 0.007, 0, c, 0.004); box(0.03, 0.1, 0.012, M.graphite, 0, 0.055, -0.026, c, 0.003);
      const p = new THREE.Group(); p.position.set(0, 0.094, 0.002); p.rotation.x = -0.32; c.add(p); box(0.078, 0.16, 0.009, M.black, 0, 0, 0, p, 0.004); quiet(plane(0.071, 0.152, lit(app(i), 0.95), 0, 0, 0.0052, p));
    });
  }, {tags, top: true, stretch: 'x', detail: 'โต๊ะยืนท็อปไม้โอ๊ก + มือถือบนแท่น 3 เครื่อง ด้านหลังวางกล้องจริงคู่กัน รางสายไฟใต้ท็อป • 1,400 × 480 สูง 980'});

  const night = art(960, 560, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#0d1b2c'); s.addColorStop(0.7, '#2b3f4d'); s.addColorStop(1, '#3b4a3e'); g.fillStyle = s; g.fillRect(0, 0, w, h); g.fillStyle = '#4c5d47'; g.fillRect(0, 420, w, 140);
    g.fillStyle = '#c9b495'; g.fillRect(330, 230, 330, 210); g.fillStyle = '#6d4a3a'; g.beginPath(); g.moveTo(290, 240); g.lineTo(495, 110); g.lineTo(700, 240); g.fill(); g.fillStyle = '#ffdf9a'; g.fillRect(370, 285, 80, 70); g.fillRect(560, 285, 60, 70); g.fillStyle = '#7b4e2f'; g.fillRect(475, 310, 60, 130);
    g.fillStyle = '#3f7f45'; for (const [x, r] of [[180, 85], [800, 70]]) { g.beginPath(); g.arc(x, 330, r, 0, 7); g.fill(); g.fillRect(x - 9, 330, 18, 120); } text(g, 'ในกล่องมืด · ภาพสี', 40, 50, 34, '#fff', 600); g.fillStyle = '#ff5a4e'; g.beginPath(); g.arc(905, 50, 12, 0, 7); g.fill();
  });
  const dark = art(700, 420, (g, w, h) => { g.fillStyle = '#23262b'; g.fillRect(0, 0, w, h); text(g, 'ลองมองในที่มืด', 50, 110, 74, '#fff', 600); text(g, 'ก้มดูในช่อง แล้วเทียบกับภาพบนจอ', 50, 205, 38, '#c9ced2', 500); g.fillStyle = TEAL; g.fillRect(50, 262, 120, 8); drawLogo(g, 50, 310, 300, true); });
  item('nightBox', 'กล่องทดสอบภาพกลางคืน', SHELF, g => {
    const W = 0.62, D = 0.56; box(W - 0.06, 0.05, D - 0.06, M.shadow, 0, 0.025, 0, g); box(W, 0.97, D, M.graphite, 0, 0.535, 0, g, 0.008); quiet(plane(0.52, 0.312, print(dark), 0, 0.72, D / 2 + 0.002, g));
    box(W, 0.03, D, M.graphite, 0, 1.425, 0, g, 0.006); for (const x of [-W / 2 + 0.05, W / 2 - 0.05]) box(0.1, 0.39, D, M.graphite, x, 1.215, 0, g); box(W - 0.2, 0.39, 0.03, M.black, 0, 1.215, -D / 2 + 0.015, g);
    box(W - 0.2, 0.09, 0.03, M.graphite, 0, 1.365, D / 2 - 0.015, g); box(W - 0.2, 0.05, 0.03, M.graphite, 0, 1.045, D / 2 - 0.015, g);
    box(0.5, 0.012, 0.09, M.black, 0, 1.33, D / 2 + 0.04, g, 0.004);                                      // hood over the slot
    box(0.16, 0.1, 0.1, M.shadow, 0.02, 1.07, -0.12, g); const roof = mesh(new THREE.ConeGeometry(0.13, 0.07, 4), M.shadow, 0.02, 1.155, -0.12, g); roof.rotation.y = Math.PI / 4; drum(0.03, 0.045, 0.01, M.skin, -0.14, 1.28, 0.1, g);
    box(0.16, 0.012, 0.14, M.black, 0, 1.446, -0.04, g, 0.004); box(0.04, 0.09, 0.02, M.black, 0, 1.49, -0.07, g); box(0.55, 0.325, 0.03, M.black, 0, 1.67, -0.05, g, 0.006); quiet(plane(0.53, 0.305, lit(night, 0.95), 0, 1.67, -0.0345, g));
  }, {tags, detail: 'กล่องทึบด้านในมืดสนิท มีช่องมอง 420 × 250 และกล้องจริงด้านใน ภาพขึ้นจอ 24" ด้านบน • 620 × 610 สูง 1,835'});

  item('camPlinth', 'แท่นโชว์กล้องวงไฟ Ø360', SHELF, g => {
    cyl(0.15, 0.15, 0.03, M.shadow, 0, 0.015, 0, g, 48); drum(0.18, 0.9, 0.006, M.white, 0, 0.03, 0, g); quiet(cyl(0.172, 0.172, 0.012, teal, 0, 0.936, 0, g, 64)); drum(0.18, 0.03, 0.006, M.oak, 0, 0.942, 0, g);
  }, {tags, top: true, detail: 'ทรงกระบอกพ่นขาวด้าน ท็อปไม้โอ๊ก วงไฟ LED เขียว CI ใต้ท็อป • Ø360 สูง 972'});
  item('domeCase', 'ครอบอะคริลิกโชว์สินค้า Ø300', TOPS, g => {
    drum(0.15, 0.022, 0.006, M.oak, 0, 0, 0, g); const s = cyl(0.135, 0.135, 0.17, M.acrylic, 0, 0.107, 0, g, 48); s.geometry = new THREE.CylinderGeometry(0.135, 0.135, 0.17, 48, 1, true); quiet(s);
    quiet(mesh(new THREE.SphereGeometry(0.135, 48, 16, 0, TAU, 0, Math.PI / 2), M.acrylic, 0, 0.192, 0, g));
  }, {tags, detail: 'ฐานไม้โอ๊ก + โดมอะคริลิกใส กันหยิบสินค้าตัวโชว์ • Ø300 สูง 327'});
  if (products.dv02) item('giantCam', 'กล้องยักษ์จำลอง สูง 1 ม.', DECO, g => {
    cyl(0.28, 0.28, 0.03, M.shadow, 0, 0.015, 0, g, 64); drum(0.31, 0.26, 0.012, M.white, 0, 0.03, 0, g); quiet(cyl(0.314, 0.314, 0.012, teal, 0, 0.27, 0, g, 96));
    const m = products.dv02.clone(true); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), k = 0.74 / (b.max.y - b.min.y), n = new THREE.Group(); m.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); n.add(m); n.scale.setScalar(k); n.position.y = 0.29; g.add(n);
  }, {tags, detail: 'หุ่นกล้องรุ่น DV02 ขยาย ×4.7 โฟมขึ้นรูปเคลือบไฟเบอร์กลาสพ่นสี บนแท่น Ø620 + เส้นไฟเขียว CI (จุดถ่ายรูป ไม่ใช่กล้องจริง) • สูง 1,030'});

  // ======== lights and signs ========
  item('edgeLight', 'ไฟเส้นขอบพื้นยก 2,700', LIGHT, g => {
    box(2.7, 0.01, 0.022, M.steel, 0, 0.005, 0, g); quiet(box(2.69, 0.003, 0.012, teal, 0, 0.0112, 0, g));
  }, {tags, stretch: 'x', detail: 'รางอะลูมิเนียมเตี้ย 12 มม. + LED เขียว CI ติดริมขอบพื้นยก ช่วยให้เห็นขอบไม่สะดุด • 2,700'});
  const disc = art(512, 512, (g, w) => { g.fillStyle = '#fbfbf9'; g.fillRect(0, 0, w, w); g.strokeStyle = TEAL; g.lineWidth = 16; g.beginPath(); g.arc(w / 2, w / 2, 236, 0, 7); g.stroke(); drawLogo(g, 76, 226, 360); });
  item('bladeSign', 'ป้ายไฟกลมยื่นข้าง Ø450', WALLS, g => {
    box(0.1, 0.16, 0.016, M.graphite, 0, 0, 0.008, g, 0.004); box(0.03, 0.03, 0.09, M.graphite, 0, 0, 0.055, g);
    const c = cyl(0.225, 0.225, 0.07, M.graphite, 0, 0, 0.32, g, 72); c.rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) { const f = quiet(mesh(new THREE.CircleGeometry(0.215, 72), lit(disc, 1), s * 0.0355, 0, 0.32, g)); f.rotation.y = s * Math.PI / 2; }
  }, {tags, y: PH + 1.86, detail: 'กล่องไฟกลมสองหน้า ยื่นจากผนัง 545 มองเห็นจากทางเดินทั้งสองฝั่ง • ยึดกับโครงผนัง • Ø450'});
  const run = art(2560, 160, (g, w, h) => {
    g.fillStyle = '#050607'; g.fillRect(0, 0, w, h); const o = document.createElement('canvas'); o.width = w / 8; o.height = h / 8; const c = o.getContext('2d'); c.font = '700 14px "IBM Plex Sans Thai", sans-serif'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
    c.fillText('PIXELS', 8, 11); c.fillStyle = '#19d6d9'; c.fillText('กล้องวงจรปิดอัจฉริยะ', 76, 11); c.fillStyle = '#fff'; c.fillText('ดูภาพสดผ่านมือถือ', 212, 11); const d = c.getImageData(0, 0, o.width, o.height).data;
    for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) { const i = (y * o.width + x) * 4, a = d[i + 3] / 255; g.fillStyle = a > 0.35 ? `rgb(${d[i]},${d[i + 1]},${d[i + 2]})` : '#14171a'; g.beginPath(); g.arc(x * 8 + 4, y * 8 + 4, 3.1, 0, 7); g.fill(); }
  }, [0.5, 1]); ticker = run;
  item('tickerBar', 'ป้ายไฟวิ่ง LED 1,600', WALLS, g => {
    box(1.62, 0.22, 0.05, M.black, 0, 0, 0.025, g, 0.006); const f = quiet(plane(1.6, 0.2, lit(run, 1.05), 0, 0, 0.0515, g)); f.name = 'Ticker face';
  }, {tags, y: PH + 2.1, detail: 'จอ LED ดอตแมทริกซ์ข้อความวิ่ง แก้ข้อความได้จากมือถือ (ข้อความตัวอย่างเป็นข้อความทั่วไป) • 1,620 × 220'});
  buildShowcase({item, M, mesh, box, cyl, drum, screenMat, tags, ...K});
}
export const watchTicker = f => { tickerSeen = f; };
