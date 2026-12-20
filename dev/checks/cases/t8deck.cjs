// Through top8_test.js. Only the in-memory Bradford mock and isolated browser storage are used.
'use strict';
async function seed(page) {
  return page.evaluate(() => {
    const d = YG.state.data, cards = YG.cardsAll(d), D = YG.deckAll(d), id = YG.deckId(d);
    const slots = YG.deckBuild(d,cards,D).slots;
    const players = [1000,1004,1002,1019,1018,1005,1006,1007,1008,1009,1010];
    const ratings = [66,73,71,85,65,75,72,63,68,62,66];
    const keys = {}, prev = '2027/28', hist = [], add = (pid,t,ovr,sea,k) => {
      const p = d.squad.find(x => +x.id === pid);
      if (!p) throw Error('Expected the dev/livetest Bradford squad');
      const c = {k:'t8mock-' + k,t,n:p.name,id:p.id,kp:!!p.keeper,pos:p.pos,ovr,club:d.club,sea,st:p.stats || [],date:sea === prev ? '2028-04-11' : d.gameDate};
      cards.list.push(c);
      return c;
    };
    cards.list = cards.list.filter(c => !c.k.startsWith('t8mock-'));
    slots.forEach((sl,i) => {
      const t = [2,3].includes(i) ? 'wall' : i === 0 ? 'keeper0' : 'motm';
      keys[i] = add(players[i],t,ratings[i],d.season,'now-'+i).k;
      hist.push({...add(players[i],t,ratings[i]-1,prev,'old-'+i),slot:YG.posName(sl.pos)});
    });
    const key = add(1001,'wall',69,d.season,'rb').k;
    add(1013,'keeper0',64,d.season,'gk');
    add(1001,'wall',68,prev,'old-rb');
    add(1014,'wall',65,prev,'old-cb');
    add(1003,'motm',71,prev,'old-dm');
    D.decks[id] = {picks:keys};
    D.hall = D.hall.filter(h => h.id !== d.club + '|' + prev);
    D.hall.push({id:d.club + '|' + prev,club:d.club,season:prev,formation:d.formation,grade:'B',score:73,ovr:69,bonus:4,
      cards:hist,rep:hist[1],syn:['철벽 라인'],when:'2028-05-01'});
    YG.saveJson(YG.careerKey(d,'cards'),cards);
    YG.saveJson(YG.careerKey(d,'deck'),D);
    return {slot:1,key};
  });
}

