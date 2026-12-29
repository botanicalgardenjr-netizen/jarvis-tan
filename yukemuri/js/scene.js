// ゆけむりAI温泉郷 — 舞台の描画(Canvas 2D)。画像ファイルは使わず、すべて図形で描いています。
(() => {
const YK = globalThis.YK, W = 1600, G0 = 640, F1 = 430, TAU = Math.PI * 2;
const FONT = '"Hiragino Maru Gothic ProN","Zen Maru Gothic","BIZ UDPGothic","Yu Gothic","Noto Sans CJK JP",sans-serif';
let c, cv, S, T = 0, night = 0, dpr = 1, vw = 1, vh = 1;
const cam = YK.cam = { x: 800, y: 420, z: 1, tx: null, auto: false };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const disp = {}, puffs = [], flakes = [], hearts = [];

/* ---- 道具 ---- */
const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const rr = (x, y, w, h, r, f) => { c.beginPath(); c.roundRect(x, y, w, h, r); if (f) { c.fillStyle = f; c.fill(); } };
const el = (x, y, a, b, f, rot = 0) => { c.beginPath(); c.ellipse(x, y, Math.max(0, a), Math.max(0, b), rot, 0, TAU); c.fillStyle = f; c.fill(); };
const poly = (pts, f) => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); };
const line = (x1, y1, x2, y2, s, w = 2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = s; c.lineWidth = w; c.lineCap = 'round'; c.stroke(); };
const text = (t, x, y, size, f, al = 'center', w = 700) => { c.font = `${w} ${size}px ${FONT}`; c.textAlign = al; c.fillStyle = f; c.fillText(t, x, y); };
const vtext = (t, x, y, size, f, gap = 1.12) => [...t].forEach((ch, i) => text(ch, x, y + i * size * gap, size, f));
const grad = (y0, y1, ...st) => { const g = c.createLinearGradient(0, y0, 0, y1); st.forEach((s, i) => g.addColorStop(i / (st.length - 1), s)); return g; };
const glow = (x, y, r, col, a) => { if (a <= 0) return; const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col.slice(0, 7) + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };

/* ---- 空・山・地面 ---- */
const SKY = [[0, '#1b2350', '#3a4478'], [4.6, '#232c60', '#5a5a92'], [6, '#7f8fd0', '#ffc6b0'], [7.5, '#8ccdf0', '#ffeccb'], [11, '#79c6ee', '#d8f1f7'], [15, '#83c8ea', '#e9f3ee'], [16.8, '#8fa6dc', '#ffcf9c'], [18, '#6a63ac', '#ff9d86'], [19.2, '#333a78', '#8f6a9c'], [21, '#1b2350', '#3a4478'], [24, '#1b2350', '#3a4478']];
const SEASON = {
  winter: { far: '#b9cfe2', mid: '#a5bfd2', near: '#7d9fae', ground: '#f3f8fb', path: '#dbe5ec', leaf: '#f7fbff', leaf2: '#d5e4ee', bush: '#e8f1f6' },
  spring: { far: '#b4cfd6', mid: '#9cc4a8', near: '#7db489', ground: '#a9d18a', path: '#e6d9b8', leaf: '#ffc4d6', leaf2: '#ff9fbd', bush: '#86bf72' },
  summer: { far: '#93bfc9', mid: '#6fae90', near: '#4d9470', ground: '#82c06c', path: '#e2d3a8', leaf: '#5fae5a', leaf2: '#438f4c', bush: '#5aa75b' },
  autumn: { far: '#c3b9c8', mid: '#cf9f7c', near: '#b9785a', ground: '#c9b56c', path: '#e4d2a6', leaf: '#ee7a3d', leaf2: '#d1483a', bush: '#c98a3c' },
};
function sky() {
  const h = S.min / 60; let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
  const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]);
  let top = mix(a[1], b[1], t), bot = mix(a[2], b[2], t);
  if (['rain', 'cloud', 'snow'].includes(S.weather)) { top = mix(top, night > .5 ? '#2c3358' : '#b3c2d0', .4); bot = mix(bot, night > .5 ? '#4a5078' : '#dfe6ea', .4); }
  c.fillStyle = grad(0, vh * .8, top, bot); c.fillRect(0, 0, vw, vh);
}
function heavens(se) {
  const h = S.min / 60;
  if (night > .3) for (let i = 0; i < 70; i++) { const x = (i * 397) % 2300 - 350, y = -330 + (i * 211) % 640; c.globalAlpha = (night - .3) * (.5 + .5 * Math.sin(T * 1.5 + i)); el(x, y, i % 7 ? 1.6 : 2.6, i % 7 ? 1.6 : 2.6, '#fff8d8'); } c.globalAlpha = 1;
  const moon = S.prop && S.prop.k === 'moon', sun = S.prop && S.prop.k === 'sunrise';
  if (h > 17.8 || h < 5.6) { const p = ((h + 24 - 17.8) % 24) / 12, mx = moon ? 1230 : 200 + p * 1250, my = moon ? 330 : 170 - Math.sin(p * Math.PI) * 150, r = moon ? 118 : 34; glow(mx, my, r * 2.6, '#fff2b8', .5); el(mx, my, r, r, '#fff3c4'); el(mx - r * .3, my - r * .2, r * .16, r * .16, '#f3dd9b'); el(mx + r * .35, my + r * .3, r * .22, r * .2, '#f3dd9b'); if (moon) { face(mx, my + 4, 3.2, '#6b5a34', 0); text('いい湯ですか？', mx - 150, my - 90, 17, '#fff'); } }
  else { const p = sun ? .04 : (h - 6) / 12, sx = 100 + p * 1400, sy = 250 - Math.sin(Math.max(0, p) * Math.PI) * 260, r = sun ? 64 : 38; glow(sx, sy, r * 4, sun ? '#ffd36b' : '#fff0b0', sun ? .95 : .6); el(sx, sy, r, r, sun ? '#ff8a5c' : '#fff6cf'); }
  for (let i = 0; i < 6; i++) { const x = ((i * 430 + T * (4 + i)) % 2600) - 500, y = -130 + i * 47 % 230 - 30; c.globalAlpha = night > .5 ? .18 : .75; const k = .8 + i % 3 * .3; el(x, y, 60 * k, 17 * k, '#fff'); el(x - 22 * k, y - 12 * k, 25 * k, 19 * k, '#fff'); el(x + 16 * k, y - 17 * k, 30 * k, 24 * k, '#fff'); } c.globalAlpha = 1;
  const mt = (pts, col, cap) => { c.beginPath(); c.moveTo(-1400, 700); c.lineTo(-1400, pts[0][1] + 60); pts.forEach((p, i) => { const n = pts[i + 1] || [3000, p[1] + 90]; c.quadraticCurveTo(p[0], p[1], (p[0] + n[0]) / 2, (p[1] + n[1]) / 2); }); c.lineTo(3000, 700); c.closePath(); c.fillStyle = col; c.fill();
    if (cap) pts.forEach((p, i) => { if (i % 2) { el(p[0] - 4, p[1] + 47, 46, 13, '#ffffffcc'); el(p[0] - 40, p[1] + 60, 30, 9, '#ffffffaa'); el(p[0] + 38, p[1] + 62, 32, 8, '#ffffff88'); } }); };
  mt([[-900, 260], [-560, 120], [-200, 300], [120, 60], [430, 320], [760, 90], [1080, 300], [1390, 10], [1700, 280], [2000, 110], [2400, 280]], se.far, true);
  mt([[-900, 420], [-500, 330], [-120, 450], [220, 300], [600, 440], [1000, 320], [1300, 430], [1620, 250], [1980, 430], [2400, 330]], se.mid);
  mt([[-900, 520], [-420, 470], [0, 560], [460, 440], [900, 560], [1200, 480], [1500, 540], [1760, 430], [2100, 540], [2500, 470]], se.near);
  c.fillStyle = grad(420, 640, '#ffffff00', '#ffffff66'); c.fillRect(-1400, 420, 4400, 230);
}
function tree(x, y, k, se, seed, bare) {
  const sw = Math.sin(T * .7 + seed) * 2;
  c.beginPath(); c.moveTo(x - 10 * k, y); c.quadraticCurveTo(x - 4 * k, y - 60 * k, x - 22 * k + sw, y - 118 * k); c.lineTo(x - 10 * k + sw, y - 114 * k); c.quadraticCurveTo(x + 4 * k, y - 80 * k, x + 22 * k + sw, y - 122 * k); c.lineTo(x + 30 * k + sw, y - 114 * k); c.quadraticCurveTo(x + 8 * k, y - 60 * k, x + 12 * k, y); c.fillStyle = '#7a5a4a'; c.fill();
  const b = [[-40, -112, 34], [-12, -146, 40], [30, -138, 37], [48, -106, 30], [4, -108, 38]];
  b.forEach(p => el(x + p[0] * k + sw, y + p[1] * k + 6, p[2] * k, p[2] * k * .82, se.leaf2)); b.forEach(p => el(x + p[0] * k - 4 + sw, y + p[1] * k - 4, p[2] * k * .84, p[2] * k * .66, se.leaf));
}
const pine = (x, y, k, se) => { rr(x - 5 * k, y - 26 * k, 10 * k, 26 * k, 2, '#765747'); [[0, 58], [34, 46], [64, 32]].forEach(([d, w]) => { poly([[x - w * k, y - (20 + d) * k], [x, y - (78 + d) * k], [x + w * k, y - (20 + d) * k]], '#4c8474'); if (se === SEASON.winter) poly([[x - w * .55 * k, y - (47 + d) * k], [x, y - (80 + d) * k], [x + w * .55 * k, y - (47 + d) * k], [x + w * .2 * k, y - (43 + d) * k], [x, y - (50 + d) * k], [x - w * .25 * k, y - (43 + d) * k]], '#fff'); }); };
const lantern = (x, y, on, k = 1) => { rr(x - 5 * k, y - 34 * k, 10 * k, 34 * k, 2, '#a5a6a4'); rr(x - 13 * k, y - 56 * k, 26 * k, 22 * k, 4, on ? '#ffe49a' : '#d9d7cc'); line(x, y - 56 * k, x, y - 34 * k, '#8d8e8c', 2 * k); poly([[x - 20 * k, y - 54 * k], [x, y - 72 * k], [x + 20 * k, y - 54 * k]], '#8d908f'); rr(x - 12 * k, y - 4, 24 * k, 6, 2, '#8d908f'); };

