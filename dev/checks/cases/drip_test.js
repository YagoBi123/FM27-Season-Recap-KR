// drip-v1 (jacob 12-12 "채팅 나오는거 더 넣어바 재미있는거나 개소리도 · 펨코나 디시 더 학습해서 드립도"): new fan lines are gated by the moment
// usage: node drip_test.js <live dir>
const fs = require('fs'), path = require('path'), vm = require('vm');
const LIVE = process.argv[2]; const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
const win = { YG: {} }; vm.runInNewContext(fs.readFileSync(path.join(LIVE, 'mod-fclines.js'), 'utf8'), { window: win });
const F = win.YG.fcLines, D = F._dst; let id = 0;
const C = (snap) => ({ id: ++id, snap: Object.assign({ min: 20, us: 0, ts: 0, sh: 3, osh: 2, poss: 50, mh: true, men: [] }, snap), ctx: { os: '레이턴 오리엔트' } });
const has = (a, list) => list.some(t => a.indexOf(t) >= 0);
let a = F.pool('jjin', 'idle0', C({ min: 20, sh: 0 })); ok('S1', !has(a, D.sh0), '슈팅 0개 대사는 30분 전엔 안 나옴');
a = F.pool('jjin', 'idleD', C({ min: 35, sh: 0 })); ok('S2', has(a, D.sh0), '30분 넘고 슈팅 0개면 나옴');
a = F.pool('jjin', 'idleD', C({ min: 65, sh: 4 })); ok('S3', has(a, D.nil60) && !has(a, D.lead2), '0-0 60분 넘으면 졸전 대사, 리드 대사 없음');
a = F.pool('jjin', 'idleW', C({ min: 50, us: 2, ts: 0 })); ok('S4', has(a, D.lead2) && !has(a, D.cs70), '2골 차 대사 · 무실점 대사는 70분부터');
a = F.pool('jjin', 'idleW', C({ min: 75, us: 1, ts: 0 })); ok('S5', has(a, D.cs70), '70분 넘게 무실점 리드면 철벽 대사');
a = F.pool('jjin', 'idleL', C({ min: 75, us: 0, ts: 1 })); ok('S6', !has(a, D.cs70.concat(D.lead2, D.possD)), '지고 있으면 리드·점유율 대사 없음');
a = F.pool('jjin', 'late', C({ min: 85, us: 1, ts: 1 })); const b = F.pool('jjin', 'late', C({ min: 91, us: 1, ts: 1 }));
ok('S7', !has(a, D.stop) && has(b, D.stop), '추가시간 대사는 90분 넘어서만');
a = F.pool('jjin', 'conc', C({ min: 60, us: 1, ts: 1 })); const c2 = F.pool('jjin', 'conc', C({ min: 60, us: 0, ts: 1 }));
ok('S8', has(a, F._fan.concD) && !has(c2, F._fan.concD), '동점 허용 대사는 동점일 때만');
a = F.pool('live', 'idle', C({})); ok('S9', !a.some(t => /엄마가 밥|치킨 시켰는데/.test(t)), '집에서 보는 아무말은 찐팬·시청자만');
a = F.pool('jjin', 'idle', C({})); ok('S10', a.some(t => /치킨 시켰는데/.test(t)) && !a.some(t => t.charAt(0) === '~'), '찐팬은 아무말도 함 · ~ 표시 없음');
a = F.pool('jjin', 'idleW', C({ min: 40, us: 1, ts: 0, sh: 0, osh: 0, poss: null })); ok('S13', !has(a, D.sh0), '이기고 있거나 숫자가 없으면 슈팅 0개 대사 없음');
['idleL', 'goal', 'conc', 'ftL'].forEach(k => { const p = F.pool('jjin', k, C({ min: 70, us: 1, ts: 3 })); ok('S14' + k, !p.some(t => /ㅋㅋ/.test(t)), '지고 있을 때 ' + k + ' 합친 풀에 ㅋㅋ 없음'); });
a = F.pool('jjin', 'idleL', C({ min: 70, us: 0, ts: 3 })); ok('S15', !a.some(t => /레전드 된다|평점 미리 9점|귀엽냐/.test(t)), '지고 있을 때 들뜬 말 없음');
ok('S16', !Object.values(F._fan).some(L => L.some(t => /브래드퍼드/.test(t))), '구단 이름은 {c}로');
const all = [].concat(...Object.values(F._fan), ...Object.values(D)).join('\n');
ok('S11', !/ㅅㅂ|ㅈㄴ|시발|씨발|병신|ㅄ|토토|배팅|베팅|도박|꺼져|죽어|감독 경질|팔아라/.test(all), '욕설·도박·비난 단어 없음');
ok('S12', ['ftL', 'conc', 'idleL'].every(k => !F._fan[k].some(t => /ㅋㅋ/.test(t))), '지는 상황 대사에 ㅋㅋ 없음');
rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2])); const bad = rows.filter(r => !r[1]).length; console.log(bad ? 'FAIL ' + bad : 'OK ' + rows.length); process.exit(bad ? 1 : 0);
