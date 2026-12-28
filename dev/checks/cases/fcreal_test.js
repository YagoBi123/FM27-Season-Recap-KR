// chat-real-v1: the book of mod-fcreal.js and the records behind it (no browser)
// usage: node fcreal_test.js <live dir>
const fs = require('fs'), path = require('path'), LIVE = process.argv[2];
const store = {}; global.localStorage = { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; } };
global.window = { YG: { state: { data: {} } } }; eval(fs.readFileSync(path.join(LIVE, 'mod-fcreal.js'), 'utf8'));
const R = window.YG.fcReal; let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
const T = R._book, ids = {}, long = [], bad = [], tok = {}; let threads = 0, lines = 0;
const KNOWN = { p: 1, o: 1, sc: 1, th: 1, b: 1, clk: 1, clk2: 1, n: 1, c: 1, no: 1, w: 1, ha: 1, tight: 1, ha2: 1 };
Object.keys(T).forEach(k => T[k].forEach(t => { threads++; if (ids[t[0]]) bad.push('dup ' + t[0]); ids[t[0]] = 1; const n = Math.max(...t[1].map(s => s[0])) + 1;
  t[1].forEach(s => { lines++; const tx = s[1].replace(/\{\w+\}/g, 'Ugalde'); if (tx.length > 27) long.push(t[0] + ':' + s[1]); (s[1].match(/\{(\w+)\}/g) || []).forEach(m => { if (!KNOWN[m.slice(1, -1)]) tok[m] = 1; });
    if (s[2] != null && (s[2] >= n || s[2] === s[0] )) bad.push('reply ' + t[0]); if (/감독(이|은|님이) (왜|좀|제발)|바꿔라|빼라|못하|못 하|한심|최악|꺼져|병신|새끼/.test(s[1])) bad.push('word ' + t[0]); }); }));
ok('B1', threads >= 75 && lines >= 220, '대화 ' + threads + '개, 줄 ' + lines + '개');
ok('B2', !long.length, '채팅 한 줄에 들어가는 길이 ' + long.slice(0, 3).join(' / '));
ok('B3', !bad.length && !Object.keys(tok).length, '아이디 겹침·답글 대상·금지 표현·모르는 칸 없음 ' + bad.concat(Object.keys(tok)).slice(0, 4).join(' '));
const d = { gameDate: '2028-10-28', liveMatch: { match: { home: '에버턴', away: '레이턴', date: '2028-10-28' } }, squad: [{ name: 'Noah Pike' }, { name: 'Old Man' }],
  market: { arrivals: [{ player: 'Noah Pike', club: '첼시', date: '2028-10-15' }, { player: 'Old Man', club: '번리', date: '2028-07-12' }, { player: 'Gone Away', club: '셀틱', date: '2028-10-20' }] },
  recent: [{ date: '2028-10-21', opp: '웨스트 브롬', res: 'W' }, { date: '2028-09-02', opp: '에버턴', res: 'L' }, { date: '2028-10-28', opp: '에버턴', res: 'W' }],
  next: [{ date: '2028-10-28', opp: '에버턴', home: false }, { date: '2028-10-31', opp: '브렌트퍼드', home: true }], crowd: { last: 73100, best: 74310, homeGames: 12 } };
window.YG.state.data = d; const C = { id: 'x', snap: { mh: false }, ctx: {} };
const man = R._rec.newMan(d); ok('R1', man && man.player === 'Noah Pike', '3주 안에 온, 지금 선수단에 있는 선수만 새 얼굴로 봄');
const mt = R._rec.lastMeet(d, C); ok('R2', mt && mt.res === 'L' && mt.date === '2028-09-02', '오늘 경기는 빼고 같은 상대와의 지난 결과를 읽음');
const nx = R._rec.nextGame(d, C); ok('R3', nx && nx.o === '브렌트퍼드' && nx.home && nx.in === 3, '오늘 뒤의 첫 경기와 남은 날 수');
ok('R4', R._rec.fullHome(d) && !R._rec.fullHome({ crowd: { last: 50000, best: 74310, homeGames: 12 } }) && !R._rec.lastMeet({ recent: [], liveMatch: d.liveMatch }, C) && !R._rec.newMan({ gameDate: '2028-10-28' }), '관중이 최고에 가까울 때만 꽉 찼다고 함, 기록이 없으면 말 없음');
ok('S1', R._score({ us: 0, ts: 0 }) === '아직 0-0이야' && /^2-1 이기는/.test(R._score({ us: 2, ts: 1 })) && /^0-1 지는/.test(R._score({ us: 0, ts: 1 })) && /^1-1 비기는/.test(R._score({ us: 1, ts: 1 })), '점수 물음에는 실제 점수로 답함');
const fc = fs.readFileSync(path.join(LIVE, 'mod-fanchat.js'), 'utf8'), css = fs.readFileSync(path.join(LIVE, 'app.css'), 'utf8');
ok('W1', /Y\.fcReal\.tick\(C, FC, playApi\(\)\)/.test(fc) && /Y\.fcReal\.end\(/.test(fc) && /seg\('real'/.test(fc) && /real: c\.real !== false/.test(fc), '채팅 엔진 연결과 설정 줄');
ok('W2', /chat-read-a-v1/.test(css) && /\.cc-em \{ display: none !important; \}/.test(css), '읽기 편한 줄 모양');
const app = fs.readFileSync(path.join(LIVE, 'app.js'), 'utf8');
ok('W3', /chat-read-a-v1b/.test(css) && /ovf-fs-xl/.test(css) && /' ovf-fs-' \+ z/.test(app) && /seg\('fs'/.test(fc) && /k === 'fs' \? v/.test(fc), '닉네임 색 세 계열, 글씨 크기 설정');
console.log(all ? 'OK fcreal' : 'FAIL fcreal'); process.exit(all ? 0 : 1);
