'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const data = require('../../livetest/live_desk8_bfd.json');
Object.defineProperty(global, 'localStorage', { value: { getItem() {} }, configurable: true });

for (const edition of ['basic/SeasonRecap', 'ai/SeasonRecapAI']) {
  global.window = { YG: { mods: {}, esc: s => String(s).replace(/</g, '&lt;'), parseMoney: s => parseFloat(s) } };
  global.document = { getElementById() {}, addEventListener() {} };
  for (const file of ['mod-warroom.js', 'mod-feeread.js'])
    require(path.resolve(__dirname, '../../..', edition, 'live', file));
  const { calculate, summary } = window.YG.mods.feeread;
  const original = JSON.stringify(data.market);
  const book = calculate(data);
  assert.equal(JSON.stringify(data.market), original);
  assert.deepEqual(book.rows.map(r => [r.kind, r.fee]), [
    ['임대', '미확인'], ['완전 이적', '£8.5M'], ['완전 이적', '£12M'], ['자유 계약', '없음']
  ]);
  assert.match(book.rows[0].tip, /무료인지 알 수 없어/);
  assert.match(book.rows[3].tip, /주급과 계약금/);
  assert.equal(book.total, 20500000);
  assert.match(summary(book, true), /Mason Okafor £8\.5M \+ Harvey Morton £12M = .*£20\.5M/);
  assert.doesNotMatch(summary(book, true), /Pike|Walker/);
  const alt = calculate({ market: { paid: '£89M', arrivalsTotal: '£44M', arrivals: [
    null, { player: '비공개' }, { player: '미확인', loan: true, amount: -1 },
    { player: '텍스트', fee: '£1M' }, { player: '<loan>', loan: true, amount: '1200', maxFee: 12000 }
  ] } });
  assert.deepEqual(alt.rows.map(r => r.fee), ['미확인', '미확인', '£1M', '£1,200']);
  assert.equal(alt.total, 1200);
  assert.match(summary(alt, true), /&lt;loan>/);
  const won = { player: '영입', amount: 10000, fee: '2,000만 원' };
  assert.equal(calculate({ market: { arrivals: [won], arrivalsTotal: won.fee } }).label, won.fee);
  assert.equal(calculate({ market: { arrivals: Array(40).fill(won), arrivalsTotal: '9억 원', transferBudget: '20000000원', transferBudgetRaw: 10000 } }).label, '8억 원');
  assert.equal(calculate({}).rows.length, 0);
  assert.equal(calculate({ market: { arrivals: [{ player: 'A', free: true }] } }).label, '');
}
console.log('feeread OK');
