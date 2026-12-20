// Mock league schedule and recorded appearances for the isolated Bradford browser.
async function seed(page) {
  await page.evaluate(() => {
    const Y = YG, d = Y.state.data, first = d.squad.find(p=>p.id===1008), second = d.squad.find(p=>p.id===1011);
    const opponents = d.table.map(t=>t.team).filter(t=>t!==d.club && t!=='위건' && t!=='스완지').concat('스완지');
    const game = (date,opp,home,gf,ga) => ({date,opp,home,comp:d.division,lg:true,club:d.club,season:d.season,
      gf,ga,res:gf>ga?'W':gf===ga?'D':'L'});
    const rows = Array.from({length:37},(_,i)=>{
      let date = new Date(Date.parse('2028-08-04')+i*6*86400000).toISOString().slice(0,10);
      if (['2028-09-21','2028-11-02','2028-12-07','2029-01-16','2029-03-08'].includes(date))
        date = new Date(Date.parse(date)+86400000).toISOString().slice(0,10);
      const gap = i%3===1, goals = (i*13%5)%3;
      return game(date,opponents[i%22],i<22,gap ? goals : goals+1,gap ? goals+1 : goals);
    });
    rows.push(game('2029-03-08','포츠머스',false,1,2),game('2029-01-16','스완지',true,2,0),
      game('2028-12-07','헐 시티',true,1,1),game('2028-09-21','옥스퍼드',false,1,3),
      game('2028-11-02','위건',false,2,0),game('2029-04-12','위건',true,1,1));
    const log = Y.careerKey(d,'matchlog');
    Y.saveJson(log,(Y.loadJson(log,[]) || []).filter(g=>!rows.some(x=>g.date===x.date && g.opp===x.opp)).concat(rows));
    const perf = Y.xb.perfAll(d);
    for (const i of [2,8,16,21,26,32,36,38,41,42]) {
      const g = rows[i], id = g.date+'|'+g.opp;
      if (!perf.games.some(p=>p.id===id)) perf.games.unshift({...g,id,league:true,ps:[first,second].map((p,j)=>({
        n:p.name,id:p.id,m:90,g:g.opp==='위건' ? (g.home?!j:j)*g.gf : 0,a:0
      }))});
    }
    Y.saveJson('yagobi.perf.'+(d.career?d.career+'|':'')+d.club+'|'+d.season,perf);
    window.shopSeed = {rows,log};
  });
}

