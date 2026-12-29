// one-story: the 정보판, the 비서 and the broadcast graphics take turns. 1 the board and the 비서 rest only for a graphic that came up; 2 mod-relay.js: each new
// card and line only on its own facts. node dev/checks/cases/relay_test.js [live dir]   ALL=1 prints every sentence
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../..'), L = process.argv[2] || path.join(R, 'ai/SeasonRecapAI/live');
let bad = 0, n = 0; const is = (c, t) => { n++; if (!c) { bad++; console.log('FAIL ' + t); } }, rd = f => fs.readFileSync(path.join(L, f), 'utf8');
is(fs.readFileSync(R + '/ai/SeasonRecapAI/live/mod-relay.js', 'utf8') === fs.readFileSync(R + '/basic/SeasonRecap/live/mod-relay.js', 'utf8'), 'both editions');
const grab = (src, name) => { const i = src.indexOf('  function ' + name + '('); if (i < 0) throw new Error(name); let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } };
const app = rd('app.js'), infm = rd('mod-infm.js'), pn = rd('mod-pnote.js');

// ── 1 the graphics' last showing ──
{ let up = {}, min = 40; const window = { YG: { castUp: k => up[k] || null } }, state = {}, mcMinute = () => min, mcId = m => m.id, Y = {};
  const castAgo = eval('(' + grab(app, 'castAgo').trim() + ')'), castNear = eval('(' + grab(app, 'castNear').trim() + ')'), castCut = eval('(' + grab(infm, 'castCut').trim() + ')'), m = { id: 'a' };
  const deck = ['stat', 'rank', 'clinch', 'oshape', 'tac', 'kick', 'flow'].map(key => ({ key })), left = () => castCut(deck, m).map(c => c.key).join(' ');
  is(left() === 'stat rank clinch oshape tac kick flow', 'no castAgo: nothing rests'); Y.castAgo = castAgo;
  is(left() === 'stat rank clinch oshape tac kick flow' && castAgo(m, 'dir') === null && !castNear(m, 'dir', 15), 'nothing came up: nothing rests');
  up.turn = { at: 1 }; is(!/oshape/.test(left()) && /tac/.test(left()), 'turn rests 상대 전술 only: ' + left()); min = 46; is(/oshape/.test(left()), 'and only for a while'); up.turn = { at: 2 }; is(!/oshape/.test(left()), 'again after the next one');
  up = { duel: { at: 3 } }; min = 1; left(); min = 9; is(!/kick/.test(left()), 'duel rests 오늘 경기 for the match'); up = { tower: { at: 4 } }; min = 60; is(!/rank/.test(left()) && /clinch/.test(left()), 'tower rests the table'); min = 64; is(/rank/.test(left()), 'for three minutes');
  { const D = [{ key: 'cuproad' }, { key: 'cuprun' }]; up = { run: { at: 9 } }; min = 12; castCut(D, m); min = 70; is(castCut(D, m).map(c => c.key).join() === 'cuprun', 'run rests 여기까지 온 길 for the match'); up = {}; min = 60; }
  up = { point: { at: 5 } }; is(!/rank|clinch/.test(left()), 'point rests both'); is(castCut([{ key: 'rank' }], m).length === 1, 'never an empty board'); up = { dir: { at: 6 } }; min = 30; is(castNear(m, 'dir', 15), 'dir holds the flank tip'); min = 45; is(!castNear(m, 'dir', 15), 'for fifteen minutes'); is(castAgo({ id: 'b' }, 'dir') === 0, 'another match counts afresh');
  window.YG.castUp = undefined; is(castAgo(m, 'dir') === null, 'no graphics at all'); }
is(!/id: '(race|lateconc|subform)'/.test(pn), 'the three notes are gone'); is(!/subform/.test(app + infm), 'and nothing asks for them');
is(/castNear\(m, 'dir', 15\)/.test(app) && !/교체가 통했어요/.test(app), '비서: flank waits, 교체 효과 is what to do');

