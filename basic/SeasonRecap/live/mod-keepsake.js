// keepsake-v1 (jacob 12-22 15:26 KST "코인도 추천하는거 넣어" = coin sheet A + B): coins buy a line in the club's own record instead of a look.
//   A 감독이 주는 상: once a season, late in the season, one player gets an award named by the manager (덱 기록실).
//   B 명경기 액자: up to three matches a season hang framed in the 트로피룸.
// Records only: nothing is sent to FM, no draws. Loaded only when 덱 기록실 or the 트로피룸 is opened. Store: careerKey 'keepsake'.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.keepsake) return;
  var api = Y.mods.keepsake = {}, esc = Y.esc, redraw = {}, armed = '';
  var AWARD_Y = 2000, FRAME_Y = 800, FRAME_MAX = 3, PER = 1000;
  var TITLES = ['올해의 헌신상', '감독이 가장 믿은 선수', '조용한 영웅상'];

  function key(d) { return Y.careerKey(d, 'keepsake'); }
  function load(d) { var S = Y.loadJson(key(d), null); if (!S || typeof S !== 'object') S = {}; S.awards = Array.isArray(S.awards) ? S.awards : []; S.frames = Array.isArray(S.frames) ? S.frames : []; return S; }
  function md(x) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(x || '')); return m ? m[1] + '.' + m[2] + '.' + m[3] : ''; }
  function nm(n) { try { return Y.lastName(n) || n; } catch (e) { return n; } }
  function won(y) { return y.toLocaleString('ko-KR') + ' Y'; }
  function resWord(r) { return r === 'W' ? '승' : r === 'D' ? '무' : r === 'L' ? '패' : ''; }
  function note(icon, a, b) { try { Y.toast(icon, a, b, ''); } catch (e) { } }
  // coins leave through the shop's own ledger (mod-fanchat x3Spend), so the wallet, the log and the other window agree
  // The keepsake is written first and taken back when the coins do not go through, so no coin is spent for nothing.
  function pay(d, k, y, label, put, done) {
    Y.loadMod('fanchat', function () {
      var ok = false, now = Y.state && Y.state.data, S = load(d), was = JSON.stringify(S);
      if (!now || now.archive || key(now) !== key(d)) return done(false, 1);
      put(S); if (Y.saveJson(key(d), S) === false) return done(false, 1);
      try { var X3 = Y.shop && Y.shop.__x3, X = Y.shop && Y.shop.__x; if (X3 && X && X3.spend(k, y * PER, label)) { X.save(); ok = true; } } catch (e) { ok = false; }
      if (!ok) Y.saveJson(key(d), JSON.parse(was));
      done(ok);
    });
  }

  function css() {
    if (document.getElementById('ks-css')) return;
    var s = document.createElement('style'); s.id = 'ks-css';
    s.textContent = [
      '.ks{padding:14px 18px;margin:0 0 14px;border:1px solid var(--hair);border-radius:12px;background:var(--panel);color:var(--ink);font-variant-numeric:tabular-nums}',
      '.ks h3{margin:0 0 8px;font-size:15px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.ks h3 small{font-weight:500;font-size:13px;color:var(--muted)}',
      '.ks-note{margin:6px 0 0;font-size:13px;color:var(--muted);line-height:1.5}.ks-note b{color:var(--ink)}',
      '.ks-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}',
      '.ks-chips button,.ks-go{min-height:36px;padding:6px 12px;border:1px solid var(--hair);border-radius:18px;background:transparent;color:var(--ink);font:inherit;font-size:13px;cursor:pointer}',
      '.ks-chips button:hover{border-color:#e2b44d}.ks-chips button.on{border-color:#e2b44d;background:rgba(226,180,77,.16);font-weight:700}',
      '.ks-chips small{color:var(--muted);margin-left:5px}',
      '.ks-own{min-height:36px;padding:6px 12px;border:1px solid var(--hair);border-radius:18px;background:transparent;color:var(--ink);font:inherit;font-size:13px;width:min(100%,16em)}',
      '.ks-go{border-color:#e2b44d;background:#e2b44d;color:#1b1405;font-weight:800}.ks-go[disabled]{opacity:.45;cursor:default}.ks-go.arm{background:#f6d27a}',
      '.ks-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-top:8px}',
      '.ks-list{margin-top:10px;font-size:14px}.ks-list p{display:grid;grid-template-columns:5.2em minmax(0,1fr) auto;gap:10px;margin:0;padding:6px 0;border-top:1px solid var(--hair)}.ks-list p span{color:var(--muted);overflow-wrap:anywhere}.ks-list p b{overflow-wrap:anywhere}',
      '.ks-wall{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:14px;margin:0 0 12px}',
      '.ks-fr{padding:14px 12px 12px;border:7px solid #8a6a2a;border-radius:6px;background:linear-gradient(160deg,#1c1408,#0f0b05);box-shadow:inset 0 0 0 2px #d9b45a;text-align:center;color:#f3ead6;min-width:0}',
      '.ks-fr small{display:block;font-size:12px;color:#d9b45a;letter-spacing:.3px}.ks-fr b{display:block;margin:7px 0 5px;font-size:17px;line-height:1.3;overflow-wrap:anywhere}.ks-fr b i{font-style:normal;color:#f6c453}',
      '.ks-fr span{display:block;font-size:13px;color:#cfc4a8;overflow-wrap:anywhere}.ks-fr em{display:block;margin-top:7px;font-style:normal;font-size:13px;color:#a89c80}',
      '.ks-cand p{grid-template-columns:minmax(0,1fr) auto}'
    ].join('');
    document.head.appendChild(s);
  }

  // late enough for a season award: the season is over, or three league games or fewer are left
  function awardOpen(d) {
    if (d.seasonComplete) return true;
    var st = d.status || {}, size = +st.size || (d.table || []).length, played = +st.played || 0;
    if (st.remaining != null && played > 0) return +st.remaining <= 3;
    return size > 1 && played >= (size - 1) * 2 - 3;
  }

  // A · 감독이 주는 상 (덱 기록실)
  api.award = function (d, o) {
    css(); redraw.award = (o && o.redraw) || redraw.award;
    var S = load(d), mine = S.awards.filter(function (a) { return a.club === (d.club || '') && a.sea === (d.season || ''); })[0], open = awardOpen(d);
    var h = '<section class="ks ks-aw" aria-label="감독이 주는 상"><h3>🏅 감독이 주는 상<small>시즌에 한 번 · ' + won(AWARD_Y) + ' · 내가 이름 붙인 상을 한 선수에게</small></h3>';
    if (mine) h += '<p class="ks-note"><b>' + esc(d.season || '') + ' 감독상 · ' + esc(mine.title) + '</b> — ' + esc(mine.n) + ' 선수에게 줬어요.</p>';
    else if (!open) h += '<p class="ks-note">시즌 막바지(리그 남은 3경기)부터 줄 수 있어요. 한 시즌에 한 명뿐이라 누구에게 줄지 미리 생각해 두세요.</p>';
    else {
      var pick = api._p || {}, sq = (d.squad || []).filter(function (p) { return p && p.name && (p.apps || 0) > 0; }).sort(function (a, b) { return (b.minutes || 0) - (a.minutes || 0) || (b.apps || 0) - (a.apps || 0); }).slice(0, 12);
      h += '<div class="ks-chips" role="group" aria-label="받는 선수">' + sq.map(function (p) { var n = Y.cleanName(p.name); return '<button type="button" data-ksaw-n="' + esc(n) + '" class="' + (pick.n === n ? 'on' : '') + '">' + esc(nm(n)) + '<small>' + (p.apps || 0) + '경기' + (p.rating ? ' · ' + (+p.rating).toFixed(2) : '') + '</small></button>'; }).join('') + '</div>';
      h += '<div class="ks-chips" role="group" aria-label="상 이름">' + TITLES.map(function (t) { return '<button type="button" data-ksaw-t="' + esc(t) + '" class="' + (pick.t === t ? 'on' : '') + '">' + esc(t) + '</button>'; }).join('') +
        '<input class="ks-own" type="text" maxlength="14" placeholder="직접 쓰기 (14자까지)" data-ksaw-in="1" value="' + esc(pick.own || '') + '" aria-label="상 이름 직접 쓰기"></div>';
      var title = (pick.own || '').trim() || pick.t || '', ready = pick.n && title;
      h += '<div class="ks-row"><button type="button" class="ks-go' + (armed === 'aw' ? ' arm' : '') + '" data-ksaw-go="1"' + (ready ? '' : ' disabled') + '>' + (armed === 'aw' ? '한 번 더 누르면 수여돼요' : won(AWARD_Y) + '로 수여') + '</button>' +
        '<span class="ks-note" style="margin:0">' + (ready ? '<b>' + esc(nm(pick.n)) + '</b>에게 <b>' + esc(title) + '</b>' : '선수와 상 이름을 골라 주세요.') + ' · 준 뒤에는 바꿀 수 없어요.</span></div>';
    }
    var past = S.awards.slice().reverse();
    if (past.length) h += '<div class="ks-list">' + past.map(function (a) { return '<p><span>' + esc(a.sea) + '</span><b>' + esc(a.n) + '</b><span>' + esc(a.title) + (a.club ? ' · ' + esc(a.club) : '') + '</span></p>'; }).join('') + '</div>';
    return h + '</section>';
  };
  // other pages (시즌 결산, 카드) can ask who got the award of a season
  api.awardOf = function (d, season) { return load(d).awards.filter(function (a) { return a.sea === (season || d.season) && a.club === (d.club || ''); })[0] || null; };

  function frameOf(g, d) {
    var sc = (g.ps || []).filter(function (x) { return x && x.g > 0; }).sort(function (a, b) { return b.g - a.g; }).map(function (x) { return nm(x.n) + (x.g > 1 ? ' ' + x.g + '골' : ''); }).join(' · ');
    return { id: g.id, date: g.date, opp: g.opp, gf: g.gf, ga: g.ga, res: g.res, home: !!g.home, comp: g.comp || '', sea: d.season || '', club: d.club || '', sc: sc, at: Date.now() };
  }
  function frameHtml(f) {
    var us = '<i>' + esc(String(f.gf)) + '</i>', th = esc(String(f.ga)), line = f.home ? esc(f.club) + ' ' + us + ' – ' + th + ' ' + esc(f.opp) : esc(f.opp) + ' ' + th + ' – ' + us + ' ' + esc(f.club);
    return '<div class="ks-fr"><small>' + esc(md(f.date) + (f.comp ? ' · ' + f.comp : '') + (f.home ? ' · 홈' : ' · 원정')) + '</small><b>' + line + '</b>' + (f.sc ? '<span>' + esc(f.sc) + '</span>' : '') + '<em>' + esc(f.sea) + ' 명경기</em></div>';
  }

  // B · 명경기 액자 (트로피룸)
  api.frames = function (d, o) {
    css(); o = o || {}; redraw.frames = o.redraw || redraw.frames;
    var S = load(d), hung = {}, mine = S.frames.filter(function (f) { return f.club === (d.club || '') && f.sea === (d.season || ''); });
    S.frames.forEach(function (f) { hung[f.id] = 1; });
    var left = FRAME_MAX - mine.length, games = ((o.perf && o.perf.games) || []).filter(function (g) { return g && g.id && g.res && g.gf != null && !hung[g.id] && !/친선|friendl/i.test(String(g.comp || '')); });
    games.sort(function (a, b) { var s = function (g) { return (g.res === 'W' ? 100 : g.res === 'D' ? 20 : 0) + (g.gf - g.ga) * 6 + g.gf; }; return s(b) - s(a); });
    api._c = {}; var cand = games.slice(0, 4); cand.forEach(function (g) { api._c[g.id] = frameOf(g, d); });
    var h = '<section class="ks ks-fw" aria-label="명경기 액자"><h3>🖼 명경기 액자<small>잊고 싶지 않은 경기를 벽에 걸어요 · ' + won(FRAME_Y) + ' · 시즌에 ' + FRAME_MAX + '장까지</small></h3>';
    if (S.frames.length) h += '<div class="ks-wall">' + S.frames.slice().reverse().map(frameHtml).join('') + '</div>';
    if (left <= 0) h += '<p class="ks-note">이번 시즌 액자 ' + FRAME_MAX + '장을 다 걸었어요.</p>';
    else if (!cand.length) h += '<p class="ks-note">' + (S.frames.length ? '' : '아직 걸린 액자가 없어요. ') + '경기를 치르면 여기에서 걸 경기를 고를 수 있어요.</p>';
    else h += '<div class="ks-list ks-cand">' + cand.map(function (g) { var a = armed === 'fr:' + g.id;
      return '<p><span><b>' + esc(md(g.date).slice(5) + ' ' + (g.opp || '') + ' ' + g.gf + '-' + g.ga + ' ' + resWord(g.res)) + '</b>' + (api._c[g.id].sc ? ' · ' + esc(api._c[g.id].sc) : '') + '</span><button type="button" class="ks-go' + (a ? ' arm' : '') + '" data-ksfr="' + esc(g.id) + '">' + (a ? '한 번 더 누르면 걸려요' : won(FRAME_Y) + '로 걸기') + '</button></p>'; }).join('') + '</div><p class="ks-note">이번 시즌 ' + left + '장 더 걸 수 있어요. 건 뒤에는 내릴 수 없어요.</p>';
    return h + '</section>' + (goods() ? Y.modPiece('clubstall', 'wall', []) : '');
  };

  // club-goods-v1: what the club stall sold out hangs beside the frames (mod-clubstall draws it)
  function goods() { var X = Y.shop && Y.shop.__x, s = X && X.shop(); return !!s && (s.goods || []).some(function (g) { return g.r.length > 4; }); }
  function again(k) { if (redraw[k]) try { redraw[k](); } catch (e) { } }
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.getAttribute || !t.getAttribute('data-ksaw-in')) return; api._p = api._p || {}; api._p.own = t.value; api._p.t = ''; armed = ''; });
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-ksaw-in')) again('award'); });
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ksaw-n],[data-ksaw-t],[data-ksaw-go],[data-ksfr]') : null; if (!t || t.disabled) return;
    var d = Y.state && Y.state.data; if (!d || d.archive) return;
    api._p = api._p || {};
    if (t.hasAttribute('data-ksaw-n')) { api._p.n = t.getAttribute('data-ksaw-n'); armed = ''; return again('award'); }
    if (t.hasAttribute('data-ksaw-t')) { api._p.t = t.getAttribute('data-ksaw-t'); api._p.own = ''; armed = ''; return again('award'); }
    if (t.hasAttribute('data-ksaw-go')) {
      var title = (api._p.own || '').trim().slice(0, 14) || api._p.t || '', n = api._p.n; if (!n || !title || !awardOpen(d)) return;
      if (armed !== 'aw') { armed = 'aw'; return again('award'); }
      armed = '';
      var S0 = load(d); if (S0.awards.some(function (a) { return a.club === (d.club || '') && a.sea === (d.season || ''); })) return again('award');
      return pay(d, 'award', AWARD_Y, '감독상 · ' + title, function (S) { S.awards.push({ sea: d.season || '', club: d.club || '', n: n, title: title, at: Date.now() }); }, function (ok, bad) {
        if (bad) { note('🏅', '지금은 저장하지 못했어요', '코인은 그대로예요. 잠시 뒤 다시 눌러 주세요.'); return again('award'); }
        if (!ok) { note('🪙', '코인이 모자라요', '감독상은 ' + won(AWARD_Y) + '가 필요해요.'); return again('award'); }
        api._p = {}; try { Y.mgrAwardJoin && Y.mgrAwardJoin(d); } catch (e2) { }
        note('🏅', (d.season || '') + ' 감독상 · ' + title, nm(n) + ' 선수에게 줬어요. 덱 기록실에 남아요.'); again('award');
      });
    }
    var id = t.getAttribute('data-ksfr'), f = api._c && api._c[id]; if (!f) return;
    if (armed !== 'fr:' + id) { armed = 'fr:' + id; return again('frames'); }
    armed = '';
    var S1 = load(d); if (S1.frames.some(function (x) { return x.id === id; }) || S1.frames.filter(function (x) { return x.club === f.club && x.sea === f.sea; }).length >= FRAME_MAX) return again('frames');
    pay(d, 'frame', FRAME_Y, '명경기 액자 · ' + (f.opp || ''), function (S) { S.frames.push(f); S.frames = S.frames.slice(-120); }, function (ok, bad) {
      if (bad) { note('🖼', '지금은 저장하지 못했어요', '코인은 그대로예요. 잠시 뒤 다시 눌러 주세요.'); return again('frames'); }
      if (!ok) { note('🪙', '코인이 모자라요', '명경기 액자는 ' + won(FRAME_Y) + '가 필요해요.'); return again('frames'); }
      note('🖼', '명경기 액자를 걸었어요', (f.opp || '') + '전 ' + f.gf + '-' + f.ga + ' · 트로피룸에 남아요.'); again('frames');
    });
  });
})(window.YG);
