// Run from the repository root with a live directory. Build only in memory.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),build=require('../../ov/build.cjs');
const source=fs.readFileSync(path.join(live,'app.js'),'utf8').replace(/\r\n/g,'\n');
const render=code=>build.block(code).find(n=>n.id?.name==='v6SideCards' && n.type==='FunctionDeclaration').body;
const b=render(source);
assert.match(source.slice(b.start,b.end),/document.querySelector\('aside\.side'\)/);
const css=fs.readFileSync(path.join(live,'app.css'),'utf8');
assert.match(css,/body\.mini aside\.side\s*\{\s*display:\s*none/);
assert.match(css,/html\.overlay body > \*:not\(#ovRoot\)\s*\{\s*display:\s*none/);
function generate(s) {
 const files=new Map([['app.js',s]]);
 require('./r6_lean.cjs')(live,files);
 return ['mod-ovlean.js','mod-minilean.js'].map(name=>{
   const code=files.get(name), f=render(code);
   assert.match(code,/function overlayTick\(/);
   if(name.includes('mini'))assert.match(code,/function renderMini\(/);
   return code.slice(f.start,f.end);
 });
}
const lite=generate(source);
assert.deepEqual(lite,['{}','{}']);
// Simulate a future change: only the exact reviewed body is safe to omit.
const changed=generate(source.slice(0,b.start+1)+'\n    void 0;'+source.slice(b.start+1));
for(const f of changed)assert(f.includes('v6sidec') && f.includes('aside.side'));
console.log('PASS main-only sidebar omitted in both lean hosts, changed body preserved');
