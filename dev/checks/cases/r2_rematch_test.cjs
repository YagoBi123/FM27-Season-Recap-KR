// node dev/checks/cases/r2_rematch_test.cjs <live dir> [theme] [width] [shots folder]
// Exercise the shipped result window on the local mock, with one test-only entry to matchCard.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {withCase,opp,club,other,comp}=require('./r2_mock.cjs');
const [live,skin,only,shots]=process.argv.slice(2);
const themes=skin?skin.split(','):['claude-classic','pixel-town','claude-white'];
const sentence='후반에 왼쪽 뒷공간을 노려요. 풀백이 올라오면 바로 전환해요.';
const raw=fs.readFileSync(path.join(live,'app.js'),'utf8'), hook='window.YG.ftRec = mcCardRec;';
assert(raw.includes(hook));
const body=raw.replace(hook,hook+' window.__mc=matchCard;');
const widths=only?[+only]:[1920,1280,420], size=w=>({width:w,height:w===1920?1080:w===1280?800:900});
const out=shots||process.env.YG_SHOTS;
function visible(r) {
  return r && r.w>1 && r.h>1 && r.left>=-1 && r.top>=-1 && r.right<=r.vw+1 && r.bottom<=r.vh+1 && r.clear && r.fits;
}
async function measure(loc) {
  return loc.evaluate(el=>{
    const rect=el.getBoundingClientRect(), {top,left,right,bottom,width:w,height:h}=rect;
    const clear=[.2,.55,.85].every(f=>el.contains(document.elementFromPoint(left+w*f,top+h*.5)));
    // The box is a tint of the letters' own colour, so paint what lies under it first, then the letters with their opacity.
    const pen=document.createElement('canvas').getContext('2d',{willReadFrequently:true}), chain=[];pen.canvas.width=pen.canvas.height=1;
    for(let x=el;x;x=x.parentElement)chain.unshift(getComputedStyle(x).backgroundColor);
    const paint=list=>{for(const c of list){pen.fillStyle=c;pen.fillRect(0,0,1,1);}};
    const got=()=>[...pen.getImageData(0,0,1,1).data].slice(0,3);
    const lum=c=>c.reduce((a,v,i)=>{
      const x=v/255;
      return a+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
    },0);
    const ratio=st=>{pen.globalAlpha=1;paint(['#fff',...chain]);const b=lum(got());pen.globalAlpha=+st.opacity;pen.fillStyle=st.color;pen.fillRect(0,0,1,1);pen.globalAlpha=1;const a=lum(got());return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2);};
    const contrasts=[...el.children].map(x=>ratio(getComputedStyle(x)));
    if(el.querySelector('textarea'))contrasts.push(ratio(getComputedStyle(el.firstChild,'::placeholder')));
    return {w,h,top,left,right,bottom,vw:innerWidth,vh:innerHeight,clear,contrasts,fits:el.scrollWidth<=el.clientWidth+1 && el.scrollHeight<=el.clientHeight+1};
  });
}
withCase(live,async ({context,url,ctl,base})=>{
  ctl({mode:'idle',date:base.gameDate,res:[2,1],whistle:true,patch:{next:[{date:'2027-10-27',opp,comp,home:false,league:true}]}});
  const failures=[];
  for(const theme of themes) {
    const ctx=await context({viewport:size(widths[0]),deviceScaleFactor:1});
    const p=await ctx.newPage(), errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    await p.addInitScript(theme=>{
      for (const [key,v] of Object.entries({'v6':'1','v6.tour':'1',whatsnew:'9.9.9',uiskin:theme})) localStorage.setItem('yagobi.'+key,v);
    },theme);
    await p.route(/\/app\.js(?:\?|$)/,r=>r.fulfill({contentType:'text/javascript; charset=utf-8',body}));
    await p.goto(url+'/');
    await p.waitForFunction(t=>window.YG?.state.data?.recent?.length && YG.mods.rooms && document.documentElement.dataset.uiskin===t,theme,{timeout:15000});
    await p.waitForTimeout(900);
    await p.evaluate(()=>{
      const d=window.__d=structuredClone(YG.state.data);
      YG.data=()=>d;
      const g=window.__g=d.recent[0];
      window.__key=YG.careerKey(d,'oppnotes');window.__club=JSON.stringify([d.career,d.club]);
      window.__open=(r,d0=d)=>{
        const b=window.__box=window.__mc(d0,d0,r,window.__box);
        if (!b.isConnected) document.body.append(b);
        return b;
      };
      __open({...g,fast:1,gf:1,ga:1,res:'D'});
    });
    const box=p.locator('.matchres'), field=box.locator('.ffl-note textarea'), mem=box.locator('.ffl-memory');
    const go=async k=>{await box.locator('nav [data-ffl="'+k+'"]').click({timeout:3500});};
    const snap=async (w,n)=>{if(out) {
      fs.mkdirSync(out,{recursive:true});
      await p.screenshot({path:path.join(out,theme+'-'+w+'-'+n+'.png'),animations:'disabled'});
    }};
    await box.locator('.ffl').waitFor({timeout:6000});
    assert.equal(await field.count(),0,'no provisional input');
    await p.evaluate(()=>{__open(__g);});
    await field.waitFor({timeout:4000});
    assert.equal(await p.evaluate(()=>localStorage.getItem(__key)),null,'optional means no empty write');
    await p.evaluate(()=>{
      const old=window.__old=[{date:__g.date,opp:__g.opp,home:__g.home,comp:__g.comp,written:'2027-10-17',note:'수비 뒤를 살펴요.'}];
      YG.saveJson(__key,{v:1,clubs:{[__club]:old},keep:42});
    });
    await field.fill(sentence);
    await field.press('Enter');
    const saved=await p.evaluate(()=>{
      const r=YG.loadJson(__key);
      return [r.keep,JSON.stringify(r.clubs[__club])===JSON.stringify(__old),r.after?.[__club]?.length,r.after?.[__club]?.[0].note];
    });
    assert.deepEqual(saved,[42,true,1,sentence]);
    // Execute the unaltered readers and savers shipped before this feature.
    for(const module of ['mod-ink-book.js','mod-pixel-town.js']) {
      // Basic has no ink book. Its storage still has to round-trip through the AI reader.
      const file=module==='mod-ink-book.js' ? path.resolve(live,'../../../ai/SeasonRecapAI/live',module) : path.join(live,module);
      const src=fs.readFileSync(file,'utf8');
      const vault=src.indexOf('function clubVault('), start=src.indexOf('function bookDay(');
      const code=src.slice(vault,src.indexOf('\n}',vault)+2)+'\n'+src.slice(start,src.indexOf('\n  }',src.indexOf('function opponentBook('))+4);
      const result=await p.evaluate(({code,module})=>{
        const book=Function('Y','y',code+'\nreturn opponentBook;')(YG,YG);
        const d={...__d,next:[__g]}, old=book(d);
        const ok=old.save(__g,module);
        return [old.available,old.notes.length,ok,book(d).match(__g)?.note,YG.loadJson(__key).after[__club][0].note];
      },{code,module});
      assert.deepEqual(result,[true,1,true,module,sentence]);
    }
    for (const w of widths) {
      await p.setViewportSize(size(w));await p.waitForTimeout(360);
      await field.scrollIntoViewIfNeeded();
      await p.waitForTimeout(220);
      await snap(w,'input');
      assert(await field.evaluate(e=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1),'example fits textarea');
      const a=await measure(box.locator('.ffl-note'));
      await go('next');
      assert.equal(await mem.count(),1);
      assert.equal(await mem.locator('p').textContent(),sentence);
      assert.match(await mem.textContent(),/2027-10-20.*2–1/);
      await mem.scrollIntoViewIfNeeded();await p.waitForTimeout(220);
      await snap(w,'recall');
      const b=await measure(mem);
      assert.equal(await p.evaluate(()=>document.documentElement.dataset.uiskin),theme,'skin did not fall back');
      console.log(theme,w,JSON.stringify({a,b}));
      if(!visible(a)||!visible(b)||[...a.contrasts,...b.contrasts].some(x=>x<4.5))failures.push([theme,w]);
      await go('res');
    }
    assert.equal(await field.inputValue(),sentence);
    // A correction changes the score but never the note's fixture identity.
    await p.evaluate(()=>{__g.gf=3;__open({...__g});});
    assert.equal(await field.inputValue(),sentence);
    await go('next');assert.match(await mem.textContent(),/3–1/);await go('res');
    const attack='<b>한 줄 & "그대로"</b>'+'가'.repeat(200);
    await field.fill(attack);await field.press('Enter');
    await go('next');
    assert.equal(await mem.locator('p').textContent(),attack.slice(0,180));assert.equal(await mem.locator('b').count(),0);
    await go('res');
    await field.fill('');await go('next');assert.equal(await mem.count(),0);await go('res');
    await field.fill(sentence);
    const checks=await p.evaluate(()=>{
      const d=__d, g=__g, box=__box, flow=YG.mods.ftflow;
      const view=x=>{
        YG.data=()=>x;
        flow._.go(box,'next');
        const text=box.querySelector('.ffl-memory')?.textContent;
        flow._.go(box,'res');
        return text||null;
      };
      const a=[view({...d,club:'바다 유나이티드'}),view({...d,career:'other'}),view({...d,gameDate:'2027-10-18'}),
        view({...d,next:[{...d.next[0],opp:'별빛'}]}),view({...d,archive:true}),view({...d,recent:[g,g]})];
      const logKey='yagobi.matchlog.'+d.career;
      YG.saveJson(logKey,[{...g,club:d.club,gf:4}]);
      a.push(view({...d,recent:d.recent.slice(1)}));
      a.push(view({...d,recent:[{...g,date:'2027-10-22'},g],gameDate:'2027-10-23'}));
      const r=YG.loadJson(__key);
      r.after[__club][0].written='2027-10-21';YG.saveJson(__key,r);a.push(view(d));
      YG.data=()=>d;
      __open({...g,club:'다른 구단'});
      a.push(!!box.querySelector('.ffl-note'));
      __open({...g,opp:'없는 상대'});a.push(!!box.querySelector('.ffl-note'));
      return a;
    });
    assert.deepEqual(checks.slice(0,6),Array(6).fill(null));assert.match(checks[6],/4–1/);
    assert.deepEqual(checks.slice(7),[null,null,false,false]);
    const edge=await p.evaluate(()=>{
      const d=__d, k=__key, r=YG.loadJson(k), read=()=>__box.querySelector('.ffl-note textarea');
      r.after[__club][0].written=__g.date;
      const legacyKey='yagobi.opponents.notes.v1.'+__club;
      YG.saveJson(legacyKey,__old);delete r.clubs[__club];YG.saveJson(k,r);
      __open(__g);
      const input=read();
      input.value='새 메모';input.dispatchEvent(new Event('input'));
      const next=YG.loadJson(k), shared=JSON.stringify(next.clubs), kept=YG.loadJson(legacyKey);
      next.after[__club][0].note='다른 창의 메모';YG.saveJson(k,next);
      input.value='오래된 창';input.dispatchEvent(new Event('input'));
      const fresh=YG.loadJson(k).after[__club][0].note;
      YG.saveJson(k,{v:99,clubs:{}});__open(__g);
      return [shared,JSON.stringify(kept)===JSON.stringify(__old),fresh,!!read(),YG.loadJson(k).v];
    });
    assert.deepEqual(edge,['{}',true,'다른 창의 메모',false,99]);
    assert.deepEqual(errors,[]);
    await ctx.close();
  }
  assert.deepEqual(failures,[]);
  console.log('PASS rematch');
},{timeout:150000}).catch(e=>{console.error(e);process.exitCode=1;});
