/* Run with node dev/checks/cases/oppcard.js. Synthetic matches, no server required. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const club='North City', rival='South Town', division='Championship', date='2026-12-19';
const scorer='Dan Swift', helper='Leo Moss';
const row=(name,value,team=rival)=>({name,value,team});

for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const file=path.resolve(__dirname,'../../..',edition,'live/mod-fjcard.js');
  const document={getElementById:()=>null,createElement:()=>({}),head:{appendChild(){}}};
  const window={YG:{}};
  let rankOn=true;
  const localStorage={getItem:k=>k==='yagobi.fjrank' && !rankOn?'0':null};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,document,localStorage},{filename:file});
  const M=window.YG.mods.fjcard;
  function scene(home=true) {
    const man={name:scorer,no:23,goals:1,shots:4,onTarget:2,xg:0.67,rating:8.1};
    const men=[man], ours=[{name:scorer,no:44,goals:0,shots:9,rating:5.2}];
    const m={date,live:true,period:'SecondHalf',comp:division,mineHome:!home,
      home:home?rival:club,away:home?club:rival,hs:home?1:0,as:home?0:1,
      homeLogo:home?123:456,awayLogo:home?456:123,hMen:home?men:ours,aMen:home?ours:men};
    m[home?'hInc':'aInc']=[{type:'1',time:'68',p:scorer,p2:helper}];
    const goals={title:'득점',rows:[row('A Lee',14,'West Bromwich Albion'),row('B Yu',7,'—'),row(scorer,7)]};
    const assists={title:'도움',rows:[row(helper,9),row(scorer,3)]};
    const d={club,division,season:'2026/27',gameDate:date,status:{played:12},liveMatch:{match:m},
      stats:{date,division,league:[goals,assists]},squad:[{name:scorer,goals:99,number:44,id:789}]};
    const c={id:[date,m.home,m.away].join('|'),ours:false,hs:m.hs,as:m.as,min:'68',who:scorer,ast:helper,today:1};
    const shot=()=>M.opponent(d,c,home);
    const html=()=>M.goal(d,shot()).html;
    return {d,m,c,goals,assists,men,man,shot,html};
  }
  for (const home of [true,false]) {
    const {d,shot,html}=scene(home);
    const sh=shot(), full=html();
    for (const h of [full,M.calm(d,sh).html]) {
      for (const s of ['#23',scorer,'오늘 1골','7골 · 3도움','공동 2위','4회','2회','0.67','8.1','/img/club/123'])
        assert.ok(h.includes(s),edition+' missing '+s);
      assert.doesNotMatch(h,/#44|99골|8골|9도움|5\.2|\/img\/face\/789|>\s*—\s*</);
    }
    assert.ok(full.includes(helper));
    assert.match(full,/소속/);
    assert.match(full,/WBA/);
    assert.doesNotMatch(full,/최근 집계/);
    assert.equal(M.goalModel(d,sh).rank.a.find(r=>r.me)?.n,helper);
  }
  for (const change of [
    x=>{ x.d.stats=null; }, x=>{ x.m.comp='FA Cup'; }, x=>{ x.d.stats.date='2026-12-20'; },
    x=>{ x.d.stats.season='2025/26'; }, x=>{ x.d.status.played=2; }, ()=>{ rankOn=false; }
  ]) {
    const x=scene();
    change(x);
    const h=x.html();
    assert.match(h,/0\.67/);
    assert.doesNotMatch(h,/이번 시즌 리그|리그 득점|레이스/);
    rankOn=true;
  }
  const absent=scene();
  absent.men.length=0;
  absent.m.homeLogo=null;
  absent.assists.rows.pop();
  assert.match(absent.html(),/7골/);
  assert.match(absent.html(),/>DS</);
  assert.doesNotMatch(absent.html(),/9도움|오늘 슈팅|유효 슈팅|xG|평점|#44|\/img\/club\/456/);
  const stale=scene();
  stale.man.goals=0;
  assert.doesNotMatch(stale.html(),/오늘 슈팅|유효 슈팅|xG|평점/);
  const partial=scene();
  partial.c.hs=partial.m.hs=2;
  partial.man.goals=null;
  assert.doesNotMatch(partial.html(),/오늘 \d+골/);
  const zero=scene();
  zero.assists.rows[1].value=0;
  assert.match(zero.html(),/7골 · 0도움/);
  const wrong=scene();
  wrong.goals.rows[2].team=club;
  assert.doesNotMatch(wrong.html(),/7골|리그 득점/);
  const duplicate=scene();
  duplicate.goals.rows.push(row(scorer,5));
  assert.doesNotMatch(duplicate.html(),/리그 득점|7골|5골/);
  const unclear=scene();
  unclear.c.who='D. Swift';
  unclear.men.push({name:'Don Swift',shots:6,goals:1});
  assert.doesNotMatch(unclear.html(),/오늘 슈팅|리그 득점|#23/);
  const {d,m,c,shot}=scene();
  c.as=m.as=1; // Either side has a positive score, only the opponent can own this card.
  const sh=shot();
  for (const flags of [{var:1},{og:1},{side:'a'}]) assert.equal(M.goal(d,{...sh,...flags}),null);
  m.hs=0; // Rollback invalidates both a fresh request and a previously resolved goal.
  assert.equal(shot(),null);
  assert.equal(M.goal(d,sh),null);
  console.log(edition+' opponent cards OK');
}
