// node dev/checks/cases/r14_home1.cjs <live>. No saved game or installed app.
'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {withCase}=require('./r2_mock.cjs'), fx=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]), skin='claude-classic';
const d=fx.data('mid'), ids=[1,3], people=ids.map(i=>d.squad[i]);
d.squad.forEach((p,i)=>{p.injured=ids.includes(i); p.morale='Good';});
d.issues=[];
d.injuries=people.map((p,j)=>({player:p.name,playerId:p.id,what:'발목',days:j?9:41}));

// Check all members, even when only the first four names fit in the preview.
const src=fs.readFileSync(path.join(live,'app.js'),'utf8');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;');
const state={bfWho:{all:{'🩹':'ok'}}};
const tile=new Function('esc','cleanName','nextAny','whoNames','state',
  src.slice(src.indexOf('  function taskTile('),src.indexOf('  function tasksSync('))+'return tasksHtml;'
)(esc,x=>x,()=>null,()=>people.map(p=>p.name),state);
function draw(data,names,why='주전 · 지금 부상',extra=[]){
  const men=names.map(pid=>({pid,n:pid,reason:why})), rows=[
    {lv:'bad',r:{ic:'🩹',t:'부상자 '+data.injuries.length+'명'}},
    {lv:'bad',r:men[0],men},...extra
  ];
  const copy=structuredClone(rows),html=tile(data,rows);
  assert.deepEqual(rows,copy);
  return html;
}
const count=html=>html.match(/class="hat-i /g)?.length||0;
const [a,b]=people.map(p=>p.name);
assert.equal(count(draw(d,[b,a])),1);
assert.equal(count(draw(d,[a,a])),2);
assert.equal(count(draw(d,[a])),2);
assert.equal(count(draw(d,[a,'서 '+b.split(' ')[1]])),2);
assert.equal(count(draw(d,[a,b],'FM 명단에 있음 · 부상 상태 확인')),2);
assert.equal(count(draw({...d,squad:[...d.squad,{name:a,id:999}]},[a,b])),2);
assert.equal(count(draw({...d,injuries:d.injuries.map(i=>({...i,playerId:999}))},[a,b])),2);
const one=draw({...d,injuries:[d.injuries[0]]},[a]);
assert.equal(count(one),1);assert(one.includes('data-pid="'+a+'"')&&one.includes('data-bfwho="🩹"'));
const five=d.squad.slice(0,5).map(p=>p.name);
const many={...d,injuries:five.map(player=>({player}))};
assert.equal(count(draw(many,five)),1);
assert.equal(count(draw(many,[...five.slice(0,4),d.squad[6].name])),2);
const six=draw(d,[a,b],undefined,Array.from({length:4},()=>({lv:'warn',r:{t:'다른 일'}})));
assert.equal(count(six),2);assert(six.includes('<i>6</i>')&&six.includes('나머지 3건'));
console.log('PASS full sets, ambiguous names, roster warning, folded tail, totals');

withCase(live,async({context,ctl,url})=>{
  ctl(fx.control('mid'));
  const ctx=await context({viewport:{width:1456,height:940}});
  try{
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
    await fx.setup(p,skin);await p.goto(url+'/');await fx.ready(p,skin);
    const item=p.locator('#view-now .ha-tasks .hat-i').filter({hasText:/부상 2명/});
    await item.waitFor();
    assert.equal(await p.locator('.ha-tasks .hat-i').filter({hasText:/부상/}).count(),1);
    assert.equal(await item.locator('button').count(),2);
    const totals=await p.evaluate(()=>YG.tasksSync(YG.data()));
    assert.equal(Number(await p.locator('.ha-tasks h4 > i').textContent()),totals.now+totals.pre);
    await item.locator('[data-bfwho]').click();
    await p.waitForSelector('.sqs-ov [data-sqt=out][aria-selected=true]');
    const names=await p.locator('.sqs-ov .sqs-b').innerText();
    for(const person of people)assert(names.includes(person.name.split(' ')[1]),names);
    await p.locator('.sqs-ov .tw-x').click();
    await item.locator('[data-hatask]').click();
    await p.waitForSelector('#yqAl .yq-body');
    const alarm=await p.locator('#yqAl .yq-body').innerText();
    assert(alarm.includes('부상자 2명')&&alarm.includes('지금 부상'),alarm);
    assert.deepEqual(errors,[]);
    console.log('PASS one visible group, distinct list and alarm destinations',totals.now+totals.pre);
  }finally{await ctx.close();}
},{data:d}).catch(e=>{console.error(e);process.exitCode=1;});
