// 이적시장 › 스카우팅 목록이 새 데이터로 다시 그려질 때 (GPT 2차 ①-3): 보던 선수(UID)·스크롤 유지, 누르려던 순간 순서가 바뀌어 다른 선수가 열리지 않기.
// usage: node sh_test.js <live dir> [port] → exit 0 = all pass. Mock data only (FM not touched).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27269);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Tackling', 'Marking', 'Positioning', 'Anticipation', 'Concentration', 'Crossing', 'Passing', 'Decisions', 'Composure', 'FirstTouch', 'Vision', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Bravery', 'Teamwork', 'Movement', 'Finishing', 'Agility', 'Aggression', 'LongShots', 'Flair', 'Balance', 'NaturalFitness', 'Determination'];
const AT = b => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + (j % 3) - 1)); }); return o; };
const SQ = BASE.squad.map((p, i) => Object.assign({}, p, { attrs: AT(10) }));
// 14 right-backs, strength 6..19; "flip" reverses who is strong → the whole list re-sorts
const mk = flip => Array.from({ length: 14 }, (_, i) => ({ id: 970000 + i, name: 'Back ' + String.fromCharCode(65 + i) + ' Test', club: 'Test FC', nation: '잉글랜드', division: '리그 원', pos: 'D (R)', group: 'FB', age: 24, apps: 9, starts: 8, goals: 0, assists: 1, minutes: 700, rating: 6.8, valueMin: '£300K', valueMax: '£500K', contract: '2029-06-30', wage: 3500, attrs: AT(flip ? 19 - i : 6 + i), arng: i === 0 ? { Crossing: [9, 13] } : undefined }));
const ctl = (flip, n) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: n, gdate: '2027-10-2' + n, season: '2027/28', patch: { seasonComplete: false,
  // Advance a quiet day; the reusable v52 feed starts on match day.
  next: BASE.next.slice(1), squad: SQ, scouting: mk(flip) } }));
ctl(false, 0);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  let b; try {
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  b = await chromium.launch(); const errs = [];
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.clear();
    localStorage.setItem('yagobi.welcome','done');
    for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
    localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await pg.evaluate(() => { YG.navGo('scout'); });
  await sleep(1500);
  // The 12-row table first, then the last two right-backs. Keep
  // the fourth name under the pointer while all 14 scores reverse.
  await pg.click('.sm-slots [data-sm-slot="RB"]');
  await pg.waitForSelector('.sm-table [data-sm-expand]');
  await pg.click('.sm-table [data-sm-expand]');
  await sleep(600);
  const ids = () => pg.evaluate(() => [...document.querySelectorAll('.sm-table [data-sm-row]')].map(x=>x.dataset.smRow));
  const L0 = await ids();
  ok('list', L0.length===14 && new Set(L0).size===14, L0.length+' rows');
  const target = pg.locator('.sm-table [data-sm-row] [data-sm-pick]').nth(3);
  await target.evaluate(async el=>{
    await document.fonts.ready;
    el.scrollIntoView({block:'center',behavior:'instant'});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  });
  await target.hover({timeout:5000});
  const tgt=await target.evaluate(el=>{
    const q=el.getBoundingClientRect();
    return {k:el.dataset.smPick,x:q.left+q.width/2,y:q.top+q.height/2,sy:window.scrollY};
  });
  // No more scrolling or locator clicks until the user has picked that exact UID.
  const hit=()=>pg.evaluate(({x,y,k})=>{
    const e=document.elementFromPoint(x,y),r=e?.closest('[data-sm-row]'),pick=e?.closest('[data-sm-pick]');
    const q=document.querySelector('.sm-table [data-sm-pick="'+k+'"]')?.getBoundingClientRect();
    return {k:r?.dataset.smRow,button:pick?.dataset.smPick,sy:window.scrollY,
      hit:[e?.tagName,e?.id,e?.className],at:[x,y],box:q&&[q.x,q.y,q.width,q.height],
      held:!!YG.state.scHoldT,rows:[...document.querySelectorAll('.sm-table [data-sm-row]')].slice(0,4).map(x=>x.dataset.smRow)};
  },tgt);
  await pg.mouse.move(tgt.x, tgt.y); await pg.mouse.move(tgt.x + 2, tgt.y);
  const before=await hit();
  ok('aim', tgt.k===L0[3] && before.k===tgt.k && before.button===tgt.k,JSON.stringify(before));
  // new data from FM: everything re-sorts
  ctl(true, 1); let changed = false;
  for (let i = 0; i < 30 && !changed; i++) { await sleep(300); await pg.mouse.move(tgt.x + (i % 2), tgt.y); changed = await pg.evaluate(() => YG.state.data.gameDate === '2027-10-21'); }
  ok('new data', changed, 'gameDate moved');
  await sleep(1200);
  const under=await hit();
  ok('hover-hold', under.k===tgt.k && under.button===tgt.k && under.rows.join()===L0.slice(0,4).join(), 'aimed '+tgt.k+' · under pointer now '+JSON.stringify(under));
  ok('scroll', Math.abs(under.sy - tgt.sy) < 2, tgt.sy + ' → ' + under.sy);
  // click: the player who opens is the one aimed at
  await pg.mouse.click(tgt.x, tgt.y); await sleep(600);
  const file=await pg.evaluate(()=>{
    const o=document.querySelector('.sm-file');
    return {key:o?.dataset.smKey,name:o?.querySelector('.sm-id h3')?.textContent};
  });
  const nm = await pg.evaluate(k=>YG.scModel(YG.state.data).all.find(p=>p.key===k)?.name,tgt.k);
  ok('opens aimed', !!nm && file.key===tgt.k && file.name===nm, nm+' · file '+file.key);
  // After the pointer leaves, the update must reach the table. Keep the
  // selected file on the same UID and open its original scouting report.
  await pg.mouse.move(5, 5); await sleep(2500);
  const L1 = await ids();
  ok('catches up', L1.length===14 && L1[3]!==tgt.k && L0.every(k=>L1.includes(k)), 'order '+L0.slice(0,4).join(',')+' → '+L1.slice(0,4).join(','));
  ok('file retained', await pg.getAttribute('.sm-file','data-sm-key')===tgt.k, tgt.k);
  await pg.click('.sm-file [data-scp]');
  const shown=await pg.textContent('.sc-ov .sc-dt-id h2');
  ok('report', !!nm && shown.includes(nm),nm+' · report '+shown);
  await pg.keyboard.press('Escape'); await pg.waitForSelector('.sc-ov',{state:'detached'});
  // attr-range-v1 (scouting thread): a man FM shows with a scouted range keeps that range on the card (scores use the middle)
  await pg.evaluate(()=>YG.scOpen('i970000'));
  const rg=/9[~-]13/.test(await pg.innerText('.sc-ov .sc-box'));
  await pg.keyboard.press('Escape'); await pg.waitForSelector('.sc-ov',{state:'detached'});
  ok('range shown', rg, 'card shows 9~13');
  ok('errors', !errs.length, errs.slice(0, 2).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log('sh: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  process.exitCode=rows.every(r=>r[1])?0:1;
  } finally {srv.kill(); if (b) await b.close();}
})().catch(e=>{console.error(e);process.exitCode=2;});
