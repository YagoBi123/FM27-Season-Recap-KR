/* Yagobi v5.17 — 🔌 플러그인 점검: the BepInEx plugins folder and this session's BepInEx log, read by the mod.
   A badge per plugin (정상 · 경고 · 오류 · 꺼짐), notes from the log, and one-click off/on (after a confirm).
   Turning a plugin off renames its DLL to .dll.off; it takes effect the next time FM27 starts. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  function grade(p) {
    if (p.off) return ['off', '꺼짐', '⏸️'];
    if (p.errors > 0) return ['err', '오류', '⛔'];
    if (p.warnings > 0 || (p.notes || []).length) return ['warn', '경고', '⚠️'];
    if (!p.loaded) return ['idle', '확인 안 됨', '❔'];
    return ['ok', '정상', '✅'];
  }
  function draw(box, S) {
    if (!S || !S.ok) {
      box.innerHTML = '<p class="pc-empty"' + (S && S.error ? ' title="' + esc(S.error) + '"' : '') +
        '>플러그인 진단 자료를 받지 못했어요. FM 연결 상태는 메인 화면 위쪽에서 따로 확인해 주세요.</p>';
      return;
    }
    var L = (S.plugins || []).map(function (p) { p.g = grade(p); return p; });
    var order = { err: 0, warn: 1, idle: 2, off: 3, ok: 4 };
    L.sort(function (a, b) { return order[a.g[0]] - order[b.g[0]] || String(a.file).localeCompare(String(b.file)); });
    var cnt = function (k) { return L.filter(function (p) { return p.g[0] === k; }).length; };
    var head = '<div class="pc-sum"><span class="ok"><b>' + cnt('ok') + '</b>정상</span><span class="warn"><b>' + cnt('warn') + '</b>경고</span><span class="err"><b>' + cnt('err') + '</b>오류</span><span class="off"><b>' + cnt('off') + '</b>꺼짐</span><span class="idle"><b>' + cnt('idle') + '</b>확인 안 됨</span></div>';
    var rows = L.map(function (p) {
      return '<div class="pc-row ' + p.g[0] + '"><span class="pc-badge">' + p.g[2] + ' ' + p.g[1] + '</span><div class="pc-main"><b>' + esc(p.name) + (p.self ? ' <em>야고비</em>' : '') + '</b><small>' + esc(p.file) + (p.version ? ' · v' + esc(p.version) : '') + (p.product && p.product !== p.name ? ' · ' + esc(p.product) : '') + '</small>'
        + ((p.notes || []).length ? '<ul>' + p.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') + '</div>'
        + (p.self ? '<span class="pc-self">항상 켜짐</span>' : '<button type="button" class="ghost pc-tg" data-pctg="' + esc(p.file) + '" data-off="' + (p.off ? 1 : 0) + '">' + (p.off ? '다시 켜기' : '끄기') + '</button>') + '</div>';
    }).join('');
    var probs = (S.problems || []).length ? '<details class="pc-probs"><summary>로그에 남은 로딩 문제 ' + S.problems.length + '줄</summary>' + S.problems.map(function (x) { return '<code>' + esc(x) + '</code>'; }).join('') + '</details>' : '';
    box.innerHTML = !rows ? '<p class="pc-empty">plugins 폴더에서 플러그인을 찾지 못했어요.</p>' + probs
      : head + (S.logFound ? '' : '<p class="pc-note">BepInEx 로그가 없어 실행 상태 대신 파일 목록만 보여 드려요.</p>') + '<div class="pc-list">' + rows + '</div>' + probs
      + '<p class="pc-note">변경 사항은 FM27을 재시작하면 적용돼요. 끌 때는 파일명 끝에 .off를 붙여 파일을 보존해요.</p>';
    var dot = document.querySelector('#plugBtn .plug-dot'); if (dot) { var bad = cnt('err'), w = cnt('warn'); dot.hidden = !(bad || w); dot.className = 'plug-dot ' + (bad ? 'err' : 'warn'); }
  }
  function load(box) {
    box.innerHTML = '<p class="pc-empty">읽는 중…</p>';
    fetch('/api/plugins', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (S) { draw(box, S); }).catch(function () { draw(box, null); });
  }
  function open() {
    var old = document.querySelector('.pc-ov'); if (old) old.remove();
    if (Y.loadMod && !(Y.matchOn && Y.matchOn())) Y.loadMod('gx7');
    var ov = Y.el('<div class="tw-ov pc-ov"><div class="tw-box pc-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><span class="cb-kicker">플러그인 점검</span><h2>BepInEx 플러그인 상태</h2><div class="pc-body"></div><div class="sum-acts"><button type="button" class="ghost" data-pcre="1">↻ 다시 읽기</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var box = ov.querySelector('.pc-body'); load(box);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.tw-x')) { close(); return; }
      if (e.target.closest('[data-pcre]')) { load(box); return; }
      var b = e.target.closest('[data-pctg]'); if (!b) return;
      var file = b.getAttribute('data-pctg'), off = b.getAttribute('data-off') === '1';
      if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.classList.add('sure'); b.textContent = off ? '정말 켤까요?' : '정말 끌까요?'; setTimeout(function () { if (b.isConnected && b.getAttribute('data-sure') === '1') { b.removeAttribute('data-sure'); b.classList.remove('sure'); b.textContent = off ? '다시 켜기' : '끄기'; } }, 4000); return; }
      b.disabled = true;
      fetch('/api/plugins/toggle', { method: 'POST', body: file }).then(function (r) { return r.json(); }).then(function (R) {
        if (R && R.ok) { Y.toast('🔌', R.off ? '플러그인을 껐어요' : '플러그인을 켜도록 설정했어요', 'FM27을 다시 켜면 적용돼요.'); load(box); }
        else { b.disabled = false; Y.toast('⚠️', '플러그인 상태를 바꾸지 못했어요', (R && R.error) || ''); }
      }).catch(function () { b.disabled = false; Y.toast('⚠️', '플러그인 상태를 바꾸지 못했어요', 'FM27이 켜져 있는지 확인해 주세요.'); });
    });
  }
  // A quiet check once per session: a dot on the button when something is wrong.
  setTimeout(function () { fetch('/api/plugins', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (S) { if (!S || !S.ok) return; var bad = 0, w = 0; (S.plugins || []).forEach(function (p) { var g = grade(p)[0]; if (g === 'err') bad++; else if (g === 'warn') w++; }); var dot = document.querySelector('#plugBtn .plug-dot'); if (dot && (bad || w)) { dot.hidden = false; dot.className = 'plug-dot ' + (bad ? 'err' : 'warn'); } }).catch(function () { }); }, 100);
  Y.mods.plugins = { open: open };
})();
