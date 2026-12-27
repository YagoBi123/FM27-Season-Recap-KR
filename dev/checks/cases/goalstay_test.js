// goal-list-stay-v1 / goal-spot-v1: when the detailed shot map comes for a finished match, 득점 장면 stays where it was, and a goal the
// shot scenes missed gets the spot of its own 2D replay.   usage: node goalstay_test.js <live dir> [port] [folder for screenshots]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27495), SHOT = process.argv[4], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'gstay-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date: '2028-10-19' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.viz.ph', 'shot'); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1000);
  await p.evaluate(async () => {
    const load = m => new Promise(r => YG.loadMod(m, r)); for (const m of ['viz', 'analysis', 'shot642', 'clip642']) await load(m);
    const d = YG.state.data, c = d.club, date = '2028-10-15', id = [date, '레스터', c].join('|');
    const r = window.R = { id, date, home: '레스터', away: c, mineHome: false, hs: 1, as: 1, done: true, comp: '친선', hStats: { TotalShots: 1, ShotsOnTarget: 1 }, aStats: { TotalShots: 2, ShotsOnTarget: 2 }, aMen: [{ no: 10, name: 'Parker', shots: 1, onTarget: 1, goals: 1 }, { no: 7, name: 'Foden', shots: 1, onTarget: 1, goals: 0 }], hMen: [{ no: 9, name: 'Souttar', shots: 1, onTarget: 1, goals: 1 }], ev: [{ t: 44, k: 'goal', home: true, who: 'Souttar' }, { t: 74, k: 'goal', home: false, who: 'Parker', ast: 'Aiyegbusi' }] };
    YG.state.view = 'game'; YG.mods.clip642.list = async () => [{ uid: 'u1', home: true, minute: '44', hs: 1, as: 0, who: 'Souttar', evIndex: 0, x: null, y: null }, { uid: 'u2', home: false, minute: '74', hs: 1, as: 1, who: 'Parker', evIndex: 1, x: .55, y: .1, tx: .5, ty: 0, shirtNo: 10 }];
    const x = document.createElement('div'); x.id = 'tt'; x.style.cssText = 'position:fixed;inset:0;z-index:50;background:var(--bg);padding:30px 500px;overflow:auto'; document.body.append(x);
    window.drawIt = () => { x.innerHTML = YG.mods.analysis.card(d, r); };
    window.detail = () => YG.mods.viz.put(d, id, { id, club: c, home: false, opp: '레스터', date, hs: 1, as: 1, len: 105, wid: 68, hShots: 1, aShots: 2, shotList: [['a', 7, 0.9, 0.4, 0.99, 0.48, 's', 20]] });
  });
  const see = () => p.evaluate(() => { const q = s => document.querySelector('#tt ' + s), g = q('.s642-goals'), v = q('.vz-card'), m = q('.s642-map'); return { rows: [...document.querySelectorAll('#tt .s642-row')].map(x => x.tagName + ' ' + x.textContent), top: g && Math.round(g.getBoundingClientRect().top), map: !!m && m.offsetHeight > 0, viz: !!v, dots: [...document.querySelectorAll('#tt [data-shot]')].map(x => x.dataset.shot + ':' + x.querySelector('title').textContent), help: v ? v.textContent.includes('점이 없어요') : null }; });
  await p.evaluate(() => drawIt()); await sleep(900); const a = await see(); if (SHOT) await p.screenshot({ path: path.join(SHOT, 'stay1.png') });
  ok(a.rows.length === 2 && a.rows.every(x => x.startsWith('BUTTON')) && a.map && !a.viz, 'A 처음: 득점 장면과 슈팅 지도 ' + JSON.stringify(a));
  await p.evaluate(() => { detail(); drawIt(); }); await sleep(900); const z = await see(); if (SHOT) await p.screenshot({ path: path.join(SHOT, 'stay2.png') });
  ok(z.viz && z.rows.length === 2 && z.rows.every(x => x.startsWith('BUTTON')) && !z.map, 'B 자세한 기록이 와도 득점 장면이 남아요 ' + JSON.stringify(z)); ok(z.top === a.top, 'C 같은 자리예요 ' + a.top + ' ' + z.top);
  ok(z.dots.some(x => x.startsWith('g:74′ · Parker')) && !z.help, 'D 골 자리가 새 지도에도 나와요');
  await p.evaluate(() => { window.played = ''; YG.mods.clip642.play = async (d, r, u) => { played = u; return true; }; }); await p.click('#tt button.s642-row.us'); ok(await p.evaluate(() => played) === 'u2', 'E 누르면 그 골이 재생돼요');
  await p.evaluate(() => { const d = YG.state.data; YG.saveJson(YG.careerKey(d, 'gshot'), [{ n: 'f1.jpg', d: R.date, side: 'a', t: '74', hs: 1, as: 1, h: R.home, a: R.away }]); localStorage.setItem('yagobi.gfilms', '["f1.jpg"]'); drawIt(); }); await sleep(900);
  const f = await see(); ok(f.rows[0].endsWith('▶ 2D') && f.rows[1].endsWith('▶ 영상'), 'H 영상이 있는 골만 ▶ 영상 ' + f.rows.join(' / ')); await p.click('#tt [data-s642film]'); await p.waitForSelector('.gb-big', { timeout: 4000 }).catch(() => { }); ok(await p.evaluate(() => /74|Parker/.test((document.querySelector('.gb-big header') || {}).textContent || '')), 'I 누르면 그 골의 영상 창이 열려요'); await p.keyboard.press('Escape');
  await p.click('#tt [data-vzteam="op"]'); await sleep(200); const o = await see(); ok(o.help === true && !o.dots.some(x => x.startsWith('g:')), 'F 자리를 모르는 골에는 점을 지어내지 않아요');
  await p.evaluate(() => { R.hs = R.as = 0; R.ev = []; drawIt(); }); await sleep(500); ok(await p.evaluate(() => { const s = document.querySelector('#tt .s642'); return !s || s.offsetHeight === 0; }), 'G 0-0 경기에는 빈 상자가 없어요');
  ok(!errs.length, 'Z 화면 오류 없음 ' + errs.slice(0, 3).join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('💥', e); process.exit(2); });
