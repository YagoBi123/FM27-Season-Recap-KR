// GPT-93 W-7. node dev/checks/cases/weight_test.js [live-dir] [--trace] [--details]
// Offline gate always reads actual byte lengths. --trace also discovers any new JS
// loads in Chromium (Playwright, WEIGHT_CHROME optional); all HTTP is intercepted.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const args = process.argv.slice(2);
const live = path.resolve(args.find(a => !a.startsWith('--')) || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
const baseline = process.env.WEIGHT_BASE || path.resolve(live, '../../../../base-6.0.23');
const sizes = path.join(path.dirname(baseline), 'SIZES.txt');
const list = s => s.split(' ');
const file = m => m === 'app' ? 'app.js' : 'mod-' + m + '.js';
// Frozen 6.0.23 byte lengths for the unchanged dependencies too. Sharing current
// sizes on both sides would let an enlarged dependency pass unnoticed. The old
// ybx file is absent from the input; its 51,463 bytes come from SIZES.txt.
const original = {
  app:4025023, art:18936, brief:34954, cardrec:3268, continue:135455, fanchat:854137, find:28241,
  fun:68066, gloss:11726, hubx:17017, inbox:24761, kit:34432, matchday:47101, notes:146968,
  paper:63566, pledge:43663, plot:54725, plugins:6296, prs:83403, qol:77857, rival:49548,
  rooms:87316, sched:59932, shopx:40817, tale:56714, thermo:13540, track:34039, wall:7855,
  words:4667, xfer:32417, ybx:51463, chatlive:17663, cohist:20605, fclines:87172,
  ovuni:5208, pnote:117858, ovmap:22767, uiskin:31002
};
if (fs.existsSync(sizes)) {
  for (const line of fs.readFileSync(sizes,'utf8').split(/\r?\n/)) {
    const m = line.match(/^(?:mod-)?([\w-]+)\.js\s+base\s+(\d+)/);
    if (m && m[1] in original) assert.equal(original[m[1]], +m[2], 'SIZES.txt: ' + m[1]);
  }
}
function old(name) {
  const p = path.join(baseline,file(name));
  if (!fs.existsSync(p)) return original[name];
  const n = fs.statSync(p).size;
  assert.equal(n, original[name], 'unexpected old file: ' + name);
  return n;
}
const read = name => {
  const p = path.join(live,file(name));
  const n = fs.statSync(p).size;
  assert(n > 0 && fs.statSync(p).isFile(), 'empty or missing: ' + p);
  return n;
};
const sum = (names, fn) => Array.from(new Set(names)).reduce((s,k) => s + fn(k), 0);
// Per-window reachability from cold 1920x1080 replays, 24 s after the first
// snapshot (includes scheduled plugins at +20 s). No compression or cross-window cache.
const home = list('app art brief cardrec continue fanchat find fun gloss hubx inbox kit matchday notes paper pledge plot plugins prs qol rival rooms sched shopx tale thermo track wall words xfer ybx');
const chat = list('app art chatlive cohist fanchat fclines hubx ovuni paper plugins shopx ybx');
const note = list('app art ovuni plugins pnote');
const settings = [...home, 'ovmap', 'uiskin'];
// Keep the frozen limits. The lean entry runs in chat, and the main window now
// sends info to the DLL. Charge the relay plus any extra scripts observed against
// an otherwise identical live main window with FM drawing off.
const retained = (...keys) => keys.filter(k=>fs.existsSync(path.join(live,file(k))));
const currentHome = [...home,'capsule','ovck'];
const currentChat = list('ovlean art fanchat fclines fcphase fcstory chatcast fcregs fcsys ovuni shopx talk2 talk3 ybx');
const relay = ['infm','pnote'];
const currentSettings = [...currentHome,'uiskin','stprefs','setv2'];
const lab = list('infm infmprev infmset');
const rows = [
  ['main', '1 Home / no click', home, currentHome],
  ['chat', '2 Live overlay / chat', chat, currentChat],
  ['info', '3 Live info / incremental relay', note, relay],
  ['settings', '4 Settings opened', settings, currentSettings],
  ['lab', '5 Settings + FM options', settings, [...currentSettings,...lab]]
];
function table(traces) {
  let fail = false;
  console.log('| Window | 6.0.23 B | Patched B | Delta B | Status |');
  console.log('|:--|--:|--:|--:|:--|');
  function row(label, prior, current, gate) {
    const d = current - prior, status = !gate ? 'report' : d > 0 ? 'FAIL' : 'PASS';
    if (status === 'FAIL') fail = true;
    console.log('| ' + [label,prior,current,(d > 0 ? '+' : '') + d,status].join(' | ') + ' |');
  }
  const details = [], sets = {};
  for (const [i,[id,label,before,now]] of rows.entries()) {
    const files = sets[id] = new Set([...now, ...traces[id] || []]);
    // Charge the optional fan event even when it did not happen in this 24 s replay.
    // The measured 6.0.23 comparison excludes it. This deliberately uses the tighter cap.
    // Keep the live desktop chat helpers in the budget even with the lean entry.
    if (id === 'chat') for (const k of ['fcevt','chatlive','cohist','talk2co']) files.add(k);
    if (id === 'info') for (const name of retained('pnotepic')) files.add(name);
    row(label,sum(before,old),sum(files,read),i < 3);
    details.push(id + ': ' + [...files].sort().map(k => file(k) + '=' + read(k)).join(' '));
  }
  // Force the rare book into the budget even when the fixture drew a common page.
  row('2b Chat + fan event + goal sequence',sum(chat,old),sum([...sets.chat,...retained('goalseq')],read),true);
  row('3b Info relay + all rare makers',sum(note,old),sum([...sets.info,'pnoterare'],read),true);
  console.log('FM modules: ' + sum(lab,read) + ' B. Card modules in distribution: ' +
    ['pnote',...retained('pnotepic'),'pnoterare'].map(k=>k+'='+read(k)).join(' / ') + ' B.');
  if (args.includes('--details')) console.log(details.join('\n'));
  if (fail) throw Error('6.0.23 normal user JS budget exceeded');
}

function fixture(match,version,infm) {
  const players = home => [1,4,16,16,8,128,1024,1024,2048,4096,16384].map((Position,i) => ({
    id:(home?1:2)*100+i, name:(home?'Bradford ':'QPR ')+(i+1), number:i+1, rating:6.5+i/10,
    condition:90, apps:15, goals:0, shots:i>7?1:0, x:{Position}
  }));
  const hMen=players(true), aMen=players(false), date='2027-10-20', home='Bradford', away='QPR', comp='Championship';
  const m={id:4,date,comp,home,away,hs:0,as:0,mineHome:true,time:'20:'+String(version%60).padStart(2,'0'),
    minute:20,live:true,done:false,playing:'True',highlight:'True',overview:'False',period:'FirstHalf',
    hMen,aMen,hInc:[],aInc:[],hStats:{TotalShots:6,ShotsOnTarget:3,TotalPossession:58,Corners:2,ExpectedGoals:0.81},
    aStats:{TotalShots:3,ShotsOnTarget:1,TotalPossession:42,Corners:1,ExpectedGoals:0.27}};
  return {version,club:home,career:'weight-synthetic',season:'2027/28',gameDate:date,color:'#7a1f2b',league:comp,
    squad:hMen,recent:[],table:[],stats:{league:[]},next:[{date:match?date:'2027-10-27',opp:away,home:true,league:true,comp}],
    liveMatch:match?{match:m,others:[],infm}:null};
}
async function trace(browser,kind,found) {
  const overlay=kind==='chat', labOn=kind==='lab', match=overlay||kind==='match'||kind==='info';
  const infm=labOn||kind==='info', origin='http://127.0.0.1:29331';
  const ctx=await browser.newContext({viewport:{width:1920,height:1080},screen:{width:1920,height:1080},locale:'ko-KR',serviceWorkers:'block'});
  const loaded=new Set(), errors=[];
  let v=0;
  try {
    await ctx.route('**/*', async r => {
      const u=new URL(r.request().url()), api=u.pathname;
      if (u.origin!==origin) return r.abort();
      if (api.startsWith('/api/')) {
        const json=api==='/api/version'?{version:match?++v:1}:api==='/api/live'?fixture(match,match?v:1,infm):
          api==='/api/infm'?{on:infm,words:infm?['info']:[]}:api==='/api/infm/config'?{cfg:{on:infm}}:
          api==='/api/club'?{club:'Bradford'}:{};
        return r.fulfill({json});
      }
      const f=api.slice(1)||'index.html', p=path.join(live,f);
      if (!/^[a-z0-9_-][a-z0-9._-]*$/i.test(f)||!fs.existsSync(p)||!fs.statSync(p).isFile()||!fs.statSync(p).size) {
        if (/\.js$/i.test(f)&&!/^mod-(ystatcfg|unpark)\.js$/.test(f)) errors.push('missing '+f);
        return r.fulfill({status:404,body:''});
      }
      const ext=path.extname(f);
      if (ext==='.js') {
        if (f==='app.js') loaded.add('app');
        else if (/^mod-.+\.js$/.test(f)) loaded.add(f.slice(4,-3));
        else errors.push('unaccounted script '+f);
      }
      return r.fulfill({body:fs.readFileSync(p), contentType:({'.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8'})[ext]||'application/octet-stream'});
    });
    await ctx.addInitScript(({labOn,overlay})=>{
      window.chrome=window.chrome||{}; window.chrome.webview={postMessage:()=>{},addEventListener:()=>{}};
      localStorage.setItem('yagobi.whatsnew','9.9.9'); localStorage.setItem('yagobi.v6.tour','1');
      if (overlay) {
        localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,when:'match'}));
        localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true}));
      }
      if (labOn) localStorage.setItem('yagobi.infm','1');
    },{labOn,overlay});
    const pg=await ctx.newPage();
    pg.on('pageerror',e=>errors.push(String(e)));
    await pg.goto(origin+'/'+(overlay?'?overlay=1':''));
    await pg.waitForFunction(()=>window.__yReady && window.YG?.state?.data?.club==='Bradford');
    await pg.waitForTimeout(24000);
    async function snapshot(id) {
      const body=await pg.evaluate(overlay=>(overlay ? document.querySelector('#ovRoot') : document.body).innerText.trim(),overlay);
      assert(body.length,id+' empty');
      if (id==='chat') assert(body.includes('팬 채팅'),'chat must render');
      if (id==='settings'||id==='lab') assert(await pg.locator('.st-tog').count(),'settings must render');
      const expected=id==='match'?['app','chatlive','cohist','talk2co']:rows.find(r=>r[0]===id)[3];
      for(const k of expected) assert(loaded.has(k),id+' did not load '+k);
      if(id==='chat') assert(!loaded.has('app'),'lean chat loaded the full desktop entry');
      for(const k of ['noteview','infmcoin','captionview','ftcard','fjcard','miniwin','seasonpages'])
        assert(!loaded.has(k),id+' unexpected '+k);
      for(const k of lab) assert.equal(loaded.has(k),id==='lab'||(id==='info'&&k==='infm'),id+' lab gate: '+k);
      // Live desktop views still use the player table and match pages.
      if(!match||overlay) for(const k of ['pptab','ppview','ppfotmob','sttools'])
        assert(!loaded.has(k),id+' unexpected '+k);
      if(id==='main') for(const k of ['pnote','pnotepic','pnoterare','noteview','fcphase','fclines','autoarrange','ovmode','stprefs'])
        assert(!loaded.has(k),'cold start loaded '+k);
      assert.deepEqual(errors,[],id);
      found[id]=Array.from(loaded);
      console.log('TRACE '+id+': '+loaded.size+' JS files, '+sum(loaded,read)+' B');
    }
    if (!labOn) await snapshot(kind);
    if (!match) {
      await pg.evaluate(()=>document.getElementById('notiBtn').click());
      await pg.waitForSelector('.st-tog',{state:'attached'});
      await pg.waitForTimeout(1200);
      if(labOn) {
        await pg.evaluate(()=>{document.querySelector('#st-infmset').open=true;});
        await pg.waitForTimeout(1700);
      }
      await snapshot(labOn?'lab':'settings');
    }
  } finally {await ctx.close();}
}
(async()=>{
  const traces={};
  if (args.includes('--trace')) {
    const browser=await require('playwright').chromium.launch({
      executablePath:process.env.WEIGHT_CHROME||undefined,headless:true,
      args:['--disable-background-networking','--disable-component-update','--disable-sync','--disable-breakpad']
    });
    try {
      for(const group of [['main','chat'],['match','info','lab']]) await Promise.all(group.map(k=>trace(browser,k,traces)));
      traces.info=traces.info.filter(k=>!traces.match.includes(k));
    } finally {await browser.close();}
  }
  table(traces);
  console.log('OK weight');
})().catch(err=>{console.error(err);process.exitCode=1;});
