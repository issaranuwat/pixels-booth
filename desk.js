// The work menu: checking the design, BOQ, the PDF summary, measuring and the presentation mode.
import {$, project, meta, layoutLabel, when} from './projects.js';
import {el, icon, wireDialogs} from './ui.js';
import {booth, fmt, FLOOR} from './sizes.js';
import {FLOORS} from './studio.js';
import {check} from './check.js';
import {boqRows, openBOQ, sumText, sum} from './boq.js';

export const LIMIT = 2400, GAP = 800;   // this job's starting values, both editable by the user
export const SITE = ['ขนาดพื้นที่จริง ระดับพื้น และตำแหน่งเสาของห้าง', 'ข้อกำหนดความสูงและงานติดตั้งของสถานที่นั้น', 'จุดจ่ายไฟ กำลังไฟ และแนวเดินสาย', 'จุดยึดผนัง ป้าย จอ และของแขวน', 'เวลาเข้าพื้นที่ ทางขนของ และลิฟต์', 'ทางหนีไฟและอุปกรณ์ดับเพลิง'];

// how the design looks right now, in a few characters: a new PDF of a changed design gets the next revision number
function signature() { let h = 5381; const t = JSON.stringify([project.l, project.layouts[project.l], project.costs, project.lump]); for (let i = 0; i < t.length; i++) h = (h * 33 ^ t.charCodeAt(i)) >>> 0; return h.toString(36); }
export const revision = () => !project.out ? 1 : project.out.sig === signature() ? project.out.rev : project.out.rev + 1;

// one snapshot of the present design: every document, table and check is made from this
export function report(editor) {
  const items = [...editor.visibleItems()], b = booth(), style = project.layouts[project.l]?.s || {}, limit = project.limit ?? LIMIT, gap = project.gap ?? GAP;
  if (editor.overlay()) items.push({id: 'finish', type: 'finish', name: 'ผิวพื้น ' + (FLOORS.find(([k]) => k === (style.floor || 'oak'))?.[1] || ''), group: 'พื้น', detail: 'ผิวปูพื้นเต็มพื้นยก · ยืนยันความหนาที่หน้างาน', parts: [], pose: [(b.W - 3) / 2, (b.D - 3) / 2, 0, FLOOR], w: b.w, d: b.d, h: 0, rw: b.w, rd: b.d, rh: 0});
  const {issues, ways} = check(editor, {limit, gap});
  return {items, issues, ways, limit, gap, rows: boqRows(items), rev: revision(), name: project.name, title: project.name + ' · ' + layoutLabel(project.l)};
}

