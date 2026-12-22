// Small in-page dialogs (instead of the browser's alert / prompt / confirm) in the page's own look.
export const $ = s => document.querySelector(s);
export function el(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && k !== 'list' && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter(k => k != null && k !== false)); return e;
}
export const icon = (name, size = 18) => {
  const P = {eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>', link: '<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7L12 7"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7L12 17"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>', wand: '<path d="M5 19L16 8M14 4v3M19 9h-3M18.5 4.5l-2 2"/>',
    star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>', play: '<path d="M7 5l12 7-12 7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', check: '<path d="M4 12l5 5L20 6"/>', money: '<path d="M4 5h16v14H4z"/><path d="M4 10h16M9 5v14"/>', ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7 13l2 2M10 10l2 2M13 7l2 2"/>',
    file: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v5h4M9 13h6M9 17h6"/>', plus: '<path d="M12 5v14M5 12h14"/>', trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', copy: '<path d="M9 9h11v11H9z"/><path d="M5 15H4V4h11v1"/>', warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v5M12 17.5v.5"/>'};
  const t = document.createElement('span'); t.className = 'ic'; t.setAttribute('aria-hidden', 'true');
  t.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${P[name] || ''}</svg>`; return t;
};
// opens a dialog, resolves with the value of the button pressed (undefined = closed)
export function dialog({title, body = [], actions = [['ตกลง', true, 'main']], cls = ''}) {
  return new Promise(done => {
    let value; const d = el('dialog', {class: 'px ' + cls, 'aria-label': title});
    const finish = v => { value = v; d.close(); };
    d.append(el('header', {}, el('h2', {text: title}), el('button', {class: 'x', 'aria-label': 'ปิด', onclick: () => finish(undefined)}, icon('close'))), el('div', {class: 'body'}, body),
      actions.length ? el('footer', {}, actions.map(([label, v, kind]) => el('button', {class: kind || '', text: label, onclick: () => finish(typeof v === 'function' ? v() : v)}))) : null);
    d.addEventListener('close', () => { d.remove(); done(value); });
    document.body.append(d); d.showModal();
    (d.querySelector('input,textarea') || d.querySelector('footer .main') || d.querySelector('footer button'))?.focus();
  });
}
export const notice = (title, text) => dialog({title, body: String(text || '').split('\n').filter(Boolean).map(t => el('p', {text: t}))});
export const ask = (title, text, yes = 'ตกลง', danger = false) => dialog({title, body: String(text || '').split('\n').filter(Boolean).map(t => el('p', {text: t})), actions: [['ยกเลิก', false], [yes, true, danger ? 'danger' : 'main']]});
export function askText(title, {label = '', value = '', ok = 'ตกลง', max = 100} = {}) {
  const input = el('input', {type: 'text', maxlength: String(max), value, 'aria-label': label || title});
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); input.closest('dialog').querySelector('footer .main').click(); } });
  return dialog({title, body: [el('label', {class: 'field'}, label ? el('span', {text: label}) : null, input)], actions: [['ยกเลิก', undefined], [ok, () => input.value.trim() || undefined, 'main']]});
}
// every static dialog closes with its ✕ and with a click on the dark area around it
export function wireDialogs() {
  for (const d of document.querySelectorAll('dialog.px')) if (!d.dataset.wired) {
    d.dataset.wired = '1'; d.querySelector('.x')?.addEventListener('click', () => d.close());
    d.addEventListener('pointerdown', e => { if (e.target !== d) return; const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); });
  }
}
