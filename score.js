// "คะแนนดึงดูด": how likely a booth is to stop people on the walkway, 0–100, worked out from what really stands in the scene.
// Eight criteria with fixed weights. Half of the points come from looking: the booth is drawn in flat numbers (which piece, is it a lamp,
// a logo) from eye level at eight places round it, near and far, once whole and once with only the eye-catchers, so whatever hides them is
// known by name. The other half counts what moves, what people can try and how easily they get in. It compares designs with each other; it is
// no measured number of visitors.
import * as THREE from 'three';
import {check} from './check.js';
import {title} from './sizes.js';

const W = 240, H = 160, EYE = 1.55, FOV = 46;
const LOGO = /^(front|large|header|logoF|archLogo|cat_(lightboxLogo|neonPixels|headerFascia|bladeSign))$/;
const PRINTED = /^cat_(segLight|signTotem|quadTower|giantPhone)$/;   // lit artwork with the logo on it, about 3 % of the picture
const SCREEN = /^(screen|standScreen|tvC|tvD\d|video\d|liveTV|cat_(monitor24|monitorWall|signTotem|kiosk|lensWall|quadTower|videoWall4|arcWall|giantPhone|nightBox))$/;
const TURNS = /^(skuptz|skuptzwall|skuptz2020|skusolar4g|gCam|cat_tickerBar)$/;
const CAM = /^(sku(?!nvr|macbook)\w+|(cam|cCam|dCam|fCam|demo|product)\d|hero|poleCam|totemCam|slatCam|liveCamera)$/;
// what a visitor can do with their own hands or body, one line per kind
const TRY = [[/^cat_(appBar|phoneStand)$/, 'ลองแอปบนมือถือ'], [/^cat_nightBox$/, 'ส่องดูภาพในที่มืด'], [/^cat_techBar$/, 'หยิบกล้องลองที่บาร์'], [/^cat_controlDesk$/, 'หมุนกล้อง PTZ เอง'], [/^(cat_giantPhone|liveMarks)$/, 'เห็นตัวเองบนจอสด'], [/^cat_townTable$/, 'ชี้จุดติดกล้องบนเมืองจำลอง'], [/^cat_(gableHouse|houseModel)$/, 'ดูจุดติดกล้องบนบ้านจริง'], [/^(tablet|cat_tabletStand|cat_kiosk)$/, 'กดดูภาพบนแท็บเล็ต'], [/^cat_demoPole$|^pole$/, 'เสากล้องสาธิต'], [/^cat_(mascot|giantCam|infinityGate|ringLight)$|^arch$/, 'มุมถ่ายรูป']];
// one big thing people remember and photograph
const MARK = /^(arch|gCam|portal|cat_(lensWall|gableHouse|ribWave|portalNest|ringCanopy|giantCam|mascot|quadTower|crownRing|videoWall4|arcWall|infinityGate|cubeFrame|solarCanopy|barCanopy|giantPhone|townTable|archAlcove|archGate|haloRing|barrelRoof|pergola|neonLive|neonPixels|wallWave|nicheWall))$/;
const NOTICE = i => !/^(cat_edgeLight|platform|laminate|cove)$/.test(i.type);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), pct = v => Math.round(v * 100) + '%';