// ── 2 mod-relay.js ──
const cn = s => String(s || '').trim(), names = ['Ryan Allsop', 'Ethan Laird', 'Min Kim', 'Sam Klarer', 'Lee Buchanan', 'Alex Bird', 'Tom Fry', 'Marc Leonard', 'Jan Lund', 'Che Adams', 'Jay Millar'], foes = names.map((x, i) => 'Foe Man' + i);
let past = [], log = [], up = {}, want = [], ago = 0, tac = 0;
const YG = { mcThisSeason: () => past, jos: (w, a, b) => w + (/[가-힣]$/.test(w) && (w.charCodeAt(w.length - 1) - 0xac00) % 28 ? a : b), castWant: (...a) => want.push(a), castUp: k => up[k] || null, castAgo: (m, k) => up[k] ? ago : null, mcBitSlot: p => p.ps ? { pos: p.ps } : null, mcHalf: () => '', state: { mcS: { live: null } }, cupDay: () => null };
global.window = { YG, YG_COH: () => ({ cleanName: cn, lastName: s => cn(s).split(' ').pop(), esc: String, mcId: m => m.date, recordMatches: () => log, isFriendlyComp: () => false, diag: (k, e) => is(false, k + ' ' + e.stack) }) };
eval(rd('mod-relay.js')); const T = YG.relay, K = { man: (p, t) => ({ n: cn(p.name).split(' ').pop(), no: p.no, o: t }) };
const mk = () => { past = []; log = []; up = {}; want = []; ago = 0; T._reset(); YG.state.mcS.live = null; YG.cupDay = () => null;
  return { d: { club: '우리', squad: names.map((name, i) => ({ name, goals: 0, apps: 20, age: 25, minutes: 1500 })), stats: { league: [] } }, m: { date: '2029-01-27', home: '우리', away: '상대', mineHome: true, hMen: names.map((name, i) => ({ name, no: i + 1 })), aMen: foes.map((name, i) => ({ name, no: i + 1 })) } }; };
const day = i => '2028-' + String(8 + Math.floor(i / 28)).padStart(2, '0') + '-' + String(i % 28 + 1).padStart(2, '0'), rec = (i, G, o) => { const us = G.filter(g => g[1]).length; return Object.assign({ date: day(i), home: '우리', away: 'x' + i, mineHome: true, hs: us, as: G.length - us, ev: G.map(g => ({ k: 'goal', t: g[0], home: !!g[1], who: g[2] })), hMen: names.map(name => ({ name })), aMen: [] }, o); };
const cards = (q, min, us, ts) => T.cards(q.d, q.m, true, min, us, ts, K), card = (q, k, ...a) => cards(q, ...a).find(c => c.key === k), all = {}, tell = (q, k, min, us, ts, quiet) => { const f = T.tells(q.d, q.m, true, min, us, ts, quiet || 0).find(x => x.kind === k); if (f) (all[k] = all[k] || new Set()), f.say.forEach(s => all[k].add(f.title + ' | ' + s)); return f; };
const pts = (id, at) => { YG.state.mcS.live = { id, pts: at.map(([t, hh, ah]) => ({ t, hh, ah })), ev: [] }; };
let q = mk(); is(!cards(q, 70, 1, 0).length && !T.tells(q.d, q.m, true, 60, 0, 0, 9).length, 'nothing known, nothing said');

