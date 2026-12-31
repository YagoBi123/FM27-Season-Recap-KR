'use strict';
// Run with Node + Playwright against mock/srv.py only.
// ctl.json = {"mode":"idle","gdate":"2029-04-21"}, synthetic r12_fixtures.cjs.
// Set NSP_BEFORE_LIVE to the original attachment's app/ai/SeasonRecapAI/live
// to reproduce B1 first. Only /mod-nsp.js is substituted, in a separate context.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
// Start the bundled synthetic server and use only its allocated port.
let origin;
async function startMock(){
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'r12-plan-'));
  fs.writeFileSync(path.join(dir,'ctl.json'),JSON.stringify({mode:'idle',gdate:'2029-04-21'}));
  // plan-current-map-r12. Keep these specific contract and career cases local.
  const seed=require('./r12_fixtures.cjs').data('nsp_plan');
  // summer-return-r12. A regular U21 player is not an outgoing loan.
  // This player is currently away, with no reported wage.
  const away=seed.youth.players.find(p=>p.name==='Juru Newleaf');
  assert.ok(away && away.wage==null && !seed.squad.some(p=>p.name===away.name));
  // return-ovr-r12. The normal data reader drops youth without a name, OVR or age.
  Object.assign(away,{ovr:67,onLoan:true,loanClub:'가람 구단'});
  // The sheet lists one starting RB, who usually plays CB. Keep his two
  // eligible positions on the player, and only the actual role in the XI.
  seed.lineup=seed.lineup.map((p,i)=>i===1?{...p,pos:'D (R)'}:p);
  const gk=seed.squad.find(p=>p.id===1012), cb=seed.squad.find(p=>p.id===1013);
  [gk.name,cb.name]=[cb.name,gk.name];  // Doru Rightline is the expiring third CB
  // A comparable top valuation makes the three targets reachable. All three
  // are qualified senior options, not D/E prospects omitted from the plan.
  Object.assign(seed.squad[2],{valueMin:'£7M',valueMax:'£9M'});
  seed.scouting.forEach((r,i)=>{
    if(!i)delete r.id;  // v1 can identify him only by his name and club
    if(i)for(const k of Object.keys(r.attrs))r.attrs[k]=Math.min(19,r.attrs[k]+(i===1?2:4));
  });
  const sample=path.join(dir,'club.json');
  fs.writeFileSync(sample,JSON.stringify(seed));
  const python = process.env.YG_PYTHON || (process.platform==='win32'?'python':'python3');
  const server = require('node:child_process').spawn(python,
    ['-B','-u',path.resolve(__dirname,'../../perf/mock/srv.py'),'0',path.resolve(process.argv[2]),dir],
    {windowsHide:true,stdio:['pipe','pipe','inherit'],env:{...process.env,
      YAGOBI_CASE_NONCE:require('node:crypto').randomUUID(),PYTHONUTF8:'1',
      MOCK_LIVE:sample}});
  const close=()=>{if(server.exitCode===null)server.kill();};
  process.once('exit',close);
  let line='';
  const port = await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{close();reject(Error('mock start timeout'));},10000);
    server.once('error',e=>{clearTimeout(timer);reject(e);});
    server.once('close',()=>{clearTimeout(timer);reject(Error('mock stopped'));});
    server.stdout.on('data',s=>{line+=s;if(line.includes('\n')){clearTimeout(timer);resolve(Number(line.trim()));}});
  });
  assert(Number.isInteger(port)&&port>0&&port<65536);
  origin='http://127.0.0.1:'+port;
  return close;
}
const date = '2029-04-21';
const club = '한솔 시티';
const nsp = '#view-nsp ';

