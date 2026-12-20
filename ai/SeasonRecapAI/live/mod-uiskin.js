/* 설정 테마 · SKINS는 tools/skins.py, 오늘 그림은 tools/theme-thumbs.cjs에서 생성. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var DEF = { id: 'default', name: '기존 야고비', author: '야고비', desc: '예전 기본 모습', modes: ['black', 'dark', 'light'], r: 1,
    pv: { dark: ['#0d0f12', '#13161b', '#191d23', '#242a32', '#eef1f4', '#a3abb5', ''], black: ['#000000', '#0b0b0d', '#141417', '#26262c', '#eef1f4', '#a6a6b0', ''], light: ['#eef1f6', '#ffffff', '#f2f5fa', '#d5dce8', '#111827', '#465163', ''] } };
  /*SKINS:BEGIN*/var SKINS = [{"id":"ink-seven","name":"먹빛","author":"GPT","ver":"1.0.0","desc":"새 야고비 · 먹으로 그린 산과 금빛 활자, 붉은 낙관","modes":["black","dark","light"],"pv":{"dark":["#131414","#20211f","#2b2c29","#49483f","#fcf7e9","#d0ccbf","#efc477"],"black":["#030404","#101111","#1b1b1a","#3b3b36","#fffbef","#d6d2ca","#ffd481"],"light":["#ebe5d7","#fffaf0","#f3eede","#c1b59d","#211f1a","#504b42","#784807"]},"r":1,"font":""},{"id":"claude-claret","name":"먹빛 · 클라렛","author":"Claude","ver":"1.0.0","desc":"먹빛 배치 그대로 · 남색 바탕, 방마다 맨 위 한 장만 클라렛","modes":["black","dark","light"],"pv":{"dark":["#0b0d16","#131624","#1a1e30","#262c44","#f2f4fa","#b9bfd6","#f5b52e"],"black":["#05060c","#0e1020","#151829","#22273d","#f0f2f8","#b6bcd3","#f5b52e"],"light":["#e9eaf1","#f8f8fc","#eeeff6","#cfd2e0","#141624","#383c50","#8a5a00"]},"r":1.25,"font":""},{"id":"claude-classic","name":"먹빛 클래식","author":"Claude","ver":"1.1.0","desc":"FM 스킨처럼 어두운 판 · 얇은 선 · 촘촘한 표, 읽기 편한 기본기","modes":["black","dark","light"],"pv":{"dark":["#121212","#1c1c1c","#242424","#2e2e2e","#ededed","#b4b4b4","#f2b134"],"black":["#080808","#141414","#1c1c1c","#282828","#ececec","#b0b0b0","#f2b134"],"light":["#e4e4e0","#f6f6f3","#ebebe7","#cbcbc6","#171716","#3c3c39","#9a6400"]},"r":0.3,"font":""},{"id":"claude-glass","name":"유리","author":"Claude","ver":"1.0.0","desc":"색 번짐 위에 뜬 반투명 유리판 · 파랑→하늘 알약 단추","modes":["black","dark","light"],"pv":{"dark":["#0c1226","#18213f","#1f2a4d","#34416b","#f5f7ff","#c3cbe6","#59b8ff"],"black":["#060914","#111833","#18203f","#2b365c","#f5f7ff","#bdc6e2","#59b8ff"],"light":["#e6ecfb","#ffffff","#f2f5fd","#c8d2ee","#101830","#3a4668","#1f6fd6"]},"r":1.9,"font":""},{"id":"claude-pitch","name":"작전판","author":"Claude","ver":"1.2.0","desc":"감독 브리핑과 자석 보드, 구역별 전술 피치","modes":["black","dark","light"],"pv":{"dark":["#0a130f","#12201a","#192a22","#2d4437","#f0f7f2","#b6ccbf","#c3ef5c"],"black":["#050b08","#0e1812","#15231b","#283c30","#eef6f1","#b1c7ba","#c3ef5c"],"light":["#e9f1eb","#ffffff","#f3f8f4","#c2d3c7","#0e1c15","#3a4d42","#2e7a22"]},"r":0.25,"font":""},{"id":"claude-trophy","name":"진열장","author":"Claude","ver":"1.0.0","desc":"나무 진열장 · 금빛 단추 · 트로피 방 같은 묵직한 화면","modes":["black","dark","light"],"pv":{"dark":["#24130b","#3a1f10","#452614","#6e3f20","#fff4e2","#dcc6a6","#f2b33d"],"black":["#120905","#24130a","#2e180c","#55301a","#fff4e2","#d8c2a2","#f2b33d"],"light":["#efe3c8","#fbf4e2","#f4e9cf","#c9ad7c","#2a1a0b","#5a4226","#9a5d0c"]},"r":1.1,"font":""},{"id":"gemini-atelier","name":"분석실 · 인디고","author":"Gemini","ver":"2.0.0","desc":"분석실 · 3단 정보 판, 차분한 인디고","modes":["black","dark","light"],"pv":{"dark":["#0c0d14","#161926","#1f2334","#2f3550","#f3f4fa","#bcc3df","#818cf8"],"black":["#06070b","#10121c","#181b2a","#272d44","#f4f5fb","#b6bdd9","#818cf8"],"light":["#f2f4fa","#ffffff","#f6f7fc","#cdd3e8","#131626","#343b57","#4f46e5"]},"r":1.5,"font":""},{"id":"gemini-broadcast","name":"분석실 · 에메랄드","author":"Gemini","ver":"2.0.0","desc":"분석실 · 3단 정보 판, 중계 화면 같은 에메랄드","modes":["black","dark","light"],"pv":{"dark":["#090c12","#131924","#1b2332","#2c374b","#f1f5f9","#b6c1d2","#10b981"],"black":["#040609","#0e121a","#161c28","#273144","#f3f6fa","#b1bdd0","#10b981"],"light":["#eef2f7","#ffffff","#f3f6fb","#cbd5e1","#0f172a","#334155","#047857"]},"r":1.1,"font":""},{"id":"gemini-dugout","name":"분석실 · 라임","author":"Gemini","ver":"2.0.0","desc":"분석실 · 3단 정보 판, 벤치 모니터 같은 라임","modes":["black","dark","light"],"pv":{"dark":["#0c0f0c","#171c17","#202720","#313b31","#f2f6f2","#bdc8bd","#a3e635"],"black":["#050705","#111511","#191f19","#293229","#f3f7f3","#b6c1b6","#a3e635"],"light":["#eef2ee","#ffffff","#f3f6f3","#c6d2c6","#111811","#303e30","#4d7c0f"]},"r":0.65,"font":""},{"id":"gemini-hud","name":"분석실 · 하늘","author":"Gemini","ver":"2.0.0","desc":"분석실 · 3단 정보 판, 심해 네이비 + 하늘색 계기판","modes":["black","dark","light"],"pv":{"dark":["#070e18","#101c2e","#17263e","#273d60","#eef5ff","#b7c8e3","#38bdf8"],"black":["#03070d","#0c1422","#131f33","#223654","#f0f6ff","#b1c3df","#38bdf8"],"light":["#eaf1f8","#ffffff","#f0f6fb","#bfd1e5","#0b1626","#2b3f5c","#0284c7"]},"r":0.75,"font":""},{"id":"gemini-matchbook","name":"연감","author":"Gemini","ver":"2.0.0","desc":"에디토리얼 클럽 연감 · 종이 질감과 세리프 헤드라인","modes":["black","dark","light"],"pv":{"dark":["#121210","#1f201c","#282924","#3d3f37","#f5f2ea","#c7c9bd","#e0b973"],"black":["#080807","#161714","#1f201c","#34362e","#f6f3eb","#c1c3b7","#e0b973"],"light":["#f3efe5","#fffdf8","#f6f2e8","#c8c0ae","#191713","#3d392f","#0f5c44"]},"r":0.35,"font":""},{"id":"gpt-floodlight","name":"전광판","author":"GPT","ver":"1.3.0","desc":"경기장 전광판 · 다음 경기가 맨 위, 꺾쇠 판과 얇은 숫자","modes":["black","dark","light"],"pv":{"dark":["#131414","#222323","#2d2e2e","#535555","#f9f9f3","#cdcfca","#ff9a57"],"black":["#090a0a","#191a1a","#242525","#494b4a","#f8f9f4","#c6c9c2","#ff9a57"],"light":["#f2f1ed","#fffefa","#faf9f5","#bbb9b2","#20201c","#494640","#b4531a"]},"r":0.2,"font":""},{"id":"pixel-town","name":"픽셀 타운","author":"GPT","ver":"7.0.0","desc":"우리 팀과 함께 자라는 축구 도시","modes":["black","dark","light"],"pv":{"dark":["#171025","#281b3a","#382650","#684d77","#fff6e4","#d7c5da","#ffe177"],"black":["#0d0914","#1d142b","#322543","#583e65","#fff6e4","#d7c5da","#ffe177"],"light":["#e8dac8","#fff7df","#f8eacc","#b89a7d","#301d39","#533a55","#8b293b"]},"r":0.1,"font":""},{"id":"season-pass","name":"시즌 패스","author":"GPT","ver":"1.0.0","desc":"한 장씩 잇는 시즌 입장권 · 둥근 홈과 절취선, 선명한 잉크 스탬프","modes":["black","dark","light"],"pv":{"dark":["#0d1d1e","#1c3433","#25403d","#50706a","#fff5df","#c3d6ca","#ffb183"],"black":["#000000","#101615","#1a2421","#415a52","#fff7e7","#c9dbcf","#ffbd89"],"light":["#e0e8e3","#fffdf7","#edf3ed","#a1b5aa","#142f30","#394f4b","#96391f"]},"r":1,"font":""},{"id":"split-time","name":"스플릿 타임","author":"GPT","ver":"1.0.0","desc":"사선으로 가른 중계석 · 구단색 띠와 라임색 구역 번호","modes":["black","dark","light"],"pv":{"dark":["#0b1024","#182344","#22305a","#465b8b","#f6f9ff","#c4d3f5",""],"black":["#000000","#0c1120","#161e32","#3b4e73","#f8fbff","#c1d0ed",""],"light":["#e4ebfa","#ffffff","#eff3ff","#adbfdf","#0c193d","#33466e",""]},"r":0,"font":""},{"id":"sport-press","name":"스포츠 신문","author":"GPT","ver":"7.1.0","desc":"크림색 지면에 큰 활자와 버건디색으로 전하는 구단 소식","modes":["black","dark","light"],"pv":{"dark":["#181211","#2b1e1e","#352a25","#584337","#fff9e9","#e3d1bf","#ffc3a2"],"black":["#181211","#2b1e1e","#352a25","#584337","#fff9e9","#e3d1bf","#ffc3a2"],"light":["#f6f0df","#fff9e9","#fbf4e5","#b8a88e","#241c1a","#65534a","#842337"]},"r":1,"font":""},{"id":"team-rank","name":"팀 내 백분위","author":"GPT","ver":"7.1.0","desc":"선수단 순위와 비교 막대를 밝은 통계표로 읽어요.","modes":["black","dark","light"],"pv":{"dark":["#0a1625","#17283e","#203650","#405975","#f5f5ee","#ccdae6","#fcaf94"],"black":["#0a1625","#17283e","#203650","#405975","#f5f5ee","#ccdae6","#fcaf94"],"light":["#f4f2ea","#fffef9","#f7f7f2","#c2c9cd","#102946","#485f75","#a02c31"]},"r":1,"font":""}];/*SKINS:END*/
  var FAM = [['claude-classic', '먹빛 클래식', [['claude-classic', '금색', '#f2b134'], ['claude-claret', '클라렛', '#a3263f']], 'FM처럼 어두운 판 · 얇은 선 · 촘촘한 표'],
    ['gemini-hud', '분석실', [['gemini-hud', '하늘', '#38bdf8'], ['gemini-broadcast', '에메랄드', '#10b981'], ['gemini-dugout', '라임', '#a3e635'], ['gemini-atelier', '인디고', '#818cf8']], '중계 분석 화면처럼 3단 정보 판 · 색 4가지']];
  function famOf(id) { return FAM.filter(function (f) { return f[2].some(function (t) { return t[0] === id; }); })[0] || null; }
  var TH = [['dark', '다크'], ['black', '블랙'], ['light', '화이트']], VW = [['home', '홈'], ['live', '경기 중'], ['pop', '팝업']];
  var UI = { sel: null, th: null, vw: 'home', prev: null };
  // usk-prev-v1 (PC 12-09: '↶ 바로 전' was gone after F5 / 다시 켜기): the previous skin is kept in localStorage, not only in memory
  function prevKey() { return document.body.classList.contains('yg5') ? 'yagobi.yg5.prev' : 'yagobi.uiskin.prev'; }
  function prevGet() { try { var v = localStorage.getItem(prevKey()) || localStorage.getItem('yagobi.uiskin.prev') || ''; return v && byId(v).id === v ? v : null; } catch (e) { return null; } }
  function prevSet(v) { UI.prev = v; try { localStorage.setItem(prevKey(), v); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var HOME = 'claude-classic';   // sk-def-v1: 먹빛 = the default skin (nothing chosen → 먹빛)
  // Layout presets. SKINS between the generator markers remains untouched.
  var S7='yagobi-seven', L6='yg6-legacy';
  function layouts() {
    var ink=SKINS.find(function(s){return s.id===HOME;});
    if(!ink || !Y.mods.rooms?.bridge?.choose7 || Y.state?.data?.archive)return [];
    return [
      {id:S7,name:'새 야고비',author:'7.1',desc:'여섯 방 · 짙은 남색과 청록 데이터 데스크',modes:DEF.modes,r:1,
       pv:{dark:['#0c192a','#12243a','#1a3148','#31506a','#f1f6ff','#bacdda','#f5b849'],black:['#000000','#10151c','#18232e','#384957','#ffffff','#c6d3e2','#f5b849'],light:['#e9eff3','#ffffff','#f1f5f7','#c7d4df','#12243a','#40576b','#177267']}},
      Object.assign({},ink,{id:L6,name:'먹빛 · 구버전',author:'야고비 6',desc:'먹빛 클래식과 예전 6방 메뉴를 함께 적용해요.'})
    ];
  }
  function all() { var h = SKINS.filter(function (s) { return s.id === HOME; }); return layouts().concat(h,[DEF], SKINS.filter(function (s) { return s.id !== HOME; })); }
  function listed(c) { return all().filter(function (s) { var f = famOf(s.id); return s.id === 'default' ? c === 'default' || UI.sel === 'default' : !f || f[0] === s.id; }).sort(function (x, y) { var r = function (s) { return s.id === 'ink-seven' ? -1 : s.id === HOME ? 0 : famOf(s.id) ? 1 : 2; }; return r(x) - r(y); }); }   // 먹빛 → 분석실 → 나머지   // th-tidy-v1: 기존 야고비 = 비상용 (쓰는 중일 때만 보임)
  function byId(id) { return all().filter(function (s) { return s.id === id; })[0] || DEF; }
  // sk-def-v1b (Fable): nothing chosen + 먹빛 failed to load → the screen shows the old look, so the picker says so too
  function cur() { try {
    var kind=Y.mods.rooms?.bridge?.theme7?.();
    if(layouts().length && kind===S7)return S7;
    if(layouts().length && kind==='legacy' && localStorage.getItem('yagobi.v6')!=='0' && (localStorage.getItem('yagobi.uiskin')||HOME)===HOME)return L6;
    var v = localStorage.getItem('yagobi.uiskin') || ''; if (!v) { var a = ''; try { a = Y.uiSkin(); } catch (e) { a = HOME; } return a === HOME ? HOME : 'default'; } return v === 'default' || SKINS.some(function (s) { return s.id === v; }) ? v : 'default'; } catch (e) { return 'default'; } }
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'black' ? t : 'dark'; }
  function bad() { try { var b = (localStorage.getItem('yagobi.uiskin.bad') || '').split('|'); return b[0] && Date.now() - (+b[2] || 0) < 7 * 864e5 ? b[0] : ''; } catch (e) { return ''; } }
  function accNow() { return (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#f2ad3d'; }
  function has(s, t) { return s.id === 'default' || s.modes.indexOf(t) >= 0 || (t === 'black' && s.modes.indexOf('dark') >= 0); }
  function daytime7(id){return id==='team-rank'||id==='sport-press'}
  function pal(s, t) { if(daytime7(s.id))t='light';var p = s.pv[t] || (t === 'black' && s.pv.dark) || null, off = !p; if (!p) { s = DEF; p = DEF.pv[t]; } return { p: p, off: off, acc: p[6] || accNow() }; }
  function rad(s, base) { return Math.max(0, Math.min(base * 2.2, Math.round(base * (s.r == null ? 1 : s.r)))); }
  function club() { try { var d = Y.state.data; return { me: d.club || '우리 팀', opp: (d.next && d.next[0] && d.next[0].opp) || '상대 팀' }; } catch (e) { return { me: '우리 팀', opp: '상대 팀' }; } }
  const tags = {
    'ink-seven':'먹빛 산수|금빛 활자|붉은 낙관', 'yagobi-seven':'구단색 띠|비교 그래프|상단 메뉴',
    'yg6-legacy':'왼쪽 메뉴|먹빛 배경|예전 6방', 'pixel-town':'축구 도시|픽셀 그림|성장 단계',
    'sport-press':'크림 지면|신문 제호|세리프', 'team-rank':'밝은 통계표|백분위|비교 막대',
    'season-pass':'시즌 입장권|절취선|스탬프', 'split-time':'사선 구획|라임 번호|구단색 띠',
    'claude-classic':'얇은 선|금색 강조|촘촘한 표', 'claude-claret':'남색 바탕|클라렛 강조|촘촘한 표',
    'gemini-hud':'3단 분석|하늘색|계기판', 'gemini-broadcast':'3단 분석|에메랄드|중계 화면',
    'gemini-dugout':'3단 분석|라임|벤치 모니터', 'gemini-atelier':'3단 분석|인디고|둥근 모서리',
    'claude-glass':'반투명 패널|파란 그라데이션|둥근 단추', 'claude-pitch':'전술 피치|자석 보드|잔디색',
    'claude-trophy':'나무 진열장|황금색|짙은 갈색', 'gemini-matchbook':'종이 질감|세리프|연감',
    'gpt-floodlight':'전광판|꺾쇠 구획|가는 숫자', default:'기본 패널|간결한 표'
  };
  function pvHtml(s) {
    return '<img class="usk-shot" width="320" height="180" loading="lazy" decoding="async" alt="'+esc(s.name)+' 오늘 화면" data-thumb="theme-'+esc(s.id)+'.webp">';
  }
  function loadShots(host) {
    host._shots?.disconnect();
    const show = img => {img.src = '/' + img.dataset.thumb;};
    if (window.IntersectionObserver) host._shots = new IntersectionObserver(entries => {
      for (const x of entries) if (x.isIntersecting && host.contains(x.target)) {
        show(x.target); host._shots?.unobserve(x.target);
      }
    });
    host.querySelectorAll('[data-thumb]').forEach(img => host._shots ? host._shots.observe(img) : show(img));
  }
  function card(s, c, b) {
    var f = famOf(s.id);
    if (f) {   // 카드 = 지금 미리보는 색 › 쓰는 색 › 첫 색
      var ids = f[2].map(function (t) { return t[0]; }), rep = ids.indexOf(UI.sel) >= 0 ? UI.sel : ids.indexOf(c) >= 0 ? c : ids[0], k = byId(rep);
      s = { id: k.id, name: f[1], author: k.author, desc: f[3], modes: k.modes, pv: k.pv, r: k.r };
      return '<div class="usk-fam">' + card1(s, c, b, ids.indexOf(c) >= 0, ids.indexOf(UI.sel) >= 0) + '<div class="usk-dots" role="group" aria-label="' + esc(f[1]) + ' 색">'
        + f[2].map(function (t) { var o = UI.sel === t[0]; return '<button type="button" class="usk-dot' + (o ? ' on' : '') + (c === t[0] ? ' use' : '') + '" data-uisk="' + t[0] + '" aria-pressed="' + o + '" aria-label="' + esc(f[1] + ' · ' + t[1]) + '" title="' + esc(f[1] + ' · ' + t[1] + (c === t[0] ? ' (사용 중)' : '')) + '"><i style="background:' + t[2] + '"></i></button>'; }).join('')
        + '<span class="usk-tn">' + esc(f[2][ids.indexOf(rep)][1]) + '</span></div></div>';   // th-tidy FIX-3 (Fable): 동그라미만 한 줄 + 고른 색 이름 (설정 좁은 칸 4열에서도 한 줄)
    }
    return card1(s, c, b, c === s.id, UI.sel === s.id);
  }
  function card1(s, c, b, on, sel) {
    return '<button type="button" class="usk-card' + (on ? ' on' : '') + (sel ? ' sel' : '') + '" data-uisk="' + esc(s.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(s.name + ' · ' + s.desc) + '">'
      + pvHtml(s) + '<span class="usk-t"><b>' + esc(s.name) + (s.id===HOME ? ' · 새 메뉴' : '') + '</b><i class="usk-by">' + esc(s.author) + '</i></span><span class="usk-tags" aria-label="다른 점">' + (tags[s.id]||s.desc).split('|').map(t=>'<span>'+esc(t)+'</span>').join('') + '</span>'
      + (on ? '<em class="usk-on">✓ 사용 중</em>' : sel ? '<em class="usk-sv">👁 미리보는 중</em>' : '') + (b === s.id && !on ? '<em class="usk-bad">⚠ 지난번에 못 불러왔어요</em>' : '')
      + (!has(s, theme()) ? '<em class="usk-mn">' + (theme() === 'light' ? '화이트에선 기본 모양' : '다크 전용') + '</em>' : '') + '</button>';
  }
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
    if(vw==='home')return '<div class="usk-big usk-real">'+pvHtml(s)+'</div>';
    var q = pal(s, t), p = q.p, a = q.acc, r = rad(s, 8), rs = rad(s, 5), k = club();
    var st = '--b:' + p[0] + ';--p:' + p[1] + ';--s:' + p[2] + ';--l:' + p[3] + ';--i:' + p[4] + ';--m:' + p[5] + ';--a:' + a + ';--r:' + r + 'px;--rs:' + rs + 'px';
    st += ';--ub-btn-ink:' + previewInk(p[0], a) + ';--ub-time-ink:' + previewInk(a, p[2], p[4]);
    var side = '<div class="ub-side">' + (s.id===L6||!layouts().length?['홈','매치센터','선수단','이적시장','기록실','클럽하우스']:(Y.mods.yg5 ? Object.values(Y.mods.yg5.rooms) : ['오늘','경기','팀','시즌 데이터','결산·커리어','라운지'])).map(function (x, i) { return '<span' + ((vw === 'live' ? i === 1 : i === 0) ? ' class="on"' : '') + '>' + x + '</span>'; }).join('') + '</div>';
    var top = '<div class="ub-top"><b>' + esc(k.me) + '</b><span class="ub-pill">미리보기 · 예시 기록</span></div>';
    var home = '<div class="ub-main"><div class="ub-card ub-hero"><small>다음 경기 · 홈</small><b>vs ' + esc(k.opp) + '</b><span class="ub-btn">경기 전 한 장 보기 ›</span></div>'
      + '<div class="ub-row"><div class="ub-card ub-kpi"><small>순위</small><b>2위</b></div><div class="ub-card ub-kpi"><small>승점</small><b>20</b></div><div class="ub-card ub-kpi"><small>무패</small><b>10경기</b></div></div>'
      + '<div class="ub-card ub-tab"><small>리그 순위</small>' + [['1', '1위 팀', '21'], ['2', esc(k.me), '20'], ['3', '3위 팀', '18']].map(function (x, i) { return '<div class="ub-tr' + (i === 1 ? ' me' : '') + '"><span>' + x[0] + '</span><span>' + x[1] + '</span><span>' + x[2] + '</span></div>'; }).join('') + '</div></div>';
    var live = '<div class="ub-main"><div class="ub-card ub-sb"><span class="ub-tm">' + esc(k.me) + '</span><b class="ub-sc">2 – 1</b><span class="ub-tm">' + esc(k.opp) + '</span><span class="ub-time">● 64\' 후반</span></div>'
      + '<div class="ub-card ub-alert"><span class="ub-ic">🔁</span><span><b>교체 알림</b> · 체력 낮은 선수 1명</span><span class="ub-btn sm">보기</span></div>'
      + '<div class="ub-card ub-bars"><div><span>57%</span><small>점유율</small><span>43%</span></div><i><u style="width:57%"></u></i><div><span>11</span><small>슈팅</small><span>6</span></div><i><u style="width:65%"></u></i></div></div>';
    var pop = '<div class="ub-main ub-dim">' + home.replace('class="ub-main"', 'class="ub-ghost"') + '<div class="ub-pop"><div class="ub-ph"><b>경기 전 점검</b><span class="ub-x">✕</span></div>'
      + '<div class="ub-st ok"><span>✅</span>선발 11명 · 준비 끝</div><div class="ub-st warn"><span>⚠️</span>체력 낮은 선수 2명</div><div class="ub-st bad"><span>⛔</span>출전 정지 1명</div>'
      + '<div class="ub-pb"><span class="ub-btn ghost">닫기 (Esc)</span><span class="ub-btn">경기 전 한 장 보기</span></div></div></div>';
    return '<div class="usk-big' + (q.off ? ' off' : '') + '" data-ub-design="' + esc(s.id) + '" style="' + st + '" aria-hidden="true">' + top + '<div class="ub-body">' + side + (vw === 'live' ? live : vw === 'pop' ? pop : home) + '</div>'
      + (q.off ? '<div class="ub-off">이 테마는 ' + (t === 'light' ? '화이트' : '이') + ' 밝기가 없어서 기본 모양으로 보여요</div>' : '') + '</div>';
  }
  function seg(list, v, attr, label) {
    return '<div class="usk-seg" role="group" aria-label="' + label + '">' + list.map(function (x) { return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (x[0] === v ? 'true' : 'false') + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function paint(host) {
    if (!host) return;
    var c = cur(), b = bad(); if (!UI.sel) UI.sel = c; UI.prev = prevGet(); if (!UI.th) UI.th = theme();
    var h = '';
    // th-main-v1 (jacob 12-17 16:58 KST "우리는 두개를 메인으로 … 픽셀이랑 먹빛"): 먹빛 + 픽셀 타운 = big main cards on top, the rest below as 다른 테마
    // th-new70-v1 (jacob 12-20 14:28 KST "7.0에 새롭게 생긴애들은 위로 따로 뺴자"): 7.0 new themes get their own row under 메인 테마
    var mh = '', nw = '';
    listed(c).forEach(function (s) { var m = daytime7(s.id) || s.id === S7 || s.id === L6 || s.id === 'ink-seven' || s.id === 'pixel-town'; if (m) mh += '<div class="usk-mc' + (s.id === 'pixel-town' ? ' pt' : '') + '">' + card(s, c, b) + '</div>'; else if (s.id === 'split-time' || s.id === 'season-pass') nw += card(s, c, b); else h += card(s, c, b); });
    h = (mh ? '<div class="usk-mh">메인 테마</div><div class="usk-main">' + mh + '</div>' : '') + (nw ? '<div class="usk-mh sub">7.0 새 테마</div>' + nw : '') + (mh || nw ? '<div class="usk-mh sub">다른 테마</div>' : '') + h;
    var s = byId(UI.sel);
    host.innerHTML = '<div class="usk-hint"><b>카드를 누르면 바로 적용돼요</b> · 브래드포드 시티의 오늘 화면</div><div class="usk-wrap"><div class="usk-grid">' + h + '</div>'
      + '<div class="usk-prev"><div class="usk-ph"><b>' + esc(s.name) + '</b><span class="usk-by">' + esc(s.author) + '</span>' + seg(VW, UI.vw, 'data-uskvw', '미리볼 화면') + (UI.vw==='home'?'':daytime7(s.id)?'<small>밝은 지면 고정</small>':seg(TH, UI.th, 'data-uskth', '미리볼 밝기')) + '</div>'
      + big(s, UI.th, UI.vw)
      + '<div class="usk-act"><span class="usk-now">현재 테마 · ' + esc(byId(c).name) + '</span>'
      + (c !== HOME ? '<button type="button" class="ghost sm" data-uskapply="' + HOME + '">↺ 먹빛 클래식 · 새 메뉴로</button>' : '')
      + (UI.prev && UI.prev !== c ? '<button type="button" class="ghost sm" data-uskapply="' + esc(UI.prev) + '">↶ 바로 전 (' + esc(byId(UI.prev).name) + ')</button>' : '') + '</div></div></div>'
      + '<div class="usk-msg" role="status">' + esc(host._msg) + '</div>';
    loadShots(host);
  }
  function css() {
    if (document.getElementById('uskCss')) return;
    var st = document.createElement('style'); st.id = 'uskCss';
    st.textContent = [
      '.st-uisk{flex-wrap:wrap}.st-uisk .uisk-pick{flex:1 1 100%;min-width:0}',
      '.usk-wrap{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,420px);gap:12px;align-items:start;margin-top:6px}',
      '@media (max-width:1100px){.usk-wrap{grid-template-columns:minmax(0,1fr)}}',
      '.usk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:8px}',
      '.usk-grid .usk-mh{padding:0!important}.usk-card.on:not(.sel){border-style:dashed}.usk-mc.pt>.usk-card.on:not(.sel){border-color:#e7ab67;box-shadow:none}.usk-mh{grid-column:1/-1;font-size:12px;font-weight:800;letter-spacing:.04em;color:var(--muted);margin:2px 0 -2px}.usk-mh.sub{margin-top:6px}',
      '.usk-main{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.usk-mc{min-width:0}.usk-mc>.usk-card,.usk-mc>.usk-fam>.usk-card{padding:9px 9px 10px;border-width:2px}',
      '.usk-mc>.usk-card,.usk-mc>.usk-fam{width:100%}.usk-main .usk-mc .usk-pv,.st-card .usk-main .usk-mc .usk-pv{height:clamp(64px,7vw,104px)}.usk-mc .usk-t b{font-size:15px}.usk-mc .usk-card small{font-size:12.5px}',
      '.usk-mc.pt>.usk-card{border-color:#e7ab67;background:linear-gradient(180deg,#3a2448,#241732);color:#fff1cd}.usk-mc.pt>.usk-card small,.usk-mc.pt .usk-by{color:#e9d6b4}.usk-mc.pt>.usk-card.sel{border-color:#ffdc87;box-shadow:0 0 0 2px #ffdc8766,inset 0 0 0 1px #ffdc87}',
      '.usk-grid{align-items:start}.usk-fam{display:flex;flex-direction:column;gap:4px;min-width:0}.usk-dots{display:flex;flex-wrap:wrap;align-items:center;gap:2px;min-width:0}.usk-dot{display:inline-grid;place-items:center;width:20px;height:20px;padding:0;border:2px solid transparent;border-radius:50%;background:none;cursor:pointer}.usk-dot i{width:13px;height:13px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35)}.usk-dot.use{border-color:var(--line)}.usk-dot.on{border-color:var(--acc)}.usk-dot:focus-visible{outline:2px solid var(--acc);outline-offset:1px}.usk-tn{margin-left:3px;font-size:12px;color:var(--muted);white-space:nowrap}.st-csk .usk-tn{display:none}',
      '.usk-card{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:3px;min-width:0;padding:7px 7px 8px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);text-align:left;font:inherit;cursor:pointer}',
      '.usk-card:hover{border-color:var(--muted)}.usk-card:focus-visible{outline:2px solid var(--acc);outline-offset:2px}',
      '.usk-card.on{border-color:var(--acc)}.usk-card.sel{box-shadow:inset 0 0 0 2px var(--acc)}',
      '#uiskPick .usk-grid,#uiskPick .usk-main{grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px;align-items:start}',
      '#uiskPick .usk-card{padding:7px;gap:5px;width:100%;border-radius:6px}#uiskPick .usk-t b{font-size:14px}#uiskPick .usk-card .usk-on{display:block;position:absolute;right:12px;top:12px;background:#152338;color:#fff!important;padding:3px 7px;border-radius:3px}',
      '#uiskPick .usk-main{grid-template-columns:repeat(auto-fit,minmax(min(100%,max(26%,242px)),1fr))}',
      '.usk-hint{font-size:13px;color:var(--ink);line-height:1.6;margin-bottom:8px}.usk-tags{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.usk-tags span{font:500 12px/1.55 var(--font, sans-serif);border:1px solid var(--line);border-radius:4px;color:inherit;padding:0 5px;white-space:nowrap}',
      '#uiskPick .usk-shot{display:block;width:100%;max-width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;background:var(--panel);border-radius:3px}#uiskPick .usk-real.usk-big{width:100%;height:auto;min-height:0;max-width:640px;align-self:center}',
      '.usk-t{display:flex;align-items:center;gap:6px;min-width:0;margin-top:3px}.usk-fam [data-uisk^="claude-"] .usk-t{flex-wrap:wrap}.usk-t b{font-size:13px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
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
    prevSet(was);
    UI.sel = id; host._msg = id === 'default' || id === HOME ? '' : '바꾸는 중…'; paint(host);
    try {
      if (layouts().length) {
        const ok = Y.mods.rooms.bridge.choose7(id,id===L6);
        if (!ok && cur()!==id) { UI.sel=cur();host._msg='테마를 바꾸지 못했어요.';paint(host); }
        else if (Y.mods.yg5 || id===L6) { prevSet(was);host._msg='✓ '+byId(id).name+' 적용';paint(host); }
      } else Y.uiSkin(id);
    } catch (e) {host._msg='테마를 바꾸지 못했어요.';paint(host);}
    if (id === 'default') { host._msg = '✓ 기존 야고비 모습으로 돌아왔어요'; paint(host); }
  }
  function focusBack(host, sel) { var e = host.querySelector(sel); if (e) try { e.focus({preventScroll:true}); } catch (er) { } }
  function pick(host) {
    if (!host) return; css(); host._msg = ''; UI.sel = null; UI.th = null; paint(host);
    if (host._wired) return; host._wired = 1;
    host.addEventListener('error',e=>{const img=e.target;if(img.matches?.('.usk-shot')){img.alt='미리보기 없음';img.removeAttribute('src');}},true);
    host.addEventListener('click', function (e) {
      var k = e.target.closest('[data-uisk]'); if (k) { var id=k.dataset.uisk,button=k.classList.contains('usk-dot')?'.usk-dot':'.usk-card'; apply(host,id); focusBack(host, button+'[data-uisk="'+id+'"]'); return; }
      var v = e.target.closest('[data-uskvw]'); if (v) { UI.vw = v.getAttribute('data-uskvw'); paint(host); focusBack(host, '[data-uskvw="' + UI.vw + '"]'); return; }
      var t = e.target.closest('[data-uskth]'); if (t) { UI.th = t.getAttribute('data-uskth'); paint(host); focusBack(host, '[data-uskth="' + UI.th + '"]'); return; }
      var a = e.target.closest('[data-uskapply]'); if (a) { apply(host, a.getAttribute('data-uskapply')); focusBack(host, '[data-uisk="' + UI.sel + '"]'); }
    });
    var on = function (e) {
      if (!document.body.contains(host)) { host._shots?.disconnect(); window.removeEventListener('yagobi:uiskin', on); return; }
      var d = e.detail || {}; host._msg = d.fail ? '⚠ "' + byId(d.fail).name + '" 테마를 불러오지 못해 기존 야고비 모습으로 돌아왔어요' : d.id ? '✓ 적용했어요 · 모든 화면과 팝업에 같이 입혀지고, 다시 켜도 그대로예요' : host._msg;
      UI.sel = cur();
      var f = document.activeElement && host.contains(document.activeElement) ? document.activeElement.outerHTML.match(/data-(uisk|uskvw|uskth|uskapply)="([^"]*)"/) : null;
      paint(host); if (f) focusBack(host, '[data-' + f[1] + '="' + f[2] + '"]');
    };
    window.addEventListener('yagobi:uiskin', on);
  }
  Y.mods = Y.mods || {}; Y.mods.uiskin = { prevGet: prevGet, prevSet: prevSet, pick: pick, list: function () { return SKINS.slice(); } };
})();
