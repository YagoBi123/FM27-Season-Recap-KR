// ⚖️ 선수 비교 (cmp-v2, jacob 12-12 "우리팀선수랑 다른팀선수 · 다른팀 선수 둘"). Same Fictional fixture as scchg_test.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const portOnly=/^\d+$/.test(process.argv[3]||'');
const LIVE = process.argv[2], SHOTS = portOnly?'':process.argv[3] || '', PORT = +(portOnly?process.argv[3]:process.env.PORT || 27352);   // usage: node cmp_test.js <live> [shotdir]
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cmp-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASEF = require('./r12_fixtures.cjs').file('desk'); const BASE = JSON.parse(fs.readFileSync(BASEF, 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Finishing', 'Composure', 'OffTheBall', 'Movement', 'FirstTouch', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Anticipation', 'Decisions', 'Passing', 'Vision', 'Teamwork', 'Bravery', 'Balance', 'Agility', 'Concentration', 'Determination', 'Flair', 'LongShots', 'Crossing', 'Marking', 'Tackling', 'Positioning'];
const AT = b => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + (j % 3) - 1)); }); return o; };
// our squad: values, minutes, contracts (2028/29 summer window), xG via stats.players
const P = { 'Rumi Wingtest': { age: 28, pos: 'RW', minutes: 3100, apps: 40, starts: 38, goals: 14, rating: 7.32, contract: '2029-06-30', valueMin: '£3M', valueMax: '£4.5M', xg: 8.1 },
  'Dano Centretest': { age: 34, pos: 'ST', minutes: 2300, apps: 33, starts: 26, goals: 11, rating: 7.05, contract: '2029-12-31', valueMin: '£300K', valueMax: '£600K', xg: 10.2 },
  'Naru Loanbench': { age: 25, pos: 'ST', minutes: 520, apps: 14, starts: 4, goals: 2, rating: 6.71, contract: '2029-06-30', valueMin: '£4M', valueMax: '£6M', xg: 2.4 },
  'Rono Middle': { age: 21, pos: 'CM', minutes: 3000, apps: 41, starts: 39, goals: 3, rating: 7.41, contract: '2032-01-31', valueMin: '£2M', valueMax: '£3M', xg: 2.1 },
  'Mino Reserve': { age: 20, pos: 'ST', minutes: 2600, apps: 38, starts: 30, goals: 12, rating: 7.22, contract: '2031-01-31', valueMin: '£1.5M', valueMax: '£2.5M', xg: 11.0 },
  'Binu Creator': { age: 24, pos: 'AMC', minutes: 2900, apps: 38, starts: 35, goals: 8, rating: 7.1, contract: '2031-06-30', valueMin: '£2M', valueMax: '£3M', xg: 7.5 } };
