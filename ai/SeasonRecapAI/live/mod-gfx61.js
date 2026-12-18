/* 6.1 | Room graphics. Read-only projections; existing room nodes stay owned by their renderers. */
(function (Y) {
  'use strict';
  if (!Y || !Y.state || !Y.mods || Y.mods.gfx61) return;
  var S=Y.state, parts=Object.create(null), sheet=null, ready=false, active=null, watching=null;
  function add(key,fn){parts[key]=fn;}
  function e(x){return String(x==null?'':x).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
  });}
  function n(x){
    if(typeof x!=='number' && (typeof x!=='string'||!x.trim()))return null;
    return isFinite(+x)?+x:null;
  }
  function color(c){return 'var(--g61-'+(/^(g|b|r|muted)$/.test(c)?c:'a')+')';}
  function pct(v){return Math.round(Math.max(0,Math.min(100,n(v)||0))*100)/100;}
  function div(c,s,attr){return '<div class="g61-'+c+'"'+(attr||'')+'>'+s+'</div>';}
  function grid(cols,html){return div('grid',html,' style="--g61-cols:'+e(cols)+'"');}
  function tag(l,c){return '<span class="g61-tag" style="color:'+color(c)+'">'+e(l)+'</span>';}
  function empty(l){return div('empty',e(l||'기록을 기다리고 있습니다.'));}
  function head(i,t,s,r){
    return div('head',(i==null?'':'<b>'+e(('0'+i).slice(-2))+'</b>')+'<strong>'+e(t)+'</strong>'+(s?'<small>'+e(s)+'</small>':'')+(r?div('right',r):''));
  }
  function panel(i,t,s,h,r){return div('panel',head(i,t,s,r)+div('content',h||empty()));}
  function tile(l,v,s,fig){return div('tile',div('text','<span>'+e(l)+'</span><strong>'+e(v==null?'—':v)+'</strong>'+(s?'<small>'+e(s)+'</small>':''))+(fig||''));}
  function form(s,ko){
    var a=String(s||'').toUpperCase().match(/[WDL]/g)||[];
    return a.length?'<span class="g61-form">'+a.slice(-12).map(function(k){
      var label=({W:'승',D:'무',L:'패'})[k];
      return '<b title="'+label+'" style="color:'+color(({W:'g',D:'muted',L:'r'})[k])+'">'+(ko?label:k)+'</b>';
    }).join('')+'</span>':'';
  }
  function bar(v,c){return '<span class="g61-rail"><i style="width:'+pct(v)+'%;background-color:'+color(c)+'"></i></span>';}
  function bars(v,l,c){
    var a=v.map(n), top=Math.max.apply(null,[1].concat(a));
    return div('bars',a.map(function(x,i){
      return div('col','<b>'+e(x==null?'—':x)+'</b><i style="height:'+pct(x*100/top)*.58+'%;background-color:'+color(Array.isArray(c)?c[i]:c)+'"></i><span>'+e(l&&l[i])+'</span>');
    }).join(''));
  }
  function ring(p,l,c){
    return '<span class="g61-ring"><svg viewBox="0 0 72 72" aria-hidden="true"><g fill="none" stroke-width="6" transform="rotate(-90 36 36)"><circle cx="36" cy="36" r="31" stroke="var(--g61-line)"/><circle cx="36" cy="36" r="31" pathLength="100" stroke="'+color(c)+'" stroke-dasharray="'+pct(p)+' 100"/></g></svg><b>'+e(l)+'</b></span>';
  }
  function spark(v,c,reverse){
    var a=v.map(n), valid=a.filter(function(x){return x!=null;});
    if(valid.length<2)return empty('두 경기 이상의 기록이 필요합니다.');
    var lo=Math.min.apply(null,valid), hi=Math.max.apply(null,valid), marks='', path='', points=[];
    function flush(){
      if(points.length>1){
        var first=points[0].split(',')[0], last=points[points.length-1].split(',')[0], coords=points.join(' ');
        path+='<polygon points="'+first+',74 '+coords+' '+last+',74" fill="currentColor" opacity=".12"/><polyline points="'+coords+'" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/>';
      }
      points=[];
    }
    a.forEach(function(val,i){
      if(val==null){flush();return;}
      var x=4+392*i/(a.length-1), y=hi===lo?38:6+64*(reverse?val-lo:hi-val)/(hi-lo);
      var xy=x.toFixed(2)+','+y.toFixed(2); points.push(xy);
      marks+='<path d="M'+xy+'h.001" vector-effect="non-scaling-stroke" stroke="currentColor" stroke-width="6" stroke-linecap="round"><title>'+e(val)+'</title></path>';
    });flush();
    return '<svg class="g61-spark" role="img" aria-label="'+e(a.map(function(x){return x==null?'—':x;}).join(' → '))+'" style="color:'+color(c)+'" viewBox="0 0 400 76" preserveAspectRatio="none"><path d="M0 7H400M0 38H400M0 69H400" stroke="var(--g61-line)" stroke-dasharray="4 4"/>'+path+marks+'</svg>';
  }
  function initials(name){
    var s=String(name||'').trim().split(/\s+/);
    return (s.length>1?s[0].slice(0,1)+s[s.length-1].slice(0,1):s[0].slice(0,2)).toUpperCase();
  }
  function chip(name,club){var label=initials(name);if(club&&label===name&&/^[가-힣]{2}$/.test(label))label=label[0];return '<span class="g61-chip'+(club?' g61-club':'')+'" title="'+e(name)+'" aria-hidden="true">'+e(label||'—')+'</span>';}
  function pitch(list,id){
    var cols=Object.create(null),dots='';
    (list||[]).slice(0,11).forEach(function(p){if(p&&n(p.line)!=null)(cols[+p.line]||(cols[+p.line]=[])).push(p);});
    var rows=Object.keys(cols).sort(function(a,b){return a-b;});
    if(!rows.length)return empty('선발 위치 정보가 없습니다.');
    rows.forEach(function(k,i){
      var a=cols[k].sort(function(x,y){return (+x.index||0)-(+y.index||0);});
      a.forEach(function(p,j){
        var x=rows.length===1?50:10+80*i/(rows.length-1),y=100-(j+.5)*100/a.length;
        dots+='<span class="g61-dot" title="'+e((p.pos||'')+' '+p.name)+'" style="left:'+x+'%;top:'+y+'%;'+(id!=null&&String(id)===String(p.id)?'background:var(--g61-a)':'')+'">'+e(initials(p.name))+'</span>';
      });
    });
    return div('pitch','<svg viewBox="0 0 300 152" aria-hidden="true" preserveAspectRatio="none"><g fill="none" stroke="#d6fbed" stroke-opacity=".48"><rect x="5" y="5" width="290" height="142"/><circle cx="150" cy="76" r="23"/><path d="M150 5V147M5 35H49V117H5M295 35H251V117H295M5 58H20V94H5M295 58H280V94H295"/></g></svg>'+dots);
  }
  function heat(v){
    var r=n(v);if(r==null||r<=0||r>10)return '<span class="g61-heat">—</span>';
    return '<span class="g61-heat" style="--hot:'+color(r>=7.5?'g':r>=7?'b':r>=6.5?'muted':'r')+'">'+r.toFixed(1)+'</span>';
  }
  var K={e:e,n:n,grid:grid,head:head,panel:panel,tile:tile,tag:tag,form:form,bar:bar,bars:bars,ring:ring,spark:spark,pitch:pitch,chip:chip,heat:heat,empty:empty,
    row:function(h){return div('row',h);},between:function(h){return div('between',h);}};
  // home-a2-v1 (jacob 12-19 'A느낌좋다 더 업글해바'): 시즌 줄 = 리그 경쟁 (차이 막대 · 기록 · 진행) · 그다음 일정 (상대 순위 색 · 고비) · 시즌 흐름 (승점 페이스 선). Numbers once; no 01/02/03.
  add('now', function (root, d, K, Y) {
    var skin = document.documentElement.getAttribute('data-uiskin'), s = d.status || {}, m = d.liveMatch && d.liveMatch.match;
    if (skin === 'pixel-town' || d.phase === 'review' || d.seasonComplete || (m && m.live) ||
        !d.club || (Y.state && Y.state.noClub) || root.querySelector('.gpt-home,.card.livematch')) return;
    var at = root.querySelector(':scope > .card.hh') || root.querySelector(':scope > .gx7-today,:scope > .card.today,:scope > .cols.now3');
    var n = K.n, e = K.e, played = n(s.played), left = n(s.remaining), pos = n(s.position), pts = n(s.points);
    if (!at || !(played > 0) || !(pos > 0) || pts === null) return;
    var table = Array.isArray(d.table) ? d.table.filter(function (x) { return x && x.team; }) : [];
    var mine = table.find(function (x) { return x.mine; });
    if (mine && (n(mine.points) !== pts || n(mine.pos) !== pos || n(mine.played) !== played)) table = [];
    if (d._tableOld) table = [];
    var size = table.length || n(s.size) || 0, total = left !== null && left >= 0 ? played + left : null;
    var near = mine && table.find(function (x) { return !x.mine && n(x.pos) === (pos === 1 ? 2 : pos - 1); });
    var gap = near && n(near.points) !== null ? pts - near.points : null;
    var chase = pos > 1 && near && near.zone === 'up' && mine.zone !== 'up';
    function kpi(l, v, u, c) { return '<div><span>' + e(l) + '</span><strong' + (c ? ' style="color:var(--g61-' + c + ')"' : '') + '>' + e(v) + '<small>' + u + '</small></strong></div>'; }
    var race = '<div class="g61-places">' + kpi('순위', pos, '위') + kpi('승점', pts, '점') +
      (gap !== null ? kpi(chase ? '승격권과' : near.pos + '위와', gap === 0 ? '동률' : (gap > 0 ? '+' : '') + gap, gap === 0 ? '' : '점', gap > 0 ? 'g' : gap < 0 ? 'r' : 'muted') : '') + '</div>';
    if (gap !== null) {
      var top = Math.max(pts, near.points, 1) * 1.08, us = 100 * pts / top, th = 100 * near.points / top;
      race += '<div class="g61-gap"><i class="me" style="width:' + us.toFixed(1) + '%"><b>우리 ' + e(pts) + '</b></i><i class="mk" style="left:' + th.toFixed(1) + '%"></i>' +
        (Math.abs(us - th) >= 16 ? '<span style="' + (th > 30 ? 'right:' + (100 - th + 1).toFixed(1) + '%' : 'left:' + (th + 1).toFixed(1) + '%') + '">' + e(near.pos + '위 ' + near.points) + '</span>' : '') + '</div>' +
        '<small class="g61-gapn">흰 선 = ' + e(near.pos + '위 ' + near.team + ' ' + near.points + '점') + '</small>';
    }
    var w = n(s.won), dr = n(s.drawn), l = n(s.lost), gf = n(s.goalsFor), ga = n(s.goalsAgainst), ppg = pts / played;   // league table points ÷ league games (status.ppg can count other comps)
    race += '<div class="g61-kv">' + (w != null && dr != null && l != null ? '<div><span>전적</span><b>' + w + '-' + dr + '-' + l + '</b></div>' : '') +
      (gf != null && ga != null ? '<div><span>득실</span><b>' + gf + ' : ' + ga + '</b></div>' : '') +
      '<div><span>경기당 승점</span><b>' + ppg.toFixed(2) + '</b></div>' + (left !== null && left >= 0 ? '<div><span>남은 경기</span><b>' + left + '</b></div>' : '') + '</div>';
    if (total) race += '<div class="g61-prog"><div><span>시즌 진행 ' + played + ' / ' + total + '</span><span>' + Math.round(100 * played / total) + '%</span></div>' + K.bar(100 * played / total, 'a') + '</div>';
    var f = String((mine && table.length && mine.form) || s.form || '').slice(-5);
    var first = K.panel(null, chase ? '승격 경쟁' : '리그 경쟁', e(d.division || ''), race, /^[WDL]+$/.test(f) ? K.form(f, true) : '');
    var fixtures = !d._nxHeld && Array.isArray(d.next) ? d.next.filter(function (x) { return x && x.opp; }) : [];
    var nxDup = fixtures.length > 1 && root.querySelector(':scope > .card.hh');   // Fable FIX-2: 다음 경기 card shows the first one
    fixtures = fixtures.slice(nxDup ? 1 : 0, nxDup ? 4 : 3);
    var hard = null;
    var stops = fixtures.map(function (x) {
      var t = x.league !== false && table.find(function (r) { return r.team === x.opp; }), tp = t && n(t.pos) > 0 ? +t.pos : null;
      var lv = tp == null || !size ? 'x' : tp <= Math.max(2, Math.ceil(size / 4)) ? 'hard' : tp <= Math.ceil(size * .6) ? 'mid' : 'easy';
      if (lv === 'hard' && (!hard || tp < hard.tp)) hard = { tp: tp, opp: x.opp, date: x.date };
      var side = x.home == null ? '' : x.home ? '홈' : '원정';
      return '<div class="g61-stop ' + lv + '">' + K.chip(x.opp, true) + '<small>' + e(String(x.date || '—').replace(/^\d{4}-(\d\d)-(\d\d).*$/, '$1.$2')) + (side ? ' · ' + side : '') + '</small><b>' + e(x.opp) + '</b><span>' +
        e(tp ? tp + '위' + (n(t.points) === null ? '' : ' · ' + t.points + '점') : x.comp || '') + '</span></div>';
    }).join('');
    var games = K.panel(null, nxDup ? '그다음 일정' : '다가오는 일정', '', stops ? '<div class="g61-stops n' + fixtures.length + '">' + stops + '</div>' +
        (hard ? '<div class="g61-hard">⚠ <b>고비는 ' + e(String(hard.date || '').replace(/^\d{4}-(\d\d)-(\d\d).*$/, '$1.$2') + ' ' + hard.opp) + '</b> · ' + hard.tp + '위 상대</div>' : '') +
        '<div class="g61-leg"><span><i class="easy"></i>쉬움</span><span><i class="mid"></i>보통</span><span><i class="hard"></i>고비</span><small>테두리 색 = 상대 순위</small></div>'
      : K.empty(d._nxHeld ? '상대 확인 중' : '다음 경기 일정 대기 중'),
      '<button type="button" class="g61-to" data-go="matches">전체 일정 ↗</button>');
    // 시즌 흐름 = our real points curve by round + the rival's average pace (only their current total is known) + dashed projection at today's pace.
    var rounds = d.chart && d.chart.rounds, cur = [];
    if (Array.isArray(rounds)) rounds.forEach(function (r) { var a = r && n(r.round), p = r && n(r.points); if (Number.isSafeInteger(a) && a > 0 && a <= played + 1 && p != null) cur[a] = p; });
    var plot = K.empty('리그 경기가 두 번 이상 쌓이면 그려져요.'), sideTag = '';
    var lastR = cur.length - 1;
    if (lastR >= 2 && total) {
      var xs = function (r) { return 34 + 340 * r / total; }, proj = Math.round(pts / played * total);
      var rv = gap !== null ? near : null, rvProj = rv ? Math.round(rv.points / played * total) : null;
      var hi = Math.max(proj, rvProj || 0, 1) * 1.06, ys = function (p) { return 168 - 150 * p / hi; };
      var pts2 = ['34,168'], last = 0;
      for (var r = 1; r <= lastR; r++) if (cur[r] != null) { pts2.push(xs(r).toFixed(1) + ',' + ys(cur[r]).toFixed(1)); last = r; }
      var nowX = xs(last).toFixed(1), nowY = ys(cur[last]).toFixed(1), endX = xs(total).toFixed(1);
      var svg = '<svg class="g61-pace" viewBox="0 0 420 190" role="img" aria-label="' + e('승점 ' + cur[last] + ' · 이 속도면 ' + proj + '점') + '">' +
        '<rect x="' + nowX + '" y="10" width="' + (xs(total) - xs(last)).toFixed(1) + '" height="158" fill="currentColor" opacity=".03"/>' +
        '<path d="M34 168H' + endX + '" stroke="var(--g61-line)"/><path d="M' + nowX + ' 10V168" stroke="var(--g61-line)" stroke-dasharray="3 3"/>' +
        '<text x="' + (+nowX + 4) + '" y="22">지금 ' + last + 'R</text>' +
        (rv ? '<path d="M34 168L' + nowX + ' ' + ys(rv.points).toFixed(1) + '" stroke="var(--g61-muted)" stroke-width="2.5" fill="none"/><path d="M' + nowX + ' ' + ys(rv.points).toFixed(1) + 'L' + endX + ' ' + ys(rvProj).toFixed(1) + '" stroke="var(--g61-muted)" stroke-width="2" stroke-dasharray="6 5" fill="none"/>' +
          '<text x="' + (+endX + 5) + '" y="' + (ys(rvProj) + 4).toFixed(1) + '">' + rvProj + '</text>' : '') +
        '<polygon points="' + pts2.join(' ') + ' ' + nowX + ',168" fill="var(--g61-a)" opacity=".13"/><polyline points="' + pts2.join(' ') + '" stroke="var(--g61-a)" stroke-width="3.5" fill="none" stroke-linejoin="round"/>' +
        '<path d="M' + nowX + ' ' + nowY + 'L' + endX + ' ' + ys(proj).toFixed(1) + '" stroke="var(--g61-a)" stroke-width="2.5" stroke-dasharray="6 5" fill="none"/>' +
        '<circle cx="' + nowX + '" cy="' + nowY + '" r="5" fill="var(--g61-a)"/>' +
        '<text class="a" x="' + (+nowX - 8) + '" y="' + (+nowY - 9) + '" text-anchor="end">' + cur[last] + '</text>' +
        '<text class="a" x="' + (+endX + 5) + '" y="' + (ys(proj) + 4).toFixed(1) + '">' + proj + '</text>' +
        '<text x="34" y="184">1R</text><text x="' + endX + '" y="184" text-anchor="end">' + total + 'R</text></svg>';
      plot = svg + '<div class="g61-pleg"><span><i style="background:var(--g61-a)"></i>우리 경기당 ' + ppg.toFixed(2) + '</span>' +
        (rv ? '<span><i style="background:var(--g61-muted)"></i>' + e(rv.pos + '위 ' + rv.team) + ' ' + (rv.points / played).toFixed(2) + '</span>' : '') + '<small>점선 = 지금 속도 그대로</small></div>';
      sideTag = K.tag('예상 ' + proj + '점', 'g');
      var lead = 0; for (var q = last; q >= 1; q--) { var rr = rounds.find(function (x) { return x && +x.round === q; }); if (rr && +rr.pos === pos) lead++; else break; }
      if (lead >= 3 && pos <= 3) plot += '<div class="g61-lead">📌 <b>' + (last - lead + 1) + 'R부터 계속 ' + pos + '위</b><span> · ' + lead + '경기째</span></div>';
    }
    return { at: at, after: true, html: K.grid('1.2fr 1fr 1fr', first + games + K.panel(null, '시즌 흐름', '이 속도면 시즌 끝에', plot, sideTag)) };
  });
  // 1403 / Follow the original next-match tab. The live board and alternate layouts keep their own renderers.
  add('game', function (root, d, K, Y) {
    var host = root.querySelector('.gx.gx-next'), m = d.liveMatch && d.liveMatch.match;
    if (!host || d.phase === 'review' || !d.club || (m && m.live) || root.querySelector('.gmd-just,.mtc-sb,[data-prehub],.psa')) return null;
    var f = d.next && d.next[0], hero = host.querySelector('.mdt > .mt-hero');
    if (!f || !f.opp || d._nxHeld || f.friendly || (Y && Y.prsSeason && Y.prsSeason(d))) return null;
    var tOld = !(Array.isArray(d.table) && d.table.length >= 4) && d._tableOld && Array.isArray(d._tableShow) && d._tableShow.length >= 4;   // md-pair-v1: saved table like the rest of the page
    var rows = tOld ? d._tableShow : (Array.isArray(d.table) ? d.table : []), me = rows.find(function (r) { return r && r.mine; });
    var op = rows.find(function (r) { return r && !r.mine && r.team === f.opp; });
    var league = f.league !== false && (f.league === true || (Y && Y.mcLeagueMatch && Y.mcLeagueMatch(d, f)));
    var e = K.e, paired = '', list = Array.isArray(d.lineup) ? d.lineup.filter(function (p) { return p && p.name; }).slice(0,11) : [];
    function side(t, c) { return '<b style="color:var(--g61-' + c + ')">' + e(t) + '</b>'; }
    function metric(label, field) {
      var a = K.n(me[field]), b = K.n(op[field]);
      if (a == null || b == null || a < 0 || b < 0) return;
      var max = Math.max(a,b,1);
      paired += '<div class="g61-dual">' + side(a,'a') + '<div>' + K.bar(100*a/max,'a') + '</div><span>' + label + '</span><div>' + K.bar(100*b/max,'b') + '</div>' + side(b,'b') + '</div>';
    }
    if (league && me && op && me.played > 0 && op.played > 0) {
      metric('승점','points'); metric('득점','gf'); metric('실점','ga'); metric('승리','won'); metric('패배','lost');
    }
    function club(n, r, c) {
      return '<div>' + side(n,c) + (paired ? ' <small>' + e(r.played) + '경기</small>' : '') + '</div>';
    }
    var comparison = K.between(club(d.club,me,'a') + club(f.opp,op,'b')) + (paired ? paired + (tOld ? '<small class="g61-old">' + e(String(d._tableOld).slice(0,10)) + ' 저장 순위 기준</small>' : '') : K.empty('같은 리그의 두 팀 기록이 있을 때 비교합니다.'));
    var matches = Array.isArray(f.meetings) ? f.meetings.filter(function (x) { return x && K.n(x.gf) != null && K.n(x.ga) != null; }) : [];
    var last = matches.sort(function (a,b) { return String(b.date).localeCompare(String(a.date)); })[0];
    var score = last ? '<div class="g61-h2h">' + K.chip(d.club,true) + '<b>' + e(last.gf) + ' – ' + e(last.ga) + '</b>' + K.chip(f.opp,true) + '</div>' +
      K.between('<small>' + e(String(last.date || '').slice(0,10).replace(/-/g,'.')) + '</small>' +
      K.tag(last.home == null ? '우리 팀 기준' : last.home ? '홈' : '원정', 'muted')) : K.empty('확인된 맞대결이 없습니다.');
    var hurt = Array.isArray(d.squad) ? d.squad.filter(function (p) { return p && p.injured && p.name; }) : [];
    if (hurt.length) score += '<div class="g61-hurt">' + K.tag('부상 ' + hurt.length + '명','r') + ' ' + e(hurt.slice(0,2).map(function (p) { return p.name; }).join(' · ')) +
      (hurt.length > 2 ? ' 외 ' + (hurt.length-2) + '명' : '') + '</div>';
    return { at: hero || host, after: !!hero, html: K.grid('1.15fr 1fr .85fr',
      K.panel(1,'두 팀의 기록',paired ? '리그 누적' : '',comparison) +
      K.panel(2,'최근 등록 배치','',list.length ? K.pitch(list) : K.empty('등록된 선발 정보가 없습니다.'),d.formation ? K.tag(d.formation,'g') : '') +
      K.panel(3,'직전 맞대결','우리 팀 먼저',score)) };
  });
  // 1404 / Do not interrupt mod-rooms' adjacency between the fixture strip and the FM table.
  add('matches', function (root, d, K, Y) {
    if (d.phase === 'review' || !d.club || (d.liveMatch && d.liveMatch.match && d.liveMatch.match.live) || (Y && Y.prsSeason && Y.prsSeason(d))) return null;
    var anchor = root.querySelector(':scope > .yu5-matches') || root.querySelector(':scope > .mx0,:scope > .mtc-cols');
    if (!anchor) return null;
    var all = (d.chart || {}).rounds, games = K.n((d.status || {}).played), n = K.n;
    // Trailing gaps may be future dates. Never join a missing round or plot last season as this year's data.
    var records = Array.isArray(all) ? all.filter(function (r) {
      return r && (/^[WDL]$/.test(r.res) || n(r.pos) > 0 || n(r.points) != null);
    }) : [];
    var tail = records[records.length-1], end = tail && n(tail.round);
    if (games != null && (!games || records.length > games+1 || end > games+1)) records = [];
    var set = records.slice(-10), league = set.length >= 2, title, note;
    if (league) {
      var first = n(set[0].round);
      if (first > 0 && end >= first && end-first < 10 && set.every(function (x) { return n(x.round) >= first && n(x.round) <= end; })) {
        var index = [];
        set.forEach(function (x) { index[x.round-first] = x; });
        set = Array.from({length:end-first+1},function (_,i) { return index[i] || {}; });
        note = first+'~'+end+'R';
      } else note = '리그 기록 '+set.length+'경기';
    } else {
      set = Array.isArray(d.recent) ? d.recent.filter(function (r) {
        return r && !r.friendly && r.opp && /^[WDL]$/.test(r.res) && n(r.gf) != null && n(r.ga) != null;
      }).slice(0,10).reverse() : [];
      note = '최근 공식전 '+set.length+'경기';
    }
    if (set.length < 2) return {at:anchor,html:K.empty('경기 기록이 두 건 쌓이면 흐름이 표시됩니다.')};
    var form = set.map(function (r) { return /^[WDL]$/.test(r.res) ? r.res : ''; }).join('');
    function trend(id,label,field,unit,tone) {
      var vals = set.map(function (r) { var v = n(r[field]); return field === 'pos' && !(v>0) ? null : v; });
      var ok = vals.filter(function (x) { return x != null; });
      var line = ok.length > 1 ? K.spark(vals,tone,field === 'pos') +
        '<div class="g61-dates">' + vals.map(function (v,i) {
          return '<span><b>' + (v == null ? '–' : K.e(v)) + '</b><small>' +
            K.e(league && set[i].round ? set[i].round+'R' : String(set[i].date || '').slice(5,10).replace('-','.')) + '</small></span>';
        }).join('') + '</div>' : K.empty('기록이 더 필요합니다.');
      var last=ok.length ? ok[ok.length-1] : null, current=null;
      if (league && d.status) {
        if (field==='points') current=n(d.status.points);
        if (field==='pos' && n(d.status.position)>0) current=n(d.status.position);
      }
      var tag=current!=null && current!==last ? '현재 '+current+unit : last!=null ? last+unit : '';
      return K.panel(id,label,note,line,tag ? K.tag(tag,tone) : '');
    }
    var result = K.empty('확인된 승무패가 없습니다.');
    if (form) {
      var counts = ['W','D','L'].map(function (s) { return form.split(s).length-1; });
      result = K.between(K.ring(100*counts[0]/form.length,Math.round(100*counts[0]/form.length)+'%','g') +
        '<div class="g61-distrib">' + counts.map(function (count,i) {
          return '<div><span>'+['승','무','패'][i]+'</span>'+K.bar(100*count/form.length,['g','muted','r'][i])+'<b>'+count+'</b></div>';
        }).join('') + '</div>') + K.form(form);
    }
    title = league ? trend(1,'누적 승점','points','점','g') + trend(2,'순위 추이','pos','위','a') :
      trend(1,'경기별 득점','gf','골','g') + trend(2,'경기별 실점','ga','실점','r');
    return {at:anchor,html:K.grid('1.18fr 1.18fr 1fr',title + K.panel(3,'승률과 결과',note,result))};
  });
