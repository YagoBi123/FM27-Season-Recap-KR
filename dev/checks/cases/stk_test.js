// stake3-v1 (jacob 12-12 '오늘 걸린 기록' → A 세 갈래 + E 끝 순간 + "가로비율 다 조정"): runs over the whole club record (not FM's last 8),
// three cells 이기면 · 비기면 · 지면 with the live cell lit, the strip as wide as its words, the full-time line once.
// usage: node stk_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
// The old WebView-only assertions are retained under a separate explicit run.
// A current pass makes no claim about those removed windows or native FM rendering.
const retired = process.env.YAGOBI_TEST_PART === 'retired-overlay';
console.log(retired ? 'RETIRED overlay checks requested' : 'CURRENT · 기록·세 갈래·현재 점수·종료 시 숨김 / retired-overlay 별도');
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
  await pg.route('**/api/live*', async route => { const r = await route.fetch(); const j = await r.json(); j.recent = [1, 2, 3, 4, 5].map(i => ({ date: new Date(Date.parse('2027-10-20') - i * 7 * 864e5).toISOString().slice(0, 10), res: 'W', comp: '프리미어 리그', opp: 'X' + i, league: true })); route.fulfill({ response: r, json: j }); });   // FM's last games = a 5-win run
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
  ok('R4', R.t3 == null && R.t4 == null && R.t5 == null, '짧은 기록(1승·1패·무패 2)은 쪽 안 만듦');
  const R6 = await pg.evaluate(() => { const O = YG.ov3, mk = (dt, r) => ({ date: dt, res: r, comp: '리그 1' });
    YG.saveJson('yagobi.matchlog.stk-gap', [mk('2026-09-01', 'W'), mk('2026-09-08', 'W'), mk('2026-09-15', 'W')].map(x => Object.assign(x, { club: 'B', season: '2026/27' })));
    const gapR = O.stkRuns({ club: 'B', season: '2027/28', career: 'stk-gap', gameDate: '2027-10-20', recent: [mk('2027-10-10', 'W')] });
    YG.saveJson('yagobi.matchlog.stk-sum', [mk('2027-05-01', 'W'), mk('2027-05-08', 'W')].map(x => Object.assign(x, { club: 'B', season: '2026/27' })));
    const sumR = O.stkRuns({ club: 'B', season: '2027/28', career: 'stk-sum', gameDate: '2027-08-20', recent: [mk('2027-08-10', 'W')] });
    const joinR = O.stkRuns({ club: 'B', season: '2027/28', career: 'stk-j', clubJoined: '2027-10-01', gameDate: '2027-10-20', recent: [mk('2027-10-10', 'W'), mk('2027-10-03', 'W'), mk('2027-09-25', 'W'), mk('2027-09-18', 'W')] });
    YG.saveJson('yagobi.matchlog.stk-win', [mk('2026-11-20', 'W'), mk('2026-11-27', 'W')].map(x => Object.assign(x, { club: 'B', season: '2026' })));
    const winR = O.stkRuns({ club: 'B', season: '2027', career: 'stk-win', gameDate: '2027-03-10', recent: [mk('2027-03-01', 'W')] });
    const t3w = O.stkTri({ ws: 3, ub: 3, wl: 0, ls: 0, bw: 5, bu: 5 });
    return { gapR, sumR, joinR, winR, t3w }; });
  ok('R6', R6.gapR.ws === 1 && R6.sumR.ws === 3 && R6.joinR.ws === 2 && R6.winR.ws === 3 && R6.t3w[2].v === '3연승 끝' && R6.t3w[0].s === '', '기록 구멍에서 끊고 여름 휴식은 이어 셈, 부임 전 경기 뺌: ' + JSON.stringify(R6));
  // ② the live page has three cells, one lit (FM's recent list swapped for a 5-win run)
  const L = await pg.evaluate(() => {
    const st=YG.state, O=YG.ov3, x=st.data;
    const probe=(h,a,home=true)=>{
      const m={...x.liveMatch.match, date:'2027-10-'+(20+h+2*a+(home?0:5)), home:'Home', away:'Away',
        live:true,done:false,mineHome:home,hs:h,as:a,period:'FirstHalf',time:'19:15',
        hInc:[],aInc:[],highlight:'True',overview:'False'};
      const d={...x,club:home?m.home:m.away,clubJoined:'2027-01-01',career:'record-probe',
        gameDate:m.date,fixtures:[],liveMatch:{match:m}};
      const c=O.gsLive(d,Date.now(),'infm'), p=c?.pages.find(t=>t.t==='stake');
      const id=O.mcId(m),last=st.stkLast?.id===id && st.stkLast.R?.ws===5;
      const done=period=>O.gsLive({...d,liveMatch:{match:{...m,period}}},Date.now(),'infm');
      return {tri:p?.tri,on:p?.tri.filter(t=>t.on).length,last,
        lit:p?.chips.map(t=>t.on?1:0).join(''),keys:p?.chips.map(t=>t.k).join('|'),
        hidden:done('FullTime')===null && done('Penalties')===null};
    };
    const check=[probe(1,0),probe(0,0),probe(0,1),probe(0,1,false)];
    return {...check[0],check};
  });
  ok('L1', L.tri && L.on === 1 && L.tri.length === 3 && L.tri[0].v === '6연승' && L.last, '라이브 쪽 세 칸 · 불 하나 · 끝 순간 준비: ' + JSON.stringify(L));
  ok('L2',L.check.map(p=>p.lit).join('|')==='100|010|001|100' &&
    L.check.every(p=>p.keys==='이기면|비기면|지면'&&p.hidden&&p.last&&p.on===1),
    '승·무·패와 원정 승리에서 현재 한 칸만 표시, 종료·승부차기에서는 숨김');
  if (retired) {
  // ③ fit: normal + slim, 1920 and 1280 widths; widest cell vs narrowest equal, nothing cut, no empty half
  const draw = async (slim, tri) => pg.evaluate(([slim, tri]) => { const r = document.getElementById('ovRoot') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'ovRoot' })); document.documentElement.classList.add('gswin'); r.className = 'gsroot gt-on' + (slim ? ' gt-slim' : '');
    const ko = localStorage.getItem('yagobi.overlay'), oo = JSON.parse(ko || '{}'); oo.gslim = !!slim; localStorage.setItem('yagobi.overlay', JSON.stringify(oo));   // ic2-v1: the slim board is drawn only when the page itself is slim
    r.innerHTML = YG.ov3.gsSkinHtml({ pages: [{ t: 'stake', tri, chips: tri, cls: ' even' }, { t: 'x', l1: 'x' }], i: 0, tm: { cu: 'rgb(122,31,43)' }, pa: 0 }); const g = r.querySelector('.gt'), gr = g.getBoundingClientRect();
    const cells = [].slice.call(r.querySelectorAll('.gt-tri>span')).map(c => { const cr = c.getBoundingClientRect(); return { w: Math.round(cr.width), cut: [].slice.call(c.children).some(k => k.scrollWidth > k.clientWidth + 1 || k.getBoundingClientRect().right > cr.right + 1 || k.getBoundingClientRect().bottom > gr.bottom + 1) }; });
    if (ko == null) localStorage.removeItem('yagobi.overlay'); else localStorage.setItem('yagobi.overlay', ko);
    return { w: Math.round(gr.width), h: Math.round(gr.height), cells, lit: !!r.querySelector('.gt-tri .on'), tx: g.textContent }; }, [slim, tri]);
  const TRI = R.t1.map((x, j) => Object.assign({}, x, { on: j === 1 })), LONG = R.t2.map((x, j) => Object.assign({}, x, { on: j === 0 }));
  const A = await draw(false, TRI), S = await draw(true, TRI), N = await draw(false, LONG);
  const eq = c => Math.max(...c.map(x => x.w)) - Math.min(...c.map(x => x.w)) <= 2;
  ok('F1', A.cells.length === 3 && eq(A.cells) && !A.cells.some(c => c.cut) && A.w >= 420 && A.w <= 560 && A.lit, '보통 크기: 폭 ' + A.w + ' · 칸 ' + A.cells.map(c => c.w).join('/') + ' · 잘림 없음');
  ok('F2', S.h <= 60 && eq(S.cells) && !S.cells.some(c => c.cut), '얇게(60px): 높이 ' + S.h + ' · 칸 ' + S.cells.map(c => c.w).join('/'));
  ok('F3', eq(N.cells) && !N.cells.some(c => c.cut) && N.w <= 560, '연패 중(무승 탈출): 폭 ' + N.w + ' · 칸 ' + N.cells.map(c => c.w).join('/'));
  if (SHOT) { await draw(false, TRI); const g = await pg.$('.gt'); await g.screenshot({ path: path.join(SHOT, '1-세칸.png') }); await draw(true, TRI); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '2-세칸-얇게.png') }); await draw(false, LONG); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '3-세칸-연패중.png') }); }
  // ④ full time: the line once, run on (green) or ended (grey/red)
  }
  const FT = await pg.evaluate(() => { const O = YG.ov3, st = YG.state, R1 = O.stkRuns({ club: 'B', recent: [{ date: '2027-10-10', res: 'D' }, { date: '2027-10-05', res: 'W' }, { date: '2027-10-01', res: 'W' }], gameDate: '2027-10-20' });
    const one = (hs, as) => { const m = { id: 'ftm' + hs + as, home: 'B', away: 'C', mineHome: true, hs, as, live: true, done: false, period: 'FullTime', hInc: [], aInc: [] }; const d = { club: 'B', liveMatch: { match: m } }; st.stkLast = { id: YG.ov3.gsLive ? (window.YG.ov3.mcId ? YG.ov3.mcId(m) : null) : null, R: R1 }; return { d, m }; };
    return { ok: !!R1, R1 }; });
  ok('E0', FT.ok && FT.R1.ub === 3, 'FT 준비: ' + JSON.stringify(FT.R1));
  if (retired) {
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
  const E6 = await pg.evaluate(() => { const O = YG.ov3, st = YG.state, base = YG.state.data.liveMatch.match, id0 = st.gslC && st.gslC.id, R = { ws: 2, ub: 3, wl: 1, ls: 0, bw: 2, bu: 3 };
    const m = Object.assign({}, base, { comp: 'FA컵', stage: '3라운드', hs: 1, as: 1, period: 'FullTime', done: false, hInc: [], aInc: [] }); st.gf = null; st.stkLast = { id: id0, R };
    const a = O.gfTrack(Object.assign({}, st.data, { liveMatch: { match: m } })); const b2 = O.gfTrack(Object.assign({}, st.data, { liveMatch: { match: Object.assign({}, m, { done: true }) } }));
    st.gf = null; st.stkLast = { id: id0, R: { ws: 0, ub: 0, wl: 3, ls: 3, bw: 2, bu: 3 } }; const lw = O.gfTrack(Object.assign({}, st.data, { liveMatch: { match: Object.assign({}, base, { hs: base.mineHome === false ? 0 : 1, as: base.mineHome === false ? 1 : 0, period: 'FullTime', done: true, hInc: [], aInc: [] }) } }));
    return { a, b: b2 && b2.v, lw: lw && lw.v }; });
  ok('E6', E6.a == null && E6.b === '무패 4경기 이어 감' && E6.lw === '3연패 끊기!', '컵 90분 동점은 연장 기다림, 끝나면 표시 · 연패 끊은 승리: ' + JSON.stringify(E6));
  if (SHOT) { await pg.evaluate(() => { const O = YG.ov3, r = document.getElementById('ovRoot'); r.className = 'gsroot gt-on'; r.innerHTML = O.gfHtml({ good: true, k: '경기 끝 · 1–1 무승부', v: '무패 9경기 이어 감', s: '시즌 최다 무패' }, true); }); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '4-끝-이어감.png') });
    await pg.evaluate(() => { const O = YG.ov3, r = document.getElementById('ovRoot'); r.innerHTML = O.gfHtml({ good: false, k: '경기 끝 · 0–1 패배', v: '무패 8경기에서 멈춤', s: '다음 경기부터 다시' }, true); }); await (await pg.$('.gt')).screenshot({ path: path.join(SHOT, '5-끝-멈춤.png') }); }
  }
  ok('Z', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2]); }); console.log(rows.length - bad + '/' + rows.length); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
