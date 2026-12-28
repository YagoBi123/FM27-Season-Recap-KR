// og-side-v1 (PC 12-28, 맨시티 1-1 PSG 22′): a PSG man's own goal came as a plain goal in our list; the chat said 'Mendes 세리머니 다시 보여 줘' and the plate named him.
// A goal of ours by a man on the other side's sheet is his own goal from the first read: nobody cheers him by name, the plate says 상대 자책골.
// usage: node chat_own_goal_test.js <live dir> <port>   about 60 s
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +process.argv[3], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cog-')), SRV = path.join(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 5, start: 8, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { for (const [k, v] of [['v6', '1'], ['v6.tour', '1'], ['whatsnew', '9.9.9']]) localStorage.setItem('yagobi.' + k, v); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); let foe = '';
  await p.route(/\/api\/live/, async r => { const x = await r.fetch(), t = await x.text(); let j; try { j = JSON.parse(t); } catch (e) { return r.fulfill({ response: x, body: t }); }
    const m = j.liveMatch && j.liveMatch.match; if (m && m.hMen) { foe = m.aMen[3].name; m.hMen.forEach(q => { q.goals = 0; q.assists = 0; }); (m.hInc || []).forEach(i => { i.p = foe; i.p2 = null; }); } return r.fulfill({ response: x, body: JSON.stringify(j) }); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().prev, null, { timeout: 40000 });
  await p.evaluate(() => { window.__s = new Set(); setInterval(() => { const C = YG.mods.fanchat._debug(); C.msgs.forEach(m => __s.add(String(m.html || '').replace(/<[^>]+>/g, ' '))); document.querySelectorAll('.cc-plate,[class*=ccp]').forEach(e => __s.add('P ' + e.textContent)); }, 250); });
  await p.waitForFunction(() => YG.mods.fanchat._debug().snap.us === 1, null, { timeout: 60000 }); await sleep(38000);
  const r = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), ev = YG.state.mcS.live.ev.filter(e => e.k === 'goal' && e.home), x = C.msgs.filter(m => m.sys === 'goal')[0] || {}, said = new Set();
    const w = { nick: '가', per: 'jjin' }; for (let i = 0; i < 400; i++) { const l = YG.fcStory.line('goal', C, { gn: 1 }, 3, true); if (l) said.add(typeof l === 'string' ? l : l.t || l.tx || JSON.stringify(l)); }
    return { ev: ev.map(e => [e.who, !!e.og]), s: { g: C.snap.g, ok: C.snap.scorerOK, scn: C.snap.scn }, who1: x.who1, lines: [...__s], said: [...said] }; });
  const nm = foe.split(' ').pop(), bad = r.lines.concat(r.said).filter(t => t.includes(nm));
  ok('A1', r.ev.length === 1 && r.ev[0][0] === foe && r.ev[0][1], '우리 골 기록이 자책골로 적힘 ' + JSON.stringify(r.ev)); ok('A2', !r.s.g && !r.s.ok && !r.s.scn.includes(nm), '우리 득점자로 읽지 않음 ' + JSON.stringify(r.s));
  ok('B1', r.lines.length > 10 && !bad.length, '채팅 ' + r.lines.length + '줄에 상대 선수 이름 칭찬 없음 ' + bad.slice(0, 4).join(' / ')); ok('B2', r.who1 === '상대 자책골' || r.who1 == null && r.lines.some(t => /자책/.test(t)), '골 자리에는 ' + r.who1);
  console.log('     ' + r.said.slice(0, 8).join(' / ')); console.log('     ' + r.lines.filter(t => /자책/.test(t)).slice(0, 6).join(' / '));
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' ')); console.log(all ? 'OK chat-own-goal' : 'FAIL chat-own-goal'); await b.close(); srv.kill(); process.exit(all ? 0 : 1);
})();
