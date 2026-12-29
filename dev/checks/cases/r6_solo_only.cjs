'use strict';
// node dev/checks/cases/r6_solo_only.cjs <edition/live> [big|side|mini]
// The small_window_solo checks with a fictional club, a nonce-verified local
// server and a WebView stub. Keep the same document for both matches.
const {withCase, club, opp, other} = require('./r2_mock.cjs');
const assert = require('node:assert/strict');
const rooms = {big:'',side:'?mini=1&side=1',mini:'?mini=1'};
const live = process.argv[2], sleep = ms=>new Promise(r=>setTimeout(r,ms));
async function test(name) {
  assert(Object.hasOwn(rooms, name));
  await withCase(live, async ({url,ctl,context})=>{
    const ctx=await context({viewport:{width:name==='big'?1280:372,height:800}});
    try {
      await ctx.addInitScript(()=>{
        localStorage.setItem('yagobi.pop.whatsnew','off');
        window.chrome=window.chrome||{};
        window.chrome.webview={postMessage(){},addEventListener(){}};
      });
      const page=await ctx.newPage(), errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('dialog',d=>d.accept());
      async function open(query) {
        await page.goto(url+'/'+query);
        await page.waitForFunction(()=>window.YG?.state?.data);
        await sleep(4000);
      }
      async function snapshot() {
        return page.evaluate(async()=>{
          const d=YG.state.data,r=YG.records;
          await r.flush();
          const key='yagobi.fanclub.'+(YG.careerCanon?YG.careerCanon(d.career):d.career);
          const fc=JSON.parse(await r.read(key,true)||'{}');
          const list=JSON.parse(await r.read(YG.careerKey(d,'matches'),true)||'{}').list||[];
          const s=fc.shop||{};
          return {paid:Object.keys(fc.paid||{}).sort(),earned:s.earned||0,
            log:(s.log||[]).map(x=>x.day).sort(),matches:list.filter(m=>m.date>='2027-10-21')
              .map(m=>[m.id,m.pts?.length,m.hMen?.length,m.ev?.length]).sort()};
        });
      }
      await open('');
      await open(rooms[name]);
      const first=await snapshot();
      const dates=['2027-10-21','2027-10-28'],rivals=[opp,other];
      const ids=dates.map((d,i)=>[d,club,rivals[i]].join('|'));
      for(let i=0;i<2;i++){
        const spec={date:dates[i],opp:rivals[i]};
        ctl({...spec,mode:'live',t0:Date.now()/1000,speed:.14,bump:2*i+2, whistle:true});
        await page.waitForFunction(id=>{
          const f=JSON.parse(localStorage.getItem('yagobi.fcfeed')||'{}');
          return f.id===id && f.rows?.length;
        },ids[i],{timeout:16000});
        await page.waitForFunction(id=>YG.ybx_?.C()?.id===id && YG.ybx_.C().over,ids[i],{timeout:22000});
        ctl({...spec,mode:'idle',res:[2,1],bump:2*i+3});
        await sleep(3500);
      }
      await sleep(2500);
      const small=await snapshot();
      if(name==='mini')assert(await page.evaluate(()=>[...document.querySelectorAll('.celebrate')].filter(e=>e.offsetHeight).every(e=>{
        e.scrollTop=0;
        const x=e.querySelector('.cb-x,[data-close],[aria-label*="닫"],.x');
        return e.firstElementChild.getBoundingClientRect().top>=0 && (!x || x.getBoundingClientRect().top>=0);
      })));
      await open('');
      const big=await snapshot();
      console.log(name,first.earned,JSON.stringify(small),JSON.stringify(big));
      for(const x of [small,big]){
        assert.deepEqual(x.paid,ids);
        assert.deepEqual(x.log,dates);
        assert(x.earned>first.earned);
        assert.deepEqual(x.matches.map(r=>r[0]),ids);
        assert(x.matches.every(r=>r[1]>10&&r[2]>=11&&r[3]>1));
      }
      assert.deepEqual(big.matches,small.matches);
      assert.deepEqual(errors,[]);
    } finally {await ctx.close();}
  }, {timeout:140000});
}
(async()=>{
  for(const k of process.argv[3]?[process.argv[3]]:Object.keys(rooms)) await test(k);
})().catch(e=>{console.error(e);process.exitCode=1;});
