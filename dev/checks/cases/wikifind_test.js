// 구단 위키 찾기 · 감독 한마디 · 시즌 전환점 · 상대 팀 문서 (wiki-find-v1).
// usage: node wikifind_test.js <live dir> [port] → exit 0 = all pass. SHOT=<prefix> also saves pictures at several sizes.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27301), U = 'http://127.0.0.1:' + PORT;
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'wikifind-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8')), CAR = '"위키 시험"|잉글랜드 - 2014년/7월/1일';
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, speed: 5, start: 5, career: CAR, club: BASE.club, season: '2039/40', date: '2040-02-01', gdate: '2040-02-01', bump: 2, patch: { gameDate: '2040-02-01', season: '2039/40', liveMatch: { scores: [] } } }));
const rows = [], ok = (id, c, m) => rows.push([id, !!c, m || '']);
// 26 seasons at one club; every season starts badly and turns on the 15th league match
function fixture(club) {
  const OPP = ['밀월', '스톡포트', '왓퍼드', 'Köln', '노리치', '더비', '헐 시티', '스완지', '레딩', '루턴'], log = [], S = {}, order = [];
  for (let y = 2014; y < 2040; y++) {
    const s = y + '/' + String(y + 1).slice(2), k = s + '|' + club; let w = 0, dr = 0, l = 0, gf = 0, ga = 0;
    for (let i = 0; i < 30; i++) { const res = i < 14 ? (i % 4 ? 'L' : 'D') : (i % 5 ? 'W' : 'D'), g = res === 'W' ? 2 + i % 3 : 1, a = res === 'L' ? 2 + i % 2 : res === 'D' ? 1 : 0, dt = new Date(Date.UTC(y, 7, 8 + i * 9)).toISOString().slice(0, 10);
      log.push({ season: s, club, date: dt, opp: OPP[i % OPP.length], comp: '챔피언십', league: true, lg: true, home: i % 2 === 0, gf: g, ga: a, res }); if (res === 'W') w++; else if (res === 'D') dr++; else l++; gf += g; ga += a; }
    S[k] = { season: s, club, c: { pos: 1 + (y * 7) % 20, teams: 24, w, dr, l, gf, ga, pts: w * 3 + dr, div: '챔피언십', done: y < 2039, top: { n: '김공격', g: 20 }, played: 30 }, cs: { division: '챔피언십', trophies: y % 9 === 0 ? 'FA컵' : '' } }; order.push(k);
  }
  return { log, S: { seasons: S, order }, P: [{ k: 'a', n: 'José Álvarez', pos: 'ST', apps: 120, goals: 60, assists: 9, rating: 7.1, cur: true, seasons: ['2038/39'], rows: { '2038/39': [40, 20, 3, 7.1] } }, { k: 'b', n: '김공격', pos: 'ST', apps: 220, goals: 160, assists: 9, rating: 7.3, cur: false, seasons: ['2028/29', '2029/30', '2030/31'], rows: { '2028/29': [44, 9, 3, 7.0], '2029/30': [44, 14, 5, 7.0, 1], '2030/31': [40, 20, 3, 7.1] } }] };
}
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await new Promise(r => setTimeout(r, 250)); }
  const b = await chromium.launch(), errs = [], c = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: process.env.SHOT ? 2 : 1 }), pg = await c.newPage(); pg.on('pageerror', e => errs.push(String(e).slice(0, 200)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.chwiki', '1'); });
  const start = async () => { await pg.goto(U + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.gameDate, null, { timeout: 20000 });
    await pg.evaluate(f => { const F = (0, eval)('(' + f + ')')(YG.state.data.club); YG.recordMatches = () => F.log; YG.chronSeasons = () => F.S; YG.lgAll = () => F.P; YG.navGo('trophy@wiki'); }, fixture.toString());
    await pg.waitForSelector('#wk-wrap .wk-page h2', { timeout: 15000 }); await pg.evaluate(() => YG.mods.wiki.show({ t: 'season', s: '2030/31|' + YG.state.data.club })); };
  await start(); const T = () => pg.evaluate(() => document.querySelector('#wk-wrap .wk-page').innerText), H = () => pg.evaluate(() => document.querySelector('#wk-wrap h2').textContent);
  const type = async q => { await pg.fill('#wk-q', q);
    require('node:assert/strict').equal(await pg.locator('#wk-res').count(),1,'wiki search result box missing'); return pg.evaluate(() => [...document.querySelectorAll('#wk-res button')].map(x => x.innerText.replace(/\n/g, ' '))); };
  // the turning point
  let t = await T(); const tp = (t.match(/시즌 전환점[^\n]+/) || [''])[0]; ok('turn', /그전 1[45]경기는 경기당 0\.\d\d점, 그 뒤 1[56]경기는 2\.\d\d점/.test(tp), tp);
  // the band
  const bd = await pg.evaluate(() => (document.querySelector('.wk-hero') || {}).innerText || ''); ok('band', /2030–31/.test(bd) && /11위/.test(bd.replace(/\s/g, '')) && /득실차 \+23/.test(bd), bd.replace(/\n+/g, ' '));
  // the two halves of the league, and the season before
  const hf = await pg.evaluate(() => (document.querySelector('.wk-hf') || {}).innerText || ''), tb = await pg.evaluate(() => { const h = [...document.querySelectorAll('.wk-page h4')].find(x => /지난 시즌과 비교/.test(x.textContent)); return h ? h.parentElement.innerText.replace(/\s+/g, ' ') : ''; });
  ok('halves', /7점[\s\S]*39점/.test(hf) && /후반기에 승점 32점을 더 벌었다/.test(t), hf.replace(/\n/g, ' ')); ok('last-season', /2029–30 2030–31 변화/.test(tb) && /7계단 하락/.test(tb) && /득실차/.test(tb), tb);
  await pg.evaluate(() => YG.mods.wiki.show({ s: '2039/40|' + YG.state.data.club })); ok('halves-running', await pg.evaluate(() => !document.querySelector('.wk-hf')), 'no halves while the season runs');
  await pg.evaluate(() => YG.mods.wiki.show({ s: '2014/15|' + YG.state.data.club })); ok('first-season', !/지난 시즌과 비교/.test(await T()), ''); await pg.evaluate(() => YG.mods.wiki.show({ s: '2030/31|' + YG.state.data.club }));
  // a player: 득점 관여율, what each season meant, the way back
  const goals = await pg.evaluate(() => YG.recordMatches().filter(m => m.season === '2030/31').reduce((a, m) => a + m.gf, 0));
  await pg.evaluate(() => { const a = [...document.querySelectorAll('.wk-page [data-wkpl]')].pop(); a.scrollIntoView({ block: 'center' }); }); const sc = () => pg.evaluate(() => { let e = document.getElementById('wk-wrap'); while ((e = e.parentElement)) if (e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)) return Math.round(e.scrollTop); return Math.round(document.scrollingElement.scrollTop); });
  const at = await sc(); await pg.evaluate(() => [...document.querySelectorAll('.wk-page [data-wkpl]')].pop().click()); await pg.waitForTimeout(150); const pt = await T(), up = await sc(), first = (await pg.evaluate(() => [...document.querySelectorAll('.wk-page .wk-t tr')].map(r => r.innerText.replace(/\s+/g, ' '))));
  ok('player-share', first[1].includes((23 * 100 / goals).toFixed(1) + '%') && /처음으로 20골 넘김/.test(first[1]) && /팀 득점 1위|통산 100경기/.test(first[1]), first[1]); ok('player-missing', /–/.test(first[2]) && !/%/.test(first[2]), first[2]);
  ok('page-top', at > 200 ? up < at : true, at + ' → ' + up); if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '-player.png' });
  await pg.click('[data-recback]'); await pg.waitForTimeout(400); ok('back-place', /^2030–31/.test(await H()) && Math.abs(await sc() - at) < 60, at + ' ↔ ' + await sc());
  // finding
  let r = await type('2017'); ok('find-season', r[0] && /^2017–18/.test(r[0]), r.join(' | '));
  r = await type('jose alv'); ok('find-accent', r.length === 1 && /José/.test(r[0]), r.join(' | '));
  r = await type('fa컵'); ok('find-trophy', r.length === 3 && /FA컵/.test(r[0]), r.join(' | '));
  r = await type('없는이름'); ok('find-none', !r.length && await pg.evaluate(() => /찾는 기록이 없어요/.test(document.getElementById('wk-res').innerText)), '');
  await type('밀월'); await pg.press('#wk-q', 'Enter'); t = await T(); ok('open-opp', /밀월 상대 전적/.test(await H()) && /78경기/.test(t) && /밀월과는/.test(t), t.slice(0, 160).replace(/\n/g, ' '));
  await type('2016'); await pg.press('#wk-q', 'ArrowDown'); await pg.press('#wk-q', 'ArrowUp'); await pg.press('#wk-q', 'Enter'); ok('open-season', /^2016–17/.test(await H()), await H());
  await type('김공'); await pg.click('#wk-res button'); ok('open-player', /김공격/.test(await H()), await H());
  // picker of a long career
  await pg.evaluate(() => YG.mods.wiki.show({ t: 'season', s: '2030/31|' + YG.state.data.club })); const pk = await pg.evaluate(() => [document.querySelectorAll('.wk-sp button:not(.wk-nav)').length, document.querySelectorAll('.wk-sp option').length]); ok('picker', pk[0] === 7 && pk[1] === 26, pk.join('/'));
  await pg.selectOption('[data-wksel]', { index: 25 }); ok('picker-pick', /^2014–15/.test(await H()), await H());
  // the manager's line: write, keep after a restart, find, change, remove
  await pg.click('[data-wknote]'); await pg.fill('#wk-note-in', '  꼴찌에서 <b>시작</b>한   첫 해 '); await pg.press('#wk-note-in', 'Enter');
  ok('note', await pg.evaluate(() => document.querySelector('.wk-note q').textContent === '꼴찌에서 <b>시작</b>한 첫 해'), ''); await start();
  await pg.evaluate(() => YG.mods.wiki.show({ t: 'season', s: '2014/15|' + YG.state.data.club })); ok('note-kept', /첫 해/.test(await T()), ''); r = await type('꼴찌'); ok('note-find', r.length === 1 && /^2014–15/.test(r[0]), r.join('|')); await pg.press('#wk-q', 'Escape');
  ok('note-copy', await pg.evaluate(() => /“꼴찌에서.*” 감독 한마디/.test(YG.mods.wiki._.plain(document.querySelector('.wk-page')))), ''); ok('note-key', await pg.evaluate(k => !!localStorage.getItem('yagobi.wknote.' + k), CAR), 'under the career id (backup takes it)');
  if (process.env.SHOT) for (const [w, h] of [[1280, 720], [1366, 768], [1600, 900], [1920, 1080], [2203, 1390]]) { await pg.setViewportSize({ width: w, height: h }); await pg.evaluate(() => { document.querySelector('#wk-wrap').scrollIntoView(); }); if (w === 1600) await type('20'); await pg.waitForTimeout(350); await pg.screenshot({ path: process.env.SHOT + '-' + w + '.png' }); const o = await pg.evaluate(() => { const m = document.querySelector('#wk-wrap'); return m.scrollWidth - m.clientWidth; }); ok('fit-' + w, o <= 0, 'overflow ' + o); if (w === 1600) await pg.press('#wk-q', 'Escape'); }
  if (process.env.SHOT) { const see = async (n, w, h, ui) => { await pg.setViewportSize({ width: w, height: h }); await pg.evaluate(u => { if (u.s) u.s += '|' + YG.state.data.club; YG.mods.wiki.show(u); document.querySelector('#wk-wrap').scrollIntoView(); }, ui); await pg.waitForTimeout(300); await pg.screenshot({ path: process.env.SHOT + '-' + n + '.png' }); };
    const S30 = { t: 'season', s: '2030/31' }; await see('s30-1920', 1920, 1080, { ...S30 }); await see('s30-1280', 1280, 720, { ...S30 }); await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'light')); await see('light-s', 1600, 900, { ...S30 }); await see('light-p', 1280, 720, { t: 'player', p: '김공격' }); await see('narrow', 820, 720, { ...S30 }); await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark')); await pg.setViewportSize({ width: 1600, height: 900 }); await pg.evaluate(() => YG.mods.wiki.show({ t: 'season', s: '2014/15|' + YG.state.data.club })); }
  await pg.click('[data-wknote]'); await pg.press('#wk-note-in', 'Escape'); ok('note-cancel', /첫 해/.test(await T()), ''); await pg.click('[data-wknote]'); await pg.fill('#wk-note-in', ''); await pg.click('[data-wknote=save]'); ok('note-remove', !/첫 해/.test(await T()), '');
  ok('no-errors', !errs.length, errs.join(' / '));
  await b.close(); srv.kill(); rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' — ' + x[2])); const bad = rows.filter(x => !x[1]).length; console.log(bad ? '❌ ' + bad + ' failed' : '✅ all ' + rows.length + ' pass'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
