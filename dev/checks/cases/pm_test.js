// pp-merge-v1 (jacob 12-13 20:53 KST 'A b 둘다조아'): the info board rides in the 선수 기록 판's window
// A 판 위 카드 (default) · B 판 머리 한 줄 · 따로 두기; the top window drops the board while merged; 👁 window has 모양 + 정보 카드 rows
// usage: node pm_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27471), SHOT = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.25, start: 1, date: '2027-10-20', others: 1, more: 1, bench: 1 }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 700, height: 900 }, screen: { width: 1920, height: 1080 } });
    const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); localStorage.setItem('yagobi.ovmerge', 'card'); });
    await pg.goto(U + '/?overlay=1&pp=1');
    await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch && YG.state.data.liveMatch.match, null, { timeout: 30000 });
    const look = async () => { await pg.waitForTimeout(2600); return pg.evaluate(() => { const r = document.getElementById('ovRoot'), i = r && r.querySelector('.pp-info'), c = i && i.firstElementChild, hd = r && r.querySelector('.pp-hd'), rb = r ? r.getBoundingClientRect() : {}, ib = i ? i.getBoundingClientRect() : {}, hb = hd ? hd.getBoundingClientRect() : {};
      return { cls: r ? r.className : '', info: !!i, kind: c ? c.className : '', w: Math.round(rb.width || 0), h: Math.round(rb.height || 0), ih: Math.round(ib.height || 0), iw: Math.round(ib.width || 0), above: i && hd ? ib.bottom <= hb.top + 1 : null, tx: i ? i.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : '' }; }); };
    await pg.waitForTimeout(14000);   // clock ~60′, pages filled
    const A = await look(); if (SHOT) await pg.locator('#ovRoot').screenshot({ path: path.join(SHOT, 'A-판위카드.png') });
    ok('A1', A.info && /gt2/.test(A.kind) && A.above && A.ih >= 108 && A.ih <= 116, 'A 판 위 카드: 판 위 카드 (' + A.iw + '×' + A.ih + ') ' + A.tx);
    ok('A2', A.iw >= 398 && Math.abs(A.iw - (A.w - 5)) <= 2, 'A 카드가 판 폭에 꽉 (판 ' + A.w + ' · 카드 ' + A.iw + ')');
    await pg.evaluate(() => localStorage.setItem('yagobi.ovmerge', 'line')); const B = await look(); if (SHOT) await pg.locator('#ovRoot').screenshot({ path: path.join(SHOT, 'B-판머리한줄.png') });
    ok('B1', B.info && /g2l/.test(B.kind) && B.above && B.ih >= 33 && B.ih <= 36, 'B 한 줄 (' + B.iw + '×' + B.ih + ') ' + B.tx);
    ok('B2', B.ih < A.ih - 70, 'B 정보 칸이 A보다 낮음 (' + A.ih + ' → ' + B.ih + ')');
    await pg.evaluate(() => localStorage.setItem('yagobi.ovmerge', 'off')); const O = await look();
    ok('O1', !O.info && !/pp-mg/.test(O.cls), '따로 두기: 판에 정보 없음');
    // the top window's board steps aside only when merged + panel on + the panel's window answered
    const N = await pg.evaluate(() => { const r = [], f = () => YG.ov3.ppMergeOn(), c0 = localStorage.getItem('yagobi.overlay'); localStorage.setItem('yagobi.pph', JSON.stringify({ h: 300, dpr: 1, at: Date.now() }));
      localStorage.setItem('yagobi.ovmerge', 'card'); r.push(f()); localStorage.setItem('yagobi.ovmerge', 'line'); r.push(f()); localStorage.removeItem('yagobi.ovmerge'); r.push(f()); localStorage.setItem('yagobi.ovmerge', 'card');
      const c = JSON.parse(c0 || '{}'); c.pp = false; localStorage.setItem('yagobi.overlay', JSON.stringify(c)); r.push(f()); localStorage.setItem('yagobi.overlay', c0);
      localStorage.setItem('yagobi.pph', JSON.stringify({ h: 300, dpr: 1, at: Date.now() - 700000 })); r.push(f()); return r; });
    ok('N1', N.join(',') === 'true,true,false,false,false', '위쪽 창은 합칠 때만 쉼 (카드·한 줄·따로·판 끔·옛 exe): ' + N.join(','));
    // 👁 window rows: same keys
    const K = await pg.evaluate(() => { const r = []; YG.ovck.opt('pplook', 'b'); r.push(JSON.parse(localStorage.getItem('yagobi.pp') || '{}').look, YG.ovck.cur('pplook')); YG.ovck.opt('pplook', 'a'); r.push(YG.ovck.cur('pplook'));
      YG.ovck.opt('ppmg', 'line'); r.push(localStorage.getItem('yagobi.ovmerge'), YG.ovck.cur('ppmg')); YG.ovck.opt('ppmg', 'card'); r.push(YG.ovck.cur('ppmg')); return r; });
    ok('K1', K.join(',') === 'b,b,a,line,line,card', '👁 설정 모양 · 정보 카드 = 같은 키: ' + K.join(','));
    ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' | '));
  } catch (e) { rows.push(['X', false, String(e).slice(0, 200)]); }
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? 'OK  ' : 'FAIL') + ' ' + r[0] + ' ' + r[2]); }); console.log(bad ? 'FAILED ' + bad : 'OK ' + rows.length); process.exit(bad ? 1 : 0);
})();
