/* 야고비 · 🎨 화면 스킨 고르기 (ui-skin-v2) — 설정 › 기본 › 화면 스킨 을 열 때만 불러온다.
 * 스킨 목록(SKINS)은 tools/skins.py build 가 skins/<id>/skin.json 에서 만들어 아래 BEGIN~END 사이에 적는다. 손으로 고치지 않는다.
 * 고르는 흐름 (jacob 12-08 22:38): 카드를 누르면 '미리보기'만 바뀐다 (지금 쓰는 스킨은 그대로) → 홈 · 경기 중 · 팝업 × 다크 · 블랙 · 화이트 로 둘러보고
 *   [적용] 을 눌러야 localStorage yagobi.uiskin 에 저장 → app.js(YG.uiSkin)가 그 스킨 파일 하나만 불러온다. 기본 = 파일 없음. 재시작해도 그대로.
 * 미리보기는 스킨 파일을 불러오지 않고 skin.json 의 색 · 모서리 값(데이터)으로만 그린다 (가볍고, 지금 화면에 영향 없음).
 * 이 파일의 색은 스킨이 바꾸지 않아야 하니 tokenize.js 도 이 파일은 건너뛴다.
 * 자리는 기본 + 14칸 (jacob 12-09: Claude 7 · GPT 7; Claude 데이터 · 스튜디오 · 앱 추가). 아직 안 들어온 자리는 점선 칸.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var DEF = { id: 'default', name: '기본', author: '야고비', desc: '지금 모습 그대로', modes: ['black', 'dark', 'light'], r: 1,
    pv: { dark: ['#0d0f12', '#13161b', '#191d23', '#242a32', '#eef1f4', '#a3abb5', ''], black: ['#000000', '#0b0b0d', '#141417', '#26262c', '#eef1f4', '#a6a6b0', ''], light: ['#eef1f6', '#ffffff', '#f2f5fa', '#d5dce8', '#111827', '#465163', ''] } };
  /*SKINS:BEGIN*/var SKINS = [{"id":"claude-app","name":"앱","author":"Claude","ver":"1.0.0","desc":"크게 둥근 카드, 알약 메뉴, 초록 포인트 하나의 부드러운 화면","modes":["black","dark","light"],"pv":{"dark":["#0f0f10","#1c1c1e","#2a2a2d","#36363a","#f5f5f7","#ababb1","#30d158"],"black":["#000000","#141416","#232326","#303034","#f5f5f7","#a9a9af","#30d158"],"light":["#f2f2f7","#ffffff","#f7f7fa","#dcdce2","#111114","#48484f","#1f8f3e"]},"r":2,"font":""},{"id":"claude-data","name":"데이터","author":"Claude","ver":"1.0.0","desc":"우리 파랑 · 상대 빨강 두 색, 가는 선, 숫자 위주의 깔끔한 화면","modes":["black","dark","light"],"pv":{"dark":["#080a0d","#0e1116","#151920","#262d38","#eef1f5","#a3adbb","#4a8dff"],"black":["#000000","#0a0c10","#12151b","#20252e","#f0f2f5","#a3acb9","#4a8dff"],"light":["#f3f5f8","#ffffff","#f6f8fb","#dde2ea","#0f1728","#475467","#1f5fd6"]},"r":0.25,"font":""},{"id":"claude-glass","name":"유리","author":"Claude","ver":"1.0.0","desc":"색 번짐 위에 뜬 반투명 유리판 · 파랑→하늘 알약 단추","modes":["black","dark","light"],"pv":{"dark":["#0c1226","#18213f","#1f2a4d","#34416b","#f5f7ff","#c3cbe6","#59b8ff"],"black":["#060914","#111833","#18203f","#2b365c","#f5f7ff","#bdc6e2","#59b8ff"],"light":["#e6ecfb","#ffffff","#f2f5fd","#c8d2ee","#101830","#3a4668","#1f6fd6"]},"r":1.9,"font":""},{"id":"claude-night","name":"한밤","author":"Claude","ver":"1.2.0","desc":"둥근 관람석 메뉴와 조명을 켠 피치","modes":["black","dark","light"],"pv":{"dark":["#0b0f1e","#151b31","#1c233d","#323c5d","#f2f4ff","#bdc4e0","#5fe0d1"],"black":["#05070f","#0f1324","#161b30","#2a3352","#f1f3ff","#b8bfdc","#5fe0d1"],"light":["#eceffa","#ffffff","#f5f7fd","#c9cfe6","#111632","#3c4465","#0b7f76"]},"r":1.2,"font":""},{"id":"claude-pitch","name":"작전판","author":"Claude","ver":"1.2.0","desc":"감독 브리핑과 자석 보드, 구역별 전술 피치","modes":["black","dark","light"],"pv":{"dark":["#0a130f","#12201a","#192a22","#2d4437","#f0f7f2","#b6ccbf","#c3ef5c"],"black":["#050b08","#0e1812","#15231b","#283c30","#eef6f1","#b1c7ba","#c3ef5c"],"light":["#e9f1eb","#ffffff","#f3f8f4","#c2d3c7","#0e1c15","#3a4d42","#2e7a22"]},"r":0.25,"font":""},{"id":"claude-studio","name":"스튜디오","author":"Claude","ver":"1.0.0","desc":"우리 클럽색 자막 띠, 기울인 굵은 숫자, 각진 칸의 TV 그래픽","modes":["black","dark","light"],"pv":{"dark":["#060b1a","#0c1631","#122046","#22346a","#ffffff","#b3bfdc",""],"black":["#02040b","#091126","#0f1a38","#1f3062","#ffffff","#b1bddb",""],"light":["#e6e9f0","#ffffff","#f1f4fb","#b9c2d6","#081233","#38446a",""]},"r":0,"font":""},{"id":"claude-trophy","name":"진열장","author":"Claude","ver":"1.0.0","desc":"나무 진열장 · 금빛 단추 · 트로피 방 같은 묵직한 화면","modes":["black","dark","light"],"pv":{"dark":["#24130b","#3a1f10","#452614","#6e3f20","#fff4e2","#dcc6a6","#f2b33d"],"black":["#120905","#24130a","#2e180c","#55301a","#fff4e2","#d8c2a2","#f2b33d"],"light":["#efe3c8","#fbf4e2","#f4e9cf","#c9ad7c","#2a1a0b","#5a4226","#9a5d0c"]},"r":1.1,"font":""},{"id":"gpt-ember","name":"잔불","author":"GPT","ver":"1.2.0","desc":"자두빛 표면과 잔불색 강조로 경기 흐름을 읽는 스킨","modes":["black","dark","light"],"pv":{"dark":["#19131a","#292029","#352933","#60505b","#fff3f0","#dbc4d0","#f8be95"],"black":["#0f0b10","#20161f","#2c202a","#58434f","#fff2ef","#d7bfc9","#f8be95"],"light":["#f3e9e4","#fffafa","#f6ece8","#d0aeb7","#291923","#643d4c","#bb754c"]},"r":1.7,"font":""},{"id":"gpt-floodlight","name":"전광판","author":"GPT","ver":"1.2.0","desc":"조작 패널과 넓은 피치, 경기 수치 보드","modes":["black","dark","light"],"pv":{"dark":["#131414","#222323","#2d2e2e","#535555","#f9f9f3","#cdcfca","#ff9a57"],"black":["#090a0a","#191a1a","#242525","#494b4a","#f8f9f4","#c6c9c2","#ff9a57"],"light":["#f2f1ed","#fffefa","#faf9f5","#bbb9b2","#20201c","#494640","#b46b42"]},"r":0.2,"font":""},{"id":"gpt-monochrome","name":"흑백","author":"GPT","ver":"1.2.0","desc":"흑백 표면에 보라색 포커스를 더한 고대비 스킨","modes":["black","dark","light"],"pv":{"dark":["#111111","#232323","#303030","#656565","#ffffff","#dedede","#d2b5ff"],"black":["#080808","#191919","#252525","#5e5e5e","#fafafa","#d8d8d8","#d2b5ff"],"light":["#f3f3f3","#ffffff","#f9f9f9","#a3a3a3","#161616","#414141","#8966b1"]},"r":0.3,"font":""},{"id":"gpt-paper","name":"여백","author":"GPT","ver":"1.2.0","desc":"목차형 메뉴와 세로 지면, 모눈 전술 도면","modes":["black","dark","light"],"pv":{"dark":["#1b1c1a","#292b28","#333531","#575a52","#f0f7eb","#c9d9c4","#a7d8b3"],"black":["#10140f","#1e261e","#293329","#4e604b","#eff8ed","#c2d4bd","#a7d8b3"],"light":["#f4f1e4","#fffdf2","#f8f5e8","#c2bda9","#23271e","#524e3d","#648771"]},"r":0.15,"font":""},{"id":"gpt-today-briefing","name":"감독실","author":"GPT","ver":"1.0.0","desc":"오늘 점검을 먼저 읽는 브리핑 테마","modes":["black","dark","light"],"pv":{"dark":["#1b1c1a","#292b28","#333531","#575a52","#f0f7eb","#c9d9c4","#a7d8b3"],"black":["#10140f","#1e261e","#293329","#4e604b","#eff8ed","#c2d4bd","#a7d8b3"],"light":["#f4f1e4","#fffdf2","#f8f5e8","#c2bda9","#23271e","#524e3d","#925172"]},"r":0.42,"font":""},{"id":"gpt-today-broadcast","name":"중계석","author":"GPT","ver":"1.0.0","desc":"다음 경기가 중심인 방송형 테마","modes":["black","dark","light"],"pv":{"dark":["#131414","#222323","#2d2e2e","#535555","#f9f9f3","#cdcfca","#ff9a57"],"black":["#090a0a","#191a1a","#242525","#494b4a","#f8f9f4","#c6c9c2","#ff9a57"],"light":["#f2f1ed","#fffefa","#faf9f5","#bbb9b2","#20201c","#494640","#b67d47"]},"r":0.68,"font":""},{"id":"gpt-today-console","name":"관제실","author":"GPT","ver":"1.0.0","desc":"업무와 경기 지표를 나란히 보는 테마","modes":["black","dark","light"],"pv":{"dark":["#111111","#232323","#303030","#656565","#ffffff","#dedede","#d2b5ff"],"black":["#080808","#191919","#252525","#5e5e5e","#fafafa","#d8d8d8","#d2b5ff"],"light":["#f3f3f3","#ffffff","#f9f9f9","#a3a3a3","#161616","#414141","#087b76"]},"r":0.78,"font":""}];/*SKINS:END*/
  var SLOTS = [['Claude', 7], ['GPT', 7]];   // 비어 있는 자리 표시용
  var TH = [['dark', '다크'], ['black', '블랙'], ['light', '화이트']], VW = [['home', '홈'], ['live', '경기 중'], ['pop', '팝업']];
  var UI = { sel: null, th: null, vw: 'home', prev: null };
  // usk-prev-v1 (PC 12-09: '↶ 바로 전' was gone after F5 / 다시 켜기): the previous skin is kept in localStorage, not only in memory
  function prevGet() { try { var v = localStorage.getItem('yagobi.uiskin.prev') || ''; return v && byId(v).id === v ? v : null; } catch (e) { return null; } }
  function prevSet(v) { UI.prev = v; try { localStorage.setItem('yagobi.uiskin.prev', v); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function all() { return [DEF].concat(SKINS); }
  function byId(id) { return all().filter(function (s) { return s.id === id; })[0] || DEF; }
  function cur() { try { var v = localStorage.getItem('yagobi.uiskin') || 'default'; return v === 'default' || SKINS.some(function (s) { return s.id === v; }) ? v : 'default'; } catch (e) { return 'default'; } }
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'black' ? t : 'dark'; }
  function bad() { try { var b = (localStorage.getItem('yagobi.uiskin.bad') || '').split('|'); return b[0] && Date.now() - (+b[2] || 0) < 7 * 864e5 ? b[0] : ''; } catch (e) { return ''; } }
  function accNow() { return (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#f2ad3d'; }
  function has(s, t) { return s.id === 'default' || s.modes.indexOf(t) >= 0 || (t === 'black' && s.modes.indexOf('dark') >= 0); }
  function pal(s, t) { var p = s.pv[t] || (t === 'black' && s.pv.dark) || null, off = !p; if (!p) { s = DEF; p = DEF.pv[t]; } return { p: p, off: off, acc: p[6] || accNow() }; }
  function rad(s, base) { return Math.max(0, Math.min(base * 2.2, Math.round(base * (s.r == null ? 1 : s.r)))); }
  function club() { try { var d = window.YG_FM().state.data; return { me: d.club || '우리 팀', opp: (d.next && d.next[0] && d.next[0].opp) || '상대 팀' }; } catch (e) { return { me: '우리 팀', opp: '상대 팀' }; } }
  // 작은 그림 (카드 안): 왼쪽 메뉴 · 카드 두 장
  function pvHtml(s) {
    var q = pal(s, theme()), p = q.p, rr = rad(s, 4), bx = function (x) { return 'background:' + x; };
    return '<span class="usk-pv' + (q.off ? ' off' : '') + '" style="' + bx(p[0]) + ';border-color:' + p[3] + '">'
      + '<i class="usk-sd" style="' + bx(p[1]) + ';border-color:' + p[3] + '"><u style="' + bx(q.acc) + '"></u><u style="' + bx(p[5]) + '"></u><u style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c" style="' + bx(p[1]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(q.acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c b" style="' + bx(p[2]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(q.acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i></span>';
  }
  function card(s, c, b) {
    var on = c === s.id, sel = UI.sel === s.id;
    return '<button type="button" class="usk-card' + (on ? ' on' : '') + (sel ? ' sel' : '') + '" data-uisk="' + esc(s.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(s.name + ' · ' + s.desc) + '">'
      + pvHtml(s) + '<span class="usk-t"><b>' + esc(s.name) + '</b><i class="usk-by">' + esc(s.author) + '</i></span><small>' + esc(s.desc) + '</small>'
      + (on ? '<em class="usk-on">✓ 사용 중</em>' : sel ? '<em class="usk-sv">👁 미리보는 중</em>' : '') + (b === s.id && !on ? '<em class="usk-bad">⚠ 지난번에 못 불러왔어요</em>' : '')
      + (!has(s, theme()) ? '<em class="usk-mn">' + (theme() === 'light' ? '화이트 테마에선 기본 모양' : '다크 테마 전용') + '</em>' : '') + '</button>';
  }
  function empty(author, n) { return '<div class="usk-card usk-empty" aria-hidden="true"><span class="usk-pv"></span><span class="usk-t"><b>' + esc(author) + ' 스킨 ' + n + '</b></span><small>준비 중인 자리</small></div>'; }
  // 큰 미리보기: 스킨 색 · 모서리로 그린 작은 야고비 (홈 / 경기 중 / 팝업). 상태는 색 + 아이콘 + 글자.
  function big(s, t, vw) {
    var q = pal(s, t), p = q.p, a = q.acc, r = rad(s, 8), rs = rad(s, 5), k = club();
    var st = '--b:' + p[0] + ';--p:' + p[1] + ';--s:' + p[2] + ';--l:' + p[3] + ';--i:' + p[4] + ';--m:' + p[5] + ';--a:' + a + ';--r:' + r + 'px;--rs:' + rs + 'px';
    var side = '<div class="ub-side">' + ['홈', '매치센터', '선수단', '이적시장', '기록실'].map(function (x, i) { return '<span' + ((vw === 'live' ? i === 1 : i === 0) ? ' class="on"' : '') + '>' + x + '</span>'; }).join('') + '</div>';
    var top = '<div class="ub-top"><b>' + esc(k.me) + '</b><span class="ub-pill">● FM 연결됨</span></div>';
    var home = '<div class="ub-main"><div class="ub-card ub-hero"><small>다음 경기 · 홈</small><b>vs ' + esc(k.opp) + '</b><span class="ub-btn">경기 전 한 장 보기 ›</span></div>'
      + '<div class="ub-row"><div class="ub-card ub-kpi"><small>순위</small><b>2위</b></div><div class="ub-card ub-kpi"><small>승점</small><b>20</b></div><div class="ub-card ub-kpi"><small>무패</small><b>10경기</b></div></div>'
      + '<div class="ub-card ub-tab"><small>리그 순위</small>' + [['1', '1위 팀', '21'], ['2', esc(k.me), '20'], ['3', '3위 팀', '18']].map(function (x, i) { return '<div class="ub-tr' + (i === 1 ? ' me' : '') + '"><span>' + x[0] + '</span><span>' + x[1] + '</span><span>' + x[2] + '</span></div>'; }).join('') + '</div></div>';
    var live = '<div class="ub-main"><div class="ub-card ub-sb"><span class="ub-tm">' + esc(k.me) + '</span><b class="ub-sc">2 – 1</b><span class="ub-tm">' + esc(k.opp) + '</span><span class="ub-time">● 64\' 후반</span></div>'
      + '<div class="ub-card ub-alert"><span class="ub-ic">🔁</span><span><b>교체 알림</b> · 체력 낮은 선수 1명</span><span class="ub-btn sm">보기</span></div>'
      + '<div class="ub-card ub-bars"><div><span>57%</span><small>점유율</small><span>43%</span></div><i><u style="width:57%"></u></i><div><span>11</span><small>슈팅</small><span>6</span></div><i><u style="width:65%"></u></i></div></div>';
    var pop = '<div class="ub-main ub-dim">' + home.replace('class="ub-main"', 'class="ub-ghost"') + '<div class="ub-pop"><div class="ub-ph"><b>경기 전 점검</b><span class="ub-x">✕</span></div>'
      + '<div class="ub-st ok"><span>✅</span>선발 11명 · 준비 끝</div><div class="ub-st warn"><span>⚠️</span>체력 낮은 선수 2명</div><div class="ub-st bad"><span>⛔</span>출전 정지 1명</div>'
      + '<div class="ub-pb"><span class="ub-btn ghost">닫기 (Esc)</span><span class="ub-btn">경기 전 한 장 보기</span></div></div></div>';
    return '<div class="usk-big' + (q.off ? ' off' : '') + '" style="' + st + '" aria-hidden="true">' + top + '<div class="ub-body">' + side + (vw === 'live' ? live : vw === 'pop' ? pop : home) + '</div>'
      + (q.off ? '<div class="ub-off">이 스킨은 ' + (t === 'light' ? '화이트' : '이') + ' 테마가 없어서 기본 모양으로 보여요</div>' : '') + '</div>';
  }
  function seg(list, v, attr, label) {
    return '<div class="usk-seg" role="group" aria-label="' + label + '">' + list.map(function (x) { return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (x[0] === v ? 'true' : 'false') + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function paint(host) {
    if (!host) return;
    var c = cur(), b = bad(); if (!UI.sel) UI.sel = c; if (!UI.prev) UI.prev = prevGet(); if (!UI.th) UI.th = theme();
    var h = '';
    all().forEach(function (s) { h += card(s, c, b); });
    SLOTS.forEach(function (sl) { var n = SKINS.filter(function (s) { return s.author === sl[0]; }).length; for (var i = n; i < sl[1]; i++) h += empty(sl[0], i + 1); });
    var s = byId(UI.sel), same = s.id === c;
    host.innerHTML = '<div class="usk-wrap"><div class="usk-grid">' + h + '</div>'
      + '<div class="usk-prev"><div class="usk-ph"><b>' + esc(s.name) + '</b><span class="usk-by">' + esc(s.author) + '</span>' + seg(VW, UI.vw, 'data-uskvw', '미리볼 화면') + seg(TH, UI.th, 'data-uskth', '미리볼 테마') + '</div>'
      + big(s, UI.th, UI.vw)
      + '<div class="usk-act">' + (same ? '<span class="usk-now">✓ 지금 쓰는 스킨이에요</span>' : '<button type="button" class="primary sm" data-uskapply="' + esc(s.id) + '">적용</button><span class="usk-now">적용하기 전까진 지금 스킨(' + esc(byId(c).name) + ') 그대로예요</span>')
      + (c !== 'default' ? '<button type="button" class="ghost sm" data-uskapply="default">↺ 기본 스킨으로</button>' : '')
      + (UI.prev && UI.prev !== c ? '<button type="button" class="ghost sm" data-uskapply="' + esc(UI.prev) + '">↶ 바로 전 (' + esc(byId(UI.prev).name) + ')</button>' : '') + '</div></div></div>'
      + '<div class="usk-msg" role="status">' + (host._msg || '카드를 누르면 미리보기만 바뀌어요 · [적용]을 눌러야 저장돼요 · 스킨 파일이 고장 나면 저절로 기본으로 돌아가요') + '</div>';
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
      '.ub-btn{margin-left:auto;padding:3px 8px;border-radius:var(--rs);background:var(--a);color:var(--b);font-weight:800;font-size:10.5px;white-space:nowrap}.ub-btn.ghost{background:transparent;color:var(--i);border:1px solid var(--l)}.ub-btn.sm{padding:2px 7px}',
      '.ub-row{display:flex;gap:6px}.ub-kpi{flex:1}.ub-kpi b{font-size:15px;font-variant-numeric:tabular-nums}',
      '.ub-tab{display:flex;flex-direction:column;gap:1px}.ub-tr{display:grid;grid-template-columns:16px 1fr 24px;gap:6px;padding:2px 4px;border-radius:var(--rs)}.ub-tr.me{background:var(--s);font-weight:800;box-shadow:inset 2px 0 0 var(--a)}',
      '.ub-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;text-align:center;padding:10px 8px}.ub-sc{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:.02em}',
      '.ub-tm{font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ub-time{grid-column:1/-1;justify-self:center;padding:1px 8px;border-radius:99px;background:var(--s);color:var(--a);font-weight:800}',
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
    prevSet(was); UI.sel = id; host._msg = id === 'default' ? '' : '바꾸는 중…'; paint(host);
    try { Y.uiSkin(id); } catch (e) { }
    if (id === 'default') { host._msg = '✓ 기본 스킨으로 돌아왔어요'; paint(host); }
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
      var d = e.detail || {}; host._msg = d.fail ? '⚠ "' + d.fail + '" 스킨을 불러오지 못해 기본으로 돌아왔어요' : d.id ? '✓ 적용했어요 · 모든 화면과 팝업에 같이 입혀지고, 다시 켜도 그대로예요' : host._msg;
      if (d.fail) UI.sel = 'default';
      var f = document.activeElement && host.contains(document.activeElement) ? document.activeElement.outerHTML.match(/data-(uisk|uskvw|uskth|uskapply)="([^"]*)"/) : null;
      paint(host); if (f) focusBack(host, '[data-' + f[1] + '="' + f[2] + '"]');
    };
    window.addEventListener('yagobi:uiskin', on);
  }
  Y.mods = Y.mods || {}; Y.mods.uiskin = { pick: pick, list: function () { return SKINS.slice(); } };
})();
