/* Yagobi — 🖼️ 얼굴 팩 폴더 (mod-facepack.js, face-dir-v1, 6.1). Loaded only from ⚙️ 설정 › 도움 · 문제 해결 or the ❓ 도움말
   answer "선수 사진 · 구단 로고가 안 나와요". Nothing runs at start. One small window: which folder, how many pictures,
   [폴더 고르기] / [연결 끊기]. Yagobi.exe shows the Windows folder dialog and writes %LOCALAPPDATA%\Yagobi\facepack.txt;
   the game mod reads it on every artwork load, so no FM restart. Packs in the FM27 문서 graphics folder need nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, F = { ov: null, st: null };
  function host() { try { return !!(window.chrome && window.chrome.webview); } catch (e) { return false; } }
  function send(m) { try { window.chrome.webview.postMessage(m); return true; } catch (e) { return false; } }
  function css() {
    if (document.getElementById('fp-css')) return;
    var s = document.createElement('style'); s.id = 'fp-css';
    s.textContent = ''
      + '.tw-box.fp-box{width:min(520px,100%);padding:22px 24px 18px;display:block}.fp-box>*+*{margin-top:12px}'   /* block + under 560px: pop-fix-v1 leaves a small box at its own height */
      + '.fp-box .fp-hd{display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:2px;padding-right:44px}.fp-hd h2{margin:0;font-size:20px;color:var(--ink)}'
      + '.fp-kick{color:rgba(var(--acc-rgb),1);font-size:12px;font-weight:800}.fp-hd small{color:var(--muted);font-size:13px;line-height:1.5}'
      + '.fp-card{border:1px solid var(--line);border-radius:12px;background:var(--soft);padding:12px 14px;display:flex;flex-direction:column;gap:6px}'
      + '.fp-lab{color:var(--muted);font-size:12px;font-weight:700}.fp-path{color:var(--ink);font-size:13px;font-family:ui-monospace,Consolas,monospace;overflow-wrap:anywhere}'
      + '.fp-num{display:flex;gap:14px;flex-wrap:wrap}.fp-num b{font-size:22px;color:var(--ink);font-variant-numeric:tabular-nums}.fp-num span{color:var(--muted);font-size:12px;margin-left:4px}'
      + '.fp-warn{color:var(--ink);font-size:13px;padding:7px 10px;border-radius:8px;background:rgba(var(--uic2_15_1r, 230, 160, 40), .16);border:1px solid rgba(var(--uic2_15_1r, 230, 160, 40), .5)}'
      + '.fp-box .fp-btns{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.fp-box .fp-btns button{margin:0;width:auto;flex:0 0 auto;display:inline-flex;align-items:center;padding:8px 14px;border-radius:9px;border:1px solid var(--line);background:transparent;color:var(--ink);font:inherit;font-size:13px;font-weight:700;cursor:pointer}'
      + '.fp-btns .fp-go{border-color:rgba(var(--acc-rgb),.8);background:rgba(var(--acc-rgb),.18)}.fp-btns .fp-go:hover{background:rgba(var(--acc-rgb),.3)}'
      + '.fp-btns button:disabled{opacity:.5;cursor:default}.fp-note{color:var(--muted);font-size:12px;line-height:1.5;margin:0}';
    document.head.appendChild(s);
  }
  function num(n) { try { return Number(n || 0).toLocaleString('ko-KR'); } catch (e) { return String(n || 0); } }
  function draw() {
    if (!F.ov) return;
    var s = F.st, c = F.ov.querySelector('.fp-card'), ok = host(), h;
    if (!ok) h = '<span class="fp-lab">지금 상태</span><div class="fp-warn">폴더 고르기는 야고비 창(바탕화면 Yagobi 아이콘)에서만 돼요.</div>';
    else if (!s) h = '<span class="fp-lab">지금 상태</span><div class="fp-path">확인하는 중…</div>';
    else if (!s.path) h = '<span class="fp-lab">고른 폴더</span><div class="fp-path">없음 · FM27 문서 폴더(graphics)의 팩만 읽어요</div>';
    else {
      h = '<span class="fp-lab">고른 폴더</span><div class="fp-path">' + esc(s.path) + '</div>';
      if (s.exists === false) h += '<div class="fp-warn">이 폴더를 찾을 수 없어요. 드라이브가 빠졌거나 폴더가 옮겨졌어요. 다시 골라 주세요.</div>';
      else if (s.counting) h += '<div class="fp-num"><div><b>…</b><span>사진 세는 중</span></div></div>';
      else {
        h += '<div class="fp-num"><div><b>' + num(s.pics) + (s.pics >= 300000 ? '+' : '') + '</b><span>장</span></div><div><b>' + num(s.xml) + '</b><span>config.xml</span></div></div>';
        if (!s.pics) h += '<div class="fp-warn">이 폴더엔 사진이 없어요. 얼굴 팩을 푼 폴더(보통 이름에 faces)를 골랐는지 확인해 주세요.</div>';
      }
    }
    c.innerHTML = h;
    F.ov.querySelector('[data-fp="pick"]').disabled = !ok;
    var clr = F.ov.querySelector('[data-fp="clear"]'); clr.hidden = !(ok && s && s.path);
  }
  function close() { if (!F.ov) return; F.ov.remove(); F.ov = null; window.__facePack = null; document.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape' && F.ov) { e.preventDefault(); e.stopPropagation(); close(); } }
  function open() {
    css(); close(); F.st = null;
    var ov = Y.el('<div class="tw-ov fp-ov"><div class="tw-box fp-box" role="dialog" aria-label="얼굴 팩 폴더"><button type="button" class="tw-x" aria-label="닫기">✕</button>'
      + '<div class="fp-hd"><span class="fp-kick">🖼️ 선수 얼굴</span><h2>얼굴 팩 폴더</h2><small>FM27 문서 폴더(graphics)에 깐 얼굴 팩은 저절로 읽어요. 다른 드라이브나 다른 곳에 깔았을 때만 골라 주세요.</small></div>'
      + '<div class="fp-card"></div>'
      + '<div class="fp-btns"><button type="button" class="fp-go" data-fp="pick">📁 폴더 고르기</button><button type="button" data-fp="clear" hidden>연결 끊기</button></div>'
      + '<p class="fp-note">고른 폴더 안쪽 폴더도 전부 읽어요. 파일 이름이 선수 번호가 아니어도 config.xml을 따라 찾아요. FM을 다시 켤 필요 없이 다음에 새로 읽을 때부터 사진이 나와요.</p></div></div>').firstChild;
    document.body.appendChild(ov); F.ov = ov;
    window.__facePack = function (st) { F.st = st || { path: null }; draw(); };
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      var b = e.target.closest('[data-fp]'); if (!b || b.disabled) return;
      if (b.getAttribute('data-fp') === 'pick') send('face:pick');
      else { F.st = { path: null }; draw(); send('face:clear'); }
    });
    document.addEventListener('keydown', onKey, true);
    draw();
    if (host()) send('face:get');
  }
  Y.mods.facepack = { open: open, close: close };
})();
