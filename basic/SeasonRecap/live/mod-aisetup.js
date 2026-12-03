/* Yagobi v5.19 — ⚙️ AI 고르기 (jacob: "사람마다 쓰는 AI 다르니까 다 맞춰줘"). Pick the AI that writes for 야고비:
   a tool already signed in on this PC (Claude Code, Codex, Gemini CLI), an API key (Claude, ChatGPT, Gemini, Grok,
   DeepSeek, OpenRouter), an AI running on this PC (Ollama, LM Studio), or any OpenAI-compatible address.
   The key goes only to this PC's 야고비 (kept in the person's app-data folder) and comes back masked. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var CLI = { claude: ['Claude Code', 'Pro·Max 구독'], codex: ['Codex', 'ChatGPT 구독'], gemini: ['Gemini CLI', '구글 로그인 막힘'] };
  var ICON = { claude: '🟠', codex: '🟢', gemini: '🔷', anthropic: '🟠', openai: '🟢', xai: '✖️', deepseek: '🐋', openrouter: '🔀', ollama: '🦙', lmstudio: '🖥️', custom: '🔧' };
  var st = { setup: null, sel: null, models: {}, test: null, busy: '' };

  function post(path, body) {
    return fetch(path, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(function (r) { return r.json(); });
  }
  function prov(id) { return ((st.setup && st.setup.providers) || []).filter(function (p) { return p.id === id; })[0]; }
  // Tool tiles are 'cli-claude' and so on, so the Gemini CLI and the Gemini API key are not the same tile.
  function current() { var s = st.setup || {}; return s.engine === 'api' ? s.provider : CLI[s.engine] ? 'cli-' + s.engine : s.engine; }

  function tile(id, name, sub, on, badge, cls) {
    return '<button type="button" class="as-tile' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" data-as-pick="' + esc(id) + '"><i>' + (ICON[id.replace(/^cli-/, '')] || (id === 'auto' ? '✨' : '🤖')) + '</i><span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></span>' + (badge || '') + '</button>';
  }

  function detail() {
    var s = st.setup, id = st.sel; if (!s || !id) return '';
    var using = current() === id;
    if (/^cli-/.test(id)) {
      id = id.slice(4); var c = (s.cli || []).filter(function (x) { return x.id === id; })[0] || {};
      return '<div class="as-detail"><h3>' + (ICON[id] || '') + ' ' + esc(CLI[id][0]) + '</h3>'
        + '<p>' + (c.found ? '✅ 이 PC에 설치돼 있어요. 구독 계정으로 로그인돼 있으면 바로 써요.' : '⚠️ 이 PC에서 찾지 못했어요. <b>AI_연결_도우미.cmd</b>로 설치하거나, 아래 API 키 방식을 골라 주세요.') + '</p>'
        + (id === 'gemini' ? '<p class="as-warn">구글이 개인 계정의 CLI 로그인을 막았어요. Gemini는 <b>Gemini (API 키)</b>를 고르는 게 가장 쉬워요.</p>' : '')
        + '<div class="as-acts"><button type="button" class="primary" data-as-use="' + id + '"' + (c.found ? '' : ' disabled') + '>' + (using ? '✓ 지금 쓰는 중' : '💾 이걸로 쓰기') + '</button></div></div>';
    }
    if (id === 'auto') {
      return '<div class="as-detail"><h3>✨ 자동</h3><p>이 PC에 깔린 도구(Claude Code → Codex → Gemini CLI) 중 먼저 찾은 걸 쓰고, 없으면 아래에서 저장한 API를 써요.</p>'
        + '<div class="as-acts"><button type="button" class="primary" data-as-use="auto">' + (using ? '✓ 지금 쓰는 중' : '💾 자동으로 쓰기') + '</button></div></div>';
    }
    var p = prov(id); if (!p) return '';
    var m = st.models[id], t = st.test && st.test.id === id ? st.test : null;
    var keyPh = p.key ? (p.keyFrom === 'saved' ? '저장됨 ' + p.key + ' (바꿀 때만 입력)' : '환경 변수 ' + p.keyFrom + ' 사용 중 (' + p.key + ')') : (p.needsKey ? '여기에 API 키 붙여 넣기' : '필요할 때만 (보통 비워 둬요)');
    return '<div class="as-detail"><h3>' + (ICON[id] || '') + ' ' + esc(p.label) + '</h3><p>' + esc(p.note || '') + (p.keyUrl ? ' · <a href="' + esc(p.keyUrl) + '" target="_blank" rel="noopener">' + (p.local ? '내려받기' : '키 만들기') + ' ↗</a>' : '') + '</p>'
      + (p.editUrl ? '<label class="as-f"><span>주소</span><input type="text" data-as-url spellcheck="false" value="' + esc(p.url || '') + '" placeholder="' + esc(p.defaultUrl || 'https://…/v1') + '"></label>' : '')
      + (p.needsKey || p.id === 'custom' || p.key ? '<label class="as-f"><span>API 키</span><input type="password" data-as-key autocomplete="off" spellcheck="false" placeholder="' + esc(keyPh) + '">' + (p.keyFrom === 'saved' ? '<button type="button" class="ghost s" data-as-forget title="저장한 키 지우기">지우기</button>' : '') + '</label>' : '')
      + '<label class="as-f"><span>모델</span><input type="text" data-as-model list="asModels" spellcheck="false" value="' + esc(p.model || '') + '" placeholder="' + esc(m && m.pick ? '비워 두면 ' + m.pick : '비워 두면 알아서 골라요') + '"><button type="button" class="ghost s" data-as-list>' + (st.busy === 'list' ? '불러오는 중…' : '목록') + '</button></label>'
      + '<datalist id="asModels">' + (m && m.models ? m.models.map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') : '') + '</datalist>'
      + (m && m.error ? '<p class="as-err">' + esc(m.error) + '</p>' : m && m.models ? '<p class="as-ok">모델 ' + m.models.length + '개를 찾았어요. 칸을 눌러 고르세요.</p>' : '')
      + (t ? (t.ok ? '<div class="as-res ok"><b>✅ 연결됐어요</b> <small>' + esc(t.model || '') + ' · ' + ((t.ms || 0) / 1000).toFixed(1) + '초</small><q>' + esc(t.said || '') + '</q></div>'
        : '<div class="as-res bad"><b>⚠️ 연결 실패</b><code>' + esc(t.error || '') + '</code><button type="button" class="ghost s" data-as-help>🛠️ 문제 해결</button></div>') : '')
      + '<div class="as-acts"><button type="button" class="ghost" data-as-test' + (st.busy ? ' disabled' : '') + '>' + (st.busy === 'test' ? '🔌 시험 중…' : '🔌 연결 시험') + '</button>'
      + '<button type="button" class="primary" data-as-save' + (st.busy ? ' disabled' : '') + '>' + (using ? '💾 저장 (지금 쓰는 중)' : '💾 이걸로 쓰기') + '</button></div></div>';
  }

  function html() {
    var s = st.setup;
    if (!s) return '<div class="as-load">불러오는 중…</div>';
    if (s.error) return '<p class="as-err">' + esc(s.error) + '</p>';
    var cur = current(), found = {}; (s.cli || []).forEach(function (c) { found[c.id] = c.found; });
    var curName = cur === 'auto' ? '자동' : /^cli-/.test(cur) ? CLI[cur.slice(4)][0] : prov(cur) ? s.label : cur === 'off' ? '꺼짐' : cur === 'manual' ? '요청문 복사' : '-';
    return '<div class="as-now">지금 쓰는 AI <b>' + esc(curName) + '</b>' + (s.engine === 'api' && !s.ready ? ' <em class="as-warnb">키가 없어요</em>' : '') + '</div>'
      + '<h4>구독 로그인 (내 PC에 깔린 AI 도구)</h4><div class="as-grid">'
      + tile('auto', '자동', '깔린 도구 → 저장한 API 순', cur === 'auto', '', 'sel-' + (st.sel === 'auto'))
      + ['claude', 'codex', 'gemini'].map(function (id) { return tile('cli-' + id, CLI[id][0], CLI[id][1], cur === 'cli-' + id, '<em class="as-b ' + (found[id] ? 'y' : 'n') + '">' + (found[id] ? '설치됨' : '없음') + '</em>', 'sel-' + (st.sel === 'cli-' + id)); }).join('') + '</div>'
      + '<h4>API 키 · 내 PC AI</h4><div class="as-grid">'
      + s.providers.map(function (p) { return tile(p.id, p.label.replace(/ \(.*\)$/, ''), p.local ? '무료 · 내 PC' : p.id === 'custom' ? 'OpenAI 호환 주소' : p.id === 'openrouter' ? '키 하나로 여러 AI' : 'API 키', cur === p.id, p.key || !p.needsKey && p.id !== 'custom' ? '<em class="as-b y">' + (p.key ? '키 있음' : '키 필요 없음') + '</em>' : '', 'sel-' + (st.sel === p.id)); }).join('') + '</div>'
      + detail()
      + '<p class="as-foot">요청은 이 PC에서 고른 AI로만 바로 가요. 키는 이 PC에만 저장되고 화면엔 끝 4자리만 보여요. API는 쓰는 만큼 요금이 나올 수 있어요(각 회사 기준). Ollama·LM Studio는 무료지만 PC 사양을 써요.</p>';
  }

  function render() {
    var box = document.querySelector('.as-ov .as-body'); if (!box) return;
    var keep = {}; ['key', 'url', 'model'].forEach(function (k) { var el = box.querySelector('[data-as-' + k + ']'); if (el) keep[k] = el.value; });
    var sel0 = box.getAttribute('data-sel');
    box.innerHTML = html(); box.setAttribute('data-sel', st.sel || '');
    if (sel0 === (st.sel || '')) ['key', 'url', 'model'].forEach(function (k) { var el = box.querySelector('[data-as-' + k + ']'); if (el && keep[k] != null) el.value = keep[k]; });
  }
  function form() {
    var box = document.querySelector('.as-ov .as-body'), v = function (k) { var el = box && box.querySelector('[data-as-' + k + ']'); return el ? el.value.trim() : undefined; };
    var o = { provider: st.sel, for: st.sel }, k = v('key'), u = v('url'), m = v('model');
    if (k) o.key = k; if (u !== undefined) o.url = u; if (m !== undefined) o.model = m;
    return o;
  }
  function load() { return fetch('/api/ai/setup', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (s) { st.setup = s; if (!st.sel) st.sel = current() || 'auto'; render(); }).catch(function (e) { st.setup = { error: '설정을 읽지 못했어요: ' + e }; render(); }); }
  function done(s, msg) { st.setup = s; render(); try { Y.toast && Y.toast('🤖', msg, ''); } catch (e) { } try { fetch('/api/ai', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (a) { if (Y.aiFeed) Y.aiFeed(a); }); } catch (e) { } }

  function open(pick) {
    var old = document.querySelector('.as-ov'); if (old) old.remove(); var ah = document.querySelector('.ah-ov'); if (ah) ah.remove();
    st = { setup: null, sel: pick || null, models: {}, test: null, busy: '' };
    var ov = document.createElement('div'); ov.className = 'tw-ov as-ov';
    ov.innerHTML = '<div class="tw-box as-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>⚙️ AI 고르기</h2><p class="as-sub">내가 쓰는 AI로 신문 · 비서 대화 · 분석 글을 써요. 구독 로그인, API 키, 내 PC의 AI 중 아무거나 괜찮아요.</p><div class="as-body"></div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) {
      var b;
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      if ((b = e.target.closest('[data-as-pick]'))) { st.sel = b.getAttribute('data-as-pick'); st.test = null; render(); var p = prov(st.sel); if (p && (p.key || !p.needsKey) && !st.models[st.sel] && p.id !== 'custom') list(); return; }
      if ((b = e.target.closest('[data-as-use]'))) { post('/api/ai/setup', { engine: b.getAttribute('data-as-use') }).then(function (s) { done(s, 'AI를 바꿨어요'); }); return; }
      if (e.target.closest('[data-as-list]')) return list();
      if (e.target.closest('[data-as-test]')) { st.busy = 'test'; st.test = null; render(); post('/api/ai/test', form()).then(function (t) { t.id = st.sel; st.test = t; }).catch(function (er) { st.test = { id: st.sel, ok: false, error: String(er) }; }).then(function () { st.busy = ''; render(); }); return; }
      if (e.target.closest('[data-as-save]')) { var f = form(); f.engine = 'api'; st.busy = 'save'; render(); post('/api/ai/setup', f).then(function (s) { st.busy = ''; done(s, (prov(st.sel) || {}).label + '로 쓰도록 저장했어요'); }).catch(function () { st.busy = ''; render(); }); return; }
      if (e.target.closest('[data-as-forget]')) { post('/api/ai/setup', { for: st.sel, clearKey: true }).then(function (s) { done(s, '저장한 키를 지웠어요'); }); return; }
      if (e.target.closest('[data-as-help]')) { var er = st.test && st.test.error; try { Y.loadMod('aihelp', function () { Y.mods.aihelp.open(er); }); } catch (x) { } return; }
    });
    render(); load();
  }
  function list() {
    var f = form(); st.busy = 'list'; render();
    post('/api/ai/models', f).then(function (m) { st.models[f.provider] = m; }).catch(function (e) { st.models[f.provider] = { error: String(e) }; }).then(function () { st.busy = ''; render(); });
  }
  Y.mods.aisetup = { open: open };
})();
