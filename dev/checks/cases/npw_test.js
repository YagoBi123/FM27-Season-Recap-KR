// 경기 끝 → 신문 (jacob 12-11 '이 신문도 그 전경기 나오는데' → '다 리프레시하면 나오게'). usage: node npw_test.js <live dir>
// After full time FM's results list still lacks the match: opening the paper shows '만드는 중' (no old paper), asks for a fresh read,
// and opens the new paper by itself once the result comes in.
const {withCase,fixture,opp}=require('./r2_mock.cjs');
const LIVE=process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D='2027-10-20', NX=fixture().next;
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
withCase(LIVE, async ({browser:b,ctl:update,url})=>{
  const ctl=o=>update({mode:'idle',date:D,patch:{next:NX},...o});
  ctl({});
  const pg=await b.newPage({viewport:{width:1600,height:900}});
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  let refreshes = 0; pg.on('request', r => { if (/\/api\/refresh/.test(r.url()) && r.method() === 'POST') refreshes++; });
  await pg.goto(url + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto(url + '/'); await sleep(5000);
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.08, start: 0, whistle:true }); await sleep(4000);
  for (let i = 0; i < 30; i++) { await sleep(1000); if (await pg.evaluate(() => { const m = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return !!(m && m.done); })) break; }
  await sleep(3000);
  // FullTime is authoritative. A transient done at kick-off is not a final whistle.
  // FM leaves the match: live block gone, the result not yet in FM's list
  ctl({ mode: 'idle', bump: 1, patch: { next: NX.slice(1) } }); await sleep(5000);
  const ft = await pg.evaluate(() => YG.state.lastFt || null);
  ok('lastft', ft && ft.opp === opp && ft.day === D && +ft.gf === 2 && +ft.ga === 1, 'the FT card remembered the finished match: ' + JSON.stringify(ft));
  await pg.evaluate(() => { document.querySelectorAll('.celebrate, .pp-ov').forEach(x => x.remove()); YG.openPaper(YG.state.data); });
  await sleep(1500);
  const w = await pg.evaluate(() => ({ wait: !!document.querySelector('.pp-ov.pp-wait'), paper: !!document.querySelector('.pp-box-ov'), t: (document.querySelector('.pp-wait h3') || {}).textContent || '' }));
  ok('wait', w.wait && !w.paper, 'stale results → 만드는 중 card, no old paper: ' + JSON.stringify(w));
  ok('ask', refreshes > 0, 'a fresh read was asked: ' + refreshes);
  // the result arrives
  ctl({ mode: 'idle', bump: 2, res: [2, 1], patch: { next: NX.slice(1) } });
  let a = null; for (let i = 0; i < 25; i++) { await sleep(1000); a = await pg.evaluate(opp => ({ wait: !!document.querySelector('.pp-ov.pp-wait'), paper: !!document.querySelector('.pp-box-ov'), r0: ((YG.state.data.recent || [])[0] || {}).opp, txt: ((document.querySelector('.pp-box-ov') || {}).textContent || '').indexOf(opp) >= 0 }),opp); if (a.paper) break; }
  ok('opens', a && a.paper && !a.wait, 'new paper opened by itself once the result came in: ' + JSON.stringify(a));
  ok('newmatch', a && a.txt && a.r0 === opp, 'the paper names the match just played: ' + opp);
  await pg.evaluate(() => { document.querySelectorAll('.pp-ov').forEach(x => x.remove()); YG.openPaper(YG.state.data); }); await sleep(800);
  const again = await pg.evaluate(() => ({ wait: !!document.querySelector('.pp-ov.pp-wait'), paper: !!document.querySelector('.pp-box-ov') }));
  ok('again', again.paper && !again.wait, 'opening again goes straight to the paper: ' + JSON.stringify(again));
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exitCode=rows.every(x=>x[1])?0:1;
}).catch(e=>{console.error(e);process.exitCode=2;});