// Same saved, single-match sample as the player's match log. Keep blanks aligned.
K.g61Log=function(d,Y,limit){
  var games=[], clean=Y.cleanName||String, names=Object.create(null);
  try{games=Y.perfAll(d).games.filter(function(g){
    return g && !g.multi && !g.replay && Array.isArray(g.ps) && (!g.date||(!d.gameDate||g.date<=d.gameDate)&&(!d.clubJoined||g.date>=d.clubJoined));
  }).slice(0,limit).reverse()}catch(e){}
  (d.squad||[]).forEach(function(p){if(p&&p.name){var n=clean(p.name); names[n]=(names[n]||0)+1}});
  return {games:games,series:function(p){
    var name=clean(p.name||'');
    return games.map(function(g){
      var row=g.ps.find(function(x){return x&&(x.id!=null&&x.id!==''&&String(x.id)!=='0'?String(x.id)===String(p.id):names[name]===1&&clean(x.n||'')===name)});
      return row&&row.r>0&&row.r<=10?+row.r:null
    })
  }}
};
add('squad',function(root,d,K,Y){
  if(root.getAttribute('data-sqt')!=='now')return;
  var anchor=root.querySelector('.sq-urg')||root.querySelector('.kpis');
  if(!anchor)return;
  var all=(d.squad||[]).filter(function(p){return p&&p.name}), log=K.g61Log(d,Y,6), count=log.games.length;
  var ordered=all.filter(function(p){return K.n(p.minutes)>0}).sort(function(a,b){return b.minutes-a.minutes});
  var mood=[0,0,0,0,0], labels=['최상','매우 좋음','좋음','보통','낮음'];
  function level(p){var x=Y.moraleLevel&&Y.moraleLevel(String(p.morale||''));return x==null?null:Math.min(4,5-x)}
  all.forEach(function(p){var i=level(p);if(i!=null)mood[i]++});
  function name(p,full){
    return '<button type="button" class="g61-who" data-pid="'+K.e(p.name)+'"'+(p.id!=null?' data-puid="'+K.e(String(p.id))+'"':'')+' title="'+K.e(p.name)+'">'+(full?K.chip(p.name,false):'')+'<b>'+K.e(p.name)+'</b></button>'
  }
  function meter(value,text,tone){return '<div class="g61-meter">'+K.bar(value,tone)+'<b>'+text+'</b></div>'}
  var top=ordered.slice(0,6), fitness=top.some(function(p){var c=K.n(p.cond);return c!=null&&c>=0&&c<=100;});
  var moodOn=mood.some(Boolean), rowClass='g61-min'+(fitness?'':' g61-no-fit')+(moodOn?'':' g61-no-mood');
  var rows=top.map(function(p){
    var c=K.n(p.cond),i=level(p);
    return '<div class="'+rowClass+'">'+name(p,true)+'<span>'+K.e(p.pos||'–')+'</span>'+meter(100*p.minutes/ordered[0].minutes,(+p.minutes).toLocaleString('ko-KR')+'′','b')+
      (!fitness?'':c!=null&&c>=0&&c<=100?meter(c,c+'%',c<75?'r':c<85?'a':'g'):'<span>–</span>')+(moodOn?'<span>'+(i==null?'–':K.tag(labels[i],i<=2?'g':i===4?'r':'muted'))+'</span>':'')+K.heat(p.apps>0&&p.rating>0&&p.rating<=10?p.rating:null)+'</div>'
  }).join('');
  var head='<div class="'+rowClass+' g61-mh"><span>선수</span><span>위치</span><span>출전 시간</span>'+(fitness?'<span>체력</span>':'')+(moodOn?'<span>사기</span>':'')+'<span>평점</span></div>';
  var r=ordered.map(function(p){return [p,log.series(p)]}).filter(function(a){return a[1].some(Boolean)}).slice(0,5);
  var heat=r.length?'<div class="g61-hm" style="--cols61:'+count+'"><b>선수</b>'+log.games.map(function(g){return '<span title="'+K.e(g.opp||'')+'">'+K.e(String(g.date||'').slice(5,10).replace('-','.'))+'</span>'}).join('')+r.map(function(a){return name(a[0])+a[1].map(function(x){return K.heat(x)}).join('')}).join('')+'</div>':'';
  var side=heat?K.panel(2,'경기별 평점','기록 '+count+'경기 · 이전 → 최근',heat):'';
  var dist=mood.some(Boolean)?K.bars(mood,labels,'b'):K.empty('사기 기록 없음');
  if(heat&&mood.some(Boolean)){
    dist='<div class="g61-moods">'+mood.map(function(x,i){
      return '<div><span>'+labels[i]+'</span><b>'+x+'</b>'+K.bar(100*x/all.length,'b')+'</div>';
    }).join('')+'</div>';
  }
  if(mood.some(Boolean))side+=K.panel(heat?3:2,'사기 분포','',dist);   // mood-hide-v1: no morale read (e.g. Birmingham) → no empty box
  var minutes=K.panel(1,'출전 시간',rows?'시즌 누적 상위 '+top.length+'명':'',rows?head+rows:K.empty('아직 출전 시간이 없습니다.'),'<button type="button" class="ghost" data-nav="squad@mins">전체 보기 →</button>');
  return {at:anchor,after:true,html:side?K.grid('1.35fr 1fr',minutes+'<div class="g61-mright">'+side+'</div>'):'<div class="g61-solo">'+minutes+'</div>'};
});
add('player',function(root,d,K,Y){
  var tabs=root.querySelector('.pd-tabs'), state=Y.state.player, team=(d.squad||[]).filter(function(t){return t&&t.name});
  if(!state||!tabs||!tabs.querySelector('[data-pdtab="profile"].on'))return;
  var hits=team.filter(function(t){
    return state.id!=null&&state.id!==''?String(t.id)===String(state.id):state.row?state.row===t:t.name===state.name
  });
  if(hits.length!==1)return;
  var p=hits[0], m=K.n(p.minutes), score=K.n(p.rating), log=K.g61Log(d,Y,20), history=[];
  log.series(p).forEach(function(r,i){if(r)history.push({r:r,g:log.games[i]})});
  var recent=history.slice(-10), seq=recent.map(function(x){return x.r});
  var chart=seq.length>1?K.spark(seq,'g'):K.empty(seq.length?'평점 두 건부터 흐름을 표시합니다.':'선수별 평점이 기록되면 흐름이 표시됩니다.');
  if(seq.length)chart+='<div class="g61-pcells">'+recent.map(function(t){
    return '<div title="'+K.e([t.g.date,t.g.opp].filter(Boolean).join(' · '))+'">'+K.heat(t.r)+'<small>'+K.e(String(t.g.date||'').slice(5,10).replace('-','.'))+'</small></div>'
  }).join('')+'</div>';
  var key=p.keeper?'minutes':'goals', unit=p.keeper?'분':'골', valid=team.filter(function(x){return x.apps>0&&K.n(x[key])>0}).sort(function(a,b){return b[key]-a[key]});
  var leaders=valid.slice(0,3);
  if(leaders.indexOf(p)<0&&p.apps>0)leaders.push(p);   // pp-goal-v1 (jacob 12-18 '누적 득점 그래프 이상해'): the opened player always has his own row, 0 included
  var bars=leaders.map(function(x){
    return '<div class="g61-teamstat'+(x===p?' g61-focus':'')+'"><b title="'+K.e(x.name)+'">'+K.e(x.name)+'</b>'+K.bar(valid.length?100*(K.n(x[key])||0)/valid[0][key]:0,x===p?'a':'b')+'<strong>'+K.e(K.n(x[key])||0)+unit+'</strong></div>'
  }).join('');
  function tile(k,v,caption){return K.tile(k,K.n(v)!=null&&v>=0?String(v):'–',caption||'')}
  var stats=tile('출전',p.apps,m>0?m.toLocaleString('ko-KR')+'분':'')+tile('득점',p.goals,m>=90&&K.n(p.goals)!=null?'90분당 '+(90*p.goals/m).toFixed(2)+'골':'')+
    tile('도움',p.assists,K.n(p.goals)!=null&&K.n(p.assists)!=null?'공격 포인트 '+(+p.goals+ +p.assists):'')+tile('시즌 평점',p.apps>0&&score>0&&score<=10?score.toFixed(2):null,p.injured?'부상':p.morale&&Y.moraleLevel?(['사기 최저','사기 낮음','사기 보통','사기 좋음','사기 매우 좋음','사기 최상'][Y.moraleLevel(p.morale)]||''):'');
  var title=K.row(K.chip(p.name,false)+'<strong>'+K.e(p.name)+'</strong>');
  return {at:tabs,after:true,html:'<div class="g61-pid">'+title+'</div>'+
    K.grid('1.5fr 1fr',K.panel(1,'경기별 평점',seq.length?'최근 '+seq.length+'건 · 이전 → 최근':'',chart,seq.length?K.tag('평균 '+(seq.reduce(function(a,b){return a+b},0)/seq.length).toFixed(2),'g'):'')+
    K.panel(2,p.keeper?'팀 내 출전 시간':'팀 내 득점','시즌 누적'+(m>=90&&K.n(p.goals)>0&&!p.keeper?' · 90분당 '+(90*p.goals/m).toFixed(2)+'골':''),bars||K.empty('아직 비교할 기록이 없습니다.')))}
});
add('training',function(root,d,K){
  var wk=root.querySelector('.trn-wk');
  if(!wk||root.getAttribute('data-trt')!=='week')return null;
  var squad=(Array.isArray(d.squad)?d.squad:[]).filter(function(p){return p&&p.name;});
  var hurt=squad.filter(function(p){return p.injured;});
  var rows=squad.filter(function(p){return K.n(p.minutes)>0;}).sort(function(a,b){return b.minutes-a.minutes;}).slice(0,6);
  function fit(p){var n=K.n(p.cond);return n!=null&&n>=0&&n<=100?n:null;}
  var fitness=rows.some(function(p){return fit(p)!=null;});
  function who(p){
    return '<button class="g61-trname" type="button" data-pid="'+K.e(p.name)+'"'+(p.id!=null?' data-puid="'+K.e(p.id)+'"':'')+'>'+K.chip(p.name,false)+'<b>'+K.e(p.name)+'</b></button>';
  }
  var list=rows.map(function(p){
    var t=fit(p),m=K.n(p.minutes);
    return '<div class="g61-trline">'+who(p)+'<b>'+m+'′</b>'+
      (fitness?(t==null?'<span>미확인</span>':K.bar(t,'g')+'<b>'+t+'%</b>'):K.bar(m*100/rows[0].minutes,'b'))+'</div>';
  }).join('');
  var day=String(d.gameDate||'').slice(0,10),up=Array.isArray(d.next)&&d.next.filter(function(g){return g&&g.opp&&g.date&&g.date>=day;})[0];
  var next=up?K.tag(String(up.date).slice(5,10).replace('-','.')+' · '+up.opp,'a'):'';
  var caption=fitness?'누적 출전 시간 · 현재 체력':'누적 시간 · 최다 출전 대비';
  var board=K.panel(1,fitness?'출전과 회복':'출전 시간',rows.length?caption:'',list||K.empty('출전 시간이 기록되면 선수별로 비교합니다.'),next);
  var injury=hurt.length?'<div class="g61-trhurt">'+hurt.slice(0,4).map(who).join('')+'</div>':K.empty(squad.length?'선수단에 부상 표시가 없습니다.':'선수단 정보를 기다립니다.');
  if(hurt.length>4)injury+='<details><summary>나머지 '+(hurt.length-4)+'명</summary><div class="g61-trhurt">'+hurt.slice(4).map(who).join('')+'</div></details>';
  return {at:wk,after:true,html:(document.documentElement.getAttribute('data-uiskin')==='pixel-town'?'':board)+K.panel(2,'부상 선수','',injury,squad.length?K.tag(hurt.length+'명',hurt.length?'r':'g'):'')};
});
add('youth',function(root,d,K){
  var at=root.querySelector('.yroom-cols');
  if(!at||!d.youth)return null;
  function arr(a){return Array.isArray(a)?a:[];}
  var ps=arr(d.youth.players).filter(function(p){return p&&p.name;});
  if(!ps.length)return {at:at,html:K.empty('유소년 선수 기록을 기다립니다.')};
  function who(p){
    return '<button class="g61-yn" type="button" data-ynote="'+K.e(p.id!=null?'id:'+p.id:'name:'+p.name)+'">'+K.chip(p.name,false)+'<b>'+K.e(p.name)+'</b></button>';
  }
  function same(a,b){return a&&b&&a.name===b.name&&(a.id==null||b.id==null||String(a.id)===String(b.id));}
  function line(vals,labels){
    if(vals.length===2){
      var high=Math.max(1,vals[0],vals[1]);
      return vals.map(function(v,i){return '<div class="g61-ypair"><span>'+K.e(labels[i])+'</span>'+K.bar(100*v/high,i?'a':'b')+'</div>';}).join('');
    }
    return K.spark(vals,'a',false)+'<div class="g61-yaxis">'+labels.map(function(s){return '<span>'+K.e(s)+'</span>';}).join('')+'</div>';
  }
  var past=d.past,year=parseInt(d.season,10),chart='',title='',sub='';
  // An academy link must come from a youth team appearance or today's own youth list.
  if(past&&(!past.club||past.club===d.club)&&year)arr(past.players).some(function(h){
    if(!h||!h.name||!arr(h.s).length)return false;
    if(!arr(h.c).some(function(v){return v&&/\bU[- ]?\d{2}\b|유소년|유스/i.test(v[2]);})&&!ps.some(function(p){return same(p,h);}))return false;
    var p=arr(d.squad).find(function(t){return same(t,h);});
    if(!p||!(p.apps>0)||K.n(p.goals)==null)return false;
    var years={};
    arr(h.s).forEach(function(v){if(v&&v[1]>0&&v[1]<year&&v[2]>0&&K.n(v[3])!=null)years[+v[1]]=[+v[3],+v[2]];});
    var ts=Object.keys(years).sort().slice(-4);
    if(!ts.length)return false;
    ts.push(String(year));years[year]=[+p.goals,+p.apps];
    title=p.name+'의 시즌별 득점';sub='시즌 시작 연도 · 진행 중인 시즌 포함';
    chart=line(ts.map(function(t){return years[t][0];}),ts.map(function(t){return t+' · '+years[t][0]+'골 / '+years[t][1]+'경기';}));
    return true;
  });
  var ranked=ps.slice().sort(function(a,b){return (K.n(b.mins)||0)-(K.n(a.mins)||0);});
  var heroes=Array.from(root.querySelectorAll('.yhero.ytal .yh-open[data-ynote]')).map(function(b){return b.getAttribute('data-ynote');});
  var choices=ranked.filter(function(p){return heroes.indexOf(p.id!=null?'id:'+p.id:'name:'+p.name)<0;});
  var pick=choices.find(function(p){return p.firstTeam&&!p.onLoan;})||choices[0];
  if(!chart)ranked.some(function(p){
    var tr=p.track;
    if(!tr||tr.name&&tr.name!==p.name)return false;
    var hist=arr(tr.history).filter(function(z){return z&&z.M&&z.A;}).slice(-5);
    if(hist.length<2)return false;
    return [['Dribbling','드리블'],['Pace','주력'],['Acceleration','순간 속도'],['Passing','패스'],['Decisions','판단력']].some(function(k){
      var a=hist.map(function(z){return K.n(z.A[k[0]]);});
      if(a.indexOf(null)>=0)return false;
      title=p.name+'의 '+k[1]+' 변화';sub='월별 관찰 기록';
      chart=line(a,hist.map(function(z,i){return z.M+' · '+a[i];}));
      return true;
    });
  });
  if(!chart){
    var top=ranked.filter(function(p){return p.mins>0;}).slice(0,4);
    title='유망주 출전 시간';sub='누적 출전 분 기준';
    chart=top.length?top.map(function(p){return '<div class="g61-ybar">'+who(p)+K.bar(100*p.mins/top[0].mins,'b')+'<b>'+K.e(p.mins)+'분</b></div>';}).join(''):K.empty('시즌 기록 또는 월별 관찰이 쌓이면 변화가 표시됩니다.');
  }
  if(!pick)return {at:at,html:K.panel(1,title,sub,chart)};
  var senior=pick.firstTeam&&!pick.onLoan;
  var info=K.between(who(pick)+K.tag(senior?'1군':pick.onLoan?'임대 중':'육성 중','g'));
  var nums=[['apps','경기'],['mins','분'],['goals','골'],['assists','도움']].filter(function(k){return K.n(pick[k[0]])!=null;});
  if(nums.length)info+='<div class="g61-ynums">'+nums.map(function(k){return '<b>'+K.n(pick[k[0]])+k[1]+'</b>';}).join('')+'</div>';
  if(pick.onLoan&&K.n(pick.loanApps)!=null)info+=K.tag('임대 '+K.n(pick.loanApps)+'경기','b');
  [['Technique','개인기'],['Passing','패스'],['Dribbling','드리블']].forEach(function(a){
    var n=K.n((pick.attrs||{})[a[0]]);
    if(n>0&&n<=20)info+='<div class="g61-ybar">'+a[1]+K.bar(n*5,'g')+'<b>'+n+'</b></div>';
  });
  return {at:at,html:K.grid('minmax(0,1.3fr) minmax(0,1fr)',K.panel(1,title,sub,chart)+K.panel(2,senior?'1군에서 뛰는 유망주':'유망주 기록','이름을 눌러 성장 노트 열기',info))};
});

