// board-more-v1 + cap-more-v1: the extra web 정보판 cards by match time, and what the web 비서 caption carries.
// usage: node dev/checks/cases/board_more_test.js [repo root | live] [--dump file]
const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');
const root=require('./r13_case.cjs').paths().root, dumpAt=process.argv.indexOf('--dump');
function cut(src,name){const a=src.indexOf('  function '+name+'(');assert.ok(a>=0,name);let i=src.indexOf('{',a),n=0;for(;i<src.length;i++){if(src[i]==='{')n++;else if(src[i]==='}'&&--n===0)break;}return src.slice(a,i+1);}
const P=(name,o)=>Object.assign({name,id:String(1000+name.length*7),rating:6.8,cond:80,shots:0,onTarget:0,xg:0,passes:30,passesOk:25,keyPasses:0,tackles:1,interceptions:1,saves:0},o);
function match(min,o){return Object.assign({date:'2027-04-10',home:'버밍엄',away:'웨스트햄',mineHome:true,hs:1,as:0,min,period:'FirstHalf',hcol:'#1d4ed8',acol:'#7a263a',
  hMen:[P('Beadle',{saves:4}),P('Klarer',{tackles:5}),P('Fry',{interceptions:4}),P('Laird',{tackles:3}),P('Solis',{keyPasses:3,passes:50,passesOk:46}),P('Roberts',{xg:.33,shots:2,onTarget:1,cond:61}),P('Stansfield',{xg:.52,shots:3,onTarget:2}),P('a1'),P('a2'),P('a3'),P('a4'),P('Sub1'),P('Sub2')],
  aMen:[P('Bowen',{xg:.41,shots:3,onTarget:2,keyPasses:1}),P('Paqueta',{passes:40,passesOk:28}),P('b1'),P('b2'),P('b3'),P('b4'),P('b5'),P('b6'),P('b7'),P('b8'),P('b9')],
  hBench:[P('Jutkiewicz',{cond:100}),P('Hall',{cond:98}),P('James',{cond:96}),P('Sub1',{cond:90})],aBench:[],
  hStats:{TotalShots:7,ShotsOnTarget:3,ExpectedGoals:.86,TotalPossession:58,PassCompletionPercentage:87},aStats:{TotalShots:6,ShotsOnTarget:4,ExpectedGoals:.21,TotalPossession:42,PassCompletionPercentage:71}},o);}
