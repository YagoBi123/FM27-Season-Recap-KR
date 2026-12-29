const {withCase,fixture,club,comp}=require('./r2_mock.cjs');
const live=process.argv[2], base=fixture(), dates=['2027-10-19','2027-10-13','2027-10-09','2027-10-02','2027-09-25','2027-09-18','2027-09-11','2027-09-04'];
base.recent=dates.map((date,i)=>({date,comp,opp:base.table[i%7+1].team,home:i%2===0,league:true,gf:2,ga:i%3,res:i%3===2?'D':'W'}));
base.squad=base.squad.concat(base.squad.map((p,i)=>({...p,id:p.id+35,number:p.number+22,name:'박'+p.name.slice(1)})));
base.next[0].date='2027-10-23';
const {before}=require('./r4_base.cjs');
const assert=require('node:assert/strict');
module.exports={base,summary};
function summary(v){
 const a=[...v].sort((x,y)=>x-y),n=a.length;
 return [(a[(n-1)>>1]+a[n>>1])/2,a[Math.ceil(.95*n)-1],a[n-1]].map(x=>+x.toFixed(3));
}
if(require.main===module)withCase(live,async({context,url})=>{
for(const phase of (process.argv[3]||'before,after').split(',')){
 console.log('phase',phase);
 const ctx=await context({viewport:{width:1920,height:1080}}),page=await ctx.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 if(phase==='before')await before(page,live);
 await page.addInitScript(()=>{let r=141; Math.random=()=>((r=r*16807%2147483647)/2147483647);});
 await page.addInitScript(()=>{localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.whatsnew','9.9.9');});
 await page.goto(url+'/');await page.waitForFunction(()=>window.YG?.state?.data?.recent?.length);
 await page.waitForTimeout(1800);
 console.log("actual",await page.evaluate(()=>[YG.state.data.squad.length,YG.state.data.recent.length]));
 const load=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\.js\b/.test(r.name)).map(r=>[r.name.split('/').pop().split('?')[0],r.decodedBodySize]));
 console.log('startup JS',load.length,load.reduce((n,x)=>n+x[1],0),load.map(r=>r[0]).sort().join(','));
 const keys=['squad','market','game','story','matches','cards','now'];
 for (const key of keys){await page.evaluate(k=>YG.showView(k),key);await page.waitForTimeout(950);}
 const res=await page.evaluate(keys=>{
   const ans={};for(const k of keys)ans[k]={ms:[],nodes:0};
   return (async()=>{for(let i=0;i<12;i++)for(const k of keys){
     await new Promise(requestAnimationFrame);
     const x=ans[k]; YG.state.dirty[k]=true;
     const t=performance.now(); YG.showView(k);
     const v=document.getElementById('view-'+k);if(!v||YG.state.view!==k)continue;
     const h=v.offsetHeight;
     x.ms.push(+(performance.now()-t).toFixed(2));x.height=h;x.nodes=v.querySelectorAll('*').length;x.text=v.innerText.slice(0,42);
   }return ans;})();
 },keys);
 console.log('raw',phase,JSON.stringify(Object.fromEntries(keys.map(k=>[k,res[k].ms]))));
 for(const [k,r] of Object.entries(res)){r.ms.sort((a,b)=>a-b);console.log(k,r.ms.length,(r.ms[5]+r.ms[6])/2,r.ms[11],r.nodes,r.height,r.text?.replaceAll('\n',' '));}
 console.log('tabs',await page.locator('#view-now [data-mdtab]').allTextContents());
 assert.equal(res.now.ms.length,12);assert.deepEqual(errors,[]);
 await ctx.close();
}
},{data:base,timeout:150000}).catch(e=>{console.error(e);process.exitCode=1;});