function outside(se) {
  pine(-150, 610, 1.3, se); pine(-330, 618, 1.1, se); pine(1700, 612, 1.5, se); pine(1840, 620, 1.2, se); pine(1960, 615, 1.5, se); pine(-480, 610, 1.5, se);
  c.fillStyle = se.ground; c.beginPath(); c.moveTo(-1400, 622); c.quadraticCurveTo(-200, 596, 100, 628); c.lineTo(1100, 628); c.quadraticCurveTo(1500, 600, 3000, 625); c.lineTo(3000, 2200); c.lineTo(-1400, 2200); c.fill();
  tree(-215, 632, 1.15, se, 1); tree(1520, 625, 1.35, se, 2);
  c.fillStyle = se.path; c.beginPath(); c.moveTo(-1400, 634); c.lineTo(3000, 634); c.lineTo(3000, 672); c.quadraticCurveTo(800, 690, -1400, 672); c.fill();
  for (let i = -20; i < 48; i++) el(i * 62 + (i % 3) * 9, 660 + (i % 2) * 5, 17, 5, mix(se.path, '#8a8578', .22));
  // 前庭: 小川と植え込み
  c.beginPath(); c.moveTo(-1400, 742); c.bezierCurveTo(-300, 700, 300, 800, 900, 744); c.bezierCurveTo(1300, 706, 1800, 790, 3000, 735); c.lineTo(3000, 790); c.bezierCurveTo(1800, 846, 1300, 764, 900, 796); c.bezierCurveTo(300, 850, -300, 752, -1400, 796); c.fillStyle = mix('#8fd0dc', se.ground, .15); c.fill();
  for (let i = 0; i < 9; i++) { const x = ((i * 260 + T * 14) % 2300) - 350; line(x, 770 + Math.sin(x / 180) * 16, x + 34, 770 + Math.sin((x + 34) / 180) * 16, '#ffffff99', 3); }
  [[60, 720, 1], [430, 724, 1.2], [1010, 718, 1.05], [1420, 722, 1.15], [-160, 726, 1.1], [1700, 730, 1.3]].forEach(([x, y, k]) => { el(x, y + 6, 46 * k, 13, '#00000018'); el(x - 18 * k, y - 8, 28 * k, 21 * k, se.bush); el(x + 16 * k, y - 6, 30 * k, 19 * k, mix(se.bush, '#ffffff', .15)); if (se !== SEASON.winter) [[-20, -18], [8, -14], [26, -4]].forEach(p => el(x + p[0], y + p[1], 4, 4, se.leaf)); });
  // 門
  const on = night > .25; c.save(); c.translate(-92, 0); rr(20, 505, 12, 136, 3, '#8f5a42'); rr(86, 505, 12, 136, 3, '#8f5a42'); rr(4, 496, 110, 13, 5, '#5d4a4c'); rr(14, 516, 90, 8, 3, '#a56a4b'); if (se === SEASON.winter) rr(4, 490, 110, 9, 5, '#fff');
  rr(33, 526, 52, 26, 4, '#fff3d6'); text('湯', 59, 547, 20, '#c8442f');
  c.restore(); lantern(1172, 634, on, .9); if (S.lv.bath >= 2) { lantern(1486, 634, on, .8); }
  if (YK.nyIndex() >= 0 || (YK.date().m === 12 && YK.date().dom > 4)) [-84, 18].forEach(x => { rr(x - 11, 616, 22, 25, 4, '#c79a5b'); [-7, 0, 7].forEach((d, i) => { rr(x + d - 4, 580 - (i === 1 ? 14 : 0), 8, 40 + (i === 1 ? 14 : 0), 2, '#79b36b'); el(x + d, 580 - (i === 1 ? 14 : 0), 4, 2.4, '#e9f3cf'); }); el(x, 612, 6, 6, '#d8463b'); });
}
function snowYard() {                             // 大雪の日の庭
  if (!S.snowDay) return;
  [[-120, 40], [150, 60], [330, 46], [520, 66], [760, 54], [950, 62], [1130, 40], [1570, 60], [1700, 50]].forEach(([x, w], i) => { el(x, 676, w, 13 + i % 3 * 4, '#dfeaf3'); el(x - 4, 673, w * .92, 11 + i % 3 * 4, '#fff'); });
  if (!S.snowPlay) return;
  // かまくらと、耳の長い雪だるま
  const x = 690, y = 730; c.beginPath(); c.ellipse(x, y, 74, 66, 0, Math.PI, 0); c.closePath(); c.fillStyle = grad(y - 66, y, '#ffffff', '#d5e4f0'); c.fill(); c.beginPath(); c.ellipse(x, y, 30, 38, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#8b6a72'; c.fill(); c.beginPath(); c.ellipse(x, y, 25, 33, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#ffd58a'; c.fill(); rr(x - 9, y - 10, 18, 10, 3, '#c79a5b'); el(x - 4, y - 13, 4.4, 4, '#ff9a2e'); el(x + 4, y - 13, 4.4, 4, '#ff9a2e'); el(x, y - 17, 4.4, 4, '#ff9a2e');
  const sx = 830, sy = 732; el(sx, sy + 3, 34, 6, '#b9cfe0'); el(x, y + 2, 84, 7, '#b9cfe066'); [-1, 1].forEach(d => { el(sx + d * 25, sy - 34, 8, 25, '#d3e2ee', d * -.16); el(sx + d * 25, sy - 32, 4, 17, '#ffd9dc', d * -.16); }); el(sx, sy - 14, 27, 20, '#cfdfeb'); el(sx - 2, sy - 16, 24, 17, '#f4f9fd'); el(sx, sy - 44, 24, 21, '#cfdfeb'); el(sx - 1, sy - 45, 22.5, 19.5, '#fff'); face(sx, sy - 43, 1.2, '#2b2430', 0); rr(sx - 16, sy - 28, 32, 6, 3, '#d9483b');
  [[560, 730], [592, 736], [905, 734]].forEach(([a, b]) => { el(a, b + 1.5, 14, 10, '#c6d8e6'); el(a, b, 13, 9, '#fff'); [-1, 1].forEach(d => el(a + d * 4, b - 9, 2.6, 6, '#79b36b', d * .4)); el(a - 4, b - 1, 1.5, 1.7, '#d8463b'); el(a + 4, b - 1, 1.5, 1.7, '#d8463b'); });
}
function capy(x, y, k, walking, i) {              // カピバラ(四つ足)
  c.save(); c.translate(x, y); c.scale(k, k); const s = walking ? Math.sin(T * 7 + i) * 4 : 0; el(0, 1, 30, 4, '#00000022'); [-16, -8, 12, 20].forEach((d, n) => rr(d + (n % 2 ? s : -s) - 3, -10, 7, 11, 3, '#8a6242')); el(3, -20, 27, 15, '#b98a5e'); el(9, -15, 18, 8, '#c79c70');
  c.translate(-22, -30 + (walking ? Math.abs(s) * .3 : 0)); capyHead(); c.restore();
}
function capyHead(shut) { el(7, -11, 4, 4.4, '#8a6242'); el(-6, -11, 4, 4.4, '#8a6242'); el(0, 0, 15, 12.5, '#b98a5e'); el(-3, 4, 12, 8.5, '#c79c70'); c.strokeStyle = '#3b2a2a'; c.lineWidth = 1.7; if (shut) [-7, 5].forEach(d => { c.beginPath(); c.arc(d, -3, 2.6, .1 * Math.PI, .9 * Math.PI); c.stroke(); }); else [-7, 5].forEach(d => el(d, -3, 1.7, 2.1, '#3b2a2a')); el(-3, 1.5, 4.4, 2.6, '#6a4636'); el(0, -15, 7, 6, '#ff9a2e'); el(-2, -17, 2, 1.5, '#ffc98a'); el(2, -20.5, 3, 1.6, '#5b9a5f', -.4); }
const CAPYS = [[1262, 1.12], [1318, 1], [1366, .68], [1402, .6]];
const capyT = () => { const p = S.prop, t = S.D * 1440 + S.min; return [t - (p.from ?? p.until - 600), p.until - t]; };
function propCapy() {                             // 湯につかっているところ
  if (S.prop && S.prop.k === 'capy') { const [a, b] = capyT(); CAPYS.forEach(([x, k], i) => { if (a < 55 + i * 9 || b < 45 + i * 6) return; c.save(); c.translate(x, 648 + Math.sin(T * 1.3 + i) * 1.4); c.scale(k * 1.15, k * 1.15); el(4, 9, 20, 12, '#b98a5e'); capyHead(true); c.restore(); }); }
}
function capyWalk() {                             // 列になってやってくる/帰っていく
  const p = S.prop && S.prop.k; if (p === 'capy1') { capy(1215, 690, .95, false, 0); return; } if (p !== 'capy') return;
  const [a, b] = capyT(); CAPYS.forEach(([x, k], i) => { const go = 55 + i * 9, out = 45 + i * 6; if (a < go) { const f = Math.max(0, 1 - a / go); capy(x + 40 + (1790 + i * 60 - x) * f, 700, k, true, i); } else if (b < out) { const f = 1 - b / out; c.save(); const xx = x + 60 + (1900 - x) * f; c.translate(xx, 700); c.scale(-1, 1); capy(0, 0, k, true, i); c.restore(); } });
}
function bathBack(se) {
  for (let i = 0; i < 24; i++) { const x = 1170 + i * 14.4; rr(x, 520 + (i % 3) * 3, 12, 118, 4, i % 2 ? '#b99e62' : '#c9b073'); line(x + 1, 556 + i % 4 * 11, x + 11, 556 + i % 4 * 11, '#9a8049', 1.5); } rr(1166, 545, 352, 6, 3, '#8d6d45'); rr(1166, 600, 352, 6, 3, '#8d6d45');
  if (se === SEASON.winter) for (let i = 0; i < 12; i++) el(1184 + i * 29, 520, 17, 6, '#fff');
  if (S.lv.bath >= 2) { rr(1226, 470, 9, 166, 3, '#8a5b45'); rr(1428, 470, 9, 166, 3, '#8a5b45'); c.beginPath(); c.moveTo(1186, 480); c.quadraticCurveTo(1290, 460, 1331, 412); c.quadraticCurveTo(1372, 460, 1476, 480); c.closePath(); c.fillStyle = '#69727f'; c.fill(); line(1186, 480, 1476, 480, '#525a66', 7); if (se === SEASON.winter) { c.beginPath(); c.moveTo(1230, 466); c.quadraticCurveTo(1300, 450, 1331, 410); c.quadraticCurveTo(1366, 452, 1430, 466); c.quadraticCurveTo(1331, 448, 1230, 466); c.fillStyle = '#fff'; c.fill(); } }
  if (S.lv.bath >= 3) { rr(1500, 588, 84, 9, 3, '#b98a5c'); rr(1510, 597, 8, 42, 2, '#94694a'); rr(1566, 597, 8, 42, 2, '#94694a'); line(1500, 560, 1584, 560, '#94694a', 5); [1502, 1542, 1582].forEach(x => line(x, 560, x, 588, '#94694a', 4)); }
  [[1176, 648, 30], [1208, 630, 24], [1252, 620, 26], [1300, 616, 24], [1350, 616, 27], [1400, 619, 24], [1446, 628, 26], [1484, 646, 31]].forEach(([x, y, r], i) => { el(x, y, r, r * .7, i % 2 ? '#8f979c' : '#a2a9ab'); el(x - 5, y - r * .3, r * .55, r * .24, se === SEASON.winter ? '#fff' : '#c3c9c8'); });
  el(1330, 652, 156, 33, '#5fb6bc'); el(1330, 650, 150, 29, '#a5e3dc'); el(1296, 643, 80, 9, '#d2f5ec');
}
function bathFront(se) {
  c.globalAlpha = .82; c.beginPath(); c.ellipse(1330, 652, 150, 30, 0, 0, Math.PI); c.closePath(); c.fillStyle = grad(650, 684, '#9adfd9', '#58b3ba'); c.fill(); c.globalAlpha = 1;
  for (let i = 0; i < 5; i++) { const x = 1330 + Math.sin(T * .5 + i * 1.7) * 90; line(x - 12, 660 + i * 3, x + 12, 660 + i * 3, '#ffffffaa', 2); }
  if (S.mods.yuzu || S.lv.bath >= 3) for (let i = 0; i < 6; i++) { const x = 1225 + i * 42 + Math.sin(T * .6 + i) * 7, y = 662 + (i % 3) * 5; el(x, y, 7, 6.4, '#ffc93c'); el(x - 2, y - 2, 2.4, 1.8, '#ffeb9b'); }
  [[1190, 668, 27], [1232, 682, 28], [1282, 690, 30], [1336, 693, 28], [1390, 689, 30], [1438, 680, 27], [1474, 666, 26]].forEach(([x, y, r], i) => { el(x, y, r, r * .62, i % 2 ? '#98a0a4' : '#868f95'); el(x - 5, y - r * .26, r * .55, r * .2, se === SEASON.winter ? '#fff' : '#b7bebe'); });
  if (S.mods.blank) { el(1088 + 22, 700, 0, 0, '#fff'); }
}

/* ---- 建物(断面) ---- */
const tint = col => mix(col, '#2a3366', night * .62);
function windowView(x, y, w, h, se, kind) {      // 部屋ごとに違う景色。季節・時刻・天気にあわせて変わる
  const X = f => x + w * f, Y = f => y + h * f, wi = se === SEASON.winter, sp = se === SEASON.spring, su = se === SEASON.summer, dusk = S.min > 990 && S.min < 1170;
  rr(x - 4, y - 4, w + 8, h + 8, 5, '#8c624c'); c.save(); rr(x, y, w, h, 2); c.clip();
  c.fillStyle = grad(y, y + h, dusk ? '#9a86c4' : mix('#a9dcf0', '#232c60', night), dusk ? '#ffc49a' : mix('#f0f7ea', '#5a639c', night)); c.fillRect(x, y, w, h);
  if (kind === 0) {                               // 松: 峰と松の枝
    poly([[X(-.1), Y(1)], [X(.3), Y(.46)], [X(.46), Y(.3)], [X(.6), Y(.44)], [X(1.1), Y(1)]], tint('#7f9dbd')); poly([[X(.29), Y(.47)], [X(.46), Y(.3)], [X(.61), Y(.45)], [X(.53), Y(.52)], [X(.45), Y(.45)], [X(.37), Y(.54)]], tint('#ffffff'));
    el(X(.15), Y(1.03), w * .5, h * .17, tint(se.near)); el(X(.9), Y(1.05), w * .5, h * .2, tint(se.mid)); line(X(1.05), Y(.08), X(.5), Y(.22), tint('#7a5a4a'), 3); [[.9, .1], [.72, .16], [.54, .22]].forEach(p => { el(X(p[0]), Y(p[1]), w * .15, h * .055, tint('#3f7c62')); if (wi) el(X(p[0]), Y(p[1] - .035), w * .12, h * .026, tint('#ffffff')); });
  } else if (kind === 1) {                        // 竹: 竹林
    c.fillStyle = tint(wi ? '#dcebdc' : '#c2dea0'); c.fillRect(x, Y(.25), w, h); [.08, .27, .47, .68, .9].forEach((f, i) => { const s = Math.sin(T * .9 + i) * 1.6, bx = X(f), g = tint(i % 2 ? '#5fa05c' : '#83bb62'); line(bx + s, y - 4, bx, y + h + 4, g, i % 2 ? 5 : 7); [.22, .5, .78].forEach(k => line(bx - 3 + s * (1 - k), Y(k + i * .03), bx + 3 + s * (1 - k), Y(k + i * .03), tint('#d9efb4'), 1.4)); el(bx + 6 + s, Y(.13 + i * .05), 7, 2.4, tint('#4f9350'), .5); el(bx - 6 + s, Y(.32 + i * .04), 7, 2.4, tint('#4f9350'), -.5); }); if (wi) el(X(.5), Y(1), w * .7, h * .09, tint('#ffffff'));
  } else if (kind === 2) {                        // 梅: 花、青葉、紅葉、雪の枝
    el(X(.75), Y(1.05), w * .6, h * .26, tint(se.mid)); const s = Math.sin(T * .8) * 1.2; c.beginPath(); c.moveTo(X(-.05), Y(.92)); c.quadraticCurveTo(X(.22), Y(.6), X(.42) + s, Y(.5)); c.quadraticCurveTo(X(.7), Y(.42), X(.88) + s, Y(.16)); c.moveTo(X(.4) + s, Y(.5)); c.quadraticCurveTo(X(.34), Y(.3), X(.42) + s, Y(.12)); c.strokeStyle = tint('#6d4c42'); c.lineWidth = 3.4; c.stroke();
    [[.2, .66], [.38, .5], [.36, .32], [.43, .13], [.58, .44], [.72, .36], [.88, .16], [.8, .28]].forEach((p, i) => { const fx = X(p[0]) + s, fy = Y(p[1]); if (wi) el(fx, fy - 3, 5.5, 2.4, tint('#ffffff')); if (su) { el(fx, fy, 6.4, 3.4, tint('#5fae5a'), i); } else if (!wi || i % 2) { const col = tint(wi ? '#e0506e' : sp ? '#ff9fbd' : '#ee7a3d'); for (let k = 0; k < 5; k++) el(fx + Math.cos(k * 1.257) * 2.6, fy + Math.sin(k * 1.257) * 2.6, 2.2, 2.2, col); el(fx, fy, 1.5, 1.5, tint('#ffe9a0')); } });
  } else if (kind === 3) {                        // 菊: 湖と舟
    poly([[X(-.1), Y(.5)], [X(.2), Y(.32)], [X(.5), Y(.5)]], tint(se.mid)); poly([[X(.35), Y(.5)], [X(.75), Y(.26)], [X(1.15), Y(.5)]], tint(se.near)); c.fillStyle = grad(Y(.48), y + h, tint('#9fdbe4'), tint('#5fa9c4')); c.fillRect(x, Y(.48), w, h); for (let i = 0; i < 4; i++) { const lx = X((i * .31 + T * .012) % 1); line(lx, Y(.56 + i * .1), lx + 8, Y(.56 + i * .1), tint('#eafcff'), 1.4); }
    const bx = X(.5) + Math.sin(T * .16) * w * .2, by = Y(.68) + Math.sin(T * 1.3) * .8; poly([[bx - 9, by], [bx + 9, by], [bx + 6, by + 4], [bx - 6, by + 4]], tint('#8a5b45')); poly([[bx, by - 1], [bx, by - 15], [bx + 8, by - 3]], tint('#fff6e4')); [.12, .34, .86].forEach((f, i) => { line(X(f), Y(.9), X(f), y + h, tint('#5b9a5f'), 1.6); el(X(f), Y(.89), 4.6, 4.2, wi ? tint('#ffffff') : tint(['#ffcf5a', '#f4a6c0', '#ffffff'][i])); el(X(f), Y(.89), 1.7, 1.7, tint('#e8a23c')); });
  } else if (kind === 'town') {                   // 廊下: ふもとの湯の町
    el(X(.25), Y(.9), w * .5, h * .45, tint(se.mid)); el(X(.85), Y(.95), w * .45, h * .42, tint(se.near)); [[.14, .8, '#c98f6b'], [.36, .7, '#8f9fc0'], [.58, .82, '#b5846c'], [.8, .72, '#a7a08c']].forEach(([f, v, col]) => { rr(X(f) - 7, Y(v), 14, h, 1, tint(col)); poly([[X(f) - 10, Y(v)], [X(f), Y(v) - 8], [X(f) + 10, Y(v)]], wi ? tint('#ffffff') : tint('#5c6a86')); rr(X(f) - 3, Y(v) + 4, 6, 5, 1, night > .25 ? '#ffe08a' : tint('#fff3d6')); });
  } else {                                        // 休憩室: 夕日のよく見える丘と一本の木
    el(X(.3), Y(1.1), w * .7, h * .42, tint(se.mid)); el(X(.9), Y(1.15), w * .6, h * .42, tint(se.near)); line(X(.68), Y(.8), X(.68), Y(.5), tint('#7a5a4a'), 3); el(X(.68), Y(.4), w * .19, h * .2, tint(se.leaf2)); el(X(.65), Y(.36), w * .14, h * .14, tint(se.leaf));
  }
  if (S.weather === 'snow') for (let i = 0; i < 7; i++) el(X((i * .37 + Math.sin(T + i) * .04 + 1) % 1), Y((i * .23 + T * .11) % 1), 1.5, 1.5, '#fff'); if (S.weather === 'rain') for (let i = 0; i < 6; i++) { const f = (i * .23 + T * 1.6) % 1; line(X((i * .37) % 1), Y(f), X((i * .37) % 1) - 1, Y(f) + 6, '#e8f4fbaa', 1); }
  c.restore(); rr(x - 6, y + h + 2, w + 12, 5, 2, '#a97860'); if (S.snowDay) el(x + w / 2, y + h + 1, w * .5, 3, '#fff');
}
const dust = (x, y, w, q) => { if (q > 48) return; for (let i = 0; i < 5; i++) { const a = T * .6 + i * 1.4; c.globalAlpha = .5; el(x + (i * 37 % w), y - 5 - Math.abs(Math.sin(a)) * 5, 5, 4, '#c6b8a8'); } c.globalAlpha = 1; };
function building(se) {
  const L = 110, R = 1080, on = night > .2;
  // 屋根
  c.beginPath(); c.moveTo(46, 256); c.quadraticCurveTo(190, 226, 262, 128); c.lineTo(928, 128); c.quadraticCurveTo(1000, 226, 1144, 256); c.lineTo(1132, 270); c.lineTo(58, 270); c.closePath(); c.fillStyle = grad(128, 270, '#5c7392', '#3d5272'); c.fill();
  c.save(); c.clip(); for (let r = 0; r < 6; r++) for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(60 + i * 28 + (r % 2) * 14, 140 + r * 23, 14, 0, Math.PI); c.strokeStyle = '#2f436255'; c.lineWidth = 2.5; c.stroke(); } c.restore();
  if (se === SEASON.winter) { c.beginPath(); c.moveTo(120, 238); c.quadraticCurveTo(205, 205, 262, 122); c.lineTo(928, 122); c.quadraticCurveTo(985, 205, 1070, 238); for (let i = 0; i < 12; i++) { const x = 1070 - i * 79; c.quadraticCurveTo(x - 20, 232 - (i % 2) * 34, x - 79, 212 + (i % 3) * 9); } c.closePath(); c.fillStyle = '#fbfdff'; c.fill(); c.fillStyle = '#d9e6f0'; c.fillRect(262, 128, 666, 5); }
  rr(246, 114, 698, 17, 8, '#34476a'); el(252, 118, 13, 13, '#ffcf5a'); el(938, 118, 13, 13, '#ffcf5a'); if (se === SEASON.winter) rr(262, 107, 666, 10, 5, '#fff');
  // 看板
  rr(418, 150, 354, 62, 10, '#7c4a35'); rr(424, 156, 342, 50, 7, '#fbe6bd'); text('ゆけむりAI温泉郷', 595, 191, 32, '#6a3328'); line(460, 131, 460, 150, '#4d3b3b', 4); line(730, 131, 730, 150, '#4d3b3b', 4);
  // 躯体
  rr(L - 12, 262, R - L + 24, G0 - 262 + 8, 5, '#7c5140');
  const wall = (x, y, w, h, a, b) => { c.fillStyle = grad(y, y + h, a, b); c.fillRect(x, y, w, h); };
  const post = (x, y, h) => { rr(x - 5, y, 10, h, 2, '#8f5f49'); c.fillStyle = '#a97860'; c.fillRect(x - 5, y, 3, h); };
  // 二階: 客室
  const RX = [110, 260, 560, 710], RC = [['#e5efd4', '#d3e2bd'], ['#f8edc6', '#f0dfa8'], ['#fbdfe2', '#f3c8d0'], ['#e6e0f3', '#d3caea']];
  RX.forEach((x, i) => {
    wall(x, 272, 150, 158, RC[i][0], RC[i][1]); windowView(x + 82, 300, 54, 64, se, i);
    for (let k = 0; k < 2; k++) { rr(x + 10 + k * 28, 300, 26, 112, 2, '#fffdf4'); for (let j = 1; j < 5; j++) line(x + 10 + k * 28, 300 + j * 22, x + 36 + k * 28, 300 + j * 22, '#c9a67e', 1.4); line(x + 23 + k * 28, 300, x + 23 + k * 28, 412, '#c9a67e', 1.4); }
    c.fillStyle = '#c4cf90'; c.fillRect(x, 412, 150, 18); line(x + 75, 412, x + 75, 430, '#6d7b48', 3);
    if (S.lv.rooms >= 2) { rr(x + 68, 288, 11, 50, 2, '#fff'); vtext(YK.ROOM_NAMES[i], x + 73.5, 316, 10, '#444'); el(x + 142, 398, 7, 9, '#ffe49a'); if (on) glow(x + 142, 398, 60, '#ffdf86', .7); }
    if (S.lv.rooms >= 3) { rr(x + 84, 392, 12, 20, 4, '#7598bd'); el(x + 86, 386, 6, 6, '#f4889f'); el(x + 95, 383, 6, 6, '#ffcf5a'); line(x + 90, 392, x + 91, 380, '#5b9a5f', 2); }
    rr(x + 9, 276, 26, 17, 4, '#7c5140'); text(YK.ROOM_NAMES[i], x + 22, 290, 13, '#fbe6bd');
    dust(x + 14, 428, 100, S.q.rooms[i]);
  });
  // 廊下
  wall(410, 272, 150, 158, '#fbe9cd', '#f1d6ac'); windowView(446, 300, 78, 58, se, 'town'); rr(410, 420, 150, 10, 0, '#c18e62');
  // 休憩室
  wall(860, 272, 220, 158, '#d9efec', '#bfe0dd'); windowView(1002, 300, 58, 50, se, 'hill'); rr(860, 414, 220, 16, 0, '#d3b77e');
  rr(872, 276, 66, 17, 4, '#7c5140'); text('休憩室', 905, 290, 13, '#fbe6bd'); rr(874, 304, 58, 40, 3, '#fff7de'); text('よく休む', 903, 321, 11, '#c8442f'); text('のも仕事', 903, 336, 11, '#c8442f');
  if (S.lv.lounge >= 2) { rr(1034, 376, 34, 40, 9, '#c56d5f'); rr(1026, 398, 40, 18, 7, '#a8564b'); } if (S.lv.lounge >= 3) { rr(944, 304, 44, 62, 3, '#9a6a4e'); for (let i = 0; i < 12; i++) rr(948 + (i % 6) * 6, 309 + (i / 6 | 0) * 29, 5, 22, 1, ['#e2587a', '#3f8f8b', '#ffcf5a', '#6f8fc4'][i % 4]); c.beginPath(); c.moveTo(866, 366); c.quadraticCurveTo(904, 402, 940, 366); c.strokeStyle = '#ef9a56'; c.lineWidth = 9; c.stroke(); }
  // 床の帯
  rr(L - 12, 430, R - L + 24, 26, 2, '#8f5f49'); c.fillStyle = '#a97860'; c.fillRect(L - 12, 430, R - L + 24, 6);
  // 一階: 玄関とロビー
  wall(110, 456, 450, 184, '#fdeed2', '#f7d9a9'); c.fillStyle = '#c18e62'; c.fillRect(110, 628, 450, 12);
  rr(125, 470, 66, 30, 4, '#fff7e6'); text('いらっしゃい', 158, 489, 10, '#8a4a38');
  // 時計
  el(214, 496, 19, 19, '#8f5f49'); el(214, 496, 15, 15, '#fffdf4'); const m = S.min; line(214, 496, 214 + Math.sin(m / 720 * TAU) * 8, 496 - Math.cos(m / 720 * TAU) * 8, '#444', 3); line(214, 496, 214 + Math.sin(m / 60 * TAU) * 12, 496 - Math.cos(m / 60 * TAU) * 12, '#c8442f', 1.6);
  // 帳場の棚・ソファ
  rr(238, 480, 74, 60, 4, '#a9765a'); for (let i = 0; i < 12; i++) { rr(243 + (i % 4) * 17, 485 + (i / 4 | 0) * 18, 14, 14, 2, '#7c5140'); if (i % 3) el(250 + (i % 4) * 17, 493 + (i / 4 | 0) * 18, 3, 3, '#ffcf5a'); }
  rr(334, 592, 66, 20, 8, '#6f8fc4'); rr(330, 604, 74, 24, 8, '#86a5d6'); rr(338, 626, 6, 8, 1, '#7c5140'); rr(390, 626, 6, 8, 1, '#7c5140');
  rr(338, 478, 78, 52, 4, '#8c624c'); c.save(); rr(343, 483, 68, 42, 2, '#ffd9b5'); c.clip(); el(393, 495, 6, 6, '#e8604c'); poly([[340, 527], [364, 502], [371, 497], [378, 502], [404, 527]], '#7da6bd'); poly([[362, 504], [371, 497], [380, 504], [375, 507], [371, 504], [367, 507]], '#fff'); el(352, 519, 12, 3.5, '#ffffffdd'); el(400, 514, 10, 3, '#ffffffdd'); c.restore();
  // もちみみの寝床
  { const x = YK.PLACES.nest.x; el(x, 634, 33, 7, '#b98a5c'); el(x, 631, 29, 5, '#fff3e2'); rr(x - 32, 632, 64, 7, 3.5, '#c79a66'); }
  // 階段
  const st = YK.STAIR; for (let i = 0; i < 9; i++) { const x = st[0] + 6 + i * 11.4, y = 622 - i * 21.4; rr(x, y, 24, 9, 2, '#a9765a'); c.fillStyle = '#7c514055'; c.fillRect(x + 4, y + 9, 7, G0 - y - 9); } line(st[0] - 2, 590, st[1] + 6, 398, '#8f5f49', 6);
  // 食堂
  wall(560, 456, 300, 184, '#fde2cf', '#f7c5a6'); c.fillStyle = '#c9a56a'; c.fillRect(560, 626, 300, 14);
  rr(568, 460, 52, 17, 4, '#7c5140'); text('食堂', 594, 474, 13, '#fbe6bd');
  [['湯', '#e2587a'], ['め', '#3f8f8b'], ['し', '#ffb83c']].forEach(([t, col], i) => { const x = 652 + i * 44; line(x, 458, x, 470, '#7c5140', 2); rr(x - 14, 470, 28, 34, 12, on ? mix(col, '#ffffff', .25) : col); text(t, x, 493, 16, '#fff'); if (on) glow(x, 487, 70, '#ffd98a', .5); });
  if (S.lv.dining >= 2) { line(712, 510, 712, 584, '#54474a', 4); el(712, 594, 20, 12, '#54474a'); el(712, 588, 17, 5, '#ffe4b0'); } if (S.lv.dining >= 3) { rr(800, 560, 54, 66, 4, '#e2587a'); for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#fff' : '#ffb2c1'; c.fillRect(796 + i * 12.4, 546, 12.4, 18); } text('だんご', 827, 588, 13, '#fff'); [812, 827, 842].forEach(x => { line(x, 598, x, 620, '#c9a56a', 2); ['#ffb2c1', '#fff', '#a8d08a'].forEach((k, i) => el(x, 600 + i * 7, 4.4, 4.4, k)); }); }
  // 厨房
  wall(860, 456, 220, 184, '#e6ecd9', '#cbd8bd'); c.fillStyle = '#b8b3a0'; c.fillRect(860, 628, 220, 12); rr(1006, 460, 52, 17, 4, '#7c5140'); text('厨房', 1032, 474, 13, '#fbe6bd');
  line(886, 484, 990, 484, '#7c5140', 4); [898, 922, 946, 970].forEach((x, i) => { line(x, 484, x, 506, '#8d908f', 3); el(x, 512, i % 2 ? 9 : 7, i % 2 ? 9 : 6, '#a2a9ab'); });
  // 柱
  [115, 260, 410, 560, 710, 860, 1075].forEach(x => post(x, 266, 164)); [115, 560, 860, 1075].forEach(x => post(x, 456, 184));
  // 出入口ののれん
  const noren = (x, col, t) => { const sw = Math.sin(T * 1.6 + x) * 2.5; poly([[x - 36, 500], [x - 28, 486], [x + 28, 486], [x + 36, 500]], '#4a6180'); if (se === SEASON.winter) rr(x - 31, 480, 62, 9, 4, '#fff'); rr(x - 28, 504, 60, 6, 3, '#6a4636'); ['', '', ''].forEach((_, i) => { c.beginPath(); c.moveTo(x - 25 + i * 18, 509); c.lineTo(x - 8 + i * 18, 509); c.lineTo(x - 8 + i * 18 + sw, 553 + (i % 2) * 2); c.lineTo(x - 25 + i * 18 + sw, 553); c.closePath(); c.fillStyle = col; c.fill(); }); text(t, x + 1 + sw * .5, 541, 21, '#fff'); };
  c.fillStyle = '#5a3b32'; c.fillRect(98, 508, 14, 132); c.fillRect(1078, 508, 14, 132); noren(62, '#2f5aa0', '宿'); noren(1127, '#d9483b', 'ゆ');
  if (S.mode === 'closed') { line(140, 514, 166, 532, '#6a4636', 2); line(192, 514, 166, 532, '#6a4636', 2); rr(126, 530, 80, 30, 5, '#fff7de'); text('本日休館', 166, 551, 16, '#c8442f'); }
}
function furnitureFront(se) {
  // 帳場の机
  rr(232, 596, 66, 9, 3, '#a9765a'); rr(238, 604, 54, 32, 3, '#8c5c46'); rr(248, 588, 18, 8, 2, '#fffdf4'); el(282, 593, 5, 4, '#79b36b'); text('帳場', 265, 625, 13, '#fbe6bd');
  // 食堂の座卓
  const food = S.guests.some(g => g.act && g.act.on && g.act.p === 'dining');
  [612, 674, 730, 786].forEach((x, i) => { if (S.lv.dining >= 3 && i === 3) x = 772; rr(x - 23, 612, 46, 7, 3, '#a9765a'); rr(x - 18, 618, 5, 16, 1, '#8c5c46'); rr(x + 13, 618, 5, 16, 1, '#8c5c46'); if (food || S.q.dining > 85) { el(x - 9, 609, 7, 4, '#fff'); el(x - 9, 606, 5, 3, '#fffbe9'); el(x + 8, 609, 7, 4, '#d9483b'); } });
  // かまど
  rr(888, 598, 124, 40, 5, '#c98f6b'); [914, 950, 986].forEach((x, i) => { c.beginPath(); c.arc(x, 638, 11, Math.PI, 0); c.fillStyle = '#5a3b32'; c.fill(); if (S.staff.some(a => a.act && a.act.k === 'cook' && a.act.on)) { el(x, 633, 6, 6 + Math.sin(T * 9 + i) * 2, '#ff9a3c'); el(x, 635, 3, 4, '#ffe07a'); if (Math.random() < .05) puff(x, 585, .5); } el(x, 594, 15, 9, '#54474a'); rr(x - 14, 584, 28, 5, 2, '#8c624c'); });
  // こたつ
  el(944, 423, 52, 9, '#d9483b'); c.beginPath(); c.moveTo(905, 404); c.lineTo(983, 404); c.quadraticCurveTo(992, 418, 996, 427); c.lineTo(892, 427); c.quadraticCurveTo(898, 414, 905, 404); c.fillStyle = '#e8705f'; c.fill(); for (let i = 0; i < 4; i++) line(914 + i * 20, 406, 910 + i * 22, 426, '#f6b0a0', 3); rr(900, 399, 88, 7, 3, '#a9765a'); el(944, 396, 11, 5, '#c79a5b'); [[938, 392], [946, 391], [942, 387]].forEach(p => el(p[0], p[1], 4.4, 4, '#ff9a2e'));
}
function light() {
  if (night <= 0) return;
  const e = S.min / 60, lit = e > 6 && e < 23.3;
  c.globalAlpha = night * (lit ? .16 : .5); c.fillStyle = '#232a5e'; c.fillRect(98, 262, 994, 386); c.globalAlpha = 1;
  if (lit) { [[185, 330], [335, 330], [635, 330], [785, 330], [970, 320], [300, 530], [710, 520], [970, 530]].forEach(([x, y]) => glow(x, y, 150, '#ffe3a0', night * .42)); }
}

/* ---- キャラクター ---- */
function face(x, y, k, col, shut, blush) {
  if (shut) { c.strokeStyle = col; c.lineWidth = 1.7 * k; c.lineCap = 'round'; [-6, 6].forEach(d => { c.beginPath(); c.arc(x + d * k, y - 1 * k, 3 * k, .15 * Math.PI, .85 * Math.PI, shut === 2); shut === 2 ? (c.beginPath(), c.arc(x + d * k, y + 1.5 * k, 3 * k, 1.15 * Math.PI, 1.85 * Math.PI)) : 0; c.stroke(); }); }
  else [-6, 6].forEach(d => { el(x + d * k, y, 2.5 * k, 3.1 * k, col); el(x + d * k - .8 * k, y - 1.2 * k, 1 * k, 1 * k, '#fff'); });
  if (blush !== 0) { c.globalAlpha *= .55; el(x - 10.5 * k, y + 5 * k, 3.2 * k, 2 * k, '#ff8f8f'); el(x + 10.5 * k, y + 5 * k, 3.2 * k, 2 * k, '#ff8f8f'); c.globalAlpha /= .55; }
}
function animalHead(kind, fur, x, y, shut, t = T) {
  const dk = mix(fur, '#4a3226', .35), ear = d => {
    if (kind === 'fox') { poly([[x + d * 17, y - 5], [x + d * 16, y - 31], [x + d * 3, y - 15]], fur); poly([[x + d * 14, y - 12], [x + d * 14.5, y - 25], [x + d * 7, y - 15]], '#fff0dc'); }
    if (kind === 'cat') { poly([[x + d * 17, y - 5], [x + d * 15, y - 27], [x + d * 3, y - 15]], d < 0 ? '#e8954c' : '#5f514d'); poly([[x + d * 13.5, y - 12], [x + d * 13, y - 21], [x + d * 7.5, y - 15]], '#ffc0c0'); }
    if (kind === 'capy') { el(x + d * 13, y - 15, 5, 5.5, dk); }
    if (kind === 'tanuki') { el(x + d * 13, y - 16, 7, 7.5, dk); el(x + d * 13, y - 15, 3.6, 4, '#e8cfb6'); }
    if (kind === 'sheep') { el(x + d * 19, y + 1, 7, 4, '#e8c8ae', d * .5); }
  };
  ear(-1); ear(1);
  if (kind === 'sheep') { for (let i = 0; i < 9; i++) { const a = Math.PI + i / 8 * Math.PI; el(x + Math.cos(a) * 16, y - 3 + Math.sin(a) * 14, 8, 8, fur); } el(x, y - 10, 17, 12, fur); el(x, y + 2, 15, 13.5, '#f1d3b8'); [-9, 0, 9].forEach(d => el(x + d, y - 12, 7.5, 6.5, fur)); }
  else el(x, y, 19, 17, fur);
  if (kind === 'fox') { el(x - 9, y + 7, 9, 8, '#fff6ea'); el(x + 9, y + 7, 9, 8, '#fff6ea'); }
  if (kind === 'cat') { c.save(); c.beginPath(); c.ellipse(x, y, 19, 17, 0, 0, TAU); c.clip(); el(x - 14, y - 14, 13, 11, '#e8954c'); el(x + 15, y - 13, 12, 11, '#5f514d'); c.restore(); [-1, 1].forEach(d => { line(x + d * 14, y + 6, x + d * 23, y + 4, '#b9a99a', 1); line(x + d * 14, y + 8, x + d * 22, y + 9, '#b9a99a', 1); }); }
  if (kind === 'tanuki') { el(x - 8, y + 1, 7.5, 6, '#5d4a40', -.4); el(x + 8, y + 1, 7.5, 6, '#5d4a40', .4); el(x, y + 8, 9, 7, '#f0dfcb'); [-6, 6].forEach(d => el(x + d, y, 3.8, 4.2, '#fff')); }
  if (kind === 'penguin') { c.save(); c.beginPath(); c.ellipse(x, y, 19, 17, 0, 0, TAU); c.clip(); el(x - 7, y + 5, 10, 13, '#fff'); el(x + 7, y + 5, 10, 13, '#fff'); c.restore(); }
  if (kind === 'capy') { el(x, y + 7, 11, 8, mix(fur, '#ffffff', .18)); }
  face(x, y + 1, 1, '#3b2a2a', shut);
  if (kind === 'penguin') { poly([[x - 4.5, y + 5], [x + 4.5, y + 5], [x, y + 10.5]], '#ffab3d'); } else { el(x, y + 5.4, kind === 'capy' ? 5 : 2.4, kind === 'capy' ? 3 : 1.8, '#4a3431'); c.beginPath(); c.arc(x - 2.6, y + 8, 2.6, .1 * Math.PI, .9 * Math.PI); c.moveTo(x + 5.2, y + 8); c.arc(x + 2.6, y + 8, 2.6, .1 * Math.PI, .9 * Math.PI); c.strokeStyle = '#4a3431'; c.lineWidth = 1.2; c.stroke(); }
  // AIのしるし: 湯気のアンテナ
  const s = Math.sin(t * 2.2 + x * .01) * 2.5; if (kind === 'capy') { el(x, y - 21, 7, 6.4, '#ffc93c'); el(x - 2, y - 23, 2.2, 1.7, '#ffeb9b'); }
  const top = y - (kind === 'capy' ? 26 : 16); c.beginPath(); c.moveTo(x, top); c.bezierCurveTo(x + 5, top - 5, x - 5 + s, top - 9, x + s, top - 14); c.strokeStyle = '#5fc4c0'; c.lineWidth = 2.4; c.stroke(); el(x + s, top - 16, 3.4, 3.4, '#8ff0e4');
}
function humanHead(o, x, y, shut) {
  const L = o.look, sk = { alien: '#b9e6a8', kappa: '#8fcf7e', ghost: '#f4f7ff', yuki: '#f7fbff' }[L] || '#ffdcc2', hair = o.hair || { granny: '#d9d6e2', manga: '#5a4038', bungo: '#4b4a52', salary: '#33333f', kid: '#7a4b30', idol: '#f7a8c0', yuki: '#b8d4ec', kappa: '#4c8a4a', ghost: '#5a6080' }[L] || '#4a3a3a';
  if (L === 'yuki' || L === 'ghost' || L === 'idol') { rr(x - 19, y - 12, 38, 34, 14, hair); }
  if (L === 'granny') el(x, y - 19, 9, 8, hair);
  if (L === 'boss') el(x, y - 18, 8, 7, hair);
  el(x, y, 18, 17, L === 'ninja' ? '#3d4463' : sk);
  if (L === 'ninja') { rr(x - 14, y - 6, 28, 12, 6, '#ffdcc2'); }
  else if (L === 'alien') { [-1, 1].forEach(d => { line(x + d * 7, y - 14, x + d * 12, y - 26, sk, 3); el(x + d * 12, y - 27, 4, 4, '#ffcf5a'); }); el(x - 7, y + 1, 5, 6.4, '#27304d', .3); el(x + 7, y + 1, 5, 6.4, '#27304d', -.3); if (!shut) { el(x - 8, y - 1, 1.6, 1.8, '#fff'); el(x + 6, y - 1, 1.6, 1.8, '#fff'); } }
  else if (L === 'kappa') { for (let i = 0; i < 8; i++) { const a = Math.PI * (1 + i / 7); poly([[x + Math.cos(a) * 13, y - 4 + Math.sin(a) * 10], [x + Math.cos(a) * 24, y - 2 + Math.sin(a) * 14], [x + Math.cos(a + .3) * 14, y - 3 + Math.sin(a + .3) * 11]], hair); } el(x, y - 15, 11, 4.5, '#dff5fb'); el(x, y - 16, 8, 2.8, '#9adfe9'); }
  else if (L === 'mask') { rr(x - 18, y - 8, 36, 15, 7, '#2f3550'); el(x, y - 11, 17, 8, hair); }
  else { c.beginPath(); c.arc(x, y - 2, 18.5, Math.PI * 1.02, Math.PI * 1.98); c.quadraticCurveTo(x + 8, y - 12, x, y - 7); c.quadraticCurveTo(x - 9, y - 12, x - 18.5, y - 3); c.fillStyle = hair; c.fill(); if (L === 'manga') { [-14, -4, 7].forEach(d => el(x + d, y - 16, 7, 5, hair, d * .03)); } if (L === 'kid') { rr(x - 19, y - 18, 38, 10, 6, '#ffcf5a'); rr(x - 23, y - 10, 46, 4, 2, '#efb53a'); } }
  if (L !== 'alien') { if (L === 'mask') { [-6, 6].forEach(d => el(x + d, y, 3, 3.4, '#fff')); } face(x, y + 1, 1, '#3b2a2a', shut); }
  if (L !== 'ninja') { c.beginPath(); c.arc(x, y + 6.4, 2.8, .1 * Math.PI, .9 * Math.PI); c.strokeStyle = '#8a4a40'; c.lineWidth = 1.5; c.stroke(); }
  if (L === 'bungo') { el(x, y + 6, 6, 2, hair); } if (L === 'salary' || L === 'manga') { c.strokeStyle = '#444'; c.lineWidth = 1.4; [-6, 6].forEach(d => { c.beginPath(); c.arc(x + d, y + 1, 5, 0, TAU); c.stroke(); }); }
  if (L === 'ghost') poly([[x - 7, y - 16], [x, y - 25], [x + 7, y - 16]], '#fff'); if (L === 'idol') { el(x - 15, y - 11, 6, 4, '#ffcf5a', .6); el(x - 7, y - 16, 6, 4, '#ffcf5a', .6); }
}
// もちみみ: 垂れ耳のある、小さなもちもち。頭と胴の境目はなく、ひとつのかたまり。(x, y) は足もと、背は施設長の半分くらい
const MILK = '#ecd5bb', MILK2 = '#d6b697', PEACH = '#ffc9cb', CREAM = '#fff3e2';
const hopAt = p => { p -= Math.floor(p); return p < .55 ? Math.sin(p / .55 * Math.PI) : p < .8 ? -Math.sin((p - .55) / .25 * Math.PI) * .45 : 0; };   // ぽて(1) → むにっ(-.45) → ……(0)
function mimiEar(x, y, d, rot, back) { // 頭の側面に沿って、重さで垂れる幅広の耳。d: -1 左 / 1 右、rot: 外へ持ち上がる角度
  c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(-rot);
  c.beginPath(); c.moveTo(-5, 0); c.bezierCurveTo(-1, -3.6, 5, -1, 7.4, 6); c.bezierCurveTo(10.4, 14, 11.4, 25.4, 5.4, 26); c.bezierCurveTo(-.4, 26.4, -.4, 18, -.8, 12); c.bezierCurveTo(-1.2, 7.4, -3.6, 4, -5, 0); c.closePath(); c.fillStyle = MILK2; c.fill();
  const open = Math.max(0, Math.min(1, back)); if (open > .05) { c.globalAlpha *= open; el(5, 15.8, 3.5, 7.8, PEACH, -.12); c.globalAlpha /= open; }
  c.restore();
}
function mimiFace(x, y, shut) {        // 中央下寄りに、ちょこん
  if (shut) { c.strokeStyle = '#4a3431'; c.lineWidth = 1.5; c.lineCap = 'round'; [-5.4, 5.4].forEach(d => { c.beginPath(); c.arc(x + d, y - .8, 2.2, .1 * Math.PI, .9 * Math.PI); c.stroke(); }); }
  else [-5.4, 5.4].forEach(d => { el(x + d, y, 2, 2.5, '#2b2430'); el(x + d - .6, y - 1, .75, .8, '#fff'); });
  const a = c.globalAlpha; c.globalAlpha = a * .7; el(x - 9, y + 3.4, 2.8, 1.7, '#ff9d9d'); el(x + 9, y + 3.4, 2.8, 1.7, '#ff9d9d'); c.globalAlpha = a;
  c.beginPath(); c.arc(x - 1.2, y + 2.6, 1.2, 0, Math.PI); c.moveTo(x + 2.4, y + 2.6); c.arc(x + 1.2, y + 2.6, 1.2, 0, Math.PI); c.strokeStyle = '#8a5a52'; c.lineWidth = 1.1; c.lineCap = 'round'; c.stroke();
}
function mochi(w, h) {                 // 下ぶくれの、ころんとした輪郭
  c.beginPath(); c.moveTo(0, -h); c.bezierCurveTo(w * .8, -h, w * .98, -h * .66, w, -h * .34); c.bezierCurveTo(w * 1.08, -h * .04, w * .75, 0, 0, 0); c.bezierCurveTo(-w * .75, 0, -w * 1.08, -h * .04, -w, -h * .32); c.bezierCurveTo(-w * .98, -h * .66, -w * .8, -h, 0, -h); c.closePath();
}
function mimiBody(x, y, t, o = {}) {
  const scarf = ['#f28d9e', '#7fb7d8', '#ffc65c', '#9bcf9a'][S.mimi.suit || 0], shut = o.shut || (o.blink !== 0 && (t % 4.2) < .14), pose = o.pose || 'stand';
  const hat = hy => { if (YK.nyIndex() === 2) { rr(-8, hy - 6, 16, 7, 3, '#d8302f'); el(-4, hy - 2.6, 1.8, 1.8, '#ffd34d'); el(4, hy - 2.6, 1.8, 1.8, '#ffd34d'); } };
  if (pose === 'flop') {               // 畳にぺたーん。おもちがとけたところ
    const br = Math.sin(t * 1.6) * .6; el(x, y + 1, 34, 3, '#0000001c'); c.save(); c.translate(x, y);
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(d * 8, -13); c.bezierCurveTo(d * 18, -15, d * 36, -10, d * 38, -4); c.bezierCurveTo(d * 38, 1, d * 22, 1, d * 8, 0); c.closePath(); c.fillStyle = MILK2; c.fill(); el(d * 26, -4.6, 8.5, 2.6, PEACH, d * .12); });
    mochi(20, 18 + br); c.fillStyle = MILK; c.fill(); mimiFace(0, -7, (t % 9) > 1.6); hat(-17 - br); c.restore(); return;
  }
  if (pose === 'doze') {               // 耳のおふとん
    const br = Math.sin(t * 1.4) * .8; el(x, y + 1, 25, 3, '#0000001c'); c.save(); c.translate(x, y);
    c.beginPath(); c.moveTo(-6, -8); c.bezierCurveTo(-16, -9, -27, -7, -27, -2.5); c.bezierCurveTo(-27, 1, -14, 0, -4, 0); c.closePath(); c.fillStyle = PEACH; c.fill();
    c.save(); c.translate(1, 0); mochi(21, 21 + br); c.fillStyle = MILK; c.fill(); c.restore(); mimiFace(-6, -7.5, true);
    c.beginPath(); c.moveTo(2, -20 - br); c.bezierCurveTo(13, -23 - br, 24, -15, 25, -4); c.bezierCurveTo(25, 1, 17, 1, 12, 0); c.bezierCurveTo(7, -1, 8, -7, 7, -11); c.bezierCurveTo(6, -15, 3, -16, 2, -20 - br); c.closePath(); c.fillStyle = MILK2; c.fill();
    c.beginPath(); c.moveTo(4.6, -16.5); c.quadraticCurveTo(9.6, -10, 9.6, -3); c.strokeStyle = PEACH; c.lineWidth = 2; c.lineCap = 'round'; c.stroke(); hat(-20); c.restore(); return;
  }
  // ふだん・ぽてぽて・抱っこ待ち・抱っこ。耳は体より少し遅れて、ふよふよ動く
  const hug = pose === 'hug', p = pose === 'walk' ? t * (o.cad || 1.2) : 0, hop = hopAt(p), late = hopAt(p - .2), side = Math.floor(p) % 2 ? 1 : -1, tilt = Math.max(0, hop) * side * .09, lag = Math.max(0, late) * side * .16, idle = Math.sin(t * 2.2);
  const lift = hug ? -.02 + idle * .03 + (o.happy ? Math.abs(Math.sin(t * 6)) * .16 : 0) : o.want ? 1.5 + Math.sin(t * 5) * .16 : o.happy ? .5 + Math.sin(t * 13) * .32 : .02 + idle * .025 + (pose === 'walk' ? Math.max(0, late) * .42 : 0);
  if (!hug) el(x, y + 1, 17 - Math.max(0, hop) * 3, 3, '#00000022');
  c.save(); c.translate(x, y - Math.max(0, hop) * 4.5); c.rotate(tilt); c.scale(1 - hop * .07 - idle * .008, 1 + hop * .09 + idle * .012);
  const ears = () => [-1, 1].forEach(d => { if (!hug) return mimiEar(d * 12.4, -30.5, d, lift + d * lag, (lift - .15) * 2.2); c.save(); c.translate(d * 12.4, -26); c.scale(.76, .8); mimiEar(0, 0, d, lift, .55); c.restore(); });
  if (o.earsOnly) { ears(); c.restore(); return; }                                  // 抱っこ中の耳は、腕の手前にあとから描く
  [-1, 1].forEach(d => el(d * 6.5, hug ? .6 : -.6, 4, 2.4, MILK2));                 // 足は小さな突起
  mochi(18, 36); c.fillStyle = MILK; c.fill(); c.save(); c.clip(); el(0, 1, 10.5, 8, CREAM);
  c.beginPath(); c.moveTo(-20, -11.5); c.quadraticCurveTo(0, -4.5, 20, -11.5); c.strokeStyle = scarf; c.lineWidth = 3.8; c.stroke(); c.restore();
  poly([[3, -8], [9.5, -2.2], [3, -3.2]], scarf);
  if (!hug) [-1, 1].forEach(d => el(d * (o.want ? 15.5 : 13.5), o.want ? -14 - Math.sin(t * 5) : -6.5, 2.6, 3.2, o.want ? CREAM : MILK2, d * (o.want ? .7 : -.4)));   // 手も小さな突起
  mimiFace(0, -17.5, shut); if (!hug) ears(); hat(-35); c.restore();
}
function person(e, o) {   // o: {animal|human, coat, pose, name}
  const d = disp[e.id] || (disp[e.id] = { x: e.x, y: G0 }), act = e.act || {}, on = act.on, k = act.k, bath = on && act.p === 'bath' && ['bath', 'soak'].includes(k);
  let gy = e.cl != null ? G0 - (G0 - F1) * e.cl : e.fl ? F1 : G0, ty = gy - 3; if (bath) ty = 662; else if (e.fl === 0 && e.cl == null) ty += on && k === 'desk' && e.id === 'boss' ? -24 : on && k === 'cook' ? -16 : (o.z || 0);
  const k1 = 1 - Math.pow(.0004, YK.frameDt), jump = Math.abs(d.x - e.x) > 260; d.x = jump ? e.x : d.x + (e.x - d.x) * k1; d.y = jump ? ty : d.y + (ty - d.y) * k1;
  const x = d.x, walking = act.k && !on, ph = T * 9 + (o.seed || 0), bob = walking ? Math.abs(Math.sin(ph)) * 3.5 : Math.sin(T * 2 + (o.seed || 0)) * .8, y = d.y - bob;
  d.top = y - 66; const shut = ['sleep', 'nap'].includes(k) && on ? 1 : bath || (k === 'hug') || (k === 'pet' && on) ? 2 : (T * .9 + (o.seed || 0)) % 4 < .12 ? 1 : 0;
  const head = (hx, hy) => o.animal ? animalHead(o.animal, o.fur, hx, hy, shut) : humanHead(o, hx, hy, shut);
  if (bath) { if (o.animal === 'capy' || !o.animal) el(x, y + 8, 17, 16, o.animal ? o.fur : '#ffdcc2'); else el(x, y + 8, 17, 16, o.fur); head(x, y - 14); if (o.animal !== 'capy' && !['kappa', 'alien', 'kid'].includes(o.look)) { rr(x - 9, y - 38, 18, 8, 3, '#fff'); line(x - 7, y - 34, x + 7, y - 34, '#9ec4e0', 1.5); } d.top = y - 52; return; }
  if (on && (k === 'sleep' || k === 'nap') && !(e.id === 'boss')) {   // ふとん
    const u = d.y + 2; rr(x - 20, u - 13, 62, 13, 6, '#fff'); head(x - 14, u - 17); rr(x - 2, u - 21, 50, 21, 9, o.coat); rr(x - 2, u - 21, 11, 21, 6, '#fff'); el(x + 26, u - 11, 5, 5, '#ffffff66'); zzz(x, u - 40); d.top = u - 50; return;
  }
  const sit = on && ['rest', 'tea', 'dinner', 'breakfast', 'relax', 'sofa', 'nap', 'sleep'].includes(k), low = sit ? 9 : 0;
  el(x, d.y + 3, 17, 4, '#00000022');
  const by = y + low;
  if (o.animal === 'fox') { c.save(); c.translate(x - 13 * (e.dir || 1), by - 11); c.rotate((e.dir || 1) * (-.5 + Math.sin(T * 5) * .16)); el(-8 * (e.dir || 1), -4, 13, 7, o.fur); el(-16 * (e.dir || 1), -4, 6, 5, '#fff6ea'); c.restore(); }
  if (o.animal === 'tanuki') { el(x - 17 * (e.dir || 1), by - 10, 11, 7, '#7d6856', -.3); el(x - 22 * (e.dir || 1), by - 10, 5, 6, '#5d4a40'); }
  if (o.animal === 'cat') { c.beginPath(); c.moveTo(x - 10, by - 8); c.quadraticCurveTo(x - 28, by - 8, x - 25, by - 26 + Math.sin(T * 3) * 3); c.strokeStyle = '#e8954c'; c.lineWidth = 6; c.stroke(); }
  if (o.look !== 'ghost') { const f = walking ? Math.sin(ph) * 5 : 0, col = o.animal ? mix(o.fur, '#4a3226', .3) : '#6a4a3a'; el(x - 6 + f, d.y - 1, 6, 3.6, col); el(x + 6 - f, d.y - 1, 6, 3.6, col); }
  c.beginPath(); c.moveTo(x - 10, by - 28); c.quadraticCurveTo(x - 18, by - 12, x - 15, by - 3); c.quadraticCurveTo(x, by + (o.look === 'ghost' ? 5 + Math.sin(T * 4) * 3 : 1), x + 15, by - 3); c.quadraticCurveTo(x + 18, by - 12, x + 10, by - 28); c.closePath(); c.fillStyle = o.coat; c.fill();
  c.save(); c.clip(); c.fillStyle = '#00000014'; c.fillRect(x + 6, by - 32, 14, 36); if (o.animal) { poly([[x - 6, by - 30], [x + 6, by - 30], [x + 2, by], [x - 2, by]], '#fff8ea'); el(x - 10, by - 11, 3.4, 3.4, '#ffffffaa'); } else { poly([[x - 6, by - 30], [x, by - 17], [x + 6, by - 30]], '#fff8ea'); c.fillStyle = o.look === 'boss' ? '#ffcf5a' : '#ffffffbb'; c.fillRect(x - 20, by - 14, 40, 5); } c.restore();
  // 腕
  const ac = mix(o.coat, '#000000', .1), hand = o.animal ? o.fur : (o.look === 'kappa' ? '#8fcf7e' : o.look === 'alien' ? '#b9e6a8' : '#ffdcc2'); let a1 = .5, a2 = -.5;
  if (on && YK.isWork(k)) { a1 = 1.3 + Math.sin(T * 7) * .5; a2 = -1.3 - Math.sin(T * 7 + 1) * .5; } if (on && (k === 'quirk' && e.id === 'koharu')) a2 = -2.6 + Math.sin(T * 9) * .4; if (k === 'wait' || k === 'hug') { a1 = 1.5; a2 = -1.5; } if (walking) { a1 = .5 + Math.sin(ph) * .5; a2 = -.5 + Math.sin(ph) * .5; }
  const arm = (d, a) => { c.save(); c.translate(x + d * 11, by - 24); c.rotate(a); rr(-4.5, 0, 9, 15, 4.5, ac); el(0, 16, 4, 4, hand); c.restore(); };
  if (k === 'hug') {                     // 胸もとに、すっぽり
    const held = earsOnly => { c.save(); c.translate(x, by - 3); c.rotate(Math.sin(T * 1.3) * .035); c.scale(.86, .86); mimiBody(0, 0, T, { pose: 'hug', happy: (T % 5) < 2.4, shut: (T % 7) > 4, earsOnly }); c.restore(); };
    held(false); head(x, by - 44);
    [-1, 1].forEach(d => { c.beginPath(); c.moveTo(x + d * 14, by - 22); c.quadraticCurveTo(x + d * 29, by - 9, x + d * 9, by - 4.5); c.strokeStyle = ac; c.lineWidth = 8; c.lineCap = 'round'; c.stroke(); el(x + d * 6, by - 4, 3.6, 3.4, hand); }); held(true); if (Math.random() < .04) hearts.push({ x: x + (Math.random() - .5) * 40, y: by - 60, l: 1 }); }
  else { arm(-1, a1); arm(1, a2); head(x, by - 42); }
  if (on) tool(k, x, by, e);
  if (o.look === 'boss' && k !== 'hug') { rr(x - 9, by - 27, 0, 0, 0); }
  if (o.animal && (e.fat > 68)) { el(x + 19, by - 52 + (T * 6 % 6), 2.6, 4, '#8fd3ea'); }
  if (on && (k === 'nap' || k === 'sleep')) zzz(x, by - 64);
}
function tool(k, x, y) {
  if (k === 'room' || k === 'lobby') { const a = Math.sin(T * 7) * .25; c.save(); c.translate(x + 18, y - 22); c.rotate(-.35 + a); rr(-2, -6, 4, 26, 2, '#a9765a'); poly([[-6, 18], [6, 18], [9, 30], [-9, 30]], '#ffd77a'); c.restore(); }
  if (k === 'bath') { c.save(); c.translate(x + 18, y - 20); c.rotate(.5 + Math.sin(T * 3) * .3); rr(-2, -20, 4, 44, 2, '#c9a56a'); rr(-8, 22, 16, 7, 2, '#c9a56a'); c.restore(); }
  if (k === 'garden') { el(x + 22, y - 14, 8, 7, '#7fb7d8'); line(x + 28, y - 16, x + 36, y - 21, '#7fb7d8', 3); for (let i = 0; i < 3; i++) el(x + 38 + i * 2, y - 18 + ((T * 30 + i * 6) % 18), 1.4, 2.2, '#8fd3ea'); }
  if (k === 'cook') { rr(x + 14, y - 34 - Math.abs(Math.sin(T * 5)) * 7, 17, 4, 2, '#54474a'); }
  if (k === 'tea' || k === 'rest') { rr(x + 12, y - 20, 9, 9, 2, '#79b36b'); } if (k === 'desk') { rr(x + 12, y - 24, 12, 15, 1, '#fffdf4'); }
}
function zzz(x, y) { const t = (T * .5) % 1; c.globalAlpha = 1 - t; text('すや', x + 26 + t * 8, y + 6 - t * 14, 12, night > .4 ? '#fff' : '#5a5a80'); c.globalAlpha = 1; }
function sparrow(e) { const d = disp.helper || (disp.helper = { x: e.x, y: G0 }), gy = e.cl != null ? G0 - (G0 - F1) * e.cl : e.fl ? F1 : G0, k = 1 - Math.pow(.0004, YK.frameDt); d.x += (e.x - d.x) * k; d.y += (gy - 3 - d.y) * k; d.top = d.y - 44; const x = d.x, y = d.y - Math.abs(Math.sin(T * 10)) * 5; el(x, d.y + 3, 14, 4, '#00000022'); el(x, y - 15, 16, 15, '#a9714c'); el(x, y - 11, 11, 10, '#fff3df'); el(x - 14, y - 15, 5, 9, '#7d4f35', .3); el(x + 14, y - 15, 5, 9, '#7d4f35', -.3); face(x, y - 19, .8, '#3b2a2a', 0); poly([[x - 3, y - 16], [x + 3, y - 16], [x, y - 11]], '#ffab3d'); rr(x - 15, y - 33, 30, 7, 3, '#fff'); el(x, y - 30, 2.5, 2.5, '#d9483b'); }