const data={club:'버밍엄',status:{form:'WDLWD'},table:[{team:'버밍엄',mine:true,pos:14,points:57,form:'WDLWD'},{team:'웨스트햄',pos:11,points:61,form:'LWWDL'}],next:[{date:'2027-04-13',opp:'울브스'}]};
const dump={};
for (const tree of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const src=fs.readFileSync(path.join(root,tree,'live/mod-infm.js'),'utf8'), cb=fs.readFileSync(path.join(root,tree,'live/mod-chatboard.js'),'utf8'), st=fs.readFileSync(path.join(root,tree,'live/mod-ovstage.js'),'utf8');
  const box={out:null,half:''};
  const code='var Y={mcHalf:function(){return HT;}},HT="",BT={us:"버밍엄",th:"웨스트햄",c2:"#7a263a"},HALF={mid:"",card:null};'+
    'function cn(s){return String(s||"").trim();}function ln(s){return cn(s);}function boardColour(c){return c;}function boardText(v,n){return String(v==null?"":v).slice(0,n);}'+
    'function stVal(m,home,k){var s=home?m.hStats:m.aStats;return s&&s[k]!=null?+s[k]:null;}function findRow(t,n){return (t||[]).find(function(r){return n==="__mine__"?r.mine:r.team===n;})||null;}'+
    'function matchKey(m){return m.date+m.home+m.away;}function ntSpoilHolding(){return false;}function hasWord(){return true;}var CAP={},ALERT={};'+
    'var MEN={of:null,by:{}};'+cut(src,'squadMan')+cut(src,'faceOf')+cut(src,'picMan')+cut(src,'picSolo')+cut(src,'boardMoreCards')+cut(src,'capTodo')+'var CAP_TODO='+/var CAP_TODO = (\{[\s\S]*?\});/.exec(src)[1]+';'+
    'function run(m,d,min,ht){HT=ht?"ht":"";var out=[];boardMoreCards(m,d,true,min,"#1d4ed8","#7a263a",[],out);return out;}';
  const ctx=vm.createContext({}); vm.runInContext(code,ctx);
  const keys=(min,o,ht)=>ctx.run(match(min,o),data,min,ht).map(c=>c.key);
  // by time: kick-off pair first, nothing of it later; the half summary lives 43′–50′ and at half time
  let c=ctx.run(match(3),data,3,false); assert.deepEqual(c.map(x=>x.key),['kick']); assert.equal(c[0].a,'14위'); assert.equal(c[0].b,'11위'); assert.equal(c[0].fa,'WDLWD'); assert.equal(c[0].fb,'LWWDL');
  assert.deepEqual(keys(3,{},false).length,1); assert.ok(!keys(15).length);
  let k=keys(33); assert.ok(k.includes('def')); assert.ok(k.includes('pass')||k.includes('threat')); assert.ok(!k.includes('subs')&&!k.includes('kick'));
  assert.ok(keys(44).includes('half1')); assert.ok(keys(45,{},true).includes('half1')); assert.ok(keys(48).includes('half1')); assert.ok(!keys(55).includes('half1'));
  k=keys(66); assert.ok(k.includes('subs'));
  // one of the two turn-taking cards at a time
  for (let min=25;min<90;min++) { const kk=keys(min); assert.ok(kk.filter(x=>x==='pass'||x==='threat').length<=1,'rot '+min); }
  // figures
  const all={}; for (let min=0;min<95;min++) ctx.run(match(min),data,min,min===45).forEach(x=>{all[x.key]=all[x.key]||x;}); for (let min=25;min<60;min++) ctx.run(match(min,{aMen:match(0).aMen.map(p=>Object.assign({},p,{xg:0,shots:0}))}),data,min,false).forEach(x=>{if(x.key==='threat'&&x.tag==='우리 공격')all.threatUs=x;});
  assert.equal(all.pass.a,'87%'); assert.equal(all.pass.b,'71%'); assert.equal(all.pass.la,'키패스 Solis 3');
  assert.equal(all.keep.main,'Beadle 선방 4개'); assert.equal(all.keep.sv,4); assert.equal(all.def.men[0].n,'Klarer'); assert.equal(all.def.men[0].tk,5);   // the keeper and the best defender are two cards that take turns
  assert.equal(all.subs.main,'교체 2명 사용'); assert.deepEqual(Array.from(all.subs.cond,r=>r.k),['Jutkiewicz','Hall','James']);   // Sub1 is on the pitch, not on the bench
  assert.equal(all.threat.main,'Bowen'); assert.equal(all.threat.stats[0].v,'0.41'); assert.equal(all.threatUs.main,'Stansfield');
  assert.equal(all.half1.stats[0].v,'0.86–0.21'); assert.equal(all.half1.stats[1].v,'7–6');
  // no table row (cup tie) → no kick card; no shots against → no def card; tiny pass counts and no team figure → no pass card
  assert.ok(!ctx.run(match(3),{club:'버밍엄'},3,false).length);
  assert.ok(!keys(40,{aStats:{TotalShots:1,ShotsOnTarget:0},hStats:{TotalShots:5}}).includes('def'));
  // 할 일: the 비서's own next step wins, else the tip's advice; long text is dropped
  assert.equal(ctx.capTodo({nx:'Roberts → Hall 교체 (남은 교체 3)',text:'x'},'tired:Roberts'),'Roberts → Hall 교체');
  assert.equal(ctx.capTodo({nx:'🛡 지킬 때',text:'x'},'protect'),'지킬 때');
  assert.equal(ctx.capTodo({text:'x'},'pinned'),'','todo-own-v1: only the line\'s own next step, never a guess from the tip'); assert.equal(ctx.capTodo({text:'x'},'weak:Cresswell'),''); assert.equal(ctx.capTodo({text:'x'},''),'');
  // source contracts: the half-time and closing words go to the web and to FM; renderers exist
  assert.match(src,/if \(over\) \{ ALERT\.item = null; collectFull\(d, m, now, out\); return; \}/);
  assert.match(src,/if \(brk && !\(ev && ev\.k === 'half'\)\)/);
  for (const s of ['function duoHtml','function spark','c.cond && c.cond.length','class="do"','class="hs"']) assert.ok(cb.includes(s),s);
  assert.ok(st.includes('#stRoot.alt #ovCapS .hs{display:block}'));
  dump[tree]=all;
}
if (dumpAt>0) fs.writeFileSync(process.argv[dumpAt+1],JSON.stringify(dump['ai/SeasonRecapAI']));
console.log('PASS board_more_test');
