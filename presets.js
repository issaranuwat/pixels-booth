// Ready-made 3 × 3 m booths from H on: a style plus a list of library pieces, opened like any other layout and just as editable.
// pose = [x, z of the piece's middle, angle, height of its lowest point] in metres; the raised floor's top is 0.04.
// A saved layout with no pieces means "as designed", so "คืนผังตามแบบ" and new works start from the list here.
const P = Math.PI / 2, F = 0.04;
function set(rows) {
  const n = {}, ids = [];
  return rows.map(([type, x, z, a = 0, y = F, more = {}], k) => {
    n[type] = (n[type] || 0) + 1; ids[k] = `copy_${type}_${n[type]}`;
    const {on, ...rest} = more;   // `on`: row number of the piece this one stands on or hangs from, or 'back' / 'side'
    return {id: ids[k], type, pose: [x, z, a, y], parent: typeof on === 'number' ? ids[on] : on || '', removed: false, ...rest};
  });
}
const edge = [['cat_edgeLight', 0, 1.385], ['cat_edgeLight', -1.385, 0, P], ['cat_edgeLight', 1.385, 0, P]];
const walled = [edge[0], ['cat_edgeLight', -1.385, 0.06, P, F, {sx: 0.97}], ['cat_edgeLight', 1.385, 0.06, P, F, {sx: 0.97}]];   // stop short of the back wall
const TOP = F + 0.95, PLINTH = F + 0.972;   // counter top, camera plinth top
const COUNTER = 'เคาน์เตอร์ครีบโค้ง 1,560 ท็อปไม้โอ๊ก', EDGE = 'ไฟเส้นขอบพื้นยก 3 ด้าน', PLINTHS = 'แท่นโชว์กล้องวงไฟ 2 แท่น';

