// 매치센터 › 참가 대회 (comp-hub-v1, jacob 12-10) 경우의 수. usage: node ch_test.js <live dir> [port] → exit 0 = all pass.
// Synthetic inputs are built per run by r12_fixtures.cjs.
// window, picker remembered), odd data (no cups, no league, nothing at all, no per-game lines, 6 cups in every state, group stage, PK exit,
// short and long tables, very long names), clicks (B select, C fold, full table, buttons) and the numbers (leaders = sum of the per-game lines).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268);
const FIX = require('./r12_fixtures.cjs').file('ch'), PERF = fs.readFileSync(FIX.replace('.json', '_perf.json'), 'utf8');
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate:'2026-12-01' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: FIX }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (W, lay) => {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(([perf, lay]) => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1');
      localStorage.setItem('yagobi.perf.Test|2026-07-01|한솔 시티|2026/27', perf); if (lay) localStorage.setItem('yagobi.comphub.lay', lay); }, [PERF, lay]);
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(400); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.navGo('comps'); });
    // match642 owns A. B/C still mount comphub's list and rows.
    await pg.waitForSelector(lay === 'a' ? '#view-comps .md-competition' : '#view-comps .ch-l'+lay, {timeout:10000});
    await pg.evaluate(() => document.fonts.ready.then(() => true));
    return pg;
  };
  const wide = pg => pg.evaluate(() => { const v = document.getElementById('view-comps'), r = v.getBoundingClientRect(); let bad = 0; v.querySelectorAll('*').forEach(e => { const q = e.getBoundingClientRect(); if (q.width && q.right > r.right + 2) bad++; }); return bad + (document.documentElement.scrollWidth > innerWidth + 1 ? 100 : 0); });
  for (const W of [1280, 1600, 1920]) for (const L of ['a', 'b', 'c']) {
    const pg = await open(W, L);
    ok('draw' + L + W, await pg.evaluate(L => L === 'a' ? document.querySelectorAll('#view-comps .md-competition').length === 3 : !!document.querySelector('#view-comps .ch-l' + L), L), 'layout ' + L + ' drawn');
    ok('fit' + L + W, (await wide(pg)) === 0, 'nothing wider than the screen');
    ok('pick' + L + W, await pg.evaluate(L => (L === 'a' ? document.querySelector('#view-comps [data-md642="layout"].md-on')?.dataset.value : document.querySelector('#view-comps .ch-lay .on')?.dataset.chlay) === L, L), 'picker shows the remembered layout');
    ok('font' + L + W, await pg.evaluate(() => { let s = 99; document.querySelectorAll('#view-comps b,#view-comps small,#view-comps span,#view-comps td,#view-comps th,#view-comps em,#view-comps i').forEach(e => { if (e.getBoundingClientRect().width && e.textContent.trim() && !e.children.length) s = Math.min(s, parseFloat(getComputedStyle(e).fontSize)); }); return s >= 11; }), 'no text under 11px');
    await pg.close();
  }
  const pg = await open(1600, 'a');
  // picker click is remembered
  await pg.click('#view-comps [data-md642="layout"][data-value="c"]'); await sleep(200);
  ok('pickSave', await pg.evaluate(() => localStorage.getItem('yagobi.comphub.lay') === 'c' && !!document.querySelector('#view-comps .ch-lc')), 'click → C, saved');
  // C: the league row is open first, a click folds it, another cup opens
  ok('cOpen', await pg.evaluate(() => document.querySelectorAll('#view-comps .ch-exp').length === 1 && !!document.querySelector('#view-comps .ch-row.on[data-chopen="EFL 리그 원"]')), 'league open first');
  await pg.click('#view-comps [data-chopen="EFL 리그 원"]'); await sleep(150);
  ok('cFold', await pg.evaluate(() => document.querySelectorAll('#view-comps .ch-exp').length === 0), 'folds');
  await pg.click('#view-comps [data-chopen="EFL 컵"]'); await sleep(150);
  ok('cCup', await pg.evaluate(() => /위건/.test((document.querySelector('#view-comps .ch-exp') || {}).textContent || '')), 'cup opens with its rounds');
  // B: select a cup
  await pg.click('#view-comps [data-chlay="b"]'); await sleep(150); await pg.click('#view-comps [data-chsel="EFL 트로피"]'); await sleep(150);
  ok('bSel', await pg.evaluate(() => /뉴캐슬 U21/.test(document.querySelector('#view-comps .ch-det').textContent) && /조별/.test(document.querySelector('#view-comps .ch-det').textContent)), 'B shows the picked cup');
  // A: numbers and texts
  await pg.click('#view-comps [data-chlay="a"]'); await sleep(150);
  await pg.waitForSelector('#view-comps .md-near');
  const live = await pg.evaluate(() => {
    const v=document.querySelector('#view-comps .md-comps');
    const panels=[...v.querySelectorAll('.md-competition')];
    const card=n=>panels.find(p=>p.querySelector('.md-caph .md-flex b').textContent===n);
    const leaders=n=>[...card(n).querySelectorAll('.md-person')].map(p=>[
      p.querySelector('.md-note').textContent,p.dataset.value,p.querySelector('b.md-mint').textContent
    ].join('|'));
    return {
      lg:leaders('EFL 리그 원'), cup:leaders('EFL 컵'), tr:leaders('EFL 트로피'),
      rows:v.querySelectorAll('.md-near tbody tr').length, me:v.querySelector('.md-near tr.md-on td').textContent,
      pos:v.querySelector('.md-lgpos b').textContent, summary:v.querySelector('.md-tools').textContent,
      cupok:card('EFL 컵').querySelector('.md-path').textContent,
      group:card('EFL 트로피').querySelector('.md-path').textContent
    };
  });
  ok('liveLg',live.lg.includes('최다 득점|Sora Bluepath|5') && live.lg.includes('최다 도움|Rumi Wingtest|3'),live.lg.join(' / '));
  ok('liveCup',live.cup.every(x=>!x.includes('Wingtest')) && live.cup.includes('최다 득점|Naru Loanbench|4'),live.cup.join(' / '));
  ok('liveTr',live.tr.includes('최다 도움|Hani Anchor|2') && /조별/.test(live.group),live.group);
  ok('liveObj',/2라운드 진출/.test(live.cupok) && /달성/.test(live.cupok),live.cupok);
  ok('liveNear',live.me==='6' && live.pos==='6위' && live.rows===5 && /참가 대회 3개/.test(live.summary),live.summary);
  await pg.click('#view-comps .md-lgall summary');
  ok('liveFull',await pg.locator('#view-comps .md-lgall[open] tbody tr:visible').count()===24,'full current table 24');
  await pg.click('#view-comps [data-md642="go"][data-value="predict"]');
  await pg.waitForFunction(()=>YG.state.view==='predict');
  ok('livePredict',await pg.evaluate(()=>YG.state.view==='predict'),'대회 판 → 시즌 전망');
  await pg.evaluate(()=>YG.navGo('comps'));
  await pg.waitForSelector('#view-comps .md-competition');
  // Also exercise the standalone A panel directly: its 8–10 row window,
  // totals, slim rows and empty state still have their own exact contract.
  await pg.evaluate(()=>YG.mods.comphub.paint(YG.state.data));
  await pg.waitForSelector('#view-comps .ch-la');
  const A = await pg.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
    const t = s => [...document.querySelectorAll('#view-comps .ch-pan')].find(p => p.dataset.chc === s);
    // mod-rooms snug-v1 can show a surname on narrow cards. The click target
    // must keep the whole name. A shortened label also needs the full tooltip.
    const v = n => [...t(n).querySelectorAll('.ch-pc')].map(x => {
      const b = x.querySelector('small + b'), full = x.dataset.chpl, shown = b.textContent.trim();
      const short = full && shown === full.split(' ').at(-1) && b.title === full;
      if (!full || !shown || !b.getClientRects().length || (shown !== full && !short)) {
        throw Error('대회 선수 표시·연결 불일치 ' + JSON.stringify([n, full, shown, b.title]));
      }
      return [x.querySelector('small').textContent, full, x.querySelector('em').textContent].join('|');
    });
    return { lg: v('EFL 리그 원'), cup: v('EFL 컵'), tr: v('EFL 트로피'), rows: t('EFL 리그 원').querySelectorAll('.ch-tb tbody tr:not(.ch-gap)').length, me: (t('EFL 리그 원').querySelector('tr.me .ps') || {}).textContent, trp: t('EFL 트로피').querySelector('.ch-pl').textContent, cupok: !!t('EFL 컵').querySelector('.ch-ok'), sum: document.querySelector('#view-comps .ch-sum').textContent }; });
  ok('lgGoals', A.lg.indexOf('최다 득점|Sora Bluepath|5') >= 0, A.lg.join(' / '));
  ok('lgAst', A.lg.indexOf('최다 도움|Rumi Wingtest|3') >= 0, 'league assists = per-game sum');
  ok('cupOnly', A.cup.every(x => !/Wingtest/.test(x)) && A.cup.includes('최다 득점|Naru Loanbench|4'), 'cup leaders only from cup games: ' + A.cup.join(' / '));
  ok('trAst', A.tr.indexOf('최다 도움|Hani Anchor|2') >= 0, A.tr.join(' / '));
  ok('window', A.rows >= 8 && A.rows <= 10 && A.me === '6', 'table window around us (' + A.rows + ' rows, us ' + A.me + ')');
  ok('group', /조별/.test(A.trp), 'group stage is not "통과": ' + A.trp);
  ok('objDone', A.cupok, 'EFL 컵 목표 2라운드 ✓');
  ok('sum', /참가 대회 3/.test(A.sum) && /7 · 5승 2무 0패/.test(A.sum.replace(/\s+/g, ' ')), A.sum);
  await pg.click('#view-comps [data-chfull="EFL 리그 원"]'); await sleep(150);
  ok('full', await pg.evaluate(() => document.querySelectorAll('#view-comps .ch-pan.lg .ch-tb tbody tr:not(.ch-gap)').length === 24), 'full table 24');
  // odd data
  const paint = (fn) => pg.evaluate(fn);
  await paint(() => { const d = JSON.parse(JSON.stringify(YG.state.data)); d.cupRuns = []; d.cups = []; YG.mods.comphub.paint(d); });
  ok('noCups', await pg.evaluate(() => document.querySelectorAll('#view-comps .ch-pan').length === 1 && !!document.querySelector('#view-comps .ch-a.one')), 'league only');
  await paint(() => { const d = JSON.parse(JSON.stringify(YG.state.data)); d.table = []; d.division = ''; YG.mods.comphub.paint(d); });
  ok('noLeague', await pg.evaluate(() => !document.querySelector('#view-comps .ch-pan.lg') && document.querySelectorAll('#view-comps .ch-pan').length === 2), 'cups only (no club / no league)');
  await paint(() => { const d = JSON.parse(JSON.stringify(YG.state.data)); d.table = []; d.division = ''; d.cupRuns = []; d.cups = []; d.records = null; YG.mods.comphub.paint(d); });
  ok('empty', await pg.evaluate(() => /대회 정보가 없어요/.test(document.getElementById('view-comps').textContent)), 'nothing → one quiet line');
  // Per-game data was imported into the career record store on boot.
  // Exercise the same team with a genuinely empty performance history.
  const perf=async text=>pg.evaluate(async t=>{
    const d=JSON.parse(JSON.stringify(YG.state.data)), k='yagobi.perf.Test|2026-07-01|한솔 시티|2026/27';
    const before=await YG.records.read(k);
    if(!before||!YG.records.write(k,t)) throw Error('performance fixture could not be replaced');
    await YG.records.flush();
    if(YG.perfAll(d).games.length!==JSON.parse(t).games.length) throw Error('stale performance snapshot');
    YG.mods.comphub.paint(d);
    return before;
  },text);
  const savedPerf=await perf(JSON.stringify({games:[]}));
  // ch-lg-v1: the league panel then falls back to FM's season totals (goals · assists); the cups still say they were not seen
  ok('noPerf', await pg.evaluate(() => { const v = document.getElementById('view-comps'), lg = v.querySelector('.ch-pan.lg'); return /야고비가 본 이 대회 경기가 아직 없어요/.test(v.textContent) && !!lg && lg.querySelectorAll('.ch-pc').length >= 1 && ![...v.querySelectorAll('.ch-pc em')].some(e => e.textContent.trim() === '0'); }), 'no per-game lines → league from FM totals, cups message, no zeros');
  await perf(savedPerf);
  await paint(() => { const d = JSON.parse(JSON.stringify(YG.state.data)); const g = (dt, st, opp, gf, ga, x) => Object.assign({ date: dt, stage: st, opp: opp, home: true, gf: gf, ga: ga, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D' }, x || {});
    d.cupRuns = [{ name: 'FA 컵', status: 'alive', objective: '3라운드 진출', games: [g('2026-11-07', '1라운드', '버턴 앨비언', 2, 0)], next: { date: '2026-12-05', stage: '2라운드', opp: '아주 아주 긴 이름의 축구 클럽 유나이티드 풋볼 클럽', home: false } },
      { name: 'EFL 컵', status: 'out', objective: '2라운드 진출', games: [g('2026-08-08', '1라운드', '위건', 1, 1, { penLoss: true })], outBy: '위건', outStage: '1라운드', outScore: '1-1 (승부차기 패)' },
      { name: 'EFL 트로피', status: 'winner', objective: '조별 리그 통과', games: [g('2027-04-01', '결승', '피터버러', 2, 1)] },
      { name: 'UEFA 유로파 리그', status: 'alive', objective: '16강', games: [], next: { date: '2026-09-18', stage: '리그 페이즈', opp: 'AS 로마', home: true } },
      { name: '커뮤니티 실드', status: 'waiting', games: [] }, { name: '', status: 'alive', games: [] }];
    d.cups = [{ name: 'FA 컵', outcome: 'x' }, { name: '옛 대회', outcome: '4강 탈락' }]; YG.mods.comphub.paint(d); });
  const six = await pg.evaluate(() => ({ pans: [...document.querySelectorAll('#view-comps .ch-pan')].map(p => p.getAttribute('data-chc')), slim: [...document.querySelectorAll('#view-comps .ch-slim b')].map(b => b.textContent), txt: document.getElementById('view-comps').textContent }));
  ok('sixOrder', six.pans[0] === 'EFL 리그 원' && six.pans.indexOf('FA 컵') > 0 && six.pans.indexOf('EFL 트로피') > 0, six.pans.join(','));
  ok('sixSlim', six.slim.indexOf('EFL 컵') >= 0 && six.slim.indexOf('옛 대회') >= 0 && six.slim.indexOf('커뮤니티 실드') >= 0 && six.slim.indexOf('') < 0, 'out / old / not started → one line: ' + six.slim.join(','));
  ok('pk', /위건에 1-1 \(승부차기 패\)/.test(six.txt) && !/승부차기 패\) 패배/.test(six.txt), 'PK exit shown');
  ok('win', /🏆 우승/.test(six.txt), 'winner');
  ok('sixFit', (await wide(pg)) === 0, 'long names stay inside');
  await paint(() => { const d = JSON.parse(JSON.stringify(YG.state.data)); d.table = d.table.slice(0, 10); YG.mods.comphub.paint(d); });
  ok('short', await pg.evaluate(() => !document.querySelector('#view-comps .ch-gap') && !document.querySelector('#view-comps [data-chfull]')), '10 teams: whole table, no fold button');
  for (const L of ['b', 'c']) { await pg.evaluate(L => { localStorage.setItem('yagobi.comphub.lay', L); const d = JSON.parse(JSON.stringify(YG.state.data)); d.table = []; d.division = ''; d.cupRuns = []; d.cups = []; d.records = null; YG.mods.comphub.paint(d); }, L);
    ok('empty' + L, await pg.evaluate(() => /대회 정보가 없어요/.test(document.getElementById('view-comps').textContent)), 'empty in ' + L); }
  // buttons go to the right rooms; 홈 shows one line that comes back here
  await pg.evaluate(() => { localStorage.setItem('yagobi.comphub.lay', 'a'); YG.mods.comphub.paint(YG.state.data); });
  await pg.click('#view-comps [data-chgo="predict"]'); await sleep(300);
  ok('goPredict', await pg.evaluate(() => YG.state.view === 'predict'), '전체 순위 · 시즌 전망 → 기록실');
  await pg.evaluate(() => YG.navGo('now')); await sleep(800);
  ok('home', await pg.evaluate(() => !!document.querySelector('#view-now .chh') && !document.querySelector('#view-now .cupgrid')), '홈: one line, no cup cards');
  await pg.click('#view-now .chh'); await sleep(500);
  ok('homeGo', await pg.evaluate(() => YG.state.view === 'comps'), '홈 line → 참가 대회');
  ok('noErrors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  const bad = rows.filter(r => !r[1]); rows.forEach(r => console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' — ' + r[2]));
  console.log('ch_test: ' + (rows.length - bad.length) + '/' + rows.length + ' pass'); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
