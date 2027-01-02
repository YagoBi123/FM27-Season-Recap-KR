/* 야고비 · 안 될 때 이유 알려주기 (mod-whynot.js, why-v1; jacob 12-28 10:16 "1,4,5,6 ㄱ", 시안 4번)
 *   FM 켜짐 › 야고비 모드 › 세이브 읽기 › 구단 확인 › 경기 화면에 표시. 어디까지 됐는지와 걸린 이유 하나, 고치는 단추 하나.
 *   이 파일은 Yagobi.exe 안에 들어 있다: 모드가 대답하지 않을 때(= 화면 파일도 못 받을 때) 쓰는 것이라 exe가 화면에 넣어 준다(WhyNot.cs).
 *   그래서 YG가 없어도 돈다(기다리는 화면). 단추를 누르기 전에는 PC 파일을 바꾸지 않는다. 이유를 못 찾으면 모른다고 한다. */
(function () {
  'use strict';
  if (window.YGWhy) return;
  var STEP = ['FM 켜짐', '야고비 모드', '세이브 읽기', '구단 확인', '경기 화면에 표시'], AGO = {}, said = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  function css() {
    if (document.getElementById('ygw-css')) return; var s = document.createElement('style'); s.id = 'ygw-css';
    s.textContent = '.ygw{text-align:left;color:var(--ink,#eef2f8);font-size:15px;line-height:1.55;word-break:keep-all}.ygw *{box-sizing:border-box}'
      + '.ygw .whn-h{margin:0 0 20px;font-size:22px;font-weight:800;line-height:1.3;color:inherit}'
      + '.ygw .whn-c{display:grid;grid-template-columns:repeat(5,1fr);margin:0 0 22px;padding:0;list-style:none;background:none;border-radius:0}'
      + '.ygw .whn-c li{position:relative;padding:44px 4px 0;text-align:center;font-size:14px;line-height:1.35;color:var(--muted,#9aa8bc)}'
      + '.ygw .whn-c li:before{content:"";position:absolute;top:14px;left:-50%;width:100%;height:4px;background:#6a7280}.ygw .whn-c li:first-child:before{display:none}'
      + '.ygw .whn-c i{position:absolute;z-index:1;left:50%;top:0;width:32px;height:32px;margin-left:-16px;border-radius:50%;display:grid;place-items:center;background:#6a7280;color:#101418;font:800 16px/1 system-ui,sans-serif}'
      + '.ygw .whn-c .yk{color:var(--ink,#eef2f8)}.ygw .whn-c .yk i,.ygw .whn-c .yk:before{background:#48c98a}.ygw .whn-c .yn,.ygw .whn-c .yo{font-weight:800;color:var(--ink,#fff)}.ygw .whn-c .yn i{background:#ff7d70;box-shadow:0 0 0 6px rgba(255,125,112,.24)}.ygw .whn-c .yo i{background:#f5c45a;box-shadow:0 0 0 6px rgba(245,196,90,.22)}'
      + '.ygw .whn-b{display:flex;gap:18px 24px;align-items:center;flex-wrap:wrap;padding:18px 20px;border-radius:10px;border:1px solid var(--line,#33435c);background:rgba(128,140,158,.1)}.ygw .whn-b.yn{border-color:rgba(255,125,112,.55);background:rgba(255,125,112,.11)}'
      + '.ygw .whn-b>div{flex:1 1 260px;min-width:0}.ygw .whn-b b{display:block;font-size:19px;line-height:1.35}.ygw .whn-b p{margin:5px 0 0;font-size:15px;line-height:1.6;color:inherit;opacity:.88}.ygw .whn-b small{display:block;margin-top:5px;font-size:13px;opacity:.72;overflow-wrap:anywhere}'
      + '.ygw button{min-height:40px;padding:8px 16px;border-radius:8px;border:1px solid var(--line,#33435c);background:transparent;color:inherit;font-family:inherit;font-size:15px;font-weight:700;line-height:1.3;cursor:pointer}.ygw button:hover{border-color:currentColor}.ygw button:disabled{opacity:.55;cursor:default}'
      + '.ygw button.whn-go{flex:none;min-height:46px;padding:10px 22px;border-color:#f2b134;background:#f2b134;color:#1a1408;font-size:16px;font-weight:800}'
      + '.ygw .whn-f{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:16px}.ygw .whn-f span{font-size:14px;opacity:.75}'
      + '.ygw .whn-p{margin-top:14px;padding:14px;border-radius:10px;background:#20242c;color:#e9ecf2;font-size:14px}.ygw .whn-p u{display:flex;justify-content:space-between;gap:12px;padding:9px 12px;border-radius:6px;text-decoration:none}.ygw .whn-p u+u{margin-top:4px}.ygw .whn-p u.y{background:#2e6b4b;font-weight:800}.ygw .whn-p u.x{background:#53312f;color:#ffd9d4}.ygw .whn-p em{font-style:normal;opacity:.85}'
      + '.overlay.whn-on .spinner,.overlay.whn-on #overlayTitle,.overlay.whn-on #overlayText,.overlay.whn-on #overlayActs,.overlay.whn-on .ol-s{display:none!important}.overlay.whn-on:not(.ol-on)>.overlay-card{width:min(860px,92vw)}.overlay.ol-on.whn-on .ygw{--ink:#fff;--muted:#d8d2d1;--line:rgba(255,255,255,.26);color:#fff}.overlay.ol-on.whn-on .ygw .whn-b{background:rgba(0,0,0,.46)}.overlay.ol-on.whn-on .ygw .whn-b.yn{background:rgba(80,20,14,.62)}'
      + '.whn-ov{position:fixed;inset:0;z-index:9100;display:grid;place-items:center;padding:20px;background:rgba(5,8,14,.72)}.whn-ov>div{position:relative;width:min(860px,100%);max-height:calc(100vh - 40px);overflow:auto;padding:28px;border-radius:14px;border:1px solid var(--line,#33435c);background:var(--panel,#121a26)}.whn-ov .whn-x{position:absolute;z-index:2;right:16px;top:16px;min-height:36px;width:36px;padding:0;border:0;font-size:18px}'
      + '@media (max-width:640px){.whn-ov>div{padding-top:64px}.ygw .whn-c li{font-size:13px}.ygw .whn-b .whn-go{width:100%}}';
    document.head.appendChild(s);
  }
  // One cause at a time, the earliest broken step first. f: what Yagobi.exe saw (WhyNot.cs). v: what the page knows { srv: the mod answers, problem, stuck, noClub, data }.
  // k = the step it stands at, w = nothing to mend, only waiting. b = [button, what it does].
  function pick(f, v) {
    v = v || {}; var pk = String(v.problem || '').split('|')[0], pd = String(v.problem || '').slice(pk.length + 1), old = f.old || [], R = function (k, w, id, t, p, b, s) { return { k: k, w: w, id: id, t: t, p: p, b: b, s: s }; };
    if (!v.srv && !f.fm) return R(0, 1, 'fm', 'FM을 기다리고 있어요', 'FM27을 켜고 커리어를 불러오면 저절로 이어져요.');
    // upd-warn-v1: another mod's updater writes its own 2.0.0 over the basic edition at every start of FM27 (issues 366, 370, 380, 396)
    if (!v.srv && f.upd === 'on') return R(1, 0, 'upd', '다른 모드의 자동 업데이트가 야고비를 덮어써요', 'MOTTA Season Recap KR의 자동 업데이트가 FM을 켤 때마다 야고비 자리에 자기 파일을 다시 깔아요. 그래서 다시 설치해도 돌아가요. 이 자동 업데이트만 끄고 지우는 것은 없어요. 두 모드는 같은 자리를 써서 함께 쓸 수 없어요.', ['자동 업데이트 끄기', 'updoff'], 'BepInEx › config › fm27.seasonrecap.updater.cfg 의 Enabled 를 false 로 바꿔요. 원래 파일은 옆에 남겨 둬요.');
    if (!v.srv && f.upd === 'off') return R(1, 0, 'updoff', '자동 업데이트를 껐어요', '이제 야고비를 다시 설치하면 그대로 남아요. 설치가 끝나면 FM을 켜 주세요.', ['모드 다시 설치', 'reinstall'], '되돌리려면 fm27.seasonrecap.updater.cfg 에서 Enabled 를 true 로 바꾸면 돼요.');
    if ((!v.srv || pk === 'dup') && !old.length && f.undo) return R(1, 1, 'off', '예전 모드를 껐어요', 'FM을 한 번 껐다 켜면 연결돼요. 지운 파일은 없어요.', ['되돌리기', 'oldon']);
    if (pk === 'dup' || (!v.srv && old.length)) return R(1, 0, 'old', '예전 시즌 결산 모드가 먼저 켜져요', '예전 파일이 남아 있어서 새 모드가 시작하지 못했어요. 끄기만 하고 지우지는 않아요. FM을 한 번 껐다 켜면 연결돼요.', old.length ? ['예전 모드 끄기', 'oldoff'] : ['모드 다시 설치', 'reinstall'], old.join(', ') || (pd !== '?' ? pd : ''));
    if (pk === 'oldloader' || pk === 'paths') return R(1, 0, 'bep', '모드를 켜는 BepInEx가 오래됐어요', '이 버전' + (pk === 'oldloader' && pd ? '(' + pd + ')' : '') + '으로는 게임 정보를 읽지 못해요. 다시 설치하면 맞는 버전으로 바꿔 줘요.', ['모드 다시 설치', 'reinstall']);
    if (!v.srv) {
      if (f.mod === 'off') return R(1, 0, 'modoff', '야고비 모드가 꺼져 있어요', '파일은 그대로 있고 이름만 꺼짐으로 바뀌어 있어요. 켠 다음 FM을 한 번 껐다 켜면 연결돼요.', ['모드 켜기', 'modon']);
      if (f.mod === 'nogame') return R(1, 0, 'nogame', 'FM이 깔린 폴더를 못 찾았어요', '게임을 옮겼거나 다시 깔았다면 야고비를 한 번 더 설치해 주세요. 새 폴더를 찾아서 이어 줘요.', ['모드 다시 설치', 'reinstall']);
      if (f.mod === 'missing') return R(1, 0, 'missing', 'FM은 켜져 있는데 모드가 없어요', 'FM이 업데이트되거나 파일 검사를 하면서 모드가 지워졌을 수 있어요.', ['모드 다시 설치', 'reinstall']);
      if (!f.loader || (f.log !== 'now' && f.sec > 60)) return R(1, 0, 'loader', 'FM은 켜졌는데 모드가 시작하지 않았어요', '모드를 켜 주는 파일이 없거나 막혀 있어요. 백신이나 Steam 파일 검사가 지웠을 수 있어요.', ['모드 다시 설치', 'reinstall']);
      if (!AGO.t) AGO.t = Date.now(); if ((f.sec >= 0 ? f.sec : (Date.now() - AGO.t) / 1000) < 240) return R(1, 1, 'boot', 'FM이 켜지는 중이에요', '모드는 FM이 다 켜진 뒤에 이어져요. 보통 1~2분 걸리고, FM이 업데이트된 날에는 더 걸려요.');
      return R(1, 0, 'what', '모드가 대답하지 않는데 이유를 못 찾았어요', '모드 파일은 제자리에 있어요. FM을 껐다 켜도 같으면 오류 신고를 눌러 주세요. 필요한 기록을 파일 하나로 모아 드려요.', ['오류 신고', 'diag']);
    }
    AGO.t = 0;
    if (pk === 'snap' || v.stuck) return R(2, 0, 'snap', '이 세이브의 기록을 정리하다 멈췄어요', 'FM과는 연결됐어요. 게임이 다음 날로 넘어가면 다시 시도해요. 그래도 그대로면 오류 신고를 눌러 주세요.', ['오류 신고', 'diag'], pk === 'snap' ? pd : v.stuck === true ? '' : v.stuck);
    if (!v.data) return v.noClub ? R(3, 1, 'club', '맡은 구단이 아직 없어요', '고칠 것은 없어요. 새 구단을 맡으면 그때부터 기록이 쌓여요. 세이브를 불러오는 중이라면 조금만 기다려 주세요.', ['FM으로 가기', 'front']) : R(2, 1, 'save', '세이브를 기다리고 있어요', '고칠 것은 없어요. FM에서 세이브를 불러오면 저절로 이어져요. 이미 불러왔다면 1분쯤 걸려요.', ['FM으로 가기', 'front']);
    if (f.hid) return R(4, 0, 'hid', '오버레이를 잠깐 숨겨 뒀어요', '숨기기 단축키를 눌러서 숨긴 상태예요. 설정은 바뀌지 않았어요.', ['다시 보이기', 'show']);
    if (f.fs === 0) return R(4, 0, 'fs', 'FM이 전체 화면을 혼자 쓰고 있어요', '이 모드에서는 Windows가 게임 위에 다른 창을 못 띄워요. FM 화면 설정에서 "전체화면"이나 "창 모드"를 다시 골라 주세요.', ['바꾸는 곳 그림으로 보기', 'pic']);
    return R(5, 1, 'ok', '모두 이어져 있어요', '경기 화면에 안 보이는 것이 있다면 그 오버레이가 꺼져 있을 수 있어요. 경기 전과 하프타임에는 안 나오는 것도 있어요.', ['오버레이 도움말', 'faq']);
  }
  var PIC = '<div class="whn-p"><u><span>FM 설정, 화면 모드</span></u><u class="y"><span>전체화면</span><em>오버레이가 보여요</em></u><u class="y"><span>창 모드</span><em>오버레이가 보여요</em></u><u class="x"><span>배타적 전체 화면</span><em>오버레이가 가려져요</em></u><u><em>Steam 실행 옵션에 -window-mode exclusive가 있으면 지워 주세요.</em></u></div>';
  // draws into box; o = { post, diag, again, faq, head }
  function draw(box, f, v, o) {
    css(); var c = pick(f, v), sig = JSON.stringify([c, said && said.id === c.id ? said.t : '', o.head]); box.__f = f; box.__v = v; if (box.__s === sig) return c; box.__s = sig;
    var note = said && said.id === c.id ? said.t : '', go = c.b && !(c.b[1] === 'diag' && !o.diag) && !(c.b[1] === 'faq' && !o.faq) ? c.b : null;
    box.innerHTML = '<div class="ygw" data-why="' + c.id + '">' + (o.head ? '<h2 class="whn-h">' + esc(o.head) + '</h2>' : '') + '<ol class="whn-c">' + STEP.map(function (n, i) { var s = i < c.k ? 'yk' : i === c.k ? (c.w ? 'yo' : 'yn') : ''; return '<li class="' + s + '"><i>' + (s === 'yk' ? '✓' : s === 'yo' ? '…' : s === 'yn' ? '!' : '') + '</i>' + n + '</li>'; }).join('') + '</ol>'
      + '<div class="whn-b' + (c.w ? '' : ' yn') + '"><div><b>' + esc(c.t) + '</b><p>' + esc(note || c.p) + '</p>' + (c.s ? '<small>' + esc(c.s) + '</small>' : '') + '</div>' + (go ? '<button type="button" class="' + (c.w ? '' : 'whn-go') + '" data-whn="' + go[1] + '">' + esc(go[0]) + '</button>' : '') + '</div>'
      + '<div class="whn-f">' + '<button type="button" data-whn="again">다시 확인</button>' + (o.diag && !(go && go[1] === 'diag') ? '<button type="button" data-whn="diag">오류 신고</button>' : '') + (c.id === 'ok' ? '' : '<span>기록과 코인은 그대로 있어요.</span>') + '</div></div>';
    if (!box.__on) {
      box.__on = 1; box.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-whn]') : null; if (!b) return; var k = b.getAttribute('data-whn'), O = box.__o;
        if (k === 'diag') return O.diag(); if (k === 'faq') return O.faq(); if (k === 'front') return O.post('pop:fm');
        if (k === 'pic') { var g = box.querySelector('.whn-p'); if (g) g.remove(); else box.querySelector('.whn-b').insertAdjacentHTML('afterend', PIC); return; }
        b.disabled = true; setTimeout(function () { b.disabled = false; }, 2500);
        if (k === 'again') { b.textContent = '확인하고 있어요'; setTimeout(function () { box.__s = ''; if (box.isConnected) draw(box, box.__f, box.__v, box.__o); }, 1500); if (O.again) O.again(); O.post('why:get'); return; }
        O.post('why:' + k);
      });
    }
    box.__o = o; return c;
  }
  // Yagobi.exe answers a press: what, how many files, what went wrong
  window.yWhyDone = function (what, n, err) {
    var B = YGWhy.last, c = B && B.isConnected && B.__f ? pick(B.__f, B.__v) : null; if (!c) return;
    var t = what === 'reinstall' ? (n ? (err === 'page' ? '내려받는 곳을 열었어요. 설치 파일을 받아 실행해 주세요.' : '설치 창을 열었어요. FM이 켜져 있으면 끄라고 알려 줘요. 끝나면 FM을 켜 주세요.') : '설치 창을 열지 못했어요. 오류 신고를 눌러 주세요.')
      : err === 'denied' ? 'Windows가 파일을 못 바꾸게 막았어요. FM을 끈 다음 다시 눌러 주세요.' : err ? '바꾸지 못했어요. FM을 끈 다음 다시 눌러 주세요. 그래도 같으면 오류 신고를 눌러 주세요.' : what === 'modon' && n ? '켰어요. FM을 한 번 껐다 켜면 연결돼요.' : '';
    said = t ? { id: c.id, t: t } : null; B.__s = ''; draw(B, B.__f, B.__v, B.__o);
  };
  var YGWhy = window.YGWhy = {
    pick: pick, last: null,
    draw: function (box, f, v, o) { YGWhy.last = box; return draw(box, f, v, o); },
    // the screen of the dashboard that covers everything while nothing is read yet
    page: function (ov, f, v, o) { var card = ov.querySelector('.overlay-card'), box = card.querySelector('.whn-box'); if (!box) { box = document.createElement('div'); box.className = 'whn-box'; card.appendChild(box); } var c = YGWhy.draw(box, f, v, o); ov.classList.add('whn-on'); return c; },
    pageOff: function (ov) { ov.classList.remove('whn-on'); var b = ov.querySelector('.whn-box'); if (b) b.remove(); },
    // a window over the dashboard (the connection mark in the top line)
    open: function (f, v, o) {
      var ov = document.querySelector('.whn-ov'), key = function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, shut = function () { ov.remove(); document.removeEventListener('keydown', key, true); };
      if (!ov) { css(); ov = document.createElement('div'); ov.className = 'whn-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '연결 상태'); ov.innerHTML = '<div class="ygw"><button type="button" class="whn-x" aria-label="닫기">✕</button><div class="whn-box"></div></div>'; document.body.appendChild(ov); document.addEventListener('keydown', key, true); ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.whn-x')) shut(); }); ov.querySelector('.whn-x').focus(); }
      return YGWhy.draw(ov.querySelector('.whn-box'), f, v, o);
    },
    // the waiting screen of Yagobi.exe (no dashboard yet): looks every 5 seconds, says something only while FM is on
    wait: function (box, plain, post, diag) {
      window.yWhy = function (f) { var on = !!(f && f.fm); plain.style.display = on ? 'none' : ''; box.style.display = on ? '' : 'none'; var c = box.closest('.c'); var rp = document.getElementById('rpt'); if (rp) rp.style.display = on ? 'none' : ''; if (c) c.style.width = on ? 'min(760px,calc(100vw - 86px))' : ''; if (on) YGWhy.draw(box, f, {}, { post: post, diag: diag, head: pick(f, {}).w ? 'FM과 이어지는 중이에요' : 'FM과 연결이 안 돼요' }); else box.__s = ''; };
      var ask = function () { if (!document.hidden) post('why:get'); }; ask(); setInterval(ask, 5000);
    }
  };
})();
