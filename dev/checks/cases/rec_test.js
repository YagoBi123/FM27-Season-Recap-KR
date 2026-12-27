// 기록실 업그레이드 ①②③ (jacob 12-12 "FM 껐을 때도 기록 감상"): off-view-v1 + lobby-v1 + rec-link-v1, against rec_offsrv.py (FM off stand-in).
// usage: node rec_test.js <live dir> [port]   (fixture dev/livetest/live_desk8_bfd.json; match log = synthetic Bradford-style example)
const { chromium } = require('playwright'); const path = require('path'); const cp = require('child_process');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27561), FIX = path.resolve(__dirname, '../../livetest/live_desk8_bfd.json');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
function seedLog() {
  const opps = ['피터버러', '볼턴', '반즐리', '허더즈필드', '포트베일', '위건', '블랙풀', '찰턴', '스톡포트', '렉섬', '리딩', '엑서터'], L = []; let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  [['2025/26', 'EFL 리그 투', 2025], ['2026/27', 'EFL 리그 원', 2026], ['2027/28', 'EFL 리그 원', 2027], ['2028/29', 'EFL 챔피언십', 2028]].forEach(([se, comp, y], si) => {
    let dt = new Date(Date.UTC(y, 7, 2)); const end = si === 3 ? new Date(Date.UTC(2029, 3, 18)) : new Date(Date.UTC(y + 1, 4, 3)); let i = 0;
    while (dt <= end) { const x = r(), res = x < .5 ? 'W' : x < .78 ? 'D' : 'L', gf = res === 'L' ? 0 : 1 + (i % 3), ga = res === 'W' ? 0 : res === 'D' ? gf : 2; L.push({ date: dt.toISOString().slice(0, 10), opp: opps[(i * 5 + si) % opps.length], gf, ga, res, home: i % 2 === 0, comp: i % 9 === 4 ? 'FA 컵' : comp, club: '브래드포드 시티', season: se, lg: i % 9 !== 4 }); dt = new Date(dt.getTime() + 4 * 864e5); i++; }
  });
  const k = L.findIndex(g => g.date === '2027-04-21'), o = { date: '2027-04-21', opp: '피터버러', gf: 3, ga: 1, res: 'W', home: true, comp: 'EFL 리그 원', club: '브래드포드 시티', season: '2026/27', lg: true }; if (k >= 0) L[k] = o; else L.push(o);
  return L.sort((a, b) => a.date.localeCompare(b.date));
}
(async () => {
  const srv = cp.spawn('python3', [path.join(__dirname, 'rec_offsrv.py'), LIVE, FIX, String(PORT)], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = []; const p = await b.newPage({ viewport: { width: 1600, height: 950 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  try {
    await p.goto('http://127.0.0.1:' + PORT + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { }); await sleep(2500);
    const o = await p.evaluate(() => ({ off: YG.state.offline, cls: document.body.classList.contains('fm-off'), dd: document.body.getAttribute('data-offd'), view: YG.state.view }));
    ok('O1', o.off && o.cls && o.dd, 'FM 꺼짐 표시 (' + o.dd + ')'); ok('O2', o.view === 'lobby', '처음 열면 기록 로비로 (' + o.view + ')');
    await p.evaluate(L => { const F = YG_FM(), k = F.matchLogKey(F.state.data); YG_COH().saveJson(k, L); YG.navGo('now'); }, seedLog()); await sleep(9000);
    await p.evaluate(() => YG.navGo('lobby')); await sleep(1500);
    const l = await p.evaluate(() => { const v = document.getElementById('view-lobby'); return { mem: (v.querySelector('.lb-mem .lb-k') || {}).textContent || '', nums: v.querySelectorAll('.lb-nums > div').length, tiles: v.querySelectorAll('.lb-tile').length, pace: v.querySelectorAll('.lb-pace tr').length, cd: typeof YG.cdItems, recgo: typeof YG.recGo }; });
    ok('L1', /2년 전 오늘/.test(l.mem), '오늘의 기억 = 2년 전 오늘 (' + l.mem + ')'); ok('L2', l.nums === 6 && l.tiles === 8, '숫자 6칸 · 바로가기 8개'); ok('L3', l.pace >= 2, '이맘때 기록 ' + l.pace + '줄'); ok('L4', l.cd === 'function' && l.recgo === 'function', 'YG.cdItems · YG.recGo 살아 있음');
    const W = async () => p.evaluate(() => { const c = document.getElementById('recBack'), h = document.querySelector('#wk-wrap .wk-page h2'); return { v: YG.state.view, tr: YG.state.trTab, h: h && h.offsetParent ? h.textContent : '', chip: c && !c.hidden ? c.textContent : '' }; });
    await p.click('[data-lbgo="chron"]'); await sleep(1200);
    const links = await p.$$eval('#view-trophy [data-rgo]', a => a.length); ok('K1', links >= 3, '연대기에 눌러서 들어가는 곳 ' + links + '개');
    await p.click('#view-trophy .chr-ss [data-rgo]'); await sleep(1200); let w = await W(); ok('K2', /시즌/.test(w.h) && /뒤로 · 감독 연대기/.test(w.chip), '시즌 → 위키 시즌 문서 + ◀ 뒤로 (' + w.h + ')');
    const pl = await p.$('#wk-wrap [data-wkpl]'); if (pl) { await pl.click(); await sleep(800); } w = await W(); ok('K3', !pl || /뒤로 · 위키/.test(w.chip), '위키 안에서 선수로 → 뒤로는 시즌 문서');
    for (let i = 0; i < 4; i++) { const bb = await p.$('[data-recback]'); if (!bb || !(await bb.isVisible())) break; await bb.click(); await sleep(1000); }
    w = await W(); ok('K4', w.v === 'lobby' && !w.chip, '뒤로 끝까지 → 기록 로비, 칩 사라짐 (' + w.v + ')');
    await p.evaluate(() => YG.recGo('pl:Bobby Pointon')); await sleep(800); await p.evaluate(() => YG.navGo('now')); await sleep(600); await p.evaluate(() => YG.navGo('records')); await sleep(600);
    w = await W(); ok('K5', !w.chip, '기록실을 나가면 지나온 길 지움');
    for (const t of ['predict', 'stats', 'records', 'rival', 'lab', 'trophy@room', 'trophy@legend', 'trophy@book', 'recap']) { await p.evaluate(t => YG.navGo(t), t); await sleep(900); }
    await p.evaluate(() => YG.navGo('trophy@stat2')); await sleep(2000);
    const r2 = await p.evaluate(() => { const w = document.getElementById('r2-wrap'); return w ? { rows: w.querySelectorAll('.r2-t tr').length - 1, cmp: w.querySelectorAll('.r2-c tr').length, ch: !!w.querySelector('.r2-ch polyline'), links: w.querySelectorAll('[data-rgo]').length } : null; });
    ok('S1', r2 && r2.rows >= 3 && r2.cmp >= 8 && r2.ch && r2.links >= 3, '통산 · 비교: 순위 ' + (r2 && r2.rows) + '줄 · 비교 ' + (r2 && r2.cmp) + '줄 · 그래프 · 이름 링크');
    await p.click('#r2-wrap [data-r2png]'); await sleep(1500);
    const cv = await p.evaluate(() => { const c = document.querySelector('.rs-card canvas'); return c ? c.width + 'x' + c.height : ''; }); ok('S2', cv === '1280x720', '📸 기록 한 장 ' + cv);
    await p.evaluate(() => { const x = document.querySelector('.rs-card [data-rc="x"]'); if (x) x.click(); YG.navGo('lobby'); }); await sleep(1200);
    await p.click('[data-lbgo="show"]'); await sleep(2500);
    const sh = await p.evaluate(() => { const o = document.querySelector('.rs-ov'); return o ? { dots: o.querySelectorAll('.rs-strip button').length, t: (o.querySelector('h1') || {}).textContent || '' } : null; });
    await p.keyboard.press('ArrowRight'); await sleep(300); const k2 = await p.evaluate(() => (document.querySelector('.rs-strip .on') || { getAttribute: function () { return ''; } }).getAttribute('data-rsi'));
    await p.keyboard.press('Escape'); await sleep(300); const gone = await p.evaluate(() => !document.querySelector('.rs-ov'));
    ok('S3', sh && sh.dots >= 3 && k2 === '1' && gone, '감상 모드: ' + (sh && sh.dots) + '장 · → 다음 장 · Esc 닫기');
    ok('E1', !errs.length, '페이지 에러 ' + errs.length + (errs.length ? ' · ' + errs.slice(0, 2).join(' | ') : ''));
  } finally { await b.close(); srv.kill(); }
  console.log(pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
