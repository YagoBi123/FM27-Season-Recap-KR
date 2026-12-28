/* mytone-v1 · local wrappers only. A draft never replaces the coach's rules or next-action text. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.mytone) return;
  var KEY = 'yagobi.coach';
  // Contextual rows first, then a pool of neutral openers usable even after a goal against.
  var source = [
    '지금 {분}분, {내용}',
    '현재 점수는 {점수}, {내용}',
    '감독님, {선수}{내용}',
    '남은 교체 {남은교체}명, {내용}',
    '감독님, {내용}',
    '제 생각엔 말이죠, {내용}',
    '잠시만요, {내용}',
    '핵심만 짚으면, {내용}',
    '같이 살펴보면, {내용}',
    '조금 더 들여다보면, {내용}',
    '제가 보기엔, {내용}',
    '짧게 말씀드리면, {내용}',
    '지금 상황을 보면, {내용}',
    '한 가지 덧붙이면, {내용}',
    '바로 말씀드리면, {내용}',
    '한마디만 하자면, {내용}',
    '참고로, {내용}',
    '눈여겨볼 건, {내용}',
    '제 판단으로는, {내용}',
    '보시는 대로, {내용}'
  ];
  function number(i) { return ('0' + (i + 1)).slice(-2); }
  function lines(a) { return a.map(function (s, i) { return number(i) + '. ' + s; }).join('\n'); }
  function prompt(style) {
    return '축구 비서의 말투를 ' + (String(style || '').trim().slice(0, 36) || '차분하고 간결한 코치처럼') + ' 다듬어 줘.\n' +
      '사실은 바꾸지 말고 말투만 바꿔. 번호와 각 줄의 중괄호 속 단어는 순서와 개수까지 유지해. {선수}{내용}은 붙여 써. {내용}은 완성된 말이니 앞말과 쉼표로 이어 줘.\n' +
      '수치, 이름, 조언을 추가하지 마. 욕설과 비하 없이 원문 길이의 1.6배 이내로, 설명 없이 다음 20줄만 답해 줘.\n' + lines(source);
  }
  var banned = /(?:씨|시|씹|쉬|슈|쒸|ㅆ|ㅅ)[발빨팔벌펄]|ㅅㅂ|ㅆㅂ|병[신싄씬]|ㅂㅅ|빙신|지랄|ㅈㄹ|좆|졷|존나|새[끼퀴]|[개미]친[년놈]|개[년놈새쉐]|꺼져|닥쳐|엿먹|한심|쓰레기|무능|멍청|등신|바보|똥개|찌질|벌레|장애인|정신병|저능|또라이|호구|폐급|죽어|fuck|shit|bitch|idiot|moron|retard|asshole|loser/i;
  function reason(s, model) {
    var max = Math.floor(Array.from(model).length * 1.6);
    if (/[<>&\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/.test(s)) return '태그나 제어 문자는 쓸 수 없어요';
    var tags = function (t) { return (t.match(/\{[^{}]*\}/g) || []).join(' '); };
    var plain = s.replace(/\{[^{}]*\}/g, '');
    if (/[{}]/.test(plain) || tags(s) !== tags(model)) return '자리표시자 확인 · ' + tags(model);
    var compact = plain.replace(/[^\p{L}\p{N}]/gu, '');
    if (banned.test(compact) || banned.test(compact.normalize('NFKC'))) return '욕설·비하 표현';
    if (/\p{N}/u.test(plain)) return '새 숫자는 넣지 마세요';
    if (Array.from(s).length > max) return '길이 초과 · 최대 ' + max + '자';
    return '';
  }
  function check(input) {
    var errors = [], rows = [], seen = {};
    function fail(i, why, s, offset) { errors.push({ row: i, why: why, text: s, at: offset }); }
    if (typeof input !== 'string' || input.length > 6000) {
      fail('전체', '번호가 붙은 20줄만 붙여 넣으세요', '', 0);
    } else {
      var pos = 0;
      input.replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
        var at = pos, trimmed = line.trim(); pos += line.length + 1;
        if (!trimmed || /^\x60{3}(?:text|txt|plaintext)?$/i.test(trimmed)) return;
        var m = /^(\d{1,2})[.)：:]\s*(.+)$/.exec(trimmed), i = m ? Number(m[1]) - 1 : -1;
        if (i < 0 || i >= source.length) return fail('번호', '01~20 형식으로 적어 주세요', line, at);
        if (seen[i]) return fail(number(i), '중복된 번호', line, at);
        seen[i] = true;
        var msg = reason(m[2], source[i]);
        if (msg) return fail(number(i), msg, line, at);
        rows[i] = m[2];
      });
      source.forEach(function (s, i) {
        if (!seen[i]) fail(number(i), '빠진 줄', number(i) + '. ' + s, input.length);
      });
    }
    return { ok: !errors.length, errors: errors, rows: errors.length ? null : rows, count: rows.filter(Boolean).length };
  }

  // Only revalidate when the persisted text changes. Keep every other coach preference intact.
  var cached, pack, resetNote = '저장한 말투를 읽을 수 없어 기본 말투로 돌아갔어요.';
  function read() {
    var c = Y.loadJson(KEY, {});
    return c && typeof c === 'object' && !Array.isArray(c) ? c : {};
  }
  function active(c) {
    if (!pack || cached !== c.toneCustom) {
      cached = c.toneCustom;
      pack = check(cached).rows;
    }
    if (!pack && c.tone === 'custom') {
      c.tone = 'calm'; c.toneCustom = null;
      Y.saveJson(KEY, c);
      var note = document.querySelector('.co-ov .mt-note');
      if (note) note.textContent = resetNote;
    }
    return !!pack;
  }
  function wrap(t, seed, f) {
    var rows = f.draft || pack, text = t.text;
    if (!rows || !text || /<[^>]+>/.test(text)) return text;
    var n = 4 + Math.abs(seed || 0) % (source.length - 4), data = { 내용: text };
    var name = f.who && Y.esc(Y.lastName(f.who)), left = /남은 교체 (\d+)/.exec(t.nx || '');
    if (name && text.indexOf(name) === 0 && text.length > name.length) {
      n = 2; data.선수 = name; data.내용 = text.slice(name.length);
    } else if (left && /^(subtime|yel-all)$/.test(t.id)) {
      n = 3; data.남은교체 = left[1];
    } else if (/^(goal|lead2|conceded)$/.test(t.k) && f.min > 0 && !/\d+분/.test(text)) {
      n = 0; data.분 = f.min;
    } else if (f.label === 'gear' && f.score && text.indexOf(f.score) < 0) {
      n = 1; data.점수 = f.score;
    }
    // Escape only the pasted wrapper. The existing coach line and escaped name are inserted once.
    return Y.esc(rows[n]).replace(/\{([^{}]+)\}/g, function (_, k) { return data[k]; });
  }
  var samples = [
    ['득점', { k: 'goal', text: '골이에요! 2-1로 앞서요.' }, { min: 62 }],
    ['흐름', { id: 'protect', text: '한 골 앞서 있어요.' }, { label: 'gear', score: '2-1' }],
    ['체력', { id: 'tired:포인턴', text: '포인턴이 체력 54%까지 떨어졌어요.' }, { who: '포인턴' }],
    ['교체', { id: 'subtime', text: '아직 첫 교체 전이에요.', nx: '교체 (남은 교체 5)' }, {}],
    ['일정', { text: '다음 경기는 내일 리즈전이에요.' }, {}]
  ];
  function preview(coachWrap, rows) {
    return samples.map(function (s, i) {
      var text = coachWrap(s[1], i === 4 ? 0 : i, Object.assign({ draft: rows }, s[2]));
      return '<li><span>' + s[0] + '</span><div>' + text + '</div></li>';
    }).join('');
  }

  var css = [
    '.co-set .mt{display:grid;gap:9px;padding:11px 0 3px;border-top:1px solid var(--line);font-size:13px;line-height:1.5}',
    '.mt [hidden]{display:none!important}.mt .mt-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.mt .mt-bar>strong{margin-right:auto}',
    '.co-set .mt button{cursor:pointer;border-radius:6px;padding:7px 11px;color:#e8f4ff;background:#20364e;border:1px solid #436381;font:inherit;font-weight:700}',
    '.co-set .mt button:hover{border-color:#87cfff}.co-set .mt .mt-go,.co-set .mt button.on{background:#76e2ce;border-color:#76e2ce;color:#082725}',
    '.mt .mt-box{display:grid;gap:10px;border-radius:9px;background:#101e31;color:#eef7ff;padding:15px;border:1px solid #344e6d;border-top:3px solid #6dd9c4}',
    '.mt .mt-box p,.mt .mt-box ul{margin:0;padding:0}.mt .mt-box p{color:#b9cce2;font-size:12px}.mt .mt-box strong{color:#f4fbff;font-size:14px}',
    '.mt .mt-bar i{color:#83ebd5;font-style:normal;font-variant-numeric:tabular-nums;margin-right:7px}',
    '.co-set .mt textarea,.co-set .mt input{min-width:0;box-sizing:border-box;border:1px solid #44617c;border-radius:6px;background:#091422;color:#eef6ff;padding:7px 10px;font:inherit}',
    '.co-set .mt input{flex:1 1 150px}.co-set .mt textarea{display:block;width:100%;height:128px;resize:vertical;line-height:1.65}',
    '.mt textarea::placeholder,.mt input::placeholder{color:#afc2db}.mt button:focus-visible,.mt textarea:focus,.mt input:focus{outline:2px solid #91e2fc;outline-offset:2px}',
    '.mt .mt-split{display:grid;grid-template-columns:minmax(0,.94fr) minmax(0,1.06fr);gap:14px}.mt .mt-col{display:grid;gap:7px;align-content:start;min-width:0}',
    '.mt .mt-list{list-style:none;display:grid;gap:4px}.mt .mt-list li{display:flex;align-items:baseline;gap:8px;padding:4px 0;border-top:1px solid #2a4058;word-break:keep-all;overflow-wrap:anywhere}',
    '.mt .mt-list span{background:#1e3c58;color:#b9dcff;font-size:12px;flex:none;border-radius:4px;padding:1px 5px;font-weight:700}',
    '.mt .mt-bar output{color:#86e6d1;flex:1;font-weight:600}.mt .mt-errors{display:grid;gap:4px;max-height:128px;overflow:auto}.mt .mt-bar .mt-error{color:#ffabae}',
    '.co-set .mt .mt-errors button{display:flex;text-align:left;align-items:baseline;gap:12px;background:#411e2a;color:#ffb5b6;border:1px solid #8b4053;padding:5px 9px;overflow-wrap:anywhere}',
    '.mt .mt-errors b{flex:none}.mt .mt-errors span{font-weight:500}.mt .mt-note:empty{display:none}.mt .mt-note{font-size:13px}',
    '.co-set .mt button:disabled{cursor:default;background:#1f3146;border-color:#40536a;color:#afc2d9}',
    '@media(max-width:650px){.mt .mt-split{grid-template-columns:1fr}.mt .mt-errors button{flex-wrap:wrap}}'
  ].join('');
  function mount(ov, coachWrap, redraw) {
    var row = ov.querySelector('.co-tones');
    if (!row || ov.querySelector('.mt')) return;
    var root = document.createElement('section');
    root.className = 'mt';
    root.innerHTML = '<style>' + css + '</style>' +
      '<div class="mt-bar"><strong>말투 맞춤 설정</strong>' +
      '<button type="button" data-cokey="tone" data-coval="custom" hidden>내 말투</button>' +
      '<button type="button" data-mt-open aria-expanded="false" aria-controls="mt-box">✍ 내 말투 만들기</button></div>' +
      '<div class="mt-note" role="status"></div>' +
      '<div class="mt-box" id="mt-box" hidden>' +
      '<div class="mt-bar"><strong><i>01</i>원하는 말투</strong><input maxlength="36" aria-label="원하는 말투" placeholder="예시 · 차분하고 간결한 코치처럼">' +
      '<button type="button" data-mt-copy>안내문 복사</button></div>' +
      '<p class="mt-hint" role="status">원하는 AI에 직접 붙여 넣으세요. 경기 정보나 선수 이름은 안내문에 넣지 않아요.</p>' +
      '<textarea readonly hidden aria-label="직접 복사할 안내문"></textarea>' +
      '<div class="mt-split"><div class="mt-col"><div class="mt-bar"><strong><i>02</i>답변 붙여넣기</strong>' +
      '<button type="button" data-mt-base>기본 틀 보기</button></div>' +
      '<textarea aria-label="말투 답변 20줄" placeholder="01부터 20까지 번호가 있는 답변을 붙여 넣으면 바로 검사해요." spellcheck="false"></textarea>' +
      '<p>자리표시자 유지 · 길이는 1.6배까지</p></div>' +
      '<div class="mt-col"><div class="mt-bar"><strong><i>03</i>미리보기</strong><span class="mt-example"></span></div>' +
      '<ul class="mt-list"></ul></div></div>' +
      '<div class="mt-errors" hidden></div><div class="mt-bar"><output role="status"></output>' +
      '<button type="button" class="mt-go" disabled>저장하고 적용</button></div></div>';
    row.closest('.co-row').before(root);
    function q(s) { return root.querySelector(s); }
    var choose = q('[data-coval]'), open = q('[data-mt-open]'), box = q('.mt-box'), note = q('.mt-note'),
      copy = q('[data-mt-copy]'), manual = q('[readonly]'), hint = q('.mt-hint'), area = q('textarea:not([readonly])'),
      errors = q('.mt-errors'), status = q('output'), save = q('.mt-go'), example = q('.mt-example');
    var cfg = read(), has = active(cfg);
    if (cfg.toneCustom === null) note.textContent = resetNote;
    choose.hidden = !has;
    ov.querySelectorAll('[data-cokey="tone"]').forEach(function (b) {
      if (cfg.tone === 'custom') b.classList.toggle('on', b === choose);
    });
    if (cfg.tone === 'custom') redraw();
    if (has) area.value = cached;
    function update() {
      var result = area.value.trim() ? check(area.value) : null;
      var valid = result && result.ok, bad = result && !valid;
      area.setAttribute('aria-invalid', String(!!bad));
      status.classList.toggle('mt-error', !!bad);
      status.textContent = !result ? '답변을 기다리고 있어요.' : valid ? '20 / 20 통과 · 적용 전에 내용을 확인하세요.' :
        result.count + ' / 20 통과 · 빨간 줄을 누르면 그 위치로 이동해요.';
      errors.hidden = !bad; errors.textContent = ''; save.disabled = !valid;
      if (bad) result.errors.slice(0, 40).forEach(function (e) {
        var b = document.createElement('button');
        b.type = 'button'; b.innerHTML = '<b>' + Y.esc(e.row + ' · ' + e.why) + '</b><span>' + Y.esc(e.text.slice(0, 80)) + '</span>';
        b.onclick = function () { area.focus(); area.setSelectionRange(e.at, e.at + e.text.length); };
        errors.appendChild(b);
      });
      example.textContent = valid ? '입력한 말투' : '기본 예시';
      q('.mt-list').innerHTML = preview(coachWrap, valid ? result.rows : source);
      return result;
    }
    open.onclick = function () {
      box.hidden = !box.hidden;
      open.setAttribute('aria-expanded', String(!box.hidden));
      open.textContent = box.hidden ? '✍ 내 말투 만들기' : '편집 닫기';
      if (!box.hidden) { update(); root.scrollIntoView({ block: 'nearest' }); }
    };
    copy.onclick = async function () {
      manual.value = prompt(q('input').value);
      try {
        await navigator.clipboard.writeText(manual.value);
        manual.hidden = true; hint.textContent = '안내문을 복사했어요. 원하는 AI에 붙여 넣고, 답변 20줄을 아래로 가져오세요.';
      } catch (e) {
        hint.textContent = '아래 안내문을 Ctrl+C로 복사한 뒤 원하는 AI에 붙여 넣으세요.';
        manual.hidden = false; manual.select();
      }
    };
    q('[data-mt-base]').onclick = function () {
      if (area.value.trim()) {
        manual.hidden = !manual.hidden; manual.value = lines(source);
        if (!manual.hidden) manual.select();
      } else { area.value = lines(source); update(); area.focus(); }
    };
    area.oninput = update;
    save.onclick = function () {
      var result = update();
      if (!result || !result.ok) return;
      var c = read();
      c.toneCustom = lines(result.rows); c.tone = 'custom';
      if (!Y.saveJson(KEY, c)) { status.textContent = '저장 공간을 확인하고 다시 시도하세요.'; return; }
      active(c);
      choose.hidden = false;
      ov.querySelectorAll('[data-cokey="tone"]').forEach(function (b) { b.classList.toggle('on', b === choose); });
      note.textContent = ''; status.textContent = '20 / 20 통과 · 내 말투를 적용했어요.';
      redraw();
    };
  }
  Y.mods.mytone = { active: active, mount: mount, wrap: wrap, check: check, prompt: prompt };
  var current = read();
  if (current.tone === 'custom') active(current);
})(window.YG);
