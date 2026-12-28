// 6.2 확장팩 검사: 💷 구단 금고(coffer-v1) · 🩺 부상 · 복귀 관리(med-v1) · 🧑‍💼 감독 맞대결(mgr-h2h-v1) · 🎞 골 2D 다시 보기(gclip-v1).
// usage: node p62_test.js <live dir> [port]   (fixture: dev/livetest/mk_62_bfd.py → Bradford live_desk8 + finance/medical)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27362);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'p62-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const FIX = path.join(RUN, 'live62.json'); cp.execFileSync('python3', [path.resolve(__dirname, '../../livetest/mk_62_bfd.py'), FIX]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate: '2029-04-21' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: FIX }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const pg = await (await b.newContext({ viewport: { width: 1600, height: 1000 } })).newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto(U + '/'); await sleep(4500);
  const load = n => pg.evaluate(n => new Promise(ok => YG.loadMod(n, () => ok(!!YG.mods[n]))), n);
  // ── coffer ──
  ok('cf-load', await load('coffer'), 'mod-coffer loads');
  const cf = await pg.evaluate(() => { const d = YG.data(), M = YG.mods.coffer.model(d); return { n: M.mo.length, jan: (M.mo.filter(m => m.k === '2029-01')[0] || {}).deal, typ: M.typ, proj: M.proj, ratio: M.ratio, red: M.red, h: YG.mods.coffer.html(d).length,
    none: YG.mods.coffer.html(Object.assign({}, d, { finance: null })), short: YG.mods.coffer.model(Object.assign({}, d, { finance: Object.assign({}, d.finance, { hist: [['2028-07-31', 10.9e6]] }) })) }; });
  ok('cf-months', cf.n === 10, '10 months Jul–Apr (got ' + cf.n + ')');
  ok('cf-deal', cf.jan === true, 'January marked as a transfer month');
  ok('cf-typ', cf.typ < 0 && cf.typ > -1.5e6, 'ordinary month is a small loss (' + cf.typ + ')');
  ok('cf-proj', cf.proj > 10e6 && cf.proj < 12.6e6, 'season-end projection below now (' + cf.proj + ')');
  ok('cf-ratio', cf.ratio > 60 && cf.ratio < 160, 'wages ÷ income without transfer money (' + cf.ratio + '%)');
  ok('cf-none', cf.none === '', 'no finance read → nothing');
  ok('cf-short', cf.short && cf.short.proj == null && cf.short.typ == null, 'one month only → no projection, no typical month');
  await pg.evaluate(() => YG.navGo('market')); await sleep(2500);
  const mk = await pg.evaluate(() => { const c = document.getElementById('yk-fin'); return c ? { t: c.querySelector('.yk-h').textContent, k: c.querySelectorAll('.cf-k').length, calc: !!c.querySelector('[data-ykbuy]') } : null; });
  ok('cf-card', mk && /구단 금고/.test(mk.t) && mk.k >= 5 && mk.calc, '이적시장 card = 💷 구단 금고 with the calculator inside');
  await pg.click('[data-cfsc="up"]'); await sleep(300);
  ok('cf-sc', await pg.evaluate(() => /약 /.test((document.querySelector('.cf-next .cf-nb') || {}).textContent || '')), 'scenario chip switches to a range');
  // ── med ──
  ok('md-load', await load('med'), 'mod-med loads');
  const md = await pg.evaluate(() => { const M = YG.mods.med; return { a: M.durDays('2~3주'), b: M.durDays('3개월'), c: M.durDays('며칠'), e: M.durDays('2-3 weeks'), f: M.durDays('') }; });
  ok('md-dur', md.a === 21 && md.b === 90 && md.c === 4 && md.e === 21 && md.f == null, 'duration text → days ' + JSON.stringify(md));
  await pg.evaluate(() => YG.navGo('training')); await sleep(2500);
  const tr = await pg.evaluate(() => { const c = document.getElementById('md-card'); if (!c) return null; return { rows: [...c.querySelectorAll('.md-r:not(.md-hd)')].map(r => r.textContent), cal: c.querySelectorAll('.md-m').length, now: (c.querySelector('.md-now') || {}).textContent || '' }; });
  ok('md-card', tr && tr.rows.length === 3, '3 players back within 21 days (' + (tr && tr.rows.length) + ')');
  ok('md-cap', tr && /Andy Cook.*25′/.test(tr.rows[0]) && /Morgan.*45′/.test(tr.rows[1]) && /Platt.*60′/.test(tr.rows[2]), 'caps 25/45/60 by sharpness');
  ok('md-cal', tr && tr.cal === 10, 'calendar Jul–Apr');
  ok('md-now', tr && /Kavanagh/.test(tr.now) && /Neufville/.test(tr.now), 'current injuries line');
  const r3 = await pg.evaluate(() => YG.mods.med.cap(YG.data(), 'Andy Cook'));
  ok('md-r3', r3 === 25, 'same cap for 🔄 다음 3경기 선발 계획');
  // tracked return: an injured player who is no longer in the active list gets today's date as the day he came back
  const tk = await pg.evaluate(() => { const d = JSON.parse(JSON.stringify(YG.data())); YG.mods.med.card(d, []); const d2 = JSON.parse(JSON.stringify(d)); d2.medical.log.forEach(x => { if (x.player === 'Calum Kavanagh') x.active = false; }); d2.squad.forEach(p => { if (p.name === 'Calum Kavanagh') { p.injured = false; p.sharp = 48; } }); YG.mods.med.card(d2, []); return (YG.mods.med._last.filter(x => x.name === 'Calum Kavanagh')[0] || {}).cap; });
  ok('md-track', tk === 25, 'a healed player seen injured before gets a cap (' + tk + ')');
  // ── manager h2h ──
  ok('mh-load', await load('mgrh2h'), 'mod-mgrh2h loads');
  const mh = await pg.evaluate(() => {
    const base = YG.data(), M = YG.mods.mgrh2h, d = JSON.parse(JSON.stringify(base)); localStorage.removeItem(YG.careerKey(d, 'mgrh2h'));
    const play = (date, opp, hs, as, mgr) => { d.lastMatch = { done: true, date: date, home: d.club, away: opp, hs: String(hs), as: String(as), mineHome: true, hMgr: 'Graham Alexander', aMgr: mgr }; M.tick(d); };
    play('2028-09-01', '위건', 1, 2, 'Lukas Brenner'); play('2028-11-02', '위건', 2, 0, 'Lukas Brenner'); play('2029-01-27', '헐', 1, 3, 'Lukas Brenner');
    play('2029-02-10', '레스터', 0, 0, ''); play('2029-02-10', '레스터', 0, 0, '');
    const m1 = M.model(d); const one = m1.big[0];
    play('2029-03-01', '카디프', 1, 1, 'Marco Ferrante'); play('2029-02-20', '카디프', 2, 2, 'Marco Ferrante');   // replay of an unsaved match: FM's last match is earlier → the later one goes
    const m2 = M.model(d);
    d.next = [{ date: '2029-05-01', opp: '헐' }];
    return { big: m1.big.length, n: one && one.n, rec: one && [one.w, one.dr, one.l].join('-'), clubs: one && one.clubs.join('>'), total2: m2.total, fer: (m2.all.filter(x => x.mgr === 'Marco Ferrante')[0] || {}).n, nx: (M.next(d) || {}).text || '', html: M.html(d) };
  });
  ok('mh-rec', mh.big === 1 && mh.n === 3 && mh.rec === '1-0-2' && mh.clubs === '위건>헐', 'one manager across two clubs ' + JSON.stringify([mh.big, mh.n, mh.rec, mh.clubs]));
  ok('mh-skip', mh.total2 === 4, 'empty manager name skipped; replay dropped the later match (' + mh.total2 + ')');
  ok('mh-next', /Lukas Brenner/.test(mh.nx) && /위건 때/.test(mh.nx), 'next-match reunion line: ' + mh.nx);
  ok('mh-html', /제일 까다로운|제일 많이/.test(mh.html), 'tiles render');
  await pg.evaluate(() => { localStorage.setItem('yagobi.rv.tab', 'mgr'); YG.navGo('rival'); }); await sleep(2500);
  ok('mh-tab', await pg.evaluate(() => !!document.querySelector('#view-rival .mh-card') && !!document.querySelector('[data-rvtab="club"]')), '기록실 › 라이벌 › 감독 맞대결 tab');
  await pg.click('[data-rvtab="club"]'); await sleep(1500);
  ok('mh-back', await pg.evaluate(() => !document.querySelector('#view-rival .mh-card') && localStorage.getItem('yagobi.rv.tab') === 'club'), 'back to 구단 라이벌');
  // ── goal clip ──
  ok('gc-load', await load('goalclip'), 'mod-goalclip loads');
  const gc = await pg.evaluate(() => {
    const G = YG.mods.goalclip._, B = '0123456789abcdefghijklmnopqrstuvwxyz', Q = v => { let q = Math.round(Math.max(-0.1, Math.min(1.1, v)) * 1000) + 100; return B[Math.floor(q / 36)] + B[q % 36]; };
    const fr = []; for (let i = 0; i < 20; i++) { const t = i / 19; let s = Q(0.5 + 0.5 * t) + Q(0.5);
      for (let k = 0; k < 10; k++) s += '0' + '0' + B[k + 2] + Q(0.6 + 0.02 * k + 0.2 * t) + Q(0.1 + 0.08 * k);   // attackers (kit 0)
      for (let k = 0; k < 10; k++) s += '1' + '0' + B[k + 2] + Q(0.85 + 0.01 * k) + Q(0.1 + 0.08 * k);              // defenders deep (kit 1)
      fr.push([i * 250, s]); }
    const C = G.decode({ f: fr, pal: ['8a1538ffc72c', '1f4fa3ffffff'] }), T = G.teams(C);
    return { n: C.fr.length, p: C.fr[0].p.length, bx0: C.fr[0].bx, bxL: C.fr[19].bx, sc: T && T.scorer, cn: T && T.conceder, col: C.pal[0].bg };
  });
  ok('gc-decode', gc.n === 20 && gc.p === 20 && Math.abs(gc.bx0 - 0.5) < 0.002 && Math.abs(gc.bxL - 1) < 0.002 && gc.col === '#8a1538', 'packed frames decode ' + JSON.stringify(gc));
  ok('gc-teams', gc.sc === 0 && gc.cn === 1, 'the deeper kit defended the goal the ball ends in');
  const st = await pg.evaluate(() => { const d = YG.data(), r = { date: '2029-04-14', home: d.club, away: '위건' }; localStorage.removeItem('yagobi.gclip.idx'); const a = YG.mods.goalclip.strip(d, r); const I = {}; I[YG.mods.goalclip._.mkey(r.home, r.away, r.date)] = 2; localStorage.setItem('yagobi.gclip.idx', JSON.stringify(I)); return [a, YG.mods.goalclip.strip(d, r)]; });
  ok('gc-strip', st[0] === '' && /골 2D 다시 보기/.test(st[1]), 'report line only for matches with clips');
  // tick: switch off → one on=0 request; no match → no request
  const tq = await pg.evaluate(async () => { const seen = []; const f0 = window.fetch; window.fetch = (u, o) => { seen.push(String(u)); return Promise.resolve({ ok: true, json: () => ({ on: false, max: 0, clips: [] }) }); };
    const d = JSON.parse(JSON.stringify(YG.data())); YG.mods.goalclip.tick(d); const idle = seen.length;
    localStorage.setItem('yagobi.pop.gclip', 'off'); d.liveMatch = { match: { live: true, done: false, home: d.club, away: '위건', date: '2029-04-21' } }; YG.mods.goalclip.tick(d); YG.mods.goalclip.tick(d);
    localStorage.removeItem('yagobi.pop.gclip'); YG.mods.goalclip.tick(d); await new Promise(r => setTimeout(r, 50)); window.fetch = f0; return { idle, seen }; });
  ok('gc-tick', tq.idle === 0 && tq.seen.filter(u => /on=0/.test(u)).length === 1 && tq.seen.some(u => /on=1(&pho=\d)?(&film=\d)?&since=0/.test(u)), 'polling follows the switch ' + JSON.stringify(tq.seen));
  // settings switch present
  ok('gc-set', await pg.evaluate(() => new Promise(ok => { try { YG.openSettings('match'); } catch (e) { } setTimeout(() => ok(!!document.querySelector('[data-nskey="gclip"]') || /골 2D 다시 보기/.test(document.body.innerHTML)), 1500); })), '설정 › 경기 중 switch');
  ok('errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'no page errors');
  await b.close(); srv.kill();
  const bad = rows.filter(r => !r[1]); rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  console.log('p62: ' + (rows.length - bad.length) + '/' + rows.length); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
