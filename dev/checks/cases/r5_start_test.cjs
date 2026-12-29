'use strict';
// node r5_start_test.cjs <live> <02 patch>. One local browser, a new context for each opening.
const {versions,intercept}=require('./r5_assets.cjs');
const {withCase}=require('./r2_mock.cjs');
const {base,summary}=require('./r4_perf.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [live,patch]=process.argv.slice(2),files=versions(live,patch);
const expected='app mod-art mod-brief mod-cardrec mod-continue mod-fanchat mod-find mod-fun mod-hubx mod-inbox mod-kit mod-matchday mod-oneq mod-outlets mod-paper mod-pledge mod-plot mod-presssit mod-qol mod-recq mod-rooms mod-saga mod-sched mod-seasontale mod-shopx mod-side mod-tale mod-thermo mod-track mod-wall mod-words mod-xfer mod-ybx mod-ystatcfg'.split(' ').map(n=>n+'.js');
const data={before:[],after:[]};
async function run(){
  assert.equal(files.size,8);
  await withCase(live,async({context,url})=>{
    for(let pair=0;pair<12;pair++)for(const mode of pair%2?['after','before']:['before','after']){
      const ctx=await context({viewport:{width:1920,height:1080}}),page=await ctx.newPage(),errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await intercept(page,url,[...files].map(([k,s])=>[k,s[mode]]));
      await page.addInitScript(()=>{
        performance.setResourceTimingBufferSize(4000);
        let r=141;Math.random=()=>((r=r*16807%2147483647)/2147483647);
        for(const k of ['v6.tour','v6','whatsnew'])localStorage.setItem('yagobi.'+k,k==='whatsnew'?'9.9.9':'1');
        // Record the first frame after the data-bound home is laid out. No polling in production.
        requestAnimationFrame(function ready(){
          const h=document.getElementById('view-now');
          if(!window.YG?.mods?.rooms||window.YG.state?.data?.recent?.length!==8||!h?.offsetHeight||h.innerText.trim().length<40)
            return requestAnimationFrame(ready);
          requestAnimationFrame(()=>{window.r5Home=performance.now();});
        });
      });
      await page.goto(url+'/');
      await page.waitForFunction(()=>window.r5Home>0,null,{timeout:22000});
      await page.waitForFunction(expected=>{
        const loaded=new Set(performance.getEntriesByType('resource').map(x=>new URL(x.name).pathname.split('/').pop()));
        return expected.every(k=>loaded.has(k));
      },expected,{timeout:14000}).catch(err=>{if(err.name!=='TimeoutError')throw err;});
      const x=await page.evaluate(()=>({
        t:window.r5Home,ready:Math.max(...performance.getEntriesByType('resource').filter(r=>/\.js\b/.test(r.name)).map(r=>r.responseEnd)),dom:performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
        players:YG.state.data.squad.length,
        resources:performance.getEntriesByType('resource').filter(r=>/\.(?:css|js)\b/.test(r.name))
          .map(r=>[new URL(r.name).pathname.split('/').pop(),r.decodedBodySize,r.duration])
      }));
      assert.deepEqual(errors,[]);
      assert.equal(x.players,44);
      const js=x.resources.filter(a=>a[0].endsWith('.js'));
      console.log(pair+1,mode,x.t.toFixed(1),js.length,js.reduce((n,a)=>n+a[1],0));
      x.names=js.map(r=>r[0]).sort();
      for(const [key,body] of files){
        const hit=x.resources.find(a=>a[0]===key);
        if(hit)assert.equal(hit[1],Buffer.byteLength(body[mode]),key);
      }
      data[mode].push(x);await ctx.close();
    }
    for(const k of Object.keys(data))console.log(k,summary(data[k].map(x=>x.t)),summary(data[k].map(x=>x.dom)));
    if(process.env.YG_RUN)fs.writeFileSync(path.join(process.env.YG_RUN,'start.json'),JSON.stringify(data));
    for(const phase of Object.values(data))for(const x of phase)assert.deepEqual(x.names,expected);
  },{data:base,timeout:550000});
}
run().catch(e=>{console.error(e);process.exitCode=1;});
