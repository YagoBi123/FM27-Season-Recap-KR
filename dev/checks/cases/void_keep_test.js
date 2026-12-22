// void-keep-v1: replay of jacob's 12-22 Burnley 1-2 Leyton sequence against the real app.js functions
const fs=require('fs');const src=fs.readFileSync(process.argv[2]+'/app.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const cleanName=s=>String(s||'').trim(),mcIncKind=t=>t,mcIncMin=i=>i.mn,mcIncTx=()=>'',mcIncRaw=t=>t,gwOgFor=()=>[];
eval(grab('gwIncGoal')+grab('fjGone')+grab('fjCut')+grab('fjIncident'));
const A={type:'goal',p:'Peter Agba',mn:1},T={type:'goal',p:'Tom Atcheson',mn:4},A2={type:'goal',p:'Peter Agba',mn:38};
const g={},m={aInc:[A]};let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
is(fjIncident(g,m,false,1).who==='Peter Agba','1′ goal named');
fjCut(g,m,false,0);fjCut(g,m,false,0);is(g.voided&&g.gone.length===1,'void remembered once');
is(fjIncident(g,m,false,1)===null&&g.voided,'4′ goal waits while only the void is listed');
m.aInc=[A,T];is(fjIncident(g,m,false,1).who==='Tom Atcheson','4′ goal = Atcheson');
is(fjIncident(g,m,false,2)===null,'38′ goal: old list never names Atcheson');
m.aInc=[A,T,A2];const r=fjIncident(g,m,false,2);is(r&&r.who==='Peter Agba'&&r.mn===38,'38′ goal = Agba');
m.aInc=[T,A2];is(fjIncident(g,m,false,2).who==='Peter Agba','also when FM drops the void');
is(/cm - gi\.mn > 5/.test(src),'old-record guard');
console.log(ok?'PASS void_keep':'FAIL');process.exit(ok?0:1);
