'use strict';
// Run from the repository root with node dev/checks/cases/labdata.cjs.
// Requires both shared TOP5 modules in each live directory. No browser or server.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const base = path.join(__dirname, '../../..');
const read = p => fs.readFileSync(path.join(base, p), 'utf8');
const file = read('ai/SeasonRecapAI/live/mod-labdata.js');
assert.equal(file, read('basic/SeasonRecap/live/mod-labdata.js'), 'Keep both editions identical');
const fixture = JSON.parse(read('dev/livetest/live_desk8_bfd.json'));
const YG = {mods:{},posName:k=>({DCL:'CB',DCR:'CB',DMCL:'CDM',DMCR:'CDM'})[k]||k};
const context = vm.createContext({window:{YG},document:{addEventListener(){}}});
for(const name of ['race','expiry']){
  const module=read('ai/SeasonRecapAI/live/mod-'+name+'.js');
  assert.equal(module,read('basic/SeasonRecap/live/mod-'+name+'.js'));
  vm.runInContext(module,context);
}
vm.runInContext(file, context);
const {build} = YG.mods.labdata;
const {promoLine,expiryGap} = YG.mods.labShared;
function check(d,ctx) {
  const untouched = JSON.stringify([d,ctx]);
  const all = build(d,ctx);
  assert.equal(untouched, JSON.stringify([d,ctx]), 'Projection changed the season or the cache');
  assert.equal(all.length,24);
  all.forEach((c,i)=>{
    assert.equal(c.id,String(i+1).padStart(2,'0'));
    assert(['race','team','player'].includes(c.group));
    for (const k of ['title','question','source','answer','detail','need']) assert.equal(typeof c[k],'string',c.id+' '+k);
    assert(c.title && c.question && c.source);
    assert(!/NaN|undefined|Infinity/.test(JSON.stringify(c)),c.title);
    assert(Number.isFinite(c.have) && c.have>=0 && c.goal>0);
    if (c.need) {
      assert.equal(c.rows.length,0);
      assert.equal(c.chart.length,0);
    } else {
      assert(c.answer && c.detail && c.columns.length>=2 && c.rows.length && c.chart.length,c.title);
      c.rows.forEach(r=>{
        assert.equal(r.length,c.columns.length,c.title);
        assert(r.every(v=>typeof v==='string' && v.length>0),c.title);
      });
      c.chart.forEach(q=>assert(q.label && q.text && Number.isFinite(q.value),c.title));
    }
  });
  return id=>all[id-1];
}
check(null);
check({}, {});
check({table:[null,{}],squad:[null,{}, {name:'x', minutes:null}],status:{remaining:0}}, {events:[null],games:[null],players:[null]});
const raceCall=YG.mods.race.calc, expiryCall=YG.mods.expiry.calculate;
let nRace=0, nExpiry=0;
YG.mods.race.calc=(...args)=>{nRace++;return raceCall(...args)};
YG.mods.expiry.calculate=(...args)=>{nExpiry++;return expiryCall(...args)};
const bf=check(fixture);
assert.equal(nRace,3);
assert(nExpiry>0);
assert.equal(check(fixture,{keep:[1019,1002]})(3).rows.find(r=>r[0]==='중앙 수비')[2],'500분');
assert.match(check({...fixture,status:{...fixture.status,remaining:7}})(1).need,/6경기/);
const otherDate=check({...fixture,squad:fixture.squad.map(p=>p.id===1019?{...p,contract:'2029-06-15'}:p)});
assert.equal(otherDate(3).date,'2029-06-15');
assert.equal(otherDate(3).dates.length,2);
assert.equal(otherDate(3).rows[0][2],'785분');
const padded={...fixture,table:fixture.table.map(t=>({...t,team:' '+t.team+' '}))};
assert.equal(check(padded)(1).scenarios[0].limit,90);
const missingFirst={...fixture,squad:fixture.squad.map(p=>p.id===1019?{...p,contract:'2029-06-15',minutes:null}:p)};
const pending=check(missingFirst)(3);
assert(pending.need);
assert.equal(pending.dates.length,2);
assert.equal(check(missingFirst,{expiryDate:pending.dates[1]})(3).rows[0][2],'1030분');
const checkedInputs=[];
YG.mods.race.calc=(input,pick,fx)=>{
  checkedInputs.push({input,pick,fx});
  // A fixed contract response. The consumer must never infer a new rank or verdict.
  return {ok:true,state:'open',goal:'자동 승격',rank:6,me:{min:88},rivals:[{team:'카디프',max:90}]};
};
const reviewedInput=structuredClone(fixture);
reviewedInput.table.find(t=>t.mine).points=79;
reviewedInput.next.splice(1,0,{date:'2029-04-28',opp:'컵 상대',league:false});
delete reviewedInput.next[0].league;
delete reviewedInput.next[0].comp;
const reviewed=check(reviewedInput)(1);
assert.equal(checkedInputs.length,3);
assert.equal(checkedInputs[0].input,reviewedInput);
assert.equal(checkedInputs[0].fx.length,3);
assert.equal(checkedInputs[0].fx[0].league,undefined);
assert.equal(checkedInputs[0].pick['2029-04-26|위건'],'W');
assert(!Object.hasOwn(checkedInputs[0].pick,'2029-04-28|컵 상대'));
assert.equal(reviewed.rows[0][3],'6위 이내');
assert.match(reviewed.answer,/88점.*다른 팀/);
YG.mods.race.calc=(input,pick,fx)=>{
  assert.equal(Object.keys(pick).length,0);
  assert.equal(fx.length,0);
  return {ok:true,state:'tie',goal:'자동 승격',me:{team:input.club,min:82,max:82,points:82},
    rivals:[{team:'카디프',min:82,max:82,points:82}]};
};
const completed=check({...fixture,status:{...fixture.status,remaining:0}})(1);
assert.match(completed.answer,/동점/);
assert(!completed.scenarios);
YG.mods.race.calc=()=>({ok:false,reason:'규정 확인 중'});
YG.mods.expiry.calculate=()=>({dates:[],groups:[]});
assert.equal(check(fixture)(1).need,'규정 확인 중');
assert(check(fixture)(3).need);
YG.mods.race.calc=raceCall;
YG.mods.expiry.calculate=expiryCall;
assert.equal(bf(1).scenarios[0].pts,91);
assert.equal(bf(1).scenarios[0].limit,90);
assert.equal(bf(1).scenarios[0].worst,2);
assert.equal(bf(1).scenarios[0].ends.find(t=>t.team==='위건').max,85);
assert.equal(bf(1).scenarios[1].limit,91);
assert.equal(bf(1).scenarios[2].limit,93);
assert.equal(bf(1).scenarios[1].pts,89);
assert.equal(bf(1).scenarios[2].pts,88);
assert.match(bf(2).answer,/80%/);
assert.match(bf(2).detail,/39\.5%/);
assert.equal(bf(3).rows[0][1],'3명');
assert.equal(bf(3).rows[0][2],'1815분');
assert.equal(bf(3).rows[0][3],'2040분');
assert.equal(bf(3).rows[0][4],'89%');
assert.equal(bf(3).options.filter(p=>p.group==='CB').length,3);
assert(!bf(3).options.some(p=>p.id==='1004')); // expired
const withPick=check(fixture,{keep:[1019],role:'ST'});
assert.equal(withPick(3).rows.find(r=>r[0]==='중앙 수비')[2],'1030분');
assert.equal(withPick(9).rows[0].at(-1),'+32.8%p');
assert.equal(withPick(9).rows.length,3);
assert.equal(withPick(2).rows.length,3);
assert.equal(check(fixture,{keep:bf(3).options.map(p=>p.id)})(3).rows[0][4],'0%');
assert.equal(bf(8).rows.length,3);
assert(bf(16).need && bf(17).need && bf(18).need,'Never join another club on a repeated player ID');
assert.equal(bf(21).rows[0].at(-1),'-1개');
assert.match(bf(21).source,/리그만/);
assert(bf(22).need && bf(23).need && bf(24).need);

