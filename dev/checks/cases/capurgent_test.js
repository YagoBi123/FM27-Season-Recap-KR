// cap-urgent-keep-v1: a 급한 말 (tone r) that the urgent cooldown does not pin must still be said as an ordinary caption line.
// usage: node capurgent_test.js <live dir> [port] → exit 0 = all pass. Both transports: FM 안 (word cap, /api/infm/push) and the web caption (capchat lease).
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27311), sleep = ms => new Promise(r => setTimeout(r, ms));
const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const rows = []; const ok = (id, c, msg) => rows.push([id, !!c, msg]);
async function run(word, port) {
  const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'capu-'));
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 600, start: 14, infmWord: 'board' }));   // a match that stands at 14': the 비서 itself stays quiet
  const srv = cp.spawn('python3', [SRV, String(port), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  const got = [];   // [text, urgent, ms]
  const t0 = Date.now(), note = (t, u) => { if (!got.some(g => g[0] === t && g[1] === u)) got.push([t, u, Date.now() - t0]); };
  await pg.route('**/api/infm**', async r => { const q = r.request(); if (q.method() === 'POST') { try { (JSON.parse(q.postData() || '{}').items || []).forEach(it => { if (it.id === 'cap' && it.sub) note(it.sub, !!it.urgent); }); } catch (e) { } return r.fulfill({ json: { ok: true } }); }
    return r.fulfill({ json: { on: true, words: [word], capChatUntil: Date.now() + 8000 } }); });
  await pg.goto('http://127.0.0.1:' + port + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + port + '/');
  let mid = ''; for (let i = 0; i < 60 && !mid; i++) { await sleep(500); mid = await pg.evaluate(() => { const m = window.YG && YG.state && YG.state.data && YG.state.data.liveMatch && YG.state.data.liveMatch.match; return m && m.live && YG.mods && YG.mods.infm ? [m.date || '', m.home || '', m.away || ''].join('|') : ''; }).catch(() => ''); }
  await sleep(6000);
  const poll = setInterval(() => pg.evaluate(() => localStorage.getItem('yagobi.capchat.v1')).then(c => { if (c) try { const j = JSON.parse(c); note(j.text, !!j.urgent); } catch (e) { } }).catch(() => { }), 200);
  const say = (text, tipId, tone) => pg.evaluate(([id, text, tipId, tone]) => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id: id, src: 'test', seq: 't' + Math.random(), at: Date.now(), tip: tipId, ev: { k: 'tip', id: tipId, tipId: tipId, tone: tone, title: '조언', text: text, when: "14'" } })), [mid, text, tipId, tone]);
  const A = '첫째 급한 말: Kemp가 다친 것 같아요. 바로 확인해요.', B = '둘째 급한 말: Wood가 경고 하나 더면 퇴장이에요.', C = '셋째 보통 말: 템포를 조금 낮춰 보죠.', D = '넷째 급한 말: Kemp가 또 주저앉았어요.';
  await say(A, 'inj:Kemp', 'r'); await sleep(9000);
  await say(B, 'card:Wood', 'r'); await sleep(9000);      // 9 s after another urgent line: inside the 45 s gap
  await say(C, 'calm', 'o'); await sleep(8000);
  await say(D, 'inj:Kemp', 'r'); await sleep(9000);       // the same risk again inside its 5-minute key gap
  clearInterval(poll); await b.close(); srv.kill();
  const has = (t, u) => got.some(g => g[0].indexOf(t.slice(0, 12)) >= 0 && (u == null || g[1] === u));
  ok(word + ' first-urgent', has(A, true), 'the first 급한 말 is pinned as urgent');
  ok(word + ' second-said', has(B), 'a second 급한 말 9 s later is still said (as an ordinary line): ' + JSON.stringify(got.map(g => [g[0].slice(0, 8), g[1]])));
  ok(word + ' second-not-urgent', !has(B, true), 'and it does not break the 45 s urgent gap');
  ok(word + ' plain', has(C, false), 'an ordinary line still shows');
  ok(word + ' repeat-said', has(D) && !has(D, true), 'the same risk again inside its key gap: said, not pinned');
  ok(word + ' no-errors', !errs.length, 'script errors ' + errs.slice(0, 2).join(' | '));
}
(async () => { await Promise.all([run('cap', PORT), run('capchat', PORT + 1)]);
  let bad = 0; rows.forEach(x => { console.log((x[1] ? 'ok   ' : 'FAIL ') + x[0] + ' · ' + x[2]); if (!x[1]) bad++; }); console.log(bad ? bad + ' FAILED' : 'ALL ' + rows.length + ' OK'); process.exit(bad ? 1 : 0); })();
