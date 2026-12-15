/* 야고비 · 🎨 화면 스킨 고르기 (ui-skin-v2) — 설정 › 기본 › 화면 스킨 을 열 때만 불러온다.
 * 스킨 목록(SKINS)은 tools/skins.py build 가 skins/<id>/skin.json 에서 만들어 아래 BEGIN~END 사이에 적는다. 손으로 고치지 않는다.
 * 고르는 흐름 (jacob 12-08 22:38): 카드를 누르면 '미리보기'만 바뀐다 (지금 쓰는 스킨은 그대로) → 홈 · 경기 중 · 팝업 × 다크 · 블랙 · 화이트 로 둘러보고
 *   [적용] 을 눌러야 localStorage yagobi.uiskin 에 저장 → app.js(YG.uiSkin)가 그 스킨 파일 하나만 불러온다. 기본 = 파일 없음. 재시작해도 그대로.
 * 미리보기는 스킨 파일을 불러오지 않고 skin.json 의 색 · 모서리 값(데이터)으로만 그린다 (가볍고, 지금 화면에 영향 없음).
 * 이 파일의 색은 스킨이 바꾸지 않아야 하니 tokenize.js 도 이 파일은 건너뛴다.
 * 자리는 기본 + 7칸 (jacob 12-09 '5가지 정도만' + 'GPT 최대 3개': Claude 3 · GPT 4 = 전광판 + 새 GPT 3칸). 아직 안 들어온 자리는 점선 칸.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var DEF = { id: 'default', name: '기존 야고비', author: '야고비', desc: '예전 기본 모습', modes: ['black', 'dark', 'light'], r: 1,
    pv: { dark: ['#0d0f12', '#13161b', '#191d23', '#242a32', '#eef1f4', '#a3abb5', ''], black: ['#000000', '#0b0b0d', '#141417', '#26262c', '#eef1f4', '#a6a6b0', ''], light: ['#eef1f6', '#ffffff', '#f2f5fa', '#d5dce8', '#111827', '#465163', ''] } };
  /*SKINS:BEGIN*/var SKINS = [{"id":"claude-claret","name":"클라렛","author":"Claude","ver":"1.0.0","desc":"남색 밤 경기장 · 방마다 맨 위 한 장만 클라렛 그라데이션","modes":["black","dark","light"],"pv":{"dark":["#0b0d16","#131624","#1a1e30","#262c44","#f2f4fa","#b9bfd6","#f5b52e"],"black":["#05060c","#0e1020","#151829","#22273d","#f0f2f8","#b6bcd3","#f5b52e"],"light":["#e9eaf1","#f8f8fc","#eeeff6","#cfd2e0","#141624","#383c50","#8a5a00"]},"r":1.25,"font":""},{"id":"claude-classic","name":"먹빛","author":"Claude","ver":"1.1.0","desc":"FM 스킨처럼 어두운 판 · 얇은 선 · 촘촘한 표, 읽기 편한 기본기","modes":["black","dark","light"],"pv":{"dark":["#121212","#1c1c1c","#242424","#2e2e2e","#ededed","#b4b4b4","#f2b134"],"black":["#080808","#141414","#1c1c1c","#282828","#ececec","#b0b0b0","#f2b134"],"light":["#e4e4e0","#f6f6f3","#ebebe7","#cbcbc6","#171716","#3c3c39","#9a6400"]},"r":0.3,"font":""},{"id":"claude-desk","name":"분석실","author":"Claude","ver":"1.0.0","desc":"중계 분석 화면처럼 3단 판 · 옅은 선 · 은은한 색 배지","modes":["black","dark","light"],"pv":{"dark":["#090b10","#11151e","#181d28","#232a38","#eef1f7","#b3bbcb","#7aa2ff"],"black":["#030406","#0c0f15","#131721","#262d3c","#eef1f7","#b0b8c8","#7aa2ff"],"light":["#eef1f6","#ffffff","#f5f7fb","#dbe0ea","#0f1420","#3d4556","#2f5fd6"]},"r":1.5,"font":""},{"id":"claude-glass","name":"유리","author":"Claude","ver":"1.0.0","desc":"색 번짐 위에 뜬 반투명 유리판 · 파랑→하늘 알약 단추","modes":["black","dark","light"],"pv":{"dark":["#0c1226","#18213f","#1f2a4d","#34416b","#f5f7ff","#c3cbe6","#59b8ff"],"black":["#060914","#111833","#18203f","#2b365c","#f5f7ff","#bdc6e2","#59b8ff"],"light":["#e6ecfb","#ffffff","#f2f5fd","#c8d2ee","#101830","#3a4668","#1f6fd6"]},"r":1.9,"font":""},{"id":"claude-pitch","name":"작전판","author":"Claude","ver":"1.2.0","desc":"감독 브리핑과 자석 보드, 구역별 전술 피치","modes":["black","dark","light"],"pv":{"dark":["#0a130f","#12201a","#192a22","#2d4437","#f0f7f2","#b6ccbf","#c3ef5c"],"black":["#050b08","#0e1812","#15231b","#283c30","#eef6f1","#b1c7ba","#c3ef5c"],"light":["#e9f1eb","#ffffff","#f3f8f4","#c2d3c7","#0e1c15","#3a4d42","#2e7a22"]},"r":0.25,"font":""},{"id":"claude-trophy","name":"진열장","author":"Claude","ver":"1.0.0","desc":"나무 진열장 · 금빛 단추 · 트로피 방 같은 묵직한 화면","modes":["black","dark","light"],"pv":{"dark":["#24130b","#3a1f10","#452614","#6e3f20","#fff4e2","#dcc6a6","#f2b33d"],"black":["#120905","#24130a","#2e180c","#55301a","#fff4e2","#d8c2a2","#f2b33d"],"light":["#efe3c8","#fbf4e2","#f4e9cf","#c9ad7c","#2a1a0b","#5a4226","#9a5d0c"]},"r":1.1,"font":""},{"id":"gemini-atelier","name":"아틀리에","author":"Gemini","ver":"2.0.0","desc":"모던 미니멀 스튜디오 · 알약 탭과 넉넉한 벤토 카드","modes":["black","dark","light"],"pv":{"dark":["#0c0d14","#161926","#1f2334","#2f3550","#f3f4fa","#bcc3df","#818cf8"],"black":["#06070b","#10121c","#181b2a","#272d44","#f4f5fb","#b6bdd9","#818cf8"],"light":["#f2f4fa","#ffffff","#f6f7fc","#cdd3e8","#131626","#343b57","#4f46e5"]},"r":1.5,"font":""},{"id":"gemini-broadcast","name":"중계석","author":"Gemini","ver":"2.0.0","desc":"중계 텔레메트리 · 에메랄드 시그널과 3단 정보 위계","modes":["black","dark","light"],"pv":{"dark":["#090c12","#131924","#1b2332","#2c374b","#f1f5f9","#b6c1d2","#10b981"],"black":["#040609","#0e121a","#161c28","#273144","#f3f6fa","#b1bdd0","#10b981"],"light":["#eef2f7","#ffffff","#f3f6fb","#cbd5e1","#0f172a","#334155","#047857"]},"r":1.1,"font":""},{"id":"gemini-dugout","name":"더그아웃","author":"Gemini","ver":"2.0.0","desc":"터치라인 벤치 모니터 · 라임 마커와 실전 컨디션 보드","modes":["black","dark","light"],"pv":{"dark":["#0c0f0c","#171c17","#202720","#313b31","#f2f6f2","#bdc8bd","#a3e635"],"black":["#050705","#111511","#191f19","#293229","#f3f7f3","#b6c1b6","#a3e635"],"light":["#eef2ee","#ffffff","#f3f6f3","#c6d2c6","#111811","#303e30","#4d7c0f"]},"r":0.65,"font":""},{"id":"gemini-hud","name":"상황실","author":"Gemini","ver":"2.0.0","desc":"심해 네이비 상황실 · 시안 계기판과 포지션 레이더","modes":["black","dark","light"],"pv":{"dark":["#070e18","#101c2e","#17263e","#273d60","#eef5ff","#b7c8e3","#38bdf8"],"black":["#03070d","#0c1422","#131f33","#223654","#f0f6ff","#b1c3df","#38bdf8"],"light":["#eaf1f8","#ffffff","#f0f6fb","#bfd1e5","#0b1626","#2b3f5c","#0284c7"]},"r":0.75,"font":""},{"id":"gemini-matchbook","name":"연감","author":"Gemini","ver":"2.0.0","desc":"에디토리얼 클럽 연감 · 종이 질감과 세리프 헤드라인","modes":["black","dark","light"],"pv":{"dark":["#121210","#1f201c","#282924","#3d3f37","#f5f2ea","#c7c9bd","#e0b973"],"black":["#080807","#161714","#1f201c","#34362e","#f6f3eb","#c1c3b7","#e0b973"],"light":["#f3efe5","#fffdf8","#f6f2e8","#c8c0ae","#191713","#3d392f","#0f5c44"]},"r":0.35,"font":""},{"id":"gpt-floodlight","name":"전광판","author":"GPT","ver":"1.3.0","desc":"경기장 전광판 · 다음 경기가 맨 위, 꺾쇠 판과 얇은 숫자","modes":["black","dark","light"],"pv":{"dark":["#131414","#222323","#2d2e2e","#535555","#f9f9f3","#cdcfca","#ff9a57"],"black":["#090a0a","#191a1a","#242525","#494b4a","#f8f9f4","#c6c9c2","#ff9a57"],"light":["#f2f1ed","#fffefa","#faf9f5","#bbb9b2","#20201c","#494640","#b4531a"]},"r":0.2,"font":""}];/*SKINS:END*/
  var SLOTS = [['Claude', 6], ['GPT', 1], ['Gemini', 5]];   // 비어 있는 자리 표시용
  var TH = [['dark', '다크'], ['black', '블랙'], ['light', '화이트']], VW = [['home', '홈'], ['live', '경기 중'], ['pop', '팝업']];
  var UI = { sel: null, th: null, vw: 'home', prev: null };
  // usk-prev-v1 (PC 12-09: '↶ 바로 전' was gone after F5 / 다시 켜기): the previous skin is kept in localStorage, not only in memory
  function prevGet() { try { var v = localStorage.getItem('yagobi.uiskin.prev') || ''; return v && byId(v).id === v ? v : null; } catch (e) { return null; } }
  function prevSet(v) { UI.prev = v; try { localStorage.setItem('yagobi.uiskin.prev', v); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var HOME = 'claude-classic';   // sk-def-v1: 먹빛 = the default skin (nothing chosen → 먹빛)
  function all() { var h = SKINS.filter(function (s) { return s.id === HOME; }); return h.concat([DEF], SKINS.filter(function (s) { return s.id !== HOME; })); }
  function byId(id) { return all().filter(function (s) { return s.id === id; })[0] || DEF; }
  // sk-def-v1b (Fable): nothing chosen + 먹빛 failed to load → the screen shows the old look, so the picker says so too
  function cur() { try { var v = localStorage.getItem('yagobi.uiskin') || ''; if (!v) { var a = ''; try { a = Y.uiSkin(); } catch (e) { a = HOME; } return a === HOME ? HOME : 'default'; } return v === 'default' || SKINS.some(function (s) { return s.id === v; }) ? v : 'default'; } catch (e) { return 'default'; } }
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'black' ? t : 'dark'; }
  function bad() { try { var b = (localStorage.getItem('yagobi.uiskin.bad') || '').split('|'); return b[0] && Date.now() - (+b[2] || 0) < 7 * 864e5 ? b[0] : ''; } catch (e) { return ''; } }
  function accNow() { return (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#f2ad3d'; }
  function has(s, t) { return s.id === 'default' || s.modes.indexOf(t) >= 0 || (t === 'black' && s.modes.indexOf('dark') >= 0); }
  function pal(s, t) { var p = s.pv[t] || (t === 'black' && s.pv.dark) || null, off = !p; if (!p) { s = DEF; p = DEF.pv[t]; } return { p: p, off: off, acc: p[6] || accNow() }; }
  function rad(s, base) { return Math.max(0, Math.min(base * 2.2, Math.round(base * (s.r == null ? 1 : s.r)))); }
  function club() { try { var d = Y.state.data; return { me: d.club || '우리 팀', opp: (d.next && d.next[0] && d.next[0].opp) || '상대 팀' }; } catch (e) { return { me: '우리 팀', opp: '상대 팀' }; } }
  // 작은 그림 (카드 안): 왼쪽 메뉴 · 카드 두 장
  function pvHtml(s) {
    var mini = {
      'gpt-plus':'<i class="um-plus"><b>MATCH DESK</b><u>2 – 1</u></i>'
    }[s.id];
    if (mini) return '<span class="usk-mini" aria-hidden="true">'+mini+'</span>';
    var q = pal(s, theme()), p = q.p, rr = rad(s, 4), bx = function (x) { return 'background:' + x; };
    return '<span class="usk-pv' + (q.off ? ' off' : '') + '" style="' + bx(p[0]) + ';border-color:' + p[3] + '">'
      + '<i class="usk-sd" style="' + bx(p[1]) + ';border-color:' + p[3] + '"><u style="' + bx(q.acc) + '"></u><u style="' + bx(p[5]) + '"></u><u style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c" style="' + bx(p[1]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(q.acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c b" style="' + bx(p[2]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(q.acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i></span>';
  }
  function card(s, c, b) {
    var on = c === s.id, sel = UI.sel === s.id;
    return '<button type="button" class="usk-card' + (on ? ' on' : '') + (sel ? ' sel' : '') + '" data-uisk="' + esc(s.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(s.name + ' · ' + s.desc) + '">'
      + pvHtml(s) + '<span class="usk-t"><b>' + esc(s.name) + (s.id === HOME ? ' · 기본' : '') + '</b><i class="usk-by">' + esc(s.author) + '</i></span><small>' + esc(s.desc) + '</small>'
      + (on ? '<em class="usk-on">✓ 사용 중</em>' : sel ? '<em class="usk-sv">👁 미리보는 중</em>' : '') + (b === s.id && !on ? '<em class="usk-bad">⚠ 지난번에 못 불러왔어요</em>' : '')
      + (!has(s, theme()) ? '<em class="usk-mn">' + (theme() === 'light' ? '화이트 테마에선 기본 모양' : '다크 테마 전용') + '</em>' : '') + '</button>';
  }
  function empty(author, n) { return '<div class="usk-card usk-empty" aria-hidden="true"><span class="usk-pv"></span><span class="usk-t"><b>' + esc(author) + ' 스킨 ' + n + '</b></span><small>준비 중인 자리</small></div>'; }
  // 큰 미리보기: 스킨 색 · 모서리로 그린 작은 야고비 (홈 / 경기 중 / 팝업). 상태는 색 + 아이콘 + 글자.
  // These variables affect the settings preview only. Preserve each original ink when readable.
  function previewInk(fg, bg, fallback) {
    function lum(c) {
      function ch(i) { var v = parseInt(c.slice(i, i + 2), 16) / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
      return .2126 * ch(1) + .7152 * ch(3) + .0722 * ch(5);
    }
    function hex(c) { return /^#[0-9a-f]{6}$/i.test(c); }
    if (!hex(bg) || !hex(fg)) return fg;
    var b = lum(bg) + .05;
    function ok(c) { var a = lum(c) + .05; return Math.max(a, b) / Math.min(a, b) >= 4.5; }
    if (ok(fg)) return fg;
    return hex(fallback) && ok(fallback) ? fallback : b / .05 >= 1.05 / b ? '#000000' : '#ffffff';
  }
  function big(s, t, vw) {
    var q = pal(s, t), p = q.p, a = q.acc, r = rad(s, 8), rs = rad(s, 5), k = club();
    var st = '--b:' + p[0] + ';--p:' + p[1] + ';--s:' + p[2] + ';--l:' + p[3] + ';--i:' + p[4] + ';--m:' + p[5] + ';--a:' + a + ';--r:' + r + 'px;--rs:' + rs + 'px';
    st += ';--ub-btn-ink:' + previewInk(p[0], a) + ';--ub-time-ink:' + previewInk(a, p[2], p[4]);
    var side = '<div class="ub-side">' + ['홈', '매치센터', '선수단', '이적시장', '기록실'].map(function (x, i) { return '<span' + ((vw === 'live' ? i === 1 : i === 0) ? ' class="on"' : '') + '>' + x + '</span>'; }).join('') + '</div>';
    var top = '<div class="ub-top"><b>' + esc(k.me) + '</b><span class="ub-pill">● FM 연결됨</span></div>';
    var home = '<div class="ub-main"><div class="ub-card ub-hero"><small>다음 경기 · 홈</small><b>vs ' + esc(k.opp) + '</b><span class="ub-btn">경기 전 한 장 보기 ›</span></div>'
      + '<div class="ub-row"><div class="ub-card ub-kpi"><small>순위</small><b>2위</b></div><div class="ub-card ub-kpi"><small>승점</small><b>20</b></div><div class="ub-card ub-kpi"><small>무패</small><b>10경기</b></div></div>'
      + '<div class="ub-card ub-tab"><small>리그 순위</small>' + [['1', '1위 팀', '21'], ['2', esc(k.me), '20'], ['3', '3위 팀', '18']].map(function (x, i) { return '<div class="ub-tr' + (i === 1 ? ' me' : '') + '"><span>' + x[0] + '</span><span>' + x[1] + '</span><span>' + x[2] + '</span></div>'; }).join('') + '</div></div>';
    var design = false;
    if (design) {
      var sample = {
        'gpt-plus': ['다음 경기',k.opp,'선발 배치 · 리그 순위 · 부상 선수'],
        'gpt-draftdesk': ['영입 회의 테이블',k.me,'보강 순위 · 주전 · 후보']
      }[s.id];
      home = '<div class="ub-main ub-clubhome">'+pvHtml(s)+'<div class="ub-card"><small>'+esc(sample[0])+'</small><b>'+esc(sample[1])+'</b><span>'+esc(sample[2])+'</span></div></div>';
    }
    var live = '<div class="ub-main"><div class="ub-card ub-sb"><span class="ub-tm">' + esc(k.me) + '</span><b class="ub-sc">2 – 1</b><span class="ub-tm">' + esc(k.opp) + '</span><span class="ub-time">● 64\' 후반</span></div>'
      + '<div class="ub-card ub-alert"><span class="ub-ic">🔁</span><span><b>교체 알림</b> · 체력 낮은 선수 1명</span><span class="ub-btn sm">보기</span></div>'
      + '<div class="ub-card ub-bars"><div><span>57%</span><small>점유율</small><span>43%</span></div><i><u style="width:57%"></u></i><div><span>11</span><small>슈팅</small><span>6</span></div><i><u style="width:65%"></u></i></div></div>';
    var pop = '<div class="ub-main ub-dim">' + home.replace('class="ub-main"', 'class="ub-ghost"') + '<div class="ub-pop"><div class="ub-ph"><b>경기 전 점검</b><span class="ub-x">✕</span></div>'
      + '<div class="ub-st ok"><span>✅</span>선발 11명 · 준비 끝</div><div class="ub-st warn"><span>⚠️</span>체력 낮은 선수 2명</div><div class="ub-st bad"><span>⛔</span>출전 정지 1명</div>'
      + '<div class="ub-pb"><span class="ub-btn ghost">닫기 (Esc)</span><span class="ub-btn">경기 전 한 장 보기</span></div></div></div>';
    return '<div class="usk-big' + (q.off ? ' off' : '') + '" data-ub-design="' + esc(s.id) + '" style="' + st + '" aria-hidden="true">' + top + '<div class="ub-body">' + side + (vw === 'live' ? live : vw === 'pop' ? pop : home) + '</div>'
      + (q.off ? '<div class="ub-off">이 스킨은 ' + (t === 'light' ? '화이트' : '이') + ' 테마가 없어서 기본 모양으로 보여요</div>' : '') + '</div>';
  }
  function seg(list, v, attr, label) {
    return '<div class="usk-seg" role="group" aria-label="' + label + '">' + list.map(function (x) { return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (x[0] === v ? 'true' : 'false') + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function paint(host) {
    if (!host) return;
    var c = cur(), b = bad(); if (!UI.sel) UI.sel = c; if (!UI.prev) UI.prev = prevGet(); if (!UI.th) UI.th = theme();
    var h = '';
    var clubDesign = function () { return false; };
    var collection = SKINS.filter(clubDesign).map(function (s) { return card(s, c, b); }).join('');
    all().filter(function (s) { return !clubDesign(s); }).forEach(function (s) { h += card(s, c, b); });
    SLOTS.forEach(function (sl) { var n = SKINS.filter(function (s) { return !clubDesign(s) && s.author === sl[0]; }).length; for (var i = n; i < sl[1]; i++) h += empty(sl[0], i + 1); });
    var s = byId(UI.sel), same = s.id === c;
    host.innerHTML = (collection ? '<h4>구단 콘셉트 스킨</h4><div class="usk-grid">' + collection + '</div>' : '') + '<div class="usk-wrap"><div class="usk-grid">' + h + '</div>'
      + '<div class="usk-prev"><div class="usk-ph"><b>' + esc(s.name) + '</b><span class="usk-by">' + esc(s.author) + '</span>' + seg(VW, UI.vw, 'data-uskvw', '미리볼 화면') + seg(TH, UI.th, 'data-uskth', '미리볼 테마') + '</div>'
      + big(s, UI.th, UI.vw)
      + '<div class="usk-act">' + (same ? '<span class="usk-now">✓ 지금 쓰는 스킨이에요</span>' : '<button type="button" class="primary sm" data-uskapply="' + esc(s.id) + '">적용</button><span class="usk-now">적용하기 전까진 지금 스킨(' + esc(byId(c).name) + ') 그대로예요</span>')
      + (c !== HOME ? '<button type="button" class="ghost sm" data-uskapply="' + HOME + '">↺ 기본 스킨(먹빛)으로</button>' : '')
      + (UI.prev && UI.prev !== c ? '<button type="button" class="ghost sm" data-uskapply="' + esc(UI.prev) + '">↶ 바로 전 (' + esc(byId(UI.prev).name) + ')</button>' : '') + '</div></div></div>'
      + '<div class="usk-msg" role="status">' + (host._msg || '카드를 누르면 미리보기만 바뀌어요 · [적용]을 눌러야 저장돼요 · 스킨 파일이 고장 나면 저절로 기존 야고비 모습으로 돌아가요') + '</div>';
  }
  function css() {
    if (document.getElementById('uskCss')) return;
    var st = document.createElement('style'); st.id = 'uskCss';
    st.textContent = [
      '.st-uisk{flex-wrap:wrap}.st-uisk .uisk-pick{flex:1 1 100%;min-width:0}',
      '.usk-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,420px);gap:12px;align-items:start;margin-top:6px}',
      '@media (max-width:1100px){.usk-wrap{grid-template-columns:minmax(0,1fr)}}',
      '.usk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:8px}',
      '.usk-card{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:3px;min-width:0;padding:7px 7px 8px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);text-align:left;font:inherit;cursor:pointer}',
      '.usk-mini{display:block;height:58px;border:1px solid var(--line);border-radius:4px;overflow:hidden}.usk-mini i{display:flex;height:100%;align-items:center;justify-content:center;gap:5px;font-style:normal}.usk-mini b,.usk-mini u{text-decoration:none}.um-bays{background:repeating-linear-gradient(90deg,#2d2018 0 29%,#73563d 31% 33%)}.um-bays b{padding:8px 5px;background:#924c45;color:#fff1da;clip-path:polygon(20% 0,38% 5%,62% 5%,80% 0,100% 22%,84% 38%,78% 30%,78% 100%,22% 100%,22% 30%,16% 38%,0 22%)}.um-paper{background:#f0e2c8;color:#70232c;flex-direction:column}.um-paper b{font:bold 16px Georgia,serif;border-block:2px solid currentColor}.um-paper u{width:70%;height:8px;background:repeating-linear-gradient(0deg,#805955 0 1px,transparent 1px 3px)}.um-desk{background:#354335;color:#ffffdf;flex-wrap:wrap;align-content:center}.um-desk b{width:100%;text-align:center;font:600 12px monospace}.um-desk u{padding:3px 6px;background:#e8dfbd;color:#304433;font:600 12px monospace}.um-plus{background:#173b40;color:#c7ebdd;flex-direction:column}.um-plus b{font:700 12px monospace}.um-plus u{font:700 16px monospace}',
      '.ub-clubhome .usk-mini{height:72px;flex:none}.ub-clubhome .ub-card{display:grid;gap:5px}.ub-clubhome .ub-card>b{font-size:18px;line-height:1.2}.ub-clubhome .ub-card>span{color:var(--m);font-size:12px}',
      '[data-ub-design="gpt-clubedition"] .ub-body{display:flex;flex-direction:column}[data-ub-design="gpt-clubedition"] .ub-ed-nav{display:flex;justify-content:space-between;align-items:center;gap:4px;border-block:1px solid #a49778;background:#f3eddd;color:#312820;padding:3px 5px}.ub-ed-nav>b{font:700 12px Georgia,serif}.ub-ed-nav span{font-size:10px}',
      '.um-touch{display:grid;width:100%;height:100%;align-content:center;padding:5px;background:linear-gradient(110deg,#142027,#284943);color:#bcffe7}.um-touch b{font:bold italic 18px Georgia}.um-touch em{font:10px sans-serif}',
      '.usk-mini .um-ed{display:grid;width:100%;height:100%;padding:4px;grid-template-columns:3fr 2fr;grid-template-rows:1fr 1fr;gap:3px;background:#f4eddb;box-sizing:border-box}.um-ed b{grid-column:1/-1;color:#271e18;border-bottom:2px solid #862b42;font: bold 16px Georgia,serif}.um-ed u{background:#9c784e}.um-ed em{background:#302e21}',
      '.usk-mini .um-matchposter{display:grid;grid-template-columns:2fr 1fr;grid-template-rows:1fr 1fr;gap:2px;width:100%;height:100%;background:#171e19;padding:4px;box-sizing:border-box}.um-matchposter>b{grid-row:span 2;align-content:end;padding:4px;color:#f7d574;background:linear-gradient(120deg,#172622,#62573a);font:900 12px/1 Arial,sans-serif}.um-matchposter>i{background:linear-gradient(105deg,#1b2822,#81927b)}.um-matchposter>i:last-child{background:linear-gradient(105deg,#241618,#8a494d)}',
      '.usk-big[data-ub-design=gpt-plus] .ub-sc,.usk-big[data-ub-design=gpt-plus] .ub-ph{background:#eee9dc;color:#203831;padding:3px 5px}.usk-big[data-ub-design=gpt-fanzine] .ub-sb,.usk-big[data-ub-design=gpt-fanzine] .ub-ph{border-block:3px double currentColor;font-family:Georgia,serif}.usk-big[data-ub-design=gpt-locker] .ub-sc{background:#352c20;color:#fff2d5;border:1px solid #ab916d;padding:3px 6px}.usk-big[data-ub-design=gpt-draftdesk] .ub-sb,.usk-big[data-ub-design=gpt-draftdesk] .ub-ph{border-block:2px dashed var(--m);font-family:monospace}',
      '.usk-card:hover{border-color:var(--muted)}.usk-card:focus-visible{outline:2px solid var(--acc);outline-offset:2px}',
      '.usk-card.on{border-color:var(--acc)}.usk-card.sel{box-shadow:inset 0 0 0 2px var(--acc)}',
      '.usk-pv{position:relative;display:block;height:58px;border:1px solid;border-radius:5px;overflow:hidden}.usk-pv.off{opacity:.55}',
      '.usk-pv i{position:absolute;display:block;border:1px solid}.usk-sd{left:0;top:0;bottom:0;width:22%;border-width:0 1px 0 0!important}',
      '.usk-sd u{display:block;height:4px;margin:7px 5px 0;border-radius:2px}.usk-c{left:28%;right:5%;top:7px;height:20px}.usk-c.b{top:31px}',
      '.usk-c u{position:absolute;left:8px;height:3px;border-radius:2px;top:6px;width:46%}.usk-c u.a{left:0;top:4px;bottom:4px;width:3px;height:auto;border-radius:0}.usk-c u.s{top:12px;width:30%;opacity:.8}',
      '.usk-t{display:flex;align-items:center;gap:6px;min-width:0;margin-top:3px}.usk-t b{font-size:13px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.usk-by{flex:none;margin-left:auto;padding:0 6px;border:1px solid var(--line);border-radius:999px;font-size:11.5px;font-style:normal;color:var(--muted)}',
      '.usk-card small{font-size:12px;color:var(--muted);line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
      '.usk-card em{font-style:normal;font-size:12px;font-weight:700}.usk-on{color:var(--acc-t,var(--acc))}.usk-sv{color:var(--ink)}.usk-bad{color:var(--warn)}.usk-mn{color:var(--muted);font-weight:600!important}',
      '.usk-empty{border-style:dashed;background:transparent;cursor:default;opacity:.7}.usk-empty .usk-pv{border-style:dashed;border-color:var(--line);background:transparent}',
      '.usk-prev{position:sticky;top:0;display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid var(--line);border-radius:10px;background:var(--panel)}',
      '.usk-ph{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.usk-ph>b{font-size:14px}.usk-ph .usk-by{margin-left:0;margin-right:auto}',
      '.usk-seg{display:inline-flex;border:1px solid var(--line);border-radius:7px;overflow:hidden}.usk-seg button{padding:3px 9px;border:0;background:transparent;color:var(--muted);font:inherit;font-size:12px;cursor:pointer}.usk-seg button+button{border-left:1px solid var(--line)}',
      '.usk-seg button.on{background:var(--soft);color:var(--ink);font-weight:750;box-shadow:inset 0 -2px 0 var(--acc)}.usk-seg button:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}',
      '.usk-act{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.usk-now{font-size:12px;color:var(--muted)}.usk-msg{margin-top:8px;font-size:12px;color:var(--muted)}',
      /* 큰 미리보기: 모든 색은 위의 --b --p --s --l --i --m --a 로만 */
      '.usk-big{position:relative;height:250px;border:1px solid var(--l);border-radius:8px;background:var(--b);color:var(--i);overflow:hidden;font-size:11px;line-height:1.3}',
      '.usk-big.off .ub-body,.usk-big.off .ub-top{opacity:.5}.ub-off{position:absolute;left:8px;right:8px;bottom:8px;padding:5px 8px;border-radius:6px;background:var(--p);border:1px solid var(--l);font-weight:700}',
      '.ub-top{display:flex;align-items:center;gap:8px;height:28px;padding:0 10px;border-bottom:1px solid var(--l);background:var(--p)}.ub-top b{font-size:12px}',
      '.ub-pill{margin-left:auto;padding:1px 7px;border:1px solid var(--l);border-radius:99px;color:var(--m);font-size:10px}',
      '.ub-body{display:flex;height:220px}.ub-side{flex:none;width:68px;display:flex;flex-direction:column;gap:2px;padding:6px 5px;border-right:1px solid var(--l);background:var(--p)}',
      '.ub-side span{padding:4px 6px;border-radius:var(--rs);color:var(--m);font-size:10.5px;white-space:nowrap;overflow:hidden}.ub-side span.on{background:var(--s);color:var(--i);font-weight:750;box-shadow:inset 2px 0 0 var(--a)}',
      '.ub-main,.ub-ghost{position:relative;flex:1;display:flex;flex-direction:column;gap:6px;padding:8px;min-width:0}',
      '.ub-card{border:1px solid var(--l);border-radius:var(--r);background:var(--p);padding:6px 8px;min-width:0}.ub-card small{display:block;color:var(--m);font-size:10px}',
      '.ub-hero{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ub-hero b{font-size:13px}.ub-hero small{flex-basis:100%}',
      '.ub-btn{margin-left:auto;padding:3px 8px;border-radius:var(--rs);background:var(--a);color:var(--ub-btn-ink,var(--b));font-weight:800;font-size:10.5px;white-space:nowrap}.ub-btn.ghost{background:transparent;color:var(--i);border:1px solid var(--l)}.ub-btn.sm{padding:2px 7px}',
      '.ub-row{display:flex;gap:6px}.ub-kpi{flex:1}.ub-kpi b{font-size:15px;font-variant-numeric:tabular-nums}',
      '.ub-tab{display:flex;flex-direction:column;gap:1px}.ub-tr{display:grid;grid-template-columns:16px 1fr 24px;gap:6px;padding:2px 4px;border-radius:var(--rs)}.ub-tr.me{background:var(--s);font-weight:800;box-shadow:inset 2px 0 0 var(--a)}',
      '.ub-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;text-align:center;padding:10px 8px}.ub-sc{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:.02em}',
      '.ub-tm{font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ub-time{grid-column:1/-1;justify-self:center;padding:1px 8px;border-radius:99px;background:var(--s);color:var(--ub-time-ink,var(--a));font-weight:800}',
      '.ub-alert{display:flex;align-items:center;gap:6px;border-left:3px solid var(--a)}.ub-ic{font-size:13px}',
      '.ub-bars{display:flex;flex-direction:column;gap:3px}.ub-bars div{display:flex;justify-content:space-between}.ub-bars i{display:block;height:4px;border-radius:2px;background:var(--s);overflow:hidden}.ub-bars u{display:block;height:100%;background:var(--a)}',
      '.ub-dim .ub-ghost{position:absolute;inset:0;opacity:.35}.ub-pop{position:relative;margin:14px auto 0;width:82%;display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:1px solid var(--l);border-radius:var(--r);background:var(--p);box-shadow:0 10px 30px rgba(0,0,0,.35)}',
      '.ub-ph{display:flex;align-items:center}.ub-ph b{font-size:12.5px}.ub-x{margin-left:auto;padding:0 5px;border:1px solid var(--l);border-radius:var(--rs);color:var(--m)}',
      '.ub-st{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:var(--rs);background:var(--s)}.ub-pb{display:flex;gap:6px;justify-content:flex-end;margin-top:2px}.ub-pb .ub-btn{margin-left:0}'
    ].join('');
    document.head.appendChild(st);
  }
  function apply(host, id) {
    var was = cur(); if (id === was) return;
    prevSet(was); UI.sel = id; host._msg = id === 'default' || id === HOME ? '' : '바꾸는 중…'; paint(host);
    try { Y.uiSkin(id); } catch (e) { }
    if (id === 'default') { host._msg = '✓ 기존 야고비 모습으로 돌아왔어요'; paint(host); }
  }
  function focusBack(host, sel) { var e = host.querySelector(sel); if (e) try { e.focus(); } catch (er) { } }
  function pick(host) {
    if (!host) return; css(); host._msg = ''; UI.sel = null; UI.th = null; paint(host);
    if (host._wired) return; host._wired = 1;
    host.addEventListener('click', function (e) {
      var k = e.target.closest('[data-uisk]'); if (k) { UI.sel = k.getAttribute('data-uisk'); host._msg = ''; paint(host); focusBack(host, '[data-uisk="' + UI.sel + '"]'); return; }
      var v = e.target.closest('[data-uskvw]'); if (v) { UI.vw = v.getAttribute('data-uskvw'); paint(host); focusBack(host, '[data-uskvw="' + UI.vw + '"]'); return; }
      var t = e.target.closest('[data-uskth]'); if (t) { UI.th = t.getAttribute('data-uskth'); paint(host); focusBack(host, '[data-uskth="' + UI.th + '"]'); return; }
      var a = e.target.closest('[data-uskapply]'); if (a) { apply(host, a.getAttribute('data-uskapply')); focusBack(host, '[data-uisk="' + UI.sel + '"]'); }
    });
    var on = function (e) {
      if (!document.body.contains(host)) { window.removeEventListener('yagobi:uiskin', on); return; }
      var d = e.detail || {}; host._msg = d.fail ? '⚠ "' + byId(d.fail).name + '" 스킨을 불러오지 못해 기존 야고비 모습으로 돌아왔어요' : d.id ? '✓ 적용했어요 · 모든 화면과 팝업에 같이 입혀지고, 다시 켜도 그대로예요' : host._msg;
      if (d.fail) UI.sel = 'default';
      var f = document.activeElement && host.contains(document.activeElement) ? document.activeElement.outerHTML.match(/data-(uisk|uskvw|uskth|uskapply)="([^"]*)"/) : null;
      paint(host); if (f) focusBack(host, '[data-' + f[1] + '="' + f[2] + '"]');
    };
    window.addEventListener('yagobi:uiskin', on);
  }
  Y.mods = Y.mods || {}; Y.mods.uiskin = { pick: pick, list: function () { return SKINS.slice(); } };
})();
