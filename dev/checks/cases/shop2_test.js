'use strict';
// node src/checks/shop2_test.js   (Playwright, Chromium. Optional SHOP2_BROWSER path.)
// The browser serves the real sibling live/ files in memory. No FM, executable host or HTTP server.
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');

async function launch() {
  const executablePath = process.env.SHOP2_BROWSER;
  if (executablePath) return chromium.launch({ headless: true, executablePath });
  if (fs.existsSync(chromium.executablePath())) return chromium.launch({ headless: true });
  return chromium.launch({ headless: true, channel: 'chrome' });
}

async function fixture(browser, opts = {}) {
  const live = path.resolve(process.env.LIVE || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
  const assets = new Set(fs.readdirSync(live).filter(n => /^(?:app|mod-[\w-]+|v6-[\w-]+)\.(?:js|css)$/.test(n)));
  const origin = 'http://shop2.test';
  const page = await browser.newPage({
    viewport: { width: opts.width || 1280, height: opts.height || 720 },
    deviceScaleFactor: 1, locale: 'ko-KR', serviceWorkers: 'block'
  });
  const html = '<!doctype html><html lang="ko"><head><meta charset="utf-8">' +
    '<link rel="stylesheet" href="/app.css"></head><body>' +
    (opts.overlay ? '<div id="ovRoot"></div>' : '<main id="main"></main>') +
    '<script src="/mod-fanchat.js"></script></body></html>';
  await page.route('**/*', route => {
    const url = new URL(route.request().url()), name = url.pathname.slice(1);
    if (url.origin !== origin) return route.abort();
    if (!name) return route.fulfill({ contentType: 'text/html; charset=utf-8', body: html });
    if (/^(goalfx|moment)-[a-z-]+\.bin$/.test(name) && fs.existsSync(path.join(live, '../infm', name)))
      return route.fulfill({ path: path.join(live, '../infm', name), contentType: 'application/octet-stream' });
    if (!assets.has(name)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path: path.join(live, name) });
  });
  await page.addInitScript(({ shop, storage, data }) => {
    const d = Object.assign({
      career: 'Bradford City|2026-07-01', club: 'Bradford City', season: '2027/28',
      gameDate: '2027-10-20', color: '#8a1538', color2: '#f4b540',
      squad: [], recent: [], next: [], table: [], liveMatch: { match: { live: false } }
    }, data);
    const careerKey = (d, what) => 'yagobi.' + what + '.' + (d.career || d.club || '');
    window.TEST_KEY = careerKey(d, 'fanclub');
    window.TEST_ERRORS = [];
    window.TEST_NOTES = [];
    window.FAIL_SAVE = false;
    // Seed a single prior save. Reloading the same page must not reset paid prices, refunds or wear.
    if (localStorage.getItem(TEST_KEY) == null) {
      const s = Object.assign({ v2: 1, v3: 1, earned: 4250000, spent: 0, own: {}, paid: {},
        eq: {}, snd: true, wish: {}, log: [], sea: {} }, shop);
      localStorage.setItem(TEST_KEY, JSON.stringify({ fans: {}, shop: s }));
      for (const [k, v] of Object.entries(storage || {})) localStorage.setItem(k, v);
    }
    const mods = new Map();
    function loadMod(name, done, failed) {
      if (mods.get(name) === true) { if (done) done(); return true; }
      if (!mods.has(name)) {
        mods.set(name, []);
        const script = document.createElement('script');
        script.src = '/mod-' + name + '.js';
        const settle = ok => {
          const queue = mods.get(name);
          if (ok) mods.set(name, true); else mods.delete(name);
          for (const pair of queue) {
            const callback = ok ? pair.done : pair.failed;
            if (callback) callback();
          }
        };
        script.onload = () => settle(true);
        script.onerror = () => settle(false);
        document.head.appendChild(script);
      }
      mods.get(name).push({ done, failed });
      return false;
    }
    const note = (...args) => { TEST_NOTES.push(args); };
    window.YG = {
      state: { data: d }, mods: {}, loadMod, careerKey,
      // records-shim (12-22): the shop reads the raw stored text through YG.records (the records store); here that store is localStorage
      records: { get(key) { return localStorage.getItem(key); }, set(key, raw) { try { localStorage.setItem(key, raw); return true; } catch { return false; } } },
      loadJson(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
        catch { return fallback; }
      },
      saveJson(key, value) {
        if (window.FAIL_SAVE) return false;
        try { localStorage.setItem(key, JSON.stringify(value)); return true; }
        catch { return false; }
      },
      esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      })[c]); },
      num(n, digits = 0) { return n == null || isNaN(n) ? '–' : Number(n).toLocaleString('ko-KR',
        { minimumFractionDigits: digits, maximumFractionDigits: digits }); },
      toast: note, onNote: note, diag: (k, e) => TEST_ERRORS.push(k + ' ' + String(e)),
      rerender() {}
    };
    window.addEventListener('error', e => TEST_ERRORS.push(e.message));
    window.addEventListener('unhandledrejection', e => TEST_ERRORS.push(String(e.reason)));
  }, { shop: opts.shop, storage: opts.storage, data: opts.data });
  await page.goto(origin + (opts.overlay ? '/?overlay=1' : '/'));
  assert.ok(await page.evaluate(() => !!(YG.shop && YG.shop.__x && YG.shop.__x3 && YG.shop.__x.ensure())),
    'real mod-fanchat.js must initialize the career shop');
  return page;
}


