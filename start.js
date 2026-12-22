// The menu people meet first: build a booth from an empty space, or open one that is already there.
import {$, el, icon, notice} from './ui.js';
import {FLOORS, SHAPES, SIZES, SIZE_LIMIT, parseSize} from './studio.js';
import {RANGE} from './presets.js';
import {badge, byScore, BASE} from './rank.js';
import {open, create, blank, fromLayout, last, edited, renderWorks, layoutLabel, when, state, importFile} from './projects.js';

const entered = () => { try { return !!sessionStorage.getItem('pixels.entered'); } catch { return false; } };
const enter = () => { try { sessionStorage.setItem('pixels.entered', '1'); } catch {} };
const today = () => new Date().toLocaleDateString('th-TH', {day: 'numeric', month: 'short'});

export function setupStart({layouts, current}) {
  const root = $('#start'), body = root.querySelector('.body'), back = root.querySelector('#startBack'), close = root.querySelector('#startClose');
  let view = 'home', best = false;
  function hide() { root.hidden = true; enter(); document.body.classList.remove('starting'); }
  function show(v = 'home') { root.hidden = false; document.body.classList.add('starting'); page(v); root.scrollTop = 0; }
  function page(v) { view = v; back.hidden = v === 'home'; root.querySelector('.sub').textContent = {home: 'ออกแบบบูธขนาดจริงในห้าง เดินดูได้รอบทิศ', make: 'เริ่มจากพื้นที่ว่าง', open: 'เลือกแบบหรืองานที่จะเปิด'}[v]; body.replaceChildren(...{home, make, open: gallery}[v]()); }
  back.onclick = () => page('home'); close.onclick = hide;
  addEventListener('keydown', e => { if (e.key !== 'Escape' || root.hidden || document.querySelector('dialog[open]')) return; e.stopImmediatePropagation(); view === 'home' ? hide() : page('home'); }, true);

  function home() {
    const w = last(), l = w?.l || current(), name = layouts.find(x => x.id === l)?.name || '';
    return [
      el('button', {class: 'resume', id: 'startResume', onclick() { hide(); if (w) open(w.key, w.l); }}, icon('play'),
        el('span', {}, el('b', {text: w ? 'ทำต่อจากเดิม' : 'ดูแบบ ' + l + ' เลย'}), el('small', {text: w ? (w.name ? w.name + ' · ' : '') + layoutLabel(l) + (w.name || !name ? '' : ' ' + name) + ' · ' + when(w.updated) : name}))),
      el('div', {class: 'tiles'},
        el('button', {class: 'tile', id: 'startMake', onclick: () => page('make')}, icon('plus', 30), el('b', {text: 'สร้างบูธเอง'}), el('span', {text: 'กำหนดขนาด ผนัง และพื้น แล้ววางของทีละชิ้นจากคลัง'})),
        el('button', {class: 'tile', id: 'startOpen', onclick: () => page('open')}, icon('folder', 30), el('b', {text: 'เปิดแบบที่มี'}), el('span', {text: 'แบบสำเร็จ ' + RANGE + ' ขนาด 3 × 3 ม. และงานที่บันทึกไว้ในเครื่องนี้'})))
    ];
  }

  function make() {
    const v = {size: '3x3', shape: 'L', floor: 'oak'}, name = el('input', {type: 'text', id: 'newName', maxlength: '100', value: 'บูธใหม่ ' + today()});
    const w = el('input', {type: 'number', id: 'newW', step: '0.1', min: String(SIZE_LIMIT.w[0]), max: String(SIZE_LIMIT.w[1]), inputmode: 'decimal', value: '3'}), d = el('input', {type: 'number', id: 'newD', step: '0.1', min: String(SIZE_LIMIT.d[0]), max: String(SIZE_LIMIT.d[1]), inputmode: 'decimal', value: '3'});
    const sum = el('p', {class: 'muted'});
    const group = (key, list) => el('div', {class: 'chips', role: 'group'}, list.map(([id, label]) => el('button', {type: 'button', 'data-pick': key + ':' + id, 'aria-pressed': String(v[key] === id), text: label, onclick(e) { v[key] = id; mark(e.target.parentNode, key); }})));
    const mark = (box, key) => { for (const b of box.children) b.setAttribute('aria-pressed', String(b.dataset.pick === key + ':' + v[key])); if (key === 'size') [w.value, d.value] = parseSize(v.size); tell(); };
    const tell = () => { const [W, D] = parseSize(v.size), n = q => Math.round(q * 1000).toLocaleString('en-US'); sum.textContent = `พื้นที่เช่า ${n(W)} × ${n(D)} มม. · พื้นยก ${n(W - .2)} × ${n(D - .2)} × 40 มม. · เปลี่ยนทีหลังได้`; };
    const sizes = group('size', SIZES.map(([id, label]) => [id, label]));
    const custom = () => { const [W, D] = parseSize(`${+w.value || 3}x${+d.value || 3}`); v.size = `${W}x${D}`; mark(sizes, 'size'); };
    w.onchange = d.onchange = custom; tell();
    const go = () => { if (create(blank(name.value.trim() || 'บูธใหม่ ' + today(), {size: v.size, shape: v.shape, floor: v.floor, wall: '', h: 2.4}), true)) enter(); };
    return [el('div', {class: 'form'},
      el('label', {class: 'field'}, el('span', {text: 'ชื่องาน'}), name),
      el('h3', {text: 'ขนาดพื้นที่'}), sizes, el('div', {class: 'custom'}, el('label', {}, 'กว้าง ', w, ' ม.'), el('label', {}, 'ลึก ', d, ' ม.')), sum,
      el('h3', {text: 'ผนัง'}), group('shape', [...SHAPES].sort((a, b) => (b[0] === 'N') - (a[0] === 'N'))),
      el('h3', {text: 'พื้น'}), group('floor', FLOORS.filter(f => f[0])),
      el('button', {class: 'main big', id: 'startCreate', onclick: go}, 'สร้างและเริ่มจัด'))];
  }

  function gallery() {
    const works = el('div', {class: 'works'}); renderWorks(works);
    const all = layouts.filter(l => l.id !== 'X'), pick = on => { best = on; page('open'); root.querySelector(`[data-sort="${on ? 'score' : 'name'}"]`).focus(); };
    return [
      el('div', {class: 'chips sort', role: 'group', 'aria-label': 'เรียงลำดับแบบ'}, el('button', {type: 'button', 'data-sort': 'name', 'aria-pressed': String(!best), text: 'เรียง ' + RANGE, onclick: () => pick(false)}), el('button', {type: 'button', 'data-sort': 'score', 'aria-pressed': String(best), text: 'ดึงดูดมาก → น้อย', onclick: () => pick(true)})),
      el('div', {class: 'cards'}, (best ? byScore(all) : all).map(l => el('div', {class: 'card'},
        el('button', {class: 'pic', 'data-open': l.id, onclick() { hide(); open('', l.id); }}, el('img', {src: `assets/layouts/${l.key}.jpg`, alt: '', loading: 'lazy', width: '640', height: '400'}), el('i', {text: l.id}), BASE[l.id] != null ? badge(BASE[l.id]) : null, edited(l.id) ? el('em', {text: 'แก้ไว้แล้ว'}) : null, el('b', {text: l.name})),
        el('button', {class: 'link', 'data-new': l.id, title: 'เริ่มงานใหม่จากแบบตั้งต้น โดยไม่แตะแบบ ' + l.id + ' ที่แก้ไว้', onclick() { create(fromLayout(l.name.slice(0, 60) + ' ' + today(), l.id), true); }}, 'ทำเป็นงานใหม่')))),
      el('h3', {text: 'งานของฉันในเครื่องนี้'}), works,
      el('label', {class: 'link file'}, 'นำเข้าไฟล์ JSON', el('input', {type: 'file', accept: '.json,application/json', onchange: e => importFile(e.target)}))
    ];
  }
  $('#homeB').onclick = () => show();
  // a shared link opens straight into its booth; a reload or a jump between works in this tab does not ask again
  if (!state.temporary && !entered() && !new URLSearchParams(location.search).has('edit')) show(); else { root.hidden = true; enter(); }
  if (state.missing) { show('open'); notice('ไม่พบงานนี้ในเครื่องนี้', 'งานเก็บแยกตามเบราว์เซอร์และเครื่อง\nถ้าสร้างไว้ที่เครื่องอื่น ให้ส่งออก JSON จากเครื่องนั้นแล้วนำเข้าที่นี่'); }
  return {show, hide};
}
