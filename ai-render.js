// Manual hand-over to an outside picture AI: save the view, copy the text, open the site. Nothing is sent from here.
import {$,download} from './projects.js';
export function setupAIRender({grab,name,toast}){
 const d=$('#manual'),p=$('#promptText'),note=$('#copyNote'),copy=$('#copyPrompt');
 $('#saveView').onclick=async()=>{const b=await grab();if(b){download(b,name()+'.png');toast('ดาวน์โหลดภาพแล้ว')}};
 copy.onclick=async()=>{
  note.hidden=false;
  try{await navigator.clipboard.writeText(p.value);note.textContent='คัดลอกแล้ว นำไปวางใน AI ได้เลย'}
  catch{p.focus();p.select();note.textContent='เบราว์เซอร์ไม่ให้คัดลอกอัตโนมัติ เลือกข้อความให้แล้ว กดคัดลอกเอง (Ctrl/⌘ + C หรือแตะค้าง)'}
 };
 return {open(){note.hidden=true;d.showModal()}}
}