for (let i = 0; i < 6; i++) past.push(rec(i, i < 4 ? [[20, 1]] : [[20, 1], [80, 0]])); past.push(rec(7, [[85, 1]])); let c = card(q = (T._reset(), q), 'sofar', 70, 1, 0);
is(!c, 'the rotating card must not repeat the checkpoint card');
{
  let run = 0;
  const atSixty = (us, ts, time='60:00') => {
    const m = Object.assign({}, q.m, { live:true, gcRun:String(++run), hs:us, as:ts, time, period:'SecondHalf' });
    const d = Object.assign({}, q.d, { liveMatch:{match:m} });
    YG.mcStore = () => ({list:past}); YG.mcMinute = () => parseInt(time,10) + 1;
    YG.said7.tick(d); return YG.said7.card(m,d);
  };
  c = atSixty(1,0);
  is(c && c.key === 'state' && c.main === '6경기 4승 2무 0패', '지금 이 흐름: ' + JSON.stringify(c));
  is(!atSixty(1,0,'70:00'), 'no extra card at 70');
  is(!atSixty(0,0) && !atSixty(0,1), 'too few such matches: no card');
  past[0].ev = []; is(/5경기/.test(atSixty(1,0).main), 'a match with a goal missing is not counted');
  delete YG.mcStore; delete YG.mcMinute;
}

q = mk(); for (let i = 0; i < 9; i++) { const out = i > 5; past.push(rec(i, out ? [[10, 0]] : [[10, 1]], out ? { hMen: names.map(name => ({ name: name === 'Tom Fry' ? 'Bob Else' : name })) } : {})); } c = card(q, 'withman', 20, 0, 0);
is(c && c.tag === 'Fry 있을 때와 없을 때' && c.main === '있을 때 6승' && c.sub === '없을 때 3패', '이 선수가 뛸 때: ' + JSON.stringify(c)); is(!card(q, 'withman', 60, 0, 0), 'only in the first half'); past.splice(0, 3); T._reset(); is(!card(q, 'withman', 20, 0, 0), 'three matches with him are too few');
q = mk(); for (let i = 0; i < 9; i++) past.push(rec(i, i < 6 ? [[10, 0]] : [[10, 1]], i < 6 ? { hMen: names.map(name => ({ name: name === 'Tom Fry' ? 'Bob Else' : name })) } : {})); is(!card(q, 'withman', 20, 0, 0), 'matches before he came are not held for him');

const res = (s, home) => s.split('').map((r, i) => ({ date: day(i), res: r, home: home ? home(i) : i % 2 === 0, club: '우리' }));
q = mk(); log = res('LWWWWLDLWLDLLWWW'); c = card(q, 'streak', 10, 0, 0); is(c && c.main === '이기면 4연승' && /같아요/.test(c.sub), '오늘 걸린 기록: ' + JSON.stringify(c)); is(!card(q, 'streak', 50, 1, 0) && card(q, 'streak', 70, 1, 0) && !card(q, 'streak', 70, 0, 0), 'again only when it is coming true');
q = mk(); log = res('LWWWWLDLWLDLLWWL'); is(!card(q, 'streak', 10, 0, 0), 'no run, no card'); q = mk(); log = res('WWWWW'); is(!card(q, 'streak', 10, 0, 0), 'a best of five matches is no record');
q = mk(); log = res('LWWWWWLLLLLLLWWW'); is(!card(q, 'streak', 10, 0, 0), 'far from the best: no card');

q = mk(); for (let i = 0; i < 5; i++) past.push(rec(i, [[70, 1], [30, 1]], { hMen: names.map(name => ({ name })).concat([{ name: 'S', on: 58 + i }]) })); c = card(q, 'subclock', 55, 0, 0); is(c && c.main === '첫 교체는 보통 60분' && /5골/.test(c.sub), '교체 시계: ' + JSON.stringify(c)); q.m.hMen.push({ name: 'S', on: 50 }); is(!card(q, 'subclock', 55, 0, 0), 'not once we have changed someone');
q = mk(); q.d.squad[6].age = 19; q.d.squad[6].minutes = 1812; c = card(q, 'kid', 58, 0, 0); is(c && c.main === 'Fry 이번 시즌 1,812분' && c.sub === '오늘 58분', '유망주: ' + JSON.stringify(c)); q.m.hMen[6].off = 40; is(!card(q, 'kid', 58, 0, 0), 'not when he is off');

