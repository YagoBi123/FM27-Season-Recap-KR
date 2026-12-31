// 경질 · 무직 경우의 수 (PC 12-11 Venezia 경질: the full old-club dashboard stayed) + 시즌 날씨 달 빠짐. usage: node nc_test.js <live dir> [port] → exit 0 = all pass.
// /api/club noClub (no team) → after 90 s confirmation, within one poll the header says 무직, 홈 checklist is the no-club line, no next match, 비서 events stop.
// wx-full-v1: season games for 시즌 날씨 come from d.fixtures too, so months Yagobi did not see are there.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27271);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'nc-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = '"nc 테스트"|이탈리아 - 2026년/7월/1일';
// a whole league season, Aug → May, all played; Yagobi's own recent list holds only the last two
const months = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'];
const fixtures = []; months.forEach((m, i) => { ['05', '19'].forEach((dd, j) => { const n = i * 2 + j, gf = (n % 3), ga = (n % 2); fixtures.push({ d: m + '-' + dd, c: '세리에 A', o: 'Opp ' + n, h: n % 2 === 0, l: true, r: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf, ga }); }); });
const recent = fixtures.slice(-2).reverse().map(f => ({ date: f.d, comp: f.c, opp: f.o, home: f.h, league: true, res: f.r, gf: f.gf, ga: f.ga }));
const patch = { fixtures, recent, season: '2026/27' };
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', career: CAREER, club: BASE.club, season: '2026/27', gdate: '2027-06-02', patch }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  let up = false; for (let i = 0; i < 40 && !up; i++) { await sleep(500); up = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.gameDate === '2027-06-02')).catch(() => false); }
  ok('setup', up, 'club season loaded');
  await sleep(1500);
  const E = (fn, arg) => pg.evaluate(fn, arg);
  // wx-full-v1
  let mo = await E(() => { const d = YG.state.data, L = YG_YG().seasonGames(d); return Array.from(new Set(L.map(m => String(m.date).slice(0, 7)))).sort(); });
  ok('WX1', mo.length === 10 && mo[0] === '2026-08' && mo[9] === '2027-05', 'season weather months Aug–May from fixtures: ' + JSON.stringify(mo));
  let n = await E(() => YG_YG().seasonGames(YG.state.data).length);
  ok('WX2', n === 20, 'no double count of games Yagobi saw (recent + fixtures): ' + n);
  ok('NC0', await E(() => !YG.state.noClub && document.getElementById('club').textContent !== '무직'), 'with a club: no no-club state');
  // sacked: the plugin answers noClub with no team
  // FM can report no club for a short time while it processes a day.
  // Advance only this isolated page's clock. Keep the wall-clock bound and
  // require the actual requests and no transition during the 90s hold.
  await E(()=>{
    const now=Date.now, send=window.fetch;
    window.ncProbe={offset:0, misses:[]};
    Date.now=()=>now()+ncProbe.offset;
    window.fetch=async function(...args){
      const reply=await send.apply(this,args);
      if(String(args[0]).includes('/api/club') && (await reply.clone().json()).noClub)
        ncProbe.misses.push(Date.now());
      return reply;
    };
  });
  ctl({ noclub: true });
  const jump=async (ms,count)=>{
    await E(ms=>ncProbe.offset+=ms,ms);
    await pg.waitForFunction(n=>ncProbe.misses.length>=n,count,{timeout:14000});
    await sleep(250);
  };
  await jump(31000,1);
  await jump(18000,2);
  await jump(18000,3);
  const hold=await E(()=>[ncProbe.misses.length,Date.now()-ncProbe.misses[0],!!YG.state.noClub]);
  ok('NC-hold',hold[0]>=3 && hold[1]>=30000 && hold[1]<90000 && !hold[2],
    'three temporary misses do not mean dismissal '+JSON.stringify(hold));
  await E(()=>ncProbe.offset+=55000);
  let t0 = Date.now(), on = false; for (let i = 0; i < 70 && !on; i++) { await sleep(500); on = await E(() => !!YG.state.noClub); }
  const secs = Math.round((Date.now() - t0) / 1000);
  ok('NC1', on && secs <= 30 && await E(()=>ncProbe.misses.at(-1)-ncProbe.misses[0]>=90000), 'confirmed no-club state within 30 s: ' + on + ' after ' + secs + ' s');
  await sleep(1500);
  const r = await E(() => ({ club: document.getElementById('club').textContent, bar: !!document.getElementById('yg-noclub'), next: (YG.state.data.next || []).length, chk: (document.body.innerText.match(/지금 맡은 클럽이 없어서[^\n]*/) || [''])[0] }));
  ok('NC2', r.club === '무직', 'header: ' + r.club);
  ok('NC3', r.bar, 'quiet no-club bar at the top');
  ok('NC4', r.next === 0, 'old next match dropped: ' + r.next);
  ok('NC5', /지금 맡은 클럽이 없어서/.test(r.chk) || !(await E(() => /감독 체크리스트/.test(document.body.innerText))), 'checklist is the no-club line: ' + r.chk.slice(0, 60));
  // nc-side-v1 (Fable R-1): side cards, checklist rows and the board-goal card follow the switch
  const v = await E(() => ({ side: !!document.getElementById('v6sidec'), rows: (YG.state.bfRows || []).length, goal: (document.querySelector('.td-goal small') || {}).textContent || '', room: /라커룸 \d+명/.test(document.body.innerText) }));
  ok('NC8', !v.side, 'side cards (내 자리 온도 · 이적 예산 · D-day) gone: ' + v.side);
  ok('NC9', v.rows === 0 && !v.room, 'no old checklist rows (라커룸 N명): ' + JSON.stringify(v));
  ok('NC10', !v.goal || (/마지막 클럽/.test(v.goal) && !/이사회 목표/.test(v.goal)), 'board-goal card marked as the last club: ' + v.goal.slice(0, 60));
  // records kept: the season games are still there
  ok('NC6', (await E(() => YG_YG().seasonGames(YG.state.data).length)) === 20, 'records kept while without a club');
  // a new club: the state goes away again
  ctl({ noclub: false });
  await E(()=>ncProbe.offset+=31000);
  let off = false; for (let i = 0; i < 80 && !off; i++) { await sleep(500); off = await E(() => !YG.state.noClub); }
  ok('NC7', off, 'club again → no-club state off');
  try { const L = fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /error|Error|TypeError/.test(l)); ok('errors', !L.length, 'app errors: ' + L.slice(0, 3).join(' | ').slice(0, 300)); } catch (e) { ok('errors', true, 'no app log'); }
  await b.close(); srv.kill();
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  process.exit(rows.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