module.exports = async function shop(page, assert) {
  await seed(page);
  const body = page.locator('#t8-content'), buy = body.locator('[data-t8buy]');
  const open = id => page.evaluate(id=>YG.mods.top8.open(id),id);
  const spent = () => page.evaluate(()=>YG.shop.__x.shop().spent/YG.shop.__x.CUR.per);
  const initial = await spent();
  const conditions = await page.evaluate(() => {
    const Y=YG, d=Y.state.data, m=Y.mods.t8shop, s=Y.shop.__x.shop(), cards=Y.cardsAll(d);
    const {log,rows}=shopSeed;
    const saved=Y.loadJson(log,[]), [a,h]=rows.slice(-2);
    const ids = (games,c=cards) => {
      Y.saveJson(log,games);
      return m.items({d,s,cards:c}).map(x=>x.id);
    };
    try {
      const invalid=[{club:'외부'}, {season:'2027/28'}, {comp:'FA컵'}, {lg:false}, {home:false},
        {date:'2029-04-26'}, {res:'L'}, {gf:null}, {done:false}, {pen:'W'}, {st:'플레이오프'}];
      return {single:ids([a]), both:ids([a,h]),noCards:ids([a,h],{list:[]}), bad:invalid.filter(p=>ids([a,{...h,...p}]).includes('pair'))};
    } finally { Y.saveJson(log,saved); }
  });
  assert.deepEqual(conditions,{single:['stitch'],both:['pair','stitch'],noCards:['pair'],bad:[]});
  const preview = await page.evaluate(async ()=>{
    const Y=YG, d=Y.state.data, m=Y.mods.t8shop, x=Y.shop.__x;
    const offer = () => {
      const ctx = {d,v:{},s:x.shop(),cards:Y.cardsAll(d)};
      m.items(ctx).find(it=>it.id==='pair').render(ctx);
      return ctx.v.offer;
    };
    const commit = ({q,value,valid}) => m.buy(q,value,valid);
    const replay = offer();
    d.archive=true;
    const archived = await commit(replay);
    delete d.archive;
    const old = offer(), saved=Y.loadJson(shopSeed.log,[]);
    Y.saveJson(shopSeed.log,saved.slice(0,-1));
    const changed = await commit(old);
    Y.saveJson(shopSeed.log,saved);
    const save=Y.saveJson;
    let failed;
    try { Y.saveJson = ()=>false; failed=await commit(offer()); }
    finally { Y.saveJson=save; }
    window.oldOffer=offer();
    return [archived.ok,changed.ok,failed.ok,m.list('pair').length];
  });
  assert.deepEqual(preview,[false,false,false,0]);
  assert.equal(await spent(),initial);
  await page.evaluate(()=>YG.shop.open());
  await page.locator('#ys2 [data-t8-open="pair"]').click();
  await page.waitForSelector('#t8-stage[data-page="pair"]');
  await page.keyboard.press('Escape');
  assert.ok(await page.locator('#ys2').isVisible());
  await page.locator('#ys2 [data-do="close"]').first().click();
  assert.ok(await open('pair'));
  assert.match(await body.innerText(),/위건전 기념표/);
  assert.match(await body.innerText(),/1승 1무 · 승점 4/);
  await body.locator('.tc-away').click();
  assert.ok(await body.locator('[data-ycard]').count()>=2);
  await buy.click();
  await body.locator('.tc-owned').waitFor();
  assert.equal(await spent(), initial+800);
  assert.equal(await page.evaluate(async ()=>{
    const {q,value,valid}=oldOffer;
    return (await YG.mods.t8shop.buy(q,value,valid)).ok;
  }),false);
  const retained = await page.evaluate(async ()=>{
    const Y=YG, d=Y.state.data, x=Y.shop.__x, s=x.shop(), m=Y.mods.t8shop;
    await new Promise(resolve=>Y.loadMod('awayticket',resolve));
    const old=Y.mods.awayticket, record=m.list('pair')[0], t=Object.values(s.x3.away)[0];
    return {date:t.date,cost:m.quote('pair',record.key).cost,buy:old.buy(s,d,record.career,t,x.CUR.per)};
  });
  assert.deepEqual(retained,{date:'2028-11-02',cost:0,buy:false});

  assert.ok(await open('stitch'));
  assert.equal(await body.locator('.tc-thread').count(),43);
  await body.locator('[data-tc="cross"]').click();
  await body.locator('[data-tcpick="s1"]').selectOption({index:1});
  await body.locator('[data-tcpick="s2"]').selectOption({index:1});
  assert.equal(await body.locator('.tc-pin').count(),3);
  await buy.click();
  await page.waitForFunction(()=>YG.mods.t8shop.list('stitch').length===1);
  assert.equal(await spent(),initial+1600);
  await open('stitch');
  assert.equal(await body.locator('.tc-pin').count(),3);
  await body.locator('[data-tc="rib"]').click();
  await buy.click();
  await page.waitForFunction(()=>YG.mods.t8shop.list('stitch')[0].value.style==='rib');
  assert.equal(await spent(),initial+1600);
  // A paid embroidery must survive partial card and appearance history eviction.
  const original = await body.locator('.tc-names').innerText();
  await page.evaluate(()=>{
    const Y=YG, {log,rows}=shopSeed, d=Y.state.data;
    const p='yagobi.perf.'+(d.career?d.career+'|':'')+d.club+'|'+d.season;
    const c=Y.careerKey(d,'cards'), perf=Y.xb.perfAll(d), cards=Y.cardsAll(d);
    const pins=Y.mods.t8shop.list('stitch')[0].value.pins;
    const [one,two]=pins.map(pin=>JSON.parse(pin.at)[0]);
    shopSeed.restore=()=>{Y.saveJson(c,cards);Y.saveJson(p,perf);Y.saveJson(log,rows);};
    Y.saveJson(log,rows.filter(g=>g.date!==one));
    Y.saveJson(p,{...perf,games:perf.games.filter(g=>g.date!==two)});
    const oldCard=JSON.parse(pins[2].k)[1];
    Y.saveJson(c,{...cards,list:cards.list.filter(card=>card.k!==oldCard)});
  });
  await open('stitch');
  assert.equal(await body.locator('.tc-names').innerText(),original);
  assert.equal(await body.locator('.tc-pin').count(),3);
  assert.equal(await body.locator('.tc-gap').count(),0);
  await body.locator('[data-tc="cross"]').click();
  await buy.click();
  await page.waitForFunction(()=>YG.mods.t8shop.list('stitch')[0].value.style==='cross');
  assert.equal(await page.evaluate(()=>YG.mods.t8shop.list('stitch')[0].value.pins.length),3);
  assert.equal(await spent(),initial+1600);
  await page.evaluate(()=>YG.saveJson(shopSeed.log,[]));
  await open('stitch');
  assert.equal(await body.locator('.tc-names').innerText(),original);
  assert.equal(await body.locator('.tc-pin').count(),3);
  assert.equal(await body.locator('.tc-gap').count(),0);
  await page.evaluate(()=>{
    shopSeed.restore();
    const {log,rows}=shopSeed;
    const last=rows[rows.length-1];
    YG.saveJson(log,rows.slice(0,-1).concat({...last,gf:0,ga:1,res:'L'}));
  });
  await open('stitch');
  assert.equal(await body.locator('.tc-names').innerText(),original);
  await body.locator('[data-tcpick=copy]').selectOption('new');
  assert.equal(await body.locator('.tc-pin').count(),2);
  assert.equal(await buy.count(),0);
  await page.evaluate(()=>{shopSeed.restore();YG.state.data.gameDate='2029-04-11';});
  await open('stitch');
  assert.equal(await body.locator('.tc-pin').count(),2);
  assert.ok(!(await body.innerText()).includes('2029.04.12'));
  assert.equal(await buy.count(),0);
  await page.evaluate(()=>{YG.state.data.gameDate='2029-04-21';});
  // A new result adds a stitch. The season can still be read after a division change.
  await page.evaluate(()=>{
    const Y=YG, {log,rows}=shopSeed, next={...rows[0],date:'2029-04-19',opp:'루턴'};
    Y.saveJson(log,rows.concat(next));
  });
  await open('stitch');
  assert.equal(await body.locator('.tc-thread').count(),44);
  await page.evaluate(()=>{
    const d=YG.state.data;
    window.oldSeason={season:d.season,division:d.division,gameDate:d.gameDate};
    Object.assign(d,{season:'2029/30',division:'프리미어 리그',gameDate:'2029-08-01'});
  });
  await open('stitch');
  assert.equal(await body.locator('.tc-thread').count(),44);
  assert.equal(await buy.count(),0);
  // Buy an older away ticket first. Pairing it must cost nothing even in a three-game series.
  const legacy = await page.evaluate(()=>{
    const Y=YG, d=Object.assign(Y.state.data,oldSeason), {rows,log}=shopSeed;
    const [a,h]=rows.slice(-2), opp='플리머스 B', x=Y.shop.__x, old=Y.mods.awayticket;
    const away = {...a,date:'2029-02-14',opp}, home={...h,date:'2029-04-20',opp};
    Y.saveJson(log,[away,home,{...home,date:'2029-03-16',gf:0,ga:1,res:'L'}]);
    d.recent=[away,home];
    const career=x.bridge.canon(d.career||d.club);
    return x.bridge.store(s=>{
      const t=old.games(d,s,career).find(g=>g.opp===opp);
      return old.buy(s,d,career,t,x.CUR.per);
    });
  });
  assert.equal(legacy,true);
  await open('pair');
  await body.locator('[data-tcpick=h]').selectOption('2029-04-20');
  assert.match(await buy.innerText(),/무료/);
  await buy.click();
  await body.locator('.tc-owned').waitFor();
  assert.equal(await spent(),initial+2400);
  assert.equal(await page.evaluate(()=>YG.mods.t8shop.list('pair').length),2);
};
module.exports.seed = seed;
