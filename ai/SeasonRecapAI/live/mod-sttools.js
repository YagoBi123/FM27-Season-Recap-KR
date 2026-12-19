/* GPT-93 W-1 · Optional settings dialogs and keyboard help. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.sttools = function (hooks) {
  const {
    $, HK_DEF, MD, el, esc, hkFrom, hkNow, hostMessage, loadMod, mdAll, mdSig, menuCfg, menuKeyOf, menuParts,
    openHelp, openMenuEdit, pkIdx, saveJson, state, yagobiKeys
  } = hooks;

  function openBackup() {
    var old = document.querySelector('.diag-ov'); if (old) old.remove();
    var keys = yagobiKeys(), size = 0; keys.forEach(function (k) { size += (localStorage.getItem(k) || '').length; });
    var ov = el('<div class="diag-ov"><div class="diag-box" role="dialog" aria-label="기록 백업"><button type="button" class="diag-x" aria-label="닫기">✕</button>'
      + '<h2>💾 기록 백업 · 다른 PC로 옮기기</h2><p class="diag-lead">카드, 지난 경기 기록, 유스 메모, 업적, 다이어리, 설정(비서 · 메뉴 · 창)은 이 PC의 야고비 안에만 저장돼요. 파일 하나로 내려받아 새 PC에서 열면 그대로 이어져요.</p>'
      + '<p class="diag-note">🚚 <b>다른 PC로 옮기는 순서</b>: ① 여기서 백업 파일 저장 → ② 새 PC에 야고비 설치 → ③ FM 세이브 파일을 새 PC로 복사 → ④ 새 PC 야고비에서 이 창을 열어 백업 파일 열기. AI 연결(키)은 파일에 넣지 않으니 새 PC에서 한 번 다시 연결해 주세요.</p>'
      + (function () { var I = pkIdx(), ids = Object.keys(I), kb = 0; ids.forEach(function (k) { kb += I[k].kb || 0; }); return ids.length ? '<p class="diag-note">📦 <b>세이브 창고</b>: 지금 안 하는 세이브 ' + ids.length + '개 (' + (kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB') + ')는 큰 창고에 보관돼 있어요. FM에서 그 세이브를 불러오면 저절로 돌아오고, 백업 파일에도 같이 들어가요.</p>' : ''; })()   // park-v1
      + '<div class="bk-auto" id="bkAuto"></div>'   // bk-auto-v1
      + '<ol class="diag-steps"><li><b>백업 파일 만들기</b><span>이 PC의 야고비 기록 전체 (' + (function () { var mb = function (k) { return k >= 1024 ? (k / 1024).toFixed(1) + ' MB' : Math.max(1, Math.round(k)) + ' KB'; }, I = pkIdx(), ids = Object.keys(I), pk = 0, ns = 0, nc = 0; ids.forEach(function (k) { pk += I[k].kb || 0; if (I[k].sea) ns++; else nc++; }); return '기록 ' + keys.length + '개 ' + mb(size * 2 / 1024) + (ids.length ? ' + 창고 ' + (nc ? '세이브 ' + nc + '개' : '') + (nc && ns ? ' · ' : '') + (ns ? '지난 시즌 ' + ns + '개' : '') + ' ' + mb(pk) : ''); })() + ' · 모든 세이브)를 파일 하나로 내려받아요.</span><label class="bk-opt"><input type="checkbox" id="bkPhoto"> 직접 넣은 사진(코치 · 유소년)도 파일에 넣기</label><button type="button" class="diag-go" id="bkSave">💾 백업 파일 저장</button><em class="diag-out" id="bkOut"></em></li>'
      + '<li><b>백업에서 되살리기</b><span>저장해 둔 .json (또는 야고비 백업 폴더의 .json.gz) 파일을 고르면 기록을 합쳐서 되살려요. 같은 기록은 파일 쪽으로 바뀌어요. 공간이 모자라면 아무것도 바꾸지 않아요.</span><label class="diag-go ghost bk-file">📂 백업 파일 열기<input type="file" id="bkLoad" accept=".json,.gz,application/json" hidden></label><em class="diag-out" id="bkIn"></em></li></ol>'
      + '<p class="diag-note">🔒 파일에는 Yagobi 기록만 들어가요(세이브 파일·계정 정보 없음).</p></div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.querySelector('.diag-x').onclick = close;
    ov.onclick = function (e) { if (e.target === ov) close(); };
    loadMod('backup', function () { var m = window.YG.mods.backup; if (m && $('bkAuto')) m.section($('bkAuto')); });   // bk-auto-v1
    $('bkSave').onclick = function () {
      if (Object.keys(pkIdx()).length && !this.pk) { var me0 = this; $('bkOut').className = 'diag-out'; $('bkOut').textContent = '창고에 있는 세이브 모으는 중…'; return loadMod('park', function () { var m = window.YG.mods.park; if (!m) { me0.pk = {}; return $('bkSave').onclick.call(me0); } m.exportAll(function (o) { me0.pk = o; $('bkSave').onclick.call(me0); }); }); }   // park-v1
      if (MD.ready && !MD.all) { var me = this; $('bkOut').className = 'diag-out'; $('bkOut').textContent = '경기 그래프 모으는 중…'; return mdAll(function () { $('bkSave').onclick.call(me); }); }   // idb-lazy-v1: every chart into the file
      var data = { app: 'Yagobi', version: 1, saved: new Date().toISOString(), club: (state.data && state.data.club) || '', items: {} };
      var withPhoto = $('bkPhoto') && $('bkPhoto').checked;
      yagobiKeys().forEach(function (k) { if ((k === 'yagobi.coach.photo' || k.indexOf('yagobi.yphoto.') === 0) && !withPhoto) return; if (k === 'yagobi.cofeed') return; data.items[k] = localStorage.getItem(k); });
      if (this.pk && Object.keys(this.pk).length) data.park = this.pk; this.pk = null;   // park-v1
      try { if (MD.ready) { data.mdet = {}; Object.keys(MD.c).forEach(function (k) { var o = {}, n = 0; Object.keys(MD.c[k]).forEach(function (id) { if (MD.ok[k] && MD.ok[k][id] === mdSig(MD.c[k][id])) { o[id] = MD.c[k][id]; n++; } }); if (n) data.mdet[k] = o; }); } } catch (e) { }   // idb-move-v1
      // Current-career toon index and long-form records must travel together.
      var active = state.data, saveButton = this;
      saveButton.disabled = true;
      function failed() {
        saveButton.disabled = false;
        $('bkOut').className = 'diag-out bad';
        $('bkOut').textContent = '네 컷 보관본을 확인하지 못해 백업을 중단했어요. 저장 공간을 확인해 주세요.';
      }
      function download() {
        saveButton.disabled = false;
        var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
        var t = new Date(); a.download = 'Yagobi_백업_' + t.getFullYear() + ('0' + (t.getMonth() + 1)).slice(-2) + ('0' + t.getDate()).slice(-2) + '.json';
        document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        $('bkOut').className = 'diag-out ok'; $('bkOut').textContent = '✅ 다운로드 폴더에 ' + a.download + ' 파일을 저장했어요.';
      }
      function hasIndex(items) { return Object.keys(items || {}).some(function (k) { return k.indexOf('yagobi.outlets.toon4.') === 0; }); }
      if (!hasIndex(data.items) && !Object.keys(data.park || {}).some(function (id) { return hasIndex(data.park[id].items); })) return download();
      loadMod('backup', function () {
        var m = window.YG.mods.backup;
        if (!m || !m.toonFile) return failed();
        m.toonFile(data,active).then(download, failed);
      }, failed);
    };
    $('bkLoad').onchange = function () {
      // bk-auto-v1: all or nothing (space checked first, charts to IndexedDB first, rolled back on a failed write); the save's
      // current records are kept as "되살리기 직전" first. Replaces the pr122-k loop, which on a full store restored part of
      // the file and then reported it as damaged.
      var f = this.files && this.files[0], out = $('bkIn'); if (!f) return; this.value = '';
      out.className = 'diag-out'; out.textContent = '⏳ 여는 중…';
      loadMod('backup', function () { var m = window.YG.mods.backup; if (m) m.fromFile(f, out); else { out.className = 'diag-out bad'; out.textContent = '백업 기능을 불러오지 못했어요. 야고비를 다시 켜 주세요.'; } });
    };
  }

  var UNINSTALL_STEPS = '<ol class="diag-steps">'
    + '<li><b>FM27을 먼저 꺼 주세요</b><span>게임이 켜져 있으면 모드 파일을 지울 수 없어요.</span></li>'
    + '<li><b>Windows 설정 → 앱 → 설치된 앱</b><span><b>Yagobi · 야고비 (FM27)</b> 옆 ⋯ → <b>제거</b>. 시작 메뉴의 <b>야고비 설치·관리</b> → <b>제거</b>로도 돼요.</span></li>'
    + '<li><b>목록에 없으면 (zip으로 설치한 경우)</b><span>FM27 폴더의 <code>BepInEx\\plugins\\SeasonRecapKR</code> · <code>SeasonRecapAI</code> 폴더와 <code>%LOCALAPPDATA%\\Programs\\Yagobi</code> 폴더를 지우면 끝이에요.</span></li>'
    + '<li><b>선택 · 기록까지 모두 지울 때만</b><span>위에 더해 <code>%LOCALAPPDATA%\\Yagobi</code> · <code>SeasonRecapKR</code> 폴더, 문서의 <code>Sports Interactive\\Football Manager 27\\SeasonReviews-KO</code> 폴더, FM27 폴더의 <code>BepInEx\\SeasonRecap-logs</code> 폴더와 <code>BepInEx\\config\\fm27.seasonrecap.ko*.cfg</code> 파일을 지워요. 되돌릴 수 없어요.</span></li>'
    + '</ol><p class="diag-note"><b>남는 항목</b>　FM27 · 세이브 · 다른 모드 · 로고 팩<br><b>BepInEx</b>　다른 모드가 쓰는 경우 남겨 주세요.</p>';
  function openUninstall() {
    var old = document.querySelector('.diag-ov'); if (old) old.remove();
    var host = !!(window.chrome && window.chrome.webview);
    var ov = el('<div class="diag-ov"><div class="diag-box" role="dialog" aria-label="야고비 삭제"><button type="button" class="diag-x" aria-label="닫기">✕</button>'
      + '<h2>🗑️ 야고비 삭제</h2><p class="diag-lead">야고비 프로그램과 FM27 안의 야고비 모드를 지워요. <b>게임과 세이브는 건드리지 않아요.</b></p>'
      + '<div id="unBody">' + (host ? '<ol class="diag-steps">'
        + '<li><b>📦 기록 남기고 지우기 (추천)</b><span>기록 · Y코인 · 카드만 남기고 프로그램 · 설정 · 캐시 · 로그는 모두 지워요. 다시 설치하면 기록부터 이어져요.</span><button type="button" class="diag-go" id="unGo">📦 기록 남기고 지우기</button></li>'
        + '<li><b>🧹 싹 다 지우기</b><span>기록 · Y코인 · 카드 · 시즌 결산까지, 야고비가 만든 파일을 하나도 남김없이 지워요. <b>되돌릴 수 없어요.</b></span><button type="button" class="diag-go ghost" id="unAll">🧹 싹 다 지우기</button></li>'
        + '</ol><p class="diag-note">버튼을 누르면 <b>야고비 설치·관리</b>의 제거 화면이 고른 대로 열리고 야고비 창은 닫혀요. 거기서 한 번 더 확인해요.<br>⚠️ FM27이 켜져 있으면 먼저 꺼 주세요. <button type="button" class="diag-go ghost" id="unNo">취소</button></p>' : UNINSTALL_STEPS) + '</div>'
      + '</div></div>').firstChild;
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); window.yUninstall = null; };
    var onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.querySelector('.diag-x').onclick = close;
    ov.onclick = function (e) { if (e.target === ov) close(); };
    var manual = function (why) { var b = $('unBody'); if (b) b.innerHTML = '<p class="diag-lead">' + why + '</p>' + UNINSTALL_STEPS; };
    if (!host) return;
    $('unNo').onclick = close;
    var go = function (all) {
      var b = $(all ? 'unAll' : 'unGo'); b.disabled = true; b.textContent = '⏳ 여는 중…'; var o = $(all ? 'unGo' : 'unAll'); if (o) o.disabled = true;
      var done = false;
      window.yUninstall = function (r) { done = true; if (r === 'ok') { var x = $('unBody'); if (x) x.innerHTML = '<p class="diag-lead">✅ 삭제 화면을 열었어요. 야고비는 곧 닫혀요.</p>'; } else manual('설치·관리 프로그램을 찾지 못했어요. 아래 삭제 방법을 확인하세요.'); };
      hostMessage(all ? 'app:uninstall:all' : 'app:uninstall');
      setTimeout(function () { if (!done) manual('삭제 화면이 열리지 않아요. 아래 방법을 따라 삭제할 수 있어요.'); }, 4000);
    };
    $('unGo').onclick = function () { go(false); };
    $('unAll').onclick = function () { go(true); };
  }

  function openKeysHelp() {
    var old = document.querySelector('.kh-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov kh-ov"><div class="tw-box kh-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><span class="mn-kick">⌨️ 단축키</span><h2>야고비 단축키</h2><div class="kh-body"></div><style>.kh-box .kh-body :is(small,.kh-note,.kh-tip,.kh-w,.mn-key){font-size:13px!important}.kh-box .kh-body :is(.mn-key.on,.kh-note){background:var(--soft)!important;color:var(--ink)!important;border-color:var(--acc)}</style></div></div>').firstChild;
    document.body.appendChild(ov);
    var listen = null, note = '', body = ov.querySelector('.kh-body');
    var row = function (keys, what, act) { return '<div class="kh-row"><span class="kh-k">' + keys + '</span><span class="kh-w">' + what + '</span>' + (act || '') + '</div>'; };
    var draw = window.__hkDraw = function () {
      var c = menuCfg(), h = hkNow(), menu = menuParts().filter(function (e) { return e.classList.contains('sub') && !e.classList.contains('mn-hide') && menuKeyOf(c, e); });
      var gl = [['move', 'FM 위 창 위치 조정 · 한 번 더 누르면 저장'], ['hide', '경기 화면 패널 잠깐 숨기기 / 다시 보이기']];
      // keys-v6-v1 (Fable 12-12): under 6 the digits 1~6 open the rooms and [ ] step tabs (mod-rooms takes them first) — list those, not the old menu's digits
      var RM = window.YG && YG.mods && YG.mods.rooms, v6k = !!(RM && RM.on && RM.on() && RM.ROOMS);
      var rooms = document.body.classList.contains("yg5") ? Object.values(YG.mods.yg5.rooms).map(function (n,i) { return {key:String(i+1),n:n}; }) : RM && RM.ROOMS;
      if (v6k) menu = menu.filter(function (e) { var mk = String(menuKeyOf(c, e)); return !RM.ROOMS.some(function (r) { return r.key === mk; }); });   // only 1~6 belong to rooms; 7 8 9 0 still open their screens
      body.innerHTML = (v6k ? '<h4>🚪 방 이동 <small>야고비 창에서 · 키 하나</small></h4><div class="kh-grid">' + rooms.map(function (r) { return row('<kbd>' + esc(r.key) + '</kbd>', esc(r.n)); }).join('') + row('<kbd>[</kbd> <kbd>]</kbd>', '방 안에서 이전 · 다음 탭') + '</div>' : '')
        + (menu.length ? '<h4>📌 ' + (v6k ? '화면 바로 가기' : '메뉴 이동') + ' <small>야고비 창에서 · 키 하나</small></h4><div class="kh-grid">' + menu.map(function (e) { return row('<kbd>' + esc(menuKeyOf(c, e)) + '</kbd>', esc((e.querySelector('i') || {}).textContent || '') + ' ' + esc((e.querySelector('span') || e).textContent)); }).join('') + '</div>' : '')
        + (v6k ? '' : '<div class="kh-acts"><button type="button" class="ghost" data-khmenu>🧩 메뉴 단축키 바꾸기</button></div>')
        + '<h4>🌐 다른 창을 보고 있을 때도 <small>FM 포함 · 눌러서 바꾸기</small></h4>'
        + gl.map(function (g) { var on = listen === g[0], tk = h.taken.split(',').indexOf(g[0]) >= 0; return row('<button type="button" class="mn-key' + (on ? ' on' : '') + '" data-khset="' + g[0] + '">' + (on ? '키 누르기…' : esc(h[g[0]])) + '</button>', esc(g[1]) + (tk ? ' <em class="kh-bad">다른 프로그램이 이미 쓰고 있어서 안 돼요. 다른 키로 바꿔 주세요.</em>' : '')); }).join('')
        + (note ? '<p class="kh-note">' + esc(note) + '</p>' : '')
        + '<div class="kh-acts"><button type="button" class="ghost" data-khreset>↺ 기본값 (' + HK_DEF.move + ' · ' + HK_DEF.hide + ')</button></div>'
        + '<h4>🎮 FM 창에서만 <small>경기 화면 등 · 눌러서 바꾸기</small></h4>' + row('<button type="button" class="mn-key' + (listen === 'ig' ? ' on' : '') + '" data-khset="ig">' + (listen === 'ig' ? '키 누르기…' : esc(state.igKey || 'Ctrl+F6')) + '</button>', '시즌 결산 창 열기 · 설정(⚙️) → 게임 안 결산 창에서 켜고 끄기')
        + '<div class="kh-acts"><button type="button" class="ghost" data-khigreset>↺ 게임 안 기본값 (Ctrl+F6)</button></div>'
        + row('<kbd>F8</kbd>', '야고비 창에서 비서 10분 조용히 · 다시 누르면 해제')
        + '<h4>🖱️ 그 밖에</h4>' + row('<kbd>?</kbd>', '이 단축키 창') + row('<kbd>F1</kbd>', '❓ 도움말 · 자주 묻는 질문', '<button type="button" class="ghost" data-khhelp>열기</button>') + row('<kbd>Esc</kbd>', '열린 팝업 닫기') + row('<kbd>Alt</kbd> + 끌기', '경기 화면 패널 옮기기') + row('<kbd>Alt</kbd> + 오른쪽 클릭', '경기 화면 패널 설정')
        + '<p class="kh-tip">' + (window.chrome && window.chrome.webview ? '바꾼 키는 바로 적용되고 다음에 켜도 그대로예요.' : '어디서나 쓰는 키는 Yagobi 프로그램 안에서 열었을 때만 바꿀 수 있어요.') + '</p>';
    };
    draw();
    try { fetch('/api/ingame').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.key && !/^off$/i.test(j.key)) { state.igKey = j.key; draw(); } }).catch(function () { }); } catch (e) { }
    // v5.19: the in-game key lives in the mod's config; /api/ingame?key= changes it and the game picks it up at once.
    var hkSame = function (a, b) { var n = function (x) { return String(x || '').toUpperCase().split('+').map(function (p) { return p.trim(); }).sort().join('+'); }; return !!a && n(a) === n(b); };
    var igSend = function (k) {
      fetch('/api/ingame?key=' + encodeURIComponent(k), { method: 'POST' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (j && j.key) { state.igKey = j.key; note = hkSame(j.key, k) ? '게임 안 키를 ' + j.key + '로 바꿨어요. 바로 적용돼요.' : '그 키는 쓸 수 없어서 ' + j.key + '로 두었어요.'; }
        else note = '게임이 꺼져 있어서 못 바꿨어요. FM을 켠 뒤에 다시 해 주세요.';
        draw();
      }).catch(function () { note = '게임이 꺼져 있어서 못 바꿨어요. FM을 켠 뒤에 다시 해 주세요.'; draw(); });
    };
    var send = function (move, hide) { var h = hkNow(); saveJson('yagobi.hotkeys', { move: move, hide: hide, taken: h.taken }); if (!hostMessage('hotkeys:set:' + move + '|' + hide)) note = 'Yagobi 프로그램 밖이라 저장만 해 뒀어요.'; draw(); };
    var close = function () { window.__hkDraw = null; ov.remove(); document.removeEventListener('keydown', onKey, true); }, onKey = function (e) {
      if (listen) {
        e.preventDefault(); e.stopPropagation();
        if (e.key === 'Escape') { listen = null; note = ''; return draw(); }
        if (/^(Control|Alt|Shift|Meta)$/.test(e.key)) return;
        var k = hkFrom(e); if (!k) { note = 'Ctrl이나 Alt를 누른 채로 글자 · 숫자 · F1~F12 중 하나를 눌러 주세요.'; return draw(); }
        var h = hkNow(), mine = listen, other = mine === 'move' ? 'hide' : 'move'; listen = null;
        if (mine === 'ig') {
          if (hkSame(k, h.move) || hkSame(k, h.hide)) { note = k + '는 어디서나 쓰는 키라서 게임 안 키로 쓸 수 없어요.'; return draw(); }
          if (hkSame(k, 'Ctrl+F11')) { note = 'Ctrl+F11은 결산 파일 만들기 키라서 쓸 수 없어요.'; return draw(); }
          return igSend(k);
        }
        if (hkSame(k, state.igKey || 'Ctrl+F6')) { note = k + '는 게임 안 결산 창 키라서 쓸 수 없어요.'; return draw(); }
        var nv = { move: h.move, hide: h.hide }; note = '';
        if (h[other] === k) { nv[other] = h[mine]; note = k + '는 다른 단축키가 쓰던 키라서 서로 바꿨어요.'; }
        nv[mine] = k; return send(nv.move, nv.hide);
      }
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey, true);
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      var b;
      if ((b = e.target.closest('[data-khset]'))) { listen = b.getAttribute('data-khset'); note = 'Ctrl이나 Alt를 누른 채로 키를 누르세요 · Esc = 취소'; return draw(); }
      if (e.target.closest('[data-khigreset]')) { listen = null; return igSend('Ctrl+F6'); }
      if (e.target.closest('[data-khreset]')) { note = '기본값으로 되돌렸어요.'; return send(HK_DEF.move, HK_DEF.hide); }
      if (e.target.closest('[data-khmenu]')) { close(); openMenuEdit(); }
      if (e.target.closest('[data-khhelp]')) { close(); openHelp(); }
    };
  }

  return { openBackup, openUninstall, openKeysHelp };
  };
})();
