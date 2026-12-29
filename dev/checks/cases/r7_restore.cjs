'use strict';
// node dev/checks/cases/r7_restore.cjs <edition/live>
// No save open. The origin is empty and the DB inventory is still pending.
// The old backup file exists only in this test page's memory.
const assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
withCase(process.argv[2],async ({context,url})=>{
  const key='yagobi.install7', paper='yagobi.pop.paper';
  for(const fromFile of [false,true]) {
    const ctx=await context(), p=await ctx.newPage(), errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      indexedDB.databases=()=>new Promise(done=>{window.releaseList=()=>done([]);});
    });
    await p.route(url+'/api/live*',r=>r.fulfill({json:{version:0}}));
    await p.goto(url+'/');
    await p.waitForFunction(()=>window.YG?.store?.MD?.ready && YG.records && YG.loadMod);
    const result=await p.evaluate(async ({fromFile,key,paper})=>{
      window.restoring=true;
      const view=()=>[YG.fresh7(),localStorage.getItem(key),localStorage.getItem(paper)];
      await YG.records.flush();
      const before=view(), items={[paper]:'on'};
      if(!YG.mods.backup) await new Promise((ok,no)=>YG.loadMod('backup',ok,no));
      if(!fromFile) {
        const res=await new Promise(ok=>YG.mods.backup.apply(items,{}, {allSaves:true},ok));
        releaseList();
        await Promise.resolve();
        return {before,ok:res.ok,after:view()};
      }
      // Let the inventory arrive after apply starts but before it can finish.
      const flush=YG.records.flush;
      let released=false;
      YG.records.flush=function(){
        if(!released && new Error().stack.includes('restoreRows')) {
          released=true;releaseList();
        }
        return flush.apply(this,arguments);
      };
      const file=new File([JSON.stringify({app:'Yagobi',version:1,items})],'old.json');
      const ok=await new Promise(resolve=>{
        const out=document.createElement('div');
        const observer=new MutationObserver(()=>{
          if(out.classList.contains('ok') || out.classList.contains('bad')) {
            observer.disconnect();resolve(out.classList.contains('ok'));
          }
        });
        observer.observe(out,{attributes:true,childList:true});
        YG.mods.backup.fromFile(file,out);
      });
      return {before,ok:ok&&released,after:view()};
    },{fromFile,key,paper});
    assert.deepEqual(result,{before:[false,null,null],ok:true,after:[false,'old','on']});
    if(!fromFile) await p.reload(); // fromFile already reloads all windows.
    await p.waitForFunction(()=>!window.restoring && !!window.YG?.fresh7,null,{timeout:15000});
    assert.deepEqual(await p.evaluate(([key,paper])=>[YG.fresh7(),localStorage.getItem(key),localStorage.getItem(paper)],
      [key,paper]),[false,'old','on']);
    assert.deepEqual(errors,[]);
    console.log('PASS pending inventory, no save, restore and reload',fromFile?'fromFile':'apply');
    await ctx.close();
  }
}).catch(e=>{console.error(e);process.exitCode=1;});
