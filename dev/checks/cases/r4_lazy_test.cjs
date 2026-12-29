'use strict';
// Count complete pane HTML strings inside matchdayCard, never the cheap availability probes.
const {withCase}=require('./r2_mock.cjs');
const {base}=require('./r4_perf.cjs');
const {original}=require('./r4_base.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const live=process.argv[2];
withCase(live,async({context,url})=>{
  async function snapshot(old) {
    const ctx=await context({viewport:{width:1920,height:1080}}),page=await ctx.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const raw=(old?original(live,'app.js'):fs.readFileSync(path.join(live,'app.js'))).toString();
    const mark='  function matchdayCard(d, today) {';
    assert(raw.includes(mark));
    const test=`window.r4panes=()=>{
      const d={...state.data,ai:{edition:true,nextMatch:{about:state.data.next[0].opp,title:'모의 예고',text:'한솔이 경기를 준비해요.'}}};
      const all={},tab=state.mdTab,save=[scoutCard,previewCard,aiPreviewNote,punditGameCard];
      let calls;
      const watch=(fn,i)=>(...args)=>{
        const h=fn(...args);
        if(typeof h==='string'&&h)calls.push(i);
        return h;
      };
      [scoutCard,previewCard,aiPreviewNote,punditGameCard]=save.map(watch);
      const run=(label,today=false)=>{
        calls=[];
        const html=matchdayCard(d,today);
        const t=document.createElement('template');t.innerHTML=html;
        all[label]={html:t.innerHTML,calls};
      };
      try{
        for(const k of ['scout','pv','ai','pundit']){state.mdTab=k;run(k);}
        localStorage.setItem('yagobi.mday.fold','1');run('fold',true);
        localStorage.setItem('yagobi.mday.fold','0');run('unfold',true);
        state.mdTab='ai';d.ai.nextMatch.about='다른 모의 상대';run('changed');
        d.next=[];run('empty');
        return all;
      }finally{
        state.mdTab=tab;
        [scoutCard,previewCard,aiPreviewNote,punditGameCard]=save;
      }
    };`;
    await page.route(u=>u.origin===url&&u.pathname.endsWith('/app.js'),r=>r.fulfill({
      contentType:'application/javascript;charset=utf-8',body:raw.replace(mark,()=>test+mark)}));
    await page.addInitScript(()=>{localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');});
    await page.goto(url+'/');
    await page.waitForFunction(()=>window.r4panes&&window.YG?.state?.data?.next?.length&&document.querySelector('.mday [data-mdtab="pundit"]'));
    const data=await page.evaluate(()=>window.r4panes());
    assert.deepEqual(errors,[]);await ctx.close();return data;
  }
  const a=await snapshot(true),b=await snapshot(false),full=[0,1,2,3];
  for(const [k,v] of Object.entries(a)){
    assert(v.html===b[k].html,k+' DOM');
    console.log(k,v.calls,b[k].calls);
  }
  ['scout','pv','ai','pundit'].forEach((k,i)=>{
    assert.deepEqual(a[k].calls,full);
    assert.deepEqual(b[k].calls,[i]);
  });
  assert.deepEqual(a.fold.calls,full);assert.deepEqual(b.fold.calls,[]);
  assert.deepEqual(b.unfold.calls,full);
  assert.deepEqual(b.changed.calls,[0]);
  assert.equal(b.empty.html,'');
  console.log('PASS selected pane, fold, stale preview and empty schedule');
},{data:base,timeout:60000}).catch(e=>{console.error(e);process.exitCode=1;});
