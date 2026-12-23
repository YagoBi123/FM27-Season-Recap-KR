// Isolated settings dialog only. Requires existing Playwright and Chromium.
// node dev/checks/cases/addon1/alerts-dialog.cjs [repo-root] [shots-dir]
// Optional PW_CHROME points to an existing Chromium executable.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('playwright');
const live = path.resolve(process.argv[2] || '.', 'ai/SeasonRecapAI/live');
const shots = path.resolve(process.argv[3] || 'qa/shots');
const tmp = path.resolve('qa', 'alerts-' + process.pid);
fs.mkdirSync(shots, {recursive:true});
fs.mkdirSync(tmp, {recursive:true});
const code = name => fs.readFileSync(path.join(live,name), 'utf8');
const groupKeys = {
  player:['cond','inj','card','foul','loss','air'],
  flow:['yellow','dry','chance','blank'],
  opponent:['xg','keypass','multi','impact'],
  match:['lead','adv','level']
};
const ids = Object.values(groupKeys).flat();
const defaults = {cond:60, inj:1, card:1, foul:1, loss:4, air:20, yellow:4, dry:15, chance:3, blank:1,
  xg:.5, keypass:3, multi:2, impact:10, lead:3, adv:10, level:80};
const captions = ['cond','card','foul','dry','lead','level'];   // 카드 → 비서 자막 (visible over FM)
// addon-def-v1: a new save starts with 체력·부상·카드 on
const base = Object.fromEntries(ids.map(k=>[k,{on:['cond','inj','card'].includes(k),n:defaults[k],where:captions.includes(k)?'caption':'toast'}]));
const old = {
  cond:{on:true,n:60,where:'caption'}, inj:{on:true,n:1,where:'toast'},
  card:{on:true,n:1,where:'toast'}, yellow:{on:true,n:4,where:'toast'}, xg:{on:false,n:.65,where:'caption'}
};
async function check(page,width,height) {
  await page.setViewportSize({width,height});
  const dialog = page.locator('#yg-addon-alerts[open]');
  const q = s=>dialog.locator(s);
  const group = g=>q('[data-group="'+g+'"]');
  const allow = k=>q('[data-allow="'+k+'"]');
  const item = k=>q('[data-item="'+k+'"]');
  const number = q('#aa-number');
  const stored = ()=>page.evaluate(()=>JSON.parse(localStorage.getItem(fixture.key)));
  const save = async()=>{
    await q('[data-save-alerts]').click();
    await dialog.waitFor({state:'detached'});
    return stored();
  };
  async function open(seed) {
    await page.evaluate(seed=>{
      if (seed===null) localStorage.removeItem(fixture.key);
      else if (seed!==undefined) localStorage.setItem(fixture.key,JSON.stringify(seed));
      YG.mods.addonbuilder.open(fixture);
    },seed);
    await dialog.waitFor();
    await page.waitForFunction(()=>Array.from(document.styleSheets).some(s=>s.href?.includes('v6-addonbuilder.css')));
    await page.evaluate(()=>document.fonts.ready);
  }
  async function fold(g,expand) {
    const d=group(g);
    if (await d.evaluate(el=>el.open)!==expand) await d.locator('summary').click();
    assert.equal(await d.evaluate(el=>el.open),expand);
    assert.equal(await item(groupKeys[g][0]).isVisible(),expand);
  }
  async function fit(label) {
    const errors=await dialog.evaluate(d=>{
      const clips=[];
      for (const el of [document.documentElement,d,...d.querySelectorAll('section,.aa-cols,.aa-groups,.aa-tab,.aa-steps,.aa-example,footer')]) {
        if (!el.clientWidth) continue;
        if (el.scrollWidth>el.clientWidth+2 || (!el.matches('.aa-groups') && el.scrollHeight>el.clientHeight+2))
          clips.push([el.tagName,el.className,el.clientWidth,el.scrollWidth,el.clientHeight,el.scrollHeight]);
      }
      const box=d.getBoundingClientRect(), save=d.querySelector('[data-save-alerts]').getBoundingClientRect();
      if (box.top<0 || box.left<0 || box.right>innerWidth+1 || box.bottom>innerHeight+1 || save.bottom>innerHeight)
        clips.push('dialog bounds');
      return clips;
    });
    assert.deepEqual(errors,[],width+' '+label+' overflow: '+JSON.stringify(errors));
  }
  async function counts(expected) {
    const {total,groups,toggles}=await dialog.evaluate(d=>({
      total:d.querySelector('[data-total]').textContent,
      groups:Object.fromEntries([...d.querySelectorAll('[data-group]')].map(g=>[g.dataset.group,g.querySelector('[data-count]').textContent])),
      toggles:Object.fromEntries([...d.querySelectorAll('[data-allow]')].map(b=>[b.dataset.allow,b.checked]))
    }));
    const count=keys=>keys.filter(k=>expected[k].on).length;
    assert.deepEqual(toggles,Object.fromEntries(ids.map(k=>[k,expected[k].on])));
    assert.equal(total,'켬 '+count(ids)+'개 / 17개');
    for (const [g,keys] of Object.entries(groupKeys)) assert.equal(groups[g],'켬 '+count(keys)+'개');
  }
  await open(null);
  await counts(base);
  await fit('defaults');
  assert.deepEqual(await save(),base);
  await open(old);
  const example={...base,...old};
  await counts(example);
  if (width===1280) await item('foul').click();
  else {
    await fold('player',false);
    await fold('flow',true);
    await fold('match',true);
    await allow('lead').check();
    example.lead={...base.lead,on:true};
  }
  await counts(example);
  await fit('legacy settings');
  assert.ok(await q('.aa-groups').evaluate(d=>d.scrollHeight<=d.clientHeight+1),'sample groups fit without internal scroll');
  await page.mouse.move(0,0);
  await page.screenshot({path:path.join(shots,'조건알림-'+width+'.png'),animations:'disabled'});
  assert.deepEqual(await save(),example);
  await open();
  await counts(example);
  for (const g of Object.keys(groupKeys)) {
    await fold(g,true);await fold(g,false);await fold(g,true);
  }
  await fit('all groups expanded');
  const edited={...example};
  for (const k of ids) {
    await item(k).click();
    assert.equal(await number.isVisible(),k!=='inj' && k!=='card',k);
    if (k!=='inj' && k!=='card') assert.equal(+await number.inputValue(),edited[k].n,k);
    const where=edited[k].where==='toast'?'caption':'toast';
    await q('[data-dest="'+where+'"]').click();
    await allow(k).click();
    edited[k]={...edited[k],where,on:!edited[k].on};
    await counts(edited);
    assert.equal(await q('[data-dest="'+where+'"]').getAttribute('aria-pressed'),'true',k);
    assert.ok((await q('[data-result]').textContent()).length>0);
    await fit(k);
  }
  for (const [k,invalid,valid] of [['level',81,85],['blank',1.11,1.2],['air',21,35],['dry',0,20]]) {
    await item(k).click();
    await number.fill(String(invalid));
    assert.ok(await q('[data-save-alerts]').isDisabled(),k);
    await number.fill(String(valid));
    edited[k]={...edited[k],n:valid};
    assert.ok(await q('[data-save-alerts]').isEnabled(),k);
  }
  assert.deepEqual(await save(),edited);
  await open();
  await counts(edited);
  await item('air').click();
  assert.equal(+await number.inputValue(),35);
  await q('[data-reset]').click();
  await counts({...edited,air:base.air});
  await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  assert.deepEqual(await stored(),edited);
  console.log('PASS '+width+'x'+height+' | 17 off, prior five retained, four folds/counts, 17 independent toggles + destinations, bounds, step validation, save/reopen, reset/cancel');
}
(async()=>{
  const env={...process.env,HOME:tmp,TMP:tmp,TEMP:tmp,TMPDIR:tmp};
  const ctx=await chromium.launchPersistentContext(path.join(tmp,'profile'),{
    timeout:15000,headless:true,env,executablePath:process.env.PW_CHROME||undefined,
    deviceScaleFactor:1,serviceWorkers:'block',
    args:['--disable-lcd-text','--font-render-hinting=none','--disable-background-networking','--disable-component-update',
      '--disable-sync','--disable-breakpad','--no-first-run','--disable-crash-reporter','--disable-default-apps',
      '--disable-extensions','--disk-cache-dir='+path.join(tmp,'cache')]
  });
  try {
    const page=ctx.pages()[0]||await ctx.newPage(),errors=[],scripts=[];
    page.setDefaultTimeout(4500);
    page.on('pageerror',e=>errors.push(String(e)));
    await ctx.route('**/*',route=>{
      const url=new URL(route.request().url());
      if (route.request().resourceType()==='script') scripts.push(url.pathname);
      if (url.origin!=='http://fixture.invalid') return route.abort();
      if (url.pathname==='/') return route.fulfill({contentType:'text/html; charset=utf-8',
        body:'<!doctype html><html lang="ko"><meta charset="utf-8"><title>조건 알림</title><style>html,body{margin:0;background:#16191d;color:white;font-family:"Malgun Gothic",sans-serif}</style><body></body></html>'});
      if (url.pathname==='/mod-addonbuilder.js') return route.fulfill({contentType:'text/javascript; charset=utf-8',body:code('mod-addonbuilder.js')});
      if (url.pathname==='/v6-addonbuilder.css') return route.fulfill({contentType:'text/css; charset=utf-8',body:code('v6-addonbuilder.css')});
      return route.abort();
    });
    await page.goto('http://fixture.invalid/');
    await page.addStyleTag({content:code('app.css')});
    await page.evaluate(()=>{
      window.YG={mods:{}};
      window.fixture={key:'yagobi.addon.alerts.demo',club:'레이턴 오리엔트',current:()=>true,apply:()=>{},caption:()=>true,toast:()=>true};
    });
    await page.addScriptTag({url:'/mod-addonbuilder.js'});
    for (const [width,height] of [[1280,720],[1920,1080]]) await check(page,width,height);
    assert.deepEqual(errors,[]);
    assert.deepEqual(scripts,['/mod-addonbuilder.js']);
    console.log('PASS isolated dialog | builder only, no evaluator or dashboard, no page errors');
  } finally {await ctx.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
