// node dev/checks/cases/sprint.cjs
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
for (const product of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const read = p=>fs.readFileSync(path.resolve(__dirname,'../../..',product,'live',p+'.js'),'utf8');
  const d={club:'솔빛 <FC>',career:'test',gameDate:'2034-06-04',season:'2033/34',division:'하늘',status:{played:4,remaining:2},table:[{mine:true,played:4,points:5}]};
  const YG={mods:{},esc:s=>String(s).replace(/</g,'&lt;')};
  const cx={window:{YG},document:{addEventListener(){}}};
  vm.runInNewContext(read('mod-sprint'),cx);
  const {collect,card,ring}=YG.mods.sprint;
  const game=(i,gf,ga,extra)=>({season:d.season,date:'2033-08-0'+i,opp:'바다',gf,ga,league:true,...extra});
  const rows=[game(1,7,0,{ev:null}),game(2,1,1),game(3,0,1),game(4,2,1)];
  const [few]=collect(d,d,rows.slice(0,1));assert.equal(few.missing,3);assert.equal(few.left,2);
  assert.equal(collect(d,d,[])[0].n,0);
  const mix=rows.concat([game(5,0,0,{league:false}),game(6,0,3,{club:'외부'}),game(7,2,null),game(8,0,0,{date:'2034-07-10'}),game(9,3,2,{season:'2032/33',date:'2032-08-03'})]);
  const [g,old]=collect(d,d,mix,{k:'up',end:'승격'});
  assert.deepEqual([g.pts,g.adjusted,g.n,g.won,g.draw,g.lost,g.gf,g.ga,g.big.gf,g.missing,g.left,g.badge,old.pts],[5,true,4,2,1,1,10,3,7,0,2,'승격',3]);
  assert.equal(collect(d,{...d,club:'다른 구단'},rows)[0].n,0);
  assert.equal(collect(d,{...d,_rvArchived:true,gameDate:'2034-06-05'},rows).length,0);
  assert.equal(collect(d,{...d,fixtures:[{l:true,r:'W',d:rows[0].date,gf:8,ga:0}]},rows)[0].gf,11);
  assert.ok(!card(g).includes('<FC>'));assert.match(ring(g),/class="d"/);
  assert.equal((ring(g).match(/data-sp-game=/g)||[]).length,4);
  assert.doesNotMatch(ring(g),/NaN|Infinity/);
  const host=read('mod-seasonpages');
  assert.equal((host.match(/rvSprint\(v,S,page\);/g)||[]).length,2);
  for(const n of ['now','clean','graph','note','tile','card','air','studio','rise']) assert.ok(host.includes("id:'"+n+"'"));
  new vm.Script(host);
  const log=Array.from({length:364},(_,i)=>{
    const y=2026+Math.floor(i/46);
    return {club:d.club,season:y+'/'+(y-1999),date:new Date(Date.UTC(y,7,1+(i%46)*6)).toISOString().slice(0,10),gf:i%5,ga:i%3,lg:true,opp:'테스트'+i};
  });
  YG.recordMatches=()=>log;YG.mcStore=()=>({list:[]});YG.isFriendlyComp=()=>false;
  vm.runInNewContext(read('mod-recq'),cx);
  const start=performance.now(), source=YG.mods.recq.rows(d),t=performance.now();
  const group=collect(d,d,source), html=card(group[0])+group.slice(0,4).map(g=>ring(g,true)).join('');
  const end=performance.now();
  assert.equal(group.reduce((s,g)=>s+g.n,0),364);assert.doesNotMatch(html,/NaN|Infinity/);
  console.log(product,'364: rows '+(t-start).toFixed(2)+' ms, collect + SVG '+(end-t).toFixed(2)+' ms, total '+(end-start).toFixed(2)+' ms');
}
