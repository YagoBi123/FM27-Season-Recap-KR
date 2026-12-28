// moment-band-v1: which coin-shop scenes appear, their size and their first place, on the 테마 · 장면 page.
// usage: node dev/checks/cases/moment_set_test.js [live dir] [folder for pictures]
const fs = require('fs'), path = require('path'), assert = require('assert'), { chromium } = require('playwright');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), shots = process.argv[3];
const PAGE = `<!doctype html><html><body><button id="b" style="position:fixed;right:10px;top:4px">o</button><script>
window.chrome={webview:{postMessage(){}}};window.posts=[];
let cfg={on:true,goallook:'h',lookv:1,pieces:{board:{on:true},goal:{on:true}},ui:{quick:true,mooff:'win'}};
window.fetch=(u,o)=>{if(o&&o.method==='POST'){const b=JSON.parse(o.body);posts.push(b);cfg=JSON.parse(o.body);['resetSize','resetPlace'].forEach(k=>delete cfg[k]);return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true,moved:[]})});}
  return Promise.resolve({ok:true,json:()=>Promise.resolve(Object.assign({moved:[],sizes:{}},JSON.parse(JSON.stringify(cfg))))});};
window.YG={mods:{},ovck:{rows:['on'],lines:()=>8,is:()=>true,set(){},count:()=>1,allOff(){},back(){},flash(){},cur:()=>'m',opt(){},reset(){},moveAll(){},prev:()=>null,settings(){}}};
</script></body></html>`;
(async () => {
  const b = await chromium.launch(); let n = 0; const ok = s => console.log('ok ' + (++n) + ' ' + s);
  const open = async (w, h, worn) => { const p = await b.newPage({ viewport: { width: w, height: h } });
    await p.route('http://ck.test/', r => r.fulfill({ contentType: 'text/html', body: PAGE })); await p.goto('http://ck.test/');
    await p.evaluate(x => { if (x) localStorage.setItem('yagobi.moments', x); else localStorage.removeItem('yagobi.moments'); }, worn);
    await p.addScriptTag({ content: fs.readFileSync(path.join(live, 'mod-ovck.js'), 'utf8') });
    await p.evaluate(src => { YG.loadMod = (name, done) => { if (name !== 'ovstudio') return; if (!YG.mods[name]) (0, eval)(src); done(); }; }, fs.readFileSync(path.join(live, 'mod-ovstudio.js'), 'utf8')); await p.evaluate(() => YG.mods.ovck.toggleMc(document.getElementById('b'), 'mo')); await p.waitForTimeout(300); await p.waitForTimeout(60); return p; };
  const last = p => p.evaluate(() => posts[posts.length - 1]), on = p => p.$$eval('[data-ovkmo].on', a => a.map(x => x.dataset.ovkmo).join()),
    list = async p => { await p.click('[data-ovstab="see"]'); await p.click('.ovs-gn[data-ovsopen="season"]'); }, place = async p => { await p.click('[data-ovstab="place"]'); await p.waitForSelector('[data-ovkmr]'); };
  let p = await open(1280, 720, ''); assert.ok(await p.$eval('.ovs-r [data-ovsmo]', e => e.disabled)); ok('no scene worn: the switch waits');
  p = await open(1280, 720, 'win-scarf cup-lift'); await list(p); assert.equal(await on(p), 'cup,mom,save,big,kick,rank,wall'); ok('a kind switched off on the scene itself is off here');
  await p.click('[data-ovkmo="save"]'); await p.waitForTimeout(250); let c = await last(p); assert.deepEqual([c.ui.mooff, c.ui.quick, c.pieces.goal.on, c.on], ['win,save', true, true, true]); ok('switch off: only ui.mooff changes');
  await p.click('[data-ovkmo="win"]'); await p.waitForTimeout(250); assert.equal((await last(p)).ui.mooff, 'save'); ok('switch on again');
  await p.click('[data-ovkmo="kick"]'); await p.waitForTimeout(250); assert.equal((await last(p)).ui.mooff, 'save,kick'); await p.click('[data-ovkmo="kick"]'); await p.waitForTimeout(250); assert.equal((await last(p)).ui.mooff, 'save'); ok('kick-off and red card apart from the table');
  await place(p); await p.click('[data-ovkmz="s"]'); await p.waitForTimeout(250); c = await last(p); assert.deepEqual([c.ui.mosize, c.ui.mooff], ['s', 'save']); ok('size');
  await p.click('[data-ovkmr]'); await p.waitForTimeout(250); c = await last(p); assert.deepEqual([c.resetPlace, c.resetSize], [['mocup', 'mowin', 'mosave', 'morank'], ['mocup', 'mowin', 'mosave', 'morank']]); ok('first place and size');
  for (const [w, h] of [[1280, 720], [1920, 1080], [2405, 1392]]) {
    p = await open(w, h, 'win-scarf'); await p.$eval('[data-ovkmr]', e => e.scrollIntoView({ block: 'end' }));
    const cut = q => p.$$eval(q, a => a.filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > 48 || parseFloat(getComputedStyle(e).fontSize) < 12).map(e => e.textContent)); assert.deepEqual(await cut('[data-ovkmz],[data-ovkmr]'), []);
    await list(p); assert.equal(await p.$$eval('[data-ovkmo]', a => a.filter(e => e.getBoundingClientRect().right > innerWidth || e.scrollWidth > e.clientWidth + 1).length), 0);
    if (shots) await p.screenshot({ path: path.join(shots, 'set-' + w + '.png') });
  }
  ok('nothing cut or under 12 px at 1280, 1920 and 2405'); await b.close(); console.log('ALL PASS ' + n);
})().catch(e => { console.error(e); process.exit(1); });