// 1501 | Keep the native budget strip, contract centre, war room and saved folders.
  add('market',function(root,d,K){
    var at=root.querySelector(':scope > .mk-strip'), m=d.market||{}, e=K.e, n=K.n;
    if(!at||m.club&&m.club!==d.club)return;
    function date(x){
      var a=String(x||'').slice(0,10);
      return /^\d{4}-\d\d-\d\d$/.test(a)&&isFinite(Date.parse(a))&&new Date(a).toISOString().slice(0,10)===a?a:'';
    }
    var day=date(d.gameDate), past=[], future=[], years=Object.create(null);
    if(day&&Array.isArray(d.squad))d.squad.forEach(function(p){
      var t=p&&p.name&&!p.loanedIn&&date(p.contract);
      if(!t)return;
      if(t<day)past.push(p);
      else{future.push(p);var y=t.slice(0,4);years[y]=(years[y]||0)+1;}
    });
    future.sort(function(a,b){return date(a.contract).localeCompare(date(b.contract));});
    var first=future.length?date(future[0].contract):'', due=future.filter(function(p){return date(p.contract)===first;});
    due.sort(function(a,b){return (n(b.wage)||0)-(n(a.wage)||0);});
    function who(p){
      return '<button type="button" class="g61-xwho" data-pid="'+e(p.name)+'"'+(p.id!=null?' data-puid="'+e(p.id)+'"':'')+'>'+K.chip(p.name)+'<b>'+e(p.name)+'</b></button>';
    }
    var labels=Object.keys(years), values=labels.map(function(y){return years[y];});
    if(labels.length>6){labels=labels.slice(0,5).concat(labels[5]+'+');values=values.slice(0,5).concat(values.slice(5).reduce(function(s,x){return s+x;},0));}
    if(past.length){labels.unshift('경과');values.unshift(past.length);}
    var bars=values.length?K.bars(values,labels,labels.map(function(l){return l==='경과'?'r':l===first.slice(0,4)?'a':'b';})):K.empty('경기 날짜와 계약 만료일이 확인되면 표시합니다.');
    var distribution=K.panel(1,'계약 만료 시점','계약일 확인 · 임대 영입 제외',bars,K.tag('단위 명','muted'));
    var wages=n(m.wagesRaw), cap=n(m.budgetRaw), ratio=cap>0&&wages!=null&&wages>=0?100*wages/cap:null;
    // Compare only unambiguous amounts. Do not substitute a sum of listed deals for season totals.
    function amount(raw,label){
      var v=n(raw), match=String(label||'').replace(/,/g,'').trim().match(/^[£€$₩]?\s*(\d+(?:\.\d+)?)\s*([KMB]?)$/i);
      if(v!==null)return v;
      return match?+match[1]*({'':1,K:1e3,M:1e6,B:1e9})[match[2].toUpperCase()]:null;
    }
    var paid=amount(m.paidRaw,m.paid), received=amount(m.receivedRaw,m.received), max=Math.max(1,paid,received,Math.abs(n(m.netRaw)||0));
    function flow(title,text,v,c){
      if(!text&&v==null)return '';
      return '<div class="g61-xflow"><span>'+title+'</span>'+(v==null?'':K.bar(100*v/max,c))+'<b>'+e(text||(v!=null?v.toLocaleString('ko-KR'):''))+'</b></div>';
    }
    var deals='';   // Fable 2 FIX-4: 지출·수입 already shown on the same screen; keep only the wage ring + 예산 내역
    if(deals)deals='<div class="g61-xdeals">'+deals+'</div>';
    if(false&&m.net)deals+=flow(n(m.netRaw)<0?'순수입':'순지출',m.net,Math.abs(n(m.netRaw)||0),'a');
    var meter=ratio==null?'':'<div class="g61-xcap">'+K.ring(ratio,ratio.toFixed(1)+'%',ratio>100?'r':'b')+'<div>주급 예산 사용률'+(m.wageBudget?'<small>한도 '+e(m.wageBudget)+'</small>':'')+'</div></div>';
    if(meter&&n(m.wageLeftRaw)!=null&&Math.abs(cap-wages-n(m.wageLeftRaw))>1)meter+='<small>표시된 여유액과 차이가 있어 총주급과 한도로 계산했습니다.</small>';
    if(m.spend)meter+='<details class="g61-xbudget"><summary>예산 내역</summary>'+K.between('<span>시작 대비 사용액</span><b>'+e(m.spend)+'</b>')+'</details>';
    var finances=document.documentElement.getAttribute('data-uiskin')==='pixel-town'?'':K.panel(2,'이적료와 주급','시즌 누계',deals+meter||K.empty('이적료와 주급 예산을 기다립니다.'));
    var top=due.length?n(due[0].wage):0;
    function row(p){
      var w=n(p.wage), label=p.wageText||(w!=null?w.toLocaleString('ko-KR'):'—');
      return '<div class="g61-xline">'+who(p)+'<span>'+e(p.pos||'—')+'</span><span>'+e(p.age>0?p.age+'세':'—')+'</span>'+(w!=null&&top>0?K.bar(w*100/top,'a'):'<span></span>')+'<b>'+e(label)+'</b></div>';
    }
    var list=due.length?'<div class="g61-xline g61-xhead"><span>선수</span><span>위치</span><span>나이</span><span></span><span>주급</span></div>'+due.slice(0,7).map(row).join(''):K.empty('예정된 계약 만료일이 없습니다.');
    if(due.length>7)list+='<details><summary>나머지 '+(due.length-7)+'명</summary>'+due.slice(7).map(row).join('')+'</details>';
    if(past.length)list+='<div class="g61-xpast">'+K.tag('계약일 경과','r')+past.slice(0,3).map(who).join('')+(past.length>3?' 외 '+(past.length-3)+'명':'')+'</div>';
    return {at:at,after:true,html:K.grid('1fr 1.15fr','<div class="g61-xstack">'+distribution+finances+'</div>'+K.panel(3,'다음 만료 예정',first?first.replace(/-/g,'.')+' · 주급순':'',list))};
  });


