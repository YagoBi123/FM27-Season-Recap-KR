// AI 경기 기사가 신문에 안 나옴 (PC 12-11: Codex wrote this edition's piece, the paper kept saying 'AI가 쓰는 중', then '아직 AI가 쓴 글이 없어요').
// usage: node aip_test.js <live dir> [port]. The AI's own column for the last match shows on page 2 of FM Sports Daily as 'AI 기자의 시선',
// and with no piece and nothing being written, no endless '쓰는 중' line.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27284);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'aip-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1100 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  await pg.evaluate(() => new Promise(r => YG.loadMod('ai', r))); await sleep(300);
  const r = await pg.evaluate(() => {
    const d = YG.data(); d.ai = Object.assign({}, d.ai || {}, { edition: 'ai' }); delete d.ai.lastMatch; delete d.ai.writtenAt;
    const g = d.recent[0], base = 'paper.' + g.date + '.' + String(g.opp || '').replace(/[^\w가-힣]/g, '').slice(0, 12), id = base + '.' + g.gf + '-' + g.ga;
    const col = { column: { title: 'AIP 칼럼 제목', lead: 'AIP 첫 문단', paragraphs: ['둘째 문단'] } }, s = {}; s[id] = { at: '', en: 'codex', t: Date.now(), raw: JSON.stringify(col) };
    localStorage.setItem(YG.careerKey(d, 'aipc'), JSON.stringify(s));
    const pp = YG.mods.ai.paperPiece(d); return { pp: pp && pp.title, about: pp && pp.about, opp: g.opp };
  });
  ok('piece', r.pp === 'AIP 칼럼 제목' && r.about === r.opp, 'paperPiece reads the stored column: ' + JSON.stringify(r));
  const t = await pg.evaluate(() => { const d = YG.data(), P = YG.paperParts(d); d.seasonComplete = true; const Q = YG.paperParts(d); delete d.seasonComplete; return { normal: P.aiLast, end: Q.aiLast }; });
  ok('where', /AIP 칼럼 제목/.test(t.normal) && !/쓰는 중/.test(t.normal), 'normal week: 3면 경기 기사 = the AI edition column, no 쓰는 중: ' + t.normal.slice(0, 120));
  ok('season', /AIP 칼럼 제목/.test(t.end) && !/쓰는 중/.test(t.end), 'season end: the AI column is the 경기 기사: ' + t.end.slice(0, 120));
  const u = await pg.evaluate(() => { const d = YG.data(); const g = d.recent[0], o = g.gf; g.gf = +g.gf + 7; const r = YG.paperParts(d).aiLast; g.gf = o; return r; });
  ok('none', /아직 없어요/.test(u) && !/쓰는 중/.test(u), 'no piece, nothing writing: one quiet line: ' + u.slice(0, 100));
  // run-sig-v1: the same day played twice with the same score but other goals: the first run's piece does not stand in the second run's paper
  const w = await pg.evaluate(() => { const d = YG.data(), g = d.recent[0], day = String(g.date).slice(0, 10), was = YG.mcStore, n = (+g.gf) + (+g.ga);
    const mins = k => Array.from({ length: +g.gf }, (_, i) => 'Kim ' + (k + i) + "'").join(', ') + ';' + Array.from({ length: +g.ga }, (_, i) => 'Son ' + (k + 20 + i) + "'").join(', ');
    let sc = mins(10); YG.mcStore = () => ({ list: [{ date: day, hs: g.gf, as: g.ga, scorers: sc }] });
    const id0 = YG.mods.ai._runId(d); YG.mods.ai._noteRun(d, id0); const one = !!YG.mods.ai.paperPiece(d); sc = mins(30); const two = !!YG.mods.ai.paperPiece(d), id2 = YG.mods.ai._runId(d); sc = mins(10); const back = !!YG.mods.ai.paperPiece(d);
    YG.mcStore = was; return { n, one, two, back, id0, id2 }; });
  ok('run', w.n > 0 && w.one && !w.two && w.back && w.id2.length < 60 && w.id2.indexOf(w.id0) === 0, 'same score, other goals = another piece: ' + JSON.stringify(w));
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
