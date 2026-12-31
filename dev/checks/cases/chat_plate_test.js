// cast-plate-v1 (jacob 12-28 01:20 KST): a goal stands once in the fan chat, as a plate with the scorer, the minute and the score; a cancelled one goes away.
// usage: node chat_plate_test.js [live | repo root] [port] [shot dir]
const main = require('./r13_case.cjs');
const fs = require('node:fs'), path = require('node:path'), sleep = ms => new Promise(r => setTimeout(r, ms));
const SHOT = main.extra;
main.run(async ({url:U,dir:RUN,browser:b}) => {
  const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'live', t0: Date.now() / 1000, speed: 3, date: '2027-10-20' }, o)));
  ctl({ start: 1, speed: 60 });
  let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  const errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { for (const [k, v] of [['v6', '1'], ['v6.tour', '1'], ['whatsnew', '9.9.9']]) localStorage.setItem('yagobi.' + k, v); if (!localStorage.getItem('yagobi.ovbox')) localStorage.setItem('yagobi.ovbox', JSON.stringify({ chat: { w: 455, h: 600 } })); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(U + '/');
  await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 60000 });
  const o = await ctx.newPage(); o.on('pageerror', e => errs.push('ov ' + e)); await o.setViewportSize({ width: 480, height: 640 }); await o.goto(U + '/?overlay=1');
  const rows = () => o.evaluate(() => [...document.querySelectorAll('.ov-fan .cc-pl')].map(e => { const r = e.getBoundingClientRect(), q = s => e.querySelector(s); return { k: e.classList.contains('conc') ? 'conc' : 'goal', t: e.innerText.replace(/\s+/g, ' '), w: Math.round(r.width), h: Math.round(r.height), up: Math.abs(q('em').getBoundingClientRect().top + q('em').offsetHeight / 2 - r.top - r.height / 2) < 3 && Math.abs(q('b').getBoundingClientRect().top + q('b').offsetHeight / 2 - r.top - r.height / 2) < 3, cut: [...e.querySelectorAll('b,small')].filter(n => n.scrollWidth > n.clientWidth + 1).length, box: e.parentElement.getBoundingClientRect().width }; }));
  const wait = async (k, ms) => { for (let i = 0; i < ms / 250; i++) { const r = await rows(); if (r.some(x => x.k === k)) return r; await sleep(250); } return rows(); };
  await o.waitForSelector('.ov-fan', { timeout: 30000 }).catch(() => { }); await sleep(1500); ctl({ start: 10 });   // the goal comes only once both windows are up
  let r = await wait('goal', 45000); if (SHOT) for (const d of [150, 250, 300, 400]) { await sleep(d); await o.screenshot({ path: SHOT + '/go' + d + '.png' }); }
  const box = () => o.evaluate(() => Math.round(document.querySelector('.ov-fan').getBoundingClientRect().height)), h0 = await box(); let twice = 0, gone = 0, jump = 0, pin = 0, end = 0, seenAt = 0, first = null;   // end: its 8 s are over, counted from the goal and not from when it is first drawn; only a gap it comes back from is a miss
  const t0 = Date.now();
  while (Date.now() - t0 < 5200) { r = await rows(); if (r.length > 1) twice++; const see = await o.evaluate(() => { const e = document.querySelector('.ov-fan .cc-pl'); if (!e) return 0; const l = e.closest('.ovf-list'), R = e.getBoundingClientRect(); return !l ? 2 : R.bottom > l.getBoundingClientRect().top + 6 ? 1 : 0; }); if (!see) end++; else { gone += end; end = 0; seenAt = Date.now() - t0; } if (see === 2) pin++; if (Math.abs(await box() - h0) > 2) jump++; if (r[0]) first = r[0]; await sleep(120); }
  if (SHOT) { await o.screenshot({ path: SHOT + '/goal.png' }); await p.screenshot({ path: SHOT + '/main.png' }); } r = first ? [first] : [];
  ok('A1', first && first.k === 'goal' && /GOAL/.test(first.t.replace(/ /g, '')) && /12'/.test(first.t) && !twice, '우리 골이 판 하나로 한 번만: ' + JSON.stringify(first));
  ok('A2', !gone && !jump && seenAt > 3000, '채팅이 몰려도 판이 바로 사라지지 않고 상자 크기도 그대로 (안 보임 ' + gone + ', 크기 변함 ' + jump + ', 맨 위에 머묾 ' + pin + ')');
  ok('A3', first && first.up && !first.cut && first.w <= first.box + 1, '한 줄로 나란히, 글자 잘림 없음');
  const s0 = [((first && first.t.match(/GOAL (.+?) 12'/)) || [])[1] || '?'], told = await p.evaluate(n => document.body.innerText.indexOf(n) >= 0, s0[0]);
  ok('A4', told && r[0] && r[0].t.indexOf(s0[0]) >= 0, '넣은 선수 이름: ' + s0[0]); await o.evaluate(() => 1);
  ctl({ start: 29 }); r = await wait('conc', 60000); await sleep(1200); r = await rows(); if (SHOT) await o.screenshot({ path: SHOT + '/conc.png' });
  const cn = r.filter(x => x.k === 'conc'); ok('B1', cn.length === 1 && /실점/.test(cn[0].t) && /31'/.test(cn[0].t) && !cn[0].cut, '실점도 한 번: ' + JSON.stringify(cn));
  await p.evaluate(() => { const m = YG.state.data.liveMatch.match, C = YG.mods.fanchat._debug(); YG.mods.fanchat.cancelGoal(m, false, C.snap.us, C.snap.ts - 1); }); await sleep(5000); r = await rows();
  ok('B2', !r.some(x => x.k === 'conc'), '취소된 골의 판은 사라짐');
  // every competition, three widths, a long name
  const g = await o.evaluate(() => { const P = YG.chatCast, out = [], box = document.createElement('div'); box.id = 'pg'; box.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#15151c;width:1000px;display:grid;grid-template-columns:430px 310px 236px;gap:0 10px;padding:6px'; box.className = 'ov-fan ygcast';
    const lum = c => { const m = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * m[0] + .7152 * m[1] + .0722 * m[2]; }, hex = h => { h = h.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'); return 'rgb(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') + ')'; }, cr = (a, b) => { a = lum(hex(a)); b = lum(hex(b)); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
    let i = 0; for (const c in P.TONE) { const T = P.TONE[c]; out.push([c, +cr(T[0], T[3]).toFixed(1), +cr(T[0], T[4] || T[2]).toFixed(1), +cr(T[1], T[5] || T[3]).toFixed(1)]); for (const w of [0, 1, 2]) box.innerHTML += '<div>' + P.plate({ kind: i++ % 7 === 6 ? 'conc' : 'goal', who: ['Barberini', 'Papastathopoulos', 'Kirchler'][w], ast: w ? '' : 'Koulierakis', min: '90+4', h: w === 1 ? 10 : 6, a: 0, hl: '/img/club/1', al: '/img/club/2', roll: 'h', comp: c, at: 1 }) + '</div>'; }
    document.documentElement.appendChild(box); return out; });
  ok('C1', g.every(x => x[1] >= 4.5 && x[2] >= 4.5 && x[3] >= 4.5), '모든 대회 글자 대비 4.5 이상: ' + JSON.stringify(g.filter(x => Math.min(x[1], x[2], x[3]) < 4.5)));
  await o.setViewportSize({ width: 1010, height: 1050 }); await sleep(500); const wide = await o.evaluate(() => [...document.querySelectorAll('#pg .cc-pl')].filter(e => { const E = e.querySelector('em').getBoundingClientRect(), S = e.querySelector('span').getBoundingClientRect(), R = e.getBoundingClientRect(); return E.right > R.right + 1 || S.width < 40 || Math.abs(E.top + E.height / 2 - R.top - R.height / 2) > 3; }).length); ok('C2', wide === 0, '좁은 창에서도 점수가 밖으로 안 나감 ' + wide); const nm = await o.evaluate(() => [...document.querySelectorAll('#pg .cc-pl')].filter(e => { const c = s => { const n = document.createElement('i'); n.style.color = getComputedStyle(e).getPropertyValue(s); document.body.appendChild(n); const v = getComputedStyle(n).color; n.remove(); return v; }; return getComputedStyle(e.querySelector('span b')).color !== c('--p3'); }).length); ok('C3', nm === 0, '이름이 대회 글자색으로 보임 ' + nm); if (SHOT) await o.screenshot({ path: SHOT + '/all.png' });
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' ')); console.log(all ? 'OK chat-plate' : 'FAIL chat-plate'); process.exitCode = all ? 0 : 1;
}).catch(main.fail);
