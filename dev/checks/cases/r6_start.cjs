'use strict';
// node dev/checks/cases/r6_start.cjs <edition/live> <patches directory>
// Reverse the delivered JS hunks in memory, including files changed twice.
// The browser always runs the real app. Only loopback JS responses differ.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'),{setup}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]), patches=process.argv[3];
const prefix=path.relative(path.resolve(live,'../../..'),live).split(path.sep).join('/')+'/';
const old=new Map(),after=new Map();
for(const f of fs.readdirSync(patches).filter(n=>/^0[123]-.+\.patch$/.test(n)).sort().reverse()){
  for(const part of fs.readFileSync(path.join(patches,f),'utf8').replace(/\r/g,'').split(/^diff --git /m).slice(1)){
    const key=part.split('\n',1)[0].split(' b/')[1];
    if(!key.startsWith(prefix)||!key.endsWith('.js'))continue;
    const name=key.slice(prefix.length);assert.equal(path.basename(name),name);
    if(!after.has(name))after.set(name,fs.readFileSync(path.join(live,name),'utf8').replace(/\r/g,''));
    const lines=(old.get(name)||after.get(name)).split('\n');
    for(const h of part.split(/^@@ /m).slice(1).reverse()){
      const [head,...body]=h.split('\n'),m=/ \+(\d+)(?:,(\d+))? @@/.exec(head);
      const at=+m[1]-(m[2]==='0'?0:1), get=sign=>body.filter(x=>x.startsWith(sign)||x.startsWith(' ')).map(x=>x.slice(1));
      const now=get('+');
      assert.deepEqual(lines.slice(at,at+now.length),now,name);
      lines.splice(at,now.length,...get('-'));
    }
    old.set(name,lines.join('\n'));
  }
}
assert(old.has('app.js')&&old.has('mod-fanchat.js')&&old.has('mod-sidewin.js'));
const lean=require('./r6_lean.cjs');
lean(live,old);lean(live,after);
for(const k of ['mod-minilean.js','mod-ovlean.js'])console.log('generated delta',k,Buffer.byteLength(after.get(k))-Buffer.byteLength(old.get(k)));
withCase(live,async({context,ctl,url})=>{
  for(const mode of ['idle','live'])for(const q of ['/','/?mini=1','/?mini=1&side=1']){
    const runs=[];
    for(const [version,files] of [['before',old],['after',after]]){
      // speed is seconds per game minute. Hold 22 minutes for a like-for-like comparison.
      ctl({mode,t0:Date.now()/1000,start:22,speed:1e9});
      const ctx=await context({viewport:{width:q==='/'?1280:420,height:820}}),p=await ctx.newPage(),errors=[];
      await setup(p,'claude-classic');
      p.on('pageerror',e=>errors.push(e.message));
      await p.route(url+'/**',r=>{
        const k=new URL(r.request().url()).pathname.slice(1);
        return files.has(k)?r.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:files.get(k)}):r.fallback();
      });
      const names=new Set();
      p.on('request',r=>{const k=new URL(r.url()).pathname.slice(1);if(k.endsWith('.js'))names.add(k);});
      await p.goto(url+q);
      await p.waitForFunction(()=>!!window.YG?.state?.data?.club,null,{timeout:20000});
      // Let the scheduled home modules finish before comparing the two sets.
      await p.waitForTimeout(8200);
      assert.deepEqual(errors,[]);assert(names.has(q==='/'?'app.js':'mod-minilean.js'));
      if(q.endsWith('side=1'))assert(names.has('mod-sidewin.js'));
      const changed=[...names].filter(k=>old.has(k)).sort();
      console.log(mode,q,version,names.size,changed.join(','));
      runs.push([...names].sort());
      await ctx.close();
    }
    assert.deepEqual(runs[1],runs[0]);
    for(const key of runs[1])if(old.has(key)){
      const n=Buffer.byteLength(after.get(key))-Buffer.byteLength(old.get(key));
      console.log(key,n);assert(n<=0,key+' grew '+n);
    }
  }
  console.log('PASS main, mini, side, idle and live');
},{timeout:240000}).catch(e=>{console.error(e);process.exitCode=1;});
