// moment-boards-v1: the words of the small boards in the dressing room. usage: node moment_boards_test.js [live dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const L = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), window = {};
new Function('window', 'localStorage', fs.readFileSync(L + '/mod-moment.js', 'utf8'))(window, { getItem: () => null, setItem() { } });
const T = window.YG.mods.moment._t, clean = s => String(s || '').trim(); let n = 0;
const is = (name, got, want) => { assert.deepStrictEqual(got, want, name); n++; };
const talk = men => T.talk(men, clean);

is('praise, encouragement, worry', talk([{ name: 'Tomoki Iwata', rating: 8.4, goals: 1, keyPasses: 3 }, { name: 'Jay Stansfield', rating: 6.2, shots: 5 }, { name: 'Ethan Laird', rating: 6.9, cond: 52.4 }]),
  [['칭찬', 'Iwata', '1골 · 키패스 3', '8.4'], ['격려', 'Stansfield', '슈팅 5개, 골 없음', '6.2'], ['걱정', 'Laird', '많이 지쳤어요', '52%']]);
is('a red card is the worry, not his mark', talk([{ name: 'A Kim', rating: 7.2 }, { name: 'B Lee', rating: 5.1, red: 1 }, { name: 'C Park', rating: 6.1, cond: 40 }]).map(r => r[0] + r[1]), ['칭찬Kim', '격려Park', '걱정Lee']);
is('nobody twice', new Set(talk([{ name: 'A Kim', rating: 6.2, cond: 50, shots: 4 }]).map(r => r[1])).size, 1);
is('an ordinary side has nobody to talk to', talk([{ name: 'A Kim', rating: 6.8, cond: 80 }, { name: 'B Lee', rating: 6.6 }]), []);
is('a man taken off has rested', talk([{ name: 'A Kim', rating: 6.8, cond: 50, off: 60 }]), []);
is('no figures, no board', talk([{ name: 'A Kim' }, null]), []);

const rec = o => T.records(Object.assign({ men: [], was: {}, log: [], us: 1, them: 1 }, o), clean), g = (res, gf, ga) => ({ res, gf, ga });
is('tenth goal of the season', rec({ men: [{ name: 'T Iwata', goals: 1 }], was: { 'T Iwata': { g: 9, a: 0, n: 20 } } }), [['10', 'Iwata 시즌 10호 골']]);
is('a brace that jumps over ten', rec({ men: [{ name: 'T Iwata', goals: 2 }], was: { 'T Iwata': { g: 9, a: 0, n: 20 } } }), [['11', 'Iwata 시즌 11호 골']]);
is('not known before the match: unsaid', rec({ men: [{ name: 'T Iwata', goals: 1 }] }), []);
is('runs', rec({ us: 1, them: 0, log: [g('L', 0, 1), g('W', 2, 0), g('W', 1, 0)] }), [['3', '경기 연속 무실점'], ['3', '연승']]);
is('a run of wins ends with a draw', rec({ us: 1, them: 1, log: [g('W', 2, 0), g('W', 2, 0), g('W', 2, 0)] }), []);
is('out on penalties is no unbeaten run', rec({ us: 1, them: 1, lose: true, log: [1, 2, 3, 4, 5].map(() => g('D', 1, 1)) }), []);
is('two at most', rec({ us: 4, them: 0, men: [{ name: 'T Iwata', goals: 3 }], was: { 'T Iwata': { g: 8, a: 0, n: 9 } }, log: [g('W', 1, 0), g('W', 1, 0)] }).length, 2);

const G = (who, at, ours = true, more) => Object.assign({ who, at, ours }, more), front = o => T.front(Object.assign({ club: '버밍엄', opp: 'QPR', goals: [] }, o), clean);
is('one goal', front({ us: 1, them: 0, goals: [G('T Iwata', 43)] }), ['Iwata 한 방', '버밍엄 웃었다', '43분 결승골을 끝까지 지켜 QPR을 1 대 0으로 꺾었다']);
is('late', front({ us: 2, them: 1, goals: [G('A', 10), G('B', 20, false), G('T Iwata', 93, true, { tx: '90+3' })] }).slice(0, 2), ['Iwata 극장골', '버밍엄 웃었다']);
is('own goal names nobody', front({ us: 1, them: 0, goals: [G('X', 9, true, { own: true })] })[1], 'QPR전 승리');
is('a goal is missing from the list: nobody is named', front({ us: 2, them: 1, goals: [G('A', 10), G('B', 70)] })[0], '버밍엄');
is('hat-trick', front({ us: 3, them: 0, goals: [G('T Iwata', 1), G('T Iwata', 2), G('T Iwata', 3)] }).slice(0, 2), ['Iwata', '3골 폭발']);
is('comeback', front({ us: 3, them: 2, low: [0, 2] })[1], '뒤집고 웃었다');
is('draws', [front({ us: 0, them: 0 })[1], front({ us: 2, them: 2 })[2]], ['끝내 안 열린 골문', 'QPR과 2 대 2로 비겼다']);
is('defeats', [front({ us: 0, them: 1 })[1], front({ us: 0, them: 4 })[1]], ['고개 숙였다', '무너졌다']);
is('penalties', [front({ us: 1, them: 1, pen: 'W' })[1], front({ us: 1, them: 1, pen: 'L' })[1]], ['승부차기 끝에 웃었다', '승부차기에서 울었다']);
is('the day of a title', front({ us: 3, them: 0, won: '프리미어 리그', goals: [G('A', 1), G('A', 2), G('A', 3)] }), ['버밍엄', '프리미어 리그 우승', 'QPR을 3 대 0으로 꺾고 우승을 확정했다']);
is('settled without a win', [front({ us: 1, them: 1, won: '프리미어리그', up: true })[2], front({ us: 0, them: 1, won: '라리가' })[2]], ['QPR전 무승부로 승격을 확정했다', 'QPR전에서 졌지만 우승을 확정했다']);
console.log('ALL PASS ' + n);
