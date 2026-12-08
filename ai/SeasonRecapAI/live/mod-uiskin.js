/* 야고비 · 🎨 화면 스킨 고르기 (ui-skin-v1) — 설정 › 기본 › 화면 스킨 을 열 때만 불러온다.
 * 스킨 목록(SKINS)은 tools/skins.py build 가 skins/<id>/skin.json 에서 만들어 아래 BEGIN~END 사이에 적는다. 손으로 고치지 않는다.
 * 스킨을 고르면 localStorage yagobi.uiskin 에 저장하고 app.js(YG.uiSkin)가 그 스킨 파일 하나만 불러온다. 기본 = 파일 없음.
 * 미리보기 색은 데이터(배열)로만 그린다: 이 파일의 색은 스킨이 바꾸지 않아야 하니까 (tokenize.js 도 이 파일은 건너뜀).
 * 자리는 기본 + 4칸 (jacob 12-08: Claude 2 · GPT 2). 아직 안 들어온 자리는 점선 칸으로 보인다.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  /*SKINS:BEGIN*/var SKINS = [{"id":"gpt-ember","name":"잔불","author":"GPT","ver":"1.0.0","desc":"자두빛 표면과 잔불색 강조로 경기 흐름을 읽는 스킨","modes":["black","dark","light"],"pv":{"dark":["#19131a","#292029","#352933","#60505b","#fff3f0","#dbc4d0","#bb754c"],"black":["#0f0b10","#20161f","#2c202a","#58434f","#fff2ef","#d7bfc9","#bb754c"],"light":["#f8ecec","#fffafa","#fcf2f3","#d0aeb7","#291923","#643d4c","#bb754c"]},"r":1.65,"font":"Malgun Gothic"},{"id":"gpt-paper","name":"여백","author":"GPT","ver":"1.0.0","desc":"종이와 먹빛, 각진 표로 기록을 훑어보는 스킨","modes":["black","dark","light"],"pv":{"dark":["#1c211c","#2a3229","#343e33","#566753","#f0f7eb","#c9d9c4","#648771"],"black":["#10140f","#1e261e","#293329","#4e604b","#eff8ed","#c2d4bd","#648771"],"light":["#f4f1e4","#fffdf2","#faf7e9","#c2bda9","#23271e","#524e3d","#648771"]},"r":0.42,"font":"Segoe UI"}];/*SKINS:END*/
  var DEF = { id: 'default', name: '기본', author: '야고비', desc: '지금 모습 그대로', modes: ['black', 'dark', 'light'],
    pv: { dark: ['#0d0f12', '#13161b', '#191d23', '#242a32', '#eef1f4', '#a3abb5', ''], black: ['#000000', '#0b0b0d', '#141417', '#26262c', '#eef1f4', '#a6a6b0', ''], light: ['#eef1f6', '#ffffff', '#f2f5fa', '#d5dce8', '#111827', '#465163', ''] } };
  var SLOTS = [['Claude', 2], ['GPT', 2]];   // 비어 있는 자리 표시용
  var PREV = { id: null };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cur() { try { var v = localStorage.getItem('yagobi.uiskin') || 'default'; return v === 'default' || SKINS.some(function (s) { return s.id === v; }) ? v : 'default'; } catch (e) { return 'default'; } }
  function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'light' || t === 'black' ? t : 'dark'; }
  function bad() { try { var b = (localStorage.getItem('yagobi.uiskin.bad') || '').split('|'); return b[0] && Date.now() - (+b[2] || 0) < 7 * 864e5 ? b[0] : ''; } catch (e) { return ''; } }
  function accNow() { return (getComputedStyle(document.documentElement).getPropertyValue('--acc') || '').trim() || '#f2ad3d'; }
  // 작은 화면 그림: 왼쪽 메뉴 · 위 줄 · 카드 두 장 (강조 막대 + 글자 줄)
  function pvHtml(s) {
    var t = theme(), p = s.pv[t] || (t === 'black' && s.pv.dark) || null, off = !p; p = p || s.pv.dark || DEF.pv.dark;
    var acc = p[6] || accNow(), rr = Math.max(0, Math.min(10, Math.round(4 * (s.r == null ? 1 : s.r))));
    var bx = function (x) { return 'background:' + x; };
    return '<span class="usk-pv' + (off ? ' off' : '') + '" style="' + bx(p[0]) + ';border-color:' + p[3] + '">'
      + '<i class="usk-sd" style="' + bx(p[1]) + ';border-color:' + p[3] + '"><u style="' + bx(acc) + '"></u><u style="' + bx(p[5]) + '"></u><u style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c" style="' + bx(p[1]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i>'
      + '<i class="usk-c b" style="' + bx(p[2]) + ';border-color:' + p[3] + ';border-radius:' + rr + 'px"><u class="a" style="' + bx(acc) + '"></u><u style="' + bx(p[4]) + '"></u><u class="s" style="' + bx(p[5]) + '"></u></i></span>';
  }
  function modeNote(s) {
    if (s.id === 'default') return '';
    var t = theme(), has = s.modes.indexOf(t) >= 0 || (t === 'black' && s.modes.indexOf('dark') >= 0);
    return has ? '' : '<em class="usk-mn">' + (t === 'light' ? '화이트 테마에선 기본 모양' : '다크 테마 전용') + '</em>';
  }
  function card(s, on, b) {
    return '<button type="button" class="usk-card' + (on ? ' on' : '') + '" data-uisk="' + esc(s.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" title="' + esc(s.name + ' · ' + s.desc) + '">'
      + pvHtml(s) + '<span class="usk-t"><b>' + esc(s.name) + '</b><i class="usk-by">' + esc(s.author) + '</i></span><small>' + esc(s.desc) + '</small>'
      + (on ? '<em class="usk-on">✓ 사용 중</em>' : '') + (b === s.id && !on ? '<em class="usk-bad">⚠ 지난번에 못 불러왔어요</em>' : '') + modeNote(s) + '</button>';
  }
  function empty(author, n) { return '<div class="usk-card usk-empty" aria-hidden="true"><span class="usk-pv"></span><span class="usk-t"><b>' + esc(author) + ' 스킨 ' + n + '</b></span><small>준비 중인 자리</small></div>'; }
  function paint(host) {
    if (!host) return;
    var c = cur(), b = bad(), h = card(DEF, c === 'default', b);
    SKINS.forEach(function (s) { h += card(s, c === s.id, b); });
    SLOTS.forEach(function (sl) { var have = SKINS.filter(function (s) { return s.author === sl[0]; }).length; for (var i = have; i < sl[1]; i++) h += empty(sl[0], i + 1); });
    var pv = PREV.id && PREV.id !== c ? (PREV.id === 'default' ? DEF : SKINS.filter(function (s) { return s.id === PREV.id; })[0]) : null;
    host.innerHTML = '<div class="usk-grid">' + h + '</div><div class="usk-foot">'
      + (pv ? '<button type="button" class="ghost sm" data-uiskback="' + esc(pv.id) + '">↶ 바로 전 스킨으로 (' + esc(pv.name) + ')</button>' : '')
      + '<span class="usk-msg">' + (host._msg || '고르면 바로 바뀌고 저장돼요 · 스킨 파일이 고장 나면 저절로 기본으로 돌아가요') + '</span></div>';
  }
  function css() {
    if (document.getElementById('uskCss')) return;
    var st = document.createElement('style'); st.id = 'uskCss';
    st.textContent = [
      '.st-uisk{flex-wrap:wrap}.st-uisk .uisk-pick{flex:1 1 100%;min-width:0}',
      '.usk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin-top:6px}',
      '.usk-card{position:relative;display:flex;flex-direction:column;align-items:stretch;gap:3px;min-width:0;padding:7px 7px 8px;border:1px solid var(--line);border-radius:8px;background:var(--soft);color:var(--ink);text-align:left;font:inherit;cursor:pointer}',
      '.usk-card:hover{border-color:var(--muted)}.usk-card:focus-visible{outline:2px solid var(--acc);outline-offset:1px}',
      '.usk-card.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}',
      '.usk-pv{position:relative;display:block;height:64px;border:1px solid;border-radius:5px;overflow:hidden}',
      '.usk-pv.off{opacity:.55}',
      '.usk-pv i{position:absolute;display:block;border:1px solid}',
      '.usk-sd{left:0;top:0;bottom:0;width:22%;border-width:0 1px 0 0!important}',
      '.usk-sd u{display:block;height:4px;margin:7px 5px 0;border-radius:2px}',
      '.usk-c{left:28%;right:5%;top:8px;height:22px}.usk-c.b{top:35px}',
      '.usk-c u{position:absolute;left:8px;height:3px;border-radius:2px;top:7px;width:46%}.usk-c u.a{left:0;top:4px;bottom:4px;width:3px;height:auto;border-radius:0}.usk-c u.s{top:13px;width:30%;opacity:.8}',
      '.usk-t{display:flex;align-items:center;gap:6px;min-width:0;margin-top:3px}.usk-t b{font-size:13px;font-weight:750;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.usk-by{flex:none;margin-left:auto;padding:0 6px;border:1px solid var(--line);border-radius:999px;font-size:11.5px;font-style:normal;color:var(--muted)}',
      '.usk-card small{font-size:12px;color:var(--muted);line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
      '.usk-card em{font-style:normal;font-size:12px;font-weight:700}.usk-on{color:var(--acc-t,var(--acc))}.usk-bad{color:var(--warn)}.usk-mn{color:var(--muted);font-weight:600!important}',
      '.usk-empty{border-style:dashed;background:transparent;cursor:default;opacity:.7}.usk-empty .usk-pv{border-style:dashed;border-color:var(--line);background:transparent}',
      '.usk-foot{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:8px}.usk-msg{font-size:12px;color:var(--muted)}'
    ].join('');
    document.head.appendChild(st);
  }
  function choose(host, id) {
    var was = cur(); if (id === was) return;
    PREV.id = was; host._msg = '바꾸는 중…'; paint(host);
    try { Y.uiSkin(id); } catch (e) { }
    if (id === 'default') { host._msg = ''; paint(host); }
  }
  function pick(host) {
    if (!host) return; css(); host._msg = ''; paint(host);
    if (host._wired) return; host._wired = 1;
    host.addEventListener('click', function (e) {
      var k = e.target.closest('[data-uisk]'); if (k) { choose(host, k.getAttribute('data-uisk')); return; }
      var bk = e.target.closest('[data-uiskback]'); if (bk) { choose(host, bk.getAttribute('data-uiskback')); }
    });
    var on = function (e) {
      if (!document.body.contains(host)) { window.removeEventListener('yagobi:uiskin', on); return; }
      var d = e.detail || {}; host._msg = d.fail ? '⚠ "' + d.fail + '" 스킨을 불러오지 못해 기본으로 돌아왔어요' : d.id ? '✓ 바꿨어요 · 모든 화면과 팝업에 같이 입혀져요' : '';
      paint(host);
    };
    window.addEventListener('yagobi:uiskin', on);
  }
  Y.mods = Y.mods || {}; Y.mods.uiskin = { pick: pick, list: function () { return SKINS.slice(); } };
})();