// 1502 | Use the current filtered scout model without requesting or ranking more players.
  add('scout',function(root,d,K,Y){
    var head=root.querySelector(':scope > .sc-head'), s=Y.state, e=K.e, n=K.n;
    if(!head||!head.querySelector('[data-sctab="today"].on')||(s.scTab&&s.scTab!=='today'))return;
    var squad=Array.isArray(d.squad)?d.squad.filter(function(p){return p&&p.name;}):[];
    var model=s.scM&&s.scM.d===d?s.scM:null, youth=d.youth||{}, m=d.market||{};
    var names={GK:'골키퍼',CB:'센터백',FB:'풀백',DM:'수비형 미드',CM:'중앙 미드',AM:'공격형 미드',W:'윙어',ST:'스트라이커'};
    var pos={GK:/^GK/,CB:/^(CB|DC)/,FB:/^(WB|[RL]B|D[RL]$|[RL]WB)/,DM:/^(DM|CDM)/,CM:/^(CM|MC)/,AM:/^(AMC|CAM)/,W:/^(LW|RW|AM[RL]|M[RL]$)/,ST:/^(ST|CF)/};
    var own=Object.create(null), groups=Object.create(null), pair=[], group='', source='후보 명단';
    squad.forEach(function(p){own[p.name]=true;});
    if(Array.isArray(m.arrivals))m.arrivals.forEach(function(t){if(t&&t.player)own[t.player]=true;});
    function read(rows){
      return rows.some(function(x){
        if(!x||!x.name||x.old||x.taken||x.agreed||x.moved||x.mine||own[x.name]||x.club===d.club)return false;
        var p=x.raw||x, g=x.groups&&x.groups[0]||p.group;
        if(!Object.prototype.hasOwnProperty.call(names,g))return false;
        var candidate={name:x.name,age:x.age,club:x.club,attrs:x.attrs||p.attrs||{},range:x.attrR||p.arng||{},id:p.id,arch:p.arch};
        var other=groups[g];
        if(!other){groups[g]=candidate;if(!group){group=g;pair=[candidate];}return false;}
        if(other.name===candidate.name||other.id!=null&&other.id===candidate.id)return false;
        group=g;pair=[other,candidate];return true;
      });
    }
    if(model&&Array.isArray(model.list))read(model.list);
    if(!group&&(!youth.club||youth.club===d.club)&&Array.isArray(youth.scouts)){
      source='유소년 관찰';read(youth.scouts);
    }
    if(!group)return;
    var attrs={Dribbling:'드리블',Acceleration:'순간 속도',Pace:'주력',Technique:'개인기',Crossing:'크로스',Passing:'패스',Finishing:'골 결정력',Decisions:'판단력',FirstTouch:'퍼스트 터치',Tackling:'태클',Marking:'마크',Heading:'헤더',Strength:'몸싸움',Stamina:'지구력',Reflexes:'반사 신경',Handling:'볼 처리',OneOnOnes:'일대일'};
    function value(p,k){var v=n(p.attrs[k]);return !p.range[k]&&v>=1&&v<=20?v:null;}
    var keys=Object.keys(attrs), shared=pair.length===2&&keys.find(function(k){return pair.every(function(p){return value(p,k)!=null;});});
    function candidate(p,i){
      if(!p)return K.panel(2,'두 번째 후보','',K.empty('같은 포지션의 후보를 기다립니다.'));
      var role=p.arch==='insideforward'?'인사이드 포워드':p.arch==='classic'?'전통 윙어':names[group];
      var desc=K.row(K.chip(p.name)+'<b>'+e(role)+'</b>'+(p.club?'<span>'+e(p.club)+'</span>':''));
      var metrics=keys.filter(function(k){return k!==shared&&value(p,k)!=null;}).slice(0,5).map(function(k){
        var v=value(p,k);
        return '<div class="g61-sattr"><span>'+attrs[k]+'</span>'+K.bar(v*5,i?'b':'a')+'<b>'+v+'</b></div>';
      }).join('');
      return K.panel(i+1,p.name,n(p.age)>0?p.age+'세':'',desc+(metrics||K.empty(shared?'공통 비교 외의 세부 능력치는 미확인입니다.':'관찰한 능력치가 아직 없습니다.')),K.tag(i?'B':'A',i?'b':'a'));
    }
    var comparison=K.empty('두 후보 모두에게 확인된 항목이 필요합니다.');
    if(shared){
      var a=value(pair[0],shared), b=value(pair[1],shared);
      comparison=K.between('<strong>'+attrs[shared]+'</strong>'+K.tag(a===b?'동일':(a>b?'A':'B')+' +'+Math.abs(a-b),a>=b?'a':'b'))+K.bars([a,b],['A','B'],['a','b']);
    }
    var resources=squad.filter(function(p){return pos[group].test(String(p.pos||'').toUpperCase());}).sort(function(a,b){return (n(b.minutes)||0)-(n(a.minutes)||0);});
    var peak=resources.length?n(resources[0].minutes):0;
    var lines=resources.slice(0,4).map(function(p){
      var mins=n(p.minutes), rate=n(p.rating);
      return '<div class="g61-xresource"><button class="g61-xwho" type="button" data-pid="'+e(p.name)+'"'+(p.id!=null?' data-puid="'+e(p.id)+'"':'')+'>'+K.chip(p.name)+'<b>'+e(p.name)+'</b></button><span>'+e(p.pos)+'</span>'+
        (peak>0&&mins!=null?K.bar(100*mins/peak,'b'):'<span></span>')+'<b>'+(mins!=null?mins+'′':'—')+'</b><span>'+e(n(p.goals)??'—')+'</span><span>'+e(n(p.assists)??'—')+'</span><b>'+(rate>0?rate.toFixed(2):'—')+'</b></div>';
    }).join('');
    if(lines)lines='<div class="g61-xresource g61-xhead"><span>선수</span><span>위치</span><span></span><span>출전</span><span>득점</span><span>도움</span><span>평점</span></div>'+lines;
    if(m.club&&m.club!==d.club)m={};
    var start=n(m.transferBudgetStartRaw), left=n(m.transferBudgetRaw), cap=n(m.budgetRaw), wages=n(m.wagesRaw), budget='';
    if(start>0&&left!=null&&left>=0)budget=K.row(K.ring(left*100/start,Math.round(left*100/start)+'%','a')+'<span>시작 예산 대비 잔액</span>');
    if(m.policy)budget+=K.between('<span>영입 방침</span><b>'+e(m.policy)+'</b>');
    if(cap>0&&wages!=null&&wages>=0)budget+=K.between('<span>주급 예산 사용률</span><b>'+(100*wages/cap).toFixed(1)+'%</b>')+K.bar(100*wages/cap,wages>cap?'r':'b');
    var upper=K.grid('1fr 1fr .92fr',candidate(pair[0],0)+candidate(pair[1],1)+K.panel(3,'공통 항목 비교','20점 기준',comparison,K.tag(source,'muted')));
    return {at:head,after:true,html:upper+K.grid('1.8fr 1fr',K.panel(4,'우리 팀 '+names[group],resources.length>4?'출전 시간 상위 4명':'등록 위치 기준',lines||K.empty('같은 위치에 등록된 선수가 없습니다.'))+K.panel(5,'영입 여건','',budget||K.empty('예산을 기다립니다.')))};
  });


