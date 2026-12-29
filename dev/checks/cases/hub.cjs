// node dev/checks/cases/hub.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
for(const ed of ['ai/SeasonRecapAI','basic/SeasonRecap']){
 const read=k=>fs.readFileSync(path.resolve(__dirname,'../../..',ed,'live',k+'.js'),'utf8');
 const d={career:'기록',club:'가상',season:'2032',gameDate:'2032-12-31'};
 const Y={state:{data:d},mods:{},esc:s=>String(s).replace(/[<&"]/g,'&lt;')};
 const doc={getElementById(){return true},addEventListener(){}};
 const ctx=vm.createContext({window:{YG:Y},document:doc});
 vm.runInContext(read('mod-hub'),ctx);
 const {card,source,build,compare}=Y.mods.hub;
 const match=(i,inside=true)=>{
   const pos=Array.from({length:11},(_,j)=>[j+1,j===5?(inside?'<미드>':'대체'):'선수'+j,.1+j*.08,.2+(j%3)*.3]);
   const pt=Object.fromEntries(pos.map(([no])=>[no,[no===6&&inside?60+(i%3)*10:20+no,80+i%3]]));
   return {date:new Date(Date.UTC(2032,0,1+i)).toISOString().slice(0,10),id:String(i),src:'fm',lk:'r',club:d.club,season:d.season,pos:{pas:pos,all:pos},pt,
     links:[[1,2,.2],[6,3,.7],[3,6,.2],[6,4,.98,.63]],zones:{us:inside?[100,200,150]:[90,160,110]}};
 };
 const maps=Object.fromEntries(Array.from({length:6},(_,i)=>[i,match(i,i<3)]));
 const entries=source(d,maps);
 assert.equal(card(d,{}),'');assert.equal(card(d,[match(0),match(1),match(2),match(3)]),'');
 assert.equal(source(d,[null,{}, {...match(0),links:null},{...match(0),pt:null},{...match(0),lk:'count'}, {...match(0),src:'2d'},
   {...match(0),date:'2033-01-01'},{...match(0),club:'외부'}, {...match(0),links:[[1,2,42]]}]).length,0);
 const m=build(entries,d.season,'now'),p=m.rank[0],parts=compare(m,p);
 assert.equal(p.n,'<미드>');assert.equal(p.avg,70);assert.equal(p.pct,81);
 assert.equal(parts[0].n,3);assert.equal(parts[1].n,3);
 assert.equal(parts[0].completed,450);assert.equal(parts[1].completed,360);
 assert.equal(parts[0].final,150);assert.equal(parts[1].final,110);
 assert.equal(compare(build(entries.slice(1),d.season,'now'),p),null);
 assert.equal(compare(build(entries.slice(0,5),d.season,'now'),p),null);
 assert.equal(build(entries,'2033','now'),null);
 assert.equal(build(entries,d.season,'five').a.length,5);
 const altered=Object.values(maps).map(r=>({...r,links:[[3,6,.01],[3,6,.9]]}));
 assert.equal(build(source(d,altered),d.season,'now').rank[0].avg,70); // visual thickness is never a count
 const still=match(5,false);still.pos.all=still.pos.all.concat([[16,'<미드>',.4,.5]]);
 assert.equal(compare(build(source(d,{...maps,5:still}),d.season,'now'),p),null);
 const page=card(d,maps);
 assert.ok(!page.includes('<미드>'));assert.match(page,/70회/);assert.match(page,/81%/);
 assert.doesNotMatch(page,/NaN|Infinity|undefined|때문에/);
 assert.equal(card({...d,gameDate:'2032-01-03'},maps),'');
 const missing=Object.fromEntries(Object.entries(maps).map(([k,r])=>[k,{...r,zones:null}]));
 assert.ok(!card(d,missing).includes('경기당 팀 패스 성공'));
 const archive=Object.fromEntries(Array.from({length:364},(_,i)=>[i,match(i,i%4!==0)]));
 const start=performance.now(),h=card(d,archive),ms=performance.now()-start;
 assert.match(h,/연결이 남은 60경기/);
 assert.equal(source(d,archive).length,60);
 assert.equal(card(d,archive),h);
 archive[363]={...archive[363],links:null};
 assert.match(card(d,archive),/연결이 남은 59경기/);
 assert.ok(read('app').includes("modPiece('viz', 'hub', [d, modPiece])"));
 new vm.Script(read('mod-viz'));new vm.Script(read('app'));
 assert.doesNotMatch(read('mod-hub'),/setTimeout|setInterval|requestAnimationFrame|fetch\(|saveJson|loadJson/);
 console.log(ed,'hub: 364 provided, newest 60; model and initial HTML',ms.toFixed(2),'ms');
}
