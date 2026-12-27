'use strict';
// rec-out-v1: 선수 기록 / 경기 기록 switched on in '모든 오버레이 설정' inside FM leave the fan chat; undone they are back, but only what was taken out there.
// node dev/checks/cases/rec_out_test.js [live dir]
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const folder = process.argv[2] || 'ai/SeasonRecapAI/live';
(async () => {
  async function page(fanchat, host = true) {
    let now = 1800000000000, rec, urls = []; const store = new Map([['yagobi.fanchat', JSON.stringify(fanchat)]]);
    const m = { home: 'North', away: 'South', date: '2027-10-20', live: true, time: '60:59', period: 'SecondHalf', playing: 'True', hs: 1, as: 0, hMen: [], hBench: [], aMen: [], aBench: [] };
    const d = { club: 'North', gameDate: m.date, liveMatch: { match: m, infm: true }, next: [], squad: [] };
    const Y = { mods: {}, state: {}, cleanName: s => s, lastName: s => s, mcMinute: () => 61, spoilSc: () => ({ wait: false }), loadJson: () => null, raceLive: () => null, cancelledGoal: () => false, ov3: { gsTrack: () => null, gxTrack: () => null, mcId: () => 'x', gsLive: () => null } };
    vm.runInNewContext(fs.readFileSync(path.join(folder, 'mod-infm.js'), 'utf8'), { window: { YG: Y, addEventListener() {}, chrome: host ? { webview: {} } : undefined }, TextEncoder, setInterval: () => 1, clearInterval() {},
      Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } },
      localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
      fetch: async (u, o = {}) => { if (o.method !== 'POST') urls.push(u); return { ok: true, status: 200, json: async () => ({ on: true, words: ['board'], rec }) }; } });
    const go = async r => { rec = r; for (let i = 0; i < 2; i++) { now += 3100; Y.mods.infm.tick(d); await new Promise(x => setImmediate(x)); await new Promise(x => setImmediate(x)); } };
    return { go, chat: () => JSON.parse(store.get('yagobi.fanchat')), set: v => store.set('yagobi.fanchat', JSON.stringify(v)), url: () => urls.at(-1) };
  }
  let n = 0; const is = (got, want, why) => { assert.deepEqual(got, want, why); n++; };
  let p = await page({ on: true, ovn: 17 });
  await p.go(undefined); is(p.chat(), { on: true, ovn: 17 }, 'nothing asked'); assert.match(p.url(), /cpp=1/);
  await p.go({ n: 1, pp: true }); is(p.chat(), { on: true, ovn: 17, pp: false }, 'taken out, the rest stays'); assert.match(p.url(), /cpp=0/); n++;
  p.set({ on: true, pp: true }); await p.go({ n: 1, pp: true }); is(p.chat().pp, true, 'one turn counts once: put back in the settings meanwhile');
  await p.go({ n: 2, pp: true, info: true }); is([p.chat().pp, p.chat().rec], [false, false], 'both');
  await p.go({ n: 3, pp: false, info: true }); is([p.chat().pp, p.chat().rec], [true, false], 'one back');
  p = await page({ on: true, pp: false }); await p.go({ n: 5, pp: true }); await p.go({ n: 6, pp: false }); is(p.chat(), { on: true, pp: false }, 'was not in the chat before, so it is not put there');
  p = await page({ on: true }, false); await p.go({ n: 1, pp: true }); is(p.chat(), { on: true }, 'a plain browser decides nothing');
  console.log('PASS rec_out ' + n);
})().catch(e => { console.error(e); process.exit(1); });