async function test(page, assert) {
  const initial = await seed(page);
  const open = async (id, v = {}) => {
    assert.equal(await page.evaluate(([id,v]) => YG.mods.top8.open(id,v),[id,v]),true);
    await page.waitForSelector('#t8-stage[data-page="'+id+'"]');
  };
  const state = () => page.evaluate(() => {
    const d = YG.state.data, D = YG.deckAll(d), B = YG.deckBuild(d);
    return {cards:B.slots.map(s => s.c?.k),points:B.score,grade:B.grade,bonus:B.bonus,mean:B.ovr,
      saved:JSON.stringify(D),balance:YG.ybx_.wallet()};
  });
  const start = await state();
  assert.deepEqual([start.mean,start.bonus,start.points,start.grade],[70,4,74,'B']);
  const controls = k => page.locator('[data-t8d="'+k+'"]');
  await page.evaluate(() => YG.go('deck'));
  await page.waitForSelector('#view-deck [data-t8-open=swap]');
  assert.equal(await page.locator('#view-deck [data-t8-open=quiz]').count(),1);
  await page.locator('#view-deck [data-dkslot="1"]').evaluate(b => b.click());
  await page.locator('#view-deck .dk-picker [data-k="t8mock-rb"]').evaluate(b => b.click());
  await page.waitForSelector('#t8-stage[data-page=swap]');
  assert.match(await page.locator('.t8d-summary').innerText(),/철벽 라인/);
  assert.deepEqual(await page.locator('.t8d-row b').allTextContents(),['70','69','+4','+6','74','75']);
  assert.match(await page.locator('.t8d-ranks').innerText(),/A까지 5점/);
  const choices = await controls('pick').locator('option').evaluateAll(nodes => nodes.map(n => n.value));
  assert.ok(choices.includes(initial.key));
  assert.ok(!choices.includes('t8mock-gk') && !choices.includes('t8mock-now-2') && !choices.includes('t8mock-old-rb'));
  await controls('cancel').click();
  assert.deepEqual(await state(),start);
  for (const key of ['t8mock-gk','t8mock-now-2','t8mock-old-rb','missing']) {
    assert.equal(await page.evaluate(key => YG.mods.top8.open('swap',{slot:1,key}),key),false);
  }
  await open('swap',initial);
  await controls('apply').click();
  const after = await state();
  assert.equal(after.points,75);
  assert.equal(after.balance,start.balance);
  const expected = start.cards.slice(); expected[1] = initial.key;
  assert.deepEqual(after.cards,expected);
  await open('swap',{slot:1,key:'t8mock-now-1'});
  assert.match(await page.locator('.t8d-summary').innerText(),/해제/);
  await controls('cancel').click();
  // Re-read stale state just before committing. Never save the preview calculated against the earlier deck.
  await open('swap',{slot:1,key:'t8mock-now-1'});
  await page.evaluate(() => {
    const d = YG.state.data, cs = YG.cardsAll(d);
    cs.list.find(c => c.k === 't8mock-now-1').ovr -= 12;
    YG.saveJson(YG.careerKey(d,'cards'),cs);
  });
  await controls('apply').click();
  assert.equal((await state()).saved,after.saved);
  assert.match(await page.locator('.t8-status').innerText(),/바뀌었어요/);
  await controls('cancel').click();

  await open('quiz');
  assert.equal(await page.locator('.t8d-secret span').textContent(),'?');
  const answers = page.locator('[data-t8d-answer]');
  assert.equal(await answers.count(),3);
  const name = await page.evaluate(() => {
    const h = YG.deckAll(YG.state.data).hall.at(-1);
    return h.cards.find(c => c.slot === document.querySelector('.t8d-secret b').textContent).n;
  });
  const names = await answers.locator('.t8d-person b').allTextContents();
  assert.equal(new Set(names).size,3);
  assert.ok(names.includes(name));
  await answers.nth(names.indexOf(name)).click();
  assert.match(await page.locator('.t8d-question [role=status]').innerText(),/맞혔어요/);
  assert.equal(await page.locator('.t8d-secret span').textContent(),name);
  await controls('next').click();
  assert.equal(await page.locator('.t8d-secret span').textContent(),'?');
  await page.keyboard.press('Escape');
  assert.deepEqual(await state(),after);
  // No complete hall, duplicate positions, duplicate player or not enough alternatives -> no quiz.
  const missing = await page.evaluate(() => {
    const d = YG.state.data, D = YG.deckAll(d), original = D.hall.at(-1);
    const has = (h,list) => {
      YG.saveJson(YG.careerKey(d,'deck'),{...D,hall:[h]});
      return YG.mods.t8deck.items({d,cards:{list}}).some(i => i.id === 'quiz');
    };
    const L = YG.cardsAll(d).list;
    return [has({...original,cards:original.cards.slice(1)},L),
      has({...original,cards:original.cards.map(c => ({...c,slot:'CB'}))},L),
      has({...original,cards:[original.cards[0],...original.cards.slice(0,-1)]},L),
      has(original,L.filter(c => c.sea === d.season || c.k === 't8mock-old-rb'))];
  });
  assert.deepEqual(missing,[false,false,false,false]);
  await seed(page);
  // A manual swap can free the next-best candidate on another automatic slot.
  const auto = await page.evaluate(() => {
    const d = YG.state.data, cs = YG.cardsAll(d), D = YG.deckAll(d), picks = D.decks[YG.deckId(d)].picks;
    const slot = 2;
    delete picks[slot];
    const c = cs.list.find(c => c.k === 't8mock-rb');
    c.ovr = 96; c.pos = YG.posName(YG.deckBuild(d).slots[slot].pos);
    Object.assign(cs.list.find(x => x.k === picks[1]),{ovr:99,pos:c.pos});
    YG.saveJson(YG.careerKey(d,'cards'),cs);
    YG.saveJson(YG.careerKey(d,'deck'),D);
    return {slot:1,key:'t8mock-now-2'};
  });
  const preAuto = await state();
  await open('swap',auto);
  await controls('apply').click();
  assert.equal((await state()).saved,preAuto.saved);
  assert.match(await controls('apply').textContent(),/자동 정렬/);
  await controls('apply').click();
  assert.equal((await state()).cards[auto.slot],auto.key);
}
module.exports = test;
module.exports.seed = seed;
