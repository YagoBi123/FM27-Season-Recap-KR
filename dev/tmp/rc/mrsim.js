// Season simulation of the match reward draw: line shares, TOTS rate, results rule. usage: node sim.js
const fs=require('fs');const src=fs.readFileSync((process.argv[2]||'/tmp/claude-0/v513/mr.js')+'','utf8');
const store={};let made=[];
const posMap={GK:'GK',DL:'LB',DR:'RB',DC:'CB',WBL:'LWB',WBR:'RWB',DM:'CDM',MC:'CM',ML:'LM',MR:'RM',AML:'LW',AMR:'RW',AMC:'CAM',ST:'ST'};
function posName(c){return posMap[c]||c} function cleanName(n){return n} function seedOf(t){var h=0;t=String(t||'');for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))%99991;return h}
function num(n,d){return Number(n).toFixed(d||0)} function loadJson(k,f){return store[k]?JSON.parse(store[k]):f} function saveJson(k,v){store[k]=JSON.stringify(v)} function cardsKey(){return 'c'}
function cardGive(d,S,p,t,key,note,extra){if(S.seen[key])return null;S.seen[key]=1;var c=Object.assign({k:key,t:t,n:p.name,pos:p.pos},extra);S.list.push(c);made.push(c);return c}
eval(src+';globalThis.mrGive=mrGive;globalThis.mrTable=mrTable;globalThis.MR_LINE=MR_LINE;globalThis.mrRoleOf=mrRoleOf;');
function rnd(a){let s=a;return()=>{s=(s*1664525+1013904223)%4294967296;return s/4294967296}}
function run(form,seed){
  const R=rnd(seed);const squad=form.map((p,i)=>({name:'P'+i,pos:p}));store.c=JSON.stringify({list:[],seen:{},packs:[]});made=[];
  const d={club:'Us',squad,division:'L',extras:{}};let res={W:0,D:0,L:0};
  for(let g=0;g<46;g++){
    const us=Math.floor(R()*4),ts=Math.floor(R()*3);res[us>ts?'W':us<ts?'L':'D']++;
    let gl=us,as=us;const men=squad.map((p,i)=>{const role=mrRoleOf(p.pos),line=MR_LINE[role];const att=line==='A',mid=line==='M';
      const m={name:p.name,rating:+(6.2+R()*1.6+(att?0.1:0)).toFixed(1),goals:0,assists:0,xg:att?R()*0.7:mid?R()*0.25:R()*0.08,xa:att?R()*0.3:mid?R()*0.35:R()*0.1,onTarget:att?Math.floor(R()*3):0,keyPasses:mid?Math.floor(R()*4):Math.floor(R()*2),dribbles:att?Math.floor(R()*4):Math.floor(R()*2),
        tackles:line==='D'||role==='DM'?Math.floor(R()*5):Math.floor(R()*3),interceptions:line==='D'||role==='DM'?Math.floor(R()*5):Math.floor(R()*2),lost:Math.floor(4+R()*10),saves:role==='GK'?Math.floor(R()*6):0,passes:Math.floor(20+R()*45),x:{Clearances:line==='D'?Math.floor(R()*7):0,AerialDuelsCompleted:Math.floor(R()*4),PossessionWon:Math.floor(R()*9),ProgressivePasses:Math.floor(R()*8),CrossesCompleted:Math.floor(R()*2),ShotsBlockedDefending:line==='D'?Math.floor(R()*2):0,MatchTime:90}};
      m.passesOk=Math.floor(m.passes*(0.72+R()*0.2));return m});
    while(gl>0){const w=men.map((m,i)=>{const l=MR_LINE[mrRoleOf(squad[i].pos)];return l==='A'?5:l==='M'?2:squad[i].pos==='GK'?0:0.6});let t=w.reduce((a,b)=>a+b),u=R()*t,i=0;while(u>w[i]){u-=w[i];i++}men[i].goals++;men[i].rating=Math.min(10,+(men[i].rating+0.9).toFixed(1));gl--}
    while(as>0){const i=1+Math.floor(R()*10);men[i].assists++;men[i].rating=Math.min(10,+(men[i].rating+0.5).toFixed(1));as--}
    mrGive(d,{id:'m'+seed+'_'+g,home:'Us',away:'Opp'+g,hs:us,as:ts,mineHome:true,comp:g%6===5?'Cup':'L',stage:'',hMen:men,aMen:[],potm:men.slice().sort((a,b)=>b.rating-a.rating)[0].name});
  }
  const cnt={A:0,M:0,D:0},types={};made.forEach(c=>{cnt[MR_LINE[mrRoleOf(c.pos)]]++;types[c.t]=(types[c.t]||0)+1});
  return {res,cards:made.length,cnt,types,gk:made.filter(c=>c.pos==='GK').length};
}
const forms={ '4-2-3-1':['GK','DL','DC','DC','DR','DM','DM','AML','AMC','AMR','ST'], '4-4-2':['GK','DL','DC','DC','DR','ML','MC','MC','MR','ST','ST'], '3-5-2':['GK','DC','DC','DC','WBL','WBR','DM','MC','MC','ST','ST'], '5-3-2':['GK','DL','DC','DC','DC','DR','MC','MC','MC','ST','ST'], '4-3-3':['GK','DL','DC','DC','DR','DM','MC','MC','AML','AMR','ST']};
for(const f in forms){const T={A:0,M:0,D:0,n:0,blue:0,shine:0,gk:0,loss:0};for(let s=1;s<=60;s++){const r=run(forms[f],s*977+f.length);T.A+=r.cnt.A;T.M+=r.cnt.M;T.D+=r.cnt.D;T.n+=r.cards;T.blue+=r.types.mtots||0;T.shine+=r.types.shine||0;T.gk+=r.gk;T.loss+=r.res.L}
  console.log(f.padEnd(8),'cards/season',(T.n/60).toFixed(1),'A',(T.A/T.n*100).toFixed(0)+'%','M',(T.M/T.n*100).toFixed(0)+'%','D',(T.D/T.n*100).toFixed(0)+'%','GK/season',(T.gk/60).toFixed(1),'TOTS/season',(T.blue/60).toFixed(1),'shine/season',(T.shine/60).toFixed(2),'losses',(T.loss/60).toFixed(1))}
