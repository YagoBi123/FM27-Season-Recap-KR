// node dev/checks/cases/gapfreeze_test.js <live dir> [port]   GAPFREEZE_SHOT=<preview folder>
// Standalone loopback fixture for both editions. No FM, network services, API keys, or preexisting clips.
const { chromium } = require('playwright');
const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), port = Number(process.argv[3] || 28104);
const origin = 'http://127.0.0.1:' + port;
const club = '브래드포드 시티', opp = '볼턴', career = 'n4-playwright', date = '2027-10-17';
const attrs = Object.fromEntries('Pace Stamina WorkRate JumpingReach Crossing Passing Dribbling Finishing Heading Tackling Decisions Positioning'.split(' ').map(k => [k, 13]));
const squad = 'GK RB CB CB LB DM CM CM RW LW ST'.split(' ').map((pos, i) => ({
  id: 11 + i, no: i === 0 ? 13 : i + 1, name: 'Alex ' + 'Kemp Hart Cook King Young Walker Nelson West Taylor Hall Parker'.split(' ')[i],
  age: 24, rating: 6.8, attrs, pos, apps: 11, minutes: 770, cond: 96, keeper: !i
}));
const report = { home: club, away: opp, mineHome: true, date, hs: '1', as: '1', comp: '리그 원', done: true, live: false,
  hMen: squad, aMen: [], hInc: [], aInc: [], hStats: { TotalShots: 11, ExpectedGoals: 1.37 }, aStats: { TotalShots: 9, ExpectedGoals: 0.92 },
  ev: [{ k: 'goal', home: true, t: 17, who: 'Alex Parker' }, { k: 'goal', home: false, t: 72, who: 'Joe White' }] };
report.id = [date, club, opp].join('|');
const data = { career, club, version: 1, gameDate: '2027-10-19', manager: 'Alex', season: '2027/28', phase: 'mid', division: '리그 원', squad,
  table: [club, opp].map((team, i) => ({ team, mine: !i, pos: i + 1, points: 22 - i, gf: 20, ga: 15, played: 11, won: 6, drawn: 4 - i, lost: 1 + i })),
  recent: [{ date, opp, home: true, gf: 1, ga: 1, res: 'D', comp: '리그 원' }], next: [], matches: [], stats: {} };
const server = http.createServer((req, res) => {
  const uri = new URL(req.url, origin).pathname;
  res.setHeader('Cache-Control', 'no-store');
  if (uri.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    if (uri === '/api/version') return res.end('{"version":1}');
    if (uri === '/api/live') return res.end(JSON.stringify(data));
    res.statusCode = 404; return res.end('{}');
  }
  const file = uri === '/' ? 'index.html' : uri.slice(1);
  const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.extname(file)];
  if (!mime || !/^[\w.-]+$/.test(file) || !fs.existsSync(path.join(live, file))) { res.statusCode = 404; return res.end(); }
  res.setHeader('Content-Type', mime + '; charset=utf-8');
  return fs.promises.readFile(path.join(live, file)).then(
    bytes => res.end(bytes),
    () => { res.statusCode = 500; res.end(); }
  );
});

