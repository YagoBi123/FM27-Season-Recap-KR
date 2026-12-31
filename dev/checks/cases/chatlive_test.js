// chat-live-v1 · chat-join-v1: the talk (mod-fclive.js) and what waits for the manager (mod-fcjoin.js), without a browser
// usage: node chatlive_test.js <live dir>
const fs = require('fs'), path = require('path'), LIVE = process.argv[2]; if (!LIVE) { console.log('usage: node chatlive_test.js <live dir>'); process.exit(2); }
let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const data = { squad: ['Wood', 'Brown', 'Kemp', 'Happe', 'James'].map((n, i) => ({ name: 'A ' + n, goals: 12 - i * 2, assists: i * 2 })), recent: [1, 2, 3, 4, 5].map(i => ({ opp: '밀월', date: '2027-10-0' + i, gf: i % 3, ga: 1 })), liveMatch: { match: {} } };
const win = { YG: { mods: {}, state: { data }, jos: (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 44032) % 28 > 0 ? a : b), loadJson: (k, d) => { try { return store[k] ? JSON.parse(store[k]) : d; } catch (e) { return d; } }, saveJson: (k, v) => { store[k] = JSON.stringify(v); }, careerKey: k => k, diag() { }, loadMod() { } } };
global.window = win; global.document = { hidden: false, head: { appendChild() { } }, createElement: () => ({ style: {} }), documentElement: { classList: { contains: () => false } } };
for (const f of ['mod-fclive.js', 'mod-fcjoin.js', 'mod-fcemo.js', 'mod-fcman.js']) new Function('window', fs.readFileSync(path.join(LIVE, f), 'utf8'))(win);
const Y = win.YG, L = Y.fcLive, J = Y.fcJoin, T = L._T, flat = o => Array.isArray(o) ? o : [].concat(...Object.values(o));
const V = { g: 'Wood', o: '밀월', k: 'Brown', gk: 'Hughes', ps: '4-3', n: 100, x: 'Kemp', agg: '3-2', sc: '2-1', n0: '레이턴원정길' };
// the words
const KICK = /^(p[A-Z]|k[A-Z0-9])/, talks = Object.keys(T).filter(k => !KICK.test(k)).map(k => flat(T[k])).flat(), kicks = Object.keys(T).filter(k => KICK.test(k)).map(k => T[k]).flat(), short = flat(L._S).concat(flat(L._Q));
const said = talks.map(t => L._steps(t).map(s => L._fill(s[1], V))).flat(), every = said.concat(kicks.concat(short).map(t => L._fill(t, V)));
ok('W1', every.every(t => t && !/[{}|]/.test(t)), '빈칸이 남은 말 없음 (' + every.length + '개)'); ok('W2', said.every(t => t.length <= 27) && short.every(t => L._fill(t, V).length <= 12), '모두 한 줄, 외침은 짧음');
const bad = every.filter(t => /병신|죽어|꺼져|새끼|자르|나가라|교체해|전술 바꿔|바꿔라|씨발|ㅅㅂ|느그|→|—/.test(t)); ok('W3', !bad.length, '욕, 탓, 지시 없음 ' + bad.slice(0, 3)); ok('W4', L._fill('{g} 골', {}) === '', '모르는 사실이 들어가는 말은 안 함');
ok('W5', talks.every(t => L._steps(t).length >= 2 && L._steps(t).some(s => s[0] === 0)), '이야기는 두 줄 이상');
// a room to try things in
let out = []; const who = i => ({ nick: '팬' + i, per: 'jjin' }); let wn = 0;
const A = { say: (w, t, ms, re) => out.push({ w: w.nick, t, ms }), sh: (w, t, ms) => out.push({ w: w.nick, t, ms, sh: 1 }), sys: t => out.push({ sys: 1, t }), pick: () => who(wn++ % 30), byNick: n => ({ nick: n, per: 'jjin' }), fresh: l => l[Math.floor(Math.random() * l.length)], now: () => [], phase: () => 'live', os: () => '밀월', me: t => out.push({ me: 1, t }), wave: t => out.push({ wave: 1, t }), ai: (q, f) => f && f('') };
const room = () => ({ id: 'd|h|a' + Math.random(), prev: {}, snap: { us: 1, ts: 0, min: 30, scoreOK: true, scorerOK: true, g: "O&#39;Neill", men: [], mh: true }, q: [], msgs: [], seen: {}, roster: [], total: 100 });
let C = room(), sh = 0, esc = 0; for (let i = 0; i < 300; i++) { const t = L.shout('goal', 'crowd', 0, C, {}, A); if (t) sh++; if (/&#39;/.test(t)) esc++; } ok('S1', sh === 300 && !esc, '골 첫 말은 늘 외침, 이름 기호 그대로');
C.snap.us = 1; ok('S2', !Array.from({ length: 300 }, () => L.shout('goal', 'crowd', 0, C, {}, A)).some(t => /역전|동점|원점/.test(t)), '첫 골에 동점, 역전이라고 안 함');
C = room(); C.snap.us = 0; C.snap.ts = 1; L.conc(C, A); ok('S3', !Array.from({ length: 200 }, () => L.quiet('idleL', 'crowd', C, A)).some(Boolean), '실점 뒤 45초는 잡담 없음'); out = [];
// the shoot-out, kick by kick
const done = (u, t, a, b) => (a >= 5 && b >= 5 ? a === b && u !== t : u > t + Math.max(0, 5 - b) || t > u + Math.max(0, 5 - a)), K = (o) => { out = []; for (let i = 0; i < 25; i++) L.kick(room(), A, Object.assign({ k: 'Brown', gk: 'Hughes', saves: 0, first: 'U' }, o), done); return out.map(x => x.t); };
const has = (l, k) => l.some(t => T[k].map(x => L._fill(x, { k: 'Brown', gk: 'Hughes', ps: '' }) || x).indexOf(t) >= 0);
ok('K1', has(K({ mine: false, hit: false, save: true, u: 4, t: 2, a: 4, b: 4 }), 'pWin') === false && K({ mine: false, hit: false, save: true, u: 4, t: 2, a: 4, b: 4 }).length === 0, '이미 끝난 승부차기에는 다음 킥 말 없음');
ok('K2', has(K({ mine: false, hit: true, u: 4, t: 4, a: 4, b: 4 }), 'pWin') === false, '4-4에서 우리 차례는 "넣으면 끝"이 아님'); ok('K3', has(K({ mine: false, hit: false, u: 3, t: 2, a: 4, b: 4 }), 'pStop') === false && has(K({ mine: true, hit: true, u: 4, t: 3, a: 5, b: 4 }), 'pStop'), '막으면 이기는 킥에만 "막으면 이긴다"');
ok('K4', has(K({ mine: false, hit: true, u: 3, t: 4, a: 4, b: 5, first: 'T' }), 'pNeed'), '못 넣으면 지는 킥에 "꼭 넣어야"'); ok('K5', K({ mine: true, hit: false, u: 0, t: 0, a: 1, b: 0 }).every(t => !/넣었다|좋아|성공/.test(t)), '못 넣은 킥에 넣었다는 말 없음');
ok('K6', K({ mine: false, hit: false, save: false, u: 1, t: 0, a: 1, b: 1 }).every(t => !/막았/.test(t)), '빗나간 킥은 막았다고 안 함');
// a goal taken back
C = room(); out = []; L.cancel(C, A, true, 0, 0, 'Wood'); ok('C1', out.length >= 6 && !out.some(x => /골!!|와아/.test(x.t)), '우리 골 취소: 짧은 탄식 뒤 이야기'); 
// emoticons
C = room(); let em = 0, near = 0, lastAt = -99; const now0 = Date.now; let clk = now0(); Date.now = () => clk; for (let i = 0; i < 4000; i++) { C.total = i; clk += 1500; if (L.emo(C, 'goal', 'ㅋㅋㅋ', who(1)) || L.emo(C, 'conc', 'ㅠㅠ', who(2))) { em++; if (i - lastAt < 26) near++; lastAt = i; } } Date.now = now0; ok('E1', em === 8 && !near, '이모티콘은 한 경기 여덟 번까지, 한 화면에 하나 (' + em + ')');
const FE = Y.fcEmo, KS = FE.keys, inFam = [].concat(...Object.values(FE.fam)), inMood = new Set([].concat(...Object.values(L._E)));
ok('E2', KS.length === 16 && KS.every(k => inFam.indexOf(k) >= 0 && inMood.has(k)) && [...inMood].every(k => KS.indexOf(k) >= 0), '열여섯 개 모두 쓸 자리가 있고, 없는 그림은 안 부름');
ok('E3', KS.every(k => { const s = FE.svg(k, '#112233'); return !/NaN|undefined|var\(/.test(s) && (s.match(/<svg /g) || []).length === 5 && s.indexOf('<text') < 0; }), '그림마다 네 장, 빈 숫자 없음');
ok('E4', (() => { let bad = 0; const D0 = Date.now; let t = D0(); Date.now = () => t; for (let n = 0; n < 400; n++) { const c = room(); t += 1e6; c.total = 500; const k = L.emo(c, 'conc', '아...', who(n)), g = L.emo(room(), 'goal', '골!!', who(n)); if (/goal|gaja|love|pang|jam|kkk|run/.test(k) || /hing|ohno|melt|nap/.test(g)) bad++; } Date.now = D0; return !bad; })(), '실점에 웃는 그림, 골에 우는 그림 없음');
// our own players as emoticons (chat-man-v1)
{ const FM = Y.fcMan, R0 = Math.random, one = (snap, sit, w, prep) => { const c = room(); Object.assign(c.snap, snap); c.total = 500; const D = L._day(c); if (prep) prep(D); Math.random = () => 0.4; const k = L.emo(c, sit, '와', who(3), w); Math.random = R0; return k; };
  data.squad[0].number = 9; data.squad.push({ name: 'A Hughes', number: 1, pos: 'GK' }); const now = { at: Date.now() };
  ok('M1', FM.poses.length === 8 && FM.poses.every(p => FM._HS.every(h => [0, 1].every(g => { const t = FM.svg(['p', p, g ? 'x' : 23, h, 2, 3, g, g].join('_'), '#112233'); return t && !/NaN|undefined|<text/.test(t) && (t.match(/<svg /g) || []).length === 5; }))), '여덟 동작, 일곱 머리 모두 그려짐');
  ok('M2', FM.svg('p_goal_9_nohair_2_3_0_0', '#112233') === '' && FM.svg('p_none_9_short_2_3_0_0', '#112233') === '', '모르는 이름은 안 그림');
  ok('M3', /^p_goal_9_/.test(one({ t3Scorer: 'A Wood' }, 'goal', {})) && !/^p_/.test(one({ scorerOK: false, t3Scorer: false }, 'goal', {})), '골 넣은 선수를 알 때만 그 선수');
  ok('M4', /^p_save_1_.*_1$/.test(one({}, 'bigT', {}, D => { D.save = { n: 'A Hughes', at: now.at }; })) && !/^p_/.test(one({}, 'bigT', {})), '선방 기록이 있을 때만 골키퍼 그림, 장갑');
  ok('M5', !/^p_/.test(one({}, 'conc', {})) && !/^p_/.test(one({}, 'redU', {})) && !/^p_/.test(one({}, 'ftL', {})), '실점, 퇴장, 진 경기에는 우리 선수 그림 없음');
  ok('M6', /^p_bye_x_/.test(one({}, '', { n: 'B Gone', k: 'miss', x: 1 })) && one({}, '', { n: 'B Gone', k: 'glad' }) === '', '떠난 선수는 번호 없이 인사');
  ok('M7', !/^p_/.test(one({ t3Scorer: 'A Wood' }, 'goal', null)), '끄면 안 나옴');
  { const c = room(), D = L._day(c), m = (n, sh, sv, g) => ({ name: n, shots: sh, saves: sv, goals: g || 0 }), t = L._watch; c.snap.men = [m('A Wood', 1, 0), m('A Brown', 0, 0)]; t(c, D); c.snap.men = [m('A Wood', 2, 0), m('A Brown', 0, 0)]; t(c, D); const a = D.shot && D.shot.n; c.snap.men = [m('A Wood', 3, 0), m('A Brown', 1, 0)]; t(c, D); const b = D.shot; c.snap.men = [m('A Wood', 4, 0, 1), m('A Brown', 1, 0)]; t(c, D); ok('M8', a === 'A Wood' && b === null && D.shot === null, '슛한 선수가 한 명일 때만 앎, 골이면 아쉬운 그림 없음'); }
  data.squad.pop(); }
// the quiz: the right answer is the record's
const Q = J._quiz(room()); ok('Q1', Q.length >= 3 && Q.every(q => q[3].length === 2 && q[3].indexOf(q[2]) < 0 && q[3][0] !== q[3][1]) && Q.filter(q => q[0] === 'sg')[0][2] === 'Wood', '퀴즈 ' + Q.length + '문제, 답은 기록 그대로이고 보기 셋이 다 다름');
ok('Q2', Q.filter(q => q[0] === 'w5')[0][2] === data.recent.filter(g => g.gf > g.ga).length + '번', '최근 다섯 경기 승수');
data.squad[1].goals = 12; ok('Q3', !J._quiz(room()).some(q => q[0] === 'sg'), '공동 1위면 그 문제는 안 냄');
console.log(all ? 'OK chatlive' : 'FAIL chatlive'); process.exit(all ? 0 : 1);
