// The same game is corrected after the whistle. node ft2_test.js <live dir> [unused] [v5]
const {withCase,opp,other,comp} = require('./r2_mock.cjs');
const LIVE=process.argv[2], V5=process.argv[4]==='v5';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const D='2027-10-20', NX=[{date:D,comp,opp,home:true,league:true},{date:'2027-10-27',comp,opp:other,home:false,league:true}];
const OLD=[{date:'2027-10-13',comp,opp:other,home:true,league:true,res:'W',gf:1,ga:0,logo:5}];
const rows=[]; const ok=(id,cond,msg)=>rows.push([id,!!cond,msg]);
withCase(LIVE,async ({url,context,ctl:send,base})=>{
  const ctl=o=>send({...o,mode:o.mode||'idle',date:D,run:process.env.FT_OPP2?'case-run-3':undefined,
    bump:o.bump?2e9+o.bump:0,whistle:true,patch:{recent:OLD,next:NX,...(o.mode!=='live'?{liveMatch:{scores:[]}}:{}),...o.patch}});
  ctl({});
  const pg=await (await context({viewport:{width:1600,height:900}})).newPage();
  const errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('request', q => { if (/\/api\/log/.test(q.url())) { const t = q.postData() || ''; if (/^\[ft\]/.test(t)) logs.push(t); } });
  await pg.goto(url + '/api/version');
  await pg.evaluate(v5 => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); if (v5) localStorage.setItem('yagobi.v6', '0'); }, V5);
  await pg.goto(url + '/'); await sleep(5000);
  // a first match so 'lastmatch' exists (as on a real save), then the day of the test match
  await pg.reload(); await sleep(4000);   // F5 before kick-off
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.08, start: 0 });
  await sleep(4000);
  ok('live', await pg.evaluate(() => !!(YG.state.data.liveMatch && YG.state.data.liveMatch.match && YG.state.data.liveMatch.match.live)), 'live match seen');
  const VIEW = process.env.FT_VIEW || 'game'; await pg.evaluate(v => { try { YG.navGo(v); } catch (e) { } }, VIEW);
  for (let i = 0; i < 30; i++) { await sleep(1000); const dn = await pg.evaluate(() => { const m = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return !!(m && m.done); }); if (dn) break; }
  await sleep(5000);
  const pre=await pg.evaluate(()=>{
    window.__quick=YG.state.ftFast?.box || document.querySelector('.matchres');
    return !!window.__quick;
  });
  ok('initial',pre,'quick card ready');
  // FM ends the match: live block gone, the result in FM's list a bit later
  ctl({ mode: 'idle', bump: 1, patch: { next: NX.slice(1) } }); await sleep(6000);
  const teams=base.table.map(x=>x.team);
  const roundFx=[0,2,4,6].map(i=>({d:D,h:teams[i],a:teams[i+1],r:true,hs:i?1:7,as:1}));
  ctl(Object.assign({ mode: 'idle', bump: 2, res: [7, 1], patch: { next: NX.slice(1),roundFx } }, process.env.FT_OPP2 ? { opp: process.env.FT_OPP2 } : {})); await sleep(9000);   // ft3: FM's list may name the opponent differently
  const r=await pg.evaluate(date=>{
    const rows=(YG.state.mcS?.list||[]).filter(x=>x.date===date), box=document.querySelector('.matchres');
    return {career:YG.state.data.career, n:rows.length, id:rows[0]?.away, pts:rows[0]?.pts?.length, hs:rows[0]?.hs, as:rows[0]?.as,
      same:window.__quick===box, boxes:document.querySelectorAll('.matchres').length, steps:box?._ffl?.S, g:box?._ffl?.g, stored:JSON.parse(localStorage.getItem('yagobi.crestart')||'{}')};
  },D);
  ok('career',r.career===base.career && (r.stored[base.career]?.gens||[]).length===1,JSON.stringify(r.stored));
  // In-place updates need no second 'record' log. Check the actual stored flow for both original and abbreviated names.
  ok('flow',r.n===1 && r.pts>3 && +r.hs===7 && +r.as===1 && r.id===(process.env.FT_OPP2||opp),JSON.stringify(r));
  ok('one',r.boxes===1 && r.same && (V5 || (r.g?.gf===7 && r.g?.league && r.steps.includes('round'))),'one result with the corrected flow');
  const quick = logs.filter(t => /quick result pop-up/.test(t)), fix = logs.filter(t => /quick card score .* → FM 7-1/.test(t)), sw = logs.filter(t => /quick card swapped/.test(t));
  ok('quick', quick.length === 1, 'one quick card at the whistle: ' + quick.join(' | '));
  ok('swap', fix.length === 1 && sw.length === 1, 'FM 7-1 replaces the quick card (no second card): ' + logs.join(' | '));
  if (process.env.DBG) console.log(await pg.evaluate(() => JSON.stringify({ ls: Object.keys(localStorage).filter(k => /lastmatch|mshown|ftshown/.test(k)).map(k => k + '=' + localStorage.getItem(k)), r: (YG.state.data.recent || []).slice(0, 2), pr: (YG.state.prev && YG.state.prev.recent || []).slice(0,1) })));
  ok('errors', !errs.length, 'page errors: '+errs.slice(0,3).join(' | '));
  rows.forEach(x=>console.log((x[1]?'OK ':'FAIL ')+x[0]+' · '+x[2]));
  if(!rows.every(x=>x[1])) throw Error('result regression');
}).catch(e=>{console.error(e);process.exitCode=1;});
