// node dev/checks/cases/top8_test.js ai/SeasonRecapAI/live 28701 [deck|shop|goals|core|wallet]
'use strict';
const run = require('./yb_cup.cjs');
const A = require('node:assert/strict');

async function test(fn, beforeModules) {
  return run(async function top8(page, assert) {
    await page.evaluate(() => new Promise((resolve, reject) => {
      YG.loadMod('top8', () => YG.mods.top8.ready().then(resolve, reject), reject);
    }));
    await fn(page, assert);
  }, {bradford:true, beforeModules});
}
module.exports = test;
if (require.main === module) (async () => {
  const only = process.argv[4];
  const groups = ['deck','goals','shop','core','wallet'];
  for (const group of only ? [only] : groups) {
    A.ok(groups.includes(group));
    const scenario = require('./t8' + group + '.cjs');
    await test(scenario, scenario.beforeModules);
    console.log('PASS', group);
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
