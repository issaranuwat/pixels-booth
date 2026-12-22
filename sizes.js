// One place for every number the page shows: dimension lines, size panel, item list, BOQ and the PDF all read from here.
// Lengths are metres inside the program and whole millimetres on screen.
export const mm = v => Math.round(v * 1000);
export const fmt = v => mm(v).toLocaleString('en-US');
export const MARGIN = 0.1;     // free strip between the rented area and the raised floor, on each side
export const FLOOR = 0.04;     // height of the raised floor

// Production size where the picture is larger than the part itself (light halo, caption, shadow, mounting plate):
// [width, depth, height, distance from the bottom of the picture to the bottom of the part]
const TV = foot => [1.232, 0.05, 0.71, foot];
const SPEC = {
  cart: [2.04, 1.04, 0.92, 0], heroStand: [0.2, 0.2, 0.2, 0], arch: [2.76, 0.24, 2.36, 0], portal: [2.8, 2.8, 2.36, 0],
  panel: [1.24, 0.022, 1.04, 0.108], screen: TV(0.134), standScreen: TV(0.005), tvC: TV(0.005), tvD1: TV(0.005), tvD2: TV(0.005),
  video0: TV(0.005), video1: TV(0.005), liveTV: TV(0.005), videoFrame: [2.56, 0.008, 0.8, 0.004],
  logoF: [2.1, 0.02, 2.1 * 327 / 1915, 0.1717], large: [1.2, 0.02, 1.2 * 327 / 1915, 0], slatF: [0.04, 1.1, 2.36, 0], slatC: [0.5, 0.04, 2.36, 0]
};
export const isTV = i => /^(screen|standScreen|tvC|tvD[12]|video[01]|liveTV)$/.test(i.type);

// rented area and raised floor of the booth on screen
export function booth() {
  const {W, D} = globalThis.boothSize || {W: 3, D: 3};
  return {W, D, area: W * D, w: W - 2 * MARGIN, d: D - 2 * MARGIN, h: FLOOR, floorArea: (W - 2 * MARGIN) * (D - 2 * MARGIN)};
}
// the raised floor as it is built: the original 2,800 × 2,800 piece and its extensions; the areas add up to booth().floorArea
export function platformParts() {
  const {W, D, w} = booth(), out = [{name: 'พื้นยกเดิม', w: 2.8, d: 2.8}];
  if (W > 3) out.push({name: 'ส่วนต่อด้านขวา', w: W - 3, d: 2.8});
  if (D > 3) out.push({name: 'ส่วนต่อด้านหน้า', w, d: D - 3});
  return out.map(p => ({...p, h: FLOOR, area: p.w * p.d}));
}
// [width, depth, height] of a piece as produced, at its present size
export function dimensions(i) {
  if (i.type === 'platform') { const b = booth(); return [b.w, b.d, b.h]; }
  if (i.type === 'laminate' || i.type === 'finish') { const b = booth(); return [b.w, b.d, 0]; }
  const s = [i.sx || 1, i.sz || 1, i.sy || 1], p = SPEC[i.type];
  if (p) return [p[0] * s[0], p[1] * s[1], p[2] * s[2]];
  if (i.type === 'header') return [Math.round(i.rw * 100) / 100 * s[0], 0.025, i.rh * s[2]];
  return [i.rw * s[0], i.rd * s[1], i.rh * s[2]];
}
// underside and top above the mall floor
export function levels(i) {
  const y = i.pose[3] + (SPEC[i.type]?.[3] || 0) * (i.sy || 1);
  return [y, y + dimensions(i)[2]];
}
const one = v => mm(v) < 2 ? '–' : fmt(v);   // stickers and lettering have no thickness worth a number
export const sizeText = i => i.type === 'cove' ? 'ตามแนวผนังและพื้น' : dimensions(i).map(one).join(' × ');

// Catalogue names and notes carry the size a piece starts with. Once it is resized those words are dropped: the real size
// is printed next to the name anyway.
const resized = i => [i.sx, i.sy, i.sz].some(v => v && Math.abs(v - 1) > 1e-3);
const SIZE_IN_NAME = /\s*(?:Ø\s?[\d,.]+|\d[\d,.]*(?:\s*×\s*\d[\d,.]*)+|\d{1,3}(?:,\d{3})+|\b\d{3}\b)(?=\s|$)/g;
export function title(i) {
  const [, name, n] = /^(.*?)( · \d+)?$/.exec(i.name);
  return (resized(i) ? name.replace(SIZE_IN_NAME, '') : name) + (n || '');
}
export function note(i) {
  const d = i.detail || '';
  return resized(i) ? d.split(/\s*[•·]\s*/).filter(t => !/Ø\s?\d|\d\s*×|\d{1,3},\d{3}|สูง\s?\d|\d{3}/.test(t)).join(' • ') : d;
}
