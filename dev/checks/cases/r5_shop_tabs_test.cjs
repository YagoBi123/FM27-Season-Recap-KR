'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {data,control,setup,ready,skins,widths,phases,height}=require('./r5_fixture.cjs');
const {white}=require('./r5_assets.cjs');
const {enter}=require('./r5_rooms_test.cjs');
const {scan}=require('./r5_audit.cjs');
const [live,phaseArg]=process.argv.slice(2);
const dir=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'r5-shop-'));
const tabs=fs.readFileSync(path.join(live,'mod-shop2.js'),'utf8').split('const TABS={')[1].split('};')[0];
const groups=Object.fromEntries([...tabs.matchAll(/(room|sets|mine):(.+)/g)].map(m=>[m[1],[...m[2].matchAll(/\['(\w+)',/g)].map(x=>x[1])]));
async function view({op,id}){
  const item=()=>document.querySelector('#ys2 button[data-do="'+op+'"][data-val="'+id+'"]');
  const b=item();if(!b)throw Error('missing '+op+' '+id);
  const name=b.querySelector('span')?.textContent||b.innerText;
  const on=()=>item()?.matches('[aria-pressed=true],[aria-current=page]');
  const was=on();
  if(!was)b.click();
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  return {name,was,active:on(),shown:!!item()?.offsetWidth};
}
async function main(){
  assert.equal(Object.keys(groups).length,3);
  assert.ok(groups.room.length>10&&groups.sets.length>=8&&groups.mine.length>=6);
  for(const phase of phaseArg?[phaseArg]:phases)await withCase(live,async({context,url,ctl})=>{
    ctl(control(phase));
    for(const skin of skins)for(const w of widths){
      const ctx=await context({viewport:{width:w,height:height(w)},acceptDownloads:false}),p=await ctx.newPage();
      const out=[],errors=[],tag=[phase,skin,w].join('_');
      p.on('pageerror',e=>errors.push(e.message.slice(0,170)));
      p.on('dialog',d=>d.dismiss());
      await white(p,url,live,skin);await setup(p,skin);await p.goto(url+'/');await ready(p,skin);
      assert.ok((await p.evaluate(enter,{k:'shop',room:'play'})).ok);
      for(const [group,ids] of Object.entries(groups)){
        await p.evaluate(view,{op:'go',id:group});
        for(const id of ids){
          const state=await p.evaluate(view,{op:'tab',id});
          const metrics=await p.evaluate(scan,{selector:'#ys2',limit:2});
          out.push({group,id,skin,w,phase,...state,metrics});
        }
      }
      fs.writeFileSync(path.join(dir,tag+'.json'),JSON.stringify({out,errors}));
      console.log(tag,out.length,errors.length,out.filter(t=>!t.active||!t.shown).map(t=>t.id));
      assert.deepEqual(errors,[]);
      assert.deepEqual(out.filter(t=>!t.active).map(t=>t.id),[]);
      await ctx.close();
    }
  },{data:data(phase),timeout:800000});
}
main().catch(e=>{console.error(e);process.exitCode=1;});