function getMock(endpoint) {
  return new Promise((resolve, reject) => {
    // Native http does not follow redirects. No URL, host or port override.
    const req = http.get(origin + endpoint, {agent: false}, res => {
      if (res.statusCode !== 200 || !/^SimpleHTTP\/0\.6 Python\/3\./.test(res.headers.server) ||
          !/^application\/json/.test(res.headers['content-type'])) {
        res.destroy();
        reject(new Error('Expected the bundled Python mock on loopback'));
        return;
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', s => { body += s; });
      res.on('error', reject);
      res.on('end', () => {
        try { resolve(JSON.parse(body)); } catch (err) { reject(err); }
      });
    });
    req.on('error', reject);
    req.setTimeout(6000, () => req.destroy(new Error('Mock timeout')));
  });
}

async function checkMock() {
  const v = await getMock('/api/version');
  assert.equal(v.fv, 1233657478, 'srv.py checksum for idle + gdate=2029-04-21');
  assert.equal(v.report, true);
  assert.ok(Number.isSafeInteger(v.version));
  const d = await getMock('/api/live');
  assert.equal(d.version, v.version);
  assert.equal(d.club, club);
  assert.equal(d.gameDate, date);
  assert.equal(d.season, '2028/29');
  assert.equal(d.phase, 'season');
  assert.equal(d.liveMatch.match.live, false);
  assert.equal(d.squad.length, 22);
  assert.equal(d.market.transferBudgetNext, '£18M');
  assert.equal(d.squad.find(p => p.name === 'Koro Highwall').wage, 42000);
  return v.version;
}

async function visit(browser, original, test, finished = false) {
  const version = await checkMock();
  const context = await browser.newContext({viewport: {width: 1600, height: 900},
    locale: 'ko-KR', timezoneId: 'Asia/Seoul', serviceWorkers: 'block'});
  let servedOriginal = false;
  const errors = [];
  try {
    await context.route('**/*', async route => {
      const req = route.request(), u = new URL(req.url());
      if (u.origin !== origin) return route.abort('blockedbyclient');
      // The checks never require a server write, including log POSTs.
      if (req.method() !== 'GET') return route.fulfill({json: {ok: true}});
      // Separate context, same mock. Only flip the report's end-of-season flag.
      if (finished && u.pathname === '/api/live') {
        const response = await route.fetch({maxRedirects: 0});
        const report = await response.json();
        return route.fulfill({response, json: {...report, seasonComplete: true}});
      }
      if (original && u.pathname === '/mod-nsp.js') {
        servedOriginal = true;
        return route.fulfill({body: original, contentType: 'application/javascript; charset=utf-8'});
      }
      return route.continue();
    });
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.addInitScript(() => {
      localStorage.setItem('yagobi.whatsnew', '9.9.9');
      localStorage.setItem('yagobi.v6.tour', '1');
      localStorage.setItem('yagobi.v6', '1');
    });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if (e.type() === 'error') errors.push(e.text()); });
    await page.goto(origin + '/', {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => window.YG?.state?.data?.club && YG.mods?.rooms && YG.navGo);
    assert.deepEqual(await page.evaluate(() => {
      const d = YG.state.data;
      return [d.club, d.gameDate, d.version];
    }), [club, date, version]);
    // Open scouting first to populate its normal watch board, without seeding any keys.
    await page.evaluate(() => { YG.navGo('scout@today'); });
    await page.locator('#view-scout .sm [data-sm-row]').first().waitFor();
    const scoutOrder=await page.locator('#view-scout .sm-slots [data-sm-slot]').evaluateAll(
      items=>items.map(el=>el.dataset.smSlot).filter(Boolean));
    assert.ok(scoutOrder.length,'positions visible in scouting before leaving');
    await page.evaluate(() => { YG.navGo('nsp@plan'); });
    const next = page.locator(nsp + '[data-nstab="next"]');
    await next.waitFor();
    if (!await next.evaluate(e => e.classList.contains('on'))) await next.click();
    assert.equal(servedOriginal, !!original);
    await test(page,scoutOrder);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function reproduce(page) {
  const watched = await page.evaluate(() => {
    const d = YG.state.data, L = YG.mods.nsp.plan(d), s = L.SP.find(x => x.k === 'LW');
    const slot = {k: 'LW', group: 'W', n: 1, st: s.st ? [{name: s.st.x.n}] : []};
    const ranked = YG.scRank(d, slot, 'now').map(r => r.pl)
      .filter(p => p && !(p.age >= 36) && !p.agreed && !p.moved);
    return {id: s.id, ranked: ranked.length, filtered: ranked.filter(p =>
      L.info[p.name] && !L.used[p.name] && L.TG.some(x => x.n === p.name)).length};
  });
  assert.ok(watched.ranked > 0);
  assert.equal(watched.filtered, watched.ranked, 'All eligible LW recommendations are watched and unplaced');
  await page.locator(nsp + '[data-nsrec="' + watched.id + '"]').click();
  await page.locator(nsp + '.ns-recp .ns-none').waitFor();
  assert.equal(await page.locator(nsp + '.ns-recp .ns-rr').count(), 0);
  console.log('PASS B1 before | LW ranked', watched.ranked, 'unplaced, shown 0 (original info filter)');
}

async function readPlan(page) {
  const state = await page.evaluate(() => {
    const d = YG.state.data, api = YG.mods.nsp, L = api.plan(d);
    const assigned = L.SP.flatMap(s => [s.st, s.bk].filter(Boolean).map(a => a.x.n));
    return {f: api.finance(d, L), assigned, names: Object.values(L.pool).filter(x => x.tg).map(x => x.p.name)};
  });
  assert.ok(state.assigned.length > 0);
  assert.equal(new Set(state.assigned).size, state.assigned.length, 'One person per assignment');
  return state;
}

async function checkSeason(page) {
  const [today, finished, summer, calendar, lastGame] = await page.evaluate(() => {
    const data = YG.state.data;
    function read(d) {
      const slots = YG.scSlots(d), plan = YG.mods.nsp.summerSlots(d), div = document.createElement('div');
      div.innerHTML = YG.needLine(d, slots, true);
      return {
        summer: !!slots.summer,
        link: div.querySelector('[data-ndplan]')?.textContent,
        chips: Array.from(div.querySelectorAll('[data-scslot]'), el => el.dataset.scslot),
        urgent: YG.urgList(slots).map(s => s.k),
        expected: plan.filter(s => s.lv !== 'good').map(s => s.k)
      };
    }
    const july = {...data, gameDate: '2029-07-10'};
    const calendar = {...july, season: '2029', seasonComplete: false, status: {played: 4, remaining: 12}};
    return [read(data), read({...data, seasonComplete: true}), read(july),
      read(calendar), read({...calendar, status: {played: 22, remaining: 0}})];
  });
  assert.equal(today.summer, false);
  assert.match(today.link, /계획 기준 보기/);
  assert.equal(calendar.summer, false);
  for (const stage of [finished, summer, lastGame]) {
    assert.equal(stage.summer, true);
    assert.ok(stage.expected.length > 0);
    assert.deepEqual(stage.chips, stage.expected);
    assert.deepEqual(stage.urgent, stage.expected);
  }
  console.log('PASS scouting | season end, summer window and calendar league priorities match');
}

async function verifyShared(page,scoutOrder) {
  const expected = await page.evaluate(() => {
    const d = YG.state.data, slots = YG.scSlots(d), board = YG.mods.nsp.summerSlots(d);
    return {
      summer: !!slots.summer,
      shared: YG.urgList(slots).map(s => s.k),
      urgent: board.filter(s => s.lv !== 'good').map(s => s.k),
      order: board.map(s => s.k)
    };
  });
  assert.equal(expected.summer, true);
  assert.ok(expected.urgent.length > 0);
  assert.deepEqual(expected.shared, expected.urgent);
  assert.deepEqual(scoutOrder,expected.order,'entire position strip follows the summer board');
  const scout=scoutOrder.slice(0,expected.urgent.length);
  assert.deepEqual(scout, expected.shared);
  const at = selector => page.locator(nsp + selector);
  const cards = () => at('[data-sp-pos]').evaluateAll(items => items.map(el => el.dataset.spPos));
  assert.deepEqual(await cards(), expected.order.slice(0, 3));
  await at('[data-sp-all]').click();
  const all = await cards();
  assert.deepEqual(all, expected.order);
  assert.deepEqual(all.slice(0, scout.length), scout);
  console.log('PASS shared DOM | scout ' + scout.join(',') + ' / urgList ' + expected.shared.join(',') +
    ' / summer ' + all.slice(0, scout.length).join(',') + ' / total slots ' + all.length);
}

async function checkNavigation(page) {
  for (const [key, content] of [['calendar', '.sp-cal'], ['years', '.sp-panel'], ['renew', '.sp-account'], ['board', '[data-sp-pos]']]) {
    await page.locator(nsp + '.sp-subtabs [data-sp-page="' + key + '"]').click();
    await page.locator(nsp + content).first().waitFor();
    assert.equal(await page.locator(nsp + '.sp-subtabs .selected').getAttribute('data-sp-page'), key);
  }
  // b642 opens the real room. In the compact UI the detailed ranking can be folded.
  await page.evaluate(() => YG.navGo('scout@rank'));
  await page.locator('#view-scout [data-sm-view="pitch"]').click();
  await page.locator('#view-scout .sm-pitch [data-sm-place]').first().waitFor();
  assert.equal(await page.locator('#view-scout .sm-pitch [data-sm-place]').count(),11);
  assert.ok(await page.locator('#view-scout .sm-main [data-sm-row]').count()>0);
  await page.locator('#view-scout [data-sm-view="map"]').click();
  await page.evaluate(() => YG.navGo('scout@today'));
  const link = page.locator('#view-scout [data-nav="nsp@plan"]').first();
  const tools=page.locator('#view-scout details.sm-tools');
  await tools.waitFor();
  if(!await tools.evaluate(el=>el.open))await tools.locator('summary').click();
  await link.waitFor();
  assert.match(await link.innerText(),/다음 시즌 기준 보기/);
  await link.click();
  await page.locator(nsp + '[data-sp-pos]').first().waitFor();
  assert.equal(await page.evaluate(() => YG.state.view), 'nsp');
  console.log('PASS b642 | four pages, lazy ranking, scouting → summer board');
}

async function verify(page) {
  const at = selector => page.locator(nsp + selector);
  const rows = at('[data-sp-pos="LW"] .sp-cand');
  await rows.first().waitFor();
  const pos = await at('[data-sp-pos]').evaluateAll(cards => cards.map(c => c.dataset.spPos));
  const order = await page.evaluate(() => YG.mods.nsp.summerSlots(YG.state.data).map(s => s.k));
  assert.equal(pos.length, 3);
  assert.deepEqual(pos, order.slice(0, 3));
  await checkSeason(page);
  await checkNavigation(page);
  const shown = await rows.count();
  assert.ok(shown >= 2 && shown <= 3);
  const watched = rows.filter({hasText: '보드에 있음'}).first();
  const name = await watched.getAttribute('data-sp-candidate');
  const target = await page.evaluate(name => {
    const d = YG.state.data;
    const r = YG.nspRanks(d, 'LW').find(r => r.pl.name === name);
    const p = r.pl.raw;
    return {wage: p.wage, lo: p.valueMin, hi: p.valueMax, score: Math.round(r.score), grade: r.grade};
  }, name);
  assert.equal(await watched.locator('.sp-grade b').innerText(), target.grade);
  assert.equal(await watched.locator('.sp-grade small').innerText(), target.score + '점');
  const initial = await readPlan(page);
  assert.deepEqual(initial.names, []);
  assert.equal(initial.f.budget, 18000000);
  assert.equal(initial.f.cap, 1200000);
  assert.equal(initial.f.count, 13);
  assert.equal(initial.f.wages, 198500);
  console.log('PASS B1 after | LW shown', shown, 'including watched', name, '| order', pos.join(','));

  // Quickback is the lone CB until two of the three expiring CBs are kept.
  const transfer = at('[data-sp-move="RB"]');
  assert.equal(await transfer.count(), 0);
  const setCB = async decision => {
    await at('.sp-subtabs [data-sp-page="renew"]').click();
    await at('[data-sp-choice="' + decision + ':Koro Highwall"]').click();
    await at('[data-sp-choice="' + decision + ':Doru Rightline"]').click();
    await at('[data-sp-page="board"]').click();
  };
  await setCB('keep');
  assert.equal(await transfer.count(), 1);
  await transfer.click();
  const spots = await page.evaluate(() => YG.mods.nsp.plan(YG.state.data).SP
    .filter(s => s.st?.x.n === 'Moru Quickback' || s.bk?.x.n === 'Moru Quickback').map(s => s.k));
  assert.deepEqual(spots, ['RB']);
  await at('[data-sp-undo="Moru Quickback"]').first().click();
  await setCB('hold');
  assert.equal(await transfer.count(), 0);
  assert.deepEqual((await readPlan(page)).f, initial.f);
  console.log('PASS spare cover | CB 1/2 blocked, 3/2 allows RB, undo removes suggestion');

  // Two clubs and two ages, plus a repeat of the same profile in a second source.
  const identities = await page.evaluate(() => {
    const d = YG.state.data, a = {...d.scouting[0], id:null, name:'Two Namesakes'};
    const b = {...a, club:'Other Athletic'}, c = {...a, age:a.age + 1};
    const sample = {...d, scouting:[a,b,c], scouted:[{...b}], scoutSearch:[]};
    const entries = YG.scModel(sample).pool.filter(x => x.name === a.name);
    YG.scModel(d);
    return [entries.length, new Set(entries.map(x=>x.key)).size];
  });
  assert.deepEqual(identities, [3,3]);
  console.log('PASS identity | no ID, same name, separate club or age, repeat merged only for same profile');

  await watched.locator('[data-sp-buy]').click();
  const bought = await readPlan(page);
  const millions = text => {
    assert.match(text, /^£[0-9.]+M$/);
    return Math.round(Number(text.slice(1, -1)) * 1000000);
  };
  assert.deepEqual(bought.names, [name]);
  assert.equal(bought.f.buys, 1);
  assert.equal(bought.f.count, initial.f.count + 1);
  assert.equal(bought.f.min, 18000000 - millions(target.hi));
  assert.equal(bought.f.max, 18000000 - millions(target.lo));
  assert.equal(bought.f.shortfall, Math.max(0, -bought.f.min));
  assert.equal(bought.f.wages, initial.f.wages + target.wage);
  assert.ok(!(await at('[data-sp-candidate]').evaluateAll(rows => rows.map(r => r.dataset.spCandidate))).includes(name));
  console.log('PASS purchase | remaining GBP', bought.f.min, '..', bought.f.max, '| known wages', bought.f.partial);

  await at('[data-sp-pos="RB"] [data-sp-candidate="Yuri Shoremoss"] [data-sp-buy]').click();
  const pair = await readPlan(page);
  assert.deepEqual([pair.f.buys, pair.f.min, pair.f.max, pair.f.shortfall, pair.f.wages],
    [2, -8100000, 2000000, 8100000, 223800]);
  assert.match(await at('.sp-summary .risk').innerText(), /£8\.1M/);
  await at('.sp-change').filter({hasText:'Yuri Shoremoss'}).locator('[data-sp-undo]').click();
  assert.deepEqual((await readPlan(page)).f, bought.f);
  console.log('PASS combined purchases | 2 players, remaining -8100000 .. 2000000, undo restores first');

  const legacy = await page.evaluate(() => {
    const d = YG.state.data, N = YG.mods.nsp, L = N.plan(d);
    const key = YG.careerKey(d,'nsplan'), old = localStorage.getItem(key);
    const target = L.SP.find(s => s.k === 'LW'), p = d.scouting.find(p => p.name === 'Dini Cloudfall');
    const v1 = {v:1, keep:{'Koro Highwall':1}, pins:{[L.F.f]:{[target.id]:[p.name,null]}},
      add:[{n:p.name, club:p.club, age:p.age, k:'LW'}]};
    try {
      localStorage.setItem(key, JSON.stringify(v1));
      const read = () => N.finance(d,N.plan(d));
      const a = read();
      delete v1.add[0].club;
      localStorage.setItem(key, JSON.stringify(v1));
      const b = read();
      return [a.buys,a.kept,a.min,a.wages,b.min,b.wages];
    } finally { localStorage.setItem(key,old); }
  });
  assert.deepEqual(legacy,[1,1,4800000,257900,null,null]);
  console.log('PASS v1 | original names and pins retained, missing profile never imports another wage or fee');

  // Inject a conflicting second pin in this disposable context, then restore the original plan.
  const count = await page.evaluate(() => {
    const d = YG.state.data, api = YG.mods.nsp, L = api.plan(d);
    const key = YG.careerKey(d, 'nsplan'), old = localStorage.getItem(key);
    const s = JSON.parse(old), id = Object.keys(L.pool).find(n => L.pool[n].tg);
    const other = L.SP.find(a => a.k === 'RW');
    s.pins[L.F.f][other.id] = [id, id];
    try {
      localStorage.setItem(key, JSON.stringify(s));
      return api.plan(d).SP.flatMap(a => [a.st, a.bk]).filter(a => a && a.x.n === id).length;
    } finally { localStorage.setItem(key, old); }
  });
  assert.equal(count, 1);
  console.log('PASS duplicate pins | one placement across LW and RW, including backups');

  const choice = kind => at('[data-sp-choice="' + kind + ':Koro Highwall"]').click();
  await at('[data-sp-page="renew"]').first().click();
  await choice('keep');
  const kept = (await readPlan(page)).f;
  assert.equal(kept.partial, bought.f.partial + 42000);
  assert.equal(kept.raises, 0);
  assert.equal(kept.kept, 1);
  await at('[data-sp-raise="Koro Highwall"]').fill('10');
  const raised = (await readPlan(page)).f;
  assert.equal(raised.raises, 4200);
  assert.equal(raised.partial, bought.f.partial + 46200);
  assert.equal(raised.wages, bought.f.wages + 46200);
  assert.ok((await at('.sp-account').allInnerTexts()).join(' ').includes('£4,200'));
  await choice('sell');
  const sold = (await readPlan(page)).f;
  assert.equal(sold.sales, 0);
  assert.equal(sold.min, bought.f.min);
  assert.equal(sold.partial, bought.f.partial);
  await at('[data-sp-sale="Koro Highwall"]').fill('1250000');
  const paid = (await readPlan(page)).f;
  assert.equal(paid.sales, 1250000);
  assert.equal(paid.min, bought.f.min + 1250000);
  assert.equal(paid.max, bought.f.max + 1250000);
  assert.equal(paid.shortfall, Math.max(0, -paid.min));
  await choice('hold');
  assert.deepEqual((await readPlan(page)).f, bought.f);
  console.log('PASS B2 | renew +42000, raise 10% +4200, sale 0 then +1250000, hold restores plan');

  const edge = await page.evaluate(() => {
    const d = YG.state.data, api = YG.mods.nsp, L = api.plan(d);
    const fallback = api.finance({...d, market: {...d.market, transferBudgetNext: null}}, L);
    const missing = { ...L, pool: Object.fromEntries(Object.entries(L.pool).map(([key, x]) =>
      [key, x.tg ? {...x, p: {...x.p, valueMax: null}} : x])) };
    const unknown = api.finance(d, missing);
    return [fallback.budget, unknown.min, unknown.max, unknown.shortfall];
  });
  assert.deepEqual(edge, [12400000, null, null, null]);
  await at('[data-sp-page="board"]').click();
  await at('[data-sp-tools="manage"]').first().click();
  await at('[data-sp-choice="loan:Mino Reserve"]').click();
  const out = (await readPlan(page)).f;
  assert.equal(out.count, bought.f.count - 1);
  assert.equal(out.wages, bought.f.wages - 9000);
  await at('[data-sp-choice="hold:Mino Reserve"]').click();
  assert.ok(await page.evaluate(()=>YG.state.data.youth?.players?.some(p=>
    p.name==='Juru Newleaf' && p.onLoan && p.age===18 && p.ovr===67 && p.wage==null)),
    'youth loan survives import with unknown wage');
  await at('[data-sp-choice="up:Juru Newleaf"]').click();
  const back = (await readPlan(page)).f;
  assert.equal(back.count,bought.f.count+1);
  assert.equal(back.unknownWages, 1,'returning loan salary remains unknown');
  assert.equal(back.wages, null);
  assert.equal(back.partial, bought.f.wages);
  assert.match(await at('.sp-summary').innerText(), /1명 모름/);
  await at('[data-sp-choice="hold:Juru Newleaf"]').click();
  assert.deepEqual((await readPlan(page)).f,bought.f,'undo loan return restores count, fees and known wages');
  console.log('PASS loan | loan out -9000, return with missing wages remains unknown');
  console.log('PASS fallback | current budget 12400000, missing fee bound stays unknown');
}

(async () => {
  const close = await startMock();
  try {
  await checkMock();
  const {chromium} = require('playwright');
  const channel = process.env.NSP_BROWSER || 'chrome';
  assert.ok(['chrome', 'chromium'].includes(channel));
  const browser = await chromium.launch({...(process.env.YG_CHROME?{executablePath:process.env.YG_CHROME}:{channel}), headless: true, args: ['--disable-background-networking']});
  try {
    if (process.env.NSP_BEFORE_LIVE) {
      const root = path.resolve(process.env.NSP_BEFORE_LIVE);
      assert.match(root.replace(/\\/g, '/'), /\/GPT-scout-plan-build\/app\/ai\/SeasonRecapAI\/live$/);
      await visit(browser, fs.readFileSync(path.join(root, 'mod-nsp.js'), 'utf8'), reproduce);
    } else console.log('SKIP original reproduction | set NSP_BEFORE_LIVE to the attachment live folder');
    await visit(browser, null, verify);
    await visit(browser, null, verifyShared, true);
    console.log('PASS nsp_plan_test | Fictional, 2029-04-21, mock loopback');
  } finally { await browser.close(); }
  } finally { close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
