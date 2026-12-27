// cup-talk-v1: in a cup match the 정보판 and the 비서 leave our league out and tell this competition; a league match stays as it was.
// usage: node cup_board_test.js [live dir]   (SHOW=1 prints every card and line)
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../../ai/SeasonRecapAI/live'), B = path.join(__dirname, '../../../basic/SeasonRecap/live'), L = process.argv[2] || A;
let n = 0, bad = 0; const is = (c, t, x) => { n++; if (!c) { bad++; console.log('FAIL', t, x === undefined ? '' : JSON.stringify(x)); } };
const read = (d, f) => fs.readFileSync(d + '/' + f, 'utf8'), app = read(L, 'app.js'), infm = read(L, 'mod-infm.js');
const grab = (s, name) => { const i = s.indexOf('  function ' + name + '('); if (i < 0) throw Error('no ' + name); const e = s.indexOf('\n  }', i), one = s.indexOf('\n', i); return s.slice(i, /\}\s*(\/\/.*)?$/.test(s.slice(i, one)) && s.slice(i, one).split('{').length === s.slice(i, one).split('}').length ? one : e + 4); };
for (const f of ['mod-cupday.js', 'mod-infm.js', 'mod-pnote.js', 'mod-cohist.js']) is(read(A, f) === read(B, f), 'the two editions are the same: ' + f);
for (const f of ['cupDay', 'lgTalk', 'coachNextGame', 'coachChat', 'coachKickoff']) is(grab(read(A, 'app.js'), f) === grab(read(B, 'app.js'), f), 'the two editions are the same: ' + f);

const loads = [];
global.window = { YG: { cleanName: s => String(s || '').trim(), lastName: s => String(s || '').trim().split(' ').pop(), mcStore: () => ({ list: [] }) }, YG_COH: () => ({ perfAll: () => ({ games: PERF }) }) };
let PERF = []; const Y = window.YG, cupSrc = read(L, 'mod-cupday.js');
const F = new Function('window', 'loadMod', ['mcLeagueMatch', 'isFriendlyComp', 'cupDay', 'lgTalk'].map(f => grab(app, f)).join('\n') + '\nreturn { mcLeagueMatch, cupDay, lgTalk };')(window, x => loads.push(x));
Object.assign(Y, F);

// the words
for (const t of ['지금 3위', '4위 · 우리 3위', '승점 3점', '리그 득점 2위', '강등권까지 두 계단', '득점왕 레이스', '타구장 소식', '다른 구장은 조용해요', '선두와 1점 차']) is(F.lgTalk(t), 'league talk: ' + t);
for (const t of ['유로파 리그 4경기 3승', '챔피언스리그 준결승', '리그컵 8강', '리그 페이즈', '우선순위는 수비', '슈팅 7개', '평점 1위', '큰 위협', '<b>컨퍼런스 리그</b> 무패']) is(!F.lgTalk(t), 'no league talk: ' + t);

const US = '레이턴 오리엔트', CL = 'UEFA 챔피언스리그', DIV = '잉글랜드 프리미어 디비전';
const g = (date, opp, gf, ga, home, stage, o) => Object.assign({ date, comp: CL, opp, home, stage, league: false, gf, ga }, o);
const ROAD = [g('2030-09-17', '벤피카', 2, 0, true, '리그 페이즈'), g('2030-10-01', '유벤투스', 1, 1, false, '리그 페이즈'), g('2030-10-22', '아약스', 3, 1, true, '리그 페이즈'),
  g('2031-03-11', '도르트문트', 0, 1, false, '16강'), g('2031-03-18', '도르트문트', 3, 1, true, '16강 · 합계 3-2', { leg2: true, aggF: 3, aggA: 2 }),
  g('2031-04-08', '인터 밀란', 1, 1, false, '8강'), g('2031-04-15', '인터 밀란', 2, 0, true, '8강 · 합계 3-1', { leg2: true, aggF: 3, aggA: 1 })];
