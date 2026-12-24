// cup-day-v1: what a cup match is, how it ended and what is said about it (mod-cupday.js). Facts only: anything unknown stays unsaid.
// usage: node cup_day_test.js [live dir]
const fs = require('fs'), path = require('path'), L = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live');
let n = 0, bad = 0; const is = (c, t, x) => { n++; if (!c) { bad++; console.log('FAIL', t, x === undefined ? '' : JSON.stringify(x)); } };
// the real mcLeagueMatch out of app.js
const src = fs.readFileSync(L + '/app.js', 'utf8'), i0 = src.indexOf('  function mcLeagueMatch('); let dep = 0, i1 = i0;
for (let k = src.indexOf('{', i0); ; k++) { if (src[k] === '{') dep++; else if (src[k] === '}' && !--dep) { i1 = k + 1; break; } }
let store = [], pso = null;
global.window = { YG: { cleanName: s => String(s || '').trim(), psoOf: () => pso, mcStore: () => ({ list: store }) } };
window.YG.mcLeagueMatch = new Function(src.slice(i0, i1) + ';return mcLeagueMatch;')();
new Function('window', fs.readFileSync(L + '/mod-cupday.js', 'utf8'))(window);
const C = window.YG.cup, US = '레이턴 오리엔트', D = '2029-05-23';
const g = (date, opp, gf, ga, o) => Object.assign({ date, comp: 'UEFA 유로파리그', opp, home: true, league: false, gf, ga }, o);
const ROAD = [g('2028-09-20', '브라가', 2, 0), g('2028-10-04', '포르투', 0, 1, { home: false }), g('2028-11-08', '아약스', 5, 0), g('2029-03-08', '리옹', 0, 1, { home: false }), g('2029-03-15', '리옹', 3, 0),
  g('2029-04-12', '로마', 1, 1, { home: false }), g('2029-04-19', '로마', 2, 1), g('2029-05-03', '빌바오', 0, 0, { home: false }), g('2029-05-10', '빌바오', 0, 0, { penWin: true, aggF: 0, aggA: 0 })];
