// The other pop-up booths of the technology floor, only while you walk through the hall ("เดินดู"): they show how our booth reads
// beside the usual neighbours (screen film and cases, power banks, notebooks, gaming gear, phones, repairs, audio, gadgets, SIM cards).
// Made-up stalls with plain words for what they sell: no real brands, no prices. Nine stalls cost six draw calls: every box, tube, lamp,
// pane and headband is an instance, every picture comes from one painted sheet; no lights and no real shadows.
import * as THREE from 'three';

const FONT = '"IBM Plex Sans Thai","Space Grotesk",sans-serif', PI = Math.PI;
function random(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// ---- the painted sheet, 2048 × 2048: where every picture sits (x, y, w, h) ----
const SIGN = k => [0, k * 128, 1024, 128], SMALL = k => [1024 + k % 4 * 256, Math.floor(k / 4) * 160, 256, 160], TALL = k => [1024 + k * 170, 480, 168, 336], WIDE = k => [k % 2 * 1024, 1152 + Math.floor(k / 2) * 448, 1024, 446], POST = k => [1024 + k * 256, 820, 254, 330];
const SIGNS = [['ติดฟิล์ม · เคสมือถือ', '#ffd23c', '#1c1c1c'], ['พาวเวอร์แบงค์ · หัวชาร์จ', '#12a150', '#ffffff'], ['NOTEBOOK & PC', '#1f5fd6', '#ffffff'], ['GAMING GEAR', '#15101f', '#ff4fa3'], ['มือถือ · แท็บเล็ต', '#ffffff', '#e23b3b'], ['ซ่อมมือถือ · เปลี่ยนแบต', '#0f2f57', '#ffffff'], ['หูฟัง · ลำโพง', '#ff7a2f', '#ffffff'], ['SMART GADGET', '#5b3fd1', '#ffffff'], ['ซิม · เน็ตบ้าน', '#e8308a', '#ffffff']];
function sheet() {
  const c = document.createElement('canvas'); c.width = c.height = 2048; const g = c.getContext('2d'), r = random(97), pick = a => a[Math.floor(r() * a.length)];
  const rect = (x, y, w, h, f, q = 0) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, q); g.fill(); }, say = (s, x, y, size, f, at = 'left', weight = 600) => { g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = f; g.textAlign = at; g.textBaseline = 'middle'; g.fillText(s, x, y); };
  const fade = (x, y, w, h, a, b, tilt = .4) => { const s = g.createLinearGradient(x, y, x + w * tilt, y + h); s.addColorStop(0, a); s.addColorStop(1, b); return s; };
  g.fillStyle = '#888'; g.fillRect(0, 0, 2048, 2048);
  SIGNS.forEach(([t, back, ink], k) => { const [x, y, w, h] = SIGN(k); rect(x, y, w, h, back); say(t, x + w / 2, y + h / 2 + 3, 74, ink, 'center'); });
  // screens of notebooks and monitors
  [['#2b6cff', '#9be0ff'], ['#ff7a59', '#ffd9a0'], ['#0b1020', '#6a2bd9'], ['#0e2a2a', '#25c59a'], ['#1d1033', '#ff3d8b'], ['#e9eef5', '#b9c9de'], ['#101418', '#3a4c5e'], ['#ffe7ef', '#ff9dbb'], ['#07182c', '#1fa2ff'], ['#22101a', '#ff8a3c'], ['#f4f4f2', '#d9d6cf'], ['#0d0f1a', '#38f2c8']].forEach(([a, b], k) => {
    const [x, y, w, h] = SMALL(k); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); rect(x, y, w, h, fade(x, y, w, h, a, b, 1)); g.globalAlpha = .35; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? b : '#fff'; g.beginPath(); g.ellipse(x + r() * w, y + h * (.7 + r() * .5), 40 + r() * 90, 20 + r() * 60, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
    if (k % 3 === 2) { rect(x + 14, y + 14, 70, 8, '#ffffffc0', 4); rect(x + 14, y + 28, 44, 8, '#ffffff80', 4); g.strokeStyle = '#ffffffc0'; g.lineWidth = 2; g.beginPath(); g.arc(x + 128, y + 80, 12, 0, 7); g.stroke(); } else for (let i = 0; i < 6; i++) rect(x + 76 + i * 18, y + 146, 12, 9, '#ffffffb0', 3); g.restore();
  });
  // phone faces
  [['#3a7bff', '#d6e7ff'], ['#ff6f91', '#ffe0c2'], ['#111827', '#4b7f9c'], ['#7c5cff', '#f3d1ff'], ['#0f3d3a', '#9ff0d8'], ['#f0efe9', '#d8c7a8']].forEach(([a, b], k) => { const [x, y, w, h] = TALL(k); rect(x, y, w, h, '#0b0c0e'); rect(x + 6, y + 6, w - 12, h - 12, fade(x, y, w, h, a, b), 18); say('10:28', x + w / 2, y + 74, 40, '#ffffffe0', 'center', 500); for (let i = 0; i < 8; i++) rect(x + 22 + i % 4 * 32, y + 216 + Math.floor(i / 4) * 44, 26, 26, '#ffffffb8', 7); });
  // standing posters
  const poster = (k, back, draw) => { const [x, y, w, h] = POST(k); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); rect(x, y, w, h, back); draw(x, y, w, h); g.restore(); };
  poster(0, fade(1024, 820, 254, 330, '#fff3b0', '#ffd23c'), (x, y) => { rect(x + 74, y + 104, 106, 200, '#17181a', 18); rect(x + 80, y + 110, 94, 188, fade(x, y + 110, 94, 188, '#7fb7ff', '#f2f7ff'), 14); rect(x + 98, y + 92, 106, 200, '#ffffff66', 18); say('ฟิล์มกันรอย', x + 127, y + 34, 38, '#1c1c1c', 'center'); say('ติดให้ รอรับได้เลย', x + 127, y + 72, 22, '#4a430f', 'center', 500); });
  poster(1, fade(1280, 820, 254, 330, '#e6fff0', '#7fe0a4'), (x, y) => { rect(x + 84, y + 110, 90, 170, '#0f7a3f', 16); rect(x + 112, y + 98, 34, 14, '#0f7a3f', 4); for (let i = 0; i < 4; i++) rect(x + 96, y + 238 - i * 38, 66, 30, i < 3 ? '#8dffb8' : '#ffffff55', 6); say('ชาร์จเร็ว', x + 127, y + 36, 42, '#0c4a28', 'center'); say('มีหลายความจุให้เลือก', x + 127, y + 74, 19, '#0c4a28', 'center', 500); });
  poster(2, fade(1536, 820, 254, 330, '#10294a', '#2f6fb7'), (x, y) => { say('ซ่อมด่วน', x + 127, y + 38, 44, '#fff', 'center'); ['เปลี่ยนจอ', 'เปลี่ยนแบต', 'ล้างลำโพง', 'กู้ข้อมูล'].forEach((t, i) => { rect(x + 24, y + 82 + i * 58, 206, 46, '#ffffff1f', 10); g.fillStyle = '#63d2ff'; g.beginPath(); g.arc(x + 48, y + 105 + i * 58, 8, 0, 7); g.fill(); say(t, x + 68, y + 106 + i * 58, 26, '#fff', 'left', 500); }); });
  poster(3, fade(1792, 820, 254, 330, '#ffe1cf', '#ff9b62'), (x, y) => { g.lineWidth = 20; g.strokeStyle = '#2a2523'; g.beginPath(); g.arc(x + 127, y + 200, 66, PI, 0); g.stroke(); rect(x + 44, y + 190, 40, 74, '#2a2523', 16); rect(x + 170, y + 190, 40, 74, '#2a2523', 16); say('ลองฟังได้', x + 127, y + 40, 42, '#4a1f0a', 'center'); });
  // stocked walls: phone cases on hooks, boxes on shelves, tools, watches and gadgets
  { const [x, y, w, h] = WIDE(0); rect(x, y, w, h, '#f7f5ef'); const C = ['#ff8fa3', '#8ecae6', '#ffd166', '#a7c957', '#cdb4db', '#264653', '#e9c46a', '#f4a261', '#ffffff', '#2b2d42', '#90e0ef', '#ffafcc']; for (let j = 0; j < 4; j++) for (let i = 0; i < 20; i++) { const u = x + 14 + i * 50.4, v = y + 12 + j * 108; rect(u + 16, v, 8, 10, '#a9a49a'); rect(u, v + 8, 40, 82, pick(C), 9); rect(u + 5, v + 14, 14, 18, '#00000033', 5); if (r() < .4) { g.fillStyle = '#ffffff90'; g.beginPath(); g.arc(u + 21, v + 60, 9, 0, 7); g.fill(); } } }
  const shelves = (k, back, C, tall) => { const [x, y, w, h] = WIDE(k); rect(x, y, w, h, back); for (let j = 0; j < 4; j++) { const base = y + 108 + j * 110; rect(x, base, w, 7, '#ffffff'); rect(x, base - 100, w, 4, '#fff6dc'); for (let u = x + 10; u < x + w - 50;) { const a = 26 + r() * 40, b = tall * (.55 + r() * .45); rect(u, base - b, a, b, pick(C), 3); rect(u + 5, base - b * .7, a - 10, b * .22, '#ffffffa8', 2); u += a + 5; } } };
  shelves(1, '#e9f6ee', ['#12a150', '#ffffff', '#1f2a24', '#9be3b8', '#f2f2ee', '#3b4a42'], 84);
  shelves(2, '#1c1826', ['#ff4fa3', '#38f2c8', '#7c5cff', '#2b2740', '#f2f2f5', '#ff8a3c'], 88);
  shelves(3, '#eee9fb', ['#5b3fd1', '#ffffff', '#c9befa', '#22202c', '#ffb48a', '#8fd3ff'], 84);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---- the stalls. Each is drawn around its own middle, front = +z, and says what a visitor can bump into and where its people stand ----
