'use strict';
// Two complete final player reports from a calendar month in the Bradford mock.
async function seed(page) {
  await page.evaluate(() => {
    const Y=YG,d=Y.state.data;
    const match=(day,opp,home) => {
      const r={date:day,home:home?d.club:opp,away:home?opp:d.club,mineHome:home,comp:d.division,hs:'2',as:'2'};
      r.id=[day,r.home,r.away].join('|');
      r[home?'hMen':'aMen']=[d.squad[13],...d.squad.slice(1,12)].map((p,i)=>({
        name:p.name,no:p.number,rating:[6.5,7.1,7.1,6.9,7.2,7.5,6.6,7.0,8.1,6.4,7.6,null][i],
        shots:[0,0,1,2,1,0,3,1,5,3,4,2][i],keyPasses:[0,1,1,1,0,1,0,2,4,2,1,0][i],
        interceptions:[0,3,3,1,3,4,2,0,1,0,1,0][i],goals:i===8||i===10?1:0,
        ...(i===11?{on:71}:i===6?{off:71,gone:true}:{})
      }));
      return r;
    };
    const list=[match('2029-03-28','위건',true),match('2029-03-06','스완지',false)];
    d.fixtures=list.map(r=>({d:r.date,o:r.mineHome?r.away:r.home,h:r.mineHome,c:r.comp,gf:2,ga:2,r:'D'})).reverse();
    Y.saveJson(Y.careerKey(d,'matches'),{list});
    window.judgeSeed=list;
  });
  return {};
}
module.exports = async function judge(page,assert) {
  await seed(page);
  const facts = await page.evaluate(() => {
    const Y=YG,d=Y.state.data, saved=Y.mcStore, cards=Y.cardsAll(d), [home,away]=judgeSeed;
    function run(list,patch={},deck=cards) {
      Y.mcStore=()=>({list});
      const ctx={d:{...d,...patch},cards:deck,v:{},owned:()=>false,pay:(id,ok)=>ok?'CANBUY':''};
      return Object.fromEntries(Y.mods.r2judge.items(ctx).map(x=>[x.id,x.render(ctx).includes('CANBUY')]));
    }
    const men=(n,fn=p=>p)=>({...home,hMen:home.hMen.slice(0,n).map(fn)});
    try {
      const season=s=>run(judgeSeed,{season:s},{list:cards.list.map(c=>({...c,sea:s}))});
      return {normal:run(judgeSeed), wallet:Y.ybx_.wallet(), none:run([],{}), empty:run(judgeSeed,{},{list:[]}),
        numeric:run(judgeSeed.map(r=>({...r,hs:2,as:2}))),
        calendar:season('2029'), hyphen:season('2028-29'), full:season('2028/2029'), prior:season('2027/28'),
        playing:run(judgeSeed,{liveMatch:{match:{live:true}}}), incomplete:run([home]),
        wrong:run(judgeSeed,{fixtures:d.fixtures.map(f=>({...f,gf:4}))}),
        current:run(judgeSeed,{gameDate:'2029-03-30'}),
        missing:run([men(12,(p,i)=>i===2?{...p,interceptions:null}:p),away]),
        noRating:run([men(12,p=>({...p,rating:null}))]),
        unread:run([men(12,p=>({...p,keyPasses:null}))]),
        five:run([men(5)]),six:run([men(6)]),eleven:run([men(11)]),
        duplicate:run([men(6,(p,i)=>i===5?home.hMen[0]:p)]),
        bad:[{done:false},{multi:true},{replay:true},{friendly:true},{mineHome:false},{season:'old'},{club:'다른 팀'},
          {hs:null},{as:''},{as:' '},{hs:'2-1'},{hs:-1},{hs:false}]
          .map(x=>run([{...home,...x}]))};
    } finally { Y.mcStore=saved; }
  });
  assert.deepEqual(facts.normal,{eye:false,vote:true,duel:true});
  for(const x of [facts.numeric,facts.calendar,facts.hyphen,facts.full]) assert.deepEqual(x,facts.normal);
  for(const x of [...facts.bad,facts.none,facts.empty,facts.playing,facts.prior]) assert.deepEqual(x,{});
  for(const x of [facts.incomplete,facts.wrong,facts.current,facts.missing]) assert.equal(x.vote,undefined);
  assert.equal(facts.noRating.eye,undefined);
  for(const x of [facts.unread,facts.duplicate,facts.five]) assert.equal(x.duel,undefined);
  for(const x of [facts.six,facts.eleven]) assert.equal(x.duel,false);
  const root=page.locator('#r2-content');
  const open=async id=>{ assert.ok(await page.evaluate(id=>YG.mods.round2.open(id),id)); };
  const click=async(...keys)=>{for(const key of keys) await root.locator('[data-rj="'+key+'"]').click();};
  const buy=async id=>{
    const b=root.locator('[data-r2buy="'+id+'"]');
    await b.click();
    await b.waitFor({state:'detached'});
  };
  const wallet=()=>page.evaluate(()=>YG.ybx_.wallet());
  await open('eye');
  assert.doesNotMatch(await root.innerHTML(),/6\.5|7\.1|8\.1/);
  await click('mark-0','mark-1','mark-2','reveal');
  const table=root.locator('.rj-table');
  assert.equal(await table.locator('strong').filter({hasText:'7.1 · 공동 5위'}).count(),2);
  assert.match(await table.innerText(),/평점 없음/);
  assert.match(await table.locator('button').filter({hasText:'George Pratt'}).innerText(),/한 번 더 보고 싶어요/);
  await root.locator('[data-rj-select]').selectOption('1');
  assert.equal(await table.count(),0);
  await open('vote');
  const trio=['pick-0','pick-1','pick-2'];
  await click(...trio,'start','add-2','add-2','add-2','cast');
  assert.match(await root.innerText(),/공동 수상/);
  assert.deepEqual(await root.locator('.rj-tally strong').allTextContents(),['1½표','1½표','0표']);
  await click('reset',...trio,'start','add-0','add-0','add-0','cast');
  assert.deepEqual(await root.locator('.rj-tally strong').allTextContents(),['1표','1표','1표']);
  assert.equal(await wallet(),facts.wallet);
  await click('reset');
  await buy('vote');
  await click(...trio,'jury','add-2','add-2','add-1','cast');
  assert.equal(await root.locator('.rj-weight strong').allTextContents().then(x=>x.join('')),'0표0표0표');
  assert.doesNotMatch(await root.innerText(),/A 심사|2표/);
  await click('add-0','add-0','add-0','cast');
  assert.deepEqual(await root.locator('.rj-tally strong').allTextContents(),['2½표','2½표','1표']);
  assert.equal(await wallet(),facts.wallet-800000);
  await open('duel');
  async function game(n) {
    const draft=Array.from({length:n*2},(_,i)=>'pick-'+i);
    await click('pick-1','undo',...draft,'start');
    for(let i=0;i<n;i++) {
      await click('play-'+(i*2));
      assert.equal(await root.locator('.rj-round').count(),i);
      assert.equal(await root.locator('.rj-plays button').count(),n-i);
      await click('play-'+(i*2+1),'next');
    }
    assert.equal(await root.locator('.rj-round').count(),n);
    assert.match(await root.innerText(),/최종 결과/);
  }
  await game(3);
  assert.match(await root.locator('.rj-score').innerText(),/0 − 1/);
  assert.equal(await wallet(),facts.wallet-800000);
  await click('reset');
  await buy('duel');
  await click('long');
  await game(6);
  await open('duel');
  await click('long');
  assert.equal(await wallet(),facts.wallet-1600000);
};
module.exports.seed=seed;
