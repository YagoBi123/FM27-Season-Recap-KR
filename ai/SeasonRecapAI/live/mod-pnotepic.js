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
        html+='<div style="'+row+'"><span>'+safe(r.la || r.a+(r.u||''))+'</span><span style="'+fit+'color:var(--pn-chart-sub,#9cb0d5)">'+safe(r.k)+'</span><span>'+safe(r.lb || r.b+(r.u||''))+'</span></div>'+
          '<div style="'+track+(sum?'#6d7cff':'#25385e')+'"><span style="'+track+'#2ee6c5;width:'+w.toFixed(2)+'%"></span></div>';
      });
    } else if (t==='pct') {
      rows.filter(r=>num(r.pct)!=null && num(r.v)!=null && r.k).slice(0,3).forEach(function(r) {
        html+='<div style="'+row+'" title="경기 내 백분위 '+Math.round(between(r.pct,0,100))+'"><span style="'+fit+'width:43px;color:var(--pn-chart-sub,#9cb0d5)">'+safe(r.k)+'</span>'+
          '<span style="'+track+'#1d2a4d;flex:1"><span style="'+track+'linear-gradient(90deg,#2ee6c5,#9ff5e6);width:'+between(r.pct,0,100)+'%"></span></span>'+
          '<span style="min-width:20px;text-align:right;font-weight:800">'+safe(r.v)+'</span></div>';
      });
    } else if (t==='goal') {
      rows.slice(0,3).forEach(function(r) {
        if (r[0]!=null && r[1]!=null && !/[?？]/.test(r[0]+''+r[1]))
          html+='<div style="'+row+(/^\d+\s*[–:-]\s*\d+$/.test(r[0])?'color:#f2b134;font-weight:800':'')+'"><span style="'+fit+'">'+safe(r[0])+'</span><span style="'+fit+'">'+safe(r[1])+'</span></div>';
      });
    }
    return html ? '<div style="width:100%;display:flex;flex-direction:column;justify-content:center;gap:'+(t==='split'?'2':'0')+'px;color:var(--pn-chart-ink,#c7d2e8);font-size:max(12px,var(--pn4-min,12px));line-height:14px">'+html+'</div>' : '';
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
        '<circle cx="23" cy="23" r="20" fill="none" stroke="var(--pn-chart,'+mint+')" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="'+val+' 100" transform="rotate(-90 23 23)"/>'+
        '<text x="23" y="27.5" text-anchor="middle" fill="var(--pn-chart-ink,#eef1f5)" font-weight="850" font-size="13"'+(text.length>3?' textLength="31" lengthAdjust="spacingAndGlyphs"':'')+'>'+safe(text)+'</text></svg>'+
        '<span style="font-size:max(12px,var(--pn4-min,12px));line-height:15px;color:var(--pn-chart-ink,#c7d2e8)">'+safe(p.cap)+'</span></div>';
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

  function fixture(d,m) { return [d.career || '', d.season || '', d.club || '', m.date, m.home, m.away].join('|'); }
  function count(v) { var n=num(v); return Number.isSafeInteger(n) && n>=0 ? n : null; }

  // These fields are optional. Never infer shot coordinates from player totals or formation.
  function shotCard(c,s,o) {
    var shots=arr(o.shots);
    // Optional normalized attacking half, 0–100 across and down from the goal line.
    // An unclassified miss is never assigned to the goalkeeper from aggregate counts.
    if (!shots.length || !shots.every(validShot) || (o.total!=null && o.total!==shots.length)) return null;
    var points=[], goals=0, saves=0, inside=0, boxes=true, totalXg=0;
    for (var q of shots) {
      if (q.min!=null && (count(q.min)==null || +q.min>o.min)) return null;
      var result=q.goal?'goal':q.saved===true?'save':q.saved===false?'other':'unknown';
      if (/^(goal|save|other)$/.test(q.result)) {
        if (q.goal!==(q.result==='goal') || (result!=='unknown' && result!==q.result)) return null;
        result=q.result;
      }
      if (q.goal && q.saved===true) return null;
      if (result==='goal') goals++;
      if (result==='save') saves++;
      if (typeof q.insideBox!=='boolean') boxes=false;
      if (q.insideBox===true) inside++;
      totalXg+=+q.xg;
      points.push({x:+q.x,y:+q.y,result:result});
    }
    if (goals>o.a || (o.target!=null && (o.target<goals+saves || o.target>shots.length))) return null;
    var x=totalXg.toFixed(2), big=shots.length+'회';
    var ctx='슈팅 '+shots.length+(o.target!=null?' · 유효 '+o.target:'')+(boxes?' · 박스 안 '+inside:'');
    var q6={type:'shot',min:o.min,shots:points,scored:goals,target:o.target,ctx:ctx,big:String(goals),unit:'골',
      chip:'슛당 xG '+(totalXg/shots.length).toFixed(2)};
    return {tag:'경기 기록',t:'우리 팀 슛',l1:'슛 <em>'+big+'</em>',l2:'xG '+x,
      op4:{lab:'SHOT MAP',ko:'슛 위치',ctx:'우리 팀 · '+o.min+'′',big:big,em:'xG '+x},
      pic:{type:'pitch',shots:shots,r6:q6}};
  }
  // The delay queue holds value copies. FM's next sample must not change queued player stats.
  function capture(list,mine) {
    return arr(list).filter(p=>p && p.rating>0).map(p=>({
      mine:mine,name:p.name,id:p.id,no:p.no,pos:Y.mcBitPos && Y.mcBitPos(p),rating:p.rating,
      goals:p.goals,shots:p.shots,aerialOk:p.aerialOk,aerial:p.aerial,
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
    if (num(p.goals)>(p.mine?o.a:o.b)) return null;
    var ratios=[], goals=count(p.goals), target=count(p.onTarget), shots=count(p.shots);
    function ratio(label,a,b) { if (a!=null && b>0 && a<=b) ratios.push([label,a,b]); }
    if (target!=null && (shots==null || target<=shots) && (goals==null || goals<=target)) {
      ratio('골 전환',goals,target);
      ratio('유효 슛',target,shots);
    }
    ratio('공중볼',count(p.aerialOk),count(p.aerial));
    if (!ratios.length && rows.length!==3) return null;
    var name=clean(p.name), big=(+p.rating).toFixed(1), sq=p.mine && findPlayer(c.d.squad,name);
    var tie=men.filter(q=>+q.rating===+p.rating).length>1, em=+p.goals===3?'해트트릭':tie?'공동 1위':'평점 1위';
    var id=num(p.id)>0?+p.id:sq && num(sq.id)>0?+sq.id:null;
    var no=count(p.no)>0 && p.no<1000?+p.no:null, info=[plain(p.pos),no?'#'+no:''].filter(Boolean).join(' ');
    var q6=ratios.length?{type:'player',min:o.min,no:no,ratios:ratios,chip:em,tone:'gold',big:big,
      ctx:name+(info?' · '+info:'')}:null;
    if (q6 && !p.mine && /^#[a-f0-9]{6}$/i.test(o.opp)) q6.primary=o.opp;
    return {tag:'오늘의 선수',t:safe(name),l1:'평점 <em>'+big+'</em>',l2:em,
      op4:{lab:'PLAYER',ko:'오늘의 선수',ctx:name,big:big,em:em,face:{id:id,name:name}},pic:{type:'pct',rows:rows,r6:q6}};
  }

  // Preserve the five results selected by the note. Recent games run newest first,
  // table form runs oldest first. Points and W/D/L use the same five visible chips.
  function formCard(id,pic,d,m,mh,min) {
    if (!m || !d || !d.club || !m.date || !same(mh?m.home:m.away,d.club)) return null;
    var us=clean(d.club), them=clean(mh?m.away:m.home), opp=byClub(d,them);
    var last=arr(d.recent).slice(0,5), day=String(m.date).slice(0,10);
    if (!them || last.some(g=>g && g.date && String(g.date).slice(0,10)>=day)) return null;
    var selected=arr(pic.list).join(''), a=last.map(g=>g && g.res).reverse().join('');
    var b=String(opp && opp.form || '').slice(-5), league=false;
    if (id==='oppform') {
      var row=myRow(d)||byClub(d,us);
      if (row && row.form) { a=String(row.form).slice(-5); league=true; }
    }
    if (![a,b].every(x=>/^[WDL]{5}$/.test(x)) || selected!==(id==='form'?a:b)) return null;
    var wdl=['W','D','L'].map(k=>a.split(k).length-1), ctx=league?'리그 최근 5경기':'최근 5경기';
    var run=0;
    for (var game of arr(d.recent)) {
      if (!game || typeof game.home!=='boolean' || !/^[WDL]$/.test(game.res)) break;
      if (game.home!==mh) continue;
      if (game.res==='L') break;
      run++;
    }
    if (run>=2) ctx+=' · '+(mh?'홈':'원정')+' '+run+'경기 무패';
    function form(s) { return s.replace(/[WDL]/g,k=>({W:'승',D:'무',L:'패'})[k]); }
    return {type:'form',min:min===0?'KO':min,ctx:ctx,big:String(wdl[0]),wdl:wdl,us:us,them:them,
      forms:[[us,form(a)],[them,form(b)]]};
  }

  function choose(id,c,k) {
    if (on4() && k.pic && /^(winprob|shotmap|player-of-match|club-milestone)$/.test(id)) return k.pic;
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
    if (on4() && (id==='form' || id==='oppform') && pic.type==='chips') {
      if (!c.scoreHeld) pic.r6=formCard(id,pic,c.d,c.m,c.mh,c.min);
      if (pic.r6) pic.fixture=fixture(c.d,c.m);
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

    // FM groups own goals with the side credited on the scoreboard (mcIncApply).
    // Capture the incident minute before queuing. The observation time is never a goal time.
    function goalTimes(m,mh,o) {
      if (!Y.mcIncKind || !Y.mcIncMin) return [];
      var goals=[];
      for (var ours of [true,false]) {
        var list=arr(ours===mh?m.hInc:m.aInc).filter(e=>e && /^(goal|og)$/.test(Y.mcIncKind(e.type)));
        if (list.length!==(ours?o.a:o.b)) return [];
        for (var e of list) {
          var min=count(Y.mcIncMin(e)), plus=/\+\s*(\d+)/.exec(e.time);
          if (!min) return [];
          if (plus) min+=+plus[1];
          if (min>o.min) return [];
          goals.push({min:min,ours:ours});
        }
      }
      return goals.sort((a,b)=>a.min-b.min);
    }
    function sample(d, c) {
      var m = c && c.m || d && d.liveMatch && d.liveMatch.match, H = Y.pnoteH || {}, now = Date.now();
      if (!d || !m || m.live === false || m.done || m.replay === 'True' || m.replay === true ||
          !m.date || !m.home || !m.away || /shoot|penalt|fulltime/i.test(m.period || '')) return null;
      var min = n(c && c.min != null ? c.min : (H.mcMinute || Y.mcMinute || function () { return null; })(m));
      var mh = c && c.mh != null ? !!c.mh : m.mineHome != null ? !!m.mineHome : H.mineHome ? H.mineHome(d, m) : d.club === m.home;
      if (min == null || min > 130 || (d.club && clean(d.club) !== clean(mh ? m.home : m.away))) return null;
      var id = fixture(d,m);
      if (!state || state.id !== id) {
        if (!recent.has(id)) recent.set(id, Object.create(null));
        if (recent.size > 12) recent.delete(recent.keys().next().value);
        state = { id: id, club: clean(d.club), seen: recent.get(id), queue: [], hist: [], at: null };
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
      if (count(a)==null || count(b)==null || (on4() && (count(m.hs)!==+sp.hs || count(m.as)!==+sp.as))) return null;
      if (s.now && (s.now.a>a || s.now.b>b)) { s.queue=[]; s.hist=[]; s.old=null; }
      if (!s.rates && Y.winRates) {
        var r = Y.winRates(d, m, mh);
        if (r && n(r[0]) > 0 && n(r[1]) > 0) s.rates = [+r[0], +r[1]];
      }
      var us = (mh ? m.hStats : m.aStats) || {}, th = (mh ? m.aStats : m.hStats) || {};
      var ru = reds(m.hMen, m.hInc), rt = reds(m.aMen, m.aInc);
      var snap = { at: now, min: min, a: a, b: b, ru: mh ? ru : rt, rt: mh ? rt : ru,
        x: n(us.ExpectedGoals), y: n(th.ExpectedGoals), player: youth(d, mh ? m.hMen : m.aMen, m.date, min) };
      if (on4()) {
        if (a+b) snap.goals=goalTimes(m,mh,snap);
        if (a && !s.seen['club-milestone']) snap.scorers=arr(mh?m.hMen:m.aMen)
          .filter(p=>p && count(p.goals)>0 && clean(p.name)).map(p=>({name:clean(p.name),goals:+p.goals,id:p.id}));
        if (min>=55 && !s.seen['player-of-match']) {
          snap.opp=mh?m.acol:m.hcol;
          snap.men=capture(mh?m.hMen:m.aMen,true).concat(capture(mh?m.aMen:m.hMen,false));
        }
        var shots=mh?m.hShots:m.aShots;
        if (!s.seen.shotmap && Array.isArray(shots)) {
          snap.total=count(us.TotalShots); snap.target=count(us.ShotsOnTarget);
          snap.shots=shots.map(q=>q && {x:q.x,y:q.y,xg:q.xg,goal:q.goal,min:q.min,result:q.result,
            saved:q.saved,insideBox:q.insideBox});
        }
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

    function winGraph(s,o) {
      if (!s.rates || !Y.winAt || !o || o.min>94 || o.a!==s.now.a || o.b!==s.now.b || Date.now()-o.at>40000) return null;
      var pts=[], last, delta;
      s.hist.forEach(function(p) {
        if (p.min>o.min) return;
        if (p.w===undefined) p.w=probability(s.rates,p);
        if (p.w==null) return;
        pts.push([p.min,p.w,false]);
        last=p;
      });
      if (pts.length<2 || !last || last.min!==o.min) return null;
      var old=s.hist[o.min-15], percent=Math.round(last.w*100);
      if(old && old.w!=null) delta=percent-Math.round(old.w*100);
      var goals=arr(o.goals).filter(g=>g.min>=pts[0][0]);
      goals.forEach(g=>{ var pt=pts.find(q=>q[0]===g.min); if (pt) pt[2]=true; });
      var goal=goals[goals.length-1], before=pts[pts.length-2], label='직전';
      // Call it pre-goal only when a real earlier sample has exactly the preceding score.
      if (goal) {
        var prior=pts.slice().reverse().find(q=>q[0]<goal.min);
        var sc=prior && s.hist[prior[0]];
        if (sc && sc.a===o.a-Number(goal.ours) && sc.b===o.b-Number(!goal.ours)) {
          before=prior;
          label=goal.ours?'득점 전':'실점 전';
        }
      }
      var prev=Math.round(before[1]*100), gap=percent-prev;
      var q6={type:'win',min:o.min,win:percent,prev:prev,big:String(percent),unit:'%',goals:goals,
        us:s.club,ctx:(s.club?s.club+' · ':'')+label+' '+prev+'%',chip:gap?(gap>0?'▲ ':'▼ ')+Math.abs(gap)+'%p':'변동 없음',
        points:pts.map(q=>[q[0],Math.round(q[1]*100)])};
      var ctx=delta!=null?'15분 전 대비':o.min+'분 기준', big=percent+'%';
      return {tag:'경기 전망',t:'승리 확률',l1:'승리 확률 <em>'+big+'</em>',l2:ctx,
        op4:{lab:'WIN PROB',ko:'승 확률',ctx:ctx,big:big,em:delta?(delta>0?'▲':'▼')+Math.abs(delta)+'%p':delta===0?'유지':''},
        pic:{type:'line',pts:pts,r6:q6}};
    }
    boardWin=function(d,m) {
      var s=sample(d,null);
      return s && mark(winGraph(s,s.old),s,s.old);
    };

    function win(c, s, o) {
      if (!s.rates || !Y.winAt || o.min < 20 || o.min > 94) return null;
      var prev = s.hist[o.min - 15], point = s.hist[o.min];
      var a = point && point.w!==undefined ? point.w : probability(s.rates,o);
      var b = prev ? (prev.w!==undefined ? prev.w : probability(s.rates,prev)) : null;
      if (a == null || (!(o.min >= 60 && Math.abs(o.a - o.b) <= 1) && (b == null || Math.abs(a - b) + 1e-10 < 0.1))) return null;
      if (on4()) return winGraph(s,o);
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
      // first-late-v1 (PC c26/c27: '선제골 공식' 8 and 36 min after the opener): only within 5 game minutes of the goal
      var gm = pn && pn._S && pn._S.goalMin, cm = c.min != null ? +c.min : null;
      if (gm == null || cm == null || cm < gm || cm - gm > 5) return null;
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

    // Use club-season rows, never season leaders or the pre-goal "one more" note.
    // lgAll is the app's read-only club history. Read it once, only with a delayed scorer.
    function milestone(c,s,o) {
      var d=c.d, day=String(c.m.date).slice(0,10), season=d.season, scorers=arr(o.scorers);
      if (!season || !d.club || !scorers.length || !Y.lgAll || scorers.reduce((v,p)=>v+p.goals,0)>o.a ||
          /친선|friendl|프리시즌|pre-?season|테스티모니얼|testimonial/i.test(c.m.comp || '') ||
          arr(d.recent).some(g=>g && g.date && String(g.date).slice(0,10)>=day)) return null;
      if (!s.clubRows) s.clubRows=arr(Y.lgAll(d)).filter(x=>x && x.cur)
        .map(x=>({n:x.n,id:x.id,rows:x.rows,seasons:x.seasons}));
      for (var p of scorers) {
        var active=arr(s.now.scorers).filter(x=>x.name===p.name && x.id===p.id);
        var squad=arr(d.squad).filter(x=>x && same(x.name,p.name));
        if (active.length!==1 || active[0].goals!==p.goals || squad.length!==1) continue;
        var man=squad[0], a=count(man.apps), g=count(man.goals);
        if (a==null || g==null || (man.id!=null && p.id!=null && man.id!=p.id)) continue;
        var players=s.clubRows.filter(x=>x && same(x.n,p.name) && (x.id==null || man.id==null || x.id==man.id));
        if (players.length!==1 || !players[0].rows || !arr(players[0].seasons).length) continue;
        var rows=players[0].rows, current=rows[season], earlier=arr(players[0].seasons).filter(x=>x!==season);
        if (current && (count(current[0])!==a || count(current[1])!==g)) continue;
        if (earlier.some(x=>!rows[x] || !(count(rows[x][0])>0) || count(rows[x][1])==null)) continue;
        var games=a+1, goals=g+p.goals, seasons=[];
        earlier.forEach(x=>{ games+=+rows[x][0]; goals+=+rows[x][1]; seasons.push([x,+rows[x][1]]); });
        if (!goals || goals%25) continue;
        seasons.push([season,g+p.goals]);
        var ctx=p.name+' · '+clean(d.club)+' 통산', q={type:'mile',min:o.min,big:String(goals),unit:'호 골',
          tone:'gold',ctx:ctx,games:games,chip:games+'경기',
          seasons:seasons.slice(-3).map(r=>[plain(r[0]).replace(/^\d\d(\d\d)\/(?:\d\d)?(\d\d)$/,'$1/$2'),r[1]])};
        return {tag:'이정표',t:safe(p.name),l1:'구단 통산 <em>'+goals+'호 골</em>',l2:q.chip,
          op4:{lab:'MILESTONE',ko:'이정표',ctx:ctx,big:goals+'호 골',em:q.chip},
          pic:{type:'kv',k:'경기당',v:(goals/games).toFixed(2)+'골',sub:q.chip,r6:q}};
      }
      return null;
    }

    function mark(k,s,o) {
      if (k && k.pic && k.pic.r6) k.pic.observed={match:s.id,at:o.at,a:o.a,b:o.b};
      return k;
    }
    function kind(id, from, make, extra) {
      return { id: id, opta4: !!extra, cat: 'sit', at: [from, 130], make: function (c) {
        if (!c || !c.d || !c.m || (extra && !on4()) || (on4() && c.scoreHeld)) return null;
        var s = sample(c.d, c), o = s && s.old;
        if (!o || s.seen[id] || Date.now() - o.at > 40000 || o.a !== s.now.a || o.b !== s.now.b) return null;
        if (c.sc && (n(c.sc.us) !== o.a || n(c.sc.th) !== o.b)) return null; // score corrected while throttled
        if (o.min>s.min || (extra && o.min<from)) return null;
        var k = mark(make(c, s, o),s,o);
        if (k) s.seen[id] = 1;
        return k;
      } };
    }
    // Called only for the selected note. Never resample here or look up a new player.
    var shownForm;
    function showForm(key,id,q) {
      if (shownForm && shownForm.key===key && shownForm.id!==id) return null;
      if (q && key) shownForm={key:key,id:id};
      return q || null;
    }
    Y.pn6Data=function(k,p,sh,d,o) {
      if (!on4() || !k) return null;
      var id=k._id || k.id || (p && p.t), pic=k.pic || {}, q=pic.r6, stamp=pic.observed;
      if (!/^(win|winprob|shotmap|player-of-match|club-milestone|form|oppform)$/.test(id)) return null;
      var m=d && d.liveMatch && d.liveMatch.match, H=Y.pnoteH || {};
      var form=id==='form' || id==='oppform';
      if (!m) return form?showForm(pic.fixture,id,q):q || null;
      if (m.live===false || m.done || m.replay===true || m.replay==='True' || /shoot|penalt|fulltime/i.test(m.period || '')) return null;
      var mh=m.mineHome!=null?!!m.mineHome:H.mineHome?H.mineHome(d,m):same(m.home,d.club);
      var key=fixture(d,m), sc=H.spoilSc || Y.spoilSc, sp=sc?sc(m,1):m;
      if (!sp || sp.wait || sp.ft || !same(d.club,mh?m.home:m.away)) return null;
      if (form) {
        if (pic.fixture && pic.fixture!==key) return null;
        return showForm(key,id,q || formCard(id,pic,d,m,mh,o && o.min));
      }
      if (!q || !stamp || stamp.match!==key || stamp.a!==count(mh?sp.hs:sp.as) || stamp.b!==count(mh?sp.as:sp.hs) ||
          (o && count(o.min)!=null && q.min>o.min)) return null;
      return q;
    };
    Y.pnExtra = [kind('club-milestone', 1, milestone, true), kind('firstgoal', 1, opening), kind('debut', 1, debut), kind('winprob', 20, win),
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
  // R6 miniature charts. All geometry is local to the 172 x 54 viewBox.
  (function () {
    // Use the card's variables so a visible graph updates without re-rendering the SVG.
    // Keep fixed kit numbers and W/D/L chip lettering on their own contrasting fills.
    const gold='var(--pn-chart,#ffc451)', blue='var(--pn-rival,#508af5)', pale='var(--pn-rival,#91baff)';
    const mint='var(--pn-save,#57ebc0)', white='var(--pn-chart-ink,#fcfcfd)', grey='var(--pn-chart-sub,#c3bdc9)';
    const list=a=>Array.isArray(a)?a:[], last=a=>a[a.length-1], finite=Number.isFinite;
    const count=v=>Number.isSafeInteger(v)&&v>=0, pct=v=>finite(v)&&v>=0&&v<=100;
    const time=v=>finite(v)&&v>=0&&v<1000, minute=v=>Math.floor(v)+'′';
    const round=v=>Math.round(v*100)/100;
    const name=v=>typeof v==='string'?v.trim():'';
    const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
    function svg(label,body) {
      return body?'<svg role="img" aria-label="'+esc(label)+'" width="172" height="54" viewBox="0 0 172 54">'+body+'</svg>':'';
    }
    function box(x,y,w,h,c,r=0) {
      return '<rect x="'+round(x)+'" y="'+round(y)+'" width="'+round(w)+'" height="'+round(h)+'" fill="'+c+'" rx="'+r+'"/>';
    }
    function line(d,c,w=1,fill='none',dash='') {
      return '<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="'+fill+'"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>';
    }
    function dot(x,y,r,c,stroke='none',w=1) {
      return '<circle cx="'+round(x)+'" cy="'+round(y)+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
    }
    function text(x,y,v,c=grey,size=11,anchor='start',max=0) {
      if (v==null||v==='') return '';
      // Fit long club names without measuring the DOM. The accessible label keeps the full name.
      let fit='',s=String(v);
      if (/[가-힣]/.test(s)) size=Math.max(12,size);
      if (max) {
        let width=0;
        for (const ch of s)
          width+=size*(/[\s.,il′]/.test(ch) ? .33 : /[^\x00-\x7f]/.test(ch)||/[MW@]/.test(ch) ? 1 : /[A-Z]/.test(ch) ? .76 : .63);
        if (width>max) fit=' textLength="'+max+'" lengthAdjust="spacingAndGlyphs"';
      }
      return '<text x="'+round(x)+'" y="'+round(y)+'" fill="'+c+'" font-size="'+size+'" font-weight="'+
        (size>=20?900:size>11?800:700)+'" text-anchor="'+anchor+'"'+fit+'>'+esc(s)+'</text>';
    }
    const rowY=(i,n)=>31+17*(i-(n-1)/2);
    function goal(q) {
      const goals=list(q.goals).filter(g=>g&&time(g.min)).slice(-3);
      const placed=goals.length&&goals.every(g=>pct(g.x)&&pct(g.y));
      const season=count(q.season)?q.season+'호 골':'', win=pct(q.win)?'승률 '+Math.round(q.win)+'%':'';
      let s='',info=goals.map(g=>g.min+'분').join(', ');
      if (placed) {
        s=box(2,6,99,42,'var(--pn-chart-bg,#222025)')+line('M35 7v41M68 7v41M2 20H101M2 34H101','var(--pn-chart-rule,#4b424c)')+
          line('M2 48V6H101V48','var(--pn-chart-ink,#ebe6dd)',1.8)+line('M2 48H101','var(--pn-chart-sub,#a69fac)');
        goals.forEach((g,i)=>{
          const x=2+.99*g.x, y=6+.42*g.y, recent=i===goals.length-1;
          if (recent) s+=dot(x,y,7,'none',gold,1.4);
          s+=dot(x,y,recent?4:3.3,gold,recent?white:'none');
          const above=x<35&&y>22, tx=above?Math.max(1,x-8):x<35?x+10:Math.max(25,x-(recent?13:10));
          s+=text(tx,above?y-7:y+4,minute(g.min),recent?gold:grey,recent?12:11,x<35?'start':'end');
        });
      } else if (goals.length>1) {   // goal-min-once-v1: one goal's minute is already on the left tag
        // Time-only events never get a point inside a goalmouth.
        s=text(51,14,'득점 시각',grey,11,'middle');
        goals.forEach((g,i)=>{
          const x=51+(i-(goals.length-1)/2)*34, recent=i===goals.length-1;
          s+=box(x-15,23,30,22,recent?'var(--pn-chart-bg,#453323)':'var(--pn-chart-bg,#2a232b)',3)+text(x,38,minute(g.min),recent?gold:white,12,'middle');
        });
      }
      const x=(placed||goals.length>1)?111:55;
      if (season) s+=text(x,12,'시즌')+text(x,34,season,gold,16,'start',61);
      if (win) s+=text(x,season?49:31,win,white);
      return svg([info&&(info+(placed?' 득점 위치':' 득점')),season&&'시즌 '+season,win].filter(Boolean).join('. '),s);
    }
    function events(q,start,end) {
      return list(q.goals).filter(g=>g&&time(g.min)&&g.min>=start&&g.min<=end&&typeof g.ours==='boolean');
    }
    function win(q) {
      const pts=list(q.points).filter(p=>p&&time(p[0])&&pct(p[1]));
      if (pts.length<2) return '';
      const start=pts[0][0],end=last(pts)[0],now=Math.round(last(pts)[1])+'%';
      if (end<=start||pts.some((p,i)=>i&&p[0]<pts[i-1][0])) return '';
      const X=t=>Math.round(3+126*(t-start)/(end-start)),Y=v=>Math.max(4,Math.min(40,Math.round(22+.38*(50-v))));
      const path=pts.map(p=>X(p[0])+' '+Y(p[1])).join('L');
      let s=line('M3 40L'+path+'V40Z','none',0,'var(--pn-chart-bg,#16302d)')+line('M3 22H129','var(--pn-chart-sub,#747482)',1,'none','3 3')+line('M'+path,mint,2);
      const goals=events(q,start,end), ticks=[];
      goals.forEach(g=>{
        const p=pts.find(p=>p[0]===g.min);
        // Mark the timeline when there is no probability observation at the goal.
        s+=dot(X(g.min),p?Y(p[1]):40,g.min===end?3.3:2.7,g.ours?gold:blue,white,.8);
        if (g.min>start&&g.min<end&&!ticks.includes(g.min)) ticks.push(g.min);
      });
      s+=text(169,14,now,mint,13,'end')+text(169,30,'50%',grey,11,'end')+text(3,52,minute(start));
      const labels=ticks.sort((a,b)=>a-b).slice(end>=100?-3:-4);
      const gap=labels.length<=3?24:22;
      let prev=5;
      labels.forEach((t,i,a)=>{
        const pos=X(t),next=i<a.length-1?X(a[i+1]):129;
        const center=pos-Math.max(0,Math.floor((gap-next+pos)/2));
        const x=Math.min(129-gap*(a.length-i),Math.max(prev+gap,center));
        s+=text(x,52,minute(t),grey,11,'middle');prev=x;
      });
      s+=text(129,52,minute(end),grey,11,'middle');
      return svg((name(q.us)||'우리 팀')+' 승리 확률 '+(pct(q.prev)?Math.round(q.prev)+'% → ':'')+now+
        goals.map(g=>', '+g.min+'분 '+(g.ours?'득점':'실점')).join(''),s);
    }
    function stats(q) {
      const rows=list(q.stats).filter(r=>Array.isArray(r)&&name(r[0])&&[r[1],r[2]].every(x=>finite(x)&&x>=0)).slice(0,3);
      let s='',labels=[];
      rows.forEach(([k,a,b,u],i)=>{
        const y=31+18*(i-(rows.length-1)/2),l=a+b?34*(a/(a+b)):0,r=a+b?34*(b/(a+b)):0;
        u=name(u);
        s+=text(0,y,a+u,gold,12,'start',29)+box(30,y-7,34,6,'var(--pn-chart-track,#453323)',2)+box(64-l,y-7,l,6,gold,2)+
          text(86,y,k,white,11,'middle',42)+box(108,y-7,34,6,'var(--pn-chart-track,#233555)',2)+box(108,y-7,r,6,blue,2)+text(172,y,b+u,pale,12,'end',29);
        labels.push(k+' '+a+u+' 대 '+b+u);
      });
      return svg(labels.join(', '),s);
    }
    function shot(q) {
      const shots=list(q.shots);
      if (!shots.length||!shots.every(p=>p&&pct(p.x)&&pct(p.y))) return '';
      let s=box(1,3,109,49,'var(--pn-chart-bg,#112e29)',3)+line('M20 4V35H91V4M40 4V16H71V4M43 35Q55 48 68 35M1 4H110','var(--pn-chart-sub,#557e71)',1.1)+line('M46 4H65',white,2.5);
      const known=shots.every(p=>['goal','save','other'].includes(p.result));
      const counts=[0,0,0],colors=[gold,mint,grey];
      // A feed with only goal flags cannot identify which specific shots were saved.
      for (let i=2;i>=0;i--) shots.forEach(p=>{
        const kind=p.result==='goal'?0:p.result==='save'?1:2;
        if (kind!==i) return;
        counts[i]++;
        s+=dot(1+1.09*p.x,3+.49*p.y,[3.9,3,2.6][i],i===2?'none':colors[i],[white,'none',grey][i],i===2?1.2:1);
      });
      const labels=['득점','선방',known?'기타':'그 외'],info=[];
      labels.forEach((k,i)=>{
        if (i===1&&!known&&!counts[i]) return;
        const y=10+i*17,c=colors[i];
        s+=dot(120,y,3,i===2?'none':c,c)+text(128,y+4,k)+text(171,y+4,counts[i],c,12,'end');
        info.push(k+' '+counts[i]);
      });
      return svg('슈팅 '+shots.length+'회, '+info.join(', '),s);
    }
    // Short forms only inside a narrow plot. A shared abbreviation falls back to the distinct originals.
    function clubLabel(team, peers) {
      function abbr(t) {
        const s=name(t);
        if (/^웨스트 브로미치( 앨비언)?$/.test(s)) return 'WBA';
        if (/^울버햄프턴( 원더러스)?$/.test(s)) return '울브스';
        if (/^맨체스터 (시티|유나이티드)$/.test(s)) return /시티$/.test(s)?'맨시티':'맨유';
        return s.replace(/\s+(시티|유나이티드|원더러스|홋스퍼|포리스트|팰리스|FC|AFC|City|United|Wanderers|Hotspur|Forest)$/i,'') || s;
      }
      const label=abbr(team);
      return peers.some(p=>p!==team && abbr(p)===label) ? team : label;
    }
    function flow(q) {
      const values=list(q.values).slice(-18);
      if (!values.some(finite)) return '';
      const range=time(q.from)&&time(q.min)&&q.min>q.from?minute(q.from)+'–'+minute(q.min):'';
      const a=name(q.us)||'우리 팀',b=name(q.them)||'상대',n=values.length;
      const active=range?Math.min(n,count(q.buckets)?q.buckets:5):0;
      const dx=165/Math.max(15,n),x0=167-active*dx;
      const peak=Math.max(.05,...values.filter(finite).map(v=>v<0?-v*21/16:v));
      let s=(active?box(x0,1,171-x0,39,'var(--pn-chart-bg,#43301f)',3):'')+line('M0 23H171','var(--pn-chart-sub,#705f55)');
      values.forEach((v,i)=>{
        if (!finite(v)||!v) return;
        const recent=i>=n-active,h=21*(Math.abs(v)/peak);
        s+=box(168-dx*(n-i)+(recent?3:0),v>0?23-h:24,dx-4,h,v<0?blue:recent?gold:'#c48a38',1);
      });
      s+=text(1,51,clubLabel(a,[b]),gold,12,'start',59)+text(66,51,clubLabel(b,[a]),pale,12,'start',51)+text(170,52,range,white,11,'end',49);
      return svg('경기 흐름. 위쪽은 '+a+', 아래쪽은 '+b+(range?'. '+range+' 강조':''),s);
    }
    function player(q) {
      const rows=list(q.ratios).filter(r=>Array.isArray(r)&&name(r[0])&&count(r[1])&&count(r[2])&&r[1]<=r[2]).slice(0,3);
      const no=count(q.no)&&q.no>0&&q.no<1000?q.no:null;
      if (no==null&&!rows.length) return '';
      const color=(v,fallback,ref)=>/^#[\da-f]{6}$/i.test(name(v))&&name(v).toLowerCase()!==ref?name(v):fallback;
      const shirt=color(q.primary,'#812337','#8a1f30'),trim=color(q.trim,'#ffc451','#f2b134');
      const ink=parseInt(shirt.slice(1,3),16)*.3+parseInt(shirt.slice(3,5),16)*.59+parseInt(shirt.slice(5),16)*.11>145?'#131418':'#fcfcfd';
      let s=line('M14 5L6 9 1 19 9 23 12 18V48H43V18L46 23 54 19 49 9 40 5 34 4Q28 13 21 4Z',trim,1.3,shirt)+
        line('M15 5V47M40 5V47',trim,3)+line('M21 5Q28 15 34 5',trim,2)+text(27.5,37,no,ink,no>=10?16:21,'middle',22);
      const labels=no==null?[]:[no+'번'];
      rows.forEach(([k,val,total],i)=>{
        const y=rowY(i,rows.length),c=k==='골 전환'?gold:mint,off='var(--pn-chart-track,#4b4048)',width=total>9?31:38;
        s+=text(60,y,k,grey,11,'start',40);
        if (total>16) s+=box(102,y-7,width-2,7,off,1.2)+box(102,y-7,(width-2)*val/total,7,c,1.2);
        else for(let j=0;j<total;j++) s+=box(102+j*width/total,y-7,width/total-1.6,7,j<val?c:off,1.2);
        s+=text(171,y,val+(total>9?'/':' / ')+total,white,11.5,'end',68-width);
        labels.push(k+' '+val+'/'+total);
      });
      return svg(labels.join(', '),s);
    }
    function mile(q) {
      const rows=list(q.seasons).filter(r=>Array.isArray(r)&&name(r[0])&&count(r[1])).slice(-3);
      const hasRate=count(q.games)&&q.games>0&&/^\d+$/.test(q.big)&&count(+q.big);
      const max=Math.max(1,...rows.map(r=>r[1])),rate=hasRate?(+q.big/q.games).toFixed(2):'';
      const x=rows.length?22:86;
      let s=hasRate?text(x,16,'경기당',grey,11,'middle')+text(x,38,rate,gold,16,'middle',43):'';
      if (hasRate&&rows.length) s+=line('M48 6V48','var(--pn-chart-rule,#4b424c)');
      const labels=hasRate?['경기당 '+rate+'골']:[];
      rows.forEach(([season,n],i)=>{
        const y=rowY(i,rows.length),j=3-rows.length+i,c=j===2?gold:grey;
        const start=hasRate?96:50,len=147-start;
        s+=text(start-40,y,season,c,11,'start',38)+box(start,y-7,len,7,'var(--pn-chart-track,#3c3532)',1.5)+
          box(start,y-7,len*n/max,7,['#b74a5a','#e57182',gold][j],1.5)+text(171,y,n,c,12,'end',22);
        labels.push(season+' 시즌 '+n+'골');
      });
      return svg(labels.join(', '),s);
    }
    function against(q) {
      const path=list(q.path),team=name(q.them),score=name(q.score);
      const at=time(q.min)?minute(q.min):/^\d+(?:\+\d+)?$/.test(q.min)?q.min+'′':'';
      function summary() {
        if (!score&&!team) return '';
        return svg([at,team,score].filter(Boolean).join(' '),box(1,3,170,48,'var(--pn-chart-bg,#152035)',3)+text(9,19,at,pale,12)+
          text(9,39,clubLabel(team,[]),white,13,'start',90)+text(163,34,score,pale,19,'end',60));
      }
      if (path.length<2||!path.every(p=>p&&pct(p[0])&&pct(p[1]))) return summary();
      const pts=path.map(p=>[round(1+1.04*p[0]),round(3+.48*p[1])]);
      const [ex,ey]=pts.pop(),[x,y]=last(pts),n=pts.length-1;
      const len=Math.hypot(x-ex,y-ey);
      if (!len) return summary();
      const dx=(x-ex)/len,dy=(y-ey)/len;
      const arm=d=>[Math.round(ex+8*dx-d*dy),Math.round(ey+8*dy+d*dx)].join(' ');
      let s=box(1,3,104,48,'var(--pn-chart-bg,#152035)',3)+line('M2 4V50M2 11H40V43H2M2 19H15V35H2M40 19Q51 27 40 35','var(--pn-chart-sub,#536681)')+line('M2 20V34',white,2.5);
      if (n) s+=line('M'+pts.map(p=>p.join(' ')).join('L'),grey,1.5,'none','3 2')+pts.slice(0,-1).map(p=>dot(p[0],p[1],3,grey)).join('');
      s+=line('M'+x+' '+y+'L'+ex+' '+ey+'M'+arm(4.72)+'L'+ex+' '+ey+' '+arm(-4.72),pale,2)+dot(x,y,4,blue,white,1.5);
      const label=name(q.attack)||'실점 과정';
      s+=text(112,15,label,white,11,'start',59)+line('M112 27h15',grey,1.6,'none','3 2')+text(132,31,'패스 '+n)+
        line('M112 43h15',pale,2)+text(132,47,'슈팅 1',pale);
      return svg(team+' '+label+'. 패스 '+n+'회, 슈팅 1회',s);
    }
    function other(q) {
      const rows=list(q.rows).filter(r=>r&&name(r.h)&&name(r.a)&&count(r.hs)&&count(r.as)).slice(0,2);
      let s='',labels=[];
      rows.forEach((r,i)=>{
        const y=18+26*i+(rows.length===1?13:0),score=r.hs+'–'+r.as,draw=r.hs===r.as;
        const at=/^\d{1,3}(?:\+\d+)?$/.test(r.min)?r.min+'′':name(r.min),gap=score.length>3?22:18;
        s+=box(0,y-15,172,22,'var(--pn-chart-bg,#2a232b)',3)+text(3,y,at,mint,11,'start',22)+
          text(86-gap,y,clubLabel(r.h,[r.a]),white,12,'end',86-gap-(at?28:4))+text(86,y+1,score,gold,13,'middle',gap*2-3)+
          text(86+gap,y,clubLabel(r.a,[r.h]),white,12,'start',(draw?57:83)-gap);
        if (draw) s+=box(145,y-13,25,18,'var(--pn-chart-track,#453b41)',3)+text(157.5,y,'1점',white,11,'middle');
        labels.push([at,r.h,score,r.a,draw?'무승부 시 각 1점':''].join(' '));
      });
      return svg(labels.join('. '),s);
    }
    function rank(q) {
      const rows=list(q.rows).filter(r=>r&&count(r.pos)&&r.pos>0&&name(r.name)&&Number.isInteger(r.pts)).slice(0,3);
      const me=rows.find(r=>r.me);
      let s='',labels=[];
      rows.forEach((r,i)=>{
        const y=rowY(i,rows.length),diff=me?r.pts-me.pts:null,c=r.me?white:grey;
        const delta=r.me?q.delta:r.delta,arrow=Number.isInteger(delta)&&delta?(delta>0?'▲':'▼'):'';
        const gap=r.me?(arrow?arrow+' '+Math.abs(delta):''):diff==null?'':diff?(diff>0?'+':'−')+Math.abs(diff)+'점':'동률';
        const color=r.me?(delta<0?'var(--pn-chart-bad,#ffa5ad)':mint):diff===0?'var(--pn-chart-sub,#a69fac)':diff<0?'var(--pn-chart-bad,#ffa5ad)':mint;
        if (r.me) s+=box(0,y-12,172,17,'var(--pn-chart-bg,#632030)',2)+box(0,y-12,3,17,gold);
        s+=text(9,y,r.pos,c)+text(29,y,clubLabel(r.name,rows.map(x=>x.name))+(!r.me&&arrow?' '+arrow:''),c,12,'start',64)+
          text(114,y,gap,color,11,'middle',34)+text(166,y,r.pts+'점',r.me?gold:white,12,'end',33);
        labels.push(r.pos+'위 '+r.name+' '+r.pts+'점 '+gap);
      });
      return svg(labels.join('. '),s);
    }
    function form(q) {
      const fills={'승':'#12634e','무':'#4b4b57','패':'#8c3044'};
      let s='',labels=[];
      list(q.forms).slice(0,2).forEach((r,i)=>{
        if (!r||!name(r[0])||!/^[승무패]+$/.test(name(r[1]))) return;
        const y=i?44:18,results=name(r[1]).slice(-5);
        let pts=0;
        s+=text(0,y,clubLabel(r[0],list(q.forms).filter(Boolean).map(t=>t[0])),i?pale:gold,12,'start',56);
        [...results].forEach((v,j)=>{
          const x=59+17*j;
          s+=box(x,y-14,15,20,fills[v],3)+text(x+7.5,y,v,'#fcfcfd',12,'middle');
          pts+=v==='승'?3:v==='무'?1:0;
        });
        s+=text(172,y,pts+'점',white,12,'end');
        labels.push(r[0]+' '+results+', 승점 '+pts);
      });
      return svg(labels.join('. '),s);
    }
    function race(q) {
      const a=list(q.home),b=list(q.away),end=q.min,start=time(q.from)?q.from:0;
      const valid=rows=>rows.every((p,i)=>Array.isArray(p)&&time(p[0])&&p[0]>=start&&p[0]<=end&&finite(p[1])&&p[1]>=0&&
        (!i||p[0]>=rows[i-1][0]&&p[1]>=rows[i-1][1]));
      if (!time(end)||end<=start||!a.length||!b.length||!valid(a)||!valid(b)) return '';
      if (start&&(a[0][0]!==start||b[0][0]!==start)) return '';
      const u=last(a)[1],v=last(b)[1],max=Math.max(u,v)||1;
      const X=t=>Math.round(2+130*(t-start)/(end-start)),Y=x=>Math.round(39-34*(x/max));
      const half=start<45&&end>45&&X(45)>24&&X(45)<110;
      let s=line('M2 39H132'+(half?' M'+X(45)+' 4V39':''),'var(--pn-chart-rule,#4b424c)',1,'none','3 2');
      function steps(rows,c) {
        // A late first observation is a baseline, not a shot from zero.
        const baseline=rows[0][0]===start;
        let path='M2 '+(baseline?Y(rows[0][1]):39);
        rows.forEach(([t,xg],i)=>{if (i||!baseline) path+='H'+X(t)+'V'+Y(xg);});
        return line(path+'H132',c,2);
      }
      s+=steps(b,blue)+steps(a,gold);
      let marked=0;
      events(q,start,end).sort((a,b)=>Number(b.ours)-Number(a.ours)).forEach(g=>{
        const samples=(g.ours?a:b).filter(p=>p[0]===g.min);
        if (samples.length!==1) return;
        s+=dot(X(g.min),Y(samples[0][1]),2.8,g.ours?gold:blue,white);
        marked++;
      });
      s+=text(1,52,minute(start))+(half?text(X(45),52,minute(45),grey,11,'middle'):'')+
        text(132,52,minute(end),grey,11,'middle')+text(171,14,u.toFixed(2),gold,13,'end',34)+text(171,33,v.toFixed(2),pale,13,'end',34);
      return svg('누적 기대득점. '+(name(q.us)||'우리 팀')+' '+u.toFixed(2)+', '+(name(q.them)||'상대')+' '+v.toFixed(2)+(marked?'. 점은 득점 시점':''),s);
    }
    const render={goal,win,stat:stats,shot,flow,player,mile,against,other,rank,form,race};
    Y.pn6Art=q=>q&&Object.prototype.hasOwnProperty.call(render,q.type)?render[q.type](q):'';
  }());
})();