// ---- looking at the booth ----
function look(items, R) {
  const B = globalThis.boothBounds, cx = (B.minX + B.maxX) / 2, cz = (B.minZ + B.maxZ) / 2, hx = (B.maxX - B.minX) / 2, hz = (B.maxZ - B.minZ) / 2;
  const scene = new THREE.Scene(), keep = [], extra = []; scene.matrixWorldAutoUpdate = false;
  items.forEach((item, n) => {
    const seen = new Set();
    for (const part of item.parts) part.object.traverse(o => {
      if (!o.isMesh || seen.has(o)) return; seen.add(o);
      for (let p = o; p; p = p.parent) if (!p.visible) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m.transparent && !m.alphaTest && (m.opacity < .7 || !m.depthWrite)) return;   // glass and painted light hide nothing
      const e = m.emissive ? Math.max(m.emissive.r, m.emissive.g, m.emissive.b) * (m.emissiveIntensity ?? 1) : 0, name = m.name === 'PIXELS logo' || LOGO.test(item.type);
      const kind = !NOTICE(item) ? 0 : name ? 2 : m.isMeshBasicMaterial || e > .2 ? 1 : 0;
      const flat = new THREE.MeshBasicMaterial({side: THREE.DoubleSide, fog: false, toneMapped: false, alphaMap: null, map: m.alphaTest ? m.map : null, alphaTest: m.alphaTest || 0}); flat.color.setRGB((n + 1) / 255, (kind * 60 + 20) / 255, 0, THREE.LinearSRGBColorSpace);
      if (flat.map) { const r = flat.color.r, g = flat.color.g; flat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `gl_FragColor = vec4(${r.toFixed(6)}, ${g.toFixed(6)}, 0., 1.);`); }; flat.customProgramCacheKey = () => 'score' + r + g; }
      const q = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, flat, 0) : new THREE.Mesh(o.geometry, flat);
      if (o.isInstancedMesh) { q.instanceMatrix = o.instanceMatrix; q.count = o.count; }
      q.matrixAutoUpdate = false; o.updateWorldMatrix(true, false); q.matrixWorld.copy(o.matrixWorld); q.frustumCulled = false; scene.add(q); keep.push(q); if (!kind) extra.push(q);
    });
  });
  const target = new THREE.WebGLRenderTarget(W, H, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false}), cam = new THREE.PerspectiveCamera(FOV, W / H, .1, 60), old = {t: R.getRenderTarget(), c: R.getClearColor(new THREE.Color()), a: R.getClearAlpha(), auto: R.autoClear};
  R.setClearColor(0, 0); R.autoClear = true;
  const shot = () => { const px = new Uint8Array(W * H * 4); R.setRenderTarget(target); R.clear(); R.render(scene, cam); R.readRenderTargetPixels(target, 0, 0, W, H, px); return px; };
  const views = [];
  for (const [name, turn, far, front] of [['ด้านหน้า', 0, 3, 3], ['เฉียงซ้าย', -45, 3.4, 2], ['เฉียงขวา', 45, 3.4, 2], ['ทางซ้าย', -90, 3, 0], ['ทางขวา', 90, 3, 0], ['ด้านหลัง', 180, 3, 0], ['ไกล 9 ม.', 0, 9, 1], ['ไกล เฉียงซ้าย', -50, 9, 0], ['ไกล เฉียงขวา', 50, 9, 0]]) {
    const a = turn * Math.PI / 180, x = Math.sin(a), z = Math.cos(a), d = far + Math.abs(x) * hx + Math.abs(z) * hz; cam.position.set(cx + x * d, EYE, cz + z * d); cam.lookAt(cx, 1.15, cz); cam.updateMatrixWorld();
    const all = shot(); extra.forEach(q => { q.visible = false; }); const free = front ? shot() : null; extra.forEach(q => { q.visible = true; });
    const unit = (H / 2 / Math.tan(FOV / 2 * Math.PI / 180) / d) ** 2;   // pixels per square metre at the middle of the booth
    const v = {name, front, far: far > 5, booth: 0, lit: 0, logo: 0, want: 0, got: 0, items: new Map(), hide: new Map()};
    for (let i = 0; i < all.length; i += 4) {
      const n = all[i], k = Math.round((all[i + 1] - 20) / 60);
      if (n) { v.booth++; v.items.set(n - 1, (v.items.get(n - 1) || 0) + 1); if (k === 1) { v.lit++; if (PRINTED.test(items[n - 1].type)) v.logo += .03; } if (k === 2) v.logo++; }
      if (free && free[i]) { v.want++; if (n === free[i] || Math.round((all[i + 1] - 20) / 60) > 0) v.got++; else if (n) v.hide.set(n - 1, (v.hide.get(n - 1) || 0) + 1); }
    }
    for (const key of ['booth', 'lit', 'logo']) v[key] /= unit; v.unit = unit; views.push(v);
  }
  R.setRenderTarget(old.t); R.setClearColor(old.c, old.a); R.autoClear = old.auto; target.dispose(); for (const q of keep) { q.material.dispose(); q.isInstancedMesh && (q.instanceMatrix = new THREE.InstancedBufferAttribute(new Float32Array(16), 16)); }
  return views;
}

