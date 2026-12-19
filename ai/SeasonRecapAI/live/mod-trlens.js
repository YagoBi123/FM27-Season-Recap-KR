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
   ⚡ 적용 (jacob 12-06 03:24 KST "훈련은 문제없이 적용하니까"): training is the one exception to 'no FM commands' — the same
   proven write as the age rule (/api/training/apply = FM's own focus dropdown event), one player or all with an inline confirm;
   coach-run players only get '직접 맡기' (FM's own dialog), never during a live match, ✓ comes from the next read.
   Focus names: FM's list is learned from the write's answer ('종목 없음 (a/b/…)') and kept in yagobi.trfocus. Lazy-loaded on the 훈련 screen, so startup weight is unchanged. */
(function () {
  'use strict';
  // ap-off-1206 (PC check 12-06: FM's focus list came back empty on the portal screen and an order for a player nobody clicked went out):
  // ⚡ 적용 stays off until it is fixed and PC-checked again; the cards are read-only guidance.
  var AP_ON = false;
  var Y = window.YG; if (!Y || !window.YG_YG) return;
  var H = window.YG_YG(), esc = H.esc;
  var KO = { Acceleration: '가속도', Pace: '주력' };
  function ko(a) { return KO[a] || H.attrKo(a); }
  // attribute → the FM focus that trains it (names as in FM's 추가 집중 훈련 list; others: "‹능력치› 들어간 항목")
  var FOCUS = { Acceleration: '신속함', Pace: '신속함', Agility: '민첩성', Balance: '민첩성', Strength: '근력', Stamina: '지구력', NaturalFitness: '지구력',
    Finishing: '마무리', Passing: '패스', Tackling: '태클', Composure: '침착성' };
  var GK_KEY = ['Reflexes', 'Agility', 'Handling', 'OneOnOnes', 'Positioning', 'CommandOfArea', 'AerialReach', 'Kicking', 'Concentration'];
  var CSS = '.trl-sum{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;font-size:13px;color:var(--muted);margin:0 0 8px}.trl-sum b{color:var(--ink)}'
    + '.trl-path{font-size:13px;color:var(--ink);padding:6px 10px;border-radius:8px;background:var(--soft);border:1px solid var(--line);margin:0 0 10px}.trl-path b{color:var(--ink)}'
    + '.trl-g{border:1px solid var(--line);border-radius:10px;margin:0 0 8px;overflow:hidden}.trl-g>summary{cursor:pointer;padding:8px 12px;font-size:13.5px;list-style:none;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.trl-g>summary::-webkit-details-marker{display:none}.trl-g>summary b{font-weight:800}.trl-g>summary em{font-style:normal;font-weight:800;color:var(--acc)}.trl-g>summary small{color:var(--faint);font-size:12px}'
    + '.trl-why{margin:0;padding:0 12px 8px;font-size:12.5px;color:var(--muted);line-height:1.5}.trl-r{display:grid;grid-template-columns:minmax(150px,1.1fr) minmax(170px,1fr) minmax(0,1.4fr);gap:4px 12px;align-items:center;padding:7px 12px;border-top:1px solid var(--line);font-size:13px}'
    + '.trl-n{display:flex;gap:8px;align-items:center;min-width:0}.trl-nw{display:flex;flex-direction:column;min-width:0;line-height:1.25}.trl-nw small{font-size:11px}.trl-n b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.trl-n small{color:var(--faint);white-space:nowrap}'
    + '.trl-f s{color:var(--faint)}.trl-f b{color:var(--ink);font-weight:800}.trl-f .ok{color:var(--uic5_14_1, #3fbf7f);font-weight:800}.trl-f i{font-style:normal;font-size:11.5px;color:var(--faint);display:block}'
    + '.trl-w{color:var(--muted);line-height:1.45}.trl-w u{text-decoration:none;display:inline-block;font-size:11.5px;font-weight:750;padding:1px 6px;border-radius:5px;margin:2px 4px 0 0;background:rgba(var(--uic2_15_1r, 240, 161, 66), .14);color:var(--uic2_15_1, #f0a142)}'
    + '.trl-guide{font-size:13px;line-height:1.6;color:var(--muted)}.trl-guide>summary{cursor:pointer;font-weight:750;color:var(--ink);padding:4px 0}.trl-guide ul{margin:6px 0 4px 18px;padding:0}.trl-guide b{color:var(--ink)}.trl-guide small{display:block;color:var(--faint);margin-top:4px}'
    + '@container (max-width:720px){.trl-r{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.trl-w{grid-column:1/-1}}.trl-wrap{container-type:inline-size}'
    + 'html[data-theme="light"] .trl-f .ok{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .trl-w u{color:var(--uic2_10_1, #8a4b00);background:rgba(var(--uic2_15_1r, 240, 161, 66), .2)}';
  function css() { if (document.getElementById('trl-css')) return; var s = document.createElement('style'); s.id = 'trl-css'; s.textContent = CSS; document.head.appendChild(s); }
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
      out.band = 'gk'; out.lens = GK_KEY.slice();
      var GL = fmList(true), gkKeys = GL ? GK_KEY.filter(function (a) { return gkLabel(GL, a); }) : GK_KEY; if (!gkKeys.length) gkKeys = GK_KEY;   // once FM's keeper list is known, only what it can train
      if (A) { var g = lowest(A, gkKeys.map(function (a) { return [a, a === 'Reflexes' || a === 'Agility' ? 1.5 : 1]; })); if (g) { out.attr = g.a; out.val = g.v; } }
      out.focus = 'GK 훈련' + (out.attr ? ' · ' + ko(out.attr) : '');
      out.why = '골키퍼는 GK 훈련만. 반사 신경·민첩성을 1.5배로 쳐서 가장 아쉬운 걸 골랐어요' + (out.val != null ? ' (' + ko(out.attr) + ' ' + out.val + ')' : '') + '. 판단력은 올려 주는 집중 훈련이 없어요.';
    } else {
      var role = roleOf(p, t), R = role && H.SC_ROLES ? H.SC_ROLES[role.key] : null; out.role = R ? R[0] : null;
      var key = R ? R[3].map(function (a) { return [a, 1]; }) : [], pref = R ? R[4].map(function (a) { return [a, 0.85]; }) : [];
      var roleLow = A && R ? lowest(A, key.concat(pref)) : null, roleAttrs = key.concat(pref).map(function (x) { return x[0]; });
      out.lens = (age != null && age <= 24 ? ['Acceleration', 'Pace'] : []).concat(roleAttrs).filter(function (a, i, all) { return all.indexOf(a) === i; });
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
  // the exact text to send for a recommendation, or null when FM's list (once learned) has nothing for it
  var NORM = function (x) { return String(x || '').replace(/[\s·()]/g, ''); };
  // two lists: outfield players' and goalkeepers' (a keeper's focus must be a goalkeeping one)
  function fmList(gk) { var L = H.loadJson(gk ? 'yagobi.trfocusgk' : 'yagobi.trfocus', null); return Array.isArray(L) && L.length ? L : null; }
  var PROBE = '__목록__';
  function gkLabel(L, a) { var ws = [ko(a), H.attrKo(a)].map(NORM); return L.filter(function (l) { var n = NORM(l); return /GK|골키퍼|키퍼|반사|핸들링|1대1|공중|킥|던지기|펀칭|뛰쳐|의사/i.test(l) && ws.some(function (w) { return n.indexOf(w) >= 0; }); })[0] || null; }   // matches no row: FM answers '종목 없음 (its list)' and nothing is written
  function sendFocus(r) {
    if (r.band === 'u21') return '신속함';
    if (!r.attr) return null;
    var gk = r.band === 'gk', L = fmList(gk), want = (gk ? [ko(r.attr), H.attrKo(r.attr)] : [FOCUS[r.attr], ko(r.attr), H.attrKo(r.attr)]).filter(Boolean);
    if (!L) return gk ? null : want[0];   // a keeper waits until FM's goalkeeper list is known (asked for with the first ⚡)
    if (gk) return gkLabel(L, r.attr);
    for (var i = 0; i < want.length; i++) { var w = NORM(want[i]), hit = L.filter(function (l) { return NORM(l).indexOf(w) >= 0; })[0]; if (hit) return hit; }
    return null;
  }
  function learn(M) {
    var A = H.state.trApply, lines = A && A.lines; if (!lines || A.learned) return; A.learned = 1;
    var gkOf = {}; M.forEach(function (z) { gkOf[z.who] = z.r.band === 'gk'; });
    lines.forEach(function (l) { var m = /^(.+?): 종목 없음 \((.+)\)\s*$/.exec(l); if (!m) return; var L = m[2].split('/').map(function (x) { return x.trim(); }).filter(function (x) { return x && x !== '?'; }); if (L.length > 3) H.saveJson(gkOf[m[1]] ? 'yagobi.trfocusgk' : 'yagobi.trfocus', L); });
  }
  // the orders for some rows, plus one list question for a keeper while the goalkeeper list is still unknown
  function orders(rows, all) {
    var out = rows.filter(function (z) { return z.send; }).slice(0, 39).map(function (z) { return { player: z.who, focus: z.send, from: z.x.t.focus || '없음', age: z.x.p.age, ask: !!z.x.t.staff }; });
    UI.probe = null; if (!fmList(true)) { var k = (all || rows).filter(function (z) { return z.r.band === 'gk' && !z.x.t.staff; })[0]; if (k) { out.push({ player: k.who, focus: PROBE }); UI.probe = k.who + ':'; } }
    return out;
  }
  // the answer in plain words (the list question and FM's long list are left out)
  function apMsg(A) {
    var L = (A.lines || []).filter(function (l) { return !(UI.probe && l.indexOf(UI.probe) === 0 && l.indexOf('종목 없음') >= 0); }); if (!A.lines) return A.msg || '';
    var ok = L.filter(function (l) { return l.indexOf('적용됨') >= 0; }).length, none = L.filter(function (l) { return l.indexOf('종목 없음') >= 0; }).length, co = L.filter(function (l) { return l.indexOf('코치 담당') >= 0; }).length, other = L.length - ok - none - co;
    var probeOnly = A.lines.length && !L.length;
    return probeOnly ? 'FM 골키퍼 훈련 목록을 받아 왔어요.' : [ok ? '✓ ' + ok + '명 바꿨어요' : '바뀐 선수가 없어요', none ? none + '명은 FM 목록에 맞는 항목이 없어서 \'FM에서\'로 바꿔 뒀어요' : '', co ? co + '명은 코치 담당' : '', other ? other + '명은 FM이 받지 않았어요' : ''].filter(Boolean).join(' · ') + '. 다음 갱신 때 ✓로 확인돼요.';
  }
  function isLive(d) { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live); }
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
  // every row once per render: the recommendation + the flags the four tiles count
  function model(d) {
    var rules = new Map();
    (H.state.trTodo || []).forEach(function (o) { rules.set(o.player + '|' + o.age, o.focus); });
    var played = (d.status && d.status.played) || 0, L = people(d), maxM = Math.max.apply(null, L.map(function (x) { return x.p.minutes || 0; }).concat([90]));
    return L.map(function (x) {
      var r = rec(x.p, x.t), t = x.t, p = x.p, ok = curMatches(t.focus, r);
      var loan = !x.youth && p.age >= 18 && p.age <= 21 && !p.onLoan && played >= 8 && (p.minutes || 0) / maxM < 0.1;
      var load = (t.loadText && /high|heavy|높|과중|많/i.test(t.loadText)) || (t.returnMinutes > 0 && t.returnMinutes < 90);
      var who = H.cleanName(t.name || p.name), rule = !AP_ON && !ok && !t.staff && r.band !== 'gk' && rules.get(who + '|' + p.age);
      return { x: x, r: r, ok: ok, rule: rule, ready: !!d.training, chg: !ok && !t.staff, loan: loan, load: load, warn: r.warn.length > 0, send: ok || !AP_ON ? null : sendFocus(r), who: who };
    });
  }
  var BANDS = [['u21', '🌱 21세 이하', '21세 전엔 신체 능력치가 잘 올라요. 가속도·주력은 경기에 가장 큰 영향을 주니 신속함 먼저.'],
    ['u24', '📈 22~24세', '이 나이엔 기술이 잘 올라요. 가속도·주력도 \'중요\'로 쳐서, 역할 능력치 중 가장 낮은 걸 골라요.'],
    ['o25', '🧠 25세 이상', '25세부턴 주로 정신 능력치가 올라요. 역할의 중요·선호 능력치 중 가장 낮은 걸 골라요.'],
    ['gk', '🧤 골키퍼', 'GK 훈련만 골라요. 반사 신경·민첩성을 1.5배로 쳐요. 판단력을 올리는 집중 훈련은 없어요.']];
  var FILTERS = [['chg', '바꿀 선수'], ['all', '전체'], ['u21', '🌱 21세 이하'], ['u24', '📈 22~24'], ['o25', '🧠 25+'], ['gk', '🧤 골키퍼']];
  var UI = { f: 'chg', sel: null };
  function pass(z, f) { return f === 'all' ? true : f === 'chg' ? z.chg : f === 'warn' ? z.warn : f === 'loan' ? z.loan : f === 'load' ? z.load : z.r.band === f; }
  // ── 📈 추천이 맞았나?: a monthly snapshot of each player's visible-attribute total and whether he followed the
  // recommendation; three months later the two groups' growth is compared. Visible attributes only; a trend, not proof.
  function attrSum(A) { if (!A) return null; var k = Object.keys(A); if (k.length < 8) return null; var s = 0; k.forEach(function (a) { s += +A[a] || 0; }); return [s, k.length]; }
  function effect(d, M) {
    var key = H.careerKey(d, 'trlens'), S = H.loadJson(key, null) || {}, m = String(d.gameDate || '').slice(0, 7); if (!m) return null;
    S.snaps = Array.isArray(S.snaps) ? S.snaps : [];
    var last = S.snaps[S.snaps.length - 1];
    if (!last || last.m !== m) {
      var p = {}; M.forEach(function (z) { var a = attrSum(z.x.p.attrs); if (a) p[z.x.p.name] = [a[0], a[1], z.ok ? 1 : 0]; });
      if (Object.keys(p).length) { S.snaps.push({ m: m, p: p }); S.snaps = S.snaps.slice(-6); try { H.saveJson(key, S); } catch (e) { } }
    }
    var mi = function (x) { return +x.slice(0, 4) * 12 + +x.slice(5, 7); }, now = mi(m);
    var base = S.snaps.filter(function (s) { return now - mi(s.m) >= 3; }).pop();
    if (!base) { var first = S.snaps[0]; return { wait: first ? first.m : m }; }
    var g = [[0, 0], [0, 0]];
    M.forEach(function (z) { var b = base.p[z.x.p.name], a = attrSum(z.x.p.attrs); if (!b || !a || a[1] !== b[1]) return; var k = b[2] ? 0 : 1; g[k][0] += a[0] - b[0]; g[k][1]++; });
    return { from: base.m, ok: g[0][1] ? [g[0][1], g[0][0] / g[0][1]] : null, no: g[1][1] ? [g[1][1], g[1][0] / g[1][1]] : null };
  }
  // 훈련 2.0 layout on the 훈련 view's two-column grid: recommendations full width, week | 코치 체크 side by side, the folded age rule full width.
  var CSS2 = '#view-training.view.view>.card.trl-top{grid-column:1/-1}#view-training.view.view>.card.trl-top+.card{grid-column:1}#view-training.view.view>.card.trl-top+.card+.card{grid-column:2}#view-training.view.view>.trn-plan.trn-fold{grid-column:1/-1;grid-row:auto}'
    + '.trl-fam{margin:10px 0 0;padding:9px 0 0;border-top:1px solid var(--line)}.trl-famr{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px}.trl-famr>b{font-size:13px;margin-right:2px}'
    + '.trl-famr>span{display:inline-flex;align-items:baseline;gap:5px;padding:4px 9px;border-radius:8px;background:var(--bg2,rgba(var(--uin24r, 127, 127, 127), .1));font-size:13px;font-weight:700;color:var(--ink)}'
    + '.trl-famr>span i{font-style:normal;font-size:11px;font-weight:800;color:var(--acc)}.trl-famr>span small{font-size:11px;font-weight:500;color:var(--muted)}.trl-famr>span.c2{opacity:.82}'
    + '.trl-fam>p{margin:6px 0 2px;font-size:12.5px;line-height:1.5;color:var(--muted)}.trl-fam>p b{color:var(--ink)}'
    + '#view-training .trn-d span{word-break:keep-all}.trl-rows{max-height:min(62vh,640px);overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;scrollbar-width:thin;-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),transparent);mask-image:linear-gradient(#000 calc(100% - 26px),transparent);padding-bottom:18px}.trl-wk{margin-top:6px}.trl-wk>span{font-weight:650;opacity:1}.trl-wk>b small{font-size:10.5px;font-weight:500;color:var(--faint);margin-left:5px}.trl-ti{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:8px 0 2px}.trl-ti span{display:flex;flex-direction:column;gap:1px;padding:5px 9px;border-radius:8px;font-size:12.5px;font-weight:750;background:var(--soft);border:1px solid var(--line);color:var(--ink)}.trl-ti small{font-size:11px;font-weight:600;color:var(--muted)}.trl-ti em{font-style:normal;font-weight:800;color:var(--ink)}.trl-ti i{font-style:normal;font-size:10.5px;font-weight:500;color:var(--faint)}.trl-tih{margin:10px 0 0;font-size:12px;font-weight:800;color:var(--ink)}.trl-tih small{font-weight:500;color:var(--faint);margin-left:4px}.trl-ti .x{border-left:3px solid var(--uic2_15_1, #f0a142)}.trl-ti .z em{color:var(--faint)}.trl-ti .up{border-left:3px solid var(--uic5_14_1, #3fbf7f)}'
    + '.trl-top{container-type:inline-size}.trl-tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 10px}'
    + '.trl-tile{font:inherit;text-align:left;cursor:pointer;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:8px 12px;display:grid;grid-template-columns:auto 1fr;column-gap:10px;align-items:center;color:var(--ink)}'
    + '.trl-tile b{font-size:24px;font-weight:900;grid-row:span 2;line-height:1}.trl-tile span{font-weight:800;font-size:13px}.trl-tile small{color:var(--faint);font-size:11.5px}.trl-tile.on{border-color:var(--acc)}.trl-tile.zero b{color:var(--faint)!important}'
    + '.trl-tile.r b{color:var(--uic1_15_1, #ff8f88)}.trl-tile.w b{color:var(--uic2_15_1, #f0a142)}.trl-tile.b b{color:var(--uic9_15_1, #8db4ff)}.trl-tile.g b{color:var(--uic5_14_1, #3fbf7f)}'
    + '.trl-cols{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr);gap:12px;align-items:start}'
    + '.trl-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}.trl-chips button{font:inherit;font-size:12px;font-weight:750;padding:3px 10px;border-radius:7px;border:1px solid var(--line);background:transparent;color:var(--muted);cursor:pointer}.trl-chips button.on{border-color:var(--acc);color:var(--ink);background:var(--soft)}'
    + '.trl-list .trl-r{cursor:pointer;border-radius:8px}.trl-list .trl-r:hover{background:var(--soft)}.trl-list .trl-r.sel{background:var(--soft);outline:1px solid var(--acc)}.trl-r .trl-st{font-style:normal;font-size:13px;font-weight:800;padding:2px 7px;border-radius:6px;text-align:center;white-space:nowrap}'
    + '.trl-st.chg{background:none;padding:2px 0;font-weight:700;cursor:help;color:var(--uic1_15_1, #ff8f88)}.trl-st.ok{background:rgba(var(--uic5_14_1r, 63, 191, 127), .13);color:var(--uic5_14_1, #3fbf7f)}.trl-st.co{background:var(--soft);color:var(--ink)}'
    + '.trl-list .trl-r{grid-template-columns:minmax(140px,1fr) minmax(175px,1.1fr) minmax(0,1.3fr) 114px}.trl-side{position:sticky;top:64px}.trl-band{font-size:12px;font-weight:800;color:var(--muted);padding:8px 8px 2px;display:flex;gap:8px;align-items:baseline}.trl-band small{font-weight:600;color:var(--faint)}'
    + '.trl-side>.trl-box{border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 0 10px}.trl-side h4{margin:0 0 8px;font-size:13.5px;display:flex;gap:6px;align-items:baseline}.trl-side h4 small{color:var(--faint);font-weight:600;font-size:11.5px}'
    + '.trl-say{display:flex;gap:9px;background:var(--soft);border-radius:9px;padding:9px 11px;margin:0 0 8px;line-height:1.55;font-size:13px}.trl-say>i{font-style:normal;font-size:19px}'
    + '.trl-bar{display:grid;grid-template-columns:84px 1fr 24px;gap:8px;align-items:center;font-size:12.5px;margin:3px 0}.trl-bar span{color:var(--muted)}.trl-bar>u{height:7px;background:var(--line);border-radius:4px;display:block;text-decoration:none}.trl-bar>u>u{display:block;height:100%;border-radius:4px;background:var(--faint)}.trl-bar b{text-align:right}'
    + '.trl-bar.lo span,.trl-bar.lo b{color:var(--uic2_15_1, #f0a142);font-weight:850}.trl-bar.lo>u>u{background:var(--uic2_15_1, #f0a142)}'
    + 'body.yg5 #view-training :is(.trl-wk>b small,.trl-band small,.trl-tih small,.trl-ti i,.trn-auto small){font-size:13px;color:var(--ink)}'
    + 'body.yg5 #view-training .trl-age{height:38px}body.yg5 #view-training .trl-age i{font-size:12px;height:16px;line-height:16px}body.yg5 #view-training .trl-age em b{top:100%;font-size:12px;background:var(--panel);color:var(--ink)}'
    + '.trl-age{position:relative;height:30px;margin:10px 0 4px}.trl-age i{position:absolute;top:0;height:13px;border-radius:4px;font-style:normal;font-size:10px;font-weight:800;color:var(--uin7, #0c0e11);display:grid;place-items:center;overflow:hidden;white-space:nowrap}.trl-age em{position:absolute;top:-4px;width:2px;height:21px;background:var(--ink)}.trl-age em b{position:absolute;top:20px;left:-16px;font-size:11px;font-style:normal;white-space:nowrap}'
    + '.trl-steps{margin:8px 0 0;padding:0;list-style:none;counter-reset:s}.trl-steps li{counter-increment:s;display:flex;gap:8px;margin:4px 0;font-size:12.5px;color:var(--muted)}.trl-steps li:before{content:counter(s);width:17px;height:17px;border-radius:50%;background:var(--acc);color:var(--uin7, #0c0e11);font-weight:900;font-size:10.5px;display:grid;place-items:center;flex:none}.trl-steps b{color:var(--ink)}'
    + '.trl-eff{display:grid;grid-template-columns:110px 1fr 46px;gap:8px;align-items:center;margin:5px 0;font-size:12.5px}.trl-eff>u{height:10px;border-radius:4px;background:var(--line);display:block}.trl-eff>u>u{display:block;height:100%;border-radius:4px}.trl-eff b{text-align:right}'
    + '.trl-apbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0 0 10px}.trl-apmsg{font-size:12.5px;color:var(--muted)}.trl-apmsg b{color:var(--ink)}.trl-st.go{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1px var(--acc)}.trl-st.go:hover{background:var(--soft)}button.trl-st{font:inherit;font-size:11px;font-weight:800;border:0;cursor:pointer}button.trl-st:disabled{opacity:.5;cursor:default}.trl-ap1{margin-top:8px;width:100%}'
    + '.trl-ld{font-size:13px;color:var(--ink);margin:3px 0;line-height:1.5}.trl-ld b{color:var(--ink)}'
    + '@container (max-width:900px){.trl-cols{grid-template-columns:minmax(0,1fr)}.trl-tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}@container (max-width:620px){.trl-list .trl-r{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.trl-list .trl-r .trl-w{grid-column:1/-1}}'
    + '.trn-fold>summary{cursor:pointer;list-style:none}.trn-fold>summary::-webkit-details-marker{display:none}.trn-fold>summary h3{margin:0}.trn-fold>summary h3:before{content:"▸ ";color:var(--faint)}.trn-fold[open]>summary h3:before{content:"▾ "}.trn-fold[open]>summary{margin-bottom:10px}'
    + 'html[data-theme="light"] .trl-tile.r b,html[data-theme="light"] .trl-st.chg{color:var(--uic1_10_2, #b3261e)}html[data-theme="light"] .trl-tile.w b,html[data-theme="light"] .trl-bar.lo span,html[data-theme="light"] .trl-bar.lo b{color:var(--uic2_10_1, #8a4b00)}html[data-theme="light"] .trl-tile.b b{color:var(--uic9_9_2, #1d4fb8)}html[data-theme="light"] .trl-tile.g b,html[data-theme="light"] .trl-st.ok{color:var(--uic5_9_1, #14603a)}';
  function css2() { css(); if (document.getElementById('trl-css2')) return; var s = document.createElement('style'); s.id = 'trl-css2'; s.textContent = CSS2; document.head.appendChild(s); }
  function rowHtml(z) {
    var p = z.x.p, t = z.x.t, r = z.r, cur = t.focus || '';
    var busy = H.state.trApply && H.state.trApply.busy;
    var st = z.ok ? '<i class="trl-st ok">✓ 추천대로</i>' : t.staff ? (z.send ? '<button type="button" class="trl-st co trl-ap" data-tlask="' + esc(p.name) + '"' + (busy ? ' disabled' : '') + ' title="코치가 맡은 선수예요. FM이 직접 관리할지 물어보는 창을 띄워요.">🧑‍🏫 직접 맡기</button>' : '<i class="trl-st co">🧑‍🏫 코치 담당</i>') : z.send ? '<button type="button" class="trl-st go trl-ap" data-tlap="' + esc(p.name) + '"' + (busy ? ' disabled' : '') + ' title="FM 개인 훈련에 ' + esc(z.send) + '(으)로 바로 넣어요">⚡ 적용</button>' : z.rule === r.focus && z.rule
      ? '<i class="trl-st co" title="' + (z.ready ? '유소년 훈련의 ⚡로 나이 규칙 대상 전체에 적용해요.' : '훈련 정보가 들어오면 일괄 적용 대상을 확인할 수 있어요.') + '">' + (z.ready ? '나이 규칙 · 일괄' : '나이 규칙 · 대기') + '</i>'
      : '<i class="trl-st chg" title="' + (z.rule ? '나이 규칙은 ' + esc(z.rule) + '이므로 이 추천은 ' : '') + 'FM에서 직접 설정해요. 훈련 → 개인 훈련 → 추가 집중 훈련 → ' + esc(r.focus) + '">FM에서 직접 ⓘ</i>';
    return '<div class="trl-r' + (UI.sel === p.name ? ' sel' : '') + '" data-tlp="' + esc(p.name) + '" title="' + esc(r.why) + '"><span class="trl-n">' + H.faceHtml(p.id, p.name, 'face xs', 'me') + '<span class="trl-nw"><b title="' + esc(H.cleanName(p.name)) + '">' + esc((function (n) { var w = n.split(' '); return w.length > 1 ? w[0].charAt(0) + '. ' + w.slice(1).join(' ') : n; })(H.cleanName(p.name))) + '</b><small>' + p.age + '세 · ' + esc(z.x.youth || p.pos || '') + '</small></span></span>'
      + '<span class="trl-f">' + (z.ok ? '<span class="ok">✓ ' + esc(r.focus) + '</span>' : '<s>' + esc(cur || '없음') + '</s> → <b>' + esc(z.send && r.band !== 'gk' && r.band !== 'u21' ? z.send : r.focus) + '</b>') + (r.alt ? '<i>2순위 ' + esc(focusLabel(r.alt.a)) + '</i>' : '') + '</span>'
      + '<span class="trl-w">' + esc(short(r)) + (r.warn.length ? ' ' + r.warn.map(function (w) { return '<u>⚠ ' + esc(w.split(' · ')[0]) + '</u>'; }).join(' ') : '') + '</span>' + st + '</div>';
  }
  // bob-v6 ④: the post's per-position 1st·2nd focus (all ages 신속함 first): ST·CB → 몸싸움, everyone else outfield → 지구력 (FM27 focus names)
  function pos2(pos) { var r = String(pos || '').split(/[,/]/)[0], s = r.toUpperCase().replace(/[^A-Z]/g, ''); return /^(ST|CF|FW|SC)/.test(s) || /^(CB[LR]?|D[LR]*C[LR]*)$/.test(s) || /공격수|스트라이커|중앙 수비|센터백|수비수\s*\(.*중앙/.test(r) ? '몸싸움' : '지구력'; }
  function side(d, M) {
    var z = M.filter(function (q) { return q.x.p.name === UI.sel; })[0]; if (!z) return '';
    var p = z.x.p, t = z.x.t, r = z.r, A = p.attrs || {}, nm = H.cleanName(p.name);
    var lens = (r.lens || []).filter(function (a) { return A[a] != null; });
    if (r.band === 'u21') lens = ['Acceleration', 'Pace'].filter(function (a) { return A[a] != null; }).concat(lens.filter(function (a) { return a !== 'Acceleration' && a !== 'Pace'; }).sort(function (a, b) { return A[a] - A[b]; }).slice(0, 3));
    else lens = lens.sort(function (a, b) { return A[a] - A[b]; }).slice(0, 5);
    var lowA = r.band === 'u21' ? (A.Pace != null && (A.Acceleration == null || A.Pace < A.Acceleration) ? 'Pace' : 'Acceleration') : r.attr;
    var bars = lens.map(function (a) { return '<div class="trl-bar' + (a === lowA ? ' lo' : '') + '"><span>' + esc(ko(a)) + '</span><u><u style="width:' + Math.round(A[a] * 5) + '%"></u></u><b>' + A[a] + '</b></div>'; }).join('');
    var x = function (age) { return ((Math.max(15, Math.min(31, age)) - 15) / 16 * 100).toFixed(1); };
    var ageLine = '<div class="trl-age" aria-hidden="true"><i style="left:0;width:' + x(22) + '%;background:var(--uic5_14_1, #3fbf7f)">신체</i><i style="left:' + x(22) + '%;width:' + (x(25) - x(22)).toFixed(1) + '%;background:var(--uic9_13_2, #4f8dff)">기술</i><i style="left:' + x(25) + '%;width:' + (100 - x(25)).toFixed(1) + '%;background:var(--uic10_15_1, #b59cf5)">정신</i><em style="left:' + x(p.age) + '%"><b' + (+x(p.age) > 88 ? ' style="left:auto;right:0"' : '') + '>지금 ' + p.age + '세</b></em></div>';   // bob-v6 tidy: 30+ label no longer cut at the right edge
    var steps = '<ol class="trl-steps"><li>FM에서&nbsp;<b>' + esc(nm) + '</b>&nbsp;클릭</li><li><b>훈련 → 개인 훈련</b>&nbsp;탭' + (t.staff ? '에서&nbsp;<b>직접 관리</b>&nbsp;고르기 (지금은 코치 담당)' : '') + '</li><li><b>추가 집중 훈련</b>을&nbsp;<b>' + esc(r.focus) + '</b>(으)로</li></ol>';
    if (z.rule) steps = z.rule === r.focus
      ? '<p class="trl-ld">' + (z.ready ? '추천과 나이 규칙이 같아요. 위 유소년 훈련의 ⚡는 대상 선수 모두에게 규칙을 적용해요.' : '추천과 나이 규칙이 같아요. 훈련 정보를 기다리고 있어요.') + '</p>'
      : '<p class="trl-ld">나이 규칙은 <b>' + esc(z.rule) + '</b>이에요. 이 추천은 FM에서 직접 설정해요.</p>' + steps;
    if (z.ok) steps = '';
    var btn = z.ok ? '' : z.send ? '<button type="button" class="primary trl-ap1" data-' + (t.staff ? 'tlask' : 'tlap') + '="' + esc(p.name) + '"' + (H.state.trApply && H.state.trApply.busy ? ' disabled' : '') + '>' + (t.staff ? '🧑‍🏫 FM에 직접 맡기 물어보기' : '⚡ ' + esc(nm) + ' 바로 적용 (' + esc(z.send) + ')') + '</button>' : '';
    return '<div class="trl-box"><h4>🧑‍🏫 코치 설명<small>' + esc(nm) + ' · ' + p.age + '세' + (r.role ? ' · ' + esc(r.role) : '') + '</small></h4><div class="trl-say"><i>🧑‍🏫</i><span>' + esc(r.why) + (r.alt ? ' 2순위는 ' + esc(focusLabel(r.alt.a)) + ' (' + esc(ko(r.alt.a)) + ' ' + r.alt.v + ').' : '') + '</span></div>'
      + (r.band === 'gk' ? '' : '<p class="trl-ld" style="font-size:12px;color:var(--faint)">' + (r.band === 'u21' && !r.alt ? '2순위로는 <b style="color:var(--muted)">' + esc(pos2(p.pos)) + '</b> (커뮤니티 bob V6 방식)' : '다른 방법 (커뮤니티 bob V6 · 검증 안 됨): 1순위 신속함, 2순위 ' + esc(pos2(p.pos)) + '. 야고비 추천은 위 코치 설명이에요.') + '</p>')
      + (bars ? '<div style="font-size:11.5px;color:var(--faint);margin:0 0 2px">' + (r.band === 'u21' ? '21세 이하 렌즈 · 가속도·주력 먼저' : r.band === 'gk' ? 'GK 렌즈 · 반사 신경·민첩성 1.5배' : '역할 렌즈 · 낮은 순') + '</div>' + bars : '<p class="trl-ld">능력치를 아직 못 읽었어요. 나이 기준으로만 추천해요.</p>')
      + (r.band === 'gk' ? '' : ageLine) + steps + btn + '</div>';
  }
  function loadBox(M) {
    var L = M.filter(function (z) { return z.load; }).slice(0, 4).map(function (z) { var t = z.x.t, n = esc(H.cleanName(z.x.p.name)); return '<p class="trl-ld"><b>' + n + '</b> ' + (t.returnMinutes > 0 && t.returnMinutes < 90 ? '복귀 직후 · 다음 경기 ' + t.returnMinutes + '분까지' : '훈련 부하 ' + esc(t.loadText) + ' · 개인 강도 한 단계 낮추기') + '</p>'; }).join('');
    // bob-v6 ③: the post's 팀 강도 panel (FM27, by condition band), with how many of ours sit in each half now (p.cond = FM condition %)
    var cs = M.filter(function (z) { return !z.x.p.injured; }).map(function (z) { return z.x.p.cond; }).filter(function (c) { return c != null && !isNaN(+c); }), lo = cs.filter(function (c) { return +c <= 75; }).length;
    var nn = function (k) { return cs.length ? ' <em>지금 ' + k + '명</em>' : ''; };
    var TI = '<p class="trl-tih">팀 강도 커뮤니티 설정 <small>bob V6 · 글쓴이도 큰 테스트는 안 함</small></p>'
      + '<div class="trl-ti"><span class="x' + (cs.length && !lo ? ' z' : '') + '"><small>컨디션 75 이하' + nn(lo) + '</small>훈련 쉬기<i>FM: 훈련이나 재활에서 제외</i></span><span class="up"><small>컨디션 76 이상' + nn(cs.length - lo) + '</small>두 배 강도</span></div>'
      + '<p class="trl-ld" style="font-size:11.5px">FM 훈련 › <b>팀 강도</b>: 5칸 중 75 이하 3칸은 제외, 76 이상 2칸은 두 배 강도. 원글은 선수별로 직접 정해 둔 강도도 이 설정대로 바뀐다고 해요. 두 배 강도는 부상·피로가 늘 수 있으니 위에 부하가 높다고 나온 선수는 개인 강도를 따로 낮춰요.</p>';
    return '<div class="trl-box"><h4>⚖️ 강도·부하<small>FM 숫자 그대로</small></h4>' + (L || '<p class="trl-ld">부하가 높은 선수는 없어요.</p>') + TI + '<p class="trl-ld" style="color:var(--faint);font-size:11.5px">강도는 성장 \'양\'이 아니라 \'방향\'을 바꿔요. 부하가 높으면 한 단계 낮추는 게 먼저예요.</p></div>';
  }
  function effBox(d, M) {
    var E = null; try { E = effect(d, M); } catch (e) { } if (!E) return '';
    var mm = function (m) { return +String(m).slice(5, 7) + '월'; };
    var body;
    if (E.wait) { var w = (+E.wait.slice(5, 7) + 2) % 12 + 1; body = '<p class="trl-ld">' + mm(E.wait) + '부터 기록을 모으고 있어요. ' + w + '월쯤부터 추천대로 한 선수와 아닌 선수의 성장을 나란히 보여 줘요.</p>'; }
    else if (!E.ok || !E.no) body = '<p class="trl-ld">한쪽 선수가 너무 적어서 아직 비교가 어려워요 (' + mm(E.from) + ' 기준).</p>';
    else { var mx = Math.max(1, Math.abs(E.ok[1]), Math.abs(E.no[1])), f = function (v) { return (v >= 0 ? '+' : '') + H.num(v, 1); };
      body = '<div class="trl-eff"><span>✓ 추천대로 ' + E.ok[0] + '명</span><u><u style="width:' + Math.max(0, E.ok[1] / mx * 100).toFixed(0) + '%;background:var(--acc)"></u></u><b>' + f(E.ok[1]) + '</b></div>'
        + '<div class="trl-eff"><span>그 밖 ' + E.no[0] + '명</span><u><u style="width:' + Math.max(0, E.no[1] / mx * 100).toFixed(0) + '%;background:var(--faint)"></u></u><b>' + f(E.no[1]) + '</b></div>'; }
    return '<div class="trl-box"><h4>📈 추천이 맞았나?<small>' + (E.from ? mm(E.from) + '부터 · ' : '') + '보이는 능력치 합 성장 · 1인 평균</small></h4>' + body + '<p class="trl-ld" style="color:var(--faint);font-size:11.5px">성장은 출전 시간·나이·잠재력 영향이 더 커요. 그래서 \'경향\'으로만 봐요.</p></div>';
  }
  var GUIDE = '<details class="trl-guide"><summary>📘 집중 훈련 고를 때 알아 두면 좋은 것</summary><ul>'
    + '<li>대부분의 성장은 <b>15~24세</b>에 이뤄져요. <b>21세 전</b>엔 신체(주력·가속도), <b>21~24세</b>엔 기술, <b>24세 이후</b>엔 주로 정신 능력치가 잘 올라요.</li>'
    + '<li><b>주력·가속도</b>는 경기 결과에 가장 큰 영향을 줘요. 골키퍼가 아니라면 어릴수록 <b>신속함</b>이 먼저예요. 골키퍼는 <b>반사 신경·민첩성</b>이 먼저예요.</li>'
    + '<li>대부분은 <b>24세 무렵</b> 최고 능력에 닿고, 전성기는 <b>23~28세</b>예요.</li>'
    + '<li>얼마나 크는지는 훈련보다 <b>잠재력 차이, 출전 시간, 성격</b>이 더 커요. 훈련은 \'어디로 클지\' 방향을 정해 줘요. 성격(프로의식·승부욕·야망)은 야고비가 읽지 않아요. FM 코치 보고서로 확인해 주세요.</li>'
    + '<li><b>추가 집중·강도</b>는 전체 성장량은 그대로 두고, 그 성장이 어느 능력치로 갈지를 바꿔요.</li>'
    + '<li><b>활동량</b>이 6 아래면 손해가 커요. 10~20은 차이가 작으니 10 이상으로만 올려 두면 돼요.</li>'
    + '<li><b>예측력·집중력</b>이 낮으면 꾸준히 손해를 봐요. 침착성은 생각보다 덜 중요해요.</li>'
    + '<li>두 번째 포지션 숙련도가 <b>13 이상</b>이 되면 그만해요. 더 하면 능력(CA)을 써요.</li>'
    + '<li>나이와 상관없이 <b>신속함</b>을 먼저 두고 포지션별 2순위를 붙이는 방식도 있어요: 공격수·센터백 <b>몸싸움</b>, 윙어·미드필더·풀백 <b>지구력</b>, 골키퍼 <b>슈팅 방어</b> (FM코리아 bob V6). 검증된 방법은 아니라서 야고비 추천은 그대로 두고 참고로만 보여 줘요.</li>'
    + '<li>경기 결과에는 <b>경기 감각</b>도 커요. 주전은 감각을 유지해 주세요.</li>'
    + '</ul><small>근거: SI 공식 포럼 · FM 공식 덕아웃 · 커뮤니티 경기 엔진 테스트. 실험 시기에 따라 FM27과는 조금 다를 수 있어요 (FM27은 팀 훈련이 \'다음 경기 준비\' 중심으로 바뀌었고, 개인 훈련은 그대로 성장 방향을 정해요).</small></details>';
  function inner(d) {
    var M = model(d || {}); if (!M.length) return '';
    var n = function (k) { return M.filter(function (z) { return z[k]; }).length; };
    var tile = function (cls, k, num, t, s) { return '<button type="button" class="trl-tile ' + cls + (UI.f === k ? ' on' : '') + (num ? '' : ' zero') + '" data-tlf="' + k + '"><b>' + num + '</b><span>' + t + '</span><small>' + s + '</small></button>'; };
    var tiles = '<div class="trl-tiles">' + tile('r', 'chg', n('chg'), '집중 훈련 바꿀 선수', '추천과 다른 선수') + tile('w', 'warn', n('warn'), '약점 경고', '활동량 6↓ · 집중력·예측력 8↓') + tile('b', 'loan', n('loan'), '출전 부족 유망주', '18~21세 · 임대 검토') + tile('g', 'load', n('load'), '부하 높음', n('load') ? '강도 한 단계 ↓' : '모두 괜찮아요') + '</div>';
    var chips = '<div class="trl-chips">' + FILTERS.map(function (f) { var c = M.filter(function (z) { return pass(z, f[0]); }).length; return '<button type="button" data-tlf="' + f[0] + '" class="' + (UI.f === f[0] ? 'on' : '') + '">' + f[1] + ' ' + c + '</button>'; }).join('') + '</div>';
    var list = M.filter(function (z) { return pass(z, UI.f); }), groups = BANDS.map(function (b) { return { b: b, L: list.filter(function (z) { return z.r.band === b[0]; }).sort(function (a, c) { return (a.ok - c.ok) || a.x.p.age - c.x.p.age; }).slice(0, 40) }; });
    var shown = []; groups.forEach(function (g) { shown = shown.concat(g.L); });
    if (!UI.sel || !shown.some(function (z) { return z.x.p.name === UI.sel; })) UI.sel = (shown[0] || M[0]).x.p.name;   // the coach explains the first row shown
    var rows = groups.map(function (g) { return g.L.length ? '<div class="trl-band">' + g.b[1] + ' <small>' + esc(g.b[2]) + '</small></div>' + g.L.map(rowHtml).join('') : ''; }).join('');
    if (!rows) rows = '<p class="empty">' + (UI.f === 'chg' ? '모두 추천대로예요. 바꿀 선수가 없어요.' : '여기에 해당하는 선수가 없어요.') + '</p>';
    learn(M);
    var todo = M.filter(function (z) { return z.chg && z.send; }), A = H.state.trApply || {}, live = isLive(d);
    var bar = live ? '<span class="trl-apmsg">⏸ 경기 중엔 훈련을 바꾸지 않아요. 경기가 끝나면 적용할 수 있어요.</span>'
      : A.busy ? '<span class="trl-apmsg">보내는 중…</span>'
      : UI.ask ? '<span class="trl-apmsg"><b>' + todo.length + '명</b>의 추가 집중 훈련을 추천대로 바꿀까요?</span> <button type="button" class="primary" data-tlall="yes">예, 바꿔요</button> <button type="button" class="ghost" data-tlall="no">아니요</button>'
      : (todo.length ? '<button type="button" class="primary" data-tlall="ask">⚡ 추천 전부 적용 (' + todo.length + '명)</button>' : '') + (A.msg ? ' <span class="trl-apmsg">' + esc(apMsg(A)) + '</span>' : '');
    var plan = (H.loadJson(Y.careerKey(d, 'training'), {}) || {}).plan || {};
    var guide = !d.training ? '훈련 정보 대기 중이에요. 나이 규칙과 추천이 같으면 대기로 표시해요. '
      : plan.auto === false ? '나이 규칙 자동 맞추기가 꺼져 있어요. 위 유소년 훈련의 ⚡로 대상 전체에 적용해요. '
      : '나이 규칙은 새로 합류하거나 생일에 구간이 바뀔 때만 자동으로 맞춰요. 기존 선수는 위 유소년 훈련의 ⚡로 일괄 적용해요. ';
    return '<h3>🔍 선수별 집중 훈련 추천<small>수석 코치 · 나이·역할로 계산 · 보이는 능력치만</small></h3>' + tiles + (bar ? '<div class="trl-apbar">' + bar + '</div>' : '')
      + '<div class="trl-cols"><div class="trl-list">' + (AP_ON ? '<p class="trl-path"><b>⚡ 적용</b>을 누르면 FM 개인 훈련에 바로 들어가요 ' : '<p class="trl-path">' + guide) + '직접 설정은 FM의 선수 → 훈련 → 개인 훈련 → 추가 집중 훈련에서 해요. 다음 갱신 때 ✓로 확인할 수 있어요.</p>' + chips + '<div class="trl-rows">' + rows + '</div></div>'
      + '<div class="trl-side">' + side(d, M) + effBox(d, M) + loadBox(M) + '</div></div>' + GUIDE;
  }
  // fam-v1 (jacob 12-11 'ㅇㅇ' to the FM코리아 'ZaZ 새로운 훈련 파일 (연구 정정 포함)' post; source = caiograco Fm-Match-Lab studies
  //   24/25/29, 12-07 corrected names, FM27 27.0–27.1, ~80k engine matches): of FM27's 8 tactical-familiarity areas 공 소유 시 형태 and
  //   압박 트랩 (Pressing Trap) matter most (~3 pts/season each, 45→85), 압박 기준선 3rd (keep it above ~40), 기회 창출 a little, the other four ≤1 pt.
  //   Training records fade (another tester: half ≈ 3 weeks); study 29: two at ~85 + four at 40s beat maxing two; even split worst. Guide only: no FM write.
  var FAM = [['공 소유 시 형태', '시즌 승점 약 +3'], ['압박 트랩', '시즌 승점 약 +3'], ['압박 기준선', '40 아래로만 안 떨어지게']];
  function famMode(d) {   // Fable 1211 #6: the server's d.phase first ('preseason' = no competitive match yet); busy week = app.js 3+ games in 8 days
    var ph = d && d.phase; if (ph === 'review') return ''; if (ph === 'preseason') return 'pre';
    var st = d && d.status; if (!ph && st && st.played === 0) return 'pre';
    var t0 = Date.parse(String(d && d.gameDate || '').slice(0, 10));
    var wk = isNaN(t0) ? 0 : (d.next || []).filter(function (g) { var k = (Date.parse(String(g && g.date || '').slice(0, 10)) - t0) / 864e5; return k >= 0 && k <= 8; }).length;
    return wk >= 3 ? 'busy' : 'season';
  }
  var FAM_SAY = { pre: '<b>프리시즌</b> · 새 전술을 익히는 때예요. 일정에 전술 훈련을 넉넉히 넣고 공 소유 시 형태 · 압박 트랩 위주로 해요.',
    busy: '<b>이번 주 경기가 많아요</b> · 회복이 먼저예요. 경기 준비 날에 공 소유 시 형태 · 압박 트랩만 챙겨요.',
    season: '<b>시즌 중</b> · 훈련으로 쌓은 숙련도는 시간이 지나면 줄어요. 매주 공 소유 시 형태 · 압박 트랩이 든 전술 훈련을 한두 번 넣는 걸 추천해요.' };
  // bob-v6 (jacob 12-12 14:30 KST picked A, FM코리아 '[FM27] bob 훈련 스케줄 V6' post; its sources: ZaZ 2.0, Zergos V5, DRAGN set-piece study):
  //   set pieces once a week is enough (1–3×/week gave the same routine familiarity), swap that slot for tactical sessions once the routines
  //   are learned (back if it drops), full rest the day after a match. Guide only: 야고비 reads neither condition % nor set-piece familiarity.
  var WK_TIPS = [['경기 다음 날 완전 휴식', '부상·피로 관리'], ['세트피스 주 1회', '1~3회 차이 없음'], ['세트피스 숙련도가 차면', '그 칸을 전술 훈련으로 · FM에서 확인']];
  function fam(d) {
    css2(); var m = famMode(d || {});
    return '<div class="trl-fam"><div class="trl-famr"><b>🧩 전술 훈련 우선순위</b>' + FAM.map(function (a, i) { return '<span class="c' + i + '"><i>' + (i + 1) + '</i>' + a[0] + '<small>' + a[1] + '</small></span>'; }).join('') + '</div>'
      + (m ? '<p>' + FAM_SAY[m] + '</p>' : '')
      + '<div class="trl-famr trl-wk"><b>📅 일정 팁<small>커뮤니티 · 참고용</small></b>' + WK_TIPS.map(function (a) { return '<span>' + a[0] + '<small>' + a[1] + '</small></span>'; }).join('') + '</div>'
      + '<details class="trl-guide"><summary>왜 이 순서예요?</summary><ul>'
      + '<li>FM 전술 화면의 <b>전술 효과</b> 원그래프(100이 꽉 찬 원) 8칸 중 경기 결과를 가장 크게 바꾸는 건 <b>공 소유 시 형태</b>와 <b>압박 트랩</b>이에요. 둘 다 반쯤(45)에서 거의 꽉(85)으로 올리면 시즌 승점이 약 3점씩 늘고, 우리 기회는 늘고 상대 기회는 줄어요.</li>'
      + '<li><b>압박 기준선</b>은 3순위예요. 40 아래로만 안 떨어지게 하면 되고 85 위로는 더 늘지 않아요. <b>기회 창출</b>은 70을 넘으면 조금(시즌 약 1점) 도움이 돼요.</li>'
      + '<li>패스 스타일 · 빌드업 · 공 미소유 시 형태는 시즌 1점 안팎이고, 압박 강도는 뚜렷한 효과가 없었어요. 예전에 돌던 \'압박 강도·기회 창출·공 미소유 시 형태가 1~3위\'는 이름이 한 칸씩 밀려 있던 것이라 12월에 바로잡혔어요.</li>'
      + '<li>나누는 법 세 가지를 비교했더니 <b>1·2순위는 85쯤, 압박 기준선 · 패스 스타일 · 빌드업 · 기회 창출은 40대</b>가 두 칸만 100으로 채운 것보다 나았어요. 8칸을 똑같이 나눈 게 가장 나빴어요.</li>'
      + '<li>훈련으로 쌓은 몫은 시간이 지나면 줄어요 (다른 테스터 보고로는 약 3주에 반). 경기를 뛰면 조금씩 다시 올라요. 전술을 새로 바꾸면 훈련·경기로 쌓은 몫을 다시 쌓아야 해요.</li>'
      + '<li>숙련도는 경기 중 예측력 · 오프 더 볼 같은 정신 능력치 위주로 끌어올려요. 주력 · 가속도 같은 신체 능력치는 그대로예요 (그건 개인 훈련 몫).</li>'
      + '<li>야고비는 FM의 숙련도 원그래프를 읽지 못해요. 정확한 값은 FM 전술 › 전술 효과에서 봐요.</li>'
      + '<li>커뮤니티 실험(DRAGN)에서는 <b>세트피스</b> 주 1회와 3회의 숙련도 차이가 없었어요. FM 세트피스 숙련도가 다 차면 그 훈련 칸을 전술 훈련으로 바꾸고, 다시 떨어지면 되돌려요. 바꾸기 번거로우면 주 1회를 그대로 둬도 돼요.</li>'
      + '<li><b>경기 다음 날은 완전 휴식</b>이 부상 위험과 쌓인 피로를 줄인다고 봐요 (글쓴이 경험, 따로 테스트는 없음). 경기 일정이 바뀌어도 다음 날은 쉬게 해요.</li>'
      + '</ul><small>근거: FM코리아 \'ZaZ 새로운 훈련 파일\' · \'bob 훈련 스케줄 V6\' 글 (12월, DRAGN 세트피스 실험 포함) · caiograco의 FM27 경기 엔진 연구 (Fm-Match-Lab, 약 8만 경기, 27.0~27.1 · 가상 중위권 팀 하나, 두 가지 스타일). 27.2 경기 엔진에서는 아직 다시 확인되지 않았어요. 영역 이름은 FM 한국어판과 조금 다를 수 있어요: In Possession Shape · Pressing Trap · Line of Engagement · Chance Creation.</small></details></div>';
  }
  function famAi() { return '전술 숙련도 참고 (커뮤니티 엔진 연구, FM27 27.0~27.1): 공 소유 시 형태·압박 트랩이 가장 중요 (각 45→85에서 시즌 승점 약 +3), 압박 기준선 3순위 (40 아래로만 안 떨어지게), 기회 창출 조금, 패스 스타일·빌드업·공 미소유 시 형태는 1점 안팎, 압박 강도는 효과 불분명. 훈련으로 쌓은 몫은 시간이 지나면 줄어서 시즌 중에도 매주 공 소유 시 형태·압박 트랩 전술 훈련을 추천. 두 칸만 100으로 채우기보다 둘은 85쯤, 압박 기준선·패스 스타일·빌드업·기회 창출은 40대가 나았음. 세트피스 훈련은 주 1회면 충분 (주 1~3회 숙련도 차이 없음), 숙련도가 차면 그 칸을 전술 훈련으로. 경기 다음 날은 완전 휴식. 팀 강도(컨디션별) 커뮤니티 설정: 75 이하 훈련·재활 제외, 76 이상 두 배 강도. (이 세 가지는 FM코리아 bob V6 글, 글쓴이도 대규모 검증 안 함 · 참고용으로만 말하고, 두 배 강도는 부상·피로 위험도 같이 말할 것)'; }
  function top(d) { css2(); keepSc(); var h = inner(d || {}); if (h) setTimeout(function () { putSc(); var t = tip(d || {}), b = document.querySelector('.trn-tabs [data-trntab="focus"] .trn-bdg'); if (b) { b.textContent = t ? t.n : ''; b.hidden = !t; } }, 0); return h ? '<div class="card trl-top trl-wrap" id="trl-root">' + h + '</div>' : ''; }
  // trn-tabs-v1 (Fable): the list scrolls inside .trl-rows now — keep its place across redraws (row click, ⚡, page re-render); filter chips reset it
  var SC = { y: 0 };
  function keepSc() { var r = document.querySelector('#trl-root .trl-rows'); if (r) SC.y = r.scrollTop; }
  function putSc() { var r = document.querySelector('#trl-root .trl-rows'); if (r && SC.y) r.scrollTop = SC.y; }
  function redraw() { var el = document.getElementById('trl-root'); if (el) { keepSc(); el.innerHTML = inner(H.state.data || {}); putSc(); } }
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('#trl-root')) return;
    var ap = e.target.closest('[data-tlap],[data-tlask]'), all = e.target.closest('[data-tlall]');
    if (ap || all) {
      var d = H.state.data || {}; if (isLive(d)) { redraw(); return; }
      if (H.state.trApply && H.state.trApply.busy) return;
      var M = model(d), byN = function (n) { return M.filter(function (z) { return z.x.p.name === n; })[0]; };
      if (all) { var k = all.getAttribute('data-tlall'); if (k === 'ask') { UI.ask = 1; redraw(); return; } UI.ask = 0; if (k !== 'yes') { redraw(); return; }
        var list = orders(M.filter(function (z) { return z.chg && z.send; }), M); if (list.length) H.trApply(list); else redraw(); return; }
      var z = byN(ap.getAttribute('data-tlap') || ap.getAttribute('data-tlask')); if (!z || !z.send) return;
      H.trApply(orders([z], M)); return;
    }
    var f = e.target.closest('[data-tlf]'), r = e.target.closest('[data-tlp]');
    if (f) { SC.y = 0; var r0 = document.querySelector('#trl-root .trl-rows'); if (r0) r0.scrollTop = 0; var k = f.getAttribute('data-tlf'); UI.f = UI.f === k && /^(warn|loan|load)$/.test(k) ? 'chg' : k; UI.sel = null; redraw(); }
    else if (r) { UI.sel = r.getAttribute('data-tlp'); redraw(); }
  });
  // one line for the coach check / AI prompt
  function tip(d) {
    var rows = model(d || {}).filter(function (z) { return z.chg; });
    return rows.length ? { n: rows.length, names: rows.slice(0, 3).map(function (z) { return H.lastName(H.cleanName(z.x.p.name)) + '→' + z.r.focus; }) } : null;
  }
  Y.mods = Y.mods || {}; Y.mods.trlens = { rec: rec, top: top, box: top, tip: tip, fam: fam, famAi: famAi };
})();
