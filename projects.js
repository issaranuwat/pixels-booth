import {READY,RANGE,records,presetOf} from './presets.js';
import {FLOORS,WALLS,SHAPES,RADIUS,parseSize} from './studio.js';
import {$,el,icon,ask,askText,notice} from './ui.js';
export {$};
export {mm} from './sizes.js';
export const BLANK='X';                       // the empty booth people start from ("สร้างบูธเอง")
export const layoutLabel=l=>l===BLANK?'ออกแบบเอง':'แบบ '+l;
export function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
try{localStorage.removeItem('pixels.ai.v1')}catch{}
const url=new URL(location.href), id=url.searchParams.get('project'), prefix='pixels.project.1.';
let temporary=url.searchParams.has('s'),failed=false,broken=false;
const validId=/^[a-zA-Z0-9_-]{1,100}$/;
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{fail();return null}};
function fail(){
 if(!failed)setTimeout(()=>document.dispatchEvent(new CustomEvent('savefail')));
 failed=true;
 const b=$('#backup');if(b)b.hidden=false;
}
function write(k,v){
 try{localStorage.setItem(k,JSON.stringify(v));return true}catch{fail();return false}
}
function check(ok){if(!ok)throw Error('รูปแบบข้อมูลไม่ถูกต้อง')}
function validate(p){
 check(p?.v===1&&/^[A-TX]$/.test(p.l)&&typeof p.l==='string'&&typeof p.name==='string'&&p.name.length<=100&&p.layouts?.[p.l]);
 for(const [l,{e,s}] of Object.entries(p.layouts)){
  check(/^[A-TX]$/.test(l)&&Array.isArray(e)&&e.length<=2000);
  if(s){
   check(typeof s==='object'&&!Array.isArray(s)&&Object.keys(s).every(k=>['wall','floor','shape','h','size','r','bw','sl','fit'].includes(k)));
   check(!s.size||parseSize(s.size).join('x')===s.size);
   check(s.h==null||Number.isFinite(s.h)&&s.h>=1.8&&s.h<=2.4);
   check(s.r==null||Number.isFinite(s.r)&&s.r>=RADIUS[0]&&s.r<=RADIUS[1]);
   for(const k of ['bw','sl'])check(s[k]==null||s[k]==='full'||Number.isFinite(s[k])&&s[k]>=.5&&s[k]<=16);
   check(s.fit==null||typeof s.fit==='object'&&Object.entries(s.fit).every(([i,v])=>validId.test(i)&&Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)));
   for(const [key,list] of [['floor',FLOORS],['wall',WALLS],['shape',SHAPES]])check(s[key]==null||list.some(([v])=>v===s[key]));
  }
  const parents=new Map();
  for(const r of e){
   check([r.id,r.type].every(v=>typeof v==='string'&&validId.test(v))&&!parents.has(r.id));
   check(Array.isArray(r.pose)&&r.pose.length===4&&r.pose.every(n=>Number.isFinite(n)&&Math.abs(n)<10000));
   check(r.b==null||Array.isArray(r.b)&&r.b.length===2&&r.b.every(Number.isFinite));
   for(const k of ['sx','sy','sz'])check(r[k]==null||Number.isFinite(r[k])&&r[k]>0&&r[k]<1000);
   for(const k of ['rx','rz'])check(r[k]==null||Number.isFinite(r[k]));
   for(const k of ['hidden','locked','wall','removed','follow'])check(r[k]==null||typeof r[k]==='boolean');
   for(const k of ['parent','gid','tint','removedBy'])check(r[k]==null||typeof r[k]==='string'&&/^[\w:#.-]{0,150}$/.test(r[k]));
   parents.set(r.id,r.parent)
  }
  for(let k of parents.keys()){const seen=new Set();while(k){check(!seen.has(k));seen.add(k);k=parents.get(k)}}
 }
 check(!p.costs||typeof p.costs==='object'&&!Array.isArray(p.costs)&&Object.values(p.costs).every(c=>c&&typeof c==='object'&&!Array.isArray(c)&&[undefined,'ใช้ซ้ำ','ทำใหม่','รอยืนยัน'].includes(c.source)&&['price','labor','transport','install','qty'].every(k=>c[k]==null||c[k]===''||Number.isFinite(c[k])&&c[k]>=0)&&['unit','stale'].every(k=>c[k]==null||typeof c[k]==='string'&&c[k].length<60)));
 check(!p.lump||typeof p.lump==='object'&&!Array.isArray(p.lump)&&Object.values(p.lump).every(n=>n==null||Number.isFinite(n)&&n>=0));
 p.costs??={};
 for(const key of ['limit','gap','rev'])check(p[key]==null||Number.isFinite(p[key])&&p[key]>0);
 return p
}
// one untouched copy of the saved positions, taken before the first automatic correction of old work
export function backupOnce(l){
 if(temporary)return;
 const k='pixels.backup.2026-12-22.'+(named?id:'default')+'.'+l;
 try{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify(project.layouts[l]?.e||[]))}catch{}
}
const empty=name=>({v:1,name,l:'A',layouts:{A:{e:[]}},costs:{}});
// works live in this browser only: a link to one that is not here falls back to the default work, and says so
const asked=!!id&&/^[a-f0-9-]{36}$/.test(id)&&!temporary, named=asked&&!!read(prefix+id);
if(asked&&!named)history.replaceState(null,'',location.pathname);
export const state={get temporary(){return temporary},get named(){return named},get failed(){return failed},missing:asked&&!named,key:named?id:''};
export let project=named&&read(prefix+id)||empty('งานเดิม');
if(!named&&!temporary){
 for(const l of READY){
   const e=read('pixels.studio.v2.'+l);
   project.layouts[l]={e:e||[],s:read('pixels.style.v1.'+l)};
   if(!e&&read('pixels.arrange.v1.'+l))project.layouts[l].legacy=true;
  }
 Object.assign(project,read(prefix+'default.meta')||{});
}
export function preview(data){
 if(!temporary)return;
 try{project=validate({v:data.v??1,l:data.l,name:'ตัวอย่างที่แชร์',layouts:{[data.l]:{e:data.e||[],s:data.s}},costs:{}})}
 catch{project=empty('ลิงก์เสีย');broken=true;notice('อ่านลิงก์นี้ไม่ได้','ลิงก์อาจถูกตัดตอนส่งต่อ ลองขอลิงก์ใหม่จากคนที่แชร์\nงานที่บันทึกในเครื่องนี้ยังอยู่ครบ')}
}
export function get(l,k){return k==='e'&&project.layouts[l]?.legacy&&!named&&!temporary?undefined:project.layouts[l]?.[k]}
export function save(l,k,v){
 (project.layouts[l]??={e:[]})[k]=v;
 if(k==='e')delete project.layouts[l].legacy;
 if(temporary)return true;
 project.updated=Date.now();if(named)return write(prefix+id,project);
 return write((k==='e'?'pixels.studio.v2.':'pixels.style.v1.')+l,v)
}
export function meta(){
 if(temporary)return;
 project.updated=Date.now();const {layouts,...m}=project;write(prefix+(named?id:'default.meta'),named?project:m)
}
export function activate(l){project.l=l;if(!temporary)meta()}

