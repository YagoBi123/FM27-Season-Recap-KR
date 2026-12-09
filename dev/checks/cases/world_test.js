// 스카우팅 › 🌍 전체 선수 훑기 (world-v1, jacob 12-09 "영입 AI") 경우의 수. usage: node world_test.js <live dir> [port] → exit 0 = all pass.
// The strip in every state (never run, running, paused for a match, stopped by the freeze guard, done, old), at 1280/1600/1920;
// the walk's candidates joining the scouting pool (own source, league chip, league level, our own club never, the source switch,
// the career store surviving a reload), the live-match lock, and no page errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'world-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const W = o => fs.writeFileSync(path.join(RUN, 'world.json'), JSON.stringify(o));
const CTL = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', gdate: '2027-08-02', season: '2027/28' }, o || {})));
const POS = ['GK', 'D (C)', 'D (R)', 'D (L)', 'DM', 'M (C)', 'AM (C)', 'AM (RL)', 'ST (C)'];
function players(n, clubId) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ id: 900000 + i, name: '월드 선수 ' + i, age: 18 + i % 15, pos: POS[i % POS.length], club: '월드 FC ' + (i % 30), clubId: 7000 + (i % 30), nation: '잉글랜드',
    apps: 10 + i % 20, starts: 8 + i % 18, goals: i % 7, assists: i % 5, rating: 6.4 + (i % 12) / 10, minutes: 800 + (i * 37) % 1800, contract: '2029-06-30', valueMin: '£1M', valueMax: '£' + (2 + i % 9) + 'M', lvl: i % 3 === 0 ? 0.5 : i % 3 === 1 ? 1 : 1.4, lg: ['리그 원', '챔피언십', '프리미어 리그'][i % 3], world: true });
  // twins: same numbers, different league level → the stronger league ranks higher
  out.push(Object.assign({}, out[8], { id: 990001, name: '쌍둥이 약한리그', lvl: 0.5, lg: '리그 투' }));
  out.push(Object.assign({}, out[8], { id: 990002, name: '쌍둥이 강한리그', lvl: 1.4, lg: '프리미어 리그' }));
  return out;
}
(async () => {
  CTL(); W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (W_) => {
    const pg = await b.newPage({ viewport: { width: W_, height: 1000 } }); pg.on('pageerror', e => errs.push(W_ + ': ' + String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.scTab = 'rank'; YG.navGo('scout'); });
    for (let i = 0; i < 20; i++) { await sleep(300); if (await pg.evaluate(() => !!document.querySelector('#view-scout .wd-strip'))) break; }
    return pg;
  };
  const fit = pg => pg.evaluate(() => { const s = document.querySelector('#view-scout .wd-strip'); if (!s) return { ok: false, why: 'no strip' }; const r = s.getBoundingClientRect(), v = document.getElementById('view-scout').getBoundingClientRect();
    const kids = [...s.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); });
    const tiny = [...s.querySelectorAll('*')].filter(x => x.childElementCount === 0 && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 12);
    return { ok: r.width > 200 && r.right <= v.right + 1 && !kids.length && r.height < 140 && !tiny.length, w: Math.round(r.width), h: Math.round(r.height), out: kids.length, tiny: tiny.map(x => x.textContent.trim().slice(0, 20)) }; });
  for (const WD of [1280, 1600, 1920]) {
    CTL(); W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 });
    const pg = await open(WD);
    const t0 = await pg.evaluate(() => { const s = document.querySelector('#view-scout .wd-strip'); return s ? { txt: s.textContent, go: !!s.querySelector('[data-wdgo]:not([disabled])') } : null; });
    ok('idle ' + WD, t0 && /전체 선수에서도 찾기/.test(t0.txt) && t0.go, t0 && t0.txt.slice(0, 80));
    ok('idle fit ' + WD, (await fit(pg)).ok, JSON.stringify(await fit(pg)));
    // scope switch is remembered
    await pg.evaluate(() => document.querySelector('[data-wdscope="cont"]').click()); await sleep(150);
    ok('scope ' + WD, await pg.evaluate(() => localStorage.getItem('yagobi.world.scope') === 'cont' && !!document.querySelector('[data-wdscope="cont"].on')), 'cont on');
    await pg.evaluate(() => document.querySelector('[data-wdscope="nation"]').click());
    // press → running with a progress bar
    W({ state: 'idle', pct: 0, leagues: 6, leaguesDone: 2, cur: '챔피언십', kept: 120, seen: 900, at: 0 });
    await pg.evaluate(() => document.querySelector('#view-scout [data-wdgo]').click()); await sleep(600);
    W({ state: 'scan', pct: 42.5, leagues: 6, leaguesDone: 2, cur: '챔피언십', kept: 120, seen: 900, at: 0 });
    let run = null; for (let i = 0; i < 12 && !(run && run.bar === '43%'); i++) { await sleep(500); run = await pg.evaluate(() => { const s = document.querySelector('#view-scout .wd-strip.run'); return s ? { bar: (s.querySelector('.wd-bar i') || {}).style && s.querySelector('.wd-bar i').style.width, txt: s.textContent } : null; }); }
    ok('run ' + WD, run && run.bar === '43%' && /챔피언십/.test(run.txt) && /멈추기/.test(run.txt), JSON.stringify(run));
    ok('run fit ' + WD, (await fit(pg)).ok, JSON.stringify(await fit(pg)));
    // paused for a match
    W({ state: 'pause', why: 'match', pct: 50, leagues: 6, leaguesDone: 3, kept: 200, seen: 1200, at: 0 }); await sleep(3600);
    ok('pause ' + WD, await pg.evaluate(() => /경기 중이라 쉬는 중/.test((document.querySelector('#view-scout .wd-strip') || {}).textContent || '')), 'pause text');
    // the freeze guard stopped it
    W({ state: 'stop', why: 'slow', pct: 55, leagues: 6, leaguesDone: 3, kept: 0, seen: 1300, at: Date.now() }); await sleep(3600);
    const sl = await pg.evaluate(() => (document.querySelector('#view-scout .wd-strip') || {}).textContent || '');
    ok('slow ' + WD, /멈춤 지킴이/.test(sl) && /천천히 이어서/.test(sl), sl.slice(0, 90));
    await pg.close();
  }
  // done: candidates join the pool
  const ps = players(300); const AT = Date.now();
  W({ state: 'done', pct: 100, leagues: 6, leaguesDone: 6, kept: ps.length, seen: 5400, at: AT, date: '2027-08-01', players: ps });
  CTL();
  let pg = await open(1600);
  let got = null; for (let i = 0; i < 20 && !(got && got.n); i++) { await sleep(500); got = await pg.evaluate(() => { const m = YG.scWorldMeta(YG.state.data); return m ? { n: m.kept, at: m.at } : null; }); }
  ok('stored', got && got.n === 302 && got.at === AT, JSON.stringify(got));
  const pool = await pg.evaluate(() => { YG.state.scM = null; const M = YG.scModel(YG.state.data); const w = M.pool.filter(x => x.src.world); return { all: M.list.length, w: w.length, lvl: w.filter(x => x.lvl != null).length }; });
  ok('pool', pool.w === 302 && pool.lvl === 302, JSON.stringify(pool));
  const rk = await pg.evaluate(() => { const d = YG.state.data, sl = YG.scSlots(d), st = sl.filter(s => s.group === 'ST')[0] || sl[sl.length - 1]; const r = YG.scRank(d, st, 'future'); const n = r.map(x => x.pl.name);
    return { slot: st.k, n: r.length, world: r.filter(x => x.pl.src.world).length, weak: n.indexOf('쌍둥이 약한리그'), strong: n.indexOf('쌍둥이 강한리그') }; });
  ok('rank', rk.world > 0, JSON.stringify(rk));
  ok('league level', rk.strong >= 0 && rk.weak >= 0 && rk.strong < rk.weak, JSON.stringify(rk));
  const strip = await pg.evaluate(() => (document.querySelector('#view-scout .wd-strip') || {}).textContent || '');
  ok('done strip', /반영 중/.test(strip) && /후보 302명/.test(strip) && /다시 훑기/.test(strip), strip.slice(0, 100));
  const chip = await pg.evaluate(() => { YG.renderScout(YG.state.data); return [...document.querySelectorAll('#view-scout .sc-r2 .who small')].map(x => x.textContent).filter(t => /리그 원|챔피언십|프리미어 리그|리그 투/.test(t)).length; });
  ok('league chip', chip > 0, chip + ' rows show the league');
  // our own club never; the source switch takes them out
  const mine = await pg.evaluate(() => { const d = YG.state.data, M = YG.scModel(d), mn = {}; M.mine.forEach(x => mn[x.name] = 1); return M.list.filter(x => mn[x.name]).length; });
  ok('no own', mine === 0, mine + ' of ours in the pool');
  const off = await pg.evaluate(() => { const o = YG.scSrcOn(); o.world = 0; YG.saveJson('yagobi.scsrc', o); YG.state.scM = null; const n = YG.scModel(YG.state.data).list.filter(x => x.src.world && !x.src.list && !x.src.search && !x.src.scouted && !x.src.focus).length; o.world = 1; YG.saveJson('yagobi.scsrc', o); YG.state.scM = null; return n; });
  ok('switch', off === 0, off + ' world-only left with 🌍 off');
  // a restarted 야고비 (DLL memory empty) keeps the stored list
  W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 }); await pg.reload();
  for (let i = 0; i < 30; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await pg.evaluate(() => { YG.state.scTab = 'rank'; YG.navGo('scout'); }); await sleep(1500);
  const kept = await pg.evaluate(() => { YG.state.scM = null; return YG.scModel(YG.state.data).pool.filter(x => x.src.world).length; });
  ok('reload keeps', kept === 302, kept + ' after restart');
  // old walk: strip says so
  await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k)); A.date = '2027-05-01'; localStorage.setItem(k, JSON.stringify(A)); YG.state.scWorld = null; YG.state.scM = null; YG.renderScout(d); });
  await sleep(300);
  const old = await pg.evaluate(() => (document.querySelector('#view-scout .wd-strip') || {}).textContent || '');
  ok('old', /지났어요/.test(old), old.slice(0, 120));
  // 120+ days old: not used
  await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k)); A.date = '2027-01-01'; localStorage.setItem(k, JSON.stringify(A)); YG.state.scWorld = null; YG.state.scM = null; });
  ok('stale unused', await pg.evaluate(() => YG.scModel(YG.state.data).pool.filter(x => x.src.world).length) === 0, 'rows older than 120 days ignored');
  await pg.close();
  // during a live match the button waits
  CTL({ mode: 'live', t0: Date.now() / 1000, speed: 30 }); W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 });
  pg = await open(1600);
  const lv = await pg.evaluate(() => { const b2 = document.querySelector('#view-scout .wd-strip [data-wdgo]'); return b2 ? { dis: b2.disabled, t: b2.textContent } : null; });
  ok('live lock', lv && lv.dis && /경기 끝나고/.test(lv.t), JSON.stringify(lv));
  await pg.close();
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  const bad = rows.filter(r => !r[1]);
  rows.forEach(r => console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' — ' + r[2]));
  console.log(bad.length ? bad.length + ' ❌ / ' + rows.length : 'ALL ' + rows.length + ' ✅');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
