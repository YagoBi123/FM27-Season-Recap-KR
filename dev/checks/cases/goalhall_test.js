// goal-hall-v1 (골 극장): the collection plays goal after goal, tells what each goal was from what is on record, filters, and keeps each goal's drawing.
// usage: node goalhall_test.js <live dir> [port] [folder for screenshots] [a folder with g1.jpg.. pictures]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27485), SHOT = process.argv[4], PIC = process.argv[5], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ghall-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date: '2028-10-19' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.route('**/img/goal/**', r => PIC && !/x\.jpg/.test(r.request().url()) ? r.fulfill({ contentType: 'image/jpeg', body: fs.readFileSync(PIC) }) : r.fulfill({ status: 404, body: '' }));
  await p.route('**/img/film/**', r => r.fulfill({ status: 404, body: '' }));
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1200);
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some(r => /mod-goalhall/.test(r.name)))), 'L1 처음 켤 때는 읽지 않아요');
  await p.evaluate(async () => {
    const d = YG.state.data, c = YG.cleanName(d.club), S = d.squad.filter(x => x.name).slice(0, 14).map(x => x.name); window.S = S; window.sur = i => YG.lastName(YG.cleanName(S[i]));
    await new Promise(r => YG.loadMod('goalbook', () => YG.loadMod('goalclip', r)));
    // [date, opp, home, our final, their final, comp, stage, goals [minute, scorer, assist, us, them, extra, passes' path (metres from the left, from the line)]]
    const M = [
      ['2028-10-15', '울브스', false, 5, 0, '프리미어 리그', '', [[3, 1, 2, 1, 0, 0, [[34, 60], [44, 18], [43, 10]]], [11, 1, null, 2, 0, 'pen', [[34, 11]]], [14, 3, 1, 3, 0, 0, [[45, 40], [38, 20], [26, 13]]], [34, 1, 4, 4, 0, 0, [[8, 50], [6, 9], [33, 6]]], [48, 2, 3, 5, 0, 0, [[20, 44], [30, 34], [41, 27]]]]],
      ['2028-10-08', '리즈 유나이티드', true, 1, 0, 'FA컵', '결승', [[86, 5, 4, 1, 0, 0, [[56, 40], [50, 17], [28, 17], [24, 12]]]]],
      ['2028-09-28', 'AS 로마', true, 3, 3, 'UEFA 챔피언스리그', '리그 단계', [[20, 3, 1, 1, 0, 0, null], [60, 2, null, 2, 2, 0, [[36, 42], [36, 17], [46, 12]]], ['90+2', 1, 3, 3, 3, 0, [[1, 1], [38, 7]]]]],
      ['2028-04-11', '아스톤 빌라', false, 2, 1, '프리미어 리그', '', [[21, 1, 2, 1, 0, 0, [[48, 38], [35, 10]]], [70, 6, null, 2, 1, 'og', null]]]];
    const recs = [], shots = [], D = '0123456789abcdefghijklmnopqrstuvwxyz', q = v => { const k = Math.round(v * 1000) + 100; return D[k / 36 | 0] + D[k % 36]; }; let id = 0; const G = YG.mods.goalclip._;
    for (const [date, opp, home, us, th, comp, stage, L] of M) {
      const H = home ? c : opp, A = home ? opp : c, sc = (u, t) => home ? [u, t] : [t, u], ev = [];
      for (const [t, w, as, u, th2, x, P] of L) {
        const [hs, a] = sc(u, th2); ev.push({ t: parseInt(t, 10), tx: String(t), k: 'goal', home, who: x === 'og' ? '상대 수비' : S[w], ast: as == null ? undefined : S[as], sc: hs + '-' + a, pen: x === 'pen' || undefined, og: x === 'og' || undefined });
        const name = (++id === 6 ? 'x' : 'g' + id) + '.jpg', side = home ? 'h' : 'a'; if (id !== 4) shots.push({ n: name, d: date, side, t: String(t), hs, as: a, h: H, a: A, r: 'r' + date });
        if (!P) continue;
        // the ball goes from man to man and into the goal: our men stand on their points, the others are spread out. We attack x = 1 in away matches.
        const gx = home ? 0 : 1, V = ([l, y]) => gx ? [1 - y / 105, l / 68] : [y / 105, 1 - l / 68], pts = P.map(V), f = [], end = V([35.5, -.8]), N = 40;
        for (let i = 0; i <= N; i++) {
          const z = i / N * pts.length, k = Math.min(pts.length - 1, z | 0), a0 = pts[k], a1 = pts[k + 1] || end, lag = k === pts.length - 1 ? .8 : .45, m = Math.max(0, (z - k - lag) / (1 - lag)), bx = a0[0] + (a1[0] - a0[0]) * m, by = a0[1] + (a1[1] - a0[1]) * m; let s = q(bx) + q(by);
          for (let j = 0; j < 11; j++) { const h = pts[j] || [gx ? .3 + j * .05 : .7 - j * .05, .05 + j * .08]; s += '0' + '0' + D[j + 1] + q(h[0]) + q(h[1]); } for (let j = 0; j < 11; j++) s += '1' + '0' + D[j + 1] + q(j ? gx ? .72 + (j % 4) * .06 : .28 - (j % 4) * .06 : gx ? .985 : .015) + q(j ? .16 + j * .066 : .5); f.push([i * 250, s]);
        }
        await G.keep(d, { id, m: H + '|' + A + '|' + date, side, hs: String(hs), as: String(a), min: String(t), gcRun: 'r' + date, pal: ['c8142affffff', 'f4f4f48a1a1a'], f });
      }
      recs.push({ id: date, date, home: H, away: A, hs: sc(us, th)[0], as: sc(us, th)[1], mineHome: home, comp, stage, ev });
    }
    const k = YG.careerKey(d, 'matches'); YG.saveJson(k, Object.assign(YG.loadJson(k, {}) || {}, { list: recs })); YG.saveJson(YG.careerKey(d, 'gshot'), shots);
    const s = YG.careerKey(d, ''); window.gp = () => YG.loadJson(YG.careerKey(d, 'gpath'), {});
  });
  if (process.env.DBG) { console.log(await p.evaluate(async () => { await new Promise(r => YG.loadMod('goalhall', r)); const G = YG.mods.goalclip._, o = []; for (const mk of Object.keys(G.idx())) for (const x of await G.byMatch(mk)) { let w; try { w = YG.mods.goalhall._.way(G, x.clip); } catch (e) { w = String(e); } const C = G.decode(x.clip); o.push([x.min, w, YG.mods.goalbook._.move(G, x.clip), G.teams(C), C.fr.length, C.fr[C.fr.length - 1].bx, C.fr[C.fr.length - 1].by].map(z => JSON.stringify(z)).join(' ')); } return o.join('\n'); })); process.exit(); }
  const see = () => p.evaluate(() => { const q = s => document.querySelector('.gh ' + s), t = z => z ? z.textContent : ''; if (!document.querySelector('.gh')) return null; return { head: t(q('[data-ghn]')), rows: [...document.querySelectorAll('.gh-i')].map(x => t(x.querySelector('b')) + '|' + t(x.querySelector('u')) + '|' + (x.querySelector('svg') ? 'svg' : x.querySelector('.gh-p img') ? 'img' : '-')), cap: t(q('.gh-cap b')), kind: q('.gh-st canvas') ? 'flat' : q('.gh-st video') ? 'film' : 'pic', facts: [...document.querySelectorAll('.gh-facts div')].map(x => [...x.children].map(y => y.textContent).join('=')), dots: document.querySelectorAll('.gh-map g[data-ghg]').length, sel: [...document.querySelectorAll('.gh select')].map(x => x.options.length), ct: [...document.querySelectorAll('.gh-ct button')].map(x => x.textContent + (x.disabled ? '-' : '')).join() }; });
  const shot = f => SHOT && p.screenshot({ path: path.join(SHOT, f) }), click = s => p.click(s);
  await p.evaluate(() => { const x = document.createElement('div'); x.id = 'tt'; x.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--bg);padding:40px'; x.innerHTML = YG.mods.goalbook.album(YG.state.data); document.body.append(x); }); await sleep(900); await shot('panel.png'); ok(await p.evaluate(() => document.querySelectorAll('#tt .gb-t svg').length) === 4, 'L2 기록실의 최근 골 넷도 공 길 그림과 어떤 골인지로 보여요: ' + await p.evaluate(() => [...document.querySelectorAll('#tt small')].map(x => x.textContent).join(' , ')));
  await click('#tt [data-gball]'); await p.waitForSelector('.gh'); await sleep(1200); const a = await see(), sur = await p.evaluate(() => [0, 1, 2, 3, 4, 5].map(sur)); console.log(JSON.stringify(a, null, 1));
  const tag = i => a.rows[i].split('|')[1];
  ok(a.rows.length === 9 && /2028\/29 시즌 9골/.test(a.head), 'A1 이번 시즌 골이 경기별로, 사진이 없는 2D 골도 들어와요: ' + a.head);
  ok(a.kind === 'flat' && a.cap.includes(sur[1]) && a.cap.startsWith('3′'), 'A2 열자마자 첫 골이 2D로 움직여요: ' + a.cap);
  ok(tag(0) === '3분 만에 선제골' && tag(1) === 'PK 골' && tag(3) === '해트트릭 완성' && tag(4) === '28m 중거리', 'T1 어떤 골인지: ' + a.rows.slice(0, 5).map((_, i) => tag(i)).join(', '));
  ok(tag(5) === '결승전 결승골' && tag(8) === '90+2분 동점골', 'T2 결승전, 막판 동점골'); ok(a.rows.filter(x => x.endsWith('svg')).length === 8 && a.dots === 7, 'M1 2D 기록이 있으면 공 길 그림, 없으면 사진이나 빈칸; 골 자리 점 ' + a.dots);
  ok(a.facts.some(x => /10m|14m|13m/.test(x)) && a.facts.some(x => x.startsWith(sur[2] + '=도움')), 'F1 도움과 거리: ' + a.facts.join(' / ')); await shot('hall.png');
  const W = await p.evaluate(() => gp()), one = Object.values(W).find(x => x && x.m === 28); ok(one && Math.abs(one.p[one.p.length - 1][0] - 41) < 1.5 && one.n === 2 && JSON.stringify(W).length < 1600, 'M2 그림은 골마다 몇십 글자로 남아요, ' + JSON.stringify(W).length + '글자, 패스 ' + (one && one.n));
  const mirror = Object.values(W).find(x => x && x.p.length >= 4 && Math.abs(x.p[x.p.length - 1][0] - 24) < 1.5); ok(!!mirror, 'M3 반대쪽 골대로 넣은 골도 왼쪽 오른쪽이 맞아요');
  await click('[data-ghb="top"]'); await sleep(400); const t = await see(); ok(t.rows.length === 4, 'B1 기억할 골만: ' + t.rows.map(x => x.split('|')[1]).join(', ')); ok(t.cap.startsWith('34′'), 'B2 고른 목록의 첫 골로 넘어가요');
  await click('[data-ghb^="@"]'); await sleep(400); const w = await see(); ok(w.rows.length === 4 && w.rows.every(x => x.includes(sur[1])), 'B3 선수로 거르기 ' + w.rows.length); await click('[data-ghb="all"]');
  await p.selectOption('[data-ghs="comp"]', 'FA컵'); await sleep(300); ok((await see()).rows.length === 1, 'B4 대회로 거르기'); await p.selectOption('[data-ghs="comp"]', ''); await p.selectOption('[data-ghs="season"]', '2027/28'); await sleep(500);
  const old = await see(); ok(old.rows.length === 2 && old.rows[1].includes('상대 자책골') && /선제골/.test(old.rows[0]), 'B5 지난 시즌: ' + old.rows.join(' , ')); await p.selectOption('[data-ghs="season"]', '2028/29'); await sleep(300);
  const px = () => p.evaluate(() => { const c = document.querySelector('.gh-st canvas'); if (!c) return 0; const g = c.getContext('2d').getImageData(0, 0, c.width, 720).data; let h = 0; for (let i = 0; i < g.length; i += 97) h = (h * 31 + g[i]) | 0; return h; });
  await p.evaluate(() => document.querySelectorAll('.gh-i')[4].click()); await sleep(900); const h1 = await px(); await sleep(400); ok(h1 !== await px(), 'P1 움직여요'); await click('[data-ghc="run"]'); await sleep(100); const h2 = await px(); await sleep(400); ok(h2 === await px(), 'P2 멈춤'); await click('[data-ghc="run"]');
  await sleep(7000); await shot('shoot.png'); await sleep(5200); const nx = await see(); ok(nx.cap.startsWith('86′'), 'P3 골이 끝나면 다음 골로 이어져요: ' + nx.cap);
  await click('[data-ghc="auto"]'); await p.keyboard.press('ArrowRight'); await sleep(700); const ps = await see(); ok(ps.kind === 'pic' && ps.cap.startsWith('20′'), 'P4 2D 기록이 없는 골은 사진 그대로, 화살표 키로 넘겨요'); await sleep(4500); ok((await see()).cap === ps.cap, 'P5 이어 보기를 끄면 머물러요'); await shot('pic.png'); await click('[data-ghc="auto"]');
  await p.evaluate(() => document.querySelector('.gh-map g[data-ghg]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await sleep(600); ok((await see()).kind === 'flat', 'P6 골 자리의 점을 누르면 재생해요');
  for (const [x, y] of [[1280, 720], [1024, 700], [2203, 1390], [900, 900], [420, 800]]) { await p.setViewportSize({ width: x, height: y }); await sleep(350); const s = await p.evaluate(() => { const B = document.querySelector('.gh-box'), r = B.getBoundingClientRect(), z = document.querySelector('.gh-st').getBoundingClientRect(), bt = document.querySelector('.gh-bt').getBoundingClientRect(), l = document.querySelector('.gh-l').getBoundingClientRect(); return { in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && r.top >= 0, over: B.scrollWidth - B.clientWidth, st: Math.round(z.width) + '×' + Math.round(z.height), h: z.height, low: innerWidth > 1000 ? bt.bottom - l.bottom : 0, cut: [...document.querySelectorAll('.gh-i b')].filter(q => q.offsetWidth && q.scrollWidth > q.clientWidth + 1).length, lap: innerWidth <= 1000 ? document.querySelector('.gh-map').getBoundingClientRect().bottom > document.querySelector('.gh-r').getBoundingClientRect().top + 1 : false, small: [...document.querySelectorAll('.gh-box *')].filter(q => q.children.length === 0 && q.textContent.trim() && !q.closest('.gh-f,svg') && parseFloat(getComputedStyle(q).fontSize) < 12.5).length }; }); ok(s.in && s.over <= 0 && s.h > 170 && s.low < 2 && !s.small && !s.cut && !s.lap, 'S ' + x + '×' + y + ' 화면 안에, 큰 화면 ' + s.st + ' ' + JSON.stringify(s)); await shot('s' + x + '.png'); }
  await p.setViewportSize({ width: 1600, height: 1000 }); await p.keyboard.press('Escape'); await sleep(100); ok(!(await see()), 'X1 Esc로 닫혀요');
  await p.evaluate(() => { document.querySelector('#tt').style.display = 'none'; YG.navGo('trophy'); }); await sleep(900); await p.getByText('한눈에', { exact: true }).first().click(); await sleep(1300); await p.evaluate(() => document.querySelector('.gb-album:not(#tt *)')?.scrollIntoView({ block: 'center' })); await sleep(300); await shot('room.png'); ok(await p.evaluate(() => { const r = [...document.querySelectorAll('.gb-album')].find(x => !x.closest('#tt')); return !!r && r.querySelectorAll('svg').length === 4 && r.scrollWidth <= r.clientWidth + 1; }), 'R1 기록실 한눈에에 골 극장이 있어요'); await p.evaluate(() => { document.querySelector('#tt').style.display = ''; });
  const raf = await p.evaluate(async () => { const o = CanvasRenderingContext2D.prototype.fillText; let n = 0; CanvasRenderingContext2D.prototype.fillText = function () { n++; return o.apply(this, arguments); }; await new Promise(r => setTimeout(r, 500)); CanvasRenderingContext2D.prototype.fillText = o; return n; }); ok(!raf, 'X2 닫으면 아무것도 그리지 않아요');
  await click('#tt .gb-t'); await p.waitForSelector('.gh'); await sleep(500); ok((await see()).cap.startsWith('48′'), 'O1 기록실의 골을 누르면 그 골부터 열려요'); await p.keyboard.press('Escape');
  await p.evaluate(() => YG.mods.goalbook.open(YG.state.data, 'g7.jpg')); await sleep(500); await click('.gb-big [data-gball]'); await sleep(700); ok((await see()).cap.startsWith('20′') || (await see()).cap.startsWith('60′'), 'O2 골 창에서 골 극장으로 갈 수 있어요: ' + (await see()).cap); await p.keyboard.press('Escape');
  // a career with 240 goals
  const big = await p.evaluate(async () => { const d = YG.state.data, c = YG.cleanName(d.club), L = []; for (let i = 0; i < 240; i++) L.push({ n: 'b' + i + '.jpg', d: '2028-0' + (7 + i % 3) + '-' + String(1 + i % 28).padStart(2, '0'), side: 'h', t: String(1 + i % 90), hs: 1 + i % 5, as: 0, h: c, a: '팀' + i % 40, w: 'P' + i % 9 }); YG.saveJson(YG.careerKey(d, 'gshot'), L); const t = performance.now(); YG.mods.goalhall.open(d); document.querySelector('.gh-r').offsetHeight; const ms = performance.now() - t; await new Promise(r => setTimeout(r, 1200)); return { ms: Math.round(ms), rows: document.querySelectorAll('.gh-i').length, img: performance.getEntriesByType('resource').filter(r => /img\/goal\/b/.test(r.name)).length }; });
  ok(big.rows >= 240 && big.ms < 400 && big.img < 80, 'W1 골이 많아도 가벼워요: ' + JSON.stringify(big));
  ok(!errs.length, 'E 화면 오류 없음 ' + errs.slice(0, 3).join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('💥', e); process.exit(2); });
