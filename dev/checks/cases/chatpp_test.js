// 채팅 위 선수 기록 (chat-pp-v1, jacob 12-22 'A 채팅 위 기록 띠' + '펼쳤을때 포지션순'): the strip's markup from a made-up match, no browser.
// usage: node chatpp_test.js <live dir>
const fs = require('fs'), path = require('path'); const LIVE = process.argv[2];
const store = {}; const el = () => ({ style: {}, appendChild() { }, set textContent(v) { } });
const win = { YG: { mods: {}, cleanName: n => n, lastName: n => n.split(' ').pop(), mcMinute: m => m.min, mcOrder: l => ({ men: l.slice().sort((a, b) => a.o - b.o) }) } };
global.window = win; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
global.document = { createElement: el, head: el(), addEventListener() { } };
new Function('window', fs.readFileSync(path.join(LIVE, 'mod-chatpp.js'), 'utf8'))(win);
const P = win.YG.mods.chatpp, txt = h => h.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');
const man = (name, ps, o, rating, cond, x) => Object.assign({ name, _ps: ps, o, rating, cond }, x || {});
const men = [man("K O'Neill", 'CM', 5, 7.2, 79), man('A Brown', 'ST', 9, 8.1, 77, { goals: 1 }), man('Y Araki', 'LB', 2, 7.8, 84), man('H Hermansen', 'GK', 0, 7.1, 92), man('김민수', 'CM', 5.1, 6.8, 66, { yellow: 1 }),
  man('S Crama', 'CB', 1, 7.3, 90), man('R Morita', 'CB', 1.1, 6.9, 91), man('설영우', 'RB', 2.1, 7.4, 88), man('J Agba', 'RM', 6, 7.6, 81), man('M <b>Adams', 'LM', 6.1, 6.4, 73), man('D Doumbia', 'CAM', 7, 6.6, 86), man('Off Man', 'ST', 9.5, 6.0, 40, { _gone: true })];
const m = { min: 63, hMen: men, aMen: [man('Them One', 'GK', 0, 6.8, 90)], hStats: { TotalPossession: 58, TotalShots: 9, ShotsOnTarget: 4, ExpectedGoals: 1.31 }, aStats: { TotalPossession: 42, TotalShots: 4, ShotsOnTarget: 1, ExpectedGoals: 0.42 } };
let all = true; const ok = (id, pass, msg) => { console.log((pass ? '✅ ' : '❌ ') + id + ' · ' + msg); all = all && pass; };
store['yagobi.fanchat'] = '{}'; ok('P1', P.on() === true, '기본은 채팅 위 (둘 다)'); store['yagobi.fanchat'] = '{"pp":false,"rec":false}'; ok('P2', P.on() === false, '둘 다 따로 빼면 채팅 위는 비움');
store['yagobi.fanchat'] = '{"pp":false}'; let q = P._html(m, {}, true); ok('P1b', /점유율/.test(q) && !/data-ovpp|class="p3"/.test(q), '선수 기록만 빼면 팀 숫자 줄만 남음');
store['yagobi.fanchat'] = '{"rec":false}'; q = P._html(m, {}, true); ok('P1c', !/점유율|pbar/.test(q) && /data-ovpp="tg"/.test(q) && /class="p3"/.test(q), '경기 기록만 빼면 선수 쪽만 남음'); store['yagobi.fanchat'] = '{}';
let h = P._html(m, {}, true); ok('P3', /58<\/u>:42/.test(h) && /9<\/u>:4/.test(h) && /1\.31<\/u>:0\.42/.test(h) && txt(h).indexOf('1위|8.1|Brown|2위|7.8|Araki|3위|7.6|Agba') >= 0 && /⚠1/.test(h), '접힘: 팀 기록 한 줄 · 오늘 1~3위 · 알림 수');
store['yagobi.chatpp'] = '{"open":true}'; h = P._html(m, {}, true);
const names = (h.match(/<span>[^<]+<\/span>/g) || []).map(s => s.replace(/<[^>]+>/g, ''));
ok('P4', names.join(',') === "Hermansen,Crama,Morita,Araki,설영우,O&#39;Neill,김민수,Agba,&lt;b&gt;Adams,Doumbia,Brown", '펼침: 포지션 순서 (골키퍼, 수비, 미드필드, 공격) · 나간 선수 없음 · 이름 기호 한 번만 ' + names.join(','));
ok('P5', /김민수 경고 · 체력 66%/.test(h) && /class="w/.test(h) && !/<b>Adams/.test(h), '경고와 체력 70% 미만 알림 줄 · 이름 속 꺾쇠는 글자로');
store['yagobi.chatpp'] = '{"open":true,"rt":true}'; h = P._html(m, {}, true); ok('P6', (h.match(/<span>[^<]+<\/span>/g) || [])[0] === '<span>Brown</span>', '평점순으로 바꾸면 1위부터');
store['yagobi.chatpp'] = '{"open":true,"them":true}'; h = P._html(m, {}, true); ok('P7', /Them One|One/.test(h) && !/Hermansen/.test(h), '상대로 바꾸기');
store['yagobi.chatpp'] = '{}'; const sq = { "K O'Neill": { goals: 7, assists: 9, rating: 7.31 }, 'A Brown': { goals: 12, assists: 9, rating: 7.1 }, 'Y Araki': { goals: 0, assists: 3, rating: 7.42 } };
const e = Object.assign({}, m, { min: 1, hStats: { TotalPossession: 100, TotalShots: 0, ExpectedGoals: 0 }, aStats: { TotalPossession: 0, TotalShots: 0, ExpectedGoals: 0 }, hMen: men.map(p => Object.assign({}, p, { rating: 6.7, goals: 0, _sq: sq[p.name] || null })) });
h = P._html(e, {}, true); ok('P8', !/100<\/u>/.test(h) && /점유율<\/small><b>–/.test(h) && /xG<\/small><b>–/.test(h) && /width:50%/.test(h) && !/1위/.test(h) && !/class="p3"|시즌/.test(h), '1분: 점유율과 xG는 –, 막대 반반, 세 칸은 아예 없음 (시즌 기록 안 나옴)');
const e2 = Object.assign({}, m, { date: "e2", min: 12, hMen: men.map(p => Object.assign({}, p, { rating: 6.7, goals: 0 })) }); ok('P8b', !/1위/.test(P._html(e2, {}, true)), '10분이 지나도 평점이 다 같으면 오늘 순위 없음');
const e3 = Object.assign({}, m, { min: 4 }); ok('P8c', /1위/.test(P._html(e3, {}, true)) && /점유율<\/small><b>–/.test(P._html(e3, {}, true)), '10분 전이라도 골이 있으면 오늘 순위는 바로');
{ const T = r => Object.assign({}, m, { date: 'k', home: 'A', away: 'B', min: 20, hMen: men.map((p, i) => Object.assign({}, p, { goals: 0, assists: 0, rating: r ? 6.7 + i / 10 : 6.7 })) });
  const a = /class="p3"/.test(P._html(T(0), {}, true)), b = /class="p3"/.test(P._html(T(1), {}, true)), c = /class="p3"/.test(P._html(T(0), {}, true));
  ok('P8d', !a && b && c, '한 번 나온 세 칸은 평점이 다시 같아져도 사라지지 않음'); }
// the separate board in FM stands down while the strip shows: the strip beats, the poll carries the word, the core reads it (text pins; the real thing is a PC check)
{ const root = path.join(LIVE, '..'), rd = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return ''; } };
  const infm = rd(path.join(LIVE, 'mod-infm.js')), pp = rd(path.join(LIVE, 'mod-chatpp.js')), push = rd(path.join(root, 'src/SeasonReview.Core/InFmPush.cs')), goal = rd(path.join(root, 'src/SeasonReview/ReportPanel.InFmGoal.cs'));
  ok('P9', /yagobi\.chatpp\.at/.test(pp) && /yagobi\.chatpp\.at/.test(infm) && /'&cpp=' \+ \(cpp \? 1 : 0\)/.test(infm) && /"cpp=1"/.test(push) && /"cpp=0"/.test(push) && /if \(ppOn && InFmPushStore\.ChatPp\) ppOn = false;/.test(goal) && !/SetBool\("pp"/.test(push + goal.slice(goal.indexOf('ChatPp') - 200, goal.indexOf('ChatPp') + 200)), '띠가 보이는 동안 FM 안 판은 쉬고, 저장된 설정은 건드리지 않음'); }
