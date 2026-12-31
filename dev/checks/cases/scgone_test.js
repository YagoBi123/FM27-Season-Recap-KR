// r12-map: generated scout fixtures, test the actual map and entry points.
// 🔄 후보 변화 알림 (sc-chg-v1) + ✈️ 임대 영입 (loan-in-v1), jacob 12-12 업그레이드 찾기 ①②. Same fictional fixture as scup_test.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], SHOTS = process.argv[3] || '', PORT = +(process.env.PORT || 27361);   // usage: node scchg_test.js <live> [shotdir]
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'scgone-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASEF = require('./r12_scout_fixture.cjs').writeScoutFixture(RUN); const BASE = JSON.parse(fs.readFileSync(BASEF, 'utf8'));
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
const MK = Object.assign({}, BASE.market || {}, { transferBudget: '£15M', transferBudgetRaw: 15000000 });
let BUMP = 0; const CTL = (sco, gd, srch) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: BUMP++, patch: { squad: SQ, scouting: sco, scoutSearch: srch || [], stats: STATS, market: MK, gameDate: gd, season: '2028/29', seasonComplete: false } }));
const SRCH = [C(201, 'Search Guy', 16, { valueMin: '£1M', valueMax: '£1.5M', rating: 7.3, goals: 12 })];
CTL(SCO, '2028-08-12', SRCH);
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } }); process.on('unhandledRejection', e => { console.log('FAIL crash · ' + String(e).slice(0, 300)); process.exit(1); });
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
  const scout = async (pg, slot, pur) => {
    await pg.evaluate(([s,p])=>{YG.state.scSlot=s;YG.state.scPurpose=p;YG.state.scUnder=false;YG.navGo('scout@rank');YG.renderScout();},[slot,pur]);
    await pg.waitForFunction(([s,p])=>YG.mods.scchg && document.querySelector('#view-scout [data-sm-purpose]')?.value===p && document.querySelector('#view-scout [data-sm-slot].sm-on')?.dataset.smSlot===s,[slot,pur]);
    await pg.evaluate(()=>YG.renderScout()); await sleep(400);
  };
  async function expandRows(page){
    await page.evaluate(()=>{
      const rows=()=>[...document.querySelectorAll('#view-scout .sm-table [data-sm-row]')].map(x=>x.dataset.smRow);
      for(let i=0;i<5;i++){
        const more=document.querySelector('#view-scout .sm-table [data-sm-expand]:not([disabled])');
        if(!more)return;
        const old=rows();more.click();
        const next=rows();
        if(next.length<=old.length||next.length>Math.min(60,old.length+12)||old.some((k,j)=>k!==next[j]))
          throw Error('목록을 펼칠 때 앞선 후보나 순서가 바뀌었어요.');
      }
      throw Error('한 지도에서 60명을 넘게 펼치고 있어요.');
    });
  }
  const listNames=async pg=>{
    await expandRows(pg);
    return pg.evaluate(()=>Array.from(document.querySelectorAll('#view-scout [data-sm-row] [data-sm-pick]'),b=>b.textContent.trim()));
  };
  const fit = (pg, sel) => pg.evaluate(s => { const c = document.querySelector(s); if (!c) return { ok: false, why: 'none' }; const r = c.getBoundingClientRect();
    const out = [...c.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); });
    const tiny = [...c.querySelectorAll('*')].filter(x => x.childElementCount === 0 && !x.closest('svg') && x.textContent.trim() && getComputedStyle(x).display !== 'none' && parseFloat(getComputedStyle(x).fontSize) < 12);
    return { ok: r.width > 200 && !out.length && !tiny.length, w: Math.round(r.width), h: Math.round(r.height), out: out.slice(0, 3).map(x => x.className + ':' + x.textContent.slice(0, 20)), tiny: tiny.slice(0, 4).map(x => x.tagName+'.'+x.className+' '+getComputedStyle(x).fontSize+' '+x.textContent.trim().slice(0,20)) }; }, sel);



  const pg = await open(1600);
  const STK = await pg.evaluate(() => (YG.scSlots(YG.state.data).filter(s => s.group === 'ST')[0] || {}).k);
  await scout(pg, STK, 'now');
  const N0 = await listNames(pg);
  ok('day 1: Mid Two + Search Guy recommended', N0.includes('Mid Two') && N0.includes('Search Guy'), N0.join(','));
  ok('day 1: no ✈️ chip, 새로고침 button in the scan bar', await pg.evaluate(() => !document.querySelector('#view-scout .sc-gone') && !!document.querySelector('#view-scout [data-scfresh]')), '');
  await sleep(600);   // mod-pool writes its record
  // day 2: Mid Two shows a new club in FM's list, Search Guy left FM's search screen (kept 7 days), Pricey Star signed elsewhere by FM news
  const S2 = SCO.map(x => Object.assign({}, x)); S2.find(x => x.name === 'Mid Two').club = '다른 FC';
  CTL(S2, '2028-08-19', []); await pg.evaluate(() => { window.__gd = '2028-08-19'; });
  for (let i = 0; i < 40; i++) { await sleep(300); if (await pg.evaluate(() => YG.state.data.gameDate === '2028-08-19')) break; }
  await scout(pg, STK, 'now');
  const N1 = await listNames(pg);
  ok('day 2: Mid Two (club changed in FM list) out of 추천 at once', !N1.includes('Mid Two'), N1.join(','));
  ok('day 2: Search Guy still kept (7-day rule) before 새로고침', N1.includes('Search Guy'), N1.join(','));
  // FM inbox news
  await pg.evaluate(() => YG.xferLearn({ date: '2028-08-19', items: [{ id: 'm1', title: 'Pricey Star, 레스터와의 계약에 합의', body: '' }, { id: 'm2', title: '레스터, Cheap Gem를 (대외 발표)', body: '' }, { id: 'm3', title: 'Unlucky Nine 이적 제의 거절', body: '' }, { id: 'm4', title: 'Rono Middle, 레스터와의 계약에 합의', body: '' }] }));
  await scout(pg, STK, 'now');
  const N2 = await listNames(pg);
  ok('mail: Pricey Star (계약에 합의 with another club) out', !N2.includes('Pricey Star'), N2.join(','));
  ok('mail: Cheap Gem (대외 발표) out', !N2.includes('Cheap Gem'), N2.join(','));
  ok('mail: Unlucky Nine (rejected bid news) stays', N2.includes('Unlucky Nine'), N2.join(','));
  const TA = await pg.evaluate(() => { const k = Object.keys(localStorage).find(k => /^yagobi\.sctaken\./.test(k)); return k ? JSON.parse(localStorage.getItem(k)) : null; });
  ok('mail: our own player (Middle) not stored as taken', TA && !TA['Rono Middle'] && TA['Pricey Star'] && TA['Pricey Star'].c === '레스터', JSON.stringify(TA));
  const chip = await pg.evaluate(() => { const c = document.querySelector('#view-scout .sc-gone'); return c ? c.textContent + '|' + c.title : ''; });
  ok('✈️ chip counts 3 and names where they went', /다른 팀 이적 3명 뺌/.test(chip) && /Pricey Star → 레스터/.test(chip) && /Mid Two → 다른 FC/.test(chip), chip);
  // Fable cases: rumour / offer titles, a surname-only mail when two pool men share it, a collapsed deal, a December pre-contract
  await pg.evaluate(() => YG.xferLearn({ date: '2028-08-19', items: [{ id: 'r1', title: 'Mid One, 레스터로 이적설', body: '' }, { id: 'r2', title: '레스터, Kav Twin를 영입 추진', body: '' }, { id: 'r3', title: 'Twin, 번리와의 계약에 합의', body: '' }] }));
  const TA2 = await pg.evaluate(() => JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /^yagobi\.sctaken\./.test(k)))));
  ok('Fable: rumour (이적설) and 영입 추진 not learned', !TA2['Mid One'] && !TA2['Kav Twin'], JSON.stringify(TA2));
  const twin = await pg.evaluate(() => { const M = YG.scModel(YG.state.data); return M.list.filter(x => /Twin$/.test(x.name)).map(x => x.name + ':' + !!x.moved); });
  ok('Fable: surname-only mail hides the one pool man with it, not others', twin.length >= 1 && (twin.length > 1 ? twin.every(t => /:false$/.test(t)) : twin[0] === 'Kav Twin:true'), twin.join(','));
  await pg.evaluate(() => YG.xferLearn({ date: '2028-08-19', items: [{ id: 'c1', title: 'Twin의 번리 이적 무산', body: '' }] }));
  const twin2 = await pg.evaluate(() => { YG.state.scM = null; const M = YG.scModel(YG.state.data); const x = M.list.find(x => x.name === 'Kav Twin'); return x ? !!x.moved : null; });
  ok('Fable: 무산 mail ends the mark (tombstone)', twin2 === false, String(twin2));
  const due = await pg.evaluate(() => [YG.scPreDue('2028-12-10'), YG.scPreDue('2029-02-01')]);
  ok('Fable: pre-contract due = next 7/1 (Dec → next year)', due[0] === '2029-07-04' && due[1] === '2029-07-04', due.join(','));
  // 오늘의 답 / other readers of scRank
  await pg.evaluate(()=>{
    YG.state.scTab='today';YG.renderScout();
  });
  await expandRows(pg);
  const recommendation=await pg.evaluate(()=>{
    const root=document.querySelector('#view-scout [data-sm-list=rec]');
    const items=Array.from(root.querySelectorAll('.sm-map,.sm-file,.sm-table'));
    if(items.length!==3||!root.querySelector('[data-sm-row]'))throw Error('no recommendation results');
    return items.map(n=>n.textContent).join(' ');
  });
  ok('오늘 할 일 never names the 3', !/Pricey Star|Cheap Gem|Mid Two/.test(recommendation.replace(/✈️[^]*?뺌/, '')), '');
  // pool tab keeps them with the chip, detail explains
  const det = await pg.evaluate(() => { const M = YG.scModel(YG.state.data); const x = M.list.find(x => x.name === 'Pricey Star'); return x && x.moved ? JSON.stringify(x.moved) : ''; });
  ok('Pricey Star kept in the pool as moved → 레스터', /레스터/.test(det), det);
  // 🔄 새로고침
  await pg.evaluate(() => { YG.state.scTab = 'rank'; YG.renderScout();  }); await sleep(400);
  const refresh=async()=>{
    const summary=pg.locator('#view-scout .sm-scan:not([open]) > summary');
    if(await summary.count())await summary.click();
    await pg.locator('#view-scout .ez-scan [data-scfresh]').click();
    await pg.locator('#view-scout .sc-fresh-ok').waitFor();
  };
  await refresh();
  const N3 = await listNames(pg), msg = await pg.evaluate(() => (document.querySelector('#view-scout .sc-fresh-ok') || {}).textContent || '');
  ok('새로고침: Search Guy (old FM screen) dropped', !N3.includes('Search Guy'), N3.join(','));
  ok('새로고침: one-line result says what it did', /다시 읽었어요/.test(msg) && /예전 화면 1명 뺌/.test(msg) && /다른 팀 이적 3명/.test(msg), msg);
  if (SHOTS) { await (await pg.$('#view-scout .sc-head')).screenshot({ path: path.join(SHOTS, 'gone-head-1600.png') }); await pg.screenshot({ path: path.join(SHOTS, 'gone-1600.png') }); }
  // Search Guy comes back when FM shows him again on a later day
  CTL(S2, '2028-08-20', SRCH); await pg.evaluate(() => { window.__gd = '2028-08-20'; });
  for (let i = 0; i < 40; i++) { await sleep(300); if (await pg.evaluate(() => YG.state.data.gameDate === '2028-08-20')) break; }
  await scout(pg, STK, 'now');
  ok('Search Guy back once FM lists him again', (await listNames(pg)).includes('Search Guy'), '');
  // layout
  for (const W of [1280, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await refresh();
    await pg.locator('#view-scout .sm-scan[open] > summary').click(); await sleep(400);
    const f = await pg.evaluate(() => { const h = document.querySelector('#view-scout .sc-head'), r = h.getBoundingClientRect(); const bad = [...h.querySelectorAll('.sm-nav > *, .sm-slots > *, .sm-filters > *')].filter(x => { const q = x.getBoundingClientRect(); return q.right > r.right + 1 || q.height > 60; }); const tiny = [...h.querySelectorAll('.sm-nav *, .sm-slots *, .sm-filters *')].filter(x => x.getBoundingClientRect().width && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 12); return { ok: !bad.length && !tiny.length, h: Math.round(r.height), bad: bad.map(x => x.className), tiny: tiny.slice(0, 4).map(x => x.tagName+'.'+x.className+' '+getComputedStyle(x).fontSize+' '+x.textContent.trim().slice(0,20)) }; });
    ok('layout ' + W + ' head fits, no text < 12px', f.ok && f.h < 200, JSON.stringify(f));
    if (SHOTS) await (await pg.$('#view-scout .sc-head')).screenshot({ path: path.join(SHOTS, 'gone-head-' + W + '.png') }); }
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  let f = 0; rows.forEach(r => { if (!r[1]) f++; console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + (r[2] ? ' · ' + r[2] : '')); });
  console.log(f ? f + ' FAIL' : 'ALL PASS ' + rows.length); await b.close(); process.exit(f ? 1 : 0);
})();
