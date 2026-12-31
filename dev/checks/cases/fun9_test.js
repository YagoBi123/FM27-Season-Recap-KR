// fun9: 카드 책 (mod-cardbook) · 구단 계정 (mod-clubphoto) · 구단 매점 (mod-clubstall) + the win/loss coin gap. usage: node fun9_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27447), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fun9-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', season:'2028/29', t0: Date.now() / 1000, date: '2028-10-21' }));
let pass = 0, n = 0; const ok = (c, m) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + m); };

// ── the coin gap, straight from the source: over a season the expected pay must not move
(() => {
  const s = fs.readFileSync(path.join(LIVE, 'mod-fanchat.js'), 'utf8'), g = k => { const i = s.indexOf('  function ' + k + '('); return s.slice(i, s.indexOf('\n', i)) + '\n'; };
  const sw = new Function('RW', g('econSwing') + 'return econSwing;')(x => x.us - x.ts); let worst = 0, low = 9;
  for (let i = 12; i <= 78; i++) { const pW = i / 100, pD = Math.max(.16, .28 - Math.abs(pW - .42) * .2), pL = Math.max(.08, 1 - pW - pD), w = sw({ us: 1, ts: 0 }, pW), l = sw({ us: 0, ts: 1 }, pW); worst = Math.max(worst, Math.abs(pW * w + pL * l)); low = Math.min(low, .85 + l); }
  ok(worst < 1e-9, 'C1 이길 확률이 얼마든 한 시즌 기대 코인은 그대로'); ok(low > .2, 'C2 져도 코인이 들어와요 (가장 적을 때 배율 ' + low.toFixed(2) + ')'); ok(sw({ us: 1, ts: 1 }, .45) === 0, 'C3 무승부는 그대로');
})();

