// node dev/checks/recap_stage_test.cjs — exercise the actual web helpers without a running game.
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const read = f => fs.readFileSync(path.resolve(__dirname, '../..', edition, f), 'utf8');
  const app = read('live/app.js'), css = read('live/app.css');
  const ctx = { state: {} };
  vm.runInNewContext(app.slice(app.indexOf('  function seasonSortKey('), app.indexOf('  function trophyRoomView(')), ctx);
  const host = { dataset: {}, removeAttribute(k) { if (k === 'data-recap-stage') delete this.dataset.recapStage; } };
  const source = read('src/SeasonReview.Core/RecapStage.cs');
  const cases = source.split('return key switch')[1].split('_ => null')[0].split('=>');
  ['scrap','office','digital'].forEach((expected,i) => {
    for (const [,name] of cases[i].matchAll(/"([^"]+)"/g)) assert.equal(ctx.recapVenue(name),expected,name);
  });
  for (const [name, expected] of [['Sky Bet League Two','scrap'], ['잉글랜드 4부 리그','scrap'],
    ['6부','scrap'], ['12부','scrap'], ['3부','office'], ['EFL League One','office'],
    ['K리그 2','office'], ['K리그 1','digital'], ['2. Bundesliga','office'],
    ['Premier League 2',''], ['', ''], [null,'']]) {
    assert.equal(ctx.recapVenue(name), expected, name);
    ctx.recapStage(host, name, {});
    assert.equal(host.dataset.recapStage, expected && expected !== 'digital' ? expected : undefined);
  }
  const d = { season:'2030/31', division:'Premier League', careerSeasons:[
    {season:'2028/29',division:'Championship',outcome:'승격'},
    {season:'2029/30',division:'챔피언십',outcome:'승격'},
    {season:'2027/28',division:'League Two',outcome:'승격'},
    {season:'2031/32',division:'League Two'},
    {season:'2026/27',division:'Other'}
  ]};
  assert.match(ctx.recapTrail(d), /스크랩 → 사무실 → 디지털/);
  ctx.recapStage(host, 'League Two', d);
  assert.equal(host.dataset.recapStage, 'scrap');
  ctx.state.recapDigital = true;
  assert.equal(ctx.recapTrail(d), '');
  ctx.recapStage(host, 'League Two', d);
  assert.equal(host.dataset.recapStage, undefined);

  function luminance(hex) {
    const rgb = hex.match(/[0-9a-f]{2}/g).map(s => parseInt(s,16)/255)
      .map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  }
  for (const stage of ['scrap','office']) {
    const vars = css.split('#view-review[data-recap-stage='+stage+'] .da-home {')[1].split('}')[0];
    const palette = Object.fromEntries([...vars.matchAll(/--da-([a-z]+):#([0-9a-f]{6})/g)].map(([,k,v]) => [k,luminance(v)]));
    let minimum = 21;
    for (const ink of ['text','dim','gold','win','loss']) for (const background of ['card','tint','soft']) {
      const [light,dark] = [palette[ink],palette[background]].sort((a,b)=>b-a);
      minimum = Math.min(minimum,(light+.05)/(dark+.05));
    }
    assert.ok(minimum >= 4.5, stage+' minimum contrast '+minimum);
    console.log(edition,stage,'minimum contrast',minimum.toFixed(2));
  }
}
