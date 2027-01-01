/* Yagobi 6 — 🔄 후보 변화 알림 (sc-chg-v1, jacob 12-12 업그레이드 찾기 ①).
   Lazy: loaded when 이적시장 › 스카우팅 › 🎯 추천 opens. Shows, at the top of the tab, only the candidates that changed since the
   last game day the user looked: FM value range up/down (≥ 10%), injured / back, contract into its last year or last 6 months,
   moved club, and the rating line after ≥ 3 more games. Watched men = our 내 영입 보드 + FM 영입 명단 + FM 스카우트 추천 (≤ 150).
   Visible values only (the same pool rows the tab already has). Store: careerKey 'scchg' = { cur: {dt, p}, prev: {dt, p} }, ≤150 men × 2. Only my list adds public role ranges.
   A new game day moves cur → prev; the card compares prev with today. Nothing is sent to FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.scchg) return;
  var H = window.YG_LG ? window.YG_LG() : {}, esc = Y.esc || H.esc || function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MAX = 150, SHOW = 3;
  var CSS = '.scg-card{margin:0 0 12px;padding:10px 14px}.scg-card h3{display:flex;align-items:baseline;gap:8px;margin:0 0 6px;font-size:15px}.scg-card h3 small{font-size:12px;color:var(--muted);font-weight:500}'
    + '#view-scout .sc-today2.scg-one{display:block}#view-scout .scg-first{margin:0 0 .6em;padding:0;color:var(--ink);font-size:max(14px,.92rem);line-height:1.5}'
    + '#view-scout .scg-first+.sc-todo{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.6em}#view-scout .scg-first+.sc-todo h3{grid-column:1/-1;margin:0}'
    + '#view-scout .scg-first+.sc-todo small{white-space:normal;overflow-wrap:anywhere}'
    + '.scg-row{display:grid;grid-template-columns:minmax(150px,220px) 1fr;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line);cursor:pointer}.scg-row:first-of-type{border-top:0}.scg-row:hover{background:var(--soft)}'
    + '.scg-who{display:flex;align-items:center;gap:8px;min-width:0}.scg-who b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.scg-who small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.scg-ch{display:flex;flex-wrap:wrap;gap:5px}.scg-ch em{font-style:normal;font-size:12px;padding:2px 8px;border-radius:7px;background:var(--soft);border:1px solid var(--line);white-space:nowrap}'
    + '.scg-ch em.up{color:var(--uic5_14_1, #3fbf7f)}.scg-ch em.dn{color:var(--uic1_15_1, #ff8a8f)}.scg-ch em.wa{color:var(--uic3_17_1, #f5c84b)}'
    + 'html[data-theme="light"] .scg-ch em.up{color:var(--uic5_9_1, #17643c)}html[data-theme="light"] .scg-ch em.dn{color:#b4232c}html[data-theme="light"] .scg-ch em.wa{color:#8a5a00}'
    + '.scg-card .scg-ch em.known{color:var(--sm-text,var(--ink));background:var(--sm-soft,var(--soft));white-space:normal;overflow-wrap:anywhere;line-height:1.5;font-size:13px}.scg-card details>summary{font-size:13px;color:var(--muted);cursor:pointer;margin-top:4px}.scg-note{font-size:12px;color:var(--muted);margin:4px 0 0}';
  function css() { if (document.getElementById('scchg-css')) return; var s = document.createElement('style'); s.id = 'scchg-css'; s.textContent = CSS; document.head.appendChild(s); }
  function key(d) { return Y.careerKey(d, 'scchg'); }
  function load(d) { try { return JSON.parse(localStorage.getItem(key(d)) || 'null') || {}; } catch (e) { return {}; } }
  function save(d, o) { try { localStorage.setItem(key(d), JSON.stringify(o)); } catch (e) { } }
  function r1(v) { return v == null ? null : Math.round(v * 10) / 10; }
  // the men worth watching: board first, then FM's shortlist, then FM's scout picks
  function watched(d, M, ctx) {
    var S = Y.scStore(d), B = S.board || {}, out = [];
    M.pool.forEach(function (x) { if (!x || x.mine || !x.key) return; var src = x.src || {}, w = B[x.key] ? 4 : ctx?.mine?.has(x.key) ? 3 : src.list ? 2 : src.focus || src.scouted ? 1 : 0; if (w) out.push({ x: x, w: w }); });
    out.sort(function (a, b) { return b.w - a.w; });
    return out.slice(0, MAX).map(function (o) { return o.x; });
  }
  function sig(x) { var r = x.raw || {}; return { n: x.name, c: r.club || '', v: x.value != null ? Math.round(x.value) : null, vt: Y.scMoneyText ? Y.scMoneyText(x) : '', m: x.months, pc: Y.scPreNow(Y.state.data, x) ? 1 : 0, i: (r.inj || r.injured) ? 1 : 0, it: r.injText || '', r: r1(x.rating), a: r.apps || 0 }; }
  // Keep the same order as the role's core fields. Each public interval
  // takes two letters (A..T = 1..20, __ = unknown), like scWorldR.
  // One header per role prevents a later role edit from reusing offsets.
  const pack = r => r ? String.fromCharCode(64+r[0],64+r[1]) : '__';
  function unpack(s) {
    if (!/^[A-T]{2}$/.test(s) || s[0] > s[1]) return null;
    return [s.charCodeAt(0)-64,s.charCodeAt(1)-64];
  }
  function learn(d, ctx, x, now, old) {
    const f = Y.mods.freeag;
    if (!ctx?.mine?.has(x.key) || !f?.attributes || x.old || x.sticky || x.moved || x.agreed) return;
    // Use the default file position, not the last filter or a pitch trial.
    const slot = ctx.model.row(x)?.slot, starter = slot && ctx.starter(slot);
    if (!starter?.key || !/^i[1-9]\d*$/.test(starter.key)) return;
    const attrs = f.attributes(d,x,slot,starter);
    if (!attrs.length || !attrs.some(a=>a.starter)) return;
    const role = attrs[0].role, order = attrs.map(a=>a.key).join(',');
    (now.roles ||= {})[role] = order;
    const pairs = attrs.map(a=>pack(a.candidate)+pack(a.starter)).join('');
    const n = now.p[x.key], o = old?.p?.[x.key], prev = o?.core;
    const core = n.core = [slot.k,role,starter.key,pairs];
    if (!Array.isArray(prev) || old.roles?.[role] !== order || prev[0] !== slot.k ||
        prev[1] !== role || prev[2] !== starter.key || typeof prev[3] !== 'string' ||
        !now.dt || !old.dt || now.dt < old.dt || o.n !== n.n || o.c !== n.c) return;
    // Deal with this observation only. The separate price and form baseline
    // still spans a week. Keep the previous interval until this game day ends.
    for (let i=0; i<attrs.length; i++) {
      const a = attrs[i], start = i*4, ref = prev[3].slice(start+2,start+4);
      if (!a.starter || ref !== pack(a.starter) || a.verdict === '아직 몰라요') continue;
      const prior = now.dt === old.dt && prev[4]?.[0] === i ? prev[4][1] : prev[3].slice(start,start+2);
      if (typeof prior !== 'string' || prior !== '__' && !unpack(prior)) continue;
      const before = unpack(prior);
      if (f.verdict(before,a.starter) !== '아직 몰라요') continue;
      const verdict = {앞섬:'주전보다 좋아요',같음:'주전과 같아요',뒤짐:'주전보다 낮아요'}[a.verdict];
      if (!verdict) continue;
      core[4] = [i,prior];
      return ['known',a.label+' '+f.rangeText(before)+' → '+f.rangeText(a.candidate)+', 이제 '+verdict+'.',
        (Y.SC_ROLES[role]?.[0] || '')+' · '+starter.name+' '+f.rangeText(a.starter)];
    }
  }
  function snap(d, M, ctx, old, learned) {
    const now = {dt:d.gameDate || '',p:{}};
    watched(d,M,ctx).forEach(x=>{
      now.p[x.key] = sig(x);
      const line = learn(d,ctx,x,now,old);
      if (line) learned.set(x.key,line);
    });
    return now;
  }
  function days(a, b) { var x = Date.parse(String(a || '').slice(0, 10)), y = Date.parse(String(b || '').slice(0, 10)); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function md(iso) { var m = /^\d{4}-(\d\d)-(\d\d)/.exec(iso || ''); return m ? (+m[1]) + '월 ' + (+m[2]) + '일' : ''; }
  // what changed for one man: [cls, text, tip]
  function diff(o, n) {
    var out = [];
    if (o.c && n.c && o.c !== n.c) out.push(['wa', '🔁 ' + window.YG.ro(n.c) + ' 이적', o.c + '에서 옮겼어요. 데려오려면 새 구단과 다시 이야기해야 해요']);
    if (!o.i && n.i) out.push(['dn', '🚑 부상' + (n.it ? ' · ' + n.it : ''), '지난번엔 멀쩡했어요. 복귀 날짜는 FM 선수 화면에서 확인하세요']);
    else if (o.i && !n.i) out.push(['up', '💪 부상 복귀', '지난번엔 부상이었어요']);
    if (o.v && n.v && Math.abs(n.v - o.v) / o.v >= 0.1) out.push([n.v > o.v ? 'dn' : 'up', '몸값 ' + (n.v > o.v ? '▲' : '▼') + ' ' + (n.vt || ''), '지난번 ' + (o.vt || '') + ' → 지금 ' + (n.vt || '') + (n.v > o.v ? ' · 비싸졌어요' : ' · 싸졌어요')]);
    if (n.m != null && o.m != null) {
      if (n.m < 0 && o.m >= 0) out.push(['wa', '계약 끝남', 'FM에서 새 계약과 소속을 확인하세요.']);
      else if (o.pc === 0 && n.pc) out.push(['up', '⏰ 계약 ' + Math.max(0, n.m) + '개월 남음 · 사전 계약 가능', '이제 이적료 없이 합의할 수 있는 때예요 (추정). FM에서 확인해 보세요']);
      else if (o.m > 12 && n.m <= 12) out.push(['wa', '⏰ 계약 마지막 해', '계약이 1년 안으로 남아서 이적료가 내려갈 수 있어요']);
    }
    if (n.a - o.a >= 3 && o.r != null && n.r != null && Math.abs(n.r - o.r) >= 0.2) out.push([n.r > o.r ? 'up' : 'dn', '평점 ' + o.r.toFixed(1) + ' → ' + n.r.toFixed(1), '그 사이 ' + (n.a - o.a) + '경기를 더 뛰었어요 (시즌 평균 평점)']);
    return out;
  }
  var last = { M: null, h: '' }, savedAt = 0;
  function html(d, M, ctx) {
    if (!d || !M || !M.pool || !Y.careerKey || !Y.scStore) return '';
    // Following or pinning a player does not replace the pool model.
    const mine = ctx?.mine ? JSON.stringify([...ctx.mine]) : '';
    if (last.M === M && last.model === ctx?.model && last.mine === mine && last.day === d.gameDate) return last.h;
    const h = build(d,M,ctx);
    last = {M,model:ctx?.model,mine,day:d.gameDate,h};
    return h;
  }
  function build(d, M, ctx) {
    css();
    const learned = new Map();
    var st = load(d), now = snap(d, M, ctx, st.cur, learned), today = now.dt;
    var first = !Object.keys(now.p).length ? '' : '<p class="scg-first">🔄 후보 변화 · ' + Object.keys(now.p).length + '명 기록 중 · 게임 날짜가 바뀌면 비교해요.</p>';
    if (!st.cur) {
      st.cur = now; save(d, st);
      if (!Object.keys(now.p).length) return '';
      return '<span class="scg-first scg-card">지난번 이후 바뀐 후보 없음 · ' + Object.keys(now.p).length + '명 기록 시작</span>';
    }
    // sc-chg-v1b (Fable FIX-2): the base stays up to a week, so a change is seen for some days and '3경기 더' rating moves can show
    if (st.cur.dt !== today) { var age = days(st.prev && st.prev.dt, today); if (!st.prev || age == null || age >= 7 || age < 0) st.prev = st.cur; st.cur = now; save(d, st); savedAt = Date.now(); }
    else {
      // A new public observation or a change of our own role must be kept
      // even if the user switches screens within the same minute.
      const changed = ctx && [now,st.cur].some(s=>Object.keys(s.p || {}).some(k=>
        JSON.stringify(now.p[k]?.core) !== JSON.stringify(st.cur.p?.[k]?.core)));
      if (changed || Date.now() - savedAt > 60000) { st.cur = now; save(d, st); savedAt = Date.now(); }
    }
    var P = st.prev;
    if (!P?.p && !learned.size) return first;
    var rows = [];
    Object.keys(now.p).forEach(function (k) {
      var o = P?.p?.[k], n = now.p[k], c = o ? diff(o,n) : [];
      if (learned.has(k)) c.unshift(learned.get(k));
      if (c.length) rows.push({k,n,c});
    });
    var fresh = P?.p ? Object.keys(now.p).filter(k => !P.p[k] && !learned.has(k)).length : 0;
    if (!rows.length) return '<p class="scg-first">🔄 후보 변화 · ' + esc(md(P.dt)) + ' 이후 달라진 기록이 없어요.' + (fresh ? ' 새 후보 ' + fresh + '명은 다음 게임 날짜부터 비교해요.' : '') + '</p>';
    rows.sort(function (a, b) { return b.c.length - a.c.length; });
    var byK = {}; M.pool.forEach(function (x) { byK[x.key] = x; });
    var row = function (o) { var x = byK[o.k]; return '<div class="scg-row" data-scp="' + esc(o.k) + '"><div class="scg-who">' + (x && Y.scFace ? Y.scFace(x, 'face sm') : '') + '<span><b>' + esc(o.n.n) + '</b><small>' + esc(o.n.c) + (x && x.age ? ' · ' + x.age + '세' : '') + '</small></span></div><div class="scg-ch">' + o.c.map(function (c) { return '<em class="' + c[0] + '" title="' + esc(c[2]) + '">' + esc(c[1]) + '</em>'; }).join('') + '</div></div>'; };
    return '<div class="card scg-card"><h3>🔄 지난번 이후 바뀐 후보 ' + rows.length + '명<small>' + (P?.dt ? esc(md(P.dt)) + ' 이후' : '오늘') + ' · 내 명단과 FM 추천 · 누르면 자세히</small></h3>'
      + rows.slice(0, SHOW).map(row).join('')
      + (rows.length > SHOW ? '<details><summary>' + (rows.length - SHOW) + '명 더 보기</summary>' + rows.slice(SHOW).map(row).join('') + '</details>' : '')
      + (fresh ? '<p class="scg-note">새로 들어온 후보 ' + fresh + '명은 다음 경기 날부터 비교해요.</p>' : '') + '</div>';
  }
  Y.mods.scchg = { html: html, diff: diff, sig: sig, leaveScout() { last = {}; savedAt = 0; } };
})();
