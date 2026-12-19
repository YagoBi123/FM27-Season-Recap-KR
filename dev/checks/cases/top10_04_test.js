// node dev/checks/cases/top10_04_test.js [path/to/live] — no server or game.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict'), vm = require('node:vm');
const root = path.resolve(__dirname,'../../..');

// Mock 71st minute and individual league tables. Names and fixture come
// from the Bradford data; the scores are examples, not season standings.
function fixture(){
  const {club,division,squad,season,color,next} = require('../../livetest/live_desk8_bfd.json');
  const {date,opp:away}=next[0], who='Bobby Pointon', ast='Tyreik Wright';
  const row=(name,value)=>({name,value,mine:true,team:club});
  const league=[
    {title:'득점',rows:[row('Calum Kavanagh',12),row('Andy Cook',11),row(who,9)]},
    {title:'도움',rows:[row('Adam Phillips',10),row('Brad Halliday',9),row('Alex Pattison',8),row('Matty Platt',7),row(ast,6)]}
  ];
  const match={date,comp:division,home:club,away,hs:2,as:1,live:true,period:'SecondHalf',league:true,
    hMen:[{name:who,no:10,goals:1,shots:3,onTarget:2,passes:23,passesOk:19,keyPasses:2,touches:36}]};
  const d={club,division,season,color,squad,gameDate:date,stats:{club,date,division,league},liveMatch:{match}};
  const sh={mid:[date,club,away].join('|'),side:'h',home:club,away,hs:2,as:1,min:'71',who,
    fjIn:{who,ast,tdy:1,tdyA:1,lg:true,sh:3,xg:0.72,r:7.6}};
  return {d,sh};
}
module.exports={fixture};

function check(dir){
  const file=path.join(dir,'mod-fjcard.js');
  const window={YG:{}}, document={getElementById:()=>null,createElement:()=>({}),head:{appendChild(){}}};
  let ranks=true;
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{window,document,localStorage:{getItem:()=>ranks?'1':'0'}},{filename:file});
  const M=window.YG.mods.fjcard, {d,sh}=fixture();
  const show=()=>M.goal(d,sh), initial=show();
  assert.match(initial.html,/f7duo[\s\S]*득점  #10[\s\S]*Bobby Pointon[\s\S]*리그 9골 · 3위[\s\S]*도움  #8[\s\S]*Tyreik Wright[\s\S]*리그 6도움 · 5위/);
  assert.equal(initial.w,700);
  assert.equal(initial.h,208);
  const old=sh.fjIn.ast;
  sh.fjIn.ast='';
  d.stats.league[1].rows.push({name:sh.who,value:4,mine:true});
  const pending=show();
  assert.equal(pending.h,initial.h);
  assert.match(pending.html,/확인되면/);
  assert.doesNotMatch(pending.html,/Wright|4도움/);
  sh.fjIn.ast=old;
  assert.match(show().html,/리그 6도움 · 5위/);
  d.stats.league[1].rows[3].value=6;
  assert.match(show().html,/공동 4위/);
  d.stats.league.pop();
  assert.doesNotMatch(show().html,/리그 6도움/);
  assert.match(show().html,/리그 9골 · 3위/);
  ranks=false;
  assert.doesNotMatch(show().html,/f7duo|리그 9골/);
  ranks=true;
  d.liveMatch.match.comp='FA 컵';
  assert.doesNotMatch(show().html,/f7duo|리그 9골/);
  sh.var=true;
  assert.equal(show(),null);
  console.log('04 OK · '+file);
}
if (require.main===module)
  (process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(d=>path.join(root,d))).forEach(check);
