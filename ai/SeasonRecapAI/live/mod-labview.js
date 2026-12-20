// Data Lab view. Gameplay-independent hooks are supplied by the live host.
(function (Y) {
  'use strict';
  Y.mods.labview = function ({state, matchOnNow, labLeagueKey, api, LAB_M, labLeagueMetric, labLeagueScore, num, esc, labExpPts, clubLogo, loadJson, careerKey, ymd, getSim, zoneLabel, pct, md, zoneCuts, teamLogo, labCardScope, labCardHtml, labCards, $, toast, labPins, seedOf, el, loadMod, setMode, showView, saveJson, cleanName, perfAll, labLeague, labPlayers, posName, faceHtml, labFormTable, modPiece, gx7Slot, matchLogKey, mcThisSeason, isFriendlyComp}) {
  const shared=Y.mods.labShared || (Y.mods.labShared={});
  const preseason=d=>d.phase==='preseason'||d.phase==='pre';
  // Cards, percentiles, player maps and comparisons all call the legacy ID-only
  // labPlayers. Scope its inputs without changing the live or archived snapshot.
  function labSource(d) {
    const src=d.stats;
    if (!src) return d;
    const date=String(src.date||'').slice(0,10), today=String(d.gameDate||'').slice(0,10);
    if (preseason(d) || src.club && src.club!==d.club || src.season && src.season!==d.season ||
        src.career && src.career!==d.career && src.career!==d.careerRaw ||
        date && (!/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0,10)!==date || today && date>today))
      return {...d,stats:null};
    if (!Array.isArray(src.players)) return {...d,stats:{...src,players:[]}};
    const squad=(d.squad||[]).filter(p=>p && p.name);
    const byPlayer=new Map();
    for (const row of src.players) {
      if (!row?.name || !row.s) continue;
      const found=squad.filter(p=>cleanName(p.name)===cleanName(row.name) &&
        (row.id==null || p.id==null || String(row.id)===String(p.id)));
      if (found.length!==1) continue;
      const p=found[0];
      if (p.id!=null && squad.some(q=>q!==p && String(q.id)===String(p.id))) continue;
      byPlayer.set(p,byPlayer.has(p)?null:{...row,id:p.id,name:p.name});
    }
    return {...d,stats:{...src,players:[...byPlayer.values()].filter(Boolean)}};
  }
  shared.source=labSource;
  shared.events=mcThisSeason;
  function labLeagueLoad(d) {
    if (preseason(d) || d.archive) return;
    var career = d.careerRaw || d.career, day = String(d.gameDate || '').slice(0, 10);
    if (state.view !== 'lab' || !career || !day || !d.division || matchOnNow()) return;
    var key = labLeagueKey(d), memo = state.labLeagueDay;
    if (memo && memo.key === key && (memo.busy || Date.now() < memo.retry ||
        (memo.base && (memo.base.cards || memo.base.date === day)))) return;
    // An early {} during the DLL warm-up is not a whole day's negative cache.
    // Retry only on a later lab render, never by polling in the background.
    memo = state.labLeagueDay = { key: key, base: memo && memo.key === key ? memo.base : null, busy: true };
    function finish(b) {
      if (state.labLeagueDay !== memo) return;
      memo.busy = false; memo.retry = Date.now() + 75000;
      if (!b || b.c !== career || b.div !== d.division || !b.date || b.date > day ||
          (b.season && d.season && b.season !== d.season) || !b.n || !b.q || !Array.isArray(b.p)) return;
      memo.base = b;
      if (!state.data || labLeagueKey(state.data) !== key) return;
      if (state.view === 'lab' && !matchOnNow()) renderLab(state.data);
      else (state.dirty || (state.dirty = {})).lab = true;
    }
    api('/api/lab/league?c=' + encodeURIComponent(career)).then(finish, function () { finish(null); });
  }
  function labLeagueStyle() {
    if (document.getElementById('dlg-css')) return;
    var s = document.createElement('style'); s.id = 'dlg-css';
    s.textContent =
      '.dlg-pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;max-width:1294px;margin-inline:auto;align-items:start}.dlg-pair>.rvx-col{min-width:0;width:100%}'
      + '@media(max-width:1020px){.dlg-pair{grid-template-columns:minmax(0,1fr)}}'
      + '.card.dlg-pct{box-sizing:border-box;max-width:640px;width:100%;margin-inline:auto;min-width:0;container-type:inline-size}'
      + '.dlg-pct .dlg-body{--fg:#f3f5f9;--sub:#b8c1d0;--track:#363d49;--mid:#ced6df;--hi:#68e0ba;--lo:#ffac82;--panel:#1e232c;--chip:#303744;--line2:#353d4a;'
      + 'background:var(--panel);color:var(--fg);border-radius:12px;padding:12px 14px;font-size:12px;font-variant-numeric:tabular-nums;line-height:1.4}'
      + 'html[data-theme=light] .dlg-pct .dlg-body{--fg:#162338;--sub:#475569;--track:#dee5eb;--mid:#475569;--hi:#00634e;--lo:#943912;--panel:#f7f9fc;--chip:#e5ebf3;--line2:#d7dfe9}'
      + '.dlg-body .dlg-head,.dlg-body .dlg-chips,.dlg-body .dlg-name,.dlg-body .dlg-cap{display:flex;align-items:center;gap:6px;white-space:nowrap}'
      + '.dlg-body .dlg-head{justify-content:space-between;gap:10px}.dlg-body .dlg-id{min-width:0;flex:1}.dlg-body .dlg-name{font-weight:700}'
      + '.dlg-body select#labWho{min-width:0;max-width:100%;height:27px;padding:2px 5px;border-radius:6px;border:1px solid transparent;background-color:var(--chip);color:var(--fg);font-size:14px;font-weight:750;text-overflow:ellipsis}'
      + '.dlg-body .dlg-meta,.dlg-body .dlg-note,.dlg-body .dlg-cap{color:var(--sub);font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dlg-body .dlg-meta{margin-top:4px}'
      + '.dlg-body .dlg-chips{gap:3px;background:var(--chip);border-radius:18px;padding:3px}.dlg-body .dlg-chips button{border:0;border-radius:14px;font:inherit;font-size:11.5px;font-weight:700;min-height:25px;padding:3px 9px;color:var(--fg);background:transparent;cursor:pointer;white-space:nowrap}'
      + '.dlg-body .dlg-chips button[aria-pressed=true]{background:#ffb233;color:#20170b}.dlg-body .dlg-chips button:disabled{color:var(--sub);opacity:1;cursor:default}'
      + '.dlg-body .dlg-sum{font-weight:650;margin:9px 0 5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dlg-body .dlg-good{color:var(--hi)}.dlg-body .dlg-low{color:var(--lo)}'
      + '.dlg-body .dlg-cap{justify-content:space-between;border-top:1px solid var(--line2);padding-top:6px;margin-top:7px;font-weight:650}.dlg-body .dlg-row{display:grid;grid-template-columns:75px 50px minmax(24px,1fr) 27px;align-items:center;gap:9px;white-space:nowrap;height:25px;max-height:26px;box-sizing:border-box}'
      + '.dlg-body .dlg-val,.dlg-body .dlg-pc{text-align:right;color:var(--fg)}.dlg-body .dlg-pc{font-size:13px;font-weight:800}.dlg-body .dlg-track{height:11px;position:relative;background:var(--track);overflow:hidden;border-radius:3px}'
      + '.dlg-body .dlg-track i{height:100%;display:block;border-radius:3px}.dlg-body .dlg-track:after{content:"";position:absolute;left:50%;top:0;bottom:0;width:1.5px;background:var(--mid)}'
      + '.dlg-body .dlg-foot{padding-top:8px;border-top:1px solid var(--line2);margin-top:7px}.lcard .lc-row em .dlg-rank{display:block;white-space:nowrap;font-size:11px;line-height:14px;opacity:1;font-weight:600;letter-spacing:0;color:inherit}'
      + ".lab-deck h3.dlc-head{display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap;height:auto;white-space:normal;overflow:visible}"
      + ".lab-deck .dlc-head small{display:inline-block;white-space:normal;line-height:1.7;margin:0}"
      + ".dlc-switch,#dlc-hint,.lcard.dlc-card{--dc-bg:#1b172b;--dc-ink:#f8f7ff;--dc-sub:#cecbe1;--dc-line:#514964;--dc-row:#302a42;--dc-on:#ffe18a;--dc-active:#241b0d;--dc-mine:#164763;--dc-mine-fg:#f3fbff;--dc-edge:#76defe;--dc-first:#543975}"
      + "html[data-theme=light] :is(.dlc-switch,#dlc-hint){--dc-bg:#faf9ff;--dc-ink:#211c35;--dc-sub:#514b67;--dc-line:#cbc5dc;--dc-row:#eeebf7;--dc-on:#54368a;--dc-active:#ffffff;--dc-mine:#d4ecff;--dc-mine-fg:#082f55;--dc-edge:#075794;--dc-first:#e1d6fc}"
      + ".dlc-switch{display:inline-flex;align-items:center;padding:2px;gap:2px;background:var(--dc-row);border:1px solid var(--dc-line);border-radius:20px;font-variant-numeric:tabular-nums}"
      + ".dlc-switch button{border-radius:16px;border:0;background:transparent;color:var(--dc-ink);font:inherit;font-size:12px;font-weight:700;line-height:18px;min-height:24px;padding:2px 10px;white-space:nowrap;cursor:pointer}"
      + ".dlc-switch button[aria-pressed=true]{color:var(--dc-active);background:var(--dc-on)}"
      + ".dlc-switch button:disabled{opacity:1;cursor:default;color:var(--dc-sub)}"
      + ".dlc-switch button:focus-visible,.dlc-card button:focus-visible{outline:2px solid var(--dc-ink);outline-offset:1px}"
      + "#dlc-hint{margin:2px 0 8px;width:fit-content;max-width:100%;border-radius:5px;background:var(--dc-bg);color:var(--dc-sub);font-size:12px;line-height:18px;padding:3px 8px}"
      + ".lcard.dlc-card{position:relative;box-sizing:border-box;display:flex;flex-direction:column;gap:0;min-width:0;padding:10px 12px;color:var(--dc-ink);font-variant-numeric:tabular-nums;line-height:1.25}"
      + ".lab-cards .lcard.dlc-card{height:347px;min-height:0}"
      + ".lcard.dlc-card.big{height:auto;min-height:0;padding:18px}"
      + ".lcard.dlc-card.pinned{border-color:var(--dc-on)}"
      + ".dlc-card .dlc-kick,.dlc-card .dlc-sub,.dlc-card .dlc-title h4,.dlc-card .dlc-row b,.dlc-card .dlc-row small,.dlc-card .dlc-best b{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}"
      + ".dlc-card .dlc-kick{font-size:11.5px;line-height:21px;padding-right:68px;color:var(--dc-sub)}"
      + ".dlc-card .dlc-title{display:flex;align-items:center;gap:4px;justify-content:space-between;min-height:26px;margin:1px 0}"
      + ".dlc-card .dlc-title h4{margin:0;background:none;padding:0 0 0 7px;border:0;border-left:3px solid var(--dc-on);font-size:15px;line-height:21px;color:var(--dc-ink)}"
      + ".dlc-card .dlc-switch button{min-height:20px;line-height:18px;padding:1px 8px;font-size:11px}"
      + ".dlc-card .dlc-sub,.dlc-card .dlc-foot{color:var(--dc-sub);font-size:11.5px;line-height:17px}"
      + ".dlc-card .dlc-foot{font-weight:700;font-size:11px;padding:2px 3px 0;margin-top:auto}"
      + ".dlc-card .dlc-list{flex:1;display:flex;flex-direction:column;min-height:0;gap:2px;margin:5px 0 0}"
      + ".dlc-card .dlc-row,.dlc-card .dlc-best{display:flex;min-width:0;align-items:center;gap:5px;font-size:12px;line-height:17px;white-space:nowrap;color:var(--dc-ink)}"
      + ".dlc-card .dlc-row{box-sizing:border-box;flex:1 1 0;min-height:19px;max-height:34px;border-radius:12px;background:var(--dc-row);padding:0 7px 0 4px}"
      + ".dlc-card .dlc-row i{flex:0 0 16px;text-align:center;font-size:11px;font-style:normal;font-weight:700}"
      + ".dlc-card .dlc-pic{flex:0 0 17px;display:flex;justify-content:center;align-items:center;overflow:hidden}"
      + ".dlc-card .dlc-pic :is(img,.logo,.face,.initials,svg){width:17px;height:17px;max-width:17px;object-fit:contain}"
      + ".dlc-card .dlc-row b{flex:0 1 auto;font-weight:700}"
      + ".dlc-card .dlc-row small{flex:0 2 auto;max-width:50%;font-size:11px;color:var(--dc-sub);opacity:1}"
      + ".dlc-card .dlc-row em,.dlc-card .dlc-best em{flex:none;margin-left:auto;color:inherit;font-weight:800;font-style:normal}"
      + ".dlc-card .dlc-row.first{background:var(--dc-first)}"
      + ".dlc-card .dlc-row.mine{background:var(--dc-mine);color:var(--dc-mine-fg);box-shadow:inset 3px 0 var(--dc-edge)}"
      + ".dlc-card .dlc-row.mine small{color:inherit}"
      + ".dlc-card .dlc-row.gap{position:relative}.dlc-card .dlc-row.gap::before{content:'';position:absolute;left:8px;right:8px;top:-2px;border-top:1px dashed var(--dc-edge);opacity:.6}"
      + ".dlc-card .dlc-best{padding:4px 6px 0;border-top:1px solid var(--dc-line);margin:4px 0 0;font-size:11.5px}"
      + ".dlc-card .dlc-best b{color:var(--dc-edge)}"
      + ".dlc-card.big .dlc-list{flex:auto;margin:10px 0;gap:4px}"
      + ".dlc-card.big .dlc-row{flex:auto;min-height:32px;font-size:14px;gap:8px}"
      + ".dlc-card.big .dlc-row small,.dlc-card.big .dlc-best{font-size:13px}"
      + ".dlc-card.big .dlc-title h4{font-size:18px}"
      + ".lcard.dlc-card :is(.lc-snap,.lc-pin){top:7px;opacity:1;color:var(--dc-ink);background:var(--dc-row)}"
      + ".lcard.dlc-card .lc-pin.on{background:var(--dc-on);color:var(--dc-active)}"
      + "@media(max-width:1350px){.lab-cards .lcard.dlc-card{padding-inline:8px}.dlc-card .dlc-row{gap:3px}.dlc-card .dlc-row small{max-width:32%}}"
      + '@container(max-width:458px){.dlg-body .dlg-head{align-items:flex-start;flex-direction:column;gap:6px}.dlg-body .dlg-id{width:100%}.dlg-body .dlg-row{gap:5px;grid-template-columns:68px 42px minmax(20px,1fr) 24px}.dlg-body .dlg-sum{font-size:11px}}';
    document.head.appendChild(s);
  }
  function labLeagueBars(d, list, who, ctx, options) {
    var p = who.p, g = ctx.group(p), b = ctx.base && Object.keys(ctx.base.q).length ? ctx.base : null, pref = state.labBaseChoice;
    if (!pref) { try { pref = localStorage.getItem('yagobi.lab.base'); } catch (e) { } }
    var names = { CB: '센터백', FB: '풀백·윙백', CM: '중앙 미드필더', W: '윙어', AM: '공격형 미드필더', ST: '공격수' };
    var keys = ctx.keys.slice(0, 10), labels = {};
    if(!keys.some(k=>Number.isFinite(who.v[k])))keys=['goals','assists'];
    LAB_M.forEach(function (m) { labels[m[0]] = m[1]; });
    var available = !!(p.minutes >= 450 && g && b && keys.some(function (k) { return labLeagueMetric(b, g, k, who.v[k]); }));
    var league = available && pref !== 'sq', pool = list, basis, hint = '';
    if (league) basis = (d.division || '리그') + ' ' + names[g] + ' ' + b.n[g] + '명 · 450분+';
    else {
      var line = function (x) { return ({ CB: '수비수', FB: '수비수', CM: '미드필더', W: '미드필더', AM: '미드필더', ST: '공격수' })[ctx.group(x.p)] || ''; };
      var same = list.filter(function (x) { return line(who) && line(who) === line(x); });
      if (same.length >= 6) pool = same;
      basis = '우리 팀 ' + (pool === same ? line(who) : '필드 선수') + ' ' + pool.length + '명 · 180분+';
      if (!ctx.base) hint = '리그 비교는 다음 리그 경기 뒤부터 나와요';
      else if (!available) hint = p.minutes < 450 ? '450분 이상 뛰면 리그와 비교할 수 있어요' : '같은 포지션의 리그 기록이 부족해요';
    }
    var rows = [];
    keys.forEach(function (k, i) {
      var x = who.v[k], r;
      if (!Number.isFinite(x)) return;
      if (league) r = labLeagueMetric(b, g, k, x);
      else {
        var a = pool.map(function (z) { return z.v[k]; }).filter(Number.isFinite)
          .map(function (v) { return Math.round((v + Number.EPSILON) * 100) / 100; }).sort(function (a, b) { return a - b; });
        r = labLeagueScore(a, x, a.length, false);
      }
      if (r) rows.push({ label: labels[k], section: i < 2 ? '공격' : i < 7 ? '찬스 만들기' : '수비·패스',
        value: k === 'pcp' ? num(x, 0) + '%' : num(x, 2), pc: r.pc, n: r.n });
    });
    var top = rows.slice().sort(function (a, b) { return b.pc - a.pc; }), low = top[top.length - 1];
    var strengths = top.filter(function (r) { return r.pc >= 80; }).slice(0, 2).map(function (r) { return r.label; });
    var sum = [];
    if (strengths.length) sum.push('<span class="dlg-good">강점 · ' + strengths.join(', ') + '</span>');
    if (low && low.pc <= 30) sum.push('<span class="dlg-low">보완 · ' + low.label + '</span>');
    if (!sum.length && top.length) sum.push('가장 높은 기록 · ' + top[0].label + ' ' + top[0].pc + '백분위');
    var chip = function (k, text) { return '<button type="button" data-dlgbase="' + k + '" aria-pressed="' + (league === (k === 'lg')) + '"' + (k === 'lg' && !available ? ' disabled aria-describedby="dlg-base-hint"' : '') + '>' + text + '</button>'; };
    var html = '<div class="dlg-body"><div class="dlg-head"><div class="dlg-id"><div class="dlg-name"><select id="labWho" aria-label="비교 선수">' + options + '</select>'
      + (p.age ? esc(p.age) + '세 · ' : '') + num(p.minutes) + '분</div><div class="dlg-meta" title="' + esc(basis) + '">' + esc(basis) + '</div></div>'
      + '<div class="dlg-chips" role="group" aria-label="비교 기준">' + chip('sq', '우리 팀') + chip('lg', '리그 같은 포지션') + '</div></div>'
      + (hint ? '<div id="dlg-base-hint" class="dlg-note">' + hint + '</div>' : '')
      + '<div class="dlg-sum">' + (sum.join('　') || '비교할 세부 기록이 아직 부족해요') + '</div>';
    var section = '';
    rows.forEach(function (r, i) {
      if (section !== r.section) {
        section = r.section;
        html += '<div class="dlg-cap"><span>' + section + '</span>' + (!i ? '<span>90분당 기록 · 백분위</span>' : '') + '</div>';
      }
      var color = r.pc >= 80 ? '#42b58d' : r.pc >= 60 ? '#95c86c' : r.pc >= 40 ? '#d3b953' : r.pc >= 20 ? '#e88c4b' : '#dc646c';
      var tip = r.label + ' ' + r.value + ' · ' + r.n + '명 기준 ' + r.pc + '백분위';
      html += '<div class="dlg-row" title="' + esc(tip) + '"><span>' + r.label + '</span><span class="dlg-val">' + r.value +
        '</span><span class="dlg-track" aria-hidden="true"><i style="width:' + r.pc + '%;background:' + color + '"></i></span><span class="dlg-pc">' + r.pc + '</span></div>';
    });
    return html + (rows.length ? '<div class="dlg-note dlg-foot">가운데 선은 ' + (league ? '리그' : '우리 팀') + ' 중앙값 · 백분위 1–99' + (league && (b.n[g] > 120 || (b.q21 && b.n[g] > 21)) ? ' (추정)' : '') + '</div>' : '') + '</div>';
  }
  function labDumbbell(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3 && r.points != null; }); if (rows.length < 4) return '';
    var list = rows.map(function (r) { return { r: r, x: labExpPts(r) }; });
    // Scaled so the league's expected points add up to its real points: the gap then reads as better or worse than the goals suggest.
    var sumX = list.reduce(function (t, z) { return t + z.x; }, 0), sumP = list.reduce(function (t, z) { return t + z.r.points; }, 0), k0 = sumX > 0 ? sumP / sumX : 1;
    list.forEach(function (z) { z.x *= k0; }); list.sort(function (a, b) { return b.x - a.x; });
    list.forEach(function (z) { z.o = z.r.points - z.x; }); list.sort(function (a, b) { return b.o - a.o; });
    var mx = Math.max(1, Math.max.apply(null, list.map(function (z) { return Math.abs(z.o); }))), top = list[0], low = list[list.length - 1];
    var sg = function (v) { return (v > 0 ? '+' : '') + num(v, 1); };
    return '<div class="lab-xp"><p class="xp-sum"><span class="up">▲ 기대보다 가장 잘하는 팀 <b>' + esc(top.r.team) + '</b> ' + sg(top.o) + '</span><span class="dn">▼ 가장 아쉬운 팀 <b>' + esc(low.r.team) + '</b> ' + sg(low.o) + '</span></p>'
      + '<div class="xp-row xp-h"><span>팀</span><span>실제</span><span>기대</span><span class="xp-ax"><i>◀ 기대보다 못함</i><i>기대보다 잘함 ▶</i></span><span>차이</span></div>'
      + list.map(function (z) {
        var w = (Math.abs(z.o) * 50 / mx).toFixed(1), cls = z.o >= 0.5 ? 'up' : z.o <= -0.5 ? 'dn' : 'eq';
        return '<div class="xp-row' + (z.r.mine ? ' mine' : '') + '"><span class="db-t">' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><b class="xp-p">' + z.r.points + '</b><span class="xp-x">' + num(z.x, 1) + '</span>'
          + '<span class="xp-bar"><i class="' + cls + '" style="' + (z.o >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w + '%"></i></span><b class="xp-d ' + cls + '">' + sg(z.o) + '</b></div>'; }).join('')
      + '<p class="lab-key">기대 승점 = 득점·실점으로 따져 본 "받았어야 할" 승점 · 초록이 길수록 결과가 내용보다 좋고, 빨강이 길수록 내용보다 결과가 아쉬운 팀</p></div>';
  }
  function labMap(d) {
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3; }); if (rows.length < 4) return '';
    var pts = rows.map(function (r) { return { r: r, x: r.gf / r.played, y: r.ga / r.played }; });
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    var X = function (v) { return 6 + (v - x0) * 88 / Math.max(0.01, x1 - x0); }, Y = function (v) { return 8 + (v - y0) * 84 / Math.max(0.01, y1 - y0); }; // fewer conceded = higher up
    return '<div class="lab-map"><i class="mp-v" style="left:' + X(med(xs)).toFixed(1) + '%"></i><i class="mp-h" style="top:' + Y(med(ys)).toFixed(1) + '%"></i><b class="mp-q q1">잘 넣고 잘 막는</b><b class="mp-q q2">막는 건 잘하는</b><b class="mp-q q3">넣는 건 잘하는</b><b class="mp-q q4">고전 중</b>'
      + pts.map(function (p) { return '<span class="mp-p' + (p.r.mine ? ' mine' : '') + '" style="left:' + X(p.x).toFixed(1) + '%;top:' + Y(p.y).toFixed(1) + '%" title="' + esc(p.r.team + ' · 경기당 ' + num(p.x, 2) + '골 · ' + num(p.y, 2) + '실점') + '">' + (p.r.logo != null ? clubLogo(p.r.logo) : '<i class="logo"></i>') + (p.r.mine ? '<u>' + esc(p.r.team) + '</u>' : '') + '</span>'; }).join('')
      + '<em class="mp-ax x">경기당 득점 →</em><em class="mp-ax y">↑ 경기당 실점이 적음</em></div>';
  }
  function labSinceHtml(d) {
    var S = loadJson(careerKey(d, 'tblsnap'), null); if (!S || S.season !== d.season) return '';
    var ks = Object.keys(S.m).sort(), rows = d.table || [];
    var build = function (k) { var t = S.m[k].t; return rows.map(function (r) { var o = t[r.team]; if (!o) return null; var p = (r.played || 0) - o[0]; return { r: r, p: p, w: (r.won || 0) - o[1], d: (r.drawn || 0) - o[2], l: (r.lost || 0) - o[3], gd: ((r.gf || 0) - o[4]) - ((r.ga || 0) - o[5]), pts: (r.points || 0) - o[6] }; }).filter(function (z) { return z && z.p > 0; }).sort(function (a, b) { return b.pts - a.pts || b.gd - a.gd || a.r.pos - b.r.pos; }); };
    var usable = ks.filter(function (k) { return build(k).length >= 4; }); if (!usable.length) return '<p class="empty">달이 바뀔 때마다 순위표를 기억해 둬요. 기억한 날 이후로 경기가 치러지면 "그날 이후 순위표"가 나와요.' + (ks.length ? ' (첫 기억: ' + esc(ymd(S.m[ks[0]].d)) + ')' : '') + '</p>';
    var cur = usable.indexOf(state.labSince) >= 0 ? state.labSince : usable[0], list = build(cur);
    return '<div class="lab-pick"><select id="labSince">' + usable.map(function (k) { return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' + esc(ymd(S.m[k].d)) + ' 이후</option>'; }).join('') + '</select><span>그날부터 지금까지의 성적만으로 매긴 순위</span></div><div class="lab-ft since">' + list.map(function (z, i) {
      return '<div class="ft-row' + (z.r.mine ? ' mine' : '') + '"><i>' + (i + 1) + '</i><span>' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><em class="ft-f">' + z.p + '경기 ' + z.w + '-' + z.d + '-' + z.l + ' · ' + (z.gd > 0 ? '+' : '') + z.gd + '</em><u class="' + (z.r.pos - (i + 1) >= 3 ? 'up' : z.r.pos - (i + 1) <= -3 ? 'dn' : '') + '">실제 ' + z.r.pos + '위</u><strong>' + z.pts + '</strong></div>'; }).join('') + '</div>';
  }
  // Every team's chance of each finish that matters, shaded by size.
  function labProbHtml(d) {
    var sim = null; try { sim = getSim(d); } catch (e) { sim = null; } if (!sim || !sim.length) return '';
    var zs = []; sim.forEach(function (r) { Object.keys(r.zones || {}).forEach(function (z) { if (zs.indexOf(z) < 0 && zoneLabel(z)) zs.push(z); }); });
    var ord = ['champion', 'up', 'europe', 'playoff', 'europe2', 'europe3', 'down']; zs.sort(function (a, b) { return ord.indexOf(a) - ord.indexOf(b); });
    var cols = [['우승', function (r) { return r.probs?.[0]; }, 0]].concat(zs.filter(function (z) { return z !== 'champion'; }).map(function (z) { return [zoneLabel(z), function (r) { return r.zones?.[z]; }, z === 'down' ? 1 : 0]; }));
    const charts=document.documentElement.dataset.y7skin==='yagobi-seven'&&Y.charts;
    var cell = function (p, bad, label) {
      if(charts)return '<td class="ld5-prob'+(bad?' ld5-down':'')+'">'+
        (okNum(p)&&p>=0&&p<=1?charts.cell(p,1,{text:p?pct(p):'0%',label}):'–')+'</td>';
      var a = Math.min(.65, (p||0) * .59 + (p > 0 ? .06 : 0)); return '<td style="background:rgba(' + (bad ? '239,68,68' : '236,72,153') + ',' + a.toFixed(2) + ')">' + (p > 0 ? pct(p) : '–') + '</td>'; };
    return '<div class="lab-prob"><table><thead><tr><th></th><th class="l">팀</th>' + cols.map(function (c) { return '<th>' + esc(c[0]) + '</th>'; }).join('') + '<th>예상 승점</th></tr></thead><tbody>'
      + sim.slice().sort(function (a, b) { return b.exp - a.exp; }).map(function (r, i) { return '<tr class="' + (r.mine ? 'mine' : '') + '"><td class="n">' + (i + 1) + '</td><td class="l">' + (r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>') + '<b>' + esc(r.team) + '</b></td>' + cols.map(function (c) { return cell(c[1](r), c[2], r.team+" · "+c[0]); }).join('') + '<td class="x">' + num(r.exp, 0) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  // Any two of the league's team stats against each other, every club as its crest.
  function labTeamMap(d) {
    var B = ((d.stats || {}).teams || []).filter(function (b) { return b.rows.filter(function (r) { return r.value != null; }).length >= 4; }); if (B.length < 2) return '';
    var bx = B.filter(function (b) { return String(b.type) === String(state.labTx); })[0] || B[0], by = B.filter(function (b) { return String(b.type) === String(state.labTy); })[0] || B.filter(function (b) { return b !== bx; })[0];
    var yv = {}; by.rows.forEach(function (r) { if (r.value != null) yv[r.team] = r; });
    var pts = bx.rows.filter(function (r) { return r.value != null && yv[r.team]; }).map(function (r) { return { r: r, x: r.value, y: yv[r.team].value, ty: yv[r.team].text }; }); if (pts.length < 4) return '';
    var xs = pts.map(function (p) { return p.x; }), ys = pts.map(function (p) { return p.y; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var med = function (a) { a = a.slice().sort(function (p, q) { return p - q; }); return a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2; };
    var X = function (v) { return 6 + (v - x0) * 88 / Math.max(1e-9, x1 - x0); }, Y = function (v) { return 92 - (v - y0) * 84 / Math.max(1e-9, y1 - y0); };
    var sel = function (id, cur) { return '<select id="' + id + '">' + B.map(function (b) { return '<option value="' + b.type + '"' + (b === cur ? ' selected' : '') + '>' + esc(b.title) + '</option>'; }).join('') + '</select>'; };
    return '<div class="lab-pick"><span>가로</span>' + sel('labTx', bx) + '<span>세로</span>' + sel('labTy', by) + '</div><div class="lab-map"><i class="mp-v" style="left:' + X(med(xs)).toFixed(1) + '%"></i><i class="mp-h" style="top:' + Y(med(ys)).toFixed(1) + '%"></i>'
      + pts.map(function (p) { return '<span class="mp-p' + (p.r.mine ? ' mine' : '') + '" style="left:' + X(p.x).toFixed(1) + '%;top:' + Y(p.y).toFixed(1) + '%" title="' + esc(p.r.team + ' · ' + bx.title + ' ' + (p.r.text || p.x) + ' · ' + by.title + ' ' + (p.ty || p.y)) + '">' + (p.r.logo != null ? clubLogo(p.r.logo) : '<i class="logo"></i>') + (p.r.mine ? '<u>' + esc(p.r.team) + '</u>' : '') + '</span>'; }).join('')
      + '<em class="mp-ax x">' + esc(bx.title) + ' →</em><em class="mp-ax y">↑ ' + esc(by.title) + '</em></div>';
  }
  // Power ranking: who is strongest right now — season points per game, the last five, and goal difference per game, each scaled across the league.
  function labPower(d, expanded) {
    var rows = (d.table || []).filter(function (r) { return r && r.played >= 3 && r.points != null; }); if (rows.length < 6) return '';
    var L = rows.map(function (r) { var f = String(r.form || '').slice(-5), fp = 0; f.split('').forEach(function (c) { fp += c === 'W' ? 3 : c === 'D' ? 1 : 0; }); return { r: r, a: r.points / r.played, b: f.length >= 3 ? fp / f.length : r.points / r.played, c: ((r.gf || 0) - (r.ga || 0)) / r.played }; });
    var nz = function (k) { var lo = Math.min.apply(null, L.map(function (z) { return z[k]; })), hi = Math.max.apply(null, L.map(function (z) { return z[k]; })); L.forEach(function (z) { z['n' + k] = hi > lo ? (z[k] - lo) / (hi - lo) : 0.5; }); };
    nz('a'); nz('b'); nz('c'); L.forEach(function (z) { z.s = Math.round((z.na * 0.4 + z.nb * 0.35 + z.nc * 0.25) * 100); }); L.sort(function (x, y) { return y.s - x.s || x.r.pos - y.r.pos; });
    var all = expanded || !!state.labPowAll, show = all ? L : L.slice(0, 8).concat(L.filter(function (z, i) { return i >= 8 && z.r.mine; }));
    return '<div class="lab-pw">' + show.map(function (z) { var i = L.indexOf(z), mv = z.r.pos - (i + 1);
      return '<div class="pw-row' + (z.r.mine ? ' mine' : '') + '"><i class="pw-n">' + (i + 1) + '</i><span class="db-t">' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><span class="pw-bar"><i style="width:' + z.s + '%"></i></span><b class="pw-s">' + z.s + '</b><em class="' + (mv >= 2 ? 'up' : mv <= -2 ? 'dn' : '') + '" title="순위표 ' + z.r.pos + '위">' + (mv > 0 ? '▲' + mv : mv < 0 ? '▼' + (-mv) : '–') + '</em></div>'; }).join('')
      + (!expanded && L.length > 8 ? '<button type="button" class="bf-moreb" data-labpow="1">' + (all ? '접기 ▴' : '전체 ' + L.length + '팀 보기 ▾') + '</button>' : '')
      + '<p class="lab-key">점수 = 시즌 경기당 승점 40% + 최근 5경기 35% + 경기당 득실 25% · ▲▼는 순위표보다 몇 계단 위·아래인지 (▲면 순위보다 기세가 좋은 팀)</p></div>';
  }
  // The race we are in: the clubs around us, where each stands now and where the simulation ends them.
  function labRace(d) {
    var sim = null; try { sim = getSim(d); } catch (e) { sim = null; } if (!sim || !sim.length) return '';
    var T = (d.table || []).filter(function (r) { return r && r.points != null; }), me = T.filter(function (r) { return r.mine; })[0]; if (!me || T.length < 6) return '';
    var byT = {}; sim.forEach(function (x) { byT[x.team] = x; });
    var near = T.filter(function (r) { return !r.mine && byT[r.team]; }).sort(function (a, b) { return Math.abs(a.points - me.points) - Math.abs(b.points - me.points) || Math.abs(a.pos - me.pos) - Math.abs(b.pos - me.pos); }).slice(0, 4);
    var L = [me].concat(near).filter(function (r) { return byT[r.team]; }).sort(function (a, b) { return a.pos - b.pos; }); if (L.length < 3) return '';
    var lo = Math.min.apply(null, L.map(function (r) { return r.points; })), hi = Math.max.apply(null, L.map(function (r) { return Math.max(r.points, byT[r.team].exp || 0); })); lo = Math.max(0, lo - 3); hi += 3;
    var X = function (v) { return ((v - lo) * 100 / Math.max(1, hi - lo)).toFixed(1); };
    return '<div class="lab-race">' + L.map(function (r) { var x = byT[r.team], nx = (d.next || []).filter(function (g) { return g && g.opp === r.team; })[0], best = Math.max(x.probs ? x.probs[0] || 0 : 0, 0);
      return '<div class="rc2-row' + (r.mine ? ' mine' : '') + '"><span class="db-t"><i class="pw-n">' + r.pos + '</i>' + (r.logo != null ? clubLogo(r.logo) : '<i class="logo"></i>') + '<b>' + esc(r.team) + '</b></span>'
        + '<span class="rc2-track"><i class="rc2-line" style="left:' + X(r.points) + '%;width:' + Math.max(0, X(x.exp) - X(r.points)).toFixed(1) + '%"></i><i class="rc2-now" style="left:' + X(r.points) + '%">' + (r.logo != null ? clubLogo(r.logo) : '') + '</i><i class="rc2-end" style="left:' + X(x.exp) + '%">🏁</i></span>'
        + '<span class="rc2-v"><b>' + r.points + '</b> → <b>' + num(x.exp, 0) + '</b>점</span><em class="' + (best < 0.005 ? 'z0' : '') + '">우승 ' + (best < 0.005 ? '0%' : pct(best)) + '</em>' + (nx ? '<u title="맞대결 남음">⚔️ ' + esc(md(nx.date)) + (nx.home ? ' 홈' : ' 원정') + '</u>' : '<u></u>') + '</div>'; }).join('')
      + '<p class="lab-key">엠블럼 = 지금 승점 · 🏁 = 시뮬레이션이 본 시즌 끝 승점 · ⚔️ = 우리와 남은 맞대결</p></div>';
  }
  // v5.16.7: clinch countdown (points we need so nobody can catch us, even if they win every game) and our schedule ahead.
  function labFinish(d) {
    var sim = null; try { sim = getSim(d); } catch (e) { sim = null; } if (!sim || !sim.length) return '';
    var me = sim.filter(function (x) { return x.mine; })[0]; if (!me || me.points == null) return '';
    var others = sim.filter(function (x) { return !x.mine && x.points != null; }), n = sim.length;
    var maxO = others.map(function (x) { return x.points + 3 * (x.left || 0); }).sort(function (a, b) { return b - a; });
    var nowO = others.map(function (x) { return x.points; }).sort(function (a, b) { return b - a; });
    var myMax = me.points + 3 * (me.left || 0);
    var cuts = zoneCuts((d.table || []).slice().sort(function (a, b) { return a.pos - b.pos; }).map(function (r) { return r.zone || ''; }));
    var goals = [], cut0 = me.cutoffs || [];
    // k = how many places count (top k). The typical line is what that place usually finishes on; the clinch line is
    // the point where nobody below can catch us even winning every game.
    var add = function (key, label, k, ico, typ) {
      if (!(k >= 1) || k >= n) return;
      var line = maxO[k - 1], need = line + 1 - me.points, out = myMax < nowO[k - 1];
      var T0 = typ != null ? Math.ceil(typ) : null;
      goals.push({ key: key, label: label, ico: ico, need: need, out: out, done: need <= 0, self: need <= 3 * (me.left || 0), clinch: line + 1, typ: T0 });
    };
    if (cuts.champion) add('champion', '우승', cuts.champion.to + 1, '🏆', cut0[cuts.champion.to]);
    ['up', 'europe', 'playoff'].forEach(function (z) { if (cuts[z]) add(z, zoneLabel(z), cuts[z].to + 1, z === 'up' ? '⬆️' : z === 'playoff' ? '🎟️' : '🌍', cut0[cuts[z].to]); });
    if (cuts.down && (((me.zones || {}).down || 0) >= 0.02 || me.pos >= cuts.down.from - 3)) add('safe', '잔류', cuts.down.from, '🛟', cut0[cuts.down.from] != null ? cut0[cuts.down.from] + 1 : null);
    var show = goals.filter(function (g) { return !g.out; }).slice(0, 3); if (!show.length) show = goals.slice(-1);
    var gHtml = show.map(function (g) {
      var tNeed = g.typ != null ? g.typ - me.points : null, wT = tNeed != null ? Math.ceil(Math.max(0, tNeed) / 3) : null, wC = Math.ceil(Math.max(0, g.need) / 3);
      var big = g.done ? '확정 ✅' : wT != null ? (tNeed <= 0 ? '라인 위' : wT + '승') : g.self ? wC + '승' : '–';
      var sub = g.done ? '이제 아무도 못 따라와요' : (g.typ != null ? '보통 ' + g.typ + '점이면 ' + g.label + (tNeed > 0 ? ' · ' + tNeed + '점 더' : '') : '')
        + (g.self ? ' · 확정까진 ' + wC + '승' : ' · 맞대결을 빼면 확정선에 못 미쳐요');
      var fill = Math.max(0, Math.min(100, me.points * 100 / Math.max(1, g.done ? me.points : g.typ || g.clinch)));
      return '<div class="fin-g' + (g.done ? ' ok' : '') + '" title="' + esc(g.label + ' 확정 계산 · 다른 팀이 남은 경기를 다 이겨도 우리가 ' + g.clinch + '점이면 확정 · 보통 라인: 시뮬레이션에서 그 순위 팀이 평균 몇 점으로 끝났는지') + '"><i>' + g.ico + '</i><span class="fin-l"><b>' + esc(g.label) + '까지</b><small>' + esc(sub.replace(/^ · /, '')) + '</small></span><strong>' + esc(big) + '</strong><span class="fin-bar"><i style="width:' + fill.toFixed(1) + '%"></i></span></div>';
    }).join('');
    var T = d.table || [], byT = {}; T.forEach(function (r) { byT[r.team] = r; });
    var avgPpg = 0, cnt = 0; T.forEach(function (r) { if (r.played) { avgPpg += r.points / r.played; cnt++; } }); avgPpg = cnt ? avgPpg / cnt : 1.35;
    var nx = (d.next || []).filter(function (g) { return g && g.opp && g.league !== false && byT[g.opp]; }).slice(0, 5);
    var sch = '';
    if (nx.length) {
      var ap = 0, apos = 0; nx.forEach(function (g) { var r = byT[g.opp]; ap += r.played ? r.points / r.played : avgPpg; apos += r.pos; }); ap /= nx.length; apos /= nx.length;
      var lvl = ap >= avgPpg + 0.2 ? ['h', '어려운 편'] : ap <= avgPpg - 0.2 ? ['e', '쉬운 편'] : ['m', '보통'];
      sch = '<div class="fin-sch"><h4>다음 리그 ' + nx.length + '경기 <span class="fin-lv ' + lvl[0] + '">' + lvl[1] + '</span><small>상대 평균 ' + num(apos, 1) + '위 · 경기당 ' + num(ap, 2) + '점 (리그 평균 ' + num(avgPpg, 2) + ')</small></h4><div class="fin-fx">'
        + nx.map(function (g) { var r = byT[g.opp], pp = r.played ? r.points / r.played : avgPpg; return '<span class="' + (pp >= avgPpg + 0.35 ? 'h' : pp <= avgPpg - 0.35 ? 'e' : 'm') + '" title="' + esc(g.opp + ' · ' + r.pos + '위 · ' + (g.home ? '홈' : '원정') + ' · ' + md(g.date)) + '">' + teamLogo(d, g.opp, 'tlogo') + '<b>' + r.pos + '위</b><small>' + (g.home ? '홈' : '원정') + '</small></span>'; }).join('') + '</div></div>';
    }
    var rv = others.slice().sort(function (a, b) { return Math.abs(a.points - me.points) - Math.abs(b.points - me.points); }).slice(0, 4);
    var f5 = function (r) { var f = String((byT[r.team] || {}).form || '').slice(-5), p = 0; f.split('').forEach(function (c) { p += c === 'W' ? 3 : c === 'D' ? 1 : 0; }); return f ? p : null; };
    var myF = f5(me);
    var rvHtml = rv.length ? '<div class="fin-rv"><h4>경쟁 팀 기세<small>최근 5경기 승점 · 남은 경기</small></h4><div class="fin-rvl">' + [me].concat(rv).sort(function (a, b) { return a.pos - b.pos; }).map(function (r) { var f = f5(r); return '<span class="' + (r.mine ? 'mine' : '') + '">' + teamLogo(d, r.team, 'tlogo') + '<b>' + esc(r.team) + '</b><em class="' + (f == null || myF == null || r.mine ? '' : f > myF ? 'dn' : f < myF ? 'up' : '') + '">' + (f == null ? '–' : f + '점') + '</em><small>' + (r.left || 0) + '경기</small></span>'; }).join('') + '</div><p class="lab-key">다른 팀의 남은 상대는 게임이 알려주지 않아 기세로 비교해요 · 확정은 다른 팀이 남은 경기를 다 이긴다고 보고 셈해요 (승점이 같을 때의 득실 차는 빼고)</p></div>' : '';
    return '<div class="lab-fin-in"><div class="fin-goals">' + gHtml + '</div>' + sch + rvHtml + '</div>';
  }
  function labTeamsLoad(d,anyScope) {
    if (preseason(d) || d.archive) return;
    if (state.view !== 'lab' || matchOnNow() || (!anyScope && (state.labTab !== 'team' || labCardScope(d) !== 'lg'))) return;
    var memo = state.labLeagueDay, career = d.careerRaw || d.career, day = String(d.gameDate || '').slice(0, 10);
    if (!career || !day || !memo || memo.key !== labLeagueKey(d) || memo.teams || memo.teamsBusy || Date.now() < memo.teamsRetry) return;
    memo.teamsBusy = true;
    function finish(x) {
      if (memo !== state.labLeagueDay) return;
      memo.teamsBusy = false;
      memo.teamsRetry = Date.now() + 75000; // retry a miss only on another visit/render
      if (!state.data || labLeagueKey(state.data) !== memo.key) return;
      if (x && x.c === career && x.div === d.division && x.season === d.season &&
          /^\d{4}-\d{2}-\d{2}$/.test(x.date) && x.date <= day && Array.isArray(x.teams) && x.teams.length)
        memo.teams = x.teams;
      if (state.view === 'lab' && (state.labTab === 'team' || (memo.teams && ['desk','questions'].includes(state.labTab))) && !matchOnNow()) renderLab(state.data);
    }
    api('/api/lab/teams?c=' + encodeURIComponent(career)).then(finish, function () { finish(null); });
  }
  function labScopeHtml(scope) {
    return '<span class="dlc-switch" role="group" aria-label="데이터 카드 범위">'
      + '<button type="button" data-labscope="sq" aria-pressed="' + (scope !== 'lg') + '">우리 팀</button>'
      + '<button type="button" data-labscope="lg" aria-pressed="' + (scope === 'lg') + '"' +
        (scope ? '' : ' disabled aria-describedby="dlc-hint"') + '>리그 전체</button></span>';
  }
  // The ranking order belongs to the question. Feed the existing deck renderer
  // plain labels and escaped values, including the popup, pin picker and export.
  function allCards(d){
    d=labSource(d);
    const base=labCards(d), league=labCardScope(d)==='lg';
    const ranks=['01','02','03','06','08','09','11','12','13','16','17','18','19','20','21','23','24'];
    const teamRanks=['01','08','11','12','13'];
    for(const q of cases){
      if(q.need||!ranks.includes(q.id)||(league&&!teamRanks.includes(q.id)))continue;
      const line=q.id==='01';
      if(line&&!q.scenarios)continue;
      let rows=line?q.chart.map(x=>[x.label,x.text]):q.rows;
      if(q.id==='02')rows=rows.filter(r=>r[1]===rows[0][1]);
      if(!rows?.length)continue;
      const kick=teamRanks.includes(q.id)?d.division:'우리 팀';
      const metric=line?'전승 가정 · 최대 승점':q.id==='03'?'공백 비중 순':q.columns.at(-1);
      base.push({id:'dl71-'+q.id,kick:(kick||'리그')+' · 질문 '+q.id,title:str(q.title),
        sub:metric+(q.id==='08'?' · 가까운 순':'')+' · '+q.source,
        rows:rows.slice(0,10).map(r=>{
          const p=(d.squad||[]).find(x=>x&&x.name===r[0]);
          const team=(d.table||[]).find(x=>x&&x.team===r[0]);
          const small=r.slice(1,-1).slice(0,2).map((x,i)=>q.columns[i+1]+' '+x).join(' · ');
          return {name:String(r[0]),small,val:str(r.at(-1)),mine:!!team?.mine,pid:p?.name,
            pic:p?faceHtml(p.id,p.name,'face','me'):team?.logo!=null?clubLogo(team.logo):''};
        })});
    }
    return base;
  }
  function filteredDeck(d,cards){
    const pins=labPins();
    const sets={all:cards,fresh:cards.filter(c=>c.id.startsWith('dl71-')),pinned:cards.filter(c=>pins.includes(c.id))};
    if(!sets[deckFilter]?.length)deckFilter='all';
    const bar='<div class="dl-filters">'+[['all','전체'],['fresh','새 카드'],['pinned','고정']].filter(([k])=>sets[k].length).map(([k,label])=>
      '<button type="button" data-dl-filter="'+k+'" aria-pressed="'+(deckFilter===k)+'">'+label+' '+sets[k].length+'</button>').join('')+'</div>';
    return (cards.length?bar:progress(0,1,'순위를 매길 수 있는 경기 기록이 필요해요.'))+labDeckHtml(d,sets[deckFilter]);
  }
  function labDeckHtml(d, cards) {
    var scope = labCardScope(d), memo = state.labLeagueDay, per = 12, pages = Math.max(1, Math.ceil(cards.length / per));
    var pg = (((state.labCard || 0) % pages) + pages) % pages, start = pg * per, show = labDeckOrder(d, cards).slice(start, start + per);
    var hint = !scope ? '리그 전체는 다음 리그 경기 뒤부터 나와요' : '';
    if (scope === 'lg' && !memo.teams) hint = memo.teamsBusy ? '리그 경기 결과를 불러오는 중이에요.' : '경기 결과가 모이면 팀 기록도 표시돼요.';
    return '<div class="card lab-deck"><h3 class="dlc-head">오늘의 데이터 카드' + labScopeHtml(scope)
      + (cards.length ? '<small>' + cards.length + '장 중 ' + (start + 1) + '–' + (start + show.length)
        + ' · 매일 순서가 바뀌어요 · <button type="button" class="linkbtn lab-pickb" data-labpick="1">📌 카드 고르기</button>'
        + (pages > 1 ? ' · <button type="button" class="linkbtn" data-labnav="-1">← 이전</button> · <button type="button" class="linkbtn" data-labnav="1">다음 →</button>' : '') + '</small>' : '') + '</h3>'
      + (hint ? '<p id="dlc-hint" role="status">' + hint + '</p>' : '')
      + (show.length ? '<div class="lab-cards">' + show.map(function (c) { return labCardHtml(c, false); }).join('') + '</div>'
        : '<p class="empty">' + (scope === 'lg' ? '아직 순위를 매길 리그 기록이 없어요.' : '시즌 기록이 쌓이면 여기에 그려져요.') + '</p>') + '</div>';
  }
  function labSetVenue(button, overlay) {
    if (button.disabled || !state.data || labCardScope(state.data) !== 'lg') return;
    state.labAway = button.getAttribute('data-labvenue') === 'away';
    renderLab(state.data);
    if (overlay) {
      var card = allCards(state.data).find(function (c) { return c.id === 'x-home'; });
      if (card) overlay.querySelector('.dlc-card').outerHTML = labCardHtml(card, true);
    }
    var current = (overlay || $('view-lab')).querySelector('[data-labvenue][aria-pressed="true"]');
    if (current) current.focus({ preventScroll: true });
  }
  function labCanPin(pins) {
    if (pins.length < 24) return true;
    toast('📌', '데이터 카드는 24장까지 고정할 수 있어요', '다른 범위에서 고정한 카드도 포함돼요. 한 장을 먼저 풀어 주세요.', false);
    return false;
  }
  function labDeckOrder(d, cards) {
    var P = labPins(), seed = seedOf(String(d.gameDate || '') + '|deck'), pin = [], rest = [];
    cards.forEach(function (c) { (P.indexOf(c.id) >= 0 ? pin : rest).push(c); });
    pin.sort(function (a, b) { return P.indexOf(a.id) - P.indexOf(b.id); });
    rest = rest.map(function (c) { return { c: c, k: seedOf(seed + '|' + c.id) }; }).sort(function (a, b) { return a.k - b.k; }).map(function (z) { return z.c; });
    return pin.concat(rest);
  }
  function labOpenCard(c) {
    if (!c) return; var old = document.querySelector('.lab-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov lab-ov"><div class="tw-box lab-box"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + labCardHtml(c, true) + '<div class="lab-acts"><button type="button" class="ghost" data-labsnapbig="1">📷 이미지로 저장</button><button type="button" class="ghost" data-labgo="1">📊 데이터 랩 열기</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    if (c.venue) ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-labvenue]'); if (b) labSetVenue(b, ov);
    });
    ov.addEventListener('click', function (e) { if (!e.target.closest('[data-labsnapbig]')) return; var sc = ov.querySelector('.lcard'); if (sc) loadMod('labx', function () { var m = window.YG.mods.labx; if (m && m.snap) m.snap(sc); }); });
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.tw-x')) return close(); if (e.target.closest('[data-labgo]')) { close(); if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView('lab'); window.scrollTo(0, 0); } });
  }
  // v5.17.1: pick the data cards to keep in front, in your own order. The rest still change every day.
  function labPickPopup(d) {
    var old = document.querySelector('.lp-ov'); if (old) old.remove();
    var cards = []; try { cards = allCards(d); } catch (e) { cards = []; } if (!cards.length) return;
    var ours = function (c) { return /^(mine|ours|fin|seasons)$/.test(c.id) || /^우리/.test(String(c.kick || '')); };
    var plain = function (t) { return String(t || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&'); };
    var ov = el('<div class="tw-ov lp-ov"><div class="tw-box lp-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2>📌 데이터 카드 고르기</h2><p class="lp-sub">고른 카드는 항상 맨 앞에, 고른 순서대로 나와요. 나머지는 매일 순서가 바뀌어요. ▲▼로 순서를 바꿔요.</p><div class="lp-body"></div><div class="lp-acts"><button type="button" class="ghost" data-lpclear="1">모두 풀기</button><button type="button" class="lp-done" data-lpdone="1">완료</button></div></div></div>').firstChild;
    function visible(id) { return cards.some(function (c) { return c.id === id; }); }
    var draw = function () {
      var P = labPins().filter(visible);
      var row = function (c) { var k = P.indexOf(c.id); return '<div class="lp-row' + (k >= 0 ? ' on' : '') + '"><button type="button" class="lp-tg" data-lpt="' + esc(c.id) + '">' + (k >= 0 ? '<b>' + (k + 1) + '</b>' : '<i>＋</i>') + '</button><span><small>' + esc(plain(c.kick)) + '</small>' + esc(plain(c.title)) + '</span>' + (k >= 0 ? '<em><button type="button" data-lpm="' + esc(c.id) + '|-1"' + (k === 0 ? ' disabled' : '') + '>▲</button><button type="button" data-lpm="' + esc(c.id) + '|1"' + (k === P.length - 1 ? ' disabled' : '') + '>▼</button></em>' : '') + '</div>'; };
      var pinned = P.map(function (id) { return cards.filter(function (c) { return c.id === id; })[0]; });
      var grp = function (label, f) { var L = cards.filter(function (c) { return P.indexOf(c.id) < 0 && f(c); }); return L.length ? '<h4>' + label + ' <small>' + L.length + '</small></h4>' + L.map(row).join('') : ''; };
      ov.querySelector('.lp-body').innerHTML = '<h4>📌 고정한 카드 <small>' + P.length + '장</small></h4>' + (pinned.length ? pinned.map(row).join('') : '<p class="lp-none">아직 없어요. 아래에서 ＋를 눌러 골라요.</p>') + grp('🏟️ 우리 팀', ours) + grp('🌍 리그', function (c) { return !ours(c); });
    };
    var save = function (P) { saveJson('yagobi.labpins', P.slice(0, 24)); state.labCard = 0; draw(); try { renderLab(state.data); } catch (e) { } };
    var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', key); document.body.appendChild(ov); draw();
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('.tw-x') || e.target.closest('[data-lpdone]')) return close();
      var P = labPins(), b;
      if (e.target.closest('[data-lpclear]')) return save(P.filter(function (id) { return !visible(id); }));
      if ((b = e.target.closest('[data-lpt]'))) {
        var id = b.getAttribute('data-lpt'), k = P.indexOf(id);
        if (k >= 0) P.splice(k, 1); else if (visible(id) && labCanPin(P)) P.push(id); else return;
        return save(P);
      }
      if ((b = e.target.closest('[data-lpm]'))) {
        var a = b.getAttribute('data-lpm').split('|'), list = P.filter(visible), i = list.indexOf(a[0]), j = i + (+a[1]);
        if (i < 0 || j < 0 || j >= list.length) return;
        var from = P.indexOf(list[i]), to = P.indexOf(list[j]);
        P[from] = list[j]; P[to] = list[i]; return save(P);
      }
    });
  }
  // lab-pl-v1: one bar per game (oldest → newest) for the last 12 games with a rating, from perf games (same as 최근 5경기 폼)
  function labFlow(d, p) {
    var k = cleanName(p.name), G = []; try { G = (perfAll(d).games || []).filter(function (g) { return g && !g.replay; }); } catch (e) { G = []; }
    var L = G.map(function (g) { var x = (g.ps || []).filter(function (q) { return q && q.n === k && +q.r > 0; })[0]; return x ? { g: g, r: +x.r } : null; }).filter(Boolean)
      .sort(function (a, b) { return String(a.g.date) < String(b.g.date) ? -1 : 1; }).slice(-12);
    if (L.length < 3) return progress(L.length,3,'평점이 기록된 경기가 '+(3-L.length)+'경기 더 필요해요.');
    var lo = 5.5, hi = 9.5, h = function (r) { return Math.max(6, Math.min(100, (r - lo) / (hi - lo) * 100)); };
    var bars = L.map(function (x) { var r = x.r, c = r >= 7.5 ? 'hi' : r < 6.8 ? 'lo' : 'mid', g = x.g; return '<div class="lf-b ' + c + '" title="' + esc(String(g.date || '').slice(0, 10) + ' · ' + (g.home ? '' : '@ ') + (g.opp || '') + ' ' + (g.gf != null ? g.gf + '-' + g.ga : '') + ' · 평점 ' + num(r, 1)) + '"><i style="height:' + h(r).toFixed(0) + '%"></i><span>' + num(r, 1) + '</span></div>'; }).join('');
    // the 5-game average and the season line stay in the 퍼센타일 카드's 롤링 평점 (one number per page); here only what the bars add
    var best = L.reduce(function (m, x) { return !m || x.r > m.r ? x : m; }, null), hiN = L.filter(function (x) { return x.r >= 7.5; }).length, loN = L.filter(function (x) { return x.r < 6.8; }).length;
    var tile = function (t, v) { return '<div class="lf-t"><small>' + t + '</small><b>' + v + '</b></div>'; };
    const trend=Y.charts&&document.documentElement.dataset.y7skin==='yagobi-seven'?
      Y.charts.line(L.map(x=>x.r),{label:cleanName(p.name)+' 평점',labels:L.map(x=>x.g.date?md(x.g.date):x.g.opp||'–'),
        unit:'점',min:Math.min(5,...L.map(x=>Math.floor(x.r))),max:10}):'<div class="lf-bars">'+bars+'</div>';
    return trend+'<div class="lf-ts">' + tile('최고 경기', num(best.r, 1) + ' <small>' + esc((best.g.home ? '' : '@ ') + (best.g.opp || '')) + '</small>') + tile('7.5 이상', '<em class="up">' + hiN + '</em> / ' + L.length + '경기') + tile('6.8 미만', '<em class="dn">' + loN + '</em> / ' + L.length + '경기') + '</div>';
  }
  Y.esCss('dl71Sheet','v6-lab71.css');
  const tabs = [['questions','질문'],['team','카드 덱'],['race','리그 레이스'],['player','선수'],['desk','분석 데스크']];
  const pref = 'yagobi.lab71.tab';
  let expiryDate='', session='', selected='', category='all', role='', pair=[], keep=[], cases=[], deckFilter='all';
  const view = ()=>$('view-lab');
  const getPref = () => { try { return localStorage.getItem(pref); } catch (_) { return ''; } };
  const str = x => esc(String(x == null || x === '' ? '–' : x));
  const okNum = v=>typeof v==='number' && Number.isFinite(v);
  const fmt = v=>okNum(v)?v.toLocaleString('ko-KR'):'–';
  const progress = (have,goal,why) => {
    let n = Math.max(0,Number(have)||0), target = Number(goal)||0;
    return '<div class="dl-wait" role="status"><b>'+str(why || '시즌 기록이 더 필요해요.')+'</b>'+
      (target>0?'<progress max="'+target+'" value="'+Math.min(n,target)+'"></progress><span>'+fmt(n)+' / '+fmt(target)+'</span>':'')+'</div>';
  };
  const unavailable=new Set();
  function useModule(name,d,optional=false) {
    if(optional && unavailable.has(name))return true;
    if (Y.mods[name]) return true;
    const box=view();
    if(box.dataset.dlLoading===name)return false;
    box.dataset.dlLoading=name;
    box.innerHTML='<div class="dl-wait" role="status">시즌 기록을 정리하고 있어요.</div>';
    const fail=()=>{
      delete box.dataset.dlLoading;
      if(optional){unavailable.add(name);refresh();return;}
      box.innerHTML='<div class="dl-wait" role="status"><b>자료를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</b>'+
        '<button type="button" class="ghost">다시 시도</button><button type="button" class="ghost">선수 비교 열기</button></div>';
      const [retry,players]=box.querySelectorAll('button');
      retry.onclick=()=>renderLab(state.data || d);
      players.onclick=()=>changeTab('player');
    };
    loadMod(name,()=>{
      if(!Y.mods[name])return fail();
      delete box.dataset.dlLoading;
      if(state.view==='lab')renderLab(state.data || d);
      else (state.dirty || (state.dirty={})).lab=true;
    },fail);
    return false;
  }
  function refresh(){
    if(state.data && state.view==='lab')renderLab(state.data);
  }
  function resetSession(d) {
    const key=JSON.stringify([d.careerRaw||d.career,d.career,d.club,d.season,d.division,!!d.archive]);
    if(key!==session){
      session=key; expiryDate=''; category='all'; selected=''; keep=[]; role=''; pair=[]; deckFilter='all';
      state.labCard=0; state.labWho=state.labA=state.labB='';
    }
  }
  function dataset(d,league) {
    const read=(f,fallback)=>{try{return f()||fallback;}catch(_){return fallback;}};
    const memo=state.labLeagueDay;
    const ctx={
      games:read(()=>loadJson(matchLogKey(d),[]),[]),
      events:read(()=>mcThisSeason(d),[]), league,
      teams:memo && memo.key===labLeagueKey(d) && memo.teams || [],
      players:read(()=>perfAll(d).games,[]),
      snapshots:read(()=>loadJson(careerKey(d,'tblsnap'),null),null),
      metric:labLeagueMetric, friendly:isFriendlyComp, pair,keep,role,expiryDate
    };
    return Y.mods.labdata.build(d,ctx);
  }
  // A saved chart can cover a different competition or stop many rounds before today's table.
  // Keep those records separate and never synthesize a path to the current position.
  function labOverview(d,rows,me){
    const kit=Y.charts;
    if(!kit || document.documentElement.dataset.y7skin!=='yagobi-seven'||preseason(d))return null;
    const series=d.chart||{}, games=new Map(), teams=series.teams;
    const valid=(!series.club||series.club===d.club)&&(!series.season||series.season===d.season)&&
      (!series.career||series.career===d.career||series.career===d.careerRaw);
    const count=n=>Number.isSafeInteger(n)&&n>0;
    if(valid&&Array.isArray(series.rounds))for(const r of series.rounds){
      if(!count(r?.round)||r.round>512||count(series.length)&&r.round>series.length)continue;
      games.set(r.round,r);
    }
    const nums=[...games.keys()].sort((a,b)=>a-b),last=nums.at(-1),first=nums[0];
    const range=last?Array.from({length:last-first+1},(_,i)=>first+i):[];
    const labels=range.map(n=>n+'R');
    const rank=range.map(i=>games.get(i)?.pos).map(v=>count(v)&&(!count(teams)||v<=teams)?v:null);
    const pts=range.map(i=>games.get(i)?.points).map(v=>okNum(v)?v:null);
    const match=!!me&&!!last&&last===me.played&&(!count(teams)||teams===rows.length)&&(!series.division||series.division===d.division)&&
      rank.at(-1)===me?.pos&&pts.at(-1)===me?.points;
    const registered=range.length ? (match?'현재 리그':count(teams)?'기록 당시 '+teams+'팀':'별도 기록')+' · '+(first===last?last+'R':first+'~'+last+'R') : '';
    const ready=v=>v.filter(okNum).length>1, badge=(title,values,unit,reverse=false)=>
      ready(values)&&okNum(values.at(-1))?kit.kpi(title,values,{labels,unit,reverse}):'';
    const rankK=badge(match?'리그 순위':last+'R 기록 순위',rank,'위',true);
    const ptsK=badge(match?'현재 승점':last+'R 기록 승점',pts,'점');
    const panel=(title,info,inner)=>'<section class="ld5-card"><header><h3>'+str(title)+'</h3><span>'+esc(info)+'</span></header>'+inner+'</section>';
    const waiting=t=>'<p class="ld5-empty">'+t+'</p>';
    const line=(v,title,unit,reverse)=>panel(title,registered,ready(v)?kit.line(v,{label:title,labels,unit,reverse,
        min:reverse?1:Math.min(0,...v.filter(okNum))}):waiting('두 경기 이상 기록되면 흐름을 보여 드려요.'));
    const league=rows.filter(t=>count(t.pos)&&count(t.played));
    const start=Math.max(0,Math.min(league.indexOf(me)-2,league.length-5));
    const near=league.slice(start,start+5);
    const metrics=[['gf','득점','골'],['ga','실점','골'],['points','승점','점']];
    const maxima=metrics.map(([key])=>Math.max(0,...league.map(t=>t[key]).filter(okNum)));
    const table=near.length?'<table class="ld5-table"><thead><tr><th>순위</th><th>구단</th>'+
      metrics.map(m=>'<th>'+m[1]+'</th>').join('')+'</tr></thead><tbody>'+near.map(t=>
      '<tr'+(t===me?' class="mine"':'')+'><td>'+t.pos+'</td><td title="'+str(t.team)+'">'+str(t.team)+'</td>'+
      metrics.map(([key,label,unit],i)=>'<td>'+(!okNum(t[key])?'–':t[key]<0||!maxima[i]?fmt(t[key]):
        kit.cell(t[key],maxima[i],{label:t.team+' · '+label,unit,text:fmt(t[key])}))+'</td>').join('')+'</tr>').join('')+
      '</tbody></table>':waiting('첫 리그 경기 뒤 순위표에서 비교할 수 있어요.');
    const scorers=(d.squad||[]).filter(p=>p?.name&&!p.loanedOut&&p.apps>0&&okNum(p.goals)&&okNum(p.assists)&&
      p.goals>=0&&p.assists>=0&&p.goals+p.assists>0).map(p=>({name:cleanName(p.name),value:p.goals+p.assists}))
      .sort((a,b)=>b.value-a.value).slice(0,6);
    const short=scorers.map(p=>p.name.split(/\s+/).at(-1));
    const attack=scorers.length?kit.bars(scorers.map((p,i)=>short.indexOf(short[i])===short.lastIndexOf(short[i])?short[i]:p.name),
      scorers.map(p=>p.value),{label:'골 + 도움',unit:'개'}):waiting('골과 도움이 모두 집계된 선수의 공격 포인트를 보여 드려요.');
    if(!nums.length&&!near.length&&!scorers.length)return null;
    return {match,rankK,ptsK,html:'<div class="ld5-overview">'+
      line(rank,'순위 흐름','위',true)+line(pts,'누적 승점','점',false)+
      panel('리그 순위 비교','막대 기준 · 리그 최댓값',table)+
      panel('공격 포인트','이번 시즌 · 골 + 도움',attack)+'</div>'};
  }
  function summary(d) {
    const rows=preseason(d)?[]:(d.table||[]).filter(t=>t?.team).sort((a,b)=>a.pos-b.pos);
    const me=rows.find(t=>t.mine)||rows.find(t=>t.team===d.club);
    const next=Y.mods.labdata.upcoming(d);
    const remaining=preseason(d)?null:d.status?.remaining;
    const target=cases[0]?.scenarios?.[0];
    const line=rows.find(t=>target?.slots && t.pos===target.slots) ||
      rows.filter(t=>t.zone==='up').pop() || rows.find(t=>t.zone==='europe') || rows[0];
    const label=target?.slots===line?.pos && target?.goal ? target.goal+' 기준' :
      line?.zone==='up'?'자동 승격선':line?.pos===1?'선두와 격차':line?.pos+'위와 격차';
    const meaningful=me && okNum(me.played) && me.played>0 && okNum(me.points);
    const useLine=meaningful && line && okNum(line.points) && okNum(line.pos);
    const diff=useLine?me.points-line.points:null;
    const tile=(caption,val,desc,color,flag)=>'<div class="dl-stat"><div><span>'+str(caption)+'</span><small>'+str(flag)+'</small></div><strong class="dl-'+color+'">'+str(val)+'</strong><p>'+str(desc)+'</p></div>';
    const first=next[0];
    const dash=labOverview(d,rows,me);
    const add=dash&&!dash.match?[dash.rankK,dash.ptsK].filter(Boolean):[];
    const active=dash?.match?dash:null;
    return '<div class="dl-kpis'+(dash?' ld5-top':'')+'" style="--ld5-count:'+(4+add.length)+'">'+
      (active?.rankK||tile('리그 순위',meaningful && me.pos?me.pos+'위':'집계 전',meaningful && [me.won,me.drawn,me.lost].every(okNum)?me.won+'승 '+me.drawn+'무 '+me.lost+'패':'첫 리그 결과를 기다려요','ink',rows.length?rows.length+'팀':d.season))+
      (active?.ptsK||tile('현재 승점',meaningful?fmt(me.points)+'점':'집계 전',meaningful?'경기당 '+(me.points/me.played).toFixed(2)+'점':'한 경기 뒤부터 계산해요','accent',meaningful?me.played+'경기':'리그'))+
      tile(useLine?label:'순위 경계',useLine?(line===me?'우리 팀':diff===0?'동점':Math.abs(diff)+'점 '+(diff<0?'뒤':'앞')):'집계 전',useLine?line.team+' · '+line.points+'점':'순위표가 필요해요','gold',useLine?line.pos+'위 기준':'리그')+
      tile('남은 리그 일정',okNum(remaining)&&remaining>=0?remaining+'경기':'확인 중',first?(first.date?md(first.date)+' · ':'')+first.opp+(first.home===true?' 홈':first.home===false?' 원정':''):remaining===0?'리그 일정이 끝났어요':'대진을 기다려요','ink',okNum(remaining)&&remaining>0?'최대 +'+3*remaining+'점':d.season)+add.join('')+'</div>'+(dash?.html||'');
  }
  function gridTable(columns,rows) {
    if(!rows || !rows.length)return '';
    const cell=(v,i)=>'<td'+(i===0?' class="dl-first"':'')+'>'+str(v)+'</td>';
    return '<div class="dl-table" tabindex="0"><table><thead><tr>'+columns.map(v=>'<th>'+str(v)+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(cell).join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function plot(q) {
    const list=(q.chart || []).filter(x=>x && okNum(x.value)).slice(0,8);
    if(!list.length) return progress(q.have,q.goal,q.need || '그래프를 만들 자료가 더 필요해요.');
    const low=Math.min(0,...list.map(x=>x.value)), high=Math.max(0,...list.map(x=>x.value)), range=high-low||1;
    const zero=-low/range*100;
    return '<div class="dl-plot" role="group" aria-label="'+str(q.title)+'">'+ list.map((x,i)=>{
      const end=(x.value-low)/range*100;
      const mine=q.id==='01' && x.label===state.data.club;
      const c=mine?'accent':q.id==='01'?'blue':x.value<0?'bad':x.mine||i===0?'accent':i===1?'blue':'gold';
      return '<div class="dl-mark'+(mine?' dl-accent':'')+'"><span>'+str(x.label)+'</span><div class="dl-track"><i style="left:'+Math.min(end,zero)+'%;width:'+Math.abs(end-zero)+'%;background:var(--dl-'+c+')"></i>'+
        (low<0?'<b style="left:'+zero+'%"></b>':'')+'</div><strong>'+str(x.text??fmt(x.value))+'</strong></div>';
    }).join('')+'</div>';
  }
  function controls(q,d) {
    const options=(items,value)=>items.map(x=>'<option value="'+str(x)+'"'+(x===value?' selected':'')+'>'+str(x)+'</option>').join('');
    if(q.id==='02'||q.id==='09'){
      let positions=(q.roles||[]).slice().sort();
      return positions.length?'<label>대표 포지션 <select data-dl-role><option value="">자동 선택</option>'+options(positions,role)+'</select></label>':'';
    }
    if(q.id==='03' && q.dates){
      const choose=q.dates.length>1?'<label>계약 만료일 <select data-dl-expiry>'+options(q.dates,q.date)+'</select></label>':'';
      if(!q.options?.length)return choose;
      const kept=q.options.filter(p=>p.kept).length;
      return choose+'<details class="dl-keep"'+(kept?' open':'')+'><summary>재계약을 가정해요 · '+kept+'명 선택</summary><div>'+
        q.options.map(p=>'<label><input type="checkbox" data-dl-keep="'+str(p.id)+'"'+(!p.id?' disabled':'')+(p.kept?' checked':'')+'> '+str(p.name)+' · '+(p.minutes==null?'분 미확인':str(p.minutes)+'분')+'</label>').join('')+'</div></details>';
    }
    if(q.id==='05'){
      const names=(d.squad||[]).filter(p=>!preseason(d)&&p?.name&&!p.keeper&&p.pos!=='GK'&&!p.loanedOut&&p.minutes>=450).map(p=>p.name);
      if(names.length>=2)return [0,1].map(i=>'<label>선수 '+(i+1)+' <select data-dl-pair="'+i+'"><option value="">자동 선택</option>'+options(names,pair[i])+'</select></label>').join('');
    }
    return '';
  }
  function questions(d) {
    const groups=[['all','전체'],['race','리그'],['team','팀'],['player','선수']];
    let list=cases.filter(q=>category==='all'||q.group===category);
    if(!list.length)list=cases;
    const q=list.find(x=>x.id===selected) || list.find(x=>!x.need) || list[0];
    if(!q)return progress(0,1,'자료를 준비하고 있어요.');
    selected=q.id;
    if(q.id==='12'||q.id==='13')labTeamsLoad(d,true);
    const chip=(k,v)=>'<button type="button" data-dl-group="'+k+'" aria-pressed="'+(category===k)+'">'+v+'</button>';
    const buttons=list.map(x=>'<button type="button" data-dl-q="'+str(x.id)+'" aria-pressed="'+(x===q)+'"><b>'+str(x.id)+'</b><span>'+str(x.question||x.title)+'</span>'+
      (x.need?'<small>대기</small>':'')+'</button>').join('');
    const nav='<section class="dl-panel dl-rail"><div class="dl-head"><h3>오늘의 질문</h3><span>'+list.length+'개</span></div><div class="dl-groups">'+groups.map(g=>chip(...g)).join('')+'</div><div class="dl-list">'+buttons+'</div></section>';
    const rows=q.rows||[], args=controls(q,d);
    const title='<div class="dl-head"><span class="dl-tag">'+str(q.id)+'　'+str(q.title)+'</span><button type="button" class="lab-snap" data-dl-snap>이미지 저장</button></div>';
    const graph='<section class="dl-panel dl-answer">'+title+'<h3>'+str(q.answer || q.question || q.title)+'</h3>'+
      (args?'<div class="dl-args">'+args+'</div>':'')+(q.id==='01' && q.scenarios?'<p>우리 팀 전승을 가정한 팀별 최대 승점이에요.</p>':'')+(q.need?progress(q.have,q.goal,q.need):plot(q))+
      '<p class="dl-source">'+str(q.source || '이번 시즌 자료')+'</p></section>';
    const related=cases.filter(x=>x!==q&&!x.need&&x.group===q.group).concat(cases.filter(x=>x!==q&&!x.need&&x.group!==q.group)).slice(0,3);
    const detail='<section class="dl-panel dl-explain"><h3>어떻게 읽을까요?</h3><p>'+str(q.detail || q.need || q.source)+'</p><div class="dl-related">'+
      (related.length?'<b>이어 볼 질문</b>'+related.map(x=>'<button type="button" data-dl-q="'+str(x.id)+'">'+str(x.question||x.title)+'　›</button>').join(''):'<p>기록이 쌓이면 관련 질문이 여기에 나와요.</p>')+'</div></section>';
    const more=rows.length?'<section class="dl-panel dl-proof"><div class="dl-head"><h3>'+(q.scenarios?'다른 경우는 어떨까요?':'계산에 쓴 기록')+'</h3><span>'+rows.length+'개</span></div>'+gridTable(q.columns||[],rows)+'</section>':'';
    const upcoming=(d.next||[]).filter(x=>x?.opp && !x.res && x.gf==null && x.ga==null &&
      (!x.date || !d.gameDate || String(x.date).slice(0,10)>=String(d.gameDate).slice(0,10))).slice(0,3);
    const extra='<section class="dl-panel dl-next"><h3>'+(q.group==='player'?'같은 자리에서 비교해요':'다음 일정')+'</h3>'+
      (q.group==='player'?'<p>선수 탭에서는 시즌 기록과 두 선수의 90분당 값을, 분석 데스크에서는 출전 시간과 평점을 나란히 볼 수 있어요.</p>':
      upcoming.length?gridTable(['날짜','상대','장소'],upcoming.map(g=>[g.date?md(g.date):'–',g.opp,g.home===true?'홈':g.home===false?'원정':'–'])):'<p>예정된 경기가 없어요. 지금까지의 팀 기록은 카드 덱에 있어요.</p>')+
      '<button type="button" class="dl-link" data-labtab="'+(q.group==='player'?'player':q.group==='race'?'race':'team')+'">'+(q.group==='player'?'선수 비교':q.group==='race'?'리그 레이스':'카드 덱')+' 열기　›</button></section>';
    const block=summary(d),at=block.indexOf('<div class="ld5-overview">');
    const body='<div class="dl-grid'+(more?'':' dl-short')+'">'+nav+graph+detail+more+extra+'</div>';
    return at<0?block+body:block.slice(0,at)+'<div class="ds-lab">'+body+block.slice(at)+'</div>';
  }
  function changeTab(t) {
    state.labTab=t;
    try{localStorage.setItem(pref,t);}catch(_){}
    refresh();
    view()?.querySelector('[data-labtab][aria-pressed="true"]')?.focus({preventScroll:true});
  }
  function bind(v) {
    v.addEventListener('click',ev=>{
      const b=ev.target.closest('button');
      if(!b)return;
      const a=b.dataset;
      if('ld5Jump' in a){
        v.querySelector('.dl-grid')?.scrollIntoView({block:'start'});
        v.querySelector('.dl-list [aria-pressed=true]')?.focus({preventScroll:true});
        return;
      }
      if(a.dlGroup){category=a.dlGroup;selected='';}
      else if(a.dlQ){
        selected=a.dlQ;
        if(!cases.some(q=>q.id===selected&&(category==='all'||category===q.group)))category='all';
      } else if(a.dlSnap!==undefined){
        const card=b.closest('.dl-panel');
        loadMod('labx',()=>Y.mods.labx.snap(card));
        return;
      } else if(a.dlFilter){deckFilter=a.dlFilter;state.labCard=0;}
      else return;
      refresh();
      const next=v.querySelector(a.dlFilter?'[data-dl-filter][aria-pressed="true"]':a.dlGroup?'[data-dl-group][aria-pressed="true"]':'.dl-list [aria-pressed="true"]');
      if(next)next.focus({preventScroll:true});
    });
    v.addEventListener('change',ev=>{
      const t=ev.target, a=t.dataset;
      if(a.dlExpiry!==undefined){expiryDate=t.value;keep=[];}
      else if(a.dlRole!==undefined)role=t.value;
      else if(a.dlPair!==undefined)pair[+a.dlPair]=t.value;
      else if(a.dlKeep!==undefined){
        const option=cases.find(q=>q.id==='03')?.options?.find(x=>String(x.id??x.name)===a.dlKeep);
        const id=option?.id??option?.name;
        if(id==null)return;
        keep=t.checked?[...new Set(keep.concat(id))]:keep.filter(v=>v!==id);
      } else return;
      refresh();
      const control=['data-dl-expiry','data-dl-role','data-dl-pair','data-dl-keep'].find(k=>t.hasAttribute(k));
      if(control) v.querySelector('['+control+'="'+CSS.escape(t.getAttribute(control))+'"]')?.focus({preventScroll:true});
    });
  }

  function renderLab(d) {
    var v = $('view-lab'); if (!v) return;
    var tab=state.labTab || getPref();
    if(!tabs.some(x=>x[0]===tab))tab='questions';
    state.labTab=tab;
    const needsData=['questions','team','desk'].includes(tab);
    if(needsData && !useModule('labdata',d))return;
    if(needsData && (!useModule('race',d,true)||!useModule('expiry',d,true)))return;
    if(tab==='desk' && !useModule('labdesk',d))return;
    resetSession(d);
    d=labSource(d);
    labLeagueStyle(); labLeagueLoad(d);
    var league = labLeague(d);
    var L = [], cards = []; try { if(!preseason(d)) L = labPlayers(d).filter(x=>x?.p&&!x.p.loanedOut&&x.p.pos!=='GK'); } catch (e) { L = []; }
    cases=needsData?dataset(d,league):[];
    var html = '<div class="dl-top"><div class="lab-tabs" role="group" aria-label="데이터 랩">'+tabs.map(([key,label])=>
      '<button type="button" data-labtab="'+key+'" aria-pressed="'+(tab===key)+'">'+label+'</button>').join('')+
      '</div>'+(tab==='questions'&&Y.charts&&document.documentElement.dataset.y7skin==='yagobi-seven'?'<button type="button" data-ld5-jump>오늘의 질문 ↓</button>':'')+'<span>'+[d.club,d.division,d.season].filter(Boolean).map(str).join('　·　')+'</span></div>';
    var card = function (title, small, inner, cls) { return inner ? '<div class="card ' + (cls || '') + '"><h3>' + title + (small ? '<small>' + small + '</small>' : '') + '<button type="button" class="lab-snap" data-labsnap="1" title="이 카드를 이미지로 저장">📷</button></h3>' + inner + '</div>' : ''; };
    var deckH = '';
    if (tab === 'team' && !preseason(d)) {
      labTeamsLoad(d, true);
      try { cards = allCards(d); } catch (e) { cards = []; }
      deckH = filteredDeck(d, cards);
    }
    var labPair = function (a, b, cls) { var xs = [a, b].filter(Boolean); return xs.length ? '<div class="rvx-grid g2 lab-grid lab-pair ' + cls + (xs.length < 2 ? ' one' : '') + '">' + xs.map(function (x) { return '<div class="rvx-col">' + x + '</div>'; }).join('') + '</div>' : ''; };
    function profile(p){
      const line=(label,value)=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>';
      return '<div class="dl-profile"><b>'+faceHtml(p.id,p.name,'face','me')+str(cleanName(p.name))+' · '+str(posName(p.pos))+'</b>'+
        line('출전 시간',fmt(p.minutes)+'분')+line('득점',fmt(p.goals))+line('도움',fmt(p.assists))+
        line('평점',okNum(p.rating)&&p.rating>0?p.rating.toFixed(2):'–')+'</div>';
    }
    if(tab==='player'&&!preseason(d)){
    var who = L.filter(function (x) { return x.p.name === state.labWho; })[0] || L.slice().sort(function (a, b) { return (b.p.minutes || 0) - (a.p.minutes || 0); })[0];
    var opts = function (cur) { return L.slice().sort(function (a, b) { return a.p.name < b.p.name ? -1 : 1; }).map(function (x) { return '<option value="' + esc(x.p.name) + '"' + (cur && x.p.name === cur.p.name ? ' selected' : '') + '>' + esc(cleanName(x.p.name)) + ' · ' + esc(posName(x.p.pos) || '') + '</option>'; }).join(''); };
    var bars = tab === 'player' ? card('선수 백분위', '', who ? labLeagueBars(d, L, who, league, opts(who)) :
      '<p class="empty">180분 이상 뛴 필드 선수가 생기면 그려져요.</p>', 'dlg-pct') : '';
    var A = (state.labA?null:who) || L.filter(function (x) { return x.p.name === state.labA; })[0] || L.slice().sort(function (a, b) { return ((b.p.goals || 0) + (b.p.assists || 0)) - ((a.p.goals || 0) + (a.p.assists || 0)); })[0];
    var B = L.filter(function (x) { return x !== A && x.p.name === state.labB; })[0] || L.slice().sort(function (a, b) { return ((b.p.goals || 0) + (b.p.assists || 0)) - ((a.p.goals || 0) + (a.p.assists || 0)); }).filter(function (x) { return x !== A; })[0];
    var duel = L.length===1 ? progress(1,2,'180분 이상 뛴 필드 선수가 한 명 더 필요해요.') : '';
    if (A && B) {
      var rows = [['출전 시간', num(A.p.minutes), num(B.p.minutes), A.p.minutes, B.p.minutes], ['평점', num(A.p.rating, 2), num(B.p.rating, 2), A.p.rating, B.p.rating]].concat(LAB_M.filter(function (m) { return A.v[m[0]] != null && B.v[m[0]] != null; }).map(function (m) { var dc = m[0] === 'pcp' ? 0 : 2; return [m[1] + (m[3] ? ' /90' : ''), num(A.v[m[0]], dc), num(B.v[m[0]], dc), A.v[m[0]], B.v[m[0]]]; }));
      duel = '<div class="lab-duel"><div class="ld-head"><span data-pid="' + esc(A.p.name) + '">' + faceHtml(A.p.id, A.p.name, 'face', 'me') + '<select id="labA" aria-label="첫 번째 선수">' + opts(A) + '</select></span><b>대</b><span data-pid="' + esc(B.p.name) + '">' + faceHtml(B.p.id, B.p.name, 'face', 'me') + '<select id="labB" aria-label="두 번째 선수">' + opts(B) + '</select></span></div>'
        + rows.map(function (r) { return '<div class="ld-row"><b class="' + (r[3] > r[4] ? 'win' : '') + '">' + r[1] + '</b><span>' + esc(r[0]) + '</span><b class="' + (r[4] > r[3] ? 'win' : '') + '">' + r[2] + '</b></div>'; }).join('') + '</div>';
    }
    }
    const ranked=tab==='race' && !preseason(d) && (d.table||[]).some(r=>r&&r.played>0);
    if(ranked){
    var ft = labFormTable(d), formHtml = ft.length ? '<div class="lab-ft">' + ft.map(function (z, i) { return '<div class="ft-row' + (z.r.mine ? ' mine' : '') + '"><i>' + (i + 1) + '</i><span>' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><em class="ft-f">' + z.f.map(function (c) { return '<b class="fb ' + c + '">' + ({ W: '승', D: '무', L: '패' }[c] || '') + '</b>'; }).join('') + '</em><u class="' + (z.r.pos - (i + 1) >= 3 ? 'up' : z.r.pos - (i + 1) <= -3 ? 'dn' : '') + '">실제 ' + z.r.pos + '위</u><strong>' + z.pts + '</strong></div>'; }).join('') + '</div>' : '';
    var fx = (d.next || []).filter(function (g) { return g && g.opp; }).slice(0, 4).map(function (g) { var r = (d.table || []).filter(function (x) { return x.team === g.opp; })[0], ppg = r && r.played ? r.points / r.played : null; return '<div class="fx-cell' + (ppg == null ? '' : ppg >= 1.9 ? ' h' : ppg >= 1.3 ? ' m' : ' e') + '"><small>' + esc(md(g.date)) + ' · ' + (g.home ? '홈' : '원정') + '</small><b>' + teamLogo(d, g.opp, 'tlogo') + esc(g.opp) + '</b><span>' + (r ? r.pos + '위 · 경기당 ' + num(ppg, 2) + '점' : esc(g.comp || '')) + '</span></div>'; }).join('');
    // v5.16.8: the four season cards in one 2×2 view (each scrolls inside, our row brought into view); ⤢ opens one big.
    var qx = function (t) { return t + '<button type="button" class="lq-x" data-labbig="1" title="크게 보기">⤢ 크게</button>'; };
    // lab-top-v1 (jacob 12-10 '데이터랩에서 이걸 맨위로올리고 · 여기부분 사이즈 조절해서 맞게'): 결승선까지 first; below the 2×2, the two
    // tables side by side (요즘 | 그날 이후) and the two maps side by side, each pair the same size
    var raceH = card('🏁 결승선까지', '맞대결을 따로 계산하지 않은 보수적인 기준이에요 · 남은 일정 · 경쟁 팀 기세', labFinish(d), 'lab-fin wide') + '<div class="lab-quad">' + card(qx('시즌이 끝나면 · 확률표'), '시뮬레이션 1만 번 · 진할수록 높아요', labProbHtml(d), 'lab-probc lq') + card(qx('기대보다 잘하는 팀 · 못하는 팀'), '득실로 본 기대 승점과 실제 승점', labDumbbell(d), 'lq')
      + card(qx('우리가 뛰는 레이스'), '지금 승점과 예상 승점', labRace(d), 'lq') + card(qx('파워 랭킹'), '지금 가장 센 팀 · 순위표와 다를 수 있어요', labPower(d), 'lq') + '</div>';

    // lab-pack-v1 (jacob 12-11 '1번사진 오른쪽에 2번 잘하면 넣을수있을듯'): an empty card used to leave its pair with one half-width card
    //   (그날 이후 순위표 alone, then 팀 기록 지도 alone under it, the right half bare) — the cards that have something now fill pairs in order
    var lab4 = [card('요즘 순위표', '최근 5경기만으로 매긴 순위', formHtml), card('그날 이후 순위표', '달이 바뀔 때 기억한 순위표와 비교', labSinceHtml(d)),
      card('공격 · 수비 지도', '점선은 리그 중간값 · 우리 팀은 테두리', labMap(d)), card('팀 기록 지도', '리그 팀 기록 두 가지를 골라 비교 · 점선은 중간값', labTeamMap(d))].filter(Boolean);
    // 비교할 경기가 없으면 짧은 안내 밑에 남은 지도 한 장을 배치해요.
    if (lab4.length === 3 && formHtml && lab4[1].includes('class="empty"')) lab4[1] += lab4.pop();
    for (var l4 = 0; l4 < lab4.length; l4 += 2) raceH += labPair(lab4[l4], lab4[l4 + 1], l4 ? 'lab-maps' : 'lab-tabs2');
    raceH += modPiece('mlb', 'season', [d, 'imp']);   // mlb-v1: 남은 일정 중요도 · 최종 승점 띠
    }
    if(tab==='team'&&!preseason(d)){
    var teamH = deckH + '<div class="rvx-grid g2 lab-grid lab-xn"><div class="rvx-col">' + modPiece('labx', 'xg', [d]) + '</div><div class="rvx-col">' + modPiece('labx', 'net', [d]) + '</div></div>' /* lab-xn-v1 (jacob 12-16 '가로 반씩 줄여서 한줄에'): xG 추세 | 골 연결망 */ + '<div class="rvx-grid g2 lab-grid"><div class="rvx-col">' + modPiece('mlb', 'season', [d, 'lead']) + '</div><div class="rvx-col">' + modPiece('mlb', 'drama', [d]) + '</div></div>';   // mlb-v1
    if (tab === 'team') teamH += gx7Slot('shotPaths', [d], '');
    }
    // Open the heavy player map only for the player tab. Keep the existing
    // squad-only module and FM leaderboard below the two comparisons.
    var playerH='';
    if(tab==='player'&&!preseason(d)){
      playerH=labPair(card('선수 맞대결','90분당 기록 · 높은 쪽이 굵게',duel),
        who ? modPiece('mlb','pct',[d,who.p,true]) : '', 'lab-pl');
      playerH+='<div class="dlg-pair"><div class="rvx-col">'+bars+'</div><div class="rvx-col">'+modPiece('labx','pmap',[d,league])+'</div></div>';
      playerH+=labPair(who ? card('최근 12경기 평점 흐름',esc(cleanName(who.p.name))+' · 야고비가 기록한 경기',labFlow(d,who.p)) : '',
        modPiece('labx','lrank',[d]),'lab-pl');
    }
    if(tab==='questions')html+=questions(d);
    if(tab==='desk')html+=Y.mods.labdesk.render(d,{league,players:L,questions:cases,redraw:refresh});
    if(preseason(d) && ['team','race','player'].includes(tab)){
      html+=progress(0,1,'프리시즌이에요. 새 시즌 공식전 기록이 쌓이면 이 탭에서 비교할 수 있어요.');
    } else if(tab==='team')html+=teamH;
    else if(tab==='race')html+= ranked?raceH:progress(0,1,'리그 첫 경기가 끝나면 순위와 승점 흐름을 볼 수 있어요.');
    else if(tab==='player'){
      const best=Math.max(0,...(d.squad||[]).filter(p=>p?.name&&!p.keeper&&!p.loanedOut&&p.pos!=='GK'&&okNum(p.minutes)).map(p=>p.minutes));
      html+=(!L.length?progress(best,180,best<180?'필드 선수 한 명이 '+(180-best)+'분 더 뛰면 비교할 수 있어요.':'필드 선수의 출전 기록을 확인하고 있어요.'):profile(who.p))+ playerH;
    }
    const before=v.querySelector('.dl-list'), y=before?before.scrollTop:0, keepOpen=!!v.querySelector('.dl-keep[open]');
    v.innerHTML=html;
    if(keepOpen){const k=v.querySelector('.dl-keep');if(k)k.open=true;}
    const list=v.querySelector('.dl-list');
    if(list){
      const item=list.querySelector('[aria-pressed="true"]');
      list.scrollTop=y;
      if(item){
        const rect=item.getBoundingClientRect(), bounds=list.getBoundingClientRect();
        if(rect.top<bounds.top||rect.bottom>bounds.bottom)list.scrollTop+=rect.top-bounds.top-36;
      }
    }
    try { [].forEach.call(v.querySelectorAll('.lab-quad > .card'), function (c) { var mine = c.querySelector('.mine'), box = c.lastElementChild; if (mine && box && box.scrollHeight > box.clientHeight) box.scrollTop = Math.max(0, mine.offsetTop - box.offsetTop - box.clientHeight / 2 + mine.offsetHeight / 2); }); } catch (e) { }
    if (v.labBound) return; v.labBound = true; bind(v);
    // A clean view can reopen without a render. Refresh an expired miss or legacy baseline,
    // never a cached card deck or the hidden room.
    window.addEventListener('yagobi:view', function () {
      if (state.view === 'lab' && state.data) { if(unavailable.size){unavailable.clear();refresh();return;} labLeagueLoad(state.data); labTeamsLoad(state.data); }
    });
    v.addEventListener('click', function (e) {
      var q = e.target.closest && e.target.closest('[data-labbig]'); if (!q) return; var c = q.closest('.card'); if (!c) return; e.stopPropagation();
      var ov = document.createElement('div'); ov.className = 'tw-ov lab-ov lq-ov'; ov.innerHTML = '<div class="tw-box lq-box"><button type="button" class="tw-x" aria-label="닫기">✕</button>' + c.outerHTML + '</div>';
      ov.querySelectorAll('.lq-x,.lab-snap').forEach(function (x) { x.remove(); });
      var power = ov.querySelector('.lab-pw');
      if (power) power.outerHTML = labPower(state.data, true);
      document.body.appendChild(ov);
      var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); }, onKey = function (ev) { if (ev.key === 'Escape') close(); };
      document.addEventListener('keydown', onKey); ov.addEventListener('click', function (ev) { if (ev.target === ov || ev.target.closest('.tw-x')) close(); });
    });
    v.addEventListener('click', function (e) {
      var b; if (!state.data) return;
      if ((b = e.target.closest('[data-labscope]'))) {
        if (b.disabled) return;
        var scope = b.getAttribute('data-labscope');
        if (scope === 'lg' && !labCardScope(state.data)) return;
        state.labCardScope = scope === 'lg' ? 'lg' : 'sq'; state.labCard = 0;
        try { localStorage.setItem('yagobi.lab.cardscope', state.labCardScope); } catch (er) { }
        renderLab(state.data);
        var chip = v.querySelector('[data-labscope][aria-pressed="true"]');
        if (chip) chip.focus({ preventScroll: true }); return;
      }
      if ((b = e.target.closest('[data-labvenue]'))) { e.stopPropagation(); labSetVenue(b); return; }
      if ((b = e.target.closest('[data-dlgbase]'))) {
        if (b.disabled) return;
        state.labBaseChoice = b.getAttribute('data-dlgbase') === 'sq' ? 'sq' : 'lg';
        try { localStorage.setItem('yagobi.lab.base', state.labBaseChoice); } catch (er) { }
        renderLab(state.data); var nextChip = v.querySelector('[data-dlgbase][aria-pressed="true"]');
        if (nextChip) nextChip.focus({ preventScroll: true }); return;
      }
      if ((b = e.target.closest('[data-labtab]'))) { changeTab(b.dataset.labtab); return; }
      if ((b = e.target.closest('[data-labsnap]'))) { e.stopPropagation(); var sc = b.closest('.lcard, .card'); if (sc) loadMod('labx', function () { var m = window.YG.mods.labx; if (m && m.snap) m.snap(sc); }); return; }
      if ((b = e.target.closest('[data-labnav]'))) { state.labCard = (state.labCard || 0) + (+b.getAttribute('data-labnav')); try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-labpow]'))) { state.labPowAll = !state.labPowAll; try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-labpick]'))) { e.stopPropagation(); labPickPopup(state.data); return; }
      if ((b = e.target.closest('[data-lcpin]'))) { e.stopPropagation(); var pid0 = b.getAttribute('data-lcpin'), P0 = labPins(), k0 = P0.indexOf(pid0); if (k0 >= 0) P0.splice(k0, 1); else if (labCanPin(P0)) P0.unshift(pid0); else return; saveJson('yagobi.labpins', P0.slice(0, 24)); state.labCard = 0; try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-lcmore]'))) { state.labMore = state.labMore || {}; var mid = b.getAttribute('data-lcmore'); state.labMore[mid] = !state.labMore[mid]; try { renderLab(state.data); } catch (er) { } return; }
      if ((b = e.target.closest('[data-lcard]')) && !e.target.closest('[data-pid]')) { var id = b.getAttribute('data-lcard'), cs = []; try { cs = allCards(state.data); } catch (er) { cs = []; } labOpenCard(cs.filter(function (c) { return c.id === id; })[0]); }
    });
    v.addEventListener('change', function (e) {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'labSince') state.labSince = t.value; else if (t.id === 'labTx') state.labTx = t.value; else if (t.id === 'labTy') state.labTy = t.value; else if (t.id === 'labWho') state.labWho = state.labA = t.value; else if (t.id === 'labA') state.labWho = state.labA = t.value; else if (t.id === 'labB') { if(t.value===v.querySelector('#labA').value)state.labWho=state.labA=state.labB||t.querySelector('option[selected]')?.value; state.labB=t.value; } else return;
      try { renderLab(state.data); } catch (er) { }
    });
  }
  return renderLab;
  };
})(window.YG);
