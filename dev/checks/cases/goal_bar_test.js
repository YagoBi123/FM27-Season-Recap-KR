// goal-bar-v1 (jacob 12-28 '대회마다 다 만들자'): the 16 competition goal bars. The packs, the lists on both sides, and the preview that plays the film FM paints.
// usage: node dev/checks/cases/goal_bar_test.js [repo root] [folder with films]   the films come from dev/checks/goal_bar; without them a small made-up one is played. SHOT=<folder> saves pictures
'use strict';
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..')), films = process.argv[3], eds = ['ai/SeasonRecapAI', 'basic/SeasonRecap'], read = (ed, f) => fs.readFileSync(path.join(root, ed, f));
for (const f of ['live/mod-goalfx.js', ...['GoalBar', 'GoalBar.Scenes', 'GoalBarInk', 'GoalBarLogo', 'GoalBarFilm', 'GoalFxArt', 'CompMark', 'ReportPanel.InFmGoalFx', 'ReportPanel.InFmGoalBar'].map(n => 'src/SeasonReview/' + n + '.cs')])
  assert(read(eds[0], f).equals(read(eds[1], f)), f + ' differs between the editions');
const ids = /Ids = \{([^}]+)\}/.exec(read(eds[0], 'src/SeasonReview/GoalBar.cs'))[1].match(/\w+/g), web = /var BARS = '([^']+)'/.exec(read(eds[0], 'live/mod-goalfx.js'))[1].split(' ');
assert.deepEqual(web, ids, 'the page and FM know the same bars'); assert.equal(ids.length, 16);
for (const ed of eds) {
  assert(read(ed, 'src/SeasonReview/LiveServer.cs').includes('"/goalbar/"'), ed + ' serves the films');
  for (const id of ids) {
    const b = zlib.inflateRawSync(read(ed, 'infm/goalfx-' + id + '.bin')), spec = JSON.parse(b.subarray(6, 6 + b.readUIntLE(3, 3)));
    assert(spec.bar && spec.bar.length === 2 && !spec.nodes.length, id + ' is a bar'); assert(id === 'dsc' || spec.sprites.some(s => s[0] === 'em'), id + ' has our own mark');
    const row = zlib.inflateRawSync(read(ed, 'infm/goalfx-row-' + id + '.bin')), at = JSON.parse(row.subarray(6, 6 + row.readUIntLE(3, 3)));
    assert.equal(spec.bar[0], at.y - 10, id + ': the bar stands on the row of the scorer');
    for (const f of spec.fonts) assert(fs.existsSync(path.join(root, ed, 'infm/goalfx-font-' + f + '.bin')), id + ' font ' + f);
  }
}
// 138 frames of 60 x 15: the red part says which frame it is, crests at both ends.
function madeUp(still) {
  const n = still ? 1 : 138, px = Buffer.alloc(60 * 15 * 4 * n, 255); for (let f = 0; f < n; f++) for (let i = 0; i < 900; i++) { const o = (f * 900 + i) * 4; px[o] = f; px[o + 1] = 40; px[o + 2] = 90; }
  const notes = Buffer.from(JSON.stringify({ w: 60, h: 15, n, rate: 30, settle: 2.9, box: [190, 170, 900, 225], crests: Array.from({ length: n }, () => [600, 340, 50, 1, 800, 340, 50, 1]) })), len = Buffer.alloc(4); len.writeInt32LE(notes.length);
  return Buffer.concat([Buffer.from('GB1'), len, notes, zlib.deflateRawSync(px, { level: 1 })]);
}
(async () => {
  const live = path.join(root, eds[0], 'live'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1660, height: 780 } }), errs = [], asked = []; p.on('pageerror', e => errs.push(e.message));
  await p.route('**/*', r => {
    const n = new URL(r.request().url()).pathname.slice(1); if (!n) return r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset=utf-8><body style="background:#3f7d4a;margin:0"><div id=r></div>' });
    if (n.startsWith('goalbar/')) { const k = n.slice(8), f = films && path.join(films, k); asked.push(k); if (k.startsWith('sci-')) return r.fulfill({ status: 404, body: '' }); return f && fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ body: madeUp(k.endsWith('1')) }); }
    const f = path.join(live, /\.bin$/.test(n) ? '../infm' : '', n); return fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' });
  });
  await p.goto('http://bar.test/'); await p.evaluate(() => { window.YG = { mods: {}, ourCast: () => ({ id: 'x', men: [{ no: 9 }, { no: 8 }] }) }; }); await p.addScriptTag({ url: '/mod-goalfx.js' });
  const inked = () => p.evaluate(() => [...document.querySelectorAll('canvas')].map(c => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 200; return [c.dataset.gx, n / (d.length / 4)]; }));
  await p.evaluate(ids => { r.innerHTML = ids.map((i, k) => `<canvas data-gx="${i}" data-gxn="${k % 3}" style="width:400px;height:180px;margin:2px"></canvas>`).join(''); YG.mods.goalfx.shop(r, { club: 'A', color: '#1b4fc0' }, false); }, ids);
  await p.waitForTimeout(3000); for (const [id, n] of await inked()) assert(id === 'sci' ? n < .01 : n > .1, 'tile ' + id + ' ' + n.toFixed(2));   // one film that does not come stops nobody else
  if (process.env.SHOT) await p.screenshot({ path: path.join(process.env.SHOT, 'bars.png') });
  assert.equal(asked.length, 16); assert(asked.every(k => k.endsWith('-40-1')), 'tiles ask for one picture');
  await p.evaluate(() => { r.innerHTML = '<canvas data-gx="nova" data-live="1" style="width:900px;height:400px"></canvas>'; window.F = 0; window.E = 0; const c = r.firstChild; c.addEventListener('goalfxend', () => E++); YG.mods.goalfx.shop(r, { club: 'A', color: '#1b4fc0' }, false); const g = c.getContext('2d'), o = g.clearRect.bind(g); g.clearRect = (...a) => { if (!E) F++; o(...a); }; });
  await p.waitForTimeout(3300); assert((await inked())[0][1] > .15, 'the big preview shows it'); await p.waitForFunction(() => E === 1, null, { timeout: 8000 });
  const f = await p.evaluate(() => F); assert(f > 90, 'it runs smoothly: ' + f + ' pictures of 138');
  await p.waitForTimeout(900); assert(asked.includes('nova-1-0-70-0'), 'then the next goal'); await p.evaluate(() => { r.innerHTML = ''; }); const n = asked.length; await p.waitForTimeout(1200); assert.equal(asked.length, n, 'nothing runs once it has left the page');
  assert.deepEqual(errs, []); await b.close(); console.log('goal bars ok, ' + f + ' pictures');
})().catch(e => { console.error(e); process.exit(1); });
