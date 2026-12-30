'use strict';
// Disposable origin per scenario. Exercise the real loaders, including lean entry points.
const assert=require('node:assert/strict'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]), lean=new Map();
require('./r6_lean.cjs')(live,lean);
withCase(live,async({context,url,ctl})=>{
  const key='yagobi.install7';
  for(const mode of ['blank','settings','record','park','chart','backup','denied','delayed','failed','quota','missing','blocked','mini','overlay','side','restore','foreign','rollback','rename','partial']){
    ctl({mode:'idle'});
    const ctx=await context(), p=await ctx.newPage(), errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(url+'/**',r=>{
      const k=new URL(r.request().url()).pathname.slice(1);
      if(k==='blank')return r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>fixture</title>'});
      if(lean.has(k))return r.fulfill({status:200,contentType:'text/javascript',body:lean.get(k)});
      return r.fallback();
    });
    await p.goto(url+'/blank');
    await p.evaluate(async mode=>{
      if(mode==='settings'||mode==='foreign')localStorage.setItem('yagobi.theme','light');
      if(mode==='record')localStorage.setItem('yagobi.matches.test','{"list":[]}');
      const names={park:['yagobi-park','save'],chart:['yagobi','mdet'],backup:['yagobi-bk','snap']};
      if(names[mode]){
        const [db,store]=names[mode];
        await new Promise((resolve,reject)=>{
          const q=indexedDB.open(db,1);
          q.onupgradeneeded=()=>q.result.createObjectStore(store).put({v:1},mode==='park'?[1,'yagobi.test']:'key');
          q.onsuccess=()=>{q.result.close();resolve();};q.onerror=()=>reject(q.error);
        });
      }
    },mode);
    await p.addInitScript(({mode,key})=>{
      const save=Storage.prototype.setItem,get=Storage.prototype.getItem;
      window.labels=[];
      Storage.prototype.setItem=function(k,v){
        if(k===key){if(mode==='quota')throw new DOMException('fixture','QuotaExceededError');labels.push(v);}
        return save.call(this,k,v);
      };
      if(mode==='denied')Storage.prototype.getItem=function(k){if(k===key)throw Error('read refused');return get.call(this,k);};
      if(mode==='missing')Object.defineProperty(indexedDB,'databases',{value:undefined});
      if(mode==='delayed')indexedDB.databases=()=>new Promise(ok=>window.release7=()=>ok([]));
      if(mode==='failed')IDBObjectStore.prototype.getAllKeys=function(){throw Error('index read failed');};
      if(mode==='blocked'){
        const open=indexedDB.open.bind(indexedDB);
        indexedDB.open=(k,v)=>{if(k!=='yagobi-park')return open(k,v);const q={};queueMicrotask(()=>q.onblocked());return q;};
      }
      if(mode==='partial')IDBObjectStore.prototype.openKeyCursor=function(){throw Error('legacy cursor failed');};
    },{mode,key});
    const q={mini:'?mini=1',overlay:'?overlay=1',side:'?mini=1&side=1'}[mode]||'';
    const start=async suffix=>{
      await p.goto(url+'/'+suffix);
      await p.waitForFunction(()=>window.YG?.fresh7 && YG.state.data?.club,null,{timeout:17500});
    };
    await start(q);
    const result=()=>p.evaluate(()=>[YG.fresh7(),window.labels]);
    const fresh=['blank','restore','rename','rollback'].includes(mode);
    console.log(mode,await result());
    assert.deepEqual(await result(),[fresh,['quota','denied'].includes(mode)?[]:[fresh?'new':'old']]);
    if(mode==='delayed'){await p.evaluate(()=>release7());assert.deepEqual(await result(),[false,['old']]);}
    if(mode==='settings')assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.theme')),'light');
    if(['restore','foreign','rollback'].includes(mode)){
      const r=await p.evaluate(async({mode,key})=>{
        if(!YG.mods.backup)await new Promise((ok,no)=>YG.loadMod('backup',ok,no));
        const items={'yagobi.pop.paper':'off'};
        if(mode==='foreign')items[key]='new';
        if(mode==='rollback')YG.records.apply=async()=>{throw Error('fixture rollback');};
        return new Promise(ok=>YG.mods.backup.apply(items,{}, {allSaves:true},ok));
      },{mode,key});
      assert.equal(r.ok,mode!=='rollback');
    }
    if(mode==='rename'){
      const name='ReNamed|2027-07-01';
      ctl({mode:'idle',career:name,bump:23});
      await p.waitForFunction(n=>YG.data()?.career===n,name,{timeout:12000});
      assert.deepEqual(await result(),[true,['new']]);
    }
    if(q||['blank','settings','record','park','restore','foreign','rollback','rename'].includes(mode)){
      await start('');
      assert.deepEqual(await result(),[fresh&&mode!=='restore',[]]);
    }
    assert.deepEqual(errors,[],mode);
    await ctx.close();
  }
  console.log('PASS install scope, 20 scenarios');
},{timeout:195000}).catch(e=>{console.error(e);process.exitCode=1;});
