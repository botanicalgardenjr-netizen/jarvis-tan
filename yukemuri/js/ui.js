// ゆけむりAI温泉郷 — 画面と操作。
(() => {
const YK = globalThis.YK, $ = id => document.getElementById(id), KEY = 'yukemuri-ai-onsen-v1';
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[m]);
const yen = n => Math.round(n).toLocaleString('ja-JP') + '円', hhmm = m => `${Math.floor(m / 60)}:${String(Math.floor(m % 60)).padStart(2, '0')}`;
const pic = (id, k = '') => `<img class="av ${k}" src="${YK.avatar(id)}" alt="">`;
const bar = (v, k = '') => `<div class="bar ${k}"><i style="width:${Math.round(Math.max(2, Math.min(100, v)))}%"></i></div>`;
let speed = 1, tab = 'home', sel = null, playing = false, held = false, modal = null, draft = null, lastHtml = '', lastFocus = null;
const MODE = { open: '営業中', mini: '小さく営業', closed: '本日休館' }, PACE = { slow: 'ゆったり', normal: 'ほどほど', brisk: 'てきぱき' };

/* ---- 保存 ---- */
const read = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.v === 1 ? s : null; } catch { return null; } };
const save = () => { if (playing) try { localStorage.setItem(KEY, JSON.stringify(YK.S)); } catch { /* 保存できない環境でも遊べる */ } };

/* ---- お知らせ ---- */
function toast(t) { const p = document.createElement('p'); p.textContent = t; $('toast').append(p); while ($('toast').children.length > 2) $('toast').firstChild.remove(); setTimeout(() => p.remove(), 6500); }
YK.on((type, x) => {
  if (!playing) return;
  if (type === 'toast') toast(x);
  if (type === 'stamp') toast(`しおりに判子「${YK.STAMPS[x][0]}」`);
  if (type === 'card') { drawMail(); pluck(3); }
  if (type === 'answer') { drawMail(); if (x.auto) toast(x.text); if (modal && modal.card != null && !YK.S.cards.some(c => c.id === modal.card)) closeModal(); }
  if (type === 'hug') pluck(5);
  if (type === 'nyend') openModal(`<p class="tag">年末年始のまとめ</p><h2 id="mt">みんな、よく休み、よく灯しました</h2><div class="row" style="margin-top:12px;flex-wrap:wrap">${YK.STAFF.map(s => pic(s.id)).join('')}</div><div class="body">${x.lines.map(l => `<p>${esc(l)}</p>`).join('')}</div><div class="end"><button class="main" data-a="close">ことしもよろしく</button></div>`);
});
function drawMail() {
  $('mail').innerHTML = YK.S.cards.slice(0, 3).map(c => { const v = YK.cardView(c); return `<button data-card="${c.id}">${pic(v.who)}<span><span>${v.tag}</span><b>${esc(v.title)}</b></span></button>`; }).join('');
}

