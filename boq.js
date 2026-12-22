// Bill of quantities: groups the pieces on screen, keeps the prices people type (never guesses one), writes the Thai CSV.
import {bentText} from './bend.js';
import {project, meta, download, layoutLabel} from './projects.js';
import {$, el, icon} from './ui.js';
import {dimensions, sizeText, title, note, platformParts, booth, fmt, mm, isTV} from './sizes.js';
import {TINTS} from './editor.js';

export const PRICE = [['price', 'ราคา/หน่วย'], ['labor', 'ค่าแรง/หน่วย'], ['transport', 'ขนส่ง/หน่วย'], ['install', 'ติดตั้ง/หน่วย']];
const LUMP = ['labor', 'transport', 'install'], SOURCE = ['รอยืนยัน', 'ใช้ซ้ำ', 'ทำใหม่'], UNITS = ['ชิ้น', 'ชุด', 'ตร.ม.', 'เมตร', 'เหมา'];
const SECTIONS = ['โครงสร้างและพื้น', 'เฟอร์นิเจอร์และแท่นโชว์', 'ป้าย ไฟ และกราฟิก', 'จอ กล้อง และอุปกรณ์'];

// ---- what a piece is made of ----
const MADE = {
  cart: 'ท็อปโอ๊กอ่อนหนา 30 • ตัวตู้ขาวด้าน • ล้อซ่อนและไฟอุ่นใต้ท็อป', oldCtr: 'BL-02 • ท็อปขาว ระแนงโอ๊ก ป้ายหน้าและไฟใต้ขอบ', bl01: 'BL-01 • ผิวโอ๊ก บานขาว 4 บาน',
  platform: 'พื้นยกหนา 40', laminate: 'ลามิเนตลายไม้โอ๊กอ่อน', portal: 'อะลูมิเนียมสีกราไฟต์ • เสา 80 × 80 • คานบนและ LED อุ่น', arch: 'ซุ้มขาวด้าน ขอบเขียวอมฟ้า • มุมโค้ง R450 • ไฟใต้คาน',
  header: 'ตัวอักษรดำลอย 25 • แสงอุ่นด้านหลัง จุดสีเขียวอมฟ้า', logoF: 'โลโก้ไดคัทพ่นขาว • ไฟออกหลัง', panel: 'แผงสีกราไฟต์', panelLight: 'ไฟซ่อน LED 24 V • 3000 K', cove: 'ไฟอุ่นส่องผนังและไฟขอบพื้น • แยกแนวเดินสาย',
  videoFrame: 'กรอบไฟ LED สีเขียวอมฟ้า', tv: 'ฐานล้อเบรก 75 • เสาโลหะ', brochure: 'โครงสีกราไฟต์ • ช่องอะคริลิกใส A4', tablet: 'แท็บเล็ตพร้อมขาตั้ง', nvr: 'เครื่องบันทึก', skumacbook: 'MacBook จำลอง 13 นิ้ว',
  gSpot: 'สติกเกอร์พื้นกันลื่น', gCam: 'กล้องจำลองแขวน ขยาย ×1.6', pole: 'เสาขาว ฐานตู้ล้อเลื่อน', plant: 'ไม้ประดับพร้อมกระถาง • ความสูงโดยประมาณ', bin: 'ถังขยะ 15 ลิตร', totem: 'ระแนงโอ๊กตั้งพื้น ฐานกราไฟต์'
};
export function material(i) {
  const paint = globalThis.boothWallFinish || (project.l === 'F' ? 'กราไฟต์ด้าน' : 'ขาวด้าน');
  let t = MADE[i.type];
  if (['back', 'side', 'curve'].includes(i.type)) t = 'ผนังหนา ' + fmt(globalThis.boothWalls?.t || .08) + ' • ผิว' + paint + (i.type === 'curve' ? ' • รัศมีมุม ' + fmt(globalThis.boothCurve?.r || 0) : '');
  else if (i.detail !== undefined && i.type.startsWith('cat_')) t = note(i) || i.group;
  else if (/^stand[0-9]$/.test(i.type)) t = 'ผิวขาวด้าน + ท็อปไม้โอ๊ก 8 มม. • ร่องเงาฐาน 10 มม. • ป้ายกราไฟต์';
  else if (/^stool/.test(i.type)) t = 'เก้าอี้พนักงาน • เบาะกลม Ø390'; else if (/^palm/.test(i.type)) t = 'ปาล์มประดับ • กระถางสีเทา Ø300 • ความสูงโดยประมาณ'; else if (/^leaflet/.test(i.type)) t = 'โบรชัวร์สินค้า A4';
  t ??= isTV(i) ? 'จอ 55 นิ้ว' : /ระแนง/.test(i.name) && !/กล้อง/.test(i.name) ? 'ผิวไม้โอ๊กอ่อน' : /แท่นไฟ/.test(i.name) ? 'อะคริลิกใส • ไฟอุ่นใต้ฐาน' : /แท่น|ชั้นกล้อง/.test(i.name) ? 'ผิวขาวด้าน'
    : /ป้าย|โลโก้|SMART HOME|LIVE DEMO/.test(i.name) ? 'ป้ายและกราฟิก' : /กล้อง|PIXELS/.test(i.name) ? 'อุปกรณ์สาธิต' : i.group;
  if (i.path) t += ' • ' + bentText(i);
  return t + (i.tint ? ' • เปลี่ยนผิวเป็น ' + tintName(i.tint) : '');
}
const tintName = t => TINTS.find(x => x[0] === t)?.[1] || t;

