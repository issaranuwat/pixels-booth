// Dimension lines over the 3D view and the two-point tape measure. Drawn as crisp SVG on top of the picture: numbers keep
// one readable size at any zoom, and labels move apart instead of covering each other.
import * as THREE from 'three';
import {dimensions, levels, title, booth, fmt, mm, isTV} from './sizes.js';

const NS = 'http://www.w3.org/2000/svg', V = (x, y, z) => new THREE.Vector3(x, y, z);
const TYPES = /^(screen|panel|panelLight|header|tvC|tvD[12]|slatC|slatF|logoF|videoFrame|gCam|badge[0-2]|gSpot|liveTV|front|large|stand[0-2]|heroStand)$/;
export const hasRuler = i => i.copy || i.type !== 'laminate' && (['โครงสร้าง', 'เฟอร์นิเจอร์'].includes(i.group) || TYPES.test(i.type));
const top = i => fmt(levels(i)[1]);
function caption(i) {
  const c = globalThis.boothCurve;
  switch (i.type) {
    case 'platform': return 'พื้นที่เช่า ' + fmt(booth().W) + ' × ' + fmt(booth().D) + ' · เว้นขอบข้างละ 100';
    case 'cart': return 'ท็อปสูง ' + top(i) + ' จากพื้นห้าง · ล้อ 75';
    case 'oldCtr': return 'ของเดิมบูธ 6×3 · ท็อปสูง ' + top(i) + ' จากพื้นห้าง';
    case 'curve': return 'รัศมีมุม ' + fmt(c?.r || 0) + ' · หนา ' + fmt(c?.t || 0) + ' · ขอบบนสูง ' + top(i) + ' จากพื้นห้าง';
    case 'back': case 'side': return 'หนา ' + fmt(globalThis.boothWalls?.t || .08) + ' · ขอบบนสูง ' + top(i) + ' จากพื้นห้าง';
    case 'stool1': case 'stool2': return 'สูงเบาะ 650–700';
    case 'gCam': return 'กล้องจำลองขยาย ×1.6';
  }
  if (isTV(i)) return '55 นิ้ว · กึ่งกลางสูง ' + fmt((levels(i)[0] + levels(i)[1]) / 2) + ' จากพื้นห้าง';
  if (levels(i)[0] > .06) return 'ขอบล่างสูง ' + fmt(levels(i)[0]) + ' · ขอบบน ' + top(i) + ' จากพื้นห้าง';
  return levels(i)[1] > .3 ? 'สูง ' + top(i) + ' จากพื้นห้าง' : '';
}

