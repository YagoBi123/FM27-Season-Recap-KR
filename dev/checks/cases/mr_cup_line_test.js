// mrCupLine (the result card): what a cup result means for the run. Never "through" after a draw in a league phase (PC 12-28 인테르 1-1).
// usage: node mr_cup_line_test.js [live dir]
const fs = require('fs'), path = require('path'), L = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live');
const src = fs.readFileSync(L + '/app.js', 'utf8'), i = src.indexOf('  function mrCupLine('), j = src.indexOf('\n  }\n', i) + 4;
const line = new Function('esc', 'yic', src.slice(i, j) + ';return mrCupLine;')(s => s, (a, b) => b);
let n = 0, bad = 0; const is = (c, t, x) => { n++; if (!c) { bad++; console.log('FAIL', t, x); } };
const nx = { date: '2027-10-13', home: true, opp: '나폴리' }, CL = 'UEFA 챔피언스리그';
const say = (g, r) => line({ cupRuns: [Object.assign({ name: CL, status: 'alive', next: nx }, r)] }, Object.assign({ comp: CL, date: '2027-09-16', res: 'W' }, g)).replace(/<[^>]*>/g, '');
let s = say({ res: 'D' }); is(s === '', 'draw, no round named', s);
s = say({}); is(/^다음 경기/.test(s) && /홈 나폴리 · 10\/13/.test(s) && !/진출/.test(s), 'win, no round named: only the next game', s);
s = say({ res: 'D', stage: '리그 페이즈' }); is(s === '', 'league phase', s);
s = say({ stage: '3라운드' }, { next: Object.assign({ stage: '4라운드' }, nx) }); is(/4라운드 진출/.test(s), 'knock-out win', s);
s = say({ res: 'D', stage: '16강', aggF: 3, aggA: 2 }, { next: Object.assign({ stage: '8강' }, nx) }); is(/8강 진출/.test(s), 'drawn second leg, through', s);
s = say({ res: 'L', stage: '16강 1차전' }); is(s === '', 'first leg', s);
s = say({ res: 'L', stage: '16강' }, { status: 'out', outStage: '16강', next: null }); is(/16강 탈락/.test(s), 'out', s);
s = say({}, { status: 'winner', next: null }); is(/우승!/.test(s), 'winner without a round name', s);
s = say({ res: 'D', penWin: true, stage: '8강' }, { next: null }); is(/다음 라운드 진출/.test(s), 'won on penalties, next not drawn', s);
console.log((bad ? '❌' : '✅') + ' mr cup line ' + (n - bad) + '/' + n); process.exit(bad ? 1 : 0);