function stalls() {
  const list = [];
  const stall = (w, d, paint) => {
    const s = {w, d, solid: [], lamp: [], tube: [], glass: [], arc: [], pic: [], block: [], staff: [], guest: []}, r = random(31 + list.length * 77), pick = a => a[Math.floor(r() * a.length)];
    const q = new THREE.Quaternion(), e = new THREE.Euler(), M = (x, y, z, a, b, c, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, ry, 0, 'YXZ')), new THREE.Vector3(a, b, c));
    const box = (x, y, z, a, b, c, color, ry, rx) => s.solid.push([M(x, y, z, a, b, c, ry, rx), color]), lamp = (x, y, z, a, b, c, color, ry) => s.lamp.push([M(x, y, z, a, b, c, ry), color]), tube = (x, y, z, dia, h, color, rx) => s.tube.push([M(x, y, z, dia, h, dia, 0, rx), color]), glass = (x, y, z, a, b, c) => s.glass.push([M(x, y, z, a, b, c), 0xffffff]);
    const pic = (cell, x, y, z, a, b, ry, rx) => s.pic.push([M(x, y, z, a, b, 1, ry, rx), cell]), block = (x, z, a, b, h, y = 0) => s.block.push([x, z, a, b, y, h]);
    const kit = {s, r, pick, box, lamp, tube, glass, pic, block,
      floor(color) { box(0, .02, 0, w, .04, d, color); },
      wall(color, k, h = 2.36) { box(0, h / 2, -d / 2 + .05, w, h, .1, color); block(0, -d / 2 + .05, w, .1, h); pic(SIGN(k), 0, h - .25, -d / 2 + .104, w * .78, w * .78 / 8); pic(SIGN(k), 0, h - .5, -d / 2 - .004, w * .7, w * .7 / 8, PI); lamp(0, h - .02, -d / 2 + .13, w - .1, .02, .03, 0xfff2d8); },
      counter(x, z, a, b, color, top = 0xffffff, line = 0) { box(x, .49, z, a, .9, b, color); box(x, .96, z, a + .06, .04, b + .06, top); if (line) lamp(x, .07, z + b / 2 + .004, a - .04, .02, .01, line); block(x, z, a + .06, b + .06, .98); },
      showcase(x, z, a, b, color, goods, y = .04) { box(x, y + .36, z, a, .72, b, color); glass(x, y + .88, z, a, .32, b); box(x, y + 1.05, z, a + .02, .025, b + .02, 0xdedbd4); lamp(x, y + 1.03, z, a * .9, .012, .03, 0xfff6e4); const along = a > b, n = Math.floor((along ? a : b) / .13); for (let i = 0; i < n; i++) for (const e of [-.11, .11]) { const u = ((i + .5) / n - .5) * ((along ? a : b) - .06), h = .05 + r() * .12; box(x + (along ? u : e), y + .72 + h / 2, z + (along ? e : u), .075, h, .06, pick(goods)); } block(x, z, a, b, y + 1.06); },
      phone(x, y, z, ry = 0, k = 0) { box(x, y + .075, z, .076, .155, .009, 0x141517, ry, -.32); pic(TALL(k % 6), x + Math.sin(ry) * .0052, y + .0768, z + Math.cos(ry) * .0052, .07, .147, ry, -.32); box(x, y + .008, z, .07, .016, .07, 0xcfd2d6, ry); },
      laptop(x, y, z, ry = 0, k = 0, color = 0xb9bdc3) { const c = Math.cos(ry), n = Math.sin(ry), at = (u, v) => [x + u * c + v * n, z - u * n + v * c]; box(x, y + .008, z, .33, .016, .23, color, ry); const [a, b] = at(0, -.145); box(a, y + .115, b, .33, .215, .009, 0x1b1c1f, ry, -.22); const [p, o] = at(0, -.1385); pic(SMALL(k % 12), p, y + .1165, o, .312, .195, ry, -.22); const [i, j] = at(0, -.005); box(i, y + .0168, j, .29, .002, .1, 0x3a3c41, ry); },
      monitor(x, y, z, ry = 0, k = 0, a = .6) { const n = Math.sin(ry), c = Math.cos(ry), b = a * .6; box(x, y + .13 + b / 2, z, a, b, .03, 0x131417, ry); pic(SMALL(k % 12), x + n * .0165, y + .13 + b / 2, z + c * .0165, a - .024, b - .024, ry); box(x - n * .04, y + .1, z - c * .04, .04, .2, .03, 0x131417, ry); box(x - n * .02, y + .006, z - c * .02, .22, .012, .16, 0x131417, ry); },
      phones(x, y, z, a, n, ry = 0) { for (let i = 0; i < n; i++) kit.phone(x + ((i + .5) / n - .5) * a, y, z, ry, i + Math.floor(r() * 6)); },
      headset(x, y, z, color) { box(x, y + .12, z, .02, .24, .02, 0xd8d4cc); box(x, y + .006, z, .11, .012, .11, 0xd8d4cc); s.arc.push([M(x, y + .2, z, .16, .19, .2), color]); for (const e of [-1, 1]) box(x + e * .078, y + .185, z, .036, .085, .066, color); },
      poster(k, x, z, ry = 0) { box(x, 1.0, z, .82, 1.92, .05, 0x2b2c2f, ry); pic(POST(k), x + Math.sin(ry) * .027, 1.36, z + Math.cos(ry) * .027, .78, 1.013, ry); lamp(x + Math.sin(ry) * .027, .45, z + Math.cos(ry) * .027, .78, .7, .004, 0xf3f1ec, ry); box(x, .02, z, .82, .04, .34, 0x2b2c2f, ry); block(x, z, Math.abs(Math.cos(ry)) * .82 + .1, Math.abs(Math.sin(ry)) * .82 + .1, 1.96); }};
    // a kiosk in the middle of the aisle: glass counters on four sides under a lit fascia
    kit.kiosk = (color, k, goods, line) => {
      const t = .46, W = w - .1, D = d - .1; kit.showcase(0, D / 2 - t / 2, W, t, color, goods, 0); kit.showcase(-W / 2 + t / 2, -.02, t, D - 2 * t - .04, color, goods, 0); kit.showcase(W / 2 - t / 2, -.02, t, D - 2 * t - .04, color, goods, 0); kit.showcase(-.38, -D / 2 + t / 2, W - .76, t, color, goods, 0);
      for (const x of [-1, 1]) for (const z of [-1, 1]) box(x * (W / 2 - .04), 1.7, z * (D / 2 - .04), .05, 1.28, .05, 0xe6e3dc);
      for (const z of [-1, 1]) { box(0, 2.17, z * (D / 2 - .03), W, .34, .06, color); pic(SIGN(k), 0, 2.17, z * (D / 2 + .002), Math.min(W - .1, 2.4), Math.min(W - .1, 2.4) / 8, z > 0 ? 0 : PI); lamp(0, 1.99, z * (D / 2 - .03), W, .014, .05, line); }
      for (const x of [-1, 1]) { box(x * (W / 2 - .03), 2.17, 0, .06, .34, D - .12, color); pic(SIGN(k), x * (W / 2 + .002), 2.17, 0, D - .2, (D - .2) / 8, x * PI / 2); lamp(x * (W / 2 - .03), 1.99, 0, .05, .014, D - .12, line); }
      s.staff.push([.1, -.12, r() < .5 ? 0 : .4]);
    };
    paint(kit); list.push(s);
  };
  // 0 screen film and phone cases
  stall(2.6, 2.3, k => { k.kiosk(0xffd23c, 0, [0xff8fa3, 0x8ecae6, 0xffd166, 0x264653, 0xffffff, 0xcdb4db], 0xfff0b8); const {box, pic} = k; box(0, 1.62, 0, .9, 1.04, .06, 0xf7f5ef); pic(WIDE(0), 0, 1.62, .032, .88, .96); pic(WIDE(0), 0, 1.62, -.032, .88, .96, PI); box(0, .55, 0, .1, 1.1, .06, 0xd9d5cc); k.phones(.2, 1.075, .82, 1.5, 5); k.s.staff[0] = [-.55, .3, 0]; k.s.guest.push([.5, 1.72, PI]); });
  // 1 power banks and chargers
  stall(3, 2.6, k => { const {box, lamp, pic, block, tube} = k; k.floor(0xe9ece6); k.wall(0x12a150, 1); pic(WIDE(1), .32, 1.18, -1.194, 2.16, .94); box(.32, .34, -1.05, 2.2, .68, .3, 0xffffff); block(.32, -1.05, 2.2, .3, .7); k.poster(1, -1.12, -.92, .25);
    for (const x of [-.7, .55]) { tube(x, .45, .55, .82, .9, 0xffffff); tube(x, .915, .55, .86, .03, 0x12a150); block(x, .55, .74, .74, .93); for (let i = 0; i < 9; i++) { const a = i * .7, q = i ? .28 : 0; box(x + Math.cos(a) * q, i ? .985 : 1.06, .55 + Math.sin(a) * q, .07, i ? .11 : .26, i ? .025 : .13, k.pick([0x1f2a24, 0xffffff, 0x9be3b8, 0x3b4a42, 0x12a150]), -a); if (i) lamp(x + Math.cos(a) * q, 1.036, .55 + Math.sin(a) * q, .03, .006, .027, 0x8dffb8, -a); } }
    k.s.staff.push([.0, -.35, .1]); k.s.guest.push([-.05, 1.25, PI + .5]); });
  // 2 notebooks and computers
  stall(3.6, 3, k => { const {box, block} = k; k.floor(0xd9dde3); k.wall(0xeef2f8, 2); for (const x of [-1.15, 0, 1.15]) k.monitor(x, 1.0, -1.28, 0, Math.round(x * 3) + 5, 1.02);
    box(0, .92, -1.2, 3.4, .05, .5, 0xffffff); for (const x of [-1.6, 0, 1.6]) box(x, .46, -1.2, .05, .9, .46, 0xc9ced6); block(0, -1.2, 3.4, .5, .95);
    for (const x of [-.98, .98]) { box(x, .86, .35, .74, .05, 1.8, 0xffffff); for (const z of [-.45, 1.15]) box(x, .42, z, .6, .84, .05, 0x1f5fd6); block(x, .35, .74, 1.8, .89); for (let i = 0; i < 4; i++) k.laptop(x, .885, -.32 + i * .45, x < 0 ? PI / 2 : -PI / 2, i + (x < 0 ? 0 : 5), i % 2 ? 0xb9bdc3 : 0x3a3d43); }
    k.s.staff.push([.1, -.55, .2]); k.s.guest.push([-.2, .5, -PI / 2], [1.72, .7, -PI / 2]); });
  // 3 gaming gear
  stall(3, 2.8, k => { const {box, lamp, pic, block, tube} = k; k.floor(0x17151d); k.wall(0x15101f, 3); pic(WIDE(2), -.72, 1.32, -1.294, 1.4, .72); for (const [x, c] of [[-1.47, 0xff3d8b], [1.47, 0x38f2c8]]) lamp(x, 1.2, -1.28, .025, 2.2, .025, c); lamp(0, .05, 1.396, 2.9, .02, .01, 0xff3d8b);
    box(.72, .74, -1.0, 1.4, .05, .56, 0x24212e); for (const x of [.08, 1.36]) box(x, .37, -1.0, .05, .74, .5, 0x24212e); block(.72, -1.0, 1.4, .56, .77); k.monitor(.4, .765, -1.1, .22, 2, .62); k.monitor(1.04, .765, -1.1, -.22, 4, .62); box(.7, .777, -.84, .42, .02, .14, 0x101014); lamp(.7, .789, -.84, .4, .004, .12, 0x7c5cff); lamp(.72, .712, -.715, 1.36, .012, .01, 0x38f2c8);
    box(.7, .46, -.36, .5, .1, .5, 0x1c1a22, 0); box(.7, .86, -.14, .48, .78, .1, 0x1c1a22, 0, .12); for (const e of [-.16, .16]) box(.7 + e, .86, -.09, .05, .76, .02, 0xff3d8b, 0, .12); tube(.7, .24, -.36, .07, .36, 0x33323a); tube(.7, .05, -.36, .58, .03, 0x33323a); block(.7, -.3, .5, .56, 1.2);
    k.counter(-.6, .85, 1.5, .5, 0x1d1a27, 0x2d2938, 0xff3d8b); for (let i = 0; i < 3; i++) k.headset(-1.1 + i * .3, .98, .85, [0xf2f2f5, 0xff4fa3, 0x26242e][i]); box(-.1, .995, .86, .36, .025, .13, 0x101014, .1); lamp(-.1, 1.009, .86, .34, .004, .11, 0x38f2c8, .1); k.s.staff.push([-.6, .2, 0]); k.s.guest.push([.55, 1.1, PI + .3]); });
  // 4 phones and tablets
  stall(3.4, 2.8, k => { const {box, lamp, block, pic} = k; k.floor(0xf0eeea); k.wall(0xffffff, 4); box(1.02, 1.12, -1.28, .84, 1.5, .03, 0xe23b3b); pic(TALL(0), 1.02, 1.12, -1.262, .6, 1.2); box(-1.02, 1.12, -1.28, .84, 1.5, .03, 0x2a2c30); pic(TALL(3), -1.02, 1.12, -1.262, .6, 1.2); pic(TALL(1), 0, 1.12, -1.294, .72, 1.44);
    for (const [x, z, a, b] of [[-.85, .3, .62, 1.6], [.85, .3, .62, 1.6]]) { box(x, .45, z, a - .1, .86, b - .1, 0xf7f5f1); box(x, .91, z, a, .05, b, 0xc89f6c); lamp(x, .05, z, a - .08, .02, b - .08, 0xffd9d9); block(x, z, a, b, .94); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) k.phone(x + e * .16, .935, z - .55 + i * .37, e * PI / 2, i * 2 + (e > 0 ? 1 : 0)); }
    k.s.staff.push([0, -.55, 0]); k.s.guest.push([1.45, .5, -PI / 2], [-.1, .75, PI / 2]); });
  // 5 repairs
  stall(2.6, 2.4, k => { const {box, lamp, glass, block, pic} = k; k.floor(0xcfd5dc); k.wall(0x0f2f57, 5); pic(POST(2), .82, 1.18, -1.094, .74, .96); box(-.42, 1.18, -1.09, 1.5, .96, .02, 0x24446f); for (let i = 0; i < 26; i++) box(-1.08 + i % 13 * .11, 1.4 - Math.floor(i / 13) * .42, -1.07, .02 + k.r() * .03, .14 + k.r() * .16, .02, k.pick([0xffb347, 0xdfe5ec, 0x63d2ff, 0xe05656]));
    k.counter(0, .72, 2.4, .56, 0x16406f, 0xf4f6f8, 0x63d2ff); glass(-.55, 1.2, .96, 1.2, .44, .02); box(-.55, 1.0, .66, .5, .02, .34, 0x2f7f6b); for (let i = 0; i < 5; i++) box(-.72 + i * .085, 1.02, .66 + k.r() * .1, .07, .012, .14, k.pick([0x141517, 0xc9ced6, 0x2f6fb7]), k.r()); box(-.95, 1.2, .6, .015, .44, .015, 0xdfe5ec); lamp(-.82, 1.42, .66, .26, .02, .07, 0xffffff); k.phones(.7, .98, .82, .7, 3); k.s.staff.push([-.5, .12, 0]); k.s.guest.push([-.35, 1.45, PI]); });
  // 6 headphones and speakers
  stall(2.8, 2.4, k => { const {box, tube, block, lamp} = k; k.floor(0xe8ddd2); k.wall(0xff7a2f, 6); for (const y of [.75, 1.15, 1.55]) { box(.45, y, -1.0, 1.7, .03, .26, 0xffffff); lamp(.45, y - .02, -.89, 1.66, .008, .012, 0xfff0d8); for (let i = 0; i < 5; i++) if (y > 1) k.headset(-.2 + i * .33, y + .015, -1.0, k.pick([0x2a2523, 0xf4f1ea, 0xff7a2f, 0x9fb4c0])); else tube(-.2 + i * .33, y + .12, -1.0, .13, .21, k.pick([0x2a2523, 0x5d6d75, 0xff7a2f])); } block(.45, -1.0, 1.7, .26, 1.8); k.poster(3, -.95, -.86, .2);
    k.counter(0, .62, 1.9, .5, 0xf6f1ea, 0xc89f6c, 0xff7a2f); for (let i = 0; i < 4; i++) k.headset(-.7 + i * .3, .98, .62, k.pick([0x2a2523, 0xf4f1ea, 0xff7a2f])); for (const x of [.5, .74]) tube(x, 1.1, .62, .16, .24, 0x2a2523); k.s.staff.push([.2, -.02, 0]); k.s.guest.push([-.4, 1.35, PI]); });
  // 7 gadgets: watches, robot vacuums, small fans
  stall(3, 2.6, k => { const {box, tube, pic, lamp, block} = k; k.floor(0xe4e0f3); k.wall(0x5b3fd1, 7); pic(WIDE(3), 0, 1.2, -1.194, 2.3, 1.0); for (const [x, z, h] of [[-.95, .3, .62], [-.25, .62, .45], [.55, .3, .8]]) { box(x, h / 2 + .04, z, .6, h, .6, 0xffffff); lamp(x, h + .03, z + .301, .58, .012, .006, 0x9d85ff); block(x, z, .6, .6, h + .04); }
    tube(-.25, .53, .62, .36, .085, 0xf7f7f7); tube(-.25, .578, .62, .1, .02, 0x2a2b30); tube(-.95, .705, .3, .34, .085, 0x2a2b30); tube(-.95, .752, .3, .1, .02, 0x9d85ff); for (let i = 0; i < 3; i++) { box(.36 + i * .19, .9, .3, .05, .12, .05, 0xd8d4e6); box(.36 + i * .19, .965, .33, .05, .06, .014, 0x17181b, 0, -.4); }
    k.counter(1.05, .98, .8, .42, 0x4a33b0, 0xffffff, 0x9d85ff); k.phones(1.05, .98, 1.0, .6, 2); k.s.staff.push([1.1, .48, .1]); k.s.guest.push([-.55, 1.35, PI + .3]); });
  // 8 SIM cards and home internet
  stall(2.2, 2, k => { const {box, pic, lamp} = k; k.floor(0xfbe3ef); k.counter(0, .35, 1.6, .5, 0xe8308a, 0xffffff, 0xff9dcf); pic(SIGN(8), 0, .62, .604, 1.5, .1875); k.wall(0xe8308a, 8, 2.1); box(-.62, .995, .35, .3, .03, .22, 0xffffff); for (let i = 0; i < 6; i++) box(-.72 + i % 3 * .1, 1.015, .29 + Math.floor(i / 3) * .1, .07, .012, .05, k.pick([0xffd166, 0x8ecae6, 0xffffff])); box(.42, 1.03, .3, .2, .1, .13, 0xf4f4f4); for (const e of [-.07, .07]) box(.42 + e, 1.16, .25, .012, .2, .012, 0xf4f4f4); lamp(.42, 1.03, .367, .1, .008, .004, 0x5bff9a); pic(TALL(1), -.5, 1.2, -.894, .5, 1.0); pic(TALL(4), .5, 1.2, -.894, .5, 1.0); k.s.staff.push([0, -.25, 0]); });
  return list;
}

