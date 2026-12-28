// void-keep-v1: replay of jacob's 12-22 Burnley 1-2 Leyton sequence against the real app.js functions
const fs=require('fs');const src=fs.readFileSync(process.argv[2]+'/app.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const cleanName=s=>String(s||'').trim(),mcIncKind=t=>t,mcIncMin=i=>i.mn,mcIncAbs=i=>i.ab!=null?i.ab:i.mn,mcIncTx=()=>'',mcIncRaw=t=>t,gwOgFor=()=>[];
eval(grab('mcIncOg')+grab('gwIncGoal')+grab('fjGone')+grab('fjCut')+grab('fjIncident'));
const A={type:'goal',p:'Peter Agba',mn:1},T={type:'goal',p:'Tom Atcheson',mn:4},A2={type:'goal',p:'Peter Agba',mn:38};
const g={},m={aInc:[A]};let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
is(fjIncident(g,m,false,1).who==='Peter Agba','1′ goal named');
fjCut(g,m,false,0);fjCut(g,m,false,0);is(g.voided&&g.gone.length===1,'void remembered once');
is(fjIncident(g,m,false,1)===null&&g.voided,'4′ goal waits while only the void is listed');
m.aInc=[A,T];is(fjIncident(g,m,false,1).who==='Tom Atcheson','4′ goal = Atcheson');
is(fjIncident(g,m,false,2)===null,'38′ goal: old list never names Atcheson');
m.aInc=[A,T,A2];const r=fjIncident(g,m,false,2);is(r&&r.who==='Peter Agba'&&r.mn===38,'38′ goal = Agba');
m.aInc=[T,A2];is(fjIncident(g,m,false,2).who==='Peter Agba','also when FM drops the void');
{const g2={},m2={aInc:[T]};is(fjIncident(g2,m2,false,1).who==='Tom Atcheson','plain #1');m2.aInc=[T,{type:'goal',p:'N',mn:72}];is(fjIncident(g2,m2,false,2).who==='N','plain #2');
 m2.aInc=[{type:'goal',p:'X',mn:0},T,{type:'goal',p:'N',mn:72}];is(fjIncident(g2,m2,false,3)===null,'a used record never names another goal');}
{// Burnley 1-4 in full: 1' Agba (void), 4' Atcheson, 38' Agba, 72' Naujoks, 88' Fadera; and FM never drops the void
 const g3={},N={type:'goal',p:'Naujoks',mn:72},F={type:'goal',p:'Alieu Fadera',mn:88},m3={aInc:[A]};fjIncident(g3,m3,false,1);fjCut(g3,m3,false,0);
 m3.aInc=[A,T];fjIncident(g3,m3,false,1);m3.aInc=[A,T,A2];fjIncident(g3,m3,false,2);m3.aInc=[A,T,A2,N];is(fjIncident(g3,m3,false,3).who==='Naujoks','72′ = Naujoks');
 is(fjIncident(g3,m3,false,4)===null,'88′ goal: waits, never Naujoks');m3.aInc=[A,T,A2,N,F];is(fjIncident(g3,m3,false,4).who==='Alieu Fadera','88′ = Fadera');
 // same scorer two minutes apart, and a void followed by the same scorer
 const g4={},m4={aInc:[{type:'goal',p:'K',mn:10}]};is(fjIncident(g4,m4,false,1).who==='K','K 10′');is(fjIncident(g4,m4,false,2)===null,'K again: waits for the 12′ record');
 m4.aInc.push({type:'goal',p:'K',mn:12});is(fjIncident(g4,m4,false,2).mn===12,'K 12′');
 const g5={},m5={aInc:[A]};fjIncident(g5,m5,false,1);fjCut(g5,m5,false,0);m5.aInc=[A,{type:'goal',p:'Peter Agba',mn:3}];is(fjIncident(g5,m5,false,1).mn===3,'void then same scorer 3′');}
is(/who-agree-v1/.test(fs.readFileSync(process.argv[2]+'/mod-infm.js','utf8')),'pop-up over record');
is(/cm - \(gi\.ab != null \? gi\.ab : gi\.mn\) > 5/.test(src),'old-record guard counts added time');
{// inc-abs-v1 (QA): the same scorer at 90+2 and 90+7 are two records, and 90+6 is minute 96
 const g6={},m6={aInc:[{type:'goal',p:'K',mn:90,ab:92}]};is(fjIncident(g6,m6,false,1).ab===92,'K 90+2');is(fjIncident(g6,m6,false,2)===null,'K again waits');
 m6.aInc.push({type:'goal',p:'K',mn:90,ab:97});const r6=fjIncident(g6,m6,false,2);is(r6&&r6.ab===97,'K 90+7 is its own record');
 const f=new Function('return '+grab('mcIncAbs'))();is(f({time:"90+6'"})===96&&f({time:"45+6"})===51&&f({time:"38'"})===38&&f({})===null,'mcIncAbs');}
console.log(ok?'PASS void_keep':'FAIL');process.exit(ok?0:1);