// 1503. Season totals from the current squad only. The native table keeps its own data and filters.
  add('stats', function(root,d,K,Y){
    var q=Y.state.statsQ||{}, cats=root.querySelector('#statsCat'), side=root.querySelector('#statsSide [data-s="team"].on');
    if(!side||q.side==='league'||!d.club||cats&&(q.per90||q.cat&&q.cat!=='att'))return;
    var anchor=(cats||side).closest('.toolbar');
    if(!anchor)return;
    var e=K.e,n=K.n,table=root.querySelector('.gx7-stat-host');
    var players=(Array.isArray(d.squad)?d.squad:[]).filter(function(p){return p&&p.name&&n(p.apps)>0;});
    if(!players.length)return;
    function value(p,k){
      var x=n(p[k]);
      if(k==='ap'){var g=value(p,'goals'),a=value(p,'assists');return g==null||a==null?null:g+a;}
      return x==null||x<0||k==='rating'&&(!x||x>10)?null:x;
    }
    function rank(k){
      return players.filter(function(p){return value(p,k)>0;}).sort(function(a,b){return value(b,k)-value(a,k);});
    }
    function name(p,icon){
      return '<button class="g61-sname" type="button" data-pid="'+e(p.name)+'"'+(p.id!=null?' data-puid="'+e(p.id)+'"':'')+' title="'+e(p.name+(p.pos?' · '+p.pos:''))+'">'+(icon||'')+'<span>'+e(p.name)+'</span></button>';
    }
    function shirt(p){
      var j=n(p.number);
      if(!Number.isInteger(j)||j<1||j>999)return K.chip(p.name);
      return '<svg class="g61-shirt" viewBox="0 0 52 46" aria-hidden="true"><path d="M16 2h20l8 3 7 12-8 5-3-5v27H12V17l-3 5-8-5L8 5Z" fill="currentColor"/><path d="M13 4v36h26V4l-4-1-9 6-9-6Z" fill="#622638"/><text x="26" y="29" text-anchor="middle" fill="#fff" font-size="13" font-weight="bold">'+j+'</text></svg>';
    }
    var goals=rank('goals'),ratings=rank('rating'),points=rank('ap').slice(0,6);
    function podium(i,k,label,color,list){
      var p=list[0],sum=0;
      if(!p)return K.panel(i,label,'',K.empty(k==='rating'?'평점 기록 대기 중':label+' 기록 대기 중'));
      if(table&&k==='goals'&&players.every(function(x){return value(x,k)!=null;}))sum=list.reduce(function(v,x){return v+value(x,k);},0);
      var peak=value(p,k),tie=list.length>1&&value(list[1],k)===peak;
      function show(x){var v=value(x,k);return sum?(100*v/sum).toFixed(1)+'%':k==='rating'?v.toFixed(2):v;}
      var top='<div class="g61-sfirst">'+name(p,shirt(p))+'<strong>'+show(p)+'</strong></div>';
      var behind=list.slice(1,3).map(function(x){
        return '<div class="g61-sbar">'+name(x)+K.bar(value(x,k)*100/peak,color)+'<b>'+show(x)+'</b></div>';
      }).join('');
      return K.panel(i,label+(sum?' 비중':''),sum?'출전 선수 합계 기준':'',top+behind,K.tag(tie?'공동 1위':'1위',color));
    }
    var leaders=podium(1,'goals','득점','a',goals)+podium(2,'assists','도움','b',rank('assists'))+podium(3,'rating','평점','g',ratings);
    var top=players.filter(function(p){return value(p,'goals')!=null;}).sort(function(a,b){return b.goals-a.goals;}).slice(0,7);
    function rate(p,k){var x=value(p,k);return x==null?null:x/p.apps;}
    function cell(p,k,color){
      var best=Math.max.apply(null,top.map(function(x){return rate(x,k)||0;})),v=rate(p,k);
      return '<span>'+(v==null?'—':K.bar(best?100*v/best:0,color)+'<b>'+v.toFixed(2)+'</b>')+'</span>';
    }
    var rows='<div class="g61-sline g61-sh"><b>선수</b><span>위치</span><span>경기</span><span>득점</span><span>도움</span><span>시간</span><span>평점 순위</span></div>';
    rows+=top.map(function(p){
      var v=value(p,'rating'),place=v?ratings.findIndex(function(x){return value(x,'rating')===v;})+1:0;
      return '<div class="g61-sline">'+name(p,K.chip(p.name))+'<span>'+e(p.pos||'—')+'</span><b>'+n(p.apps)+'</b>'+cell(p,'goals','a')+cell(p,'assists','b')+
        '<span>'+(n(p.minutes)>0?(p.minutes/p.apps).toFixed(1)+'′':'—')+'</span><b>'+(place?place+'위':'—')+'</b></div>';
    }).join('');
    var basis='<details><summary>평점 기준</summary>출전하고 시즌 평점이 있는 선수만 비교합니다. 최소 출전 시간은 없고 동점은 같은 순위입니다. 미수집 값은 —로 표시합니다.</details>';
    var ap=points.map(function(p,i){
      return '<div class="g61-sbar">'+name(p)+K.bar(100*value(p,'ap')/value(points[0],'ap'),i?'b':'a')+'<b>'+value(p,'ap')+'</b></div>';
    }).join('');
    var more=K.grid('minmax(0,1.9fr) minmax(0,1fr)',K.panel(4,'개인 기록','득점·도움·시간은 경기당 평균',top.length?rows+basis:K.empty('득점 기록 대기 중'),K.tag('득점순','a'))+
      K.panel(5,'공격 포인트','득점과 도움의 합계',ap||K.empty('득점과 도움이 기록되면 표시합니다.')));
    if(table)more='<details class="g61-smore"><summary>개인 기록과 공격 포인트 비교</summary>'+more+'</details>';
    return {at:anchor,after:true,html:K.grid('repeat(3,minmax(0,1fr))',leaders)+more};
  });


