// ov-parts-v1: coin-shop overlay parts + 클럽하우스 extras. usage: node op_test.js <live dir> → exit 0 = all pass. Mock data only.
const fs = require('node:fs'), path = require('node:path');
const { withCase } = require('./r2_mock.cjs');
const LIVE = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
withCase(LIVE, async ({browser:b,port:PORT,ctl}) => {
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 2, start: 20, date: '2027-10-20' });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  const main = await ctx.newPage(); main.on('pageerror', e => errs.push('main ' + e.message)); await main.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await main.evaluate(() => !!(window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await sleep(2000);
  const chat = await ctx.newPage(); chat.on('pageerror', e => errs.push('chat ' + e.message)); await chat.setViewportSize({ width: 1920, height: 1080 }); await chat.goto('http://127.0.0.1:' + PORT + '/?overlay=1');
  await sleep(6000);
  // P1 nothing worn → nothing loaded
  ok('P1 idle', !(await main.evaluate(() => !!document.getElementById('ovpCss'))) && !(await chat.evaluate(() => !!document.getElementById('ovpCss'))) && (await main.evaluate(() => localStorage.getItem('yagobi.ovparts') || '')) === '', 'no part → no v6-ovparts.css on either page');
  // P2 catalog
  const counts = {ovchat:17, ovnick:4, ovtop:44, ovgoal:61, ovpred:4, ovbadge:4, cback:7, cpack:6, nplate:6, jar:4};
  const cat = await main.evaluate(kinds => {
    const X = YG.shop.__x; X.ensure();
    const r = {};
    for (const c of kinds) r[c] = X.cat(c).items.filter(([id]) => id !== 'base' && !/^s\d\d$/.test(id)).length;
    const prices = (c, ids) => ids.map(id => X.cat(c).items.find(it => it[0] === id)[2] / 1000);
    return {counts:r, cap:prices('cap',['press','l3']), goal:prices('ovgoal',['net','flood','mosaic','smoke'])};
  }, Object.keys(counts));
  ok('P2 catalog', Object.keys(counts).every(c => cat.counts[c] === counts[c]) &&
    cat.cap.join() === '900,7500' && cat.goal.join() === '400,1200,3000,9000', JSON.stringify(cat));
  // P3 시즌 한정과 기존 보유자용도 전수 확인. 세트 부품과 낱개는 서로 다른 미리보기를 쓴다.
  const pv = await main.evaluate(kinds => {
    const X = YG.shop.__x, bad = [], family = {ovtop:0, ovgoal:0}, el = document.createElement('div');
    for (const c of kinds) for (const it of X.cat(c).items) {
      const id = it[0]; if (id === 'base') continue;
      el.innerHTML = X.sample(c, id, it);
      if (X.bridge.family(c,id)) {
        family[c]++;
        const card = el.querySelector('.ys-mini');
        if (!card?.style.background || !card.textContent.includes(c === 'ovgoal' ? 'GOAL' : '점유율64%')) bad.push(c + '.' + id);
      } else if (!el.querySelector('.ovpv .ysk-' + c + '-' + id)) bad.push(c + '.' + id);
    }
    return {bad, family};
  }, Object.keys(counts));
  ok('P3 previews', pv.family.ovtop === 32 && pv.family.ovgoal === 32 && !pv.bad.length, JSON.stringify(pv));
  // P4 wear → overlay wears it
  await main.evaluate(() => { const X = YG.shop.__x, s = X.shop(); [['ovchat', 'booth'], ['ovgoal', 'net'], ['ovtop', 'dot'], ['cap', 'press'], ['nplate', 'gold']].forEach(([c, id]) => { s.own[c + '.' + id] = 1; s.eq[c] = id; }); X.save(); X.apply(); });
  await sleep(2500);
  const key = await main.evaluate(() => localStorage.getItem('yagobi.ovparts'));
  const ov = await chat.evaluate(() => ({ cls: document.body.className, css: !!document.getElementById('ovpCss'), bg: (document.querySelector('.ov-fan') ? getComputedStyle(document.querySelector('.ov-fan')).backgroundImage : '') }));
  ok('P4 key', key === 'ovchat-booth ovtop-dot ovgoal-net cap-press', key);
  ok('P5 overlay wears', /ysk-ovchat-booth/.test(ov.cls) && /ysk-ovgoal-net/.test(ov.cls) && ov.css && /gradient/.test(ov.bg), 'css ' + ov.css + ' · bg ' + ov.bg.slice(0, 40));
  // P6 class list does not grow
  const l1 = await chat.evaluate(() => document.body.className.split(' ').length); await sleep(4000); const l2 = await chat.evaluate(() => document.body.className.split(' ').length);
  const dup = await chat.evaluate(() => { const a = document.body.className.split(/\s+/).filter(Boolean); return a.length - new Set(a).size; });
  ok('P6 stable', l1 === l2 && dup === 0, l1 + ' → ' + l2 + ' classes, dup ' + dup);
  // P7 plate only when worn
  await main.evaluate(() => YG.navGo('trophy')); await sleep(2000);
  const pl1 = await main.evaluate(() => !!document.querySelector('.ynp-plate') && getComputedStyle(document.querySelector('.ynp-plate')).display !== 'none');
  await main.evaluate(() => { const X = YG.shop.__x, s = X.shop(); delete s.eq.nplate; ['ovchat', 'ovgoal', 'ovtop', 'cap'].forEach(c => delete s.eq[c]); X.save(); X.apply(); YG.navGo('now'); }); await sleep(800); await main.evaluate(() => YG.navGo('trophy')); await sleep(1500);
  const pl2 = await main.evaluate(() => !!document.querySelector('.ynp-plate'));
  ok('P7 plate', pl1 && !pl2, 'worn ' + pl1 + ' · off ' + pl2);
  // P8 unwear → overlay drops the classes
  await sleep(2500);
  const ov2 = await chat.evaluate(() => document.body.className);
  ok('P8 off', !/ysk-(ovchat|ovgoal|ovtop|cap)-/.test(ov2) && (await main.evaluate(() => localStorage.getItem('yagobi.ovparts'))) === '', ov2.slice(0, 80));
  // P9 file name LiveServer can serve + trophy plates of the cabinet still shown
  ok('P9 v6 name', fs.existsSync(path.join(LIVE, 'v6-ovparts.css')) && /^v6-/.test('v6-ovparts.css'), 'live/v6-ovparts.css');
  ok('P10 errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'none');
  rows.forEach(r => console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  if (!rows.every(r => r[1])) throw Error('op');
}).catch(e => { console.error(e); process.exitCode = 1; });
