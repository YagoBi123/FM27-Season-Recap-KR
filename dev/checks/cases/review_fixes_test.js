// review-fixes (outside review of 5cc8fece, 12-28): money words, contract months, coins that are not lost or paid twice, older saves that change nothing,
// a new club's own stories, days of an injury, the card for one match, words after a match.  usage: node review_fixes_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27891), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'rvfix-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
// functions of app.js that do not reach the page
const app = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8');
const grab = name => { const i = app.indexOf('  function ' + name + '('); if (i < 0) throw new Error(name); let d = 0; for (let k = app.indexOf('{', i); k < app.length; k++) { if (app[k] === '{') d++; else if (app[k] === '}' && !--d) return app.slice(i, k + 1); } };
const F = new Function(['parseMoney', 'valueMid', 'dkMonths'].map(grab).join('\n') + '\nreturn { parseMoney, valueMid, dkMonths };')();
(async () => {
  const M = F.parseMoney, mo = (a, b) => F.dkMonths({ gameDate: a }, b);
  ok(M('1조 2억 원') === 1e12 + 2e8 && M('3천억') === 3e11 && M('5천만 원') === 5e7 && M('1억 2천만') === 1.2e8, 'M1 조, 천억, 천만을 읽어요');
  ok(M('-5억 원') === -5e8 && M('-£11.2M') === -11.2e6 && M('£1M - £2M') === 1e6 && M('무료') === null, 'M2 빼기와 범위');
  ok(F.valueMid('£0', '£2M') === 1e6 && F.valueMid('£0', '£0') === 0 && F.valueMid(null, '£4M') === 4e6 && F.valueMid(null, null) === null, 'M3 0도 값이에요');
  ok(mo('2027-01-01', '2027-07-01') === 6 && mo('2026-12-31', '2027-06-30') <= 6 && mo('2027-01-01', '2027-07-02') > 6 && mo('2027-07-02', '2027-06-30') < 0, 'M4 여섯 달은 달력으로 여섯 달');

  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date: '2028-10-19' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }), errs = [];
  p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1200);
  await p.evaluate(async () => {
    for (const m of ['fanchat', 'track', 'pledge', 'photocard', 'goalbook', 'saga', 'med', 'deckpts', 'ftflow', 'keepsake']) await new Promise(r => YG.loadMod(m, r, r));
    // a career of its own, so what the page does with the open save is not in the way
    window.D = (o, c) => Object.assign(JSON.parse(JSON.stringify(YG.state.data)), { career: c || 'rvfix', liveMatch: null, archive: false, phase: '', seasonComplete: false }, o);
    window.J = (d, k) => JSON.parse(localStorage.getItem(YG.careerKey(d, k)) || 'null'); window.G0 = YG.shop.grant;
  });

  // ── the season's pledges
  const pl = await p.evaluate(() => {
    const S = (pos, played, o) => ({ size: 20, played, remaining: 38 - played, position: pos, goalsFor: 60, goalsAgainst: 30, ...o }), key = d => YG.careerKey(d, 'pledge'), T = YG.pledge, out = {};
    const put = (d, list) => localStorage.setItem(key(d), JSON.stringify({ cur: { season: '2027/28', club: d.club, locked: 1, list }, hist: [] })), one = [{ id: 'pos', diff: 'normal', n: 4, y: 500 }], tick = YG.pledge.tick || YG.mods.pledge.tick;
    let paid = 0; YG.shop.grant = () => 0; let d = D({ season: '2027/28', status: S(0, 38), phase: 'review', seasonComplete: true }, 'pl1'); put(d, one); tick(d); out.wait = J(d, 'pledge').cur && J(d, 'pledge').cur.list.length;
    d = D({ season: '2027/28', status: S(3, 38), phase: 'review', seasonComplete: true }, 'pl1'); tick(d); out.grade = J(d, 'pledge').hist[0].grade; out.owe = J(d, 'pledge').owe;
    YG.shop.grant = n => { paid += n; return n; }; tick(d); tick(d); out.paid = paid; out.left = J(d, 'pledge').owe;
    // an older save: nothing is judged and the pledges come back with their season
    paid = 0; d = D({ season: '2027/28', status: S(3, 20) }, 'pl2'); put(d, one); tick(d); tick(D({ season: '2026/27', status: S(9, 30) }, 'pl2')); out.back = J(d, 'pledge').hist.length + '/' + paid; tick(d); YG.pledge.tick && 0;
    tick(d); out.again = (T.state ? T.state().cur : JSON.parse(localStorage.getItem(key(d))).cur).list.length; YG.shop.grant = G0; return out;
  }).catch(e => ({ e: String(e) }));
  ok(pl.wait === 1, 'P1 마지막 순위를 아직 못 읽었으면 기다려요 ' + JSON.stringify(pl));
  ok(/[SAB]/.test(pl.grade || '') && pl.owe === 500, 'P2 상점이 아직 못 받으면 받을 코인으로 남아요');
  ok(pl.paid === 500 && !pl.left, 'P3 상점이 열리면 한 번만 받아요');
  ok(pl.back === '0/0' && pl.again === 1, 'P4 옛 저장을 열어도 평가하지 않고, 그 시즌으로 돌아오면 공약이 그대로예요');

  // ── the season track
  const tk = await p.evaluate(() => {
    const out = {}, tick = YG.track.tick || YG.mods.track.tick, st = { size: 20, played: 20, remaining: 18, position: 3 }; let paid = [];
    YG.shop.grant = n => { paid.push(n); return n; }; const key = d => YG.careerKey(d, 'track'), cur = (season, stars, got) => ({ season, club: YG.state.data.club, theme: 'gold', stars, got, from: '2027-07-01' });
    let d = D({ season: '2027/28', status: st, recent: [], next: [] }, 'tk1'); localStorage.setItem(key(d), JSON.stringify({ cur: cur('2027/28', 900, { 1: {}, 2: {}, 3: {}, 4: {}, 5: {} }), hist: [], log: [], seen: [], wm: [], codex: 999 }));
    tick(d); const n0 = paid.length, w = D({ season: '2026/27', status: st, recent: [], next: [] }, 'tk1'); tick(w); tick(d); const c = YG.track.state().cur; out.back = c.season + ' ' + c.stars; out.twice = paid.length - n0; out.hist = YG.track.state().hist.filter(h => h.season === '2027/28').length;
    const was = localStorage.getItem(key(d)); tick(D({ season: '2029/30', archive: true, status: st }, 'tk1')); out.arch = localStorage.getItem(key(d)) === was && YG.track.state().cur.season === '2027/28'; YG.shop.grant = G0; return out;
  }).catch(e => ({ e: String(e) }));
  ok(/^2027\/28 9\d\d/.test(tk.back || '') && tk.twice === 0 && tk.hist === 0, 'T1 옛 저장을 열었다 돌아와도 시즌 트랙이 이어지고 두 번 받지 않아요 ' + JSON.stringify(tk));
  ok(tk.arch, 'T2 지난 기록을 볼 때는 아무것도 바꾸지 않아요');

  // ── goal photos of a later day stay when an older save is open
  const pc = await p.evaluate(() => {
    const d = D({ gameDate: '2028-04-20' }, 'pc1'), c = d.club, C = (n, dd, o, cl) => ({ n, d: dd, o, H: 1, s: '1 : 0', t: '10', w: 'A', l: '결승골', z: 6, sea: d.season, cl });
    YG.saveJson(YG.careerKey(d, 'gcard'), [C('a.jpg', '2028-04-12', '가', c), C('b.jpg', '2028-05-03', '나', c), C('c.jpg', '2028-04-15', '다', '옛 구단')]);
    YG.saveJson(YG.careerKey(d, 'gshot'), [{ n: 'a.jpg', d: '2028-04-12', side: 'h', t: '10', hs: 1, as: 0, h: c, a: '가' }]); YG.saveJson(YG.careerKey(d, 'matches'), { list: [{ id: 'm1', date: '2028-04-12', home: c, away: '가', hs: 1, as: 0, mineHome: true, comp: '리그', season: d.season, ev: [{ t: 10, k: 'goal', home: true, who: 'A' }] }] });
    YG.saveJson(YG.careerKey(d, 'gpuz'), { [c + '|' + d.season]: { e: [['A', 1, 9]], g: 30, at: '2028-06-01' } });
    const show = YG.mods.photocard.cards(d).map(x => x.n).join(); YG.mods.photocard.puzzle(d, d.season); return { show, keep: J(d, 'gcard').map(x => x.n).sort().join(), g: J(d, 'gpuz')[c + '|' + d.season].g };
  }).catch(e => ({ e: String(e) }));
  ok(pc.show === 'a.jpg' && pc.keep === 'a.jpg,b.jpg,c.jpg' && pc.g === 30, 'C1 옛 저장은 보기만 해요, 뒤의 사진과 퍼즐은 그대로 ' + JSON.stringify(pc));

  // ── stories, injuries, today's card, words
  const w = await p.evaluate(() => {
    const out = {}, A = YG.mods.saga._; const s = A.say({ t: 'opp', o: '울산', n: 3, d: 0 }, YG.state.data).biseo; out.cup = s; out.dry = A.say({ t: 'dry', p: 'A B', n: 3, r: 6 }, YG.state.data).biseo;
    const d = D({ gameDate: '2028-04-20' }, 'sg1'); YG.saveJson(YG.careerKey(d, 'saga'), { g: '', on: [], cnt: {}, end: [{ s: '2027/28', t: '옛', c: '옛 구단' }, { s: '2027/28', t: '우리', c: YG.cleanName(d.club) }, { s: '2027/28', t: '이전' }] });
    out.end = YG.mods.saga.season(d, '2027/28').map(x => x.t).join(); return out;
  }).catch(e => ({ e: String(e) }));
  ok(/연패를 끊을/.test(w.cup || '') && !/승점/.test(w.cup) && /한 골이면/.test(w.dry || ''), 'S1 컵에서도 맞는 말 ' + JSON.stringify(w)); ok(w.end === '우리,이전', 'S2 새 구단에는 그 구단의 이야기만');
  const src = fs.readFileSync(path.join(LIVE, 'mod-med.js'), 'utf8'), i0 = src.indexOf('  function durDays'), dur = new Function(src.slice(i0, src.indexOf('  function len(')) + 'return durDays;')();
  ok(dur('21 days') === 21 && dur('11 days') === 11 && dur('1 day') === 1 && dur('1주 3일') === 10 && dur('2~3주') === 21 && dur('3개월') === 90 && dur('며칠') === 4 && dur('1 month 2 weeks') === 44, 'I1 부상 기간 ' + ['21 days', '1주 3일', '2~3주', '1 month 2 weeks'].map(dur));
  const dk = await p.evaluate(() => {
    const d = D({ gameDate: '2028-10-20', next: [{ date: '2028-10-21', opp: '친선팀', comp: '친선 경기' }, { date: '2028-10-23', opp: '나', comp: '리그' }] }, 'dk1'), k = YG.careerKey(d, 'deckpts'), P = YG.mods.deckpts, g = (id, date, opp) => ({ id, date, opp, res: 'W', gf: 1, ga: 0, home: true, comp: '리그', ps: [{ n: 'A', g: 1, a: 0, r: 7, m: 90 }] }), B = { slots: [{ c: { n: 'A' } }], grpOf: () => 'F' };
    const st = () => J(d, 'deckpts'), base = { total: 0, games: [], log: [], star: { n: 'A', gd: '2028-10-20', nd: '2028-10-23', no: '나', club: d.club } }; localStorage.setItem(k, JSON.stringify(base));
    P.score(d, g('x1', '2028-10-20', '가'), B); const a = st(); P.score(d, g('x2', '2028-10-23', '나'), B); const b = st(); return { first: !!(a && a.star), one: a && a.games[0].pts, two: b && b.games[0].pts, gone: b && !b.star };
  }).catch(e => ({ e: String(e) }));
  ok(dk.first && dk.gone && dk.two === dk.one * 2, 'D1 오늘의 카드는 고른 경기에서만 두 배 ' + JSON.stringify(dk));

  // ── coins and keepsakes
  const ks = await p.evaluate(async () => {
    const o = YG.state.data, d = YG.state.data = D({ season: '2027/28', status: { size: 20, played: 36, remaining: 2 } }, 'ks1'), X3 = YG.shop.__x3, sp = X3.spend, sv = YG.saveJson, out = {}, el = document.createElement('div'); document.body.appendChild(el);
    const draw = () => { el.innerHTML = YG.mods.keepsake.award(d, { redraw: draw }); }, press = async q => { const x = el.querySelector(q); if (x) x.click(); await new Promise(r => setTimeout(r, 60)); }, n = () => ((J(d, 'keepsake') || {}).awards || []).length;
    const go = async () => { draw(); await press('[data-ksaw-n]'); await press('[data-ksaw-t]'); await press('[data-ksaw-go]'); await press('[data-ksaw-go]'); await new Promise(r => setTimeout(r, 250)); }; let spent = 0;
    X3.spend = () => { spent++; return true; }; YG.saveJson = () => false; await go(); out.noSave = spent + '/' + n(); YG.saveJson = sv;
    X3.spend = () => false; await go(); out.poor = n(); X3.spend = () => { spent++; return true; }; await go(); out.fine = spent + '/' + n();
    d.season = '2028/29'; d.archive = true; await go(); out.arch = spent + '/' + n(); X3.spend = sp; YG.state.data = o; el.remove(); return out;
  }).catch(e => ({ e: String(e) }));
  ok(ks.noSave === '0/0' && ks.poor === 0 && ks.fine === '1/1' && ks.arch === '1/1', 'K1 저장이 안 되면 코인을 쓰지 않고, 코인이 모자라면 기념품이 안 남아요 ' + JSON.stringify(ks));

  // ── a key press under an open window does not change the room
  const kd = await p.evaluate(async () => { const v = YG.state.view, o = document.createElement('div'); o.className = 'rr-ov'; document.body.appendChild(o); document.dispatchEvent(new KeyboardEvent('keydown', { key: '3', bubbles: true })); await new Promise(r => setTimeout(r, 300)); const a = YG.state.view; o.remove(); return [v, a]; });
  ok(kd[0] === kd[1], 'R1 라운드 리뷰 위에서 숫자를 눌러도 뒤의 방은 그대로 ' + kd.join());
  // ── one career played on under another save name (PC 12-28)
  const app = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8'), i1 = app.indexOf('  function careerEnd('), code = app.slice(i1, app.indexOf('  function mcTick(d) {', i1));
  const sa = await p.evaluate(code => {
    const st = {}, moved = [], ls = {}, key = (d, w) => 'yagobi.' + w + '.' + d.career, G = { YG: { mods: { goalclip: { adopt: (...a) => moved.push(a) } } } };
    const M = new Function('state', 'careerKey', 'mcId', 'diagNote', 'window', 'cleanName', 'loadJson', 'saveJson', 'localStorage', code + '; return { saveAsLive, shotAdopt };')(st, key, m => [m.date, m.home, m.away].join('|'), () => { }, G, x => x, (k, or) => k in ls ? JSON.parse(ls[k]) : or, (k, v) => { ls[k] = JSON.stringify(v); return true; }, ls);
    const S9 = '|2026-07-01', L = { id: '2026-09-13|맨유|맨시티', gcRun: 'r1', pts: [{ t: 90, hs: 1, as: 2 }], ev: [{ t: 37, k: 'goal', home: true, sc: '1-1' }] }, fm = { date: '2026-09-13', home: '맨유', away: '맨시티', hs: 1, as: 2 }, d = o => Object.assign({ career: '새' + S9, club: '맨시티' }, o), k = 'yagobi.matches.새' + S9, out = {};
    const go = (o, was, list) => { st.mcMoved = null; st.mcLiveMem = { k: 'yagobi.matches.' + (was || '옛' + S9), L }; return M.saveAsLive(d(o), { list: list || [] }, 'yagobi.matches.' + d(o).career); };
    out.wait = go({}) === null; st.mcLiveMem = { k, L: null }; const r = M.saveAsLive(d({ lastMatch: fm }), { list: [] }, k); out.late = !!r && r.ev[0].t === 37 && r !== L; out.clip = moved.length === 1 && moved[0][0] === 'yagobi..옛' + S9 && moved[0][1] === 'yagobi..새' + S9;
    out.other = go({ lastMatch: fm }, '옛|2025-07-01') === null; out.score = go({ lastMatch: { ...fm, as: 3 } }) === null; out.have = go({ lastMatch: fm }, '', [{ id: L.id, pts: [1] }]) === null;
    out.live = !!go({ liveMatch: { match: { ...fm, live: true, gcRun: 'r1' } } }); out.rerun = go({ liveMatch: { match: { ...fm, live: true, gcRun: 'r2' } } }) === null;
    const P = (n, day, t, hs, as) => ({ n, d: day, side: 'a', t, hs, as, h: '맨유', a: '맨시티', r: 'r1' }); ls['yagobi.gshot.옛' + S9] = JSON.stringify([P('a', '2026-09-13', '12:10', 0, 1), P('b', '2026-09-13', '70:00', 1, 3), P('c', '2026-10-01', '9', 0, 1)]); ls['yagobi.gshot.남|2020-07-01'] = JSON.stringify([P('z', '2026-09-13', '12', 0, 1)]);
    M.shotAdopt(d({}), [{ id: L.id, ...fm, ev: [] }]); out.pics = JSON.parse(ls['yagobi.gshot.새' + S9]).map(x => x.n).join(); out.kept = JSON.parse(ls['yagobi.gshot.옛' + S9]).length; return out;
  }, code).catch(e => ({ e: String(e) }));
  ok(sa.wait && sa.late && sa.clip && sa.live, 'V1 새 이름으로 저장하고 치른 경기의 기록이 새 이름으로 와요 ' + JSON.stringify(sa));
  ok(sa.other && sa.score && sa.have && sa.rerun, 'V2 다른 커리어, 다른 점수, 이미 있는 기록에는 손대지 않아요');
  ok(sa.pics === 'a' && sa.kept === 3, 'V3 골 사진은 그 경기 점수에 맞는 것만 이어받고 옛 목록은 그대로');
  const pb = await p.evaluate(async () => {
    await new Promise(r => YG.loadMod('phone', r, r)); const o = document.createElement('div'); o.id = 'ofPhone'; o.innerHTML = '<div data-cc></div>'; if (document.getElementById('ofPhone')) document.getElementById('ofPhone').remove(); document.body.appendChild(o);
    const has = () => { const s = o.querySelector('.cc-in button[type=submit]'); return !!s && !!s.querySelector('svg') && !/보내/.test(s.textContent) && s.getAttribute('aria-label') === '보내기'; }; YG.coachChat(o.firstChild); const a = has(); window.__coachChat(); const b = has(); YG.coachChat(o.firstChild, '', ''); const c = has(); o.remove(); return [a, b, c].join();
  }).catch(e => String(e));
  ok(pb === 'true,true,true', 'V4 휴대폰 비서 대화는 누가 다시 열어도 화살표 단추 ' + pb);
  const nd = await p.evaluate(async () => {
    for (const m of ['mdposter', 'goalbook']) await new Promise(r => YG.loadMod(m, r, r)); const c = YG.state.data.club, d = D({ gameDate: '2026-09-13', next: [{ date: '2026-09-13', opp: '맨유', home: false }] }, 'ah1'), P = (n, day) => ({ n, d: day, side: 'a', t: '47', hs: 0, as: 1, h: '맨유', a: c, w: 'A' });
    YG.saveJson(YG.careerKey(d, 'gshot'), [P('old', '2026-09-01'), P('today', '2026-09-13')]); const L = x => YG.mods.goalbook.photos(x).map(y => y.n).sort().join(); const a = L(d), b = L({ ...d, next: [] }), was = YG.state.mcSeenLive; YG.state.mcSeenLive = { id: '2026-09-13|맨유|' + c, at: Date.now() }; const e = L(d); YG.state.mcSeenLive = was; return [a, b, e].join('/');
  }).catch(e => String(e));
  ok(nd === 'old/old,today/old,today', 'N1 아직 안 치른 오늘 경기의 골 사진은 숨기고, 치른 뒤에는 보여요 ' + nd);
  const mp = fs.readFileSync(path.join(LIVE, 'mod-mdposter.js'), 'utf8'), i5 = mp.indexOf('  function nextSide('), side = new Function('sh', 'esc', mp.slice(i5, mp.indexOf('\n  }', i5) + 4) + 'return nextSide;')(() => '', x => x), up = [{ d: '2026-09-16', o: '왓퍼드' }, { d: '2026-09-20', o: '선덜랜드', h: 1 }];
  const s1 = side({ gameDate: '2026-09-13', next: [] }, { up }), s2 = side({ gameDate: '2026-09-16', next: [] }, { up }); ok(!/오늘/.test(s1) && /09\.16/.test(s1) && /오늘/.test(s2), 'N2 다음 일정의 첫 줄은 오늘일 때만 오늘');
  ok(!errs.length, 'E1 오류 없음 ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill(); console.log((pass === n ? 'PASS ' : 'FAIL ') + pass + '/' + n); process.exitCode = pass === n ? 0 : 1;
})().catch(e => { console.log('FAIL ' + e.stack); process.exit(1); });
