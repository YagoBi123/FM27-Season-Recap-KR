/* 📺 득점 카드 · MOM 칸 (fj-card-v1, jacob 2026-12-12 15:42–15:57 KST: "이거 볼 필요없이 야고비만써도되게 · 저기있는것들학습해서 우리꺼 추가해서").
   Learned from 방송 플러그인's 득점 패널 · MOM 카드 (ideas only: own layout, own words, broadcast cues from Sky / FotMob score bugs), with what only 야고비 knows:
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
  function cn(s) { var h = Y.fjH || Y; return h.cleanName ? h.cleanName(s || '') : String(s || '').trim(); }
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
  var CSS = '.fjr-wrap{display:flex;gap:8px;align-items:flex-start}.fjr{width:250px;flex:none;display:flex;flex-direction:column;justify-content:space-around;background:#161616;border:1px solid #2e2e2e;border-top:3px solid #f2b134;border-radius:3px;padding:6px 12px;box-sizing:border-box;color:#ededed;font-feature-settings:"tnum"}'
    + '.fjr-s+.fjr-s{border-top:1px solid #2e2e2e;padding-top:6px}.fjr-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:4px;font-size:14px}.fjr-h small{color:#8a8a8a;font-size:12px}'
    + '.fjr-r{display:flex;align-items:center;gap:8px;height:24px;font-size:14px;font-weight:800;white-space:nowrap}.fjr-r i{font-style:normal;width:20px;color:#8a8a8a}.fjr-r u{text-decoration:none;flex:1;overflow:hidden;text-overflow:ellipsis}.fjr-r em{font-style:normal;font-size:12px;color:#8a8a8a;font-weight:700;max-width:70px;overflow:hidden;text-overflow:ellipsis}.fjr-r em.up{color:#3fd17a;font-weight:900}.fjr-r b{width:24px;text-align:right}'
    + '.fjr-r.me{background:rgba(242,177,52,.12);margin:0 -12px;padding:0 12px}.fjr-r.me u,.fjr-r.me b{color:#f2b134}.fjr-r.as{background:rgba(140,196,255,.12);margin:0 -12px;padding:0 12px}.fjr-r.as u,.fjr-r.as b{color:#8cc4ff}'
    + '.fjc{position:relative;font-family:inherit;color:#ededed;background:#161616;border:1px solid #2e2e2e;border-radius:3px;overflow:hidden;box-sizing:border-box;letter-spacing:-.01em;font-feature-settings:"tnum"}'
    + '.fjc *{box-sizing:border-box}'
    + '.fjc-sb{display:grid;grid-template-columns:230px minmax(0,1fr) auto minmax(0,1fr) 230px;align-items:center;height:44px;background:#121212;font-size:17px;font-weight:800;white-space:nowrap}'
    + '.fjc-sb em{font-style:normal;height:100%;display:flex;align-items:center;gap:7px;padding:0 12px;background:#1d1d1d;border-left:6px solid var(--tc,#b8202a);font-size:13px;color:#d6d6d6;overflow:hidden;text-overflow:ellipsis}'
    + '.fjc-sb span{overflow:hidden;text-overflow:ellipsis;color:#8a8a8a;padding:0 12px}.fjc-sb span.h{text-align:right}.fjc-sb span.on{color:#fff}'
    + '.fjc-sb u{text-decoration:none;display:flex;align-items:center;gap:8px;background:#1f1f1f;height:36px;padding:0 14px;border-radius:6px;font-size:24px;font-weight:900;font-variant-numeric:tabular-nums}.fjc-sb u b.on{color:#ff6b6b}.fjc-sb u i{width:9px;height:3px;background:#8a8a8a}'
    + '.fjc-x{position:absolute;top:8px;right:8px;width:28px;height:28px;border:0;border-radius:3px;background:#242424;color:#d6d6d6;font:900 15px/28px inherit;text-align:center;cursor:pointer;padding:0;z-index:3}.fjc-x:hover{background:#b8202a;color:#fff}'
    + '.fjc-bt{position:absolute;top:8px;right:8px;display:flex;gap:18px;z-index:3}.fjc-bt .fjc-x{position:static}.fjc-op svg{vertical-align:-2px}.fjc-op{height:28px;border:0;border-radius:6px;padding:0 9px;background:#242424;color:#d6d6d6;font:800 12.5px/28px inherit;cursor:pointer;white-space:nowrap}.fjc-op:hover{background:#3a3a3a;color:#fff}'
    + '.fjc-sb .mn{margin-left:auto;background:#f2b134;color:#1a1300;border-radius:3px;padding:1px 7px;font-size:13px;flex:none}'
    + '.fjc-bd,.fjc-as{background:#161616}'
    + '.fjc-bd{display:grid;grid-template-columns:112px minmax(0,1fr) 300px;border-top:2px solid #121212}'
    + '.fjc-ph{padding:12px 0 12px 12px}.fjc-ph .fjc-fc{width:100px;height:120px;border-radius:9px;background:#222222;border:2px solid var(--tc,#b8202a);position:relative;overflow:hidden;display:flex;align-items:flex-end;justify-content:center}'
    + '.fjc-fc img,.fjc-fc .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:30px}.fjc-fc .fjc-cr{position:absolute;right:3px;bottom:3px;width:28px;height:28px;border-radius:50%;background:#121212;display:flex;align-items:center;justify-content:center;overflow:hidden}.fjc-fc .fjc-cr img{width:22px;height:22px;object-fit:contain}'
    + '.fjc-md{padding:12px 14px 10px;display:flex;flex-direction:column;gap:9px;border-right:2px solid #1f1f1f;min-width:0}'
    + '.fjc-nm{display:flex;align-items:baseline;gap:9px;min-width:0;white-space:nowrap}.fjc-nm small{font-size:15px;color:#b4b4b4;font-weight:600}.fjc-nm b{font-size:32px;font-weight:900;line-height:1;overflow:hidden;text-overflow:ellipsis}'
    + '.fjc-tg{display:inline-flex;align-items:center;height:23px;padding:0 8px;border-radius:5px;font-size:13px;font-weight:800;background:#f2b134;color:#1a1300;flex:none}.fjc-tg.b{background:#1c1c1c;color:#9cc8ff}'
    + '.fjc-ti{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:7px}.fjc-t{background:#121212;border:1px solid #222222;border-radius:8px;padding:6px 9px 7px;min-width:0}'
    + '.fjc-t span{display:block;font-size:12.5px;color:#8a8a8a;font-weight:700}.fjc-t b{display:block;font-size:29px;font-weight:900;line-height:1.05}.fjc-t b small{font-size:14.5px;font-weight:700;color:#d6d6d6;margin-left:2px}.fjc-t i{display:block;font-style:normal;font-size:12px;color:#8a8a8a;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fjc-t.hl{border-color:#6b4d12;background:#1a1408}.fjc-t.hl b{color:#f2b134}'
    + '.fjc-rc{padding:9px 14px 6px;min-width:0}.fjc-rc h4{margin:0 0 4px;font-size:12.5px;color:#8a8a8a;font-weight:700;display:flex;justify-content:space-between;gap:8px;white-space:nowrap}.fjc-rc h4 b{color:#f2b134}'
    + '.fjc-ld{position:relative;height:116px}.fjc-ld .ax{position:absolute;left:0;right:0;top:56px;height:3px;background:#2e2e2e}'
    + '.fjc-ld .gp{position:absolute;top:50px;height:0;border-top:2px dashed #f2b134}.fjc-ld .gl{position:absolute;top:66px;font-size:12.5px;color:#f2b134;font-weight:800;white-space:nowrap;transform:translateX(-50%)}'
    + '.fjc-pn{position:absolute;top:44px;transform:translateX(-50%);text-align:center}.fjc-pn u{text-decoration:none;width:26px;height:26px;border-radius:50%;margin:0 auto;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;color:#121212;background:#8a8a8a;border:2px solid #161616}'
    + '.fjc-pn.me u{background:#f2b134;width:32px;height:32px;margin-top:-3px;font-size:14px}.fjc-pn.mine u{background:var(--tc,#d9505a);color:#fff}'
    + '.fjc-pn span{position:absolute;left:50%;transform:translateX(-50%);font-size:12px;white-space:nowrap;color:#c4c4c4;font-weight:600;line-height:1.2}.fjc-pn.t span{bottom:34px}.fjc-pn.b span{top:34px}.fjc-pn.me span{color:#fff;font-weight:800;font-size:13px}'
    + '.fjc-sq{display:flex;flex-direction:column;gap:6px;margin-top:4px}.fjc-sq div{display:grid;grid-template-columns:minmax(0,1fr) 110px 26px;gap:8px;align-items:center;font-size:13px}.fjc-sq div span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjc-sq div.me span{color:#f2b134;font-weight:800}.fjc-sq i{height:7px;border-radius:4px;background:#333333;display:block}.fjc-sq div.me i{background:#f2b134}.fjc-sq b{text-align:right}'
    + '.fjc-as{display:flex;align-items:center;gap:10px;padding:8px 14px;background:#181818;border-top:2px solid #1f1f1f;font-size:14.5px;white-space:nowrap}.fjc-as .fjc-k{font-size:12.5px;color:#8a8a8a;font-weight:700}.fjc-as b.n{font-size:18px;font-weight:800}.fjc-as .g{background:#2e2e2e;color:#7ee2a8;border:1px solid #2a6b4a;border-radius:5px;padding:1px 8px;font-size:13px;font-weight:800}.fjc-as .r{margin-left:auto}.fjc-as .r b{font-size:19px}'
    + '.fjc-ft{display:grid;grid-template-columns:1fr 1fr;background:#121212;border-top:2px solid #1f1f1f}.fjc-ft>div{padding:8px 14px;display:flex;align-items:center;gap:9px;font-size:14px;white-space:nowrap;min-width:0;overflow:hidden}.fjc-ft>div+div{border-left:2px solid #1f1f1f}.fjc-ft .fjc-k{font-size:12.5px;color:#8a8a8a;font-weight:700}'
    + '.fjc-ms{flex:1;height:8px;background:#1f1f1f;border-radius:4px;position:relative;overflow:hidden;min-width:80px}.fjc-ms i{position:absolute;left:0;top:0;bottom:0;background:#f2b134;border-radius:4px}'
    + '.fjc-bd{height:160px}.fjc-t5{display:flex;flex-direction:column;gap:2px}.fjc-t5 div{display:grid;grid-template-columns:24px 118px minmax(0,1fr) 26px;gap:6px;align-items:center;font-size:13px;height:20px}'
    + '.fjc-t5 em{font-style:normal;color:#8a8a8a;font-weight:800;font-size:12px}.fjc-t5 span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:700}.fjc-t5 span small{font-size:11px;color:#7a7a7a;margin-left:5px;font-weight:600}'
    + '.fjc-t5 i{display:block;height:8px;border-radius:4px;background:#3a3a3a}.fjc-t5 b{text-align:right;font-weight:900}.fjc-t5 .mine i{background:var(--tc,#d9505a)}.fjc-t5 .me span,.fjc-t5 .me b,.fjc-t5 .me em{color:#f2b134}.fjc-t5 .me i{background:#f2b134}'
    + '.fjc-ft>div.fjc-hit{background:#2a1d00;font-size:15px}'
    + '.fjc-tg.pk{background:#2a1d00;color:#f2b134;border:1px solid #f2b134}'
    + '.fjc-gx{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));background:#121212;border-top:2px solid #1f1f1f;height:110px}.fjc-gx>div{padding:6px 14px 8px;min-width:0;overflow:hidden}.fjc-gx>div+div{border-left:2px solid #1f1f1f}'
    + '.fjc-gx h5{margin:0;font-size:12.5px;color:#b4b4b4;font-weight:800;white-space:nowrap}.fjc-gx svg{display:block;width:100%;height:60px;margin-top:1px}.fjc-gx h5{display:flex;align-items:center;gap:6px}.fjc-gx h5 small{font-weight:600;color:#7a7a7a}.fjc-gx .lg{margin-left:auto;font-size:11px;font-weight:700;color:#8a8a8a;display:flex;align-items:center;gap:4px}.fjc-gx .lg i{width:9px;height:9px;border-radius:2px;display:inline-block;margin-left:4px}.fjc-gx p{margin:1px 0 0;font-size:12px;color:#b4b4b4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjc-gx p b{color:#ededed}.fjc-gx p .y{color:#f2b134}'
    /* fj-big-v1 (jacob 12-12 18:18 KST picked ② 큰 사진): the photo column is wider and filled with the club colour + the season's goal count
       behind; the face itself grows only to 104 px (Fable: 64 px photos) (FM's photos are small, bigger would blur), the shirt-back fallback the same */
    + '.fjc-bd{grid-template-columns:150px minmax(0,1fr) 300px}.fjc-ph{padding:0!important;position:relative;overflow:hidden;background:linear-gradient(165deg,var(--tc,#9b1c31) 0%,#2c0e15 64%,#130a0d 100%)}'
    + '.fjc-ph .wm{position:absolute;left:-6px;top:-30px;font-size:96px;font-weight:900;line-height:1;color:#fff;opacity:.1;letter-spacing:-.04em;pointer-events:none}'
    + '.fjc-ph .fjc-fc{position:absolute!important;left:0;right:0;bottom:0;width:auto!important;height:160px!important;border:0!important;border-radius:0!important;background:transparent!important;display:flex;align-items:flex-end;justify-content:center}'
    + '.fjc-ph .fjc-fc img.fjc-img,.fjc-ph .fjc-fc .initials{width:104px!important;height:104px!important;max-width:104px;object-fit:contain;object-position:50% 100%;background:transparent}'
    + '.fjc-ph .fjc-fc img.fjc-img{margin-bottom:14px;border-radius:9px;border:2px solid rgba(255,255,255,.18);object-fit:cover}.fjc-ph .fjc-fc .fc{background-color:transparent}.fjc-ph .fjc-fc .fjc-cr{right:8px!important;bottom:8px!important}'
    + '.fjc-ph .wm{display:none!important}.fjc-ph .fjc-fc{top:0!important;height:auto!important}.fjc-ph .fjc-fc img.fjc-img,.fjc-ph .fjc-fc .initials{width:100%!important;height:100%!important;max-width:none!important;margin:0!important;border:0!important;border-radius:0!important;object-fit:cover!important;object-position:50% 15%!important}.fjc-ph .fjc-fc .initials{display:flex!important;align-items:center;justify-content:center;font-size:54px!important;font-weight:900;color:rgba(255,255,255,.9)}'   /* photo-fill-v1 (jacob 03:08 '빨간부분 선수사진으로 꽉 채우자') */
    + '.fjc .up{color:#5fe08f;font-weight:800}.fjc .y{color:#f2b134;font-weight:800}.fjc .rk{color:#f2b134}.fjc .dn{color:#ff8d8d;font-weight:800}';
  function art() { if (document.getElementById('fja-css')) return; var l = document.createElement('link'); l.id = 'fja-css'; l.rel = 'stylesheet'; l.href = '/v6-art-fj.css'; document.head.appendChild(l); }
  function css() { art(); if (document.getElementById('fjc-css')) return; var st = document.createElement('style'); st.id = 'fjc-css'; st.textContent = CSS; document.head.appendChild(st); }

  // Shared with the data-only FM feed. No DOM, face loading or chart work here.
  function goalNumbers(d, I, ctx, h) {
    var k = cn(I.who), sq = d.squad || [], p = sq.filter(function (q) { return q && cn(q.name) === k; })[0] || {}, cx = ctx || {};
    var pre = (h.loadJson && h.loadJson('yagobi.fj.pre', null)) || null; if (pre && cn(pre.club) !== cn(d.club)) pre = null;
    var addG = {}; addG[k] = I.lg ? I.tdy : 0; var LG = leaders(d, /^(골|득점|goals?)$/i, addG), me = LG ? LG.filter(function (r) { return r.n === k; })[0] : null;
    var lgN = me ? me.v : I.lg && cx.cn ? cx.cn : I.lg && cx.n && !cx.cn ? cx.n : null;   // the league count: FM's leaders + today, else the match-record split
    var seaN = cx.n || ((p.goals | 0) + I.tdy), apps = (p.apps | 0) + 1;
    var car = pre && pre.car && pre.car[k], carG = car ? car[1] + (seaN - (p.goals | 0) > 0 ? I.tdy : 0) : null, carRk = car ? car[2] : null;
    if (car && carG != null && pre.car) { var ahead = 0; Object.keys(pre.car).forEach(function (q) { if (q !== k && pre.car[q][1] >= carG) ahead++; }); carRk = ahead + 1; }
    return { k: k, sq: sq, p: p, cx: cx, pre: pre, LG: LG, me: me, lgN: lgN, seaN: seaN, apps: apps, car: car, carG: carG, carRk: carRk };
  }
  function assistNumbers(d, I, sq) {
    var ka = cn(I.ast), pa = sq.filter(function (q) { return q && cn(q.name) === ka; })[0] || {}, addA = {}; addA[ka] = I.lg ? I.tdyA : 0;
    var LA = leaders(d, /^(도움|어시스트|assists?)$/i, addA), ma = LA ? LA.filter(function (r) { return r.n === ka; })[0] : null;
    return { ka: ka, pa: pa, LA: LA, ma: ma };
  }
  function goalStep(seaN, carG, I) {
    var ms = milestone(seaN, carG), hit = null;
    if (I.tdy > 0) { if (carG != null && carG > seaN && carG % 25 < I.tdy) hit = '구단 통산 ' + (carG - carG % 25) + '골'; else if (STEPS.indexOf(seaN) >= 0 && seaN >= 10) hit = '시즌 ' + seaN + '골'; }
    if (hit) ms = { t: hit, hit: 1, p: 100 };
    return ms;
  }
  function raceHead(LG, k, me) {
    var top = LG[0];
    return me ? (me.rk === 1 && !me.tie ? (LG[1] ? '2위와 ' + (me.v - LG.filter(function (r) { return r.n !== k; })[0].v) + '골 차' : '득점 1위') : '1위와 ' + (top.v - me.v) + '골 차') : '';
  }
  function goalTags(mean, I, p, seaN) {
    var tags = mean ? [mean] : [];
    if (known(p.apps) && (p.apps | 0) === 0) tags.push('구단 데뷔골');
    else if (seaN === 1) tags.push('시즌 첫 골');
    if (I.tdy >= 2) tags.push(I.tdy === 2 ? '멀티골' : I.tdy === 3 ? '해트트릭' : '오늘 ' + I.tdy + '골');
    return tags;
  }
  function known(v) { return v != null && v !== '' && Number.isFinite(+v) && +v >= 0; }
  // scorer2. Build the optional card fields from this fixture and already recorded appearances only.
  function fjKind(raw) {
    if (typeof raw !== 'string' || raw.length > 100) return null;
    var t = raw.toLowerCase().replace(/[\s_-]/g, '');
    // Only exact scoring labels. "InsidePenaltyArea" and "PenaltyMissed" are not conversions.
    if (/^(헤더|프리킥|중거리|왼발|오른발|리바운드)$/.test(t)) return t;
    var match = /^(?:goal(?:by|from)?|골|득점)(.+)$/.exec(t) || /^(.+?)(?:goal|scored|converted|성공|골|득점)$/.exec(t);
    if (!match) return null;
    var tag = match[1];
    if (/^(?:outside(?:the)?(?:box|area|penaltyarea|penaltybox)|longrange|longshot|중거리|박스밖)$/.test(tag)) return '중거리';
    if (/^(?:penalty(?:kick)?|pen|pk|페널티(?:킥)?|패널티(?:킥)?)$/.test(tag)) return 'PK';
    if (/^(?:(?:direct)?freekick|프리킥|직접프리킥)$/.test(tag)) return '프리킥';
    if (/^(?:header|headed|헤더|헤딩)$/.test(tag)) return '헤더';
    if (/^(?:rebound|penaltyrebound|리바운드)$/.test(tag)) return '리바운드';
    if (/^(?:leftfoot(?:ed)?|왼발)$/.test(tag)) return '왼발';
    if (/^(?:rightfoot(?:ed)?|오른발)$/.test(tag)) return '오른발';
    return null;
  }
  function fjCount(x) { return Number.isSafeInteger(x) && x >= 0 && x <= 2147483647; }
  function fjDay(x) {
    if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\d(?:$|T| )/.test(x)) return '';
    var day = x.slice(0, 10), stamp = Date.parse(day);
    return isFinite(stamp) && new Date(stamp).toISOString().slice(0,10) === day ? day : '';
  }
  function fjName(x) {
    if (typeof x !== 'string' || /[<>\x00-\x1f\x7f]/.test(x)) return null;
    var s = x.trim(); return s && s.length <= 128 ? s : null;
  }
  function fjOne(list, key, name, id) {
    var found = null;
    if (!Array.isArray(list)) return null;
    for (var i = 0; i < list.length; ++i) {
      var p = list[i]; if (!p) continue;
      if (id != null && p.id != null ? String(id) !== String(p.id) : cn(p[key]) !== name) continue;
      if (found) return null;
      found = p;
    }
    return found;
  }
  function fjExtra(d, sh, a, r) {
    var I = sh.fjIn, name = a.k, who = fjName(I.who), v = {
      form: null, kind: fjKind(I.goalType), vsOpp: null, streak: null, nextMs: null, faceKey: null
    };
    if (!who || !name) return v;
    var sq = a.sq.filter(function (p) { return p && cn(p.name) === name; });
    if (sq.length > 1 || I.ambiguous) return v;
    var p = sq[0] || {}, id = p.id;
    v.faceKey = fjName(I.faceName) || fjName(p.name);
    var fixture = String(sh.mid).split('|'), day = fjDay(fixture[0]) || fjDay(d.gameDate);
    var opp = fjName(I.opp) || (fixture.length === 3 && d.club ?
      (cn(fixture[1]) === cn(d.club) ? fixture[2] : cn(fixture[2]) === cn(d.club) ? fixture[1] : '') : '');
    var today = !!(fjCount(I.tdy) && I.tdy > 0);
    var season = r.sea && r.sea.g, career = null, apps = null, rows = null;
    // The historic club ledger contains the appearance and goal totals for each season.
    // The old fj.pre cache can be empty. Do not write back or amend the legacy fields.
    var pre = a.pre, cached = a.car;
    if (pre && cached && Array.isArray(cached) && (!pre.season || pre.season === d.season) &&
        (!pre.at || (fjDay(pre.at) && day && fjDay(pre.at) <= day)) &&
        fjCount(cached[0]) && fjCount(cached[1])) { apps = cached[0]; career = cached[1]; }
    try {
      var co = window.YG_COH && window.YG_COH();
      // lgAll also looks up former players' transfers for its UI. Those are irrelevant to the totals.
      var ledgerData = d.past && d.past.deals ? Object.assign({}, d, {past:Object.assign({}, d.past, {deals:[]})}) : d;
      var e = co && co.lgAll && fjOne(co.lgAll(ledgerData), 'n', name, id);
      if (e && fjCount(e.apps) && fjCount(e.goals)) {
        rows = e.rows;
        if (id == null && e.id != null) id = e.id;
        var prior = e.rows && e.rows[d.season];
        if (prior && fjCount(prior[0]) && fjCount(prior[1]) && fjCount(p.apps) && fjCount(p.goals)) {
          apps = e.apps - prior[0] + p.apps; career = e.goals - prior[1] + p.goals;
        } else if (!prior && e.rows && fjCount(p.apps) && fjCount(p.goals)) {
          apps = e.apps + p.apps; career = e.goals + p.goals;
        } else { apps = e.apps; career = e.goals; }
      }
    } catch (ignore) { /* independent source, keep the cache if available */ }
    if (!fjCount(career) || !fjCount(apps) || (fjCount(p.goals) && career < p.goals) ||
        (fjCount(p.apps) && apps < p.apps) || (!apps && career)) apps = career = null;
    if (today && fjCount(p.goals) && fjCount(season) && season === p.goals + I.tdy) {
      var next = milestone(season, fjCount(career) ? career + I.tdy : null);
      if (next) {
        var s = next.t.replace(/^구단 /, '') + ' ' + next.left + '골';
        if (s.length <= 16) v.nextMs = s;
      }
    }
    var perf = (Y.fjH && Y.fjH.perfAll) || Y.perfAll;
    if (!day || typeof perf !== 'function') return v;
    var recent = [], seen = Object.create(null), total = 0, versus = 0, count = 0, complete = true;
    var uncertain = false, observedId = null, before = day;
    function collect(data, expected, expectedGoals) {
      var record, begin = recent.length, oldTotal = total, previous = before;
      try { record = perf(data); } catch (ignore) { return false; }
      if (!record || !Array.isArray(record.games)) return false;
      record.games.forEach(function (g) {
        var when = g && fjDay(g.date);
        if (!when) { uncertain = true; return; }
        if (when >= day) return;
        function gap() { complete = false; recent.push({ date: when, goals: null }); }
        if (g.replay || g.multi || !Array.isArray(g.ps)) { gap(); return; }
        var players = g.ps.filter(function (q) {
          return q && (id != null && q.id != null ? String(q.id) === String(id) : cn(q.n) === name);
        });
        if (!players.length) return;
        var q = players[0], goals = q.g, other = fjName(g.opp);
        if (id == null && q.id != null) {
          if (observedId != null && String(q.id) !== observedId) uncertain = true;
          observedId = String(q.id);
        }
        if (players.length !== 1 || !fjCount(goals) || (fjCount(g.gf) && goals > g.gf)) { gap(); return; }
        if (seen[when]) {
          if (seen[when].other !== other || seen[when].goals !== goals) { seen[when].goals = null; complete = false; }
          return;
        }
        if (when >= previous) { uncertain = true; return; }
        if (when < before) before = when;
        recent.push(seen[when] = {date:when, goals:goals, other:other});
        count++; total += goals;
        if (goals && !other) complete = false;
        if (opp && other && cn(other) === cn(opp)) versus += goals;
      });
      var covered = recent.length - begin, scored = total - oldTotal;
      if ((fjCount(expected) && covered > expected && complete) || (fjCount(expectedGoals) && scored > expectedGoals)) uncertain = true;
      // The first sample only seeds perfTick. Never bridge missing appearances into a previous season.
      return !uncertain && complete && covered === expected && scored === expectedGoals;
    }
    var whole = collect(d, p.apps, p.goals);
    if (whole && rows && d.season && d.club && fjCount(apps) && apps > count) {
      var year = function (key) { var m = /\d{4}/.exec(key); return m ? +m[0] : 0; };
      var seasons = Object.keys(rows).filter(function (k) { return year(k) && year(k) < year(d.season); });
      seasons.sort(function (x,y) { return year(y) - year(x); });
      for (var k = 0; k < seasons.length && whole && count < apps; ++k) {
        var key = seasons[k], line = rows[key];
        if (!line || !fjCount(line[0]) || !fjCount(line[1])) break;
        whole = collect({ career:d.career, club:d.club, season:key }, line[0], line[1]);
      }
    }
    if (uncertain) return v;
    recent.sort(function (x, y) { return y.date.localeCompare(x.date); });
    var tail = [], run = 0;
    for (var i = 0; i < recent.length && recent[i].goals != null; ++i) tail.push(recent[i].goals);
    if (tail.length) v.form = tail.slice(0,5).reverse();
    while (run < tail.length && tail[run] > 0) run++;
    if (today && run && (run < tail.length || (complete && (apps === run || (apps == null && p.apps === run))))) v.streak = run + 1;
    // Count a real zero only when all club goals reconcile. Missing scoreless appearances do not change that sum.
    if (opp && complete && fjCount(career) && fjCount(apps) && count && count <= apps &&
        total === career && (count === apps || (career > 0 && apps === p.apps && career === p.goals))) v.vsOpp = versus;
    return v;
  }

  function data(d, sh, cache) {
    var I = sh && sh.fjIn;
    if (!d || !I || !I.who || !known(sh.t) || !sh.mid) return null;
    var a = goalNumbers(d, I, sh.cx, Y.fjH || Y), p = a.p, me = a.me;
    // A one-call cache, owned by fjSend: never reused between goals or sent over HTTP.
    if (cache) cache.a = a;
    var r = { kind: 'fj', mid: sh.mid, t: +sh.t, who: I.who }, sea = {}, today = {};
    if (known(p.goals)) sea.g = a.seaN;
    if (known(p.apps)) sea.apps = a.apps;
    var tags = goalTags(sh.mean, I, p, sea.g);
    if (cache && known(p.apps) && known(sea.g)) cache.tags = tags;
    if (tags.length) r.tags = tags;
    if (me || (known(a.lgN) && (a.cx.cn || known(sea.g)))) {
      r.lg = { n: a.lgN };
      if (me) { r.lg.rk = me.rk; r.lg.tie = me.tie; }
    }
    if (Object.keys(sea).length) r.sea = sea;
    if (a.car && known(a.car[1]) && known(a.carG) && known(sea.g)) {
      r.car = { g: a.carG };
      if (known(a.carRk)) r.car.rk = a.carRk;
    }
    if (me && a.LG.length >= 3) r.race = raceHead(a.LG, a.k, me);
    if (I.ast) {
      r.ast = I.ast;
      var aa = assistNumbers(d, I, a.sq), ma = aa.ma, line = {};
      if (cache) cache.aa = aa;
      if (known(I.tdyA)) line.tdy = I.tdyA;
      if (ma) { line.lg = ma.v; line.rk = ma.rk; }
      if (Object.keys(line).length) r.astLine = line;
    }
    var ms = known(sea.g) && goalStep(sea.g, r.car && r.car.g, I);
    if (cache && known(sea.g) && (r.car || a.carG == null)) cache.ms = ms;
    if (ms) r.ms = ms.t + (ms.hit ? ' 달성!' : ' ' + ms.left + '골');
    if (known(I.tdy)) today.g = I.tdy;
    if (known(I.xg)) today.xg = +I.xg;
    if (known(I.sh)) today.sh = +I.sh;
    if (known(I.r) && I.r > 0) today.r = +I.r;
    if (Object.keys(today).length) r.tdy = today;
    var extra = {};
    try { extra = fjExtra(d, sh, a, r); } catch (ignore) { /* keep the original card */ }
    // "kind" routes the POST to the fj mailbox. Only the scorer type uses goalKind.
    r.form = extra.form || null; r.goalKind = extra.kind || null;
    r.vsOpp = extra.vsOpp == null ? null : extra.vsOpp; r.streak = extra.streak || null;
    r.nextMs = extra.nextMs || null; r.faceKey = extra.faceKey || null;
    return r;
  }

  // ── beat 2 of the GOAL pop-up ──
  // fj-rank-v1 (jacob 12-15 01:35 KST '득점순위밑에 어시순위까지 · 다 맞추게'): a box beside the big card, same height:
  // 리그 득점 TOP 5 over 리그 도움 TOP 5 (FM's league leaders + today), the scorer row yellow, the assister row blue,
  // ▲n when this goal moved that player up. A player outside the top 5 takes the 5th row with his own rank. Off: localStorage yagobi.fjrank = '0'.
  function rankRows(L, key, add, cls, n) {
    if (!L || !L.length) return [];
    var top = L.slice(0, n || 5), mine = key ? L.filter(function (r) { return r.n === key; })[0] : null;
    if (mine && top.indexOf(mine) < 0) top[top.length - 1] = mine;
    return top.map(function (r) {
      var on = mine && r === mine, up = 0;
      if (on && add > 0) { var bv = r.v - add, before = 1 + L.filter(function (x) { return x !== r && x.v > bv; }).length; if (before > r.rk) up = before - r.rk; }
      return {rk:(r.tie ? '=' : '') + r.rk, n:r.n, team:shortClub(r.team), v:r.v, [cls]:!!on, up};
    });
  }
  function fjRankOn() { try { return localStorage.getItem('yagobi.fjrank') !== '0'; } catch (e) { return true; } }
  function ranks(I, LG, k, LA, hgt) {
    var n = hgt >= 300 ? 5 : 3;
    return {n, g:rankRows(LG,k,I.lg ? I.tdy : 0,'me',n), a:rankRows(LA,I.ast ? cn(I.ast) : '',I.lg ? I.tdyA : 0,'as',n)};
  }
  function rankBox(R, hgt) {
    if (!R) return '';
    function rows(list, cls) {
      return list.map(function (r) {
        return '<div class="fjr-r' + (r[cls] ? ' ' + cls : '') + '"><i>' + r.rk + '</i><u>' + esc(r.n) + '</u>' + (r.up ? '<em class="up">▲' + r.up + '</em>' : '<em>' + esc(r.team) + '</em>') + '<b>' + r.v + '</b></div>';
      }).join('');
    }
    var n = R.n, g = rows(R.g,'me'), a = rows(R.a,'as');
    if (!g && !a) return '';
    return '<div class="fjr" style="height:' + hgt + 'px">' + (g ? '<div class="fjr-s"><div class="fjr-h"><b>⚽ 리그 득점</b><small>TOP ' + n + '</small></div>' + g + '</div>' : '') + (a ? '<div class="fjr-s"><div class="fjr-h"><b>🅰 리그 도움</b><small>TOP ' + n + '</small></div>' + a + '</div>' : '') + '</div>';
  }
  // Convert only our own formatted numeric runs (assist, xG, ovlRace). No DOM.
  function segments(s) {
    var out = [], style;
    String(s).split(/(<[^>]*>)/).forEach(function (t) {
      if (t[0] === '<') style = /^<b>|^<strong/.test(t) ? 'b' : /"up"/.test(t) ? 'up' : /"y"/.test(t) ? 'y' : '';
      else if (t) out.push(style ? {t, [style]:1} : {t});
    });
    return out;
  }
  function portrait(sh, cls) {
    if (sh.photo) return '<span data-fjface class="' + cls + '"></span>';
    var parts = cn(sh.fjIn.who).trim().split(/\s+/);
    var text = parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '');
    return '<span class="initials ' + cls + '" style="display:flex;align-items:center;justify-content:center">' + esc(text.toUpperCase()) + '</span>';
  }
  function goalModel(d, sh, cache = null) { return goalView(d, sh, true, cache); }
  function goal(d, sh) { return goalView(d, sh, false); }
  function goalView(d, sh, fm, cache) {
    var h = H(), I = sh && sh.fjIn; if (!I || !I.who || !d) return null;
    if (!fm) css();
    var a = cache && cache.a || goalNumbers(d, I, sh.cx, h), k = a.k, sq = a.sq, p = a.p, cx = a.cx, pre = a.pre;
    if (fm && (!known(p.goals) || I.ambiguous || sq.filter(q => q && cn(q.name) === k).length !== 1)) return null;
    var LG = a.LG, me = a.me, lgN = a.lgN, seaN = a.seaN, apps = a.apps, carG = a.carG, carRk = a.carRk;
    var T = [], career = carG != null && carG > seaN;
    function tile(label,v,unit,sub,hl) { T.push({label, value:String(v), unit, sub, hl:!!hl}); }
    if (lgN != null) tile('리그',lgN,'호골',me ? '득점 ' + (me.tie ? '공동 ' : '') + me.rk + '위' : '이번 시즌 리그',true);
    tile('이번 시즌 전체',seaN,'골',(known(p.apps) ? apps + '경기' : '') + (lgN != null && seaN > lgN ? ' · 리그 밖 ' + (seaN - lgN) + '골' : ''),lgN == null);
    var xg = I.xg != null ? (Math.round(I.xg * 100) / 100).toFixed(2) : null;
    if (career) tile(shortClub(d.club) + ' 통산',carG,'골',carRk ? '구단 역대 ' + carRk + '위' : '야고비 기록 기준');
    else if (xg != null) tile('오늘',I.tdy > 1 ? I.tdy : xg,I.tdy > 1 ? '골' : 'xG',(I.sh != null ? '슈팅 ' + I.sh : '') + (I.r ? ' · 평점 ' + I.r.toFixed(1) : ''));
    // With the league box enabled, the central bars show the squad instead.
    var rbOn = fjRankOn() && LG && LG.length >= 3, race = raceRows(rbOn ? null : LG, k, d, sq, I, fm);
    var tags = (cache && cache.tags || goalTags(sh.mean, I, p, seaN)).map((t,i) => ({t,b:!((!i && sh.mean) || t === '구단 데뷔골')}));
    var pk = h.pick ? h.pick() : cache && Y.fjPick && Y.fjPick(), isPk = pk && cn(pk.name) === k;
    var ast, aa;
    if (I.ast || rbOn) {
      try { aa = cache && cache.aa || assistNumbers(d, I, sq); } catch (e) { if (I.ast) throw e; }
    }
    if (I.ast) { var ka = aa.ka, pa = aa.pa, LA = aa.LA, ma = aa.ma, before = null;
      if (ma && LA) { var bv = ma.v - (I.lg ? I.tdyA : 0); before = 1 + LA.filter(function (r) { return r.n !== ka && r.v > bv; }).length; }
      var sA = (pa.assists | 0) + I.tdyA, line = ma ? '리그 <b>' + ma.v + '</b> 도움 · ' + (ma.rk === 1 && !ma.tie ? (before > 1 || (before === 1 && LA.filter(function (r) { return r.n !== ka && r.v === ma.v - I.tdyA; }).length) ? '<span class="up">단독 1위로</span>' : '<span class="y">도움 1위</span>') : '도움 ' + (ma.tie ? '공동 ' : '') + ma.rk + '위' + (before && before > ma.rk ? ' <span class="up">▲' + (before - ma.rk) + '</span>' : '')) : '시즌 <b>' + sA + '</b> 도움';
      ast = {name:ka,today:I.tdyA ? '오늘 ' + I.tdyA + '도움' : '',line};
    }
    // milestone + today
    var ms = cache && cache.ms !== undefined ? cache.ms : goalStep(seaN, carG, I), tdy = [];
    if (xg != null && career) tdy.push('오늘 xG <b>' + xg + '</b>' + (I.sh != null ? ' · 슈팅 ' + I.sh : ''));
    if (sh.live) tdy.push(sh.live); else if (sh.race) tdy.push(sh.race);
    var foot = !!(ms || tdy.length), hgt = 44 + 162 + (ast ? 44 : 0) + (foot ? 40 : 0) + 4;
    var gx = '';
    if (!fm) {
      try { gx = gxFrom(h.perfAll ? (h.perfAll(d) || {}).games : [], k, p, I, seaN, pre) || gxFew(sq, p, I, k); } catch (e) { gx = ''; }
      try { if (gx && h.small && h.small()) gx = ''; } catch (e) { }   // Fable 614 G3: small screens (zoom < 0.8) keep the card readable without the 3 charts
      if (gx) hgt += 112;
    }
    // A short card (no gx charts) uses TOP 3 on both surfaces.
    var rank = rbOn ? ranks(I,LG,k,aa && aa.LA,hgt) : null;
    if (fm) {
      var faceKey = fjName(I.faceName) || fjName(p.name) || k;
      var card = {v:1,col:(sh.col || '#b8202a').replace(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/, (_,r,g,b) => '#' + ((1<<24) + (r<<16) + (g<<8) + +b).toString(16).slice(1)),
        score:{home:sh.home,away:sh.away,hs:+sh.hs,as:+sh.as,min:goalMinute(sh),side:sh.side,comp:cx.cm || '경기'},
        who:{first:fn(I.who),last:ln(I.who).toUpperCase(),faceKey,pick:!!isPk},
        tags, wm:seaN, tiles:T, h:hgt};
      if (race) card.race = race;
      if (ast) { ast.line = segments(ast.line); card.ast = ast; }
      if (foot) {
        var step = ms ? {hit:!!ms.hit, label:ms.hit ? '오늘 이 골로' : '이정표',
          t:ms.t + (ms.hit ? ' 달성!' : ''), n:ms.left, pct:ms.p/100} : null;
        card.foot = {ms:step, today:tdy.map(segments)};
      }
      if (rank) card.rank = rank;
      return card;
    }
    var sc = scoreBug(sh), rb = rankBox(rank, hgt), rc = race || '';
    T = T.map(t => '<div class="fjc-t' + (t.hl ? ' hl' : '') + '"><span>' + esc(t.label) + '</span><b>' + t.value + '<small>' + t.unit + '</small></b><i>' + t.sub + '</i></div>');
    tags = tags.map(x => '<span class="fjc-tg' + (x.b ? ' b' : '') + '">' + esc(x.t) + '</span>').join('');
    var face = portrait(sh, 'fjc-img');
    var crest = h.mcLogo ? '<span class="fjc-cr">' + h.mcLogo(sh.logo, sh.team) + '</span>' : '';
    var nm = '<div class="fjc-nm">' + (isPk ? '<span class="fjc-tg pk">★ 내가 찍은 선수</span>' : '') + (fn(I.who) ? '<small>' + esc(fn(I.who)) + '</small>' : '') + '<b>' + esc(ln(I.who).toUpperCase()) + '</b>' + tags + '</div>';
    var body = '<div class="fjc-bd"><div class="fjc-ph"><span class="wm">' + seaN + '</span><div class="fjc-fc">' + face + crest + '</div></div><div class="fjc-md">' + nm + '<div class="fjc-ti" style="--n:' + T.length + '">' + T.join('') + '</div></div><div class="fjc-rc">' + rc + '</div></div>';
    var asr = ast ? '<div class="fjc-as"><span class="fjc-k">도움</span><b class="n">' + esc(ast.name) + '</b>' + (ast.today ? '<span class="g">' + ast.today + '</span>' : '') + '<span class="r">' + ast.line + '</span></div>' : '';
    var ft = (ms || tdy.length) ? '<div class="fjc-ft" style="' + (ms && tdy.length ? '' : 'grid-template-columns:1fr') + '">' + (ms ? (ms.hit ? '<div class="fjc-hit"><span class="fji fji-a07" style="--fjs:24px"></span><b class="y">' + ms.t + ' 달성!</b><span class="fjc-k">오늘 이 골로</span></div>' : '<div><span class="fjc-k">이정표</span><span>' + ms.t + ' <b class="y">' + ms.left + '</b></span><div class="fjc-ms"><i style="width:' + ms.p + '%"></i></div></div>') : '') + (tdy.length ? '<div><span class="fjc-k">이 골</span><span>' + tdy.join(' · ') + '</span></div>' : '') + '</div>' : '';
    return { html: (rb ? '<div class="fjr-wrap">' : '') + '<div class="fjc" style="--tc:' + (sh.col || '#b8202a') + ';width:900px;height:' + hgt + 'px">' + sc + body + asr + ft + gx + '<div class="fjc-bt" data-fjhot="1"><button type="button" class="fjc-op" data-fjop="1" title="진하기 바꾸기 (설정 › 득점 카드 진하기와 같아요)"><svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="5.6" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 1.4a5.6 5.6 0 0 1 0 11.2z" fill="currentColor"/></svg> <span>' + opLb() + '</span></button>' + '<button type="button" class="fjc-op fjc-sz" data-fjsz="calm" title="작은 카드로 (설정 › 골 화면 크기와 같아요)">\u2921 작게</button><button type="button" class="fjc-x" data-fjx="1" aria-label="닫기" title="이 골 카드 닫기">\u2715</button></div></div>' + (rb ? rb + '</div>' : '') + '', w: rb ? 1158 : 900, h: hgt, gx: !!gx, hot: [775, 6, 120, 32] };   /* fj-x-v1 (jacob 12-12 16:36 KST '끌수있게 오른쪽 위 x'): only this spot takes the click (ov:hot), the rest stays click-through */
  }
  /* fj-gx-v1 (jacob 12-12 17:44 KST '골넣으면 나오는 화면에 그래프나 이미지 좀더'): a strip of 3 small charts under the card, from 야고비's own
     match-by-match records (perf: one line per match per player): 최근 10경기 골 · 시즌 누적 골 (+ 구단 한 시즌 최다 · 이 선수 지난 시즌) · 평점 흐름.
     Built once per goal (static SVG, no animation). Hidden when fewer than 3 of this season's matches were recorded. */
  function gxFrom(G, k, p, I, seaN, pre) {
    var n = p.apps | 0, mine = [];
    (G || []).forEach(function (g) { if (!g || g.multi || !g.ps || mine.length >= Math.min(n, 60)) return; var x = g.ps.filter(function (y) { return y && cn(y.n) === k; })[0]; if (x) mine.push({ g: x.g | 0, a: x.a | 0, r: +x.r || 0, o: cn(g.opp || '') }); });
    if (mine.length < 3) return '';
    mine.reverse();   // oldest → newest
    var tdy = I.tdy | 0, tdA = I.tdyA && cn(I.ast) === k ? I.tdyA | 0 : 0, W = 268, Hh = 60, f1 = function (v) { return v.toFixed(1); };
    var T = function (x, y, t, c, an, sz, wt) { return '<text x="' + f1(x) + '" y="' + f1(y) + '" fill="' + c + '" font-size="' + (sz || 11) + '" font-weight="' + (wt || 800) + '" text-anchor="' + (an || 'middle') + '">' + t + '</text>'; };
    // ① last 10 games: goals (stacked: goals, then assists on top), number over each bar, today gold + '오늘'
    var L10 = mine.slice(-9).concat([{ g: tdy, a: tdA, o: '오늘' }]), mx = Math.max.apply(null, L10.map(function (x) { return x.g + x.a; }).concat([2])), bw = W / 10, unit = 30 / mx, base = Hh - 14;
    var bars = '<line x1="0" x2="' + W + '" y1="' + (base + .5) + '" y2="' + (base + .5) + '" stroke="#263241"/>' + L10.map(function (x, i) {
      var t = i === L10.length - 1, x0 = i * bw + 4, w = bw - 8, hg = x.g * unit, ha = x.a * unit, out = '';
      if (x.g) out += '<rect x="' + f1(x0) + '" y="' + f1(base - hg) + '" width="' + f1(w) + '" height="' + f1(hg) + '" rx="2" fill="' + (t ? '#ffd166' : '#8aa2c4') + '"/>';
      if (x.a) out += '<rect x="' + f1(x0) + '" y="' + f1(base - hg - ha) + '" width="' + f1(w) + '" height="' + f1(Math.max(2, ha - 1.5)) + '" rx="2" fill="#4fbf86"/>';
      if (!x.g && !x.a) out += '<rect x="' + f1(x0) + '" y="' + (base - 2) + '" width="' + f1(w) + '" height="2" fill="#33445a"/>';
      if (x.g) out += T(x0 + w / 2, base - hg - ha - 3, x.g, t ? '#ffd166' : '#cfd8e2'); else if (x.a) out += T(x0 + w / 2, base - ha - 3, x.a, '#4fbf86');
      return out + T(x0 + w / 2, Hh - 1, t ? '오늘' : esc(/[\uac00-\ud7a3]/.test(x.o || '') ? String(x.o).replace(/\s.*$/, '').slice(0, 2) : String(x.o || '').slice(0, 3)), t ? '#ffd166' : '#8796a8', 'middle', 11, t ? 800 : 600);
    }).join('');
    var s10 = L10.reduce(function (a, x) { return a + x.g; }, 0), a10 = L10.reduce(function (a, x) { return a + x.a; }, 0), sc = L10.filter(function (x) { return x.g; }).length;
    // ② season cumulative (all comps): unrecorded goals become the start value; reference lines labelled at the right; ✓ where he passed last season
    var rec = mine.reduce(function (a, x) { return a + x.g; }, 0), c = Math.max(0, seaN - tdy - rec), pts = [c];
    mine.forEach(function (x) { c += x.g; pts.push(c); }); pts.push(seaN);
    var best = pre && pre.best && pre.best[0] > 0 ? pre.best : null, last = pre && pre.ls ? pre.ls[k] : null;
    var top = Math.max(seaN, best ? best[0] : 0, last || 0) * 1.08 + 1, PR = W - 54, X = function (i) { return 4 + i * (PR - 8) / (pts.length - 1); }, Yv = function (v) { return Hh - 4 - (v / top) * (Hh - 10); };
    var ref = function (v, col, lb) { var y = Yv(v); return '<line x1="4" x2="' + PR + '" y1="' + f1(y) + '" y2="' + f1(y) + '" stroke="' + col + '" stroke-width="1.3" stroke-dasharray="3 3"/>' + T(PR + 4, y + 4, lb, col, 'start', 11); };
    var pass = -1; if (last) for (var i = 1; i < pts.length; i++) if (pts[i] > last && pts[i - 1] <= last) { pass = i; break; }
    var area = '<polygon fill="#ffd166" opacity=".12" points="' + X(0) + ',' + Yv(0) + ' ' + pts.map(function (v, i) { return f1(X(i)) + ',' + f1(Yv(v)); }).join(' ') + ' ' + f1(X(pts.length - 1)) + ',' + Yv(0) + '"/>';
    var lr = (best && last && Math.abs(best[0] - last) < top * .14);   // too close to label both
    var line = area + (best ? ref(best[0], '#ffd166', '최다 ' + best[0]) : '') + (last && !lr ? ref(last, '#8796a8', '작년 ' + last) : '')
      + '<polyline fill="none" stroke="#eef2f6" stroke-width="2.3" stroke-linejoin="round" points="' + pts.map(function (v, i) { return f1(X(i)) + ',' + f1(Yv(v)); }).join(' ') + '"/>'
      + (pass > 0 ? '<circle cx="' + f1(X(pass)) + '" cy="' + f1(Yv(pts[pass])) + '" r="3.5" fill="#111821" stroke="#8796a8" stroke-width="1.5"/>' : '')
      + '<circle cx="' + f1(X(pts.length - 1)) + '" cy="' + f1(Yv(seaN)) + '" r="4.5" fill="#ffd166" stroke="#111821" stroke-width="1.5"/>';
    var gpg = seaN / Math.max(1, n + 1), sub2 = '<b>' + seaN + '골</b>'
      + (best ? (seaN >= best[0] ? ' · <span class="y">구단 최다 넘었다!</span>' : ' · <span class="y">최다 넘기까지 ' + (best[0] - seaN + 1) + '골</span>') : '') + ' · 경기당 ' + gpg.toFixed(2)
      + (last ? (seaN > last ? ' · 작년 ' + last + '골 넘음' : ' · 작년 ' + last + '골') : '');
    // ③ rating trend: last 5 rated + today (live); season average dashed; dots coloured by band, value over each dot
    var R = mine.filter(function (x) { return x.r > 0; }).slice(-5).map(function (x) { return x.r; }), rt = I.r > 0 ? +I.r : 0; if (rt) R.push(rt);
    var c3;
    if (R.length >= 3) {
      var av = +p.rating || 0, lo = Math.min.apply(null, R.concat([av || 7, 6.2])) - .2, hi = Math.max.apply(null, R.concat([av || 7, 8])) + .3, Xr = function (i) { return 12 + i * (W - 24) / (R.length - 1); }, Yr = function (v) { return Hh - 6 - ((v - lo) / (hi - lo)) * (Hh - 20); };
      var band = function (v) { return v >= 7.5 ? '#5fe08f' : v < 6.5 ? '#ff8d8d' : '#cfd8e2'; };
      c3 = '<div><h5>평점 흐름</h5><svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none">' + (av ? '<line x1="4" x2="' + (W - 4) + '" y1="' + f1(Yr(av)) + '" y2="' + f1(Yr(av)) + '" stroke="#55657a" stroke-width="1.2" stroke-dasharray="3 3"/>' : '')
        + '<polyline fill="none" stroke="#6f86a6" stroke-width="2" stroke-linejoin="round" points="' + R.map(function (v, i) { return f1(Xr(i)) + ',' + f1(Yr(v)); }).join(' ') + '"/>'
        + R.map(function (v, i) { var e = i === R.length - 1 && rt; return '<circle cx="' + f1(Xr(i)) + '" cy="' + f1(Yr(v)) + '" r="' + (e ? 5 : 3.5) + '" fill="' + (e ? '#ffd166' : band(v)) + '" stroke="#111821" stroke-width="1.2"/>' + T(Xr(i), Yr(v) - 7, v.toFixed(1), e ? '#ffd166' : '#b8c4d2', 'middle', e ? 12 : 11); }).join('')
        + '</svg><p>최근 ' + (R.length - (rt ? 1 : 0)) + '경기' + (rt ? ' → 오늘 <b class="y">' + rt.toFixed(1) + '</b>' : '') + (av ? ' · ┄ 시즌 평균 ' + av.toFixed(2) : '') + '</p></div>';
    } else c3 = '<div><h5>평점 흐름</h5><svg viewBox="0 0 ' + W + ' ' + Hh + '"></svg><p>평점 기록이 3경기 넘게 쌓이면 나와요</p></div>';
    return '<div class="fjc-gx"><div><h5>최근 10경기 <span class="lg"><i style="background:#8aa2c4"></i>골 <i style="background:#4fbf86"></i>도움</span></h5><svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none">' + bars + '</svg><p><b>' + s10 + '골 ' + a10 + '도움</b> · ' + sc + '경기에서 골</p></div>'
      + '<div><h5>시즌 누적 골 <small>(모든 대회)</small></h5><svg viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none">' + line + '</svg><p>' + sub2 + '</p></div>' + c3 + '</div>';
  }
  /* fj-gx-few-v1 (12-12 PC: the strip vanished on a save with <3 recorded matches): the same strip from FM's own season numbers instead —
     ① 90분당 골 · 도움 vs 팀 평균 ② 평점 자리 (팀 평균 · 시즌 · 오늘) ③ 오늘 슈팅 · xG → 골 */
  function gxFew(sq, p, I, k) {
    var W = 268, Hh = 60, f1 = function (v) { return v.toFixed(1); }, C = [];
    var T = function (x, y, t, c, an, sz, wt) { return '<text x="' + f1(x) + '" y="' + f1(y) + '" fill="' + c + '" font-size="' + (sz || 11) + '" font-weight="' + (wt || 800) + '" text-anchor="' + (an || 'start') + '">' + t + '</text>'; };
    var mins = p.minutes | 0, out = (sq || []).filter(function (q) { return q && !q.keeper && (q.minutes | 0) >= 270; });
    if (mins >= 180 && out.length >= 5) {
      var per = function (v, m) { return m > 0 ? v * 90 / m : 0; }, g9 = per((p.goals | 0) + (I.tdy | 0), mins + (I.mn | 0)), a9 = per(p.assists | 0, mins);
      var tg = out.reduce(function (s0, q) { return s0 + per(q.goals | 0, q.minutes); }, 0) / out.length, ta = out.reduce(function (s0, q) { return s0 + per(q.assists | 0, q.minutes); }, 0) / out.length;
      var mx = Math.max(g9, a9, tg, ta, .3) * 1.15, bar = function (y, v, col, lb) { var w = Math.max(3, (v / mx) * (W - 92)); return T(0, y + 10, lb, '#9fb0c2', 'start', 11, 700) + '<rect x="40" y="' + y + '" width="' + f1(w) + '" height="11" rx="3" fill="' + col + '"/>' + T(44 + w, y + 10, v.toFixed(2), col === '#33445a' ? '#9fb0c2' : '#eef2f6', 'start', 11); };
      C.push('<div><h5>90분당 <span class="lg"><i style="background:#ffd166"></i>이 선수 <i style="background:#33445a"></i>팀 평균</span></h5><svg viewBox="0 0 ' + W + ' ' + Hh + '">' + bar(2, g9, '#ffd166', '골') + bar(15, tg, '#33445a', '') + bar(32, a9, '#4fbf86', '도움') + bar(45, ta, '#33445a', '') + '</svg><p>이번 시즌 ' + Math.round((mins + (I.mn | 0)) / 90 * 10) / 10 + '경기 분량 · FM 시즌 기록</p></div>');
    }
    var rs = (sq || []).filter(function (q) { return q && q.rating > 0 && (q.apps | 0) >= 2; }), av = rs.length ? rs.reduce(function (s0, q) { return s0 + +q.rating; }, 0) / rs.length : 0, sr = +p.rating || 0, tr = +I.r || 0;
    if ((sr || tr) && av) {
      var lo = Math.min(6.2, sr || 9, tr || 9, av) - .2, hi = Math.max(8, sr, tr, av) + .2, X = function (v) { return 8 + (v - lo) / (hi - lo) * (W - 16); }, y0 = 34;
      var mk = function (v, col, lb, up, big) { var x = X(v); return '<circle cx="' + f1(x) + '" cy="' + y0 + '" r="' + (big ? 6 : 4.5) + '" fill="' + col + '" stroke="#111821" stroke-width="1.5"/>' + T(x, up ? y0 - 11 : y0 + 21, lb + ' ' + v.toFixed(1), col, 'middle', 11); };
      var ticks = ''; for (var t = Math.ceil(lo * 2) / 2; t <= hi; t += .5) ticks += '<line x1="' + f1(X(t)) + '" x2="' + f1(X(t)) + '" y1="' + (y0 - 3) + '" y2="' + (y0 + 3) + '" stroke="#33445a"/>';
      C.push('<div><h5>평점 자리</h5><svg viewBox="0 0 ' + W + ' ' + Hh + '"><line x1="8" x2="' + (W - 8) + '" y1="' + y0 + '" y2="' + y0 + '" stroke="#263241" stroke-width="3"/>' + ticks + mk(av, '#8796a8', '팀', false) + (sr ? mk(sr, '#6fe3a0', '시즌', true) : '') + (tr ? mk(tr, '#ffd166', '오늘', !sr || Math.abs(X(tr) - X(sr)) > 52 ? true : false, 1) : '') + '</svg><p>' + (sr ? '시즌 평균 <b>' + sr.toFixed(2) + '</b> · ' : '') + '팀 평균 ' + av.toFixed(2) + (tr ? ' · 오늘 <b class="y">' + tr.toFixed(1) + '</b>' : '') + '</p></div>');
    }
    if (I.xg != null && I.sh != null) {
      var xg = +I.xg || 0, gl = I.tdy | 0, mx3 = Math.max(gl, xg, 1), bw = W - 70, bar3 = function (y, v, col, lb, txt) { var w = Math.max(3, v / mx3 * bw); return T(0, y + 11, lb, '#9fb0c2', 'start', 11, 700) + '<rect x="40" y="' + y + '" width="' + f1(w) + '" height="13" rx="3" fill="' + col + '"/>' + T(46 + w, y + 11, txt, '#eef2f6', 'start', 11); };
      C.push('<div><h5>오늘 결정력</h5><svg viewBox="0 0 ' + W + ' ' + Hh + '">' + bar3(6, xg, '#6f86a6', 'xG', xg.toFixed(2)) + bar3(30, gl, '#ffd166', '골', gl + '골') + '</svg><p>슈팅 ' + (I.sh | 0) + ' · ' + (gl > xg + .5 ? '<b class="y">기대보다 ' + (gl - xg).toFixed(1) + '골 더</b>' : gl >= xg ? '기대만큼 넣었어요' : '기회에 비해 아직 적어요') + '</p></div>');
    }
    return C.length >= 2 ? '<div class="fjc-gx" style="grid-template-columns:repeat(' + C.length + ',minmax(0,1fr))">' + C.join('') + '</div>' : '';
  }
  function opLb() { var v = 85; try { v = H().gop ? H().gop() : 85; } catch (e) { } return v >= 100 ? '진하게' : v >= 85 ? '보통' : '연하게'; }
  Y.fjGx = gxFrom;
  function shortClub(c) { c = cn(c); var w = c.split(' '); return w[0].length >= 2 ? w[0] : c; }
  function goalMinute(o) { return o.min == null ? '' : String(o.min).replace(/['\u2032\s]+$/, ''); }
  function scoreBug(o) {
    var cm = (o.cx && o.cx.cm) || '', sa = o.side === 'a', mn = goalMinute(o);
    if (mn) mn += '\u2032';
    return '<div class="fjc-sb"><em><i class="fji fji-a08" style="--fjs:22px"></i>' + esc(cm || '\uacbd\uae30') + (mn ? '<b class="mn">' + mn + '</b>' : '') + '</em><span class="h' + (sa ? '' : ' on') + '">' + esc(o.home) + '</span><u><b' + (sa ? '' : ' class="on"') + '>' + esc(o.hs) + '</b><i></i><b' + (sa ? ' class="on"' : '') + '>' + esc(o.as) + '</b></u><span' + (sa ? ' class="on"' : '') + '>' + esc(o.away) + '</span>' + '<b></b></div>';   /* Fable R-4: the minute sits in the left tab, out from under the buttons */
  }
  function milestone(sea, car) {
    var a = null, b = null, ns = nextStep(sea, STEPS); if (ns && ns - sea <= 5) a = { t: '시즌 ' + ns + '골까지', left: ns - sea, p: Math.round(sea / ns * 100) };
    if (car != null && car > sea) { var nc = (Math.floor(car / 25) + 1) * 25; if (nc - car <= 10) b = { t: '구단 통산 ' + nc + '골까지', left: nc - car, p: Math.round(car / nc * 100) }; }
    return a && b ? (b.left < a.left ? b : a) : a || b;
  }
  function raceRows(LG, k, d, sq, I, fm) {
    var title, head, rows = [];
    function row(r, rk, pct, cls, team) {
      var me = r.n === k, n = ln(r.n);
      if (fm) rows.push({rk,n,v:r.v,pct:pct/100,me});
      else rows.push('<div class="' + (me ? 'me' : cls) + '"><em>' + rk + '</em><span>' + esc(n) + (team && !me ? '<small>' + esc(shortClub(team)) + '</small>' : '') + '</span><i style="width:' + pct + '%"></i><b>' + r.v + '</b></div>');
    }
    if (LG && LG.length >= 3) {   // FM's TOP 5 table (ties as =2) drawn as bars, our players in the club colour, the scorer lit, the gap in the head
      var me = LG.filter(function (r) { return r.n === k; })[0], top = LG[0], R5 = LG.slice(0, 5);
      if (me && R5.indexOf(me) < 0) R5[4] = me;
      head = raceHead(LG, k, me);
      var mx = Math.max(1, top.v), lo = Math.max(0, Math.min.apply(null, R5.map(function (r) { return r.v; })) - 3);
      title = (H().gwCompNm && H().gwCompNm(d.division) || '리그') + ' 득점 TOP 5';
      R5.forEach(r => row(r,(r.tie ? '=' : '') + r.rk,Math.round(10 + (r.v - lo) / Math.max(1,mx - lo) * 80),r.mine ? 'mine' : '',r.team));
    } else {
      var all = sq.filter(function (p) { return p && (p.goals > 0 || cn(p.name) === k); }).map(function (p) { return { n: cn(p.name), v: (p.goals | 0) + (cn(p.name) === k ? I.tdy : 0) }; }).sort(function (a, b) { return b.v - a.v; });
      if (!all.length) return ''; var tg = all.reduce(function (a, r) { return a + r.v; }, 0), mx = Math.max(1, all[0].v), S = all.slice(0, 5), mi = all.filter(function (r) { return r.n === k; })[0];
      if (mi && S.indexOf(mi) < 0) S[4] = mi;
      title = '팀 안 득점 순위 (모든 대회)';
      head = mi ? '팀 ' + tg + '골 중 ' + mi.v + '골' : '';
      S.forEach(function (r) {
        var rk = 1 + all.filter(x => x.v > r.v).length, tie = all.filter(x => x.v === r.v).length > 1;
        row(r,(tie ? '=' : '') + rk,Math.round(12 + r.v / mx * 78),'mine');
      });
    }
    return fm ? {title,rows} : '<h4><span>' + esc(title) + '</span>' + (head ? '<b>' + head + '</b>' : '') + '</h4><div class="fjc-t5">' + rows.join('') + '</div>';
  }

  /* fj-calm-v1 (jacob 12-13 13:48 KST 'Goal나오는거 디자인좀 고치자 정신없고 안이뻐', 시안 A 한 장 이어가기): beat 2 as ONE small box (500×128) in
     the 먹빛 look: photo · name · minute, then the one number that matters (리그 N호골 + where that puts him) and one assist line. The 900-px card
     (charts, TOP 5, tiles) stays as '자세히' (yagobi.fjlook = full). Solid colours only (the goal window is colour-keyed); the time line is a
     transform animation set once with the html. */
  var CCSS = '.fjq{position:relative;width:500px;height:128px;box-sizing:border-box;display:grid;grid-template-columns:102px minmax(0,1fr);background:#161616;border:1px solid #2e2e2e;border-radius:3px;overflow:hidden;color:#ededed;font-family:inherit;letter-spacing:-.01em;font-feature-settings:"tnum"}'
    + '.fjq *{box-sizing:border-box}.fjq-e{position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--tc,#7a1f2b)}'
    + '.fjq-ph{margin-left:6px;width:96px;height:126px;background:#242424;overflow:hidden;position:relative}.fjq-ph img,.fjq-ph .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:26px}'
    + '.fjq-tx{padding:12px 16px 0 16px;display:flex;flex-direction:column;gap:7px;min-width:0}'
    + '.fjq-nm{display:flex;align-items:baseline;gap:8px;white-space:nowrap;min-width:0;padding-right:86px}.fjq-nm small{font-size:15px;color:#b4b4b4;font-weight:600}.fjq-nm b{font-size:28px;font-weight:900;line-height:1;overflow:hidden;text-overflow:ellipsis}.fjq-nm .pk{color:#f2b134;font-size:15px;font-weight:900}'
    + '.fjq-mn{flex:none;align-self:center;background:#f2b134;color:#14100a;font-weight:800;font-size:14px;border-radius:2px;padding:1px 7px;line-height:20px}'
    + '.fjq-bt{position:absolute;top:10px;right:9px;display:flex;gap:14px;z-index:3}.fjq-sz{height:24px;border:0;border-radius:3px;padding:0 6px;background:#242424;color:#b4b4b4;font:700 12px/24px inherit;cursor:pointer;white-space:nowrap}.fjq-sz:hover{background:#3a3a3a;color:#fff}.fjq-x{width:24px;height:24px;border:0;border-radius:3px;background:#242424;color:#b4b4b4;font:800 12px/24px inherit;text-align:center;cursor:pointer;padding:0}.fjq-x:hover{background:#7a1f2b;color:#fff}'
    + '.fjq-l1{font-size:17px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjq-l1 b{font-size:22px;font-weight:900;color:#f2b134}.fjq-l1 .a{color:#f2b134}.fjq-l1 .f{color:#8a8a8a;font-weight:600}'
    + '.fjq-l2{font-size:14px;color:#b4b4b4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjq-l2 b{color:#ededed;font-weight:700}'
    + '.fjq-tm{position:absolute;left:6px;right:0;bottom:0;height:3px;background:#242424}.fjq-tm i{display:block;height:100%;background:#f2b134;transform-origin:left;animation:fjqT var(--d,6.5s) linear forwards}'
    + '@keyframes fjqT{from{transform:scaleX(1)}to{transform:scaleX(0)}}'
    /* beat 1 (app.js gwCalmHtml): GOAL · score · minute · what the goal means, in the same box */
    + '.fjq.g1{display:flex;align-items:center;gap:22px;padding-left:28px}.fjq.g1 .g{font-size:52px;font-weight:900;letter-spacing:.02em;line-height:1}'
    + '.fjq.g1 .s{display:flex;flex-direction:column;gap:7px;min-width:0}.fjq.g1 .r{font-size:19px;font-weight:700;display:flex;align-items:center;gap:9px;white-space:nowrap}.fjq.g1 .r b{font-size:25px;font-weight:900}.fjq.g1 .r b.on{color:#f2b134}.fjq.g1 .r span{overflow:hidden;text-overflow:ellipsis;max-width:110px}'
    + '.fjq.g1 .m{font-size:14px;font-weight:700;color:#b4b4b4;display:flex;gap:8px;align-items:center}.fjq.g1 .m em{font-style:normal;background:#f2b134;color:#14100a;border-radius:2px;padding:0 7px;line-height:20px}'
    /* a worn 중계 세트 paints #ovRoot (chat look); in the colour-keyed goal window the see-through band above the GOAL must stay see-through */
    + 'html body[class*="ysk-ovset-"] #ovRoot#ovRoot#ovRoot.gwin{background:transparent!important}'
    /* the coin shop's 📺 중계 세트 (v6-ovsets.css vars on body) dresses the box: solid set colour (the window is colour-keyed), set text/accent/number font */
    + 'html body[class*="ysk-ovset-"] .fjq{background:var(--os-solid,#161616);border-color:var(--os-ln,#2e2e2e);color:var(--os-tx,#ededed)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-nm b,.fjq-l1,.fjq-l2 b,.g,.r){color:var(--os-tx,#ededed)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-nm small,.fjq-l2,.m,.fjq-l1 .f){color:var(--os-mu,#b4b4b4)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-l1 b,.fjq-l1 .a,.r b.on,.fjq-nm .pk){color:var(--os-ac,#f2b134)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-l1 b,.r b,.fjq-mn){font-family:var(--os-num,inherit)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-mn,.m em,.fjq-tm i){background:var(--os-ac,#f2b134);color:var(--os-solid,#14100a)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-x,.fjq-tm,.fjq-ph){background:color-mix(in srgb,var(--os-solid,#161616) 82%,var(--os-tx,#fff))}'
    + '#ovRoot.gwin.alt .fjq-tm i{animation-play-state:paused}#ovRoot.gwin.alt .fjq{outline:3px dashed #f2b134;outline-offset:-3px}@media (prefers-reduced-motion:reduce){.fjq-tm i{animation:none}}';
  function ccss() { if (document.getElementById('fjq-css')) return; var st = document.createElement('style'); st.id = 'fjq-css'; st.textContent = CCSS; document.head.appendChild(st); }
  function calm(d, sh) {
    var h = H(), I = sh && sh.fjIn; if (!I || !I.who || !d) return null; ccss();
    var k = cn(I.who), sq = d.squad || [], p = sq.filter(function (q) { return q && cn(q.name) === k; })[0] || {}, cx = sh.cx || {};
    var addG = {}; addG[k] = I.lg ? I.tdy : 0; var LG = leaders(d, /^(골|득점|goals?)$/i, addG), me = LG ? LG.filter(function (r) { return r.n === k; })[0] : null;
    var lgN = me ? me.v : I.lg && cx.cn ? cx.cn : I.lg && cx.n && !cx.cn ? cx.n : null, seaN = cx.n || ((p.goals | 0) + I.tdy);
    var where = '';
    if (me) { var oth = LG.filter(function (r) { return r.n !== k; }); where = me.rk === 1 && !me.tie ? '득점 <span class="a">1위</span>' + (oth[0] ? ' <span class="f">· 2위와 ' + (me.v - oth[0].v) + '골 차</span>' : '') : me.rk === 1 ? '득점 <span class="a">공동 1위</span>' : '득점 ' + (me.tie ? '공동 ' : '') + me.rk + '위 <span class="f">· 1위와 ' + (LG[0].v - me.v) + '골 차</span>'; }
    var hit = null; if (STEPS.indexOf(seaN) >= 0 && seaN >= 10) hit = '시즌 ' + seaN + '골 달성';
    if (I.tdy >= 3) where = '<span class="a">해트트릭</span>' + (me && me.rk === 1 ? ' <span class="f">· 득점 1위</span>' : ''); else if (I.tdy === 2) where = '<span class="a">오늘 2골</span>' + (where ? ' <span class="f">·</span> ' + where.replace(/ <span class="f">· [^<]*<\/span>/, '') : '');
    else if (hit) where = '<span class="a">' + hit + '</span>' + (me && me.rk === 1 ? ' <span class="f">· 득점 1위</span>' : '');
    var nth = function (t, n) { return n === 1 ? t + ' <b>첫</b> 골' : t + ' <b>' + n + '</b>호골'; }, l1 = (lgN != null ? nth('리그', lgN) : nth('시즌', seaN)) + (where ? ' · ' + where : '');
    var l2 = '';
    if (I.ast) { var ka = cn(I.ast), addA = {}; addA[ka] = I.lg ? I.tdyA : 0; var LA = leaders(d, /^(도움|어시스트|assists?)$/i, addA), ma = LA ? LA.filter(function (r) { return r.n === ka; })[0] : null, pa = sq.filter(function (q) { return q && cn(q.name) === ka; })[0];
      l2 = '도움 <b>' + esc(ka) + '</b>' + (ma ? ' · 리그 ' + ma.v + '도움' + (ma.rk === 1 ? (ma.tie ? ', 공동 1위' : ', 1위') : ma.rk <= 5 ? ', ' + (ma.tie ? '공동 ' : '') + ma.rk + '위' : '') : pa ? ' · 시즌 ' + ((pa.assists | 0) + (I.tdyA || 1)) + '도움' : ''); }
    else l2 = esc(sh.mean || '') + (lgN != null && seaN > lgN ? (sh.mean ? ' · ' : '') + '모든 대회 ' + seaN + '골' : '');
    var pk = (h.pick && h.pick()) || null, isPk = pk && cn(pk.name) === k;
    var face = portrait(sh, 'fjq-img');
    var mn = sh.min != null && String(sh.min).replace(/['′\s]+$/, '') ? String(sh.min).replace(/['′\s]+$/, '') + '′' : '';
    var dur = (h.dur && h.dur()) || 6500;
    var html = '<div class="fjq" style="--tc:' + esc(sh.col || '#7a1f2b') + '"><span class="fjq-e"></span><div class="fjq-ph">' + face + '</div><div class="fjq-tx">'
      + '<div class="fjq-nm">' + (isPk ? '<span class="pk" title="내가 찍은 선수">★</span>' : '') + (fn(I.who) ? '<small>' + esc(fn(I.who)) + '</small>' : '') + '<b>' + esc(ln(I.who).toUpperCase()) + '</b>' + (mn ? '<span class="fjq-mn">' + mn + '</span>' : '') + '</div>'
      + '<div class="fjq-l1">' + l1 + '</div>' + (l2 ? '<div class="fjq-l2">' + l2 + '</div>' : '') + '</div>'
      + '<div class="fjq-bt" data-fjhot="1"><button type="button" class="fjq-sz" data-fjsz="full" title="큰 카드로 (설정 › 골 화면 크기와 같아요)">크게</button><button type="button" class="fjq-x" data-fjx="1" aria-label="닫기" title="이 골 카드 닫기">✕</button></div>'
      + '<span class="fjq-tm"><i style="--d:' + dur + 'ms"></i></span></div>';
    return { html: html, w: 500, h: 128, gx: false, calm: 1 };
  }

  // ── MOM block on top of the match report ──
  var MCSS = '.fjm{display:grid;grid-template-columns:118px minmax(0,1fr) 250px;gap:0;padding:0;overflow:hidden}.fjm-ph{padding:14px 0 14px 14px}.fjm-ph .fjm-fc{width:104px;height:124px;border-radius:9px;overflow:hidden;background:var(--soft);border:2px solid #f2c14e;position:relative}.fjm-fc img,.fjm-fc .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:28px}'
    /* fj-mom-fit-v1 (Fable 12-12 B1): the block sits in its own query box (.fjm-q). In the report's 2-column layout (@container ≤1150px) the rule
       '.gmd-rep>div>*{display:block;margin…!important}' hit the block; these win back and the box spans both columns. Below 720 px of its own width the block
       takes the narrow layout (photo + body, then MOM 횟수 and 오늘의 3인 under it) */
    + '.fjm-q{container:fjq/inline-size}.gmd-rep .fjm-q>.fjm{display:grid!important;margin:0!important}.gmd-rep .fjm-q>.fjm.fold{display:block!important}'
    + '@container (max-width:1150px){.gmd-rep .fjm-q{column-span:all}}'
    + '.fjm{position:relative}.fjm-x{position:absolute;top:8px;right:8px;z-index:2;width:26px;height:26px;border:0;border-radius:6px;padding:0;background:rgba(255,255,255,.08);color:inherit;font:900 13px/26px inherit;text-align:center;cursor:pointer;opacity:.75}.fjm-x:hover{opacity:1;background:#b8202a;color:#fff}.fjm-fl{display:none}.fjm-sd h5{padding-right:30px}.fjm.fold{min-height:0;padding:8px 14px}.fjm.fold>*:not(.fjm-fl):not(.fjm-x){display:none!important}.fjm.fold .fjm-x{display:none}.fjm.fold .fjm-fl{display:flex;grid-column:1/-1;align-items:center;gap:10px;font-size:14px;cursor:pointer}.fjm-fl b{font-weight:900}.fjm-fl em{font-style:normal;opacity:.75;margin-left:auto;font-size:12.5px}'
    + '.fjm-mc{padding:14px 16px;display:flex;flex-direction:column;gap:8px;min-width:0}.fjm-tt{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.fjm-tt b{font-size:12.5px;font-weight:800;padding:2px 8px;border-radius:5px;background:#f2c14e;color:#1a1300}.fjm-tt span{font-size:12.5px;font-weight:700;padding:2px 8px;border-radius:5px;background:var(--soft);color:var(--muted)}.fjm-tt span.ok{color:var(--ok)}'
    + '.fjm-nm{font-size:30px;font-weight:900;line-height:1.05;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-ln{font-size:13.5px;color:var(--muted)}'
    + '.fjm-sg{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.fjm-sg div{background:var(--soft);border-radius:7px;padding:5px 4px;text-align:center}.fjm-sg b{display:block;font-size:18px;font-weight:900}.fjm-sg span{font-size:11.5px;color:var(--muted)}.fjm-sg b.r{color:var(--ok)}'
    + '.fjm-why{font-size:13.5px;line-height:1.45}.fjm-why b{color:var(--acc,#c79a1e)}'
    + '.fjm-sd{border-left:1px solid var(--line);padding:14px 16px;display:flex;flex-direction:column;gap:7px;background:var(--soft2,transparent)}.fjm-sd h5{margin:0;font-size:12.5px;color:var(--muted);font-weight:700}.fjm-cnt{display:flex;align-items:baseline;gap:6px}.fjm-cnt b{font-size:30px;font-weight:900;color:var(--acc,#c79a1e);line-height:1}.fjm-cnt span{font-size:13px}'
    + '.fjm-mr{display:grid;grid-template-columns:minmax(0,1fr) auto;font-size:13px;padding:2px 0;border-bottom:1px solid var(--line)}.fjm-mr span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-mr.me{font-weight:800;color:var(--acc,#c79a1e)}'
    + '.fjm-3{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));border-top:1px solid var(--line)}.fjm-3>div{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:9px;align-items:center;padding:9px 14px;border-right:1px solid var(--line);min-width:0}.fjm-3>div:last-child{border-right:0}'
    + '.fjm-3 .fjm-sf{width:40px;height:46px;border-radius:7px;overflow:hidden;background:var(--soft)}.fjm-3 .fjm-sf img,.fjm-3 .fjm-sf .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:14px}.fjm-3 b{display:block;font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-3 small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-3 em{font-style:normal;font-size:18px;font-weight:900;color:var(--ok)}.fjm-3 em.t{color:var(--muted)}'
    + '';
  MCSS += '.fjm,.fjm-wait{grid-column:1/-1}.fjm{background-image:var(--fja-mom);background-size:100% 150px;background-repeat:no-repeat}.fjm-sg{grid-template-columns:repeat(var(--n,6),minmax(0,1fr))}.fjm-sg div{text-align:left;padding:6px 9px 7px}.fjm-sg b small{font-size:12px;font-weight:700;margin-left:2px;color:var(--muted)}'
    + '.fjm-sg em{display:block;font-style:normal;font-size:11px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjm-sg u{display:block;height:4px;border-radius:2px;background:var(--line);margin-top:4px;overflow:hidden}.fjm-sg u i{display:block;height:100%;background:#f2c14e}'
    + '.fjm-sg div.rt{background:#2a2108;border:1px solid #6b4d12}.fjm-sg div.rt b{color:#ffd166;font-size:22px}.fjm-sg div.rt span{color:#e9c46a}'
    + '.fjm-st{display:flex;gap:10px;align-items:center;font-size:13.5px;border-left:3px solid #f2c14e;padding:3px 0 3px 10px}.fjm-st b{font-size:11.5px;color:var(--acc,#c79a1e);font-weight:800;flex:none}'
    + '.fjm-pk{font-size:12.5px;font-weight:800;padding:2px 9px;border-radius:5px;border:1px solid var(--line);color:var(--muted)}.fjm-pk.ok{border-color:var(--acc,#f2c14e);color:var(--acc,#c79a1e);background:rgba(var(--acc-rgb,242,193,78),.12)}'
    + '.fjm-ft{display:flex;align-items:center;gap:8px;margin-top:auto}.fjm-ft .chip{font-size:12px;font-weight:800;padding:2px 8px;border-radius:5px;background:#f2c14e;color:#1a1300}.fjm-ft button{margin-left:auto;font:inherit;font-size:12.5px;font-weight:700;padding:4px 12px;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:inherit;cursor:pointer}';
  MCSS += '@container fjq (max-width:720px){.fjm{grid-template-columns:96px minmax(0,1fr)}.fjm-sd{grid-column:1/-1;border-left:0;border-top:1px solid var(--line)}.fjm-sd h5{padding-right:0}.fjm-ph .fjm-fc{width:84px;height:100px}.fjm-sg{grid-template-columns:repeat(3,minmax(0,1fr))}.fjm-3{grid-template-columns:1fr}.fjm-3>div{border-right:0;border-bottom:1px solid var(--line)}.fjm-nm{font-size:24px}.fjm-ft{flex-wrap:wrap}.fjm-ft button{margin-left:0}}';   // fj-mom-fit-v1: narrow layout last, so it beats the --n grid above
  function grp(p, sq) { var ps = String((sq && sq.pos) || p.pos || ''); if (/GK|골키퍼/i.test(ps) || (!ps && p.saves > 0)) return 'gk'; if (/^(D|WB)|수비|풀백|윙백/i.test(ps)) return 'df'; if (/^ST|FW|공격수|스트라이커/i.test(ps)) return 'fw'; return 'mf'; }
  // 방송 플러그인 shows 4 fixed cells; ours: FM rating first, then cells that fit the position (with the small 'how' line and a bar where it is a rate)
  function cellsFor(p, sq, rt) {
    var C = [], pct = function (a, b) { return b > 0 ? Math.round(a / b * 100) : null; }, c = function (k, v, u, sub, bar) { if (v == null || v === '' || isNaN(+String(v).replace('/', ''))) { if (v == null) return; } C.push({ k: k, v: v, u: u || '', sub: sub || '', bar: bar }); };
    var pc = p.passes > 0 && p.passesOk != null ? pct(p.passesOk, p.passes) : null, g = grp(p, sq);
    if (g === 'gk') { c('선방', p.saves | 0, '회', '이번 경기'); c('실점', p.conceded != null ? p.conceded : null, '골'); c('패스 성공률', pc, '%', p.passes ? p.passesOk + ' / ' + p.passes + '회' : '', pc); }
    else if (g === 'df') { c('태클', p.tackles | 0, '회', '이번 경기'); c('가로채기', p.interceptions | 0, '회', '이번 경기'); c('패스 성공률', pc, '%', p.passes ? p.passesOk + ' / ' + p.passes + '회' : '', pc); if (p.goals || p.assists) c('골 · 도움', (p.goals | 0) + ' · ' + (p.assists | 0), ''); else c('공 뺏김', p.lost != null ? p.lost : null, '회'); }
    else if (g === 'fw') { c('골 · 도움', (p.goals | 0) + ' · ' + (p.assists | 0), ''); c('슈팅', p.shots | 0, '회', '유효 ' + (p.onTarget | 0), p.shots ? pct(p.onTarget | 0, p.shots) : null); c('xG', p.xg != null ? (+p.xg).toFixed(2) : null, '', p.goals ? '넣은 골 ' + p.goals : ''); c('드리블', p.dribbles != null ? p.dribbles : null, '회'); }
    else { c('키패스', p.keyPasses | 0, '회', '이번 경기'); c('패스 성공률', pc, '%', p.passes ? p.passesOk + ' / ' + p.passes + '회' : '', pc); c('골 · 도움', (p.goals | 0) + ' · ' + (p.assists | 0), ''); c('xA', p.xa != null ? (+p.xa).toFixed(2) : null, '', p.tackles ? '태클 ' + p.tackles : ''); }
    if (p.km > 0 && C.length < 5) c('뛴 거리', (+p.km).toFixed(1), 'km');
    return C.slice(0, 5);
  }
  function story(p, us, them, mineM) { var b = []; if (p.goals) b.push(p.goals === 1 ? '1골' : p.goals + '골'); if (p.assists) b.push(p.assists + '도움'); if (p.saves >= 3) b.push('선방 ' + p.saves + '회'); if (p.tackles >= 3) b.push('태클 ' + p.tackles + '회'); if (p.interceptions >= 2) b.push('가로채기 ' + p.interceptions + '회'); if (p.keyPasses >= 2) b.push('키패스 ' + p.keyPasses + '회'); if (p.onTarget >= 2) b.push('유효 슈팅 ' + p.onTarget + (p.shots ? ' / ' + p.shots : '')); if (p.dribbles >= 3) b.push('드리블 ' + p.dribbles + '회'); if (p.xg >= 0.5 && !p.goals) b.push('xG ' + (+p.xg).toFixed(2));
if (mineM && them === 0 && /gk|df/.test(p._g || '')) b.push('무실점'); return b.slice(0, 5).join(' · '); }
  function mcss() { art(); if (document.getElementById('fjm-css')) return; var st = document.createElement('style'); st.id = 'fjm-css'; st.textContent = MCSS; document.head.appendChild(st); }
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
    pm._g = grp(pm, sq); var CC = cellsFor(pm, sq, rt);
    var cells = ['<div class="rt"><span>평점</span><b>' + (r1(rt) || '–') + '</b><em>FM 공식</em></div>'].concat(CC.map(function (x) { return '<div><span>' + x.k + '</span><b>' + esc(x.v) + (x.u ? '<small>' + x.u + '</small>' : '') + '</b>' + (x.sub ? '<em>' + esc(x.sub) + '</em>' : '') + (x.bar != null ? '<u><i style="width:' + Math.max(0, Math.min(100, x.bar)) + '%"></i></u>' : '') + '</div>'; }));
    // season count from 야고비's own match log (this club, this season)
    var cnt = {}, seasonStart = null; try { var L = h.mcStore ? (h.mcStore(d).list || []) : []; var dt = String(r.date || '').slice(0, 10), yr = +dt.slice(0, 4), mo = +dt.slice(5, 7); seasonStart = (mo >= 7 ? yr : yr - 1) + '-07-01';
      L.forEach(function (x) { if (!x || !x.potm || String(x.date || '') < seasonStart) return; var xm = x.mineHome != null ? x.mineHome : cn(x.home) === cn(d.club); if (!((xm ? x.hMen : x.aMen) || []).some(function (p) { return p && cn(p.name) === cn(x.potm); })) return; cnt[cn(x.potm)] = (cnt[cn(x.potm)] || 0) + 1; });
      if (mineM && !L.some(function (x) { return x && x.id === r.id; })) cnt[pk] = (cnt[pk] || 0) + 1; } catch (e) { }
    var rk = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; }), my = cnt[pk] || 0, pos = rk.indexOf(pk) + 1;
    var side = mineM && my ? '<div class="fjm-sd"><h5>이번 시즌 MOM 횟수 · 야고비가 본 경기</h5><div class="fjm-cnt"><b>' + my + '</b><span>번째' + (pos === 1 ? ' · 팀 1위' : pos ? ' · 팀 ' + pos + '위' : '') + '</span></div>' + rk.slice(0, 3).map(function (n) { return '<div class="fjm-mr' + (n === pk ? ' me' : '') + '"><span>' + esc(ln(n)) + '</span><span>' + cnt[n] + '</span></div>'; }).join('') + '</div>'
      : '<div class="fjm-sd"><h5>오늘 야고비 점수 TOP 3</h5>' + T.slice(0, 3).map(function (e, i) { return '<div class="fjm-mr' + (i === 0 ? ' me' : '') + '"><span>' + esc(ln(e.m.name)) + '</span><span>' + (r1(e.m.rating) || '') + '</span></div>'; }).join('') + '</div>';
    var face = function (p, cls, opp) { var q = (d.squad || []).filter(function (s) { return s && cn(s.name) === cn(p.name); })[0]; var ol = opp ? (mh ? r.awayLogo : r.homeLogo) : undefined; return h.faceHtml ? h.faceHtml(q ? q.id : (p.id != null ? p.id : null), p.name, cls, opp ? (ol != null ? ol : null) : undefined) : ''; };   // fj-mom-opp-v1 (PC 221: their MOM showed a shirt silhouette): FM gives no photo id for their men, so their club crest stands in
    // 오늘의 3인: our best two besides the MOM (by rating), and the best of theirs (when the MOM is not already theirs)
    var oth = ours.filter(function (p) { return cn(p.name) !== pk && p.rating > 0; }).sort(function (x, y) { return y.rating - x.rating; }).slice(0, mineM ? 2 : 3);
    var opp = mineM ? theirs.filter(function (p) { return p.rating > 0; }).sort(function (x, y) { return y.rating - x.rating; })[0] : null;
    var line = function (p, isOpp) { var b = []; if (p.goals > 0) b.push(p.goals + '골'); if (p.assists > 0) b.push(p.assists + '도움'); if (p.saves > 0) b.push('선방 ' + p.saves); if (!b.length && p.keyPasses > 0) b.push('키패스 ' + p.keyPasses); if (!b.length && p.tackles > 0) b.push('태클 ' + p.tackles); return (isOpp ? '상대 최고' + (b.length ? ' · ' : '') : '') + b.join(' · '); };
    var three = oth.concat(opp ? [opp] : []).slice(0, 3);
    var tr = three.length ? '<div class="fjm-3">' + three.map(function (p) { var o2 = p === opp; return '<div><div class="fjm-sf">' + face(p, 'fjm-img', o2) + '</div><div style="min-width:0"><b>' + esc(cn(p.name)) + '</b><small>' + esc(line(p, o2) || (h.posName ? h.posName(p.pos) || '' : '')) + '</small></div><em' + (o2 ? ' class="t"' : '') + '>' + (r1(p.rating) || '') + '</em></div>'; }).join('') + '</div>' : '';
    var ttl = '<div class="fjm-tt"><b>MOM 오늘의 선수</b>' + (yTop ? (same ? '<span class="ok">FM 선정 = 야고비 점수 1위</span>' : '<span>FM 선정 · 야고비 1위는 ' + esc(ln(T[0].m.name)) + '</span>') : '') + '</div>';
    var pos2 = sq && h.posName ? h.posName(sq.pos) || '' : '', mins = pm.min != null ? (pm.min >= 90 ? '풀타임 · ' : '') + pm.min + '분' : '';
    var them = +(mh ? r['as'] : r.hs) || 0, st = story(pm, us, them, mineM), cm = r.comp || r.competition || '';
    var pkk = (h.pick && h.pick(r)) || null, pkH = '';
    if (pkk && pkk.name) { var hit = cn(pkk.name) === pk; pkH = '<span class="fjm-pk' + (hit ? ' ok' : '') + '">★ 내 예측 ' + esc(ln(pkk.name)) + (hit ? ' · 적중!' : ' · 아쉽게 빗나감') + (pkk.season ? ' · 시즌 ' + pkk.season[0] + ' / ' + pkk.season[1] + '경기' : '') + '</span>'; }
    var foot = '<div class="fjm-ft">' + pkH + (cm ? '<span class="chip">' + esc(cm) + ' · FT ' + esc(r.hs) + '-' + esc(r['as']) + '</span>' : '') + (mineM ? '<button data-pid="' + esc(cn(pm.name)) + '">기록 더 보기</button>' : '') + '</div>';
    /* fj-x-v1 (jacob 12-12 16:36 KST '끌수있게 오른쪽 위 x'): ✕ folds the block to one line (remembered for every match), pressing again opens it */
    var fold = false; try { fold = localStorage.getItem('yagobi.fj.momfold') === '1'; } catch (e) { } foldOn();
    var fl = '<div class="fjm-fl" data-fjmx="1"><b>MOM</b><span>' + esc(cn(pm.name)) + (r1(rt) ? ' · 평점 ' + r1(rt) : '') + (st ? ' · ' + esc(st.split(' · ').slice(0, 2).join(' · ')) : '') + '</span><em>펼치기 ▾</em></div><button type="button" class="fjm-x" data-fjmx="1" aria-label="접기" title="접기 / 펼치기">' + (fold ? '\u25BE' : '\u2715') + '</button>';
    return '<div class="fjm-q"><div class="card gmd-c fjm' + (fold ? ' fold' : '') + '">' + fl + '<div class="fjm-ph"><div class="fjm-fc">' + face(pm, 'fjm-img', !mineM) + '</div></div>'
      + '<div class="fjm-mc">' + ttl + '<div class="fjm-nm">' + esc(cn(pm.name)) + '</div><div class="fjm-ln">' + esc([mineM ? pos2 : '상대 · ' + cn(mh ? r.away : r.home), mins].filter(Boolean).join(' · ')) + '</div><div class="fjm-sg" style="--n:' + cells.length + '">' + cells.join('') + '</div>' + (st ? '<div class="fjm-st"><b>경기 이야기</b><span>' + esc(st) + '</span></div>' : '') + (why.length ? '<div class="fjm-why">왜 이 선수? ' + why.join(' · ') + '</div>' : '') + foot + '</div>'
      + side + tr + '</div></div>';
  }
  function foldOn() { if (Y.__fjmx) return; Y.__fjmx = 1; document.addEventListener('click', function (e) { var t = e.target && e.target.closest && e.target.closest('[data-fjmx]'); if (!t) return; var c = t.closest('.fjm'); if (!c) return; e.preventDefault(); e.stopPropagation(); var f = !c.classList.contains('fold'); try { localStorage.setItem('yagobi.fj.momfold', f ? '1' : '0'); } catch (er) { } [].forEach.call(document.querySelectorAll('.fjm'), function (x) { x.classList.toggle('fold', f); var b = x.querySelector('.fjm-x'); if (b) b.textContent = f ? '\u25BE' : '\u2715'; }); }, true); }
  Y.mods = Y.mods || {}; Y.mods.fjcard = { goal: goal, goalModel: goalModel, data: data, calm: calm, ccss: function () { ccss(); }, mom: mom, _leaders: leaders, _milestone: milestone };
})();
