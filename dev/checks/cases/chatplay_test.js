// chat-play-v1: the manager's say buttons, poll and pledge (mod-fcplay.js) and the row over the game (mod-chatsay.js)
// usage: node chatplay_test.js <live dir>
const fs = require('fs'), path = require('path'); const LIVE = process.argv[2]; if (!LIVE) { console.log('usage: node chatplay_test.js <live dir>'); process.exit(2); }
let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
const store = {}, ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const events=new EventTarget();
const win = { addEventListener:(...args)=>events.addEventListener(...args), YG: { mods: {}, state: { data: {} } }, __ovHot: 2 }; global.localStorage = ls; global.window = win; global.document = { head: { appendChild() { } }, createElement: () => ({}) };
new Function('window', fs.readFileSync(path.join(LIVE, 'mod-fcplay.js'), 'utf8'))(win); new Function('window', fs.readFileSync(path.join(LIVE, 'mod-chatsay.js'), 'utf8'))(win);
const P = win.YG.fcPlay, S = win.YG.mods.chatsay;
const mk = (id, snap) => ({ id, ctx: { fk: 'x'.repeat(15) + 'save' }, snap, msgs: [], roster: [{ nick: '단골1', reg: 1 }] });
const log = []; const api = polls => ({ canPoll: true, me: t => log.push('me:' + t), say: (w, t) => log.push('say:' + t), sys: t => log.push('sys:' + t), wave: t => log.push('wave:' + t), pick: () => ({ nick: 'n' + Math.random() }), chant: p => { log.push('chant:' + p); return true; }, poll: () => { log.push('poll'); return polls !== false; }, hype() { } });
const men = [{ name: 'A Brown', rating: 7.4 }, { name: "K O'Neill", rating: 8.1 }, { name: 'Y Araki', rating: 6.2 }];
let C = mk('m1', { min: 30, us: 1, ts: 0, scoreOK: true, men }), A = api();
let B = P._buttons(C); ok('B1', B[0].k === 'pr' && B[0].s === "O'Neill" && B[1].t === '한 골 더 가자', '앞설 때: 평점 1위 칭찬, 한 골 더');
ok('B2', P._buttons(mk('m0', { min: 5, us: 0, ts: 0, scoreOK: true, men: [] }))[0].k === 'go' && P._buttons(mk('m0', { min: 5, us: 0, ts: 1, scoreOK: true, men: [] }))[0].t === '아직 안 끝났다' && P._buttons(mk('m0', { min: 5, men: [] }))[0].t === '끝까지 가자', '칭찬할 선수 없으면 단추 없음 · 점수 모르면 점수 말 안 함');
ok('A1', P.act(C, {}, 'pr', A) === true && log[0] === "me:O'Neill 잘했다!" && log.includes("chant:O'Neill") && log.filter(x => x.startsWith('say:')).length === 3, '칭찬: 감독 말 + 떼창 + 팬 세 줄');
ok('A2', P.act(C, {}, 'th', A) === false, '15초 안에는 다시 안 됨'); P._day().at = 0;
ok('A3', P._pledge(C).k === 'cs' && P.act(C, {}, 'pl', A) === true && log.some(x => x === 'me:공약 겁니다. 무실점으로 끝낸다') && log.some(x => x.startsWith('sys:🤝 감독 공약')), '공약: 앞서고 무실점이면 무실점 공약'); P._day().at = 0;
ok('A4', P.act(C, {}, 'pl', A) === false, '공약은 경기당 하나'); P._day().at = 0;
ok('A5', P.act(C, {}, 'poll', A) === true && log.includes('poll') && log.includes('me:투표 하나 열게요'), '투표 열기'); P._day().at = 0;
C.msgs.push({ px: { c: 'poll', open: true } }); ok('A6', P.act(C, {}, 'poll', A) === false, '열린 투표가 있으면 또 안 엶'); C.msgs.length = 0;
let st = JSON.parse(store['yagobi.fcplay']); ok('S1', st.b.length === 4 && st.pl === '무실점으로 끝낸다' && st.plOk === 0 && st.id === 'm1', '줄에 쓸 상태가 저장됨');
let h = S._html(st, 441, Date.now() + 20000); ok('R1', (h.match(/data-ovsay=/g) || []).length === 5 && /data-ovsay="menu"/.test(h) && />👏 O&#39;Neill</.test(h), '줄: 말 넷 + ＋(투표 · 공약 · 고르기 · 마이크 · 쓰기), 이름 한 번만 바꿈');   // chat-join-v1: the poll and the pledge moved under ＋
ok('R2', (S._html(st, 330, Date.now() + 20000).match(/data-ovsay="(pr|go|fo|th)"/g) || []).length === 2 && S._html(st, 441, Date.now() + 200000) === '' && S._html({ off: 1 }, 441, Date.now()) === '', '좁으면 말 둘 · 오래된 상태와 끝난 경기는 줄 없음');
C.snap = { min: 90, us: 1, ts: 1, scoreOK: true, men }; log.length = 0; P.end(C, {}, 'ftD', A);
ok('E1', log.some(x => /이번엔 못 지켰어요/.test(x)) && P._store(C).pl.kept === 0 && P._store(C).pr === "O'Neill" && JSON.parse(store['yagobi.fcplay']).off === 1, '끝: 실점했으니 공약 못 지킴, 기억에 남고 줄은 꺼짐');
ok('E2', P.act(C, {}, 'th', A) === false, '끝난 뒤에는 안 눌림');
let C2 = mk('m2', { min: 1, us: 0, ts: 0, scoreOK: true, men }); log.length = 0; P.tick(C2, {}, A);
ok('K1', log.filter(x => x.startsWith('say:')).length === 2 && log.some(x => /공약/.test(x)) && log.some(x => /O'Neill/.test(x)), '다음 경기 첫 분: 지난 공약과 칭찬한 선수를 꺼냄'); log.length = 0; P._day().kick = 0; P.tick(C2, {}, A); ok('K2', log.length === 0, '한 번만 꺼냄');
P._day().at = 0; C2.snap = { min: 50, us: 0, ts: 0, scoreOK: true, men }; P.act(C2, {}, 'pl', A); C2.snap = { min: 90, us: 2, ts: 1, scoreOK: true, men }; log.length = 0; P.end(C2, {}, 'ftW', A); ok('E3', log.some(x => /오늘 꼭 이긴다.*지켰어요 ✓/.test(x)) && P._store(C2).nk === 1, '비길 때 건 "오늘 꼭 이긴다"는 이기면 지킨 것');
const bad = /바보|멍청|경질|못하|교체해|빼라/; ok('T1', !bad.test(fs.readFileSync(path.join(LIVE, 'mod-fcplay.js'), 'utf8')), '선수·감독 탓이나 지시하는 말 없음');
try { const root = path.resolve(LIVE, '..'), rd = f => fs.readFileSync(f, 'utf8'), app = rd(path.join(LIVE, 'app.js')), fc = rd(path.join(LIVE, 'mod-fanchat.js')), pl = rd(path.join(LIVE, 'mod-fcplus.js')), cs = rd(path.join(root, 'src/Yagobi/Overlay.cs'));
  ok('W1', /yagobi\.ovplay/.test(app) && /yagobi\.ovplay/.test(fc) && /window\.__ovHot >= 2 \? 6 : 4/.test(app) && /\.ovf-say/.test(app) && /mpoll:/.test(pl) && /play: c\.play !== false/.test(fc), '창 사이 연결과 설정');
  ok('W2', /window\.__ovHot=2;/.test(cs) && /\? 8 : 6\)/.test(cs) && /\? 1400 : 480,/.test(cs), '실행 파일: 넓은 누르는 자리 여섯 곳'); } catch (e) { ok('W0', false, String(e)); }
console.log(all ? 'OK chatplay' : 'FAIL chatplay'); process.exit(all ? 0 : 1);
