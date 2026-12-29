// Exercise the exposed chat and purchase paths in the full main and overlay pages.
'use strict';
const assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
withCase(process.argv[2],async({url,context})=>{
  // Generate into memory only. The checked-in lean file belongs to the release build.
  const path=require('node:path'),fs=require('node:fs'),build=require('../../ov/build.cjs').build;
  const live=path.resolve(process.argv[2]),write=fs.writeFileSync;
  let lean;
  try {
    fs.writeFileSync=(file,text)=>{
      assert.equal(path.dirname(path.resolve(file)),live);
      if(path.basename(file)==='mod-ovlean.js')lean=text;
    };
    build(live);
  } finally {fs.writeFileSync=write;}
  assert(lean?.includes('wallet:write'));
  const ctx=await context({viewport:{width:1280,height:800}}), errors=[];
  await ctx.route(url+'/mod-ovlean.js*',r=>r.fulfill({contentType:'text/javascript',body:lean}));
  await ctx.addInitScript(()=>{for(const [k,v] of Object.entries({'yagobi.v6':'1','yagobi.v6.tour':'1','yagobi.whatsnew':'9.9.9','yagobi.v6.lcol2':'chat'}))localStorage.setItem(k,v);});
  async function open(q){
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(String(e)));
    await p.goto(url+'/'+q);
    await p.waitForFunction(()=>window.YG?.state?.data && YG.shop?.__x?.ensure());
    await p.evaluate(async()=>{window.x=YG.shop.__x;await YG.records.flush();});
    console.log('ready',q,await p.evaluate(()=>[x.career(),x.ov,!!YG.records.wallet,x.shop().earned,x.shop().spent]));
    return p;
  }
  const main=await open(''),side=await open('?overlay=1');
  assert.equal(await side.evaluate(()=>x.ov && !!YG.records.wallet),true);
  const read=()=>main.evaluate(async()=>{const s=JSON.parse(await YG.records.read(x.career(),true)).shop;return [s.earned,s.spent];});
  const start=await read();
  await side.evaluate(async()=>{
    await YG.records.read(x.career(),true);
    const post=BroadcastChannel.prototype.postMessage;
    await new Promise(resolve=>{
      BroadcastChannel.prototype.postMessage=function(msg){
        if(msg.op!=='set'||msg.k!==x.career())return post.call(this,msg);
        BroadcastChannel.prototype.postMessage=post;window.release=()=>post.call(this,msg);resolve();
      };
      x.shop().earned+=29;x.save();
    });
  });
  assert(await main.evaluate(async()=>{const ok=x.bridge.store(s=>{s.spent+=13;});await YG.records.flush();return ok;}));
  await side.evaluate(async()=>{x.shop().spent+=8;x.save();release();await YG.records.flush();});
  const end=await read();
  assert.deepEqual(end,[start[0]+29,start[1]+21]);
  await main.evaluate(async()=>{x.save();await YG.records.flush();});
  assert.deepEqual(await read(),end);assert.deepEqual(errors,[]);
  console.log('PASS main + overlay',start,end);
}).catch(e=>{console.error(e);process.exitCode=1;});