// Exact input shapes from LiveHub.Fx, mcThisSeason, perfAll, LeagueSnapshot and LabTeamsJson.
const club=fixture.club, division=fixture.division, season=fixture.season;
const [a,b,c,z]=['카디프','옥스포드','위건','레스터'];
const match = (d,o,gf,ga,h=true,l=true)=>({d,o,h,l,c:l?division:'컵',gf,ga,r:gf===undefined?null:gf>ga?'W':gf<ga?'L':'D'});
const fixtures=[
  match('2029-03-03',a,1,1),
  match('2029-03-06',b,2,1),
  match('2029-03-10',c,0,2),
  match('2029-03-14',a,1,0,false,false),
  match('2029-03-18',z,2,1),
  match('2029-04-02',a,2,0,false),
  match('2029-04-05',c,0,1),
  match('2029-04-10',b,1,0),
  match('2029-04-26',z)
];
const player = id=>fixture.squad.find(p=>p.id===id);
const lead=player(1011), other=player(1012), third=player(1016);
const d={club,division,season,gameDate:'2029-04-21',fixtures,squad:fixture.squad,
  status:{remaining:1, size:5},
  table:[a,b,club,c,z].map((team,i)=>({team, pos:i+1, points:[15,14,13,11,10][i],
    won:[5,4,4,3,3][i],drawn:[0,2,1,2,1][i],lost:[2,1,2,2,3][i],played:7,zone:['champion','up','playoff','',''][i],gf:11-i,ga:7+i,mine:team===club})),
  past:fixture.past, stats:{club,date:'2029-04-20',
    players:[{id:lead.id,name:lead.name,s:{shots:20,xg:5,pa:200,prog:25,pcmp:180,pwon:20,plost:18,cra:40,crc:10}}]}};