// Same base36 stream as mod-goalclip.decode. The unique maximum is a 0.205 × 68 m gap at t=6750 ms.
function clip({ mine = true, right = false, five = false, same = false, scored = false, thin = false } = {}) {
  const digit = n => n.toString(36).padStart(2, '0');
  const q = x => digit(Math.round(x * 1000) + 100);
  const pair = (x, y) => q(right ? 1 - x : x) + q(y);
  const man = (k, n, x, y) => k + digit(n) + pair(x, y);
  const f = Array.from({ length: 48 }, (_, i) => {
    const motion = (27 - i) * 0.002;
    let v = pair(0.52 * (1 - i / 47), 0.5 + Math.sin(i / 8) * 0.14);
    v += man(same ? '0' : '2', 13, .042, .51);
    const ys = i === 27 ? [.235, .385, .59, .735] : [.235, .40, .565, .735];
    let back = [[.20, ys[0]], [.182, ys[1]], [.182, ys[2]], [.21, ys[3]]];
    if (five) back.push([.215, .87]);
    const mid = [[.30, .44], [.39, .28], [.37, .69], [.46, .12], [.55, .56], [.48, .83]];
    const us = thin ? back.slice(0, 3) : back.concat(mid).slice(0, 10);
    us.forEach(([x, y], j) => { v += man('0', j + 2, x + motion, y); });
    [[.23, .33], [.145, .455], [.255, .74], [.31, .19], [.345, .55], [.444, .42], [.65, .20], [.72, .48], [.665, .66], [.58, .75]].forEach(([x, y], j) => {
      v += man('1', j + 2, x + motion, y);
    });
    return [i * 250, v + man('3', 1, .93, .525)];
  });
  const home = mine ? club : opp, away = mine ? opp : club, side = scored === mine ? 'h' : 'a', min = scored ? '17' : '72';
  const mk = [date, home, away].join('|');
  return { uid: [mk, min, side].join('|'), mk, ck: 'yagobi..' + career, at: Date.UTC(2027,9,17,15,+min), date, mine, side, min, hs: '1', as: scored ? '0' : '1', home, away,
    clip: { f, pal: ['6a1928ffffff', 'f0f0f0101020', 'dce100000000', '3d36deffffff'] } };
}
let n = 0;
function ok(c, msg) { assert.ok(c, msg); console.log('PASS ' + (++n) + ' ' + msg); }

