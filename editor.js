import {inventory} from './inventory.js';
import * as THREE from 'three';
import {TransformControls} from 'three/addons/controls/TransformControls.js';

const sizes = {
  cart:['เคาน์เตอร์',2.04,1.04], oldCtr:['เคาน์เตอร์ BL-02',1.4,.55],
  stool1:['เก้าอี้ 1',.39,.39], stool2:['เก้าอี้ 2',.39,.39],
  plant:['ต้นไม้',.26,.26], palm1:['ปาล์ม 1',.3,.3], palm2:['ปาล์ม 2',.3,.3],
  bin:['ถังขยะ',.24,.24], brochure:['ชั้นโบรชัวร์',.3,.3],
  bl01:['ตู้ BL-01',2.1,.45], tv:['ขาทีวี',.8,.6],
  pole:['เสากล้อง',.42,.42], totem:['เสาระแนง',.56,.36]
};

// furniture colours (null = as designed)
export const TINTS = [
  ['', 'ตามแบบ', null], ['white', 'ขาวด้าน', 0xf2f1ed], ['cream', 'ครีม', 0xe6ddcc], ['greige', 'เทาอุ่น', 0xa9a398],
  ['graphite', 'กราไฟต์', 0x2b2e34], ['black', 'ดำ', 0x161719], ['sage', 'เขียวเสจ', 0x95a28c], ['teal', 'เขียว CI', 0x00b5b8],
  ['oak', 'ไม้โอ๊ก', 'oak'], ['walnut', 'วอลนัท', 'walnut'],
  // whole finishes (taken from the furniture catalogue's materials)
  ['marble', 'หินอ่อนขาว', 'mat:marble'], ['darkMarble', 'หินอ่อนดำ', 'mat:darkMarble'], ['concrete', 'ปูนเปลือย', 'mat:concrete'],
  ['linen', 'ผ้าลินินครีม', 'mat:linen'], ['charcoal', 'ผ้าเทาเข้ม', 'mat:charcoal'], ['leather', 'หนังคาราเมล', 'mat:leather'],
  ['rattan', 'หวายสาน', 'mat:rattan'], ['brass', 'ทองเหลือง', 'mat:brass'], ['steel', 'สเตนเลส', 'mat:steel'],
  ['ash', 'ไม้แอชสีอ่อน', 'mat:ash'], ['terrazzo', 'หินขัดเทอราซโซ', 'mat:terrazzo'], ['champagne', 'โลหะแชมเปญ', 'mat:champagne'], ['gloss', 'ขาวเงา', 'mat:gloss']
];
const SWATCH = {oak:'#c9a57a', walnut:'#6f5340', marble:'linear-gradient(135deg,#f4f2ee 40%,#b9b6b0 50%,#f4f2ee 60%)', darkMarble:'linear-gradient(135deg,#26272a 40%,#bdb6aa 50%,#26272a 60%)',
  concrete:'#9c9a95', linen:'#e9e3d6', charcoal:'#4a4c50', leather:'#7b4b2e', rattan:'repeating-linear-gradient(45deg,#c79b66 0 3px,#9c7446 3px 6px)', brass:'linear-gradient(135deg,#e6c98a,#9c7636)', steel:'linear-gradient(135deg,#f2f3f4,#9aa0a6)',
  ash:'#efe2cc', terrazzo:'radial-gradient(circle at 30% 30%,#8f8a82 0 2px,transparent 3px),radial-gradient(circle at 70% 60%,#c9a57a 0 2px,transparent 3px),#ece8e1', champagne:'linear-gradient(135deg,#efdcb6,#a8916a)', gloss:'linear-gradient(135deg,#ffffff,#dcdcd8)'};
const FLAT = ['platform','laminate','portal','cove','cat_rugRound','cat_rugRect','cat_floorDecal','cat_cableCover'];
// groups that never warn about overlaps: rugs lie under things, roofs and hanging lights sit above them
const NOCLASH = ['พรม','หลังคาและเพดาน'];
const isFlat = i => FLAT.includes(i.type) || NOCLASH.includes(i.group) || /^cat_(pendant|trackSpot|haloRing|hanging)/.test(i.type);
// usable area: the 3 × 3 m booth by default, wider when the style panel picks a bigger booth
const bounds = () => globalThis.boothBounds || {minX: -1.4, maxX: 1.4, minZ: -1.4, maxZ: 1.4};