q = mk(); Object.assign(q.m.hMen[6], { keyPasses: 2, passes: 25, passesOk: 22, rating: 7.1 }); up.tail = { at: 5, w: ['Fry', '35'] }; c = card(q, 'scene', 30, 0, 0); is(c && c.main === 'Fry 키패스 2' && c.pic.x.some(x => x.v === '88%'), '방금 그 선수: ' + JSON.stringify(c)); is(tell(q, 'scene', 30, 0, 0), 'the 비서 takes it up'); ago = 5; is(!card(q, 'scene', 35, 0, 0) && !tell(q, 'scene', 35, 0, 0), 'three minutes, then it is over'); ago = 0; up.tail.w = ['Else']; is(!card(q, 'scene', 30, 0, 0), 'a name we do not know'); up = {}; for (const k of ['over', 'sprint', 'dribble', 'open', 'ghost']) { up = { [k]: { at: 9, w: ['Fry'] } }; is(tell(q, 'scene', 30, 0, 0), k); }

q = mk(); T.advised(q.d, q.m, true, { id: 'flankL', title: '왼쪽이 조용함' }, 40); is(JSON.stringify(want) === '[["more","L"]]', '조언한 쪽을 그래픽에 알림'); pts(q.m.date, [[0, 0, 0], [30, 2, 1], [40, 3, 2], [50, 7, 2], [51, 7, 2]]); c = card(q, 'advice', 51, 0, 0); is(c && c.main === '우리 슈팅 1개에서 4개로' && /왼쪽이 조용함/.test(c.sub) && c.more.tw.length === 2, '조언한 뒤: ' + JSON.stringify(c)); is(!card(q, 'advice', 45, 0, 0) && !card(q, 'advice', 58, 0, 0), 'ten minutes after, for five');
q = mk(); T.advised(q.d, q.m, true, { id: 'tired:Fry', title: '체력 교체' }, 40); pts(q.m.date, [[0, 0, 0], [30, 2, 1], [40, 3, 2], [50, 7, 2]]); is(!card(q, 'advice', 51, 0, 0), 'a change of men is told elsewhere');

const top = [{ title: '득점', rows: [{ name: 'Other', team: '남', value: 20 }, { name: 'Foe Man8', team: '상대', value: 12 }] }];
q = mk(); q.d.stats.league = top; Object.assign(q.m.aMen[8], { shots: 1, rating: 6.4 }); c = card(q, 'theme', 14, 0, 0); is(c && c.main === '상대 9번 슈팅 1' && c.pic.x[0].v === '6.4', '오늘의 주제: ' + JSON.stringify(c)); is(want.some(w => w[0] === 'foe' && w[1] === 9) && want.length === 1, 'the graphic is told once'); is(tell(q, 'theme', 5, 0, 0) && !tell(q, 'theme', 30, 0, 0), 'the 비서 at the start only');
is(T.after(q.d, q.m, true, 1, 0).good === '상대 9번을 끝까지 막았어요', 'and after the whistle'); q.m.aMen[8].goals = 1; is(/1골을 내줬어요/.test(T.after(q.d, q.m, true, 1, 1).bad), 'also when he scored');
q = mk(); past = [rec(1, [[10, 0, 'Foe Man4']], { away: '상대' })]; is(/지난번에 우리한테/.test(tell(q, 'theme', 5, 0, 0).say[0]), 'one who scored against us'); q = mk(); is(!tell(q, 'theme', 5, 0, 0) && !want.length, 'nobody known: no theme'); q = mk(); q.d.stats.league = top; q.m.aMen.length = 9; is(!tell(q, 'theme', 5, 0, 0), 'waits for their eleven');

q = mk(); q.d.squad[9].goals = 9; cards(q, 12, 0, 0); is(JSON.stringify(want) === '[["mark","시즌 10호","Che Adams"]]', '예고: ' + JSON.stringify(want)); is(!tell(q, 'mark', 30, 0, 0), 'not before the goal'); q.m.hMen[9].goals = 1; is(/열 골/.test(tell(q, 'mark', 30, 1, 0).say[0]) && /쉬게/.test(tell(q, 'mark', 75, 1, 0).say[0]), '달성'); q = mk(); q.d.squad[9].goals = 9; q.m.hMen[9].goals = 1; cards(q, 12, 1, 0); is(!want.length, 'opened after his goal: today may be in the count already');

