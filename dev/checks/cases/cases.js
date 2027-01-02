// 경우의 수 점검 (cases): drives 야고비 through many FM situations on the mock server and checks each one.
// usage: node dev/checks/cases/cases.js [live dir] [--only <family|scenario substring>] [--out <dir>] [--port N] [--jobs N]
//   live dir defaults to ai/SeasonRecapAI/live of this worktree. Exit 1 if any case fails.
// Families live in fam-*.js (one per matrix doc in idle-qa/case-matrix/). Each case row: id · title · ✅/❌ · note.
const fs = require('fs'); const path = require('path');
const { Run, H } = require('./lib');
const args = process.argv.slice(2); const opt = {}; const pos = [];
for (let i = 0; i < args.length; i++) { if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else pos.push(args[i]); }
const LIVE = path.resolve(pos[0] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
const OUT = opt.out || path.join(require('os').tmpdir(), 'yagobi-cases');
fs.mkdirSync(OUT, { recursive: true });
const fams = fs.readdirSync(__dirname).filter(f => /^fam-.*\.js$/.test(f)).sort();
let scen = []; for (const f of fams) scen = scen.concat(require('./' + f).map(s => Object.assign({ file: f }, s)));
if (opt.only) scen = scen.filter(s => (s.fam + ' ' + s.name + ' ' + s.file).toLowerCase().includes(opt.only.toLowerCase()));
(async () => {
  // --jobs N: N workers, each with its own mock server + browser (default 3; about 10 minutes for everything)
  const J = Math.max(1, Math.min(+(opt.jobs || 3), scen.length)); const port0 = +(opt.port || 27311);
  const all = []; const t0 = Date.now(); let next = 0;
  async function worker(w) {
    const R = new Run(LIVE, port0 + w * 10); await R.start();
    while (next < scen.length) {
      const i = next++, s = scen[i];
      const h = new H(R, s); const t = Date.now(); R.ctl({ mode: 'idle' }); await new Promise(r => setTimeout(r, 300));   // no leftover result from the last scenario
      try { await s.run(h); } catch (e) { h.ok(s.fam + '-crash', s.name + ' (점검 도구가 멈춤)', false, String(e && e.stack || e).slice(0, 300)); }
      await h.close();
      h.res.forEach(r => { r.order = i; all.push(r); });
      const f = h.res.filter(r => r.ok === false && !r.known).length;
      console.log((f ? '❌' : '✅') + ' ' + s.fam + ' · ' + s.name + ' — ' + h.res.length + '개 중 ' + (h.res.length - f) + ' 통과 (' + Math.round((Date.now() - t) / 1000) + 's)');
      for (const r of h.res.filter(r => r.ok === false)) console.log('    ' + (r.known ? '⏳ ' : '❌ ') + r.id + ' ' + r.title + (r.note ? ' — ' + r.note : ''));
    }
    await R.stop();
  }
  await Promise.all(Array.from({ length: J }, (_, w) => worker(w)));
  all.sort((a, b) => a.order - b.order);
  const known = all.filter(r => r.ok === false && r.known), fail = all.filter(r => r.ok === false && !r.known), pass = all.filter(r => r.ok === true), info = all.filter(r => r.ok === null);
  let md = '# 경우의 수 점검 결과\n\n빌드: `' + LIVE + '` · ' + new Date().toISOString() + ' · ' + Math.round((Date.now() - t0) / 1000) + '초\n\n';
  md += '**' + all.length + '개 중 ' + pass.length + '개 통과, ' + fail.length + '개 실패' + (known.length ? ', 이미 고칠 예정 ' + known.length + '개' : '') + (info.length ? ', 기록만 ' + info.length + '개' : '') + '**\n\n✅ 통과 · ❌ 실패 · ⏳ 알려진 문제 (고칠 버전 메모) · ℹ️ 기록만 (정답이 정해지지 않은 동작)\n\n';
  const byFam = {}; all.forEach(r => (byFam[r.fam] = byFam[r.fam] || []).push(r));
  for (const f of Object.keys(byFam)) {
    md += '## ' + f + '\n| # | 경우 | 결과 | 메모 |\n|---|---|---|---|\n';
    for (const r of byFam[f]) md += '| ' + r.id + ' | ' + r.title + ' | ' + (r.ok === true ? '✅' : r.known ? '⏳' : r.ok === false ? '❌' : 'ℹ️') + ' | ' + (r.known ? '[' + r.known + '] ' : '') + String(r.note || '').replace(/\|/g, '/').replace(/\n/g, ' ') + ' |\n';
    md += '\n';
  }
  fs.writeFileSync(path.join(OUT, 'report.md'), md); fs.writeFileSync(path.join(OUT, 'result.json'), JSON.stringify(all, null, 1));
  console.log('\n' + all.length + '개 중 ' + pass.length + '개 통과, ' + fail.length + '개 실패, ' + known.length + '개 알려진 문제 → ' + path.join(OUT, 'report.md'));
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
