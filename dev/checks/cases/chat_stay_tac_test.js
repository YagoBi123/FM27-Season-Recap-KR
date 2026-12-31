// chat-tac-off-v1 (jacob 12-26, reverses chat-stay-v2): with FM's 전술 screen open during live play (the version answer says tc) the fan chat steps aside in the default mode too, and comes back
// chat-stay-3d-v1 (#344): with 보이는 때 = '하이라이트 때만' (third argument 3d) it steps aside there and comes back after
// usage: node chat_stay_tac_test.js [live | repo root] [port] [3d]
const main = require('./r13_case.cjs');
const fs = require('node:fs'), path = require('node:path'), sleep = ms => new Promise(r => setTimeout(r, ms));
const D3 = main.extra === '3d';
main.run(async ({url:U,dir:RUN,browser:b}) => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: D3 ? 1.5 : 0.3, start: D3 ? 4 : 1, date: '2027-10-20', others: 1 }));
  const errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(d3 => { try { if (d3) localStorage.setItem('yagobi.overlay', JSON.stringify({ when: '3d' })); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } }, D3);
  const p = await ctx.newPage(); await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 }); await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); }); await sleep(3000);
  const ov = await ctx.newPage(); ov.on('pageerror', e => errs.push(String(e))); await ov.goto(U + '/?overlay=1'); await sleep(9000);
  const has = () => ov.evaluate(() => { const f = document.querySelector('#ovFan .ov-fan:not(.ovf-chip)'); return !!f && f.querySelectorAll('.ovf-rows > *, .fc-m').length; });
  const before = await has(); console.log('before', before);
  let tc = false; await ov.route('**/api/version*', async r => { const resp = await r.fetch(); let j; try { j = await resp.json(); } catch (e) { return r.fulfill({ response: resp }); } if (tc) j.tc = 1; r.fulfill({ response: resp, body: JSON.stringify(j) }); });
  await sleep(1500); tc = true; const seen = []; for (let i = 0; i < 14; i++) { await sleep(500); seen.push(await has()); }
  console.log('tactics open 7 s', seen.join(','), 'tacOn', await ov.evaluate(() => !!YG.state.fmTcAt)); tc = false; await sleep(2500); const back = await has(); const ok = before && seen.slice(-4).every(x => !x) && !!back && !errs.length; console.log('back', back, ok ? 'OK chat-stay-tac' : 'FAIL chat-stay-tac', errs.join(' | ')); process.exitCode = ok ? 0 : 1;
}).catch(main.fail);
