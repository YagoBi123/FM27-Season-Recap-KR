/* Yagobi v5.19 — ⚙️ AI 고르기 (jacob: "사람마다 쓰는 AI 다르니까 다 맞춰줘"). Pick the AI that writes for 야고비:
   a tool already signed in on this PC (Claude Code, Codex, Gemini CLI), an API key (Claude, ChatGPT, Gemini, Grok,
   DeepSeek, OpenRouter), an AI running on this PC (Ollama, LM Studio), or any OpenAI-compatible address.
   The key goes only to this PC's 야고비 (kept in the person's app-data folder) and comes back masked. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var CLI = { claude: ['Claude Code', 'Pro·Max 구독'], codex: ['Codex', 'ChatGPT 구독'], gemini: ['Gemini CLI', 'Google 구독 도구'] };

  var st = { setup: null, sel: null, models: {}, cur: {}, typed: {}, asked: {}, test: null, busy: '', tab: 'ai', notes: null, usage: null };
  // v5.22 (GitHub #2): example model names for the signed-in tools (any name the tool accepts can be typed).
  var CLI_MODELS = { claude: ['sonnet', 'opus', 'haiku'], codex: ['gpt-5-codex', 'gpt-5', 'gpt-5-mini'], gemini: ['flash', 'pro', 'flash-lite'] };
  // mpick-v1 (FM코리아 12-17 '모델 선택지가 따로 있으면'): 빠름 · 균형 · 고급 in one tap. API keys: matched from the service's own
  // list (newest of each kind), so new model names need no update. Signed-in tools: the tool's own short names.
  var TIER = [['fast', '빠름', '💲'], ['bal', '균형', '💲💲'], ['adv', '고급', '💲💲💲']];
  var CLI_TIER = { claude: ['haiku', 'sonnet', 'opus'], gemini: ['flash-lite', 'flash', 'pro'] };
  var TIER_RX = {
    anthropic: [/haiku/i, /sonnet/i, /opus/i],
    openai: [/^gpt-\d+(\.\d+)?-mini$/i, /^gpt-\d+(\.\d+)?$/i, null],
    gemini: [/^gemini-\d+(\.\d+)?-flash-lite(-preview)?$/i, /^gemini-\d+(\.\d+)?-flash(-preview)?$/i, /^gemini-\d+(\.\d+)?-pro(-preview)?$/i]
  };
  function ver(x) { var m = /(\d+)(?:\.(\d+))?/.exec(x); return m ? +m[1] * 1000 + (+m[2] || 0) : 0; }
  // [{t:'fast', id:'…'}, …] for this provider, or [] when the list is not here yet / the service has no such kinds.
  function tiers(pid, m) {
    var rx = TIER_RX[pid], list = m && m.models; if (!rx || !list || !list.length) return [];
    var out = [], seen = {};
    rx.forEach(function (r, i) {
      if (!r) return;
      var hit = list.filter(function (x) { return r.test(x); });
      if (pid !== 'anthropic') hit.sort(function (a, b) { return (ver(b) - ver(a)) || (/preview/.test(a) - /preview/.test(b)); });
      if (hit[0] && !seen[hit[0]]) { seen[hit[0]] = 1; out.push({ t: TIER[i], id: hit[0] }); }
    });
    return out;
  }
  function tierBtns(list, cur, attr) {
    return list.length ? '<div class="as-seg as-tier">' + list.map(function (x) { return '<button type="button" ' + attr + '="' + esc(x.id) + '" class="' + (x.id === cur ? 'on' : '') + '" aria-pressed="' + (x.id === cur) + '">' + x.t[1] + '<small>' + esc(x.id) + ' · ' + x.t[2] + '</small></button>'; }).join('') + '</div>' : '';
  }

  function post(path, body) {
    return fetch(path, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); });
  }
  function prov(id) { return ((st.setup && st.setup.providers) || []).filter(function (p) { return p.id === id; })[0]; }
  // Tool tiles are 'cli-claude' and so on, so the Gemini CLI and the Gemini API key are not the same tile.
  function current() { var s = st.setup || {}; return s.engine === 'api' ? s.provider : CLI[s.engine] ? 'cli-' + s.engine : s.engine; }

  function tile(id, name, sub, on, badge, cls) {
    return '<button type="button" class="as-tile' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-as-pick="' + esc(id) + '" aria-pressed="' + (st.sel === id) + '"><span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span>' + (badge || '') + '</button>';
  }

  function detail() {
    var s = st.setup, id = st.sel; if (!s || !id) return '';
    var using = current() === id;
    if (/^cli-/.test(id) && CLI[id.slice(4)]) {
      id = id.slice(4); var c = (s.cli || []).filter(function (x) { return x.id === id; })[0] || {};
      return '<div class="as-detail"><h3>' + esc(CLI[id][0]) + '</h3>'
        + '<p>' + (c.found ? '설치 확인 · 로그인 상태는 이 도구에서 확인하세요.' : '이 PC에서 찾지 못했어요. <b>AI_연결_도우미.cmd</b>로 설치하거나, 아래 API 키 방식을 골라 주세요.') + '</p>'
        + (id === 'gemini' ? '<p class="as-warn">구독 계정으로 로그인할 수 없으면 Gemini의 API 키 연결 조건을 확인하세요.</p>' : '')
        + (CLI_TIER[id] ? '<div class="as-f col"><span>모델</span>' + tierBtns(CLI_TIER[id].map(function (x, i) { return { t: TIER[i], id: x }; }), c.model || '', 'data-as-clitier') + '</div>' : '')
        + '<label class="as-f"><span>' + (CLI_TIER[id] ? '직접 입력' : '모델') + '</span><input type="text" data-as-climodel list="asCliModels" spellcheck="false" value="' + esc(c.model || '') + '" placeholder="' + esc(c.toolModel ? '비워 두면 도구 설정: ' + c.toolModel : '비워 두면 도구 기본값') + '"><button type="button" class="ghost s" data-as-clisave="' + id + '">모델 저장</button></label>'
        + '<datalist id="asCliModels">' + (CLI_MODELS[id] || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'
        + '<p class="as-hint">모델 저장은 도구를 전환하지 않습니다. 입력 예　' + esc((CLI_MODELS[id] || []).join(' · ')) + ' (이름은 도구가 받는 그대로)</p>'
        + '<div class="as-acts"><button type="button" class="primary" data-as-use="' + id + '"' + (c.found ? '' : ' disabled') + '>' + (using ? '현재 사용 중' : '이 도구로 전환') + '</button></div></div>';
    }
    if (id === 'auto') {
      return '<div class="as-detail"><h3>자동 선택</h3><p>이 PC에 깔린 도구(Claude Code → Codex → Gemini CLI) 중 먼저 찾은 걸 쓰고, 없으면 아래에서 저장한 API를 써요.</p>'
        + '<div class="as-acts"><button type="button" class="primary" data-as-use="auto">' + (using ? '현재 사용 중' : '자동 선택으로 전환') + '</button></div></div>';
    }
    var p = prov(id); if (!p) return '';
    var m = st.models[id], t = st.test && st.test.id === id ? st.test : null;
    var keyPh = p.key ? (p.keyFrom === 'saved' ? '저장됨 · 비우면 기존 키 유지' : '환경 변수 사용 · 새 키 입력 시 우선 적용') : (p.needsKey ? 'API 키 미등록 · 붙여넣기' : '필요할 때만 입력');
    return '<div class="as-detail"><h3>' + esc(p.label) + '</h3><p>' + esc(p.note || '') + (p.keyUrl ? ' · <a href="' + esc(p.keyUrl) + '" target="_blank" rel="noopener">' + (p.local ? '내려받기' : '키 만들기') + ' ↗</a>' : '') + '</p>'
      + (p.editUrl ? '<label class="as-f"><span>주소</span><input type="text" data-as-url spellcheck="false" value="' + esc(p.url || '') + '" placeholder="' + esc(p.defaultUrl || 'https://…/v1') + '"></label>' : '')
      + (p.needsKey || p.id === 'custom' || p.key ? '<label class="as-f"><span>API 키</span><input type="password" data-as-key autocomplete="off" spellcheck="false" placeholder="' + esc(keyPh) + '">' + (p.keyFrom === 'saved' ? '<button type="button" class="ghost s" data-as-forget title="저장한 키 지우기">저장한 키 삭제</button>' : '') + '</label>' : '')
      + modelRow(p, m)
      + (t ? (t.ok ? '<div class="as-res ok"><b>연결 성공</b> <small>' + esc(t.model || '') + ' · ' + ((t.ms || 0) / 1000).toFixed(1) + '초</small><q>' + esc(t.said || '') + '</q></div>'
        : '<div class="as-res bad"><b>연결 실패</b><code>' + esc(t.error || '') + '</code><button type="button" class="ghost s" data-as-help>문제 해결</button></div>') : '')
      + '<p class="as-hint">모델 목록은 AI를 열 때 한 번 불러와요(요금 없음). 연결 시험은 선택한 주소로 보냅니다. 시험은 사용량 표에 잡히지 않으며 요금이 발생할 수 있습니다.</p>'
      + '<div class="as-acts"><button type="button" class="ghost" data-as-test' + (st.busy && st.busy !== 'list' ? ' disabled' : '') + '>' + (st.busy === 'test' ? '시험 중…' : '실제 요청으로 연결 시험') + '</button>'
      + '<button type="button" class="primary" data-as-save' + (st.busy && st.busy !== 'list' ? ' disabled' : '') + '>' + (using ? '현재 연결 저장' : '저장하고 이 AI로 전환') + '</button></div></div>';
  }

  // mpick-v1: 3 buttons + one drop-down (loaded by itself); typing a name stays possible under '직접 입력…'.
  function modelRow(p, m) {
    var cur = st.cur[p.id] != null ? st.cur[p.id] : (p.model || ''), tl = tiers(p.id, m), tag = {};
    tl.forEach(function (x) { tag[x.id] = ' · ' + x.t[1] + ' ' + x.t[2]; });
    var ids = m && m.models || [], inList = !cur || ids.indexOf(cur) >= 0, typed = st.typed[p.id] || !ids.length || !inList;
    var opts = '<option value="">' + esc(m && m.pick ? '알아서 고르기 (' + m.pick + ')' : '알아서 고르기') + '</option>'
      + ids.map(function (x) { return '<option value="' + esc(x) + '"' + (x === cur ? ' selected' : '') + '>' + esc(x + (tag[x] || '')) + '</option>'; }).join('')
      + '<option value="__typed"' + (typed && ids.length ? ' selected' : '') + '>직접 입력…</option>';
    return '<div class="as-f col"><span>모델</span>' + (tl.length ? tierBtns(tl, cur, 'data-as-tier') : TIER_RX[p.id] ? '<div class="as-seg as-tier as-tier-wait">' + TIER.filter(function (t, i) { return TIER_RX[p.id][i]; }).map(function (t) { return '<button type="button" disabled>' + t[1] + '<small>' + (st.busy === 'list' ? '목록 불러오는 중…' : '키 저장 후 자동 · ' + t[2]) + '</small></button>'; }).join('') + '</div>' : '')
      + '<div class="as-mrow">' + (ids.length ? '<select data-as-msel aria-label="모델 목록">' + opts + '</select>' : '<span class="as-mwait">' + (st.busy === 'list' ? '모델 목록 불러오는 중…' : m && m.error ? '모델 목록을 불러오지 못했어요' : p.needsKey && !p.key ? '키를 넣고 저장하면 목록이 떠요' : '목록 없음') + '</span>')
      + '<input type="text" data-as-model spellcheck="false" class="' + (typed ? '' : 'as-hide') + '" value="' + esc(cur) + '" placeholder="모델 이름">'
      + '<button type="button" class="ghost s" data-as-list title="모델 목록 다시 불러오기">' + (st.busy === 'list' ? '…' : '↻') + '</button></div>'
      + (m && m.error ? '<p class="as-err">' + esc(m.error) + '</p>' : '') + '</div>';
  }
  // Loads the list once per AI when it is opened and a key (or no key) is there; nothing is sent until then.
  function autoList() {
    var p = prov(st.sel); if (!p || st.busy || st.models[p.id] || st.asked[p.id]) return;
    if (p.needsKey && !p.key || p.id === 'custom' && !p.url) return;
    st.asked[p.id] = 1; setTimeout(list, 0);
  }

  function html() {
    var s = st.setup;
    if (!s) return '<div class="as-load">불러오는 중…</div>';
    if (s.error) return '<p class="as-err">' + esc(s.error) + '</p>' + (s.retry ?
      '<button type="button" class="ghost" data-as-retry>다시 불러오기</button><details><summary>진단 상세</summary>' + esc(s.detail) + '</details>' : '');
    var cur = current(), found = {}; (s.cli || []).forEach(function (c) { found[c.id] = c.found; });
    var curName = cur === 'auto' ? '자동' : /^cli-/.test(cur) && CLI[cur.slice(4)] ? CLI[cur.slice(4)][0] : prov(cur) ? s.label : cur === 'off' ? '꺼짐' : cur === 'manual' ? '요청문 복사' : '-';
    var useName = s.using ? (s.using === 'api' ? s.label : CLI[s.using] ? CLI[s.using][0] : s.using) : '';
    return '<div class="as-now">저장된 연결 <b>' + esc(curName) + '</b>' + (s.engine === 'api' && !s.ready ? ' <em class="as-warnb">연결 확인 필요</em>' : '') + (useName ? ' <span class="as-model">실제 사용　' + esc(cur === 'auto' ? useName + ' · ' : '') + '모델 <b>' + esc(s.usingModel || '도구 기본값 또는 미확인') + '</b></span>' : '') + '</div>'
      + '<h4>구독 도구가 설치됐는지만 확인해요.</h4><div class="as-grid">'
      + tile('auto', '자동', '깔린 도구 → 저장한 API 순', cur === 'auto', '', 'sel-' + (st.sel === 'auto'))
      + ['claude', 'codex', 'gemini'].map(function (id) { return tile('cli-' + id, CLI[id][0], CLI[id][1], cur === 'cli-' + id, '<em class="as-b ' + (found[id] ? 'y' : 'n') + '">' + (found[id] ? '설치됨' : '없음') + '</em>', 'sel-' + (st.sel === 'cli-' + id)); }).join('') + '</div>'
      + '<h4>API 키 · 내 PC AI　<small>아래에서 저장해야 연결이 바뀝니다.</small></h4><div class="as-grid">'
      + s.providers.map(function (p) { return tile(p.id, p.label.replace(/ \(.*\)$/, ''), p.local ? '이 PC에서 실행' : p.id === 'custom' ? 'OpenAI 호환 주소' : p.id === 'openrouter' ? '키 하나로 여러 AI' : 'API 키', cur === p.id, p.key || !p.needsKey && p.id !== 'custom' ? '<em class="as-b y">' + (p.key ? '키 있음' : '키 필요 없음') + '</em>' : '', 'sel-' + (st.sel === p.id)); }).join('') + '</div>'
      + detail()
      + '<p class="as-foot">입력한 키는 이 PC에 저장됩니다. API 이용료는 제공사 기준이며 내 PC에서 실행할 때는 기기 자원을 씁니다.</p>';
  }

  // ── v5.22: 📝 내 설정 (GitHub #2) and 📊 사용량 · 한도 (jacob) ──
  function tabs() { return '<div class="as-tabs">' + [['ai', '연결 · 모델'], ['notes', '공통 이야기 메모'], ['usage', '자동 작성 · 사용량']].map(function (t) { return '<button type="button" data-as-tab="' + t[0] + '" aria-pressed="' + (st.tab === t[0]) + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  function squadNames() { try { var d = Y.data && Y.data(); return ((d && d.squad) || []).map(function (p) { return p.name; }).filter(Boolean); } catch (e) { return []; } }
  function notesHtml() {
    var n = st.notes; if (!n) return '<div class="as-load">불러오는 중…</div>'; if (n.error) return '<p class="as-err">' + esc(n.error) + '</p>';
    var rows = (n.players || []).concat([{ name: '', note: '' }]);
    return '<p class="as-hint">이 PC의 모든 커리어에서 공유합니다. 신문·칼럼·비서 대화를 요청할 때 선택한 AI에 함께 전달될 수 있으니 민감한 정보는 빼세요.</p>'
      + '<label class="as-f col"><span>세계관 · 이야기 설정</span><textarea data-as-world rows="4" maxlength="' + (n.worldMax || 1500) + '" placeholder="예: 구단주는 이 팀 팬 출신이다. 감독은 은퇴한 이 팀 레전드다. 라이벌은 옆 동네 클럽이다.">' + esc(n.world || '') + '</textarea></label>'
      + '<h4>선수별 설정 <small>최대 ' + (n.playersMax || 40) + '명</small></h4><div class="as-prows">'
      + rows.map(function (r) { return '<div class="as-prow"><input type="text" data-as-pname aria-label="선수 이름" list="asSquad" maxlength="60" placeholder="선수 이름" value="' + esc(r.name) + '"><input type="text" data-as-pnote aria-label="선수 이야기" maxlength="' + (n.playerMax || 200) + '" placeholder="예: 감독의 아들이다 · 유스 출신 주장 · 팬들이 \'작은 왕\'이라 부른다" value="' + esc(r.note) + '"></div>'; }).join('') + '</div>'
      + '<datalist id="asSquad">' + squadNames().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'
      + '<div class="as-acts"><button type="button" class="ghost" data-as-prow>선수 추가</button><button type="button" class="primary" data-as-notesave' + (st.busy ? ' disabled' : '') + '>공통 메모 저장</button></div>';
  }
  function num(n) { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n); }
  function money(x, cur) { return x == null ? '' : cur === '₩' ? '≈ ₩' + Math.round(x).toLocaleString() : '≈ $' + (x < 1 ? x.toFixed(3) : x.toFixed(2)); }
  function usageHtml() {
    var u = st.usage; if (!u) return '<div class="as-load">불러오는 중…</div>'; if (u.error) return '<p class="as-err">' + esc(u.error) + '</p>';
    var k = function (t, x) { return '<div class="as-k"><small>' + t + '</small><b>' + (x.est ? '약 ' : '') + num(x.tok) + '</b><span>' + x.req + '번' + (x.cost != null ? ' · ' + money(x.cost, u.currency) : '') + '</span></div>'; };
    var max = Math.max.apply(null, (u.days || []).map(function (d) { return d.tok; }).concat([1]));
    var lim = function (key, label) { return '<label class="as-f"><span>' + label + '</span><input type="number" min="0" step="1000" data-as-lim="' + key + '" value="' + (u[key] || '') + '" placeholder="없음 (토큰 수)"></label>'; };
    var reached = [];
    if (+u.dayLimit > 0 && u.today && +u.today.tok >= +u.dayLimit) reached.push('일간');
    if (+u.monthLimit > 0 && u.month && +u.month.tok >= +u.monthLimit) reached.push('월간');
    var warning = reached.length ? '<p role="status" class="lv-why">' + reached.join(' · ') + ' 토큰 한도에 도달했습니다. 새 요청 전에 사용량과 한도를 확인하세요.</p>' : '';
    return warning + levelHtml(u) + '<h4>사용량　<small>이 PC에서 집계한 토큰 수 · PC 날짜 기준</small></h4><div class="as-ks">' + k('오늘', u.today) + k('이번 달', u.month) + k('누적', u.all) + '</div>'
      + '<div class="as-bars" title="최근 14일 토큰">' + (u.days || []).map(function (d) { return '<i style="height:' + Math.max(2, Math.round(d.tok / max * 100)) + '%" title="' + esc(d.day + ' · ' + num(d.tok)) + '"></i>'; }).join('') + '</div>'
      + '<h4>토큰 한도 <small>새 요청 전에 확인합니다. 빈칸 또는 0은 제한 없음</small></h4><div class="as-lims">' + lim('dayLimit', '일간') + lim('monthLimit', '월간') + '</div>'
      + '<h4>예상 비용 <small>100만 토큰당 단가 · 입력과 출력을 모두 적어야 양쪽이 집계됩니다.</small></h4><div class="as-lims"><label class="as-f"><span>입력</span><input type="number" min="0" step="0.01" data-as-price="priceIn" value="' + (u.priceIn || '') + '" placeholder="예: 3"></label><label class="as-f"><span>출력</span><input type="number" min="0" step="0.01" data-as-price="priceOut" value="' + (u.priceOut || '') + '" placeholder="예: 15"></label><label class="as-f"><span>단위</span><select data-as-cur><option' + (u.currency !== '₩' ? ' selected' : '') + '>$</option><option' + (u.currency === '₩' ? ' selected' : '') + '>₩</option></select></label></div>'
      + '<div class="as-acts"><button type="button" class="primary" data-as-usesave' + (st.busy ? ' disabled' : '') + '>한도 · 단가 저장</button><button type="button" class="ghost" data-as-reset>사용량 기록만 삭제</button></div>'
      + ((u.byAi || []).length ? '<h4>AI별</h4><div class="as-list">' + u.byAi.map(function (x) { return '<div><b>' + esc(x.ai) + '</b><span>' + x.req + '번 · ' + (x.est ? '약 ' : '') + num(x.tok) + '</span></div>'; }).join('') + '</div>' : '')
      + ((u.last || []).length ? '<h4>최근 요청</h4><div class="as-list">' + u.last.slice(0, 8).map(function (x) { return '<div><span>' + esc(x.at) + '</span><b>' + esc(x.ai || '') + '</b><span>' + (x.est ? '약 ' : '') + num(x.tok) + '</span></div>'; }).join('') + '</div>' : '')
      + '<p class="as-foot">API는 회사가 알려 준 실제 토큰 수예요. 구독 로그인 도구(Claude Code · Codex · Gemini CLI)는 숫자를 알려 주지 않아서 글자 수로 어림한 값(약)이에요. 정확한 요금은 각 회사 사이트 기준이에요.</p>';
  }

  // ── v5.24 AI 강도 (시안 B): four cards, my plan picks the recommended one, per-feature switches, this career only ──
  var LVS = [
    ['off', '끄기', 0, ['AI 안 써요', '모든 화면이 미리 만든 기본 글']],
    ['lite', '가볍게', 50, ['신문 1면 칼럼', '선수 평점 한 줄 평', '나머지는 기본 글']],
    ['normal', '보통', 230, ['신문 4면 전부', '경기 기사 · 다음 경기 예고', '팬 채팅 · 비서 대사 · 만평']],
    ['rich', '풍부하게', 430, ['보통 전부 + 더 생생하게', '지난 호와 이어지는 신문', '신문사 여러 곳 (준비 중)']]];
  var PLANS = [['plus', 'ChatGPT Plus', 'normal', ['g', 'g', 'y'], ['편하게', '편하게', '조금 신경']], ['cpro', 'Claude Pro', 'normal', ['g', 'y', 'r'], ['편하게', '조금 신경', '자주 멈춤']],
    ['max', 'Claude Max · ChatGPT Pro', 'rich', ['g', 'g', 'g'], ['편하게', '편하게', '편하게']], ['api', 'API 키', 'lite', ['y', 'y', 'r'], ['시즌 ~2천원', '시즌 ~1만원', '시즌 ~2.5만원']], ['local', '내 PC의 AI', 'lite', ['y', 'r', 'r'], ['PC 잠깐 바쁨', 'FM 느려질 수', '추천 안 함']]];
  var FEATS = [['paper', '📰', '신문', '경기 뒤 · 가볍게부터'], ['art', '✍️', '경기 기사 · 예고', '경기 뒤 · 보통부터'], ['chat', '💬', '팬 채팅 대사', '경기 전 미리 · 보통부터'], ['co', '👩‍💼', '비서 경기 대사', '경기 전 미리 · 보통부터'], ['toon', '🎨', '만평 말풍선', '경기 뒤 · 보통부터'], ['news', '🗞️', '신문사 여러 곳', '풍부하게 · 준비 중']];
  var LV_KO = { off: '끄기', lite: '가볍게', normal: '보통', rich: '풍부하게' }, SRV = { off: 'save', lite: 'save', normal: 'normal', rich: 'rich' };
  function levelHtml(u) {
    if (!Y.aiLevel) return '';
    var d = Y.state && Y.state.data, L = Y.aiLevel(d), c = Y.aiLvLoad(), pl = PLANS.filter(function (p) { return p[0] === c.plan; })[0], cur = L.career || L.set;
    var cards = LVS.map(function (v, i) {
      var rate = v[0] === 'off' ? '<div><span>어떤 AI든</span><b class="g">상관없음</b></div>'
        : (pl ? [pl] : PLANS.slice(0, 2).concat([PLANS[3]])).map(function (p) { return '<div><span>' + esc(p[1]) + '</span><b class="' + p[3][i - 1] + '">' + p[4][i - 1] + '</b></div>'; }).join('');
      return '<button type="button" class="lv-c' + (cur === v[0] ? ' on' : '') + (pl && pl[2] === v[0] ? ' rec' : '') + '" aria-pressed="' + (cur === v[0]) + '" data-as-lv="' + v[0] + '"><b class="lv-n">' + v[1] + (pl && pl[2] === v[0] ? ' <em>추천</em>' : '') + '</b>'
        + '<span class="lv-big">' + v[2] + '<small>회 예상 / 시즌</small></span><i class="lv-m"><u style="width:' + Math.round(v[2] / 4.3) + '%"></u></i>'
        + '<ul>' + v[3].map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul><div class="lv-pl">' + rate + '</div></button>';
    }).join('');
    var lvOk = function (f) { var lv = L.lv; return lv === 'rich' || (lv === 'normal' && f !== 'news') || (lv === 'lite' && f === 'paper'); };
    return '<h4>AI 자동 작성 범위 <small>약 50경기 기준 예시입니다. 실제 요청 수와 비용은 달라집니다.</small></h4>'
      + '<div class="as-now"><span>공통 <b>' + LV_KO[L.set] + '</b></span><span>이 커리어 <b>' + (LV_KO[L.career] || '공통 따름') + '</b></span><span class="as-model">현재 적용 <b>' + LV_KO[L.lv] + '</b></span></div>'
      + '<p class="as-hint">요금제는 공통 강도와 작성 항목을 함께 바꿉니다. 카드 선택은 ' + (L.career ? '이 커리어의 강도만 바꿉니다.' : '공통 강도와 작성 항목을 바꿉니다.') + ' 적용 전 차이를 확인하세요.</p>'
      + '<div class="lv-plan"><span>요금제별 추천</span>' + PLANS.map(function (p) { return '<button type="button" data-as-plan="' + p[0] + '" class="' + (c.plan === p[0] ? 'on' : '') + '">' + esc(p[1]) + '</button>'; }).join('') + '</div>'
      + (L.why ? '<p class="lv-why">지금은 ' + esc(L.why) + ' 잠깐 <b>가볍게</b>로 쓰고 있어요. 지나면 ' + LV_KO[cur] + '(으)로 돌아가요.</p>' : '')
      + '<div class="lv-cards">' + cards + '</div>'
      + '<details class="lv-more"' + (st.lvOpen ? ' open' : '') + '><summary data-as-lvmore>공통 작성 항목 · 커리어별 강도</summary><p class="as-hint">체크는 모든 커리어에 저장됩니다. 현재 강도에서 작성하지 않는 항목은 체크해도 대기합니다.</p><div class="lv-feats">' + FEATS.map(function (f) {
        return '<label class="' + (lvOk(f[0]) ? '' : 'dim') + '"><input type="checkbox" data-as-feat="' + f[0] + '"' + (c.feats[f[0]] ? ' checked' : '') + '><span>' + f[2] + '<small>' + (lvOk(f[0]) ? '' : '대기 · ') + f[3] + '</small></span></label>';
      }).join('') + '</div>'
      + (document.documentElement.dataset.uiskin === 'pixel-town' ? '<h4>야고비 월드 · 직접 요청</h4><div class="lv-feats">'+ [["coach", "수석 코치"], ["shape", "전술 코치"], ["scout", "스카우트"], ["player", "선수 작가"], ["fan", "팬 반응"], ["paper", "지역 기자"], ["academy", "유스 코치"], ["tv", "해설위원"], ["review", "경기 분석관"], ["contracts", "단장"], ["history", "구단 역사가"], ["film", "다큐 작가"], ["board", "구단주 회의"], ["interview", "기자회견"], ["memoir", "자서전 편집자"]].map(function(f){return '<label><input type="checkbox" data-wt-feature="'+f[0]+'" '+((c.world20||{})[f[0]]===false?'':'checked')+'><span>'+esc(f[1])+'<small>직접 누를 때만</small></span></label>'}).join('')+'</div><p class="as-foot">끄기에서는 전송하지 않습니다. 하루 또는 월 한도에 도달하면 기기 분석만 사용합니다.</p>' : '')   // 6.0.30 Fable R-1: only while 픽셀 타운 is the theme
      + (d ? '<label class="as-f lv-car"><span>커리어 강도 · ' + esc(d.club || '') + '</span><select data-as-carlv><option value="">공통 강도 따르기</option>' + LVS.map(function (v) { return '<option value="' + v[0] + '"' + (L.career === v[0] ? ' selected' : '') + '>' + v[1] + '</option>'; }).join('') + '</select></label>' : '')
      + '<p class="as-foot">직접 부탁한 글은 요청할 때만 씁니다. 자동 작성을 꺼도 연결과 시즌 말 AI 설정은 유지됩니다. 한도에 가까워지면 자동 작성을 잠시 줄입니다.</p></details>';
  }
  // aiLvLoad returns the memoized object. Never mutate it while comparing a plan or level.
  function previewLevel(ov, button) {
    var d = Y.state && Y.state.data, L = Y.aiLevel(d), c = Y.aiLvLoad();
    var plan = PLANS.find(function (p) { return p[0] === button.getAttribute('data-as-plan'); });
    var lv = plan ? plan[2] : button.getAttribute('data-as-lv'), local = !!L.career && !plan;
    if (!LV_KO[lv]) return;
    var next = local ? c : Object.assign({}, c, { lv: lv, feats: Y.aiLvPreset(lv) }), rows = [];
    function diff(title, a, b) {
      if (a !== b) rows.push('<li><span>' + esc(title) + '</span><span>' + esc(a) + ' → <b>' + esc(b) + '</b></span></li>');
    }
    if (plan) {
      var prev = PLANS.find(function (p) { return p[0] === c.plan; });
      next.plan = plan[0]; diff('요금제', prev ? prev[1] : '미선택', plan[1]);
    }
    diff(local ? '커리어 강도' : '공통 강도', LV_KO[local ? L.career : c.lv], LV_KO[lv]);
    FEATS.forEach(function (f) { diff(f[2], c.feats[f[0]] ? '켬' : '끔', next.feats[f[0]] ? '켬' : '끔'); });
    var dialog = document.createElement('dialog');
    dialog.className = 'as-change'; dialog.setAttribute('aria-label', '자동 작성 변경 확인');
    dialog.innerHTML = '<h3>자동 작성 변경 확인</h3><p>' + (local ? '이 커리어의 강도만 바뀝니다. 공통 작성 항목은 유지됩니다.' : '모든 커리어에 적용합니다.' + (L.career ? ' 이 커리어의 개별 강도는 유지합니다.' : ''))
      + '</p><ul>' + (rows.join('') || '<li>변경할 값이 없습니다.</li>') + '</ul>'
      + '<p>연결, 키, 한도와 기록은 유지됩니다. 자동 작성이 늘면 사용량과 비용이 늘 수 있습니다.</p>'
      + '<div class="as-acts"><button autofocus type="button" class="ghost" data-as-cancel>' + (rows.length ? '취소' : '닫기') + '</button>'
      + (rows.length ? '<button type="button" class="primary" data-as-apply>' + rows.length + '개 적용</button>' : '') + '</div>';
    dialog.addEventListener('close', function () { dialog.remove(); }, { once: true });
    dialog.onclick = function (e) {
      if (e.target.hasAttribute('data-as-cancel')) return dialog.close();
      if (!e.target.hasAttribute('data-as-apply')) return;
      dialog.close();
      var now = Y.state && Y.state.data;
      if (!ov.isConnected || c !== Y.aiLvLoad() || (local && (!now || (d.career || d.club) !== (now.career || now.club)))) {
        render(); if (Y.toast) Y.toast('AI', '설정이 바뀌었습니다. 다시 선택하세요.', ''); return;
      }
      if (local) Y.aiLvCareerSet(d, lv);
      lvSet(next);
      if (Y.toast) Y.toast('AI', (local ? '커리어 강도' : '공통 강도') + ' · ' + LV_KO[lv], '');
    };
    dialog.addEventListener('keydown', function (e) { if (e.key === 'Escape') e.stopPropagation(); });
    ov.appendChild(dialog); dialog.showModal();
  }
  function lvSet(c) { Y.aiLvSave(c); post('/api/ai/usage', { mode: SRV[c.lv] || 'normal' }).then(function (u) { st.usage = u; render(); try { Y.rerender && Y.rerender(); } catch (x) { } }); render(); }
  function loadNotes() { return fetch('/api/ai/notes', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (n) { st.notes = n; render(); }).catch(function (e) { st.notes = { error: '메모를 읽지 못했어요. 창을 다시 열어 주세요.' }; render(); }); }
  function loadUsage() { return fetch('/api/ai/usage', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (u) { st.usage = u; render(); }).catch(function (e) { st.usage = { error: '사용량을 읽지 못했어요. 창을 다시 열어 주세요.' }; render(); }); }
  function notesForm() { var box = document.querySelector('.as-ov .as-body'), out = { world: (box.querySelector('[data-as-world]') || {}).value || '', players: [] }; [].forEach.call(box.querySelectorAll('.as-prow'), function (r) { var n = r.querySelector('[data-as-pname]').value.trim(), t = r.querySelector('[data-as-pnote]').value.trim(); if (n && t) out.players.push({ name: n, note: t }); }); return out; }
  function css() {
    if (document.getElementById('asCss522')) return; var e = document.createElement('style'); e.id = 'asCss522';
    e.textContent = '.as-box:has(.lv-cards){width:min(900px,100%)}.lv-plan{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:0 0 8px;font-size:12.5px}.lv-plan>span{color:var(--muted);font-weight:700;margin-right:4px}.lv-plan button{border:1px solid var(--line,var(--uin13, #2a3446));background:transparent;color:inherit;font:inherit;border-radius:7px;padding:3px 9px;cursor:pointer}.lv-plan button.on{border-color:var(--acc);background:rgba(var(--acc-rgb),.16);font-weight:800}'
      + '.lv-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}@media(max-width:700px){.lv-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}'
      + '.lv-c{display:flex;flex-direction:column;gap:6px;text-align:left;border:1px solid var(--line,var(--uin13, #2a3446));background:var(--soft,rgba(255,255,255,.03));color:inherit;font:inherit;border-radius:11px;padding:10px;cursor:pointer}.lv-c:hover{border-color:var(--muted)}.lv-c.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset;background:rgba(var(--acc-rgb),.08)}'
      + '.lv-n{font-size:15px;font-weight:900}.lv-n em{font-style:normal;font-size:10.5px;font-weight:800;background:var(--acc);color:var(--uin7, #0c0e11);border-radius:4px;padding:0 5px;margin-left:3px;vertical-align:2px}.lv-big{font-size:22px;font-weight:900;font-variant-numeric:tabular-nums;line-height:1}.lv-big small{font-size:11.5px;color:var(--muted);font-weight:600;margin-left:3px}'
      + '.lv-m{display:block;height:5px;border-radius:3px;background:rgba(var(--uin24r, 127, 127, 127), .2);overflow:hidden}.lv-m u{display:block;height:100%;background:var(--acc)}.lv-c ul{margin:0;padding-left:15px;font-size:12px;line-height:1.45;color:var(--muted);flex:1}'
      + '.lv-pl{border-top:1px solid var(--line,var(--uin13, #2a3446));padding-top:6px;display:grid;gap:2px;font-size:11.5px}.lv-pl div{display:flex;justify-content:space-between;gap:4px}.lv-pl span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lv-pl b{white-space:nowrap}.lv-pl .g{color:var(--uic5_15_1, #34c38f)}.lv-pl .y{color:var(--uic2_15_1, #e8a33d)}.lv-pl .r{color:var(--uic1_13_2, #e5534b)}'
      + '.lv-why{margin:0 0 8px;font-size:12.5px;padding:6px 9px;border-radius:8px;background:rgba(var(--uic2_15_1r, 232, 163, 61), .13);color:var(--uic3_17_1, #f2c27a)}.lv-more{margin-top:8px;font-size:13px}.lv-more summary{cursor:pointer;color:var(--muted);font-weight:700}'
      + '.lv-feats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:8px 0}@media(max-width:700px){.lv-feats{grid-template-columns:repeat(2,minmax(0,1fr))}}.lv-feats label{display:flex;gap:6px;align-items:flex-start;padding:6px 8px;border-radius:8px;background:var(--soft,rgba(255,255,255,.03));cursor:pointer}.lv-feats label.dim{opacity:.5}.lv-feats small{display:block;font-size:11px;color:var(--muted)}.lv-car{display:flex!important;align-items:center;gap:8px;max-width:none}.lv-car span{white-space:nowrap}.lv-car select{width:auto}'
      + '.as-tabs{display:flex;gap:6px;margin:4px 0 12px}.as-tabs button{flex:1;padding:8px 10px;border-radius:9px;border:1px solid var(--line,var(--uin13, #2a3446));background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer}.as-tabs button.on{background:rgba(var(--acc-rgb),.16);border-color:var(--acc)}'
      + '.as-model{margin-left:auto;font-size:12px;opacity:.9}.as-hint{font-size:12.5px;opacity:.8;margin:6px 0}.as-f.col{flex-direction:column;align-items:stretch}.as-f.col>span{width:auto;max-width:none}.as-f textarea{width:100%;box-sizing:border-box;resize:vertical;font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line,var(--uin13, #2a3446));background:rgba(0,0,0,.15);color:inherit}'
      + '.as-prows{display:flex;flex-direction:column;gap:6px}.as-prow{display:grid;grid-template-columns:minmax(110px,.35fr) 1fr;gap:6px}.as-prow input{min-width:0;padding:7px 9px;border-radius:8px;border:1px solid var(--line,var(--uin13, #2a3446));background:rgba(0,0,0,.15);color:inherit;font:inherit}'
      + '.as-ks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.as-k{padding:10px 12px;border-radius:10px;background:rgba(var(--acc-rgb),.08)}.as-k small,.as-k span{display:block;font-size:11.5px;opacity:.75}.as-k b{font-size:20px}'
      + '.as-bars{display:flex;align-items:flex-end;gap:3px;height:46px;margin:10px 0}.as-bars i{flex:1;background:var(--acc);opacity:.7;border-radius:3px 3px 0 0}'
      + '.as-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.as-seg button{padding:8px;border-radius:9px;border:1px solid var(--line,var(--uin13, #2a3446));background:transparent;color:inherit;font:inherit;cursor:pointer}.as-seg button.on{background:rgba(var(--acc-rgb),.16);border-color:var(--acc)}.as-seg small{display:block;font-size:11px;opacity:.7}'
      + '.as-tier{margin:2px 0 6px}.as-tier small{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.as-tier-wait button{opacity:.55;cursor:default}.as-mrow select option{background:var(--panel,#121924);color:var(--ink,#e8ecf2)}.as-mrow{display:flex;gap:6px;align-items:center}.as-mrow select,.as-mrow input{flex:1;min-width:0;padding:7px 9px;border-radius:8px;border:1px solid var(--line,var(--uin13, #2a3446));background:rgba(0,0,0,.15);color:inherit;font:inherit}.as-mrow .as-hide{display:none}.as-mwait{flex:1;font-size:12.5px;color:var(--muted)}'
      + '.as-lims{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px}.as-list{display:flex;flex-direction:column;gap:3px;font-size:12.5px}.as-list div{display:flex;gap:10px}.as-list div b{flex:1}';
    e.textContent += '.as-ov .as-box{width:min(924px,100%);font-variant-numeric:tabular-nums;line-height:1.5;word-break:keep-all;overflow-wrap:anywhere}'
      + '.as-ov :is(.as-box,.as-change,.as-now,.as-tile,.as-detail,.lv-c,.lv-feats label,.as-k,.as-b,.as-acts button,.as-tabs button,.lv-plan button){border-radius:3px}'
      + '.as-ov .as-box h2,.as-ov .as-change h3{padding-left:11px;border-left:3px solid var(--acc);margin:0 0 6px}'
      + '.as-ov .as-grid{grid-template-columns:repeat(auto-fit,minmax(min(185px,100%),1fr));gap:8px}.as-ov .as-tile{padding:8px 11px}.as-ov .as-tile b{overflow-wrap:anywhere}'
      + '.as-ov :is(.as-now,.as-acts){flex-wrap:wrap}.as-ov .as-now,.as-ov .as-k{background:var(--soft);border:1px solid var(--line)}'
      + '.as-ov .as-now b,.as-ov .as-change b{color:var(--acc-t,var(--acc))}.as-ov .as-tabs button.on{box-shadow:inset 0 -2px var(--acc)}'
      + '.as-ov .as-b.y,.as-ov .lv-pl .g{color:var(--ok)}.as-ov .lv-pl .y,.as-ov .lv-why{color:var(--acc-t,var(--acc))}.as-ov .lv-pl .r{color:var(--bad)}'
      + '.as-ov :is(.as-foot,.as-hint,.lv-feats small,.lv-feats label.dim,.as-k span,.as-k small){font-size:12px;color:var(--muted);opacity:1}'
      + '.as-ov .as-change{width:min(460px,92vw);margin:auto;padding:22px;border:1px solid var(--line);color:var(--ink);background:var(--panel);font-size:14px}'
      + '.as-ov .as-change::backdrop{background:rgba(0,0,0,.6)}.as-ov .as-change ul{padding:0}.as-ov .as-change p{color:var(--muted);font-size:13px}'
      + '.as-ov .as-change li{display:flex;justify-content:space-between;gap:10px;border-block-start:1px solid var(--line);padding:8px 0}'
      + '.as-ov :is(summary,input,button,textarea,select):focus-visible{outline:2px solid var(--acc);outline-offset:2px}';
    e.textContent += '.as-ov .as-box:has([data-as-retry]){height:auto!important;min-height:0!important;align-self:center}'
      + '.as-ov .as-box :is(h4,small,.as-hint,.as-model,.as-foot,.as-b,.as-f>span,.as-k span,.lv-plan,.lv-c li,.lv-pl,.lv-feats label,.lv-why){font-size:13px!important}'
      + '.as-ov .as-box .lv-car{flex-wrap:wrap}.as-ov .as-box .lv-car>span{width:auto;flex:0 1 auto;min-width:0;white-space:normal;max-width:none;overflow-wrap:anywhere}.as-ov .as-box :is(.as-now b,.as-b.y,.lv-pl b,.lv-why){color:var(--ink)!important}';
    document.head.appendChild(e);
  }
  function render() {
    var before = document.activeElement, root = document.querySelector('.as-ov');
    var index = before && root && root.contains(before) && before.getAttributeNames().find(function (n) { return /^data-(as|wt)-/.test(n); });
    paint();
    if (index && !before.isConnected) {
      var focus = Array.from(root.querySelectorAll('[' + index + ']')).find(function (el) { return el.getAttribute(index) === before.getAttribute(index); });
      if (focus) focus.focus({ preventScroll: true });
    }
  }
  function paint() {
    var box = document.querySelector('.as-ov .as-body'); if (!box) return;
    css();
    var tb = document.querySelector('.as-ov .as-tabwrap'); if (tb) tb.innerHTML = tabs();
    if (st.tab !== 'ai') { if (box.getAttribute('data-tab') === st.tab && st.tab === 'notes' && box.querySelector('[data-as-world]') && !st.redraw) return; st.redraw = false; box.setAttribute('data-tab', st.tab); box.innerHTML = st.tab === 'notes' ? notesHtml() : usageHtml(); return; }
    box.setAttribute('data-tab', 'ai');
    var keep = {}; ['key', 'url', 'model'].forEach(function (k) { var el = box.querySelector('[data-as-' + k + ']'); if (el) keep[k] = el.value; });
    var sel0 = box.getAttribute('data-sel');
    box.innerHTML = html(); box.setAttribute('data-sel', st.sel || '');
    if (sel0 === (st.sel || '')) ['key', 'url', 'model'].forEach(function (k) { var el = box.querySelector('[data-as-' + k + ']'); if (el && keep[k] != null) el.value = keep[k]; });
    autoList();
  }
  function form() {
    var box = document.querySelector('.as-ov .as-body'), v = function (k) { var el = box && box.querySelector('[data-as-' + k + ']'); return el ? el.value.trim() : undefined; };
    var o = { provider: st.sel, for: st.sel }, k = v('key'), u = v('url'), m = v('model');
    if (k) o.key = k; if (u !== undefined) o.url = u; if (m !== undefined) o.model = m;
    return o;
  }
  // ai-basic-v1 (FM코리아 12-06·12-11: '설정을 읽지 못했어요: SyntaxError … "not found"'): the basic edition has no AI, so its game
  // answers 404 'not found' here. Say so in words instead of a JSON error.
  var NO_AI = '기본판에서는 준비된 문장을 써요. AI 연결은 ‘야고비 설치·관리 → 판 바꾸기 → AI판’에서 선택해 주세요. 세이브·기록·Y코인·카드는 유지돼요.';
  function checkedSetup(s) {
    if (s && (s.error === NO_AI || s.edition === false)) return { error: NO_AI };
    if (!s || !Array.isArray(s.providers) || !s.providers.every(function (p) {
      return p && typeof p.id === 'string' && p.id && typeof p.label === 'string';
    }) || (s.cli != null && (!Array.isArray(s.cli) || !s.cli.every(function (c) { return c && typeof c.id === 'string'; })))) {
      if (s && typeof s.error === 'string' && s.error) return { error: 'AI 설정을 읽지 못했어요.', retry: true, detail: s.error.slice(0, 180) };
      return { error: 'AI 연결 목록을 확인할 수 없어요. 설정을 다시 불러와 주세요.', retry: true, detail: 'AI 설정 응답의 providers 또는 cli 목록을 확인해 주세요.' };
    }
    return s;
  }
  function load() {
    var session = st;
    st.setup = null;
    render();
    return fetch('/api/ai/setup', { cache: 'no-store' }).then(function (r) {
      if (r.status === 404) return { error: NO_AI };
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (s) {
      if (st !== session) return;
      st.setup = checkedSetup(s);
      if (!st.setup.error && !st.sel) st.sel = current() || 'auto';
      render();
    }).catch(function (e) {
      if (st !== session) return;
      st.setup = { error: 'AI 설정을 읽지 못했어요. 연결을 확인한 뒤 다시 시도해 주세요.', retry: true,
        detail: e instanceof SyntaxError ? 'AI 설정 응답이 JSON 형식이 아닙니다.' : String(e).slice(0, 180) };
      render();
    });
  }
  function done(s, msg) { st.setup = checkedSetup(s); if (st.setup.error) { render(); return; } if (st.models[st.sel] && st.models[st.sel].error) { delete st.models[st.sel]; delete st.asked[st.sel]; } render(); try { Y.toast && Y.toast('🤖', msg, ''); } catch (e) { } try { fetch('/api/ai', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (a) { if (Y.aiFeed) Y.aiFeed(a); }); } catch (e) { } }

  function open(pick, tab) {
    var old = document.querySelector('.as-ov'); if (old) { if (typeof old._ygCloseAi === 'function') old._ygCloseAi(); else old.remove(); }
    var ah = document.querySelector('.ah-ov'); if (ah) { if (typeof ah._ygCloseAi === 'function') ah._ygCloseAi(); else ah.remove(); }
    st = { setup: null, sel: pick || null, models: {}, cur: {}, typed: {}, asked: {}, test: null, busy: '', tab: tab || 'ai', notes: null, usage: null };
    var ov = document.createElement('div'); ov.className = 'tw-ov as-ov';
    ov.innerHTML = '<div class="tw-box as-box" role="dialog" aria-label="AI 설정"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>AI 설정</h2><p class="as-sub">연결할 AI와 자동으로 작성할 글을 따로 고릅니다.</p><div class="as-tabwrap"></div><div class="as-body"></div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape' && !ov.querySelector('dialog[open]')) close(); };
    ov._ygCloseAi = close;
    document.addEventListener('keydown', key);
    ov.addEventListener('change', function (e) {   // v5.24 AI 강도
      var t = e.target, c2;
      if (t.matches && t.matches('[data-as-msel]')) { if (t.value === '__typed') st.typed[st.sel] = true; else { st.typed[st.sel] = false; st.cur[st.sel] = t.value; var mi = ov.querySelector('[data-as-model]'); if (mi) mi.value = t.value; } render(); return; }
      if (t.matches && t.matches('[data-wt-feature]')) { c2=Y.aiLvLoad(); c2.world20=c2.world20||{}; c2.world20[t.getAttribute('data-wt-feature')]=t.checked; Y.aiLvSave(c2); st.redraw=true; render(); return; }
      if (t.matches && t.matches('[data-as-feat]')) { c2 = Y.aiLvLoad(); c2.feats[t.getAttribute('data-as-feat')] = t.checked; Y.aiLvSave(c2); st.redraw = true; render(); return; }
      if (t.matches && t.matches('[data-as-carlv]')) { Y.aiLvCareerSet(Y.state.data, t.value); st.redraw = true; render(); try { Y.rerender && Y.rerender(); } catch (x) { } }
    });
    ov.addEventListener('input', function (e) { var t = e.target, a = t.matches && t.matches('[data-as-model]') ? 'data-as-tier' : t.matches && t.matches('[data-as-climodel]') ? 'data-as-clitier' : ''; if (!a) return; if (a === 'data-as-tier') st.cur[st.sel] = t.value.trim(); ov.querySelectorAll('[' + a + ']').forEach(function (x) { var on = x.getAttribute(a) === t.value.trim(); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); });
    ov.addEventListener('click', function (e) {
      var b;
      if (e.target.closest('[data-as-retry]')) return load();
      if ((b = e.target.closest('[data-as-tier]'))) { st.cur[st.sel] = b.getAttribute('data-as-tier'); st.typed[st.sel] = false; var mi2 = ov.querySelector('[data-as-model]'); if (mi2) mi2.value = st.cur[st.sel]; render(); return; }
      if ((b = e.target.closest('[data-as-clitier]'))) { var ci = ov.querySelector('[data-as-climodel]'), cid = (st.sel || '').slice(4); if (ci) ci.value = b.getAttribute('data-as-clitier'); post('/api/ai/setup', { for: 'cli-' + cid, model: ci ? ci.value : '' }).then(function (s2) { if (s2.error) { try { Y.toast && Y.toast('⚠️', s2.error, ''); } catch (x) { } return; } done(s2, '모델을 ' + (ci ? ci.value : '') + '(으)로 저장했어요'); }); return; }
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      if ((b = e.target.closest('[data-as-tab]'))) { st.tab = b.getAttribute('data-as-tab'); st.redraw = true; render(); if (st.tab === 'notes' && !st.notes) loadNotes(); if (st.tab === 'usage') loadUsage(); return; }
      if ((b = e.target.closest('[data-as-clisave]'))) { var cm = document.querySelector('.as-ov [data-as-climodel]'); post('/api/ai/setup', { for: 'cli-' + b.getAttribute('data-as-clisave'), model: cm ? cm.value.trim() : '' }).then(function (s) { if (s.error) { try { Y.toast && Y.toast('⚠️', s.error, ''); } catch (x) { } return; } done(s, '모델을 저장했어요'); }); return; }
      if (e.target.closest('[data-as-prow]')) { var nf = notesForm(); nf.players.push({ name: '', note: '' }); st.notes.world = nf.world; st.notes.players = nf.players.filter(function (p) { return p.name; }).concat([{ name: '', note: '' }]); st.redraw = true; render(); return; }
      if (e.target.closest('[data-as-notesave]')) { st.busy = 'notes'; post('/api/ai/notes', notesForm()).then(function (n) { st.busy = ''; st.notes = n; st.redraw = true; render(); try { Y.toast && Y.toast('📝', n.error || '내 설정을 저장했어요', n.error ? '' : '다음 AI 글부터 반영돼요'); } catch (x) { } }); return; }
      if (e.target.closest('[data-as-lvmore]')) { st.lvOpen = !st.lvOpen; return; }
      if ((b = e.target.closest('[data-as-lv], [data-as-plan]'))) return previewLevel(ov, b);

      if ((b = e.target.closest('[data-as-mode]'))) { post('/api/ai/usage', { mode: b.getAttribute('data-as-mode') }).then(function (u) { st.usage = u; render(); try { window.dispatchEvent(new Event('yagobi-ai-usage')); } catch (x) { } }); return; }
      if (e.target.closest('[data-as-usesave]')) { var q = function (sel) { var el = document.querySelector('.as-ov ' + sel); return el && el.value !== '' ? +el.value : 0; }, cur = document.querySelector('.as-ov [data-as-cur]');
        post('/api/ai/usage', { dayLimit: q('[data-as-lim="dayLimit"]'), monthLimit: q('[data-as-lim="monthLimit"]'), priceIn: q('[data-as-price="priceIn"]'), priceOut: q('[data-as-price="priceOut"]'), currency: cur ? cur.value : '$' }).then(function (u) { st.usage = u; render(); try { Y.toast && Y.toast('📊', '한도 · 가격을 저장했어요', ''); window.dispatchEvent(new Event('yagobi-ai-usage')); } catch (x) { } }); return; }
      if (e.target.closest('[data-as-reset]')) { try { if (!window.confirm('AI 사용량 기록을 모두 지울까요? (한도 · 가격 설정은 남아요)')) return; } catch (x) { } post('/api/ai/usage', { reset: true }).then(function (u) { st.usage = u; render(); try { window.dispatchEvent(new Event('yagobi-ai-usage')); } catch (x) { } }); return; }
      if ((b = e.target.closest('[data-as-pick]'))) { st.sel = b.getAttribute('data-as-pick'); st.test = null; render(); return; }
      if ((b = e.target.closest('[data-as-use]'))) { post('/api/ai/setup', { engine: b.getAttribute('data-as-use') }).then(function (s) { done(s, 'AI를 바꿨어요'); }); return; }
      if (e.target.closest('[data-as-list]')) return list();
      if (e.target.closest('[data-as-test]')) { st.busy = 'test'; st.test = null; render(); post('/api/ai/test', form()).then(function (t) { t.id = st.sel; st.test = t; }).catch(function (er) { st.test = { id: st.sel, ok: false, error: '연결을 확인하지 못했어요. 설정을 확인한 뒤 다시 시도해 주세요.' }; }).then(function () { st.busy = ''; render(); }); return; }
      if (e.target.closest('[data-as-save]')) { var f = form(); f.engine = 'api'; st.busy = 'save'; render(); post('/api/ai/setup', f).then(function (s) { st.busy = ''; done(s, (prov(st.sel) || {}).label + '로 쓰도록 저장했어요'); }).catch(function () { st.busy = ''; render(); }); return; }
      if (e.target.closest('[data-as-forget]')) { if (!window.confirm('이 PC에 저장한 키를 삭제할까요? 환경 변수는 유지됩니다.')) return; post('/api/ai/setup', { for: st.sel, clearKey: true }).then(function (s) { done(s, '저장한 키를 지웠어요'); }); return; }
      if (e.target.closest('[data-as-help]')) { var er = st.test && st.test.error; try { Y.loadMod('aihelp', function () { Y.mods.aihelp.open(er); }); } catch (x) { } return; }
    });
    render(); ov.querySelector('.as-tabs .on').focus(); load(); if (st.tab === 'notes') loadNotes(); if (st.tab === 'usage') loadUsage();
  }
  function list() {
    var f = form(); st.busy = 'list'; render();
    post('/api/ai/models', f).then(function (m) { if (!m || !Array.isArray(m.models)) throw new Error('models'); st.models[f.provider] = m; }).catch(function (e) { st.models[f.provider] = { error: '모델 목록을 읽지 못했어요. 다시 시도해 주세요.' }; }).then(function () { st.busy = ''; render(); });
  }
  Y.mods.aisetup = { open: open };
})();
