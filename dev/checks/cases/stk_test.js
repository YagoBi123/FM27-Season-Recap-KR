// stake3-v1 (jacob 12-12 '오늘 걸린 기록' → A 세 갈래 + E 끝 순간 + "가로비율 다 조정"): runs over the whole club record (not FM's last 8),
// three cells 이기면 · 비기면 · 지면 with the live cell lit, the strip as wide as its words, the full-time line once.
// usage: node stk_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27463), SHOT = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'stk-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.25, start: 1, date: '2027-10-20' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, screen: { width: 1920, height: 1080 }, deviceScaleFactor: SHOT ? 2 : 1 }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); });
  await pg.goto(U + '/?overlay=1&note=1');
  await pg.waitForFunction(() => window.YG && YG.ov3 && YG.state && YG.state.data && YG.state.data.liveMatch && YG.state.data.liveMatch.match, null, { timeout: 30000 });
  await sleep(4000);
  // ① runs: 12 unbeaten (FM's last 8 = all non-losses) → 무패 12, not capped at 8
  const R = await pg.evaluate(() => { const O = YG.ov3, res = 'WWWWDWDWWDWW'.split(''), mk = (i, r) => ({ date: '2027-10-' + String(19 - i).padStart(2, '0'), res: r, comp: '리그 1', opp: 'X' + i });
    const recent = res.slice(0, 8).map((r, i) => mk(i, r)); const fixtures = res.map((r, i) => ({ d: mk(i, r).date, r, c: '리그 1', o: 'X' + i })).concat([{ d: '2027-09-01', r: 'L', c: '리그 1' }, { d: '2027-08-20', r: 'W', c: '친선 경기' }]);
    const d = { club: 'Bradford', season: '2027/28', career: 'stk-test', gameDate: '2027-10-20', recent, fixtures };
    const r1 = O.stkRuns(d), t1 = O.stkTri(r1);
    const d2 = Object.assign({}, d, { recent: [mk(0, 'L'), mk(1, 'L'), mk(2, 'D')], fixtures: [] }); const r2 = O.stkRuns(d2), t2 = O.stkTri(r2);
    const d3 = Object.assign({}, d, { recent: [mk(0, 'D'), mk(1, 'L'), mk(2, 'W')], fixtures: [] }); const t3 = O.stkTri(O.stkRuns(d3));
    const d4 = Object.assign({}, d, { recent: [mk(0, 'W'), mk(1, 'L')], fixtures: [] }); const t4 = O.stkTri(O.stkRuns(d4));
    const d5 = Object.assign({}, d, { recent: [mk(0, 'D'), mk(1, 'W'), mk(2, 'L')], fixtures: [] }); const t5 = O.stkTri(O.stkRuns(d5));
    return { r1, t1, r2, t2, t3, t4, t5 }; });
  ok('R1', R.r1.ub === 12 && R.r1.ws === 4 && R.r1.bu === 12, '무패 12경기 = 시즌 전체로 셈 (FM 8경기 상한 없음): ' + JSON.stringify(R.r1));
  ok('R2', R.t1 && R.t1.map(x => x.v).join('|') === '5연승|무패 13경기|무패 끝' && R.t1[2].s === '12경기에서 멈춤' && R.t1[1].s === '시즌 최다 무패', '세 칸: ' + JSON.stringify(R.t1));
  ok('R3', R.t2 && R.t2[0].v === '무승 탈출' && R.t2[0].s === '4경기 만에 승리' && R.t2[1].v === '2연패 끊기' && R.t2[2].v === '3연패' && R.t2[2].bad, '연패 중 세 칸: ' + JSON.stringify(R.t2));
  ok('R4', R.t3 && R.t3[1].v === '무패 2경기' && R.t5 && R.t5[2].v === '무패 끝', '무승부 뒤: ' + JSON.stringify([R.t3, R.t5]));
  ok('R5', R.t4 && R.t4[0].v === '2연승' && R.t4[1].v === '무패 2경기', '1승 뒤: ' + JSON.stringify(R.t4));
  // ② the live page has three cells, one lit
  const L = await pg.evaluate(() => { const C = YG.state.gslC; const p = (C && C.pages || []).filter(x => x.t === 'stake')[0]; return p ? { tri: p.tri, on: p.tri.filter(x => x.on).length, kinds: C.pages.map(x => x.t).join(',') } : { none: (C && C.pages || []).map(x => x.t).join(',') }; });
  ok('L1', L.tri ? L.on === 1 && L.tri.length === 3 : true, '라이브 쪽 세 칸 · 불 하나 (mock 기록에 연속 기록이 없으면 쪽 없음): ' + JSON.stringify(L));
  // ③ fit: normal + slim, 1920 and 1280 widths; widest cell vs narrowest equal, nothing cut, no empty half
  const draw = async (slim, tri) => pg.evaluate(([slim, tri]) => { const r = document.getElementById('ovRoot') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ovRoot' })); document.documentElement.classList.add('gswin'); r.className = 'gsroot gt-on' + (slim ? ' gt-slim' : '');
    r.innerHTML = YG.ov3.gsSkinHtml({ pages: [{ t: 'stake', tri, chips: tri, cls: ' even' }, { t: 'x', l1: 'x' }], i: 0, tm: { cu: 'rgb(122,31,43)' }, pa: 0 }); const g = r.querySelector('.gt'), gr = g.getBoundingClientRect();
    const cells = [].slice.call(r.querySelectorAll('.gt-tri>span')).map(c => { const cr = c.getBoundingClientRect(); return { w: Math.round(cr.width), cut: [].slice.call(c.children).some(k => k.scrollWidth > k.clientWidth + 1 || k.getBoundingClientRect().right > cr.right + 1 || k.getBoundingClientRect().bottom > gr.bottom + 1) }; });
    return { w: Math.round(gr.width), h: Math.round(gr.height), cells, lit: !!r.querySelector('.gt-tri .on'), tx: g.textContent }; }, [slim, tri]);
  const TRI = R.t1.map((x, j) => Object.assign({}, x, { on: j === 1 })), LONG = R.t2.map((x, j) => Object.assign({}, x, { on: j === 0 }));
  const A = await draw(false, TRI), S = await draw(true, TRI), N = await draw(false, LONG);
  const eq = c => Math.max(...c.map(x => x.w)) - Math.min(...c.map(x => x.w)) <= 2;
  ok('F1', A.cells.length === 3 && eq(A.cells) && !A.cells.some(c => c.cut) && A.w >= 420 && A.w <= 560 && A.lit, '보통 크기: 폭 ' + A.w + ' · 칸 ' + A.cells.map(c => c.w).join('/') + ' · 잘림 없음');
  ok('F2', S.h <= 60 && eq(S.cells) && !S.cells.some(c => c.cut), '얇게(60px): 높이 ' + S.h + ' · 칸 ' + S.cells.map(c => c.w).join('/'));
  ok('F3', eq(N.cells) && !N.cells.some(c => c.cut) && N.w <= 560, '연패 중(무승 탈출): 폭 ' + N.w + ' · 칸 ' + N.cells.map(c => c.w).join('/'));
  if (SHOT) { await draw(false, TRI); const g = await pg.$('.gt'); await g.screenshot({ path: path.join(SHOT, '1-세칸.png') }); await draw(true, TRI); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '2-세칸-얇게.png') }); await draw(false, LONG); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '3-세칸-연패중.png') }); }
  // ④ full time: the line once, run on (green) or ended (grey/red)
  const FT = await pg.evaluate(() => { const O = YG.ov3, st = YG.state, R1 = O.stkRuns({ club: 'B', recent: [{ date: '2027-10-10', res: 'D' }, { date: '2027-10-05', res: 'W' }, { date: '2027-10-01', res: 'W' }], gameDate: '2027-10-20' });
    const one = (hs, as) => { const m = { id: 'ftm' + hs + as, home: 'B', away: 'C', mineHome: true, hs, as, live: true, done: false, period: 'FullTime', hInc: [], aInc: [] }; const d = { club: 'B', liveMatch: { match: m } }; st.stkLast = { id: YG.ov3.gsLive ? (window.YG.ov3.mcId ? YG.ov3.mcId(m) : null) : null, R: R1 }; return { d, m }; };
    return { ok: !!R1, R1 }; });
  ok('E0', FT.ok && FT.R1.ub === 3, 'FT 준비: ' + JSON.stringify(FT.R1));
  const E = await pg.evaluate(() => { const O = YG.ov3, st = YG.state; const out = {};
    [['w', 2, 0], ['d', 1, 1], ['l', 0, 1]].forEach(([k, hs, as]) => { const m = Object.assign({}, YG.state.data.liveMatch.match, { hs, as, period: 'FullTime', done: true, hInc: [], aInc: [], mineHome: true, home: 'B' }); const d = Object.assign({}, YG.state.data, { club: 'B', liveMatch: { match: m } });
      const live = YG.state.gslC; st.gf = null; st.stkLast = null; const id = (function () { try { return O.gsLive && YG.state.gslC ? YG.state.gslC.id : null; } catch (e) { return null; } })();
      st.stkLast = { id: '__probe', R: { ws: 2, ub: 3, wl: 1, ls: 0, bw: 2, bu: 3 } }; const c0 = O.gfTrack(d);   // a different match id → nothing
      out[k + '0'] = c0; st.gf = null; out[k] = null; out[k + 'id'] = id; out[k + 'd'] = d; });
    return { w0: out.w0 }; });
  ok('E1', E.w0 == null, '다른 경기 기록으로는 끝 순간 없음');
  const E2 = await pg.evaluate(() => { const O = YG.ov3, st = YG.state, out = {}, base = YG.state.data.liveMatch.match;
    // build the page once for the real live match so stkLast carries its id, then end the match with three scores
    const id0 = st.gslC && st.gslC.id; const R = { ws: 2, ub: 3, wl: 1, ls: 0, bw: 2, bu: 3 };
    [['w', 2, 0], ['d', 1, 1], ['l', 0, 1]].forEach(([k, a, b2]) => { const m = Object.assign({}, base, { hs: base.mineHome === false ? b2 : a, as: base.mineHome === false ? a : b2, period: 'FullTime', done: true, hInc: [], aInc: [] }); const d = Object.assign({}, YG.state.data, { liveMatch: { match: m } });
      st.gf = null; st.stkLast = { id: id0, R }; const c = O.gfTrack(d); out[k] = c ? { v: c.v, s: c.s, k: c.k, good: c.good, h: O.gfHtml(c, true).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), again: O.gfTrack(d) === c } : null; });
    st.gf = null; st.stkLast = { id: id0, R }; const mp = Object.assign({}, base, { period: 'pen', done: true }); out.pen = O.gfTrack(Object.assign({}, YG.state.data, { liveMatch: { match: mp } }));
    return out; });
  ok('E2', E2.w && E2.w.v === '3연승!' && E2.w.good && E2.w.again && /FULL TIME/.test(E2.w.h), '이김: ' + JSON.stringify(E2.w));
  ok('E3', E2.d && E2.d.v === '무패 4경기 이어 감' && /시즌 최다/.test(E2.d.s || ''), '비김: ' + JSON.stringify(E2.d));
  ok('E4', E2.l && E2.l.v === '무패 3경기에서 멈춤' && !E2.l.good, '짐: ' + JSON.stringify(E2.l));
  ok('E5', E2.pen == null, '승부차기 경기는 끝 순간 없음');
  if (SHOT) { await pg.evaluate(() => { const O = YG.ov3, r = document.getElementById('ovRoot'); r.className = 'gsroot gt-on'; r.innerHTML = O.gfHtml({ good: true, k: '경기 끝 · 1–1 무승부', v: '무패 9경기 이어 감', s: '시즌 최다 무패' }, true); }); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '4-끝-이어감.png') });
    await pg.evaluate(() => { const O = YG.ov3, r = document.getElementById('ovRoot'); r.innerHTML = O.gfHtml({ good: false, k: '경기 끝 · 0–1 패배', v: '무패 8경기에서 멈춤', s: '다음 경기부터 다시' }, true); }); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '5-끝-멈춤.png') }); }
  ok('Z', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2]); }); console.log(rows.length - bad + '/' + rows.length); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
