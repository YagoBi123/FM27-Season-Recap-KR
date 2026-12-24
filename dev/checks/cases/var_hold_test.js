// var-hold-v1: a cancelled opponent goal leaves no '실점' row behind: (A) the cancel word comes while the chat's score read still shows the
// goal, (B) it comes before the chat has shown the goal at all; in both the goal must not be announced afterwards
// usage: node var_self_test.js <live dir> <port>
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +process.argv[3], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'f-')), SRV = path.join(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT; const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 2, start: 20, date: '2027-10-20', others: 1 }));
(async () => { const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 60000 });
  const rows = () => p.evaluate(() => { const C = YG.mods.fanchat._debug(), F = JSON.parse(localStorage.getItem('yagobi.fcfeed') || '{}'); const tx = x => String(x.html || (x.px && (x.px.tx || x.px.q)) || '').replace(/<[^>]+>/g, ''); return { ts: C.snap.ts, pts: C.prev && C.prev.ts, min: C.snap.min, conc: C.msgs.filter(x => x.sys === 'conc' || /실점/.test(tx(x)) || (x.px && /이대로면|위/.test(tx(x)))).map(x => (x.sys || (x.px && 'px:' + x.px.c) || (x.who && x.who.nick)) + '|' + tx(x).slice(0, 40) + '|rid=' + (x.rid || (x.x && x.x.rid) || '')), feed: (F.rows || []).filter(r => /실점/.test(String(r.html))).length, pin: String(F.pin || F.px || '').replace(/<[^>]+>/g, '').slice(0, 80), hl: C.hl.map(h => h.title).join(',') }; });
  let r; for (let i = 0; i < 60; i++) { await sleep(1500); r = await rows(); if (r.conc.some(x => x.startsWith('conc'))) break; }
  await sleep(6000); r = await rows(); const n0 = r.conc.filter(x => x.startsWith('conc')).length; let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  await p.evaluate(() => { const d = YG.state.data, m = d.liveMatch.match, C = YG.mods.fanchat._debug(); YG.mods.fanchat.cancelGoal(m, false, C.snap.us, C.snap.ts - 1); });
  await sleep(5000); r = await rows(); ok('A1', n0 >= 1 && r.conc.filter(x => x.startsWith('conc')).length === n0 - 1 && /상대 골 취소/.test(r.hl), '취소 직후 실점 줄이 다시 올라오지 않음 (' + n0 + ' → ' + r.conc.filter(x => x.startsWith('conc')).length + ')');
  // B: the cancel word comes before the chat has shown the goal: nothing is posted, and the goal number is put on hold so a late read cannot post it
  const hb = await p.evaluate(() => { const d = YG.state.data, m = d.liveMatch.match, C = YG.mods.fanchat._debug(), u = C.prev.us, t = C.prev.ts, n0 = C.msgs.length; C.varHold = null;
    YG.mods.fanchat.cancelGoal(m, false, u, t); return { h: C.varHold, t: t, same: C.msgs.length === n0, pts: C.prev.ts }; });
  ok('B1', hb.h && hb.h.side === 'them' && hb.h.n === hb.t + 1 && hb.same && hb.pts === hb.t, '채팅이 아직 못 본 골이 취소되면 줄은 안 올라오고, 늦게 읽혀도 못 올라오게 잡아 둠');
  await sleep(4000); r = await rows(); ok('B2', r.pts === hb.t && !r.conc.some(x => x.startsWith('conc')) && await p.evaluate(() => !!YG.mods.fanchat._debug().varHold), '읽은 점수에 그 골이 남아 있어도 실점 줄이 안 올라옴');
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 1).join('')); console.log(all ? 'OK var-hold' : 'FAIL var-hold'); await b.close(); srv.kill(); process.exit(all ? 0 : 1); })();