export function measure(editor, R) {
  const items = editor.visibleItems().filter(i => !/^cat_person$/.test(i.type)), views = look(items, R), ways = check(editor), near = views.filter(v => !v.far && v.front), far = views.filter(v => v.far), B = globalThis.boothBounds;
  const mean = (list, f) => list.reduce((s, v) => s + f(v), 0) / list.length, hide = new Map();
  for (const v of near) for (const [n, k] of v.hide) hide.set(n, (hide.get(n) || 0) + k / v.want);
  const marks = items.map((i, n) => ({i, n})).filter(q => MARK.test(q.i.type)).map(q => ({item: q.i, share: Math.max(...near.map(v => (v.items.get(q.n) || 0) / v.unit))})).sort((a, b) => b.share - a.share);
  // how much of the front edge is open: no solid piece between 0.3 and 1.2 m high in the first 0.7 m
  const N = 28, shut = Array(N).fill(false); for (const i of items) { const [x, z, a, y] = i.pose; if (y > 1.2 || y + i.h < .45 || i.w * i.d < .02) continue; const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = (i.w * c + i.d * s) / 2, d = (i.w * s + i.d * c) / 2; if (z + d < B.maxZ - .7 || w > (B.maxX - B.minX) / 2 * .95 && i.h > 1.8) continue; for (let k = 0; k < N; k++) { const u = B.minX + (k + .5) / N * (B.maxX - B.minX); if (Math.abs(u - x) < w) shut[k] = true; } }
  return {items, views, ways, lit: mean(near, v => v.lit), farLit: mean(far, v => v.lit + v.logo), farSize: mean(far, v => v.booth), logo: mean(near, v => v.logo), logoSides: views.filter(v => !v.far && v.logo > .012).length, clear: 1 - clamp([...hide.values()].reduce((a, b) => a + b, 0) / near.length), hide: [...hide].sort((a, b) => b[1] - a[1]).map(([n, k]) => ({item: items[n], share: k / near.length})), marks,
    screens: items.filter(i => SCREEN.test(i.type)), turns: items.filter(i => TURNS.test(i.type)), tries: TRY.filter(([re]) => items.some(i => re.test(i.type))).map(t => t[1]), reach: items.filter(i => CAM.test(i.type) && !i.wall && i.pose[3] > .75 && i.pose[3] < 1.35).length, open: shut.filter(s => !s).length / N};
}

// ---- from numbers to points ----
const ramp = (v, a, b) => clamp((v - a) / (b - a)), m2 = v => v.toFixed(1) + ' ตร.ม.';
export const CRITERIA = [['far', 'เห็นแต่ไกล', 15], ['clear', 'ไม่มีอะไรบังของเด่น', 15], ['light', 'แสงและจอ', 15], ['try', 'ลองเองได้', 15], ['logo', 'โลโก้อ่านชัด', 10], ['move', 'มีอะไรขยับ', 10], ['mark', 'จุดจำและมุมถ่ายรูป', 10], ['enter', 'เดินเข้าง่าย', 10]];
export const GRADES = [[80, 'ดึงดูดมาก', 'gA'], [65, 'ดี', 'gB'], [50, 'พอใช้', 'gC'], [0, 'ควรปรับ', 'gD']];
export const grade = n => GRADES.find(g => n >= g[0]);

