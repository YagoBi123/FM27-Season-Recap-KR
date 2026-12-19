/* Yagobi — 🐞 오류 신고 (mod-feedback.js), loaded by app.js when the top bar's 🐞 오류 신고 button (or 도구 › 오류 신고,
   설정 › 정보 · 도구, the stuck screen) is pressed.
   rpt-v1 (jacob 2026-12-05 "오류 신고 버튼 한 번에"): with the new Yagobi.exe (window.__yagobiReport) one press makes the
   zip in 문서\야고비 오류 신고 (Yagobi.exe makes it, so it works with FM27 off or crashed), shows it in Explorer and opens
   the GitHub bug form filled in (version, FM version, edition, what was written). The rest of this note is the older
   path, used with an old Yagobi.exe or in a browser:
   One press of 📨 보내기 makes one zip with:
   - a capture of the Yagobi screen as it was (Yagobi.exe takes it; this popup is hidden for that moment),
   - what was written and the kind (버그 / 불편 / 아이디어), the screen facts and the recent steps and errors,
   - the mod, Yagobi and install logs (the same set as 🧰 문제 보고).
   The game mod writes it to BepInEx\SeasonRecap-logs\feedback (the newest 30 are kept) and takes personal data out first:
   the Windows user and PC name, e-mail addresses and anything shaped like an API key or token. Nothing leaves the PC by
   itself: "GitHub 양식 열기" opens a filled-in issue form and the folder, and the person drops the zip in. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var ISSUE = 'https://github.com/YagoBi123/FM27-Season-Recap-KR/issues/new';
  var KINDS = [['bug', '🐞', '버그'], ['ux', '😣', '불편해요'], ['idea', '💡', '아이디어']];
  var F = { pop: null, kind: 'bug', anchor: null, last: null, shotWait: null };
  function host() { return !!(window.chrome && window.chrome.webview); }
  function hostShot() { return host() && !!window.__yagobiShell; }
  function ver() { try { var d = Y.data() || {}, v = d.mod && (d.mod.version || d.mod); return typeof v === 'string' ? v : ''; } catch (e) { return ''; } }

  function close() { if (F.busy && F.mk) return; closeNow(); }
  function closeNow() { if (F.pop) { F.pop.close(); F.pop.remove(); F.pop = null; } document.removeEventListener('keydown', onKey, true); if (F.anchor) F.anchor.classList.remove('on'); }
  function onKey(e) { if (e.key === 'Escape' && F.pop) { e.stopPropagation(); close(); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && F.pop && F.pop.querySelector('#fbSend')) { e.preventDefault(); send(); } }
  function onOut(e) {
    if (!F.pop || F.busy || e.target !== F.pop) return;
    var rect = F.pop.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) close();
  }

  function check(note, ok, shot) {
    return '<div class="fb-check" role="status"><b>' + (ok ? 'GitHub에 직접 첨부해 주세요' : '첨부할 파일 없음') +
      '</b> · ' + (ok && shot ? '캡처 포함' : '캡처 없음') + '<br>설명　' + esc(note || '입력하지 않음') + '</div>';
  }

  function open(anchor) {
    if (F.pop) { if (F.busy) return; closeNow(); return; }
    F.anchor = anchor || document.getElementById('fbBtn'); if (F.anchor) F.anchor.classList.add('on');
    var p = document.createElement('dialog'); p.className = 'fb-pop';
    p.oncancel = function (e) { e.preventDefault(); close(); };
    p.style.cssText = 'inset:0;margin:auto;color:inherit;max-height:calc(100vh - 24px);overflow:auto;overflow-wrap:anywhere';
    if (!document.getElementById('fbModalStyle')) {
      var css = document.createElement('style'); css.id = 'fbModalStyle';
      css.textContent = 'dialog.fb-pop::backdrop{background:rgba(7,14,24,.67)}dialog.fb-pop[style*="visibility: hidden"]::backdrop{background:transparent}dialog.fb-pop::before{display:none}dialog.fb-pop :is(.fb-lead,.fb-note,.fb-opt em,kbd,.fb-done em,.fb-how,.fb-check){font-size:13px;line-height:1.45;white-space:normal}dialog.fb-pop :is(.fb-opt,.fb-done b,.fb-kinds button,.fb-lead code,.fb-send,.fb-ghost){font-size:13px}dialog.fb-pop .fb-send{background:#f0bc52!important;color:#211802!important}dialog.fb-pop .fb-send kbd{opacity:1}dialog.fb-pop .fb-done b{white-space:normal;overflow-wrap:anywhere}dialog.fb-pop .fb-check{white-space:pre-wrap;max-height:7em;overflow:auto}';
      document.head.appendChild(css);
    } p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', '오류 신고');
    var mk = mkOk();
    p.innerHTML = '<div class="fb-hd"><b>🐞 오류 신고 · 의견 보내기</b><button type="button" class="fb-x" aria-label="닫기">✕</button></div>'
      + '<div class="fb-kinds" role="radiogroup">' + KINDS.map(function (k) { return '<button type="button" role="radio" data-k="' + k[0] + '" aria-checked="' + (F.kind === k[0]) + '" class="' + (F.kind === k[0] ? 'on' : '') + '"><i>' + k[1] + '</i>' + k[2] + '</button>'; }).join('') + '</div>'
      + '<textarea id="fbNote" maxlength="1500" rows="3" placeholder="무슨 일이 있었나요? 한 줄이면 충분해요 (비워도 돼요)"></textarea>'
      + (mk ? '<ol class="fb-how"><li>📦 기록 파일을 <b>문서 › 야고비 오류 신고</b>에 만들어요</li><li>📂 그 폴더와 🐙 GitHub 신고 양식이 같이 열려요</li><li>🖱️ 파일을 양식 맨 아래 칸에 끌어다 놓고 <b>Create</b>를 누르면 끝</li></ol>' : '<p class="fb-note">먼저 이 PC에 신고 파일을 만들어요. 다음 화면에서 GitHub 양식을 열고 파일을 첨부해 직접 등록해 주세요.</p>')
      + '<label class="fb-opt"><input type="checkbox" id="fbShot"' + (hostShot() ? ' checked' : ' disabled') + '> 📸 지금 화면 캡처 넣기' + (hostShot() ? '' : ' <em>(야고비 프로그램에서만)</em>') + '</label>'
      + '<button type="button" class="fb-send" id="fbSend">' + (mk ? '📨 신고 파일 만들고 GitHub 열기' : '📦 신고 파일 만들기') + ' <kbd>Ctrl+Enter</kbd></button>'
      + '<p class="fb-note">🔒 세이브 · 계정 · AI 키는 안 넣고, 사용자 이름 · PC 이름 · 이메일은 가려요. 캡처는 야고비 창만.' + (mk ? ' 신고 파일은 자동으로 전송되지 않아요.' : '') + '</p>';
    document.body.appendChild(p); F.pop = p; p.showModal();
    p.querySelector('.fb-x').onclick = close;
    p.querySelector('.fb-kinds').onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; F.kind = b.getAttribute('data-k'); [].forEach.call(this.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); };
    p.querySelector('#fbSend').onclick = send;
    document.addEventListener('keydown', onKey, true); p.addEventListener('click', onOut);
    setTimeout(function () { var t = p.querySelector('#fbNote'); if (t) t.focus(); }, 30);
  }

  function mkOk() { return host() && !!window.__yagobiReport; }
  // Yagobi.exe answers "fb:shot:<id>" with yFbShot('<id>', 'ok' | 'no') once the PNG is written.
  window.yFbShot = function (id, r) { if (F.shotWait && F.shotWait.id === id) { var f = F.shotWait.cb; F.shotWait = null; f(r === 'ok'); } };
  function shoot(id, cb) {
    var done = false, fin = function (ok) { if (done) return; done = true; if (F.pop) F.pop.style.visibility = ''; cb(ok); };
    if (F.pop) F.pop.style.visibility = 'hidden';
    if (F.anchor) F.anchor.classList.remove('on');
    F.shotWait = { id: id, cb: fin };
    // two frames, so the hidden popup is really off the screen before the capture
    requestAnimationFrame(function () { requestAnimationFrame(function () { try { window.chrome.webview.postMessage('fb:shot:' + id); } catch (e) { fin(false); } }); });
    setTimeout(function () { if (F.shotWait && F.shotWait.id === id) F.shotWait = null; fin(false); }, 4000);
  }

  function body(id, shot, note) {
    var d = {}; try { d = Y.data() || {}; } catch (e) { }
    var o = { id: id, kind: F.kind, note: note, shot: shot ? id : '', ver: ver(), view: '', page: '' };
    try { o.view = document.querySelector('.side .on, .nav .on') ? (document.querySelector('.side .on, .nav .on').textContent || '').trim().slice(0, 40) : ''; } catch (e) { }
    var page = ''; try { page = Y.store.diagPage(); } catch (e) { }
    try { var z = Y.store.sjSize(); page += '\n\n[저장 공간]\n' + z.kb + ' KB / 약 10240 KB · ' + z.top.slice(0, 5).join(', '); } catch (e) { }
    o.page = page;
    // the game mod reads at most 32 KB of a request
    var s = JSON.stringify(o); while (new Blob([s]).size > 30000 && o.page.length > 1000) { o.page = o.page.slice(Math.floor(o.page.length / 4)); s = JSON.stringify(o); }
    return s;
  }
  function issueUrl(r, note) {
    var k = KINDS.filter(function (x) { return x[0] === F.kind; })[0] || KINDS[0];
    var t = '[' + k[2] + '] ' + (note.split('\n')[0] || '피드백').slice(0, 60);
    var b = (note || '(내용 없음)') + '\n\n---\n📎 ' + (r && r.name ? '`' + r.name + '` 파일을 이 칸에 끌어다 놓아 주세요 (방금 열린 폴더에 있어요).' : '') + '\n야고비 ' + ver() + ' · ' + window.innerWidth + 'x' + window.innerHeight;
    return ISSUE + '?labels=' + encodeURIComponent(F.kind === 'idea' ? 'enhancement' : 'bug') + '&title=' + encodeURIComponent(t) + '&body=' + encodeURIComponent(b);
  }
  function result(ok, r, note, why) {
    if (!F.pop) return;
    var p = F.pop, k = KINDS.filter(function (x) { return x[0] === F.kind; })[0] || KINDS[0];
    p.innerHTML = '<div class="fb-hd"><b>' + (ok ? '✅ 피드백을 담았어요' : '⚠️ 신고용 압축 파일을 만들지 못했어요') + '</b><button type="button" class="fb-x" aria-label="닫기">✕</button></div>'
      + (ok ? '<div class="fb-done"><i>' + k[1] + '</i><span><b>' + esc(r.name || '파일명 미확인') + '</b><em>' + (r.shot ? '화면 캡처 · ' : '') + '기록 · 설정이 들어 있어요 · 개인 정보는 뺐어요</em></span></div>'
        + '<p class="fb-lead">야고비 기록 폴더의 <code>feedback</code>에 파일을 저장했어요. 아래 버튼으로 GitHub 신고 양식을 열고 파일을 끌어다 놓아 주세요.</p>'
        : '<p class="fb-lead">' + esc(why) + '</p>')
      + check(note, !!(r && r.ok), r && r.shot)
      + '<div class="fb-acts"><button type="button" class="fb-send" id="fbGh">🐙 GitHub 양식 열기</button>' + (ok ? '<button type="button" class="fb-ghost" id="fbFolder">📂 폴더 열기</button>' : '<button type="button" class="fb-ghost" id="fbAgain">↻ 신고 파일 다시 만들기</button>') + '</div>';
    p.querySelector('.fb-x').onclick = close;
    p.querySelector('#fbGh').onclick = function () { if (ok) openFolder(); window.open(issueUrl(ok ? r : null, note), '_blank'); };
    if (ok) p.querySelector('#fbFolder').onclick = openFolder; else p.querySelector('#fbAgain').onclick = function () { close(); open(F.anchor); var t = F.pop && F.pop.querySelector('#fbNote'); if (t) t.value = note; };
    p.querySelector('.fb-x').focus();
  }
  function openFolder() { try { fetch('/api/diag/feedback/open', { method: 'POST', cache: 'no-store', body: '' }).catch(function () { }); } catch (e) { } }

  function send() {
    if (!F.pop || F.busy) return;
    var note = (F.pop.querySelector('#fbNote').value || '').trim(), wantShot = F.pop.querySelector('#fbShot').checked && hostShot();
    var b = F.pop.querySelector('#fbSend'); F.busy = true;
    [].forEach.call(F.pop.querySelectorAll('.fb-kinds button, textarea, input'), function (el) { el.disabled = true; }); b.disabled = true; b.textContent = '⏳ 담는 중…';
    var id = 'fb' + Date.now().toString(36);
    var post = function (shot) {
      if (F.anchor) F.anchor.classList.add('on');
      Y.api('/api/diag/feedback', { method: 'POST', body: body(id, shot, note) }).then(function (r) {
        F.busy = false; if (!r || !r.ok) throw new Error('fail');
        F.last = r; result(true, r, note);
        try { Y.store.sjLog && fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[feedback] ' + F.kind + ' ' + r.name + (r.shot ? ' +shot' : '') }).catch(function () { }); } catch (e) { }
      }).catch(function (e) {
        F.busy = false;
        result(false, null, note, String(e && e.message) === '404' ? '설치된 모드가 오래돼 신고 파일을 만들지 못했어요. 야고비를 업데이트하거나 GitHub 양식에 상황과 캡처를 첨부해 주세요.' : 'FM27이 응답하지 않아 기록을 압축하지 못했어요. 실행 상태를 확인하고 다시 시도하거나 GitHub 양식에 직접 적어 주세요.');
      });
    };
    if (mkOk()) return make(note, wantShot);
    if (wantShot) shoot(id, post); else post(false);
  }

  // rpt-v1: Yagobi.exe takes the capture (yFbShot('mk') = taken, the popup comes back), makes the zip, opens the folder and
  // the form, and answers yFbMade({ok, name, shown, shot, dump, count, why}). No answer in 25 s: the older path.
  function make(note, wantShot) {
    F.mk = 1;
    var view = ''; try { view = document.querySelector('.side .on, .nav .on') ? (document.querySelector('.side .on, .nav .on').textContent || '').trim().slice(0, 40) : ''; } catch (e) { }
    var page = ''; try { page = JSON.parse(body('', false, '')).page || ''; } catch (e) { }
    var done = false, show = function () { if (F.pop) F.pop.style.visibility = ''; };
    window.yFbMade = function (r) {
      if (done) return; done = true; show(); F.busy = false; F.mk = 0;
      try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[report] ' + F.kind + ' ' + (r && r.ok ? r.name : 'fail') }).catch(function () { }); } catch (e) { }
      made(r || {}, note);
    };
    if (wantShot) { if (F.pop) F.pop.style.visibility = 'hidden'; if (F.anchor) F.anchor.classList.remove('on'); }
    F.shotWait = { id: 'mk', cb: show };
    var msg = [F.kind, 'app', wantShot ? '1' : '0', view.replace(/\u001f/g, ' '), note.replace(/\u001f/g, ' '), page.replace(/\u001f/g, ' ')].join('\u001f');
    requestAnimationFrame(function () { requestAnimationFrame(function () { try { window.chrome.webview.postMessage('fb:make:' + msg); } catch (e) { window.yFbMade({ ok: false, why: '야고비 프로그램에 닿지 않았어요' }); } }); });
    setTimeout(function () { show(); }, 4000);
    setTimeout(function () { if (done) return; done = true; F.busy = false; F.mk = 0; var id = 'fb' + Date.now().toString(36); Y.api('/api/diag/feedback', { method: 'POST', body: body(id, false, note) }).then(function (r) { if (!r || !r.ok) throw 0; result(true, r, note); }).catch(function () { result(false, null, note, '신고 파일을 만들지 못했어요. 아래에서 GitHub 양식을 열면 파일 없이도 신고할 수 있어요.'); }); }, 25000);
  }
  function made(r, note) {
    if (!F.pop) return;
    var p = F.pop, k = KINDS.filter(function (x) { return x[0] === F.kind; })[0] || KINDS[0];
    p.innerHTML = '<div class="fb-hd"><b>' + (r.ok ? '✅ 신고 파일을 만들었어요' : '⚠️ 파일을 만들지 못했어요') + '</b><button type="button" class="fb-x" aria-label="닫기">✕</button></div>'
      + (r.ok ? '<div class="fb-done"><i>' + k[1] + '</i><span><b title="' + esc(r.shown || '') + '">' + esc(r.name || '파일명 미확인') + '</b><em>문서 › 야고비 오류 신고 · ' + (r.shot ? '화면 캡처 · ' : '') + (r.dump ? '충돌 기록 · ' : '') + '기록 ' + (r.count || 0) + '개 · 개인 정보는 가렸어요</em></span></div>'
        + '<p class="fb-lead">폴더와 GitHub 양식을 열었어요. 양식에 무슨 일이 있었는지 적고, <b>맨 아래 칸에 이 파일을 끌어다 놓은 뒤 Create</b>를 누르면 끝이에요. GitHub 계정이 없으면 무료로 만들 수 있어요.</p>'
        : '<p class="fb-lead">' + esc(r.why || '파일을 만들지 못했어요') + '. GitHub 양식은 열어 뒀어요. 무슨 일이 있었는지만 적어 주셔도 큰 도움이 돼요.</p>')
      + check(note, !!(r && r.ok), r && r.shot)
      + '<div class="fb-acts"><button type="button" class="fb-send" id="fbGh">🐙 양식 다시 열기</button><button type="button" class="fb-ghost" id="fbFolder">📂 파일 위치</button></div>';
    p.querySelector('.fb-x').onclick = closeNow;
    p.querySelector('#fbGh').onclick = function () { try { window.chrome.webview.postMessage('fb:issue'); } catch (e) { } };
    p.querySelector('#fbFolder').onclick = function () { try { window.chrome.webview.postMessage('fb:reveal'); } catch (e) { } };
    p.querySelector('.fb-x').focus();
  }

  window.YG.mods.feedback = { open: open, close: closeNow };
})();
