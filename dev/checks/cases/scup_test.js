// r12-map: generated scout fixtures, test the actual map and entry points.
// 🔭 스카우팅 발전 (scout-up-v1: S1 🧬 닮은 선수 · S2 📋 자리별 1·2·3순위 · S3 🧭 한 줄 머리 · S4 🏷️ 칩 3개 · S6 🔢 점수 하나로). Same fictional fixture as dbuy_test. // was: 💷 데이터 영입 (dbuy-v1, jacob 12-11 "브라이튼 스카우팅시스템이나 머니볼시스템도") 경우의 수. usage: node dbuy_test.js <live dir> [port] [shots dir]
// ① 💷 가성비 order (quality per £, ▼ candidates out of the order, unknown price kept apart) ② 🔍 저평가 chip + 저평가만 filter + search
// condition ③ 📈 팔 때 체크 (signals, verdicts, 🔒 keep, successor inside + 🎯 추천 jump) + 감독 체크리스트 row only in an open window and
// never in a live match ④ 💷 사고팔기 row of the 이적 장부. Fictional squad, mock FM. Layout at 1280/1600/1920, no page errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27341), SHOTS = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'scup-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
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
  C(110, 'Kav Twin', 11, { age: 30, goals: 11, minutes: 2300, apps: 33, rating: 7.05, st: { xg: 10.2 } })];   // scout-up: one man shaped like Centretest (🧬 ≥65%)