// ---- rows ----
const FAMILY = [[/^stool\d/, 'เก้าอี้พนักงาน', 1], [/^palm\d/, 'ต้นปาล์มพร้อมกระถาง', 1], [/^leaflet\d/, 'โบรชัวร์ A4', 2], [/^shelf\d/, 'ชั้นกล้องบนแผงผนัง', 1], [/^label\d/, 'ป้ายชื่อรุ่นบนแท่น', 2], [/^badge\d/, 'ป้ายวงกลมจุดเด่น', 2],
  [/^fStand\d/, 'แท่นไฟอะคริลิก', 1], [/^(screen|standScreen|tvC|tvD\d|video\d|liveTV)$/, 'ทีวี 55 นิ้ว', 3], [/^(cam|cCam|dCam|fCam|demo|product)\d|^(hero|poleCam|totemCam|slatCam|liveCamera)$/, '', 3]];
const family = i => FAMILY.find(([re]) => re.test(i.type));
function sectionOf(i) {
  const f = family(i); if (f) return f[2];
  if (['โครงสร้าง', 'ผนังและกั้นห้อง', 'ไม้ระแนง', 'หลังคาและเพดาน', 'พื้น'].includes(i.group) || /^slat[CF]$/.test(i.type)) return 0;
  if (i.group === 'สินค้า' || /^(nvr|tablet|sku.*|cat_(monitor24|monitorWall|router4g|edc|nightBox|tvEasel|speaker|signTotem|kiosk|camPanel|demoPole|phoneStand))$/.test(i.type)) return 3;
  if (/^(front|large|header|text\d|panel|panelLight|logoF|videoFrame|cove|gSpot|gCam|archLogo|liveMarks|heroCard)$/.test(i.type) || ['ไฟส่องสว่าง', 'ป้ายและตกแต่ง', 'พรม', 'ของติดผนัง'].includes(i.group)) return 2;
  return 1;
}
// what the layout's own plan says about old and new pieces; everything else waits for a person to decide
const OLD = {A: /^screen$/, B: /^standScreen$/, C: /^(oldCtr|bl01|tvC|cCam\d|header|slatC|palm\d|laminate)$/, D: /^(oldCtr|bl01|tvD\d|text\d|dCam\d|palm\d|laminate)$/, E: /^(oldCtr|standScreen|totemCam|palm\d|laminate)$/, F: /^(oldCtr|bl01|video\d|logoF|fCam\d|slatCam|palm\d|laminate)$/, G: /^(oldCtr|liveTV|liveCamera|laminate)$/};
const NEW = {A: /^(back|side|curve|cart|stand\d|heroStand|panel|panelLight|header|shelf\d)$/, B: /^(cart|large|tv|pole)$/, C: /^(back|side|curve)$/, D: /^(back|side|curve|header)$/, E: /^tv$/, F: /^(back|side|curve|portal|videoFrame|cove|fStand\d)$/, G: /^(back|side|curve|arch|gCam|archLogo|liveMarks|badge\d|gSpot)$/};
const planned = i => i.copy ? i.tags?.includes('ชิ้นเด่นชุดใหม่') ? 'ทำใหม่' : 'รอยืนยัน' : OLD[project.l]?.test(i.type) ? 'ใช้ซ้ำ' : NEW[project.l]?.test(i.type) ? 'ทำใหม่' : 'รอยืนยัน';
const cameraName = i => { const m = /(DOME|D2|D5|PTZ|BULLET|DV02|โดม)/i.exec(i.name); return m ? 'กล้อง ' + m[1].replace('โดม', 'DOME').toUpperCase() : i.name.replace(/ \d+$/, ''); };

