// Synthetic finished events in the isolated livetest browser. No wallet or album grants.
async function seed(page) {
  await page.evaluate(() => {
    const Y = YG, d = Y.state.data, H = Y.ybx_;
    const player = id => d.squad.find(p => p.id === id);
    const a = player(1008), b = player(1011);
    const game = (date, opp, home, theirs, events) => {
      const r = {date, home:home ? d.club : opp, away:home ? opp : d.club, mineHome:home, comp:d.division,
        league:true, hs:home ? events.length : theirs, as:home ? theirs : events.length};
      r.id = [date,r.home,r.away].join('|');
      r[home ? 'hMen' : 'aMen'] = [a,b].map(p => ({name:p.name,id:p.id,no:p.number,
        goals:events.filter(x => x[1] === p).length, assists:events.filter(x => x[2] === p).length}));
      r.ev = events.map(([t,who,ast]) => ({k:'goal', inc:1, t, home, who:who.name, ast:ast?.name || ''}));
      return r;
    };
    const last = game('2029-04-12','위건',true,1,[[73,a,b]]);
    const first = game('2028-11-02','위건',false,0,[[38,b,a],[69,b]]);
    const rows = [last, game('2029-03-08','포츠머스',false,2,[[56,a]]),
      game('2029-01-16','스완지',true,0,[[8,a],[81,a]]), game('2028-12-07','헐 시티',true,1,[[42,a]]),
      first, game('2028-09-21','옥스퍼드',false,3,[[22,a]])];
    const key = Y.careerKey(d,'matches'), saved = Y.loadJson(key,{});
    saved.list = [...rows, ...(saved.list || []).filter(r => !rows.some(x => x.id === r.id))];
    Y.saveJson(key, saved);
    const shop = H.shop();
    H.records();
    const line = {kind:'b',fixture:first.id,scorer:a.name,comp:d.division,sea:d.season,cup:false,
      key:[H.ck(),'b',first.id,100].join('|'),day:first.date,match:d.club + ' vs 위건',
      res:'l',pick:'Pointon 1골 이상',odds:2.4,net:-10,amt:10};
    if (!shop.ybBook.log.some(x => x.key === line.key)) shop.ybBook.log.unshift(line);
    H.save();
    window.goalSeed = {rows,line};
  });
}