// 1504 / Keep the native feed, album, interactive deck and achievement controls.
  ['fans','cards','deck','ach'].forEach(function(key){
    add(key,function(root,d,K,Y){
      var find=function(s){return root.querySelector(s);}, arr=function(v){return Array.isArray(v)?v.filter(Boolean):[];};
      var anchor=find({fans:':scope>.cd-tabs',cards:':scope>.cd-top',deck:':scope>.rvx-top',ach:':scope>.ach-tabs'}[key]);
      if(!anchor)return;
      var e=K.e,n=K.n,L=d.level||{},A=d.achievements||{},hasSum=key==='ach'&&find('.ach-sum'),hasLv=key==='ach'&&find('.lvcard');
      function unit(label,sub,figure){
        return '<div>'+(figure||'')+'<div class="g61-text"><b>'+e(label)+'</b><small>'+e(sub)+'</small></div></div>';
      }
      var head=unit(d.club,'클럽하우스 · '+(d.season||'시즌 대기'),K.chip(d.club,true));
      if(!hasLv&&L.level!=null)head+=unit((L.levelText||'Lv.'+L.level)+' '+(L.title||''),L.next||L.xp||'',n(L.progress)!=null?K.ring(100*L.progress,'XP','a'):'');
      else if(L.gained)head+=unit('감독 경험치',L.gained);
      var total=n(A.codexTotal), earned=n(A.codexEarned);
      if(total>0&&earned!=null&&earned>=0&&earned<=total){
        var pc=100*earned/total;
        head+=hasSum?unit('남은 업적',(total-earned)+'개'):unit('업적 도감',earned+' / '+total,K.ring(pc,Math.round(pc)+'%','g'));
      }
      if(A.score&&!hasSum)head+=unit('시즌 평가',A.score);
      var extra='',players=arr(d.squad).filter(function(p){return p.name&&n(p.card)>0&&p.card<=100;}).sort(function(a,b){return b.card-a.card;});
      function player(p,cls,h){
        return '<button type="button" class="g61-c-'+cls+'" data-pid="'+e(p.name)+'"'+(p.id!=null?' data-puid="'+e(p.id)+'"':'')+' title="'+e(p.name)+'">'+h+'</button>';
      }
      function list(ps){
        return ps.map(function(p){return player(p,'row',K.chip(p.name)+'<b>'+e(p.name)+'</b><span>'+e(p.pos)+'</span>'+K.tag(n(p.card)+'점','b'));}).join('');
      }
      function fans(){
        var supp=d.supporters||{},board=d.board||{},score=n((d.fans||{}).mood),src=find('.ch6-src');
        var rows=[['overall','종합'],['matches','경기'],['squad','선수단'],['transfers','이적']].filter(function(x){
          return (!src||x[0]!=='overall')&&(supp[x[0]]||board[x[0]]);
        }).map(function(x){return '<span>'+x[1]+'</span><b>'+e(supp[x[0]]||'—')+'</b><b>'+e(board[x[0]]||'—')+'</b>';}).join('');
        var ident=score!=null&&score>=0&&score<=100&&find('.ch6-temp .big')&&String(Math.round(score))===find('.ch6-temp .big').textContent.trim().split(/\D/)[0];
        var mood=ident?'<div class="g61-c-mood">'+K.ring(score,Math.round(score)+'/100','g')+'<strong>'+e((d.fans||{}).label||'시즌 팬 온도')+'</strong></div>':'';
        var comp=rows?'<div class="g61-c-rate"><small>항목</small><small>서포터</small><small>이사회</small>'+rows+'</div>':K.empty('평가 기록이 쌓이면 항목별로 비교합니다.');
        var table=d._tableOld?[]:arr(d.table).filter(function(t){return t.team&&n(t.pos)>0&&n(t.points)!=null;}).sort(function(a,b){return a.pos-b.pos;});
        var idx=table.findIndex(function(t){return t.mine;}),start=Math.max(0,Math.min(idx-1,table.length-3)),games=arr(d.next),f=!d._nxHeld&&games[0];
        var race=idx<0?'':table.slice(start,start+3).map(function(t){
          return '<div class="g61-c-race">'+K.tag(t.pos+'위',t.mine?'a':'muted')+'<b>'+e(t.team)+'</b><small>'+e(t.played==null?'':t.played+'경기')+'</small><b>'+e(t.points)+'점</b></div>';
        }).join('');
        if(f&&f.opp)race+=K.between('<small>다음 경기</small><b>'+e(f.opp)+'</b>'+K.tag(String(f.date||'').slice(5,10).replace('-','.'),'b'));
        return K.grid('1.2fr 1fr',K.panel(1,'팬과 구단의 평가','',K.row(mood+comp))+K.panel(2,'리그 순위 경쟁','',race||K.empty('다음 일정과 순위가 확인되면 표시합니다.')));
      }
      function cards(){
        if(!players.length)return K.empty('선수단 카드 점수가 등록되면 상위 선수와 분포를 보여 줍니다.');
        var bins=Object.create(null),tops=players.slice(0,5).map(function(p){
          var c=p.card>=80?'a':p.card>=75?'g':p.card>=70?'b':'muted';
          return player(p,'shirt','<span style="--tone:var(--g61-'+c+')">'+K.between('<strong>'+n(p.card)+'</strong>'+K.tag(p.pos||'—',c))+
            '<i aria-hidden="true">'+e(p.number||'')+'</i><b>'+e(p.name)+'</b>'+K.bar(n(p.card),c)+'</span>');
        }).join('');
        players.forEach(function(p){var k=Math.floor(p.card/10)*10;bins[k]=(bins[k]||0)+1;});
        var ks=Object.keys(bins).map(Number).sort(function(a,b){return a-b;});
        var dist=K.bars(ks.map(function(x){return bins[x];}),ks.map(function(x){return x+(x===100?'점':'점대');}),ks.map(function(x){return x>=80?'a':x>=70?'g':x>=60?'b':'muted';}));
        var p=players[0],facts=[['apps','경기'],['goals','득점'],['assists','도움'],['rating','평점']].map(function(x){
          var val=n(p[x[0]]);
          return K.between('<span>'+x[1]+'</span><b>'+(val==null||val<0?'—':x[0]==='rating'?(val&&p.apps>0?val.toFixed(2):'—'):val)+'</b>');
        }).join('');
        var mid=players.length>5?K.panel(3,'다음 순위','6~'+Math.min(players.length,9)+'위',list(players.slice(5,9))):'';
        return K.panel(1,'선수단 카드','현재 선수단 점수 기준','<div class="g61-c-shirts">'+tops+'</div>')+
          K.grid(mid?'1.2fr 1fr 1fr':'1fr 1fr',K.panel(2,'카드 점수 분포',players.length+'명',dist)+mid+K.panel(mid?4:3,'최상위 선수의 시즌 기록',p.name,facts));
      }
      function deck(){
        var chosen=[],lines=Object.create(null);
        arr(d.lineup).slice(0,11).forEach(function(slot){
          if(n(slot.line)==null||!slot.name)return;
          var matches=players.filter(function(p){return slot.id!=null&&p.id!=null?String(p.id)===String(slot.id):slot.name===p.name;});
          if(matches.length!==1||chosen.indexOf(matches[0])>=0)return;
          var p=matches[0];chosen.push(p);(lines[+slot.line]||(lines[+slot.line]=[])).push(p);
        });
        if(!chosen.length)return K.empty('등록 선발과 선수단 카드가 연결되면 배치 예시가 표시됩니다.');
        var order=Object.keys(lines).map(Number).sort(function(a,b){return a-b;});
        var field=order.map(function(k){return '<div>'+lines[k].slice().reverse().map(function(p){
          return player(p,'spot',K.chip(p.name)+'<b>'+n(p.card)+' '+e(String(p.name).split(/\s+/).pop())+'</b>');
        }).join('')+'</div>';}).join('');
        function avg(ps){return (ps.reduce(function(t,p){return t+Number(p.card);},0)/ps.length).toFixed(1);}
        var central=arr(d.lineup).some(function(p){return +p.line===2&&p.pos==='CM';})?'중앙 MF':'수비형 MF';
        var bars=order.reverse().map(function(k){var mean=avg(lines[k]);return '<div class="g61-c-avg"><span>'+e(['골키퍼','수비',central,'중앙 MF','공격형 MF','공격'][k]||('라인 '+k))+'</span>'+K.bar(mean,'a')+'<b>'+mean+'</b></div>';}).join('');
        var rest=players.filter(function(p){return chosen.indexOf(p)<0;});
        var reserve=list(rest.slice(0,5))+(rest.length>5?'<details><summary>나머지 '+(rest.length-5)+'명 보기</summary>'+list(rest.slice(5))+'</details>':'');
        var view=K.grid('1.42fr 1fr',K.panel(1,'카드 배치 예시','등록 선발 기준 · '+chosen.length+'명','<div class="g61-c-field">'+field+'</div>',K.tag(d.formation||'등록 선발','g'))+
          '<div class="g61-c-stack">'+K.panel(2,'라인별 카드 평균','',bars,K.tag('전체 '+avg(chosen),'a'))+K.panel(3,'선발 외 선수',rest.length+'명',reserve||K.empty('추가 카드가 없습니다.'))+'</div>');
        return find('.dk-grid')?'<details class="g61-c-demo"><summary>등록 선발로 본 카드 배치와 라인별 평균</summary>'+view+'</details>':view;
      }
      function ach(){
        var best=arr(A.categories).filter(function(c){return c.label&&n(c.total)>0&&n(c.earned)!=null&&c.earned>=0&&c.earned<=c.total;}).sort(function(a,b){return b.earned/b.total-a.earned/a.total;})[0];
        if(best)head+=unit('수집률 1위',best.label+' · '+Math.round(100*best.earned/best.total)+'%');
        if(find('.glcard'))return '';
        var goals=arr(A.near).filter(function(x){return x.name&&n(x.progress)!=null&&x.progress>=0&&x.progress<=1;});
        return goals.length?K.panel(1,'다음 업적까지','',goals.map(function(x){return '<div class="g61-c-goal"><b>'+e(x.name)+'</b><span>'+e(x.detail)+'</span>'+K.bar(100*x.progress,'g')+'<b>'+Math.round(100*x.progress)+'%</b></div>';}).join('')):'';
      }
      if(key==='fans'&&find('.ch6-fan'))extra=fans();
      if(key==='cards'&&!Y.state.cardLoan&&find('[data-cdtab="album"].on'))extra=cards();
      if(key==='deck'&&find('[data-dktab="deck"].on'))extra=deck();
      if(key==='ach'&&find('[data-achtab="sea"].on'))extra=ach();
      return {at:anchor,after:true,html:'<div class="g61-c-band">'+head+'</div>'+extra};
    });
  });

  function byId(id){return document.getElementById(id);}
  function eligible(){
    var d=S.data;
    return ready && document.body.classList.contains('v6') && d && S.mode==='live' && d.club && !S.noClub &&
      !(Y.prsSeason && Y.prsSeason(d)) && d.phase!=='review' && d.phase!=='preseason' && !d.seasonComplete &&
      !(d.liveMatch && d.liveMatch.match && d.liveMatch.match.live);
  }
  function remove(root,key){
    if(!root)return;
    var box=root.querySelector('.g61-'+key+'.g61');
    if(box)box.remove();
    root.classList.remove('g61-on-'+key,'g61-surface');
  }
  function paint(root,key){
    var result,box=root.querySelector('.g61-'+key+'.g61');
    try {result=parts[key](root,S.data,K,Y);}catch(ignore){}
    if(!result || !result.html){if(box||root.classList.contains('g61-surface'))remove(root,key);return;}
    var ref=result.at, parent=ref?ref.parentNode:root;
    if(!parent||!root.contains(parent))return;
    if(!box){box=document.createElement('div');box.className='g61 g61-'+key;}
    if(box._html61!==result.html){
      var opened=Array.from(box.querySelectorAll('details[open]>summary'),function(x){return x.textContent;});
      box.innerHTML=result.html;box._html61=result.html;
      if(opened.length)box.querySelectorAll('details>summary').forEach(function(x){if(opened.indexOf(x.textContent)>=0)x.parentNode.open=true;});
    }
    if(!root.classList.contains('g61-on-'+key))root.classList.add('g61-on-'+key,'g61-surface');
    var next=ref?(result.after?ref.nextSibling:ref):parent.firstChild;
    if(box!==next && (box.parentNode!==parent || box.nextSibling!==next))parent.insertBefore(box,next);
  }
  function sync(){
    if(watching)watching.disconnect();
    var key=S.view, room=byId('view-'+key), drawer=byId('drawer'), card=byId('drawerCard'), ok=eligible();
    if(!ok || !parts[key] || !(S.userChose || (S.gfxAuto && key==='now')) || !room || !room.classList.contains('on') ||
        (key==='now' && document.documentElement.getAttribute('data-uiskin')==='pixel-town'))room=null;
    if(active && room!==active.node){remove(active.node,active.key);active=null;}
    if(room){paint(room,key);active={key:key,node:room};}
    var profile=ok && parts.player && card && S.player && drawer && !drawer.hidden;
    if(profile)paint(card,'player');
    else if(card&&card.classList.contains('g61-on-player'))remove(card,'player');
    if(!watching)return;
    // Only the active root is watched. Do not observe our own writes, match ticks, hidden views or unrelated subtrees.
    if(room)watching.observe(room,{childList:true,subtree:key==='game',attributes:true,attributeFilter:['data-sqt','data-trt']});
    if(profile){
      watching.observe(card,{childList:true});
      watching.observe(drawer,{attributes:true,attributeFilter:['hidden']});
    }
  }
  function safe(){try{sync();}catch(ignore){}}
  function start(tag){
    if(sheet)return;
    sheet=document.createElement('link');sheet.rel='stylesheet';
    sheet.href='/v6-gfx61.css?b='+encodeURIComponent(tag||'');
    sheet.onload=function(){
      ready=true;
      if(window.MutationObserver)watching=new MutationObserver(safe);
      window.addEventListener('yagobi:uiskin',safe);
      safe();
    };
    sheet.onerror=function(){sheet.remove();sheet=null;};
    document.head.appendChild(sheet);
  }
  Y.mods.gfx61={start:start,sync:safe};
})(window.YG);