export function boqRows(items) {
  const map = new Map(), add = (i, name, dims, text, sec, extra = {}) => {
    const kind = i.type.replace(/^(stool|palm|leaflet|shelf|label|badge|fStand|cam|cCam|dCam|fCam|demo|product|tvD|video)\d$/, '$1'), d = dims.map(mm).join('×');
    const id = [name, d, i.tint || '', sec, i.path ? bentText(i) : ''].join('|');
    if (!map.has(id)) map.set(id, {name, size: text, dims, material: extra.material || material(i), section: sec, count: 0, types: [], keys: [], plan: planned(i), area: 0, length: 0, unitHint: extra.unit});
    const r = map.get(id); r.count++; r.types.push(i.type); r.keys.push([project.l, kind, d, i.tint || '', i.path ? 'bent' : !!i.wall].join('|'), [project.l, i.type, d, i.tint || '', i.path ? 'bent' : i.wall || false].join('|'));
    const s = [...dims].sort((a, b) => b - a); r.area += s[0] * s[1]; r.length += s[0];
    if (planned(i) !== r.plan) r.plan = 'รอยืนยัน';
  };
  for (const i of items) {
    if (i.type === 'platform') { for (const p of platformParts()) add({...i, type: 'platform'}, p.name, [p.w, p.d, p.h], [p.w, p.d, p.h].map(fmt).join(' × '), 0, {material: 'พื้นยกหนา 40 • ' + (p.area).toFixed(2) + ' ตร.ม.', unit: 'ชิ้น'}); continue; }
    const f = family(i), name = f ? f[1] || cameraName(i) : title(i).replace(/ · \d+$/, '');
    add(i, name, dimensions(i), sizeText(i), sectionOf(i), /^(laminate|finish)$/.test(i.type) ? {unit: 'ตร.ม.'} : {});
  }
  const rows = [...map.values()].sort((a, b) => a.section - b.section);
  for (const r of rows) {
    r.key = r.keys[0]; const c = project.costs, hit = r.keys.find(k => c[k]);
    r.cost = hit ? c[hit] : {};
    if (!hit) {   // same piece at another size: keep the prices, but ask to look at them again
      const [l, kind, d, ...rest] = r.key.split('|'), near = Object.keys(c).filter(k => { const q = k.split('|'); return q[0] === l && q[1] === kind && q.slice(3).join() === rest.join() && q[2] !== d && PRICE.some(([p]) => c[k][p] != null && c[k][p] !== ''); });
      if (near.length === 1 && !rows.some(o => o !== r && o.keys.includes(near[0]))) r.cost = {...c[near[0]], qty: undefined, stale: near[0].split('|')[2].replace(/×/g, ' × ')};
    }
  }
  return rows;
}
const val = (r, k) => r.cost[k] === '' || r.cost[k] == null ? null : r.cost[k];
export const unitOf = r => r.cost.unit || r.unitHint || 'ชิ้น';
export function qtyOf(r) {
  if (r.cost.qty != null && r.cost.qty !== '') return r.cost.qty;
  const u = unitOf(r); return u === 'ตร.ม.' ? Math.round(r.area * 100) / 100 : u === 'เมตร' ? Math.round(r.length * 100) / 100 : u === 'เหมา' ? 1 : r.count;
}
export const sourceOf = r => r.cost.source || r.plan;
export function amount(r) {
  let known = 0, missing = 0; const lump = project.lump || {};
  for (const [k] of PRICE) { const v = val(r, k); if (v != null) known += v * qtyOf(r); else if (!(LUMP.includes(k) && lump[k] != null)) missing++; }
  return {known, missing, total: missing ? null : known};
}
export function sum(rows) {
  const lump = Object.values(project.lump || {}).filter(v => v != null).reduce((a, b) => a + b, 0), a = rows.map(amount);
  return {known: a.reduce((t, x) => t + x.known, 0) + lump, missing: a.reduce((t, x) => t + x.missing, 0), waiting: a.filter(x => x.missing).length, lump};
}
export const baht = n => n.toLocaleString('th-TH', {minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2});
export function sumText(rows) { const s = sum(rows); return s.missing ? (s.known ? 'รวมเท่าที่กรอก ' + baht(s.known) + ' บาท · ' : '') + 'ยอดยังไม่ครบ รอราคา ' + s.waiting + ' รายการ' : 'รวมทั้งหมด ' + baht(s.known) + ' บาท'; }
export const cell = (r, k) => { const v = val(r, k); return v != null ? baht(v) : LUMP.includes(k) && project.lump?.[k] != null ? 'เหมารวม' : 'รอราคา'; };
export const sections = SECTIONS;

