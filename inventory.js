import * as THREE from 'three';
import {stretchFor} from './resize.js';
import {EMPTY} from './presets.js';

// Pieces the designs carry under several names but that are one and the same thing: the library shows a single card for them.
// Old names stay valid, so saved work opens as before. Cameras are recognised by their model (libraryType).
const ONE={stool2:'stool1',palm2:'palm1',screen:'liveTV',standScreen:'liveTV',tvC:'liveTV',tvD1:'liveTV',tvD2:'liveTV',video0:'liveTV',video1:'liveTV',skuptz:'skuptzwall'};
for(let i=1;i<9;i++) Object.assign(ONE,{['shelf'+i]:'shelf0',['leaflet'+i]:'leaflet0',['fStand'+i]:'fStand0'});
// In the plan of their design but put away unless a saved work shows them: the big palms hid the booth from the aisle (Issara, 2026-12-22).
const SPARE=new Set(['palm1','palm2']);
export const CARD={stool1:'เก้าอี้พนักงาน',palm1:'ต้นปาล์ม',liveTV:'ทีวี 55 นิ้ว',shelf0:'ชั้นวางกล้องติดผนัง',leaflet0:'โบรชัวร์ A4',fStand0:'แท่นไฟอะคริลิก'};
export function libraryType(list){   // piece id → id of the card that stands for it
  const model=new Map(), to=new Map(), shapes=(t,f)=>t.parts.forEach(p=>p.traverse(o=>{if(o.isMesh)f(o.geometry.uuid);}));
  for(const t of list.values()) if(t.id.startsWith('sku')) shapes(t,g=>model.set(g,t.id));
  for(const t of list.values()){
    let id=t.id;
    if(!/^(sku|cat_)|^(gCam|arch|archLogo)$/.test(id)) shapes(t,g=>{if(model.has(g)) id=model.get(g);});
    id=ONE[id]||id; to.set(t.id,list.has(id)?id:t.id);
  }
  return to;
}
export function inventory(layout, place, assets) {
  const {cartParts,smallLogo,bigLogo,ctrMoves,counterWash,logoHalo,screenGlow,verA,
    meshes,nm,screenMat,wallParts,headerLogo,products,swap}=assets;
  const list=new Map();
  const floor='เฟอร์นิเจอร์', table='ของบนโต๊ะ', structure='โครงสร้าง', wall='ของติดผนัง';
  const counter=layout.ctr?'oldCtr':'cart';
  function add(id,name,group,objects,plans='',parent='',top=false) {
    const parts=[...new Set([objects].flat().filter(Boolean))];
    if (!parts.length) return;
    list.set(id,{id,name,group,parts,inPlan:plans.includes(layout.id),parent,top,off:SPARE.has(id)});
  }
  const all='ABCDEFG';
  add('cart','เคาน์เตอร์ล้อเลื่อน',floor,[...cartParts,counterWash],'AB','',true);
  add('oldCtr','เคาน์เตอร์ BL-02',floor,place.oldCtr,'CDEFG','',true);
  add('bl01','ตู้ BL-01',floor,place.bl01,'CDF','',true);
  for(const [id,name,plans] of [
    ['stool1','เก้าอี้ 1',all],['stool2','เก้าอี้ 2',all],['brochure','ชั้นโบรชัวร์',all],
    ['bin','ถังขยะ',all],['plant','ต้นไม้','ABG'],['palm1','ปาล์ม 1','CDEF'],['palm2','ปาล์ม 2','EF'],
    ['tv','ทีวีพร้อมขาตั้ง','BE'],['pole','เสากล้อง','B'],['totem','เสาระแนง','E']
  ]) add(id,name,floor,place[id],plans);
  add('front','โลโก้หน้าเคาน์เตอร์',table,smallLogo,'A','cart');
  add('large','โลโก้หน้าเคาน์เตอร์ใหญ่',table,bigLogo,'B','cart');
  const models=['โดม','D2','D5'];
  for(let i=0;i<3;i++){
    const [stand,label,cable,...camera]=ctrMoves[i].objs;
    add('stand'+i,'แท่น '+[6,10,14][i]+' ซม.',table,stand,all,counter,true);
    add('label'+i,'ป้าย '+models[i],table,label,all,'stand'+i);
    add('product'+i,'กล้อง '+models[i],table,[...camera,cable],all,'stand'+i);
  }
  const hero=meshes(/^Hero/);
  add('heroStand','แท่นกลม',table,hero.filter(o=>/^Hero (pedestal|teal)/.test(nm(o))),all,counter,true);
  add('heroCard','ป้ายรุ่นแนะนำ',table,hero.filter(o=>nm(o).startsWith('Hero card')),all,counter);
  add('hero','กล้อง DV02',table,meshes(/^Hero camera/),all,'heroStand');
  add('tablet','แท็บเล็ตพร้อมฐาน',table,ctrMoves.at(-1).objs,all,counter);
  if(ctrMoves.length===6) add('nvr','เครื่องบันทึก NVR',table,ctrMoves[3].objs,all,counter);
  const SKU_NAMES={macbook:'MacBook 13 นิ้ว',ptz:'PIXELS PTZ (ฐานตั้งโต๊ะ)',ptzwall:'PIXELS PTZ (หมุนได้)',ptz2020:'PIXELS PTZ2020 (หมุนได้)',solar4g:'PIXELS Solar 4G (หมุนได้)'};
  for(const [key,model] of Object.entries(products)) add('sku'+key,SKU_NAMES[key]||'PIXELS '+key.toUpperCase(), key==='macbook'?table:'สินค้า',model);
  const curve=assets.studio?.curve?.();
  if(curve) add('curve',curve.shape==='U'?'ผนังโค้ง 2 ข้าง':'ผนังมุมโค้ง',structure,curve.parts,layout.id);
  add('back','ผนังหลัง',structure,meshes(/^Back wall/),EMPTY(layout.id)?layout.id:'ACDFG');
  add('side','ผนังข้าง',structure,meshes(/^Side wall/),EMPTY(layout.id)?layout.id:'ACDFG');
  add('arch','ซุ้มโค้ง',structure,place.gArch,'G');
  add('portal','เฟรมไฟ',structure,place.portal,'F');
  add('laminate','พื้นลามิเนต',structure,place.laminate,'CDEFG');
  add('header','โลโก้ PIXELS',wall,[...headerLogo,logoHalo],'ACD','back');
  add('screen','ทีวี 55 นิ้ว',wall,[...wallParts.filter(o=>/^Screen/.test(nm(o))||o.material===screenMat),screenGlow],'A','back');
  add('panel','แผงโชว์กล้อง',wall,meshes(/^Camera wall/),'A','back');
  add('panelLight','ไฟแผงกล้อง',wall,verA,'A','panel');
  for(let i=0;i<9;i++){
    const cell='r'+Math.floor(i/3)+'c'+i%3;
    const title=(Math.floor(i/3)+1)+'–'+(i%3+1);
    const model=Object.keys(swap).find(k=>k.startsWith('Wall cam '+cell));
    add('shelf'+i,'ชั้นกล้อง '+title,wall,meshes(new RegExp('^Wall shelf '+cell)),'A','panel',true);
    add('cam'+i,'กล้อง '+swap[model].toUpperCase()+' · '+title,wall,meshes(new RegExp('^Wall cam '+cell)),'A','shelf'+i);
  }
  for(let i=1;i<=2;i++){
    const parts=meshes(new RegExp('^Demo cam '+i));
    const center=new THREE.Box3();
    parts.forEach(o=>center.expandByObject(o));
    add('demo'+i,'กล้องเดโม '+i,wall,parts,'A',center.getCenter(new THREE.Vector3()).z>-.9?'side':'back');
  }
  for(const [id,name,plans,parent='back'] of [
    ['tvC','จอ LIVE DEMO','C'],['tvD1','จอซ้าย','D'],['tvD2','จอขวา','D'],
    ['slatC','ระแนงไม้','C'],['slatF','ระแนงข้าง','F','side'],['logoF','โลโก้ไฟขาว','F'],
    ['cove','ไฟซ่อน','F'],['gCam','กล้องยักษ์','G','arch'],['gSpot','สติกเกอร์พื้น','G','']
  ]) add(id,name,wall,place[id],plans,parent);
  place.txtD.children.forEach((o,i)=>add('text'+i,['SMART HOME','LIVE DEMO'][i],wall,o,'D','back'));
  const video=place.videoWall.children;
  add('videoFrame','กรอบวิดีโอวอลล์',wall,video.slice(2),'F','back');
  for(let i=0;i<2;i++) add('video'+i,'วิดีโอวอลล์ '+(i+1),wall,video[i],'F','videoFrame');
  const live=place.vf.children;
  add('liveTV','จอ LIVE',wall,live[0],'G','back');
  add('liveCamera','กล้อง LIVE',wall,live.slice(9,11),'G','back');
  add('liveMarks','กรอบและไฟ LIVE',wall,[...live.slice(1,9),...live.slice(11)],'G','back');
  for(let i=0;i<3;i++) add('badge'+i,'ป้าย '+['ไร้สาย','แอป','กลางคืน'][i],wall,place.gBadges.children.slice(i*2,i*2+2),'G','back');
  for(let i=0;i<6;i++) add('cCam'+i,'กล้อง LIVE '+(i+1),wall,place.camsC.children.slice(i*2,i*2+2),'C','back');
  for(let i=0;i<4;i++){
    add('dCam'+i,'กล้องบนตู้ '+(i+1),table,place.camsD.children[i],'D','bl01');
    add('fStand'+i,'แท่นไฟ '+(i+1),table,place.camsF.children.slice(i*3,i*3+2),'F','bl01',true);
    add('fCam'+i,'กล้องบนแท่นไฟ '+(i+1),table,place.camsF.children[i*3+2],'F','fStand'+i);
  }
  // Split mounted accessories without changing their original Three.js parents.
  function split(id,children,name,childId,group=wall) {
    const host=list.get(id);
    const nodes=children.filter(Boolean);
    const original=host.parts.flatMap(o=>o.children);
    host.parts=original.filter(o=>!nodes.includes(o));
    add(childId,name,group,nodes,host.inPlan?layout.id:'',id);
  }
  split('tv',place.tv.children.slice(-3),'จอบนขาตั้ง','standScreen');
  split('pole',place.pole.children.filter(o=>o.isGroup),'กล้องบนเสา','poleCam');
  split('totem',place.totem.children.slice(3),'กล้องเสาระแนง','totemCam');
  split('slatF',[place.dcF],'กล้องผนังระแนง','slatCam');
  split('arch',place.gArch.children.slice(4),'โลโก้และไฟ REC','archLogo');
  const leaflets=place.brochure.children.slice(-9).filter((o,i)=>i%3===2);
  list.get('brochure').parts=place.brochure.children.filter(o=>!leaflets.includes(o));
  leaflets.forEach((o,i)=>add('leaflet'+i,'โบรชัวร์ '+(i+1),table,o,all,'brochure'));
  add('platform','พื้นยกบูธ',structure,meshes(/^Platform$/),layout.id);
  // catalogue-only furniture (furniture.js): not in any layout until the user adds one
  for(const f of assets.catalog||[]){
    add(f.id,f.name,f.group,f.object,'','',f.top);
    list.get(f.id).detail=f.detail;
    list.get(f.id).remake=f.remake;
    list.get(f.id).tags=f.tags||[];
  }
  for(const t of list.values()) t.stretch=stretchFor(t);
  return list;
}