export const PRESETS = [
  {id: 'H', key: 'h', name: 'เลนส์ยักษ์ · THE LENS', sub: 'ผนังเลนส์กล้องกว้าง 2.2 ม. มีจอสดอยู่กลางเลนส์ มองเห็นจากไกล · คานมุมโค้งมีไฟและป้ายหน้าบูธ เคาน์เตอร์ครีบโค้ง กล้องจริงบนแท่นวงไฟ',
    reuse: [], fresh: ['ผนังเลนส์วงแหวนไม้อัด CNC 3 ชั้น + ไฟ LED + จอ 65"', 'โครงคานมุมโค้ง 2,740 × 2,740 + ป้ายโลโก้หน้าบูธ', 'เคาน์เตอร์ครีบโค้ง 1,560 ท็อปไม้โอ๊ก', 'แท่นโชว์กล้องวงไฟ 2 แท่น', 'ไฟเส้นขอบพื้นยก 3 ด้าน'],
    preset: {s: {floor: 'concrete', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_lensWall', 0, -1.22], ['cat_ringCanopy', 0, 0.026], ['cat_flutedCounter', 0.42, 0.68],
      ['cat_camPlinth', -1.08, -0.42], ['cat_camPlinth', 1.14, -0.42], ['skuptz2020', -1.08, -0.42, 0.45, PLINTH, {on: 3}], ['skusolar4g', 1.14, -0.42, -0.45, PLINTH, {on: 4}],
      ['cat_mascotSmall', 1.0, 0.68, -0.15, TOP, {on: 2}], ['skudv02', 0.18, 0.72, 0, TOP, {on: 2}], ['skud5', 0.44, 0.72, 0, TOP, {on: 2}],
      ['cat_domeCase', 0.72, 0.70, 0, TOP, {on: 2}], ['skud2', 0.72, 0.70, 0, TOP + 0.022, {on: 10}], ['cat_phoneStand', -0.1, 0.74, 0, TOP, {on: 2}],
      ['stool1', 0.40, 0.06, 0.1], ['brochure', 1.2, 0.12, P], ['cat_fireExt', -1.18, -0.82], ['bin', 1.2, -0.84], ...edge])}},
  {id: 'I', key: 'i', name: 'บ้านจำลอง · SMART HOME', sub: 'หน้าบ้านจำลองติดกล้องจริงให้เห็นตำแหน่งใช้งาน ภาพขึ้นจอข้างบ้านทันที · โต๊ะทดลองแอปกับมือถือ 3 เครื่อง',
    reuse: ['ทีวี 55" 1 เครื่อง'], fresh: ['หน้าบ้านจำลองหลังคาจั่ว 1,500 × 2,315', 'ผนังหลังสูง 2.4 ม.', 'โต๊ะทดลองแอป 1,400 + แท่นมือถือ 3 จุด', 'เคาน์เตอร์ครีบโค้ง 1,560 ท็อปไม้โอ๊ก', 'ไฟเส้นขอบพื้นยก 3 ด้าน'],
    preset: {s: {floor: 'oak', wall: 'white', shape: 'I', h: 2.4, size: '3x3'}, e: set([
      ['cat_gableHouse', -0.63, -0.96], ['cat_appBar', 1.12, -0.25, -P], ['cat_flutedCounter', -0.58, 0.98],
      ['skubullet', -1.21, -0.85, 0, 1.46, {on: 0, wall: true}], ['skuptz2020', -0.79, -0.842, 0, 1.82, {on: 0, wall: true}], ['skusolar4g', -0.19, -0.885, 0, 1.54, {on: 0, wall: true}],
      ['liveTV', 0.765, -1.28, 0, 1.2, {on: 'back', wall: true}], ['header', 0.765, -1.291, 0, 2.06, {on: 'back', wall: true, sx: 0.72, sy: 0.72}],
      ['skudome', 1.24, -0.67, -P, F + 0.98, {on: 1}], ['skud5', 1.24, -0.25, -P, F + 0.98, {on: 1}], ['skudv02', 1.24, 0.17, -P, F + 0.98, {on: 1}],
      ['cat_mascotSmall', -1.08, 0.98, 0.2, TOP, {on: 2}], ['tablet', -0.58, 1.0, 0, TOP, {on: 2}], ['cat_specStand', -0.16, 1.02, 0, TOP, {on: 2}],
      ['stool1', -0.58, 0.34, 0.1], ['brochure', 1.2, 0.98], ['cat_snakePlant', 0.36, -1.12], ['cat_fireExt', 1.2, -1.14], ['bin', -1.2, 0.42], ...walled])}},
  {id: 'J', key: 'j', name: 'คลื่นไม้ · WOOD WAVE', sub: 'ผนังครีบไม้โอ๊กเป็นลอนคลื่นเต็มด้านหลัง ช่องโชว์กล้องมีไฟทุกช่อง · กล้องจำลองสูง 1 ม. ให้ถ่ายรูปหน้าบูธ โทนไม้ ขาว หินขัด',
    reuse: [], fresh: ['ผนังครีบไม้ CNC 2,660 × 2,340 + ไฟซ่อน', 'ผนังตัว L สูง 2.4 ม.', 'ผนังช่องโชว์กล้อง 4 × 3 ช่อง + ไฟซ่อน', 'กล้อง DV02 จำลองขยายสูง 1 ม. (โฟม + ไฟเบอร์กลาส)', 'เคาน์เตอร์ครีบโค้ง 1,560 ท็อปไม้โอ๊ก', 'กล่องไฟโลโก้ 1,200 × 400'],
    preset: {s: {floor: 'terrazzo', wall: 'white', shape: 'L', h: 2.4, size: '3x3', sl: 2.02}, e: set([
      ['cat_ribWave', 0.035, -1.18, 0, F, {sx: 1.108}], ['cat_nicheWall', -1.18, -0.21, P], ['cat_flutedCounter', 0.60, 0.15], ['cat_giantCam', 1.06, 1.06, -0.2],
      ['cat_lightboxLogo', 0.42, -1.02, 0, 1.62, {on: 0, wall: true}],
      ...[['skud5', 0, 0], ['skuptzwall', 1, 0], ['skudv02', 2, 0], ['skudome', 3, 0], ['skud2', 0, 1], ['skubullet', 1, 1], ['skusolar4g', 2, 1], ['skunvr', 3, 1], ['skudome', 0, 2], ['skud5', 2, 2]]
        .map(([t, c, r]) => [t, -1.16, -0.21 + 0.604 - c * 0.4025, P, F + 0.83 + r * 0.41, {on: 1}]),
      ['cat_mascotSmall', 0.08, 0.15, 0.1, TOP, {on: 2}], ['tablet', 0.62, 0.17, 0, TOP, {on: 2}], ['skuptz2020', 1.08, 0.15, -0.2, TOP, {on: 2}],
      ['stool1', 0.60, -0.46, 0.1], ['brochure', -1.2, 0.86], ['cat_snakePlant', 1.2, -0.86], ['cat_fireExt', 1.2, -0.46], ['bin', 0.84, -0.88], walled[0], walled[2]])}},
  {id: 'K', key: 'k', name: 'อุโมงค์แสง · LIGHT TUNNEL', sub: 'เฟรมมุมโค้ง 3 ชั้นมีไฟเส้น เดินลอดเข้าไปหาจอใหญ่ · กล่องมืดให้ลองดูภาพกลางคืนด้วยตัวเอง ป้ายไฟวิ่งเหนือทางเข้า กล่องไฟผ้าเปลี่ยนภาพได้',
    reuse: [], fresh: ['อุโมงค์เฟรม 3 ชั้น 2,760 × 1,550 × 2,330 + ไฟ LED', 'กล่องไฟผ้า 1,000 × 2,300 จำนวน 2 ชุด', 'กล่องทดสอบภาพกลางคืน + จอ 24"', 'ตู้จอแนวตั้ง 55"', 'ป้ายไฟวิ่ง LED 1,620', 'เคาน์เตอร์ครีบโค้ง 1,560 ท็อปไม้โอ๊ก'],
    preset: {s: {floor: 'carpet', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_portalNest', 0, 0.55], ['cat_segLight', -0.895, -1.19], ['cat_segLight', 0.895, -1.19], ['cat_signTotem', 0, -1.17], ['cat_flutedCounter', 0.39, 0.24], ['cat_nightBox', -0.98, -0.62, 0.2],
      ['cat_tickerBar', 0, 1.352, 0, 2.13, {on: 0, wall: true}], ['cat_camPlinth', 1.08, 1.0], ['skuptz2020', 1.08, 1.0, -0.2, PLINTH, {on: 7}],
      ['cat_mascotSmall', -0.15, 0.24, 0.1, TOP, {on: 4}], ['skudv02', 0.17, 0.28, 0, TOP, {on: 4}], ['skud5', 0.44, 0.28, 0, TOP, {on: 4}], ['skusolar4g', 0.74, 0.26, 0, TOP, {on: 4}],
      ['stool1', 0.39, -0.36, 0.1], ['brochure', 1.2, -0.42, P], ['cat_fireExt', 1.2, -0.8], ['bin', 0.86, -0.8], ...edge.slice(0, 1)])}},
  {id: 'L', key: 'l', name: 'แกลเลอรีซุ้มโค้ง · THE GALLERY', sub: 'ผนังขาวเจาะซุ้มโค้ง 3 ช่อง มีไฟรอบซุ้ม โชว์กล้องเหมือนงานศิลปะ · กล่องไฟผ้าด้านข้าง พื้นหินขัด ของน้อย ดูแพง',
    reuse: [], fresh: ['ผนังซุ้มโค้งโชว์กล้อง 2,400 × 2,320 + ไฟซ่อน', 'กล่องไฟผ้า 1,000 × 2,300', 'แท่นโชว์กล้องวงไฟ + ครอบอะคริลิก', COUNTER, EDGE],
    preset: {s: {floor: 'terrazzo', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_archAlcove', 0, -1.21], ['cat_segLight', -1.19, -0.22, P], ['cat_flutedCounter', 0.60, 0.95], ['cat_camPlinth', -1.2, 1.16], ['cat_domeCase', -1.2, 1.16, 0, PLINTH, {on: 3}], ['skud5', -1.2, 1.16, 0.2, PLINTH + 0.022, {on: 4}],
      ['skuptz2020', -0.87, -1.2, 0.2, F + 0.9, {on: 0}], ['skudome', -0.62, -1.18, 0, F + 0.9, {on: 0}], ['skusolar4g', -0.11, -1.2, 0, F + 0.9, {on: 0}], ['skudv02', 0.13, -1.18, 0, F + 0.9, {on: 0}], ['skuptzwall', 0.64, -1.2, 0, F + 0.9, {on: 0}], ['skud2', 0.89, -1.18, 0, F + 0.9, {on: 0}],
      ['cat_mascotSmall', 0.06, 0.95, 0.15, TOP, {on: 2}], ['tablet', 0.62, 0.97, 0, TOP, {on: 2}], ['cat_specStand', 1.08, 0.98, -0.1, TOP, {on: 2}],
      ['stool1', 0.60, 0.33, 0.1], ['brochure', 1.2, 0.1, P], ['cat_fireExt', 1.2, -0.32], ['bin', 1.2, -0.72], ...edge])}},
  {id: 'M', key: 'm', name: 'เสาจอรอบทิศ · THE ISLAND', sub: 'ไม่มีผนัง เห็นได้ทั้ง 4 ด้าน · เสากราไฟต์มีจอแนวตั้งทุกด้าน ชั้นไม้รอบเสาวางกล้องให้จับลอง วงไฟใหญ่ลอยอยู่บนหัวเสา',
    reuse: [], fresh: ['เสาจอ 4 ด้าน 660 × 660 × 2,200 + จอแนวตั้ง 43" 4 จอ', 'ชั้นไม้โอ๊กรอบเสา 1,040', 'วงไฟครอบหัวเสา Ø1,640', COUNTER, EDGE],
    preset: {s: {floor: 'concrete', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_quadTower', 0, -0.59], ['cat_crownRing', 0, -0.59, 0, F + 2.2, {on: 0, sx: 0.86, sz: 0.86}], ['cat_flutedCounter', 0, 1.06],
      ['skuptz2020', -0.24, -0.165, 0, F + 0.935, {on: 0}], ['skudome', 0.05, -0.16, 0, F + 0.935, {on: 0}], ['skud5', 0.28, -0.165, 0, F + 0.935, {on: 0}],
      ['skudv02', 0.43, -0.42, P, F + 0.935, {on: 0}], ['skud2', 0.43, -0.76, P, F + 0.935, {on: 0}], ['skusolar4g', -0.425, -0.42, -P, F + 0.935, {on: 0}], ['skuptzwall', -0.42, -0.78, -P, F + 0.935, {on: 0}],
      ['cat_mascotSmall', -0.58, 1.06, 0.15, TOP, {on: 2}], ['tablet', 0.02, 1.08, 0, TOP, {on: 2}], ['cat_specStand', 0.5, 1.09, -0.1, TOP, {on: 2}],
      ['stool1', 0.12, 0.40, 0.1], ['brochure', 1.2, 0.86, P], ['cat_fireExt', 1.2, -1.18], ['bin', -1.2, -1.2], ...edge])}},
  {id: 'N', key: 'n', name: 'เมืองจำลอง · MINI TOWN', sub: 'โต๊ะเมืองย่อส่วนมีบ้าน ร้าน ถนน และเสากล้องพร้อมลำแสงบอกมุมมอง ลูกค้าชี้ได้ว่าบ้านตัวเองควรติดตรงไหน · ทีวีกับกล้องจริงบนผนังด้านหลัง',
    reuse: ['ทีวี 55" 1 เครื่อง'], fresh: ['โต๊ะเมืองจำลอง 1,400 × 900 + ไฟลำแสงกล้อง 3 จุด', 'ผนังหลังสูง 2.4 ม.', 'โลโก้ไดคัท 1,200 บนผนัง', COUNTER, EDGE],
    preset: {s: {floor: 'oak', wall: 'white', shape: 'I', h: 2.4, size: '3x3'}, e: set([
      ['cat_townTable', -0.66, 0.84], ['cat_flutedCounter', 0.60, -0.15],
      ['liveTV', -0.70, -1.28, 0, 1.1, {on: 'back', wall: true}], ['header', 0.62, -1.291, 0, 1.86, {on: 'back', wall: true, sx: 0.8, sy: 0.8}],
      ['skubullet', -1.16, -1.2, 0, 1.97, {on: 'back', wall: true}], ['skuptzwall', -0.70, -1.198, 0, 1.95, {on: 'back', wall: true}], ['skusolar4g', -0.24, -1.2355, 0, 1.93, {on: 'back', wall: true}],
      ['cat_mascotSmall', 0.06, -0.15, 0.15, TOP, {on: 1}], ['skudv02', 0.36, -0.11, 0, TOP, {on: 1}], ['skud5', 0.60, -0.11, 0, TOP, {on: 1}], ['skudome', 0.84, -0.11, 0, TOP, {on: 1}], ['cat_specStand', 1.12, -0.12, -0.1, TOP, {on: 1}],
      ['stool1', 0.62, -0.80, 0.1], ['brochure', 1.2, 0.72, P], ['cat_fireExt', -1.18, -1.1], ['bin', -0.36, -1.14], ...walled])}},
  {id: 'O', key: 'o', name: 'ห้องควบคุม · COMMAND CENTER', sub: 'กำแพงจอ 55" 4 จอเต็มด้านหลังเหมือนห้องควบคุมจริง · ลูกค้าจับจอยสติ๊กหมุนกล้อง PTZ ที่ตั้งอยู่หน้าบูธ แล้วเห็นภาพขึ้นจอใหญ่ทันที',
    reuse: [], fresh: ['โครงผนังกราไฟต์ 2,620 × 2,320 + จอ 55" ขอบบาง 4 จอ', 'โต๊ะคุมกล้อง PTZ 1,640 + จอยสติ๊ก 2 ชุด', PLINTHS, EDGE],
    preset: {s: {floor: 'carpet', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_videoWall4', 0, -1.25], ['cat_controlDesk', 0, 0.40], ['cat_camPlinth', -1.17, 1.14], ['cat_camPlinth', 1.17, 1.14], ['skuptz2020', -1.17, 1.14, 0.3, PLINTH, {on: 2}], ['skuptzwall', 1.17, 1.14, -0.3, PLINTH, {on: 3}],
      ['cat_mascotSmall', -0.62, 0.20, 0.1, F + 1.06, {on: 1}], ['skudome', 0.42, 0.20, 0, F + 1.06, {on: 1}], ['skudv02', 0.64, 0.20, 0, F + 1.06, {on: 1}],
      ['stool1', 0.30, -0.34, 0.1], ['brochure', 1.2, 0.36, P], ['cat_fireExt', 1.2, -0.74], ['bin', 1.2, -0.42], ...edge])}},
  {id: 'P', key: 'p', name: 'โค้งเดียวจบ · THE ARC', sub: 'ผนังโค้งไม้ระแนงโอบบูธทั้งหลัง กลางเป็นจอกับโลโก้ · เคาน์เตอร์โค้งรับกัน เส้นสายเดียวทั้งบูธ พื้นขาว ดูสะอาดและแพง',
    reuse: ['ทีวี 55" 1 เครื่อง'], fresh: ['ผนังโค้งรัศมี 1,900 กว้าง 2,650 + ระแนงโอ๊ก + ไฟซ่อน', 'เคาน์เตอร์โค้ง 1,650', PLINTHS, EDGE],
    preset: {s: {floor: 'white', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_arcWall', 0, -1.1], ['cat_curvedCounter', -0.50, 0.72], ['cat_camPlinth', -1.12, -0.5], ['cat_camPlinth', 1.12, -0.5], ['skuptz2020', -1.12, -0.5, 0.45, PLINTH, {on: 2}], ['skusolar4g', 1.12, -0.5, -0.45, PLINTH, {on: 3}],
      ['cat_mascotSmall', -1.06, 0.80, 0.25, TOP, {on: 1}], ['skudv02', -0.72, 0.68, 0, TOP, {on: 1}], ['skud5', -0.48, 0.66, 0, TOP, {on: 1}], ['skudome', -0.24, 0.68, 0, TOP, {on: 1}], ['cat_phoneStand', 0.06, 0.82, -0.15, TOP, {on: 1}],
      ['large', -0.50, 0.80, 0, 0.55, {on: 1, wall: true, sx: 0.55, sy: 0.55}],
      ['stool1', -0.50, 0.04, 0.1], ['brochure', -1.2, 0.12, -P], ['cat_fireExt', 1.2, -0.12], ['bin', -1.2, -0.17], ...edge])}},
  {id: 'Q', key: 'q', name: 'สวนโซลาร์ · SOLAR GARDEN', sub: 'ศาลาไม้หลังคาโซลาร์กับผนังต้นไม้ด้านหลัง ขายกล้อง Solar 4G ที่ติดเสาไว้ให้ดูจริง · ต้นไม้อยู่หลังสุด หน้าบูธโล่ง',
    reuse: [], fresh: ['ศาลาไม้โอ๊ก 2,720 × 1,530 + แผงโซลาร์ตัวโชว์ 2 แผง', 'ผนังต้นไม้ (เทียม) 2 แผง', 'ตู้จอแนวตั้ง 55"', COUNTER, 'แท่นโชว์กล้องวงไฟ', EDGE],
    preset: {s: {floor: 'oak', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_solarCanopy', 0, -0.5], ['cat_greenWall', -0.6, -1.12, 0, F, {sy: 0.88}], ['cat_greenWall', 0.6, -1.12, 0, F, {sy: 0.88}], ['cat_flutedCounter', 0.60, 0.90], ['cat_camPlinth', -1.2, 1.16],
      ['cat_signTotem', 0, -0.74], ['skusolar4g', -1.29, 0.25, 0, 1.55, {on: 0, wall: true}], ['skusolar4g', 1.29, 0.25, 0, 1.55, {on: 0, wall: true}], ['skuptz2020', -1.2, 1.16, 0.3, PLINTH, {on: 4}],
      ['cat_mascotSmall', 0.06, 0.90, 0.15, TOP, {on: 3}], ['skubullet', 0.36, 0.92, 0, TOP, {on: 3}], ['skudv02', 0.60, 0.94, 0, TOP, {on: 3}], ['skud2', 0.82, 0.94, 0, TOP, {on: 3}], ['cat_phoneStand', 1.10, 0.94, -0.1, TOP, {on: 3}],
      ['stool1', 0.60, 0.24, 0.1], ['brochure', -1.2, 0.52, -P], ['cat_fireExt', 1.18, -0.68], ['bin', -1.18, -0.68], ...edge])}},
  {id: 'R', key: 'r', name: 'อินฟินิตี้ · INFINITY', sub: 'ประตูกระจกไฟมองเข้าไปลึกไม่มีที่สิ้นสุด อยู่ในโครงลูกบาศก์เส้นไฟ · กล่องมืดให้ลองดูภาพกลางคืนเอง มีป้ายไฟวิ่งหน้าบูธ จุดถ่ายรูปชัดเจน',
    reuse: [], fresh: ['ประตูกระจกไฟไม่รู้จบ 1,360 × 2,300', 'โครงลูกบาศก์เหล็ก 2,740 + ไฟเส้น LED', 'กล่องทดสอบภาพกลางคืน + จอ 24"', 'ป้ายไฟวิ่ง LED 1,620', PLINTHS, COUNTER],
    preset: {s: {floor: 'carpet', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_cubeFrame', 0, 0], ['cat_infinityGate', 0, -1.12], ['cat_flutedCounter', 0.54, 0.92], ['cat_nightBox', -1.0, -0.34, 0.12], ['cat_camPlinth', 1.08, -0.98], ['skuptz2020', 1.08, -0.98, -0.3, PLINTH, {on: 4}],
      ['cat_tickerBar', 0, 1.402, 0, 2.15, {on: 0, wall: true}], ['cat_mascotSmall', 0.02, 0.92, 0.15, TOP, {on: 2}], ['skudv02', 0.32, 0.96, 0, TOP, {on: 2}], ['skud5', 0.56, 0.96, 0, TOP, {on: 2}], ['skudome', 0.80, 0.96, 0, TOP, {on: 2}], ['cat_specStand', 1.06, 0.95, -0.1, TOP, {on: 2}],
      ['stool1', 0.54, 0.28, 0.1], ['brochure', 1.2, 0.1, P], ['cat_fireExt', -1.16, -1.1], ['bin', 1.2, -0.45]])}},
  {id: 'S', key: 's', name: 'บาร์กล้อง · CAMERA BAR', sub: 'บาร์ยาวหน้าระแนงไม้หันออกทางเดิน วางกล้องเรียงให้หยิบลองเหมือนบาร์กาแฟ · หลังคามุมมนมีไฟรอบ ป้ายไฟบอกหมวดกล้องอยู่ด้านหลังพนักงาน',
    reuse: [], fresh: ['หลังคาบาร์ 2,690 × 1,570 + ไฟรอบคาน + กล่องไฟ 3 แผ่น', 'บาร์ทดลองกล้อง 2,160 หน้าระแนงโอ๊ก', 'แท่นมือถือ 2 จุด', EDGE],
    preset: {s: {floor: 'concrete', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_barCanopy', 0, -0.10], ['cat_techBar', 0, 0.36, 0, F, {sx: 0.94}],
      ['cat_mascotSmall', -0.92, 0.34, 0.2, TOP, {on: 1}], ['skuptz2020', -0.64, 0.38, 0, TOP, {on: 1}], ['skudome', -0.40, 0.42, 0, TOP, {on: 1}], ['cat_phoneStand', -0.22, 0.46, 0, TOP, {on: 1}], ['skud5', 0, 0.42, 0, TOP, {on: 1}], ['skudv02', 0.22, 0.42, 0, TOP, {on: 1}], ['skusolar4g', 0.46, 0.40, 0, TOP, {on: 1}], ['cat_phoneStand', 0.66, 0.46, 0, TOP, {on: 1}], ['skud2', 0.82, 0.42, 0, TOP, {on: 1}], ['cat_specStand', 0.98, 0.42, -0.1, TOP, {on: 1}],
      ['stool1', -0.35, -0.32, 0.1], ['stool1', 0.45, -0.34, -0.2], ['brochure', -1.2, 1.1], ['cat_fireExt', 1.18, -1.1], ['bin', -1.2, -1.15], ...edge])}},
  {id: 'T', key: 't', name: 'มือถือยักษ์ · LIVE IN HAND', sub: 'มือถือสูง 2.2 ม. ต่อกับกล้องจริง ลูกค้ายืนบนจุดแล้วเห็นตัวเองขึ้นจอ · มีมาสคอตยืนรับ เป็นมุมถ่ายรูปที่บอกได้ทันทีว่าขายอะไร',
    reuse: [], fresh: ['มือถือยักษ์ 1,060 × 2,260 + จอ LED ด้านใน', 'มาสคอตตั้งพื้นสูง 1,050', 'สติกเกอร์พื้นจุดยืน Ø800', COUNTER, EDGE],
    preset: {s: {floor: 'white', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_giantPhone', -0.04, -1.0, 0.06], ['cat_flutedCounter', 0.72, 0.16, 0, F, {sx: 0.84}], ['cat_mascot', -1.02, -0.62, 0.35, F, {sx: 0.88, sy: 0.88, sz: 0.88}], ['cat_floorDecal', -0.72, 0.62],
      ['skuptz2020', 0.24, 0.16, -0.2, TOP, {on: 1}], ['tablet', 0.50, 0.18, 0, TOP, {on: 1}], ['skudv02', 0.74, 0.20, 0, TOP, {on: 1}], ['skud5', 0.92, 0.20, 0, TOP, {on: 1}], ['skusolar4g', 1.16, 0.18, -0.1, TOP, {on: 1}],
      ['stool1', 0.76, -0.46, 0.1], ['brochure', 1.2, 0.95, P], ['cat_fireExt', 1.2, -1.14], ['bin', 0.86, -1.2], ...edge])}}
];
export const presetOf = id => PRESETS.find(p => p.id === id)?.preset;
export const READY = 'ABCDEFG' + PRESETS.map(p => p.id).join('');          // every ready-made design
export const RANGE = READY[0] + '–' + READY.at(-1);
export const EMPTY = id => id === 'X' || !!presetOf(id);                    // starts from the bare platform, not from the A–G model
export const records = id => structuredClone(presetOf(id)?.e || []);