function sample(){
  const own={'ovset.sprint':1,'ovtop.folio':1,'ovchat.glass':1,'album.cream':1};
  const paid={'ovset.sprint':[3400000,10],'ovtop.folio':[750000,11],'ovchat.glass':[220000,12],'album.cream':[250000,13]};
  return {earned:8870000,spent:4620000,own,paid,eq:{ovset:'sprint',ovtop:'folio',ovchat:'glass',album:'cream'},wish:{'ovset.folio':1,'cap.hand':1},log:[648,660,610].map(total=>({total:total*1000}))};
}
const sel=(op,k)=>'#ys2 [data-do="'+op+'"]'+(k===undefined?'':'[data-val="'+k+'"]');
const tap=async(p,op,k)=>{const target=p.locator(sel(op,k)+':visible').first();if(op==='go'&&!(await target.count()))await p.locator(sel('menu')+':visible').first().click();await target.click({timeout:3000});};
async function open(p,key=''){
  const t=await p.evaluate(key=>{const t=performance.now();YG.shop.open(key);return t;},key);
  await p.waitForFunction(()=>document.querySelector('#ys2 .ys2-frame')&&document.querySelector('#ysShopStyle')?.sheet,null,{timeout:3000});
  return await p.evaluate(t=>{document.querySelector('#ys2').getBoundingClientRect();return performance.now()-t;},t);
}

// Browser clock only. Each fresh context has a cold module and CSS cache, then a warm reopen.
// Time through first usable layout, excluding Playwright round trips, page setup and post-open waits.
async function benchmark(browser, runs = 30) {
  const cold = [], warm = [];
  for (let i = 0; i < runs; ++i) {
    const page = await fixture(browser, { shop: sample(), width: 1920, height: 1080 });
    try {
      const values = await page.evaluate(async () => {
        if (YG.shop.shop2 || document.querySelector('#ys2,#ysShopStyle')) throw Error('shop was preloaded');
        function measure() {
          return new Promise((resolve, reject) => {
            const observer = new MutationObserver(check);
            const timer = setTimeout(() => { done(); reject(Error('shop layout timeout')); }, 3000);
            function done() {
              clearTimeout(timer);
              observer.disconnect();
              document.removeEventListener('load', check, true);
            }
            function check() {
              if (!document.getElementById('ysShopStyle')?.sheet) return;
              const box = document.querySelector('#ys2 .ys2-frame button[data-do="close"]')?.getBoundingClientRect();
              if (!box?.width || !box.height) return;
              const ms = performance.now() - start;
              done();
              resolve(ms);
            }
            document.addEventListener('load', check, true);
            observer.observe(document.body, { childList: true, subtree: true });
            const start = performance.now();
            YG.shop.open();
            check();
          });
        }
        const first = await measure();
        await new Promise(requestAnimationFrame);
        document.querySelector('#ys2 [data-do="close"]').click();
        if (document.querySelector('#ys2') || YG.shop.__x.isOpen()) throw Error('shop did not close');
        await new Promise(requestAnimationFrame);
        const reopen = await measure();
        return [first, reopen];
      });
      cold.push(values[0]);
      warm.push(values[1]);
    } finally { await page.close(); }
  }
  function summarize(values) {
    const sorted = values.slice().sort((a,b) => a-b);
    const at = p => +sorted[Math.ceil(p*sorted.length)-1].toFixed(2);
    return { n: sorted.length, p50: at(.5), p95: at(.95), max: at(1) };
  }
  const times = { cold: summarize(cold), warm: summarize(warm) };
  console.log('shop2 open (ms)', times);
  if (Math.max(...cold, ...warm) > 150) console.warn('WARN shop open exceeded 150 ms (slow machine?)', Math.round(Math.max(...cold, ...warm)));   // Fable N-1: timing is a warning, not a failure
  return times;
}

async function edge(b){
  for(const [count,paid,expected] of [[4,800,400],[5,750,0],[5,0,800]]){
    const seed={own:{},paid:{},earned:9000000,spent:count*paid*1000};
    for(const c of slotCats.slice(0,count)){seed.own[c+'.folio']=1;seed.paid[c+'.folio']=[paid*1000,31];}
    const p=await fixture(b,{shop:seed});await open(p,'ovother:folio');
    const q=await p.evaluate(()=>YG.shop.shop2.quote('ovother.folio'));
    assert.equal(q.due,expected);assert.equal(q.key,paid?'ovset.folio':'ovother.folio');
    await tap(p,'buy','ovother.folio');await tap(p,'accept');
    const s=await shop(p);
    assert.equal(s.spent-seed.spent,expected*1000);assert(s.own['ovset.folio']);assert(s.own['ovfjc.folio']);
    assert.equal(await p.evaluate(()=>YG.shop.shop2.refundInfo('ovtop.folio')),null);
    if(!paid){
      assert(await p.evaluate(()=>YG.shop.shop2.refund('ovset.folio')));
      const back=await shop(p);assert(back.own['ovfjc.folio']);assert(!back.own['ovother.folio']&&!back.own['ovset.folio']);
    }
    await clean(p);
  }
  const missing=await fixture(b,{shop:{own:{'ovtop.folio':1}}});await open(missing,'ovset:folio');
  assert((await missing.evaluate(()=>YG.shop.shop2.quote('ovset.folio').blocked)).length>0);
  assert((await shop(missing)).own['ovtop.folio']);await clean(missing);
  const p=await fixture(b,{shop:sample()});await open(p,'ovset:folio');await tap(p,'buy','ovset.folio');
  await p.evaluate(()=>{
    const fc=JSON.parse(localStorage.getItem(TEST_KEY));
    fc.shop.rev+=50;fc.shop.spent+=100000;localStorage.setItem(TEST_KEY,JSON.stringify(fc));
  });
  await tap(p,'accept');assert(!(await shop(p)).own['ovset.folio']);assert.equal((await shop(p)).spent,4720000);
  await open(p,'set:lnnmatch');await tap(p,'buy','set.lnnmatch');await tap(p,'accept');
  const s=await shop(p);
  assert.equal(s.spent-4720000,2960000);
  assert.equal(Object.values(s.paid).filter(a=>a[2]==='lnnmatch').reduce((t,a)=>t+a[0],0),2960000);
  assert(!s.own['set.lnnmatch']);await clean(p);
  const shared=await fixture(b,{shop:sample(),storage:{'yagobi.shopmode':'all','yagobi.shopall':JSON.stringify({...sample(),v2:1,v3:1})}});
  await open(shared,'album:index');await tap(shared,'buy','album.index');await tap(shared,'accept');
  assert(await shared.evaluate(()=>JSON.parse(localStorage.getItem('yagobi.shopall')).own['album.index']===1));
  await clean(shared);
  console.log('PASS 400/0 Y completion, gifts, missing receipt, newer revision, bundle, shared ledger');
}
async function contrast(p){
  return p.evaluate(()=>{
    function rgb(c){return (c.match(/[\d.]+/g)||[]).map(Number);}
    function lum(v){return v.slice(0,3).reduce((sum,n,k)=>{let t=n/255;return sum+[.2126,.7152,.0722][k]*(t<=.04045?t/12.92:((t+.055)/1.055)**2.4);},0);}
    let min=99;
    for(const n of document.querySelectorAll('#ys2 *')){
      if(!n.getClientRects().length||n.closest('svg,.ys2-art,[inert]')||!Array.from(n.childNodes).some(t=>t.nodeType===3&&t.textContent.trim()))continue;
      let bg;
      for(let a=n;a;a=a.parentElement){const b=rgb(getComputedStyle(a).backgroundColor);if(b.length===3||b[3]===1){bg=b;break;}}
      if(!bg)continue;
      const x=lum(bg),y=lum(rgb(getComputedStyle(n).color));
      const ratio=(Math.max(x,y)+.05)/(Math.min(x,y)+.05);
      if(ratio<4.5)throw Error('body text contrast '+ratio+' '+n.className+' '+n.textContent.slice(0,18));
      min=Math.min(min,ratio);
    }
    return min;
  });
}

