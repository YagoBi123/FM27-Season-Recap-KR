// Use the two original live paths with "before", then the patched paths with "after".
// ROUND2_SHOTS sets the output folder. Each page uses a fresh Bradford browser context.
'use strict';
const run=require('./yb_cup.cjs'), setup=require('./round2_test.js');
const fs=require('node:fs'),path=require('node:path');
const edition=path.basename(path.dirname(process.argv[2]))==='SeasonRecapAI'?'ai':'basic';
const before=process.argv[4]==='before', width=Number(process.argv[5])||1280;
const out=process.env.ROUND2_SHOTS;
// Render a second pass with transparent text. Compare each visible text run
// with its actual background, including the fabric and ticket gradients.
async function contrast(page) {
  const png = await page.screenshot({style:'#r2-stage *{-webkit-text-fill-color:transparent!important;text-shadow:none!important;-webkit-text-stroke-color:transparent!important}'});
  return page.evaluate(async src => {
    const img = new Image();
    img.src = 'data:image/png;base64,'+src; await img.decode();
    const node = document.createElement('canvas');
    node.width=img.width; node.height=img.height;
    const g = node.getContext('2d',{willReadFrequently:true});
    g.drawImage(img,0,0);
    const lum = rgb => rgb.slice(0,3).reduce((v,c,i)=>{
      const s=c/255;
      return v+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
    },0);
    const px = (x,y) => Array.from(g.getImageData(Math.round(x),Math.round(y),1,1).data);
    let min = 22, example = '', count = 0;
    const walk = document.createTreeWalker(document.getElementById('r2-stage'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const t = walk.currentNode, p = t.parentElement;
      if (!t.data.trim() || p.closest('svg,option')) continue;
      const range = document.createRange(); range.selectNodeContents(t);
      const c = getComputedStyle(p);
      g.fillStyle = c.color; g.fillRect(0,0,1,1);
      const fg = lum(px(0,0));
      for (const r of range.getClientRects()) {
        if (r.width < 1 || r.height < 1) continue;
        for (const f of [.15,.5,.85]) {
          const x = r.left + r.width*f, y = r.top + r.height*.48;
          if (document.elementFromPoint(x,y) !== p) continue;
          const bg = lum(px(x,y)), ratio = (Math.max(bg,fg)+.05)/(Math.min(bg,fg)+.05);
          ++count;
          if (ratio < min) { min = ratio; example = t.data.trim().slice(0,22); }
        }
      }
    }
    return {contrast:+min.toFixed(3),example,count};
  },png.toString('base64'));
}



run(async function screens(p,a){
  await p.setViewportSize({width,height:width*9/16});
  const shot=async(name,details=false)=>{
    await p.mouse.move(4,8);
    await p.locator('#toasts .toast button[aria-label="닫기"]').evaluateAll(buttons=>buttons.forEach(b=>b.click()));
    await p.waitForTimeout(280);
    await p.evaluate(()=>document.fonts.ready.then(()=>{}));
    if (details) {
      const layout=await p.evaluate(()=>{
        const el=document.querySelector('#r2-stage'), body=document.querySelector('#r2-body');
        const text=[...el.querySelectorAll('*')].filter(n=>n.getClientRects().length && [...n.childNodes].some(t=>t.nodeType===3 && t.textContent.trim()));
        const clipped=text.filter(n=>n.clientWidth && n.scrollWidth>n.clientWidth+2 && !['OPTION','SELECT'].includes(n.tagName)).map(n=>[n.className,n.textContent.slice(0,22)]);
        const boxes=[...el.querySelectorAll('.r2-panel,.r2w-card,.r2w-men button,.pz-shape,.pz-note,.r2-btn,.r2c-player,.rj-player,.r2-tabs button,.r2-check button,.r2w-metrics button,.pz-mode button,.r2c-switch button,.r2-close')];
        const ratios=boxes.map(n=>n.getBoundingClientRect()).filter(r=>r.width && r.height).map(r=>r.width/r.height);
        return {font:Math.min(...text.map(n=>parseFloat(getComputedStyle(n).fontSize))),clipped,
          width:body.scrollWidth-body.clientWidth,height:body.scrollHeight-body.clientHeight,
          min:Math.min(...ratios),max:Math.max(...ratios),count:ratios.length,
          bad:boxes.filter(n=>{const r=n.getBoundingClientRect();return r.width && r.height && (r.width/r.height>4 || r.width/r.height<.5);}).map(n=>n.className||n.textContent)};
      });
      const colors=await contrast(p);
      console.log(name,JSON.stringify(layout),JSON.stringify(colors));
      a.ok(colors.count>0 && colors.contrast>=4.5);
      a.equal(layout.height,0);
      a.deepEqual(layout.clipped,[]);
      a.ok(layout.width<=1 && layout.font>=11 && layout.count>0);
      a.ok(layout.min>=.5 && layout.max<=4);
    }
    if(out) {
      const dir=path.join(out,edition,''+width);
      fs.mkdirSync(dir,{recursive:true});
      await p.screenshot({path:path.join(dir,(before?'before-':'after-')+name+'.png'),animations:'disabled'});
    }
  };
  const judge=require('./r2judge.cjs'), puzzle=require('./r2puzzle.cjs');
  const go=id=>p.evaluate(id=>YG.showView(id),id);
  const open=async(id,v={})=>{
    a.ok(await p.evaluate(([id,v])=>YG.mods.round2.open(id,v),[id,v]),id);
    await p.locator('#r2-stage[data-page="'+id+'"]').waitFor();
  };
  const click=async(...keys)=>{for(const key of keys)await p.click('[data-rj="'+key+'"]');};
  await judge.seed(p);
  await puzzle.seed(p);
  await go('cards');
  await p.waitForTimeout(3000);
  if(!before) await p.waitForSelector('[data-r2-door=cards] [data-r2open=eye]');
  await shot('01-album');
  await go('matches');
  await p.waitForTimeout(600);
  if(!before) await p.waitForSelector('#y5Match [data-r2summary]');
  await shot('02-matches');
  if(before) return;
  await setup(p);
  await go('cards');
  await open('eye');
  await click('mark-0','mark-1');
  await shot('04-11-eye',true);
  await click('mark-2','reveal');
  await shot('11-11-reveal',true);
  await open('youth');
  for(const i of [1,2])await p.locator('[data-pz-slot]').nth(i).click();
  await shot('06-21-youth',true);
  await open('vote');
  await click('pick-1','pick-8','pick-10','start','add-2','add-2');
  await shot('07-25-vote',true);
  await open('fax');
  await p.click('[data-pz-mode=extra]');
  await shot('08-16-fax',true);
  await open('duel');
  await click('pick-0','pick-8','pick-5','pick-2');
  await shot('10-13-duel',true);
  const buy=async id=>{
    await p.click('[data-r2buy='+id+']');
    await p.waitForFunction(id=>YG.ybx_.shop().x3?.r2?.[id]===1,id);
  };
  const slots=async(...seq)=>{for(const i of seq) await p.locator('[data-pz-slot]').nth(i).click();};
  await open('fax');
  await p.click('[data-pz-mode=extra]');
  await buy('fax');
  await slots(0,1,1,2);
  await p.click('[data-pz-action=check]');
  await shot('15-16-solved',true);
  await open('youth');
  await buy('youth');
  await slots(1,2);
  await shot('16-21-loop',true);
  await open('vote');
  await buy('vote');
  await click('pick-0','pick-1','pick-2','jury','add-2','add-2','add-1','cast','add-0','add-0','add-0','cast');
  await shot('17-25-jury',true);
  await open('duel');
  await buy('duel');
  await click('long',...Array.from({length:12},(_,i)=>'pick-'+i),'start');
  for(let i=0;i<3;i++)await click('play-'+(i*2),'play-'+(i*2+1),'next');
  await shot('18-13-six',true);
  await require('./r2cup.cjs').seed(p);
  await p.waitForTimeout(60);
  await open('cup');
  await shot('09-27-cup',true);
  await p.click('[data-r2side=back]');
  await shot('12-27-rest',true);
  for(const id of ['relay','half']){
    const v=await require('./r2watch.cjs').seed(p,id);
    await open(id,v);
    await shot(id==='relay'?'03-03-relay':'05-09-half',true);
    await p.click('[data-r2w-action='+id+']');
    await p.evaluate(id=>{
      const d=YG.state.data,m=d.liveMatch.match;
      Object.assign(m,{time:'62:14',period:'SecondHalf',menPeriod:'SecondHalf',playing:'True',hs:'1',as:'1'});
      if(id==='relay') {
        const sub=d.squad.find(x=>x.id===1021);
        m.hMen[8].gone=true;
        m.hMen.push({id:sub.id,name:sub.name,no:sub.number,on:62});
        m.hInc=[{type:'Substitution',p:m.hMen[8].name,p2:sub.name,time:'62'}];
      } else { m.hMen[4].cross=3; m.hMen[1].cross=7; }
      YG.mods.r2watch.tick(d);
      YG.mods.round2.refresh();
    },id);
    await shot(id==='relay'?'13-03-pass':'14-09-totals',true);
  }
},{bradford:true}).catch(e=>{console.error(e);process.exitCode=1;});
