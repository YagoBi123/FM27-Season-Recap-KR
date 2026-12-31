// 우리 리그의 역사 (mod-lgbook.js + app.js lgKeep): what is kept when the season turns, and which stories may be told. node dev/checks/lgbook_test.cjs
const fs = require('fs'), path = require('path'), assert = require('assert');
for (const ed of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const live = path.join(__dirname, '../..', ed, 'live'), store = {}, app = fs.readFileSync(path.join(live, 'app.js'), 'utf8');
  const loadJson = (k, f) => (store[k] ? JSON.parse(JSON.stringify(store[k])) : f), saveJson = (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); }, careerKey = (d, k) => k;
  const src = app.slice(app.indexOf('  function lgKeep('), app.indexOf('  function homeCkFill(')), state = {};
  const keep = new Function('seasonSortKey', 'careerKey', 'loadJson', 'saveJson', 'state', 'diagNote', app.match(/  function gameLive\(d\) .*/)[0] + '\n' + src + 'return tableCache;')((s) => +(String(s).match(/\d{4}/) || [0])[0], careerKey, loadJson, saveJson, state, (e) => { throw new Error(e); });
  let log = [];
  const Y = { mods: {}, esc: String, cleanName: (s) => String(s), lastName: (s) => String(s), jos: (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xAC00) % 28 ? a : b); }, careerKey, loadJson, saveJson, recordMatches: () => log, loadMod() {}, modPiece: () => '' };
  global.window = { YG: Y }; global.document = { addEventListener() {}, getElementById: () => ({}) };
  eval(fs.readFileSync(path.join(live, 'mod-lgbook.js'), 'utf8'));
  const M = Y.mods.lgbook, T = 'ABCDEFGHIJKLMNOPQRST'.split('').map((x) => x + '팀');
  const table = (order, played) => order.map((team, i) => ({ team, pos: i + 1, played, won: 20 - i, drawn: 0, lost: i, gf: 40, ga: 20, points: 90 - i, zone: i === 0 ? 'champion' : i > 16 ? 'down' : '', mine: team === 'F팀' }));
  let v = 0; const D = (y, order, played, x) => Object.assign({ career: 'c', club: 'F팀', division: '1부', season: y + '/' + (y + 1 - 2000), version: ++v, table: table(order, played), status: { size: order.length }, next: [], stats: { club: 'F팀', league: [{ title: '골', rows: [{ name: '스완', team: 'F팀', text: '21', mine: true }, { name: '나', team: 'B팀', text: '20' }] }] } }, x);
  const mv = (t, to) => { const o = T.filter((x) => x !== t); o.splice(to - 1, 0, t); return o; };
  keep(D(2026, mv('B팀', 1), 37)); keep(D(2026, mv('B팀', 1), 38)); assert.ok(!store.lgbook, 'nothing is kept while the season runs');
  keep(D(2026, mv('B팀', 1), 38, { stats: null })); assert.equal(store.tablelast.top[0][0], '스완', 'a reading without the boards keeps the last top scorers');
  const n0 = D(2027, T, 0); keep(n0);
  assert.equal(store.lgbook.S.length, 1); assert.equal(store.lgbook.S[0].y, 2026); assert.equal(store.lgbook.S[0].T[0][0], 'B팀'); assert.deepEqual(store.lgbook.S[0].top[0], ['스완', 21, 'F팀', 1]);
  assert.equal(M.line(n0, 'B팀'), '지난 시즌 챔피언이에요.', 'before six games the new place is not mentioned');
  keep(D(2027, mv('B팀', 19), 38)); state.tblSea = ''; keep(D(2027, mv('B팀', 19), 38)); assert.equal(store.lgbook.S.length, 1, 'a restart in the same season keeps one');
  const n1 = D(2028, mv('B팀', 18), 12); keep(n1); assert.equal(store.lgbook.S.length, 2);
  assert.equal(M.line(n1, 'B팀'), '2년 전 챔피언이 지금은 강등권이에요.'); assert.match(M.fan(n1, 'B팀'), /2년 전 챔피언/);
  M.keep(Object.assign({}, n1, { next: [{ opp: 'B팀' }] })); assert.equal(store.lgline.o, 'B팀'); assert.match(store.lgline.t, /2년 전 챔피언/);
  log = 'WWDL'.split('').map((res) => ({ opp: 'B팀', res, club: 'F팀' }));
  assert.equal(M._.path(n1, 'B팀', M._.clubYears(n1, 'B팀')), '우승하고 한 시즌 만에 19위까지 내려왔어요. F팀과는 2승 1무 1패예요.');
  const R = M._.rowsOf(n1, '1부'); assert.deepEqual(R.map((r) => [r.y, r.win, r.us.t]), [[2027, 'A팀', '5위'], [2026, 'B팀', '6위']]);
  assert.equal(M.line(n1, 'F팀'), '', 'no story about ourselves'); assert.equal(M.line(n1, 'J팀'), '', 'nothing stands out: no line');
  const n2 = D(2029, mv('C팀', 19), 20); keep(D(2028, mv('C팀', 1), 25)); keep(n2);
  assert.equal(M._.rowsOf(n2, '1부')[0].win, '', 'an unfinished table names no champion'); assert.notEqual(M.line(n2, 'C팀'), '지난 시즌 챔피언이에요.'); assert.match(M.html(n2), /기록 없음/);
  const n3 = D(2029, T, 20, { division: '2부' }); assert.match(M.line(n3, 'B팀') || '-', /^(-|.*1부.*|.*우승.*)$/);
  Y.mods.prs = { _: { PV: { k: 'c|2029', j: { y: 2029, div: '1부', last: [], hist: [{ y: 2028, win: 'C팀', second: 'D팀' }, { y: 2001, win: 'J팀', second: 'A팀' }] } } } }; M._.reset();
  assert.equal(M._.rowsOf(n2, '1부')[0].win, 'C팀', "FM's roll of honour fills the unfinished season"); assert.equal(M.line(n2, 'C팀'), '지난 시즌 챔피언이 지금은 강등권이에요.');
  assert.equal(M.line(n2, 'J팀'), '리그 우승이 한 번 있는데, 2001/02 시즌이에요.'); assert.ok(store.lgbook.H['1부'].length === 2, 'kept for the next start');
  assert.ok(JSON.stringify(store.lgbook.S[0]).length < 1700, 'one season stays small');
  console.log('✅ lgbook', ed, JSON.stringify(store.lgbook.S[0]).length + ' bytes a season');
}
