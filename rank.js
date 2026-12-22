// "คะแนนดึงดูด" on the page: the points of the booth on show with the reason for each, and all ready-made designs in order.
import {$, el, icon} from './ui.js';
import {project} from './projects.js';
import {score, grade} from './score.js';

// the designs as delivered, worked out by score.js (tests/score.mjs does the sum again and compares)
export const BASE = {A: 54, B: 52, C: 58, D: 69, E: 48, F: 75, G: 71, H: 65, I: 76, J: 62, K: 76, L: 60, M: 66, N: 67, O: 83, P: 66, Q: 58, R: 71, S: 76, T: 71};
export const badge = n => el('span', {class: 'pts ' + grade(n)[2], title: 'คะแนนดึงดูด ' + n + ' เต็ม 100 · ' + grade(n)[1], text: n + ' คะแนน'});
export const byScore = list => [...list].sort((a, b) => (BASE[b.id] ?? 0) - (BASE[a.id] ?? 0));

export function setupRank({editor, renderer, layouts, current, changed, open, busy, refresh}) {
  const box = $('#scoreDlg'); let kept = {key: '', r: null}, timer = 0;
  // a booth somebody changed is measured again, once per state of it
  const state = () => current() + JSON.stringify([project.layouts[current()], editor.exportState(), globalThis.boothSize]);
  const live = () => { const key = state(); if (kept.key !== key || !kept.r) kept = {key, r: score(editor, renderer)}; return kept.r; };
  // what the plan card shows: the known number at once, a changed booth as soon as nobody is moving about
  function points() {
    clearTimeout(timer); const base = BASE[current()]; if (base != null && !changed()) return base;
    if (kept.r && kept.key === state()) return kept.r.total;
    const later = () => { timer = setTimeout(() => { if (busy()) later(); else { live(); refresh(); } }, 700); }; later(); return null;
  }
  function row(l, n, place, now) {
    return el('button', {class: 'rank' + (now ? ' now' : ''), 'data-rank': l.id, 'aria-current': now ? 'true' : null, onclick() { box.close(); open(l.id); }},
      el('i', {text: String(place)}), el('b', {}, l.id + ' · ' + l.name), el('span', {class: 'mt ' + grade(n)[2]}, Object.assign(el('span'), {style: `width:${n}%`})), el('em', {text: String(n)}));
  }
  function draw() {
    const r = live(), l = layouts.find(x => x.id === current()), own = l.id === 'X', mine = own || changed(), [, word, cls] = grade(r.total), order = byScore(layouts.filter(x => BASE[x.id] != null)), better = order.filter(x => BASE[x.id] > r.total).length;
    box.querySelector('.body').replaceChildren(
      el('div', {class: 'big ' + cls}, el('strong', {text: String(r.total)}), el('div', {}, el('b', {text: word}), el('span', {text: (own ? 'บูธที่ออกแบบเอง' : `แบบ ${l.id} ${l.name}` + (mine ? ' (ที่ปรับแล้ว)' : '')) + (mine ? better ? ` · มี ${better} แบบสำเร็จที่ได้มากกว่านี้` : ' · มากกว่าแบบสำเร็จทุกแบบ' : ` · อันดับ ${order.findIndex(x => x.id === l.id) + 1} จาก ${order.length} แบบ`)}))),
      r.errors ? el('p', {class: 'verdict bad'}, icon('warn'), el('b', {text: `ตรวจแบบพบจุดที่ต้องแก้ ${r.errors} จุด คะแนนนี้ยังไม่หักเรื่องนั้น`})) : '',
      el('div', {class: 'crit'}, r.parts.map(p => el('div', {class: 'one'}, el('b', {text: p.name}), el('em', {text: `${p.got} / ${p.max}`}), el('span', {class: 'mt ' + grade(p.got / p.max * 100)[2]}, Object.assign(el('span'), {style: `width:${p.got / p.max * 100}%`})),
        el('p', {text: p.why}), p.tip ? el('p', {class: 'tip', text: p.tip}) : null, p.at ? el('button', {class: 'ghost', onclick() { box.close(); editor.focus(p.at); }}, 'ดูชิ้นนี้') : null))),
      el('p', {class: 'muted', text: 'คิดจากตัวแบบ 3 มิติจริง: มองบูธที่ระดับสายตาจาก 9 จุดรอบทางเดิน แล้ววัดว่าเห็นจอ ไฟ และโลโก้เท่าไร มีอะไรบัง มีอะไรขยับ และลูกค้าลองอะไรได้ ใช้เทียบแบบกันเอง ไม่ใช่จำนวนคนจริงที่จะเข้าบูธ'}),
      el('h3', {text: 'เรียงแบบสำเร็จจากดึงดูดมากไปน้อย'}), el('div', {class: 'ranks'}, order.map((x, i) => row(x, BASE[x.id], i + 1, x.id === l.id && !mine))));
  }
  const show = () => { draw(); if (!box.open) box.showModal(); box.querySelector('.body').scrollTop = 0; };
  $('#scoreV').onclick = show;
  return {points, show, live};
}
