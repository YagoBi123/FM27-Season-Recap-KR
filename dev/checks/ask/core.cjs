// node dev/checks/ask/core.cjs [source root]. Synthetic reports and in-memory storage only.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs');
const path = require('node:path'), vm = require('node:vm');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..'));
const date = n => '2028-02-' + String(n).padStart(2, '0');
const team = '여울', opp = '푸른별', league = '누리 리그', cup = '별빛 컵', season = '2027/28';
const man = '준 이든', rival = '별 온유', other = '새봄', extra = '하랑';
const E = x => String(x ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const names = [man, other, extra, rival];
const id = n => names.indexOf(n) + 1;
const fixture = (i, opts = {}) => ({ date: date(i), opp: '도시' + i, home: true, comp: league, league: true, ...opts });
const goal = (who, t = 10, us = true) => ({ who, t, us });
const men = (who, g) => Array.from({ length: 11 }, (_, i) => {
  const name = i ? '선수' + i : who;
  return { n: name, min: 90, m: { name, id: i ? 100 + i : id(who), goals: i ? 0 : g } };
});
const row = (nx, extra = {}) => ({ ...nx, gf: 0, ga: 0, men: [], rivals: [], ev: [], ...extra });
const ps = (who, g) => ({ n: who, id: id(who), m: 90, g });
const outcomes = (q, r, st, games = []) => {
  const a = Q.answer({ ...d, gameDate: date(28), next: [] }, q, [r], games);
  assert.equal(a?.st, st, q.kind + ' / ' + st);
  assert.equal(Q.question(a), Q.question(q), 'the wording belongs to the saved question');
  assert.ok(Q.reply(a));
  assert.doesNotMatch(Q.reply(a), /NaN|undefined|때문에|덕분에|효과|승률|확률|맞혔|틀렸/);
  return a;
};
let d, Q;
for (const edition of ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live']) {
  const scripts = ['recq', 'decide', 'tale', 'oneq', 'saga'].map(name => {
    const filename = 'mod-' + name + '.js';
    return new vm.Script(fs.readFileSync(path.join(root, edition, filename), 'utf8'), { filename });
  });
  const store = new Map(), reports = [], games = [], records = [];
  let legends = [], lock, Y, nx, running;
  function reset() {
    store.clear(); reports.length = games.length = records.length = 0; legends = []; running = false;
    nx = fixture(27, { opp });
    d = { season, division: league, club: team, career: 'sim', gameDate: date(26), next: [nx], squad: [] };
    Y = { mods: {}, state: { data: d }, cleanName: n => String(n || '').trim(), lastName: n => n.split(' ').at(-1),
      esc: E, jos: (n, a, b) => n + b, matchOn: () => running, isFriendlyComp: c => c === '친선',
      mcStore: () => ({ list: reports }), perfAll: () => ({ games }), recordMatches: () => records, lgAll: () => legends,
      careerKey: (data, k) => 'yagobi.' + k + '.' + data.career,
      loadJson: (k, f) => store.has(k) ? JSON.parse(store.get(k)) : f,
      saveJson(k, v) { assert.match(k, /^yagobi\.(oneq|saga)\.sim$/); store.set(k, JSON.stringify(v)); Q.changed(k, v); return true; }
    };
    const ctx = vm.createContext({ TextEncoder, YG: Y, window: { YG: Y, YG_COH: () => Y }, document: { addEventListener() {} } });
    for (const script of scripts) script.runInContext(ctx);
    Q = Y.mods.oneq; lock = Y.careerKey(d, 'oneq');
  }
  function report(f, us = [], them = [], fields = {}) {
    const side = (list, starter) => [...new Set([starter, ...list.map(x => x.who)])]
      .map(name => ({ name, id: id(name), goals: list.filter(x => x.who === name).length, rating: 7 }));
    const h = f.home, a = side(us, us[0]?.who || other), b = side(them, rival);
    const r = { id: 'game-' + f.date, date: f.date, comp: f.comp, season,
      home: h ? team : f.opp, away: h ? f.opp : team, mineHome: h,
      hs: h ? us.length : them.length, as: h ? them.length : us.length, hMen: h ? a : b, aMen: h ? b : a,
      ev: [...us, ...them].map(e => ({ k: 'goal', t: e.t, who: e.who, home: e.us === h, og: e.og })), ...fields };
    Object.defineProperty(r, 'pts', { get() { throw Error('point series read'); } });
    reports.unshift(r); Y.mods.decide.changed('yagobi.matches.sim'); Q.changed('yagobi.matches.sim');
    return r;
  }
  const rows = () => Y.mods.recq.rows(d);
  const pick = log => Q.pick(d, rows(), games, log);
  function ask(kind) {
    const h = Q.card(d), q = Q.current(d);
    assert.equal(q?.kind, kind, edition + ' / ' + kind);
    assert.ok(h.includes(E(Q.question(q))) && h.includes(E(Q.reason(q))));
    assert.ok(h.includes('data-mcsel=')); assert.equal(Q.card(d), h);
    return q;
  }
  function streak() {
    reset();
    d.squad = [{ id: 1, name: man, goals: 4 }, { id: 2, name: other, goals: 0 }];
    for (let i = 1; i <= 4; i++) report(fixture(i), [goal(man)]);
  }
  reset();
  assert.equal(Q.card(d), '');
  assert.equal(Q.result(d, nx), null);
  assert.equal(store.size, 0);

  // Transfer day excluded; both sides have exactly three matches.
  d.squad = [{ id: 1, name: man, goals: 3 }];
  d.market = { arrivals: [{ id: 1, player: man, date: date(4) }] };
  for (let i = 1; i <= 7; i++) report(fixture(i), [goal(i > 4 ? man : i % 2 ? extra : other)]);
  let q = ask('share');
  assert.deepEqual(Array.from(q.ev, f => f.date), [1, 2, 3, 5, 6, 7].map(date));
  assert.deepEqual(Array.from(q.people), [2, 1]);
  const mixed = row(nx, { gf: 2, men: men(man, 1), ev: [goal(other), goal(man, 50)] });
  assert.deepEqual(Array.from(outcomes(q, mixed, 'shared').order), [other, '이든']);
  outcomes(q, row(nx, { gf: 1, men: men(man, 1), ev: [goal(man)] }), 'alone');
  outcomes(q, row(nx, { men: men(man, 0) }), 'none');
  outcomes(q, row(nx, { men: men(other, 0) }), 'absent');
  outcomes(q, { ...mixed, ev: null }, 'missing');

  // First game in the new shape belongs to the second group.
  reset();
  for (let i = 1; i <= 10; i++) report(fixture(i), [], [], {
    shape: i < 6 ? '4-4-2' : '4-3-3', hStats: { TotalShots: i < 6 ? 8 : 15 }
  });
  q = ask('shots');
  assert.deepEqual([q.n, q.form, q.before, q.after, q.ev[q.n].date], [5, '4-3-3', 8, 15, date(6)]);
  const shot = outcomes(q, row(nx, { st: { TotalShots: 11 } }), 'shots');
  assert.equal(shot.today.shots, 11); assert.match(Q.reply(shot), /11.*8/);
  outcomes(q, row(nx), 'missing');

  streak();
  q = ask('streak');
  assert.equal(q.n, 4);
  assert.equal(Q.matches(q, { ...nx, comp: cup }), false);
  const good = row(nx, { gf: 1, men: men(man, 1) });
  assert.equal(outcomes(q, good, 'on').n, 5);
  outcomes(q, { ...good, men: men(man, 0) }, 'end');
  assert.match(Q.reply(outcomes(q, row(nx, { men: men(other, 0) }), 'absent')), /미출전/);
  assert.match(Q.reply(outcomes(q, row(nx), 'missing')), /확인 불가/);
  outcomes(q, row(nx, { gf: 1 }), 'on', [{ ...nx, ps: [ps(man, 1)] }]);
  outcomes(q, row(nx, { gf: 1 }), 'missing', [{ ...nx, multi: true, ps: [ps(man, 1)] }]);
  assert.equal(pick(rows().slice(-2).map(f => ({ ...f, kind: 'streak' }))), null);
  assert.equal(pick([rows()[0], rows()[2]].map(f => ({ ...f, kind: 'best', name: man, pid: '1' }))), null);
  nx.comp = cup; nx.league = false; assert.equal(pick(), null);

  reset();
  for (let i = 1; i <= 6; i++) report(fixture(i), [], [goal(rival, i < 5 ? 20 : 75 + i, false)]);
  nx.comp = cup; nx.league = false;
  q = ask('late');
  assert.equal(q.n, 2);
  outcomes(q, row(nx, { ga: 1, ev: [goal(rival, 74, false)] }), 'safe');
  outcomes(q, row(nx, { ga: 1, ev: [goal(rival, 75, false)] }), 'conceded');
  outcomes(q, row(nx, { ga: 1, ev: null }), 'missing');
  assert.equal(Q.pick(d, rows().map(x => ({ ...x, ev: null })), []), null);

  streak();
  legends = [{ n: '가람', id: 99, goals: 6, apps: 12, rows: { '2026/27': [12, 6, 0] } }];
  q = ask('best');
  assert.equal(q.target, 6);
  for (const [g, st] of [[0, 'below'], [1, 'below'], [2, 'equal'], [3, 'over']])
    outcomes(q, row(nx, { gf: g, men: men(man, g) }), st);
  legends[0].rows = { '2029/30': [12, 6, 0] };
  assert.equal(pick().kind, 'streak', 'no records from later seasons');

  reset();
  nx.home = false;
  report(fixture(1, { opp }), [goal(other)]);
  for (let i = 2; i <= 4; i++) report(fixture(i, { opp, home: false }));
  q = ask('first'); assert.ok(q.away); assert.equal(q.n, 3);
  outcomes(q, row(nx, { gf: 2 }), 'win');
  outcomes(q, row(nx, { ga: 1 }), 'loss');
  const tie = outcomes(q, row(nx, { shootout: true }), 'draw');
  assert.match(Q.reply(tie), /승부차기/);
  assert.equal(Q.pick(d, rows().slice(0, 3)), null);

  reset();
  const scored = report(fixture(1, { opp, home: false }), [], [goal(rival, 62, false)]);
  q = ask('mark');
  assert.equal(q.name, rival);
  outcomes(q, row(nx, { rivals: men(rival, 0) }), 'held');
  outcomes(q, row(nx, { ga: 1, rivals: men(rival, 1) }), 'again');
  outcomes(q, row(nx, { rivals: men(other, 0) }), 'absent');
  outcomes(q, row(nx), 'missing');
  scored.ev[0].og = true; assert.equal(pick(), null);

  // Preserve the exact question when the underlying evidence changes.
  streak(); nx.opp = 'New <club> "A"';
  q = ask('streak');
  assert.doesNotMatch(Q.card(d), /<club>/);
  reports[0].hs = 0; reports[0].hMen[0].goals = 0;
  Y.mods.decide.changed(); Q.changed(); Q.card(d);
  assert.equal(pick(), null);
  assert.equal(Q.question(Q.current(d)), Q.question(q));
  assert.equal(Q.current(d).ev.at(-1).g, 1);
  const held = store.get(lock);
  running = true;
  assert.equal(Q.card(d), ''); assert.equal(store.get(lock), held);
  const saga = Y.mods.saga, g = nx.date + '|' + nx.opp;
  const story = (v, link) => ({ v, ...link, said: { biseo: 'same', paper: 'same', chat: ['same'] } });
  store.set(Y.careerKey(d, 'saga'), JSON.stringify({ g, c: team, on: [
    story('biseo', { p: man }), story('paper', { o: nx.opp }), story('chat', { p: man }), story('chat', { p: other })
  ] }));
  assert.equal(saga.line(d, 'next', nx), '');
  assert.equal(saga.line(d, 'paper', nx), '');
  assert.deepEqual(Array.from(saga.now(d), x => x.p), [other]);
  store.delete(lock); assert.equal(saga.now(d).length, 4, 'unlocked fixture keeps the stories');

  for (const unavailable of [
    () => { d.squad[0].suspended = true; }, () => { d.squad[0].injured = true; },
    () => { d.injuries = [{ player: man, days: 3 }]; }, () => { d.squad.shift(); },
    () => { d.market = { departures: [{ date: date(20), id: 1, player: man }] }; }
  ]) {
    streak(); ask('streak'); unavailable();
    Q.card(d); assert.equal(Q.current(d), null, String(unavailable));
  }
  streak(); q = ask('streak');
  nx.date = date(29);
  assert.equal(Q.answer(d, q, rows()).st, 'moved');
  Q.card(d); assert.equal(Q.current(d).date, nx.date); assert.equal(Q.history(d).length, 0);
  nx.opp = '새 상대';
  Q.card(d); assert.equal(Q.current(d).opp, nx.opp);

  // Whistle first, report later. Replays replace a single log entry, even at the same score.
  streak(); q = ask('streak');
  d.gameDate = nx.date; d.next = [fixture(29)];
  d.lastMatch = { date: nx.date, home: team, away: nx.opp, hs: 1, as: 0, done: true };
  assert.equal(Q.result(d, nx), null); Q.card(d);
  assert.equal(Q.current(d).date, nx.date);
  assert.equal(Q.history(d).length, 0);
  const full = report(nx, [goal(man)]);
  full.hMen = men(man, 1).map(x => x.m);
  games.unshift({ ...nx, gf: 1, ga: 0, ps: [ps(man, 1)] });
  let a = Q.result(d, nx);
  assert.equal(a.st, 'on'); assert.equal(Q.current(d), null);
  assert.equal(Q.question(q), Q.question(a)); assert.equal(Q.history(d).length, 1);
  const stored = store.get(lock); Q.result(d, nx); assert.equal(store.get(lock), stored);
  full.hMen[0].goals = 0; full.hMen[1].goals = 1; full.ev[0].who = full.hMen[1].name;
  Y.mods.decide.changed(); Q.changed();
  a = Q.result(d, nx);
  assert.equal(a.st, 'end'); assert.ok(a.fix); assert.equal(Q.history(d).length, 1);
  full.hs = 2; full.hMen[0].goals = 1; full.ev.push({ k: 'goal', t: 77, who: man, home: true });
  Y.mods.decide.changed(); Q.changed();
  assert.equal(Q.result(d, nx).st, 'on');
  assert.equal(Q.history(d)[0].today.gf, 2);
  d.next = []; assert.match(Q.card(d), /data-oq="a"/);
  d.gameDate = date(28); assert.match(Q.card(d), /data-oq="a"/);
  d.gameDate = date(25); Q.card(d);
  assert.equal(Y.loadJson(lock).log.length, 0); assert.equal(Q.current(d), null);
  d.gameDate = date(28); assert.equal(Q.history(d).length, 0);

  // Missing evidence is held out of the recap and repaired on a later read.
  streak(); ask('streak'); d.gameDate = date(28); d.next = [];
  Q.card(d);
  assert.equal(Q.result(d, nx).st, 'missing'); assert.equal(Q.history(d).length, 0);
  report(nx, [goal(man)]);
  assert.equal(Q.result(d, nx).st, 'on'); assert.equal(Q.history(d).length, 1);
  d.gameDate = '2028-06-28'; d.next = [fixture(1, { date: '2028-07-15' })];
  assert.equal(pick(), null, 'old streak cannot be used for a new season opener');
  d.season = '2028/29'; d.gameDate = '2028-07-14'; Q.card(d);
  assert.equal(Q.current(d), null); assert.equal(Q.history(d).length, 0);
  assert.equal(Q.history(d, season).length, 1);
  assert.equal(Q.history({ ...d, club: '다른 구단' }, season).length, 0);
  assert.equal(Q.history({ ...d, career: 'another' }, season).length, 0);

  // Filing from the ordinary record update does not create a question.
  streak(); ask('streak'); d.gameDate=nx.date; d.next=[];
  report(nx,[goal(man)]); d.recent=[{...nx,gf:1,ga:0}];
  Q.filed(d); assert.equal(Q.history(d).length,1); assert.equal(Q.current(d),null);
  const done=store.get(lock); Q.filed(d); assert.equal(store.get(lock),done);
  Q.rewind(d,x=>x>=nx.date,nx.date);
  assert.equal(Q.history(d).length,0);
  streak(); ask('streak');
  Q.rewind(d,x=>x>date(22),date(22));
  assert.equal(Q.current(d),null);
  streak(); ask('streak'); d.training={players:[{name:man,injured:true}]};
  Q.card(d); assert.equal(Q.current(d),null);
  streak(); ask('streak'); Y.sched={amOf:()=>({[man]:{sus:{n:1}}})};
  Q.changed('yagobi.availmail.sim'); Q.card(d); assert.equal(Q.current(d),null);

  // Legacy open, latest and duplicate historical answer share the old key.
  streak();
  const ev = rows().map(x => ({ date: x.date, opp: x.opp, home: true, gf: 1, ga: 0, g: 1 }));
  const old = { date: date(11), home: true, opp: '시내', pid: '1', name: man, ev, qev: ev,
    n: 5, was: 4, g: 1, st: 'on', gf: 1, ga: 0 };
  store.set(lock, JSON.stringify({ q: { ...nx, name: man, pid: '1', n: 4, ev }, a: old, log: [{ ...old, opened: 1 }] }));
  q = ask('streak');
  assert.equal(Y.loadJson(lock).v, 2); assert.equal(Q.history(d).length, 1);
  assert.equal(Q.history(d)[0].opened, 1);
  assert.equal(Q.history(d)[0].season, season); assert.equal(Q.history(d)[0].was, 4);
  assert.equal(Q.current(d).date, nx.date);
  assert.ok(Q.matches(q, { home: team, away: opp, date: nx.date, mineHome: true }));
  console.log(edition + ' seven kinds, storage, corrections, season and saga ok');
}
