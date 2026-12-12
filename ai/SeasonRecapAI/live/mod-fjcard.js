/* 📺 득점 카드 · MOM 칸 (fj-card-v1, jacob 2026-12-12 15:42–15:57 KST: "이거 볼 필요없이 야고비만써도되게 · 저기있는것들학습해서 우리꺼 추가해서").
   Learned from FMJH's 득점 패널 · MOM 카드 (ideas only: own layout, own words, broadcast cues from Sky / FotMob score bugs), with what only 야고비 knows:
   · goal(d, sh)  → the GOAL pop-up's beat 2 (same window, 2.5 s after GOAL!): photo · 리그 N호골 · 이번 시즌 전체 · 구단 통산 (+ 구단 역대 순위) ·
                    득점 레이스 줄 (who is how many behind, from FM's own league leaders, today's goal added) · 도움 줄 (오늘 · 리그 · 순위 변화) ·
                    이정표 막대 (시즌 / 구단 통산, whichever is closer) · 오늘 xG · '이대로면 N위'. Built once per goal; static (no animation).
   · mom(d, r)    → the match report's top block: FM's player of the match with 야고비 점수 1위 beside it (same or not), why, the season's MOM
                    count (야고비가 본 경기) and 오늘의 3인 (ours ×2 + the best of theirs).
   Loaded only in 'yagobi가 다' mode (goal window, at kick-off) or when a report with a MOM opens. Reads nothing new from FM.
   The goal window is colour-keyed: solid colours only (no alpha, no shadow, no gradient over the key). */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  function H() { return Y.fjH || {}; }
  function esc(s) { var h = H(); return h.esc ? h.esc(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function cn(s) { var h = H(); return h.cleanName ? h.cleanName(s || '') : String(s || '').trim(); }
  function ln(s) { var n = cn(s); return n.split(' ').slice(-1)[0] || n; }
  function fn(s) { var p = cn(s).split(' '); return p.length > 1 ? p.slice(0, -1).join(' ') : ''; }
  var STEPS = [5, 10, 15, 20, 25, 30, 35, 40, 50, 60];
  function nextStep(v, L) { for (var i = 0; i < L.length; i++) if (L[i] > v) return L[i]; return null; }
  function board(d, re) { var B = ((d.stats && d.stats.league) || []).filter(function (b) { return b && re.test(String(b.title || '')) && !/평균|기대|90|당|xG|%/i.test(String(b.title || '')); })[0]; return B && Array.isArray(B.rows) ? B : null; }
  // FM's league leaders (read weekly, never during a match = before kick-off) with today's goals / assists added to our players
  function leaders(d, re, add) {
    var B = board(d, re); if (!B) return null; var R = B.rows.map(function (r) { return { n: cn(r.name), team: cn(r.team || ''), v: +(r.value != null ? r.value : parseFloat(r.text)) || 0, mine: !!r.mine }; }).filter(function (r) { return r.n; });
    Object.keys(add || {}).forEach(function (k) { var r = R.filter(function (x) { return x.n === k; })[0]; if (r) r.v += add[k]; });
    R.sort(function (a, b) { return b.v - a.v; }); R.forEach(function (r) { r.rk = 1 + R.filter(function (x) { return x.v > r.v; }).length; r.tie = R.filter(function (x) { return x.v === r.v; }).length > 1; }); return R;
  }
  var CSS = '.fjc{position:relative;font-family:inherit;color:#eef2f6;background:#111821;border:2px solid #263241;border-radius:10px;overflow:hidden;box-sizing:border-box;letter-spacing:-.01em;font-feature-settings:"tnum"}'
    + '.fjc *{box-sizing:border-box}.fjc .gw-sc{position:relative;inset:auto;transform:none;margin:0;width:100%;border-radius:0}'
    + '.fjc-bd{display:grid;grid-template-columns:112px minmax(0,1fr) 300px;border-top:2px solid #0b1017}'
    + '.fjc-ph{padding:12px 0 12px 12px}.fjc-ph .fjc-fc{width:100px;height:120px;border-radius:9px;background:#1f2b3b;border:2px solid var(--tc,#b8202a);position:relative;overflow:hidden;display:flex;align-items:flex-end;justify-content:center}'
    + '.fjc-fc img,.fjc-fc .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:30px}.fjc-fc .fjc-cr{position:absolute;right:3px;bottom:3px;width:28px;height:28px;border-radius:50%;background:#0b1017;display:flex;align-items:center;justify-content:center;overflow:hidden}.fjc-fc .fjc-cr img{width:22px;height:22px;object-fit:contain}'
    + '.fjc-md{padding:12px 14px 10px;display:flex;flex-direction:column;gap:9px;border-right:2px solid #1c2735;min-width:0}'
    + '.fjc-nm{display:flex;align-items:baseline;gap:9px;min-width:0;white-space:nowrap}.fjc-nm small{font-size:15px;color:#9fb0c2;font-weight:600}.fjc-nm b{font-size:32px;font-weight:900;line-height:1;overflow:hidden;text-overflow:ellipsis}'
    + '.fjc-tg{display:inline-flex;align-items:center;height:23px;padding:0 8px;border-radius:5px;font-size:13px;font-weight:800;background:#f2c14e;color:#1a1300;flex:none}.fjc-tg.b{background:#16263c;color:#9cc8ff}'
    + '.fjc-ti{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:7px}.fjc-t{background:#0b1118;border:1px solid #1f2b39;border-radius:8px;padding:6px 9px 7px;min-width:0}'
    + '.fjc-t span{display:block;font-size:12.5px;color:#8fa0b3;font-weight:700}.fjc-t b{display:block;font-size:29px;font-weight:900;line-height:1.05}.fjc-t b small{font-size:14.5px;font-weight:700;color:#cfd8e2;margin-left:2px}.fjc-t i{display:block;font-style:normal;font-size:12px;color:#8fa0b3;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fjc-t.hl{border-color:#6b4d12;background:#1a1408}.fjc-t.hl b{color:#ffd166}'
    + '.fjc-rc{padding:11px 14px 8px;min-width:0}.fjc-rc h4{margin:0 0 4px;font-size:12.5px;color:#8fa0b3;font-weight:700;display:flex;justify-content:space-between;gap:8px;white-space:nowrap}.fjc-rc h4 b{color:#ffd166}'
    + '.fjc-ld{position:relative;height:116px}.fjc-ld .ax{position:absolute;left:0;right:0;top:56px;height:3px;background:#263241}'
    + '.fjc-ld .gp{position:absolute;top:50px;height:0;border-top:2px dashed #ffd166}.fjc-ld .gl{position:absolute;top:66px;font-size:12.5px;color:#ffd166;font-weight:800;white-space:nowrap;transform:translateX(-50%)}'
    + '.fjc-pn{position:absolute;top:44px;transform:translateX(-50%);text-align:center}.fjc-pn u{text-decoration:none;width:26px;height:26px;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#0b0f14;background:#8796a8;border:2px solid #111821}'
    + '.fjc-pn.me u{background:#ffd166;width:32px;height:32px;margin-top:-3px;font-size:14px}.fjc-pn.mine u{background:var(--tc,#d9505a);color:#fff}'
    + '.fjc-pn span{position:absolute;left:50%;transform:translateX(-50%);font-size:12px;white-space:nowrap;color:#b8c4d2;font-weight:600;line-height:1.2}.fjc-pn.t span{bottom:34px}.fjc-pn.b span{top:34px}.fjc-pn.me span{color:#fff;font-weight:800;font-size:13px}'
    + '.fjc-sq{display:flex;flex-direction:column;gap:6px;margin-top:4px}.fjc-sq div{display:grid;grid-template-columns:minmax(0,1fr) 110px 26px;gap:8px;align-items:center;font-size:13px}.fjc-sq div span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjc-sq div.me span{color:#ffd166;font-weight:800}.fjc-sq i{height:7px;border-radius:4px;background:#2b3a4d;display:block}.fjc-sq div.me i{background:#ffd166}.fjc-sq b{text-align:right}'
    + '.fjc-as{display:flex;align-items:center;gap:10px;padding:8px 14px;background:#141c26;border-top:2px solid #1c2735;font-size:14.5px;white-space:nowrap}.fjc-as .fjc-k{font-size:12.5px;color:#8fa0b3;font-weight:700}.fjc-as b.n{font-size:18px;font-weight:800}.fjc-as .g{background:#173b2a;color:#7ee2a8;border:1px solid #2a6b4a;border-radius:5px;padding:1px 8px;font-size:13px;font-weight:800}.fjc-as .r{margin-left:auto}.fjc-as .r b{font-size:19px}'
    + '.fjc-ft{display:grid;grid-template-columns:1fr 1fr;background:#0d131b;border-top:2px solid #1c2735}.fjc-ft>div{padding:8px 14px;display:flex;align-items:center;gap:9px;font-size:14px;white-space:nowrap;min-width:0;overflow:hidden}.fjc-ft>div+div{border-left:2px solid #1c2735}.fjc-ft .fjc-k{font-size:12.5px;color:#8fa0b3;font-weight:700}'
    + '.fjc-ms{flex:1;height:8px;background:#1c2633;border-radius:4px;position:relative;overflow:hidden;min-width:80px}.fjc-ms i{position:absolute;left:0;top:0;bottom:0;background:#ffd166;border-radius:4px}'
    + '.fjc .up{color:#5fe08f;font-weight:800}.fjc .y{color:#ffd166;font-weight:800}.fjc .rk{color:#ffd166}.fjc .dn{color:#ff8d8d;font-weight:800}';
  function css() { if (document.getElementById('fjc-css')) return; var st = document.createElement('style'); st.id = 'fjc-css'; st.textContent = CSS; document.head.appendChild(st); }

  // ── beat 2 of the GOAL pop-up ──
  function goal(d, sh) {
    var h = H(), I = sh && sh.fjIn; if (!I || !I.who || !d) return null; css();
    var k = cn(I.who), sq = d.squad || [], p = sq.filter(function (q) { return q && cn(q.name) === k; })[0] || {}, cx = sh.cx || {};
    var pre = (h.loadJson && h.loadJson('yagobi.fj.pre', null)) || null; if (pre && cn(pre.club) !== cn(d.club)) pre = null;
    var addG = {}; addG[k] = I.lg ? I.tdy : 0; var LG = leaders(d, /^(골|득점|goals?)$/i, addG), me = LG ? LG.filter(function (r) { return r.n === k; })[0] : null;
    var lgN = me ? me.v : I.lg && cx.cn ? cx.cn : I.lg && cx.n && !cx.cn ? cx.n : null;   // the league count: FM's leaders + today, else the match-record split
    var seaN = cx.n || ((p.goals | 0) + I.tdy), apps = (p.apps | 0) + 1;
    var car = pre && pre.car && pre.car[k], carG = car ? car[1] + (seaN - (p.goals | 0) > 0 ? I.tdy : 0) : null, carRk = car ? car[2] : null;
    if (car && carG != null && pre.car) { var ahead = 0; Object.keys(pre.car).forEach(function (q) { if (q !== k && pre.car[q][1] >= carG) ahead++; }); carRk = ahead + 1; }
    // tiles
    var T = [];
    if (lgN != null) T.push('<div class="fjc-t hl"><span>리그</span><b>' + lgN + '<small>호골</small></b><i>' + (me ? (me.rk === 1 && !me.tie ? '득점 1위' : '득점 ' + (me.tie ? '공동 ' : '') + me.rk + '위') : '이번 시즌 리그') + '</i></div>');
    T.push('<div class="fjc-t' + (lgN == null ? ' hl' : '') + '"><span>이번 시즌 전체</span><b>' + seaN + '<small>골</small></b><i>' + apps + '경기' + (lgN != null && seaN > lgN ? ' · 리그 밖 ' + (seaN - lgN) + '골' : '') + '</i></div>');
    if (carG != null && carG > seaN) T.push('<div class="fjc-t"><span>' + esc(shortClub(d.club)) + ' 통산</span><b>' + carG + '<small>골</small></b><i>' + (carRk ? '구단 역대 ' + carRk + '위' : '야고비 기록 기준') + '</i></div>');
    else if (I.xg != null) T.push('<div class="fjc-t"><span>오늘</span><b>' + (I.tdy > 1 ? I.tdy + '<small>골</small>' : (Math.round(I.xg * 100) / 100).toFixed(2) + '<small>xG</small>') + '</b><i>' + (I.sh != null ? '슈팅 ' + I.sh : '') + (I.r ? ' · 평점 ' + I.r.toFixed(1) : '') + '</i></div>');
    // race column
    var rc = raceHtml(LG, k, d, sq, I);
    var face = h.faceHtml ? h.faceHtml(p.id != null ? p.id : cx.pid, I.who, 'fjc-img') : '';
    var crest = h.mcLogo ? '<span class="fjc-cr">' + h.mcLogo(sh.logo, sh.team) + '</span>' : '';
    var tags = (sh.mean ? '<span class="fjc-tg">' + esc(sh.mean) + '</span>' : '') + (I.tdy >= 2 ? '<span class="fjc-tg b">' + (I.tdy === 2 ? '멀티골' : I.tdy === 3 ? '해트트릭' : '오늘 ' + I.tdy + '골') + '</span>' : '');
    var nm = '<div class="fjc-nm"><span class="fjc-tg" style="background:#0b1017;color:#ffd166;border:1px solid #6b4d12">' + esc(sh.min || '') + '</span>' + (fn(I.who) ? '<small>' + esc(fn(I.who)) + '</small>' : '') + '<b>' + esc(ln(I.who).toUpperCase()) + '</b>' + tags + '</div>';
    var body = '<div class="fjc-bd"><div class="fjc-ph"><div class="fjc-fc">' + face + crest + '</div></div><div class="fjc-md">' + nm + '<div class="fjc-ti" style="--n:' + T.length + '">' + T.join('') + '</div></div><div class="fjc-rc">' + rc + '</div></div>';
    // assist row
    var asr = '';
    if (I.ast) { var ka = cn(I.ast), pa = sq.filter(function (q) { return q && cn(q.name) === ka; })[0] || {}, addA = {}; addA[ka] = I.lg ? I.tdyA : 0;
      var LA = leaders(d, /^(도움|어시스트|assists?)$/i, addA), ma = LA ? LA.filter(function (r) { return r.n === ka; })[0] : null, before = null;
      if (ma && LA) { var bv = ma.v - (I.lg ? I.tdyA : 0); before = 1 + LA.filter(function (r) { return r.n !== ka && r.v > bv; }).length; }
      var sA = (pa.assists | 0) + I.tdyA, line = ma ? '리그 <b>' + ma.v + '</b> 도움 · ' + (ma.rk === 1 && !ma.tie ? (before > 1 || (before === 1 && LA.filter(function (r) { return r.n !== ka && r.v === ma.v - I.tdyA; }).length) ? '<span class="up">단독 1위로</span>' : '<span class="y">도움 1위</span>') : '도움 ' + (ma.tie ? '공동 ' : '') + ma.rk + '위' + (before && before > ma.rk ? ' <span class="up">▲' + (before - ma.rk) + '</span>' : '')) : '시즌 <b>' + sA + '</b> 도움';
      asr = '<div class="fjc-as"><span class="fjc-k">도움</span><b class="n">' + esc(cn(I.ast)) + '</b>' + (I.tdyA ? '<span class="g">오늘 ' + I.tdyA + '도움</span>' : '') + '<span class="r">' + line + '</span></div>'; }
    // milestone + today
    var ms = milestone(seaN, carG), tdy = [];
    if (I.xg != null && T.length && T[T.length - 1].indexOf('통산') >= 0) tdy.push('오늘 xG <b>' + (Math.round(I.xg * 100) / 100).toFixed(2) + '</b>' + (I.sh != null ? ' · 슈팅 ' + I.sh : ''));
    if (sh.race) tdy.push(sh.race);
    var ft = (ms || tdy.length) ? '<div class="fjc-ft" style="' + (ms && tdy.length ? '' : 'grid-template-columns:1fr') + '">' + (ms ? '<div><span class="fjc-k">이정표</span><span>' + ms.t + ' <b class="y">' + ms.left + '</b></span><div class="fjc-ms"><i style="width:' + ms.p + '%"></i></div></div>' : '') + (tdy.length ? '<div><span class="fjc-k">이 골</span><span>' + tdy.join(' · ') + '</span></div>' : '') + '</div>' : '';
    var sc = scoreBug(sh, h);
    var hgt = 44 + 148 + (asr ? 42 : 0) + (ft ? 38 : 0) + 4;
    return { html: '<div class="gw fjc gw-' + (h.skin ? h.skin() : 'glass') + '" style="--tc:' + (sh.col || '#b8202a') + ';width:900px;height:' + hgt + 'px">' + sc + body + asr + ft + '</div>', w: 900, h: hgt };
  }
  function shortClub(c) { c = cn(c); var w = c.split(' '); return w[0].length >= 2 ? w[0] : c; }
  function scoreBug(o, h) {   // the GOAL pop-up's own score bug markup (gw-plate-v1), so the card keeps the same top line
    var cm = o.cx && o.cx.cm, sa = o.side === 'a';
    return '<div class="gw-sc' + (cm ? ' gw-hcm' : '') + '">' + (cm ? '<em class="gw-scc">' + esc(cm) + '</em>' : '') + '<span' + (sa ? '' : ' class="on"') + '>' + esc(o.home) + '</span><u class="gw-sn"><b' + (sa ? '' : ' class="on"') + '>' + esc(o.hs) + '</b><i></i><b' + (sa ? ' class="on"' : '') + '>' + esc(o.as) + '</b></u><span' + (sa ? ' class="on"' : '') + '>' + esc(o.away) + '</span></div>';
  }
  function milestone(sea, car) {
    var a = null, b = null, ns = nextStep(sea, STEPS); if (ns && ns - sea <= 5) a = { t: '시즌 ' + ns + '골까지', left: ns - sea, p: Math.round(sea / ns * 100) };
    if (car != null && car > sea) { var nc = (Math.floor(car / 25) + 1) * 25; if (nc - car <= 10) b = { t: '구단 통산 ' + nc + '골까지', left: nc - car, p: Math.round(car / nc * 100) }; }
    return a && b ? (b.left < a.left ? b : a) : a || b;
  }
  // 득점 레이스 줄: one line from the 4th-best value to the top, the scorer lit, our other players in the club colour, the gap dashed
  function raceHtml(LG, k, d, sq, I) {
    if (LG && LG.length >= 3) {
      var me = LG.filter(function (r) { return r.n === k; })[0], top = LG[0];
      var shown = []; LG.forEach(function (r) { if (shown.length < 4 && shown.map(function (s) { return s.v; }).indexOf(r.v) < 0) shown.push({ v: r.v, L: LG.filter(function (x) { return x.v === r.v; }) }); });
      if (me && shown.map(function (s) { return s.v; }).indexOf(me.v) < 0) { shown[shown.length - 1] = { v: me.v, L: LG.filter(function (x) { return x.v === me.v; }) }; }
      var lo = Math.min.apply(null, shown.map(function (s) { return s.v; })), hi = Math.max.apply(null, shown.map(function (s) { return s.v; })), span = Math.max(1, hi - lo), X = function (v) { return 6 + (v - lo) / span * 86; };
      var head = me ? (me.rk === 1 && !me.tie ? (LG[1] ? '2위와 ' + (me.v - LG.filter(function (r) { return r.n !== k; })[0].v) + '골 차' : '득점 1위') : '1위와 ' + (top.v - me.v) + '골 차') : '';
      var pins = shown.map(function (s, i) { var isMe = s.L.some(function (r) { return r.n === k; }), mine = !isMe && s.L.some(function (r) { return r.mine; }), names = s.L.map(function (r) { return r.n === k ? ln(r.n) : ln(r.n) + (r.mine ? '(우리)' : ''); });
        var lab = names.length > 2 ? esc(names[0]) + ' 외 ' + (names.length - 1) : esc(names.join(' · '));
        return '<div class="fjc-pn ' + (isMe ? 'me t' : (i % 2 ? 'b' : 't')) + (mine ? ' mine' : '') + '" style="left:' + X(s.v).toFixed(1) + '%"><u>' + s.v + '</u><span>' + lab + '</span></div>'; }).join('');
      var gap = '';
      if (me) { var rv = me.rk === 1 && !me.tie ? LG.filter(function (r) { return r.n !== k; })[0] : top; if (rv && rv.v !== me.v) { var a = X(Math.min(rv.v, me.v)), b = X(Math.max(rv.v, me.v)); gap = '<div class="gp" style="left:' + a.toFixed(1) + '%;width:' + (b - a).toFixed(1) + '%"></div><div class="gl" style="left:' + ((a + b) / 2).toFixed(1) + '%">' + (me.v > rv.v ? '+' : '−') + Math.abs(me.v - rv.v) + '골</div>'; } }
      return '<h4><span>' + esc(H().gwCompNm ? (H().gwCompNm(d.division) || '리그') : '리그') + ' 득점 레이스</span>' + (head ? '<b>' + head + '</b>' : '') + '</h4><div class="fjc-ld"><div class="ax"></div>' + gap + pins + '</div>';
    }
    // no league leaders (first week, cup-only data): the squad's own top scorers, the scorer lit
    var S = sq.filter(function (p) { return p && p.goals > 0 || cn(p.name) === k; }).map(function (p) { return { n: cn(p.name), v: (p.goals | 0) + (cn(p.name) === k ? I.tdy : 0) }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    if (!S.length) return ''; var mx = Math.max(1, S[0].v);
    return '<h4><span>팀 안 득점 순위</span><b>이번 시즌 전체</b></h4><div class="fjc-sq">' + S.map(function (r) { return '<div class="' + (r.n === k ? 'me' : '') + '"><span>' + esc(ln(r.n)) + '</span><i style="width:' + Math.round(14 + r.v / mx * 96) + 'px"></i><b>' + r.v + '</b></div>'; }).join('') + '</div>';
  }

  // ── MOM block on top of the match report ──
  var MCSS = '.fjm{display:grid;grid-template-columns:118px minmax(0,1fr) 250px;gap:0;padding:0;overflow:hidden}.fjm-ph{padding:14px 0 14px 14px}.fjm-ph .fjm-fc{width:104px;height:124px;border-radius:9px;overflow:hidden;background:var(--soft);border:2px solid #f2c14e;position:relative}.fjm-fc img,.fjm-fc .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:28px}'
    + '.fjm-mc{padding:14px 16px;display:flex;flex-direction:column;gap:8px;min-width:0}.fjm-tt{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.fjm-tt b{font-size:12.5px;font-weight:800;padding:2px 8px;border-radius:5px;background:#f2c14e;color:#1a1300}.fjm-tt span{font-size:12.5px;font-weight:700;padding:2px 8px;border-radius:5px;background:var(--soft);color:var(--muted)}.fjm-tt span.ok{color:var(--ok)}'
    + '.fjm-nm{font-size:30px;font-weight:900;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-ln{font-size:13.5px;color:var(--muted)}'
    + '.fjm-sg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.fjm-sg div{background:var(--soft);border-radius:7px;padding:5px 4px;text-align:center}.fjm-sg b{display:block;font-size:18px;font-weight:900}.fjm-sg span{font-size:11.5px;color:var(--muted)}.fjm-sg b.r{color:var(--ok)}'
    + '.fjm-why{font-size:13.5px;line-height:1.45}.fjm-why b{color:var(--accent,#d4a72c)}'
    + '.fjm-sd{border-left:1px solid var(--line);padding:14px 16px;display:flex;flex-direction:column;gap:7px;background:var(--soft2,transparent)}.fjm-sd h5{margin:0;font-size:12.5px;color:var(--muted);font-weight:700}.fjm-cnt{display:flex;align-items:baseline;gap:6px}.fjm-cnt b{font-size:30px;font-weight:900;color:var(--accent,#d4a72c);line-height:1}.fjm-cnt span{font-size:13px}'
    + '.fjm-mr{display:grid;grid-template-columns:minmax(0,1fr) auto;font-size:13px;padding:2px 0;border-bottom:1px solid var(--line)}.fjm-mr span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-mr.me{font-weight:800;color:var(--accent,#d4a72c)}'
    + '.fjm-3{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line)}.fjm-3>div{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:9px;align-items:center;padding:9px 14px;border-right:1px solid var(--line);min-width:0}.fjm-3>div:last-child{border-right:0}'
    + '.fjm-3 .fjm-sf{width:40px;height:46px;border-radius:7px;overflow:hidden;background:var(--soft)}.fjm-3 .fjm-sf img,.fjm-3 .fjm-sf .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:14px}.fjm-3 b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-3 small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-3 em{font-style:normal;font-size:18px;font-weight:900;color:var(--ok)}.fjm-3 em.t{color:var(--muted)}'
    + '@media (max-width:1100px){.fjm{grid-template-columns:96px minmax(0,1fr)}.fjm-sd{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}.fjm-ph .fjm-fc{width:84px;height:100px}.fjm-sg{grid-template-columns:repeat(3,minmax(0,1fr))}.fjm-3{grid-template-columns:1fr}.fjm-3>div{border-right:0;border-bottom:1px solid var(--line)}}';
  function mcss() { if (document.getElementById('fjm-css')) return; var st = document.createElement('style'); st.id = 'fjm-css'; st.textContent = MCSS; document.head.appendChild(st); }
  function r1(v) { return v == null || isNaN(+v) ? null : (Math.round(+v * 10) / 10).toFixed(1); }
  function mom(d, r) {
    var h = H(); if (!d || !r || !r.potm) return ''; mcss();
    var mh = r.mineHome != null ? r.mineHome : cn(r.home) === cn(d.club), ours = ((mh ? r.hMen : r.aMen) || []).filter(function (p) { return p && p.name; }), theirs = ((mh ? r.aMen : r.hMen) || []).filter(function (p) { return p && p.name; });
    var pk = cn(r.potm), pm = ours.filter(function (p) { return cn(p.name) === pk; })[0], mineM = !!pm; pm = pm || theirs.filter(function (p) { return cn(p.name) === pk; })[0] || { name: r.potm, rating: r.potmRating };
    var us = +(mh ? r.hs : r['as']) || 0, sq = (d.squad || []).filter(function (p) { return p && cn(p.name) === pk; })[0];
    var T = []; try { T = h.mrTable ? h.mrTable(d, r) || [] : []; } catch (e) { T = []; }
    var yTop = T[0] && T[0].m ? cn(T[0].m.name) : null, same = yTop && yTop === pk;
    var rt = pm.rating != null ? +pm.rating : r.potmRating != null ? +r.potmRating : null;
    var g = pm.goals | 0, a = pm.assists | 0, xga = (+pm.xg || 0) + (+pm.xa || 0), kp = pm.keyPasses, pc = pm.passes > 0 && pm.passesOk != null ? Math.round(pm.passesOk / pm.passes * 100) : null;
    var why = [];
    if (mineM && us > 0 && g + a > 0) why.push(g + a >= us ? '<b>우리 골 ' + (us === 1 ? '전부' : us + '개 모두') + '에 관여</b>' : '우리 ' + us + '골 중 <b>' + (g + a) + '골에 관여</b>');
    if (mineM && sq && sq.rating > 0 && rt) { var df = rt - sq.rating; if (df >= 0.3) why.push('시즌 평균 ' + r1(sq.rating) + '보다 <b>+' + r1(df) + '</b>'); }
    if (pm.saves >= 4) why.push('선방 <b>' + pm.saves + '</b>');
    if (!mineM) why.push('상대 선수가 받았어요');
    if (yTop && !same && T[0].m) why.push('야고비 점수 1위는 <b>' + esc(ln(T[0].m.name)) + '</b>' + (T[0].why && T[0].why.length ? ' (' + esc(T[0].why.slice(0, 2).join(' · ')) + ')' : ''));
    var cell = function (v, k, c) { return v == null ? '' : '<div><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b><span>' + k + '</span></div>'; };
    var cells = [cell(r1(rt), '평점', 'r'), cell(g, '골'), cell(a, '도움'), cell(xga > 0 ? xga.toFixed(2) : null, 'xG+xA'), pm.saves > 0 ? cell(pm.saves, '선방') : cell(kp, '키패스'), cell(pc != null ? pc + '%' : null, '패스')].filter(Boolean);
    while (cells.length < 6) cells.push('<div><b>–</b><span>&nbsp;</span></div>');
    // season count from 야고비's own match log (this club, this season)
    var cnt = {}, seasonStart = null; try { var L = h.mcStore ? (h.mcStore(d).list || []) : []; var dt = String(r.date || '').slice(0, 10), yr = +dt.slice(0, 4), mo = +dt.slice(5, 7); seasonStart = (mo >= 7 ? yr : yr - 1) + '-07-01';
      L.forEach(function (x) { if (!x || !x.potm || String(x.date || '') < seasonStart) return; var xm = x.mineHome != null ? x.mineHome : cn(x.home) === cn(d.club); if (!((xm ? x.hMen : x.aMen) || []).some(function (p) { return p && cn(p.name) === cn(x.potm); })) return; cnt[cn(x.potm)] = (cnt[cn(x.potm)] || 0) + 1; });
      if (mineM && !L.some(function (x) { return x && x.id === r.id; })) cnt[pk] = (cnt[pk] || 0) + 1; } catch (e) { }
    var rk = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; }), my = cnt[pk] || 0, pos = rk.indexOf(pk) + 1;
    var side = mineM && my ? '<div class="fjm-sd"><h5>이번 시즌 MOM 횟수 · 야고비가 본 경기</h5><div class="fjm-cnt"><b>' + my + '</b><span>번째' + (pos === 1 ? ' · 팀 1위' : pos ? ' · 팀 ' + pos + '위' : '') + '</span></div>' + rk.slice(0, 3).map(function (n) { return '<div class="fjm-mr' + (n === pk ? ' me' : '') + '"><span>' + esc(ln(n)) + '</span><span>' + cnt[n] + '</span></div>'; }).join('') + '</div>'
      : '<div class="fjm-sd"><h5>오늘 야고비 점수 TOP 3</h5>' + T.slice(0, 3).map(function (e, i) { return '<div class="fjm-mr' + (i === 0 ? ' me' : '') + '"><span>' + esc(ln(e.m.name)) + '</span><span>' + (r1(e.m.rating) || '') + '</span></div>'; }).join('') + '</div>';
    var face = function (p, cls, opp) { var q = (d.squad || []).filter(function (s) { return s && cn(s.name) === cn(p.name); })[0]; return h.faceHtml ? h.faceHtml(q ? q.id : (p.id != null ? p.id : null), p.name, cls, opp ? null : undefined) : ''; };
    // 오늘의 3인: our best two besides the MOM (by rating), and the best of theirs (when the MOM is not already theirs)
    var oth = ours.filter(function (p) { return cn(p.name) !== pk && p.rating > 0; }).sort(function (x, y) { return y.rating - x.rating; }).slice(0, mineM ? 2 : 3);
    var opp = mineM ? theirs.filter(function (p) { return p.rating > 0; }).sort(function (x, y) { return y.rating - x.rating; })[0] : null;
    var line = function (p, isOpp) { var b = []; if (p.goals > 0) b.push(p.goals + '골'); if (p.assists > 0) b.push(p.assists + '도움'); if (p.saves > 0) b.push('선방 ' + p.saves); if (!b.length && p.keyPasses > 0) b.push('키패스 ' + p.keyPasses); if (!b.length && p.tackles > 0) b.push('태클 ' + p.tackles); return (isOpp ? '상대 최고' + (b.length ? ' · ' : '') : '') + b.join(' · '); };
    var three = oth.concat(opp ? [opp] : []).slice(0, 3);
    var tr = three.length ? '<div class="fjm-3">' + three.map(function (p) { var o2 = p === opp; return '<div><div class="fjm-sf">' + face(p, 'fjm-img', o2) + '</div><div style="min-width:0"><b>' + esc(cn(p.name)) + '</b><small>' + esc(line(p, o2) || (h.posName ? h.posName(p.pos) || '' : '')) + '</small></div><em' + (o2 ? ' class="t"' : '') + '>' + (r1(p.rating) || '') + '</em></div>'; }).join('') + '</div>' : '';
    var ttl = '<div class="fjm-tt"><b>MOM 오늘의 선수</b>' + (yTop ? (same ? '<span class="ok">FM 선정 = 야고비 점수 1위</span>' : '<span>FM 선정 · 야고비 1위는 ' + esc(ln(T[0].m.name)) + '</span>') : '') + '</div>';
    var pos2 = sq && h.posName ? h.posName(sq.pos) || '' : '', mins = pm.min != null ? pm.min + '분' : '';
    return '<div class="card gmd-c fjm">' + '<div class="fjm-ph"><div class="fjm-fc">' + face(pm, 'fjm-img', !mineM) + '</div></div>'
      + '<div class="fjm-mc">' + ttl + '<div class="fjm-nm">' + esc(cn(pm.name)) + '</div><div class="fjm-ln">' + esc([mineM ? pos2 : '상대', mins].filter(Boolean).join(' · ')) + '</div><div class="fjm-sg">' + cells.join('') + '</div>' + (why.length ? '<div class="fjm-why">왜 이 선수? ' + why.join(' · ') + '</div>' : '') + '</div>'
      + side + tr + '</div>';
  }
  Y.mods = Y.mods || {}; Y.mods.fjcard = { goal: goal, mom: mom, _leaders: leaders, _milestone: milestone };
})();
