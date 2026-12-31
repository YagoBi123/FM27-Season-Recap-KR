'use strict';
// Each old case owns a fresh RUN dir. This demo squad also works in a source-only tree.
// Player aliases match the six role and transfer scenarios in the four unit cases.
const fs=require('node:fs'),path=require('node:path');
const {fixture}=require('./r2_mock.cjs');
function writeScoutFixture(run,scan=false){
 const d=fixture();
 d.gameDate=scan?'2029-04-21':'2028-08-12';d.season='2028/29';d.career='Sample|2028-07-01';
 // The loan threshold scales by played matches. A late-season squad has
 // room for the 600-minute youngster, but excludes the 2500-minute regular.
 d.status.played=28;d.status.position=1;
 d.formation='4-2-3-1';d.market.wageLeftRaw=44000;
 d.recent[0].date=scan?'2029-04-14':'2028-08-05';
 d.next[0].date=scan?'2029-04-28':'2028-08-19';
 const shape=['GK','D (R)','D (C)','D (C)','D (L)','DM','M (C)','AM (R)','AM (C)','AM (L)','ST (C)'];
 const roleNames={6:'Rono Middle',7:'Rumi Wingtest',8:'Binu Creator',10:'Dano Centretest',19:'Naru Loanbench',21:'Mino Reserve'};
 d.squad.forEach((x,i)=>{
  x.pos=shape[i%11];x.wage=3000+i*300;x.contract='2030-06-30';
  if(roleNames[i])x.name=roleNames[i];
  if(i===19)x.pos='ST (C)';
  if(i===10)x.assists=3;
 });
 d.lineup=d.squad.slice(0,11);
 if(scan)d.scouting=Array.from({length:36},(_,i)=>({
  id:8801+i,name:'가상 후보 '+(i+1),club:d.table[1+i%7].team,clubId:1711+i%7,
  age:18+i%15,division:d.division,pos:shape[i%11],keeper:i%11===0,nation:'한국',
  apps:14,minutes:900+i*10,rating:6.5+i%11/10,goals:i%6,assists:i%3,contract:'2029-06-30',
  valueMin:'£100K',valueMax:'£300K',wage:1500+i*100,attrs:{Passing:12,Finishing:10+i%4}
 }));
 const file=path.join(run,'scout-case.json');
 fs.writeFileSync(file,JSON.stringify(d),{flag:'wx'});
 return file;
}
module.exports={writeScoutFixture};
