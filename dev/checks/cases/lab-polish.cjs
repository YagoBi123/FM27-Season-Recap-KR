'use strict';
// node dev/checks/cases/lab-polish.cjs — no network, browser or installed dependencies.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const read=p=>fs.readFileSync(path.resolve(__dirname,'../../..',p),'utf8');
const d=JSON.parse(read('dev/livetest/live_desk8_bfd.json'));
const view={dataset:{},querySelector(){},querySelectorAll(){return []},addEventListener(){}};
const state={view:'lab'}, YG={mods:{},rich7:()=>false,esCss(){},posName:x=>x,esc:String,state};
const ctx=vm.createContext({
  window:{YG,addEventListener(){},YG_LB:()=>({esc:String,md:String,isFriendlyComp:()=>false})},
  document:{addEventListener(){},getElementById:()=>true}
});
for (const name of ['labview','labdata','labdesk','labx','race','expiry']) {
  const js=read('ai/SeasonRecapAI/live/mod-'+name+'.js');
  assert.equal(js,read('basic/SeasonRecap/live/mod-'+name+'.js'),name+' parity');
  vm.runInContext(js,ctx);
}
const render=YG.mods.labview({state,$:()=>view,esc:String,md:String,cleanName:String,matchOnNow:()=>true,
  labPlayers:()=>[],labLeague:()=>({}),mcThisSeason:s=>s.events||[],perfAll:()=>({games:[]}),
  loadMod:(name,done,fail)=>fail(),modPiece:()=>''});
const {source}=YG.mods.labShared;
const original=JSON.stringify(d);
assert.equal(source(d).stats,null,'Bradford and the other club use overlapping player IDs');
const p=d.squad[1], line={id:p.id,name:p.name,s:{xg:3}};
const current={...d,stats:{club:d.club,season:d.season,date:d.gameDate,players:[line]}};
assert.equal(source(current).stats.players[0].name,p.name);
for(const rows of [[{...line,name:'다른 선수'}],[{...line,id:1000000}],[line,line]])
  assert.equal(source({...current,stats:{...current.stats,players:rows}}).stats.players.length,0);
for (const labTab of ['questions','team','race','player','desk']) {
  state.labTab=labTab;
  render(state.data={...d,phase:'preseason'});
  assert.doesNotMatch(view.innerHTML,/82점|91점|NaN|Infinity|undefined|Kavanagh/);
  assert.match(view.innerHTML,/집계 전|새 시즌/);
}
state.labTab='questions';
state.labWho='이전 구단 선수';
render(state.data={...d,career:'다른 세이브',next:[{date:'2029-04-23',opp:'컵 상대',comp:'컵'},...d.next]});
assert.equal(state.labWho,'');
assert.match(view.innerHTML,/91점/);
assert.match(view.innerHTML,/위건 홈/);
assert.doesNotMatch(view.innerHTML,/컵 상대 홈/);
assert.match(view.innerHTML,/자동 승격 기준/);
const desk=YG.mods.labdesk.render;
assert.match(desk({table:[{team:'한 팀',played:2}]}),/두 가지 이상/);
const overview=desk(d,{questions:YG.mods.labdata.build(d)});
assert.match(overview,/ld71-range/);
assert.match(overview,/ld71-track peer/);
assert.doesNotMatch(overview,/NaN|Infinity|undefined/);
const match={date:d.gameDate,home:d.club,away:'상대',hs:1,as:1,hStats:{ExpectedGoals:1},aStats:{ExpectedGoals:1}};
const events=[...Array(4).fill(match),{...match,season:'2010/11'},{...match,home:'다른 팀'},
  {...match,date:'2030-01-01'},{...match,hStats:{ExpectedGoals:'!'}}];
const trend=YG.mods.labx.xg({...d,events});
assert.match(trend,/최근 4경기/);
assert.doesNotMatch(trend,/NaN|Infinity|undefined|최근 5경기/);
const retry={},alternate={};
view.querySelectorAll=sel=>sel==='button'?[retry,alternate]:[];
state.labTab='desk';
delete YG.mods.labdesk;
render(state.data);
assert.match(view.innerHTML,/다시 시도/);
assert(!view.dataset.dlLoading);
alternate.onclick();
assert.equal(state.labTab,'player');
assert.match(view.innerHTML,/선수 백분위/);
YG.mods.labdesk={render:desk};
state.labTab='desk';
retry.onclick();
assert.match(view.innerHTML,/ld71-range/);
assert.equal(JSON.stringify(d),original);
console.log('lab polish: scoped stats, preseason, save switch, mixed fixtures, desk and xG checks passed');
