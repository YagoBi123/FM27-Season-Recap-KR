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
  /*SKINS:BEGIN*/var SKINS = [{"id":"claude-bund","name":"걸개 점수판 중계","author":"Claude","ver":"1.0.0","desc":"빨간 벽에 못으로 건 점수판 · 순위도 한 줄로","modes":["light"],"pv":{"light":["#eceef0","#ffffff","#f5f6f7","#d3d7db","#111111","#4a4f55","#c00413"]},"r":0,"font":"","set":"comp"},{"id":"claude-classic","name":"먹빛","author":"Claude","ver":"1.1.0","desc":"FM 스킨처럼 어두운 판 · 얇은 선 · 촘촘한 표, 읽기 편한 기본기","modes":["black","dark","light"],"pv":{"dark":["#171614","#1f1e1c","#282623","#34312c","#f1ede4","#b6b1a7","#e3b04b"],"black":["#080808","#141414","#1c1c1c","#282828","#ececec","#b0b0b0","#f2b134"],"light":["#e4e4e0","#f6f6f3","#ebebe7","#cbcbc6","#171716","#3c3c39","#9a6400"]},"r":0.3,"font":""},{"id":"claude-cups","name":"단판 승부 중계","author":"Claude","ver":"1.0.0","desc":"잉글랜드 컵 · 아치와 하얀 띠, 두 팀이 한 판에","modes":["light"],"pv":{"light":["#fbf0f0","#ffffff","#fdf5f5","#ead2d4","#2a0508","#5b4648","#c4121a"]},"r":0,"font":"","set":"comp"},{"id":"claude-docu","name":"구단 다큐","author":"Claude","ver":"1.0.0","desc":"시즌이 다큐 한 편 · 경기가 한 화씩 쌓이는 어두운 화면","modes":["dark"],"pv":{"dark":["#0d0c0f","#1b181d","#26222a","#37323b","#f5f2ee","#b9b3ae","#ff8d84"]},"r":0.5,"font":""},{"id":"claude-epl","name":"잉글랜드 중계","author":"Claude","ver":"2.0.0","desc":"흰 판에 구단 색 띠와 번개 조각 · 잉글랜드 1부 중계 화면","modes":["light"],"pv":{"light":["#ece9ef","#ffffff","#f7f5f9","#ddd5e3","#37003c","#58445e","#5b1fb8"]},"r":0.8,"font":""},{"id":"claude-fcut","name":"축구 게임 카드","author":"Claude","ver":"1.0.0","desc":"타일 홈과 금색 선수 카드 · 축구 게임 메뉴처럼","modes":["dark"],"pv":{"dark":["#07090b","#14181c","#1e2429","#2f373e","#ffffff","#aab4bd","#0ee06e"]},"r":0.6,"font":""},{"id":"claude-isle","name":"잉글랜드 중계 옛 버전","author":"Claude","ver":"2.0.0","desc":"보라 바탕에 초록, 노랑, 분홍, 하늘색 판 · 잉글랜드 1부 중계 화면","modes":["dark"],"pv":{"dark":["#2d0032","#430f4a","#521759","#74357c","#ffffff","#dcc6df","#00ff87"]},"r":0.8,"font":""},{"id":"claude-liga","name":"맞물린 조각 중계","author":"Claude","ver":"1.0.0","desc":"코럴 바탕에 여러 색 둥근 조각이 맞물려요","modes":["light"],"pv":{"light":["#fdf1ef","#ffffff","#fff5f3","#ecd5d1","#1b1210","#5d4b46","#d02a24"]},"r":0,"font":"","set":"comp"},{"id":"claude-note","name":"감독 수첩","author":"Claude","ver":"1.0.0","desc":"나무 책상 위 가죽 수첩, 색 탭 메뉴, 손글씨 제목 · 밝은 모습 하나","modes":["light"],"pv":{"light":["#fdfaf0","#fffdf6","#f7f1e2","#d5cdb8","#23252b","#474c57","#1d3fa8"]},"r":0.7,"font":""},{"id":"claude-nova","name":"유럽 대항전 중계","author":"Claude","ver":"1.0.0","desc":"깊은 남색 밤 경기장과 가는 별 · 큰 경기 전 중계처럼","modes":["dark"],"pv":{"dark":["#060a2c","#0c1240","#141b56","#262e6b","#ffffff","#a9b3e6","#5fe8f0"]},"r":0,"font":""},{"id":"claude-road","name":"초록 물결 중계","author":"Claude","ver":"1.0.0","desc":"밝은 초록과 검정 · 휘는 물결 선과 동그라미","modes":["light"],"pv":{"light":["#eaf7ed","#ffffff","#f1f9f3","#cfe2d5","#06140c","#3f5648","#007a35"]},"r":1.3,"font":"","set":"comp"},{"id":"claude-roar","name":"각진 불꽃 중계","author":"Claude","ver":"1.0.0","desc":"검은 밤과 각진 주황 면 · 꺾인 물결 선","modes":["dark"],"pv":{"dark":["#0b0807","#1a1210","#2a1b15","#3f2c22","#fff4ea","#d3beb0","#ff5a00"]},"r":0,"font":"","set":"comp"},{"id":"claude-seri","name":"깎은 보석 중계","author":"Claude","ver":"1.0.0","desc":"하늘빛 파랑의 깎은 면 · 아래로 좁아지는 판","modes":["light"],"pv":{"light":["#eaf3fc","#ffffff","#f3f8fd","#cbdcee","#0a1a3c","#41526b","#0a62bd"]},"r":0,"font":"","set":"comp"},{"id":"claude-term","name":"데이터 터미널","author":"Claude","ver":"1.0.0","desc":"검정과 호박색 표 · 한 화면에 숫자를 가장 많이","modes":["dark"],"pv":{"dark":["#0a0a0a","#0f0d09","#1d170c","#3a2c14","#f1e6d3","#b7a98f","#ffa726"]},"r":0,"font":""},{"id":"claude-white","name":"깔끔 화이트","author":"Claude","ver":"1.0.0","desc":"하얀 바탕, 큰 숫자, 넓은 여백 · 밝은 모습 하나","modes":["light"],"pv":{"light":["#ffffff","#f5f5f7","#ffffff","#d6d6db","#1d1d1f","#48484c","#0066cc"]},"r":1.9,"font":""},{"id":"gpt-scarf","name":"시즌 머플러","author":"GPT","ver":"1.0.0","desc":"우리 팀 색으로 리그 한 경기마다 한 칸씩 짜요.","modes":["dark","light"],"pv":{"dark":["#151b1a","#222d2a","#2e3a35","#51615b","#fff7e9","#d5ccba","#ffb191"],"black":["#151b1a","#222d2a","#2e3a35","#51615b","#fff7e9","#d5ccba","#ffb191"],"light":["#f1ebdf","#fffaf0","#f6edda","#c3b49b","#192f2b","#605440","#92361f"]},"r":1,"font":""},{"id":"pixel-town","name":"픽셀 타운","author":"GPT","ver":"7.0.0","desc":"우리 팀과 함께 자라는 축구 도시","modes":["black","dark","light"],"pv":{"dark":["#171025","#281b3a","#382650","#684d77","#fff6e4","#d7c5da","#ffe177"],"black":["#0d0914","#1d142b","#322543","#583e65","#fff6e4","#d7c5da","#ffe177"],"light":["#e8dac8","#fff7df","#f8eacc","#b89a7d","#301d39","#533a55","#8b293b"]},"r":0.1,"font":""}], INKS = [{"id":"wood","name":"나무","dot":"#a4622f","pv":{"dark":["#24130b","#3a1f10","#452614","#6e3f20","#fff4e2","#dcc6a6","#f2b33d"],"black":["#120905","#24130a","#2e180c","#55301a","#fff4e2","#d8c2a2","#f2b33d"],"light":["#f3ead6","#fffaf0","#f8f0df","#d6c09a","#2a1a0b","#573f24","#8a5209"]}},{"id":"claret","name":"클라렛","dot":"#a3263f","pv":{"dark":["#160b10","#241219","#301a23","#4a2a36","#fdf2f5","#d6bdc5","#f5b52e"],"black":["#0b0507","#180c11","#221219","#381f29","#fbf0f3","#cdb3bb","#f5b52e"],"light":["#f3e8eb","#fffafb","#f8eff1","#dcc3ca","#24141a","#523a41","#9b1c3f"]}},{"id":"lime","name":"라임","dot":"#a3e635","pv":{"dark":["#0c0f0c","#171c17","#202720","#313b31","#f2f6f2","#bdc8bd","#a3e635"],"black":["#050705","#111511","#191f19","#293229","#f3f7f3","#b6c1b6","#a3e635"],"light":["#eef2ee","#ffffff","#f3f6f3","#c6d2c6","#111811","#303e30","#4d7c0f"]}},{"id":"emerald","name":"에메랄드","dot":"#10b981","pv":{"dark":["#08110f","#11201c","#182b26","#274039","#eff7f4","#b5cbc3","#2fd0a0"],"black":["#040807","#0c1613","#131f1b","#20362f","#f0f7f4","#afc5bd","#2fd0a0"],"light":["#eaf3ef","#ffffff","#f1f7f4","#c2d6cd","#0d1c16","#324a41","#047857"]}},{"id":"sky","name":"하늘","dot":"#38bdf8","pv":{"dark":["#070e18","#101c2e","#17263e","#273d60","#eef5ff","#b7c8e3","#38bdf8"],"black":["#03070d","#0c1422","#131f33","#223654","#f0f6ff","#b1c3df","#38bdf8"],"light":["#eaf1f8","#ffffff","#f0f6fb","#bfd1e5","#0b1626","#2b3f5c","#0270a8"]}},{"id":"indigo","name":"인디고","dot":"#818cf8","pv":{"dark":["#0c0d14","#161926","#1f2334","#2f3550","#f3f4fa","#bcc3df","#929cfb"],"black":["#06070b","#10121c","#181b2a","#272d44","#f4f5fb","#b6bdd9","#818cf8"],"light":["#f2f4fa","#ffffff","#f6f7fc","#cdd3e8","#131626","#343b57","#4f46e5"]}}];/*SKINS:END*/
  // ink-v1 (jacob 12-24 21:12 KST '없애고 그냥 먹빛에 색 다르게'): 색만 다르던 테마는 먹빛의 색이 됐다. 카드 하나 + 색 단추. INKS = skins/claude-classic/inks.json.
  //   색을 고른 먹빛은 여기서 'claude-classic+sky' 처럼 부르고, 저장은 yagobi.uiskin 과 yagobi.uiink 두 칸에 나눠 한다 (금색 = 빈 값).
  var FAM = [['claude-classic', '먹빛', [['claude-classic', '금색', '#f2b134']].concat(INKS.map(function (k) { return ['claude-classic+' + k.id, k.name, k.dot]; })), 'FM처럼 어두운 판 · 얇은 선 · 촘촘한 표']];
  function inkOf(id) { return String(id || '').split('+')[1] || ''; }
  function famOf(id) { return FAM.filter(function (f) { return f[2].some(function (t) { return t[0] === id; }); })[0] || null; }
  var TH = [['dark', '다크'], ['black', '블랙'], ['light', '화이트']], VW = [['home', '홈'], ['live', '경기 중'], ['pop', '팝업']];
  var UI = { sel: null, th: null, vw: 'home', prev: null };
  // usk-prev-v1 (PC 12-09: '↶ 바로 전' was gone after F5 / 다시 켜기): the previous skin is kept in localStorage, not only in memory
  function prevGet() { try { var v = localStorage.getItem('yagobi.uiskin.prev') || ''; return v && byId(v).id === v ? v : null; } catch (e) { return null; } }
  function prevSet(v) { UI.prev = v; try { localStorage.setItem('yagobi.uiskin.prev', v); } catch (e) { } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var HOME = 'claude-classic';   // sk-def-v1: 먹빛 = the default skin (nothing chosen → 먹빛)
  function all() { var h = SKINS.filter(function (s) { return s.id === HOME; }); return h.concat([DEF], SKINS.filter(function (s) { return s.id !== HOME; })); }
  function setOwned() { try { var o = JSON.parse(localStorage.getItem('yagobi.comp.own') || '{}'), D = Y.state && Y.state.data; return !!(o.k && o.k[o.sh ? '*' : String(D && D.career || '')]); } catch (e) { return false; } }   // comp-set-v1: 대회 세트 테마는 세트를 가진 사람에게만 목록에 보여요
  function listed(c) { return all().filter(function (s) { if (s.set && !setOwned() && UI.sel !== s.id) return false; var f = famOf(s.id); return s.id === 'default' ? c === 'default' || UI.sel === 'default' : !f || f[0] === s.id; }).sort(function (x, y) { var r = function (s) { return s.id === HOME ? 0 : famOf(s.id) ? 1 : 2; }; return r(x) - r(y); }); }   // 먹빛 → 분석실 → 나머지   // th-tidy-v1: 기존 야고비 = 비상용 (쓰는 중일 때만 보임)
  function byId(id) {
    var p = String(id || '').split('+'), s = all().filter(function (x) { return x.id === p[0]; })[0] || DEF, k = p[1] && s.id === HOME && INKS.filter(function (x) { return x.id === p[1]; })[0];
    return k ? { id: id, name: s.name + ' · ' + k.name, author: s.author, desc: s.desc, modes: s.modes, pv: k.pv, r: s.r } : s;
  }
  // sk-def-v1b (Fable): nothing chosen + 먹빛 failed to load → the screen shows the old look, so the picker says so too
  function cur() { var v = curSkin(), k = ''; if (v === HOME) try { k = Y.uiInk(); } catch (e) { } return k && byId(v + '+' + k).id !== v ? v + '+' + k : v; }
  function curSkin() { try { var v = localStorage.getItem('yagobi.uiskin') || ''; if (!v) { var a = ''; try { a = Y.uiSkin(); } catch (e) { a = HOME; } return a === HOME ? HOME : 'default'; } return v === 'default' || SKINS.some(function (s) { return s.id === v; }) ? v : 'default'; } catch (e) { return 'default'; } }
  // th-shot-v1: the brightness the user chose, not the one on screen (깔끔 화이트 · 감독 수첩 force light, which painted 먹빛 white here)
  function theme() { var t = ''; try { t = localStorage.getItem('yagobi.theme') || ''; } catch (e) { } return t === 'light' || t === 'black' ? t : 'dark'; }
  // th-shot-v1 (jacob 12-24 '여기 기본 첫페이지화면정도는 나오면 좋을듯'): each card shows the theme's real 홈, taken with made-up records by dev/skins/theme_shots.cjs.
  //   One picture file per brightness, read only when this list is on screen; 블랙 shares the 다크 pictures. No file → the drawn picture below.
  var SHOT = {};
  function shotNeed(host, t) {
    var m = t === 'light' ? 'light' : 'dark'; if (SHOT[m]) return;
    SHOT[m] = 1; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/v6-art-theme-' + m + '.css?b=' + encodeURIComponent(window.BUILD_TAG || '');
    l.onerror = function () { l.remove(); SHOT[m] = 'x'; if (document.body.contains(host)) paint(host); };
    document.head.appendChild(l);
  }
  function shotVar(s, t) { var m = t === 'light' ? 'light' : 'dark'; return s.id === 'default' || SHOT[m] === 'x' ? '' : 'var(--ths-' + s.id.replace('+', '-') + ((one(s) ? s.modes[0] : m) === 'light' ? '-l' : '-d') + ')'; }
  function bad() { try { var b = (localStorage.getItem('yagobi.uiskin.bad') || '').split('|'); return b[0] && Date.now() - (+b[2] || 0) < 7 * 864e5 ? b[0] : ''; } catch (e) { return ''; } }
  function accNow() { return (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#f2ad3d'; }
  function one(s) { return s.id !== 'default' && s.modes.length === 1; }   // own-look-v1: 밝은 화면 하나로만 만든 테마
  function has(s, t) { return one(s) || s.id === 'default' || s.modes.indexOf(t) >= 0 || (t === 'black' && s.modes.indexOf('dark') >= 0); }
  function pal(s, t) { if (one(s)) t = s.modes[0]; var p = s.pv[t] || (t === 'black' && s.pv.dark) || null, off = !p; if (!p) { s = DEF; p = DEF.pv[t]; } return { p: p, off: off, acc: p[6] || accNow() }; }
  function rad(s, base) { return Math.max(0, Math.min(base * 2.2, Math.round(base * (s.r == null ? 1 : s.r)))); }
  function club() { try { var d = Y.state.data; return { me: d.club || '우리 팀', opp: (d.next && d.next[0] && d.next[0].opp) || '상대 팀' }; } catch (e) { return { me: '우리 팀', opp: '상대 팀' }; } }
  // 작은 그림 (카드 안): 왼쪽 메뉴 · 카드 두 장
  function pvHtml(s) {
    var sv = shotVar(s, theme()); if (sv) return '<span class="usk-pv usk-shot" aria-hidden="true" style="background-image:' + sv + ';background-color:' + pal(s, theme()).p[0] + '"></span>';
    var q = pal(s, theme()), p = q.p, rr = rad(s, 4), bx = function (x) { return 'background:' + x; };
    return '<span class="usk-pv' + (q.off ? ' off' : '') + '" style="' + bx(p[0]) + ';border-color:' + p[3] + '">'
      + '<i class="usk-sd" style="' + bx(p[1]) + ';border-color:' + p[3] + '"><u style="' + bx(q.acc) + '"></u><u style="' + bx(p[5]) + '"></u><u style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c" style="' + bx(p[1]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(q.acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c b" style="' + bx(p[2]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(q.acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i></span>';
  }
  function card(s, c, b) {
    var f = famOf(s.id);
    if (f) {   // 카드 = 지금 미리보는 색 › 쓰는 색 › 첫 색
      var ids = f[2].map(function (t) { return t[0]; }), rep = ids.indexOf(UI.sel) >= 0 ? UI.sel : ids.indexOf(c) >= 0 ? c : ids[0], k = byId(rep);
      s = { id: k.id, name: k.id === HOME ? f[1] : k.name, author: k.author, desc: f[3], modes: k.modes, pv: k.pv, r: k.r };
      return '<div class="usk-fam">' + card1(s, c, b, ids.indexOf(c) >= 0, ids.indexOf(UI.sel) >= 0) + '<div class="usk-dots" role="group" aria-label="' + esc(f[1]) + ' 색">'
        + f[2].map(function (t) { var o = UI.sel === t[0]; return '<button type="button" class="usk-dot' + (o ? ' on' : '') + (c === t[0] ? ' use' : '') + '" data-uisk="' + t[0] + '" aria-pressed="' + o + '" aria-label="' + esc(f[1] + ' · ' + t[1]) + '" title="' + esc(f[1] + ' · ' + t[1] + (c === t[0] ? ' (사용 중)' : '')) + '"><i style="background:' + t[2] + '"></i>' + esc(t[1]) + '</button>'; }).join('')
        + '</div></div>';   // th-tidy FIX-3 (Fable): 동그라미만 한 줄 + 고른 색 이름 (설정 좁은 칸 4열에서도 한 줄)
    }
    return card1(s, c, b, c === s.id, UI.sel === s.id);
  }
  function card1(s, c, b, on, sel) {
    return '<button type="button" class="usk-card' + (on ? ' on' : '') + (sel ? ' sel' : '') + '" data-uisk="' + esc(s.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '" title="' + esc(s.name + ' · ' + s.desc) + '">'
      + pvHtml(s) + '<span class="usk-t"><b>' + esc(s.name) + (s.id === HOME ? ' · 기본' : '') + '</b><i class="usk-by">' + esc(s.author) + '</i></span><small>' + esc(s.desc) + '</small>'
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
    var sv = vw === 'home' ? shotVar(s, t) : ''; if (sv) return '<div class="usk-big usk-shot" role="img" aria-label="' + esc(s.name) + ' 홈 화면" style="background-image:' + sv + ';background-color:' + pal(s, t).p[0] + '"></div>';
    var q = pal(s, t), p = q.p, a = q.acc, r = rad(s, 8), rs = rad(s, 5), k = club();
    var st = '--b:' + p[0] + ';--p:' + p[1] + ';--s:' + p[2] + ';--l:' + p[3] + ';--i:' + p[4] + ';--m:' + p[5] + ';--a:' + a + ';--r:' + r + 'px;--rs:' + rs + 'px';
    st += ';--ub-btn-ink:' + previewInk(p[0], a) + ';--ub-time-ink:' + previewInk(a, p[2], p[4]);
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
    return '<div class="usk-big' + (q.off ? ' off' : '') + '" data-ub-design="' + esc(s.id) + '" style="' + st + '" aria-hidden="true">' + top + '<div class="ub-body">' + side + (vw === 'live' ? live : vw === 'pop' ? pop : home) + '</div>'
      + (q.off ? '<div class="ub-off">이 테마는 ' + (t === 'light' ? '화이트' : '이') + ' 밝기가 없어서 기본 모양으로 보여요</div>' : '') + '</div>';
  }
  function seg(list, v, attr, label) {
    return '<div class="usk-seg" role="group" aria-label="' + label + '">' + list.map(function (x) { return '<button type="button" ' + attr + '="' + x[0] + '" aria-pressed="' + (x[0] === v ? 'true' : 'false') + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
  }
  function paint(host) {
    if (!host) return;
    var c = cur(), b = bad(); if (!UI.sel) UI.sel = c; if (!UI.prev) UI.prev = prevGet(); if (!UI.th) UI.th = theme();
    shotNeed(host, theme()); shotNeed(host, UI.th);
    var h = '';
    // th-main-v1 (jacob 12-17 16:58 KST "우리는 두개를 메인으로 … 픽셀이랑 먹빛"): 먹빛 + 픽셀 타운 = big main cards on top, the rest below as 다른 테마
    var mh = '';
    listed(c).forEach(function (s) { var f = famOf(s.id), m = s.id === HOME || (f && f[0] === HOME) || s.id === 'pixel-town'; if (m) mh += '<div class="usk-mc' + (s.id === 'pixel-town' ? ' pt' : '') + '">' + card(s, c, b) + '</div>'; else h += card(s, c, b); });
    h = (mh ? '<div class="usk-mh">메인 테마</div><div class="usk-main">' + mh + '</div><div class="usk-mh sub">다른 테마</div>' : '') + h;
    var s = byId(UI.sel), same = s.id === c;
    host.innerHTML = '<div class="usk-wrap"><div class="usk-grid">' + h + '</div>'
      + '<div class="usk-prev' + (same ? '' : ' go') + '"><div class="usk-ph"><b>' + esc(s.name) + '</b><span class="usk-by">' + esc(s.author) + '</span>' + seg(VW, UI.vw, 'data-uskvw', '미리볼 화면') + (one(s) ? '<span class="usk-by">화면 색 하나</span>' : seg(TH, UI.th, 'data-uskth', '미리볼 밝기')) + '</div>'
      + big(s, UI.th, UI.vw)
      + '<div class="usk-act">' + (same ? '<span class="usk-now">✓ 지금 쓰는 테마예요</span>' : '<button type="button" class="primary sm" data-uskapply="' + esc(s.id) + '">적용</button><span class="usk-now">적용하기 전까진 지금 테마(' + esc(byId(c).name) + ') 그대로예요</span>')
      + (c !== HOME ? '<button type="button" class="ghost sm" data-uskapply="' + HOME + '">↺ 기본 테마(먹빛)으로</button>' : '')
      + (UI.prev && UI.prev !== c ? '<button type="button" class="ghost sm" data-uskapply="' + esc(UI.prev) + '">↶ 바로 전 (' + esc(byId(UI.prev).name) + ')</button>' : '') + '</div></div></div>'
      + '<div class="usk-msg" role="status">' + (host._msg || '그림은 연습용 기록으로 찍은 실제 홈이에요 · 카드를 고르고 [적용]을 눌러야 바뀌어요 · 테마 파일이 고장 나면 저절로 기존 야고비 모습으로 돌아가요') + '</div>';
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
      '.usk-mc>.usk-card,.usk-mc>.usk-fam{width:100%}.usk-main .usk-mc .usk-pv,.st-card .usk-main .usk-mc .usk-pv{height:clamp(64px,7vw,104px)}.usk-mc .usk-t b{font-size:15px}.usk-mc .usk-card small{font-size:13px}',
      '.usk-shot{border-color:var(--line)!important;background-position:50% 0;background-size:cover;background-repeat:no-repeat}.usk-main .usk-mc .usk-pv.usk-shot,.st-card .usk-main .usk-mc .usk-pv.usk-shot{height:auto;aspect-ratio:5/2}.usk-grid .usk-pv.usk-shot,.st-card.st-csk .usk-pv.usk-shot{height:auto;aspect-ratio:2/1}.usk-big.usk-shot{height:auto;aspect-ratio:2/1;width:100%;max-width:960px;background-position:50% 0;background-size:cover;background-repeat:no-repeat}',
      '.usk-mc.pt>.usk-card{border-color:#e7ab67;background:linear-gradient(180deg,#3a2448,#241732);color:#fff1cd}.usk-mc.pt>.usk-card .usk-t b{color:#fff1cd!important}.usk-mc.pt>.usk-card small,.usk-mc.pt .usk-by{color:#e9d6b4!important}.usk-mc.pt>.usk-card.sel{border-color:#ffdc87;box-shadow:0 0 0 2px #ffdc8766,inset 0 0 0 1px #ffdc87}',
      '.usk-grid{align-items:start}.usk-fam{display:flex;flex-direction:column;gap:4px;min-width:0}.usk-dots{display:flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;padding-top:4px}.usk-dot{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:3px 11px 3px 7px;border:1px solid var(--line);border-radius:99px;background:var(--soft);color:var(--ink);font:inherit;font-size:13px;font-weight:650;cursor:pointer}.usk-dot:hover{border-color:var(--muted)}.usk-dot i{width:17px;height:17px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(0,0,0,.3)}.usk-dot.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}.usk-dot.use:after{content:"✓"}.usk-dot:focus-visible{outline:2px solid var(--acc);outline-offset:1px}',
      '.usk-card{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:3px;min-width:0;padding:7px 7px 8px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);text-align:left;font:inherit;cursor:pointer}',
      '.usk-card:hover{border-color:var(--muted)}.usk-card:focus-visible{outline:2px solid var(--acc);outline-offset:2px}',
      '.usk-card.on{border-color:var(--acc)}.usk-card.sel{box-shadow:inset 0 0 0 2px var(--acc)}',
      '.usk-pv{position:relative;display:block;height:58px;border:1px solid;border-radius:5px;overflow:hidden}.usk-pv.off{opacity:.55}',
      '.usk-pv i{position:absolute;display:block;border:1px solid}.usk-sd{left:0;top:0;bottom:0;width:22%;border-width:0 1px 0 0!important}',
      '.usk-sd u{display:block;height:4px;margin:7px 5px 0;border-radius:2px}.usk-c{left:28%;right:5%;top:7px;height:20px}.usk-c.b{top:31px}',
      '.usk-c u{position:absolute;left:8px;height:3px;border-radius:2px;top:6px;width:46%}.usk-c u.a{left:0;top:4px;bottom:4px;width:3px;height:auto;border-radius:0}.usk-c u.s{top:12px;width:30%;opacity:.8}',
      '.usk-t{display:flex;align-items:center;gap:6px;min-width:0;margin-top:3px}.usk-t b{font-size:13px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.usk-by{flex:none;margin-left:auto;padding:0 6px;border:1px solid var(--line);border-radius:999px;font-size:12px;font-style:normal;color:var(--muted)}',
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
      '.ub-side span{padding:4px 6px;border-radius:var(--rs);color:var(--m);font-size:11px;white-space:nowrap;overflow:hidden}.ub-side span.on{background:var(--s);color:var(--i);font-weight:750;box-shadow:inset 2px 0 0 var(--a)}',
      '.ub-main,.ub-ghost{position:relative;flex:1;display:flex;flex-direction:column;gap:6px;padding:8px;min-width:0}',
      '.ub-card{border:1px solid var(--l);border-radius:var(--r);background:var(--p);padding:6px 8px;min-width:0}.ub-card small{display:block;color:var(--m);font-size:10px}',
      '.ub-hero{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ub-hero b{font-size:13px}.ub-hero small{flex-basis:100%}',
      '.ub-btn{margin-left:auto;padding:3px 8px;border-radius:var(--rs);background:var(--a);color:var(--ub-btn-ink,var(--b));font-weight:800;font-size:11px;white-space:nowrap}.ub-btn.ghost{background:transparent;color:var(--i);border:1px solid var(--l)}.ub-btn.sm{padding:2px 7px}',
      '.ub-row{display:flex;gap:6px}.ub-kpi{flex:1}.ub-kpi b{font-size:15px;font-variant-numeric:tabular-nums}',
      '.ub-tab{display:flex;flex-direction:column;gap:1px}.ub-tr{display:grid;grid-template-columns:16px 1fr 24px;gap:6px;padding:2px 4px;border-radius:var(--rs)}.ub-tr.me{background:var(--s);font-weight:800;box-shadow:inset 2px 0 0 var(--a)}',
      '.ub-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;text-align:center;padding:10px 8px}.ub-sc{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:.02em}',
      '.ub-tm{font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ub-time{grid-column:1/-1;justify-self:center;padding:1px 8px;border-radius:99px;background:var(--s);color:var(--ub-time-ink,var(--a));font-weight:800}',
      '.ub-alert{display:flex;align-items:center;gap:6px;border-left:3px solid var(--a)}.ub-ic{font-size:13px}',
      '.ub-bars{display:flex;flex-direction:column;gap:3px}.ub-bars div{display:flex;justify-content:space-between}.ub-bars i{display:block;height:4px;border-radius:2px;background:var(--s);overflow:hidden}.ub-bars u{display:block;height:100%;background:var(--a)}',
      '.ub-dim .ub-ghost{position:absolute;inset:0;opacity:.35}.ub-pop{position:relative;margin:14px auto 0;width:82%;display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:1px solid var(--l);border-radius:var(--r);background:var(--p);box-shadow:0 10px 30px rgba(0,0,0,.35)}',
      '.ub-ph{display:flex;align-items:center}.ub-ph b{font-size:13px}.ub-x{margin-left:auto;padding:0 5px;border:1px solid var(--l);border-radius:var(--rs);color:var(--m)}',
      '.ub-st{display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:var(--rs);background:var(--s)}.ub-pb{display:flex;gap:6px;justify-content:flex-end;margin-top:2px}.ub-pb .ub-btn{margin-left:0}'
    ].join('');
    document.head.appendChild(st);
  }
  function apply(host, id) {
    var was = cur(); if (id === was) return;
    prevSet(was); UI.sel = id; host._msg = id === 'default' || id === HOME ? '' : '바꾸는 중…'; paint(host);
    try { var sk = id.split('+')[0]; Y.uiSkin(sk, sk === HOME ? inkOf(id) : null); pair(sk); } catch (e) { }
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
      var d = e.detail || {}; host._msg = d.fail ? '⚠ "' + byId(d.fail).name + '" 테마를 불러오지 못해 기존 야고비 모습으로 돌아왔어요' : d.id ? '✓ 적용했어요 · 모든 화면과 팝업에 같이 입혀지고, 다시 켜도 그대로예요' : host._msg;
      if (d.fail) UI.sel = 'default';
      var f = document.activeElement && host.contains(document.activeElement) ? document.activeElement.outerHTML.match(/data-(uisk|uskvw|uskth|uskapply)="([^"]*)"/) : null;
      paint(host); if (f) focusBack(host, '[data-' + f[1] + '="' + f[2] + '"]');
    };
    window.addEventListener('yagobi:uiskin', on);
  }
  // theme-pair-v1 (jacob 12-27, 구단 다큐 "이대로 만들기"): a theme that has an overlay set of its own asks once, after it was put on by hand, whether to wear that too.
  var PAIR = { 'claude-docu': ['docu', '구단 다큐'] };
  function pair(id) {
    var P = PAIR[id], old = document.getElementById('uskPair'), key = P && 'ovset.' + P[0]; if (old) old.remove(); clearTimeout(pair.t); if (!P || !Y.loadMod) return;
    var ask = function () {
      var S2 = Y.mods.shop2, row = S2 && S2.mine ? (S2.mine(['ovset']).ovset || []).filter(function (r) { return r.key === key; })[0] : null, pr = !row && S2 && S2.quote ? S2.quote(key) : null;
      if (!S2 || row && row.wear || !row && !(pr && pr.due > 0) || document.documentElement.getAttribute('data-uiskin') !== id) return;
      if (!document.getElementById('uskPairCss')) { var s = document.createElement('style'); s.id = 'uskPairCss'; s.textContent = '.usk-pair{position:fixed;z-index:9600;left:50%;bottom:28px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;box-sizing:border-box;width:max-content;max-width:calc(100vw - 24px);padding:14px 14px 14px 18px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);box-shadow:0 14px 40px rgba(0,0,0,.45);font-size:14px}.usk-pair p{margin:0 14px 0 0;min-width:0;line-height:1.45}.usk-pair b{display:block;font-size:16px}.usk-pair span{color:var(--muted);font-size:13px}.usk-pair button{flex:none;min-height:38px;padding:8px 14px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);font:inherit;font-weight:700;cursor:pointer}.usk-pair button.p{background:var(--ink);border-color:var(--ink);color:var(--panel)}.usk-pair button:focus-visible{outline:3px solid var(--acc);outline-offset:2px}@media(max-width:640px){.usk-pair{flex-wrap:wrap}.usk-pair p{flex:1 0 100%;margin:0 0 4px}}'; document.head.appendChild(s); }
      var el = document.createElement('section'); el.id = 'uskPair'; el.className = 'usk-pair'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '오버레이도 함께 입기');
      el.innerHTML = '<p><b>오버레이도 함께 입을까요?</b><span>경기 중 판과 골, 승리, 우승 장면이 ' + esc(P[1]) + ' 모습이 돼요.</span></p><button type="button" class="p" data-pair="' + (row ? 'wear' : 'shop') + '">' + (row ? '함께 입기' : '상점에서 보기, ' + Number(pr.due).toLocaleString() + ' Y') + '</button><button type="button" data-pair="no">테마만 쓰기</button>';
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pair]'), what = b && b.getAttribute('data-pair'); if (!b) return;
        if (what === 'wear') { var ok = false; try { ok = Y.shop.wearOverlay('ovset', P[0]); } catch (er) { } el.querySelector('p').innerHTML = ok ? '<b>함께 입었어요</b>' : '<b>오버레이를 입지 못했어요</b><span>코인 상점에서 다시 골라 주세요.</span>'; [].forEach.call(el.querySelectorAll('button'), function (x) { x.remove(); }); clearTimeout(pair.t); pair.t = setTimeout(function () { el.remove(); }, ok ? 2500 : 6000); return; }
        el.remove(); if (what === 'shop') try { Y.shop.open(key); } catch (er) { }
      });
      el.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); el.remove(); } });
      document.body.appendChild(el); pair.t = setTimeout(function () { el.remove(); }, 30000);
    };
    var next = function () { try { Y.shop.__x.ensure(); } catch (e) { } Y.loadMod('shop2', function () { pair.t = setTimeout(ask, 700); }); };   // the theme's own file is read first
    if (Y.shop && Y.shop.__x) next(); else Y.loadMod('fanchat', next);
  }
  Y.mods = Y.mods || {}; Y.mods.uiskin = { pick: pick, pair: pair, list: function () { return SKINS.slice(); } };
})();