export function createNeighbors({hall, posts, mobile = false}) {
  const group = new THREE.Group(); group.name = 'Neighbour booths'; group.visible = false;
  const LIST = stalls(), map = sheet(), std = (rough, more) => new THREE.MeshStandardMaterial({color: 0xffffff, roughness: rough, envMapIntensity: .7, emissive: 0x2b2824, ...more});
  const half = new THREE.TorusGeometry(.5, .055, 8, 24, PI); half.scale(1, 1, .5);
  const KIND = {solid: [new THREE.BoxGeometry(), std(.6)], tube: [new THREE.CylinderGeometry(.5, .5, 1, 28), std(.5)], lamp: [new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({color: 0xffffff})], arc: [half, std(.5)], glass: [new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({color: 0xe6f0f2, transparent: true, opacity: .16, depthWrite: false})]};
  const face = new THREE.MeshBasicMaterial({map}); face.color.setScalar(1.06);
  document.fonts?.load(`600 74px "IBM Plex Sans Thai"`, 'กข').then(() => { const t = sheet(); map.image = t.image; map.needsUpdate = true; }).catch(() => {});   // the sign font may arrive later
  const soft = document.createElement('canvas'); soft.width = soft.height = 128; { const g = soft.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(38,33,28,.62)'; g.fillRect(20, 20, 88, 88); }
  const shadeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), shadeMat = new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(soft), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3});
  let placed = [], solids = [], boxes = [], people = [], known = '', rev = 0;

  // where they stand: in line with our booth on both sides, and across the aisle, facing us
  function slots(b) {
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2, X = ((b.maxX - b.minX) / 2 + .45) * 1.32 + 1.7, Z = ((b.maxZ - b.minZ) / 2 + .45) * 1.32 + 1.7, out = [], used = [];
    const round = posts().map(s => { let x = 0, z = 0; for (const p of s.pts) { x += p[0] / s.pts.length; z += p[1] / s.pts.length; } return [x, z, Math.max(...s.pts.map(p => Math.hypot(p[0] - x, p[1] - z)))]; });
    const free = (x, z, w, d) => Math.hypot(Math.max(0, b.minX - x - w / 2, x - w / 2 - b.maxX), Math.max(0, b.minZ - z - d / 2, z - d / 2 - b.maxZ)) > 1.8 && x - w / 2 > hall.minX + 1.7 && x + w / 2 < hall.maxX - 1.7 && z - d / 2 > hall.minZ + 1.7 && z + d / 2 < hall.maxZ - 1.7 && round.every(([p, q, r]) => Math.hypot(Math.max(0, Math.abs(p - x) - w / 2), Math.max(0, Math.abs(q - z) - d / 2)) > r + .25) && used.every(u => Math.abs(u.x - x) > (u.w + w) / 2 + .9 || Math.abs(u.z - z) > (u.d + d) / 2 + .9);
    const add = (k, x, z, turn, slide) => { const s = LIST[k]; for (const o of [0, .6, 1.2, 1.8, 2.4]) if (free(x + o * slide, z, s.w, s.d)) { const u = {k, x: x + o * slide, z, turn, w: s.w, d: s.d}; used.push(u); out.push(u); return u; } return null; };
    const line = (list, side) => { let edge = side < 0 ? cx - X - .3 : cx + X + .3; for (const k of list) { const s = LIST[k], u = add(k, edge + side * s.w / 2, b.maxZ - s.d / 2, 0, side); if (!u) continue; edge = u.x + side * (s.w / 2 + 1.7); } };
    line([0, 3], -1); line([1, 2], 1);
    const z = cz + Z + 2.2; let x = cx - 7.6; for (const k of mobile ? [4, 6] : [5, 4, 6, 7]) { const s = LIST[k], u = add(k, x + s.w / 2, z + s.d / 2, PI, .5); x = (u ? u.x + s.w / 2 : x + s.w) + 1.5; }
    if (!mobile) add(8, cx - X - 2.4, cz - Z - 1.9, .0, -.5);
    return out;
  }
  function fit(b) {
    const key = JSON.stringify(b); if (key === known) return false; known = key; rev++; placed = slots(b); solids = []; boxes = []; people = [];
    for (const m of [...group.children]) { group.remove(m); m.isInstancedMesh && m.dispose(); if (m.userData.own) m.geometry.dispose(); }
    const all = {solid: [], tube: [], lamp: [], arc: [], glass: [], shade: []}, P = [], U = [], tint = new THREE.Color(), v = new THREE.Vector3(), at = new THREE.Matrix4(), m = new THREE.Matrix4();
    for (const u of placed) {
      const s = LIST[u.k], c = Math.cos(u.turn), n = Math.sin(u.turn), spot = (x, z) => [u.x + x * c + z * n, u.z - x * n + z * c]; at.makeRotationY(u.turn).setPosition(u.x, 0, u.z);
      for (const kind of Object.keys(KIND)) for (const [q, color] of s[kind]) all[kind].push([new THREE.Matrix4().multiplyMatrices(at, q), color]);
      for (const [q, cell] of s.pic) { m.multiplyMatrices(at, q); const uv = [(cell[0] + 1) / 2048, 1 - (cell[1] + cell[3] - 1) / 2048, (cell[0] + cell[2] - 1) / 2048, 1 - (cell[1] + 1) / 2048]; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { v.set(i / 2, j / 2, 0).applyMatrix4(m); P.push(v.x, v.y, v.z); U.push(uv[i < 0 ? 0 : 2], uv[j < 0 ? 1 : 3]); } }
      all.shade.push([new THREE.Matrix4().makeScale(u.w * 1.46, 1, u.d * 1.46).setPosition(u.x, .0045, u.z), 0xffffff]);
      s.block.forEach(([x, z, a, d, y0, h], i) => solids.push({id: `stall ${u.k}/${i}`, big: true, y0, y1: h, pts: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([e, f]) => spot(x + e * a / 2, z + f * d / 2))}));
      boxes.push({x0: u.x - u.w / 2, x1: u.x + u.w / 2, z0: u.z - u.d / 2, z1: u.z + u.d / 2});
      for (const [x, z, a] of [...s.staff, ...(mobile ? [] : s.guest)]) { const [p, q] = spot(x, z); people.push({x: p, z: q, a: a + u.turn}); }
    }
    for (const [kind, list] of Object.entries(all)) {
      if (!list.length) continue; const [geo, mat] = KIND[kind] || [shadeGeo, shadeMat], o = new THREE.InstancedMesh(geo, mat, list.length); o.name = 'stalls ' + kind;
      list.forEach(([q, color], i) => { o.setMatrixAt(i, q); o.setColorAt(i, tint.set(color)); }); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; if (kind === 'shade') o.renderOrder = -1; group.add(o);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const o = new THREE.Mesh(geo, face); o.name = 'stalls pictures'; o.userData.own = true; o.frustumCulled = false; group.add(o);
    group.traverse(o => o.layers.set(0)); for (const o of group.children) if (/solid|tube|lamp|pictures/.test(o.name)) o.layers.enable(1);   // seen in the floor's mirror too
    return true;
  }
  return {group, fit, get on() { return group.visible; }, show(on) { group.visible = on; }, solids: () => group.visible ? solids : [], boxes: () => group.visible ? boxes : [], people: () => people, get placed() { return placed; }, get rev() { return rev; }};
}
