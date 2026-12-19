/* First visit, settings and lounge */
(function (Y) {
  'use strict';
  if (!Y?.mods?.rooms?.bridge || Y.mods.yg5lounge) return;
  const B = Y.mods.rooms.bridge, body = document.body, seen = 'yagobi.yg5.guide';
  const active = () => body.classList.contains('yg5') && Y.mods.rooms.on() && Y.state.data?.club && !Y.state.data.archive;
  const list = a => Array.isArray(a) ? a.filter(Boolean) : [];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num = n => n != null && n !== '' && Number.isFinite(+n);
  const val = (n,unit='') => num(n) ? (+n)+unit : '—';
  const stamp = date => esc(String(date || '날짜 미정').replace(/^(\d{4})-(\d\d)-(\d\d).*$/,'$2.$3'));
  const usable = key => B.has(key) && !B.hidden(key);
  const arrow = '<svg class="y5l-arr" aria-hidden="true" viewBox="0 0 20 20"><path d="M3 10h14m-6-6 6 6-6 6"/></svg>';
  const go = (k, name) => usable(k) ? '<button type="button" data-y5l-go="'+k+'">'+name+arrow+'</button>' : '';
  const line = (label, value) => '<div class="y5l-row"><span>'+label+'</span><b>'+value+'</b></div>';
  const panel = (title,content,link='') => '<section class="y5l-panel"><div class="y5l-h"><strong>'+title+'</strong>'+link+'</div>'+content+'</section>';
  const muted = text => '<p class="y5l-empty">'+text+'</p>';
  const meter = p => '<span aria-hidden="true" class="y5l-rail"><i style="width:'+Math.max(0,Math.min(100,p))+'%"></i></span>';
  function table(d) {
    const rows = list(d.table).filter(x=>x.team).sort((a,b)=>a.pos-b.pos);
    if(Y.mods.yg5?.beforeLeague?.(d)) return {rows:[],mine:null};
    const mine = rows.find(x=>x.mine) || rows.find(x=>x.team===d.club);
    return {rows,mine};
  }

  let guide, door, story, mounted, opened = false, folded = false;
  function closeGuide() {
    if (!guide) return;
    if (guide.open) guide.close();
    guide.remove(); guide = null;
  }
  function clubCard(d, mine) {
    const st = d.status || {}, played = mine?.played ?? st.played;
    const left = st.remaining, rank = mine?.pos ?? st.position;
    const form = String(mine?.form || st.form || '').toUpperCase().match(/[WDL]/g)?.slice(-6);
    const progress = num(played) && num(left) && +played + +left > 0 ?
      meter(100*played/(+played + +left)) + line('리그 일정',val(played,'경기 소화')+' · '+val(left,'경기 남음')) : line('리그 출전',val(played,'경기'));
    const formRow = form ? line('최근 리그 성적','<span class="g61-form">'+form.map(v=>'<b data-form="'+v+'">'+({W:'승',D:'무',L:'패'})[v]+'</b>').join('')+'</span>') : '';
    const info = ['<div class="y5l-hero"><div class="y5l-stripes" aria-hidden="true"></div>',
      '<span>'+esc([d.division,d.season].filter(Boolean).join(' · '))+'</span><strong>'+esc(d.club)+'</strong>',
      '<div class="y5l-stats">', [['순위',val(rank,'위')],['승점',val(mine?.points ?? st.points)],['명단',Array.isArray(d.squad)?d.squad.length+'명':'—']]
      .map(([t,n])=>'<div>'+t+'<b>'+n+'</b></div>').join(''),'</div></div>'].join('');
    const game = list(d.next)[0];
    return '<section class="y5l-panel">'+info+'<div class="y5l-info">'+progress+formRow+
      line('게임 날짜',esc(d.gameDate || '—'))+line('다음 상대',game ? stamp(game.date)+' · '+esc(game.opp || '미정') : '일정 미정')+'</div></section>';
  }
  function routeCard() {
    const rooms = [
      ['today','오늘','now','순위 · 일정 · 최근 결과'],
      ['match','경기','game','경기 준비 · 라이브 · 리포트'],
      ['squad','팀','squad@list','명단 정렬 · 훈련 · 이적'],
      ['rec','기록','lobby','시즌 전망 · 통계 · 업적'],
      ['play','라운지','story','신문 · 팬 광장 · 상점']
    ];
    return panel('방을 골라 바로 열기', '<div class="y5l-paths">'+rooms.filter(r=>usable(r[2])).map(([id,name,k,sub])=>
      go(k,B.icon(id)+'<span><b>'+name+'</b><small>'+sub+'</small></span>')).join('')+'</div>');
  }
  function careerCard(d, mine) {
    const hist = list(d.careerSeasons).filter(h=>h.season && (h.season!==d.season || h.club && h.club!==d.club)).slice(-3);
    if (d.season) hist.push({season:d.season,club:d.club,division:d.division,position:val(mine?.pos ?? d.status?.position,'위'),current:true});
    const rows = hist.map(h=>'<div class="y5l-season'+(h.current?' y5l-now':'')+'"><b>'+esc(h.season)+'</b><span>'+
      esc(h.club && h.club!==d.club ? h.club : h.division || h.club || '—')+'</span><b>'+esc(h.position || '—')+'</b></div>').join('');
    return panel('감독 경력', (rows || muted('시즌 기록이 쌓이면 여기에 표시합니다.'))+
      '<div class="y5l-about"><b>기록은 그대로 이어집니다.</b><p>이적시장은 팀에서, 클럽하우스는 라운지에서 찾을 수 있어요.</p>'+
      '<p>설정 → 화면에서 언제든 먹빛 · 구버전을 선택할 수 있어요.</p></div>');
  }
  function intro() {
    if (!active() || guide?.open) return;
    if (typeof window.HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
    const d = Y.state.data;
    const {mine} = table(d);
    const n = document.createElement('dialog');
    n.id = 'y5Guide'; n.setAttribute('aria-labelledby','y5GuideTitle'); n.setAttribute('aria-modal','true');
    n.innerHTML = '<div class="y5l-heading"><div><span>새 야고비 · 7.0</span><h2 id="y5GuideTitle">다섯 방으로 시작하기</h2></div>'+
      '<button type="button" autofocus data-y5l-close aria-label="닫기">✕</button></div><div class="y5l-grid">'+clubCard(d,mine)+routeCard()+careerCard(d,mine)+
      '</div><div class="y5l-foot"><button type="button" data-y7-old>구버전으로 돌아가기</button>'+
      '<button type="button" data-y5l-settings>설정 열기</button><button type="button" data-y5l-close>현재 화면 보기'+arrow+'</button></div>';
    n.addEventListener('cancel',e=>{e.preventDefault();closeGuide();});
    n.addEventListener('keydown',e=>e.stopPropagation());
    n.onclick=e=>{
      const b=e.target.closest('button');
      if (!b) return;
      closeGuide();
      if (b.hasAttribute('data-y7-old')) {B.choose7('yg6-legacy');return;}
      if (b.dataset.y5lGo) Y.mods.yg5.go(b.dataset.y5lGo);
      if (b.hasAttribute('data-y5l-settings')) settings();
    };
    body.append(n); guide=n; n.showModal(); opened=true;
    try {localStorage.setItem(seen,'1');} catch (_) {}
  }

  function compare(d, mine, rows, next) {
    const opp = next?.opp && rows.find(x=>x.team===next.opp && x!==mine);
    const title = '리그 기록';
    if (!mine || !opp || next.league===false) {
      const s = d.status || {};
      return panel(title,line('순위',val(mine?.pos ?? s.position,'위'))+line('승점',val(mine?.points ?? s.points))+
        line('득점',val(mine?.gf ?? s.goalsFor))+line('실점',val(mine?.ga ?? s.goalsAgainst)),go('lobby','기록 홈'));
    }
    const head = '<div class="y5l-versus"><b>'+esc(d.club)+'</b><span>대</span><b>'+esc(next.opp)+'</b></div>';
    const values = [['points','승점'],['gf','득점'],['ga','실점'],['won','승리']].map(([k,label])=>{
      const a = mine[k], b = opp[k], max = Math.max(1,+a||0,+b||0);
      return '<div class="y5l-pair"><b>'+val(a)+'</b>'+meter(num(a)?a/max*100:0)+'<span>'+label+'</span>'+meter(num(b)?b/max*100:0)+'<b>'+val(b)+'</b></div>';
    }).join('');
    return panel('두 팀의 '+title,head+values,go('game','경기 보기'));
  }
  function race(rows,mine) {
    const start = Math.max(0,Math.min(rows.length-5,rows.indexOf(mine)-2));
    const near = rows.slice(start,start+5), top = Math.max(1,...near.map(x=>+x.points || 0));
    const lines = near.map(x=>'<div class="y5l-rank'+(x===mine?' y5l-now':'')+'"><span>'+val(x.pos,'위')+'</span><b>'+esc(x.team)+'</b>'+
      meter(num(x.points)?x.points*100/top:0)+'<b>'+val(x.points)+'</b></div>').join('');
    return panel('순위 경쟁 · 승점',lines || muted('리그 순위가 나오면 주변 팀과 비교합니다.'),go('predict','시즌 전망'));
  }
  function schedule(next,rows) {
    const head = '<div class="y5l-fixture"><span>날짜</span><span>상대</span><span>장소</span><span>순위</span></div>';
    return panel('다가오는 경기',next.length ? head+next.slice(0,4).map(g=>'<div class="y5l-fixture"><b>'+stamp(g.date)+'</b><span>'+esc(g.opp || '상대 미정')+'</span><span>'+
      (g.home===true?'홈':g.home===false?'원정':'—')+'</span><b>'+val(g.league===false?null:rows.find(x=>x.team===g.opp)?.pos,'위')+'</b></div>').join('') : muted('예정된 경기가 없습니다.'),go('matches','전체 일정'));
  }
  function leaders(d) {
    const top = list(d.squad).filter(p=>p.name && num(p.goals) && num(p.assists)).map(p=>({name:p.name,g:+p.goals,a:+p.assists,total:+p.goals + +p.assists}))
      .filter(p=>p.total>0).sort((a,b)=>b.total-a.total || b.g-a.g).slice(0,4);
    const lines = top.map(p=>'<div class="y5l-hit"><b>'+esc(p.name)+'</b><span>'+p.g+'</span><span>'+p.a+'</span><b>'+p.total+'</b></div>').join('');
    return panel('공격 포인트',lines ? '<div class="y5l-hit"><span>선수</span><span>골</span><span>도움</span><span>합계</span></div>'+lines :
      muted('골과 도움을 기록한 선수가 여기에 나옵니다.'),go('squad@list','명단'));
  }
  function paint() {
    if (!story || !active() || Y.state.view!=='story') return;
    if (!door) {
      door = document.createElement('section'); door.id='y5Lounge'; door.setAttribute('aria-label','라운지');
      door.onclick=e=>{
        const b=e.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-y7-old')) {B.choose7('yg6-legacy');return;}
      if (b.dataset.y5lGo) Y.mods.yg5.go(b.dataset.y5lGo);
        if (b.hasAttribute('data-y5l-fold')) {
          folded=!folded;
          door.querySelector('#y5Digest').hidden=folded;
          b.setAttribute('aria-expanded',String(!folded)); b.textContent=folded?'경기 자료 펼치기':'경기 자료 접기';
        }
      };
    }
    const d = Y.state.data, next=list(d.next), {mine,rows}=table(d);
    const content = '<div class="y5l-top"><strong>라운지</strong><span>'+esc([d.club,d.gameDate].filter(Boolean).join(' · '))+'</span>'+
      '<button type="button" data-y5l-fold aria-controls="y5Digest" aria-expanded="'+(!folded)+'">'+(folded?'경기 자료 펼치기':'경기 자료 접기')+'</button></div>'+
      '<div id="y5Digest"'+(folded?' hidden':'')+'>'+compare(d,mine,rows,next[0])+race(rows,mine)+schedule(next,rows)+leaders(d)+'</div>';
    if (door._content!==content) door.innerHTML=door._content=content;
    if (door.parentNode!==story) story.prepend(door);
  }

  // Enhance the existing settings home. Native search, navigation, helpers and edition checks stay in place.
  function mount(ov) {
    const api = ov?.__sv;
    if (!active() || !api?.home || api.home.querySelector('#y5Prefs')) return;
    const target = document.createElement('div'); target.id='y5Prefs';
    const help = {
      guide:'다섯 방과 현재 구단 보기', '#y5Preview':'새 야고비 5방 · 먹빛 구버전 6방', '[data-stkeys]':'방 이동 · 경기 창 단축키',
      screen:'화면 배율 · 글꼴 · 접근성', noti:'큰 팝업과 작은 알림 따로 고르기', basic:'FM과 함께 시작하거나 닫기',
      '[data-stbackup]':'카드 · 업적 · 설정 내보내기', '[data-nsdiag]':'창 전환과 연결 상태 확인', '[data-nshelp]':'자주 묻는 질문과 기록 위치'
    };
    const items = [
      ['화면 전환','today',[['처음 안내 다시 보기','guide'],['5방과 6방 전환','#y5Preview'],['단축키','[data-stkeys]']]],
      ['화면과 알림','match',[['테마와 글자 크기','screen'],['팝업과 소리','noti'],['앱 실행과 업데이트','basic']]],
      ['기록과 도움','rec',[['기록 백업','[data-stbackup]'],['문제 진단','[data-nsdiag]'],['도움말','[data-nshelp]']]]
    ];
    target.innerHTML=items.map(([name,icon,options])=>panel(B.icon(icon)+name,options.map(([label,selector])=>
      '<button type="button" data-y5l-link="'+selector+'"><span>'+label+'<small>'+esc(help[selector])+'</small></span>'+arrow+'</button>').join(''))).join('');
    target.onclick=e=>{
      const key=e.target.closest('button')?.dataset.y5lLink;
      if (!key) return;
      if (key==='guide') {ov.__svClose(); intro(); return;}
      if (/^[a-z]+$/.test(key)) {api.go(key,true); return;}
      const node=ov.querySelector(key);
      if (node) api.jump(node,key==='#y5Preview'?'screen':'basic');
      else api.go(key==='#y5Preview'?'screen':'basic',true);
    };
    api.home.prepend(target);
  }
  function settings() { if (active()) Y.openSettings(); }
  function check() {
    if (!active()) return;
    const ov=body.querySelector('.st-ov');
    if (ov!==mounted) {
      status.disconnect(); mounted=ov;
      if (ov) status.observe(ov,{attributes:true,attributeFilter:['class']});
    }
    if (ov) {mount(ov); return;}
    if (opened || Y.state.mode==='report' || Y.mods.yg5.route().live ||
        body.querySelector('dialog[open],[aria-modal=true]:not([hidden]),#drawer:not([hidden])')) return;
    try { opened = localStorage.getItem(seen)==='1'; } catch (_) {}
    if (!opened && !firstFrame) firstFrame=requestAnimationFrame(()=>{
      // Defer the guide past Escape.
      firstFrame=0;
      if (!opened && active() && Y.state.mode!=='report' && !Y.mods.yg5.route().live &&
          !body.querySelector('.st-ov,dialog[open],[aria-modal=true]:not([hidden]),#drawer:not([hidden])')) intro();
    });
  }
  const status=new MutationObserver(check), panels=new MutationObserver(check), issue=new MutationObserver(paint);
  let observing=false, firstFrame=0;
  function draw(r) {
    if (!active()) return off();
    if (!observing) {panels.observe(body,{childList:true}); observing=true;}
    const shortcut=document.getElementById('y7QuickBack');
    if(!r.live || opened) shortcut?.remove();
    else if(!shortcut) {
      let unseen=false;
      try { unseen=localStorage.getItem(seen)!=='1'; } catch (_) {}
      if(unseen){
        const b=document.createElement('button');b.id='y7QuickBack';b.type='button';
        b.textContent='구버전으로 돌아가기';b.onclick=()=>B.choose7('yg6-legacy');
        document.querySelector('#y5Rail .y5-tabs')?.prepend(b);
      }
    }
    const source=r.key==='story' ? r.host : null;
    if (source!==story) {
      issue.disconnect(); door?.remove(); story=source;
      if (story) issue.observe(story,{childList:true});
    }
    if (story) paint();
    check();
  }
  function off() {
    cancelAnimationFrame(firstFrame); firstFrame=0;
    panels.disconnect(); status.disconnect(); issue.disconnect(); observing=false;
    closeGuide(); door?.remove(); mounted?.querySelector('#y5Prefs')?.remove();
    door=story=mounted=null; folded=false;
  }
  Y.mods.yg5lounge={draw,off,settings,intro};
})(window.YG);
