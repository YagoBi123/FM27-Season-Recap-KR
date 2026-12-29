'use strict';
// node dev/ov/min_test.cjs   (needs acorn@8 and the esbuild named in min.cjs)
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), assert=require('node:assert/strict');
const {one,min,where,FEED}=require('./min.cjs'), {slim}=require('./slim.cjs');
const R=path.join(__dirname,'../..');
// every script the plugin's engine asks for by name has to be in the list of files left alone
const asked=fs.readFileSync(path.join(R,'basic/SeasonRecap/src/SeasonReview/OverlayFeed.cs'),'utf8').match(/"[\w-]+\.js"/g).map(x=>x.slice(1,-1));
for(const f of asked) assert(FEED.has(f),f+' runs in the plugin: add it to FEED in min.cjs');
for(const live of ['ai/SeasonRecapAI/live','basic/SeasonRecap/live']){
  const src=path.join(R,live), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'ygmin-')); fs.cpSync(src,tmp,{recursive:true});
  slim(tmp); const slimmed=f=>fs.readFileSync(path.join(tmp,f),'utf8'), feed=fs.existsSync(path.join(src,'mod-feedpart.js'));
  const kept=[...FEED].filter(f=>fs.existsSync(path.join(tmp,f))).map(f=>[f,slimmed(f)]);
  const slimmedPage=slimmed('index.html').length; min(tmp);
  // the plugin's script engine finds its files as slim.cjs left them
  if(feed) for(const [f,t] of kept) assert.equal(slimmed(f),t,f+' must not change');
  // --where is worked out from the repository's file, so that must give the very lines that were shipped
  for(const f of ['app.js','mod-prs.js','mod-minilean.js']) assert.equal(one(f,fs.readFileSync(path.join(src,f),'utf8').replace(/\r\n/g,'\n')).code,slimmed(f),f+': --where would point elsewhere');
  const out=slimmed('app.js').split('\n'), at=out.findIndex(l=>l.includes('/api/log'));   // a short text: a long one can be broken over two lines
  assert.match(where(src,'app.js',at+1,out[at].indexOf('/api/log')+1).text,/\/api\/log/);
  // the page keeps everything but its scripts' spelling: same tags, same entry files
  const a=fs.readFileSync(path.join(src,'index.html'),'utf8'), b=slimmed('index.html'), bare=t=>t.replace(/<!--[\s\S]*?-->/g,'').replace(/<script>[\s\S]*?<\/script>/g,'<script></script>').replace(/\s+/g,' ');
  assert.equal(bare(b),bare(a)); for(const f of ['/app.js','/mod-ovlean.js','/mod-minilean.js','/v6-ovlean.css','__ygEntry']) assert(b.includes(f),'index.html lost '+f);
  for(const m of b.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Function(m[1]);
  assert(b.length<slimmedPage,'index.html did not get smaller');
  fs.rmSync(tmp,{recursive:true}); console.log('ok',live);
}
