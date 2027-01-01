// 비서 조언 검사 (audit 12-09): 다음 경기 일정 조언 · 체력 묶음 · 먼 슈팅 · 한 골 앞설 때 · 골 숨김 중 조언 멈춤.
// usage: node co_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27288);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'co-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o));
(async () => {
  ctl({ mode: 'live', speed: 600, start: 62, t0: Date.now() / 1000, date: '2028-10-25' });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 1000 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.spoil', '6'); });
  await pg.goto(U + '/'); await sleep(4000);
  const R = await pg.evaluate(async () => {
    const O = YG.ov3, out = {}, base = await (await fetch('/api/live')).json();
    const mk = (f) => { const d = JSON.parse(JSON.stringify(base)), m = d.liveMatch.match; m.hMen.forEach(p => { p.cond = 90; p.rating = 6.9; p.yellow = false; p.red = false; }); m.aMen.forEach(p => { p.red = false; p.yellow = false; p.rating = 6.8; }); f(d, m); return [d, m]; };
    const next = (d, m, dd) => { const t = new Date(Date.parse(m.date) + dd * 864e5).toISOString().slice(0, 10); d.next = [{ date: t, opp: '에버턴', comp: '프리미어 리그', home: false, league: true }]; };
    const ids = (a) => O.tips(a[0], a[1]).map(t => t.id), tip = (a, id) => O.tips(a[0], a[1]).filter(t => t.id === id)[0] || null;
    const S = (x) => String(x || '').replace(/<[^>]+>/g, '');
    // schedule
    let a = mk((d, m) => { m.time = '60:00'; m.hs = '1'; m.as = '1'; next(d, m, 3); m.hMen[5].cond = 72; }); out.save = tip(a, 'save'); out.saveIds = ids(a);
    a = mk((d, m) => { m.time = '67:00'; m.hs = '1'; m.as = '1'; next(d, m, 3); }); out.save67 = S((tip(a, 'save') || {}).text);
    a = mk((d, m) => { m.time = '76:00'; m.hs = '1'; m.as = '1'; next(d, m, 3); }); out.save76 = !!tip(a, 'save');
    a = mk((d, m) => { m.time = '64:00'; m.hs = '0'; m.as = '0'; next(d, m, 7); }); out.fresh = S((tip(a, 'fresh') || {}).text);
    a = mk((d, m) => { m.time = '64:00'; m.hs = '0'; m.as = '0'; next(d, m, 7); m.hMen[3].red = true; }); out.freshRed = !!tip(a, 'fresh');
    a = mk((d, m) => { m.time = '64:00'; m.hs = '0'; m.as = '0'; next(d, m, 62); }); out.freshFar = !!tip(a, 'fresh');
    a = mk((d, m) => { m.time = '64:00'; m.hs = '0'; m.as = '0'; d.next = []; }); out.noNext = ids(a).filter(x => /^(save|fresh|rest)$/.test(x));
    a = mk((d, m) => { next(d, m, 3); }); out.ko3 = S(O.ko(a[0], a[1], true));
    a = mk((d, m) => { next(d, m, 7); }); out.ko7 = S(O.ko(a[0], a[1], true));
    a = mk((d, m) => { d.next = []; }); out.ko0 = S(O.ko(a[0], a[1], true));
    // condition
    a = mk((d, m) => { m.time = '70:00'; m.hs = '0'; m.as = '0'; next(d, m, 9); [2, 4, 6, 8].forEach((i, k) => { m.hMen[i].cond = 61 + k; }); m.hMen[2].name = m.hMen[2].name + '´'; });
    out.many = tip(a, 'tiredmany'); out.manyIds = ids(a).filter(x => /^tired/.test(x)); out.manyCat = O.cat('tiredmany');
    a = mk((d, m) => { m.time = '70:00'; m.hs = '0'; m.as = '0'; next(d, m, 9); m.hMen[2].cond = 62; m.hMen[4].cond = 64; }); out.two = ids(a).filter(x => /^tired/.test(x));
    a = mk((d, m) => { m.time = '70:00'; m.hs = '0'; m.as = '0'; next(d, m, 3); m.hMen[2].cond = 62; }); out.oneTail = S((O.tips(a[0], a[1]).filter(t => /^tired:/.test(t.id))[0] || {}).text);
    // shots, one goal ahead, red card
    a = mk((d, m) => { m.time = '50:00'; m.hs = '0'; m.as = '0'; m.hStats.TotalShots = 10; m.hStats.ExpectedGoals = 0.4; }); out.far = tip(a, 'farshots');
    a = mk((d, m) => { m.time = '50:00'; m.hs = '0'; m.as = '0'; m.hStats.TotalShots = 10; m.hStats.ExpectedGoals = 0.4; m.hStats.LongShots = 7; }); out.farLong = ids(a).filter(x => /^(farshots|long)$/.test(x));
    a = mk((d, m) => { m.time = '50:00'; m.hs = '1'; m.as = '0'; m.hStats.TotalShots = 10; m.hStats.ExpectedGoals = 0.4; }); out.farLead = !!tip(a, 'farshots');
    a = mk((d, m) => { m.time = '65:00'; m.hs = '1'; m.as = '0'; }); out.lead60 = !!tip(a, 'lead60');
    a = mk((d, m) => { m.time = '76:00'; m.hs = '1'; m.as = '0'; }); out.prot = (tip(a, 'protect') || {}).pr; out.lead76 = !!tip(a, 'lead60');
    a = mk((d, m) => { m.time = '40:00'; m.hs = '0'; m.as = '0'; m.aMen[3].red = true; }); out.redThem = (tip(a, 'red-them') || {}).pr;
    return out;
  });
  const T = x => String((x && x.text) || '').replace(/<[^>]+>/g, '');
  ok('N1', R.save && /3일 뒤 에버턴전/.test(T(R.save)) && /70분 전에 빼서 쉬게/.test(T(R.save)) && /72%/.test(T(R.save)), '다음 경기 3일 뒤 · 60분 동점 → 체력 안배 조언, 가장 지친 선수와 % (' + T(R.save) + ')');
  ok('N2', /지금 빼서/.test(R.save67) && !R.save76, '65분 뒤엔 "지금", 70분 넘으면 안 나옴 (' + R.save67 + ')');
  ok('N3', /7일 뒤/.test(R.fresh) && /쏟아/.test(R.fresh) && !R.freshRed && !R.freshFar, '7일 뒤면 "다 쏟기", 퇴장 중이거나 62일 뒤면 안 나옴 (' + R.fresh + ')');
  ok('N4', !R.noNext.length && !/일 뒤/.test(R.ko0), '다음 경기가 없으면 일정 말 없음');
  ok('N5', /다음 경기가 3일 뒤 에버턴전이에요/.test(R.ko3) && /아껴/.test(R.ko3) && /7일 뒤/.test(R.ko7) && /쏟아/.test(R.ko7), '킥오프 말에 일정 한 줄 (' + R.ko3.slice(-60) + ')');
  ok('T1', R.many && R.manyIds.length === 1 && /4명/.test(T(R.many)) && !/99%/.test(T(R.many)) && /61%|지친 선수가 4명/.test(T(R.many)) && R.manyCat === 'sub', '체력 65% 이하 4명 → 한 줄로 묶음, 이름 끝 기호가 있어도 실제 % (' + T(R.many) + ')');
  ok('T2', R.two.length === 2 && R.two.indexOf('tiredmany') < 0, '2명이면 따로 말함 (' + R.two.join(',') + ')');
  ok('T3', /3일 뒤 에버턴전도/.test(R.oneTail), '체력 조언에 일정 꼬리 (' + R.oneTail + ')');
  ok('S1', R.far && /슈팅 10개/.test(T(R.far)) && /박스 안/.test(T(R.far)) && T(R.far).length <= 56, '슈팅 10개 · xG 0.40 → 먼 슈팅 조언, 56자 이하 (' + T(R.far) + ')');
  ok('S2', R.farLong.length === 1 && R.farLong[0] === 'long' && !R.farLead, '중거리 조언과 겹치지 않고, 앞서 있으면 안 나옴 (' + R.farLong.join(',') + ')');
  ok('L1', R.lead60 && !R.lead76 && R.prot >= 80, '한 골 앞선 65분 "아직 그대로", 76분엔 "지킬 때"(바로 말함, ' + R.prot + ')');
  ok('L2', R.redThem >= 80, '상대 퇴장은 바로 말함 (' + R.redThem + ')');
  // biseo-ef-v1: use the real match tick, the settings controls and the shared caption.
  const B = await pg.evaluate(async () => {
    const base = await (await fetch('/api/live')).json(), checks = {};
    const cfg = o => localStorage.setItem('yagobi.coach', JSON.stringify(o));
    const old = ['yagobi.coach','yagobi.spoil','yagobi.cofeed'].map(k=>[k,localStorage.getItem(k)]);
    let num=0;
    function game(c,cond=52){
      cfg(c); YG.state.coPrev=null;
      const d=JSON.parse(JSON.stringify(base)), m=d.liveMatch.match;
      m.date='2032-03-'+String(++num).padStart(2,'0'); m.live=true; m.done=false;
      m.time='46:00'; m.period='SecondHalf'; m.playing='True'; m.replay='False'; m.hs=m.as='0'; m.qsSubs='5';   // FM's own number of substitutions left (subs-left-v1)
      m.hInc=[];m.aInc=[];m.home=d.club;m.mineHome=true;d.next=[];
      m.hStats={TotalShots:3,ExpectedGoals:.3};m.aStats={TotalShots:2,ExpectedGoals:.2};
      m.hMen=Array.from({length:11},(_,i)=>({name:i===7?'James West':'Home Guy'+i,pos:'M (C)',rating:6.8,cond:i===7?cond:95}));
      m.aMen=[];m.hBench=[{name:'Joe Stone',pos:'M (C)',cond:97}];
      const tick=t=>{m.time=t;return YG._coTick(d);};
      return {m,tick,p:m.hMen[7]};
    }
    try {
      localStorage.setItem('yagobi.spoil','0');
      let g=game({chat:false}), e=g.tick('46:00');
      const feed=JSON.parse(localStorage.getItem('yagobi.cofeed')||'{}');
      checks.B1=!!(e && e.cat==='sub' && e.tone==='y' && /West → Stone 교체 \(남은 교체 5\)/.test(e.nx) && !/Stone|→/.test(e.text) && feed.ev.nx===e.nx);
      const bare=game({chat:false}); delete bare.m.qsSubs; const eb=bare.tick('46:00');
      checks.B1none=!!(eb && eb.cat==='sub' && /West → Stone 교체$/.test(eb.nx));   // not given by FM: no number
      g=game({chat:false}); g.tick('46:00');
      g.p.off=49; g.p.gone=true;
      const ack=g.tick('49:00'), again=g.tick('49:01'), early=g.tick('58:59');
      g.m.hStats.TotalShots=6;g.m.hStats.ExpectedGoals=.84;
      const res=g.tick('59:00'), later=g.tick('60:00');
      checks.B2=!!(ack && ack.id==='ack:'+e.id && ack.cat==='sub' && res && res.id==='res:'+e.id &&
        /슈팅 3개/.test(res.text) && /0\.54/.test(res.text) && /0득점 0실점/.test(res.text) &&
        [again,early,later].every(x=>!x || !/^(ack|res):/.test(x.id)));
      g=game({chat:false});g.tick('46:00');
      checks.B2silent=['56:00','64:00','72:00','80:00'].every(t=>{const a=g.tick(t);return !a||!(/^(ack:|res:|tired:|poor:)/.test(a.id));});
      g=game({chat:false}); g.tick('46:00'); g.m.period='HalfTime'; g.p.off=47;
      const ht=g.tick('47:00');g.m.period='FullTime';const ft=g.tick('90:00');
      checks.B2break=(!ht||!/^ack:/.test(ht.id))&&!ft;
      g=game({mode:'urgent'},61); const no=g.tick('46:00');g.p.cond=54;const risk=g.tick('47:00');g.p.off=49;
      const follow=g.tick('49:00'), noRes=g.tick('59:00');
      checks.B3urgent=!no && !!risk && risk.tone==='y' && !!follow && /^ack:/.test(follow.id) && (!noRes || !/^res:/.test(noRes.id));
      g=game({lv:{sub:'brief'},chat:false});e=g.tick('46:00');checks.B3brief=!!e && e.text==='West 체력 52%.' && !!e.nx;
      g=game({lv:{sub:'off'},chat:false});e=g.tick('46:00');checks.B3off=!e||e.cat!=='sub';
      g=game({muteTo:Date.now()+600000});const silent=g.tick('46:00');g.m.hs='1';
      const goal=g.tick('47:00');g.m.as='1';const bad=g.tick('48:00');
      checks.B3mute=!silent && !!goal && goal.cat==='goal' && goal.tone==='g' && !goal.nx && !!bad && bad.cat==='bad' && bad.tone==='r';
      g=game({chat:false},95);g.m.hs='1';e=g.tick('76:00');
      checks.B1gear=!!e && e.nx==='🛡 지킬 때' && e.cat==='flow' && e.tone==='o' && !/기어로 바꿔/.test(e.text);
      checks.B2voices=['calm','fire','mentor','short','cheer','joker','tsun','vet','fm','mz'].every(tone=>{
        const v=game({tone,chat:false}), tip=v.tick('46:00'); v.p.off=50; v.p.gone=true;
        const confirm=v.tick('50:00'); v.m.hStats.TotalShots=5;
        const result=v.tick('60:00');
        return !!(tip && confirm && confirm.id==='ack:'+tip.id && /West/.test(confirm.text) &&
            !/undefined|NaN/.test(confirm.text) && result && result.id==='res:'+tip.id && /슈팅 2개/.test(result.text));
      });
      g=game({chat:false});g.tick('46:00');g.p.gone=true;g.p.off=80;
      const lateAck=g.tick('80:00'), lateResult=g.tick('90:00');
      checks.B2late=!!lateAck && /^ack:/.test(lateAck.id) && (!lateResult || !/^res:/.test(lateResult.id));
      cfg({chat:false});window.__coachSettings();
      const sel=k=>document.querySelector('.co-amt [data-colv="'+k+'"] button.on')?.dataset.v;
      checks.B3old=sel('chat')==='off' && sel('opp')==='brief' && sel('sub')==='full' && sel('flow')==='full';
      document.querySelector('.co-amt [data-colv="chat"] button[data-v="brief"]')?.click();
      document.querySelector('.co-amt [data-comute]')?.click();
      const saved=JSON.parse(localStorage.getItem('yagobi.coach'));
      checks.B3settings=saved.lv?.chat==='brief' && saved.chat===true && Math.abs(saved.muteTo-Date.now()-600000)<2000;
      document.querySelector('.co-ov .tw-x')?.click();
      document.dispatchEvent(new KeyboardEvent('keydown',{key:'F8',bubbles:true}));
      checks.B3key=JSON.parse(localStorage.getItem('yagobi.coach')).muteTo===0;
      return checks;
    } finally {old.forEach(([k,v])=>v==null?localStorage.removeItem(k):localStorage.setItem(k,v));}
  });
  Object.keys(B).forEach(k=>ok(k,B[k],k));
  // mytone-v1: rely on the real, lazy validator and the same match tick as above.
  const MT = await pg.evaluate(async () => {
    await new Promise(r => YG.loadMod('mytone', r));
    const api = YG.mods.mytone, rows = api.prompt('').split('\n').slice(-20);
    const check = lines => api.check(lines.join('\n'));
    const bad = (i, s) => !check(rows.map((r, k) => i === k ? s : r)).ok;
    return {
      MT1: check(rows).ok && !check(rows.slice(1)).ok && !check([...rows, rows[0]]).ok,
      MT2: bad(1, '02. {내용}') && bad(1, '02. {점수}{분}{내용}') && bad(1, '02. {점수}{점수}{내용}'),
      MT3: bad(4, '05. ' + '가'.repeat(16) + '{내용}') && bad(4, '05. 바보 {내용}') && bad(4, '05. <b>{내용}</b>')
    };
  });
  Object.keys(MT).forEach(k=>ok(k,MT[k],k));
  // tip-spoil-v1: while a goal is held back, no advice
  await pg.close(); const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(String(e)));
  ctl({ mode: 'live', speed: 14, start: 85, t0: Date.now() / 1000, date: '2028-10-25' });
  // the mock's 71' goal is kept back until FM's clock reads 76' and stamped on that minute, so it is held (not 'late') and '지킬 때' (pr 80, one goal ahead from 75') would speak at once
  let rev = 0;
  await p2.route('**/api/live*', async (route) => { const resp = await route.fetch(); let j; try { j = await resp.json(); } catch (e) { return route.fulfill({ response: resp }); } const m = j.liveMatch && j.liveMatch.match;
    if (m && +m.hs >= 2) { const mn = (parseInt(m.time, 10) || 0) + 1; (m.hMen || []).forEach(p => { p.cond = 90; }); if (!rev && mn >= 76) rev = mn; if (!rev) { m.hs = '1'; m.hInc = (m.hInc || []).filter(i => String(i.time) !== '71'); if (m.hStats) m.hStats.ExpectedGoals = 0.9; } else { (m.hInc || []).forEach(i => { if (String(i.time) === '71') { i.time = String(rev); i.slice = '1'; } }); m.cs = 5; m.lcs = 5; } }   /* slice + cs: the first gate (spoilGate) lets the goal out at once, so spoilSc holds it (spz.wait) */
    route.fulfill({ response: resp, json: j }); });
  await p2.goto(U + '/'); let rawAt = 0, early = [], late = 0, seen = new Set(), t0 = Date.now(), shownAt = 0;
  while (Date.now() - t0 < 75000) { await sleep(300);
    const r = await p2.evaluate(async () => { let f = null; try { f = JSON.parse(localStorage.getItem('yagobi.cofeed') || 'null'); } catch (e) { } const d = await (await fetch('/api/live')).json(), m = d.liveMatch && d.liveMatch.match; return { hs: m ? +m.hs : 0, seq: f && f.seq, k: f && f.ev && f.ev.k, text: f && f.ev && f.ev.text, nx: f && f.ev && f.ev.nx }; }).catch(() => null);
    if (!r) continue; if (!rawAt && r.hs >= 2) rawAt = Date.now(); if (rawAt && !shownAt && r.seq != null && !seen.has(r.seq) && r.k === 'goal') shownAt = Date.now();   /* the 비서's own goal line = the goal is out */
    if (rawAt && !shownAt && Date.now() - rawAt > 900 && r.seq != null && !seen.has(r.seq) && r.k === 'tip') early.push((Date.now() - rawAt) + 'ms ' + String(r.text).replace(/<[^>]+>/g, '').slice(0, 40));
    if (shownAt && r.seq != null && !seen.has(r.seq) && r.k === 'tip' && /지킬 때/.test(String(r.nx || r.text))) late++;
    if (r.seq != null) seen.add(r.seq); if (shownAt && (late || Date.now() - shownAt > 12000)) break; }
  ok('P1', rawAt && shownAt && shownAt - rawAt >= 4000 && !early.length && late >= 1, '골이 숨겨진 동안(' + (shownAt - rawAt) + 'ms) 조언 없음, 골이 보인 뒤에 나옴(' + late + ') ' + early.join(' | '));
  ok('ERR', !errs.length, '화면 오류 ' + errs.slice(0, 2).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' · ' + r[2]); });
  console.log((rows.length - bad) + '/' + rows.length); process.exit(bad ? 1 : 0);
})();