module.exports = async function goals(page, assert) {
  await seed(page);
  const results = await page.evaluate(() => {
    const Y = YG, d = Y.state.data, s = Y.ybx_.shop(), cards = Y.cardsAll(d), {rows,line} = goalSeed;
    const test = (list, q = line, deck = cards) => {
      const orig = Y.mcStore;
      try {
        Y.mcStore = () => ({list});
        return Y.mods.t8goals.items({d,cards:deck,s:{ybBook:{log:q ? [q] : []}}}).map(x => x.id);
      } finally { Y.mcStore = orig; }
    };
    const [b,,,,a] = rows, opposite = {...a.ev[0],home:true}, extra = {...b.ev[0],home:false};
    const bad = [
      [a], [b], [a,{...b,comp:'친선 경기'}], [a,{...b,done:false}], [a,{...b,ev:[]}],
      [a,{...b,season:'2027/28'}], [a,{...b,replay:true}], [a,{...b,club:'다른 팀'}],
      ...[{og:true},{pen:true},{void:true},{inc:0},{ast:''},{ast:b.ev[0].who}].map(p => [a,{...b,ev:[{...b.ev[0],...p}]}]),
      [a,{...b,hMen:b.hMen.map(p => ({...p,assists:0}))}],
      [a,{...b,hMen:b.hMen.map(p => ({...p,goals:0}))}],
      [a,{...b,hMen:b.hMen.map(p => ({...p,goals:1-p.goals}))}],
      [b,{...a,ev:[a.ev[0],{...a.ev[1],t:a.ev[0].t+3}]}],
      [{...b,hs:2,ev:[...b.ev,opposite]}], [a,{...a,ev:[extra]}]
    ];
    const missing = {list:cards.list.filter(c => c.id !== 1008)};
    const other = {list:cards.list.concat({...cards.list.find(c => c.id === 1008),id:31337})};
    return {
      ids:test(rows), missing:test(rows,line,missing), homonyms:test(rows,line,other), unbet:test(rows,null),
      report:test([{...a,ev:null}]),
      badTotals:test([{...a,ev:[],as:1}]),
      guessed:test([{...a,ev:a.ev.map(e => ({...e,inc:0}))}]),
      conflict:test([{...a,aMen:a.aMen.map(p => ({...p,goals:1}))}]),
      invalid:bad.filter(list => test(list).includes('duo')).length,
      wrong:[{res:'v'},{res:'x'},{res:'o'},{cup:true},{replay:true},{kind:'t'},{fixture:b.id},{scorer:''},
        {key:'foreign'},{day:'2029-01-16'},{season:'old',sea:'2027/28'}].filter(x => test(rows,{...line,...x}).includes('pick')).length,
      wallet:Y.ybx_.wallet(), receipts:JSON.stringify(s.ybBook)
    };
  });
  assert.deepEqual(results.ids, ['duo','ten','pick']);
  assert.deepEqual(results.report, ['ten','pick']);
  for (const key of ['badTotals','guessed','conflict']) assert.deepEqual(results[key], [], key);
  assert.ok(!results.invalid && !results.wrong);
  assert.ok(!results.homonyms.includes('duo') && !results.missing.includes('pick'));
  assert.ok(results.unbet.includes('ten') && !results.unbet.includes('pick'));
  async function open(id) {
    await page.evaluate(id => YG.mods.top8.open(id), id);
    await page.waitForSelector('#t8-stage[data-page="' + id + '"]');
    return page.locator('#t8-content');
  }
  const body = await open('duo');
  const names = () => body.locator('.t8g-card>span:not(.t8g-kit)').allTextContents();
  const front = await names();
  await body.locator('.t8g-board [data-g-scene]').click();
  assert.deepEqual(await names(), front.slice().reverse());
  const numbers = () => body.locator('.t8g-knit i').allTextContents();
  const orig = await numbers();
  assert.deepEqual(orig, ['10','12']);
  await body.locator('[data-g-order]').click();
  assert.deepEqual(await numbers(), orig.slice().reverse());
  assert.equal(await page.evaluate(() => YG.ybx_.wallet()), results.wallet);
  // Losing one of the two assists between the preview and checkout must never spend a coin.
  await page.evaluate(() => {
    const k = YG.careerKey(YG.state.data,'matches'), saved = YG.loadJson(k,{});
    saved.list = saved.list.slice(1); YG.saveJson(k,saved);
  });
  await body.locator('[data-t8buy="scarf"]').click();
  await page.waitForSelector('#t8-stage',{state:'detached'});
  assert.equal(await page.evaluate(() => YG.ybx_.wallet()), results.wallet);
  await seed(page);
  await open('duo');
  await body.locator('[data-g-order]').click();
  await body.locator('[data-t8buy="scarf"]').click();
  await page.waitForFunction(() => YG.mods.t8shop.list('scarf').length === 1);
  await open('duo');
  assert.deepEqual(await numbers(), orig.slice().reverse());
  await body.locator('[data-g-order]').click();
  await body.locator('[data-t8buy="scarf"]').click();
  await page.waitForFunction(first => YG.mods.t8shop.list('scarf')[0].value.left === first, '1008');
  await open('ten');
  assert.match(await body.innerText(), /8골 중\s*6골 확인/);
  assert.equal(await body.locator('.t8g-game').count(), 5);
  assert.equal(await body.locator('.t8g-game [data-ycard]').count(), 6);
  await body.locator('.t8g-game [data-ycard]').first().click();
  await page.waitForSelector('.yc-ov');
  assert.match(await page.locator('.yc-ov h2').innerText(), /Pointon/);
  await page.locator('.yc-ov .tw-x').click();
  await open('pick');
  assert.deepEqual(await names(), ['Bobby Pointon','Calum Kavanagh']);
  assert.doesNotMatch(await body.innerText(), /코인|금액|걸기|정산|적중|보상|배당/);
  await body.locator('[data-g-scene="1"]').click();
  assert.match(await body.innerText(), /69′/);
  await body.locator('[data-mcsel]').click();
  await page.waitForFunction(() => YG.state.mcSel === goalSeed.line.fixture);
  await page.evaluate(() => {
    const row = structuredClone(goalSeed.rows[4]);
    Object.assign(row.ev[1],{t:90,tx:'90+5'});
    YG.saveJson(YG.careerKey(YG.state.data,'matches'),{list:[row]});
  });
  await open('pick');
  assert.match(await body.innerText(), /90\+5′/);
  await page.evaluate(() => YG.saveJson(YG.careerKey(YG.state.data,'matches'),{list:[{...goalSeed.rows[4],ev:null}]}));
  await open('pick');
  assert.match(await body.locator('.t8g-list').innerText(), /2골/);
  assert.doesNotMatch(await body.locator('.t8g-list').innerText(), /′|도움/);
  await open('ten');
  assert.match(await body.innerText(), /2골 확인/);
  assert.equal(await body.locator('.t8g-game [data-ycard]').count(),1);
  // Retain the actual pair and their shirt numbers if the archive later rolls them off.
  await page.evaluate(() => YG.saveJson(YG.careerKey(YG.state.data,'matches'),{list:[]}));
  await open('duo');
  assert.deepEqual(await numbers(), orig);
  assert.equal(await page.evaluate(() => YG.mods.top8.open('pick')), false);
  // The separate card limit can reclaim one or both cards. Only their links go away.
  for (const count of [1,2]) {
    await page.evaluate(count => {
      const cards = YG.cardsAll(YG.state.data);
      YG.cardsAll = () => ({...cards,list:count === 2 ? [] : cards.list.filter(c => c.id !== 1008)});
    },count);
    await open('duo');
    assert.deepEqual(await numbers(), orig);
    assert.deepEqual(await names(), front);
    assert.equal(await body.locator('.t8g-card:disabled').count(),count);
    assert.equal(await body.locator('[data-ycard]').count(),2-count);
  }
  await body.locator('[data-g-order]').click();
  await body.locator('[data-t8buy="scarf"]').click();
  await page.waitForFunction(() => YG.mods.t8shop.list('scarf')[0].value.left === '1011');
  assert.equal(await page.evaluate(() => YG.ybx_.wallet()), results.wallet - 300000);
  assert.equal(await page.evaluate(() => JSON.stringify(YG.ybx_.shop().ybBook)), results.receipts);
};
module.exports.seed = seed;
