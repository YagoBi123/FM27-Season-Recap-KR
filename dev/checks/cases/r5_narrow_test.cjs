'use strict';
// node r5_narrow_test.cjs <live> <01 patch>
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {data,control,setup,ready,skins}=require('./r5_fixture.cjs');
const {list,enter}=require('./r5_rooms_test.cjs');
const {versions,skinCSS,intercept}=require('./r5_assets.cjs');
const [live,patch]=process.argv.slice(2);
const dir=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'r5-narrow-'));
const ver=versions(live,patch),phase='mid';
const targets={
  now:['lineup','.nx-card h3:has(.xi-form)'],
  'desk@alert':['contract','.dl .dc-row'],
  'squad@mins':['minutes','.mn-list .mn-row'],
  'squad@now':['squad','.g61-wide .g61-panel'],
  'trophy@legend':['legends','.lg-tbl .tbl-wrap'],
  market:['market','.xc-pick'],
  '@report@table':['table','.da-box.do-ranks'],
  '@report@players':['roster','.da-box.da-roster'],
  '@report@deep':['chapter','.ss-nav .ch'],
  'trophy@year':['year','.r2-pick'],
  'trophy@wiki':['wiki','.wk-two'],
  fans:['fans','.ch6-fan .fv-card']
};
async function run(){
  const result=[],errors=[];
  await withCase(live,async({context,url,ctl})=>{
    ctl(control(phase));
    for(const skin of skins)for(const mode of ['before','after']){
      const ctx=await context({viewport:{width:420,height:900}}),p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      const items=[['v6-base.css',ver.get('v6-base.css')[mode]]];
      if(skin==='claude-white')items.push(['v6-uiskin-claude-white.css',skinCSS(live,ver.get('skin.css')[mode])]);
      await intercept(p,url,items);
      await setup(p,skin);await p.addInitScript(()=>localStorage.setItem('yagobi.rc.look','now'));
      await p.goto(url+'/');await ready(p,skin);
      for(const r of await p.evaluate(list)){
        const key=r.k+(r.ch?'@'+r.ch:'');
        if(key==='now'&&skin==='pixel-town')continue;
        let [name,sel]=targets[key]||[];
        if(!name)continue;
        if(key==='now'&&skin==='claude-white'){name='white';sel='.wh-top';}
        const step=await p.evaluate(enter,r);assert.ok(step.ok,key);
        await p.waitForTimeout(260);
        const m=await p.evaluate(async({sel,name})=>{
          const el=document.querySelector(sel);
          if(!el)return {missing:sel};
          const rect=x=>x.getBoundingClientRect(),width=()=>document.documentElement.scrollWidth;
          const parent=el.closest('.card')||el;
          const target=name==='market'?el.closest('.xc'):name==='lineup'?el:parent;
          window.scrollTo({top:scrollY+rect(target).top-206,left:0,behavior:'instant'});
          if(name==='white')window.scrollTo({top:0,left:0,behavior:'instant'});
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const bounds=[...document.querySelectorAll(sel)].filter(x=>x.offsetHeight).map(x=>rect(x));
          const right=Math.round(Math.max(...bounds.map(b=>b.right)));
          const controls=name==='contract'?'.dc-row .player,.dc-row button':name==='minutes'?'.mn-row em':name==='white'?'.wh-s b,.wh-s .wh-cr':name==='lineup'?'.nx-card .xi-form':name==='market'?'.xc-pick button':'';
          const visible=controls?[...document.querySelectorAll(controls)].filter(x=>x.closest('.view.on')&&x.offsetHeight):[];
          const reason=name==='squad'?document.querySelector('#view-squad .rcare li>span'):null;
          return {reason:reason?.offsetWidth,width:width(),left:Math.round(rect(el).left),right,box:Math.round(rect(el).width),controls:visible.length,
            cut:visible.filter(x=>rect(x).left<0||rect(x).right>innerWidth+1||rect(x).width<1).length};
        },{sel,name});
        console.log(mode,skin,name,JSON.stringify(m));
        result.push({mode,skin,name,...m});
        if(skin==='claude-classic'||name==='white')await p.screenshot({path:path.join(dir,'01-'+name+'-'+mode+'.png'),animations:'disabled'});
      }
      await ctx.close();
    }
  },{data:data(phase),timeout:240000});
  fs.writeFileSync(path.join(dir,'r5-narrow.json'),JSON.stringify({result,errors}));
  assert.deepEqual(errors,[]);
  for(const row of result.filter(t=>t.mode==='after')){
    const before=result.find(x=>x.mode==='before'&&x.name===row.name&&x.skin===row.skin);
    assert.ok(!row.missing&&row.width<=420&&row.right<=421&&row.box>40&&row.controls>=before.controls&&!row.cut,JSON.stringify(row));
    if(row.name==='squad'&&row.reason!=null)assert.ok(row.reason>165,JSON.stringify(row));
    if(['white','contract','market','minutes','lineup'].includes(row.name))assert.ok(row.controls>0);
  }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