q = mk(); q.m.hMen[6].aerialOk = 5; is(/코너킥/.test(T.lose(q.m, true, q.m.hMen[6])), '빼면 잃는 것'); q.m.hMen[2].aerialOk = 5; is(T.lose(q.m, true, q.m.hMen[6]) === '', 'another one does the same');
q = mk(); pts(q.m.date, [[0, 0, 0], [20, 1, 1], [30, 2, 4]]); is(/세 번 내줬고, 우리는 한 번/.test(tell(q, 'catch', 30, 0, 0, 8).say[0]), '지난 10분'); is(!tell(q, 'catch', 30, 0, 0, 3), 'only after a silence'); pts(q.m.date, [[0, 0, 0], [60, 1, 1], [70, 5, 1]]); is(/네 번 찼고/.test(tell(q, 'catch2', 70, 0, 0, 8).say[0]), 'ours');
q = mk(); for (let i = 0; i < 5; i++) past.push(rec(i, [[10, 1]], { hMen: names.map(name => ({ name })).concat([{ name: 'S', on: 55 }]) })); is(/앞설 때 늘 60분 전/.test(tell(q, 'habit', 55, 1, 0).say[0]) && !tell(q, 'habit', 55, 0, 0), '감독님 버릇'); q = mk(); for (let i = 0; i < 5; i++) past.push(rec(i, [[10, 0]], { hMen: names.map(name => ({ name })).concat([{ name: 'S', on: 74 }]) })); is(/70분이 넘어서/.test(tell(q, 'habit', 62, 0, 1).say[0]), 'late ones');
for (const [ps, us, ts] of [['LW', 0, 0], ['ST', 0, 0], ['CB', 0, 1], ['RB', 0, 0]]) { q = mk(); q.m.aMen.push({ name: 'New Man', on: 60, ps }); is(tell(q, 'foesub', 62, us, ts), ps); is(!tell(q, 'foesub', 66, us, ts), ps + ' is old news'); if (ps === 'LW') { is(/우리 오른쪽/.test(tell(q, 'foesub', 62, 0, 0).say[0]) && !/빠른/.test(tell(q, 'foesub', 62, 0, 0).say[0]), 'his left is our right; his speed is not guessed'); q.d.scouted = [{ name: 'New Man', club: '상대', attrs: { Pace: 17 } }]; is(/빠른/.test(tell(q, 'foesub', 62, 0, 0).say[0]), 'speed of a man we scouted'); } }
q = mk(); q.m.aMen.push({ name: 'New Man', on: 60 }); is(!tell(q, 'foesub', 62, 0, 0), 'no place known: not a word');
q = mk(); past = [rec(1, [[85, 0]])]; YG.state.mcS.live = { id: q.m.date, pts: [], ev: [{ k: 'goal', t: 88, home: false }] }; is(/막판에 또/.test(T.after(q.d, q.m, true, 0, 1).next), '숙제'); past = []; T._reset(); is(!T.after(q.d, q.m, true, 0, 1), 'nothing to say after a plain match');
const lines = Object.values(all).flatMap(s => [...s]).map(s => s.split(' | ')[1]); lines.forEach(s => { is(s.length <= 62, 'two rows at most: ' + s.length + ' ' + s); is(!/undefined|NaN|\(|%|—|→/.test(s), 'plain words: ' + s); is((s.match(/\d+/g) || []).length <= 1, 'one figure at most: ' + s); is(!/리그|순위|승점/.test(s), 'no league talk: ' + s); });
if (process.env.ALL) for (const k in all) console.log(k + '\n  ' + [...all[k]].join('\n  '));
console.log((bad ? 'FAIL' : 'PASS') + ' relay ' + n + ' (' + lines.length + ' lines)'); process.exit(bad ? 1 : 0);
