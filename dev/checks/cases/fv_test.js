// 팬 채팅 · 비서 대사 겹침 (jacob 12-11 "최소 2~3경기는 겹치는게 50퍼 넘지않게 · 정말 최소 기준", "5경기 기준이랑 10경기 기준도";
// FM코리아 '똑같은 내용들이 매경기마다 반복'): N typical matches in a row on one career (win / draw / loss scripts in turn);
// for every match, the share of its lines already seen in the k−1 matches before it (k = 2, 3, 5, 10).
// usage: node fv_test.js <live dir> [port] [--n 10 (default)] [--scale 1 = a typical ~175-line match; 2 = a long one ~250; default = both, one after the other (jacob 12-11: long matches too)] [--quiet] [--json out.json] [--concept global|gall|away|tac (채팅 컨셉; default 스트리머 방)]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const A = process.argv, arg = (k, v) => { const i = A.indexOf(k); return i > 0 ? A[i + 1] : v; };
if (A.indexOf('--scale') < 0) { // both match lengths: the gate fails if either fails
  let bad = 0; for (const s of [1, 2]) { console.log('── 경기 길이 ' + (s === 1 ? '보통 (~175줄)' : '긴 경기 (~250줄)') + ' ──');
    const a = A.slice(2).filter((x, i, L) => x !== '--json' && x !== '--dump' && L[i - 1] !== '--json' && L[i - 1] !== '--dump');
    const r = require('child_process').spawnSync(process.execPath, [__filename, ...a, '--scale', String(s)], { stdio: 'inherit' }); if (r.status !== 0) bad++; }
  console.log(bad ? 'FAIL (두 길이 중 ' + bad + ')' : 'OK (두 길이 모두)'); process.exit(bad ? 1 : 0); }
