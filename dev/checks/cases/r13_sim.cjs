const fs=require('node:fs'),assert=require('node:assert/strict'),{performance}=require('node:perf_hooks');
// Supply the prior live directory or app.js as the second argument.
const path=require('node:path');
function kernel(file) {
 const f=fs.statSync(file).isDirectory()?path.join(file,'app.js'):file;
 const text=fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');
 return ['strengths','poissonTable','simulate','zoneCuts'].map(name=>{
   const start=text.indexOf('  function '+name+'(');
   const end=name==='poissonTable'?text.indexOf('\n',start):text.indexOf('\n  }',start)+4;
   assert(start>=0 && end>start,name);
   return text.slice(start,end);
 }).join('\n');
}
const a=kernel(process.argv[3]), b=kernel(process.argv[2]);
function compile(code) {
  const fake=Object.create(Math);
  const f=Function('Math',code+'\nreturn simulate;')(fake);
  return (d,n,same=false)=>{
    let calls=0,r=123;
    fake.random=()=>{calls++; r=(Math.imul(r,1664525)+1013904223)>>>0; return same ? .25 : r/4294967296;};
    const start=performance.now();
    const value=f(d,n);
    return {ms:performance.now()-start,value,calls};
  };
}
const old=compile(a),cur=compile(b);
function fixture(n,played,remain,variant) {
 const table=Array.from({length:n},(_,i)=>{
    const j=variant==='tie'?0:i;
    return {team:'구단 '+i,pos:i+1,mine:i===3,logo:10+i,
      played:played-(variant==='uneven'&&i%4?1:0),
      gf:played+(j*17%12),ga:Math.max(0,played-(j*13%9)),
      points:variant==='float'?3.14*j:j*17%Math.max(1,played*3),gd:(j*7%19)-4,
      zone:i===0?'champion':i<3?'up':i<n-2?'':'down'};
 });
 if(variant==='missing')delete table[2].gd;
 if(variant==='text')table[2].points='1';
 const d={table,status:{remaining:remain},division:n===12?'K리그1':'가상 리그'};
 if(variant==='chart'){d.chart=Array(19).fill(0);delete d.status;}
 return d;
}
let pass=0;
function pair(d,n,same=false,reverse=false){
 const input=JSON.stringify(d);
 const x=reverse?cur(d,n,same):old(d,n,same);
 const y=reverse?old(d,n,same):cur(d,n,same);
 assert.deepStrictEqual(x.value,y.value);assert.equal(x.calls,y.calls);
 assert.equal(JSON.stringify(d),input);
 pass++;
 return reverse?[y.ms,x.ms]:[x.ms,y.ms];
}
for(const args of [[3,2,1],[20,0,38],[20,38,0],[20,35,3,'uneven'],[4,3,3,'missing'],[6,6,4,'text'],[8,11,3,'float'],[16,13,0,'chart'],[12,30,3],[12,33,5],[12,37,1,'tie'],[20,25,2,'tie'],[20,10,28,'uneven'],[24,11,1]]){
 const d=fixture(...args);
 for(const r of [1,2,17,181])pair(d,r,args[3]==='tie');
}
pair(fixture(16,8,22),3000);
pair(fixture(12,33,5),10000);
const detail=[];
for(const args of [[20,3,35],[20,18,20],[20,36,2],[24,5,41]]){
 const d=fixture(...args),samples=[];
 for(let k=0;k<3;k++)samples.push(pair(d,10000,false,k%2===1));
 detail.push([args,samples.map(ms=>ms.map(v=>+v.toFixed(2)))]);
}
console.log('Exact output, input and tie RNG count',pass,'pairs; timings in ms [before,after]',JSON.stringify(detail));
