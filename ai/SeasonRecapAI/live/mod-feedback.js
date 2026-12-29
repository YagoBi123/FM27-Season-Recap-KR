/* Public feedback includes IndexedDB totals. A separate private backup is opt-in. */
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
  function closeNow() { if (F.pop) { F.pop.remove(); F.pop = null; } document.removeEventListener('keydown', onKey, true); document.removeEventListener('mousedown', onOut, true); if (F.anchor) F.anchor.classList.remove('on'); }
  function onKey(e) { if (e.key === 'Escape' && F.pop) { e.stopPropagation(); close(); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && F.pop && F.pop.querySelector('#fbSend')) { e.preventDefault(); send(); } }
  function onOut(e) { if (F.pop && !F.pop.contains(e.target) && !(F.anchor && F.anchor.contains(e.target)) && !F.busy) close(); }
  function place() {
    if (!F.pop || !F.anchor) return;
    var r = F.anchor.getBoundingClientRect(), w = F.pop.offsetWidth || 360;
    F.pop.classList.toggle('fb-free', !r.width);   // the anchor is hidden (mini mode, stuck screen): centred near the top
    if (!r.width) { F.pop.style.top = '72px'; F.pop.style.left = Math.round(Math.max(8, (window.innerWidth - w) / 2)) + 'px'; return; }
    F.pop.style.top = Math.round(r.bottom + 8) + 'px';
    F.pop.style.left = Math.round(Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2))) + 'px';
  }

  function open(anchor) {
    if (F.pop) { if (F.busy) return; closeNow(); return; }
    F.anchor = anchor || document.getElementById('fbBtn'); if (F.anchor) F.anchor.classList.add('on');
    var p = document.createElement('div'); p.className = 'fb-pop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', '오류 신고');
    var mk = mkOk();
    p.innerHTML = '<div class="fb-hd"><b>🐞 오류 신고 · 의견 보내기</b><button type="button" class="fb-x" aria-label="닫기">✕</button></div>'
      + '<div class="fb-kinds" role="radiogroup">' + KINDS.map(function (k) { return '<button type="button" role="radio" data-k="' + k[0] + '" aria-checked="' + (F.kind === k[0]) + '" class="' + (F.kind === k[0] ? 'on' : '') + '"><i>' + k[1] + '</i>' + k[2] + '</button>'; }).join('') + '</div>'
      + '<textarea id="fbNote" maxlength="1500" rows="3" placeholder="무슨 일이 있었나요? 한 줄이면 충분해요 (비워도 돼요)"></textarea>'
      + (mk ? '<ol class="fb-how"><li>📦 기록 파일을 <b>문서 › 야고비 오류 신고</b>에 만들어요</li><li>📂 그 폴더와 🐙 GitHub 신고 양식이 같이 열려요</li><li>🖱️ 파일을 양식 맨 아래 칸에 끌어다 놓고 <b>Create</b>를 누르면 끝</li></ol>' : '')
      + '<label class="fb-opt"><input type="checkbox" id="fbShot"' + (hostShot() ? ' checked' : ' disabled') + '> 📸 지금 화면 캡처 넣기' + (hostShot() ? '' : ' <em>(야고비 프로그램에서만)</em>') + '</label>'
      + '<label class="fb-opt"><input type="checkbox" id="fbBackup"> 💾 내 기록 전체 백업도 따로 저장 <em>공개 신고에 첨부하지 마세요</em></label>'
      // dump-ask-v1: shown only when Yagobi.exe says there is a crash dump of the last 3 days (yFbDump)
      + '<label class="fb-opt" id="fbDumpRow" style="display:none"><input type="checkbox" id="fbDump"> 🧩 충돌 덤프 넣기 <em>메모리 일부가 담겨요. 공개 글엔 빼 주세요</em></label>'
      + '<button type="button" class="fb-send" id="fbSend">' + (mk ? '📨 신고 파일 만들고 GitHub 열기' : '📨 보내기') + ' <kbd>Ctrl+Enter</kbd></button>'
      + '<p class="fb-note">🔒 세이브 · 계정 · AI 키는 안 넣고, 사용자 이름 · PC 이름 · 이메일은 가려요. 캡처는 야고비 창만.' + (mk ? ' 저절로 보내지는 건 없어요.' : '') + '</p>';
    document.body.appendChild(p); F.pop = p; place();
    if (mk) try { window.chrome.webview.postMessage('fb:dump?'); } catch (e) { }
    p.querySelector('.fb-x').onclick = close;
    p.querySelector('.fb-kinds').onclick = function (e) { var b = e.target.closest('[data-k]'); if (!b) return; F.kind = b.getAttribute('data-k'); [].forEach.call(this.children, function (x) { var on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', on); }); };
    p.querySelector('#fbSend').onclick = send;
    document.addEventListener('keydown', onKey, true); document.addEventListener('mousedown', onOut, true);
    if (!F.rs) { F.rs = 1; window.addEventListener('resize', place); }
    setTimeout(function () { var t = p.querySelector('#fbNote'); if (t) t.focus(); }, 30);
  }

  function mkOk() { return host() && !!window.__yagobiReport; }
  window.yFbDump = function () { var row = F.pop && F.pop.querySelector('#fbDumpRow'); if (row) { row.style.display = ''; place(); } };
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
    try { var z = Y.store.sjSize(); page += '\n\n[저장 공간]\n' + z.kb + ' KB / 약 10240 KB'; } catch (e) { }
    // Report storage totals only.
    page += '\nIndexedDB · ' + (F.storeInfo || '확인 전');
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
    p.innerHTML = '<div class="fb-hd"><b>' + (ok ? '✅ 피드백을 담았어요' : '⚠️ 묶지 못했어요') + '</b><button type="button" class="fb-x" aria-label="닫기">✕</button></div>'
      + (ok ? '<div class="fb-done"><i>' + k[1] + '</i><span><b>' + esc(r.name || '') + '</b><em>' + (r.shot ? '화면 캡처 · ' : '') + '기록 · 설정이 들어 있어요 · 개인 정보는 뺐어요</em></span></div>'
        + '<p class="fb-lead">야고비 기록 폴더의 <code>feedback</code>에 저장했어요. 개발자에게 보내려면 아래 버튼을 눌러 열리는 GitHub 양식에 이 파일을 끌어다 놓아 주세요.</p>'
        : '<p class="fb-lead">' + esc(why) + '</p>')
      + '<div class="fb-acts"><button type="button" class="fb-send" id="fbGh">🐙 GitHub에도 올리기</button>' + (ok ? '<button type="button" class="fb-ghost" id="fbFolder">📂 폴더 열기</button>' : '<button type="button" class="fb-ghost" id="fbAgain">↻ 다시 해 보기</button>') + '</div>';
    p.querySelector('.fb-x').onclick = close;
    p.querySelector('#fbGh').onclick = function () { if (ok) openFolder(); window.open(issueUrl(ok ? r : null, note), '_blank'); };
    if (ok) p.querySelector('#fbFolder').onclick = openFolder; else p.querySelector('#fbAgain').onclick = function () { close(); open(F.anchor); var t = F.pop && F.pop.querySelector('#fbNote'); if (t) t.value = note; };
    place();
  }
  function openFolder() { try { fetch('/api/diag/feedback/open', { method: 'POST', cache: 'no-store', body: '' }).catch(function () { }); } catch (e) { } }

  async function send() {
    if (!F.pop || F.busy) return;
    var note = (F.pop.querySelector('#fbNote').value || '').trim(), wantShot = F.pop.querySelector('#fbShot').checked && hostShot();
    var b = F.pop.querySelector('#fbSend'); F.busy = true; b.disabled = true; b.textContent = '⏳ 담는 중…';
    var withBackup = F.pop.querySelector('#fbBackup').checked;
    try {
      var info = await Y.records.stats();
      F.storeInfo = info.count + ' keys · ' + Math.round(info.bytes / 1024) + ' KiB';
      if (withBackup) {
        await new Promise(function (ok, fail) { Y.loadMod('backup', ok, fail); });
        await Y.mods.backup.downloadAll('yagobi-backup.json', true);
      }
    } catch (err) {
      F.storeInfo = '읽기 실패';
      if (withBackup) { F.busy = false; b.disabled = false; b.textContent = '개인 백업 실패 · 다시 시도'; return; }
    }
    if (!F.pop || !b.isConnected) { F.busy = false; return; }
    var id = 'fb' + Date.now().toString(36);
    var post = function (shot) {
      if (F.anchor) F.anchor.classList.add('on');
      Y.api('/api/diag/feedback', { method: 'POST', body: body(id, shot, note) }).then(function (r) {
        F.busy = false; if (!r || !r.ok) throw new Error('fail');
        F.last = r; result(true, r, note);
        try { Y.store.sjLog && fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[feedback] ' + F.kind + ' ' + r.name + (r.shot ? ' +shot' : '') }).catch(function () { }); } catch (e) { }
      }).catch(function (e) {
        F.busy = false;
        result(false, null, note, String(e && e.message) === '404' ? '게임 모드가 예전 버전이라 묶지 못했어요. 야고비를 업데이트하면 돼요. 지금은 GitHub 양식에 적고 화면 캡처를 붙여 주세요.' : '게임이 꺼져 있거나 답이 없어서 기록을 묶지 못했어요. FM27을 켠 뒤 다시 해 보거나, GitHub 양식에 바로 적어 주세요.');
      });
    };
    if (mkOk()) return make(note, wantShot, !!F.pop.querySelector('#fbDump:checked'));
    if (wantShot) shoot(id, post); else post(false);
  }

  // rpt-v1: Yagobi.exe takes the capture (yFbShot('mk') = taken, the popup comes back), makes the zip, opens the folder and
  // the form, and answers yFbMade({ok, name, shown, shot, dump, count, why}). No answer in 25 s: the older path.
  function make(note, wantShot, wantDump) {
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
    var msg = [F.kind, wantDump ? 'app+dump' : 'app', wantShot ? '1' : '0', view.replace(/\u001f/g, ' '), note.replace(/\u001f/g, ' '), page.replace(/\u001f/g, ' ')].join('\u001f');
    requestAnimationFrame(function () { requestAnimationFrame(function () { try { window.chrome.webview.postMessage('fb:make:' + msg); } catch (e) { window.yFbMade({ ok: false, why: '야고비 프로그램에 닿지 않았어요' }); } }); });
    setTimeout(function () { show(); }, 4000);
    setTimeout(function () { if (done) return; done = true; F.busy = false; F.mk = 0; var id = 'fb' + Date.now().toString(36); Y.api('/api/diag/feedback', { method: 'POST', body: body(id, false, note) }).then(function (r) { if (!r || !r.ok) throw 0; result(true, r, note); }).catch(function () { result(false, null, note, '기록 파일을 만들지 못했어요. 아래 버튼으로 GitHub 양식을 열어 무슨 일이 있었는지만 적어 주세요.'); }); }, 25000);
  }
  function made(r, note) {
    if (!F.pop) return;
    var p = F.pop, k = KINDS.filter(function (x) { return x[0] === F.kind; })[0] || KINDS[0];
    p.innerHTML = '<div class="fb-hd"><b>' + (r.ok ? '✅ 신고 파일을 만들었어요' : '⚠️ 파일을 만들지 못했어요') + '</b><button type="button" class="fb-x" aria-label="닫기">✕</button></div>'
      + (r.ok ? '<div class="fb-done"><i>' + k[1] + '</i><span><b title="' + esc(r.shown || '') + '">' + esc(r.name || '') + '</b><em>문서 › 야고비 오류 신고 · ' + (r.shot ? '화면 캡처 · ' : '') + (r.dump ? '충돌 덤프 · ' : '') + '기록 ' + (r.count || 0) + '개 · ' + (r.dump ? '덤프 안의 내용은 가리지 못했어요' : '개인 정보는 가렸어요') + '</em></span></div>'
        + '<p class="fb-lead">폴더와 GitHub 양식을 열었어요. 양식에 무슨 일이 있었는지 적고, <b>맨 아래 칸에 이 파일을 끌어다 놓은 뒤 Create</b>를 누르면 끝이에요. GitHub 계정이 없으면 무료로 만들 수 있어요.</p>'
        : '<p class="fb-lead">' + esc(r.why || '파일을 만들지 못했어요') + '. GitHub 양식은 열어 뒀어요. 무슨 일이 있었는지만 적어 주셔도 큰 도움이 돼요.</p>')
      + '<div class="fb-acts"><button type="button" class="fb-send" id="fbGh">🐙 양식 다시 열기</button><button type="button" class="fb-ghost" id="fbFolder">📂 파일 위치</button></div>';
    p.querySelector('.fb-x').onclick = closeNow;
    p.querySelector('#fbGh').onclick = function () { try { window.chrome.webview.postMessage('fb:issue'); } catch (e) { } };
    p.querySelector('#fbFolder').onclick = function () { try { window.chrome.webview.postMessage('fb:reveal'); } catch (e) { } };
    place();
  }

  window.YG.mods.feedback = { open: open, close: closeNow };
})();
