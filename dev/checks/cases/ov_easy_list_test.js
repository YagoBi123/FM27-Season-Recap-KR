const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');const dir=process.argv[2];
(async()=>{const b=await chromium.launch();const ctx=await b.newContext();await ctx.route('http://c.test/**',r=>r.request().url().includes('/api')?r.fulfill({json:{ok:true,cfg:{on:true,pieces:{}}}}):r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}));
const p=await ctx.newPage(),q=await ctx.newPage();await p.goto('http://c.test/?overlay=1&ck=1');await q.goto('http://c.test/');
await p.evaluate(()=>{window.YG={mods:{},state:{},loadJson:(k,d)=>JSON.parse(localStorage.getItem(k)||'null')||d,ovck:{is:()=>true,cur:()=>'',rows:['on'],count:()=>1,prev:()=>null,opt(){},set(){}},ovRedraw:()=>{window.n=(window.n||0)+1}}});
await p.addScriptTag({content:fs.readFileSync(dir+'/mod-ovck.js','utf8')});
const open=()=>p.evaluate(()=>YG.mods.ovck.core.S.open);
const show=async()=>{await q.evaluate(()=>localStorage.setItem('yagobi.ovckask',JSON.stringify({at:Date.now(),quick:true})));await p.waitForTimeout(60);assert.equal(await open(),true)};
const mark=async t=>{await q.evaluate(t=>localStorage.setItem('yagobi.arrange',String(Date.now()+t)),t);await p.waitForTimeout(60)};
await show();await mark(0);assert.equal(await open(),false,'closes');
await show();await mark(60000);assert.equal(await open(),true,'a renewed mark leaves it');
console.log('PASS list closes');await b.close()})().catch(e=>{console.error(e);process.exit(1)})
