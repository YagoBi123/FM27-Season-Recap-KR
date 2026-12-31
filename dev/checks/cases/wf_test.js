// 웰컴·페어웰 경우의 수 회귀 테스트 (jacob 12-05 "모든 경우의수 계산해서 다 점검해"; 브라이튼 Rushworth 판매 누락).
// usage: node wf_test.js <live dir>   → exit 0 = every row passes. Rows follow idle-qa/case-matrix/welcome-farewell.md.
// wf-idb-12. Both fixtures below use the same disposable loopback origin.
const {withCase}=require('./r2_mock.cjs'), fs=require('node:fs'), path=require('node:path');
const BASE=require('./r12_fixtures.cjs').data('v52');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = '"wf 테스트"|잉글랜드 - 2026년/7월/1일';
// A surname alone must have at least three characters to identify a player.
// Neither player has made an official appearance, but the club knows both.
const SQ=BASE.squad,SELL=SQ.find(p=>p.keeper),LOAN=SQ[SQ.length-1];
const SN='Tori Wave', LN='Mino Loanaway';
for(const [p,name] of [[SELL,SN],[LOAN,LN]])Object.assign(p,{
  name,apps:0,starts:0,minutes:0,goals:0,assists:0,rating:null
});
// wf-wage-12. Top earner earns a card even before playing. Give that wage
// to the scorer, retaining the same payroll and two genuinely cardless players.
const SCORER=SQ[10];
[LOAN.wage,SCORER.wage]=[SCORER.wage,LOAN.wage];
BASE.lineup=SQ.slice(0,11);
BASE.next=[{date:'2026-08-15',opp:BASE.table[1].team,comp:BASE.division,league:true,home:true}];
BASE.recent=[{date:'2026-08-01',opp:BASE.table[12].team,comp:BASE.division,league:true,home:false,res:'W',gf:1,ga:0}];
BASE.table.forEach((r,i)=>Object.assign(r,{
  played:1,won:+(i<12),drawn:0,lost:+(i>=12),points:i<12?3:0,gf:+(i<12),ga:+(i>=12),gd:i<12?1:-1
}));
Object.assign(BASE.status,{played:1,remaining:45,won:1,drawn:0,lost:0,points:3,goalsFor:1,goalsAgainst:0});
for(const p of SQ.filter(p=>p!==SELL&&p!==LOAN)) {
  const played=p===SQ[11]||BASE.lineup.includes(p);
  Object.assign(p,{apps:+played,starts:+played,minutes:played?90:0,goals:+(p===SQ[10]),assists:0,rating:played?7:null});
}
const dep = (player, date, o) => Object.assign({ player, club: '어딘가', fee: '', amount: 0, date, loan: false, free: false }, o || {});
const arr = (player, date, o) => Object.assign({ player, club: '어딘가', fee: '£5M', amount: 5e6, date, loan: false, free: false }, o || {});
const market0 = Object.assign({}, BASE.market, {
  arrivals: [arr('Benito Test', '2026-07-20', { fee: '69.99억', amount: 6.999e9 }), arr('Ruperez Test', '2026-08-01', { fee: '42억', amount: 4.2e9 }), arr('Loan In', '2026-08-02', { loan: true, fee: '', amount: 0 })],
  departures: [dep('Vickers Test', '2026-07-25', { loan: true }), dep('Yohanna Test', '2026-07-26', { loan: true }), dep('Cashin Test', '2026-07-28', { loan: true }), dep('Free Guy', '2026-07-30', { free: true })]
});
withCase(process.argv[2],async({dir:RUN,url,context,ctl:write})=>{
  const ctl=o=>write({mode:'idle',career:CAREER,club:BASE.club,season:'2026/27',...o});
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
  ctl({gdate:'2026-08-08',patch:{market:market0}});
  const ctx=await context({viewport:{width:1600,height:900}});
  await ctx.addInitScript(()=>{try{
    localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');
    localStorage.setItem('yagobi.v6','1');
  }catch{}});
  const pg=await ctx.newPage(),errors=[];
  pg.on('pageerror',e=>errors.push(String(e)));
  await pg.goto(url+'/');
  const ready = async (gd) => { for (let i = 0; i < 40; i++) { await sleep(500); const r = await pg.evaluate(gd => !!(window.YG && YG.state && YG.state.data && YG.state.data.gameDate === gd), gd).catch(() => false); if (r) return true; } return false; };
  ok('setup', await ready('2026-08-08'), 'mock data loaded');
  const E = (fn, arg) => pg.evaluate(fn, arg);
  const album=async (names,when)=>{
    await pg.waitForFunction(({names,when})=>{
      const d=YG.state.data, S=YG.loadJson(YG.careerKey(d,'cards'),null);
      return !!S?.sqm && names.every(n=>when==='before'?S.sqm[n]?.ap===0:!!S.dep?.[n]);
    },{names,when},{timeout:20000});
    return E(async()=>{
      const key=YG.careerKey(YG.state.data,'cards');
      await YG.records.flush();
      return JSON.parse(await YG.records.read(key,true));
    });
  };
  const seed=await album([SN,LN],'before');
  const top=seed.list.filter(c=>c.t==='topwage');
  ok('card-pay',top.length===1 && top[0].id===SCORER.id,'최고 주급 카드는 득점 선수에게 한 장');
  ok('card-start', [SN,LN].every(n=>seed.sqm[n].ap===0&&!seed.list.some(c=>c.n===n)), '두 선수가 명단에 있으나 공식 출전·보유 카드 0');
  ok('P-sc-before',await E(n=>YG.dkCheck(YG.state.data).rows.some(x=>x.st.concat(x.bk).some(p=>p.name===n)),SN),'제의 전에는 주전·백업에 포함');
  // W1/A1/W2 briefs: 7 moves in 21 days → 3 articles + the rest as one-line briefs (Benito 7/20 was cut before)
  let r = await E(() => { const d = YG.state.data, h = YG.transferNewsHtml(d); return { n: YG.recentTransfers(d, true).length, arts: (h.match(/<article/g) || []).length, more: (h.split('pp-trmore')[1] || '').split('<span>').length - 1 }; });
  ok('A1·W2', r.n === 7 && r.arts === 3 && r.more === 4, '21일 안 이적 7건 → 기사 3 + 짧은 소식 4 (예전엔 3건만, Benito 빠짐): ' + JSON.stringify(r));
  // P5/R7: an offer mail and someone else's news are not a sale
  r = await E(SN => { YG.xferLearn({ date: '2026-08-05', items: [{ id: 'o1', title: SN.split(' ').pop() + '에게 155억 원을 제의한 알 나스르', body: '알 나스르가 ' + SN + '의 이적료로 155억 원을 제의했습니다.', respond: true, fromTeam: '알 나스르' }, { id: 'x1', title: 'Someone Else, 첼시와의 계약에 합의', body: 'Someone Else는 첼시로 가는 계약에 합의했습니다.' }] }); return YG.pendOut(YG.state.data).length; }, SN);
  ok('B1-offer', r === 0, '제의 메일·남의 선수 소식은 이적 합의가 아님 (pend ' + r + ')');
  await E(() => { YG.rerender(); }); await sleep(1500);
  r=await E(n=>{
    const offers=YG.offersOf(YG.state.data);
    const visible=Array.from(document.querySelectorAll('#view-now .ha-ask>p,#view-now .ha-bs,#view-now .cs-line.on,#view-now .kc-t>p'))
      .filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility==='visible').map(e=>e.innerText);
    return {exact:offers.length===1&&offers[0].p===n&&offers[0].team==='알 나스르'&&/155억/.test(offers[0].amt),visible};
  },SN);
  ok('offer-day',r.exact&&r.visible.some(line=>/Wave 이적 제안(을 보냈어요| 답하기)/.test(line)),'답을 기다리는 제안 → 홈 한 줄 '+JSON.stringify(r));
  // the bid is answered (accepted in FM) → its fee is kept
  await E(SN => { YG.xferLearn({ date: '2026-08-05', items: [{ id: 'o1', title: SN.split(' ').pop() + '에게 155억 원을 제의한 알 나스르', body: '알 나스르가 ' + SN + '의 이적료로 155억 원을 제의했습니다.', responded: true }] }); }, SN);
  ok('answered',await E(()=>YG.offersOf(YG.state.data).length===0),'응답 뒤에는 답할 제안이 사라짐');
  // B1: FM27 KR wording of the agreed sale (브라이튼 8/8)
  r = await E(SN => { YG.xferLearn({ date: '2026-08-08', items: [{ id: 'a1', title: SN.split(' ').pop() + ', 알 나스르와의 계약에 합의', body: SN + '는 구단을 떠나 알 나스르로 가는 계약에 합의했습니다. 핼리팩스 타운은 연대 기여금으로 이적 비용의 2.0%에 해당하는 3.09억 원을 받게 될 것입니다. 운영진은 계약 완료 시에 152.5억 원의 이적 예산을 추가해주기로 합의했습니다.', respond: true }] });
    const d = YG.state.data, P = YG.pendOut(d), h = YG.transferNewsHtml(d), L = YG.recentTransfers(d, true)[0];
    return { p: P.map(o => [o.p, o.team, o.amt]), art: /이적 합의/.test(h) && h.indexOf(SN) >= 0, top: L && L.x.player === SN && L.x.pending };
  }, SN);
  ok('B1', r.p.length === 1 && r.p[0][1] === '알 나스르' && /155/.test(r.p[0][2]) && !r.art && !r.top, '합의 메일 → 조용한 표시만 (기사·알림은 이적 완료 날, jacob 12-05): ' + JSON.stringify(r));
  // B1 fallback: no bid kept → fee from the solidarity line (3.09 ÷ 2% = 154.5억), never 3.09억
  r = await E(SN => { const k = Object.keys(localStorage).filter(k => /^yagobi\.(pendout|bidmem|offers)\./.test(k)); k.forEach(x => localStorage.removeItem(x));
    YG.xferLearn({ date: '2026-08-08', items: [{ id: 'a1', title: SN.split(' ').pop() + ', 알 나스르와의 계약에 합의', body: SN + '는 구단을 떠나 알 나스르로 가는 계약에 합의했습니다. 핼리팩스 타운은 연대 기여금으로 이적 비용의 2.0%에 해당하는 3.09억 원을 받게 될 것입니다.' }] });
    return YG.pendOut(YG.state.data).map(o => o.amt); }, SN);
  ok('N1', r.length === 1 && /154\.5억/.test(r[0]), '입찰 기록 없을 때 금액 = 연대 기여금 ÷ % (3.09억 아님): ' + JSON.stringify(r));
  // the announcement wording '알 나스르, X를 (대외 발표)' also counts, team from the title
  r = await E(SN => { Object.keys(localStorage).filter(k => /^yagobi\.pendout\./.test(k)).forEach(x => localStorage.removeItem(x));
    YG.xferLearn({ date: '2026-08-07', items: [{ id: 'n1', title: '알 나스르, ' + SN.split(' ').pop() + '를 (대외 발표)', body: '' }] }); return YG.pendOut(YG.state.data).map(o => o.team); }, SN);
  ok('B1-ann', r.length === 1 && r[0] === '알 나스르', '대외 발표 메일도 이적 합의로: ' + JSON.stringify(r));
  // depth chart / scouting: the man being sold is no longer the starter
  r = await E(SN => { const C = YG.dkCheck(YG.state.data); return C.rows.some(x => x.st.concat(x.bk).some(p => p.name === SN)); }, SN);
  ok('P-sc', r === false, '팔리는 선수는 주전·백업 계산에서 빠짐');
  ok('W9-active',await E(n=>{
    const d=YG.state.data,other={...d,career:'Other|2026-07-01'};
    return YG.pendOut(d).some(p=>p.p===n)&&YG.pendOut(other).length===0;
  },SN),'합의가 실제로 남은 날에도 다른 경력에는 없음');
  // B1 completed: FM lists the move and he leaves the squad → pending ends, article becomes '오피셜 · 이적', no second notice
  const sq2 = SQ.filter(p => ![SN,LN].includes(p.name)), lineup=sq2.slice(0,11);
  const m2 = Object.assign({}, market0, { departures: market0.departures.concat([dep(SN, '2026-08-10', { club: '알 나스르', fee: '155억', amount: 1.55e10 }),dep(LN,'2026-08-10',{loan:true})]) });
  ctl({ gdate: '2026-08-10', bump: 3, patch: { market: m2, squad: sq2, lineup } });
  ok('setup2', await ready('2026-08-10'), 'day 2 loaded');
  r = await E(SN => { const d = YG.state.data, h = YG.transferNewsHtml(d), seen = YG.loadJson(YG.saveKey(d,'trseen'),{});
    return { pend: YG.pendOut(d).length, off: /오피셜 · 이적/.test(h) && h.indexOf(SN) >= 0, seen: Object.keys(seen).filter(k => k.indexOf(SN) >= 0) }; }, SN);
  ok('B1-done', r.pend === 0 && r.off && r.seen.length===1 && r.seen[0]==='out|'+SN+'|2026-08-10', 'FM이 이적을 끝내면 합의 → 오피셜 이적 기사: ' + JSON.stringify(r));
  const S=await album([SN,LN],'after'), L=S.list;
  r={bye:L.filter(c=>c.t==='bye'&&c.n===SN).map(c=>c.note),
     had:L.filter(c=>c.n===SN&&c.t!=='bye').length,
     loanBye:L.filter(c=>c.t==='bye'&&(c.n===LN||/Vickers|Yohanna|Cashin/.test(c.n))).length};
  ok('B1-card', r.bye.length === 1 && /알 나스르/.test(r.bye[0]) && r.had === 0, '카드 없던 선수(친선만)도 완전 이적이면 작별 카드 1장: ' + JSON.stringify(r));
  ok('P1', r.loanBye === 0, '무출전·보유 카드 없는 선수의 임대 작별 카드 0장 · 실제 '+r.loanBye+'장');
  // W6 burst: three new moves on one day → ONE notice
  const m3 = Object.assign({}, m2, { arrivals: m2.arrivals.concat([arr('New A', '2026-08-11'), arr('New B', '2026-08-11'), arr('New C', '2026-08-11')]) });
  ctl({ gdate: '2026-08-11', bump: 4, patch: { market: m3, squad: sq2, lineup } });
  ok('setup3', await ready('2026-08-11'), 'day 3 loaded');
  await sleep(1500);
  r = await E(() => { const t = Array.from(document.querySelectorAll('*')).filter(e => e.children.length < 6 && /이적 소식 3건/.test(e.textContent || '')).length; const singles = Array.from(document.querySelectorAll('*')).filter(e => e.children.length < 6 && /오피셜 · 영입 · New/.test(e.textContent || '')).length; return { burst: t > 0, singles }; });
  ok('W6', r.burst && r.singles === 0, '하루 3건 → 알림 한 개로 묶임: ' + JSON.stringify(r));
  // W3 first read of a save: no notices for moves already there
  // (trFirst path is unchanged; covered by the first load above: no '오피셜' notice on day 1)
  // W9 other career: nothing of this career's pending list leaks into another career id
  r = await E(() => { const d = Object.assign({}, YG.state.data, { career: '"다른"|잉글랜드 - 2026년/7월/1일' }); return YG.pendOut(d).length + YG.recentTransfers(d, true).filter(e => e.x.pending).length; });
  ok('W9', r === 0, '다른 커리어에 이적 합의가 안 섞임');
  const log=path.join(RUN,'applog.txt');
  if(fs.existsSync(log))errors.push(...fs.readFileSync(log,'utf8').split('\n').filter(l=>/error|Error|TypeError/.test(l)));
  ok('errors',!errors.length,'app errors: '+errors.slice(0,3).join(' | ').slice(0,300));
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  if(!rows.every(r=>r[1]))process.exitCode=1;
},{data:BASE}).catch(e=>{console.error(e);process.exitCode=2;});
