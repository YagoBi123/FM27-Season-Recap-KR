// r12-map: generated scout fixtures, test the actual map and entry points.
// 🔄 후보 변화 알림 (sc-chg-v1) + ✈️ 임대 영입 (loan-in-v1), jacob 12-12 업그레이드 찾기 ①②. Same fictional fixture as scup_test.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], SHOTS = process.argv[3] || '', PORT = +(process.env.PORT || 27351);   // usage: node scchg_test.js <live> [shotdir]
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'scchg-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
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
const CTL = (sco, gd) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: gd === '2028-08-12' ? 0 : 1, patch: { squad: SQ, scouting: sco, stats: STATS, market: MK, gameDate: gd, season: '2028/29', seasonComplete: false } }));
CTL(SCO, '2028-08-12');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } }); process.on('unhandledRejection', e => { console.log('FAIL crash · ' + String(e).slice(0, 300)); process.exit(1); });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (W,day='2028-08-12') => {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 }, deviceScaleFactor: SHOTS ? 2 : 1 }); pg.on('pageerror', e => errs.push(W + ': ' + String(e)));
    await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.uiskin','claude-classic');` + (process.env.THEME ? `localStorage.setItem('yagobi.theme','${process.env.THEME}');` : ''));
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(gd => !!(window.YG && YG.state && YG.state.data && YG.state.data.club && YG.state.data.gameDate === gd),day).catch(() => false)) break; }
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


  // 🔄 후보 변화 알림 (sc-chg-v1) + ✈️ 임대 (loan-in-v1). usage: node scchg_test.js <live dir> [port] [shots dir]
  const pg = await open(1600);
  const STK = await pg.evaluate(() => (YG.scSlots(YG.state.data).filter(s => s.group === 'ST')[0] || {}).k);
  await scout(pg, STK, 'now');
  await pg.evaluate(() => { YG.state.scTab = 'today'; YG.renderScout(); }); await sleep(400);   // sc-rooms-v1: the card lives in ① 오늘 할 일
  const c1 = await pg.evaluate(() => { const c = document.querySelector('#view-scout .scg-card'); return c ? c.textContent : ''; });
  ok('① first visit: first card = one line ‘N명 기록 시작’ (chg-slim-v1)', /\d+명 기록 시작/.test(c1), c1.slice(0, 120));
  const store1 = await pg.evaluate(() => { const k = Object.keys(localStorage).filter(k => /^yagobi\.scchg\./.test(k))[0]; return k ? JSON.parse(localStorage.getItem(k)) : null; });
  ok('① snapshot saved under careerKey scchg, ≤150 men, size small', store1 && store1.cur && Object.keys(store1.cur.p).length >= 5 && Object.keys(store1.cur.p).length <= 150 && JSON.stringify(store1).length < 40000, store1 ? Object.keys(store1.cur.p).length + ' men · ' + JSON.stringify(store1).length + ' B' : 'none');
  // same day again: nothing
  await pg.evaluate(() => { YG.state.scM = null; YG.renderScout(); }); await sleep(300);
  ok('① same day, nothing changed → no card', !(await pg.$('#view-scout .scg-card')));
  // next game day with changes
  const S2 = SCO.map(x => Object.assign({}, x));
  const set = (n, o) => Object.assign(S2.find(x => x.name === n), o);
  set('Cheap Gem', { valueMin: '£1.5M', valueMax: '£2M' }); set('Mid One', { inj: true, injText: '햄스트링', injDays: 21 }); set('Unlucky Nine', { contract: '2029-01-31' });
  set('Pricey Star', { apps: 34, rating: 7.8 }); set('Mid Two', { club: '다른 FC' }); set('Wing Fair', { valueMin: '£2.05M', valueMax: '£3.05M' });
  CTL(S2, '2028-08-19'); await pg.evaluate(() => { window.__gd = '2028-08-19'; });
  for (let i = 0; i < 40; i++) { await sleep(300); if (await pg.evaluate(() => YG.state.data.gameDate === '2028-08-19')) break; }
  await pg.evaluate(() => { YG.renderScout(); }); await sleep(500);
  const c2 = await pg.evaluate(() => { const c = document.querySelector('#view-scout .scg-card'); if (!c) return null; return { h: c.querySelector('h3').textContent, rows: [...c.querySelectorAll('.scg-row')].map(r => r.querySelector('b').textContent + ' | ' + [...r.querySelectorAll('em')].map(e => e.className + ':' + e.textContent).join(' / ')) }; });
  if (SHOTS && c2) { await (await pg.$('#view-scout .scg-card')).screenshot({ path: path.join(SHOTS, 'scchg-changes-1600.png') }); await pg.screenshot({ path: path.join(SHOTS, 'scout-changes-1600.png') }); }
  const has = (n, re) => !!(c2 && c2.rows.some(r => r.startsWith(n + ' |') && re.test(r)));
  ok('① next day: card lists changed men', c2 && /바뀐 후보 5명/.test(c2.h), JSON.stringify(c2));
  ok('① value ▲ ≥10% (Cheap Gem)', has('Cheap Gem', /dn:몸값 ▲/), '');
  ok('① injured (Mid One, injury text)', has('Mid One', /🚑 부상 · 햄스트링/), '');
  ok('① contract ≤6 months (Unlucky Nine)', has('Unlucky Nine', /계약 [1-6]개월 남음/), '');
  ok('① rating line after ≥3 games (Pricey Star)', has('Pricey Star', /평점 7\.4 → 7\.8/), '');
  ok('① moved club (Mid Two)', has('Mid Two', /다른 FC로 이적/), '');
  ok('① small value move (<10%) is not shown (Wing Fair)', !has('Wing Fair', /./), '');
  ok('① 추천 후보에서 지도와 농도 표 다음에 후보 변화가 있어요', await pg.evaluate(()=>{
    const root=document.querySelector('#view-scout [data-sm-list=rec]');
    const a=root?.querySelector('.sm-map'),c=root?.querySelector('.scg-card'),m=root?.querySelector('.sm-table');
    const file=root?.querySelector('.sm-file'),left=root?.querySelector('.sm-left');
    return !!(a && c && m && file && left?.contains(a) && left.contains(m) && !left.contains(file) &&
     (a.compareDocumentPosition(m)&4) && (m.compareDocumentPosition(file)&4) &&
     (file.compareDocumentPosition(c)&4) && c.getBoundingClientRect().top>=
      Math.max(m.getBoundingClientRect().bottom,file.getBoundingClientRect().bottom)-1);
  }), '');
  const changed = pg.locator('#view-scout .scg-row').first();
  const changedName = await changed.locator('b').first().textContent();
  await changed.click();
  const sheet=pg.locator('.sc-ov .sc-box');
  await sheet.waitFor();
  ok('① a row opens the player detail', (await sheet.locator('.sc-dt-id').innerText()).includes(changedName), changedName);
  await sheet.locator('.tw-x').first().click();
  await sheet.waitFor({state:'hidden'});
  // ✈️ loan
  await scout(pg, STK, 'loan');
  const L = await listNames(pg);
  ok('② 임대: Loan Kid (20, 600분, over budget) in', L.includes('Loan Kid'), L.join(','));
  ok('② 임대: cheap kid / busy kid / 25-year-olds out', !L.includes('Cheap Kid') && !L.includes('Busy Kid') && !L.includes('Pricey Star') && !L.includes('Mid One'), L.join(','));
  const chip=await pg.evaluate(()=>{
    const r=[...document.querySelectorAll('#view-scout [data-sm-row]')].find(x=>/Loan Kid/.test(x.textContent));
    if(!r)return [];
    const key=r.dataset.smRow;
    r.querySelector('[data-sm-pick]').click();
    const file=document.querySelector('#view-scout .sm-file');
    if(file?.dataset.smKey!==key)throw Error('Loan Kid file missing');
    return [...file.querySelectorAll('.sc-ch')].map(e=>e.textContent+'|'+(e.title||''));
  });
  ok('② 임대 chip with why, no fee-budget chip', chip.some(c => /^✈️ 임대 후보\|20세 · 이번 시즌 선발 4경기 · 600분 · 이적료 예산보다 비싼 몸값/.test(c)) && !chip.some(c => /예산 .*넘음/.test(c)), chip.join(' ; '));
  ok('② 임대 tab: chip button + explanation line', await pg.evaluate(() => !!document.querySelector('[data-sm-purpose] option[value="loan"]:checked') && /23세 이하 · 이번 시즌 덜 뛴/.test(document.querySelector('#view-scout .sm[data-sm-list=rec]').textContent)), '');
  await scout(pg, STK, 'now');
  const N = await listNames(pg);
  ok('② 지금 주전감 unchanged: Loan Kid not in main list (over budget)', !N.includes('Loan Kid'), N.join(','));
  // empty loan spot
  const GK = await pg.evaluate(() => (YG.scSlots(YG.state.data).filter(s => s.group === 'GK')[0] || {}).k);
  await scout(pg, GK, 'loan');
  ok('② empty 임대 spot explains where to look', await pg.evaluate(() => /임대로 노려볼 23세 이하 후보가 아직 없어요/.test(document.querySelector('#view-scout .sm[data-sm-list=rec]').textContent)), '');
  // layout
  for (const W of [1280, 1920]) {
    // browser.newPage is isolated. Replay the actual first-day snapshot, not an empty profile.
    const p2=await open(W,'2028-08-19');
    await p2.evaluate(first=>YG.saveJson(YG.careerKey(YG.data(),'scchg'),first),store1);
    for (let i = 0; i < 30; i++) { await sleep(300); if (await p2.evaluate(() => YG.state.data.gameDate === '2028-08-19')) break; }
    await scout(p2, STK, 'now'); await p2.evaluate(() => { YG.state.scTab = 'today'; YG.renderScout(); }); await sleep(400); const f = await fit(p2, '#view-scout .scg-card'); ok('layout ' + W + ' card fits, no text < 12px', f.ok && await p2.locator('#view-scout .scg-row').count()===5, JSON.stringify(f));
    if (SHOTS) { const c = await p2.$('#view-scout .scg-card'); if (c) await c.screenshot({ path: path.join(SHOTS, 'scchg-' + W + '.png') }); await p2.screenshot({ path: path.join(SHOTS, 'scout-' + W + '.png') }); }
    await p2.close(); }
  if (SHOTS) { await scout(pg, STK, 'loan'); await (await pg.$('#view-scout .sm[data-sm-list=rec]')).screenshot({ path: path.join(SHOTS, 'loan-1600.png') }); }
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  let f = 0; rows.forEach(r => { if (!r[1]) f++; console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + (r[2] ? ' · ' + r[2] : '')); });
  console.log(f ? f + ' FAIL' : 'ALL PASS ' + rows.length); await b.close(); process.exit(f ? 1 : 0);
})();
