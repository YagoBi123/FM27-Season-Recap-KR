// coin-audit-v1 (jacob 12-11 "코인 시스템 다시 활성화하니까 문제없는지도 다 돌아보고"): Y코인 end to end after dp-v1 brings the 🎯 승부 예측 back.
// One browser profile (= one PC), four matches on the mock server:
//   M1  bet + exact score → the stake comes back, winnings go to the wallet, paid once (FC.paid), league +1
//   M1' the same match played again from the start (save reloaded) → nothing more: no bet, no jar, no league, no wallet change
//   M2  a bet placed, then FM loads another save before full time, then the first save plays its next match → the stake comes back once
//   M3  main window + overlay window (main held back, overlay settles) → paid once; a save from the stale main window right after
//       must not drop the jar / bring the bet back
//   END season over → half the jar once; reload → not again; the next season starts with nothing owed
// usage: node coin_test.js [live | repo root] [port]
const main=require('./r13_case.cjs');
const fs=require('node:fs'),path=require('node:path');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const SPEED = 0.052;
const SNAP = () => { const X = YG.shop.__x, s = X.shop(), sea = String(YG.state.data.season || '').slice(0, 9) || '시즌', A = s.ach || {}; const FCx = YG.loadJson(X.career(),{});
  return { w: YG.shop.wallet(), earned: s.earned, spent: s.spent, pot: (s.pot || {})[sea] || 0, potPaid: (s.potPaid || {})[sea] || 0, ap: A.paid || 0, xtra: Object.values(s.xtra || {}).reduce((a, b) => a + b, 0), bl: (s.betLog || []).length, bet: s.bet || null, paid: Object.keys((FCx && FCx.paid) || {}).length, pl: (FCx.pl && FCx.pl.n) || 0, last: s.last || null, sea: sea,
    receipts:(s.log||[]).filter(x=>x.pot).map(x=>({total:x.total,settle:x.settle,day:x.day})),
    instant:(s.log||[]).filter(x=>x.qr).length, rlog: (s.rlog || []).length }; };
// coin-ledger-r12. Start before M1, with no later scores in 'recent'.
// A result dated Oct 26 or Nov 25 would earn its own instant-result pay.
// A non-champion earning ordinary home wins avoids a separate trophy card.
const club=require('./r2_mock.cjs').fixture();
const opponents=['밀월','레스터','포츠머스','셰필드'];
const matchDays=['2027-10-20','2027-10-27','2027-11-03','2027-11-10'];
const [first,second]=club.table;
Object.assign(first,{team:second.team,mine:false});
Object.assign(second,{team:club.club,mine:true});
Object.assign(club.status,{position:second.pos,points:second.points,won:second.won,drawn:second.drawn,
  lost:second.lost,goalsFor:second.gf,goalsAgainst:second.ga});
