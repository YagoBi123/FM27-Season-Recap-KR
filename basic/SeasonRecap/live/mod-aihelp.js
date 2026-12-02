/* Yagobi v5.17.1 — 🛠️ AI 연결 문제 해결: the common problems with the command-line AI tools (Claude Code, Codex,
   Gemini CLI) and what to try first, in order. When the last AI error is known, the matching problem opens on top. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  // [id, icon, title, test on the error text, steps[]]
  var P = [
    ['gsign', '🔑', 'Gemini: "failed to sign in" · 구글 로그인이 안 돼요', /sign ?in|login|auth|eligible|403|permission/i, [
      '고장이 아니에요. 구글이 개인 구글 계정의 "Login with Google" 로그인을 막았어요(Gemini Code Assist 개인용 종료).',
      '가장 쉬운 해결: Claude(Pro/Max) 또는 ChatGPT(Codex)로 바꾸세요. AI_연결_도우미.cmd를 실행해 1번이나 2번을 고르면 돼요.',
      'Gemini를 꼭 쓰고 싶으면: Google AI Studio에서 API 키를 만들고, 윈도우 환경 변수 GEMINI_API_KEY에 넣은 뒤 Steam과 게임을 껐다 켜세요. (API 요금 정책은 구글 기준을 따라요)',
      'AI 도구 없이도 됩니다: 결산 창의 "요청문 복사" → 쓰는 AI 채팅에 붙여 넣기 → 답을 붙여 넣기.']],
    ['nf', '🔍', 'AI 도구를 찾지 못했어요 · "명령을 찾을 수 없음"', /not found|찾지 못|cannot find|ENOENT|is not recognized|인식되지/i, [
      '설치 직후라면 Steam과 게임을 완전히 껐다 켜세요. 새로 설치한 도구는 다시 켜야 보여요.',
      '새 PowerShell 창에서 claude --version 또는 codex --version 을 입력해 보세요. 버전이 안 나오면 설치가 안 된 거예요.',
      'Codex · Gemini는 Node.js(LTS)가 필요해요. https://nodejs.org 에서 설치한 뒤 창을 새로 열어요.',
      'AI_연결_도우미.cmd를 다시 실행하면 설치부터 연결 시험까지 다시 해 줘요.']],
    ['exp', '⏳', '로그인이 풀렸어요 · 다시 로그인하라고 나와요', /expired|re-?login|log ?in again|unauthorized|401|token/i, [
      '새 창에서 claude (또는 codex) 를 한 번 실행해서 다시 로그인하세요.',
      '로그인한 뒤 야고비에서 ✍️ 지금 쓰기를 다시 눌러 보세요. 게임을 껐다 켤 필요는 없어요.']],
    ['quota', '🚦', '사용량 한도 · 요청이 너무 많아요', /quota|rate|limit|429|usage|exceeded|한도/i, [
      '구독 요금제의 사용량 한도에 걸렸어요. 몇 시간 뒤 다시 시도해 주세요.',
      '"경기가 끝나면 자동으로 쓰기"를 꺼 두면 요청이 크게 줄어요.',
      '설정 파일의 Engine을 다른 도구(claude ↔ codex)로 바꿔 쓸 수도 있어요.']],
    ['time', '⌛', '시간이 너무 오래 걸려요 · 시간 초과', /time ?out|timed out|시간 초과|시간이 지나/i, [
      'AI 서버가 바쁠 때 생겨요. 잠시 뒤 다시 눌러 보세요.',
      'BepInEx\\config\\fm27.seasonrecap.ko.ai.cfg 의 TimeoutSeconds를 300 → 600으로 늘려 보세요.']],
    ['net', '🌐', '인터넷 · 회사/학교 네트워크 · 백신', /network|ECONN|proxy|certificate|SSL|TLS|fetch failed|연결/i, [
      '인터넷 연결을 확인하고, VPN을 쓰고 있다면 잠깐 꺼 보세요.',
      '백신이 node.exe나 claude.exe를 막는지 확인해 주세요(허용 목록에 추가).']],
    ['empty', '🫥', '글이 비었거나 깨져서 와요', /parse|json|empty|비어|형식/i, [
      '한 번 더 ✍️ 지금 쓰기를 눌러 보세요. 가끔 AI가 형식을 틀리게 보내요.',
      '설정의 ExtraRequest(말투 요청)가 너무 길면 줄여 보세요.']]
  ];
  var LOG = ['그래도 안 되면 BepInEx\\LogOutput.log 에서 "Yagobi AI" 또는 "AI writing" 줄을 찾아 오류 문장을 복사해 커뮤니티에 올려 주세요.', '야고비는 내 PC의 AI 도구만 써요. 개발자 계정이나 공용 키는 쓰지 않아요.'];

  function match(err) { if (!err) return null; for (var i = 0; i < P.length; i++) if (P[i][3].test(err)) return P[i][0]; return null; }
  function open(err) {
    var old = document.querySelector('.ah-ov'); if (old) old.remove();
    var hit = match(err), list = hit ? P.filter(function (x) { return x[0] === hit; }).concat(P.filter(function (x) { return x[0] !== hit; })) : P;
    var ov = document.createElement('div'); ov.className = 'tw-ov ah-ov';
    ov.innerHTML = '<div class="tw-box ah-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>🛠️ AI 연결 문제 해결</h2><p class="ah-sub">위에서부터 하나씩 해 보세요. 대부분 1~2번에서 해결돼요.</p>'
      + (err ? '<div class="ah-err"><small>마지막 오류</small><code>' + esc(String(err).slice(0, 300)) + '</code></div>' : '')
      + list.map(function (x, i) { return '<details class="ah-item' + (x[0] === hit ? ' hit' : '') + '"' + (x[0] === hit || (!hit && i === 0) ? ' open' : '') + '><summary><i>' + x[1] + '</i>' + esc(x[2]) + (x[0] === hit ? '<em>이 문제 같아요</em>' : '') + '</summary><ol>' + x[4].map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></details>'; }).join('')
      + '<div class="ah-foot">' + LOG.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.tw-x')) close(); });
  }
  Y.mods.aihelp = { open: open, match: match, PROBLEMS: P };
})();
