'use strict';
// node dev/checks/records_regression.cjs — no disk-backed storage, requests or real timers.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const eq = (label, got, want) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    console.error('FAIL', label, JSON.stringify(got), 'expected', JSON.stringify(want)); process.exitCode = 1;
  }
};
const teams = '해솔 별강 달내 새결 다솔 물빛 산울 구름 미르 보라 누리 가람 흰돌 해울 연두 노을 마음 은결 보름 이슬'.split(' ').map(x => x + '시티');
const [first, second, mine, moved] = teams, division = '별빛 리그';
const year = s => +(String(s).match(/\d{4}/) || [0])[0];
function snap(y, played = 38, club = mine) {
  return {
    career: '별|2025', club, division, gameDate: y + '-10-01', season: y + '/' + String(y + 1).slice(-2),
    status: { size: 20, played, remaining: 38 - played }, version: y * 100 + played, next: [],
    stats: { club, league: [{ title: '골', rows: ['한별', '서린', '단비'].map((name, i) =>
      ({ name: '가상 ' + name, team: teams[i], mine: teams[i] === club, text: String(24 - i) })) }] },
    table: teams.map((team, i) => ({ team, mine: team === club, pos: i + 1, played, won: Math.max(0, played - i),
      drawn: 0, lost: Math.min(played, i), gf: 65 - i, ga: 30 + i, points: Math.max(0, played - i) * 3,
      zone: i === 0 ? 'champion' : i < 5 ? 'europe' : i >= 17 ? 'down' : '' }))
  };
}
for (const ed of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  console.log(ed);
  const root = process.argv[2] || path.join(__dirname, '../..');
  const read = f => fs.readFileSync(path.join(root, ed, 'live', f), 'utf8');
  const src = read('app.js'), part = src.slice(src.indexOf('  function lgKeep('), src.indexOf('  function homeCkFill('));
  let store = {}, d = snap(2027), matches = [], events = {}, queue = [], asked = 0, page = null;
  const loadJson = (k, f) => store[k] ? JSON.parse(store[k]) : f;
  const saveJson = (k, v) => { store[k] = JSON.stringify(v); return true; };
  const careerKey = (d, k) => k + '.' + (d.career || d.club);
  const writer = side => new Function('isSide', 'seasonSortKey', 'careerKey', 'loadJson', 'saveJson', 'state', 'diagNote',
    part + 'return tableCache;')(side, year, careerKey, loadJson, saveJson, {}, e => { throw Error(e); });
  const Y = { esc: String, cleanName: String, lastName: String, careerKey, loadJson, saveJson, data: () => d,
    mods: { htrx: { grade: () => ({ v: 'up' }) } }, mcStore: () => ({ list: matches }), loadMod: (_, fn) => queue.push(fn) };
  const ctx = vm.createContext({ window: { YG: Y }, document: {
    addEventListener: (e, f) => { (events[e] ||= []).push(f); }, getElementById: id => /-css$/.test(id) ? {} : page
  }, clearTimeout() {}, setTimeout: f => queue.push(f) });
  for (const f of ['mod-learn.js', 'mod-lgbook.js']) vm.runInContext(read(f), ctx);
  const M = Y.mods.lgbook, L = Y.mods.learn;
  const main = writer(false), side = writer(true);
  main(snap(2026)); side(snap(2026, 19));
  eq('side cannot roll back the last table', loadJson(careerKey(d, 'tablelast')).table[0].played, 38);
  main(snap(2026, 19)); main(d);
  eq('remaining fixtures preclude a title', M._.rowsOf(d, division)[0].win, '');
  eq('second place halfway is not a runner-up', M.line(d, second), '');
  eq('unfinished scorer board', M.html(d).includes('가상 한별'), false);
  const afterMove = { ...d, club: moved };
  eq('past manager position labelled with its club', M._.rowsOf(afterMove, division)[0].us.club, mine);
  const pv = { k: d.career + '|2027', j: { div: '다른 리그', y: 2027, hist: [{ y: 2026, win: '다른 우승팀' }] } };
  Y.mods.prs = { _: { PV: pv, pv() { asked++; } } };
  M._.reset(); M._.book(d);
  eq('wrong division from season preview', !!loadJson(careerKey(d, 'lgbook')).H[division], false);
  pv.j.div = division; pv.j.hist = [{ y: 2026, win: first, second }];
  M._.reset(); M._.book(d);
  eq('correct roll of honour', M._.rowsOf(d, division)[0].win, first);
  eq('confirmed runner-up', M.line(d, second), '지난 시즌 준우승 팀이에요. 지금은 2위예요.');
  events.change.forEach(f => f({ target: { matches: () => true, value: '이전 구단' } }));
  eq('team selection before switch', M.html(d).includes('이전 구단'), true);
  d = { ...d, career: '달|2025' };
  eq('clear selection after switch', M.html(d).includes('이전 구단'), false);
  eq('new save has its own book', M._.rowsOf(d, division).length, 0);
  queue = []; M.ask(d); d = { ...d, club: moved };
  queue.shift()();
  eq('ignore stale module callback after move', asked, 0);
  M.keep({ ...d, archive: true, next: [{ opp: first }] });
  eq('archive cannot replace the next opponent', store[careerKey(d, 'lgline')], undefined);

  // A yearbook restored on an earlier date must not reveal later divisions.
  saveJson(careerKey(d, 'lgbook'), { S: [{ y: 2030, div: '미래 순위표', T: [] }], H: { '미래 우승팀': [[2031, first, second]] } });
  M._.reset();
  eq('hide future divisions', M.html(d).includes('미래'), false);
  queue = []; page = { innerHTML: '' }; Y.mods.prs._.PV = { gave: true };
  M.ask(d); while (queue.length) queue.shift()();
  eq('failed preview settles the loading message', !!page.innerHTML && !page.innerHTML.includes('읽고 있어요'), true);
  page.innerHTML = ''; d = { ...d, season: '2028/29' };
  Y.loadMod = (_, ok, fail) => { if (fail) fail(); };
  M.ask(d);
  eq('missing preview module settles the loading message', !!page.innerHTML && !page.innerHTML.includes('읽고 있어요'), true);
  page = null; d = { ...d, season: '2027/28' };

  function advice(date, home, away, mineHome, tip = '0-1 지는 중') {
    const id = [date, home, away].join('|'), opp = mineHome ? away : home;
    matches.push({ id, date, home, away, mineHome, hs: 1, as: 0 });
    for (const [k, r] of [['htrx', { m: id, at: date, t: [{ h: '0-1 지는 중' }] }], ['htfix', { m: id, at: date, h: tip }]]) {
      const key = careerKey(d, k), o = loadJson(key, { L: [] }); o.L.push(r); saveJson(key, o);
    }
    const key = careerKey(d, 'coadv');
    saveJson(key, [...loadJson(key, []), { id, date, opp, it: [{ who: '한별', min: 55, fol: 60, gf: 1, ga: 0 }] }]);
  }
  advice('2027-09-01', mine, moved, true);  // would now be the opponent
  advice('2027-09-02', first, mine, false);
  advice('2027-09-03', second, moved, false);
  advice('2027-09-04', moved, second, true, '동점이지만 밀려요'); // changed after a late HT goal
  advice('2027-11-01', moved, mine, true);  // future on an older save
  saveJson(careerKey(d, 'trlens'), { snaps: [{ m: '2028-01', p: { 한별: [90, 10, 1] } }] });
  const report = L.model(d);
  eq('only matching HT advice for this club and date', report.ht.map(x => x.date), ['2027-09-03']);
  eq('substitution report follows club and date', report.sub.map(x => x.date), ['2027-09-03', '2027-09-04']);
  eq('future training is hidden', !!report.tr.fol, false);

  store = {};
  const changing = writer(false);
  changing(snap(2026)); changing({ ...snap(2026, 38, moved), stats: null });
  eq('scorer flags do not carry over a transfer', loadJson(careerKey(snap(2026), 'tablelast')).top.length, 0);
  store = {};
  const record = writer(false);
  for (let n = 0; n <= 41; n++) {
    const sample = snap(2026 + n); record(sample);
    if ([10, 20, 41].includes(n)) {
      const key = careerKey(sample, 'lgbook'), b = loadJson(key);
      eq('season count ' + n, b.S.length, Math.min(40, n));
      if (n <= 20) {
        const hist = Array.from({ length: 100 }, (_, i) => [2025 + n - i, first, second]);
        const size = v => [Buffer.byteLength(v), 2 * v.length];
        console.log(n, 'seasons [UTF-8, UTF-16 bytes]', size(store[key]), 'with 100 honours', size(JSON.stringify({ ...b, H: { [division]: hist } })));
      }
    }
  }
  const newer = snap(2069, 0);
  Y.mods.prs._.PV = { k: newer.career + '|2069', j: { y: 2069, div: division, last: teams.map((team, i) =>
    ({ team, pos: i + 1, p: 38, w: 18, d: 2, l: 18, gf: 40, ga: 40, pts: 56 })) } };
  eq('preview imports also respect the 40-table cap', M._.book(newer).S.length, 40);
}
if (!process.exitCode) console.log('records regression OK');
