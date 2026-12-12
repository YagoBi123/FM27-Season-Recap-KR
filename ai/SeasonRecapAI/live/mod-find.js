/* Yagobi — 🔎 어디서나 찾기 (Ctrl+K)
   One box that finds any screen, tab, player (our squad · scouting pool · academy), setting section or shop item and
   goes straight there. Korean initial-consonant search works too (ㄷㅅㅂㄷ → 대시보드). Other mods can add their own
   entries with YG.find.add(fn) where fn(d) returns [{ g, icon, t, s, k, go }]. Reads only what 야고비 already shows. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.find) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var RECENT = 'yagobi.find.recent', providers = [], ov = null, sel = 0, hits = [];

  // ── text matching ────────────────────────────────────────
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  function cho(s) { var o = ''; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i) - 0xAC00; o += c >= 0 && c < 11172 ? CHO[Math.floor(c / 588)] : s[i]; } return o; }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[\s·・\-_.'’]+/g, ''); }
  function isCho(q) { return /^[ㄱ-ㅎ]+$/.test(q); }
  // higher is better; 0 = no match
  function score(q, it) {
    var t = it._n || (it._n = norm(it.t)), k = it._k || (it._k = norm(it.k || '')), all = t + ' ' + k;
    if (!q) return 1;
    if (isCho(q)) { var c = it._c || (it._c = cho(t + (it.k ? ' ' + norm(it.k) : ''))); var ci = c.indexOf(q); return ci < 0 ? 0 : ci === 0 ? 60 : 40; }
    if (t === q || (it._k0 || (it._k0 = norm(String(it.k || '').split(' ')[0]))) === q) return 100;
    // find-words-v1: 'xG (기대 득점)' is an exact hit for 'xg', above 'xG 허용'
    if ((it._tp != null ? it._tp : (it._tp = norm(String(it.t || '').split(/\s*[(（]/)[0]))) === q) return 98;
    if (t.indexOf(q) === 0) return 90 - Math.min(20, t.length - q.length);
    var i = all.indexOf(q); if (i >= 0) return 70 - Math.min(30, i);
    // letters in order (perkins → "prk")
    var j = 0; for (var n = 0; n < t.length && j < q.length; n++) if (t[n] === q[j]) j++;
    return j === q.length && q.length >= 3 ? 20 : 0;
  }

  // ── what can be found ────────────────────────────────────
  var SETS = [['look', '🎨', '화면 · 테마 · 화면 스킨 · 글자 크기'], ['match', '⚽', '경기 중 화면'], ['fm', '🔗', 'FM과 함께'], ['cont', '▶️', '진행'], ['player', '👤', '선수 정보'], ['noti', '🔔', '팝업 · 알림'], ['tools', '🤖', 'AI · 단축키'], ['lab', '🧪', '실험 기능'], ['about', 'ℹ️', '정보 · 도구 · 백업']];
  var ALIAS = { now: '홈 현황 대시보드 첫 화면', game: '라이브 중계 경기중', matches: '지난 경기 기록 리포트 결과', predict: '예측 전망 순위 예상', squad: '선수단 선수 목록', desk: '영입 데스크 계약 부상 메디컬', training: '훈련 트레이닝', youth: '유스 유소년 아카데미 유망주 인테이크', scout: '스카우트 스카우팅 쇼트리스트 영입 후보', market: '이적 이적시장 이적료 영입 방출', story: '뉴스 신문 칼럼 뉴스룸', fans: '팬 팬광장 서포터', diary: '다이어리 일기 감독 일지', stats: '기록 스탯 선수 기록', trophy: '트로피 트로피룸 우승 박물관 레전드', recap: '시즌 결산 리캡 요약', ach: '업적 도전 미션', cards: '카드 앨범 도감', deck: '덱 시즌 덱', shop: '상점 꾸미기 Y코인 스킨 코인' };
  function screens() {
    var out = [], seen = {};
    [].forEach.call(document.querySelectorAll('#subs .sub[data-view]'), function (b) {
      var v = b.getAttribute('data-view'), sp = b.querySelector('span'), ic = b.querySelector('i'), kb = b.querySelector('kbd'), grp = '';
      for (var e = b.previousElementSibling; e; e = e.previousElementSibling) if (e.classList.contains('sub-group')) { grp = e.textContent.trim(); break; }
      if (seen[v]) return; seen[v] = 1;
      out.push({ g: '화면', icon: ic ? ic.textContent : '📄', t: sp ? sp.textContent.trim() : v, s: grp, k: v + ' ' + (ALIAS[v] || ''), kbd: kb ? kb.textContent.trim() : '', go: function () { if (v === 'shop' && Y.shop) Y.shop.open(''); else Y.navGo(v); } });
    });
    var H = Y.hubs || {};
    Object.keys(H).forEach(function (h) { (H[h] || []).forEach(function (x) { if (seen[x[0]]) return; seen[x[0]] = 1; var m = String(x[1]).match(/^(\S+)\s+(.*)$/); out.push({ g: '화면', icon: m ? m[1] : '📄', t: m ? m[2] : x[1], s: '탭', k: x[0], go: function () { Y.navGo(x[0]); } }); }); });
    return out;
  }
  function people(d) {
    var out = [], seen = {};
    (d.squad || []).forEach(function (p) {
      if (!p || !p.name || seen[p.name]) return; seen[p.name] = 1;
      var bits = [p.pos, p.age ? p.age + '세' : '', p.injured ? '부상' : '', p.goals ? p.goals + '골' : '', p.rating ? '평점 ' + Number(p.rating).toFixed(2) : ''].filter(Boolean);
      out.push({ g: '우리 선수', icon: '👤', face: p, t: p.name, s: bits.join(' · '), k: (p.pos || '') + ' ' + (p.number || ''), go: function () { openSquad(p.name); } });
    });
    try {
      var M = Y.scModel && (d.scouting || d.scouted || d.scoutSearch) ? Y.scModel(d) : null;
      (M && M.all || []).forEach(function (pl) {
        if (!pl || !pl.name || seen[pl.name] || pl.mine) return; seen[pl.name] = 1;
        out.push({ g: '스카우트 · 영입 후보', icon: '🔭', face: { id: pl.raw && pl.raw.id, name: pl.name, logo: pl.clubId }, t: pl.name, s: [pl.raw && pl.raw.pos, pl.age ? pl.age + '세' : '', pl.club].filter(Boolean).join(' · '), k: (pl.club || '') + ' ' + (pl.raw && pl.raw.pos || ''), go: function () { Y.navGo('scout'); setTimeout(function () { try { Y.scOpen(pl.key); } catch (e) { } }, 60); } });
      });
    } catch (e) { }
    ((d.youth || {}).players || []).forEach(function (p) {
      if (!p || !p.name || seen[p.name]) return; seen[p.name] = 1;
      out.push({ g: '유스', icon: '🌱', face: p, t: p.name, s: [p.pos || p.group, p.age ? p.age + '세' : '', p.team || ''].filter(Boolean).join(' · '), k: (p.pos || p.group || '') + ' 유스', go: function () { Y.navGo('youth'); } });
    });
    return out;
  }
  function settings() {
    // find-2d-v1 (PC 12-05: '2D 피치' found only shop skins): the 2D pitch switch itself, above the skins
    return SETS.map(function (s) { return { g: '설정', icon: s[1], t: s[2], s: '⚙ 설정', k: '설정 ' + s[0], go: function () { Y.openSettings(s[0]); } }; })
      .concat([{ g: '바로 하기', icon: '🟩', t: '2D 피치 켜기 · 끄기', s: '⚙ 설정 › 경기 중 성능', k: '2d 피치 2D 경기장 실시간 pitch 미니맵 켜기 끄기', go: function () { Y.openSettings('perf'); } }]);
  }
  function shopItems() {
    var S = Y.shop, cat = S && S.catalog ? S.catalog() : null, out = [];
    (cat || []).forEach(function (g) { (g.items || []).forEach(function (it) {
      if (!it || !it.price) return;
      out.push({ g: '상점', icon: g.icon || '🛍', t: it.name, s: g.name + (it.own ? ' · 가짐' : ''), k: g.name + ' 상점 스킨', price: it.own ? '' : it.price, go: function () { S.open(g.cat + ':' + it.id); } });
    }); });
    return out;
  }
  function openSquad(name) {
    if (Y.openPlayer) return Y.openPlayer(name);
    var a = document.createElement('i'); a.setAttribute('data-pid', name); a.hidden = true; document.body.appendChild(a); a.click(); a.remove();
  }
  function index() {
    var d = (Y.state && Y.state.data) || {}, all = [];
    [screens, function () { return people(d); }, settings, shopItems].concat(providers).forEach(function (f) { try { all = all.concat(f(d) || []); } catch (e) { } });
    return all;
  }

  // ── the box ──────────────────────────────────────────────
  var GB = { '바로 하기': 30, '화면': 25, '우리 선수': 12, '설정': 6, '스카우트 · 영입 후보': 4, '유스': 4, '상점': -12 };
  var GROUP_ORDER = ['바로 하기', '화면', '우리 선수', '스카우트 · 영입 후보', '유스', '설정', '상점'];
  function recent() { var r = Y.loadJson ? Y.loadJson(RECENT, []) : []; return Array.isArray(r) ? r : []; }
  function remember(it) { var r = recent().filter(function (x) { return x !== it.g + '|' + it.t; }); r.unshift(it.g + '|' + it.t); if (Y.saveJson) Y.saveJson(RECENT, r.slice(0, 8)); }
  function face(it) {
    if (!it.face) return '<i class="yf-ic">' + esc(it.icon) + '</i>';
    var f = ''; try { f = Y.faceHtml ? Y.faceHtml(it.face.id, it.face.name || it.t, 'yf-face', it.face.logo) : ''; } catch (e) { }
    return f || '<i class="yf-ic">' + esc(it.icon) + '</i>';
  }
  function search(q) {
    var all = index(), nq = norm(q);
    if (!nq) {
      var rc = recent(), byKey = {}; all.forEach(function (it) { byKey[it.g + '|' + it.t] = it; });
      var first = rc.map(function (k) { return byKey[k]; }).filter(Boolean).map(function (it) { var c = Object.create(it); c.g0 = it.g; c.g = '최근'; return c; });
      var quick = all.filter(function (it) { return it.g === '바로 하기'; });
      var scr = all.filter(function (it) { return it.g === '화면'; }).slice(0, first.length ? 6 : 10);
      return first.concat(quick).concat(scr);
    }
    var res = [];
    // find-words-v1 (PC 12-04 스토크: '뜻 xG' found nothing): with several words, every word must match on its own
    var ws = String(q).trim().split(/\s+/).map(norm).filter(Boolean);
    all.forEach(function (it) {
      var s = score(nq, it);
      if (!s && ws.length > 1) { s = 999; for (var w = 0; w < ws.length && s; w++) s = Math.min(s, score(ws[w], it)); if (s) s -= 5; }
      if (s) res.push([s + (GB[it.g] || 0), it]);
    });
    res.sort(function (a, b) { return b[0] - a[0]; });
    // keep the groups together in a fixed order, best groups first
    var out = [], per = {};
    res.forEach(function (x) { var g = x[1].g; per[g] = per[g] || []; if (per[g].length < (g === '상점' ? 4 : 6)) per[g].push(x); });
    var order = Object.keys(per).sort(function (a, b) { return per[b][0][0] - per[a][0][0] || GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b); });
    order.forEach(function (g) { per[g].forEach(function (x) { out.push(x[1]); }); });
    return out.slice(0, 24);
  }
  function hl(t, q) {
    var nq = norm(q); if (!nq || isCho(nq)) return esc(t);
    var low = t.toLowerCase(), i = low.indexOf(q.toLowerCase().trim()); if (i < 0) return esc(t);
    var n = q.trim().length; return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + n)) + '</mark>' + esc(t.slice(i + n));
  }
  function draw() {
    var q = ov.querySelector('input').value, box = ov.querySelector('.yf-list');
    hits = search(q); if (sel >= hits.length) sel = Math.max(0, hits.length - 1);
    if (!hits.length) { box.innerHTML = '<div class="yes yf-empty">' + (window.YG && YG.esArt ? YG.esArt('search') : '') + '<b>“' + esc(q) + '”에 맞는 화면 · 선수 · 설정이 없어요</b><span>초성(ㄷㅅㅂㄷ)이나 성만 써도 돼요</span></div>';   /* es-v1 */ return; }
    var h = '', g0 = null;
    hits.forEach(function (it, i) {
      if (it.g !== g0) { g0 = it.g; h += '<p class="yf-g">' + esc(g0) + '</p>'; }
      h += '<button type="button" class="yf-it' + (i === sel ? ' on' : '') + '" data-yfi="' + i + '">' + face(it) + '<span class="yf-t"><b>' + hl(it.t, q) + '</b>' + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</span>'
        + (it.price ? '<em class="yf-pr"><i class="ycn"></i>' + esc(Y.num ? Y.num(it.price) : it.price) + '</em>' : '') + (it.kbd ? '<kbd>' + esc(it.kbd) + '</kbd>' : '') + (i === sel ? '<em class="yf-go">열기 ↵</em>' : '') + '</button>';
    });
    box.innerHTML = h;
    var on = box.querySelector('.yf-it.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }
  function pick(i) { var it = hits[i]; if (!it) return; close(); remember(it.g0 ? Object.assign({}, it, { g: it.g0 }) : it); try { it.go(); } catch (e) { if (Y.diag) Y.diag('find', e); } }
  function close() { if (ov) { ov.remove(); ov = null; } }
  function open(q) {
    if (ov) { ov.querySelector('input').focus(); return; }
    css();
    ov = document.createElement('div'); ov.className = 'yf-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '어디서나 찾기');
    ov.innerHTML = '<div class="yf-box"><label class="yf-q"><span>🔎</span><input type="text" spellcheck="false" autocomplete="off" placeholder="화면 · 선수 · 설정 · 상점 아이템 찾기 (초성도 돼요)"><kbd>Ctrl</kbd><kbd>K</kbd></label><div class="yf-list"></div>'
      + '<p class="yf-foot"><span><kbd>↑</kbd><kbd>↓</kbd> 고르기</span><span><kbd>↵</kbd> 열기</span><span><kbd>Esc</kbd> 닫기</span><span class="yf-n"></span></p></div>';
    document.body.appendChild(ov); sel = 0;
    var inp = ov.querySelector('input'); inp.value = q || ''; inp.focus();
    inp.addEventListener('input', function () { sel = 0; draw(); });
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(hits.length - 1, sel + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); if (inp.value) { inp.value = ''; sel = 0; draw(); } else close(); }
    });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    ov.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-yfi]'); if (b) pick(+b.getAttribute('data-yfi')); });
    ov.addEventListener('mousemove', function (e) { var b = e.target.closest && e.target.closest('[data-yfi]'); if (b && +b.getAttribute('data-yfi') !== sel) { sel = +b.getAttribute('data-yfi'); [].forEach.call(ov.querySelectorAll('.yf-it'), function (x, i) { x.classList.toggle('on', i === sel); }); } });
    draw();
    var n = 0; try { n = index().length; } catch (e) { } ov.querySelector('.yf-n').textContent = n + '개 중에서 찾아요';
  }
  /* find-blur-v1 (브라이튼 테스트: 'Rup' typed for FM's search box landed in this box): the box closes when 야고비's window loses focus,
     so going back to FM never leaves an open box to catch stray keys */
  window.addEventListener('blur', function () { if (ov) { try { close(); } catch (e) { } } });
  document.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && /^(k|ㅏ)$/i.test(e.key)) {
      if (document.querySelector('.st-ov, .tw-ov input:focus')) return; // the settings window keeps its own Ctrl+F box
      e.preventDefault(); if (ov) close(); else open('');
    }
  }, true);

  // a 🔎 button in the top bar (so the box can be found without the shortcut)
  function topButton() {
    if (document.getElementById('yfBtn')) return;
    var st = document.querySelector('.top .state'); if (!st) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'yfBtn'; b.className = 'yf-btn'; b.title = '어디서나 찾기 (Ctrl+K)';
    b.innerHTML = '<span>🔎</span><em>찾기</em><kbd>Ctrl K</kbd>'; b.onclick = function () { open(''); };
    st.insertBefore(b, st.firstChild);
  }

  function css() {
    if (document.getElementById('yf-css')) return;
    var s = document.createElement('style'); s.id = 'yf-css';
    s.textContent = '.yf-ov{position:fixed;inset:0;z-index:9500;display:flex;justify-content:center;align-items:flex-start;padding-top:12vh;background:rgba(var(--uin5r, 3, 6, 12), .55);backdrop-filter:blur(2px);animation:yfIn .12s ease-out}'
      + '@keyframes yfIn{from{opacity:0}to{opacity:1}}'
      + '.yf-box{width:min(640px,calc(100vw - 32px));max-height:72vh;display:flex;flex-direction:column;background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 24px 70px rgba(0,0,0,.55);overflow:hidden}'
      + '.yf-q{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid var(--line);font-size:16px}'
      + '.yf-q input{flex:1;min-width:0;background:none;border:0;outline:0;color:var(--ink);font:inherit;font-size:16px}'
      + '.yf-q input::placeholder{color:var(--faint)}'
      + '.yf-box kbd{font:700 11px/1 inherit;padding:3px 6px;border-radius:5px;border:1px solid var(--line);border-bottom-width:2px;color:var(--muted);background:var(--soft)}'
      + '.yf-list{overflow:auto;padding:6px 8px 8px;min-height:120px}'
      + '.yf-g{margin:8px 8px 4px;font-size:11px;font-weight:800;color:var(--faint);letter-spacing:.02em}'
      + '.yf-it{display:flex;align-items:center;gap:10px;width:100%;padding:7px 10px;border:0;border-radius:9px;background:none;text-align:left;color:var(--ink);min-height:44px}'
      + '.yf-it.on{background:var(--soft);box-shadow:inset 3px 0 0 var(--acc)}'
      + '.yf-ic{width:30px;height:30px;flex:none;display:grid;place-items:center;font-style:normal;font-size:17px;border-radius:8px;background:var(--soft)}'
      + '.yf-it.on .yf-ic{background:var(--panel)}'
      + '.yf-face{width:30px;height:30px;flex:none;border-radius:50%;overflow:hidden}.yf-face img{width:100%;height:100%;object-fit:cover}'
      + '.yf-t{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px}.yf-t b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yf-t small{color:var(--muted);font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.yf-t mark{background:rgba(var(--acc-rgb),.28);color:inherit;border-radius:3px;padding:0 1px}'
      + '.yf-go{font-style:normal;font-size:12px;color:var(--muted);flex:none}'
      + '.yf-pr{font-style:normal;font-size:12px;font-weight:800;color:var(--uic3_17_1, #f2c14e);display:flex;align-items:center;gap:4px;flex:none}'
      + '.yf-empty{padding:26px 12px;text-align:center;color:var(--muted)}.yf-empty small{display:block;margin-top:4px;color:var(--faint)}'
      + '.yf-foot{display:flex;gap:14px;margin:0;padding:8px 14px;border-top:1px solid var(--line);font-size:11.5px;color:var(--faint)}.yf-foot span{display:flex;gap:4px;align-items:center}.yf-n{margin-left:auto}'
      + '.yf-btn{display:flex;align-items:center;gap:6px;padding:4px 8px 4px 10px;border:1px solid var(--line);border-radius:999px;background:var(--soft);color:var(--muted);font-size:12.5px;font-weight:700}'
      + '.yf-btn em{font-style:normal}.yf-btn kbd{font:700 10.5px/1 inherit;padding:3px 5px;border-radius:5px;border:1px solid var(--line);color:var(--faint)}.yf-btn:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.5)}'
      + '@media (max-width:1100px){.yf-btn em,.yf-btn kbd{display:none}}';
    document.head.appendChild(s);
  }

  Y.find = { open: open, close: close, add: function (fn) { if (typeof fn === 'function') providers.push(fn); }, _search: search, _cho: cho };
  Y.mods.find = { tick: function () { css(); topButton(); }, open: open };
})();