export function start({editor, studio, dims, O, cv, setWalk, toast, frame, zoomTo, makePDF, redraw}) {
  wireDialogs();
  const actions = $('#actions'), menu = () => { actions.showModal(); };
  $('#menuV').onclick = $('#menuE').onclick = menu;
  actions.addEventListener('click', e => { if (e.target.closest('button')) actions.close(); }, true);
  $('#centerPieces').onclick = () => { editor.center(); toast('ย้ายของทั้งชุดเข้ากลางพื้นที่แล้ว · ย้อนกลับได้ด้วย ↩'); };

  // ---- ตรวจแบบ ----
  const audit = $('#audit');
  function drawAudit() {
    const r = report(editor), body = audit.querySelector('.body'), b = booth(), err = r.issues.filter(i => i.level === 'error').length;
    const num = (label, v, set, min, max) => { const f = el('input', {type: 'number', min: String(min), max: String(max), step: '10', inputmode: 'numeric'}); f.value = v; f.onchange = () => { if (!f.checkValidity() || !f.value) { f.value = v; return; } set(+f.value); meta(); drawAudit(); }; return el('label', {class: 'field'}, el('span', {text: label}), f); };
    body.replaceChildren(
      el('p', {class: 'verdict ' + (err ? 'bad' : r.issues.length ? 'mid' : 'good')}, icon(r.issues.length ? 'warn' : 'check'), el('b', {text: err ? 'ต้องแก้ ' + err + ' จุด' + (r.issues.length > err ? ' และควรดู ' + (r.issues.length - err) + ' จุด' : '') : r.issues.length ? 'ไม่มีจุดผิด · ควรดู ' + r.issues.length + ' จุด' : 'ผ่านทุกข้อที่ตรวจได้'})),
      el('div', {class: 'list'}, r.issues.map(i => el('button', {class: 'issue ' + i.level, onclick() { audit.close(); if (i.at) zoomTo(i.at); else editor.focus(i.id, i.other); toast(i.text, 6000); }}, icon('warn', 16), el('span', {text: i.text}), el('em', {text: 'ดูจุดนี้'})))),
      el('div', {class: 'grid two'}, num('ความสูงสูงสุดของงานนี้ (มม.)', r.limit, v => { project.limit = v; }, 500, 9000), num('ช่องทางเดินแคบสุดที่ยอมรับ (มม.)', r.gap, v => { project.gap = v; }, 300, 5000)),
      el('p', {class: 'muted', text: 'ค่า 2,400 มม. เป็นค่าตั้งต้นของงานนี้ แต่ละสถานที่อาจกำหนดต่างกัน'}),
      el('ul', {class: 'facts'}, el('li', {text: `พื้นที่เช่า ${fmt(b.W)} × ${fmt(b.D)} มม. · พื้นยก ${fmt(b.w)} × ${fmt(b.d)} × ${fmt(b.h)} มม.`}), r.ways.map(w => el('li', {text: w.name + (w.width <= 60 ? ' ไม่มีทางผ่าน' : ' แคบสุดประมาณ ' + (Math.round(w.width / 10) * 10).toLocaleString('en-US') + ' มม.')}))),
      el('h3', {text: 'ตรวจอะไรบ้าง'}), el('p', {class: 'muted', text: 'ของชนกัน · ล้ำขอบพื้นหรือพื้นที่เช่า · ของลอย · ของติดผนังที่ไม่มีผนัง · สูงเกินค่าที่ตั้ง · ทางเข้าและทางเดินหลังเคาน์เตอร์ (วัดจากของสูงไม่เกิน 1.2 ม. ไม่นับเก้าอี้พนักงานซึ่งเลื่อนได้)'}),
      el('h3', {text: 'ต้องยืนยันที่หน้างาน'}), el('ul', {class: 'facts'}, SITE.map(t => el('li', {text: t}))));
  }
  $('#checkWork').onclick = () => { drawAudit(); if (!audit.open) audit.showModal(); audit.querySelector('.body').scrollTop = 0; };

  // ---- BOQ and PDF ----
  $('#boqB').onclick = () => openBOQ(() => report(editor), openExport);
  const ex = $('#exportDlg');
  function openExport() {
    const r = report(editor), b = booth(), s = sum(r.rows), body = ex.querySelector('.body');
    const name = el('input', {type: 'text', maxlength: '100', id: 'exName', value: project.name}), rev = el('input', {type: 'number', min: '1', max: '999', step: '1', id: 'exRev'}); rev.value = r.rev;
    const boq = el('input', {type: 'checkbox', id: 'exBoq', checked: true}), price = el('input', {type: 'checkbox', id: 'exPrice', checked: s.known > 0}); price.disabled = !(s.known > 0); boq.onchange = () => { price.disabled = !boq.checked || !(s.known > 0); };
    body.replaceChildren(
      el('div', {class: 'grid two'}, el('label', {class: 'field'}, el('span', {text: 'ชื่องาน'}), name), el('label', {class: 'field'}, el('span', {text: 'ฉบับที่'}), rev)),
      el('ul', {class: 'facts'}, [layoutLabel(project.l) + ' · ' + new Date().toLocaleDateString('th-TH', {dateStyle: 'long'}) + ' · หน่วยเป็นมิลลิเมตร', `พื้นที่เช่า ${fmt(b.W)} × ${fmt(b.D)} · พื้นยก ${fmt(b.w)} × ${fmt(b.d)} × ${fmt(b.h)}`, r.items.length + ' ชิ้น · BOQ ' + r.rows.length + ' รายการ · ' + sumText(r.rows)].map(t => el('li', {text: t}))),
      el('label', {class: 'tick'}, boq, ' แนบ BOQ'), el('label', {class: 'tick'}, price, ' แสดงราคาที่กรอกไว้ใน BOQ'),
      r.issues.length ? el('div', {class: 'warnbox'}, el('b', {text: 'ยังมีจุดที่ต้องดู ' + r.issues.length + ' จุด (จะพิมพ์ไว้ในเอกสารด้วย)'}), el('ul', {}, r.issues.slice(0, 5).map(i => el('li', {text: i.text})), r.issues.length > 5 ? el('li', {text: 'และอีก ' + (r.issues.length - 5) + ' จุด'}) : null)) : el('p', {class: 'verdict good'}, icon('check'), el('b', {text: 'ผ่านทุกข้อที่ตรวจได้'})),
      el('p', {class: 'muted', text: 'เอกสารนี้ใช้ประสานงานและขอราคา ช่างต้องวัดหน้างานก่อนผลิต'}));
    ex.querySelector('#makePDF').onclick = () => {
      if (!rev.checkValidity() || !rev.value) { rev.focus(); return; }
      if (name.value.trim() && name.value.trim() !== project.name) project.name = name.value.trim();
      const n = +rev.value; project.out = {rev: n, sig: signature()}; meta(); ex.close();
      makePDF({...report(editor), rev: n, site: SITE, options: {boq: boq.checked, prices: boq.checked && !price.disabled && price.checked}});
    };
    ex.showModal(); body.scrollTop = 0;
  }
  for (const b of document.querySelectorAll('.exportPlan')) { b.disabled = false; b.onclick = openExport; }
  $('#exportCheck').onclick = () => { ex.close(); $('#checkWork').onclick(); };

  // ---- measuring ----
  $('#measure').onclick = () => { setWalk(false); dims.startMeasure(); };

  // ---- presentation: nothing but the booth, turning slowly ----
  const bar = $('#showBar'), spin = $('#showSpin'), showing = () => document.body.classList.contains('showing');
  const turn = on => { O.autoRotate = on; spin.replaceChildren(icon(on ? 'pause' : 'play', 16), on ? 'หยุดหมุน' : 'หมุนต่อ'); spin.setAttribute('aria-pressed', String(on)); redraw(); };
  const stop = () => { if (!showing()) return; turn(false); document.body.classList.remove('showing'); bar.hidden = true; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  $('#show').onclick = () => {
    if (editor.active) $('#done').click(); dims.stopMeasure(); setWalk(false); frame();
    document.body.classList.add('showing'); bar.hidden = false; O.autoRotateSpeed = .6; turn(true);
    document.documentElement.requestFullscreen?.().catch(() => {});   // iPhone has no full screen for pages: the tools still hide
  };
  O.addEventListener('start', () => { if (showing()) turn(false); });
  spin.onclick = () => turn(!O.autoRotate); $('#exitShow').onclick = stop;
  let wasFull = false; document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) wasFull = true; else if (wasFull) { wasFull = false; stop(); } });
  addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') { if (showing()) { e.stopImmediatePropagation(); stop(); } else if (dims.measure.active) { e.stopImmediatePropagation(); dims.stopMeasure(); } }
    else if (showing() && e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); turn(!O.autoRotate); }
  }, true);
  return {openExport};
}
