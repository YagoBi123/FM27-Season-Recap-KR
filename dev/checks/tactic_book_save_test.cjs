// Run the actual card with an in-memory match and a local POST recorder.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const file = path.resolve(__dirname, '../..', edition, 'live/mod-tacscore.js');
  const YG = { esc: String, mods: {}, formNow: () => '' };
  const posts = [];
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    window: { YG }, document: { getElementById: () => true },
    fetch(url, init) {
      posts.push([url, JSON.parse(init.body)]);
      return Promise.resolve({});
    }
  }, { filename: file });
  const A = {
    current: () => ({ name: 'Press', ip: '4-4-2' }),
    matchList: () => [{ id: 'm', date: '2026-09-01', gf: 1, ga: 0 }],
    save() {}
  };
  function show(careerRaw, careerGen = '', career = 'Group|2026-07-01', version = 1) {
    const d = { version, career, careerRaw, careerGen, club: 'City', season: '2026/27', gameDate: '2026-09-02' };
    YG.mods.tacscore.html(A, d, { use: { name: 'Press' }, games: { m: 'Press' } }, null);
  }

  show('A|2026-07-01');
  show('A|2026-07-01');
  show('B|2026-07-01');
  show('A|2026-07-01#City', '#r2026-07-13');
  show(null, '', 'Group|2026-07-01');
  show(null, '', 'A|2026-07-02', null);
  show(null, '', null);
  show('A|');
  show('-|2026-07-01');
  show('A|2026-07-01');
  try {
    assert.deepEqual(posts.map(p => p[1].Career), [
      'A|2026-07-01', 'B|2026-07-01', 'A#r2026-07-13|2026-07-01', 'A|2026-07-02', 'A|2026-07-01'
    ]);
    for (const [url, row] of posts) {
      assert.equal(url, '/api/tactics/book');
      assert.equal(row.Name, 'Press');
      assert.equal(row.Games, 1);
    }
    console.log('PASS', edition);
  } catch (error) {
    console.error('FAIL', edition, error.message);
    process.exitCode = 1;
  }
}