/* ---- 手紙・勤務表 ---- */
function openModal(html, o = {}) { if (!modal) lastFocus = document.activeElement; modal = o; $('sheet').className = o.wide ? 'wide' : ''; $('sheet').innerHTML = html; $('modal').hidden = false; $('sheet').focus(); }
function closeModal() { modal = null; $('modal').hidden = true; if (lastFocus && lastFocus.isConnected) lastFocus.focus(); render(true); }
function openCard(id) {
  const c = YK.S.cards.find(c => c.id === id); if (!c) return; const v = YK.cardView(c), D = YK.S.D, left = c.exp - (D * 1440 + YK.S.min);
  openModal(`<div class="row">${pic(v.who, 'l')}<div class="g"><p class="tag">${v.tag}・${YK.staffById[v.who].name}より</p><h2 id="mt">${esc(v.title)}</h2></div></div>
    <p class="body">${esc(v.body)}</p>${v.choices.map((x, i) => `<button class="ch" data-a="ans" data-i="${i}">${esc(x[0])}<span>${esc(x[1])}</span></button>`).join('')}
    <p class="sub" style="margin-top:14px">読んでいる間は時間が止まります。お返事しなければ、${left > 1440 ? `約${Math.round(left / 1440)}日後` : `約${Math.max(1, Math.round(left / 60))}時間後`}に「${esc(v.choices[v.def][0])}」で進めてくれます。</p>
    <div class="end"><button data-a="close">あとで考える</button></div>`, { card: id });
}
function openNY(keep) {
  if (!keep) draft = structuredClone(YK.nyPlan() || YK.suggestNY());
  const p = draft, f = YK.nyForecast(p), N = YK.NY_LABEL, M = { open: '通常', mini: '小さく', closed: '休館' }, few = YK.STAFF.filter(s => p.off[s.id].length < 2);
  const foc = document.activeElement && document.activeElement.id;
  openModal(`<p class="tag">年末年始の勤務表</p><h2 id="mt">だれがいつ休みましょう</h2>
    <p class="sub" style="margin-top:6px">マスを押すと出勤と休みが入れかわります。黄色いふちは、本人が休みたい日です。</p>
    <table><tr><th></th>${N.map(n => `<th>${n}</th>`).join('')}</tr>
    <tr><th>営業</th>${p.mode.map((m, i) => `<td><button id="m${i}" data-a="nm" data-i="${i}" aria-label="${N[i]}の営業 ${M[m]}">${M[m]}</button></td>`).join('')}</tr>
    ${YK.STAFF.map(s => `<tr><th><span class="nm">${pic(s.id, 's')}${s.name}</span></th>${N.map((n, i) => { const off = p.off[s.id].includes(i), w = YK.NY_WISH[s.id].includes(i); return `<td><button id="o${s.id}${i}" class="${off ? 'off' : ''} ${w ? 'wish' : ''}" data-a="no" data-s="${s.id}" data-i="${i}" aria-pressed="${off}" aria-label="${s.name} ${n} ${off ? '休み' : '出勤'}${w ? ' 希望日' : ''}">${off ? '休み' : '出勤'}</button></td>`; }).join('')}</tr>`).join('')}
    <tr><th>人手</th>${f.map(x => `<td class="${x.short ? 'ng' : ''}">${x.need ? `${x.hands}人<br>${x.short ? `あと${x.short}` : '足りる'}` : 'お休み'}</td>`).join('')}</tr></table>
    <label class="ck"><input type="checkbox" id="ck1" data-n="osechi" ${p.osechi ? 'checked' : ''}><span>おせちの仕出しを頼む(30,000円)</span></label>
    <label class="ck"><input type="checkbox" id="ck2" data-n="helper" ${p.helper ? 'checked' : ''}><span>商店街のスズメさんに手伝ってもらう(40,000円)</span></label>
    <label class="ck"><input type="checkbox" id="ck3" data-n="self" ${p.self ? 'checked' : ''}><span>「ふとんは自分で敷く湯治プラン」にする(無料)</span></label>
    <p style="margin-top:8px"><b>${f.some(x => x.short) ? '人手の足りない日があります。頼るか、小さく営業するか、休みにしましょう。' : few.length ? `${few.map(s => s.name).join('、')}のお休みが2日未満です。` : p.mode.every(m => m === 'closed') ? '宿ごとお正月休み。これも立派な経営です。' : '全員が2日以上休めて、宿も続けられます。'}</b></p>
    <div class="end"><button data-a="nreset">みんなの案にもどす</button><button data-a="nclose">5日とも休館</button><button data-a="close">とじる</button><button class="main" data-a="nset">休憩室に貼り出す</button></div>`, { wide: true });
  if (foc && $(foc)) $(foc).focus();
}

