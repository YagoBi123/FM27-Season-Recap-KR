/* 득점 카드 · 경기 최우수 선수. SCE1 uses the same v2 goal on both surfaces.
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
    return /[?？…]|\.\.\.|^(unknown|null|none|undefined|N\/A|미상|도움|없음|[-—–]+)$/i.test(name)?'':name;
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
        // full-card-v1: his line of the season before this one, for the scorer card early in a season
        var ly = +(/^\d{4}/.exec(d.season) || [])[0] - 1;
        Object.keys(e.rows || {}).forEach(function (s) { var l = e.rows[s]; if (+(/^\d{4}/.exec(s) || [])[0] === ly && l && fjCount(l[0]) && l[0] > 0 && fjCount(l[1])) v.last = l; });
        if (id == null && e.id != null) id = e.id;
        v.rows = e.rows;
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
  function goalColour(d,sh,m) {
    const col=String((sh.side==='h'?m.hcol:m.acol) || sh.col || d.color || '').replace(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/,(_,r,g,b)=>'#'+((1<<24)+(r<<16)+(g<<8)+ +b).toString(16).slice(1));
    return /^#[0-9a-f]{6}$/i.test(col)?col:'#1b5ce6';
  }
  // Same white-number contrast limits as ResolveScorerPortraitClubFill.
  function shirtFill(col) {
    let rgb=col.slice(1).match(/../g).map(s=>parseInt(s,16)/255);
    const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
    const lum=()=>.2126*linear(rgb[0])+.7152*linear(rgb[1])+.0722*linear(rgb[2]);
    if (lum()<.015) return '#292b33';
    for (let k=0;k<16 && lum()>.175;k++) rgb=rgb.map(c=>c*.88);
    return '#'+rgb.map(c=>Math.round(c*255).toString(16).padStart(2,'0')).join('');
  }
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
  // bar-label-v1 (PC c26: 3rd bar had no name): 왓퍼드 → 왓퍼, Watford → WAT
  // The season the dashboard data was read in ("2026/27" from 1 July, "2026" from 1 January) against the match day: true when the match is in a later season.
  function fjOldSeason(season,day) {
    const y=typeof season==='string' && /^\d{4}/.test(season)?+season.slice(0,4):0;
    return !!y && !!day && day>=(y+1)+(season.length>4?'-07-01':'-01-01');
  }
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
    if (/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|트로피|챔피언스|유로파|컨퍼런스|play-?off|플레이오프|shield|[실쉴]드|europa|championsleague|conferenceleague|friendly|친선/i.test(k) ||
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
  let r7Why=[];   // race-why-v2 (PC kit9: boards=18, no race): why each board was passed over, for the '[fj-rank] none' line
  // fj-pane-v1 (jacob 12-23 '득점왕 순위나오는건별론가'): the first three of a scoring list with today's goal in it; when he is further down,
  // the leader, the man just above him and himself. [place, name, goals, is it him, his place and goals before this goal]
  function raceThree(others,own,v,step) {
    const all=others.filter(r=>r!==own && r.v>0 && !/[?？]/.test(r.n)).map(r=>({n:r.n,v:r.v})).sort((x,y)=>y.v-x.v), at=n=>1+all.filter(r=>r.v>n).length, over=at(v)-1, i=over<3?Math.min(2,over+all.filter(r=>r.v===v).length):over;
    all.splice(i,0,{n:own.n,v,me:1});
    const was=v-step, before=was>0?1+all.filter(r=>!r.me && r.v>was).length:0;
    return (i<3?all.slice(0,3):[all[0],all[i-1],all[i]]).map(r=>[1+all.filter(q=>q.v>r.v).length,r.n,r.v].concat(r.me?[1,before,was]:[]));
  }
  // race-now-v1 (jacob PC 12-23: 리그 15골 on the card, 리그 14골 under it): the scorer's league count and place with today's goals, for every
  // part of the card. FM's board is from before the match unless it was seen to hold them. Not enumerable: the packet stays as it was.
  function goalNow(rank, rows, own, stakes) {
    const {today,total,proof}=rank.goal, base=(stakes||proof)?.record?.league?.g?.[(stakes||proof)?.facts?.scorer];
    const held=(stakes||proof)?.rankLive || (fjCount(base) && own.v===base+today) || own.v+today>total, v=own.v+(held?0:today);
    const others=rows.filter(r=>r!==own), best=others[0];
    if (!best || !(v>0) || v>total) return;
    const at=n=>({n:best.n,v:best.v,place:1+others.filter(r=>r.v>n).length+(v>n?1:0),tie:others.filter(r=>r.v===n).length+(v===n?1:0)>1});
    Object.defineProperty(rank,'now',{value:{v,place:1+others.filter(r=>r.v>v).length,tie:others.some(r=>r.v===v),first:at(best.v),three:raceThree(others,own,v,1)}});
  }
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
      const a=/assist|도움|어시스트/i.test(k), g=/goal|득점|골/i.test(k);
      if (a!==assist || (!a&&!g) || (a&&g)) continue;
      for (const r of b.rows) {
        const v=r && (r7Count(r.text) ?? r7Count(r.value));   // race-int-v1 (PC kit9 boards=18, no race): FM's StatValueFloat can carry a fraction (16.92 for '16'); the shown count wins
        // Do not renumber a table with missing rows or substitute a season total.
        if (!r || !fjName(r.name) || v==null) { why('row '+(r?(fjName(r.name)?'v='+String(r.value??r.text).slice(0,8):'noname'):'null'),b); rows.length=0; break; }
        const t=cn(r.club || r.team || ''), team=code(r)||teamOf(t);
        rows.push({n:cn(r.name),team,v,id:r.id,club:t,logo:r.logo,place:r.rk ?? r.rank,tie:r.tie,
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
    if (rank.all) rank.all[assist?'a':'g']=rows;   // cast-lead-v1: every row there is, not only the top
    const norm=n=>cn(n).toLowerCase().replace(/\./g,' ').replace(/\s+/g,' ').trim();
    const who=norm(player), last=ln(who), id=fjOne(d.squad,'name',cn(player))?.id;
    // LiveStats supplies unranked rows. If a scoped source has explicit ranks,
    // accept them only when they agree with this entire board (including ties).
    if (rows.some(r=>r.place!=null && (!/^=?[1-9]\d*$/.test(r.place) ||
        Number(String(r.place).replace('=',''))!==1+rows.findIndex(t=>t.v===r.v)))) { why('ranks',{key:'board'}); return []; }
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
      stakes.leaders[id]=sm2Leader(d,source,rows,own,assist,assist?x.a:x.g,assist?stakes.seasonA:stakes.season,base,stakes);
    }
    if (!assist && own && rank.goal) try { goalNow(rank,rows,own,stakes); } catch (e) { }
    const top=rows.slice(0,assist?1:3);
    if (own && !top.includes(own)) top.push(own);
    // boot-race-v1 (jacob 12-22 "리그 득점왕레이스같은거 나올수있나?"): the same checked board, five rows deep, for the 정보판's race card
    try { const t5=rows.slice(0,5); if (own && !t5.includes(own)) t5.push(own);
      (rank.race=rank.race||{})[assist?'a':'g']=t5.map(r=>({rk:1+rows.findIndex(x=>x.v===r.v),n:r.n,team:r.team||'',v:r.v,id:r.id,me:r===own,out:r===own && rows.indexOf(r)>=5})); } catch (e) { }
    const result=top.map(({n,team,v},i)=>{
      const j=rows.findIndex(r=>r.v===v);
      return {rk:(rows[j+1]?.v===v || String(top[i].place).startsWith('=')?'=':'')+(j+1),n,team,v,[assist?'as':'me']:top[i]===own};
    });
    return result;
  }

  function r7Team(d,sh,a,total,m,facts) {
    const mh=sh.side==='h', live=mh?m.hMen:m.aMen;
    const us=r7Count(mh?sh.hs:sh.as);
    const men=Array.isArray(live) && us!=null && r7Count(mh?m.hs:m.as)===us &&
      live.reduce((v,p)=>v+(p && r7Count(p.goals) || 0),0)<=us ? live : [];
    // A missing teammate's goal count is not a measured zero. Only rank a
    // complete pre-match squad when all our released goals have been attributed.
    const rows=[];
    let accounted=total-r7Count(a.p.goals);
    // A verified teammate goal may precede its roster update.
    const scored=facts && facts.teamGoals.length===us-accounted && facts.teamGoals.every(Boolean)?new Map():null;
    if (scored) for (const name of facts.teamGoals) scored.set(name,(scored.get(name)||0)+1);
    for (const q of a.sq) {
      if (!q || !q.name || q.loanedOut) continue;
      const n=cn(q.name), g=r7Count(q.goals);
      if (g==null) return null;
      const p=fjOne(men,'name',n,q.id), extra=scored && n!==a.k?(scored.get(n) || 0):p && r7Count(p.goals);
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
  // fj-pane-v1: whom that match was against. Not enumerable, so the FM packet's own table stays as it was.
  function against(sample,opp) { return Object.defineProperty(sample,'opp',{value:fjName(opp) || ''}); }
  function r7History(d,sh,a,m,team,total,today,card,graph,liveRating,liveXg,columns) {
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
    // perf-wait-v1: a ledger game with no player lines at all was filed before FM's counts moved. The match archive answers for it.
    games=(Array.isArray(games)?games:[]).filter(g=>!(g && !g.multi && !g.replay && Array.isArray(g.ps) && !g.ps.length));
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
    if (sum>total-today || (apps!=null && played>apps) || (played===apps && sum!==total-today)) return;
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
    function reading(p,g,xg) {
      const sh=r7Count(p?.shots);
      return {g,sh:sh!=null && sh<=200 && (g==null || sh>=g)?sh:null,
        xg:xg!=null && xg<=200?xg:null,r:r7Rating(p?.rating)};
    }
    // With no performance ledger yet, the match archive alone can still supply actual ratings.
    // Preserve the legacy graph contract. The table can use full archive rows.
    if (!games.length && d.season && fixtures.size) {
      let seen=0;
      for (const key of [...fixtures.keys()].sort().reverse()) {
        if (seen===4 || (apps!=null && seen>=apps) || incomplete.has(key) || !fixtures.get(key)) break;
        const player=fjOne(fixtures.get(key),'name',a.k,a.p.id);
        if (!player) continue;
        seen++;
        columns.unshift(against(reading(player,r7Count(player.goals),r7Number(player.xg)),key.slice(key.indexOf('|')+1)));
        const rt=r7Rating(player.rating);
        if (rt!=null) ratings.unshift(rt);
      }
    }
    for (const game of measured) {
      const key=game.day+'|'+game.opp;
      // Keep the columns aligned by fixture, even with a missing shot or rating.
      const player=game.opp && !incomplete.has(key)?fjOne(fixtures.get(key),'name',a.k,a.p.id):null;
      const sample=reading(player?.goals!=null && r7Count(player.goals)!==game.g?null:player,game.g,game.xg);
      columns.push(against(sample,game.opp));
      if (sample.r!=null) ratings.push(sample.r);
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
    const allTimes=goals.every(e=>e.min)?goals.map(e=>e.min+'′').join(' '):'';
    const why=equal?'동점':!prior?'선제':reversal?'역전':'앞서가는 골';
    return {scorer,ast,g,a,ours,minute,score,before,late,reversal,why,lead:sm2Lead(d,m,home,events,theirs),
      teamGoals:events.filter(e=>!e.og && e.p!==scorer).map(e=>e.p),
      shot:last.kind,freeKick:(last.kind || fjKind(I.goalType))==='프리킥',
      allTimes,times:g<=6?allTimes:'',
      kind:g===3 && goals[0].kind && goals.every(e=>e.kind===goals[0].kind) ? goals[0].kind : '',
      scorerA:events.filter(e=>e.a===scorer).length, helperG:ast?events.filter(e=>e.p===ast).length:0,
      pair:passes.filter(e=>e.p===scorer).length};
  }
  function sm2Frame(d,sh) {
    if (!d || !sh?.fjIn) return null;
    const I=sh.fjIn, m=fjMatch(d,sh);
    const key=[sh.mid,sh.review,sh.side,sh.hs,sh.as,sh.min,sh.var,sh.old,sh.og,sh.replay,sh.shootout,!!sh.smSkip,!!sh.smDelta,
      I.who,I.ast,I.ambiguous,I.tdy,I.tdyA,I.lg,I.goalType,I.foot,I.sh,I.xg,I.r,m.mineHome,m.hs,m.as,m.replay,m.period,m.mscore,m.done,m.var,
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
  function sm2Leader(d,b,rows,me,assist,today,season,base,stakes) {
    const day=fjDay(d.liveMatch?.match?.date || d.gameDate), date=fjDay(b?.date || d.stats?.date);
    if (!me || !today || !day || date!==day || b.kept || b.preMatch || b.lb || b.live===false ||
        !fjCount(season) || me.v<today || me.v>season || rows.length<2 ||
        (fjCount(base)?me.v!==base+today:b.live!==true)) return null;
    const before=1+rows.filter(r=>r!==me && r.v>=me.v).length;
    const after=1+rows.filter(r=>r.v>me.v).length;
    const jump=before-after;
    if (!assist) { stakes.rankLive=true; stakes.jump=jump>0?jump:0; }   // sce5: the board is today's and holds this goal
    if (!assist && jump>0) stakes.moved=true;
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
    if (g===2) {
      // Two in ten minutes or less is its own moment; a goal in added time is not compared with one after the break.
      const two=/^(\d+)′ (\d+)′$/.exec(times||''), gap=two?two[2]-two[1]:0;
      add('멀티골','오늘 2골'+time,false,gap>0 && gap<=10?gap+'분 만에 2골':'멀티골');
    }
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
  function sm2Stamp(sh,moment,how) {
    const key=[sh.mid,sh.side,sh.hs,sh.as,sh.review].join('|'), value=JSON.stringify([moment,how,sh.fjIn.ast]);
    const old=sm2Stamps.get(key);
    if (old && old.value===value) return old.at;
    const at=Math.max(Date.now(),(old?.at||0)+1);
    if (sm2Stamps.size>=8) sm2Stamps.delete(sm2Stamps.keys().next().value);
    sm2Stamps.set(key,{at,value});
    return at;
  }
  function moment(d,sh) {
    const f=sm2Frame(d,sh);
    if (!f?.facts) return null;
    return f.moment===undefined ? goalModel(d,sh)?.moment || null : f.moment;
  }

  // SCE1. One presentation for the web card and the v2 DLL. Preserve the old
  // payload and its height for older readers. Table cells are built on demand.
  function easyLeague(card) {
    const rows=card.rank?.cup ? [] : list(card.rank?.g);
    const me=rows.find(r=>r.me && /^=?[1-9]\d*$/.test(r.rk) && r.v>0);
    const first=rows[0];
    const label=r=>String(r.rk).replace(/^=/,'공동 ')+'위';
    if (me?.lb && me.v<=card.wm) return {place:label(me),sub:'경기 전 순위'};
    const now=card.rank?.now;
    if (me && now && fjName(now.first.n)) {
      const f=now.first, gap=f.v-now.v, name=(tie,n)=>(tie?'공동 ':'')+n+'위', known=!/[?？]/.test(f.n);
      return {place:name(now.tie,now.place),gap:Math.max(0,gap),goals:now.v,
        sub:gap>0?'1위와 '+gap+'골 차':gap<0?'2위와 '+(-gap)+'골 차':'',
        race:!known?null:{left:(now.v===card.wm?'시즌 ':'리그 ')+now.v+'골',
          right:(gap<0?'':'득점왕 ')+name(f.tie,f.place)+' '+ln(f.n)+' '+f.v+'골',pct:Math.min(1,now.v/f.v)}};
    }
    if (!me || !first || !/^=?1$/.test(first.rk) || first.v<me.v || me.v>card.wm) return {};
    const place=label(me), gap=first.v-me.v;
    const sub=gap?'1위와 '+gap+'골 차':rows[1] && rows[1].v<me.v?'2위와 '+(me.v-rows[1].v)+'골 차':'';
    const left=me.v===card.wm?'시즌 ':'리그 ';
    const race=!fjName(first.n) || /[?？]/.test(first.n)?null:{
      left:left+me.v+'골',right:'득점왕 '+label(first)+' '+ln(first.n)+' '+first.v+'골',pct:me.v/first.v
    };
    return {place,sub,gap,race,goals:me.v};
  }

  function easyGoal(d,sh,card,frame,team,apps,graph,history,extra,verified) {
    const I=sh.fjIn, f=frame?.facts, proof=frame?.proof;
    const score=card.score, ours=sh.side==='h'?score.hs:score.as, theirs=sh.side==='h'?score.as:score.hs;
    const total=card.wm, today=f?.g ?? r7Count(I.tdy);
    const name=cn(I.who), minute=f?.minute || sm2Time(score.min);
    const kind=f?.shot || fjKind(extra.kind) || fjKind(I.goalType) || fjKind(I.foot) || fjKind(card.polish?.detail?.split(' · ')[0]);
    const helper=f?.ast ?? sm2Name(d,I.ast);
    const ast=helper===cn(score.home) || helper===cn(score.away)?'':helper;
    const how=[[minute && minute+'′',kind].filter(Boolean).join(' '),
      ast && ast!==name ? '도움 '+ln(ast) : ''].filter(Boolean).join(' · ');
    const multi=today>=2, hat=multi && today>=3;
    const word=today===2?'멀티골':today===3?'해트트릭':today===4?'포트트릭':'다득점';
    // Only SM2 can certify all of today's incidents. A roster delta has no times.
    const ribbon=f && multi ? '⚽'.repeat(Math.min(today,4))+' '+word+(f.allTimes?' · 오늘 '+f.allTimes:'') : '';
    const league=easyLeague(card), rank=team?(team.tied?'공동 ':'')+team.pos+'위':'';
    const rival=team?.top.find(q=>!q.me && q.pos===(team.pos===1?2:1)) || team?.top.find(q=>!q.me);
    const next=!rival || /[?？]/.test(rival.n)?'':rival.pos===team.pos?ln(rival.n)+' · 동률':
      rival.pos+'위 '+ln(rival.n)+' '+rival.v+'골';
    const run=(extra.checkedStreak && extra.streak) || proof?.record.player?.goals || verified?.run;
    const career=proof?.record.clubGoals;
    const clubGoals=career!=null && extra.clubGoals!=null && career!==extra.clubGoals?null:career ?? extra.clubGoals;
    const state=ours===1 && !theirs?'선제골':ours===theirs?'동점골':
      ours===theirs+1 ? (f?.reversal?'역전골':'앞서가는 골') : ours>theirs?'추가골':'추격골';
    const tags=[state];
    const season=total!=null?'시즌 '+total+'호 골':'';
    const leader=proof?.leaders.g?.label;
    // The SM2 broadcast can feature assists or a club record. The one-line
    // goal record has its own priority, using the same evidence as SM2.
    let record;
    // The ribbon already names a plain hat-trick; then the record line tells the next fact.
    if (f && hat && (f.kind || !ribbon)) record=(f.kind?f.kind+' ':'')+word;
    else if (f?.late) record='극장골';
    else if (f?.reversal) record='역전골';
    else if ([10,15,20,30].includes(total)) record=season;
    else if ([50,100].includes(clubGoals)) record='구단 통산 '+clubGoals+'골';
    else if (leader) record='리그 '+leader;
    else if (run>1 && run<=(clubGoals ?? total)) record=run+'경기 연속골';
    else if (total===1) record='시즌 첫 골';
    else if (today===1 && extra.vsOpp===0) record='이 팀 상대 첫 골';
    else if (proof?.moved && league.place) record='리그 득점 '+league.place+'로 ▲';
    else record=season || state;

    const form=list(card.form).slice(-4);
    const sum=form.reduce((v,g)=>v+g,0);
    if (form.length>=3 && sum>today && sum!==total && !record.includes('연속골'))
      tags.push(form.length+'경기 '+sum+'골');
    const games=apps==null?null:apps+1, avg=games && total!=null?(total/games).toFixed(2):'';
    // A metric belongs either to the record or to a tile. Keep the event
    // clock and the complete scoring timeline even when the minutes coincide.
    const seasonTile=season && record===season && avg
      ? {label:'시즌 경기당 골',value:avg,sub:games+'경기 출전'}
      : {label:'시즌 골',value:total==null?'—':String(total),sub:avg?games+'경기 · 경기당 '+avg:''};
    if (record===season && !avg) record=[10,15,20,30].includes(total)?'시즌 득점 이정표 달성':'시즌 득점 추가';
    if (record===season && season && ![10,15,20,30].includes(total) && team?.pos===1)
      record+=team.tied?' · 팀 득점 공동 선두':' · 팀 득점 선두';
    const tiles=[seasonTile,{label:'팀 득점',value:rank || '—',sub:next}];
    // sce-third-v1 (PC 36bfab88): outside the league top board there is no rank → today's line, never an empty '—'.
    if (multi || !league.place) {
      const parts=[];
      // late-figures-v1: FM fills shots and xG some seconds after the goal; a scorer never has 0 of either.
      if (graph.shots>0 && !(graph.shots<today)) parts.push('슈팅 '+graph.shots);
      if (graph.xg>0) parts.push('xG '+graph.xg.toFixed(2));
      if (graph.rate!=null) parts.push('평점 '+graph.rate.toFixed(1));
      tiles.push({label:'오늘',value:today+'골',sub:parts.join(' · ')});
    } else if (league.place && record.startsWith('리그 득점 ') && league.race) {
      tiles.push({label:league.gap?'득점왕까지':'리그 골',value:league.gap?league.gap+'골 차':league.goals+'골',
        sub:league.gap?league.race.right.replace('득점왕 ',''):league.sub});
    } else tiles.push({label:'리그 득점',value:league.place || '—',sub:league.sub || ''});
    history.push(against({g:today,sh:graph.shots??null,xg:graph.xg??null,r:graph.rate??null},sh.side==='h'?score.away:score.home));
    return {name,number:shirtNo(d,sh,name),how,tags,ribbon,record,tiles,matches:history,race:league.race || null,
      rankLive:!!proof?.rankLive,up:proof?.rankLive?proof.jump|0:0};
  }

  // his goals for the club season by season, this one with today's
  function lineUp(rows,now,total) { const out=Object.keys(rows||{}).filter(q=>q!==now && fjCount(rows[q]?.[1])).sort().map(q=>[q.replace(/^20(\d\d)\/20(\d\d)$/,'$1/$2').replace(/^20(\d\d\/)/,'$1'),rows[q][1]]); return out.concat(total>0?[['올 시즌',total]]:[]); }
  function storyRun(extra,proof,verified,max) { const n=(extra?.checkedStreak && extra.streak) || proof?.record?.player?.goals || verified?.run; return n>1 && n<=max?n:0; }

  // No season baseline yet. A released, unambiguous own-team goal can
  // still show its incident without manufacturing totals or a v2 packet.
  function easySparseGoal(d,sh) {
    if (!d || !sh?.fjIn || sh.var || sh.old || sh.replay || sh.shootout || sh.og || sh.fjIn.ambiguous ||
        !['h','a'].includes(sh.side) || r7Count(sh.hs)==null || r7Count(sh.as)==null ||
        !r7Count(sh.side==='h'?sh.hs:sh.as) || !fjName(sh.home) || !fjName(sh.away)) return null;
    const frame=sm2Frame(d,sh), m=fjMatch(d,sh);
    sh=sm2Envelope(sh,frame);
    const who=sm2Name(d,sh.fjIn.who);
    if (!who) return null;
    const card={score:{home:sh.home,away:sh.away,hs:+sh.hs,as:+sh.as,side:sh.side,
      min:sm2Time(sh.min),comp:fjName(m.comp)||fjName(sh.comp)||'경기'},who:{faceKey:who},wm:null};
    card.easy=easyGoal(d,sh,card,frame,null,null,{},[],{});
    return card;
  }

  function goalModel(d,sh,cache=null,frame=sm2Frame(d,sh)) {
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
    // season-turn-v1: squad totals read in last season must not count on into this one
    if (fjOldSeason(d.season,fjDay(m.date)||fjDay(String(sh.mid||'').split('|')[0]))) return null;
    if ((typeof m.mineHome==='boolean' && m.mineHome!==(sh.side==='h')) ||
        (cn(d.club) && cn(sh.side==='a'?sh.home:sh.away)===cn(d.club))) return null;
    // Only supplement the frozen envelope from the same released score, team and scorer.
    const live=m.replay!==true && m.replay!=='True' && r7Count(m.hs)===hs && r7Count(m.as)===away
      ? fjOne(sh.side==='h'?m.hMen:m.aMen,'name',k,p.id) : null;
    const rating=r7Rating(I.r) ?? r7Rating(live?.rating);
    const xg=r7Number(I.xg) ?? r7Number(live?.xg), shots=r7Count(I.sh) ?? r7Count(live?.shots);
    const onTarget=r7Count(live?.onTarget), touches=r7Count(live?.touches);
    const team=r7Team(d,sh,a,total,m,frame?.facts), tags=[];
    if (fjName(sh.mean)) tags.push({t:sh.mean,b:false});
    const tiles=[{label:'이번 시즌 전체',value:String(total),unit:'호골',hl:true,
      sub:apps==null?'오늘 '+today+'골':(apps+1)+'경기 출전'}];
    if (xg>0 && xg<=200) tiles.push({label:'오늘 기대득점',value:xg.toFixed(2),unit:'xG',
      sub:shots<=200 && shots>=today?'슈팅 '+shots:rating!=null?'평점 '+rating.toFixed(1):''});
    if (team) tiles.push({label:'팀 득점 순위',value:(team.tied?'공동 ':'')+team.pos+'위',unit:'',
      sub:team.pos===1?(team.tied?'공동 선두':'팀 내 최다'):(team.first.v-total>9?'':'1위와 ')+(team.first.v-total)+'골 차',top:team.top});
    const pick=H().pick || Y.fjPick, pk=pick && pick();
    const card={v:2,col:goalColour(d,sh,m),
      score:{home:sh.home,away:sh.away,hs,as:away,min:sm2Time(sh.min) || frame?.facts?.minute || '',side:sh.side,comp:fjName(m.comp)?H().gwCompNm?.(m.comp)||(compKey(a.cx.cm)===compKey(m.comp)?a.cx.cm:m.comp):fjName(sh.comp)||a.cx.cm||'경기'},
      who:{first:fn(I.who),last:ln(I.who).toUpperCase(),faceKey:fjName(I.faceName) || fjName(p.name) || k,pick:!!pk && cn(pk.name)===k},
      wm:total,tags,tiles,form:[today]};
    const ast=fjAssistName(I.ast);
    let seasonA=null;
    if (ast && ast!==k) {
      const pa=fjOne(a.sq,'name',ast), now=r7Count(I.tdyA), before=pa && r7Count(pa.assists);
      if (before!=null && now>0 && fjCount(before+now)) seasonA=before+now;
      card.ast={name:ast,today:now>0?'오늘 '+now+'도움':'',line:seasonA==null?[]:[{t:'시즌 '+seasonA+'도움'}]};
      if (seasonA!=null) card.ast.season=seasonA;   // goal-pair-v1: the GOAL scene names the assister with this figure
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
      if (league && !key) Object.defineProperty(rank,'goal',{value:{today,total,proof:frame?.proof}});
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
    const history=[];
    let verified;
    try { verified=r7History(d,sh,a,m,team,total,today,card,graph,rating,xg,history); } catch (_) { /* retain the live figures */ }
    let extra=cache && cache.extra;
    if (!extra) try {
      const pre=a.pre || H().loadJson?.('yagobi.fj.pre',null);
      if (pre && cn(pre.club)===cn(d.club)) { a.pre=pre; a.car=pre.car?.[k]; }
      extra=fjExtra(d,sh,a,{sea:{g:total}});
    } catch (_) { /* recent records can still establish the form and streak */ }
    r7Polish(d,sh,a,m,card,graph,extra || {},apps,xg,verified);
    if (stakes) {
      frame.moment=sm2Choose(d,sh,frame.facts,card,extra,verified,stakes);
      frame.proof=stakes;
    }
    card.moment=frame?.moment || null;
    card.easy=easyGoal(d,sh,card,frame,team,apps,graph,history,extra || {},verified);
    // full-card-v1: what only the stage's scorer card reads. Not enumerable, so the FM packet stays as it was.
    let duo=0;
    if (ast && ast!==k) try {
      const day=fjDay(m.date) || fjDay(String(sh.mid || '').split('|')[0]), pair=(r,home)=>list(home?r.hInc:r.aInc).filter(i=>i && cn(i.p)===k && cn(i.p2)===ast).length;
      const seen=new Set();
      for (const r of list(((H().mcStore || Y.mcStore)(d) || {}).list)) {
        if (!r || r.replay || r.multi || !fjDay(r.date) || fjDay(r.date)>=day || seen.has(fjDay(r.date))) continue;
        const home=r.mineHome!=null?!!r.mineHome:cn(r.home)===cn(d.club);
        if (cn(home?r.home:r.away)!==cn(d.club)) continue;
        seen.add(fjDay(r.date)); duo+=pair(r,home);
      }
      duo+=Math.max(1,pair(m,sh.side==='h'));
    } catch (_) { duo=0; }
    Object.defineProperty(card,'lab',{value:{vs:extra?.vsOpp,club:extra?.clubGoals,clubApps:extra?.clubApps,last:extra?.last,duo,seasons:lineUp(extra?.rows,d.season,total),
      record:frame?.proof?.record,run:storyRun(extra,frame?.proof,verified,extra?.clubGoals ?? total),lead:frame?.facts?.lead||0,scorerA:frame?.facts?.scorerA||0,ast:ast!==k?ast:'',seasonA}});
    if (frame?.facts) card.momentAt=sm2Stamp(sh,card.moment,card.easy.how);
    // The compatibility height is part of FjData.Valid. goal() sizes the compact UI.
    card.h=216+(card.ast?32:0)+(card.graphs?100:56);
    // The local web renderer can reuse this exact goal revision. Unfrozen
    // wire requests still recompute, so a delayed stat fill is never lost.
    if (frame) frame.card=card;
    return card;
  }
  function fjUnits(t) { return String(t).replace(/[^\x00-\x7f]/g,'xx').length; }
  // about how wide a name is drawn (a small Latin letter = 1); the overlay themes size the name with it so that it never ends in dots
  function fjWide(t) { return [...String(t)].reduce((n,c)=>n+(/[^\x00-\u024f]/.test(c)?1.8:/[mwMW]/.test(c)?1.6:/[A-Z]/.test(c)?1.25:/[iljtfrI '.-]/.test(c)?.6:1),0); }
  function fjHelper(n) { return fjUnits(n)>13 && fn(n)?Array.from(fn(n))[0]+'. '+ln(n):n; }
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
    var one = !!(h.ysMode && h.ysMode()), nm = one ? '평점' : '야고비 점수';   // ys-one-v1
    var why = [];
    if (mineM && us > 0 && g + a > 0) why.push(g + a >= us ? '<b>우리 골 ' + (us === 1 ? '전부' : us + '개 모두') + '에 관여</b>' : '우리 ' + us + '골 중 <b>' + (g + a) + '골에 관여</b>');
    if (mineM && sq && sq.rating > 0 && rt) { var df = rt - sq.rating; if (df >= 0.3) why.push('시즌 평균 ' + r1(sq.rating) + '보다 <b>+' + r1(df) + '</b>'); }
    if (pm.saves >= 4) why.push('선방 <b>' + pm.saves + '</b>');
    if (!mineM) why.push('상대 선수가 받았어요');
    if (yTop && !same && T[0].m) why.push(nm + ' 1위는 <b>' + esc(ln(T[0].m.name)) + '</b>' + (T[0].why && T[0].why.length ? ' (' + esc(T[0].why.slice(0, 2).join(' · ')) + ')' : ''));
    pm._g = grp(pm, sq); var CC = cellsFor(pm, sq, rt);
    var cells = ['<div class="rt"><span>평점</span><b>' + (r1(rt) || '–') + '</b><em>FM 공식</em></div>'].concat(CC.map(function (x) { return '<div><span>' + x.k + '</span><b>' + esc(x.v) + (x.u ? '<small>' + x.u + '</small>' : '') + '</b>' + (x.sub ? '<em>' + esc(x.sub) + '</em>' : '') + (x.bar != null ? '<u><i style="width:' + Math.max(0, Math.min(100, x.bar)) + '%"></i></u>' : '') + '</div>'; }));
    // season count from 야고비's own match log (this club, this season)
    var cnt = {}, seasonStart = null; try { var L = h.mcStore ? (h.mcStore(d).list || []) : []; var dt = String(r.date || '').slice(0, 10), yr = +dt.slice(0, 4), mo = +dt.slice(5, 7); seasonStart = (mo >= 7 ? yr : yr - 1) + '-07-01';
      L.forEach(function (x) { if (!x || !x.potm || String(x.date || '') < seasonStart) return; var xm = x.mineHome != null ? x.mineHome : cn(x.home) === cn(d.club); if (!((xm ? x.hMen : x.aMen) || []).some(function (p) { return p && cn(p.name) === cn(x.potm); })) return; cnt[cn(x.potm)] = (cnt[cn(x.potm)] || 0) + 1; });
      if (mineM && !L.some(function (x) { return x && x.id === r.id; })) cnt[pk] = (cnt[pk] || 0) + 1; } catch (e) { }
    var rk = Object.keys(cnt).sort(function (x, y) { return cnt[y] - cnt[x]; }), my = cnt[pk] || 0, pos = rk.indexOf(pk) + 1;
    var side = mineM && my ? '<div class="fjm-sd"><h5>이번 시즌 MOM 횟수 · 야고비가 본 경기</h5><div class="fjm-cnt"><b>' + my + '</b><span>번째' + (pos === 1 ? ' · 팀 1위' : pos ? ' · 팀 ' + pos + '위' : '') + '</span></div>' + rk.slice(0, 3).map(function (n) { return '<div class="fjm-mr' + (n === pk ? ' me' : '') + '"><span>' + esc(ln(n)) + '</span><span>' + cnt[n] + '</span></div>'; }).join('') + '</div>'
      : '<div class="fjm-sd"><h5>오늘 ' + nm + ' TOP 3</h5>' + T.slice(0, 3).map(function (e, i) { return '<div class="fjm-mr' + (i === 0 ? ' me' : '') + '"><span>' + esc(ln(e.m.name)) + '</span><span>' + (r1(e.s) || '') + '</span></div>'; }).join('') + '</div>';   // ys-top3-v1: the list says 야고비 점수, so it shows that score (it showed FM's rating)
    var face = function (p, cls, opp) { var q = (d.squad || []).filter(function (s) { return s && cn(s.name) === cn(p.name); })[0]; var ol = opp ? (mh ? r.awayLogo : r.homeLogo) : undefined; var F = h.faceHtml ? h.faceHtml(q ? q.id : (p.id != null ? p.id : null), p.name, cls, opp ? (ol != null ? ol : null) : undefined) : '';
      return opp && p.pf > 0 ? '<img class="face ' + cls + '" src="/img/pface/' + (+p.pf) + '" alt="" data-f="' + h.esc(F) + '" onerror="this.outerHTML=this.dataset.f">' : F; };   // fj-mom-opp-v1: their crest stands in; pair-face-v1: unless the packs have the photo (pf)
    // 오늘의 3인: our best two besides the MOM (by rating), and the best of theirs (when the MOM is not already theirs)
    var oth = ours.filter(function (p) { return cn(p.name) !== pk && p.rating > 0; }).sort(function (x, y) { return y.rating - x.rating; }).slice(0, mineM ? 2 : 3);
    var opp = mineM ? theirs.filter(function (p) { return p.rating > 0; }).sort(function (x, y) { return y.rating - x.rating; })[0] : null;
    var line = function (p, isOpp) { var b = []; if (p.goals > 0) b.push(p.goals + '골'); if (p.assists > 0) b.push(p.assists + '도움'); if (p.saves > 0) b.push('선방 ' + p.saves); if (!b.length && p.keyPasses > 0) b.push('키패스 ' + p.keyPasses); if (!b.length && p.tackles > 0) b.push('태클 ' + p.tackles); return (isOpp ? '상대 최고' + (b.length ? ' · ' : '') : '') + b.join(' · '); };
    var three = oth.concat(opp ? [opp] : []).slice(0, 3);
    var tr = three.length ? '<div class="fjm-3">' + three.map(function (p) { var o2 = p === opp; return '<div><div class="fjm-sf">' + face(p, 'fjm-img', o2) + '</div><div style="min-width:0"><b>' + esc(cn(p.name)) + '</b><small>' + esc(line(p, o2) || (h.posName ? h.posName(p.pos) || '' : '')) + '</small></div><em' + (o2 ? ' class="t"' : '') + '>' + (r1(p.rating) || '') + '</em></div>'; }).join('') + '</div>' : '';
    var ttl = '<div class="fjm-tt"><b>MOM</b>' + (yTop ? (same ? '<span class="ok">FM 선정 = ' + nm + ' 1위</span>' : '<span>FM 선정 · ' + (one ? '평점' : '야고비') + ' 1위는 ' + esc(ln(T[0].m.name)) + '</span>') : '') + '</div>';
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
  // The released goal frame is also the web card. Nothing is mounted or
  // registered by the feed, which can use goalModel in a DOM-free worker.
  const easyCSS = `
.fj-easy{--bg:#161616;--head:#101010;--cell:#2e2e2e;--fg:#f7f7f7;--dim:#c8c8c8;--line:#393939;--gold:#f2b84b;
 position:relative;display:block;width:min(520px,100vw);background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:7px;
 font:600 14px/1.25 YgLatin,Pretendard,"Segoe UI","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;text-align:left;user-select:none}
.fj-easy[data-skin=a]{--bg:#101e33;--head:#0d1a2e;--cell:#172c46;--fg:#f6f9ff;--dim:#bdcee3;--line:#3d526d;--gold:#ffce59}
.fj-easy[data-skin=b]{--bg:#f9fbfc;--head:#f2f7f7;--cell:#e3f0ee;--fg:#0c2944;--dim:#405b70;--line:#bdd1d4;--gold:#065d5b}
.fj-easy[data-skin=c]{--bg:#1b1839;--head:#241f49;--cell:#2d2755;--fg:#fcfaff;--dim:#d0cbef;--line:#514879;--gold:#cefa69}
.fj-easy[data-skin=d]{--bg:#063831;--head:#0e463f;--cell:#063831;--fg:#f6fffc;--dim:#c0ddd6;--line:#316259;--gold:#83f4cf}
.fj-easy[data-skin=e]{--bg:#f3ddbc;--head:#f3ddbc;--cell:#f3ddbc;--fg:#271e18;--dim:#614630;--line:#bea17c;--gold:#a22a1b}
.fj-easy[data-skin=f]{--bg:#1e2424;--head:#101514;--cell:#101514;--fg:#fff8e8;--dim:#cbd3cc;--line:#47504d;--gold:#ffbb48}
.fj-easy[data-skin=g]{--bg:#091c20;--head:#103836;--cell:#112d31;--fg:#f4faf8;--dim:#bccfcd;--line:#42615f;--gold:#d0fb72}
.fj-easy,.fj-easy *{box-sizing:border-box}
.fj-easy :is(.fje-head>span,.fje-name,.fje-how>span,.fje-rec,.fje-ribbon,.fje-race span){white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.fj-easy button{font:inherit;font-size:13px;border:0;background:none;color:var(--dim);padding:0 5px;cursor:pointer;white-space:nowrap}
.fj-easy button:hover,.fj-easy button:focus-visible{color:var(--gold);background:var(--cell)}
.fj-easy .fje-head,.fj-easy .fje-more{display:flex;align-items:center;background:var(--head);padding:0 10px;gap:6px}
.fj-easy .fje-head{border-radius:6px 6px 0 0;cursor:grab;touch-action:none;height:36px}
.fj-easy .fje-head button{height:25px;flex:none;border-radius:3px}
.fj-easy .fje-head button:first-of-type{margin-left:auto}
.fj-easy .fje-head strong,.fj-easy .fje-name b,.fj-easy .fje-more b{color:var(--gold)}
.fj-easy .fje-head>b{background:var(--cell);border-radius:4px;flex:none;font-size:17px;line-height:24px;padding:0 8px}
.fj-easy .fje-badge{display:block;width:20px;height:20px;object-fit:contain;flex:none;pointer-events:none}
.fj-easy .fje-crest{clip-path:polygon(0 0,100% 0,92% 72%,50% 100%,8% 72%);text-align:center;font-size:13px;line-height:17px;font-weight:800;color:#fff}
.fj-easy .fje-ribbon{height:26px;padding:0 12px;font-size:15px;line-height:26px;background:var(--gold);color:var(--bg);font-weight:800}
.fj-easy .fje-hero{position:relative;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:0 12px 0 98px;height:94px}
.fj-easy .fje-ring{position:absolute;left:12px;top:10px;width:74px;height:74px;border-radius:50%;border:1px solid var(--line);padding:2px}
.fj-easy .fje-ring[style]{border:0;padding:3px;background:conic-gradient(var(--gold) var(--pct),var(--line) 0)}
.fj-easy .fje-photo{position:relative;width:100%;height:100%;overflow:hidden;border-radius:50%;border:3px solid var(--bg);display:grid;place-items:center;color:#fff;font-size:28px;font-weight:800}
.fj-easy .fje-photo :is(img,[data-fjface]){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background-size:cover;background-position:center}
.fj-easy .fje-photo img{background-color:inherit}
.fj-easy .fje-photo :is(.initials,img[hidden]){display:none!important}
.fj-easy .fje-name{font-size:24px;line-height:29px;font-weight:800}
.fj-easy .fje-how{display:flex;align-items:center;gap:6px;white-space:nowrap;font-size:15px;line-height:21px}
.fj-easy .fje-how small{flex:none;font-size:13px;font-weight:700;line-height:18px;padding:0 6px;border-radius:3px;border:1px solid currentColor;color:var(--gold)}
.fj-easy .fje-cap{font-size:13px;line-height:18px;color:var(--dim);font-weight:500}
.fj-easy .fje-rec{margin:0 12px;height:28px;color:var(--gold);font-size:15px;line-height:21px;font-weight:700}
.fj-easy .fje-stats{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance;align-content:center;min-height:52px;margin:0 12px 8px;padding:7px 10px;background:var(--cell);border-radius:4px;color:var(--dim);font-weight:500;font-size:15px;line-height:19px}
.fj-easy .fje-stats b{color:var(--fg);font-weight:800}
.fj-easy[data-skin=""] .fje-stats{background:#1c2227;--fg:#fff}
.fj-easy:is([data-skin=d],[data-skin=e]) .fje-stats{outline:1px solid var(--line)}
.fj-easy .fje-more{justify-content:space-between;width:100%;height:28px;border-radius:0 0 6px 6px;padding:0 14px}
.fj-easy .fje-more b{font-size:14px}
.fj-easy .fje-detail{background:var(--bg);padding:6px 12px;height:150px;overflow:auto}
.fj-easy.up .fje-detail{position:absolute;bottom:100%;left:-1px;right:-1px;border-radius:6px 6px 0 0}
.fj-easy table{width:100%;border-collapse:collapse;table-layout:fixed;color:var(--fg);font:inherit;font-size:13px}
.fj-easy :is(th,td){padding:0;height:21px;text-align:center;background:none;border:0;border-bottom:1px solid var(--line)}
.fj-easy th{color:var(--dim);font-weight:600}
.fj-easy tr>:first-child{text-align:left}
.fj-easy tr>:last-child{background:var(--cell);color:var(--gold);font-weight:800}
.fj-easy .fje-race{display:flex;gap:9px;align-items:center;height:32px;font-size:14px}
.fj-easy .fje-race i{flex:1;min-width:40px;height:7px;background:var(--cell);border-radius:4px;overflow:hidden}
.fj-easy .fje-race i:before{display:block;content:"";height:100%;width:var(--pct);background:var(--gold)}
.fj-easy.mini>:not(.fje-head,.fje-hero),.fj-easy.mini .fje-cap,.fj-easy.mini small+small,.fj-easy.line>:not(.fje-head),.fj-easy.line .fje-head>:not([data-fj-fold]){display:none}
.fj-easy.mini .fje-hero{height:64px;padding-left:74px}
.fj-easy.mini .fje-ring{top:6px;height:52px;width:52px}
.fj-easy.mini .fje-photo{font-size:18px}
.fj-easy.line .fje-head:before{content:attr(data-caption);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-right:auto}
.fj-easy.line .fje-head{border-radius:6px}
@media(max-width:460px){.fj-easy :is(.fje-how,.fje-rec){font-size:13px}.fj-easy .fje-name{font-size:21px}}
@media(max-width:400px){.fj-easy .fje-stats{font-size:13px}}
`;

  function easySetting(key, value) {
    try {
      const k='yagobi.fj.'+key;
      if (value===undefined) return localStorage.getItem(k);
      localStorage.setItem(k,value);
    } catch (_) { /* non-persistent web view */ }
  }

  function easyDetails({matches, race}) {
    const rows=[['골','g'],['슈팅','sh'],['xG','xg',2],['평점','r',1]];
    const columns=matches.map((_,i)=>matches.length-i-1);
    const cell=(v,n)=>Number.isFinite(v)?v.toFixed(n||0):'—';
    let html='<table aria-label="최근 경기"><thead><tr><th>최근 경기</th>'+
      columns.map(n=>'<th>'+(n>1?n+'전':n?'직전':'오늘')+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(([title,key,n])=>'<tr><th scope="row">'+title+'</th>'+
        matches.map(m=>'<td>'+cell(m[key],n)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
    if (race) html+='<div class="fje-race"><span>'+esc(race.left)+'</span><i style="--pct:'+
      Math.max(0,Math.min(100,100*race.pct))+'%"></i><span>'+esc(race.right)+'</span></div>';
    return html;
  }

  // Bind only to mounted goal cards. The host inserts the returned HTML when
  // the goal is released and can replace the whole node for a VAR correction.
  function easyOn() {
    if (typeof document==='undefined') return;
    if (!document.getElementById('fj-easy-css')) {
      const style=document.createElement('style');
      style.id='fj-easy-css'; style.textContent=easyCSS;
      document.head.appendChild(style);
    }
    if (!window.HTMLElement || !window.customElements || window.customElements.get('yg-fj-card')) return;
    window.customElements.define('yg-fj-card', class extends window.HTMLElement {
      connectedCallback() {
        // Wait until the parser has supplied the children as well as the host.
        queueMicrotask(()=>{
          if (!this.isConnected || this.events) return;
          this.events=new AbortController();
          const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:this.events.signal});
          // The host may supply the photo after mount. Failed images reveal the shirt.
          this.addEventListener('error',ev=>{
            if (ev.target.matches?.('.fje-photo img')) ev.target.hidden=true;
          },{capture:true,signal:this.events.signal});
          this.more=this.querySelector('[data-fj-more]');
          this.closedText ??= this.more.innerHTML;
          this.head=this.querySelector('.fje-head');
          this.fold=this.querySelector('[data-fj-fold]');
          this.mode=this.querySelector('[data-fj-mode]');
          const r=this.getBoundingClientRect();
          const pos=(easySetting('pos')||'').split(',').map(Number);
          this.sync(pos.length===2 && pos.every(Number.isFinite)?{left:pos[0],top:pos[1]}:r);
          on(this,'click',ev=>{
            const button=ev.target.closest('button');
            if (!button) return;
            ev.stopPropagation();
            clearTimeout(this.timer);
            if (button===this.more) this.show(!this.open,true);
            else if (button===this.mode || button===this.fold) {
              const key=button===this.mode?'mini':'line';
              const anchor=this.getBoundingClientRect();
              easySetting(key,this.classList.toggle(key)?'1':'0');
              this.sync(anchor);
            }
          });
          on(this,'pointerenter',ev=>{
            clearTimeout(this.timer);
            if (ev.pointerType!=='touch' && this.full && !this.open)
              this.timer=setTimeout(()=>this.show(true),600);
          });
          on(this,'pointerleave',()=>{
            clearTimeout(this.timer);
            if (this.open) this.timer=setTimeout(()=>this.show(false),3000);
          });
          on(window,'keydown',ev=>{
            if (ev.key==='Escape' && this.open && (this.matches(':hover') || this.contains(document.activeElement)))
              this.show(false,true);
          });
          on(window,'resize',()=>this.show(this.open));
          on(this.head,'pointerdown',ev=>{
            if (ev.button!==0 || !ev.isPrimary || ev.target.closest('button')) return;
            clearTimeout(this.timer);
            const rect=this.getBoundingClientRect();
            this.drag={id:ev.pointerId,x:ev.clientX-rect.left,y:ev.clientY-rect.top};
            this.head.setPointerCapture(ev.pointerId);
          });
          on(this.head,'pointermove',ev=>{
            if (this.drag?.id===ev.pointerId)
              this.place(ev.clientX-this.drag.x,ev.clientY-this.drag.y);
          });
          on(this.head,'lostpointercapture',ev=>{
            if (this.drag?.id!==ev.pointerId) return;
            this.drag=null;
            const {left,top}=this.getBoundingClientRect();
            easySetting('pos',Math.round(left)+','+Math.round(top));
          });
        });
      }
      disconnectedCallback() {
        clearTimeout(this.timer);
        this.events?.abort(); this.events=this.drag=null;
      }
      get full() { return !this.matches('.line,.mini'); }
      sync(anchor) {
        const line=this.classList.contains('line');
        this.fold.textContent=line?'+':'−';
        this.fold.setAttribute('aria-label',line?'카드 펼치기':'한 줄로 접기');
        this.mode.textContent=this.classList.contains('mini')?'크게':'작게';
        this.show(false,false,anchor);
        if (this.full && easySetting('detail')==='1') this.show(true);
      }
      place(left,top) {
        const r=this.getBoundingClientRect();
        const extra=this.classList.contains('up')?this.panel.offsetHeight:0;
        this.dx=(this.dx||0)+Math.max(0,Math.min(left,window.innerWidth-r.width))-r.left;
        this.dy=(this.dy||0)+Math.max(extra,Math.min(top,window.innerHeight-r.height))-r.top;
        this.style.transform='translate('+this.dx+'px,'+this.dy+'px)';
      }
      show(open,remember=false,anchor=this.getBoundingClientRect()) {
        clearTimeout(this.timer);
        this.open=open && this.full;
        if (remember) easySetting('detail',this.open?'1':'0');
        // Measure against the closed body. Even a bottom-anchored host must
        // keep the same header coordinates as the details change height.
        if (this.panel) this.panel.hidden=true;
        this.classList.remove('up');
        if (this.open) {
          const below=window.innerHeight-anchor.top-this.offsetHeight;
          if (!this.panel) {
            this.panel=document.createElement('div');
            this.panel.className='fje-detail';
            this.panel.innerHTML=easyDetails(JSON.parse(decodeURIComponent(this.dataset.recent)));
            this.more.before(this.panel);
          }
          const up=below<150 && anchor.top>below;
          this.classList.toggle('up',up);
          this.panel.style.maxHeight=Math.max(0,up?anchor.top:below)+'px';
          this.panel.hidden=false;
        }
        this.more.setAttribute('aria-expanded',String(this.open));
        this.more.innerHTML=this.open?'마우스를 떼면 3초 뒤 접힘<b>접기 ▴</b>':this.closedText;
        this.place(anchor.left,anchor.top);
      }
    });
  }

  // Keep the SCE1 evidence (including the three wire tiles) unchanged.
  function easyStats(card,season) {
    const [,team,third]=card.easy.tiles;
    const keep=text=>esc(text).replace(/ /g,'&nbsp;');
    const metric=(label,value)=>keep(label)+'&nbsp;<b>'+keep(value)+'</b>';
    const parts=[metric('시즌',season==null?'—':season+'골'),metric('팀 득점',team.value)];
    if (third.label==='오늘') {
      if (third.sub) {
        third.sub.split(' · ').forEach((item,i)=>{
          const split=item.lastIndexOf(' '), prefix=i?'':'오늘 ';
          parts.push(split>0?metric(prefix+item.slice(0,split),item.slice(split+1)):keep(prefix+item));
        });
      } else if (/^\d+골$/.test(third.value)) parts.push(metric('오늘',third.value));
    } else {
      const place=third.label==='리그 득점'?third.value:easyLeague(card).place;
      if (place && place!=='—') parts.push(metric('리그 득점',place));
    }
    return '<div class="fje-stats">'+parts.join(' · ')+'</div>';
  }

  function easyCard(card,skin,d={},sh={},compact=false) {
    if (!card?.easy) return '';
    easyOn();
    const e=card.easy, s=card.score, m=fjMatch(d,sh), h=H();
    const badge=(name,id,col,own)=>{
      const logo=id!=null && h.faceHtml?.(null,name,'fje-badge',id);
      if (logo) return logo;
      const fill=/^#[a-f0-9]{6}$/i.test(col)?col:own?'#a53939':'#355e89';
      return '<span class="fje-badge fje-crest" style="background:'+fill+'">'+esc(Array.from(String(name||''))[0])+'</span>';
    };
    const player=fjOne(d.squad,'name',cn(e.name));
    const img=!sh.photo && h.faceHtml?.(player?.id??null,card.who?.faceKey||e.name,'fje-img');
    const face=sh.photo?'<span data-fjface class="fje-img"></span>':/<img\b/i.test(img)?img:'';
    const fill=shirtFill(/^#[0-9a-f]{6}$/i.test(card.col)?card.col:goalColour(d,sh,m));
    const total=r7Count(card.wm) ?? (e.tiles[0].label==='시즌 골'?r7Count(e.tiles[0].value):null);
    const today=e.matches[e.matches.length-1]?.g;
    const season=total>0 && (today==null || total>=today)?total:null;
    const race=Number.isFinite(e.race?.pct) && e.race.pct>=0;
    const pct=race?Math.min(100,Math.round(e.race.pct*100)):season!=null?Math.min(100,season*10):null;
    const progress=pct==null?'':(race?'링 = 득점왕 1위까지 ':'시즌 10골까지 ')+pct+'%';
    const how=e.how.replace(/′ (?!·)/,'′ · ');
    const tags=e.tags.slice();
    if (e.ribbon) {
      if (!tags[1] && tags[0]?.includes('경기 ')) tags[1]=tags[0];
      tags[0]=({2:'멀티골',3:'해트트릭',4:'포트트릭'})[today] || '다득점';
    }
    if (!tags[0]) tags[0]='득점';
    const minute=sm2Time(s.min);
    const caption=[card.moment?.label||'득점',[minute && minute+'′',card.moment?.assistLead?card.moment.who:e.name].filter(Boolean).join(' ')].join(' · ');
    const recent=encodeURIComponent(JSON.stringify({matches:e.matches,race:e.race}));
    const theme=skin??easySetting('skin');
    const comp={'epl':'EPL','챔피언십':'챔피언십','리그원':'리그 원','리그투':'리그 투'}[compKey(s.comp)] || s.comp;
    const cls=compact?' mini':['mini','line'].filter(k=>easySetting(k)==='1').map(k=>' '+k).join('');
    return '<yg-fj-card class="fj-easy'+cls+'" data-skin="'+(/^[a-g]$/.test(theme)?theme:'')+'" data-recent="'+recent+'">'+
      '<div class="fje-head" data-caption="'+esc(caption).replace(/"/g,'&quot;')+'"><span>'+esc(comp)+'</span>'+
      (minute?'<strong>'+minute+'′</strong>':'')+'<span>'+esc(s.home)+'</span>'+
      badge(s.home,m.homeLogo??sh.homeLogo,m.hcol,s.side==='h')+'<b>'+esc(s.hs)+'–'+esc(s.as)+'</b>'+
      badge(s.away,m.awayLogo??sh.awayLogo,m.acol,s.side==='a')+'<span>'+esc(s.away)+'</span>'+
      '<button type="button" data-fj-mode>작게</button><button type="button" data-fj-fold aria-label="한 줄로 접기">−</button></div>'+
      (e.ribbon?'<div class="fje-ribbon">'+esc(e.ribbon)+'</div>':'')+
      '<div class="fje-hero"><div class="fje-ring"'+(pct==null?'':' style="--pct:'+pct+'%"')+'>'+
      '<div class="fje-photo" style="background-color:'+fill+'">'+esc(e.number||'—')+face+'</div></div>'+
      '<div class="fje-name">'+
      (e.number?'<b>#'+esc(e.number)+'</b> ':'')+esc(e.name)+'</div>'+
      '<div class="fje-how">'+(how?'<span>'+esc(how)+'</span>':'')+tags.map(t=>'<small>'+esc(t)+'</small>').join('')+'</div>'+
      (progress?'<div class="fje-cap">'+progress+'</div>':'')+'</div>'+
      '<div class="fje-rec">★ '+esc(e.record)+'</div>'+easyStats(card,season)+
      '<button type="button" class="fje-more" data-fj-more aria-expanded="false">최근 경기 표'+(e.race?' · 득점왕 경쟁':'')+'<b>자세히 ▾</b></button></yg-fj-card>';
  }
  // sce3-glass-v1 (jacob 12-22 "이것도 s1 s2 해바"): the goal-scorer card in the two web looks of the 정보판
  // (S1 방송 유리판 = w1, S2 유리 알약 = w2). Static markup for the click-through chat window: the main window
  // builds it from the same released card model and hands it over as a short lease (mod-infm.js relayScorerChat).
  const glassCSS =
    '#ovBoard .fjg,#ovBoard .fjg *{box-sizing:border-box}'+
    '#ovBoard .fjg{--gold:#f6b73c;color:#f4f6f9;font-variant-numeric:tabular-nums;text-align:left;word-break:keep-all}'+
    '#ovBoard .fjg :is(.fjg-n,.fjg-k,.fjg-sc span,.fjg-pill>small){min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
    '#ovBoard .fjg-ph{position:relative;flex:none;display:grid;place-items:center;overflow:hidden;border-radius:50%;color:#fff;font-weight:800}'+
    '#ovBoard .fjg-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background-color:inherit}'+
    '#ovBoard .fjg-ph :is(.initials,img[hidden]){display:none!important}'+
    '#ovBoard .fjg.s1{overflow:hidden;background:linear-gradient(rgba(18,20,27,.86),rgba(12,14,19,.86));backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-radius:14px;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 0 0 1px rgba(255,255,255,.08);animation:fjg-in .35s ease-out}'+
    '#ovBoard .fjg.s1.flat,#ovBoard .fjg.flat .fjg-pill{backdrop-filter:none;-webkit-backdrop-filter:none}'+
    '#ovBoard .fjg.s1.flat{background:linear-gradient(rgba(18,20,27,.95),rgba(12,14,19,.95))}'+
    '#ovBoard .fjg-rib{height:24px;padding:0 14px;font-size:13.5px;line-height:24px;font-weight:800;color:#111;background:var(--gold);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
    '#ovBoard .fjg.s1{width:100%;max-width:420px}'+
    '#ovBoard .fjg-top{position:relative;display:flex;align-items:center;gap:11px;padding:11px 14px 10px;overflow:hidden;border-bottom:3px solid var(--gold)}'+
    '#ovBoard .fjg-top:before{content:"";position:absolute;inset:0;background:linear-gradient(105deg,var(--club) 0,var(--club) 12%,transparent 78%);opacity:.85}'+
    '#ovBoard .fjg-top[data-n]:after{content:attr(data-n);position:absolute;right:28%;top:-16px;font-size:92px;line-height:1;font-weight:900;letter-spacing:-4px;color:#fff;opacity:.07}'+
    '#ovBoard .fjg-top>*{position:relative;z-index:1}'+
    '#ovBoard .s1 .fjg-ph{width:62px;height:62px;font-size:22px;box-shadow:0 0 0 3px var(--gold)}'+
    '#ovBoard .fjg-id{flex:1 1 0;min-width:0}'+
    '#ovBoard .fjg-k{font-size:12px;line-height:16px;font-weight:800;color:#ffe2a3}'+
    '#ovBoard .fjg-n{font-size:22px;line-height:27px;font-weight:800;letter-spacing:-.3px}'+
    '#ovBoard .fjg-n small{font-size:13px;color:#ffe2a3;margin-right:5px}'+
    '#ovBoard .fjg-how{font-size:12px;line-height:16px;font-weight:600;color:#e9edf2;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
    '#ovBoard .fjg-sc{flex:none;max-width:30%;text-align:right}'+
    '#ovBoard .fjg-sc b{display:block;font-size:21px;line-height:25px}'+
    '#ovBoard .fjg-sc span{display:block;font-size:11px;line-height:14px;font-weight:600;color:#d5dbe3}'+
    '#ovBoard .fjg-rec{display:flex;align-items:center;gap:8px;padding:7px 14px;font-size:14px;line-height:19px;font-weight:800;color:var(--gold);background:linear-gradient(90deg,rgba(246,183,60,.18),transparent)}'+
    '#ovBoard .fjg-rec span{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
    '#ovBoard .fjg-rec small{flex:none;font-size:11px;font-weight:600;color:#aab3c0}'+
    '#ovBoard .fjg-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px 10px}'+
    '#ovBoard .fjg-tiles div{min-width:0;padding:7px 3px 6px;text-align:center;border-radius:9px;background:rgba(255,255,255,.06)}'+
    '#ovBoard .fjg-tiles .hl{background:rgba(246,183,60,.14);box-shadow:inset 0 0 0 1px rgba(246,183,60,.4)}'+
    '#ovBoard .fjg-tiles .hl b{color:var(--gold)}'+
    '#ovBoard .fjg-tiles :is(b,span,em){display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
    '#ovBoard .fjg-tiles b{font-size:21px;line-height:25px;font-weight:800}'+
    '#ovBoard .fjg-tiles span{font-size:11.5px;line-height:15px;font-weight:600;color:#aab3c0}'+
    '#ovBoard .fjg-tiles em{font-style:normal;font-size:10.5px;line-height:14px;color:#8f99a8}'+
    '#ovBoard .fjg-sec{padding:8px 14px 9px;border-top:1px solid rgba(255,255,255,.08)}'+
    '#ovBoard .fjg-sec h4{display:flex;justify-content:space-between;gap:8px;margin:0 0 5px;font-size:11px;line-height:15px;font-weight:700;color:#8f99a8;white-space:nowrap}'+
    '#ovBoard .fjg-sec h4 b{color:#e8ecf2}'+
    '#ovBoard .fjg-row{display:flex;align-items:center;gap:8px;height:21px;padding:0 5px;border-radius:5px;font-size:12px;line-height:21px}'+
    '#ovBoard .fjg-row i{flex:none;width:14px;font-style:normal;color:#8f99a8}'+
    '#ovBoard .fjg-row span{flex:1 1 0;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}'+
    '#ovBoard .fjg-row small{margin-left:5px;font-size:10.5px;color:#8f99a8}'+
    '#ovBoard .fjg-row u{flex:none;width:40%;height:6px;border-radius:3px;background:none}'+
    '#ovBoard .fjg-row s{display:block;height:100%;border-radius:3px;background:rgba(255,255,255,.24)}'+
    '#ovBoard .fjg-row b{flex:none;width:22px;text-align:right;font-weight:800}'+
    '#ovBoard .fjg-row.me{background:rgba(246,183,60,.1);color:var(--gold);font-weight:800}'+
    '#ovBoard .fjg-row.me :is(i,small){color:var(--gold)}'+
    '#ovBoard .fjg-row.me s{background:var(--gold)}'+
    '#ovBoard .fjg-form svg{display:block;width:100%;height:auto}'+
    '#ovBoard .fjg-form text{font-family:inherit;text-anchor:middle}'+
    '#ovBoard .fjg-form text.v{font-size:11px;font-weight:800;fill:#fff}'+
    '#ovBoard .fjg-form text.l{font-size:10.5px;fill:#8f99a8}'+
    '#ovBoard .fjg-form text.on{fill:#f6b73c}'+
    '#ovBoard .fjg-chips{display:flex;gap:5px}'+
    '#ovBoard .fjg-chips i{position:relative;flex:1 1 0;border-radius:5px;background:#2d6a8f;color:#fff;font-style:normal;font-size:12.5px;line-height:22px;font-weight:800;text-align:center}'+
    '#ovBoard .fjg-chips i.on{background:var(--gold);color:#111}'+
    '#ovBoard .fjg-chips i[data-g]:after{content:attr(data-g);position:absolute;right:-4px;top:-7px;min-width:14px;height:14px;border-radius:7px;background:#fff;color:#111;font-size:10px;line-height:14px;font-weight:900}'+
    '#ovBoard .fjg-how{display:flex;align-items:center;gap:5px}'+
    '#ovBoard .fjg-how>span{min-width:0;overflow:hidden;text-overflow:ellipsis}'+
    '#ovBoard .fjg-how>span.k{flex:none}'+
    '#ovBoard .fjg-ic{flex:none;display:grid;place-items:center;width:18px;height:18px;border-radius:5px;background:rgba(255,255,255,.16)}'+
    '#ovBoard .fjg-ic svg{width:13px;height:13px;fill:none;stroke:#fff;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}'+
    '#ovBoard .fjg-ic svg .f{fill:#fff;stroke:none}'+
    '#ovBoard .fjg-av{position:relative;flex:none;width:18px;height:18px;margin-left:3px;border-radius:50%;overflow:hidden;background:#3a4656;box-shadow:0 0 0 1.5px rgba(255,255,255,.55)}'+
    '#ovBoard .fjg-av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'+
    '#ovBoard .fjg-av :is(.initials,img[hidden]){display:none!important}'+
    '#ovBoard .fjg-row>em{flex:none;margin-left:-3px;font-style:normal;font-size:10.5px;font-weight:800;color:#7ee0a1}'+
    '#ovBoard .fjg-row>em.dn{color:#ff8a8a}'+
    '#ovBoard .fjg-row.mv{animation:fjg-mv .5s ease-out .45s both}'+
    '#ovBoard .fjg-tiles b.fjg-cnt{position:relative}'+
    '#ovBoard .fjg-cnt i{display:block;font-style:normal;animation:fjg-ci .45s ease-out .5s both}'+
    '#ovBoard .fjg-cnt i:first-child{position:absolute;left:0;right:0;top:0;color:#f4f6f9;animation-name:fjg-co}'+
    '#ovBoard .fjg-tiles .hl.fl{animation:fjg-fl 1.3s ease-out .5s both}'+
    '#ovBoard .fjg.s1.big{box-shadow:inset 0 0 0 2px var(--gold);animation:fjg-in .35s ease-out,fjg-big 1.5s ease-out .35s both}'+
    '#ovBoard .fjg-tl{position:relative;height:8px;margin:14px 9px 16px;border-radius:4px;background:rgba(255,255,255,.12)}'+
    '#ovBoard .fjg-tl i{position:absolute;top:-6px;width:20px;height:20px;margin-left:-10px;border-radius:50%;background:var(--gold);color:#111;font-style:normal;font-size:9.5px;line-height:20px;font-weight:900;text-align:center}'+
    '#ovBoard .fjg-tl u{position:absolute;top:-3px;width:1px;height:14px;background:rgba(255,255,255,.35)}'+
    '#ovBoard .fjg-tl small{position:absolute;top:13px;font-size:9.5px;line-height:12px;color:#8f99a8;transform:translateX(-50%)}'+
    '#ovBoard .fjg-today{display:none}'+
    '#ovBoard .fjg-today>div{flex:1 1 0;min-width:0}'+
    '#ovBoard .fjg-today>div+div{padding-left:14px;border-left:1px solid rgba(255,255,255,.08)}'+
    '#ovBoard .fjg-today p{margin:0;font-size:24px;line-height:26px;font-weight:800}'+
    '#ovBoard .fjg-today p small{margin-left:5px;font-size:11px;font-weight:600;color:#aab3c0}'+
    '#ovBoard .fjg-today em{display:block;margin-top:5px;font-style:normal;font-size:10.5px;line-height:14px;color:#8f99a8}'+
    '#ovBoard .fjg-dots{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}'+
    '#ovBoard .fjg-dots i{width:15px;height:15px;border-radius:50%;border:2px solid rgba(255,255,255,.35)}'+
    '#ovBoard .fjg-dots i.t{border-color:#4aa3d8;background:rgba(74,163,216,.3)}'+
    '#ovBoard .fjg-dots i.g{border-color:var(--gold);background:var(--gold)}'+
    '#ovBoard .fjg-xg{position:relative;height:8px;margin-top:8px;border-radius:4px;background:rgba(255,255,255,.1)}'+
    '#ovBoard .fjg-xg s{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:#4aa3d8}'+
    '#ovBoard .fjg-xg u{position:absolute;top:-3px;width:3px;height:14px;margin-left:-3px;border-radius:2px;background:var(--gold)}'+
    // 가로 풀 패널: the stage window gives the card its own spot and lets it set the width (up to 700 px).
    'html.ovstage #ovBoard .fjg.s1{width:680px;max-width:none;background:linear-gradient(rgba(18,20,27,.96),rgba(12,14,19,.96));backdrop-filter:none;-webkit-backdrop-filter:none}'+
    'html.ovstage #ovBoard .fjg-top[data-n]:after{right:36%}'+
    'html.ovstage #ovBoard .fjg-sc{max-width:24%}'+
    'html.ovstage #ovBoard .fjg-body{display:flex}'+
    'html.ovstage #ovBoard .fjg-l{flex:none;width:346px}'+
    'html.ovstage #ovBoard .fjg-l:only-child{flex:1 1 0}'+
    'html.ovstage #ovBoard .fjg-r{flex:1 1 0;min-width:0;border-left:1px solid rgba(255,255,255,.08)}'+
    'html.ovstage #ovBoard .fjg-r>.fjg-sec:first-child{border-top:0}'+
    'html.ovstage #ovBoard .fjg-today{display:flex;gap:14px}'+
    // The wide shape marks today's goals on a 90-minute strip, so the ribbon drops its copy of the minutes.
    'html.ovstage #ovBoard .fjg:has(.fjg-tl) .fjg-rt{display:none}'+
    // The wide shape draws today's shots and xG itself, so the rating tile drops its copy of them.
    'html.ovstage #ovBoard .fjg-l:has(.fjg-today) .fjg-tiles em.td{display:none}'+
    '#ovBoard .fjg.s2{display:flex;flex-direction:column;align-items:flex-start;gap:6px;animation:fjg-in .35s ease-out}'+
    '#ovBoard .fjg-pill{display:flex;align-items:center;gap:9px;max-width:100%;height:46px;padding:0 16px 0 5px;border-radius:23px;background:rgba(255,255,255,.14);backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3);box-shadow:inset 0 0 0 1px rgba(255,255,255,.26);font-size:14.5px;line-height:20px;white-space:nowrap}'+
    '#ovBoard .fjg.flat .fjg-pill{background:rgba(24,34,30,.9)}'+
    '#ovBoard .fjg-pill .fjg-ph{width:36px;height:36px;font-size:14px;box-shadow:0 0 0 2px var(--gold)}'+
    '#ovBoard .fjg-pill>b{flex:none;font-weight:800;max-width:46%;overflow:hidden;text-overflow:ellipsis}'+
    '#ovBoard .fjg-pill>b.g{color:var(--gold)}'+
    '#ovBoard .fjg-pill>small{flex:0 1 auto;font-size:12px;color:#e3e9e5}'+
    '#ovBoard .fjg-pill.sm{height:36px;padding:0 16px;gap:7px;overflow:hidden}'+
    '#ovBoard .fjg-pill.sm b{flex:none;max-width:none;font-size:20px;font-weight:300}'+
    '#ovBoard .fjg-pill.sm small{flex:none;font-size:11.5px;margin-right:5px;color:#dbe3de}'+
    '#ovBoard .fjg-pill.fjg-p3 small{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;margin-right:0}'+
    '#ovBoard .fjg-pill.fjg-p3 b{font-size:14px;font-weight:800}'+
    '@keyframes fjg-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}'+
    // sce5: every extra motion plays once and ends on the plain card.
    '@keyframes fjg-mv{from{transform:translateY(21px)}to{transform:none}}'+
    '@keyframes fjg-co{from{opacity:1;transform:none}to{opacity:0;transform:translateY(-100%)}}'+
    '@keyframes fjg-ci{from{opacity:0;transform:translateY(100%)}to{opacity:1;transform:none}}'+
    '@keyframes fjg-fl{from{box-shadow:inset 0 0 0 2px #f6b73c,inset 0 0 22px rgba(246,183,60,.75)}to{box-shadow:inset 0 0 0 1px rgba(246,183,60,.4)}}'+
    '@keyframes fjg-big{from{box-shadow:inset 0 0 0 3px #f6b73c,inset 0 0 34px rgba(246,183,60,.6)}to{box-shadow:inset 0 0 0 2px #f6b73c}}'+
    '@media(prefers-reduced-motion:reduce){#ovBoard .fjg,#ovBoard .fjg *{animation:none!important}}';
  function glass(card,look,d={},sh={}) {
    if (!card?.easy || !card.score) return '';
    const e=card.easy, s=card.score, m=fjMatch(d,sh), h=H();
    const player=fjOne(d.squad,'name',cn(e.name));
    const img=h.faceHtml?.(player?.id??null,card.who?.faceKey||e.name,'fjg-img');
    const fill=shirtFill(/^#[0-9a-f]{6}$/i.test(card.col)?card.col:goalColour(d,sh,m));
    const photo='<div class="fjg-ph" style="background-color:'+fill+'">'+esc(e.number||'')+(/<img\b/i.test(img)?img:'')+'</div>';
    const last=e.matches[e.matches.length-1] || {}, today=last.g;
    const tag=e.ribbon?({2:'멀티골',3:'해트트릭',4:'포트트릭'})[today] || '다득점':e.tags[0] || '득점';
    const minute=sm2Time(s.min), when=(minute?minute+'′':'');
    const num=(v,n)=>Number.isFinite(v)?v.toFixed(n):'';
    const flat=easySetting('glassflat')==='1'?' flat':'';
    if (look==='w2' || look==='s2') {
      const how2=String(e.how||'').replace(/^\s*\d+(\+\d+)?′\s*(·\s*)?/,'').trim(), place=easyLeague(card).place || '';
      const bits=e.tiles.slice(0,2).filter(t=>t.value && t.value!=='—').map(t=>'<b>'+esc(t.value)+'</b><small>'+esc(t.label)+'</small>');
      if (num(last.r,1)) bits.push('<b>'+num(last.r,1)+'</b><small>평점</small>');
      // The chat column can be 340 px: xG is the first to go when the two wire tiles are long.
      if (last.xg>0 && fjUnits(e.tiles.slice(0,2).map(t=>t.value).join(''))<=6) bits.push('<b>'+num(last.xg,2)+'</b><small>xG</small>');
      return '<div class="fjg s2'+flat+'"><div class="fjg-pill">'+photo+(when?'<b class="g">'+when+'</b>':'')+'<b>'+esc(fjHelper(e.name))+'</b>'+
        '<small>'+(e.ribbon?esc(e.ribbon):esc(tag)+' · ★ '+esc(e.record))+'</small></div>'+
        (bits.length?'<div class="fjg-pill sm">'+bits.join('')+'</div>':'')+
        (how2 || place?'<div class="fjg-pill sm fjg-p3">'+(how2?'<small>'+esc(how2)+'</small>':'')+(place?'<small>'+(how2?'· ':'')+'리그 득점</small><b>'+esc(place)+'</b>':'')+'</div>':'')+'</div>';
    }
    // sce4-panel-v1 (jacob 12-22 "카드 좀더 키워도 괜찮으니까 정보 여러가지 더" + "그래프나 디자인적으로도",
    // picked 가로 풀 + 세로 기본): one markup, two shapes. In the chat column it reads top to bottom (세로 기본);
    // in the stage window (html.ovstage, own spot under the scoreboard) it becomes two columns and adds today's
    // shots and xG (가로 풀 패널). A block without data is left out, so a thin record gives a short card.
    const how=String(e.how||'').replace(/^\s*\d+(\+\d+)?′\s*(·\s*)?/,'').trim();
    const comp={'epl':'EPL','챔피언십':'챔피언십','리그원':'리그 원','리그투':'리그 투'}[compKey(s.comp)] || s.comp || '';
    // League scorers: the leader, then the rows around the scorer (FM's board holds the top 30 only).
    const board=card.rank?.cup?[]:list(card.rank?.g).filter(r=>r && fjName(r.n) && !/[?？]/.test(r.n) && r.v>0);
    const meAt=board.findIndex(r=>r.me && !(parseInt(String(r.rk).replace(/^=/,''),10)>50));
    let rows=[];
    if (meAt>=0 && board.length>=2) {
      const from=Math.max(0,Math.min(meAt-1,board.length-3)), pick=new Set([0]);
      for (let i=from;i<board.length && pick.size<4;i++) pick.add(i);
      rows=[...pick].sort((x,y)=>x-y).map(i=>board[i]);
    }
    const top=rows.length?Math.max(...rows.map(r=>r.v)):0;
    // sce5 ①: this goal's move on the board, only when today's board already holds the goal.
    const up=e.rankLive && e.up>0?e.up|0:0, mine=meAt>=0?board[meAt].v:NaN;
    const rank=rows.length?'<div class="fjg-sec fjg-rank"><h4><span>'+esc(card.rank.league||'리그')+' 득점 순위</span></h4>'+
      rows.map(r=>'<div class="fjg-row'+(r.me?' me'+(up?' mv':''):'')+'"><i>'+esc(String(r.rk).replace(/^=/,''))+'</i><span>'+esc(ln(r.n))+
        (r.team?'<small>'+esc(r.team)+'</small>':'')+'</span>'+(r.me?(up?'<em>▲'+up+'</em>':''):e.rankLive && r.v===mine-1?'<em class="dn">▼1</em>':'')+'<u><s style="width:'+Math.round(100*r.v/top)+'%"></s></u><b>'+(+r.v)+'</b></div>').join('')+'</div>':'';
    // With the board on the card, the third tile is free for today's rating.
    const tiles=e.tiles.slice(0,3).map(t=>({...t}));
    const third=tiles[2], rating=num(last.r,1);
    if (third && rating && (third.label==='오늘' || ((rank || +(/(\d+)위/.exec(third.value)||[])[1]>50) && /^(리그 득점|득점왕까지|리그 골)$/.test(third.label)))) {
      if (rank && third.label!=='오늘') tiles.gap=third.label==='득점왕까지'?'1위와 '+third.value:third.sub;
      tiles[2]={label:'오늘 평점',value:rating,today:true,sub:Number.isFinite(last.sh) && last.sh>0?'슈팅 '+last.sh+(last.xg>0?' · xG '+num(last.xg,2):''):''};
    }
    // sce5 ⑨: a tile with nothing to say is left out. ④: the season count rolls from the old number once.
    const shown=tiles.filter(t=>t && t.value && t.value!=='—');
    const roll=t=>t.label==='시즌 골' && /^[1-9]\d*$/.test(t.value);
    const tileHtml=shown.length?'<div class="fjg-tiles"'+(shown.length<3?' style="grid-template-columns:repeat('+shown.length+',minmax(0,1fr))"':'')+'>'+
      shown.map((t,i)=>'<div'+(i?'':' class="hl'+(roll(t)?' fl':'')+'"')+'>'+(!i && roll(t)?'<b class="fjg-cnt"><i>'+(t.value-1)+'</i><i>'+esc(t.value)+'</i></b>':'<b>'+esc(t.value)+'</b>')+
      '<span>'+esc(t.label)+'</span>'+(t.sub?'<em'+(t.today?' class="td"':'')+'>'+esc(t.sub)+'</em>':'')+'</div>').join('')+'</div>':'';
    // Recent form: a rating line with the goals under it; two or fewer rated games fall back to chips.
    const games=e.matches, ratedN=games.filter(x=>Number.isFinite(x.r) && x.r>0), goals=games.reduce((v,x)=>v+(x.g>0?x.g:0),0);
    const label=i=>{ const n=games.length-1-i; return n>1?n+'전':n?'직전':'오늘'; };
    let form='';
    if (games.length>=2 && ratedN.length>=2) {
      const head='<h4><span>최근 '+games.length+'경기 평점과 골</span><b>'+(goals?goals+'골 · ':'')+'평균 '+(ratedN.reduce((v,x)=>v+x.r,0)/ratedN.length).toFixed(1)+'</b></h4>';
      if (ratedN.length>=3) {
        const lo=Math.min(...ratedN.map(x=>x.r)), hi=Math.max(...ratedN.map(x=>x.r)), span=Math.max(.6,hi-lo);
        const W=372, x=i=>Math.round(34+i*(W-68)/(games.length-1)), y=r=>Math.round(58-34*(r-lo)/span);
        const pts=games.map((g,i)=>Number.isFinite(g.r) && g.r>0?[x(i),y(g.r),g,i]:null).filter(Boolean);
        const line=pts.map(q=>q[0]+','+q[1]).join(' ');
        form='<div class="fjg-sec fjg-form">'+head+'<svg viewBox="0 0 '+W+' 82" preserveAspectRatio="xMidYMid meet">'+
          '<line x1="0" y1="64" x2="'+W+'" y2="64" stroke="rgba(255,255,255,.1)"/>'+
          '<polygon fill="rgba(74,163,216,.16)" points="'+line+' '+pts[pts.length-1][0]+',64 '+pts[0][0]+',64"/>'+
          '<polyline fill="none" stroke="#4aa3d8" stroke-width="2.5" stroke-linejoin="round" points="'+line+'"/>'+
          pts.map(q=>{ const now=q[3]===games.length-1; return '<circle cx="'+q[0]+'" cy="'+q[1]+'" r="'+(now?5.5:4)+'" fill="'+(now?'#f6b73c':'#4aa3d8')+'"/>'+
            '<text x="'+q[0]+'" y="'+(q[1]-9)+'" class="v'+(now?' on':'')+'">'+q[2].r.toFixed(1)+'</text>'; }).join('')+
          games.map((g,i)=>'<text x="'+x(i)+'" y="78" class="l'+(i===games.length-1?' on':'')+'">'+label(i)+(g.g>0?' '+'⚽'.repeat(Math.min(3,g.g)):'')+'</text>').join('')+
          '</svg></div>';
      } else form='<div class="fjg-sec fjg-form">'+head+'<div class="fjg-chips">'+games.map((g,i)=>'<i'+(i===games.length-1?' class="on"':'')+
        (g.g>0?' data-g="'+(+g.g)+'"':'')+'>'+(Number.isFinite(g.r) && g.r>0?g.r.toFixed(1):'–')+'</i>').join('')+'</div></div>';
    }
    // Today (wide shape only): one dot per shot (goal / on target / off), and xG against the goals scored.
    const G=card.graphs || {}, shots=r7Count(G.shots), on=r7Count(G.onTarget), xg=Number.isFinite(G.xg)?G.xg:null;
    let todayHtml='';
    // sce5 ⑤: two or more goals today → their minutes on a 90-minute strip, in the place of the shot dots.
    const mins=(/오늘 ((?:\d+(?:\+\d+)?′\s*)+)$/.exec(e.ribbon||'')||[])[1]?.match(/\d+(?:\+\d+)?/g) || [];
    if (mins.length>=2 && mins.length===today) {
      const full=mins.some(t=>parseInt(t,10)>90)?120:90;
      todayHtml+='<div><h4><span>오늘 '+today+'골</span><b>'+esc(tag)+'</b></h4><div class="fjg-tl"><u style="left:'+Math.round(4500/full)+'%"></u>'+
        mins.map(t=>'<i style="left:'+Math.round(100*Math.min(parseInt(t,10),full)/full)+'%">'+parseInt(t,10)+'</i>').join('')+
        '<small style="left:0">0</small><small style="left:'+Math.round(4500/full)+'%">45</small><small style="left:100%">'+full+'</small></div></div>';
    } else if (shots>0 && shots>=today && today>0 && shots<=12) {
      const onT=on!=null && on>=today && on<=shots?on:null;
      const dots=Array.from({length:shots},(_,i)=>'<i class="'+(i<today?'g':onT!=null && i<onT?'t':'')+'"></i>').join('');
      todayHtml+='<div><h4><span>오늘 슈팅</span></h4><p><b>'+shots+'</b>'+(onT!=null?'<small>유효 '+onT+'</small>':'')+'</p><div class="fjg-dots">'+dots+'</div></div>';
    }
    if (xg!=null && xg>0 && today>0) {
      const scale=Math.max(today,xg)*1.05, diff=today-xg;
      todayHtml+='<div><h4><span>오늘 xG</span><b>'+today+'골</b></h4><p><b>'+xg.toFixed(2)+'</b></p><div class="fjg-xg"><s style="width:'+Math.round(100*xg/scale)+'%"></s>'+
        '<u style="left:'+Math.round(100*today/scale)+'%"></u></div><em>'+(Math.abs(diff)<.05?'기대만큼 넣음':'기대보다 '+Math.abs(diff).toFixed(2)+'골 '+(diff>0?'더 넣음':'덜 넣음'))+'</em></div>';
    }
    if (todayHtml) todayHtml='<div class="fjg-sec fjg-today">'+todayHtml+'</div>';
    // sce5 ③: the kind of goal as a small drawing and the assister's face, in the same one line.
    const ICON={pk:'<path d="M2 11V3h10v8"/><circle class="f" cx="7" cy="9.6" r="1.4"/>',fk:'<path d="M2 10c2-8 8-8 10-3"/><path d="M5 12V9M7.5 12V9M10 12V9"/>',
      head:'<circle cx="5.2" cy="9" r="3.3"/><circle class="f" cx="10.6" cy="3.6" r="2"/>',far:'<path d="M2 12L11.5 2.5M11.5 2.5H7M11.5 2.5V7"/>',
      foot:'<path d="M4 2v6.5l4.5 1.6 3 .6V12H2V2z"/>'};
    const parts=how.split(' · '), helpAt=parts.findIndex(t=>/^도움 /.test(t)), kindText=parts.filter((t,i)=>i!==helpAt).join(' · ');
    const icon=/PK/.test(kindText)?'pk':/프리킥/.test(kindText)?'fk':/헤더/.test(kindText)?'head':/중거리/.test(kindText)?'far':/발/.test(kindText)?'foot':'';
    const helper=helpAt>=0 && card.ast?.name?fjOne(d.squad,'name',cn(card.ast.name)):null;
    const helpImg=helpAt>=0 && card.ast?.name?h.faceHtml?.(helper?.id??null,card.ast.name,'fjg-img'):'';
    const howHtml=how?'<div class="fjg-how">'+(icon?'<i class="fjg-ic"><svg viewBox="0 0 14 14">'+ICON[icon]+'</svg></i>':'')+
      (kindText?'<span class="k">'+esc(kindText)+'</span>':'')+(helpAt>=0?(/<img\b/i.test(helpImg)?'<i class="fjg-av">'+helpImg+'</i>':'')+'<span>'+esc(parts[helpAt])+'</span>':'')+'</div>':'';
    const ribAt=(e.ribbon||'').indexOf(' · 오늘 ');
    const ribHtml=!e.ribbon?'':ribAt<0?esc(e.ribbon):esc(e.ribbon.slice(0,ribAt))+'<span class="fjg-rt">'+esc(e.ribbon.slice(ribAt))+'</span>';
    // sce5 ⑩: a big moment lights the frame once.
    const big=today>=3 || /극장골|역전골|해트트릭|포트트릭|구단 통산 (50|100)골|^시즌 (10|15|20|30)호 골|이정표/.test(e.record||'');
    if (tiles.gap && rank) rows.gap=tiles.gap;
    const rankHtml=rows.gap?rank.replace('</span></h4>','</span><b>'+esc(rows.gap)+'</b></h4>'):rank;
    return '<div class="fjg s1'+(big?' big':'')+flat+'" style="--club:'+fill+'">'+(e.ribbon?'<div class="fjg-rib">'+ribHtml+'</div>':'')+
      '<div class="fjg-top"'+(e.number?' data-n="'+esc(e.number)+'"':'')+'>'+photo+'<div class="fjg-id"><div class="fjg-k">'+[when,esc(tag)].filter(Boolean).join(' · ')+'</div>'+
      '<div class="fjg-n">'+(e.number?'<small>#'+esc(e.number)+'</small>':'')+esc(fjHelper(e.name))+'</div>'+
      howHtml+'</div>'+
      '<div class="fjg-sc"><b>'+esc(s.hs)+'–'+esc(s.as)+'</b><span>'+esc(s.home)+' v '+esc(s.away)+'</span></div></div>'+
      '<div class="fjg-rec"><span>★ '+esc(e.record)+'</span>'+(comp?'<small>'+esc(comp)+'</small>':'')+'</div>'+
      '<div class="fjg-body"><div class="fjg-l">'+tileHtml+todayHtml+'</div>'+(rankHtml || form?'<div class="fjg-r">'+rankHtml+form+'</div>':'')+'</div></div>';
  }
  // lab-card-v1 (jacob 12-22 picked 'B 데이터 랩'; '선수카드도 더 그래픽업글', '골 넣으면 숫자올라가는거좋아'): the scorer card of the stage
  // window only. The chat column keeps glass(). Every fact comes from the same checked model; a row without a figure is left out.
  // fj-pane-v1 (jacob 12-23 18:45 KST picked 'B. 경기마다 한 칸', 18:48 '오 조타' with the three of the scoring race): under the card one box per match
  // (against whom, goals, rating, shots, xG; today outlined) and the race's three. It has its full height from the start, so the window's outline never moves.
  const paneCSS='#ovScorer .fjl .fl-c{position:relative}#ovScorer .fjl .fl-q{--a:#ffc84a;--o:#5b3a7a;--c:#35184f;--k:#cdb4e0;display:grid;gap:13px;padding:12px 18px 14px;border-top:2px solid var(--c)}'+
    '#ovScorer .fjl .fl-g{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}#ovScorer .fjl .fl-g>div{padding:8px 10px;background:var(--c);animation:fjqP .3s calc(.5s + var(--i)*.09s) cubic-bezier(.2,.8,.2,1) both}@keyframes fjqP{from{opacity:0;transform:translateY(10px)}}#ovScorer .fjl .fl-g .on{box-shadow:inset 0 0 0 2px var(--a)}'+
    '#ovScorer .fjl .fl-g span{display:block;font-size:14px;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ovScorer .fjl .fl-g span.ln{font-size:12.5px;letter-spacing:-.7px}#ovScorer .fjl .fl-g h6{display:flex;align-items:baseline;font-size:14px;font-weight:700;line-height:36px;color:var(--a)}#ovScorer .fjl .fl-g h6 b{margin-right:2px;font-size:30px;font-weight:900;letter-spacing:-1px}#ovScorer .fjl .fl-g h6.z{color:var(--k)}#ovScorer .fjl .fl-g h6 em{margin-left:auto;font-style:normal;color:var(--a)}'+
    '#ovScorer .fjl .fl-g p{display:flex;justify-content:space-between;font-size:14px;line-height:20px}#ovScorer .fjl .fl-g i{font-style:normal;font-weight:600;color:var(--k)}'+
    '#ovScorer .fjl .fl-k{display:grid;grid-template-columns:104px;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:14px;align-items:center}#ovScorer .fjl .fl-k h6{font-size:14px;font-weight:600;line-height:19px;color:var(--k);white-space:nowrap}#ovScorer .fjl .fl-k h6 em{display:block;font-size:16px;font-style:normal;font-weight:800;line-height:22px;letter-spacing:-.5px;color:var(--a);animation:fjqP .3s 1.6s both}'+
    '#ovScorer .fjl .fl-k p{display:flex;align-items:baseline;gap:7px;height:22px;font-size:20px;font-weight:900;line-height:22px}#ovScorer .fjl .fl-k p i{flex:none;font-size:16px;font-style:normal;color:var(--k)}#ovScorer .fjl .fl-k p span{flex:1 1 0;min-width:0;font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ovScorer .fjl .fl-k .on :is(p,i,span){color:var(--a)}'+
    '#ovScorer .fjl .fl-k s{display:block;height:8px;margin-top:5px;background:var(--c)}#ovScorer .fjl .fl-k s u{display:block;width:var(--w);height:8px;background:var(--o)}#ovScorer .fjl .fl-k .on s u{background:var(--a);animation:fjqW .7s 1.25s cubic-bezier(.2,.8,.2,1) both}@keyframes fjqW{from{width:var(--f)}}'+
    '#ovScorer .fjl .fl-k .rl{display:inline-block;height:22px;overflow:hidden;vertical-align:bottom}#ovScorer .fjl .fl-k .rl q{display:block;quotes:none;text-align:right;transform:translateY(-22px);animation:fjqU .5s 1.3s cubic-bezier(.2,.8,.2,1) both}@keyframes fjqU{from{transform:none}}#ovScorer .fjl.st .fl-q *{animation:none!important}';
  const labCSS='#ovScorer .fjl,#ovScorer .fjl *{box-sizing:border-box;margin:0;padding:0}'+
    '#ovScorer .fjl{position:relative;width:620px;overflow:hidden;border-radius:8px;background:#1d0a33;color:#fff;font-family:YgLatin,Pretendard,"Malgun Gothic",sans-serif;font-weight:700;letter-spacing:-.2px;text-align:left}'+
    '#ovScorer .fjl .fl-L{padding:14px 16px 12px 18px;width:412px;min-height:200px;display:flex;flex-direction:column;gap:10px}'+
    '#ovScorer .fjl .fl-t{display:flex;align-items:center;gap:9px;height:26px;font-size:15px;white-space:nowrap;color:#e5d3f3}'+
    '#ovScorer .fjl .fl-t>b{flex:none;padding:0 11px;font-size:14px;font-weight:800;line-height:26px;background:#ff4a86;color:#1d0a33}#ovScorer .fjl.big .fl-t>b{background:#ffc84a}'+
    '#ovScorer .fjl .fl-t>span{min-width:0;overflow:hidden;text-overflow:ellipsis}#ovScorer .fjl .fl-t>span:last-child:not(:nth-child(2)){flex:0 0 auto;max-width:62%}#ovScorer .fjl .fl-t>i{flex:none;position:relative;overflow:hidden;width:26px;height:26px;border-radius:50%;background:#4a2470}'+
    '#ovScorer .fjl .fl-h{display:flex;align-items:center;gap:16px;height:62px}'+
    '#ovScorer .fjl .fl-n{flex:none;display:flex;align-items:flex-end;height:62px;font-size:64px;font-weight:900;line-height:62px;letter-spacing:-3px}#ovScorer .fjl .fl-n small{padding-left:7px;font-size:15px;font-weight:700;line-height:19px;letter-spacing:-.3px;color:#ff9dbf;white-space:nowrap}#ovScorer .fjl .fl-n small.fl-pr{padding:0 8px 0 0}'+
    '#ovScorer .fjl .fl-o{display:inline-block;height:62px;overflow:hidden;vertical-align:top}#ovScorer .fjl .fl-o i{display:block;font-style:normal;transform:translateY(-62px);animation:fjlUp .7s .35s cubic-bezier(.2,.8,.2,1) both}#ovScorer .fjl.st .fl-o i{animation:none}@keyframes fjlUp{from{transform:translateY(0)}}'+
    '#ovScorer .fjl .fl-w{min-width:0;flex:1 1 0}#ovScorer .fjl .fl-w>b{display:block;font-size:24px;font-weight:800;line-height:30px;letter-spacing:-.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '#ovScorer .fjl .fl-w>b.ln{font-size:19px}'+
    '#ovScorer .fjl .fl-u{margin-top:2px;font-size:14px;line-height:21px;color:#e5d3f3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+
    '#ovScorer .fjl .fl-b{--a:#ffc84a;--o:#5b3a7a;--c:#35184f;--k:#cdb4e0;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;width:350px}#ovScorer .fjl .fl-b>div{display:flex;flex-direction:column;justify-content:space-between;height:112px;min-width:0;padding:9px 6px 9px 9px;background:var(--c)}'+
    '#ovScorer .fjl .fl-b span{font-size:13px;font-weight:600;line-height:16px;color:var(--k);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ovScorer .fjl .fl-b b{font-size:16px;font-weight:800;line-height:20px;letter-spacing:-.6px;white-space:nowrap}#ovScorer .fjl .fl-b b.s{font-size:14px}#ovScorer .fjl .fl-b em{font-style:normal}#ovScorer .fjl .fl-b span,#ovScorer .fjl .fl-b b,#ovScorer .fjl .fl-b>div>div{flex:none}'+
    '#ovScorer .fjl .fl-by{display:flex;align-items:center;gap:3px;height:42px}#ovScorer .fjl .fl-by svg,#ovScorer .fjl .fl-by i{flex:none;width:15px;height:15px}#ovScorer .fjl .fl-by i{border:2px solid var(--k);border-radius:50%;opacity:.6}#ovScorer .fjl .fl-bg{height:42px;font-size:29px;font-weight:900;line-height:42px;letter-spacing:-1.200px;white-space:nowrap;color:var(--a)}#ovScorer .fjl .fl-bg small{font-size:15px;letter-spacing:0}'+
    '#ovScorer .fjl .fl-cr{height:42px}#ovScorer .fjl .fl-cr img{display:block;width:42px;height:42px;object-fit:contain}#ovScorer .fjl .fl-ld{display:flex;align-items:flex-end;gap:4px;height:42px}#ovScorer .fjl .fl-ld i{position:relative;width:18px;background:var(--o);transform-origin:50% 100%;animation:fjlH .5s .3s cubic-bezier(.2,.8,.2,1) both;font-style:normal}#ovScorer .fjl .fl-ld em{position:absolute;left:-4px;right:-4px;bottom:100%;font-size:12px;font-weight:700;line-height:15px;text-align:center;color:var(--k)}#ovScorer .fjl .fl-ld .on{background:var(--a)}#ovScorer .fjl .fl-ld .on em{font-weight:800;color:var(--a)}@keyframes fjlH{from{transform:scaleY(0)}}'+
    '#ovScorer .fjl .fl-rg{position:relative;width:42px;height:42px;}#ovScorer .fjl .fl-rg:before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--a) var(--p),var(--o) 0);-webkit-mask:radial-gradient(transparent 15.5px,#000 16.5px)}#ovScorer .fjl .fl-rg em{position:absolute;inset:0;font-size:13px;font-weight:800;line-height:42px;letter-spacing:-.6px;text-align:center}'+
    '#ovScorer .fjl .fl-tw{display:grid;gap:4px;align-content:center;height:42px}#ovScorer .fjl .fl-tw s{display:flex;align-items:center;gap:5px;height:16px;padding-right:22px;text-decoration:none}#ovScorer .fjl .fl-tw i{flex:none;height:9px;background:var(--o)}#ovScorer .fjl .fl-tw em{font-size:13px;font-weight:700;color:var(--k)}#ovScorer .fjl .fl-tw .on i{background:var(--a)}#ovScorer .fjl .fl-tw .on em{font-weight:800;color:var(--a)}'+
    '#ovScorer .fjl .fl-ln{position:relative;height:42px;margin:0 9px 0 3px}#ovScorer .fjl .fl-ln:before{content:"";position:absolute;left:0;right:0;top:20px;height:4px;background:var(--o)}#ovScorer .fjl .fl-ln s{position:absolute;top:20px;height:4px;background:var(--a)}#ovScorer .fjl .fl-ln i{position:absolute;top:15px;width:4px;height:14px;margin-left:-2px;background:var(--k)}#ovScorer .fjl .fl-ln u{position:absolute;top:13px;width:18px;height:18px;margin-left:-9px}'+
    '#ovScorer .fjl .fl-wd{display:flex;gap:2px;height:16px;margin:13px 0}#ovScorer .fjl .fl-wd i{background:var(--o)}#ovScorer .fjl .fl-wd .w{background:var(--a)}#ovScorer .fjl .fl-wd .d{background:var(--k)}#ovScorer .fjl .fl-fw{display:flex;height:42px}#ovScorer .fjl .fl-fw img{width:42px;height:42px;border-radius:50%;object-fit:cover;object-position:50% 10%;background:var(--o)}#ovScorer .fjl .fl-fw img+img{margin-left:-9px;box-shadow:0 0 0 2px var(--c)}'+
    '#ovScorer .fjl .fl-x>div{gap:4px;padding:9px 12px 8px}#ovScorer .fjl .fl-x p{display:flex;align-items:baseline;font-size:16px;font-weight:700;line-height:20px;white-space:pre}#ovScorer .fjl .fl-x p b{color:var(--a)}#ovScorer .fjl .fl-x small{margin-left:auto;font-size:13px;font-weight:600;color:var(--k)}#ovScorer .fjl .fl-x[data-x=race]{--a:#5ff0c0}#ovScorer .fjl .fl-x[data-x=duo]{--a:#ff9dbf}'+
    '#ovScorer .fjl .fl-rw{display:grid;align-content:space-evenly;height:68px}#ovScorer .fjl .fl-rw>div{display:flex;align-items:center;gap:8px;height:20px}#ovScorer .fjl .fl-rw span{width:86px;font-size:14px;line-height:20px}#ovScorer .fjl [data-x=race] .fl-rw span{width:128px}#ovScorer .fjl .fl-rw s{flex:1;height:8px;background:#0003}#ovScorer .fjl .fl-rw.n2 s{height:16px}#ovScorer .fjl .fl-rw i{display:block;height:100%;background:var(--k);opacity:.6;transform-origin:0 0;animation:fjlW .7s .2s cubic-bezier(.2,.8,.2,1) both}@keyframes fjlW{from{transform:scaleX(0)}}#ovScorer .fjl .fl-rw b{width:24px;text-align:right}#ovScorer .fjl .fl-rw .on i{background:var(--a);opacity:1}#ovScorer .fjl .fl-rw .on :is(span,b){font-weight:800;color:var(--a)}'+
    '#ovScorer .fjl .fl-tl,#ovScorer .fjl .fl-co{display:flex;height:68px}#ovScorer .fjl .fl-tl i,#ovScorer .fjl .fl-co i{position:relative;flex:1;display:flex;flex-direction:column;align-items:center;justify-content:space-between;font-style:normal}#ovScorer .fjl .fl-tl b{font-size:18px}#ovScorer .fjl .fl-tl u{position:relative;z-index:1;width:12px;height:12px;border-radius:50%;background:var(--k)}#ovScorer .fjl .fl-tl i+i:before{content:"";position:absolute;right:50%;top:31px;width:100%;height:2px;background:var(--o)}#ovScorer .fjl .fl-tl em{font-size:14px;font-weight:700;line-height:18px;color:var(--k)}#ovScorer .fjl .fl-tl i:last-child :is(b,em){color:var(--a)}#ovScorer .fjl .fl-tl i:last-child u{background:var(--a);box-shadow:0 0 0 3px var(--c),0 0 0 5px var(--a)}'+
    '#ovScorer .fjl .fl-ic{height:42px}#ovScorer .fjl .fl-ic svg{display:block}#ovScorer .fjl .fl-ic .a{fill:var(--a)}#ovScorer .fjl .fl-ic .o{fill:var(--o)}#ovScorer .fjl .fl-ic .b{fill:#fff}#ovScorer .fjl .fl-ic .l{fill:none;stroke:var(--k);stroke-width:1.6}#ovScorer .fjl .fl-ic .d{fill:none;stroke:var(--a);stroke-width:2.4;stroke-dasharray:4 3}#ovScorer .fjl .fl-ic .c{fill:none;stroke:var(--c);stroke-width:1.4}#ovScorer .fjl .fl-ic text{font-size:16px;font-weight:900;letter-spacing:-.6px;fill:var(--c)}'+
    '#ovScorer .fjl .fl-cl{position:relative;height:68px;margin:0 6px}#ovScorer .fjl .fl-cl s{position:absolute;left:0;right:0;top:22px;height:8px;background:var(--o)}#ovScorer .fjl .fl-cl i{display:block;width:97%;height:8px;background:linear-gradient(90deg,var(--o) 40%,var(--a))}#ovScorer .fjl .fl-cl em{position:absolute;top:42px;font-style:normal;font-size:14px;font-weight:600;color:var(--k)}#ovScorer .fjl .fl-cl u{position:absolute;left:97%;top:14px;width:24px;height:24px;margin-left:-14px;border-radius:50%;background:#fff;border:7px solid var(--a)}'+
    '#ovScorer .fjl .fl-jr{display:flex;align-items:center;gap:10px;height:68px}#ovScorer .fjl .fl-jr img{flex:none;width:50px;height:50px;object-fit:contain}#ovScorer .fjl .fl-jr s{position:relative;flex:1;height:4px;background:linear-gradient(90deg,var(--o),var(--a))}#ovScorer .fjl .fl-jr s:after{content:"";position:absolute;right:-6px;top:-5px;border:7px solid transparent;border-left-color:var(--a);border-right:0}#ovScorer .fjl .fl-jr span{flex:none;display:grid;padding-left:8px;font-size:14px;line-height:18px;color:var(--k)}#ovScorer .fjl .fl-jr b{font-size:24px;line-height:28px;color:var(--a)}#ovScorer .fjl .fl-jr em{font-style:normal}'+
    '#ovScorer .fjl .fl-co{gap:6px;padding-top:2px}#ovScorer .fjl .fl-co i{justify-content:flex-end}#ovScorer .fjl .fl-co b{font-size:15px}#ovScorer .fjl .fl-co u{width:100%;background:var(--k);opacity:.6}#ovScorer .fjl .fl-co em{font-size:13px;font-weight:600;line-height:19px;color:var(--k)}#ovScorer .fjl .fl-co .on u{background:var(--a);opacity:1}#ovScorer .fjl .fl-co .on :is(b,em){color:var(--a)}#ovScorer .fjl .fl-du{display:flex;align-items:center;justify-content:space-between;height:68px}#ovScorer .fjl .fl-du>img{width:58px;height:58px;border-radius:50%;object-fit:cover;object-position:50% 10%;background:var(--o)}#ovScorer .fjl.st .fl-rw i{animation:none}'+
    '#ovScorer .fjl .fl-d{font-size:14px;line-height:18px;color:#cdb4e0;white-space:nowrap}#ovScorer .fjl .fl-d b{font-weight:800;color:#fff}#ovScorer .fjl.st .ld i{animation:none}'+
    '#ovScorer .fjl .fl-m{display:flex;gap:6px}#ovScorer .fjl .fl-m b{display:flex;align-items:center;gap:5px;height:26px;padding:0 10px;font-size:15px;font-weight:800;background:#351a50}#ovScorer .fjl .fl-m b:last-child{background:#ffc84a;color:#1d0a33}#ovScorer .fjl .fl-m svg{width:14px;height:14px}'+
    '#ovScorer .fjl .fl-P{position:absolute;right:0;top:0;bottom:0;width:244px;overflow:hidden;clip-path:polygon(74px 0,100% 0,100% 100%,0 100%);background:linear-gradient(200deg,#4b1580,#d23a8e)}#ovScorer .fjl .fl-P img[data-p]{position:absolute;left:0;top:0;width:100%;height:100%;max-width:none;border-radius:0;object-fit:cover;object-position:50% 14%}#ovScorer:is(:not([data-ovt]),[data-ovt=manga],[data-ovt=arcade],[data-ovt=depart]) .fjl .fl-P>img[data-p]{-webkit-mask-image:linear-gradient(#000 68%,#0008 78%,#0002 88%)}#ovScorer .fjl .fl-P:after{content:"";position:absolute;left:0;right:0;bottom:0;height:46%;background:linear-gradient(0deg,#d23a8ecc,transparent)}#ovScorer .fjl .fl-P b{position:absolute;right:14px;bottom:4px;z-index:1;font-size:44px;font-weight:900;font-style:italic;line-height:46px;letter-spacing:-3px;color:#fff}'+
    '#ovScorer .fjl .fl-P span img{position:absolute;left:78px;top:50%;width:126px;height:126px;margin-top:-76px;object-fit:contain}'+
    '#ovScorer .fjl .fl-t>i img{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;border-radius:0}'+
    paneCSS+'#ovScorer .fjl{animation:fjlIn .45s cubic-bezier(.2,.8,.2,1) both}@keyframes fjlIn{from{transform:translateX(-40px);opacity:0}}#ovScorer .fjl.st{animation:none}'+
    '@media(prefers-reduced-motion:reduce){#ovScorer .fjl,#ovScorer .fjl *{animation:none!important}}';
  const BALLV='<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="9.500" fill="#fff"/><path d="M10 5l4 3-1.500 5h-5L6 8z" fill="#1d0a33"/></svg>';
  // story-box-v1 (jacob 12-23 picked 'B. 이야기 세 칸' + '정보들은 상황마다 맞게 여러 상자들 많이 만들어놔'): the middle of the stage's scorer card is
  // three small boxes, each one fact with its picture. Every box below is offered only when its figure is known; pickBoxes takes the three
  // that suit this goal. What the centre plate already shouts (극장골, 역전골, 해트트릭) is not told again.
  // scorer-fm-v1: a picture is markup here and a short list for the card drawn inside FM (BoardArt.Scorer.cs), out of the same call.
  const plain=t=>String(t??'').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#0?39;/g,"'").replace(/&amp;/g,'&');
  const runs=t=>String(t).split(/(<b>.*?<\/b>)/).filter(Boolean).map(q=>[plain(q),/^<b>/.test(q)?1:0]);
  const pic=(html,...p)=>({p,toString:()=>html});
  const pct=(v,top)=>Math.max(4,Math.round(100*v/top));
  const BOX={
    ball:(on,n)=>{ const at=Array.from({length:n},(_,i)=>(typeof on==='number'?i<on:on[i])?1:0); return pic('<div class="fl-by">'+at.map(q=>q?BALLV:'<i></i>').join('')+'</div>','ball',at); },
    // a climb: every place between, or the first and the last three
    climb:(a,b)=>{ const n=a-b+1, at=n>4?[a,b+2,b+1,b]:Array.from({length:n},(_,i)=>a-i); return pic('<div class="fl-ld">'+at.map((q,i)=>'<i'+(i===at.length-1?' class="on"':'')+' style="height:'+Math.round(5+21*i/(at.length-1))+'px"><em>'+q+'</em></i>').join('')+'</div>','climb',at); },
    ring:(p,t)=>{ const v=Math.max(2,Math.min(100,Math.round(p))); return pic('<div class="fl-rg" style="--p:'+v+'%"><em>'+t+'</em></div>','ring',v,plain(t)); },
    two:(a,b,ta,tb)=>{ const top=Math.max(a,b,1)*(Math.max(fjUnits(ta),fjUnits(tb))>3?1.4:1); return pic('<div class="fl-tw"><s><i style="width:'+pct(a,top)+'%"></i><em>'+ta+'</em></s><s class="on"><i style="width:'+pct(b,top)+'%"></i><em>'+tb+'</em></s></div>','two',pct(a,top),pct(b,top),plain(ta),plain(tb)); },
    big:t=>{ const q=/^(.*?)<small>(.*)<\/small>$/.exec(t); return pic('<div class="fl-bg">'+t+'</div>','big',plain(q?q[1]:t),q?plain(q[2]):''); },
    crest:h=>h?pic('<div class="fl-cr">'+h+'</div>','crest'):'',
    faces:(html,...names)=>pic('<div class="fl-fw">'+html+'</div>','faces',names),
    // the minutes from one moment to this goal, on a window at least half an hour long
    line:(a,b)=>{ const w=Math.max(30,(b-a)*1.25), x=v=>Math.round(100*(v-b+w*.92)/w); return pic('<div class="fl-ln"><s style="left:'+x(a)+'%;width:'+Math.max(4,x(b)-x(a))+'%"></s><i style="left:'+x(a)+'%"></i><u style="left:'+x(b)+'%">'+BALLV+'</u></div>','line',x(a),x(b)); },
    pic:(t,...p)=>pic('<div class="fl-ic">'+t+'</div>',...p),
    // a few small columns side by side, the last one lit
    cols:v=>{ const top=Math.max(...v,1); return pic('<div class="fl-ld">'+v.map((q,i)=>'<i'+(i===v.length-1?' class="on"':'')+' style="height:'+Math.round(5+21*q/top)+'px"><em>'+q+'</em></i>').join('')+'</div>','heap',v); },
    wdl:(w,d,l)=>pic('<div class="fl-wd">'+[[w,'w'],[d,'d'],[l,'l']].filter(q=>q[0]).map(q=>'<i class="'+q[1]+'" style="flex:'+q[0]+'"></i>').join('')+'</div>','wdl',[w,d,l])
  };
  const SHIRT=n=>'<svg width="42" height="42" viewBox="0 0 44 44"><path class="a" d="M14 5 4 11l4 9 5-2v21h18V18l5 2 4-9-10-6c-2 4-14 4-16 0z"/><text x="22" y="31" text-anchor="middle">'+n+'</text></svg>';
  const FIELD='<svg width="62" height="42" viewBox="0 0 62 42"><path class="l" d="M1 1h60v40H1zM31 1v40M1 12h9v18H1M61 12h-9v18h9"/><path class="d" d="M17 21h32"/><circle class="a" cx="17" cy="21" r="5"/><circle class="b" cx="51" cy="21" r="5"/></svg>';
  const GROUND='<svg width="58" height="42" viewBox="0 0 58 42"><path class="o" d="M3 18c8-9 44-9 52 0v16c-8 6-44 6-52 0z"/><ellipse class="a" cx="29" cy="20" rx="21" ry="8"/><path class="c" d="M29 12v16M9 20h40"/></svg>';
  const minuteNo=t=>{ const n=parseInt(t,10); return n>0?n:null; };
  // His goals of this season out of the filed matches, only when they add up to FM's own count: then '후반에만', '선제골', '골 넣은 경기' are whole.
  function seasonGoals(d,k,before,day) {
    const y=/^(\d{4})(?:$|[/-])/.exec(d.season||''), start=y?y[1]+(y[0].length>4?'-07-01':'-01-01'):'';
    if (!start || !day || !(before>=1)) return null;
    const out={n:0,first:0,half:[0,0],home:[0,0],late:0,opener:0,multi:0,fast:999,win:0,kinds:{},wdl:[0,0,0],opps:new Set(),comps:{},games:[]}, seen=new Set();
    for (const r of list(((H().mcStore || Y.mcStore)?.(d) || {}).list)) {
      const when=r && fjDay(r.date);
      if (!when || when<start || when>=day || r.replay || r.multi || /친선|friendl/i.test(r.comp||'') || seen.has(when)) continue;
      const home=r.mineHome!=null?!!r.mineHome:cn(r.home)===cn(d.club);
      if (cn(home?r.home:r.away)!==cn(d.club)) continue;
      seen.add(when);
      const ours=sm2Goals(r,home), his=ours.filter(e=>!e.og && cn(e.p)===k);
      if (!his.length) continue;
      const theirs=sm2Goals(r,!home), gf=r7Count(home?r.hs:r.as), ga=r7Count(home?r.as:r.hs);
      if (gf==null || ga==null || his.some(e=>!minuteNo(e.min))) return null;
      out.games.push({when,n:his.length,gf,ga,comp:cn(r.comp),opp:cn(home?r.away:r.home)});
      out.n+=his.length; out.home[home?0:1]+=his.length; if (his.length>1) out.multi++; out.opps.add(cn(home?r.away:r.home)); out.comps[cn(r.comp)]=(out.comps[cn(r.comp)]||0)+his.length;
      out.wdl[gf>ga?0:gf===ga?1:2]++;
      for (const e of his) { const q=minuteNo(e.min); out.half[q>45?1:0]++; if (q>=75) out.late++; out.fast=Math.min(out.fast,q); const t=e.kind || '?'; out.kinds[t]=(out.kinds[t]||0)+1; }
      if (gf>ga && ours.length===gf && ours.every(e=>e.at!=null) && his.includes(ours[ga])) out.win++;
      if (ours[0]===his[0] && ours.every(e=>e.at!=null) && theirs.every(e=>e.at!=null && e.at>ours[0].at)) out.opener++;
    }
    return out.n===before?out:null;
  }
  // story-box-v4: what 야고비 itself has written down for this career (the managers met, the signings of every season, the days back from injury)
  // saga-v1: the story the 비서, the paper and the chat have been telling about this man (mod-saga.js) comes first on the day it ends
  function saga(d,name,t) { const S=careerNote(d,'saga'); return list(S.on).find(x=>x && x.t===t && x.p===cn(name)) || null; }
  function careerNote(d,name) { try { const c=window.YG_COH?.(); return (c && c.loadJson(c.careerKey(d,name),null)) || {}; } catch (_) { return {}; } }
  const HOWTO={'헤더':['Heading','헤딩'],'중거리':['LongShots','중거리 슛'],'프리킥':['FreeKicks','프리킥'],PK:['PenaltyTaking','페널티킥'],'왼발':['Finishing','결정력'],'오른발':['Finishing','결정력']};
  function cash(t) { // the middle of FM's own words, "£3.8M - £4.6M" or "£900K"; other ways of writing money are left alone
    const q=/^(\D{0,3})([\d.,]+)\s*([MK])?$/i.exec(cn(t)); if (!q) return null;
    const v=parseFloat(q[2].replace(/,/g,''))*(/m/i.test(q[3]||'')?1e6:/k/i.test(q[3]||'')?1e3:1); return v>0?{sign:q[1].trim(),v}:null;
  }
  const cashText=(sign,v)=>esc(sign)+(v>=1e6?(v>=1e7?Math.round(v/1e6):+(v/1e6).toFixed(1))+'M':Math.round(v/1e3)+'K');
  function storyBoxes(o) {
    const {d,sh,m,e,s,X,k,total,today,minute,shots,on,xg,live,men,player,mine,first,place,headTeam,face}=o, B=[];
    const add=(kind,group,score,label,pic,value)=>B.push({kind,group,score,label,pic,value});
    const tryBox=f=>{ try { f(); } catch (_) { /* one fact less */ } };
    const ours=sh.side==='h', us=ours?s.hs:s.as, them=ours?s.as:s.hs, now=minuteNo(minute), R=X.record || {}, P=R.player || {};
    const tryGet=f=>{ try { return f(); } catch (_) { return null; } };
    const league=()=>!!(Y.mcLeagueMatch && Y.mcLeagueMatch(d,m)), day=fjDay(m.date) || fjDay(String(sh.mid||'').split('|')[0]);
    // ── 기록 · 이정표
    const nx=Math.ceil((X.club||1)/25)*25;
    if (X.clubApps===1 && X.club===today) add('debut','P',97,'구단 데뷔전',BOX.big('첫 골'),'데뷔전에서 골');
    else if (X.club===1 && X.clubApps>1) add('debut','P',95,'구단 첫 골',BOX.big(X.clubApps+'경기'),'기다린 첫 골');
    else if (X.club>total || X.club>25) {
      const left=nx-X.club;
      add('club','R',!left?98:left<=2?80:34,'구단 통산',BOX.ring(100*X.club/nx,X.club),left?nx+'골까지 '+left+'골':nx+'골 달성');
    }
    if (R.rank) add('clubrank','R',90,'구단 통산',BOX.climb(R.rank+1,R.rank),'득점 '+R.rank+'위로');
    const goalAt=[10,15,20,25,30,40,50].find(q=>q>total);
    if (total>=5 && goalAt-total<=2) add('season','R',62,'이번 시즌',BOX.ring(100*total/goalAt,total),goalAt+'골까지 '+(goalAt-total)+'골');
    if (R.best>=3 && total>=R.best-3 && total<=R.best+1) add('best','R',total>R.best?(total-today<=R.best?92:57):total===R.best?84:64,'한 시즌 최다',BOX.two(R.best,total,R.best,total),total>R.best?'개인 새 기록':total===R.best?'개인 최다 타이':'기록까지 '+(R.best-total)+'골');
    if (X.last && X.last[1]>0) { const l=X.last[1]; add('last','R',total===l+1?70:total<l?40:28,'지난 시즌',BOX.two(l,total,l,total),total>l?'벌써 넘었어요':total===l?'지난 시즌만큼':l-total+'골 남았어요'); }
    if (e.up>0 && place) add('race','R',84,'리그 득점',BOX.climb(place+e.up,place),place+e.up+' → '+place+'위');
    if (mine && mine.pos && (first || mine.pos===1) && !headTeam) add('team','R',mine.pos===1?39:33,'팀 득점',mine.pos===1?BOX.big('1위'):BOX.two(first.v,mine.v,first.v,mine.v),mine.pos===1?'팀에서 최다':'1위와 '+(first.v-mine.v)+'골 차');
    const helped=player && r7Count(player.assists);
    if (helped>=3 && total+helped>=10) add('points','R',37,'공격 포인트',BOX.big(total+helped+(X.scorerA||0)),total+'골 '+(helped+(X.scorerA||0))+'도움');
    // ── 팀 상황
    tryBox(()=>{
      if (!league() || !Y.flPlace) return;
      const q=m.mineHome==null?{...m,mineHome:ours}:m, a=Y.flPlace(d,q,ours,us,them), b=Y.flPlace(d,q,ours,us-1,them);
      if (!a || !b || a.mv==null || !(a.pos>0)) return;
      if (b.pos>a.pos) add('place','T',88,'팀 순위',BOX.climb(b.pos,a.pos),b.pos+' → '+a.pos+'위');
      else if (a.gap>=0) add('gap','T',us>=them?50:30,'이대로면',BOX.big(a.pos+'위'),a.lead?'2위와 '+a.gap+'점 차':a.gap?'위와 '+a.gap+'점 차':'위와 승점 같음');
    });
    tryBox(()=>{
      if (!league() || us<them) return;
      const w=r7Count(d.status?.winRun), u=r7Count(d.status?.unbeatenRun);
      if (us>them && w>=2) add('winrun','T',60,'이대로면',BOX.ball(5,5),'리그 '+(w+1)+'연승');
      else if (u>=3) add('unbeaten','T',52,'이대로면',BOX.big(u+1+'경기'),'리그 무패');
    });
    tryBox(()=>{
      const row=list(d.table).find(r=>r && r.mine), gf=row && r7Count(row.gf), lg=o.leagueGoals;
      if (!league() || gf==null || !(row.played>=5) || !(lg>=3) || lg>gf+us) return;
      const pc=Math.round(100*lg/(gf+us)); if (pc>=20) add('share','T',48,'팀 리그 골 중',BOX.ring(pc,pc+'%'),'혼자 '+lg+'골');
    });
    tryBox(()=>{
      const name=cn(ours?m.away:m.home), t=list(d.table), row=t.find(r=>r && cn(r.team)===name), pos=row && r7Count(row.pos);
      if (league() && t.length>=16 && row.played>=6 && pos>0 && pos<=4) add('strong','T',59,'상대 팀 순위',BOX.big(pos+'위'),'강팀 상대 골');
    });
    if (X.lead) add('lead','T',86,'시즌 최다',BOX.big('+'+X.lead),X.lead+'골 차 리드');
    // ── 선수 흐름
    const run=X.run, known=e.matches.slice(-5).map(x=>x.g), sum=known.every(fjCount)?known.reduce((a,b)=>a+b,0):null;
    const fits=run>1 && sum!=null && known.length>=run && known.slice(-run).every(g=>g>0);
    if (run>1) add('run','P',run>=5?86:run>=3?76:58,known.length>=3 && fits?'최근 '+known.length+'경기':'골 행진',fits && known.length>=3?BOX.ball(known.map(g=>g>0),known.length):BOX.ball(Math.min(5,run),Math.min(5,run)),run+'경기 연속 골');
    else if (P.wait>=4 || P.wait===3 && saga(d,e.name,'dry')) add('wait','P',saga(d,e.name,'dry')?120:P.wait>=6?82:61,'오랜만의 골',BOX.ball(Array.from({length:5},(_,i)=>i===4),5),P.wait+'경기 만의 골');
    else if (known.length>=3 && sum>today) add('form','P',36+Math.min(12,2*sum),'최근 '+known.length+'경기',BOX.ball(known.map(g=>g>0),known.length),'모두 '+sum+'골');
    if (P.opp>=3) add('opprun','P',80,'이 팀 상대',BOX.ball(Math.min(5,P.opp),Math.min(5,P.opp)),P.opp+'경기 연속 골');
    else if (X.vs>0 && !tryGet(()=>{ const q=Y.rivalOf(d,cn(ours?m.away:m.home)); return q && q.tier!=='area'; })) add('vs','P',X.vs+today>=3?78:66,'이 팀 상대',BOX.ball(Math.min(5,X.vs+today),Math.min(5,X.vs+today)),'통산 '+(X.vs+today)+'골째');
    const came=live && r7Count(live.on);
    if (came>0 && now>=came) add('sub','P',91,'교체로 나와',BOX.line(came,now),Math.max(1,now-came)+'분 만에 골');
    const played=player && r7Count(player.minutes), all=played>0 && now?played+Math.max(0,now-(came||0)):0;
    if (played>=450 && total>=4 && all/total<=200) add('pace','P',42,'골 하나에',BOX.big(Math.round(all/total)+'분'),'시즌 평균');
    const age=player && r7Count(player.age);
    if (age>=15 && age<=20) add('young','P',46,'어린 해결사',BOX.big(age+'살'),'시즌 '+total+'호 골');
    else if (age>=34 && age<50) add('old','P',45,'베테랑',BOX.big(age+'살'),'시즌 '+total+'호 골');
    // ── 도움 선수와
    if (X.ast) {
      const who=esc(ln(X.ast)), pics=face(X.ast);
      if (X.duo>1) add('duo','C',X.duo>=5?79:72,who+' 합작',pics?BOX.faces(pics+face(e.name),X.ast,e.name):BOX.ball(Math.min(5,X.duo),Math.min(5,X.duo)),X.duo+'번째 골');
      if (X.seasonA>=5) add('helper','C',44,who+' 도움',pics?BOX.faces(pics,X.ast):BOX.big(X.seasonA),'시즌 '+X.seasonA+'개째');
    }
    // ── 상대 · 대회 · 이적 (story-box-v2, jacob 12-23 '더 만들거있나 봐봐')
    const opp=cn(ours?m.away:m.home), rival=tryGet(()=>opp && Y.rivalOf && Y.rivalOf(d,opp)), crest=BOX.crest(o.crest);
    if (rival && rival.tier!=='area') add('derby','T',79,esc(rival.name||'라이벌전'),crest || BOX.big('더비'),X.vs>0?'통산 '+(X.vs+today)+'골째':'라이벌 상대 골');
    tryBox(()=>{
      const deal=list(d.market?.arrivals).find(a=>a && (a.id!=null && player?.id!=null?a.id===player.id:cn(a.player)===k)); if (!deal || !day || !(fjDay(deal.date)<=day)) return;
      if (opp && cn(deal.club)===opp && !deal.loan) add('exclub','P',89,'친정팀 상대',crest || BOX.big('옛 팀'),'옛 팀에 골');
      if (deal.loan) add('newboy','P',48,'임대로 와서',BOX.big(total+'골'),'이번 시즌');
      else if (deal.free) add('newboy','P',50,'공짜로 데려와',BOX.big(total+'골'),'이번 시즌');
      else if (deal.amount>0 && deal.fee && fjUnits(deal.fee)<8) add('newboy','P',49,'이적료',BOX.big(esc(deal.fee)),'이번 시즌 '+total+'골');
    });
    tryBox(()=>{
      if (!opp || !day) return;
      const seen=[]; for (const x of list(((H().mcStore || Y.mcStore)?.(d) || {}).list)) { const when=x && fjDay(x.date), home=x && (x.mineHome!=null?!!x.mineHome:cn(x.home)===cn(d.club)); if (when && when<day && !x.replay && !x.multi && !/친선|friendl/i.test(x.comp||'') && cn(home?x.away:x.home)===opp && cn(home?x.home:x.away)===cn(d.club)) seen.push([when,+(home?x.hs:x.as),+(home?x.as:x.hs)]); }
      const fix=list(d.next).find(g=>g && fjDay(g.date)===day && cn(g.opp)===opp); for (const x of list(fix?.meetings)) if (x && fjDay(x.date)<day) seen.push([fjDay(x.date),+x.gf,+x.ga]);
      const last=seen.filter(x=>x[1]>=0 && x[2]>=0).sort((a,b)=>a[0]<b[0]?1:-1)[0]; if (!last || us<them) return;
      const was=last[1]-last[2]; add('last2','T',was<0?72:was?31:44,'지난 맞대결',BOX.big(last[1]+'-'+last[2]+'<small> '+(was<0?'패':was?'승':'무')+'</small>'),us>them?(was>0?'이번에도 앞서요':'이번엔 앞서요'):was<0?'이번엔 동점':'이번에도 동점');
    });
    tryBox(()=>{
      const comp=cn(m.comp), stage=cn(m.stage) || cn(list(d.next).find(g=>g && fjDay(g.date)===day && cn(g.opp)===opp)?.stage);
      if (!comp || league() || m.league || /친선|friendl/i.test(comp) || !stage || fjUnits(stage)>10) return;
      const end=/결승/.test(stage) && !/준준/.test(stage); add('cup','T',end?87:58,esc(comp),BOX.big(esc(stage)),end?'큰 무대에서 골':'이 무대에서 골');
    });
    tryBox(()=>{
      const cur=list(d.months).find(x=>x && x.month===String(day).slice(0,7)), row=cur && fjOne(cur.players,'name',k,player?.id), g=row && r7Count(row.goals);
      if (g==null || g>total-today || g+today<3 || g+today===total) return; add('month','P',41+Math.min(16,2*(g+today)),+day.slice(5,7)+'월',BOX.ball(Math.min(5,g+today),Math.min(5,g+today)),'한 달에 '+(g+today)+'골');
    });
    // ── 번호 · 이적료 · 계약 · 자리 · 전술 (story-box-v3, jacob 12-23 '24가지 다 넣기')
    const no=r7Count(e.number) || (player && r7Count(player.number));
    if (no>=5 && no===total) add('shirt','P',85,'등번호 '+no+'번',BOX.pic(SHIRT(no),'shirt',String(no)),no+'호 골 채움');
    tryBox(()=>{
      const deal=list(d.market?.arrivals).find(a=>a && (a.id!=null && player?.id!=null?a.id===player.id:cn(a.player)===k)), q=deal && /^(\D{0,3})([\d.,]+)\s*([MK])$/i.exec(cn(deal.fee));
      if (!q || deal.loan || deal.free || !(deal.amount>0) || !(X.club>=5) || !(fjDay(deal.date)<=day)) return;
      let v=parseFloat(q[2].replace(/,/g,''))/X.club, u=q[3].toUpperCase(); if (!(v>0)) return; if (u==='M' && v<.1) { v*=1000; u='K'; }
      add('feeper','P',X.club%5===0?68:47,'이적료로 보면',BOX.big(esc(q[1])+(v>=10?Math.round(v):v.toFixed(1))+u),'골 하나에');
    });
    tryBox(()=>{
      const end=player && !player.loanedIn && fjDay(player.contract), left=end && day?(Date.parse(end)-Date.parse(day))/2629800000:0;
      if (left>0 && left<=6) { const n=Math.max(1,Math.round(left)); add('deal','P',55,'남은 계약',BOX.ring(100*left/12,n+'달'),+end.slice(5,7)+'월에 끝나요'); }
    });
    if (player && /^(GK|[CLR]B|[LR]?WB|SW|D[CLR]*)$/.test(String(player.pos||'').toUpperCase())) add('back','P',/^GK$/i.test(player.pos)?96:74,/^GK$/i.test(player.pos)?'골키퍼의 골':'수비수의 골',BOX.pic(FIELD,'field'),total===1?'시즌 첫 골':'시즌 '+total+'골째');
    tryBox(()=>{
      const sv=Math.max(0,...list(ours?m.aMen:m.hMen).map(p=>p && r7Count(p.saves) || 0));
      if (sv>=5) add('keeper','M',78,'상대 골키퍼',BOX.big(sv+'<small> 선방</small>'),us>1?'또 뚫었어요':'드디어 골');
    });
    tryBox(()=>{
      const at=list(m.tacTl).filter(c=>c && ['men','shape','slot','ti'].includes(c.kind) && c.min>0 && c.min<=now).map(c=>c.min).pop();
      if (at>0 && now-at<=10 && !(at===45 || at===46)) add('tactic','M',80,'전술 바꾸고',BOX.line(at,now),Math.max(1,now-at)+'분 만에 골');
    });
    if (now>0 && now<=5) add('kickoff','M',88,'경기 시작',BOX.line(0,now),now+'분 만에 골');
    else if (now>45 && now<=50 && !/^45/.test(minute)) add('kickoff','M',79,'후반 시작',BOX.line(45,now),now-45+'분 만에 골');
    tryBox(()=>{
      const kindOf=H().mcIncKind, reds=kindOf?list(ours?m.hInc:m.aInc).filter(i=>i && kindOf(i.type)==='red').length:0;
      if (reds>0 && reds<4) add('tenmen','T',90,'퇴장 뒤',BOX.big(11-reds+'명'),reds>1?'적은 수로 넣은 골':'한 명 적은데 골');
      const mineG=sm2Goals(m,ours), whole=mineG.length===us, names=new Set(mineG.filter(g=>!g.og && g.p).map(g=>cn(g.p)));
      if (whole && today===1 && names.size>=3) add('scorers','T',57,'골 넣은 선수',BOX.ball(Math.min(5,names.size),Math.min(5,names.size)),'오늘 '+names.size+'명째');
      const gave=X.ast?mineG.filter(g=>cn(g.a)===cn(X.ast)).length:0, who=X.ast && esc(ln(X.ast)), pics=X.ast?face(X.ast):'';
      if (gave>=2) add('helper2','C',83,'오늘 '+who+' 도움',pics?BOX.faces(pics,X.ast):BOX.ball(Math.min(5,gave),Math.min(5,gave)),gave+'개째');
      const mate=X.ast && fjOne(men,'name',cn(X.ast)); if (came>0 && mate && r7Count(mate.on)>0) add('bench','C',86,'벤치에서 나와',pics?BOX.faces(pics+face(e.name),X.ast,e.name):BOX.ball(2,2),'교체 둘이 합작');
      const gf=r7Count(list(d.table).find(q=>q && q.mine)?.gf); if (league() && gf!=null && gf+us>=20 && (gf+us)%10===0) add('teamgoal','T',61,'팀 리그 골',BOX.big(gf+us+'골'),'이 골로 채웠어요');
      if (m.att>=1000 && m.att<200000) add('crowd','T',14,'오늘 관중',BOX.big(m.att>=10000?(m.att/10000).toFixed(1)+'만':m.att+'명'),'앞에서 넣은 골');
    });
    // ── 이번 경기
    if (xg!=null && shots===1 && today===1) { const pc=Math.max(1,Math.round(100*xg));
      if (xg<=.12) add('chance','M',83,'들어갈 확률',BOX.ring(pc,pc+'%'),'어려운 골');
      else if (xg>=.4) add('chance','M',43,'들어갈 확률',BOX.ring(pc,pc+'%'),'기회를 살렸어요'); }
    if (today>=2 && shots>=today) add('shot','M',70,'오늘 슈팅',BOX.ball(today,Math.min(5,Math.max(today,shots))),shots+'번에 '+today+'골');
    else if (shots>=2 && on===shots) add('shot','M',47,'오늘 슈팅',BOX.ball(Math.min(5,on),Math.min(5,on)),shots+'번 다 유효');
    tryBox(()=>{
      const mineG=sm2Goals(m,ours), theirG=sm2Goals(m,!ours);
      if (!now || mineG.length!==us || theirG.length!==them || mineG.concat(theirG).some(g=>g.at==null)) return;
      const cur=mineG[mineG.length-1], prev=mineG[mineG.length-2], hit=theirG[theirG.length-1], at=hit && minuteNo(hit.min), was=prev && minuteNo(prev.min);
      if (minuteNo(cur.min)!==now) return;
      if (hit && hit.at<cur.at && (!prev || prev.at<hit.at)) {
        if (now-at<=10) add('reply','M',81,'실점하고',BOX.line(at,now),Math.max(1,now-at)+'분 만에 골');
        else if (us===them) add('level','M',65,'동점까지',BOX.line(at,now),now-at+'분 걸렸어요');
      } else if (prev && now-was<=8) add('quick','M',77,'몰아친 골',BOX.line(was,now),Math.max(1,now-was)+'분 사이 2골');
    });
    if (live) {
      const pa=r7Count(live.passes), ok=r7Count(live.passesOk), km=+live.km, kp=r7Count(live.keyPasses), dr=r7Count(live.dribbles), co=+live.cond;
      const air=r7Count(live.aerial), airOk=r7Count(live.aerialOk), won=(r7Count(live.tackles)||0)+(r7Count(live.interceptions)||0);
      if (pa>=5 && ok!=null && ok<=pa) { const pc=Math.round(100*ok/pa); add('pass','M',pa>=20 && pc>=85?41:13,'패스 성공',BOX.ring(pc,pc+'%'),pa+'번 중 '+ok+'번'); }
      if (km>=1 && km<20) { const kms=men.map(q=>q && +q.km).filter(v=>v>0 && v<20), far=kms.filter(v=>v>km).length+1; add('km','M',kms.length>5 && far<=3?42:12,'뛴 거리',BOX.big(km.toFixed(1)+'<small>km</small>'),kms.length>5 && far<=5?'팀에서 '+far+'위':'오늘 뛴 거리'); }
      if (kp>0) add('key','M',kp>=2?40:11,'키패스',BOX.big(kp+'번'),'동료 기회 만듦');
      if (dr>0) add('dribble','M',dr>=3?38:10,'드리블',BOX.big(dr+'번'),'오늘 드리블');
      if (air>=3 && airOk!=null && airOk<=air && airOk*2>=air) add('air','M',41,'공중볼',BOX.ring(100*airOk/air,Math.round(100*airOk/air)+'%'),air+'번 중 '+airOk+'번');
      if (won>=4) add('work','M',39,'수비도 열심히',BOX.big(won+'번'),'공 빼앗음');
      if (co>0 && co<=100) add('cond','M',co<=60?43:9,'남은 체력',BOX.ring(co,Math.round(co)+'%'),co<=60?'지쳐도 골':'골 순간 체력');
    }
    const past=total>1?tryGet(()=>seasonGoals(d,k,total-today,day)):null;
    // ── 시즌 골 모음 (모든 골을 야고비가 봤을 때만)
    tryBox(()=>{
      const A=past; if (!A || !now) return;
      // story-box-v3: the first one before our own crowd, a side he had not scored against, a third competition
      if (ours && !A.home[0] && today===1 && !/^결승/.test(cn(m.stage))) add('homefirst','S',73,'우리 구장',BOX.pic(GROUND,'ground'),'시즌 첫 홈 골');
      const T=list(d.table).map(r=>r && !r.mine && cn(r.team)).filter(Boolean), met=T.filter(t=>A.opps.has(t)).length;
      if (league() && T.length>=9 && met>=3 && T.includes(opp) && !A.opps.has(opp)) add('foes','S',64,'골 넣은 상대',BOX.ring(100*(met+1)/T.length,met+1),T.length+'팀 중 '+(met+1)+'팀');
      const comp=cn(m.comp), C=comp && !A.comps['']?{...A.comps,[comp]:(A.comps[comp]||0)+today}:{}, names=Object.keys(C).filter(q=>q!==comp).sort((a,b)=>C[b]-C[a]);
      if (names.length && (!league() || !A.comps[comp]) && names.length<4) add('comps','S',names.length>1?71:46,'대회마다 골',BOX.cols(names.map(q=>C[q]).concat(C[comp])),names.length+1+'개 대회');
      if (total<4) return;
      const late=now>45?1:0, half=A.half[late]+today, side=ours?0:1, home=A.home[side]+today;
      if (today===1 && half*5>=total*3) add('half','S',half*4>=total*3?53:45,late?'후반에만':'전반에만',BOX.ring(100*half/total,half),total+'골 중 '+half+'골');
      if (home*5>=total*3) add('home','S',home*4>=total*3?51:44,ours?'홈에서만':'원정에서만',BOX.ring(100*home/total,home),total+'골 중 '+home+'골');
      const [w,dr,l]=A.wdl; if (w+dr+l>=4) add('scored','S',w*3>=(w+dr+l)*2?56:32,'골 넣은 경기',BOX.wdl(w,dr,l),[w&&w+'승',dr&&dr+'무',l&&l+'패'].filter(Boolean).join(' '));
      if (us===1 && !them && A.opener>=2) add('opener','S',57,'선제골',BOX.big(A.opener+1+'번'),'이번 시즌');
      if (now>=75 && today===1 && A.late>=2) add('late','S',69,'75분 이후',BOX.ring(100*(A.late+1)/total,A.late+1),'시즌 '+(A.late+1)+'골째');
      if (now<=20 && A.fast<900 && now<A.fast) add('fastest','S',63,'가장 빠른 골',BOX.big(now+'′'),'전에는 '+A.fast+'분');
      if (us===them+1 && now>=60 && A.win>=1) add('winner','S',66,'이대로면 결승골',BOX.big(A.win+1+'번'),'이번 시즌');
      const type=['헤더','프리킥','중거리','PK'].find(t=>String(e.how||'').split(' · ').includes(t)); if (type && !A.kinds['?'] && A.kinds[type]>=1) add('kind','S',62,'시즌 '+type,BOX.ball(Math.min(5,A.kinds[type]+1),Math.min(5,A.kinds[type]+1)),A.kinds[type]+1+'번째 골');
      if (today===2 && A.multi>=1) add('multi','S',67,'한 경기 2골',BOX.big(A.multi+1+'번'),'이번 시즌');
    });
    // ── 발 · 능력치 · 결정력 · 부상 · 몸값 · 유스 · 상대 감독 · 다음 상대 (story-box-v4, jacob 12-25 '14가지 다 넣기')
    const how=String(e.how||'').split(/ · | /);
    tryBox(()=>{
      const hit=how.find(t=>t==='왼발' || t==='오른발'), foot=cn(player && player.foot), l=/왼|left/i.test(foot), r=/오른|right/i.test(foot);
      if (!hit || l===r || /양발|either|both/i.test(foot) || (hit==='왼발')===l) return;
      if (/강|strong|자연|natural/i.test(cn(hit==='왼발'?player.footL:player.footR)) ) return;
      add('foot','M',82,(l?'왼발':'오른발')+'잡이가',BOX.big(hit+'<small>로</small>'),'약한 발로 골');
    });
    tryBox(()=>{
      const type=['헤더','프리킥','PK','중거리','왼발','오른발'].find(t=>how.includes(t)), [key,name]=HOWTO[type] || [], v=key && player && player.attrs && +player.attrs[key]; if (!(v>=13 && v<=20)) return;
      const all=list(d.squad).filter(p=>p && p!==player && !/^GK$/i.test(p.pos||'')).map(p=>p.attrs && +p.attrs[key]).filter(q=>q>0), up=all.filter(q=>q>v).length, tie=all.includes(v);
      if (all.length>=8 && up<3) add('attr','P',(up?40:52)+(key==='Finishing'?0:8),name+' 능력치',BOX.big(v+'<small>/20</small>'),tie?'팀 공동 '+(up+1)+'위':'팀에서 '+(up+1)+'위');
    });
    tryBox(()=>{
      const rt=live && +live.rating, all=list(m.hMen).concat(list(m.aMen)).filter(p=>p && p!==live).map(p=>+p.rating).filter(q=>q>0 && q<=10);
      if (now>=20 && rt>=7.5 && rt<=10 && all.length>=18 && all.every(q=>q<rt)) add('toprate','M',60,'오늘 평점',BOX.big(rt.toFixed(1)),'양 팀에서 1위');
    });
    tryBox(()=>{ // FM's season figures are from before this match: today's are added when FM has given them, else the label says so
      const row=player && player.id!=null && list(d.stats?.players).filter(p=>p && p.id===player.id), q=row && row.length===1 && row[0].s, was=total-today; if (!q || was<4 || r7Count(player.goals)!==was) return;
      const ex=xg!=null, x=+q.xg+(ex?xg:0), g=ex?total:was; if (+q.xg>0 && g-x>=2) add('over','P',Math.min(66,46+4*Math.floor(g-x)),ex?'기대 득점':'오늘 전 기대 득점',BOX.two(x,g,x.toFixed(1),g),Math.floor(g-x)+'골 더 넣었어요');
      const sx=shots!=null && shots>=today, n=r7Count(q.shots), sh2=n+(sx?shots:0), sg=sx?total:was; if (n>=sg && sh2>=20 && sg>=5) { const pc=Math.round(100*sg/sh2); if (pc>=12) add('rate','P',pc>=20?56:43,sx?'슈팅 성공률':'오늘 전 성공률',BOX.ring(pc,pc+'%'),sh2+'번 중 '+sg+'골'); }
    });
    tryBox(()=>{
      const won=list(d.awards).filter(a=>a && cn(a.winner)===k && /이\s?달의|of the month/i.test(a.name||'') && !/감독|manager|베스트|골|goal/i.test(a.name) && fjDay(a.date) && fjDay(a.date)<=day).sort((a,b)=>a.date<b.date?1:-1)[0];
      if (!won || !past || Date.parse(day)-Date.parse(fjDay(won.date))>62*864e5) return;
      const on=fjDay(won.date), mon=+(/(\d{1,2})월/.exec(won.detail||'') || [])[1] || (+on.slice(5,7)+10)%12+1, n=past.games.filter(g=>g.when>=on).reduce((v,g)=>v+g.n,0)+today;
      add('potm','P',n===today?75:59,/영|젊은|young/i.test(won.name)?'이달의 영플레이어':mon+'월 이달의 선수',BOX.big(n+'<small>골</small>'),n===today?'상 받고 첫 골':'상 받은 뒤');
    });
    tryBox(()=>{ // back from an injury of two weeks or more, and the first goal since that day
      const hurt=list(d.medical?.log).filter(x=>x && cn(x.player)===k && fjDay(x.date) && fjDay(x.date)<day).sort((a,b)=>a.date<b.date?1:-1)[0]; if (!hurt || hurt.active || !(total===today || past)) return;
      if (past && past.games.some(g=>g.when>=fjDay(hurt.date))) return;
      const from=Date.parse(fjDay(hurt.date)), note=careerNote(d,'medret').back?.[hurt.player], back=note && fjDay(note.from)===fjDay(hurt.date) && fjDay(note.d), len=back?Math.round((Date.parse(back)-from)/864e5):r7Count(hurt.days);
      if (len>=14 && (Date.parse(day)-from)/864e5-len<=60) add('hurt','P',85,'부상 복귀',BOX.big('첫 골'),(len>=60?'약 '+Math.round(len/30)+'달':'약 '+Math.round(len/7)+'주')+' 쉬었어요');
    });
    tryBox(()=>{
      const book=Object.values(careerNote(d,'buys.'+(d.club||'')).b || {}), deal=list(d.market?.arrivals).map(a=>a && {...a,n:a.player}).concat(book).find(a=>a && (a.id!=null && player?.id!=null?a.id===player.id:cn(a.n)===k) && fjDay(a.date)<=day);
      const fee=deal && !deal.loan && !deal.free && cash(deal.fee), lo=player && cash(player.valueMin), hi=player && cash(player.valueMax), v=lo && hi?(lo.v+hi.v)/2:(lo||hi||{}).v;
      if (!fee || !v || (lo||hi).sign!==fee.sign || fee.v<1e5 || v<fee.v*1.5) return;
      const t=Math.round(10*v/fee.v)/10; add('worth','P',t>=2?63:45,'몸값',BOX.two(fee.v,v,cashText(fee.sign,fee.v),cashText(fee.sign,v)),'산 값의 '+(t>=3?Math.round(t):t)+'배');
    });
    tryBox(()=>{ // only one the youth book saw come through as a boy; "~" = the season the book was opened, so no years are claimed
      const y=player && list(d.youth?.players).find(p=>p && (p.id!=null && player.id!=null?p.id===player.id:cn(p.name)===k)), t=y && y.track; if (!t || !t.cohort || !(X.club>=1)) return;
      const on=fjDay(t.joined), years=on?Math.floor((Date.parse(day)-Date.parse(on))/31557600000)+1:0;
      add('homegrown','P',X.club<=10?67:41,'우리 유스 출신',BOX.big(years?years+'<small>년째</small>':X.club+'<small>골</small>'),years?'1군 통산 '+X.club+'골':'1군 통산');
    });
    tryBox(()=>{
      const T=list(d.table).filter(r=>r && r.team), row=T.find(r=>cn(r.team)===opp); if (!league() || T.length<12 || !row || !(row.played>=8) || T.some(r=>r7Count(r.ga)==null || !(r.played>0))) return;
      const n=T.filter(r=>r.ga/r.played<row.ga/row.played).length+1; if (n<=3) add('wall','T',n===1?74:63,'리그 최소 실점',BOX.big(n+'<small>위</small>'),'단단한 팀에 골');
    });
    tryBox(()=>{
      const boss=cn(ours?m.aMgr:m.hMgr), G=boss?list(careerNote(d,'mgrh2h').list).filter(g=>g && cn(g.mgr)===boss && fjDay(g.date)<day):[], n=f=>G.filter(f).length; if (G.length<3) return;
      const w=n(g=>g.gf>g.ga), l=n(g=>g.gf<g.ga), dr=G.length-w-l, who=ln(boss); add('boss','T',l>w && us>them?64:49,fjUnits(who)<=9?esc(who)+' 감독과':'상대 감독과',BOX.wdl(w,dr,l),[w&&w+'승',dr&&dr+'무',l&&l+'패'].filter(Boolean).join(' '));
    });
    tryBox(()=>{
      const nx2=list(d.next).filter(g=>g && fjDay(g.date)>day).sort((a,b)=>a.date<b.date?-1:1)[0], to=nx2 && cn(nx2.opp); if (!to || to===opp) return;
      const seen=new Set(); let n=0;
      for (const r of list(((H().mcStore || Y.mcStore)?.(d) || {}).list)) {
        const when=r && fjDay(r.date), home=r && (r.mineHome!=null?!!r.mineHome:cn(r.home)===cn(d.club));
        if (!when || when>=day || r.replay || r.multi || seen.has(when) || cn(home?r.home:r.away)!==cn(d.club) || cn(home?r.away:r.home)!==to || /친선|friendl/i.test(r.comp||'')) continue;
        seen.add(when); n+=sm2Goals(r,home).filter(g=>!g.og && cn(g.p)===k).length;
      }
      if (n>=1) add('nextup','T',n>=3?62:47,fjUnits(to)<=9?'다음은 '+esc(to):'다음 상대에게',BOX.big(n+'<small>골</small>'),'이 팀에 넣은 골');
    });
    // ── 언제나 있는 것
    if (player) { const sr=+player.rating, ap=r7Count(player.apps);
      if (sr>0 && sr<=10 && ap>=3) add('avg','P',22,'시즌 평점',BOX.big(sr.toFixed(2)),'오늘 전까지');
      if (helped>0) add('assist','R',20,'시즌 도움',BOX.big(helped),'오늘 전까지');
      if (ap>=2 && total/(ap+1)>=.1) add('apps','P',21,'시즌 '+(ap+1)+'경기째',BOX.big((total/(ap+1)).toFixed(1)+'골'),'한 경기 평균');
      else if (ap!=null) add('apps','P',8,'시즌 출전',BOX.big(ap+1+'경기'),'시즌 '+total+'호 골'); }
    return B;
  }
  // A rare goal gets one story over the whole width instead of three boxes (jacob 12-23, the GPT sheet): the goals of a hat-trick, a personal
  // record broken today, a climb into the top three scorers, five or more games in a row, every fifth goal with the same helper.
  function wideStory(o) {
    const {d,sh,m,e,s,X,total,today,place,minute,board,face}=o, ours=sh.side==='h', R=X.record || {}, out=[];
    const bars=rows=>{ const top=Math.max(...rows.map(r=>r[1]),1); return pic('<div class="fl-rw n'+rows.length+'">'+rows.map(r=>'<div'+(r[2]?' class="on"':'')+'><span>'+esc(r[0])+'</span><s><i style="width:'+Math.max(3,Math.round(100*r[1]/top))+'%"></i></s><b>'+r[1]+'</b></div>').join('')+'</div>','bars',rows.map(r=>[r[0],r[1],r[2]?1:0])); };
    const cols=rows=>{ const top=Math.max(...rows.map(r=>r[1]),1); return pic('<div class="fl-co">'+rows.map((r,i)=>'<i'+(i===rows.length-1?' class="on"':'')+'><b>'+r[1]+'</b><u style="height:'+Math.round(4+20*r[1]/top)+'px"></u><em>'+r[0]+'</em></i>').join('')+'</div>','cols',rows.map(r=>[r[0],r[1]])); };
    const steps=rows=>pic('<div class="fl-tl">'+rows.map(q=>'<i><b>'+esc(String(q[0]).replace(/[′'’]/g,''))+'′</b><u></u><em>'+q[1]+' - '+q[2]+'</em></i>').join('')+'</div>','steps',rows.map(q=>[String(q[0]).replace(/[′'’]/g,'')+'′',q[1]+' - '+q[2]]));
    const add=(kind,title,note,pic)=>out.push({kind,title,note,pic,html:'<div class="fl-b fl-x" data-x="'+kind+'"><div><p>'+title+'<small>'+note+'</small></p>'+pic+'</div></div>'});
    if (today>=3) try {
      const a=sm2Goals(m,ours), b=sm2Goals(m,!ours), his=a.filter(g=>!g.og && cn(g.p)===cn(e.name)), now=minuteNo(minute);
      if (a.length===(+(ours?s.hs:s.as)) && b.length===(+(ours?s.as:s.hs)) && his.length===today && a.concat(b).every(g=>g.at!=null) && now) {
        const first=minuteNo(his[0].min), at=his.map(g=>{ const us=a.indexOf(g)+1, th=b.filter(q=>q.at<g.at).length; return [g.min,ours?us:th,ours?th:us]; }).slice(-5);
        if (first && now>first) add('hat','첫 골부터 <b>'+(now-first)+'분</b>','오늘 '+today+'골',steps(at));
      }
    } catch (_) { /* the three boxes instead */ }
    { const us=+(ours?s.hs:s.as), th=+(ours?s.as:s.hs), t=/^(9\d)(?:\+(\d+))?$/.exec(minute||''), over=t?+t[1]-90+(+t[2]||0):0; // the last minutes of ninety, never extra time
      if (over>0 && over<=15 && !/^ExtraTime|^Penal/i.test(m.period||'') && (us===th || us===th+1)) add('gasp','<b>90+'+over+'분</b> 극장골',us===th?'패배를 무승부로':'무승부를 승리로',pic('<div class="fl-cl"><s><i></i></s><em style="left:0">0′</em><em style="left:43%">45′</em><em style="left:85%">90′</em><u></u></div>','clock')); }
    try { // his very first match for the club
      if (X.clubApps===1 && X.club===today && today<3) {
        const day=fjDay(m.date) || fjDay(String(sh.mid||'').split('|')[0]), deal=list(d.market?.arrivals).find(q=>q && (q.id!=null && o.player?.id!=null?q.id===o.player.id:cn(q.player)===cn(e.name)));
        const days=deal && fjDay(deal.date) && day?Math.round((Date.parse(day)-Date.parse(fjDay(deal.date)))/864e5):-1, now=minuteNo(minute), on=o.live && r7Count(o.live.on)||0;
        const was=deal && deal.clubId!=null?o.logo(deal.clubId):'', mine=o.logo(ours?m.homeLogo:m.awayLogo);
        if (mine && now>on) add('deb','<b>데뷔전</b>에서 '+(today>1?today+'골':'첫 골'),days>=0 && days<=60?(days?'입단 '+days+'일 만에':'입단한 날'):'우리 팀 첫 경기',pic('<div class="fl-jr">'+(was?was+'<s></s>':'')+mine+(was?'':'<s></s>')+'<span><b>'+(now-on)+'분</b><em>만에 골</em></span></div>','debut',(now-on)+'분',was?String(deal.clubId):''));
      }
    } catch (_) { /* the three boxes instead */ }
    try { // two goals or more behind, and now level or ahead
      const us=+(ours?s.hs:s.as), th=+(ours?s.as:s.hs), a=sm2Goals(m,ours), b=sm2Goals(m,!ours), all=a.map(g=>[g,1]).concat(b.map(g=>[g,0]));
      if (us>=th && a.length===us && b.length===th && all.every(q=>q[0].at!=null)) {
        all.sort((x,y)=>x[0].at-y[0].at); let u=0, t=0, down=0, from=0; const path=all.map(([g,mine],i)=>{ mine?u++:t++; if (t-u>=2 && t-u>=down) { down=t-u; from=i; } return [g.min,ours?u:t,ours?t:u]; });
        if (down>=2 && all[all.length-1][1]) add('back','<b>'+down+'골 차</b>를 '+(us>th?'뒤집었어요':'따라잡았어요'),'',steps(path.slice(from).slice(-5)));
      }
    } catch (_) { /* the three boxes instead */ }
    try { // the second leg of a cup tie, with the first one added
      const us=+(ours?s.hs:s.as), th=+(ours?s.as:s.hs), day=fjDay(m.date) || fjDay(String(sh.mid||'').split('|')[0]), opp=cn(ours?m.away:m.home), comp=cn(m.comp), near=x=>x && cn(x.opp)===opp && cn(x.comp)===comp;
      const fix=list(d.next).find(x=>near(x) && fjDay(x.date)===day), first=list(d.recent).filter(x=>near(x) && x.league!==true && fjDay(x.date)<day && Date.parse(day)-Date.parse(fjDay(x.date))<31*864e5 && r7Count(x.gf)!=null && r7Count(x.ga)!=null).pop();
      if (comp && first && !first.penWin && !first.penLoss && m.league!==true && (fix?.leg2 || /2\s*차전|(2nd|second) leg/i.test(cn(m.stage)+' '+cn(fix?.stage)))) {
        const a=+first.gf+us, b=+first.ga+th, was=a-today-b, gap=a-b;
        add('agg','합계 <b>'+a+'-'+b+'</b>'+(gap>0?(was<=0?(first.gf<first.ga?'로 뒤집었어요':'로 앞서요'):'로 달아나요'):gap?', '+-gap+'골 남았어요':', 이제 동점'),'1차전 '+first.gf+'-'+first.ga,bars([[cn(ours?m.home:m.away),a,1],[opp,b]]));
      }
    } catch (_) { /* the three boxes instead */ }
    const pass=(v,by)=>[...Array(20)].map((_,i)=>by*(i+1)).find(q=>v>=q && v-today<q);
    const club=X.club && pass(X.club,50), years=list(X.seasons).slice(-5);
    if (club && years.length>=2 && X.seasons.reduce((a,b)=>a+b[1],0)===X.club) add('club50','구단 통산 <b>'+club+'골</b>',X.clubApps>0?X.clubApps+'경기 만에':'',cols(years));
    const round=pass(total,10); if (round) { const all=list(o.d.months).filter(q=>q && /^\d{4}-\d\d$/.test(q.month)).sort((a,b)=>a.month<b.month?-1:1).map(q=>[+q.month.slice(5)+'월',r7Count(fjOne(q.players,'name',cn(e.name))?.goals)||0]);
      const sum=all.reduce((a,b)=>a+b[1],0); if (all.length>=3 && all.length<=10 && sum===total-today) { all[all.length-1][1]+=today; const peak=all.reduce((a,b)=>b[1]>a[1]?b:a); add('ten','<b>'+all.length+'달</b> 동안 '+total+'골',peak[0]+'에 '+peak[1]+'골',cols(all)); } }
    if (R.best>=5 && total>R.best && total-today<=R.best) add('best','한 시즌 <b>최다 골 경신</b>','개인 기록',bars([['종전 최고',R.best],['이번 시즌',total,1]]));
    if (e.up>0 && place>0 && place<=3) {
      const at=board.findIndex(r=>r && r.me), from=Math.max(0,Math.min(at-1,board.length-3)), three=board.slice(from,from+3).filter(r=>r && r.v>0);
      if (at>=0 && three.length===3 && three.some(r=>r.me)) add('race','리그 득점 <b>'+place+'위로</b>',place+e.up+'위에서',bars(three.map(r=>[String(r.rk).replace(/^=/,'')+' '+ln(r.n),+r.v,r.me])));
    }
    const known=e.matches.slice(-5).map(x=>x.g);
    try { // the season's totals of every side he has managed, league goals only, when each season has its figure
      const row=list(d.table).find(q=>q && q.mine), gf=row && r7Count(row.gf), us=+(ours?s.hs:s.as), past=list(d.seasonLines).filter(q=>q && !q.current && q.season!==d.season);
      if (Y.mcLeagueMatch && Y.mcLeagueMatch(d,m) && gf!=null && past.length && past.every(q=>r7Count(q.gf)!=null)) {
        const sum=past.reduce((n,q)=>n+q.gf,0)+gf+us;
        if (sum>=100 && sum%100===0) add('mgr','감독 통산 <b>'+sum+'번째</b> 골','리그 '+(past.length+1)+'시즌',cols(past.slice(-4).map(q=>[esc(String(q.season).replace(/^\d\d(\d\d)/,'$1')),q.gf]).concat([['올 시즌',gf+us]])));
      }
    } catch (_) { /* the three boxes instead */ }
    if (X.run>=5 && known.length===5 && known.every(g=>fjCount(g) && g>0)) {
      add('run','<b>'+X.run+'경기</b> 연속 골','최근 5경기 '+known.reduce((a,b)=>a+b,0)+'골',cols(known.map((g,i)=>[i===4?'오늘':i===3?'직전':4-i+'경기 전',g]))); }
    if (X.ast && X.duo>=5 && X.duo%5===0) { const a=face(X.ast), b=face(e.name);
      if (a && b) add('duo','둘이 만든 <b>'+X.duo+'번째 골</b>',esc(ln(X.ast))+' 도움',pic('<div class="fl-du">'+a+BOX.ball(Math.min(10,X.duo),Math.min(10,X.duo))+b+'</div>','duo',Math.min(10,X.duo),[X.ast,e.name])); }
    try { // what his league goals were worth: the table without them (every match filed, and they add up to FM's own count)
      const lg=o.leagueGoals, day=fjDay(m.date) || fjDay(String(sh.mid||'').split('|')[0]), row=list(d.table).find(q=>q && q.mine), us=+(ours?s.hs:s.as), th=+(ours?s.as:s.hs), pt=(a,b)=>a>b?3:a===b?1:0;
      if (lg>=10 && pass(lg,5) && lg%5<today && total>today && row && r7Count(row.points)!=null && Y.mcLeagueMatch && Y.mcLeagueMatch(d,m)) {
        const A=seasonGoals(d,cn(e.name),total-today,day), G=A?A.games.filter(g=>g.comp===cn(m.comp)):[];
        if (A && G.reduce((n,g)=>n+g.n,0)===lg-today) {
          G.push({n:today,gf:us,ga:th,opp:cn(ours?m.away:m.home)}); const more={}; let won=0;
          for (const g of G) { won+=pt(g.gf,g.ga)-pt(g.gf-g.n,g.ga); more[g.opp]=(more[g.opp]||0)+pt(g.ga,g.gf-g.n)-(g===G[G.length-1]?0:pt(g.ga,g.gf)); }
          const now=row.points+pt(us,th), without=now-won, at=(p,x)=>list(d.table).filter(q=>q && !q.mine && q.points+(x[cn(q.team)]||0)>p).length+1, place=at(without,more);
          if (won>=5) add('pts','이 선수 골로 <b>승점 '+won+'점</b>',place>at(now,{})?'없었다면 '+place+'위':'리그 '+lg+'골',bars([['이대로면',now,1],['골이 없다면',without]]));
        }
      }
    } catch (_) { /* the three boxes instead */ }
    return out;
  }
  // Three boxes: the best fact first, a second one of the same group counts 25 less, and one told at the last goals counts less
  // (30, 20, 10), so a scorer does not wear the same card every week. The same goal drawn again (FM adds shots and xG some seconds
  // later) keeps its boxes; only a clearly better new one takes the place of the weakest.
  function pickBoxes(all,key,wide=[]) {
    let log=[]; try { log=JSON.parse(localStorage.getItem('yagobi.fjbox')||'[]'); if (!Array.isArray(log)) log=[]; } catch (_) { log=[]; }
    log=log.filter(x=>Array.isArray(x) && Array.isArray(x[1]));
    const old=key && log.find(x=>x[0]===key), past=log.filter(x=>x[0]!==key).slice(-3).reverse();
    // a run or a pair is not the big story again within three goals; what has been drawn for this goal stays
    const big=old?wide.find(w=>w.kind===old[2]):wide.find(w=>!past.some(x=>x[2]===w.kind) || !['race','run','duo'].includes(w.kind));
    const worth=b=>b.score>=90?b.score:b.score-past.reduce((v,x,i)=>v+(x[1].includes(b.kind)?30-10*i:0),0);
    const pick=old?old[1].map(q=>all.find(b=>b.kind===q)).filter(Boolean).slice(0,3):[], left=all.filter(b=>!pick.includes(b));
    while (pick.length<3 && left.length) {
      const v=b=>worth(b)-25*pick.filter(q=>q.group===b.group).length;
      left.sort((a,b)=>v(b)-v(a)); pick.push(left.shift());
    }
    if (old && left.length) {
      const weak=pick.reduce((a,b)=>worth(b)<worth(a)?b:a), next=left.reduce((a,b)=>worth(b)>worth(a)?b:a);
      if (worth(next)>=worth(weak)+25 && !pick.some(q=>q!==weak && q.group===next.group)) pick[pick.indexOf(weak)]=next;
    }
    if (key) try { localStorage.setItem('yagobi.fjbox',JSON.stringify(log.filter(x=>x[0]!==key).slice(-3).concat([[key,pick.map(b=>b.kind),big?big.kind:'']]))); } catch (_) { /* no memory, same card */ }
    return {pick,big};
  }
  // The figures of the pane under the card: g = one entry per match, k = the race. Both are for the page and for the one drawn in FM.
  function paneOf(e,rank,team,solo) {
    const num=v=>Number.isFinite(v)?v:null, g=list(e.matches).slice(-5), out={};
    if (g.length>=2 && g.every(q=>q.opp && fjCount(q.g))) out.g=g.map(q=>({o:q.opp,g:q.g,r:num(q.r),s:num(q.sh),x:num(q.xg)}));
    // pane-late-v1 (12-24, a card right after a goal said '슈팅 —' and 'xG 0.00'): FM counts the shot and its xG some seconds after the goal. A figure of today that
    // cannot be true yet is not said at all; it comes with the next look of the card. Older matches keep their '—' for a figure nobody has.
    if (out.g) { const q=out.g[out.g.length-1]; if (q.g>0) { if (q.s!=null && q.s<q.g) q.s=null; if (q.x!=null && q.x<=0) q.x=null; } }
    const now=rank?.now, r=now?.three, best=r && Math.max(...r.filter(q=>!q[3]).map(q=>q[2]));
    if (!solo && r?.length>=2 && !(leadOn() && !rank.cup)) out.k={h:'득점왕 순위',e:now.place===1?(now.tie?'공동 선두':'단독 선두'):'1위와 '+(best-now.v)+'골 차',r};
    else if (!solo && team.length>=2 && team.some(q=>q.me)) {
      const me=team.find(q=>q.me), r=raceThree(team,me,me.v,1), top=Math.max(...team.filter(q=>!q.me).map(q=>q.v));
      for (const q of r) { const t=team.find(x=>x.n===q[1]); if (t) q[0]=t.pos; if (q[3] && q[0]>3) q[4]=0; }
      if (r.length>=2) out.k={h:'팀 득점 순위',e:me.v>top?'단독 선두':me.v===top?'공동 선두':'1위와 '+(top-me.v)+'골 차',r};
    }
    return out.g || out.k?out:null;
  }
  function paneHtml(q) {
    if (!q) return '';
    const row=(t,key,n)=>q.g.some(m=>m[key]!=null)?(m,last)=>m[key]==null && last?'<p>&nbsp;</p>':'<p><i>'+t+'</i>'+(m[key]==null?'—':m[key].toFixed(n))+'</p>':()=>'', rows=q.g?[row('평점','r',1),row('슈팅','s',0),row('xG','x',2)]:[];
    const roll=(a,b)=>a>0 && a!==b?'<span class="rl" style="flex:none;font:inherit"><q>'+a+'</q><q>'+b+'</q></span>':b, top=q.k?Math.max(...q.k.r.map(r=>r[2]),1):1, w=v=>Math.round(100*v/top)+'%';
    return '<div class="fl-q">'+(q.g?'<div class="fl-g">'+q.g.map((m,i)=>{ const last=i===q.g.length-1; return '<div'+(last?' class="on"':'')+' style="--i:'+i+'"><span'+(fjUnits(m.o)>14?' class="ln"':'')+'>'+esc(m.o)+'</span><h6'+(m.g?'':' class="z"')+'><b>'+m.g+'</b>골'+(last?'<em>오늘</em>':'')+'</h6>'+rows.map(f=>f(m,last)).join('')+'</div>'; }).join('')+'</div>':'')+
      (q.k?'<div class="fl-k"><h6>'+q.k.h+'<em>'+q.k.e+'</em></h6>'+q.k.r.map(r=>'<div'+(r[3]?' class="on"':'')+'><p><i>'+(r[3]?roll(r[4],r[0]):r[0])+'</i><span>'+esc(ln(r[1]))+'</span>'+(r[3]?roll(r[5],r[2]):r[2])+'</p><s><u style="--w:'+w(r[2])+(r[3]?';--f:'+w(r[5]):'')+'"></u></s></div>').join('')+'</div>':'')+'</div>';
  }
  function glassLab(card,d={},sh={},still=false,all=false) {
    if (!card?.easy || !card.score) return '';
    const e=card.easy, s=card.score, m=fjMatch(d,sh), h=H(), last=e.matches[e.matches.length-1] || {}, G=card.graphs || {}, X=card.lab || {};
    const player=fjOne(d.squad,'name',cn(e.name)), img=h.faceHtml?.(player?.id??null,card.who?.faceKey||e.name,'fjl-p') || '';
    const today=last.g>0?last.g:1, total=r7Count(card.wm), minute=sm2Time(s.min), shots=r7Count(G.shots), on=r7Count(G.onTarget), xg=Number.isFinite(G.xg) && G.xg>0?G.xg:null;
    const board=card.rank?.cup?[]:list(card.rank?.g), me=board.find(r=>r && r.me);
    const parts=String(e.how||'').replace(/^\s*\d+(\+\d+)?′\s*(·\s*)?/,'').split(' · ').filter(Boolean), helpAt=parts.findIndex(t=>/^도움 /.test(t)), kind=parts.filter((t,i)=>i!==helpAt);
    // the headline: what the goal was, first the rarest thing about it; '시즌 N호 골' is the big figure already, runs and totals are boxes
    const multi={2:'멀티골',3:'해트트릭',4:'포트트릭'}[today] || (today>4?today+'골':'');
    const rare=e.record && !/^시즌 |^구단 통산|경기 연속골|^리그 득점 .*로 ▲|이 팀 상대/.test(e.record) && !e.tags.includes(e.record)?e.record.replace(multi,'').trim():'';
    const head=[...new Set([multi,rare,e.tags[0],...kind].filter(Boolean))].slice(0,3);
    const faceOf=(name,cls)=>{ const q=name && fjOne(d.squad,'name',cn(name)), t=name?h.faceHtml?.(q?.id??null,cn(name)===cn(e.name)?card.who?.faceKey||e.name:name,cls) || '':''; return /<img\b/i.test(t)?t:''; };
    const helpImg=helpAt>=0?faceOf(card.ast?.name,'fjl-a'):'';
    if (helpAt>=0) while (fjUnits(head.join(' · ')+parts[helpAt])>32 && head.length>1) head.pop();
    // the season count climbs from the figure before this goal
    const from=total!=null && total>0?String(total-1).padStart(String(total).length,'\u2007'):'', to=String(total??'');
    const count=total>0?to.split('').map((ch,i)=>from[i]===ch?ch:'<span class="fl-o"><i>'+(from[i]==='\u2007'?'&nbsp;':from[i])+'<br>'+ch+'</i></span>').join(''):String(today);
    const pre=total>0?'시즌':'오늘', under=total>0?'호 골':'골';
    const logo=x=>{ const u=x?String(h.logoSrc?.(x,'') || Y.logoSrc?.(x,'') || x):''; return /^(\/|data:image\/)/.test(u)?'<img src="'+esc(u)+'" alt="" onerror="this.remove()">':''; };
    const mins=(/오늘 ((?:\d+(?:\+\d+)?′\s*)+)$/.exec(e.ribbon||'')||[])[1]?.match(/\d+(?:\+\d+)?/g) || [];
    const team=card.tiles?.find(t=>t && t.top)?.top || [], first=team.find(q=>q && !q.me && q.pos===1), mine=team.find(q=>q && q.me);
    // Under the name: the league race beside the season count. FM's list is the one from before this match unless it was seen to move:
    // then today's goals are added and no place is claimed.
    const mv=card.rank?.now?.v ?? (me && me.v>0?me.v+(e.rankLive?0:today):0), place=me?parseInt(String(me.rk).replace(/^=/,''),10):0, best=Math.max(...board.filter(q=>q && !q.me).map(q=>+q.v||0),0);
    const race=mv && place<=30 && best>0, headTeam=!race && mine && mine.pos>0;
    const sub=race?[mv===total?'':'리그 '+mv+'골',e.rankLive && mv<best?'득점 '+place+'위':'',mv<best?'득점 선두와 '+(best-mv)+'골 차':mv===best?'득점 공동 선두':'득점 선두'].filter(Boolean).slice(-2).join(' · '):
      headTeam?'팀 득점 '+mine.pos+'위'+(first && first.v>mine.v?' · 1위 '+esc(ln(first.n))+' '+first.v+'골':''):esc(s.home)+' '+esc(s.hs)+' : '+esc(s.as)+' '+esc(s.away);
    const men=list(s.side==='h'?m.hMen:m.aMen), live=fjOne(men,'name',cn(e.name),player?.id);
    const facts={d,sh,m,e,s,X,k:cn(e.name),total:total||today,today,minute,shots,on,xg,live,men,player,mine,first,headTeam,place:race && e.rankLive?place:0,leagueGoals:mv,board,crest:logo(s.side==='h'?m.awayLogo:m.homeLogo),face:n=>faceOf(n,'fjl-b'),logo}, boxes=storyBoxes(facts), wides=wideStory(facts).filter(w=>w.kind!=='race' || card.rank?.cup || !leadOn());
    const box=b=>'<div data-k="'+b.kind+'"><span>'+b.label+'</span>'+b.pic+'<b'+(fjUnits(b.value)>13?' class="s"':'')+'>'+b.value+'</b></div>';
    if (all===true) return {boxes:boxes.map(b=>({...b,html:box(b)})),wides};
    // the pane under the page's card already shows the last matches and the race: those boxes give their place to another story
    const below=paneOf(e,card.rank,team,false), seen=all==='model' || !below?[]:[below.g?'form':'',below.k?.h==='팀 득점 순위'?'team':''], rest=boxes.filter(b=>!seen.includes(b.kind));
    const {pick:three,big:one}=pickBoxes(rest.length>=3?rest:boxes,sh.mid?[sh.mid,sh.side,sh.hs,sh.as].join('|'):'',wides), told=q=>!one && three.some(b=>b.kind===q);
    // FM adds the shot, the xG and the rating some seconds after the goal: until then this line tells his match so far
    const line=[];
    if (shots>=today && !told('shot')) line.push('슈팅 <b>'+shots+'</b>');
    if (shots>=today && on!=null && on>=today && on<=shots && !told('shot')) line.push('유효 <b>'+on+'</b>');
    if (xg!=null && !told('chance')) line.push('기대 득점 <b>'+xg.toFixed(2)+'</b>');
    if (live && line.length<2) { const pa=r7Count(live.passes), ok=r7Count(live.passesOk), km=+live.km;
      if (pa>=5 && ok!=null && ok<=pa && !told('pass')) line.push('패스 <b>'+ok+'/'+pa+'</b>');
      if (km>=1 && km<20 && !told('km')) line.push('뛴 거리 <b>'+km.toFixed(1)+'km</b>'); }
    const big=!!one || today>=3 || /극장골|역전골|구단 통산 (50|100)골|이정표|선두|1위/.test(e.record||'') || [10,15,20,30].includes(total);
    const pane=one?.kind==='race'?paneOf(e,card.rank,team,true):below;
    // scorer-fm-v1: the same card as figures and words, for the one drawn inside FM
    if (all==='model') return {m:minute?minute+'′':'',h:head.join(' · '),a:helpAt>=0?parts[helpAt]:'',af:helpAt>=0?card.ast?.name||'':'',big:big?1:0,pre,n:total>0?total:today,was:total>0?total-1:today,u:under,
      name:fjUnits(e.name)>28?fjHelper(e.name):e.name,who:card.who?.faceKey||e.name,sub:plain(sub),no:String(e.number||''),t:mins.length>=2 && mins.length===today && one?.kind!=='hat'?mins.slice(-5).map(t=>t+'′'):[],
      b:one?[]:three.map(b=>[plain(b.label),plain(b.value),...b.pic.p]),w:one?{k:one.kind,t:runs(one.title),n:plain(one.note),p:one.pic.p}:null,d:runs('오늘 '+(line.slice(0,3).join(' · ') || '<b>'+today+'골</b>')),q:pane};
    return '<div class="fjl'+(big?' big':'')+(still?' st':'')+'"><div class="fl-c"><div class="fl-L"><div class="fl-t"><b>GOAL '+(minute?esc(minute)+'′':'')+'</b><span>'+esc(head.join(' · '))+'</span>'+
      (helpAt>=0?(/<img\b/i.test(helpImg)?'<i>'+helpImg+'</i>':'')+'<span>'+esc(parts[helpAt])+'</span>':'')+'</div>'+
      '<div class="fl-h"><div class="fl-n"><small class="fl-pr">'+pre+'</small>'+count+'<small>'+under+'</small></div><div class="fl-w" style="--n:'+fjWide(fjUnits(e.name)>28?fjHelper(e.name):e.name).toFixed(1)+'"><b'+(fjUnits(e.name)>19?' class="ln"':'')+'>'+esc(fjUnits(e.name)>28?fjHelper(e.name):e.name)+'</b><div class="fl-u">'+sub+'</div></div></div>'+
      (mins.length>=2 && mins.length===today && one?.kind!=='hat'?'<div class="fl-m">'+mins.slice(-5).map(t=>'<b>'+BALLV+t+'′</b>').join('')+'</div>':'')+
      (one?one.html:three.length?'<div class="fl-b">'+three.map(box).join('')+'</div>':'')+'<div class="fl-d">오늘 '+(line.slice(0,3).join(' · ') || '<b>'+today+'골</b>')+'</div></div>'+
      '<div class="fl-P" data-n="'+esc(total>0?total:today)+'" data-lv="'+(total>10?3:total>7?2:total>4?1:0)+'" data-w="'+esc(fjUnits(e.name)>16?fjHelper(e.name):e.name)+'">'+'<span>'+logo(s.side==='a'?m.awayLogo:m.homeLogo)+'</span>'+(/<img\b/i.test(img)?img.replace('<img','<img data-p'):'')+(e.number?'<b>'+esc(e.number)+'</b>':'')+'</div></div>'+paneHtml(pane)+'</div>';
  }
  function labModel(card,d,sh) { try { return glassLab(card,d,sh,true,'model') || null; } catch (_) { return null; } }
  function labLease(card,d,sh,still) { const html=glassLab(card,d,sh,still); return html?'<style>'+labCSS+'</style>'+html:''; }
  // The lease body: the style travels with the card, so the chat window needs no copy of this module.
  function glassLease(card,look,d,sh) { const html=glass(card,look,d,sh); return html?'<style>'+glassCSS+'</style>'+html:''; }
  function goal(d,sh,cache=null,compact=false) {
    if (!d || !sh || sh.var || sh.old || sh.shootout || sh.replay || !['h','a'].includes(sh.side)) return null;
    const m=fjMatch(d,sh), home=sh.side==='h';
    if (m.var || /^(1|true)$/i.test(m.replay)) return null;
    const mine=m.mineHome??sh.mineHome;
    if (typeof mine==='boolean'?mine!==home:!!cn(d.club) && cn(d.club)===cn(home?sh.away:sh.home))
      return {w:120,h:38,hot:[],html:'<strong>GOAL</strong>'};
    if (sh.og || sh.fjIn?.ambiguous) return null;
    const frame=sm2Frame(d,sh);
    const card=(!cache && frame?.card) || goalModel(d,sh,cache,frame) || easySparseGoal(d,sh);
    if (!card?.easy) return null;
    const h=compact?102:easySetting('line')==='1'?38:easySetting('mini')==='1'?102:
      248+(card.easy.ribbon?26:0)+(easySetting('detail')==='1'?150:0);
    return {w:520,h,hot:[0,38,438,38],html:easyCard(card,sh.skin,d,sh,compact)};
  }
  // The compact host entry point shares the same released model and controls.
  function calm(d,sh,cache=null) { return goal(d,sh,cache,true); }

  // boot-race-v2 (jacob 12-22, the race card in a quiet spell too): the league scorers' board with no goal to hang it on. Same board,
  // same checks as the scorer card (this season, not after this fixture, our division, whole rows); our man = the squad's top scorer.
  function raceRows(d, m) {
    try {
      if (!m || !(m.league===true || m.league==='True') || !d || !d.stats) return null;
      const date=fjDay(m.date)||fjDay(d.gameDate), season=/^(\d{4})(?:$|[/-])/.exec(d.season), start=season?season[1]+(season[0].length>4?'-07-01':'-01-01'):'';
      const current=b=>!b?.date || !!(fjDay(b.date) && fjDay(b.date)>=start && (!date || fjDay(b.date)<=date));
      if (!current(d.stats)) return null;
      const boards=boardsFor(d,'').filter(current); if (!boards.length) return null;
      const top=(Array.isArray(d.squad)?d.squad:[]).filter(p=>p && p.name && !p.loanedOut && (+p.goals||0)>0).sort((x,y)=>(+y.goals||0)-(+x.goals||0))[0];
      const rank={}, keep=r7Why; r7Why=[];
      try { r7Board(d,boards,false,top?cn(top.name):'',rank,null); } finally { r7Why=keep; }
      const g=rank.race && rank.race.g;
      const bd=fjDay(d.stats.date);
      return Array.isArray(g) && g.length>=3 ? {g,league:rank.league||'',pre:!!(bd && date && bd<date)} : null;
    } catch (e) { return null; }
  }
  // cast-lead-v1: the scorers of the league as they were before this match, for the ranking after a goal of ours (mod-bcast.js). Null when a league match of ours
  // came after they were read: then today's goals would be put on top of an old figure. pre = they are from a day before this one for certain.
  let leadNo='';   // lead-why-v1: why there was no board, for the log
  function leadRows(d, m) {
    const no=why=>{ leadNo=why; return null; };
    try {
      leadNo=''; if (!m || !d || !d.stats) return no('no statistics read yet');
      const bd=fjDay(d.stats.date), date=fjDay(m.date)||fjDay(d.gameDate); if (!bd || !date || bd>date) return no('statistics of '+(d.stats.date||'no day')+', match of '+(m.date||d.gameDate||'no day'));
      if (list(d.recent).some(g=>{ const day=g && fjDay(g.date); return day && day>bd && day<date; })) return no('statistics of '+d.stats.date+' are older than our last league match');
      const boards=boardsFor(d,''), rank={all:{}}, keep=r7Why; if (!boards.length) return no('no league boards in the statistics'); r7Why=[];
      try { r7Board(d,boards,false,'',rank,null); } finally { r7Why=keep; }
      const g=rank.all.g;
      return g && g.length>=3?{g:g.map(r=>({n:r.n,club:r.club,logo:r.logo,v:r.v,id:r.id,ours:r.ours})),pre:bd<date}:no('the board of the scorers has '+(g?g.length:0)+' names');
    } catch (e) { return no('reading the board failed: '+(e && e.message)); }
  }
  // The graphic after the goal tells the league's scorers; while it is on, the card before it does not (the same thing twice, jacob 12-26 "겹치는거는 정리하고").
  const leadOn=()=>{ try { return /(^|,)lead(,|$)/.test(localStorage.getItem('yagobi.cast.on')||''); } catch (e) { return false; } };
  Y.mods = Y.mods || {}; Y.mods.fjcard = { leads: leadRows, leadWhy: ()=>leadNo, leadOn, goal, calm, easyCard, glass, glassLease, glassLab, labLease, labModel, moment, goalModel, data, mom, race: raceRows, _leaders: leaders, _milestone: milestone };
})();
