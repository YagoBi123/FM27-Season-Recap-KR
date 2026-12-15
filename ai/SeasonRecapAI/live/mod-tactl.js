/* EF-6 · 전술을 바꾼 앞뒤. Only opened for a report with actual EF-3 changes.
   The clock and the running totals come from mcTick. Neither a poll nor an FM action. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.tactl) return;
  var esc = Y.esc;
  var labels = { men: '플레이 성향', shape: '우리 모양', slot: '전술', ti: '팀 지침' };
  var mind = { verydefensive: '극단적 수비형', defensive: '수비형', cautious: '신중형', balanced: '일반형', positive: '지배형', attacking: '공격형', veryattacking: '극단적 공격형' };
  // Same labels and confirmed field-specific option IDs as mod-tactic; opening a report never loads the lab.
  var ti = {
    PassingDirectness: ['패스 방식', 2019653698, '더 다이렉트하게'],
    Tempo: ['템포', 1345339954, '높게'],
    TacticWidth: ['공격 폭', 1347573861, '매우 넓게'],
    AttackingTransition: ['공격 전환', 1734436950, '역습'],
    CreativeFreedom: ['창조성', 1934574368, '균형'],
    TimeWasting: ['시간 보내기', 1315850041, '자제'],
    StoppageStrategy: ['세트피스 유도', 1869829494, '인플레이 상황 유지'],
    Patience: ['참을성', 1364668513, '보통'],
    ShotsFromDistance: ['중거리 슛', 1951290700, '균형'],
    CrossingStyle: ['크로스 스타일', 1817334343, '균형'],
    Dribbling: ['드리블', 1480870768, '균형'],
    SupportingRuns: ['공격 가담', 1128871265, '양쪽 측면 오버랩'],
    ProgressThrough: ['전진', 1849981002, '양쪽 측면'],
    PassReception: ['패스 스타일', 1196126273, '균형'],
    BuildUpStrategy: ['빌드업 전술', 1732331848, '균형'],
    GoalKicks: ['골킥', 1248478788, '혼합'],
    GoalkeeperDistributionSpeed: ['골키퍼 배급 속도', 842232368, '균형'],
    GoalkeeperDistributionTarget: ['골키퍼 배급', 1732531317, '풀백'],
    LineOfEngagement: ['압박 기준선', 1196979288, '중간 블록'],
    DefensiveLine: ['수비 라인', 894978671, '보통'],
    DefensiveLineBehaviour: ['수비 라인 행동', 1397124971, '균형'],
    PressingTrigger: ['압박 실행', 2000905329, '더 자주'],
    DefensiveTransition: ['수비 전환', 1396068403, '보통'],
    Tackling: ['태클', 1297249398, '보통'],
    PreventGKShort: ['골키퍼 짧은 볼 배급', 1667524405, '아니요'],
    PressingTrap: ['압박 트랩', 1381658469, '밖으로 유도'],
    CrossEngagement: ['크로스 플레이', 1097682775, '균형'],
    TacticalIntensity: ['강도'], Marking: ['마크'], SupportingRunsCombined: ['공격 가담'], SupportingRunsSecondary: ['공격 가담']
  };
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function ko(s) { return /^[가-힣0-9 ·,()↔+%-]+$/.test(s) && /[가-힣]/.test(s) ? s : ''; }
  function formation(s) {
    var g = s.match(/(?:^|[^\d])([1-9](?:\s*[-–]\s*[1-9]){1,5})(?!\d)/);
    return g ? g[1].replace(/\s/g, '').replace(/–/g, '-') : '';
  }
  function option(key, s) {
    var row = has(ti, key) && ti[key];
    return row && String(row[1]) === s ? row[2] : ko(s);
  }
  function display(k, v) {
    var i = v.replace(/\s/g, '').toLowerCase();
    if (k === 'men') return has(mind, i) ? mind[i] : ko(v);
    if (k === 'shape') return formation(v);
    if (k === 'slot') return /^[1-3]$/.test(v) ? v + '번' : ko(v) || formation(v);
    return ko(v);
  }
  function change(e) {
    if (!e || !Number.isInteger(e.min) || e.min < 0 || e.min > 130 || e.from == null || e.to == null) return null;
    var k = e.kind, a = String(e.from).trim(), b = String(e.to).trim(), title;
    if (!a || !b || a === b || /[?]/.test(a + b)) return null;
    if (k === 'opshape') {
      // Only the formation digits cross this boundary. Never show a raw opponent value.
      a = formation(a); b = formation(b);
      return a && b && a !== b ? { min: e.min, opp: true, text: '상대 모양 바꿈 (' + a + ' → ' + b + ')' } : null;
    }
    if (!has(labels, k)) return null;
    title = labels[k];
    if (k === 'ti' && b.indexOf(':') >= 0) {
      var key = b.split(':')[0];
      if (has(ti, key)) title = ti[key][0];
      a = a.indexOf(key + ':') === 0 ? option(key, a.slice(key.length + 1)) : '';
      b = option(key, b.slice(key.length + 1));
    } else {
      if (k === 'shape') title = /^공 없을 때/.test(b) ? '공 없을 때' : '공 있을 때';
      a = display(k, a); b = display(k, b);
    }
    var detail = a && b && a !== b ? a + ' → ' + b : b;
    return { min: e.min, text: title + (detail ? ' · ' + detail : ' 바꿈'), short: b || title };
  }
  function htEnd(m) {
    var s = String(m.time || ''), x = s.match(/45\s*\+\s*(\d+)/);
    if (x) return Math.min(55, 45 + +x[1]);
    return /Half.?Time/i.test(m.period || '') && /^(4[6-9]|5[0-5])(?:[:′']|$)/.test(s) ? parseInt(s, 10) : 45;
  }
  // Last observed running totals at each minute. A clock rollback replaces the overlapping added-time tail.
  function series(pts, lim) {
    var P = [];
    (Array.isArray(pts) ? pts : []).forEach(function (p) {
      if (!p || !Number.isInteger(p.t) || p.t < 0 || p.t > lim) return;
      while (P.length && P[P.length - 1].t > p.t) P.pop();
      if (P.length && P[P.length - 1].t === p.t) {
        // A one-second packet can follow a detailed read in the same minute.
        var prev = P.pop(), latest = Object.assign({}, p);
        Object.keys(bits).forEach(function (key) {
          if (!read(p, key) && read(prev, key)) {
            latest[key] = prev[key];
            if (latest.tv != null) latest.tv |= bits[key];
          }
        });
        p = latest;
      }
      P.push(p);
    });
    return P;
  }
  var bits = { hh: 1, ah: 2, hx: 4, ax: 8, hc: 16, ac: 32 };
  function read(p, key) { return (p.tv == null || p.tv & bits[key]) && Number.isFinite(p[key]) && p[key] >= 0; }
  function compare(P, min, end, mh) {
    if (min < 5 || end - min < 5) return { brief: true };
    var a, b, c;
    P.forEach(function (p) {
      if (p.t >= min - 10 && p.t <= min && !a) a = p;
      if (p.t <= min) b = p;
      if (p.t > min && p.t <= end) c = p;
    });
    if (!a || !b || !c || min - b.t > 1) return null;
    var before = b.t - a.t, after = c.t - b.t;
    if (before < 5 || c.t - min < 5) return { brief: true };
    // Use only pairs measured on both sides of the change. In particular, a short tick's carried
    // chance counter isn't a new reading. Accept a measured value within one minute inside the window.
    function pair(key) {
      var x, y, z;
      P.forEach(function (p) {
        if (!read(p, key)) return;
        if (p.t >= a.t && p.t <= a.t + 1 && !x) x = p;
        if (p.t >= min - 1 && p.t <= min) y = p;
        if (p.t >= c.t - 1 && p.t <= c.t) z = p;
      });
      if (!x || !y || !z || y[key] < x[key] || z[key] < y[key] || y.t - x.t < 5 || z.t - y.t < 5) return null;
      var l = y[key] - x[key], r = z[key] - y[key];
      return { left: l, right: r, delta: 10 * (r / (z.t - y.t) - l / (y.t - x.t)) };
    }
    var us = mh ? 'h' : 'a', them = mh ? 'a' : 'h';
    var sh = pair(us + 'h'), xg = pair(us + 'x'), ch = pair(them + 'c');
    if (!sh && !xg && !ch) return null;
    var score = (xg ? xg.delta : sh ? sh.delta * .10 : 0) - (ch ? ch.delta * .10 : 0);
    function fmt(side) {
      return [sh && '슈팅 ' + sh[side], xg && 'xG ' + xg[side].toFixed(2), ch && '실점 기회 ' + ch[side]].filter(Boolean).join(' · ');
    }
    return { before: before, after: after, left: fmt('left'), right: fmt('right'),
      verdict: score >= .15 - 1e-8 ? '통함' : score <= -.15 + 1e-8 ? '역효과' : '그대로' };
  }
  function rows(tl, pts, mh, half) {
    if (!Array.isArray(tl) || !tl.length) return [];
    var lim = half ? htEnd(half) : 130, P = series(pts, lim);
    var events = tl.slice(-40).map(change).filter(function (e) { return e && e.min <= lim; }).sort(function (a, b) { return a.min - b.min; });
    var stop = P.length ? Math.min(lim, P[P.length - 1].t) : lim;
    events.forEach(function (e, i) {
      if (e.opp) return;
      var n = i + 1; while (events[n] && events[n].min === e.min) n++;
      var end = Math.min(stop, e.min + 10, events[n] ? events[n].min : lim);
      e.result = compare(P, e.min, end, mh);
    });
    return events;
  }
  // EF-8c. Increasing x in elapsed minutes, even for a single mark. Keep the observed
  // minute in the detail rows when stoppage/extra time shares the end of the scale.
  function axis(events, half, mh, ev) {
    var end = half ? 45 : 90, ticks = '', dots = '', lanes = [], caps = '', last = -10;
    var marks = events.slice(), limit = half ? htEnd(half) : 130;
    var keys = { us: '우리 변경', op: '상대 모양', gf: '득점', ga: '실점' }, seen = {};
    // Goals are landmarks only. Never insert them into the tactic comparison windows.
    if (Array.isArray(ev) && typeof mh === 'boolean') ev.forEach(function (g) {
      if (!g || g.k !== 'goal' || typeof g.home !== 'boolean' || !Number.isInteger(g.t) || g.t < 0 || g.t > limit) return;
      var key = g.home === mh ? 'gf' : 'ga', extra = /^(\d{1,3})\+(\d{1,2})$/.exec(g.tx || '');
      var when = extra && +extra[1] === g.t ? extra[0] : (g.inc ? '' : '~') + g.t;
      marks.push({ min: g.t, when: when, goal: key, text: keys[key] });
    });
    for (var t = 0; t <= end; t += 15) {
      ticks += '<span style="left:' + (100 * t / end).toFixed(3) + '%">' + (t === 45 && !half ? 'HT' : t + '′') + '</span>';
    }
    marks.sort(function (a, b) { return a.min - b.min; }).forEach(function (e) {
      var x = 100 * Math.min(e.min, end) / end, lane = 0;
      // Leave 12px on a 220px rail. Stack vertically, never shift the actual x.
      while (lane < lanes.length && x - lanes[lane] < 5.5) lane++;
      lanes[lane] = x;
      var key = e.goal || (e.opp ? 'op' : 'us'), tag = (e.when || e.min) + '′', label = esc(tag + ' ' + e.text);
      if (!seen[key]) seen[key] = [];
      if (e.goal) seen[key].push(tag);
      dots += '<i class="ef-tl-dot ef-tl-' + key + '" style="left:' + x.toFixed(3)
        + '%;top:' + (17 + lane * 12) + 'px" role="img" aria-label="' + label + '" title="' + label + '"></i>';
      // A caption gets its own 12% slot. Every time remains in the rows or goal key.
      var center = Math.max(6, Math.min(x, 94));
      if (center - last >= 12) {
        caps += '<span class="ef-tl-cap" style="left:' + center.toFixed(3) + '%">' + tag + '<b>' + esc(e.short || keys[key]) + '</b></span>';
        last = center;
      }
    });
    var legend = Object.keys(keys).filter(function (k) { return seen[k]; }).map(function (k) {
      return '<span><i class="ef-tl-' + k + '"></i>' + keys[k] + (seen[k].length ? ' ' + seen[k].join(' · ') : '') + '</span>';
    }).join('');
    return '<div class="ef-tl-key">' + legend + '</div><div class="ef-tl-scroll"><div class="ef-tl-track" style="height:' + (62 + (lanes.length - 1) * 12)
      + 'px"><div class="ef-tl-ticks">' + ticks + '</div><i class="ef-tl-ht" style="left:' + (half ? 100 : 50) + '%"></i>' + dots + caps + '</div></div>';
  }
  function card(tl, pts, mh, half, ev) {
    var events = rows(tl, pts, mh, half); if (!events.length) return '';
    var list = '', graded = false;
    events.forEach(function (e) {
      var tag = e.min + '′ ', v = e.result;
      var name = '<b>' + tag + esc(e.text) + '</b>';
      if (!v || v.brief) list += '<div class="ttl-short">' + name + (v ? '<span>짧아서 판단 안 해요</span>' : '') + '</div>';
      else {
        graded = true;
        var cls = v.verdict === '통함' ? 'good' : v.verdict === '역효과' ? 'bad' : 'even';
        list += '<div class="ttl-row">' + name + '<span><small>바꾸기 전 ' + v.before + '분</small>' + v.left + '</span>'
          + '<span><small>바꾼 뒤 ' + v.after + '분</small>' + v.right + '</span><strong class="ef-verdict ' + cls + '" title="판정">' + v.verdict + '</strong></div>';
      }
    });
    return '<section class="ttl6 ' + (half ? 'ht-box' : 'card gmd-c') + '"><style>' + style + '</style>'
      + '<h4>' + (half ? '전반에 바꾼 전술' : '경기 중 바꾼 전술 타임라인') + '</h4>'
      + axis(events, half, mh, ev) + list
      + (graded ? '<p>앞뒤 기록을 10분 기준으로 비교해요. 다른 요인도 영향을 줄 수 있어요.</p>' : '') + '</section>';
  }
  // Included in the popup markup so the existing report mirror can render it without loading a script.
  var style = '.ttl6{min-width:0;container-type:inline-size;font-variant-numeric:tabular-nums;--tm:var(--muted,var(--mu,#92a1b4));--tl:var(--line,var(--ln,#314155))}'
    + '.hti>.ttl6{margin:10px 14px 0;max-height:165px;overflow:auto}.ttl6 h4{display:inline-block;font-size:13px;margin:0 10px 5px 0}'
    + '.ttl6 .ef-tl-key{display:inline-flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;line-height:16px;color:var(--tm);margin-bottom:5px}'
    + '.ttl6 .ef-tl-key i{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}'
    + '.ttl6 .ef-tl-scroll{overflow:auto;max-width:600px;margin:4px auto 8px}.ttl6 .ef-tl-track{position:relative;min-width:220px;margin:0 12px}'
    + '.ttl6 .ef-tl-track:before{content:"";position:absolute;inset:22px 0 auto;height:2px;background:var(--tl)}'
    + '.ttl6 .ef-tl-ht{position:absolute;top:15px;width:1px;height:16px;background:var(--faint,var(--tm));opacity:.6}'
    + '.ttl6 .ef-tl-ticks span,.ttl6 .ef-tl-cap{position:absolute;white-space:nowrap;transform:translateX(-50%);font-size:11px;line-height:14px;color:var(--tm)}'
    + '.ttl6 .ef-tl-cap{width:12%;text-align:center;bottom:0;color:var(--ink,var(--tx,inherit));font-weight:700;overflow:hidden;text-overflow:ellipsis}'
    + '.ttl6 .ef-tl-cap b{display:block;overflow:hidden;text-overflow:ellipsis;font-weight:400;color:var(--tm)}'
    + '.ttl6 .ef-tl-dot{position:absolute;transform:translateX(-50%);box-sizing:border-box;width:11px;height:11px;border-radius:50%;border:1px solid var(--panel,var(--cd,#13161b))}'
    + '.ttl6 .ef-tl-us{background:var(--ef-blue,var(--acc,#5b9bd5))}.ttl6 .ef-tl-op{background:var(--faint,var(--tm))}'
    + '.ttl6 .ef-tl-gf{background:var(--ef-ok,#3fb67a)}.ttl6 .ef-tl-ga{background:var(--ef-bad,#e5534b)}'
    + '.ttl6 .ttl-row,.ttl6 .ttl-short{display:grid;gap:6px 10px;align-items:center;border-top:1px solid var(--tl);padding:7px 0;font-size:12px;line-height:1.45;word-break:keep-all;overflow-wrap:anywhere}'
    + '.ttl6 .ttl-row{grid-template-columns:1.2fr 1fr 1fr auto}.ttl6 .ttl-short{grid-template-columns:1fr auto}.ttl6 .ttl-short span,.ttl6 small,.ttl6 p{color:var(--tm);font-size:11px;display:block}.ttl6 p{margin:4px 0 0}'
    + '.ttl6 .ef-verdict{white-space:nowrap;font-size:11px;padding:2px 7px;border-radius:4px;color:var(--tm);background:rgba(144,154,168,.13)}'
    + '.ttl6 .ef-verdict.good{color:var(--ef-ok,#3fb67a);background:rgba(63,182,122,.14)}.ttl6 .ef-verdict.bad{color:var(--ef-bad,#e5534b);background:rgba(229,83,75,.14)}'
    + '@container (max-width:400px){.ttl6 .ef-tl-cap b{visibility:hidden}}'
    + '@container (max-width:630px){.ttl6 .ttl-row{grid-template-columns:1fr 1fr}.ttl6 .ttl-row>b{grid-column:1/-1;padding-right:58px;grid-row:1}.ttl6 .ttl-row strong{grid-column:2;grid-row:1;justify-self:end}}';
  Y.mods.tactl = { card: card, rows: rows };
})();
