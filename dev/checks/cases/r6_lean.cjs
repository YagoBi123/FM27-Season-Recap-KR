'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// Collect the lean bundles in memory. The generator's committed files are never replaced.
function lean(live,map){
  const save=fs.writeFileSync, read=fs.readFileSync, built=new Map(),gen=require('../../ov/build.cjs');
  try {
    fs.readFileSync=function(f,...args){
      const k=path.basename(f);
      return path.dirname(f)===live&&map.has(k)?map.get(k):read.call(this,f,...args);
    };
    fs.writeFileSync=(f,s)=>{assert.equal(path.dirname(f),live);built.set(path.basename(f),s);};
    gen.build(live);
  } finally {fs.readFileSync=read;fs.writeFileSync=save;}
  assert(built.has('mod-minilean.js')&&built.has('mod-ovlean.js'));
  for(const [k,s] of built)if(k.endsWith('.js')||k==='v6-ovlean.css')map.set(k,s);
}
module.exports=lean;