export function createDims({editor, camera, canvas}) {
  const svg = document.createElementNS(NS, 'svg'); svg.id = 'dims'; svg.setAttribute('aria-hidden', 'true'); document.body.append(svg);
  const on = new Set(), ctx = document.createElement('canvas').getContext('2d'), widths = new Map();
  let shapes = [], pool = [], used = 0, blocks = [], blocksAt = -1e9;
  const measure = {active: false, a: null, b: null};

  const node = (tag, set, text) => {
    let n = pool[used]; if (!n || n.tagName !== tag) { n = document.createElementNS(NS, tag); if (pool[used]) { pool[used].replaceWith(n); } else svg.append(n); pool[used] = n; }
    used++; for (const [k, v] of Object.entries(set)) n.setAttribute(k, v); if (text != null && n.textContent !== text) n.textContent = text; n.style.display = ''; return n;
  };
  const width = (t, font) => { const k = font + t; if (!widths.has(k)) { ctx.font = font; widths.set(k, ctx.measureText(t).width); } return widths.get(k); };

  // lines and labels of one piece, in the piece's own directions
  function build(i) {
    const [w, d, h] = dimensions(i), [y0] = levels(i), [x, z, a] = i.pose, c = Math.cos(a), s = Math.sin(a), P = (u, y, q) => V(x + u * c + q * s, y, z - u * s + q * c);
    const name = title(i).replace(/ · \d+$/, ''), out = {i, name, lines: [], card: null};
    if (i.type === 'cove') return null;
    if (Math.max(w, d, h) < .45) { out.card = {at: P(0, y0 + h + .05, 0), text: name + ' ' + [w, d, h].map(fmt).join(' × '), sub: caption(i)}; return out; }
    const o = .08, line = (A, B, v) => { if (v > .012) out.lines.push({a: A, b: B, text: fmt(v)}); };
    const low = y0 + .004, wall = d < .12 && y0 > .06;   // hung on a wall: width under the piece, height beside it
    if (wall) { line(P(-w / 2, low - o, d / 2), P(w / 2, low - o, d / 2), w); line(P(w / 2 + o, y0, d / 2), P(w / 2 + o, y0 + h, d / 2), h); }
    else { line(P(-w / 2, low, d / 2 + o), P(w / 2, low, d / 2 + o), w); line(P(w / 2 + o, low, -d / 2), P(w / 2 + o, low, d / 2), d); if (h > .012) line(P(w / 2 + o, y0, d / 2 + o), P(w / 2 + o, y0 + h, d / 2 + o), h); }
    out.card = {at: P(0, y0 + h + .1, 0), text: name, sub: caption(i)};
    return out;
  }
  const items = () => editor()?.visibleItems() || [];
  function refresh() { shapes = items().filter(i => on.has(i.id) && hasRuler(i)).map(build).filter(Boolean); if (!shapes.length && !measure.a) clear(); }
  function clear() { for (const n of pool) n.style.display = 'none'; }

  function draw(cam = camera(), tapeOnly = false) {
    if (!(shapes.length && !tapeOnly) && !measure.a) return;
    used = 0; const W = innerWidth, H = innerHeight, now = performance.now();
    if (now - blocksAt > 400) { blocksAt = now; blocks = [...document.querySelectorAll('.top h1,.corner,#plan:not([hidden]),#layers.on,#bar,#measureBar:not([hidden]),#tools,#editHead,#inspector:not([hidden])')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.height).map(r => [r.left, r.top, r.right, r.bottom]); }
    const view = cam.matrixWorldInverse, depth = p => -V(p.x, p.y, p.z).applyMatrix4(view).z, near = cam.near + .02;
    const px = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };
    const seg = (a, b) => {   // cut the part behind the camera
      let da = cam.isOrthographicCamera ? 1 : depth(a), db = cam.isOrthographicCamera ? 1 : depth(b); if (da < near && db < near) return null;
      if (da < near) a = a.clone().lerp(b, (near - da) / (db - da)); else if (db < near) b = b.clone().lerp(a, (near - db) / (da - db)); return [px(a), px(b)];
    };
    const small = W < 600, brief = small && shapes.length > 3, labels = [], stroke = (x1, y1, x2, y2, color, extra = {}) => node('line', {x1, y1, x2, y2, stroke: color, 'stroke-width': 1.75, 'stroke-dasharray': extra.dash || '', 'stroke-linecap': 'round'});
    const tape = (l, color) => {
      const s = seg(l.a, l.b); if (!s) return; const [a, b] = s, L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 3) return;
      const nx = -(b[1] - a[1]) / L * 5, ny = (b[0] - a[0]) / L * 5;
      stroke(a[0], a[1], b[0], b[1], color); stroke(a[0] - nx, a[1] - ny, a[0] + nx, a[1] + ny, color); stroke(b[0] - nx, b[1] - ny, b[0] + nx, b[1] + ny, color);
      labels.push({x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, text: l.text, rank: l.rank ?? (L < 22 ? 3 : 1), anchor: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]});
    };
    if (!tapeOnly) for (const s of shapes) {
      const seen = s.card && (cam.isOrthographicCamera || depth(s.card.at) > near), size = dimensions(s.i);
      if (brief && s.i.type !== 'platform') {   // phone with many pieces on: one tag a piece, name and size together
        if (seen) { const mid = s.card.at.clone(); mid.y -= size[2] / 2 + .1; const [x, y] = px(mid); labels.push({x, y, text: s.name, sub: size.map(fmt).join(' × '), rank: 2 - Math.min(.9, Math.max(...size) / 4), card: true, pin: [x, y]}); }
        continue;
      }
      for (const l of s.lines) tape(l, '#19d3d6');
      if (seen) { const [x, y] = px(s.card.at); labels.push({x, y, text: s.card.text, sub: small && shapes.length > 2 ? '' : s.card.sub, rank: 2, card: true}); }
    }
    if (measure.a) {
      const dot = p => { if (!cam.isOrthographicCamera && depth(p) < near) return; const [x, y] = px(p); node('circle', {cx: x, cy: y, r: 6, fill: '#fc3a60', stroke: '#fff', 'stroke-width': 2}); };
      if (measure.b) { tape({a: measure.a, b: measure.b, text: fmt(measure.a.distanceTo(measure.b)) + ' มม.', rank: 0}, '#fc3a60'); dot(measure.b); } dot(measure.a);
    }
    // place the labels: most important first, each takes the nearest free spot
    const taken = blocks.slice(), F = 13, font = `600 ${F}px "IBM Plex Sans Thai",sans-serif`, font2 = '400 12px "IBM Plex Sans Thai",sans-serif';
    for (const l of labels.sort((a, b) => a.rank - b.rank)) {
      if (l.x < -40 || l.x > W + 40 || l.y < -40 || l.y > H + 40) continue;
      const w = Math.min(W - 12, Math.max(width(l.text, font), l.sub ? width(l.sub, font2) : 0) + 14), h = l.sub ? 38 : 22;
      let spot = null;
      for (const [dx, dy] of [[0, 0], [0, -1], [0, 1], [1, 0], [-1, 0], [0, -2], [0, 2], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -3], [0, 3], [0, -4]]) {
        const x = Math.min(W - w - 4, Math.max(4, l.x - w / 2 + dx * (w / 2 + 14))), y = Math.min(H - h - 4, Math.max(4, l.y - h / 2 + dy * (h + 3))), r = [x, y, x + w, y + h];
        if (taken.every(t => r[2] + 2 < t[0] || t[2] + 2 < r[0] || r[3] + 2 < t[1] || t[3] + 2 < r[1])) { spot = r; break; }
      }
      if (!spot) { if (l.rank) continue; const x = Math.min(W - w - 4, Math.max(4, l.x - w / 2)); spot = [x, l.y - h / 2, x + w, l.y + h / 2]; }
      taken.push(spot); l.spot = spot; l.w = w; l.h = h;
    }
    for (const l of labels) if (l.spot && l.pin) { const spot = l.spot; stroke(l.pin[0], l.pin[1], Math.min(spot[2], Math.max(spot[0], l.pin[0])), Math.min(spot[3], Math.max(spot[1], l.pin[1])), '#19d3d6'); node('circle', {cx: l.pin[0], cy: l.pin[1], r: 3, fill: '#19d3d6', stroke: '#06272a', 'stroke-width': 1}); }
    for (const l of labels) if (l.spot) {   // tags on top of every line
      const {spot, w, h} = l;
      node('rect', {x: spot[0], y: spot[1], width: w, height: h, rx: 7, fill: l.rank === 0 ? '#b3163c' : l.card ? '#0b4a4c' : '#007a7c', 'fill-opacity': .95, stroke: '#ffffff40'});
      node('text', {x: spot[0] + w / 2, y: spot[1] + (l.sub ? 15 : 15.5), 'text-anchor': 'middle', fill: '#fff', style: 'font:' + font}, l.text);
      if (l.sub) node('text', {x: spot[0] + w / 2, y: spot[1] + 31, 'text-anchor': 'middle', fill: '#c9f3ef', style: 'font:' + font2}, l.sub);
    }
    for (let k = used; k < pool.length; k++) pool[k].style.display = 'none';
  }

  // ---- two-point measuring ----
  const bar = document.querySelector('#measureBar'), out = bar.querySelector('output'); let down = null;
  const say = () => {
    if (!measure.a) out.textContent = 'แตะจุดแรกบนโมเดล'; else if (!measure.b) out.textContent = 'แตะจุดที่สอง';
    else { const d = measure.b.clone().sub(measure.a), q = v => fmt(Math.abs(v)); out.textContent = 'ระยะ ' + fmt(d.length()) + ' มม.  ·  กว้าง ' + q(d.x) + '  ลึก ' + q(d.z) + '  สูง ' + q(d.y); }
    bar.querySelector('#measureAgain').hidden = !measure.a;
  };
  function startMeasure() { Object.assign(measure, {active: true, a: null, b: null}); bar.hidden = false; canvas.classList.add('measuring'); blocksAt = -1e9; say(); refreshSoon(); }
  function stopMeasure() { if (!measure.active) return; Object.assign(measure, {active: false, a: null, b: null}); bar.hidden = true; canvas.classList.remove('measuring'); used = 0; clear(); refresh(); refreshSoon(); }
  let redraw = () => {}; const refreshSoon = () => redraw();
  bar.querySelector('#measureAgain').onclick = () => { measure.a = measure.b = null; clear(); say(); refreshSoon(); };
  bar.querySelector('#measureClose').onclick = stopMeasure;
  // the surface under a screen point; within 14 px of a corner of that surface the corner wins
  function hit(e, scene) {
    const cam = editor().active ? editor().camera : camera(), r = canvas.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera({x: 2 * (e.clientX - r.left) / r.width - 1, y: 1 - 2 * (e.clientY - r.top) / r.height}, cam);
    const guides = editor().guides, h = ray.intersectObject(scene, true).find(h => {
      if (!h.object.isMesh || !h.object.material || h.object.material.isMeshBasicMaterial && h.object.material.depthWrite === false) return false;
      for (let o = h.object; o; o = o.parent) if (!o.visible || o === guides) return false; return true;
    });
    if (!h) return null;
    let best = h.point.clone(), far = 14; const P = h.object.geometry.attributes.position;
    if (h.face && !h.object.isInstancedMesh) for (const k of [h.face.a, h.face.b, h.face.c]) {
      const p = V().fromBufferAttribute(P, k).applyMatrix4(h.object.matrixWorld), q = p.clone().project(cam), d = Math.hypot((q.x + 1) / 2 * r.width + r.left - e.clientX, (1 - q.y) / 2 * r.height + r.top - e.clientY);
      if (d < far) { far = d; best = p; }
    }
    return best;
  }
  function wire(scene, onDraw) {
    redraw = onDraw;
    addEventListener('pointerdown', e => { down = measure.active && e.target === canvas && e.isPrimary && !e.button ? {x: e.clientX, y: e.clientY} : null; }, true);
    addEventListener('pointerup', e => {   // a tap measures, a drag still turns the camera
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) { down = null; return; } down = null;
      const p = hit(e, scene); if (!p) { out.textContent = 'ตรงนั้นไม่มีผิวชิ้นงาน ลองแตะบนตัวชิ้น'; return; }
      if (!measure.a || measure.b) { measure.a = p; measure.b = null; clear(); } else measure.b = p; say(); onDraw();
    }, true);
  }
  return {on, refresh, draw, wire, startMeasure, stopMeasure, measure, build,
    toggle(ids, v) { const all = v ?? !ids.every(id => on.has(id)); for (const id of ids) on[all ? 'add' : 'delete'](id); refresh(); refreshSoon(); },
    get busy() { return !!shapes.length || !!measure.a; }, hide() { clear(); }};
}