// ---- CSV: opens in Excel and Google Sheets with Thai text and real numbers ----
export function csv(rep) {
  const safe = v => typeof v === 'number' ? String(v) : '"' + (/^[=+\-@\t\r]/.test(v) ? "'" + v : String(v)).replace(/"/g, '""') + '"', b = booth(), raw = (r, k) => val(r, k) ?? cell(r, k), s = sum(rep.rows);
  const lines = [['ใบแจกแจงปริมาณและราคา (BOQ) สำหรับประสานงานและขอราคา'], ['โปรเจกต์', project.name], ['แบบบูธ', layoutLabel(project.l)], ['ฉบับที่', rep.rev], ['วันที่', new Date().toLocaleDateString('th-TH', {dateStyle: 'long'})],
    ['พื้นที่เช่า (มม.)', fmt(b.W) + ' × ' + fmt(b.D)], ['พื้นยก (มม.)', fmt(b.w) + ' × ' + fmt(b.d) + ' × ' + fmt(b.h)], [],
    ['ลำดับ', 'หมวด', 'รายการ', 'ขนาด กว้าง × ลึก × สูง (มม.)', 'วัสดุและรายละเอียด', 'ใช้ซ้ำ/ทำใหม่', 'จำนวน', 'หน่วย', ...PRICE.map(p => p[1] + ' (บาท)'), 'รวม (บาท)', 'หมายเหตุ']];
  rep.rows.forEach((r, n) => { const a = amount(r); lines.push([n + 1, SECTIONS[r.section], r.name, r.size, r.material, sourceOf(r), qtyOf(r), unitOf(r), ...PRICE.map(([k]) => raw(r, k)), a.total ?? 'รอราคา', r.cost.stale ? 'ราคาจากขนาดเดิม ' + r.cost.stale + ' ต้องยืนยันอีกครั้ง' : '']); });
  const pad = Array(11).fill('');
  for (const k of LUMP) if (project.lump?.[k] != null) lines.push([...pad, PRICE.find(p => p[0] === k)[1].replace('/หน่วย', '') + ' เหมาทั้งงาน', project.lump[k]]);
  lines.push([...pad, s.missing ? 'รวมเท่าที่กรอก (ยังไม่ครบ)' : 'รวมทั้งหมด', Math.round(s.known * 100) / 100]);
  if (s.missing) lines.push([...pad, 'รอราคา', s.waiting + ' รายการ']);
  return new Blob(['\ufeff' + lines.map(l => l.map(safe).join(',')).join('\r\n')], {type: 'text/csv;charset=utf-8'});
}

// ---- the panel ----
export function openBOQ(report, toPDF) {
  const d = $('#boq'), body = d.querySelector('.body'), foot = d.querySelector('.total');
  let rep = report(), openRow = null;
  const keep = r => { project.costs[r.key] = r.cost; meta(); };
  function tell() { const s = sum(rep.rows); foot.textContent = sumText(rep.rows); foot.classList.toggle('open', !!s.missing); }
  const num = (label, v, set, ph = 'รอราคา') => { const f = el('input', {type: 'number', min: '0', step: 'any', inputmode: 'decimal', placeholder: ph}); f.value = v ?? ''; f.onchange = () => { if (!f.checkValidity()) { f.value = v ?? ''; return; } v = f.value === '' ? '' : +f.value; set(v); tell(); }; return el('label', {class: 'field'}, el('span', {text: label}), f); };
  const pick = (list, v, set, label) => { const s = el('select', {'aria-label': label}, list.map(t => el('option', {value: t, text: t}))); s.value = v; s.onchange = () => set(s.value); return s; };
  function row(r) {
    const total = el('b', {class: 'sum'}), qty = el('span', {class: 'qty'}), tag = el('span', {class: 'src'}), warn = el('small', {class: 'stale'});
    const show = () => { const a = amount(r); total.textContent = a.total == null ? 'รอราคา' : baht(a.total); total.classList.toggle('wait', a.total == null); qty.textContent = qtyOf(r).toLocaleString('en-US') + ' ' + unitOf(r); tag.textContent = sourceOf(r); tag.dataset.s = sourceOf(r); warn.textContent = r.cost.stale ? 'ราคานี้มาจากขนาดเดิม ' + r.cost.stale + ' มม. แก้หรือยืนยันอีกครั้ง' : ''; warn.hidden = !r.cost.stale; };
    const box = el('details', {class: 'item', name: 'boq'}, el('summary', {}, el('span', {class: 'nm'}, el('b', {text: r.name}), el('small', {text: r.size + (r.size.includes('×') ? ' มม.' : '')}), warn), tag, qty, total));
    if (r.key === openRow) box.open = true;
    let filled = false; const fill = () => {
      if (filled) return; filled = true;
      const set = k => v => { r.cost[k] = v; delete r.cost.stale; keep(r); show(); };
      const q = num('จำนวน', r.cost.qty, set('qty'), String(qtyOf({...r, cost: {...r.cost, qty: null}})));
      box.append(el('div', {class: 'edit'}, el('p', {class: 'muted', text: r.material}), el('div', {class: 'grid'},
        el('label', {class: 'field'}, el('span', {text: 'ใช้ซ้ำ / ทำใหม่'}), pick(SOURCE, sourceOf(r), v => { set('source')(v); }, 'ใช้ซ้ำหรือทำใหม่')), q,
        el('label', {class: 'field'}, el('span', {text: 'หน่วย'}), pick(UNITS, unitOf(r), v => { set('unit')(v); q.querySelector('input').placeholder = String(qtyOf({...r, cost: {...r.cost, qty: null}})); tell(); }, 'หน่วย')),
        PRICE.map(([k, label]) => num(label + ' (บาท)', val(r, k), set(k), LUMP.includes(k) && project.lump?.[k] != null ? 'เหมารวม' : 'รอราคา'))),
        el('div', {class: 'line'}, el('button', {class: 'ghost', text: 'ไม่มีค่าใช้จ่าย (ใส่ 0 ทุกช่อง)', onclick() { for (const [k] of PRICE) r.cost[k] = 0; delete r.cost.stale; keep(r); openRow = r.key; draw(); }}), r.cost.stale ? el('button', {class: 'ghost', text: 'ยืนยันราคาเดิม', onclick() { delete r.cost.stale; keep(r); openRow = r.key; draw(); }}) : null)));
    };
    box.addEventListener('toggle', () => { if (box.open) { openRow = r.key; fill(); } }); if (box.open) fill(); show(); return box;
  }
  function draw() {
    const top = body.scrollTop; body.replaceChildren(el('p', {class: 'muted', text: 'ไม่มีการเดาราคา ช่องที่ยังว่างจะขึ้น “รอราคา” และยอดรวมจะบอกว่ายังไม่ครบ · ราคาเก็บในเครื่องนี้เท่านั้น ไม่ไปกับลิงก์แชร์'}));
    SECTIONS.forEach((name, n) => { const list = rep.rows.filter(r => r.section === n); if (list.length) body.append(el('h3', {text: name + ' · ' + list.length + ' รายการ'}), ...list.map(row)); });
    project.lump ??= {};
    body.append(el('h3', {text: 'ค่าใช้จ่ายเหมาทั้งงาน (ถ้าผู้รับเหมาคิดรวม)'}), el('div', {class: 'edit grid'}, LUMP.map(k => num(PRICE.find(p => p[0] === k)[1].replace('/หน่วย', '') + ' เหมารวม (บาท)', project.lump[k], v => { project.lump[k] = v === '' ? undefined : v; meta(); draw(); }, 'ไม่ได้เหมา'))));
    body.scrollTop = top; tell();
  }
  draw(); d.showModal(); body.scrollTop = 0;
  d.querySelector('#csv').onclick = () => { rep = report(); download(csv(rep), 'PIXELS-BOQ-' + project.l + '-ฉบับ' + rep.rev + '.csv'); };
  d.querySelector('#pdfBOQ').onclick = () => { d.close(); toPDF(); };
}