const xi = L0 => Array.from({ length: 11 }, (_, i) => ({ n: i < L0.length ? L0[i][0] : '선수' + i, g: i < L0.length ? L0[i][1] : 0 }));
const perf = R => R.map(x => ({ date: x.date, opp: x.opp, ps: xi(x.gf ? [['Joe Kelman', Math.min(2, x.gf)]].concat(x.gf > 2 ? [['Tom James', x.gf - 2]] : []) : []) }));
const LG = { date: '2031-05-04', comp: DIV, opp: '아스널', home: true, league: true };
function mk(o) {
  o = o || {}; const comp = o.comp || CL, road = (o.road || ROAD).map(x => Object.assign({}, x, { comp }));
  const m = Object.assign({ live: true, date: '2031-04-29', home: US, away: '파리 생제르맹', hs: 0, as: 0, comp, hMen: [{ name: 'Joe Kelman', on: 0 }], aMen: [] }, o.m), mh = m.home === US;
  const d = Object.assign({ club: US, season: '2030/31', gameDate: m.date, division: DIV, squad: [{ name: 'Joe Kelman', id: '9', number: 9 }, { name: 'Tom James', id: '7', number: 7 }],
    next: [{ date: m.date, comp, opp: mh ? m.away : m.home, home: mh, league: !!o.league, stage: o.stage === undefined ? '준결승' : o.stage, leg2: o.leg2 }].concat(o.later || [LG]), recent: [], cupRuns: o.runs || [{ name: comp, objective: '준결승 진출', games: road }],
    table: [{ pos: 3, team: US, mine: true, points: 60, played: 34 }], trophyRooms: [] }, o.d);
  return { d, m, mh };
}
let q = mk({ later: [LG, { date: '2031-05-07', comp: CL, opp: '파리 생제르맹', home: false, league: false, leg2: true }] });
is(JSON.stringify(F.cupDay(q.d, q.m)) === '{}' && loads[0] === 'cupday', 'before the file is there: a cup day, and it is asked for');
is(F.cupDay(q.d, Object.assign({}, q.m, { comp: DIV })) === null, 'a league match is no cup day');
new Function('window', cupSrc)(window); const C = Y.cup;
PERF = perf(ROAD);
const o = F.cupDay(q.d, q.m); is(o && o.leg === 1 && o.semi && /준결승/.test(o.stage), 'semi-final, first leg', o);

// the cards
const H = { text: (v, k) => String(v == null ? '' : v).slice(0, k || 80), ln: Y.lastName, man: (d, p) => ({ n: Y.lastName(p.name), w: p.name }), solo: (d, p, v, u, x) => ({ t: 'solo', n: Y.lastName(p.name), v, u, x }) };
const cards = q => C.cards(q.d, q.m, { c1: '#c00', c2: '#00c' }, H), by = q => { const r = {}; cards(q).forEach(c => { is(!r[c.key], 'one card a key: ' + c.key); r[c.key] = c; }); return r; };
const show = (t, q) => { if (process.env.SHOW) { console.log('\n## ' + t); cards(q).forEach(c => console.log(c.key.padEnd(9), '|', c.tag, '|', c.main, '|', c.sub, '|', JSON.stringify(c.stats || c.pic || c.legs || c.big || ''))); console.log('kick:', C.kick(q.d, q.m)); for (const [min, u, t] of [[10, 0, 0], [30, 1, 0], [65, 0, 1], [65, 1, 0], [80, 0, 0]]) console.log(min + "' " + u + '-' + t, C.lines(q.d, q.m, min, u, t).map(x => x.id + ': ' + x.t[0]).join(' / ')); } };
show('챔스 준결승 1차전', q);
let c = by(q);
is(c.cuprun && c.cuprun.main === '7경기 4승 2무 1패', 'our record', c.cuprun); is(c.cupgoals && c.cupgoals.main === '12골 넣고 5골 내줬어요', 'goals', c.cupgoals);
is(c.cuproad && c.cuproad.main === '도르트문트, 인터 밀란' && c.cuproad.pic.L[0].a === '16강' && c.cuproad.pic.L[1].h === '합계 3-1', 'the road', c.cuproad);
is(c.cupleg && c.cupleg.main === '2차전은 8일 뒤 원정', 'the return', c.cupleg); is(c.cuphome && c.cuphome.main === '홈 4승 0무 0패', 'at home', c.cuphome);
is(c.cupman && /Kelman/.test(c.cupman.main), 'our scorers', c.cupman); is(c.cupobj && c.cupobj.main === '준결승 진출', 'the board asks', c.cupobj); is(!c.agg && !c.cupmet && !c.cuproom, 'nothing that is not there', Object.keys(c));
PERF = PERF.slice(1); q.d.recent = []; is(!by(q).cupman, 'one match without its players: no scorers');
PERF = perf(ROAD);
{ const e = mk({ runs: [] }); is(cards(e).every(c => c.key === 'cupstake'), 'no results on file: no figures', cards(e)); is(C.lines(e.d, e.m, 30, 0, 0).every(x => !/man|unb|hard|met/.test(x.id)), 'and no lines about them'); show('기록 없음', e); }
{ const r2 = ROAD.concat([g('2031-04-29', '파리 생제르맹', 1, 2, true, '준결승')]), e = mk({ road: r2, leg2: true, m: { date: '2031-05-07', home: '파리 생제르맹', away: US, hs: 0, as: 1, hMen: [], aMen: [{ name: 'Joe Kelman' }] }, stage: '준결승' }); PERF = perf(r2);
  show('챔스 준결승 2차전', e); const a = by(e); is(a.agg && a.agg.main === '합계 2 – 2' && a.agg.sub === '합계 동률', 'the sum', a.agg); is(!a.cupleg && !a.cupmet, 'no return any more', Object.keys(a)); is(C.lines(e.d, e.m, 60, 1, 0).some(x => x.id === 'cup-agg0'), 'level over two matches');
  is(C.lines(e.d, e.m, 60, 0, 0).some(x => /한 골이 모자라요/.test(x.t[0])), 'one short'); }
