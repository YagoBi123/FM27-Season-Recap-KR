// cup-day-v1, a whole cup final in the page (his 12-24 Europa League final: FM gives no stage name): the fan chat over the game stays up while the
// cup is lifted, talks about the final and the way there, leaves for FM's team talk, comes back, and is gone when FM has left the match.
// usage: node cup_talk_test.js <live dir> [port] [shot dir]    KIND=lost | league | olddll
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'), PORT = +(process.argv[3] || 27611), SHOT = process.argv[4] || '', KIND = process.env.KIND || 'won', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cupt-')), SRV = path.join(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (c, t, x) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + t + (x !== undefined ? ' ' + JSON.stringify(x) : '')); };
const DAY = '2028-05-24', OPP = '셀틱', COMP = KIND === 'league' ? 'EFL 챔피언십' : 'UEFA 유로파리그';
const g = (date, opp, gf, ga, o) => Object.assign({ date, comp: 'UEFA 유로파리그', opp, home: true, league: false, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf, ga }, o);
const ROAD = [g('2027-09-20', '브라가', 2, 0), g('2027-10-04', '포르투', 0, 1, { home: false }), g('2027-11-08', '아약스', 5, 0), g('2028-03-08', '리옹', 0, 1, { home: false }), g('2028-03-15', '리옹', 3, 0), g('2028-04-12', '로마', 1, 1, { home: false }), g('2028-04-19', '로마', 2, 1), g('2028-05-03', '빌바오', 0, 0, { home: false }), g('2028-05-10', '빌바오', 1, 0)];
const S = { ft: false, tr: 0, flags: true, seq: 1 };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1.2, start: 78, date: DAY, infmWord: 'board' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1662, height: 1000 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  await ctx.route('**/api/version*', async r => { const p = await r.fetch(); const j = await p.json(); if (S.flags) S.seq++; j.flags = { n: S.seq, p: S.ft ? 0 : 1, o: 0, h: S.ft ? 0 : 1, r: 0 }; if (KIND !== 'olddll') j.tr = S.tr; r.fulfill({ response: p, body: JSON.stringify(j) }); });
  await ctx.route('**/api/live*', async r => {
    const p = await r.fetch(), d = await p.json(), m = (d.liveMatch || {}).match; if (!m || !m.home) return r.fulfill({ response: p });
    if (!/\?m=1/.test(r.request().url())) { d.gameDate = DAY; d.next = [{ date: DAY, comp: COMP, opp: OPP, home: false, league: KIND === 'league' }]; d.cupRuns = [{ name: 'UEFA 유로파리그', status: 'alive', games: ROAD }]; d.recent = ROAD.slice().reverse(); d.trophyRooms = [{ label: '전체', heading: d.club, total: 0, shelves: [] }]; }
    const us = m.home, club = d.club || S.club || us; if (d.club) S.club = d.club;
    Object.assign(m, { date: DAY, home: OPP, away: S.club || us, mineHome: false, comp: COMP, stage: undefined, hs: KIND === 'lost' ? '1' : '0', as: KIND === 'lost' ? '0' : '2', overview: 'False', highlight: S.ft ? 'False' : 'True', playing: S.ft ? 'False' : 'True' });
    [m.hMen, m.aMen] = [m.aMen, m.hMen]; m.hInc = m.aInc = []; m.ev = (m.ev || []).filter(e => e.home !== false && !/^a/.test(e.side || '')).map(e => Object.assign(e, { home: false }));
    if (S.ft) { m.period = 'FullTime'; m.time = '90:00'; m.done = false; m.live = true; m.potm = ((m.aMen || [])[9] || {}).name; }
    r.fulfill({ response: p, body: JSON.stringify(d) });
  });
  await ctx.route(u => u.pathname === '/api/infm', r => r.fulfill({ json: { on: true, words: ['boardchat', 'capchat'], capChatUntil: Date.now() + 8000 } }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push('main ' + e)); await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 }); await p.evaluate(() => { const q = document.querySelector('[data-go="game"]'); if (q) q.click(); });
  const ov = await ctx.newPage(); ov.on('pageerror', e => errs.push('ov ' + e)); await ov.goto(U + '/?overlay=1'); await ov.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 }); const st = SHOT && await ctx.newPage(); if (st) { st.on('pageerror', e => errs.push('st ' + e)); await st.setViewportSize({ width: 1920, height: 1080 }); await st.goto(U + '/?overlay=1&st=1'); } await sleep(7000);
  const rows = () => ov.evaluate(() => { const f = document.querySelector('#ovFan .ov-fan:not(.ovf-chip)'); return f ? [...f.querySelectorAll('.fc-m')].map(x => x.textContent.trim()) : []; });
  const feed = () => p.evaluate(() => { const F = JSON.parse(localStorage.getItem('yagobi.fcfeed') || '{}'); return { cup: F.cup, rows: (F.rows || []).map(r => r.html.replace(/<i class="fc-re">.*?<\/i>/g, " ").replace(/<b[^>]*>.*?<\/b>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()) }; });
  ok((await rows()).length > 0, 'chat is up during the match');
  const before = (await feed()).rows; ok(KIND === 'league' || !before.some(t => /원정|우리 홈|홈에서/.test(t)), 'nobody is at home or away', before.filter(t => /원정|홈/.test(t)));
  S.ft = true; await sleep(9000);
  const seen = new Set(), says = new Set(), up = []; for (let i = 0; i < 24; i++) { await sleep(1000); (await feed()).rows.forEach(t => seen.add(t)); const cv = await p.evaluate(() => localStorage.getItem('yagobi.capchat.v1') || ''); says.add(cv); up.push((await rows()).length ? 1 : 0); if (SHOT && (i === 2 || i === 12 || i === 20)) await st.screenshot({ path: path.join(SHOT, 'stage-' + KIND + '-' + i + '.png') }); if (i === 12 && SHOT) { await ov.screenshot({ path: path.join(SHOT, 'chat-' + KIND + '.png') }); await p.screenshot({ path: path.join(SHOT, 'main-' + KIND + '.png') }); } }
  const all = [...seen], F = await feed(), brd = await p.evaluate(() => { for (const k of Object.keys(localStorage)) { const v = localStorage.getItem(k) || '', i = v.indexOf('"key":"end"'); if (i >= 0) return v.slice(i, i + 500); } return ''; });
  if (process.env.ALL) console.log(all.join('\n'), '\n', brd);
  if (KIND === 'won') {
    ok(up.every(Boolean), 'chat stays while the cup is lifted', up.join('')); ok(F.cup > Date.now(), 'the feed says so'); ok(all.some(t => /유로파리그 우승/.test(t)), '우승 is said');
    ok(all.filter(t => /리옹|로마|빌바오|아약스|무실점|트로피|경기 뛰고|챔피언|결승/.test(t)).length >= 6, 'the way there, the records, the cup', all.length); ok(!all.slice(before.length).some(t => /원정|홈에서/.test(t)), 'still nobody at home or away');
    ok(new Set(all).size === all.length, 'no line twice');
    S.tr = 1; await sleep(2500); ok(!(await rows()).length, 'gone for the team talk'); S.tr = 0; await sleep(2500); ok((await rows()).length > 0, 'back after it'); S.flags = false; await sleep(9500); ok(!(await rows()).length, 'gone when FM has left the match');
  } else if (KIND === 'olddll') ok(!up.slice(6).some(Boolean), 'an older plugin: as before', up.join(''));
  else { ok(!F.cup && !up.slice(4).some(Boolean), 'no party: the chat leaves as before', up.join('')); ok(!all.some(t => /우승!|챔피언이다/.test(t)), 'no 우승 is said', all.filter(t => /우승/.test(t))); }
  ok(KIND === 'won' ? /우승했어요!/.test(brd) && !/위로|위 그대로/.test(brd) : KIND === 'lost' ? /준우승/.test(brd) : true, '정보판 end card', (/"main":"[^"]*","sub":"[^"]*"/.exec(brd) || [brd])[0]);
  const line = [...says].join(' '); if (process.env.ALL) console.log(line);
  ok(KIND === 'won' ? /유로파리그 우승이/.test(line) && /10경기 \d승/.test(line) : KIND === 'lost' ? /준우승이/.test(line) && !/ 우승이/.test(line) : true, '비서 line');
  if (KIND === 'won') ok(/유로파리그\s*우승/.test(await p.evaluate(() => document.body.innerText)), 'the result window says 우승');
  ok(!errs.length, 'no page errors', errs.slice(0, 3)); console.log(bad ? 'FAILED cup_talk ' + KIND : 'PASS cup_talk ' + KIND); await b.close(); srv.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
