'use strict';
// node dev/checks/cases/ov_easy_test.js <live> [optional screenshot directory]
// Two isolated pages, real web modules, no running server, no game or saved profile.
const { chromium } = require('playwright');
const assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs');
const dir = process.argv[2] || 'ai/SeasonRecapAI/live', shot = process.argv[3];
const src = name => fs.readFileSync(path.join(dir, name + '.js'), 'utf8');
const app = src('app');
const helpers = app.slice(app.indexOf('  function ovCfg()'), app.indexOf('  // Host geometry')) +
  app.slice(app.indexOf('  function ovChatLines('), app.indexOf('  function ovPlaceMsg('));
const screen = [[1280,720],[1600,900],[1920,1080],[2560,1440],[3440,1440],[3840,2160]];
const OV='yagobi.overlay', FC='yagobi.fanchat', CO='yagobi.coach', Z='yagobi.ovzoom';
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({viewport:{width:1600,height:900}});
    const errs = [];
    const main = await ctx.newPage(), stage = await ctx.newPage();
    const initial = {on:true,pieces:{board:{on:true,web:true},cap:{on:true,hold:12},scorer:{on:true,web:true}},ui:{unknown:72}};
    const setup = 'window.chrome={webview:{}};window.loadJson=(k,d)=>JSON.parse(localStorage.getItem(k)||"null")||d;window.ovLook=()=>"a";' + helpers +
      'window.YG={mods:{},ovCfg,ovSample:ovFanSample,loadJson,arrangeChat:on=>window.active=on,ovck:{prev:()=>null,is:k=>ovCfg().on},loadMod:(name,done)=>done()};';
    let cfg=structuredClone(initial), requests = [], n=0;
    const reply = {on:false,arrange:true,arrangeMatch:true,words:[],easy:[]};
    await ctx.route('http://easy.test/**', r => {
      const url = new URL(r.request().url());
      if (url.pathname === '/api/infm/config') {
        if (r.request().method() === 'POST') cfg=r.request().postDataJSON();
        return r.fulfill({json:{ok:true,cfg}});
      }
      if (url.pathname === '/api/infm') {
        requests.push(url.searchParams.get('easy'));
        return r.fulfill({json:reply});
      }
      return r.fulfill({contentType:'text/html',body:'<!doctype html><html class="overlay"><body></body></html>'});
    });
    for (const p of [main,stage]) {
      p.on('pageerror', e=>errs.push(e.stack)); p.setDefaultTimeout(4500);
      await p.goto('http://easy.test/'+(p===stage?'?overlay=1&st=1':''));
      await p.addScriptTag({content:setup});
    }
    await stage.addStyleTag({content:fs.readFileSync(path.join(dir,'v6-ovlean.css'),'utf8')});
    const profile = {[OV]:{on:true,op:88,unknown:31},[FC]:{ball:false,nick:'보라'},[CO]:{freq:'chatty',tone:'calm'},[Z]:{chat:1.1,other:1.05}};
    const put = (k,v)=>main.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)), [k,v]);
    for (const [k,v] of Object.entries(profile)) await put(k,v);
    const read = ()=>main.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))])), Object.keys(profile));
    const poll = async () => {
      await Promise.all([main.waitForResponse(r=>r.url().includes('/api/infm?')),main.evaluate(()=>YG.mods.infm.refresh())]);
      await main.waitForTimeout(40);
    };
    const ask = async (value,key='chat')=>{
      reply.easy = [{n:++n,key,value}];
      await poll();
      // The focus report and the completed drag can have polls in flight.
      // Wait for the actual acknowledgement, as the FM queue does.
      for(let i=0; i<3 && !(requests.at(-1)||'').startsWith(n+','); i++) await poll();
      assert.ok(requests.some(q=>q && q.startsWith(n+',')), 'ack for '+n);
      reply.easy=[];
    };
    for (const mod of ['ovck','ovckart','ovmenu','ovstage']) await stage.addScriptTag({content:src('mod-'+mod)});
    await stage.evaluate(()=>{ window.sent=[]; YG.mods.ovstage.tick({},m=>sent.push(m)); });
    await main.evaluate(()=>{ window.setInterval=()=>1; });
    await main.addScriptTag({content:src('mod-infm')});
    await main.evaluate(()=>YG.mods.infm.tick({club:'테스트'}));
    const chat = stage.locator('#ovEasyChat'), menu=stage.locator('#ovEasyMenu'), row=id=>menu.locator('[data-row="'+id+'"]');
    await chat.waitFor(); await chat.click(); await menu.waitFor();
    assert.equal(await row('size').inputValue(),'110');
    assert.equal(await row('opacity').inputValue(),'88');
    assert.deepEqual(await read(),profile);
    if (shot) await stage.screenshot({path:path.join(shot,'chat-menu.png')});
    const slide = (id,value)=>row(id).evaluate((input,value)=>{input.value=value;for(const type of ['input','change'])input.dispatchEvent(new Event(type,{bubbles:true}));},value);
    for (const [id,k,field,val,setting] of [['rec',FC,'rec',false],['pp',FC,'pp',false],['ball',FC,'ball',true],['opacity',OV,'op',67,67],['size',Z,'chat',1.25,125]]) {
      if (setting) await slide(id,setting); else await row(id).click();
      const expected = structuredClone(profile); expected[k][field]=val;
      assert.deepEqual(await read(),expected,id);
      await ask('undo'); assert.deepEqual(await read(),profile,'undo '+id);
    }
    await ask('goal','freq');
    assert.deepEqual((await read())[CO],{tone:'calm',freq:'goal'});
    await poll(); assert.match(requests.at(-1),/^\d+,goal,1,\d+,\d+,3,[\d-]+$/);
    await ask('chatty','freq'); assert.deepEqual(await read(),profile);
    await row('off').click(); await chat.waitFor({state:'hidden'});
    assert.deepEqual((await read())[OV],{...profile[OV],on:false});
    await ask('undo'); await chat.waitFor(); assert.deepEqual(await read(),profile);
    await ask('blur'); await menu.waitFor({state:'hidden'}); await chat.click();
    await row('reset').click(); assert.deepEqual((await read())[OV],{on:true,unknown:31});
    await ask('undo'); assert.deepEqual(await read(),profile);
    for (const grip of [false,true]) {
      const r = await chat.boundingBox(), x=grip?r.x+r.width-8:r.x+50, y=grip?r.y+r.height-8:r.y+60;
      await stage.mouse.move(x,y); await stage.mouse.down(); await stage.mouse.move(x-90,y-80,{steps:6}); await stage.mouse.up();
      const after=await read(); if (grip) assert.notEqual(after[Z].chat,1.1); else assert.equal(after[OV].place,'free');
      await ask('undo'); assert.deepEqual(await read(),profile);
    }
    reply.words=['boardchat','capchat','scorerchat'];
    for (const [k, field] of [['board','rot'],['cap','hold'],['scorer','hold']]) {
      await ask(k); await row('seconds').waitFor(); await slide('seconds',22);
      await stage.waitForTimeout(100);
      const after = structuredClone(initial); after.pieces[k][field]=22;
      assert.deepEqual(cfg,after);
      await ask('undo'); await stage.waitForTimeout(75); assert.deepEqual(cfg,initial);
      if (k==='board') {
        await row('joined').click();
        assert.equal(await stage.evaluate(()=>localStorage.getItem('yagobi.stage.cap')),'board');
        await ask('undo'); assert.equal(await stage.evaluate(()=>localStorage.getItem('yagobi.stage.cap')),null);
      } else if (k==='cap') {
        await row('freq').first().click(); assert.equal((await read())[CO].freq,'goal');
        await ask('undo'); assert.deepEqual(await read(),profile);
      }
    }
    reply.words=[]; await ask('on');
    for(const [width,height] of screen) {
      await stage.setViewportSize({width,height});
      for (const fx of [0,1]) for (const fy of [0,1]) {
        await stage.evaluate(([k,v])=>localStorage.setItem(k,JSON.stringify(v)),[OV,{...profile[OV],place:'free',fx,fy}]);
        await stage.evaluate(([fx,fy])=>{
          window.dispatchEvent(new Event('resize'));
          const box = document.querySelector('#ovEasyChat').getBoundingClientRect(), menu=document.querySelector('#ovEasyMenu'), r=menu.getBoundingClientRect();
          const limit=innerHeight-Math.ceil(110*Math.max(1,Math.min(1.6,innerHeight/900)));
          if (r.left<0 || r.right>innerWidth+.1 || r.top<0 || r.bottom>limit+.1 || !(box.left>=r.right || box.right<=r.left) ||
              (fx===0 ? box.left>1 : box.right<innerWidth-1) || (fy===0 ? box.top>1 : Math.abs(box.bottom-limit)>1))
            throw Error(JSON.stringify([innerWidth,innerHeight,fx,fy,box,r]));
          for(const el of menu.querySelectorAll('button,input')) if(el.getBoundingClientRect().height<28 || el.scrollWidth>el.clientWidth+1)throw Error(el.outerHTML);
        }, [fx,fy]);
      }
    }
    await put(OV,profile[OV]);
    await put(Z,{chat:2}); await put('yagobi.ovbox',{chat:{w:900,h:500}});
    await stage.waitForFunction(()=>document.querySelector('#ovEasyChat').offsetWidth===1800);
    const hit = await stage.evaluate(()=>{
      window.dispatchEvent(new Event('resize'));
      const r=document.querySelector('#ovEasyChat').getBoundingClientRect();
      const areas=sent.filter(m=>m.startsWith('ov:hot:')).at(-1).slice(7).split(';').map(p=>p.split(':').map(Number));
      return areas.length<=8 && areas.every(([, , w,h])=>w<=1400&&h<=900) &&
        areas.some(([x,y,w,h])=>r.right-8>=x && r.right-8<x+w && r.bottom-8>=y && r.bottom-8<y+h);
    });
    assert.ok(hit,'large chat corner fits host hot regions');
    await put(Z,profile[Z]); await main.evaluate(()=>localStorage.removeItem('yagobi.ovbox'));
    reply.arrange=false; await poll();
    await menu.waitFor({state:'hidden'}); assert.deepEqual(await read(),profile);
    assert.deepEqual(cfg,initial);
    const dormant={...profile[FC],on:false,ov:false};
    await put(FC,dormant); reply.arrange=true; reply.arrangeMatch=false; await poll();
    assert.equal(await stage.locator('#ovEasy').count(),0,'pre/post match has no web sample');
    reply.arrangeMatch=true; await poll(); await chat.waitFor({state:'hidden'});
    await ask('on'); await menu.waitFor(); assert.equal((await read())[FC].ov,true);
    await ask('undo'); await chat.waitFor({state:'hidden'}); assert.deepEqual((await read())[FC],dormant);
    reply.arrange=false; await poll(); assert.equal(await main.evaluate(()=>active),false);
    // PC 12-29, 2560x1440: chat at the right, the GOAL in the middle. The chat tells FM where it stands, and its menu leaves the GOAL alone.
    await main.evaluate(()=>{ localStorage.removeItem('yagobi.ovbox'); });
    await put(FC,{on:true,pp:false}); await put(Z,{chat:1});
    const goals={'1456x819':0,'1920x1080':0,'2560x1440':0};
    for (const size of Object.keys(goals)) {
      const [width,height]=size.split('x').map(Number); await stage.setViewportSize({width,height});
      await put(OV,{on:true,place:'free',fx:.826,fy:.42});
      reply.arrange=true; reply.arrangeAt='242-360-516-280'; await poll(); await ask('on'); await menu.waitFor(); await stage.waitForTimeout(60);
      const hit=await stage.evaluate(()=>{ const m=document.querySelector('#ovEasyMenu').getBoundingClientRect(), c=document.querySelector('#ovEasyChat').getBoundingClientRect();
        const over=(l,t,r,b)=>Math.max(0,Math.min(m.right,r)-Math.max(m.left,l))*Math.max(0,Math.min(m.bottom,b)-Math.max(m.top,t));
        return [over(.242*innerWidth,.36*innerHeight,.758*innerWidth,.64*innerHeight),over(c.left,c.top,c.right,c.bottom),m.width*m.height].map(Math.round); });
      console.log('  menu over GOAL, chat, own size', size, hit.join(' '));
      if (shot) await stage.screenshot({path:path.join(shot,'pc-'+size+'.png')});
      await poll();
      assert.match(requests.at(-1),/^\d+,\w+,1,\d+,\d+,1,\d+-\d+-\d+-\d+$/);
      assert.ok(hit[0]<200,'GOAL covered '+hit);
    }
    reply.arrange=false; delete reply.arrangeAt; await poll();
    assert.equal(await main.evaluate(()=>localStorage.getItem('yagobi.arrange.at')),null);
    // FM quits while it is open: the chat gets its own window back without a closing word from FM.
    reply.arrange=true; await poll(); assert.equal(await main.evaluate(()=>active),true);
    const was = await main.evaluate(()=>{ window.__now=Date.now; Date.now=()=>__now()+70000; return JSON.parse(localStorage.getItem('yagobi.arrange.web')).at; });
    await poll();   // a long arrangement renews its mark, and is still the same one
    const kept = await main.evaluate(()=>JSON.parse(localStorage.getItem('yagobi.arrange.web')));
    assert.ok(kept.at===was && kept.seen>was && await main.evaluate(()=>active));
    await main.evaluate(()=>{ Date.now=()=>__now()+90000; window.fetch=()=>Promise.reject(Error('gone')); YG.mods.infm.refresh(); });
    await main.waitForFunction(()=>active===false);
    assert.equal(await main.evaluate(()=>localStorage.getItem('yagobi.arrange.web')),null);
    assert.deepEqual(errs,[]);
    console.log('PASS ov_easy · chat and web rows, undo, drag, corner resize, frequency, 24 corners and no changes on close');
  } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