const SQ = BASE.squad.map((p, i) => { const x = P[p.name] || {}; const q = Object.assign({}, p, { attrs: AT(11), minutes: p.minutes || 900 + i * 60, apps: p.apps || 12, starts: p.starts || 8, valueMin: p.valueMin || '£400K', valueMax: p.valueMax || '£800K' }, x); delete q.xg; return q; });
const STATS = Object.assign({}, BASE.stats || {}, { club: BASE.club, players: SQ.map(p => ({ name: p.name, id: p.id, s: { xg: (P[p.name] || {}).xg != null ? P[p.name].xg : Math.max(0, (p.goals || 0) - 0.5), xa: 1 } })) });
// candidates for ST and RW: price vs quality spread, one cheap good one (저평가), one unlucky forward, one clearly worse cheap one
const C = (id, name, b, extra) => Object.assign({ id, name, club: '테스트 FC', nation: '잉글랜드', division: 'EFL 리그 원', pos: 'ST (C)', group: 'ST', age: 25, apps: 30, starts: 28, goals: 9, assists: 3, minutes: 2400, rating: 7.0, valueMin: '£2M', valueMax: '£3M', contract: '2030-06-30', wage: 9000, attrs: AT(b), st: { xg: 9.5 } }, extra || {});
const SCO = [C(101, 'Pricey Star', 16, { valueMin: '£9M', valueMax: '£12M', wage: 30000, rating: 7.4, goals: 15, st: { xg: 14 } }), C(102, 'Cheap Gem', 15, { valueMin: '£500K', valueMax: '£900K', wage: 5000, rating: 7.3, goals: 13, age: 22, st: { xg: 12 } }),
  C(103, 'Unlucky Nine', 14, { valueMin: '£1.5M', valueMax: '£2.2M', goals: 5, st: { xg: 10.4 }, rating: 7.0 }), C(104, 'Mid One', 13, { valueMin: '£2M', valueMax: '£3M' }), C(105, 'Mid Two', 13, { valueMin: '£3M', valueMax: '£4M', wage: 14000 }),
  C(106, 'Cheap Weak', 7, { valueMin: '£100K', valueMax: '£200K', wage: 2000, rating: 6.4, goals: 2, st: { xg: 3 } }), C(107, 'No Price', 13, { valueMin: null, valueMax: null, wage: null }),
  C(108, 'Wing Fair', 14, { pos: 'AM (R)', group: 'W', valueMin: '£2M', valueMax: '£3M' }), C(109, 'Wing Cheap', 15, { pos: 'AM (R)', group: 'W', valueMin: '£600K', valueMax: '£1M', age: 21 }),
  C(110, 'Kav Twin', 11, { age: 30, goals: 11, minutes: 2300, apps: 33, rating: 7.05, st: { xg: 10.2 } }),
  C(111, 'Loan Kid', 15, { age: 20, minutes: 600, apps: 9, starts: 4, valueMin: '£18M', valueMax: '£22M' }), C(112, 'Cheap Kid', 14, { age: 20, minutes: 500, apps: 7, starts: 3, valueMin: '£100K', valueMax: '£200K' }),
  C(113, 'Busy Kid', 15, { age: 21, minutes: 2500, apps: 30, starts: 28, valueMin: '£18M', valueMax: '£22M' })];   // scout-up: one man shaped like Centretest (🧬 ≥65%)