const LIVE = A[2], PORT = +(A[3] && !A[3].startsWith('--') ? A[3] : 27471), N = +arg('--n', 10), SCALE = +arg('--scale', 1), LIM = 0.5, AIM = 0.3;
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fv-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT, pc = v => Math.round(v * 100) + '%';
const OPPS = ['Barnsley', 'Wigan', 'Stockport', 'Reading', 'Exeter', 'Lincoln', 'Burton', 'Wycombe', 'Bolton', 'Cambridge', 'Mansfield', 'Leyton'];
const SCORERS = ['Wood', 'Kemp', 'Walker', 'Hart', 'Cook'];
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
  await pg.evaluate(() => new Promise(r => { if (YG.fcLines || !YG.loadMod) return r(); YG.loadMod('fclines', r); setTimeout(r, 3000); }));
  await pg.evaluate(() => new Promise(r => { localStorage.removeItem('yagobi.fcplus.r'); if (YG.fcPlus || !YG.loadMod) return r(); YG.loadMod('fcplus', r); setTimeout(r, 3000); }));   // fcp-v1
  const CC = arg('--concept', ''); if (CC) { await pg.evaluate(cc => { const c = JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}'); c.concept = cc; localStorage.setItem('yagobi.fanchat', JSON.stringify(c)); return new Promise(r => { YG.loadMod('fcconcept', r); setTimeout(r, 3000); }); }, CC); console.log('── 채팅 컨셉 ' + CC + ' ──'); }
  // ── fan chat: a typical match ≈ 180 lines (scale 2 ≈ 330, a long match watched in full) ──
  const res = [];
  for (let k = 0; k < N; k++) {
    const kind = ['W', 'D', 'L'][k % 3], opp = OPPS[k % OPPS.length], sc = [SCORERS[k % 5], SCORERS[(k + 2) % 5]];
    res.push(await pg.evaluate(({ k, opp, sc, kind, S }) => {
      const F = YG.mods.fanchat, C = F._debug(), out = []; if (F._simStart) F._simStart('sim|' + k + '|' + opp, opp); else { C.id = 'sim|' + k; C.recent = []; C.ctx.os = opp; }
      const snap = C.snap; const set = (min, us, ts) => { snap.min = min; snap.us = us; snap.ts = ts; };
      const run = (sit, n, x) => { C.q = []; F._burst(sit, x || {}, n); C.q.forEach(j => { if (j.tpl && !j.sys) out.push({ t: j.tpl, s: F._fill(j.tpl, j.x || {}).replace(/<[^>]+>/g, '').trim(), sit, per: j.who && j.who.per, st: j.st ? 1 : 0 }); }); C.q = []; for (const w of C.roster) w.busy = 0; };
      const idle = (n, a, z) => { n = Math.round(n * S); for (let i = 0; i < n; i++) { set(Math.round(a + (z - a) * i / n), snap.us, snap.ts); const s = snap.min < 12 && !snap.us && !snap.ts ? 'idle0' : snap.us > snap.ts ? 'idleW' : snap.us < snap.ts ? 'idleL' : 'idleD'; run(s, 1); } };
      // W: 1-0, 1-1, 2-1 · D: 0-1, 1-1 · L: 0-1, 1-1, 1-2
      const g1 = kind === 'W' ? [1, 0] : [0, 1], g2 = [1, 1], g3 = kind === 'W' ? [2, 1] : kind === 'L' ? [1, 2] : [1, 1];
      set(0, 0, 0); run('kick', 8); idle(14, 1, 20); run('bigU', 5); idle(8, 20, 27);
      set(28, g1[0], g1[1]); run(g1[0] ? 'goal' : 'conc', g1[0] ? 10 : 8, { g: sc[0] }); idle(14, 29, 44); run('half', 6); run('half2', 4); idle(10, 46, 57);
      set(58, g2[0], g2[1]); run(g1[0] ? 'conc' : 'goal', g1[0] ? 8 : 10, { g: sc[1] }); idle(8, 58, 65); run('sub', 2, { p: sc[1] }); run('sub', 2, { p: 'Hart' }); idle(8, 65, 73); run('bigT', 4);
      if (kind !== 'D') { set(74, g3[0], g3[1]); run(kind === 'W' ? 'goal' : 'conc', kind === 'W' ? 10 : 8, { g: sc[0] }); }
      idle(10, 75, 85); run('hiR', 2, { p: sc[0] }); run('loR', 2, { p: 'Hart' }); run('late', 6); idle(6, 86, 90); run(kind === 'W' ? 'ftW' : kind === 'L' ? 'ftL' : 'ftD', 10);
      // fcp-v1 (6.0.9): the new lists of mod-fcplus.js count too — two polls, chants, other grounds and YagoBet replies as a heavy match has them
      const X = YG.fcPlus; if (X) { X._new('sim|' + k); const D = { pvSay: 8, pvWin: 2, pvLose: 1, ch: 1, pl: 1, chase: kind === 'W' ? 0 : 1, hold: kind === 'W' ? 1 : 0, goal: kind === 'W' ? 1 : 0, osUp: 1, osDn: 1, upRe: 2, cashRe: 1, hitRe: 2, mt_six_k: 3, mt_six_i: 2, mt_six_u: 1, mt_six_t: 1 }; D['mt_six_' + kind] = 2;   // mt-v1: worst case, every match a 6-pointer
        Object.keys(D).forEach(key => { for (let i = 0; i < D[key]; i++) { const t = X.line(key, { w: 'A', l: 'B', o: 'X', n: 3, cs: 'C', p: 'P', g: 'G' }); if (t) out.push({ t: 'px:' + t, s: t, sit: 'px' }); } }); }
      if (F._simEnd) F._simEnd();
      return out; }, { k, opp, sc, kind, S: SCALE }));
  }
  const ov = (cur, prevs, f) => { const P = new Set(); prevs.forEach(p => p.forEach(x => P.add(f(x)))); const c = cur.map(f); return c.length ? c.filter(x => P.has(x)).length / c.length : 0; };
  const win = (R, f, w) => { const v = []; for (let i = 1; i < R.length; i++) v.push(ov(R[i], R.slice(Math.max(0, i - (w - 1)), i), f)); return { max: v.length ? Math.max(...v) : 0, avg: v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0 }; };
  const T = x => x.t, out = { n: N, scale: SCALE, fan: {}, co: {} };
  for (const w of [2, 3, 5, 10]) if (N >= Math.min(w, 2)) out.fan[w] = win(res, T, w);
  ok('F1', out.fan[3].max < LIM, `팬 채팅 3경기 기준: 앞 두 경기와 겹친 줄 최대 ${pc(out.fan[3].max)} · 평균 ${pc(out.fan[3].avg)} (기준 < 50%) · 경기당 ${Math.round(res.reduce((a, r) => a + r.length, 0) / N)}줄`);
  ok('F2', out.fan[3].max < AIM, `팬 채팅 3경기 목표 ${AIM * 100}% 아래`);
  if (N >= 5) ok('F5', out.fan[5].max < LIM, `팬 채팅 5경기 기준: 최대 ${pc(out.fan[5].max)} · 평균 ${pc(out.fan[5].avg)}`);
  if (N >= 10) ok('F10', out.fan[10].max < LIM, `팬 채팅 10경기 기준: 최대 ${pc(out.fan[10].max)} · 평균 ${pc(out.fan[10].avg)}`);
  // ── 비서: her real match tick, minute by minute; her words with the numbers and the opponent taken out ──
  const CO = [];
  for (let k = 0; k < N; k++) CO.push(await pg.evaluate(({ k, opp, kind }) => { const base = JSON.parse(JSON.stringify(YG.state.data)), m0 = base.liveMatch.match, mh = m0.home === base.club; if (mh) m0.away = opp; else m0.home = opp; m0.date = '2027-' + String(10 + (k % 3)).padStart(2, '0') + '-' + String(1 + k).padStart(2, '0');
    const out = []; let lastT = ''; YG.state.coPrev = null;
    const sc = (min) => kind === 'W' ? (min >= 74 ? [2, 1] : min >= 58 ? [1, 1] : min >= 28 ? [1, 0] : [0, 0]) : kind === 'L' ? (min >= 74 ? [1, 2] : min >= 58 ? [1, 1] : min >= 28 ? [0, 1] : [0, 0]) : (min >= 58 ? [1, 1] : min >= 28 ? [0, 1] : [0, 0]);
    for (let min = 0; min <= 94; min++) { const d = JSON.parse(JSON.stringify(base)), m = d.liveMatch.match; m.time = String(min) + ':00'; m.playing = 'True'; m.live = true; m.done = false; m.period = min >= 45 && min < 46 ? 'HalfTime' : '';
      const s = sc(min); if (mh) { m.hs = String(s[0]); m['as'] = String(s[1]); } else { m['as'] = String(s[0]); m.hs = String(s[1]); }
      let ev = null; try { ev = YG._coTick(d); } catch (e) { out.push({ err: String(e) }); }
      if (ev && ev.text && ev.text !== lastT) { lastT = ev.text; out.push({ k: ev.k, t: String(ev.text).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }); } }
    if (YG._coFlush) YG._coFlush();
    return out; }, { k, opp: OPPS[k % OPPS.length], kind: ['W', 'D', 'L'][k % 3] }));
  const norm = x => x.t ? x.t.replace(/[0-9]+(\.[0-9]+)?/g, '#').replace(new RegExp(OPPS.join('|'), 'g'), '@') : '';
  const coErr = CO.flat().filter(x => x.err); const cc = CO.map(r => r.filter(x => x.t));
  for (const w of [2, 3, 5, 10]) if (N >= Math.min(w, 2)) out.co[w] = win(cc, norm, w);
  ok('B1', cc.every(r => r.length >= 4) && !coErr.length, `비서가 경기마다 한 말 ${cc.map(r => r.length).join('/')}줄 ${coErr.length ? coErr[0].err : ''}`);
  ok('B3', out.co[3].max < LIM, `비서 3경기 기준: 최대 ${pc(out.co[3].max)} · 평균 ${pc(out.co[3].avg)} (숫자·상대 이름 빼고 같은 문장)`);
  if (N >= 5) ok('B5', out.co[5].max < LIM, `비서 5경기 기준: 최대 ${pc(out.co[5].max)} · 평균 ${pc(out.co[5].avg)}`);
  if (N >= 10) ok('B10', out.co[10].max < LIM, `비서 10경기 기준: 최대 ${pc(out.co[10].max)} · 평균 ${pc(out.co[10].avg)}`);
  // jacob 12-11 05:21 KST: also counted sentence by sentence (one 비서 message holds 2–4 sentences; a fixed sentence like '초반 10분은 차분하게 가요.' must not come back every match). Bare scorelines ('2-1.') are left out.
  const sents = cc.map(r => r.flatMap(x => x.t.split(/(?<=[.!?])\s+/).map(t => ({ t: t.trim() }))).filter(x => norm(x).replace(/[#@\s.,!?'-]/g, '').length >= 4));
  out.cos = {}; for (const w of [3, 10]) if (N >= w) out.cos[w] = win(sents, norm, w);
  if (N >= 3) ok('B3s', out.cos[3].max < LIM, `비서 문장 하나하나 3경기 기준: 최대 ${pc(out.cos[3].max)} · 평균 ${pc(out.cos[3].avg)} · 경기당 ${Math.round(sents.reduce((a, r) => a + r.length, 0) / N)}문장`);
  if (N >= 10) ok('B10s', out.cos[10].max < LIM, `비서 문장 하나하나 10경기 기준: 최대 ${pc(out.cos[10].max)} · 평균 ${pc(out.cos[10].avg)}`);
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  if (!A.includes('--quiet')) {
    const P = new Set(); res.slice(0, -1).slice(-2).forEach(r => r.forEach(x => P.add(x.t))); const L = res[res.length - 1];
    const bySit = {}; L.forEach(x => { bySit[x.sit] = bySit[x.sit] || [0, 0]; bySit[x.sit][0]++; if (P.has(x.t)) bySit[x.sit][1]++; }); console.log('마지막 경기 상황별 (줄/앞 두 경기와 겹침):', JSON.stringify(bySit));
    const Q = new Set(); cc.slice(0, -1).slice(-2).forEach(r => r.forEach(x => Q.add(norm(x)))); console.log('비서 겹친 말:', cc[cc.length - 1].filter(x => Q.has(norm(x))).map(x => x.k + ':' + x.t.slice(0, 40)).join(' | '));
  }
  if (arg('--json')) fs.writeFileSync(arg('--json'), JSON.stringify(out));
  if (arg('--dump')) fs.writeFileSync(arg('--dump'), JSON.stringify({ fan: res, co: cc, cos: sents }));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2]); }); console.log(bad ? 'FAIL ' + bad : 'OK ' + rows.length); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
