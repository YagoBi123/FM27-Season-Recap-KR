// proj-part-v1: "이대로 끝나면 n위" is said only when every league game of the day has a known score (PC 12-28 코번트리: 정보판 6위, FM 7위).
// xi-early-v1: how many games the season XI asks for early in a season.   usage: node live_part_test.js [live dir]
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../..'); let n = 0, bad = 0; const is = (c, t, x) => { n++; if (!c) { bad++; console.log('FAIL', t, x); } };
const grab = (s, name) => { const i = s.indexOf('  function ' + name + '('), l = s.indexOf('\n', i), one = s.slice(i, l); if (i < 0) throw Error(name); return one.split('{').length === one.split('}').length ? one : s.slice(i, s.indexOf('\n  }', i) + 4); };
for (const L of process.argv[2] ? [process.argv[2]] : ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'].map(p => path.join(R, p))) {
  const s = fs.readFileSync(L + '/app.js', 'utf8'), A = new Function(['nameTie', 'gmLiveTable', 'lpPart', 'liveProj', 'raceScore', 'mnMineHome', 'xiMinApps'].map(f => grab(s, f)).join('\n') + '\nvar state={data:{}};function mcMinute(){return 40;}function mcLeagueMatch(){return true;}return{lpPart,liveProj,xiMinApps};')();
  const US = '맨체스터 시티', row = (team, pos, points, gd) => ({ team, pos, points, mine: team === US, played: 2, won: 1, drawn: 0, lost: 1, gf: 5 + gd, ga: 5 });
  const T = [row('아스날', 1, 6, 3), row(US, 2, 4, 2), row('브렌트포드', 3, 4, 1), row('리버풀', 4, 3, 1), row('첼시', 5, 3, 0), row('코번트리', 6, 1, -2)], m = { date: '2026-09-05', home: US, away: '코번트리', mineHome: true, hs: 0, as: 1 };
  const F = [['아스날', '첼시'], ['리버풀', '브렌트포드'], [US, '코번트리']].map(x => ({ d: '2026-09-05', h: x[0], a: x[1], r: false })), run = (scores, fx, table) => { const d = { club: US, table: T, roundFx: fx === undefined ? F : fx, liveMatch: { match: m, table: table || [], scores } }; return A.liveProj(d, m, 0, 1); };
  const ars = { home: '아스날', away: '첼시', hs: '2', as: '0', done: true }, liv = { home: '리버풀', away: '브렌트포드', hs: '1', as: '0', live: true };
  is(run([ars]) === null, 'one ground unread: nothing said'); is(run([]) === null, 'none read');
  let P = run([ars, liv]); is(P && P.me.pos === 3 && P.T.find(r => r.team === '리버풀').points === 6, 'all read', P && P.me.pos);
  P = run([ars, { home: '리버풀', away: '브렌트포드', hs: null, as: null, time: '17:30' }]); is(P && P.me, 'an evening game not kicked off yet counts as known');
  is(run([ars, { home: '리버풀', away: '브렌트포드', hs: '1', as: '0' }]) === null, 'a score that is neither live nor done is not trusted');
  P = run([], F.map(f => f.h === US ? f : { ...f, d: '2026-09-04', r: true })); is(P && P.me, 'only our game today'); P = run([], []); is(P && P.me, 'no list of games: as before'); P = run([], F, T); is(P && P.me, "FM's own live table");
  is([0, 1, 2, 3, 4, 5, 10, 20, 38].map(p => A.xiMinApps({ status: { played: p } })).join() === '3,1,1,2,2,3,3,4,8', 'XI games', [0, 1, 2, 3, 4, 5, 10, 20, 38].map(p => A.xiMinApps({ status: { played: p } })).join());
}
console.log((bad ? '❌ ' : '✅ ') + 'live part ' + (n - bad) + '/' + n); process.exit(bad ? 1 : 0);
