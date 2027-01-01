// First official opponent. Run from the repository root with either live directory.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs'),{enter}=require('./r5_rooms_test.cjs');
const live=path.resolve(process.argv[2]), d=fx.data('mid'), skin='claude-classic';
const g=d.next[0], t=d.table.find(r=>r.team===g.opp), name='가을 바람';
Object.assign(t,{points:5,gf:10,ga:18,form:'DDWLL'});
g.meetings=[{date:'2027-10-24',gf:1,ga:0},{date:'2027-11-02',gf:2,ga:2}];
d.stats.league=[{title:'도움',rows:[{team:g.opp,name}]}];
withCase(live,async({context,ctl,url})=>{
  ctl(fx.control('mid'));
  const ctx=await context({viewport:{width:1456,height:940}});
  const p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await fx.setup(p,skin);await p.goto(url+'/');await fx.ready(p,skin);
  assert((await p.evaluate(enter,{k:'comps',room:'match'})).ok);
  const view=p.locator('#view-comps .md-comps'), side=view.locator('.md-single');
  const first=side.locator('.md-firstmatch'), more=first.locator('details');
  await first.waitFor({state:'visible'});
  assert.equal(await side.locator('.md-difficulty').count(),5);
  assert((await first.innerText()).includes(g.opp));
  assert.match(await first.innerText(),/승점 5/);assert.match(await first.innerText(),/누적 10득점 · 18실점/);
  assert.equal(await first.locator('.md-tag.md-muted').count(),2);
  assert(!/다음 공식전 상대/.test(await side.innerText()));
  const player=more.getByText(name,{exact:true});
  assert.equal(await player.count(),1);assert(!await player.isVisible());
  await more.locator('summary').click();
  assert(await player.isVisible()); const expanded=await more.innerText();
  assert(expanded.includes('2 – 2')&&expanded.indexOf('1 – 0')>expanded.indexOf('2 – 2'));
  await more.locator('summary').click();assert(!await player.isVisible());
  const states=await p.evaluate(()=>{
    const d=structuredClone(YG.data()), g=d.next[0], t=d.table.find(r=>r.team===g.opp);
    const render=()=>{
      YG.mods.match642.render('comps',d,true);
      const v=document.querySelector('#view-comps .md-single'), f=v.querySelector('.md-firstmatch');
      return {first:f?.innerText||'',label:f?.querySelector('summary')?.textContent||'',all:v.innerText,
        count:v.querySelectorAll('.md-difficulty').length};
    };
    d.next=[{...g,date:'2027-11-30',opp:'친선 상대',friendly:true},g,
      {...g,date:'2027-11-29',opp:'확정 결과',gf:2,ga:1}, {...g,date:'2027-11-15',opp:'지난 상대'}];
    d.stats.league=[]; const scores=render();
    g.meetings=[];d.stats.league=[{title:'도움',rows:[{team:g.opp,name:'선수 하나'}]}];const player=render();
    d.stats.league=[];Object.assign(t,{points:0,gf:0,ga:0});const zero=render();
    d.status.played=0;const pre=render();d.status.played=12;
    d.next=[{...g,opp:'외부 구단'}]; const unknown=render();
    d.next=[]; const empty=render();
    return {scores,player,zero,pre,unknown,empty};
  });
  assert.equal(states.scores.count,1);assert(states.scores.first.includes(g.opp));
  assert.equal(states.scores.label,'맞대결');assert.equal(states.player.label,'주요 선수');
  assert.equal(states.zero.label,'');assert.match(states.zero.first,/승점 0/);assert.match(states.zero.first,/누적 0득점 · 0실점/);
  assert.match(states.pre.first,/개막 전/);assert.doesNotMatch(states.pre.first,/승점|득점/);
  assert.match(states.unknown.first,/순위 미상/);assert.doesNotMatch(states.unknown.first,/승점|득점/);
  assert(!states.empty.count&&!states.empty.first);assert.match(states.empty.all,/일정이 없어요/);
  await view.locator('[data-md642="detail"]').first().click();
  await view.locator('.ch-lb').waitFor({state:'visible'});
  await p.evaluate(()=>YG.navGo('matches'));
  await p.waitForSelector('#view-matches .md-upper .md-panel');
  assert.match(await p.locator('#view-matches .md-upper').innerText(),/다음 공식전 상대/);
  assert.deepEqual(errors,[]);
  console.log('PASS first opponent, folding, confirmed fixtures, no data, detail link and schedule');
},{data:d,timeout:80000}).catch(e=>{console.error(e);process.exitCode=1;});
