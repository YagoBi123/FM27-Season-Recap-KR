// one-q-v1 (director plan 5): one question before a match, one answer after it.  node oneq_test.js <live dir>
// Done means: no wrong answer on 무득점 · 결장 · 연기 · 기록 부족 · 정정, and never two questions at once.
global.window = { YG: { mods: {}, isFriendlyComp: c => /친선/.test(c || ''), cleanName: n => String(n).trim(), lastName: n => String(n).trim().split(' ').pop(), esc: s => String(s) } };
global.document = { addEventListener() { }, getElementById() { return null; } };
require(require('path').resolve(process.argv[2], 'mod-oneq.js'));
const Q = window.YG.mods.oneq; let ok = true; const is = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) ok = false; };
const man = (n, g, o) => Object.assign({ n, sub: false, min: 90, m: { name: n, rating: 7, goals: g } }, o || {});
const rec = (date, opp, g, o) => Object.assign({ id: date + '|x', date, opp, home: true, comp: '챔피언십', gf: 2, ga: 0, res: 'W', season: '2026/27', league: true, men: g == null ? [man('Other Man', 0)] : [man('Jay Swan', g), man('Other Man', 0)] }, o || {});
const base = (o) => Object.assign({ club: '버밍엄', season: '2026/27', division: '챔피언십', gameDate: '2027-01-21', squad: [{ name: 'Jay Swan', id: 9, goals: 14 }, { name: 'Other Man', id: 5, goals: 1 }], next: [{ date: '2027-01-23', opp: '밀월', home: false, comp: '챔피언십', league: true }] }, o || {});
const R3 = [rec('2027-01-02', '레딩', 1), rec('2027-01-09', '스토크', 1), rec('2027-01-16', '헐 시티', 2)];
// the question
let q = Q.pick(base(), R3, []);
is(q && q.name === 'Jay Swan' && q.n === 3 && q.opp === '밀월' && q.date === '2027-01-23' && q.ev.length === 3, 'three league matches running → one question for the next league match');
is(/리그 4경기 연속 골에 도전/.test(Q.qHtml(q)) && /근거 3경기 보기/.test(Q.qHtml(q)), 'the card asks for the 4th and lists 3 matches');
is(Q.pick(base(), R3.slice(1), []) === null, 'two in a row: no question');
is(Q.pick(base(), [R3[0], rec('2027-01-09', '스토크', 0), R3[2]], []) === null, 'a blank in between: no question');
is((Q.pick(base(), [R3[0], R3[1], rec('2027-01-12', '코번트리', null), R3[2]], []) || {}).n === 3, 'a match he sat out does not break the run');
is(Q.pick(base(), [R3[0], R3[1], rec('2027-01-12', '코번트리', null, { men: [] }), R3[2]], []) === null, 'a match with no lines kept ends the count (nothing guessed)');
is(Q.pick(base(), R3.concat([rec('2027-01-18', 'FA컵 상대', 0, { comp: 'FA컵', league: false })]), []).n === 3, 'a cup blank does not touch a league run');
is(Q.pick(base({ next: [{ date: '2027-01-23', opp: '밀월', comp: 'FA컵', league: false }] }), R3, []) === null, 'next match is a cup tie: no question');
is(Q.pick(base({ squad: [{ name: 'Jay Swan', id: 9, goals: 14, injured: true }] }), R3, []) === null, 'injured: no question');
is(Q.pick(base(), R3, [{ date: '2027-01-16', multi: false, ps: [{ n: 'Jay Swan', id: 9, g: 0, m: 90 }] }]) === null, "the ledger (FM's own count) wins over the report: blank on 01-16");
// the answers
const after = (o) => base(Object.assign({ gameDate: '2027-01-24', next: [{ date: '2027-01-30', opp: '왓포드', comp: '챔피언십', league: true }] }, o || {}));
const played = g => R3.concat([rec('2027-01-23', '밀월', g, { home: false })]);
let a = Q.answer(after(), q, played(1), []);
is(a.st === 'on' && a.n === 4 && a.g === 1 && /밀월전 1골 · 4경기 연속 득점/.test(Q.aHtml(a)), '득점 → 4경기 연속');
a = Q.answer(after(), q, played(0), []); is(a.st === 'end' && a.n === 3 && /무득점 · 3경기에서 마감/.test(Q.aHtml(a)), '무득점 → 3경기에서 마감');
a = Q.answer(after(), q, played(null), []); is(a.st === 'absent' && /결장 · 기록은 그대로 3경기/.test(Q.aHtml(a)), '결장 → 실패 아님');
a = Q.answer(after(), q, R3.concat([rec('2027-01-23', '밀월', null, { men: [] })]), []); is(a.st === 'missing' && /기록 부족 · 답 유보/.test(Q.aHtml(a)), '기록 없음 → 답 유보');
is(Q.answer(after({ gameDate: '2027-01-23' }), q, R3.concat([rec('2027-01-23', '밀월', null, { men: [] })]), []) === null, 'on the day itself an empty record waits (lines can come a read later)');
a = Q.answer(base({ gameDate: '2027-01-22', next: [{ date: '2027-01-26', opp: '왓포드', comp: '챔피언십', league: true }, { date: '2027-02-10', opp: '밀월', comp: '챔피언십', league: true }] }), q, R3, []);
is(a.st === 'moved' && /미뤄졌어요/.test(Q.aHtml(a)), '연기 → 답 없이 질문을 옮김');
is(Q.answer(base(), q, R3, []) === null, 'before the match: no answer');
is(Q.answer(after(), q, R3, []).st === 'missing', 'the day passed and no record of that match → 답 유보');
// the little state: one thing at a time, the answer stays until seen, a replay re-answers
let s = {}; Q.step(base(), s, R3, []); is(s.q && !s.a, 'state: question first');
Q.step(after(), s, played(1), []); is(!s.q && s.a && s.a.st === 'on' && s.log.length === 1, 'state: the answer takes the place, no new question yet');
s.a.shown = '2027-01-24'; Q.step(after(), s, played(1), []); is(!s.q, 'state: same game day → still the answer');
Q.step(after({ gameDate: '2027-01-25' }), s, played(1), []); is(s.q && s.q.n === 4 && s.q.opp === '왓포드', 'state: next day → the next question (5th in a row)');
let s2 = {}; Q.step(base(), s2, R3, []); Q.step(after(), s2, played(1), []); Q.step(after(), s2, played(0), []);
is(s2.a.st === 'end' && s2.a.fix === true && /정정/.test(Q.aHtml(s2.a)) && s2.log[0].st === 'end', 'state: replayed with a blank → the answer changes and says 정정');
let s3 = {}; Q.step(base(), s3, R3, []); Q.step(after(), s3, played(0), []); s3.a.shown = '2027-01-24'; Q.step(after({ gameDate: '2027-01-25' }), s3, played(0), []);
is(!s3.q && s3.a, 'state: run ended, nothing new to ask → the answer stays for now');
Q.step(after({ gameDate: '2027-02-01', next: [] }), s3, played(0).concat([rec('2027-01-30', '왓포드', 0)]), []); is(!s3.q && !s3.a, 'state: a later match on record → the place folds away');
console.log(ok ? 'ALL OK' : 'FAILED'); process.exit(ok ? 0 : 1);