SCO.push(C(130, 'Blind Wing', 12, { pos: 'AM (L)', group: 'W', attrs: null, src: 'world' }));
const GKA = { Reflexes: 15, Handling: 13, OneOnOnes: 14, CommandOfArea: 12, AerialReach: 13, Kicking: 11, Throwing: 12, Communication: 12, RushingOut: 10, TendencyToPunch: 8, Eccentricity: 6, Decisions: 13, Positioning: 14, Concentration: 13, Anticipation: 12, Pace: 9, Acceleration: 10, Agility: 13, Composure: 12, Determination: 14, Bravery: 13, Passing: 10, FirstTouch: 9, Technique: 8 };
SCO.push(C(131, 'Keeper Two', 13, { pos: 'GK', group: 'GK', attrs: GKA }));
const MK = Object.assign({}, BASE.market || {}, { transferBudget: '£15M', transferBudgetRaw: 15000000 });
const CTL = (sco, gd) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: gd === '2028-08-12' ? 0 : 1, patch: { squad: SQ, scouting: sco, stats: STATS, market: MK, gameDate: gd, season: '2028/29', seasonComplete: false } }));
CTL(SCO, '2028-08-12');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } }); process.on('unhandledRejection', e => { rows.forEach(r => console.log(r[1] ? 'ok' : 'FAIL', r[0])); console.log('FAIL crash · ' + String(e).slice(0, 300)); process.exit(1); });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (W) => {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 }, deviceScaleFactor: SHOTS ? 2 : 1 }); pg.on('pageerror', e => errs.push(W + ': ' + String(e)));
    await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.uiskin','claude-classic');` + (process.env.THEME ? `localStorage.setItem('yagobi.theme','${process.env.THEME}');` : ''));
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club && YG.state.data.gameDate === (window.__gd || '2028-08-12'))).catch(() => false)) break; }
    await pg.evaluate(() => document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()));
    return pg;
  };
  const fit = (pg, sel) => pg.evaluate(s => { const c = document.querySelector(s); if (!c) return { ok: false, why: 'none' }; const r = c.getBoundingClientRect();
    const out = [...c.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); });
    const tiny = [...c.querySelectorAll('*')].filter(x => x.childElementCount === 0 && !x.closest('svg') && x.textContent.trim() && getComputedStyle(x).display !== 'none' && parseFloat(getComputedStyle(x).fontSize) < 11);
    return { ok: r.width > 200 && !out.length && !tiny.length, w: Math.round(r.width), h: Math.round(r.height), out: out.slice(0, 3).map(x => x.className + ':' + x.textContent.slice(0, 20)), tiny: tiny.slice(0, 3).map(x => x.textContent.trim().slice(0, 20)) }; }, sel);



  const pg = await open(1280);
  // The squad tab retains the four-way comparison. The map has a separate inline view.
  const cmp = async () => {
    await pg.evaluate(()=>YG.navGo('squad@list'));
    await pg.locator('#v6sub [data-v6tab="scout@cmp"]').click();
    await pg.locator('#view-scout .cmp-top [data-cmpq]').waitFor();
    await pg.evaluate(()=>document.fonts.ready.then(()=>true));
  };
  await pg.evaluate(() => { YG.state.scCmp = ['-']; }); await cmp();
  // fill3-v1: nobody picked → the closest pair of our squad is already compared, with the way to add others above it
  for (let i = 0; i < 20 && !await pg.evaluate(() => !!document.querySelector('#view-scout .f3-cp')); i++) await sleep(200);
  ok('C1 nobody picked: first pair already compared, says how to add', await pg.evaluate(() => { const v = document.querySelector('#view-scout'); return v.querySelectorAll('.f3-cr').length >= 2 && !!v.querySelector('[data-cmppair]') && /검색칸/.test(v.querySelector('.cmp-note').textContent); }));
  await pg.fill('#view-scout [data-cmpq]', 'pric'); await sleep(250);
  const res = await pg.evaluate(() => document.querySelector('#view-scout .cmp-res').textContent);
  ok('C2 search finds another club\'s player by part of the name', /Pricey Star/.test(res), res.slice(0, 80));
  await pg.keyboard.press('Enter'); await sleep(500);
  ok('C2 Enter adds him, search box keeps focus', (await pg.evaluate(() => [...document.querySelectorAll('.cmp-pick')].map(x => x.textContent).join('|'))).includes('Star') && await pg.evaluate(() => document.activeElement && document.activeElement.hasAttribute('data-cmpq')));
  // ⚖️ 담기 from our squad's player drawer
  await pg.evaluate(() => YG.openPlayer ? YG.openPlayer('Mino Reserve') : null); await sleep(300);
  const drawer=pg.locator('#drawerCard [data-cmpadd="i1021"]').first();
  await drawer.click();
  await pg.waitForFunction(()=>YG.state.scCmp?.includes('i1021'));
  const n2 = await pg.evaluate(() => (YG.state.scCmp || []).filter(k => k && k !== '-').length);
  ok('C3 ⚖️ 담기 from the squad adds our player (2 picked) + toast', n2 === 2 && /비교에 담았어요/.test(await pg.evaluate(() => (document.getElementById('toasts') || document.body).textContent)), 'n=' + n2);
  await pg.evaluate(() => { const d = document.getElementById('drawerClose'); if (d) d.click(); });
  await cmp();
  const v = await pg.evaluate(() => { const q = s => document.querySelectorAll('#view-scout ' + s).length; return { hero: q('.cmp-pc'), vs: q('.cmp-vs'), say: (document.querySelector('#view-scout .cmp-say') || {}).textContent || '', radar: q('.cmp-radar polygon[style]'), spot: q('.cmp-sp.on'), fit: q('.cmp-fit'), money: q('.cmp-mrow'), bf: q('.cmp-bf'), st: q('.cmp-tb tr'), more: q('.cmp-more > div') }; });
  ok('C4 one screen: 2 hero cards + VS, 비서 line (지금 당장 · 3년 뒤)', v.hero === 2 && v.vs === 1 && /지금 당장/.test(v.say) && /3년 뒤/.test(v.say), v.say.slice(0, 90));
  ok('C4 radar 2 shapes, pitch marks them, 2 fit rows, money rows ≥3', v.radar === 2 && v.spot >= 1 && v.fit === 2 && v.money >= 3, JSON.stringify(v));
  ok('C4 차이 큰 능력치 rows 2–8, season table, 더 볼 것 per player', v.bf >= 2 && v.bf <= 8 && v.st >= 4 && v.more === 2, JSON.stringify(v));
  const fold = await pg.evaluate(() => { const dt = document.querySelector('#view-scout .cmp-card details'); return dt ? { open: dt.open, rows: dt.querySelectorAll('.cmp-fr').length } : null; });
  ok('C4 full attribute list folded (all rows inside)', fold && !fold.open && fold.rows >= 20, JSON.stringify(fold));
  // At capacity the owner now chooses whom to remove. A fifth pick
  // must never enter directly or displace someone on cancel.
  const offer=async name=>{
    await pg.fill('#view-scout [data-cmpq]',name);
    await pg.locator('#view-scout [data-cmppick]').first().waitFor();
    await pg.keyboard.press('Enter');
  };
  await offer('Cheap Gem'); await offer('Blind Wing');
  const keys=()=>pg.evaluate(()=>YG.state.scCmp.join(','));
  const full='i101,i1021,i102,i130';
  await offer('Mid One');
  await pg.locator('[data-cmpswap]').waitFor();
  ok('C5a fifth blocked until a choice',await keys()===full && await pg.locator('[data-cmpswap] [data-cmpout]').count()===4);
  await pg.click('[data-cmpcancel]');
  ok('C5b cancel leaves all four',await keys()===full && !await pg.$('[data-cmpswap]'));
  await offer('Mid One');
  await pg.click('[data-cmpswap] [data-cmpout="i101"]');
  await pg.waitForFunction(()=>YG.state.scCmp?.includes('i104'));
  const v4 = await pg.evaluate(() => ({ picks: document.querySelectorAll('#view-scout .cmp-pick').length, cols: getComputedStyle(document.querySelector('#view-scout .cmp-hero')).gridTemplateColumns.split(' ').length, tb: !!document.querySelector('#view-scout .cmp-card .cmp-tb'), swap: !document.querySelector('#view-scout [data-cmpq]').disabled && document.querySelector('#view-scout [data-cmpq]').placeholder.includes('교체'), names: [...document.querySelectorAll('.cmp-pick')].map(x => x.textContent).join('|'), say: document.querySelector('#view-scout .cmp-say').textContent }));
  ok('C5 never more than 4 (oldest selected for removal), 4 cards in a row, table mode, replacement search', v4.picks === 4 && v4.cols === 4 && v4.tb && v4.swap && !/Star/.test(v4.names) && await keys()==='i104,i1021,i102,i130', JSON.stringify(v4).slice(0, 160));
  ok('C6 a player without attributes is named in the 비서 line (성적으로만)', /능력치를 아직 못 봐서/.test(v4.say), v4.say.slice(-90));
  // keeper vs keeper: keeper axes
  await pg.evaluate(() => { const M = YG.scModel(YG.state.data), a = M.all.find(p => p.name === 'Keeper Two'), b = M.all.find(p => p.name === 'Tori Handsafe'); YG.mods.cmp.setPicks(YG.state.data, { state: YG.state }, [a.key, b.key]); }); await cmp();
  ok('C7 keepers compare on keeper groups (선방 · 핸들링)', await pg.evaluate(() => /선방/.test(document.querySelector('#view-scout .cmp-radar').textContent) && /핸들링/.test(document.querySelector('#view-scout .cmp-radar').textContent)));
  // ⚖️ on a ranking row adds without opening the player popup
  await pg.evaluate(() => { YG.mods.cmp.setPicks(YG.state.data, { state: YG.state }, []); YG.state.scSlot='ST'; YG.navGo('scout@rank'); });
  const rb=pg.locator('#view-scout [data-sm-row] [data-sm-compare]').first();
  await rb.waitFor();
  const picked=await rb.getAttribute('data-sm-compare');
  await rb.click(); await pg.waitForFunction(k=>YG.state.scCmp?.includes(k),picked);
  ok('C8 ⚖️ on a ranking row adds him, no player popup opens', await keys()===picked && !(await pg.$('.sc-ov')) && await pg.evaluate(() => (YG.state.scCmp || []).filter(k => k && k !== '-').length === 1));
  // persistence
  await pg.evaluate(() => { const M = YG.scModel(YG.state.data); YG.mods.cmp.setPicks(YG.state.data, { state: YG.state }, [M.all.find(p => p.name === 'Pricey Star').key, M.all.find(p => p.name === 'Naru Loanbench').key]); });
  await pg.reload(); for (let i = 0; i < 30; i++) { await sleep(300); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await pg.evaluate(() => { YG.state.scCmp = null; }); await cmp();
  ok('C9 picks survive a restart (careerKey cmp)', (await pg.evaluate(() => [...document.querySelectorAll('.cmp-pick')].map(x => x.textContent).join('|'))).includes('Loanbench'));
  const own = await pg.evaluate(() => document.querySelector('#view-scout .cmp-more').textContent);
  ok('C12 our own man is not told "싸게 데려올 기회" · gets 재계약 hint instead', !/싸게 데려올/.test(own) && /재계약/.test(own), own.slice(0, 160));
  // Fable 12-12: a ⚖️ press right after a restart (tab never drawn) keeps the saved picks
  await pg.reload(); for (let i = 0; i < 30; i++) { await sleep(300); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club && YG.mods && YG.mods.cmp)).catch(() => false)) break; if (i === 5) await pg.addScriptTag({ url: '/mod-cmp.js' }).catch(() => {}); }
  const keep = await pg.evaluate(() => { YG.state.scCmp = null; const M = YG.scModel(YG.state.data), k = M.all.find(p => p.name === 'Keeper Two').key; const r = YG.mods.cmp.add(YG.state.data, { state: YG.state }, k, M); return r.n; });
  ok('C13 ⚖️ after a restart adds to the saved picks (2 → 3), not over them', keep === 3, String(keep));
  await pg.evaluate(() => { const M = YG.scModel(YG.state.data); YG.mods.cmp.setPicks(YG.state.data, { state: YG.state }, [M.all.find(p => p.name === 'Pricey Star').key, M.all.find(p => p.name === 'Naru Loanbench').key]); }); await cmp();
  // widths
  for (const W of [1000, 1280, 1600, 1920]) {
    await pg.setViewportSize({ width: W, height: 1000 }); await sleep(300); await pg.evaluate(() => YG.renderScout()); await sleep(300);
    const f = await fit(pg, '#view-scout');
    ok('C10 ' + W + ': no box spills out, no text under 11px', f.ok, JSON.stringify(f).slice(0, 200));
    if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'cmp-' + W + '.png'), fullPage: true });
  }
  ok('C11 no page errors', !errs.length, errs.slice(0, 2).join(' | '));
  await b.close();
  rows.forEach(r => console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + (r[1] ? '' : ' · ' + (r[2] || ''))));
  const bad = rows.filter(r => !r[1]).length; console.log(bad ? bad + ' FAIL' : 'ALL PASS ' + rows.length); process.exit(bad ? 1 : 0);
})();
