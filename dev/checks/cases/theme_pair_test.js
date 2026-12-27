// theme-pair-v1: choosing 구단 다큐 asks once whether to wear its overlay set: worn = silent, owned = 함께 입기, not owned = the way to the shop. Also docu-ep-v1 (the episode number).
// usage: node theme_pair_test.js [picture folder]     (env LIVE = live folder)
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), Module = require('module');
const file = path.join(__dirname, 'shop2_test.js'), src = fs.readFileSync(file, 'utf8'), m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
m._compile(src.slice(0, src.lastIndexOf('(async()=>{')) + '\nmodule.exports={launch,fixture,open,tap,sel};', file);
const { launch, fixture } = m.exports, OUT = process.argv[2];
const shop = (own, eq) => ({ earned: 90000000, spent: 0, own, paid: own['ovset.docu'] ? { 'ovset.docu': [15000000, 5] } : {}, eq });
const choose = (p, id) => p.evaluate(id => new Promise(r => YG.loadMod('uiskin', () => { document.documentElement.setAttribute('data-uiskin', id); YG.mods.uiskin.pair(id); setTimeout(r, 1600); })), id);
const fits = p => p.evaluate(() => { const r = document.querySelector('#uskPair').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; });
(async () => {
  const b = await launch();
  try {
    let p = await fixture(b, { shop: shop({ 'ovset.docu': 1 }, { ovset: 'base' }), width: 1600, height: 900 });
    await choose(p, 'claude-classic'); assert.equal(await p.locator('#uskPair').count(), 0, 'a theme without a set stays silent');
    await choose(p, 'claude-docu'); assert.match(await p.locator('#uskPair').innerText(), /함께 입을까요[\s\S]*함께 입기[\s\S]*테마만 쓰기/); assert.ok(await fits(p)); if (OUT) await p.screenshot({ path: OUT + '/pair-own.png' });
    await p.click('[data-pair=wear]'); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => YG.shop.__x.shop().eq.ovset), 'docu'); assert.match(await p.locator('#uskPair').innerText(), /함께 입었어요/);
    await choose(p, 'claude-docu'); assert.equal(await p.locator('#uskPair').count(), 0, 'already worn: silent'); assert.deepEqual(await p.evaluate(() => TEST_ERRORS), []); await p.close();
    p = await fixture(b, { shop: shop({}, { ovset: 'base' }), width: 760, height: 700 });
    await choose(p, 'claude-docu'); assert.match(await p.locator('#uskPair').innerText(), /상점에서 보기, 15,000 Y/); assert.ok(await fits(p)); if (OUT) await p.screenshot({ path: OUT + '/pair-shop.png' });
    await p.click('[data-pair=no]'); assert.equal(await p.locator('#uskPair').count(), 0); assert.equal(await p.evaluate(() => YG.shop.__x.shop().eq.ovset), 'base');
    await choose(p, 'claude-docu'); await p.click('[data-pair=shop]'); await p.waitForSelector('#ys2'); await p.waitForTimeout(500); assert.match(await p.locator('#ys2').innerText(), /구단 다큐/); assert.deepEqual(await p.evaluate(() => TEST_ERRORS), []);
    await p.close(); console.log('PASS theme pair');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
