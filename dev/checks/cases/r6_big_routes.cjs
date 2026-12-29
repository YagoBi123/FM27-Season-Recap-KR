// node dev/checks/cases/r6_big_routes.cjs path/to/live
// Assert the round 5 inventory and the four additional routes, then render six screens via the app.
'use strict';
const assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {data,control,setup,ready,height}=require('./r5_fixture.cjs');
const {scan}=require('./r5_audit.cjs');
const previous={
  today:'now office',
  match:'game matches comps analysis rival',
  squad:'squad@now squad@list squad@xi squad@mins squad@grow scout@cmp tactic desk@check desk@alert training youth',
  data:'insights stats leaders records trend lab predict',
  buy:'market scout nsp desk@ledger',
  rec:'lobby @report@home @report@table @report@players @report@market @report@honours @report@club @report@next '+
      '@report@deep @report@grow trophy@eleven trophy@year trophy@room trophy@kits trophy@wiki trophy@legend '+
      'club@shirts mcard diary trophy@stamps',
  play:'story club fans cards deck ach bingo shop'
};
const old=Object.entries(previous).flatMap(([room,keys])=>keys.split(' ').map(k=>room+'/'+k));
const added=['data/duo','rec/trophy@prime','rec/trophy@reclin','rec/trophy@league'];
const screens=[
  ['duo','.duo-app','함께 뛰면'],
  ['trophy@prime','.ypm','선수의 전성기'],
  ['trophy@reclin','.rln','기록 계보'],
  ['trophy@league','#lgk-root','리그 연감'],
  ['review@home','[aria-label="시즌 지문"]','시즌 지문'],
  ['review@table','[aria-label="순위 레이스"]','순위 레이스']
];
assert.equal(old.length,57);
const live=process.argv[2],phase='mid',skin='claude-classic';
withCase(live, async({ctl,context,url})=>{
  ctl(control(phase));
  const d=data(phase);
  for(const width of [1280,420]){
    const ctx=await context({viewport:{width,height:height(width)},acceptDownloads:false});
    const p=await ctx.newPage(), errors=[];
    try{
      p.on('pageerror',e=>errors.push(e.message.slice(0,80)));
      p.on('dialog',dialog=>dialog.dismiss());
      await p.route('**/img/**',r=>r.abort());
      await setup(p,skin);
      await p.addInitScript(d=>{
        localStorage.setItem('yagobi.rc.look','now');
        const list=d.matches.map((g,i)=>({
          id:'x'+i,date:g.date,comp:d.division,season:d.season,home:d.club,away:g.opp,mineHome:true,hs:g.gf,as:g.ga,
          hMen:d.squad.slice(0,11).map((s,j)=>({id:s.id,name:s.name,rating:7+i*.04,goals:j===1?g.gf:0,assists:0})),
          ev:Array.from({length:g.gf+g.ga},(_,n)=>({k:'goal',t:3+n*9,home:n<g.gf}))
        })).reverse();
        localStorage.setItem('yagobi.matches.'+d.career,JSON.stringify({list}));
        const years=Array.from({length:13},(_,i)=>[2026-i,i?d.table[5].team:d.next[0].opp,d.table[3].team]);
        localStorage.setItem('yagobi.lgbook.'+d.career,JSON.stringify({S:[],H:{[d.division]:years}}));
      },d);
      await p.goto(url+'/');
      await ready(p,skin);
      const routes=await p.evaluate(()=>{
        const R=YG.mods.rooms;
        const chapters=[...document.querySelectorAll('#rsubs [data-chapter]')].map(n=>'@report@'+n.dataset.rv);
        return R.ROOMS.flatMap(r=>R.flat(r).flatMap(([k])=>(k==='@report'?chapters:[k]).map(name=>r.k+'/'+name)));
      });
      assert.deepEqual(routes.sort(),[...old,...added].sort(),width+'px, exact room inventory');
      assert.equal(await p.evaluate(()=>YG.state.mcS.list.length),12);
      for(const [k,selector,title] of screens){
        await p.evaluate(k=>{
          if(k.startsWith('review@'))YG.reviewOpen(k.slice(7),'live');
          else {
            YG.state.v6rm=k==='duo'?'data':'rec';
            YG.navGo(k);
          }
          YG.mods.rooms.draw();
          window.scrollTo(0,0);
        },k);
        await p.waitForFunction(({selector,title})=>{
          const el=document.querySelector(selector);
          return el?.offsetWidth>0 && el?.offsetHeight>0 && el.innerText.includes(title)
            && !el.querySelector('.mod-wait');
        },{selector,title},{timeout:8500});
        // A page can already have text while the view transition is moving the whole panel.
        const entering=await p.evaluate(async selector=>{
          const width=document.documentElement.scrollWidth-innerWidth;
          await document.fonts.ready;
          const view=document.querySelector(selector).closest('.view');
          const effects=(view?.getAnimations({subtree:true})||[]).filter(a=>{
            const end=a.effect?.getComputedTiming().endTime;
            return a.playState==='running'&&end>0&&end<=750;
          });
          await Promise.allSettled(effects.map(a=>a.finished));
          await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
          return {width,effects:effects.length};
        },selector);
        const state=await p.evaluate(()=>YG.state.mode==='report'?'review@'+YG.state.rvPage:YG.mods.rooms.curKey());
        assert.equal(state,k);
        const metrics=await p.evaluate(scan,{selector,limit:3});
        console.log(width,k,JSON.stringify(entering),JSON.stringify(metrics.issues));
        assert.equal(metrics.issues.empty,0,k);
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0,k);
        // scan() reports intentional overflow:auto tables as well as document overflow.
        // Require exactly that one internal scroller at 420px and reach its last pair.
        if(width===420 && k==='duo'){
          assert.equal(metrics.issues.scroll,1);
          assert.match(metrics.samples.scroll[0].sel,/\.duo-scroll$/);
          const reachable=await p.evaluate(()=>{
            const box=document.querySelector('.duo-scroll'), last=box.querySelector('tbody tr:first-child td:last-child button');
            const edge=box.getBoundingClientRect().right;
            if(!last || last.getBoundingClientRect().right<=edge)return false;
            box.scrollLeft=box.scrollWidth;
            const reached=box.scrollLeft>0 && last.getBoundingClientRect().right<=edge+1;
            box.scrollLeft=0;
            return reached;
          });
          assert.equal(reachable,true);
        }else assert.equal(metrics.issues.scroll,0,k+' '+JSON.stringify(metrics.samples.scroll));
      }
      assert.deepEqual(errors,[]);
    }finally{await ctx.close();}
  }
},{data:data(phase),timeout:110000}).catch(e=>{console.error(e);process.exitCode=1;});