const out=process.env.SHOP2_SHOTS;
const slotCats=['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
const families=['manga','arcade','depart','najeon','jersey','alley','snack','bill','groovy','bcast','sprint','folio','orbit'];
const newLooks=['album.index','ovfjc.margin','ovchat.sidelight','cap.rule','flg.stitch','paper.margin','emote.away','horn.tap'];
const snap=p=>p.evaluate(()=>JSON.parse(JSON.stringify([YG.shop.__x.shop(),{...localStorage},document.body.className])));
const shop=p=>p.evaluate(()=>YG.shop.__x.shop());
async function clean(p) {
  assert.deepEqual(await p.evaluate(()=>TEST_ERRORS),[]);
  await p.close();
}
async function shots(b,width,height){
  const p=await fixture(b,{width,height,shop:sample()});
  p.on('pageerror',err=>console.error(err));
  await open(p);
  async function shot(n){
    await p.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
    assert(await contrast(p)>=4.5);
    const inspect=await p.evaluate(()=>{
      const box=document.querySelector('#ys2');
      const inside=n=>{const r=n.getBoundingClientRect();return r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;};
      const nodes=box.querySelectorAll('.ys2-close,.ys2-cta,.ys2-actions button,.ys2-scenes button,.ys2-hero button,.ys2-mine [data-val="all"]');
      return [inside(box),Array.from(nodes).filter(n=>n.getClientRects().length&&!inside(n)).map(n=>n.textContent),
        Array.from(box.querySelectorAll('.ys2-frame,.ys2-main,.ys2-dialog,.ys2-cta,.ys2-actions button')).filter(n=>n.scrollWidth>n.clientWidth+2).map(n=>n.className)];
    });
    assert.deepEqual(inspect,[true,[],[]],n+' '+width+' '+JSON.stringify(inspect));
    if(out&&width<=1920){
      fs.mkdirSync(out,{recursive:true});
      await p.screenshot({path:path.join(out,n+'-'+width+'x'+height+'.png'),animations:'disabled'});
    }
  }
  await shot('01');
  await tap(p,'go','tv');
  assert.match(await p.locator('#ys2').innerText(),/약 \d+경기/);
  await shot('02');
  await tap(p,'detail','ovset.folio');await shot('03');
  await tap(p,'buy','ovset.folio');
  const text=await p.locator('.ys2-dialog').innerText();
  for(const x of ['750 Y','3,600 Y','2,850 Y','4,250 Y','1,400 Y'])assert(text.includes(x),x);
  await shot('05');
  await tap(p,'cancel');
  await tap(p,'go','mine');await tap(p,'preview','ovtop.folio');await shot('04');
  await open(p,'album:index');await shot('06');
  await tap(p,'close');await clean(p);
  console.log('PASS layout 01..06',width,height);
}
async function isolate(b){
  const p=await fixture(b,{shop:sample(),storage:{'yagobi.coach':'{"tone":"quiet"}','yagobi.tonetrial':'{"left":2,"tone":"a"}'}});
  assert.equal(await p.evaluate(()=>!!YG.shop.shop2||!!document.querySelector('#ys2,#ysShopStyle')),false);
  await open(p);
  await p.waitForFunction(()=>!!YG.mods.shop10);
  const before=await snap(p);
  const keys=await p.evaluate(()=>['voice','opn','cap','ovset'].map((c,n)=>c+':'+['','','hand','folio'][n]||'')
    .map(k=>k.endsWith(':')?k+YG.shop.__x.cat(k.slice(0,-1)).items.find(r=>r[0]!=='base')[0]:k));
  for(const key of keys){
    await open(p,key);
    await tap(p,'compare','current');await tap(p,'compare','try');
    if(key.startsWith('ovset'))for(let slot=0;slot<6;slot++)await tap(p,'slot',String(slot));
    assert.deepEqual(await snap(p),before,key+' changed real state');
  }
  await tap(p,'close');assert.deepEqual(await snap(p),before,'close must discard preview only');
  await clean(p);
  const ov=await fixture(b,{overlay:true});
  assert.deepEqual(await ov.evaluate(()=>{YG.shop.open('ovset:folio');YG.shop.__x.draw();return [YG.shop.__x.isOpen(),!!document.querySelector('#ysShopStyle,#ys2,#ysk-shop,script[src*="mod-shop2"]')];}),[false,false]);
  await clean(ov);console.log('PASS isolated try-on, six slots, close, lazy / overlay');
}
// ov-set-shop-v1: the 👁 오버레이 설정 window lists owned themes / scenes (mine) and wears one (wear) through the shop's own rules
async function mineWear(b){
  const p=await fixture(b);
  p.on('pageerror',e=>console.error(e));
  await open(p);await p.waitForFunction(()=>!!(YG.mods.shop2&&YG.mods.shop2.mine));
  const r=await p.evaluate(()=>{
    const X=YG.shop.__x,M=YG.mods.shop2,goal=X.SHOP.find(g=>g.cat==='ovgoal').items.find(i=>i[0]!=='base'&&!X.hideIt['ovgoal.'+i[0]])[0];
    X.shop2Tx(s=>{s.eq={};s.own=Object.assign(s.own||{},{'ovset.terrace':1,['ovgoal.'+goal]:1});});
    const names=c=>M.mine([c])[c].map(i=>i.key+(i.wear?'*':''));
    const out={first:[names('ovset'),names('ovgoal'),names('fxwin')]};
    out.notOwned=M.wear('ovset.paper'); out.afterNo=names('ovset');
    out.ok=M.wear('ovset.terrace'); out.worn=names('ovset'); out.goalOk=M.wear('ovgoal.'+goal); out.goal=names('ovgoal');
    out.again=M.wear('ovset.terrace'); out.base=M.wear('ovset.base'); out.back=names('ovset'); out.g='ovgoal.'+goal;
    return out;
  });
  assert.deepEqual(r.first[0],['ovset.base*','ovset.terrace']);assert.deepEqual(r.first[1],['ovgoal.base*',r.g]);assert.deepEqual(r.first[2],['fxwin.base*']);
  assert.equal(r.notOwned,false);assert.deepEqual(r.afterNo,r.first[0]);
  assert.equal(r.ok,true);assert.ok(r.worn.includes('ovset.terrace*'));assert.ok(!r.worn.includes('ovset.base*'));
  assert.equal(r.goalOk,true);assert.ok(r.goal.includes(r.g+'*'));
  assert.equal(r.again,true);assert.equal(r.base,true);assert.deepEqual(r.back,r.first[0]);
  await clean(p);console.log('PASS mine/wear for the overlay settings window: owned only, wear, base');
}
async function toggleEvery(b){
  const p=await fixture(b);
  p.on('pageerror',e=>console.error(e));
  await open(p);await p.waitForFunction(()=>!!YG.mods.shop10);
  const result=await p.evaluate(({families,slotCats,newLooks})=>{
    const S=YG.shop,X=S.__x, alias=['ovset.terrace','ovset.paper','ovset.day','ovset.night','ovset.chalk','ovset.hall','ovset.led'];
    const keys=new Set(['album.cream','ovchat.glass',...alias,...newLooks]);
    families.forEach(id=>['ovset',...slotCats].forEach(c=>keys.add(c+'.'+id)));
    const categories=[];
    for(const g of X.SHOP){
      if(/^(gear|ptdeco|ptknit|pfin|use|boost|speech)$/.test(g.cat)||X.hide[g.cat])continue;
      const row=g.items.find(r=>r[0]!=='base'&&!X.hideIt[g.cat+'.'+r[0]]);
      if(row){keys.add(g.cat+'.'+row[0]);categories.push(g.cat);}
    }
    const multi=c=>/^(emote|gpack|big|fxone)$/.test(c);
    if(!X.shop2Tx(s=>{
      s.shop2Off={};s.eq={};
      for(const k of keys){s.own[k]=1;if(multi(k.split('.')[0]))s.shop2Off[k]=1;}
    }))throw Error('fixture seed');
    const wallet=S.wallet();
    for(const k of keys){
      const [c,id]=k.split('.');
      if(!X.item(c,id))throw Error('missing '+k);
      S.open(c+':'+id);
      const press=()=>{const t=document.querySelector('#ys2 .ys2-cta[data-do="pick"][data-val="'+k+'"]');if(!t)throw Error('missing toggle '+k);t.click();};
      const on=()=>multi(c)?!X.shop().shop2Off[k]:S.eq(c)===id;
      press();if(!on())throw Error('wear '+k);
      press();if(on())throw Error('off '+k);
      if(!S.owns(c,id)||!S.owns(c+':'+id)||S.wallet()!==wallet)throw Error('lost right '+k);
    }
    return [keys.size,categories];
  },{families,slotCats,newLooks});
  for(const c of ['album','ovchat','title','ovset','voice','cap','emote','gpack','big'])assert(result[1].includes(c),c);
  await clean(p);console.log('PASS on/off',result[0],'items in',result[1].length,'categories incl. all 11 sets, 24 pieces, 8 originals');
}
async function wardrobe(b){
  const start=sample();
  start.eq.pfin='matte';start.own['pfin.matte']=1;start.looks={normal:{album:'cream'}};start.x3={q:{paper:1}};
  const p=await fixture(b,{shop:start});await open(p);
  const before=await shop(p);
  await tap(p,'go','tv');await tap(p,'off','sets');
  let s=await shop(p);
  assert.equal(s.eq.ovset,'base');assert.equal(s.eq.ovtop,'base');assert.equal(s.eq.album,'cream');
  await tap(p,'undo');assert.deepEqual((await shop(p)).eq,before.eq);
  await tap(p,'go','mine');await tap(p,'pick','ovtop.folio');
  assert.equal((await shop(p)).eq.ovset,'sprint');
  await tap(p,'off','all');await tap(p,'accept');
  s=await shop(p);
  assert.equal(s.eq.ovset,'base');assert.equal(s.eq.album,'base');assert.equal(s.eq.ovchat,'base');
  assert.equal(s.eq.pfin,'matte');assert.deepEqual(s.own,before.own);assert.deepEqual(s.looks,before.looks);assert.deepEqual(s.x3.q,before.x3.q);
  await tap(p,'undo');assert.equal((await shop(p)).eq.album,'cream');
  await clean(p);console.log('PASS set-only and global off, restore, override and town preservation');
}
async function money(b){
  const p=await fixture(b,{shop:sample()});
  await open(p,'ovset:folio');
  const q=await p.evaluate(()=>YG.shop.shop2.quote('ovset.folio'));
  assert.deepEqual([q.list,q.credit,q.due,q.wallet],[3600,750,2850,4250]);
  const prior=await snap(p);
  await tap(p,'buy','ovset.folio');await p.evaluate(()=>window.FAIL_SAVE=true);await tap(p,'accept');
  assert.deepEqual(await snap(p),prior,'failed save changed wallet, wish, wear or mirrors');
  await p.evaluate(()=>window.FAIL_SAVE=false);
  await tap(p,'buy','ovset.folio');await tap(p,'accept');
  const s=await shop(p);
  assert.equal(s.earned-s.spent,1400000);
  assert.equal(s.paid['ovset.folio'][0],2850000);assert.deepEqual(s.paid['ovtop.folio'],[750000,11]);
  assert.equal(s.own['ovtop.folio'],1);assert.equal(s.eq.ovset,'folio');assert.equal(s.eq.ovtop,'folio');
  assert(!s.wish['ovset.folio']&&s.wish['cap.hand']);assert.equal(s.paid['album.cream'][0],250000);
  assert.equal(await p.evaluate(()=>YG.shop.shop2.price('album.cream')),300);
  assert.equal(await p.evaluate(()=>YG.shop.shop2.refundInfo('ovset.folio').amount),1800);
  await open(p,'cap:hand');await tap(p,'buy','cap.hand');await tap(p,'accept');
  assert.equal((await shop(p)).paid['cap.hand'][0],300000);
  await clean(p);
  console.log('PASS failure rollback, 750 Y receipt, 2850 Y charge, future price only');
  const old=await fixture(b,{shop:{earned:3000000,spent:125000,ret1:{n:0},ret2:{n:0},ret3:{n:0},own:{'ovchat.crest':1,'album.cream':1},paid:{'ovchat.crest':[875000,1]},eq:{ovchat:'crest',album:'cream'}}});
  await open(old);const one=await shop(old);
  assert.equal(one.ret4.v,875000);assert.equal(one.earned-one.spent,3750000);assert(one.own['album.cream']);assert(!one.own['ovchat.crest']);
  await tap(old,'close');await open(old);const two=await shop(old);
  assert.deepEqual(two.ret4,one.ret4);assert.deepEqual(two.rlog,one.rlog);assert.equal(two.earned-two.spent,3750000);
  await clean(old);console.log('PASS retire wave once across two opens');
}
// shop-tidy-7 (jacob 12-22 "웹 창에 다시 입히기" card: the looks with no window left go, owners get the price they paid back in full):
// wave ret5 = ovrank · ovko · ovcard · ovsub · ovft · ovwh. An owner of all of them is paid back exactly once (the paid price when there is a
// receipt, the list price when there is none), worn ones come off, everything else he owns stays. Someone who bought none keeps the same wallet.
async function ret5(b){
  const CATS=['ovrank','ovko','ovcard','ovsub','ovft','ovwh'];
  const probe=await fixture(b,{shop:{earned:1000000,spent:0}});
  const items=await probe.evaluate(C=>{const X=YG.shop.__x,o=[];C.forEach(c=>{const k=X.cat(c);(k?k.items:[]).forEach(i=>{if(i[0]!=='base')o.push([c+'.'+i[0],i[6]||i[2]]);});});return o;},CATS);
  const none=await shop(probe);assert.equal(none.ret5.n,0);assert.equal(none.ret5.v,0);assert.equal(none.earned-none.spent,1000000,'no purchase: wallet untouched');
  await clean(probe);
  assert.equal(items.length,19,'ret5 items '+items.length);
  // half paid a sale price (80%), one has no receipt (older shop: list price comes back), the rest paid list price
  const own={'album.cream':1,'cap.hand':1,'frame.gold':1},paid={'album.cream':[250000,1],'cap.hand':[300000,2]},eq={album:'cream',cap:'hand'};let due=0;
  items.forEach(([k,price],i)=>{own[k]=1;const pay=i===3?null:i%2?Math.round(price*0.8/1000)*1000:price;if(pay!=null)paid[k]=[pay,10+i];due+=pay==null?price:pay;});
  due=Math.ceil(due/1000)*1000;
  eq.ovrank=items.find(x=>x[0].startsWith('ovrank.'))[0].slice(7);eq.ovft=items.find(x=>x[0].startsWith('ovft.'))[0].slice(5);
  const wish={[items[0][0]]:1,'cap.comic':1};
  const p=await fixture(b,{shop:{earned:9000000,spent:6000000,ret1:{n:0},ret2:{n:0},ret3:{n:0},ret4:{n:0},own,paid,eq,wish}});
  const one=await shop(p);
  assert.equal(one.ret5.n,19);assert.equal(one.ret5.v,due);assert.equal(one.earned-one.spent,3000000+due,'paid back in full');
  assert(!Object.keys(one.own).some(k=>CATS.includes(k.split('.')[0])),'removed items leave the wardrobe');
  assert(!Object.keys(one.paid||{}).some(k=>CATS.includes(k.split('.')[0])),'receipts of removed items are closed (no second refund by selling back)');
  assert(!one.eq.ovrank&&!one.eq.ovft,'worn removed items come off');assert(!one.wish[items[0][0]]&&one.wish['cap.comic'],'wish list follows');
  assert(one.own['album.cream']&&one.own['cap.hand']&&one.own['frame.gold']&&one.eq.album==='cream'&&one.eq.cap==='hand','everything else stays, worn as before');
  assert.equal(one.paid['cap.hand'][0],300000);assert.equal(one.rlog[0].k,'retire');assert.equal(one.rlog[0].v,due);assert.equal(one.rlog[0].n,19);assert.match(one.rlog[0].why,/7에서 보일 창이 없어진 꾸미기/);
  const hid=await p.evaluate(C=>C.map(c=>!!(YG.shop.__x.retire[c]||YG.shop.__x.hide[c])),CATS);assert(hid.every(Boolean),'the six categories are off the shelves '+JSON.stringify(hid));
  // once only: the shop opened again, the page reloaded on the same save, and the page opened a third time
  await open(p);await tap(p,'close');const two=await shop(p);assert.deepEqual(two.ret5,one.ret5);assert.equal(two.earned-two.spent,3000000+due);
  for(let i=0;i<2;i++){await p.reload();assert.ok(await p.evaluate(()=>!!YG.shop.__x.ensure()));const s=await shop(p);
    assert.equal(s.ret5.n,19);assert.equal(s.ret5.at,one.ret5.at,'same refund record after reload '+(i+1));assert.equal(s.earned-s.spent,3000000+due,'no second refund after reload '+(i+1));assert.equal(s.rlog.filter(r=>r.k==='retire').length,1);}
  // an owned item put back by hand after the wave (a stale copy) is not paid a second time
  await p.evaluate(k=>{const X=YG.shop.__x,s=X.shop();s.own[k]=1;X.save();},items[0][0]);await p.reload();await p.evaluate(()=>YG.shop.__x.ensure());
  const three=await shop(p);assert.equal(three.earned-three.spent,3000000+due,'a stale copy cannot trigger the wave again');
  await clean(p);console.log('PASS ret5: 19 items, '+due/1000+' Y back once, non-buyers untouched');
}
async function town(b){
  const p=await fixture(b,{shop:{earned:999000000}});await open(p);await p.waitForFunction(()=>!!YG.mods.shop10);
  const ok=await p.evaluate(()=>{
    const S=YG.shop,X=S.__x;
    return ['ptdeco','ptknit','pfin'].map(c=>{
      // The lazy town module creates the category first and uses the public register API.
      if(!X.cat(c))X.SHOP.push({cat:c,name:c,items:[['base','기본',0]]});
      if(c!=='pfin')S.add(c,[['sample','견본',6000,'◇']]);
      const r=X.cat(c).items.find(r=>r[0]!=='base'),v=X.wallet(),cost=X.price(c,r[0]);
      return S.buy(c,r[0])&&S.owns(c,r[0])&&X.wallet()===v-cost&&!S.buy(c,r[0]);
    });
  });
  assert.deepEqual(ok,[true,true,true]);await clean(p);console.log('PASS town ptdeco / ptknit / pfin');
}
async function searchTest(b){
  const p=await fixture(b,{shop:sample()});await open(p);
  await p.locator('[data-search]').fill('카드 케이스');
  // Goal-card looks fill the first pages; the rest comes as the list is scrolled.
  await p.waitForFunction(()=>{const n=[...document.querySelectorAll('#ys2 .ys2-scroll')].find(n=>n.scrollHeight>n.clientHeight+4);if(n){n.scrollTop=0;n.scrollTop=n.scrollHeight;}return[...document.querySelectorAll('#ys2 .ys2-pick')].some(k=>k.dataset.val.startsWith('ccase.'));},null,{timeout:6000,polling:100});
  const keys=await p.locator('.ys2-pick').evaluateAll(a=>a.map(n=>n.dataset.val));
  assert(keys.some(k=>k.startsWith('ovfjc.'))&&keys.some(k=>k.startsWith('ccase.')),JSON.stringify(keys));
  await p.locator('[data-search]').fill('album.index');await tap(p,'wish','album.index');
  assert((await shop(p)).wish['album.index']);await tap(p,'go','wish');
  await tap(p,'detail','album.index');await tap(p,'wish','album.index');assert(!(await shop(p)).wish['album.index']);
  await open(p,'horn:tap');await p.evaluate(()=>{YG.muted=()=>true;YG.shop.__x.demo=()=>{throw Error('muted sound');};});
  await tap(p,'listen','tap');await clean(p);console.log('PASS aliases / wishlist / muted audition');
}
// momentfx-v1: twenty win, title, MOM and save scenes on their own shelf: every tile shows its picture, the big one moves, one of each kind is
// worn, what FM hears of is only what is owned and worn, and a refund takes it off.
async function moments(b){
  const K={fxwin:['win',7],fxcup:['cup',7],fxmom:['mom',3],fxsave:['save',3]};
  for(const [w,h] of [[1280,720],[1600,900],[1920,1080]]){
    const p=await fixture(b,{width:w,height:h,shop:{earned:99000000}});await open(p);await tap(p,'go','tv');await tap(p,'tab','scene');
    await p.waitForFunction(()=>document.querySelectorAll('#ys2 canvas[data-mo]').length>=6,null,{timeout:4000});
    const seen=await p.evaluate(()=>YG.shop.__x.SHOP.filter(g=>/^fx/.test(g.cat)).map(g=>g.items.length-1));assert.deepEqual(seen,[7,7,3,3,15]);   // fxone has no base row
    await p.waitForFunction(()=>[...document.querySelectorAll('#ys2 .ys2-grid canvas[data-mo]')].every(c=>c.width!==300&&c.getContext('2d').getImageData(c.width>>2,c.height>>2,c.width>>1,c.height>>1).data.some(v=>v)),null,{timeout:9000});
    if(out)await p.screenshot({path:path.join(out,'moments-'+w+'.png')});
    if(w===1280){await clean(p);continue;}
    for(const id of w===1920?['fxwin.scarf','fxcup.lift','fxmom.card','fxsave.octo']:['fxcup.star']){
      await open(p,id.replace('.',':'));const live=p.locator('#ys2 canvas[data-live]').first();await live.waitFor({timeout:3000});
      const pic=()=>live.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0;for(let i=0;i<d.length;i+=97)a=(a*31+d[i])|0;return a;});
      await p.waitForTimeout(600);const one=await pic();await p.waitForTimeout(250);assert.notEqual(await pic(),one,id+' moves');
      if(out){await p.waitForTimeout(1500);await p.screenshot({path:path.join(out,'moments-'+id+'-'+w+'.png')});}
      await tap(p,'close');await open(p);
    }
    if(w===1920){
      const worn=()=>p.evaluate(()=>localStorage.getItem('yagobi.moments'));
      assert.equal(await worn(),null,'nothing worn, nothing told');
      await p.evaluate(()=>{const X=YG.shop.__x,s=X.shop();for(const k of ['fxwin.scarf','fxsave.octo'])s.own[k]=1;s.eq.fxwin='scarf';s.eq.fxsave='octo';s.eq.fxcup='lift';X.apply();});
      assert.equal(await worn(),'win-scarf save-octo','owned and worn only');
      await p.evaluate(()=>{const X=YG.shop.__x;X.shop().eq.fxwin='base';X.shop().eq.fxsave='base';X.apply();});assert.equal(await worn(),null,'taken off');
      await p.evaluate(()=>{const X=YG.shop.__x,s=X.shop();s.own['ovset.crst']=1;s.eq.ovset='crst';s.own['fxone.turn']=s.own['fxone.kick']=1;s.own['fxone.red']=1;(s.shop2Off=s.shop2Off||{})['fxone.red']=1;X.apply();});
      assert.deepEqual((await worn()).split(' ').sort(),['cup-crstc','one-kick','one-turn','save-crsts','win-crstw'],'the set brings its scenes, single moments side by side');
      await p.evaluate(()=>{const X=YG.shop.__x,s=X.shop();s.eq.fxwin='scarf';X.apply();});assert.match(await worn(),/(^| )win-scarf( |$)/,'a picked win scene goes before the one of the set');
    }
    await clean(p);
  }
  console.log('PASS twenty scenes: shelf, pictures, motion, worn list');
}
// goalfx-v1: the bought centre goal scenes show themselves, sell once, reach FM's wardrobe list and refund like any item.
async function goalfx(b){
  const air=['wcup','kleague','news','arena','gift','variety'],fx=['glass','pulse','grass','block','brush','net','flood','mosaic','smoke','shutter','chant',...air];   // goal-air-v1: six more, 2,500 Y
  for(const [w,h] of [[1280,720],[1600,900],[1920,1080]]){
    const p=await fixture(b,{width:w,height:h,shop:{earned:99000000}});await open(p);await p.locator('[data-search]').fill('골 장면');
    await tap(p,'more');await p.waitForFunction(n=>document.querySelectorAll('#ys2 .ys2-grid canvas[data-gx]').length>=n,fx.length,{timeout:4000});
    const lit=()=>p.evaluate(()=>[...document.querySelectorAll('#ys2 .ys2-grid canvas[data-gx]')].map(c=>{
      if(!c.width||!c.height)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=64)if(d[i]>200)n++;return n/(d.length/64);}));
    await p.waitForFunction(()=>[...document.querySelectorAll('#ys2 .ys2-grid canvas[data-gx]')].every(c=>c.width!==300&&c.getContext('2d').getImageData(c.width>>2,c.height>>1,40,1).data.some(v=>v)),null,{timeout:9000});
    for(const v of await lit())assert(v>.05&&v<.9,'every tile shows its scene '+v);
    if(out)await p.screenshot({path:path.join(out,'goalfx-'+w+'.png')});
    if(w===1280){await clean(p);continue;}
    for(const id of w===1920?fx:['brush']){
      const k='ovgoal.'+id;await tap(p,'detail',k);
      const live=p.locator('#ys2 canvas[data-live]');await live.waitFor({timeout:3000});
      const pic=()=>live.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0;for(let i=0;i<d.length;i+=97)a=(a*31+d[i])|0;return a;});
      await p.waitForTimeout(500);const one=await pic();await p.waitForTimeout(250);assert.notEqual(await pic(),one,id+' moves in the big preview');
      if(out){await p.waitForTimeout(1300);await p.screenshot({path:path.join(out,'goalfx-'+id+'-'+w+'.png')});}
      await tap(p,'close');await open(p);await p.locator('[data-search]').fill('골 장면');await tap(p,'more');
    }
    await clean(p);
  }
  const p=await fixture(b,{shop:{earned:99000000}});await open(p);
  const price={glass:1500,pulse:1500,grass:2000,block:2000,brush:2000,net:800,flood:800,mosaic:1800,smoke:1800,shutter:800,chant:800};for(const id of air)price[id]=2500;
  for(const id of fx){
    const k='ovgoal.'+id,before=await shop(p);await open(p,'ovgoal:'+id);
    assert(/^FM 가운데 골 장면이 바뀌어요/.test(await p.evaluate(k=>YG.shop.__x.txt[k],k)));
    assert((await p.locator('#ys2').innerText()).includes('FM 가운데 골 장면이 바뀌어요'),id+' says what it does');
    await tap(p,'buy',k);await tap(p,'accept');const s=await shop(p);
    assert.equal(s.spent-before.spent,price[id]*1000,k);assert.equal(s.paid[k][0],price[id]*1000);assert.equal(s.own[k],1);assert.equal(s.eq.ovgoal,id,'one scene at a time');
    assert.match(await p.evaluate(()=>localStorage.getItem('yagobi.ovparts')||''),new RegExp('(^| )ovgoal-'+id+'( |$)'),'FM reads the worn scene from this list');
    assert.equal(await p.evaluate(k=>YG.shop.shop2.refundInfo(k).amount,k),price[id]/2,'the usual half back');
  }
  await clean(p);console.log('PASS goalfx: 17 scenes, tiles + moving preview at 3 sizes, price, wear');
}
// ovt-v1 (jacob 12-22 picked all five, set 9,000 Y, piece 2,000 Y; 12-23 four more at the same prices): the concept sets stand first, show their own pictures, and FM/web get their words.
const fresh=['isle','nova','fcut','crst','hanji','pure','dlab','metro'];   // moment-more-v1: five more stand before the nine, 15,000 Y
const concepts=['alley','snack','bill','groovy','manga','arcade','depart','najeon','jersey'], goalY={manga:2000,arcade:2000,depart:2500,najeon:4900,jersey:2500,alley:2000,snack:2000,bill:2000,groovy:2000};
async function ovt(b){
  for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){
    const p=await fixture(b,{width:w,height:h,shop:{earned:99000000}});await open(p);await tap(p,'go','tv');
    await p.waitForFunction(()=>YG.ovtArt&&document.querySelectorAll('#ys2 .ys2-grid image[href^="data:image/webp"]').length>=27,null,{timeout:5000});
    const row=(await p.locator('#ys2 .ys2-pick').evaluateAll(a=>a.map(n=>n.dataset.val.slice(6))));
    assert.deepEqual(row.slice(0,8).sort(),[...fresh].sort(),'the newest eight first');assert(row.slice(8,9).every(id=>concepts.includes(id)),'then the nine '+row);
    assert(await contrast(p)>=4.5);
    if(out)await p.screenshot({path:path.join(out,'ovt-shelf-'+w+'.png')});
    for(const id of w===1920?[...fresh,...concepts]:['najeon','alley','crst','dlab']){
      await open(p,'ovset:'+id);await p.waitForTimeout(150);
      assert(!(await p.locator('#ys2').innerText()).includes('FM 안 모양에서만'),id+' is dressed on the web windows too');
      assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#ys2 .ys2-main,#ys2 .ys2-actions button')].filter(n=>n.scrollWidth>n.clientWidth+2).length),0,id+' '+w);
      if(out)await p.screenshot({path:path.join(out,'ovt-'+id+'-'+w+'.png')});
    }
    await clean(p);
  }
  const p=await fixture(b,{shop:{earned:299000000}});await open(p);
  const words=()=>p.evaluate(()=>[localStorage.getItem('yagobi.ovset'),localStorage.getItem('yagobi.ovparts')||'']);
  for(const id of [...fresh,...concepts]){
    const k='ovset.'+id,before=await shop(p);await open(p,'ovset:'+id);await tap(p,'buy',k);await tap(p,'accept');
    const s=await shop(p);assert.equal(s.spent-before.spent,fresh.includes(id)?15000000:9000000,k);assert.equal(s.eq.ovset,id);assert.equal((await words())[0],id,'overlays read the worn set');
  }
  await clean(p);
  for(const id of ['manga','alley']){
    const q=await fixture(b,{shop:{earned:99000000}});await open(q);
    let paidAll=0;
    for(const cat of slotCats){
      const k=cat+'.'+id,before=await shop(q);await open(q,cat+':'+id);await tap(q,'buy',k);await tap(q,'accept');
      const s=await shop(q);paidAll+=s.spent-before.spent;
      // Pieces never add up to more than the set, so the fifth one is cheaper and the sixth is free.
      assert.equal(s.spent-before.spent,Math.min((cat==='ovgoal'?goalY[id]:2000)*1000,9000000-(paidAll-(s.spent-before.spent))),k);if(paidAll>=9000000){assert(s.own['ovset.'+id],'six pieces become the set');break;}
      assert.equal(s.eq[cat],id,k);
      assert.match(await q.evaluate(()=>localStorage.getItem('yagobi.ovparts')||''),new RegExp('(^| )'+cat+'-'+id+'( |$)'));
    }
    await clean(q);
  }
  console.log('PASS ovt: eight newest and nine sets first, own pictures at 3 sizes, 9,000 / 2,000 Y, words for every overlay');
}
(async()=>{
  const b=await launch();
  try{
    const tasks={shots:async b=>{for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]])await shots(b,w,h);},isolate,mineWear,toggleEvery,wardrobe,money,ret5,town,searchTest,goalfx,ovt,moments,edge,benchmark};
    for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(tasks))await tasks[key](b);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
