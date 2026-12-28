'use strict';
// pause-keep-v1: the web 정보판 in a real browser. The card on show stays while FM is stopped, its markup is not written again, the time line
// stands, and afterwards it turns after the time it had left. node dev/checks/cases/pause_keep_board_test.js [live dir]
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const live = process.argv[2] || 'ai/SeasonRecapAI/live', code = fs.readFileSync(path.join(live, 'mod-chatboard.js'), 'utf8');
(async () => {
  const b = await chromium.launch();
  for (const stage of [true, false]) {
    const pg = await b.newPage(), errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/*', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body><div id="stRoot"><div id="stBoard"><div id="h"><i>x</i></div></div><div id="ovCapS"></div><div id="ovScorer"></div></div></body>' }));
    await pg.goto('http://yagobi.test/?overlay=1' + (stage ? '&st=1' : '')); await pg.clock.install({ time: 1800000000000 });
    await pg.evaluate(([code]) => {
      const S = window.S = { p: false, ms: 0, last: Date.now(), writes: 0, lead: '' }, cards = ['one', 'two', 'three'].map(k => ({ k: 'stat', key: k, tag: k, title: k, top: k, a: '1', b: '2', rows: [] }));
      window.YG = { mods: {}, ov3: { ovPaused: () => S.p, ovHeld: () => { const n = Date.now(); if (S.p) S.ms += n - S.last; S.last = n; return S.ms; } } };
      S.lease = () => localStorage.setItem('yagobi.boardchat.v1', JSON.stringify({ mid: 'm', at: Date.now(), cards, lead: S.lead }));
      S.lease(); setInterval(S.lease, 1000); new Function(code)(); YG.mods.chatboard.sync(document.getElementById('h'), 'm');
      new MutationObserver(l => l.forEach(m => { if (m.type === 'childList' && m.target.id === 'ovBoard') S.writes++; })).observe(document.body, { childList: true, subtree: true });
    }, [code]);
    const now = () => pg.evaluate(() => { const x = document.getElementById('ovBoard'), l = x && x.querySelector('.pg'); return { t: x && (x.textContent.match(/one|two|three/) || [''])[0], w: S.writes, pz: !!x && x.classList.contains('pz'), bar: l ? getComputedStyle(l).animationPlayState : '' }; });
    const set = s => pg.evaluate(s => Object.assign(S, s), s), run = s => pg.clock.runFor(s * 1000), id = stage ? 'stage' : 'chat';
    await run(3); const a = await now(); assert.equal(a.t, 'one', id + ' first card');
    await set({ p: true }); await run(2); const c = await now(); assert(c.pz, id + ' marked as standing'); if (c.bar) assert.equal(c.bar, 'paused');
    await set({ lead: 'three|1' }); await run(60); const e = await now(); assert.equal(e.t, 'one', id + ' a minute later'); if (stage) assert(e.w - c.w <= 1, id + ' written ' + (e.w - c.w) + ' times');
    await set({ lead: '', p: false }); await run(3); assert.equal((await now()).t, 'one', id + ' has time left'); assert(!(await now()).pz);
    await run(4); assert.equal((await now()).t, 'two', id + ' then turns');
    assert.deepEqual(errs, []); await pg.close();
  }
  await b.close(); console.log('PASS pause_keep_board ' + live);
})().catch(e => { console.error(e); process.exit(1); });
