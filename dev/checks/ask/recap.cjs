// node dev/checks/ask/recap.cjs [source root]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
for (const edition of ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live']) {
  const file = name => fs.readFileSync(path.join(root, edition, name), 'utf8');
  assert.match(file('index.html'), /data-rv="ask"[^>]*data-own/);
  const d = { career: 'test', club: '남해 <FC>', season: '2028/29', gameDate: '2029-05-21', division: '정규 리그' };
  d.careerSeasons = [{ club: d.club, season: '2025/26', division: '1부' }];
  const prev = { ...d, season: '2027/28', gameDate: '2028-05-01', seasonComplete: true };
  const snap = [{ id: 'old', club: d.club, season: prev.season, d: prev }];
  function fixture(i, season, date) {
    return { season, club: d.club, date, kind: ['streak', 'shots', 'late', 'share', 'first', 'mark'][i % 6],
      comp: i % 2 ? '컵' : '리그', opp: '팀 "' + i + '"', st: 'ok', change: i === 3 ? 90 : i, ev: [{ g: 1 }], i };
  }
  const rows = Array.from({ length: 31 }, (_, i) => fixture(i, d.season, new Date(Date.UTC(2028, 7, 4 + i * 8)).toISOString().slice(0, 10)));
  Object.assign(rows[3], { n: 4, people: [5, 2], ev: Array.from({ length: 8 }, (_, i) => ({ gf: i < 4 ? 2 : 1 })) });
  rows[0].st = 'absent'; rows[0].change = 200;
  rows[27].st = 'missing'; rows[28].st = 'moved';
  const past = [fixture(42, prev.season, '2027-10-19'), fixture(43, prev.season, '2028-03-30')];
  const reads = [], waits = [], asked = [], charts = [];
  const oneq = {
    history(data, season) { reads.push([data, season]); return season === d.season ? rows : season === prev.season ? past : []; },
    question: a => '질문' + a.i + '<x>' + 'long'.repeat(15),
    reason: a => '경기 전 ' + a.i + ' <x>',
    reply: a => a.st === 'absent' ? '미출전' : '대답' + a.i + ' <x>',
    graph: (a, side) => { charts.push([a.i, side]); return '<div class="chart"></div>'; },
    graphCss: '.chart{display:grid}'
  };
  const state = { data: d, mode: 'report', rvPage: 'ask', rvLook: 'now' };
  const mods = { rvault: { rows: () => [] } }, styles = [];
  const YG = { cleanName: x => x, lastName: x => String(x || '').split(' ').at(-1), mods, reviewChapters: () => [{ key: 'home', title: '홈' }], reviewFinal: s => !!s?.seasonComplete };
  const day = {}, attr = {}, b = { dataset: { askDay: '0' }, setAttribute(k, v) { attr[k] = v; }, getAttribute: k => attr[k] };
  const article = { querySelector: s => s === '.aq-day' ? day : attr['aria-pressed'] === 'true' ? b : null };
  const view = { getAttribute() {}, setAttribute() {}, removeAttribute() {}, rvBound: true, isConnected: true,
    classList: { toggle() {}, remove() {} }, querySelector: s => s === '.aq-review' ? article : null, querySelectorAll: () => [] };
  const document = { addEventListener() {}, querySelectorAll: () => [], createElement: () => ({}), head: { insertBefore: e => styles.push(e) },
    documentElement: { getAttribute() {} }, body: { classList: { toggle() {} } } };
  const context = vm.createContext({ document, window: { YG }, localStorage: { setItem() {} } });
  const load = name => vm.runInContext(file('mod-' + name + '.js'), context, { filename: name });
  load('seasonpages');
  const api = mods.seasonpages({
    state, esc: escape, $: () => view, srKey: () => 'pages', rvSnapKey: () => 'snaps', seasonSortKey: parseInt,
    loadJson: k => k === 'snaps' ? snap : [], matchOnNow: () => false,
    loadMod(name, done) {
      asked.push(name);
      waits.push(() => { if (name === 'oneq') mods.oneq = oneq; else if (name === 'recq') mods.recq = { rows: () => [] }; else load(name); done(); });
    }
  });
  function draw() {
    api.renderReview(d);
    while (waits.length) waits.shift()();
    return view.innerHTML;
  }
  assert.deepEqual(asked, []);
  const html = draw();
  assert.deepEqual(asked.slice(-2), ['oneq', 'seasonask']);
  assert.ok(styles.find(s => s.id === 'rvLookCss-ask').textContent.includes(oneq.graphCss));
  assert.equal(reads.at(-1)[1], d.season);
  assert.deepEqual(charts, [[3, 'before'], [3, 'after']]);
  assert.match(html, /올해의 질문들/);
  assert.match(html, /영입 전 4경기[\s\S]*팀 8골 · 득점한 선수 5명/);
  assert.match(html, /영입 뒤 4경기[\s\S]*팀 4골 · 득점한 선수 2명/);
  assert.match(html, /aq-summary">대답3/);
  assert.match(html, /기억에 남는 질문 셋/);
  assert.match(html, /물은 경기<b>29/);
  assert.match(html, /답이 나온 경기<b>28/);
  assert.match(html, /미출전<b>1/);
  assert.equal((html.match(/aq-memory"/g) || []).length, 3);
  assert.equal((html.match(/data-ask-day=/g) || []).length, 29);
  assert.ok(html.includes(escape(d.club)) && html.includes(escape(oneq.question(rows[3]))));
  assert.ok(html.indexOf('datetime="2028-12"') < html.indexOf('datetime="2029-01"'));
  assert.doesNotMatch(html, /<x>|<FC>|질문27|질문28|때문에|효과|덕분에|NaN|undefined/);
  assert.equal(rows[0].i, 0, 'preserve source order');
  const click = () => article.onclick({ target: { closest: () => b } });
  click();
  assert.match(day.innerHTML, /질문0[\s\S]*미출전/);
  click();
  assert.equal(day.innerHTML, '');
  b.dataset.askDay = '28';
  click();
  assert.match(day.innerHTML, /질문30[\s\S]*대답30/);
  assert.doesNotMatch(day.innerHTML, /<x>|팀 "30"/);
  state.rvSeason = 'old';
  const archive = draw();
  assert.equal(reads.at(-1)[1], prev.season);
  assert.match(archive, /질문42[\s\S]*질문43/);
  assert.doesNotMatch(archive, /aq-lead|기억에 남는 질문 셋/);
  d.gameDate = '2027-11-01';
  assert.doesNotMatch(draw(), /질문43/);
  assert.equal(prev.gameDate, '2028-05-01');
  state.rvSeason = 'past|' + d.club + '|2025/26';
  assert.match(draw(), /질문이 아직 없어요/);
  assert.equal(reads.at(-1)[1], '2025/26');
  d.gameDate = '2029-05-21';
  state.rvSeason = 'live'; state.rvShot = true;
  const picture = draw();
  assert.match(picture, /올해의 질문들/);
  assert.doesNotMatch(picture, /data-ask-day=|동그라미를 누르면/);
  assert.match(file('mod-recapshot.js'), /key === 'ask' [^\n]+await T\.own\(key\)/);
  state.rvShot = false; rows.splice(5);
  assert.doesNotMatch(draw(), /aq-lead/, 'four answers plus a nonappearance');
  rows.push(fixture(5, d.season, '2029-03-01'));
  assert.match(draw(), /aq-lead/);
  Object.assign(rows[1], { n: 4, before: 7.5, after: 14.5, change: 120 });
  assert.match(draw(), /포메이션 변경 전 4경기[\s\S]*경기당 슈팅 7.5회[\s\S]*포메이션 변경 뒤 4경기[\s\S]*경기당 슈팅 14.5회/);
  assert.match(file('mod-lobby.js'), /last.page === 'ask'.*key: 'ask'/);
  console.log(edition + ' ask recap ok');
}
