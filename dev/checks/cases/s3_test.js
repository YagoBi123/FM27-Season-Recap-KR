// 코인샵 3차 (shop round 3, 6.0.9): 시즌 에디션 · 한 번 쓰기 · 큰 목표 · 부품 다듬기 · new shop top. usage: node s3_test.js <live dir> [port]
// Mock data only (bfd_idle sample, season 2028/29). exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27331);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 's3-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, speed: 2, start: 20, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); const errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await p.evaluate(() => !!(window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await sleep(1500);
  const E = f => p.evaluate(f);
  await E(() => { const X = YG.shop.__x; X.ensure(); const s = X.shop(); s.earned = (s.spent || 0) + 60000 * 1000; X.save(); YG.shop.open(); });
  await sleep(1500);
  // S1 top: money row, goal bar, chips row, six tabs, 이번 시즌 first, shop3 loaded
  const top = await E(() => ({ m: document.querySelectorAll('#ysk-shop .sh-money .sh-m').length, g: !!document.querySelector('#ysk-shop .sh-goal3'), t: [...document.querySelectorAll('#ysk-shop .sh-tabs3 button:not(.sh-wt)')].map(b => b.textContent.trim()), w: !!document.querySelector('#ysk-shop .sh-worn3'), grid: !!document.querySelector('#ysk-shop .sh-slots'), s3: document.querySelectorAll('#ysk-shop .s3-it').length }));
  ok('S1 top', top.m === 3 && top.g && top.w && !top.grid && top.t.length === 6 && /이번 시즌/.test(top.t[0]) && top.s3 === 6, JSON.stringify(top).slice(0, 160));
  // S2 season items: current only, req sea:28, past season can't be bought
  const sea = await E(() => { const X = YG.shop.__x, Z = YG.shop.__x3, yy = Z.yy(); const it = X.item('ovchat', 's' + yy), past = X.item('ovchat', 's' + (yy - 1)); const s = X.shop(); s.own['ovtop.s' + (yy - 1)] = 1; X.apply(); const pastOwned = X.item('ovtop', 's' + (yy - 1)); return { yy, it: it && [it[1], it[2], it[4]], past: !!past, pastOwned: !!pastOwned, buyPast: Z.buy('ovtop', 's' + (yy - 2)) }; });
  ok('S2 season items', sea.yy === 28 && sea.it && sea.it[1] === 900000 && sea.it[2] === 'sea:28' && !sea.past && sea.pastOwned && !sea.buyPast, JSON.stringify(sea));
  // S3 buy + wear → classes + overlay key
  await E(() => { document.querySelector('#ysk-shop [data-shbuy="ovchat.s28"]').click(); });
  await sleep(600);
  const w1 = await E(() => ({ cls: document.body.className, key: localStorage.getItem('yagobi.ovparts'), css: !!document.getElementById('ovpCss') }));
  ok('S3 wear season', /ysk-ovchat-s28/.test(w1.cls) && /ysk-ovchat-sea/.test(w1.cls) && /ovchat-s28/.test(w1.key) && /ovchat-sea/.test(w1.key) && w1.css, w1.key);
  // S4 season colours reach the preview (var set)
  const v = await E(() => { const e = document.querySelector('#ysk-shop .ovpv .ysk-ovchat-s28'); return e ? getComputedStyle(e).getPropertyValue('--ovchat-l').trim() : ''; });
  ok('S4 season stamp', /28\/29/.test(v), v);
  // S5 complete the set → 시즌 패 in mirror
  await E(() => { const X = YG.shop.__x, Z = YG.shop.__x3; Z.SEA.forEach(e => { if (!X.own(e[0], 's28')) Z.buy(e[0], 's28'); }); X.save(); X.apply(); });
  const m1 = await E(() => JSON.parse(localStorage.getItem('yagobi.sh3') || '{}'));
  ok('S5 set plaque', (m1.pl || []).indexOf('28/29') >= 0, JSON.stringify(m1.pl));
  // S5b 팬 이벤트 row stays hidden until the match side reads it (use-ready-v1); 응원가 shows once fcp-v1 calls fcUse('chant'), then the API works once flipped
  const hid = await E(async () => { document.querySelector('#ysk-shop [data-shtop="use"]').click(); await new Promise(r => setTimeout(r, 50)); const a = !!document.querySelector('#ysk-shop [data-s3use="chant"]') && !document.querySelector('#ysk-shop [data-s3use="evt"]') && !!document.querySelector('#ysk-shop [data-s3use="paper"]'); const R = YG.shop.__x3.ready; R.chant = 1; R.evt = 1; YG.shop.__x.draw(); return a; });
  ok('S5b chant shown, evt hidden until ready', hid, String(hid));
  // S6 one-use queue + fcHas/fcUse (once per match, idempotent in the same match)
  const u = await E(() => { const X = YG.shop.__x, s = X.shop(), sp0 = s.spent, e0 = s.earned; document.querySelector('#ysk-shop [data-shtop="use"]').click(); document.querySelector('#ysk-shop [data-s3use="chant"]').click();
    const sp1 = s.spent; const h1 = YG.fcHas('chant', 'm1'), u1 = YG.fcUse('chant', 'm1'), u2 = YG.fcUse('chant', 'm1'), u3 = YG.fcUse('chant', 'm2'), h2 = YG.fcHas('chant', 'm2');
    return { paid: sp1 - sp0, earned: s.earned - e0, h1, u1, u2, u3, h2, log: (s.x3.log || []).length }; });
  ok('S6 chant', u.paid === 200000 && u.earned === 0 && u.h1 && u.u1 && u.u2 && !u.u3 && !u.h2, JSON.stringify(u));
  // S7 팬 이벤트: pick then buy, fcUse returns the kind
  const ev = await E(async () => { const s = YG.shop.__x.shop(); document.querySelector('#ysk-shop [data-s3use="evt"]').click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3pick="side"]').click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3go="evt"]').click(); return { q: s.x3.q.evt && s.x3.q.evt.v, has: YG.fcHas('evt', 'm3'), use: YG.fcUse('evt', 'm3') }; });
  ok('S7 event', ev.q === 'side' && ev.has === 'side' && ev.use === 'side', JSON.stringify(ev));
  // S8 paper: one at a time
  const pa = await E(() => { const s = YG.shop.__x.shop(), sp0 = s.spent; document.querySelector('#ysk-shop [data-s3use="paper"]').click(); const b2 = document.querySelector('#ysk-shop [data-s3use="paper"]'); return { paid: s.spent - sp0, again: !!b2, m: JSON.parse(localStorage.getItem('yagobi.sh3') || '{}').paperQ }; });
  ok('S8 paper', pa.paid === 300000 && !pa.again && pa.m === 1, JSON.stringify(pa));
  // S9 big: statue + stand → trophy room + mirror
  await E(async () => { const s = YG.shop.__x.shop(); document.querySelector('#ysk-shop [data-shtop="big"]').click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3big="statue"]').click(); await new Promise(r => setTimeout(r, 50)); const o = document.querySelector('#ysk-shop .s3-pick [data-s3pick]:not([data-s3pick=""])'); o.click(); await new Promise(r => setTimeout(r, 50)); document.querySelector('#ysk-shop [data-s3save="statue"]').click(); await new Promise(r => setTimeout(r, 50));
    document.querySelector('#ysk-shop [data-s3big="stand"]').click(); await new Promise(r => setTimeout(r, 50)); const i = document.querySelector('#ysk-shop [data-s3name]'); i.value = '스완 스탠드'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#ysk-shop [data-s3save="stand"]').click(); });
  const m2 = await E(() => JSON.parse(localStorage.getItem('yagobi.sh3') || '{}'));
  ok('S9 big', m2.statue && m2.statue.n && m2.stand === '스완 스탠드', JSON.stringify({ st: m2.statue, sd: m2.stand }));
  // S10 부품 다듬기 Lv2 on the worn season chat frame → class + overlay key
  const lv = await E(() => { const s = YG.shop.__x.shop(), sp0 = s.spent; const bt = document.querySelector('#ysk-shop [data-s3lv="ovchat.s28"]'); if (bt) bt.click(); return { paid: s.spent - sp0, cls: /ysk-lv2-ovchat/.test(document.body.className), key: localStorage.getItem('yagobi.ovparts') }; });
  ok('S10 Lv2', lv.paid === 360000 && lv.cls && /lv2-ovchat/.test(lv.key), JSON.stringify(lv));
  // S11 trophy room shows the corner
  await E(() => { YG.shop.__x.draw && null; document.querySelector('#ysk-shop [data-shclose]').click(); YG.navGo('trophy'); }); await sleep(1800);
  const tr = await E(() => ({ st: !!document.querySelector('.ysh-room .ysh-stat'), pl: !!document.querySelector('.ysh-room .ysh-pl'), css: !!document.getElementById('sh3Css') }));
  ok('S11 trophy room', tr.st && tr.pl && tr.css, JSON.stringify(tr));
  // S12 가계부 lines + wallet never grew from any of this
  const h = await E(() => { const H = YG.shop.hist(); return { n: H.buys.filter(x => /응원가|팬 이벤트|신문|다듬기|동상|응원석|에디션|채팅 창 틀/.test(x.nm)).length }; });
  ok('S12 가계부', h.n >= 4, JSON.stringify(h));
  ok('S13 errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'none');
  rows.forEach(r => console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
