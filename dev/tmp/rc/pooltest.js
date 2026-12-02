// v5.19 scouting pool: screenshots + checks. Usage: node pooltest.js [width] [theme] [scale] [mode]
const { chromium } = require('playwright'); const fs = require('fs');
const base = JSON.parse(fs.readFileSync('/home/claude/work/livetest/live.json', 'utf8')); delete base.liveMatch;
const W = +(process.argv[2] || 1600), TH = process.argv[3] || 'dark', SC = +(process.argv[4] || 1), MODE = process.argv[5] || '';
if (MODE === 'noshort') delete base.scouting;
if (MODE === 'none') { delete base.scouting; delete base.scouted; delete base.scoutSearch; }
if (MODE === 'old') { delete base.scouted; delete base.scoutSearch; }
const kill = "document.querySelectorAll('#toasts,.celebrate,.tw-ov:not(.sc-ov),.wn-ov,.toast').forEach(x=>x.remove())";
const SIM = `(() => { const Y=window.YG, S=Y.state, d0=S.data, P=Y.mods.pool; if(!P) return 'nomod'; localStorage.removeItem(Y.careerKey(d0,'scpool'));
 const dates=['2028-09-01','2028-09-20','2028-10-10','2028-10-27'];
 Y.saveJson(Y.careerKey(d0,'scsearch'),[{name:'윙어 · 스피드스타',q:{pos:'W',t:{},c:{u23:'p'},vmax:0,wmax:0,nat:''}},{name:'센터백 · 장신',q:{pos:'CB',t:{},c:{tall:'m'},vmax:0,wmax:0,nat:''}}]);
 for (let i=0;i<dates.length;i++){ const d=JSON.parse(JSON.stringify(d0)); d.gameDate=dates[i];
   if(i<3){ if(d.scoutSearch) d.scoutSearch=d.scoutSearch.slice(0,8+i*3); if(d.scouted) d.scouted=d.scouted.slice(0,3+i*2); }
   (d.scoutSearch||[]).forEach((p,j)=>{ if(j%3==0){ const f=1+0.15*i; p.valueMin='£'+(8*f).toFixed(1)+'M'; p.valueMax='£'+(30*f).toFixed(1)+'M'; } });
   if(i==3 && d.scouting) d.scouting=d.scouting.slice(1);
   if(i>=2 && d.scoutSearch && d.scoutSearch[4]) d.scoutSearch[4].club='Bayern';
   S.data=d; S.scM=null; try{ P.tick(d);}catch(e){ return 'ERR '+e.message+e.stack; } }
 S.data=d0; S.scM=null; S.poolA=null; S.scTab='pool'; Y.renderScout(d0); const A=P.load(d0); return 'ok players '+Object.keys(A.p).length+' log '+A.log.length; })()`;
(async () => {
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: W, height: 1000 }, deviceScaleFactor: SC }), errs = [];
  pg.on('pageerror', e => errs.push(String(e).slice(0, 300))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  const serve = r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(r.request().url().includes('/api/version') ? { version: base.version, report: true } : base) });
  await pg.route('**/api/live*', serve); await pg.route('**/api/version*', serve);
  await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','x')}catch(e){}");
  await pg.addInitScript("document.addEventListener('DOMContentLoaded',function(){var s=document.createElement('style');s.textContent='#updateBox{display:none!important}';document.head.appendChild(s)})");
  await pg.goto('http://127.0.0.1:27027/'); await pg.waitForTimeout(3000);
  if (TH !== 'dark') await pg.evaluate(t => { document.documentElement.setAttribute('data-theme', t); document.body.setAttribute('data-theme', t); }, TH);
  await pg.evaluate(kill); await pg.keyboard.press('Escape'); await pg.keyboard.press('s'); await pg.waitForTimeout(800); await pg.evaluate(kill);
  const tag = W + '_' + TH + (MODE ? '_' + MODE : '');
  const shot = async n => { await pg.waitForTimeout(500); await pg.evaluate(kill); await pg.screenshot({ path: '/tmp/rc/pl_' + n + '_' + tag + '.png', fullPage: true }); };
  const click = async s => { const e = await pg.$(s); if (e) { await e.click(); return true; } console.log('missing', s); return false; };
  await shot('rank');
  await click('[data-sctab="pool"]'); await pg.waitForTimeout(1500);
  console.log('sim', await pg.evaluate(SIM)); await pg.waitForTimeout(800); await shot('pool');
  console.log('hscroll', await pg.evaluate("document.documentElement.scrollWidth>window.innerWidth+1"), 'rows', await pg.evaluate("document.querySelectorAll('.pl-row').length"), 'ev', await pg.evaluate("document.querySelectorAll('.pl-ev').length"));
  const clip = await pg.evaluate(`[...document.querySelectorAll('#view-scout *')].filter(e=>{const r=e.getBoundingClientRect(); const p=document.getElementById('view-scout').getBoundingClientRect(); return r.width>0 && (r.right>p.right+2)}).slice(0,5).map(e=>e.className)`); console.log('overflow', clip);
  if (await click('[data-plsort="trend"]')) await shot('trend');
  if (await click('[data-scsrc="mem"]')) { await shot('mem'); await click('[data-scsrc="mem"]'); }
  if (await click('.pl-pr[data-plpos="W"]')) await shot('posW');
  await click('[data-plpos="ALL"]');
  if (await click('.pl-sv')) await shot('preset');
  await click('[data-sctab="kw"]'); await shot('kw');
  await click('[data-sctab="board"]'); await shot('board');
  await click('[data-sctab="rank"]'); await shot('rank2');
  await click('[data-sctab="pool"]'); await pg.waitForTimeout(600);
  if (await click('.pl-row')) { await shot('drawer'); await pg.keyboard.press('Escape'); }
  console.log('ERR', JSON.stringify(errs)); await b.close();
})();
