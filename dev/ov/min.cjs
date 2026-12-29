#!/usr/bin/env node
'use strict';
// min-v1: names, spaces and line breaks are shortened in what players get, never in the repository. Run on the same COPY as
// slim.cjs, right after it (release.yml, gate.sh):
//   node dev/ov/min.cjs ai/SeasonRecapAI/live             rewrites every .js and .css there, and the scripts inside index.html
//   node dev/ov/min.cjs ai/SeasonRecapAI/live --dry       only reports the sizes
//   node dev/ov/min.cjs ai/SeasonRecapAI/live --where app.js 812 95
//        an error report says app.js:812:95 → the place in the repository's file. Check the reported version's tag out first.
// Needs esbuild, exactly VERSION: another version could write other lines, and --where would point at the wrong place.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const VERSION='0.28.2', LINE=400;   // lines stay short, so a line number alone already says where
// The overlay editions run these in the plugin's own script engine (OverlayFeed.cs), which splices mod-feedpart.js into
// mod-ovlean.js by name. They stay as slim.cjs left them wherever a folder has mod-feedpart.js.
const FEED=new Set(['mod-feedhost.js','mod-feedpart.js','mod-ovlean.js','mod-infm.js','mod-fjcard.js','mod-moment.js','mod-coown.js',
  'mod-bcast.js','mod-cupday.js','mod-relay.js','mod-cotone.js']);

function esbuild() {
  const e=require('esbuild');
  assert.equal(e.version,VERSION,'esbuild '+VERSION+' needed: npm i --no-save esbuild@'+VERSION);
  return e;
}
function one(file,src,map=false) {
  const js=file.endsWith('.js');
  // CSS: spaces only. Its rules are not rewritten, so what wins over what cannot change.
  return esbuild().transformSync(src,{loader:js?'js':'css',target:'chrome109',charset:'utf8',legalComments:'none',lineLimit:LINE,
    minifyWhitespace:true,minifySyntax:js,minifyIdentifiers:js,sourcemap:map?'external':false,sourcefile:file,logLevel:'silent'});
}
function page(src) {
  return src.replace(/<script>([\s\S]*?)<\/script>/g,(all,js)=>{ const out=one('index.html.js',js).code.trim(); return /<\/script/i.test(out)||out.length>=js.length?all:'<script>'+out+'</script>'; });
}
function skipped(dir) { return fs.existsSync(path.join(dir,'mod-feedpart.js'))?FEED:new Set(); }
function min(dir,dry=false) {
  let before=0,after=0; const skip=skipped(dir);
  for(const f of fs.readdirSync(dir).sort()){
    if(!/\.(js|css)$/.test(f)) continue;
    const file=path.join(dir,f), src=fs.readFileSync(file,'utf8'); let out=src;
    if(!skip.has(f)){
      try { out=one(f,src).code; } catch (e) { throw new Error(f+': '+e.message); }
      if(!out.trim()||Buffer.byteLength(out)>Buffer.byteLength(src)) out=src;   // an empty module, or nothing to gain
    }
    before+=Buffer.byteLength(src); after+=Buffer.byteLength(out);
    if(!dry&&out!==src) fs.writeFileSync(file,out);
  }
  const ix=path.join(dir,'index.html');   // the scripts written inside the page are read at every start, by every window
  if(fs.existsSync(ix)){
    const src=fs.readFileSync(ix,'utf8'), out=page(src);
    before+=Buffer.byteLength(src); after+=Buffer.byteLength(out);
    if(!dry&&out!==src) fs.writeFileSync(ix,out);
  }
  console.log(dir,Math.round(before/1024)+' KB →',Math.round(after/1024)+' KB');
}

// Source map lookup: the last mapping at or before line:col (both from 1, as an error report writes them).
const B64='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function numbers(s) {
  const out=[]; let v=0,shift=0;
  for(const c of s){ const d=B64.indexOf(c); v+=(d&31)*2**shift; if(d&32) shift+=5; else { out.push(v%2?-(v-1)/2:v/2); v=shift=0; } }
  return out;
}
function where(dir,file,line,col=1) {
  if(skipped(dir).has(file)) return {line,col,text:''};
  const src=fs.readFileSync(path.join(dir,file),'utf8').replace(/\r\n/g,'\n'), rows=JSON.parse(one(file,src,true).map).mappings.split(';');
  let sl=0,sc=0,best=null;
  for(let i=0;i<Math.min(rows.length,line);i++){
    let gc=0;
    for(const seg of rows[i].split(',')){
      if(!seg) continue;
      const n=numbers(seg); gc+=n[0]; if(n.length<4) continue;
      sl+=n[2]; sc+=n[3];
      if(i===line-1&&gc<=col-1||!best&&i===line-1) best={line:sl+1,col:sc+1};
    }
  }
  return best&&{...best,text:src.split('\n')[best.line-1].trim().slice(0,160)};
}
module.exports={min,one,page,where,FEED};
if(require.main===module){
  const [dir='ai/SeasonRecapAI/live',...rest]=process.argv.slice(2), w=rest.indexOf('--where');
  if(w<0) min(dir,rest.includes('--dry'));
  else { const [f,l,c]=rest.slice(w+1), p=where(dir,f,+l,+(c||1)); console.log(p?f+':'+p.line+':'+p.col+'  '+p.text:'not found'); }
}