/* ---- 帳面 ---- */
function balance(s) {
  const S = YK.S, off = Math.max(0, 74 - s.harmony), hot = S.pace === 'brisk' || (s.slack < 28 && s.fat > 50), t = 42 + (hot ? 1 : -1) * off * .13;
  const msg = off < 4 ? 'ちょうどいい湯加減。このまま、とろとろと。' : hot ? (off > 14 ? '熱すぎます。みんなの手が止まりません。休館もひとつの手です。' : 'すこし熱め。急ぎすぎかもしれません。') : off > 14 ? 'ぬるめです。どこかに元気のない人がいるようです。' : 'もうすこしで、いい湯加減。';
  return [t.toFixed(1), msg];
}
const PANEL = {
  home(S, s) {
    const [t, msg] = balance(s), rows = [
      ['お客さんの幸せ', s.guest, 'a', s.guest > 75 ? '帰り道、振り返る人が増えました' : s.guest > 55 ? 'ほっとした顔が見えます' : 'お茶をもう一杯すすめたいところ'],
      ['働くみんなの幸せ', s.staff, 'y', s.fat > 62 ? '疲れがたまっています。休みを増やしても' : s.staff > 75 ? '鼻歌が三か所から聞こえます' : 'まずまずの足どりです'],
      ['施設長の幸せ', s.boss, '', s.boss > 80 ? '茶柱が立ちました' : s.boss > 60 ? 'おおむね、ごきげんです' : 'もちみみがこちらを見ています'],
      ['宿がつづく力', s.sustain, 'm', s.cash < 25 ? 'お財布がやせてきました。組数や施設の出費をみなおしても' : 'お金と体力と建物の、無理のなさです']];
    return `<div class="bath"><strong>${t}<small>℃</small></strong><p>宿の湯加減<br><b>${msg}</b></p></div>
      <div class="card">${rows.map(r => `<div class="between"><b>${r[0]}</b><b>${Math.round(r[1])}</b></div>${bar(r[1], r[2])}<p class="sub" style="margin:-4px 0 10px">${r[3]}</p>`).join('')}</div>
      <div class="card"><div class="between"><b>きょうの余白</b><b>${Math.round(s.slack)}%</b></div>${bar(s.slack, 'y')}<p class="sub">みんなの手があいている時間。お客さんとの立ち話や、思いがけない親切はここから生まれます。</p></div>
      <h2>お泊まりの方</h2>${S.guests.filter(g => g.phase !== 'out').map(g => { const G = YK.guestByK[g.k]; return `<div class="card row">${pic(g.k)}<div class="g"><b>${G.name}</b><p class="sub">${YK.ROOM_NAMES[g.room]}の間(窓は${YK.VIEW[g.room]})<br>お目当ては${YK.WANT[G.want]}</p>${bar(g.sat, 'a')}<p>${g.act ? g.act.label : 'ひと息'}</p></div></div>`; }).join('') || `<div class="card"><p>${S.mode === 'closed' ? 'きょうは休館です。湯気だけが、いつもどおりのぼっています。' : S.arrivals.length ? `これから${S.arrivals.length}組いらっしゃいます。` : 'いまはどなたもいません。畳がのびのびしています。'}</p></div>`}
      ${S.reviews.length ? `<h2>宿帳のひとこと</h2><div class="card">${S.reviews.slice(0, 4).map(r => `<div class="row" style="padding:4px 0">${pic(r.k, 's')}<p class="g">${esc(r.text)}</p><b>${r.sat}</b></div>`).join('')}</div>` : ''}`;
  },
  staff(S) {
    const N = YK.nextDay();
    return S.staff.map(a => { const c = YK.staffById[a.id], off = S.leaves.some(l => l.id === a.id && l.D === N), fut = S.leaves.filter(l => l.id === a.id && l.D > S.D).map(l => l.D).sort((x, y) => x - y);
      return `<div class="card"><div class="row">${pic(a.id)}<div class="g"><b style="font-size:17px">${c.name}</b> <span class="sub">${c.role}</span><p>${a.away ? 'お休み中です' : a.act ? `${a.act.label}${a.act.on ? '' : '(移動中)'}` : '考え中'}</p></div></div>
        <p class="sub" style="margin:6px 0">${c.bio}</p>
        <div class="between sub"><span>きぶん</span><span>${Math.round(a.joy)}</span></div>${bar(a.joy, 'y')}<div class="between sub"><span>つかれ</span><span>${Math.round(a.fat)}</span></div>${bar(a.fat, a.fat > 65 ? 'a' : '')}
        ${!a.away && a.think.length ? `<div class="think"><p class="sub">さっき頭の中にあったこと</p>${a.think.map(t => `<div class="between" style="font-size:14px"><span>${t[0]}</span><span>${t[1]}%</span></div>${bar(t[1], 'm')}`).join('')}</div>` : ''}
        ${fut.length ? `<p class="sub">これからのお休み ${fut.slice(0, 3).map(YK.dateText).join('、')}</p>` : ''}
        <div class="opts"><button data-a="praise" data-s="${a.id}" id="pr${a.id}" ${a.praised || a.away ? 'disabled' : ''}>${a.praised ? 'ねぎらいました' : 'ねぎらう'}</button><button data-a="rest" data-s="${a.id}" id="rs${a.id}" aria-pressed="${off}">${off ? 'あしたはお休み' : 'あした休んでもらう'}</button><button data-a="find" data-s="${a.id}" id="fd${a.id}" ${a.away ? 'disabled' : ''}>見にいく</button></div></div>`; }).join('');
  },
  biz(S) {
    const N = YK.nextDay(), mt = YK.modeTomorrow(), b = (a, v, on, t, dis) => `<button data-a="${a}" data-v="${v}" id="${a}${v}" aria-pressed="${on}" ${dis ? 'disabled' : ''}>${t}</button>`;
    const mods = Object.entries(S.mods), plan = YK.nyPlan();
    return `<h2>${YK.dateText(N)}の営業</h2><div class="card"><div class="opts">${b('tm', 'open', mt === 'open', 'ふつうに営業')}${b('tm', 'mini', mt === 'mini', '小さく営業')}${b('tm', 'closed', mt === 'closed', 'おやすみ')}</div><p class="sub">${mt === 'closed' ? '休むのも立派な経営です。みんなと湯が元気になります。維持費は33,000円ほど。' : mt === 'mini' ? '2組までにして、ゆっくりお迎えします。' : `最大${S.limit}組をお迎えします。維持費は38,500円ほど。`}</p></div>
      ${YK.nyCanEdit() ? `<div class="card"><b>年末年始の勤務表</b><p class="sub">${plan ? '貼り出し済み。12月5日の夜まで書き直せます。' : 'まだ決まっていません。'}</p><div class="opts"><button data-a="nopen" id="nopen">勤務表をひらく</button></div></div>` : ''}
      <h2>ふだんのさじ加減</h2><div class="card">
      <b>働くペース</b><div class="opts">${Object.entries(PACE).map(([k, t]) => b('pace', k, S.pace === k, t)).join('')}</div><p class="sub">${{ slow: '疲れにくく、立ち話が増えます。仕事はゆっくり進みます。', normal: '仕事と余白がほどほどです。', brisk: '仕事は速く進みます。余白が減り、疲れやすくなります。' }[S.pace]}</p>
      <b>一日にお迎えする組数</b><div class="opts">${[1, 2, 3, 4].map(n => b('limit', n, S.limit === n, n + '組まで')).join('')}</div>
      <b>毎週の定休日</b><div class="opts">${[...'月火水木金土日'].map((w, i) => b('wd', i, S.closedWd === i, w)).join('')}${b('wd', -1, S.closedWd === -1, 'なし')}</div></div>
      <h2>たなの中身</h2><div class="card"><div class="between"><b>お茶菓子</b><b>${S.snack}個</b></div>${bar(S.snack * 1.6, 'a')}<div class="between"><b>備品(タオルなど)</b><b>${S.sup}組</b></div>${bar(S.sup * 1.6)}
      <div class="opts">${b('ord', 'snack', false, 'お茶菓子20個 9,000円', S.money < 9000 || S.snack > 79)}${b('ord', 'sup', false, '備品20組 11,000円', S.money < 11000 || S.sup > 79)}</div><div class="opts">${b('auto', 1, S.auto, S.auto ? '減ったらしずくが注文する' : '注文は自分でする')}</div></div>
      <h2>手を入れる</h2>${Object.entries(YK.UPGRADES).map(([k, u]) => { const lv = S.lv[k]; return `<div class="card"><div class="between"><b>${u.name}</b><span class="sub">${u.lv[lv - 1]}</span></div>${lv < 3 ? `<p class="sub">次は「${u.lv[lv]}」。${u.note}。</p><div class="opts">${b('up', k, false, `手を入れる ${yen(u.cost[lv])}`, S.money < u.cost[lv])}</div>` : '<p class="sub">とても居心地がよくなりました。</p>'}</div>`; }).join('')}
      ${mods.length ? `<h2>いま続いていること</h2><div class="card">${mods.map(([k, d]) => `<div class="between"><b>${YK.MODS[k].name}</b><span class="sub">あと${d}日</span></div>`).join('')}</div>` : ''}
      ${S.loan > 0 ? `<div class="card"><b>頼母子講への返済 のこり${yen(S.loan)}</b><p class="sub">無利子。お財布に余裕のある日に、少しずつ返します。</p></div>` : ''}
      <h2>もちみみ</h2><div class="card"><div class="row">${pic('mimi')}<div class="g"><label for="lname" class="sub">なまえ</label><br><input id="lname" maxlength="8" value="${esc(S.mimi.name)}" style="width:100%;min-height:44px;font-size:16px;border:2px solid var(--line);border-radius:12px;padding:4px 10px;background:#fff"></div></div><div class="between" style="margin-top:8px"><b>なかよし</b><b>${Math.round(S.love)}</b></div>${bar(S.love, 'a')}<p class="sub">今日の抱っこは${Math.round(S.hugMin)}分。効率は測っていません。どこかの星から来たらしく、耳がとても長いです。</p><p class="sub" style="margin-top:8px">首巻きの色</p><div class="opts">${['もも', 'そら', 'ゆず', 'わかば'].map((t, i) => b('suit', i, (S.mimi.suit || 0) === i, t)).join('')}</div></div>
      <h2>はじめから</h2><div class="card"><div class="opts"><button data-a="title" id="title">タイトルにもどる</button></div></div>`;
  },
  log(S) {
    return `<h2>しおりの判子 ${Object.keys(S.stamps).length}/${Object.keys(YK.STAMPS).length}</h2><div class="stamps">${Object.entries(YK.STAMPS).map(([k, v]) => `<div class="${S.stamps[k] != null ? 'on' : ''}">${v[0]}<small>${v[1]}</small></div>`).join('')}</div>
      ${S.journal.length ? `<h2>一日のおわりに</h2>${S.journal.slice(0, 5).map(j => `<div class="card"><div class="between"><b>${YK.dateText(j.D)}</b><span class="sub">${MODE[j.mode] === '営業中' ? '営業' : MODE[j.mode].replace('本日', '')}</span></div><p>${j.line}</p><p class="sub">お客さん${Math.round(j.guest)} みんな${Math.round(j.staff)} 施設長${Math.round(j.boss)} つづく力${Math.round(j.sustain)}</p></div>`).join('')}` : ''}
      <h2>できごと</h2><ul class="log">${S.log.slice(0, 60).map(l => { const d = YK.date(l.D); return `<li><time>${d.m}/${d.dom} ${hhmm(l.min)}</time><span>${esc(l.text)}</span></li>`; }).join('')}</ul>`;
  },
};
function render(force) {
  const S = YK.S; if (!S || !playing) return;
  $('date').textContent = YK.dateText(S.D); $('clock').textContent = hhmm(Math.floor(S.min / 10) * 10); $('money').textContent = yen(S.money);
  $('openstate').textContent = MODE[S.mode]; $('openstate').className = S.mode === 'closed' ? 'closed' : '';
  document.querySelectorAll('[data-sp]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.sp === speed));
  document.querySelectorAll('[data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === tab));
  const want = S.hugging || (S.mimi.act && S.mimi.act.k === 'come' && S.mimi.user); $('hug').textContent = S.hugging ? `${S.mimi.name}をおろす` : want ? 'ぽてぽて急いでいます…' : `${S.mimi.name}を抱っこ`; $('hug').setAttribute('aria-pressed', !!S.hugging);
  who();
  if (!force && (held || document.activeElement === $('lname'))) return;
  const html = PANEL[tab](S, YK.stats()); if (html === lastHtml) return; lastHtml = html;
  const f = document.activeElement && $('panel').contains(document.activeElement) ? document.activeElement.id : null; $('panel').innerHTML = html; if (f && f !== 'panel' && $(f)) $(f).focus({ preventScroll: true });
}
function who() {
  const S = YK.S, w = $('who'); if (sel == null) { w.hidden = true; return; }
  let id = sel, n, r, a; const g = S.guests.find(g => String(g.id) === sel);
  if (sel === 'boss') { n = '施設長'; r = 'あなたです'; a = S.bossA; } else if (sel === 'mimi') { n = S.mimi.name; r = `もちみみ・なかよし${Math.round(S.love)}`; a = S.mimi; } else if (g) { id = g.k; n = YK.guestByK[g.k].name; r = `お目当ては${YK.WANT[g.want]}・満足${Math.round(g.sat)}`; a = g; } else { a = S.staff.find(s => s.id === sel); if (!a || a.away) { sel = null; w.hidden = true; return; } n = YK.staffById[sel].name; r = `${YK.staffById[sel].role}・気分${Math.round(a.joy)}・疲れ${Math.round(a.fat)}`; }
  const act = a.act, h = `<button class="x" data-a="nowho" aria-label="とじる">×</button><div class="row">${pic(id)}<div class="g"><b>${esc(n)}</b><p class="sub">${r}</p></div></div><p style="margin-top:6px">${S.hugging && sel === 'mimi' ? '抱っこされて、うっとり' : sel === 'mimi' && a.beg > S.D * 1440 + S.min ? '耳をもちあげて、抱っこ待ち' : act ? `${esc(act.label)}${act.on ? '' : `(${YK.PLACE_NAME[act.p]}へ移動中)`}` : 'ひと息ついている'}</p>`;
  if (w._h !== h) { w._h = h; w.innerHTML = h; } w.hidden = false;
}

/* ---- 操作 ---- */
const ACT = {
  close: closeModal, nowho() { sel = null; },
  ans(b) { const c = modal.card, r = YK.answer(c, +b.dataset.i); if (r && r.open) { openNY(); return; } closeModal(); drawMail(); if (r) toast(r.text); },
  nopen() { openNY(); }, nm(b) { const i = +b.dataset.i, o = ['open', 'mini', 'closed']; draft.mode[i] = o[(o.indexOf(draft.mode[i]) + 1) % 3]; openNY(true); },
  no(b) { const a = draft.off[b.dataset.s], i = +b.dataset.i; a.includes(i) ? a.splice(a.indexOf(i), 1) : a.push(i); openNY(true); },
  nreset() { draft = YK.suggestNY(); openNY(true); }, nclose() { draft.mode = draft.mode.map(() => 'closed'); YK.STAFF.forEach(s => draft.off[s.id] = [0, 1, 2, 3, 4]); draft.osechi = draft.helper = draft.self = false; openNY(true); },
  nset() { YK.setNY(draft); closeModal(); drawMail(); toast('年末年始の勤務表を貼り出しました。みんながのぞきこんでいます。'); },
  praise(b) { YK.praise(b.dataset.s); pluck(4); }, rest(b) { YK.restNext(b.dataset.s); }, find(b) { sel = b.dataset.s; YK.cam.auto = false; YK.look(sel); },
  tm(b) { YK.set('tomorrow', b.dataset.v); if (b.dataset.v === 'closed') toast('あしたは休館にします。看板を裏返す係に、全員が立候補しました。'); },
  pace(b) { YK.set('pace', b.dataset.v); }, limit(b) { YK.set('limit', +b.dataset.v); }, wd(b) { YK.set('closedWd', +b.dataset.v); }, auto() { YK.set('auto', !YK.S.auto); }, ord(b) { YK.order(b.dataset.v); },
  up(b) { if (YK.upgrade(b.dataset.v)) { toast(`${YK.UPGRADES[b.dataset.v].name}に手を入れました。`); pluck(6); } }, suit(b) { YK.S.mimi.suit = +b.dataset.v; },
  title() { save(); playing = false; document.body.className = 'title'; $('cont').hidden = false; $('who').hidden = true; sel = null; YK.resize(); YK.cam.auto = YK.cam.title = true; },
};
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (playing && YK.S) YK.S.idle = 0; if (!b) return; const d = b.dataset;
  if (d.a && ACT[d.a]) { ACT[d.a](b); render(true); }
  if (d.sp) { speed = +d.sp; render(true); } if (d.tab) { tab = d.tab; $('panel').scrollTop = 0; render(true); }
  if (d.card) openCard(+d.card); if (d.do) { YK.bossDo(d.do); YK.look('boss'); }
});
addEventListener('pointerdown', e => { held = $('panel').contains(e.target); }); addEventListener('pointerup', () => setTimeout(() => held = false, 60)); addEventListener('pointercancel', () => held = false);
$('modal').addEventListener('click', e => { if (e.target === $('modal')) closeModal(); });
$('sheet').addEventListener('change', e => { if (e.target.dataset.n) { draft[e.target.dataset.n] = e.target.checked; openNY(true); } });
$('sheet').addEventListener('keydown', e => { if (e.key !== 'Tab') return; const f = [...$('sheet').querySelectorAll('button,input')]; if (!f.length) return; if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === $('sheet'))) { f[f.length - 1].focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { f[0].focus(); e.preventDefault(); } });
$('panel').addEventListener('change', e => { if (e.target.id === 'lname') { YK.S.mimi.name = e.target.value.trim() || 'ゆず'; } });
const hug = () => { YK.hug(); YK.look('boss'); render(true); }; $('hug').onclick = hug;
$('zin').onclick = () => YK.zoomTo(YK.cam.z * 1.25); $('zout').onclick = () => YK.zoomTo(YK.cam.z / 1.25);
const watch = on => { document.body.classList.toggle('watch', on); $('watch').textContent = on ? '帳場にもどる' : '眺める'; YK.cam.auto = on; if (on) sel = null; YK.resize(); YK.fit(); };
$('watch').onclick = () => watch(!document.body.classList.contains('watch'));
const cv = $('cv'); let drag = null;
cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, x0: e.clientX, y0: e.clientY, cx: YK.cam.x }; YK.cam.drag = true; YK.cam.tx = null; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { if (drag) YK.cam.x = drag.cx - (e.clientX - drag.x) / YK.cam.z; });
const drop = e => { if (drag && e.type === 'pointerup' && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7 && playing) { const r = cv.getBoundingClientRect(); sel = YK.hit(e.clientX - r.left, e.clientY - r.top); if (sel === 'mimi') pluck(4); who(); } drag = null; YK.cam.drag = false; };
cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
cv.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) YK.cam.x += e.deltaX / YK.cam.z; else YK.zoomTo(YK.cam.z * Math.exp(-e.deltaY * .0012)); }, { passive: false });
addEventListener('keydown', e => {
  if (!playing || /INPUT/.test(e.target.tagName)) return; YK.S.idle = 0;
  if (e.key === 'Escape') { if (modal) closeModal(); else if (document.body.classList.contains('watch')) watch(false); else sel = null; return; } if (modal || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ' && e.target.tagName !== 'BUTTON') { speed = speed ? 0 : 1; e.preventDefault(); } else if (e.key === '1') speed = 1; else if (e.key === '2') speed = 3; else if (e.key === '3') speed = 8;
  else if (e.key === 'h') hug(); else if (e.key === 'v') $('watch').click(); else if (e.key === 'ArrowLeft' && e.target === cv) YK.cam.tx = YK.cam.x - 160; else if (e.key === 'ArrowRight' && e.target === cv) YK.cam.tx = YK.cam.x + 160; else return; render();
});

/* ---- 音: 湯の流れと、ときどきの爪弾き (その場で合成) ---- */
let ac = null, out = null, sound = false;
$('sound').onclick = () => {
  sound = !sound; $('sound').textContent = sound ? '音 あり' : '音 なし'; $('sound').setAttribute('aria-pressed', sound);
  if (sound && !ac) try { ac = new AudioContext(); out = ac.createGain(); out.gain.value = .0; out.connect(ac.destination); const n = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * .97 + (Math.random() * 2 - 1) * .03; d[i] = l * 3 * (.7 + .3 * Math.sin(i / d.length * Math.PI * 2 * 3)); } const s = ac.createBufferSource(); s.buffer = n; s.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = .5; const g = ac.createGain(); g.gain.value = .22; s.connect(f).connect(g).connect(out); s.start(); } catch { ac = null; }
  if (ac) { ac.resume(); out.gain.linearRampToValueAtTime(sound ? .7 : 0, ac.currentTime + .6); }
};
const SCALE = [293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784];
function pluck(i, w = 0) { if (!ac || !sound) return; const t = ac.currentTime + w, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = SCALE[i % 8]; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .012); g.gain.exponentialRampToValueAtTime(.0005, t + 1.9); o.connect(g).connect(out); o.start(t); o.stop(t + 2); }
setInterval(() => { if (sound && playing && speed && Math.random() < .55) { const i = Math.random() * 6 | 0; pluck(i); if (Math.random() < .5) pluck(i + 1, .32); if (Math.random() < .3) pluck(i + 2, .7); } }, 2600);

