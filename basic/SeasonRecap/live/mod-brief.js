/* Yagobi — ⚡ 경기 뒤 3줄 브리핑 · 새 소식 점 · 진행 템포
   "볼 게 많아서 겜 진행이 안 될 정도" → after each of our matches the dashboard shows only the three things that
   changed (position, injuries, milestones, coins, achievements…) in one band; everything else waits as a dot on its
   menu item until it is looked at. 진행 템포 (빠른/보통/몰입) switches the post-match pop-ups in one go.
   Reads only what 야고비 already reads; nothing is sent to FM. Kept per career in this browser. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.brief) return;
  var esc = Y.esc, num = Y.num || function (n) { return String(n); };
  var providers = [];

  // ── per-career store ─────────────────────────────────────
  function key(d) { return Y.careerKey ? Y.careerKey(d, 'brief') : 'yagobi.brief.' + (d.career || d.club || ''); }
  function load(d) { var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {}; s.seen = s.seen || {}; return s; }
  function save(d, s) { Y.saveJson(key(d), s); }

  // ── a small picture of the club we can compare after the next match ──
  function wallet() { try { return Y.shop && Y.shop.wallet ? Y.shop.wallet() : null; } catch (e) { return null; } }
  function monthsLeft(c, today) { var a = Date.parse(c), b = Date.parse(today); return isNaN(a) || isNaN(b) ? 99 : (a - b) / 2629800000; }
  function snap(d) {
    var st = d.status || {}, sq = d.squad || [], goals = {}, apps = {};
    sq.forEach(function (p) { if (p && p.name) { goals[p.name] = +p.goals || 0; apps[p.name] = +p.apps || 0; } });
    var yd = (d.youth || {}).debuts; yd = Array.isArray(yd) ? yd.length : +yd || 0;
    var fx = []; try { fx = (Y.loadJson(Y.careerKey(d, 'fxnews'), []) || []).map(function (x) { return x.id; }); } catch (e) { }
    return { fx: fx, pos: +st.position || 0, size: +st.size || 0, pts: +st.points || 0, played: +st.played || 0, gap: st.gap, leader: st.leader || '',
      inj: (d.injuries || []).map(function (x) { return x.player; }), goals: goals, apps: apps, codex: +((d.achievements || {}).codexEarned) || 0,
      troph: +d.trophyTotal || 0, ydeb: yd, coin: wallet(), mood: +((d.fans || {}).mood) || 0, board: (d.board || {}).overall || '',
      lvl: +((d.level || {}).level) || 0,
      exp: sq.filter(function (p) { return p && p.contract && monthsLeft(p.contract, d.gameDate) < 6; }).map(function (p) { return p.name; }) };
  }
  function lastKey(d) { var r = (d.recent || [])[0]; return r ? [r.date, r.opp, r.gf, r.ga].join('|') : ''; }
  function zoneOf(d, pos) { var t = (d.table || []).filter(function (x) { return +x.pos === pos; })[0]; return t ? t.zone || '' : ''; }
  var ZONE = { champion: '1위', europe: '유럽 대항전권', ucl: 'UCL권', uel: 'UEL권', promotion: '승격권', playoff: '플레이오프권', relegation: '강등권' };

  // ── what changed ─────────────────────────────────────────
  function changes(d, a, b) {
    var out = [], sq = d.squad || [], r = (d.recent || [])[0] || {};
    // position
    if (a.pos && b.pos && a.pos !== b.pos && a.played < b.played) {
      var up = b.pos < a.pos, zb = zoneOf(d, b.pos), za = zoneOf(d, a.pos), ztxt = zb !== za ? (zb ? (ZONE[zb] || '') + ' 진입' : (ZONE[za] || '') + ' 밖으로') : '';
      out.push({ pr: up ? 88 : 86, ic: up ? '📈' : '📉', h: a.pos + '위 → <b class="' + (up ? 'up' : 'dn') + '">' + b.pos + '위</b> ' + (up ? '▲' : '▼') + Math.abs(a.pos - b.pos),
        s: [ztxt, b.gap != null && b.pos > 1 ? '1위 ' + esc(Y.jos ? Y.jos(b.leader, '과', '와') : b.leader + '와') + ' ' + Math.abs(b.gap) + '점 차' : b.pos === 1 ? '선두!' : ''].filter(Boolean).join(' · '), go: 'now' });
    }
    // new injuries
    (d.injuries || []).forEach(function (x) {
      if (a.inj.indexOf(x.player) >= 0) return;
      var p = sq.filter(function (s) { return s.name === x.player; })[0], tot = (d.status || {}).goalsFor || 0;
      var share = p && tot ? Math.round((+p.goals || 0) * 100 / tot) : 0;
      var alt = p ? sq.filter(function (s) { return s.name !== p.name && s.pos === p.pos && !s.injured; }).sort(function (u, v) { return (v.rating || 0) - (u.rating || 0); })[0] : null;
      out.push({ pr: 95 + Math.min(4, share / 10), ic: '🩹', face: p, h: esc(x.player) + ' <em class="bad">부상 ' + esc(x.duration || '') + '</em>',
        s: [x.what ? esc(x.what) : '', share >= 10 ? '팀 득점 ' + share + '%' : '', alt ? '대신 ' + esc(Y.lastName ? Y.lastName(alt.name) : alt.name) + ' 추천' : ''].filter(Boolean).join(' · '), go: 'desk' });
    });
    a.inj.forEach(function (n) { if (b.inj.indexOf(n) < 0) out.push({ pr: 58, ic: '💪', h: esc(n) + ' <em class="ok">복귀</em>', s: '부상에서 돌아왔어요', go: 'squad' }); });
    // goal milestones & first goals
    sq.forEach(function (p) {
      var g0 = a.goals[p.name], g1 = +p.goals || 0; if (g0 == null || g1 <= g0) return;
      var mile = [5, 10, 15, 20, 25, 30].filter(function (m) { return g0 < m && g1 >= m; }).pop();
      if (mile) out.push({ pr: 70 + mile / 2, ic: '⚽', face: p, h: esc(p.name) + ' <em class="gold">시즌 ' + g1 + '골</em>', s: '리그 + 컵 합계' + (g1 > mile ? ' · ' + mile + '골 돌파' : '') + (g1 - g0 > 1 ? ' · 이번 경기 ' + (g1 - g0) + '골' : ''), go: 'stats' });   // num-label-v1: 제목과 합계가 같은 숫자 (예전: '시즌 15골' 옆에 '합계 16골')
      else if (!g0 && p.age && p.age <= 21) out.push({ pr: 78, ic: '🌱', face: p, h: esc(p.name) + ' <em class="gold">시즌 첫 골</em>', s: p.age + '세', go: 'stats' });
      else if (g1 - g0 >= 3) out.push({ pr: 84, ic: Y.yic ? Y.yic('hat', '🎩', '해트트릭') : '🎩', face: p, h: esc(p.name) + ' <em class="gold">해트트릭</em>', s: '시즌 ' + g1 + '골', go: 'stats' });
    });
    // youth debut
    if (b.ydeb > a.ydeb) out.push({ pr: 80, ic: '🌱', h: '유스 데뷔 <em class="gold">+' + (b.ydeb - a.ydeb) + '</em>', s: '이번 시즌 유스 데뷔 ' + b.ydeb + '명', go: 'youth' });
    // runs
    var st = d.status || {};
    if ((+st.winRun || 0) >= 3 && r.res === 'W') out.push({ pr: 60 + Math.min(15, st.winRun * 2), ic: '🔥', h: '<b>' + st.winRun + '연승</b> 중', s: '무패 ' + (st.unbeatenRun || st.winRun) + '경기', go: 'matches' });
    else if ((+st.unbeatenRun || 0) >= 5 && r.res !== 'L') out.push({ pr: 58 + Math.min(12, st.unbeatenRun), ic: '🛡️', h: '<b>' + st.unbeatenRun + '경기</b> 무패', s: '최근 폼 ' + esc(String(st.form || '').slice(-5)), go: 'matches' });
    // achievements · trophies · level
    if (b.troph > a.troph) out.push({ pr: 99, ic: '🏆', h: '<em class="gold">트로피 +' + (b.troph - a.troph) + '</em>', s: '커리어 통산 ' + b.troph + '개', go: 'trophy' });
    if (b.codex > a.codex) out.push({ pr: 74, ic: '🏅', h: '업적 <em class="gold">+' + (b.codex - a.codex) + '</em>', s: '도감 ' + b.codex + '개', go: 'ach' });
    if (b.lvl > a.lvl && a.lvl) out.push({ pr: 76, ic: '🎖️', h: '감독 <em class="gold">Lv.' + b.lvl + '</em>', s: esc((d.level || {}).title || ''), go: 'now' });
    // coins
    if (false && a.coin != null && b.coin != null && b.coin > a.coin) out.push(   /* yc-quiet-v1: coins stay in 클럽하우스 */{ pr: 42, ic: '🪙', h: '<em class="gold">+' + num(b.coin - a.coin) + ' Y</em>', s: '지갑 ' + num(b.coin) + ' Y코인', go: 'shop' });
    // board · fans
    // brief-board-v1 (idle QA 10:40 '…기뻐하고 있습니다.에서 바뀜'): the board's sentence without its full stop, the old one quoted.
    var bq = function (t) { return String(t || '').trim().replace(/[.。]+$/, ''); };
    if (a.board && b.board && a.board !== b.board && (!Y.boardGist || Y.boardGist(a.board) !== Y.boardGist(b.board))) out.push({ pr: 82, ic: '🏛️', h: '보드 평가 <b>' + esc(Y.boardGist ? Y.boardGist(b.board) : bq(b.board)) + '</b>', s: '이전: ‘' + esc(Y.boardGist ? Y.boardGist(a.board) : bq(a.board)) + '’', go: 'now' });   // bd-short-v1: the gist, and only when it changed
    if (a.mood && b.mood && Math.abs(b.mood - a.mood) >= 8) out.push({ pr: 50, ic: b.mood > a.mood ? '📣' : '😤', h: '팬 분위기 ' + (b.mood > a.mood ? '<b class="up">▲' : '<b class="dn">▼') + Math.abs(b.mood - a.mood) + '</b>', s: esc((d.fans || {}).label || ''), go: 'fans' });
    // contracts
    var newExp = b.exp.filter(function (n) { return a.exp.indexOf(n) < 0; });
    if (newExp.length) out.push({ pr: 52, ic: '✍️', h: '계약 6개월 남음 <b>' + newExp.length + '명</b>', s: newExp.slice(0, 2).map(function (n) { return esc(Y.lastName ? Y.lastName(n) : n); }).join(', '), go: 'desk' });
    // fx-news-v1: FM's fixture news since the last brief (friendly set/cancelled, draws), one quiet line
    try { var FN = (Y.loadJson(Y.careerKey(d, 'fxnews'), []) || []).filter(function (x) { return x && a.fx && a.fx.indexOf(x.id) < 0; }); if (FN.length) { var f0 = FN[FN.length - 1]; out.push({ pr: 58, ic: f0.k === 'x' ? '📅' : f0.k === 'd' ? '🎲' : '✅', h: esc(f0.t), s: FN.length > 1 ? '일정 소식 ' + FN.length + '개' : '일정 소식', go: 'game' }); } } catch (e) { }
    // other mods (공약 · 시즌 트랙 · …)
    providers.forEach(function (f) { try { out = out.concat(f(d, a, b) || []); } catch (e) { } });
    return out;
  }
  function pick(list) {
    list.sort(function (u, v) { return v.pr - u.pr; });
    var out = [], ics = {};
    list.forEach(function (x) { if (out.length >= 3 || ics[x.ic]) return; ics[x.ic] = 1; out.push(x); });
    return { top: out, more: list.filter(function (x) { return out.indexOf(x) < 0; }).slice(0, 6) };
  }

  // ── 진행 템포 ────────────────────────────────────────────
  var TEMPO = {
    fast: { name: '빠른', icon: '⏩', note: '경기 뒤엔 3줄 띠만. 나머지는 메뉴 점으로', off: ['match', 'ach', 'walk', 'lab', 'paper', 'bigmatch', 'challenge', 'program'] },
    normal: { name: '보통', icon: '▶️', note: '결과 팝업 · 카드 팩 · 업적 카드까지', off: ['walk', 'lab'] },
    deep: { name: '몰입', icon: '🎬', note: '팝업 · 연출 · 신문 · 데이터 카드 전부', off: [] }
  };
  var POPK = ['match', 'ach', 'pack', 'walk', 'window', 'rewind', 'review', 'trophy', 'challenge', 'bigmatch', 'lab', 'paper', 'program'];
  function tempo() { try { return localStorage.getItem('yagobi.tempo') || ''; } catch (e) { return ''; } }
  function setPop(k, on) { try { if (k === 'ach') localStorage.setItem('yagobi.achpop', on ? 'on' : 'off'); else localStorage.setItem('yagobi.pop.' + k, on ? 'on' : 'off'); } catch (e) { } }
  function setTempo(t, quiet) {
    var T = TEMPO[t]; if (!T) return;
    try { localStorage.setItem('yagobi.tempo', t); } catch (e) { }
    POPK.forEach(function (k) { setPop(k, T.off.indexOf(k) < 0); });
    if (!quiet && Y.toast) Y.toast(T.icon, '진행 템포: ' + T.name, T.note, false);
    paint();
  }
  // the pop-up switches were changed by hand in 설정 → the tempo shows "직접"
  function tempoNow() { var t = tempo(); if (!TEMPO[t]) return ''; var T = TEMPO[t], ok = POPK.every(function (k) { var on = Y.popOn ? Y.popOn(k) : true; return on === (T.off.indexOf(k) < 0); }); return ok ? t : 'own'; }
  // 빅매치 뒤엔 몰입: on a derby · final · title match day the fast tempo lets the pop-ups through, and comes back after
  function bigDay(d, s) {
    if (tempo() !== 'fast' || s.noBig) return;
    var nx = (d.next || [])[0], bm = null; try { bm = Y.bigMatchOf ? Y.bigMatchOf(d) : null; } catch (e) { }
    var today = String(d.gameDate || ''), on = !!(bm && nx && nx.date === today);
    if (on && !s.bigOn) { s.bigOn = today; POPK.forEach(function (k) { setPop(k, true); }); save(d, s); }
    else if (!on && s.bigOn && s.bigOn !== today) { s.bigOn = ''; POPK.forEach(function (k) { setPop(k, TEMPO.fast.off.indexOf(k) < 0); }); save(d, s); }
  }

  // ── 새 소식 점 (a dot on the menu item until it is looked at) ──
  var SIG = {
    squad: function (d) { return (d.injuries || []).map(function (x) { return x.player; }).sort().join(',') + '|' + (d.issues || []).length; },
    desk: function (d) { return (d.squad || []).filter(function (p) { return p.contract && monthsLeft(p.contract, d.gameDate) < 6; }).length; },
    youth: function (d) { var y = d.youth || {}; return (y.players || []).length + '|' + (Array.isArray(y.debuts) ? y.debuts.length : y.debuts || 0) + '|' + (y.previewTitle || ''); },
    scout: function (d) { return (d.scouting || []).length; },
    market: function (d) { var m = d.market || {}; return (m.arrivals || []).length + '|' + (m.departures || []).length; },
    story: function (d) { return (d.paper || {}).headline || ''; },
    matches: function (d) { return lastKey(d); },
    trophy: function (d) { return +d.trophyTotal || 0; },
    fans: function (d) { return (d.fans || {}).label || ''; }
  };
  var COUNT = {
    squad: function (d, old) { var o = String(old || '').split('|')[0].split(','); return (d.injuries || []).filter(function (x) { return o.indexOf(x.player) < 0; }).length; },
    scout: function (d, old) { return Math.max(0, (d.scouting || []).length - (+old || 0)); },
    market: function (d, old) { var o = String(old || '0|0').split('|'), m = d.market || {}; return Math.max(0, (m.arrivals || []).length - (+o[0] || 0)) + Math.max(0, (m.departures || []).length - (+o[1] || 0)); }
  };
  function dots(d, s) {
    var cur = (Y.state && Y.state.view) || '', changed = false;
    Object.keys(SIG).forEach(function (v) {
      var sg = ''; try { sg = String(SIG[v](d)); } catch (e) { return; }
      var hub = v; try { var H = Y.hubs || {}; Object.keys(H).forEach(function (h) { if (H[h].some(function (x) { return x[0] === v; })) hub = h; }); } catch (e) { }
      if (s.seen[v] == null || cur === v) { if (s.seen[v] !== sg) { s.seen[v] = sg; changed = true; } }
      var b = document.querySelector('#subs .sub[data-view="' + hub + '"]'); if (!b) return;
      var dot = b.querySelector('.yb-dot'), fresh = s.seen[v] !== sg && cur !== v;
      if (!fresh) { if (dot) dot.remove(); return; }
      var n = 0; try { n = COUNT[v] ? COUNT[v](d, s.seen[v]) : 0; } catch (e) { }
      if (!dot) { dot = document.createElement('b'); dot.className = 'yb-dot'; b.insertBefore(dot, b.querySelector('kbd')); }
      dot.textContent = n > 0 ? (n > 9 ? '9+' : String(n)) : ''; dot.classList.toggle('n', n > 0); dot.title = n > 0 ? '새로 볼 것 ' + n + '개' : '바뀐 게 있어요';
    });
    if (changed) save(d, s);
  }
  function unseen(d, s) {
    var out = [], L = { squad: ['👥', '스쿼드', '부상 · 불만'], desk: ['🩺', '뎁스 · 계약', '계약 · 메디컬'], youth: ['🌱', '아카데미', '유스 소식'], scout: ['🔭', '스카우팅', '새 후보'], market: ['💼', '이적시장', '영입 · 방출'], story: ['📰', '뉴스룸', '신문 1면'], matches: ['🗂️', '경기 리포트', '지난 경기'], trophy: ['🏆', '트로피룸', '새 트로피'], fans: ['📣', '팬', '팬 분위기'] };
    Object.keys(SIG).forEach(function (v) { var sg = ''; try { sg = String(SIG[v](d)); } catch (e) { return; } if (s.seen[v] != null && s.seen[v] !== sg && L[v]) out.push([v].concat(L[v])); });
    return out;
  }

  // ── the band on 대시보드 ─────────────────────────────────
  var state = { d: null, s: null };
  function band(d, s) {
    var B = s.cur, tp = tempoNow(), T = TEMPO[tp], un = unseen(d, s);
    var tempoSeg = '<div class="yb-tempo" title="진행 템포: 경기 뒤 팝업을 한 번에 바꿔요">' + ['fast', 'normal', 'deep'].map(function (k) { return '<button type="button" data-ybtempo="' + k + '" class="' + (tp === k ? 'on' : '') + '" title="' + esc(TEMPO[k].note) + '">' + TEMPO[k].icon + ' ' + TEMPO[k].name + '</button>'; }).join('') + (tp === 'own' ? '<span class="yb-own" title="설정에서 팝업을 직접 바꿨어요">직접</span>' : '') + '</div>';
    // wel-mini-v1 (Yagobi-Lite audit ③, jacob 12-14 card): in a short window (under 860 px tall, e.g. 1203×616) the three pictures pushed
    //   다음 경기 below the fold. There the welcome is one line (the same three steps in words + the three links); '그림으로 보기' opens the pictures.
    if (welcome() && v6on() && Y.mods.dayhome && d.club && !Y.state.noClub) return '';   // day-v1: the first-day sheet says it
    if (welcome() && v6on() && !state.wOpen && d.club && Y.state && !Y.state.noClub && !Y.state.offline && !Y.state.fails &&
        ((d.status && d.status.played > 0) || (d.squad && d.squad.length))) {
      return '<div class="yb-band yb-intro yb-welcome yw-mini"><div class="yb-hd"><span><b>' + esc(d.club) + '</b> · FM 연결됨</span>' +
        '<button type="button" class="yb-more" data-ybwopen>연결 안내 펼치기</button><button type="button" class="yb-more" data-ybwelc="ok">닫기</button></div></div>';
    }
    if (welcome() && v6on() && !state.wOpen && (window.innerHeight || 900) < 860) return '<div class="yb-band yb-intro yb-welcome yw-mini"><div class="yb-hd"><span>👋 <b>야고비 처음이세요?</b> ① FM을 켜요 → ② 야고비가 읽어요 → ③ 홈 맨 위 \'다음 할 일\'을 보고 FM으로</span><button type="button" class="yb-more" data-ybwopen>그림으로 보기</button><button type="button" class="yb-more" data-ybwelc="ok">알겠어요</button></div>'
      + '<div class="yw-links">' + [['game', '⚽', '경기는 그냥 하세요', '경기를 하면 자동으로 경기 화면이 돼요 · FM 위 팬 채팅은 ✥ 버튼으로 옮겨요'], ['find', '🔎', '모르면 찾기', '위쪽 🔎 찾기에 "이적", "xG"를 치면 화면과 뜻이 나와요'], ['set', '⚙️', '줄이고 싶으면 설정', '왼쪽 아래 ⚙️ 설정 · 테마에서 팝업 줄이기, 글자 크기, 경기 중 창 위치를 골라요']].map(function (x) { return '<button type="button" class="yw-l" data-ybwelc="' + x[0] + '" title="' + esc(x[3]) + '"><i>' + x[1] + '</i>' + x[2] + '</button>'; }).join('') + '</div></div>';
    if (welcome()) return '<div class="yb-band yb-intro yb-welcome"><div class="yb-hd"><span>👋 <b>야고비 처음이세요?</b> 이 세 가지만 알면 돼요</span><small>FM을 켜 두면 야고비가 알아서 읽어요 · 게임에는 아무것도 바꾸지 않아요</small><button type="button" class="yb-more" data-ybwelc="ok">알겠어요</button></div>'
      // es-v1 (UI redo 공통 틀): under 6 the welcome opens with three pictures — FM 켜기 → 야고비가 읽기 → 다음 할 일 (v6-welc.css, first run only)
      + (v6on() && Y.esCss ? (Y.esCss('ywCss', 'v6-welc.css'), '<div class="yw-steps">' + [['FM을 켜요', '세이브를 불러오면 야고비가 알아서 연결돼요 · 따로 누를 건 없어요'], ['야고비가 읽어요', '순위 · 선수 · 다음 경기를 FM에서 읽어 와요 · FM 저장 파일은 건드리지 않아요'], ['다음 할 일을 보고 FM으로', '홈 맨 위 \'다음 할 일\'을 보고 FM에서 진행하면 돼요']].map(function (x, i) { return '<div class="yw-c"><i class="yw-art yw-' + (i + 1) + '" aria-hidden="true"></i><p><b><em>' + (i + 1) + '</em>' + x[0] + '</b>' + x[1] + '</p></div>'; }).join('') + '</div>') : '')
      + '<div class="' + (v6on() ? 'yw-links' : 'yb-cs') + '">' + [['game', '⚽', '경기는 그냥 하세요', '경기를 하면 자동으로 경기 화면이 돼요 · FM 위 팬 채팅은 ✥ 버튼으로 옮겨요'], ['find', '🔎', '모르면 찾기', '위쪽 🔎 찾기에 "이적", "xG"를 치면 화면과 뜻이 나와요 · 점선 밑줄은 마우스를 올려 보세요'], ['set', '⚙️', '줄이고 싶으면 설정', '왼쪽 아래 ⚙️ 설정 · 테마에서 팝업 줄이기, 글자 크기, 경기 중 창 위치를 골라요']].map(function (x) { return v6on() ? '<button type="button" class="yw-l" data-ybwelc="' + x[0] + '" title="' + esc(x[3]) + '"><i>' + x[1] + '</i>' + x[2] + '</button>' : '<button type="button" class="yb-c" data-ybwelc="' + x[0] + '"><i class="yb-ic">' + x[1] + '</i><span><b>' + x[2] + '</b><small>' + x[3] + '</small></span></button>'; }).join('') + '</div></div>';
    if (!B || B.closed || !B.top || !B.top.length) {
      if (!tp && !s.introDone && v6on()) return '';   // pol-home-v2: under 6 the chooser sits in the 홈 one-line strip (introSeg)
      if (!tp && !s.introDone) return '<div class="yb-band yb-intro"><div class="yb-hd"><span>⚡ <b>진행 템포</b> 고르기</span><small>경기 뒤 팝업이 많아 진행이 끊기면 ‘빠른’을 골라 보세요. 바뀐 것 3개만 띠로 보여줘요.</small>' + tempoSeg + '<button type="button" class="yb-x" data-ybintro title="닫기">✕</button></div></div>';
      return '';
    }
    // brief-old-v1 (블랙번 7/2: '지난 경기 뒤 바뀐 것 · 왓퍼드 2-0 (5/01)' and 'Barrett 계약 얼마 안 남았어요' two months on, Barrett gone 6/30): a band
    // older than 14 game days is not news any more
    if (B.day && d && d.gameDate && Date.parse(d.gameDate) - Date.parse(B.day) > 14 * 864e5) return '';
    if (B.day && d && d.gameDate && String(B.day).slice(0, 10) > String(d.gameDate).slice(0, 10)) return '';   // brief-future-v1 (브래드퍼드 새 커리어 7/13: the 9/01 케임브리지 band of a later day stayed): a band from after FM's date is another save's
    var r = B.res || {}, resTxt = r.opp ? esc(r.opp) + (r.home ? ' 홈' : ' 원정') + ' <b class="r' + (r.res || '') + '">' + r.gf + '-' + r.ga + ' ' + ({ W: '승', D: '무', L: '패' }[r.res] || '') + '</b>' : '';
    var cards = B.top.map(function (x) {
      var f = ''; if (x.face && x.face.id != null) { try { f = Y.faceHtml(x.face.id, x.face.name, 'yb-face'); } catch (e) { } }
      return '<button type="button" class="yb-c" data-ybgo="' + esc(x.go || '') + '">' + (f || '<i class="yb-ic">' + x.ic + '</i>') + '<span><b>' + x.h + '</b>' + (x.s ? '<small>' + x.s + '</small>' : '') + '</span></button>';
    }).join('');
    var more = (B.more || []).length + un.length, fold = foldOn();
    // v5.22 (jacob "이것도 접을수있게"): folds to its title line with the three headlines as small chips, remembered
    var fl = fold ? '<span class="yb-fl">' + B.top.map(function (x) { return '<button type="button" data-ybgo="' + esc(x.go || '') + '">' + (x.ic || '') + ' ' + String(x.h || '').replace(/<em[^>]*>.*?<\/em>/g, '').replace(/<[^>]+>/g, '').trim() + '</button>'; }).join('') + '</span>' : '';
    return '<div class="yb-band' + (fold ? ' yb-folded' : '') + '"><div class="yb-hd"><span>⚡ <b>지난 경기 뒤 바뀐 것</b>' + (resTxt ? ' · ' + resTxt : '') + '</span><small>' + esc(String(B.day || '').replace(/-/g, '.')) + ' · 이것만 보고 넘어가도 돼요</small>' + tempoSeg
      + (more ? '<button type="button" class="yb-more" data-ybmore>못 본 것 <b>' + more + '</b> ▾</button>' : '') + '<button type="button" class="yb-fold" data-ybfold title="' + (fold ? '펼치기' : '한 줄로 접기 · 기억해요') + '">' + (fold ? '펼치기 ▾' : '접기 ▴') + '</button><button type="button" class="yb-x" data-ybclose title="다음 경기까지 닫기">✕</button></div>'
      + (fold ? fl : '<div class="yb-cs">' + cards + '</div>')
      + '<div class="yb-list" hidden>' + (B.more || []).map(function (x) { return '<button type="button" data-ybgo="' + esc(x.go || '') + '"><i>' + x.ic + '</i><b>' + x.h + '</b><small>' + (x.s || '') + '</small></button>'; }).join('')
      + un.map(function (u) { return '<button type="button" data-ybgo="' + u[0] + '"><i>' + u[1] + '</i><b>' + u[2] + '</b><small>' + u[3] + ' · 아직 안 봤어요</small></button>'; }).join('') + '</div></div>';
  }
  function v6on() { return document.body.classList.contains('v6'); }
  // pol-home-v2 (Fable 12-07 '위쪽 띠 4줄을 한 줄로'): the 진행 템포 chooser as a small piece of 홈's one line (mod-rooms news()).
  //   Shown until a tempo is picked or ✕; after that it lives in 설정 › 알림 · 소리 › 진행 템포.
  function introSeg() {
    var s = state.s; if (!s || welcome() || tempoNow() || s.introDone) return '';
    if (s.cur && !s.cur.closed && s.cur.top && s.cur.top.length) return '';
    return '<span class="v6n-tempo" title="경기 뒤 팝업이 많아 진행이 끊기면 ‘빠른’을 골라 보세요 · 고르면 사라지고 설정 › 알림 · 소리에 남아요"><b>⚡ 진행 템포</b>' + ['fast', 'normal', 'deep'].map(function (k) { return '<button type="button" data-ybtempo="' + k + '" title="' + esc(TEMPO[k].note) + '">' + TEMPO[k].icon + ' ' + TEMPO[k].name + '</button>'; }).join('') + '<button type="button" class="v6n-x" data-ybintro title="닫기 · 설정에서 바꿀 수 있어요">✕</button></span>';
  }
  function introGone() { var x = document.querySelector('#v6news .v6n-tempo'); if (!x) return; var n = x.parentNode; x.remove(); if (n && !n.querySelector('button')) n.remove(); }
  function welcome() { try { return localStorage.getItem('yagobi.welcome') === 'show'; } catch (e) { return false; } }   // welcome-v1 (set by app.js on a fresh install)
  function foldOn() { try { return localStorage.getItem('yagobi.brief.fold') === '1'; } catch (e) { return false; } }
  function paint() {
    var d = state.d, s = state.s; if (!d || !s) return;
    var v = document.getElementById('view-now'); if (!v) return;
    var el = document.getElementById('yb-wrap'), h = band(d, s);
    if (!h) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'yb-wrap'; }
    if (el.parentNode !== v || v.firstChild !== el) v.insertBefore(el, v.firstChild);
    var open = el.querySelector('.yb-list') && !el.querySelector('.yb-list').hidden;
    if (el._h !== h) { el.innerHTML = h; el._h = h; if (open) { var l = el.querySelector('.yb-list'); if (l) l.hidden = false; } }
  }
  var mo = null;
  function watch() {
    var v = document.getElementById('view-now'); if (!v || mo) return;
    mo = new MutationObserver(function () { if (!document.getElementById('yb-wrap') || v.firstChild && v.firstChild.id !== 'yb-wrap') { mo.disconnect(); paint(); mo.observe(v, { childList: true }); } });
    mo.observe(v, { childList: true });
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target : null; if (!t || !state.d) return;
    var b;
    if ((b = t.closest('[data-ybtempo]'))) { setTempo(b.getAttribute('data-ybtempo')); state.s.introDone = 1; save(state.d, state.s); paint(); introGone(); return; }
    if (t.closest('[data-ybwopen]')) { state.wOpen = 1; paint(); return; }   // wel-mini-v1
    if ((b = t.closest('[data-ybwelc]'))) { var w = b.getAttribute('data-ybwelc'); try { localStorage.setItem('yagobi.welcome', 'done'); } catch (er) { } paint();   // welcome-v1
      if (w === 'game') Y.navGo('game'); else if (w === 'find') { var fb = document.getElementById('yfBtn'); if (fb) fb.click(); } else if (w === 'set') { var sb = document.getElementById('notiBtn'); if (sb) sb.click(); } return; }
    if (t.closest('[data-ybintro]')) { state.s.introDone = 1; save(state.d, state.s); paint(); introGone(); return; }
    if (t.closest('[data-ybclose]')) { if (state.s.cur) state.s.cur.closed = 1; save(state.d, state.s); paint(); return; }
    if (t.closest('[data-ybfold]')) { try { localStorage.setItem('yagobi.brief.fold', foldOn() ? '0' : '1'); } catch (er) { } paint(); return; }
    if (t.closest('[data-ybmore]')) { var l = document.querySelector('#yb-wrap .yb-list'); if (l) l.hidden = !l.hidden; return; }
    if ((b = t.closest('[data-ybgo]'))) { var g = b.getAttribute('data-ybgo'); if (g === 'shop') { if (Y.shop) Y.shop.open(''); } else if (g && g !== 'now') Y.navGo(g); return; }
  });

  function tick(d) {
    if (!d || !d.club) return;
    if (state.d && (state.d.career || state.d.club) !== (d.career || d.club)) state.s = null;
    var s = state.s || load(d); state.d = d; state.s = s;
    var k = lastKey(d), now = snap(d);
    if (!s.pre || !s.key) { s.pre = now; s.key = k; save(d, s); }
    else if (k && ((s.cur && s.cur.day && d.gameDate && String(s.cur.day).slice(0, 10) > String(d.gameDate).slice(0, 10)) || (k !== s.key && now.played < s.pre.played))) { s.cur = null; s.pre = now; s.key = k; save(d, s); }   // pr122-h: an older save was loaded
    else if (k && k !== s.key && now.played >= s.pre.played) {
      var r = (d.recent || [])[0] || {}, P = pick(changes(d, s.pre, now));
      if (!P.top.length) P.top = [{ pr: 1, ic: '📅', h: '다음 경기 ' + esc(((d.next || [])[0] || {}).opp || ''), s: '바뀐 게 크게 없어요', go: 'predict' }];
      // keep the HTML pieces (strings) only; faces keep id + name
      var strip = function (x) { return { ic: x.ic, h: x.h, s: x.s, go: x.go, face: x.face && x.face.id != null ? { id: x.face.id, name: x.face.name } : null }; };
      s.cur = { key: k, day: d.gameDate, res: { opp: r.opp, home: r.home, res: r.res, gf: r.gf, ga: r.ga }, top: P.top.map(strip), more: P.more.map(strip) };
      s.key = k; s.pre = now; save(d, s);
    } else if (k === s.key) { s.pre = now; }   // keep the picture fresh between matches (not saved every poll)
    bigDay(d, s);
    css(); dots(d, s); paint(); watch(); findReg();
  }

  // Ctrl+K: 진행 템포 · 브리핑 다시 보기
  var findDone = false;
  function findReg() { if (findDone || !Y.find) return; findDone = true; Y.find.add(function () {
    var out = ['fast', 'normal', 'deep'].map(function (k) { return { g: '바로 하기', icon: TEMPO[k].icon, t: '진행 템포: ' + TEMPO[k].name, s: TEMPO[k].note, k: '템포 진행 속도 팝업 ' + TEMPO[k].name, go: function () { setTempo(k); } }; });
    out.push({ g: '바로 하기', icon: '⚡', t: '지난 경기 브리핑 다시 보기', s: '대시보드 맨 위 띠', k: '브리핑 요약 바뀐 것', go: function () { if (state.s && state.s.cur) { state.s.cur.closed = 0; save(state.d, state.s); } Y.navGo('now'); paint(); } });
    return out;
  }); }

  function css() {
    if (document.getElementById('yb-css')) return;
    var c = document.createElement('style'); c.id = 'yb-css';
    c.textContent = '#yb-wrap{margin:0 0 14px}'
      + '.yb-band{border:1px solid rgba(var(--acc-rgb),.42);border-radius:var(--r);background:linear-gradient(90deg,rgba(var(--acc-rgb),.10),var(--panel) 45%);padding:10px 12px 12px}'
      + '.yb-intro{padding:8px 12px}.yb-intro .yb-hd{margin:0}'
      + '.yb-hd{display:flex;align-items:center;gap:10px;margin-bottom:9px;min-width:0}.yb-hd>span{font-size:14px;white-space:nowrap}.yb-hd>span b{font-weight:800}'
      + '.yb-hd>small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}'
      + '.yb-hd b.rW{color:var(--ok)}.yb-hd b.rL{color:var(--bad)}.yb-hd b.rD{color:var(--muted)}'
      + '.yb-tempo{display:flex;gap:2px;padding:2px;border-radius:9px;background:var(--soft);border:1px solid var(--line);flex:none;align-items:center}'
      + '.yb-tempo button{border:0;background:none;color:var(--muted);font-size:12px;font-weight:700;padding:4px 9px;border-radius:7px}.yb-tempo button.on{background:var(--panel);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.3)}'
      + '.yb-own{font-size:11px;color:var(--warn);padding:0 6px;font-weight:700}'
      + '.yb-more{flex:none;border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px}.yb-more b{color:var(--acc)}'
      + '.yb-fold{flex:none;border:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:12px;font-weight:700;padding:3px 10px;border-radius:999px;cursor:pointer}.yb-fold:hover{color:var(--ink,#fff)}'
      + '.yb-folded{padding-bottom:8px}.yb-fl{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.yb-fl button{border:1px solid var(--line);background:var(--soft);color:var(--ink,var(--uin38, #e6ebf2));font-size:12px;padding:3px 10px;border-radius:999px;cursor:pointer;white-space:nowrap}.yb-fl button:hover{border-color:var(--accent,var(--uic3_17_1, #f2c14e))}'
      + '.yb-x{flex:none;border:0;background:none;color:var(--faint);font-size:14px;padding:2px 6px;border-radius:6px}.yb-x:hover{color:var(--ink);background:var(--soft)}'
      + '.yb-cs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}'
      + '.yw-mini.yb-welcome{padding-top:10px;padding-bottom:10px}.yw-mini .yb-hd{flex-wrap:wrap;row-gap:4px}.yw-mini .yb-hd b{font-size:15px}.yw-mini .yw-links{margin-top:6px}.yw-mini .yw-l{padding-top:4px;padding-bottom:4px}'
      + '.yb-welcome .yb-c small{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.35}@container (max-width:700px){.yb-welcome .yb-cs{grid-template-columns:1fr}}'
      + '.yb-c{display:flex;align-items:center;gap:12px;text-align:left;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);min-width:0;min-height:62px}'
      + '.yb-c:hover{border-color:rgba(var(--acc-rgb),.5)}'
      + '.yb-ic{font-style:normal;font-size:26px;line-height:1;flex:none;width:38px;text-align:center}'
      + '.yb-face{width:38px;height:38px;border-radius:50%;object-fit:cover;flex:none;background:var(--panel)}'
      + '.yb-c>span{display:flex;flex-direction:column;min-width:0}.yb-c b{font-size:16px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yb-c small{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yb-c em,.yb-list em{font-style:normal;font-size:12px;font-weight:800;padding:1px 6px;border-radius:5px;margin-left:4px;vertical-align:2px}'
      + '.yb-c em.bad,.yb-list em.bad{background:rgba(var(--uic1_13_2r, 229, 96, 79), .16);color:var(--bad)}.yb-c em.ok,.yb-list em.ok{background:rgba(var(--uic5_14_1r, 63, 191, 127), .15);color:var(--ok)}.yb-c em.gold,.yb-list em.gold{background:rgba(var(--uic3_17_1r, 242, 193, 78), .16);color:var(--uic3_17_1, #f2c14e)}'
      + '.yb-c b.up,.yb-list b.up{color:var(--ok)}.yb-c b.dn,.yb-list b.dn{color:var(--bad)}'
      + '.yb-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 12px;margin-top:10px;padding-top:10px;border-top:1px solid var(--line)}'
      + '.yb-list button{display:flex;align-items:baseline;gap:8px;border:0;background:none;color:var(--ink);text-align:left;padding:4px 6px;border-radius:6px;min-width:0}.yb-list button:hover{background:var(--soft)}'
      + '.yb-list i{font-style:normal}.yb-list b{font-weight:700;white-space:nowrap}.yb-list small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#subs .sub .yb-dot{width:7px;height:7px;border-radius:50%;background:var(--acc);margin-left:auto;margin-right:6px;flex:none;font-style:normal}'
      + '#subs .sub .yb-dot.n{width:auto;height:auto;min-width:17px;padding:1px 5px;border-radius:9px;background:var(--uic1_13_2, #e5534b);color:#fff;font-size:10px;font-weight:800;line-height:1.4;text-align:center}'
      + '@media (max-width:1180px){.yb-hd>small{display:none}.yb-cs{grid-template-columns:1fr}}';
    document.head.appendChild(c);
  }

  Y.brief = { add: function (fn) { if (typeof fn === 'function') providers.push(fn); }, tempo: tempoNow, setTempo: setTempo, introSeg: introSeg };
  Y.mods.brief = { tick: tick, paint: paint };
})();