club.gameDate='2027-10-19';club.seasonComplete=false;
club.recent[0].opp=club.table[2].team;
club.next=opponents.map((opp,i)=>{
  club.table[4+i].team=opp;
  return {date:matchDays[i],opp,home:true,league:true,comp:club.division};
});
main.run(async ({browser:b, dir:RUN, url:U}) => {
  const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ t0: Date.now() / 1000, speed: SPEED }, o)));
  ctl({ mode: 'idle', date: '2027-10-19' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await ctx.addInitScript(({epoch,rate})=>{
    const now=Date.now, later=window.setTimeout.bind(window), repeat=window.setInterval.bind(window);
    Date.now=()=>epoch+(now()-epoch)*rate;
    window.setTimeout=(fn,ms,...xs)=>later(fn,ms/rate,...xs);
    window.setInterval=(fn,ms,...xs)=>repeat(fn,ms/rate,...xs);
  },{epoch:Date.now(),rate:2.5});
  const open = async (q) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push((q || 'main') + ': ' + String(e))); await p.goto(U + '/' + (q || ''));
    await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }); return p; };
  // Keep the same clock in the two windows, including reload. Preserve
  // the 4 s leader lease, 1.2 s transfer and 6 s rewards check in game time.
  // A real FullTime marker from srv.py follows the last score (whistle).
  // Hold the mock at 1' until both the wager and the handoff are recorded.
  const waitC = async (pg,f,ms=15000) => {
    try { await pg.waitForFunction(f,null,{polling:85,timeout:ms}); }
    catch (error) {
      const info=await pg.evaluate(()=>{
        const F=YG.mods?.fanchat,C=F?._debug();
        return {day:YG.state.data?.gameDate,lead:F?._lead(),min:C?.snap?.min,id:C?.id,over:C?.over,settled:C?.settled};
      });
      console.error('waiting for',String(f),info); throw error;
    }
    return true;
  };
  async function tick(pg) {
    const last=await pg.evaluate(()=>YG.state.lastOk);
    await pg.waitForFunction(at=>YG.state.lastOk>at,last,{polling:100,timeout:12000});
    await pg.evaluate(()=>YG.records.flush());
  }
  async function rewards(pg) {
    // econSettle schedules an achievement check 6 s after a paid game.
    // Include it even when the handoff or save has already taken a while.
    await waitC(pg,()=>{const s=YG.shop.__x.shop();return !!s.last && Date.now()-s.last.at>=6100;});
    await pg.evaluate(()=>YG.records.flush());
  }
  let p = await open(); await p.evaluate(() => YG.shop.__x.ensure()); await tick(p);
  const snap = pg => pg.evaluate(SNAP);
  const toGame=async pg=>{
    await pg.evaluate(()=>document.querySelector('[data-go="game"]')?.click());
  };

  const fast = async pg => { const m = await pg.evaluate(() => { const C = YG.mods.fanchat._debug(); return (C && C.snap && C.snap.min) || 10; }); const c = JSON.parse(fs.readFileSync(path.join(RUN, 'ctl.json'))); ctl(Object.assign(c, { t0: Date.now() / 1000, start: m + 1, speed: SPEED, whistle:true })); };
  const bet = async (pg, amtIx, sc) => {
    await pg.waitForSelector('.card.fc[data-fc] [data-fctab="don"]',{state:'attached'});
    await pg.evaluate(()=>document.querySelector('.card.fc [data-fctab="don"]').click());
    await waitC(pg,()=>!!document.querySelector('.card.fc .fp-go'));
    const clk = async sel => pg.evaluate(s=>document.querySelector('.card.fc '+s).click(),sel);
    for (let i = 0; i < sc[0]; i++) await clk('[data-fcsc="u+"]'); for (let i = 0; i < sc[1]; i++) await clk('[data-fcsc="t+"]');
    const chip = await pg.evaluate(i => { const c = document.querySelectorAll('.card.fc .fp-a')[i]; return c ? c.getAttribute('data-fcamt') : null; }, amtIx); if (chip != null) await clk('.fp-a[data-fcamt="' + chip + '"]');
    await clk('.fp-go'); await waitC(pg,()=>!!YG.shop.__x.shop().bet); await pg.evaluate(()=>YG.records.flush()); const r = await pg.evaluate(() => YG.shop.__x.shop().bet || null); return r; };
  const settled = pg => waitC(pg, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.over && C.settled); }, 25000);

  // ── M1 ──
  await toGame(p); const s0 = await snap(p);
  ctl({ mode: 'live', start: 1, speed: 1e8, date: '2027-10-20' }); await toGame(p);
  await waitC(p, () => { const C = YG.mods.fanchat?._debug(); return C && /2027-10-20/.test(C.id) && C.snap && C.snap.min >= 1 && C.snap.min <= 8; }, 20000);
  const b1 = await bet(p, 2, [2, 1]); const s1b = await snap(p);
  ok('M1a', b1 && b1.amt > 0 && b1.pick === 'w' && s1b.spent - s0.spent === b1.amt, '걸기: ' + JSON.stringify(b1) + ' · 쓴 돈 +' + (s1b.spent - s0.spent));
  await fast(p); await settled(p); await rewards(p);
  const s1 = await snap(p), win2 = !b1 ? 0 : Math.round(b1.amt * (b1.odds - 1) / 1000) * 1000, mt = s1.last ? s1.last.base + s1.last.rb + s1.last.gk : 0;
  ok('M1b', !s1.bet && s1.bl === s0.bl + 1 && s1.spent === s0.spent, '정산 뒤: 건 코인 돌려받음 (쓴 돈 ' + s0.spent + ' → ' + s1.spent + ') · 기록 +' + (s1.bl - s0.bl));
  // coin-bal-v1: match pay (×1.35) goes to the wallet; the jar gets half of it (= a 25% season bonus after POT_K) · yb-nolimit-v1: the 예측 win goes to the wallet
  const mp = s1.last ? s1.last.pa || 0 : 0, jm = mp * 0.5, dj = s1.pot - s0.pot;
  ok('M1c', mp === Math.round(mt * 1.35 / 1000) * 1000 && dj >= jm && dj <= jm + 60000, '항아리 +' + dj + ' = 경기 보너스 ' + jm + (dj - jm ? ' + 카드 ' + (dj - jm) : '') + ' · 경기 수입 ' + mp + ' (기준 ' + mt + ')');
  ok('M1d', s1.earned - s0.earned === mp + (s1.ap - s0.ap) + (s1.xtra - s0.xtra) + win2, '지갑에 바로 들어온 것 = 경기 ' + mp + ' + 업적 +' + (s1.ap - s0.ap) + ' · 보너스 +' + (s1.xtra - s0.xtra) + ' · 예측 +' + win2 + ' (번 돈 +' + (s1.earned - s0.earned) + ')');
  ok('M1e', s1.paid === s0.paid + 1 && s1.pl === s0.pl + 1, '정산 표시 ' + s0.paid + ' → ' + s1.paid + ' · 예측 리그 ' + s0.pl + ' → ' + s1.pl);
  // ── M1' the same match again ──
  ctl({ mode: 'live', start: 1, speed: 1e8, date: '2027-10-20' });
  const rep = await waitC(p, () => { const C = YG.mods.fanchat?._debug(); return !!(C && C.rep && C.snap && C.snap.min < 20); }, 25000);
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await waitC(p,()=>!!document.querySelector('.card.fc .fc-pred.off'));
  const rt = await p.evaluate(() => ({ go: !!document.querySelector('.card.fc .fp-go'), txt: ((document.querySelector('.card.fc .fc-pred') || {}).textContent || '').slice(0, 40) }));
  ok('R1', rep && !rt.go, '다시 하는 경기: 예측 닫힘 "' + rt.txt + '"');
  await fast(p);
  await waitC(p, () => { const C = YG.mods.fanchat?._debug(); return !!(C && C.over && C.settled); }, 25000); await tick(p);
  const s2 = await snap(p);
  ok('R2', s2.pot === s1.pot && s2.bl === s1.bl && s2.pl === s1.pl && s2.paid === s1.paid && s2.earned - s1.earned === (s2.ap - s1.ap) && s2.spent === s1.spent, '다시 한 경기: 항아리 ' + s1.pot + ' → ' + s2.pot + ' · 기록 ' + s1.bl + ' → ' + s2.bl + ' · 리그 ' + s1.pl + ' → ' + s2.pl + ' · 지갑 ' + s1.w + ' → ' + s2.w);
  // ── M2 bet, then another save, then back ──
  ctl({ mode: 'live', start: 1, speed: 1e8, date: '2027-10-27', opp: '레스터' });
  await waitC(p, () => { const C = YG.mods.fanchat?._debug(); return C && /2027-10-27/.test(C.id) && C.snap && C.snap.min >= 1 && C.snap.min <= 8; }, 25000);
  const b2 = await bet(p, 1, [1, 0]); const s3b = await snap(p);
  ok('S1', b2 && b2.amt > 0 && s3b.spent - s2.spent === b2.amt, '두 번째 경기 걸기 ' + (b2 && b2.amt));
  ctl({ mode: 'idle', career: 'Other|2025-07-01', club: '버밍엄 시티', date: '2027-10-28' }); await waitC(p,()=>YG.state.data?.club==='버밍엄 시티' && YG.state.data.gameDate==='2027-10-28');
  ctl({ mode: 'live', start: 1, speed: 1e8, date: '2027-11-03', opp: '포츠머스' });
  await waitC(p, () => { const C = YG.mods.fanchat?._debug(); return C && /2027-11-03/.test(C.id) && C.snap && C.snap.min >= 1; }, 25000); await waitC(p,()=>!YG.shop.__x.shop().bet);
  const s3 = await snap(p);
  ok('S2', !s3.bet && s3.spent === s2.spent, '다른 세이브 갔다 오니 걸었던 코인 돌려받음 (쓴 돈 ' + s3b.spent + ' → ' + s3.spent + ')');
  await fast(p); await settled(p); await rewards(p); const s3e = await snap(p);
  ok('S3', s3e.spent === s3.spent && s3e.bl === s3.bl, '안 건 경기 끝: 쓴 돈 그대로 · 예측 기록 그대로');
  // ── M3 two windows ──
  ctl({ mode: 'live', start: 1, speed: 1e8, date: '2027-11-10', opp: '셰필드' });
  const ov = await open('?overlay=1');
  await waitC(p, () => { const C = YG.mods.fanchat?._debug(); return C && /2027-11-10/.test(C.id) && C.snap && C.snap.min >= 1 && C.snap.min <= 8; }, 25000);
  await waitC(p,()=>YG.mods.fanchat._lead() && !YG.mods.fanchat._debug().syncAt);
  await waitC(ov,()=>/2027-11-10/.test(YG.mods.fanchat?._debug()?.id));
  const s4a = await snap(p); const b3 = await bet(p, 2, [2, 1]);
  await p.evaluate(() => YG.mods.fanchat._stop());   // main held back (FM in front) → the overlay window runs the room and settles
  await waitC(ov,()=>{
    const C=YG.mods.fanchat?._debug();
    return /2027-11-10/.test(C?.id) && !C.syncAt && !C.over &&
      JSON.parse(localStorage.getItem('yagobi.fclead')||'{}')?.who==='ov';
  });
  await fast(ov);
  const ovSet = await waitC(ov, () => { const C = YG.mods.fanchat && YG.mods.fanchat._debug(); return !!(C && C.over && C.settled); }, 25000);
  // the stale main window saves right after (a shop click, a title tick …) before it read the other window's settle
  await p.evaluate(() => { const X = YG.shop.__x; X.save(); });
  await sleep(500);
  const st4 = await p.evaluate(() => { const k = YG.shop.__x.career(), o = YG.loadJson(k,null), s = o.shop, sea = String(YG.state.data.season).slice(0,9); return { blx: (s.betLog || []).map(x => x.day + ':' + x.amt), pot: (s.pot || {})[sea] || 0, bet: s.bet || null, bl: (s.betLog || []).length, spent: s.spent, earned: s.earned, last: s.last && s.last.id }; });
  const win3 = b3 ? Math.round(b3.amt * (b3.odds - 1) / 1000) * 1000 : 0;
  ok('W1', ovSet && st4.last && /2027-11-10/.test(st4.last), '창 두 개: 위 화면 창이 정산 ' + st4.last);
  ok('W2', !st4.bet && st4.bl === s4a.bl + 1 && st4.pot >= s4a.pot && st4.earned - s4a.earned >= win3 && st4.spent === s4a.spent, '정산 직후 예전 창이 저장해도: 항아리 ' + s4a.pot + ' → ' + st4.pot + ' · 지갑 번 돈 +' + (st4.earned - s4a.earned) + ' (예측 ' + win3 + ' 포함) · 남은 걸기 ' + JSON.stringify(st4.bet) + ' · 쓴 돈 ' + s4a.spent + ' → ' + st4.spent);
  await p.evaluate(() => YG.mods.fanchat._start());
  await waitC(p,()=>/2027-11-10/.test(YG.shop.__x.shop().last?.id));
  await rewards(p);
  const s4 = await snap(p); const ov4 = await snap(ov);
  ok('W3', s4.paid === s4a.paid + 1 && s4.pot === ov4.pot && s4.bl === s4a.bl + 1 && !s4.bet, '두 창 모두: 한 번만 정산 (정산 ' + s4a.paid + ' → ' + s4.paid + ') · 항아리 같음 ' + s4.pot + '/' + ov4.pot);
  await ov.close();
  // ── END season ──
  ctl({mode:'idle',date:'2028-05-20',patch:{seasonComplete:true,next:[]}});
  await waitC(p,()=>YG.state.data?.gameDate==='2028-05-20' && !!YG.shop.__x.shop().potPaid?.['2027/28']);
  await tick(p);
  const s5=await snap(p), half=Math.round(s4.pot*0.5/1000)*1000;
  const single=a=>a.receipts.length===1&&a.receipts[0].total===half&&a.receipts[0].settle===half&&a.receipts[0].day==='2028-05-20';
  const audit=(a,b)=>JSON.stringify({season:b.sea,pot:[a.pot,b.pot],paid:[a.potPaid,b.potPaid],earned:b.earned-a.earned,
    achievements:b.ap-a.ap,extra:b.xtra-a.xtra,spent:b.spent-a.spent,instant:b.instant,receipts:b.receipts});
  ok('E1',s4.sea==='2027/28'&&s4.sea===s5.sea&&s4.pot>0&&s4.potPaid===0&&!s4.receipts.length&&
    s5.pot===s4.pot&&s5.potPaid===s4.pot&&single(s5)&&!s5.instant&&s5.spent===s4.spent&&
    s5.earned-s4.earned>=half&&s5.earned-s4.earned===half+(s5.ap-s4.ap)+(s5.xtra-s4.xtra),
    '시즌 끝 · 항아리 절반 '+half+' 한 번 '+audit(s4,s5));
  // Reconstruct the mean from the three match days. Neither the new receipt
  // nor the two older season rewards belong in a per-game calculation.
  const pm=await p.evaluate(days=>{
    const X=YG.shop.__x,s=X.shop(),before=X.perMatch(),n=s.log.length;
    const rows=s.log.filter(x=>days.includes(x.day));
    const expected=rows.reduce((a,x)=>a+x.total,0)/days.length;
    try{
      for(const k of ['2025/26','2026/27'])s.log.push({day:'20'+k.slice(5)+'-05-20',opp:'',sc:'',
        comp:'🏁 '+k+' 시즌 기록 보상',don:0,settle:11800000,total:11800000,pot:1});
      return {before,pm:X.perMatch(),T:X.econ(YG.state.data,null).T,expected,days:rows.map(x=>x.day)};
    }finally{s.log.length=n;}
  },[matchDays[0],matchDays[2],matchDays[3]]);
  ok('E1b',pm.days.length===3&&new Set(pm.days).size===3&&pm.expected>0&&
    pm.before===pm.expected&&pm.pm===pm.expected&&pm.pm<=pm.T*2,
    '시즌 보상을 넣기 전후 모두 실제 세 경기 평균 · 경기 기준 2배 이하 '+JSON.stringify(pm));
  await p.evaluate(async()=>{await YG.records.flush();});
  await p.reload(); await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }); await p.evaluate(() => YG.shop.__x.ensure()); await tick(p);
  const s6=await snap(p);
  ok('E2',s6.sea===s5.sea&&s6.spent===s5.spent&&s6.earned-s5.earned===s6.ap-s5.ap&&
    s6.pot===s5.pot&&s6.potPaid===s5.potPaid&&single(s6),'다시 켜도 중복 지급 없음 '+audit(s5,s6));
  // The new season starts with no results or appearances of its own.
  const squad=club.squad.map(x=>({...x,apps:0,goals:0,assists:0,minutes:0,rating:null}));
  const table=club.table.map(x=>({...x,played:0,won:0,drawn:0,lost:0,gf:0,ga:0,gd:0,points:0}));
  const status={played:0,size:8,remaining:28,position:0,points:0,won:0,drawn:0,lost:0,goalsFor:0,goalsAgainst:0};
  ctl({mode:'idle',date:'2028-07-02',season:'2028/29',
    patch:{seasonComplete:false,next:[],recent:[],squad,lineup:squad.slice(0,11),table,status}});
  await waitC(p,()=>YG.state.data?.season==='2028/29');
  await tick(p);
  const s7=await snap(p);
  ok('E3',s7.sea==='2028/29'&&s7.sea!==s6.sea&&s7.spent===s6.spent&&s7.earned-s6.earned===s7.ap-s6.ap&&
    s7.pot===0&&s7.potPaid===0&&single(s7)&&!s7.instant,'새 시즌 항아리 0 · 추가 지급 없음 '+audit(s6,s7));
  const pops = await p.evaluate(() => document.querySelectorAll('.fc-al, #ysk-settle').length);
  ok('Z1', !pops, '코인 팝업 · 정산 창 ' + pops);
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' / ') : ''));
  try { console.log('applog', fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /settle|rebased/.test(l)).join('\n')); } catch (e) { }
  console.log((pass === n ? '✅' : '❌') + ' coin ' + pass + '/' + n);
  process.exitCode = pass === n ? 0 : 1;
}, {data:club}).catch(main.fail);