const events=fixtures.slice(0,8).map((g,i)=>({
  date:g.d,comp:g.c,home:g.h?club:g.o,away:g.h?g.o:club,mineHome:g.h,
  hs:g.h?g.gf:g.ga,as:g.h?g.ga:g.gf,att:10000+i*100,
  ev:[...Array.from({length:g.gf},(_,j)=>({t:j?88:12,home:g.h,k:'goal'})),
    ...Array.from({length:g.ga},(_,j)=>({t:j?82:20,home:!g.h,k:'goal'}))]
}));
const players=fixtures.slice(0,8).map((g,i)=>({
  date:g.d,opp:g.o,comp:g.c,league:g.l,gf:g.gf,ga:g.ga,ps:[{id:lead.id,n:lead.name,g:g.gf,a:0,m:80,r:i===0?9:7}]}));
const keys=['prog','cc','int','hdc'];
const league={keys,group:p=>p.pos,base:{season,div:division,date:'2029-04-18',
  n:{ST:3},q:{ST:{prog:[0,1,2],cc:[0,1,2],int:[0,1,2],hdc:[0,1,2]}},
  p:[['ST',715,lead.name,2,2,1,0],['ST',485,other.name,2,0,0,0],['ST',610,third.name,0,2,1,0]],
  ours:3,ids:[lead.id,other.id,third.id],y21:{CB:[1000,5000]},cross:{ST:[10,20]}}};
const ctx={
  players,events,league,metric:(b,group,k,x)=>({pc:[1,50,99][x],n:3}),pair:[lead.name,other.name],
  teams:[[c,1,0,[[20290303,0,1,2],[20290306,1,1,1],[20290310,0,2,0],[20290318,1,0,2],[20290402,0,1,2],[20290405,0,1,0],[20290410,0,0,0]]]],
  snapshots:{season,div:division,m:{'2029-03':{d:'2029-03-02',t:{[club]:[2,0,0,0,0,0,3],[b]:[2,0,0,0,0,0,6]}},
    '2029-04':{d:'2029-04-01',t:{[club]:[4,0,0,0,0,0,7],[b]:[5,0,0,0,0,0,8]}}}}
};
const test=check(d,ctx);
for (let i=1;i<=24;i++) assert(!test(i).need,i+': '+test(i).need);
assert.equal(test(4).rows[0][2],'3회'); // 12' own → 20' against, three times
assert.equal(test(5).columns[2],other.name);
assert.equal(test(5).rows[0][4],'둘 다 강점');
assert.equal(test(5).rows[3][4],'둘 다 중간 미만');
assert.equal(test(6).rows[0].at(-1),'+2점');
assert.equal(test(7).rows.length,7);
assert.equal(test(7).chart[0].value,4);
assert.equal(test(8).rows[0][0],c);
assert(test(10).rows.every(r=>r[1] && r[2]));
assert.equal(test(11).rows.find(r=>r[0]===a)[1],'5경기');
assert.equal(test(12).rows.length,2);
assert.equal(test(13).rows.find(r=>r[0]===club)[1],'2경기');
assert.equal(test(14).rows.at(-1).at(-1),'-1점');
assert.equal(test(15).rows[0].at(-1),'+3점');
assert.equal(test(16).rows[0].at(-1),'0.25');
assert.equal(test(17).rows[0].at(-1),'12.5%');
assert.equal(test(17).rows[0][3],'90%');
assert.equal(test(18).rows[0].at(-1),'+0.25회');
assert.equal(test(19).rows[0].at(-1),'6경기');
assert.equal(test(20).rows[0].at(-1),'7.00');
assert.equal(test(21).rows[0][1],'16 → 15');
assert.equal(test(22).rows[1].at(-1),'10,200명');
assert.equal(test(23).rows[0].at(-1),'-9%p');
assert.equal(test(24).rows[0].at(-1),'+5%p');
const arch=check(d,{...ctx,prior:{club,season:'2027/28',seasonComplete:true,squad:[{...lead,apps:10,goals:4,assists:2}]}});
assert.equal(arch(21).rows[0].at(-1),'+5개');
assert.match(arch(21).source,/전체 대회/);
assert(check(d,{...ctx,pair:[lead.name,'없는 선수']})(5).need);
assert.equal(check(d,{...ctx,pair:[other.name,lead.name]})(5).columns[1],other.name);

