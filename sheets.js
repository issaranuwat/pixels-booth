import * as THREE from 'three';

const ink='#152f3a', teal='#007775', grey='#526775';
const mm=v=>Math.round(v*1000);
const number=v=>mm(v).toLocaleString('en-US');
const names={
  cart:'ท็อปโอ๊กอ่อนหนา 30 • ตัวตู้ขาวด้าน • ล้อซ่อนและไฟอุ่นใต้ท็อป',
  oldCtr:'BL-02 • ท็อปขาว ระแนงโอ๊ก ป้ายหน้าและไฟใต้ขอบ',
  bl01:'BL-01 • ผิวโอ๊ก บานขาว 4 บาน',
  platform:'พื้นยกหนา 40',
  laminate:'ลามิเนตลายไม้โอ๊กอ่อน',
  portal:'อะลูมิเนียมสีกราไฟต์ • เสา 80 × 80 • คานบนและ LED อุ่น',
  arch:'ซุ้มขาวด้าน ขอบเขียวอมฟ้า • มุมโค้ง R450 • ไฟใต้คาน',
  header:'ตัวอักษรดำลอย 25 • แสงอุ่นด้านหลัง จุดสีเขียวอมฟ้า',
  logoF:'โลโก้ไดคัทพ่นขาว • ไฟออกหลัง',
  panel:'แผงสีกราไฟต์',
  panelLight:'ไฟซ่อน LED 24 V • 3000 K',
  cove:'ไฟอุ่นส่องผนังและไฟขอบพื้น • แยกแนวเดินสาย',
  videoFrame:'กรอบไฟ LED สีเขียวอมฟ้า',
  tv:'ฐานล้อเบรก 75 • เสาโลหะ',
  brochure:'โครงสีกราไฟต์ • ช่องอะคริลิกใส A4',
  tablet:'แท็บเล็ตพร้อมขาตั้ง',
  nvr:'เครื่องบันทึก',
  skumacbook:'MacBook จำลอง 13 นิ้ว',
  gSpot:'สติกเกอร์พื้นกันลื่น Ø700',
  gCam:'กล้องจำลองแขวน',
  pole:'เสาขาว ฐานตู้ล้อเลื่อน'
};
function detail(i,layout){
  if(['back','side'].includes(i.type)) return 'ผนังหนา 80 • ผิว'+(globalThis.boothWallFinish||(layout.id==='F'?'กราไฟต์ด้าน':'ขาวด้าน'));
  if(i.detail) return i.detail;
  if(names[i.type]) return names[i.type];
  if(/กล้อง|PIXELS (D|PTZ|BULLET|NVR)/.test(i.name) && !/ชั้น|แท่น/.test(i.name)) return 'อุปกรณ์สาธิต';
  if(/จอ|ทีวี/.test(i.name)) return 'จอแสดงภาพระบบกล้อง';
  if(/ระแนง/.test(i.name)) return 'ผิวไม้โอ๊กอ่อน';
  if(/แท่นไฟ/.test(i.name)) return 'อะคริลิกใส • ไฟอุ่นใต้ฐาน';
  if(/^stand[0-9]$/.test(i.type)) return 'ผิวขาวด้าน + ท็อปไม้โอ๊ก 8 มม. • ร่องเงาฐาน 10 มม. • ป้ายกราไฟต์';
  if(/แท่น|ชั้นกล้อง/.test(i.name)) return 'ผิวขาวด้าน';
  if(/ป้าย|โลโก้|SMART HOME|LIVE DEMO/.test(i.name)) return 'ป้ายและกราฟิกแสดงสินค้า';
  if(/stool/.test(i.type)) return 'เก้าอี้พนักงาน • เบาะกลม Ø390';
  if(/palm/.test(i.type)) return 'ปาล์มประดับ • กระถางสีเทา Ø300';
  if(/leaflet/.test(i.type)) return 'โบรชัวร์สินค้า A4';
  if(i.type==='plant') return 'ไม้ประดับพร้อมกระถาง';
  if(i.type==='bin') return 'ถังขยะ 15 ลิตร';
  return i.group;
}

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
      camera.zoom=x===4?.76:1;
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
  const {layout,items}=context;
  // Nominal panel sizes exclude base trims, light sprites and graphic padding.
  const nominal={
    back:[2.8,.08,2.36],side:[.08,1.1,2.36],portal:[2.8,2.8,2.36],
    arch:[2.76,.24,2.36],oldCtr:[1.4,.55,.85],bl01:[2.1,.45,.8],
    platform:[2.8,2.8,.04],cart:[2.04,1.04,.92],panel:[1.24,.022,1.04],
    logoF:[2.1,.02,2.1*327/1915],slatF:[.04,1.1,2.36],
    videoFrame:[2.56,.008,.8],heroStand:[.2,.2,.2]
  };
  const rows=items.map((item,index)=>{
    const pose=[...item.pose];
    const [w,d,h]=nominal[item.type]||[item.w,item.d,item.h];
    if(item.type==='logoF') pose[3]+=(item.h-h)/2;
    if(item.type==='panel') pose[3]+=(item.h-h);
    return {...item,pose,w,d,h,code:String(index+1).padStart(2,'0')};
  });
  const byId=new Map(rows.map(i=>[i.id,i]));
  const main=rows.filter(i=>['เฟอร์นิเจอร์','โครงสร้าง'].includes(i.group)&&!['platform','laminate'].includes(i.type));
  const pages=[];
  const date=new Date().toLocaleString('th-TH',{dateStyle:'medium',timeStyle:'short'});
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
  const {W:BW,D:BD}=globalThis.boothSize||{W:3,D:3};
  const mm=v=>Math.round(v*1000).toLocaleString('en-US');
  function page(title){
    const canvas=document.createElement('canvas');
    canvas.width=3360; canvas.height=2376;
    pages.push(canvas);
    g=canvas.getContext('2d');g.scale(2,2);
    rect(0,0,1680,1188,'white');
    rect(50,42,8,69,teal);
    text('PIXELS   /   '+title,80,64,33,ink,600,1150);
    text('บูธ '+BW+' × '+BD+' ม.   •   ผังที่จัดไว้ ณ '+date+'   •   หน่วยมิลลิเมตร',80,103,18,grey);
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
  const height=Math.max(0,...rows.map(i=>i.pose[3]+i.h));
  const vx=(BW-3)/2, vz=(BD-3)/2;   // middle of the booth: views are centred on it
  const span=Math.max(3.35,BW+.35,BD+.35,2*(height-1.2)+.25,...rows.map(i=>2*Math.max(Math.abs(i.pose[0]-vx),Math.abs(i.pose[1]-vz))+.3));
  const [front,side,angle]=renderViews(context,span,vx,vz);
  const sections=Math.max(1,Math.ceil(main.length/15));
  for(let n=0;n<sections;n++){
    page('ผังพื้นและตำแหน่งติดตั้ง'+(sections>1?'  '+(n+1)+'/'+sections:''));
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
      g.fillRect(-i.w*k/2,-i.d*k/2,i.w*k,i.d*k);
      g.strokeRect(-i.w*k/2,-i.d*k/2,i.w*k,i.d*k);
      rect(-Math.min(12,i.w*k/3),i.d*k/2-3,Math.min(24,i.w*k*.66),4,color);
      g.restore();
    };
    rows.filter(i=>i.type==='platform').forEach(i=>draw(i,teal,'#ffffff50'));
    if(BW>3||BD>3){   // extended platform: one outline round the whole raised floor
      g.strokeStyle=teal;g.lineWidth=2;g.setLineDash([10,6]);
      g.strokeRect(cx-1.4*k,cy-1.4*k,(BW-.2)*k,(BD-.2)*k);g.setLineDash([]);
    }
    const ordered=[...main].sort((a,b)=>b.w*b.d-a.w*a.d);
    for(const i of ordered){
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
      [i.code,i.name,[i.w,i.d,i.h].map(number).join(' × ')].forEach((v,c)=>text(v,cols[c],y,17,c?ink:teal,500,[60,290,260][c]));
    });
    const platform=rows.find(i=>i.type==='platform');
    text(platform?'พื้นยก '+(BW>3||BD>3?mm(BW-.2)+' × '+mm(BD-.2):number(platform.w)+' × '+number(platform.d))+'   •   หนา '+number(platform.h):'แปลนนี้ไม่มีพื้นยกที่แสดงอยู่',940,946,21,teal,600);
    text(globalThis.boothWallNote||'ผนังและเฟรมสูง 2,360 + พื้นยก 40 = 2,400 มม. จากพื้นห้าง',940,993,18,ink,600,690);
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
  text('พื้นที่บูธ  '+mm(BW)+' × '+mm(BD)+' มม.  ('+(BW*BD)+' ตร.ม.)',878,930,25,ink,600);
  page('วัสดุและรายละเอียดงาน');
  g.drawImage(angle,32,185,820,820);
  text('ภาพสามมิติจากแปลนปัจจุบัน',430,1040,21,grey,500,600,'center');
  text('วัสดุและผิวงานหลัก',884,188,25,ink,600);
  const specs=[...new Map(rows.filter(i=>main.includes(i)||['platform','laminate','header','panelLight','cove','logoF'].includes(i.type)).map(i=>[detail(i,layout),i])).values()];
  specs.slice(0,13).forEach((i,j)=>{
    const y=245+j*60;
    text(i.name,885,y,18,teal,600,715);
    text(detail(i,layout),885,y+26,17,ink,400,718);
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
      [i.code,label,i.type==='laminate'?'2,780 × 2,780':i.type==='cove'?'ตามแนวผนังและพื้น':[i.w,i.d,i.h].map(number).join(' × '),detail(i,layout)].forEach((v,c)=>{
        text(v,columns[c],y,17,c?ink:teal,c===0?600:400,[76,335,310,754][c]);
      });
    });
    text('รหัสหลัง / คือชิ้นที่รองรับหรือยึดติด เช่น กล้อง / 02 หมายถึงกล้องที่วางบนชิ้นงานรหัส 02',50,1050,17,grey);
    text('ขนาดหลักตามสเปก ส่วนอื่นอิงกรอบโมเดลและฐานวาง ปัดถึงมิลลิเมตร • "สูง" คือความสูงของตัวชิ้นงาน ไม่รวมพื้นยก 40 มม.',50,1081,17,grey);
  }
  return pages;
}

export function setupExport(getContext){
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
  async function open(){
    const context=getContext();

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
      save.download='PIXELS-Booth-'+new Date().toISOString().replace(/[^0-9]/g,'').slice(0,14)+'.pdf';
      save.hidden=false;
      status.textContent='A3 แนวนอน · '+pages.length+' หน้า · '+context.items.length+' ชิ้นที่แสดง';
    } catch(error){
      console.error(error);
      status.textContent='สร้างแบบไม่สำเร็จ กรุณาปิดแล้วลองอีกครั้ง';
    }
  }
  document.querySelectorAll('.exportPlan').forEach(button=>{
    button.disabled=false;
    button.onclick=open;
  });
}
