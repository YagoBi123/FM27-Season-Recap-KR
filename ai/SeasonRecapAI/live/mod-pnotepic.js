// Story pictures for the web match board. No DOM reads, layout, timers or network calls.
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  var fixed = Object.freeze({PassCompletionPercentage:1,AverageRatingFloat:1,TotalPossession:1});
  var metric = {
    pass:'PassCompletionPercentage', prog:'ProgressivePasses', final3:'FinalThirdPasses',
    dist:'DistanceRan', avgr:'AverageRatingFloat', cc:'ChancesCreated', corner:'Corners',
    long:'LongShots', block:'ShotsBlockedDefending', wood:'ShotHitWoodwork', tackle:'TackleCompleted',
    foul:'FoulsMade', offside:'Offsides', sotr:'ShotsOnTarget', basic:'ExpectedGoals',
    half:'ExpectedGoals', xgg:'ExpectedGoals', flow:'ExpectedGoals', style:'TotalPossession'
  };
  function arr(a) { return Array.isArray(a) ? a : []; }
  function num(x) { return (typeof x === 'number' || (typeof x === 'string' && x.trim())) && Number.isFinite(+x) ? +x : null; }
  function between(x,a,b) { return Math.min(b,Math.max(a,x)); }
  function plain(s) {
    return String(s == null ? '' : s).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
      .replace(/&(?:amp|quot|apos|#39|#x27|lt|gt);/g,function (k) {
        return {'&amp;':'&','&quot;':'"','&apos;':"'",'&#39;':"'",'&#x27;':"'",'&lt;':'‹','&gt;':'›'}[k];
      });
  }
  function clean(s) {
    var fn=(Y.pnoteH||{}).cleanName || Y.cleanName;
    return plain(fn && s ? fn(String(s)) : s);
  }
  function same(x,y) { return !!x && !!y && clean(x)===clean(y); }
  function myRow(d) { return arr(d.table).find(function (x) {return x && x.mine;}); }
  function byClub(d,name) { return arr(d.table).find(function (x) {return x && same(x.team,name);}); }
  function kv(k,v,sub) { return plain(v) ? {type:'kv',k:plain(k)||'이번 시즌',v:plain(v),sub:plain(sub)} : null; }
  function fallback(c,k) {
    var s=arr(k.s), d=c.d||{}, old=kv(s[0],s[1],s[2]);
    if (old) return old;
    var r=myRow(d);
    if (r && r.pos>0) return kv('리그 순위',r.pos+'위',num(r.points)!=null?'승점 '+r.points:'');
    var recent=arr(d.recent).filter(function (g) {return g && /^[WDL]$/.test(g.res);});
    if (recent.length) return resultChips(recent,'최근 경기',5);
    return kv('이번 시즌',clean(d.club)||plain(d.season)||'기록 대기',d.division);
  }
  function stat(s,side,key) {
    var obj=s && s[side], v=obj && num(obj[key]);
    return v!=null && v>=0 ? (key==='DistanceRan' && v>500 ? v/1000 : v) : null;
  }
  function pair(s,key) {
    var a=stat(s,'us',key),b=stat(s,'th',key);
    return a==null || b==null ? null : [a,b];
  }
  // Same last-12 history as mod-pnote, excluding the current fixture and short samples.
  function usual(c,key) {
    var h=Y.pnoteH||Y, db=h.loadJson && h.loadJson('yagobi.pnote.ts',{}), m=c.m||{};
    var id=[m.date,m.home,m.away].join('|'), n=0, sum=0;
    if (!db) return null;
    Object.keys(db).slice(-12).forEach(function (k) {
      var g=db[k]; if (k===id || !g || !(g.min>=80)) return;
      var x=stat(g,'s',key);
      if (x!=null) {sum+=fixed[key]?x:x*90/g.min; n++;}
    });
    var mn=num(c.old && c.old.min);
    if (mn==null) mn=num(c.min);
    return n>=3 && mn>=15 ? sum/n*(fixed[key]?1:mn/90) : null;
  }
  function bar(id,c,k) {
    var key=metric[id], o=c.old;
    if (!o || (num(o.t)!=null && Date.now()-o.t<15000)) return null;
    var a=pair(o,key); if (!a) return null;
    var rate=id==='sotr'||id==='tackle', dp=key==='ExpectedGoals'?2:(id==='avgr'||id==='dist'?1:0);
    var unit=id==='dist'?'km':(rate||id==='pass'||id==='style'?'%':'');
    var cap='';
    if(rate) {
      var den=pair(o,id==='sotr'?'TotalShots':'TackleAttempts');
      if (!den || !den[0] || !den[1]) return null;
      a=a.map(function(x,i){return between(100*x/den[i],0,100);});
      cap=id==='sotr'?'유효 슈팅 비율':'태클 성공률';
    } else if(id==='flow') {
      var prev=c.flowAt && c.flowAt(c.min-15), back=pair(prev,key);
      if(!back || a[0]<back[0] || a[1]<back[1]) return null;
      a=[a[0]-back[0],a[1]-back[1]];cap='최근 15분 xG';
    } else {
      var u=usual(c,key);
      if(u!=null) {
        var gap=+(a[0]-u).toFixed(dp);
        cap=!gap?'평소와 같아요':'평소 대비 '+(gap>0?'+':'−')+Math.abs(gap).toFixed(dp)+(unit==='%'?'%p':unit);
      } else cap=arr(k.s)[0]==='평소 대비'?'평소 대비 '+plain(k.s[1]):'우리 팀 · 상대';
    }
    return {type:'bar',a:a[0],b:a[1],la:a[0].toFixed(dp)+unit,lb:a[1].toFixed(dp)+unit,cap:cap};
  }
  // Positions represent league slots, so a cut stays put after a live projection.
  function ladder(c,project) {
    var d=c.d||{}, T=[], cuts={}, zones=false, sc=c.sc||{};
    arr(d.table).forEach(function(r,i) {
      if(!r || !r.team || num(r.points)==null) return;
      var pos=r.pos>0?+r.pos:i+1, z=r.zone;
      if(z) zones=true;
      if(z==='up'||z==='playoff'||z==='down') cuts[z]=cuts[z]==null?pos:(z==='down'?Math.min:Math.max)(cuts[z],pos);
      T.push({pos:pos,name:clean(r.team),pts:+r.points,me:!!r.mine,gd:+r.gd||0,gf:+r.gf||0});
    });
    if (!T.length || T.filter(function(r){return r.me;}).length!==1) return null;
    if(!zones && T.length===24 && /championship|챔피언십/i.test(d.division||'')) cuts={up:2,playoff:6,down:22};
    if (project && num(sc.us)!=null && num(sc.th)!=null && T.length===arr(d.table).length) {
      T.forEach(function(r) {
        if(!r.me && !same(r.name,c.oppName)) return;
        var a=+(r.me?sc.us:sc.th), b=+(r.me?sc.th:sc.us);
        r.pts+=a>b?3:a===b?1:0; r.gd+=a-b; r.gf+=a;
      });
      T.sort(function(a,b){return b.pts-a.pts||b.gd-a.gd||b.gf-a.gf||a.pos-b.pos;});
      T.forEach(function(r,i){r.pos=i+1;});
    } else T.sort(function(a,b){return a.pos-b.pos;});
    var me=T.find(function(r){return r.me;}),cut=null,best=Infinity;
    Object.keys(cuts).forEach(function(z) {
      var row=T.find(function(x){return x.pos===cuts[z];}); if(!row) return;
      var distance=Math.abs(row.pts-me.pts)*100+Math.abs(row.pos-me.pos);
      if(distance<best) {best=distance;cut={pos:row.pos,label:{down:'강등선',playoff:'PO선',up:'승격선'}[z],pts:row.pts};}
    });
    var rows=T.filter(function(r){return Math.abs(r.pos-me.pos)<=1;}).map(function(r){return {pos:r.pos,name:r.name,pts:r.pts,me:r.me};});
    return {type:'ladder',rows:rows,cut:cut};
  }
  function leader(list,read) {
    var best=null, value=-Infinity;
    arr(list).forEach(function(p){var x=p && num(read(p)); if (x!=null && x>value) {value=x;best=p;}});
    return best;
  }
  function findPlayer(list,name) {
    var target=clean(name);
    if (!target) return null;
    var exact=arr(list).filter(function(p){return p && clean(p.name)===target;});
    if (exact.length) return exact.length===1?exact[0]:null;
    var last=arr(list).filter(function(p){return p && clean(p.name).split(' ').pop()===target;});
    return last.length===1?last[0]:null;
  }
  function leagueRows(c) {
    var b=arr((c.d.stats||{}).league).find(function(x){return x && /득점|골|goal/i.test(x.title) && !/평균|기대|90|당|xG|%/i.test(String(x.title||''));});
    return arr(b && b.rows);
  }
  // Use the player chosen by make(), never run a second random selection. No HTML is returned to the renderer.
  function player(id,c,k) {
    var d=c.d, squad=arr(d.squad), ev=c.ev||{}, p=null, who='', opp=id==='fjdanger';
    var g=String(k.g||''), hit=g.match(/(?:\/img\/face\/|data-id=["'])(\d+)/), label=g.match(/(?:title|alt)=["']([^"']+)["']/);
    var emph=String(k.l1||'').match(/<em\b[^>]*>([^<]+)<\/em>/);
    if (opp) {
      p=leagueRows(c).find(function(x){return x && same(x.team,c.oppName);});
      if (!p) return null;
      var other=findPlayer(c.mh?c.m.aMen:c.m.hMen,p.name);
      return {type:'face',name:clean(p.name),id:other && num(other.id)>0?+other.id:null,mark:'★',ring:null,cap:num(p.value)!=null?'리그 '+p.value+'골':'상대 주목 선수'};
    }
    if (/^(race|tally|subrec|fjsuper|fjdbl|rednext|yellow)$/.test(id)) who=ev.name;
    if (id==='injury') {
      var injured=arr(d.injuries).filter(function(x){return x && x.player;});
      who=(injured.sort(function(a,b){return (a.days||99)-(b.days||99);})[0]||{}).player;
    }
    if (id==='topg'||id==='topa') p=leader(squad,function(x){return id==='topg'?x.goals:x.assists;});
    if (id==='mvp') who=(arr((d.extras||{}).mvp)[0]||{}).name;
    if (id==='xgtop') who=(leader((d.stats||{}).players,function(x){return x.s && x.s.xg;})||{}).name;
    if (!p && !who && hit) p=squad.find(function(x){return x && +x.id===+hit[1];});
    if (!p && !who && label) who=plain(label[1]);
    if (!p && !who && id==='pnote') who=plain(k.t).split(' · ')[0];
    if (!p && !who && id!=='first' && emph && !/^\d/.test(plain(emph[1]))) who=plain(emph[1]);
    if (!p && who) p=findPlayer(squad,who);
    if (!p && !who && id==='mile') p=leader(squad,function(x){
      return (!c.onPitch || c.onPitch[clean(x.name)]) && [4,9,14,19,24,29,39,49].includes(x.goals)?x.goals:null;
    });
    if (!p && !who && (id==='gk'||id==='fjsaves')) {
      var keep=squad.filter(function(x){return x && (x.keeper||x.pos==='GK') && (!c.onPitch||c.onPitch[clean(x.name)]);});
      if (keep.length===1) p=keep[0];
    }
    if (!p && !who && id==='first' && c.sc && +c.sc.us===1 && +c.sc.th===0) {
      var pn=Y.mods && Y.mods.pnote, last=pn && pn._S && pn._S.lastSc;
      // A previous scorer can remain in _S after the match ID changes. Require this goal's own event.
      if (ev.k==='goal_us' && ev.name && Date.now()-ev.at>=15000 &&
          (!last || (same(last.n,ev.name) && Date.now()-last.at>=15000))) who=ev.name;
      if (who) p=findPlayer(squad,who);
    }
    who=clean(p && p.name || who); if(!who) return null;
    var pid=p && num(p.id)>0?+p.id:hit && +hit[1]>0?+hit[1]:null;
    var mark=/^(fjstar[12]|mvp|topg|topa|race|fjdbl)$/.test(id)?'★':/^(subrec|fjsign|fjback|fjsuper)$/.test(id)?'+':'';
    var v=null,goal=null,cap='',unit='골',pr=k.pr||{};
    if (num(pr.v)!=null && num(pr.to)>0) {v=+pr.v;goal=+pr.to;}
    else if (id==='fjhatw') {v=2;goal=3;}
    else if (id==='fjapps') {
      var apps=plain(k.t).match(/(\d+)번째/); if(apps) {v=goal=+apps[1];unit='경기';}
    } else if (id==='fjclub') {
      var career=plain(k.l1).match(/통산\s*(\d+)골/), target=plain(k.l2).match(/통산\s*(\d+)골까지/);
      if(career) {v=+career[1];if(target) goal=+target[1];}
    } else if (id==='race') {
      var board=leagueRows(c), row=board.find(function(r){return r && same(r.name,who) && (!r.team||same(r.team,d.club));});
      v=num(row && row.value);goal=num((board[0]||{}).value);
      if (v!=null && !(goal>v)) {cap='리그 '+v+'골';goal=null;}
    } else if (/^(topg|topa|tally|mile)$/.test(id) && p) {
      v=num(id==='topa'?p.assists:p.goals); if(id==='topa') unit='도움';
      if (id==='tally' && v!=null && num(ev.today)>0) v+=+ev.today;
      if (v!=null && v>0) goal=Math.max(5,Math.ceil(v/5)*5);
    }
    var ring=null;
    if (v!=null && goal>0) {ring=between(v/goal,0,1);cap=v+' / '+goal+unit;}
    if (!cap && v!=null) cap=v+unit;
    if (!cap && id==='injury') cap='부상 소식';
    if (!cap && p && num(p.apps)!=null) cap='시즌 '+p.apps+'경기';
    return {type:'face',id:pid,name:who,ring:ring,mark:mark,cap:cap};
  }
  function chips(list,caption) {
    var a=arr(list).filter(function(t){return t==='W'||t==='D'||t==='L';}).slice(-6);
    return a.length?{type:'chips',list:a,cap:caption}:null;
  }
  function resultChips(g,caption,n) {
    return chips(arr(g).map(function(x){return x && (x.res||x);}).filter(function(x){return /^[WDL]$/.test(x);}).slice(0,n||5).reverse(),caption);
  }
  function games(c) {
    var h=Y.pnoteH||Y;
    return arr(c._g || (h.perfAll && (h.perfAll(c.d)||{}).games) || c.d.recent).filter(function(x){return x && !x.multi && x.res;});
  }
  function outcomes(id,c,k) {
    // Reading the already selected result chips keeps their exact season, order and sample size.
    var results=[],re=/<i class="([wdl])">[승무패]<\/i>/g,m;
    while((m=re.exec(String(k.g||'')))) results.push(m[1].toUpperCase());
    if(results.length) return chips(results,id==='first'?'같은 상황의 결과':id==='oppform'?'상대 최근 성적':'최근 '+Math.min(6,results.length)+'경기');
    var d=c.d, recent=arr(d.recent), target=c.oppName;
    if (id==='next'||id==='nextg') {
      var next=arr(d.next).find(function(x){return x && x.opp && x.date && x.date>(c.m.date||d.gameDate||'');});
      if (!next) return null;
      var row=byClub(d,next.opp);
      return chips(String(row && row.form||'').split('').slice(-5),'다음 상대 최근 성적') || kv(clean(next.opp),next.date,next.comp);
    }
    if (id==='oppform') return chips(String((byClub(d,target)||{}).form||'').split('').slice(-5),'상대 최근 성적');
    if (id==='rival' || id==='h2h' || id==='mem1' || id==='mem2') {
      var meetings=arr((arr(d.next).find(function(x){return x && same(x.opp,target);})||{}).meetings);
      var g=meetings.length?meetings:games(c).filter(function(x){return same(x.opp,target);});
      if (g.length) return resultChips(g,'최근 맞대결');
    }
    if (id==='concede') return resultChips(games(c).filter(function(g){return g.ga>0;}),'실점한 경기');
    if (id==='month') {
      var ym=String(d.gameDate||c.m.date||'').slice(0,7);
      var month=ym && resultChips(games(c).filter(function(x){return x.date && x.date.slice(0,7)===ym;}),'이번 달 성적');
      if (month) return month;
    }
    if (id==='stake') recent=recent.filter(function(g){return g && !/친선|friendl/i.test(g.comp||'');});
    return resultChips(recent.length?recent:games(c),'최근 팀 성적');
  }
  function gauge(v,cap,tone) {
    if(num(v)==null) return null;
    v=between(Math.round(v),0,100);
    return {type:'gauge',v:v,cap:cap||v+' / 100',tone:tone==null?(v>=60?'g':v<40?'r':'y'):tone};
  }
  function mood(id,c,k) {
    var d=c.d;
    if (id==='fans'||id==='mood') return gauge((d.fans||{}).mood);
    if (id==='board') {
      var board=d.board||{}, val=plain(board.overall).toUpperCase(), n=num(board.score);
      if (n!=null) return gauge(n,'이사회 '+n+'점');
      // A letter is ordinal, not an FM score. Label the bar with the received grade.
      var grades=['F','E','D-','D','D+','C-','C','C+','B-','B','B+','A-','A','A+'];
      var at=grades.indexOf(val);
      if (at!==-1) return gauge((at+1)*100/grades.length,'이사회 '+val);
      var label=Y.boardGist && val ? plain(Y.boardGist(board.overall)) : plain(board.overall);
      var scale=['매우 불만','불만','보통','만족','매우 만족'];
      var rank=scale.indexOf(label);
      if (rank!==-1) return gauge(rank*25,'이사회 '+label);
      return kv('이사회',label||plain(k.l1),plain(k.l2));
    }
    if (id==='issue') {
      var list=arr(d.issues).filter(function(x){return x && x.player;});
      var i=list[0]; if(!i) return null;
      if (num(i.agree)!=null && num(i.disagree)!=null && i.agree>=0 && i.disagree>=0 && +i.agree + +i.disagree>0)
        return gauge(100*i.agree/(+i.agree + +i.disagree),'동의 '+i.agree+'명','y');
      var count=arr(d.squad).length;
      if (count) {
        var names=new Set(list.map(function(x){return clean(x.player);}));
        var involved=d.squad.filter(function(p){return p && names.has(clean(p.name));}).length;
        if(involved) return gauge(100*involved/count,'불만 '+involved+'명 / '+count+'명','y');
      }
      return kv('선수단 불만',list.length+'건',i.severity);
    }
    if (id==='level') {
      var L=d.level||{};
      return num(L.progress)!=null?gauge(L.progress*100,'다음 레벨 '+Math.round(L.progress*100)+'%'):null;
    }
    if(id==='promise') {
      var P=arr(d.promises).find(function(p){return p && p.ongoing && p.target && (!c.onPitch||c.onPitch[clean(p.target)]);});
      return P && gauge(P.pct,Math.round(P.pct)+'% 달성');
    }
    var match=plain(k.l1).match(/(\d+)\s*\/\s*(\d+)/);
    if (!match) {
      var ms=arr(d.missions).find(function(x){return x && x.state!==1 && (!k.t||plain(x.name)===plain(k.t));});
      match=ms && String(ms.status).match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
    }
    return match && +match[2]>0 ? gauge(+match[1]*100/+match[2],match[1]+' / '+match[2]) : null;
  }
  function record(id,c,k) {
    var d=c.d, line=plain(k.l1), detail=plain(k.l2);
    if (id==='gtime') {
      var pct=line.match(/(\d+)%/);
      if (pct && +pct[1]<=100) return {type:'ring',v:+pct[1]/100,big:pct[0],cap:'76분 이후 득점'};
    }
    if(id==='lateconc') {
      var g=line.match(/(\d+)골/),n=detail.match(/실점\s*(\d+)골/);
      if(g && n && +n[1]>0 && +n[1]>=+g[1]) return {type:'ring',v:+g[1]/+n[1],big:g[1]+' / '+n[1],cap:'80분 이후 실점'};
    }
    if (id==='mem1'||id==='mem2') return kv(k.tag,k.t,detail||line) || outcomes(id,c,k);
    if (id==='crowd' && (d.crowd||{}).best>0) return kv('최다 관중',Math.round(d.crowd.best).toLocaleString('ko-KR')+'명','이번 시즌');
    if (id==='clean' && num((d.records||{}).cleanSheets)!=null && !k.s) return kv('무실점',d.records.cleanSheets+'경기','이번 시즌');
    return null;
  }
  // The board already has a spoiler-safe score, delayed numbers and a live projection.
  Y.pnNow = function (c, goalMinutes, shown) {
    var m=c.m, d=c.d, min=c.min, u=c.sc.us, v=c.sc.th, rem=90-min;
    if (m.done || m.replay===true || m.replay==='True' || /fulltime|penalt|shoot/i.test(m.period || '') ||
        !(min>=60 && min<90) || ![u,v].every(x=>Number.isInteger(x) && x>=0) ||
        num(m.hs)!==(c.mh?u:v) || num(m.as)!==(c.mh?v:u)) return null;
    if (Y.mcIncKind && Y.mcIncMin && arr(m.hInc).concat(arr(m.aInc)).some(e=>
        e && /^(goal|og)$/.test(Y.mcIncKind(e.type)) && Y.mcIncMin(e)>=min-2)) return null;
    var k={tag:'지금', kicker:'LIVE'}, left=rem+'분';
    if (u<v) {
      if (!c.old || c.old.nowMissing) return null;
      var s=stat(c.old,'us','TotalShots'), on=stat(c.old,'us','ShotsOnTarget');
      var x=stat(c.old,'us','ExpectedGoals'), y=c.old.oppMissing ? null : stat(c.old,'th','ExpectedGoals');
      if (!Number.isInteger(s) || !Number.isInteger(on) || on>s || x==null) return null;
      k.t='슛 '+s+' · 유효 '+on;
      var G=goalMinutes();
      if (G.length && !shown.gtime) {
        k.t+=' · 시즌 '+min+'분 이후 '+G.filter(t=>t>=min).length+'골';
        if (min===76) shown.gtime=1;
      }
      k.l1='동점까지 <em>'+(v-u)+'골</em> · 남은 '+left;
      k.pic=y==null ? kv('우리 xG',x.toFixed(2),'기대 득점') :
        {type:'bar',a:x,b:y,la:x.toFixed(2),lb:y.toFixed(2),cap:'우리 xG · 상대 xG'};
      return k;
    }
    var day=String(m.date || d.gameDate || '').slice(0,10);
    var match=g=>g && day && String(g.date || '').slice(0,10)===day && same(g.opp,c.oppName);
    var nx=arr(d.next).find(match)||{}, run=arr(d.cupRuns).find(r=>r && match(r.next));
    var comp=m.comp || nx.comp || '', stage=m.stage || nx.stage || (run && run.next.stage) || '';
    var cup=run || /컵|cup|트로피|trophy/i.test(comp);
    k.pic={type:'ring',v:rem/90,big:left,cap:'정규시간'};
    if (cup) {
      var round=(comp+' '+(run && run.name || '')+' '+stage).replace(/(?:준준?결승|(?:semi|quarter)[ -]?finals?)/gi,'');
      if (u===v || m.leg2 || nx.leg2 || (run && run.next.leg2) ||
          /결승|final|조별|그룹|[a-z0-9]\s*조|리그\s*(?:단계|페이즈)|group|league (?:phase|stage)|[12]차전|\bleg\b|친선|friendl|super\s*cup|슈퍼\s*컵|shield|실드/i.test(round) ||
          arr(d.next).some(g=>g && g.leg2 && same(g.opp,c.oppName) && String(g.date)>day)) return null;
      k.t='리드를 지키면'; k.l1='다음 라운드까지 <em>'+left+'</em>';
      return k;
    }
    var base=arr(d.table).length ? d.table : arr(d._tableShow);
    if (base.some(r=>!r || !r.team || num(r.points)==null || num(r.gf)==null || num(r.ga)==null)) return null;
    if (m.league===false || nx.league===false || !Y.liveProj || !Y.mcLeagueMatch || !Y.mcLeagueMatch(d,m) ||
        /friendly|친선|play[ -]?off|플레이오프|shield|슈퍼컵|europa|champions league|결승|final/i.test(comp+' '+stage)) return null;
    var draw=u===v, P=Y.liveProj(d,Object.assign({},m,{mineHome:c.mh}),u+(draw?1:0),v);
    if (!P || !P.op || !P.me || P.T.length<3 || !(P.me.pos>0) ||
        P.T.some(r=>!r.team || num(r.points)==null || num(r.gf)==null || num(r.ga)==null)) return null;
    var i=between(P.T.indexOf(P.me)-1,0,P.T.length-3), n=P.me.pos, delta=P.base-n;
    if (draw) {
      k.t='한 골 차 승리 시 · 승점 '+P.me.points; k.l1='한 골이면 <em>'+n+'위</em>';
      k.pic={type:'ladder',rows:P.T.slice(i,i+3).map(r=>({pos:r.pos,name:clean(r.team),pts:r.points,me:r===P.me}))};
    } else {
      if (Object.keys(shown).some(id=>/^(proj|mini):/.test(id) && shown[id])) return null;
      k.t=P.base ? '경기 전 '+P.base+'위 · 승리 시 승점 '+P.me.points : '리그 개막전'; k.l1='이대로면 <em>'+n+'위</em>';
      if (P.base && delta) k.l1+='<span class="nx-up'+(delta<0?' dn':'')+'">'+(delta>0?'▲':'▼')+Math.abs(delta)+'</span>';
    }
    return k;
  };

  // Opta 4: data objects are created only for the page actually selected.
  // Draw within the 140 × 46 content box. Never interpolate data into SVG markup unescaped.
  function on4() { return Y.pn4On && Y.pn4On(); }
  function safe(s) {
    return plain(s).replace(/[&<>"']/g, function(x) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x];
    });
  }
  function validShot(q) {
    return q && [q.x,q.y].every(v=>num(v)!=null && v>=0 && v<=100) &&
      num(q.xg)!=null && q.xg>=0 && q.xg<=1 && typeof q.goal==='boolean';
  }
  function groupPic(p) {
    var rows=arr(p.rows).filter(Boolean), t=p.type;
    var row='display:flex;align-items:center;justify-content:space-between;gap:4px;height:15px;', fit='white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    var track='display:block;height:5px;overflow:hidden;border-radius:2px;background:', html='';
    if (t==='split') {
      rows.filter(r=>num(r.a)!=null && r.a>=0 && num(r.b)!=null && r.b>=0).slice(0,2).forEach(function(r) {
        var sum=+r.a + +r.b, w=sum?100*r.a/sum:0;
        html+='<div style="'+row+'"><span>'+safe(r.la || r.a+(r.u||''))+'</span><span style="'+fit+'color:#9cb0d5">'+safe(r.k)+'</span><span>'+safe(r.lb || r.b+(r.u||''))+'</span></div>'+
          '<div style="'+track+(sum?'#6d7cff':'#25385e')+'"><span style="'+track+'#2ee6c5;width:'+w.toFixed(2)+'%"></span></div>';
      });
    } else if (t==='pct') {
      rows.filter(r=>num(r.pct)!=null && num(r.v)!=null && r.k).slice(0,3).forEach(function(r) {
        html+='<div style="'+row+'" title="경기 내 백분위 '+Math.round(between(r.pct,0,100))+'"><span style="'+fit+'width:43px;color:#9cb0d5">'+safe(r.k)+'</span>'+
          '<span style="'+track+'#1d2a4d;flex:1"><span style="'+track+'linear-gradient(90deg,#2ee6c5,#9ff5e6);width:'+between(r.pct,0,100)+'%"></span></span>'+
          '<span style="min-width:20px;text-align:right;font-weight:800">'+safe(r.v)+'</span></div>';
      });
    } else if (t==='goal') {
      rows.slice(0,3).forEach(function(r) {
        if (r[0]!=null && r[1]!=null && !/[?？]/.test(r[0]+''+r[1]))
          html+='<div style="'+row+(/^\d+\s*[–:-]\s*\d+$/.test(r[0])?'color:#f2b134;font-weight:800':'')+'"><span style="'+fit+'">'+safe(r[0])+'</span><span style="'+fit+'">'+safe(r[1])+'</span></div>';
      });
    }
    return html ? '<div style="width:100%;display:flex;flex-direction:column;justify-content:center;gap:'+(t==='split'?'2':'0')+'px;color:#c7d2e8;font-size:max(11px,var(--pn4-min,11px));line-height:14px">'+html+'</div>' : '';
  }
  Y.pn4Html = function(p) {
    if (!p || !on4()) return '';
    var t=p.type, s='', label='', mint='#2ee6c5', amber='#f2b134', axis='<path d="M0 23H140" stroke="#364d78"';
    if (t==='line') {
      var pts=arr(p.pts).filter(q=>q && num(q[0])!=null && num(q[1])!=null && q[1]>=0 && q[1]<=1);
      if (pts.length<2) return '';
      var start=+pts[0][0], span=pts[pts.length-1][0]-start;
      if (!(span>0)) return '';
      var dots='', line=pts.map(function(q) {
        var x=(3+134*(q[0]-start)/span).toFixed(1), y=(43-40*q[1]).toFixed(1);
        if(q[2]) dots+='<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="'+amber+'" stroke="#0c1a3c"/>';
        return x+','+y;
      }).join(' ');
      label='승리 확률 추이 · 금색은 골';
      s=axis+' stroke-dasharray="2 3"/><polygon points="3,46 '+line+' 137,46" fill="'+mint+'" opacity=".18"/>'+
        '<polyline points="'+line+'" fill="none" stroke="'+mint+'" stroke-width="1.6" stroke-linejoin="round"/>'+dots;
    } else if(t==='bars') {
      var values=arr(p.values).slice(-26).map(num);
      if(!values.some(v=>v!=null)) return '';
      var max=Math.max(.05,...values.map(Math.abs)), dx=136/values.length;
      label='경기 흐름 · 위는 우리 팀, 아래는 상대';
      s=axis+'/>';
      values.forEach(function(v,i) {
        if (!v) return;
        var h=21*Math.abs(v)/max, w=Math.min(10,dx*.78);
        s+='<rect x="'+(2+(i+.5)*dx-w/2).toFixed(1)+'" y="'+(v>0?23-h:23).toFixed(1)+'" width="'+w.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="1" fill="'+(v>0?mint:'#6d7cff')+'"/>';
      });
    } else if(t==='pitch') {
      var shots=arr(p.shots);
      if (!shots.length || !shots.every(validShot)) return '';
      label='슛 위치 · 크기는 xG, 금색은 득점';
      s='<g stroke="#53888f" stroke-width=".8" fill="none"><rect x="4" y="2" width="132" height="42" rx="1" fill="#0b343e"/><path d="M70 2V44M4 10H23V36H4M136 10H117V36H136M4 17H11V29H4M136 17H129V29H136M136 19H139V27H136"/><circle cx="70" cy="23" r="6"/></g>';
      shots.slice().sort((a,b)=>a.goal-b.goal || b.xg-a.xg).forEach(function(q) {
        s+='<circle cx="'+(5+1.30*q.x).toFixed(1)+'" cy="'+(4+.38*q.y).toFixed(1)+'" r="'+(1.6+3*Math.sqrt(q.xg)).toFixed(1)+'" stroke="#09122c" stroke-width=".8" fill="'+(q.goal?amber:mint)+'" opacity="'+(q.goal?1:.8)+'"/>';
      });
    } else if(t==='ringnum' && num(p.v)!=null) {
      var val=Math.round(100*between(p.v,0,1)), text=String(p.big||'');
      if(!text || text.length>4) text=val+'%';
      return '<div style="width:100%;display:flex;align-items:center;justify-content:center;gap:8px">'+
        '<svg viewBox="0 0 46 46" width="46" height="46" style="flex:none"><circle cx="23" cy="23" r="20" stroke="#25385e" fill="none" stroke-width="4"/>'+
        '<circle cx="23" cy="23" r="20" fill="none" stroke="'+mint+'" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="'+val+' 100" transform="rotate(-90 23 23)"/>'+
        '<text x="23" y="27.5" text-anchor="middle" fill="#eef1f5" font-weight="850" font-size="13">'+safe(text)+'</text></svg>'+
        '<span style="font-size:max(11px,var(--pn4-min,11px));line-height:15px;color:#c7d2e8">'+safe(p.cap)+'</span></div>';
    } else return groupPic(p);
    return '<svg viewBox="0 0 140 46" width="100%" height="46" role="img" aria-label="'+label+'">'+s+'</svg>';
  };

  function split(r,k) {
    return {type:'split',rows:[{a:r.a,b:r.b,la:r.la,lb:r.lb,k:k||r.cap}]};
  }
  function upgrade(id,c,k,p) {
    if (!on4()) return p;
    if (id==='flow' && c.flowBins) {
      var bins=c.flowBins();
      if (bins) return {type:'bars',values:bins[0].map((v,i)=>v-bins[1][i])};
    }
    if (p.type==='bar') return split(p);
    if (p.type==='ring' && id!=='now') return {type:'ringnum',v:p.v,big:p.big,cap:p.cap};
    if (p.type==='face' && p.ring!=null && /^(mile|tally|fjclub|fjapps|fjhatw|race)$/.test(id)) {
      var value=String(p.cap).match(/^\d+/);
      return {type:'ringnum',v:p.ring,big:value && value[0],cap:k.pr && k.pr.lab || p.cap};
    }
    if (p.type==='gauge' && /^(level|mission|promise)$/.test(id))
      return {type:'ringnum',v:p.v/100,big:p.v+'%',cap:p.cap};
    return p;
  }

  var boardWin;

  // Reuse native gsLive pages. They already own the rotation slots, xG and five-minute bins.
  Y.pn4Page = function(p,c,d) {
    if (!p || !on4()) return null;
    var m=d && d.liveMatch && d.liveMatch.match, tm=c && c.tm || {}, mid=p.mid;
    if (p.t==='stat' && mid) {
      if (num(mid.a)==null || mid.a<0 || num(mid.b)==null || mid.b<0) return null;
      if (m && (!pair({us:m.hStats,th:m.aStats},'ExpectedGoals'))) return null;
      var cells=arr(mid.cells).filter(q=>q && num(q.a)!=null && q.a>=0 && num(q.b)!=null && q.b>=0);
      var rows=['점유','슈팅','유효'].map(k=>cells.find(q=>q.k===k)).filter(Boolean).slice(0,2)
        .map(q=>({a:q.a,b:q.b,k:q.k==='슈팅'?'슛':q.k,u:q.u}));
      var a=(+mid.a).toFixed(2), b=(+mid.b).toFixed(2);
      if (!rows.length) rows.push({a:mid.a,b:mid.b,k:'xG',la:a,lb:b});
      return {op4:{lab:window.screen && window.screen.height<=800?'H2H':'HEAD TO HEAD',ko:'경기 기록',ctx:tm.us && tm.th ? clean(tm.us)+' · '+clean(tm.th) : '우리 팀 · 상대',big:a,sub:' : '+b+' xG'},
        pic:{type:'split',rows:rows}};
    }
    if (p.t==='flow' && arr(p.mo).some(v=>num(v)!=null)) {
      var seg=arr(p.bar && p.bar.seg), u=num(seg[0]), v=num(seg[2]);
      if (u==null || v==null || u<0 || v<0 || !(num(p.sp)>0)) return null;
      var who=p.cls===' bad'?'상대 쪽':p.cls===' even'?'팽팽':'우리 쪽';
      return {op4:{lab:'MOMENTUM',ko:'흐름',ctx:'최근 '+p.sp+'분',big:who,
        em:u+v>0?'우리 '+Math.round(100*u/(u+v))+'%':''},pic:{type:'bars',values:p.mo}};
    }
    if (p.t==='win' && m) return boardWin(d,m);
    return null;
  };

  // These fields are optional. Never infer shot coordinates from player totals or formation.
  function shotCard(c,s,o) {
    var shots=arr(o.shots);
    if (!shots.length || !shots.every(validShot) || shots.filter(q=>q.goal).length>o.a) return null;
    var x=shots.reduce((sum,q)=>sum+ +q.xg,0).toFixed(2), big=shots.length+'회';
    return {tag:'경기 기록',t:'우리 팀 슛',l1:'슛 <em>'+big+'</em>',l2:'xG '+x,
      op4:{lab:'SHOT MAP',ko:'슛 위치',ctx:'우리 팀 · '+o.min+'′',big:big,em:'xG '+x},
      pic:{type:'pitch',shots:shots}};
  }
  // The delay queue holds value copies. FM's next sample must not change queued player stats.
  function capture(list,mine) {
    return arr(list).filter(p=>p && p.rating>0).map(p=>({
      mine:mine,name:p.name,id:p.id,rating:p.rating,goals:p.goals,shots:p.shots,aerialOk:p.aerialOk,
      assists:p.assists,keyPasses:p.keyPasses,saves:p.saves,tackles:p.tackles,interceptions:p.interceptions,
      dribbles:p.dribbles,onTarget:p.onTarget,passesOk:p.passesOk,passes:p.passes
    }));
  }
  function matchPlayer(c,s,o) {
    var men=arr(o.men).filter(p=>p && num(p.rating)>0 && p.rating<=10 && clean(p.name));
    var p=leader(men,x=>x.rating);
    if (!p || men.length<2 || /[?？]/.test(clean(p.name))) return null;
    // Midrank among rated players in this fixture, with missing observations excluded per field.
    var rows=[], fields={goals:'득점',shots:'슛',aerialOk:'공중볼',assists:'도움',keyPasses:'키패스',
      saves:'선방',tackles:'태클',interceptions:'가로채기',dribbles:'드리블',onTarget:'유효 슛',passesOk:'성공 패스',passes:'패스'};
    for (var key of Object.keys(fields)) {
      if (key==='passes' && num(p.passesOk)!=null) continue;
      var x=num(p[key]);
      if (!(x>0)) continue;
      var values=men.map(q=>num(q[key])).filter(v=>v!=null && v>=0);
      if (values.length<2 || values.every(v=>v===x)) continue;
      var rank=values.filter(v=>v<x).length+(values.filter(v=>v===x).length-1)/2;
      rows.push({k:fields[key],v:x,pct:Math.round(100*rank/(values.length-1))});
      if(rows.length===3) break;
    }
    if (rows.length!==3) return null;
    var name=clean(p.name), big=(+p.rating).toFixed(1), sq=p.mine && findPlayer(c.d.squad,name);
    var tie=men.filter(q=>+q.rating===+p.rating).length>1, em=+p.goals===3?'해트트릭':tie?'공동 1위':'평점 1위';
    var id=num(p.id)>0?+p.id:sq && num(sq.id)>0?+sq.id:null;
    return {tag:'오늘의 선수',t:safe(name),l1:'평점 <em>'+big+'</em>',l2:em,
      op4:{lab:'PLAYER',ko:'오늘의 선수',ctx:name,big:big,em:em,face:{id:id,name:name}},pic:{type:'pct',rows:rows}};
  }

  function choose(id,c,k) {
    if (on4() && k.pic && /^(winprob|shotmap|player-of-match)$/.test(id)) return k.pic;
    if (id==='now' && k.pic) return k.pic;
    if (/^(winprob|firstgoal|debut)$/.test(id) && k.pic &&
        k.pic.type===({winprob:'ring',firstgoal:'chips',debut:'face'})[id]) return k.pic;
    if (Object.prototype.hasOwnProperty.call(metric,id)) return bar(id,c,k);
    if (/^(proj|mini|posflow|goalobj|table|teamrace|fjlast)$/.test(id)) return ladder(c,/^(proj|mini|goalobj)$/.test(id));
    if (/^(fans|board|mood|issue|level|mission|promise)$/.test(id)) return mood(id,c,k);
    if(id==='first') return player(id,c,k)||outcomes(id,c,k);
    if (/^(form|concede|h2h|rival|oppform|jinx|month|best|stake|next|nextg|firstgoal)$/.test(id)) return outcomes(id,c,k);
    if (/^(race|tally|subrec|yellow|rednext|tired|fj\w+|topg|topa|injury|xgtop|mvp|stock|mile|gk|pnote|with|debut)$/.test(id)) return player(id,c,k);
    return record(id,c,k);
  }
  Y.pnPic = function (id,c,k) {
    c=c||{};k=k||{};
    if (!c.d || !c.m) c=Object.assign({},c,{d:c.d||{},m:c.m||{}});
    var pic;
    try { pic=choose(id,c,k); } catch (_) { /* a missing optional feed must never leave an empty slot */ }
    if (id==='nearmile' && k.pic && k.pic.type==='chips') pic=k.pic;
    if (!pic) pic=fallback(c,k);
    if (pic.type==='bar') {
      var valid=/^#[a-f\d]{6}$/i, opp=c.d.oppColor || c.m.oppColor || (c.T||{}).col;
      pic.color=valid.test(c.d.color)?c.d.color:'#7a1f3d';
      pic.oppColor=valid.test(opp) && opp.toLowerCase()!=='#8b97ab'?opp:'#4a5568';
    }
    return upgrade(id,c,k,pic);
  };
// storypic: the existing board feed supplies snapshots. No timer and no edits to pnote's store.
  (function () {
    var state = null, recent = new Map(), lag = 15000;
    function n(v) { return (typeof v !== 'number' && !(typeof v === 'string' && v.trim())) || !Number.isFinite(+v) || +v < 0 ? null : +v; }
    function clean(s) { return String(Y.cleanName ? Y.cleanName(s || '') : s || '').trim(); }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); }
    function reds(men, inc) {
      var a = (men || []).filter(function (p) { return p && p.red; }).length;
      var b = Y.mcIncKind ? (inc || []).filter(function (e) { return e && Y.mcIncKind(e.type) === 'red'; }).length : 0;
      return Math.max(a, b);
    }
    function youth(d, men, day, min) {
      var y = d.youth, by = Object.create(null), active = Object.create(null), best = null;
      if (!y || !men || !day) return null;
      function add(t) {
        if (!t || !t.name) return;
        var k = clean(t.name);
        if (!(k in by)) by[k] = t;
        else if (by[k] && by[k].id != null && t.id != null && +by[k].id !== +t.id) by[k] = false;
      }
      (y.players || []).forEach(function (p) { if (p && !p.onLoan) add(p.track); });
      (y.alumni || []).forEach(add);
      (y.cohorts || []).forEach(function (co) { if (co) (co.members || []).forEach(add); });
      (d.squad || []).forEach(function (p) { if (p && p.name) active[clean(p.name)] = p; });
      men.forEach(function (p) {
        if (!p || !p.name || p.gone || p.red || p._mtOff || p.off != null || (p.on != null && p.on > min)) return;
        var name = clean(p.name), tr = by[name], sq = active[name] || {};
        if (!tr || tr.team === 'loan' || (n(p.id) && n(tr.id) && +p.id !== +tr.id) || (tr.id != null && sq.id != null && +tr.id !== +sq.id)) return;
        var debut = tr.firstApp === day || (!tr.firstApp && !tr.debut && n(tr.apps) === 0 && n(tr.goals) === 0 &&
          !tr.firstGoal && tr.cohort && !(sq.apps > 0));
        var chase = !tr.firstGoal && n(tr.apps) > 0 && n(tr.goals) === 0 && n(p.goals) === 0 && !(sq.goals > 0) && tr.group !== 'GK';
        if (!debut && !chase) return;
        var on = n(p.on), sub = on != null && min - on <= 5;
        var rank = (sub ? 1000 + on : 0) + (debut ? 200 : 0);
        if (!best || rank > best.rank) best = { id: n(tr.id != null ? tr.id : sq.id) || null, name: name, debut: !!debut, sub: sub, rank: rank };
      });
      return best;
    }

    function sample(d, c) {
      var m = c && c.m || d && d.liveMatch && d.liveMatch.match, H = Y.pnoteH || {}, now = Date.now();
      if (!d || !m || m.live === false || m.done || m.replay === 'True' || m.replay === true ||
          !m.date || !m.home || !m.away || /shoot|penalt|fulltime/i.test(m.period || '')) return null;
      var min = n(c && c.min != null ? c.min : (H.mcMinute || Y.mcMinute || function () { return null; })(m));
      var mh = c && c.mh != null ? !!c.mh : m.mineHome != null ? !!m.mineHome : H.mineHome ? H.mineHome(d, m) : d.club === m.home;
      if (min == null || min > 130 || (d.club && clean(d.club) !== clean(mh ? m.home : m.away))) return null;
      var id = [d.career || '', d.season || '', d.club || '', m.date, m.home, m.away].join('|');
      if (!state || state.id !== id) {
        if (!recent.has(id)) recent.set(id, Object.create(null));
        if (recent.size > 12) recent.delete(recent.keys().next().value);
        state = { id: id, seen: recent.get(id), queue: [], hist: [], at: null };
      }
      var s = state;
      if (s.at != null && (now < s.at || min < s.min - 4)) { s.queue = []; s.hist = []; s.old = null; s.at = null; }
      while (s.queue.length && now - s.queue[0].at >= lag) {
        var old = s.queue.shift();
        // Keep only scalar observations in the match history, never whole squads or shot lists.
        var prev=s.hist[old.min];
        if (!on4()) s.hist[old.min]=old;
        else if (!prev || prev.a!==old.a || prev.b!==old.b || prev.ru!==old.ru || prev.rt!==old.rt) {
          var point=s.hist[old.min]={min:old.min,a:old.a,b:old.b,ru:old.ru,rt:old.rt,x:old.x,y:old.y};
          if (s.rates && Y.winAt && point.min<=94 && !s.seen.winprob) point.w=probability(s.rates,point);
        }
        if (now - old.at <= 40000) s.old = old;
      }
      if (s.at != null && now - s.at >= 0 && now - s.at < 900) return s.ok ? s : null;
      s.at = now; s.min = min; s.ok = false;
      var sc = H.spoilSc || Y.spoilSc, sp = sc ? sc(m, 1) : m;
      if (!sp || sp.wait || sp.ft) return null;
      var a = n(mh ? sp.hs : sp.as), b = n(mh ? sp.as : sp.hs);
      if (a == null || b == null) return null;
      if (!s.rates && Y.winRates) {
        var r = Y.winRates(d, m, mh);
        if (r && n(r[0]) > 0 && n(r[1]) > 0) s.rates = [+r[0], +r[1]];
      }
      var us = (mh ? m.hStats : m.aStats) || {}, th = (mh ? m.aStats : m.hStats) || {};
      var ru = reds(m.hMen, m.hInc), rt = reds(m.aMen, m.aInc);
      var snap = { at: now, min: min, a: a, b: b, ru: mh ? ru : rt, rt: mh ? rt : ru,
        x: n(us.ExpectedGoals), y: n(th.ExpectedGoals), player: youth(d, mh ? m.hMen : m.aMen, m.date, min) };
      if (on4()) {
        if (min>=55 && !s.seen['player-of-match']) {
          snap.men=capture(mh?m.hMen:m.aMen,true).concat(capture(mh?m.aMen:m.hMen,false));
        }
        var shots=mh?m.hShots:m.aShots;
        if (!s.seen.shotmap && Array.isArray(shots)) snap.shots=shots.map(q=>q && {x:q.x,y:q.y,xg:q.xg,goal:q.goal});
      }
      s.now = snap; s.ok = true;
      s.queue.push(snap);
      return s;
    }
    Y.pnExtraFeed = function (d) { sample(d, null); };

    function probability(r, p) {
      var x = p.x != null && p.y != null;
      var w = Y.winAt(r, p.min, p.a, p.b, p.ru, p.rt, x ? p.x : null, x ? p.y : null);
      return w && n(w[0]) != null && w[0] <= 1 ? +w[0] : null;
    }

    function winGraph(m,s,o) {
      if (!s.rates || !Y.winAt || !o || o.min>94 || o.a!==s.now.a || o.b!==s.now.b || Date.now()-o.at>40000) return null;
      var pts=[], last, delta;
      s.hist.forEach(function(p) {
        if (p.min>o.min) return;
        if (p.w===undefined) p.w=probability(s.rates,p);
        if (p.w==null) return;
        // A step in the visible score can mark a goal even if FM did not supply an incident.
        pts.push([p.min,p.w,!!last && p.a+p.b>last.a+last.b]);
        last=p;
      });
      if (pts.length<2 || !last || last.min!==o.min) return null;
      var old=s.hist[o.min-15], percent=Math.round(last.w*100);
      if(old && old.w!=null) delta=percent-Math.round(old.w*100);
      if (Y.mcIncKind && Y.mcIncMin) {
        var goals=arr(m.hInc).concat(arr(m.aInc)).filter(e=>e && /^(goal|og)$/.test(Y.mcIncKind(e.type)))
          .map(e=>num(Y.mcIncMin(e))).filter(t=>t>0 && t<=o.min);
        if (goals.length && goals.length===o.a+o.b) {
          pts.forEach(q=>q[2]=false);
          goals.forEach(function(t) {
            if (t<pts[0][0]) return;
            var pt=pts.find(q=>q[0]>=t);
            if (pt) pt[2]=true;
          });
        }
      }
      var ctx=delta!=null?'15분 전 대비':o.min+'분 기준', big=percent+'%';
      return {tag:'경기 전망',t:'승리 확률',l1:'승리 확률 <em>'+big+'</em>',l2:ctx,
        op4:{lab:'WIN PROB',ko:'승 확률',ctx:ctx,big:big,em:delta?(delta>0?'▲':'▼')+Math.abs(delta)+'%p':delta===0?'유지':''},
        pic:{type:'line',pts:pts}};
    }
    boardWin=function(d,m) {
      var s=sample(d,null);
      return s && winGraph(m,s,s.old);
    };

    function win(c, s, o) {
      if (!s.rates || !Y.winAt || o.min < 20 || o.min > 94) return null;
      var prev = s.hist[o.min - 15], point = s.hist[o.min];
      var a = point && point.w!==undefined ? point.w : probability(s.rates,o);
      var b = prev ? (prev.w!==undefined ? prev.w : probability(s.rates,prev)) : null;
      if (a == null || (!(o.min >= 60 && Math.abs(o.a - o.b) <= 1) && (b == null || Math.abs(a - b) + 1e-10 < 0.1))) return null;
      if (on4()) return winGraph(c.m,s,o);
      var big = Math.round(a * 100) + '%', cap = b == null ? o.min + '분 기준' : '15분 전 ' + Math.round(b * 100) + '%';
      var diff = b == null ? 0 : Math.round(a * 100) - Math.round(b * 100);
      var l2 = diff ? '15분 전보다 ' + Math.abs(diff) + '%p ' + (diff > 0 ? '올랐어요.' : '내렸어요.') : '한 골로 흐름이 달라질 수 있어요.';
      return { tag: '경기 전망', t: '우리 팀', l1: '승리 확률 <em>' + big + '</em>', l2: l2, g: '', s: ['승리 확률', big, cap],
        pic: { type: 'ring', v: a, big: big, cap: cap } };
    }

    function opening(c, s, o) {
      if (o.a + o.b !== 1) return null;
      var pn = Y.mods && Y.mods.pnote, shown = pn && pn._S && pn._S.shown || {};
      if (Object.keys(shown).some(function (k) { return /^first(:|$)/.test(k) && shown[k]; })) return null;
      var history = (Y.pnoteH || {}).mcThisSeason || Y.mcSeason;
      if (!history) return null;
      var ours = o.a === 1, d = c.d, day = String(c.m.date).slice(0, 10), count = { W: 0, D: 0, L: 0 }, list = [];
      var past = (history(d) || []).filter(function (r) { return r && r.date && String(r.date).slice(0, 10) < day &&
        Array.isArray(r.ev) && (!r.season || !d.season || r.season === d.season); });
      past.sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
      past.forEach(function (r) {
        var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, h = n(r.hs), a = n(r.as);
        if ((mh ? r.home : r.away) !== d.club || h == null || a == null || !(h + a > 0)) return;
        var goals = r.ev.filter(function (e) { return e && e.k === 'goal'; });
        if (goals.length !== h + a || goals.some(function (e) { return typeof e.home !== 'boolean' || !(n(e.t) > 0 && e.t <= 130); }) ||
            goals.filter(function (e) { return e.home; }).length !== h) return;
        var min = Math.min.apply(null, goals.map(function (e) { return +e.t; }));
        var first = goals.filter(function (e) { return +e.t === min; });
        if (first.some(function (e) { return e.home !== first[0].home; }) || (first[0].home === mh) !== ours) return;
        var key = h === a ? 'D' : (h > a) === mh ? 'W' : 'L';
        count[key]++; list.push(key);
      });
      if (!list.length) return null;
      var summary = count.W + '승 ' + count.D + '무 ' + count.L + '패', cap = '최근 ' + Math.min(5, list.length) + '경기';
      return { tag: '이번 시즌', t: '선제골 공식', l1: '<em>' + summary + '</em>',
        l2: (ours ? '선제골을 넣은 ' : '먼저 실점한 ') + list.length + '경기 기록이에요.', g: '', s: ['선제골 공식', summary, cap],
        pic: { type: 'chips', list: list.slice(-5), cap: cap } };
    }
    function debut(c, s, o) {
      var p = o.player, current = s.now.player;
      if (!p || !current || current.name !== p.name || current.id !== p.id || current.debut !== p.debut) return null;
      var cap = p.debut ? '1군 데뷔' : '첫 골 도전';
      return { tag: '선수 이야기', t: p.sub ? '교체 투입' : '우리 팀 1군', g: '', s: ['우리 팀', p.name, cap],
        l1: '<em>' + (p.debut ? '데뷔전' : '1군 첫 골 도전') + '</em> ' + esc(p.name),
        l2: p.debut ? '오늘 우리 팀 1군에서 처음 뛰어요.' : '우리 팀 1군 첫 득점을 노려요.',
        pic: { type: 'face', id: p.id, name: p.name, ring: null, cap: cap, mark: p.debut ? '★' : '' } };
    }

    function kind(id, from, make, extra) {
      return { id: id, opta4: !!extra, cat: 'sit', at: [from, 130], make: function (c) {
        if (!c || !c.d || !c.m || (extra && !on4()) || (on4() && c.scoreHeld)) return null;
        var s = sample(c.d, c), o = s && s.old;
        if (!o || s.seen[id] || Date.now() - o.at > 40000 || o.a !== s.now.a || o.b !== s.now.b) return null;
        if (c.sc && (n(c.sc.us) !== o.a || n(c.sc.th) !== o.b)) return null; // score corrected while throttled
        var k = make(c, s, o);
        if (k) s.seen[id] = 1;
        return k;
      } };
    }
    Y.pnExtra = [kind('firstgoal', 1, opening), kind('debut', 1, debut), kind('winprob', 20, win),
      kind('shotmap', 10, shotCard, true), kind('player-of-match', 55, matchPlayer, true)];
  }());
  // Called by the module queue once pnote has registered its two public data entry points.
  // Forward arguments, return values and errors unchanged. Do not patch the renderer or its state.
  var attached;
  Y.pnAttach = function () {
    var p = Y.mods && Y.mods.pnote;
    if (!p || attached === p) return;
    attached = p;
    ['board', 'tick'].forEach(function (key) {
      var next = p[key];
      if (typeof next !== 'function') return;
      p[key] = function (d, mode) {
        if (key === 'tick' || mode === 'feed') {
          try { Y.pnExtraFeed(d); } catch (_) { /* optional, let the original card feed proceed */ }
        }
        return next.apply(this, arguments);
      };
    });
  };
})();
