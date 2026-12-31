// node tests/recap.cjs [patched source root]. No FM process, files, network, or browser profile.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(process.argv[2] || '.');
const E = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

for (const edition of ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live']) {
  const file = name => fs.readFileSync(path.join(root, edition, name), 'utf8');
  assert.match(file('index.html'), /data-rv="decide"[^>]*data-own/);
  const club = 'City & <Test>';
  const d = { career: 'fixture', club, division: 'League', season: '2028/29', gameDate: '2028-09-14',
    careerSeasons: [{ season: '2025/26', club, division: 'Old league' }] };
  const prev = { ...d, season: '2027/28', gameDate: '2028-05-14', seasonComplete: true };
  const snap = [{ id: 'old', season: prev.season, club, d: prev }];
  const input = [0.125, 0.375, -1.875, 1.25, -0.25, 0.5, null, 0.125].map((delta, i) => ({
    id: i + '"', date: '2028-08-0' + (i + 1), title: 'Case' + i + '<x>' + 'Long'.repeat(24), ready: i < 6,
    delta, a: { ppg: 2, n: i < 6 ? 8 : i === 6 ? 2 : 5, home: 2 }, b: { ppg: 2 + delta, home: 4 },
    sentence: i < 6 ? '그 뒤에 만난 상대의 평균 순위도 낮아졌어요.' : 'never print',
    reason: '경기가 모자라요. <x>', others: i === 2 ? [{ title: '다른 결정' }] : []
  }));
  const reads = [], opens = [], asked = [], waits = [];
  const decide = {
    read(data, season) { reads.push({ data, season }); return { events: season === d.season ? input : [] }; },
    open(...args) { opens.push(args); }
  };
  const mods = { rvault: { rows: () => [] } };
  const YG = { mods, reviewChapters: () => [{key:'home', title:'지금까지'}], reviewFinal: S => !!S?.seasonComplete };
  const state = { mode: 'report', rvPage: 'decide', rvLook: 'now', data: d };
  const article = { querySelector: () => true, dataset: { sdSeason: d.season } };
  const view = { innerHTML: '', rvBound: true, classList: { toggle() {}, remove() {} }, isConnected: true,
    setAttribute() {}, removeAttribute() {}, getAttribute() {}, querySelectorAll: () => [],
    querySelector: q => q === '.sd-report' ? article : null };
  const document = { querySelectorAll: () => [], createElement: () => ({}), head: { insertBefore() {} },
    documentElement: { getAttribute() {} }, body: { classList: { toggle() {} } } };
  const context = vm.createContext({ document, window: { YG }, localStorage: { setItem() {} } });
  const load = name => vm.runInContext(file('mod-' + name + '.js'), context, {filename: name});
  load('seasonpages');
  const api = mods.seasonpages({
    state, esc: E, $: () => view, srKey: () => 'old-pages', rvSnapKey: () => 'snaps',
    loadJson: key => key === 'snaps' ? snap : [], seasonSortKey: parseInt, matchOnNow: () => false,
    loadMod(name, done) { asked.push(name); waits.push(() => {
      if (name === 'recq') mods.recq = {};
      else if (name === 'decide') mods.decide = decide;
      else load(name);
      done();
    }); }
  });
  assert.deepEqual(asked, []);
  api.renderReview(d);
  while (waits.length) waits.shift()();
  assert.deepEqual(asked.slice(-3), ['recq', 'decide', 'seasondecide']);
  assert.equal(reads.at(-1).data, d);
  const html = view.innerHTML;
  assert.match(html, /올해를 바꾼 결정/);
  assert.match(html, /6건 중 5건/);
  assert.match(html, /다른 결정 1건이 겹쳐요/);
  assert.match(html, /그 뒤에 만난 상대의 평균 순위도 낮아졌어요/);
  assert.match(html, /아직 비교하기 어려워요 · 2건/);
  assert.equal((html.match(/각 5경기/g) || []).length, 1);
  assert.ok(html.includes(E(input[2].title)) && html.includes(E(club)));
  assert.doesNotMatch(html, /Case0|<x>|<Test>|never print|최고의 한 수|승률|때문에|덕분에|효과|NaN|undefined/);
  const ids = [...html.matchAll(/data-sd-open="(\d)&quot;"/g)].map(m => +m[1]);
  assert.deepEqual(ids, [2,3,5,1,4,6,7]);
  assert.equal(input[0].delta, 0.125, 'cached source order must be intact');
  article.onclick({target: {closest: () => ({dataset: {sdOpen: input[2].id}})}});
  assert.deepEqual(opens, [[d.season, input[2].id]]);

  state.rvSeason = 'old';
  api.renderReview(d);
  assert.equal(reads.at(-1).season, prev.season);
  assert.equal(reads.at(-1).data.gameDate, prev.gameDate);
  assert.equal(reads.at(-1).data._rvArchived, true);
  assert.match(view.innerHTML, /이 시즌의 기록에서/);
  state.rvSeason = 'past|' + club + '|2025/26';
  api.renderReview(d);
  assert.equal(reads.at(-1).season, '2025/26');
  assert.equal(reads.at(-1).data.division, 'Old league');
  state.rvSeason = 'old';
  d.gameDate = '2027-12-20';
  api.renderReview(d);
  assert.equal(reads.at(-1).data.gameDate, d.gameDate);
  assert.equal(prev.gameDate, '2028-05-14');
  state.rvShot = true;
  state.rvSeason = 'live';
  api.renderReview(d);
  assert.match(view.innerHTML, /올해를 바꾼 결정/);
  assert.doesNotMatch(view.innerHTML, /data-sd-open/);
  console.log(edition + ' recap ok');
}
