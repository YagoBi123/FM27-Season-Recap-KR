// 팬 채팅 · 비서 대사 겹침 (jacob 12-11 "최소 2~3경기는 겹치는게 50퍼 넘지않게 · 정말 최소 기준"; FM코리아 '똑같은 내용들이 매경기마다 반복'):
// three typical matches in a row on one career; share of a match's lines already seen in the 1–2 matches before it.
// usage: node fv_test.js <live dir> [port] [--quiet]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27471), LIM = 0.5, AIM = 0.3;
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 4, start: 20, date: '2027-10-20', others: 1 }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto(U + '/');
  await pg.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 40000 });
  await pg.waitForFunction(() => !!YG.chatLive, null, { timeout: 20000 }).catch(() => { });
  await pg.evaluate(() => YG.mods.fanchat._stop());
  // A typical match: kick-off, ~100 quiet-spell lines, two goals for, one against, a big chance each way, subs, half time, the last minutes, full time.
  const OPP = ['Barnsley', 'Wigan', 'Stockport'], SC = [['Wood', 'Kemp'], ['Kemp', 'Walker'], ['Walker', 'Wood']];
  const res = [];
  for (let k = 0; k < 3; k++) {
    const r = await pg.evaluate(({ k, opp, sc }) => {
      const F = YG.mods.fanchat, C = F._debug(), out = []; if (F._simStart) F._simStart('sim|' + k + '|' + opp, opp); else { C.id = 'sim|' + k; C.recent = []; C.ctx.os = opp; }
      const snap = C.snap; const set = (min, us, ts) => { snap.min = min; snap.us = us; snap.ts = ts; };
      const run = (sit, n, x) => { C.q = []; F._burst(sit, x || {}, n); C.q.forEach(j => { if (j.tpl) out.push({ t: j.tpl, s: F._fill(j.tpl, j.x || {}).replace(/<[^>]+>/g, '').trim(), sit, per: j.who && j.who.per }); }); C.q = []; for (const w of C.roster) w.busy = 0; };
      const idle = (n, min0, min1) => { for (let i = 0; i < n; i++) { set(Math.round(min0 + (min1 - min0) * i / n), snap.us, snap.ts); const s = snap.min < 12 && !snap.us && !snap.ts ? 'idle0' : snap.us > snap.ts ? 'idleW' : snap.us < snap.ts ? 'idleL' : 'idleD'; run(s, 1); } };
      set(0, 0, 0); run('kick', 8); idle(14, 1, 20); run('bigU', 5); idle(8, 20, 27);
      set(28, 1, 0); run('goal', 10, { g: sc[0] }); idle(14, 29, 44); run('half', 6); run('half2', 4); idle(10, 46, 57);
      set(58, 1, 1); run('conc', 8); idle(8, 58, 65); run('sub', 2, { p: sc[1] }); run('sub', 2, { p: 'Hart' }); idle(8, 65, 73); run('bigT', 4);
      set(74, 2, 1); run('goal', 10, { g: sc[1] }); idle(10, 75, 85); run('hiR', 2, { p: sc[0] }); run('loR', 2, { p: 'Hart' }); run('late', 6); idle(6, 86, 90); run('ftW', 10);
      if (F._simEnd) F._simEnd();
      return out; }, { k, opp: OPP[k], sc: SC[k] });
    res.push(r);
  }
  const ov = (cur, prevs, f) => { const P = new Set(); prevs.forEach(p => p.forEach(x => P.add(f(x)))); const c = cur.map(f); return c.length ? c.filter(x => P.has(x)).length / c.length : 0; };
  const T = x => x.t, S = x => x.s;
  const o12 = ov(res[1], [res[0]], T), o23 = ov(res[2], [res[1]], T), o3 = ov(res[2], [res[0], res[1]], T), s3 = ov(res[2], [res[0], res[1]], S);
  const pc = v => Math.round(v * 100) + '%';
  ok('F1', o12 < LIM && o23 < LIM, `팬 채팅: 바로 앞 경기와 겹친 줄 ${pc(o12)} · ${pc(o23)} (기준 < 50%, 목표 < ${AIM * 100}%) · 줄 수 ${res.map(r => r.length).join('/')}`);
  ok('F2', o3 < LIM, `팬 채팅: 3번째 경기가 앞 두 경기와 겹친 줄 ${pc(o3)} (같은 틀 기준) · 보이는 글자 그대로 ${pc(s3)}`);
  ok('F3', o3 < AIM && o12 < AIM && o23 < AIM, `팬 채팅 목표 ${AIM * 100}% 아래`);
  // 비서: the lines it can say for the same moments, three matches in a row
  // 비서: her real match tick, minute by minute, three matches (different opponents, same script of goals); her words with the numbers taken out
  const CO = [];
  for (let k = 0; k < 3; k++) CO.push(await pg.evaluate(({ k, opp }) => { const base = JSON.parse(JSON.stringify(YG.state.data)), m0 = base.liveMatch.match, mh = m0.home === base.club; if (mh) m0.away = opp; else m0.home = opp; m0.date = '2027-1' + k + '-0' + (k + 1);
    const out = []; let lastT = ''; YG.state.coPrev = null;
    const sc = (min) => min >= 74 ? [2, 1] : min >= 58 ? [1, 1] : min >= 28 ? [1, 0] : [0, 0];
    for (let min = 0; min <= 94; min++) { const d = JSON.parse(JSON.stringify(base)), m = d.liveMatch.match; m.time = String(min) + ':00'; m.playing = 'True'; m.live = true; m.done = false; m.period = min >= 45 && min < 46 ? 'HalfTime' : '';
      const s = sc(min); if (mh) { m.hs = String(s[0]); m['as'] = String(s[1]); } else { m['as'] = String(s[0]); m.hs = String(s[1]); }
      let ev = null; try { ev = YG._coTick(d); } catch (e) { out.push({ err: String(e) }); }
      if (ev && ev.text && ev.text !== lastT) { lastT = ev.text; out.push({ k: ev.k, t: String(ev.text).replace(/<[^>]+>/g, '').trim() }); } }
    return out; }, { k, opp: OPP[k] }));
  const norm = x => x.t ? x.t.replace(/[0-9]+(\.[0-9]+)?/g, '#').replace(/Barnsley|Wigan|Stockport/g, '@') : '';
  const coErr = CO.flat().filter(x => x.err); const cc = CO.map(r => r.filter(x => x.t));
  const b2 = ov(cc[1], [cc[0]], norm), b3 = ov(cc[2], [cc[1]], norm), b23 = ov(cc[2], [cc[0], cc[1]], norm);
  ok('B1', cc.every(r => r.length >= 4) && !coErr.length, `비서가 경기마다 한 말 ${cc.map(r => r.length).join('/')}줄 ${coErr.length ? coErr[0].err : ''}`);
  ok('B2', b2 < LIM && b3 < LIM && b23 < LIM, `비서: 앞 경기와 겹친 말 ${pc(b2)} · ${pc(b3)} · 앞 두 경기와 ${pc(b23)} (숫자·상대 이름 빼고 같은 문장)`);
  if (!process.argv.includes('--quiet')) { const P = new Set(cc[0].concat(cc[1]).map(norm)); console.log('비서 겹친 말:', cc[2].filter(x => P.has(norm(x))).map(x => x.k + ':' + x.t.slice(0, 40)).join(' | ')); }
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  const dup = {}; res[2].forEach(x => { if (res[0].concat(res[1]).some(y => y.t === x.t)) dup[x.t] = (dup[x.t] || 0) + 1; });
  const bySit = {}; res[2].forEach(x => { const d = res[0].concat(res[1]).some(y => y.t === x.t); bySit[x.sit] = bySit[x.sit] || [0, 0]; bySit[x.sit][0]++; if (d) bySit[x.sit][1]++; });
  if (!process.argv.includes('--quiet')) console.log('상황별 (줄/겹침):', JSON.stringify(bySit)); if (process.argv.includes('--per')) { const bp = {}; res[2].forEach(x => { const d = res[0].concat(res[1]).some(y => y.t === x.t); bp[x.per] = bp[x.per] || [0, 0]; bp[x.per][0]++; if (d) bp[x.per][1]++; }); console.log('사람별:', JSON.stringify(bp)); }
  if (!process.argv.includes('--quiet')) console.log('겹친 줄 예:', Object.keys(dup).slice(0, 25).join(' · '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2]); }); console.log(bad ? 'FAIL ' + bad : 'OK ' + rows.length); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
