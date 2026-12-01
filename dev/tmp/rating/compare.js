const {load}=require('./harness.js');
const M=JSON.parse(require('fs').readFileSync('/tmp/claude-0/matches.json','utf8'));
const lists=Object.values(M).map(v=>v.list);
const all=[].concat(...lists);
const OLD=load('/tmp/claude-0/rt/old_app.js',[]), NEW=load('/home/user/repo/ai/SeasonRecapAI/live/app.js', process.argv[2]==='learn'?all:[]);
const rows=[];
for(const r of all){ for(const [men,conc,sc] of [[r.hMen,+r.as,+r.hs],[r.aMen,+r.hs,+r.as]]) for(const m of men||[]){
  const role=OLD.MR_ROLE[OLD.mcBitPos(m)]; if(!role||!(m.rating>0)) continue;
  rows.push({role,fm:m.rating,o:OLD.mrScore(m,role,conc).s,n:NEW.mrScore(m,role,conc,sc).s,name:m.name,m,conc,sc});
}}
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length, sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const corr=(a,b)=>{const ma=mean(a),mb=mean(b);let s=0,sa=0,sb=0;a.forEach((x,i)=>{s+=(x-ma)*(b[i]-mb);sa+=(x-ma)**2;sb+=(b[i]-mb)**2});return s/Math.sqrt(sa*sb)};
const LN={GK:'GK',CB:'수비',FB:'수비',WB:'수비',DM:'미드',CM:'미드',WM:'미드',AM:'미드',W:'공격',ST:'공격'};
const out={roles:{},lines:{}};
for(const R of ['GK','CB','FB','DM','CM','AM','W','ST']){const L=rows.filter(x=>x.role===R); out.roles[R]={n:L.length,fm:mean(L.map(x=>x.fm)),old:mean(L.map(x=>x.o)),neu:mean(L.map(x=>x.n)),oldsd:sd(L.map(x=>x.o)),newsd:sd(L.map(x=>x.n))};}
for(const l of ['GK','수비','미드','공격']){const L=rows.filter(x=>LN[x.role]===l); out.lines[l]={n:L.length,fm:mean(L.map(x=>x.fm)),old:mean(L.map(x=>x.o)),neu:mean(L.map(x=>x.n))};}
out.corrOld=corr(rows.map(x=>x.o),rows.map(x=>x.fm)); out.corrNew=corr(rows.map(x=>x.n),rows.map(x=>x.fm));
out.arrowsOld=rows.filter(x=>Math.abs(x.o-x.fm)>=0.5).length/rows.length; out.arrowsNew=rows.filter(x=>Math.abs(x.n-x.fm)>=0.5).length/rows.length;
out.n=rows.length;
console.log(JSON.stringify(out,null,1));
// biggest changes
rows.sort((a,b)=>Math.abs(b.n-b.o)-Math.abs(a.n-a.o)); rows.slice(0,8).forEach(x=>console.log(x.role,x.name,'FM',x.fm,'old',x.o,'new',x.n,'g',x.m.goals,'conc',x.conc));
