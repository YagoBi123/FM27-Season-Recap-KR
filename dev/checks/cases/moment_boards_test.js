// wall-sheet-v1: the words of the sheet and the line in the dressing room. usage: node moment_boards_test.js [live dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const L = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), window = {};
new Function('window', 'localStorage', fs.readFileSync(L + '/mod-moment.js', 'utf8'))(window, { getItem: () => null, setItem() { } });
const T = window.YG.mods.moment._t, clean = s => String(s || '').trim(); let n = 0;
const is = (name, got, want) => { assert.deepStrictEqual(got, want, name); n++; };
const talk = (men, skip) => T.talk(men, clean, skip);

const A = { name: 'Tomoki Iwata', rating: 8.4, goals: 1, keyPasses: 3 }, B = { name: 'Jay Stansfield', rating: 6.2, shots: 5 }, C = { name: 'Ethan Laird', rating: 6.9, cond: 52.4 };
is('praise and encouragement, two at most', talk([A, B, C]), [['칭찬', 'Iwata', '1골 · 키패스 3', '8.4'], ['격려', 'Stansfield', '슈팅 5개, 골 없음', '6.2']]);
is('the man on the sheet is not said again', talk([A, B, C], A).map(r => r[1]), ['Stansfield']);
is('nobody tried in vain: the tired man', talk([A, C]), [['칭찬', 'Iwata', '1골 · 키패스 3', '8.4'], ['걱정', 'Laird', '많이 지쳤어요', '52%']]);
is('second best without figures', [talk([A, { name: 'C Woolley', rating: 8.2 }], A)[0], talk([{ name: 'D Low', rating: 7.1 }, { name: 'C Woolley', rating: 8.2 }, { name: 'B', rating: 7 }], { name: 'x', rating: 7.5 })[0]].map(r => r[2]), ['팀에서 가장 높은 평점', '팀에서 가장 높은 평점']);
is('a red card comes before any mark', talk([{ name: 'A Kim', rating: 7.2 }, { name: 'B Lee', rating: 5.1, red: 1 }, { name: 'C Park', rating: 6.1, cond: 40 }]).map(r => r[0] + r[1]), ['칭찬Kim', '걱정Lee']);
is('sent off with the best mark: no praise', talk([{ name: 'A Kim', rating: 7.9, red: 1 }, { name: 'B Lee', rating: 7.1 }]).map(r => r[0] + r[1]), ['걱정Kim']);
is('nobody twice', new Set(talk([{ name: 'A Kim', rating: 6.2, cond: 50, shots: 4 }]).map(r => r[1])).size, 1);
is('an ordinary side has nobody to talk to', talk([{ name: 'A Kim', rating: 6.8, cond: 80 }, { name: 'B Lee', rating: 6.6 }]), []);
is('a man taken off has rested', talk([{ name: 'A Kim', rating: 6.8, cond: 50, off: 60 }]), []);
is('no figures, no line', talk([{ name: 'A Kim' }, null]), []);

const man = (men, potm, late, lost) => (T.man(men, potm, late, lost, clean) || {}).words;
is('FM\'s man, ours', man([A, B], 'Tomoki Iwata'), ['오늘의 선수', 'Iwata', '8.4', '1골 · 키패스 3']);
is('FM\'s man is theirs: our best mark', man([B, C], 'Away Man').slice(0, 3), ['우리 팀 최고 평점', 'Laird', '6.9']);
is('after a defeat', man([B, C], '', 0, true)[0], '그래도 잘한 선수');
is('his mark only from the match', man([{ name: 'A Kim' }], 'A Kim', 8.1).slice(1, 3), ['Kim', '8.1']);
is('no marks, no man', man([{ name: 'A Kim' }, null], ''), undefined);

const w = o => T.word(Object.assign({ us: 1, them: 1 }, o));
is('what it was', [w({ us: 2, them: 0 }), w({ us: 2 }), w({ us: 3, them: 2, low: [0, 2] }), w({}), w({ us: 0, them: 2 })], ['무실점 승리', '승리', '역전승', '무승부', '패배']);
is('a cup', [w({ pen: 'W' }), w({ pen: 'L' }), w({ us: 0, thru: true }), w({ won: 'cup', pen: 'W' }), w({ won: 'up' })], ['승부차기 승리', '승부차기 패배', '다음 라운드 진출', '우승 확정', '승격 확정']);
console.log('ALL PASS ' + n);
