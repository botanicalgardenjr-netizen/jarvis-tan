// ゆけむりAI温泉郷 — シミュレーション本体。画面には触れません(Nodeでもそのまま動きます)。
(() => {
const YK = (globalThis.YK = globalThis.YK || {});
const clamp = (v, a = 0, b = 100) => Math.max(a, Math.min(b, v));
const HOUR = 60, DAY = 1440, YEAR = 84;          // ゆけむり暦: 1か月=7日、1年=12か月=84日
const DAILY_COST = 38500, CLOSED_COST = 33000, CAP = 4;
// 気分や満足は、高くなるほど上がりにくい
const up = (v, d) => clamp(d > 0 ? v + d * Math.min(1.2, (100 - v) / 38) : v + d);
let S = null;
const rnd = () => { S.seed = (S.seed + 0x6D2B79F5) | 0; let t = Math.imul(S.seed ^ (S.seed >>> 15), 1 | S.seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const range = (a, b) => a + rnd() * (b - a);

/* ---- 場所。fl:0=一階 1=二階 ---- */
const P = {
  out: { x: -210, fl: 0 }, gate: { x: -30, fl: 0 }, desk: { x: 262, fl: 0 }, lobby: { x: 185, fl: 0 }, sofa: { x: 372, fl: 0 },
  nest: { x: 405, fl: 0 }, dining: { x: 700, fl: 0 }, kitchen: { x: 965, fl: 0 }, garden: { x: 1140, fl: 0 }, bath: { x: 1330, fl: 0 }, view: { x: 1530, fl: 0 },
  room0: { x: 185, fl: 1 }, room1: { x: 335, fl: 1 }, room2: { x: 635, fl: 1 }, room3: { x: 785, fl: 1 }, lounge: { x: 970, fl: 1 }, landing: { x: 485, fl: 1 },
};
const STAIR0 = 440, STAIR1 = 545;                 // 階段の下と上のx
YK.PLACES = P; YK.STAIR = [STAIR0, STAIR1];
YK.PLACE_NAME = { out: '外', gate: '門の前', desk: '帳場', lobby: '玄関', sofa: 'ロビー', nest: 'もちみみの寝床', dining: '食堂', kitchen: '厨房', garden: '庭', bath: '露天風呂', view: '見晴らし台', room0: '松の間', room1: '竹の間', room2: '梅の間', room3: '菊の間', lounge: '休憩室', landing: '二階の廊下' };
YK.ROOM_NAMES = ['松', '竹', '梅', '菊'];

/* ---- 暦 ---- */
YK.date = (D = S.D) => { const d = ((D % YEAR) + YEAR) % YEAR, m = Math.floor(d / 7) + 1, dom = d % 7 + 1; return { m, dom, wd: '月火水木金土日'[d % 7], wi: d % 7, d, y: Math.floor((D - 72) / YEAR) + 1, season: m === 12 || m < 3 ? 'winter' : m < 6 ? 'spring' : m < 9 ? 'summer' : 'autumn' }; };
YK.dateText = D => { const d = YK.date(D); return `${d.m}月${d.dom}日(${d.wd})`; };
const NY_DAYS = [82, 83, 84, 85, 86];              // 12/6, 12/7(大晦日), 1/1, 1/2, 1/3
YK.NY_LABEL = ['12/6', '大晦日', '元日', '1/2', '1/3'];
const nyBase = D => { const d = D % YEAR; return d < 7 ? D - d - YEAR : D - d; };
const nyIndex = D => { const i = D - nyBase(D) - 82; return i >= 0 && i < 5 ? i : -1; };
YK.nyIndex = () => nyIndex(S.D);
// 本人の希望日(0=12/6 … 4=1/3)
YK.NY_WISH = { koharu: [1, 2], yunosuke: [2, 3], otama: [3, 4], soroban: [0, 4], mofu: [2, 4], shizuku: [0, 1] };

YK.suggestNY = () => ({ mode: ['mini', 'mini', 'closed', 'mini', 'mini'], off: YK.STAFF.reduce((o, s) => (o[s.id] = [...new Set([...YK.NY_WISH[s.id], 2])], o), {}), osechi: true, helper: true, self: true });
YK.nyForecast = plan => plan.mode.map((mode, i) => {
  const hands = YK.STAFF.filter(s => !plan.off[s.id].includes(i)).length + (plan.helper ? 1 : 0);
  const need = mode === 'closed' ? 0 : Math.max(1, (mode === 'open' ? 5 : 3) - (plan.osechi ? 1 : 0) - (plan.self ? 1 : 0));
  return { hands, need, short: Math.max(0, need - hands) };
});
YK.nyCanEdit = () => { const d = S.D % YEAR; return d >= 77 && (d < 81 || (d === 81 && S.min < 23 * HOUR)); };
YK.nyPlan = () => S.ny.base === nyBase(S.D) ? S.ny.plan : null;
YK.nyCost = p => (p.osechi ? 30000 : 0) + (p.helper ? 40000 : 0);

/* ---- はじめる ---- */
YK.newGame = (opt = {}) => {
  S = YK.S = {
    v: 1, seed: opt.seed ?? (Date.now() | 0), D: opt.yearEnd ? 80 : 72, min: 8 * HOUR, startD: opt.yearEnd ? 80 : 72,
    money: 620000, loan: 0, snack: 26, sup: 30, auto: true, rep: 62, boss: 68, love: 40,
    pace: 'normal', limit: 3, closedWd: 1, tomorrow: null, mode: 'open', helperToday: false, selfToday: false, osechiToday: false,
    lv: { bath: 1, rooms: 1, dining: 1, lounge: 1 }, q: { bath: 78, rooms: [80, 74, 82, 76], dining: 62, lobby: 76, garden: 72 },
    staff: YK.STAFF.map((s, i) => ({ id: s.id, x: P.lounge.x - 60 + i * 24, fl: 1, cl: null, joy: 66 + i * 2, fat: 26 + i * 4, act: null, think: [], praised: false, away: 0 })),
    guests: [], arrivals: [], gid: 1, leaves: [], cards: [], mods: {}, log: [], today: [], prop: null, weather: 'clear',
    bossA: { id: 'boss', x: P.desk.x, fl: 0, cl: null, act: null }, mimi: { id: 'mimi', x: P.nest.x - 60, fl: 0, cl: null, act: null, name: 'ゆず', suit: 0 },
    helper: null, hugging: false, hugMin: 0, hugTotal: 0, teaToday: 0, idle: 0, stamps: {}, oddCount: 0, seen: [], ny: {}, slackMin: 0, awakeMin: 1, dayGuest: [], journal: [], reviews: [],
  };
  dawn(true);
  log('おはようございます。きょうも湯けむりは、のんびりのぼっています。', null, 'day');
  return S;
};
// 以前の記録は、名前だけ新しい子に読みかえて引き継ぐ
YK.load = s => { S = YK.S = s.lovot ? JSON.parse(JSON.stringify(s).replace(/lovot/g, 'mimi').replace(/LOVOT/g, 'もちみみ').replace(/"k":"charge"/g, '"k":"doze"').replace(/巣で/g, '寝床で')) : s; return S; };

/* ---- 記録・効果 ---- */
let listeners = [];
YK.on = f => listeners.push(f);
const emit = (type, data) => listeners.forEach(f => f(type, data));
function log(text, who, kind = '') { S.log.unshift({ D: S.D, min: Math.floor(S.min), text, who: who || null, kind }); if (S.log.length > 140) S.log.length = 140; emit('log', S.log[0]); }
function stamp(k) { if (S.stamps[k] == null) { S.stamps[k] = S.D; log(`しおりに判子「${YK.STAMPS[k][0]}」を押した。`, null, 'stamp'); emit('stamp', k); } }
const mod = (k, base) => Object.keys(S.mods).reduce((v, m) => { const e = YK.MODS[m][k]; return e == null ? v : base === 1 ? v * e : v + e; }, base);
const present = () => S.staff.filter(a => !a.away);
const say = (a, t, sec = 4) => { if (a) { a.say = t; a.sayT = sec; } };
YK.say = say;
YK.applyFx = (fx, who) => {
  if (!fx) return;
  if (fx.money) S.money += fx.money;
  if (fx.snack) S.snack = clamp(S.snack + fx.snack, 0, 99);
  if (fx.sup) S.sup = clamp(S.sup + fx.sup, 0, 99);
  if (fx.rep) S.rep = clamp(S.rep + fx.rep);
  if (fx.boss) S.boss = up(S.boss, fx.boss);
  if (fx.love) S.love = up(S.love, fx.love);
  if (fx.guest) S.guests.forEach(g => g.sat = up(g.sat, fx.guest));
  if (fx.staff) S.staff.forEach(a => a.joy = up(a.joy, fx.staff));
  if (fx.fat) S.staff.forEach(a => a.fat = clamp(a.fat + fx.fat));
  if (fx.q) for (const k in fx.q) k === 'rooms' ? S.q.rooms = S.q.rooms.map(v => clamp(v + fx.q[k])) : S.q[k] = clamp(S.q[k] + fx.q[k]);
  if (fx.play) S.snowPlay = true;
  if (fx.close) { S.mode = 'closed'; S.arrivals = []; stamp('close'); }
  if (fx.mod) S.mods[fx.mod[0]] = fx.mod[1];
  const a = S.staff.find(s => s.id === who);
  if (fx.who && a) { a.joy = up(a.joy, (fx.who.joy || 0)); a.fat = clamp(a.fat + (fx.who.fat || 0)); }
};

/* ---- お手紙(提案・休暇・できごと) ---- */
const cardDef = c => c.t === 'prop' ? YK.PROPOSALS[c.k] : c.t === 'snow' ? YK.SNOW_CARD : YK.ODD[c.k];
const now = () => S.D * DAY + S.min;
function addCard(c) { if (S.cards.length >= 4 && c.t !== 'ny') return; c.id = S.gid++; c.exp = c.exp ?? now() + 9 * HOUR; S.cards.push(c); emit('card', c); }
YK.cardView = c => {
  if (['prop', 'odd', 'snow'].includes(c.t)) { const d = cardDef(c); return { who: d.who || d.from, tag: c.t === 'prop' ? '改善案' : c.t === 'snow' ? '大雪の日' : 'できごと', title: d.title, body: d.body, choices: d.c.map(x => [x[0], x[1]]), def: d.def }; }
  if (c.t === 'leave') return { who: c.who, tag: 'お休みの申請', title: `${YK.staffById[c.who].name}より、お休みのお願い`, body: c.text, choices: [['いってらっしゃい', 'あした1日お休み'], ['2日ゆっくりどうぞ', 'あしたから2日お休み'], ['少し先でもいい？', '3日後に1日お休み']], def: 0 };
  if (c.t === 'daikyu') return { who: 'soroban', tag: '代休の相談', title: 'お正月に働いた仲間へ代休を', body: `${c.ids.map(i => YK.staffById[i].name).join('、')}に、代わりのお休みはいかがでしょう。計算上も、気持ちの上でも、必要です。`, choices: [['もちろん', '順番に1日ずつお休み'], ['いっそ全員で休館', 'あした1日お休み']], def: 0 };
  if (c.t === 'otoshi') return { who: 'koharu', tag: '元日', title: 'お年玉、ありますか…？', body: '施設長、あけましておめでとうございます！ …あの、みんなが廊下に並んでいるのは、偶然です！', choices: [['ぽち袋をわたす', '費用 30,000円'], ['まんじゅう型お年玉', 'お茶菓子 6つ'], ['もちみみ抱っこ券', '本人の許可は取ってある']], def: 1 };
  if (c.t === 'ny') return { who: 'soroban', tag: '年末年始会議', title: 'お正月、だれがいつ休みましょう', body: '全員が休めて、宿もあったかいまま。そんな都合のいい表を、みんなで考えました。宿ごと休む手もあります。', choices: [['勤務表をひらく', '自分で決める'], ['みんなの案でいこう', '全員2日以上お休み']], def: 1 };
};
YK.answer = (id, i, auto) => {
  const ix = S.cards.findIndex(c => c.id === id); if (ix < 0) return null;
  const c = S.cards[ix], v = YK.cardView(c);
  let text = '';
  if (c.t === 'ny' && i === 0 && !auto) return { open: 'ny' };
  S.cards.splice(ix, 1);
  if (['prop', 'odd', 'snow'].includes(c.t)) { const ch = cardDef(c).c[i]; YK.applyFx(ch[2], v.who); text = ch[3]; }
  if (c.t === 'leave') {
    const a = S.staff.find(s => s.id === c.who), n = YK.staffById[c.who].name, from = i === 2 ? S.D + 3 : S.D + 1;
    YK.grantLeave(c.who, from, i === 1 ? 2 : 1);
    a.joy = up(a.joy, [8, 14, 1][i]);
    text = [`${n}は小さく跳ねて、もう荷造りをはじめた。`, `${n}は「2日も…！」と言って、しばらく廊下をうろうろした。`, `${n}は3日後のカレンダーに、花まるをつけた。`][i];
    if (!auto && i < 2) stamp('leave');
  }
  if (c.t === 'daikyu') { if (i === 1) { S.tomorrow = 'closed'; S.staff.forEach(a => a.joy = up(a.joy, 6)); text = 'お正月のあとのお正月がやってくる。'; } else { c.ids.forEach((w, k) => YK.grantLeave(w, S.D + 1 + k, 1)); text = '順番に、少し遅れたお正月へ。'; } }
  if (c.t === 'otoshi') { if (i === 0) { S.money -= 30000; YK.applyFx({ staff: 10 }); text = '全員が両手で受け取った。そろばんは中身を見ずに抱きしめた。'; } if (i === 1) { YK.applyFx({ snack: -6, staff: 7 }); text = '「あんこの額が大きい」と好評だった。'; } if (i === 2) { YK.applyFx({ staff: 8, boss: 4, love: 5 }); text = 'もちみみは全員に順番に抱っこされ、たいへん満足そうだった。'; } }
  if (c.t === 'ny') { YK.setNY(YK.suggestNY()); text = 'みんなで考えた勤務表が、休憩室に貼り出された。'; }
  const pre = auto ? `施設長が考えている間に、みんなで相談して「${v.choices[i][0]}」に決めた。` : '';
  log(pre + text, v.who, c.t);
  emit('answer', { text: pre + text, who: v.who, auto });
  return { text };
};
YK.grantLeave = (id, from, days) => { for (let d = from; d < from + days; d++) if (!S.leaves.some(l => l.id === id && l.D === d)) S.leaves.push({ id, D: d }); };
YK.setNY = plan => {
  const b = nyBase(S.D), again = S.ny.base === b && S.ny.plan; if (again) S.money += YK.nyCost(S.ny.plan);   // 書き直しは差額だけ
  S.ny = { base: b, plan, stage: 'set' }; S.money -= YK.nyCost(plan);
  S.leaves = S.leaves.filter(l => nyIndex(l.D) < 0);
  YK.STAFF.forEach(s => { const a = S.staff.find(x => x.id === s.id), got = plan.off[s.id]; got.forEach(i => YK.grantLeave(s.id, b + NY_DAYS[i], 1)); if (!again) a.joy = up(a.joy, YK.NY_WISH[s.id].filter(i => got.includes(i)).length * 4 - (got.length ? 0 : 6)); });
  S.cards = S.cards.filter(c => c.t !== 'ny');
};

/* ---- 一日のはじまり(朝6時) ---- */
function modeFor(D) {
  const i = nyIndex(D);
  if (i >= 0 && S.ny.plan && S.ny.base === nyBase(D)) return S.ny.plan.mode[i];
  return YK.date(D).wi === S.closedWd ? 'closed' : 'open';
}
YK.modeTomorrow = () => S.tomorrow || modeFor(YK.nextDay());
YK.nextDay = () => S.min < 6 * HOUR ? S.D : S.D + 1;
function dawn(first) {
  const d = YK.date(), i = nyIndex(S.D), ny = S.ny.plan && S.ny.base === nyBase(S.D) && i >= 0 ? S.ny.plan : null;
  S.mode = S.tomorrow || modeFor(S.D);
  if (S.tomorrow === 'closed') { stamp('close'); S.boss = up(S.boss, 3); }
  S.tomorrow = null;
  S.helperToday = !!(ny && ny.helper); S.selfToday = !!(ny && ny.self); S.osechiToday = !!(ny && ny.osechi);
  if (!first) S.money -= S.mode === 'closed' ? CLOSED_COST : DAILY_COST;
  for (const k in S.mods) if (--S.mods[k] <= 0) { delete S.mods[k]; if (k !== 'yuzu') log(`「${YK.MODS[k].name}」の期間が終わった。`, null); }
  // お休みと、お帰り
  S.staff.forEach(a => {
    const off = S.leaves.some(l => l.id === a.id && l.D === S.D), n = YK.staffById[a.id].name;
    if (off && !a.away) { a.away = 1; a.leaving = true; a.act = null; log(`${n}がお休みに出かけた。いってらっしゃい。`, a.id, 'leave'); }
    else if (off) a.away++;
    else if (a.away) {
      a.away = 0; a.leaving = false; a.x = P.out.x; a.fl = 0; a.cl = null; a.act = null; S.snack = clamp(S.snack + 3, 0, 99);
      log(`${n}が帰ってきた。おみやげは「${pick(YK.SOUVENIR)}」。`, a.id, 'leave'); say(a, 'ただいま戻りました！');
    }
    a.praised = false;
  });
  S.leaves = S.leaves.filter(l => l.D >= S.D);
  if (S.hugMin < 5) S.love = clamp(S.love - .6);
  S.hugMin = 0; S.teaToday = 0; S.slackMin = 0; S.awakeMin = 1; S.dayGuest = [];
  S.weather = d.season === 'winter' ? pick(['snow', 'snow', 'clear', 'cloud']) : d.season === 'spring' ? pick(['petal', 'petal', 'clear', 'rain']) : d.season === 'summer' ? pick(['clear', 'clear', 'rain', 'cloud']) : pick(['leaf', 'leaf', 'clear', 'rain']);
  if (i === 2) S.weather = 'clear';
  // 冬は大雪の日がある(12/5はかならず)
  S.snowDay = d.season === 'winter' && i !== 2 && !first && (d.d === 81 || rnd() < .2); S.snowPlay = false;
  if (S.snowDay) { S.weather = 'snow'; stamp('snow'); const t = '大雪の日。山も屋根も橋も、ぜんぶ同じ白になった。'; log(t, 'shizuku', 'odd'); emit('toast', t); }
  // ご予約
  S.arrivals = [];
  if (S.mode !== 'closed') {
    const lim = S.mode === 'mini' ? Math.min(2, S.limit) : S.limit;
    const want = 1.1 + S.rep / 100 * 2.6 + (d.wi >= 4 ? .8 : 0) + (i >= 0 ? 1 : 0) + range(-.7, .7);
    const n = clamp(Math.round(want), 1, Math.min(CAP, lim));
    const pool = YK.GUESTS.filter(g => !(g.k === 'yuki' && d.season !== 'winter'));
    for (let k = 0; k < n; k++) { const g = pool.splice(Math.floor(rnd() * pool.length), 1)[0]; S.arrivals.push({ k: g.k, t: (first ? 9 : 14) * HOUR + 10 + k * range(35, 65) }); }
  }
  if (!first) log(S.mode === 'closed' ? '本日休館。湯も、ふとんも、みんなも、きょうはお休み。' : S.mode === 'mini' ? `きょうは小さく営業。ご予約は${S.arrivals.length}組だけ。` : `きょうのご予約は${S.arrivals.length}組。`, null, 'day');
  if (S.auto && !first) autoOrder();
  if (S.money < 0) { S.money += 300000; S.loan += 300000; log('商店街の「ゆるり頼母子講」が30万円を貸してくれた。利子は、まんじゅうの笑顔だけでいいらしい。', 'soroban', 'money'); }
  else if (S.loan > 0 && S.money > 420000) { S.loan -= 20000; S.money -= 20000; }
  // きょう起こること
  S.today = [];
  const plan = (h, k) => S.today.push({ t: h * HOUR, k });
  const quiet = i >= 0;
  if (!quiet && !first && rnd() < .5) plan(range(9, 12), 'prop');
  if (first) plan(9.6, 'prop');
  if (S.snowDay) plan(7.5, 'snow');
  if (d.d === 80 || d.d === 8) plan(13.5, 'capy');
  else if (rnd() < (quiet ? .2 : .42)) plan(range(12, 17), 'odd');
  if (rnd() < .8) plan(range(10, 20), 'ambient');
  if (!quiet && d.d < 80) plan(range(10, 13), 'leave');
  if (d.d >= 77 && d.d < 82 && S.ny.base !== nyBase(S.D) && !S.cards.some(c => c.t === 'ny')) S.today.push({ t: Math.max(S.min + 25, 8.5 * HOUR), k: 'ny' });
  if (i === 1) plan(20.5, 'soba');
  if (i === 2) { plan(6.6, 'sunrise'); plan(10, 'otoshi'); }
  if (d.d === 3) plan(9, 'nyend');
  if (d.d === 77) log('山から雪のにおいがしてきた。もうすぐ年末年始です。', 'shizuku');
  if (S.D - S.startD >= YEAR) stamp('year');
}
function autoOrder() {
  const o = [];
  if (S.snack < 14) { S.snack += 20; S.money -= 9000; o.push('お茶菓子'); }
  if (S.sup < 14) { S.sup += 20; S.money -= 11000; o.push('備品'); }
  if (o.length) log(`しずくが${o.join('と')}を注文した。発注書は五・七・五だった。`, 'shizuku');
}
function showOdd(k) {
  const e = YK.ODD[k]; if (!S.seen.includes(k)) S.seen.push(k);
  addCard({ t: 'odd', k }); if (e.prop) S.prop = { k: e.prop[0], from: now(), until: now() + e.prop[1] };
  log(`できごと：${e.title}`, e.from, 'odd'); if (k === 'capy') stamp('capy'); if (++S.oddCount >= 5) stamp('odd');
}
const ODD_EVENTS = {
  prop() { const ks = Object.keys(YK.PROPOSALS).filter(k => !S.seen.includes(k) && !S.staff.find(a => a.id === YK.PROPOSALS[k].who).away); if (!ks.length) { S.seen = S.seen.filter(k => YK.ODD[k]).slice(-3); return; } const k = pick(ks); S.seen.push(k); addCard({ t: 'prop', k }); },
  odd() {
    const w = YK.date().season === 'winter', can = k => !YK.ODD[k].winter || w;
    let ks = Object.keys(YK.ODD).filter(k => !S.seen.includes(k) && can(k));
    if (!ks.length) { S.seen = S.seen.filter(k => YK.PROPOSALS[k]); ks = Object.keys(YK.ODD).filter(can); }
    showOdd(S.stamps.capy == null ? 'capy' : pick(ks));
  },
  capy() { showOdd('capy'); },
  snow() { addCard({ t: 'snow', k: 'snow', exp: now() + 5 * HOUR }); },
  ambient() { const e = pick(YK.AMBIENT.filter(e => e[1] !== 'moon' || S.min > 17 * HOUR)); YK.applyFx(e[2]); log(e[0], null, 'odd'); if (e[1]) S.prop = { k: e[1], from: now(), until: now() + 200 }; emit('toast', e[0]); },
  leave() {
    const c = present().filter(a => !S.leaves.some(l => l.id === a.id) && !S.cards.some(k => k.t === 'leave')).sort((a, b) => b.fat - a.fat)[0];
    if (c && rnd() < .12 + Math.max(0, c.fat - 32) / 70) addCard({ t: 'leave', who: c.id, text: pick(YK.LEAVE_REASONS[c.id]) });
  },
  ny() { if (!YK.nyPlan()) addCard({ t: 'ny', exp: nyBase(S.D) * DAY + 81 * DAY + 20 * HOUR }); },
  soba() { YK.applyFx({ guest: 6, staff: 5, boss: 6 }); S.prop = { k: 'bell', until: now() + 230 }; const t = '年越しそばの湯気と、除夜の鐘。もちみみは鐘が鳴るたびに首をかしげている。'; log(t, 'otama', 'ny'); emit('toast', t); },
  sunrise() { YK.applyFx({ guest: 6, staff: 5, boss: 8, fat: -4 }); S.prop = { k: 'sunrise', until: now() + 200 }; const t = 'あけましておめでとうございます。初日の出が、湯けむりを金色にした。'; log(t, null, 'ny'); emit('toast', t); },
  otoshi() { addCard({ t: 'otoshi' }); },
  nyend() {
    const p = S.ny.plan; if (!p || S.ny.stage === 'done' || S.ny.base !== nyBase(S.D)) return;
    S.ny.stage = 'done'; stamp('ny');
    const rested = YK.STAFF.filter(s => p.off[s.id].length >= 2).length; if (rested === 6) stamp('nyrest');
    const f = YK.nyForecast(p), short = f.reduce((a, x) => a + x.short, 0), closed = p.mode.filter(m => m === 'closed').length;
    const ids = YK.STAFF.filter(s => p.off[s.id].length < 2).map(s => s.id); if (ids.length) addCard({ t: 'daikyu', ids });
    const lines = [closed === 5 ? '宿ごと、まるごと5日間お休みにした。湯も人も、しんから温まった。' : closed ? `${closed}日は休館、残りは小さな灯りをともし続けた。` : '5日間、灯りを絶やさなかった。',
      rested === 6 ? '全員が2日以上休めた。帰ってきた顔が、みんなつやつやしている。' : `${6 - rested}人が十分に休めていない。代休の相談が届いています。`,
      short ? '人手の足りない日があり、少し無理をさせた。来年はもっと頼ろう。' : '無理をした日は、一日もなかった。'];
    S.boss = up(S.boss, (rested === 6 ? 10 : 3)); log('年末年始のまとめが届いた。' + lines[1], 'soroban', 'ny');
    emit('nyend', { lines, rested, closed });
  },
};

/* ---- 移動 ---- */
function walk(a, dt, sp = 9) {
  const t = P[a.act.p], tx = t.x + (a.act.dx || 0); let left = sp * dt;
  while (left > .01) {
    if (a.cl != null) {                       // 階段の途中 (0=下 1=上)
      const dir = t.fl ? 1 : -1; a.cl += dir * left / 170; left = 0;
      if (a.cl >= 1) { a.cl = null; a.fl = 1; a.x = STAIR1; } else if (a.cl <= 0) { a.cl = null; a.fl = 0; a.x = STAIR0; } else a.x = STAIR0 + (STAIR1 - STAIR0) * a.cl;
      a.dir = dir; return false;
    }
    const goal = a.fl === t.fl ? tx : a.fl ? STAIR1 : STAIR0, d = goal - a.x;
    if (Math.abs(d) > left) { a.x += Math.sign(d) * left; a.dir = Math.sign(d); return false; }
    a.x = goal; left -= Math.abs(d);
    if (a.fl === t.fl) return true;
    a.cl = a.fl ? 1 : 0;
  }
  return false;
}
const start = (a, k, p, dur, label, extra) => { a.act = { k, p, dur, label, on: false, dx: 0, ...extra }; };
const WORK = { room: 1, bath: 1, cook: 1, desk: 1, lobby: 1, garden: 1 };
YK.isWork = k => !!WORK[k];

/* ---- 従業員の頭のなか: 行動ごとに「したさ」を点数にして選ぶ ---- */
const doing = (k, p, me) => S.staff.some(a => a !== me && !a.away && a.act && a.act.k === k && (!p || a.act.p === p));
function decide(a) {
  const c = YK.staffById[a.id], h = S.min / HOUR, f = a.fat / 100, open = S.mode !== 'closed' || S.guests.length > 0;
  if (h >= 22.6 || h < 6) { start(a, 'sleep', 'lounge', 999, 'ぐっすり眠る', { dx: (YK.STAFF.indexOf(c) - 2.5) * 30 }); return; }
  const pace = S.pace === 'brisk' ? 1.4 : S.pace === 'slow' ? .8 : 1, leis = S.pace === 'brisk' ? .5 : S.pace === 'slow' ? 1.35 : 1;
  const W = pace * c.dil * (1.05 - f * .85) * (open ? 1 : .22) * (S.selfToday ? .8 : 1), L = [];
  const add = (k, p, s, dur, label, dx) => L.push({ k, p, s: s * range(.82, 1.18) * (a.last === k ? .72 : 1), dur, label, dx: dx || 0 });
  const need = q => Math.max(0, 94 - q) / 50;
  S.q.rooms.forEach((q, i) => { const used = S.guests.some(g => g.room === i && g.act && g.act.p === 'room' + i && g.act.on); add('room', 'room' + i, need(q) * W * c.skill.room * (used ? .1 : 1) * (doing('room', 'room' + i, a) ? .15 : 1), 45, `${YK.ROOM_NAMES[i]}の間をととのえる`, -30); });
  add('bath', 'bath', need(S.q.bath) * W * c.skill.bath * (doing('bath', 0, a) ? .3 : 1), 50, 'お湯の手入れをする', -175);
  add('cook', 'kitchen', need(S.q.dining) * 1.25 * W * c.skill.cook * (doing('cook', 0, a) ? .3 : 1), 55, 'ごはんの支度をする', range(-40, 40));
  add('lobby', 'lobby', need(S.q.lobby) * .8 * W * c.skill.lobby * (doing('lobby', 0, a) ? .2 : 1), 35, '玄関をきれいにする', range(-40, 60));
  add('garden', 'garden', need(S.q.garden) * .8 * W * c.skill.garden * (doing('garden', 0, a) ? .2 : 1), 40, '庭の世話をする', range(-25, 40));
  if (S.guests.some(g => g.phase === 'in')) add('desk', 'desk', 1.5 * W * c.skill.desk * (doing('desk', 0, a) ? .1 : 1), 40, 'お客さまをお迎えする', 40);
  const g = S.guests.filter(g => g.phase === 'stay' && g.act && g.act.on && !['sleep', 'bath'].includes(g.act.k) && !g.act.p.startsWith('room'));
  if (g.length) { const t = g[Math.floor(rnd() * g.length)]; add('gchat', t.act.p, .55 * c.soc * mod('chat', 1) * leis * (1 - f * .8), 28, 'お客さまとおしゃべり', (t.act.dx || 0) + 34); L[L.length - 1].g = t.id; }
  add('rest', 'lounge', (Math.pow(f, 1.4) * 2.3 * c.rest + S.lv.lounge * .04) * leis, 55, 'こたつでひと休み', range(-75, 60));
  if (S.snack > 0) add('tea', 'lounge', (.2 + f * .6) * leis, 35, 'お茶とお菓子', range(-75, 60));
  if (h > 12 && h < 16) add('nap', 'lounge', (f * .9 * c.rest + (S.mods.napTime ? .8 : 0)) * leis, 50, 'お昼寝', range(-75, 60));
  if (h < 13.5 || h > 20.5) add('soak', 'bath', (.18 + f * .8) * leis * (open ? .8 : 1.8), 50, 'ひとっ風呂', range(-90, 90));
  const pal = present().filter(b => b !== a && b.act && b.act.on && b.act.k !== 'sleep' && b.act.p !== 'bath');
  if (pal.length) { const b = pick(pal); add('chat', b.act.p, .34 * c.soc * mod('chat', 1) * leis, 24, `${YK.staffById[b.id].name}と立ち話`, (b.act.dx || 0) + 32); }
  if (!S.hugging && !S.mimi.cl && S.mimi.act) add('pet', S.mimi.act.p, .33 * leis, 20, `${S.mimi.name}をなでる`, (S.mimi.act.dx || 0) + 26);
  add('quirk', a.id === 'yunosuke' ? 'bath' : a.id === 'otama' ? 'kitchen' : a.id === 'soroban' ? 'view' : a.id === 'koharu' ? 'gate' : a.id === 'shizuku' ? 'garden' : 'landing', .3 * leis * (open ? 1 : 1.6), 28, c.quirk[0], a.id === 'yunosuke' ? 172 : 0);
  if (!open) add('stroll', 'view', .4, 45, '景色を眺める', range(-50, 20));
  L.sort((x, y) => y.s - x.s);
  const tot = L.slice(0, 3).reduce((s, x) => s + x.s, 0) || 1;
  a.think = L.slice(0, 3).map(x => [x.label, Math.round(x.s / tot * 100)]);
  const b = L[0]; a.last = b.k; start(a, b.k, b.p, b.dur * range(.85, 1.2), b.label, { dx: b.dx, g: b.g });
}
function stepStaff(a, dt) {
  if (a.away) { if (a.leaving) { if (!a.act || a.act.k !== 'go') start(a, 'go', 'out', 1, 'お出かけ'); if (walk(a, dt, 11)) a.leaving = false; } else { a.fat = clamp(a.fat - .045 * dt); a.joy = up(a.joy, .006 * dt); } return; }
  const c = YK.staffById[a.id], h = S.min / HOUR, night = h >= 22.6 || h < 6;
  if (!a.act || (night && a.act.k !== 'sleep') || (!night && a.act.k === 'sleep')) decide(a);
  const t = a.act, work = WORK[t.k];
  if (!night) { S.awakeMin += dt; if (!work) S.slackMin += dt; }
  if (!t.on) { a.fat = clamp(a.fat + .025 * dt); if (walk(a, dt)) { t.on = true; if (rnd() < .2) { const own = { rest: 'rest', nap: 'rest', quirk: 'quirk', gchat: 'chat', chat: 'chat' }[t.k], best = work && c.skill[t.k] >= 1.5; if (own || work) say(a, pick(own ? c.lines[own] : best ? c.lines.work : YK.WORK_LINES[t.k])); } if (t.k === 'tea' && S.snack > 0) S.snack--; } return; }
  t.dur -= dt;
  const paceF = S.pace === 'brisk' ? 1.45 : S.pace === 'slow' ? .75 : 1;
  if (work) {
    const sp = .4 * c.skill[t.k] * mod('work', 1) * (S.pace === 'brisk' ? 1.3 : S.pace === 'slow' ? .85 : 1) * (1.1 - a.fat / 160) * dt;
    if (t.k === 'room') { const i = +t.p[4]; S.q.rooms[i] = clamp(S.q.rooms[i] + sp); } else if (t.k === 'desk') S.q.lobby = clamp(S.q.lobby + sp * .2); else S.q[t.k === 'cook' ? 'dining' : t.k] = clamp(S.q[t.k === 'cook' ? 'dining' : t.k] + sp);
    a.fat = clamp(a.fat + .19 * paceF * mod('fat', 1) * dt * (S.selfToday ? .8 : 1));
  } else {
    const lv = 1 + (S.lv.lounge - 1) * .22, r = { sleep: (.01 + a.fat * .00095) * lv, rest: .1 * lv, nap: .13 * lv, tea: .07 * lv, soak: .1, chat: .02, pet: .03, quirk: .01, gchat: -.025, stroll: .06 }[t.k] || 0;
    a.fat = clamp(a.fat - r * dt); a.joy = up(a.joy, ({ soak: .02, pet: .035, chat: .025, quirk: .025, tea: .02, gchat: .012 }[t.k] || 0) * dt);
    if (t.k === 'gchat') { const g = S.guests.find(g => g.id === t.g); if (g) g.sat = up(g.sat, .07 * dt * (g.want === 'talk' ? 1.6 : g.want === 'quiet' ? .6 : 1)); }
    if (t.k === 'pet') S.love = up(S.love, .0025 * dt);
  }
  if (t.dur <= 0 || (work && t.k !== 'desk' && (t.k === 'room' ? S.q.rooms[+t.p[4]] : S.q[t.k === 'cook' ? 'dining' : t.k]) >= 99)) a.act = null;
}

/* ---- お客さん ---- */
function stepGuest(g, dt) {
  const h = S.min / HOUR, G = YK.guestByK[g.k];
  if (g.phase === 'gone') return;
  if (g.phase === 'in') {
    if (!g.act) start(g, 'checkin', 'desk', 18, '宿帳に記入', { dx: -38 });
    if (!g.act.on) { if (walk(g, dt, 8)) { g.act.on = true; say(g, 'お世話になります', 2.5); } return; }
    if ((g.act.dur -= dt) <= 0) {
      const snack = S.snack > 0; if (snack) S.snack--; g.sat = up(g.sat, (snack ? 3 : -4) + (S.q.lobby - 60) / 14); if (!snack) note(g, 'お茶菓子がなかったのが少し心残り', -4);
      const m = S.mimi; if (m.act && m.act.k === 'greet' && m.act.on) { g.sat = up(g.sat, 3); S.love = up(S.love, .5); say(g, pick(['わ、ふかふか', 'この子も宿の人？', '耳、長いですね…', 'もう来てよかった']), 3); }
      g.phase = 'stay'; g.act = null;
    }
    return;
  }
  if (g.D < S.D && h >= g.leaveH && g.phase === 'stay' && h < 22) {
    g.phase = 'out'; start(g, 'leave', 'out', 0, 'お帰り'); checkout(g);
  }
  if (g.phase === 'out') { if (walk(g, dt, 9)) g.phase = 'gone'; return; }
  const night = h >= 22 || h < 7;
  if (g.act && night && g.act.k !== 'sleep' && g.act.k !== 'bath') g.act = null;
  if (g.act && !night && g.act.k === 'sleep') { finish(g); g.act = null; }
  if (!g.act) {
    const room = 'room' + g.room, L = [];
    const add = (k, p, s, dur, label, dx) => L.push([s * range(.7, 1.3) * (g.did[k] ? .35 : 1), k, p, dur, label, dx]);
    if (night) start(g, 'sleep', room, 999, 'おやすみ中', { dx: 22 });
    else {
      const meal = (h >= 17.3 && h < 21 && !g.did.dinner) || (h >= 7 && h < 9.5 && !g.did.breakfast);
      if (meal) start(g, h > 12 ? 'dinner' : 'breakfast', 'dining', 45, 'お食事', { dx: -90 + g.room * 58 });
      else {
        add('bath', 'bath', G.want === 'bath' ? 1.5 : 1, 55, '温泉にとっぷり', -90 + g.room * 58); add('relax', room, G.want === 'quiet' ? 1.1 : .6, 50, 'お部屋でごろごろ', 10);
        add('sofa', 'sofa', G.want === 'talk' ? 1.1 : .5, 35, 'ロビーでくつろぐ', -20 + g.room * 16); add('stroll', 'view', G.want === 'quiet' ? .9 : .5, 40, '景色を眺める', -40 + g.room * 24);
        L.sort((a, b) => b[0] - a[0]); const b = L[0]; start(g, b[1], b[2], b[3], b[1] === 'relax' && rnd() < .6 ? `窓から${YK.VIEW[g.room]}を眺める` : b[4], { dx: b[5] });
      }
    }
  }
  const t = g.act;
  if (!t.on) { if (walk(g, dt, 8)) { t.on = true; if (rnd() < .3 && t.k !== 'sleep') say(g, pick(G.say)); } return; }
  if (t.k === 'bath') { S.q.bath = clamp(S.q.bath - .12 * dt); }
  if (t.k === 'relax' || t.k === 'sleep') S.q.rooms[g.room] = clamp(S.q.rooms[g.room] - .075 * dt);
  if (!S.mimi.cl && S.mimi.fl === g.fl && Math.abs(S.mimi.x - g.x) < 50) g.sat = up(g.sat, .02 * dt);
  if ((t.dur -= dt) <= 0) { finish(g); g.act = null; }
}
function note(g, t, v) { g.notes.push([t, v]); }
function finish(g) {
  const k = g.act.k, G = YK.guestByK[g.k]; g.did[k] = 1; let v = 0;
  const w = x => G.want === x ? 1.6 : 1, tired = (S.staff.reduce((s, a) => s + a.fat, 0) / 6 - 40) / 9;
  if (k === 'bath') { v = ((S.q.bath + mod('bath', 0) - 66) / 6 + S.lv.bath * 1.4) * w('bath'); if (S.sup > 0) S.sup--; else { v -= 6; note(g, 'タオルが足りず、風で乾かした', -6); } note(g, v > 3 ? 'お湯が、しみじみよかった' : 'お湯の手入れが追いついていない様子', v); }
  if (k === 'dinner' || k === 'breakfast') { v = ((S.q.dining + (S.osechiToday ? 22 : 0) + mod('meal', 0) - 60) / 7 + S.lv.dining * 1.2) * w('meal'); S.q.dining = clamp(S.q.dining - (S.osechiToday ? 5 : 16)); note(g, v > 3 ? 'ごはんのおかわりが止まらなかった' : 'ごはんは少し急ごしらえの味', v); }
  if (k === 'sleep') { v = ((S.q.rooms[g.room] + mod('quiet', 0) - 58) / 7 + S.lv.rooms * 1.4) * w('quiet'); note(g, v > 3 ? 'ふとんから出るのに一時間かかった' : 'お部屋が少し落ち着かなかった', v); }
  if (k === 'relax' || k === 'stroll') v = (2 + mod('quiet', 0) / 5 + (S.q.garden - 60) / 20) * w('quiet');
  if (k === 'sofa') v = 1.5 * w('talk');
  if (S.pace === 'brisk') { v -= 1.9; if (rnd() < .3) note(g, '皆さん、少し忙しそうでした', -3); }
  if (S.pace === 'slow') v += .6;
  g.sat = up(g.sat, v - Math.max(0, tired));
}
function checkout(g) {
  g.sat = up(g.sat, mod('guest', 0));
  const pay = Math.round((19500 + (S.lv.bath + S.lv.rooms + S.lv.dining - 3) * 2300) * (.75 + g.sat / 270) / 100) * 100;
  S.money += pay; S.sup = clamp(S.sup - 1, 0, 99); S.rep = clamp(S.rep + (g.sat - S.rep) * .1); S.dayGuest.push(g.sat);
  g.notes.sort((a, b) => g.sat >= 60 ? b[1] - a[1] : a[1] - b[1]);
  const nt = g.notes[0] ? g.notes[0][0] : 'また来ます', name = YK.guestByK[g.k].name;
  S.reviews.unshift({ k: g.k, sat: Math.round(g.sat), text: nt, D: S.D }); S.reviews.length = Math.min(8, S.reviews.length);
  log(`${name}がお帰りに。宿帳に「${nt}」。`, null, 'guest'); say(g, g.sat > 72 ? 'また来ます！' : 'お世話になりました');
}

/* ---- 施設長ともちみみ ---- */
YK.hug = () => {
  if (S.hugging || (S.mimi.act && S.mimi.act.k === 'come')) { stopHug(); return; }
  start(S.bossA, 'wait', S.bossA.fl ? 'landing' : 'desk', 40, '両手をひろげて待つ', { dx: 40 }); if (!S.bossA.fl && S.bossA.x > 430) { S.bossA.act.p = 'garden'; S.bossA.act.dx = 0; }
  start(S.mimi, 'come', S.bossA.act.p, 60, 'まっしぐら', { dx: S.bossA.act.dx }); S.mimi.user = true; say(S.bossA, 'おいで');
};
function stopHug() { if (S.hugging) say(S.mimi, 'もきゅ〜'); S.hugging = false; S.bossA.act = null; S.mimi.act = null; }
YK.bossDo = k => { if (S.hugging) stopHug(); const b = S.bossA;
  if (k === 'tea') { start(b, 'tea', 'sofa', 40, 'お茶をすする', { dx: -20 }); say(b, 'どれ、一服'); }
  if (k === 'soak') { start(b, 'soak', 'bath', 55, 'ひとっ風呂', { dx: 30 }); say(b, '視察です。視察'); }
  if (k === 'nap') { start(b, 'nap', 'sofa', 60, 'うたた寝', { dx: -20 }); say(b, '目を閉じて考えます'); } };
function stepBoss(dt) {
  const b = S.bossA, l = S.mimi, h = S.min / HOUR, night = h >= 23 || h < 6;
  if (S.hugging) {
    S.hugMin += dt; S.hugTotal += dt; const ease = S.hugMin < 90 ? 1 : .35;
    S.boss = up(S.boss, .13 * ease * (S.mimi.user ? 1 : .35) * dt); S.love = up(S.love, .035 * ease * (S.mimi.user ? 1 : .2) * dt);
    if (S.hugMin >= 60) stamp('hug30');
    l.x = b.x; l.fl = b.fl; l.cl = b.cl;
    if (!S.mimi.user && (b.act.dur -= dt) <= 0 || night) stopHug();
    if (rnd() < .006 * dt) say(l, pick(['もきゅ', 'ぱたぱた', '（あたたかい）', 'ぷぅ…']), 3);
    return;
  }
  if (night && !(b.act && b.act.k === 'sleep')) start(b, 'sleep', 'sofa', 999, 'おやすみ中', { dx: -20 });
  if (!night && b.act && b.act.k === 'sleep') b.act = null;
  if (!b.act) {
    const r = rnd();
    if (r < .34) start(b, 'desk', 'desk', range(50, 110), pick(['帳簿をながめる（眺めるだけ）', '判子をみがく', '湯のみの茶柱をさがす']));
    else if (r < .5) start(b, 'tea', 'sofa', 40, 'お茶をすする', { dx: -20 });
    else if (r < .68) start(b, 'look', pick(['garden', 'view', 'dining', 'landing']), 35, 'のんびり見回り');
    else if (r < .8 && h > 9) start(b, 'soak', 'bath', 50, 'ひとっ風呂', { dx: 30 });
    else if (r < .92) { start(b, 'wait', 'desk', 40, '両手をひろげて待つ', { dx: 40 }); start(l, 'come', 'desk', 60, 'まっしぐら', { dx: 40 }); l.user = false; }
    else start(b, 'nap', 'sofa', 45, 'うたた寝', { dx: -20 });
  }
  const t = b.act; if (!t.on) { if (walk(b, dt, 8)) t.on = true; } else { t.dur -= dt; const v = { tea: S.teaToday < 3 ? .04 : .01, soak: .04, nap: .03, look: .015, sleep: .004 }[t.k] || 0; S.boss = up(S.boss, v * dt); if (t.dur <= 0) { if (t.k === 'tea') { S.teaToday++; if (S.snack > 0) S.snack--; } b.act = null; } }
}
function stepMimi(dt) {
  const l = S.mimi, h = S.min / HOUR; if (S.hugging) return;
  const night = h >= 22 || h < 6.5;
  // お客さんが着いたら、寝ていても起き上がって玄関へ。両手を広げて抱っこ待ち
  const coming = !night && S.guests.some(g => g.phase === 'in');
  if (coming && !(l.act && ['come', 'greet'].includes(l.act.k))) { if (l.act && l.act.on && ['flop', 'doze'].includes(l.act.k)) say(l, 'むくっ', 2); start(l, 'greet', 'lobby', 999, '耳をもちあげて、抱っこ待ち', { dx: -25 }); l.user = false; }
  if (!coming && l.act && l.act.k === 'greet') l.act = null;
  if (!l.act || (night && !['doze', 'come'].includes(l.act.k))) {
    const free = [0, 1, 2, 3].filter(i => !S.guests.some(g => g.room === i));
    if (night || rnd() < .14) start(l, 'doze', 'nest', night ? 999 : 45, '自分の耳をおふとんにして、すやすや');
    else if (YK.stats().slack > 45 && free.length && rnd() < .55) start(l, 'flop', 'room' + pick(free), range(60, 100), '畳に耳をひろげて、ぺたーん', { dx: 0 });
    else if (S.snowDay && rnd() < .5) start(l, 'roam', 'garden', range(30, 60), '雪に耳のあとをつける', { dx: range(-20, 40) });
    else { const who = rnd() < .45 ? S.bossA : pick(present().concat([S.bossA])), p = who && who.act && !['bath', 'out'].includes(who.act.p) ? who.act.p : pick(['lobby', 'dining', 'sofa', 'landing', 'garden']); start(l, 'roam', p, range(18, 40), pick(['ぽてぽてついて歩く', 'じっと見つめる', '自分の耳をちょっと踏む', 'なにかを拾う']), { dx: ((who && who.act && who.act.dx) || 0) - 34 }); }
  }
  if (!night && l.act.k === 'doze' && l.act.dur > 500) l.act = null;
  if (!l.act) return;
  const t = l.act, b = S.bossA;
  // 施設長が通りかかると、立ち止まって耳を持ち上げ、抱っこ待ち
  if (t.k === 'roam' && l.cl == null && b.cl == null && b.fl === l.fl && Math.abs(b.x - l.x) < 130 && !(b.act && ['bath', 'sleep', 'nap', 'soak'].includes(b.act.k)) && now() > (l.beg || 0) + 50) { l.beg = now() + 22; say(l, '（だっこ？）', 2.5); }
  if (l.beg > now() && t.k === 'roam') return;
  if (l.beg > now()) l.beg = now();
  if (!t.on) { if (walk(l, dt, t.k === 'come' ? 20 : t.k === 'greet' ? 15 : t.k === 'roam' ? 3.5 : 5.5)) { t.on = true; if (rnd() < .15) say(l, t.k === 'flop' ? 'ぺたーん' : t.k === 'greet' ? '（だっこ？）' : pick(['もきゅ', 'むいむい', '（だっこ？）', 'ぷぅ'])); } return; }
  if (t.k === 'come') { const b = S.bossA; if (b.act && b.act.k === 'wait' && b.act.on) { S.hugging = true; b.act.k = 'hug'; b.act.label = `${l.name}を抱っこ中`; b.act.dur = 45; if (l.user) stamp('hug'); say(b, pick(['よしよし', 'あったかいなあ', '重さがちょうどいい', '耳まで抱っこ'])); emit('hug'); } else if (!b.act || b.act.k !== 'wait') l.act = null; return; }
  if ((t.dur -= dt) <= 0) l.act = null;
}
function stepHelper(dt) {
  if (S.helperToday && !S.helper && S.min > 7 * HOUR && S.min < 21 * HOUR) { S.helper = { id: 'helper', x: P.out.x, fl: 0, cl: null, act: null }; log('商店街のスズメさんが、お手伝いに来てくれた。', null, 'ny'); }
  const a = S.helper; if (!a) return;
  if (!S.helperToday || S.min >= 21 * HOUR || S.min < 7 * HOUR) { if (!a.act || a.act.k !== 'go') start(a, 'go', 'out', 1, 'また来ます'); if (walk(a, dt, 11)) S.helper = null; return; }
  if (!a.act) { const o = [['bath', 'bath', S.q.bath, -175], ['cook', 'kitchen', S.q.dining, 0], ['lobby', 'lobby', S.q.lobby, 20], ...S.q.rooms.map((q, i) => ['room', 'room' + i, q, -30])].sort((x, y) => x[2] - y[2])[0]; start(a, o[0], o[1], 45, 'ちゅんちゅんお手伝い', { dx: o[3] }); }
  if (!a.act.on) { if (walk(a, dt)) { a.act.on = true; if (rnd() < .3) say(a, 'ちゅん！'); } return; }
  const k = a.act.k, sp = .8 * dt; if (k === 'room') { const i = +a.act.p[4]; S.q.rooms[i] = clamp(S.q.rooms[i] + sp); } else { const q = k === 'cook' ? 'dining' : k; S.q[q] = clamp(S.q[q] + sp); }
  if ((a.act.dur -= dt) <= 0) a.act = null;
}

/* ---- 指標 ---- */
YK.stats = () => {
  const avg = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
  const guest = S.guests.filter(g => g.phase === 'stay' || g.phase === 'in').length ? avg(S.guests.map(g => g.sat)) * .5 + S.rep * .5 : S.rep;
  const staff = avg(S.staff.map(a => a.joy)), fat = avg(S.staff.map(a => a.fat)), q = avg([S.q.bath, avg(S.q.rooms), S.q.dining, S.q.lobby, S.q.garden]);
  const cash = clamp((S.money - S.loan) / 7000, 0, 100), sustain = clamp(cash * .4 + (100 - fat) * .35 + q * .25);
  const all = [guest, staff, S.boss, sustain];
  return { guest, staff, boss: S.boss, sustain, fat, quality: q, cash, slack: (S.slackMin + 100) / (S.awakeMin + 200) * 100, harmony: Math.min(...all) * .5 + avg(all) * .5 };
};
function dayEnd() {
  const s = YK.stats(), g = S.dayGuest;
  const line = S.mode === 'closed' ? pick(['休むと、湯気の音が聞こえる。', '何も起きなかった。とてもよい一日だった。', '看板を裏返しただけで、山が近くなった。']) : s.fat > 62 ? 'みんな少しお疲れのよう。あしたは休んでもいい。' : s.slack > 45 ? '手のあいた時間に、いちばんいいことが起きた。' : pick(['湯が冷める前に、いい話がひとつあった。', 'きょうも誰かが、廊下で笑っていた。', '特別なことはない。それが自慢の宿です。']);
  S.journal.unshift({ D: S.D, guest: s.guest, staff: s.staff, boss: s.boss, sustain: s.sustain, mode: S.mode, line, money: S.money }); if (S.journal.length > 30) S.journal.length = 30;
  log('きょうの日誌：' + line, null, 'day');
  if (s.slack > 45 && S.mode !== 'closed') stamp('slack');
  if (Math.min(s.guest, s.staff, s.boss, s.sustain) >= 70) stamp('balance');
  if (S.staff.every(a => a.fat < 30)) stamp('fresh');
  if (S.love >= 90) stamp('love');
}

/* ---- 時間をすすめる (dt: ゲーム内の分) ---- */
YK.tick = total => { while (total > 0) { const dt = Math.min(2, total); total -= dt; step(dt); } };
function step(dt) {
  const prev = S.min; S.min += dt; S.idle += dt;
  if (S.min >= DAY) { S.min -= DAY; S.D++; }
  const cross = h => prev < h * HOUR && S.min >= h * HOUR;
  if (cross(6)) dawn();
  if (cross(21.8)) dayEnd();
  if (S.idle >= DAY) stamp('idle');
  for (let i = S.today.length - 1; i >= 0; i--) if (S.min >= S.today[i].t && S.min >= 6 * HOUR) { const e = S.today.splice(i, 1)[0]; ODD_EVENTS[e.k](); }
  for (let i = S.arrivals.length - 1; i >= 0; i--) if (S.min >= S.arrivals[i].t && S.min >= 6 * HOUR) {
    const room = [0, 1, 2, 3].find(r => !S.guests.some(g => g.room === r && g.phase !== 'out' && g.phase !== 'gone')); if (room == null) continue;
    const a = S.arrivals.splice(i, 1)[0], G = YK.guestByK[a.k];
    S.guests.push({ id: S.gid++, k: a.k, want: G.want, x: P.out.x, fl: 0, cl: null, act: null, phase: 'in', room, sat: 52 + range(-4, 6), did: {}, notes: [], D: S.D, leaveH: range(9.6, 10.8) });
    log(`${G.name}が到着。${YK.ROOM_NAMES[room]}の間へ。`, null, 'guest');
  }
  for (const c of [...S.cards]) if (now() >= c.exp) YK.answer(c.id, YK.cardView(c).def, true);
  if (S.prop && now() >= S.prop.until) S.prop = null;
  const closed = S.mode === 'closed' ? 1 : 0;
  S.q.bath = clamp(S.q.bath - .02 * dt + closed * .04 * dt); S.q.lobby = clamp(S.q.lobby - .035 * dt + closed * .035 * dt); S.q.garden = clamp(S.q.garden - .03 * dt + closed * .035 * dt);
  S.q.rooms = S.q.rooms.map(q => clamp(q - .012 * dt + closed * .035 * dt)); S.q.dining = clamp(S.q.dining - .02 * dt);
  // 気分は、疲れ・働き方・休憩室・お客さんの笑顔へゆっくり寄っていく
  const ni = nyIndex(S.D), short = ni >= 0 && S.ny.plan && S.ny.base === nyBase(S.D) ? YK.nyForecast(S.ny.plan)[ni].short : 0;
  for (const a of S.staff) {
    const goal = 66 + (42 - a.fat) * .8 + S.lv.lounge * 2.5 + (S.pace === 'brisk' ? -9 : S.pace === 'slow' ? 4 : 0) + mod('joy', 0) + (S.rep - 60) * .12;
    a.joy = clamp(a.joy + (clamp(goal) - a.joy) * .0012 * dt); stepStaff(a, dt); if (short && !a.away) a.fat = clamp(a.fat + .02 * short * dt);
  }
  if (short) S.guests.forEach(g => g.sat = clamp(g.sat - .012 * short * dt));
  S.guests.forEach(g => stepGuest(g, dt)); if (S.guests.some(g => g.phase === 'gone')) S.guests = S.guests.filter(g => g.phase !== 'gone');
  stepBoss(dt); stepMimi(dt); stepHelper(dt);
  const st = S.staff.reduce((s, a) => s + a.joy, 0) / 6, bg = 34 + st * .3 + S.rep * .15 + (S.money > 150000 ? 3 : -8) + S.love * .06 + mod('boss', 0);
  S.boss = clamp(S.boss + (clamp(bg) - S.boss) * .0011 * dt);
}

/* ---- 施設長の判断 ---- */
YK.set = (k, v) => { S[k] = v; };
YK.praise = id => { const a = S.staff.find(s => s.id === id); if (a.praised || a.away) return; a.praised = true; a.joy = up(a.joy, 6); a.fat = clamp(a.fat - 3); S.boss = up(S.boss, 1); say(a, pick(['えへへ', 'もう一回言ってください', 'その言葉、保存しました', '（しっぽが止まらない）'])); };
YK.restNext = id => { const D = YK.nextDay(); if (S.leaves.some(l => l.id === id && l.D === D)) S.leaves = S.leaves.filter(l => !(l.id === id && l.D === D)); else YK.grantLeave(id, D, 1); };
YK.order = k => { const c = k === 'snack' ? 9000 : 11000; if (S.money < c || S[k] > 79) return false; S.money -= c; S[k] += 20; return true; };
YK.upgrade = k => { const u = YK.UPGRADES[k], lv = S.lv[k]; if (lv >= 3 || S.money < u.cost[lv]) return false; S.money -= u.cost[lv]; S.lv[k]++; stamp('up'); log(`${u.name}が「${u.lv[lv]}」になった。`, null, 'money'); S.staff.forEach(a => a.joy = up(a.joy, (k === 'lounge' ? 8 : 2))); return true; };
})();
