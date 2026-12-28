// sub-seen-v2 · ai-now-v1 (PC 12-28, 웨스트햄 3-2 버밍엄): FM gives no 'came on' minute in a live match, so no fan spoke of a sub; an AI line with an old
// score ('0대1 일단 방심 유도 성공' at 2-2) and a sum nobody would type ('우리 슛당 0.056골꼴') stood in the chat.
// usage: node chat_sub_ai_test.js <live dir> <port>   about 50 s
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +process.argv[3], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'csa-')), SRV = path.join(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 6, start: 70, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { for (const [k, v] of [['v6', '1'], ['v6.tour', '1'], ['whatsnew', '9.9.9']]) localStorage.setItem('yagobi.' + k, v); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); let came = '';
  await p.route(/\/api\/live/, async r => { const x = await r.fetch(), t = await x.text(); let j; try { j = JSON.parse(t); } catch (e) { return r.fulfill({ response: x, body: t }); }
    const m = j.liveMatch && j.liveMatch.match; if (m && m.hMen) { m.hs = '2'; m.as = '2'; m.hMen.forEach((q, i) => { delete q.on; if (i === 2) q.on = 5; if (i >= 11) came = q.name; }); } return r.fulfill({ response: x, body: JSON.stringify(j) }); });   // a starter with an old minute: no sub
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().prev, null, { timeout: 40000 });
  const u = await p.evaluate(() => { const F = YG.mods.fanchat, C = F._debug(), T = F._ai, keep = C.snap, st = (tpl, sit, us, ts, ht) => { C.snap = Object.assign({}, keep, { us, ts }); C.ai = { jjin: { idle: [tpl], half2: [tpl], ftW: [tpl] } }; C.aiHtOk = ht ? 1 : 0; C.aiHtGoals = ht || null; return T.stale(tpl, { tpl, sit, who: { per: 'jjin' } }); };
    const o = { old: st('0대1 일단 방심 유도 성공', 'half2', 2, 2), now: st('2대2 아직 모른다', 'half2', 2, 2), them: st('1:3 이라니', 'idleL', 3, 1), form: st('이번엔 4-3-3 쓰는구나', 'idleD', 2, 2), one: st('1대1 찬스 아깝다', 'idleD', 2, 2), lead: st('한 골 차 지키자', 'idleW', 2, 2, [2, 1]), same: st('한 골 차 지키자', 'idleW', 2, 1, [2, 1]), ours: T.stale('0대1 그래도 간다', { tpl: '0대1 그래도 간다', sit: 'idleD', who: { per: 'old' } }) };
    C.snap = keep; C.ai = null; C.aiHtOk = 0; C.aiHtGoals = null; o.clean = T.clean(['우리 슛당 0.056골꼴이네', 'xG 0.85면 괜찮다', '슈팅당 득점 보소', '가자!!', '평점 7.2 실화냐']); return o; });
  ok('A1', u.old && !u.now && !u.them, '지난 점수를 적은 AI 말은 안 나오고 지금 점수는 나옴'); ok('A2', !u.form && !u.one && !u.ours, "'4-3-3', '1대1 찬스', 우리 대사는 그대로"); ok('A3', u.lead && !u.same, "'한 골 차'는 점수가 그대로일 때만"); ok('A4', u.clean.join('|') === 'xG 0.85면 괜찮다|가자!!|평점 7.2 실화냐', '슛당 몇 골 같은 셈은 뺌: ' + u.clean.join(' / '));
  // every AI line carries an old score: none of them may reach the chat
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.ai = {}; ['jjin', 'troll', 'tac', 'doom', 'stat', 'newb', 'old', 'joke'].forEach(k => { C.ai[k] = { idle: [k + ' 0대1 옛 점수'] }; }); window.__s = new Set(); setInterval(() => YG.mods.fanchat._debug().msgs.forEach(m => __s.add((m.sys || m.staff ? '' : '~') + String(m.html || '').replace(/<[^>]+>/g, ''))), 300); });
  let subs = []; for (let i = 0; i < 90; i++) { await sleep(500); const nm = came.split(' ').pop(); if (nm) subs = (await p.evaluate(() => [...__s])).filter(t => t.startsWith('~') && t.includes(nm)); if (subs.length && i > 45) break; }
  const seen = await p.evaluate(() => [...__s]), xi = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { on: Object.keys(C.prev.on) }; });
  ok('B1', !!came && xi.on.length === 1 && xi.on[0] === came, "'들어온 시간' 없이도 교체를 앎 (" + xi.on.join() + '), 선발의 옛 시간은 교체가 아님'); ok('B2', subs.length > 0, '들어온 선수 이름을 부름: ' + subs.slice(0, 4).join(' / '));
  ok('B3', seen.length > 10 && !seen.some(t => /옛 점수/.test(t)), '옛 점수 말이 채팅에 안 올라옴 (본 말 ' + seen.length + '줄)');
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' ')); console.log(all ? 'OK chat-sub-ai' : 'FAIL chat-sub-ai'); await b.close(); srv.kill(); process.exit(all ? 0 : 1);
})();
