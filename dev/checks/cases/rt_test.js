// rt-idb-12. An absent player aged 30+ without a transfer gets the RETIRED card.
// Run against a disposable same-origin store across two synthetic seasons.
'use strict';
const assert=require('node:assert/strict'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), {data}=require('./r12_fixtures.cjs');
const before=data('idle'), after=data('retired');
const older='Naru Loanbench', younger='Siru Watchpost', sold='Rico Oldfoot';
Object.assign(before,{season:'2027/28',gameDate:'2028-05-28',recent:[],next:[]});
before.market.departures=[];
Object.assign(before.squad.find(p=>p.name===older),{age:34,apps:31,goals:2});
Object.assign(before.squad.find(p=>p.name===younger),{age:27});
before.squad.push({...before.squad[8],name:sold,id:9945,age:33,number:33});
Object.assign(after,{gameDate:'2028-08-12',recent:[],
  next:[{date:'2028-08-15',opp:after.table[1].team,home:true,league:true,comp:after.division}]});
after.market.departures[0].club=after.market.departures[0].to;
assert.ok([older,younger,sold].every(n=>!after.squad.some(p=>p.name===n)));
assert.equal(before.career,after.career);
assert.equal(before.club,after.club);
withCase(process.argv[2],async({url,context,ctl,dir})=>{
  const ctx=await context({viewport:{width:1600,height:900},deviceScaleFactor:2});
  await ctx.addInitScript(()=>{try{
    localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');
    localStorage.setItem('yagobi.whatsnew','9.9.9');
  }catch{}});
  const p=await ctx.newPage(),errs=[];
  p.on('pageerror',e=>errs.push(String(e)));
  async function open(d) {
    const {version,...patch}=d;
    ctl({mode:'idle',date:d.gameDate,season:d.season,patch});
    await p.goto(url+'/');
    await p.waitForFunction(({year,first,sold})=>{
      const D=window.YG?.state?.data;
      if(D?.season!==year||!YG.records?.flush)return false;
      const S=YG.loadJson(YG.careerKey(D,'cards'),null);
      return first ? S?.sqm?.[sold]?.sea===year : !!S?.dep?.[sold];
    },{year:d.season,first:d===before,sold},{timeout:20000});
    return p.evaluate(async()=>{
      const key=YG.careerKey(YG.state.data,'cards');
      await YG.records.flush();
      return JSON.parse(await YG.records.read(key,true));
    });
  }
  const seed=await open(before);
  for(const [n,age] of [[older,34],[younger,27],[sold,33]]) {
    assert.equal(seed.sqm[n].ag,age);
    assert.equal(seed.sqm[n].sea,before.season);
    assert.ok(!seed.dep?.[n]);
  }
  assert.equal(seed.sqm[older].ap,31);
  assert.equal(seed.sqm[older].gl,2);
  assert.equal(seed.list.filter(c=>c.t==='bye').length,0);
  await p.goto('about:blank');
  const S=await open(after);
  const flags=Object.keys(S.seen).filter(k=>k.startsWith('ret|'));
  assert.match(flags.join(),/Loanbench/,'older player without a departure retires');
  assert.doesNotMatch(flags.join(),/Watchpost|Oldfoot/,'younger and sold players do not retire');
  assert.deepEqual(flags,['ret|'+after.club+'|'+older]);
  const bye=S.list.filter(c=>c.t==='bye');
  assert.deepEqual(bye.map(c=>c.n).sort(),[older,sold].sort());
  assert.match(bye.find(c=>c.n===older).note,/현역 은퇴 · 34세 · 2027\/28 시즌을 끝으로 \(마지막 시즌 31경기 2골\)/);
  assert.match(bye.find(c=>c.n===sold).note,/별빛 시티.*떠남/);
  await p.evaluate(()=>{document.querySelector('.pack-x,.cb-x,[data-packlater]')?.click();YG.navGo('cards@bye');});
  await p.waitForSelector('#view-cards .fw-sea .fwcard');
  const rendered=await p.locator('#view-cards .fw-sea .fwcard').evaluateAll(nodes=>
    nodes.map(e=>[e.querySelector('.fw-nm').textContent,e.querySelector('.fw-rb').textContent]).sort());
  assert.deepEqual(rendered,[['Loanbench','RETIRED'],['Oldfoot','THANK YOU']]);
  if(process.env.SHOT)await p.screenshot({path:path.join(dir,'rt2.png')});
  assert.deepEqual(errs,[]);
  console.log('PASS rt · one retirement, one transfer, younger absent · persisted and rendered');
},{data:before}).catch(e=>{console.error(e);process.exitCode=1;});