(async function () {
  let br;
  try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(port, '127.0.0.1', resolve));
    br = await chromium.launch({ headless: true });
    const p = await br.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
    p.on('pageerror', e => errors.push(String(e)));
    p.setDefaultTimeout(12000);
    await p.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await p.addInitScript(({ report, career }) => {
      localStorage.setItem('yagobi.v6', '1');
      localStorage.setItem('yagobi.v6.mclay2', 'cast');
      localStorage.setItem('yagobi.v6.tour', '1');
      localStorage.setItem('yagobi.whatsnew', '9.9.9');
      localStorage.setItem('yagobi.tl.pg', 'rec');
      localStorage.setItem('yagobi.coach', JSON.stringify({ freq: 'off', where: { app: false, post: false } }));
      const past = ['위건', '링컨 시티', '렉섬', '밀월', '포트 베일', '레이턴 오리엔트', '찰턴', '버턴', '레딩', '루턴', '블랙풀', '플리머스'].map((team, i) => {
        const when = new Date(Date.parse(report.date) - (i + 1) * 6 * 86400000).toISOString().slice(0, 10);
        const home = i % 2 ? report.home : team, away = i % 2 ? team : report.home;
        return { id: [when, home, away].join('|'), date: when, mineHome: !!(i % 2), home, away, hs: String(1 + i % 3), as: '1', comp: '리그 원', done: true };
      });
      localStorage.setItem('yagobi.matches.' + career, JSON.stringify({ list: [report].concat(past) }));
    }, { report, career });
    await p.goto(origin);
    await p.waitForFunction(() => window.YG && YG.state.data && YG.state.data.squad);
    ok(await p.evaluate(() => !YG.mods.gapfreeze), '시작 시 모듈 미로딩');
    await p.evaluate(() => YG.go('tactic'));
    await p.waitForSelector('#view-tactic .tl-pg-rec');
    ok(await p.evaluate(() => !YG.mods.gapfreeze && !document.querySelector('.gzp-lab')), '클립 없음 · 빈 칸과 추가 로딩 없음');
    function fixture(x, day, opponent, minute) {
      x.date = day; x.min = minute;
      if (x.mine) x.away = opponent; else x.home = opponent;
      x.mk = [day, x.home, x.away].join('|');
      x.uid = [x.mk, minute, x.side].join('|');
      return x;
    }
    const x = clip(), away = fixture(clip({ mine: false, right: true, five: true }), '2027-10-11', '위건', '48');
    const prior = fixture(clip({ same: true }), '2027-10-05', '링컨 시티', '39');
    const other = { ...away, ck: 'yagobi..elsewhere', uid: 'foreign', min: '88' };
    await p.evaluate(async clips => {
      await new Promise(resolve => YG.loadMod('goalclip', resolve));
      const G = YG.mods.goalclip._, idx = {};
      window.calls = 0;
      const decode = G.decode;
      G.decode = function (c) { window.calls++; return decode(c); };
      for (const row of clips) { await G.put(row); idx[row.mk] = (idx[row.mk] || 0) + 1; }
      localStorage.setItem('yagobi.gclip.idx', JSON.stringify(idx));
      YG.mods.tactic.page('rec');
    }, [x, clip({ scored: true }), away, prior, other]);
    await p.waitForFunction(() => document.querySelectorAll('.gzp-lab .gzp-btn').length === 3);
    ok(await p.evaluate(() => !window.calls && !document.querySelector('.gzp-map') && !document.querySelector('.gzp-lab').textContent.includes('88′')), '최근 실점은 홈·원정만 · 득점과 다른 커리어 제외 · 사전 연산 0회');
    const checkMap = async (s, right) => {
      await p.waitForSelector(s + ' .gzp-map');
      const result = await p.locator(s).evaluate(el => {
        const svg = el.querySelector('.gzp-map svg'), line = svg.querySelector('line'), map = svg.parentElement;
        const rect = svg.getBoundingClientRect(), parent = el.getBoundingClientRect();
        return [map.textContent, +line.getAttribute('x1'), rect.width, rect.height, rect.left >= parent.left && rect.right <= parent.right && rect.right <= innerWidth,
          el.scrollWidth <= el.clientWidth + 2 && map.scrollWidth <= map.clientWidth + 2,
          !map.querySelector('button,a,canvas') && el.querySelectorAll('.gzp-map').length === 1];
      });
      ok(result[0] === '간격 14 m좌표가 초당 4번이라 실제와 조금 다를 수 있어요' && (right ? result[1] > 800 : result[1] < 250) && result.slice(4).every(Boolean) && result[2] >= 265 && result[3] <= 440, s + ' SVG · 숫자와 주석 · 방향 · 잘림 없음 ' + JSON.stringify(result));
    };
    const shot = async (s, file) => {
      if (!process.env.GAPFREEZE_SHOT) return;
      await p.locator(s).evaluate(el => el.scrollIntoView({ block: el.matches('.gc-strip') ? 'start' : 'center' }));
      if (s.includes('.gc-strip')) await p.evaluate(() => window.scrollBy(0, -66));
      await p.waitForTimeout(400);
      await p.screenshot({ path: path.join(process.env.GAPFREEZE_SHOT, file) });
    };
    const lab = '.gzp-lab', rep = '#view-game .gx-cft .s642-game .s642-goals.gc-strip';
    await p.locator(lab + ' .gzp-btn').first().click();
    await checkMap(lab, false);
    ok(await p.evaluate(() => window.calls === 1), '첫 클릭만 디코드');
    await shot(lab, 'preview.png');
    await p.locator(lab + ' .gzp-btn').nth(1).click();
    await checkMap(lab, true);
    await p.locator(lab + ' .gzp-btn').nth(1).click();
    ok(await p.evaluate(() => !document.querySelector('.gzp-map') && window.calls === 2), '다시 눌러 닫기 · 재계산 없음');
    // 일정은 목록이다. 경기 센터 → 지난 경기에서 실제 리포트와 두 골의 2D 단추를 연다.
    await p.evaluate(() => YG.go('game'));
    const last = p.locator('#view-game [data-gx="last"]');
    await last.click();
    await p.waitForSelector('#view-game [data-gx="last"].on');
    await p.waitForSelector(rep + ' .gzp-btn');
    ok(await p.locator(rep + ' .gzp-btn').count() === 1 && await p.locator(rep + ' .gzp-pair [data-gcplay]:not(.us)').count() === 1 && await p.locator(rep + ' .gc-b').count() === 2 && await p.evaluate(() => window.calls === 2), '리포트의 실점 옆에만 버튼 · 기존 재생 버튼 보존');
    ok(await p.locator(rep + ' .gzp-pair [data-gcplay]').getAttribute('data-gcplay') === x.uid &&
      await p.locator(rep + ' .gc-b.us').getAttribute('data-gcplay') === clip({ scored: true }).uid,
      '지난 경기 72분 실점 장면에만 멈춤 그림 연결 · 17분 득점 장면 별도 재생');
    await p.locator(rep + ' .gzp-btn').click();
    await checkMap(rep, false);
    await shot(rep, 'preview-report.png');
    await p.setViewportSize({ width: 1920, height: 1080 });
    await p.waitForTimeout(500);
    await checkMap(rep, false);
    await p.locator(rep + ' .gzp-btn').click();
    await p.locator(rep + ' .gzp-pair [data-gcplay]').click();
    await p.waitForSelector('.gc-ov canvas');
    await p.locator('[data-gcclose]').click();
    ok(await p.locator('.gc-ov').count() === 0, '기존 2D 다시 보기 열기·닫기');
    await p.evaluate(() => YG.go('tactic'));
    await p.locator(lab + ' .gzp-btn').first().click();
    await checkMap(lab, false);
    const extra = await p.evaluate(({ sparse, x }) => {
      const G = YG.mods.gapfreeze;
      const tmp = document.createElement('div');
      tmp.innerHTML = '<div class="gc-strip"><span class="gc-list"><button data-gcplay="fixture">재생</button></span></div>';
      document.body.append(tmp);
      sparse.uid = 'fixture';
      G.report(tmp.querySelector('.gc-list'), [sparse], YG.state.data, null);
      tmp.querySelector('.gzp-btn').click();
      const hidden = !tmp.querySelector('svg, .gzp-btn') && !!tmp.querySelector('[data-gcplay]');
      tmp.remove();
      const five = structuredClone(x);
      // Fifth player near the same depth, at y=.98. Now the last pair, not the central two, is widest.
      const q = z => (Math.round(z * 1000) + 100).toString(36).padStart(2, '0');
      let [ms, stream] = five.clip.f[27];
      five.clip.f[27] = [ms, stream.slice(0, 42) + q(.212) + q(.98) + stream.slice(46)];
      const line = G._.widest(five);
      return { hidden, fifth: line && [line.frame.t, line.a.n, line.b.n, Math.round(Math.sqrt(line.d2))] };
    }, { sparse: clip({ thin: true }), x });
    ok(extra.hidden, '수비수 3명뿐이면 그림 없이 재생만 유지');
    ok(JSON.stringify(extra.fifth) === '[6750,5,6,17]', '5백의 바깥쪽 간격도 판별 ' + JSON.stringify(extra.fifth));
    const metrics = await p.evaluate(({ x, away, own, same, sparse, report }) => {
      const G = YG.mods.gapfreeze._, runs = [];
      const choices = [G.widest(x, report), G.widest(away), G.widest(same, report), G.widest(same)];
      const no = [own, sparse, null, { ...x, clip: { f: [x.clip.f[0]] } }, { ...x, clip: { f: [[0, '??'], [250, '0'.repeat(39)]] } }, { ...x, side: '?' }];
      const container = document.querySelector('.gzp-lab'), mount = document.createElement('div');
      container.append(mount);
      for (let i = 0; i < 40; i++) {
        const t = performance.now();
        mount.innerHTML = G.picture(G.widest(away)); void mount.offsetHeight;
        runs.push(performance.now() - t);
      }
      mount.remove();
      return { valid: choices.map(q => q && [q.frame.t, q.a.n, q.b.n, Math.round(Math.sqrt(q.d2))]), skip: no.every(c => !G.picture(G.widest(c))),
        max: Math.max(...runs), med: runs.sort((a, b) => a - b)[20], persisted: Object.keys(localStorage).some(k => k.includes('gapfreeze')) };
    }, { x, away, own: clip({ scored: true }), same: clip({ same: true }), sparse: clip({ thin: true }), report });
    ok(metrics.valid.every(a => JSON.stringify(a) === '[6750,3,4,14]'), '4백·5백, 좌우 반전, 골키퍼 별도 색·동일 색, 등번호 13 제외 ' + JSON.stringify(metrics.valid));
    ok(metrics.skip && !metrics.persisted, '득점·불명·불완전 클립 생략 및 계산 결과 미저장 · ' + JSON.stringify([metrics.skip,metrics.persisted]));
    ok(metrics.max <= 30, '48프레임 디코드 → SVG 삽입·레이아웃 40회 · 중앙값 ' + metrics.med.toFixed(2) + 'ms / 최대 ' + metrics.max.toFixed(2) + 'ms');
    ok(!errors.length, '브라우저 오류 ' + JSON.stringify(errors));
  } finally {
    if (br) await br.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
