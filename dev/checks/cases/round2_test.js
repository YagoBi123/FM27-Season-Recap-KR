// node dev/checks/cases/round2_test.js ai/SeasonRecapAI/live 28701 [watch|judge|puzzle|cup|core|wallet|overlay]
'use strict';
const run = require('./yb_cup.cjs');
const assert = require('node:assert/strict');
const parts = ['watch','judge','puzzle','cup','core','wallet','overlay'];

async function setup(page) {
  await page.evaluate(() => new Promise((ok,fail) => YG.loadMod('round2', () =>
    YG.mods.round2.ready().then(ok,fail),fail)));
}
module.exports = setup;
if (require.main === module) (async()=>{
  for (const key of process.argv[4] ? [process.argv[4]] : parts) {
    assert.ok(parts.includes(key));
    const scenario = require('./r2'+key+'.cjs');
    await run(async function round2(page,a){
      await setup(page);
      await scenario(page,a);
    },{bradford:true,beforeModules:scenario.beforeModules});
    console.log('PASS',key);
  }
})().catch(err=>{ console.error(err);process.exitCode=1; });
