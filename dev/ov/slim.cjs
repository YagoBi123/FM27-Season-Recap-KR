#!/usr/bin/env node
'use strict';
// slim-v1: comments and indentation stay in the repository, not in what players get. Run on a COPY (the release
// machine's checkout, a hot folder, a core build), after `build.cjs --check` and before zipping or compiling:
//   node dev/ov/slim.cjs ai/SeasonRecapAI/live            rewrites every .js and .css there
//   node dev/ov/slim.cjs ai/SeasonRecapAI/live --dry      only reports the sizes
// JS: strip() compares every token before and after, so the code is the same or this stops. Line breaks are kept,
// so an error's line number is still the one in the source. CSS: only comments and indentation go.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {strip}=require('./build.cjs');

// Strings and url(...) are copied as they are. A comment is dropped only next to white space or punctuation:
// a/**/.b would otherwise become another selector.
function slimCss(s) {
  let out='';
  for(const m of s.matchAll(/"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|url\(\s*[^"')\s][^)]*\)|\/\*[\s\S]*?\*\/|\n[ \t]+|[\s\S]/g)){
    const t=m[0];
    if(t.startsWith('/*')){
      const next=s[m.index+t.length]||'';
      if(/^$|[\s;{},]$/.test(out)||/^$|[\s;{},]/.test(next)) continue;
    }
    out+=/^\n[ \t]+$/.test(t)?'\n':t;
  }
  return out;
}
function slim(dir,dry=false) {
  let before=0,after=0;
  for(const f of fs.readdirSync(dir).sort()){
    if(!/\.(js|css)$/.test(f)) continue;
    const file=path.join(dir,f), src=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
    let out;
    try { out=f.endsWith('.js')?strip(src,true):slimCss(src); } catch (e) { throw new Error(f+': '+e.message); }
    // a file that is only a comment (an empty module) stays as it is
    if(!out.trim()) out=src;
    assert(out.length<=src.length+1,f+' grew');
    before+=fs.statSync(file).size; after+=Buffer.byteLength(out);
    if(!dry) fs.writeFileSync(file,out);
  }
  console.log(dir,Math.round(before/1024)+' KB →',Math.round(after/1024)+' KB');
}
module.exports={slim,slimCss};
if(require.main===module) slim(process.argv[2]||'ai/SeasonRecapAI/live',process.argv.includes('--dry'));
