/* Yagobi next major — 📈 성장 그래프 + 훈련 효과 (merge E, jacob 12-04 "합친 시안도 다 좋아").
   · tab  유소년 › 📈 성장 그래프: one youth player's monthly ability (보이는 능력치로 계산한 능력, never CA/PA) with
          ▼ the day his training focus changed, the band of each focus, "3개월 +x" after each change, and a dashed line
          for our other youth players at the same age. Right: 🏋️ 훈련 효과 box + 🧭 성장 경로 · 후계자 card.
   · box  🏋️ 훈련 효과: 3-month growth after a focus change, by focus (the same box sits on the 훈련 screen).
   Data: ygrow (monthly, app.js yGrowTick) + yfocus (app.js yFocusTick). Training is not the only cause of growth
   (minutes and age count too), so the box says "경향". Writes nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_YG) return;
  var H = window.YG_YG(), esc = H.esc, num = H.num;
  var CSS = '.yg svg{width:100%;height:auto;display:block}.yg svg text{fill:var(--faint);font-size:11px}.yg svg .gl{stroke:var(--line)}.yg svg .lb{font-weight:800;font-size:12px}.yg svg .an{font-weight:850;font-size:12px;fill:var(--uic5_14_1, #3fbf7f)}'
    + '.yg-two{display:grid;grid-template-columns:minmax(0,1.75fr) minmax(280px,1fr);gap:12px;align-items:start}.yg-wrap{container-type:inline-size}@container (max-width:860px){.yg-two{grid-template-columns:minmax(0,1fr)}}'
    + '.yg-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 8px}.yg-chips button{font:inherit;font-size:12.5px;font-weight:750;padding:4px 11px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.yg-chips button.on{border-color:var(--acc);color:var(--acc)}.yg-chips select{font:inherit;font-size:12.5px;padding:4px 6px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}'
    + '.yg-leg{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:12px;color:var(--muted);margin:6px 0 0}.yg-leg i{display:inline-block;width:14px;height:3px;border-radius:2px;margin-right:5px;vertical-align:3px}'
    + '.yg-t{width:100%;border-collapse:collapse;font-size:13px}.yg-t th{font-size:11.5px;color:var(--muted);font-weight:650;text-align:left;padding:3px 4px}.yg-t td{padding:6px 4px;border-top:1px solid var(--line)}.yg-t .r{text-align:right;font-variant-numeric:tabular-nums}.yg-t .up{color:var(--uic5_14_1, #3fbf7f);font-weight:800}.yg-t tr.thin td{opacity:.6}.yg-f{display:inline-block;font-size:11.5px;font-weight:800;padding:1px 7px;border-radius:5px}'
    + '.yg-p{display:flex;align-items:center;gap:9px;padding:7px 0;border-top:1px solid var(--line)}.yg-p:first-of-type{border-top:0}.yg-p>i{font-style:normal;font-size:11.5px;font-weight:850;padding:2px 6px;border-radius:5px;background:var(--soft);border:1px solid var(--line);min-width:30px;text-align:center}.yg-p span{flex:1;min-width:0}.yg-p b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yg-p small{display:block;font-size:11.5px;color:var(--muted)}.yg-p em{font-style:normal;font-size:11.5px;font-weight:800;padding:2px 7px;border-radius:6px;white-space:nowrap}'
    + '.yg-note{font-size:12px;color:var(--faint);margin:6px 0 0;line-height:1.5}.yg-say{display:flex;gap:10px;align-items:center;padding:10px 12px;border-radius:10px;border:1px solid rgba(var(--uic1_13_2r, 229, 96, 79), .35);background:rgba(var(--uic1_13_2r, 229, 96, 79), .08);font-size:13.5px;margin-top:12px}.yg-say i{width:24px;height:24px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 35%,var(--uic1_17_1, #ffb199),var(--uic1_13_2, #e5604f))}'
    + 'html[data-theme="light"] .yg-t .up,html[data-theme="light"] .yg svg .an{color:var(--uic5_9_1, #14603a);fill:var(--uic5_9_1, #14603a)}';
  function css() { if (document.getElementById('yg-css')) return; var s = document.createElement('style'); s.id = 'yg-css'; s.textContent = CSS; document.head.appendChild(s); }
  var COL = ['#3fbf7f', '#4f8dff', '#b59cf5', '#f0a142', '#e86aa6', '#2fb7c4'], UI = { k: null };
  function colOf(a) { var h = 0; String(a || '').split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 997; }); return COL[h % COL.length]; }
  function ps(d) { return ((d.youth && d.youth.players) || []).filter(function (p) { return p && p.name && !p.borrowed && p.ovr; }); }
  function F(d) { return H.loadJson(H.careerKey(d, 'yfocus'), null) || {}; }
  function mIdx(m) { var y = +String(m).slice(0, 4), mo = +String(m).slice(5, 7); return y * 12 + mo - 1; }
  function lab(sig) { return sig ? sig.split(',').map(H.attrKo).join(' · ') : '집중 없음'; }
  function ovrAt(line, mi) { var best = null; line.forEach(function (z) { if (/^\d{4}-\d{2}$/.test(z[0]) && mIdx(z[0]) <= mi) best = z; }); return best; }
  // every focus change with the growth over the next 3 months
  function events(d) {
    var FF = F(d), out = [];
    ps(d).forEach(function (p) { var k = H.yKey(p), ch = FF[k] || [], line = H.yGrowLine(d, p).filter(function (z) { return /^\d{4}-\d{2}$/.test(z[0]); }); if (line.length < 2) return;
      var lastI = mIdx(line[line.length - 1][0]);
      ch.forEach(function (c, i) { var m0 = mIdx(c[0].slice(0, 7)), a = ovrAt(line, m0), end = Math.min(m0 + 3, i + 1 < ch.length ? mIdx(ch[i + 1][0].slice(0, 7)) : 1e9, lastI), b = ovrAt(line, end);
        var span = b && a ? mIdx(b[0]) - mIdx(a[0]) : 0; out.push({ p: p, k: k, at: c[0], sig: c[1], m0: m0, g: span >= 2 && b && a ? (b[1] - a[1]) * 3 / span : null, span: span }); });
    });
    return out;
  }

  // ═════ 🏋️ 훈련 효과 ═════
  function boxInner(d) {
    var E = events(d).filter(function (e) { return e.g != null; }), by = {};
    E.forEach(function (e) { (e.sig ? e.sig.split(',') : ['']).forEach(function (a) { var o = by[a] = by[a] || { p: {}, n: 0, s: 0 }; o.p[e.k] = 1; o.n++; o.s += e.g; }); });
    var keys = Object.keys(by).sort(function (a, b) { return (a === '') - (b === '') || by[b].s / by[b].n - by[a].s / by[a].n; });
    if (!keys.length) return '<p class="empty">훈련 집중이 바뀐 뒤 두 달이 지나면 효과가 쌓여요. 야고비가 달마다 능력을 기억해요.</p>';
    return '<table class="yg-t"><thead><tr><th>집중</th><th class="r">선수 · 기간</th><th class="r">3개월 성장</th></tr></thead><tbody>' + keys.map(function (a, i) { var o = by[a], av = o.s / o.n, np = Object.keys(o.p).length;
      return '<tr class="' + (o.n < 3 ? 'thin' : '') + '"><td><span class="yg-f" style="background:' + (a ? colOf(a) + '2a;color:' + colOf(a) : 'var(--soft);color:var(--muted)') + '">' + esc(a ? H.attrKo(a) : '집중 없음') + '</span></td><td class="r">' + np + '명 · ' + o.n + '번</td><td class="r ' + (av >= 1.5 && a ? 'up' : '') + '">' + (av >= 0 ? '+' : '') + num(av, 1) + '</td></tr>'; }).join('') + '</tbody></table>'
      + '<p class="yg-note">출전 · 나이도 성장에 섞여 있어서 "경향"으로만 봐요 · 3번 미만은 흐리게</p>';
  }
  function box(d) { css(); return '<div class="card yg yg-box"><h3>🏋️ 훈련 효과<small>집중을 바꾼 뒤 3개월 동안 큰 만큼 · 유소년 › 성장 그래프와 같은 상자</small></h3>' + boxInner(d) + '</div>'; }

  // ═════ 🧭 성장 경로 · 후계자 (the short version of the 후계자 tab) ═════
  var LV = { ready: ['준비됨', '#3fbf7f'], near: ['거의', '#3fbf7f'], soon: ['준비 중', '#f0a142'], far: ['느림', '#f0a142'], none: ['빈자리', '#e5604f'] };
  function path(d) {
    var slots = d.lineup && d.lineup.length ? d.lineup : []; try { if (!slots.length) slots = H.bestXi(d, true); } catch (e) { }
    var sq = {}, st = {}; (d.squad || []).forEach(function (p) { sq[p.name] = p; }); ((d.youth && d.youth.starters) || []).forEach(function (x) { st[x.name] = x; });
    var R = slots.map(function (s) { var code = String(s.pos || '').toUpperCase(), g = H.SLOT_GROUP[code]; if (!g) return null; var p = sq[s.name] || {}, so = st[s.name] ? st[s.name].ovr : p.card || null;
      var c = ps(d).filter(function (y) { return y.group === g && y.name !== s.name; }).map(function (y) { return { y: y, r: H.succReady(y, so) }; }).sort(function (a, b) { return (a.r.gap == null ? 99 : a.r.gap) - (b.r.gap == null ? 99 : b.r.gap); })[0];
      return { code: code, s: s, age: p.age || null, c: c, lv: c ? c.r.level : 'none', urg: (p.age || 25) + (c ? 0 : 6) }; }).filter(Boolean).sort(function (a, b) { return b.urg - a.urg; }).slice(0, 4);
    if (!R.length) return '<p class="empty">선발 라인업이 기록되면 자리마다 후계자를 보여 줘요.</p>';
    return R.map(function (r) { var l = LV[r.lv] || LV.none;
      return '<div class="yg-p"><i>' + esc(r.code) + '</i><span><b>' + esc(H.lastName(r.s.name || '?')) + (r.age ? ' (' + r.age + ')' : '') + ' → ' + (r.c ? esc(H.cleanName(r.c.y.name)) : '후계자 없음') + '</b><small>' + (r.c ? (r.c.r.gap != null ? (r.c.r.gap <= 0 ? '이미 주전 능력' : '능력 차이 ' + r.c.r.gap) : '비교할 능력 없음') + (r.c.r.eta && r.c.r.eta <= 36 ? ' · 이 속도면 ' + r.c.r.eta + '개월' : r.c.r.eta ? ' · 이 속도로는 3년 넘게' : '') : '유스에 같은 자리 선수가 없어요') + '</small></span><em style="background:' + l[1] + '22;color:' + l[1] + '">' + l[0] + '</em></div>'; }).join('')
      + '<p class="yg-note"><button type="button" class="linkbtn" data-ytab="succ">자리별 전체 보기 ›</button></p>';
  }

  // ═════ 📈 the graph ═════
  function graph(d, p) {
    var k = H.yKey(p), line = H.yGrowLine(d, p).filter(function (z, i, a) { return /^\d{4}-\d{2}$/.test(z[0]) && !(a[i + 1] && a[i + 1][0] === z[0]); });
    if (line.length < 2) return { svg: '<p class="empty">달이 두 번 바뀌면 그래프가 그려져요. 지금 능력 ' + p.ovr + (p.first != null ? ' · 처음 본 때 ' + p.first : '') + '</p>', best: null };
    var m0 = mIdx(line[0][0]), m1 = mIdx(line[line.length - 1][0]), span = Math.max(1, m1 - m0);
    // our other youth players at the same age (months back from today's age)
    var nowI = mIdx(String(d.gameDate).slice(0, 7)), age = {}, cnt = {};
    ps(d).forEach(function (q) { if (q === p || !q.age) return; H.yGrowLine(d, q).forEach(function (z) { if (!/^\d{4}-\d{2}$/.test(z[0])) return; var a = Math.round((q.age + 0.5 - (nowI - mIdx(z[0])) / 12) * 4) / 4; age[a] = (age[a] || 0) + z[1]; cnt[a] = (cnt[a] || 0) + 1; }); });
    var cmp = p.age ? line.map(function (z) { var a = Math.round((p.age + 0.5 - (nowI - mIdx(z[0])) / 12) * 4) / 4, v = null; [0, 0.25, -0.25, 0.5, -0.5].some(function (dx) { if (cnt[a + dx]) { v = age[a + dx] / cnt[a + dx]; return true; } return false; }); return v; }) : [];
    var vals = line.map(function (z) { return z[1]; }).concat(cmp.filter(function (v) { return v != null; })), lo = Math.floor(Math.min.apply(null, vals) - 3), hi = Math.ceil(Math.max.apply(null, vals) + 3);
    var W = 760, Ht = 400, L0 = 34, R0 = 46, T0 = 24, B0 = 30, x = function (mi) { return L0 + (mi - m0) / span * (W - L0 - R0); }, y = function (v) { return T0 + (hi - v) / Math.max(1, hi - lo) * (Ht - T0 - B0); }, s = '';
    var step = Math.max(1, Math.ceil((hi - lo) / 5)); for (var v = Math.ceil(lo / step) * step; v <= hi; v += step) s += '<line class="gl" x1="' + L0 + '" x2="' + (W - R0) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text x="' + (L0 - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + v + '</text>';
    // focus bands
    var ch = (F(d)[k] || []).map(function (c) { return { m: Math.max(m0, mIdx(c[0].slice(0, 7))), sig: c[1], at: c[0] }; }).filter(function (c) { return c.m <= m1; }), ev = events(d).filter(function (e) { return e.k === k; }), best = null;
    ch.forEach(function (c, i) { var e = i + 1 < ch.length ? ch[i + 1].m : m1, col = c.sig ? colOf(c.sig.split(',')[0]) : '#8b95a5', x0 = x(c.m), x1 = x(e);
      s += '<rect x="' + x0.toFixed(1) + '" y="' + T0 + '" width="' + Math.max(0, x1 - x0).toFixed(1) + '" height="' + (Ht - T0 - B0) + '" fill="' + col + '" fill-opacity=".08"/>';
      if (i > 0 || c.m > m0) s += '<line x1="' + x0 + '" x2="' + x0 + '" y1="' + T0 + '" y2="' + (Ht - B0) + '" stroke="#e5604f" stroke-dasharray="4 4" stroke-opacity=".7"/><path d="M' + (x0 - 6) + ' ' + (T0 - 10) + 'L' + (x0 + 6) + ' ' + (T0 - 10) + 'L' + x0 + ' ' + (T0 - 1) + 'Z" fill="#e5604f"/>';
      s += '<text class="lb" x="' + (x0 + 5) + '" y="' + (T0 + 14) + '" style="fill:' + col + '">' + esc(lab(c.sig)) + '</text>';
      var g = ev.filter(function (z) { return z.at === c.at; })[0]; if (g && g.g != null) { var a = ovrAt(line, c.m); if (a) { var gx = Math.min(W - R0 - 70, x(c.m) + 8), gy = y(a[1]) + (i % 2 ? -14 : 22); s += '<text class="an" x="' + gx + '" y="' + gy + '">' + g.span + '개월 ' + (g.g >= 0 ? '+' : '') + num(g.g * g.span / 3, 1) + '</text>'; }
        if (c.sig && (!best || g.g > best.g)) best = { sig: c.sig, g: g.g }; }
    });
    var path = line.map(function (z, i) { return (i ? 'L' : 'M') + x(mIdx(z[0])).toFixed(1) + ' ' + y(z[1]).toFixed(1); }).join(' ');
    var cp = cmp.map(function (v, i) { return v == null ? null : [x(mIdx(line[i][0])), y(v)]; }).filter(Boolean);
    if (cp.length >= 2) s += '<path d="' + cp.map(function (q, i) { return (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1); }).join(' ') + '" fill="none" stroke="#8b95a5" stroke-width="2" stroke-dasharray="6 5"/>';
    s += '<path d="' + path + '" fill="none" stroke="#3fbf7f" stroke-width="3" stroke-linejoin="round"/>' + line.map(function (z) { return '<circle cx="' + x(mIdx(z[0])).toFixed(1) + '" cy="' + y(z[1]).toFixed(1) + '" r="3.5" fill="#3fbf7f"/>'; }).join('');
    var lz = line[line.length - 1]; s += '<text x="' + (x(m1) + 6) + '" y="' + (y(lz[1]) + 4) + '" style="fill:var(--uic5_14_1, #3fbf7f);font-weight:850;font-size:13px">' + lz[1] + '</text>';
    var tk = Math.max(1, Math.ceil(span / 12)); for (var mi = m0; mi <= m1; mi += tk) s += '<text x="' + x(mi) + '" y="' + (Ht - 10) + '" text-anchor="middle">' + ((mi % 12) + 1) + '월</text>';
    return { svg: '<svg viewBox="0 0 ' + W + ' ' + Ht + '" role="img" aria-label="성장 그래프">' + s + '</svg>', best: best, cmp: cp.length >= 2, cur: ch.length ? ch[ch.length - 1].sig : null };
  }
  function tab(d) {
    css(); var L = ps(d).sort(function (a, b) { return (b.score || b.ovr || 0) - (a.score || a.ovr || 0); });
    if (!L.length) return '<div class="card"><p class="empty">유소년 선수 정보를 읽으면 성장 그래프가 그려져요.</p></div>';
    var p = L.filter(function (q) { return H.yKey(q) === UI.k; })[0] || L[0]; UI.k = H.yKey(p);
    var G = graph(d, p), nm = H.lastName(p.name);
    var chips = '<div class="yg-chips">' + L.slice(0, 3).map(function (q) { return '<button type="button" data-ygk="' + esc(H.yKey(q)) + '" class="' + (q === p ? 'on' : '') + '">' + esc(H.lastName(q.name)) + '</button>'; }).join('')
      + (L.length > 3 ? '<select data-ygsel="1" aria-label="선수 고르기"><option value="">다른 선수…</option>' + L.slice(3).map(function (q) { return '<option value="' + esc(H.yKey(q)) + '"' + (q === p ? ' selected' : '') + '>' + esc(H.cleanName(q.name)) + ' · ' + q.ovr + '</option>'; }).join('') + '</select>' : '') + '</div>';
    var say = G.best ? esc(nm) + '는 <b>' + esc(lab(G.best.sig)) + '</b> 집중일 때 가장 빨리 컸어요.' + (G.cur != null ? ' 지금 집중은 ' + esc(lab(G.cur)) + '이에요.' : '') : (p.focus || []).length ? '지금 집중은 ' + esc(lab((p.focus || []).slice().sort().join(','))) + '이에요. 집중을 바꾸면 그날을 ▼로 표시해 둘게요.' : '훈련 집중을 정하면 그날부터 효과를 따라가요.';
    var SAY = '<div class="yg-say"><i></i><span>' + say + '</span></div>';
    var left = '<div class="card yg"><h3>📈 ' + esc(H.cleanName(p.name)) + '<small>' + esc([p.pos, p.age ? p.age + '세' : '', p.grade ? '등급 ' + p.grade : '', '능력 (보이는 능력치 평균)'].filter(Boolean).join(' · ')) + '</small></h3>' + chips + G.svg
      + '<div class="yg-leg"><span><i style="background:var(--uic5_14_1, #3fbf7f)"></i>' + esc(nm) + '</span>' + (G.cmp ? '<span><i style="background:var(--uin27, #8b95a5)"></i>우리 다른 유스 (같은 나이 때 평균)</span>' : '') + '<span><b style="color:var(--uic1_13_2, #e5604f)">▼</b> 훈련 집중 바꾼 날 · 칸 색 = 그 집중 · 숫자 = 다음 3개월 성장</span></div>' + SAY + '</div>';
    var right = box(d) + '<div class="card yg"><h3>🧭 성장 경로 · 후계자<small>주전이 나이 들수록 위에</small></h3>' + path(d) + '</div>';
    return '<div class="yg-page yg-wrap"><div class="yg-two"><div>' + left + '</div><div>' + right + '</div></div><p class="yg-note">쓰는 데이터: 유소년 월간 기록 (보이는 능력치) · 야고비가 기억한 훈련 집중 바뀐 날 · 지금 전술. 숨은 능력치 · 잠재력은 안 써요.</p></div>';
  }
  function swap() { var c = document.querySelector('.yg-page'), d = Y.state && Y.state.data; if (!c || !d) return; var t = document.createElement('div'); t.innerHTML = tab(d); c.replaceWith(t.firstChild); }
  document.addEventListener('click', function (e) { var b = e.target.closest ? e.target.closest('[data-ygk]') : null; if (b) { UI.k = b.getAttribute('data-ygk'); swap(); } });
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-ygsel') && t.value) { UI.k = t.value; swap(); } });
  Y.mods.ygrow = { tab: tab, box: box };
})();