// ---- the works saved on this device ----
// open one: another work loads the page again, another layout of the same work just switches
let switchLayout=()=>{};
export function open(key,l,edit=false){
 if(!temporary&&key===state.key){switchLayout(l,edit);return}
 try{sessionStorage.setItem('pixels.entered','1')}catch{}
 location.assign(location.pathname+(key?'?project='+key:'')+(edit?(key?'&':'?')+'edit':'')+'#'+l.toLowerCase());
}
const uuid=()=>crypto.randomUUID?.()||[8,4,4,4,12].map(n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>(x%16).toString(16)).join('')).join('-');
// save a new work and open it; false if the data is wrong or the browser has no room
export function create(p,edit=false){
 try{validate(p)}catch{notice('เปิดข้อมูลนี้ไม่ได้','ไฟล์ไม่ใช่งานบูธ PIXELS เวอร์ชัน 1 หรือข้อมูลข้างในไม่ครบ');return false}
 p.updated=Date.now();const key=uuid();
 if(!write(prefix+key,p)){notice('บันทึกไม่ได้','เบราว์เซอร์นี้ไม่มีที่เก็บเหลือหรือปิดการบันทึกไว้ งานเดิมไม่ถูกแตะ\nกดปุ่มดาวน์โหลดสำรอง (JSON) ไว้ก่อนได้');return false}
 open(key,p.l,edit);return true
}
export const blank=(name,style)=>({v:1,name,l:BLANK,layouts:{[BLANK]:{e:[],s:style}},costs:{}});
export const fromLayout=(name,l)=>({v:1,name,l,layouts:{[l]:presetOf(l)?{e:records(l),s:{...presetOf(l).s}}:{e:[]}},costs:{}});
export function list(){
 const out=[];
 try{for(const k of Object.keys(localStorage))if(k.startsWith(prefix)&&!k.endsWith('.meta')){const p=read(k);if(p?.name)out.push({key:k.slice(prefix.length),name:p.name,l:p.l,updated:p.updated||0,size:p.layouts?.[p.l]?.s?.size||'3x3'})}}catch{fail()}
 return out.sort((a,b)=>b.updated-a.updated)
}
// what the visitor last worked on, for "ทำต่อ"
export function last(){
 const d=read(prefix+'default.meta'),n=list()[0];
 if(named)return {key:id,name:project.name,l:project.l,updated:project.updated};
 return n&&n.updated>(d?.updated||0)?n:d?.updated?{key:'',name:'',l:d.l||'A',updated:d.updated}:null
}
export const edited=l=>{const h=k=>{try{return localStorage.getItem(k)}catch{return null}};return !named&&!temporary?!!(h('pixels.studio.v2.'+l)||h('pixels.arrange.v1.'+l)||h('pixels.style.v1.'+l)):!!h('pixels.studio.v2.'+l)};
export const when=t=>t?new Date(t).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'';
const backup=()=>download(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),'PIXELS-'+project.name.replace(/[^\wก-๙ -]+/g,'').trim().replace(/ +/g,'-')+'-'+project.l+'.json');
export async function importFile(input){
 const file=input.files[0];input.value='';if(!file)return;
 let p;try{check(file.size<8000000);p=JSON.parse(await file.text())}catch{return notice('อ่านไฟล์ไม่ได้','ต้องเป็นไฟล์ .json ที่ส่งออกจากหน้านี้')}
 create(p)
}
// the list of saved works (start menu and "งานของฉัน" share it)
export function renderWorks(box){
 const works=list();box.replaceChildren(...works.map(w=>el('div',{class:'work'+(w.key===state.key&&!temporary?' now':'')},
  el('button',{class:'open',onclick(){box.closest('dialog')?.close();open(w.key,w.l)}},el('b',{text:w.name}),el('span',{text:layoutLabel(w.l)+' · '+w.size.replace('x',' × ')+' ม. · '+when(w.updated)})),
  el('button',{class:'x','aria-label':'ทำสำเนา '+w.name,title:'ทำสำเนา',onclick(){const p=read(prefix+w.key);if(p)create({...p,name:p.name.slice(0,90)+' สำเนา'})}},icon('copy',16)),
  el('button',{class:'x','aria-label':'ลบ '+w.name,title:'ลบ',async onclick(){
   if(!await ask('ลบงาน "'+w.name+'" ?','ลบออกจากเครื่องนี้ถาวร กู้คืนไม่ได้\nถ้าอยากเก็บไว้ ให้เปิดงานแล้วส่งออก JSON ก่อน','ลบถาวร',true))return;
   try{localStorage.removeItem(prefix+w.key)}catch{}
   if(w.key===state.key)location.assign(location.pathname);else renderWorks(box)}},icon('trash',16)))));
 if(!works.length)box.append(el('p',{class:'muted',text:'ยังไม่มีงานที่ตั้งชื่อไว้ในเครื่องนี้'}));
}
export function initProjects(onSwitch){
 switchLayout=onSwitch;
 $('#backup').onclick=backup;$('#backup').hidden=!failed;
 const d=$('#projects');
 const copy=async()=>{const name=await askText('บันทึกเป็นงานใหม่',{label:'ชื่องาน',value:temporary?'งานจากลิงก์ '+new Date().toLocaleDateString('th-TH',{day:'numeric',month:'short'}):project.name.slice(0,90)+' สำเนา',ok:'บันทึกสำเนา'});if(name)create({...project,name})};
 $('#projectB').onclick=()=>{
  $('#projectName').value=project.name;$('#projectName').disabled=temporary;
  $('#savedAt').textContent=temporary?'นี่คือตัวอย่างจากลิงก์ ยังไม่ถูกบันทึก':failed?'บันทึกไม่ได้ กดดาวน์โหลด JSON เก็บไว้ก่อน':'บันทึกอัตโนมัติในเบราว์เซอร์นี้แล้ว'+(project.updated?' · '+when(project.updated):'');
  $('#homeWork').hidden=!named&&!temporary;renderWorks($('#recent'));d.showModal()
 };
 $('#homeWork').onclick=()=>{d.close();open('',read(prefix+'default.meta')?.l||'A')};
 $('#projectName').onchange=e=>{project.name=e.target.value.trim().slice(0,100)||'บูธ PIXELS';e.target.value=project.name;meta();renderWorks($('#recent'))};
 $('#copyProject').onclick=copy;$('#jsonOut').onclick=backup;
 $('#jsonIn').onchange=e=>importFile(e.target);
 if(temporary){
  $('#previewBar').hidden=false;$('#keepWork').hidden=broken;
  $('#previewBar span').textContent=broken?'ลิงก์นี้เปิดไม่ได้':'กำลังดูตัวอย่างจากลิงก์ · ยังไม่บันทึก';
  $('#returnWork').onclick=()=>{const w=last();open(w?.key||'',w?.l||'A')};
  $('#keepWork').onclick=copy;
 }
}
