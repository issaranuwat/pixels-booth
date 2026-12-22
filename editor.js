import {inventory,libraryType,CARD} from './inventory.js';
import {shape,unshape,axesOf,isRound,isGlow} from './resize.js';
import {bendable,bend,bentText,skin,feel,trace,local} from './bend.js';
import {save,get,backupOnce,project} from './projects.js';
import {sizeText} from './sizes.js';
import {EMPTY,records} from './presets.js';
import {createPhysics} from './physics.js';
import {HALL} from './mall-scene.js';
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
const WALLS = ['back','side','curve'];
const isFlat = i => FLAT.includes(i.type) || NOCLASH.includes(i.group) || /^cat_(pendant|trackSpot|haloRing|hanging)/.test(i.type);
// usable area: the 3 × 3 m booth by default, wider when the style panel picks a bigger booth
const bounds = () => globalThis.boothBounds || {minX: -1.4, maxX: 1.4, minZ: -1.4, maxZ: 1.4};

export function createEditor({scene, canvas, perspective, controls,walker, place, assets, layouts, setLayout, invalidate, toggle}) {
  const panel = document.querySelector('#tools'), side = document.querySelector('#inspector');   // bottom row, and the details beside the booth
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
  // a booth built from scratch is only listed in the work that has one
  const listPlans=()=>{ const own=!!project.layouts.X; if(plans.options.length!==layouts.length-(own?0:1)) plans.replaceChildren(...layouts.filter(l=>l.id!=='X'||own).map(l=>new Option(l.id==='X'?'ออกแบบเอง':'แบบ '+l.id+' · '+l.name,l.id))); };
  listPlans();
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
  const tintable=i=>i&&!['สินค้า','โครงสร้าง','ต้นไม้','ไฟส่องสว่าง','พรม'].includes(i.group)&&!/มาสคอต|กล้อง|โลโก้|ป้าย|จอ|โบรชัวร์|ไฟ|SMART|LIVE|วิดีโอ|หุ่น|พรม|ต้นไม้|ปาล์ม|แท็บเล็ต|NVR|MacBook|สติกเกอร์|ทีวี|ถังดับเพลิง|ธง|เจล|ปลั๊ก|กระดิ่ง|เครื่องรับ|เราเตอร์|มือถือ|บ้านจำลอง|ราง/.test(i.name);
  function restore() {
    for(const item of items) unshape(item);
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
  // production size of the main walls: the panel itself, without the 2 mm the skirting stands proud
  function wallSize(type){
    const w=globalThis.boothWalls, c=globalThis.boothCurve;
    return type==='curve'&&c?[null,c.size[0],c.size[1]]:w&&type==='back'?[null,w.back,w.t]:w&&type==='side'?[null,w.t,w.side]:null;
  }
  function makeItem(type,id,copy=false) {
    const definition=templates.get(type);
    const box=new THREE.Box3(), loose=new THREE.Box3();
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
      if(!object.isLight) object.traverse(o=>{ const b=o.geometry?.boundingBox; if(o.geometry&&!(b&&b.min.equals(b.max))){ if(!b)o.geometry.computeBoundingBox(); loose.union(meshBox.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
        if(o.isInstancedMesh){ if(!o.boundingBox)o.computeBoundingBox(); meshBox.copy(o.boundingBox).applyMatrix4(o.matrixWorld); }   // palm leaves
        box.union(meshBox); } });   // not the soft glows
      return {object,position:object.position.clone(),rotation:object.quaternion.clone(),scale:object.scale.clone(),visible:object.visible,
        matrix0:(object.updateWorldMatrix(true,true),object.matrixWorld.clone()),world:object.getWorldPosition(vector()),worldRotation:object.getWorldQuaternion(new THREE.Quaternion()),
        inverse:object.parent.getWorldQuaternion(new THREE.Quaternion()).invert()};
    });
    const center=box.getCenter(vector()), size=box.getSize(vector());
    const original=layout.place[type];
    const dims=type==='platform'?[null,boothSize.W-.2,boothSize.D-.2]:wallSize(type)||sizes[type];
    let real=null; if(/^(product\d|hero|nvr|(cam|demo|cCam|dCam|fCam)\d|(pole|totem|slat)Cam)$/.test(type)) for(const p of parts) p.object.traverse(o=>{real??=o.userData.real;});   // a camera turned to the aisle is still the same camera
    const base=[center.x,center.z,0,box.isEmpty()?0:box.min.y];
    if(original) base.splice(0,3,original[0],original[1],original[2]||0);
    if(type==='cart') base.splice(0,2,0,.35);
    const name=definition.name+(copy?' · '+id.split('_').at(-1):'');
    const w=dims?.[1]||Math.max(.045,size.x), d=dims?.[2]||Math.max(.045,size.z), h=baseHeight[type]!==undefined?baseHeight[type]-base[3]:size.y;
    const feet=[]; for(const p of parts) p.object.traverse(o=>{if(o.isMesh&&o.userData.base) feet.push(o);});
    return {...definition,id,type,copy,name,parts,base,pose:base.slice(),parent:copy?'':definition.parent,w,d,h,w0:w,d0:d,h0:h,rw:real?.[0]||dims?.[1]||size.x,rd:real?.[2]||dims?.[2]||size.z,rh:real?.[1]||h,sunk:box.isEmpty()?0:box.min.y-loose.min.y,materialOf:o=>orig.get(o)||o.material,removed:!copy&&!!definition.off,sx:1,sy:1,sz:1,feet,wall:false};
  }
  const ex=new THREE.Vector3(1,0,0), ey=new THREE.Vector3(0,1,0), ez=new THREE.Vector3(0,0,1), tmpE=new THREE.Vector3();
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
    // 'p' pieces (plants, logos, lamps…) keep their proportions: plain scaling. Everything else is rebuilt solid by solid.
    const whole=!item.path&&item.stretch==='p'&&(item.sx!==1||item.sy!==1), S=[item.sx||1,item.sy||1,item.sz||1];
    if(item.path) bend(item); else if(!whole) shape(item); else if(item.shaped) unshape(item);
    for(const p of item.parts){
      const off=p.world.clone().sub(origin), size=p.scale.clone();
      if(whole){
        qb.setFromAxisAngle(up,item.base[2]); qa.copy(qb).invert();
        off.y+=mid; off.applyQuaternion(qa); off.set(off.x*S[0],off.y*S[1],off.z*S[2]); off.applyQuaternion(qb); off.y-=mid;
        qa.multiply(p.worldRotation);
        for(const [k,e] of [['x',ex],['y',ey],['z',ez]]){ const d=tmpE.copy(e).applyQuaternion(qa); size[k]*=Math.hypot(d.x*S[0],d.y*S[1],d.z*S[2]); }
      }
      const world=off.applyQuaternion(rotation).add(new THREE.Vector3(x,y+mid,z));
      p.object.position.copy(p.object.parent.worldToLocal(world));
      p.object.quaternion.copy(p.inverse).multiply(rotation).multiply(p.worldRotation);
      p.object.visible=p.visible&&!item.removed&&!item.hidden;
      p.object.scale.copy(size);
      p.object.updateMatrixWorld(true);
    }
    // bases hide on the wall; a base that is itself one of the parts also follows removed / hidden
    for(const o of item.feet||[]){ const p=item.parts.find(p=>p.object===o); o.visible=!item.wall&&(!p||(p.visible&&!item.removed&&!item.hidden)); }
    item.w=item.w0*(item.sx||1); item.h=item.h0*(item.sy||1); item.d=item.d0*(item.sz||1);
    if(item.tint!==undefined&&tintable(item)) applyTint(item);
    if(isCam(item)) bracket(item);
  }
  function snapshot(){
    landNow();
    const k=v=>v&&Math.abs(v-1)>1e-4?Math.round(v*1e4)/1e4:undefined;
    const t=v=>v?Math.round(v*1e4)/1e4:undefined;
    return items.map(({id,type,pose,base,parent,removed,removedBy,tint,sx,sy,sz,gid,locked,hidden,rx,rz,wall,follow})=>({id,type,pose:[...pose],parent,removed:!!removed,removedBy,tint:tint||undefined,
      b:WALLS.includes(type)||PALM.test(type)?[t(base[0])||0,t(base[1])||0]:undefined,   // walls change length: remember which middle this position refers to
      sx:k(sx),sy:k(sy),sz:k(sz),gid:gid||undefined,locked:locked||undefined,hidden:hidden||undefined,rx:t(rx),rz:t(rz),wall:wall||undefined,follow}));
  }
  // Three pieces changed their reference point after layouts had been saved: the two big logos used to be measured before
  // their outlines had loaded, and the demo camera on the pole came down 140 mm to stay under 2,400. A saved position is
  // read against whichever reference it fits, so old work opens exactly where it was. Returns true if anything changed.
  // Palms were measured by their unplaced leaves, 261 mm below the pot: saves without `b` still count from there.
  const PALM=/^palm[12]$/, REBASE={large:['cart',[0,0,0,0]],archLogo:['arch',[-.9395,1.383,0,2.1894]],poleCam:['pole',[1.12,-1.1,0,2.29]]};
  function rebase(records){
    let changed=false;
    for(const [type,[hostType,old]] of Object.entries(REBASE)){
      const i=find(type), h=find(hostType), r=records.find(r=>r.id===type), hr=records.find(r=>r.id===hostType);
      if(!i||!h||r?.pose?.length!==4||!r.pose.every(Number.isFinite)) continue;
      const host=hr?.pose?.length===4?hr.pose:h.base, turn=(x,z,a)=>[x*Math.cos(a)+z*Math.sin(a),z*Math.cos(a)-x*Math.sin(a)];
      const at=turn(r.pose[0]-host[0],r.pose[1]-host[1],-host[2]), rel=b=>[b[0]-h.base[0],b[1]-h.base[1],b[3]-h.base[3]];
      const far=b=>{const q=rel(b);return Math.hypot(at[0]-q[0],at[1]-q[1],r.pose[3]-host[3]-q[2]);};
      if(far(old)>=far(i.base)) continue;
      const [dx,dz]=turn(i.base[0]-old[0],i.base[1]-old[1],r.pose[2]-i.base[2]);
      r.pose=[r.pose[0]+dx,r.pose[1]+dz,r.pose[2],r.pose[3]+i.base[3]-old[3]]; changed=true;
    }
    for(const r of records){
      if(!PALM.test(r.type)||r.b||r.pose?.length!==4) continue;
      const i=find(r.type)||makeItem(r.type,r.type); r.pose[3]+=i.sunk*(r.sy||1); changed=true;
      if((r.sy||1)!==1&&!r.parent&&r.pose[3]>.041&&r.pose[3]<.5) r.pose[3]=.04;   // shrunk palms used to be left hanging above the floor
    }
    for(const r of records){
      const i=WALLS.includes(r.type)&&find(r.id); if(!i||r.pose?.length!==4) continue;
      const was=r.b||{back:[0,-1.36],side:[-1.36,-.85]}[r.type]; if(!was) continue;
      const a=r.pose[2]-i.base[2], u=i.base[0]-was[0], v=i.base[1]-was[1];
      r.pose[0]+=u*Math.cos(a)+v*Math.sin(a); r.pose[1]+=v*Math.cos(a)-u*Math.sin(a);
    }
    return changed;
  }
  function build(data){
    restore();
    for(const t of templates.values()) if(t.inPlan) items.push(makeItem(t.id,t.id));
    // with a curved wall on, whatever hung on the straight walls hangs on it, and the other way round
    if(data?.length){ data=data.map(r=>({...r,pose:r.pose&&[...r.pose]})); if(rebase(data)) backupOnce(layout.id); }
    const curve=find('curve');
    for(const record of data||[]){
      if(!templates.has(record.type)||record.pose?.length!==4||!record.pose.every(Number.isFinite)) continue;
      let item=find(record.id);
      if(!item && record.id.startsWith('copy_')){
        item=makeItem(record.type,record.id,true);
        items.push(item);
      }
      const hung=record.parent||'', parent=curve&&(hung==='back'||hung==='side')?'curve':!curve&&hung==='curve'?templates.get(record.type).parent||'back':hung;
      if(item) Object.assign(item,{pose:[...record.pose],removed:record.removed,parent,removedBy:record.removedBy,tint:record.tint||'',
        sx:record.sx||1,sy:record.sy||1,sz:record.sz||1,gid:record.gid||'',locked:!!record.locked,hidden:!!record.hidden,rx:record.rx||0,rz:record.rz||0,wall:!!record.wall,follow:typeof record.follow==='boolean'?record.follow:undefined});
    }
    if(curve) for(const i of items) if(i.parent==='back'||i.parent==='side') i.parent='curve';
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
    items.forEach(renderItem); followAll();
    invalidate();
  }
  function load(current){
    falling=[];
    if(current.id!==layout?.id) physics.forget();
    layout=current;
    templates=inventory(current,place,assets);
    if(!memory.has(key())){
      try {
        const data=get(current.id,'e');
        if(Array.isArray(data)) memory.set(key(),data);
        else {
          const legacy=!location.search.match(/[?&](s|project)=/)&&JSON.parse(localStorage.getItem('pixels.arrange.v1.'+current.id));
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
    const mine=memory.get(key()); build(mine?.length?mine:records(layout.id));   // nothing saved = as designed (H and on are lists of pieces)
    if(!physics.known) physics.record();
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
    try {saved=save(layout.id,'e',data);} catch {saved=false;}
  }
  function commit(before){
    followAll();
    const falls=before?settle(before):[], now=state();
    if(before && !same(before,now)){
      history.push(before);
      if(history.length>100) history.shift();
      future.length=0;
    }
    store(now.items);
    startFalls(falls);
    update();
  }
  // after the floor / wall panel changed the room (its undo step is already recorded)
  function settleRoom(){ const falls=settle(null); store(snapshot()); startFalls(falls); update(); }
  // put a whole state back (undo / redo): items, and the style if it differs
  function applyState(st){
    landNow();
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
    physics.record();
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
    // no id = nothing selected: on opening, after a click on empty space, when the piece is gone
    selected=id==null?undefined:available.find(i=>i.id===id)||hidden.find(i=>i.id===id);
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
    listPlans();
    support.replaceChildren(new Option('พื้นบูธ',''));
    if(selected){
      const children=descendants(selected);
      for(const i of available) if(!children.has(i)&&(i.top||i.group==='โครงสร้าง'||i.group==='ผนังและกั้นห้อง'||i.group==='ไม้ระแนง'||i.group==='หลังคาและเพดาน'||i.id===selected.parent||i.type==='panel')){
        support.append(new Option('ติดกับ '+i.name,i.id));
      }
      support.value=selected.parent||'';
    }
    for(const el of [...panel.querySelectorAll('select,button:not(#undo,#redo,#toolMin,#more)'),...side.querySelectorAll('#support,[data-lift],#drop,#lock,#hide')]) el.disabled=!selected;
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
    const groups=new Map(), card=libraryType(templates);
    for(const t of templates.values()){
      if(card.get(t.id)!==t.id) continue;   // the same thing under another name: one card is enough
      const shownAs=CARD[t.id]||t.name;
      if(t.id==='curve'||![...templates.values()].some(o=>card.get(o.id)===t.id&&(shownAs+' '+o.name).toLowerCase().includes(query))) continue;   // the curved wall is made in "พื้น · ผนัง", not added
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
      const count=items.filter(i=>card.get(i.type)===t.id&&!i.removed).length;
      const pic=document.createElement('img');
      pic.alt=''; pic.loading='lazy'; pic.decoding='async';
      // pieces split off their host (TV screen, pole camera, leaflets…) still belong in the host's picture
      const extra=[...templates.values()].filter(c=>c.parent===t.id&&/^(standScreen|poleCam|totemCam|slatCam|archLogo|leaflet[0-9])$/.test(c.id)).flatMap(c=>c.parts);
      assets.thumb?.(extra.length?{...t,parts:[...t.parts,...extra]}:t,pic);
      const name=document.createElement('span');
      name.className='nm'; name.textContent=shownAs;
      const label=document.createElement('span');
      label.className='ct'; label.textContent=count?'มีในแปลน '+count+' ชิ้น · ＋ เพิ่มอีก':'＋ เพิ่ม';
      add.title=t.detail||shownAs;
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
  function segments(item){
    const c=globalThis.boothCurve, out=[]; if(!c) return out;
    const [px,pz,a]=item.pose, turn=a-item.base[2], C=Math.cos(turn), S=Math.sin(turn);
    const at=p=>{const u=p[0]-item.base[0],v=p[1]-item.base[1];return [px+u*C+v*S,pz+v*C-u*S];};
    for(let k=1;k<c.path.length;k++){
      const p=at(c.path[k-1]), q=at(c.path[k]);
      out.push({pose:[(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(q[1]-p[1],q[0]-p[0]),item.pose[3]],w:Math.hypot(q[0]-p[0],q[1]-p[1]),d:c.t,h:item.h});
    }
    return out;
  }
  function overlaps(first, second) {
    if(first.type==='curve') return segments(first).some(s=>overlaps(s,second));
    if(second.type==='curve') return segments(second).some(s=>overlaps(first,s));
    const [x,z,a]=first.pose;
    const [u,v,b]=second.pose;
    const radius=(item,angle)=> (item.w*Math.abs(Math.cos(angle))+item.d*Math.abs(Math.sin(angle)))/2;
    return [a,b,a+Math.PI/2,b+Math.PI/2].every(axis=>{
      const distance=Math.abs((x-u)*Math.cos(axis)-(z-v)*Math.sin(axis));
      return distance < radius(first,a-axis)+radius(second,b-axis)-.001;
    });
  }
  // ---- physics: solid walls, gravity ----
  const physics=createPhysics({items:()=>items,find,visible,descendants,relocate,bounds,isFlat,segments});
  const raised=new Set(), mustFall=new Set();   // lifted on purpose / let go in this edit
  let falling=[];
  const calm=matchMedia('(prefers-reduced-motion:reduce)');
  function settle(before){
    const old=new Map((before?.items||[]).map(r=>[r.id,r.pose])), moved=new Set([...selection].filter(i=>{const q=old.get(i.id);return q&&Math.hypot(q[0]-i.pose[0],q[1]-i.pose[1])>1e-4;}));
    const {falls,stuck}=physics.settle({lifted:new Set([...raised].map(find).filter(Boolean)),moved,must:new Set([...mustFall].map(find).filter(Boolean)),gravity:prefs.gravity!==false});
    const up1=[...raised].map(find).find(i=>i&&physics.rest(i)==='air'); if(up1) note='ลอย '+Math.round((up1.pose[3]-physics.under(up1).y)*1000)/10+' ซม. · กด G ให้ตกลงพื้น';
    if(stuck.length) note=stuck[0].name+' ไม่มีที่พอ ยังชนผนังอยู่';
    raised.clear(); mustFall.clear(); physics.record();
    return active&&!calm.matches?falls:[];
  }
  // the fall itself is only shown: what is saved already has the piece on the ground
  function startFalls(falls){ for(const {item,from} of falls){ const to=item.pose[3]; falling.push({item,to,y:from,v:0}); lift(item,from); } }
  const lift=(i,y)=>relocate(i,[i.pose[0],i.pose[1],i.pose[2],y]);
  function landNow(){ if(!falling.length) return; const list=falling; falling=[]; for(const f of list) if(items.includes(f.item)) lift(f.item,f.to); }
  function fallStep(dt){
    if(!falling.length) return;
    for(const f of falling){ f.v-=9.81*dt; f.y+=f.v*dt; if(f.y<=f.to){ f.y=f.to; f.v=-f.v*.24; f.done=f.v<.3; } if(items.includes(f.item)) lift(f.item,f.done?f.to:f.y); }
    falling=falling.filter(f=>!f.done&&items.includes(f.item)); update();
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
    const showAll=side.querySelector('#showAll'); showAll.hidden=!hiddenCount; showAll.textContent='แสดงที่ซ่อน ('+hiddenCount+')';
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
      panel.querySelector('#wallMount').hidden=true; stretchRow.hidden=true; fixedNote.hidden=true; tintRow.hidden=true;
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
    const st=axesOf(selected);
    stretchRow.hidden=!st; keepRound.hidden=!isRound(selected.type);
    fixedNote.hidden=!!st; if(!st) fixedNote.textContent='ขนาดจริง '+sizeText(selected)+' มม. · ชิ้นนี้มีขนาดเดียว ปรับไม่ได้';
    for(const [el,axis,dim] of [[sw,'x','w'],[sd,'z','d'],[sh,'y','h']]){
      el.parentElement.hidden=!st.includes(axis);
      if(document.activeElement!==el) el.value=Math.round(selected[dim]*1000);
    }
    sd.previousSibling.textContent=selected.group==='ผนังและกั้นห้อง'?'หนา ':WALLS.includes(selected.type)?'ผนังข้างยาว ':'ลึก ';
    if(document.activeElement!==ma) ma.value=degrees;
    tintRow.hidden=![...selection].some(tintable);
    for(const b of tintRow.querySelectorAll('button')) b.setAttribute('aria-pressed',String((selected.tint||'')===b.dataset.tint));
    side.querySelector('#lock').setAttribute('aria-pressed',String(anyLocked()));
    const wm=panel.querySelector('#wallMount'), mounts=[...selection].filter(mountable);
    wm.hidden=!mounts.length;
    const onWall=mounts.length&&mounts.every(i=>i.wall);
    wm.setAttribute('aria-pressed',String(!!onWall)); wm.textContent=onWall?'▥ ตั้งพื้น':'▥ ติดผนัง';
    wm.title=onWall?'กลับมาตั้งพื้นพร้อมฐาน (M)':'ติดผนัง: ซ่อนฐาน แล้วชิดผนังที่ใกล้ที่สุด (M)';
    side.querySelector('#lock').textContent=anyLocked()?'🔓 ปลดล็อก':'🔒 ล็อก';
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
    x+=ox; z+=oz; y=y0+dy;
    const group=[selected,...others], keep=group.map(i=>i.pose.slice());
    if(Math.abs(dy)>1e-4){   // up and down on purpose: never into the floor or the table it stands on
      const low=physics.under(selected,x0,z0,y0).y; y=Math.max(y,Math.min(y0,low)); for(const i of group) raised.add(i.id);
    }
    const kin=physics.known?.get(selected.id), face=!others.length&&kin?.on==='hung'&&kin.face&&!selected.wall&&physics.onFace(selected,x,z,y);
    if(face){ const [fx,fz,fy]=face; if(selected.parent&&find(selected.parent).type==='back') x=fx; else z=fz; y=Math.max(y<y0?.04:0,Math.min(y,fy)); }
    const shiftAll=(mx,mz,turned)=>{ for(const i of others){ const [u,v,b]=i.pose, [tu,tv,tb]=turned?target(i):[u,v,b]; relocate(i,turned?[tu-(x-x0)+mx,tv-(z-z0)+mz,tb,Math.max(0,i.pose[3]+y-y0)]:[u+mx,v+mz,b,i.pose[3]]); } const [u,v,b]=selected.pose; relocate(selected,turned?[x0+mx,z0+mz,a,y]:[u+mx,v+mz,b,selected.pose[3]]); };
    if(placing){   // following the cursor: jump there, then out of any wall
      shiftAll(x-x0,z-z0,true); const o=physics.resolve(group);
      if(o) shiftAll(o[0],o[1]); else group.forEach((i,k)=>relocate(i,keep[k]));
    } else {
      if(Math.abs(da)>1e-6||Math.abs(y-y0)>1e-6){
        shiftAll(0,0,true); const o=physics.resolve(group);
        if(!o){ group.forEach((i,k)=>relocate(i,keep[k])); note='หมุนตรงนี้ไม่ได้ ติดผนัง'; return update(); }
        shiftAll(o[0],o[1]);
      }
      const [sx,sz]=physics.sweep(group,x-selected.pose[0],z-selected.pose[1]); shiftAll(sx,sz);
    }
    update();
  }
  // turn the selection about its middle
  function turn(delta){
    if(blocked()||!selected) return;
    const rs=roots(); if(rs.length<2) return move(selected.pose[0],selected.pose[1],selected.pose[2]+delta,selected.pose[3]);
    const cx=rs.reduce((s,i)=>s+i.pose[0],0)/rs.length, cz=rs.reduce((s,i)=>s+i.pose[1],0)/rs.length, c=Math.cos(delta), sn=Math.sin(delta);
    const keep=rs.map(i=>i.pose.slice());
    for(const i of rs){ const [u,v,b,h]=i.pose; relocate(i,[cx+(u-cx)*c+(v-cz)*sn,cz+(v-cz)*c-(u-cx)*sn,b+delta,h]); }
    const o=physics.resolve(rs);
    if(o) for(const i of rs){ const [u,v,b,h]=i.pose; relocate(i,[u+o[0],v+o[1],b,h]); } else { rs.forEach((i,k)=>relocate(i,keep[k])); note='หมุนตรงนี้ไม่ได้ ติดผนัง'; }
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
  // small things moved over another table, stand or the bare floor belong to what is under them now
  function rehost(){
    if(selection.size===1 && !selected.wall && (selected.group==='สินค้า'||/^(product|hero$|tablet|nvr|stand[0-9]|heroStand|dCam|fCam|fStand|sku|cat_tableSign)/.test(selected.type)||selected.type.startsWith('cat_')&&selected.group==='ของบนโต๊ะ')){
      const [x,z,a]=selected.pose, from=selected.parent;
      const family=descendants(selected);
      const host=items.filter(i=>i.top&&visible(i)&&!family.has(i)&&insideTop(i,x,z)).sort((i,j)=>j.pose[3]+j.h-i.pose[3]-i.h)[0];
      selected.parent=host?.id||'';
      if(host) relocate(selected,[x,z,a,host.pose[3]+host.h]); else mustFall.add(selected.id);
      if((host?.id||'')!==from) refreshMenus(selected.id);
    }
  }
  function finish() {
    if (placing) endPlace(true);
    if (!drag) return;
    if(drag.marquee){ marqueeEnd(); return; }
    if(spatial) controls.enabled=!walker.on;
    const previous=drag.before;
    const moved=!drag.surface&&(selected.pose[0]!==drag.pose[0]||selected.pose[1]!==drag.pose[1]); if(drag.surface){ hideTag(); refreshMenus(selected.id,true); }
    drag=null;
    guideX.visible=guideZ.visible=false;
    if(moved && selection.size===1 && (selected.wall || bendable(selected)&&selected.follow!==false&&bentNear(selected))) snapWall(selected,true);
    if(moved) rehost();
    commit(previous);
  }
  function open(on){
    finish();
    pinned=false;
    active=guides.visible=on;
    library.hidden=true;
    document.body.classList.toggle('editing',on);
    orbitOnly=false;
    if(!on){ walker.leave(); gameOff(); setView('3d',true); gizmo.detach(); dimSvg.style.display='none'; toggle(false,spatial); return; }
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
  const fixedNote=document.querySelector('#fixedSize');
  const stretchRow=document.querySelector('#stretch'), sw=document.querySelector('#sizeW'), sd=document.querySelector('#sizeD'), sh=document.querySelector('#sizeH');
  const keepRound=document.querySelector('#keepRound'), roundBox=keepRound.querySelector('input');
  function stretchTo(item,axis,v,squeeze=false){
    const base={sx:item.w0,sz:item.d0,sy:item.h0}[axis];
    if(item.stretch==='p'){   // one factor for the whole piece; flat signs and logos keep their thickness
      const f=Math.min(THREE.MathUtils.clamp(v/base,.2,6),(2.4-item.pose[3])/item.h0);
      item.sx=item.sy=f; item.sz=item.d0<.12?1:f; renderItem(item); return;
    }
    const top=item.pose[3]+item.h;
    if(axis==='sy') v=Math.min(v,2.4-item.pose[3]);   // mall rule: nothing above 2,400 from the mall floor
    v=THREE.MathUtils.clamp(v,.02,16);
    if(WALLS.includes(item.type)){ const B=bounds(); v=THREE.MathUtils.clamp(v,.5,axis==='sx'?B.maxX-B.minX:B.maxZ-B.minZ); }
    item[axis]=v/base;
    if(axis!=='sy'&&isRound(item.type)&&roundBox.checked&&!squeeze) item.sx=item.sz=v/base;   // a round piece stays round
    renderItem(item);
    // what stands on a table or shelf goes up and down with its top
    if(axis==='sy'&&item.top) for(const k of items) if(k.parent===item.id&&!k.removed&&Math.abs(k.pose[3]-top)<.012) relocate(k,[k.pose[0],k.pose[1],k.pose[2],item.pose[3]+item.h]);
  }
  // resize, but not into a wall: first make room, else stop at the biggest size that fits
  function growTo(item,axis,v){
    const dim={sx:'w',sz:'d',sy:'h'}[axis], from=item[dim], at=item.pose.slice(), was=physics.inWall([item]);
    const fits=()=>{ relocate(item,at); const o=physics.resolve([item]); if(!o||was>5e-4) return was>5e-4; relocate(item,[at[0]+o[0],at[1]+o[1],at[2],at[3]]); return true; };
    stretchTo(item,axis,v); if(item[dim]<=from||fits()) return;
    let lo=from, hi=item[dim]; for(let k=0;k<9;k++){ const mid=(lo+hi)/2; stretchTo(item,axis,mid); if(fits()) lo=mid; else hi=mid; }
    stretchTo(item,axis,Math.floor(lo*1000)/1000); fits(); note='ขยายได้เท่านี้ ติดผนัง';
  }
  // The main walls keep their length in the booth style: turn a stretch into that length and rebuild the wall there.
  function settleWall(item){
    if(!WALLS.includes(item.type)||item.sx===1&&item.sz===1) return item;
    const id=item.id, pose=item.pose.slice(), cm=v=>Math.round(v*1000)/1000, B=bounds(), patch={};
    const full=(v,max)=>Math.abs(v-max)<.004?'full':cm(v);
    if(item.sx!==1) patch.bw=full(item.w,B.maxX-B.minX);
    if(item.sz!==1) patch.sl=full(item.d,B.maxZ-B.minZ);
    item.sx=item.sz=1; store(snapshot());
    studio().patch(layout.id,patch); assets.restyle();
    const now=find(id);
    if(now){ now.pose=pose; renderItem(now); selected=now; selection.clear(); selection.add(now); if(now.type==='curve') fitWall(); }
    return now;
  }
  for(const [el,axis] of [[sw,'sx'],[sd,'sz'],[sh,'sy']]) el.addEventListener('change',()=>{
    if(!selected||blocked()) return;
    const v=Number(el.value)/1000;
    if(!Number.isFinite(v)||v<=0) return update();
    const before=state();
    if(WALLS.includes(selected.type)){   // grows from its back-left end, like the wall panel does
      const was=axis==='sx'?selected.w:selected.d, kids=[...descendants(selected)].filter(i=>i!==selected).map(i=>[i,i.pose.slice()]), [x,z,a,y]=selected.pose;
      stretchTo(selected,axis,v);
      const c=axisDir(axis==='sx'?'x':'z',a).multiplyScalar(((axis==='sx'?selected.w:selected.d)-was)/2);
      relocate(selected,[x+c.x,z+c.z,a,y]); for(const [k,pose] of kids) relocate(k,pose);
      settleWall(selected); refreshMenus(selected.id); return commit(before);
    }
    growTo(selected,axis,v);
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
    const before=state();
    for(const i of roots()) putDown(i);
    note='วางลงพื้นแล้ว';
    commit(before);
  }
  function putDown(i){
    const [x,z,a,y]=i.pose, fam=descendants(i);
    const host=items.filter(h=>h.top&&visible(h)&&!fam.has(h)&&!selection.has(h)&&insideTop(h,x,z)&&h.pose[3]+h.h<=y+.005).sort((p,q)=>q.pose[3]+q.h-p.pose[3]-p.h)[0];
    i.parent=host?.id||''; if(isCam(i)) i.wall=false;
    i.rx=i.rz=0;
    relocate(i,[x,z,a,host?host.pose[3]+host.h:physics.floorAt(x,z)]);
  }
  // ---- align, the way Canva does it: one piece (or a group) against what it is in: the wall, the table top, the booth; several against each other ----
  // A piece chosen together with what carries it (logo + its wall) is lined up on that.
  function alignJob(){
    const rs=roots(); if(!rs.length||rs.some(i=>['platform','laminate'].includes(i.type))) return null;
    const whole=rs.length>1&&grouped(), inner=rs.length===1&&selection.size>1&&!grouped(); let list=rs;
    if(inner){ const kids=[...selection].filter(i=>i!==rs[0]&&!i.removed); list=kids.filter(i=>!kids.some(j=>j!==i&&descendants(j).has(i))); if(!list.length) list=rs; }
    const {rx,rz,right}=screenRight(), away=[right[1],-right[0]];
    const all=list.map(i=>{ const lay=physics.rest(i), hung=lay==='hung'&&!!find(i.parent), host=hung?find(i.parent):['floor','air','hung'].includes(lay)?null:find(lay); return {i,hung,host,dir:hung?faceDir(i,find(i.parent),rx,rz):right}; });
    const units=whole?[all]:all.map(o=>[o]), each=units.length>1&&!inner, hung=all.every(o=>o.hung), first=all[0], same=all.every(o=>o.host===first.host);
    const along=all.every(o=>!o.i.path&&Math.abs(o.dir[0]*first.dir[0]+o.dir[1]*first.dir[1])>.98);
    const free=all.some(o=>!o.hung), name=each?'จัด '+units.length+' ชิ้นให้ตรงกัน':same&&first.host?(hung?'จัดบนผิว: ':'จัดบน: ')+first.host.name:'จัดในบูธ';
    return {units,each,hung,same,name,right,away,curved:all.some(o=>o.i.path),
      can:k=>/^(top|cy|bottom|distY)$/.test(k)?hung:/^(back|cz|front|distZ)$/.test(k)?free:k==='cx'||k==='mid'?along||all.length===1:along};
  }
  // half the length of a piece along a direction on the floor
  const halfOn=(i,[ux,uz])=>{ const a=i.pose[2], c=Math.cos(a), s=Math.sin(a); return Math.abs(ux*c-uz*s)*i.w/2+Math.abs(ux*s+uz*c)*i.d/2; };
  const span=(i,axis)=>{ if(axis==='y') return [i.pose[3],i.pose[3]+i.h]; const m=i.pose[0]*axis[0]+i.pose[1]*axis[1], h=halfOn(i,axis); return [m-h,m+h]; };
  const joined=list=>[Math.min(...list.map(s=>s[0])),Math.max(...list.map(s=>s[1]))];
  // where a unit may go along an axis when it is lined up on its own
  function room(unit,axis,job){
    const o=unit[0], host=unit.every(p=>p.host===o.host)?o.host:null;
    if(host){ const r=span(host,axis); return axis==='y'?[Math.max(r[0],.04)+(r[0]<.06?.02:0),Math.min(r[1],2.4)]:r; }   // 2 cm off the floor: it still hangs
    const B=bounds(), p=[B.minX*axis[0]+B.minZ*axis[1],B.maxX*axis[0]+B.maxZ*axis[1]]; return [Math.min(...p),Math.max(...p)];
  }
  // moves one unit; false = something was in the way
  function shiftUnit(unit,axis,d){
    if(Math.abs(d)<5e-5) return true;
    const list=unit.map(o=>o.i), keep=list.map(i=>[i,i.pose.slice(),i.parent]);
    if(unit.every(o=>!o.hung)){
      const [mx,mz]=physics.sweep(list,axis[0]*d,axis[1]*d); for(const i of list){ const [x,z,a,y]=i.pose; relocate(i,[x+mx,z+mz,a,y]); }
      const o=unit[0]; if(list.length===1&&o.host) for(let n=0;n<60&&!onTop(o.host,o.i);n++){ const [x,z,a,y]=o.i.pose, s=-Math.sign(d)*.01; relocate(o.i,[x+axis[0]*s,z+axis[1]*s,a,y]); }   // a round end: back until it lies on the top
      return Math.abs(mx*axis[0]+mz*axis[1]-d)<.004;
    }
    for(const o of unit){
      const i=o.i, [x,z,a,y]=i.pose;
      if(axis==='y'){ const to=Math.min(2.4-i.h,Math.max(.04,y+d)); if(o.hung||unit.length>1) relocate(i,[x,z,a,to]); }
      else relocate(i,[x+axis[0]*d,z+axis[1]*d,a,y]);
      if(!i.wall&&!(bendable(i)&&i.follow!==false&&bentNear(i))) continue;
      const [u,v,,h]=i.pose; snapWall(i,true); const p=i.pose;
      if(i.parent!==o.host?.id||Math.cos(p[2]-a)<.5&&!i.path||!i.path&&Math.hypot(p[0]-u,p[1]-v)>.06||Math.abs(p[3]-h)>.2){ for(const [k,pose,parent] of keep){ k.parent=parent; relocate(k,pose); follow(k); } return false; }
    }
    return true;
  }
  // all of its footprint on the table (the rounded ends of BL-02 are cut off at the corners)
  function onTop(host,i){
    if(!insideTop(host,i.pose[0],i.pose[1])) return false; if(i.w>host.w||i.d>host.d||!/^(oldCtr|cat_curvedCounter)$/.test(host.type)) return true;
    const [x,z,a,y]=i.pose, c=Math.cos(a), s=Math.sin(a), ray=new THREE.Raycaster(), meshes=host.parts.map(p=>p.object).filter(o=>o.visible);
    return [[-1,-1],[1,-1],[-1,1],[1,1]].every(([p,q])=>{ const u=p*(i.w/2-.004), v=q*(i.d/2-.004); ray.set(vector().set(x+u*c+v*s,y+.3,z+v*c-u*s),vector().set(0,-1,0)); ray.far=.36; return ray.intersectObjects(meshes,true).length>0; });
  }
  function align(kind){
    if(blocked()) return;
    const job=alignJob(); if(!job||!job.can(kind)) return;
    const before=state(), was=before.items, steps=kind==='mid'?['cx',job.hung?'cy':'cz']:[kind]; let ok=true;
    for(const k of steps){
      const axisOf=u=>/^(top|cy|bottom|distY)$/.test(k)?'y':/^(back|cz|front|distZ)$/.test(k)?job.away:u[0].dir;
      const units=job.units.filter(u=>axisOf(u)!==job.away||!u[0].hung), axis0=axisOf(units[0]), size=u=>joined(u.map(o=>span(o.i,axisOf(u)==='y'?'y':job.each?axis0:axisOf(u))));
      if(/^dist/.test(k)){
        if(units.length<3) return;
        const list=units.map(u=>({u,s:size(u)})).sort((p,q)=>p.s[0]+p.s[1]-q.s[0]-q.s[1]), [lo,hi]=joined(list.map(b=>b.s)), gap=(hi-lo-list.reduce((n,b)=>n+b.s[1]-b.s[0],0))/(list.length-1); let at=lo;
        for(const {u,s} of list){ ok=shiftUnit(u,axis0,at-s[0])&&ok; at+=s[1]-s[0]+gap; }
        continue;
      }
      const all=job.each?joined(units.map(size)):null;
      for(const u of units){
        const s=size(u), axis=job.each?axis0:axisOf(u), r=all||room(u,axis,job);
        const d=k==='left'||k==='front'||k==='bottom'?r[0]-s[0]:k==='right'||k==='back'||k==='top'?r[1]-s[1]:(r[0]+r[1]-s[0]-s[1])/2;
        ok=shiftUnit(u,axis,d)&&ok;
      }
    }
    const moved=!same(was,snapshot());
    note=ok?moved?'จัดตำแหน่งแล้ว':'ตรงอยู่แล้ว':moved?'เลื่อนไปได้แค่นี้ ติดผนัง':'ตรงนั้นวางไม่ได้';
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
    const sign=bendable(item), [x,z,,y]=item.pose, cy=sign?y+item.h/2:y+Math.min(Math.max(item.h*.5,.25),1.2), reach=1.8;
    const targets=[];
    scene.traverseVisible(o=>{
      if(!o.isMesh||fam.has(o)||o.isSprite||!o.geometry) return;
      for(let n=o;n;n=n.parent) if(n===guides) return;
      meshBox.setFromObject(o);
      if(meshBox.max.y-meshBox.min.y<(sign?.3:.9)||sign&&(o.material?.transparent||isGlow(o.geometry))||meshBox.min.y>cy||meshBox.max.y<cy) return;   // tall things only: walls, columns, panels
      if(meshBox.distanceToPoint(corner.set(x,cy,z))>reach) return;
      if(sign){ const w=ownerOf(o); if(!w||w.h<.5||bendable(w)||w.group==='ต้นไม้'||PALM.test(w.type)||w.type==='plant'||w.removed) return; }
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
    // a sign let go with its middle inside the counter: the way out is the surface it belongs on
    if(sign) for(let k=0;k<16;k++){
      const ang=item.pose[2]+k*Math.PI/8, h=feel(targets,x,cy,z,ang,.6,0); if(!h) continue;
      const distance=Math.hypot(h.x-x,h.z-z); if(!best||distance<best.distance) best={distance,point:new THREE.Vector3(h.x,cy,h.z),normal:new THREE.Vector3(Math.sin(h.a),0,Math.cos(h.a)),object:h.object};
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
  // ---- signs on bent surfaces (bend.js) ----
  const signY=i=>i.pose[3]+i.h/2;
  // the surface at a point, as a row of points round the sign's middle; null = flat
  const rowAt=(item,host,p,a)=>trace(skin(host),p.x,signY(item),p.z,a,item.w/2);
  function bentNear(item){ const hit=nearestWall(item), host=hit&&hit.distance<.35&&ownerOf(hit.object); return !!host&&!descendants(item).has(host)&&(!!item.path||!!rowAt(item,host,hit.point,Math.atan2(hit.normal.x,hit.normal.z))); }
  // bend it to what it hangs on now; its place stays
  function follow(item){
    const host=item.wall&&item.follow!==false&&!item.rx&&!item.rz&&find(item.parent), [x,z,a,y]=item.pose, was=item.path?.key; let path=null;
    if(host){
      const list=skin(host), at=feel(list,x,signY(item),z,a,.3,.3), row=at&&trace(list,at.x,signY(item),at.z,at.a,item.w/2);
      item.tooLong=row==='long'; if(row&&!item.tooLong) path=local(row,x,z,a);
    }
    if(path?.key!==was){ item.path=path; renderItem(item); }
    item.fits=fitsKey(item);
  }
  function fitsKey(i){ const h=find(i.parent), [x,z,a,y]=i.pose, q=h?.pose||[0,0,0,0], c=Math.cos(q[2]), s=Math.sin(q[2]), r=v=>v.toFixed(4); return [i.follow,i.wall,i.rx,i.rz,r(i.w),i.parent,h&&[r((x-q[0])*c-(z-q[1])*s),r((x-q[0])*s+(z-q[1])*c),r(a-q[2]),r(y-q[3]),r(h.w),r(h.h),r(h.d)]].join(); }
  function followAll(){
    for(const i of items){
      if(!bendable(i)||i.removed||!i.wall&&!i.path||i.fits===fitsKey(i)) continue;
      const h=find(i.parent), size=h&&[h.w,h.h,h.d].join(); if(i.fits&&i.path&&h&&i.hostSize!==size&&i.wall) snapWall(i,true);   // the counter under it grew or shrank
      i.hostSize=size; follow(i);
    }
  }
  function toggleBend(){
    const list=[...selection].filter(bendable); if(!list.length||blocked()) return;
    const before=state(), on=!list.every(i=>i.path); let bent=0, flat=0, none=0;
    for(const i of list){
      if(!on){ i.follow=false; follow(i); continue; }
      i.follow=undefined; if(!snapWall(i,true)){ none++; continue; } i.path?bent++:flat++;
    }
    note=!on?'โลโก้กลับมาเป็นแผ่นตรงแล้ว':list.some(i=>i.tooLong)?'โลโก้ยาวกว่ารอบเสา ย่อโลโก้ลงก่อน แล้วจะโค้งตามให้เอง':bent?'ดัดโค้งแนบไปกับผิวแล้ว':flat?'ติดผิวแล้ว ผิวตรงนี้เรียบ โลโก้จึงตรงเหมือนเดิม':'ไม่เจอผนังหรือเคาน์เตอร์ในระยะ 1.8 ม. ลากเข้าไปใกล้ก่อน';
    refreshMenus(selected.id,true); commit(before);
  }
  function snapWall(item,quiet){
    if(bendable(item)) return snapSign(item,nearestWall(item));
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
  // a sign goes flat against the surface at its middle, facing straight out of it, then bends to both sides
  function snapSign(item,hit,y=item.pose[3]){
    const host=hit&&ownerOf(hit.object); if(!host||descendants(item).has(host)) return false;
    if(host.h<1.5&&host.h>item.h+.06) y=Math.min(Math.max(y,host.pose[3]+.03),host.pose[3]+host.h-item.h-.03);   // stays on the counter's front
    item.path=null; item.wall=true; item.parent=host.id; relocate(item,[item.pose[0],item.pose[1],item.pose[2],y]);
    let a=Math.atan2(hit.normal.x,hit.normal.z), p=hit.point; let row=rowAt(item,host,p,a); if(row==='long') row=null; if(row) a=row.a;
    const f=vector().set(0,0,1).applyQuaternion(item.parts[0].object.getWorldQuaternion(new THREE.Quaternion())); f.y=0;
    const turned=row||f.lengthSq()<.5?a:item.pose[2]+a-Math.atan2(f.x,f.z), n=new THREE.Vector3(Math.sin(a),0,Math.cos(a));
    relocate(item,[p.x,p.z,turned,y]);
    const gap=backGap(item,p,n); if(Number.isFinite(gap)) relocate(item,[p.x+n.x*(.002-gap),p.z+n.z*(.002-gap),turned,y]);
    follow(item); item.hostSize=[host.w,host.h,host.d].join();
    return true;
  }
  // ---- cameras go where the pointer is: on the wall at that height, on a table, on the floor ----
  function isCam(i){ return !!i&&/^(sku(dome|d5|ptz|bullet|dv02|d2|ptz2020|ptzwall|solar4g)|product\d|hero|dCam\d|fCam\d)$/.test(i.type); }
  function holdsCam(w){ return visible(w)&&!w.wall&&(physics.isWall(w)||w.h>=1.2&&(['โครงสร้าง','ไม้ระแนง'].includes(w.group)||/column|pillar|slat|totem|arch|portal|pole/i.test(w.type))); }
  // models that stand on their foot get a plain white wall bracket while they hang (the others have their own plate)
  // The PTZ has its wall plate on: on a table that plate stands in a small white display foot. On the wall the camera looks further down.
  function displayFoot(i){
    const root=i.parts[0].object; let f=root.children.find(o=>o.name==='Display foot');
    root.traverse(o=>{ if(o.name==='PTZWall_tilt'){ o.userData.nod=i.wall?1:.3; o.userData.down=i.wall?.13:0; } });
    if(i.wall){ if(f) f.visible=false; return; }
    if(!f){
      const mat=new THREE.MeshStandardMaterial({color:0xf2f2ef,roughness:.6}); f=new THREE.Group(); f.name='Display foot'; f.matrixAutoUpdate=false;
      for(const [size,at] of [[[.12,.003,.15],[0,.0015,-i.d/2+.071]],[[.12,.1,.004],[0,.05,-i.d/2-.002]]]){ const g=new THREE.BoxGeometry(...size).translate(...at); g.computeBoundingSphere(); g.boundingBox=new THREE.Box3(new THREE.Vector3(),new THREE.Vector3()); const m=new THREE.Mesh(g,mat); m.castShadow=m.receiveShadow=true; f.add(m); }
      root.add(f);
    }
    const [x,z,a,y]=i.pose; f.visible=true; f.matrix.copy(root.matrixWorld).invert().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x,y,z)); f.updateMatrixWorld(true);
  }
  function bracket(i){
    if(i.type==='skuptzwall') return displayFoot(i);
    const root=i.parts[0].object, own=/^sku(ptz|ptzwall|bullet|solar4g)$/.test(i.type)||/BULLET|PTZ\b(?!2020)|บุลเล็ต|กระบอก/i.test(i.name)&&i.type!=='skuptz2020'; let b=root.children.find(o=>o.name==='Cam bracket');
    if(!i.wall||own){ if(b) b.visible=false; return; }
    if(!b){
      const top=i.type==='skuptz2020', w=Math.min(.09,i.w*.9), d=i.d/2+Math.min(.03,i.d*.3), s=top?1:-1, y=top?i.h:0, mat=new THREE.MeshStandardMaterial({color:0xf2f2ef,roughness:.6}); b=new THREE.Group(); b.name='Cam bracket'; b.matrixAutoUpdate=false;
      for(const [size,at] of [[[w,.008,d],[0,y+s*.004,-i.d/2+d/2]],[[w,.06,.006],[0,y+s*.03,-i.d/2+.003]]]){ const g=new THREE.BoxGeometry(...size).translate(...at); g.computeBoundingSphere(); g.boundingBox=new THREE.Box3(new THREE.Vector3(),new THREE.Vector3()); const m=new THREE.Mesh(g,mat); m.castShadow=m.receiveShadow=true; b.add(m); }
      root.add(b);
    }
    const [x,z,a,y]=i.pose; b.visible=true; b.matrix.copy(root.matrixWorld).invert().multiply(new THREE.Matrix4().makeRotationY(a).setPosition(x,y,z)); b.updateMatrixWorld(true);
  }
  // hang it: back flush on the face, front to the room, inside the ends and the top of that wall
  function hangAt(it,host,point,normal,y){
    const n=normal, a=it.pose[2], f=vector().set(0,0,1).applyQuaternion(it.parts[0].object.getWorldQuaternion(new THREE.Quaternion())); f.y=0;
    const na=a+Math.atan2(n.x,n.z)-Math.atan2(f.x,f.z), top=Math.min(2.4,host.pose[3]+host.h)-it.h, ny=Math.max(.04,Math.min(y,top));
    it.rx=it.rz=0; it.wall=true; it.parent=host.id; relocate(it,[point.x+n.x*it.d/2,point.z+n.z*it.d/2,na,ny]);
    const gap=backGap(it,point,n); if(Number.isFinite(gap)) relocate(it,[it.pose[0]+n.x*(.002-gap),it.pose[1]+n.z*(.002-gap),na,ny]);
    if(physics.isWall(host)&&host.type!=='curve'){ const dir=[n.z,-n.x], w=span(host,dir), s=span(it,dir), d=s[0]<w[0]?w[0]-s[0]:s[1]>w[1]?w[1]-s[1]:0; if(d&&s[1]-s[0]<w[1]-w[0]) relocate(it,[it.pose[0]+dir[0]*d,it.pose[1]+dir[1]*d,na,ny]); }
    const o=physics.resolve([it]); if(o&&Math.hypot(o[0],o[1])>5e-4&&Math.hypot(o[0],o[1])<.25) relocate(it,[it.pose[0]+o[0],it.pose[1]+o[1],na,ny]);   // the corner with the next wall
  }
  function camTo(it,e){
    const fam=new Set(); for(const d of descendants(it)) for(const p of d.parts) p.object.traverse(o=>fam.add(o));
    const own=new Map(); for(const i of items){ if(!visible(i)||isFlat(i)||descendants(it).has(i)||!(i.top||holdsCam(i))) continue; for(const p of i.parts) p.object.traverseVisible(o=>{ if(o.isMesh&&!fam.has(o)&&!own.has(o)) own.set(o,i); }); }
    cast(e); const ray=raycaster.ray, h=raycaster.intersectObjects([...own.keys()],false).find(h=>h.face), B=bounds(), g=gridStep(); let owner=h&&own.get(h.object);
    if(h){
      const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);
      if(Math.abs(n.y)<.35&&holdsCam(owner)){
        n.y=0; n.normalize(); if(n.dot(ray.direction)>0) n.negate(); let y=snapTo(h.point.y,g), level='';
        for(const i of items) if(i!==it&&i.wall&&i.parent===owner.id&&isCam(i)&&visible(i)&&Math.abs(i.pose[3]-h.point.y)<.02){ y=i.pose[3]; level=' · ระดับเดียวกับ '+i.name; break; }
        hangAt(it,owner,h.point,n,y); return 'ติดผนัง · สูง '+Math.round(it.pose[3]*1000).toLocaleString()+' มม. จากพื้นห้าง'+level;
      }
      if(!owner.top) owner=null;
    }
    let p=owner?h.point:ray.intersectPlane(new THREE.Plane(up.clone(),-.04),vector());
    if(!owner&&it.wall){   // a little past the end or the top of its wall: it stays on the wall
      const w=find(it.parent), f=vector().set(0,0,1).applyQuaternion(it.parts[0].object.getWorldQuaternion(new THREE.Quaternion())); f.y=0; f.normalize();
      const at=w&&ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(f,vector().set(it.pose[0]-f.x*it.d/2,0,it.pose[1]-f.z*it.d/2)),vector());
      if(at){ const dir=[f.z,-f.x], s=span(w,dir), u=at.x*dir[0]+at.z*dir[1], v=Math.max(s[0],Math.min(s[1],u)), out=!p||p.x<B.minX||p.x>B.maxX||p.z<B.minZ||p.z>B.maxZ;
        if(out||Math.abs(u-v)<.1&&at.y<w.pose[3]+w.h+.1){ at.x+=dir[0]*(v-u); at.z+=dir[1]*(v-u); hangAt(it,w,at,f,snapTo(at.y,g)); return 'สุดขอบผนังแล้ว · สูง '+Math.round(it.pose[3]*1000).toLocaleString()+' มม.'; } }
    }
    if(!p) return '';
    const x=Math.max(B.minX+.02,Math.min(B.maxX-.02,snapTo(p.x,g))), z=Math.max(B.minZ+.02,Math.min(B.maxZ-.02,snapTo(p.z,g))), keep=it.pose.slice(), was=[it.wall,it.parent];
    const host=owner&&(items.filter(i=>i.top&&visible(i)&&!descendants(it).has(i)&&insideTop(i,x,z)&&i.pose[3]+i.h>=owner.pose[3]+owner.h-.005).sort((i,j)=>j.pose[3]+j.h-i.pose[3]-i.h)[0]||owner);
    it.wall=false; it.parent=host?.id||''; relocate(it,[x,z,it.pose[2],host?host.pose[3]+host.h:physics.floorAt(x,z)]);
    const o=physics.resolve([it]); if(!o){ [it.wall,it.parent]=was; relocate(it,keep); return 'ตรงนี้วางไม่ได้'; } if(o[0]||o[1]) relocate(it,[it.pose[0]+o[0],it.pose[1]+o[1],it.pose[2],it.pose[3]]);
    return host?'วางบน '+host.name:'วางบนพื้น · ชี้ที่ผนังเพื่อติด';
  }
  // where the piece is held on screen: the foot of the camera, so it slides off the back of a table straight onto the wall behind
  function camGrip(i,e){
    const [x,z,,y]=i.pose, p=vector().set(x,y+.002,z); if(i.wall){ const f=vector().set(0,0,1).applyQuaternion(i.parts[0].object.getWorldQuaternion(new THREE.Quaternion())); p.x-=f.x*i.d/2; p.z-=f.z*i.d/2; }
    const at=projectTo(p,viewCam(),canvas.getBoundingClientRect()); return at?[at[0]-e.clientX,at[1]-e.clientY]:[0,0];
  }
  // one press: the nearest wall at a camera's usual height, beside what already hangs there
  function hangNearest(it){
    const eye=1.75, [x,z]=it.pose, targets=new Map(); for(const w of items) if(holdsCam(w)&&!descendants(it).has(w)) for(const p of w.parts) p.object.traverseVisible(o=>{ if(o.isMesh) targets.set(o,w); });
    let best=null; for(let k=0;k<24;k++){ const a=it.pose[2]+Math.PI+k*Math.PI/12, dir=vector().set(Math.sin(a),0,Math.cos(a)); wallRay.set(vector().set(x,eye,z),dir); wallRay.far=12; const h=wallRay.intersectObjects([...targets.keys()],false).find(h=>h.face); if(!h) continue; const n=h.face.normal.clone().transformDirection(h.object.matrixWorld); n.y=0; if(n.lengthSq()<.5) continue; n.normalize(); if(n.dot(dir)>0) n.negate(); if(!best||h.distance<best.distance-.01) best={distance:h.distance,point:h.point,normal:n,host:targets.get(h.object)}; }
    if(!best) return false;
    const {host,normal:n,point}=best, dir=[n.z,-n.x], s=physics.isWall(host)&&host.type!=='curve'?span(host,dir):null, m=point.x*dir[0]+point.z*dir[1], half=it.w/2, near=items.filter(i=>i!==it&&visible(i)&&!isFlat(i)&&!i.top&&i.id!==host.id&&!physics.isWall(i)&&Math.abs((i.pose[0]-point.x)*n.x+(i.pose[1]-point.z)*n.z)<i.d/2+it.d&&i.pose[3]>.6);
    const free=(u,y)=>near.every(i=>{ const q=span(i,dir); return q[1]<u-half-.03||q[0]>u+half+.03||i.pose[3]>y+it.h+.03||i.pose[3]+i.h<y-.03; });
    let spot=[m,1.7]; if(s) seek: for(let k=0;k<80;k++) for(const y of [1.7,1.9,1.5]) for(const g of k?[1,-1]:[1]){ const u=m+g*k*.05; if(u-half<s[0]+.05||u+half>s[1]-.05||y+it.h>Math.min(2.4,host.pose[3]+host.h)) continue; if(free(u,y)){ spot=[u,y]; break seek; } }
    point.x+=dir[0]*(spot[0]-m); point.z+=dir[1]*(spot[0]-m); hangAt(it,host,point,n,spot[1]); return true;
  }
  function toggleCams(list){
    if(blocked()) return; const before=state(), on=!list.every(i=>i.wall); let done=0;
    for(const i of list) if(on){ if(!i.wall&&hangNearest(i)) done++; } else { putDown(i); done++; }
    if(!done){ note='ยังไม่มีผนังในบูธ เพิ่มผนังก่อน แล้วกดติดผนังอีกครั้ง'; return update(); }
    note=on?'ติดผนังแล้ว · ลากไปตรงไหนของผนังก็ได้':'เอาลงจากผนังแล้ว'; refreshMenus(selected.id,true); commit(before);
  }
  function toggleWall(){
    const list=[...selection].filter(mountable), cams=[...selection].filter(isCam);
    if(!list.length&&cams.length) return toggleCams(cams);
    if(!list.length&&[...selection].some(bendable)) return toggleBend();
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
    if(id==='reset'){ build(records(layout.id)); refreshMenus(selected?.id); return commit(before); }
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
      for(const i of roots()){ const [x,z,a,y]=i.pose; relocate(i,[x,z,a,Math.max(Math.min(y,physics.under(i).y),Math.min(2.4-i.h,y+Number(action.dataset.lift)*.01))]); raised.add(i.id); }
      return commit(before);
    }
  };

  side.addEventListener('click',e=>{ const b=e.target.closest('button'); if(b&&!b.closest('header,#tint')) panel.onclick({target:b}); });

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
    else if(hit&&item&&!bendable(item)&&(physics.isWall(item)||item.top)) for(const s of new Set(owners.values())){
      if(!bendable(s)||s.path||s.parent!==item.id||s.rx||s.rz) continue;
      const b=item.pose[2]+(item.type==='side'?Math.PI/2:0), a=s.wall?Math.atan2(...(f=>[f.x,f.z])(vector().set(0,0,1).applyQuaternion(s.parts[0].object.getWorldQuaternion(new THREE.Quaternion())))):b, [x,z,,y]=s.pose, dx=hit.point.x-x, dz=hit.point.z-z;
      if(Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<.12&&Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<s.w/2&&hit.point.y>y&&hit.point.y<y+s.h){ item=s; break; }
    }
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
    if(d&&d.id===e.pointerId&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5&&!(walker.locked&&walker.turned>.03)&&active&&selected) deselect();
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
    landNow();
    if(!library.hidden){library.hidden=true;e.stopImmediatePropagation();return;}
    if(placing){ e.stopImmediatePropagation(); placeFromEvent(e); endPlace(true); return; }
    const grip=handleAt(e);
    if(grip){ e.stopImmediatePropagation(); if(blocked()) return; startHandle(grip,e); canvas.setPointerCapture(e.pointerId); return; }
    if(overGizmo(e)) return;            // the gizmo handles its own drag
    if(orbitOnly){ walker.hold(e); return; }
    const hit=spatial?pick3D(e):pickPlan(e);
    if(!hit){
      if(spatial&&!e.shiftKey&&!e.metaKey&&!e.ctrlKey) { emptyDown={id:e.pointerId,x:e.clientX,y:e.clientY}; walker.hold(e); }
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
    if(!drag.started && (walker.locked?walker.turned<.03:Math.hypot(e.clientX-drag.px,e.clientY-drag.py)<4)) return;
    if(!drag.started&&anyLocked()){ blocked(); drag.started=true; return; }
    if(anyLocked()) return;
    drag.started=true;
    if(spatial&&['3d','iso'].includes(view)&&isCam(selected)&&roots().length===1){
      drag.grip??=camGrip(selected,{clientX:drag.px,clientY:drag.py}); drag.surface=true;
      const say=camTo(selected,{clientX:e.clientX+drag.grip[0],clientY:e.clientY+drag.grip[1]}); update(); if(say) showTag(e,say); return;
    }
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
    const src=roots().filter(i=>i.type!=='curve').map(i=>i.id); if(!src.length){ note='ผนังโค้งทำซ้ำไม่ได้ · เพิ่มผนังได้จากคลัง'; return update(); }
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
  const more=side, moreBtn=panel.querySelector('#more'), minBtn=panel.querySelector('#toolMin');
  const setMin=on=>{panel.classList.toggle('min',on);minBtn.textContent=on?'▴':'▾';minBtn.title=on?'ขยายแผง':'ย่อแผงให้เล็ก';try{localStorage.setItem('pixels.toolsMin',on?'1':'');}catch{}if(active)resize();};
  const setMore=on=>{more.hidden=!on;moreBtn.setAttribute('aria-expanded',String(on));try{localStorage.setItem('pixels.toolsMore',on?'1':'');}catch{}if(active)resize();};
  minBtn.onclick=e=>{e.stopPropagation();setMin(!panel.classList.contains('min'));};
  moreBtn.onclick=e=>{e.stopPropagation();setMore(more.hidden);};
  try{setMin(!!localStorage.getItem('pixels.toolsMin'));setMore(innerWidth>1240&&!!localStorage.getItem('pixels.toolsMore'));}catch{}
  side.querySelector('#inspectorX').onclick=e=>{e.stopPropagation();setMore(false);};
  document.querySelector('#dupe').onclick=e=>{e.stopPropagation();finish();duplicate();};
  const alignRow=document.querySelector('#alignRow');
  alignRow.onclick=e=>{const b=e.target.closest('button'); if(!b) return; e.stopPropagation(); panel.onclick({target:b});};

  // ---- preferences: grid, snap to pieces, overlap warnings, live dimensions ----
  const prefs={grid:'auto',objSnap:true,clash:true,dims:true,gravity:true};
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('pixels.editor.prefs')||'{}'));}catch{}
  const savePrefs=()=>{try{localStorage.setItem('pixels.editor.prefs',JSON.stringify(prefs));}catch{}};
  const gridSel=document.querySelector('#snapGrid'), objBox=document.querySelector('#snapObj'), clashBox=document.querySelector('#clashOn'), dimsBox=document.querySelector('#dimsOn');
  gridSel.value=prefs.grid; objBox.checked=prefs.objSnap; clashBox.checked=prefs.clash; dimsBox.checked=prefs.dims;
  gridSel.onchange=()=>{prefs.grid=gridSel.value;savePrefs();};
  objBox.onchange=()=>{prefs.objSnap=objBox.checked;savePrefs();};
  clashBox.onchange=()=>{prefs.clash=clashBox.checked;savePrefs();update();};
  const lockBox=document.querySelector('#lockOn'); lockBox.checked=prefs.lockMouse!==false; lockBox.onchange=()=>{prefs.lockMouse=lockBox.checked;savePrefs();};
  const gravBox=document.querySelector('#gravityOn'); gravBox.checked=prefs.gravity!==false;
  gravBox.onchange=()=>{prefs.gravity=gravBox.checked;savePrefs();};
  dimsBox.onchange=()=>{prefs.dims=dimsBox.checked;savePrefs();dims.redraw=true;};

  // ---- transform gizmo (move / turn / stretch handles on the selected piece) ----
  const proxy=new THREE.Object3D(); guides.add(proxy);
  const gizmo=new TransformControls(perspective,canvas);
  gizmo.setSize(.85); gizmo.setSpace('local'); gizmo.setRotationSnap(THREE.MathUtils.degToRad(5));
  guides.add(gizmo);
  let gizmoMode=(()=>{try{return localStorage.getItem('pixels.gizmo')}catch{}})()||'off', gz=null;   // off by default: drag, quick bar and round grips do the work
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
    const st=axesOf(selected);
    gizmo.showX=gizmoMode==='rotate'?false:gizmoMode==='scale'?st.includes('x'):true;
    gizmo.showZ=gizmoMode==='rotate'?false:gizmoMode==='scale'?st.includes('z'):true;
    gizmo.showY=gizmoMode==='scale'?st.includes('y'):gizmoMode==='rotate'?true:spatial;
    if(gizmo.object!==proxy) gizmo.attach(proxy);
  }
  function overGizmo(e){
    if(!gizmo.object||!gizmo.visible||walker.locked) return false;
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
      controls.enabled=spatial&&!walker.on;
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
      selected.sx=gz.sx; selected.sy=gz.sy; selected.sz=gz.sz; renderItem(selected);
      const turned=[['sx','x','w0'],['sy','y','h0'],['sz','z','d0']].filter(([,k])=>axesOf(selected).includes(k)&&Math.abs(proxy.scale[k]-1)>1e-4);
      if(selected.stretch==='p') turned.sort((a,b)=>Math.abs(proxy.scale[b[1]]-1)-Math.abs(proxy.scale[a[1]]-1)).splice(1);
      for(const [axis,k,base] of turned) growTo(selected,axis,selected[base]*gz[axis]*Math.max(.02,proxy.scale[k]));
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
    finish(); walker.leave();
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
    walker.leave();
    const c=box.getCenter(vector()), r=Math.max(.25,box.getSize(vector()).length()/2);
    if(cam3()===ortho){
      controls.target.copy(c); ortho.position.copy(c).add(ortho.getWorldDirection(vector()).multiplyScalar(-40));
      ortho.zoom=THREE.MathUtils.clamp(ortho.top/(r*1.15),.2,12); ortho.updateProjectionMatrix(); controls.update(); return;
    }
    const fov=THREE.MathUtils.degToRad(walker.fov0)/2, aspect=perspective.aspect;
    const dist=Math.max(.7,r/Math.sin(Math.min(fov,Math.atan(Math.tan(fov)*aspect)))*1.08);
    controls.maxDistance=Math.max(controls.maxDistance,dist*1.05);
    const dir=perspective.position.clone().sub(controls.target).normalize(), at=new THREE.Spherical().setFromVector3(dir); at.radius=dist; at.phi=Math.min(at.phi,controls.maxPolarAngle);
    const spot=()=>c.clone().add(new THREE.Vector3().setFromSpherical(at)), inHall=p=>p.x>HALL.minX+.8&&p.x<HALL.maxX-.8&&p.z>HALL.minZ+.8&&p.z<HALL.maxZ-.8;
    while(at.phi>.1&&!inHall(spot())) at.phi-=.04;
    anim={t:c,p:spot()};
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
    stroll(dt); fallStep(dt);
    if(quickDirty){ quickDirty=false; updateQuick(); }
    layoutHandles();
    if(anim){
      const C=perspective;
      C.position.lerp(anim.p,.18); controls.target.lerp(anim.t,.18);
      if(C.position.distanceTo(anim.p)<.004||(anim.n=(anim.n||0)+1)>150){ C.position.copy(anim.p); controls.target.copy(anim.t); anim=null; }
      controls.update();
    }
    const cam=viewCam(), e=cam.matrixWorld.elements;
    const sig=e[12].toFixed(4)+e[13].toFixed(4)+e[14].toFixed(4)+e[0].toFixed(4)+e[2].toFixed(4)+e[9].toFixed(4)+(cam.zoom||1)+canvas.clientWidth;
    if(dims.redraw||sig!==dims.sig){ dims.sig=sig; dims.redraw=false; drawDims(); placeQuick(); }
  }

  // ---- keyboard shortcuts ----
  // a list chosen from with the mouse gives the keyboard back, else the next key would change the list
  for(const el of document.querySelectorAll('#tools select,#editHead select')){ let byHand=false; el.addEventListener('pointerdown',()=>{byHand=true;}); el.addEventListener('keydown',()=>{byHand=false;}); el.addEventListener('change',()=>{ if(byHand) el.blur(); }); }
  // the letter printed on the key, also while the keyboard types Thai (or Option turns it into a symbol)
  const letter=e=>/^[\x21-\x7e]$/.test(e.key)?e.key.toLowerCase():/^(Key|Digit)/.test(e.code||'')?e.code.slice(-1).toLowerCase():e.key.toLowerCase();
  // the arrows, and Shift for bigger steps, belong to the chosen piece (C still goes down); with nothing chosen (or a new piece in the hand) they turn the view in 3D
  const holdsArrows=()=>active&&!!selected&&!placing;
  const camKeys=e=>/^Arrow/.test(e.key)&&!e.shiftKey&&!e.altKey&&!e.metaKey&&!e.ctrlKey&&spatial&&view==='3d'&&!holdsArrows();
  // the booth axis that points right on the screen, and the camera's own right (x, z)
  function screenRight(){
    const cam=spatial?cam3():null, m=cam&&(cam.updateMatrixWorld(),cam.matrixWorld.elements), rx=m?m[0]:1, rz=m?m[2]:0;
    return {rx,rz,right:Math.abs(rx)>=Math.abs(rz)-1e-6?[Math.sign(rx)||1,0]:[0,Math.sign(rz)]};
  }
  // along the surface a piece hangs on, to the right as seen
  function faceDir(i,host,rx,rz){
    let dir;
    if(i.wall){ const f=vector().set(0,0,1).applyQuaternion(i.parts[0].object.getWorldQuaternion(new THREE.Quaternion())), l=Math.hypot(f.x,f.z)||1; dir=[f.z/l,-f.x/l]; }
    else { const b=(host?.pose[2]||0)+(host?.type==='side'?Math.PI/2:0); dir=[Math.cos(b),-Math.sin(b)]; }
    return dir[0]*rx+dir[1]*rz<0?[-dir[0],-dir[1]]:dir;
  }
  // One arrow press moves the piece the way it looks on the screen: right / left as seen, up = away from you. What hangs on a wall,
  // and everything in a view straight from the side, goes higher and lower instead.
  function arrowMove(k,step){
    const {rx,rz,right}=screenRight(), one=roots().length===1, [x,z,a,y]=selected.pose;
    const lay=physics.rest(selected), hung=one&&lay==='hung', host=find(selected.parent), side=k==='ArrowRight'?step:k==='ArrowLeft'?-step:0, rise=k==='ArrowUp'?step:k==='ArrowDown'?-step:0;
    const dir=hung?faceDir(selected,host,rx,rz):right;
    const lift=hung||spatial&&!['3d','iso'].includes(view);
    if(rise&&lift) move(x,z,a,Math.min(2.4-selected.h,Math.max(0,y+rise)));
    else move(x+dir[0]*side+right[1]*rise,z+dir[1]*side-right[0]*rise,a,y);
    if(!one) return;
    const back=why=>{ relocate(selected,[x,z,a,y]); follow(selected); note=why; };
    if(selected.wall||bendable(selected)&&selected.follow!==false&&bentNear(selected)){   // back onto the surface, bent again where it is bent
      const was=selected.parent; snapWall(selected,true); const p=selected.pose;
      if(selected.parent!==was&&Math.hypot(p[0]-x,p[1]-z)>step+.02||Math.cos(p[2]-a)<.5||Math.hypot(p[0]-x,p[1]-z)>step+.4){ selected.parent=was; back('สุดขอบแล้ว'); }
    } else if(hung&&side&&host&&!physics.isWall(host)){   // a sign on a counter front does not slide off its end
      const b=host.pose[2], half=Math.abs(dir[0]*Math.cos(b)-dir[1]*Math.sin(b))*host.w/2+Math.abs(dir[0]*Math.sin(b)+dir[1]*Math.cos(b))*host.d/2, off=(selected.pose[0]-host.pose[0])*dir[0]+(selected.pose[1]-host.pose[1])*dir[1];
      if(Math.abs(off)>half&&Math.abs(off)>Math.abs((x-host.pose[0])*dir[0]+(z-host.pose[1])*dir[1])) back('สุดขอบแล้ว');
    } else if(lay!=='air'&&(!lift||side)) rehost();   // a piece lifted on purpose stays up
    if(rise&&lift&&!hung){ const gap=Math.round((selected.pose[3]-physics.under(selected).y)*100); note=gap>0?'ลอย '+gap+' ซม. · G วางลง':'แตะพื้นหรือโต๊ะแล้ว'; }
  }
  // a key held down is one undo step
  let heldStep=false;
  function commitKey(e,before){ const n=history.length; if(!e.repeat) heldStep=false; commit(before); if(history.length>n){ if(heldStep) history.pop(); heldStep=true; } }
  // T up, B down (Shift: 10 cm); G puts it back on what is below
  function liftKey(e,up){
    e.preventDefault(); if(!selected||placing||blocked()) return;
    finish(); const before=state(), [x,z,a,y]=selected.pose;
    move(x,z,a,Math.min(2.4-selected.h,Math.max(0,y+(up?1:-1)*(e.shiftKey?.1:.01))));
    const gap=Math.round((selected.pose[3]-physics.under(selected).y)*100);
    note=gap>0?'ลอย '+gap+' ซม. · G วางลง':'แตะพื้นหรือโต๊ะแล้ว';
    commitKey(e,before);
  }
  addEventListener('keydown',e=>{
    if(!active || !library.hidden || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)) return;
    const k=e.key, low=letter(e), mod=e.metaKey||e.ctrlKey;
    if(placing&&!mod){
      if(k==='Escape'){ e.preventDefault(); return endPlace(false); }
      if(k==='Enter'){ e.preventDefault(); return endPlace(true); }
      if(low==='q'||low==='e'||low==='r'){ turn((low==='q'?1:-1)*(e.shiftKey?Math.PI/2:Math.PI/18)); return; }
    }
    if(k==='Escape'&&!ctx.hidden){ ctx.hidden=true; return; }
    if(k==='Escape'&&!pop.hidden){ pop.hidden=true; return; }
    if(k==='Escape'&&(walker.locked||performance.now()-walker.freed<300)) return;        // that press gave the mouse back
    if(k==='Escape'&&walker.on) return walker.leave();
    if(k==='Escape'){ if(selection.size>1) return setSelection([selected],selected); if(selected) return deselect(); return open(false); }
    if(mod&&low==='z'){ e.preventDefault(); return e.shiftKey?redo():undo(); }
    if(mod&&low==='y'){ e.preventDefault(); return redo(); }
    if(mod&&low==='d'){ e.preventDefault(); finish(); return duplicate(); }
    if(mod&&low==='a'){ e.preventDefault(); return selectAll(); }
    if(mod&&low==='g'){ e.preventDefault(); return group(!e.shiftKey); }
    if(mod) return;
    if(e.altKey&&low==='h'){ e.preventDefault(); return showAll(); }
    if(k==='Home'){ e.preventDefault(); return fitAll(); }
    if(['1','2','3','0'].includes(low)) return setGizmo({1:'translate',2:'rotate',3:'scale',0:'off'}[low]);
    if(camKeys(e)) return e.preventDefault();   // the camera takes it, see fly()
    if(!selected||placing) return;
    if(k==='Delete'||k==='Backspace'){ e.preventDefault(); return removeSel(); }
    if(low==='f') return fitSel();
    if(low==='l') return toggleLock();
    if(low==='m') return toggleWall();
    if(low==='h') return hideSel();
    if(low==='g') return drop();
    if(low==='q'||low==='e'||low==='r'){ finish(); const before=state(); turn((low==='q'?1:-1)*Math.PI/18); return commit(before); }
    if(low==='t'||low==='b'||k==='PageUp'||k==='PageDown') return liftKey(e,low==='t'||k==='PageUp');
    const step=e.shiftKey?.1:.01;
    if(/^Arrow/.test(k)){
      e.preventDefault(); if(blocked()) return; finish();
      const before=state(); arrowMove(k,step); commitKey(e,before);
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

  // Canva's align icons: a line and two bars; the up / down ones are the same turned a quarter
  function alignIcon(k){
    const up={back:'left',top:'left',cz:'cx',cy:'cx',front:'right',bottom:'right',distZ:'distX',distY:'distX'}[k], P={left:'M4 3v18M8 6h12v4H8zM8 14h7v4H8z',right:'M20 3v18M4 6h12v4H4zM9 14h7v4H9z',cx:'M12 3v3M12 10v4M12 18v3M5 6h14v4H5zM8 14h8v4H8z',distX:'M4 4v16M20 4v16M9.5 7h5v10h-5z',mid:'M12 2v5M12 17v5M2 12h5M17 12h5M8 8h8v8H8z'}[up||k];
    return `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"${up?' style="transform:rotate(90deg)"':''}><path d="${P}"/></svg>`;
  }
  // -- quick bar: the everyday buttons float above the selected piece --
  const quick=document.createElement('div'); quick.id='quick'; quick.hidden=true;
  quick.innerHTML='<span class="qn"></span>'+
    '<button data-q="turnL" data-tip="หมุนซ้าย 10° (Q)">↶</button><button data-q="turnR" data-tip="หมุนขวา 10° (E)">↷</button>'+
    '<button data-q="tint" data-tip="สี / วัสดุ">🎨</button><button data-q="wall" data-tip="ติดผนัง (M)">▥</button><button data-q="bend" data-tip="โค้งตามผิว (M)">⌒</button><button data-q="full" class="wide" data-tip="ยืดผนังให้เต็มพื้นที่บูธ">⇔ เต็มพื้นที่</button>'+
    '<button data-q="dupe" data-tip="ทำซ้ำ (Ctrl/⌘ + D)">⧉</button><button data-q="align" class="wide" data-tip="ชิดซ้าย · กึ่งกลาง · ชิดขวา · บน · ล่าง" aria-label="จัดตำแหน่ง">'+alignIcon('cx')+'<span>จัดตำแหน่ง</span></button>'+
    '<button data-q="group" data-tip="รวมเป็นกลุ่ม (Ctrl/⌘ + G)">▣</button><button data-q="lock" data-tip="ล็อก (L)">🔒</button>'+
    '<button data-q="del" class="danger" data-tip="ลบ (Delete)">🗑</button><div id="quickPop" hidden></div>';
  document.body.append(quick);
  const pop=quick.querySelector('#quickPop'), q=k=>quick.querySelector(`[data-q="${k}"]`);
  const grouped=()=>!!selected?.gid&&[...selection].every(i=>i.gid===selected.gid);
  function updateQuick(){
    const on=active&&!!selected&&!selected.hidden&&!placing;
    quick.hidden=!on;
    if(!on){ pop.hidden=true; return; }
    const rs=roots(), cams=[...selection].filter(isCam), mounts=[...selection].filter(i=>mountable(i)||isCam(i)), onWall=mounts.length&&mounts.every(i=>i.wall);
    quick.querySelector('.qn').textContent=selection.size>1?(grouped()?'กลุ่ม ':'')+selection.size+' ชิ้น':selected.name;
    q('wall').hidden=!mounts.length; q('wall').setAttribute('aria-pressed',String(!!onWall)); q('wall').textContent=cams.length?onWall?'▥ เอาลง':'▥ ติดผนัง':'▥'; q('wall').dataset.tip=cams.length?onWall?'เอาลงจากผนัง (M)':'ติดผนังที่ใกล้ที่สุดให้เลย (M)':onWall?'กลับมาตั้งพื้น (M)':'ติดผนัง: ซ่อนฐาน ชิดผนังที่ใกล้ที่สุด (M)';
    const signs=[...selection].filter(bendable), curved=signs.length&&signs.every(i=>i.path);
    q('bend').hidden=!signs.length||!!mounts.length; q('bend').setAttribute('aria-pressed',String(!!curved)); q('bend').dataset.tip=curved?'ทำให้ตรง (M)':'ติดและโค้งตามผิวผนัง / เคาน์เตอร์ (M)';
    q('tint').hidden=![...selection].some(tintable);
    const mainWall=selection.size===1&&WALLS.includes(selected.type);
    q('full').hidden=!mainWall||wallIsFull(selected);
    q('dupe').hidden=mainWall;
    q('align').hidden=rs.some(i=>['platform','laminate'].includes(i.type));
    q('group').hidden=rs.length<2&&!grouped();
    q('group').textContent=grouped()?'▢':'▣'; q('group').dataset.tip=grouped()?'แยกกลุ่ม (Ctrl/⌘ + Shift + G)':'รวมเป็นกลุ่ม (Ctrl/⌘ + G)';
    q('lock').textContent=anyLocked()?'🔓':'🔒'; q('lock').dataset.tip=anyLocked()?'ปลดล็อก (L)':'ล็อก: คลิกในฉากจะไม่โดน (L)';
    const kids=[...descendants(selected)].filter(i=>!i.removed).length-1;
    q('del').dataset.tip=rs.length>1?'ลบ '+rs.length+' ชิ้น (Delete)':kids?'ลบพร้อมของที่ติดอยู่ '+kids+' ชิ้น (Delete)':'ลบ (Delete)';
    if(!pop.hidden&&(pop.dataset.kind==='align'&&q('align').hidden||pop.dataset.kind==='tint'&&q('tint').hidden)) pop.hidden=true;
    if(!pop.hidden&&pop.dataset.kind==='align') alignMenu();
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
    if(!pop.hidden){   // above the bar when there is room, so it does not cover the piece; always inside the window
      pop.classList.toggle('up',y-H-pop.offsetHeight-9>head); const half=pop.offsetWidth/2+8; pop.style.marginLeft=Math.max(half-x,Math.min(0,innerWidth-half-x))+'px';
    }
  }
  function markTint(){ for(const b of pop.querySelectorAll('[data-tint]')) b.setAttribute('aria-pressed',String((selected?.tint||'')===b.dataset.tint)); }
  const wallIsFull=i=>{const B=bounds();return (i.type==='side'||i.w>B.maxX-B.minX-.004)&&(i.type!=='side'||i.d>B.maxZ-B.minZ-.004);};
  function wallFull(){
    if(blocked()) return; const before=state(), id=selected.id;
    studio().patch(layout.id,{[selected.type==='side'?'sl':'bw']:'full'}); assets.restyle();
    const i=find(id); if(i&&(Math.abs(i.pose[0]-i.base[0])>1e-4||Math.abs(i.pose[1]-i.base[1])>1e-4)){ i.pose=i.base.slice(); renderItem(i); }
    fitWall(); refreshMenus(id); commit(before);
  }
  function openPop(kind){
    if(!pop.hidden&&pop.dataset.kind===kind){ pop.hidden=true; return; }
    pop.dataset.kind=kind; pop.hidden=false;
    if(kind==='tint'){
      pop.innerHTML='<b>สี / วัสดุ</b><div class="sw">'+TINTS.map(([id,label,c])=>`<button data-tint="${id}" data-tip="${label}" aria-label="${label}" style="--c:${SWATCH[id]||(c==null?'transparent':'#'+c.toString(16).padStart(6,'0'))}"></button>`).join('')+'</div>';
      markTint();
    } else {
      pop.dataset.key=''; alignMenu();
    }
    placeQuick();
  }
  // the choices follow what is chosen: on a wall top / bottom, on the floor or a table back / front
  function alignMenu(){
    const job=alignJob(); if(!job){ pop.hidden=true; return; }
    const v=job.hung?[['top','ชิดบน'],['cy','กลางแนวตั้ง'],['bottom','ชิดล่าง']]:[['back','ชิดหลัง'],['cz','กลางแนวลึก'],['front','ชิดหน้า']], list=[['left','ชิดซ้าย'],['cx','กึ่งกลาง'],['right','ชิดขวา'],...v];
    const rows=[list]; if(!job.each) rows.push([['mid','กึ่งกลางพอดี ทั้งสองแนว']]); else if(job.units.length>2) rows.push([['distX','เว้นเท่ากัน แนวนอน'],job.hung?['distY','เว้นเท่ากัน แนวตั้ง']:['distZ','เว้นเท่ากัน แนวลึก']]);
    const key=job.name+rows.flat().map(([k])=>k+job.can(k)); if(pop.dataset.key===key) return;   // left alone while it is being clicked
    pop.dataset.key=key; pop.innerHTML='<b></b>'+rows.map((r,n)=>'<div class="al'+(n?r.length>1?' two':' one':'')+'">'+r.map(([k,l])=>`<button data-align="${k}"${job.can(k)?'':' disabled title="'+(job.curved?'ผิวโค้ง ใช้ลูกศรซ้าย / ขวาเลื่อนแทน':'อยู่คนละผิว จัดแนวนี้ไม่ได้')+'"'}>${alignIcon(k)}<span>${l}</span></button>`).join('')+'</div>').join('');
    pop.querySelector('b').textContent=job.name;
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
    ({turnL:()=>{turn(Math.PI/18);commit(before);},turnR:()=>{turn(-Math.PI/18);commit(before);},wall:toggleWall,bend:toggleBend,full:wallFull,dupe:duplicate,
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
    rDown={x:e.clientX,y:e.clientY}; walker.hold(e);
  },true);
  canvas.addEventListener('pointerup',e=>{
    if(e.button!==2||!rDown) return;
    const d=rDown; rDown=null;
    if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<6&&!(walker.locked&&walker.turned>.03)) openMenu(e);
  });
  canvas.addEventListener('contextmenu',e=>{ if(active) e.preventDefault(); });
  function floorPoint(e){
    if(!spatial) return planPoint(e);
    cast(e); return raycaster.ray.intersectPlane(new THREE.Plane(up.clone(),-.04),vector());
  }
  function openMenu(e){ walker.free();
    if(!active||orbitOnly) return;
    finish();
    const hit=spatial?pick3D(e):pickPlan(e);
    if(hit&&!selection.has(hit.item)){ pinned=false; refreshMenus(hit.item.id); }
    const rows=[], A=(label,key,fn,cls='')=>rows.push({label,key,fn,cls});
    const turnBy=r=>()=>{const before=state();turn(r);commit(before);};
    if(hit){
      const mounts=[...selection].filter(i=>mountable(i)||isCam(i));
      A('⧉ ทำซ้ำ','Ctrl+D',duplicate);
      A('↻ หมุน 90°','Shift+E',turnBy(-Math.PI/2));
      if(mounts.length) A(mounts.every(i=>i.wall)?(isCam(mounts[0])?'▥ เอาลงจากผนัง':'▥ ตั้งพื้น'):'▥ ติดผนัง','M',toggleWall);
      else if([...selection].some(bendable)) A([...selection].filter(bendable).every(i=>i.path)?'― ทำโลโก้ให้ตรง':'⌒ โค้งตามผิว','M',toggleBend);
      A('↑ ยกขึ้น 10 ซม.','Shift+T',()=>liftKey({shiftKey:true,preventDefault(){}},true));
      A('↓ ลดลง 10 ซม.','Shift+B',()=>liftKey({shiftKey:true,preventDefault(){}},false));
      A('⤓ วางลงพื้น / โต๊ะ','G',drop);
      if([...selection].some(tintable)) A('🎨 สี / วัสดุ…','',()=>openPop('tint'));
      if(!q('align').hidden) A('⇹ จัดตำแหน่ง / กึ่งกลาง…','',()=>openPop('align'));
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
    const it=selected, st=axesOf(it);
    const on=active&&it&&selection.size===1&&st&&!it.hidden&&!it.locked&&!drag?.started&&!placing&&!gz&&!flyMoving&&!walker.locked&&!it.rx&&!it.rz;
    const cam=viewCam();
    for(const m of handles){
      const {axis,side}=m.userData;
      m.visible=!!on&&st.includes(axis)&&(axis!=='y'||spatial)&&!(side<0&&WALLS.includes(it.type));   // main walls grow from the back-left corner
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
    if(walker.locked) return null;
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
    hd={m,axis,u,pl,id:e.pointerId,s0:raycaster.ray.intersectPlane(pl,vector())||m.position.clone(),before:state(),pose:it.pose.slice(),deep:physics.inWall([it]),
      size0:it[HAX[axis].dim],kids:[...descendants(it)].filter(i=>i!==it).map(i=>[i,i.pose.slice()])};
    controls.enabled=false; hideTag(); invalidate();
  }
  function dragHandle(e){
    cast(e);
    const p=raycaster.ray.intersectPlane(hd.pl,vector()); if(!p) return;
    const it=selected, step=e.shiftKey||prefs.grid==='0'?.001:.01;
    const size=Math.max(.05,Math.round((hd.size0+p.sub(hd.s0).dot(hd.u))/step)*step);
    const [x,z,a,y]=hd.pose, apply=size=>{
      stretchTo(it,HAX[hd.axis].key,size,e.altKey);              // keeps the 2.40 m rule; Alt squeezes a round piece
      if(hd.axis==='y') return;
      const c=hd.u.clone().multiplyScalar((it[HAX[hd.axis].dim]-hd.size0)/2); relocate(it,[x+c.x,z+c.z,a,y]);
      for(const [k,pose] of hd.kids) relocate(k,pose);           // things standing on / hanging from it stay where they are
    };
    apply(size); hd.deep??=0;
    let full=false;
    if(size>hd.size0&&hd.deep<5e-4&&physics.inWall([it])>5e-4){   // stops at the wall
      let lo=hd.fit||hd.size0, hi=size; for(let k=0;k<8;k++){ const mid=(lo+hi)/2; apply(mid); if(physics.inWall([it])>5e-4) hi=mid; else lo=mid; }
      apply(Math.floor(lo*1000)/1000); hd.fit=lo; full=true;
    }
    const real=it[HAX[hd.axis].dim];
    const word=hd.axis==='x'?'ยาว ':hd.axis==='y'?'สูง ':it.group==='ผนังและกั้นห้อง'?'หนา ':WALLS.includes(it.type)?'ยาว ':'ลึก ';
    showTag(e,word+mmText(real)+' มม.'+(full?' · ติดผนัง':hd.axis==='y'&&y+real>=2.399?' · สูงสุด 2,400 จากพื้นห้าง':''));
    update();
  }
  function endHandle(){
    const h=hd; if(!h) return; hd=null;
    controls.enabled=spatial&&!walker.on; hideTag(); guideX.visible=guideZ.visible=false;
    if(selected&&WALLS.includes(selected.type)){ settleWall(selected); refreshMenus(selected?.id); }
    commit(h.before); gizmoSync();
  }

  // -- click-to-place: a piece picked in the library follows the mouse; click to drop it, Q / E turn, Esc cancels --
  function startPlace(item){
    if(!item||!active) return item;
    const table=!bendable(item)&&!!item.parent&&!!find(item.parent)?.top, wall=item.group==='ของติดผนัง'||bendable(item);
    if(!table&&!wall&&item.pose[3]>.3) return item;     // ceiling pieces stay where they were put
    placing={item,table,wall,cam:isCam(item),y:item.pose[3],host:find(item.parent)||null,before:history.length?history.pop():state()};
    future.length=0;
    note=placing.cam?'ชี้ที่ผนังเพื่อติด หรือชี้ที่โต๊ะเพื่อวาง · Esc ยกเลิก':wall?'ชี้ที่ผนังแล้วคลิกเพื่อติด · Esc ยกเลิก':'คลิกเพื่อวาง · Q / E หมุน · Esc ยกเลิก';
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
    const n=hit.normal, ny=Math.min(Math.max(hit.point.y-H/2,bendable(it)?.06:.3),2.4-H);
    if(bendable(it)){ if(snapSign(it,hit,ny)) return showTag(e,(it.path?'คลิกเพื่อติดแบบโค้งตามผิว':'คลิกเพื่อติด')+' · ขอบบนสูง '+Math.round((it.pose[3]+H)*1000).toLocaleString()+' มม. จากพื้นห้าง'); }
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
    if(placing.cam&&spatial&&['3d','iso'].includes(view)){ placing.surface=true; const say=camTo(placing.item,e); update(); if(say) showTag(e,'คลิกเพื่อวาง · '+say); return; }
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
    if(pl.table&&!pl.surface) pl.item.parent=pl.host?.id||'';
    note='';
    commit(pl.before);
  }

  // -- moving about: W A S D, Space, Shift and the hidden mouse belong to walker.js; here only the arrows that turn the view --
  const turnKeys=new Set();
  let flyMoving=false, lastMouse=null;
  addEventListener('keydown',e=>{ if(active&&library.hidden&&!walker.on&&!/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)&&camKeys(e)) turnKeys.add(e.key); });
  addEventListener('keyup',e=>{ turnKeys.delete(e.key); if(e.code==='Space'&&active) e.preventDefault(); });
  addEventListener('blur',()=>turnKeys.clear());
  const busy=()=>!!(drag||hd||gz);
  const mayWalk=e=>!(holdsArrows()&&/^(Arrow|Shift)/.test(e.code))&&active&&spatial&&view==='3d'&&library.hidden&&ctx.hidden&&!document.querySelector('dialog[open]')&&!/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName);
  // the pieces a visitor bumps into, without the one in your hand; the key tells when to look again
  const inHand=()=>new Set(busy()||placing?roots().flatMap(i=>[...descendants(i)]):[]);
  const barriers=()=>physics.barriers(inHand());
  const barrierKey=()=>{ let k=busy()||placing?'x':''; for(const i of items) if(visible(i)) k+=i.id+i.pose.map(v=>v.toFixed(3))+(i.sx||'')+(i.sy||'')+(i.sz||'')+(i.rx||'')+(i.rz||'')+'|'; return k; };
  function stroll(dt){
    const was=flyMoving; flyMoving=false;
    if(spatial&&view==='3d'&&walker.step(dt)&&walker.on){
      anim=null; flyMoving=true; dims.redraw=true; controls.target.copy(perspective.position).addScaledVector(perspective.getWorldDirection(vector()),2.2);
      if(lastMouse||walker.locked){   // what is under the pointer changes while you walk: carry the piece along, light up the next one
        const e={pointerType:'mouse',buttons:0,pointerId:drag?.id,...lastMouse}; if(walker.locked){ const r=canvas.getBoundingClientRect(); e.clientX=r.left+r.width/2; e.clientY=r.top+r.height/2; }
        if(drag&&!drag.marquee){ dragTo(e); } else if(placing) placeFromEvent(e); else if(!busy()) hoverMove(e);
      }
    } else if(turnKeys.size&&spatial&&view==='3d'&&!walker.on){   // up looks down on the booth, down goes to eye level, left / right go round it
      const K=c=>turnKeys.has(c)?1:0, o=new THREE.Spherical().setFromVector3(perspective.position.clone().sub(controls.target));
      o.theta+=(K('ArrowRight')-K('ArrowLeft'))*.95*dt; o.phi=THREE.MathUtils.clamp(o.phi-(K('ArrowUp')-K('ArrowDown'))*.95*dt,.06,Math.min(controls.maxPolarAngle,Math.PI/2-.02));
      perspective.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(o)); controls.update(); anim=null; flyMoving=true; dims.redraw=true;
    }
    if(was&&!flyMoving){ quickDirty=true; dims.redraw=true; }
  }
  // the mouse was hidden or came back, or walking ended
  function onWalk(){ if(drag&&!drag.marquee) finish(); if(hd) endHandle(); lastMouse=null; setHover(null); hideTag(); quickDirty=true; dims.redraw=true; }

  canvas.addEventListener('pointermove',e=>{
    if(hd&&hd.id===e.pointerId) return dragHandle(e);
    if(e.pointerType!=='touch') lastMouse={clientX:e.clientX,clientY:e.clientY};
    if(placing) return placeFromEvent(e);
    hoverMove(e);
  });
  for(const ev of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(ev,e=>{ if(hd&&hd.id===e.pointerId) endHandle(); });
  canvas.addEventListener('pointerleave',()=>{ if(!placing&&!hd){ setHover(null); hideTag(); } hotHandle=null; });
  function gameOff(){
    if(placing) endPlace(true);
    quick.hidden=ctx.hidden=pop.hidden=true; hoverBox.visible=false; hideTag(); turnKeys.clear();
    for(const m of handles) m.visible=false;
    canvas.style.cursor='';
  }

  // minimal state for share links: only what differs from the layout as designed
  function exportState(){
    const plan=records(layout.id), all=snapshot(), near=(a,b,d=0)=>Math.abs((a??d)-(b??d))<1e-3;
    // a ready-made booth nobody touched has nothing of its own to save or share
    if(plan.length&&all.every(r=>{
      const q=plan.find(q=>q.id===r.id); if(!q) return !r.id.startsWith('copy_')&&find(r.id).base.every((v,k)=>near(v,r.pose[k]))&&!r.removed&&!r.tint&&!r.hidden&&!r.locked;
      return r.pose.every((v,k)=>near(v,q.pose[k]))&&['sx','sy','sz'].every(k=>near(r[k],q[k],1))&&['rx','rz'].every(k=>near(r[k],q[k]))&&['removed','hidden','locked','wall'].every(k=>!!r[k]===!!q[k])&&['tint','gid'].every(k=>(r[k]||'')===(q[k]||''))&&r.follow===q.follow;
    })) return [];
    return all.filter(r=>{
      const i=find(r.id);
      return r.id.startsWith('copy_')||!!r.removed!==!!i.off||r.tint||r.sx||r.sy||r.sz||r.gid||r.locked||r.hidden||r.rx||r.rz||r.wall||r.follow!==undefined||r.parent!==(templates.get(r.type)?.parent||'')||i.base.some((v,k)=>Math.abs(v-r.pose[k])>1e-4);
    }).map(r=>({...r,pose:r.pose.map(v=>Math.round(v*1e4)/1e4)}));
  }
  function importState(id,records){
    memory.set('pixels.studio.v2.'+id,records);
    try{save(id,'e',records);}catch{}
  }
  // Pieces hung on the back wall slide along it until they clear the bend of a curved wall (closing gaps down to 30 mm);
  // straight walls put them back where they were. Returns the names of what does not fit on the flat stretch.
  function fitWall(untouched=false){
    const st=studio()?.get(layout.id), c=studio()?.curve(), host=find('curve'), short=[];
    if(!st||untouched&&(st.fit||!c)) return short;
    for(const [id,[from,to]] of Object.entries(st.fit||{})){
      const i=find(id); if(i&&Math.abs(i.pose[0]-to)<.0015) relocate(i,[from,...i.pose.slice(1)]);
    }
    const fit={};
    if(c&&host&&!host.removed&&Math.abs(host.pose[2]-host.base[2])<1e-4){
      const ox=host.pose[0]-host.base[0], face=c.face+host.pose[1]-host.base[1], slack=Math.sqrt(.012*(c.r-c.t/2));
      const lo=c.flat[0]+ox-slack, hi=c.flat[1]+ox+(c.shape==='U'?slack:0);
      const row=items.filter(i=>i.parent==='curve'&&!i.locked&&!['cove'].includes(i.type)&&visible(i)&&i.pose[1]-extent(i).d-face<.12&&i.pose[1]-face<.45).map(i=>{
        const r={i,x0:1e9,x1:-1e9,y0:1e9,y1:-1e9};
        for(const k of descendants(i)) if(!k.removed){const e=extent(k);r.x0=Math.min(r.x0,k.pose[0]-e.w);r.x1=Math.max(r.x1,k.pose[0]+e.w);r.y0=Math.min(r.y0,k.pose[3]);r.y1=Math.max(r.y1,k.pose[3]+k.h);}
        r.n=r.x0; r.w=r.x1-r.x0; return r;
      }).sort((a,b)=>a.x0-b.x0);
      const level=(a,b)=>Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0)>.01, gap=(a,b)=>Math.min(.03,Math.max(0,b.x0-a.x1));
      row.forEach((r,k)=>{ r.n=Math.max(r.x0,lo); for(const p of row.slice(0,k)) if(level(p,r)&&r.x0>=p.x1-.01) r.n=Math.max(r.n,p.n+p.w+gap(p,r)); });
      for(let k=row.length-1;k>=0;k--){
        const r=row[k]; r.n=Math.min(r.n,Math.max(hi,c.shape==='U'?hi:r.x1)-r.w);
        for(const q of row.slice(k+1)) if(level(r,q)&&q.x0>=r.x1-.01) r.n=Math.min(r.n,q.n-gap(r,q)-r.w);
      }
      for(const r of row){
        if(untouched&&r.i.base.some((v,k)=>Math.abs(v-r.i.pose[k])>1e-3)) continue;   // moved by hand: leave it
        if(r.n<lo-.004) short.push(r.i.name);
        if(Math.abs(r.n-r.x0)>.001){ const from=r.i.pose[0], to=from+r.n-r.x0; relocate(r.i,[to,...r.i.pose.slice(1)]); fit[r.i.id]=[+from.toFixed(4),+to.toFixed(4)]; }
      }
    }
    if(Object.keys(fit).length||Object.keys(st.fit||{}).length){ store(snapshot()); studio().patch(layout.id,{fit}); update(); }
    return short;
  }
  function center(){
    finish();
    // the whole arrangement moves as one: walls and what hangs on them included. With a back wall it stays against the
    // back edge and only centres sideways.
    const before=state(), list=items.filter(i=>!i.removed&&!i.locked&&!['platform','laminate','cove'].includes(i.type)&&!i.parent);
    const box=new THREE.Box3();
    for(const i of list) if(visible(i)) for(const p of i.parts)if(p.object.visible&&!p.object.isLight)box.expandByObject(p.object);
    if(box.isEmpty())return;
    const d=boothBox().getCenter(vector()).sub(box.getCenter(vector()));
    const wall=list.find(i=>['back','curve'].includes(i.type)&&visible(i)), B=bounds();
    if(wall) d.z=0;
    if(wall&&wall.w>B.maxX-B.minX-.05){
      const move=[...items.filter(i=>i.parent===wall.id&&!i.removed&&!i.locked&&i.type!=='cove'),...list.filter(i=>!WALLS.includes(i.type))], inner=new THREE.Box3();
      for(const i of move) if(visible(i)) for(const p of i.parts) if(p.object.visible&&!p.object.isLight) inner.expandByObject(p.object);
      if(inner.isEmpty()) return;
      const dx=(B.minX+B.maxX)/2-(inner.min.x+inner.max.x)/2;
      for(const i of move){const [x,z,a,y]=i.pose;relocate(i,[x+dx,z,a,y])}
    } else for(const i of list){const [x,z,a,y]=i.pose;relocate(i,[x+d.x,z+d.z,a,y])}
    commit(before);update();
  }
  function setHidden(ids,on){
    const before=state(); for(const id of [ids].flat()){ const i=find(id); if(!i) continue; i.hidden=on; renderItem(i); for(const d of descendants(i)) renderItem(d); }
    commit(before);
  }
  return {overlaps,segments,flat:isFlat,curve:()=>scene.getObjectByName('Style wall'),overlay:()=>assets.studio.overlay(),center,fitAll,fitWall,settleRoom,physics,setHidden,visible,descendants,focus(id,other){if(!active)open(true);setView('3d');refreshMenus(id);const pair=[id,other].map(find).filter(Boolean);if(pair.length>1)setSelection(pair,pair[0]);fitSel()},exportState,importState,recordStyle,tick,
    refresh:()=>{if(active){resize();refreshMenus(selected?selected.id:null,true);}},get layoutId(){return layout?.id;},restore,load,guides,
    barriers,barrierKey,mayWalk,onWalk,mayHide:()=>prefs.lockMouse!==false&&!busy(),get flying(){return !!anim;},
    visibleItems:()=>items.filter(visible),allItems:()=>items,templates:()=>[...templates.values()],get camera(){return viewCam();},get spatial(){return spatial;},get active(){return active;}};
}
