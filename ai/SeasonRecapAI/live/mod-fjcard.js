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
  function leaders(d, re, add) {
    const b=boardsFor(d,'').find(x=>re.test(x.title||'') && !/평균|기대|90|당|xG|%/i.test(x.title));
    if (!Array.isArray(b?.rows)) return null;
    const rows=b.rows.filter(x=>x?.name).map(x=>({n:cn(x.name),team:cn(x.team),v:+(x.value??parseFloat(x.text))||0,mine:!!x.mine}));
    for (const k of Object.keys(add||{})) {
      const r=rows.find(x=>x.n===k);
      if (r) r.v+=add[k];
    }
    rows.sort((a,b)=>b.v-a.v);
    rows.forEach((r,i)=>{
      r.rk=i && rows[i-1].v===r.v?rows[i-1].rk:i+1;
      r.tie=r.rk<=i || rows[i+1]?.v===r.v;
    });
    return rows;
  }
  function art() { if (document.getElementById('fja-css')) return; var l = document.createElement('link'); l.id = 'fja-css'; l.rel = 'stylesheet'; l.href = '/v6-art-fj.css'; document.head.appendChild(l); }

  function numbers(d,sh,h) {
    const I=sh.fjIn,k=cn(I.who),sq=d.squad||[],p=fjOne(sq,'name',k)||{},cx=sh.cx||{};
    const lg=I.lg && !cupKey(d,sh,fjMatch(d,sh));
    const LG=lg?leaders(d,/^(골|득점|goals?)$/i,{[k]:I.tdy}):null, me=LG?.find(r=>r.n===k);
    const lgN=me?.v??(lg && (cx.cn||cx.n)||null), seaN=cx.n||((p.goals|0)+I.tdy);
    const a={k,sq,p,cx,LG,me,lgN,seaN,apps:(p.apps|0)+1};
    const helper=fjAssistName(I.ast);
    if (helper && helper!==k) {
      const ka=helper, LA=lg?leaders(d,/^(도움|어시스트|assists?)$/i,{[ka]:I.tdyA}):null;
      a.aa={ka,pa:fjOne(sq,'name',ka)||{},LA,ma:LA?.find(r=>r.n===ka)};
    }
    const pre=h?.loadJson?.('yagobi.fj.pre',null);
    if (pre && cn(pre.club)===cn(d.club)) {
      a.pre=pre;
      const car=a.car=pre.car?.[k];
      if (car) {
        a.carG=car[1]+(seaN>(p.goals|0)?I.tdy:0);
        a.carRk=1+Object.keys(pre.car).filter(n=>n!==k && pre.car[n][1]>=a.carG).length;
      }
    }
    return a;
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
  function fjKind(raw) {
    if (typeof raw !== 'string' || raw.length > 100) return null;
    var t = raw.toLowerCase().replace(/[\s_-]/g, '');
    if (/^(헤더|프리킥|중거리|왼발|오른발|리바운드)$/.test(t)) return t;
    var match = /^(?:goal(?:by|from)?|골|득점)(.+)$/.exec(t) || /^(.+?)(?:goal|scored|converted|성공|골|득점)$/.exec(t);
    var tag = match ? match[1] : t;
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
  function fjAssistName(raw) {
    const name=cn(fjName(raw)||'');
    return /^[?？—–-]+$/.test(name)?'':name;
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
    var pre = a.pre, cached = a.car;
    if (pre && cached && Array.isArray(cached) && (!pre.season || pre.season === d.season) &&
        (!pre.at || (fjDay(pre.at) && day && fjDay(pre.at) <= day)) &&
        fjCount(cached[0]) && fjCount(cached[1])) { apps = cached[0]; career = cached[1]; }
    try {
      var co = window.YG_COH && window.YG_COH();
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
      if (fjCount(career) && fjCount(apps+1) && fjCount(career+I.tdy)) {
        v.clubApps=apps+1;
        v.clubGoals=career+I.tdy;
      }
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
        if (g && g.season && data.season && g.season!==data.season) return;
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
    if (today && run && (run < tail.length || (complete && (apps === run || (apps == null && p.apps === run))))) {
      v.streak = run + 1;
      v.checkedStreak = whole && complete;
    }
    // Count a real zero only when all club goals reconcile. Missing scoreless appearances do not change that sum.
    if (opp && complete && fjCount(career) && fjCount(apps) && count && count <= apps &&
        total === career && (count === apps || (career > 0 && apps === p.apps && career === p.goals))) v.vsOpp = versus;
    return v;
  }

  function data(d, sh, cache) {
    if (sh?.ours===false) return null;
    sh=sm2Envelope(sh,sm2Frame(d,sh));
    var I = sh && sh.fjIn;
    if (!d || !I || !I.who || sh.var || !known(sh.t) || !sh.mid) return null;
    var a = numbers(d,sh,Y.fjH||Y), p = a.p, me = a.me;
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
    if (a.aa) {
      r.ast = a.aa.ka;
      var aa = a.aa, ma = aa.ma, line = {};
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
    if (cache) cache.extra=extra;
    r.form = extra.form || null; r.goalKind = extra.kind || null;
    r.vsOpp = extra.vsOpp == null ? null : extra.vsOpp; r.streak = extra.streak || null;
    r.nextMs = extra.nextMs || null; r.faceKey = extra.faceKey || null;
    return r;
  }

  function fjRankOn() { try { return localStorage.getItem('yagobi.fjrank') !== '0'; } catch (e) { return true; } }
  // A shirt number is useful only for a single unambiguous player. A real photo
  // continues to use the host's data-fjface slot even after a late correction.
  function shirtNo(d, sh, name) {
    if (!d || !name) return '';
    const match = fjMatch(d,sh), key = cn(name);
    const onField = fjOne(sh.side === 'a' ? match.aMen : match.hMen, 'name', key);
    const no = onField?.no || fjOne(d.squad, 'name', key, onField?.id)?.number;
    return /^[1-9]\d{0,2}$/.test(String(no)) ? String(no) : '';
  }
  function portrait(sh, cls, d) {
    if (sh.photo) return '<span data-fjface class="' + cls + '"></span>';
    var parts = cn(sh.fjIn.who).trim().split(/\s+/);
    var text = parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : '');
    const no = d ? shirtNo(d, sh, sh.fjIn.who) : sh.shirtNo;
    return '<span class="initials ' + cls + '"' + (/^[1-9]\d{0,2}$/.test(no) ? ' data-fj-shirt="' + no + '"' : '') + ' style="display:flex;align-items:center;justify-content:center">' + esc(text.toUpperCase()) + '</span>';
  }
  function opLb() { var v = 100; try { v = H().gop ? H().gop() : 100; } catch (e) { } return v >= 100 ? '진하게' : v >= 85 ? '보통' : '연하게'; }
  function goalMinute(o) { return o.min == null ? '' : String(o.min).replace(/['\u2032\s]+$/, ''); }
  function milestone(sea, car) {
    var a = null, b = null, ns = nextStep(sea, STEPS); if (ns && ns - sea <= 5) a = { t: '시즌 ' + ns + '골까지', left: ns - sea, p: Math.round(sea / ns * 100) };
    if (car != null && car > sea) { var nc = (Math.floor(car / 25) + 1) * 25; if (nc - car <= 10) b = { t: '구단 통산 ' + nc + '골까지', left: nc - car, p: Math.round(car / nc * 100) }; }
    return a && b ? (b.left < a.left ? b : a) : a || b;
  }

  function r7Number(x) {
    if (typeof x === 'string' && /^\d+(?:\.\d+)?$/.test(x.trim())) x=Number(x);
    return typeof x==='number' && Number.isFinite(x) && x>=0 ? x : null;
  }
  function r7Count(x) { const n=r7Number(x); return fjCount(n)?n:null; }
  function r7Club(s) {
    const id=cn(s).toUpperCase().replace(/[ .]/g,'').replace(/FC$/,'');
    if (/^[A-Z]{3}$/.test(id)) return id;
    if (/^(BIRMINGHAM(CITY)?|버밍[엄햄](시티)?)$/.test(id)) return 'BIR';
    if (/^(WESTBROM(WICH(ALBION)?)?|웨스트(브롬(위치)?|브로미치)(앨비언|알비온)?)$/.test(id)) return 'WBA';
    if (/^(QUEENSPARKRANGERS|퀸[즈스]파크레인저스)$/.test(id)) return 'QPR';
    return cn(s).length<=4 ? cn(s) : '';
  }
  function raceClub(code, name) {
    const valid=s=>/\p{L}/u.test(s||'') ? fjName(s) : '';
    const club=valid(code)||valid(name)||'';
    if (fjUnits(club)<=8) return club;
    const short=club.replace(/\s*(?:A?FC|시티|유나이티드|타운|United|City|Town)$/i,'').trim();
    const first=short.split(' ')[0];
    return short && fjUnits(short)<=8 ? short : first && fjUnits(first)<=8 ? first : short||club;
  }
  // bar-label-v1 (PC c26: 3rd bar had no name): 왓퍼드 → 왓퍼, Watford → WAT
  function r7Short(s) { const t=cn(s).replace(/\s*(FC|AFC|시티|유나이티드|United|City|Town)$/i,'').trim(); if (!t) return ''; return /[가-힣]/.test(t) ? t.replace(/\s+/g,'').slice(0,2) : t.replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase(); }
  function fjMatch(d,sh) {
    const raw=d.liveMatch && d.liveMatch.match;
    return raw && cn(raw.home)===cn(sh.home) && cn(raw.away)===cn(sh.away) &&
      (!sh.mid || !raw.date || fjDay(raw.date)===fjDay(String(sh.mid).split('|')[0])) ? raw : {};
  }
  const list=x=>Array.isArray(x)?x:[];
  function compKey(s) {
    return (fjName(s)||'').toLowerCase().replace(/\s+/g,'').replace(/^uefa/,'')
      .replace(/^(carabaocup|카라바오컵|eflcup)$/,'efl컵').replace(/^facup$/,'fa컵')
      .replace(/^(skybet|efl|english|잉글랜드|스카이벳)(?=league|championship|리그|챔피언십|premier)/,'')
      .replace(/^(championship|챔피언쉽)$/,'챔피언십').replace(/^leagueone$/,'리그원').replace(/^leaguetwo$/,'리그투').replace(/^(프리미어리그|premierleague)$/,'epl');
  }
  function cupKey(d,sh,m) {
    const k=compKey(m.comp||sh.comp||sh.cx?.cm), div=compKey(d.liveMatch?.division||d.division||d.stats?.leagueName||d.stats?.division);
    if (/컵|cup|trophy|트로피|챔피언스|유로파|컨퍼런스|play-?off|플레이오프|shield|실드|europa|championsleague|conferenceleague|friendly|친선/.test(k) ||
        /^(false|0)$/i.test(m.league)) return !k||k===div?'?':k;
    if (k && div && !/^(league|리그)$/.test(k)) return k===div?'':k;
    if (list(d.cupRuns).some(r=>k && compKey(r?.name)===k)) return k;
    return sh.fjIn.lg===false?k||'?':'';
  }
  // Unscoped stats.league belongs exclusively to the division.
  function boardsFor(d,key) {
    if (key==='?') return [];
    const s=d.stats||{}, out=[], scope=b=>b?.comp||b?.competition;
    const fresh=b=>!b?.season||!d.season||b.season===d.season;
    if (!fresh(s)) return out;
    function add(b,name) {
      if (Array.isArray(b?.rows) && fresh(b) && compKey(scope(b)||name)===key) out.push(b);
    }
    for (const b of list(s.league)) {
      if (key) add(b);
      else if (b && fresh(b) && (!scope(b)||compKey(scope(b))===compKey(d.liveMatch?.division||d.division||s.leagueName||s.division))) out.push(b);
    }
    if (key) for (let src of [s.boards,s.competitions,s.cups,s.comps,s.byCompetition,s.byComp,s.cup]) {
      if (!src || typeof src!=='object') continue;
      if (scope(src)||src.name) src=[src];
      for (const [id,c] of Object.entries(src)) {
        const name=scope(c)||c?.name;
        if (!fresh(c)||!Array.isArray(src) && compKey(id)!==key || name && compKey(name)!==key) continue;
        const parent=name||(!Array.isArray(src)&&id);
        if (c?.rows) add(c,parent);
        else for (const b of list(c?.boards||c)) add(b,parent);
      }
    }
    return out;
  }
  function cupFacts(d,sh,m,key,today,us) {
    const facts=[{label:'오늘 개인 득점',value:today+'골'}];
    if (us<today) return us?[{label:'오늘 팀 득점',value:us+'골'}]:[];
    facts.push({label:'오늘 팀 득점',value:us+'골'});
    // BuildCups holds played games only. Add the released score once.
    const runs=list(d.cupRuns).filter(r=>compKey(r?.name)===key), days=new Set();
    const date=fjDay(m.date)||fjDay(String(sh.mid).split('|')[0])||fjDay(d.gameDate);
    if (key==='?' || runs.length!==1 || !date || !d.season || runs[0].season && runs[0].season!==d.season) return facts;
    const y=/^(\d{4})([/-]?)/.exec(d.season), start=y?y[1]+(y[2]?'-07-01':'-01-01'):'';
    if (!start) return facts;
    let sum=us;
    for (const g of list(runs[0].games)) {
      const day=fjDay(g?.date), n=r7Count(g?.gf);
      if (day>=date || day && day<start) continue;
      if (!day || days.has(day) || n==null || n>200 || g.league===true || g.comp && compKey(g.comp)!==key || g.season && g.season!==d.season) return facts;
      days.add(day); sum+=n;
    }
    if (days.size) facts.unshift({label:'팀 누적 득점',value:(days.size+1)+'경기 '+sum+'골'});
    return facts;
  }
  // lrank-v1: one small read of the 데이터랩 league file per career/day (no FM read; the file is written outside matches).
  const LB={key:'',rk:null,busy:false,retry:0};
  function lbRanks(d) {
    const career=d.careerRaw||d.career, day=String(d.gameDate||'').slice(0,10);
    if (!career || !day || !d.division) return null;
    const key=[career,day,d.division,d.season].join('|');
    if (LB.key!==key && !LB.busy && Date.now()>=LB.retry) {
      LB.busy=true; LB.rk=null;
      // lrank-v1b (Fable c44): peek=1 only reads (never turns the 데이터랩 walk on); the file must be from an earlier
      // game day (= before this match, so today's goals are added on top) and at most 10 days old.
      fetch('/api/lab/league?peek=1&c='+encodeURIComponent(career),{cache:'no-store'}).then(r=>r.ok?r.json():null).then(b=>{
        LB.busy=false; LB.key=key;
        const age=b && b.date ? (Date.parse(day)-Date.parse(String(b.date).slice(0,10)))/864e5 : NaN;
        LB.rk=b && b.c===career && b.div===d.division && age>0 && age<=10 && !(b.season && d.season && b.season!==d.season) && b.rk ? b.rk : null;
        try { console.log('[fj-lrank] '+(LB.rk?'file '+b.date+' g='+Object.keys(LB.rk.g?.m||{}).length+' a='+Object.keys(LB.rk.a?.m||{}).length:'none'+(b&&b.date?' date='+b.date:''))); } catch (e) { }
      },()=>{ LB.busy=false; LB.retry=Date.now()+60000; });
    }
    return LB.key===key ? LB.rk : null;
  }
  function fjSmBoard(d) {
    var list = d.stats && d.stats.league;
    if (!Array.isArray(list)) return '';
    // No new ranking query. Notice late arrivals and corrections to this snapshot,
    // not changes to ratings or the match clock.
    return list.filter(function (b) {
      return b && /골|득점|도움|어시|goal|assist/i.test([b.key, b.type, b.title || b.titleLong].join(' '));
    }).map(function (b) {
      return [b.title, b.date, b.kept, b.season, b.division, b.comp, b.preMatch, b.live, b.lb,
        (Array.isArray(b.rows) ? b.rows : []).map(function (r) {
          return r && [r.name, r.text, r.value, r.rk, r.rank, r.tie, r.id, r.mine, r.club, r.team, r.clubCode, r.teamCode].join('/');
        }).join(';')].join(':');
    }).join('|');
  }
  let r7Why=[];   // race-why-v2 (PC kit9: boards=18, no race): why each board was passed over, for the '[fj-rank] none' line
  function r7Board(d, boards, assist, player, rank, stakes) {
    let source;
    const rows=[], club=cn(d.club), codes=new Map(), why=(t,b)=>{ if (r7Why.length<12) r7Why.push((assist?'a:':'g:')+t+':'+String(b?.key||b?.title||'?').slice(0,18)); };
    function code(r) {
      const s=r.clubCode || r.teamCode || r.abbr || r.code;
      return typeof s==='string' && /^[a-z]{3}$/i.test(s)?s.toUpperCase():'';
    }
    for (const r of [d.table,d.stats?.table].flat()) if (r && code(r)) codes.set(cn(r.club||r.team||r.name),code(r));
    const teamOf=t=>codes.get(t)||r7Club(t);
    const us=teamOf(club) || code((d.table||[]).find?.(r=>r?.mine===true)||{});
    for (const b of boards) {
      if (!Array.isArray(b?.rows)) continue;
      const div=compKey(d.liveMatch?.division || d.division || d.stats?.leagueName || d.stats?.division);
      if (!rank.cup && [b.division,b.leagueName].some(v=>v && div && compKey(v)!==div)) { why('div='+compKey(b.division||b.leagueName),b); continue; }
      // race-title-v1 (PC kit9 m6: why=g:none:n=18, every board passed over by the word filter): FM's long header can add words like
      //   'PK'/'페널티' to the plain goals board; like the 홈 leaders board, judge by the short header, the long one only when it is empty.
      const k=[b.key,b.type,b.title||b.titleLong].join(' ');
      // stat-keep-v1c (Fable S-1): a board kept from an older read (b.kept = its game day) is skipped once our league played after it,
      //   so a 2–3 match old table never sits next to today's count
      if (b.kept) { const kd=fjDay(b.kept), today=fjDay(d.liveMatch?.match?.date||d.gameDate); const after=(Array.isArray(d.recent)?d.recent:[]).some(g=>{ const gd=g&&fjDay(g.date); return gd && gd>kd && (!today || gd<today); }); if (after) { why('old '+b.kept,b); continue; } }
      if (/goal|득점|골|assist|도움/i.test(k) && /expected|기대|평균|당|90|%|xG|xA|conceded|own\s*goal|자책|[+&/]|공격포인트|penalt|페널티|승부차기|\bPK\b|headers?|헤더|프리킥|free\s*kick|실점|취소|팀|team/i.test(k)) why('word',{key:String(b.title||b.titleLong||'').slice(0,18)});
      if (/expected|기대|평균|당|90|%|xG|xA|conceded|own\s*goal|자책|[+&/]|공격포인트|penalt|페널티|승부차기|\bPK\b|headers?|헤더|프리킥|free\s*kick|실점|취소|팀|team/i.test(k)) continue;   // rank-team-v1: FM's '팀득점' board = players with their TEAM's goals
      const a=/assist|도움|어시스트/i.test(k), g=/goal|득점|골/i.test(rank.opponent?k.replace(/goalassist/ig,'assist'):k);
      if (a!==assist || (!a&&!g) || (a&&g)) continue;
      for (const r of b.rows) {
        const v=r && (r7Count(r.text) ?? r7Count(r.value));   // race-int-v1 (PC kit9 boards=18, no race): FM's StatValueFloat can carry a fraction (16.92 for '16'); the shown count wins
        // Do not renumber a table with missing rows or substitute a season total.
        if (!r || !fjName(r.name) || v==null) { why('row '+(r?(fjName(r.name)?'v='+String(r.value??r.text).slice(0,8):'noname'):'null'),b); rows.length=0; break; }
        const t=cn(r.club || r.team || ''), team=code(r)||teamOf(t);
        rows.push({n:cn(r.name),team,club:t,v,id:r.id,place:r.rk ?? r.rank,tie:r.tie,
          ours:r.mine===true || !!(club && t===club) || !!(us && us===team),free:!t&&!team});
      }
      if (rows.length) {
        source=b;
        const l=fjName(b.leagueName||b.division||d.stats.leagueName||d.stats.division||d.division);
        if (!rank.cup && !rank.league && l) {
          const k=l.replace(/^(sky bet|efl|english|잉글랜드|스카이벳)\s*/i,'');
          rank.league=/^(championship|챔피언[십쉽])$/i.test(k)?'챔피언십':
            /^(premier league|프리미어리그)$/i.test(k)?'EPL':/^league one$/i.test(k)?'리그 원':
            /^league two$/i.test(k)?'리그 투':l.length<=9?l:null;
        }
        break;
      }
    }
    rows.sort((x,y)=>y.v-x.v);
    if (!rows.length) { why('none',{key:'n='+boards.length}); if (!assist) why('titles '+boards.map(x=>String(x?.title||x?.titleLong||'-').slice(0,8)).join('/').slice(0,90),{key:''}); return []; }
    const norm=n=>cn(n).toLowerCase().replace(/\./g,' ').replace(/\s+/g,' ').trim();
    // LiveStats supplies unranked rows. If a scoped source has explicit ranks,
    // accept them only when they agree with this entire board (including ties).
    if (rows.some(r=>r.place!=null && (!/^=?[1-9]\d*$/.test(r.place) ||
        Number(String(r.place).replace('=',''))!==1+rows.findIndex(t=>t.v===r.v)))) { why('ranks',{key:'board'}); return []; }
    if (rank.opponent) {
      if (rows.length>30 || rows.some(r=>!/\p{L}/u.test(r.n))) return [];
      const team=teamOf(rank.opponent);
      return rows.map(r=>{
        const i=rows.findIndex(t=>t.v===r.v);
        const same=!r.ours && (r.club.toLowerCase()===rank.opponent.toLowerCase() || !!team && r.team===team);
        return {n:r.n,v:r.v,same,team:raceClub(r.team,r.club),rk:(rows[i+1]?.v===r.v?'=':'')+(i+1)};
      });
    }
    const who=norm(player), last=ln(who), id=fjOne(d.squad,'name',cn(player))?.id;
    let own=null, best=0;
    for (const r of rows) {
      if (!who || (!r.ours&&!r.free)) continue;
      const identified=id!=null && r.id!=null;
      if (identified && String(id)!==String(r.id)) continue;
      const n=norm(r.n), initial=fn(n).length===1 || fn(who).length===1;
      const score=n===who?3:ln(n)!==last?0:n===last || who===last?1:initial && who[0]===n[0]?2:0;
      if (!score) continue;
      const priority=identified?10:score+(r.ours?3:0);
      if (priority>best) { own=r; best=priority; }
      else if (priority===best) own=null;
    }
    if (stakes && !rank.cup && own && (own.ours || own.n===cn(player))) {
      const x=stakes.facts;
      const id=assist?'a':'g', base=stakes.record.league?.[id]?.[assist?x.ast:x.scorer];
      stakes.leaders[id]=sm2Leader(d,source,rows,own,assist,assist?x.a:x.g,assist?stakes.seasonA:stakes.season,base);
    }
    const top=rows.slice(0,assist?1:3);
    if (own && !top.includes(own)) top.push(own);
    const result=top.map(({n,team,club,v},i)=>{
      const j=rows.findIndex(r=>r.v===v);
      return {rk:(rows[j+1]?.v===v || String(top[i].place).startsWith('=')?'=':'')+(j+1),n,team:raceClub(team,club),v,[assist?'as':'me']:top[i]===own};
    });
    return result;
  }

  function r7Team(d,sh,a,total,m) {
    const mh=sh.side==='h', live=mh?m.hMen:m.aMen;
    const us=r7Count(mh?sh.hs:sh.as);
    const men=Array.isArray(live) && us!=null && r7Count(mh?m.hs:m.as)===us &&
      live.reduce((v,p)=>v+(p && r7Count(p.goals) || 0),0)<=us ? live : [];
    // A missing teammate's goal count is not a measured zero. Only rank a
    // complete pre-match squad when all our released goals have been attributed.
    const rows=[];
    let accounted=total-r7Count(a.p.goals);
    for (const q of a.sq) {
      if (!q || !q.name || q.loanedOut) continue;
      const n=cn(q.name), g=r7Count(q.goals);
      if (g==null) return null;
      const p=fjOne(men,'name',n,q.id), extra=p && r7Count(p.goals);
      if (n!==a.k && extra!=null) accounted+=extra;
      rows.push({n,id:q.id,was:g,apps:r7Count(q.apps),v:n===a.k?total:g+(extra ?? 0),extra});
    }
    if (!rows.some(r=>r.n===a.k) || accounted!==us) return null;
    const pos=1+rows.filter(r=>r.v>total).length, tied=rows.filter(r=>r.v===total).length>1;
    const first=rows.reduce((x,y)=>y.v>x.v || (x.n===a.k && y.v===x.v)?y:x);
    // top4-v1 (jacob 12-18 picked C): team scoring TOP 4 by name, our scorer always in it (gold in the card).
    const top=rows.filter(r=>r.v>0).sort((x,y)=>y.v-x.v || (x.n===a.k?-1:y.n===a.k?1:0)).slice(0,4);
    if (!top.some(r=>r.n===a.k)) top[Math.min(3,top.length)]=rows.find(r=>r.n===a.k);
    return {pos,tied,first,top:top.filter(Boolean).map(r=>({n:r.n,v:r.v,me:r.n===a.k,pos:1+rows.filter(q=>q.v>r.v).length}))};
  }

  function r7Rating(raw) {
    const v=r7Number(raw);
    return v>0 && v<=10 ? v : null;
  }
  function r7History(d,sh,a,m,team,total,today,card,graph,liveRating,liveXg) {
    const I=sh.fjIn, h=H(), perf=h.perfAll || Y.perfAll, store=h.mcStore || Y.mcStore;
    const date=fjDay(m.date) || fjDay(String(sh.mid || '').split('|')[0]) || fjDay(d.gameDate);
    const opp=cn(I.opp || (sh.side==='h'?sh.away:sh.home));
    if (!date || !today) return;
    // GameOf emits untagged competitive fixtures. Use the same season boundary as app.js.
    const year=/^(\d{4})(?:$|[/-])/.exec(d.season);
    const start=year?year[1]+(year[0].length>4?'-07-01':'-01-01'):'';
    const outside=(r,day)=>day>=date || (r.season && d.season?r.season!==d.season:day<start) || /친선|friendl/i.test(r.comp||'');
    let games=[], archive=[];
    try { if (perf) games=(perf(d)||{}).games; } catch (_) {}
    try { if (store) archive=(store(d)||{}).list; } catch (_) {}
    const fixtures=new Map(), club=cn(d.club), incomplete=new Set();
    // Only a first club goal on today's single shot gives us its exact shot number.
    let attempts=total===1 && graph.shots===1 ? 1 : null;
    for (const r of Array.isArray(archive)?archive:[]) {
      const day=r && fjDay(r.date);
      if (!day || outside(r,day) || r.replay || r.multi) continue;
      const home=r.mineHome!=null?!!r.mineHome:cn(r.home)===club;
      if (cn(home?r.home:r.away)!==club) continue;
      const key=day+'|'+cn(home?r.away:r.home);
      if (r.fromLive) incomplete.add(key);
      fixtures.set(key,fixtures.has(key)?null:(home?r.hMen:r.aMen));
    }
    // Match the missing baseline against the fixture and its report.
    games=Array.isArray(games)?games.slice():[];
    const logged=new Set(games.map(g=>g && fjDay(g.date)));
    for (const g of Array.isArray(d.recent)?d.recent:[]) {
      const day=g && fjDay(g.date);
      if (!day || outside(g,day) || logged.has(day) || !g.opp || !d.season) continue;
      const key=day+'|'+cn(g.opp), men=fixtures.get(key);
      if (!Array.isArray(men) || !men.length || g.replay || g.multi || incomplete.has(key)) games.push({date:day});
      else games.push({date:day,opp:g.opp,gf:g.gf,ps:men.filter(p=>p && p.name).map(p=>({n:p.name,id:p.id,g:p.goals,xg:p.xg}))});
    }
    const lead=team && team.first && team.first.n!==a.k ? team.first : null;
    const history=[], days=new Set();
    let complete=true, leadOK=!!lead, played=0, leadPlayed=0, sum=0, leadSum=0;
    const row=(ps,n,id)=>ps.filter(x=>x && (x.id!=null && id!=null?String(x.id)===String(id):cn(x.n)===n));
    for (const g of games) {
      const day=g && fjDay(g.date);
      if (day && outside(g,day)) continue;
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
      if (mine && otherName && (xg==null || attempts!=null)) {
        // perfTick stores goals, not individual xG. Join only the exact archived appearance.
        const x=fjOne(fixtures.get(day+'|'+otherName),'name',a.k,a.p.id);
        if (xg==null && x && !incomplete.has(day+'|'+otherName) && (x.goals==null || r7Count(x.goals)===n)) xg=r7Number(x.xg);
        if (attempts!=null) {
          const k=x && r7Count(x.shots);
          if (incomplete.has(day+'|'+otherName) || k==null || k>200 || r7Count(x.goals)!==n) attempts=null;
          else attempts+=k;
        }
      } else if (mine) attempts=null;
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
    // gap-skip-v1 (coordinator 12-16, jacob live: Swan 16 apps but '최근 1경기'): graphs use the last four MEASURED
    // appearances and step over games with no record (no archive, replay, multi) instead of stopping there.
    // The form chip keeps the strict unbroken run (a skipped game could hide a goal).
    const measured=[];
    // gap-skip-v1b (Fable c45 S-1): never reach back more than 90 game days for a 'recent' bar.
    const gd=Date.parse(String(d.gameDate||'').slice(0,10)), oldest=gd>0?new Date(gd-90*864e5).toISOString().slice(0,10):'';
    for (let i=history.length-1;i>=0 && measured.length<4;i--) { const item=history[i]; if (oldest && String(item.day)<oldest) break; if (!item.gap && item.played) measured.unshift(item); }
    // perfTick's ps.r is an estimate from season averages. Only count measured match ratings.
    // Look back four appearances, not four non-empty ratings. Do not borrow a sixth game.
    const ratings=[];
    // With no performance ledger yet, the match archive alone can still supply actual ratings.
    // Do not synthesize any goals, form or xG history from this fallback.
    if (!games.length && d.season && fixtures.size) {
      let seen=0;
      for (const key of [...fixtures.keys()].sort().reverse()) {
        if (seen===4 || (apps!=null && seen>=apps) || incomplete.has(key) || !fixtures.get(key)) break;
        const player=fjOne(fixtures.get(key),'name',a.k,a.p.id);
        if (!player) continue;
        seen++;
        const rt=r7Rating(player.rating);
        if (rt!=null) ratings.unshift(rt);
      }
    }
    for (const game of measured) {
      const key=game.day+'|'+game.opp;
      if (!game.opp || incomplete.has(key)) continue;
      const player=fjOne(fixtures.get(key),'name',a.k,a.p.id);
      if (!player || (player.goals!=null && r7Count(player.goals)!==game.g)) continue;
      const rt=r7Rating(player.rating);
      if (rt!=null) ratings.push(rt);
    }
    if (liveRating!=null) ratings.push(liveRating);
    if (ratings.length>=3) graph.ratings=ratings;
    recent.push({opp,g:today,xg:liveXg});
    card.form=recent.map(r=>r.g);
    // Keep a continuous suffix of measured xG, never an assumed zero.
    const bars=[{opp,xg:liveXg,g:today}];
    if (!fjName(opp) || today>200 || liveXg==null || liveXg>200) bars.length=0;
    for (let i=measured.length-1;i>=0 && bars.length && bars.length<5;i--) {
      const {opp,xg,g}=measured[i];
      if (!fjName(opp) || g>200 || xg==null || xg>200) continue;   // gap-skip-v1 kept (batch60-build 1202 had turned it into a break): an unmeasured game is skipped, never a zero
      bars.unshift({opp,xg,g});
    }
    if (bars.length>=3) graph.games=bars;
    if (total>65535 || apps==null || !history.length || history.length>=256 || (played===apps && sum!==total-today)) return;
    if (!complete || played!==apps) {
      // Perf starts at a baseline. Anchor only the observed tail at the known total.
      if (recent.length>=3) {
        let n=total-recent.reduce((v,r)=>v+r.g,0);
        graph.season=recent.map(r=>n+=r.g);
        graph.partial=true;
      }
      return;
    }
    function cumulative(field,finish) {
      let n=0;
      return history.map(r=>n+=r[field]).concat(finish);
    }
    graph.season=cumulative('g',total);
    if (leadOK && lead.v<=65535 && lead.extra!=null && leadPlayed===lead.apps && leadSum===lead.was) {
      graph.leader=cumulative('l',lead.v);
      graph.leaderName=lead.n;
    }
    const appearances=history.filter(r=>r.played);
    let run=1;
    for (let i=appearances.length-1;i>=0 && appearances[i].g;i--) run++;
    return {run,attempts,first:appearances[0]?.day};
  }

  function r7Polish(d,sh,a,m,c,g,x,apps,xg,verified) {
    const N=c.wm, I=sh.fjIn, club=fjName(d.club), min=c.score.min;
    const q=c.polish={title:'시즌 '+N+'호 골'};
    let kind=fjKind(I.goalType), foot;
    if (typeof H().gwIncGoal==='function' && r7Count(m.hs)===c.score.hs && r7Count(m.as)===c.score.as) {
      const home=sh.side==='h', e=H().gwIncGoal(m,home,home?c.score.hs:c.score.as);
      if (e && !e.og && cn(e.who)===a.k && (!min || !e.min || goalMinute(e)===min)) {
        kind=kind || fjKind(e.goalType);
        foot=fjKind(e.foot);
      }
    }
    if (kind==='리바운드') kind=null;
    if (foot==='왼발' || foot==='오른발') {
      if (!kind) kind=foot;
      else if (kind==='중거리') kind=foot+' '+kind;
    }
    let form=c.form;
    if (x.form && x.clubApps && apps!=null && x.form.length>apps && x.form.length>=form.length && x.form.length<x.clubApps) {
      const all=x.form.slice(-4).concat(form[form.length-1]);
      if (form.every((n,i)=>all[all.length-form.length+i]===n)) form=c.form=all;
    }
    const season=apps!=null && apps<5 && form.length<=apps;
    const n=season?apps+1:form.length, sum=season?N:form.reduce((v,y)=>v+y,0);
    const run=x.streak || verified?.run;
    const streak=run>=2 && run<=(x.clubGoals ?? N) && form.slice(-run).every(v=>v>0) ? run+'경기 연속' : '';
    if (N===1 || streak) c.tags.push({t:N===1?'시즌 첫 골':streak,b:true});
    let state=fjName(sh.mean);
    if (state==='동점골' && /^\d{1,3}(\+\d{1,2})?$/.test(min)) state=min+'′ 동점';
    q.detail=[kind,streak?streak+' 골':state].filter(Boolean).join(' · ');
    const count=x.clubApps, goals=x.clubGoals;
    if (club && count && count<3) {
      q.formLead=club;
      q.formGold=count+'경기째';
      q.formTail=goals===1?'첫 골':goals+'호 골';
    } else {
      q.formLead='최근 '+n+'경기';
      q.formGold=sum+'골';
    }
    // A short history can still have a real shot panel and today's stat chips.
    if (g.season && g.season.length<3) { delete g.season; delete g.leader; delete g.leaderName; }
    if (g.season || g.games || g.ratings || g.shots!=null || g.xg!=null || g.onTarget!=null || g.touches!=null ||
        g.passes>0 || g.keyPasses!=null || g.rate!=null) {
      c.graphs=g; return;
    }
    const f=q.fact={
      title:club && x.clubGoals===1 ? ln(a.k)+', '+club+' 첫 골' : q.title,
      label:x.clubGoals?'통산 골':'시즌 골', value:String(x.clubGoals || N)
    };
    if (apps!=null) f.sub=(apps+1)+'경기 출전';
    if (x.clubGoals===1 && verified?.attempts && x.clubApps===apps+1 && !a.p.loanedIn &&
        r7Count(m.hs)===c.score.hs && r7Count(m.as)===c.score.as) {
      const move=fjOne(d.market?.arrivals,'player',a.k), joined=fjDay(a.p.joined);
      const now=fjOne(sh.side==='h'?m.hMen:m.aMen,'name',a.k,a.p.id);
      if (joined && move && move.loan===false && fjDay(move.date)===joined && joined<=verified.first &&
          now && r7Count(now.shots)===1 && r7Count(now.goals)===1)
        f.sub='이적 후 '+x.clubApps+'경기 · 슈팅 '+verified.attempts+'번 만에';
    }
    if (xg!=null && xg<=200) f.xg=xg.toFixed(2);
    if (g.shots) f.shots=String(g.shots);
  }

  // SM2: only count a released, identified incident. Never roll counters forward:
  // a VAR replacement may have exactly the same score, name and minute.
  const sm2Frames=new WeakMap(), sm2Stamps=new Map();
  function sm2Name(d,raw) {
    const name=fjAssistName(raw);
    if (!/\p{L}/u.test(name) || /[?？…]|\.\.\.|^(unknown|null|none|undefined|N\/A|미상|득점자|도움|자책골|득점자 확인 중)$/i.test(name)) return '';
    const p=H().fjPlayer ? H().fjPlayer(d,name) : fjOne(d.squad,'name',name);
    if (p) return cn(p.name);
    if (H().fjPlayer || list(d.squad).some(q=>q && cn(q.name)===name)) return '';
    return name;
  }
  function sm2Time(raw) {
    const t=/^(\d{1,3})\s*(?:\+\s*(\d{1,2}))?(?:['′분:]|\s|$)/.exec(String(raw??'').trim());
    return t && +t[1]<=120 ? String(+t[1])+(+t[2]?'+'+(+t[2]):'') : '';
  }
  function sm2Goals(m,home) {
    const host=H(), out=[];
    function add(i,og) {
      const min=sm2Time(i.time), [base,extra]=min.split('+');
      const kind=host.mcIncRaw?.(i.type)==='pen' ? 'PK' : fjKind(i.goalType || i.shotType || i.type) || fjKind(i.foot);
      out.push({min,at:min ? +base*100+(+extra||0) : null,p:i.p,a:i.p2,og,kind});
    }
    for (const i of list(home?m.hInc:m.aInc)) {
      if (!i || /miss|saved|fail|disallow|ruled out|cancel|no\s*goal|offside|var|shoot|실축|노골|실패|막힘|취소|오프사이드|승부/i.test(i.type)) continue;
      const type=host.mcIncKind?.(i.type) ?? (/own|자책/i.test(i.type)?'og':/^(1|goal|골|득점|penalty|pen|pk)$/i.test(i.type)?'goal':'');
      if (type==='goal') add(i,!!(i.og||i._og));
      else if (type==='og' && !host.gwOgFor) add(i,true);
    }
    if (host.gwOgFor) for (const i of host.gwOgFor(m,home)) add(i,true);
    if (out.every(e=>e.at!=null)) out.sort((a,b)=>a.at-b.at);
    return out;
  }
  // Even without every historical scoring order a team's total goals in a
  // fixture bound its largest possible lead. Accept only a strict new high
  // above every such bound and the actual earlier leads in today's game.
  function sm2Lead(d,m,home,events,theirs) {
    const day=fjDay(m.date), lead=events.length-theirs, opp=cn(home?m.away:m.home);
    const friendly=/friendly|친선/i, played=r7Count(d.status?.played);
    if (lead<2 || played==null || !day || !opp || !d.season || !m.comp || friendly.test(m.comp) ||
        !Array.isArray(d.fixtures) || !d.fixtures.length) return 0;
    const games=new Map();
    let league=0, current=0;
    for (const f of d.fixtures) {
      if (!f || !fjDay(f.d)) return 0;
      const date=fjDay(f.d);
      if (date>day || friendly.test(f.c)) continue;
      if (!f.c || !f.o || f.season && f.season!==d.season) return 0;
      if (date===day) {
        if (cn(f.o)!==opp || !!f.h!==home || compKey(f.c)!==compKey(m.comp) || /^[WDL]$/.test(f.r)) return 0;
        ++current; continue;
      }
      if (games.has(date) || !/^[WDL]$/.test(f.r) || !fjCount(f.gf) || !fjCount(f.ga) ||
          f.gf>=lead || f.replay || f.multi) return 0;
      games.set(date,f);
      if (f.l) ++league;
    }
    if (current!==1 || !games.size || league!==played ||
        list(d.squad).some(p=>p?.apps>games.size)) return 0;
    for (const g of list(d.recent)) {
      if (friendly.test(g?.comp)) continue;
      const f=games.get(fjDay(g?.date));
      if (!f || cn(f.o)!==cn(g.opp) || f.gf!==g.gf || f.ga!==g.ga) return 0;
    }
    if (theirs) {
      const other=sm2Goals(m,!home);
      if (other.length!==theirs || other.some(e=>e.at==null) || events.some(e=>e.at==null) ||
          other.some(e=>e.at>=events[events.length-1].at)) return 0;
      // Same-minute opponents might have scored later. Use the larger bound.
      for (let i=0;i<events.length-1;i++)
        if (i+1-other.filter(e=>e.at<events[i].at).length>=lead) return 0;
    }
    return lead;
  }
  function sm2Facts(d,sh,m) {
    const I=sh.fjIn, home=sh.side==='h', hs=r7Count(sh.hs), away=r7Count(sh.as), scorer=sm2Name(d,I.who);
    const ours=home?hs:away, theirs=home?away:hs, period=String(m.period||'');
    if (!scorer || I.ambiguous || sh.smSkip || sh.var || sh.og || sh.old || sh.replay || sh.shootout || m.var || m.done ||
        (typeof m.mineHome==='boolean' && home!==m.mineHome) ||
        /^(1|true)$/i.test(m.replay) || !['h','a'].includes(sh.side) || !ours || theirs==null ||
        hs!==r7Count(m.hs) || away!==r7Count(m.as) || /pen|shoot|승부|^pk$|full\s*time/i.test(period) ||
        /\(\s*\d+\s*[-:]\s*\d+\s*\)|\d+\s*[-:]\s*\d+\s*(p|승부)/i.test(m.mscore) ||
        [m.hInc,m.aInc].some(rows=>list(rows).some(e=>e && /^(7|8)$|shoot.?out|승부차기/i.test(e.type)))) return null;
    const events=sm2Goals(m,home);
    if (events.length!==ours) {
      // A single roster delta verified by the host can bridge a delayed incident.
      // It cannot manufacture assist, goal-type, time or earlier lead evidence.
      const men=list(home?m.hMen:m.aMen), p=fjOne(men,'name',scorer);
      if (!sh.smDelta || events.length>ours || sh.review || !p || !r7Count(p.goals) ||
          r7Count(p.goals)!==r7Count(I.tdy) || men.some(q=>r7Count(q?.goals)==null) ||
          men.reduce((sum,q)=>sum+r7Count(q.goals),0)!==ours) return null;
      return {scorer,g:r7Count(p.goals),ast:'',a:null,ours,minute:'',times:'',score:hs+'–'+away,teamGoals:['']};
    }
    const last=events[events.length-1];
    if (last.og || sm2Name(d,last.p)!==scorer ||
        (last.min && sm2Time(sh.min) && last.min!==sm2Time(sh.min))) return null;
    const assister=sm2Name(d,last.a);
    // p2 is definitive, including a removed assist. No assist from a stale player total.
    const ast=assister!==scorer ? assister : '';
    for (const e of events) {
      e.p=e.og?'':sm2Name(d,e.p);
      e.a=e.og?'':sm2Name(d,e.a);
      if (e.a===e.p) e.a='';
    }
    const goals=events.filter(e=>e.p===scorer), g=goals.length;
    const passes=ast ? events.filter(e=>e.a===ast) : [], a=ast?passes.length:null;
    const minute=last.min || sm2Time(sh.min), prior=ours-1, ahead=prior===theirs, equal=ours===theirs;
    let reversal=false;
    if (ahead && theirs && events.every(e=>e.at!=null)) {
      const opponents=sm2Goals(m,!home);
      // Which side made the tie? A same-minute cross-team pair is ambiguous.
      reversal=opponents.length===theirs && opponents.every(e=>e.at!=null) &&
        events[events.length-2].at>opponents[opponents.length-1].at;
    }
    const second=/(second|2nd|후반|^2h$)/i.test(period) && !/extra|연장|break|interval/i.test(period);
    const late=second && /^(8[5-9]|90(?:\+\d+)?)$/.test(minute) && (ahead || equal);
    const score=hs+'–'+away, before=(home?hs-1:hs)+'–'+(home?away:away-1);
    const why=equal?'동점':!prior?'선제':reversal?'역전':'앞서가는 골';
    return {scorer,ast,g,a,ours,minute,score,before,late,reversal,why,lead:sm2Lead(d,m,home,events,theirs),
      teamGoals:events.filter(e=>!e.og && e.p!==scorer).map(e=>e.p),
      freeKick:(last.kind || fjKind(I.goalType))==='프리킥',
      times:goals.every(e=>e.min) && g<=6 ? goals.map(e=>e.min+'′').join(' ') : '',
      kind:g===3 && goals[0].kind && goals.every(e=>e.kind===goals[0].kind) ? goals[0].kind : '',
      scorerA:events.filter(e=>e.a===scorer).length, helperG:ast?events.filter(e=>e.p===ast).length:0,
      pair:passes.filter(e=>e.p===scorer).length};
  }
  function sm2Frame(d,sh) {
    if (!d || !sh?.fjIn) return null;
    const I=sh.fjIn, m=fjMatch(d,sh);
    const key=[sh.mid,sh.review,sh.side,sh.hs,sh.as,sh.min,sh.var,sh.old,sh.og,sh.replay,sh.shootout,!!sh.smSkip,!!sh.smDelta,
      I.who,I.ast,I.ambiguous,I.tdy,I.tdyA,I.lg,m.hs,m.as,m.replay,m.period,m.mscore,m.done,m.var,
      m.hInc?.length,m.aInc?.length,d.stats?.date,d.stats?.league?.length].join('|');
    const old=sm2Frames.get(sh);
    // Frozen web frames have a host revision. The wire producer can edit a list
    // in place, so an equal length alone does not prove the old assist stands.
    const rev=sh.smFrozen?'':JSON.stringify([m.hInc,m.aInc]);
    if (old && old.key===key && old.rev===rev && (sh.smFrozen || old.stats===d.stats && old.squad===d.squad)) return old;
    const f={key,rev,stats:sh.smFrozen?null:d.stats,squad:sh.smFrozen?null:d.squad,facts:sm2Facts(d,sh,m)};
    sm2Frames.set(sh,f);
    return f;
  }
  function sm2Envelope(sh,f) {
    const x=f?.facts;
    return !x ? sh : {...sh,fjIn:{...sh.fjIn,who:x.scorer,ast:x.ast,tdy:x.g,tdyA:x.a??0}};
  }
  // Reconcile the complete appearance ledger with the season line. A missing
  // appearance is not a goalless game; a missing assist is not a zero either.
  function sm2Runs(rows,p,day,opponent) {
    const empty={};
    if (!Array.isArray(rows) || !p || !rows.length || r7Count(p.apps)!==rows.length) return empty;
    let date='', goals=0, assists=0;
    for (const r of rows) {
      const when=fjDay(r?.date);
      if (!when || when<=date || when>=day || !fjCount(r.g)) return empty;
      date=when; goals+=r.g;
      if (!fjCount(r.a)) assists=NaN; else assists+=r.a;
    }
    if (goals!==r7Count(p.goals)) return empty;
    function run(list,test) {
      let i=list.length;
      while (i && test(list[i-1])) --i;
      return list.length-i+1; // include today's first qualifying event
    }
    const out={goals:run(rows,r=>r.g>0)};
    if (goals && out.goals===1) out.wait=run(rows,r=>!r.g);
    if (assists===r7Count(p.assists)) {
      out.assists=run(rows,r=>r.a>0);
      out.points=run(rows,r=>r.a+r.g>0);
    }
    if (opponent && rows.every(r=>fjName(r.opp))) out.opp=run(rows.filter(r=>cn(r.opp)===opponent),r=>r.g>0);
    return out;
  }
  function sm2Record(d,sh,x,pre,season) {
    const day=fjDay(d.liveMatch?.match?.date || d.gameDate);
    if (!day || !d.season || !d.club) return {};
    const ready=pre?.sm2 && fjDay(pre.at) && fjDay(pre.at)<=day &&
      (!pre.career || !d.career || pre.career===d.career) &&
      !list(d.recent).some(g=>fjDay(g?.date)>fjDay(pre.at) && fjDay(g?.date)<day) &&
      pre.season===d.season && cn(pre.club)===cn(d.club);
    const {rank,best,club,clubPast,league}=ready?pre.sm2:{}, {scorer,ast,g}=x;
    let rows=ready?pre.sm2.rows:null;
    if (!rows) try { rows=H().sm2Rows?.(d); } catch (_) { /* no appearance ledger */ }
    const player=fjOne(d.squad,'name',scorer), helper=ast && fjOne(d.squad,'name',ast);
    const opp=cn(sh.side==='h'?sh.away:sh.home);
    const out={best:best?.[scorer],league,
      player:sm2Runs(rows?.[scorer],player,day,opp),helper:sm2Runs(rows?.[ast],helper,day,opp)};
    const mine=rank?.[scorer];
    // lgAll exposes rows, while older pre.car producers only inspected .s.
    // Validate the player separately: a teammate's missing history can prevent
    // a ranking comparison without invalidating the scorer's own exact total.
    if (mine) {
      if (!Array.isArray(mine) || !fjCount(mine[0]) || !fjCount(mine[1]) || !fjCount(mine[2]) ||
          !fjCount(player?.apps) || mine[0]<player.apps || (!mine[0] && mine[1]) ||
          mine[2]!==season-g || mine[1]<mine[2] || !fjCount(mine[1]+g)) return out;
      out.clubGoals=mine[1]+g;
    }
    // All prior goals in this match have already happened when we compare ranks.
    if (x.teamGoals.some(n=>!n || !fjCount(rank?.[n]?.[2]))) return out;
    const board=Object.entries(rank||{}), today=new Map();
    for (const n of x.teamGoals) today.set(n,(today.get(n)||0)+1);
    let high=club, before=1, after=1;
    for (const [name,r] of board) {
      if (name===scorer) continue;
      if (!r || !fjCount(r[1]) || !fjCount(r[2]) || r[1]<r[2]) return out;
      const plus=today.get(name)||0;
      high=Math.max(high,r[2]+plus);
      if (mine && fjCount(mine[1])) {
        if (r[1]+plus>=mine[1]+g-1) ++before;
        if (r[1]+plus>=mine[1]+g) ++after;
      }
    }
    if (fjCount(clubPast) && clubPast>0 && fjCount(high) && high>=clubPast && season-g<=clubPast) out.club=high;
    if (after<before) out.rank=after;
    return out;
  }
  // Only a current, scoped leaderboard can supply the result. Keep its actual
  // runner-up before ast-rank-v1 trims the assist list. Never add scoring twice.
  function sm2Leader(d,b,rows,me,assist,today,season,base) {
    const day=fjDay(d.liveMatch?.match?.date || d.gameDate), date=fjDay(b?.date || d.stats?.date);
    if (!me || !today || !day || date!==day || b.kept || b.preMatch || b.lb || b.live===false ||
        !fjCount(season) || me.v<today || me.v>season || rows.length<2 ||
        (fjCount(base)?me.v!==base+today:b.live!==true)) return null;
    const before=1+rows.filter(r=>r!==me && r.v>=me.v).length;
    const after=1+rows.filter(r=>r.v>me.v).length;
    const jump=before-after;
    const other=rows.find(r=>r!==me);
    if (!other || !other.v || me.v<other.v || me.v-other.v>1) return jump>=3 ? {jump,after} : null;
    const tie=me.v===other.v;
    if (me.tie!=null && me.tie!==tie || !tie && String(me.place).startsWith('=')) return null;
    const unit=assist?'도움':'골', label=(assist?'도움':'득점')+(tie?' 공동 1위':' 단독 1위');
    return {tie,label,detail:'리그 '+me.v+unit+(tie?'':' | 2위와 1'+unit+' 차')+' · 최근 집계'};
  }
  function sm2Choose(d,sh,x,card,extra,verified,stakes) {
    const {leaders,seasonA,record}=stakes;
    const run=(extra?.checkedStreak && extra.streak) || record.player?.goals || verified?.run;
    const {scorer,ast,g,a,ours,minute,times,kind,score,before,late,reversal,why,pair,scorerA,helperG}=x;
    const picks=[], add=(label,detail='',assist=false,word=label,short=label)=>picks.push({word,label,detail,assist,short});
    const name=ln(scorer), helper=ln(ast), team=fjName(d.club)||'', season=card.wm;
    const car=record.clubGoals!=null && extra?.clubGoals!=null && record.clubGoals!==extra.clubGoals
      ? null : record.clubGoals ?? extra?.clubGoals;
    const time=times?' | '+times:'', clock=minute?minute+'′':'';
    if (g>=4) add(g===4?'포트트릭':'오늘 '+g+'골',g===4?'오늘 4골'+time:times);
    if (a>=4) add('오늘 '+a+'도움',helper?helper+' · 오늘 '+a+'도움':'',true);
    if (g===3) add((kind?kind+' ':'')+'해트트릭','오늘 3골'+time,false,'HAT-TRICK');
    if (a===3) add('도움 해트트릭',(helper?helper+' · ':'')+'오늘 3도움',true,'ASSIST HAT-TRICK');
    if (late || reversal) {
      const label=late?'극장골':'역전골', note=late?clock+' '+why:clock;
      add(label,(note?note+' | ':'')+before+' → '+score,false,label,label+' · '+(note?note+' ':'')+score);
    }
    const lead=(item,tie,assist)=>{ if (item?.tie===tie) add(item.label,item.detail,assist); };
    lead(leaders.g,false,false); lead(leaders.a,false,true);
    if (car>0 && car%25===0) add('구단 통산 '+car+'골',team);
    if (season===record.club || season===record.club+1) {
      const mark=season===record.club?'타이':'경신';
      add('구단 기록','시즌 '+season+'골 · 최다골 '+mark,false,'구단 기록','구단 최다골 '+mark);
    }
    if (fjCount(record.best) && record.best>0 && season===record.best+1) add('개인 최다골','시즌 '+season+'골 · 이전 '+record.best+'골');
    if (g===1 && run>=5 && run<=(car??season)) add(run+'경기 연속 골','오늘 첫 골');
    if (season>=10 && STEPS.includes(season))
      add('시즌 '+season+'호 골',season===10?'이번 시즌 두 자릿수 득점':card.tiles[0].sub?.match(/^\d+경기 출전$/)?.[0]||'');
    if (ast && [10,15,20].includes(seasonA)) add('시즌 '+seasonA+'호 도움','오늘 '+a+'도움',true);
    if (g===2) add('멀티골','오늘 2골'+time);
    lead(leaders.g,true,false); lead(leaders.a,true,true);
    if (car===1) add('구단 첫 골',team);
    // Only a short tag / side slot below this point, never a second centre show.
    const side=(label,detail='',assist=false)=>add(label,detail,assist,'');
    const p=record.player, h=record.helper;
    if (g===1) {
      if (run>=3 && run<5 && run<=(car??season)) side(run+'경기 연속 골','오늘 첫 골');
      if (p?.wait>=6) side(p.wait+'경기 만의 골');
      if (p?.opp>=3) side('이 팀 상대 '+p.opp+'경기 연속 골');
    }
    if (record.rank) side('구단 통산 '+record.rank+'위로 ▲');
    if (leaders.g?.jump) side('리그 득점 '+leaders.g.after+'위 ▲'+leaders.g.jump,'최근 집계');
    if (a===1 && h?.assists>=3) side(h.assists+'경기 연속 도움',helper,true);
    if (g===1 && !scorerA && p?.points>=3 && p.points>run) side(p.points+'경기 연속 공격 포인트',name);
    if (a===1 && !helperG && h?.points>=3 && h.points>h.assists) side(h.points+'경기 연속 공격 포인트',helper,true);
    if (x.freeKick) side('프리킥 골',clock);
    const pairText=pair===2 ? (fjUnits(name+helper)>28?'같은 콤비':name+' ← '+helper)+' 오늘 두 번째' : '';
    if (a===2) add('멀티 도움',pairText || helper+' · 오늘 2도움',true,'','멀티 도움'+(pairText?' · '+pairText:''));
    function points(n,b,person,assist) {
      if (!n || !b) return;
      const label='오늘 '+n+'골 '+b+'도움';
      add(label,person,assist,'',person+' · '+label);
    }
    points(g,scorerA,name,false); points(helperG,a,helper,true);
    if (pairText && a!==2) add('같은 콤비',pairText,true,'',pairText);
    if (x.lead) side('시즌 최다 '+x.lead+'골 차 리드',score);
    else if (ours>=5) add('우리 팀 '+ours+'골째',score,false,'');
    const [first,next]=picks;
    if (!first) return null;
    const player=first.assist?ast:scorer;
    return {word:first.word,label:first.label,detail:first.detail,side:first.word && next?next.short:'',
      assistTag:first.assist?first.label:next?.assist && first.word?next.label:'',assistLead:first.assist,
      who:ln(player).toUpperCase(),number:shirtNo(d,sh,player),minute,g,a};
  }
  function sm2Stamp(sh,moment) {
    const key=[sh.mid,sh.side,sh.hs,sh.as,sh.review].join('|'), value=JSON.stringify(moment);
    const old=sm2Stamps.get(key);
    if (old && old.value===value) return old.at;
    const at=Math.max(Date.now(),(old?.at||0)+1);
    if (sm2Stamps.size>=8) sm2Stamps.delete(sm2Stamps.keys().next().value);
    sm2Stamps.set(key,{at,value});
    return at;
  }
  function moment(d,sh) {
    if (sh?.ours===false) return null;
    const f=sm2Frame(d,sh);
    if (!f?.facts) return null;
    return f.moment===undefined ? goalModel(d,sh)?.moment || null : f.moment;
  }

  // A short incident name can expand only within this side. A tie at the
  // highest quality means no player-specific figures, even for an exact initial.
  function opponentPlayer(rows,name) {
    const norm=s=>cn(s).toLowerCase().replace(/\./g,' ').replace(/\s+/g,' ').trim();
    const who=norm(name), last=ln(who);
    let found, best=0;
    for (const r of rows) {
      if (!r || r.same===false) continue;
      const n=norm(r.name||r.n);
      if (!who || !n || ln(n)!==last) continue;
      const q=n===last || who===last ? 1 : fn(n).length===1 || fn(who).length===1 ?
        (who[0]===n[0]?2:0) : n===who?3:0;
      if (q && q>=best) { found=q===best?null:r; best=q; }
    }
    return found;
  }
  function opponent(d,c,home) {
    const m=d.liveMatch.match, n=home?c.hs:c.as;
    if (c.var || c.og || !n || +m.hs!==c.hs || +m.as!==c.as || /^(1|true)$/i.test(m.replay) || /^(1|true)$/i.test(m.var) ||
        /full.?time|^ft$|shoot|^pk$|penalties|승부차기|break|interval/i.test(m.period||'')) return null;
    const gi=H().gwIncGoal?.(m,home,n);
    if (gi?.og) { c.og=1; c.fjk=null; return null; }
    const men=list(home?m.hMen:m.aMen), raw=gi?.who||c.who;
    const p=opponentPlayer(men,raw), who=cn(p?.name||raw);
    if (!fjName(who) || !/\p{L}/u.test(who)) return null;
    const ast=gi?gi.ast:c.ast, min=gi?.min||c.min;
    const events=sm2Goals(m,home);
    const goals=events.filter(e=>!e.og && (cn(e.p)===who || p && opponentPlayer(men,e.p)===p)).length;
    const complete=events.length===n && events.every(e=>e.og || /\p{L}/u.test(fjAssistName(e.p)));
    const live=r7Count(p?.goals);
    const tdy=complete && goals ? goals : c.fjSource==='delta' && live>0 && live<=n ? live : null;
    // Rebind late corrections in place. Retain the original visibility clock.
    const stamp=[who,ast,min,tdy,p===null,p?.no,p?.id,p?.goals,p?.shots,p?.onTarget,p?.xg,p?.rating,
      m.comp,m.league,m.homeLogo,m.awayLogo,d.club,d.season,d.division,d.stats?.date,d.stats?.season,
      d.stats?.division,d.stats?.leagueName,d.status?.played,fjRankOn(),fjSmBoard(d)].join('|');
    if (stamp!==c.oppStamp) {
      c.oppStamp=stamp; c.fjk=null; c.smRevision=(c.smRevision||0)+1;
    }
    return {ours:false,mid:c.id,at:c.at,side:home?'h':'a',home:m.home,away:m.away,min,hs:c.hs,as:c.as,
      fjIn:{who,ast,tdy,ambiguous:p===null}};
  }
  function opponentModel(d,sh) {
    const I=sh.fjIn, m=fjMatch(d,sh), home=sh.side==='h', n=r7Count(home?sh.hs:sh.as);
    const who=fjAssistName(I?.who), today=r7Count(I?.tdy);
    if (!['h','a'].includes(sh.side) || sh.var || sh.og || !/\p{L}/u.test(who) || !n || today>n ||
        r7Count(m.hs)==null || r7Count(m.as)==null ||
        m.mineHome===home || !m.home || !m.away || m.done || m.live===false ||
        /^(1|true)$/i.test(m.replay) || /^(1|true)$/i.test(m.var) ||
        r7Count(m.hs)!==r7Count(sh.hs) || r7Count(m.as)!==r7Count(sh.as)) return null;
    const p=I.ambiguous?null:opponentPlayer(list(home?m.hMen:m.aMen),who);
    const name=cn(p?.name||who), helper=fjAssistName(I.ast);
    const ast=opponentPlayer([{name}],helper)?'':helper;
    const tiles=[], tile=(label,value)=>tiles.push({label,value});
    const rank={opponent:cn(home?m.home:m.away),g:[],a:[]};
    const div=compKey(d.liveMatch?.division||d.division||d.stats?.leagueName||d.stats?.division);
    const manager=cn(home?m.away:m.home), club=cn(d.club);
    const own=manager===club || manager===cn(d.clubLongName) || r7Club(club) && r7Club(club)===r7Club(manager);
    const played=r7Count(d.status?.played)??r7Count(list(d.table).find(t=>t?.mine)?.played);
    const date=fjDay(m.date||d.gameDate), season=/^(\d{4})(?:$|[/-])/.exec(d.season);
    const start=season?season[1]+(season[0].length>4?'-07-01':'-01-01'):'';
    const current=b=>!b?.date || !!(fjDay(b.date) && fjDay(b.date)>=start && fjDay(b.date)<=date);
    const statsDiv=compKey(d.stats?.leagueName||d.stats?.division);
    if (fjRankOn() && p!==null && own && played>2 && div && (!statsDiv || statsDiv===div) &&
        compKey(m.comp)===div && !cupKey(d,sh,m) && current(d.stats)) {
      const boards=boardsFor(d,'').filter(current);
      const g=r7Board(d,boards,false,name,rank), a=r7Board(d,boards,true,name,rank);
      // The league snapshot already owns its counts. The scorer's assist
      // total is independent from the helper highlighted in the assist race.
      const goal=opponentPlayer(g,name), assist=opponentPlayer(a,name);
      const season=[goal?.v>0?goal.v+'골':'',assist?.v>=0?assist.v+'도움':''].filter(Boolean);
      if (season.length) tile(goal?.v>0?'이번 시즌 리그':'이번 시즌 리그 도움',season.join(' · '));   // opp-ast-v1 (PC 12-20: '7도움' alone under '이번 시즌 리그' read as missing goals)
      if (goal?.v>0) tile('리그 득점',goal.rk.replace('=','공동 ')+'위');
      function race(rows,focus) {
        if (!focus?.v || !rows[1]?.v) return [];
        const top=rows.filter(r=>r.v>0).slice(0,5);
        if (!top.includes(focus)) top.push(focus);
        return top.map(r=>({...r,me:r===focus}));
      }
      rank.g=race(g,goal);
      rank.a=race(a,opponentPlayer(a,ast));
    }
    const minimum=today||1;
    if (p && (p.goals==null || r7Count(p.goals)>=minimum && r7Count(p.goals)<=n)) {
      const shots=r7Count(p.shots), on=r7Count(p.onTarget), xg=r7Number(p.xg), rating=r7Rating(p.rating);
      if (shots>=minimum && shots<=200) tile('오늘 슈팅',shots+'회');
      if (on>=minimum && on<=200 && (shots==null || on<=shots)) tile('유효 슈팅',on+'회');
      if (xg>=.005 && xg<=200) tile('오늘 xG',xg.toFixed(2));
      if (rating!=null) tile('오늘 평점',rating.toFixed(1));
    }
    const col=home?m.hcol:m.acol;
    return {opponent:true,who:{name,no:p?.no,id:p?.id},ast,tiles,rank,form:[today],
      col:/^#[\da-f]{6}$/i.test(col)?col:'#577aa5',
      score:{home:m.home,away:m.away,hs:+m.hs,as:+m.as,side:sh.side,min:goalMinute(sh),
        comp:fjName(m.comp)?H().gwCompNm?.(m.comp)||m.comp:'상대 득점',hl:m.homeLogo,al:m.awayLogo,me:d.club}};
  }
  function goalModel(d,sh,cache=null) {
    if (sh?.ours===false) return d && opponentModel(d,sh);
    const frame=sm2Frame(d,sh);
    // The centre and the ribbon consume the same frozen evidence. Reuse the
    // graphs too until the host supplies a fresh frame for a correction.
    if (sh?.smFrozen && frame?.card && !cache) return {...frame.card,score:{...frame.card.score}};
    sh=sm2Envelope(sh,frame);
    const I=sh && sh.fjIn;
    if (!d || !I || sh.var || !fjName(I.who) || I.ambiguous || !['h','a'].includes(sh.side)) return null;
    const k=cn(I.who), sq=d.squad || [], p=fjOne(sq,'name',k);
    if (!p) return null;
    const a=cache && cache.a || {k,sq,p,cx:sh.cx || {}};
    const today=r7Count(I.tdy), was=r7Count(p.goals), hs=r7Count(sh.hs), away=r7Count(sh.as);
    if (hs==null || away==null || !today || was==null) return null;
    const total=was+today, apps=r7Count(p.apps);
    if (!fjCount(total)) return null;
    const m=fjMatch(d,sh);
    // Only supplement the frozen envelope from the same released score, team and scorer.
    const live=m.replay!==true && m.replay!=='True' && r7Count(m.hs)===hs && r7Count(m.as)===away
      ? fjOne(sh.side==='h'?m.hMen:m.aMen,'name',k,p.id) : null;
    const rating=r7Rating(I.r) ?? r7Rating(live?.rating);
    const xg=r7Number(I.xg) ?? r7Number(live?.xg), shots=r7Count(I.sh) ?? r7Count(live?.shots);
    const onTarget=r7Count(live?.onTarget), touches=r7Count(live?.touches);
    const team=r7Team(d,sh,a,total,m), tags=[];
    if (fjName(sh.mean)) tags.push({t:sh.mean,b:false});
    const tiles=[{label:'이번 시즌 전체',value:String(total),unit:'호골',hl:true,
      sub:apps==null?'오늘 '+today+'골':(apps+1)+'경기 출전'}];
    if (xg!=null && xg<=200) tiles.push({label:'오늘 기대득점',value:xg.toFixed(2),unit:'xG',
      sub:shots<=200 && shots>=today?'슈팅 '+shots:rating!=null?'평점 '+rating.toFixed(1):''});
    if (team) tiles.push({label:'팀 득점 순위',value:(team.tied?'공동 ':'')+team.pos+'위',unit:'',
      sub:team.pos===1?(team.tied?'공동 선두':'팀 내 최다'):(team.first.v-total>9?'':'1위와 ')+(team.first.v-total)+'골 차',top:team.top});
    const col=String((sh.side==='h'?m.hcol:m.acol) || sh.col || d.color || '').replace(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/,(_,r,g,b)=>'#'+((1<<24)+(r<<16)+(g<<8)+ +b).toString(16).slice(1));
    const pick=H().pick || Y.fjPick, pk=pick && pick();
    const card={v:2,col:/^#[0-9a-f]{6}$/i.test(col)?col:'#1b5ce6',
      score:{home:sh.home,away:sh.away,hs,as:away,min:goalMinute(sh),side:sh.side,comp:fjName(m.comp)?H().gwCompNm?.(m.comp)||(compKey(a.cx.cm)===compKey(m.comp)?a.cx.cm:m.comp):fjName(sh.comp)||a.cx.cm||'경기'},
      who:{first:fn(I.who),last:ln(I.who).toUpperCase(),faceKey:fjName(I.faceName) || fjName(p.name) || k,pick:!!pk && cn(pk.name)===k},
      wm:total,tags,tiles,form:[today]};
    const ast=fjAssistName(I.ast);
    let seasonA=null;
    if (ast && ast!==k) {
      const pa=fjOne(a.sq,'name',ast), now=r7Count(I.tdyA), before=pa && r7Count(pa.assists);
      if (before!=null && now>0 && fjCount(before+now)) seasonA=before+now;
      card.ast={name:ast,today:now>0?'오늘 '+now+'도움':'',line:seasonA==null?[]:[{t:'시즌 '+seasonA+'도움'}]};
    }
    if (!a.pre && frame?.facts) try {
      const pre=H().loadJson?.('yagobi.fj.pre',null);
      if (pre && cn(pre.club)===cn(d.club)) { a.pre=pre; a.car=pre.car?.[k]; }
    } catch (_) { /* history unavailable */ }
    const stakes=frame?.facts && frame.moment===undefined ?
      {facts:frame.facts,leaders:{},season:total,seasonA,record:sm2Record(d,sh,frame.facts,a.pre,total)} : null;
    if (fjRankOn()) {
      const key=cupKey(d,sh,m), rank={n:4,cup:!!key};
      const comp=compKey(m.comp || sh.comp || a.cx.cm);
      const div=compKey(d.liveMatch?.division || d.division || d.stats?.leagueName || d.stats?.division);
      const league=!!comp && (comp===div || /^(리그|league)$/.test(comp) || I.lg===true || m.league===true);
      // LiveStats normally sends date rather than season. A cached table from
      // before the season boundary or beyond this fixture cannot establish rank.
      const date=fjDay(m.date)||fjDay(String(sh.mid||'').split('|')[0])||fjDay(d.gameDate);
      const season=/^(\d{4})(?:$|[/-])/.exec(d.season);
      const start=season?season[1]+(season[0].length>4?'-07-01':'-01-01'):'';
      const current=b=>!b?.date || !!(fjDay(b.date) && fjDay(b.date)>=start && (!date || fjDay(b.date)<=date));
      const boards=(key || league) && current(d.stats)?boardsFor(d,key).filter(current):[];
      if (key) rank.competition=card.score.comp;
      r7Why=[]; rank.g=r7Board(d,boards,false,k,rank,league?stakes:null);
      rank.a=key && !rank.g.length?[]:r7Board(d,boards,true,card.ast?ast:k,rank,league && card.ast?stakes:null);   // ast-rank-v1: no assister → the scorer's own assist rank
      if (key) rank.facts=cupFacts(d,sh,m,key,today,sh.side==='h'?hs:away);
      // lrank-v1 (jacob live 12-16: Swan, 4 goals, off FM's top-30 board → no rank tile): whole-league place from the
      // 데이터랩 league walk (league-base.json rk, our players only, as of the last league matchday = before this match).
      if (!key && league) try {
        const R=lbRanks(d);
        // The place stays the pre-match one; the count adds today's goals (scorer only) so the leader gap is right.
        const own=(list,flag,id,name,b,plus)=>{ const e=id!=null && b?.m?.[String(id)];
          if (!e || list.some(r=>r[flag]) || !(e[0]>0) || !(e[1]>0)) return;
          list.push({rk:(e[2]?'=':'')+e[0],n:name,team:'',v:e[1]+(plus>0&&plus<20?plus:0),[flag]:true,lb:1}); };
        if (R) {
          own(rank.g,'me',a.p?.id,k,R.g,today);
          const an=card.ast?ast:k, aid=card.ast?fjOne(a.sq,'name',ast)?.id:a.p?.id;
          if (!(key && !rank.g.length)) own(rank.a,'as',aid,an,R.a);
        }
      } catch (e) { }
      if (rank.facts?.length || rank.g.length || rank.a.length) { card.rank=rank;
        // race-ok-v1 (PC m10: no '[fj-rank]' line once the boards arrived = found, but nothing said so): one line per goal card
        try { const w=[date,k,today,'ok'].join('|'); if (window.__fjRkWhy!==w) { window.__fjRkWhy=w; fetch('/api/log',{method:'POST',cache:'no-store',body:'[fj-rank] ok · '+k+' g='+rank.g.length+' a='+rank.a.length+' facts='+(rank.facts?.length||0)+' boards='+boards.length+(rank.cup?' cup':'')}).catch(()=>{}); } } catch (e) { } }
      // race-why-v1 (PC kit3 6.0.34: no race panel, card log 'rank=none'): one line per goal card says why no rank/race went out
      else try { const w=[date,k,today].join('|'); if (window.__fjRkWhy!==w) { window.__fjRkWhy=w; fetch('/api/log',{method:'POST',cache:'no-store',body:'[fj-rank] none · league='+league+' cup='+!!key+' comp='+comp+' div='+div+' stats='+(d.stats?(d.stats.date||'nodate'):'none')+' cur='+current(d.stats)+' boards='+boards.length+' start='+start+' date='+date+' why='+r7Why.join(',')}).catch(()=>{}); } } catch (e) { }
    }
    const graph={};
    if (shots>=today && shots<=200) { graph.shots=shots; graph.goals=today; }
    if (xg!=null && xg<=200) graph.xg=xg;
    if (onTarget!=null && onTarget<=200 && (shots==null || onTarget<=shots)) graph.onTarget=onTarget;
    if (touches!=null && touches<=999) graph.touches=touches;
    // today-plus-v1 (jacob 12-15 22:32 '밑 부분 더 잘' + '한두개 정보 추가'): pass accuracy, key passes, today's rating
    const passes=r7Count(live?.passes), passesOk=r7Count(live?.passesOk), keyPasses=r7Count(live?.keyPasses);
    if (passes>0 && passes<=999 && passesOk!=null && passesOk<=passes) { graph.passes=passes; graph.passesOk=passesOk; }
    if (keyPasses!=null && keyPasses<=99) graph.keyPasses=keyPasses;
    if (rating!=null) graph.rate=rating;
    let verified;
    try { verified=r7History(d,sh,a,m,team,total,today,card,graph,rating,xg); } catch (_) { /* retain the live figures */ }
    let extra=cache && cache.extra;
    if (!extra) try {
      const pre=a.pre || H().loadJson?.('yagobi.fj.pre',null);
      if (pre && cn(pre.club)===cn(d.club)) { a.pre=pre; a.car=pre.car?.[k]; }
      extra=fjExtra(d,sh,a,{sea:{g:total}});
    } catch (_) { /* recent records can still establish the form and streak */ }
    r7Polish(d,sh,a,m,card,graph,extra || {},apps,xg,verified);
    if (stakes) frame.moment=sm2Choose(d,sh,frame.facts,card,extra,verified,stakes);
    card.moment=frame?.moment || null;
    if (frame?.facts) card.momentAt=sm2Stamp(sh,card.moment);
    // Wire size is validated by FjData.Valid. Only goal() returns the rendered A height.
    card.h=216+(card.ast?32:0)+(card.graphs?100:56);
    if (sh.smFrozen && frame?.facts && !cache) frame.card=card;
    return card;
  }
  function goal(d,sh) {
    if (sh?.var) return null;  // A revoked goal must not reuse a frozen frame.
    const card=goalModel(d,sh);
    if (!card) return null;
    if (card.opponent) return opponentCard(card,sh,d,false);
    const m=fjMatch(d,sh), score=card.score, rank=card.rank;
    score.hl=m.homeLogo; score.al=m.awayLogo; score.me=d.club;
    // The one-line GOAL tab may have shortened the competition before
    // this web-only render. Keep the original scope of the cup board.
    if (/…$/.test(score.comp) && fjName(m.comp)) {
      const full=cn(m.comp).replace(/^(?:UEFA|EFL|유럽축구연맹|잉글랜드)\s+/i,'');
      if (rank?.competition===score.comp) rank.competition=full;
      score.comp=full;
    }
    // Even when the rank switch is off the cup still has a distinct presentation.
    const cup=!!(rank?.cup || cupKey(d,sh,m));
    const rows=cup?[]:list(rank?.g), mine=rows.filter(t=>t.me);
    const race=mine.length===1 && mine[0].v>=3 && /^=?[1-9]\d*$/.test(mine[0].rk) &&
      /^=?1$/.test(rows[0].rk) && rows[0].v>=mine[0].v;
    const state=cup?'cup':race?'race':'early';
    const rise=card.moment?36:0;
    return {html:r7Html(card,sh,state,d),w:700,h:(race?208:184)+rise,gx:!!card.graphs,hot:[491,2+rise,208,32],moment:card.moment};
  }

  // The host caches the HTML and can remount it on window changes. Only decorate
  // the first synchronous mount. Removing the card on VAR also removes all motion.
  let lastIntro='', introId=0;
  function r7Intro(sh) {
    if (sh.at==null || !document.querySelector || !window.queueMicrotask || /VAR/i.test(sh.mean||'')) return '';
    const key=[sh.mid,sh.at,sh.side,sh.hs,sh.as].join('|');
    if (key===lastIntro) return '';
    const id=++introId;
    window.queueMicrotask(()=>{
      const node=document.querySelector(`.f7[data-f7-intro="${id}"]`);
      if (node && key!==lastIntro) {
        lastIntro=key;
        node.classList.add('f7play');
      }
    });
    return ` data-f7-intro="${id}"`;
  }

  const fieldSet = 'html[data-yg-set="g"] body:not(.ysw-ovset,[class*="ysk-ovset-"],[class*="ysk-ovfjc-"],[data-ys-fjc])';
  const fieldShirt = fieldSet + ' :is(.f7photo,.fjq-ph) [data-fj-shirt]';
  const shirtCss = `
${fieldShirt} {font-size:0!important;background:var(--yg-head)}
${fieldShirt}::after {
  content:attr(data-fj-shirt);display:grid;place-items:center;position:absolute;inset:9% 8%;
  background:var(--yg-hot);color:var(--yg-hotink);font:900 23px/1 var(--yg-num),sans-serif;
  clip-path:polygon(0 18%,33% 1%,42% 10%,58% 10%,67% 1%,100% 18%,89% 44%,78% 39%,78% 100%,22% 100%,22% 39%,11% 44%)
}`;

  function r7Style() {
    if (document.getElementById('fj7-css')) return;
    const style=document.createElement('style');
    style.id='fj7-css';
    style.textContent=`
.f7.fjc,.f7 *{box-sizing:border-box;min-width:0}
.f7.fjc{--gold:#ffc557;--mist:#c2cbd7;--edge:1px solid #39424e;--pale:#9cb5d2;position:relative;display:block;overflow:hidden;width:700px;height:184px;padding:0;border:0;border-radius:6px;background:#161c25;color:#fcfbf8;font:610 13.5px/1.16 Pretendard,"Pretendard Variable","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.025em;white-space:nowrap}
.f7.fjc[data-state=race]{height:208px}
.f7 b,.f7 strong{font-weight:830}.f7 i,.f7 em{font-style:normal}.f7 .gold{color:var(--gold)}
.f7 .f7clip,.f7name strong,.f7ast b,.f7ast span,.f7row span,.f7title>span,.f7summary,.f7details,.f7tile b,.f7fact strong{overflow:hidden;text-overflow:ellipsis}
.f7head,.f7score,.f7comp,.f7body,.f7name,.f7tiles,.f7title,.f7axis,.f7stops,.f7key,.f7fact,.f7stats,.f7columns,.f7segments{display:flex;align-items:center}
.f7head{height:36px;background:#0c1118;border-bottom:1px solid #323b46;border-left:5px solid var(--tc);font-weight:690;padding-left:11px}
.f7comp{width:168px;gap:8px;color:#e0e5eb}
.f7comp .f7clip{font-size:13px;white-space:normal;overflow-wrap:anywhere;line-height:1.18}
.f7comp b{flex:none;font-size:16px;color:var(--gold);padding-left:10px;border-left:1px solid #47505c}
.f7score{width:302px;gap:8px;color:var(--mist)}
.f7score>span{flex:1}.f7score>span:first-child{text-align:right}.f7score .ours{color:white;font-weight:820}
.f7score .f7lg{flex:none;width:18px;height:18px}.f7score img{width:18px;height:18px;object-fit:contain}.f7lg .none{display:none}
.f7score b{flex:none;color:#fff;font-size:18px;letter-spacing:0}.f7score em{font-size:15px;color:#93a0b1;margin:0 5px}
.f7 .fjc-bt{position:absolute;display:flex;justify-content:flex-end;right:1px;top:2px;align-items:center;width:208px;height:32px;gap:5px;padding:0 6px;background:#0c1118}
.f7 .fjc-bt button{position:static;min-width:24px;height:24px;padding:0 6px;cursor:pointer;color:#e1e7f0;background:#262e39;border:none;border-radius:4px;font:inherit;font-size:13px}
.f7 .fjc-bt button:hover{background:#536171}
.f7 .fjc-bt:not(:hover):not(:focus-within) button:not([data-fjx]):not([data-fjsz]){opacity:0}
.f7body{height:70px}.f7[data-state=race] .f7body{height:84px}
.f7duo{height:100%;flex:1;display:grid;grid-template-columns:1fr 1fr;align-content:center}
.f7duo>div{display:grid;gap:2px;padding:0 11px}
.f7duo>div+div{border-left:var(--edge)}
.f7duo header,.f7duo aside,.f7duo aside span{display:flex;align-items:center;gap:8px}
.f7duo header{overflow:hidden;font:inherit;background:none;border:0;padding:0;color:inherit}
.f7duo header b{flex:none;color:var(--gold)}
.f7duo>div+div header b{color:#9dd5bc}
.f7duo header strong{font-size:18px}
.f7duo .f7clip{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.f7duo aside{grid-column:1/-1;margin:5px 11px 0;padding-top:4px;border-top:var(--edge);font-size:13px;color:var(--mist)}
.f7duo aside span{flex:1;justify-content:center}
.f7duo aside b{flex:none;color:var(--gold)}
.f7duo aside span+span{border-left:var(--edge)}
.f7photo{position:relative;flex:0 0 84px;height:100%;background:var(--tc);overflow:hidden}
.f7photo .f7face{display:block;width:100%;height:100%;padding:0 4px;object-fit:cover;object-position:50% 20%;font-size:32px;font-weight:900;color:#fff}
.f7 .f7main{flex:1;padding:0 13px;display:grid;gap:4px;align-content:center;height:100%}
.f7name{gap:7px;align-items:baseline;font-size:17px;font-weight:570;color:#e2e5e9;line-height:1.08}
.f7name>span{flex:none}.f7name strong{font-size:27px;line-height:1.06;letter-spacing:0;color:#fff;font-weight:910}
.f7name .f7tag{align-self:center;margin-left:3px;padding:3px 7px;background:var(--gold);color:#251903;border-radius:3px;font-size:13px;font-weight:820}
.f7name.f7slim strong{font-size:21px;letter-spacing:-.03em}.f7name.f7xs strong{font-size:17px;letter-spacing:-.04em}
.f7summary{font-size:17px;font-weight:710;letter-spacing:-.03em}.f7summary b{color:var(--gold)}
.f7details{color:var(--mist);font-size:13px}
.f7tiles,.f7rank{height:100%;background:#1d2531;border-left:var(--edge)}
.f7tiles{width:324px;padding:0 7px}.f7tile{display:grid;gap:4px;justify-items:center;flex:1;color:var(--mist);font-weight:580}
.f7tile+.f7tile{border-left:1px solid #404956}.f7tile b{max-width:100%;font-size:20px;color:#fff}
.f7tile:last-child{flex:1.25}
.f7rank{width:284px;padding:5px 10px}
.f7title,.f7axis,.f7key{justify-content:space-between;gap:6px}
.f7title{font-weight:760;height:17px}.f7title strong{flex:none;color:var(--gold);font-size:14.5px}
.f7rank .f7title{margin:0 4px 2px}.f7rank .f7title strong{font-size:13.5px}
.f7row{display:grid;grid-template-columns:minmax(58px,max-content) 1fr 55px minmax(32px,auto);gap:4px;align-items:center;height:18px;padding:0 5px;color:#eef1f6}
.f7row b,.f7row .f7club{text-align:right}
.f7row .f7club{font-size:12px;color:var(--mist)}
.f7row span:first-child{color:var(--mist)}.f7row.me{background:var(--wine);border-radius:3px;font-weight:790}
.f7row.me span:first-child,.f7row.me b{color:var(--gold)}
.f7ast{display:grid;gap:4px;align-content:center;height:100%;width:182px;padding:0 20px 0 15px;color:var(--mist);position:relative;background:#202937}
.f7ast b{font-size:21px;color:#fff}.f7ast i{display:grid;place-items:center;position:absolute;right:-13px;top:calc(50% - 13px);width:26px;height:26px;color:#231b0f;background:var(--gold);border-radius:50%;font-size:18px;z-index:1}
.f7[data-state=cup] .f7main{background:var(--wine)}.f7[data-state=cup] .f7tiles{width:140px}
.f7[data-state=cup] .f7photo{flex-basis:84px}
.f7.fjc .f7main.f7assistLine{grid-template-rows:28px 19px 18px;gap:1px;align-content:start;padding-top:3px}
.f7.fjc .f7main .f7name{height:25px}.f7.fjc .f7main .f7name strong{line-height:1.2}.f7.fjc .f7main .f7name:not(.f7slim):not(.f7xs) strong{font-size:21px}
.f7.fjc .f7main .f7ast{align-items:center;height:19px;white-space:nowrap}
.f7.fjc .f7main .f7ast :is(b,span){white-space:nowrap}
.f7.fjc .f7main .f7ast b.f7tight{font-size:12px;letter-spacing:-.035em}
.f7.fjc .f7main .f7summary{grid-row:3}
.f7[data-state=cup] .f7summary{font-size:15px}
.f7 .f7assistLine{gap:2px}.f7assistLine .f7summary{font-size:15px}
.f7assistLine .f7name strong{font-size:23px}.f7assistLine .f7name.f7slim strong{font-size:20px}.f7name.f7xs.f7xs strong{font-size:17px}
.f7assistLine .f7ast{display:flex;align-items:baseline;gap:7px;background:none;padding:0;width:100%;font-size:13px}
.f7assistLine .f7ast b{font-size:16px}
.f7ast.f7long b{font-size:13px;line-height:1.25}
.f7ast.f7long span{font-size:12px;flex:none}
.f7[data-state=cup] .f7ast :is(b,span){white-space:normal;overflow-wrap:anywhere}
.f7[data-state=cup] .f7ast.f7long b{font-size:14px;word-break:normal}
.f7[data-state=cup] .f7ast.f7long b.f7tight{font-size:12px;letter-spacing:-.03em}
.f7summary .f7event{font-size:13px;margin-left:9px}
.f7row .f7long{font-size:12px;letter-spacing:-.035em}
.f7charts{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:78px;border-top:var(--edge);background:#121821}
.f7charts.two{grid-template-columns:54fr 46fr}
.f7[data-state=race] .f7charts{height:88px}.f7charts.three{grid-template-columns:274fr 374fr 292fr}
.f7[data-state=cup] .f7charts.two{grid-template-columns:459fr 481fr}
.f7charts.four{grid-template-columns:repeat(var(--f7n,4),minmax(0,1fr))}.f7charts.four>div{padding:4px 9px 2px}
.f7charts.four .f7title{font-size:12.5px}.f7charts.four .f7title strong{font-size:13px}
.f7charts.four .f7stats{gap:2px;font-size:12px}
.f7charts.four .f7bar{grid-template-columns:60px 1fr 34px;gap:5px;font-size:12px}.f7charts.four .f7bar b{font-size:13px}
.f7charts.four .f7col i{width:14px}.f7charts.four .f7col{font-size:12px}.f7charts.four .f7col b{font-size:12px}
.f7charts.four .f7stats b{font-size:15px}.f7charts.four .f7axis{font-size:12px}.f7charts.four .f7stops b{font-size:12px}
.f7charts.four svg{height:34px}
.f7charts>div{overflow:hidden;padding:6px 12px 2px}.f7charts>div+div{border-left:var(--edge)}
.f7charts svg{display:block;width:100%;height:34px;margin:1px 0}
.f7[data-state=race] .f7charts svg{height:41px;margin:3px 0 1px}
.f7stops b{flex:1;text-align:center;font-weight:720;line-height:1.05}
.f7stops b:last-child,.f7key b,.f7axis b,.f7bar:last-child,.f7col:last-child{color:var(--gold)}
.f7axis,.f7key{color:var(--mist)}.f7axis{font-size:13px}
.f7bars{display:grid;gap:6px;margin-top:7px}
.f7bar{display:grid;grid-template-columns:80px 1fr 48px;align-items:center;gap:8px;color:var(--mist)}
.f7bar b{text-align:right;font-size:15px}.f7bar i{background:#35404f;height:8px;border-radius:2px}
.f7bar u,.f7col i,.f7segments i{background:var(--pale);display:block;border-radius:2px}
.f7bar u{height:100%;transform-origin:left center}
.f7shots .f7bars{gap:1px;margin-top:2px}.f7shots .f7bar{line-height:16px}
.f7col{display:grid;gap:2px;justify-items:center;flex:1;font-weight:790}
.f7col span{height:40px;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:2px;border-bottom:1px solid #48505d;width:100%}
.f7col b{font-weight:680}.f7col i{width:21px;transform-origin:center bottom}.f7col em{color:#a2adbf}
.f7columns{margin-top:3px;gap:2px}
.f7bar .f7now,.f7col .f7now,.f7segments .f7now{background:var(--gold)}
.f7segments{gap:4px;height:16px;margin:9px 0}.f7segments i{height:100%;flex:1;transform-origin:left center}
.f7key .f7prior{color:#fff}
.f7stats{gap:5px;margin-top:6px}.f7stats span{flex:1;display:grid;justify-items:center;gap:3px;color:var(--mist);overflow:hidden}
.f7stats span+span{border-left:var(--edge)}.f7stats b{font-size:17px;color:#fff}
.f7fact{gap:16px;justify-content:space-between;color:var(--mist)}
.f7fact strong{font-size:17px;color:#fff}.f7fact b{font-size:20px;margin-left:7px;color:var(--gold)}
@media(prefers-reduced-motion:no-preference){
  .f7play .f7bar .f7now,.f7play .f7segments .f7now{animation:f7x .2s ease-out both}
  .f7play .f7col .f7now{animation:f7y .2s ease-out both}
  .f7play .f7title strong,.f7play .f7summary b,.f7play .f7tile b.gold{animation:f7ink .28s ease-out both}
  .f7play [data-before]{display:inline-grid;text-align:right}
  .f7play [data-before] i,.f7play [data-before]::before{grid-area:1/1}
  .f7play [data-before]::before{content:attr(data-before);animation:f7old .095s step-end forwards}
  .f7play [data-before] i{animation:f7new .095s step-end forwards}
}
@keyframes f7x{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes f7y{from{transform:scaleY(0)}to{transform:scaleY(1)}}
@keyframes f7ink{from{color:#fcfaf3}to{color:var(--gold)}}
@keyframes f7old{from{opacity:1}to{opacity:0}}
@keyframes f7new{from{opacity:0}to{opacity:1}}
${shirtCss}
${fieldSet} .f7.fjc {
  --gold:var(--yg-key);--mist:var(--yg-sub);--edge:1px solid var(--yg-rule);--pale:var(--yg-away);
  background:var(--yg-paper);color:var(--yg-ink);outline:2px solid var(--yg-rim);outline-offset:-2px;
  border-radius:var(--yg-r);
  .f7head {background:var(--yg-head);border-color:var(--yg-key);border-bottom:var(--edge)}
  .f7head .f7comp {color:var(--yg-ink)}
  .f7score .ours,.f7score b {color:var(--yg-key)}
  .fjc-bt {background:var(--yg-head)}
  .fjc-bt:before {content:"";position:absolute;top:11px;left:10px;width:28px;height:10px;background:var(--yg-lamps);pointer-events:none}
  .fjc-bt:is(:hover,:focus-within):before {display:none}
  .fjc-bt button {background:var(--yg-inset);color:var(--yg-ink)}
  .fjc-bt button:hover {background:var(--yg-hot);color:var(--yg-hotink)}
  .f7photo,.f7tiles,.f7rank {background:var(--yg-inset)}
  .f7main,.f7charts {background:var(--yg-paper)}
  .f7tile+.f7tile,.f7comp b,.f7col span {border-color:var(--yg-rule)}
  .f7row.me,.f7ast:not(.f7assistLine *) {background:var(--yg-head)}
  .f7ast b {color:var(--yg-assist)}
  .f7name .f7tag {color:var(--yg-hotink)}
  .f7bar i {background:var(--yg-track)}
  .f7charts svg [fill="#ffc557"] {fill:var(--yg-key)}
  .f7charts svg [stroke="#ffc557"] {stroke:var(--yg-key)}
  .f7charts svg polyline {stroke:var(--yg-away)}
}
/* SM2: opaque, stationary and independent of the club colour. */
.f7.fjc.f7special{--gold:#f2b134;--mist:#c3c3c0;--edge:1px solid #2e2e2e;--pale:#c8c7bf;height:220px;border-radius:0;background:#161616;color:#f5f4f0}
.f7.fjc.f7special[data-state=race]{height:244px}
.f7.fjc.f7special .fjc-bt{top:38px}
.f7special .f7ribbon{display:flex;align-items:center;height:36px;gap:14px;padding-right:16px;white-space:nowrap;background:#282215;color:#f8f0df;font-size:16px;font-weight:715;border-top:1px solid #785e2b;border-bottom:1px solid #574524}
.f7special .f7ribbon strong{flex:none;background:#f2b134;color:#16130e;font-size:17px;letter-spacing:-.02em;font-weight:825;line-height:36px;min-width:125px;text-align:center;padding:0 24px 0 16px;clip-path:polygon(0 0,100% 0,calc(100% - 13px) 100%,0 100%)}
.f7special .f7ribbon span,.f7special .f7ribbon small{overflow:hidden;text-overflow:ellipsis}
.f7special .f7ribbon span+span{border-left:1px solid #695736;padding-left:14px}
.f7special .f7ribbon i{font-style:normal;letter-spacing:.02em;word-spacing:8px}
.f7special .f7ribbon em{color:#f2b134;font-style:normal;font-weight:810}
.f7special .f7ribbon small{margin-left:auto;max-width:56%;flex-shrink:0;color:#ffce76;font-size:15px;font-weight:745}
.f7.fjc.f7special :is(.f7head,.fjc-bt){background:#1d1d1d;border-bottom-color:#2e2e2e}
.f7.fjc.f7special .f7head{border-left-color:#b08434}
.f7.fjc.f7special :is(.f7main,.f7charts,.f7tiles,.f7rank,.f7photo){background:#161616}
.f7.fjc.f7special .f7row.me{background:#392e19;color:#ffce76}
.f7.fjc.f7special .f7ast .f7astMoment{color:#f2b134;font-size:13px;font-weight:750;flex:none}
.f7.fjc.f7special .f7ast b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.f7.fjc.f7special .f7ast span:first-child{flex:none}
.f7.fjc.f7special .f7charts svg [fill="#ffc557"]{fill:#f2b134}
.f7.fjc.f7special .f7charts svg [stroke="#ffc557"]{stroke:#f2b134}
.f7opp .oppBody{height:148px;display:flex;align-items:center;padding:0 10px;gap:12px}
.f7opp .oppPortrait{flex:none;display:grid;place-items:center;width:100px;height:116px;border-radius:6px;background:#0e141e;color:#fcfbf8;font-size:30px}
.oppPortrait img,.oppPortrait [data-fjface]{width:86px;height:94px;object-fit:contain}
.oppPortrait img[hidden],.oppPortrait img:not([hidden])~*{display:none}
.oppPortrait .oppLogo{height:84px}
.oppBio{flex:1;display:grid;gap:6px;font-size:15px}
.oppBio strong{font-size:21px;line-height:1.15;white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.oppBio span,.oppTile span,.oppLeague small{color:var(--mist);font-weight:600;font-size:13px}
.oppBio b{font-size:17px}
.oppGrid{display:grid;flex:none;width:350px;grid-template-columns:repeat(2,1fr);grid-auto-rows:44px;gap:4px}
.oppTile{display:grid;align-content:center;justify-items:center;gap:1px;border-radius:4px;background:#222e3e;color:#fcfbf8;--mist:#c2cbd7;--gold:#ffc557;font-size:17px}
.oppTile:last-child:nth-child(odd){grid-column:1/-1;justify-self:center;width:calc(50% - 2px)}
.oppGrid:has(:only-child){width:174px}.oppGrid .oppTile:only-child{width:100%}
.oppTables{display:flex;border-top:var(--edge)}
.oppLeague{flex:1;padding:0 10px 5px}.oppLeague+.oppLeague{border-left:var(--edge)}
.oppLeague>div{display:grid;grid-template-columns:66px 1fr 68px 32px;align-items:center;gap:5px;padding:0 6px;height:20px}
.oppLeague>div:first-child{height:26px;color:var(--mist)}
.oppLeague>div:first-child>span{grid-column:span 2}
.oppLeague .me{color:#ffc557;background:#283344;--mist:#c2cbd7;border-radius:3px}
.oppLeague b,.oppLeague small{text-align:right}
.f7opp.oppSmall .f7head{height:30px;padding-left:6px}
.f7opp.oppSmall .f7comp{width:54px}.f7opp.oppSmall .f7comp span{display:none}
.f7opp.oppSmall .f7comp b{padding:0;border:0;font-size:14px}
.f7opp.oppSmall .f7score{width:276px}.f7opp.oppSmall .fjc-bt{width:154px;top:0;height:29px;gap:3px}
.f7opp.oppSmall .fjc-bt button[data-fjsz]{flex:none}
.f7opp.oppSmall .oppBody{height:98px;gap:7px;padding:0 6px}
.oppSmall .oppPortrait{width:62px;height:78px;font-size:20px}.oppSmall .oppPortrait img{width:56px;height:68px}
.oppSmall .oppBio{gap:3px;font-size:12px}.oppSmall .oppBio strong{font-size:16px}.oppSmall .oppBio b{font-size:14px}
.oppSmall .oppGrid{width:242px;grid-auto-rows:30px;gap:2px}.oppSmall .oppTile{font-size:13px;gap:0}
.oppSmall .oppTile span,.oppSmall .oppBio span{font-size:11px}.oppSmall .oppGrid:has(:only-child){width:120px}
`;
    document.head.appendChild(style);
  }

  // Both card sizes use the same name rule. Never shorten a family name
  // just to make room for the first name or an assist count.
  function fjUnits(t) { return String(t).replace(/[^\x00-\x7f]/g,'xx').length; }
  function fjHelper(n) { return fjUnits(n)>13 && fn(n)?Array.from(fn(n))[0]+'. '+ln(n):n; }

  function sm2Ribbon(x) {
    if (!x) return '';
    const cells=x.detail.split(' | ').filter(Boolean).map(t=>{
      if (!/^(?:\d+(?:\+\d+)?′\s*)+$/.test(t)) return '<span>'+esc(t)+'</span>';
      const labels=t.split(' '), current=labels.pop();
      return '<span><i>'+esc(labels.join(' '))+' <em>'+esc(current)+'</em></i></span>';
    });
    return '<div class="f7ribbon"><strong>'+esc(x.label)+'</strong>'+cells.join('')+
      (x.side?'<small>'+esc(x.side)+'</small>':'')+'</div>';
  }

  // top10-04: the existing R7 model has already scoped and matched each
  // board. Never reuse the scorer's assist rank for an unconfirmed helper.
  function r7Pair(card,sh,d,race) {
    const {rank:r,ast:a,who:w}=card;
    if (!r || r.cup) return '';
    const scorer=cn(sh.fjIn.who) || cn(w.first+' '+w.last);
    const helper=fjAssistName(a?.name);
    const valid=t=>t?.v>0 && /^=?[1-9]\d*$/.test(t.rk);
    const one=(rows,flag)=>{
      const hits=list(rows).filter(t=>t?.[flag]);
      return hits.length===1 && valid(hits[0])?hits[0]:null;
    };
    const g=one(r.g,'me'), h=helper?one(r.a,'as'):null;
    if (!g && !h) return '';
    const rank=t=>String(t.rk).replace('=','공동 ')+'위';
    const tile=(who,isAssist,row)=>{
      const no=who && shirtNo(d,sh,who);
      const role=(isAssist?'도움':'득점')+(no?'  #'+no:'');
      const name=!who?'확인 중':fjUnits(who)>19?fjHelper(who):who;
      const fallback=!who?'확인되면 여기에 표시해요.':isAssist?
        (a.line?.find(x=>/^시즌 \d+도움$/.test(x.t))?.t || a.today || ''):card.wm>0?'시즌 '+card.wm+'골':'';
      const stat=row?(row.lb?'시즌 ':'리그 ')+row.v+(isAssist?'도움':'골')+' · '+rank(row):fallback;
      const tag=who && isAssist && card.moment?.assistTag;
      return '<div><header><b>'+role+'</b><strong class="f7clip" title="'+esc(who)+'">'+esc(name)+'</strong></header>'+
        '<span class="f7clip">'+esc(stat)+(tag?' <b class="f7astMoment">'+esc(tag)+'</b>':'')+'</span></div>';
    };
    // Keep the public scoring leaders alongside the selected pair. A whole-
    // season fallback is never compared with league-only totals.
    const leaders=race && g && !g.lb?list(r.g).filter(t=>valid(t)&&!t.lb).slice(0,3):[];
    const raceLine=leaders.length?'<aside>리그 득점'+leaders.map(t=>'<span><b>'+rank(t)+'</b><i class="f7clip">'+
      esc(ln(t.n))+'</i><b>'+esc(t.v)+'골</b></span>').join('')+'</aside>':'';
    return '<div class="f7duo">'+tile(scorer,false,g)+tile(helper,true,h)+raceLine+'</div>';
  }

  function opponentCard(card,sh,d,small) {
    const rows=Math.max(card.rank.g.length,card.rank.a.length);
    const w=small?500:700, h=small?128:184+(rows?32+20*rows:0);
    return {w,h,calm:small,html:r7Html(card,sh,'opponent',d,{w,h,small})};
  }
  function opponentHtml(card,sh,head,controls,tint,box) {
    const {w,h,small}=box, {score:s,who,tiles,ast,rank}=card;
    const initials=[fn(who.name)[0],ln(who.name)[0]].join('').toUpperCase();
    // A missing pack entry can be a successful 1px response. Let the next
    // sibling take over on either failure without borrowing our squad photo.
    const img=(id,kind,cls)=>/^[1-9]\d*$/.test(id)?
      `<img alt="" class="${cls}" src="/img/${kind}/${id}" onerror="this.hidden=true" onload="if(this.naturalWidth<8)this.hidden=true">`:'';
    const portrait=sh.photo?'<span data-fjface class="oppFace"></span>':
      img(who.id,'face','oppFace')+img(s.side==='h'?s.hl:s.al,'club','oppLogo')+'<b>'+esc(initials)+'</b>';
    const shirt=/^[1-9]\d{0,2}$/.test(who.no)?' · #'+who.no:'';
    const helper=ast?`<div class="f7clip" title="${esc(ast)}"><span>도움</span> ${esc(small?fjHelper(ast):ast)}</div>`:'';
    const leader=rank.g[0], focus=rank.g.find(r=>r.me), gap=leader?.v-focus?.v;
    const chase=!small && gap>0?`<span class="f7clip">${leader.rk==='=1'?'공동 ':''}1위 ${esc(ln(leader.n))} ${leader.v}골 · ${gap}골 차</span>`:'';
    const today=card.form[0]?`<b class="gold">오늘 ${card.form[0]}골</b>`:'';
    const identity=`<div class="oppPortrait">${portrait}</div><div class="oppBio"><span>상대 득점${shirt}</span>`+
      `<strong title="${esc(who.name)}">${esc(who.name)}</strong>${helper}${today}${chase}</div>`;
    const tile=({label,value})=>`<div class="oppTile"><span>${esc(label)}</span><b${/^이번 시즌 리그/.test(label)?' class="gold"':''}>${esc(value)}</b></div>`;
    const grid=tiles.length?'<div class="oppGrid">'+tiles.map(tile).join('')+'</div>':'';
    function table(rows,title,unit) {
      if (!rows.length) return '';
      const line=r=>`<div${r.me?' class="me"':''}><span>${r.rk.replace('=','공동 ')}위</span>`+
        `<span class="f7clip" title="${esc(r.n)}">${esc(fjHelper(r.n))}</span><small class="f7clip">${esc(r.team)}</small><b>${r.v}</b></div>`;
      return `<div class="oppLeague"><div><span>${title}</span><small>소속</small><b>${unit}</b></div>${rows.map(line).join('')}</div>`;
    }
    const tables=small?'':table(rank.g,'리그 득점왕 레이스','골')+table(rank.a,'리그 도움왕 레이스','도움');
    if (small) controls=controls.replace('data-fjsz="calm" title="작게" aria-label="작게">⤡','data-fjsz="full" title="크게" aria-label="크게">크게');
    return `<div class="f7 fjc f7opp${small?' oppSmall':''}" style="--tc:${tint};width:${w}px;height:${h}px">${head}`+
      `<div class="oppBody">${identity}${grid}</div>${tables?'<div class="oppTables">'+tables+'</div>':''}${controls}</div>`;
  }
  function r7Html(card,sh,state,d,box) {
    if (!sh.photo && !card.opponent) sh = {...sh, shirtNo:shirtNo(d,sh,sh.fjIn.who)};
    r7Style();
    const {score:s,who:w,ast:a,rank:r,graphs:g={},wm,form,tiles}=card;
    const home=s.side==='h', race=state==='race', cup=state==='cup', today=form[form.length-1];
    const team=tiles.find(t=>t.label==='팀 득점 순위')?.value;
    const apps=/^(\d+)경기 출전$/.exec(tiles.find(t=>t.label==='이번 시즌 전체')?.sub)?.[1];
    const unit=(v,u)=>v==null?'—':v+u, goalCount=unit(today,'골');
    const title=(name,val)=>`<div class="f7title"><span>${esc(name)}</span><strong>${esc(val)}</strong></div>`;
    const label=t=>`<span class="f7clip">${esc(t)}</span>`;
    const units=fjUnits;
    const club=card.col, channel=i=>parseInt(club.slice(i,i+2),16);
    const factor=channel(1)*.299+channel(3)*.587+channel(5)*.114>115 ? .31 : .78;
    const wine='rgb('+[1,3,5].map(i=>Math.round(channel(i)*factor)).join(',')+')';
    const tint=factor<.5?wine:club;
    const logo=(id,nm)=>H().mcLogo && (id!=null || nm===s.me)?`<i class="f7lg">${H().mcLogo(id,nm)}</i>`:'';
    const left=logo(s.hl,s.home), right=logo(s.al,s.away);
    const clubName=(name,ours)=>{
      const limit=17-(left?2:0)-(right?2:0);
      // club-side-web-v1 (jacob 12-17 web '맨체'): drop the club-type word first like the in-FM SideClub ('맨체스터 유나이티드' →
      //   '맨체스터'); a derby (both sides the same after that) or a still-long name falls back to the old code/short form.
      const side=t=>cn(t).replace(/\s*(FC|AFC|시티|유나이티드|타운|United|City|Town|앤\s*호브\s*앨비언|원더러스|로버스|애슬레틱|카운티)$/i,'').trim();
      const mine=side(name), other=side(name===s.home?s.away:s.home);
      const text=units(name)<=limit?name:mine && mine!==other && units(mine)<=limit?mine:r7Club(name)||r7Short(name)||name;
      return `<span class="f7clip${ours?' ours':''}" title="${esc(name)}">${esc(text||'—')}</span>`;
    };
    const head=`<div class="f7head"><div class="f7comp">${label(s.comp)}${s.min?`<b>${esc(s.min)}′</b>`:''}</div>`+
      `<div class="f7score">${clubName(s.home,home)}${left}<b><span class="${home?'gold':''}">${s.hs}</span><em>–</em><span class="${home?'':'gold'}">${s.as}</span></b>${right}${clubName(s.away,!home)}</div></div>`;
    const controls=`<div class="fjc-bt" data-fjhot="1"><button type="button" class="fjc-op" data-fjop="1" title="진하기 바꾸기">◐ <span>${esc(opLb())}</span></button><button type="button" class="fjc-op fjc-sz" data-fjsz="calm" title="작게" aria-label="작게">⤡</button><button type="button" class="fjc-x" data-fjx="1" aria-label="닫기">✕</button></div>`;
    if (card.opponent) return opponentHtml(card,sh,head,controls,tint,box);
    // Only the first goal has an independently known pre-goal season total.
    const count=today===1?`<span data-before="${wm-1}"><i>${wm}</i></span>`:String(wm);
    const summary=cup?`시즌 ${apps?apps+'경기 · ':''}<b>${count}호 골</b>`:
      race?`오늘 <b>${goalCount}</b> · 시즌 <b>${count}호 골</b>`:
      g.shots!=null?`오늘 슈팅 <b>${g.shots}회</b>로 <b>${goalCount}</b>`:`오늘 <b>${goalCount}</b>`;
    const available=cup?410:race?300:263;
    let first=w.first, tag=card.moment?'':card.tags[0]?.t||'';
    const fits=()=>units(first)*10+units(w.last)*18+(w.pick?30:0)+(tag?units(tag)*7+27:0)+16<=available;
    if (first && !fits()) first=Array.from(first)[0]+'.';
    if (!fits()) tag='';
    if (!fits()) first='';
    const xs=units(w.last)*14+(w.pick?30:0)+16>available;   /* top-cut-v1 (jacob 12-17 '정보창 잘리는것들 없게'): a very long surname (OBERSCHWARZENBERGER) steps down once more instead of '…' */
    const name=`<div class="f7name${!fits()?' f7slim':''}${xs?' f7xs':''}" title="${esc(w.faceKey)}">${first?label(first):''}<strong>${w.pick?'★ ':''}${esc(w.last)}</strong>${tag?`<span class="f7tag">${esc(tag)}</span>`:''}</div>`;
    const event=!card.moment&&!tag&&card.tags[0]?.t?'<b class="f7event">'+esc(card.tags[0].t)+'</b>':'';
    const helper=a&&fjHelper(a.name);
    const note=a?.line?.find(v=>/^시즌 \d+도움$/.test(v.t))?.t || a?.today || '';
    // ast-rank-v1 (jacob 12-16 '어시순위는 안나오나'): assister's league assist rank, or the scorer's own when unassisted
    const ar=r?.a?.find(t=>t.as), arRank=ar && /^=?[1-9]\d*$/.test(ar.rk)?String(ar.rk).replace('=','공동 ')+'위':'';
    const arLg=cup?'대회':'리그', arMine=arRank && !a?arLg+' 도움 '+arRank+' ('+ar.v+'도움)':'';
    // Reserve the second row even if the assist hasn't been released yet.
    const highlight=card.moment?.assistTag;
    const assistInfo=arRank?arLg+' '+arRank:note;
    const display=a&&units(helper)>19?ln(a.name):helper;
    const noteFits=assistInfo && units(display)*9+units(assistInfo)*7+54<=available;
    const assistNote=highlight?`<span class="f7astMoment">${esc(highlight)}</span>`:noteFits?label(assistInfo):'';
    const assist=a?`<div class="f7ast${units(display)>12?' f7long':''}"><span>도움</span><b class="${units(display)>18?'f7tight':''}" title="${esc(a.name)}">${esc(display)}</b>${assistNote}</div>`:'<div aria-hidden="true"></div>';
    const details=[arMine,g.onTarget!=null?'유효 슈팅 '+g.onTarget+'회':'',team?'팀 득점 '+team:''].filter(Boolean).slice(0,2);
    const more=!a&&details.length?`<div class="f7details">${esc(details.join('　·　'))}</div>`:assist;
    const paired=cup?'':r7Pair(card,sh,d,race);
    const body=`<div class="f7body"><div class="f7photo">${portrait(sh,'f7face')}</div>`+
      (paired||`<div class="f7main f7assistLine">${name}${more}<div class="f7summary">${summary}${event}</div></div>${race?ranking():totals()}`)+'</div>';
    return `<div class="f7 fjc${card.moment?' f7special':''}" data-state="${state}"${card.moment?'':r7Intro(sh)} style="--tc:${tint};--wine:${wine}">${sm2Ribbon(card.moment)}${head}${body}${charts()}${controls}</div>`;

    function totals() {
      const tile=(key,value,gold=false)=>`<div class="f7tile"><span>${key}</span><b${gold?' class="gold"':''}>${value}</b></div>`;
      return '<div class="f7tiles">'+(cup?tile('오늘 평점',g.rate?.toFixed(1)??'—',true):
        (apps?tile('시즌 출전',apps+'경기'):'')+tile('시즌 득점',count+'골',true)+tile('팀 득점 순위',esc(team||'—')))+'</div>';
    }

    function ranking() {
      const rows=r.g, me=rows.find(t=>t.me), gap=rows[0].v-me.v;
      const rank=t=>String(t.rk).replace('=','공동 ')+'위';
      const shown=rows.length>3?[rows[0],rows[1],me]:rows;
      const surname=t=>ln(t.n);
      const line=t=>`<div class="f7row${t.me?' me':''}"><span>${rank(t)}</span><span class="${units(surname(t))>15?'f7long':''}" title="${esc(t.n)}">${esc(surname(t))}</span><span class="f7club">${esc(raceClub(t.team))}</span><b>${t.v}골</b></div>`;
      // lrank-v1b: a whole-league place (lb) counts club goals this season (FM's ClubGoalsThisSeason, all competitions),
      // so it is labelled as such and never measured against the board leader's league goals.
      if (me.lb) return '<div class="f7rank">'+title('시즌 득점 · 리그 선수 중',rank(me))+shown.map(line).join('')+'</div>';
      return '<div class="f7rank">'+title('리그 득점',gap?'선두와 '+gap+'골 차':rank(me))+shown.map(line).join('')+'</div>';
    }

    function bar(key,v,total,text,hot=false) {
      const fill=v!=null && total>0?`<u class="${hot?'f7now':''}" style="width:${(100*v/total).toFixed(3)}%"></u>`:'';
      return `<div class="f7bar"><span>${esc(key)}</span><i>${fill}</i><b>${esc(text)}</b></div>`;
    }
    function shots() {
      const {shots:n,onTarget:k,goals:y,xg}=g;
      if (!(n>0)) return '';
      return '<div class="f7shots">'+title('오늘 슈팅',xg==null?'—':xg.toFixed(2)+' xG')+
        '<div class="f7bars">'+bar('슈팅',n,n,n+'회')+bar('유효 슈팅',k,n,unit(k,'회'))+bar('득점',y,n,unit(y,'골'),true)+'</div></div>';
    }
    function chance() {
      const games=g.games, n=games?.length;
      if (!(n>=3) || games[n-1].xg!==g.xg || games[n-1].g!==today) return '';
      const sum=games.reduce((t,v)=>t+v.xg,0);
      if (!race) {
        if (!(sum>0)) return '';
        const before=games.slice(0,-1).reduce((t,v)=>t+v.xg,0);
        return '<div class="f7pair">'+title('최근 '+n+'경기 xG','합계 '+sum.toFixed(2))+'<div class="f7bars">'+
          bar('직전 '+(n-1)+'경기',before,sum,before.toFixed(2))+bar('오늘',g.xg,sum,g.xg.toFixed(2),true)+'</div></div>';
      }
      const max=Math.max(...games.map(t=>t.xg)), goals=games.reduce((t,v)=>t+v.g,0);
      const col=(v,i)=>`<div class="f7col" title="${esc(i===n-1?'오늘':v.opp)}"><span><b>${v.xg.toFixed(2)}</b><i class="${i===n-1?'f7now':''}" style="height:${max?(21*v.xg/max).toFixed(2):0}px"></i></span>${v.g||i===n-1?v.g+'골':'<em>0골</em>'}</div>`;
      return '<div class="f7games">'+title('최근 '+n+'경기',sum.toFixed(2)+' xG · '+goals+'골')+'<div class="f7columns">'+games.map(col).join('')+'</div></div>';
    }
    function ratings() {
      const vals=g.ratings, n=vals?.length;
      if (!(n>=3)) return '';
      const avg=vals.reduce((t,v)=>t+v,0)/n, lo=Math.min(5.5,...vals), hi=Math.max(9,...vals);
      const step=(race?200:296)/n, x=i=>((i+.5)*step).toFixed(2), y=v=>(35-30*(v-lo)/(hi-lo)).toFixed(2);
      const dots=vals.map((v,i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="${i===n-1?4:3}" fill="${i===n-1?'#ffc557':'#e3edf6'}"/>`).join('');
      const path=vals.map((v,i)=>x(i)+','+y(v)).join(' ');
      return '<div class="f7ratings">'+title('최근 평점','평균 '+(Math.round(avg*10+1e-9)/10).toFixed(1))+
        `<svg aria-hidden="true" viewBox="0 0 ${step*n} 40" preserveAspectRatio="none"><path d="M${x(0)} 30H${x(n-1)}M${x(0)} 14H${x(n-1)}" stroke="#3f4a58"/><polyline points="${path}" fill="none" stroke="#b2c7e1" stroke-width="2.2" stroke-linejoin="round"/>${dots}</svg>`+
        '<div class="f7stops">'+vals.map(v=>`<b>${v.toFixed(1)}</b>`).join('')+'</div></div>';
    }
    function season() {
      const p=g.season, n=p?.length;
      if (!(n>=3) || p[n-1]!==wm) return '';
      const y=v=>(36-31*v/wm).toFixed(2), x=i=>(5+170*(g.partial?i/(n-1):(i+1)/n)).toFixed(2);
      const path='M5 '+(g.partial?y(p[0]):36)+p.map((v,i)=>'H'+x(i)+'V'+y(v)).join('');
      const axis=g.partial?`<span>${p[0]}골</span><b>오늘 ${wm}골</b>`:`<span>첫 경기</span><span>${Math.ceil(n/2)}경기</span><b>오늘</b>`;
      return '<div class="f7season">'+title(g.partial?'최근 누적 득점':'시즌 누적 득점',n+'경기')+
        `<svg role="img" aria-label="팀 경기별 누적 ${wm}골" viewBox="0 0 180 41" preserveAspectRatio="none"><path d="M5 36H175 M5 20H175" stroke="#414e5d"/><path d="${path}" fill="none" stroke="#ffc557" stroke-width="2.4" stroke-linejoin="round"/><circle cx="175" cy="5" r="4" fill="#fff4d4"/></svg><div class="f7axis">${axis}</div></div>`;
    }
    function cupTeam() {
      const facts=r?.cup && compKey(r.competition)===compKey(s.comp)?list(r.facts):[];
      const total=facts.find(t=>t.label==='팀 누적 득점')?.value;
      const match=/^(\d+)경기 (\d+)골$/.exec(total), raw=/^(\d+)골$/.exec(facts.find(t=>t.label==='오늘 팀 득점')?.value);
      const teamGoals=home?s.hs:s.as;
      if (match && raw && +raw[1]===teamGoals && teamGoals>=today && +match[1]>1 && +match[2]>=teamGoals) {
        const n=+match[1], goals=+match[2], before=goals-teamGoals;
        const cells=goals<=40?'<div class="f7segments" aria-hidden="true">'+
          '<i></i>'.repeat(before)+'<i class="f7now"></i>'.repeat(teamGoals)+'</div>':
          '<div class="f7segments" aria-hidden="true">'+(before?`<i style="flex:${before}"></i>`:'')+`<i class="f7now" style="flex:${teamGoals}"></i></div>`;
        return '<div class="f7cup">'+title(s.comp+' 팀 득점',total)+cells+
          `<div class="f7key"><span>앞선 ${n-1}경기 <b class="f7prior">${before}골</b></span><span class="gold">오늘 <b>${teamGoals}골</b></span></div></div>`;
      }
      const items=[['오늘 개인 득점',goalCount],['오늘 팀 득점',teamGoals>=today?teamGoals+'골':'—']];
      if (total && !match) items.unshift(['팀 누적 득점',total]);
      return `<div class="f7cup">${title(s.comp+' 기록','')}${stats(items)}</div>`;
    }
    function stats(items) {
      return '<div class="f7stats">'+items.map(([key,v])=>`<span>${esc(key)}<b>${esc(v)}</b></span>`).join('')+'</div>';
    }
    function todayStats(limit) {
      const items=[];
      if (g.rate!=null && !g.ratings && !cup) items.push(['오늘 평점',g.rate.toFixed(1)]);
      if (g.xg!=null && !g.shots) items.push(['xG',g.xg.toFixed(2)]);
      if (g.onTarget!=null && !g.shots) items.push(['유효 슈팅',g.onTarget+'회']);
      if (g.passes>0 && g.passesOk!=null) items.push(['패스 성공',g.passesOk+'/'+g.passes]);
      if (g.keyPasses!=null) items.push(['키패스',g.keyPasses+'회']);
      if (g.touches!=null) items.push(['터치',g.touches+'회']);
      return items.length?'<div class="f7today">'+title('오늘 기록','')+stats(items.slice(0,limit))+'</div>':'';
    }
    function charts() {
      const f=card.polish?.fact;
      if (f) return `<div class="f7charts"><div class="f7fact"><strong>${esc(f.title)}</strong>${f.sub?label(f.sub):''}<span>${esc(f.label)}<b>${esc(f.value)}</b></span></div></div>`;
      const panels=[];
      if (cup) {
        panels.push(shots()||todayStats(3),cupTeam());
      } else {
        // four-graphs-v1 (jacob 12-16 picked '그래프 4개판으로'): up to four equal panels (season flow, recent xG, today's shots, ratings);
        //   a missing one gives its place to today's stat chips, so the row never runs short.
        const four=[season(),chance(),shots(),ratings()].filter(Boolean);
        if (four.length<4) four.splice(Math.min(2,four.length),0,todayStats(four.length<=2?3:2));
        panels.push(...four.slice(0,4));
      }
      const visible=panels.filter(Boolean);
      if (!visible.length) visible.push('<div class="f7today">'+title('오늘 기록','—')+'</div>');
      return `<div class="f7charts${!cup&&visible.length>=3?' four':visible.length===3?' three':visible.length===2?' two':''}"${!cup&&visible.length>=3?' style="--f7n:'+visible.length+'"':''}>${visible.join('')}</div>`;
    }
  }

  // fj-gx-v1 · legacy chart API
  function gxFrom(G, k, p, I, seaN, pre) {
    var n = p.apps | 0, mine = [];
    (G || []).forEach(function (g) { if (!g || g.multi || !g.ps || mine.length >= Math.min(n, 60)) return; var x = g.ps.filter(function (y) { return y && cn(y.n) === k; })[0]; if (x) mine.push({ g: x.g | 0, a: x.a | 0, r: +x.r || 0, o: cn(g.opp || '') }); });
    if (mine.length < 3) return '';
    mine.reverse();   // oldest → newest
    var tdy = I.tdy | 0, tdA = I.tdyA && cn(I.ast) === k ? I.tdyA | 0 : 0, W = 268, Hh = 60, f1 = function (v) { return v.toFixed(1); };
    var T = function (x, y, t, c, an, sz, wt) { return '<text x="' + f1(x) + '" y="' + f1(y) + '" fill="' + c + '" font-size="' + (sz || 11) + '" font-weight="' + (wt || 800) + '" text-anchor="' + (an || 'middle') + '">' + t + '</text>'; };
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
  // fj-calm-v1 · 500×128
  var CCSS = '.fjq{position:relative;width:500px;height:128px;box-sizing:border-box;display:grid;grid-template-columns:102px minmax(0,1fr);background:#161616;border:1px solid #2e2e2e;border-radius:3px;overflow:hidden;color:#ededed;font-family:inherit;letter-spacing:-.01em;font-feature-settings:"tnum"}'
    + '.fjq *{box-sizing:border-box}.fjq-e{position:absolute;left:0;top:0;bottom:0;width:6px;background:var(--tc,#7a1f2b)}'
    + '.fjq-ph{margin-left:6px;width:96px;height:126px;background:#242424;overflow:hidden;position:relative}.fjq-ph img,.fjq-ph .initials{width:100%;height:100%;object-fit:cover;display:block;font-size:26px}'
    + '.fjq-tx{padding:12px 16px 0 16px;display:flex;flex-direction:column;gap:7px;min-width:0}'
    + '.fjq-nm{display:flex;align-items:baseline;gap:8px;white-space:nowrap;min-width:0;padding-right:86px}.fjq-nm small{font-size:15px;color:#b4b4b4;font-weight:600}.fjq-nm b{font-size:28px;font-weight:900;line-height:1;overflow:hidden;text-overflow:ellipsis}.fjq-nm .pk{color:#f2b134;font-size:15px;font-weight:900}'
    + '.fjq-mn{flex:none;align-self:center;background:#f2b134;color:#14100a;font-weight:800;font-size:14px;border-radius:2px;padding:1px 7px;line-height:20px}'
    + '.fjq-bt{position:absolute;top:10px;right:9px;display:flex;gap:14px;z-index:3}.fjq-sz{height:24px;border:0;border-radius:3px;padding:0 6px;background:#242424;color:#b4b4b4;font:700 12px/24px inherit;cursor:pointer;white-space:nowrap}.fjq-sz:hover{background:#3a3a3a;color:#fff}.fjq-x{width:24px;height:24px;border:0;border-radius:3px;background:#242424;color:#b4b4b4;font:800 12px/24px inherit;text-align:center;cursor:pointer;padding:0}.fjq-x:hover{background:#7a1f2b;color:#fff}'
    + '.fjq-l1{font-size:17px;font-weight:700;line-height:1.22;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fjq-l1 b{font-size:22px;font-weight:900;color:#f2b134}.fjq-l1 .a{color:#f2b134}.fjq-l1 .f{color:#8a8a8a;font-weight:600}'
    + '.fjq-l2{font-size:15px;color:#b4b4b4;line-height:1.25;white-space:normal;overflow-wrap:anywhere}.fjq-l2 b{color:#ededed;font-weight:700}'
    + '.fjq:not(.g1) .fjq-sz,.fjq-mn{font-size:15px}'
    + '.fjq-wide .fjq-tx{gap:3px;padding-top:8px}.fjq-wide .fjq-nm{flex-wrap:wrap;align-items:center;gap:2px 8px;padding-right:0}.fjq-wide .fjq-nm b{flex-basis:100%;order:1;font-size:22px;line-height:1.2}.fjq-wide .fjq-nm b:only-child{margin-top:22px}.fjq-wide .fjq-l1{font-size:16px}'
    + '.fjq-tm{position:absolute;left:6px;right:0;bottom:0;height:3px;background:#242424}.fjq-tm i{display:block;height:100%;background:#f2b134;transform-origin:left;animation:fjqT var(--d,6.5s) linear forwards}'
    + '@keyframes fjqT{from{transform:scaleX(1)}to{transform:scaleX(0)}}'
    + '.fjq.g1{display:flex;align-items:center;gap:22px;padding-left:28px}.fjq.g1 .g{font-size:52px;font-weight:900;letter-spacing:.02em;line-height:1}'
    + '.fjq.g1 .s{display:flex;flex-direction:column;gap:7px;min-width:0}.fjq.g1 .r{font-size:19px;font-weight:700;display:flex;align-items:center;gap:9px;white-space:nowrap}.fjq.g1 .r b{font-size:25px;font-weight:900}.fjq.g1 .r b.on{color:#f2b134}.fjq.g1 .r span{overflow:hidden;text-overflow:ellipsis;max-width:110px}'
    + '.fjq.g1 .m{font-size:14px;font-weight:700;color:#b4b4b4;display:flex;gap:8px;align-items:center}.fjq.g1 .m em{font-style:normal;background:#f2b134;color:#14100a;border-radius:2px;padding:0 7px;line-height:20px}'
    + 'html body[class*="ysk-ovset-"] #ovRoot#ovRoot#ovRoot.gwin{background:transparent!important}'
    + 'html body[class*="ysk-ovset-"] .fjq{background:var(--os-solid,#161616);border-color:var(--os-ln,#2e2e2e);color:var(--os-tx,#ededed)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-nm b,.fjq-l1,.fjq-l2 b,.g,.r){color:var(--os-tx,#ededed)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-nm small,.fjq-l2,.m,.fjq-l1 .f){color:var(--os-mu,#b4b4b4)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-l1 b,.fjq-l1 .a,.r b.on,.fjq-nm .pk){color:var(--os-ac,#f2b134)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-l1 b,.r b,.fjq-mn){font-family:var(--os-num,inherit)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-mn,.m em,.fjq-tm i){background:var(--os-ac,#f2b134);color:var(--os-solid,#14100a)}html body[class*="ysk-ovset-"] .fjq :is(.fjq-x,.fjq-tm,.fjq-ph){background:color-mix(in srgb,var(--os-solid,#161616) 82%,var(--os-tx,#fff))}'
    + '#ovRoot.gwin.alt .fjq-tm i{animation-play-state:paused}#ovRoot.gwin.alt .fjq{outline:3px dashed #f2b134;outline-offset:-3px}@media (prefers-reduced-motion:reduce){.fjq-tm i{animation:none}}';
  CCSS += '.fjq .fjq-tx{padding:6px 14px;display:grid;grid-template-rows:56px 24px 26px;gap:2px}'
    + '.fjq .fjq-nm b{line-height:1.2}.fjq:not(.fjq-wide) .fjq-nm{padding-top:6px}'
    + '.fjq .fjq-l2{line-height:24px;white-space:nowrap;font-size:15px}.fjq .fjq-l2.tight{letter-spacing:-.035em}'
    + '.fjq .fjq-l1{font-size:15px;line-height:26px}.fjq .fjq-l1 b{font-size:18px;line-height:26px}.fjq .fjq-nm{align-items:center}'
    + '.fjq.fjq-wide .fjq-nm{align-content:center}.fjq.fjq-wide .fjq-nm b{margin:0}'
    + '.fjq:has(.fjq-score) .fjq-ph{height:94px}.fjq-score{position:absolute;bottom:3px;left:6px;width:96px;height:29px;background:#131921;color:#fff;display:flex;align-items:center;justify-content:center;gap:7px;font-size:18px;font-weight:800}'
    + '.fjq-score .mine{color:var(--os-ac,#f2b134)}';
  function ccss() { if (document.getElementById('fjq-css')) return; var st = document.createElement('style'); st.id = 'fjq-css'; st.textContent = CCSS; document.head.appendChild(st); }
  CCSS += `
${shirtCss}
${fieldSet} .fjq {
  background:var(--yg-paper);color:var(--yg-ink);border-color:var(--yg-rim);border-radius:var(--yg-r);
  .fjq-ph,.fjq-tm,.fjq-sz,.fjq-x {background:var(--yg-inset);color:var(--yg-ink)}
  .fjq-e,.fjq-mn,.fjq-tm i {background:var(--yg-key);color:var(--yg-inv)}
  .fjq-nm small,.fjq-l2,.fjq-l1 .f {color:var(--yg-sub)}
  .fjq-l1 b,.fjq-l1 .a,.fjq-nm .pk {color:var(--yg-key)}
  .fjq-l2 b {color:var(--yg-assist)}
  .fjq-bt button:hover {background:var(--yg-key);color:var(--yg-inv)}
}
.fg-goal {
  box-sizing:border-box;position:relative;display:grid;grid-template-columns:154px 1fr 154px;
  width:710px;height:128px;border:2px solid var(--yg-rim);border-radius:var(--yg-r);overflow:hidden;
  font:750 20px/1.12 var(--yg-sans);letter-spacing:-.015em;font-variant-numeric:tabular-nums;
  color:var(--yg-ink);background:var(--yg-paper);white-space:nowrap;
}
.fg-goal>div {display:grid;align-content:center;justify-items:center;gap:7px;min-width:0}
.fg-min {background:var(--yg-key);color:var(--yg-inv);letter-spacing:.17em}
.fg-min b,.fg-score b {font:900 46px/1 var(--yg-num),sans-serif;letter-spacing:-.045em}
.fg-min b {font-size:57px}
.fg-min b.long {font-size:34px}
.fg-goal .fg-main {position:relative;justify-items:start;grid-template-columns:100%;padding:0 19px;gap:5px}
.fg-main::after {content:"";position:absolute;right:17px;top:17px;width:28px;height:10px;background:var(--yg-lamps)}
.fg-main>* {display:block;max-width:100%;overflow-x:clip;overflow-y:visible;text-overflow:ellipsis}
.fg-main .fg-club {max-width:calc(100% - 36px);font-weight:750;color:var(--yg-sub)}
.fg-main strong {font-size:34px;line-height:1.1;font-weight:900;white-space:normal;overflow-wrap:anywhere;text-wrap:balance}
.fg-main strong em {font-style:normal;font-size:22px;color:var(--yg-key);padding-right:8px}
.fg-main strong.long {font-size:23px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.fg-main .fg-assist {font-weight:650;color:var(--yg-sub)}
.fg-assist b {color:var(--yg-ink);padding-left:7px}
.fg-score {background:var(--yg-head);border-left:1px solid var(--yg-rule);color:var(--yg-key)}
.fg-score b {color:var(--yg-ink)}
.fg-score i {font:500 28px/1 var(--yg-sans);vertical-align:5px;color:var(--yg-sub);padding:0 10px}
.fg-score b.long {font-size:38px}
.fg-score span {white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-align:center;max-width:145px}
.fg-goal.gw-sample {height:172px;padding-bottom:44px}
#ovRoot.gwin.alt .fg-goal {outline:3px dashed var(--yg-assist);outline-offset:-3px}
`;

  // No independent timer or cache. Late names/assists replace the same band,
  // and an own goal never borrows the last player from the scorer card.
  function groundBand(sh, d, known, move) {
    ccss();
    const team = cn(sh.team || (sh.side === 'a' ? sh.away : sh.home));
    const minute = goalMinute(sh), who = !sh.og && known(sh.who) ? cn(sh.who) : '';
    const assist = who && (sh.fjIn?.ast || sh.cx?.ast);
    const no = who && shirtNo(d,sh,who);
    const detail = sh.og ? '상대 자책골' : sh.mean || '';
    const text = who || team;
    const title = who ? team : '';
    const long = fjUnits(text) + (no ? 3 : 0) > 18;
    return `<div class="fg-goal${move ? ' gw-sample' : ''}">
      <div class="fg-min"><b${minute.length > 3 ? ' class="long"' : ''}>${minute ? esc(minute)+'′' : ''}</b>GOAL</div>
      <div class="fg-main"><span class="fg-club">${esc(title)}</span>
        <strong${long ? ' class="long"' : ''}>${no ? '<em>'+no+'</em>' : ''}${esc(text)}</strong>
        ${known(assist) ? '<span class="fg-assist">도움<b>'+esc(cn(assist))+'</b></span>' : ''}
      </div>
      <div class="fg-score"><b${sh.hs>=10 || sh.as>=10 ? ' class="long"' : ''}>${esc(sh.hs)}<i>–</i>${esc(sh.as)}</b>${detail ? '<span>'+esc(detail)+'</span>' : ''}</div>
      ${move || ''}
    </div>`;
  }
  function calm(d, sh) {
    if (sh?.ours===false) {
      const card=goalModel(d,sh);
      return card && opponentCard(card,sh,d,true);
    }
    const special=moment(d,sh);
    if (special) sh=sm2Envelope(sh,sm2Frame(d,sh));
    const h=H(), I=sh && sh.fjIn;
    if (!d || !I || !fjName(I.who) || I.ambiguous || sh.var) return null;
    ccss();
    const {k,LG,me,lgN,seaN,aa}=numbers(d,sh);
    var where = '';
    if (me) { var oth = LG.filter(function (r) { return r.n !== k; }); where = me.rk === 1 && !me.tie ? '득점 <span class="a">1위</span>' + (oth[0] ? ' <span class="f">· 2위와 ' + (me.v - oth[0].v) + '골 차</span>' : '') : me.rk === 1 ? '득점 <span class="a">공동 1위</span>' : '득점 ' + (me.tie ? '공동 ' : '') + me.rk + '위 <span class="f">· 1위와 ' + (LG[0].v - me.v) + '골 차</span>'; }
    var hit = null; if (STEPS.indexOf(seaN) >= 0 && seaN >= 10) hit = '시즌 ' + seaN + '골 달성';
    if (I.tdy >= 3) where = '<span class="a">해트트릭</span>' + (me && me.rk === 1 ? ' <span class="f">· 득점 1위</span>' : ''); else if (I.tdy === 2) where = '<span class="a">오늘 2골</span>' + (where ? ' <span class="f">·</span> ' + where.replace(/ <span class="f">· [^<]*<\/span>/, '') : '');
    else if (hit) where = '<span class="a">' + hit + '</span>' + (me && me.rk === 1 ? ' <span class="f">· 득점 1위</span>' : '');
    var nth = function (t, n) { return n === 1 ? t + ' <b>첫</b> 골' : t + ' <b>' + n + '</b>호골'; }, l1 = (lgN != null ? nth('리그', lgN) : nth('시즌', seaN)) + (where ? ' · ' + where : '');
    if (!me && !known(lgN) && !known(fjOne(d.squad,'name',k)?.goals) && !sh.cx?.n) l1 = I.tdy >= 3 ? '해트트릭' : '';
    var l2 = '';
    if (aa) { const {ka,ma,pa}=aa;
      l2 = '도움 <b title="' + esc(ka) + '">' + esc(fjHelper(ka)) + '</b>' + (ma ? ' · 리그 ' + ma.v + '도움' + (ma.rk === 1 ? (ma.tie ? ', 공동 1위' : ', 1위') : ma.rk <= 5 ? ', ' + (ma.tie ? '공동 ' : '') + ma.rk + '위' : '') : pa.name ? ' · 시즌 ' + ((pa.assists | 0) + (I.tdyA || 1)) + '도움' : ''); }
    else l2 = esc(sh.mean || '') + (lgN != null && seaN > lgN ? (sh.mean ? ' · ' : '') + '모든 대회 ' + seaN + '골' : '');
    if (special) {
      l1='<span class="a">'+esc(special.label)+'</span>';
      if (aa && special.assistTag) l2='도움 <b>'+esc(fjHelper(aa.ka))+'</b>'+(special.assistLead?'':' · '+esc(special.assistTag));
    }
    const hs=r7Count(sh.hs), away=r7Count(sh.as);
    const score=hs==null || away==null?'':'<div class="fjq-score" title="'+esc(sh.home||'홈')+' '+hs+'–'+away+' '+esc(sh.away||'원정')+'"><b class="'+(sh.side==='h'?'mine':'')+'">'+hs+'</b>–<b class="'+(sh.side==='a'?'mine':'')+'">'+away+'</b></div>';
    var pk = (h.pick && h.pick()) || null, isPk = pk && cn(pk.name) === k;
    var face = portrait(sh, 'fjq-img',d);
    var mn = sh.min != null && String(sh.min).replace(/['′\s]+$/, '') ? String(sh.min).replace(/['′\s]+$/, '') + '′' : '';
    var dur = (h.dur && h.dur()) || 6500;
    const given=fn(I.who), family=ln(I.who).toUpperCase();
    const wide=fjUnits(given)*10+fjUnits(family)*21+mn.length*10+(isPk?25:0)>250;
    const first=fjUnits(given)>16?Array.from(given)[0]+'.':given;
    var html = '<div class="fjq' + (wide ? ' fjq-wide' : '') + '" style="--tc:' + esc(sh.col || '#7a1f2b') + '"><span class="fjq-e"></span><div class="fjq-ph">' + face + '</div><div class="fjq-tx">'
      + '<div class="fjq-nm" title="' + esc(I.who) + '">' + (isPk ? '<span class="pk" title="내가 찍은 선수">★</span>' : '') + (first ? '<small>' + esc(first) + '</small>' : '') + '<b>' + esc(family) + '</b>' + (mn ? '<span class="fjq-mn">' + esc(mn) + '</span>' : '') + '</div>'
      + '<div class="fjq-l2' + (fjUnits(l2.replace(/<[^>]+>/g,''))>35?' tight':'') + '">' + l2 + '</div><div class="fjq-l1">' + l1 + '</div></div>' + score
      + '<div class="fjq-bt" data-fjhot="1"><button type="button" class="fjq-sz" data-fjsz="full" title="큰 카드로 (설정 › 골 화면 크기와 같아요)">크게</button><button type="button" class="fjq-x" data-fjx="1" aria-label="닫기" title="이 골 카드 닫기">✕</button></div>'
      + (special?'':'<span class="fjq-tm"><i style="--d:' + dur + 'ms"></i></span>')+'</div>';
    return { html: html, w: 500, h: 128, gx: false, calm: 1, moment:special };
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
  Y.mods = Y.mods || {}; Y.mods.fjcard = { boardStamp: fjSmBoard, opponent, groundBand: groundBand, moment: moment, goal: goal, goalModel: goalModel, data: data, calm: calm, ccss: function () { ccss(); }, mom: mom, _leaders: leaders, _milestone: milestone };
})();
