// 💷 데이터 영입 (dbuy-v1, jacob 12-11 "브라이튼 스카우팅시스템이나 머니볼시스템도") 경우의 수. usage: node dbuy_test.js <live dir> [port] [shots dir]
// ① 💷 가성비 order (quality per £, ▼ candidates out of the order, unknown price kept apart) ② 🔍 저평가 chip + 저평가만 filter + search
// condition ③ 📈 팔 때 체크 (signals, verdicts, 🔒 keep, successor inside + 🎯 추천 jump) + 감독 체크리스트 row only in an open window and
// never in a live match ④ 💷 사고팔기 row of the 이적 장부. Fictional (desk8 fixture) squad, mock FM. Layout at 1280/1600/1920, no page errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27341), SHOTS = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'dbuy-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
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
  C(108, 'Wing Fair', 14, { pos: 'AM (R)', group: 'W', valueMin: '£2M', valueMax: '£3M' }), C(109, 'Wing Cheap', 15, { pos: 'AM (R)', group: 'W', valueMin: '£600K', valueMax: '£1M', age: 21 })];
const MK = Object.assign({}, BASE.market || {}, { transferBudget: '£15M', transferBudgetRaw: 15000000 });
const CTL = (o) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', patch: { squad: SQ, scouting: SCO, stats: STATS, market: MK, gameDate: '2028-08-12', season: '2028/29', seasonComplete: false } }, o || {})));
CTL();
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
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club && YG.state.data.gameDate === '2028-08-12')).catch(() => false)) break; }
    await pg.evaluate(() => document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()));
    return pg;
  };
  // dbuy-map-r12. Use the same switches the user sees and the real price/position filters.
  const table='#view-scout .sm-table',file='#view-scout .sm-file',mark=table+' [data-sm-row]';
  const scout = async (pg, slot, pur) => {
    if(await pg.evaluate(()=>YG.state.view!=='scout'))await pg.evaluate(()=>YG.navGo('scout@rank'));
    await pg.waitForFunction(()=>YG.mods.dbuy && document.querySelector('#view-scout .sm-slots [data-sm-slot]'));
    const reach=pg.locator('#view-scout [data-sm-reach]');
    if(await reach.isChecked())await reach.uncheck();
    const btn=pg.locator('#view-scout .sm-slots [data-sm-slot="'+slot+'"]');
    if(!await btn.evaluate(b=>b.classList.contains('sm-on')))await btn.click();
    const choice=pg.locator('#view-scout select[data-sm-purpose]');
    if(await choice.inputValue()!==pur)await choice.selectOption(pur);
    await pg.waitForFunction(([s,p])=>document.querySelector('#view-scout .sm-slots .sm-on')?.dataset.smSlot===s
      && document.querySelector('#view-scout [data-sm-purpose]')?.value===p && document.querySelector('#view-scout .sm-table [data-sm-row]'),[slot,pur]);
  };
  const listNames = pg => pg.locator(mark+' [data-sm-pick]').allTextContents();
  const openFile = async (pg,name,tag,why) => {
    const row=pg.locator(mark).filter({hasText:name});
    const count=await row.count();
    if(count!==1)return false;
    const badge=row.locator('.sm-who .sc-ch');
    const badgeOK=await badge.count()===1 && await badge.textContent()===tag && await badge.getAttribute('title')===why;
    await row.locator('[data-sm-pick]').click();
    const explanation=pg.locator(file+' .sm-dbuy').filter({hasText:why||'missing'});
    return badgeOK && await pg.locator(file+' .sm-id h3').textContent()===name && await explanation.count()===1 &&
      await explanation.isVisible() && await explanation.textContent()===why;
  };
  const fit = (pg, sel) => pg.evaluate(s => { const c = document.querySelector(s); if (!c) return { ok: false, why: 'none' }; const r = c.getBoundingClientRect();
    const out = [...c.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); });
    const tiny = [...c.querySelectorAll('*')].filter(x => x.childElementCount === 0 && !x.closest('svg') && x.textContent.trim() && getComputedStyle(x).display !== 'none' && parseFloat(getComputedStyle(x).fontSize) < 11);
    return { ok: r.width > 200 && !out.length && !tiny.length, w: Math.round(r.width), h: Math.round(r.height), out: out.slice(0, 3).map(x => x.className + ':' + x.textContent.slice(0, 20)), tiny: tiny.slice(0, 3).map(x => x.textContent.trim().slice(0, 20)) }; }, sel);

  const pg = await open(1600);
  const st = await pg.evaluate(() => YG.scSlots(YG.state.data).map(s => s.k + ':' + s.group));
  const STK = (st.filter(s => /:ST$/.test(s))[0] || 'ST').split(':')[0], RWK = (st.filter(s => /:W$/.test(s))[0] || '').split(':')[0];
  ok('slots', st.length >= 8 && STK, st.join(' '));
  // ① 가성비
  await scout(pg, STK, 'value');
  const segOn = await pg.locator('#view-scout [data-sm-purpose] option:checked[value="value"]').textContent();
  ok('① 💷 가성비 chip on', segOn && /가성비/.test(segOn), segOn);
  const V = await pg.evaluate(k => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.k === k)[0]; return YG.scRank(d, s, 'value').map(r => ({ n: r.pl.name, k: r.dv && Math.round(r.dv.k * 100) / 100, ok: r.dv && r.dv.ok, c: r.dv && r.dv.c, chip: r.ev.dvc && r.ev.dvc[1], why:r.ev.dvc?.[2], rank:r.dv?.n, up: r.up })); }, STK);
  const nm = V.map(x => x.n), at = n => nm.indexOf(n);
  ok('① order: Cheap Gem before Pricey Star', at('Cheap Gem') >= 0 && at('Cheap Gem') < at('Pricey Star'), nm.join(','));
  const weak = V.filter(x => x.n === 'Cheap Weak')[0];
  ok('① clearly worse cheap man is out of the order', weak && !weak.ok && /순위 밖/.test(weak.chip || '') && at('Cheap Weak') > at('Mid Two'), JSON.stringify(weak));
  const np = V.filter(x => x.n === 'No Price')[0];
  ok('① unknown price kept apart (몸값 모름, after priced)', np && /몸값 모름/.test(np.chip || '') && at('No Price') > at('Mid Two'), JSON.stringify(np));
  ok('① 1위 chip', /💷 1위/.test(V[0].chip || ''), V[0].chip);
  const shown = await listNames(pg), priced=V.filter(x=>x.rank).map(x=>x.n);
  ok('① list follows the 가성비 order', shown[0]===nm[0] && JSON.stringify(shown)===JSON.stringify(priced), shown.join(',')+' vs '+priced.join(','));
  ok('① explanation line', /드는 돈.*몸값 중간값.*주급 3년치/.test(V[0].why) && await openFile(pg,nm[0],'가성비 1위',V[0].why), V[0].why);
  // same rows as 지금 주전감 (one calculator)
  const same = await pg.evaluate(k => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.k === k)[0], a = YG.scRank(d, s, 'now'), b2 = YG.scRank(d, s, 'value'); const m = {}; a.forEach(r => { m[r.pl.key] = r.ev.total; }); return b2.every(r => m[r.pl.key] === r.ev.total) && a.length === b2.length; }, STK);
  ok('① same grades as 지금 주전감', same, '');
  // ② 저평가
  await scout(pg, STK, 'now');
  const U = await pg.evaluate(k => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.k === k)[0]; return YG.scRank(d, s, 'now').filter(r => r.ev.under).map(r => r.pl.name + '|' + r.ev.under); }, STK);
  ok('② Cheap Gem is 저평가', U.some(x => /^Cheap Gem\|.*실력/.test(x)), U.join(' ;; '));
  ok('② Unlucky Nine (xG luck) is 저평가', U.some(x => /^Unlucky Nine\|.*xG/.test(x)), U.join(' ;; '));
  ok('② Pricey Star is not', !U.some(x => /^Pricey Star/.test(x)), '');
  ok('② Cheap Weak is not', !U.some(x => /^Cheap Weak/.test(x)), '');
  const reasons=new Map(U.map(t=>t.split('|'))),expected=[...reasons.keys()].sort();
  for(const n of ['Cheap Gem','Unlucky Nine']){
    const why=reasons.get(n);
    ok('② chip shows with its reasons '+n, !!why && await openFile(pg,n,'저평가',why),why);
  }
  const tools=pg.locator('#view-scout .sm-tools'),under=tools.locator('[data-sm-under]');
  if(!await tools.evaluate(x=>x.open))await tools.locator('summary').click();
  const btn=await under.textContent();
  ok('② 저평가만 button with count', btn==='저평가만 '+expected.length+'명',btn);
  await under.click();
  const fl = (await listNames(pg)).sort();
  ok('② filter shows only 저평가', fl.length>=1 && JSON.stringify(fl)===JSON.stringify(expected), fl.join(','));
  await under.click();
  ok('② filter off again', (await listNames(pg)).length > fl.length, '');
  await pg.evaluate(()=>YG.loadMod('search'));
  await pg.waitForFunction(()=>!!YG.mods.search?.run);
  const found=await pg.evaluate(()=>{const d=YG.state.data;return YG.mods.search.run(d,YG.scModel(d),{pos:'ST',t:{},c:{under:'m'},scope:'list'}).map(r=>r.pl.name).sort();});
  ok('② search condition uses the same 판정', JSON.stringify(found)===JSON.stringify(expected), found.join(','));
  for (const W of [1280, 1600, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await scout(pg, STK, 'value'); const f = await fit(pg, table); ok('layout scouting ' + W, f.ok, JSON.stringify(f));
    if (SHOTS && W === 1600) { const el = await pg.$(table); await el.screenshot({ path: path.join(SHOTS, 'b1-가성비.png') }); await scout(pg, STK, 'now'); const el2 = await pg.$(table); await el2.screenshot({ path: path.join(SHOTS, 'b2-저평가.png') }); } }
  await pg.setViewportSize({ width: 1600, height: 1000 });
  // ③ 팔 때 체크
  await pg.evaluate(()=>YG.navGo('desk@alert'));
  for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!document.querySelector('#view-desk .dbs'))) break; }
  const S3 = await pg.evaluate(() => [...document.querySelectorAll('#view-desk .dbs-r')].map(r => ({ n: r.querySelector('.dbs-who b').textContent, v: r.querySelector('.dbs-v').textContent, why: r.querySelector('.dbs-why').textContent, suc: r.querySelector('.dbs-suc').textContent, go: !!r.querySelector('[data-dbgo]') })));
  const g3 = n => S3.filter(x => x.n === n)[0];
  ok('③ tab label', await pg.evaluate(() => { const t = document.querySelector('#v6sub [data-v6tab="desk@alert"].on') || document.querySelector('#view-desk .cd-tabs .on'); return !!t && /계약 · 주급/.test(t.textContent); }), '');   // sq-rooms-v1: under 6 the desk tabs live in the #v6sub chip row
  ok('③ Wingtest (key regular): 재계약 먼저, not 지금 팔 때 (Fable FIX-1)', g3('Rumi Wingtest') && g3('Rumi Wingtest').v === '재계약 먼저' && /xG/.test(g3('Rumi Wingtest').why) && /재계약하거나 지금 팔거나/.test(g3('Rumi Wingtest').why), JSON.stringify(g3('Rumi Wingtest')));
  ok('③ Loanbench (bench, not key): 지금 팔 때 stays', g3('Naru Loanbench') && g3('Naru Loanbench').v === '지금 팔 때', JSON.stringify(g3('Naru Loanbench')));
  ok('③ Centretest: 마지막 기회 (34 + contract)', g3('Dano Centretest') && g3('Dano Centretest').v === '마지막 기회', JSON.stringify(g3('Dano Centretest')));
  ok('③ Loanbench: bench + value', g3('Naru Loanbench') && /출전/.test(g3('Naru Loanbench').why), JSON.stringify(g3('Naru Loanbench')));
  ok('③ young regulars not in sell list', !g3('Rono Middle') && !g3('Mino Reserve'), S3.map(x => x.n).join(','));
  ok('③ 🔒 keep line', await pg.evaluate(() => { const k = document.querySelector('#view-desk .dbs-keep'); return k && /Middle/.test(k.textContent) && /Reserve/.test(k.textContent); }), '');
  ok('③ successor + 🎯 jump on every row', S3.length >= 2 && S3.every(x => x.go && /팀 안/.test(x.suc)), JSON.stringify(S3.map(x => x.suc)));
  const f3 = await fit(pg, '#view-desk .dbs'); ok('③ layout 1600', f3.ok, JSON.stringify(f3));
  for (const W of [1280, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await pg.evaluate(() => YG.rerender()); await sleep(500); const f = await fit(pg, '#view-desk .dbs'); ok('③ layout ' + W, f.ok, JSON.stringify(f)); }
  await pg.setViewportSize({ width: 1600, height: 1000 }); await pg.evaluate(() => YG.rerender()); await sleep(500);
  if (SHOTS) { const el = await pg.$('#view-desk .dbs'); await el.screenshot({ path: path.join(SHOTS, 'b3-팔때.png') }); }
  const jump=pg.locator('#view-desk .dbs-r [data-dbgo]').first(), slot=await jump.getAttribute('data-dbgo');
  await jump.click();await pg.waitForSelector(mark);
  const actual=await pg.evaluate(()=>[YG.state.view,YG.state.scSlot,document.querySelector('#view-scout .sm-slots .sm-on')?.dataset.smSlot]);
  ok('③ 🎯 jump opens scouting on that spot',!!slot && actual[0]==='scout' && actual[1]===slot && actual[2]===slot,actual.join(' ')+' vs '+slot);
  // 감독 체크리스트 row (window open, home)
  await pg.evaluate(() => YG.navGo('now')); await sleep(1500);
  // dbuy-route-12. The old compact checklist is hidden on the hero home.
  // Open 감독 브리핑 → 전체 보기 → 선수 상태 → 그 밖에 before testing the action.
  const offered=await pg.evaluate(()=>YG.mods.dbuy.sellTop(YG.state.data).map(x=>[x.p.name,x.lab[1]]));
  const title='지금 팔면 비쌀 선수 '+offered.length+'명';
  const openCheck=async()=>{
    for(const selector of ['#view-now button[data-home3]', '#view-now .yh3 .h3-head button[data-bfall]', '.sqs-tabs button[data-sqt="etc"]']){
      const button=pg.locator(selector).first();
      try{await button.click({timeout:6000});}catch(e){return 'no click '+selector+' '+String(e).split('\n')[0];}
    }
    const row=pg.locator('.sqs-ov .sqs-etc section:visible').filter({hasText:title});
    if(await row.count()!==1)return 'no unique row for '+title;
    const chips=await row.locator('.bf-inj[data-pid]:visible').evaluateAll(nodes=>nodes.map(e=>[e.dataset.pid,e.querySelector('em')?.textContent]));
    if(!offered.length || JSON.stringify(chips)!==JSON.stringify(offered))return 'sell verdicts '+JSON.stringify(chips)+' vs '+JSON.stringify(offered);
    const next=row.locator('button[data-godesk="value"]:visible');
    if(await next.count()!==1||!/대신할 선수/.test(await next.innerText()))return 'missing substitute action';
    await next.click();
    await pg.locator('#view-desk .value642 .dbs').waitFor({state:'visible',timeout:6000});
    return await pg.evaluate(()=>YG.state.view==='desk'&&YG.state.dkTab==='alert')?'ok':'wrong room';
  };
  const resultCheck=await openCheck();
  ok('③ home checklist row in the window',resultCheck==='ok',title+' · '+resultCheck);
  if(await pg.locator('.sqs-tabs:visible').count())await pg.keyboard.press('Escape');
  // ④ ledger trade row (synthetic rows through the same function)
  await pg.evaluate(() => { YG.state.dkTab = 'ledger'; YG.navGo('desk'); }); await pg.evaluate(() => YG.loadMod('ledger', () => {})); for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!YG.mods.ledger)) break; }
  const T4 = await pg.evaluate(() => { const d = YG.state.data, L = YG.mods.ledger; if (!L || !L.trade) return 'no export'; const R = [
      { t: 'in', n: 'A Buy', amt: 200000, gr: 'S', sea: '2027/28' }, { t: 'in', n: 'B Buy', amt: 3000000, gr: 'D', sea: '2027/28' }, { t: 'in', n: 'C Free', amt: 0, free: true, gr: 'A', sea: '2027/28' },
      { t: 'in', n: 'Flip', amt: 500000, gr: 'B', sea: '2026/27' }, { t: 'out', n: 'Flip', amt: 4000000 }, { t: 'out', n: 'Academy Kid', amt: 1000000 }];
    return L.trade(d, R).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); });
  ok('④ best value buy = A Buy', /돈값 제일 한 영입 A Buy/.test(T4), T4);
  ok('④ dearest miss = B Buy', /제일 비싼 아쉬움 B Buy/.test(T4), T4);
  ok('④ resale profit counted, unknown buy left out', /되판 이익 · 1명 \+/.test(T4) && /최고 Flip/.test(T4), T4);
  ok('④ empty ledger → no row', await pg.evaluate(() => YG.mods.ledger && YG.mods.ledger.trade && YG.mods.ledger.trade(YG.state.data, []) === ''), '');
  // live match: no checklist row, no load during play
  const pg2 = await b.newPage({ viewport: { width: 1600, height: 1000 } }); pg2.on('pageerror', e => errs.push('live: ' + String(e)));
  CTL({ mode: 'live', t0: Date.now() / 1000, speed: 0.5, start: 20 });
  await pg2.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1')`);
  await pg2.goto('http://127.0.0.1:' + PORT + '/'); await sleep(9000);
  ok('live match: mod-dbuy not loaded by 홈', await pg2.evaluate(() => !YG.mods.dbuy), '');
  CTL();
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + String(r[2]).slice(0, 400)));
  console.log('dbuy: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
