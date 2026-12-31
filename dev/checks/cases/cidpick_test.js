// 💾 예전 기록 이어 쓰기 (cid-pick-v1): 이름마다 따로 잡힌 커리어 가운데 이 저장 파일이 이어 쓸 것을 유저가 고른다. 합치지 않고, 지우지 않고, 되돌릴 수 있다.
// usage: node cidpick_test.js <live dir> [port] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27273);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cidp-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const START = '|잉글랜드 - 2026년/7월/1일', START2 = '|잉글랜드 - 2027년/7월/1일';
const nm = (n, s) => '"고르기 테스트' + ' (v02)'.repeat(n) + '"' + (s || START);
const fc = id => { const p = id.split('|'); p[0] = p[0].replace(/^"|"$/g, '').replace(/\s*\(v?\d+\)\s*$/i, '').trim(); return 'yagobi.fanclub.' + p.join('|'); };
let bump = 1, gd = 2;
const ctl = career => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', career: career, club: BASE.club, season: '2026/27', gdate: '2026-09-' + ('0' + (++gd)).slice(-2), bump: ++bump, patch: { lastMatch: null, liveMatch: { scores: [] } } }));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const games = (n, club) => ({ list: Array.from({ length: n }, (_, i) => ({ id: 'g' + i, date: '2026-08-' + ('0' + (1 + i % 28)).slice(-2), home: club, away: '상대 ' + i, mineHome: true, res: 'W', gf: 1, ga: 0, comp: '리그' })) });
const wallet = (e, s, own) => JSON.stringify({ fans: { a: { xp: 1 } }, shop: { earned: e, spent: s, own: own || {}, eq: {} } });
(async () => {
  ctl(nm(3));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async seed => { const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/api/career-link', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version'); await pg.evaluate(s => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); Object.keys(s || {}).forEach(k => localStorage.setItem(k, s[k])); }, seed || {});
    await pg.goto('http://127.0.0.1:' + PORT + '/'); return pg; };
  const ready = async pg => { for (let i = 0; i < 60; i++) { await sleep(400); const r = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.career && YG.records && YG.loadMod)).catch(() => false); if (r) break; } await sleep(2500); };
  const snap = pg => pg.evaluate(async ks => { const o = { id: YG.state.data.career, raw: YG.state.data.careerRaw, cid: JSON.parse(localStorage.getItem('yagobi.cid') || '{}') };
    for (const k of ks) { let v = localStorage.getItem(k); if (v == null) try { v = await YG.records.read(k, true); } catch (e) { v = null; } let j = null; try { j = JSON.parse(v); } catch (e) { } o[k] = j ? (j.list ? 'list:' + j.list.length : j.shop ? 'shop:' + j.shop.earned + '/' + j.shop.spent + '/' + Object.keys(j.shop.own || {}).filter(x => !/^title\./.test(x)).sort().join(',') : 'other') : null; } return o; }, KS);
  const mod = (pg, fn, arg) => pg.evaluate(([f, a]) => new Promise(res => YG.loadMod('cidpick', async () => { const m = YG.mods.cidpick; res(f === 'auto' ? await m.auto(YG.state.data) : f === 'open' ? await m.open(YG.state.data) : null); }, () => res('load failed'))), [fn, arg]);
  const dlg = pg => pg.evaluate(() => { const el = document.getElementById('cpk'); if (!el) return null; return { rows: [...el.querySelectorAll('.cpk-r')].map(r => ({ t: r.innerText.replace(/\s+/g, ' '), on: r.classList.contains('on') })), go: (el.querySelector('[data-cpk="go"]') || {}).disabled, text: el.innerText.replace(/\s+/g, ' ') }; });

  const seed = {}; const club = BASE.club;
  seed['yagobi.cid'] = JSON.stringify({ ['=' + nm(1)]: nm(1), ['=' + nm(3)]: nm(3), ['=' + nm(2, START2)]: nm(2, START2) });
  seed['yagobi.matches.' + nm(1)] = JSON.stringify(games(47, club)); seed['yagobi.matches.' + nm(3)] = JSON.stringify(games(3, club)); seed['yagobi.matches.' + nm(2, START2)] = JSON.stringify(games(60, club));
  seed[fc(nm(1))] = wallet(5000000, 2222000, { 'fx.glass': 1, 'fx.base': 1 }); seed[fc(nm(3))] = wallet(3050000, 0, {});
  const KS = ['yagobi.matches.' + nm(1), 'yagobi.matches.' + nm(3), 'yagobi.matches.' + nm(2, START2), fc(nm(1)), fc(nm(3))];
  let pg = await open(seed); await ready(pg);
  const s0 = await snap(pg);
  ok('start', s0.id === nm(3) && s0[KS[0]] === 'list:47' && s0[KS[3]] === 'shop:5000000/2222000/fx.base,fx.glass', 'seeded: file ×3 uses its own career; stores readable ' + JSON.stringify([s0.id === nm(3), s0[KS[0]], s0[KS[3]]]));

  // 1. never during a match, and that does not count as asked
  await pg.evaluate(() => { window.__mo = YG.matchOn; YG.matchOn = () => true; });
  let r = await mod(pg, 'auto'); ok('match-auto', r === false && !(await dlg(pg)), 'in a match: nothing opens by itself');
  r = await mod(pg, 'open'); ok('match-open', r === false && !(await dlg(pg)), 'in a match: the menu button opens nothing');
  await pg.evaluate(() => { YG.matchOn = window.__mo; });
  ok('match-not-seen', !(JSON.parse(await pg.evaluate(() => localStorage.getItem('yagobi.cidpick') || '{}')).seen || {})[nm(3)], 'not marked as asked');

  // 2. opens by itself (a sibling has more matches); nothing chosen, nothing changed
  r = await mod(pg, 'auto'); let D = await dlg(pg);
  ok('auto-open', r === true && D && D.rows.length === 2, 'two careers listed (other start date left out): ' + (D && D.rows.length));
  if(!D || D.rows.length!==2) throw Error('auto-open: expected two career rows');
  ok('rows', D && /경기 ?47/.test(D.rows[0].t) && /Y 2,778/.test(D.rows[0].t) && /산 물건 1개/.test(D.rows[0].t) && /경기 ?3/.test(D.rows[1].t) && D.rows[1].t.indexOf('Y ' + Math.round(+String(s0[KS[4]]).split(':')[1].split('/')[0] / 1000).toLocaleString('ko-KR')) >= 0 && /지금 쓰는 기록/.test(D.rows[1].t), 'matches, coins, bought items per career: ' + JSON.stringify(D && D.rows.map(x => x.t)));
  ok('no-default', D && D.go === true && D.rows[1].on && !D.rows[0].on, 'the button is off until the user picks; the career in use is the marked one');
  await pg.screenshot({ path: path.join(RUN, 'dlg-1280.png') });
  const ov = await pg.evaluate(() => { const b = document.querySelector('#cpk .cpk-b'), r = b.getBoundingClientRect(); return { w: r.width, in: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, cut: [...b.querySelectorAll('b,small,span,em,p,h3')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).textOverflow !== 'ellipsis').length }; });
  ok('fit-1280', ov.in && !ov.cut, 'window inside the screen, no cut text at 1280: ' + JSON.stringify(ov));
  // 나중에 → asked once
  await pg.click('#cpk [data-cpk="x"]'); r = await mod(pg, 'auto'); ok('later-once', r === false && !(await dlg(pg)), "'나중에' → does not open by itself again");
  // pick-later-v1: FM's autosave gives the same career another file name → still not by itself; the menu still opens
  const lt = await pg.evaluate(() => new Promise(res => YG.loadMod('cidpick', async () => { const m = YG.mods.cidpick, d0 = YG.state.data, raw2 = String(d0.careerRaw).replace(/"(\s*\|)/, ' (v09)"$1'), same = m._famKey(raw2) === m._famKey(d0.careerRaw) && raw2 !== d0.careerRaw;
    const st = JSON.parse(localStorage.getItem('yagobi.cidpick') || '{}'); const r = await m.auto(Object.assign({}, d0, { careerRaw: raw2 })); const up = !!document.getElementById('cpk'); if (up) document.getElementById('cpk').remove(); res({ same, r, up, kept: !!(st.later && st.later[m._famKey(d0.careerRaw)]), seen2: !!(st.seen && st.seen[raw2]) }); })));
  ok('later-family', lt.same && lt.kept && !lt.seen2 && lt.r === false && !lt.up, "'나중에' holds for another autosave name of the same career: " + JSON.stringify(lt));
  const s1 = await snap(pg); ok('later-nothing', JSON.stringify(s1) === JSON.stringify(s0), "'나중에' changes nothing");

  // 3. pick the other career from the menu → one table line changes, the page reads again, nothing else moves
  r = await mod(pg, 'open'); await pg.click('#cpk .cpk-r >> nth=0'); D = await dlg(pg); ok('pick-arms', D && D.go === false && D.rows[0].on && !D.rows[1].on, 'picking a row turns the button on');
  await Promise.all([pg.waitForNavigation({ timeout: 15000 }).catch(() => null), pg.click('#cpk [data-cpk="go"]')]); await ready(pg);
  const s2 = await snap(pg);
  ok('switched', s2.id === nm(1) && s2.raw === nm(3) && s2.cid['=' + nm(3)] === nm(1), 'file ×3 now continues career ×1: ' + s2.id);
  ok('one-line', s2.cid['=' + nm(1)] === nm(1) && s2.cid['=' + nm(2, START2)] === nm(2, START2) && Object.keys(s2.cid).filter(k => k[0] === '=').length === Object.keys(s0.cid).filter(k => k[0] === '=').length, 'other files keep their careers');
  // the mock pays every wallet the same first-use amount when it comes into use (app behaviour, seen on ×3 at the start too); spent and bought never move
  const sh = v => String(v).split(':')[1].split('/'), gift = +sh(s0[KS[4]])[0] - 3050000, w1 = sh(s2[KS[3]]), w1o = sh(s0[KS[3]]);
  ok('nothing-moved', KS.slice(0, 3).every(k => s2[k] === s0[k]) && s2[KS[4]] === s0[KS[4]] && w1[1] === w1o[1] && w1[2].split(',').filter(x => !/^title\./.test(x)).join() === w1o[2] && +w1[0] - +w1o[0] === gift, 'match logs and the wallet left behind unchanged; picked wallet: spent and bought unchanged, earned +' + (+w1[0] - +w1o[0]) + ' = the first-use amount ×3 got (' + gift + '), not the other wallet: ' + JSON.stringify(KS.map(k => s2[k])));
  await pg.evaluate(async k => { const j = JSON.parse(localStorage.getItem(k) || await YG.records.read(k, true)); window.__log = (j.shop.log || []).slice(0, 3).map(x => [x.comp, x.total]); }, KS[3]); console.log('   wallet log after first use:', JSON.stringify(await pg.evaluate(() => window.__log)));
  let toast = ''; for (let i = 0; i < 20 && !/이어 쓸 기록을 바꿨어요/.test(toast); i++) { await sleep(500); toast = await pg.evaluate(() => (document.getElementById('toasts') || {}).innerText || ''); }
  ok('told', /이어 쓸 기록을 바꿨어요/.test(toast), 'after the reload one notice says what changed and where to undo');

  // 4. undo from the same window
  r = await mod(pg, 'open'); D = await dlg(pg);
  ok('undo-tag', D && D.rows.some(x => /바꾸기 전 기록/.test(x.t) && /경기 ?3/.test(x.t)), "the career used before is tagged '바꾸기 전 기록'");
  const idx = D.rows.findIndex(x => /바꾸기 전 기록/.test(x.t)); await pg.click('#cpk .cpk-r >> nth=' + idx);
  await Promise.all([pg.waitForNavigation({ timeout: 15000 }).catch(() => null), pg.click('#cpk [data-cpk="go"]')]); await ready(pg);
  const s3 = await snap(pg);
  ok('undone', s3.id === nm(3) && s3.cid['=' + nm(3)] === nm(3) && KS.slice(0, 3).every(k => s3[k] === s2[k]) && String(s3[KS[3]]).replace(/,?title\.\w+/g, '') === String(s2[KS[3]]).replace(/,?title\.\w+/g, '') && sh(s3[KS[4]]).slice(0, 2).join() === sh(s2[KS[4]]).slice(0, 2).join(), 'back on career ×3; match logs and the other wallet untouched, its own wallet earned and spent as before (the app may add its free titles): ' + JSON.stringify(KS.map(k => s3[k])));
  await pg.context().close();

  // 5. a file with no sibling career: nothing by itself, the menu says so
  ctl('"혼자인 세이브"' + START); pg = await open(); await ready(pg);
  r = await mod(pg, 'auto'); ok('alone-auto', r === false && !(await dlg(pg)), 'no sibling → nothing opens');
  r = await mod(pg, 'open'); D = await dlg(pg); ok('alone-open', D && /다른 기록이 이 PC에 없어요/.test(D.text) && D.rows.length === 0, 'menu → says there is nothing to pick');
  await pg.context().close();
  // 6. the page's own tick opens it (a minute after start, once per file), with nobody calling the module
  ctl(nm(3)); pg = await open(seed); await ready(pg); let seenAt = 0; const t0 = Date.now();
  for (let i = 0; i < 90 && !seenAt; i++) { await sleep(1000); if (await dlg(pg)) seenAt = Date.now() - t0; }
  ok('hook', seenAt > 40000, 'opens by itself about a minute after start: ' + Math.round(seenAt / 1000) + ' s');
  await pg.context().close();
  // 7. the usual real case: the other career sits in the 세이브 창고 (parked). It is read there, and comes back when picked
  ctl(nm(3)); pg = await open(seed); await ready(pg);
  const nPark = await pg.evaluate(() => new Promise(res => YG.loadMod('park', () => YG.mods.park.park(YG.state.data, n => res(n)))));
  const idxP = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('yagobi.park.idx') || '{}')));
  console.log('   parked keys: ' + nPark + ' (match logs live in the record store, so 0 is usual here), index ' + idxP.length);
  r = await mod(pg, 'open'); D = await dlg(pg);
  ok('parked-row', D && D.rows.some(x => /경기 ?47/.test(x.t)), 'the other career is listed with its 47 matches wherever it is kept');
  await pg.click('#cpk .cpk-r >> nth=' + D.rows.findIndex(x => /경기 ?47/.test(x.t)));
  await Promise.all([pg.waitForNavigation({ timeout: 15000 }).catch(() => null), pg.click('#cpk [data-cpk="go"]')]); await ready(pg); await sleep(4000);
  const s7 = await snap(pg), idx7 = await pg.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('yagobi.park.idx') || '{}')));
  ok('parked-back', s7.id === nm(1) && s7[KS[0]] === 'list:47' && idx7.indexOf(nm(1)) < 0, 'picked → its records are back on the desk: ' + JSON.stringify([s7.id === nm(1), s7[KS[0]], idx7.length]));
  const left = await pg.evaluate(async id => { let v = localStorage.getItem('yagobi.matches.' + id); if (v == null) try { v = await YG.records.read('yagobi.matches.' + id, true); } catch (e) { } if (v == null) v = await new Promise(res => { let q; YG.records.saves('readonly', st => { q = st.get(id); }).then(() => res(q.result && q.result.items && q.result.items['yagobi.matches.' + id] || null), () => res(null)); }); try { return JSON.parse(v).list.length; } catch (e) { return -1; } }, nm(3));
  ok('parked-kept', left === 3, 'the career left behind still has its 3 matches (desk or warehouse): ' + left);
  await pg.context().close();
  ok('no-errors', !errs.length, 'script errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(x => { console.log((x[1] ? 'ok   ' : 'FAIL ') + x[0] + ' · ' + x[2]); if (!x[1]) bad++; });
  console.log(bad ? bad + ' FAILED' : 'ALL ' + rows.length + ' OK', '· shots in', RUN); process.exit(bad ? 1 : 0);
})();
