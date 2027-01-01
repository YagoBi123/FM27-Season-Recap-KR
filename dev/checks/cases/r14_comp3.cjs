// League summary. Run from the repository root with either live directory.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs'),{enter}=require('./r5_rooms_test.cjs');
const live=path.resolve(process.argv[2]), d=fx.data('mid'), skin='claude-classic';
const [me,a,b]=d.table;
Object.assign(me,{points:23,pos:3,form:'WWDLW'});
Object.assign(a,{points:29,pos:1,zone:'champion'});
Object.assign(b,{points:26,pos:2});
d.table.splice(0,3,a,b,me); Object.assign(d.status,{position:3,points:23});
withCase(live,async({context,ctl,url})=>{
  ctl(fx.control('mid'));
  const ctx=await context({viewport:{width:1456,height:940}});
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await fx.setup(p,skin); await p.goto(url+'/'); await fx.ready(p,skin);
  assert((await p.evaluate(enter,{k:'comps',room:'match'})).ok);
  const view=p.locator('#view-comps .md-comps'), summary=view.locator('.md-lghero');
  await summary.waitFor({state:'visible'});
  const heading=await summary.innerText();
  assert.match(heading,/3위/);assert.match(heading,/2위까지 3점/);assert.match(heading,/선두와 6점 차/);
  assert(heading.includes(a.team+' 29점'));assert.equal(await view.locator('.md-caph .md-tag').count(),0);
  assert.equal(await view.locator('.md-near .md-on .md-tag').count(),5);
  assert(!/누적 승점/.test(await view.innerText()));
  await view.locator('.md-lgall summary').click();
  assert.equal(await view.locator('.md-lgall[open] tbody tr:visible').count(),8);
  const cases=await p.evaluate(()=>{
    const x=structuredClone(YG.data()), [leader,second,us]=x.table;
    const render=()=>{
      YG.mods.match642.render('comps',x,true);
      const v=document.querySelector('#view-comps .md-comps');
      return {gaps:[...v.querySelectorAll('.md-lggoal b')].map(e=>e.textContent),
        graph:!!v.querySelector('.md-single .md-plot svg g path'),text:v.innerText,
        table:v.querySelectorAll('.md-standings tbody tr').length};
    };
    x.chart={teams:8,rounds:[{round:9,points:19},{round:12,points:23}]};
    const graph=render();
    x.chart.teams=12; const stale=render();
    x.chart={rounds:[{round:12,points:23}]}; const lone=render();
    x.table.splice(0,3,us,second,leader);
    Object.assign(us,{pos:1,points:26,zone:'champion'});Object.assign(leader,{pos:3,points:22,zone:'down'});
    Object.assign(x.status,{position:1,points:26});
    const level=render(); us.points=x.status.points=29; const first=render();
    second.points=null; const missing=render(); second.points=26;
    x.table=x.table.slice(0,4); const small=render();
    Object.assign(x.status,{played:0});const before=render();
    return {graph,stale,lone,level,first,missing,small,before};
  });
  assert(cases.graph.graph);assert.match(cases.graph.text,/누적 승점/);assert.match(cases.graph.text,/점선/);
  for(const c of [cases.stale,cases.lone])assert(!c.graph&&!c.text.includes('누적 승점'));
  assert.deepEqual(cases.level.gaps,['2위와 0점 차']);
  assert.deepEqual(cases.first.gaps,['2위와 3점 차']);assert.deepEqual(cases.missing.gaps,[]);
  assert.equal(cases.small.table,4);assert.deepEqual(cases.small.gaps,['2위와 3점 차']);
  assert.deepEqual(cases.before.gaps,[]);assert.match(cases.before.text,/개막 전/);
  await p.evaluate(()=>YG.navGo('matches'));
  await p.waitForSelector('#view-matches .md-upper .md-panel');
  assert.match(await p.locator('#view-matches .md-upper').innerText(),/누적 승점/);
  assert.deepEqual(errors,[]);
  console.log('PASS competition rank, gap, tied lead, short table, chart validity, full standings and schedule');
},{data:d,timeout:80000}).catch(e=>{console.error(e);process.exitCode=1;});