const name = i => title(i).replace(/ · \d+$/, '');
export function rate(m) {
  const hands = m.tries.filter(t => t !== 'มุมถ่ายรูป'), photo = m.tries.length > hands.length, big = m.marks[0], worst = m.hide[0], width = m.ways.ways.length ? Math.min(...m.ways.ways.map(w => w.width)) : 0, sides = m.logoSides;
  const P = {
    far: [.5 * ramp(m.farSize, 3, 7.5) + .5 * ramp(m.farLit, .3, 1.6), `มองจากระยะ 9 ม. เห็นตัวบูธ ${m2(m.farSize)} เป็นไฟ จอ และโลโก้ ${m2(m.farLit)}`, m.farSize < 6 ? 'ยกโครงหรือผนังให้สูงใกล้ 2,400 มม. ให้เห็นข้ามหัวคนเดิน' : 'ตัวบูธใหญ่พอแล้ว เพิ่มป้ายไฟหรือจอที่หันหาทางเดิน'],
    clear: [ramp(m.clear, .7, .97), 1 - m.clear < .015 ? 'จอ ไฟ และโลโก้เห็นครบจากด้านหน้าทั้งสามมุม' : `จอ ไฟ และโลโก้ถูกบัง ${pct(1 - m.clear)}` + (worst?.share > .01 ? ` มากสุดคือ${name(worst.item)}` : ''), worst ? `ขยับ${name(worst.item)}ออกจากแนวหน้าจอและโลโก้` : '', worst?.share > .02 ? worst.item.id : ''],
    light: [ramp(m.lit, .15, 1.5), `ยืนหน้าบูธเห็นจอและไฟรวม ${m2(m.lit)}`, 'เพิ่มจอ กล่องไฟ หรือไฟเส้นในแนวสายตา'],
    try: [clamp(hands.length * .3 + Math.min(m.reach, 6) / 6 * .4), [...hands, m.reach ? `กล้องจริงในระยะมือ ${m.reach} ตัว` : ''].filter(Boolean).join(' · ') || 'ยังไม่มีอะไรให้ลูกค้าลอง', 'เพิ่มจุดลองเอง เช่น แท่นมือถือลองแอป กล่องมืดดูภาพกลางคืน หรือแท็บเล็ต'],
    logo: [.6 * ramp(m.logo, .01, .12) + .4 * ramp(sides, 0, 4), sides ? `เห็นโลโก้จาก ${sides} ใน 6 ทิศรอบบูธ` : 'แทบไม่เห็นโลโก้จากทางเดิน', 'ใส่โลโก้ให้ใหญ่ขึ้นบนคานหรือเคาน์เตอร์ หรือเพิ่มด้านข้างที่คนเดินผ่าน'],
    move: [clamp(Math.min(m.screens.length, 2) * .3 + Math.min(m.turns.length, 2) * .25), [m.screens.length ? `จอภาพ ${m.screens.length} จุด` : '', m.turns.length ? `กล้องหรือป้ายที่ขยับเอง ${m.turns.length} จุด` : ''].filter(Boolean).join(' · ') || 'ทุกอย่างอยู่นิ่ง', 'เพิ่มกล้อง PTZ ที่หมุนเอง จอสด หรือป้ายไฟวิ่ง'],
    mark: [.8 * ramp(big?.share || 0, .3, 2.6) + (photo ? .2 : 0), big?.share > .3 ? `จุดเด่นคือ${name(big.item)}` + (photo ? ' และมีมุมถ่ายรูป' : '') : photo ? 'มีมุมถ่ายรูป แต่ยังไม่มีชิ้นใหญ่ให้จำ' : 'ยังไม่มีชิ้นใหญ่ที่คนจำได้', big?.share > .3 ? 'หันชิ้นเด่นหาทางเดินให้เห็นเต็มขึ้น' + (photo ? '' : ' หรือเพิ่มมุมถ่ายรูปกับมาสคอต') : 'เพิ่มชิ้นเด่นหนึ่งชิ้นจากแท็บชิ้นเด่นชุดใหม่' + (photo ? '' : ' หรือมุมถ่ายรูปกับมาสคอต')],
    enter: [.5 * ramp(m.open, .1, .6) + .5 * ramp(width, 550, 1100), `ด้านหน้าเปิดโล่ง ${pct(m.open)}` + (m.ways.ways.length ? ` · ทางเดินแคบสุด ${fmtWay(width)} มม.` : ''), [m.open < .45 ? 'เลื่อนเคาน์เตอร์ไปข้างหนึ่งหรือเข้าด้านในให้ด้านหน้าเปิดกว้างขึ้น' : '', width < 950 ? 'เว้นทางเดินให้กว้างกว่า 950 มม.' : ''].filter(Boolean).join(' และ')]
  };
  const parts = CRITERIA.map(([key, name, max]) => ({key, name, max, got: Math.round(P[key][0] * max), why: P[key][1], tip: P[key][0] < .8 ? P[key][2] : '', at: P[key][0] < .8 ? P[key][3] || '' : ''})), total = parts.reduce((s, p) => s + p.got, 0);
  return {total, parts, errors: m.ways.issues.filter(i => i.level === 'error').length};
}
const fmtWay = w => (Math.round(w / 10) * 10).toLocaleString('en-US');
export const score = (editor, R) => rate(measure(editor, R));
