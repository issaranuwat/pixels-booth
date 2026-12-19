import {inventory} from './inventory.js';
import * as THREE from 'three';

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
  ['oak', 'ไม้โอ๊ก', 'oak'], ['walnut', 'วอลนัท', 'walnut']
];
const FLAT = ['platform','laminate','portal','cove','cat_rugRound','cat_rugRect'];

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
    finish();
    spatial=!spatial;
    orbitOnly=false;
    mode();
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
  const history=[], memory=new Map();
  let pinned=false;
  let items=[], selected, layout, scale, drag, templates, active=false, saved=true;
  const plans=document.querySelector('#editPlan');
  plans.replaceChildren(...layouts.map(l=>new Option('แบบ '+l.id,l.id)));
  plans.onchange=()=>{
    finish();
    library.hidden=true;
    history.length=0;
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
  const tintable=i=>i&&!['สินค้า','โครงสร้าง'].includes(i.group)&&!/กล้อง|โลโก้|ป้าย|จอ|โบรชัวร์|ไฟ|SMART|LIVE|วิดีโอ|หุ่น|พรม|ต้นไม้|ปาล์ม|แท็บเล็ต|NVR|MacBook|สติกเกอร์|ทีวี/.test(i.name);
  function restore() {
    for(const item of items) for(const part of item.parts){
      if(item.copy) scene.remove(part.object);
      else {
        part.object.position.copy(part.position);
        part.object.quaternion.copy(part.rotation);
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
      return {object,position:object.position.clone(),rotation:object.quaternion.clone(),visible:object.visible,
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
    return {...definition,id,type,copy,name,parts,base,pose:base.slice(),parent:copy?'':definition.parent,
      w:dims?.[1]||Math.max(.045,size.x),d:dims?.[2]||Math.max(.045,size.z),
      h:baseHeight[type]!==undefined?baseHeight[type]-base[3]:size.y};
  }
  function renderItem(item){
    const [x,z,angle,y]=item.pose;
    const rotation=new THREE.Quaternion().setFromAxisAngle(up,angle-item.base[2]);
    const origin=new THREE.Vector3(item.base[0],item.base[3],item.base[1]);
    for(const p of item.parts){
      const world=p.world.clone().sub(origin).applyQuaternion(rotation).add(new THREE.Vector3(x,y,z));
      p.object.position.copy(p.object.parent.worldToLocal(world));
      p.object.quaternion.copy(p.inverse).multiply(rotation).multiply(p.worldRotation);
      p.object.visible=p.visible&&!item.removed;
      p.object.updateMatrixWorld(true);
    }
    if(item.tint!==undefined&&tintable(item)) applyTint(item);
  }
  function snapshot(){
    return items.map(({id,type,pose,parent,removed,removedBy,tint})=>({id,type,pose:[...pose],parent,removed:!!removed,removedBy,tint:tint||undefined}));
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
      if(item) Object.assign(item,{pose:[...record.pose],removed:record.removed,parent:record.parent,removedBy:record.removedBy,tint:record.tint||''});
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
  function commit(before){
    const data=snapshot();
    if(before && JSON.stringify(before)!==JSON.stringify(data)){
      history.push(before);
      if(history.length>80) history.shift();
    }
    memory.set(key(),data);
    try {localStorage.setItem(key(),JSON.stringify(data));saved=true;} catch {saved=false;}
    update();
  }
  function refreshMenus(id){
    const available=items.filter(visible);
    selected=available.find(i=>i.id===id)||available[0];
    picker.replaceChildren();
    for(const group of new Set(available.map(i=>i.group))){
      const section=document.createElement('optgroup');
      section.label=group;
      for(const i of available.filter(i=>i.group===group)) section.append(new Option(i.name,i.id));
      picker.append(section);
    }
    picker.value=selected?.id||'';
    support.replaceChildren(new Option('พื้นบูธ',''));
    if(selected){
      const children=descendants(selected);
      for(const i of available) if(!children.has(i)&&(i.top||i.group==='โครงสร้าง'||i.id===selected.parent||i.type==='panel')){
        support.append(new Option('ติดกับ '+i.name,i.id));
      }
      support.value=selected.parent||'';
    }
    for(const el of panel.querySelectorAll('select,button:not(#undo,#reset)')) el.disabled=!selected;
    update();
    if(active) resize();
  }
  function catalog(){
    stock.replaceChildren();
    const query=search.value.trim().toLowerCase();
    const groups=new Map();
    for(const t of templates.values()){
      if(!t.name.toLowerCase().includes(query)) continue;
      if(!groups.has(t.group)){
        const heading=document.createElement('h3');
        heading.textContent=t.group;
        const section=document.createElement('div');
        stock.append(heading,section);
        groups.set(t.group,section);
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
      add.onclick=()=>insert(t.id);
      groups.get(t.group).append(add);
    }
    if(!groups.size) stock.textContent='ไม่พบรายการ';
  }
  function insert(type){
    const before=snapshot();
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
      build([...before,{type,id,pose:[0,0,0,0],parent:''}]);
      item=find(id);
      selected=find(previous);
      const tabletop=['ของบนโต๊ะ','สินค้า'].includes(item.group);
      const host=tabletop?(selected?.top?selected:items.find(i=>i.top&&visible(i)&&i.group==='เฟอร์นิเจอร์')):null;
      item.parent=host?.id||'';
      const height=host?host.pose[3]+host.h:item.group==='ของติดผนัง'?item.base[3]:.04;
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
    library.hidden=true;
    pinned=true;
    refreshMenus(item.id);
    commit(before);
  }
  document.querySelector('#catalog').onclick=()=>{
    library.hidden=!library.hidden;
    if(!library.hidden){search.value='';catalog();}
  };
  document.querySelector('#closeLib').onclick=()=>library.hidden=true;
  search.oninput=catalog;
  document.querySelector('#done').onclick=()=>open(false);
  support.onchange=()=>{
    const before=snapshot();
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
  function update(){
    invalidate();
    panel.querySelector('#undo').disabled=!history.length;
    frame.visible=marker.visible=!!selected&&!spatial;
    outline.visible=!!selected&&spatial;
    const output=panel.querySelector('output');
    if(!selected){output.textContent='เลือก ＋ เพิ่มของ เพื่อเริ่มจัดบูธ';return;}
    const [x,z,a,y]=selected.pose;
    const clash=items.find(i=>!(selected.type==='back'&&i.type==='side'||selected.type==='side'&&i.type==='back') && i!==selected && visible(i) && !FLAT.includes(i.type) && !FLAT.includes(selected.type) && i.parent!==selected.id && selected.parent!==i.id &&
      i.pose[3]+i.h>y+.008 && y+selected.h>i.pose[3]+.008 && overlaps(selected,i));
    const b=extent(selected);
    const warning=Math.max(Math.abs(x)+b.w,Math.abs(z)+b.d)>1.405?'เลยขอบพื้น':y+selected.h>2.405?'สูงเกิน 2.40 ม.':clash?'อาจชน'+clash.name:'';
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
    border.color.set(warning?0xff643a:0x00fff0);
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
    remove.textContent=attached?'ลบชุด ('+(attached+1)+')':'ลบ';
    remove.title=attached?'ลบพร้อมของที่ติดอยู่ '+attached+' ชิ้น':'ลบชิ้นนี้';
    const degrees=Math.round((a-selected.base[2])*180/Math.PI);
    output.textContent=degrees+'° · ฐานสูง '+Math.round(y*100)+' ซม. · '+(warning||(saved?'บันทึกในเครื่องแล้ว':'เก็บชั่วคราว'));
    output.classList.toggle('warn',!!warning);
    if(document.activeElement!==mx) mx.value=Math.round((x+1.5)*1000);
    if(document.activeElement!==mz) mz.value=Math.round((1.5-z)*1000);
    if(document.activeElement!==ma) ma.value=degrees;
    tintRow.hidden=!tintable(selected);
    for(const b of tintRow.querySelectorAll('button')) b.setAttribute('aria-pressed',String((selected.tint||'')===b.dataset.tint));
  }
  function move(x,z,a,y){
    const b=extent({...selected,pose:[x,z,a]});
    const limit=r=>r>=1.395 ? .35 : Math.max(0,1.4-r);
    const clamp=(v,r)=>THREE.MathUtils.clamp(v,-limit(r),limit(r));
    relocate(selected,[clamp(x,b.w),clamp(z,b.d),a,Math.max(0,y)]);
    update();
  }
  function resize() {
    scale=Math.max(15,Math.min(innerWidth-30,innerHeight-panel.offsetHeight-109)/3);
    camera.right=innerWidth/(2*scale);
    camera.left=-camera.right;
    camera.top=innerHeight/(2*scale);
    camera.bottom=-camera.top;
    camera.position.z=(panel.offsetHeight-68)/(2*scale);
    camera.updateProjectionMatrix();
  }
  function finish() {
    if (!drag) return;
    if(spatial) controls.enabled=true;
    const previous=drag.before;
    const moved=selected.pose[0]!==drag.pose[0]||selected.pose[1]!==drag.pose[1];
    drag=null;
    if(moved && (selected.group==='สินค้า'||/^(product|hero$|tablet|nvr|stand[0-9]|heroStand|dCam|fCam|fStand|sku|cat_tableSign)/.test(selected.type))){
      const [x,z,a]=selected.pose;
      const family=descendants(selected);
      const host=items.filter(i=>i.top&&visible(i)&&!family.has(i)).filter(i=>{
        const [cx,cz,b]=i.pose;
        return Math.abs((x-cx)*Math.cos(b)-(z-cz)*Math.sin(b))<=i.w/2 &&
          Math.abs((x-cx)*Math.sin(b)+(z-cz)*Math.cos(b))<=i.d/2;
      }).sort((i,j)=>j.pose[3]+j.h-i.pose[3]-i.h)[0];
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
    if(!on){toggle(false,spatial);return;}
    spatial=true;
    mode();
    history.length=0;
    plans.value=layout.id;
    refreshMenus(selected?.id);
  }
  button.onclick=()=>open(true);
  // ---- numeric placement (mm from the front-left corner of the 3 × 3 m space, to the item centre) ----
  const mx=document.querySelector('#posX'), mz=document.querySelector('#posY'), ma=document.querySelector('#posA');
  for(const input of [mx,mz,ma]) input.addEventListener('change',()=>{
    if(!selected) return;
    const before=snapshot(), [x,z,a,y]=selected.pose;
    const nx=Number(mx.value)/1000-1.5, nz=1.5-Number(mz.value)/1000, na=selected.base[2]+Number(ma.value)*Math.PI/180;
    if(![nx,nz,na].every(Number.isFinite)) return update();
    move(nx,nz,na,y);
    commit(before);
  });
  const tintRow=document.querySelector('#tint');
  tintRow.innerHTML='<span>สี</span>'+TINTS.map(([id,label,c])=>`<button data-tint="${id}" title="${label}" aria-label="${label}" style="--c:${c==='oak'?'#c9a57a':c==='walnut'?'#6f5340':c==null?'transparent':'#'+c.toString(16).padStart(6,'0')}"></button>`).join('');
  tintRow.addEventListener('click',e=>{
    const b=e.target.closest('[data-tint]'); if(!b||!selected) return;
    e.stopPropagation();
    const before=snapshot();
    selected.tint=b.dataset.tint;
    if(tintable(selected)) applyTint(selected);
    commit(before);
  });
  picker.onchange=()=>{pinned=true;refreshMenus(picker.value);};
  panel.onclick=e=>{
    const action=e.target.closest('button');
    if(!action) return;
    finish();
    const before=snapshot();
    if(action.id==='undo'||action.id==='reset'){
      const undo=action.id==='undo';
      build(undo?history.pop():[]);
      refreshMenus(selected?.id);
      return commit(undo?null:before);
    }
    if(!selected) return;
    if(action.id==='remove'){
      // Keep the hierarchy intact so undo and reinsertion recover the full assembly.
      for(const child of descendants(selected)){
        if(child.removed) continue;
        child.removed=true;
        if(child!==selected) child.removedBy=selected.id;
        renderItem(child);
      }
      refreshMenus();
    } else {
      const [x,z,a,y]=selected.pose;
      if(action.dataset.turn) move(x,z,a+Number(action.dataset.turn)*Math.PI/18,y);
      if(action.dataset.lift) relocate(selected,[x,z,a,Math.max(0,y+Number(action.dataset.lift)*.01)]);
    }
    commit(before);
  };
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  const plane=new THREE.Plane();
  function cast(e){
    const rect=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    perspective.updateMatrixWorld();
    raycaster.setFromCamera(pointer,perspective);
  }
  function pick3D(e){
    cast(e);
    const owners=new Map();
    for(const item of items){
      if(!visible(item)) continue;
      if(['platform','laminate'].includes(item.type)&&!(pinned&&selected===item)) continue;
      for(const part of item.parts) part.object.traverseVisible(o=>{
        if(o.isMesh) owners.set(o,item);
      });
    }
    const hits=raycaster.intersectObjects([...owners.keys()],false);
    const hit=hits[0];
    if(!hit) return;
    const item=owners.get(hit.object);
    const normal=up.clone();
    const wall=find(item.parent);
    // Keep mounted items on the face of their wall when viewed from the aisle.
    if(wall && ['back','side','panel'].includes(wall.type) && fine(item)){
      const angle=wall.pose[2]+(wall.type==='side'?Math.PI/2:0);
      normal.set(Math.sin(angle),0,Math.cos(angle));
    }
    if(Math.abs(raycaster.ray.direction.dot(normal))<.09){
      normal.copy(perspective.getWorldDirection(vector()));
    }
    plane.setFromNormalAndCoplanarPoint(normal,hit.point);
    return {item,start:hit.point,vertical:Math.abs(normal.y)<.001};
  }
  function planPoint(e){
    return new THREE.Vector3((e.clientX-innerWidth/2)/scale,0,
      (e.clientY-innerHeight/2)/scale+camera.position.z);
  }
  function pickPlan(e){
    const start=planPoint(e);
    const candidates=items.filter(i=>visible(i)&&(!['platform','laminate','portal','cove'].includes(i.type)||(pinned&&selected===i)));
    candidates.sort((a,b)=>(pinned?Number(b===selected)-Number(a===selected):0)||a.w*a.d-b.w*b.d);
    const item=candidates.find(i=>{
      const [cx,cz,a]=i.pose;
      const dx=start.x-cx,dz=start.z-cz;
      return Math.abs(dx*Math.cos(a)-dz*Math.sin(a))<i.w/2+.025 &&
        Math.abs(dx*Math.sin(a)+dz*Math.cos(a))<i.d/2+.025;
    });
    return item && {item,start};
  }
  // Resolve the gesture before OrbitControls captures the pointer.
  canvas.addEventListener('pointerdown',e=>{
    if(!active||drag||e.button!==0||!e.isPrimary) return;
    if(!library.hidden){library.hidden=true;e.stopImmediatePropagation();return;}
    if(orbitOnly||e.shiftKey) return;
    const hit=spatial?pick3D(e):pickPlan(e);
    if(!hit) return;
    e.stopImmediatePropagation();
    controls.enabled=false;
    pinned=false;
    refreshMenus(hit.item.id);
    drag={...hit,id:e.pointerId,px:e.clientX,py:e.clientY,pose:selected.pose,before:snapshot()};
    canvas.setPointerCapture(e.pointerId);
  },true);
  function dragTo(e){
    if(!drag||drag.id!==e.pointerId) return;
    if(!drag.started && Math.hypot(e.clientX-drag.px,e.clientY-drag.py)<4) return;
    drag.started=true;
    let point;
    if(spatial){
      cast(e);
      point=raycaster.ray.intersectPlane(plane,vector());
      if(!point) return;
    } else point=planPoint(e);
    const delta=point.sub(drag.start);
    const steps=fine(selected)?100:20;
    const snap=v=>Math.round(v*steps)/steps;
    const [x,z,a,y]=drag.pose;
    move(x+snap(delta.x),z+snap(delta.z),a,drag.vertical?y+snap(delta.y):y);
  }
  canvas.addEventListener('pointermove',dragTo);
  canvas.addEventListener('pointerup',dragTo);
  for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,e=>{
    if(drag?.id===e.pointerId) finish();
  });
  addEventListener('resize',()=>{if(active) resize();});
  addEventListener('keydown',e=>{
    if(!active || !library.hidden || e.target.tagName==="SELECT") return;
    if(e.key==='Escape') open(false);
    if(e.key.toLowerCase()==='r') panel.querySelector('[data-turn="-1"]').click();
  });
  // minimal state for share links: only what differs from the layout as designed
  function exportState(){
    return snapshot().filter(r=>{
      const i=find(r.id);
      return r.id.startsWith('copy_')||r.removed||r.tint||r.parent!==(templates.get(r.type)?.parent||'')||i.base.some((v,k)=>Math.abs(v-r.pose[k])>1e-4);
    }).map(r=>({...r,pose:r.pose.map(v=>Math.round(v*1e4)/1e4)}));
  }
  function importState(id,records){
    memory.set('pixels.studio.v2.'+id,records);
    try{localStorage.setItem('pixels.studio.v2.'+id,JSON.stringify(records));}catch{}
  }
  return {exportState,importState,refresh:()=>{if(active)refreshMenus(selected?.id);},get layoutId(){return layout?.id;},restore,load,guides,visibleItems:()=>items.filter(visible),get camera(){return spatial?perspective:camera;},get spatial(){return spatial;},get active(){return active;}};
}
