'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {data,control,setup,ready,skins,widths,phases,height}=require('./r5_fixture.cjs');
const {list,enter}=require('./r5_rooms_test.cjs');
const {scan}=require('./r5_audit.cjs');
const [live,phaseArg,skinArg,widthArg]=process.argv.slice(2);
const dir=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'r5-tabs-'));
const accept=(xs,q)=>q&&q!=='all'?xs.filter(x=>String(x)===q):xs;
// Presentation controls only. No purchases, player actions, exports, external links or FM commands.
const groups={
  office:'o',matches:'yssw',rival:'rvtab','squad@list':'f','squad@xi':'m','squad@grow':'sgrf sgrspan',
  tactic:'tl3way','desk@check':'dkage dkfut',training:'trntab',stats:'c p',records:'sfarng',lab:'labtab labscope',
  scout:'sctab',nsp:'sp-page nstab','desk@ledger':'lgxf','trophy@room':'trcab','trophy@wiki':'wkt',
  'trophy@legend':'lgseg',diary:'dkind',fans:'fvtab',cards:'cdtab',deck:'dktab',ach:'achtab',shop:'do'
};
async function tabs({selector,attr,choice}){
  const root=()=>document.querySelector(selector);
  const lookup=()=>[...root().querySelectorAll('button[data-'+attr+']')].filter(b=>b.offsetWidth&&b.offsetHeight&&!b.disabled&&
    (attr!=='o'||b.dataset.o==='tab')&&(attr!=='do'||b.dataset.do==='go'&&b.matches('.ys2-navbtn')));
  const on=b=>b.matches('.active,.on,.sel,.selected,.is-on,[aria-selected=true],[aria-pressed=true],[aria-current=page]');
  const key=b=>attr==='o'?b.dataset.v:attr==='do'?b.dataset.val:b.getAttribute('data-'+attr);
  if(choice===undefined)return [...new Set(lookup().map(key))];
  const find=()=>lookup().find(b=>key(b)===choice),b=find();
  if(!b)return {state:'gone'};
  const text=b.innerText.trim().slice(0,35),state=()=>root().innerText;
  if(on(b))return {text,state:'selected'};
  const old=state();
  b.click();
  for(let i=0;i<3;i++){
    await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    if(i||!root().querySelector('.mod-wait,.ol-wait')){
      if((find()&&on(find()))||old!==state()&&!root().querySelector('.mod-wait,.ol-wait'))return {text,state:'changed'};
    }
    await new Promise(r=>setTimeout(r,110));
  }
  return {text,state:'quiet'};
}
async function main(){
  console.log('results',dir);
  const bad=[];
  for(const phase of accept(phases,phaseArg))await withCase(live,async({context,url,ctl})=>{
    ctl(control(phase));
    for(const skin of accept(skins,skinArg))for(const w of accept(widths,widthArg)){
      const ctx=await context({viewport:{width:w,height:height(w)},acceptDownloads:false}),p=await ctx.newPage();
      const out=[],errors=[],tag=[phase,skin,w].join('_');
      let key='';
      p.on('pageerror',e=>errors.push([key,e.message.slice(0,170)]));
      p.on('dialog',d=>d.dismiss());
      await require('./r5_assets.cjs').white(p,url,live,skin);
      await setup(p,skin);
      await p.goto(url+'/');await ready(p,skin);
      for(const r of await p.evaluate(list)){
        key=r.k;if(!groups[key])continue;
        const step=await p.evaluate(enter,r);
        assert.ok(step.ok,JSON.stringify({key,actual:step.actual,title:step.title}));
        const {selector}=step;
        for(const attr of groups[key].split(' ')){
          if(attr==='sctab')await p.waitForFunction(()=>document.querySelectorAll('#view-scout [data-sctab]').length>=13,null,{timeout:6500});
          const all=await p.evaluate(tabs,{selector,attr});
          if(attr!=='labscope'&&!(attr==='sp-page'&&phase==='mid'))assert.ok(all.length>0,tag+' '+key+' '+attr);
          if(attr==='sctab')assert.ok(all.length>=13);
          for(const choice of all){
            const row={key,room:r.room,phase,skin,w,attr,choice,scheduleTick:step.scheduleTick};
            Object.assign(row,await p.evaluate(tabs,{selector,attr,choice}));
            if(row.state==='gone'){
              await p.evaluate(enter,r);
              Object.assign(row,await p.evaluate(tabs,{selector,attr,choice}));
            }
            if(row.state!=='gone')row.metrics=await p.evaluate(scan,{selector,limit:3});
            out.push(row);
          }
        }
      }
      fs.writeFileSync(path.join(dir,tag+'.json'),JSON.stringify({out,errors}));
      console.log(tag,out.length,errors.length,out.filter(v=>['gone','quiet'].includes(v.state)).map(v=>v.attr+'='+v.choice).join(','));
      assert.ok(out.length>=({start:99,mid:98,end:101})[phase],tag+' '+out.length);
      bad.push(...errors,...out.filter(x=>x.state==='gone').map(x=>x.key));
      await ctx.close();
    }
  },{data:data(phase),timeout:1500000});
  assert.deepEqual(bad,[]);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