const bad=check({...d, stats:{...d.stats,club:'다른 구단'}},{...ctx,
  events:[events[0],events[0],{...events[2],hs:99}],
  league:{...league,base:{...league.base,date:'2030-01-01'}},
  players:[{...players[0],multi:true},{...players[1],replay:true}]});
for (const n of [5,16,17,18,19,20,22,23,24]) assert(bad(n).need,String(n));
assert.equal(bad(7).rows.length,1);
for (const phase of ['preseason','pre']) {
  const early=check({...d,phase},ctx);
  for (let i=1;i<=24;i++) assert(early(i).need,String(i));
}
assert(check({...d,status:{...d.status,remaining:2}})(1).need);
assert(check({...d,past:{...d.past,club:'이전 구단'}})(21).need);
assert(check({...d,squad:[]})(2).need);
assert(check({...d,stats:{...d.stats,players:[{...d.stats.players[0],name:'wrong'}]}})(16).need);
assert(check({...d,status:{remaining:0,size:5},fixtures:fixtures.slice(0,-1)})(1).answer);
assert.match(promoLine({...d,table:[]}).reason,/순위표/);
assert.equal(expiryGap({squad:d.squad,gameDate:'2029-04-31'}),null);
assert.equal(check({...d,stats:{...d.stats,players:[{...d.stats.players[0],s:{shots:10,xg:0}}]}})(16).chart[0].value,0);
// A cup with an untagged league flag, a playoff and a friendly must never count as a league pick.
const mixed={...fixture,next:[
  {date:'2029-04-22',opp:a,comp:'FA컵'},
  {date:'2029-04-23',opp:b,comp:division,league:true,stage:'플레이오프'},
  {date:'2029-04-23',opp:b,comp:division,league:true,playoff:true},
  {date:'2029-04-24',opp:c,comp:division,league:true,friendly:true},...fixture.next]};
assert.equal(check(mixed)(1).scenarios[0].pts,91);
assert.equal(YG.mods.labdata.upcoming(mixed)[0].opp,'위건');
assert(check({...mixed,status:{...fixture.status,remaining:0}})(8).need);
const race=YG.mods.race.calc;
YG.mods.race.calc=()=>({ok:true,goal:'잔류',state:'safe',rank:17,me:{min:40},near:[{team:'잔류 경쟁 팀',max:39}],rivals:[{team:'선두',max:80}]});
assert.equal(check(d)(1).chart[1].label,'잔류 경쟁 팀');
YG.mods.race.calc=()=>({ok:true,official:true,rank:2,me:{team:club,points:40,min:40,max:40},rivals:[]});
assert.match(check({...d,status:{remaining:0}})(1).answer,/최종 2위/);
YG.mods.race.calc=race;
assert.equal(check(d,{...ctx,pair:['',other.name]})(5).columns[2],other.name);
assert.match(check(d,{...ctx,pair:[lead.name,lead.name]})(5).need,/서로 다른/);
assert(check(d,{...ctx,snapshots:{...ctx.snapshots,m:{a:ctx.snapshots.m['2029-03'],b:ctx.snapshots.m['2029-03']}}})(14).need);
const deducted=structuredClone(ctx.snapshots);
deducted.m['2029-03'].t[club][6]=-2;
const negative=check({...d,table:d.table.map(t=>t.team===a?{...t,points:-1}:t)},{...ctx,snapshots:deducted});
assert(negative(11).rows.some(row=>row[0]===a));
assert.equal(negative(14).rows[0][1],'-2점');
for (const stats of [{...d.stats,season:'2027/28'},{...d.stats,career:'other'},
  {...d.stats,players:[...d.stats.players,...d.stats.players]}]) {
  const stale=check({...d,stats},ctx);
  for (const i of [16,17,18,24]) assert(stale(i).need,String(i));
}
assert(check({...d,past:{...d.past,season:'2027/28'}})(21).need);
const tied=players.map(g=>({...g,ps:g.ps.map(p=>({...p,r:7}))}));
assert.match(check(d,{...ctx,players:tied})(20).detail,/같아요/);
assert.doesNotMatch(check(d,{...ctx,events:events.filter(g=>![0,6].includes(new Date(g.date).getUTCDay()))})(22).need,/0경기/);
assert(check(d,{...ctx,league:{...league,base:{...league.base,y21:{CB:['0','0']}}}})(23).need);
console.log('labdata: 24 questions, two editions, Bradford, clean/missing/stale source checks passed');
