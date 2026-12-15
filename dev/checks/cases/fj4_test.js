'use strict';
// node dev/checks/cases/fj4_test.js — exercise the actual lazy R7 builder and HTML.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.argv[2] || path.resolve(__dirname, '../../..');
const file = path.resolve(root, 'ai/SeasonRecapAI/live/mod-fjcard.js');
const styles = {}, YG = { fjH: { perfAll: d => ({games:d.perf}), mcStore: d => ({list:d.archive}) } };
vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
  window:{YG}, localStorage:{getItem: () => '0'},
  document:{getElementById:k=>styles[k], createElement:()=>({}), head:{appendChild:s=>{styles[s.id]=s;}}}
}, {filename:file});
const fj=YG.mods.fjcard;
function sample(values, edit=()=>{}) {
  const who='Max Bird', club='Birmingham', opp='QPR', n=values.length-1, date='2027-09-28';
  const live={name:who,id:1,goals:1,rating:values[n],shots:4,onTarget:2,touches:37,xg:.56};
  const m={date,home:opp,away:club,hs:0,as:1,aMen:[live,{name:'Jay White',id:2,goals:0}],hMen:[]};
  const d={club,season:'2027/28',liveMatch:{match:m},perf:[],archive:[],
    squad:[{name:who,id:1,apps:n,goals:0},{name:'Jay White',id:2,apps:n,goals:n}]};
  for(let i=0;i<n;i++) {
    const day='2027-08-'+String(i+1).padStart(2,'0'), o='FC'+i, home=i%2===0;
    const men=[{name:who,id:1,rating:values[i],goals:0,xg:.1*i},{name:'Jay White',id:2,goals:1}];
    d.archive.push({date:day,home:home?club:o,away:home?o:club,mineHome:home,[home?'hMen':'aMen']:men});
    d.perf.unshift({date:day,opp:o,gf:1,ps:[{n:who,id:1,g:0,r:9.9,xg:.1*i},{n:'Jay White',id:2,g:1}]});
  }
  const sh={...m,mid:[date,opp,club].join('|'),side:'a',min:72,mean:'선제골',
    fjIn:{who,tdy:1,opp,xg:live.xg,sh:live.shots,r:live.rating}};
  edit(d,sh,live);
  const model=JSON.parse(JSON.stringify(fj.goalModel(d,sh)));
  const {w,h,html}=fj.goal(d,sh);
  const cols=[...html.matchAll(/<div class="f7(season|games|ratings|today|shots|one)"/g)].map(v=>v[1]);
  assert.equal(w,700); assert.equal(h,model.h);
  assert.doesNotMatch(html,/NaN|undefined|Infinity|2fr 1fr/);
  return {model,g:model.graphs,cols,html};
}
const five=sample([5.9,6,7,8,8.3]);
assert.deepEqual(five.g.ratings,[5.9,6,7,8,8.3]);
assert.deepEqual(five.cols,['season','games','ratings','shots']);
assert.match(five.html,/최근 5경기 평점<\/span><b>8\.3/);
assert.match(five.html,/>5\.9<\/b> <b[^>]*>6\.0<\/b>.*>8\.3<\/b>/);   // Fable c27 U-1: values in the key
assert.match(five.html,/stroke-dasharray="3 3".*White/);
for(const c of ['dc2626','d97706','16a34a','2563eb']) assert.ok(five.html.includes('fill="#'+c+'"'));
assert.match(styles['fj7-css'].textContent,/\.f7charts\{[^}]*minmax\(0,1fr\)[^}]*height:100px/);
const two=sample([6.1,7]);
assert.deepEqual(two.cols,['one','one','shots']);   // five-equal-v1: each figure its own panel
assert.equal(two.g.ratings,undefined);
for(const label of ['유효 슈팅</span><b></b></div><b>2','터치</span><b></b></div><b>37']) assert.ok(two.html.includes(label));
for(const label of ['슈팅<b>4','xG<b>0.56']) assert.ok(!two.html.includes(label));   // Fable c27 U-3: shot panel shows them
assert.deepEqual(sample([null,0,6,'',7]).cols,['season','games','today','shots']);
assert.deepEqual(sample([9,0,'6.5',-1,7,8]).g.ratings,[6.5,7,8]); // no sixth game, no inferred rating
assert.deepEqual(sample([8,7,6],(d,s,p)=>{p.rating=null; s.fjIn.sh=p.shots=null;}).cols,['season','games','ratings']);
assert.deepEqual(sample([8,7,6],(d,s)=>{d.archive[0].fromLive=true;s.fjIn.r=null;}).cols,['season','games','today','shots']);
assert.deepEqual(sample([8,7,6],d=>{d.archive.push(d.archive[0]);}).cols,['season','games','today','shots']);
const only=sample([6.5,7,8],(d,s,p)=>{
  d.perf=[]; s.fjIn.sh=p.shots=p.onTarget=p.touches=s.fjIn.xg=p.xg=null;
});
assert.deepEqual(only.cols,['ratings']); assert.deepEqual(only.g.ratings,[6.5,7,8]);
const three=sample([null,7,8],(d,s,p)=>{p.shots=s.fjIn.sh=null; p.onTarget=p.touches=0;});
assert.deepEqual(three.cols,['season','games','today']);
assert.match(three.html,/유효 슈팅<\/i><b>0/); assert.match(three.html,/터치<\/i><b>0/);
const zero=sample([null],(d,s,p)=>{s.fjIn.sh=p.shots=p.onTarget=p.touches=null; s.fjIn.xg=0;});
assert.deepEqual(zero.cols,['today']); assert.match(zero.html,/xG<\/i><b>0\.00/);   // Fable c29 U-1: <3 panels = chip row
const none=sample([7],(d,s)=>{s.fjIn.xg=s.fjIn.sh=null; d.liveMatch.match.as=2;});
assert.deepEqual(none.cols,[]); assert.ok(none.model.polish.fact); assert.equal(none.model.h,272);
console.log('PASS fj4: 5 / 2 games, equal columns, leader, colours, measured-only ratings, chips and sparse cards');
