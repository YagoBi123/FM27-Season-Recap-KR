'use strict';
// node dev/checks/cases/r7_chat.cjs <edition/live>
// One nonce-verified loopback fixture. The fake desktop bridge only records the
// existing host commands. YG_RUN optionally captures the actual chat card.
const {withCase}=require('./r2_mock.cjs'), {setup,ready}=require('./r5_fixture.cjs');
const assert=require('node:assert/strict'), path=require('node:path');
const live=path.resolve(process.argv[2]), out=process.env.YG_RUN;
const errors=[], lean=new Map();
require('./r6_lean.cjs')(live,lean);
async function test({url,context,ctl}){
  let bump=0;
  const kick=(day=20,minute=7)=>ctl({mode:'live',date:'2027-10-'+day,
    start:minute,speed:1e8,t0:Date.now()/1000,bump:++bump,period:'FirstHalf'});
  const bridge=()=>{
    window.commands7=[];
    window.chrome=window.chrome||{};
    window.chrome.webview={addEventListener(){},postMessage(s){
      if(/^overlay:(on:|off)/.test(s))commands7.push(s);
    }};
  };
  const wait=(p,pred,arg)=>p.waitForFunction(pred,arg,{timeout:14000});
  const verify=async(p,on)=>{
    await wait(p,on=>commands7.length&&commands7.at(-1).startsWith(on?'overlay:on:':'overlay:off'),on);
    assert.deepEqual(await p.evaluate(()=>[YG.ovCfg().on,YG.ovck.is('on'),YG.mods.fanchat.cfg().ov]),[on,on,on]);
  };
  const click=async el=>{
    await el.scrollIntoViewIfNeeded();
    await el.evaluate(b=>{
      const r=b.getBoundingClientRect(), target=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
      if(!target||!b.contains(target))throw Error('Blocked '+b.outerHTML.slice(0,100)+' by '+target?.outerHTML.slice(0,100));
      b.click();
    });
  };
  const assertNoAuto=async p=>assert.equal(await p.evaluate(()=>commands7.some(s=>s.startsWith('overlay:on:'))),false);
  async function firstChoice(ctx,p){
    const q=await ctx.newPage(), writes=[];
    q.on('pageerror',e=>errors.push(e.message));
    await q.setViewportSize({width:440,height:710});
    await q.route(url+'/api/infm/config',r=>{
      if(r.request().method()!=='GET')writes.push(r.request().method());
      // Shape of ReadHttpJson when there is no config. No FM process is involved.
      return r.fulfill({json:{startFm:['board','cap','scorer'],cfg:{},cfgTag:'0'.repeat(64),txt:''}});
    });
    assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.ovpre.ask')),null);
    await q.goto(url+'/?overlay=1&ck=1');
    await q.locator('.ovk-pill').waitFor();
    await q.evaluate(()=>YG.mods.ovck.ovTick(true,()=>{}));
    assert.deepEqual(await q.evaluate(()=>[!!document.querySelector('.ovk-ask'),YG.ovCfg().on,
      localStorage.getItem('yagobi.ovpre.last')]),[false,false,null]);
    assert.deepEqual(writes,[]);
    // Preserve the full timeout test for a pending choice from a previous release.
    await q.goto(url+'/api/version');
    await p.evaluate(()=>localStorage.setItem('yagobi.ovpre.ask','1'));
    assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.ovpre.ask')),'1');
    await q.goto(url+'/?overlay=1&ck=1');
    const ask=q.locator('.ovk-ask');
    await ask.waitFor({timeout:13000});
    assert.match(await ask.innerText(),/경기 화면, 얼마나 보여드릴까요/);
    assert.deepEqual(await ask.locator('[data-ovkask]').evaluateAll(ns=>ns.map(b=>b.dataset.ovkask)),['','lite','std','rich']);
    // Advance only the overlay renderer's clock. Its own timeout must dismiss
    // the question without applying any preset or enabling the chat window.
    const result=await q.evaluate(()=>{
      const now=Date.now;
      try{Date.now=()=>now()+61000;YG.mods.ovck.ovTick(true,()=>{});}
      finally{Date.now=now;}
      return [!!document.querySelector('.ovk-ask'),!!document.querySelector('.ovk-pill.none'),YG.ovCfg().on,
        localStorage.getItem('yagobi.ovpre.ask'),localStorage.getItem('yagobi.ovpre.last')];
    });
    assert.deepEqual(result,[false,true,false,null,null]);
    assert.deepEqual(writes,[]);
    await p.evaluate(()=>YG.ovApply());
    await verify(p,false);await assertNoAuto(p);
    await q.close();
    console.log('PASS first-match question and no reply for 61 simulated seconds');
  }
  for(const skin of ['claude-white','claude-classic'])for(const fresh of [false,true]){
    console.log(skin,fresh?'new':'old');
    kick();
    const ctx=await context({viewport:{width:1920,height:1280}});
    await ctx.addInitScript(bridge);
    for(const f of ['mod-ovlean.js','mod-minilean.js']) await ctx.route(url+'/'+f+'*',
      r=>r.fulfill({status:200,contentType:'text/javascript; charset=utf-8',body:lean.get(f)}));
    const p=await ctx.newPage();
    p.setDefaultTimeout(8500);
    p.on('pageerror',e=>{console.error(e.message);errors.push(e.message);});
    if(fresh){
      // First-ever launch during the match. Only choose a theme once the real
      // installation check has run, without pre-seeding either preference.
      await p.goto(url);
      await wait(p,()=>window.YG?.mods?.fanchat?._debug()?.snap?.min>=7);
      assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.install7')),'new');
      await verify(p,false);await assertNoAuto(p);
      assert.deepEqual(await p.evaluate(()=>[YG.mods.fanchat.cfg().play,!!YG.fcJoin,
        localStorage.getItem('yagobi.ovpre.ask')]),[false,false,null]);
      if(skin==='claude-white')await firstChoice(ctx,p);
    }
    await setup(p,skin);
    await p.goto(url);
    await ready(p,skin);
    assert.equal(await p.evaluate(()=>YG.fresh7()),fresh);
    await wait(p,()=>window.YG?.mods?.fanchat?._debug()?.snap?.min>=7);
    await verify(p,!fresh);
    if(fresh)await assertNoAuto(p);
    if(await p.evaluate(()=>YG.state.view!=='game'))await p.locator('#v6rooms [data-v6room="match"]').click();
    const card=p.locator('#view-game [data-fc]'), gear=card.locator('[data-fcgear]');
    await wait(p,()=>document.querySelector('#view-game [data-lcol2="chat"],#view-game [data-fc]')?.offsetHeight>0);
    if(!await card.isVisible()){
      const tab=p.locator('#view-game [data-lcol2="chat"]');
      await click(tab);
    }
    const setting=k=>card.locator('[data-fcset="'+k+'"]');
    const now=setting('now7'),auto=setting('auto7');
    const pressed=async(k,value)=>wait(p,([k,value])=>document.querySelector('#view-game [data-fcset="'+k+'"]')?.getAttribute('aria-pressed')===String(value),[k,value]);
    await gear.waitFor();
    assert.equal(await now.count(),+fresh);
    assert.equal(await auto.count(),+fresh);
    if(fresh){
      assert.equal(await now.innerText(),'지금 열기');
      assert.equal(await auto.innerText(),'다음 경기부터 자동으로 열기');
      await pressed('now7',false);await pressed('auto7',false);
    }
    await wait(p,()=>document.querySelector('#view-game [data-fc] .fc-rows .fc-m')?.offsetHeight>0);
    await click(gear);
    assert.equal(await p.evaluate(()=>YG.mods.fanchat.cfg().play),!fresh);
    const group=card.locator('.fc-set details:has([data-fcset="pred"])');
    assert.equal(await group.evaluate(g=>g.open),false);
    await click(group.locator('summary'));
    const pred=setting('pred');
    await pred.first().waitFor();
    assert.deepEqual(await pred.allTextContents(),fresh?['승부 예측 켜기','끄기']:['있음','없음']);
    const checkBet=async on=>{
      const bet=await p.evaluate(()=>{
        const f=YG.mods.fanchat,d=YG.state.data;
        return [f.cfg().pred,!!f.ybLink(d),!!f.ybHome(d),f.ybHome(d).includes('YagoBet이 꺼져 있어요')];
      });
      assert.deepEqual(bet,[on,on,on||!fresh,!on&&!fresh]);
    };
    await checkBet(true);
    await click(pred.last());await checkBet(false);
    if(fresh){
      assert(await p.evaluate(()=>!document.querySelector('#ybDoor:not([hidden])')));
      await p.evaluate(()=>YG.ybGo());
      assert.equal(await p.evaluate(()=>YG.mods.fanchat._debug().tab),'chat');
    }
    await p.evaluate(()=>{
      document.querySelectorAll('#toasts .toast>button,.np-toast .np-tx').forEach(b=>b.click());
      const s=document.querySelector('#view-game [data-fc] .fc-set'), b=s.querySelector('[data-fcset="pred"]');
      s.scrollTop+=b.getBoundingClientRect().top-s.getBoundingClientRect().top-10;
    });
    assert(await pred.first().evaluate(b=>b.closest('.fc-set').getBoundingClientRect().bottom>=b.getBoundingClientRect().bottom));
    if(out)await card.screenshot({path:path.join(out,'chat-'+skin+'-'+(fresh?'new':'old')+'.png'),animations:'disabled'});
    await click(pred.first());await checkBet(true);
    if(fresh)assert(await p.evaluate(()=>!!document.querySelector('#ybDoor:not([hidden])')));
    if(fresh){
      await click(setting('play').first());
      assert.equal(await p.evaluate(()=>YG.mods.fanchat.cfg().play),true);
    }
    await click(gear);
    if(fresh){
      await click(now);await verify(p,true);await pressed('now7',true);await pressed('auto7',false);
      if(skin==='claude-white'){
        // Rebuilt in memory. No generated asset on disk changes.
        const q=await ctx.newPage();
        q.on('pageerror',e=>errors.push(e.message));
        await q.setViewportSize({width:440,height:700});
        await q.goto(url+'/?overlay=1');
        await wait(q,()=>window.YG?.state?.data?.liveMatch?.match?.live&&document.querySelector('#ovFan .ov-fan')?.offsetHeight>0);
        assert.equal(await q.evaluate(()=>YG.fresh7()&&YG.ovCfg().on),true);
        await q.close();
      }
      kick(21);
      await wait(p,()=>YG.state.data.liveMatch.match.date==='2027-10-21');
      await verify(p,false);await pressed('now7',false);
      await click(auto);await pressed('auto7',true);await verify(p,false);
      if(skin==='claude-white'){
        await p.goto(url+'/?mini=1&side=1');
        await wait(p,()=>window.YG?.mods?.fanchat?._debug()?.snap?.min>=7);
        await verify(p,false);await assertNoAuto(p);
        await p.goto(url);
      }else await p.reload();
      await ready(p,skin);
      await verify(p,false);
      await assertNoAuto(p);
      kick(22);
      await wait(p,()=>YG.state.data.liveMatch.match.date==='2027-10-22');
      await verify(p,true);
      await pressed('now7',true);await pressed('auto7',true);
      await click(now);await verify(p,false);await pressed('auto7',true);
      await click(auto);await pressed('auto7',false);
      await verify(p,false);
      await p.evaluate(()=>YG.ovck.set('on',true));await verify(p,true);
      await p.evaluate(()=>YG.ovck.set('on',false));await verify(p,false);
      await pressed('now7',false);await pressed('auto7',false);
      await click(now);await verify(p,true);
      await click(auto);await pressed('auto7',true);await verify(p,true);
      await click(auto);await pressed('auto7',false);await verify(p,true);
      ctl({mode:'idle',date:'2027-10-23',bump:++bump});
      await wait(p,()=>!YG.state.data.liveMatch.match.live);
      await verify(p,false);
      if(skin==='claude-classic'){
        // Reset just the future preference. Preserve the other fan settings.
        const fan=await p.evaluate(()=>{
          YG.ovck.set('on',true);
          YG.openSettings('match');
          return localStorage.getItem('yagobi.fanchat');
        });
        const reset=p.locator('.sv2[data-sv-page="web"] [data-sv-reset]');
        await reset.waitFor();await click(reset);
        const restore=p.locator('.sv2-resetBox');
        assert.match(await restore.innerText(),/팬 채팅 자동 열기/);
        await click(restore.locator('[data-sv-apply]'));
        await restore.waitFor({state:'detached'});
        assert.deepEqual(await p.evaluate(()=>[YG.ovCfg().on,localStorage.getItem('yagobi.fanchat')]),[false,fan]);
        console.log('PASS new-install overlay reset');
      }
    }else{
      await verify(p,true);
      await click(gear);
      await click(setting('ov').last());
      await p.reload();await ready(p,skin);
      await verify(p,false);await assertNoAuto(p);
    }
    console.log('PASS',skin,fresh,await p.evaluate(()=>commands7));
    await ctx.close();
  }
  assert.deepEqual(errors,[]);
}
withCase(live,test,{timeout:180000}).catch(e=>{console.error(e);process.exitCode=1;});