(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); await sleep(1200);
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 1000 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 40000 }); await sleep(1200);
  const see = s => p.waitForSelector(s, { timeout: 12000 }).then(() => true, () => false), q = s => p.evaluate(x => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }, s), cnt = s => p.evaluate(x => document.querySelectorAll(x).length, s);

  // ── nothing recorded yet
  await p.evaluate(() => { YG.saveJson(YG.saveKey(YG.state.data, 'perf'), { fix592: 1, snap: null, last: null, games: [] }); YG.navGo('fans'); });
  ok(await see('#view-fans .cph2'), 'P0 경기 기록이 없어도 구단 계정이 열려요');
  // ── two matches, a brace, then the three screens
  await p.evaluate(() => { const d = YG.state.data, S = d.squad.filter(x => x.apps > 0).slice(0, 12), ps = g => S.map((x, i) => ({ n: YG.cleanName(x.name), id: x.id, pos: x.pos, age: x.age, k: !!x.keeper, g: i === 3 ? g : 0, a: i === 4 ? 1 : 0, m: 90, r: 6.8 + (i === 3 ? g : 0) }));
    const G = (date, opp, gf, ga, home, g) => ({ id: date + '|' + opp, date, opp, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf, ga, home, comp: '리그 원', league: true, multi: false, ps: ps(g) });
    YG.saveJson(YG.saveKey(d, 'perf'), { fix592: 1, snap: null, last: null, games: [G('2028-10-21', '스톡포트', 3, 1, true, 2), G('2028-10-07', '허더즈필드', 1, 2, false, 1)] }); window.__star = YG.lastName(S[3].name); YG.navGo('cards'); });
  ok(await see('#view-cards .cbk'), 'B1 카드 책이 열려요');
  await p.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'cards'), S = YG.loadJson(k, null), now = S.list.filter(c => c.sea === d.season && c.t !== 'bye'), sp = now.filter(c => c.t !== 'base');
    now.slice(0, 20).forEach(c => S.list.unshift(Object.assign({}, c, { k: c.k + 'old', sea: '2027/28', date: '2028-03-11' }))); sp.forEach(c => c.date = '2028-10-07'); sp[1].date = '2028-10-21'; S.nw = [{ at: 'x', gd: '2028-10-21', opp: '스톡포트', sc: '3-1', k: [sp[1].k], up: [] }]; YG.saveJson(k, S); window.__new = sp[1].k;
    const X = YG.shop.__x, s = X && X.shop(); if (s) { s.ach = s.ach || {}; s.ach.hm = {}; s.ach.hm[String(d.season).slice(0, 9)] = [{ k: 'late', ic: '⏱️', nm: '극장골', x: 3, gd: '2028-10-21', opp: '스톡포트', n: 1 }]; X.save && X.save(); } YG.navGo('ach'); });
  await sleep(500); await p.evaluate(() => YG.navGo('cards')); await sleep(900); await p.evaluate(() => document.querySelector('[data-cdtab="album"]').click()); await see('#view-cards .cbk'); await sleep(700);
  ok(await p.evaluate(() => { const c = document.querySelector('#view-cards .cbk-p.r .yfc[data-ycard]'); return !!c && c.getAttribute('data-ycard') === __new; }) && await cnt('#view-cards .cbk-n') === 1, 'B2 새 카드가 오른쪽 첫 칸에 꽂혀요');
  ok(await cnt('#view-cards .cbk-e') >= 1 && /남음/.test(await q('#view-cards .cbk-e')), 'B3 빈 칸이 다음 카드를 알려 줘요 "' + await q('#view-cards .cbk-e') + '"');
  ok(await cnt('#view-cards [data-bksea]') === 2 && /극장골/.test(await q('#view-cards .cbk-f')), 'B4 지난 시즌 책갈피와 업적 도장');
  ok(await cnt('#view-cards .cd-nums, #view-cards .cd-set, #view-cards .d9-tr') === 0, 'B5 예전 숫자 줄 · 세트 상자 · 추적 상자는 없어요');
  const first = await p.evaluate(() => document.querySelector('#view-cards .cbk-p.l').textContent); await p.evaluate(() => [...document.querySelectorAll('#view-cards .cbk-f [data-bkat]')].pop().click()); await sleep(500);
  ok(await p.evaluate(f => document.querySelector('#view-cards .cbk-p.l').textContent !== f, first), 'B6 장이 넘어가요 "' + (await q('#view-cards .cbk-f')).slice(0, 12) + '"');
  await p.evaluate(() => document.querySelectorAll('#view-cards [data-bksea]')[1].click()); await sleep(500);
  ok(/2027\/28/.test(await q('#view-cards .cbk-p.l')) && await cnt('#view-cards .cbk-e') === 0, 'B7 지난 시즌 책에는 빈 칸이 없어요');
  await p.evaluate(() => document.querySelector('#view-cards .cbk .yfc[data-ycard]').click()); await sleep(600); ok(await cnt('.yc-ov') === 1, 'B8 카드를 누르면 상세가 열려요'); await p.keyboard.press('Escape');

  const cov = await p.evaluate(async () => { const X = YG.shop.__x, s = X.shop(), f = [X, ...Object.values(X)].find(o => o && typeof o === 'object' && typeof o.apply === 'function'), bg = () => getComputedStyle(document.querySelector('#view-cards .cbk-c')).backgroundImage, was = bg(); s.own['album.leather'] = 1; s.eq.album = 'leather'; f.apply(); await new Promise(r => setTimeout(r, 400)); const now = bg(); s.eq.album = 'base'; f.apply(); return { was, now, cls: !!now }; });
  ok(cov.now !== cov.was && /90, 53, 32/.test(cov.now), 'B9 상점에서 산 앨범 표지가 책 표지가 돼요');

  await p.evaluate(() => YG.navGo('fans')); await see('#view-fans .cph2'); await sleep(600);
  ok(/3–1/.test(await q('#view-fans .cph2')) && await cnt('#view-fans .cph-g [data-cph]') >= 3, 'P1 마지막 경기가 큰 사진으로');
  const t0 = await q('#view-fans .cph2'); await p.evaluate(() => { const L = [...document.querySelectorAll('#view-fans .cph-g [data-cph]')]; (L.find(x => !x.classList.contains('on')) || L[1]).click(); }); await sleep(500); ok(await q('#view-fans .cph2') !== t0, 'P2 작은 사진을 누르면 큰 사진이 바뀌어요');
  ok(await cnt('#view-fans .ch6-feed') === 0, 'P3 예전 글 목록은 없어요');
  const dl = p.waitForEvent('download', { timeout: 9000 }).catch(() => null); await p.evaluate(() => document.querySelector('[data-cphsave]').click()); const f = await dl; ok(f && fs.statSync(await f.path()).size > 20000, 'P4 그림 저장 ' + (f ? f.suggestedFilename() : '없음'));

  await p.evaluate(() => { const X = YG.shop.__x; YG.shop.ensure && YG.shop.ensure(); const s = X.shop(), u = X.CUR.per; s.last = { id: '2028-10-21|a|스톡포트', opp: '스톡포트', res: 'w', home: true, pa: 617 * u, at: Date.now(), v: 2 }; s.log = [{ day: '2028-10-21', opp: '스톡포트', sc: '3-1', total: 617 * u }, { day: '2028-10-07', opp: '허더즈필드', sc: '1-2', total: 240 * u }]; X.save(); YG.shop.open('horn'); });
  await see('#ys2 .ys2-wallet'); const w0 = await q('#ys2 .ys2-wallet'); await p.locator('#ys2 .ys2-wallet').click(); ok(await see('#ys2 .stl'), 'S1 구단 매점이 열려요');
  const s = await p.evaluate(() => { const v = [...document.querySelectorAll('.stl-c div:not(.t) b')].map(e => +e.textContent.replace(/[^\d]/g, '')); return { v, t: +document.querySelector('.stl-c .t b').textContent.replace(/[^\d]/g, ''), top: document.querySelector('.stl-j>div').title, star: __star, one: document.querySelectorAll('.stl-j>div').length }; });
  ok(s.t === 617 && s.v.reduce((a, x) => a + x, 0) === 617, 'S2 영수증 줄의 합이 실제로 받은 코인과 같아요 ' + s.v.join('+')); ok(s.top.endsWith(s.star) && s.one === 4, 'S3 두 골 넣은 선수의 유니폼이 가장 많이 팔려요 ' + s.top); ok(await q('#ys2 .ys2-wallet') === w0, 'S4 매점을 열어도 지갑은 그대로');
  await p.evaluate(() => { const s = YG.shop.__x.shop(); s.last = null; s.log = []; YG.shop.__x.save(); YG.saveJson(YG.saveKey(YG.state.data, 'perf'), { fix592: 1, games: [] }); YG.shop.close && YG.shop.close(); }); await sleep(300);
  const e = await p.evaluate(() => YG.mods.clubstall.html({ log: [] }, 100)); ok(/아직 영수증이 없어요/.test(e) && !/NaN|undefined/.test(e), 'S5 첫 경기 전에도 멀쩡해요');
  ok(errs.length === 0, 'Z JS 오류 없음 ' + errs.slice(0, 2).join(' / '));
  await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' fun9 ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