PERF = [];
const others = [['FA컵 8강', mk({ comp: 'FA컵', stage: '8강', road: [g('2031-01-11', '왓포드', 3, 0, true, '3라운드'), g('2031-02-01', '리즈', 1, 0, false, '4라운드'), g('2031-03-01', '번리', 2, 1, true, '5라운드')] })], ['리그컵', mk({ comp: '카라바오컵', stage: '3라운드', road: [] })],
  ['유로파 조별', mk({ comp: 'UEFA 유로파리그', stage: '리그 페이즈', road: ROAD.slice(0, 3) })], ['컨퍼런스', mk({ comp: 'UEFA 컨퍼런스리그', stage: '16강' })], ['결승', mk({ comp: 'FA컵', stage: '결승', road: ROAD.slice(0, 2) })], ['모르는 컵', mk({ comp: 'Some Cup', stage: '', road: [] })]];
for (const [t, e] of others) { show(t, e); is(F.cupDay(e.d, e.m), 'a cup: ' + t); }
// cast-run-v1: 여기까지 온 길
{ const way = e => { const r = C.road(e.d, e.m); return r && r.rows.map(x => [x.a, x.b, x.c, x.on].join(':')).join(' '); }, E = (stage, road, o) => mk(Object.assign({ comp: 'FA컵', stage, road }, o)), W = [g('2031-01-11', '왓포드', 3, 0, true, '3라운드'), g('2031-02-01', '리즈', 1, 1, false, '4라운드', { penWin: true }), g('2031-03-01', '번리', 2, 1, true, '5라운드')];
  is(way(mk({ later: [LG, { date: '2031-05-07', comp: CL, opp: '파리 생제르맹', home: false, league: false, leg2: true }] })) === '16강:3-2:합계:0 8강:3-1:합계:0 준결승::1차전:1 결승:::2', 'road: Europe, two legs', way(mk()));
  is(way(others[0][1]) === '3라운드:3-0::0 4라운드:1-0::0 5라운드:2-1::0 8강:::1 준결승:::2 결승:::2', 'road: FA cup', way(others[0][1])); is(/4라운드:1-1:승부차기:0/.test(way(E('8강', W))), 'road: penalties');
  is(way(E('결승', W)) === '3라운드:3-0::0 4라운드:1-1:승부차기:0 5라운드:2-1::0 결승:::1', 'road: the final is today', way(E('결승', W))); is(way(E('4라운드', W.slice(0, 1))) === '3라운드:3-0::0 4라운드:::1 결승:::2', 'road: an early round promises nothing between', way(E('4라운드', W.slice(0, 1))));
  is(way(E('3라운드', [])) === null && way(others[2][1]) === null && way(E('', W)) === null, 'road: none in the first match, the league stage or an unknown stage'); is(way(E('5라운드', [g('2031-03-01', '번리', 1, 1, true, '5라운드', { penWin: true })])) === null, 'road: never the same stage twice'); is(C.road(q.d, Object.assign({}, q.m, { comp: DIV })) === null, 'road: no league match'); }
