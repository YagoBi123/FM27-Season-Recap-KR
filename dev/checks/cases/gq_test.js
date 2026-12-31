// fj-calm-v1 (jacob 12-13 'Goal나오는거 디자인좀 고치자 정신없고 안이뻐' → 시안 A + '작게 · 크게 두 개'): with the 방송 패널 on, a goal is one 500×128 box
// (GOAL → the scorer) unless 설정 › 골 화면 크기 = 크게 (the 900-px card). Checks: both beats fit the box, no clipped text, numbers from FM's leaders.
// usage: node gq_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
// The historical WebView assertions remain accessible in a separate run.
// A current pass does not cover the removed windows or native FM rendering.
const retired=process.env.YAGOBI_TEST_PART==='retired-overlay';
console.log(retired?'RETIRED overlay checks requested':'CURRENT · 큰·작은 득점 카드, 실점, VAR, 정보판 회전, 채팅 설정 / retired-overlay 별도');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27512), U = 'http://127.0.0.1:' + PORT; const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'gq-'));
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: retired ? 0.25 : 300, start: retired ? 1 : 36, date: '2027-10-20', others: 1, more: 1, bench: 1 }));
  const srv = cp.spawn('python3', [path.resolve(__dirname, '../../perf/mock/srv.py'), String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 }, screen: { width: 1920, height: 1080 } });
  await ctx.addInitScript(() => { window.chrome = window.chrome || {}; window.chrome.webview = { postMessage: () => { }, addEventListener: () => { } }; });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.lab.fjcard', '1'); localStorage.setItem('yagobi.fjmode', 'all'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); });
  await pg.goto(U + '/');
  await pg.waitForFunction(()=>window.YG?.state?.data && YG.ov3?.fjHelp && YG.loadMod);
  await pg.evaluate(()=>{YG.ov3.fjHelp();YG.loadMod('fjcard');});
  await pg.waitForFunction(()=>YG.mods.fjcard?.calm && !!YG.fjH);
  const current=await pg.evaluate(()=>{
    const lb = (t, rows) => ({ title: t, rows: rows.map(r => ({ name: r[0], team: r[1], value: r[2], mine: r[1] === 'Bradford' })) });
    const d = { club: 'Bradford', squad: [{ name: 'Will Swan', goals: 25, apps: 36 }, { name: 'Bobby Pointon', assists: 13, apps: 36 }], stats: { league: [lb('골', [['Will Swan', 'Bradford', 25], ['Richard Koné', 'QPR', 20], ['Jay Stansfield', 'Birmingham', 20], ['Mathys Detourbet', 'Bradford', 18]]), lb('도움', [['Bobby Pointon', 'Bradford', 13], ['Andre Brooks', 'Norwich', 13], ['Harvey Vale', 'QPR', 12]])] } };
    const sh = (who, tdy, ast) => ({ fjIn: { who, ast: ast || '', tdy, tdyA: ast ? 1 : 0, lg: 1 }, cx: {}, home: '브래드포드 시티', away: '셰필드 웬즈데이', hs: 2, as: 1, side: 'h', min: "63'", col: '#7a1f2b', mean: '앞서가는 골' });

    d.squad.push({name:'Mathys Detourbet',goals:18,apps:35});
    d.season='2027/28';d.gameDate='2027-10-20';d.division='리그';
    d.stats.league.forEach((t,j)=>{t.key=j?'assists':'goals';});
    const game=(who,goals,ast)=>{
      const x=sh(who,goals,ast),home=d.club,away='QPR',date=d.gameDate;
      const hs=goals===3?3:2,as=hs-1;
      Object.assign(x,{date,mid:[date,home,away].join('|'),hs,as,home,away,comp:d.division,mineHome:true,at:Date.now()});
      const hMen=d.squad.map(p=>({name:p.name,goals:p.name===who?goals:0,assists:p.name===ast?1:0}));
      d.liveMatch={match:{date,home,away,hs,as,mineHome:true,hMen,aMen:[],league:true,comp:d.division,live:true,time:'63:05',
        hInc:[13,34,63].slice(-goals).map((time,i)=>({type:'1',time:String(time),p:who,p2:i===goals-1?ast:''}))}};
      return x;
    };
    const M=YG.mods.fjcard, root=document.createElement('div');
    root.style.cssText='position:fixed;left:0;top:0;width:520px;z-index:30';
    document.body.appendChild(root);
    function inspect(name,n,ast){
      const x=game(name,n,ast), card=M.goalModel(d,x), box=M.calm(d,x);
      root.innerHTML=box.html;
      const el=root.querySelector('yg-fj-card.fj-easy.mini'), bb=el.getBoundingClientRect();
      const nodes=[el,...el.querySelectorAll('div,b,span,small,strong,button')];
      const cut=nodes.filter(t=>t.offsetParent && t.scrollWidth>t.clientWidth+1);
      const text=el.innerText.replace(/\s+/g,' ');
      const g=card.rank.g, a=card.rank.a.find(r=>r.as);
      return {fit:box.w===520&&box.h===102&&bb.width===520&&bb.height===102&&!cut.length,
        text,who:el.querySelector('.fje-name').textContent,score:el.querySelector('.fje-head b').textContent,
        total:card.wm,rank:g.find(r=>r.me)?.rk,leader:g[0].v,second:g[1].v,
        ast:card.ast,asRank:a?.rk,race:card.easy.race,record:card.easy.record,cut:cut.map(t=>t.className)};
    }
    const result=[inspect('Will Swan',1,'Bobby Pointon'),inspect('Mathys Detourbet',1,''),inspect('Will Swan',3,'Bobby Pointon')];
    const x=game('Will Swan',1,'Bobby Pointon');
    localStorage.setItem('yagobi.fj.line','0');localStorage.setItem('yagobi.fj.mini','0');
    localStorage.setItem('yagobi.fj.detail','0');
    const full=M.goal(d,x);
    root.innerHTML=full.html;
    const fullEl=root.querySelector('yg-fj-card.fj-easy');
    const noClip=[...fullEl.querySelectorAll('.fje-head b,.fje-name')].every(el=>el.scrollWidth<=el.clientWidth+1);
    const max=fullEl.getBoundingClientRect(),compact=fullEl.classList.contains('mini');
    localStorage.setItem('yagobi.fj.mini','1');
    const mini=M.goal(d,x);
    localStorage.setItem('yagobi.fj.line','1');
    const line=M.goal(d,x);
    for(const k of ['line','mini','detail'])localStorage.removeItem('yagobi.fj.'+k);
    const other=M.goal(d,{...x,side:'a'});
    const denied=['var','old','shootout','replay','og'].every(k=>M.goal(d,{...x,[k]:true})===null);
    result.push({big:full.w===520 && full.h===248 && max.width===520 && max.height===248 && !compact && noClip,
      mini:mini.h===102&&mini.html.includes('fj-easy mini'),line:line.h===38&&line.html.includes('line'),
      opponent:other?.w===120&&other.h===38&&other.html==='<strong>GOAL</strong>',denied,
      width:max.width,height:max.height,host:full.h});
    root.remove();
    return result;
  });
  const [first,other,triple]=current;
  ok('Q1-current',first.fit&&first.score==='2–1'&&/Will Swan/.test(first.who)&&
    first.total===26&&first.rank==='1'&&first.total-first.second===6&&
    /도움 Pointon/.test(first.text)&&first.ast.name==='Bobby Pointon'&&first.ast.season===14&&
    first.asRank==='=1'&&/26호 골/.test(first.record),JSON.stringify(first));
  ok('Q2-current',other.fit&&other.total===19&&other.rank==='4'&&other.leader-other.total===6&&
    other.race.pct===19/25&&/앞서가는 골/.test(other.text)&&/Detourbet/.test(other.who),JSON.stringify(other));
  ok('Q3-current',triple.fit&&triple.total===28&&/해트트릭/.test(triple.text)&&triple.score==='3–2',JSON.stringify(triple));
  const sizes=current[3];
  ok('Q4-current',sizes.big&&sizes.mini&&sizes.line,'보통·작게·한 줄 크기 확인 '+JSON.stringify(sizes));
  ok('Q5-current',sizes.opponent&&sizes.denied,'상대 골은 한 줄, VAR·지난 골·승부차기·재생·자책골은 득점 카드 제외');
  // var-again-v1 (PC Round 6: VAR took our 62′ goal, the 75′ goal made the same score again → no GOAL): FM's goal record is the second witness
  { const V = await pg.evaluate(() => { const A = YG.ov3.gwAgain, now = Date.now(), G = {}, mk = L => ({ hInc: L.map(x => ({ type: '1', time: x[0] + "'", p: x[1] })) });
      const r0 = A(G, mk([[62, 'Stansfield']]), true, now); G.chAt = now - 120000; G.lastMn = 62;
      const r1 = A(G, mk([[62, 'Stansfield']]), true, now); const r2 = A(G, mk([[75, 'Stansfield']]), true, now);
      const H = { chAt: now - 5000, lastMn: 30 }; A(H, mk([]), true, now); const r3 = A(H, mk([[30, 'Swan']]), true, now);   // a normal goal: the record comes a few seconds after the score
      const r3b = A(H, mk([[30, 'Swan']]), true, now + 20000);   // and stays quiet once the guard has passed
      const F = { chAt: now - 3000, lastMn: 62 }; A(F, mk([]), true, now); const r4 = A(F, mk([[75, 'Swan']]), true, now), r5 = A(F, mk([[75, 'Swan']]), true, now + 16000);   // Fable R-4: a fast match, 75′ inside the guard fires once it passes
      return [r0, r1, r2, r3 || r3b, r4, r5]; });
    ok('V1', !V[0] && !V[1] && V[2] && !V[3] && !V[4] && V[5], 'VAR 뒤 같은 점수 골: FM 골 기록에 새 골이 생기면 GOAL (보통 골은 두 번 안 뜸) ' + JSON.stringify(V)); }
  {
    const R5 = await pg.evaluate(() => {
      const S=YG.state,m={home:'홈',away:'원정',date:'2027-10-20',hs:0,as:0,mineHome:true,
        live:true,time:'20:00',highlight:'True',overview:'False',hInc:[],aInc:[],hMen:[],aMen:[],
        hStats:{ExpectedGoals:.84},aStats:{ExpectedGoals:.17}};
      const d={club:m.home,gameDate:m.date,career:'rotation',liveMatch:{match:m},
        recent:['2027-10-12','2027-10-05','2027-09-30'].map(date=>({date,res:'W',comp:'리그'}))};
      S.gslC=null; let t = Date.now() + 100000; const seen = [], clips = [];
      for (let c = 0; c < 4; c++) { const cs = []; for (let k = 0; k < 12; k++) { const r = YG.ov3.gsLive(d, t); if (r && r.pages[r.i]) { const ty = r.pages[r.i].t; if (cs[cs.length - 1] !== ty) cs.push(ty); if (seen.indexOf(ty) < 0) seen.push(ty); } t += 1000; } clips.push(cs); t += 5000; }
      return { n: (S.gslC.pages || []).length, seen, clips }; });
    ok('C5-current', R5.n>=2 && R5.clips.length===4 && R5.clips.every(c => c.length >= Math.min(c.includes('rank') ? 2 : 3, R5.n)), '12초 하이라이트마다 카드 3장 (현행 5초씩, 순위는 9초): ' + JSON.stringify(R5));
  }
  { const ck = await ctx.newPage(); ck.on('pageerror', e => errs.push('CK ' + e)); await ck.goto(U + '/?overlay=1&ck=1');
    await ck.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 }); await ck.evaluate(() => { window.__msgs = []; window.chrome.webview.postMessage = m => window.__msgs.push(String(m)); });
    await ck.waitForFunction(()=>YG.mods.ovck?.isOpen);
    await sleep(2500); const c0 = await ck.evaluate(() => ({ pill: !!document.querySelector('#ovRoot .ovk-pill'), list: !!document.querySelector('#ovRoot .ovk'), last: (window.__msgs || []).filter(m => /^ov:(show|hide)/.test(m)).pop() || '' }));
    await pg.evaluate(()=>{
      const m=YG.state.data.liveMatch.match;
      const stamp=Date.now(), row={at:stamp,html:'<div class="fc-m"><b class="fc-n">팬</b> <span class="fc-t">응원해요</span></div>'};
      YG.saveJson('yagobi.fcfeed',{id:YG.ov3.mcId(m),at:stamp,rows:[row]});
    });
    const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('GN ' + e));
    // Overlay.cs advertises the grip when the document is created. The gear shares it.
    await nw.addInitScript(()=>{window.__ovGrip=1;window.__ovGlass=1;window.__ovHot=3;window.__ovBar=1;window.__ovType=1;});
    await nw.goto(U + '/?overlay=1'); await nw.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 });
    await nw.evaluate(() => { window.chrome.webview.postMessage = () => { }; }); await nw.waitForSelector('#ovRoot [data-ovgear]', { timeout: 15000 }).catch(() => { });
    const hasG = await nw.evaluate(() => { const g = document.querySelector('#ovRoot [data-ovgear]'); if (g) g.click(); return g ? g.getAttribute('data-ovgear') : ''; });
    await sleep(1800); const c1 = await ck.evaluate(() => ({ head: (() => { const h = document.querySelector('#ovRoot .ovk-h'), x = document.querySelector('#ovRoot .ovk-x'); if (!h || !x) return 'none'; const r = h.getBoundingClientRect(), q = x.getBoundingClientRect(); return r.height > 20 && r.top >= 0 && q.width > 8 && q.top >= 0 && !window.scrollY ? 'ok' : JSON.stringify([r.top, r.height, q.top, q.width, window.scrollY]); })(), list: !!document.querySelector('#ovRoot .ovk'), open: (document.querySelector('#ovRoot .ovk-rw.open [data-ovkk]') || {}).getAttribute ? document.querySelector('#ovRoot .ovk-rw.open [data-ovkk]').getAttribute('data-ovkk') : '', last: (window.__msgs || []).filter(m => /^ov:(show|hide)/.test(m)).pop() || '' }));
    ok('K-current-gear', !c0.pill && !c0.list && /hide|^$/.test(c0.last) && hasG === 'on' && c1.list && c1.open === 'on' && /^ov:show/.test(c1.last), '창의 ⚙ → FM 목록이 그 창 줄을 펼친 채 열림 · 평소엔 FM 위 버튼 없음: ' + JSON.stringify({ c0, hasG, c1 }));
    ok('K-current-head', c1.head === 'ok', '⚙ 목록 맨 위 제목 + ✕ 보임 (PC 225 G1: 제목 · ✕ 없이 열렸음) ' + c1.head);
    // ov-gear-close-v1 (PC 225 G1): ⚙ again closes the list
    await nw.evaluate(() => { const g = document.querySelector('#ovRoot [data-ovgear]'); if (g) g.click(); }); await sleep(1800);
    const c2 = await ck.evaluate(() => ({ list: !!document.querySelector('#ovRoot .ovk'), last: (window.__msgs || []).filter(m => /^ov:(show|hide)/.test(m)).pop() || '' }));
    ok('K-current-gear2', !c2.list && /hide/.test(c2.last), '⚙ 한 번 더 → 목록 닫힘: ' + JSON.stringify(c2));
    await nw.close(); await ck.close(); }
  if(!retired){
    console.log('CURRENT gq · 이전 별도 창 배치 검사는 retired-overlay');
    ok('current-errors',!errs.length,errs.join(' | '));
    for(const [id,pass,msg] of rows)console.log(pass?'PASS':'FAIL',id,msg);
    await b.close();srv.kill();process.exit(rows.every(r=>r[1])?0:1);
  }
  const host12=await pg.evaluate(()=>['gwCalm','fjPh','fjBigZ','fjGoalWait'].every(k=>typeof YG.ov3[k]==='function'));
  if(!host12){
    ok('legacy',false,'옛 GOAL 창과 위치별 WebView API가 없음. 이전 검사는 원본 보존.');
    ok('E0',!errs.length,'페이지 오류 없음 '+errs.slice(0,3).join(' | '));
    for(const [key,pass,msg] of rows)console.log(pass?'PASS':'FAIL',key,msg);
    await b.close();srv.kill();process.exit(1);
  }
  await pg.goto(U + '/?overlay=1&goal=1');
  await pg.waitForFunction(() => window.YG && YG.mods && YG.mods.fjcard && YG.fjH && YG.ov3 && YG.state && YG.state.data, null, { timeout: 40000 });
  const R = await pg.evaluate(() => {
    const lb = (t, rows) => ({ title: t, rows: rows.map(r => ({ name: r[0], team: r[1], value: r[2], mine: r[1] === 'Bradford' })) });
    const d = { club: 'Bradford', squad: [{ name: 'Will Swan', goals: 25, apps: 36 }, { name: 'Bobby Pointon', assists: 13, apps: 36 }], stats: { league: [lb('골', [['Will Swan', 'Bradford', 25], ['Richard Koné', 'QPR', 20], ['Jay Stansfield', 'Birmingham', 20], ['Mathys Detourbet', 'Bradford', 18]]), lb('도움', [['Bobby Pointon', 'Bradford', 13], ['Andre Brooks', 'Norwich', 13], ['Harvey Vale', 'QPR', 12]])] } };
    const sh = (who, tdy, ast) => ({ fjIn: { who, ast: ast || '', tdy, tdyA: ast ? 1 : 0, lg: 1 }, cx: {}, home: '브래드포드 시티', away: '셰필드 웬즈데이', hs: 2, as: 1, side: 'h', min: "63'", col: '#7a1f2b', mean: '앞서가는 골' });
    const root = document.getElementById('ovRoot') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ovRoot' })); root.className = 'gwin';
    const fit = h => { root.innerHTML = h; const e = root.firstElementChild, bb = e.getBoundingClientRect(); const cut = [...e.querySelectorAll('div,b,span,small')].filter(x => x.offsetParent && x.scrollWidth > x.clientWidth + 1 && !/fjq-ph|initials/.test(x.className)).map(x => x.className + ':' + x.textContent.slice(0, 30) + ':' + x.parentElement.className + ':' + x.scrollWidth + '/' + x.clientWidth); return { w: bb.width, h: bb.height, cut, t: e.textContent.replace(/\s+/g, ' ') }; };
    const M = YG.mods.fjcard; return { a: fit(M.calm(d, sh('Will Swan', 1, 'Bobby Pointon')).html), b: fit(M.calm(d, sh('Mathys Detourbet', 1, '')).html), c: fit(M.calm(d, sh('Will Swan', 3, 'Bobby Pointon')).html), g: fit(YG.ov3.gwCalm(sh('Will Swan', 1, ''))), full: !!(M.goal(d, sh('Will Swan', 1, 'Bobby Pointon')) || {}).gx === false };
  });
  ok('Q1', R.a.w === 500 && R.a.h === 128 && !R.a.cut.length && /리그 26호골/.test(R.a.t) && /득점 1위/.test(R.a.t) && /2위와 6골 차/.test(R.a.t) && /도움 Bobby Pointon · 리그 14도움, 1위/.test(R.a.t), '작게: 득점 1위 + 도움 한 줄 ' + JSON.stringify(R.a));
  ok('Q2', !R.b.cut.length && /리그 19호골 · 득점 4위 · 1위와 6골 차/.test(R.b.t) && /앞서가는 골/.test(R.b.t), '작게: 순위 아래 선수 + 도움 없으면 골 의미 ' + JSON.stringify(R.b.cut) + R.b.t);
  ok('Q3', /해트트릭/.test(R.c.t) && !R.c.cut.length, '작게: 해트트릭 ' + R.c.t);
  ok('Q4', R.g.w === 500 && R.g.h === 128 && !R.g.cut.length && /GOAL 브래드포드 2 – 1 셰필드 웬즈데이|GOAL 브래드포드 2–1 셰필드 웬즈데이/.test(R.g.t.replace(/\s+/g, ' ')) || (R.g.w === 500 && /GOAL/.test(R.g.t) && /브래드포드/.test(R.g.t) && !/시티/.test(R.g.t)), 'GOAL 순간 같은 상자 · 긴 이름 줄임 ' + JSON.stringify(R.g));
  // fj-split-v1 (jacob 14:02 '가운데는 골 왼쪽위는 정보' · '동시에'): GOAL alone in the goal window (2.5 s, a see-through band above it) + the card in the top info window
  for (const look of ['full', 'calm']) {
    await pg.evaluate(L => { localStorage.setItem('yagobi.fjlook', L); localStorage.setItem('yagobi.ovlay', 'b'); }, look);   // the info window top left (배치 B), as when this check was made
    fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1e6, start: 20, date: '2027-10-20', others: 1, more: 1, bench: 1 }));   // clock stands at 20′: the mock's own 31′ goal can't take the window mid-check
    const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('N ' + e)); await nw.goto(U + '/?overlay=1&note=1');
    const gw = await ctx.newPage(); gw.on('pageerror', e => errs.push('G ' + e)); await gw.goto(U + '/?overlay=1&goal=1');
    for (const p of [nw, gw]) { await p.addInitScript(() => { }); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 }); await p.evaluate(() => { window.__msgs = []; window.chrome.webview.postMessage = m => window.__msgs.push(String(m)); }); }
    await sleep(2500);
    const inj = p => p.evaluate(() => { const S = YG.state, d = S.data, m = d.liveMatch.match, mh = m.mineHome != null ? m.mineHome : m.home === d.club, men = (mh ? m.hMen : m.aMen) || [], who = (men[men.length - 1] || {}).name || 'X', hs = +m.hs || 0, as = +m['as'] || 0;
      if (S.gs) S.gs.cur = { at: Date.now(), id: S.gs.id, ours: true, mean: '앞서가는 골', min: "63'", home: m.home, away: m.away, hs, as, who, today: 1 };
      if (S.gw) { S.gw.show = { at: Date.now(), side: mh ? 'h' : 'a', who, team: mh ? m.home : m.away, col: '#7a1f2b', min: "63'", home: m.home, away: m.away, hs, as, mean: '앞서가는 골' }; S.gwSent = ''; } });
    await inj(nw); await inj(gw); await sleep(1500);
    const N = await nw.evaluate(() => { const r = document.getElementById('ovRoot'); return { card: r.querySelector('.fjq') ? 'calm' : r.querySelector('.fjc') ? 'full' : '', sz: !!r.querySelector('[data-fjsz]'), x: !!r.querySelector('[data-fjx]'), strip: !!r.querySelector('.gs.gl:not(.gs-live)') }; });
    const G = await gw.evaluate(() => ({ goal: !!document.querySelector('#ovRoot .fjq.g1'), card: !!document.querySelector('#ovRoot .fjc,#ovRoot .fjq:not(.g1)'), pad: (document.querySelector('#ovRoot>div') || { style: {} }).style.paddingTop, sent: YG.state.gwSent }));
    ok('S0-' + look, N.card === look && G.goal && !G.card && !G.pad, 'card-v3: 가운데 GOAL과 위쪽 득점 카드가 동시에 (투명 띠 없음) (' + look + '): ' + JSON.stringify({ N, G }));
    await sleep(2200); const G2 = await gw.evaluate(() => YG.state.gwSent); ok('T-' + look, G2 === 'ov:hide', '가운데 GOAL 2.5초 뒤 사라짐: ' + G2);
    await sleep(1400); const N2 = await nw.evaluate(() => { const r = document.getElementById('ovRoot'); return { card: r.querySelector('.fjq') ? 'calm' : r.querySelector('.fjc') ? 'full' : '', sz: !!r.querySelector('[data-fjsz]'), x: !!r.querySelector('[data-fjx]'), strip: !!r.querySelector('.gs.gl:not(.gs-live)'), fit: (() => { const m = (window.__msgs || []).filter(x => /^ov:show:/.test(x)).pop() || 'ov:show:0x0', w = +m.split(':')[2].split('x')[0], c = r.querySelector('.fjc,.fjq'), cw = c ? Math.floor(c.getBoundingClientRect().width) : 1e9; return w >= cw && w <= 900 ? 1 : [w, cw];   /* exe caps a window at 900 CSS px */ })() }; });
    ok('S-' + look, N2.card === look && N2.sz && N2.x && !N2.strip && N2.fit === 1, 'card-v2: GOAL이 빠지면 득점 카드 (' + look + '): ' + JSON.stringify(N2));
    const tg = await nw.evaluate(async () => { const b = document.querySelector("[data-fjsz]"); if (!b) return ["nobtn", document.getElementById("ovRoot").className, YG.state.gsShown]; const a = b.getAttribute('data-fjsz'); b.click(); const r = document.getElementById('ovRoot'), cur = () => r.querySelector('.fjq') ? 'calm' : r.querySelector('.fjc') ? 'full' : ''; for (let k = 0; k < 30 && cur() !== a; k++) await new Promise(q => setTimeout(q, 100)); return [a, localStorage.getItem('yagobi.fjlook'), cur()]; });
    ok('B-' + look, tg[0] === tg[1] && tg[1] === tg[2] && tg[0] !== look, '✕ 옆 작게/크게 버튼 = 설정 저장 + 바로 바뀜: ' + JSON.stringify(tg));
    await nw.close(); await gw.close();
  }
  // card-v2: a scorer name that comes late → the card's box shows the score first (same size), then the card; the card waits for the GOAL
  /* fjfast (GPT-78): no placeholder card any more (fjPh → null); the late-name case is covered by fjfast.test.cjs */
  if (await pg.evaluate(() => !!YG.ov3.fjPh({ at: Date.now(), home: 'a', away: 'b', hs: 1, as: 0 }, true))) { const P = await pg.evaluate(() => { const O = YG.ov3, c = { at: Date.now(), home: 'Bradford City', away: 'Ipswich Town', hs: 2, as: 1, min: "63'", mean: '앞서가는 골' }, b = O.fjPh(c, true), q = O.fjPh(c, false);
      const r = document.createElement('div'); r.style.cssText = 'position:fixed;left:0;top:0'; document.body.appendChild(r); r.innerHTML = b.html; const bb = r.firstElementChild.firstElementChild.getBoundingClientRect(); r.innerHTML = q.html; const qb = r.firstElementChild.firstElementChild.getBoundingClientRect(); r.remove();
      localStorage.setItem('yagobi.gwgoal', String(Date.now())); localStorage.setItem('yagobi.fjseq', '1'); const c2 = { at: Date.now() - 2000 }, w1 = O.fjGoalWait(c2, Date.now()); localStorage.removeItem('yagobi.gwgoal'); const w2 = O.fjGoalWait(c2, Date.now()); const w3 = O.fjGoalWait({ at: Date.now() - 1000 }, Date.now()), w4 = O.fjGoalWait({ at: Date.now() - 2100 }, Date.now()), og0 = localStorage.removeItem('yagobi.fjseq'), w5 = O.fjGoalWait({ at: Date.now() - 100 }, Date.now()), og = O.fjPh({ at: Date.now() - 4000, home: 'A', away: 'B', hs: 1, as: 0, mean: '골' }, false, Date.now()).html;
      return { ph: b.ph && /득점자 확인 중/.test(b.html) && /2<\/b> – <b[^>]*>1/.test(b.html), bw: Math.round(bb.width), bh: Math.round(bb.height), qw: Math.round(qb.width), qh: Math.round(qb.height), w1, w2, w3, w4, late3: !/확인 중/.test(og), w5, hold: c2.hold }; });
    { const W = await pg.evaluate(() => { const O = YG.ov3, d = YG.state.data || {}, inc = n => ({ hInc: Array.from({ length: n }, (_, k) => ({ type: 'Goal', p: k < 2 ? 'Jeremy Monga' : 'Swan', min: 10 + k })) });
        const G1 = { u: 4, us: { 'Swan': 1, 'Hasegawa': 0 }, cur: { ours: true, at: Date.now() } }; O.gsWho(d, Object.assign({ hMen: [{ name: 'Swan', goals: 1 }, { name: 'Hasegawa', goals: 0 }, { name: 'Jeremy Monga', goals: 2 }] }, inc(3)), true, G1);
        const G2 = { u: 4, us: { 'Swan': 1, 'Hasegawa': 0 }, cur: { ours: true, at: Date.now() } }; O.gsWho(d, Object.assign({ hMen: [{ name: 'Swan', goals: 1 }, { name: 'Hasegawa', goals: 1 }, { name: 'Jeremy Monga', goals: 2 }] }, inc(3)), true, G2);
        const z = [[1366, 768], [1600, 900], [1920, 1080], [2560, 1440]].map(([w, h]) => { const zz = Math.max(0.55, O.fjBigZ(w, h, 412)); return { w: Math.round(900 * zz), bot: Math.round(84 + 412 * zz), gt: Math.round(h * 0.42 - 64) }; });
        return { back: G1.cur.who, sub: G2.cur.who, z }; });
      ok('W-who', !W.back && /Hasegawa/.test(W.sub) && W.z.every((q, k) => q.w <= 900 && (k === 0 || q.bot <= q.gt)), 'who-v2: 목록에서 빠졌다 돌아온 선수는 새 골이 아님 · 한 명만 늘면 그 선수 · 크게 카드 ≤900 · GOAL 위에서 끝남 (768은 작게): ' + JSON.stringify(W)); }
    ok('P-late', P.ph && P.w1 && !P.w2 && P.w3 && !P.w4 && P.late3 && !P.w5 && P.hold >= 1900, 'card-v2: 이름 늦으면 점수 상자 · GOAL 동안 카드 기다림 (시계는 그 뒤부터): ' + JSON.stringify(P)); }
  // goal-only-v1 (jacob 12-13 21:29 KST '가운데 goal 만나오게' · '선수정보는 실험실에' · '정보는 가운데 상단으로'): default = GOAL box alone in the middle, no card, no strip, no see-through band
  { await pg.evaluate(() => { localStorage.setItem('yagobi.lab.fjcard', '0'); localStorage.removeItem('yagobi.ovlay'); localStorage.setItem('yagobi.fjlook', 'full'); });
    fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1e6, start: 20, date: '2027-10-20', others: 1, more: 1, bench: 1 }));
    const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('N ' + e)); await nw.goto(U + '/?overlay=1&note=1');
    const gw = await ctx.newPage(); gw.on('pageerror', e => errs.push('G ' + e)); await gw.goto(U + '/?overlay=1&goal=1');
    for (const p of [nw, gw]) { await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 }); await p.evaluate(() => { window.__msgs = []; window.chrome.webview.postMessage = m => window.__msgs.push(String(m)); }); }
    await sleep(2500);
    const inj = p => p.evaluate(() => { const S = YG.state, d = S.data, m = d.liveMatch.match, mh = m.mineHome != null ? m.mineHome : m.home === d.club, hs = +m.hs || 0, as = +m['as'] || 0;
      if (S.gs) S.gs.cur = { at: Date.now(), id: S.gs.id, ours: true, mean: '앞서가는 골', min: "63'", home: m.home, away: m.away, hs, as, who: 'X', today: 1 };
      if (S.gw) { S.gw.show = { at: Date.now(), side: mh ? 'h' : 'a', who: 'X', team: mh ? m.home : m.away, col: '#7a1f2b', min: "63'", home: m.home, away: m.away, hs, as, mean: '앞서가는 골' }; S.gwSent = ''; } });
    await inj(nw); await inj(gw); await sleep(1500);
    const N = await nw.evaluate(() => { const r = document.getElementById('ovRoot'); return { card: !!(r && r.querySelector('.fjq,.fjc')), strip: !!(r && r.querySelector('.gs.gl:not(.gs-live)')), place: (window.__ovPlaces ? window.__ovPlaces() : '').split('|')[3] }; });
    const G = await gw.evaluate(() => ({ goal: !!document.querySelector('#ovRoot .fjq.g1'), card: !!document.querySelector('#ovRoot .fjc,#ovRoot .fjq:not(.g1)'), pad: !!document.querySelector('#ovRoot>div[style*="padding-top"]'), sent: YG.state.gwSent }));
    ok('O-goal', !N.card && !N.strip && G.goal && !G.card && !G.pad && G.sent === 'ov:show:500x128', '기본 = 가운데 GOAL 상자만 (카드 · 골 띠 · 빈 띠 없음): ' + JSON.stringify({ N, G }));
    ok('O-place', N.place === 'tc0', '기본 배치 A = 정보창 위 가운데: ' + N.place);
    await sleep(2400); const G2 = await gw.evaluate(() => YG.state.gwSent); ok('O-hide', G2 === 'ov:hide', '가운데 GOAL 3초 뒤 사라짐: ' + G2);
    await nw.close(); await gw.close(); await pg.evaluate(() => localStorage.setItem('yagobi.lab.fjcard', '1')); }
  await pg.evaluate(() => localStorage.removeItem('yagobi.ovlay'));
  // fj-away-v1 (6 thread): a goal while FM's quick-tactic panel is open keeps its 득점 카드 for when the panel closes
  { await pg.evaluate(() => localStorage.setItem('yagobi.fjlook', 'calm')); fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1e6, start: 20, date: '2027-10-20', others: 1, more: 1, bench: 1 }));   // the clock stands at 20′ (no other goal or card comes in)
    const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('A ' + e)); await nw.goto(U + '/?overlay=1&note=1');
    await nw.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch && YG.ov3, null, { timeout: 40000 }); await nw.evaluate(() => { window.chrome.webview.postMessage = () => { }; }); await sleep(2500);
    await nw.evaluate(() => { window.__tcOn = 1; Object.defineProperty(YG.state, 'fmTcAt', { configurable: true, get: () => window.__tcOn ? Date.now() : 0, set: () => { } }); const S = YG.state, d = S.data, m = d.liveMatch.match, mh = m.mineHome != null ? m.mineHome : m.home === d.club, men = (mh ? m.hMen : m.aMen) || [], who = (men[men.length - 1] || {}).name || 'X';
      if (S.gs) S.gs.cur = { at: Date.now(), id: S.gs.id, ours: true, mean: '앞서가는 골', min: "63'", home: m.home, away: m.away, hs: +m.hs || 0, as: +m['as'] || 0, who, today: 1 }; });
    const card = () => nw.evaluate(() => !!document.querySelector('#ovRoot .fjq,#ovRoot .fjc'));
    await sleep(3000); const a1 = await card(); await sleep(5500); const a2 = await card();
    await nw.evaluate(() => { window.__tcOn = 0; }); let a3 = false, oth = ''; for (let k = 0; k < 20 && !a3; k++) { await sleep(200); a3 = await card(); if (!a3) oth = await nw.evaluate(() => YG.state.gsShown || ''); }
    const aw = await nw.evaluate(() => { const c = YG.state.gs && YG.state.gs.cur; return c && c.fjShown ? Math.round((Date.now() - c.fjShown) / 1000) : -1; });   /* fjfast: hold counts from the real mount (aw reset there), so the wait is not added */
    ok('A1', !a1 && !a2 && a3 && aw >= 0 && aw <= 5, '전술 창 열린 동안 골 → 카드 숨김, 닫으면 나옴: ' + JSON.stringify([a1, a2, a3, aw, oth])); await nw.close(); }
  // rot4-v1 (jacob 12-13 '왜 두개만' → 4초): a 12-s clip shows 3 cards
  { const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('C ' + e)); await nw.goto(U + '/?overlay=1&note=1');
    await nw.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch && YG.ov3 && YG.ov3.gsLive, null, { timeout: 40000 }); await sleep(2500);
    const R5 = await nw.evaluate(() => { const d = YG.state.data, S = YG.state; S.gslC = null; let t = Date.now() + 100000; const seen = [], clips = [];
      for (let c = 0; c < 4; c++) { const cs = []; for (let k = 0; k < 12; k++) { const r = YG.ov3.gsLive(d, t); if (r && r.pages[r.i]) { const ty = r.pages[r.i].t; if (cs[cs.length - 1] !== ty) cs.push(ty); if (seen.indexOf(ty) < 0) seen.push(ty); } t += 1000; } clips.push(cs); t += 5000; }
      return { n: (S.gslC.pages || []).length, seen, clips }; });
    ok('C5', R5.clips.every(c => c.length >= Math.min(c.includes('rank') ? 2 : 3, R5.n)), '12초 하이라이트마다 카드 3장 (4초씩, 순위는 8초): ' + JSON.stringify(R5)); await nw.close(); }
  // fj-win-v1 (jacob 12-13 '정보창이랑 골넣었을때 선수나오는거 따로움직이게'): the card in its own window, the info window apart
  for (const fjp of ['tl', 'tc']) {
    await pg.evaluate(P => { localStorage.setItem('yagobi.fjlook', 'calm'); localStorage.setItem('yagobi.ovfj', JSON.stringify(P === 'tc' ? { pl: 'tc' } : {})); localStorage.setItem('yagobi.ovnote', JSON.stringify({ pl: 'tl' })); }, fjp);
    fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1e6, start: 20, date: '2027-10-20', others: 1, more: 1, bench: 1 }));
    const fw = await ctx.newPage(); fw.on('pageerror', e => errs.push('F ' + e)); await fw.goto(U + '/?overlay=1&note=1&fj=1');
    const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('FN ' + e)); await nw.goto(U + '/?overlay=1&note=1');
    for (const p of [fw, nw]) { await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 }); await p.evaluate(() => { window.__msgs = []; window.chrome.webview.postMessage = m => window.__msgs.push(String(m)); }); }
    await sleep(3000);
    const nInfo0 = await nw.evaluate(() => !!document.querySelector('#ovRoot .gs-live'));
    const inj = p => p.evaluate(() => { const S = YG.state, d = S.data, m = d.liveMatch.match, mh = m.mineHome != null ? m.mineHome : m.home === d.club, men = (mh ? m.hMen : m.aMen) || [], who = (men[men.length - 1] || {}).name || 'X';
      if (S.gs) S.gs.cur = { at: Date.now(), id: S.gs.id, ours: true, mean: '앞서가는 골', min: "63'", home: m.home, away: m.away, hs: +m.hs || 0, as: +m['as'] || 0, who, today: 1 }; });
    await inj(fw); await inj(nw); await sleep(3200);   // card-v2 (Fable FIX-2): with no GOAL window here the card waits up to 2 s for one
    const F = await fw.evaluate(() => ({ card: !!document.querySelector('#ovRoot .fjq,#ovRoot .fjc'), show: (window.__msgs || []).some(m => /^ov:show:/.test(m)) }));
    const N = await nw.evaluate(() => ({ card: !!document.querySelector('#ovRoot .fjq,#ovRoot .fjc'), info: !!document.querySelector('#ovRoot .gs-live'), strip: !!document.querySelector('#ovRoot .gs:not(.gs-live)') }));
    ok('F-' + fjp, F.card && F.show && !N.card && !N.strip && (fjp === 'tl' ? !N.info : N.info === nInfo0), '득점 카드는 자기 창 (' + fjp + '), 정보창엔 카드·골 띠 없음, 같은 자리면 정보창이 비킴: ' + JSON.stringify({ F, N, nInfo0 }));
    await fw.close(); await nw.close();
  }
  await pg.evaluate(() => { localStorage.removeItem('yagobi.ovfj'); localStorage.removeItem('yagobi.ovnote'); localStorage.removeItem('yagobi.fjwup'); localStorage.removeItem('yagobi.fjshow'); });
  { const fw = await ctx.newPage(); fw.on('pageerror', e => errs.push('FM ' + e)); await fw.goto(U + '/?overlay=1&note=1&fj=1'); await fw.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 40000 });
    const M = await fw.evaluate(async () => { YG.state.ovMove = true; YG.ovApply && 0; await new Promise(r => setTimeout(r, 1500)); const smp = !!document.querySelector('#ovRoot .fjw-mv') && Math.abs(document.getElementById('ovRoot').getBoundingClientRect().width - document.querySelector('#ovRoot .fjw-mv').getBoundingClientRect().width) < 4;   /* Fable W1: the window is as wide as the sample */ window.__ovMoved && window.__ovMoved(0.5, 0.3, 1); await new Promise(r => setTimeout(r, 1200)); return { smp, saved: localStorage.getItem('yagobi.ovfj'), gone: !document.querySelector('#ovRoot .fjw-mv'), sh: YG.state.gsShown, mv: YG.state.ovMove }; });
    ok('F-mv', M.smp && /0\.5/.test(M.saved || '') && M.gone, '옮기기 모드: 득점 카드 자리 견본 → 옮긴 자리 따로 저장: ' + JSON.stringify(M)); await fw.close();
    await pg.evaluate(() => localStorage.removeItem('yagobi.ovfj')); }
  // the main window asks the exe for the card window during a match, and the move-all list names it
  { const P = await pg.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); return window.__ovPlaces ? window.__ovPlaces() : ''; }); ok('F-pl', P.split('|').length >= 7, '모두 옮기기 목록에 득점 카드 · 선수 기록 판 자리: ' + P); }
  // settings row
  const p2 = await ctx.newPage(); p2.on('pageerror', e => errs.push(String(e))); await p2.goto(U + '/'); await sleep(3000);
  // ov-gear-v1 (jacob card B): a window's ⚙ opens the FM list with that row open; no button over FM while something is on
  { const ck = await ctx.newPage(); ck.on('pageerror', e => errs.push('CK ' + e)); await ck.goto(U + '/?overlay=1&ck=1');
    await ck.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 }); await ck.evaluate(() => { window.__msgs = []; window.chrome.webview.postMessage = m => window.__msgs.push(String(m)); });
    await sleep(2500); const c0 = await ck.evaluate(() => ({ pill: !!document.querySelector('#ovRoot .ovk-pill'), list: !!document.querySelector('#ovRoot .ovk'), last: (window.__msgs || []).filter(m => /^ov:(show|hide)/.test(m)).pop() || '' }));
    const nw = await ctx.newPage(); nw.on('pageerror', e => errs.push('GN ' + e)); await nw.goto(U + '/?overlay=1&note=1'); await nw.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 40000 });
    await nw.evaluate(() => { window.chrome.webview.postMessage = () => { }; }); await nw.waitForSelector('#ovRoot [data-ovgear]', { timeout: 15000 }).catch(() => { });
    const hasG = await nw.evaluate(() => { const g = document.querySelector('#ovRoot [data-ovgear]'); if (g) g.click(); return g ? g.getAttribute('data-ovgear') : ''; });
    await sleep(1800); const c1 = await ck.evaluate(() => ({ head: (() => { const h = document.querySelector('#ovRoot .ovk-h'), x = document.querySelector('#ovRoot .ovk-x'); if (!h || !x) return 'none'; const r = h.getBoundingClientRect(), q = x.getBoundingClientRect(); return r.height > 20 && r.top >= 0 && q.width > 8 && q.top >= 0 && !window.scrollY ? 'ok' : JSON.stringify([r.top, r.height, q.top, q.width, window.scrollY]); })(), list: !!document.querySelector('#ovRoot .ovk'), open: (document.querySelector('#ovRoot .ovk-rw.open [data-ovkk]') || {}).getAttribute ? document.querySelector('#ovRoot .ovk-rw.open [data-ovkk]').getAttribute('data-ovkk') : '', last: (window.__msgs || []).filter(m => /^ov:(show|hide)/.test(m)).pop() || '' }));
    if (process.env.SHOT) { await ck.screenshot({ path: path.join(RUN,'list.png'), clip: { x: 0, y: 0, width: 380, height: 640 } }); await nw.hover('#ovRoot'); await sleep(300); await nw.screenshot({ path: path.join(RUN,'info.png'), clip: { x: 0, y: 0, width: 460, height: 140 } }); }
    ok('K-gear', !c0.pill && !c0.list && /hide|^$/.test(c0.last) && hasG === 'gslive' && c1.list && c1.open === 'gslive' && /^ov:show/.test(c1.last), '창의 ⚙ → FM 목록이 그 창 줄을 펼친 채 열림 · 평소엔 FM 위 버튼 없음: ' + JSON.stringify({ c0, hasG, c1 }));
    ok('K-head', c1.head === 'ok', '⚙ 목록 맨 위 제목 + ✕ 보임 (PC 225 G1: 제목 · ✕ 없이 열렸음) ' + c1.head);
    // ov-gear-close-v1 (PC 225 G1): ⚙ again closes the list
    await nw.evaluate(() => { const g = document.querySelector('#ovRoot [data-ovgear]'); if (g) g.click(); }); await sleep(1800);
    const c2 = await ck.evaluate(() => ({ list: !!document.querySelector('#ovRoot .ovk'), last: (window.__msgs || []).filter(m => /^ov:(show|hide)/.test(m)).pop() || '' }));
    ok('K-gear2', !c2.list && /hide/.test(c2.last), '⚙ 한 번 더 → 목록 닫힘: ' + JSON.stringify(c2));
    await nw.close(); await ck.close(); }
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  for (const r of rows) console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2]);
  const bad = rows.filter(r => !r[1]).length; console.log(bad ? 'FAIL ' + bad : 'OK ' + rows.length);
  await b.close(); srv.kill(); process.exit(bad ? 1 : 0);
})();
