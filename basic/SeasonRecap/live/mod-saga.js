/* 야고비 · 이어지는 이야기 (mod-saga.js, saga-v1; jacob 12-28 10:16 "1,4,5,6 ㄱ", 시안 5번)
 *   비서, 신문, 팬 채팅, 골 화면이 같은 이야기 하나를 기억한다. 골이 안 터지는 공격수, 한 번도 못 이긴 상대, 원정에서만 약한 팀, 기록까지 몇 골 안 남은 선수.
 *   한 번에 두 개까지. 한 경기 앞에서는 이야기마다 한 곳(비서 → 신문 → 채팅 차례)에서만 꺼낸다. 경기 기록에 있는 사실만 말한다.
 *   풀린 이야기는 그날 결과 창과 시즌 엔딩 크레딧에 한 줄로 남는다.
 * 저장 careerKey 'saga' { g: 다음 경기, on: [이야기], cnt: {이야기: 몇 번 꺼냈나}, end: [끝난 이야기] }. 채팅과 득점 카드는 이 저장만 읽는다(다른 창에서도 같게).
 * 하루에 한 번, 경기 밖에서만 계산한다. FM에 보내는 것 없음. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || !Y.mods || Y.mods.saga) return;
  const U = window.YG_COH(), nm = s => Y.cleanName(s || ''), sur = s => Y.lastName(nm(s)), day = s => String(s || '').slice(0, 10), jos = (w, a, b) => Y.jos(String(w), a, b);
  const KO = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'], ko = n => KO[n] || String(n), NTH = ['', '첫', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const PLACE = ['biseo', 'paper', 'chat'], MAX = 2;
  const key = d => U.careerKey(d, 'saga'), load = d => Object.assign({ g: '', on: [], cnt: {}, end: [] }, U.loadJson(key(d), null) || {}), save = (d, S) => U.saveJson(key(d), S);
  const gk = g => day(g.date) + '|' + nm(g.opp), real = c => !U.isFriendlyComp(c || '');
  const nextOf = d => { const g = Y.nextAny ? Y.nextAny(d) : (d.next || [])[0]; return g && g.opp && g.date && real(g.comp) && !g.friendly ? g : null; };
  const log = d => (U.recordMatches(d) || []).filter(m => m && m.date && m.res && real(m.comp) && !(d.club && m.club && nm(m.club) !== nm(d.club))).slice().sort((a, b) => a.date < b.date ? -1 : 1);
  const games = d => ((U.perfAll(d) || {}).games || []).filter(g => g && g.date && real(g.comp) && !g.multi && (g.ps || []).length).slice().sort((a, b) => a.date < b.date ? 1 : -1);   // newest first
  const out = (d, n) => (d.injuries || []).some(x => x && nm(x.player || x.name) === n) || (d.squad || []).some(p => p && nm(p.name) === n && (p.injured || p.suspended));
  const run = (L, ok) => { let n = 0; while (n < L.length && ok(L[L.length - 1 - n])) n++; return n; };

  // ── what is a story today: { k, t, w, n, p?, s (the last marks, oldest first), since }. Only for the match in front of us. ──
  function gather(d, g) {
    const A = [], L = log(d), P = games(d);
    // a forward whose goals stay away: at least three matches of half an hour or more
    (d.squad || []).forEach(p => {
      if (!p || !p.name || p.keeper || !/ST|CF|LW|RW|AM ?\(?[LR]|AML|AMR|SS/.test([p.pos, p.bestPos].join(' '))) return; const n = nm(p.name); if (out(d, n) || !(/ST|CF/.test(p.pos || '') || +p.goals >= 3)) return;
      let c = 0, r = 0, rn = 0, since = '', hit = false; for (const x of P) { const q = x.ps.find(y => nm(y.n) === n); if (!q) continue; if (q.g > 0) { hit = true; break; } if (q.m && q.m < 30) continue; c++; since = day(x.date); if (q.r > 0) { r += q.r; rn++; } }
      if (c >= 3 && (hit || !+p.goals || c >= 4)) A.push({ k: 'dry|' + n, t: 'dry', p: n, n: c, w: 52 + Math.min(10, c) * 4 + (/ST|CF/.test(p.pos || '') ? 8 : 0) + Math.min(8, +p.goals || 0), r: rn ? Math.round(r / rn * 100) / 100 : 0, since });
    });
    // an opponent we have met three times or more and never beaten
    const vs = L.filter(m => nm(m.opp) === nm(g.opp)); if (vs.length >= 3 && !vs.some(m => m.res === 'W')) A.push({ k: 'opp|' + nm(g.opp), t: 'opp', o: nm(g.opp), n: vs.length, d: vs.filter(m => m.res === 'D').length, w: 62 + vs.length * 4, s: vs.slice(-7).map(m => m.res), since: day(vs[0].date) });
    // only away: no league win in four away games or more, while home games are won
    if (g.league && !g.home) { const lg = m => m.lg === true || m.league === true, a = L.filter(m => lg(m) && !m.home && (!m.season || !d.season || m.season === d.season)), h = L.filter(m => lg(m) && m.home && (!m.season || !d.season || m.season === d.season)).slice(-5), n = run(a, m => m.res !== 'W'), hw = h.filter(m => m.res === 'W').length; if (n >= 4 && hw >= 2) A.push({ k: 'away|' + (d.season || ''), t: 'away', n, h: hw, hn: h.length, w: 54 + n * 4, s: a.slice(-7).map(m => m.res), since: day(a[a.length - n].date) }); }
    // a man close to a club record
    const T = Y.mods.tale; try { (T && T._ && T._.chases ? T._.chases(d) : []).forEach(c => { const left = c.rec - c.now, n = nm(c.by); if (c.kind !== 'p' || !/골|도움/.test(c.u) || left < 0 || left > 3 || !n || out(d, n)) return; A.push({ k: 'rec|' + c.id + '|' + n, t: 'rec', p: n, n: left, id: c.id, what: c.t, u: c.u, rec: c.rec, now: c.now, w: 78 - left * 5, since: '' }); }); } catch (_) { }
    return A.sort((a, b) => b.w - a.w);
  }

  // ── the same story in three voices ──
  function say(x, d) {
    const p = x.p ? sur(x.p) : '', n = x.n;
    if (x.t === 'dry') return { biseo: jos(p, '이', '가') + ' ' + ko(n) + ' 경기째 골이 없어요. ' + (n >= 6 ? '오래 기다린 만큼 한 골이면 흐름이 바뀔 수 있어요.' : x.r >= 6.8 ? '그래도 평점은 평균 ' + x.r.toFixed(1) + '이니 조금 더 믿어 봐도 돼요.' : n >= 5 ? '한 경기쯤 쉬게 해 주는 것도 방법이에요.' : '한 골이면 분위기가 달라질 수 있어요.'),
      paper: n >= 5 ? p + '의 발은 언제 녹을까' : p + ', ' + n + '경기째 침묵', chat: ['오늘은 제발 ' + p, n + '경기 0골 본인이 제일 답답하지', '그래도 ' + p + ' 빼지는 말자', p + ' 오늘 터진다에 한 표'] };
    if (x.t === 'opp') return { biseo: jos(x.o, '은', '는') + ' ' + ko(n) + ' 번 만나 아직 못 이긴 상대예요. ' + (x.d ? '그중 ' + ko(x.d) + ' 번은 비겼으니 멀리 있지는 않아요.' : '이번에는 연패를 끊을 기회예요.'),
      paper: x.o + ', 아직 한 번도 넘지 못한 벽', chat: [x.o + ' 한 번을 못 이겼네 여태', '오늘은 ' + x.o + ' 좀 잡자', n + '번 만나 0승 이제 때 됐다', '이 팀만 만나면 꼬인다'] };
    if (x.t === 'away') return { biseo: '리그 원정에서 ' + ko(n) + ' 경기째 못 이겼어요. 홈에서는 최근 ' + ko(x.hn) + ' 경기에서 ' + ko(x.h) + ' 번 이겼으니 힘이 모자란 건 아니에요.',
      paper: '집만 나서면 작아진다, 원정 ' + n + '경기 무승', chat: ['원정 ' + n + '경기째 승리가 없다', '집 나가면 왜 이러냐 우리', '오늘은 원정에서 좀 이기자', '원정 온 분들 고생 많다'] };
    const left = n ? n + x.u : '';
    return { biseo: jos(p, '이', '가') + ' ' + x.what + (n ? '까지 ' + left + ' 남았어요.' : '과 같아졌어요. 하나만 더하면 새 기록이에요.'), paper: n ? p + ', ' + x.what + '까지 ' + left : p + ', 하나면 새 역사', chat: n ? [p + ' 기록까지 ' + left + ' 남았다', '오늘 ' + p + ' 기록 볼 수 있나', p + '한테 공 좀 몰아줘라', '기록 나오면 울 것 같다'] : [p + ' 하나면 새 기록이다', '오늘 ' + p + ' 역사 쓰는 날', p + '한테 공 좀 몰아줘라', '기록 나오면 울 것 같다'] };
  }

  // ── how it ended: null = not known yet (the squad part of the read comes later), '' = it goes on ──
  function ending(d, x, r, P) {
    const o = nm(r.opp);
    if (x.t === 'dry') { const q = P && P.ps.find(y => nm(y.n) === x.p); return !P ? null : q && q.g > 0 ? sur(x.p) + ', ' + (x.n + 1) + '경기 만에 터졌다' : ''; }
    if (x.t === 'opp') return r.res === 'W' ? o + jos(o, '을', '를').slice(o.length) + ' ' + (NTH[x.n + 1] || x.n + 1) + ' 번째 만남에서 처음 이겼다' : '';
    if (x.t === 'away') return r.res === 'W' ? '원정 ' + (x.n + 1) + '경기 만에 이겼다' : '';
    const q = P && P.ps.find(y => nm(y.n) === x.p), v = q ? /도움/.test(x.u) ? q.a : q.g : 0; return !P ? null : v > x.n ? sur(x.p) + ', ' + x.what + ' 새 기록 ' + (x.now + v) + x.u : '';
  }

  let memo = '';
  function tick(d) {
    if (!d || !d.club || d.archive) return; try { if (Y.matchOn && Y.matchOn()) return; } catch (_) { }
    const g = nextOf(d), P = games(d), R = log(d), L = R[R.length - 1], sig = [key(d), d.club, d.gameDate, g ? gk(g) : '', L ? gk(L) + L.gf + L.ga : '', P[0] ? P[0].id : '', (d.injuries || []).length, Y.mods.tale ? 1 : 0].join('|'); if (sig === memo) return; memo = sig;
    const S = load(d), was = JSON.stringify(S), gd = day(d.gameDate), me = nm(d.club);
    if (S.c && S.c !== me) { S.g = ''; S.on = []; S.cnt = {}; } S.c = me;   // a new club starts its own stories
    // the match the stories were waiting for is over
    const r = S.g && R.find(m => gk(m) === S.g); if (r) {
      const p = P.find(x => day(x.date) === day(r.date) && nm(x.opp) === nm(r.opp)), late = gd && day(r.date) < gd && !p; let wait = false;
      S.on.forEach(x => { if (x.done) return; const t = ending(d, x, r, p); if (t === null && !late) { wait = true; return; } x.done = 1; S.cnt[x.k] = (S.cnt[x.k] || 0) + 1; if (t) { S.end.push({ c: me, s: d.season || '', d: day(r.date), o: nm(r.opp), t, k: x.t, n: x.n + 1, m: marks(x), from: x.since || '' }); delete S.cnt[x.k]; } });
      if (S.end.length > 60) S.end = S.end.slice(-60);
      if (wait) { if (JSON.stringify(S) !== was) save(d, S); return; }
    }
    if (g) {
      const now = gk(g), old = S.on.map(x => x.k), same = S.g === now, all = gather(d, g), pick = [];
      all.filter(x => old.includes(x.k)).concat(all.filter(x => !old.includes(x.k))).forEach(x => { if (pick.length < MAX && !pick.some(y => y.p && y.p === x.p || y.t === x.t)) pick.push(x); });
      const used = []; pick.forEach(x => { const o = same && S.on.find(y => y.k === x.k); let v = o ? o.v : PLACE[(S.cnt[x.k] || 0) % 3]; while (used.includes(v)) v = PLACE[(PLACE.indexOf(v) + 1) % 3]; used.push(v); x.v = v; x.said = say(x, d); });
      S.g = now; S.on = pick; Object.keys(S.cnt).forEach(k => { if (/^(dry|away)/.test(k) && !all.some(x => x.k === k)) delete S.cnt[k]; });
    } else if (r || !S.on.length) { S.g = ''; S.on = []; }
    if (JSON.stringify(S) !== was) save(d, S);
  }
  const mine = d => x => !x.c || x.c === nm(d.club);
  const marks = x => x.s ? x.s.slice(-6).join('') : 'O'.repeat(Math.min(6, x.n));

  function visible(d,g,S) {
    if (!g || S.g !== gk(g) || S.c && S.c !== nm(d.club)) return [];
    const q = Y.mods.oneq ? Y.mods.oneq.current(d) : U.loadJson(U.careerKey(d,'oneq'),null)?.q;
    return S.on.filter(x => !x.done && (!q || gk(q) !== S.g || !(x.p && nm(x.p) === nm(q.name) || x.o && nm(x.o) === nm(q.opp))));
  }
  const here = (d,g) => visible(d,g,load(d));
  Y.mods.saga = {
    tick,
    // one line for one place before this match ('next' = 비서), '' when the story is told somewhere else this time
    line(d, where, g) { tick(d); const x = here(d, g).find(y => y.v === (where === 'next' ? 'biseo' : where)); return x ? where === 'paper' ? x.said.paper : x.said.biseo : ''; },
    now: d => here(d, nextOf(d)),
    // what ended in this match (result window), and in a season (the credits)
    ended(d, g) { tick(d); return g ? load(d).end.filter(mine(d)).filter(x => x.d === day(g.date) && x.o === nm(g.opp)) : []; },
    season(d, s) { return load(d).end.filter(mine(d)).filter(x => x.s === s); },
    _: { gather, say, ending, load }
  };
})();