export function createEditor({scene, canvas, perspective, controls, place, assets, layouts, setLayout, invalidate, toggle}) {
  const panel = document.querySelector('#tools');
  const picker = panel.querySelector('select');
  const button = document.querySelector('#arrange');
  const camera = new THREE.OrthographicCamera(-2,2,2,-2,.1,10);
  camera.position.set(0,5,0);
  camera.up.set(0,0,-1);
  camera.lookAt(0,0,0);
  const grid = new THREE.GridHelper(2.8,28,0x207672,0x506768);
  grid.material.transparent = true;
  grid.material.opacity = .26;
  grid.position.y = .045;
  const frame = new THREE.Group();
  const border = new THREE.MeshBasicMaterial({color:0x00fff0,depthTest:false,transparent:true,toneMapped:false});
  for (let i=0;i<4;i++) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(),border);
    edge.renderOrder=100;
    frame.add(edge);
  }
  const marker = new THREE.Mesh(new THREE.ConeGeometry(.06,.1,3),new THREE.MeshBasicMaterial({color:0x00fff0,depthTest:false,transparent:true}));
  marker.rotation.x = Math.PI/2;
  marker.renderOrder = 101;
  const guides = new THREE.Group();
  guides.add(grid,frame,marker);
  guides.visible = false;
  scene.add(guides);
  const projection=document.querySelector('#projection');
  const orbit=document.querySelector('#orbit');
  let spatial=true, orbitOnly=false;
  const outline=new THREE.Box3Helper(new THREE.Box3(),0x00fff0);
  outline.material.depthTest=false;
  outline.material.depthWrite=false;
  outline.material.transparent=true;
  outline.material.toneMapped=false;
  outline.renderOrder=102;
  guides.add(outline);
  function mode(){
    orbit.hidden=!spatial;
    orbit.setAttribute('aria-pressed',String(orbitOnly));
    projection.textContent=spatial?'มุมบน':'จัดใน 3D';
    grid.visible=!spatial;
    toggle(active,spatial);
    resize();
    update();
  }
  projection.onclick=()=>{
    orbitOnly=false;
    setView(spatial?'plan':'3d');
  };
  orbit.onclick=()=>{
    finish();
    orbitOnly=!orbitOnly;
    orbit.setAttribute('aria-pressed',String(orbitOnly));
  };

  const library=document.querySelector('#library');
  const stock=document.querySelector('#stock');
  const search=library.querySelector('input');
  const support=document.querySelector('#support');
  const history=[], future=[], memory=new Map();
  // every undo step holds the arranged items AND the floor / wall / booth-size style of the layout
  const studio=()=>assets.studio;
  const state=()=>({items:snapshot(),style:studio()?.get(layout.id)||null});
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  let pinned=false;
  let items=[], selected, layout, scale, drag, templates, active=false, saved=true, note='', noteSeen='', noteUntil=0, quickDirty=true, placing=null;
  // multi-selection: `selected` is the main piece (panel, numbers), `selection` holds every picked piece
  const selection=new Set();
  const groupOf=i=>i?.gid?items.filter(j=>j.gid===i.gid&&!j.removed):[i];
  const roots=()=>{const sel=[...selection].filter(i=>i&&!i.removed);return sel.filter(i=>!sel.some(j=>j!==i&&descendants(j).has(i)));};
  const anyLocked=()=>[...selection].some(i=>i.locked);
  function setSelection(list,primary){
    selection.clear();
    for(const i of list) if(i) selection.add(i);
    if(primary) selected=primary;
    else if(!selection.has(selected)) selected=[...selection][0]||selected;
    if(selected) selection.add(selected);
    if(picker&&selected) picker.value=selected.id;
    update();
  }
  const plans=document.querySelector('#editPlan');
  plans.replaceChildren(...layouts.map(l=>new Option('แบบ '+l.id,l.id)));
  plans.onchange=()=>{
    finish();
    library.hidden=true;
    history.length=future.length=0;
    pinned=false;
    setLayout(plans.value);
    refreshMenus();
  };
  const key=()=>'pixels.studio.v2.'+layout.id;
  const vector=()=>new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0);
  const find=id=>items.find(i=>i.id===id);
  const fine=i=>['ของบนโต๊ะ','ของติดผนัง','สินค้า'].includes(i.group);
  const baseHeight={cart:.958,oldCtr:.89,bl01:.84};
  // ---- colour (tint) per item: swaps eligible materials, originals kept in userData ----
  const tintCache=new Map(), orig=new WeakMap();
  function eligible(m,o){
    if(o.isInstancedMesh||!m||Array.isArray(m)||!m.isMeshStandardMaterial||m.transparent||m.toneMapped===false) return false;
    if((m.transmission||0)>0.1||m.metalness>0.8) return false;
    if(m.map&&(m.map.isCanvasTexture||m.map.isVideoTexture)) return false;
    if(m.emissive&&m.emissive.getHex()&&m.emissiveIntensity>0.05) return false;
    const c=m.color; return .2126*c.r+.7152*c.g+.0722*c.b>.012;
  }
  function tinted(m,tint){
    const k=m.uuid+tint;
    if(!tintCache.has(k)){
      const t=TINTS.find(x=>x[0]===tint), n=m.clone();
      if(String(t[2]).startsWith('mat:')){ tintCache.set(k,assets.materials?.[t[2].slice(4)]||m); return tintCache.get(k); }
      if(t[2]==='oak'||t[2]==='walnut'){n.map=assets.oakTex;n.color.set(t[2]==='oak'?0xffffff:0x7d5c43);n.roughness=.5;n.metalness=0;}
      else {n.map=null;n.color.set(t[2]);if(n.sheen)n.sheenColor=new THREE.Color(t[2]).lerp(new THREE.Color(0xffffff),.4);}
      n.needsUpdate=true; tintCache.set(k,n);
    }
    return tintCache.get(k);
  }
  function applyTint(item){
    for(const p of item.parts) p.object.traverse(o=>{
      if(!o.isMesh) return;
      if(!orig.has(o)) orig.set(o,o.material);
      const m=orig.get(o);
      o.material=item.tint&&eligible(m,o)?tinted(m,item.tint):m;
    });
  }
  const tintable=i=>i&&!['สินค้า','โครงสร้าง','ต้นไม้','ไฟส่องสว่าง','พรม'].includes(i.group)&&!/กล้อง|โลโก้|ป้าย|จอ|โบรชัวร์|ไฟ|SMART|LIVE|วิดีโอ|หุ่น|พรม|ต้นไม้|ปาล์ม|แท็บเล็ต|NVR|MacBook|สติกเกอร์|ทีวี|ถังดับเพลิง|ธง|เจล|ปลั๊ก|กระดิ่ง|เครื่องรับ|เราเตอร์|มือถือ|บ้านจำลอง|ราง/.test(i.name);
  function restore() {
    for(const item of items) for(const part of item.parts){
      if(item.copy) scene.remove(part.object);
      else {
        part.object.position.copy(part.position);
        part.object.quaternion.copy(part.rotation);
        part.object.scale.copy(part.scale);
        part.object.visible=part.visible;
        part.object.traverse(o=>{if(o.isMesh&&orig.has(o))o.material=orig.get(o);});
        part.object.updateMatrixWorld(true);
      }
    }
    items=[];
  }
  function makeItem(type,id,copy=false) {
    const definition=templates.get(type);
    const box=new THREE.Box3();
    const parts=definition.parts.map(source=>{
      source.updateWorldMatrix(true,true);
      const object=copy?source.clone(true):source;
      if(copy){
        const src=[];source.traverse(o=>{if(o.isMesh)src.push(o);});
        let k=0;object.traverse(o=>{if(o.isMesh){const so=src[k++];if(so&&orig.has(so))o.material=orig.get(so);}});
      }
      if(copy){
        source.matrixWorld.decompose(object.position,object.quaternion,object.scale);
        object.visible=true;
        scene.add(object);
      }
      if(!object.isLight) box.expandByObject(object);
      return {object,position:object.position.clone(),rotation:object.quaternion.clone(),scale:object.scale.clone(),visible:object.visible,
        world:object.getWorldPosition(vector()),worldRotation:object.getWorldQuaternion(new THREE.Quaternion()),
        inverse:object.parent.getWorldQuaternion(new THREE.Quaternion()).invert()};
    });
    const center=box.getCenter(vector()), size=box.getSize(vector());
    const original=layout.place[type];
    const dims=sizes[type];
    const base=[center.x,center.z,0,box.isEmpty()?0:box.min.y];
    if(original) base.splice(0,3,original[0],original[1],original[2]||0);
    if(type==='cart') base.splice(0,2,0,.35);
    const name=definition.name+(copy?' · '+id.split('_').at(-1):'');
    const w=dims?.[1]||Math.max(.045,size.x), d=dims?.[2]||Math.max(.045,size.z), h=baseHeight[type]!==undefined?baseHeight[type]-base[3]:size.y;
    const feet=[]; for(const p of parts) p.object.traverse(o=>{if(o.isMesh&&o.userData.base) feet.push(o);});
    return {...definition,id,type,copy,name,parts,base,pose:base.slice(),parent:copy?'':definition.parent,w,d,h,w0:w,d0:d,h0:h,sx:1,sy:1,sz:1,feet,wall:false};
  }
  const qa=new THREE.Quaternion(), qb=new THREE.Quaternion(), qt=new THREE.Quaternion(), eu=new THREE.Euler();
  function renderItem(item){
    const [x,z,angle,y]=item.pose;
    const rotation=new THREE.Quaternion().setFromAxisAngle(up,angle-item.base[2]);
    // tilt (rotation X / Z) in the piece's own axes, about the middle of its height
    const tilt=item.rx||item.rz, mid=tilt?item.h0/2:0;
    if(tilt){
      qb.setFromAxisAngle(up,item.base[2]); qt.setFromEuler(eu.set(item.rx||0,0,item.rz||0));
      rotation.multiply(qb).multiply(qt).multiply(qa.copy(qb).invert());
    }
    const origin=new THREE.Vector3(item.base[0],item.base[3]+mid,item.base[1]);
    for(const p of item.parts){
      const world=p.world.clone().sub(origin).applyQuaternion(rotation).add(new THREE.Vector3(x,y+mid,z));
      p.object.position.copy(p.object.parent.worldToLocal(world));
      p.object.quaternion.copy(p.inverse).multiply(rotation).multiply(p.worldRotation);
      p.object.visible=p.visible&&!item.removed&&!item.hidden;
      p.object.scale.set(p.scale.x*(item.sx||1),p.scale.y*(item.sy||1),p.scale.z*(item.sz||1));   // stretched walls, frames…
      p.object.updateMatrixWorld(true);
    }
    // bases hide on the wall; a base that is itself one of the parts also follows removed / hidden
    for(const o of item.feet||[]){ const p=item.parts.find(p=>p.object===o); o.visible=!item.wall&&(!p||(p.visible&&!item.removed&&!item.hidden)); }
    item.w=item.w0*(item.sx||1); item.h=item.h0*(item.sy||1); item.d=item.d0*(item.sz||1);
    if(item.tint!==undefined&&tintable(item)) applyTint(item);
  }
  function snapshot(){
    const k=v=>v&&Math.abs(v-1)>1e-4?Math.round(v*1e4)/1e4:undefined;
    const t=v=>v?Math.round(v*1e4)/1e4:undefined;
    return items.map(({id,type,pose,parent,removed,removedBy,tint,sx,sy,sz,gid,locked,hidden,rx,rz,wall})=>({id,type,pose:[...pose],parent,removed:!!removed,removedBy,tint:tint||undefined,
      sx:k(sx),sy:k(sy),sz:k(sz),gid:gid||undefined,locked:locked||undefined,hidden:hidden||undefined,rx:t(rx),rz:t(rz),wall:wall||undefined}));
  }
  function build(data){
    restore();
    for(const t of templates.values()) if(t.inPlan) items.push(makeItem(t.id,t.id));
    for(const record of data||[]){
      if(!templates.has(record.type)||record.pose?.length!==4||!record.pose.every(Number.isFinite)) continue;
      let item=find(record.id);
      if(!item && record.id.startsWith('copy_')){
        item=makeItem(record.type,record.id,true);
        items.push(item);
      }
      if(item) Object.assign(item,{pose:[...record.pose],removed:record.removed,parent:record.parent,removedBy:record.removedBy,tint:record.tint||'',
        sx:record.sx||1,sy:record.sy||1,sz:record.sz||1,gid:record.gid||'',locked:!!record.locked,hidden:!!record.hidden,rx:record.rx||0,rz:record.rz||0,wall:!!record.wall});
    }
    // Earlier saves detached counter signs at platform level during deletion.
    for(const item of items){
      if(item.parent || item.removed || Math.abs(item.pose[3]-.04)>.001) continue;
      if(!/^(front|large|heroCard|label[0-9]+)$/.test(item.type)) continue;
      const base=find(templates.get(item.type).parent);
      if(!base?.removed) continue;
      item.parent=base.id;
      item.removed=true;
      item.removedBy=base.id;
      item.pose[3]=item.base[3]+base.pose[3]-base.base[3];
    }
    items.forEach(renderItem);
    invalidate();
  }
  function load(current){
    layout=current;
    templates=inventory(current,place,assets);
    if(!memory.has(key())){
      try {
        const data=JSON.parse(localStorage.getItem(key()));
        if(Array.isArray(data)) memory.set(key(),data);
        else {
          const legacy=JSON.parse(localStorage.getItem('pixels.arrange.v1.'+current.id));
          if(legacy){
            build();
            for(const [id,pose] of Object.entries(legacy)){
              const item=find(id);
              if(item && pose.length===3 && pose.every(Number.isFinite)) relocate(item,[...pose,item.pose[3]]);
            }
            memory.set(key(),snapshot());
          }
        }
      } catch {saved=false;}
    }
    build(memory.get(key()));
    button.disabled=false;
  }
  function visible(i){
    return !i.removed && i.parts.some(({object})=>{
      if(object.isLight) return false;
      for(let p=object;p;p=p.parent) if(!p.visible) return false;
      return true;
    });
  }
  function descendants(item){
    const result=new Set([item]);
    for(const parent of result) for(const child of items) if(child.parent===parent.id) result.add(child);
    return result;
  }
  function relocate(item,pose){
    const [x,z,a,y]=item.pose;
    const delta=pose[2]-a, c=Math.cos(delta), s=Math.sin(delta);
    for(const child of descendants(item)){
      const [u,v,b,h]=child.pose;
      child.pose=[pose[0]+(u-x)*c+(v-z)*s,pose[1]+(v-z)*c-(u-x)*s,b+delta,h+pose[3]-y];
      renderItem(child);
    }
  }
  function store(data){
    memory.set(key(),data);
    try {localStorage.setItem(key(),JSON.stringify(data));saved=true;} catch {saved=false;}
  }
  function commit(before){
    const now=state();
    if(before && !same(before,now)){
      history.push(before);
      if(history.length>100) history.shift();
      future.length=0;
    }
    store(now.items);
    update();
  }
  // put a whole state back (undo / redo): items, and the style if it differs
  function applyState(st){
    const keep=[...selection].map(i=>i.id), main=selected?.id, shown=new Set(items.filter(visible).map(i=>i.id));
    store(st.items);
    if(st.style && studio() && !same(st.style,studio().get(layout.id))){
      studio().set(layout.id,st.style);
      assets.restyle?.();          // the page re-places the layout, re-applies the style and reloads the items
    } else build(st.items);
    // keep what was selected; else select the pieces this step brought back (undo of a delete); else nothing
    let list=keep.map(find).filter(i=>i&&visible(i));
    if(!list.length){ const back=items.filter(i=>visible(i)&&!shown.has(i.id)); list=back.filter(i=>!back.some(j=>j!==i&&j.id===i.parent)); }
    const primary=list.find(i=>i.id===main)||list[0];
    refreshMenus(primary?primary.id:null);
    if(primary) setSelection(list,primary);
  }
  function undo(){ if(!history.length) return; finish(); future.push(state()); applyState(history.pop()); }
  function redo(){ if(!future.length) return; finish(); history.push(state()); applyState(future.pop()); }
  // the style panel reports its state just before each change, so it joins the same history
  function recordStyle(prev){
    if(!layout||!prev) return;
    history.push({items:snapshot(),style:prev});
    if(history.length>100) history.shift();
    future.length=0;
  }
  function refreshMenus(id,keep=false){
    const available=items.filter(visible);
    const hidden=items.filter(i=>i.hidden&&!i.removed);
    // id === null: nothing selected (clicked on empty space); undefined: fall back to the first piece
    selected=id===null?undefined:available.find(i=>i.id===id)||hidden.find(i=>i.id===id)||available[0];
    picker.replaceChildren();
    if(!selected) picker.append(new Option('— ไม่ได้เลือก —',''));
    const label=i=>(i.locked?'🔒 ':'')+(i.gid?'▣ ':'')+i.name;
    for(const group of new Set(available.map(i=>i.group))){
      const section=document.createElement('optgroup');
      section.label=group;
      for(const i of available.filter(i=>i.group===group)) section.append(new Option(label(i),i.id));
      picker.append(section);
    }
    if(hidden.length){
      const section=document.createElement('optgroup'); section.label='ซ่อนอยู่ ('+hidden.length+')';
      for(const i of hidden) section.append(new Option('◌ '+label(i),i.id));
      picker.append(section);
    }
    if(keep){ for(const i of [...selection]) if(!items.includes(i)||i.removed) selection.delete(i); }
    else { selection.clear(); if(selected) for(const i of groupOf(selected)) if(i&&(visible(i)||i===selected)) selection.add(i); }
    if(!selected) selection.clear();
    if(selected) selection.add(selected);
    picker.value=selected?.id||'';
    support.replaceChildren(new Option('พื้นบูธ',''));
    if(selected){
      const children=descendants(selected);
      for(const i of available) if(!children.has(i)&&(i.top||i.group==='โครงสร้าง'||i.group==='ผนังและกั้นห้อง'||i.group==='ไม้ระแนง'||i.group==='หลังคาและเพดาน'||i.id===selected.parent||i.type==='panel')){
        support.append(new Option('ติดกับ '+i.name,i.id));
      }
      support.value=selected.parent||'';
    }
    for(const el of panel.querySelectorAll('select,button:not(#undo,#redo,#reset,#toolMin,#more,#showAll)')) el.disabled=!selected;
    picker.disabled=false;
    update();
    if(active) resize();
  }
  let libGroup='';
  function catalog(){
    stock.replaceChildren();
    const query=search.value.trim().toLowerCase();
    // category tabs, like a home-design game
    const chips=document.createElement('nav'); chips.className='chips';
    // tags (e.g. "ของจำเป็นในบูธ") come first: a piece can sit in its own group and in a tag tab
    const tagged=[...new Set([...templates.values()].flatMap(t=>t.tags||[]))];
    const all=[...new Set([...tagged,...[...templates.values()].map(t=>t.group)])];
    for(const [id,label] of [['','ทั้งหมด'],...all.map(g=>[g,g])]){
      const b=document.createElement('button'); b.textContent=label; b.setAttribute('aria-pressed',String(libGroup===id));
      b.onclick=e=>{e.stopPropagation();libGroup=id;catalog();stock.scrollTop=0;};
      chips.append(b);
    }
    stock.append(chips);
    const groups=new Map();
    for(const t of templates.values()){
      if(!t.name.toLowerCase().includes(query)) continue;
      const tagged=!query&&libGroup&&(t.tags||[]).includes(libGroup);
      if(libGroup&&t.group!==libGroup&&!query&&!tagged) continue;
      const sec=tagged?libGroup:t.group;
      if(!groups.has(sec)){
        const heading=document.createElement('h3');
        heading.textContent=sec;
        const section=document.createElement('div');
        stock.append(heading,section);
        groups.set(sec,section);
      }
      const add=document.createElement('button');
      const count=items.filter(i=>i.type===t.id&&!i.removed).length;
      const pic=document.createElement('img');
      pic.alt=''; pic.loading='lazy'; pic.decoding='async';
      // pieces split off their host (TV screen, pole camera, leaflets…) still belong in the host's picture
      const extra=[...templates.values()].filter(c=>c.parent===t.id&&/^(standScreen|poleCam|totemCam|slatCam|archLogo|leaflet[0-9])$/.test(c.id)).flatMap(c=>c.parts);
      assets.thumb?.(extra.length?{...t,parts:[...t.parts,...extra]}:t,pic);
      const name=document.createElement('span');
      name.className='nm'; name.textContent=t.name;
      const label=document.createElement('span');
      label.className='ct'; label.textContent=count?'มีในแปลน '+count+' ชิ้น · ＋ เพิ่มอีก':'＋ เพิ่ม';
      add.title=t.detail||t.name;
      add.append(pic,name,label);
      add.onclick=()=>startPlace(insert(t.id));
      groups.get(sec).append(add);
    }
    if(!groups.size) stock.append('ไม่พบรายการ');
  }
  function insert(type,quiet=false){
    const before=state();
    const deleted=items.find(i=>i.type===type&&i.removed);
    let item=deleted;
    if(deleted){
      const host=find(deleted.parent);
      if(host?.removed){
        const next=selected?.top?selected:items.find(i=>i.top&&visible(i)&&i.group==='เฟอร์นิเจอร์');
        deleted.parent=next?.id||'';
        const y=next?next.pose[3]+next.h:.04;
        relocate(deleted,[next?.pose[0]||0,next?.pose[1]||0,deleted.pose[2],y]);
      }
      for(const part of descendants(deleted)){
        if(part!==deleted && !part.removedBy) continue;
        if(part!==deleted && find(part.parent)?.removed) continue;
        part.removed=false;
        delete part.removedBy;
        renderItem(part);
      }
    } else {
      const id='copy_'+type+'_'+(1+items.filter(i=>i.type===type).length);
      // Rebuild copies from the original poses, even if the source has been rotated.
      const previous=selected?.id;
      build([...before.items,{type,id,pose:[0,0,0,0],parent:''}]);
      item=find(id);
      selected=find(previous);
      const tabletop=['ของบนโต๊ะ','สินค้า'].includes(item.group);
      const host=tabletop?(selected?.top?selected:items.find(i=>i.top&&visible(i)&&i.group==='เฟอร์นิเจอร์')):null;
      item.parent=host?.id||'';
      const height=host?host.pose[3]+host.h:['ของติดผนัง','หลังคาและเพดาน','ไฟส่องสว่าง'].includes(item.group)?item.base[3]:.04;
      const pose=[host?.pose[0]||0,host?.pose[1]||0,item.base[2],height];
      if(host && type==='skumacbook'){
        const [cx,cz,a]=host.pose;
        pose[2]=a;
        const offsets=[0,-.25,.25,-.5,.5,-.75,.75];
        searchSpace: for(const v of [0,-.22,.22,-.36,.36]){
          for(const u of offsets){
            if(Math.abs(u)+item.w/2>host.w/2||Math.abs(v)+item.d/2>host.d/2) continue;
            const candidate=[cx+u*Math.cos(a)+v*Math.sin(a),cz-u*Math.sin(a)+v*Math.cos(a),a,height];
            if(items.some(i=>i!==item&&i!==host&&!['portal','cove','arch'].includes(i.type)&&visible(i)&&i.pose[3]+i.h>height+.004&&
              i.pose[3]<height+item.h&&overlaps({...item,pose:candidate},i))) continue;
            pose.splice(0,4,...candidate);
            break searchSpace;
          }
        }
      }
      relocate(item,pose);
    }
    if(quiet){ refreshMenus(item.id); return item; }
    library.hidden=true;
    pinned=true;
    refreshMenus(item.id);
    commit(before);
    return item;
  }
  document.querySelector('#catalog').onclick=()=>{
    finish();
    library.hidden=!library.hidden;
    if(!library.hidden){search.value='';catalog();}
  };
  document.querySelector('#closeLib').onclick=()=>library.hidden=true;
  search.oninput=catalog;
  document.querySelector('#done').onclick=()=>open(false);
  support.onchange=()=>{
    const before=state();
    const parent=find(support.value);
    selected.parent=support.value;
    const [x,z,a,y]=selected.pose;
    if(!parent) relocate(selected,[x,z,a,.04]);
    else if(parent.top) relocate(selected,[parent.pose[0],parent.pose[1],a,parent.pose[3]+parent.h]);
    else {
      const [px,pz,angle]=parent.pose;
      const offset=(parent.d+selected.d)/2;
      relocate(selected,[px+Math.sin(angle)*offset,pz+Math.cos(angle)*offset,a,Math.min(2.4-selected.h,Math.max(.04,y))]);
    }
    commit(before);
  };
  function extent(item) {
    const [x,z,a] = item.pose;
    const c=Math.abs(Math.cos(a)), s=Math.abs(Math.sin(a));
    return {x,z,w:(item.w*c+item.d*s)/2,d:(item.d*c+item.w*s)/2};
  }
  // Test both local axes of each rotated footprint.
  function overlaps(first, second) {
    const [x,z,a]=first.pose;
    const [u,v,b]=second.pose;
    const radius=(item,angle)=> (item.w*Math.abs(Math.cos(angle))+item.d*Math.abs(Math.sin(angle)))/2;
    return [a,b,a+Math.PI/2,b+Math.PI/2].every(axis=>{
      const distance=Math.abs((x-u)*Math.cos(axis)-(z-v)*Math.sin(axis));
      return distance < radius(first,a-axis)+radius(second,b-axis)-.001;
    });
  }
  // secondary selection outlines (the main piece keeps the bright frame / box)
  const extras=[];
  const extraBox=()=>{const h=new THREE.Box3Helper(new THREE.Box3(),0x7fe9ff);Object.assign(h.material,{depthTest:false,depthWrite:false,transparent:true,opacity:.75,toneMapped:false});h.renderOrder=102;guides.add(h);extras.push(h);return h;};
  function warnFor(item){
    const [x,z,a,y]=item.pose, B=bounds(), b=extent(item);
    const clash=prefs.clash&&items.find(i=>!(item.type==='back'&&i.type==='side'||item.type==='side'&&i.type==='back') && i!==item && !selection.has(i) && visible(i) && !isFlat(i) && !isFlat(item) && i.parent!==item.id && item.parent!==i.id &&
      i.pose[3]+i.h>y+.008 && y+item.h>i.pose[3]+.008 && overlaps(item,i));
    return x-b.w<B.minX-.005||x+b.w>B.maxX+.005||z-b.d<B.minZ-.005||z+b.d>B.maxZ+.005?'เลยขอบพื้น':y+item.h>2.405?'สูงเกิน 2.40 ม.':clash?'อาจชน'+clash.name:'';
  }
  function update(){
    invalidate();
    panel.querySelector('#undo').disabled=!history.length;
    panel.querySelector('#redo').disabled=!future.length;
    frame.visible=marker.visible=!!selected&&!spatial&&!selected.hidden;
    outline.visible=!!selected&&spatial&&!selected.hidden;
    const output=panel.querySelector('output');
    const hiddenCount=items.filter(i=>i.hidden&&!i.removed).length;
    const showAll=panel.querySelector('#showAll'); showAll.hidden=!hiddenCount; showAll.textContent='แสดงที่ซ่อน ('+hiddenCount+')';
    const others=[...selection].filter(i=>i!==selected&&visible(i));
    while(extras.length<others.length) extraBox();
    extras.forEach((h,n)=>{
      const i=others[n]; h.visible=!!i;
      if(!i) return;
      h.box.makeEmpty(); for(const p of i.parts) if(!p.object.isLight) h.box.expandByObject(p.object);
      h.box.expandByScalar(.008);
    });
    alignRow.hidden=true;   // align / group now live in the quick bar above the piece
    quickDirty=true;
    dims.redraw=true;
    if(!selected){
      output.textContent='ไม่ได้เลือกอะไร · คลิกของเพื่อเลือก หรือ ＋ เพิ่มของ'; output.classList.remove('warn');
      panel.querySelector('#wallMount').hidden=true; stretchRow.hidden=true; tintRow.hidden=true;
      const rm=panel.querySelector('#remove'); rm.textContent='ลบ'; rm.title='ลบ (Delete)';
      gizmoSync(); return;
    }
    const [x,z,a,y]=selected.pose;
    const warning=[...selection].map(warnFor).find(Boolean)||'';
    const b=extent(selected);
    const B=bounds();
    frame.position.set(x,2.65,z);
    frame.rotation.y=a;
    frame.children.forEach((edge,index)=>{
      const sign=index<2?1:-1;
      const w=selected.w+.03, d=selected.d+.03;
      const horizontal=index%2===0;
      edge.scale.set(horizontal?w+.012:.012,.001,horizontal ? .012 : d+.012);
      edge.position.set(horizontal?0:sign*w/2,0,horizontal?sign*d/2:0);
    });
    marker.position.set(x+Math.sin(a)*selected.d/2,2.65,z+Math.cos(a)*selected.d/2);
    marker.rotation.set(Math.PI/2,a,0,'YXZ');
    border.color.set(warning?0xff643a:selected.locked?0xb7c2c6:0x00fff0);
    marker.material.color.copy(border.color);
    if (spatial){
      outline.box.makeEmpty();
      for(const p of selected.parts) if(!p.object.isLight) outline.box.expandByObject(p.object);
      outline.box.expandByScalar(.008);
      outline.material.color.copy(border.color);
    }
    picker.value=selected.id;
    const attached=[...descendants(selected)].filter(i=>!i.removed).length-1;
    const remove=panel.querySelector('#remove');
    remove.textContent=selection.size>1?'ลบ ('+roots().length+')':attached?'ลบชุด ('+(attached+1)+')':'ลบ';
    remove.title=attached?'ลบพร้อมของที่ติดอยู่ '+attached+' ชิ้น (Delete)':'ลบ (Delete)';
    const degrees=Math.round((a-selected.base[2])*180/Math.PI);
    const head=selection.size>1?'เลือก '+selection.size+' ชิ้น · ':'';
    const lock=anyLocked()?'🔒 ล็อกอยู่ (L ปลดล็อก) · ':'';
    // a note (locked, hidden, on the wall…) stays up for 4 s, then the usual status returns
    const now=performance.now();
    if(note&&note!==noteSeen){ noteSeen=note; noteUntil=now+4000; }
    if(note&&now>noteUntil){ note=noteSeen=''; }
    output.textContent=head+lock+degrees+'° · ฐานสูง '+Math.round(y*100)+' ซม. · '+(note||warning||(saved?'บันทึกในเครื่องแล้ว':'เก็บชั่วคราว'));
    output.classList.toggle('warn',!!warning);
    if(document.activeElement!==mx) mx.value=Math.round((x-B.minX+.1)*1000);
    if(document.activeElement!==mz) mz.value=Math.round((B.maxZ+.1-z)*1000);
    if(document.activeElement!==my) my.value=Math.round(y*1000);
    if(document.activeElement!==mrx) mrx.value=Math.round((selected.rx||0)*180/Math.PI);
    if(document.activeElement!==mrz) mrz.value=Math.round((selected.rz||0)*180/Math.PI);
    // stretch row (walls, frames, slats…): length / depth (thickness for walls) / height in mm
    const st=selected.stretch||'';
    stretchRow.hidden=!st;
    for(const [el,axis,dim] of [[sw,'x','w'],[sd,'z','d'],[sh,'y','h']]){
      el.parentElement.hidden=!st.includes(axis);
      if(document.activeElement!==el) el.value=Math.round(selected[dim]*1000);
    }
    sd.previousSibling.textContent=selected.group==='ผนังและกั้นห้อง'?'หนา ':'ลึก ';
    if(document.activeElement!==ma) ma.value=degrees;
    tintRow.hidden=![...selection].some(tintable);
    for(const b of tintRow.querySelectorAll('button')) b.setAttribute('aria-pressed',String((selected.tint||'')===b.dataset.tint));
    panel.querySelector('#lock').setAttribute('aria-pressed',String(anyLocked()));
    const wm=panel.querySelector('#wallMount'), mounts=[...selection].filter(mountable);
    wm.hidden=!mounts.length;
    const onWall=mounts.length&&mounts.every(i=>i.wall);
    wm.setAttribute('aria-pressed',String(!!onWall)); wm.textContent=onWall?'▥ ตั้งพื้น':'▥ ติดผนัง';
    wm.title=onWall?'กลับมาตั้งพื้นพร้อมฐาน (M)':'ติดผนัง: ซ่อนฐาน แล้วชิดผนังที่ใกล้ที่สุด (M)';
    panel.querySelector('#lock').textContent=anyLocked()?'🔓 ปลดล็อก':'🔒 ล็อก';
    panel.querySelector('#group').disabled=selection.size<2;
    panel.querySelector('#ungroup').disabled=![...selection].some(i=>i.gid);
    gizmoSync();
  }
  const blocked=()=>{ if(!anyLocked()) return false; note='ชิ้นที่ล็อกอยู่ แก้ไม่ได้ (กด L ปลดล็อก)'; update(); return true; };
  // move the main piece to a pose; the rest of the selection follows with the same offset and turn
  function move(x,z,a,y){
    if(blocked()) return;
    const [x0,z0,a0,y0]=selected.pose, B=bounds();
    const fam=descendants(selected), others=roots().filter(i=>!fam.has(i));
    // keep the whole selection on the platform (a little overhang allowed for pieces wider than the booth)
    const box={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
    const da=a-a0, c=Math.cos(da), sn=Math.sin(da);
    const target=i=>{const [u,v,b]=i.pose;return i===selected?[x,z,a]:[x+(u-x0)*c+(v-z0)*sn,z+(v-z0)*c-(u-x0)*sn,b+da];};
    for(const i of [selected,...others]){
      const [u,v,b]=target(i), e=extent({...i,pose:[u,v,b]});
      box.minX=Math.min(box.minX,u-e.w); box.maxX=Math.max(box.maxX,u+e.w); box.minZ=Math.min(box.minZ,v-e.d); box.maxZ=Math.max(box.maxZ,v+e.d);
    }
    const shift=(lo,hi,min,max)=>hi-lo>max-min?Math.max(min-.35-lo,Math.min(0,max+.35-hi)):Math.max(min-lo,Math.min(0,max-hi));
    const ox=shift(box.minX,box.maxX,B.minX,B.maxX), oz=shift(box.minZ,box.maxZ,B.minZ,B.maxZ), dy=Math.max(0,y)-y0;
    for(const i of others){ const [u,v,b]=target(i); relocate(i,[u+ox,v+oz,b,Math.max(0,i.pose[3]+dy)]); }
    relocate(selected,[x+ox,z+oz,a,Math.max(0,y)]);
    update();
  }
  // turn the selection about its middle
  function turn(delta){
    if(blocked()||!selected) return;
    const rs=roots(); if(rs.length<2) return move(selected.pose[0],selected.pose[1],selected.pose[2]+delta,selected.pose[3]);
    const cx=rs.reduce((s,i)=>s+i.pose[0],0)/rs.length, cz=rs.reduce((s,i)=>s+i.pose[1],0)/rs.length, c=Math.cos(delta), sn=Math.sin(delta);
    for(const i of rs){ const [u,v,b,h]=i.pose; relocate(i,[cx+(u-cx)*c+(v-cz)*sn,cz+(v-cz)*c-(u-cx)*sn,b+delta,h]); }
    update();
  }
  let gridKey='';
  function resize() {
    const B=bounds(), W=B.maxX-B.minX+.2, D=B.maxZ-B.minZ+.2, cx=(B.minX+B.maxX)/2, cz=(B.minZ+B.maxZ)/2;
    scale=Math.max(15,Math.min((innerWidth-30)/W,(innerHeight-panel.offsetHeight-109)/D));
    camera.right=innerWidth/(2*scale);
    camera.left=-camera.right;
    camera.top=innerHeight/(2*scale);
    camera.bottom=-camera.top;
    camera.position.x=cx;
    camera.position.z=cz+(panel.offsetHeight-68)/(2*scale);
    camera.updateProjectionMatrix();
    if(typeof view!=='undefined'&&DIRS[view]){ const aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight); ortho.left=-ortho.top*aspect; ortho.right=ortho.top*aspect; ortho.updateProjectionMatrix(); }
    dims.redraw=true;
    // 100 mm grid over the whole platform
    const k=[B.minX,B.maxX,B.minZ,B.maxZ].join();
    if(k!==gridKey){
      gridKey=k;
      const n=Math.max(B.maxX-B.minX,B.maxZ-B.minZ);
      const g=new THREE.GridHelper(n,Math.round(n*10),0x207672,0x506768);
      grid.geometry.dispose(); grid.geometry=g.geometry;
      grid.position.set(cx,.045,cz);
    }
  }
  function insideTop(h,x,z){
    const [cx,cz,b]=h.pose;
    return Math.abs((x-cx)*Math.cos(b)-(z-cz)*Math.sin(b))<=h.w/2 && Math.abs((x-cx)*Math.sin(b)+(z-cz)*Math.cos(b))<=h.d/2;
  }
  function finish() {
    if (placing) endPlace(true);
    if (!drag) return;
    if(drag.marquee){ marqueeEnd(); return; }
    if(spatial) controls.enabled=true;
    const previous=drag.before;
    const moved=selected.pose[0]!==drag.pose[0]||selected.pose[1]!==drag.pose[1];
    drag=null;
    guideX.visible=guideZ.visible=false;
    if(moved && selection.size===1 && selected.wall) snapWall(selected,true);
    if(moved && selection.size===1 && (selected.group==='สินค้า'||/^(product|hero$|tablet|nvr|stand[0-9]|heroStand|dCam|fCam|fStand|sku|cat_tableSign)/.test(selected.type))){
      const [x,z,a]=selected.pose;
      const family=descendants(selected);
      const host=items.filter(i=>i.top&&visible(i)&&!family.has(i)&&insideTop(i,x,z)).sort((i,j)=>j.pose[3]+j.h-i.pose[3]-i.h)[0];
      selected.parent=host?.id||'';
      relocate(selected,[x,z,a,host?host.pose[3]+host.h:.04]);
      refreshMenus(selected.id);
    }
    commit(previous);
  }
  function open(on){
    finish();
    pinned=false;
    active=guides.visible=on;
    library.hidden=true;
    document.body.classList.toggle('editing',on);
    orbitOnly=false;
    if(!on){ gameOff(); setView('3d',true); gizmo.detach(); dimSvg.style.display='none'; toggle(false,spatial); return; }
    spatial=true; view='3d'; viewSel.value='3d';
    mode();
    history.length=future.length=0;
    plans.value=layout.id;
    refreshMenus(selected?.id);
  }
  button.onclick=()=>open(true);

  // ---- numeric placement (mm from the front-left corner of the booth space, to the item centre) ----
  const mx=document.querySelector('#posX'), mz=document.querySelector('#posY'), ma=document.querySelector('#posA');
  const my=document.querySelector('#posH'), mrx=document.querySelector('#rotX'), mrz=document.querySelector('#rotZ');
  for(const input of [mx,mz,ma,my]) input.addEventListener('change',()=>{
    if(!selected) return;
    const before=state(), [x,z,a,y]=selected.pose;
    const B=bounds(), nx=Number(mx.value)/1000+B.minX-.1, nz=B.maxZ+.1-Number(mz.value)/1000, na=selected.base[2]+Number(ma.value)*Math.PI/180;
    const ny=Math.min(Number(my.value)/1000,2.4-selected.h);
    if(![nx,nz,na,ny].every(Number.isFinite)) return update();
    move(nx,nz,na,input===my?ny:y);
    commit(before);
  });
  for(const [input,axis] of [[mrx,'rx'],[mrz,'rz']]) input.addEventListener('change',()=>{
    if(!selected||blocked()) return;
    const v=Number(input.value); if(!Number.isFinite(v)) return update();
    const before=state();
    selected[axis]=THREE.MathUtils.degToRad(THREE.MathUtils.clamp(v,-90,90));
    renderItem(selected);
    commit(before);
  });
  // ---- stretch (length / depth / height) for walls, frames, slats, counters ----
  const stretchRow=document.querySelector('#stretch'), sw=document.querySelector('#sizeW'), sd=document.querySelector('#sizeD'), sh=document.querySelector('#sizeH');
  function stretchTo(item,axis,v){
    const base={sx:item.w0,sz:item.d0,sy:item.h0}[axis];
    if(axis==='sy') v=Math.min(v,2.4-item.pose[3]);   // mall rule: nothing above 2,400 from the mall floor
    v=THREE.MathUtils.clamp(v,.02,12);
    item[axis]=v/base;
    renderItem(item);
  }
  for(const [el,axis] of [[sw,'sx'],[sd,'sz'],[sh,'sy']]) el.addEventListener('change',()=>{
    if(!selected||blocked()) return;
    const v=Number(el.value)/1000;
    if(!Number.isFinite(v)||v<=0) return update();
    const before=state();
    stretchTo(selected,axis,v);
    const [x,z,a,y]=selected.pose; move(x,z,a,y);
    commit(before);
  });
  const tintRow=document.querySelector('#tint');
  tintRow.innerHTML='<span>สี / วัสดุ</span>'+TINTS.map(([id,label,c])=>`<button data-tint="${id}" title="${label}" aria-label="${label}" style="--c:${SWATCH[id]||(c==null?'transparent':'#'+c.toString(16).padStart(6,'0'))}"></button>`).join('');
  tintRow.addEventListener('click',e=>{
    const b=e.target.closest('[data-tint]'); if(!b||!selected) return;
    e.stopPropagation();
    const before=state();
    for(const i of selection) if(tintable(i)){ i.tint=b.dataset.tint; applyTint(i); }
    commit(before);
  });
  picker.onchange=()=>{ if(!picker.value) return deselect(); pinned=true; refreshMenus(picker.value); };
  // click on empty space: nothing selected (box, gizmo and dimensions go away)
  function deselect(){ finish(); pinned=false; refreshMenus(null); }

  // ---- selection tools: lock, hide, group, drop to floor, align ----
  function toggleLock(){
    if(!selected) return;
    const before=state(), on=!anyLocked();
    for(const i of selection) i.locked=on;
    note=on?'ล็อกแล้ว: คลิกในฉากจะไม่โดนชิ้นนี้ (Alt + คลิก เพื่อเลือก)':'ปลดล็อกแล้ว';
    refreshMenus(selected.id,true); commit(before);
  }
  function hideSel(){
    if(!selected) return;
    const before=state(), list=[...selection], wasHidden=selected.hidden;
    for(const i of list){ i.hidden=!wasHidden; renderItem(i); }
    note=wasHidden?'แสดงแล้ว':'ซ่อน '+list.length+' ชิ้น (Alt + H แสดงทั้งหมด)';
    refreshMenus(wasHidden?selected.id:undefined); commit(before);
  }
  function showAll(){
    const list=items.filter(i=>i.hidden&&!i.removed); if(!list.length) return;
    const before=state();
    for(const i of list){ i.hidden=false; renderItem(i); }
    refreshMenus(list[0].id); setSelection(list,list[0]); commit(before);
  }
  function group(on){
    if(!selected) return;
    const before=state();
    if(on){
      if(selection.size<2){ note='เลือกอย่างน้อย 2 ชิ้น (Shift + คลิก) แล้วกดจัดกลุ่ม'; return update(); }
      const gid='g'+Math.random().toString(36).slice(2,8);
      for(const i of selection) i.gid=gid;
      note='จัดกลุ่ม '+selection.size+' ชิ้นแล้ว: คลิกชิ้นไหนก็เลือกทั้งกลุ่ม (Alt + คลิก เลือกชิ้นเดียว)';
    } else {
      for(const i of selection) i.gid='';
      note='แยกกลุ่มแล้ว';
    }
    refreshMenus(selected.id,true); commit(before);
  }
  // gravity: land on the highest table top under the piece, else on the platform (or the mall floor off it)
  function drop(){
    if(!selected||blocked()) return;
    const before=state(), B=bounds();
    for(const i of roots()){
      const [x,z,a,y]=i.pose, fam=descendants(i);
      const host=items.filter(h=>h.top&&visible(h)&&!fam.has(h)&&!selection.has(h)&&insideTop(h,x,z)&&h.pose[3]+h.h<=y+.005).sort((p,q)=>q.pose[3]+q.h-p.pose[3]-p.h)[0];
      const onPlatform=x>=B.minX-.05&&x<=B.maxX+.05&&z>=B.minZ-.05&&z<=B.maxZ+.05;
      i.parent=host?.id||'';
      i.rx=i.rz=0;
      relocate(i,[x,z,a,host?host.pose[3]+host.h:onPlatform?.04:0]);
    }
    note='วางลงพื้นแล้ว';
    commit(before);
  }
  function align(kind){
    if(blocked()) return;
    const rs=roots(); if(rs.length<2) return;
    const before=state();
    const boxes=rs.map(i=>{const e=extent(i);return {i,minX:i.pose[0]-e.w,maxX:i.pose[0]+e.w,minZ:i.pose[1]-e.d,maxZ:i.pose[1]+e.d};});
    const U={minX:Math.min(...boxes.map(b=>b.minX)),maxX:Math.max(...boxes.map(b=>b.maxX)),minZ:Math.min(...boxes.map(b=>b.minZ)),maxZ:Math.max(...boxes.map(b=>b.maxZ))};
    const shift=(b,dx,dz)=>{const [x,z,a,y]=b.i.pose;relocate(b.i,[x+dx,z+dz,a,y]);};
    const dist=(lo,hi,size,set)=>{
      if(boxes.length<3){ note='เว้นระยะเท่ากันต้องเลือกอย่างน้อย 3 ชิ้น'; return; }
      boxes.sort((p,q)=>(lo(p)+hi(p))-(lo(q)+hi(q)));
      const total=boxes.reduce((s,b)=>s+hi(b)-lo(b),0), gap=(size-total)/(boxes.length-1);
      let at=lo(boxes[0]);
      for(const b of boxes){ set(b,at-lo(b)); at+=hi(b)-lo(b)+gap; }
    };
    ({
      left:()=>boxes.forEach(b=>shift(b,U.minX-b.minX,0)),
      right:()=>boxes.forEach(b=>shift(b,U.maxX-b.maxX,0)),
      cx:()=>boxes.forEach(b=>shift(b,(U.minX+U.maxX-b.minX-b.maxX)/2,0)),
      back:()=>boxes.forEach(b=>shift(b,0,U.minZ-b.minZ)),
      front:()=>boxes.forEach(b=>shift(b,0,U.maxZ-b.maxZ)),
      cz:()=>boxes.forEach(b=>shift(b,0,(U.minZ+U.maxZ-b.minZ-b.maxZ)/2)),
      distX:()=>dist(b=>b.minX,b=>b.maxX,U.maxX-U.minX,(b,d)=>shift(b,d,0)),
      distZ:()=>dist(b=>b.minZ,b=>b.maxZ,U.maxZ-U.minZ,(b,d)=>shift(b,0,d))
    })[kind]?.();
    commit(before);
  }
  function selectAll(){
    const list=items.filter(i=>visible(i)&&!i.locked&&!['platform','laminate'].includes(i.type)&&i.group!=='โครงสร้าง');
    if(!list.length) return;
    setSelection(list,selected&&list.includes(selected)?selected:list[0]);
  }
  function removeSel(){
    if(!selected||blocked()) return;
    const before=state();
    // Keep the hierarchy intact so undo and reinsertion recover the full assembly.
    for(const r of roots()) for(const child of descendants(r)){
      if(child.removed) continue;
      child.removed=true;
      if(child!==r) child.removedBy=r.id;
      renderItem(child);
    }
    refreshMenus(null);
    commit(before);
  }


  // ---- wall mount for slat panels: hide the base, turn the front to the room, sit flush on the nearest wall ----
  function mountable(i){ return !!i&&(i.group==='ไม้ระแนง'||i.feet?.length>0||/^(slatC|slatF|totem)$/.test(i.type)); }
  const wallRay=new THREE.Raycaster(), meshBox=new THREE.Box3(), corner=new THREE.Vector3();
  const footHeight=i=>{ if(!i.feet?.length) return 0; const b=new THREE.Box3(); for(const o of i.feet) b.expandByObject(o); return b.isEmpty()?0:b.max.y-b.min.y; };
  function ownerOf(o){ for(const i of items) for(const p of i.parts){ let n=o; while(n){ if(n===p.object) return i; n=n.parent; } } return null; }
  function nearestWall(item){
    const fam=new Set(); for(const d of descendants(item)) for(const p of d.parts) p.object.traverse(o=>fam.add(o));
    const [x,z,,y]=item.pose, cy=y+Math.min(Math.max(item.h*.5,.25),1.2), reach=1.8;
    const targets=[];
    scene.traverseVisible(o=>{
      if(!o.isMesh||fam.has(o)||o.isSprite||!o.geometry) return;
      for(let n=o;n;n=n.parent) if(n===guides) return;
      meshBox.setFromObject(o);
      if(meshBox.max.y-meshBox.min.y<.9||meshBox.min.y>cy||meshBox.max.y<cy) return;   // tall things only: walls, columns, panels
      if(meshBox.distanceToPoint(corner.set(x,cy,z))>reach) return;
      targets.push(o);
    });
    let best=null;
    for(let k=0;k<16;k++){
      const ang=item.pose[2]+k*Math.PI/8, dir=new THREE.Vector3(Math.sin(ang),0,Math.cos(ang));
      wallRay.set(new THREE.Vector3(x,cy,z),dir); wallRay.far=reach;
      const hit=wallRay.intersectObjects(targets,false).find(h=>h.face);
      if(!hit) continue;
      const n=hit.face.normal.clone().transformDirection(hit.object.matrixWorld); n.y=0;
      if(n.lengthSq()<.5) continue;
      n.normalize(); if(n.dot(dir)>0) n.negate();
      if(!best||hit.distance<best.distance) best={distance:hit.distance,point:hit.point,normal:n,object:hit.object};
    }
    return best;
  }
  // signed distance from the wall plane to the piece's back (visible meshes only)
  function backGap(item,P,n){
    let min=Infinity;
    for(const p of item.parts) p.object.traverseVisible(o=>{
      if(!o.isMesh||o.userData.base||!o.geometry) return;
      if(!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b=o.geometry.boundingBox;
      for(let c=0;c<8;c++){
        corner.set(c&1?b.max.x:b.min.x,c&2?b.max.y:b.min.y,c&4?b.max.z:b.min.z).applyMatrix4(o.matrixWorld);
        min=Math.min(min,(corner.x-P.x)*n.x+(corner.z-P.z)*n.z);
      }
    });
    return min;
  }
  function snapWall(item,quiet){
    const hit=nearestWall(item);
    if(!hit){ if(!quiet){ note='ไม่เจอผนังในระยะ 1.8 ม. ลากเข้าไปใกล้ผนังก่อน แล้วกดติดผนังอีกครั้ง'; update(); } return false; }
    const n=hit.normal, [x,z,a,y]=item.pose;
    // the piece's front (+Z of its first part) turns to face the room
    const f=new THREE.Vector3(0,0,1).applyQuaternion(item.parts[0].object.getWorldQuaternion(new THREE.Quaternion())); f.y=0;
    const na=a+Math.atan2(n.x,n.z)-Math.atan2(f.x,f.z);
    relocate(item,[x,z,na,y]);
    const gap=backGap(item,hit.point,n);
    if(Number.isFinite(gap)){ const s=.002-gap; relocate(item,[x+n.x*s,z+n.z*s,na,y]); }
    const host=ownerOf(hit.object);
    if(host&&!descendants(item).has(host)) item.parent=host.id;
    return true;
  }
  function toggleWall(){
    const list=[...selection].filter(mountable);
    if(!list.length||blocked()) return;
    const before=state(), on=!list.every(i=>i.wall);
    let done=0;
    for(const i of list){
      if(i.wall===on) continue;
      const drop=footHeight(i), [x,z,a,y]=i.pose;
      if(on){
        i.wall=true; renderItem(i);
        relocate(i,[x,z,a,Math.max(0,y-drop)]);
        if(snapWall(i)) done++; else { i.wall=false; relocate(i,[x,z,a,y]); renderItem(i); }
      } else {
        i.wall=false; i.parent=''; relocate(i,[x,z,a,y+drop]); renderItem(i); done++;
      }
    }
    if(!done){ update(); return; }
    note=on?'ติดผนังแล้ว: ซ่อนฐาน ชิดผนัง ลากไปตามผนังได้ (กดอีกครั้งเพื่อตั้งพื้น)':'กลับมาตั้งพื้นพร้อมฐานแล้ว';
    refreshMenus(selected.id,true); commit(before);
  }
  document.querySelector('#wallMount').onclick=e=>{e.stopPropagation();finish();toggleWall();};

  panel.onclick=e=>{
    const action=e.target.closest('button');
    if(!action||action.closest('#tint')) return;
    finish();
    const before=state();
    const id=action.id;
    if(id==='undo') return undo();
    if(id==='redo') return redo();
    if(id==='reset'){ build([]); refreshMenus(selected?.id); return commit(before); }
    if(id==='showAll') return showAll();
    if(!selected) return;
    if(id==='remove') return removeSel();
    if(id==='lock') return toggleLock();
    if(id==='hide') return hideSel();
    if(id==='group') return group(true);
    if(id==='ungroup') return group(false);
    if(id==='drop') return drop();
    if(action.dataset.align) return align(action.dataset.align);
    if(action.dataset.turn){ turn(Number(action.dataset.turn)*Math.PI/18); return commit(before); }
    if(action.dataset.lift){
      if(blocked()) return;
      for(const i of roots()){ const [x,z,a,y]=i.pose; relocate(i,[x,z,a,Math.max(0,Math.min(2.4-i.h,y+Number(action.dataset.lift)*.01))]); }
      return commit(before);
    }
  };

  // ---- picking ----
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  const plane=new THREE.Plane();
  const ortho=new THREE.OrthographicCamera(-2,2,2,-2,.1,100);
  let view='3d';
  const cam3=()=>view!=='3d'&&view!=='plan'?ortho:perspective;
  const viewCam=()=>spatial?cam3():camera;
  function cast(e){
    const rect=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    const cam=cam3(); cam.updateMatrixWorld();
    raycaster.setFromCamera(pointer,cam);
  }
  function pick3D(e){
    cast(e);
    const owners=new Map();
    for(const item of items){
      if(!visible(item)) continue;
      if(item.locked&&!e.altKey) continue;
      if(['platform','laminate'].includes(item.type)&&!(pinned&&selected===item)) continue;
      for(const part of item.parts) part.object.traverseVisible(o=>{
        if(o.isMesh) owners.set(o,item);
      });
    }
    const hits=raycaster.intersectObjects([...owners.keys()],false);
    const hit=hits[0];
    let item=hit&&owners.get(hit.object), point=hit?.point;
    // a card, camera or sign a few pixels away wins over the counter / wall it stands on
    const small=smallNear(e,item,hit,new Set(owners.values()));
    if(small){ item=small.item; point=small.center; }
    if(!item) return;
    const normal=up.clone();
    const wall=find(item.parent);
    // Keep mounted items on the face of their wall when viewed from the aisle.
    if(wall && ['back','side','panel'].includes(wall.type) && fine(item)){
      const angle=wall.pose[2]+(wall.type==='side'?Math.PI/2:0);
      normal.set(Math.sin(angle),0,Math.cos(angle));
    }
    if(Math.abs(raycaster.ray.direction.dot(normal))<.09){
      normal.copy(cam3().getWorldDirection(vector()));
    }
    plane.setFromNormalAndCoplanarPoint(normal,point);
    const start=small?raycaster.ray.intersectPlane(plane,vector())||point.clone():point;
    return {item,start,vertical:Math.abs(normal.y)<.001};
  }
  const SMALL=.42, tmpBox=new THREE.Box3(), tv=new THREE.Vector3();
  function smallNear(e,big,hit,candidates){
    if(big&&Math.max(big.w,big.d,big.h)<SMALL) return null;      // already on a small piece
    const cam=cam3(), rect=canvas.getBoundingClientRect(), pad=7;
    let best=null, bestArea=Infinity;
    for(const item of candidates){
      if(item===big||Math.max(item.w,item.d,item.h)>=SMALL||isFlat(item)) continue;
      tmpBox.makeEmpty(); for(const p of item.parts) if(!p.object.isLight) tmpBox.expandByObject(p.object);
      if(tmpBox.isEmpty()) continue;
      let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,ok=true;
      for(let k=0;k<8&&ok;k++){
        tv.set(k&1?tmpBox.max.x:tmpBox.min.x,k&2?tmpBox.max.y:tmpBox.min.y,k&4?tmpBox.max.z:tmpBox.min.z).project(cam);
        if(tv.z>1) ok=false;
        const sx=(tv.x+1)/2*rect.width+rect.left, sy=(1-tv.y)/2*rect.height+rect.top;
        x0=Math.min(x0,sx); x1=Math.max(x1,sx); y0=Math.min(y0,sy); y1=Math.max(y1,sy);
      }
      if(!ok||e.clientX<x0-pad||e.clientX>x1+pad||e.clientY<y0-pad||e.clientY>y1+pad) continue;
      const center=tmpBox.getCenter(new THREE.Vector3());
      // not when it is hidden behind the piece the ray hit
      if(hit&&center.distanceTo(raycaster.ray.origin)>hit.distance+tmpBox.getSize(tv).length()/2+.05) continue;
      const area=(x1-x0)*(y1-y0);
      if(area<bestArea){ bestArea=area; best={item,center}; }
    }
    return best;
  }
  function planPoint(e){
    return new THREE.Vector3((e.clientX-innerWidth/2)/scale+camera.position.x,0,
      (e.clientY-innerHeight/2)/scale+camera.position.z);
  }
  function pickPlan(e){
    const start=planPoint(e);
    const candidates=items.filter(i=>visible(i)&&(!i.locked||e.altKey)&&(!['platform','laminate','portal','cove'].includes(i.type)||(pinned&&selected===i)));
    candidates.sort((a,b)=>(pinned?Number(b===selected)-Number(a===selected):0)||a.w*a.d-b.w*b.d);
    const item=candidates.find(i=>{
      const [cx,cz,a]=i.pose;
      const dx=start.x-cx,dz=start.z-cz;
      return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<i.w/2+.025 &&
        Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<i.d/2+.025;
    });
    return item && {item,start};
  }
  let emptyDown=null;
  canvas.addEventListener('pointerup',e=>{
    const d=emptyDown; emptyDown=null;
    if(d&&d.id===e.pointerId&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5&&active&&selected) deselect();
  });
  // box selection in the top view
  const marquee=document.createElement('div');
  marquee.id='marquee';
  Object.assign(marquee.style,{position:'fixed',zIndex:6,border:'1px solid #00fff0',background:'#00b3b422',pointerEvents:'none',display:'none'});
  document.body.append(marquee);
  function marqueeEnd(){
    const m=drag; drag=null; marquee.style.display='none';
    if(!m.started){ if(!m.additive) deselect(); return; }
    const a=planPoint({clientX:m.px,clientY:m.py}), b=planPoint({clientX:m.x,clientY:m.y});
    const [x0,x1]=[Math.min(a.x,b.x),Math.max(a.x,b.x)], [z0,z1]=[Math.min(a.z,b.z),Math.max(a.z,b.z)];
    const inside=items.filter(i=>visible(i)&&!i.locked&&!['platform','laminate'].includes(i.type)&&i.pose[0]>=x0&&i.pose[0]<=x1&&i.pose[1]>=z0&&i.pose[1]<=z1);
    const list=[...(m.additive?selection:[]),...inside.flatMap(groupOf)];
    if(list.length) setSelection(list,inside[0]||selected);
  }
  // Resolve the gesture before OrbitControls captures the pointer.
  canvas.addEventListener('pointerdown',e=>{
    if(!active||drag||e.button!==0||!e.isPrimary) return;
    if(!library.hidden){library.hidden=true;e.stopImmediatePropagation();return;}
    if(placing){ e.stopImmediatePropagation(); placeFromEvent(e); endPlace(true); return; }
    const grip=handleAt(e);
    if(grip){ e.stopImmediatePropagation(); if(blocked()) return; startHandle(grip,e); canvas.setPointerCapture(e.pointerId); return; }
    if(overGizmo(e)) return;            // the gizmo handles its own drag
    if(orbitOnly) return;
    const hit=spatial?pick3D(e):pickPlan(e);
    if(!hit){
      if(spatial&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey) emptyDown={id:e.pointerId,x:e.clientX,y:e.clientY};
      if(!spatial){   // empty space in the top view: drag a selection box
        e.stopImmediatePropagation();
        drag={marquee:true,id:e.pointerId,px:e.clientX,py:e.clientY,x:e.clientX,y:e.clientY,additive:e.shiftKey};
        canvas.setPointerCapture(e.pointerId);
      }
      return;
    }
    e.stopImmediatePropagation();
    const members=e.altKey?[hit.item]:groupOf(hit.item);
    if(e.shiftKey||e.metaKey||e.ctrlKey){   // add to / take out of the selection
      if(selection.has(hit.item)){ for(const i of members) selection.delete(i); setSelection([...selection],selection.has(selected)?selected:[...selection][0]); }
      else setSelection([...selection,...members],hit.item);
      return;
    }
    controls.enabled=false;
    pinned=false;
    if(selection.has(hit.item)&&selection.size>1&&!e.altKey){ selected=hit.item; update(); }
    else { refreshMenus(hit.item.id); if(e.altKey) setSelection([hit.item],hit.item); }
    drag={...hit,id:e.pointerId,px:e.clientX,py:e.clientY,pose:selected.pose,before:state()};
    canvas.setPointerCapture(e.pointerId);
  },true);

  // ---- snapping: grid + edges of other pieces, walls and the booth ----
  const guideMat=new THREE.LineBasicMaterial({color:0xfc3a60,depthTest:false,transparent:true,toneMapped:false});
  const guideLine=()=>{const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints([vector(),vector()]),guideMat);l.renderOrder=103;l.visible=false;l.frustumCulled=false;guides.add(l);return l;};
  const guideX=guideLine(), guideZ=guideLine();
  function setGuide(line,ax,v,lo,hi,y){
    const p=line.geometry.attributes.position;
    if(ax==='x'){p.setXYZ(0,v,y,lo);p.setXYZ(1,v,y,hi);} else {p.setXYZ(0,lo,y,v);p.setXYZ(1,hi,y,v);}
    p.needsUpdate=true; line.geometry.computeBoundingSphere(); line.visible=true;
  }
  function objectSnap(x,z,a){
    guideX.visible=guideZ.visible=false;
    if(!prefs.objSnap) return [x,z];
    const fam=new Set(); for(const r of roots()) for(const d of descendants(r)) fam.add(d);
    const me=extent({...selected,pose:[x,z,a]}), y=selected.pose[3], B=bounds();
    const thr=spatial?.035:9/scale;
    const boxes=[{minX:B.minX-.1,maxX:B.maxX+.1,minZ:B.minZ-.1,maxZ:B.maxZ+.1,edge:1},{minX:B.minX,maxX:B.maxX,minZ:B.minZ,maxZ:B.maxZ,edge:1}];
    for(const i of items) if(visible(i)&&!fam.has(i)&&!isFlat(i)&&!['platform','laminate'].includes(i.type)&&i.pose[3]<y+selected.h&&i.pose[3]+i.h>y){
      const e=extent(i); boxes.push({minX:i.pose[0]-e.w,maxX:i.pose[0]+e.w,minZ:i.pose[1]-e.d,maxZ:i.pose[1]+e.d});
    }
    const best=(lo,hi,c,minK,maxK)=>{
      let out=null;
      for(const b of boxes){
        const tries=b.edge?[b[minK]-lo,b[maxK]-hi]:[b[maxK]-lo,b[minK]-hi,b[minK]-lo,b[maxK]-hi,(b[minK]+b[maxK])/2-c];
        for(const d of tries) if(Math.abs(d)<thr&&(!out||Math.abs(d)<Math.abs(out.d))) out={d,b,v:null};
      }
      return out;
    };
    const sx=best(x-me.w,x+me.w,x,'minX','maxX'), sz=best(z-me.d,z+me.d,z,'minZ','maxZ');
    if(sx){ x+=sx.d; const e=[x-me.w,x+me.w,x].map(v=>Math.abs(v-sx.b.minX)<1e-4||Math.abs(v-sx.b.maxX)<1e-4||Math.abs(v-(sx.b.minX+sx.b.maxX)/2)<1e-4?v:null).find(v=>v!=null);
      setGuide(guideX,'x',e??x,Math.min(sx.b.minZ,z-me.d)-.15,Math.max(sx.b.maxZ,z+me.d)+.15,y+.01); }
    if(sz){ z+=sz.d; const e=[z-me.d,z+me.d,z].map(v=>Math.abs(v-sz.b.minZ)<1e-4||Math.abs(v-sz.b.maxZ)<1e-4||Math.abs(v-(sz.b.minZ+sz.b.maxZ)/2)<1e-4?v:null).find(v=>v!=null);
      setGuide(guideZ,'z',e??z,Math.min(sz.b.minX,x-me.w)-.15,Math.max(sz.b.maxX,x+me.w)+.15,y+.01); }
    return [x,z];
  }
  const gridStep=()=>prefs.grid==='auto'?(fine(selected)?.01:.05):Number(prefs.grid);
  const snapTo=(v,g)=>g?Math.round(v/g)*g:v;
  function dragTo(e){
    if(!drag||drag.id!==e.pointerId) return;
    if(drag.marquee){
      drag.x=e.clientX; drag.y=e.clientY;
      if(!drag.started&&Math.hypot(drag.x-drag.px,drag.y-drag.py)<4) return;
      drag.started=true;
      Object.assign(marquee.style,{display:'block',left:Math.min(drag.px,drag.x)+'px',top:Math.min(drag.py,drag.y)+'px',width:Math.abs(drag.x-drag.px)+'px',height:Math.abs(drag.y-drag.py)+'px'});
      return;
    }
    if(!drag.started && Math.hypot(e.clientX-drag.px,e.clientY-drag.py)<4) return;
    if(!drag.started&&anyLocked()){ blocked(); drag.started=true; return; }
    if(anyLocked()) return;
    drag.started=true;
    let point;
    if(spatial){
      cast(e);
      point=raycaster.ray.intersectPlane(plane,vector());
      if(!point) return;
    } else point=planPoint(e);
    const delta=point.sub(drag.start);
    const [x,z,a,y]=drag.pose, g=gridStep();
    // auto grid moves in steps; a chosen grid lands the piece's centre on the grid
    let nx=prefs.grid==='auto'?x+snapTo(delta.x,g):snapTo(x+delta.x,g), nz=prefs.grid==='auto'?z+snapTo(delta.z,g):snapTo(z+delta.z,g);
    if(!drag.vertical) [nx,nz]=objectSnap(nx,nz,a);
    move(nx,nz,a,drag.vertical?y+snapTo(delta.y,g||.001):y);
  }
  canvas.addEventListener('pointermove',dragTo);
  canvas.addEventListener('pointerup',dragTo);
  for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,e=>{
    if(drag?.id===e.pointerId) finish();
  });
  addEventListener('resize',()=>{if(active) resize();});

  // ---- duplicate the selection next to itself (same colour, size, tilt), one undo step ----
  function duplicate(){
    if(!selected) return;
    const src=roots().map(i=>i.id); if(!src.length) return;
    const before=state();
    // put the copy next to the original: right, left, front, back — the first spot on the platform that is free
    const U={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
    for(const i of src.map(find)){ const e=extent(i); U.minX=Math.min(U.minX,i.pose[0]-e.w); U.maxX=Math.max(U.maxX,i.pose[0]+e.w); U.minZ=Math.min(U.minZ,i.pose[1]-e.d); U.maxZ=Math.max(U.maxZ,i.pose[1]+e.d); }
    const sx=Math.max(.3,U.maxX-U.minX+.1), sz=Math.max(.3,U.maxZ-U.minZ+.1), B=bounds(), fam=new Set(src.flatMap(id=>[...descendants(find(id))]));
    const fits=(dx,dz)=>U.minX+dx>=B.minX-.005&&U.maxX+dx<=B.maxX+.005&&U.minZ+dz>=B.minZ-.005&&U.maxZ+dz<=B.maxZ+.005;
    const free=(dx,dz)=>src.map(find).every(s=>!s.parent&&items.every(i=>fam.has(i)||!visible(i)||isFlat(i)||isFlat(s)||i.pose[3]>=s.pose[3]+s.h||i.pose[3]+i.h<=s.pose[3]||
      !overlaps({...s,pose:[s.pose[0]+dx,s.pose[1]+dz,s.pose[2],s.pose[3]]},i)));
    const tries=[[sx,0],[-sx,0],[0,sz],[0,-sz]];
    const [dx,dz]=tries.find(([x,z])=>fits(x,z)&&free(x,z))||tries.find(([x,z])=>fits(x,z))||tries[0];
    const sameGroup=src.length>1&&src.every(id=>find(id).gid&&find(id).gid===find(src[0]).gid);
    const gid=sameGroup?'g'+Math.random().toString(36).slice(2,8):'';
    const copies=[];
    for(const id of src){
      const s=find(id); if(!s) continue;
      const c=insert(s.type,true);
      if(!c||c===s) continue;
      const s2=find(id);
      Object.assign(c,{tint:s2.tint||'',sx:s2.sx||1,sy:s2.sy||1,sz:s2.sz||1,rx:s2.rx||0,rz:s2.rz||0,gid});
      renderItem(c);
      const [x,z,a,y]=s2.pose;
      relocate(c,[x+dx,z+dz,a,c.parent?c.pose[3]:y]);
      copies.push(c.id);
    }
    const list=copies.map(find).filter(Boolean);
    refreshMenus(list[0]?.id);
    setSelection(list,list[0]);
    commit(before);
  }
  // slim panel: fold the details, or shrink the whole panel to a pill so it does not cover the booth
  const more=panel.querySelector('.more'), moreBtn=panel.querySelector('#more'), minBtn=panel.querySelector('#toolMin');
  const setMin=on=>{panel.classList.toggle('min',on);minBtn.textContent=on?'▴':'▾';minBtn.title=on?'ขยายแผง':'ย่อแผงให้เล็ก';try{localStorage.setItem('pixels.toolsMin',on?'1':'');}catch{}if(active)resize();};
  const setMore=on=>{more.hidden=!on;moreBtn.setAttribute('aria-expanded',String(on));moreBtn.textContent=on?'ปรับละเอียด ▾':'ปรับละเอียด ▴';try{localStorage.setItem('pixels.toolsMore',on?'1':'');}catch{}if(active)resize();};
  minBtn.onclick=e=>{e.stopPropagation();setMin(!panel.classList.contains('min'));};
  moreBtn.onclick=e=>{e.stopPropagation();setMore(more.hidden);};
  try{setMin(!!localStorage.getItem('pixels.toolsMin'));setMore(!!localStorage.getItem('pixels.toolsMore'));}catch{}
  document.querySelector('#dupe').onclick=e=>{e.stopPropagation();finish();duplicate();};
  const alignRow=document.querySelector('#alignRow');
  alignRow.onclick=e=>{const b=e.target.closest('button'); if(!b) return; e.stopPropagation(); panel.onclick({target:b});};

  // ---- preferences: grid, snap to pieces, overlap warnings, live dimensions ----
  const prefs={grid:'auto',objSnap:true,clash:true,dims:true};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('pixels.editor.prefs')||'{}'));}catch{}
  const savePrefs=()=>{try{localStorage.setItem('pixels.editor.prefs',JSON.stringify(prefs));}catch{}};
  const gridSel=document.querySelector('#snapGrid'), objBox=document.querySelector('#snapObj'), clashBox=document.querySelector('#clashOn'), dimsBox=document.querySelector('#dimsOn');
  gridSel.value=prefs.grid; objBox.checked=prefs.objSnap; clashBox.checked=prefs.clash; dimsBox.checked=prefs.dims;
  gridSel.onchange=()=>{prefs.grid=gridSel.value;savePrefs();};
  objBox.onchange=()=>{prefs.objSnap=objBox.checked;savePrefs();};
  clashBox.onchange=()=>{prefs.clash=clashBox.checked;savePrefs();update();};
  dimsBox.onchange=()=>{prefs.dims=dimsBox.checked;savePrefs();dims.redraw=true;};

  // ---- transform gizmo (move / turn / stretch handles on the selected piece) ----
  const proxy=new THREE.Object3D(); guides.add(proxy);
  const gizmo=new TransformControls(perspective,canvas);
  gizmo.setSize(.85); gizmo.setSpace('local'); gizmo.setRotationSnap(THREE.MathUtils.degToRad(5));
  guides.add(gizmo);
  let gizmoMode=localStorage.getItem('pixels.gizmo')||'off', gz=null;   // off by default: drag, quick bar and round grips do the work
  const seg=document.querySelector('#gizmoSeg');
  function setGizmo(m){
    gizmoMode=m; try{localStorage.setItem('pixels.gizmo',m);}catch{}
    for(const b of seg.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.gz===m));
    gizmoSync();
  }
  for(const b of seg.querySelectorAll('button')) b.setAttribute('aria-pressed',String(b.dataset.gz===gizmoMode));
  seg.onclick=e=>{const b=e.target.closest('[data-gz]'); if(b) setGizmo(b.dataset.gz===gizmoMode&&b.dataset.gz!=='off'?'off':b.dataset.gz);};
  function gizmoSync(){
    if(!gizmo) return;
    if(gz) return;
    const ok=active&&selected&&!selected.hidden&&gizmoMode!=='off'&&!(gizmoMode==='scale'&&!selected.stretch);
    if(!ok){ gizmo.detach(); return; }
    gizmo.camera=viewCam();
    const [x,z,a,y]=selected.pose;
    proxy.position.set(x,y,z); proxy.rotation.set(0,a,0); proxy.scale.set(1,1,1); proxy.updateMatrixWorld(true);
    gizmo.setMode(gizmoMode);
    const st=selected.stretch||'';
    gizmo.showX=gizmoMode==='rotate'?false:gizmoMode==='scale'?st.includes('x'):true;
    gizmo.showZ=gizmoMode==='rotate'?false:gizmoMode==='scale'?st.includes('z'):true;
    gizmo.showY=gizmoMode==='scale'?st.includes('y'):gizmoMode==='rotate'?true:spatial;
    if(gizmo.object!==proxy) gizmo.attach(proxy);
  }
  function overGizmo(e){
    if(!gizmo.object||!gizmo.visible) return false;
    const rect=canvas.getBoundingClientRect();
    gizmo.pointerHover({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height,button:0});
    return gizmo.axis!==null;
  }
  gizmo.addEventListener('dragging-changed',e=>{
    if(e.value){
      controls.enabled=false;
      gz={before:state(),pose:selected.pose.slice(),p0:proxy.position.clone(),r0:proxy.rotation.y,turned:0,
        sx:selected.sx||1,sy:selected.sy||1,sz:selected.sz||1};
    } else {
      controls.enabled=spatial;
      guideX.visible=guideZ.visible=false;
      const before=gz?.before; gz=null;
      if(before) commit(before);
      gizmoSync();
    }
  });
  gizmo.addEventListener('objectChange',()=>{
    if(!gz||!selected) return;
    if(anyLocked()){ blocked(); return; }
    const [x,z,a,y]=gz.pose, g=gridStep();
    if(gizmoMode==='translate'){
      const d=proxy.position.clone().sub(gz.p0);
      let nx=prefs.grid==='auto'?x+snapTo(d.x,g):snapTo(x+d.x,g), nz=prefs.grid==='auto'?z+snapTo(d.z,g):snapTo(z+d.z,g);
      [nx,nz]=objectSnap(nx,nz,selected.pose[2]);
      move(nx,nz,selected.pose[2],Math.min(2.4-selected.h,Math.max(0,y+snapTo(d.y,g||.001))));
    } else if(gizmoMode==='rotate'){
      const total=proxy.rotation.y-gz.r0, step=total-gz.turned;
      if(Math.abs(step)>1e-6){ gz.turned=total; turn(step); }
    } else if(gizmoMode==='scale'){
      for(const [axis,k,base] of [['sx','x','w0'],['sy','y','h0'],['sz','z','d0']])
        if((selected.stretch||'').includes(k)) stretchTo(selected,axis,selected[base]*gz[axis]*Math.max(.02,proxy.scale[k]));
      move(selected.pose[0],selected.pose[1],selected.pose[2],selected.pose[3]);
    }
  });

  // ---- views: 3D, top, front / back / left / right / isometric (orthographic) + fit ----
  const viewSel=document.querySelector('#viewSel');
  const DIRS={front:[0,0,1],back:[0,0,-1],left:[-1,0,0],right:[1,0,0],iso:[1,.9,1]};
  let anim=null;
  function boothBox(){
    const B=bounds();
    return new THREE.Box3(new THREE.Vector3(B.minX-.1,0,B.minZ-.1),new THREE.Vector3(B.maxX+.1,2.4,B.maxZ+.1));
  }
  function frameOrtho(dir,box=boothBox()){
    const c=box.getCenter(vector()), size=box.getSize(vector());
    const R=Math.max(size.x,size.z,size.y)/2+.35, dist=40, aspect=canvas.clientWidth/Math.max(1,canvas.clientHeight);
    const d=new THREE.Vector3(...dir).normalize();
    ortho.position.copy(c).addScaledVector(d,dist); ortho.up.set(0,1,0); ortho.lookAt(c);
    ortho.top=R; ortho.bottom=-R; ortho.left=-R*aspect; ortho.right=R*aspect; ortho.zoom=1;
    ortho.near=dist-R*2.2; ortho.far=dist+R*2.2; ortho.updateProjectionMatrix();
    controls.target.copy(c); controls.update();
  }
  function setView(v,quiet){
    finish();
    anim=null;
    view=v; viewSel.value=v;
    if(v==='plan'){ controls.object=perspective; controls.enableRotate=true; if(quiet) return; spatial=false; mode(); return; }
    if(v==='3d'){ controls.object=perspective; controls.enableRotate=true; }
    else { controls.object=ortho; controls.enableRotate=v==='iso'; frameOrtho(DIRS[v]); }
    if(quiet) return;
    spatial=true; mode();
  }
  viewSel.onchange=()=>setView(viewSel.value);
  function selBox(){
    const box=new THREE.Box3();
    for(const i of selection) if(visible(i)) for(const p of i.parts) if(!p.object.isLight) box.expandByObject(p.object);
    return box;
  }
  function fit(box){
    if(box.isEmpty()) return;
    if(!spatial){ note='มุมบนแสดงทั้งบูธอยู่แล้ว'; return update(); }
    const c=box.getCenter(vector()), r=Math.max(.25,box.getSize(vector()).length()/2);
    if(cam3()===ortho){
      controls.target.copy(c); ortho.position.copy(c).add(ortho.getWorldDirection(vector()).multiplyScalar(-40));
      ortho.zoom=THREE.MathUtils.clamp(ortho.top/(r*1.15),.2,12); ortho.updateProjectionMatrix(); controls.update(); return;
    }
    const fov=THREE.MathUtils.degToRad(perspective.fov)/2, aspect=perspective.aspect;
    const dist=Math.max(.7,r/Math.sin(Math.min(fov,Math.atan(Math.tan(fov)*aspect)))*1.08);
    const dir=perspective.position.clone().sub(controls.target).normalize();
    anim={t:c,p:c.clone().addScaledVector(dir,dist)};
  }
  const fitSel=()=>fit(selBox());
  const fitAll=()=>{const b=boothBox(); for(const i of items) if(visible(i)&&!isFlat(i)) for(const p of i.parts) if(!p.object.isLight&&p.object.visible) b.union(new THREE.Box3().setFromObject(p.object)); fit(b.intersect(boothBox().expandByScalar(1.2)));};
  document.querySelector('#fitAll').onclick=()=>fitAll();

  // ---- live dimensions: gap to the booth edges + size of the selection, in mm ----
  const dimSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  dimSvg.id='liveDims';
  Object.assign(dimSvg.style,{position:'fixed',inset:0,width:'100%',height:'100%',pointerEvents:'none',zIndex:4,display:'none',overflow:'visible'});
  dimSvg.innerHTML=[0,1,2,3].map(i=>`<g data-d="${i}"><line/><line class="t0"/><line class="t1"/><text/></g>`).join('');
  document.body.append(dimSvg);
  const dims={redraw:true,sig:''};
  const mmText=v=>Math.round(v*1000).toLocaleString('en-US');
  function projectTo(p,cam,rect){ const v=p.clone().project(cam); return v.z>1||v.z<-1?null:[(v.x+1)/2*rect.width+rect.left,(1-v.y)/2*rect.height+rect.top]; }
  function drawDims(){
    const show=active&&prefs.dims&&selected&&!selected.hidden&&!drag?.marquee;
    dimSvg.style.display=show?'block':'none';
    if(!show) return;
    const cam=viewCam(), rect=canvas.getBoundingClientRect(), B=bounds();
    const rs=roots().filter(visible); if(!rs.length){dimSvg.style.display='none';return;}
    const U={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
    for(const i of rs){const e=extent(i);U.minX=Math.min(U.minX,i.pose[0]-e.w);U.maxX=Math.max(U.maxX,i.pose[0]+e.w);U.minZ=Math.min(U.minZ,i.pose[1]-e.d);U.maxZ=Math.max(U.maxZ,i.pose[1]+e.d);}
    const y=spatial?Math.min(...rs.map(i=>i.pose[3]))+.004:.05, SL=B.minX-.1, SR=B.maxX+.1, SF=B.maxZ+.1, SB=B.minZ-.1;
    const cx=(U.minX+U.maxX)/2, cz=(U.minZ+U.maxZ)/2, P=(x,z)=>new THREE.Vector3(x,y,z);
    const lines=[];
    lines.push(U.minX-SL<=SR-U.maxX?[P(SL,cz),P(U.minX,cz),U.minX-SL,'gap']:[P(U.maxX,cz),P(SR,cz),SR-U.maxX,'gap']);
    lines.push(SF-U.maxZ<=U.minZ-SB?[P(cx,U.maxZ),P(cx,SF),SF-U.maxZ,'gap']:[P(cx,SB),P(cx,U.minZ),U.minZ-SB,'gap']);
    if(rs.length===1){   // the piece's own width and depth along its edges
      const i=rs[0], [x,z,a]=i.pose, ux=new THREE.Vector3(Math.cos(a),0,-Math.sin(a)), uz=new THREE.Vector3(Math.sin(a),0,Math.cos(a)), c=P(x,z);
      const o=.07+(spatial?0:6/scale);
      lines.push([c.clone().addScaledVector(uz,i.d/2+o).addScaledVector(ux,-i.w/2),c.clone().addScaledVector(uz,i.d/2+o).addScaledVector(ux,i.w/2),i.w,'size']);
      lines.push([c.clone().addScaledVector(ux,i.w/2+o).addScaledVector(uz,-i.d/2),c.clone().addScaledVector(ux,i.w/2+o).addScaledVector(uz,i.d/2),i.d,'size']);
    } else {
      lines.push([P(U.minX,U.maxZ+.09),P(U.maxX,U.maxZ+.09),U.maxX-U.minX,'size']);
      lines.push([P(U.maxX+.09,U.minZ),P(U.maxX+.09,U.maxZ),U.maxZ-U.minZ,'size']);
    }
    dimSvg.querySelectorAll('g').forEach((g,k)=>{
      const L=lines[k], a=L&&projectTo(L[0],cam,rect), b=L&&projectTo(L[1],cam,rect);
      if(!L||!a||!b||L[2]<.005||Math.hypot(b[0]-a[0],b[1]-a[1])<14){g.style.display='none';return;}
      g.style.display='';
      const color=L[3]==='gap'?'#fc3a60':'#00e5e6', [ln,t0,t1]=g.querySelectorAll('line'), tx=g.querySelector('text');
      const set=(el,o)=>{for(const [k,v] of Object.entries(o)) el.setAttribute(k,v);};
      set(ln,{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:color,'stroke-width':1.5,'stroke-dasharray':L[3]==='gap'?'5 4':''});
      const nx=-(b[1]-a[1]), ny=b[0]-a[0], n=Math.hypot(nx,ny)||1, tick=5;
      set(t0,{x1:a[0]-nx/n*tick,y1:a[1]-ny/n*tick,x2:a[0]+nx/n*tick,y2:a[1]+ny/n*tick,stroke:color,'stroke-width':1.5});
      set(t1,{x1:b[0]-nx/n*tick,y1:b[1]-ny/n*tick,x2:b[0]+nx/n*tick,y2:b[1]+ny/n*tick,stroke:color,'stroke-width':1.5});
      set(tx,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2-6,fill:'#fff','text-anchor':'middle','font-size':12,'font-weight':600,'font-family':'"IBM Plex Sans Thai",sans-serif',stroke:'#0c151b','stroke-width':3.5,'paint-order':'stroke'});
      tx.textContent=mmText(L[2]);
    });
  }
  // called every frame by the page while the editor is open
  function tick(){
    if(!active) return;
    const now=performance.now(), dt=Math.min(.05,(now-(lastTick||now))/1000); lastTick=now;
    fly(dt);
    if(quickDirty){ quickDirty=false; updateQuick(); }
    layoutHandles();
    if(anim){
      const C=perspective;
      C.position.lerp(anim.p,.18); controls.target.lerp(anim.t,.18);
      if(C.position.distanceTo(anim.p)<.004){ C.position.copy(anim.p); controls.target.copy(anim.t); anim=null; }
      controls.update();
    }
    const cam=viewCam(), e=cam.matrixWorld.elements;
    const sig=e[12].toFixed(4)+e[13].toFixed(4)+e[14].toFixed(4)+e[0].toFixed(4)+e[2].toFixed(4)+e[9].toFixed(4)+(cam.zoom||1)+canvas.clientWidth;
    if(dims.redraw||sig!==dims.sig){ dims.sig=sig; dims.redraw=false; drawDims(); placeQuick(); }
  }

  // ---- keyboard shortcuts ----
  addEventListener('keydown',e=>{
    if(!active || !library.hidden || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k=e.key, low=k.toLowerCase(), mod=e.metaKey||e.ctrlKey;
    if(placing&&!mod){
      if(k==='Escape'){ e.preventDefault(); return endPlace(false); }
      if(k==='Enter'){ e.preventDefault(); return endPlace(true); }
      if(low==='q'||low==='e'||low==='r'){ turn((low==='q'?1:-1)*(e.shiftKey?Math.PI/2:Math.PI/18)); return; }
    }
    if(k==='Escape'&&!ctx.hidden){ ctx.hidden=true; return; }
    if(k==='Escape'&&!pop.hidden){ pop.hidden=true; return; }
    if(k==='Escape'){ if(selection.size>1) return setSelection([selected],selected); if(selected) return deselect(); return open(false); }
    if(mod&&low==='z'){ e.preventDefault(); return e.shiftKey?redo():undo(); }
    if(mod&&low==='y'){ e.preventDefault(); return redo(); }
    if(mod&&low==='d'){ e.preventDefault(); finish(); return duplicate(); }
    if(mod&&low==='a'){ e.preventDefault(); return selectAll(); }
    if(mod&&low==='g'){ e.preventDefault(); return group(!e.shiftKey); }
    if(mod) return;
    if(e.altKey&&low==='h'){ e.preventDefault(); return showAll(); }
    if(k==='Home'){ e.preventDefault(); return fitAll(); }
    if(['1','2','3','0'].includes(k)) return setGizmo({1:'translate',2:'rotate',3:'scale',0:'off'}[k]);
    if(!selected) return;
    if(k==='Delete'||k==='Backspace'){ e.preventDefault(); return removeSel(); }
    if(low==='f') return fitSel();
    if(low==='l') return toggleLock();
    if(low==='m') return toggleWall();
    if(low==='h') return hideSel();
    if(low==='g') return drop();
    if(low==='q'||low==='e'||low==='r'){ finish(); const before=state(); turn((low==='q'?1:-1)*Math.PI/18); return commit(before); }
    const step=e.shiftKey?.1:.01;
    const arrows={ArrowLeft:[-step,0],ArrowRight:[step,0],ArrowUp:[0,-step],ArrowDown:[0,step]};
    if(arrows[k]||k==='PageUp'||k==='PageDown'){
      e.preventDefault(); finish();
      const before=state(), [x,z,a,y]=selected.pose;
      if(arrows[k]) move(x+arrows[k][0],z+arrows[k][1],a,y);
      else move(x,z,a,Math.min(2.4-selected.h,Math.max(0,y+(k==='PageUp'?step:-step))));
      commit(before);
    }
  });
  // ======== game-style controls: hover highlight, quick bar on the piece, right-click menu,
  // drag handles to resize, click-to-place from the library, creative-mode flying (W A S D) ========
  let lastTick=0;
  const tag=document.createElement('div'); tag.id='hoverTag'; document.body.append(tag);
  const showTag=(e,text)=>{ tag.textContent=text; tag.style.display='block'; tag.style.left=e.clientX+16+'px'; tag.style.top=e.clientY+18+'px'; };
  const hideTag=()=>{ tag.style.display='none'; };

  // -- hover: a soft box + the piece's name under the mouse, so you see what a click will pick --
  const hoverBox=new THREE.Box3Helper(new THREE.Box3(),0xffffff);
  Object.assign(hoverBox.material,{depthTest:false,depthWrite:false,transparent:true,opacity:.6,toneMapped:false});
  hoverBox.renderOrder=101; hoverBox.visible=false; guides.add(hoverBox);
  let hovered=null, hoverT=0;
  function setHover(item,e){
    if(hovered!==item){ hovered=item; invalidate(); }
    hoverBox.visible=!!item;
    if(!item){ if(!placing&&!hd) hideTag(); return; }
    hoverBox.box.makeEmpty();
    for(const i of groupOf(item)) for(const p of i.parts) if(!p.object.isLight&&p.object.visible) hoverBox.box.expandByObject(p.object);
    hoverBox.box.expandByScalar(.006);
    if(e) showTag(e,(item.locked?'🔒 ':'')+item.name+(item.gid&&!e.altKey?' · ทั้งกลุ่ม':''));
  }
  function hoverMove(e){
    if(e.pointerType==='touch') return;
    const now=performance.now(); if(now-hoverT<40) return; hoverT=now;
    if(!active||drag||gz||orbitOnly||e.buttons||!library.hidden||!ctx.hidden){ canvas.style.cursor=''; return setHover(null); }
    const grip=handleAt(e);
    if(grip!==hotHandle){ hotHandle=grip; invalidate(); }
    if(grip){ setHover(null); canvas.style.cursor='grab'; showTag(e,'ลากเพื่อยืด / หด'); return; }
    const hit=spatial?pick3D(e):pickPlan(e);
    const item=hit?.item||null;
    canvas.style.cursor=item?(selection.has(item)?'move':'pointer'):'';
    setHover(item&&!selection.has(item)?item:null,e);
    if(item&&selection.has(item)) showTag(e,'ลากเพื่อย้าย · คลิกขวาดูคำสั่ง');
    else if(!item) hideTag();
  }

  // -- quick bar: the everyday buttons float above the selected piece --
  const quick=document.createElement('div'); quick.id='quick'; quick.hidden=true;
  quick.innerHTML='<span class="qn"></span>'+
    '<button data-q="turnL" data-tip="หมุนซ้าย 10° (Q)">↶</button><button data-q="turnR" data-tip="หมุนขวา 10° (E)">↷</button>'+
    '<button data-q="tint" data-tip="สี / วัสดุ">🎨</button><button data-q="wall" data-tip="ติดผนัง (M)">▥</button>'+
    '<button data-q="dupe" data-tip="ทำซ้ำ (Ctrl/⌘ + D)">⧉</button><button data-q="align" data-tip="จัดแนว / เว้นระยะ">⇹</button>'+
    '<button data-q="group" data-tip="รวมเป็นกลุ่ม (Ctrl/⌘ + G)">▣</button><button data-q="lock" data-tip="ล็อก (L)">🔒</button>'+
    '<button data-q="del" class="danger" data-tip="ลบ (Delete)">🗑</button><div id="quickPop" hidden></div>';
  document.body.append(quick);
  const pop=quick.querySelector('#quickPop'), q=k=>quick.querySelector(`[data-q="${k}"]`);
  const grouped=()=>!!selected?.gid&&[...selection].every(i=>i.gid===selected.gid);
  function updateQuick(){
    const on=active&&!!selected&&!selected.hidden&&!placing;
    quick.hidden=!on;
    if(!on){ pop.hidden=true; return; }
    const rs=roots(), mounts=[...selection].filter(mountable), onWall=mounts.length&&mounts.every(i=>i.wall);
    quick.querySelector('.qn').textContent=selection.size>1?(grouped()?'กลุ่ม ':'')+selection.size+' ชิ้น':selected.name;
    q('wall').hidden=!mounts.length; q('wall').setAttribute('aria-pressed',String(!!onWall)); q('wall').dataset.tip=onWall?'กลับมาตั้งพื้น (M)':'ติดผนัง: ซ่อนฐาน ชิดผนังที่ใกล้ที่สุด (M)';
    q('tint').hidden=![...selection].some(tintable);
    q('align').hidden=rs.length<2;
    q('group').hidden=rs.length<2&&!grouped();
    q('group').textContent=grouped()?'▢':'▣'; q('group').dataset.tip=grouped()?'แยกกลุ่ม (Ctrl/⌘ + Shift + G)':'รวมเป็นกลุ่ม (Ctrl/⌘ + G)';
    q('lock').textContent=anyLocked()?'🔓':'🔒'; q('lock').dataset.tip=anyLocked()?'ปลดล็อก (L)':'ล็อก: คลิกในฉากจะไม่โดน (L)';
    const kids=[...descendants(selected)].filter(i=>!i.removed).length-1;
    q('del').dataset.tip=rs.length>1?'ลบ '+rs.length+' ชิ้น (Delete)':kids?'ลบพร้อมของที่ติดอยู่ '+kids+' ชิ้น (Delete)':'ลบ (Delete)';
    if(!pop.hidden&&(pop.dataset.kind==='align'&&rs.length<2||pop.dataset.kind==='tint'&&q('tint').hidden)) pop.hidden=true;
    if(!pop.hidden&&pop.dataset.kind==='tint') markTint();
    placeQuick();
  }
  const qBox=new THREE.Box3();
  function placeQuick(){
    if(quick.hidden) return;
    quick.classList.toggle('busy',!!(drag?.started||hd||gz||flyMoving));
    qBox.makeEmpty();
    for(const i of roots()) if(visible(i)) for(const p of i.parts) if(!p.object.isLight&&p.object.visible) qBox.expandByObject(p.object);
    if(qBox.isEmpty()) return;
    const c=qBox.getCenter(vector()); c.y=qBox.max.y;
    const rect=canvas.getBoundingClientRect(), at=projectTo(c,viewCam(),rect), W=quick.offsetWidth, H=quick.offsetHeight;
    const head=(document.querySelector('#editHead')?.getBoundingClientRect().bottom||0)+10, foot=panel.getBoundingClientRect().top-10;
    // stays on screen: when the piece is out of view the bar waits at the nearest edge
    const x=Math.max(rect.left+W/2+8,Math.min(rect.right-W/2-8,at?at[0]:rect.left+rect.width/2));
    const y=Math.max(head+H,Math.min(foot,at?at[1]-14:head+H));
    quick.style.left=x+'px'; quick.style.top=y+'px';
  }
  function markTint(){ for(const b of pop.querySelectorAll('[data-tint]')) b.setAttribute('aria-pressed',String((selected?.tint||'')===b.dataset.tint)); }
  function openPop(kind){
    if(!pop.hidden&&pop.dataset.kind===kind){ pop.hidden=true; return; }
    pop.dataset.kind=kind; pop.hidden=false;
    if(kind==='tint'){
      pop.innerHTML='<b>สี / วัสดุ</b><div class="sw">'+TINTS.map(([id,label,c])=>`<button data-tint="${id}" data-tip="${label}" aria-label="${label}" style="--c:${SWATCH[id]||(c==null?'transparent':'#'+c.toString(16).padStart(6,'0'))}"></button>`).join('')+'</div>';
      markTint();
    } else {
      pop.innerHTML='<b>จัดแนว</b><div class="al">'+[['left','⇤ ชิดซ้าย'],['cx','↔ กึ่งกลาง'],['right','⇥ ชิดขวา'],['back','⤒ ชิดหลัง'],['cz','↕ กึ่งกลาง'],['front','⤓ ชิดหน้า']]
        .map(([k,l])=>`<button data-align="${k}">${l}</button>`).join('')+'</div><div class="al two"><button data-align="distX">⋯ เว้นเท่ากัน ซ้าย–ขวา</button><button data-align="distZ">⋮ เว้นเท่ากัน หน้า–หลัง</button></div>';
    }
  }
  function setTint(id){
    if(!selected) return;
    const before=state();
    for(const i of selection) if(tintable(i)){ i.tint=id; applyTint(i); }
    commit(before); markTint();
  }
  for(const ev of ['pointerdown','pointerup','wheel']) quick.addEventListener(ev,e=>e.stopPropagation());
  quick.onclick=e=>{
    const b=e.target.closest('button'); if(!b) return;
    e.stopPropagation();
    if(b.dataset.tint!==undefined) return setTint(b.dataset.tint);
    if(b.dataset.align){ finish(); return align(b.dataset.align); }
    const k=b.dataset.q; if(!k) return;
    if(k==='tint'||k==='align') return openPop(k);
    finish(); pop.hidden=true;
    const before=state();
    ({turnL:()=>{turn(Math.PI/18);commit(before);},turnR:()=>{turn(-Math.PI/18);commit(before);},wall:toggleWall,dupe:duplicate,
      group:()=>group(!grouped()),lock:toggleLock,del:removeSel})[k]?.();
  };

  // -- right-click menu (a right-drag still pans the camera) --
  const ctx=document.createElement('div'); ctx.id='ctxMenu'; ctx.hidden=true; document.body.append(ctx);
  let rDown=null, placeAt=null;
  // close the menu / popover on any press outside them (window capture: runs before the canvas handlers)
  addEventListener('pointerdown',e=>{
    if(!ctx.hidden&&!ctx.contains(e.target)) ctx.hidden=true;
    if(!pop.hidden&&!quick.contains(e.target)) pop.hidden=true;
  },true);
  canvas.addEventListener('pointerdown',e=>{
    if(!active||e.button!==2) return;
    if(placing){ e.stopImmediatePropagation(); endPlace(false); return; }
    rDown={x:e.clientX,y:e.clientY};
  },true);
  canvas.addEventListener('pointerup',e=>{
    if(e.button!==2||!rDown) return;
    const d=rDown; rDown=null;
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6) openMenu(e);
  });
  canvas.addEventListener('contextmenu',e=>{ if(active) e.preventDefault(); });
  function floorPoint(e){
    if(!spatial) return planPoint(e);
    cast(e); return raycaster.ray.intersectPlane(new THREE.Plane(up.clone(),-.04),vector());
  }
  function openMenu(e){
    if(!active||orbitOnly) return;
    finish();
    const hit=spatial?pick3D(e):pickPlan(e);
    if(hit&&!selection.has(hit.item)){ pinned=false; refreshMenus(hit.item.id); }
    const rows=[], A=(label,key,fn,cls='')=>rows.push({label,key,fn,cls});
    const turnBy=r=>()=>{const before=state();turn(r);commit(before);};
    if(hit){
      const mounts=[...selection].filter(mountable);
      A('⧉ ทำซ้ำ','Ctrl+D',duplicate);
      A('↻ หมุน 90°','Shift+E',turnBy(-Math.PI/2));
      if(mounts.length) A(mounts.every(i=>i.wall)?'▥ ตั้งพื้น':'▥ ติดผนัง','M',toggleWall);
      A('⤓ วางลงพื้น / โต๊ะ','G',drop);
      if([...selection].some(tintable)) A('🎨 สี / วัสดุ…','',()=>openPop('tint'));
      if(roots().length>1) A('⇹ จัดแนว…','',()=>openPop('align'));
      if(roots().length>1&&!grouped()) A('▣ รวมเป็นกลุ่ม','Ctrl+G',()=>group(true));
      if([...selection].some(i=>i.gid)) A('▢ แยกกลุ่ม','Ctrl+Shift+G',()=>group(false));
      A(anyLocked()?'🔓 ปลดล็อก':'🔒 ล็อก','L',toggleLock);
      A('◌ ซ่อน','H',hideSel);
      A('⌕ ซูมไปที่ชิ้นนี้','F',fitSel);
      rows.push(null);
      A('🗑 ลบ','Delete',removeSel,'danger');
    } else {
      const at=floorPoint(e), n=items.filter(i=>i.hidden&&!i.removed).length;
      A('＋ เพิ่มของตรงนี้','',()=>{ placeAt=at; library.hidden=false; search.value=''; catalog(); });
      if(n) A('◉ แสดงที่ซ่อน ('+n+')','Alt+H',showAll);
      A('☰ เลือกทั้งหมด','Ctrl+A',selectAll);
      A('⌂ ดูทั้งบูธ','Home',fitAll);
      if(history.length) A('↩ ย้อนกลับ','Ctrl+Z',undo);
      if(selected) A('✕ ไม่เลือกอะไร','Esc',deselect);
    }
    ctx.replaceChildren(...rows.map(r=>{
      if(!r) return document.createElement('hr');
      const b=document.createElement('button'); b.className=r.cls; b.innerHTML=`<span></span><kbd></kbd>`;
      b.firstChild.textContent=r.label; b.lastChild.textContent=r.key;
      b.onclick=ev=>{ ev.stopPropagation(); ctx.hidden=true; r.fn(); };
      return b;
    }));
    ctx.hidden=false;
    const W=ctx.offsetWidth, H=ctx.offsetHeight;
    ctx.style.left=Math.min(e.clientX,innerWidth-W-8)+'px'; ctx.style.top=Math.min(e.clientY,innerHeight-H-8)+'px';
  }
  for(const ev of ['pointerdown','wheel']) ctx.addEventListener(ev,e=>e.stopPropagation());

  // -- resize handles: round grips on the sides (and top) of a stretchable piece; drag one, the far side stays put --
  const HAX={x:{dim:'w',key:'sx'},z:{dim:'d',key:'sz'},y:{dim:'h',key:'sy'}};
  const gripGeo=new THREE.SphereGeometry(1,18,12);
  const rimMat=new THREE.MeshBasicMaterial({color:0xffffff,depthTest:false,depthWrite:false,transparent:true,toneMapped:false,side:THREE.BackSide});
  const handles=[['x',1],['x',-1],['z',1],['z',-1],['y',1]].map(([axis,side])=>{
    const m=new THREE.Mesh(gripGeo,new THREE.MeshBasicMaterial({color:0x00e5e6,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}));
    const rim=new THREE.Mesh(gripGeo,rimMat); rim.scale.setScalar(1.4); rim.renderOrder=105; m.add(rim);
    m.renderOrder=106; m.visible=false; m.userData={axis,side}; guides.add(m); return m;
  });
  let hd=null, hotHandle=null;
  const axisDir=(axis,a)=>axis==='x'?new THREE.Vector3(Math.cos(a),0,-Math.sin(a)):axis==='z'?new THREE.Vector3(Math.sin(a),0,Math.cos(a)):up.clone();
  function layoutHandles(){
    const it=selected, st=it?.stretch||'';
    const on=active&&it&&selection.size===1&&st&&!it.hidden&&!it.locked&&!drag?.started&&!placing&&!gz&&!flyMoving&&!it.rx&&!it.rz;
    const cam=viewCam();
    for(const m of handles){
      const {axis,side}=m.userData;
      m.visible=!!on&&st.includes(axis)&&(axis!=='y'||spatial);
      if(!m.visible) continue;
      const [x,z,a,y]=it.pose, half=axis==='x'?it.w/2:axis==='z'?it.d/2:it.h;
      m.position.set(x,axis==='y'?y:spatial?y+it.h/2:y+it.h,z).addScaledVector(axisDir(axis,a),side*half);
      const wpp=cam.isPerspectiveCamera?2*m.position.distanceTo(cam.position)*Math.tan(THREE.MathUtils.degToRad(cam.fov/2))/Math.max(1,canvas.clientHeight)
        :(cam.top-cam.bottom)/(cam.zoom||1)/Math.max(1,canvas.clientHeight);
      const hot=hd?.m===m||(!hd&&hotHandle===m);
      m.scale.setScalar(wpp*(hot?9:7));
      m.material.color.set(hd?.m===m?0xfc3a60:hot?0x8ffcff:0x00e5e6);
    }
  }
  function handleAt(e){
    const cam=viewCam(), rect=canvas.getBoundingClientRect(); let best=null, bd=13;
    for(const m of handles){
      if(!m.visible) continue;
      const p=projectTo(m.position,cam,rect); if(!p) continue;
      const d=Math.hypot(p[0]-e.clientX,p[1]-e.clientY); if(d<bd){ bd=d; best=m; }
    }
    return best;
  }
  function startHandle(m,e){
    const it=selected, {axis,side}=m.userData, u=axisDir(axis,it.pose[2]).multiplyScalar(side);
    const look=viewCam().getWorldDirection(vector());
    const n=look.clone().sub(u.clone().multiplyScalar(look.dot(u)));       // faces the camera, holds the axis
    if(n.lengthSq()<1e-6) n.copy(axis==='y'?new THREE.Vector3(look.x,0,look.z):up);
    const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n.normalize(),m.position);
    cast(e);
    hd={m,axis,u,pl,id:e.pointerId,s0:raycaster.ray.intersectPlane(pl,vector())||m.position.clone(),before:state(),pose:it.pose.slice(),
      size0:it[HAX[axis].dim],kids:[...descendants(it)].filter(i=>i!==it).map(i=>[i,i.pose.slice()])};
    controls.enabled=false; hideTag(); invalidate();
  }
  function dragHandle(e){
    cast(e);
    const p=raycaster.ray.intersectPlane(hd.pl,vector()); if(!p) return;
    const it=selected, step=e.shiftKey||prefs.grid==='0'?.001:.01;
    const size=Math.max(.05,Math.round((hd.size0+p.sub(hd.s0).dot(hd.u))/step)*step);
    stretchTo(it,HAX[hd.axis].key,size);                       // keeps the 2.40 m rule
    const real=it[HAX[hd.axis].dim], [x,z,a,y]=hd.pose;
    if(hd.axis!=='y'){ const c=hd.u.clone().multiplyScalar((real-hd.size0)/2); relocate(it,[x+c.x,z+c.z,a,y]); }
    for(const [k,pose] of hd.kids) relocate(k,pose);           // things standing on / hanging from it stay where they are
    const word=hd.axis==='x'?'ยาว ':hd.axis==='y'?'สูง ':it.group==='ผนังและกั้นห้อง'?'หนา ':'ลึก ';
    showTag(e,word+mmText(real)+' มม.'+(hd.axis==='y'&&y+real>=2.399?' · สูงสุด 2,400 จากพื้นห้าง':''));
    update();
  }
  function endHandle(){
    const h=hd; if(!h) return; hd=null;
    controls.enabled=spatial; hideTag(); guideX.visible=guideZ.visible=false;
    commit(h.before); gizmoSync();
  }

  // -- click-to-place: a piece picked in the library follows the mouse; click to drop it, Q / E turn, Esc cancels --
  function startPlace(item){
    if(!item||!active) return item;
    const table=!!item.parent&&!!find(item.parent)?.top, wall=item.group==='ของติดผนัง';
    if(!table&&!wall&&item.pose[3]>.3) return item;     // ceiling pieces stay where they were put
    placing={item,table,wall,y:item.pose[3],host:find(item.parent)||null,before:history.length?history.pop():state()};
    future.length=0;
    note=wall?'ชี้ที่ผนังแล้วคลิกเพื่อติด · Esc ยกเลิก':'คลิกเพื่อวาง · Q / E หมุน · Esc ยกเลิก';
    if(placeAt){ const at=placeAt; placeAt=null; if(!wall) placeXZ(at.x,at.z,placing.y); }
    quickDirty=true; update();
    return item;
  }
  function placeXZ(x,z,y){
    const it=placing.item, g=gridStep();
    let nx=snapTo(x,g), nz=snapTo(z,g);
    [nx,nz]=objectSnap(nx,nz,it.pose[2]);
    move(nx,nz,it.pose[2],y);
  }
  // wall pieces (frames, screens, light boxes…): follow the wall under the cursor, back flush, front to the room
  function wallFromEvent(e){
    const it=placing.item, fam=new Set(); for(const d of descendants(it)) for(const p of d.parts) p.object.traverse(o=>fam.add(o));
    let hit=null, aim=null;
    if(spatial){
      cast(e);
      const own=new Map();
      for(const i of items){ if(!visible(i)||isFlat(i)) continue; for(const p of i.parts) p.object.traverseVisible(o=>{ if(o.isMesh&&!fam.has(o)&&!o.material?.transparent) own.set(o,i); }); }
      const h=raycaster.intersectObjects([...own.keys()],false).find(h=>h.face);
      if(h){
        const n=h.face.normal.clone().transformDirection(h.object.matrixWorld), host=own.get(h.object);
        meshBox.setFromObject(h.object);
        // an upright face of something tall enough to hang things on: walls, panels, columns, counter fronts
        if(Math.abs(n.y)<.35&&(host.h>=.5||meshBox.max.y-meshBox.min.y>=.9)){ n.y=0; n.normalize(); if(n.dot(raycaster.ray.direction)>0) n.negate(); hit={point:h.point,normal:n,object:h.object}; }
        else aim=h.point;
      }
      if(!hit&&!aim) aim=raycaster.ray.intersectPlane(new THREE.Plane(up.clone(),-.04),vector());
    } else aim=planPoint(e);
    const [,,a,y]=it.pose, H=it.h;
    if(!hit){   // pointing at the floor / a table top: the nearest wall from there
      if(!aim) return;
      const B=bounds();
      relocate(it,[Math.min(Math.max(aim.x,B.minX),B.maxX),Math.min(Math.max(aim.z,B.minZ),B.maxZ),a,y]);
      for(const q of it.parts) q.object.updateMatrixWorld(true);
      it.wall=snapWall(it,true);
      if(!it.wall) it.parent='';
      showTag(e,it.wall?'คลิกเพื่อติดผนังใกล้ที่สุด · หรือชี้ที่ผนังโดยตรง':'ชี้ที่ผนัง / แผงที่สูง เพื่อติด');
      return;
    }
    const n=hit.normal, ny=Math.min(Math.max(hit.point.y-H/2,.3),2.4-H);
    const f=new THREE.Vector3(0,0,1).applyQuaternion(it.parts[0].object.getWorldQuaternion(new THREE.Quaternion())); f.y=0;
    const na=a+Math.atan2(n.x,n.z)-Math.atan2(f.x,f.z);
    relocate(it,[hit.point.x+n.x*it.d/2,hit.point.z+n.z*it.d/2,na,ny]);
    for(const q of it.parts) q.object.updateMatrixWorld(true);
    const gap=backGap(it,hit.point,n);
    if(Number.isFinite(gap)){ const s2=.002-gap; relocate(it,[it.pose[0]+n.x*s2,it.pose[1]+n.z*s2,na,ny]); }
    const host=ownerOf(hit.object);
    it.parent=host&&!descendants(it).has(host)?host.id:'';
    it.wall=true;
    showTag(e,'คลิกเพื่อติด · ขอบบนสูง '+Math.round((ny+H)*1000).toLocaleString()+' มม. จากพื้นห้าง');
  }
  function placeFromEvent(e){
    if(!placing) return;
    if(placing.wall) return wallFromEvent(e);
    const it=placing.item, at=y=>{ if(!spatial) return planPoint(e); cast(e); return raycaster.ray.intersectPlane(new THREE.Plane(up.clone(),-y),vector()); };
    let y=placing.y, p=at(y), host=null;
    if(placing.table){
      const fam=descendants(it);
      for(const h of items.filter(h=>h.top&&visible(h)&&!fam.has(h)).sort((a,b)=>b.pose[3]+b.h-a.pose[3]-a.h)){
        const t=h.pose[3]+h.h, q=at(t);
        if(q&&insideTop(h,q.x,q.z)){ host=h; p=q; y=t; break; }
      }
      if(!host){ y=.04; p=at(y); }
      placing.host=host;
    }
    if(!p) return;
    placeXZ(p.x,p.z,y);
    showTag(e,placing.table&&!host?'วางบนพื้น · ชี้ที่โต๊ะ / เคาน์เตอร์เพื่อวางบนนั้น':'คลิกเพื่อวาง · Q / E หมุน · Esc ยกเลิก');
  }
  function endPlace(keep){
    const pl=placing; if(!pl) return;
    placing=null; hideTag(); quickDirty=true; guideX.visible=guideZ.visible=false;
    if(!keep){ applyState(pl.before); refreshMenus(null); note='ยกเลิกการวางแล้ว'; update(); return; }
    if(pl.table) pl.item.parent=pl.host?.id||'';
    note='';
    commit(pl.before);
  }

  // -- fly like creative mode: W A S D move, Space up, Shift (while flying) or C down; passes through everything --
  const flyKeys=new Set(), FLY=['KeyW','KeyA','KeyS','KeyD','Space','KeyC'];
  let flyLast=0, flyHeld=0, flyMoving=false, flyTold=false;
  addEventListener('keydown',e=>{
    if(!active||!library.hidden||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||e.metaKey||e.ctrlKey||e.altKey) return;
    const c=e.code;
    if(FLY.includes(c)||(/^Shift/.test(c)&&performance.now()-flyLast<1500)){
      flyKeys.add(c);
      if(c==='Space'){ e.preventDefault(); if(document.activeElement?.tagName==='BUTTON') document.activeElement.blur(); }
    }
  });
  addEventListener('keyup',e=>{ flyKeys.delete(e.code); if(e.code==='Space'&&active) e.preventDefault(); });
  addEventListener('blur',()=>flyKeys.clear());
  function fly(dt){
    const was=flyMoving; flyMoving=false;
    if(!flyKeys.size||!spatial||view!=='3d'){ flyHeld=0; if(was){ quickDirty=true; dims.redraw=true; } return; }
    const C=perspective, f=C.getWorldDirection(vector()); f.y=0;
    if(f.lengthSq()<1e-6) f.set(0,0,-1);
    f.normalize();
    const r=new THREE.Vector3(-f.z,0,f.x), v=vector(), K=c=>flyKeys.has(c);
    if(K('KeyW')) v.add(f); if(K('KeyS')) v.sub(f); if(K('KeyD')) v.add(r); if(K('KeyA')) v.sub(r);
    if(v.lengthSq()) v.normalize();
    if(K('Space')) v.y+=1;
    if(K('KeyC')||K('ShiftLeft')||K('ShiftRight')) v.y-=1;
    if(!v.lengthSq()) return;
    flyHeld+=dt; flyLast=performance.now(); anim=null;
    const p=C.position.clone().addScaledVector(v,(flyHeld>1.2?3.4:1.8)*dt);
    p.set(THREE.MathUtils.clamp(p.x,-14.6,14.6),THREE.MathUtils.clamp(p.y,.2,9),THREE.MathUtils.clamp(p.z,-7,13.3));
    const d=p.sub(C.position); C.position.add(d); controls.target.add(d); controls.update();
    flyMoving=true; dims.redraw=true; invalidate();
    if(!flyTold){ flyTold=true; note='โหมดบิน: W A S D เดิน · Space ขึ้น · Shift / C ลง'; update(); }
  }

  canvas.addEventListener('pointermove',e=>{
    if(hd&&hd.id===e.pointerId) return dragHandle(e);
    if(placing) return placeFromEvent(e);
    hoverMove(e);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(ev,e=>{ if(hd&&hd.id===e.pointerId) endHandle(); });
  canvas.addEventListener('pointerleave',()=>{ if(!placing&&!hd){ setHover(null); hideTag(); } hotHandle=null; });
  function gameOff(){
    if(placing) endPlace(true);
    quick.hidden=ctx.hidden=pop.hidden=true; hoverBox.visible=false; hideTag(); flyKeys.clear();
    for(const m of handles) m.visible=false;
    canvas.style.cursor='';
  }

  // minimal state for share links: only what differs from the layout as designed
  function exportState(){
    return snapshot().filter(r=>{
      const i=find(r.id);
      return r.id.startsWith('copy_')||r.removed||r.tint||r.sx||r.sy||r.sz||r.gid||r.locked||r.hidden||r.rx||r.rz||r.wall||r.parent!==(templates.get(r.type)?.parent||'')||i.base.some((v,k)=>Math.abs(v-r.pose[k])>1e-4);
    }).map(r=>({...r,pose:r.pose.map(v=>Math.round(v*1e4)/1e4)}));
  }
  function importState(id,records){
    memory.set('pixels.studio.v2.'+id,records);
    try{localStorage.setItem('pixels.studio.v2.'+id,JSON.stringify(records));}catch{}
  }
  return {exportState,importState,recordStyle,tick,
    refresh:()=>{if(active){resize();refreshMenus(selected?selected.id:null,true);}},get layoutId(){return layout?.id;},restore,load,guides,
    visibleItems:()=>items.filter(visible),allItems:()=>items,get camera(){return viewCam();},get spatial(){return spatial;},get active(){return active;}};
}