function mk(o) {
  o = o || {}; const comp = o.comp || 'UEFA 유로파리그', road = o.road || ROAD.map(x => Object.assign({}, x, { comp }));
  const m = Object.assign({ live: true, date: o.date || D, home: '셀틱', away: US, hs: '0', as: '4', comp, period: 'FullTime', hMen: [{ name: 'Joe Hart' }], aMen: [{ name: "Dan O'Neill", goals: 2, rating: 8.4 }, { name: 'Tom James', goals: 1 }], potm: "Dan O'Neill" }, o.m);
  const d = Object.assign({ club: US, season: '2028/29', gameDate: o.date || D, division: 'EFL 챔피언십', next: [{ date: o.date || D, comp, opp: '셀틱', home: false, league: false, stage: o.stage }].concat(o.later || []),
    recent: [{ date: '2029-05-05', comp: 'EFL 챔피언십', opp: '왓포드', league: true, gf: 1, ga: 0 }], cupRuns: [{ name: comp, status: 'alive', games: road }], table: [], trophyRooms: [{ label: '전체', total: 0, shelves: [] }] }, o.d);
  if (o.leg2) d.next[0].leg2 = true;
  return { d, m, f: C.fact(d, m), r: C.result(d, m) };
}
let q = mk();
is(q.f.final && q.f.why === 'europe' && q.f.neutral && !q.f.league, 'his final: no stage name, still the final', q.f); is(q.r.kind === 'title' && q.r.name === '유로파리그', 'title', q.r);
is(C.board(q.r).main === '우승했어요!' && C.board(q.r).sub === '유로파리그', 'board', C.board(q.r));
q = mk({ stage: '결승', road: [] }); is(q.r.kind === 'title', 'stage name says final');
for (const c of ['UEFA Europa League', 'Europa League', 'UEFA Champions League', 'UEFA Conference League', '유럽 대항전']) { q = mk({ comp: c }); is(!q.f.league, 'no league match: ' + c); }
is(mk({ comp: 'UEFA Europa League' }).r.name === '유로파리그', 'English name');
q = mk({ comp: '모르는 대회', d: { cupRuns: [] } }); is(!q.f.league && !q.f.final && q.r.kind === 'win', 'unknown competition: a win, nothing more', q.r);
{ const d = { club: US, division: '스카이 벳 챔피언십', next: [{ league: true, comp: 'EFL 챔피언십', opp: '왓포드' }], recent: [] }; is(window.YG.mcLeagueMatch(d, { home: US, away: '왓포드', comp: 'EFL 챔피언십' }), 'our league under another name stays the league'); is(window.YG.mcLeagueMatch({ club: US, division: 'X 리그' }, { home: US, away: 'A', comp: '세리에 A' }), 'nothing on file: as before'); }
is(!mk({ later: [g('2029-05-30', '셀틱', null, null, { leg2: true })] }).f.final, 'a second leg follows: no final'); is(!mk({ date: '2029-04-26' }).f.final, 'April: no final');
is(!mk({ comp: 'AFC 챔피언스리그' }).f.final, 'Asia: not guessed'); is(!mk({ road: ROAD.slice(0, 3) }).f.final, 'after single matches: not guessed'); is(!mk({ comp: 'FA컵' }).f.final, 'FA컵: not guessed');
is(mk({ comp: '카라바오컵', date: '2029-02-25', road: ROAD.slice(0, 0).concat([g('2029-01-10', '아스널', 1, 0), g('2029-01-24', '아스널', 0, 0, { home: false })]) }).f.final, 'league cup after two semi-final legs');
is(mk({ comp: '커뮤니티 실드', date: '2028-08-06', road: [] }).r.kind === 'title', 'one-match cup');
for (const [s, w] of [['준결승', 0], ['준준결승', 0], ['8강', 0], ['Semi Final', 0], ['Quarter-Final', 0], ['Final', 1], ['결승전', 1], ['결승 토너먼트', 0], ['Final Stage', 0]]) is(mk({ stage: s, date: '2029-04-01' }).f.final === !!w, 'stage ' + s);
is(mk({ stage: '결승', m: { hs: '1', as: '0' } }).r.kind === 'second', 'runner-up'); is(C.board(mk({ stage: '결승', m: { hs: '1', as: '0' } }).r).main === '준우승이에요', 'runner-up board');
is(mk({ stage: '결승', m: { hs: '1', as: '1' } }).r === null, 'level at 90: not over');
q = mk({ stage: '결승', m: { hs: '1', as: '1', period: 'AfterPenalties', awayWon: true } }); is(q.r.kind === 'title' && q.r.pens === '?', 'FM names the shoot-out winner', q.r);
pso = { w: 'W', u: 5, t: 4 }; q = mk({ stage: '결승', m: { hs: '1', as: '1', period: 'AfterPenalties' } }); is(q.r.kind === 'title' && /승부차기 5-4/.test(C.board(q.r).sub), 'shoot-out final', q.r); is(/승부차기 5-4로 이겼어요/.test(C.say(q.d, q.m, q.r)[0]), 'shoot-out line', C.say(q.d, q.m, q.r)[0]);
is(mk({ stage: '결승', m: { hs: '1', as: '1', period: 'PenaltyShootout' } }).r === null, 'one kick ahead is no title'); pso = null;
is(mk({ stage: '플레이오프 결승', comp: 'EFL 챔피언십 플레이오프' }).r.kind === 'up', 'play-off final'); is(mk({ stage: '8강' }).r.kind === 'win', 'a cup win is no title');
q = mk({ stage: '4강', leg2: true, road: [g('2029-05-16', '셀틱', 0, 3)], m: { hs: '0', as: '1' } }); is(q.r.kind === 'out' && C.board(q.r).sub === '합계 1-3', 'won the night, out on aggregate', q.r);
q = mk({ stage: '4강', leg2: true, road: [g('2029-05-16', '셀틱', 3, 0)], m: { hs: '1', as: '0' } }); is(q.r.kind === 'thru' && C.board(q.r).main === '다음 라운드 진출', 'lost the night, through', q.r); is(!/졌|패/.test(C.say(q.d, q.m, q.r)[0]), 'through is said as through');
is(mk({ stage: '4강', leg2: true, road: [] }).r === null, 'first leg unknown'); is(mk({ stage: '결승 1차전' }).r.kind === 'win' && !mk({ stage: '결승 1차전' }).f.neutral, 'first leg of a final');
is(mk({ stage: '결승', m: { homeWon: true } }).r === null, 'FM and the score disagree'); q = mk({ comp: '모르는 컵', d: { cupRuns: [{ name: '모르는 컵', status: 'winner', games: [] }] } }); is(q.r.kind === 'title', 'FM confirms the title later');
is(mk({ comp: 'EFL 챔피언십', d: { next: [{ date: D, comp: 'EFL 챔피언십', opp: '셀틱', league: true }] } }).r === null, 'league match: not told here');
// what is said
q = mk({ d: { trophyRooms: [{ label: '전체', shelves: [{ name: 'UEFA 유로파리그', wins: [{ season: '2026/27' }] }, { name: 'FA컵', wins: [{ season: '2028/29' }] }] }] } });
let S = C.say(q.d, q.m, q.r), T = C.talk(q.d, q.m, q.r), J = T.join('\n'); if (process.env.ALL) console.log(S.join('\n') + '\n--\n' + J);
is(/유로파리그 우승이에요/.test(S[0]) && /셀틱을 4-0으로 이겼어요/.test(S[0]), 'say 1', S); is(/10경기 5승 3무 2패/.test(S[1]) && /빌바오전은 승부차기/.test(S[1]), 'say 2', S); is(/O'Neill 선수가 2골/.test(S[2]) && /2번째/.test(S[2]), 'say 3', S);
is(/리옹전 뒤집은/.test(J) && /빌바오 승부차기/.test(J) && /로마전 합계 3-2/.test(J), 'hard matches', T); is(/트로피 2개째/.test(J) && /우승만 2번째/.test(J) && !/첫/.test(J), 'records', T); is(/O'Neill 결승에서 두 골/.test(J), 'scorer'); is(!/이 대회만/.test(J), 'no goal list without every match on file');
is(T.length >= 20 && T.every(t => t.length <= 24) && new Set(T).size === T.length, 'twenty lines or more, short, each once', [T.length, T.filter(t => t.length > 24)]); is(!T.some(C.venueWord) && !/무패/.test(J), 'no home or away, no wrong record');
store = ROAD.map((r, i) => ({ date: r.date, home: US, away: r.opp, mineHome: true, hMen: [{ name: 'Tom James', goals: i % 2 }], aMen: [] })); q = mk(); is(/James 이 대회만 5골/.test(C.talk(q.d, q.m, q.r).join()), 'top scorer with every match on file', C.facts(q.d, q.m, q.r).top); store = store.slice(1); q = mk({ d: { version: 2 } }); is(!C.facts(q.d, q.m, q.r).top, 'one match missing: not said'); store = [];
q = mk({ road: [], stage: '결승', d: { trophyRooms: null } }); T = C.talk(q.d, q.m, q.r); is(!/경기|번째|첫|개째/.test(T.join().replace(/결승/g, '')), 'nothing on file: only today', T); is(C.say(q.d, q.m, q.r).length === 2, 'and two 비서 lines', C.say(q.d, q.m, q.r));
is(C.talk(q.d, q.m, mk({ stage: '결승', m: { hs: '1', as: '0' } }).r).length === 0, 'no party for a lost final');
for (const t of ['원정이라 쉽지 않다', '홈에서 지면 안 되지', '우리 홈 분위기', '홈 관중']) is(C.venueWord(t), 'venue: ' + t); for (const t of ['홈런이다', '이대로 끝내자', '트로피 보인다']) is(!C.venueWord(t), 'no venue: ' + t);
{ q = mk(); const t0 = process.hrtime.bigint(); for (let i = 0; i < 20000; i++) C.result(q.d, q.m); const us = Number(process.hrtime.bigint() - t0) / 2e7; is(us < 60, 'cheap', us); console.log('result ' + us.toFixed(1) + ' µs'); }
console.log(bad ? 'FAILED cup_day ' + bad + '/' + n : 'PASS cup_day ' + n); process.exit(bad ? 1 : 0);