const MK = Object.assign({}, BASE.market || {}, { transferBudget: '£15M', transferBudgetRaw: 15000000 });
const CTL = (o) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', patch: { squad: SQ, scouting: SCO, scouted: [C(120,'Scout Reserve',14)], stats: STATS, market: MK, gameDate: '2028-08-12', season: '2028/29', seasonComplete: false } }, o || {})));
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
  const st = await pg.evaluate(() => YG.scSlots(YG.state.data).map(s => s.k + ':' + s.group));
  const STK = (st.filter(s => /:ST$/.test(s))[0] || 'ST').split(':')[0];
  // S6 one score
  const s6 = await pg.evaluate(() => { const d = YG.state.data, B = YG.scBest(d, 'now'); let n = 0, bad = []; YG.scSlots(d).forEach(s => YG.scRank(d, s, 'now').forEach(r => { const b = B[r.pl.key]; if (b && b.slot === s.k) { n++; if (b.ev.total !== r.ev.total) bad.push(r.pl.name); } })); return { n, bad, keys: Object.keys(B).length }; });
  ok('S6 scBest = 🎯 추천 row of his best spot', s6.n >= 5 && !s6.bad.length, JSON.stringify(s6));
  await pg.evaluate(() => { YG.state.scTab = 'pool'; YG.navGo('scout'); YG.renderScout(); }); for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!document.querySelector('#view-scout [data-sm-list=rec] [data-sm-row]'))) break; }
  await expandRows(pg);
  const s6p=await pg.evaluate(()=>{
    const d=YG.data(), M=YG.scModel(d), B=YG.mods.freeag.model(d,M,YG.scSlots(d));
    const by=new Map(B.rows.map(r=>[r.pl.key,r]));
    return Array.from(document.querySelectorAll('#view-scout [data-sm-row]'),n=>{
      const k=n.dataset.smRow,b=by.get(k),g=n.querySelector('.sm-score')?.textContent;
      return {k,g,exp:b?.s.v,spot:!!b&&n.querySelector('th').textContent.includes(YG.DK_KO[b.b.slot]||b.b.slot)};
    });
  });
  ok('S6 전체 목록에서 공유 추천도와 최적 자리가 같아요',s6p.length>=3 && s6p.every(x=>Number.isInteger(x.exp)&&String(x.exp)===x.g&&x.spot),JSON.stringify(s6p.slice(0,4)));
  // S3 funnel
  await pg.evaluate(k => { YG.state.scTab = 'today'; YG.state.scSlot = k; YG.state.scPurpose = 'now'; YG.navGo('scout'); YG.renderScout(); }, STK); await sleep(600);   // sc-rooms-v1: the funnel is ①'s one-line summary
  const f3=await pg.evaluate(()=>{
    const root=document.querySelector('#view-scout [data-sm-list=rec]'),f=root?.querySelector('.sm-funnel');
    return f?{t:f.textContent.replace(/\s+/g,' '),guide:!!root.querySelector('.sc-guide'),tip:[f,...f.querySelectorAll('[title]')].map(x=>x.title).join(' '),
      pool:!!root.querySelector('[data-sctab="pool"]'),board:!!root.querySelector('[data-sm-tab="mine"]')}:null;
  });
  ok('S3 요약, 전체 목록과 내 명단으로 이동, 읽기만 안내',f3 && !f3.guide && /후보/.test(f3.t) && /주전보다 나음/.test(f3.t) && /내 명단/.test(f3.t) && /읽기만/.test(f3.t+' '+f3.tip) && f3.pool && f3.board,JSON.stringify(f3));
  // One compact tag per table row. Open each file to check the original
  // three full labels and the +N explanation, including rows below 12.
  await pg.evaluate(() => { YG.state.scTab = 'rank'; YG.renderScout(); }); await sleep(500);
  await expandRows(pg);
  const ids=await pg.locator('#view-scout [data-sm-row]').evaluateAll(rs=>rs.map(r=>r.dataset.smRow));
  const c4=[];
  for(const id of ids){
    await expandRows(pg);
    c4.push(await pg.evaluate(k=>{
      const row=[...document.querySelectorAll('#view-scout [data-sm-row]')].find(x=>x.dataset.smRow===k);
      const tag=[...row.querySelectorAll('.sc-ch:not(.sc-rest)')].map(e=>e.textContent.trim());
      row.querySelector('[data-sm-pick]').click();
      const file=document.querySelector('#view-scout .sm-file');
      if(file?.dataset.smKey!==k)throw Error('file selection '+k);
      const chips=[...file.querySelectorAll('.sc-ch:not(.sc-rest)')],more=[...file.querySelectorAll('.sc-rest')];
      return {n:chips.length,tag,more:more.map(x=>x.title),ok:tag.length<=1&&
        more.every(x=>/^\+\d+$/.test(x.textContent.trim())&&x.title.length>2)};
    },id));
  }
  ok('S4 표 한 개, 선수 파일 세 개까지, +N에 나머지 이름',c4.length>=3&&c4.some(x=>x.n>0)&&
    c4.some(x=>x.tag.length===1)&&c4.every(x=>x.n<=3&&x.ok),JSON.stringify(c4.slice(0,5)));
  // S1 닮은 선수 (from the sell row)
  await pg.evaluate(() => { YG.state.dkTab = 'value'; YG.navGo('desk'); }); for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!document.querySelector('#view-desk [data-dbsim]'))) break; }
  const simBtn = await pg.evaluate(() => { const b = document.querySelector('#view-desk [data-dbsim]'); return b ? b.getAttribute('data-dbsim') : null; });
  ok('S1 sell row has 🧬 button', !!simBtn, String(simBtn));
  if (simBtn) { await pg.click('#view-desk [data-dbsim]'); for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!document.querySelector('#view-scout .scu-t, #view-scout .scu-note'))) break; } }
  const s1 = await pg.evaluate(() => { const sel = document.querySelector('#view-scout [data-scsim]'); const r = [...document.querySelectorAll('#view-scout .scu-t tr[data-scp]')].map(x => +x.querySelector('.scu-pc').textContent.replace('%', '')); return { tab: YG.state.scTab, subj: sel ? sel.options[sel.selectedIndex].textContent : null, n: r.length, sorted: r.every((v, i) => !i || r[i - 1] >= v), why: (document.querySelector('#view-scout .scu-why') || {}).textContent || '' }; });
  ok('S1 opens 🧬 with that player picked, rows by 닮음', s1.tab === 'sim' && s1.subj && s1.subj.indexOf(simBtn.split(' ').pop()) >= 0 && s1.sorted, JSON.stringify(s1));
  const s1w = await pg.evaluate(() => { const rs = [...document.querySelectorAll('#view-scout .scu-t tr[data-scp]')].map(x => ({ p: +x.querySelector('.scu-pc').textContent.replace('%', ''), w: x.querySelector('.scu-why').textContent })); const note = /많이 닮은 후보/.test((document.querySelector('#view-scout .scu') || {}).textContent || ''); return { rs, note }; });
  ok('S1 (Fable FIX-1) nothing under 40%, no "비슷" words under 65%, no 0 reasons, note when none is close', s1w.rs.every(r => r.p >= 40 && (r.p >= 65 || !/전체적으로 비슷/.test(r.w)) && !/ 0(\b| ·|$)/.test(r.w)) && (s1w.rs.some(r => r.p >= 65) || s1w.note), JSON.stringify(s1w));
  const subjST = await pg.evaluate(() => { const d = YG.state.data, M = YG.scModel(d), x = M.mine.filter(p => /Centretest/.test(p.name))[0]; return x ? x.key : null; });
  await pg.evaluate(k => { YG.state.scSimKey = k; YG.renderScout(); }, subjST); await sleep(500);
  const s1b = await pg.evaluate(k => { const d = YG.state.data, M = YG.scModel(d), x = M.mine.filter(p => p.key === k)[0]; return YG.mods.scup.simList(d, M, x, 'ST').map(r => r.x.name); }, subjST);
  const s1t = await pg.evaluate(() => { const rs = [...document.querySelectorAll('#view-scout .scu-t tr[data-scp]')].map(x => ({ n: x.querySelector('.scu-who b').textContent, p: +x.querySelector('.scu-pc').textContent.replace('%', ''), w: x.querySelector('.scu-why').textContent })); return { rs, div: !!document.querySelector('#view-scout .scu-div') }; });
  ok('S1 Centretest → Kav Twin on top (≥65%), reasons print decimals not bare 0/1', s1t.rs[0] && s1t.rs[0].n === 'Kav Twin' && s1t.rs[0].p >= 65 && s1t.rs.every(r => !/ (0|1)(\s·|$)/.test(r.w)), JSON.stringify(s1t));
  ok('S1 striker subject → striker candidates only', s1b.length >= 3 && s1b.indexOf('Wing Fair') < 0 && s1b.indexOf('Cheap Gem') >= 0, s1b.join(','));
  const added=await pg.evaluate(()=>{
    const button=document.querySelector('#view-scout [data-scsimbd]'),k=button.dataset.scsimbd;
    const d=YG.data(), S=YG.scStore(d);delete S.board[k];YG.scSave(d,S);YG.state.scS=S;
    button.click();return YG.scStore(d).board[k]?.st;
  });await sleep(200);
  const bd1 = await pg.evaluate(() => Object.keys(YG.scStore(YG.state.data).board || {}).length);
  ok('S1 📋 puts him on the board', bd1 >= 1 && added==='watch', String(bd1));
  for (const W of [1280, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await pg.evaluate(() => YG.renderScout()); await sleep(400); const f = await fit(pg, '#view-scout .scu'); ok('S1 layout ' + W, f.ok, JSON.stringify(f)); }
  await pg.setViewportSize({ width: 1600, height: 1000 });
  if (SHOTS) { const el = await pg.$('#view-scout .scu'); await el.screenshot({ path: path.join(SHOTS, 's1-닮은선수.png') }); }
  // S2 lanes: three strikers on the board
  await pg.evaluate(() => { const d = YG.state.data, S = YG.scStore(d), M = YG.scModel(d); ['Mid One', 'Unlucky Nine', 'Pricey Star', 'Cheap Gem'].forEach(n => { const x = M.list.filter(p => p.name === n)[0]; if (x && !S.board[x.key]) S.board[x.key] = { st: 'watch', name: x.name, t: d.gameDate }; }); YG.scSave(d, S); YG.state.scS = S; YG.state.scTab = 'board'; YG.state.scBoardView = null; YG.renderScout(); });
  // bd-list-v1: the first view is the plain 목록 with position chips; a chip narrows it; 📋 in 자리별 추천 adds, ✓ again removes (own, 관찰)
  const showBoard=async()=>{
    const old=pg.locator('#view-scout .sm-legacy');
    if(!await old.isVisible())await pg.locator('#view-scout [data-sm-board]').click();
    await old.waitFor();
  };
  await showBoard();await sleep(500);
  const BL = await pg.evaluate(() => { const rows = [...document.querySelectorAll('#view-scout .sc-bdt tr[data-scp]')], chips = [...document.querySelectorAll('#view-scout .sc-bdpos button')].map(b => b.textContent.replace(/\s+/g, ' ').trim()); return { n: rows.length, chips, seg: [...document.querySelectorAll('#view-scout .sc-bvs button')].map(b => b.textContent) }; });
  ok('B1 영입 명단 목록 first: rows + 전체 chip + 목록/자리별/단계별', BL.n >= 4 && /^전체/.test(BL.chips[0]) && BL.chips.length >= 2 && BL.seg.join() === '목록,자리별,단계별', JSON.stringify(BL));
  const BL2 = await pg.evaluate(() => { const c = [...document.querySelectorAll('#view-scout .sc-bdpos button')].filter(b => /스트라이커/.test(b.textContent))[0]; if (!c) return null; c.click(); return new Promise(r => setTimeout(() => { const d = YG.state.data, M = YG.scModel(d), by = {}; M.all.forEach(x => by[x.key] = x); const ks = [...document.querySelectorAll('#view-scout .sc-bdt tr[data-scp]')].map(t => t.getAttribute('data-scp')); r({ n: ks.length, allST: ks.every(k => by[k] && by[k].groups[0] === 'ST') }); }, 300)); });
  ok('B2 스트라이커 chip shows only strikers', BL2 && BL2.n >= 1 && BL2.allST, JSON.stringify(BL2));
  if (SHOTS) { await pg.evaluate(() => { YG.state.scBdPos = ''; YG.renderScout(); }); await sleep(300); const el = await pg.$('#view-scout .sc-bdl'); if (el) { await el.scrollIntoViewIfNeeded(); await pg.evaluate(() => window.scrollBy(0, -120)); await el.screenshot({ path: path.join(SHOTS, 'b1-영입명단.png') }); } }
  const BL4 = await pg.evaluate(() => { const keep = YG.mods.scup; delete YG.mods.scup; YG.state.scBdPos = ''; YG.state.scBoardView = null; YG.renderScout(); const b = [...document.querySelectorAll('#view-scout .sc-bvs button')].filter(x => x.textContent === '단계별')[0]; b && b.click(); const st = YG.state.scBoardView, kb = !!document.querySelector('#view-scout .sc-board'); YG.mods.scup = keep; YG.state.scBoardView = null; YG.renderScout(); return { st, kb }; });
  ok('B4 view seg works before mod-scup loads (Fable FIX-1)', BL4.st === 'stage' && BL4.kb, JSON.stringify(BL4));
  await scout(pg,STK,'now');
  await expandRows(pg);
  const BL3=await pg.evaluate(()=>{
    const d=YG.data(),S=YG.scStore(d),ad=[...document.querySelectorAll('#view-scout [data-sm-row] [data-sm-add]')];
    const allOn=ad.length>0&&ad.every(b=>(b.getAttribute('aria-pressed')==='true'||/✓|빼기|담김|명단에 있음/.test(b.textContent))===!!S.board[b.dataset.smAdd]);
    const button=ad.find(b=>b.dataset.smAdd==='i120');if(!button||S.board.i120)return null;
    button.click();const entry=YG.scStore(d).board.i120;
    return {n:ad.length,allOn,on:!!entry,st:entry?.st};
  });



  ok('B3 📋 shows ✓ for men on the list; 📋 담기 puts a man on (관찰 중)', BL3 && BL3.allOn && BL3.on && BL3.st === 'watch', JSON.stringify(BL3));
  await pg.evaluate(()=>{YG.state.scTab='board';YG.state.scBoardView='list';YG.renderScout();});
  await showBoard();
  await pg.locator('#view-scout .sm-legacy [data-sclview="lane"]').click();
  for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!document.querySelector('#view-scout .scl-lane'))) break; }
  const L2 = await pg.evaluate(() => [...document.querySelectorAll('#view-scout .scl-lane')].map(l => ({ sp: l.querySelector('.scl-sp b').textContent, c: [...l.querySelectorAll('.scl-c')].map(c => c.querySelector('.rk').textContent + ':' + c.querySelector('b.n').textContent), e: l.querySelectorAll('.scl-e').length })));
  const stL = L2.filter(l => l.sp === 'ST')[0];
  ok('S2 lanes by spot: ST has 1순위 · 2순위 · 플랜 B', stL && stL.c.length === 3 && /^1순위/.test(stL.c[0]) && /^2순위/.test(stL.c[1]) && /^플랜 B/.test(stL.c[2]), JSON.stringify(L2));
  ok('S2 at most one empty place per lane', L2.every(l => l.e <= 1), JSON.stringify(L2.map(l => l.sp + ':' + l.e)));
  const second = stL && stL.c[1].split(':')[1];
  await pg.evaluate(() => { const l = [...document.querySelectorAll('#view-scout .scl-lane')].filter(x => x.querySelector('.scl-sp b').textContent === 'ST')[0]; l.querySelectorAll('.scl-c')[1].querySelector('[data-sclup]').click(); }); await sleep(500);
  const top2 = await pg.evaluate(() => { const l = [...document.querySelectorAll('#view-scout .scl-lane')].filter(x => x.querySelector('.scl-sp b').textContent === 'ST')[0]; return l.querySelector('.scl-c b.n').textContent; });
  ok('S2 ▲ moves 2순위 up (saved)', top2 === second && await pg.evaluate(() => Object.values(YG.scStore(YG.state.data).board).some(b => b.ord === 0)), top2 + ' vs ' + second);
  await pg.click('#view-scout [data-sclview="stage"]'); await sleep(500);
  ok('S2 단계별 보기 = the old stage board', await pg.evaluate(() => !!document.querySelector('#view-scout .sc-board') && !document.querySelector('#view-scout .scl-lane')), '');
  await pg.click('#view-scout [data-sclview="lane"]'); await sleep(500);
  ok('S2 back to lanes', await pg.evaluate(() => !!document.querySelector('#view-scout .scl-lane')), '');
  for (const W of [1280, 1600, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await pg.evaluate(() => YG.renderScout()); await sleep(400); const f = await fit(pg, '#view-scout .scl'); ok('S2 layout ' + W, f.ok, JSON.stringify(f)); }
  await pg.setViewportSize({ width: 1600, height: 1000 });
  if (SHOTS) { await pg.evaluate(() => YG.renderScout()); await sleep(300); const el = await pg.$('#view-scout .scl'); await el.screenshot({ path: path.join(SHOTS, 's2-자리별보드.png') }); }
  await pg.evaluate(k => { YG.state.scTab = 'rank'; YG.state.scSlot = k; YG.renderScout(); }, STK); await sleep(500);
  for (const W of [1280, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await pg.evaluate(() => { YG.state.scTab = 'today'; YG.renderScout(); }); await sleep(400); const folded=pg.locator('#view-scout .sm-tools:not([open]) > summary');
    if(await folded.count())await folded.click();
    await pg.locator('#view-scout .sm-funnel').waitFor();
    const f = await fit(pg, '#view-scout .sm-funnel'); ok('S3 layout ' + W, f.ok, JSON.stringify(f)); }
  if (SHOTS) { await pg.setViewportSize({ width: 1600, height: 1000 }); await pg.evaluate(() => YG.renderScout()); await sleep(300); const folded=pg.locator('#view-scout .sm-tools:not([open]) > summary');
    if(await folded.count())await folded.click();
    await pg.locator('#view-scout .sm-funnel').waitFor();
    const el = await pg.$('#view-scout .sm-funnel'); await el.screenshot({ path: path.join(SHOTS, 's3-한줄머리.png') }); const el2 = await pg.$('#view-scout .sm-table'); await el2.screenshot({ path: path.join(SHOTS, 's4-칩3개.png') }); }
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + String(r[2]).slice(0, 400)));
  console.log('scup: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
