// node dev/checks/cases/switch71.cjs
const {chromium}=require('playwright'),a=require('node:assert/strict'),mock=require('./struct-run.cjs');
async function run(b,ai){
 const p=await b.newPage({viewport:{width:1440,height:900},locale:'ko-KR'}),errors=[];
 p.setDefaultTimeout(11000);p.on('pageerror',e=>errors.push(e.message));
 try{
  await mock(p,ai,'dark');
  const c=await p.context().newCDPSession(p);
  const src=new Map();
  c.on('Debugger.scriptParsed',e=>src.set(e.scriptId,e.url.split('?')[0].split('/').pop()));
  await c.send('Debugger.enable');
  const snap=async()=>{
    await c.send('HeapProfiler.collectGarbage');
    const {usedSize}=await c.send('Runtime.getHeapUsage');
    const {nodes,jsEventListeners}=await c.send('Memory.getDOMCounters');
    const listeners=await Promise.all(['document','window'].map(async expression=>{
      const {result}=await c.send('Runtime.evaluate',{expression});
      const {listeners}=await c.send('DOMDebugger.getEventListeners',{objectId:result.objectId});
      const bySource={};
      for(const l of listeners.filter(l=>/^(click|keydown)$/.test(l.type))){
        const k=[src.get(l.scriptId)||l.scriptId,l.lineNumber,l.columnNumber,l.type,l.useCapture].join('/');
        bySource[k]=(bySource[k]||0)+1;
      }
      return bySource;
    }));
    return {heapMiB:+(usedSize/1048576).toFixed(2),nodes,jsEventListeners,listeners};
  };
  const cycle=async()=>{for(let i of [2,3,4,5,6,1]){
    await p.keyboard.press(String(i));
    await p.waitForFunction(k=>document.body.dataset.y5section===k,['today','match','team','season','rec','lounge'][i-1]);
    await p.waitForTimeout(160);
  }};
  await cycle();await cycle();await p.waitForTimeout(700);
  const warm=await snap();
  for(let j=0;j<Number(process.env.CYCLES||5);j++)await cycle();
  await p.waitForTimeout(700);
  const after=await snap();
  const counts=x=>x.listeners.map(o=>Object.values(o).reduce((s,n)=>s+n,0));
  after.listeners.forEach((o,i)=>{
    for(const [k,n] of Object.entries(o)){
      const first=warm.listeners[i][k];
      if(first==null)console.log('New listener',k,n);
      else a.ok(n<=first,'Duplicate listener '+k);
    }
  });
  warm.listeners=counts(warm);after.listeners=counts(after);
  console.log(ai?'AI':'Basic',JSON.stringify({warm,after}));
  a.equal(after.listeners.length,2);
  a.equal(await p.locator('#y5Rail').count(),1);
  a.equal(await p.locator('#y5Desk').count(),1);
  a.equal(await p.locator('#y5Match').count(),0);
  a.deepEqual(errors,[]);
 }finally{await p.context().close()}
}
(async()=>{const b=await chromium.launch({executablePath:process.env.YAGOBI_CHROME||undefined});
 try{for(const ai of [true,false])await run(b,ai)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
