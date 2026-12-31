// club-goods-v1 (구단 매점 › 기념 상품): made once for 400 Y, sold with the match pay, never paid twice (replay, reload, two windows), never dropped by a
// stale window, hung on the 트로피룸 wall after five. usage: node goods_test.js <live dir> [port] [a|b]  (a = one match and its replay, b = two windows; no letter = both)
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27466), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'goods-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT, PART = process.argv[4] || 'ab';
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
// The common club also played on Oct 16, against a different opponent.
 // Keep the mock result and the stored winning goal identical: otherwise reload
 // correctly starts another career, whose wallet has never bought this poster.
const day16 = {date:'2027-10-16',opp:'스톡포트',home:true,comp:'리그 원',league:true,gf:2,ga:1,res:'W'};
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ t0: Date.now() / 1000, speed: .22, patch: {recent:[day16]} }, o)));
(async () => {
  ctl({ mode: 'idle', date: '2027-10-19' });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  const open = async q => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(U + '/' + (q || '')); await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { }); return p; };
  const waitC = async (pg, f, ms) => { for (let t = 0; t < ms; t += 400) { if (await pg.evaluate(f).catch(() => false)) return true; await sleep(400); } return false; };
  const snap = pg => pg.evaluate(() => { const X = YG.shop.__x, s = X.shop(); return { w: YG.shop.wallet(), e: s.earned, sp: s.spent, g: JSON.parse(JSON.stringify(s.goods || [])), last: s.last, u: X.CUR.per, ap: (s.ach || {}).paid || 0, x: Object.values(s.xtra || {}).reduce((a, c) => a + c, 0) }; });
  const settled = pg => waitC(pg, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.over && C.settled); }, 90000);
  let p = await open(); await p.evaluate(() => YG.shop.__x.ensure()); await sleep(1500);

  // ── the product on offer: the winner of the last match, and one press makes it
  await p.evaluate(() => { const d = YG.state.data, S = d.squad.filter(x => x.name).slice(0, 12), a = S[3].name, z = S[4].name, day = '2027-10-16';
    YG.saveJson(YG.saveKey(d, 'perf'), { fix592: 1, snap: null, last: null, games: [{ id: day + '|스톡포트', date: day, opp: '스톡포트', res: 'W', gf: 2, ga: 1, home: true, comp: '리그 원', league: true, multi: false, ps: S.map(x => ({ n: YG.cleanName(x.name), g: x.name === a || x.name === z ? 1 : 0, a: 0, m: 90, r: 7 })) }] });
    const k = YG.careerKey(d, 'matches'), M = YG.loadJson(k, {}) || {}; M.list = (M.list || []).concat({ date: day, home: d.club, away: '스톡포트', hs: 2, as: 1, mineHome: true, comp: '리그 원', season: d.season, ev: [{ t: 20, k: 'goal', home: true, who: z }, { t: 60, k: 'goal', home: false, who: 'X' }, { t: 88, k: 'goal', home: true, who: a }] }); YG.saveJson(k, M);
    YG.saveJson(YG.careerKey(d, 'gshot'), [{ n: 'shot.jpg', d: day, side: 'h', t: '88', hs: 2, as: 1, h: d.club, a: '스톡포트' }]); window.__a = YG.lastName(YG.cleanName(a)); });
  await p.evaluate(() => YG.shop.open('horn')); await p.waitForSelector('#ys2 .ys2-wallet'); await sleep(500); await p.locator('#ys2 .ys2-wallet').click(); await p.waitForSelector('#ys2 .gdb', { timeout: 9000 }).catch(() => { });
  const o = await p.evaluate(() => ({ t: (document.querySelector('.gdb h3') || {}).textContent, a: __a })), s0 = await snap(p); ok(o.t === o.a + ' 극장골 포스터', 'G1 지난 경기의 결승골이 상품으로 나와요 "' + o.t + '"'); await sleep(600);
  ok(await p.evaluate(() => !document.querySelector('.gdb img') && !!document.querySelector('.gdb .gds svg')), 'G2 골 사진 파일이 없으면 등번호로 보여요');
  await p.evaluate(() => { const x = document.querySelector('.gdg'); x.click(); x.click(); const y = document.querySelector('[data-do="goods"]'); if (y) y.click(); }); await sleep(600);
  const s1 = await snap(p); ok(s1.g.length === 1 && s1.sp - s0.sp === 400 * s1.u && s1.e === s0.e, 'G3 여러 번 눌러도 하나만, 400 Y만 나가요 (' + (s1.sp - s0.sp) / s1.u + ')');
  ok(await p.evaluate(() => !document.querySelector('.gdg') && document.querySelectorAll('.gdm span').length === 5), 'G4 파는 동안에는 새로 만들 수 없어요');
  // The ledger is now in IndexedDB. Wait for the actual write and read
  // it back before testing a fresh document, without issuing a second save.
  const originalKey=await p.evaluate(async()=>{
    const k=YG.shop.__x.career();
    await YG.records.flush();
    if(JSON.parse(await YG.records.read(k,true))?.shop?.goods?.length!==1)
      throw Error('G5 상품이 저장되지 않음');
    return k;
  });
  await p.reload(); await waitC(p, () => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, 40000); await p.evaluate(() => YG.shop.__x.ensure()); await sleep(1200); ok(await p.evaluate(()=>YG.shop.__x.career())===originalKey && (await snap(p)).g.length === 1, 'G5 다시 열어도 남아 있어요');

  // ── a match sells once
  if (PART.includes('a')) {
  const a0 = await snap(p); ctl({ mode: 'live', start: 1, date: '2027-10-20' }); await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); }); await settled(p); await sleep(7000);
  const a1 = await snap(p), r = a1.g[0].r[0] || {}, want = { w: 130, d: 100, l: 80 }[a1.last.res];
  ok(a1.g[0].r.length === 1 && r.v === want && a1.last.gd && a1.last.gd.v === want, 'M1 경기가 끝나면 ' + want + ' Y어치가 팔려요');
  ok(a1.e - a0.e === a1.last.pa + want * a1.u + (a1.ap - a0.ap) + (a1.x - a0.x), 'M2 지갑 = 경기 수입 ' + a1.last.pa / a1.u + ' + 상품 ' + want + (a1.ap - a0.ap ? ' + 업적' : ''));
  const line = await p.evaluate(() => { const L = YG.shop.__x.shop().last; return (YG.fcCoinLine({ date: String(L.id).slice(0, 10), gf: +L.sc.split('-')[0], ga: +L.sc.split('-')[1] }) || '').replace(/<[^>]+>/g, ' '); }); ok(line.includes('포스터') && line.includes(String(want)), 'M3 경기 결과에도 한 줄 "' + line.replace(/\s+/g, ' ').trim().slice(0, 80) + '"');
  ctl({ mode: 'live', start: 1, date: '2027-10-20' }); await waitC(p, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.rep && C.snap && C.snap.min < 20); }, 25000); await waitC(p, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.over); }, 60000); await sleep(5000);
  const a2 = await snap(p); ok(a2.g[0].r.length === 1 && a2.e - a1.e === (a2.ap - a1.ap) + (a2.x - a1.x), 'M4 같은 경기를 다시 하면 더 팔리지 않아요');
  }

  // ── the fifth match, settled by the overlay window; the main window saves an older copy right after
  if (PART.includes('b')) {
  await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); s.goods[0].r = s.goods[0].r.concat([1, 2, 3, 4].slice(s.goods[0].r.length).map(i => ({ id: 'x' + i, o: 'x', w: 'l', v: 80 }))); s.rev = Date.now(); X.save(); });
  const ov = await open('?overlay=1'); await sleep(2500); ctl({ mode: 'live', start: 1, date: '2027-11-10', opp: '셰필드' });
  await waitC(p, () => { const C = YG.mods.fanchat._debug(); return C && /2027-11-10/.test(C.id); }, 25000); const b0 = await snap(p); await p.evaluate(() => YG.mods.fanchat._stop());
  await settled(ov); await p.evaluate(() => { const X = YG.shop.__x; X.shop().rev = Date.now() + 5; X.save(); }); await sleep(500); await p.evaluate(() => YG.mods.fanchat._start()); await sleep(7000);
  const b1 = await snap(p), b2 = await snap(ov), g = b1.g[0]; ok(g.r.length === 5 && b2.g[0].r.length === 5 && b1.g.length === 1, 'W1 창이 두 개여도 다섯 번째는 한 번만 (' + g.r.length + '/' + b2.g[0].r.length + ')');
  const rest = b1.e - b0.e - (b1.ap - b0.ap) - (b1.x - b0.x) - b1.last.pa - g.r[4].v * b1.u;   // an achievement step both windows see at once can be paid by each (older than this test, at most 90 Y)
  ok(rest >= 0 && rest <= 90 * b1.u, 'W2 예전 창이 저장해도 판 돈이 그대로 (번 돈 +' + (b1.e - b0.e) + ' = 경기 ' + b1.last.pa + ' + 상품 ' + g.r[4].v * b1.u + ' + 업적 ' + (b1.ap - b0.ap) + ' + 보너스 ' + (b1.x - b0.x) + ')'); await ov.close();
  ctl({ mode: 'idle', date: '2027-11-11' }); await sleep(2500); await p.evaluate(() => YG.navGo('trophy')); ok(await p.waitForSelector('.gdw .gds', { timeout: 15000 }).then(() => true, () => false), 'W3 다 팔면 트로피룸 벽에 걸려요');
  }
  // ── coin-2win-v2: the shop opened between two saves of the other window; its match pay came in twice before
  const tw = await p.evaluate(async () => { const X = YG.shop.__x, k = X.career(), e = () => X.shop().earned; X.save(); await YG.records.flush(); const e0 = e(), put = async f => { const o = JSON.parse(JSON.stringify(YG.loadJson(k, null))); f(o.shop, o); YG.saveJson(k, o); await YG.records.flush(); };
    await put((s, o) => { s.earned += 1e6; s.last = { id: 'z|a|b', at: Date.now() + 1 }; o.paid = o.paid || {}; o.paid['z|a|b'] = 1; }); YG.shop.__x3.sync(); const read = e() - e0; await put(s => { s.rev = Date.now() + 5000; }); X.save(); await YG.records.flush(); return [read, e() - e0, JSON.parse(await YG.records.read(k,true)).shop.earned - e0]; });
  ok(tw.every(v => v === 1e6), 'W4 다른 창이 정산한 뒤 상점을 열어도 경기 코인은 한 번만 ' + tw.join('/'));
  ok(!errs.length, 'E0 오류 없음 ' + errs.slice(0, 2).join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('❌ ' + e.stack); process.exit(1); });
