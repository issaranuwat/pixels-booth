// "✨ ภาพสมจริง AI" (Claude, 2026-12-19): turn the current 3D view into a photo-like sample picture.
//   Free path: save the view + copy a ready prompt, open the Gemini app (its own daily free images) and paste there.
//   Key path:  the user's own Gemini or OpenAI API key, kept only in this browser (localStorage), sent straight
//              to Google / OpenAI from the browser. Neither API has a free tier for images (checked Dec 2026),
//              so every picture is billed to the key owner's account. No key is ever stored in this repo.
const STORE = 'pixels.ai.v1';
const MODELS = {
  'gemini-nano-banana-3': {label: 'Gemini · Nano Banana 3', vendor: 'gemini', api: 'interactions', cost: 'ราว $0.034 (≈ 1.2 บาท) ต่อภาพ'},
  'gemini-2.5-flash-image': {label: 'Gemini · 2.5 Flash Image (รุ่นเก่า ปิด มี.ค. 2027)', vendor: 'gemini', api: 'generate', cost: 'ราว $0.039 (≈ 1.4 บาท) ต่อภาพ'},
  'gpt-image-2': {label: 'OpenAI · GPT Image 2 (คุณภาพกลาง)', vendor: 'openai', cost: 'ราว $0.041 (≈ 1.4 บาท) ต่อภาพ 1536 × 1024'}
};
const PRESETS = {
  photo: 'a calm weekday: no people in the frame',
  people: 'a few Thai shoppers browsing the booth and one staff member in a dark polo shirt behind the counter, natural poses, faces not the focus',
  night: 'evening atmosphere: the mall lights are dimmer, the booth lighting glows warmly and the teal LED accents stand out'
};
export function buildPrompt(preset = 'photo', extra = '') {
  return [
    'Turn this 3D render into a realistic, professional photograph of the same pop-up exhibition booth inside a bright, modern shopping mall in Bangkok, Thailand.',
    'Keep the booth exactly as designed: the same layout, furniture, positions, proportions, colours, materials, logos and all text. Do not add, remove or move any furniture, products or signs, and do not invent prices, promotions or new text.',
    'Make every material look real: matte white laminate, light oak wood, graphite metal, clear glass and acrylic, and the teal (#00b5b8) brand accents; the CCTV cameras on display look like real products.',
    'Natural mall lighting with soft reflections on the polished floor and realistic contact shadows; the mall in the background slightly out of focus.',
    'Shot on a full-frame camera from the same viewpoint as the render, sharp and detailed, true-to-life colours.',
    'Scene: ' + (PRESETS[preset] || PRESETS.photo) + '.',
    extra ? 'Also: ' + extra.trim() : ''
  ].filter(Boolean).join('\n');
}
const ratioOf = (w, h) => {   // nearest ratio both APIs accept
  const r = w / h, list = [['16:9', 16 / 9], ['4:3', 4 / 3], ['1:1', 1], ['3:4', 3 / 4], ['9:16', 9 / 16]];
  return list.reduce((a, b) => Math.abs(Math.log(b[1] / r)) < Math.abs(Math.log(a[1] / r)) ? b : a)[0];
};
// first picture anywhere in a JSON reply: Interactions ({type:'image', data}), generateContent (inlineData / inline_data)
export function findImage(o, depth = 0) {
  if (!o || typeof o !== 'object' || depth > 12) return null;
  const inl = o.inlineData || o.inline_data;
  if (inl?.data && /^image\//.test(inl.mimeType || inl.mime_type || 'image/png')) return {data: inl.data, mime: inl.mimeType || inl.mime_type || 'image/png'};
  if (o.type === 'image' && typeof o.data === 'string' && o.data.length > 100) return {data: o.data, mime: o.mime_type || o.mimeType || 'image/png'};
  if (typeof o.b64_json === 'string') return {data: o.b64_json, mime: 'image/png'};
  for (const v of Array.isArray(o) ? o : Object.values(o)) { const f = findImage(v, depth + 1); if (f) return f; }
  return null;
}
const textOf = o => { const t = []; (function walk(v, d) { if (!v || typeof v !== 'object' || d > 12) return; if (typeof v.text === 'string') t.push(v.text); for (const x of Array.isArray(v) ? v : Object.values(v)) walk(x, d + 1); })(o, 0); return t.join(' ').trim(); };
const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });

async function callGemini(model, key, prompt, jpeg, ratio, signal) {
  const data = await b64(jpeg), m = MODELS[model];
  const req = m.api === 'interactions'
    ? {url: 'https://generativelanguage.googleapis.com/v1beta/interactions', headers: {'Api-Revision': '2026-05-20'},
       body: {model, input: [{type: 'text', text: prompt}, {type: 'image', mime_type: 'image/jpeg', data}],
              response_format: {type: 'image', mime_type: 'image/jpeg', aspect_ratio: ratio}}}
    : {url: `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, headers: {},
       body: {contents: [{parts: [{text: prompt}, {inline_data: {mime_type: 'image/jpeg', data}}]}],
              generationConfig: {responseModalities: ['IMAGE'], imageConfig: {aspectRatio: ratio}}}};
  const res = await fetch(req.url, {method: 'POST', signal, headers: {'Content-Type': 'application/json', 'x-goog-api-key': key, ...req.headers}, body: JSON.stringify(req.body)});
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message || `Google ตอบกลับ ${res.status}`);
  const img = findImage(json);
  if (!img) throw new Error(textOf(json) || 'Google ไม่ได้ส่งภาพกลับมา (อาจติดตัวกรองเนื้อหา ลองเปลี่ยนคำสั่ง)');
  return img;
}
async function callOpenAI(model, key, prompt, jpeg, ratio, signal) {
  const f = new FormData();
  f.append('model', model); f.append('image[]', new File([jpeg], 'booth.jpg', {type: 'image/jpeg'})); f.append('prompt', prompt);
  f.append('size', ratio === '1:1' ? '1024x1024' : /^(3:4|9:16)$/.test(ratio) ? '1024x1536' : '1536x1024'); f.append('quality', 'medium');
  const res = await fetch('https://api.openai.com/v1/images/edits', {method: 'POST', signal, headers: {Authorization: 'Bearer ' + key}, body: f});
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error?.message || `OpenAI ตอบกลับ ${res.status}`);
  const img = findImage(json);
  if (!img) throw new Error('OpenAI ไม่ได้ส่งภาพกลับมา');
  return img;
}

// grab(): Promise<Blob> of the current view (PNG, guides hidden); name(): file name stem; toast(msg)
export function setupAIRender({grab, name, toast}) {
  const css = document.createElement('style');
  css.textContent = `
#aiDialog{width:min(980px,96vw);max-height:94dvh;padding:0;border:1px solid #526775;border-radius:16px;background:#142832;color:#fff;font:14px/1.5 "IBM Plex Sans Thai",sans-serif}
#aiDialog::backdrop{background:#07131dd9}
#aiDialog[open]{display:flex;flex-direction:column}
#aiDialog header{display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #ffffff1f}
#aiDialog header b{flex:1;font-size:16px}
#aiDialog .body{overflow:auto;padding:14px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:14px}
#aiDialog .shot{position:relative;border-radius:12px;overflow:hidden;background:#0c1a21;min-height:200px;display:grid;place-items:center}
#aiDialog .shot img{display:block;width:100%;height:auto}
#aiDialog .shot .cap{position:absolute;left:8px;top:8px;background:#000a;border-radius:8px;padding:2px 8px;font-size:12px}
#aiDialog .busy{position:absolute;inset:0;display:none;place-items:center;background:#0c1a21cc;font-weight:600}
#aiDialog .busy.on{display:grid}
#aiDialog .busy i{display:block;width:34px;height:34px;margin:0 auto 8px;border-radius:50%;border:3px solid #ffffff33;border-top-color:#00b5b8;animation:aiSpin 1s linear infinite}
@keyframes aiSpin{to{transform:rotate(360deg)}}
#aiDialog .card{border:1px solid #ffffff1f;border-radius:12px;padding:12px;margin-bottom:12px;background:#ffffff08}
#aiDialog .card h4{margin:0 0 6px;font-size:14px;color:#7fe3e4}
#aiDialog .card p{margin:4px 0;color:#d6e1e6;font-size:13px}
#aiDialog button,#aiDialog a.btn{font:500 13.5px "IBM Plex Sans Thai",sans-serif;border:0;border-radius:9px;padding:8px 12px;color:#fff;background:#193745;cursor:pointer;text-decoration:none;display:inline-block}
#aiDialog .go{background:#007e80}
#aiDialog button:disabled{opacity:.45;cursor:default}
#aiDialog select,#aiDialog input,#aiDialog textarea{font:13px "IBM Plex Sans Thai",sans-serif;color:#fff;background:#0c1a21;border:1px solid #ffffff2e;border-radius:8px;padding:7px 9px;width:100%;box-sizing:border-box}
#aiDialog textarea{min-height:64px;resize:vertical}
#aiDialog .row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}
#aiDialog .chips{display:flex;gap:6px;flex-wrap:wrap}
#aiDialog .chips button[aria-pressed=true]{background:#00b5b8;color:#06252b}
#aiDialog .err{color:#ffb4b4;font-size:13px;margin-top:6px;white-space:pre-wrap}
#aiDialog details summary{cursor:pointer;color:#9fb3bc;font-size:12.5px;margin-top:6px}
#aiDialog label.ck{display:flex;gap:6px;align-items:center;font-size:12.5px;color:#c9d6dc}
#aiDialog label.ck input{width:auto}
@media(max-width:760px){#aiDialog .body{grid-template-columns:1fr}}`;
  document.head.append(css);
  const dlg = document.createElement('dialog'); dlg.id = 'aiDialog'; dlg.setAttribute('aria-label', 'สร้างภาพสมจริงด้วย AI');
  dlg.innerHTML = `
<header><b>✨ ภาพสมจริงด้วย AI</b><button class="x" aria-label="ปิด">ปิด</button></header>
<div class="body">
  <div>
    <div class="shot"><img class="pic" alt="ภาพจากมุมที่เห็นอยู่"><span class="cap">ภาพจากมุมนี้</span><div class="busy"><div><i></i><span class="bt">กำลังสร้างภาพ…</span><br><button class="stop">ยกเลิก</button></div></div></div>
    <div class="row resultRow" hidden><a class="btn go dl" download>⬇ ดาวน์โหลดภาพ AI</a><button class="back">ดูภาพเดิม</button></div>
    <p style="font-size:12px;color:#9fb3bc;margin:8px 2px 0">ภาพจาก AI เป็นภาพตัวอย่างเพื่อดูบรรยากาศเท่านั้น รายละเอียด ขนาด และตัวหนังสืออาจเพี้ยนจากแบบจริง ใช้แปลนที่ส่งออกสำหรับงานผลิต</p>
  </div>
  <div>
    <div class="card"><h4>บรรยากาศ</h4>
      <div class="chips"><button data-p="photo" aria-pressed="true">ภาพถ่ายในห้าง</button><button data-p="people" aria-pressed="false">มีลูกค้าเดินชม</button><button data-p="night" aria-pressed="false">ช่วงค่ำ ไฟบูธเด่น</button></div>
      <details><summary>ดู / แก้คำสั่งที่จะส่งให้ AI</summary><textarea class="prompt" spellcheck="false"></textarea></details>
    </div>
    <div class="card"><h4>ทางฟรี · ใช้แอป Gemini</h4>
      <p>1. กดปุ่มด้านล่าง: บันทึกภาพมุมนี้ + คัดลอกคำสั่ง<br>2. ในหน้า Gemini แนบรูปที่บันทึกไว้ แล้ววางคำสั่ง (Ctrl/⌘ + V) กดส่ง</p>
      <p style="color:#9fb3bc">ฟรีตามโควตาภาพต่อวันของบัญชี Google ของคุณ</p>
      <div class="row"><button class="go free">⬇ บันทึกภาพ + คัดลอกคำสั่ง</button><a class="btn gem" href="https://gemini.google.com/app" target="_blank" rel="noopener">เปิด Gemini ↗</a></div>
    </div>
    <div class="card"><h4>สร้างในหน้านี้เลย · ใช้ API key ของคุณเอง</h4>
      <div class="row"><select class="model"></select></div>
      <div class="row"><input class="key" type="password" autocomplete="off" spellcheck="false" placeholder="วาง API key ที่นี่"></div>
      <div class="row"><label class="ck"><input type="checkbox" class="remember"> จำคีย์ไว้ในเบราว์เซอร์เครื่องนี้</label><button class="forget" hidden>ลบคีย์ที่จำไว้</button></div>
      <p class="cost"></p>
      <p style="color:#9fb3bc">คีย์ส่งตรงจากเครื่องนี้ไปที่ Google / OpenAI เท่านั้น ไม่ผ่านเว็บนี้และไม่ถูกเก็บในไฟล์ของเว็บ · API ของทั้งสองเจ้าไม่มีโควตาภาพฟรี คิดเงินจากบัญชีเจ้าของคีย์ทุกภาพ</p>
      <div class="row"><button class="go make">✨ สร้างภาพ</button></div>
      <div class="err" role="alert"></div>
    </div>
  </div>
</div>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s);
  const saved = JSON.parse(localStorage.getItem(STORE) || '{}');
  let preset = 'photo', shot = null, shotURL = '', aiURL = '', ctl = null, edited = false;
  $('.model').innerHTML = Object.entries(MODELS).map(([id, m]) => `<option value="${id}">${m.label}</option>`).join('');
  $('.model').value = MODELS[saved.model] ? saved.model : 'gemini-nano-banana-3';
  const keyFor = () => (saved.keys || {})[MODELS[$('.model').value].vendor] || '';
  const showKey = () => { $('.key').value = keyFor(); $('.remember').checked = !!keyFor(); $('.forget').hidden = !keyFor();
    const m = MODELS[$('.model').value]; $('.cost').textContent = 'ค่าใช้จ่าย: ' + m.cost + ' (ตามหน้าราคาของ' + (m.vendor === 'gemini' ? ' Google' : ' OpenAI') + ' ธ.ค. 2026)';
    $('.key').placeholder = m.vendor === 'gemini' ? 'วาง Gemini API key (สร้างได้ที่ Google AI Studio)' : 'วาง OpenAI API key'; };
  const persist = () => localStorage.setItem(STORE, JSON.stringify(saved));
  const setPrompt = () => { if (!edited) $('.prompt').value = buildPrompt(preset); };
  const showPic = url => { $('.pic').src = url; $('.cap').textContent = url === aiURL ? 'ภาพจาก AI' : 'ภาพจากมุมนี้'; $('.resultRow').hidden = !aiURL; $('.back').textContent = url === aiURL ? 'ดูภาพเดิม' : 'ดูภาพ AI'; };
  const busy = (on, msg) => { $('.busy').classList.toggle('on', on); if (msg) $('.bt').textContent = msg; $('.make').disabled = on; };
  async function jpegOf(blob) {   // ≤ 1536 px wide JPEG keeps the upload small
    const bmp = await createImageBitmap(blob), s = Math.min(1, 1536 / bmp.width), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return {blob: await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)), w: c.width, h: c.height};
  }
  const save = (blob, file) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); };

  dlg.querySelectorAll('.chips button').forEach(b => b.onclick = () => {
    preset = b.dataset.p; dlg.querySelectorAll('.chips button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); edited = false; setPrompt();
  });
  $('.prompt').oninput = () => { edited = true; };
  $('.model').onchange = () => { saved.model = $('.model').value; persist(); showKey(); $('.err').textContent = ''; };
  $('.remember').onchange = () => { const v = MODELS[$('.model').value].vendor; saved.keys = saved.keys || {};
    if ($('.remember').checked && $('.key').value.trim()) saved.keys[v] = $('.key').value.trim(); else delete saved.keys[v]; persist(); $('.forget').hidden = !saved.keys[v]; };
  $('.forget').onclick = () => { const v = MODELS[$('.model').value].vendor; if (saved.keys) delete saved.keys[v]; persist(); showKey(); toast('ลบคีย์ออกจากเบราว์เซอร์นี้แล้ว'); };
  $('.x').onclick = () => { ctl?.abort(); dlg.close(); };
  $('.stop').onclick = () => ctl?.abort();
  $('.back').onclick = () => showPic($('.pic').src === aiURL ? shotURL : aiURL);
  $('.free').onclick = async () => {
    save(shot, name() + '.png');
    const text = $('.prompt').value;
    try { await navigator.clipboard.writeText(text); toast('บันทึกภาพแล้ว + คัดลอกคำสั่งแล้ว · เปิด Gemini แนบรูป แล้ววางคำสั่ง', 4200); }
    catch { $('.prompt').closest('details').open = true; $('.prompt').select(); toast('บันทึกภาพแล้ว · คัดลอกคำสั่งในช่องที่เลือกไว้ (Ctrl/⌘ + C)', 4200); }
  };
  $('.make').onclick = async () => {
    const model = $('.model').value, m = MODELS[model], key = $('.key').value.trim();
    $('.err').textContent = '';
    if (!key) { $('.err').textContent = 'ใส่ API key ก่อน หรือใช้ทางฟรีผ่านแอป Gemini ด้านบน'; $('.key').focus(); return; }
    if ($('.remember').checked) { saved.keys = saved.keys || {}; saved.keys[m.vendor] = key; persist(); $('.forget').hidden = false; }
    ctl = new AbortController(); const t0 = performance.now();
    const tick = setInterval(() => busy(true, 'กำลังสร้างภาพ… ' + Math.round((performance.now() - t0) / 1000) + ' วินาที'), 1000);
    busy(true, 'กำลังส่งภาพให้ AI…');
    try {
      const j = await jpegOf(shot), ratio = ratioOf(j.w, j.h), prompt = $('.prompt').value;
      const img = await (m.vendor === 'gemini' ? callGemini : callOpenAI)(model, key, prompt, j.blob, ratio, ctl.signal);
      const bytes = Uint8Array.from(atob(img.data), c => c.charCodeAt(0)), out = new Blob([bytes], {type: img.mime});
      if (aiURL) URL.revokeObjectURL(aiURL);
      aiURL = URL.createObjectURL(out); $('.dl').href = aiURL; $('.dl').download = name() + '-AI.' + (img.mime.split('/')[1] || 'png').replace('jpeg', 'jpg');
      showPic(aiURL); toast('ได้ภาพแล้ว');
    } catch (e) {
      $('.err').textContent = e.name === 'AbortError' ? 'ยกเลิกแล้ว' : e instanceof TypeError ? 'ติดต่อ ' + (m.vendor === 'gemini' ? 'Google' : 'OpenAI') + ' ไม่ได้ (เน็ตหรือการเชื่อมต่อ): ' + e.message : 'สร้างภาพไม่ได้: ' + e.message;
    } finally { clearInterval(tick); busy(false); ctl = null; }
  };

  async function open() {
    shot = await grab();
    if (aiURL) { URL.revokeObjectURL(aiURL); aiURL = ''; }
    if (shotURL) URL.revokeObjectURL(shotURL);
    shotURL = URL.createObjectURL(shot); showPic(shotURL);
    setPrompt(); showKey(); $('.err').textContent = '';
    if (!dlg.open) dlg.showModal();
  }
  return {open, dialog: dlg};
}
