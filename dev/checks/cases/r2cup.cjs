'use strict';
async function seed(p) {
  return p.evaluate(()=>{
    const Y=YG,d=Y.state.data,comp='FA 컵';
    const games=[], list=[];
    const next={comp,opp:'맨체스터 시티',date:'2029-04-24',home:false,stage:'8강'};
    const build=(date,opp,stage,home,team)=>{
      const g={date,opp,stage,home,res:'W',gf:2,ga:1,comp};
      const r={date,home:home?d.club:opp,away:home?opp:d.club,hs:home?'2':'1',as:home?'1':'2',mineHome:home,stage,comp};
      r.id=[date,r.home,r.away].join('|');
      r[home?'hMen':'aMen']=team.map(i=>{
        const x=d.squad[i];
        return {id:x.id,name:x.name,no:x.number,rating:7.1};
      });
      list.unshift(r); games.push(g);
    };
    build('2029-01-03','포츠머스','64강',true,[0,1,2,3,4,5,6,7,8,9,10]);
    build('2029-02-14','레딩','32강 1차전',false,[0,1,2,3,4,5,6,7,8,11,12]);
    build('2029-02-21','레딩','32강 2차전',true,[0,1,2,3,4,5,6,7,8,11,13]);
    build('2029-04-21','위건','16강',true,[0,1,11,12,13,14,15,16,8,17,4]);
    d.cupRuns=[{name:comp,status:'alive',next,games}];
    d.fixtures=games.map(g=>({d:g.date,o:g.opp,c:comp,s:g.stage,h:g.home,l:false,r:g.res,gf:g.gf,ga:g.ga}));
    Y.saveJson(Y.careerKey(d,'matches'),{list});
    window.r2cupSeed={list,games,next};
    return {};
  });
}
module.exports=async function cup(p,a) {
  await seed(p);
  a.ok(await p.evaluate(()=>YG.mods.round2.open('cup')));
  const page=p.locator('#r2-content'), cards=page.locator('.r2c-player');
  a.equal(await cards.count(),4);
  a.equal(await page.locator('.r2c-path li').count(),3);
  a.match(await page.innerText(),/레딩 · 2경기/);
  await page.locator('[data-r2side=back]').click();
  a.match(await page.innerText(),/64강에 처음 쉬었어요/);
  a.match(await page.innerText(),/32강에 처음 쉬었어요/);
  a.equal(await cards.count(),14);
  await page.locator('[data-r2side=front]').click();
  await page.locator('.r2c-player:not(:disabled)').first().click();
  await p.locator('.yc-ov').waitFor();
  await p.click('.yc-ov .tw-x');
  const test=await p.evaluate(async()=>{
    const Y=YG,d=Y.state.data,cards=Y.cardsAll(d),mod=Y.mods.r2cup,source=Y.mcStore;
    const clone=x=>JSON.parse(JSON.stringify(x)),{list}=r2cupSeed;
    const results=[];
    try {
      const check=change=>{
        const fake={...d,cupRuns:clone(d.cupRuns)}, docs=clone(list), r=fake.cupRuns[0];
        change(r,docs,fake);
        Y.mcStore=()=>({list:docs});
        return mod.items({d:fake,cards}).length;
      };
      for (const f of [r=>r.next=null, r=>r.status='out',r=>r.next.stage='16강 2차전',
          r=>r.next.stage='조별',r=>r.games[0].comp='다른 대회',r=>r.games.pop(),
          (_,q)=>q.pop(),(_,q)=>q[0].hs='0',(_,q)=>q[0].hMen.pop(),(_,q)=>q[1].hMen[1].id=98765,
          (_,q)=>q[0].replay=true,(_,q)=>q[0].hMen[0].unused=true,
          (_,q)=>q.push(q[0]),(_,q,x)=>x.gameDate='2029-02-01']) results.push(check(f));
      const bye=check(r=>r.games.unshift({stage:'부전승',bye:true}));
      Y.mcStore=()=>({list});
      await new Promise(ok=>Y.loadMod('r2signal',ok));
      d.liveMatch={match:{...list[0],done:true,live:true}};
      mod.end(d);
      const signal=Y.mods.r2signal, chip=signal.chip(d);
      d.liveMatch.match.replay='True';
      const replay=signal.chip(d);
      d.liveMatch.match.replay='False';
      d.liveMatch.match.away='다른 구단';
      return {results,bye,chip,replay,other:signal.chip(d)};
    }finally {Y.mcStore=source;}
  });
  a.deepEqual(test.results,Array(14).fill(0));
  a.equal(test.bye,1);
  a.match(test.chip,/8강 진출 · 전 라운드 출전 4명/);
  a.equal(test.replay+test.other,'');
};
module.exports.seed=seed;