/* ---- おかしなできごとの小道具 ---- */
function propBack() {
  const p = S.prop && S.prop.k; if (!p) return;
  if (p === 'ufo') { const x = 1330 + Math.sin(T * .7) * 26, y = 360 + Math.sin(T * 1.3) * 9; c.globalAlpha = .28; poly([[x - 26, y + 12], [x + 26, y + 12], [x + 110, 650], [x - 110, 650]], '#fff7a8'); c.globalAlpha = 1; el(x, y - 13, 32, 27, '#c5f2f0'); el(x, y - 10, 11, 12, '#8fcf7e'); face(x, y - 10, .7, '#27304d', 0, 0); el(x, y + 4, 74, 17, '#8e9bc4'); el(x, y, 70, 12, '#bcc6e6'); for (let i = -2; i <= 2; i++) el(x + i * 25, y + 6, 5, 4, (T * 3 | 0) % 5 === i + 2 ? '#fff' : '#ffcf5a'); }
  if (p === 'whale') { const t = (YK.S.prop.until - (S.D * 1440 + S.min)) / 200, x = 1330 - (1 - t) * 700, y = 300 - (1 - t) * 260 + Math.sin(T) * 8; c.globalAlpha = Math.min(1, t * 4) * .86; el(x, y, 105, 52, '#fff'); el(x + 88, y - 12, 44, 22, '#fff', -.5); el(x + 128, y - 48, 26, 11, '#fff', .5); el(x + 112, y - 56, 24, 11, '#fff', -1); el(x - 10, y + 48, 26, 12, '#fff', .4); el(x - 62, y - 2, 4, 5, '#6b7a99'); [0, 1, 2].forEach(i => el(x - 30 + (i - 1) * 15, y - 74 - (i % 2) * 10 - Math.sin(T * 3) * 4, 9, 9, '#fff')); c.globalAlpha = 1; }
}
function propMid() {
  const p = S.prop && S.prop.k; if (!p) return;
  if (p === 'tanuki') for (let i = 0; i < 6; i++) { const x = -110 + i * 38, y = 692 - Math.abs(Math.sin(T * 4 + i)) * 6; el(x, 694, 14, 4, '#00000022'); el(x, y - 13, 15, 15, '#96806c'); el(x, y - 10, 10, 10, '#f0dfcb'); animalHead('tanuki', '#96806c', x, y - 38, 2); el(x, y - 58, 8, 4, '#79b36b', .3); }
  if (p === 'futon') { const x = 330 + Math.abs((T * 90) % 900 - 450), y = 427 - Math.abs(Math.sin(T * 9)) * 9; el(x - 14, 427, 4, 6, '#7c5140'); el(x + 14, 427, 4, 6, '#7c5140'); rr(x - 34, y - 32, 68, 27, 10, '#fff'); rr(x - 34, y - 30, 48, 25, 9, '#f28d9e'); el(x + 21, y - 18, 2.4, 3, '#444'); el(x + 29, y - 18, 2.4, 3, '#444'); text('いやだー', x, y - 42, 14, '#6a3328'); }
  if (p === 'manju') { const k = 1 + Math.sin(T * 1.6) * .025; el(705, 632, 96, 7, '#00000022'); c.beginPath(); c.ellipse(705, 628, 98 * k, 88 / k, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#fff6e4'; c.fill(); el(705, 556, 34, 13, '#e6a35c'); face(705, 594, 2.2, '#5a3b32', 0); }
  if (p === 'snowman') { const x = 30; el(x, 686, 34, 7, '#00000022'); el(x, 660, 29, 27, '#fff'); el(x, 620, 21, 20, '#fff'); face(x, 618, 1, '#3b2a2a', 0); poly([[x, 622], [x + 17, 626], [x, 628]], '#ff8a3c'); rr(x - 21, 636, 42, 7, 3, '#d9483b'); rr(x - 12, 588, 24, 15, 3, '#4d5f86'); rr(x + 26, 660, 20, 26, 4, '#a9765a'); }
  if (p === 'bell') { const s = Math.sin(T * 1.4) * .06; c.save(); c.translate(1168, 470); c.rotate(s); line(0, -20, 0, 0, '#54474a', 4); c.beginPath(); c.moveTo(-26, 60); c.quadraticCurveTo(-26, 0, 0, 0); c.quadraticCurveTo(26, 0, 26, 60); c.closePath(); c.fillStyle = '#6f8f78'; c.fill(); c.restore(); rr(1126, 440, 84, 9, 3, '#7c5140'); text('ごぉーん', 1168 + Math.sin(T) * 6, 425, 17, '#fff'); }
}
function propBath() { if (!S.prop || S.prop.k !== 'monkey') return; [[1225, 1], [1256, .72]].forEach(([x, k], i) => { c.save(); c.translate(x, 645 + Math.sin(T * 1.5 + i)); c.scale(k, k); [-1, 1].forEach(d => el(d * 18, 0, 6, 6, '#c98f6b')); el(0, 0, 18, 17, '#a57552'); el(0, 3, 13, 12, '#ff9d8a'); face(0, 1, .9, '#3b2a2a', 2, 0); rr(-9, -24, 18, 8, 3, '#fff'); c.restore(); }); }

/* ---- 湯気と天気 ---- */
function puff(x, y, k = 1) { if (puffs.length < 90) puffs.push({ x, y, k, l: 0, d: 3 + Math.random() * 3, s: Math.random() * 9 }); }
function air(dt) {
  if (Math.random() < dt * 9) puff(1200 + Math.random() * 260, 640, 1); if (Math.random() < dt * 1.6) puff(900, 118, .8);
  for (let i = puffs.length - 1; i >= 0; i--) { const p = puffs[i]; p.l += dt / p.d; if (p.l >= 1) { puffs.splice(i, 1); continue; } c.globalAlpha = Math.sin(p.l * Math.PI) * .34; const r = (12 + p.l * 40) * p.k; el(p.x + Math.sin(p.s + p.l * 4) * 22 * p.k, p.y - p.l * 170 * p.k, r, r * .8, '#fff'); } c.globalAlpha = 1;
  for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.l -= dt * .55; h.y -= dt * 34; if (h.l <= 0) { hearts.splice(i, 1); continue; } c.globalAlpha = h.l; const s = 6; c.beginPath(); c.moveTo(h.x, h.y + s * 1.4); c.bezierCurveTo(h.x - s * 2.1, h.y, h.x - s, h.y - s * 1.5, h.x, h.y - s * .4); c.bezierCurveTo(h.x + s, h.y - s * 1.5, h.x + s * 2.1, h.y, h.x, h.y + s * 1.4); c.fillStyle = '#ff6b88'; c.fill(); } c.globalAlpha = 1;
}
function weather(dt, se) {
  const w = S.weather, n = calm ? 0 : { snow: S.snowDay ? 240 : 90, petal: 34, leaf: 26, rain: 110 }[w] || (YK.date().season === 'summer' && night > .5 ? 20 : 0);
  while (flakes.length < n) flakes.push({ x: Math.random(), y: Math.random(), s: .5 + Math.random(), r: Math.random() * 6 }); flakes.length = Math.min(flakes.length, n);
  for (const f of flakes) {
    const v = { snow: S.snowDay ? .085 : .05, petal: .045, leaf: .05, rain: .9 }[w] || 0; f.y += v * f.s * dt; f.x += (w === 'rain' ? -.05 : Math.sin(T + f.r) * .018) * dt; if (f.y > 1) { f.y = -.02; f.x = Math.random(); }
    const x = ((f.x % 1) + 1) % 1 * vw, y = f.y * vh; c.save(); c.translate(x, y);
    if (w === 'snow') el(0, 0, (S.snowDay ? 3.6 : 2.6) * f.s, (S.snowDay ? 3.6 : 2.6) * f.s, '#ffffffdd'); else if (w === 'rain') line(0, 0, -2, 12 * f.s, '#dcecf8aa', 1.3); else if (w === 'petal' || w === 'leaf') { c.rotate(T * f.s + f.r); el(0, 0, 5.5 * f.s, 3 * f.s, f.r > 3 ? se.leaf : se.leaf2); } else { c.globalAlpha = .5 + .5 * Math.sin(T * 2 + f.r * 5); el(Math.sin(T * .5 + f.r) * 30, 0, 3, 3, '#e8ff8a'); } c.restore();
  }
}
function bubbles(dt) {
  c.save(); const k = Math.max(1, .82 / cam.z), list = [...S.staff.filter(a => !a.away || a.leaving), ...S.guests, S.bossA, S.mimi, ...(S.helper ? [S.helper] : [])], used = [];
  for (const a of list) {
    if (!a.say) continue; if ((a.sayT -= dt * Math.max(1, (YK.speed || 1) / 2)) <= 0) { a.say = null; continue; }
    const d = disp[a.id]; if (!d || used.length >= 5) continue; const fs = 14 * k; c.font = `700 ${fs}px ${FONT}`; const w = c.measureText(a.say).width + 18 * k, h = 25 * k; let x = d.x, y = d.top - 14 * k;
    for (let t = 0; t < 4; t++) if (used.some(u => Math.abs(u.x - x) < (u.w + w) / 2 && Math.abs(u.y - y) < h)) y -= h + 2; used.push({ x, y, w });
    c.globalAlpha = Math.min(1, a.sayT * 2.5); rr(x - w / 2, y - h + 5 * k, w, h, 11 * k, '#fffdf6'); if (y > d.top - 24 * k) poly([[x - 5, y + 4 * k], [x + 5, y + 4 * k], [x, y + 11 * k]], '#fffdf6'); text(a.say, x, y - 2.5 * k, fs, '#4a3431'); c.globalAlpha = 1;
  }
  c.restore();
}

/* ---- 一枚を描く ---- */
const staffSpec = s => ({ animal: s.kind, fur: s.fur, coat: s.coat, seed: s.id.length * 1.7 + s.id.charCodeAt(0) });
const HUMAN = { look: 'boss', coat: '#44588c', hair: '#5b4a4e', z: 4 };
YK.draw = dt => {
  S = YK.S; YK.frameDt = dt; if (!calm) T += dt; else T += dt * .35;
  const h = S.min / 60; night = h < 5 || h >= 20 ? 1 : h < 7 ? 1 - (h - 5) / 2 : h > 17 ? (h - 17) / 3 : 0;
  const se = SEASON[YK.date().season];
  if (cam.auto && !cam.drag) { const f = S.hugging ? S.bossA : null, want = cam.title ? (vw > 860 ? 1050 : 800) : f ? disp.boss?.x ?? 800 : 800 + Math.sin(T * .06) * 520; cam.x += (want - cam.x) * Math.min(1, dt * .5); }
  else if (cam.tx != null) { cam.x += (cam.tx - cam.x) * Math.min(1, dt * 4); if (Math.abs(cam.tx - cam.x) < 1) cam.tx = null; }
  limit();
  c.setTransform(dpr, 0, 0, dpr, 0, 0); sky();
  c.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (vw / 2 - cam.x * cam.z), dpr * (vh / 2 - cam.y * cam.z));
  heavens(se); outside(se); bathBack(se);
  if (night > 0) { c.globalAlpha = night * .46; c.fillStyle = '#1d2458'; c.fillRect(-1400, -900, 4400, 3000); c.globalAlpha = 1; glow(-33, 540, 110, '#ffdf86', night * .6); glow(1172, 590, 120, '#ffdf86', night * .8); if (S.lv.bath >= 2) { glow(1486, 590, 130, '#ffdf86', night * .75); } glow(1330, 640, 190, '#aef0e4', night * .28); }
  propBack(); building(se); light();
  const ppl = [];
  S.guests.forEach(g => { const G = YK.guestByK[g.k]; ppl.push([g, { look: G.look, coat: G.cloth, seed: g.id * 1.3, z: 2 }]); });
  S.staff.forEach(a => { if (!a.away || a.leaving) ppl.push([a, staffSpec(YK.staffById[a.id])]); }); ppl.push([S.bossA, HUMAN]);
  const inBath = e => e.act && e.act.on && e.act.p === 'bath' && ['bath', 'soak'].includes(e.act.k), behind = e => e.act && e.act.on && ((e.act.p === 'desk' && e.id === 'boss' && e.act.k === 'desk') || (e.act.p === 'dining') || e.act.p === 'kitchen' || e.act.p === 'lounge');
  snowYard(); propMid();
  ppl.filter(p => inBath(p[0])).forEach(p => person(...p)); propBath(); propCapy(); bathFront(se); capyWalk();
  ppl.filter(p => !inBath(p[0]) && behind(p[0])).forEach(p => person(...p)); furnitureFront(se);
  ppl.filter(p => !inBath(p[0]) && !behind(p[0])).forEach(p => person(...p));
  if (S.helper) sparrow(S.helper);
  const l = S.mimi, d = disp.mimi || (disp.mimi = { x: l.x, y: G0 }), k = 1 - Math.pow(.0002, dt), ly = (l.cl != null ? G0 - (G0 - F1) * l.cl : l.fl ? F1 : G0) + (l.fl || l.cl != null ? 0 : 5); 
  const slow = l.act && !l.act.on && !['come', 'greet'].includes(l.act.k), cad = slow ? 1.2 : 2.8, beg = l.beg > S.D * 1440 + S.min;   // ゆっくりの時は、はねている間だけ進む
  const kx = Math.abs(l.x - d.x) > 260 ? 1 : slow && !beg ? (T * cad % 1 < .55 ? 1 - Math.pow(.004, dt) : 0) : k; d.x += (l.x - d.x) * kx; d.y += (ly - d.y) * (l.cl != null ? Math.max(kx, k * .5) : k);
  if (S.hugging) { d.x = disp.boss.x; d.top = (disp.boss.top || 0) - 6; } else { const a = l.act || {}, on = a.on, pose = on && a.k === 'flop' ? 'flop' : on && a.k === 'doze' ? 'doze' : a.k && !on && !beg ? 'walk' : 'stand';
    const want = beg || (a.k === 'come' && Math.abs(S.bossA.x - l.x) < 160) || (a.k === 'greet' && on), petted = S.staff.some(e => !e.away && e.act && e.act.k === 'pet' && e.act.on && Math.abs(e.x - l.x) < 60 && e.fl === l.fl);
    d.top = d.y - (pose === 'flop' || pose === 'doze' ? 24 : 40); mimiBody(d.x, d.y - (pose === 'doze' ? 12 : 0), T, { pose, want, cad, happy: petted || a.k === 'come' }); if (pose === 'doze') zzz(d.x - 6, d.y - 32); }
  air(calm ? 0 : dt); bubbles(dt);
  // 雪や花びらは建物の外だけに降らせる
  c.save(); c.beginPath(); c.rect(-1400, -2000, 4400, 5000); c.moveTo(98, 262); c.lineTo(98, 648); c.lineTo(1092, 648); c.lineTo(1092, 262); c.closePath(); c.clip('evenodd');
  c.setTransform(dpr, 0, 0, dpr, 0, 0); weather(dt, se); c.restore();
};
function limit() { const hw = vw / 2 / cam.z, a = -210, b = 1720; cam.x = hw * 2 > b - a ? (a + b) / 2 : Math.max(a + hw, Math.min(b - hw, cam.x)); const base = 832 - vh / 2 / cam.z; cam.y = vh / cam.z < 560 ? 700 - vh / 2 / cam.z : base; if (vh / cam.z > 1050) cam.y = 420 + (vh / cam.z - 1050) * .1; }
YK.zoomTo = (z, keep) => { cam.z = Math.max(Math.min(vw / 1860, 1), Math.min(1.7, z)); if (!keep) cam.tx = null; };
YK.fit = () => { const wide = vw / 1700; YK.zoomTo(Math.min(vh / 740, Math.max(wide, .56))); cam.x = 760; };
YK.resize = () => { dpr = Math.min(2, devicePixelRatio || 1); const r = cv.getBoundingClientRect(); vw = r.width || 1; vh = r.height || 1; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); };
YK.initScene = canvas => { cv = canvas; c = cv.getContext('2d'); YK.resize(); YK.fit(); };
YK.view = () => ({ vw, vh });
YK.hit = (px, py) => { const x = (px - vw / 2) / cam.z + cam.x, y = (py - vh / 2) / cam.z + cam.y; let best = null, bd = 44 * Math.max(1, .7 / cam.z); for (const id in disp) { const live = id === 'boss' || id === 'mimi' || S.staff.some(a => a.id === id && !a.away) || S.guests.some(g => String(g.id) === id); if (!live) continue; const d = disp[id], q = Math.hypot(d.x - x, (d.y - 30 - y) * .8); if (q < bd) { bd = q; best = id; } } return best; };
YK.look = id => { if (disp[id]) cam.tx = disp[id].x; };
// パネルや記録で使う顔アイコン
const cache = {};
YK.avatar = id => {
  if (cache[id]) return cache[id]; const oc = c, k = document.createElement('canvas'); k.width = k.height = 112; c = k.getContext('2d'); c.scale(2, 2); const s0 = S; S = YK.S; const s = YK.staffById[id], g = YK.guestByK[id];
  el(28, 28, 28, 28, s ? mix(s.coat, '#ffffff', .62) : g ? mix(g.cloth, '#ffffff', .6) : '#ffdfa0');
  if (id === 'mimi') { c.save(); c.translate(28, 51); c.scale(1.22, 1.22); mimiBody(0, 0, 1, { blink: 0 }); c.restore(); } else if (s) animalHead(s.kind, s.fur, 28, 33, 0, 0); else if (g) humanHead({ look: g.look }, 28, 32, 0); else humanHead(HUMAN, 28, 32, 2);
  c = oc; S = s0; const u = k.toDataURL(); if (id !== 'mimi') cache[id] = u; return u;
};
})();