// pp-once-v1: with the strip chosen the word is said from before the kick-off, so the board in FM never shows first (the real function, a made-up clock)
{ const src = fs.readFileSync(path.join(LIVE, 'mod-infm.js'), 'utf8'), a = src.indexOf('function cppWant('), body = src.slice(a, src.indexOf('\n  }', a) + 4);
  win.chrome = { webview: {} };
  const make = () => new Function('S', 'liveMatchOf', 'window', body + '; return cppWant;')({}, d => d && d.m, win);
  const d = (time, x) => ({ m: Object.assign({ date: '1', home: 'A', away: 'B', time, overview: 'False' }, x || {}) });
  store['yagobi.fanchat'] = '{"pp":true}'; store['yagobi.chatpp.at'] = '0'; let f = make(), t = 1e9, r = [];
  for (let i = 0; i < 40; i++) r.push(f(d('00:00'), t += 1000)); for (let i = 1; i < 5; i++) r.push(f(d('00:0' + i), t += 1000));
  ok('P10', r.every(Boolean), '킥오프 전 40초와 킥오프 뒤 4초: FM 안 판은 한 번도 안 뜸');
  store['yagobi.chatpp.at'] = String(t); r = []; for (let i = 0; i < 5; i++) r.push(f(d('01:0' + i), t += 1000)); store['yagobi.chatpp.at'] = '0'; for (let i = 0; i < 60; i++) r.push(f(d('45:00'), t += 1000)); r.push(f(d('45:01'), t += 1000));
  ok('P11', r.every(Boolean), '하프타임에 채팅이 들어가도, 후반이 시작돼도 안 뜸');
  f = make(); let n = 0; for (let i = 0; i < 30 && f(d('10:' + (10 + i)), t += 1000); i++) n++;
  ok('P12', n >= 9 && n <= 12 && !f(d('10:59'), t += 1000), '띠가 정말 안 나오면 약 10초 뒤 FM 안 판이 대신 나옴 (' + n + ')');
  store['yagobi.chatpp.at'] = String(t); ok('P13', f(d('11:00'), t += 1000), '띠가 다시 나오면 바로 비킴'); store['yagobi.chatpp.at'] = '0';
  const off = v => { store['yagobi.fanchat'] = v; return make()(d('00:00'), t); };
  ok('P14', off('{}') && !off('{"pp":false}') && !off('{"pp":true,"on":false}') && !off('{"pp":true,"ov":false}') && !make()({}, t), '선수 기록을 따로 뺐거나 채팅을 껐거나 경기가 없으면 예전 그대로'); }
console.log(all ? 'OK chatpp' : 'FAIL chatpp'); process.exit(all ? 0 : 1);
