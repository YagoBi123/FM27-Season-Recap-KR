// comp-day-v1: the 대회 큰 세트 page of the coin shop: price, what comes off it, the switches, the receipts, and that nothing is cut at three sizes.
// usage: node comp_shop_test.js [picture folder]     (env LIVE = live folder)
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), Module = require('module');
const file = path.join(__dirname, 'shop2_test.js'), src = fs.readFileSync(file, 'utf8'), m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(__dirname);
m._compile(src.slice(0, src.lastIndexOf('(async()=>{')) + '\nmodule.exports={launch,fixture,open,tap,sel};', file);
const { launch, fixture, open, tap, sel } = m.exports, OUT = process.argv[2];
const ready = p => p.evaluate(() => new Promise(r => YG.loadMod('compday', () => { const C = YG.mods.compday; Object.values(C.COMP).forEach(c => { C.READY[c[2]] = 1; }); r(); })));
const book = p => p.evaluate(() => { const s = YG.shop.__x.shop(); return { left: (s.earned - s.spent) / YG.shop.__x.CUR.per, own: !!s.own['comp.all'], paid: s.paid && s.paid['comp.all'] && s.paid['comp.all'][0] / YG.shop.__x.CUR.per, cfg: JSON.parse(localStorage.getItem('yagobi.comp.cfg') || '{}'), mirror: localStorage.getItem('yagobi.comp.own') }; });
const fit = p => p.evaluate(() => { const bad = [], box = document.querySelector('#ys2 .cps'), W = box.parentElement.clientWidth; if (box.scrollWidth > W + 1) bad.push('wide'); box.querySelectorAll('p,span,b,em,small,button').forEach(e => { const r = e.getBoundingClientRect(); if (!r.width) return; if (parseFloat(getComputedStyle(e).fontSize) < 12) bad.push('small ' + e.textContent); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') bad.push('cut ' + e.textContent); }); return bad; });
(async () => {
  const b = await launch();
  try {
    const rich = { earned: 90000000, spent: 0, own: { 'ovset.isle': 1, 'ovgoal.nova': 1 }, paid: { 'ovset.isle': [15000000, 5], 'ovgoal.nova': [3400000, 6] }, eq: {} };
    // not all looks in the build: nothing is offered
    let p = await fixture(b, { shop: rich }); await p.evaluate(() => new Promise(r => YG.loadMod('compday', () => { YG.mods.compday.READY.sci = 0; r(); }))); await open(p, ''); await p.waitForFunction(() => YG.mods.compset); assert.equal(await p.locator('.cps-ban').count(), 0); await open(p, 'comp'); await p.waitForSelector('.cps'); assert.ok(await p.locator(sel('cp-buy', 'all')).isDisabled()); await p.close();
    p = await fixture(b, { shop: rich, width: 1920, height: 1080 }); await ready(p); await open(p, ''); await p.waitForSelector('.cps-ban'); assert.match(await p.locator('.cps-ban').innerText(), /첫날만 무료[\s\S]*26,600 Y/); if (OUT) await p.screenshot({ path: OUT + '/shop-home.png' });
    await open(p, 'comp'); await p.waitForSelector('.cps');
    assert.match(await p.locator('.cps-pay').innerText(), /26,600 Y[\s\S]*18,400 Y/); assert.deepEqual(await fit(p), []); if (OUT) await p.screenshot({ path: OUT + '/comp-1920.png' });
    await tap(p, 'cp-all'); await p.locator(sel('cp-one', 'ucl')).click(); assert.deepEqual((await book(p)).cfg.off, { ucl: 1 }); await p.locator(sel('cp-group', 'cup')).click(); assert.equal(Object.keys((await book(p)).cfg.off).length, 6);
    await p.locator(sel('cp-group', 'cup')).click(); await p.locator(sel('cp-one', 'ucl')).click(); assert.deepEqual((await book(p)).cfg.off, {});
    await tap(p, 'cp-buy', 'all'); if (OUT) await p.screenshot({ path: OUT + '/comp-confirm.png' }); await tap(p, 'cancel'); assert.equal((await book(p)).own, false);
    await tap(p, 'cp-buy', 'all'); await tap(p, 'accept'); let s = await book(p); assert.equal(s.own, true); assert.equal(s.left, 90000 - 26600); assert.equal(s.paid, 26600); assert.equal(s.cfg.on, 1); assert.match(s.mirror, /"Bradford City/);
    assert.equal(await p.locator('.cps u').count(), 0, 'buyers never see 첫날만 무료'); if (OUT) await p.screenshot({ path: OUT + '/comp-own.png' });
    assert.ok(!(await p.evaluate(() => YG.shop.__x.shop().compLinks.length !== 2)), 'two receipts tied');
    await tap(p, 'go', 'ledger'); const L = await p.locator('.ys2-books').innerText(); assert.match(L, /대회 큰 세트/); assert.equal(await p.locator(sel('refund', 'ovset.isle')).count(), 0, 'a receipt that came off the price is not refunded too'); assert.equal(await p.locator(sel('refund', 'ovgoal.nova')).count(), 0);
    await p.evaluate(() => localStorage.setItem('yagobi.comp.cfg', '{"on":1}')); await open(p, 'comp'); await tap(p, 'cp-all'); assert.equal((await book(p)).cfg.on, 0); assert.deepEqual(await p.evaluate(() => TEST_ERRORS), []); await p.close();
    // one competition by itself: its own price, no refund, and it comes off the big set; the Premier League is the overlay set isle
    p = await fixture(b, { shop: { earned: 90000000, spent: 0, own: {}, paid: {}, eq: { ovset: 'base' } }, width: 1600, height: 900 }); await ready(p); await open(p, 'comp'); await p.waitForSelector('.cps');
    await tap(p, 'cp-buy', 'liga'); await tap(p, 'accept'); s = await book(p); assert.equal(s.left, 81000); assert.equal(s.cfg.on, 1);
    assert.equal(await p.evaluate(() => YG.mods.compday.owned(YG.state.data, 'liga') && !YG.mods.compday.owned(YG.state.data, 'bund')), true);
    await tap(p, 'cp-buy', 'epl'); await tap(p, 'accept'); s = await book(p); assert.equal(s.left, 66000);
    assert.deepEqual(await p.evaluate(() => { const s = YG.shop.__x.shop(); return [!!s.own['ovset.isle'], s.eq.ovset, YG.mods.compday.owned(YG.state.data, 'epl')]; }), [true, 'base', true]);
    assert.match(await p.locator('.cps-pay').innerText(), /21,000 Y/); assert.deepEqual(await fit(p), []); if (OUT) await p.screenshot({ path: OUT + '/comp-one.png' });
    await tap(p, 'cp-buy', 'all'); await tap(p, 'accept'); s = await book(p); assert.equal(s.left, 45000); assert.equal(s.own, true); await tap(p, 'go', 'ledger'); assert.match(await p.locator('.ys2-books').innerText(), /라리가/); assert.deepEqual(await p.evaluate(() => TEST_ERRORS), []); await p.close();
    // too few coins, a save that fails
    p = await fixture(b, { shop: { earned: 1000000, spent: 0, own: {}, paid: {}, eq: {} }, width: 1280, height: 720 }); await ready(p); await open(p, 'comp'); await p.waitForSelector('.cps'); assert.ok(await p.locator(sel('cp-buy', 'all')).isDisabled()); assert.match(await p.locator('.cps-pay').innerText(), /45,000 Y[\s\S]*44,000 Y 부족/); assert.deepEqual(await fit(p), []); if (OUT) await p.screenshot({ path: OUT + '/comp-1280.png' }); await p.close();
    p = await fixture(b, { shop: { earned: 90000000, spent: 0, own: {}, paid: {}, eq: {} }, width: 2560, height: 1440 }); await ready(p); await open(p, 'comp'); await p.waitForSelector('.cps'); assert.deepEqual(await fit(p), []); if (OUT) await p.screenshot({ path: OUT + '/comp-2560.png' });
    await p.evaluate(() => { FAIL_SAVE = true; }); await tap(p, 'cp-buy', 'all'); await tap(p, 'accept'); s = await book(p); assert.equal(s.own, false); assert.equal(s.left, 90000); await p.close();
    console.log('PASS 대회 큰 세트');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
