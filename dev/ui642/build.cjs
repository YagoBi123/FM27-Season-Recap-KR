#!/usr/bin/env node
'use strict';
// Keep a readable master and compact only static arrays of string literals.
// Never transform executable code or decode JavaScript in the browser.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
function parser(){
  try{return require('acorn')} catch {
    const id='internal/deps/acorn/acorn/dist/acorn',source=process.binding('natives')[id];
    assert(source,'Need Acorn 8 or a Node runtime with bundled Acorn');
    const mod={exports:{}};
    vm.runInThisContext('(function(module,exports){'+source+'\n})')(mod,mod.exports);
    return mod.exports;
  }
}
const src=fs.readFileSync(path.join(__dirname,'mod-fclines.source.js'),'utf8').replace(/\r\n/g,'\n');
const acorn=parser(),parse=s=>acorn.parse(s,{ecmaVersion:'latest'});
const groups=[];
function walk(n){
  if(!n || typeof n!=='object')return;
  if(n.type==='ArrayExpression' && n.elements.length &&
     n.elements.every(x=>x?.type==='Literal' && typeof x.value==='string' && !x.value.includes('|'))){
    groups.push({start:n.start,end:n.end,lines:n.elements.map(x=>x.value)});
    return;
  }
  for(const v of Object.values(n))walk(v);
}
walk(parse(src));
const raw=groups.flatMap(g=>g.lines).join('|');
const alphabet=Array.from({length:94},(_,i)=>String.fromCharCode(33+i)).filter(k=>!raw.includes(k) && !'\\|"'.includes(k));
const freq=new Map();
for(const c of raw)if(/[가-힣ㄱ-ㅎ]/.test(c))freq.set(c,(freq.get(c)||0)+1);
const common=[...freq].sort((a,b)=>b[1]-a[1]).slice(0,alphabet.length).map(x=>x[0]);
const encode=new Map(common.map((syllable,i)=>[syllable,alphabet[i]]));
const decode=Object.fromEntries(common.map((syllable,i)=>[alphabet[i],syllable]));
let body='',pos=0;
for(const {start,end,lines} of groups){
  const compact=Array.from(lines.join('|'),c=>encode.get(c)||c).join('');
  const call='unpackLines('+JSON.stringify(compact)+')';
  assert.deepEqual(compact.replace(/[!-~]/g,c=>decode[c]||c).split('|'),lines);
  body+=src.slice(pos,start)+(Buffer.byteLength(call)<Buffer.byteLength(src.slice(start,end))?call:src.slice(start,end));
  pos=end;
}
body+=src.slice(pos);
const built='// GENERATED from dev/ui642/mod-fclines.source.js by dev/ui642/build.cjs\n'+
  '(function(){\n  const syllables='+JSON.stringify(decode)+';\n'+
  "  function unpackLines(s){return s.replace(/[!-~]/g,c=>syllables[c]||c).split('|');}\n"+body.trimEnd()+'\n})();\n';
parse(built);
function run(s){
  const w={YG:{}};
  vm.runInNewContext(s,{window:w},{timeout:3000});
  return w.YG.fcLines;
}
const a=run(src),b=run(built);
const same=(x,y)=>assert.equal(JSON.stringify(x),JSON.stringify(y));
same(a,b);
let calls=0;
for(const score of [[1,0],[0,0],[1,1],[0,1]])for(const home of [true,false]){
  const C={id:score.join('-')+home,club:'Club',snap:{us:score[0],ts:score[1],mh:home,min:78,men:[]}};
  for(const per of new Set(['jjin','crowd','live','newb','doom',...Object.keys(a._tone)])){
    for(const sit of new Set(['kick','idle','late','half','conc',...Object.keys(a._fan)])){
      same(a.pool(per,sit,C),b.pool(per,sit,C));calls++;
    }
  }
}
console.log('Static arrays',groups.length,'strings',groups.reduce((n,g)=>n+g.lines.length,0),'pools',calls);
console.log('Readable',Buffer.byteLength(src),'served',Buffer.byteLength(built),'bytes');
for(const dir of ['ai/SeasonRecapAI','basic/SeasonRecap']){
  const f=path.resolve(__dirname,'../..',dir,'live/mod-fclines.js');
  if(process.argv.includes('--check'))assert.equal(fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n'),built);
  else fs.writeFileSync(f,built);
}
