// 実行: node yukemuri/test.js   (依存パッケージなし)
const assert = require('node:assert/strict');
require('./js/data.js'); require('./js/sim.js');
const YK = globalThis.YK;
const play = (seed, days, cfg = {}, each) => { const S = YK.newGame({ seed }); Object.assign(S, cfg); const a = [0, 0, 0, 0]; let n = 0; for (let i = 0; i < days * 72; i++) { YK.tick(20); each && each(S); const s = YK.stats(); for (const k in s) assert.ok(Number.isFinite(s[k]), k); if (S.min > 480 && S.min < 1300) { n++; [s.guest, s.staff, s.boss, s.fat].forEach((v, j) => a[j] += v); } } return { S, guest: a[0] / n, staff: a[1] / n, boss: a[2] / n, fat: a[3] / n }; };

// 何もしなくても一年つづき、不幸にならない
const idle = play(1, 90);
assert.ok(idle.guest > 55 && idle.staff > 60 && idle.boss > 60 && idle.S.loan === 0);
assert.ok(idle.S.stamps.idle && idle.S.stamps.ny && idle.S.stamps.nyrest && idle.S.stamps.year);

// 効率化は儲かるが、幸福は下がる
const brisk = play(1, 60, { pace: 'brisk', limit: 4, closedWd: -1 }), calm = play(1, 60);
assert.ok(brisk.S.money > calm.S.money && brisk.staff < calm.staff && brisk.guest < calm.guest && brisk.fat > calm.fat);

// 休みつづけても終わらず、みんなは元気になる
const rest = play(2, 30, {}, S => { S.tomorrow = 'closed'; });
assert.ok(rest.fat < calm.fat && rest.staff > calm.staff && rest.S.money > 0 && rest.S.stamps.close);

// すべてのお手紙の、すべての選択肢が答えられる
for (const [t, set] of [['prop', YK.PROPOSALS], ['odd', YK.ODD]]) for (const k in set) for (let i = 0; i < set[k].c.length; i++) {
  const S = YK.newGame({ seed: 3 }); S.cards = [{ id: 999, t, k, exp: 1e9 }]; const v = YK.cardView(S.cards[0]);
  assert.ok(YK.staffById[v.who] && v.choices[v.def]); assert.ok(YK.answer(999, i).text); assert.equal(S.cards.length, 0);
  const m = set[k].c[i][2].mod; if (m) assert.ok(YK.MODS[m[0]]); YK.tick(3000);
}

// もちみみの抱っこ・解除
{ const S = YK.newGame({ seed: 4 }); YK.tick(60); YK.hug(); YK.tick(80); assert.ok(S.hugging && S.stamps.hug != null); const b = S.boss; YK.tick(60); assert.ok(S.boss > b); YK.hug(); assert.ok(!S.hugging); }

// 休暇: その日は不在で、翌朝帰ってくる
{ const S = YK.newGame({ seed: 5 }); YK.restNext('mofu'); YK.tick(1440); const m = S.staff.find(a => a.id === 'mofu'); assert.ok(m.away); YK.tick(1440); assert.ok(!m.away); }

// 年末年始: 案は全員2日以上休み・人手も足りる。書き直しで二重に払わない。全館休みもできる
{ const S = YK.newGame({ seed: 6, yearEnd: true }), p = YK.suggestNY(); assert.ok(YK.STAFF.every(s => p.off[s.id].length >= 2) && YK.nyForecast(p).every(f => !f.short));
  const m = S.money; YK.setNY(p); YK.setNY(p); assert.equal(S.money, m - YK.nyCost(p));
  let helped = false; while (S.D < 84) { YK.tick(20); helped ||= !!S.helper; } assert.ok(helped); YK.tick(600); assert.equal(S.mode, 'closed'); YK.tick(1440 * 4); assert.ok(S.stamps.nyrest); }
{ const S = YK.newGame({ seed: 6, yearEnd: true }), p = YK.suggestNY(); p.mode = p.mode.map(() => 'closed'); YK.setNY(p); while (S.D < 82) YK.tick(20); YK.tick(1440); for (let i = 0; i < 4 * 72; i++) { assert.equal(S.guests.length, 0); YK.tick(20); } }

// 途中の記録から、同じ続きが遊べる
{ YK.newGame({ seed: 8 }); YK.tick(5000); const s = JSON.stringify(YK.S); YK.tick(3000); const a = JSON.stringify(YK.S); YK.load(JSON.parse(s)); YK.tick(3000); assert.equal(JSON.stringify(YK.S), a); }
// 12/4にカピバラ、12/5は大雪。大雪の日の3つの選択肢と、臨時休館
for (let i = 0; i < 3; i++) { const S = YK.newGame({ seed: 11 + i, yearEnd: true }); let capy = false; while (S.D < 81 || S.min < 8 * 60) { YK.tick(5); capy ||= !!S.prop && S.prop.k === 'capy'; } assert.ok(capy && S.stamps.capy != null && S.snowDay && S.weather === 'snow');
  const card = S.cards.find(x => x.t === 'snow'); assert.ok(card); YK.answer(card.id, i); if (i === 0) assert.ok(S.snowPlay); if (i === 1) assert.ok(S.mods.yukimi); if (i === 2) { assert.equal(S.mode, 'closed'); YK.tick(600); assert.ok(!S.guests.some(g => g.D === S.D)); } YK.tick(3000); }

// もちみみ: お客さんが着く間は玄関で抱っこ待ち。余白のある日は畳でぺたーん。夜は耳のおふとん
{ const S = YK.newGame({ seed: 9 }), seen = {}; let x0 = null; for (let i = 0; i < 6000; i++) { YK.tick(4); const m = S.mimi.act; if (S.mimi.beg > S.D * 1440 + S.min) { seen.beg = 1; if (x0 != null) assert.equal(S.mimi.x, x0); x0 = S.mimi.x; } else x0 = null; if (m && m.on) { seen[m.k] = 1; if (m.k === 'greet') assert.ok(S.guests.some(g => g.phase === 'in')); if (m.k === 'flop') assert.ok(m.p.startsWith('room')); } } assert.ok(seen.beg && seen.greet && seen.flop && seen.doze && seen.roam); }

// 以前の記録も引き継げる
{ YK.newGame({ seed: 8 }); YK.S.mimi.name = 'ぽ'; const old = JSON.parse(JSON.stringify(YK.S).replace(/mimi/g, 'lovot').replace(/もちみみ/g, 'LOVOT')); const S = YK.load(old); assert.equal(S.mimi.name, 'ぽ'); assert.ok(!JSON.stringify(S).includes('LOVOT')); YK.tick(3000); }
console.log('すべて通りました');