is(F.cupDay(...Object.values(mk({ comp: '친선 경기' })).slice(0, 2)) === null, 'a friendly is as before');
for (const [t, e] of [['챔스', q]].concat(others)) {
  const o = F.cupDay(e.d, e.m), txt = cards(e).map(c => [c.tag, c.main, c.sub].join(' ')).concat(C.kick(e.d, e.m));
  for (const min of [2, 10, 30, 50, 65, 80, 90]) for (const [u, v] of [[0, 0], [2, 0], [0, 2], [1, 2]]) C.lines(e.d, e.m, min, u, v).forEach(x => { is(x.t.length >= 1 && x.short && x.id && x.w > 0, 'whole line'); txt.push(...x.t); });
  txt.forEach(x => { is(!F.lgTalk(x, o.name), t + ': no league word', x); is(!/undefined|NaN|null|\s{2,}|이\(가\)|은\(는\)/.test(x), t + ': clean', x); });
  cards(e).forEach(c => is(c.main.length <= 34 && (c.sub || '').length <= 34, t + ': fits', c.main));
}

// the turns of the board: league cards out, cup cards in; a league match as before
const T = new Function('Y', 'S', 'fmCond', 'boardText', ['cupOf', 'cupCut', 'boardGroups', 'boardFmTurn'].map(f => grab(infm, f)).join('\n') + '\nreturn { cupCut, boardFmTurn };');
const S = { lastData: null }, TT = T(Y, S, r => r, v => String(v)), LGC = ['rank', 'other', 'xrank', 'way', 'year', 'flast', 'frank', 'fround', 'fnext', 'clinch', 'line', 'career', 'kick', 'boot'];
const deck = min => LGC.map(k => ({ k: 'info', key: k, tag: k, main: k })).concat([{ k: 'stat', main: '점유율' }, { k: 'info', key: min < 46 ? 'race' : 'flow', main: 'x' }, { k: 'info', key: 'h2h', main: 'x' }, { k: 'info', key: 'tired', main: 'x' }, { k: 'info', key: 'late', main: 'x' }, { k: 'stake', key: 'stake', main: '이기면 2위' }], min === 45 ? [{ k: 'info', key: 'half1', main: '전반' }] : []);
S.lastData = q.d; const seen = {};
for (let min = 1; min <= 95; min++) { const r = TT.boardFmTurn(deck(min).concat(cards(q)), min, q.m, true), k = r.map(c => c.key || c.k); is(r.length && r.length <= 5 && new Set(k).size === k.length, "at most five, no two alike at " + min, k); is(!k.some(x => LGC.includes(x) || x === 'stake'), 'no league card at ' + min, k); is(k.some(x => /^cup/.test(x)), 'a cup card at ' + min, k); k.forEach(x => { seen[x] = 1; }); }
is(cards(q).every(c => seen[c.key]), 'every cup card has its turn', Object.keys(seen));
{ const lm = { live: true, date: '2031-05-04', home: US, away: '아스널', comp: DIV }, ld = Object.assign({}, q.d, { gameDate: '2031-05-04', next: [LG] }), Y0 = Object.assign({}, Y, { cupDay: undefined }); S.lastData = ld;
  for (let min = 1; min <= 95; min++) is(JSON.stringify(TT.boardFmTurn(deck(min), min, lm, true)) === JSON.stringify(T(Y0, S, r => r, v => String(v)).boardFmTurn(deck(min), min, lm, true)), 'a league match is as before at ' + min);
  is(TT.boardFmTurn(deck(50), 50, lm, true).some(c => c.key === 'rank'), 'and has its league card'); }
console.log((bad ? 'FAILED ' + bad + ' of ' : 'ok ') + n); process.exit(bad ? 1 : 0);
