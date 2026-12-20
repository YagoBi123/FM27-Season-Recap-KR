// node dev/checks/cases/top10_01_test.js [live dir] — exercise the actual lazy board state without FM.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const dirs = process.argv[2] ? [process.argv[2]] :
  ['ai/SeasonRecapAI', 'basic/SeasonRecap'].map(dir => path.resolve(__dirname, '../../..', dir, 'live'));
for (const live of dirs) {
  const src = fs.readFileSync(path.join(live, 'mod-ppview.js'), 'utf8');
  const code = src.slice(src.indexOf('function sampleFollow4('), src.indexOf('function showFollow4('));
  assert.doesNotMatch(code, /setTimeout|setInterval|requestAnimationFrame|fetch\(/);
  const api = {};
  vm.runInNewContext(code, api);
  const row = { key: 'home|Bobby Pointon|10', p: { id: 10, shots: 1, keyPasses: 1, tackles: 1 } };
  const m = { live: true, hs: 1, as: 1, playing: 'True' };
  const model = { minute: 52, score: { hs: 1, as: 1 }, list: [row] };
  const v = { id: 'first', open: row.key };
  const paint = () => api.sampleFollow4(v, model, m, false), toggle = () => api.toggleFollow4(v);
  const changes = () => Array.from(v.follow.last.counts, (b, i) => api.followDelta4(v.follow.start.counts[i], b));
  paint(); toggle();
  model.score.wait = true; model.minute = 57; row.p.shots = 9; paint();
  assert.deepEqual(changes(), ['+0', '+0', '+0']);
  model.score.wait = false; m.replay = 'True'; paint();
  assert.equal(v.follow.last.minute, 52);
  m.replay = 'False'; model.minute = 64; row.p.shots = 3; row.p.keyPasses = 2; paint();
  assert.deepEqual(changes(), ['+2', '+1', '+0']);
  m.playing = 'False'; paint();
  model.minute = 68; m.playing = 'True'; row.p.shots = 5; paint();
  assert.equal(v.follow.end, true); assert.equal(v.follow.last.minute, 64);
  assert.deepEqual(changes(), ['+2', '+1', '+0']);
  toggle(); assert.equal(v.follow, null);
  m.overview = true; row.p.keyPasses = null; paint(); toggle(); paint();
  assert.equal(v.follow.end, false);
  m.overview = false; row.p.shots = 4; row.p.keyPasses = 3; row.p.tackles = null; paint();
  assert.deepEqual(changes(), ['—', '—', '—']);
  m.overview = true; paint(); assert.equal(v.follow.end, true);
  model.minute = 12; paint(); assert.equal(v.follow, null);
  toggle(); v.id = 'second'; paint(); assert.equal(v.follow, null);
  toggle(); row.p.id = 14; paint(); assert.equal(v.follow, null);
  toggle(); row.off = true; paint(); assert.equal(v.follow, null); assert.equal(v.sample, null);
  row.off = false; model.list.push(row); paint(); assert.equal(v.sample, null);
  model.list.pop(); paint(); toggle(); v.open = null; paint(); assert.equal(v.follow, null);
  // In-game UI checks are source guards only. Compiling and testing in FM is a separate PC step.
  const file = suffix => fs.readFileSync(path.join(live, '../src/SeasonReview/ReportPanel.InFmPp' + suffix + '.cs'), 'utf8');
  // AI reuses summary inputs, basic carries only the three follow counters.
  if (file('Data').includes('record struct PpFollowStats')) {
    assert.match(file('Data'), /FollowInputs\(int i\) => _text\[i\]\.Follow/);
    assert.match(file('Data'), /\.Follow\s*=\s*new PpFollowStats\(/);
  } else assert.match(file('Data'), /FollowInputs\(int i\) => _text\[i\]\.Inputs/);
  const board = file('4');
  assert.match(board, /BindP4Follow\(v, d, v.Order\[openRow\]\)/);
  assert.match(board, /!d.Held && !InFmStatsHeld/);
  assert.match(board, /f.End = f.Active && f.Ran && paused/);
  assert.match(board, /a < 0 \|\| b < a/);
  console.log('01 follow OK', path.basename(path.resolve(live, '..')));
}
