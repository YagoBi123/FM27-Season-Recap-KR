// name-tie-v1: clubs level on points, goal difference and goals stand in the order of their names, as in FM's own live table (PC 12-28, 맨시티 3-1 본머스).
// usage: node name_tie_test.js [live dir]
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..');let n=0,bad=0;const is=(c,t,x)=>{n++;if(!c){bad++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x));}};
const grab=(s,name)=>{const i=s.indexOf('  function '+name+'(');if(i<0)throw Error(name);const e=s.indexOf('\n  }',i),l=s.indexOf('\n',i),one=s.slice(i,l);return one.split('{').length===one.split('}').length?one:s.slice(i,e+4);};
const US='맨체스터 시티',row=(team,pos,w,gf,ga)=>({team,pos,mine:team===US,logo:null,played:w==null?0:1,won:w?1:0,drawn:0,lost:0,points:w?3:0,gf:gf||0,ga:ga||0});
for(const L of process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(p=>path.join(R,p))){
  const s=fs.readFileSync(L+'/app.js','utf8'),A=new Function(['nameTie','gmLiveTable','lpPart','liveProj','mnMineHome'].map(f=>grab(s,f)).join('\n')+"\nvar state={data:{}};function raceScore(v){return /^\\d+$/.test(String(v));}function mcMinute(){return 90;}function mcLeagueMatch(){return true;}return{gmLiveTable,liveProj};")();
  const run=(h,a,T)=>{const m={date:'2026-08-23',home:US,away:'본머스',mineHome:true,hs:h,as:a},d={club:US,division:'프리미어 리그',table:T,liveMatch:{match:m,table:T,scores:[]}};return[A.gmLiveTable(d).slice(0,6).map(r=>r.team),A.liveProj(d,m,h,a)];};
  let q=run(3,1,[row('브렌트포드',1,1,3,1),row('맨체스터 유나이티드',2,1,3,1),row(US,3),row('노팅엄 포레스트',4,1,2,0),row('본머스',5)]);
  is(q[0].join()==='맨체스터 시티,맨체스터 유나이티드,브렌트포드,노팅엄 포레스트,본머스','full time: FM had us 1st',q[0]);is(q[1].me.pos===1,'the 정보판 place',q[1].me.pos);
  q=run(2,0,[row('브렌트포드',1,1,3,1),row('맨체스터 유나이티드',2,1,3,1),row('입스위치 타운',3,1,2,0),row('아스날',4,1,2,0),row('노팅엄 포레스트',5,1,2,0),row(US,6),row('본머스',7)]);
  is(q[0].join()==='맨체스터 유나이티드,브렌트포드,노팅엄 포레스트,맨체스터 시티,아스날,입스위치 타운','half-time: FM had us 4th',q[0]);is(q[1].me.pos===4,'the 정보판 place at half-time',q[1].me.pos);
  q=run(1,0,[row('본머스',1),row('아스날',2,1,1,0),row(US,3),row('첼시',4)]);is(q[1].me.pos===1,'level again',q[1].me.pos);
}
console.log((bad?'FAILED '+bad+' of ':'PASS name_tie ')+n);process.exit(bad?1:0);
