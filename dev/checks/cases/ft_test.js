// 경기 끝 경우의 수 (6단계 5 PC 노리치전: F5 뒤 경기 → '경기 뒤 소식' 없음 + 경기 흐름 기록 없음). usage: [FT_VIEW=recap] node ft_test.js <live dir> [unused-port] [v5]
// FT: the result card pops (or waits as the pill) after a match watched from kick-off, with the page reloaded just before it; the match
// record keeps the 15-minute flow (pts).
const { withCase } = require('./r2_mock.cjs');
const V5 = process.argv[4] === 'v5';
withCase(process.argv[2], async ({url: U, ctl: send, browser: b}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const D = '2027-10-20', NX = [{ date: D, comp: '별빛 리그', opp: '해솔 유나이티드', home: true, league: true }, { date: '2027-10-27', comp: '별빛 리그', opp: '새봄 애슬레틱', home: false, league: true }];
  const ctl = o => send(Object.assign({ mode: 'idle', date: D, patch: { next: NX } }, o));
  const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
  ctl({});
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version');
  await pg.evaluate(v5 => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); if (v5) localStorage.setItem('yagobi.v6', '0'); }, V5);
  await pg.goto(U + '/'); await sleep(5000);
  // a first match so 'lastmatch' exists (as on a real save), then the day of the test match
  await pg.reload(); await sleep(4000);   // F5 before kick-off
  ctl({ mode: 'live', whistle: true, t0: Date.now() / 1000, speed: 0.08, start: 0 });
  await sleep(4000);
  ok('live', await pg.evaluate(() => !!(YG.state.data.liveMatch && YG.state.data.liveMatch.match && YG.state.data.liveMatch.match.live)), 'live match seen');
  const VIEW = process.env.FT_VIEW || 'game';
  await pg.evaluate(v => YG.navGo(v), VIEW);
  // Recap is now a chapter in report mode. The live view key can still say 'game'.
  if (VIEW === 'recap') await pg.waitForFunction(() => YG.state.mode === 'report' && !document.getElementById('view-review').hidden);
  for (let i = 0; i < 30; i++) { await sleep(1000); const dn = await pg.evaluate(() => { const m = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return !!(m && m.done); }); if (dn) break; }
  await sleep(5000);
  const pre = await pg.evaluate(() => ({ q: document.querySelectorAll('.celebrate .matchres, .matchres').length, pill: !!document.getElementById('pm-pill') }));
  // FM ends the match: live block gone, the result in FM's list a bit later
  // Keep the idle version above the last twice-per-second live version.
  ctl({ mode: 'idle', bump: 2100000000, patch: { next: NX.slice(1) } }); await sleep(6000);
  ctl({ mode: 'idle', bump: 2100000001, res: [2, 1], patch: { next: NX.slice(1) } }); await sleep(9000);
  const r = await pg.evaluate(async () => {
    const k = YG.careerKey(YG.state.data, 'matches');
    await YG.records.flush();
    const S = JSON.parse(await YG.records.read(k, true) || '{}');
    const games = (S.list || []).filter(x => String(x.date).slice(0, 10) === '2027-10-20'), rec = games[0];
    return { key: k, pts: rec && rec.pts ? rec.pts.length : null, rec: games.length === 1 && rec.home === YG.state.data.club && +rec.hs === 2 && +rec.as === 1, vis: document.querySelectorAll('.matchres').length, pill: !!document.getElementById('pm-pill'), pms: !!document.querySelector('.pmsum'), view: YG.state.view, mode: YG.state.mode };
  });
  ok('card', pre.q > 0 || pre.pill || r.vis > 0 || r.pms || r.pill, 'result card on screen or waiting: ' + JSON.stringify({ pre, vis: r.vis, pms: r.pms, pill: r.pill, view: r.view, mode: r.mode }));
  ok('anyroom', VIEW !== 'recap' || r.pms || r.vis > 0, 'pm-any-v1: on 시즌 결산 the result opens there too (not only a pill)');
  ok('rec', r.rec, 'match record written (' + r.key + ')');
  ok('flow', r.pts > 3, '15-minute flow kept in the record: pts ' + r.pts);
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exitCode = rows.every(x => x[1]) ? 0 : 1;
}).catch(e => { console.error(e); process.exitCode = 2; });
