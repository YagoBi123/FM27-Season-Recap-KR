/* 🔍 집중 훈련 렌즈 (trlens-v1, jacob 12-06 "이거 야고비 훈련에 학습시켜" + "21살까지는 주력 가속도"):
   per player, which individual-training focus to pick, with the coach's one-line reason and the FM menu path.
   Room: 선수단 (훈련). One calculator: rec(p, t) — everything on this box and the coach line uses it.
   Rules (community guide on SI forum tests + FM guides; FM27 may differ a little):
   · GK            → goalkeeper focus only; 반사 신경·민첩성 count 1.5×; 판단력 is skipped (no focus raises it).
   · ≤21 outfield  → 신속함 (가속도·주력) first. Both already ≥18 → still 신속함, with the role lens as 2nd choice.
   · 22–24         → 가속도·주력 join the role's key attributes; the lowest one wins.
   · 25+           → lowest key/preferred attribute of the player's role.
   · flags         → 활동량 < 6 (raise to 10+), 집중력·예측력 < 8, 2nd position being trained.
   Visible attributes only. Personality (프로의식·승부욕·야망…) is never read: it is general advice text only.
   Read and guide only: nothing is sent to FM from here. Lazy-loaded on the 훈련 screen, so startup weight is unchanged. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_YG) return;
  var H = window.YG_YG(), esc = H.esc;
  var KO = { Acceleration: '가속도', Pace: '주력' };
  function ko(a) { return KO[a] || H.attrKo(a); }
  // attribute → the FM focus that trains it (names as in FM's 추가 집중 훈련 list; others: "‹능력치› 들어간 항목")
  var FOCUS = { Acceleration: '신속함', Pace: '신속함', Agility: '민첩성', Balance: '민첩성', Strength: '근력', Stamina: '지구력', NaturalFitness: '지구력',
    Finishing: '마무리', Passing: '패스', Tackling: '태클', Composure: '침착성' };
  var GK_KEY = ['Reflexes', 'Agility', 'Handling', 'OneOnOnes', 'Positioning', 'CommandOfArea', 'AerialReach', 'Kicking', 'Concentration'];
  var CSS = '.tl-sum{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;font-size:13px;color:var(--muted);margin:0 0 8px}.tl-sum b{color:var(--ink)}'
    + '.tl-path{font-size:12.5px;color:var(--muted);padding:6px 10px;border-radius:8px;background:var(--soft);border:1px solid var(--line);margin:0 0 10px}.tl-path b{color:var(--ink)}'
    + '.tl-g{border:1px solid var(--line);border-radius:10px;margin:0 0 8px;overflow:hidden}.tl-g>summary{cursor:pointer;padding:8px 12px;font-size:13.5px;list-style:none;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.tl-g>summary::-webkit-details-marker{display:none}.tl-g>summary b{font-weight:800}.tl-g>summary em{font-style:normal;font-weight:800;color:var(--acc)}.tl-g>summary small{color:var(--faint);font-size:12px}'
    + '.tl-why{margin:0;padding:0 12px 8px;font-size:12.5px;color:var(--muted);line-height:1.5}.tl-r{display:grid;grid-template-columns:minmax(150px,1.1fr) minmax(170px,1fr) minmax(0,1.4fr);gap:4px 12px;align-items:center;padding:7px 12px;border-top:1px solid var(--line);font-size:13px}'
    + '.tl-n{display:flex;gap:8px;align-items:center;min-width:0}.tl-n b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tl-n small{color:var(--faint);white-space:nowrap}'
    + '.tl-f s{color:var(--faint)}.tl-f b{color:var(--ink);font-weight:800}.tl-f .ok{color:#3fbf7f;font-weight:800}.tl-f i{font-style:normal;font-size:11.5px;color:var(--faint);display:block}'
    + '.tl-w{color:var(--muted);line-height:1.45}.tl-w u{text-decoration:none;display:inline-block;font-size:11.5px;font-weight:750;padding:1px 6px;border-radius:5px;margin:2px 4px 0 0;background:rgba(240,161,66,.14);color:#f0a142}'
    + '.tl-guide{font-size:13px;line-height:1.6;color:var(--muted)}.tl-guide>summary{cursor:pointer;font-weight:750;color:var(--ink);padding:4px 0}.tl-guide ul{margin:6px 0 4px 18px;padding:0}.tl-guide b{color:var(--ink)}.tl-guide small{display:block;color:var(--faint);margin-top:4px}'
    + '@container (max-width:720px){.tl-r{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.tl-w{grid-column:1/-1}}.tl-wrap{container-type:inline-size}'
    + 'html[data-theme="light"] .tl-f .ok{color:#14603a}html[data-theme="light"] .tl-w u{color:#8a4b00;background:rgba(240,161,66,.2)}';
  function css() { if (document.getElementById('tl-css')) return; var s = document.createElement('style'); s.id = 'tl-css'; s.textContent = CSS; document.head.appendChild(s); }
  function focusOf(a) { return FOCUS[a] || ''; }
  function focusLabel(a) { return FOCUS[a] || ko(a) + ' 올리는 항목'; }
  function isGk(p, t) { return !!(p.keeper || p.group === 'GK' || /^GK|골키퍼/.test(String(p.pos || '') + ' ' + String((t && t.position) || ''))); }
  // The player's role: the training role FM shows (t.role text) when it names one of our roles, else the best fit.
  var ROLE_BY_NAME = null;
  function roleOf(p, t) {
    var R = H.SC_ROLES || {}, txt = String((t && t.role) || '');
    if (!ROLE_BY_NAME) ROLE_BY_NAME = Object.keys(R).sort(function (a, b) { return R[b][0].length - R[a][0].length; });
    if (txt) for (var i = 0; i < ROLE_BY_NAME.length; i++) if (txt.indexOf(R[ROLE_BY_NAME[i]][0]) >= 0) return { key: ROLE_BY_NAME[i], from: 'fm' };
    var b = p.attrs && p.group && H.scBestRole ? H.scBestRole(p, p.group) : null;
    return b ? { key: b.key, from: 'fit' } : null;
  }
  // Lowest attribute of a weighted list: deficit = (20 − value) × weight; ties → the earlier (more important) one.
  function lowest(A, list) {
    var best = null;
    list.forEach(function (x, i) { var v = A[x[0]]; if (v == null) return; var s = (20 - v) * x[1] - i * 0.001; if (!best || s > best.s) best = { a: x[0], v: v, s: s }; });
    return best;
  }
  // ── the one calculator ──
  function rec(p, t) {
    t = t || {}; var A = p.attrs || null, age = p.age, out = { A: A, band: '', attr: null, val: null, focus: '', alt: null, why: '', warn: [], role: null };
    if (isGk(p, t)) {
      out.band = 'gk';
      if (A) { var g = lowest(A, GK_KEY.map(function (a) { return [a, a === 'Reflexes' || a === 'Agility' ? 1.5 : 1]; })); if (g) { out.attr = g.a; out.val = g.v; } }
      out.focus = 'GK 훈련' + (out.attr ? ' · ' + ko(out.attr) : '');
      out.why = '골키퍼는 GK 훈련만. 반사 신경·민첩성을 1.5배로 쳐서 가장 아쉬운 걸 골랐어요' + (out.val != null ? ' (' + ko(out.attr) + ' ' + out.val + ')' : '') + '. 판단력은 올려 주는 집중 훈련이 없어요.';
    } else {
      var role = roleOf(p, t), R = role && H.SC_ROLES ? H.SC_ROLES[role.key] : null; out.role = R ? R[0] : null;
      var key = R ? R[3].map(function (a) { return [a, 1]; }) : [], pref = R ? R[4].map(function (a) { return [a, 0.85]; }) : [];
      var roleLow = A && R ? lowest(A, key.concat(pref)) : null;
      if (age != null && age <= 21) {
        out.band = 'u21'; out.focus = '신속함'; out.attr = 'Acceleration';
        var ac = A ? A.Acceleration : null, pc = A ? A.Pace : null; out.val = ac != null && pc != null ? Math.min(ac, pc) : ac != null ? ac : pc;
        if (ac != null && pc != null && ac >= 18 && pc >= 18) { out.why = '속도는 이미 충분해요 (가속도 ' + ac + ' · 주력 ' + pc + '). 21세까진 신속함을 이어 가도 되고, 두 번째 후보도 같이 봐요.'; if (roleLow) out.alt = roleLow; }
        else out.why = '21세 전엔 신체 능력치가 잘 올라요. 가속도·주력은 경기에 가장 큰 영향을 주니 신속함 먼저' + (ac != null || pc != null ? ' (가속도 ' + (ac != null ? ac : '?') + ' · 주력 ' + (pc != null ? pc : '?') + ')' : '') + '.';
      } else if (age != null && age <= 24) {
        out.band = 'u24';
        var l2 = A ? lowest(A, [['Acceleration', 1], ['Pace', 1]].concat(key, pref)) : null;
        if (l2) { out.attr = l2.a; out.val = l2.v; }
        out.focus = out.attr ? focusLabel(out.attr) : '역할 중요 능력치';
        out.why = '22~24세는 기술이 잘 올라요. 가속도·주력도 \'중요\'로 쳐서' + (out.role ? ' ' + out.role + ' 역할에서' : '') + ' 가장 낮은 걸 골랐어요' + (out.val != null ? ' (' + ko(out.attr) + ' ' + out.val + ')' : '') + '.';
      } else {
        out.band = 'o25';
        if (roleLow) { out.attr = roleLow.a; out.val = roleLow.v; }
        out.focus = out.attr ? focusLabel(out.attr) : '역할 중요 능력치';
        out.why = '25세부턴 주로 정신 능력치가 올라요.' + (out.role ? ' ' + out.role + ' 역할의' : ' 역할의') + ' 중요·선호 능력치 중 가장 낮은 걸 골랐어요' + (out.val != null ? ' (' + ko(out.attr) + ' ' + out.val + ')' : '') + '.';
      }
      if (A && A.WorkRate != null && A.WorkRate < 6) out.warn.push('활동량 ' + A.WorkRate + ' · 6 아래면 손해가 커요, 10 이상으로');
      if (A) ['Concentration', 'Anticipation'].forEach(function (a) { if (A[a] != null && A[a] < 8) out.warn.push(ko(a) + ' ' + A[a] + ' · 낮으면 꾸준히 손해'); });
    }
    if (t.position && p.pos && String(t.position).indexOf(String(p.pos).split(/[ (,]/)[0]) < 0) out.warn.push('다른 포지션 훈련 중 · 숙련도 13 넘으면 그만 (CA를 더 써요)');
    if (A == null && out.band !== 'u21') out.why += ' 능력치를 아직 못 읽어서 나이 기준으로만 봤어요.';
    return out;
  }
  // the per-player part only (the band's reason is said once, on its group header)
  function short(r) {
    var A = r.A || {}, v = function (a) { return A[a] != null ? ko(a) + ' ' + A[a] : ''; };
    var bits = r.band === 'u21' ? [v('Acceleration'), v('Pace')] : [r.attr && r.val != null ? '가장 낮은 ' + ko(r.attr) + ' ' + r.val : ''];
    if (r.band === 'u21' && r.alt) bits.push('속도 충분');
    if (r.role && r.band !== 'u21') bits.push(r.role);
    return bits.filter(Boolean).join(' · ') || (r.A ? '' : '능력치 미확인 · 나이 기준');
  }
  function curMatches(cur, r) {
    cur = String(cur || ''); if (!cur) return false;
    if (r.band === 'u21') return cur.indexOf('신속') >= 0 || /quick/i.test(cur);
    if (r.band === 'gk') return /GK|골키퍼|키퍼/i.test(cur) && (!r.attr || cur.indexOf(ko(r.attr)) >= 0 || (r.attr === 'Reflexes' && cur.indexOf('반사') >= 0));
    var f = focusOf(r.attr); return !!f && cur.indexOf(f) >= 0;
  }
  // everyone the 훈련 screen knows: first team (with attributes) + youth teams
  function people(d) {
    var by = {}, out = [], tr = {}; ((d.training && d.training.players) || []).forEach(function (t) { if (t && t.name) tr[t.name] = t; });
    ((d.youth && d.youth.players) || []).forEach(function (y) { if (y && y.name) by[y.name] = y; });
    (d.squad || []).forEach(function (p) { if (!p || !p.name || p.loanedIn) return; var t = tr[p.name] || {}; delete tr[p.name]; out.push({ p: p, t: t }); });
    Object.keys(tr).forEach(function (n) { var t = tr[n], y = by[n] || {}; if (!t.team) return; out.push({ p: { name: n, id: t.id, age: t.age != null ? t.age : y.age, pos: t.position || y.pos || '', attrs: y.attrs || null, group: y.group }, t: t, youth: t.team }); });
    return out.filter(function (x) { return x.p.age != null; });
  }
  var BANDS = [['u21', '🌱 21세 이하', '신속함 1순위', '21세 전엔 신체 능력치가 잘 올라요. 가속도·주력은 경기에 가장 큰 영향을 주니 신속함 먼저. 둘 다 18 이상이면 2순위도 같이 보여요.'],
    ['u24', '📈 22~24세', '가속도·주력 = 중요', '이 나이엔 기술이 잘 올라요. 가속도·주력도 \'중요\'로 쳐서, 역할 능력치 중 가장 낮은 걸 골라요.'],
    ['o25', '🧠 25세 이상', '역할의 약점', '25세부턴 주로 정신 능력치가 올라요. 역할의 중요·선호 능력치 중 가장 낮은 걸 골라요.'],
    ['gk', '🧤 골키퍼', 'GK 훈련만', 'GK 훈련만 골라요. 반사 신경·민첩성을 1.5배로 쳐요. 판단력을 올리는 집중 훈련은 없어요.']];
  function box(d) {
    css(); var L = people(d || {}); if (!L.length) return '';
    var rows = L.map(function (x) { var r = rec(x.p, x.t); return { x: x, r: r, ok: curMatches(x.t.focus, r) }; });
    var diff = rows.filter(function (z) { return !z.ok; }).length;
    var row = function (z) {
      var p = z.x.p, t = z.x.t, r = z.r, cur = t.focus || '';
      return '<div class="tl-r" data-pid="' + esc(p.name) + '" title="' + esc(r.why) + '"><span class="tl-n">' + H.faceHtml(p.id, p.name, 'face xs', 'me') + '<b>' + esc(H.cleanName(p.name)) + '</b><small>' + p.age + '세 · ' + esc(z.x.youth || p.pos || '') + '</small></span>'
        + '<span class="tl-f">' + (z.ok ? '<span class="ok">✓ ' + esc(r.focus) + '</span>' : '<s>' + esc(cur || '없음') + '</s> → <b>' + esc(r.focus) + '</b>') + (r.alt ? '<i>2순위 ' + esc(focusLabel(r.alt.a)) + ' (' + esc(ko(r.alt.a)) + ' ' + r.alt.v + ')</i>' : '') + (t.staff ? '<i>🧑‍🏫 코치 담당 선수</i>' : '') + '</span>'
        + '<span class="tl-w">' + esc(short(r)) + (r.warn.length ? ' ' + r.warn.map(function (w) { return '<u>⚠ ' + esc(w) + '</u> '; }).join('') : '') + '</span></div>';
    };
    var groups = BANDS.map(function (b, i) {
      var list = rows.filter(function (z) { return z.r.band === b[0]; }).sort(function (a, c) { return (a.ok - c.ok) || a.x.p.age - c.x.p.age; }); if (!list.length) return '';
      var n = list.filter(function (z) { return !z.ok; }).length;
      return '<details class="tl-g"' + (i === 0 && n ? ' open' : '') + '><summary><b>' + b[1] + '</b> <em>' + list.length + '명</em><small>' + b[2] + (n ? ' · 바꿀 선수 ' + n + '명' : ' · 모두 추천대로') + '</small></summary><p class="tl-why">' + esc(b[3]) + '</p>' + list.slice(0, 40).map(row).join('') + '</details>';
    }).join('');
    var guide = '<details class="tl-guide"><summary>📘 집중 훈련 고를 때 알아 두면 좋은 것</summary><ul>'
      + '<li>대부분의 성장은 <b>15~24세</b>에 이뤄져요. <b>21세 전</b>엔 신체(주력·가속도), <b>21~24세</b>엔 기술, <b>24세 이후</b>엔 주로 정신 능력치가 잘 올라요.</li>'
      + '<li><b>주력·가속도</b>는 경기 결과에 가장 큰 영향을 줘요. 골키퍼가 아니라면 어릴수록 <b>신속함</b>이 먼저예요. 골키퍼는 <b>반사 신경·민첩성</b>이 먼저예요.</li>'
      + '<li>대부분은 <b>24세 무렵</b> 최고 능력에 닿고, 전성기는 <b>23~28세</b>예요.</li>'
      + '<li>얼마나 크는지는 훈련보다 <b>잠재력 차이, 출전 시간, 성격</b>이 더 커요. 훈련은 \'어디로 클지\' 방향을 정해 줘요. 성격(프로의식·승부욕·야망)은 야고비가 읽지 않아요. FM 코치 보고서로 확인해 주세요.</li>'
      + '<li><b>추가 집중·강도</b>는 전체 성장량은 그대로 두고, 그 성장이 어느 능력치로 갈지를 바꿔요.</li>'
      + '<li><b>활동량</b>이 6 아래면 손해가 커요. 10~20은 차이가 작으니 10 이상으로만 올려 두면 돼요.</li>'
      + '<li><b>예측력·집중력</b>이 낮으면 꾸준히 손해를 봐요. 침착성은 생각보다 덜 중요해요.</li>'
      + '<li>두 번째 포지션 숙련도가 <b>13 이상</b>이 되면 그만해요. 더 하면 능력(CA)을 써요.</li>'
      + '<li>경기 결과에는 <b>경기 감각</b>도 커요. 주전은 감각을 유지해 주세요.</li>'
      + '</ul><small>근거: SI 공식 포럼 · FM 공식 덕아웃 · 커뮤니티 경기 엔진 테스트. 실험 시기에 따라 FM27과는 조금 다를 수 있어요 (FM27은 팀 훈련이 \'다음 경기 준비\' 중심으로 바뀌었고, 개인 훈련은 그대로 성장 방향을 정해요).</small></details>';
    return '<div class="card tl-wrap"><h3>🔍 선수별 집중 훈련 추천<small>수석 코치 · 나이·역할로 계산 · 보이는 능력치만</small></h3>'
      + '<p class="tl-sum"><span>추천과 다른 선수 <b>' + diff + '명</b> / ' + rows.length + '명</span><span>선수 위에 마우스를 올리면 코치 설명 전체가 보여요</span></p>'
      + '<p class="tl-path">FM에서 바꾸기: <b>선수 클릭 → 훈련 → 개인 훈련 → 추가 집중 훈련</b>에서 추천 항목을 골라요. 바꾸면 여기 ✓가 붙어요.</p>'
      + groups + guide + '</div>';
  }
  // one line for the coach check / AI prompt
  function tip(d) {
    var rows = people(d || {}).map(function (x) { return { x: x, r: rec(x.p, x.t) }; }).filter(function (z) { return !curMatches(z.x.t.focus, z.r) && !z.x.t.staff; });
    return rows.length ? { n: rows.length, names: rows.slice(0, 3).map(function (z) { return H.lastName(H.cleanName(z.x.p.name)) + '→' + z.r.focus; }) } : null;
  }
  Y.mods = Y.mods || {}; Y.mods.trlens = { rec: rec, box: box, tip: tip };
})();
