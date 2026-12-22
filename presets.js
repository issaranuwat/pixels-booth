// Ready-made 3 × 3 m booths H–K: a style plus a list of library pieces, opened like any other layout and just as editable.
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

export const PRESETS = [
  {id: 'H', key: 'h', name: 'เลนส์ยักษ์ · THE LENS', sub: 'ผนังเลนส์กล้องกว้าง 2.2 ม. มีจอสดอยู่กลางเลนส์ มองเห็นจากไกล · คานมุมโค้งมีไฟและป้ายหน้าบูธ เคาน์เตอร์ครีบโค้ง กล้องจริงบนแท่นวงไฟ',
    reuse: [], fresh: ['ผนังเลนส์วงแหวนไม้อัด CNC 3 ชั้น + ไฟ LED + จอ 65"', 'โครงคานมุมโค้ง 2,740 × 2,740 + ป้ายโลโก้หน้าบูธ', 'เคาน์เตอร์ครีบโค้ง 1,560 ท็อปไม้โอ๊ก', 'แท่นโชว์กล้องวงไฟ 2 แท่น', 'ไฟเส้นขอบพื้นยก 3 ด้าน'],
    preset: {s: {floor: 'concrete', wall: '', shape: 'N', h: 2.4, size: '3x3'}, e: set([
      ['cat_lensWall', 0, -1.22], ['cat_ringCanopy', 0, 0.026], ['cat_flutedCounter', 0.42, 0.68],
      ['cat_camPlinth', -1.08, -0.42], ['cat_camPlinth', 1.14, -0.42], ['skuptz2020', -1.08, -0.42, 0.45, PLINTH, {on: 3}], ['skusolar4g', 1.14, -0.42, -0.45, PLINTH, {on: 4}],
      ['cat_mascotSmall', 1.0, 0.68, -0.15, TOP, {on: 2}], ['skudv02', 0.18, 0.72, 0, TOP, {on: 2}], ['skud5', 0.44, 0.72, 0, TOP, {on: 2}],
      ['cat_domeCase', 0.72, 0.70, 0, TOP, {on: 2}], ['skud2', 0.72, 0.70, 0, TOP + 0.022, {on: 10}], ['cat_specStand', -0.1, 0.74, 0, TOP, {on: 2}],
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
      ['cat_portalNest', 0, 0.55], ['cat_segLight', -0.895, -1.19], ['cat_segLight', 0.895, -1.19], ['cat_signTotem', 0, -1.17], ['cat_flutedCounter', 0.39, 0.24], ['cat_nightBox', 0.94, 0.98],
      ['cat_tickerBar', 0, 1.352, 0, 2.13, {on: 0, wall: true}], ['cat_camPlinth', -1.19, -0.78], ['skuptz2020', -1.19, -0.78, 0.3, PLINTH, {on: 7}],
      ['cat_mascotSmall', -0.15, 0.24, 0.1, TOP, {on: 4}], ['skudv02', 0.17, 0.28, 0, TOP, {on: 4}], ['skud5', 0.44, 0.28, 0, TOP, {on: 4}], ['skusolar4g', 0.74, 0.26, 0, TOP, {on: 4}],
      ['stool1', 0.39, -0.36, 0.1], ['brochure', 1.2, -0.42, P], ['cat_fireExt', 1.2, -0.8], ['bin', 0.86, -0.8], ...edge.slice(0, 1)])}}
];
export const presetOf = id => PRESETS.find(p => p.id === id)?.preset;
export const READY = 'ABCDEFG' + PRESETS.map(p => p.id).join('');          // every ready-made design
export const RANGE = READY[0] + '–' + READY.at(-1);
export const EMPTY = id => id === 'X' || !!presetOf(id);                    // starts from the bare platform, not from the A–G model
export const records = id => structuredClone(presetOf(id)?.e || []);
