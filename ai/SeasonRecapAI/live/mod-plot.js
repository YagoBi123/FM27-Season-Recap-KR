/* 야고비 6 — 재미 3탄 (mod-plot.js, jacob 12-05 "4개 시안 다 맘에든다 다듬어서 완벽하게")
   · 🎬 스토리 디렉터 · 오늘의 줄거리  (매치센터 › 다음 경기 맨 위 + 홈 '클럽하우스 소식' 버튼 하나)
       징크스 · 달력 전통 · 기록 추격 · 선수 서사 (mod-tale) + 라이벌 · 복수 · 기념 경기 · 데뷔 · 시즌 상황 중에서
       점수가 높은 것 최대 3줄. 경기가 끝나면 같은 카드 아래에 '결말'. 같은 이야기는 3경기 연속 나오지 않는다.
       신문 1면(mod-paper)이 1번 줄거리를 헤드라인으로 쓴다 (Y.mods.plot.voice).
   · 🧠 용병술 장부  (매치센터 › 지난 경기, 접힌 카드)
       교체 적중률 · 교체 골 관여 · 하프타임 뒤 바뀐 승점 · 전술(포메이션) 바꾼 경기 · 야고비로 보낸 교체(비서 추천).
   Reads only what 야고비 already keeps: the match log (recordMatches), the match archive (mcStore: line-ups with
   came-on minutes, goal events, formation), the club ledger (lgAll), table, squad, line-up, mod-tale's stories.
   Nothing is worked out during a live match; nothing is written to FM. News goes to the 🔔 알림함 only (no toast).
   Store: careerKey 'plot' (세이브 창고 moves it like any other career key) + careerKey 'subsent' (mod-subs log). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.plot) return;
  var esc = Y.esc;

  // ── helpers ──────────────────────────────────────────────
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function jo(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function md(s) { var p = String(s || '').slice(5, 10).split('-'); return p.length === 2 ? +p[0] + '/' + +p[1] : ''; }
  function isFriendly(c) { return /친선|friendly/i.test(String(c || '')); }
  function isLg(m) { return m.lg === true || m.league === true || (m.lg !== false && m.league !== false && /리그|league|division|championship|premier|챔피언십|프리미어|분데스|라리가|세리에|에레디비시/i.test(String(m.comp || '')) && !/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|shield|플레이오프|play-?off/i.test(String(m.comp || ''))); }
  function mlog(d) { try { var gd = String(d.gameDate || '').slice(0, 10), dated = /^\d{4}-\d\d-\d\d$/.test(gd); return (Y.recordMatches(d) || []).filter(function (m) { return m && m.date && m.res && (!m.club || m.club === d.club) && !isFriendly(m.comp) && !(dated && String(m.date).slice(0, 10) > gd); /* past-only-v1: a match dated after the game's date (an old save loaded again) is not a past meeting for a story; the record stays */ }); } catch (e) { return []; } }
  function mcl(d) { try { var J = d.clubJoined || ''; return (Y.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && !isFriendly(r.comp) && !(J && String(r.date).slice(0, 10) < J); }); } catch (e) { return []; } }   // club-join-v1: the old club's games are not this club's story
  function lgs(d) { try { return Y.lgAll ? Y.lgAll(d) || [] : []; } catch (e) { return []; } }
  function live(d) { try { if (Y.matchOn && Y.matchOn()) return true; } catch (e) { } var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); }
  function key(d, k) { return Y.careerKey(d, k || 'plot'); }
  var STC = { k: '', s: null };
  function store(d) { var k = key(d); if (STC.k === k && STC.s) return STC.s; var s = Y.loadJson(k, null); if (!s || typeof s !== 'object') s = {}; s.hist = s.hist || []; STC.k = k; STC.s = s; return s; }
  function save(d) { try { Y.saveJson(key(d), store(d)); } catch (e) { } }
  function tale() { return Y.mods && Y.mods.tale; }
  function gKey(g) { return g ? String(g.date || '').slice(0, 10) + '|' + g.opp : ''; }
  function me(d) { return (d.table || []).filter(function (r) { return r.mine; })[0] || null; }
  function rivalOf(d, opp) { try { var r = Y.rivalOf ? Y.rivalOf(d, opp) : null; return r && r.tier && r.tier !== 'area' ? r : null; } catch (e) { return null; } }
  function note(ic, t, s, go) { try { if (Y.onNote) Y.onNote(ic, t, s, go || ''); } catch (e) { } }
  function posIf(d, add) {   // where we would stand with `add` points (everybody else as the table has them now)
    var T = d.table || [], m = me(d); if (!m || T.length < 4) return 0; var mp = (+m.points || 0) + add, mg = (+m.gd || 0) + (add === 3 ? 1 : add === 0 ? -1 : 0), mf = (+m.gf || 0) + (add === 3 ? 1 : 0), p = 1;   // pos-one-v1: 다득점 too, as 경기 날 창 counts
    T.forEach(function (r) { if (r.mine) return; if ((+r.points || 0) > mp || ((+r.points || 0) === mp && ((+r.gd || 0) > mg || (+r.gd || 0) === mg && (+r.gf || 0) > mf))) p++; }); return p;
  }
  // plot-worst-v1 (블랙번 5/01 마지막 날: '지면 20위' while Portsmouth 51 · Southampton 50 could pass us with a win): the place a loss can
  // drop us to when every team within 3 points behind wins its own game
  function posWorst(d) { var T = d.table || [], m = me(d); if (!m || T.length < 4) return 0; var mp = +m.points || 0, mg = (+m.gd || 0) - 1, p = 1;
    T.forEach(function (r) { if (r.mine) return; var rp = +r.points || 0; if (rp > mp || (rp === mp && (+r.gd || 0) > mg) || rp + 3 >= mp) p++; }); return p; }
  function zoneAt(d, pos) { var r = (d.table || []).filter(function (x) { return +x.pos === pos; })[0]; return r && /releg|down/.test(r.zone || '') ? ' · 강등권' : ''; }
  // one shared look (prefix pl-): Opta-like rows, nothing animated
  var CSS = [
    '.stx-dir{padding:14px 16px 12px}.stx-hd{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:4px}.stx-hd h3{margin:0;font-size:16px;font-weight:800}',
    '.stx-k{font-size:11px;font-weight:800;letter-spacing:.08em;color:var(--acc-t,var(--acc))}.stx-m{margin-left:auto;color:var(--faint);font-size:12px;white-space:nowrap}',
    '.stx-rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));column-gap:28px}',
    '.stx-row{display:grid;grid-template-columns:24px minmax(0,1fr) 84px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--hair)}',
    '.stx-n{width:22px;height:22px;border-radius:50%;background:var(--soft);display:grid;place-items:center;font-size:12px;font-weight:800}',
    '.stx-t{min-width:0}.stx-t b{display:block;font-size:15px;line-height:1.35}.stx-t small{display:block;color:var(--faint);font-size:12px;margin-top:1px}',
    '.stx-tag{display:inline-block;font-size:11px;font-weight:800;border-radius:4px;padding:1px 6px;margin-right:6px;vertical-align:1px;background:var(--soft);color:var(--muted)}',
    '.stx-tag.rv{background:rgba(var(--uic1_13_2r, 239, 68, 68), .14);color:var(--bad)}.stx-tag.rc{background:rgba(var(--uic5_14_2r, 34, 197, 94), .14);color:var(--ok)}.stx-tag.ar{background:rgba(var(--uic10_12_2r, 139, 92, 246), .16);color:var(--uic10_12_2, #8b5cf6)}.stx-tag.ss{background:rgba(var(--uic3_16_2r, 234, 179, 8), .16);color:var(--warn)}.stx-tag.jx{background:rgba(var(--acc-rgb),.14);color:var(--acc-t,var(--acc))}',
    '.stx-tag.ar{color:var(--uic10_16_1, #c4b5fd)}.stx-tag.rv,.stx-no{color:var(--uic1_16_1, #fca5a5)}.stx-ok{color:var(--uic5_17_1, #86efac)}[data-theme="light"] .stx-tag.ar{color:var(--uic10_10_2, #6d28d9)}[data-theme="light"] .stx-tag.rv,[data-theme="light"] .stx-no{color:var(--uic1_10_2, #b91c1c)}[data-theme="light"] .stx-ok,[data-theme="light"] .stx-tag.rc{color:var(--uic5_9_1, #166534)}[data-theme="light"] .stx-tag.ss{color:var(--uic2_10_1, #854d0e)}',
    '.stx-pw{height:6px;border-radius:3px;background:var(--soft);position:relative}.stx-pw i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--acc)}.stx-pwl{font-size:11px;color:var(--faint);text-align:right;margin-top:3px;font-variant-numeric:tabular-nums}',
    '.stx-wait{font-size:13px;color:var(--faint);margin:6px 0 0}.stx-wait b{color:var(--ink);font-weight:600}',
    '.stx-vo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}.stx-vo div{background:var(--soft);border-radius:8px;padding:7px 10px;font-size:13px;min-width:0}.stx-vo em{display:block;font-style:normal;font-size:12px;color:var(--faint);font-weight:700;margin-bottom:1px}',
    '.stx-end{margin-top:12px;padding-top:8px;border-top:1px solid var(--line)}.stx-sub{font-size:12px;font-weight:800;color:var(--muted);margin:0 0 2px}',
    '.stx-e{display:grid;grid-template-columns:56px minmax(0,1fr);gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--hair);font-size:14px}.stx-e:first-of-type{border-top:0}',
    '.stx-e span{font-size:12px;font-weight:800;border-radius:4px;padding:2px 0;text-align:center}.stx-e small{color:var(--faint);font-size:12px;margin-left:4px}',
    '.stx-ok{background:rgba(var(--uic5_14_2r, 34, 197, 94), .15);color:var(--ok)}.stx-no{background:rgba(var(--uic1_13_2r, 239, 68, 68), .15);color:var(--bad)}.stx-nx{background:rgba(var(--acc-rgb),.14);color:var(--acc-t,var(--acc))}',
    '@container (max-width:620px){.stx-row{grid-template-columns:24px minmax(0,1fr)}.stx-row>div:last-child{display:none}.stx-vo{grid-template-columns:1fr}}',
    // 용병술 장부
    '.bs-kp{display:grid;grid-template-columns:92px repeat(4,minmax(0,1fr));gap:8px;margin-bottom:10px}',
    '.bs-gr{border-radius:10px;background:linear-gradient(160deg,rgba(var(--acc-rgb),.30),rgba(var(--acc-rgb),.10));display:grid;place-items:center;text-align:center;padding:6px}.bs-gr b{display:block;font-size:32px;font-weight:900;line-height:1}.bs-gr small{display:block;font-size:11px;color:var(--muted);margin-top:4px}',
    '.bs-k{background:var(--soft);border-radius:10px;padding:8px 10px;min-width:0}.bs-k em{display:block;font-style:normal;font-size:12px;color:var(--faint)}.bs-k b{display:block;font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}.bs-k small{display:block;font-size:12px;color:var(--faint)}',
    '.bs-k b.g{color:var(--ok)}.bs-k b.b{color:var(--bad)}',
    '.bs-tb{margin-top:14px;padding-top:10px;border-top:1px solid var(--line)}.bs-tb h4{margin:0 0 6px;font-size:13px;font-weight:800}.bs-tb h4 small{margin-left:8px;font-weight:400;color:var(--faint);font-size:12px}.bs-na{color:var(--faint);font-size:12px}',
    '.bs-t.bs-tt th:nth-child(1){width:48px}.bs-t.bs-tt th:nth-child(2){width:16%}.bs-t.bs-tt th:nth-child(3){width:auto}.bs-tt td{font-variant-numeric:tabular-nums}.bs-tt td.r{white-space:nowrap}.bs-t.bs-tt th.r{text-align:right}',
    '.bs-t{width:100%;border-collapse:collapse;font-size:13px}.bs-t th:nth-child(1),.bs-t th:nth-child(3){width:64px}.bs-t th:nth-child(2){width:22%}.bs-t th{font-size:12px;color:var(--faint);text-align:left;font-weight:600;padding:4px 6px;border-bottom:1px solid var(--line)}.bs-t td{padding:6px;border-bottom:1px solid var(--hair)}.bs-t td.r{text-align:right;white-space:nowrap}',
    '.bs-r{font-weight:800;font-size:12px;border-radius:4px;padding:1px 6px}.bs-ys{font-size:11px;font-weight:700;border-radius:3px;padding:0 4px;margin-left:5px;background:rgba(var(--uic10_12_2r, 139, 92, 246), .16);color:var(--uic10_12_2, #8b5cf6)}',
    '.bs-vs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:10px}.bs-vs div{background:var(--soft);border-radius:8px;padding:8px 10px;font-size:13px}.bs-vs em{display:block;font-style:normal;font-size:12px;color:var(--faint)}.bs-vs b{font-size:15px}',
    '@container (max-width:700px){.bs-kp{grid-template-columns:repeat(2,minmax(0,1fr))}.bs-gr{grid-column:1/-1}.bs-vs{grid-template-columns:1fr}}'
  ].join('');
  function css() { if (document.getElementById('stx-css')) return; var s = document.createElement('style'); s.id = 'stx-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ══ 🎬 스토리 디렉터 ═══════════════════════════════════════
  // A story: { key, kind, tag, cls, title, sub, w, meta }. key = what it is about (no date), so "the same story" is easy to see.
  function gather(d, g) {
    var out = [], T = tale(), L = mlog(d), push = function (o) { if (o && o.title && o.w > 0) out.push(o); };
    var vs = L.filter(function (m) { return m.opp === g.opp; }), lm = vs[vs.length - 1];
    // 라이벌 · 복수
    var rv = rivalOf(d, g.opp);
    if (lm && lm.res === 'L' && lm.ga - lm.gf >= 2) {
      push({ key: 'rev|' + g.opp, kind: 'rev', tag: '복수', cls: 'rv', title: md(lm.date) + ' ' + (lm.home ? '홈 ' : '원정 ') + lm.gf + '-' + lm.ga + ' 패배 이후 첫 맞대결', sub: (rv ? (rv.name || '라이벌전') + ' · ' : '') + '지난 맞대결 ' + lm.date.slice(0, 10), w: 70 + Math.min(4, lm.ga - lm.gf) * 5 + (rv ? 8 : 0), meta: { s: lm.gf + '-' + lm.ga } });
    } else if (rv) {
      var w = vs.filter(function (m) { return m.res === 'W'; }).length, dr = vs.filter(function (m) { return m.res === 'D'; }).length, l = vs.length - w - dr;
      push({ key: 'riv|' + g.opp, kind: 'riv', tag: '라이벌', cls: 'rv', title: (rv.name || '라이벌전') + (vs.length ? ' · 통산 ' + w + '승 ' + dr + '무 ' + l + '패' : ' · 첫 맞대결'), sub: lm ? '지난 맞대결 ' + lm.gf + '-' + lm.ga + (lm.res === 'W' ? ' 승' : lm.res === 'D' ? ' 무' : ' 패') : '라이벌 구도', w: 62 + (rv.tier === 'derby' ? 8 : 0), meta: {} });
    }
    if (T && T._) {
      // 징크스 (상대 · 경기장 · 대회): the strongest run, 3 or more
      try {
        var J = T._.jinxList(d, g).filter(function (j) { return j.r && j.r.n >= 3 && j.id !== 'mo' && j.id !== 'wd'; })[0];
        if (J) { var RW = { loss: '연패', winless: '경기 무승', win: '연승', unbeaten: '경기 무패' }; push({ key: 'jx|' + J.id + '|' + J.t, kind: 'jx', tag: '징크스', cls: 'jx', title: J.t + ' ' + J.r.n + RW[J.r.k] + (J.r.bad ? ', 오늘 끊을까' : ', 이어 갈까'), sub: '징크스 · ' + String(J.since || '').slice(0, 4) + '년 ' + (+String(J.since || '').slice(5, 7) || '') + '월부터', w: 48 + J.r.n * 5 + (J.r.bad ? 5 : 0), meta: { k: J.r.k, n: J.r.n, bad: !!J.r.bad } }); }
      } catch (e) { }
      // 달력 전통 (오늘이 그날)
      try {
        var TR = (T.tradOf ? T.tradOf(d, g) : []).filter(function (t) { return t.today; })[0];
        if (TR && TR.n >= 2) push({ key: 'trd|' + TR.id, kind: 'trd', tag: '전통', cls: 'ss', title: '오늘은 ' + TR.t + ', ' + TR.txt + (TR.bad ? '를 끊을 날' : '가 걸렸어요'), sub: '달력 전통 · ' + TR.seasons + '시즌째 이어 본 기록', w: 52 + TR.n * 6, meta: { st: TR.state, n: TR.n, bad: TR.bad, t: TR.t } });
        else if (TR && TR.state === 'seed') push({ key: 'trd|' + TR.id, kind: 'trd', tag: '전통', cls: 'ss', title: '오늘 ' + TR.t + ': 이기면 ‘' + TR.t + ' 승리’ 전통이 시작돼요', sub: '달력 전통 · 지난해 ' + (TR.txt || ''), w: 34, meta: { st: 'seed', t: TR.t } });
      } catch (e) { }
      // 기록 추격 (2 이하 남음)
      try {
        (T._.chases(d) || []).filter(function (c) { return c.kind !== 'chance' && c.kind !== 'own' && c.rec - c.now >= 0 && c.rec - c.now <= 2; }).sort(function (a, b) { return (a.rec - a.now) - (b.rec - b.now); }).slice(0, 1).forEach(function (c) {
          var gap = c.rec - c.now; push({ key: 'ch|' + c.id, kind: 'ch', tag: '기록', cls: 'rc', title: (c.by && c.kind === 'p' ? c.by + ', ' : '') + c.t + (gap === 0 ? '과 타이, 1' + c.u + ' 더면 경신' : '까지 ' + gap + c.u), sub: '기록 추격 · 지금 기록 ' + c.rec + c.u + (c.holder ? ' (' + c.holder + ')' : ''), w: 60 + (2 - gap) * 8, meta: { id: c.id, rec: c.rec, now: c.now, u: c.u, by: c.by && c.kind === 'p' ? c.by : '', t: c.t } });
        });
      } catch (e) { }
      // 선수 서사
      try {
        var A = (T.arcsOf ? T.arcsOf(d) : []).filter(function (a) { var p = (d.squad || []).filter(function (s) { return cn(s.name) === a.name; })[0]; return !p || !p.injured; }).slice(0, 2);
        A.forEach(function (a, i) { push({ key: 'arc|' + a.name + '|' + a.kind, kind: 'arc', tag: '서사', cls: 'ar', title: a.tag + ': ' + a.name + ', ' + a.why, sub: '선수 서사 · 이번 시즌의 장', w: 44 - i * 6, meta: { n: a.name } }); });
      } catch (e) { }
    }
    // 기념 경기 (구단 통산 50 · 100 · 150 …번째 경기, 25골 단위)
    try {
      var sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name && !p.injured) sq[cn(p.name)] = p; });
      lgs(d).filter(function (p) { return p.cur && sq[cn(p.n)]; }).forEach(function (p) {
        var a = (p.apps || 0) + 1; if (a >= 50 && a % 50 === 0) push({ key: 'mile|' + cn(p.n) + '|' + a, kind: 'mile', tag: '기념', cls: 'rc', title: cn(p.n) + ', 구단 통산 ' + a + '번째 경기', sub: '나오면 기념 경기 · 지금 ' + (a - 1) + '경기', w: 40 + Math.min(30, a / 10), meta: { n: cn(p.n), a: a } });
        var gl = (p.goals || 0) + 1; if (gl >= 25 && gl % 25 === 0) push({ key: 'mileg|' + cn(p.n) + '|' + gl, kind: 'mileg', tag: '기념', cls: 'rc', title: cn(p.n) + ', 구단 통산 ' + gl + '호골까지 1골', sub: '지금 ' + (gl - 1) + '골', w: 42 + Math.min(25, gl / 4), meta: { n: cn(p.n), g: gl } });
      });
    } catch (e) { }
    // 데뷔 (FM 선발 명단에 이 구단 첫 출전 선수)
    try {
      var arr = {}; ((d.market && d.market.arrivals) || []).forEach(function (a) { if (a && a.player) arr[cn(a.player)] = a.club || ''; });
      var LU = Array.isArray(d.lineup) ? d.lineup : [], been = {}; lgs(d).forEach(function (p) { if ((p.apps || 0) > 0) been[cn(p.n)] = 1; });   // a season-start squad has 0 apps everywhere: the club ledger knows who already played here
      LU.forEach(function (x) { var p = (d.squad || []).filter(function (s) { return (x.id != null && s.id === x.id) || cn(s.name) === cn(x.name); })[0]; if (!p || (p.apps || 0) > 0 || been[cn(p.name)]) return; var n = cn(p.name), from = arr[n]; if (!from && !(p.age <= 19)) return;   // only a signing (arrivals list) or an academy kid
        push({ key: 'deb|' + n, kind: 'deb', tag: '서사', cls: 'ar', title: (p.age >= 33 ? p.age + '세 ' : '') + n + ', ' + (from ? from + '에서 와서 ' : '') + '첫 공식전', sub: p.age >= 33 ? '데뷔전 · ‘마지막 도전’ 장' : p.age <= 19 ? '데뷔전 · 유스의 첫걸음' : '데뷔전', w: 46 + (p.age >= 33 || p.age <= 19 ? 8 : 0), meta: { n: n } }); });
    } catch (e) { }
    // 시즌 상황: 승점 감점 출발 / 이기면·지면 순위가 크게 바뀌는 날
    try {
      var m = me(d);
      if (m && (+m.points || 0) < 0) push({ key: 'pen|' + d.season, kind: 'season', tag: '시즌', cls: 'ss', title: '승점 −' + Math.abs(m.points) + '에서 출발, 0점 돌파까지 ' + Math.ceil(-m.points / 3) + '승', sub: '감점 · 지금 ' + m.pos + '위', w: 76, meta: { pos: m.pos, pts: m.points } });
      else if (m && isLg(g) && (+m.played || 0) >= 6) { /* swing-early-v1 (jacob 12-08: '이기면 1위, 지면 최대 24위' after two games) */ var pw = posIf(d, 3), pl = posIf(d, 0), plw = Math.max(pl, posWorst(d)); if (pw && pl && plw - pw >= 4) push({ key: 'swing|' + d.season + '|' + (m.played || 0), kind: 'season', tag: '시즌', cls: 'ss', title: '이기면 ' + pw + '위, 지면 ' + (plw > pl ? '최대 ' + plw + '위' + zoneAt(d, plw) : pl + '위'), sub: '지금 ' + m.pos + '위 · 승점 ' + m.points, w: 38 + (plw - pw) * 2, meta: { pos: m.pos } }); }
    } catch (e) { }
    return out.sort(function (a, b) { return b.w - a.w; });
  }
  // the 3 lines for this game, keeping a story off when it was in both of the last two games
  // plot-inj-v1 (블랙번 볼턴전: '다음 화 · Jørgensen 한 시즌 최다골까지 1골' while he was out 12~14 days): a story that hangs on a man who is
  // injured or banned waits ('복귀 후'), and does not take one of the three places
  function outMan(d, n) {
    if (!n) return ''; n = cn(n); var o = '';
    (d.injuries || []).forEach(function (x) { if (x && cn(x.player || x.name || '') === n) o = '부상'; });
    if (!o) (d.squad || []).forEach(function (p) { if (p && cn(p.name) === n && (p.injured || p.suspended)) o = p.injured ? '부상' : '출장 정지'; });
    // plot-away-v1 (레이턴 11.11 리즈 원정: 'Atcheson, 100번째 경기' while he was away with his country): the same list the match-day check reads
    if (!o) try { var X = Y.sched, INT = X && X.intlOf ? X.intlOf(d) || {} : {}, AM = X && X.amOf ? X.amOf(d) || {} : {};
      Object.keys(INT).forEach(function (k) { if (cn(k) === n) o = '대표팀 차출'; });
      if (!o) Object.keys(AM).forEach(function (k) { var a = AM[k] || {}; if (cn(k) === n) o = a.sus ? '출장 정지' : a.ill ? '병' : a.intl ? '대표팀 차출' : o; }); } catch (e) { }
    return o;
  }
  // plot-mile-once-v1 (레이턴: 11.08 레흐 포즈난전과 11.11 리즈전 제목이 둘 다 'Atcheson, 100번째 경기'): the club count can lag a match behind
  //   (cup and European games reach it late), so a 기념 경기 that was already announced for an earlier match he then played in is not announced again.
  function milePlayed(d, s, S, gk) { try {
    if (!s || s.kind !== 'mile' || !s.meta || !s.meta.n) return false; var n = cn(s.meta.n), L = (Y.mcStore ? Y.mcStore(d).list : []) || [];
    return S.hist.some(function (h) { if (h.g === gk || (h.k || []).indexOf(s.key) < 0) return false; var dt = String(h.g || '').slice(0, 10);
      return L.some(function (r) { if (!r || String(r.date || '').slice(0, 10) !== dt) return false; return (r.hMen || []).concat(r.aMen || []).some(function (m) { return m && m.name && cn(m.name) === n; }); }); });
  } catch (e) { return false; } }
  function pick(d, g) {
    var S = store(d), all = gather(d, g), gk = gKey(g), H = S.hist.filter(function (h) { return h.g !== gk; }).slice(-2), main = [], rest = [];
    all = all.filter(function (s) { return !milePlayed(d, s, S, gk); });
    all = all.filter(function (s) { var w = outMan(d, s.meta && (s.meta.n || s.meta.by)); if (w) { s.sub = (s.sub ? s.sub + ' · ' : '') + w + (/차출$/.test(w) ? ' · 복귀 후' : ' 중 · 복귀 후'); rest.push(s); return false; } return true; });
    all.forEach(function (s) { var twice = H.length === 2 && H.every(function (h) { return (h.k || []).indexOf(s.key) >= 0; }); if (twice || main.length >= 3) rest.push(s); else main.push(s); });
    rest.sort(function (a, b) { return /복귀 후$/.test(a.sub || '') - /복귀 후$/.test(b.sub || ''); });
    return { main: main, rest: rest.slice(0, 2), all: all };
  }
  // the headline the newspaper and 비서 use (same story, different voice)
  function voices(d, g, s) {
    if (!s) return null; var opp = g.opp, n = s.meta && s.meta.n, P, B;
    switch (s.kind) {
      case 'rev': P = '“' + s.meta.s + '의 기억, 갚을 시간”'; B = '그날 ' + s.meta.s + ', 다들 기억하죠? 오늘 갚아요.'; break;
      case 'riv': P = opp + '전, 자존심이 걸렸다'; B = '라이벌전이에요. 오늘은 승점 3점 이상이 걸렸어요.'; break;
      case 'jx': P = s.meta.bad ? s.meta.n + '경기의 저주, 오늘 끝나나' : s.meta.n + '연속 흐름, ' + opp + '도 넘을까'; B = s.meta.bad ? '이 상대만 만나면 안 풀렸죠. 오늘 끊어요.' : '좋은 흐름이에요. 이어 가요.'; break;
      case 'trd': P = s.meta.st === 'seed' ? s.meta.t + ', 새 전통의 첫해' : s.meta.bad ? s.meta.t + ' 악몽, 이번엔 끊는다' : s.meta.t + '엔 지지 않는다'; B = s.meta.bad ? '해마다 이날은 안 풀렸어요. 올해는 달라야죠.' : '이날은 우리 날이에요.'; break;
      // plot-ch-v1 (PC 6단계 24: story '최다승과 타이, 1승 더면 경신' but 1면 '시즌, 기록까지 0승'): a tie reads as a tie; 'by' only for a player's record
      case 'ch': var gp = Math.max(0, s.meta.rec - s.meta.now); P = (s.meta.by ? ln(s.meta.by) + ', ' : '') + (gp === 0 ? (s.meta.t ? s.meta.t + ' 타이, ' : '기록 타이, ') + '1' + s.meta.u + ' 더면 새 기록' : (s.meta.t || '기록') + '까지 ' + gp + s.meta.u); B = gp === 0 ? '오늘 ' + (s.meta.u === '승' ? '이기면' : '하나 더하면') + ' 새 기록이에요.' : '기록이 코앞이에요. 오늘 볼 수도 있어요.'; break;
      case 'arc': P = s.title.split(':')[0] + ' ' + ln(n) + '의 다음 장'; B = jo(ln(n), '을', '를') + ' 눈여겨보세요.'; break;
      case 'mile': P = ln(n) + ', ' + s.meta.a + '번째 경기'; B = ln(n) + ' 오늘 ' + s.meta.a + '번째 경기예요.'; break;
      case 'mileg': P = ln(n) + ', ' + s.meta.g + '호골 정조준'; B = ln(n) + ' 한 골이면 ' + s.meta.g + '호골이에요.'; break;
      case 'deb': P = ln(n) + ', 오늘 첫선'; B = ln(n) + ' 첫 경기예요. 응원해 줘요.'; break;
      default: P = s.meta && s.meta.pts < 0 ? '승점 −' + Math.abs(s.meta.pts) + ', 다시 0부터' : '순위가 걸린 90분'; B = '오늘 결과에 따라 순위가 크게 움직여요.';
    }
    return { paper: P.replace(/^“|”$/g, ''), biseo: B };
  }

  // ── after the game: each story gets its ending (once, from the match log + archive) ──
  function menOf(d, last) { var r = mcl(d).filter(function (x) { return String(x.date).slice(0, 10) === String(last.date).slice(0, 10); })[0]; if (!r) return null; var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club; return (mh ? r.hMen : r.aMen) || []; }
  function ending(d, s, last) {
    var R = last.res, sc = last.gf + '-' + last.ga, n = s.meta && s.meta.n;
    // plot-men-v1 (블랙번 QPR전 뒤: 'Tóth · Jørgensen 결장' though both played 90' and Jørgensen scored): a record with no line-up yet (FM's
    // report not in) is 'not known', never 'did not play'; a name FM wrote another way matches on the surname when only one man has it
    var played = function () { var M = (menOf(d, last) || []).filter(function (x) { return x && x.name; }); if (M.length < 11) return null; var p = M.filter(function (x) { return cn(x.name) === n; })[0];
      if (!p) { var ln = function (v) { return String(cn(v)).split(' ').pop().toLowerCase().replace(/ø/g, 'o').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }, L1 = M.filter(function (x) { return ln(x.name) === ln(n); }); if (L1.length === 1) p = L1[0]; }
      return p || false; };
    switch (s.kind) {
      case 'rev': return R === 'W' ? ['ok', '복수', s.meta.s + '를 갚았다', sc + ' 승'] : R === 'D' ? ['nx', '다음 화', '절반만 갚았다', sc + ' 무 · 다음 맞대결로'] : ['no', '또 졌다', '빚이 늘었다', sc + ' 패'];
      case 'riv': return R === 'W' ? ['ok', '승리', '라이벌전 승리', sc] : R === 'D' ? ['nx', '무승부', '자존심은 다음으로', sc] : ['no', '패배', '라이벌에게 졌다', sc];
      case 'jx':
        if (s.meta.bad) return R === 'W' || (s.meta.k === 'loss' && R === 'D') ? ['ok', '풀림', s.meta.n + (s.meta.k === 'loss' ? '연패' : '경기 무승') + ' 끝', sc] : ['no', '이어짐', (s.meta.n + 1) + (s.meta.k === 'loss' ? '연패' : '경기 무승') + '로', sc];
        return (s.meta.k === 'win' ? R === 'W' : R !== 'L') ? ['ok', '이어감', (s.meta.n + 1) + (s.meta.k === 'win' ? '연승' : '경기 무패') + '째', sc] : ['no', '끝', s.meta.n + '경기 흐름이 멈췄다', sc];
      case 'trd':
        if (s.meta.st === 'seed') return R === 'W' ? ['ok', '전통 시작', s.meta.t + ' 2년 연속 승리', sc] : ['nx', '다음 해에', s.meta.t + ' 전통은 다음 기회로', sc];
        return s.meta.bad ? (R === 'W' ? ['ok', '끊었다', s.meta.t + ' 악몽 끝', sc] : ['no', '이어짐', s.meta.t + ' ' + (s.meta.n + 1) + '년째', sc]) : (R === 'W' || (R === 'D' && /무패/.test(s.title)) ? ['ok', '지켰다', s.meta.t + ' ' + (s.meta.n + 1) + '년째', sc] : ['no', '끊김', s.meta.t + ' 전통이 멈췄다', sc]);
      case 'ch':
        try { var c = (tale()._.chases(d) || []).filter(function (x) { return x.id === s.meta.id; })[0]; if (c && c.now > s.meta.now) { var gap = c.rec - c.now; return gap < 0 ? ['ok', '경신', s.title.split(',')[0] + ' 새 기록', c.now + c.u] : gap === 0 ? ['ok', '타이', '기록과 나란히', c.now + c.u] : ['nx', '다음 화', gap + c.u + ' 남음', c.now + c.u]; } } catch (e) { }
        var ow = outMan(d, s.meta.by); return ['nx', '다음 화', ow ? '기록은 ' + ow + ' 복귀 후로' : '기록은 다음 경기로', '그대로 ' + s.meta.now + s.meta.u];
      case 'arc': case 'deb': case 'mile': case 'mileg':
        var p = played(); if (p === null) return ['nx', '다음 화', n + ' 이야기는 다음 경기로', ''];
        if (!p) return ['no', '지난 경기 결장', n + ', 그 경기엔 못 나왔다', ''];   // nm-out-v1 (GPT idea 3): not confused with today's '못 뛰는 선수 없음'
        var rt = +p.rating > 0 ? ' · 평점 ' + (+p.rating).toFixed(1) : '', ga = (+p.goals || 0) ? ' · ' + p.goals + '골' : '';
        if (s.kind === 'mileg') return (+p.goals || 0) > 0 ? ['ok', '달성', n + ' ' + s.meta.g + '호골', sc] : ['nx', '다음 화', s.meta.g + '호골은 ' + (outMan(d, n) ? outMan(d, n) + ' 복귀 후로' : '다음 경기로'), ''];
        return [s.kind === 'arc' ? 'nx' : 'ok', s.kind === 'arc' ? '다음 화' : '달성', s.kind === 'mile' ? n + ' ' + s.meta.a + '번째 경기' : s.kind === 'deb' ? n + ' 데뷔' : n + '의 다음 장', (rt + ga).replace(/^ · /, '')];
      default:
        var m = me(d); if (!m || s.meta.pos == null) return ['nx', '다음 화', '순위 싸움은 계속', sc];
        return [m.pos < s.meta.pos ? 'ok' : m.pos > s.meta.pos ? 'no' : 'nx', m.pos < s.meta.pos ? '올라감' : m.pos > s.meta.pos ? '내려감' : '그대로', s.meta.pos + '위 → ' + m.pos + '위 (경기 직후)', sc +   /* plot-pos-at-v1 (jacob 12-08: '12위 → 11위' beside today's 8위: the line is that day's table, other results moved it since) */ (s.meta.pts < 0 ? ' · 승점 ' + String(m.points).replace('-', '−') : '')];
    }
  }
  function tick(d) {
    if (!d || !d.club || live(d)) return; var S = store(d), L = mlog(d), last = L[L.length - 1], ch = false;
    // plot-ft-v1 (블랙번 울브스·찰턴: after full time the '지난 경기 결말' stayed on the game before until FM moved the day on): FM's finished
    // live match stands in for the result FM has not listed yet
    try { if (S.cur && !(last && gKey(last) === S.cur.g)) { var lm = d.liveMatch && d.liveMatch.match, cg = S.cur.g.split('|');
      if (lm && (lm.done || /^FullTime$/i.test(String(lm.period || ''))) && String(lm.date || d.gameDate || '').slice(0, 10) === cg[0]) {
        var sm = function (a, b) { a = String(a || '').replace(/\s+/g, ''); b = String(b || '').replace(/\s+/g, ''); return !!a && !!b && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); };
        var mh = sm(lm.home, d.club), opp = mh ? lm.away : lm.home, gf = +(mh ? lm.hs : lm['as']) || 0, ga = +(mh ? lm['as'] : lm.hs) || 0;
        if ((mh || sm(lm.away, d.club)) && sm(opp, cg[1])) last = { date: cg[0], opp: cg[1], home: mh, gf: gf, ga: ga, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', prov: 1 };
      } } } catch (e) { }
    // plot-unsaved-v1 (night test 12-09 미들즈브러: a Birmingham 0-2 played and NOT saved, FM loaded back to 9/19, stayed '지난 경기 결말' next to
    //   지난 경기 = 밀월 0-0): an ending (or a logged game) dated after FM's own newest played match, on a day FM still lists as to come or
    //   after FM's date, is a play that was not saved; it goes (same rule as rbTick; a match this window is following live is kept).
    try { var gd0 = String(d.gameDate || '').slice(0, 10), fl0 = String(((d.recent || [])[0] || {}).date || '').slice(0, 10), lmF = d.lastMatch && d.lastMatch.done ? String(d.lastMatch.date || '').slice(0, 10) : '';
      if (lmF > fl0) fl0 = lmF;
      if (/^\d{4}-\d{2}-\d{2}$/.test(gd0) && fl0) {
        var cn = function (x) { return String(x || '').replace(/\s+/g, '').toLowerCase(); }, todo = {}; (d.next || []).forEach(function (g) { if (g && g.date) todo[String(g.date).slice(0, 10) + '|' + cn(g.opp)] = 1; });
        var P0 = Y.state && Y.state.mcProt, prot = function (dt, opp) { if (!P0) return false; var q = String(P0.id).split('|'); return q[0].slice(0, 10) === dt && (cn(q[1]) === cn(opp) || cn(q[2]) === cn(opp)); };
        var unsaved = function (dt, opp) { dt = String(dt || '').slice(0, 10); return !!dt && dt > fl0 && (dt > gd0 || !!todo[dt + '|' + cn(opp)]) && !prot(dt, opp); };
        if (S.last && unsaved(S.last.date || S.last.g, S.last.opp)) { delete S.last; ch = true; }
        if (last && !last.prov && unsaved(last.date, last.opp)) { var L2 = L.filter(function (x) { return !unsaved(x.date, x.opp); }); last = L2[L2.length - 1]; }
      } } catch (e) { }
    // plot-unsaved-v2 (PC 12-09 미들즈브러: the unsaved Birmingham 0-2 ending stayed after the real 1-0 at the same fixture was played and saved):
    //   FM's list (or our own record) has the ending's fixture with another score → the ending was of a play that was not saved. It is written
    //   again from the real result when its stories are kept, else it goes.
    try { if (S.last && !S.last.prov && S.last.g) { var gR = (d.recent || []).filter(function (r) { return r && r.res && gKey(r) === S.last.g; })[0] || (last && !last.prov && gKey(last) === S.last.g ? last : null);
      if (gR && gR.gf != null && gR.ga != null && (+gR.gf !== +S.last.gf || +gR.ga !== +S.last.ga)) {
        var gr = { date: String(gR.date).slice(0, 10), opp: gR.opp, home: !!gR.home, gf: +gR.gf, ga: +gR.ga, res: gR.res || (+gR.gf > +gR.ga ? 'W' : +gR.gf < +gR.ga ? 'L' : 'D') };
        if (S.last.st && S.last.st.length) { S.last.e = S.last.st.map(function (s) { var e = ['nx', '다음 화', '', '']; try { e = ending(d, s, gr) || e; } catch (er) { } return { c: e[0], l: e[1], t: e[2], s: e[3] }; }); S.last.gf = gr.gf; S.last.ga = gr.ga; S.last.res = gr.res; }
        else delete S.last;
        ch = true;
      } } } catch (e) { }
    // plot-prov-v1 (블랙번 왓포드 5/01 FT: '기록은 다음 경기로 그대로 10골' · '20위 → 20위' while Jørgensen's 11th and 18th place were on screen):
    // endings written from the live score are provisional; once FM lists the result (goals, table moved on) they are written again
    if (S.last && S.last.prov && S.last.st && last && !last.prov && gKey(last) === S.last.g) {
      S.last.e = S.last.st.map(function (s) { var e = ['nx', '다음 화', '', '']; try { e = ending(d, s, last) || e; } catch (er) { } return { c: e[0], l: e[1], t: e[2], s: e[3] }; });
      S.last.gf = last.gf; S.last.ga = last.ga; S.last.res = last.res; delete S.last.prov; ch = true;   /* plot-unsaved-v2: st kept (a later replay of the fixture rewrites from it) */
      var top1 = S.last.e[0]; if (top1 && top1.c === 'ok') note('🎬', '줄거리 결말 · ' + top1.t, last.opp + ' ' + last.gf + '-' + last.ga, 'game');
    }
    // the game the stories were for has been played: write the endings once
    if (S.cur && last && S.cur.g === gKey(last) && (!S.last || S.last.g !== S.cur.g)) {
      var E = S.cur.st.map(function (s) { var e = ['nx', '다음 화', '', '']; try { e = ending(d, s, last) || e; } catch (er) { } return { c: e[0], l: e[1], t: e[2], s: e[3] }; });
      S.last = { club: d.club, g: S.cur.g, opp: last.opp, home: !!last.home, gf: last.gf, ga: last.ga, res: last.res, date: last.date, e: E };
      S.last.st = S.cur.st; if (last.prov) S.last.prov = 1;   // plot-unsaved-v2: the stories stay with the ending
      S.hist.push({ g: S.cur.g, k: S.cur.st.map(function (s) { return s.key; }) }); if (S.hist.length > 6) S.hist = S.hist.slice(-6);
      var top = E[0]; if (top && top.c === 'ok' && !last.prov) note('🎬', '줄거리 결말 · ' + top.t, last.opp + ' ' + last.gf + '-' + last.ga, 'game');
      S.cur = null; ch = true;
    }
    // a game that never happened (moved): drop its stories once we are past its day
    if (S.cur && String(d.gameDate || '').slice(0, 10) > S.cur.g.slice(0, 10) && !(last && gKey(last) === S.cur.g)) { S.cur = null; ch = true; }
    var g = (d.next || [])[0];
    if (g && !isFriendly(g.comp)) {
      var P = pick(d, g), k = gKey(g), sig = P.main.map(function (s) { return s.key; }).join(',');
      if (!S.cur || S.cur.g !== k || S.cur.sig !== sig) { var m = me(d); S.cur = { g: k, sig: sig, st: P.main.map(function (s) { var o = { key: s.key, kind: s.kind, tag: s.tag, title: s.title, meta: s.meta || {} }; if (o.kind === 'season' && m) { o.meta.pos = m.pos; o.meta.pts = m.points; } return o; }) }; ch = true; }
    }
    if (ch) save(d);
  }
  var LASTT = '';
  function safeTick(d) { var k = [d.club, d.season, d.gameDate, (d.recent || [])[0] && (d.recent[0].date + d.recent[0].gf + d.recent[0].ga), (d.next || [])[0] && d.next[0].date, d.liveMatch && d.liveMatch.match && d.liveMatch.match.done ? 'ft' : ''].join('|'); if (k === LASTT) return; LASTT = k; try { tick(d); } catch (e) { } }

  function meter(w, top) { var p = Math.max(8, Math.min(100, Math.round(w / Math.max(1, top) * 100))); return '<div><div class="stx-pw"><i style="width:' + p + '%"></i></div><div class="stx-pwl">' + (top === w ? esc(wWord(w)) : '') + '</div></div>'; }
  // pol-mc-pre-v1 (Fable ② 4 '중요도 48 → 말로'): the weight stays as the bar; the label says it in words (number only in the old menu tooltip)
  function wWord(w) { return w >= 60 ? '오늘 가장 큰 이야기' : w >= 40 ? '오늘의 큰 이야기' : w >= 20 ? '오늘의 이야기' : '작은 이야기'; }
  function endHtml(d) {
    var S = store(d), X = S.last; if (!X || !X.e || !X.e.length) return '';
    if (X.club ? X.club !== d.club : d.clubJoined && String(X.date || '').slice(0, 10) <= d.clubJoined) return '';   // club-join-v1 (버밍엄 → 블랙번): an ending from the old club is not shown at the new one
    var age = (Date.parse(String(d.gameDate || '').slice(0, 10)) - Date.parse(String(X.date).slice(0, 10))) / 864e5; if (age > 21) return '';
    return '<div class="stx-end"><p class="stx-sub">지난 경기 결말 · ' + esc(X.opp) + (X.home ? ' (홈) ' : ' (원정) ') + X.gf + '-' + X.ga + '</p>'
      + X.e.map(function (e) { return '<div class="stx-e"><span class="pl-' + e.c + '">' + esc(e.l) + '</span><div><b>' + esc(e.t) + '</b>' + (e.s ? '<small>' + esc(e.s) + '</small>' : '') + '</div></div>'; }).join('') + '</div>';
  }
  function dirCard(d) {
    if (!d || !d.club) return ''; css(); safeTick(d);
    var g = (d.next || [])[0];
    if (!g || isFriendly(g.comp)) { var e0 = endHtml(d); return e0 ? '<div class="card stx-dir"><div class="stx-hd"><span class="stx-k">STORY</span><h3>오늘의 줄거리</h3><span class="stx-m">다음 공식 경기가 잡히면 다시 나와요</span></div>' + e0 + '</div>' : ''; }
    var P = pick(d, g); if (!P.main.length) { var e1 = endHtml(d); return e1 ? '<div class="card stx-dir"><div class="stx-hd"><span class="stx-k">STORY</span><h3>오늘의 줄거리</h3><span class="stx-m">vs ' + esc(g.opp) + '</span></div>' + e1 + '</div>' : ''; }
    var top = P.main[0].w, V = voices(d, g, P.main[0]);
    var rows = P.main.map(function (s, i) { return '<div class="stx-row"><span class="stx-n">' + (i + 1) + '</span><div class="stx-t"><b><span class="stx-tag ' + s.cls + '">' + esc(s.tag) + '</span>' + esc(s.title) + '</b><small>' + esc(s.sub) + '</small></div>' + meter(s.w, top) + '</div>'; }).join('');
    rows = '<div class="stx-rows">' + rows + '</div>';   // wide-ratio-v1 (jacob 12-08 "가로비율들을 정리"): two columns of stories on a wide card
    var wait = P.rest.length ? '<p class="stx-wait">다음 화로 미룸: ' + P.rest.map(function (s) { return '<b>' + esc(s.title) + '</b>'; }).join(' · ') + '</p>' : '';
    var vo = V ? '<div class="stx-vo"><div><em>📰 내일 신문 1면</em>' + esc(V.paper) + '</div><div><em>🎙 비서</em>' + esc(V.biseo) + '</div></div>' : '';
    return '<div class="card stx-dir" data-pl="dir"><div class="stx-hd"><span class="stx-k">STORY</span><h3>오늘의 줄거리</h3><span class="stx-m">' + esc(g.opp) + (g.home ? ' · 홈' : ' · 원정') + (g.comp ? ' · ' + esc(g.comp) : '') + ' · ' + md(g.date) + '</span></div>'
      + rows + wait + vo + endHtml(d) + '</div>';
  }
  // 홈 '클럽하우스 소식': one button instead of the jinx + record buttons (mod-tale hands over when this is loaded)
  function newsItem(d) {
    if (!d || live(d)) return ''; safeTick(d); var g = (d.next || [])[0]; if (!g || isFriendly(g.comp)) return '';
    var P = pick(d, g); if (!P.main.length) return ''; var s = P.main[0], t = s.title.length > 30 ? s.title.slice(0, 29) + '…' : s.title;
    return '<button type="button" data-v6tab="game">🎬 오늘의 줄거리 · ' + esc(t) + (P.main.length > 1 ? '<i>' + P.main.length + '</i>' : '') + '</button>';
  }
  function voice(d, g) { try { g = g || (d.next || [])[0]; if (!g || live(d)) return null; var P = pick(d, g); return P.main.length ? voices(d, g, P.main[0]) : null; } catch (e) { return null; } }

  // ══ 🧠 용병술 장부 ═══════════════════════════════════════════
  function sentLog(d) { try { return Y.loadJson(key(d, 'subsent'), []) || []; } catch (e) { return []; } }
  function formOf(r) { var f = String(r.form || '').trim(); if (!f) return ''; var m = /\d(?:-\d){2,4}/.exec(f); return m ? m[0] : f; }
  // ══ 📒 전술 변경 장부 (tac-book-v1, season-end list A2: 언제 · 누구 조언으로 바꿨고 그 뒤 xG · xGA · 승점) ══════════════
  // A change = the formation differs from the game before, an in-match tip on tactics the user marked '✓ 했어요', or a tactic saved
  // in 전술 연구실 (mod-tactic tac-log-v1). Before = the 3 games before it, after = that game and the 2 after (fewer when not played yet).
  var TAC_RE = /마음가짐|템포|라인|압박|폭|포메이션|공격적|수비적|역습|점유|직선|짧은 패스|긴 패스|크로스|블록|tempo|press|line|width|mentality/i;
  function tacEvents(d, M, tev) {
    var lab = []; try { lab = ((Y.loadJson(key(d, 'tactic'), null) || {}).hist || []).filter(function (h) { return h && h.at && h.at !== 'old'; }); } catch (e) { lab = []; }
    lab.forEach(function (h) { var mi = -1; M.forEach(function (r, i) { if (mi < 0 && String(r.date).slice(0, 10) >= h.at) mi = i; }); if (mi < 0) return;
      var same = tev.filter(function (e) { return e.i === mi && e.f && e.f === h.f; })[0]; if (same) { same.src = '전술 연구실'; same.lab = h.n; return; }
      var r = M[mi], mh = r.mineHome != null ? !!r.mineHome : r.home === d.club; tev.push({ i: mi, date: r.date, opp: mh ? r.away : r.home, what: '연구실 전술' + (h.n ? ' ‘' + h.n + '’' : ' ' + h.f), src: '전술 연구실' }); });
    var st = function (r, mine, k) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, s0 = (mine ? mh : !mh) ? r.hStats : r.aStats; return s0 && s0[k] != null && !isNaN(s0[k]) ? +s0[k] : null; };
    var pts = function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = +(mh ? r.hs : r['as']) || 0, th = +(mh ? r['as'] : r.hs) || 0; return us > th ? 3 : us === th ? 1 : 0; };
    var agg = function (L) { var xg = [], xa = [], p = 0; L.forEach(function (r) { var a = st(r, true, 'ExpectedGoals'), b = st(r, false, 'ExpectedGoals'); if (a != null) xg.push(a); if (b != null) xa.push(b); p += pts(r); });
      var av = function (a) { return a.length ? a.reduce(function (s0, x) { return s0 + x; }, 0) / a.length : null; }; return { n: L.length, xg: av(xg), xa: av(xa), pp: L.length ? p / L.length : null }; };
    return tev.filter(function (e) { return e.i != null && e.i >= 0; }).map(function (e) { e.src = e.src || '직접'; e.pre = agg(M.slice(Math.max(0, e.i - 3), e.i)); e.post = agg(M.slice(e.i, e.i + 3)); return e; })
      .sort(function (a, b) { return b.i - a.i || String(b.date).localeCompare(String(a.date)); });
  }
  function tacBook(B) {
    var L = B.tev || []; if (!L.length) return '<div class="bs-tb"><h4>📒 전술 변경 장부</h4><p class="tz-empty">포메이션을 바꾸거나, 경기 중 비서의 전술 조언을 ‘✓ 했어요’로 누르거나, 전술 연구실에서 전술을 저장하면 여기에 줄이 생겨요.</p></div>';
    var f2 = function (v) { return v == null ? '–' : (Math.round(v * 100) / 100).toFixed(2); }, f1 = function (v) { return v == null ? '–' : (Math.round(v * 10) / 10).toFixed(1); };
    var cell = function (a, b, hi, fmt) { if (!b || !b.n) return '<td class="r bs-na">경기 전</td>'; var c = a && a.n && a[hi.k] != null && b[hi.k] != null ? (b[hi.k] - a[hi.k]) * hi.s : null; return '<td class="r"><span class="' + (c == null ? '' : c > 0.05 ? 'stx-ok' : c < -0.05 ? 'stx-no' : '') + '">' + fmt(a && a.n ? a[hi.k] : null) + ' → ' + fmt(b[hi.k]) + '</span></td>'; };
    return '<div class="bs-tb"><h4>📒 전술 변경 장부<small>바꾼 경기 전 3경기 → 그 경기부터 3경기 평균</small></h4><table class="bs-t bs-tt"><tr><th>날짜</th><th>상대</th><th>바꾼 것</th><th>누구</th><th class="r">xG</th><th class="r">xGA</th><th class="r">승점/경기</th></tr>'
      + L.slice(0, 8).map(function (e) { return '<tr><td>' + esc(md(e.date)) + '</td><td>' + esc(e.opp || '') + '</td><td>' + esc(String(e.what).slice(0, 48)) + '</td><td><span class="bs-ys">' + esc(e.src) + '</span></td>'
        + cell(e.pre, e.post, { k: 'xg', s: 1 }, f2) + cell(e.pre, e.post, { k: 'xa', s: -1 }, f2) + cell(e.pre, e.post, { k: 'pp', s: 1 }, f1) + '</tr>'; }).join('') + '</table>'
      + (L.length > 8 ? '<p class="tz-note">최근 8개만 · 이번 시즌 ' + L.length + '번 바꿨어요</p>' : '') + '</div>';
  }
  function bossData(d) {
    var M = mcl(d).filter(function (r) { return !d.season || !r.season || r.season === d.season; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var SL = sentLog(d), subs = [], ht = { up: 0, down: 0, n: 0 }, fch = { w: 0, d: 0, l: 0, list: [] }, prevF = '', rows = [], tev = [];
    var TD = []; try { TD = Y.loadJson(key(d, 'tipdone'), []) || []; } catch (e) { TD = []; }   // tip-log-v1: advice the user marked '✓ 했어요' in the match
    M.forEach(function (r, mi) {
      rows._mi = mi;
      var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = +(mh ? r.hs : r['as']) || 0, th = +(mh ? r['as'] : r.hs) || 0, opp = mh ? r.away : r.home, res = us > th ? 'W' : us < th ? 'L' : 'D';
      var men = (mh ? r.hMen : r.aMen) || [], G = (r.ev || []).filter(function (e) { return e && e.k === 'goal'; });
      var scoreAt = function (t) { var a = 0, b = 0; G.forEach(function (e) { if ((+e.t || 0) <= t) { if (!!e.home === mh) a++; else b++; } }); return [a, b]; };
      // half-time → full-time: points the second half changed
      if (G.length || us + th === 0) { var h = scoreAt(45), hp = h[0] > h[1] ? 3 : h[0] === h[1] ? 1 : 0, fp = res === 'W' ? 3 : res === 'D' ? 1 : 0; ht.n++; if (fp > hp) ht.up += fp - hp; else if (fp < hp) ht.down += hp - fp; if (fp !== hp) rows.push({ date: r.date, opp: opp, min: 'HT', what: '하프타임 ' + h[0] + '-' + h[1] + ' → ' + us + '-' + th, c: fp > hp ? 'ok' : 'no', out: (fp > hp ? '+' : '−') + Math.abs(fp - hp) + '점' }); }
      // substitutions: who came on, when, and what they did
      // boss-on-v1 (PC 12-06 Stoke: '0번 교체' all season): a saved record has no on/off minutes; FM's MatchTime on the men past
      // the first eleven is when they came on. The same pairing as the live table (mcMarkMt) on a copy, so the record stays as saved.
      try { men = JSON.parse(JSON.stringify(men)); Y.mcMarkMt(men); } catch (e) { }
      var cameAt = function (x) { var v = x.on != null && !isNaN(x.on) ? +x.on : x._cameOn && x.x && +x.x.MatchTime > 0 ? +x.x.MatchTime : null; return v; };
      var offs = men.filter(function (x) { return x && x.off != null && +x.off > 0; });
      men.forEach(function (x) {
        var on0 = x && cameAt(x); if (!x || !x.name || !(on0 > 0)) return; var on = Math.round(on0), out = x._for || offs.filter(function (o) { return Math.abs(+o.off - on) <= 1 && o.name !== x.name; })[0], s0 = scoreAt(on - 1);
        var ga = (+x.goals || 0) + (+x.assists || 0), hit = ga > 0 || (+x.rating || 0) >= 7;
        var sent = SL.filter(function (q) { return String(q.date || '').slice(0, 10) === String(r.date).slice(0, 10) && cn(q.in) === cn(x.name); })[0];
        var o = { date: r.date, opp: opp, on: on, who: cn(x.name), out: out ? cn(out.name) : '', ga: ga, g: +x.goals || 0, a: +x.assists || 0, rt: +x.rating || 0, hit: hit, chase: s0[0] < s0[1], ys: !!sent, rec: !!(sent && sent.rec), res: res };
        subs.push(o);
        rows.push({ date: r.date, opp: opp, min: on + "'", what: o.out ? ln(o.out) + ' → ' + ln(o.who) : ln(o.who) + ' 투입', ys: o.ys, rec: o.rec, c: ga ? 'ok' : hit ? 'ok' : o.rt > 0 && o.rt < 6.5 ? 'no' : 'mid', outTxt: ga ? (o.g ? o.g + '골' : '') + (o.g && o.a ? ' ' : '') + (o.a ? o.a + '도움' : '') : o.rt ? '평점 ' + o.rt.toFixed(1) : '기록 없음' });
      });
      TD.filter(function (q) { return q && q.date === String(r.date).slice(0, 10); }).forEach(function (q) { rows.push({ date: r.date, opp: opp, min: q.min || 'HT', what: '✓ ' + q.t, c: 'mid', outTxt: '비서 조언 했어요' }); if (TAC_RE.test(q.t)) tev.push({ i: rows._mi, date: r.date, opp: opp, what: q.t, src: '비서 조언 · ' + (q.min || 'HT') }); });
      // formation changed since the game before
      var f = formOf(r); if (f && prevF && f !== prevF) { tev.push({ i: rows._mi, date: r.date, opp: opp, what: prevF + ' → ' + f, f: f, src: '' }); fch[res === 'W' ? 'w' : res === 'D' ? 'd' : 'l']++; rows.push({ date: r.date, opp: opp, min: '경기 전', what: prevF + ' → ' + f, c: res === 'W' ? 'ok' : res === 'L' ? 'no' : 'mid', outTxt: us + '-' + th + ' ' + (res === 'W' ? '승' : res === 'D' ? '무' : '패') }); }
      if (f) prevF = f;
    });
    var n = subs.length, hits = subs.filter(function (s) { return s.hit; }).length, ga = subs.reduce(function (a, s) { return a + s.ga; }, 0);
    var chase = subs.filter(function (s) { return s.chase; }), late = chase.filter(function (s) { return s.on >= 75; }), early = chase.filter(function (s) { return s.on < 75; });
    var ys = subs.filter(function (s) { return s.ys; }), rec = subs.filter(function (s) { return s.rec; });
    return { M: M, tev: tacEvents(d, M, tev), n: n, hits: hits, ga: ga, ht: ht, fch: fch, rows: rows.sort(function (a, b) { var t = function (r) { return r.min === '경기 전' ? -1 : r.min === 'HT' ? 45.5 : parseInt(r.min, 10) || 0; }; return String(b.date).localeCompare(String(a.date)) || t(a) - t(b); }), chase: chase, late: late, early: early, ys: ys, rec: rec };
  }
  // the grade (the rule is on screen): 교체 적중률 vs 30%, 교체 골 관여 per 10 subs vs 1.5, 후반 바뀐 승점 per game vs 0
  function grade(B) {
    if (B.n < 8 || B.ht.n < 5) return null;
    var a = (B.hits / B.n - 0.3) * 10, b = (B.ga / B.n * 10 - 1.5), c = (B.ht.up - B.ht.down) / B.ht.n * 4, s = a + b + c;
    return s >= 4 ? 'A+' : s >= 2.5 ? 'A' : s >= 1.2 ? 'B+' : s >= 0 ? 'B' : s >= -1.5 ? 'C+' : s >= -3 ? 'C' : 'D';
  }
  function bossCard(d) {
    if (!d || !d.club) return ''; css(); var B = bossData(d); if (!B.M.length) return '';
    var G = grade(B), pct = B.n ? Math.round(B.hits * 100 / B.n) : 0, net = B.ht.up - B.ht.down;
    var lastRow = B.rows.filter(function (r) { return r.date === (B.rows[0] || {}).date; }).slice(-1)[0], sum = '<span class="tz-k">Boss</span><span class="tz-h">🧠 용병술 장부' + (lastRow ? ' · ' + esc(md(lastRow.date) + ' ' + lastRow.what + ' ' + (lastRow.outTxt || lastRow.out || '')) : '') + '</span><span class="tz-s">' + (G ? '등급 ' + G : B.n + '번 교체') + '</span>';
    var kp = '<div class="bs-kp"><div class="bs-gr"><div><b>' + (G || '—') + '</b><small>용병술 등급' + (G ? '' : '<br>8번 교체부터') + '</small></div></div>'
      + '<div class="bs-k"><em>교체 적중률</em><b>' + (B.n ? pct + '%' : '—') + '</b><small>투입 ' + B.n + '명 중 ' + B.hits + '명 골·도움·평점 7+</small></div>'
      + '<div class="bs-k"><em>교체 골 관여</em><b class="' + (B.ga ? 'g' : '') + '">' + B.ga + '</b><small>들어간 선수의 골 + 도움</small></div>'
      + '<div class="bs-k"><em>하프타임 뒤 바뀐 승점</em><b class="' + (net > 0 ? 'g' : net < 0 ? 'b' : '') + '">' + (net > 0 ? '+' : net < 0 ? '−' : '') + Math.abs(net) + '점</b><small>뒤집어 얻은 ' + B.ht.up + ' · 놓친 ' + B.ht.down + '</small></div>'
      + '<div class="bs-k"><em>전술 바꾼 경기</em><b>' + (B.fch.w + B.fch.d + B.fch.l ? B.fch.w + '승 ' + B.fch.d + '무 ' + B.fch.l + '패' : '—') + '</b><small>포메이션이 지난 경기와 다를 때</small></div></div>';
    var tbl = B.rows.length ? '<table class="bs-t"><tr><th>날짜</th><th>상대</th><th>분</th><th>결정</th><th class="r">결과</th></tr>' + B.rows.slice(0, 6).map(function (r) {
      var cl = r.c === 'ok' ? 'stx-ok' : r.c === 'no' ? 'stx-no' : 'stx-nx';
      return '<tr><td>' + esc(md(r.date)) + '</td><td>' + esc(r.opp || '') + '</td><td>' + esc(r.min) + '</td><td>' + esc(r.what) + (r.rec ? '<span class="bs-ys">비서 추천</span>' : r.ys ? '<span class="bs-ys">야고비로 교체</span>' : '') + '</td><td class="r"><span class="bs-r ' + cl + '">' + esc(r.outTxt || r.out || '') + '</span></td></tr>';
    }).join('') + '</table>' : '<p class="tz-empty">교체 · 전술 기록이 있는 경기가 쌓이면 여기에 줄이 생겨요.</p>';
    // one line verdict + one hint, from the numbers above only
    var lateHit = B.late.filter(function (s) { return s.ga > 0; }).length, earlyHit = B.early.filter(function (s) { return s.ga > 0; }).length, hint = '';
    if (B.late.length >= 2 && lateHit === 0 && (earlyHit > 0 || B.early.length === 0)) hint = '지고 있을 때 75분 뒤 교체 ' + B.late.length + '명은 골 관여 0 · 추격 교체는 70분 전에';
    else if (B.ht.down >= 4 && B.ht.down > B.ht.up) hint = '하프타임에 앞서다 놓친 승점 ' + B.ht.down + '점 · 리드 지키는 교체를 점검';
    if (!hint) { var bench = {}; B.rows.forEach(function (r) { if (/'$/.test(r.min) && r.c === 'ok' && /골|도움/.test(r.outTxt || '')) { var w = r.what.split(' → ').pop(); bench[w] = (bench[w] || 0) + 1; } }); var bk = Object.keys(bench).sort(function (a, b) { return bench[b] - bench[a]; })[0]; if (bk) hint = '벤치의 해결사: ' + bk + ' (교체로 골·도움 ' + bench[bk] + '경기)'; }
    var vs = '';
    if (B.rec.length >= 3) { var rh = B.rec.filter(function (s) { return s.hit; }).length, oth = B.n - B.rec.length, oh = B.hits - rh; vs = '<div class="bs-vs"><div><em>비서 추천 교체 (' + B.rec.length + '명)</em><b>적중 ' + Math.round(rh * 100 / B.rec.length) + '%</b></div><div><em>내가 고른 교체 (' + oth + '명)</em><b>' + (oth ? '적중 ' + Math.round(oh * 100 / oth) + '%' : '—') + '</b></div></div>'; }
    else if (lastRow || hint) vs = '<div class="bs-vs"><div><em>지난 경기 한 줄</em><b>' + (lastRow ? esc(md(lastRow.date) + ' ' + lastRow.opp + ' · ' + lastRow.what + ' · ' + (lastRow.outTxt || lastRow.out || '')) : '—') + '</b></div><div><em>다음 결정 힌트</em><b>' + esc(hint || '기록이 더 쌓이면 힌트가 나와요') + '</b></div></div>';
    var body = kp + tbl + vs + tacBook(B) + '<p class="tz-note">야고비가 저장한 이번 시즌 경기만 · 경기 끝나고 계산 (경기 중엔 안 함) · 적중 = 들어간 선수가 골·도움 또는 평점 7.0 이상 · 등급 = 적중률(30% 기준) + 교체 골 관여(10명당 1.5) + 후반 바뀐 승점 · ‘비서 추천’은 야고비 빠른 교체로 보낸 추천만</p>';
    var open = false; try { open = localStorage.getItem('yagobi.tale.open.boss') === '1'; } catch (e) { }
    return '<details class="card tz-card bs-card" data-tlfold="boss"' + (open ? ' open' : '') + '><summary>' + sum + '</summary><div class="tz-body">' + body + '</div></details>';
  }

  Y.mods.plot = {
    tick: safeTick,
    dir: function (d) { if (!tale() && Y.loadMod) { var id = 'plw' + Date.now(); Y.loadMod('tale', function () { var el = document.getElementById(id); if (!el) return; var t = document.createElement('div'); t.innerHTML = dirCard(Y.state && Y.state.data || d); el.replaceWith.apply(el, Array.prototype.slice.call(t.childNodes)); }); return '<div id="' + id + '"></div>'; } return dirCard(d); },
    boss: function (d) { return bossCard(d); },
    newsItem: newsItem,
    voice: voice,
    _: { gather: gather, pick: pick, bossData: bossData, ending: ending }
  };
})();
