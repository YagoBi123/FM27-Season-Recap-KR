// Two same-origin windows, two simultaneous checkouts, one actual ledger debit.
'use strict';
module.exports = async function wallet(page, assert) {
  const sibling = await page.context().newPage();
  const errors = [];
  sibling.on('pageerror',e=>errors.push(e.message));
  sibling.setDefaultTimeout(12000);
  await require('./t8shop.cjs').seed(page);
  const initial = await page.evaluate(()=>YG.ybx_.wallet());
  const open = async p => {
    await p.waitForFunction(()=>window.YG?.state.data?.club && YG.mods.yg5);
    await p.evaluate(()=>new Promise((done,fail)=>YG.loadMod('top8',()=>YG.mods.top8.open('pair').then(done,fail),fail)));
    await p.locator('#t8-stage[data-page="pair"]').waitFor();
  };
  const stored = p=>p.evaluate(()=>{
    const x = YG.shop.__x, bucket = YG.loadJson(x.bridge.key(),null);
    const s = x.bridge.shared() ? bucket : bucket.shop;
    return {wallet:s.earned-s.spent, pairs:Object.values(s.x3?.t8 || {}).filter(x=>x.kind==='pair').length,
      receipts:(s.x3?.log || []).filter(x=>x.k==='t8.pair').length};
  });
  try {
    await sibling.goto(page.url());
    await open(sibling);
    await open(page);
    const checkout = async p => {
      const b = p.locator('[data-t8buy=pair]');
      assert.ok(await b.isEnabled());
      await b.click();
      await p.waitForFunction(()=>!!document.querySelector('#t8-stage .t8-status')?.textContent);
    };
    await Promise.all([checkout(page),checkout(sibling)]);
    const expected = {wallet:initial-800000,pairs:1,receipts:1};
    assert.deepEqual(await stored(page),expected);
    assert.deepEqual(await stored(sibling),expected);
    await sibling.close();
    await page.reload();
    await open(page);
    assert.ok(await page.locator('.tc-owned').isVisible());
    assert.deepEqual(await stored(page),expected);
    assert.deepEqual(errors,[]);
  } finally { if (!sibling.isClosed()) await sibling.close(); }
};
