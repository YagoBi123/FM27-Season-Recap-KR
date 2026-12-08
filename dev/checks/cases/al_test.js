// album-v1: 지난 경기로 생긴 카드 (앨범 위 + 그 경기 리포트 아래), NEW 표시, 스티커/크롬 테두리, 카드 뒷면. usage: node al_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27437), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'al-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2027-10-21' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); await sleep(1500);
  const b = await chromium.launch(), errs = [], res = []; let pass = 0, n = 0; const ok = (c, m) => { n++; if (c) pass++; res.push((c ? '✅ ' : '❌ ') + m); };
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/'); await sleep(8000);
  const seed = await p.evaluate(() => { const d = YG.state.data, k = 'yagobi.cards.' + (d.career || d.club), S = JSON.parse(localStorage.getItem(k) || 'null'); if (!S || !S.list) return { err: 'no cards' };
    const mine = S.list.filter(c => c.club === d.club && c.sea === d.season); const sp = mine.filter(c => c.t !== 'base' && c.t !== 'bye'), bs = mine.filter(c => c.t === 'base');
    let gd = ''; for (let i = 0; i < localStorage.length; i++) { const kk = localStorage.key(i); if (kk.indexOf('yagobi.perf') === 0) { try { const P = JSON.parse(localStorage.getItem(kk)); if (P.games && P.games[0]) gd = String(P.games[0].date).slice(0, 10); } catch (e) { } } }
    S.nw = [{ at: d.gameDate, gd: gd, opp: '테스트', sc: '1-0', k: sp.slice(0, 2).map(c => c.k), up: bs.slice(0, 1).map(c => ({ k: c.k, from: 1, to: 2 })) }]; localStorage.setItem(k, JSON.stringify(S));
    return { k, gd, sp: sp.length, bs: bs.length }; });
  ok(!seed.err && seed.sp >= 1, 'A0 seed ' + JSON.stringify(seed));
  await p.evaluate(() => YG.navGo('cards')); await sleep(2000);
  const a = await p.evaluate(() => ({ nwAll: document.querySelectorAll('#view-cards .yc-nw').length, strip: !!document.querySelector('#view-cards .cd-nw'), cards: document.querySelectorAll('#view-cards .cd-nw .cd-nwc').length, up: (document.querySelector('#view-cards .cd-nwup') || {}).textContent || '', nw: document.querySelectorAll('#view-cards .cd-stk .yc-nw').length, stk: !!document.querySelector('#view-cards .cd-album.cd-stk'), tabs: [...document.querySelectorAll('#view-cards .cd-tabs button')].map(x => x.textContent).slice(0, 3).join('|') }));
  ok(a.strip && a.cards >= 1, 'A1 앨범 위 "지난 경기로 생긴 카드" ' + a.cards + '장'); ok(/→/.test(a.up), 'A2 레벨 오른 카드 줄 "' + a.up.slice(0, 60) + '"'); ok(a.nwAll >= 1, 'A3 앨범 NEW 표시 ' + a.nwAll + ' (스티커 칸 ' + a.nw + ')'); ok(a.stk, 'A4 스티커 앨범'); ok(/앨범.*\|.*스페셜.*\|.*순간/.test(a.tabs), 'A5 탭 순서 ' + a.tabs);
  await p.evaluate(() => document.querySelector('#view-cards .cd-stk .ycard:not(.empty)').click()); await sleep(800);
  const c = await p.evaluate(() => ({ ov: !!document.querySelector('.yc-ov'), cb: (document.querySelector('.yc-ov .yc-cb') || {}).textContent || '' }));
  ok(c.ov, 'A6 카드 상세 열림'); ok(/카드 뒷면/.test(c.cb), 'A7 카드 뒷면 "' + c.cb.slice(0, 70) + '"');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.querySelector('[data-cdtab="special"]').click()); await sleep(800);
  ok(await p.evaluate(() => !!document.querySelector('#view-cards .cd-grid.cd-chr')), 'A8 스페셜 크롬 테두리');
  const u = await p.evaluate(() => { const d = YG.state.data, k = 'yagobi.cards.' + (d.career || d.club), S = JSON.parse(localStorage.getItem(k)), N = YG.cards.nw, c = S.list.filter(x => x.club === d.club && x.t !== 'bye');
    S.nw = []; N.add(d, S, [c[0]], [], { date: '2027-10-20', opp: '맨스필드', gf: 2, ga: 1, res: 'W' }); N.add(d, S, [c[1]], [], null); N.add(d, S, [c[2]], [{ k: c[3].k, from: 2, to: 3 }], { date: '2027-10-24', opp: '노츠 카운티', gf: 0, ga: 0, res: 'D' }); N.add(d, S, [c[4]], [], { date: '2027-10-28', opp: '반즐리', gf: 1, ga: 1 });
    localStorage.setItem(k, JSON.stringify(S)); const m = N.map(S);
    return { n: S.nw.length, g0: S.nw[0].gd, g1: S.nw[1].gd, k1: S.nw[1].k.length, up1: S.nw[1].up.length, m: Object.keys(m).length, mc: N.mc(d, { date: '2027-10-24' }), mcNo: N.mc(d, { date: '2027-10-20' }) }; });
  ok(u.n === 2 && u.g0 === '2027-10-28' && u.g1 === '2027-10-24', 'A9 경기마다 한 묶음 · 최근 두 경기만 ' + [u.n, u.g0, u.g1].join(' '));
  ok(u.k1 === 1 && u.up1 === 1 && u.m === 1, 'A10 경기 사이 카드는 직전 묶음에 · NEW는 마지막 경기 것만');
  ok(/이 경기로 생긴 카드/.test(u.mc) && /노츠 카운티/.test(u.mc) && u.mcNo === '', 'A11 그 경기 리포트에만 카드 줄');
  ok(errs.length === 0, 'A12 JS 오류 없음 ' + errs.slice(0, 2).join(' / '));
  res.forEach(x => console.log(x)); await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' al ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
