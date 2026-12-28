/* 야고비 · 리그 팬 단톡방 (mod-fanroom.js, fan-room-v1; jacob 12-28 "이대로 만들기")
 *   휴대폰 › 메시지 안의 방. 리그 팀마다 팬이 한 명씩 있고, 라운드가 끝날 때마다 그 결과와 순위로 떠든다. 순한맛, 보통(기본), 매운맛.
 *   쓰는 기록: 라운드 리뷰(mod-roundrev.js)가 남긴 라운드, d.table, d.recent, d.careerSeasons, d.market. 다른 팀은 결과와 순위뿐이고 득점자나 장면은 말하지 않는다.
 *   기억은 careerKey 'fanroom' 한 칸: 지금 방(순위, 최근 결과, 예측, 내기, 놀린 말, 최근 두 라운드의 대화), 나간 팬의 마지막 말, 우승 팀, 지난 방 셋.
 *   시즌이 끝나면 강등·승격 팀이 바뀌고, 맡은 팀이나 리그가 바뀌면 새 방이 열리고 옛 방은 보관된다.
 *   대사 mod-fanroomt.js와 두뇌 mod-fanroome.js는 방을 열 때만 읽는다. 닫으면 아무것도 돌지 않는다. FM에 보내는 것 없음.
 *   AI가 연결돼 있으면 방을 열었을 때 라운드마다 한 번만 말을 새로 쓰게 하고, 늦거나 틀리면 기본 대사로 이어 간다.
 *   쓰는 곳: last(d) 메시지 목록 한 줄 · draw(칸, d) 방 그리기 · back() 안에 연 것 닫기(닫을 게 없으면 false) · drop() 멈추고 저장. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.fanroom) return;
  const U = window.YG_COH(), X = Y.esc, DAY = 864e5, day = s => String(s || '').slice(0, 10), plus = (s, n) => new Date(Date.parse(day(s)) + n * DAY).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(day(b)) - Date.parse(day(a))) / DAY);
  const md = s => { const [, m, x] = day(s).split('-'); return m ? +m + '월 ' + +x + '일' : ''; }, yr = s => parseInt(String(s || '').slice(0, 4), 10) || 0, RR = () => Y.mods.roundrev, sh = n => RR() ? RR()._.sh(n) : String(n);
  const NAME = '리그 팬 단톡방', SP = { s: '순한맛', n: '보통', h: '매운맛' };

  // ── 기억 ─────────────────────────────────────────────────────
  const key = d => U.careerKey(d, 'fanroom');
  function read(d) { const s = U.loadJson(key(d), null); return Object.assign({ v: 1, sp: 'n', pace: 'n', off: {}, who: {}, left: {}, champs: [], old: [], m: null }, s && s.v === 1 ? s : {}); }
  let G = null, late = 0;   // G = 지금 열려 있는 방
  function save(now) { clearTimeout(late); if (!G) return; const f = () => { if (!G) return; pack(); U.saveJson(key(G.d), G.S); }; if (now) f(); else late = setTimeout(f, 1500); }
  function pack() { const M = G.S.m; if (!M || !G.room) return; const c = JSON.parse(JSON.stringify(G.room.state())); delete c.used; M.cu = c; M.pos = G.pos; M.now = G.now; M.fin = G.ended ? 1 : 0; }

  // ── 팬 이름: 한 번 정하면 그 팀 팬은 늘 같은 사람 ───────────────────
  const NICK = '새벽중계단골 경기장앞분식 우산두개 비오는관중석 첫차타는팬 막차놓친팬 반차쓰고직관 우리집막내 응원봉분실 북쪽스탠드 남쪽문앞 매표소세번째 하프타임라면 목쉰사람 시즌권할부 유니폼세탁중 깃발담당 북소리담당 낡은운동화 오늘도낙관 내일은맑음 통닭두마리 야근하고중계 알람다섯개 중계보다잠듦 라디오로듣기 커피세잔째 이겼으면됐지 일희일비중 심장약챙김 주차장끝자리 맨끝열좌석 기차타고원정 버스맨뒤 도시락두개 장갑한짝 담요챙긴사람 모자눌러쓴팬 골목끝주점 동네세탁소 우체국앞벤치 자전거출근 강변산책 언덕위집 빵집둘째 생선가게셋째 역전포장마차 시장통국밥 옥상안테나 창가자리 구내식당 회사몰래중계 화장실에서중계 점수만확인 전반만본사람 후반만본사람 앞집축구부 조기축구왼쪽 조기축구벤치 체육선생 수학선생 은퇴한골키퍼 축구화수선 잔디관리지망생 현수막집사장 달력에동그라미 예매실패 암표안삼 스코어메모장 승점계산중 순위표액자 엄마도팬 할아버지따라 삼대째팬 이사와서팬 여행왔다팬됨 친구따라팬 고양이도시청 강아지와직관 라면물올림 치킨대기중 피자반판 맥주는무알콜 귤까먹는중 붕어빵봉투 늦잠안잠 중계화질최악 이불속응원 티비두대 리모컨주인 채팅만세 조용한구석 큰소리안침 말많은사람 종이비행기 풍선부는중 초록담장 빨간벽돌집 파란지붕'.split(' ');
  const hash = s => { let h = 5381; for (const c of String(s)) h = h * 33 ^ c.charCodeAt(0); return h >>> 0; };
  function people(S, T, y) {
    const E = Y.mods.fanroome, A = Object.keys(E.ARCH), W = S.who, on = new Set(T.map(r => r[0])), nicks = new Set(T.map(r => (W[r[0]] || [])[1])), shorts = {}, arch = {}; T.forEach(r => { const q = W[r[0]]; if (q) { shorts[q[0]] = 1; arch[q[2]] = (arch[q[2]] || 0) + 1; } });
    T.forEach(r => {
      const t = r[0]; if (!W[t]) {
        const C = E.CLUB[t]; let s = C ? C[0] : sh(t), n = C ? C[1] : '', a = C ? C[2] : ''; if (shorts[s]) s = t; shorts[s] = 1;
        if (!n || nicks.has(n)) { let k = hash(t); do n = NICK[k++ % NICK.length]; while (nicks.has(n)); } nicks.add(n);
        if (!a) { const m = Math.min(...A.map(q => arch[q] || 0)), L = A.filter(q => (arch[q] || 0) === m); a = L[hash(t + 'a') % L.length]; } arch[a] = (arch[a] || 0) + 1; W[t] = [s, n, a, 0, ''];
      }
      if (r[1] !== '' && r[1] != null) W[t][4] = r[1];
    });
    // 오래 안 만난 팀은 잊는다
    const K = Object.keys(W); if (K.length > 90) K.filter(t => !on.has(t) && !S.left[t]).sort((a, b) => W[a][3] - W[b][3]).slice(0, K.length - 90).forEach(t => delete W[t]);
  }

  // ── 세이브의 기록을 방의 재료로 ───────────────────────────────────
  const zones = Z => { const n = f => Z.filter(f).length; let el = 0; while (/^(champion|europe\d?)$/.test(Z[el] || '')) el++; return { cl: n(z => z === 'champion' || z === 'europe'), el: Z.some(z => /^europe/.test(z)) ? el : 0, up: n(z => z === 'up'), down: n(z => z === 'down') }; };
  function crowns(d, S, me, div, y) {   // 이번 시즌 앞까지 우리 팀의 이 리그 연속 우승
    const W = new Set(S.champs.filter(c => c[1] === div && c[2] === me).map(c => c[0])); (d.careerSeasons || []).forEach(s => { if (s && s.club === d.club && me === mineOf(d) && s.division === div && parseInt(s.position, 10) === 1) W.add(yr(s.season)); });
    let n = 0; while (W.has(y - 1 - n)) n++; return n;
  }
  const mineOf = d => ((d.table || []).find(r => r && r.mine) || {}).team || d.club;
  function tales(d, S, M) {   // 우리 팬이 꺼내는 옛날이야기. 세이브에 남은 지난 시즌만
    const L = (d.careerSeasons || []).filter(s => s && s.club === d.club && yr(s.season) < M.y).sort((a, b) => yr(b.season) - yr(a.season)), me = S.who[M.club][0], o = [], z = L[0], cp = S.champs.find(c => c[0] === M.y - 1 && c[1] === M.div);
    const up = L.find(s => /승격/.test(s.outcome || '')), pos = s => parseInt(s.position, 10), ago = s => M.y - yr(s.season);
    if (z && pos(z) === 1 && z.division === M.div) o.push({ ask: ['작년 우승 팀이 어디였지?', '지난 시즌 누가 우승했더라'], a: ['우리. ' + me + '. 받아 적어', '물어봐 줘서 고마워. 우리야'], s: ['대단하긴 해. 인정'], n: ['물어본 내가 잘못했다'], h: ['올해는 {r}위잖아. 과거에 사는 사람 있네'] });
    else if (cp && S.who[cp[2]]) o.push({ ask: ['작년 우승 팀이 어디였지?', '지난 시즌 누가 우승했더라'], a: [S.who[cp[2]][0] + '. 그날 이 방 시끄러웠잖아'], s: ['올해는 다른 이름이면 좋겠다'], n: ['듣고 나니까 괜히 물어봤네'], h: ['우승 팀 이름은 외우면서 자기 팀 순위는 못 외우네'] });
    if (up) o.push({ ask: [me + ' 원래 이 리그에 있던 팀이야?', me + ' 언제 올라왔더라'], a: [(ago(up) === 1 ? '작년' : ago(up) + '년 전') + '에 ' + up.division + '에서 ' + pos(up) + '위로 올라왔어. 그날 잠 못 잤다'], s: ['그 얘기는 언제 들어도 좋다'], n: ['그 얘기 또 시작이다. 다들 앉아'], h: ['올라온 얘기만 몇 번째야. 내려간 얘기는 없어?'], end: ['또 해도 좋은 얘기야', '다음 주에 한 번 더 해 줄게'] });
    if (z && pos(z) > 1 && z.division === M.div) o.push({ ask: ['지난 시즌에 ' + me + ' 몇 위였지?', me + ' 작년 성적 기억나는 사람'], a: [pos(z) + '위. 올해랑 비교는 하지 마'], s: ['그래도 {r}위면 열심히 하고 있네'], n: ['지금 {r}위니까 비교가 되긴 하네'], h: ['지금은 {r}위. 표 액자는 그대로 둬'] });
    const T = L.find(s => s.trophies); if (T) { const n = String(T.trophies).split(/,\s*/)[0]; o.push({ ask: [me + ' 진열장에 뭐 있어?', '트로피 자랑 하나씩 해 봐'], a: [T.season + ' 시즌 ' + n + '. 아직도 반짝여', n + ' 있어. ' + T.season + ' 시즌 거야'], s: ['그날 진짜 좋았겠다'], n: ['트로피는 말이 없는데 주인이 말이 많네'], h: ['먼지 닦을 시간에 다음 경기나 준비해'] }); }
    return { old: o, tags: [M.titles ? '챔' : '', up ? '승' : ''].filter(Boolean) };
  }
  const lostOf = d => { const o = {}; (d.table || []).forEach(r => { if (r && r.lost != null) o[r.team + '|' + r.played + '|' + r.points] = +r.lost; }); return o; };
  const rowsOf = d => (d.table || []).filter(r => r && r.team && r.pos != null).sort((a, b) => a.pos - b.pos);
  const upcoming = (d, on, after) => { let L = []; try { L = RR()._.games(d); } catch (e) { } return L.filter(g => on.has(g.h) && on.has(g.a) && g.d > after).slice(0, on.size * 2).map(g => [g.d, g.h, g.a]); };
  const fresh = d => { const T = rowsOf(d); return T.length > 7 && T.some(r => r.mine) && T.every(r => !+r.played) ? T : null; };

  /* 라운드 하나를 방의 다음 장으로. R = 라운드 리뷰의 기록, 또는 type 'new'(새 시즌 첫날), 'end'(끝난 시즌에 덧붙이는 날) */
  function step(d, S, R, type) {
    const T = R.T, me = (T.find(r => r[7]) || [])[0], y = yr(R.sea), first = !S.m && !S.old.length, on = new Set(T.map(r => r[0])); let M = S.m, sp = {}, was = null;
    if (M) finish(d, S);
    if (M && (M.club !== me || M.div !== R.div)) { store(S); M = null; sp.fresh = 1; }
    if (M && M.y !== y && type !== 'new') { step(d, S, { ...R, from: plus(R.from, -1), to: plus(R.from, -1), T: names(T), G: [], N: R.G.map(g => g.slice(0, 3)), run: {}, X: null }, 'new'); finish(d, S); M = S.m; }
    if (!M) M = S.m = { id: me + '|' + R.div + '|' + y, div: R.div, club: me, y, R: [], i: -1, P: [], st: null, log: [], endy: 0 };
    const met = T.filter(r => S.who[r[0]] && S.who[r[0]][3]).map(r => [r[0], Math.max(1, y - S.who[r[0]][3])]).filter(x => x[0] !== me && y > S.who[x[0]][3]);
    people(S, T, y); if (first) sp.first = 1; if (sp.fresh) sp.met = met.sort((a, b) => b[1] - a[1]);
    if (type) sp.type = type;
    if (type === 'new') {
      was = new Set((M.T || []).map(r => r[0])); sp.in = []; sp.out = []; sp.ago = {}; sp.left = {};
      if (was.size && !sp.fresh) { sp.in = [...on].filter(t => !was.has(t)); sp.out = [...was].filter(t => !on.has(t));
        sp.in.forEach(t => { const ly = S.who[t][3], w = S.left[t]; if (!ly) return; const k = Math.max(1, y - ly - 1); sp.ago[t] = k; if (w && k > 1) { const g = Object.keys(S.who).find(q => q !== t && !on.has(q) && S.who[q][3] > ly && S.who[q][3] < y); sp.left[t] = { words: w.w, champ: S.who[w.c] ? w.c : '', gone: g ? S.who[g][0] : '' }; } }); }
      M.P = []; M.endy = 0; M.R = M.R.map((r, k) => k < M.i - 45 ? 0 : r);
    }
    const lo = lostOf(d), prev = M.R[M.i], z = zones(T.map(r => r[5] || '')), left = R.left, my = T.find(r => r[7]), n = T.length, most = Math.max(...T.map(r => r[2]));
    M.y = y; M.sea = R.sea; M.i++; M.zone = type === 'new' && M.zone && !z.down && !z.up && !z.cl ? M.zone : z; M.T = T.map(r => [r[0], r[2], r[3], r[4], lo[r[0] + '|' + r[2] + '|' + r[3]]]);
    M.total = Math.max(most, type !== 'new' && left != null && +left >= 0 ? my[2] + +left : (n - 1) * 2);
    const from = prev && type !== 'new' && gap(prev[1], R.from) > 0 && gap(prev[1], R.from) < 11 ? plus(prev[1], 1) : R.from; M.R.push([from, R.to]);
    const P = new Map(M.P.map(g => [g[0] + g[1] + g[2], g])), add = g => P.set(g[0] + g[1] + g[2], g.slice(0, 5));
    if (type !== 'new') { (RR() ? RR().list(d) : []).filter(q => q.div === R.div && q.sea === R.sea && q.to <= R.to).forEach(q => q.G.forEach(add)); try { RR()._.games(d).forEach(g => { if (g.done && g.d <= R.to && on.has(g.h) && on.has(g.a) && gap(g.d, R.to) < 60) add([g.d, g.h, g.a, g.hs, g.as]); }); } catch (e) { } R.G.forEach(add); }
    M.P = [...P.values()].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-n * 5);
    const N = upcoming(d, on, R.to); M.N = N.length ? N : R.N || [];
    if (!type && T.every(r => r[2] >= M.total) || type === 'end') { sp.type = 'end'; M.endy = y; }
    M.titles = crowns(d, S, me, R.div, y); if (sp.type === 'end') { sp.title = M.titles + 1; S.champs = [[y, R.div, T[0][0]], ...S.champs.filter(c => c[0] < y || c[1] !== R.div)].slice(0, 30); }
    const mg = R.G.find(g => g[1] === me || g[2] === me), op = mg && (mg[1] === me ? mg[2] : mg[1]), s = R.X && R.X.s; M.facts = {}; M.hist = [];
    if (mg && s) { const us = mg[1] === me ? mg[3] : mg[4], th = mg[1] === me ? mg[4] : mg[3]; if (s[0] >= 15 && us < 2 && us <= th) M.facts[mg[0]] = { tx: '너희 ' + s[0] + '번 차고 ' + (us ? '한 골' : '무득점') + '이더라', re: ['공이 골대를 무서워하더라고', '숫자는 우리가 이겼어. 점수 빼고', '너넨 ' + s[2] + '번 찼잖아'] }; else if (s[0] <= 7 && us > th) M.facts[mg[0]] = { tx: s[0] + '번 차고 이기는 건 반칙 아니야?', re: ['그런 걸 효율이라고 불러', '많이 찬다고 상 주는 거 아니야'] }; }
    if (op) { try { const L = U.recordMatches(d).filter(x => x.lg !== false && x.club === d.club && x.gf != null && day(x.date) < from && gap(x.date, from) < 420 && (x.opp === op || sh(x.opp) === sh(op))).slice(-2); M.hist = L.map(x => ({ d: day(x.date), o: op, gf: +x.gf, ga: +x.ga, c: '' })); } catch (e) { } }
    M.cups = (d.recent || []).filter(x => x && x.league === false && x.gf != null && x.opp && day(x.date) >= from && day(x.date) <= R.to).map(x => ({ d: day(x.date), o: sh(x.opp), gf: +x.gf, ga: +x.ga, c: x.comp || '컵' }));
    if (type === 'new') M.cups = (d.recent || []).filter(x => x && x.league === false && x.gf != null && sp.in.includes(x.opp)).map(x => ({ d: day(x.date), o: S.who[x.opp][0], gf: +x.gf, ga: +x.ga, c: x.comp || '컵' }));
    M.ex = ((d.market || {}).departures || []).filter(x => x && x.player && x.fee && +x.amount && !x.loan && on.has(x.club) && gap(x.date, R.to) < 500 && day(x.date) <= R.to).slice(0, 6).map(x => ({ n: Y.lastName(Y.cleanName(x.player)), to: x.club, fee: String(x.fee), d: day(x.date) }));
    M.derby = R.G.map(g => { const q = Y.derbyName ? Y.derbyName(g[1], g[2]) : null; return q ? [g[1], g[2], q.ko] : null; }).filter(Boolean); Object.assign(M, tales(d, S, M));
    M.sp = sp; M.gen = { sp: S.sp, off: { ...S.off } }; M.pos = null; M.cu = null; M.now = []; M.shut = M.fin = 0; M.ans = null; M.ask = null; M.auto = 0; M.sig = type ? '' : sigOf(R); M.name0 = M.st && M.st.name && type !== 'new' ? M.st.name : NAME;
    T.forEach(r => { S.who[r[0]][3] = y; });
  }
  const sigOf = R => R.G.map(g => g.slice(0, 5).join()).sort().join(';');
  const names = T => T.map(r => [r[0], r[1], 0, 0, 0, r[5], 0, r[7]]);
  function engine(S) {
    const M = S.m, i = M.i, meta = {}; Object.keys(S.who).forEach(t => { meta[t] = S.who[t]; });
    const D = { club: M.club, total: M.total, table: M.T.map(r => ({ t: r[0], pl: r[1], p: r[2], gd: r[3], gf: 0, l: r[4] })), games: M.P.map(g => ({ d: g[0], h: g[1], a: g[2], hs: g[3], as: g[4] })).concat(M.N.map(g => ({ d: g[0], h: g[1], a: g[2], hs: null, as: null }))), rounds: M.R.map(r => r || ['2000-01-01', '2000-01-01']), hist: M.hist, cups: M.cups, facts: M.facts, ex: M.ex, old: M.old, tags: M.tags, titles: M.titles, zone: M.zone, derby: M.derby, special: { [i]: M.sp }, meta, start: { i, st: M.st || {} } }; D.tables = { [i]: D.table };
    return Y.mods.fanroome.Room(D, M.id);
  }
  const slim = (S, x) => { const o = {}; ['k', 'by', 'tx', 'tag', 'st', 'del', 'kind', 're', 'rd', 'id', 't', 'rows', 'title', 'lines', 'a', 'b', 'pen', 'when', 'team', 'line', 'sub', 'small', 'in', 'out', 'hit', 'low', 'v', 'pk', 'name'].forEach(k => { if (x[k] != null && x[k] !== '') o[k] = x[k]; }); if (x.q) o.q = { who: x.q.who, tx: x.q.tx, when: x.q.when }; if (x.who && x.who !== (S.who[x.by] || [])[1]) o.who = x.who; if (x.face && x.face !== x.by) o.face = x.face; return o; };
  // 처음부터 만들고, 본 데까지 건너뛴다
  function script(S, room) {
    const M = S.m, o = room.round(M.i, M.gen.sp, M.gen.off); let Q = o.items; if (M.cu) room.restore(JSON.parse(JSON.stringify(M.cu)));
    if (M.ans && M.ans.rp) Q = weave(S, room, Q, M.ans.rp);
    const p = M.pos; if (p) { let at = p.k ? Q.findIndex(x => x.kind === p.k) : 0; if (at < 0) at = 0; Q = Q.slice(at + p.n); }
    return Q.filter(x => !x.kind || !S.off[x.kind] || p && x.kind === p.k);
  }
  // AI가 쓴 말을 끼운다. only = 바꿀 이야기들 (없으면 아직 시작하지 않은 것 전부)
  function weave(S, room, Q, only) {
    const M = S.m, E = Y.mods.fanroome.AI, T = E.topics(Q).filter(t => M.ans.ks.includes(t.k)); if (T.length !== M.ans.ks.length) return Q;
    const p = E.prompt(room, M.i, M.gen.sp, T, kindName), r = E.apply(room, M.i, T, p.w, M.ans.o); M.ans.rp = [];
    for (const k in r.out) if (!only || only.includes(k)) { const at = Q.findIndex(x => x.kind === k); if (at < 0) continue; Q = [...Q.slice(0, at), ...r.out[k], ...Q.slice(at).filter(x => x.kind !== k)]; M.ans.rp.push(k); }
    return Q;
  }
  // 남은 이야기를 조용히 끝까지: 고르는 답은 '넘기기', 투표는 많은 쪽(내 점수 예측은 빼고). 접힌 지난 이야기로 남는다
  function finish(d, S) {
    const M = S.m; if (!M || M.shut) return; const live = G && G.S === S && G.room, room = live ? G.room : engine(S), now = live ? G.now : M.now || [], Q = live ? G.Q.slice() : script(S, room);
    if (live && G.wait && G.wait.k === 'pick') Q.unshift(G.wait);
    const say = (L, k) => L.forEach(z => { if (k) z.kind = k; now.push(slim(S, z)); });
    for (const x of Q) { if (x.k === 'pick') say(x.opts[x.opts.length - 1].run(), x.kind); else if (x.k === 'poll') { if (x.kind === 'predict' || !x.opts.length) continue; const v = x.opts.map(o => [o.tx, o.n]), m = Math.max(...v.map(o => o[1])), w = v.findIndex(o => o[1] === m); v[w][1]++; say([{ k: 'poll', title: x.title, v }], x.kind); say(x.done(w), x.kind); } else if ( !(x.k === 'm' && (room.state().kicked || []).includes(x.by))) now.push(slim(S, x)); }
    const st = room.commit(), said = new Set(now.map(x => x.tx)); st.boasts = (st.boasts || []).filter(b => (b.rd !== M.i || said.has(b.tx)) && b.rd > M.i - 12); st.hall = (st.hall || []).slice(-60); st.preds = (st.preds || []).filter(p => p.rd > M.i - 6); delete st.sec;
    Object.keys(st.left || {}).forEach(t => { S.left[t] = { w: st.left[t].words, y: M.y, c: st.left[t].champ }; }); st.left = {}; const L = Object.keys(S.left); if (L.length > 40) L.sort((a, b) => S.left[a].y - S.left[b].y).slice(0, L.length - 40).forEach(t => delete S.left[t]);
    if (st.rx) st.rx = {}; Object.keys(st.dm || {}).forEach(t => { st.dm[t] = st.dm[t].slice(-10); });
    M.st = st; M.cu = null; M.pos = null; M.ans = M.ask = null; M.shut = 1; M.log = [...M.log, [md(M.R[M.i][1]) + ', ' + title(S), now]].slice(-2); M.now = []; if (live) { stop(); G.room = null; }
  }
  function store(S) { const M = S.m, z = (M.log[M.log.length - 1] || [])[1] || []; S.old = [{ n: M.st && M.st.name || NAME, div: M.div, sea: M.sea, club: M.club, L: z.filter(x => x.k === 'm' || x.k === 'sys').slice(-18) }, ...S.old].slice(0, 3); S.m = null; }
  function title(S) {
    const M = S.m, me = M.club, R = M.R[M.i], nm = t => (S.who[t] || [t])[0]; if (M.sp.type) return M.sp.type === 'end' ? '시즌 마지막 날' : '새 시즌 첫날'; const g = M.P.find(g => g[0] >= R[0] && g[0] <= R[1] && (g[1] === me || g[2] === me));
    if (!g) { const c = M.cups[0]; return c ? c.o + ' ' + c.gf + '-' + c.ga : '우리 경기 없음'; } const h = g[1] === me, a = h ? g[3] : g[4], b = h ? g[4] : g[3]; return nm(h ? g[2] : g[1]) + '전 ' + a + '-' + b + ' ' + (a > b ? '승리' : a < b ? '패배' : '무승부');
  }
  // 새로 끝난 라운드가 있는지. 두뇌를 읽지 않고도 안다
  function due(d, S) {
    const M = S.m, L = (RR() ? RR().list(d) : []).filter(R => R.T.some(r => r[7])), me = mineOf(d), F = fresh(d), y = yr(d.season); if (!M) return L.length && L[0].div === (d.division || '') ? [L[0]] : F ? [1] : [];
    const at = M.R[M.i][1]; if (at > day(d.gameDate) || M.sig && L.some(R => R.to === at && R.div === M.div && sigOf(R) !== M.sig)) return ['back'];   /* the same day played again with other results: the talk about the old ones goes */ const N = L.filter(R => R.to > at && !(M.endy && yr(R.sea) <= M.endy)).reverse(); if (N.length) return N;
    if (F && d.season && (y > M.y || M.club !== me || M.div !== d.division)) return [1];
    return d.seasonComplete && M.y === y && M.club === me && M.div === d.division && M.endy !== y && M.sp.type !== 'new' ? [2] : [];
  }
  function sync(d, S) {
    for (let k = 0; k < 4; k++) {
      const N = due(d, S); if (!N.length) return; const T = F => F.map(r => [r.team, r.logo == null ? '' : r.logo, +r.played || 0, +r.points || 0, +r.gd || 0, r.zone || '', 0, r.mine ? 1 : 0]), t = day(d.gameDate);
      if (N[0] === 'back') { S.champs = S.champs.filter(c => c[0] < yr(d.season)); S.m = null; continue; }   // 예전 세이브를 불러왔다: 앞으로 일어날 일은 지운다
      if (N[0] === 1) { const F = fresh(d); step(d, S, { div: d.division || '', sea: d.season, from: t, to: t, T: names(T(F)), G: [], N: [], left: null }, 'new'); return; }
      if (N[0] === 2) { const M = S.m, a = plus(M.R[M.i][1], 1); step(d, S, { div: M.div, sea: M.sea, from: a, to: a, T: T(rowsOf(d)), G: [], N: [], left: 0 }, 'end'); return; }
      N.forEach(R => step(d, S, R));
    }
  }
  const over = d => d.seasonComplete || d.status && d.status.remaining === 0 && +d.status.played > 0;   /* the read just after a load can lack seasonComplete for a minute */
  const opens = d => over(d) ? '새 시즌 첫 라운드가 끝나면 열려요' : rowsOf(d).some(r => +r.played) ? '다음 라운드가 끝나면 열려요' : '첫 라운드가 끝나면 열려요';
  function last(d) {   // 메시지 목록 한 줄
    if (!d || !d.club) return null; const S = G && key(G.d) === key(d) ? (pack(), G.S) : read(d), M = S.m, N = due(d, S); if (N[0] === 'back') return { who: '', text: '이 세이브의 이야기로 새로 모여요', unread: true }; if (N.length) return { who: '', text: N[0] === 1 ? '새 시즌 첫 대화가 올라왔어요' : N[0] === 2 ? '시즌 마지막 날이라 시끄러워요' : md(N[N.length - 1].to) + ' 라운드 얘기가 한창이에요', unread: true };
    if (!M) return { who: '', text: opens(d), unread: false };
    const L = (M.now || []).length ? M.now : (M.log[M.log.length - 1] || [])[1] || [], x = L.filter(q => q.k === 'm' && q.tx).pop(); return x ? { who: x.by === 'me' ? '나' : x.who || (S.who[x.by] || ['', '익명'])[1], text: x.tx, unread: !M.fin } : { who: '', text: '이야기가 기다리고 있어요', unread: true };
  }

  // ── 화면 ─────────────────────────────────────────────────────
  const $ = s => G.el.querySelector(s), all = s => [...G.el.querySelectorAll(s)], sv = p => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg>', IC = { back: 'M15 5l-7 7 7 7', down: 'M6 9l6 6 6-6', menu: 'M4 7h16M4 12h16M4 17h16', plus: 'M12 5v14M5 12h14', up: 'M12 19V5M5 12l7-7 7 7', x: 'M6 6l12 12M18 6L6 18' };
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, kindName = k => { for (const [, L] of Y.mods.fanroome.KIND) for (const [a, b] of L) if (a === k) return b; return ''; };
  const W = t => G.S.who[t] || [String(t), String(t)], short = t => W(t)[0], K = () => G.room.kit(), act = () => K().act, ST = () => G.room.state(), tbl = () => G.room.ctx(G.i).ta, kicked = t => (ST().kicked || []).includes(t), us = t => t === G.S.m.club ? 'r-g r-us' : 'r-g';
  const img = (t, c) => { const s = Y.logoSrc(W(t)[4] === '' ? null : W(t)[4], t); return '<span class="' + (c == null ? 'r-cr' : c) + '" data-l="' + X(short(t).slice(0, 1)) + '">' + (s ? '<img src="' + X(s) + '" alt="">' : '<i>' + X(short(t).slice(0, 1)) + '</i>') + '</span>'; };
  const av = (t, f) => '<button type="button" class="r-av" data-fan="' + X(t) + '" aria-label="' + (t === '?' ? '익명' : X(W(t)[1]) + ' 프로필') + '">' + (t === '?' ? '<i>?</i>' : img(f || t, 'r-ai')) + '</button>';
  const row = (h, c, st) => '<div class="r-row' + (c || '') + '"' + (st || '') + '>' + h + '</div>', nx = (n, c) => '<span class="' + (c || 'r-n') + '">' + n + '</span>';
  function card(x) {
    let b = ''; const R = x.rows || [];
    if (x.t === 'res') return '<div class="r-box r-res">' + R.map(r => row(nx(X(short(r[0])), us(r[0])) + img(r[0]) + nx(r[1] + ' - ' + r[2]) + img(r[3]) + nx(X(short(r[3])), us(r[3])))).join('') + '</div>';
    if (x.t === 'champ') return '<div class="r-box r-ch' + (x.small ? ' r-sm' : '') + '">' + img(x.team, 'r-bl') + '<div><b>' + X(x.line) + '</b><span>' + X(x.sub) + '</span></div></div>';
    if (x.t === 'swap') return '<div class="r-box r-sw"><div><b>새로 온 팀</b>' + x.in.map(t => row(img(t) + nx(X(short(t)), 'r-g'))).join('') + '</div><div><b>떠난 팀</b>' + x.out.map(t => row(img(t) + nx(X(short(t)), 'r-g'), ' r-off')).join('') + '</div></div>';
    if (x.t === 'table') b = R.map((r, i) => row(nx(r[0], 'r-i') + img(r[1]) + nx(X(short(r[1])), us(r[1])) + nx(r[2] + '점'), x.low && i === 1 ? ' r-cut' : '')).join('');
    if (x.t === 'lines') b = '<b>' + X(x.title) + '</b>' + x.lines.map((l, i) => row(nx(i + 1, 'r-i') + '<span>' + X(l) + '</span>')).join('');
    if (x.t === 'bet') b = '<b>내기 성립</b>' + row(img(x.a) + nx(X(short(x.a)), us(x.a)) + nx(x.when) + nx(X(short(x.b)), us(x.b) + ' r-rt') + img(x.b)) + row('진 사람 벌칙: ' + X(x.pen), ' r-ac');
    if (x.t === 'max') { const M = Math.max(...R.map(r => r[2])) || 1; b = '<b>지금 승점과 다 이겼을 때</b>' + R.map(r => row(img(r[0]) + nx(X(short(r[0])), us(r[0]) + ' r-fx') + '<span class="r-bar"><i style="width:' + r[2] / M * 100 + '%"></i><i style="width:' + r[1] / M * 100 + '%"></i></span>' + nx(r[1] + ' / ' + r[2]))).join(''); }
    if (x.t === 'award') b = R.map(r => row(img(r[1]) + '<span class="r-w"><b>' + X(r[0]) + '</b><small>' + X(short(r[1])) + ', ' + X(r[2]) + '</small></span>', ' r-top')).join('');
    if (x.t === 'form') b = '<b>최근 다섯 경기</b>' + R.map(r => row(img(r[0]) + nx(X(short(r[0])), us(r[0])) + '<span class="r-f">' + [...r[1]].map(c => '<i class="r-' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</i>').join('') + '</span>')).join('');
    if (x.t === 'rank') b = '<b>예측 순위</b>' + R.map((r, i) => row(nx(r[0] === 'me' && i > 3 ? '' : i + 1, 'r-i') + (r[0] === 'me' ? nx('나', 'r-g r-us') : img(r[0]) + nx(X(W(r[0])[1]), 'r-g')) + nx(r[1] + '점'))).join('');
    if (x.t === 'paper') b = '<b class="r-pt">' + X(x.title) + '</b>' + R.map(r => '<div class="r-pr"><small>' + X(r[0]) + '</small>' + X(r[1]) + '</div>').join('');
    if (x.t === 'wheel') b = '<b>벌칙 룰렛</b><div class="r-wh" data-hit="' + x.hit + '">' + R.map((r, i) => '<span class="' + (i === x.hit ? 'r-on' : '') + '">' + X(r) + '</span>').join('') + '</div>';
    return '<div class="r-box">' + b + '</div>';
  }
  let prev = null;   // 같은 사람이 이어 말하면 이름을 한 번만
  function html(x, old) {
    const wrap = h => { const w = x.who || (old || x.by === '?' ? (x.by === '?' ? '익명' : W(x.by)[1]) : G.room.who(x.by)), id = x.by + w, same = prev === id; prev = id; return same ? '<div class="r-who r-same"><span></span><div>' + h + '</div></div>' : '<div class="r-who">' + av(x.by, x.face) + '<div><div class="r-nm">' + X(w) + (x.by === G.S.m.club ? ' <b>우리 팬</b>' : x.by === '?' ? '' : ' <i>' + X(short(x.by)) + '</i>') + '</div>' + h + '</div></div>'; };
    if (x.k === 'day' || x.k === 'sys') { prev = null; return '<p class="r-' + x.k + '">' + X(x.tx) + '</p>'; }
    if (x.k === 'card') { if (!x.by) { prev = null; return card(x); } return wrap(card(x)); }
    if (x.k === 'poll') { prev = null; const v = x.v, s = v ? v.reduce((a, o) => a + o[1], 0) || 1 : 1; return '<div class="r-box r-poll"><b>' + X(x.title) + '</b>' + (x.sub ? '<small>' + X(x.sub) + '</small>' : '') + (v || x.opts).map((o, i) => '<button type="button" data-vote="' + i + '"' + (v ? ' disabled' : '') + (v && x.pk === i ? ' class="r-pk"' : '') + '><i' + (v ? ' style="width:' + o[1] / s * 100 + '%"' : '') + '></i><span><em>' + X(v ? o[0] : o.tx) + '</em><b>' + (v ? o[1] + '표' : '') + '</b></span></button>').join('') + '</div>'; }
    const q = x.q ? '<span class="r-q"><small>' + X([x.q.when, x.q.who].filter(Boolean).join(' ')) + '</small>' + X(x.q.tx) + '</span>' : '';
    if (x.by === 'me') { prev = null; const n = !old && ST().mynick; return '<div class="r-me"><div>' + (n ? '<div class="r-nm">' + X(n) + '</div>' : '') + '<div class="r-bub' + (x.st ? ' r-stk' : '') + '">' + q + X(x.tx) + '</div></div></div>'; }
    return wrap('<div class="r-bub' + (x.del ? ' r-del' : '') + '"' + (old || x.del ? '' : ' tabindex="0" role="button"') + '>' + q + X(x.tx) + (x.tag ? '<span class="r-tag">' + X(x.tag) + '</span>' : '') + '</div>' + (x.re ? '<div class="r-re">' + x.re.map(r => '<button type="button" data-re="' + r[1] + '">' + X(r[0]) + ' ' + r[1] + '</button>').join('') + '</div>' : ''));
  }
  const node = h => { const n = document.createElement('div'); n.innerHTML = h; return n.firstElementChild; };
  function put(x, quiet) { const n = node(html(x)); n._x = x; G.cv.append(n); if (!quiet) { G.now.push(slim(G.S, x)); save(); if (x.t === 'wheel') spin(n.querySelector('.r-wh')); } if (x.k === 'sys' && x.name) { G.title = x.name; $('[data-nm]').textContent = x.name; } return n; }
  function spin(w) { const L = [...w.children], hit = +w.dataset.hit; if (calm()) return w.classList.add('r-end'); const N = L.length * 2 + hit; let k = 0; const f = () => { if (!w.isConnected) return; L.forEach((e, j) => e.classList.toggle('r-on', j === (k < N ? k % L.length : hit))); if (k++ < N) setTimeout(f, 70 + k * k * 1.4); else w.classList.add('r-end'); }; f(); }

  // 맨 아래를 보고 있을 때만 따라 내려간다. 위를 읽거나 손을 대고 있으면 자리를 건드리지 않는다
  const below = () => G.cv.scrollHeight - G.cv.clientHeight - G.cv.scrollTop;
  function low(jump) { if (jump === true) G.pin = true; if (!G.pin || G.hold) return; G.un = 0; $('[data-new]').hidden = true; G.cv.scrollTo({ top: G.cv.scrollHeight, behavior: jump === true || calm() ? 'auto' : 'smooth' }); }
  const seen = () => { if (G.pin && !G.hold) low(); else { G.un++; const b = $('[data-new]'); b.hidden = false; b.textContent = '새 말 ' + G.un + '개 보기'; } };
  function scrolls(g) {
    const c = g.cv; let was = 0; c.addEventListener('scroll', () => { if (G !== g) return; const y = c.scrollTop, b = below(); if (b <= 12) { g.pin = true; g.un = 0; $('[data-new]').hidden = true; } else if (y < was - 2) g.pin = false; was = y; }, { passive: true });
    c.addEventListener('touchstart', () => { g.hold = true; }, { passive: true }); ['touchend', 'touchcancel'].forEach(k => c.addEventListener(k, () => { g.hold = false; if (G === g && below() > 12) g.pin = false; }, { passive: true })); c.addEventListener('wheel', e => { if (e.deltaY < 0 && c.scrollTop > 0) g.pin = false; }, { passive: true });
    g.ro = new ResizeObserver(() => { if (G === g && g.pin && !g.hold) c.scrollTop = c.scrollHeight; }); g.ro.observe(c);
  }
  const typing = x => { $('[data-ty]').textContent = x ? (x.who || G.room.who(x.by)) + ' 님이 쓰는 중' : G.busy ? '다음 이야기는 내 AI가 쓰는 중' : ''; };
  function sub() { const s = ST(); $('[data-nm]').textContent = G.title; $('[data-sub]').textContent = tbl().length - (s.kicked || []).length + '명, ' + (s.known ? '감독님인 걸 들켰어요' : '의심 ' + Math.round(s.sus) + '%'); all('[data-gz]').forEach(i => { i.style.width = s.sus + '%'; }); }

  // ── 진행: 한 번에 한 이야기씩 ─────────────────────────────────────
  const SPEED = { s: 1.5, n: 1, q: .5, t: 1 }, slow = () => SPEED[G.S.pace] || 1, long = x => slow() * (x.k === 'card' ? 2600 : Math.max(1300, Math.min(3600, 850 + (x.tx || '').length * 70)));
  function stop() { if (!G) return; clearTimeout(G.tm); clearTimeout(G.vt); }
  const go = (f, ms) => { const g = G; clearTimeout(g.tm); g.tm = setTimeout(() => { if (G !== g) return; if (!g.el.isConnected) return drop(); if (!g.el.getClientRects().length) return go(f, 1500); f(); }, ms); };   // the phone is put away: nobody would read it
  const spent = x => { if (x._x) return; const k = x.kind || ''; G.pos = G.pos && G.pos.k === k ? { k, n: G.pos.n + 1 } : { k, n: 1 }; };
  const ops = h => { $('[data-ops]').innerHTML = h; }, btn = (a, t, c) => '<button type="button" ' + a + (c ? ' class="' + c + '"' : '') + '>' + t + '</button>', one = h => '<div class="r-o">' + h + '</div>';
  function next() {
    stop(); typing(); if (G.wait || G.paused) return; const x = G.Q[0]; if (!x) return end();
    if (x.k === 'm' && kicked(x.by)) { spent(G.Q.shift()); return next(); }
    if (x.kind && x.kind !== G.topic) { const first = G.topic == null; G.topic = x.kind; if (!first && !G.fast) { if (G.S.pace === 't') { G.stop = true; run(); return; } return go(next, 1800 * slow()); } }
    if (x.kind && x.kind !== G.label) { G.label = x.kind; prev = null; G.cv.append(node('<p class="r-tp">' + X(kindName(x.kind)) + '</p>')); }
    G.Q.shift();
    if (x.k === 'pick') { G.wait = x; G.fast = false; ops('<p>' + X(x.title) + '</p>' + one(x.opts.map((o, i) => btn('data-pick="' + i + '"', X(o.tx), o.quiet ? 'r-qt' : '')).join('')).replace('r-o', 'r-o r-pk4')); low(); return; }
    if (x.k === 'poll') { const n = put(x, true); n._p = x; seen(); G.wait = x; G.fast = false; ops(one(btn('data-skip', '투표 안 하고 보기', 'r-qt'))); return; }
    put(x); spent(x); seen(); sub();
    if (G.fast) { if (G.Q[0] && G.Q[0].kind === G.topic) return go(next, 60); G.fast = false; run(); return go(next, 1200); }
    const n = G.Q[0]; if (n && n.kind === G.topic && n.k === 'm' && n.by !== 'me' && !kicked(n.by)) typing(n); go(next, long(x));
  }
  function run() { ops(one(G.stop ? btn('data-go', '다음 이야기', 'r-y') : btn('data-hold', G.paused ? '이어서 보기' : '잠깐 멈추기', 'r-qt') + btn('data-fast', '이 이야기 바로 보기', 'r-qt'))); }
  function end() { if (!G.ended) { G.ended = true; save(); } sub(); typing(); const N = due(G.d, G.S); ops(N.length ? one(btn('data-next', N[0] === 1 ? '새 시즌 첫날 보기' : N[0] === 2 ? '시즌 마지막 날 보기' : N[0] === 'back' ? '이 세이브의 방으로 가기' : '새 라운드 보기, ' + md(N[N.length - 1].to), 'r-y')) : '<p>' + (G.S.m.sp.type === 'end' ? '새 시즌이 시작되면 승격한 팀 팬들과 다시 모여요.' : '다음 라운드가 끝나면 또 모여요. 그동안 말을 걸어도 돼요.') + '</p>'); }
  function pollEnd(b, pk) { const x = b._p; b._p = null; const v = x.opts.map((o, k) => [o.tx, o.n + (k === pk ? 1 : 0)]), s = v.reduce((a, o) => a + o[1], 0); all('.r-poll').filter(q => q === b).forEach(() => b.querySelectorAll('button').forEach((e, k) => { e.disabled = true; if (pk == null) return; e.classList.toggle('r-pk', k === pk); e.querySelector('i').style.width = v[k][1] / s * 100 + '%'; e.querySelector('b').textContent = v[k][1] + '표'; })); G.now.push(slim(G.S, { k: 'poll', title: x.title, kind: x.kind, v: pk == null ? v.map(o => [o[0], 0]) : v, pk })); spent(x); }
  function vote(b, i) { const x = b._p; if (!x || G.wait !== x) return; G.wait = null; pollEnd(b, i); G.Q.unshift(...tail(x.done(i), x.kind)); run(); next(); }
  const tail = (L, k) => L.map(x => { x._x = 1; if (k) x.kind = k; return x; });   // 원래 대본에 없던 말: 자리를 셀 때 뺀다
  function choose(i) { const x = G.wait, L = tail(x.opts[i].run(), x.kind); G.wait = null; spent(x); G.Q.unshift(...L); sub(); run(); next(); }
  const offPoll = () => { const b = all('.r-poll').filter(b => b._p).pop(); if (b) pollEnd(b); };
  // 내 행동이 만든 말을 지금 이야기 사이에 끼운다
  function inject(out, mine) {
    stop(); const held = G.wait; (mine || []).forEach(x => put(x)); low(true); sub(); G.paused = G.stop = false; out = tail(out, G.topic); if (held) { G.wait = null; if (held.k === 'poll') offPoll(); else out.push(held); } G.Q.unshift(...out); G.ended = false; run(); next();
  }
  const doing = out => { shut(); const m = []; while (out[0] && (out[0].by === 'me' || out[0].k === 'sys')) m.push(out.shift()); inject(out, m); };

  // ── 말하기 ────────────────────────────────────────────────────
  function setReply(x) { G.reply = x || null; const r = $('[data-rp]'); r.hidden = !x; if (x) { r.querySelector('span').innerHTML = '<b>' + X(x.who || G.room.who(x.by)) + '에게 답장</b>' + X(x.tx); $('[data-say]').focus(); } }
  const recent = () => [...G.cv.children].map(n => n._x).filter(x => x && x.k === 'm').slice(-12).map(x => (x.by === 'me' ? '나' : x.who || G.room.who(x.by)) + ': ' + x.tx).join('\n');
  const hitOf = t => tbl().map(x => x.t).find(k => t.includes(short(k)) || t.includes(k) || t.includes(W(k)[1]));
  function talk(t, to) {
    t = t.trim(); if (!t) return; shut(); const rp = G.reply, by = to || (rp && rp.by !== '?' && rp.by !== 'me' ? rp.by : null), when = md(G.S.m.R[G.i][1]), mine = { k: 'm', by: 'me', tx: t, rd: G.i }; if (rp) mine.q = { who: rp.who || G.room.who(rp.by), tx: rp.tx, when }; setReply();
    const base = () => { act().said(by || hitOf(t), t); return G.room.reply(t, G.i, G.S.m.gen.sp, by); }, g = G, E = Y.mods.fanroome.AI; if (!aiOn() || G.asked) return inject(base(), [mine]);
    const rc = recent(), room = G.room, p = E.asked(room, G.i, G.S.m.gen.sp, t, rc, by && room.who(by)); inject([], [mine]); request(p.tx, a => { if (G !== g || g.room !== room) return; let L = null; try { L = a && E.answer(room, g.i, p.w, t, a, { who: '나', tx: t, when }, rc); } catch (e) { } inject(L || base()); });
  }

  // ── AI: 라운드마다 한 번, 그리고 내가 직접 쓴 말에. 비서가 답을 기다리는 동안에는 묻지 않는다 ───────
  const A = () => Y.mods.ai, able = () => !!(A() && A().can(G.d)), aiOn = () => able() && G.S.ai !== 0 && (!Y.aiFeat || Y.aiFeat('room', G.d)) && !(Y.matchOn && Y.matchOn()), wait = {};
  const cut = tx => { const i = tx.indexOf('\n\n'); return [tx.slice(0, i) + '\n아래 자료 끝에 적힌 JSON 모양 그대로 답해.', tx.slice(i + 2)]; };
  function hook() { const a = A(); if (a && a.onDone && !a.onDone.fanroom) a.onDone.fanroom = (d, id, o) => { if (wait[id]) return wait[id](o); const S = !G && read(d); if (S && S.m && S.m.ask && S.m.ask.id === id) { S.m.ans = { ks: S.m.ask.ks, o }; U.saveJson(key(d), S); } }; }
  function request(tx, cb) {   // 직접 쓴 말 하나. 80초 안에 안 오면 기본 대사
    const id = 'fanroom.m.' + Date.now().toString(36), [t, b] = cut(tx), g = G; let fin = 0; const f = o => { if (fin++) return; delete wait[id]; g.asked = 0; if (G === g) { typing(); cb(o); } }; g.asked = 1; wait[id] = f; hook(); g.ids.add(id); setTimeout(() => f(null), 80000); A().ask(G.d, id, t, b, '단톡방 답장', () => !fin && G === g && aiOn()); $('[data-ty]').textContent = '팬들이 읽는 중';
  }
  function write() {
    const g = G, M = g.S.m; clearTimeout(g.ai); if (g.ended || M.ans || !aiOn()) return aiBtn(); const a = A(), E = Y.mods.fanroome.AI;
    if (M.ask && M.ask.t > Date.now() - 240000 && !g.late) { g.busy = 1; aiBtn(); } else {
      if (!a.worldIdle()) { g.ai = setTimeout(() => { if (G === g) write(); }, 5000); return aiBtn(); }
      const ks = [...new Set(g.Q.map(x => x.kind).filter(Boolean))], T = E.topics(g.Q).filter(t => t.k !== g.topic && !ks.slice(0, 2).includes(t.k)); if (T.length < 2 || M.auto) return aiBtn(); M.auto = 1;   // once a round: changing the tone does not ask again
      const p = E.prompt(g.room, g.i, M.gen.sp, T, kindName), [t, b] = cut(p.tx); M.ask = { id: 'fanroom.r.' + hash(M.id + M.i + M.gen.sp).toString(36) + Date.now().toString(36), ks: T.map(x => x.k), t: Date.now() }; save(); hook(); a.ask(g.d, M.ask.id, t, b, '리그 팬 단톡방', () => G === g && g.S.m === M && !!M.ask && aiOn()); g.busy = 1; aiBtn();
    }
    const id = M.ask.id, fin = o => { delete wait[id]; if (G !== g || g.S.m !== M || !M.ask || M.ask.id !== id || o && !aiOn()) return; clearTimeout(g.ai); g.busy = 0; aiBtn(); if (!o) return typing(); M.ans = { ks: M.ask.ks, o }; arrive(); }; wait[id] = fin; g.ids.add(id); g.ai = setTimeout(() => fin(null), 240000);
  }
  function arrive() { const g = G, M = g.S.m, a = M.ans; if (!a || a.rp || !g.room) return; const on = new Set([...g.now.map(x => x.kind), g.topic, g.wait && g.wait.kind]), ks = a.ks.filter(k => !on.has(k)); try { g.Q = weave(g.S, g.room, g.Q, ks.length === a.ks.length ? null : ks); if (!a.rp) part(ks); } catch (e) { Y.diag('fanroom.ai', e); a.rp = a.rp || []; } save(); }
  // 답이 늦어 몇 이야기가 이미 시작됐으면: 처음 대본으로 맞춰 본 뒤 남은 이야기만 바꾼다
  function part(ks) { const g = G, M = g.S.m, R2 = engine(g.S), o = R2.round(M.i, M.gen.sp, M.gen.off), L = weave(g.S, R2, o.items, ks); if (!M.ans.rp) { M.ans.rp = []; return; } if (R2.state().aim) ST().aim = R2.state().aim; M.ans.rp.forEach(k => { const at = g.Q.findIndex(x => x.kind === k); if (at < 0) return; const n = L.filter(x => x.kind === k), src = g.Q.filter(x => x.kind === k); n.forEach((x, j) => { if (x.k === 'pick' || x.k === 'poll') { const s = src.find(q => q.k === x.k && q.title === x.title); if (s) n[j] = s; } }); g.Q = [...g.Q.slice(0, at), ...n.filter(x => x.k !== 'pick' || src.includes(x)), ...g.Q.slice(at).filter(x => x.kind !== k)]; }); }
  function aiBtn() { const b = $('[data-ai]'), on = aiOn(); b.hidden = !able(); b.className = 'r-ait' + (on ? ' r-on' : '') + (on && G.busy ? ' r-bz' : ''); b.setAttribute('aria-pressed', on); b.textContent = on && G.busy ? '내 AI가 쓰는 중' : on ? '내 AI가 말하는 중' : '내 AI로 말하기'; $('[data-tgb]').classList.toggle('r-aion', !b.hidden && on); if (!G.wait && !G.Q.length) typing(); }
  function flip() { if (Y.aiFeat && !Y.aiFeat('room', G.d)) return toast('설정의 ‘AI가 하는 일’에서 리그 팬 단톡방을 켜면 쓸 수 있어요'); G.S.ai = G.S.ai === 0 ? 1 : 0; save(); if (G.S.ai) { G.S.m.auto = 0; toast('팬들이 쓰는 동안 기본 대사로 이어 가요'); write(); } else { G.busy = 0; clearTimeout(G.ai); toast('기본 대사로 돌아왔어요'); } aiBtn(); }
  function toast(m) { const n = $('[data-ts]'), g = G; n.textContent = m; n.hidden = false; clearTimeout(g.tt); g.tt = setTimeout(() => { n.hidden = true; }, 3600); }

  // ── 아래에서 올라오는 창들 ──────────────────────────────────────────
  function sheet(h) { $('[data-ts]').hidden = true; const s = $('[data-sheet]'); s.firstElementChild.innerHTML = '<button type="button" class="r-rd r-x" data-shut aria-label="닫기">' + sv(IC.x) + '</button>' + h; s.firstElementChild.scrollTop = 0; s.hidden = false; }
  const shut = () => { $('[data-sheet]').hidden = true; }, li = (a, b, s, ic) => '<button type="button" ' + a + '>' + (ic || '') + '<b>' + X(b) + '</b><span>' + X(s) + '</span></button>', ls = (h, c) => '<div class="r-ls' + (c || '') + '">' + h + '</div>';
  function panel() {
    const s = ST(); sheet('<h2>말이 올라오는 속도</h2><div class="r-seg">' + [['s', '천천히'], ['n', '보통'], ['q', '빠르게'], ['t', '눌러서']].map(([k, t]) => btn('data-pace="' + k + '" aria-pressed="' + (G.S.pace === k) + '"', t, G.S.pace === k ? 'r-on' : '')).join('') + '</div><p>한 번에 한 이야기씩 나와요. ‘눌러서’는 다음 이야기를 누를 때까지 기다려요.</p><h2>감독님인 걸 들킬 확률</h2><div class="r-gz"><i data-gz style="width:' + s.sus + '%"></i></div><p>대답에 따라 오르내려요. 다 차면 방 이름이 바뀌고 모두 감독님을 알아봐요.</p><h2>방에 있는 팬</h2><div class="r-mm">' + tbl().map(t => btn('data-fan="' + X(t.t) + '"', img(t.t) + '<span class="r-g">' + X(G.room.who(t.t)) + '<small>' + X(short(t.t)) + ', ' + Y.mods.fanroome.ARCH[W(t.t)[2]] + '</small></span>')).join('') + '</div><h2>대화 종류</h2><p class="r-f0">누르면 그 이야기를 끄고 켜요. 다시 켠 이야기는 다음 라운드부터 나와요.</p><div class="r-ks">' + Y.mods.fanroome.KIND.map(([n, L]) => '<h3>' + n + '</h3><div>' + L.map(([k, t]) => btn('data-k="' + k + '" aria-pressed="' + !G.S.off[k] + '"', t, G.S.off[k] ? 'r-no' : k === G.topic && !G.ended ? 'r-now' : '')).join('') + '</div>').join('') + '</div>' + (able() ? '<h2>내 AI</h2><p class="r-f0">켜 두면 방을 열었을 때 라운드마다 한 번 팬들의 말을 새로 써요. 내가 쓴 말도 알아들어요. 늦거나 안 되면 기본 대사로 이어 가요.</p>' : '') + '<p>점수와 순위는 세이브 기록이고, 팬과 팬들의 말은 지어낸 거예요.</p>');
  }
  function fan(t) {
    if (t === '?') return sheet('<h2>익명</h2><p>누군지는 아무도 몰라요.</p>'); const m = W(t), s = ST(), r = tbl().by[t], head = n => '<div class="r-pf">' + '<span class="r-av">' + img(t, 'r-ai') + '</span><div><b>' + X(n) + '</b><span>' + X(t) + ' 팬' + (r ? ', ' + r.pos + '위 ' + r.p + '점' : '') + '</span></div></div>';
    if (!r) return sheet(head(m[1]) + '<p>지금은 다른 리그에 있어요. 다시 만나면 예전에 한 말을 그대로 기억해요.</p>'); const p = s.preds.filter(x => x.by === t).pop(), pen = s.pens[t], b = s.bets.find(x => x.a === t || x.b === t), v = act().rel(t), E = Y.mods.fanroome, PN = id => G.room.PEN.find(x => x.id === id).n, dl = (a, c) => '<span>' + a + '</span><b>' + X(c) + '</b>', mine = t === G.S.m.club;
    sheet(head(G.room.who(t)) + '<p>' + E.ARCH[m[2]] + '. ' + E.ARCHNOTE[m[2]] + '</p><div class="r-dl">' + (mine ? '' : dl('나와의 사이', v < -1 ? '단단히 삐쳤어요' : v < 0 ? '조금 삐쳤어요' : v > 1 ? '아주 친해요' : v > 0 ? '친해지는 중이에요' : '아직 서먹해요')) + dl('예측 점수', (s.pts[t] || 0) + '점') + (p ? dl('다음 예측', p.tx) : '') + (b ? dl('걸린 내기', short(b.a === t ? b.b : b.a) + '전, ' + PN(b.pen)) : '') + (pen ? dl('지금 벌칙', PN(pen.id)) : '') + '</div>' + (mine ? '' : '<div class="r-bt">' + btn('data-talk="' + X(m[0]) + ' 요즘 잘하네"', '칭찬하기') + btn('data-talk="' + X(m[0]) + ' 또 못 이기겠네"', '놀리기') + btn('data-talk="' + X(m[0]) + ' 다음 경기 이길 수 있어?"', '예측 묻기') + '</div><div class="r-bt">' + btn('data-dm="' + X(t) + '"', '1:1 대화') + (kicked(t) ? btn('data-inv="' + X(t) + '"', '다시 부르기') : btn('data-kick="' + X(t) + '"', '내보내기', 'r-rdt')) + '</div>'));
  }
  function msg(x) { G.sel = x; const o = x.by === 'me' || x.by === '?'; sheet('<div class="r-qt2"><b>' + X(x.by === 'me' ? '나' : x.who || G.room.who(x.by)) + '</b>' + X(x.tx) + '</div>' + (o ? '' : '<div class="r-rx">' + ['ㅋㅋ', '최고', '우우'].map(e => btn('data-rx="' + e + '"', e)).join('') + '</div>') + ls((o ? '' : li('data-rep', '답장하기', '이 말에 이어서 말해요')) + li('data-pin', '박제하기', '시즌 끝 헛소리상 후보가 돼요') + (o || x.by === G.S.m.club ? '' : li('data-dm="' + X(x.by) + '"', '1:1로 말 걸기', '단톡방보다 솔직해요')))); }
  const stk = () => act().STK.map(([t, h, f]) => [t, h, !!f({ ...ST() })]);
  const F = {
    plus() { sheet('<h2>무엇을 할까요?</h2>' + ls(li('data-act="bet"', '내기 걸기', '이길 팀을 고르고 상대 팬과 붙어요') + li('data-act="poll"', '투표 만들기', '질문을 고르거나 직접 써요') + li('data-act="stk"', '이모티콘', stk().filter(x => x[2]).length + '개 모았어요') + (ST().known ? li('data-act="deny"', '감독 아니라고 우기기', '믿어 줄 사람이 있을지도 몰라요') : li('data-act="tell"', '감독이라고 밝히기', '방 이름이 바뀌고 모두가 알아봐요')))); },
    bet() { const c = G.room.ctx(G.i), L = G.bets = [...new Map(tbl().map(t => c.next(t.t)).filter(g => g && g.h !== G.S.m.club && g.a !== G.S.m.club && !(ST().my || []).some(b => b.g === g.id)).map(g => [g.id, g])).values()].sort((a, b) => a.d < b.d ? -1 : 1).slice(0, 8); sheet('<h2>어느 팀이 이길까요?</h2><p class="r-f0">이기면 상대 팬에게 벌칙을 주거나 봐줄 수 있어요. 지면 내 별명이 바뀌고, 비기면 없던 일이 돼요.</p>' + (L.length ? L.map((g, i) => '<div class="r-bg">' + (i && L[i - 1].d === g.d ? '' : '<small>' + md(g.d) + '</small>') + '<div>' + btn('data-bet="' + i + '|h"', img(g.h) + nx(X(short(g.h)), 'r-g')) + btn('data-bet="' + i + '|a"', img(g.a) + nx(X(short(g.a)), 'r-g')) + '</div></div>').join('') : '<p>지금 내기를 걸 수 있는 경기가 없어요. 우리 경기와 이미 건 경기는 빠져요.</p>')); },
    poll() { const a = tbl(), at = k => a[Math.min(a.length - 1, Math.round(k * (a.length - 1)))], P = G.polls = [['올해 우승은 누구?', a.slice(0, 4).map(t => short(t.t))], ['다음 라운드에 제일 크게 질 팀은?', [at(.05), at(.35), at(.65), at(1)].map(t => short(t.t))], ['이 방에서 제일 시끄러운 사람은?', [at(0), at(.2), at(.5), at(.8)].map(t => G.room.who(t.t))], ['경기 볼 때 뭐 먹어?', ['치킨', '떡볶이', '아무것도 못 먹는다', '상대 팀 눈물']]]; sheet('<h2>투표 만들기</h2>' + ls(P.map((p, i) => li('data-poll="' + i + '"', p[0], p[1].join(', '))).join('')) + '<h2>직접 쓰기</h2><form class="r-pfm" data-pf><input name="q" maxlength="40" placeholder="질문" aria-label="질문" autocomplete="off"><input name="a" maxlength="20" placeholder="답 하나" aria-label="첫 번째 답" autocomplete="off"><input name="b" maxlength="20" placeholder="답 둘" aria-label="두 번째 답" autocomplete="off"><button class="r-y">올리기</button></form>'); },
    stk() { sheet('<h2>이모티콘</h2><p class="r-f0">방에서 무슨 일이 생길 때마다 하나씩 늘어요.</p><div class="r-sk">' + stk().map(([t, h, f], i) => '<button type="button" data-stk="' + i + '"' + (f ? '' : ' disabled') + '><span class="r-stk">' + X(t) + '</span><small>' + (f ? '보내기' : X(h) + ' 받아요') + '</small></button>').join('') + '</div>'); },
    tell() { doing(act().tell()); }, deny() { doing(act().deny()); },
    rooms() { const s = ST(), M = G.S.m, rm = t => '<i>' + img(t, 'r-ai') + '</i>'; sheet('<h2>방 목록</h2>' + ls(li('data-shut', G.title, '팀마다 한 명씩, 지금 이 방이에요', rm(M.club)) + li('data-sec', '우리 팬 몰래 방', M.sp.type === 'new' ? '새 시즌 작전을 짜요' : '우리 팬 넷이 단톡방에서는 못 하는 말을 해요', rm(M.club)) + Object.keys(s.dm || {}).filter(t => s.dm[t].length).map(t => li('data-dm="' + X(t) + '"', W(t)[1], s.dm[t][s.dm[t].length - 1].tx, rm(t))).join('') + G.S.old.map((o, i) => li('data-old="' + i + '"', '지난 방, ' + (o.div || '다른 리그'), o.sea + ' 시즌에 떠난 방이에요', rm(o.club))).join(''), ' r-rm') + '<h2>모아 보기</h2>' + ls(li('data-hall', '박제함', (s.hall || []).length + '개') + li('data-king', '예측 왕', kingTx()))); },
    hall() { const H = ST().hall || []; sheet('<h2>박제함</h2><p class="r-f0">크게 빗나간 말과 내가 박제한 말이 쌓여요. 시즌 마지막 날 여기서 올해의 헛소리상을 뽑아요.</p>' + (H.length ? H.map((h, i) => '<div class="r-hl">' + (h.by === 'me' ? '' : img(h.by)) + '<div><b>' + X(h.who) + '</b> <small>' + md((G.S.m.R[h.rd] || ['', ''])[1]) + '</small><p>' + X(h.tx) + '</p><small>' + X(h.why || '') + '</small></div>' + btn('data-unpin="' + i + '" aria-label="박제에서 빼기"', '빼기') + '</div>').reverse().join('') : '<p>아직 비어 있어요. 단톡방에서 말을 누르면 박제할 수 있어요.</p>')); },
    king() { const L = kingL(); sheet('<h2>예측 왕</h2><p class="r-f0">점수까지 맞히면 3점, 승, 무, 패만 맞히면 1점이에요.</p>' + (L.length ? card({ t: 'rank', rows: L.slice(0, 10) }) : '<p>라운드가 하나 지나면 점수가 생겨요.</p>')); }
  };
  const kingL = () => Object.entries(ST().pts || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]), kingTx = () => { const L = kingL(); return L.length ? '지금 1위는 ' + (L[0][0] === 'me' ? '나' : W(L[0][0])[1]) + ', ' + L[0][1] + '점' : '아직 맞힌 사람이 없어요'; };

  // ── 단톡방 위에 겹쳐 여는 방: 몰래 방, 1:1, 지난 방 ─────────────────────
  function openV(o) { shut(); if (!G.ov) { G.ov = { was: G.paused }; if (!G.ended && !G.wait) G.paused = true; clearTimeout(G.tm); } clearTimeout(G.vt); Object.assign(G.ov, { to: null, busy: 0 }, o); $('[data-ov]').hidden = false; $('[data-on]').textContent = o.title; $('[data-os]').textContent = o.sub; $('[data-oc]').innerHTML = ''; $('[data-oo]').innerHTML = ''; $('[data-of]').hidden = !o.to; prev = null; (o.past || []).forEach(x => vput(x, true)); prev = null; vlow(); }
  const vput = (x, old) => $('[data-oc]').append(node(html(x, old))), vlow = () => { $('[data-oc]').scrollTop = 1e6; }, vops = (p, L) => { $('[data-oo]').innerHTML = L.length ? (p ? '<p>' + X(p) + '</p>' : '') + one(L.join('')) : ''; vlow(); }, vback = () => vops('', [btn('data-back', '단톡방으로 돌아가기', 'r-qt')]);
  function vplay(items, then) { const v = G.ov, L = items.slice(), g = G, c = $('[data-oc]'), y = $('[data-oy]'); clearTimeout(G.vt); v.busy = 1; const f = () => { if (G !== g || g.ov !== v) return; const x = L.shift(); if (!x) { v.busy = 0; y.textContent = ''; if (then) then(); return; } const at = c.scrollHeight - c.clientHeight - c.scrollTop < 60; vput(x); if (at || x.by === 'me') vlow(); const n = L[0]; y.textContent = n && n.k === 'm' && n.by !== 'me' ? (n.who || G.room.who(n.by)) + ' 님이 쓰는 중' : ''; g.vt = setTimeout(f, L.length ? long(x) * .8 : 500); }; f(); }
  function closeV() { if (!G.ov) return false; clearTimeout(G.vt); const w = G.ov.was; G.ov = null; prev = null; $('[data-ov]').hidden = true; G.paused = w; sub(); save(); if (!G.wait) { if (G.ended) end(); else { run(); if (!w) next(); } } return true; }
  function secret() { const s = act().secret(), n = s.shown || 0; openV({ title: '우리 팬 몰래 방', sub: '우리 팬 4명, 리그 단톡방에는 비밀', past: s.items.slice(0, n) }); const f = G.ov.go = () => { s.shown = s.items.length; save(); if (s.targets) vops('다음 라운드에 누구를 놀리러 갈까요?', s.targets.map(t => btn('data-raid="' + X(t) + '"', X(short(t)) + ' 팬'))); else if (s.spy) vops('이 방에 스파이가 있대요. 누구 같아요?', act().SEC.slice(1).map((n, k) => btn('data-spy="' + (k + 1) + '"', X(n)))); else vback(); }; vplay(s.items.slice(n), f); }
  const DM = [['praise', '칭찬하기', '너희 팀 요즘 진짜 잘하더라'], ['tease', '놀리기', '너희 요즘 왜 그래'], ['secret', '비밀 묻기', '단톡방에 못 한 말 있어?'], ['fear', '다음 경기 속마음 묻기', '다음 경기 솔직히 어때?'], ['conf', '감독이라고 털어놓기', '사실 나 감독이야. 비밀 지켜 줘']], dmo = () => { save(); vops('', DM.filter(d => d[0] !== 'conf' || !ST().known).map(d => btn('data-dk="' + d[0] + '"', d[1]))); };
  function dm(t) { const L = (ST().dm || {})[t] || [], gone = !tbl().by[t]; openV({ title: W(t)[1], sub: short(t) + ' 팬과 1:1', to: gone ? null : t, past: L.map(m => ({ k: 'm', by: m.by, tx: m.tx, face: t })) }); if (gone) return vback(); if (!L.length) { const o = act().dm(t, 'hi', ''); vplay([{ k: 'm', by: t, face: t, tx: o[o.length - 1].tx }], dmo); } else dmo(); }
  function say1(kind, tx) {
    const v = G.ov, t = v.to, mine = [{ k: 'm', by: 'me', tx }]; if (!t) return; if (!kind) kind = /감독/.test(tx) && /나|사실|제가/.test(tx) ? 'conf' : /비밀|속마음/.test(tx) ? 'secret' : /다음|무서|이길/.test(tx) ? 'fear' : /졌|못|왜 그래|꼴찌|별로|한심/.test(tx) ? 'tease' : /잘|최고|멋|대단|축하|부럽|응원/.test(tx) ? 'praise' : /안녕|하이|ㅎㅇ/.test(tx) ? 'hi' : 'any'; vops('', []);
    if (!aiOn() || G.asked || kind === 'conf') return vplay([...mine, ...act().dm(t, kind, tx)], dmo); const E = Y.mods.fanroome.AI, room = G.room, g = G, p = E.asked(room, G.i, G.S.m.gen.sp, tx, (ST().dm[t] || []).slice(-10).map(m => (m.by === 'me' ? '나' : room.who(t)) + ': ' + m.tx).join('\n'), null, t); vplay(mine); v.busy = 1;
    request(p.tx, a => { if (g.room !== room) return; let L = null; try { L = a && E.answer(room, g.i, p.w, tx, a, undefined, ''); } catch (e) { } L = L && L.filter(m => m.by === t); if (L && L.length) { const s = ST(); (s.dm[t] = s.dm[t] || []).push({ by: 'me', tx }, ...L.map(m => ({ by: t, tx: m.tx }))); } else L = act().dm(t, kind, tx); if (G.ov === v && v.to === t) vplay(L, dmo); else save(); });
  }
  function oldRoom(i) { const o = G.S.old[i]; openV({ title: o.div || '지난 방', sub: o.sea + ' 시즌, 읽기만 할 수 있어요', past: [...o.L, { k: 'sys', tx: '새 방으로 옮기면서 보관된 방이에요' }] }); vback(); }

  // ── 누르기 ────────────────────────────────────────────────────
  function click(e) {
    e.stopPropagation(); const b = e.target.closest('button'), d = b ? b.dataset : {}; if (!G) return;
    if (!b) { if (!$('[data-tg]').hidden && !e.target.closest('[data-tg]')) return tg(false); if (e.target.matches('[data-sheet]')) return shut(); const m = e.target.closest('.r-bub[role]'), n = m && m.closest('.r-who,.r-me'); if (n && n.parentNode === G.cv && n._x) msg(n._x); return; }
    if ('back' in d) return Y.mods.phone && !G.ov && $('[data-sheet]').hidden ? Y.mods.phone.back() : back();
    if ('tgb' in d) return tg($('[data-tg]').hidden); if (!b.closest('[data-tg]')) tg(false);
    if (!G.room) return; const S = G.sel;
    if ('rooms' in d) return F.rooms(); if ('menu' in d) return panel(); if ('plus' in d) return F.plus(); if ('ai' in d) return flip(); if ('shut' in d) return shut(); if ('new' in d) return low(true);
    if ('rep' in d) { shut(); return setReply(S); } if ('rpx' in d) return setReply(); if ('pin' in d) return doing(act().pin(S));
    if (d.rx) { const n = [...G.cv.querySelectorAll('.r-who')].find(n => n._x === S); if (n) n.querySelector('.r-bub').insertAdjacentHTML('afterend', '<div class="r-re"><span class="r-on">' + d.rx + ' 나</span></div>'); shut(); return inject(act().react(S, d.rx)); }
    if (d.act) return F[d.act](); if (d.bet) { const [i, k] = d.bet.split('|'), g = G.bets[i]; return doing(act().bet(g, g[k])); } if (d.poll) { const p = G.polls[d.poll]; return doing(act().poll(p[0], p[1])); } if (d.stk) return doing(act().sticker(+d.stk)); if (d.kick) return doing(act().kick(d.kick)); if (d.inv) return doing(act().invite(d.inv));
    if (d.dm) return dm(d.dm); if ('sec' in d) return secret(); if (d.old) return oldRoom(+d.old); if ('hall' in d) return F.hall(); if ('king' in d) return F.king(); if (d.unpin) { act().unpin(+d.unpin); save(); return F.hall(); }
    if (d.raid) { vops('', []); return vplay(act().raid(d.raid), G.ov.go); } if (d.spy) { vops('', []); return vplay(act().spy(+d.spy), G.ov.go); } if (d.dk) { if (!G.ov.busy) say1(d.dk, DM.find(x => x[0] === d.dk)[2]); return; }
    if (d.sp) { tg(false); return spice(d.sp); } if (d.pick) { if (G.wait) choose(+d.pick); return; } if ('skip' in d) { offPoll(); G.wait = null; run(); return next(); } if (d.vote) return vote(b.closest('.r-poll'), +d.vote);
    if ('fast' in d) { G.fast = true; G.paused = G.stop = false; run(); return next(); } if ('go' in d) { G.stop = false; run(); return next(); } if ('hold' in d) { G.paused = !G.paused; run(); if (G.paused) { stop(); typing(); } else next(); return; }
    if ('next' in d) return begin(); if (d.pace) { G.S.pace = d.pace; G.stop = false; save(); panel(); if (!G.wait && !G.ended && !G.paused) { run(); next(); } return; }
    if (d.k) { const o = G.S.off; if (o[d.k]) delete o[d.k]; else { o[d.k] = 1; if (d.k !== G.topic) G.Q = G.Q.filter(x => x.kind !== d.k); } save(); const p = $('[data-sheet]').firstElementChild, y = p.scrollTop; panel(); p.scrollTop = y; return; }
    if (d.fan) return fan(d.fan); if (d.talk) { const t = b.closest('[data-sheet]').querySelector('[data-dm]'); return talk(d.talk, t && t.dataset.dm); } if (d.re) { const on = b.classList.toggle('r-on'); b.textContent = b.textContent.replace(/\d+$/, +d.re + (on ? 1 : 0)); }
  }
  // 말투를 바꾸면 이 라운드를 새 말투로 다시 본다. 내가 한 일(박제, 1:1, 친한 정도)은 그대로
  function spice(k) { const S = G.S, M = S.m; if (S.sp === k) return; S.sp = k; seg(); if (G.ended) { save(); return toast('다음 라운드부터 ' + SP[k] + '으로 이야기해요'); } const s = ST(), keep = {}; ['my', 'dm', 'rel', 'kicked', 'pins', 'polls', 'told', 'known', 'sus', 'name', 'rx', 'kicks', 'acts'].forEach(q => { if (s[q] != null) keep[q] = s[q]; }); const H = (s.hall || []).filter(h => h.rd === M.i && h.why === '내가 박제함'); stop(); G.room = null; Object.assign(M, { gen: { sp: k, off: { ...S.off } }, cu: null, pos: null, now: [], ans: null, ask: null, fin: 0 }); show(); const n = JSON.parse(JSON.stringify(ST())); Object.assign(n, JSON.parse(JSON.stringify(keep))); n.hall = [...(n.hall || []), ...H]; G.room.restore(n); sub(); save(); toast('이 라운드를 ' + SP[k] + '으로 다시 보여요'); }
  const seg = () => all('[data-sp]').forEach(b => { const on = b.dataset.sp === G.S.sp; b.classList.toggle('r-on', on); b.setAttribute('aria-pressed', on); if (on) { const t = $('[data-tgb]'); t.dataset.v = G.S.sp; t.querySelector('span').textContent = SP[G.S.sp]; } });
  const tg = on => { $('[data-tg]').hidden = !on; $('[data-tgb]').setAttribute('aria-expanded', !!on); };   // 말투와 내 AI 는 작은 단추 하나에 모은다
  function submit(e) {
    e.preventDefault(); e.stopPropagation(); if (!G || !G.room) return; const f = e.target, i = f.querySelector('input'), v = i.value.trim();
    if ('pf' in f.dataset) { const q = f.elements.q, a = f.elements.a, b = f.elements.b, z = [q, a, b].find(x => !x.value.trim()); return z ? z.focus() : doing(act().poll(v, [a.value.trim(), b.value.trim()])); }
    if (!v) return; if ('of' in f.dataset) { if (G.ov && !G.ov.busy) { i.value = ''; say1(null, v); } } else { i.value = ''; talk(v); }
  }

  // ── 여닫기 ────────────────────────────────────────────────────
  const loads = (L, ok, no) => { const n = L.shift(); if (!n) return ok(); if (Y.mods[n]) return loads(L, ok, no); Y.loadMod(n, () => loads(L, ok, no), no); };
  const NOTE = (h, p) => '<div class="r-nt"><b>' + h + '</b><p>' + p + '</p></div>';
  function draw(el, d) {
    if (G && G.el.parentNode === el) { if (key(G.d) !== key(d)) { drop(); el.textContent = ''; return draw(el, d); } G.d = d; if (!G.room) begin(); else { if (G.ended && !G.ov) end(); aiBtn(); } return; }
    if (G) drop(); css(); const n = document.createElement('div'); n.id = 'frRoom';
    n.innerHTML = '<div class="r-hd"><button type="button" class="r-rd" data-back aria-label="메시지로 돌아가기">' + sv(IC.back) + '</button><button type="button" class="r-nmb" data-rooms aria-label="방 목록 열기"><h1><span data-nm>' + NAME + '</span>' + sv(IC.down) + '</h1><p data-sub></p></button><button type="button" class="r-sp" data-tgb aria-expanded="false" aria-label="말투 고르기"><i></i><span></span>' + sv(IC.down) + '</button><button type="button" class="r-rd" data-menu aria-label="방 설정">' + sv(IC.menu) + '</button></div>'
      + '<div class="r-tg" data-tg hidden><p>말투</p><div class="r-seg">' + Object.keys(SP).map(k => '<button type="button" data-sp="' + k + '">' + SP[k] + '</button>').join('') + '</div><button type="button" data-ai class="r-ait" hidden>내 AI</button></div><div class="r-cv" data-cv tabindex="-1"></div><div class="r-mid"><button type="button" class="r-new" data-new hidden></button><p data-ty></p></div>'
      + '<div class="r-ft"><div data-ops></div><div class="r-rp" data-rp hidden><span></span><button type="button" data-rpx aria-label="답장 취소">' + sv(IC.x) + '</button></div><form class="r-in" data-in><button type="button" data-plus class="r-p" aria-label="내기, 투표, 이모티콘">' + sv(IC.plus) + '</button><input data-say autocomplete="off" maxlength="80" placeholder="단톡방에 말하기" aria-label="단톡방에 말하기"><button aria-label="보내기">' + sv(IC.up) + '</button></form></div>'
      + '<section class="r-ov" data-ov aria-label="다른 방" hidden><div class="r-hd"><button type="button" class="r-rd" data-back aria-label="단톡방으로 돌아가기">' + sv(IC.back) + '</button><div class="r-nmb"><h1><span data-on></span></h1><p data-os></p></div><span></span></div><div class="r-cv" data-oc></div><div class="r-mid"><p data-oy></p></div><div class="r-ft"><div data-oo></div><form class="r-in r-one" data-of hidden><input autocomplete="off" maxlength="80" placeholder="메시지" aria-label="1:1로 말하기"><button aria-label="보내기">' + sv(IC.up) + '</button></form></div></section><p class="r-ts" data-ts role="status" hidden></p><div class="r-sh" data-sheet hidden><div></div></div>';
    el.append(n); G = { el: n, d, S: read(d), cv: n.querySelector('[data-cv]'), Q: [], now: [], pin: true, un: 0, ended: true, ids: new Set() }; const g = G; scrolls(g); n.addEventListener('click', click); n.addEventListener('submit', submit);
    n.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('.r-bub')) e.target.click(); if (e.key !== 'Escape') e.stopPropagation(); });
    n.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG') return; const s = document.createElement('i'); s.textContent = i.parentNode.dataset.l; i.replaceWith(s); }, true); seg(); $('.r-ft').hidden = true;
    loads(['fanroomt', 'fanroome', 'roundrev'], () => { if (G === g) begin(); }, () => { if (G === g) g.cv.innerHTML = NOTE('방을 불러오지 못했어요', '뒤로 갔다가 다시 열어 주세요.'); });
  }
  function begin() {
    const S = G.S; try { sync(G.d, S); } catch (e) { Y.diag('fanroom.sync', e); if (S.m) S.m = null; try { sync(G.d, S); } catch (x) { S.m = null; } }
    if (!S.m) { G.cv.innerHTML = NOTE((over(G.d) ? '새 시즌 ' : '') + (!over(G.d) && rowsOf(G.d).some(r => +r.played) ? '다음 라운드를 기다리는 중' : '첫 라운드를 기다리는 중'), '리그 경기가 한 라운드 끝나면 팀마다 팬이 한 명씩 들어와서 떠들기 시작해요.'); $('.r-ft').hidden = true; $('[data-menu]').style.visibility = 'hidden'; return; }
    show(); save();
  }
  function show() {
    const g = G, S = g.S, M = S.m; Object.assign(g, { i: M.i, wait: null, ended: false, fast: false, stop: false, paused: false, topic: null, label: null, reply: null, busy: 0, pos: M.pos, now: M.now || [], ov: null, asked: 0, title: ((M.now || []).filter(x => x.name).pop() || { name: M.name0 }).name }); $('.r-ft').hidden = false; $('[data-menu]').style.visibility = ''; $('[data-rp]').hidden = true; shut(); g.room = engine(S);
    try { g.Q = script(S, g.room); } catch (e) { Y.diag('fanroom.script', e); M.pos = null; M.cu = null; M.ans = null; M.now = []; g.pos = null; g.now = M.now; g.room = engine(S); g.Q = script(S, g.room); }
    const cv = g.cv; cv.innerHTML = ''; prev = null; M.log.forEach(([t, L]) => { const D = node('<details class="r-lg"><summary><b>' + X(t) + '</b><small>지난 이야기 ' + L.filter(x => x.k === 'm').length + '마디</small></summary></details>'); D.addEventListener('toggle', () => { if (D.open && D.children.length < 2) { prev = null; L.forEach(x => D.append(node(html(x, true)))); prev = null; } }); cv.append(D); });
    let k = null; g.now.forEach(x => { if (x.kind && x.kind !== k) { k = x.kind; prev = null; cv.append(node('<p class="r-tp">' + X(kindName(k)) + '</p>')); } const n = node(html(x, true)), b = n.querySelector('.r-bub:not(.r-del)'); if (b) { b.setAttribute('role', 'button'); b.tabIndex = 0; } n._x = x.by && !x.who && x.by !== 'me' && x.by !== '?' ? { ...x, who: W(x.by)[1] } : x; cv.append(n); });
    if (k) g.topic = g.label = k; if (M.ans && !M.ans.rp) arrive(); cv.querySelectorAll('.r-who,.r-me,.r-box,.r-sys').forEach(n => n.classList.add('r-st')); sub(); low(true); run(); aiBtn(); if (M.fin && !g.Q.length) { g.ended = true; end(); } else go(next, g.now.length ? 500 : 250); write();
  }
  function back() { if (!G || !G.room) return false; if (!$('[data-tg]').hidden) { tg(false); return true; } if (!$('[data-sheet]').hidden) { shut(); return true; } return closeV(); }
  function drop(b) { if (!G || b && !b.contains(G.el)) return; stop(); clearTimeout(G.ai); clearTimeout(G.tt); G.ids.forEach(id => delete wait[id]); if (G.ro) G.ro.disconnect(); save(true); G = null; }

  function css() {
    if (document.getElementById('frCss')) return; const c = document.createElement('style'), P = '#frRoom '; c.id = 'frCss';
    // 칸마다 #frRoom 을 앞에 붙여서 앱의 다른 모양이 섞이지 않게 한다
    const R = `{--ink:#fff;--on:#fff;--hot:#ff6b4a;--good:#4fd08c;--bad:#ff8074;position:absolute;inset:0;padding-top:4px;display:flex;flex-direction:column;background:var(--bg);color:var(--ink);font:400 16px/1.45 Pretendard,"Segoe UI","Malgun Gothic",sans-serif;letter-spacing:0;word-break:keep-all;overflow-wrap:anywhere;text-align:left;color-scheme:dark}
*{box-sizing:border-box;min-width:0;margin:0;padding:0;-webkit-tap-highlight-color:transparent}
button{all:unset;box-sizing:border-box;min-width:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
button:disabled{cursor:default}
button:focus-visible{outline:2px solid var(--act);outline-offset:2px}
input:focus-visible{outline:2px solid var(--act);outline-offset:2px}
[data-cv]:focus{outline:none}
[hidden]{display:none!important}
i{font-style:normal}
em{font-style:normal}
b{font-weight:700;color:inherit}
h1{font:700 17px/1.25 inherit;font-family:inherit;color:inherit}
h2{font:700 18px/1.3 inherit;font-family:inherit;color:inherit;margin:24px 0 10px}
p{font:inherit;color:inherit}
svg{fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;display:block;width:21px;height:21px}
.r-hd{display:grid;grid-template-columns:38px minmax(0,1fr) auto 38px;align-items:center;gap:4px;padding:0 10px 7px;flex:none;border-bottom:1px solid var(--ln)}
.r-hd h1{font-size:17px;font-weight:700;display:flex;align-items:center;gap:3px;line-height:1.25}
.r-hd h1 span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-hd h1 svg{width:16px;height:16px;flex:none;color:var(--mut)}
.r-hd p{font-size:13px;line-height:1.3;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-nmb{min-height:42px;display:flex;flex-direction:column;justify-content:center}
.r-sp{display:flex;align-items:center;gap:5px;height:32px;padding:0 8px 0 12px;border-radius:16px;background:var(--pn2);font-size:14px;font-weight:600;white-space:nowrap}
.r-sp svg{width:16px;height:16px;margin-left:-2px}
.r-sp i{display:none;width:7px;height:7px;border-radius:50%;background:var(--good)}
.r-sp.r-aion i{display:block}
.r-sp[data-v=h]{background:#7d2413}
.r-sp[data-v=s]{background:#27523a}
.r-rd{width:38px;height:38px;border-radius:50%;display:grid;place-items:center}
.r-rd:hover{background:var(--pn2)}
.r-x{background:var(--pn2)}
.r-tg{position:absolute;z-index:4;right:12px;top:54px;width:min(300px,calc(100% - 24px));padding:12px 14px 14px;border-radius:20px;background:var(--pn2);box-shadow:0 12px 34px #000a,inset 0 0 0 1px var(--ln)}
.r-tg p{font-size:13px;color:var(--mut);margin:0 0 7px 2px}
.r-seg{flex:1;display:flex;background:var(--pn);border-radius:99px;padding:3px}
.r-seg button{flex:1;text-align:center;height:34px;line-height:34px;border-radius:99px;font-size:15px;font-weight:600;color:var(--mut)}
.r-seg .r-on{background:#636366;color:var(--ink)}
.r-seg .r-on[data-sp=h]{background:var(--hot);color:#230700}
.r-seg .r-on[data-sp=s]{background:#cfe3d4;color:#10241a}
.r-ait{display:block;width:100%;height:38px;line-height:38px;margin-top:9px;text-align:center;border-radius:99px;background:var(--pn);color:var(--mut);font-size:15px;font-weight:600;white-space:nowrap}
.r-ait.r-on{background:var(--ac);color:var(--on)}
.r-ait.r-bz{animation:frBz 1.4s infinite}
.r-cv{flex:1;overflow-y:auto;position:relative;padding:4px 12px 16px;overscroll-behavior:contain;scrollbar-width:none}
.r-cv>*{margin-top:13px}
.r-cv>.r-same{margin-top:3px}
.r-cv>.r-who,.r-cv>.r-me,.r-cv>.r-box,.r-cv>.r-sys{animation:frIn .28s ease-out}
.r-cv>.r-st{animation:none}
.r-mid{position:relative;flex:none;height:22px}
.r-mid p{font-size:13px;line-height:22px;color:var(--mut);padding:0 18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-new{position:absolute;bottom:28px;left:50%;transform:translateX(-50%);min-height:44px;line-height:44px;padding:0 20px;border-radius:99px;background:var(--ac);color:var(--on);font-weight:700;font-size:15px;white-space:nowrap;box-shadow:0 6px 20px #000a;z-index:2}
.r-tp{width:fit-content;padding:3px 13px;border-radius:99px;background:var(--pn);color:var(--mut);font-size:13px}
.r-cv>.r-tp{margin:18px auto 0}
.r-lg{border:0;border-radius:16px;background:var(--pn)}
.r-lg summary{list-style:none;cursor:pointer;padding:10px 15px;min-height:44px}
.r-lg summary::-webkit-details-marker{display:none}
.r-lg summary b{display:block;font-size:15px}
.r-lg summary small{color:var(--mut);font-size:13px}
.r-lg[open]{background:none}
.r-lg>:not(summary){margin-top:12px}
.r-lg>.r-same{margin-top:4px}
.r-day{width:fit-content;max-width:92%;padding:6px 14px;border-radius:99px;background:var(--pn);color:var(--mut);font-size:13px;text-align:center;margin-left:auto;margin-right:auto}
.r-sys{width:fit-content;max-width:92%;padding:6px 14px;border-radius:16px;background:var(--pn);color:var(--ink);font-size:13px;text-align:center;margin-left:auto;margin-right:auto}
.r-who{display:grid;grid-template-columns:36px minmax(0,1fr);gap:8px}
.r-av{width:36px;height:36px;border-radius:50%;background:var(--pn2);display:grid;place-items:center;overflow:hidden;font-weight:800;flex:none;text-align:center}
.r-ai{width:78%;height:78%;display:grid;place-items:center}
.r-cr{width:22px;height:22px;flex:none;display:grid;place-items:center}
.r-cr i{width:22px;height:22px;border-radius:50%;background:#636366;font-size:12px;line-height:22px;text-align:center;font-weight:700}
.r-ai img,.r-cr img,.r-bl img{max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain;display:block}
.r-ai i,.r-bl i{font-weight:800}
.r-nm{font-size:13px;line-height:1.35;font-weight:600;color:var(--ink);margin:0 0 3px 2px}
.r-nm i{font-weight:400;color:var(--mut)}
.r-nm b{color:var(--act)}
.r-bub{max-width:94%;width:fit-content;padding:7px 13px;border-radius:18px;border-top-left-radius:6px;background:var(--pn2)}
.r-bub[role]{cursor:pointer}
.r-bub:focus-visible{outline:2px solid var(--act);outline-offset:2px}
.r-same .r-bub{border-top-left-radius:19px}
.r-me{display:flex;justify-content:flex-end}
.r-me>div{max-width:80%}
.r-me .r-bub{background:var(--ac);color:var(--on);border-radius:19px;border-bottom-right-radius:6px;max-width:none;margin-left:auto}
.r-me .r-nm{text-align:right;margin:0 4px 3px 0;color:var(--act)}
.r-me .r-q{background:#0003}
.r-me .r-q small{color:#fff}
.r-del{color:var(--mut);background:none;border:1px solid var(--ln)}
.r-q{display:block;margin-bottom:7px;padding:8px 11px;border-radius:12px;background:#0004;font-size:14px;line-height:1.35}
.r-q small{display:block;font-size:13px;color:var(--act)}
.r-tag{display:block;width:fit-content;margin-top:7px;padding:4px 10px;border-radius:8px;background:#0004;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
.r-re{display:flex;gap:5px;margin:4px 0 0 4px}
.r-re button,.r-re span{padding:3px 10px;min-height:28px;border-radius:99px;background:var(--pn);border:1px solid var(--ln);font-size:13px;color:var(--mut)}
.r-re .r-on{border-color:var(--act);color:var(--act)}
.r-bub.r-stk,.r-stk{display:inline-block;padding:9px 16px;border-radius:14px;background:#e9e2cf;color:#1b1a17;font-weight:900;font-size:21px;line-height:1.2;transform:rotate(-3deg);border:3px solid #1b1a17;box-shadow:0 0 0 3px #e9e2cf}
.r-box{width:100%;max-width:316px;padding:12px 13px;border-radius:19px;background:var(--pn)}
.r-box>b{display:block;margin-bottom:8px}
.r-row{display:flex;align-items:center;gap:9px;padding:5px 0;font-size:15px}
.r-g{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-n{font-variant-numeric:tabular-nums;font-weight:700;white-space:nowrap}
.r-i{width:20px;color:var(--mut);text-align:center;font-variant-numeric:tabular-nums;flex:none}
.r-us{color:var(--act);font-weight:700}
.r-rt{text-align:right}
.r-fx{flex:none;width:62px}
.r-w{flex:1}
.r-w b,.r-w small{display:block}
.r-w small{color:var(--mut);font-size:14px}
.r-top{align-items:flex-start}
.r-ac{color:var(--act)}
.r-cut{border-top:2px dashed var(--bad)}
.r-res{max-width:none}
.r-res .r-row{display:grid;grid-template-columns:minmax(0,1fr) 22px 46px 22px minmax(0,1fr);gap:7px;padding:3px 0}
.r-res .r-row>:first-child{text-align:right}
.r-res .r-n{text-align:center}
.r-bar{flex:1;height:10px;border-radius:9px;background:var(--pn2);overflow:hidden;position:relative}
.r-bar i{position:absolute;inset:0 auto 0 0;background:var(--ac)}
.r-bar i:first-child{background:#1f4a7d}
.r-f{white-space:nowrap}
.r-f i{display:inline-block;width:20px;height:20px;border-radius:6px;font-weight:700;font-size:13px;line-height:20px;text-align:center;margin-left:3px;background:#3a3d42}
.r-f .r-W{background:var(--good);color:#04200f}
.r-f .r-L{background:var(--bad);color:#2b0500}
.r-ch{display:flex;align-items:center;gap:16px;max-width:none;background:#33290f}
.r-bl{width:70px;height:70px;flex:none;display:grid;place-items:center;font-size:30px}
.r-ch b{font-size:23px;line-height:1.2;display:block}
.r-ch div span{color:#e2cf9f;font-size:16px}
.r-sm .r-bl{width:46px;height:46px}
.r-sm b{font-size:18px}
.r-sm div span{font-size:15px}
.r-sw{max-width:none;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.r-sw b{display:block;margin-bottom:4px}
.r-off{color:var(--mut)}
.r-off img{filter:grayscale(1);opacity:.6}
.r-box .r-pt{font-size:20px;font-weight:900;padding-bottom:8px;border-bottom:3px double var(--mut)}
.r-pr{padding:7px 0;border-bottom:1px solid var(--ln);line-height:1.4}
.r-pr:last-child{border:0;padding-bottom:0}
.r-pr small{display:block;color:var(--act);font-size:13px;font-weight:700}
.r-wh{display:grid;gap:5px}
.r-wh span{padding:8px 12px;border-radius:11px;background:var(--pn2);font-size:15px;color:var(--mut)}
.r-wh .r-on{background:var(--ac);color:var(--on);font-weight:700}
.r-poll small{display:block;color:var(--mut);font-size:13px;margin:-6px 0 8px}
.r-poll button{display:block;position:relative;width:100%;min-height:44px;padding:10px 13px;margin-top:6px;border-radius:13px;background:var(--pn2);overflow:hidden;font-size:15px}
.r-poll button i{position:absolute;inset:0 auto 0 0;width:0;background:#636366;transition:width .5s}
.r-poll button span{position:relative;display:flex;justify-content:space-between;gap:10px}
.r-poll button b{white-space:nowrap}
.r-poll .r-pk{font-weight:700}
.r-poll .r-pk i{background:#1f5596}
.r-ft{flex:none;padding:9px 12px 4px;background:var(--pn);border-top:1px solid var(--ln);}
.r-ft>div:not(:empty){padding-bottom:8px}
.r-ft>div>p{font-size:14px;color:var(--mut);margin:0 2px 7px}
.r-ft>div>p:last-child{margin-bottom:0}
.r-o{display:flex;flex-wrap:wrap;gap:7px}
.r-o:not(.r-pk4) button{flex:1;text-align:center}
.r-pk4{display:grid;grid-template-columns:1.2fr 1fr}
.r-pk4 button{display:grid;place-items:center;text-align:center;line-height:1.25}
.r-pk4 button:first-child:nth-last-child(odd){grid-column:1/-1}
.r-o button{padding:6px 10px;min-height:36px;border-radius:13px;background:var(--pn2);font-size:14px;font-weight:600;border:1px solid var(--ln)}
.r-o .r-y{background:var(--ac);color:var(--on);font-weight:700}
.r-o .r-qt{background:none;color:var(--mut);font-weight:500}
.r-in{display:grid;grid-template-columns:36px minmax(0,1fr) 38px;gap:6px;align-items:center}
.r-in.r-one{grid-template-columns:minmax(0,1fr) 38px}
.r-in input{all:unset;box-sizing:border-box;min-width:0;height:40px;border-radius:20px;border:1px solid var(--ln);background:var(--bg);color:var(--ink);font-size:16px;padding:0 16px}
input::placeholder{color:var(--mut)}
.r-in button{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:var(--ac);color:var(--on)}
.r-in .r-p{width:36px;background:none;color:var(--ink)}
.r-ft .r-rp{display:flex;align-items:center;gap:8px;padding:0 0 8px 6px;font-size:14px;color:var(--mut)}
.r-rp span{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-left:3px solid var(--act);padding-left:10px}
.r-rp b{display:block;color:var(--act)}
.r-rp button{width:42px;height:42px;display:grid;place-items:center}
.r-rp svg{width:18px;height:18px}
.r-ov{position:absolute;inset:0;z-index:4;background:var(--bg);display:flex;flex-direction:column}
.r-ov .r-hd{border-bottom:1px solid var(--ln)}
.r-ts{position:absolute;left:18px;right:18px;top:106px;z-index:6;padding:12px 16px;border-radius:15px;background:#f5f5f4;color:#17181a;font-size:15px;text-align:center;box-shadow:0 8px 30px #000a}
.r-nt{margin:34% 14px 0;text-align:center;color:var(--mut)}
.r-cv>.r-nt{margin-top:34%}
.r-nt b{display:block;font-size:19px;color:var(--ink);margin-bottom:6px}
.r-sh{position:absolute;inset:-42px 0 -26px;z-index:5;background:#000a;display:flex;align-items:flex-end}
.r-sh>div{width:100%;max-height:84%;overflow:auto;background:var(--pn);border-radius:32px 32px 42px 42px;padding:20px 18px 40px;scrollbar-width:none}
.r-x{position:sticky;top:0;float:right;margin:-6px -4px 8px 8px;z-index:1}
.r-x+h2{margin-top:0}
.r-sh p{color:var(--mut);font-size:14px;margin-top:8px}
.r-sh .r-f0{margin:-4px 0 12px}
.r-sh .r-box{max-width:none}
.r-ls{display:grid;gap:7px;clear:both}
.r-ls button{padding:11px 15px;min-height:56px;border-radius:15px;background:var(--pn2)}
.r-ls b{display:block}
.r-ls button>span{display:block;color:var(--mut);font-size:14px;line-height:1.35}
.r-rm button{display:grid;grid-template-columns:40px minmax(0,1fr);column-gap:13px;align-items:center}
.r-rm button>i{grid-row:1/3;width:40px;height:40px;display:grid;place-items:center}
.r-rm .r-ai{width:36px;height:36px}
.r-rm b{align-self:end;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-rm button>span{align-self:start;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r-qt2{padding:12px 15px;border-left:3px solid var(--act);background:#0004;border-radius:4px 14px 14px 4px;margin:2px 52px 14px 0}
.r-qt2 b{display:block;font-size:14px;color:var(--act)}
.r-rx{display:flex;gap:8px;margin-bottom:10px;clear:both}
.r-rx button{flex:1;height:50px;line-height:50px;border-radius:15px;background:var(--pn2);text-align:center;font-weight:800;font-size:17px}
.r-bg{margin-top:12px;clear:both}
.r-bg small{color:var(--mut);font-size:13px}
.r-bg div{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:4px}
.r-bg button{display:flex;align-items:center;gap:9px;padding:0 12px;height:48px;border-radius:14px;background:var(--pn2);font-weight:700}
.r-pfm{display:grid;grid-template-columns:1fr 1fr;gap:8px;clear:both}
.r-pfm input{all:unset;box-sizing:border-box;min-width:0;height:46px;border-radius:14px;border:1px solid var(--ln);background:var(--pn);color:var(--ink);padding:0 15px}
.r-pfm input:first-child{grid-column:1/3}
.r-pfm button{grid-column:1/3;height:48px;line-height:48px;border-radius:14px;background:var(--ac);color:var(--on);font-weight:700;text-align:center}
.r-sk{display:grid;grid-template-columns:1fr 1fr;gap:18px 10px;clear:both}
.r-sk button{display:flex;flex-direction:column;align-items:center;gap:10px;padding:14px 4px 10px;text-align:center}
.r-sk small{font-size:13px;color:var(--mut)}
.r-sk .r-stk{font-size:18px}
.r-sk button:disabled .r-stk{background:#2a2d31;color:#8b9097;border-color:#454950;box-shadow:none}
.r-hl{display:flex;gap:11px;align-items:flex-start;padding:13px 0;border-top:1px solid var(--ln)}
.r-hl>div{flex:1}
.r-hl .r-cr{margin-top:2px}
.r-hl p{margin:2px 0;color:var(--ink);font-size:16px}
.r-hl small{color:var(--mut);font-size:13px}
.r-hl button{min-height:42px;line-height:42px;padding:0 10px;color:var(--mut);font-size:14px;white-space:nowrap}
.r-gz{height:12px;border-radius:9px;background:var(--pn2);overflow:hidden}
.r-gz i{display:block;height:100%;background:var(--hot);transition:width .4s}
.r-mm{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}
.r-mm button{display:flex;gap:10px;align-items:center;padding:7px 4px;font-size:14px;line-height:1.3}
.r-mm small{display:block;color:var(--mut);font-size:13px;overflow:hidden;text-overflow:ellipsis}
.r-ks h3{font-size:14px;color:var(--mut);font-weight:600;margin:12px 0 6px}
.r-ks div{display:flex;flex-wrap:wrap;gap:6px}
.r-ks button{padding:9px 13px;min-height:40px;border-radius:99px;background:var(--pn2);font-size:14px;font-weight:600}
.r-ks .r-no{background:none;box-shadow:inset 0 0 0 1px var(--ln);color:#8b9097;text-decoration:line-through}
.r-ks .r-now{background:var(--ac);color:var(--on)}
.r-pf{display:flex;gap:16px;align-items:center}
.r-pf .r-av{width:72px;height:72px;font-size:26px}
.r-pf b{font-size:20px;display:block;line-height:1.25}
.r-pf div>span{color:var(--mut);font-size:15px}
.r-pf+p{margin:14px 0;clear:both}
.r-dl{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;font-size:15px}
.r-dl span{color:var(--mut)}
.r-bt{display:flex;gap:8px;margin-top:14px}
.r-bt button{flex:1;min-height:48px;line-height:48px;border-radius:15px;background:var(--pn2);text-align:center;font-weight:700}
.r-bt .r-rdt{color:var(--bad)}`;
    c.textContent = R.split('\n').map(l => { const i = l.indexOf('{'); return l.slice(0, i).split(',').map(s => (P + s.trim()).trim()).join(',') + l.slice(i); }).join('\n') + '@keyframes frIn{from{opacity:0;transform:translateY(6px)}}@keyframes frBz{50%{opacity:.55}}@media(prefers-reduced-motion:reduce){#frRoom *{animation:none!important;transition:none!important}}';
    document.head.append(c);
  }


  Y.mods.fanroom = { last, draw, back, drop, _: { read, sync, step, finish, due, engine, script, key, state: () => G } };
})();
