// node tests/boundaries.cjs [패치가 적용된 소스 폴더]
// Two real modules, no app, browser, clock, network, saved games or file writes.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(process.argv[2] || '.');
const club = '은하', opp = '바다', division = '가상 리그';
const first = '2027-08-08', season = '2027/28';
const day = (i, start = first) => new Date(Date.parse(start) + i * 3 * 86400000).toISOString().slice(0, 10);
const slots = [1, 4, 16, 16, 8, 256, 1024, 1024, 512, 16384, 16384];
const player = id => ({ id, name: '가상선수' + id, x: { Position: slots[id - 1] || 16384 } });
const find = (model, kind) => model.events.find(e => e.kind === kind);
const kinds = model => Array.from(model.events, e => e.kind).sort();

for (const live of ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live']) {
  const modules = ['mod-recq.js', 'mod-decide.js'].map(filename =>
    new vm.Script(fs.readFileSync(path.join(root, live, filename), 'utf8'), { filename }));
  let cases = 0;
  function check(label, test) {
    try { test(); cases++; }
    catch (e) { throw new Error(live + ' · ' + label, { cause: e }); }
  }

  // The live archive is newest first. The match log also contains score-only games.
  function fixture(n = 17, start = first, current = season) {
    const date = i => day(i, start);
    const d = { career: 'test', club, division, season: current, gameDate: date(n - 1), market: {}, table: [] };
    const store = { signings: { list: [] }, tactic: { chg: [] } };
    const reports = [], log = [], omitted = new Set();
    function add(i, comp = division) {
      const home = i % 2 === 0, gf = i < 8 ? 0 : 2, ga = 1;
      const men = Array.from({ length: 11 }, (_, j) => player(j + 1));
      const r = { id: date(i), date: date(i), mineHome: home, comp, form: '4-5-1', shape: '4-4-2',
        home: home ? club : opp, away: home ? opp : club, hs: home ? gf : ga, as: home ? ga : gf,
        hMen: home ? men : [], aMen: home ? [] : men,
        hStats: { ExpectedGoals: home ? 1.5 : 0.75 }, aStats: { ExpectedGoals: home ? 0.75 : 1.5 } };
      reports.push(r);
      log.push({ date: r.date, club, home, opp, comp, gf, ga, lg: comp === division });
      return r;
    }
    for (let i = 0; i < n; i++) add(i);
    const men = i => reports[i].mineHome ? reports[i].hMen : reports[i].aMen;
    const mark = i => store.tactic.chg.push({ d: date(i), w: '수비', to: '높게' });
    const sign = (pid, i, args = {}) => store.signings.list.push({
      n: player(pid).name, pid, club, date: date(i), sea: current, from: '달빛', ...args
    });
    const Y = {
      mods: {}, state: { data: d },
      esc: s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
      cleanName: s => String(s || '').trim(),
      careerKey: (_, k) => k, loadJson: (k, fallback) => store[k] ?? fallback,
      isFriendlyComp: name => name === '친선',
      mcStore: () => ({ list: reports.filter(r => !omitted.has(r.date)).sort((x, y) => y.date.localeCompare(x.date)) }),
      recordMatches: () => log
    };
    const ctx = vm.createContext({ YG: Y, document: { addEventListener() {}, getElementById: () => true }, addEventListener() {} });
    ctx.window = ctx;
    for (const m of modules) m.runInContext(ctx, { timeout: 3000 });
    function markup() {
      const box = { clientWidth: 900 };
      Y.mods.decide.mount(box, d);
      return box.innerHTML;
    }
    return { d, markup, store, date, reports, omitted, add, men, mark, sign, Y, read: (...args) => Y.mods.decide.read(d, ...args) };
  }

  check('빈 시즌과 첫 경기', () => {
    const s = fixture(0);
    assert.equal(s.read().events.length, 0);
    assert.equal(s.read().games.length, 0);
    const f = fixture(1);
    f.mark(0);
    const e = find(f.read(), 'tactic');
    assert.equal(e.a.n + e.b.n, 0);
    assert.equal(e.ready, false);
    assert.ok(e.reason);
  });

  check('같은 날 · 겹친 결정 · 최대 8경기 · 되감기', () => {
    const f = fixture(21);
    for (let i = 8; i < 21; i++) {
      f.men(i)[10] = player(12);
      f.reports[i].shape = '4-3-3';
    }
    f.mark(8);
    f.sign(12, 8, { loan: true });
    f.d.market.arrivals = [{ player: player(12).name, id: 12, date: day(8), club: '달빛', loan: true }];
    f.d.market.departures = [{ player: player(11).name, id: 11, date: day(8), club: '별빛' }];
    const model = f.read();
    assert.equal(f.read(), model, '같은 기록은 재사용해야 해요.');
    assert.deepEqual(kinds(model), ['form', 'in', 'out', 'tactic']);
    assert.ok(find(model, 'in').loan);
    for (const e of model.events) {
      assert.equal(e.ready, true);
      assert.equal(e.others.length, 3);
      assert.ok(e.others.every(x => x.date === e.date && x.id !== e.id));
      assert.equal(e.before.at(-1).date, day(7));
      assert.equal(e.after[0].date, day(e.kind === 'form' ? 8 : 9));
      assert.equal(e.after.length, e.kind === 'form' ? 13 : 12);
      assert.equal(e.a.n, 8); assert.equal(e.b.n, 8);
      assert.equal(e.a.home, 4); assert.equal(e.b.home, 4);
      assert.equal(e.a.points, 0); assert.equal(e.b.points, 24);
      assert.doesNotMatch(e.sentence, /효과|때문에|덕분에|승률/);
    }
    f.d.gameDate = day(11);
    assert.deepEqual(kinds(f.read()), ['in', 'out', 'tactic']);
    f.d.gameDate = day(7);
    assert.equal(f.read().games.length, 8);
    assert.equal(f.read().events.length + f.read().folded.length, 0);
    f.d.gameDate = day(20);
    assert.deepEqual(kinds(f.read()), kinds(model));
  });

  check('앞뒤 2 · 5 · 7경기와 대회 분리', () => {
    const f = fixture();
    for (const i of [2, 5, 9]) f.mark(i);
    f.add(1.5, '친선'); f.add(3.5, '가상 컵'); f.add(8.5, '가상 컵');
    const m = f.read();
    assert.equal(m.all.length, 19); assert.equal(m.games.length, 17);
    assert.deepEqual(Array.from(m.events, e => e.a.n), [2, 5, 7]);
    assert.deepEqual(Array.from(m.events, e => e.b.n), [2, 5, 7]);
    assert.match(m.events[0].reason, /앞선.*2/);
    assert.equal(m.events[0].delta, null);
    assert.equal(typeof m.events[1].delta, 'number');
    for (const e of m.events) {
      assert.equal(e.ready, false);
      assert.doesNotMatch(e.sentence, /늘었|줄었|좋아|나빠|거의 같/);
      assert.ok(e.before.concat(e.after).every(g => g.comp === division));
    }
    const cup = f.read(season, '가상 컵');
    assert.equal(cup.games.length, 2);
    assert.equal(cup.events[1].a.n, 1); assert.equal(cup.events[1].b.n, 1);
    assert.equal(cup.events[1].known, false);
  });

  check('점수만 남은 경기 · 양쪽 기대 득점 표본을 따로 계산', () => {
    const f = fixture();
    f.mark(8);
    f.omitted.add(day(0));
    f.reports[1].aStats.ExpectedGoals = null;
    f.reports[2].hStats.ExpectedGoals = 0;
    f.reports[3].aStats.ExpectedGoals = ' ';
    f.reports[4].hStats.ExpectedGoals = '1.5';
    for (const i of [9, 10, 11, 12]) f.reports[i][i % 2 ? 'hStats' : 'aStats'].ExpectedGoals = '';
    const e = find(f.read(), 'tactic');
    assert.ok(e.before[0].st == null && e.before[0].ot == null); assert.equal(e.before[0].men.length, 0);
    assert.equal(e.a.n, 8); assert.equal(e.b.n, 8);
    assert.equal(e.a.xgN, 5); assert.equal(e.a.xg, 1.2);
    assert.equal(e.b.xgN, 8); assert.equal(e.b.xg, 1.5);
    assert.equal(e.a.xgaN, 7); assert.equal(e.b.xgaN, 4);
    assert.equal(e.b.xga, null);
    assert.match(f.markup(), /경기당 기대 득점.*앞 5경기 · 뒤 8경기/);
    assert.doesNotMatch(f.markup(), /경기당 내준 기대 득점/);
    const g = fixture();
    g.mark(8);
    for (let i = 0; i < 4; i++) g.reports[i][i % 2 ? 'aStats' : 'hStats'] = null;
    const a = find(g.read(), 'tactic').a;
    assert.equal(a.xgN, 4); assert.equal(a.xg, null);
    assert.equal(a.xgaN, 8); assert.equal(a.xga, 0.75);
    assert.doesNotMatch(g.markup(), /경기당 기대 득점/);
    assert.match(g.markup(), /경기당 내준 기대 득점/);
  });

  check('포메이션 4/5와 확정 경기, 잠깐 쓴 모양, 시즌 대표 모양 제외', () => {
    const f = fixture();
    f.reports.forEach((g, i) => { g.shape = i < 8 ? '4-4-2' : '4-3-3'; });
    f.reports[5].shape = '3-5-2'; f.reports[11].shape = '3-5-2';
    f.d.gameDate = day(11);
    assert.equal(f.read().events.length, 0);
    f.d.gameDate = day(12);
    const e = find(f.read(), 'form');
    assert.equal(e.from, '4-4-2'); assert.equal(e.to, '4-3-3');
    assert.equal(e.date, day(8)); assert.equal(e.after[0].date, day(8));
    assert.equal(e.confirmed, day(12));
    const g = fixture();
    g.reports[8].shape = '4-3-3'; g.reports[9].shape = '4-3-3';
    assert.equal(find(g.read(), 'form'), undefined);
    const h = fixture();
    h.reports.forEach((r, i) => { r.shape = ''; r.form = i < 8 ? '4-4-2' : '4-3-3'; });
    assert.equal(h.read().games[8].form, '4-3-3');
    assert.equal(find(h.read(), 'form'), undefined);
  });

  check('새 주전 2/8과 6/8, 부상 기록, 선발 명단 누락', () => {
    function change() {
      const f = fixture(16);
      for (const i of [0, 1, 8, 9, 10, 11, 12, 13]) f.men(i)[10] = player(12);
      return f;
    }
    const f = change();
    f.store.injlog = { open: { [player(11).name]: { start: day(7.5), season } } };
    f.d.gameDate = day(14);
    assert.equal(find(f.read(), 'starter'), undefined);
    f.d.gameDate = day(15);
    const e = find(f.read(), 'starter');
    assert.equal(e.name, player(12).name);
    assert.equal(e.date, day(8)); assert.equal(e.after[0].date, day(8));
    assert.equal(e.confirmed, day(15)); assert.match(e.title, /부상 뒤/);
    const g = change();
    g.store.injlog = { list: [{ p: player(11).name, start: day(7.5), end: day(8), season }] };
    assert.doesNotMatch(find(g.read(), 'starter').title, /부상/);
    const h = change();
    h.omitted.add(day(3));
    assert.equal(find(h.read(), 'starter'), undefined);
    const j = change();
    j.men(13)[10] = player(11);
    assert.equal(find(j.read(), 'starter'), undefined);
  });

  check('영입일 누락 · 다른 구단 · 유스 · 미출전 · 교체 출전', () => {
    const f = fixture();
    f.sign(12, 5); f.sign(13, 5); f.sign(14, 5);
    f.sign(15, 5, { date: '' }); f.sign(16, 5, { date: '2027-09-31' });
    f.sign(17, 5, { club: '다른 구단' });
    f.sign(18, 5, { gone: season });
    f.d.youth = { players: [{ ...player(13), firstTeam: false }] };
    f.men(6).push({ ...player(12), on: 66 }, { ...player(13), on: 74 }, { ...player(14), on: 90 });
    f.men(3).push({ ...player(18), on: 60 });
    const m = f.read();
    assert.deepEqual(kinds(m), ['in']);
    assert.equal(m.events[0].name, player(12).name);
    assert.deepEqual(Array.from(m.folded, e => e.name).sort(), [13, 14, 18].map(i => player(i).name));
    assert.match(m.folded.find(e => e.name === player(13).name).reason, /유스/);
    assert.equal(m.games[6].men.at(-1).min, 0);
  });

  check('유망주 명단에 있는 1군 선수의 영입', () => {
    const f = fixture();
    f.d.youth = { players: [{ ...player(12), firstTeam: true, onLoan: false }] };
    f.sign(12, 7);
    for (let i = 8; i < 17; i++) f.men(i)[10] = player(12);
    const m = f.read();
    assert.deepEqual(kinds(m), ['in']);
    assert.equal(m.events[0].name, player(12).name);
    assert.equal(m.folded.length, 0);
  });

  check('경기 직전의 순위표와 지금 순위, 동률', () => {
    const f = fixture();
    f.mark(8);
    function snap(date, rank) {
      const clubs = ['하늘', '해', '달'];
      clubs.splice(rank - 1, 0, opp);
      return { d: date, t: Object.fromEntries(clubs.map((name, i) =>
        [name, [8, 6 - i, 0, 2 + i, 9, 7, (6 - i) * 3]])) };
    }
    // The September table is on the same day as the first game after the decision.
    f.store.tblsnap = { season, div: division, m: {
      '2027-07': snap('2027-07-31', 3), '2027-08': snap('2027-08-01', 1),
      '2027-09': snap(day(9), 4), '2027-10': snap('2027-10-01', 2)
    } };
    f.d.table = [{ team: opp, pos: 12 }];
    const e = find(f.read(), 'tactic');
    assert.equal(e.a.rank, 1); assert.equal(e.b.rank, (1 + 7 * 4) / 8);
    assert.equal(e.a.now + e.b.now, 0);
    assert.match(e.sentence, /상대/);
    const g = fixture();
    g.mark(8);
    g.d.table = [{ team: opp, pos: 2 }];
    const cur = find(g.read(), 'tactic');
    assert.equal(cur.a.rank, 2); assert.equal(cur.a.now, 8); assert.equal(cur.b.now, 8);
    assert.match(g.markup(), /지금 순위로/);
    const h = fixture();
    h.mark(8);
    const draw = snap('2027-08-01', 3);
    draw.t[opp] = draw.t['해'];
    h.store.tblsnap = { season, div: division, m: { '2027-08': draw } };
    assert.equal(find(h.read(), 'tactic').a.rank, 2);
  });

  check('7월 시즌 전환 · 지난 결산 방출 · 보관한 방출 · 날짜와 선발 문턱', () => {
    const f = fixture(18, '2027-06-01');
    // June 28 is the tenth match. July 1 begins the next season.
    const past = '2026/27', date = f.date;
    const out = (id, i) => ({ player: player(id).name, id, date: date(i), club: '별' });
    const old = { market: { departures: [out(1, 5), out(2, 4), { ...out(3, 5), pending: true }] }, division };
    f.store.rvsnaps = [{ club, season: past, at: '2027-06-30', d: old }];
    f.d.gone = [{ ...player(1), date: date(5) }, { ...player(4), date: date(7) }, { ...player(5), season: past }];
    f.store['legend.' + club] = { g: { six: { n: player(6).name, id: 6, date: date(6) } } };
    f.d.table = [{ team: opp, pos: 4 }];
    f.mark(10);
    assert.deepEqual(Array.from(f.Y.mods.decide.seasons(f.d)), [season, past]);
    const before = f.read(past), now = f.read();
    assert.equal(before.games.length, 10); assert.equal(now.games.length, 8);
    assert.deepEqual(Array.from(before.events, e => e.name).sort(), [1, 4, 6].map(i => player(i).name));
    assert.deepEqual(Array.from(before.folded, e => e.name), [player(2).name]);
    assert.equal(before.events[0].a.rank, null);
    assert.deepEqual(kinds(now), ['tactic']);
    assert.equal(now.events[0].before.length, 0);
    assert.equal(now.events[0].after.length, 7);
  });

  check('아이디가 빠진 선발과 이적 장부, 계약 종료 추정일, 같은 전환 중간의 한 경기', () => {
    const f = fixture(19);
    f.sign(6, 4);
    f.d.market.departures = [{player:player(3).name,date:day(9),expired:true}];
    f.reports.forEach((g, i) => {
      delete f.men(i)[5].id;
      if (i >= 8 && i !== 9) g.shape='4-3-3';
    });
    assert.deepEqual(kinds(f.read()), ['form','in']);
    assert.equal(find(f.read(),'form').date,day(8));
  });

  check('단년 시즌은 1월에 분리하고 두 해에 걸친 시즌은 유지', () => {
    const f = fixture(16, '2027-12-08', '2028');
    f.mark(7); f.mark(8);
    assert.equal(f.date(8), '2028-01-01');
    const old = f.read('2027'), now = f.read();
    assert.equal(old.games.length, 8); assert.equal(now.games.length, 8);
    assert.equal(old.events[0].after.length, 0); assert.equal(now.events[0].before.length, 0);
    const g = fixture(16, '2027-12-08');
    g.mark(8);
    assert.equal(g.read().games.length, 16);
    assert.equal(g.read().events[0].before.length, 8);
  });

  check('변화가 작은 경기와 감소한 경기, 수정한 경기의 캐시 무효화', () => {
    const f = fixture();
    f.mark(8);
    for (let i = 9; i < 17; i++) {
      const r = f.reports[i];
      r.hs = i % 2 ? 1 : 0; r.as = i % 2 ? 0 : 1;
    }
    f.reports[16].hs = 1;
    const a = find(f.read(), 'tactic');
    assert.equal(a.delta, 1 / 8);
    assert.match(a.sentence, /거의 같/);
    for (let i = 0; i < 8; i++) {
      const r = f.reports[i];
      r.hs = i % 2 ? 0 : 1; r.as = i % 2 ? 1 : 0;
    }
    f.Y.mods.decide.changed('yagobi.matches.test');
    const b = find(f.read(), 'tactic');
    assert.notEqual(b, a);
    assert.ok(b.delta < 0);
    assert.match(b.sentence, /줄었/);
  });
  check('5건까지 강조 · 결정 묶기 · 낯선 문자 이스케이프 · 짧은 구간', () => {
    const f = fixture(24);
    for (let i = 0; i < 7; i++) f.store.tactic.chg.push({ d: day(9), w: '<x-test>"&' + i });
    const html = f.markup();
    assert.ok(html.includes('&lt;x-test&gt;') && !html.includes('<x-test>'));
    assert.match(html, /data-dc-group/);
    const lines = html.match(/<polyline [^>]*>/g) || [];
    assert.equal(lines.length, 7);
    assert.equal(lines.filter(s => s.includes('var(--dc-c')).length, 5);
    assert.ok(f.read().events.every(e => e.line[0] === 0 && e.line.length === 9));
    const short = fixture(10);
    short.mark(2);
    assert.doesNotMatch(short.markup(), /경기당 승점|<polyline /);
    const five = fixture(11);
    five.mark(5);
    assert.match(five.markup(), /경기당 승점/);
    assert.doesNotMatch(five.markup(), /dc-plus|dc-minus|<polyline /);
  });
  console.log(live + ' · ' + cases + ' boundary cases OK');
}
