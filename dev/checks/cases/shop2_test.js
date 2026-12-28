'use strict';
// node src/checks/shop2_test.js   (Playwright, Chromium. Optional SHOP2_BROWSER path.)
// The browser serves the real sibling live/ files in memory. No FM, executable host or HTTP server.
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');

const LIVE = require('path').resolve(process.env.LIVE || require('path').join(__dirname, '../../../ai/SeasonRecapAI/live'));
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
  // our-names-v1: the real helper, cut out of app.js, so the previews name men as in the app
  const app=require('fs').readFileSync(require('path').join(LIVE,'app.js'),'utf8'), cut=(a,b)=>app.slice(app.indexOf(a),app.indexOf(b));
  await page.addInitScript('(()=>{const cleanName=n=>String(n??""),lastName=n=>{const p=cleanName(n).split(" ");return p[p.length-1]||n;};'+cut('  var OC_OF = null','  function jos(w, a, b)')+app.match(/^  function jos\(.*$/m)[0]+';YG.ourCast=ourCast;YG.jos=jos;})()');
  await page.addInitScript('(()=>{'+cut('  var CO_FRAMES','  function coachFrameArt(')+';YG.single=single;})()');   // singles-v1: which goods are single pieces FM draws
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
const tap=async(p,op,k)=>{await p.locator(sel(op,k)+':visible').first().click({timeout:3000});};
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
const more=async p=>{while(await p.evaluate(()=>{const n=document.querySelector('#ys2 [data-do="more"]');if(n)n.click();return !!n;}));};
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
      const nodes=box.querySelectorAll('.ys2-close,.ys2-cta,.ys2-actions button,.ys2-scenes button,.ys2-side button,.ys2-stages button,.ys2-sum button,.ys2-mine [data-val="all"]');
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
  await tap(p,'go','sets');
  assert.match(await p.locator('#ys2').innerText(),/\d+경기 더/);
  await shot('02');
  await tap(p,'tab','pack');await shot('02b');await tap(p,'tab','comp');await p.waitForSelector('#ys2 .cps');await shot('02c');
  await tap(p,'go','room');for(const [n,k] of [['a','goal'],['b','cards'],['c','pitch'],['d','sound']]){await tap(p,'tab',k);await shot('02d'+n);}
  await tap(p,'go','sets');await tap(p,'tab','old');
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
  await tap(p,'go','mine');await tap(p,'off','tv');
  let s=await shop(p);
  assert.equal(s.eq.ovset,'base');assert.equal(s.eq.ovtop,'base');assert.equal(s.eq.album,'cream');
  await tap(p,'undo');assert.deepEqual((await shop(p)).eq,before.eq);
  await tap(p,'go','mine');await tap(p,'pick','ovtop.folio');
  assert.equal((await shop(p)).eq.ovset,'sprint');
  // take-off-v1: one press takes everything off, at once, and it can be taken back
  await tap(p,'off','all');
  s=await shop(p);
  assert.equal(s.eq.ovset,'base');assert.equal(s.eq.album,'base');assert.equal(s.eq.ovchat,'base');
  assert.equal(s.eq.pfin,'matte');assert.deepEqual(s.own,before.own);assert.deepEqual(s.looks,before.looks);assert.deepEqual(s.x3.q,before.x3.q);
  await tap(p,'undo');s=await shop(p);assert.equal(s.eq.album,'cream');assert.equal(s.eq.ovset,'sprint');
  // one piece off and back
  await tap(p,'pick','album.cream');assert.equal((await shop(p)).eq.album,'base');await tap(p,'undo');assert.equal((await shop(p)).eq.album,'cream');
  // saved outfits from the wardrobe itself, and the way back from one
  await tap(p,'sp-save','b');await tap(p,'pick','album.cream');await tap(p,'sp-load','b');assert.equal((await shop(p)).eq.album,'cream');await tap(p,'undo');assert.equal((await shop(p)).eq.album,'base');
  await tap(p,'sp-load','b');
  // front page: 다 벗기, close, open again, 다시 입기
  const worn=(await shop(p)).eq;await tap(p,'go','room');await tap(p,'off','all');assert.equal((await shop(p)).eq.ovset,'base');
  assert.equal(await p.locator('#ys2 .ys2-cart [data-do="off"]').count(),0);
  await tap(p,'close');await open(p);await tap(p,'rewear');assert.deepEqual((await shop(p)).eq,worn);assert(!(await shop(p)).shop2Bare);
  assert.deepEqual((await shop(p)).own,before.own);
  await clean(p);console.log('PASS set-only and global off, undo, saved outfits, 다시 입기, override and town preservation');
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
  assert.equal(s.own['ovtop.folio'],1);assert.equal(s.eq.ovset,'folio');assert.equal(s.eq.ovtop,'base','a bought set replaces the single piece; it stays owned');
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
// ret6 (12-26): 21 goods with no place left. What was paid comes back in full, a gift or a prize is not paid out, nothing else moves.
async function ret6(b){
  const own={'q15.card':1,'bg.snow':1,'mcsea.wall':1,'engr.cup':1,'album.cream':1},paid={'q15.card':[900000,1],'bg.snow':[1440000,2],'mcsea.wall':[300000,3],'album.cream':[250000,4]};
  const p=await fixture(b,{shop:{earned:9000000,spent:6000000,own,paid,eq:{bg:'snow',album:'cream'}}});
  const one=await shop(p);
  // shop-back-v1 (12-27): 18 of them are back as they were. Only the two the shop already hid before 7.4.0 still leave.
  assert.equal(one.ret6.v,900000);assert.equal(one.earned-one.spent,3000000+900000);assert(one.own['album.cream']&&one.eq.album==='cream');assert(!one.own['q15.card']);
  assert(one.own['bg.snow']&&one.eq.bg==='snow'&&one.own['mcsea.wall']&&one.own['engr.cup'],'what is back stays with its owner, worn as before');assert.equal(one.paid['bg.snow'][0],1440000);
  await p.reload();await p.evaluate(()=>YG.shop.__x.ensure());assert.equal((await shop(p)).earned-(await shop(p)).spent,3900000,'once');
  await clean(p);
  // a shop that 7.4.0 tidied: paid back then, nothing comes back by itself now, and the goods can be bought again at the old price
  const q=await fixture(b,{shop:{earned:9000000,spent:3000000,own:{},paid:{},eq:{},ret6:{n:2,v:1740000,at:5,names:['눈'],seen:1}}});
  const two=await shop(q);assert.equal(two.earned-two.spent,6000000);assert.equal(two.ret6.back,1);assert.equal(two.ret6.v,1740000);assert(!two.own['bg.snow']&&!two.own['cap.press']);
  const X=await q.evaluate(()=>{const X=YG.shop.__x;return ['bg.snow','bg.galaxy','mcsea.wall','cap.press','cap.l3','q15.card'].map(k=>[k,!!X.hideIt[k],(X.item(...k.split('.'))||[])[2]]);});
  assert.deepEqual(X.map(r=>r[1]),[false,false,false,false,false,true]);assert.equal(X[3][2],900000);assert.equal(X[4][2],7500000);
  await q.reload();await q.evaluate(()=>YG.shop.__x.ensure());assert.equal((await shop(q)).earned-(await shop(q)).spent,6000000,'no second refund');
  await clean(q);console.log('PASS ret6');
}
// ret7 (12-26 "둘 다 하기"): the goal show, the season jar and the match centre result card are shown nowhere any more: 26 goods, paid back in full
async function ret7(b){
  const own={'goal.fire':1,'jar.pig':1,'album.cream':1},probe=await fixture(b,{shop:{earned:1000000,spent:0}});
  const items=await probe.evaluate(()=>{const X=YG.shop.__x,o=[];['goal','jar','mcft'].forEach(c=>{const g=X.cat(c);(g?g.items:[]).forEach(i=>{if(i[0]!=='base')o.push([c+'.'+i[0],i[6]||i[2]]);});});return o;});
  assert.equal(items.length,26,'26 goods '+items.length);await clean(probe);
  const paid={'album.cream':[250000,1]};let due=0;for(const k in own)if(k!=='album.cream')delete own[k];
  items.forEach(([k,price],i)=>{own[k]=1;paid[k]=[Math.round(price*(i%2?.8:1)/1000)*1000,10+i];due+=paid[k][0];});
  const p=await fixture(b,{shop:{earned:900000000,spent:600000000,own,paid,eq:{goal:items[0][0].slice(5),album:'cream'}}}),one=await shop(p);
  assert.equal(one.ret7.n,26);assert.equal(one.ret7.v,due);assert.equal(one.earned-one.spent,300000000+due,'every coin back');
  assert(one.own['album.cream']&&one.eq.album==='cream'&&!Object.keys(one.own).some(k=>/^(goal|jar|mcft)\./.test(k))&&!one.eq.goal);
  await p.reload();await p.evaluate(()=>YG.shop.__x.ensure());assert.equal((await shop(p)).earned-(await shop(p)).spent,300000000+due,'once');
  await clean(p);console.log('PASS ret7 '+due/1000+' Y back once');
}
// set-takes-all-v1 (jacob 12-26 "글구 계별쓰다가 모음쓰면 다 그걸로 바뀌게해줘"): a set takes the place of every single piece it draws; undo brings the exact mix back
// ret8 (12-27 "페널트킥만남기자"): a save scene plays for a penalty only now. Its price comes back once, and it stays owned and worn
async function ret8(b){
  const own={'fxsave.glove':1,'fxsave.octo':1,'fxwin.fire':1,'album.cream':1},paid={'fxsave.glove':[1200000,5,'mbbrush'],'fxsave.octo':[1500000,6],'fxwin.fire':[3000000,7],'album.cream':[250000,1]};
  const p=await fixture(b,{shop:{earned:9000000,spent:6000000,own,paid,eq:{fxsave:'octo',fxwin:'fire'}}}),s=await shop(p);
  assert.equal(s.ret8.n,2);assert.equal(s.earned-s.spent,3000000+2700000,'what was paid, no more');
  assert(s.own['fxsave.glove']&&s.own['fxsave.octo']&&s.eq.fxsave==='octo'&&s.eq.fxwin==='fire');assert.deepEqual([s.paid['fxsave.glove'][0],s.paid['fxsave.octo'][0],s.paid['fxwin.fire'][0]],[0,0,3000000]);
  await p.reload();await p.evaluate(()=>YG.shop.__x.ensure());assert.equal((await shop(p)).earned-(await shop(p)).spent,5700000,'once');
  await open(p,'fxsave:shut');await tap(p,'buy','fxsave.shut');await tap(p,'accept');
  await p.reload();await p.evaluate(()=>YG.shop.__x.ensure());const z=await shop(p);assert.equal(z.earned-z.spent,5200000,'bought later at 500 Y: nothing comes back');assert.equal(z.paid['fxsave.shut'][0],500000);
  await clean(p);console.log('PASS ret8 2,700 Y back once, still worn');
}
async function setAll(b){
  const mix={ovset:'crst',ovgoal:'manga',ovtop:'arcade',cap:'gold',fxwin:'scarf',fxmom:'card',ovchat:'glass',album:'cream'},own={'fxone.kick':1};
  for(const c in mix)own[c+'.'+mix[c]]=1;for(const id of ['pure','isle','manga','folio'])own['ovset.'+id]=1;
  const p=await fixture(b,{shop:{earned:99000000,own,eq:{...mix}}}),L=k=>p.evaluate(k=>localStorage.getItem(k),k);await open(p,'ovset:pure');
  assert.match(await p.locator('#ys2 .ys2-changes').innerText(),/정보창[^]*골 장면[^]*승리 장면[^]*팬 채팅 창 틀[^]*그대로 둬요/);
  if(out)await p.screenshot({path:path.join(out,'setall-detail.png')});
  await tap(p,'pick','ovset.pure');let e=(await shop(p)).eq;
  for(const c of ['ovgoal','ovtop','cap','fxwin'])assert.equal(e[c],'base',c);assert.deepEqual([e.ovset,e.ovchat,e.fxmom,e.album],['pure','glass','base','cream'],'what the set does not draw stays');
  assert.equal(await L('yagobi.ovparts'),'ovchat-glass');assert.match(await L('yagobi.moments'),/win-purew cup-purec save-pures/);
  assert.match(await p.locator('#ys2 .ys2-notice').innerText(),/모두 이 세트로/);if(out)await p.screenshot({path:path.join(out,'setall-done.png')});
  await tap(p,'undo');assert.deepEqual((await shop(p)).eq,mix,'undo: the same mix');
  // a set with a MOM scene of its own, one that dresses the chat, and one of the first four
  const wear=k=>p.evaluate(k=>YG.mods.shop2.wear(k),k),put=()=>p.evaluate(m=>YG.shop.__x.shop2Tx(s=>{s.eq={...m};}),mix);
  await wear('ovset.isle');e=(await shop(p)).eq;assert.deepEqual([e.fxmom,e.ovchat],['base','glass']);assert.match(await L('yagobi.moments'),/mom-islem/);
  await put();await wear('ovset.manga');e=(await shop(p)).eq;assert.deepEqual([e.ovchat,e.fxwin,e.ovgoal],['base','scarf','base']);
  await put();await wear('ovset.folio');e=(await shop(p)).eq;assert.deepEqual([e.ovchat,e.ovtop],['glass','base']);
  // a single piece still goes on top of a worn set, and one press makes it all the set again
  await wear('ovgoal.manga');assert.equal((await shop(p)).eq.ovgoal,'manga');await open(p,'ovset:folio');await tap(p,'unify','ovset.folio');e=(await shop(p)).eq;assert.deepEqual([e.ovset,e.ovgoal],['folio','base']);
  // the settings page inside 야고비 (mod-infmset.js) wears by the same rule; the undo of the settings window puts back without it
  await put();assert.equal(await p.evaluate(()=>YG.shop.wearOverlay('ovset','isle')),true);e=(await shop(p)).eq;assert.equal(e.ovgoal,'base');
  await put();await p.evaluate(()=>YG.mods.shop2.wear('ovset.isle',true));assert.equal((await shop(p)).eq.ovgoal,'manga');
  // buying a set
  await put();await open(p,'ovset:metro');await tap(p,'buy','ovset.metro');if(out)await p.screenshot({path:path.join(out,'setall-buy.png')});await tap(p,'accept');e=(await shop(p)).eq;assert.deepEqual([e.ovset,e.ovgoal,e.fxwin,e.ovchat],['metro','base','base','glass']);
  const after=(await shop(p)).own;assert(Object.keys(own).every(k=>after[k]),'nothing owned is lost');
  await clean(p);console.log('PASS setAll');
}
// shop-tabs-v1: every good on sale stands in exactly one tab or inside its set; bundles, goal scenes in turn, days, the free match
async function tabs(b){
  const p=await fixture(b,{shop:{earned:99000000},data:{next:[{date:'2027-10-23',opp:'York City',home:true,comp:'EFL League One'}]}});await open(p);
  const seen=[];
  for(const g of ['room','sets']){
    await tap(p,'go',g);
    for(const t of await p.locator('#ys2 [data-do="tab"]').evaluateAll(a=>a.map(n=>n.dataset.val))){
      await tap(p,'tab',t);if(t==='comp')continue;
      await more(p);
      seen.push(...await p.locator('#ys2 .ys2-pick').evaluateAll(a=>a.map(n=>n.dataset.val)));
    }
  }
  assert.equal(new Set(seen).size,seen.length,'no good in two tabs');
  const missing=await p.evaluate(seen=>{const X=YG.shop.__x,o=[];X.SHOP.forEach(g=>g.items.forEach(i=>{const k=g.cat+'.'+i[0];if(i[0]!=='base'&&!X.hide[g.cat]&&!X.hideIt[k]&&!/^(title|ptdeco|ptknit|pfin)\./.test(k)&&!/^s\d\d$/.test(i[0])&&!seen.includes(k))o.push(k);}));return o;},seen);
  assert(missing.every(k=>/^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)\./.test(k)),'only set pieces are folded '+missing.filter(k=>!/^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)\./.test(k)));
  assert(!seen.some(k=>/^use\.(paper|chant|evt)$/.test(k)));
  await p.locator('[data-search]').fill('ovpp.manga');assert.equal(await p.locator(sel('pick','ovpp.manga')).count(),1,'search still finds a piece');
  // a bundle: 20 % off, four pieces worn; then two owned goal scenes take turns
  await open(p,'set:mbbrush');await tap(p,'buy','set.mbbrush');await tap(p,'accept');
  let s=await shop(p);assert.equal(s.spent,6000000);assert.deepEqual([s.eq.ovgoal,s.eq.fxwin,s.eq.fxmom,s.eq.fxsave],['brush','stamp','mag','glove']);
  await open(p,'ovgoal:news');await tap(p,'buy','ovgoal.news');await tap(p,'accept');
  await tap(p,'go','room');await tap(p,'turn','');s=await shop(p);assert.deepEqual([...s.turn].sort(),['brush','news']);
  const goal=()=>p.evaluate(async()=>{const d=YG.state.data,F=YG.mods.fanchat,m=d.liveMatch={match:{date:d.gameDate,home:d.club,away:'York City',mineHome:true,live:true,hs:0,as:0}},now=Date.now;F.tick(d);m.match.as=1;F.tick(d);Date.now=()=>now()+20000;F.tick(d);const a=YG.shop.__x.shop().eq.ovgoal;Date.now=now;m.match.hs=1;F.tick(d);const b=YG.shop.__x.shop().eq.ovgoal;Date.now=()=>now()+20000;F.tick(d);Date.now=now;return [a,b,YG.shop.__x.shop().eq.ovgoal];});
  const was=(await shop(p)).eq.ovgoal,after=await goal();assert.equal(after[0],was,'a goal against changes nothing');assert.equal(after[1],was,'not while the scene is on');assert.notEqual(after[2],was,'the next one after our goal');
  await p.evaluate(()=>{YG.state.data.liveMatch={match:{live:false}};});
  await open(p);await tap(p,'go','room');await tap(p,'turn','');assert.equal((await shop(p)).turn,undefined);
  // 라이벌전: bought without being put on, with its own switch; one free match of another set, once
  const eq=(await shop(p)).eq;await open(p,'ovset:duel');await p.waitForFunction(()=>YG.mods.compday&&YG.mods.compset);await tap(p,'buy','ovset.duel');await tap(p,'accept');
  s=await shop(p);assert(s.own['ovset.duel']);assert.deepEqual(s.eq,eq,'bought, not worn');await tap(p,'day','duel');assert.equal(await p.evaluate(()=>YG.mods.compday.cfg().occ.duel),0);
  await open(p,'ovset:frost');await tap(p,'tryone','frost');await tap(p,'accept');assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.ovset')),'frost');
  await tap(p,'tryone','frost');assert.notEqual(await p.evaluate(()=>localStorage.getItem('yagobi.ovset')),'frost');assert(await p.locator(sel('tryone','frost')).isDisabled(),'once per set');
  // it plays by itself until a click
  await open(p);const at=()=>p.locator('.ys2-stages [data-do="stage"][aria-pressed="true"]').getAttribute('data-val');await tap(p,'tour');assert.equal(await at(),'live');await p.waitForTimeout(4600);assert.equal(await at(),'goal');await tap(p,'stage','win');await p.waitForTimeout(4600);assert.equal(await at(),'win','a click stops it');
  await clean(p);console.log('PASS tabs, bundles, turns, days, one free match');
}
// shop-room-v1 (jacob 12-27 "A 입어 보는 방"): try on without buying, see every moment, pay once for all of it
async function room(b){
  const p=await fixture(b,{shop:{earned:12000000,own:{'ovgoal.net':1,'ovtop.folio':1},paid:{'ovtop.folio':[750000,1]},eq:{ovgoal:'net'}}}),rows=()=>p.locator('#ys2 .ys2-cart [data-do="untry"]:not([data-val=""])').evaluateAll(a=>a.map(n=>n.dataset.val));
  await p.evaluate(()=>{YG.cleanName=s=>String(s||'');});await open(p);await p.waitForFunction(()=>YG.mods.shop10&&YG.shop.__x.shop().ach);
  const before=await snap(p);
  await tap(p,'pick','ovgoal.marquee');assert.deepEqual(await rows(),['ovgoal.marquee']);await tap(p,'pick','ovgoal.cake');assert.deepEqual(await rows(),['ovgoal.cake'],'one goal scene at a time');
  assert.equal(await p.locator('#ys2 .ys2-stage canvas').getAttribute('data-gx'),'cake');
  await tap(p,'tab','win');await tap(p,'pick','fxwin.bell');assert.equal(await p.locator('#ys2 .ys2-stage canvas').getAttribute('data-mo'),'bell');
  await tap(p,'tab','cards');await tap(p,'pick','album.cloth');await tap(p,'pick','ccase.lamp');assert.deepEqual(await rows(),['ovgoal.cake','fxwin.bell','album.cloth','ccase.lamp']);
  await tap(p,'stage','goal');assert.equal(await p.locator('#ys2 .ys2-stage canvas').getAttribute('data-gx'),'cake','everything tried stays on');
  await tap(p,'stage','end');await p.waitForSelector('#ys2 .ys2-stage .ys2-endin',{state:'attached'});
  assert.deepEqual(await snap(p),before,'trying on saves nothing');
  // one bill
  const sum=2500+2500+600+1800;assert((await p.locator('#ys2 .ys2-cart').innerText()).includes(sum.toLocaleString('en-US')+' Y에 모두 사기'),await p.locator('#ys2 .ys2-cart').innerText());
  await tap(p,'buyall');await p.evaluate(()=>window.FAIL_SAVE=true);await tap(p,'accept');assert.deepEqual(await snap(p),before,'a failed save takes nothing');await p.evaluate(()=>window.FAIL_SAVE=false);
  await tap(p,'buyall');await tap(p,'accept');let s=await shop(p);
  assert.equal(s.spent,sum*1000);assert.deepEqual([s.eq.ovgoal,s.eq.fxwin,s.eq.album,s.eq.ccase],['cake','bell','cloth','lamp']);assert(s.own['ovgoal.net']&&s.own['fxwin.bell']);assert.deepEqual(await rows(),[]);
  assert.deepEqual([s.paid['ovgoal.cake'][0],s.paid['album.cloth'][0]],[2500000,600000],'a receipt for each, so each can go back');
  // a set takes the place of the tried pieces it covers; an owned good is worn at once; too dear cannot be bought
  await tap(p,'go','room');await tap(p,'pick','ovgoal.wave');await tap(p,'go','sets');await more(p);await tap(p,'pick','ovset.manga');assert.deepEqual(await rows(),['ovset.manga']);
  assert.match(await p.locator('#ys2 .ys2-stage').innerHTML(),/data-ovt-art="manga"/);assert(await p.locator('#ys2 [data-do="buyall"]').isDisabled(),'not enough coins');
  await tap(p,'tab','six');await tap(p,'untry','');assert.deepEqual(await rows(),[]);
  await tap(p,'go','room');await tap(p,'filter','own');await tap(p,'pick','ovgoal.net');assert.equal((await shop(p)).eq.ovgoal,'net');await tap(p,'undo');assert.equal((await shop(p)).eq.ovgoal,'cake');
  // the window at the end of a match is on the shelf, in every look; closing the shop forgets what was tried on
  await tap(p,'tab','end');assert((await p.locator('#ys2 .ys2-pick').count())>=16);await more(p);await tap(p,'pick','ovother.manga');assert.deepEqual(await rows(),['ovother.manga']);
  await tap(p,'close');await open(p);assert.deepEqual(await rows(),[]);
  await clean(p);
  // a piece and then its set: the piece is charged once
  const q=await fixture(b,{shop:{earned:99000000}});await open(q);
  const c=await q.evaluate(()=>{const S=YG.shop.shop2;return [S.quote('ovset.manga').due,S.quote('ovtop.manga').due];});
  await tap(q,'go','sets');await more(q);await tap(q,'pick','ovset.manga');await tap(q,'go','room');await tap(q,'pick','ovgoal.wave');await tap(q,'buyall');await tap(q,'accept');s=await shop(q);
  assert.equal(s.spent,(c[0]+2500)*1000);assert.deepEqual([s.eq.ovset,s.eq.ovgoal],['manga','wave'],'the piece picked after the set stays on top of it');await clean(q);
  console.log('PASS room: try on, moments, one bill, sets over pieces, end window');
}
async function names(b){
  const p=await fixture(b);await open(p);
  const stage=()=>p.evaluate(()=>[...document.querySelectorAll('#ys2 .ys2-stage text')].map(n=>n.textContent).join('|')), squad=[['Ann Keeper','GK',1,0,0,9],['Bo Back','CB',4,1,2,30],['Cy Passer-Longname','MC',8,2,9,20],['Di Striker','ST',10,11,1,25]].map(([name,pos,number,goals,assists,apps])=>({name,pos,number,goals,assists,apps,keeper:pos==='GK'}));
  const put=async sq=>{await p.evaluate(sq=>{YG.state.data.squad=sq;YG.shop.close?.();YG.shop.shop2.close();},sq);await open(p);await tap(p,'stage','goal');return stage();};
  let t=await put(squad);assert(t.includes('Striker')&&t.includes('Passer-Longname')&&!/Swan|Kj|Hornby|Pointon/.test(t),t);
  t=await put([]);assert(t.includes('득점 선수')&&!/Striker|Swan|undefined/.test(t),t);
  assert.deepEqual(await p.evaluate(()=>{const c=YG.ourCast({squad:[{name:'A B',goals:0}]},true);return [c.men[0].n,c.men[1].n,c.gk];}),['B','Assister','Keeper']);
  const src=['mod-shop2.js','mod-momentfx.js','mod-goalfx.js'].map(f=>require('fs').readFileSync(require('path').join(LIVE,f),'utf8')).join('');assert(!/Swan|Kjærgaard|Hornby|Pointon|Matsuda|Rory Grant|Jack Butler/.test(src));
  await clean(p);console.log('PASS names: the squad of this career, nameless without one');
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
  assert((await shop(p)).wish['album.index']);await tap(p,'go','mine');await tap(p,'tab','wish');
  await tap(p,'detail','album.index');await tap(p,'wish','album.index');assert(!(await shop(p)).wish['album.index']);
  await open(p,'horn:tap');await p.evaluate(()=>{YG.muted=()=>true;YG.shop.__x.demo=()=>{throw Error('muted sound');};});
  await tap(p,'listen','tap');await clean(p);console.log('PASS aliases / wishlist / muted audition');
}
// momentfx-v1: twenty win, title, MOM and save scenes on their own shelf: every tile shows its picture, the big one moves, one of each kind is
// worn, what FM hears of is only what is owned and worn, and a refund takes it off.
async function moments(b){
  const K={fxwin:['win',7],fxcup:['cup',7],fxmom:['mom',3],fxsave:['save',3]};
  for(const [w,h] of [[1280,720],[1600,900],[1920,1080]]){
    const p=await fixture(b,{width:w,height:h,shop:{earned:99000000}});await open(p);await tap(p,'go','room');await tap(p,'tab','win');
    await p.waitForFunction(()=>document.querySelectorAll('#ys2 canvas[data-mo]').length>=6,null,{timeout:4000});
    const seen=await p.evaluate(()=>YG.shop.__x.SHOP.filter(g=>/^fx/.test(g.cat)).map(g=>g.items.length-1));assert.deepEqual(seen,[11,11,7,3,19]);   // fxone has no base row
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
  const air=['wcup','kleague','news','arena','gift','variety','dragon','space','trophy','marquee','dancheong','wave','stained','origami','scratch','thunder','blossom','cake'],fx=['glass','pulse','grass','block','brush','net','flood','mosaic','smoke','shutter','chant',...air];   // goal-air-v1: six more, 2,500 Y
  for(const [w,h] of [[1280,720],[1600,900],[1920,1080]]){
    const p=await fixture(b,{width:w,height:h,shop:{earned:99000000}});await open(p);const shelf=async()=>{await tap(p,'go','room');await more(p);};await shelf();
    await p.waitForFunction(n=>document.querySelectorAll('#ys2 .ys2-grid canvas[data-gx]').length>=n,fx.length,{timeout:4000});
    const lit=()=>p.evaluate(()=>[...document.querySelectorAll('#ys2 .ys2-grid canvas[data-gx]')].map(c=>{
      if(!c.width||!c.height)return 0;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=64)if(d[i]>200)n++;return n/(d.length/64);}));
    await p.waitForFunction(()=>[...document.querySelectorAll('#ys2 .ys2-grid canvas[data-gx]')].every(c=>c.width!==300&&c.getContext('2d').getImageData(c.width>>2,(c.height>>1)-14,60,28).data.some(v=>v)),null,{timeout:9000});
    for(const v of await lit())assert(v>.05&&v<.9,'every tile shows its scene '+v);
    if(out)await p.screenshot({path:path.join(out,'goalfx-'+w+'.png')});
    if(w===1280){await clean(p);continue;}
    for(const id of w===1920?fx:['brush']){
      const k='ovgoal.'+id;await tap(p,'detail',k);
      const live=p.locator('#ys2 canvas[data-live]');await live.waitFor({timeout:3000});
      const pic=()=>live.evaluate(c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let a=0;for(let i=0;i<d.length;i+=97)a=(a*31+d[i])|0;return a;});
      await p.waitForTimeout(500);const one=await pic();await p.waitForTimeout(250);assert.notEqual(await pic(),one,id+' moves in the big preview');
      if(out){await p.waitForTimeout(1300);await p.screenshot({path:path.join(out,'goalfx-'+id+'-'+w+'.png')});}
      await tap(p,'close');await open(p);await shelf();
    }
    await clean(p);
  }
  const p=await fixture(b,{shop:{earned:99000000}});await open(p);
  const price={glass:1500,pulse:1500,grass:2000,block:2000,brush:2000,net:800,flood:800,mosaic:1800,smoke:1800,shutter:800,chant:800};for(const id of air)price[id]=id==='trophy'?3000:2500;
  for(const id of fx){
    const k='ovgoal.'+id,before=await shop(p);await open(p,'ovgoal:'+id);
    assert(/^FM 가운데 골 장면이 바뀌어요/.test(await p.evaluate(k=>YG.shop.__x.txt[k],k)));
    assert((await p.locator('#ys2').innerText()).includes('FM 가운데 골 장면이 바뀌어요'),id+' says what it does');
    await tap(p,'buy',k);await tap(p,'accept');const s=await shop(p);
    assert.equal(s.spent-before.spent,price[id]*1000,k);assert.equal(s.paid[k][0],price[id]*1000);assert.equal(s.own[k],1);assert.equal(s.eq.ovgoal,id,'one scene at a time');
    assert.match(await p.evaluate(()=>localStorage.getItem('yagobi.ovparts')||''),new RegExp('(^| )ovgoal-'+id+'( |$)'),'FM reads the worn scene from this list');
    assert.equal(await p.evaluate(k=>YG.shop.shop2.refundInfo(k).amount,k),price[id]/2,'the usual half back');
  }
  await clean(p);console.log('PASS goalfx: 29 scenes, tiles + moving preview at 3 sizes, price, wear');
}
// ovt-v1 (jacob 12-22 picked all five, set 9,000 Y, piece 2,000 Y; 12-23 four more at the same prices): the concept sets stand first, show their own pictures, and FM/web get their words.
const fresh=['docu','tifo','tick','knit','note','pixel','medal','debut','duel','frost','term','isle','nova','fcut','crst','hanji','pure','dlab','metro'];   // moment-more-v1: five more stand before the nine, 15,000 Y
const concepts=['alley','snack','bill','groovy','manga','arcade','depart','najeon','jersey'], goalY={manga:2000,arcade:2000,depart:2500,najeon:4900,jersey:2500,alley:2000,snack:2000,bill:2000,groovy:2000};
async function ovt(b){
  for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){
    const p=await fixture(b,{width:w,height:h,shop:{earned:99000000}});await open(p);await tap(p,'go','sets');
    await p.waitForFunction(()=>YG.ovtArt&&document.querySelectorAll('#ys2 .ys2-grid image[href^="data:image/webp"]').length>=27,null,{timeout:5000});
    const row=(await p.locator('#ys2 .ys2-pick').evaluateAll(a=>a.map(n=>n.dataset.val.slice(6))));
    assert.deepEqual(row.slice(0,12).sort(),fresh.slice(0,12).sort(),'the newest twelve first '+row);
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
  const p=await fixture(b,{shop:{earned:399000000}});await open(p);
  const words=()=>p.evaluate(()=>[localStorage.getItem('yagobi.ovset'),localStorage.getItem('yagobi.ovparts')||'']);
  for(const id of [...fresh,...concepts]){
    const k='ovset.'+id,before=await shop(p);await open(p,'ovset:'+id);await tap(p,'buy',k);await tap(p,'accept');
    const s=await shop(p);assert.equal(s.spent-before.spent,fresh.includes(id)&&!/^(duel|frost|medal|debut)$/.test(id)?15000000:9000000,k);if(/^(duel|frost|medal|debut)$/.test(id)){assert.equal(s.eq.ovset||'base',before.eq.ovset||'base',id+' waits for its day');await tap(p,'pick',k);assert.equal((await shop(p)).eq.ovset,id);}else assert.equal(s.eq.ovset,id);assert.equal((await words())[0],id,'overlays read the worn set');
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
// shop-back-v1 (12-27): the single pieces of the sets stand together again, the two 비서 looks can be bought, and their pictures carry no code
// singles-v1: every single piece on sale has a drawing of its own and says it shows inside FM; the 38 new ones carry the new mark, a price and can be worn
async function singles(b){
  const squad=[['김 민수','ST',9,11],['홍 시우','MC',7,4],['설 영우','DR',22,2],['이 호','DC',4,1]].map(([name,pos,number,goals])=>({name,pos,number,goals,assists:1,apps:20}));
  const p=await fixture(b,{data:{squad},shop:{earned:99000000}});await open(p);await p.waitForFunction(()=>YG.shelfArt&&YG.mods.singles);
  const R=await p.evaluate(()=>{const X=YG.shop.__x,o=[];for(const c of ['cap','ovpp','ovother','ovtop','ovfjc','frame','ovchat'])for(const it of X.cat(c).items)if(YG.single(c,it[0])||/^(phone|karaoke|stands|washline)$/.test(it[0]))o.push([c+'.'+it[0],it[2]/X.CUR.per,!!YG.shelfArt(c+'.'+it[0],{c:'#8a1538'}),YG.shop.shop2.quote(c+'.'+it[0]).blocked||'']);return o;});
  const isNew=k=>/^(cap\.(call|radio|tape|clip|postcard|typer|armband|fishbread|subboard|rain|cat|vinyl)$|ovpp\.|ovother\.|ovtop\.|ovfjc\.(stamp|wanted|badge|film)|frame\.(mirror|helmet|bunny|sun)|ovchat\.)/.test(k);
  assert.equal(new Set(R.map(r=>r[0])).size,R.length,'no id twice: '+R.map(r=>r[0]).filter((k,i,L)=>L.indexOf(k)!==i));
  assert.equal(R.filter(r=>isNew(r[0])).length,38);assert.equal(R.filter(r=>/^cap/.test(r[0])).length,41);
  assert.deepEqual(R.filter(r=>!r[2]),[],'a drawing for each');assert.deepEqual(R.filter(r=>isNew(r[0])&&(r[1]<600||r[1]>1200||r[3])),[],'prices, and nothing in the way');
  for(const [k] of R){await open(p,k.replace('.',':'));const t=await p.locator('#ys2').innerText();assert.doesNotMatch(t,/이전 창 전용|야고비 창에 띄울 때만|FM 안 모양|undefined/,k);assert(await p.locator('#ys2 .s2a-shelf').count(),k+' picture');
    if(out&&/^(cap\.(cat|neon)|ovpp\.locker|ovtop\.weather|ovother\.plane|ovfjc\.stamp|frame\.sun|ovchat\.stands)$/.test(k))await p.screenshot({path:path.join(out,'one-'+k+'.png')});}
  for(const k of ['ovpp.locker','cap.cat','ovtop.dash','ovfjc.wanted','ovother.flip','frame.sun','ovchat.stands']){await open(p,k.replace('.',':'));await tap(p,'buy',k);await tap(p,'accept');const s=await shop(p),[c,id]=k.split('.');assert(s.own[k],k);assert.equal(s.eq[c],id,k);}
  if(out)for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]]){await p.setViewportSize({width:w,height:h});await open(p);for(const t of ['board','chat']){await tap(p,'tab',t);await p.waitForTimeout(150);await p.screenshot({path:path.join(out,t+'-'+w+'.png')});if(w===1920){await more(p);const e=p.locator('#ys2 .ys2-pick').last();await e.scrollIntoViewIfNeeded();await p.screenshot({path:path.join(out,t+'-end.png')});}}}
  await clean(p);console.log('PASS singles: '+R.length+' pieces, 38 new');
}
async function back(b){
  const p=await fixture(b,{shop:{earned:99000000}});await open(p);await tap(p,'go','sets');await tap(p,'tab','parts');await more(p);
  const L=await p.locator('#ys2 .ys2-pick').evaluateAll(a=>a.map(n=>n.dataset.val));
  assert(L.length>100&&L.every(k=>/^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)\./.test(k)),'only set pieces, all of them '+L.length);assert(L.includes('cap.manga')&&L.includes('ovtop.crst'));
  if(out)await p.screenshot({path:path.join(out,'back-parts.png')});
  for(let [k,won] of [['cap.press',0],['cap.l3',0]]){
    const q=await p.evaluate(k=>YG.shop.shop2.quote(k),k);assert.equal(q.blocked,'');assert(q.due>0&&q.due===q.list);won=q.due*1000;
    await open(p,k.replace('.',':'));assert.doesNotMatch(await p.locator('#ys2').innerHTML(),/\$\{/);assert.doesNotMatch(await p.locator('#ys2').innerText(),/야고비 창에 띄울 때만|이전 창 전용/);
    if(out)await p.screenshot({path:path.join(out,'back-'+k+'.png')});
    const w=(await shop(p)).earned-(await shop(p)).spent;await tap(p,'buy',k);await tap(p,'accept');const s=await shop(p);
    assert(s.own[k]);assert.equal(s.paid[k][0],won);assert.equal(w-(s.earned-s.spent),won);
  }
  assert.equal((await p.evaluate(()=>YG.shop.shop2.quote('q15.neon'))).blocked,'준비 중 · 아직 살 수 없어요');
  await clean(p);console.log('PASS back: '+L.length+' set pieces on one shelf, 비서 press and l3 bought at the old price');
}
(async()=>{
  const b=await launch();
  try{
    const tasks={shots:async b=>{for(const [w,h] of [[1280,720],[1920,1080],[2560,1440]])await shots(b,w,h);},isolate,mineWear,toggleEvery,wardrobe,money,ret5,ret6,ret7,ret8,back,singles,setAll,tabs,room,names,town,searchTest,goalfx,ovt,moments,edge,benchmark};
    for(const key of process.argv.length>2?process.argv.slice(2):Object.keys(tasks))await tasks[key](b);
  }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
