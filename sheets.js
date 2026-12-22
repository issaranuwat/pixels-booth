import {bentLine} from './bend.js';
import {dimensions,levels,sizeText,title,platformParts,booth,fmt} from './sizes.js';
import {material,PRICE,unitOf,qtyOf,sourceOf,amount,cell,baht,sumText,sum,sections} from './boq.js';
import {project,layoutLabel} from './projects.js';
import * as THREE from 'three';

const ink='#152f3a', teal='#007775', grey='#526775', amber='#9a5a00';
const number=fmt;
const detail=i=>material(i);

// A3 landscape. Raster pages retain Thai shaping on devices without Thai fonts.
function pdf(pages){
  const encoder=new TextEncoder();
  const chunks=[], offsets=[0];
  let length=0;
  function write(content){
    const bytes=typeof content==='string'?encoder.encode(content):content;
    chunks.push(bytes);
    length+=bytes.length;
  }
  function object(id,body,stream){
    offsets[id]=length;
    write(id+' 0 obj\n'+body);
    if(stream){write('\nstream\n');write(stream);write('\nendstream');}
    write('\nendobj\n');
  }
  write('%PDF-1.4\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,'<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  pages.forEach((canvas,index)=>{
    const id=3+index*3;
    const bytes=Uint8Array.from(atob(canvas.toDataURL('image/jpeg',.96).split(',')[1]),ch=>ch.charCodeAt(0));
    const draw=encoder.encode('q 1190.55 0 0 841.89 0 0 cm /Sheet Do Q');
    object(id,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 1190.55 841.89] /Resources << /XObject << /Sheet '+(id+1)+' 0 R >> >> /Contents '+(id+2)+' 0 R >>');
    object(id+1,'<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>',bytes);
    object(id+2,'<< /Length '+draw.length+' >>',draw);
  });
  const xref=length;
  write('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  offsets.slice(1).forEach(n=>write(String(n).padStart(10,'0')+' 00000 n \n'));
  write('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF');
  return new Blob(chunks,{type:'application/pdf'});
}

function renderViews({scene,renderer,hide},span,cx=0,cz=0){
  const previous=scene.background;
  const visibility=hide.map(o=>o.visible);
  const target=renderer.getRenderTarget();
  const rt=new THREE.WebGLRenderTarget(1500,1500,{samples:0,colorSpace:THREE.SRGBColorSpace});
  const clearColor=renderer.getClearColor(new THREE.Color());
  const alpha=renderer.getClearAlpha();
  const images=[];
  try {
    hide.forEach(o=>o.visible=false);
    scene.background=new THREE.Color(0xffffff);
    renderer.setRenderTarget(rt);
    const camera=new THREE.OrthographicCamera(-span/2,span/2,span/2,-span/2,.01,30);
    const far=Math.max(9,span+3);
    for(const [x,y,z] of [[0,1.2,far],[far,1.2,0],[4*far/9,4.5*far/9,6*far/9]]){
      camera.position.set(cx+x,y,cz+z);
      camera.lookAt(cx,1.2,cz);
      camera.zoom=x&&z?.76:1;
      camera.updateProjectionMatrix();
      renderer.setClearColor(0xffffff,1);
      renderer.clear(true,true,true);
      camera.updateMatrixWorld(true);
      renderer.render(scene,camera);
      const buffer=new Uint8Array(rt.width*rt.height*4);
      renderer.readRenderTargetPixels(rt,0,0,rt.width,rt.height,buffer);
      const canvas=document.createElement('canvas');
      canvas.width=canvas.height=rt.width;
      const g=canvas.getContext('2d');
      const pixels=g.createImageData(rt.width,rt.height);
      const stride=rt.width*4;
      for(let row=0;row<rt.height;row++) pixels.data.set(buffer.subarray(row*stride,(row+1)*stride),(rt.height-1-row)*stride);
      g.putImageData(pixels,0,0);
      images.push(canvas);
    }
    return images;
  } finally {
    renderer.setRenderTarget(target);
    renderer.setClearColor(clearColor,alpha);
    rt.dispose();
    scene.background=previous;
    hide.forEach((o,i)=>o.visible=visibility[i]);
  }
}

function sheets(context){
  const {layout,items}=context, B=booth();
  const rows=items.map((item,index)=>{
    const [w,d,h]=dimensions(item), [low,top]=levels(item);
    return {...item,name:title(item),size:sizeText(item),pose:[...item.pose],w,d,h,low,top,code:String(index+1).padStart(2,'0')};
  });
  const byId=new Map(rows.map(i=>[i.id,i]));
  const main=rows.filter(i=>(['เฟอร์นิเจอร์','โครงสร้าง'].includes(i.group)||i.copy&&!i.parent&&i.low<.06)&&!['platform','laminate','finish'].includes(i.type));
  const pages=[];
  const date=new Date().toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'}), rev='ฉบับที่ '+context.rev;
  let g;
  function text(value,x,y,size=18,color=ink,weight=400,width=1600,align='left'){
    g.fillStyle=color;
    g.font=weight+' '+size+'px "IBM Plex Sans Thai",Tahoma,sans-serif';
    g.textAlign=align;
    g.textBaseline='middle';
    g.fillText(String(value),x,y,width);
  }
  function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  // booth footprint (3 × 3 m unless the style panel made it bigger: it grows to +x / +z)
  const {W:BW,D:BD}=B;
  const mm=number;
  function page(title){
    const canvas=document.createElement('canvas');
    canvas.width=3360; canvas.height=2376;
    pages.push(canvas);
    g=canvas.getContext('2d');g.scale(2,2);
    rect(0,0,1680,1188,'white');
    rect(50,42,8,69,teal);
    text('PIXELS   /   '+title,80,64,33,ink,600,1150);
    text(context.title+'   •   พื้นที่เช่า '+BW+' × '+BD+' ม.   •   '+rev+'   •   '+date+'   •   หน่วยมิลลิเมตร',80,103,18,grey,400,1120);
    text('แบบประสานงานและขอราคา',1630,63,21,teal,600,420,'right');
    text('ผังบูธและรายการวัสดุ',1630,98,18,grey,400,420,'right');
    rect(50,132,1580,2,ink);
    rect(50,1114,1580,1,grey);
    text('ภาพประกอบไม่กำหนดมาตราส่วน • "สูง" ในตาราง = ความสูงของตัวชิ้นงาน • ของที่ตั้งบนพื้นยก บวก 40 มม. เมื่อวัดจากพื้นห้าง',50,1144,17,grey);
    text('PIXELS    /    '+String(pages.length).padStart(2,'0'),1630,1144,18,teal,600,300,'right');
  }
  function dim(x,y,length,label,vertical=false){
    g.save();g.translate(x,y);if(vertical)g.rotate(-Math.PI/2);
    rect(0,0,length,1,grey);
    for(const end of [0,length])rect(end,-7,1.5,15,grey);
    rect(length/2-53,-14,106,28,'white');
    text(label,length/2,0,18,ink,600,99,'center');g.restore();
  }
  const height=Math.max(B.h,...rows.map(i=>i.top));
  const vx=(BW-3)/2, vz=(BD-3)/2;   // middle of the booth: views are centred on it
  const span=Math.max(3.35,BW+.35,BD+.35,2*(height-1.2)+.25,...rows.map(i=>2*Math.max(Math.abs(i.pose[0]-vx),Math.abs(i.pose[1]-vz))+.3));
  const [front,side,angle]=renderViews(context,span,vx,vz);
  const wrap=(value,width,size,weight=400)=>{   // Thai has no spaces between words: break where the browser would
    g.font=weight+' '+size+'px "IBM Plex Sans Thai",Tahoma,sans-serif';
    const words=globalThis.Intl?.Segmenter?[...new Intl.Segmenter('th',{granularity:'word'}).segment(value)].map(x=>x.segment):[...value], out=[''];
    for(const w of words){ if(out.at(-1)&&g.measureText(out.at(-1)+w).width>width) out.push(w.trimStart()); else out[out.length-1]+=w; }
    return out;
  };
  const list=(values,x,y,width,size,limit,color=ink)=>{
    for(const v of values){ const lines=wrap(v,width-20,size); if(y+lines.length*(size+9)>limit) return y; rect(x,y-4,7,7,teal); for(const l of lines){text(l,x+20,y,size,color,400,width-20);y+=size+9;} y+=6; }
    return y;
  };
  // ---- first page: what this document is, the sizes, and what is still open ----
  page('สรุปแบบ');
  g.drawImage(angle,40,150,800,800);
  text('ภาพสามมิติจากแบบปัจจุบัน',440,965,18,grey,500,700,'center');
  text(context.name,880,185,30,ink,600,750);
  text(layoutLabel(layout.id)+(layout.id==='X'?'':' · '+layout.name)+'   •   '+rev,880,226,19,teal,600,750);
  const facts=[['พื้นที่เช่า',fmt(B.W)+' × '+fmt(B.D)+' มม.   ('+(+B.area.toFixed(2))+' ตร.ม.)'],['พื้นยก',fmt(B.w)+' × '+fmt(B.d)+' × '+fmt(B.h)+' มม.   ('+B.floorArea.toFixed(2)+' ตร.ม.)']];
  const slabs=platformParts(), hasFloor=rows.some(i=>i.type==='platform');
  if(!hasFloor) facts[1]=['พื้นยก','ไม่ได้แสดงในแบบนี้'];
  else if(slabs.length>1) for(const q of slabs) facts.push(['   '+q.name,fmt(q.w)+' × '+fmt(q.d)+' × '+fmt(q.h)+'   =   '+q.area.toFixed(2)+' ตร.ม.']);
  const W=globalThis.boothWalls, C=globalThis.boothCurve;
  // the walls really on the plan: one may have been deleted, hidden or copied
  const walls=rows.filter(i=>['back','side','curve'].includes(i.type)), wTop=Math.max(0,...walls.map(i=>levels(i)[1]));
  const lengths=type=>{ const m=new Map(); for(const i of walls) if(i.type===type){ const k=fmt(Math.max(...dimensions(i).slice(0,2))); m.set(k,(m.get(k)||0)+1); } return [...m].map(([k,n])=>k+(n>1?' × '+n+' แผ่น':'')).join(', '); };
  const wBack=lengths('back'), wSide=lengths('side'), designed=walls.some(i=>i.type==='curve')||(walls.length===2&&wBack&&wSide);
  if(W&&walls.length) facts.push(['ผนัง',(designed?'หลัง '+fmt(W.back)+(W.shape==='I'?'':' • ข้าง '+fmt(W.side)+(W.shape==='U'?' (สองข้าง)':'')):[wBack&&'หลัง '+wBack,wSide&&'ข้าง '+wSide].filter(Boolean).join(' • '))+' • หนา '+fmt(W.t)+(C&&designed?' • รัศมีมุม '+fmt(C.r):'')]);
  const wallNote=designed?globalThis.boothWallNote:walls.length?'ผนัง'+[wBack&&'หลังยาว '+wBack,wSide&&'ข้างยาว '+wSide].filter(Boolean).join(' ')+' ขอบบนสูง '+fmt(wTop)+' มม. จากพื้นห้าง':'แปลนนี้ไม่มีผนัง • ความสูงรวมไม่เกิน 2,400 มม. จากพื้นห้าง';
  facts.push(['จุดสูงสุดจากพื้นห้าง',fmt(height)+' มม.   (ค่าที่ตั้งไว้ของงานนี้ '+context.limit.toLocaleString('en-US')+')'],['จำนวนชิ้น',items.length+' ชิ้น   •   BOQ '+context.rows.length+' รายการ']);
  let fy=275; facts.forEach(([a,b],n)=>{ if(n%2===0)rect(878,fy-18,752,36,'#f0f5f5'); text(a,890,fy,17,grey,500,190); text(b,1090,fy,17,ink,500,530); fy+=36; });
  fy+=26; const iss=context.issues;
  text(iss.length?'จุดที่ต้องดูก่อนผลิต  '+iss.length+' จุด':'ผ่านทุกข้อที่ตรวจในแบบจำลองได้',880,fy,21,iss.length?amber:teal,600); fy+=34;
  const issueText=iss.map(i=>(i.level==='error'?'ต้องแก้: ':'ควรดู: ')+i.text), before=fy; fy=list(issueText,882,fy,740,16,760);
  if(iss.length&&fy-before<1) text('ดูรายการในหน้าเว็บ',902,fy,16);
  fy=Math.max(fy+16,before+40); text('ต้องยืนยันที่หน้างาน',880,fy,21,ink,600); fy=list(context.site,882,fy+34,740,16,1010);
  for(const w of context.ways) if(fy<1060){ text(w.name+(w.width<=60?' ไม่มีทางผ่าน':' แคบสุดประมาณ '+(Math.round(w.width/10)*10).toLocaleString('en-US')+' มม.'),882,fy+8,16,grey); fy+=27; }
  text('แบบนี้ใช้ประสานงานและขอราคา ไม่ใช่แบบผลิต ช่างต้องวัดหน้างานและยืนยันขนาดก่อนผลิตทุกครั้ง',50,1080,19,amber,600);
  const parts=Math.max(1,Math.ceil(main.length/15));
  for(let n=0;n<parts;n++){
    page('ผังพื้นและตำแหน่งติดตั้ง'+(parts>1?'  '+(n+1)+'/'+parts:''));
    // 732 px for the longer side: 3 m → 244 px per metre, as before
    const k=732/Math.max(BW,BD), pw=BW*k, pd=BD*k, cx=131+1.5*k, cy=272+1.5*k;
    const group=main.slice(n*15,n*15+15);
    dim(131,175,pw,mm(BW));
    dim(84,272+pd,pd,mm(BD),true);
    text('ด้านหลัง',131+pw/2,233,19,grey,500,200,'center');
    rect(131,272,pw,pd,'#eaf0f2');
    const step=Math.max(BW,BD)>6?5:1;   // keep the grid readable on big booths
    for(let j=0;j<=BW*10;j+=step) rect(131+j*k/10,272,1,pd,j%5?'#d9e3e6':'#acbdc2');
    for(let j=0;j<=BD*10;j+=step) rect(131,272+j*k/10,pw,1,j%5?'#d9e3e6':'#acbdc2');
    const draw=(i,color,fill)=>{
      const [x,z,a]=i.pose;
      g.save();g.translate(cx+x*k,cy+z*k);g.rotate(-a);
      g.fillStyle=fill;g.strokeStyle=color;g.lineWidth=2;
      if(i.path){g.beginPath();bentLine(i).forEach((q,n)=>g[n?'lineTo':'moveTo'](q[0]*k,q[1]*k));g.lineWidth=Math.max(4,i.d*k);g.stroke();g.restore();return;}   // a sign that follows a bent surface
      g.fillRect(-i.w*k/2,-i.d*k/2,i.w*k,i.d*k);
      g.strokeRect(-i.w*k/2,-i.d*k/2,i.w*k,i.d*k);
      rect(-Math.min(12,i.w*k/3),i.d*k/2-3,Math.min(24,i.w*k*.66),4,color);
      g.restore();
    };
    if(hasFloor){   // the raised floor; dashed lines where its extensions join the original piece
      g.fillStyle='#ffffff50';g.fillRect(cx-1.4*k,cy-1.4*k,B.w*k,B.d*k);
      g.strokeStyle=teal;g.lineWidth=2;g.strokeRect(cx-1.4*k,cy-1.4*k,B.w*k,B.d*k);
      g.setLineDash([10,6]);g.beginPath();
      if(BW>3){g.moveTo(cx+1.4*k,cy-1.4*k);g.lineTo(cx+1.4*k,cy+1.4*k);}
      if(BD>3){g.moveTo(cx-1.4*k,cy+1.4*k);g.lineTo(cx+(BW-1.6)*k,cy+1.4*k);}
      g.stroke();g.setLineDash([]);
    }
    const ordered=[...main].sort((a,b)=>b.w*b.d-a.w*a.d);
    for(const i of ordered){
      if(i.type==='curve'&&C){   // the real bent wall, at its real thickness, where it stands now
        const [x,z,a]=i.pose, xs=C.path.map(q=>q[0]), zs=C.path.map(q=>q[1]), mx=(Math.min(...xs)+Math.max(...xs))/2, mz=(Math.min(...zs)+Math.max(...zs))/2;
        g.save();g.translate(cx+x*k,cy+z*k);g.rotate(-a);g.beginPath();C.path.forEach((q,n)=>g[n?'lineTo':'moveTo']((q[0]-mx)*k*(i.sx||1),(q[1]-mz)*k*(i.sz||1)));
        g.lineJoin='round';g.strokeStyle=ink;g.lineWidth=C.t*k;g.stroke();g.strokeStyle='#abbac1';g.lineWidth=Math.max(1,C.t*k-4);g.stroke();g.restore();continue;
      }
      const open=['arch','portal'].includes(i.type);
      draw(i,open?'#a57d49':ink,open?'#00000000':i.group==='โครงสร้าง'?'#abbac1':'#ecdac2cc');
    }
    const placed=[];
    for(const i of group){
      let x=cx+i.pose[0]*k,y=cy+i.pose[1]*k;
      if(i.type==='portal') y+=i.d*k/2;
      const origin=y;
      while(placed.some(p=>Math.hypot(p.x-x,p.y-y)<36)) y+=origin>cy?-38:38;
      if(origin!==y)rect(x,origin,2,y-origin,teal);
      placed.push({x,y});
      g.fillStyle=teal;g.beginPath();g.arc(x,y,17,0,Math.PI*2);g.fill();
      text(i.code,x,y,16,'white',600,30,'center');
    }

    text('▲   ด้านหน้าบูธ / ทางเดินห้าง',131+pw/2,Math.min(1054,272+pd+50),22,teal,600,470,'center');
    text(step>1?'ช่องตาราง 500 × 500 มม.':'ช่องตาราง 100 × 100 มม.',131+pw/2,Math.min(1087,272+pd+83),17,grey,400,820,'center');
    text('รายการหลักในผังพื้น',940,184,23,ink,600);
    rect(939,217,690,45,ink);
    const cols=[955,1035,1350];
    ['รหัส','รายการ','กว้าง × ลึก × สูง'].forEach((s,i)=>text(s,cols[i],240,17,'white',500));
    group.forEach((i,j)=>{
      const y=285+j*43;
      if(j%2===0)rect(939,y-21,690,43,'#f0f5f5');
      [i.code,i.name,i.size].forEach((v,c)=>text(v,cols[c],y,17,c?ink:teal,500,[60,290,260][c]));
    });
    text(hasFloor?'พื้นยก '+fmt(B.w)+' × '+fmt(B.d)+'   •   หนา '+fmt(B.h):'แปลนนี้ไม่มีพื้นยกที่แสดงอยู่',940,946,21,teal,600);
    text(wallNote+(!designed&&(B.W>3||B.D>3)?' • บูธขยายเป็น '+B.W+' × '+B.D+' ม.':''),940,993,18,ink,600,690);
    text('ขีดที่ขอบชิ้นงานแสดงด้านหน้าอ้างอิงของโมเดล',940,1028,18,grey);
    text('กรอบสีน้ำตาลแสดงขอบเขตซุ้มหรือเฟรมด้านบน',940,1063,18,grey);
  }
  page('รูปด้านและภาพรวม');
  for(const [index,image] of [front,side].entries()){
    const x=50+index*810;
    text(index?'ด้านขวา':'ด้านหน้า',x,175,24,teal,600);
    g.drawImage(image,x+60,199,642,642);
    const floor=520+1.2*642/span;
    if(height>0)dim(x+32,floor,height*642/span,number(height),true);
    const len=index?BD:BW;
    // front view: x runs left→right from -1.5; side view (from +x): z runs right→left from -1.5
    dim(x+381-(index?BD-1.5-vz:1.5+vx)*642/span,854,len*642/span,mm(len));
  }
  text('ระดับสูงสุดจากพื้นห้าง  '+number(height)+' มม.',64,930,26,ink,600);
  text('พื้นที่เช่า  '+mm(BW)+' × '+mm(BD)+' มม.  ('+(+B.area.toFixed(2))+' ตร.ม.)',878,930,25,ink,600);
  page('วัสดุและรายละเอียดงาน');
  g.drawImage(angle,32,185,820,820);
  text('ภาพสามมิติจากแปลนปัจจุบัน',430,1040,21,grey,500,600,'center');
  text('วัสดุและผิวงานหลัก',884,188,25,ink,600);
  const specs=[...new Map(rows.filter(i=>main.includes(i)||['platform','laminate','finish','header','panelLight','cove','logoF'].includes(i.type)).map(i=>[detail(i),i])).values()];
  specs.slice(0,13).forEach((i,j)=>{
    const y=245+j*60;
    text(i.name,885,y,18,teal,600,715);
    text(detail(i),885,y+26,17,ink,400,718);
  });
  text('สีและผิวตามแบบจำลอง',885,1060,18,grey);
  const columns=[62,150,507,850];
  for(let start=0;start<rows.length;start+=16){
    page('รายการชิ้นงาน ขนาด และวัสดุ');
    text('รวม '+rows.length+' ชิ้นที่แสดงในฉาก   •   แต่ละรหัสแทน 1 ชิ้น   •   ดูรหัสฐานเพื่อจับคู่ชิ้นงานกับโต๊ะหรือผนังที่ติดตั้ง',50,169,19,grey);
    rect(50,205,1580,50,ink);
    ['รหัส','ชิ้นงาน / รหัสฐาน','กว้าง × ลึก × สูง','วัสดุและรายละเอียด'].forEach((v,c)=>text(v,columns[c],230,17,'white',500));
    rows.slice(start,start+16).forEach((i,j)=>{
      const y=280+j*48;
      if(j%2===0)rect(50,y-24,1580,48,'#edf4f4');

      const host=byId.get(i.parent);
      const label=i.name+(host?'  /  '+host.code:'');
      [i.code,label,i.size,detail(i)].forEach((v,c)=>{
        text(v,columns[c],y,17,c?ink:teal,c===0?600:400,[76,335,310,754][c]);
      });
    });
    text('รหัสหลัง / คือชิ้นที่รองรับหรือยึดติด เช่น กล้อง / 02 หมายถึงกล้องที่วางบนชิ้นงานรหัส 02',50,1050,17,grey);
    text('ขนาดหลักตามสเปก ส่วนอื่นอิงกรอบโมเดลและฐานวาง ปัดถึงมิลลิเมตร • "สูง" คือความสูงของตัวชิ้นงาน ไม่รวมพื้นยก 40 มม.',50,1081,17,grey);
  }
  // ---- BOQ ----
  const boq=context.options.boq?context.rows:[], prices=context.options.prices;
  for(let start=0;start<boq.length;start+=18){
    page('BOQ · ปริมาณ'+(prices?'และราคา (บาท)':'')+(boq.length>18?'  '+(start/18+1)+'/'+Math.ceil(boq.length/18):''));
    const heads=['ที่','รายการ','ขนาด กว้าง × ลึก × สูง (มม.)','ใช้ซ้ำ/ทำใหม่','จำนวน','หน่วย',...(prices?[...PRICE.map(q=>q[1]),'รวม']:['วัสดุและรายละเอียด'])];
    const xs=prices?[56,96,440,690,800,872,945,1072,1195,1318,1440,1625]:[56,96,520,790,910,985,1065,1625];
    const line=(row,y,head)=>row.forEach((v,j)=>text(v,xs[j],y,16,head?'white':j&&!/^รอ/.test(v)?ink:j?amber:teal,head||j===1?500:400,xs[j+1]-xs[j]-10));
    rect(50,162,1580,42,ink); line(heads,183,true);
    boq.slice(start,start+18).forEach((r,n)=>{ const y=230+n*43; if(n%2===0)rect(50,y-22,1580,43,'#edf4f4');
      line([String(start+n+1),r.name,r.size,sourceOf(r),qtyOf(r).toLocaleString('en-US'),unitOf(r),...(prices?[...PRICE.map(([key])=>cell(r,key)),amount(r).total==null?'รอราคา':baht(amount(r).total)]:[r.material])],y);
      if(prices&&r.cost.stale) text('ราคาจากขนาดเดิม รอยืนยัน',96,y+17,12,amber,400,330); });
    if(start+18>=boq.length){
      const S=sum(boq), lumps=PRICE.filter(([key])=>project.lump?.[key]!=null).map(([key,label])=>label.replace('/หน่วย','')+' เหมา '+baht(project.lump[key]));
      if(prices) text(sumText(boq)+(lumps.length?'   •   '+lumps.join(' • '):''),56,1040,21,S.missing?amber:teal,600,1560);
      else text('ฉบับนี้ไม่แสดงราคา   •   '+boq.length+' รายการ',56,1040,20,teal,600);
    }
    text('ราคาเป็นตัวเลขที่ผู้ใช้กรอกเอง ช่องที่ยังไม่มีราคาแสดงเป็น “รอราคา”   •   ตรวจหน้างานก่อนผลิต',56,1080,17,grey);
  }
  return pages;
}

export function setupExport(){
  const dialog=document.querySelector('#printDialog');
  const preview=dialog.querySelector('section');
  const status=dialog.querySelector('output');
  const save=dialog.querySelector('a');
  let url;
  dialog.onclose=()=>{
    if(url) URL.revokeObjectURL(url);
    preview.replaceChildren();
    save.removeAttribute('href');
  };
  dialog.querySelector('button').onclick=()=>dialog.close();
  async function open(context){
    dialog.showModal();
    status.textContent='กำลังจัดหน้าเอกสาร…';
    save.hidden=true;
    try {
      await document.fonts.ready;
      if(!dialog.open) return;
      const pages=sheets(context);
      preview.replaceChildren(...pages);
      preview.scrollTop=0;
      requestAnimationFrame(()=>{preview.scrollTop=0;});
      url=URL.createObjectURL(pdf(pages));
      save.href=url;
      save.download='PIXELS-Booth-'+layoutLabel(context.layout.id).replace(/ /g,'-')+'-'+context.name.replace(/[^\wก-๙]+/g,'-').slice(0,40)+'-ฉบับ'+context.rev+'.pdf';
      save.hidden=false;
      status.textContent='A3 แนวนอน · '+pages.length+' หน้า · '+context.items.length+' ชิ้นที่แสดง';
    } catch(error){
      console.error(error);
      status.textContent='สร้างแบบไม่สำเร็จ กรุณาปิดแล้วลองอีกครั้ง';
    }
  }
  return {open};
}
