/* 득점 카드 · 경기 최우수 선수. R7 full and FjCard v2 are the same model.
   Keep calm, the goal queue, the legacy chart API and match reports independent.
   No extra module or asset request during startup. */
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
  function art() { if (document.getElementById('fja-css')) return; var l = document.createElement('link'); l.id = 'fja-css'; l.rel = 'stylesheet'; l.href = '/v6-art-fj.css'; document.head.appendChild(l); }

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

  function fjRankOn() { try { return localStorage.getItem('yagobi.fjrank') !== '0'; } catch (e) { return true; } }
  function portrait(sh, cls) {
    if (sh.photo) return '<span data-fjface class="' + cls + '"></span>';
    var parts = cn(sh.fjIn.who).trim().split(/\s+/);
    var text = parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '');
    return '<span class="initials ' + cls + '" style="display:flex;align-items:center;justify-content:center">' + esc(text.toUpperCase()) + '</span>';
  }
  function opLb() { var v = 100; try { v = H().gop ? H().gop() : 100; } catch (e) { } return v >= 100 ? '진하게' : v >= 85 ? '보통' : '연하게'; }
  function goalMinute(o) { return o.min == null ? '' : String(o.min).replace(/['\u2032\s]+$/, ''); }
  function milestone(sea, car) {
    var a = null, b = null, ns = nextStep(sea, STEPS); if (ns && ns - sea <= 5) a = { t: '시즌 ' + ns + '골까지', left: ns - sea, p: Math.round(sea / ns * 100) };
    if (car != null && car > sea) { var nc = (Math.floor(car / 25) + 1) * 25; if (nc - car <= 10) b = { t: '구단 통산 ' + nc + '골까지', left: nc - car, p: Math.round(car / nc * 100) }; }
    return a && b ? (b.left < a.left ? b : a) : a || b;
  }

  // R7 is a bounded, JSON-only view. Both surfaces use this same projection of one goal.
  function r7Number(x) {
    if (typeof x === 'string' && /^\d+(?:\.\d+)?$/.test(x.trim())) x=Number(x);
    return typeof x==='number' && Number.isFinite(x) && x>=0 ? x : null;
  }
  function r7Count(x) { const n=r7Number(x); return fjCount(n)?n:null; }
  function r7Board(d, assist, player, fallback) {
    const boards=d.stats && d.stats.league;
    if (!Array.isArray(boards)) return [];
    const candidates=boards.filter(b=>{
      if (!b || !Array.isArray(b.rows) || !b.rows.length) return false;
      const k=[b.key,b.type,b.title].filter(Boolean).join(' ');
      if (/expected|기대|평균|당|90|%|xG|xA|conceded|own\s*goal|자책|goals?\s*[+&/]\s*assists?|(?:골|득점)\s*[+&/]\s*도움/i.test(k)) return false;
      const a=/assist|도움|어시스트/i.test(k), g=/goal|득점|골/i.test(k);
      if (a && g && /[+&/]|and|공격포인트/i.test(k)) return false;
      return a ? assist : !assist && g;
    });
    // Snapshot positions matter. Do not sort or add today's goal to a published league total.
    const rows=[], first=new Map(), ties=new Set(), club=cn(d.club);
    for (const b of candidates) {
      for (let i=0;i<b.rows.length;i++) {
        const r=b.rows[i], v=r && r7Count(r.value ?? r.text);
        if (!r || !fjName(r.name) || v==null) continue;
        if (first.has(v)) ties.add(v); else first.set(v,i+1);
        rows.push({n:cn(r.name),team:cn(r.club || r.team || ''),v,mine:r.mine===true});
      }
      if (rows.length) break;
    }
    if (!rows.length) return [];
    const matches=rows.filter(r=>player && r.n===player && (r.mine || !club || !r.team || r.team===club));
    const exact=matches.filter(r=>r.mine || (club && r.team===club));
    const own=exact.length===1 ? exact[0] : matches.length===1 ? matches[0] : null;
    const top=rows.slice(0,assist?1:3);
    if (own && !top.includes(own)) top.push(own);
    const result=top.map(r=>({rk:(ties.has(r.v)?'=':'')+first.get(r.v),n:r.n,team:r.team,v:r.v,[assist?'as':'me']:r===own}));
    if (!matches.length && player && fallback!=null)
      result.push({rk:'–',n:player,team:club,v:fallback,[assist?'as':'me']:true});
    return result;
  }

  function r7Team(d,sh,a,total,m) {
    // Keep the official squad order unchanged. Only trust goal totals from the same released score.
    const mh=sh.side==='h', live=mh?m.hMen:m.aMen;
    const us=r7Count(mh?sh.hs:sh.as);
    const men=Array.isArray(live) && us!=null && r7Count(mh?m.hs:m.as)===us &&
      live.reduce((v,p)=>v+(p && r7Count(p.goals) || 0),0)<=us ? live : [];
    const rows=[];
    for (const q of a.sq) {
      if (!q || !q.name || q.loanedOut) continue;
      const n=cn(q.name), g=r7Count(q.goals);
      if (g==null) return null;
      const p=fjOne(men,'name',n,q.id), extra=p && r7Count(p.goals);
      rows.push({n,id:q.id,was:g,apps:r7Count(q.apps),v:n===a.k?total:g+(extra || 0),extra});
    }
    if (!rows.length) return null;
    const pos=1+rows.filter(r=>r.v>total).length, tied=rows.filter(r=>r.v===total).length>1;
    const first=rows.reduce((x,y)=>y.v>x.v || (x.n===a.k && y.v===x.v)?y:x);
    return {pos,tied,first};
  }

  function r7History(d,sh,a,m,team,total,today,card,graph) {
    const I=sh.fjIn, h=H(), perf=h.perfAll || Y.perfAll, store=h.mcStore || Y.mcStore;
    const date=fjDay(m.date) || fjDay(String(sh.mid || '').split('|')[0]) || fjDay(d.gameDate);
    const opp=cn(I.opp || (sh.side==='h'?sh.away:sh.home));
    if (!date || !today) return;
    let games=[], archive=[];
    try { if (perf) games=(perf(d)||{}).games; } catch (_) {}
    try { if (store) archive=(store(d)||{}).list; } catch (_) {}
    const fixtures=new Map(), club=cn(d.club);
    for (const r of Array.isArray(archive)?archive:[]) {
      const day=r && fjDay(r.date);
      if (!day || day>=date || r.replay || r.multi || (r.season && d.season && r.season!==d.season)) continue;
      const home=r.mineHome!=null?!!r.mineHome:cn(r.home)===club;
      if (cn(home?r.home:r.away)!==club) continue;
      const key=day+'|'+cn(home?r.away:r.home);
      fixtures.set(key,fixtures.has(key)?null:(home?r.hMen:r.aMen));
    }
    // perfTick starts with a baseline. Recover a skipped fixture only when the current
    // season fixture list and the archived player report agree on its identity.
    games=Array.isArray(games)?games.slice():[];
    const logged=new Set(games.map(g=>g && fjDay(g.date)));
    for (const g of Array.isArray(d.recent)?d.recent:[]) {
      const day=g && fjDay(g.date);
      if (!day || day>=date || logged.has(day) || g.replay || g.multi || !g.opp ||
          !d.season || g.season!==d.season || /친선|friendl/i.test(g.comp || '')) continue;
      const men=fixtures.get(day+'|'+cn(g.opp));
      if (!Array.isArray(men) || !men.length) continue;
      games.push({date:day,opp:g.opp,gf:g.gf,ps:men.filter(p=>p && p.name).map(p=>({n:p.name,id:p.id,g:p.goals,xg:p.xg}))});
    }
    const lead=team && team.first && team.first.n!==a.k ? team.first : null;
    const history=[], days=new Set();
    let complete=true, leadOK=!!lead, played=0, leadPlayed=0, sum=0, leadSum=0;
    const row=(ps,n,id)=>ps.filter(x=>x && (x.id!=null && id!=null?String(x.id)===String(id):cn(x.n)===n));
    for (const g of games) {
      if (!g || (g.season && d.season && d.season!==g.season)) continue;
      const day=fjDay(g.date);
      if (day && day>=date) continue;
      if (!day || days.has(day)) return;
      days.add(day);
      if (g.multi || g.replay || !Array.isArray(g.ps)) { complete=false; history.push({day,gap:true}); continue; }
      const ps=row(g.ps,a.k,a.p.id), ls=lead?row(g.ps,lead.n,lead.id):[];
      const mine=ps[0], other=ls[0], gf=r7Count(g.gf), otherName=cn(g.opp);
      const n=mine?r7Count(mine.g):0, l=other?r7Count(other.g):0;
      if (ps.length>1 || n==null || (gf!=null && n>gf)) { complete=false; history.push({day,gap:true}); continue; }
      if (ls.length>1 || l==null || (gf!=null && n+l>gf)) leadOK=false;
      if (mine) played++;
      if (other) leadPlayed++;
      sum+=n; leadSum+=l;
      let xg=mine?r7Number(mine.xg):null;
      if (mine && xg==null && otherName) {
        // perfTick stores goals, not individual xG. Join only the exact archived appearance.
        const x=fjOne(fixtures.get(day+'|'+otherName),'name',a.k,a.p.id);
        if (x && (x.goals==null || r7Count(x.goals)===n)) xg=r7Number(x.xg);
      }
      history.push({day,opp:otherName,g:n,l,played:!!mine,xg});
    }
    history.sort((x,y)=>x.day.localeCompare(y.day));
    const apps=r7Count(a.p.apps);
    if (sum>total-today || (apps!=null && played>apps)) return;
    const recent=[];
    for (let i=history.length-1;i>=0 && recent.length<4;i--) {
      const item=history[i];
      if (item.gap) break;
      if (item.played) recent.unshift(item);
    }
    recent.push({opp,g:today,xg:r7Number(I.xg)});
    card.form=recent.map(r=>r.g);
    // Do not draw a gap as a 0 xG appearance or borrow xG from another match.
    if ((recent.length>1 || apps===0) && recent.every(r=>fjName(r.opp) && r.g<=200 && r.xg!=null && r.xg<=200))
      graph.games=recent.map(({opp,xg,g})=>({opp,xg,g}));
    if (total>65535 || !complete || history.length>=256 || !history.length || sum!==total-today || apps==null || played!==apps) return;
    function cumulative(field,finish) {
      let n=0;
      return history.map(r=>n+=r[field]).concat(finish);
    }
    graph.season=cumulative('g',total);
    if (leadOK && lead.v<=65535 && lead.extra!=null && leadPlayed===lead.apps && leadSum===lead.was) {
      graph.leader=cumulative('l',lead.v);
      graph.leaderName=lead.n;
    }
  }

  function goalModel(d,sh,cache=null) {
    const I=sh && sh.fjIn;
    if (!d || !I || !fjName(I.who) || I.ambiguous || !['h','a'].includes(sh.side)) return null;
    const k=cn(I.who), sq=d.squad || [], p=fjOne(sq,'name',k);
    if (!p) return null;
    const a=cache && cache.a || {k,sq,p,cx:sh.cx || {}};
    const today=r7Count(I.tdy), was=r7Count(p.goals), hs=r7Count(sh.hs), away=r7Count(sh.as);
    if (hs==null || away==null || !today || was==null) return null;
    const total=was+today, apps=r7Count(p.apps), xg=r7Number(I.xg), shots=r7Count(I.sh);
    if (!fjCount(total)) return null;
    const raw=d.liveMatch && d.liveMatch.match;
    const m=raw && cn(raw.home)===cn(sh.home) && cn(raw.away)===cn(sh.away) &&
      (!sh.mid || !raw.date || fjDay(raw.date)===fjDay(String(sh.mid).split('|')[0])) ? raw : {};
    const team=r7Team(d,sh,a,total,m), tags=[];
    if (sh.mean) tags.push({t:sh.mean,b:false});
    tags.push({t:total===1?'시즌 첫 골':'시즌 '+total+'호골',b:true});
    if (today>1 && !sh.mean) tags.push({t:today===2?'멀티골':today===3?'해트트릭':'오늘 '+today+'골',b:true});
    const tiles=[{label:'이번 시즌 전체',value:String(total),unit:'호골',hl:true,
      sub:(apps==null?'':(apps+1)+'경기 · ')+'오늘 '+today+'골'}];
    if (xg!=null) tiles.push({label:'오늘 기대득점',value:xg.toFixed(2),unit:'xG',
      sub:[shots!=null && shots>=today?'슈팅 '+shots:'',r7Number(I.r)>0?'평점 '+(+I.r).toFixed(1):''].filter(Boolean).join(' · ')});
    if (team) tiles.push({label:'팀 득점 순위',value:(team.tied?'공동 ':'')+team.pos+'위',unit:'',
      sub:team.pos===1?(team.tied?'공동 선두':'팀 내 최다 득점'):'1위와 '+(team.first.v-total)+'골 차'});
    const col=String((sh.side==='h'?m.hcol:m.acol) || sh.col || d.color || '').replace(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/,(_,r,g,b)=>'#'+((1<<24)+(r<<16)+(g<<8)+ +b).toString(16).slice(1));
    const pick=H().pick || Y.fjPick, pk=pick && pick();
    const card={v:2,col:/^#[0-9a-f]{6}$/i.test(col)?col:'#1b5ce6',
      score:{home:sh.home,away:sh.away,hs,as:away,min:goalMinute(sh),side:sh.side,comp:a.cx.cm || m.comp || '경기'},
      who:{first:fn(I.who),last:ln(I.who).toUpperCase(),faceKey:fjName(I.faceName) || fjName(p.name) || k,pick:!!pk && cn(pk.name)===k},
      wm:total,tags,tiles,form:[today]};
    const ast=cn(fjName(I.ast) || '');
    let seasonA=null;
    if (ast && ast!==k) {
      const pa=fjOne(a.sq,'name',ast), now=r7Count(I.tdyA), before=pa && r7Count(pa.assists);
      if (before!=null && now>0 && fjCount(before+now)) seasonA=before+now;
      card.ast={name:ast,today:now>0?'오늘 '+now+'도움':'',line:seasonA==null?[]:[{t:'시즌 '+seasonA+'도움'}]};
    }
    if (fjRankOn()) {
      const g=r7Board(d,false,k,total), assists=r7Board(d,true,card.ast && ast,seasonA);
      if (g.length || assists.length) card.rank={n:4,g,a:assists};
    }
    const graph={};
    if (shots>=today && shots<=200) {
      graph.shots=shots; graph.goals=today;
      if (xg!=null && xg<=200) graph.xg=xg;
    }
    try { r7History(d,sh,a,m,team,total,today,card,graph); } catch (_) { /* retain the live figures */ }
    if (graph.games || graph.season) card.graphs=graph;   // fj-shots-alone-v1 (Fable eye): today's shots alone = a 680 px green strip with one dot → no graph row
    card.h=216+(card.ast?32:0)+(card.graphs?100:0);
    return card;
  }
  function goal(d,sh) {
    const card=goalModel(d,sh);
    if (!card) return null;
    try { const m=d.liveMatch&&d.liveMatch.match; if (m && card.score) { card.score.hl=m.homeLogo; card.score.al=m.awayLogo; card.score.me=d.club; } } catch (e) {}   // team-logo-v1 (jacob 12-15 '팀 이름옆에 로고')
    return {html:r7Html(card,sh),w:700,h:card.h,gx:!!card.graphs,hot:[491,2,208,32]};
  }

  // R7 full scorer. Only the existing goal renderer and the face slot need DOM access.
  function r7Html(card, sh) {
    if (!document.getElementById('fj7-css')) {
      const style = document.createElement('style');
      style.id='fj7-css';
      style.textContent=`
.f7.fjc,.f7 *{box-sizing:border-box;min-width:0}
.f7.fjc{--g:#f2b134;--b:1px solid #283347;--w:#b7c2d4;position:relative;overflow:hidden;width:700px;background:#0e121a;color:#8190a8;box-shadow:0 6px 18px #0009;border:var(--b);border-radius:6px;font:700 11.5px/1.3 Pretendard,"Pretendard Variable","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.015em;white-space:nowrap}
.f7 span,.f7tiles div,.f7row b,.f7name strong{overflow:hidden;text-overflow:ellipsis}
.f7 b,.f7 strong{font-weight:900}
.f7head,.f7head div,.f7ast,.f7name,.f7tags,.f7row,.f7title,.f7key{display:flex;align-items:center;gap:7px}
.f7head{height:36px;border-top:2px solid var(--g);border-bottom:var(--b);background:#0a0e15;padding-right:12px;font-weight:800}
.f7head>div:first-child{background:#192130;border-left:4px solid var(--tc);border-right:var(--b);padding:0 11px;height:100%;max-width:175px;color:var(--w);font-size:12px}
.f7head .f7score{margin:auto;gap:10px;font-size:14px}
.f7score .f7lg{display:inline-flex;width:22px;height:22px;flex:none}.f7score .f7lg img{width:22px;height:22px;object-fit:contain}.f7score .f7lg .none{display:none}
.f7score b{flex:none;background:#192130;border:var(--b);border-radius:4px;padding:1px 10px;font-size:16px;color:#fff}
.f7 .f7form{gap:4px;flex:none}
.f7form i{border-radius:50%;width:8px;height:8px;background:#273246;border:1px solid #3d4d69}
.f7form .hit{background:#3fd17a;border-color:#6ee7a0}
.f7form i:last-child{background:var(--g);border-color:#ffe082;width:10px;height:10px}
.f7body{display:flex;height:178px}
.f7photo{position:relative;flex:0 0 138px;overflow:hidden;background:var(--tc);border-right:var(--b)}
.f7photo .f7face{width:100%;height:100%;object-fit:cover;object-position:50% 20%;font-size:48px;font-weight:900;color:white;text-shadow:0 1px 4px #000}
.f7photo b{position:absolute;bottom:6px;right:6px;width:26px;height:26px;display:grid;place-items:center;background:#0b101a;border:var(--b);border-radius:50%}
.f7photo b>*{height:20px;width:20px;object-fit:contain;text-align:center}
.f7main{flex:1;padding:10px 14px;display:flex;flex-direction:column;justify-content:space-between}
.f7name{margin-top:-2px;align-items:baseline;flex-wrap:wrap;font-size:13.5px;color:var(--w)}
.f7name strong{font-size:26px;line-height:30px;letter-spacing:-.02em;color:white}
.f7tags{margin-left:auto;flex-wrap:wrap;gap:4px 7px}
.f7 label{flex:none;max-width:100%;overflow:hidden;text-overflow:ellipsis;line-height:17px;background:var(--g);color:#171102;font-size:12px;font-weight:900;padding:1px 6px;border-radius:3px}
.f7 label.blue{background:#112144;color:#9fc4ff;box-shadow:inset 0 0 0 1px #2f6bff}
.f7tiles{display:flex;gap:7px}
.f7tiles div{flex:1;padding:5px 4px;background:#151b27;border:var(--b);border-radius:4px;height:71px;line-height:16px;letter-spacing:-.035em}
.f7tiles b{display:block;color:#f3f6fa;font-size:22px;line-height:26px}
.f7tiles small{font-size:12px;line-height:1;color:var(--w);margin-left:2px}
.f7tiles div:first-child{flex:1.08;background:#1f190b;border-color:#7a5915}
.f7tiles div:first-child b,.f7title b,.f7 .gold{color:var(--g)}
.f7tiles div:nth-child(2){flex:1.14}.f7tiles div:nth-child(3) b{font-size:18px;letter-spacing:-.05em}
.f7r{flex:0 0 236px;padding:8px 12px;border-left:var(--b);background:#101621}
.f7title{font-weight:800;justify-content:space-between;line-height:16px;gap:3px}
.f7title b{overflow:hidden;text-overflow:ellipsis}
.f7title>span{flex:none}
.f7a{margin-top:5px}
.f7row{height:19px;display:grid;grid-template-columns:24px 1fr 34px 22px;gap:5px;color:var(--w)}
.f7row b{text-align:right}
.f7row small{font-size:inherit;color:#8998b1}
.f7row.gold small{color:inherit}
.f7row i{height:5px;border-radius:2px;background:#263145;overflow:hidden}
.f7row u{display:block;height:100%;background:var(--tc)}
.f7a u{background:#5b9bff}
.f7row.gold u{background:var(--g)}
.f7ast,.f7charts{background:#0b0f17;border-top:var(--b)}
.f7ast{padding:0 12px;height:32px;font-size:12px}
.f7ast b{font-size:13px;color:white;overflow:hidden;text-overflow:ellipsis}
.f7ast label{font-size:11.5px;background:#112d23;color:#65e498;border:1px solid #1d8451}
.f7ast span{margin-left:auto;color:var(--w)}
.f7charts{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;height:100px}
.f7charts>div{padding:5px 10px}
.f7charts>div+div{border-left:var(--b)}
.f7charts svg{width:100%;height:52px;display:block;margin:2px 0}
.f7key{gap:8px;line-height:15px}.f7games .f7title{letter-spacing:-.05em}
.f7key b{margin-left:auto}
.f7 .fjc-bt{position:absolute;display:flex;justify-content:end;right:1px;top:2px;align-items:center;width:208px;height:32px;gap:5px;padding:0 6px;background:#0a0e15;opacity:0}
.f7 .fjc-bt:hover,.f7 .fjc-bt:focus-within{opacity:1}
.f7 .fjc-bt button{position:static;background:#273246;height:25px;cursor:pointer;color:#fff;border:none;border-radius:4px;font:inherit}
.f7 .fjc-bt button:hover{background:#3561bf}`;
      document.head.appendChild(style);
    }
    const {score:s,who:w,ast:a,rank:r,graphs:g}=card, home=s.side==='h', form=card.form||[];
    const abbr=x=>cn(x).slice(0,/^[가-힣]/.test(x)?2:3).toUpperCase();
    const span=x=>`<span>${esc(x)}</span>`;
    const title=(label,value)=>`<div class="f7title">${span(label)}<b>${esc(value)}</b></div>`;
    function race(rows, assist) {
      if (!rows || !rows.length) return '';
      const me=rows.find(t=>t.me||t.as), max=Math.max(...rows.map(t=>t.v),1);
      let note='';
      if (me && /^=?\d+$/.test(me.rk)) {
        const rank=String(me.rk).replace('=','공동 ')+'위', diff=rows[0].v-me.v;
        note=assist ? ln(me.n)+' '+rank : diff>0 ? '1위와 '+diff+'골 차' : rank;
      }
      return `<div class="${assist?'f7a':'f7g'}">${title(assist?'리그 도움 레이스':'리그 득점왕 레이스',note)}${rows.map(t=>`<div class="f7row${t.me?' gold':''}">${span(t.rk)}<span>${esc(ln(t.n))} <small>${esc(abbr(t.team))}</small></span><i><u style="width:${100*t.v/max}%"></u></i><b>${esc(t.v)}</b></div>`).join('')}</div>`;
    }
    const boards=r && race(r.g,false)+race(r.a,true);
    const logo=(id,nm)=>(H().mcLogo && (id!=null || (nm && nm===s.me))) ? '<i class="f7lg">'+H().mcLogo(id,nm)+'</i>' : '';
    const line=(text,on)=>`<span style="${on?'color:white;font-weight:900':''}">${esc(text)}</span>`;
    const head=`<div class="f7head"><div>${span(s.comp)}${s.min?'<label>'+esc(s.min)+'′</label>':''}</div>
      <div class="f7score">${line(s.home,home)}${logo(s.hl,s.home)}<b><span class="${home?'gold':''}">${esc(s.hs)}</span> <span style="color:#7e8ca3">–</span> <span class="${home?'':'gold'}">${esc(s.as)}</span></b>${logo(s.al,s.away)}${line(s.away,!home)}</div>
      <div class="f7form">${form.length?'최근 '+form.length+'G':''}${form.map(n=>`<i class="${n?'hit':''}"></i>`).join('')}</div></div>`;
    const pic=portrait(sh,'f7face')+(H().mcLogo?'<b>'+H().mcLogo(sh.logo,sh.team)+'</b>':'');
    const name=`<div class="f7name">${w.first?span(w.first):''}<strong>${w.pick?'★ ':''}${esc(w.last)}</strong><div class="f7tags">${(card.tags||[]).map(t=>`<label class="${t.b?'blue':''}">${esc(t.t)}</label>`).join('')}</div></div>`;
    const tiles=card.tiles.map(t=>`<div>${esc(t.label)}<b>${esc(t.value)}<small>${esc(t.unit)}</small></b>${esc(t.sub)}</div>`).join('');
    const assist=a?`<div class="f7ast">도움 <b>${esc(a.name)}</b>${a.today?'<label>'+esc(a.today)+'</label>':''}${span((a.line||[]).map(t=>t.t).join(''))}</div>`:'';
    const controls=`<div class="fjc-bt" data-fjhot="1"><button type="button" class="fjc-op" data-fjop="1" title="진하기 바꾸기">◐ <span>${esc(opLb())}</span></button><button type="button" class="fjc-op fjc-sz" data-fjsz="calm">⤡ 작게</button><button type="button" class="fjc-x" data-fjx="1" aria-label="닫기">✕</button></div>`;
    const club=/^#[\da-f]{6}$/i.test(card.col)?card.col:'#1b5ce6';
    return `<div class="f7 fjc" style="--tc:${club}">${head}<div class="f7body"><div class="f7photo">${pic}</div>
      <div class="f7main">${name}<div class="f7tiles">${tiles}</div></div>${boards?'<div class="f7r">'+boards+'</div>':''}</div>${assist}${g?charts():''}${controls}</div>`;

    function charts(){
      const {season:p,leader:l,games:b,shots:n,goals:y,xg}=g, items=[];
      const shots=Number.isInteger(n)&&n>0&&n<=200;
      const count=[p?.length,b?.length,shots].filter(Boolean).length;
      const W=count===1?677:count===2?328:154;
      const dot=(x,y,r,goal=true)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${goal?'#f2b134':'none'}" stroke="${goal?'white':'#9cc2ff'}" stroke-width="1.2"/>`;
      const chart=(key,name,value,width,svg,legend)=>items.push(`<div class="f7${key}">${title(name,value)}<svg role="img" aria-label="${esc(name+' '+value)}" viewBox="0 0 ${width} 52">${svg}</svg><div class="f7key">${legend}</div></div>`);
      if (p?.length) {
        const width=count===3?329:W, end=a=>a[a.length-1], high=Math.max(end(p),l?.length?end(l):0)+1;
        const Y=v=>49-44*v/high;
        const path=(a,style)=>`<polyline fill="none" ${style} points="0,49 ${a.map((v,i)=>(width-6)*(i+1)/a.length+','+Y(v)).join(' ')}"/>`;
        let svg=`<path stroke="#202834" d="M0 17H${width}M0 34H${width}"/>`, legend=`<span><b class="gold">━</b> ${esc(ln(sh.fjIn.who))}</span>`;
        if (l?.length) {
          svg+=path(l,'stroke="#5b9bff" stroke-width="1.4" stroke-dasharray="3 3"');
          legend+=`<span><b style="color:#5b9bff">━</b> ${esc(ln(g.leaderName))}</span>`;
        }
        chart('season','시즌 골 흐름',end(p)+'골',width,svg+path(p,'stroke="#f2b134" stroke-width="2.4"')+dot(width-6,Y(end(p)),4),legend+`<b>${p.length}경기</b>`);
      }
      if (b?.length) {
        const high=Math.max(.05,...b.map(v=>v.xg)), step=(W-6)/b.length;
        let sum=0,goals=0;
        const svg=b.map((v,i)=>{
          sum+=v.xg; goals+=v.g;
          const x=3+step*(i+.5), h=26*v.xg/high;
          return `<rect x="${x-11}" y="${37-h}" width="22" height="${h}" rx="2" fill="${i===b.length-1?'#2f6bff':'#2a3550'}"/>${v.g?dot(x,31-h,4):''}<text x="${x}" y="50" text-anchor="middle" lengthAdjust="spacingAndGlyphs" ${step<=30?'textLength="24"':''} fill="#8b99af">${esc(abbr(v.opp))}</text>`;
        }).join('');
        chart('games','경기별 xG · 골',sum.toFixed(2)+' xG → '+goals+'골',W,svg,'<span>▬ xG</span><span><b class="gold">●</b> 골</span>');
      }
      if (shots) {
        const rows=Math.ceil(n/12), cols=Math.ceil(n/rows), dx=Math.min(24,(W-18)/cols), dy=42/rows;
        let strip=`<rect x="1" y="1" width="${W-2}" height="50" rx="3" fill="#123222" stroke="#28523b"/>`;
        for(let i=0;i<n;i++) {
          const row=Math.floor(i/cols), len=Math.min(cols,n-row*cols);
          strip+=dot(W/2+(i%cols-(len-1)/2)*dx,5+(row+.5)*dy,Math.min(5,dy*.35,dx*.35),i<y);
        }
        chart('shots','오늘 슈팅',n+'슈팅'+(y==null?'':' · '+y+'골'),W,strip,
          (xg==null?'':span(xg.toFixed(2)+' xG'))+(y==null?'':`<b><span class="gold">●</span> 골　○ 기타</b>`));
      }
      return items.length?`<div class="f7charts" style="${count===3?'grid-template-columns:2fr 1fr 1fr':''}">${items.join('')}</div>`:'';
    }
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
  Y.fjGx = gxFrom;
  function shortClub(c) { c = cn(c); var w = c.split(' '); return w[0].length >= 2 ? w[0] : c; }

  /* fj-calm-v1 (jacob 12-13 13:48 KST 'Goal나오는거 디자인좀 고치자 정신없고 안이뻐', 시안 A 한 장 이어가기): beat 2 as ONE small box (500×128) in
     the 먹빛 look: photo · name · minute, then the one number that matters (리그 N호골 + where that puts him) and one assist line. The R7 card
     (charts, league boards, tiles) stays as '자세히' (yagobi.fjlook = full). Solid colours only (the goal window is colour-keyed); the time line is a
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
