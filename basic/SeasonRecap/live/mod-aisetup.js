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
  var st = { setup: null, sel: null, models: {}, test: null, busy: '', tab: 'ai', notes: null, usage: null };
  // v5.22 (GitHub #2): example model names for the signed-in tools (any name the tool accepts can be typed).
  var CLI_MODELS = { claude: ['sonnet', 'opus', 'haiku'], codex: ['gpt-5-codex', 'gpt-5', 'gpt-5-mini'], gemini: ['gemini-2.5-pro', 'gemini-2.5-flash'] };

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
        + '<label class="as-f"><span>모델</span><input type="text" data-as-climodel list="asCliModels" spellcheck="false" value="' + esc(c.model || '') + '" placeholder="' + esc(c.toolModel ? '비워 두면 도구 설정: ' + c.toolModel : '비워 두면 도구 기본값') + '"><button type="button" class="ghost s" data-as-clisave="' + id + '">모델 저장</button></label>'
        + '<datalist id="asCliModels">' + (CLI_MODELS[id] || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'
        + '<p class="as-hint">비싼 모델일수록 글은 좋아지지만 사용량(토큰)이 빨리 줄어요. 예: ' + esc((CLI_MODELS[id] || []).join(' · ')) + ' (이름은 도구가 받는 그대로)</p>'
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
    var useName = s.using ? (s.using === 'api' ? s.label : CLI[s.using] ? CLI[s.using][0] : s.using) : '';
    return '<div class="as-now">지금 쓰는 AI <b>' + esc(curName) + '</b>' + (s.engine === 'api' && !s.ready ? ' <em class="as-warnb">키가 없어요</em>' : '') + (useName ? ' <span class="as-model">✍️ ' + esc(cur === 'auto' ? useName + ' · ' : '') + '모델 <b>' + esc(s.usingModel || '-') + '</b></span>' : '') + '</div>'
      + '<h4>구독 로그인 (내 PC에 깔린 AI 도구)</h4><div class="as-grid">'
      + tile('auto', '자동', '깔린 도구 → 저장한 API 순', cur === 'auto', '', 'sel-' + (st.sel === 'auto'))
      + ['claude', 'codex', 'gemini'].map(function (id) { return tile('cli-' + id, CLI[id][0], CLI[id][1], cur === 'cli-' + id, '<em class="as-b ' + (found[id] ? 'y' : 'n') + '">' + (found[id] ? '설치됨' : '없음') + '</em>', 'sel-' + (st.sel === 'cli-' + id)); }).join('') + '</div>'
      + '<h4>API 키 · 내 PC AI</h4><div class="as-grid">'
      + s.providers.map(function (p) { return tile(p.id, p.label.replace(/ \(.*\)$/, ''), p.local ? '무료 · 내 PC' : p.id === 'custom' ? 'OpenAI 호환 주소' : p.id === 'openrouter' ? '키 하나로 여러 AI' : 'API 키', cur === p.id, p.key || !p.needsKey && p.id !== 'custom' ? '<em class="as-b y">' + (p.key ? '키 있음' : '키 필요 없음') + '</em>' : '', 'sel-' + (st.sel === p.id)); }).join('') + '</div>'
      + detail()
      + '<p class="as-foot">요청은 이 PC에서 고른 AI로만 바로 가요. 키는 이 PC에만 저장되고 화면엔 끝 4자리만 보여요. API는 쓰는 만큼 요금이 나올 수 있어요(각 회사 기준). Ollama·LM Studio는 무료지만 PC 사양을 써요.</p>';
  }

  // ── v5.22: 📝 내 설정 (GitHub #2) and 📊 사용량 · 한도 (jacob) ──
  function tabs() { return '<div class="as-tabs">' + [['ai', '🤖 AI · 모델'], ['notes', '📝 내 설정'], ['usage', '📊 사용량 · 한도']].map(function (t) { return '<button type="button" data-as-tab="' + t[0] + '" class="' + (st.tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  function squadNames() { try { var d = Y.data && Y.data(); return ((d && d.squad) || []).map(function (p) { return p.name; }).filter(Boolean); } catch (e) { return []; } }
  function notesHtml() {
    var n = st.notes; if (!n) return '<div class="as-load">불러오는 중…</div>'; if (n.error) return '<p class="as-err">' + esc(n.error) + '</p>';
    var rows = (n.players || []).concat([{ name: '', note: '' }]);
    return '<p class="as-hint">AI가 신문 · 칼럼 · 비서 대화를 쓸 때 늘 함께 읽는 <b>이 커리어의 설정</b>이에요. 경기 결과나 기록은 바꾸지 않고, 이야기에만 녹여요.</p>'
      + '<label class="as-f col"><span>세계관 · 이야기 설정</span><textarea data-as-world rows="4" maxlength="' + (n.worldMax || 1500) + '" placeholder="예: 구단주는 이 팀 팬 출신이다. 감독은 은퇴한 이 팀 레전드다. 라이벌은 옆 동네 클럽이다.">' + esc(n.world || '') + '</textarea></label>'
      + '<h4>선수별 설정 <small>최대 ' + (n.playersMax || 40) + '명</small></h4><div class="as-prows">'
      + rows.map(function (r) { return '<div class="as-prow"><input type="text" data-as-pname list="asSquad" maxlength="60" placeholder="선수 이름" value="' + esc(r.name) + '"><input type="text" data-as-pnote maxlength="' + (n.playerMax || 200) + '" placeholder="예: 감독의 아들이다 · 유스 출신 주장 · 팬들이 \'작은 왕\'이라 부른다" value="' + esc(r.note) + '"></div>'; }).join('') + '</div>'
      + '<datalist id="asSquad">' + squadNames().map(function (x) { return '<option value="' + esc(x) + '">'; }).join('') + '</datalist>'
      + '<div class="as-acts"><button type="button" class="ghost" data-as-prow>➕ 선수 한 줄 더</button><button type="button" class="primary" data-as-notesave' + (st.busy ? ' disabled' : '') + '>💾 저장</button></div>';
  }
  function num(n) { n = +n || 0; return n >= 1e6 ? (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(n); }
  function money(x, cur) { return x == null ? '' : cur === '₩' ? '≈ ₩' + Math.round(x).toLocaleString() : '≈ $' + (x < 1 ? x.toFixed(3) : x.toFixed(2)); }
  function usageHtml() {
    var u = st.usage; if (!u) return '<div class="as-load">불러오는 중…</div>'; if (u.error) return '<p class="as-err">' + esc(u.error) + '</p>';
    var k = function (t, x) { return '<div class="as-k"><small>' + t + '</small><b>' + (x.est ? '약 ' : '') + num(x.tok) + '</b><span>' + x.req + '번' + (x.cost != null ? ' · ' + money(x.cost, u.currency) : '') + '</span></div>'; };
    var max = Math.max.apply(null, (u.days || []).map(function (d) { return d.tok; }).concat([1]));
    var lim = function (key, label) { return '<label class="as-f"><span>' + label + '</span><input type="number" min="0" step="1000" data-as-lim="' + key + '" value="' + (u[key] || '') + '" placeholder="없음 (토큰 수)"></label>'; };
    return '<div class="as-ks">' + k('오늘', u.today) + k('이번 달', u.month) + k('누적', u.all) + '</div>'
      + '<div class="as-bars" title="최근 14일 토큰">' + (u.days || []).map(function (d) { return '<i style="height:' + Math.max(2, Math.round(d.tok / max * 100)) + '%" title="' + esc(d.day + ' · ' + num(d.tok)) + '"></i>'; }).join('') + '</div>'
      + '<h4>글 분량</h4><div class="as-seg">' + [['save', '🌱 절약', '짧게 · 요청 절반 분량'], ['normal', '⚖️ 보통', '지금처럼'], ['rich', '📚 풍부', '넉넉하게']].map(function (m) { return '<button type="button" data-as-mode="' + m[0] + '" class="' + (u.mode === m[0] ? 'on' : '') + '"><b>' + m[1] + '</b><small>' + m[2] + '</small></button>'; }).join('') + '</div>'
      + '<h4>한도 <small>닿으면 그날(그달)은 새 글을 쓰지 않아요</small></h4><div class="as-lims">' + lim('dayLimit', '하루') + lim('monthLimit', '한 달') + '</div>'
      + '<h4>대략 비용 <small>내 요금제 가격을 넣으면 계산해요 (100만 토큰당)</small></h4><div class="as-lims"><label class="as-f"><span>입력</span><input type="number" min="0" step="0.01" data-as-price="priceIn" value="' + (u.priceIn || '') + '" placeholder="예: 3"></label><label class="as-f"><span>출력</span><input type="number" min="0" step="0.01" data-as-price="priceOut" value="' + (u.priceOut || '') + '" placeholder="예: 15"></label><label class="as-f"><span>단위</span><select data-as-cur><option' + (u.currency !== '₩' ? ' selected' : '') + '>$</option><option' + (u.currency === '₩' ? ' selected' : '') + '>₩</option></select></label></div>'
      + '<div class="as-acts"><button type="button" class="primary" data-as-usesave' + (st.busy ? ' disabled' : '') + '>💾 한도 · 가격 저장</button><button type="button" class="ghost" data-as-reset>🧹 기록 지우기</button></div>'
      + ((u.byAi || []).length ? '<h4>AI별</h4><div class="as-list">' + u.byAi.map(function (x) { return '<div><b>' + esc(x.ai) + '</b><span>' + x.req + '번 · ' + (x.est ? '약 ' : '') + num(x.tok) + '</span></div>'; }).join('') + '</div>' : '')
      + ((u.last || []).length ? '<h4>최근 요청</h4><div class="as-list">' + u.last.slice(0, 8).map(function (x) { return '<div><span>' + esc(x.at) + '</span><b>' + esc(x.ai || '') + '</b><span>' + (x.est ? '약 ' : '') + num(x.tok) + '</span></div>'; }).join('') + '</div>' : '')
      + '<p class="as-foot">API는 회사가 알려 준 실제 토큰 수예요. 구독 로그인 도구(Claude Code · Codex · Gemini CLI)는 숫자를 알려 주지 않아서 글자 수로 어림한 값(약)이에요. 정확한 요금은 각 회사 사이트 기준이에요.</p>';
  }
  function loadNotes() { return fetch('/api/ai/notes', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (n) { st.notes = n; render(); }).catch(function (e) { st.notes = { error: '읽지 못했어요: ' + e }; render(); }); }
  function loadUsage() { return fetch('/api/ai/usage', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (u) { st.usage = u; render(); }).catch(function (e) { st.usage = { error: '읽지 못했어요: ' + e }; render(); }); }
  function notesForm() { var box = document.querySelector('.as-ov .as-body'), out = { world: (box.querySelector('[data-as-world]') || {}).value || '', players: [] }; [].forEach.call(box.querySelectorAll('.as-prow'), function (r) { var n = r.querySelector('[data-as-pname]').value.trim(), t = r.querySelector('[data-as-pnote]').value.trim(); if (n && t) out.players.push({ name: n, note: t }); }); return out; }
  function css() {
    if (document.getElementById('asCss522')) return; var e = document.createElement('style'); e.id = 'asCss522';
    e.textContent = '.as-tabs{display:flex;gap:6px;margin:4px 0 12px}.as-tabs button{flex:1;padding:8px 10px;border-radius:9px;border:1px solid var(--line,#2a3446);background:transparent;color:inherit;font:inherit;font-weight:800;cursor:pointer}.as-tabs button.on{background:rgba(var(--acc-rgb),.16);border-color:var(--acc)}'
      + '.as-model{margin-left:auto;font-size:12px;opacity:.9}.as-hint{font-size:12.5px;opacity:.8;margin:6px 0}.as-f.col{flex-direction:column;align-items:stretch}.as-f.col>span{width:auto;max-width:none}.as-f textarea{width:100%;box-sizing:border-box;resize:vertical;font:inherit;padding:8px;border-radius:8px;border:1px solid var(--line,#2a3446);background:rgba(0,0,0,.15);color:inherit}'
      + '.as-prows{display:flex;flex-direction:column;gap:6px}.as-prow{display:grid;grid-template-columns:minmax(110px,.35fr) 1fr;gap:6px}.as-prow input{min-width:0;padding:7px 9px;border-radius:8px;border:1px solid var(--line,#2a3446);background:rgba(0,0,0,.15);color:inherit;font:inherit}'
      + '.as-ks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.as-k{padding:10px 12px;border-radius:10px;background:rgba(var(--acc-rgb),.08)}.as-k small,.as-k span{display:block;font-size:11.5px;opacity:.75}.as-k b{font-size:20px}'
      + '.as-bars{display:flex;align-items:flex-end;gap:3px;height:46px;margin:10px 0}.as-bars i{flex:1;background:var(--acc);opacity:.7;border-radius:3px 3px 0 0}'
      + '.as-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.as-seg button{padding:8px;border-radius:9px;border:1px solid var(--line,#2a3446);background:transparent;color:inherit;font:inherit;cursor:pointer}.as-seg button.on{background:rgba(var(--acc-rgb),.16);border-color:var(--acc)}.as-seg small{display:block;font-size:11px;opacity:.7}'
      + '.as-lims{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:6px}.as-list{display:flex;flex-direction:column;gap:3px;font-size:12.5px}.as-list div{display:flex;gap:10px}.as-list div b{flex:1}';
    document.head.appendChild(e);
  }
  function render() {
    var box = document.querySelector('.as-ov .as-body'); if (!box) return;
    css();
    var tb = document.querySelector('.as-ov .as-tabwrap'); if (tb) tb.innerHTML = tabs();
    if (st.tab !== 'ai') { if (box.getAttribute('data-tab') === st.tab && st.tab === 'notes' && box.querySelector('[data-as-world]') && !st.redraw) return; st.redraw = false; box.setAttribute('data-tab', st.tab); box.innerHTML = st.tab === 'notes' ? notesHtml() : usageHtml(); return; }
    box.setAttribute('data-tab', 'ai');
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

  function open(pick, tab) {
    var old = document.querySelector('.as-ov'); if (old) old.remove(); var ah = document.querySelector('.ah-ov'); if (ah) ah.remove();
    st = { setup: null, sel: pick || null, models: {}, test: null, busy: '', tab: tab || 'ai', notes: null, usage: null };
    var ov = document.createElement('div'); ov.className = 'tw-ov as-ov';
    ov.innerHTML = '<div class="tw-box as-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>⚙️ AI 고르기</h2><p class="as-sub">내가 쓰는 AI로 신문 · 비서 대화 · 분석 글을 써요. 구독 로그인, API 키, 내 PC의 AI 중 아무거나 괜찮아요.</p><div class="as-tabwrap"></div><div class="as-body"></div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key);
    ov.addEventListener('click', function (e) {
      var b;
      if (e.target === ov || e.target.closest('.tw-x')) return close();
      if ((b = e.target.closest('[data-as-tab]'))) { st.tab = b.getAttribute('data-as-tab'); st.redraw = true; render(); if (st.tab === 'notes' && !st.notes) loadNotes(); if (st.tab === 'usage') loadUsage(); return; }
      if ((b = e.target.closest('[data-as-clisave]'))) { var cm = document.querySelector('.as-ov [data-as-climodel]'); post('/api/ai/setup', { for: 'cli-' + b.getAttribute('data-as-clisave'), model: cm ? cm.value.trim() : '' }).then(function (s) { if (s.error) { try { Y.toast && Y.toast('⚠️', s.error, ''); } catch (x) { } return; } done(s, '모델을 저장했어요'); }); return; }
      if (e.target.closest('[data-as-prow]')) { var nf = notesForm(); nf.players.push({ name: '', note: '' }); st.notes.world = nf.world; st.notes.players = nf.players.filter(function (p) { return p.name; }).concat([{ name: '', note: '' }]); st.redraw = true; render(); return; }
      if (e.target.closest('[data-as-notesave]')) { st.busy = 'notes'; post('/api/ai/notes', notesForm()).then(function (n) { st.busy = ''; st.notes = n; st.redraw = true; render(); try { Y.toast && Y.toast('📝', n.error || '내 설정을 저장했어요', n.error ? '' : '다음 AI 글부터 반영돼요'); } catch (x) { } }); return; }
      if ((b = e.target.closest('[data-as-mode]'))) { post('/api/ai/usage', { mode: b.getAttribute('data-as-mode') }).then(function (u) { st.usage = u; render(); try { window.dispatchEvent(new Event('yagobi-ai-usage')); } catch (x) { } }); return; }
      if (e.target.closest('[data-as-usesave]')) { var q = function (sel) { var el = document.querySelector('.as-ov ' + sel); return el && el.value !== '' ? +el.value : 0; }, cur = document.querySelector('.as-ov [data-as-cur]');
        post('/api/ai/usage', { dayLimit: q('[data-as-lim="dayLimit"]'), monthLimit: q('[data-as-lim="monthLimit"]'), priceIn: q('[data-as-price="priceIn"]'), priceOut: q('[data-as-price="priceOut"]'), currency: cur ? cur.value : '$' }).then(function (u) { st.usage = u; render(); try { Y.toast && Y.toast('📊', '한도 · 가격을 저장했어요', ''); window.dispatchEvent(new Event('yagobi-ai-usage')); } catch (x) { } }); return; }
      if (e.target.closest('[data-as-reset]')) { try { if (!window.confirm('AI 사용량 기록을 모두 지울까요? (한도 · 가격 설정은 남아요)')) return; } catch (x) { } post('/api/ai/usage', { reset: true }).then(function (u) { st.usage = u; render(); try { window.dispatchEvent(new Event('yagobi-ai-usage')); } catch (x) { } }); return; }
      if ((b = e.target.closest('[data-as-pick]'))) { st.sel = b.getAttribute('data-as-pick'); st.test = null; render(); var p = prov(st.sel); if (p && (p.key || !p.needsKey) && !st.models[st.sel] && p.id !== 'custom') list(); return; }
      if ((b = e.target.closest('[data-as-use]'))) { post('/api/ai/setup', { engine: b.getAttribute('data-as-use') }).then(function (s) { done(s, 'AI를 바꿨어요'); }); return; }
      if (e.target.closest('[data-as-list]')) return list();
      if (e.target.closest('[data-as-test]')) { st.busy = 'test'; st.test = null; render(); post('/api/ai/test', form()).then(function (t) { t.id = st.sel; st.test = t; }).catch(function (er) { st.test = { id: st.sel, ok: false, error: String(er) }; }).then(function () { st.busy = ''; render(); }); return; }
      if (e.target.closest('[data-as-save]')) { var f = form(); f.engine = 'api'; st.busy = 'save'; render(); post('/api/ai/setup', f).then(function (s) { st.busy = ''; done(s, (prov(st.sel) || {}).label + '로 쓰도록 저장했어요'); }).catch(function () { st.busy = ''; render(); }); return; }
      if (e.target.closest('[data-as-forget]')) { post('/api/ai/setup', { for: st.sel, clearKey: true }).then(function (s) { done(s, '저장한 키를 지웠어요'); }); return; }
      if (e.target.closest('[data-as-help]')) { var er = st.test && st.test.error; try { Y.loadMod('aihelp', function () { Y.mods.aihelp.open(er); }); } catch (x) { } return; }
    });
    render(); load(); if (st.tab === 'notes') loadNotes(); if (st.tab === 'usage') loadUsage();
  }
  function list() {
    var f = form(); st.busy = 'list'; render();
    post('/api/ai/models', f).then(function (m) { st.models[f.provider] = m; }).catch(function (e) { st.models[f.provider] = { error: String(e) }; }).then(function () { st.busy = ''; render(); });
  }
  Y.mods.aisetup = { open: open };
})();