/* ---- はじまり ---- */
function begin(s) { if (s) YK.load(s); playing = true; document.body.className = ''; lastHtml = ''; $('toast').innerHTML = ''; YK.cam.auto = YK.cam.title = false; YK.resize(); YK.fit(); drawMail(); render(true); save(); }
const old = read(); $('cont').hidden = !old;
$('cont').onclick = () => begin(read() || YK.S);
const fresh = o => { const go = () => { YK.newGame(o); begin(); toast(o.yearEnd ? '12月4日。年末年始の相談が、まもなく届きます。' : 'ようこそ、施設長。まずはお茶でもどうぞ。'); };
  if (!read()) return go();
  openModal(`<h2 id="mt">新しくはじめますか？</h2><p class="body">いまの宿の記録は消えます。</p><div class="end"><button data-a="close">やめておく</button><button class="main" id="yes">新しくはじめる</button></div>`); $('yes').onclick = () => { closeModal(); go(); }; };
$('new1').onclick = () => fresh({}); $('new2').onclick = () => fresh({ yearEnd: true });

// タイトルの後ろでも、宿はいつもどおり動いている
YK.newGame({ seed: 7, yearEnd: true }); YK.tick(9 * 60);
YK.initScene(cv); YK.cam.auto = YK.cam.title = true; YK.cam.x = 1000;
new ResizeObserver(() => { const a = YK.view().vw; YK.resize(); if (Math.abs(YK.view().vw - a) > 60) YK.fit(); }).observe($('stage'));
let last = performance.now(), ui = 0, sv = 0;
function frame(t) {
  const dt = Math.min(.1, (t - last) / 1000); last = t;
  const h = YK.S.min / 60, sp = playing ? (modal ? 0 : speed) : 1;
  if (sp) YK.tick(dt * 10 * sp * (h >= 23.2 || h < 5.7 ? 4 : 1));
  YK.speed = sp; YK.draw(dt); if ((ui += dt) > .5) { ui = 0; render(); } if ((sv += dt) > 5) { sv = 0; save(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
})();
