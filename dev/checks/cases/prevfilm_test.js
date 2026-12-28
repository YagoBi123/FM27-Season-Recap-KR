// prevfilm-v1 (지난 줄거리): five photo scenes, only from the button of the 14-day sheet; every line comes from the records.
// usage: node prevfilm_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27499), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'pvf-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date: '2028-10-19' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  const ready = () => p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 });
  await p.goto(U + '/'); await ready(); await sleep(500);
  const away = days => p.evaluate(n => { const k = YG_COH().careerKey(YG.state.data, 'seen'); YG_COH().saveJson(k, { t: Date.now() - n * 864e5 - 6e4, gd: '2028-10-10' }); }, days);
  await away(31); await p.goto(U + '/?back=1'); await p.waitForSelector('[data-yd=tale]', { timeout: 60000 }); await sleep(1500);
  ok(!(await p.$('.pvf')), 'P1 저절로 틀지 않아요');
  const reqs = []; p.on('request', q => { if (/np-|prevfilm/.test(q.url())) reqs.push(q.url().split('/').pop()); });
  await p.click('[data-yd=tale]'); await p.waitForSelector('.pvf'); const S = await p.evaluate(() => YG.mods.prevfilm._.scenes(YG.state.data)); ok(S.length >= 4 && S.length <= 5 && new Set(S.map(x => x.p)).size === S.length, 'P2 누르면 장면이 나오고 사진이 겹치지 않아요: ' + S.length);
  const on = () => p.evaluate(() => [...document.querySelectorAll('.pvf section')].findIndex(x => x.classList.contains('on'))); ok(await on() === 0, 'P3 첫 장면부터');
  await sleep(6400); ok(await on() === 1, 'P4 6초 뒤 다음 장면'); await p.mouse.click(800, 450); ok(await on() === 2, 'P5 누르면 바로 다음'); await p.keyboard.press('ArrowLeft'); ok(await on() === 1, 'P6 왼쪽 글쇠로 앞 장면');
  for (let i = 0; i < 6; i++) await p.keyboard.press('ArrowRight'); await sleep(6600); ok(await on() === S.length - 1 && await p.isVisible('.pvf-go') && !(await p.isVisible('.pvf-x')), 'P7 마지막 장면은 단추를 누를 때까지 멈춰요');
  await p.click('.pvf-go'); ok(!(await p.$('.pvf')) && !(await p.isVisible('[data-yd=tale]')), 'P8 이어서 하기를 누르면 홈'); ok(reqs.filter(x => /^np-/.test(x)).every(x => /^np-(net|stad|glove|spot|rain|day|bench|boots|scarf|tunnel|board)\.webp$/.test(x)), 'P9 있던 사진만 써요');
  // what the scenes say, for other seasons
  const T = await p.evaluate(() => {
    const F = YG.mods.prevfilm._, o = {}, day = i => new Date(Date.UTC(2031, 0, 4 + i * 7)).toISOString().slice(0, 10);
    const G = (rs, x) => rs.split('').map((r, i) => Object.assign({ date: day(i), opp: ['가시', '나루', '다솔', '라온'][i % 4], res: r, home: i % 2 === 0, gf: r === 'W' ? 2 : r === 'D' ? 1 : 0, ga: r === 'L' ? 1 : r === 'D' ? 1 : 0, comp: '리그', lg: true }, (x || {})[i])).reverse();
    const f = (rs, x) => { const r = F.flow(G(rs, x)); return r ? r.a + ' ' + r.b : ''; };
    o.flow = [f('LWDWW'), f('DWWW'), f('WLLL'), f('WDLD'), f('LW'), f('W'), f('WWW'), f('DWWW', { 0: { penLoss: true } })];
    const T = (me, dn) => Array.from({ length: 20 }, (_, i) => ({ pos: i + 1, team: 't' + i, mine: i + 1 === me, points: 80 - 3 * i, played: 30, zone: i + 1 >= 18 && dn ? 'down' : '' })), pl = m => { const r = F.place({ division: '리그', table: T(m, 1), status: { remaining: 8 } }); return r.a + ' ' + r.b; }; o.place = [pl(1), pl(3), pl(16), pl(19)];
    const d = { club: '우리', gameDate: day(9), squad: [{ name: 'Al Fox', goals: 9, apps: 20, assists: 2 }], table: [] }, L = G('WWWWWWWWWW'); const mo = (dd, LL) => { const r = F.moment(Object.assign({}, d, dd), LL); return r.a + ' ' + r.b + ' ' + r.s; };
    const cup = (x, st) => { const g = Object.assign({}, L[2], { comp: 'FA 컵', lg: false }, x), M = L.slice(); M[2] = g; return [{ cupRuns: [Object.assign({ name: 'FA 컵', games: [g] }, st)] }, M]; };
    o.mo = [mo(...cup({ gf: 1, ga: 1, penWin: true, res: 'D' }, { status: 'winner' })), mo(...cup({ res: 'L', gf: 0, ga: 1, aggF: 1, aggA: 3 }, { status: 'out', outBy: L[2].opp })), mo(...cup({ res: 'L', gf: 0, ga: 1 }, { status: 'out', outBy: L[2].opp })), mo({}, L), mo({}, L.map((g, i) => i === 1 ? Object.assign({}, g, { gf: 5, ga: 0 }) : g))]; o.none = F.scenes({ club: 'x', season: '1900/01', career: 'none', recent: [], table: [] }).length; return o; });
  const eq = (a, b, t) => { ok(JSON.stringify(a) === JSON.stringify(b), t + (JSON.stringify(a) === JSON.stringify(b) ? '' : '\n   ' + a.join('\n   '))); };
  eq(T.flow, ['1월 초, 가시에 0-1로 진 뒤 네 경기를 지지 않았어요.', '1월 초, 가시와 1-1로 비긴 뒤 세 경기를 모두 이겼어요.', '1월 초, 가시를 2-0으로 이긴 뒤 세 경기를 내리 졌어요.', '1월 초, 가시를 2-0으로 이긴 뒤 세 경기째 이기지 못했어요.', '최근 두 경기는 1승 0무 1패예요.', '', '시즌을 시작하고 세 경기를 모두 이겼어요.', '1월 초, 가시전 승부차기에서 진 뒤 세 경기를 모두 이겼어요.'], 'T1 흐름 문장');
  eq(T.place, ['2위와 3점 차 리그 1위', '1위와 6점 차 리그 3위', '강등권과 6점 차 리그 16위', '안전한 순위와 6점 차 리그 19위'], 'T2 순위 문장');
  eq(T.mo, ['FA 컵 우승 결승에서 라온을 승부차기로 이겼어요.', 'FA 컵 여기까지였어요 라온전 1, 2차전 합계 1-3이에요.', 'FA 컵 여기까지였어요 라온전 0-1로 졌어요.', '우리 팀 최다 득점 Fox 9골 20경기에서 넣었어요, 도움도 2개예요.', '가시 홈 5-0 대승 3월 1일, 리그'], 'T3 큰 순간 문장'); ok(T.none === 0, 'T4 기록이 없으면 장면이 없어요');
  await away(31); await p.goto(U + '/?back=1'); await p.waitForSelector('[data-yd=tale]', { timeout: 60000 }); await p.click('[data-yd=tale]'); await p.waitForSelector('.pvf'); await p.keyboard.press('Escape'); await sleep(200); ok(!(await p.$('.pvf')), 'P10 Esc로 닫혀요');
  ok(!errs.length, 'E 오류 없음 ' + errs.slice(0, 3).join(' | ')); console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
