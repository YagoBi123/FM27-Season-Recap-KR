// bet-man-v1 (PC 12-28, 레스터 대 맨시티): a fan bet on the goalkeeper ('오늘 Donnarumma 한 골 넣는다', 'Donnarumma 골이면 🪙', a poll with 62%).
// Every regular's favourite is the keeper but a few: no promise, pledge or poll may name the keeper; forwards and midfielders come first.
// usage: node chat_bet_man_test.js <live dir> <port>   about 40 s
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +process.argv[3], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cbm-')), SRV = path.join(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1, start: 2, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { for (const [k, v] of [['v6', '1'], ['v6.tour', '1'], ['whatsnew', '9.9.9']]) localStorage.setItem('yagobi.' + k, v); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.fcSys && YG.fcRegs && YG.fcGoalMan && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 40000 });
  const r = await p.evaluate(() => {
    const Y = YG, C0 = Y.mods.fanchat._debug(), last = n => String(n).trim().split(/\s+/).pop(), S = C0.snap, xi = S.men.slice(0, 11).map(m => ({ n: last(m.name), k: Y.fcGoalMan(S, last(m.name)), ps: Y.mcBitPos(m) || m._ps || '' }));
    const gk = xi.filter(x => x.ps === 'GK')[0], df = xi.filter(x => x.k === 1)[0], fw = xi.filter(x => x.k === 2)[0], bare = { men: [{ name: 'A One' }, { name: 'B Two' }] };
    const o = { xi, gk: gk && gk.n, fw: fw && fw.n, bare: [Y.fcGoalMan(bare, 'One'), Y.fcGoalMan(bare, 'Two')], pos: ['GK', 'D (C)', 'DM', 'M (C)', 'AM (L)', 'ST (C)', '골키퍼', '수비수'].map(q => Y.fcGoalMan({ men: [{ name: 'A X', pos: q }] }, 'X')) };
    // the room's first minutes, many times over, with the favourites handed out
    const go = favs => { const seen = { claim: {}, chip: {}, poll: {}, text: [] }; for (let i = 0; i < 60; i++) {
      const ros = favs.map((f, j) => ({ nick: '단골' + j, per: 'jjin', reg: 1, sub: 0 })), fans = {}; ros.forEach((w, j) => { fans[w.nick] = { fav: favs[j], reg: 1, n: 2 }; });
      const C = Object.assign({}, C0, { id: 't' + Math.random(), roster: ros, msgs: [], over: false }), FC = { fans };
      ros.forEach(w => { const l = Y.fcRegs.line('kick', C, {}, w, fans[w.nick], false); if (l) seen.text.push(l.t); });
      const A = { C: () => C, say: (w, t) => seen.text.push(t), chip: c => { if (/골이면/.test(c.wait)) seen.chip[c.wait.split(' ')[0]] = 1; return 'x'; }, donOn: () => true, amt: () => 1000, won: n => String(n), join: d => { seen.poll[d.p] = (seen.poll[d.p] || 0) + 1; }, joinHit() { }, unchip() { }, byNick: () => null, pick: () => null };
      Y.fcSys.tick(C, FC, A); Object.values(fans).forEach(f => { if (f.cl) seen.claim[f.cl.p] = (seen.claim[f.cl.p] || 0) + 1; }); } return seen; };
    o.all = go([gk.n, gk.n, gk.n, gk.n]); o.mix = go([gk.n, gk.n, df.n, fw.n]); return o; });
  const G = r.gk, has = s => [s.claim, s.chip, s.poll].some(x => x[G]) || s.text.some(t => t.includes(G) && /넣|골|날이다/.test(t));
  ok('A1', !!G && r.xi.filter(x => x.k === 0).length === 1, '선발 중 골키퍼는 한 명: ' + r.xi.map(x => x.n + ' ' + x.ps + x.k).join(', ')); ok('A2', r.bare.join() === '0,2' && r.pos.join() === '0,1,2,2,2,2,0,1', '자리 글자로도 앎 ' + r.pos.join());
  ok('B1', !has(r.all), '모두가 골키퍼 팬이면 골 예언·공약·투표가 없음'); ok('B2', !has(r.mix) && r.mix.poll[r.fw] > 30, '섞이면 공격수·미드필더 먼저: ' + JSON.stringify(r.mix.poll) + ' ' + JSON.stringify(r.mix.claim));
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' ')); console.log(all ? 'OK chat-bet-man' : 'FAIL chat-bet-man'); await b.close(); srv.kill(); process.exit(all ? 0 : 1);
})();
