/* Yagobi 코인샵 · v8 남은 새 상품 (shop10-v1, 12-13 밤: jacob 12-05 "코인상점은 넣어줘~" 때 만든 mod-shopnew 를 지금 상점·화면에 맞춰 다시 붙임)
   🖥 스플릿 플랩 (sbst.flap) : 매치센터 방송 띠 점수가 역 발차표 넘김판. 우리든 상대든 점수가 바뀐 그 숫자만 한 번 넘어가요 (촤라락).
   ⏸ 하프타임 보드 (htb)      : 분필 칠판 · 라커룸 화이트보드 · 전술 태블릿 — 하프타임 창 머리. 열릴 때 한 줄이 그려지고 그다음엔 가만히.
   🎬 시즌 개막 (opn)         : 조명 점등 · 필름 카운트다운 · 윤전기 신문 — 새 시즌 첫 리그 경기 날 홈에서 딱 한 번.
   🏆 우승 세리머니 (cer)      : 금빛 스탬프 · 리본 커튼 · 퍼레이드 버스 — 우승이 처음 기록되는 그 순간에만.
   📅 다음 경기 카드 (nxc)     : 경기 티켓 · 매치데이 프로그램 — 홈 › 오늘/다음 경기 카드.
   🗂 스카우팅 보드 (scb)      : 코르크 보드 · 스카우트 파일 — 이적시장 › 후보 풀.
   📸 포스터 마감 (pfin)       : 매트 · 신문 1면 · 매치데이 프로그램 · 홀로 포일 — mod-poster 가 그릴 때 마지막 한 겹 (finish).
   Loaded by mod-fanchat (shop open, or idle with one of these worn and no live match: never mid-match, the weight rule from v8 0006).
   CSS is added once; every look is under body.ysk-<cat>-<id>, so nothing shows unless bought and worn. Overlays wait for a free screen (POPUP RULE). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.shop10)) return;
  var X = Y.shop && Y.shop.__x; if (!X) return;
  var M = (Y.mods = Y.mods || {}).shop10 = {}, PER = X.CUR.per;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function dat() { return (Y.state && Y.state.data) || {}; }
  function S() { try { return X.shop(); } catch (e) { return null; } }
  function eq(c) { try { return X.eq(c); } catch (e) { return 'base'; } }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function last(n) { return String(n || '').split(' ').slice(-1)[0]; }

  // ══ catalogue (v8 prices ×0.7 like the other new items tonight, Y as shown: 일반 150 · 희귀 450 · 영웅 1,500 · 전설 4,900) · group = where it shows (shop-mark-v1) ══
  var CATS = [
    { cat: 'htb', grp: 'match', after: 'mom', name: '⏸ 하프타임 보드', note: '하프타임 창 머리 · 열릴 때 한 줄이 그려지고 그다음엔 가만히 있어요', items: [['base', '기본', 0, '⏸'], ['chalk', '분필 칠판', 450, '🟩'], ['wb', '라커룸 화이트보드', 1500, '⬜'], ['tab', '전술 태블릿', 4900, '📱']] },
    { cat: 'opn', grp: 'dash', after: 'nplate', name: '🎬 시즌 개막', note: '새 시즌 첫 리그 경기 날 홈에서 딱 한 번 · 눌러서 닫기', items: [['base', '없음', 0, '🎬'], ['light', '조명 점등', 1500, '💡'], ['film', '필름 카운트다운', 1500, '🎞️'], ['press', '윤전기 신문', 4900, '🗞️']] },
    { cat: 'cer', grp: 'dash', after: 'opn', name: '🏆 우승 세리머니', note: '우승이 처음 기록되는 그 순간에만 · 눌러서 닫기', items: [['base', '없음', 0, '🏆'], ['stamp', '금빛 스탬프', 450, '🔖'], ['ribbon', '리본 커튼', 1500, '🎀'], ['bus', '퍼레이드 버스', 4900, '🚌']] },
    { cat: 'nxc', grp: 'dash', after: 'cer', name: '📅 다음 경기 카드', note: '홈 › 경기 날 카드 모양 · ● 0', items: [['base', '기본', 0, '📅'], ['ticket', '경기 티켓', 450, '🎫'], ['prog', '매치데이 프로그램', 1500, '📖']] },
    { cat: 'scb', grp: 'dash', after: 'nxc', name: '🗂 스카우팅 보드', note: '이적시장 › 후보 풀 모양 · ● 0', items: [['base', '기본', 0, '🗂'], ['cork', '코르크 보드', 450, '📌'], ['file', '스카우트 파일', 1500, '📁']] },
    { cat: 'pfin', grp: 'col', after: 'cpack', name: '📸 포스터 마감', note: '영입 · 작별 포스터의 종이와 마감 · 좋은 영입이든 아쉬운 영입이든 모양은 같아요', items: [['base', '기본', 0, '📸'], ['matte', '매트 인쇄', 150, '📄'], ['news', '신문 1면', 450, '📰'], ['prog', '매치데이 프로그램', 1500, '📖'], ['holo', '홀로 포일 테두리', 4900, '🌈']] }
  ];
  M.CATS = CATS.map(function (g) { return g.cat; });
  CATS.forEach(function (g) {
    if (!X.cat(g.cat)) X.SHOP.push({ cat: g.cat, name: g.name, note: g.note, items: g.items.map(function (it) { return [it[0], it[1], Math.round(it[2] * PER), it[3]]; }) });
    try { var G = Y.shop.__x3 && Y.shop.__x3.grp; (G || []).forEach(function (x) { if (x[0] === g.grp && x[2] && x[2].indexOf(g.cat) < 0) { var j = x[2].indexOf(g.after); x[2].splice(j >= 0 ? j + 1 : x[2].length, 0, g.cat); } }); } catch (e) { }
  });
  if (Y.shop.addReq) Y.shop.addReq('sbst', [['flap', '스플릿 플랩', 1500, '🚉']]);

  // ══ shop previews (mod-fanchat shSample → shExt('sample10', c, id)) ══
  var EXT = Y.shop.__ext = Y.shop.__ext || {};
  EXT.sample10 = function (c, id) {
    if (c === 'sbst' && id === 'flap') return '<span class="sn-fp"><u>2</u><b>–</b><u>1</u></span>';
    if (c === 'htb') return '<span class="sn-ht k-' + id + '"><b>전반 1-0</b><small>→ 측면 뒷공간</small></span>';
    if (c === 'opn') return '<span class="sn-op k-' + id + '">' + (id === 'light' ? '<i></i><i></i><i></i><i></i><b>NEW SEASON</b>' : id === 'film' ? '<b>3</b>' : id === 'press' ? '<b>새 시즌 개막</b>' : '<b>—</b>') + '</span>';
    if (c === 'cer') return '<span class="sn-ce k-' + id + '"><b>' + (id === 'base' ? '—' : 'CHAMPIONS') + '</b></span>';
    if (c === 'nxc') return '<span class="sn-nx k-' + id + '"><b>다음 경기</b><small>홈 · 스윈던</small></span>';
    if (c === 'scb') return '<span class="sn-sc k-' + id + '"><i></i><i></i><i></i></span>';
    if (c === 'pfin') return '<span class="sn-pf k-' + id + '"><b>HERE WE GO</b></span>';
    return '';
  };

  // ══ tiny sounds (WebAudio, follow the shop's 효과음 switch) ══
  var AC = null;
  function sndOn() { var s = S(); return !!(s && s.snd !== false); }
  function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return AC; } catch (e) { return null; } }
  function click(t0, f, v) { var a = ac(); if (!a) return; var o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime + t0); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + 0.03); o.connect(g); g.connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + 0.04); }
  function thud(t0, f) { var a = ac(); if (!a) return; var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f || 90, a.currentTime + t0); o.frequency.exponentialRampToValueAtTime(40, a.currentTime + t0 + 0.35); g.gain.setValueAtTime(0.35, a.currentTime + t0); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + t0 + 0.4); o.connect(g); g.connect(a.destination); o.start(a.currentTime + t0); o.stop(a.currentTime + t0 + 0.45); }
  function snd(k) { if (!sndOn()) return; try { if (k === 'flap') for (var i = 0; i < 12; i++) click(i * 0.045, 900 + (i % 3) * 120, 0.05); else if (k === 'stamp') thud(0, 120); else if (k === 'kung') for (var j = 0; j < 4; j++) thud(j * 0.4, 70); else if (k === 'tok') click(0, 1400, 0.06); } catch (e) { } }
  M.snd = snd;
  function lite() { return document.documentElement.classList.contains('yl-lite'); }

  // ══ 🖥 flap: the band's score digits (.sbh-sc>u.h/.a); a digit that changes flips once. First look = no flip ══
  var lastSc = null;
  function flapWatch() {
    if (document.body.className.indexOf('ysk-sbst-flap') < 0) { lastSc = null; return; }
    var sc = document.querySelector('#sbSlim .sbh-sc, .sbd-wrap .sbh-sc'); if (!sc) return;
    var h = sc.querySelector('u.h'), a = sc.querySelector('u.a'); if (!h || !a) return; var now = [h.textContent, a.textContent];
    if (lastSc && (lastSc[0] !== now[0] || lastSc[1] !== now[1]) && !lite()) { [[h, 0], [a, 1]].forEach(function (p) { if (lastSc[p[1]] !== now[p[1]]) { p[0].classList.remove('yf-flip'); void p[0].offsetWidth; p[0].classList.add('yf-flip'); } }); snd('flap'); }
    lastSc = now;
  }

  // ══ ⏸ half-time board: a 'tok' when it opens (the line is CSS) ══
  var htWas = false;
  function htWatch() { var on = !!document.getElementById('htOv') && /ysk-htb-/.test(document.body.className); if (on && !htWas && eq('htb') === 'tab') snd('tok'); htWas = on; }

  // ══ overlays (opener · ceremony): shown once, close on click or by themselves. POPUP RULE: wait until no other full-screen popup is up ══
  function busy() { var vw = innerWidth, vh = innerHeight, k = document.body.children; for (var i = 0; i < k.length; i++) { var e = k[i]; if (e.classList.contains('sn-ov') || e.offsetWidth < vw * 0.6 || e.offsetHeight < vh * 0.6) continue; var cs = getComputedStyle(e); if (cs.position === 'fixed' && cs.visibility !== 'hidden' && +cs.opacity > 0.1 && cs.pointerEvents !== 'none') return true; } return !!document.querySelector('.sn-ov'); }
  var OVQ = [];
  function ovPump() { if (!OVQ.length || busy()) return; var a = OVQ.shift(); a[3](ov0(a[0], a[1], a[2])); }
  function ov(cls, html, ms, then) { OVQ.push([cls, html, ms, then || function () { }]); ovPump(); }
  function ov0(cls, html, ms) {
    snd({ 'k-light': 'kung', 'k-press': 'stamp', 'k-stamp': 'stamp' }[cls] || '');
    var o = document.createElement('div'); o.className = 'sn-ov ' + cls; o.innerHTML = '<div class="sn-box">' + html + '</div><small class="sn-x">눌러서 닫기</small>';
    o.addEventListener('click', function () { o.remove(); }); document.body.appendChild(o); setTimeout(function () { if (o.parentNode) { o.classList.add('out'); setTimeout(function () { o.remove(); }, 400); } }, ms || 6000); return o;
  }
  function liveNow(d) { var m = d.liveMatch && d.liveMatch.match; return !!(m && m.live); }
  function topDay(d) { try { return String(Y.topDate ? Y.topDate(d) : d.gameDate).slice(0, 10); } catch (e) { return String(d.gameDate || '').slice(0, 10); } }

  // 🎬 season opener: the first league match of the season is today (or tomorrow), nothing played yet, once a season
  function openerTick() {
    var id = eq('opn'); if (!id || id === 'base') return; var d = dat(), st = d.status || {}; if (!d.club || !d.season || liveNow(d) || (st.played || 0) > 0) return;
    var g = (d.next || [])[0]; if (!g || !g.date) return; var dd = (Date.parse(String(g.date).slice(0, 10)) - Date.parse(topDay(d))) / 864e5; if (!(dd >= 0 && dd <= 1)) return;
    var key = 'yagobi.opn.' + (d.career || '') + '|' + d.club + '|' + d.season; if (lsGet(key)) return; lsSet(key, String(Date.now()));
    M.opener(id, d);
  }
  M.opener = function (id, d) {
    d = d || dat(); var sea = esc(d.season || ''), obj = esc(d.leagueObjective || ''), g = (d.next || [])[0] || {};
    if (id === 'light') { return ov('k-light', '<div class="sn-fl"><i></i><i></i><i></i><i></i></div><h2>' + sea + ' 시즌 개막</h2><p>' + esc(d.club || '') + ' · ' + esc(d.division || '') + '</p>' + (obj ? '<p class="sn-obj">이사회 목표 · ' + obj + '</p>' : '') + (g.opp ? '<p class="sn-sub">첫 경기 ' + (g.home ? '홈 ' : '원정 ') + esc(g.opp) + '</p>' : ''), 6500); }
    if (id === 'film') { var cs = Array.isArray(d.careerSeasons) ? d.careerSeasons.filter(function (x) { return x && !x.current; }).slice(-1)[0] : null;
      return ov('k-film', '<div class="sn-cd"><b>3</b><b>2</b><b>1</b></div><div class="sn-fm"><h2>' + sea + ' 시즌 개막</h2>' + (cs ? '<p>지난 시즌 ' + esc(cs.club || '') + ' ' + esc(cs.position || '') + (cs.mvp ? ' · MVP ' + esc(cs.mvp) : '') + '</p>' : '<p>' + esc(d.club || '') + '의 첫 시즌</p>') + (g.opp ? '<p class="sn-sub">첫 경기 ' + (g.home ? '홈 ' : '원정 ') + esc(g.opp) + '</p>' : '') + '</div>', 7000); }
    if (id === 'press') { var arr = ((d.market && d.market.arrivals) || []).slice().sort(function (a, b) { return (b.amount || 0) - (a.amount || 0); }).slice(0, 3);
      return ov('k-press', '<div class="sn-np"><div class="sn-mh">YAGOBI DAILY<small>' + esc(topDay(d)) + '</small></div><h2>' + esc(d.club || '') + ', 새 시즌 개막</h2><p class="sn-lead">' + (obj ? '이사회 목표는 \'' + obj + '\'. ' : '') + (g.opp ? '첫 경기는 ' + (g.home ? '홈에서 ' : '원정에서 ') + esc(g.opp) + '.' : '') + '</p>'
        + (arr.length ? '<div class="sn-arr"><b>새 얼굴</b>' + arr.map(function (t) { return '<span>' + esc(t.player || '') + (t.fee ? '<small>' + esc(t.fee) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '') + '</div>', 8000); }
  };

  // 🏆 ceremony: only when Y.shop.trophy records a trophy for the first time (an already-recorded one never replays)
  M.ceremony = function (word, sub) {
    var id = eq('cer'); if (!id || id === 'base') return; var d = dat(), col = String(d.color || '#1e3ab1');
    if (id === 'stamp') { return ov('k-stamp', '<p class="sn-sub">' + esc(d.club || '') + ' · ' + esc(d.season || '') + '</p><h2>' + esc(sub || '') + '</h2><div class="sn-st">' + esc(word) + '</div>', 6000); }
    if (id === 'ribbon') { var rb = ''; for (var i = 0; i < 14; i++) rb += '<i style="left:' + (3 + i * 7) + '%;animation-delay:' + ((i % 5) * 0.12) + 's;background:' + (i % 2 ? esc(col) : '#f8fafc') + '"></i>';
      return ov('k-ribbon', '<div class="sn-rb">' + rb + '</div><h2>' + esc(word) + '</h2><p>' + esc(d.club || '') + ' · ' + esc(sub || '') + '</p>', 6500); }
    if (id === 'bus') { var sq = (d.squad || []).filter(function (p) { return p.apps >= 10; }).sort(function (a, b) { return (b.apps || 0) - (a.apps || 0); }).slice(0, 8);
      return ov('k-bus', '<svg class="sn-bus" viewBox="0 0 220 70"><path d="M8 52 V22 Q8 14 16 14 H190 Q204 14 208 28 L212 52 Z" fill="none" stroke="#f8fafc" stroke-width="3"/><path d="M14 30 H200" stroke="#f8fafc" stroke-width="2"/><circle cx="50" cy="56" r="9" fill="#0b1220" stroke="#f8fafc" stroke-width="3"/><circle cx="170" cy="56" r="9" fill="#0b1220" stroke="#f8fafc" stroke-width="3"/><path d="M30 14 V4 M80 14 V2 M130 14 V3 M175 14 V5" stroke="' + esc(col) + '" stroke-width="3"/></svg><h2>' + esc(word) + '</h2><p>' + esc(sub || '') + '</p><div class="sn-names">'
        + sq.map(function (p, i) { return '<span style="animation-delay:' + (1.2 + i * 0.25).toFixed(2) + 's">' + esc(last(p.name)) + '</span>'; }).join('') + '</div>', 8000); }
  };
  (function () { var old = Y.shop.trophy; if (typeof old !== 'function' || old.__s10) return; var w = function (name, comp) { var s = S(), key = String(comp || '') + '|' + name, had = !!(s && s.trc && s.trc[key]); var r = old.apply(this, arguments); try { var s2 = S(); if (!had && s2 && s2.trc && s2.trc[key]) M.ceremony('CHAMPIONS', String(name || '') + ' 우승'); } catch (e) { } return r; }; w.__s10 = 1; w.__x = old.__x; Y.shop.trophy = w; })();

  // 📸 poster finish (mod-poster calls YG.mods.shop10.finish(ctx, W, H, FONT) as the last layer)
  M.finish = function (x, W, H, FONT) {
    var f = eq('pfin'); if (!f || f === 'base') return;
    x.save();
    if (f === 'matte') { x.fillStyle = 'rgba(255,236,210,.07)'; x.fillRect(0, 0, W, H); var sd = 7; for (var i = 0; i < 1400; i++) { sd = (sd * 16807) % 2147483647; var px = sd % W; sd = (sd * 16807) % 2147483647; var py = sd % H; x.fillStyle = (i & 1) ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)'; x.fillRect(px, py, 1, 1); } }
    else if (f === 'news') { x.fillStyle = 'rgba(0,0,0,.16)'; for (var yy = 3; yy < H; yy += 5) for (var xx = (yy % 10 ? 0 : 2.5); xx < W; xx += 5) { x.beginPath(); x.arc(xx, yy, 0.8, 0, 6.283); x.fill(); } x.fillStyle = 'rgba(245,240,225,.06)'; x.fillRect(0, 0, W, H); }
    else if (f === 'prog') { x.strokeStyle = '#f1e7cf'; x.lineWidth = 8; x.strokeRect(4, 4, W - 8, H - 8); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 1; x.strokeRect(9, 9, W - 18, H - 18); x.fillStyle = '#f1e7cf'; x.fillRect(W / 2 - 62, 0, 124, 15); x.fillStyle = '#1f2937'; x.font = '900 7.5px ' + (FONT || 'sans-serif'); x.textAlign = 'center'; x.fillText('MATCHDAY PROGRAMME', W / 2, 10.5); }
    else if (f === 'holo') { var g = x.createLinearGradient(0, 0, W, H); ['#f9a8d4', '#a5f3fc', '#fde68a', '#c4b5fd', '#86efac', '#f9a8d4'].forEach(function (c, i, a) { g.addColorStop(i / (a.length - 1), c); }); x.strokeStyle = g; x.lineWidth = 7; x.strokeRect(3.5, 3.5, W - 7, H - 7);
      x.globalAlpha = 0.07; for (var k = -H; k < W; k += 14) { x.strokeStyle = (k / 14) % 2 ? '#a5f3fc' : '#f9a8d4'; x.lineWidth = 5; x.beginPath(); x.moveTo(k, 0); x.lineTo(k + H, H); x.stroke(); } }
    x.restore();
  };

  // ══ CSS (only under body.ysk-*: nothing shows unless worn) ══
  var CSS = ''
    // 🖥 split flap on the 매치센터 broadcast band (sb-bar-v1 hooks): the centre turns into a station board, each score digit a flip tile
    + 'body.ysk-sbst-flap :is(#sbSlim,.sbd-wrap) .sbh.sbbc.sbbar.sbbar.sbbar.sbbar .sbh-ctr{background:#0b0d10!important;border-top-color:#f5f1e6!important}'
    + 'body.ysk-sbst-flap :is(#sbSlim,.sbd-wrap) .sbh.sbbc.sbbar.sbbar.sbbar.sbbar .sbh-sc>u{display:inline-block!important;min-width:1.05em;text-align:center;text-decoration:none!important;font-family:"Roboto Mono",Consolas,monospace!important;color:#f5f1e6!important;border-radius:6px;background:linear-gradient(180deg,#1f2329 0 49%,#0f1114 51%)!important;box-shadow:inset 0 -1px 0 #000,0 2px 0 #000!important;padding:0 .08em!important;position:relative;text-shadow:none!important;-webkit-text-fill-color:#f5f1e6!important}'
    + 'body.ysk-sbst-flap :is(#sbSlim,.sbd-wrap) .sbh.sbbc.sbbar.sbbar.sbbar.sbbar .sbh-sc>u::after{content:"";position:absolute;left:0;right:0;top:50%;height:2px;background:#000}'
    + 'body.ysk-sbst-flap :is(#sbSlim,.sbd-wrap) .sbh.sbbc.sbbar.sbbar.sbbar.sbbar .sbh-sc>u.yf-flip{animation:ysnFlip .55s steps(4) 1;color:#fde68a!important;-webkit-text-fill-color:#fde68a!important}@keyframes ysnFlip{0%{transform:perspective(160px) rotateX(0)}50%{transform:perspective(160px) rotateX(-80deg);filter:brightness(.6)}100%{transform:perspective(160px) rotateX(0)}}'
    + 'body.ysk-sbst-flap :is(#sbSlim,.sbd-wrap) .sbh.sbbc.sbbar.sbbar.sbbar.sbbar .sbh-clk{font-family:"Roboto Mono",Consolas,monospace!important;color:#f5f1e6!important}'
    + 'html.yl-lite body.ysk-sbst-flap .sbh-sc>u.yf-flip{animation:none!important}@media (prefers-reduced-motion:reduce){body.ysk-sbst-flap .sbh-sc>u.yf-flip{animation:none!important}}'
    + '.sn-fp{display:flex;gap:4px;align-items:center;justify-content:center;height:64px;border-radius:8px;background:#0b0d10}.sn-fp u{text-decoration:none;font:900 24px/34px "Roboto Mono",Consolas,monospace;color:#f5f1e6;min-width:26px;text-align:center;border-radius:4px;background:linear-gradient(180deg,#1f2329 0 49%,#0f1114 51%);box-shadow:0 2px 0 #000;position:relative}.sn-fp u::after{content:"";position:absolute;left:0;right:0;top:50%;height:1px;background:#000}.sn-fp b{color:#f5f1e6}'
    // ⏸ half-time board
    + 'body.ysk-htb-chalk .ht-pop .ht-hd{background:#1f3d2b!important;font-family:"Segoe Print","Comic Sans MS",cursive;color:#f1f5f0!important}body.ysk-htb-chalk .ht-pop .ht-hd *{color:#f1f5f0!important}body.ysk-htb-wb .ht-pop .ht-hd{background:#f8fafc!important;color:#0f172a!important}body.ysk-htb-wb .ht-pop .ht-hd *{color:#0f172a!important}body.ysk-htb-tab .ht-pop .ht-hd{background:radial-gradient(60% 120% at 80% 50%,rgba(239,68,68,.35),transparent 60%),radial-gradient(50% 100% at 30% 40%,rgba(234,179,8,.25),transparent 60%),#0b1220!important}'
    + 'body.ysk-htb-chalk #htOv::after,body.ysk-htb-wb #htOv::after,body.ysk-htb-tab #htOv::after{content:"";position:fixed;left:50%;top:calc(2vh + 64px);height:3px;width:0;transform:translateX(-50%);border-radius:2px;pointer-events:none;z-index:90;animation:ysnLine 1.2s ease-out .2s forwards}body.ysk-htb-chalk #htOv::after{background:rgba(241,245,240,.8)}body.ysk-htb-wb #htOv::after{background:#2563eb}body.ysk-htb-tab #htOv::after{background:#ef4444;box-shadow:0 0 10px #ef4444}@keyframes ysnLine{to{width:min(560px,60vw)}}'
    + 'html.yl-lite body[class*="ysk-htb-"] #htOv::after{animation:none!important;width:min(560px,60vw)}'
    // 📅 next match card · 🗂 scouting board
    + 'body.ysk-nxc-ticket .card.mday{border:2px dashed rgba(242,193,78,.55)!important;background-image:radial-gradient(circle at 0 50%,var(--bg,#0b1220) 9px,transparent 10px),radial-gradient(circle at 100% 50%,var(--bg,#0b1220) 9px,transparent 10px)}body.ysk-nxc-ticket .card.mday h3{font-family:"Roboto Mono",Consolas,monospace;letter-spacing:.06em}'
    + 'body.ysk-nxc-prog .card.mday{border:6px solid #efe4c8!important;box-shadow:inset 0 0 0 1px rgba(0,0,0,.25)}body.ysk-nxc-prog .card.mday h3:first-child{font-family:Georgia,"Times New Roman",serif}'
    + 'body.ysk-scb-cork .card.pl-card{background:radial-gradient(circle at 20% 30%,rgba(0,0,0,.08) 1px,transparent 2px) 0 0/9px 9px,#6b4426!important}body.ysk-scb-cork .card.pl-card>h3{background:#fef3c7;color:#422006!important;display:inline-block;padding:4px 12px;transform:rotate(-1deg);box-shadow:0 3px 6px rgba(0,0,0,.35)}body.ysk-scb-cork .card.pl-card>h3 *{color:#422006!important}'
    + 'body.ysk-scb-file .card.pl-card{background:#3a3222!important;border:1px solid #d9c08a!important;border-radius:4px 14px 6px 6px}body.ysk-scb-file .card.pl-card>h3{color:#f5e6c4!important;font-family:"Roboto Mono",Consolas,monospace}body.ysk-scb-file .card.pl-card>h3::after{content:"CONFIDENTIAL";margin-left:10px;font-size:10px;color:#ef4444;border:2px solid #ef4444;padding:0 5px;transform:rotate(-4deg);display:inline-block}'
    // overlays
    + '.sn-ov{position:fixed;inset:0;z-index:9600;display:grid;place-items:center;background:rgba(3,6,12,.78);animation:ysnIn .35s ease-out;cursor:pointer}.sn-ov.out{opacity:0;transition:opacity .4s}.sn-x{position:absolute;bottom:16px;left:0;right:0;text-align:center;color:#94a3b8;font-size:12px}@keyframes ysnIn{from{opacity:0}}'
    + '.sn-box{text-align:center;color:#f8fafc;max-width:min(720px,92vw);position:relative}.sn-box h2{margin:10px 0 6px;font-size:34px;font-weight:900;letter-spacing:.02em}.sn-box p{margin:4px 0;color:#cbd5e1}.sn-obj{color:#f2c14e!important;font-weight:800}.sn-sub{font-size:13px;color:#94a3b8!important}'
    + '.sn-fl{display:flex;gap:28px;justify-content:center}.sn-fl i{width:34px;height:34px;border-radius:50%;background:#1e293b;border:2px solid #334155;animation:ysnOn .2s forwards}.sn-fl i:nth-child(1){animation-delay:.2s}.sn-fl i:nth-child(2){animation-delay:.6s}.sn-fl i:nth-child(3){animation-delay:1s}.sn-fl i:nth-child(4){animation-delay:1.4s}@keyframes ysnOn{to{background:#fffbe8;box-shadow:0 0 30px 8px rgba(255,248,220,.55);border-color:#fff}}'
    + '.k-light h2,.k-light p{opacity:0;animation:ysnUp .5s 1.8s forwards}@keyframes ysnUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}'
    + '.sn-cd{position:relative;width:180px;height:180px;margin:0 auto;border-radius:50%;border:3px solid #e2e8f0;display:grid;place-items:center}.sn-cd b{position:absolute;font:900 90px/1 "Roboto Mono",Consolas,monospace;opacity:0}.sn-cd b:nth-child(1){animation:ysnCd .9s 0s}.sn-cd b:nth-child(2){animation:ysnCd .9s .9s}.sn-cd b:nth-child(3){animation:ysnCd .9s 1.8s}@keyframes ysnCd{0%,90%{opacity:1}100%{opacity:0}}.k-film .sn-cd{animation:ysnGone .2s 2.7s forwards}.sn-fm{opacity:0;animation:ysnUp .5s 2.8s forwards}@keyframes ysnGone{to{opacity:0;height:0;margin:0;border-width:0}}'
    + '.sn-np{background:#f5f0e1;color:#111827;padding:18px 26px;border-radius:4px;text-align:left;width:min(620px,90vw);box-shadow:0 30px 60px rgba(0,0,0,.6);animation:ysnPress .9s cubic-bezier(.2,.8,.2,1)}@keyframes ysnPress{from{transform:translateY(60vh)}}.sn-mh{font:900 26px Georgia,"Times New Roman",serif;border-bottom:3px double #111827;padding-bottom:4px;display:flex;justify-content:space-between;align-items:baseline}.sn-mh small{font:700 11px system-ui;color:#475569}.sn-np h2{color:#111827;font-family:Georgia,serif;font-size:30px}.sn-np .sn-lead{color:#1f2937!important}.sn-arr{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px;font-size:13px}.sn-arr span{background:#e7dfc8;padding:3px 9px;border-radius:4px;font-weight:800}.sn-arr small{margin-left:5px;font-weight:600;color:#475569}'
    + '.sn-st{display:inline-block;margin-top:10px;padding:10px 26px;border:5px solid #f2c14e;color:#f2c14e;font:900 44px/1 system-ui;letter-spacing:.08em;border-radius:8px;transform:rotate(-8deg) scale(1);animation:ysnStamp .35s cubic-bezier(.3,1.6,.5,1) .3s both}@keyframes ysnStamp{from{transform:rotate(-8deg) scale(2.4);opacity:0}}'
    + '.sn-rb{position:fixed;inset:0;pointer-events:none;overflow:hidden}.sn-rb i{position:absolute;top:-40vh;width:5%;height:40vh;border-radius:0 0 6px 6px;opacity:.85;animation:ysnDrop 3s ease-out forwards}@keyframes ysnDrop{to{top:-2vh}}'
    + '.sn-bus{width:min(420px,80vw);animation:ysnBus 2.2s ease-out both}@keyframes ysnBus{from{transform:translateX(-70vw)}}.sn-names{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:8px}.sn-names span{opacity:0;animation:ysnUp .4s forwards;font-weight:800;background:rgba(255,255,255,.08);padding:3px 10px;border-radius:999px}'
    + 'html.yl-lite .sn-ov *,html.yl-lite .sn-ov{animation-duration:.01s!important;animation-delay:0s!important}'
    // shop previews
    + '.sn-ht{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:2px;height:64px;padding:0 12px;border-radius:8px;background:#111a27;font-size:12px}.sn-ht small{font-size:10.5px;opacity:.8}.sn-ht.k-chalk{background:#1f3d2b;font-family:"Segoe Print",cursive;color:#f1f5f0}.sn-ht.k-wb{background:#f8fafc;color:#0f172a}.sn-ht.k-tab{background:radial-gradient(60% 120% at 80% 50%,rgba(239,68,68,.4),transparent 60%),#0b1220}'
    + '.sn-op{display:flex;gap:6px;align-items:center;justify-content:center;height:64px;border-radius:8px;background:#05080f;font-weight:900;font-size:12px}.sn-op i{width:10px;height:10px;border-radius:50%;background:#fffbe8;box-shadow:0 0 10px #fff8dc}.sn-op.k-film b{font:900 30px "Roboto Mono",monospace;border:2px solid #e2e8f0;border-radius:50%;width:46px;height:46px;display:grid;place-items:center}.sn-op.k-press{background:#f5f0e1;color:#111827;font-family:Georgia,serif}'
    + '.sn-ce{display:grid;place-items:center;height:64px;border-radius:8px;background:#05080f}.sn-ce b{font:900 15px system-ui;letter-spacing:.08em}.sn-ce.k-stamp b{color:#f2c14e;border:3px solid #f2c14e;padding:2px 8px;transform:rotate(-8deg)}.sn-ce.k-ribbon{background:repeating-linear-gradient(90deg,#1e3ab1 0 8px,#f8fafc 8px 16px)}.sn-ce.k-ribbon b{background:#05080f;padding:2px 8px}.sn-ce.k-bus b{border-bottom:3px solid #f8fafc}'
    + '.sn-nx{display:flex;flex-direction:column;justify-content:center;gap:2px;height:64px;padding:0 12px;border-radius:8px;background:#111a27;font-size:12px}.sn-nx small{font-size:10.5px;opacity:.8}.sn-nx.k-ticket{border:2px dashed rgba(242,193,78,.6);font-family:"Roboto Mono",monospace}.sn-nx.k-prog{border:5px solid #efe4c8;font-family:Georgia,serif}'
    + '.sn-sc{display:flex;gap:6px;align-items:center;justify-content:center;height:64px;border-radius:8px;background:#111a27}.sn-sc i{width:26px;height:34px;background:#fef3c7;border-radius:2px;box-shadow:0 2px 4px rgba(0,0,0,.4)}.sn-sc.k-cork{background:#6b4426}.sn-sc.k-file{background:#3a3222;border:1px solid #d9c08a}.sn-sc.k-file i{background:#f8fafc}'
    + '.sn-pf{display:grid;place-items:center;height:64px;border-radius:6px;background:linear-gradient(135deg,#1e3ab1,#0b1a5c)}.sn-pf b{font:900 13px system-ui;color:#fff}.sn-pf.k-matte{filter:saturate(.8) contrast(.95)}.sn-pf.k-news{background-image:radial-gradient(rgba(0,0,0,.35) 1px,transparent 1.4px),linear-gradient(135deg,#1e3ab1,#0b1a5c);background-size:5px 5px,auto}.sn-pf.k-prog{border:5px solid #efe4c8}.sn-pf.k-holo{border:4px solid;border-image:linear-gradient(135deg,#f9a8d4,#a5f3fc,#fde68a,#c4b5fd) 1}'
    + '@media (prefers-reduced-motion:reduce){.sn-ov *{animation-duration:.01s!important;animation-delay:0s!important}}';
  (function () { if (document.getElementById('sn10-css')) return; var st = document.createElement('style'); st.id = 'sn10-css'; st.textContent = CSS; document.head.appendChild(st); })();

  M.tick = function () { try { openerTick(); } catch (e) { } };
  setInterval(function () { try { flapWatch(); htWatch(); } catch (e) { } }, 700);   // ~0.05 ms a tick (v8 measure); returns at once when nothing is worn
  setInterval(function () { try { ovPump(); } catch (e) { } }, 3000);
  setInterval(M.tick, 10000); setTimeout(M.tick, 1500);
  try { X.apply(); if (X.isOpen()) X.draw(); } catch (e) { }
})();
