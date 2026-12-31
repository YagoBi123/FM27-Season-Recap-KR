// photo-card-v1 · puzzle-v1 (골 사진 카드 · 사진 한 장 맞추기): one card a match, the goal that decided it, two pockets in the card book; a replayed match gives
// its card back; the puzzle opens at eight starts and stays with the season. usage: node photocard_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27471), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'pcard-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', season:'2028/29', date: '2028-10-19' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }), errs = [], keeps = [];
  p.on('pageerror', e => errs.push(String(e))); await p.route('**/api/goal/keep', r => { keeps.push(r.request().postData()); r.fulfill({ json: { ok: true } }); });
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1500);
  const none = await p.evaluate(() => performance.getEntriesByType('resource').filter(r => /mod-photocard/.test(r.name)).length); ok(!none, 'L1 처음 켤 때는 읽지 않아요');

  await p.evaluate(async () => {
    const d = YG.state.data; window.S = d.squad.filter(x => x.name).slice(0, 14); const c = d.club, who = i => S[i].name;
    const E = (t, home, i) => ({ t, k: 'goal', home, who: i == null ? 'X' : who(i) });
    window.set = (list, shots) => { const k = YG.careerKey(d, 'matches'); YG.saveJson(k, Object.assign(YG.loadJson(k, {}) || {}, { list })); YG.saveJson(YG.careerKey(d, 'gshot'), shots); };
    const M = (id, date, opp, home, hs, as, ev, comp) => ({ id, date, home: home ? c : opp, away: home ? opp : c, hs, as, mineHome: home, comp: comp || '리그 원', season: d.season, ev });
    const P = (nm, dd, opp, home, t, hs, as) => ({ n: nm, d: dd, side: home ? 'h' : 'a', t, hs, as, h: home ? c : opp, a: home ? opp : c });
    window.L0 = [M('m1', '2028-09-04', '가', true, 3, 1, [E(10, true, 1), E(30, false), E(70, true, 2), E(80, true, 3)]), M('m2', '2028-09-11', '나', false, 2, 2, [E(5, false, 4), E(20, true), E(50, true), E(90, false, 5)]), M('m3', '2028-09-18', '다', true, 1, 2, [E(8, true, 6), E(30, false), E(60, false)]), M('m4', '2028-09-25', '라', true, 1, 0, [E(40, true, 7)], '친선 경기'), M('m5', '2028-10-16', '마', false, 0, 1, [E(55, false, 8)])];
    window.S0 = [P('a1.jpg', '2028-09-04', '가', true, '10', 1, 0), P('a2.jpg', '2028-09-04', '가', true, '70', 2, 1), P('a3.jpg', '2028-09-04', '가', true, '80', 3, 1), P('b1.jpg', '2028-09-11', '나', false, '5', 0, 1), P('b2.jpg', '2028-09-11', '나', false, '90', 2, 2), P('c1.jpg', '2028-09-18', '다', true, '8', 1, 0), P('d1.jpg', '2028-09-25', '라', true, '40', 1, 0), P('e1.jpg', '2028-10-16', '마', false, '55:10', 0, 1), P('f1.jpg', '2028-12-01', '바', true, '9', 1, 0)];
    set(L0, S0); await new Promise(r => YG.loadMod('photocard', () => YG.loadMod('goalbook', r)));
  });
  const cards = () => p.evaluate(() => YG.mods.photocard.cards(YG.state.data).map(c => [c.n, c.l, c.w, c.t, c.s, c.H]));
  const c1 = await cards(), last = i => p.evaluate(i => YG.lastName(YG.cleanName(S[i].name)), i), by = k => c1.find(x => x[0] === k) || [];
  ok(c1.length === 4 && by('a2.jpg')[1] === '결승골' && by('a2.jpg')[2] === await last(2), 'C1 경기마다 한 장, 이긴 경기는 결승골 ' + JSON.stringify(c1.map(x => x[0] + ' ' + x[1])));
  ok(by('b2.jpg')[1] === '극장 동점골' && by('c1.jpg')[1] === '선제골', 'C2 비기면 마지막 동점골, 지면 선제골');
  ok(by('e1.jpg')[3] === '56' && by('e1.jpg')[4] === '0 : 1' && by('e1.jpg')[5] === 0, 'C3 분, 점수, 원정');
  ok(!c1.some(x => /d1|f1/.test(x[0])), 'C4 친선 경기와 아직 치르지 않은 경기는 없어요');
  ok(keeps.length === 1 && keeps[0].split('\n').sort().join() === 'a2.jpg,b2.jpg,c1.jpg,e1.jpg', 'C5 카드가 된 사진 이름만 남겨 달라고 보내요, 바뀌지 않으면 다시 안 보내요');
  await cards(); ok(keeps.length === 1, 'C6 다시 읽어도 보내지 않아요');
  await p.evaluate(() => set(L0, S0.filter(x => !x.n.startsWith('c')))); ok(!(await cards()).some(x => x[0] === 'c1.jpg'), 'C7 다시 치러 사진이 없어진 경기의 카드는 빠져요');
  await p.evaluate(() => set(L0.filter(r => r.id > 'm3'), S0.filter(x => x.d > '2028-10'))); ok((await cards()).some(x => x[0] === 'a2.jpg'), 'C8 목록에서 밀려난 옛 사진의 카드는 남아요');
  await p.evaluate(() => set(L0, S0));

  // ── the card book
  await p.evaluate(() => { YG.navGo('cards'); }); await p.waitForSelector('#view-cards .cbk .pcd', { timeout: 20000 }).catch(() => { }); await sleep(600);
  const bk = await p.evaluate(() => { const R = document.querySelector('.cbk-p.r'), w = R.querySelectorAll('.cd-slot.w2'), a = w[0] && w[0].getBoundingClientRect(), one = R.querySelector('.cd-slot:not(.w2)').getBoundingClientRect(); return { n: w.length, k: w[0] && w[0].textContent, neu: w[0] && w[0].classList.contains('cbk-n'), first: R.querySelector('.cd-slot') === w[0], wide: a && a.width / one.width, rows: new Set([...R.querySelectorAll('.cd-slot')].map(x => Math.round(x.getBoundingClientRect().top / 40))).size, alt: w[0] && w[0].querySelector('img').src }; });
  ok(bk.first && bk.neu && /10\.16 결승골/.test(bk.k), 'B1 지난 경기의 사진 카드가 오른쪽 첫 자리, 새 카드 "' + bk.k + '"'); ok(bk.wide > 1.8 && bk.rows <= 3, 'B2 두 칸을 쓰고 한 쪽은 세 줄이에요 (' + (+bk.wide).toFixed(2) + ', ' + bk.rows + ')');
  ok(/np-stad/.test(bk.alt), 'B3 사진 파일이 없으면 경기장 그림이에요');
  await p.click('.cbk-p.r .pcd'); await sleep(300); const bg = await p.evaluate(() => (document.querySelector('.pco') || {}).textContent); ok(/원정 결승골/.test(bg) && /2028년 10월/.test(bg), 'B4 누르면 크게 보여요');
  await p.keyboard.press('Escape'); ok(await p.evaluate(() => !document.querySelector('.pco')), 'B5 Esc로 닫혀요');
  await p.click('.cbk-p.r .pcd'); await p.click('[data-pcgo]'); await sleep(900); ok(await p.evaluate(() => !document.querySelector('.pco') && YG.state.mcSel === 'm5'), 'B6 이 경기 보기로 그 경기가 열려요');

  // ── the puzzle
  const pz = f => p.evaluate(f);
  const z1 = await pz(() => { const d = YG.state.data; d.squad.forEach(x => x.starts = 0); S.forEach((x, i) => x.starts = 14 - i); const q = YG.mods.photocard.puzzle(d, d.season); return { n: q.e.length, o: q.open, p: q.n, first: q.e[0][2] }; });
  ok(z1.n === 11 && z1.o === 8 && z1.first === 14, 'P1 선발이 많은 열한 명, 8경기부터 열리고 감독 조각까지 여덟 개 (' + z1.o + ')'); ok(z1.p === 'b2.jpg' || z1.p === 'a2.jpg' || z1.p === 'e1.jpg', 'P2 가장 큰 골의 사진 ' + z1.p);
  const z2 = await pz(() => { const d = YG.state.data, k = d.squad.indexOf(S[0]); window.gone = d.squad.splice(k, 1)[0]; const q = YG.mods.photocard.puzzle(d, d.season), r = { o: q.open, has: q.e.some(x => x[0] === YG.cleanName(gone.name)) }; d.squad.splice(k, 0, gone); return r; }); ok(z2.has && z2.o === 8, 'P3 떠난 선수의 조각은 닫히지 않아요');
  const z3 = await pz(() => { const d = YG.state.data; S.forEach((x, i) => x.starts = 30 - i); const q = YG.mods.photocard.puzzle(d, d.season), t = document.createElement('div'); t.innerHTML = YG.mods.photocard.board(d, d.season, q); const mid = t.querySelectorAll('.pzg i').length, c = t.querySelectorAll('.pzg .c').length; t.innerHTML = YG.mods.photocard.board(d, d.season, { ...q, f: 1 }); return { o: q.open, mid, c, end: (t.querySelector('.pzt') || {}).textContent, cr: YG.mods.photocard.credit(d) }; });
  ok(z3.o === 12 && z3.mid === 12 && !z3.c, 'P4 모두 열리면 가린 조각이 없어요'); ok(z3.end && z3.end.includes('2028') && /열한 명이 맞춘 사진/.test(z3.cr), 'P5 시즌 끝 제목과 엔딩 크레딧');
  const z4 = await pz(() => { const d = YG.state.data, was = d.season; d.season = '2029/30'; d.squad.forEach(x => x.starts = 0); const old = YG.mods.photocard.puzzle(d, was), now = YG.mods.photocard.puzzle(d, d.season); d.season = was; return { o: old && old.open, f: old && old.f, now }; }); ok(z4.o === 12 && z4.f === 1 && !z4.now, 'P6 새 시즌에도 지난 시즌의 사진은 남아요');
  await pz(() => { YG.state.data.squad.forEach(x => x.starts = 0); S.forEach((x, i) => x.starts = 14 - i); YG.navGo('cards'); }); await sleep(900); await pz(() => { document.querySelector('[data-cdtab="special"]').click(); }); await sleep(300); await pz(() => document.querySelector('[data-cdtab="album"]').click()); await sleep(900);
  await p.click('.cbk-j'); await sleep(500); const z5 = await pz(() => { const L = document.querySelector('.cbk-p.l'), R = document.querySelector('.cbk-p.r'); return { c: L.querySelectorAll('.yfc').length, z: R.querySelectorAll('.pzg .c').length, h: R.getBoundingClientRect().height - L.getBoundingClientRect().height, t: R.querySelector('h3').textContent }; });
  ok(z5.c === 12 && z5.z === 4 && Math.abs(z5.h) < 2, 'P7 카드 책 마지막 장: 카드 열두 장과 닫힌 조각 넷 "' + z5.t + '"');
  ok(!errs.length, 'E 화면 오류 없음 ' + errs.slice(0, 3).join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('💥', e); process.exit(2); });
