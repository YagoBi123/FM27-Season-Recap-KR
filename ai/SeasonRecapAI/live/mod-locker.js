/* A five-locker bay, accessible player drawer and the existing depth calculator. */
(function () {
  'use strict';
  const Y = window.YG, esc = Y.esc;
  let key = '', tab = 'rack', page = 0;
  const labels = {next:'다음 경기', depth:'보강 우선순위', youth:'U21 선수', race:'리그 순위'};
  const hex = (v, f) => /^#[0-9a-f]{6}$/i.test(v) ? v : f;
  const roster = d => (d.squad || []).filter(p => p && p.name);
  function sheet() {
    if (document.getElementById('ylkStyles')) return;
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.id = 'ylkStyles'; l.href = '/v6-locker-room.css'; document.head.appendChild(l);
  }
  function initial(d) {
    const a = roster(d);
    const starter = (d.lineup || []).find(x => a.some(p => p.name === x.name) && x.pos && !/GK/.test(x.pos));
    return {title:'홈 라커룸', primary:hex(d.color,'#80374b'), trim:'#efd49b', material:'oak', pattern:'band', density:'normal',
      hero:(starter || a[0] || {}).name || '', focus:'next', skin:'gpt-locker'};
  }
  function players(d,p) {
    const a = roster(d).slice(), i = a.findIndex(x => x.name === p.hero);
    if (i >= 0) { const star = a.splice(i,1)[0]; a.splice(Math.min(2,a.length),0,star); }
    return a;
  }
  function appearance(d,p) {
    return 'style="--kit:' + hex(p.primary,hex(d.color,'#80374b')) + ';--piping:' + hex(p.trim,'#efd49b') + '"';
  }
  function bay(person,p,preview) {
    const num = +person.number > 0 ? String(+person.number) : '–';
    const cls = 'ylk-bay' + (person.name === p.hero ? ' ylk-featured' : '');
    const tag = preview ? 'div' : 'button';
    return '<'+tag+' class="'+cls+'" '+(preview?'':'type="button" data-ylk-player="'+esc(person.name)+'" aria-label="'+esc(person.name+' 선수 상세')+'" title="'+esc(person.name)+'"')+'>'
      + '<span class="ylk-niche"><span class="ylk-hung"><i class="ylk-cloth pat-'+(/^(stripe|hoops|solid)$/.test(p.pattern)?p.pattern:'band')+'"></i><span class="ylk-print"><small>'+esc(Y.lastName(person.name))+'</small><b>'+esc(num)+'</b></span></span></span>'
      + '<span class="ylk-tag"><strong>'+esc(person.name)+'</strong><small>'+esc(Y.posName(person.pos) || person.pos || '포지션 미정')+(person.name === p.hero?' · 주인공':'')+'</small></span></'+tag+'>';
  }
  function focus(d,p) {
    if (p.focus === 'depth') {
      const r = roster(d).length && Y.dkCheck(d).worst;
      return [labels.depth, r ? (Y.DK_KO[r.k] || r.k) : '스쿼드 대기',r ? (r.why.join(' · ') || '뎁스 안정') : '선수단이 들어오면 확인할 수 있어요.'];
    }
    if (p.focus === 'youth') {
      const young = roster(d).filter(x => x.age > 0 && x.age <= 21);
      return [labels.youth,young.length+'명', young.slice(0,2).map(x=>x.name).join(' · ') || '등록된 U21 선수가 없어요.'];
    }
    if (p.focus === 'race') {
      const s = d.status || {};return [labels.race, s.position ? s.position+'위' : '집계 전', s.points != null ? '승점 '+s.points : d.division || ''];
    }
    const g = (d.next || [])[0];
    return [labels.next, g && g.opp || '일정 대기', g ? [g.home?'홈':'원정',g.date,g.comp].filter(Boolean).join(' · ') : 'FM에서 일정이 들어오면 표시돼요.'];
  }
  function rack(d,p,preview) {
    sheet();
    const list = players(d,p), count = preview ? 3 : 5;
    const start = preview ? Math.min(1,Math.max(0,list.length-3)) : Math.min(page,Math.max(0,Math.ceil(list.length/count)-1))*count;
    const info = focus(d,p), material = ['steel','archive'].includes(p.material) ? p.material : 'oak';
    const items = list.slice(start,start+count);
    return '<div class="ylk-layout ylk-'+material+(p.density==='compact'?' ylk-compact':'')+'" '+appearance(d,p)+'><div class="ylk-rack">'
      + (items.length ? items.map(x=>bay(x,p,preview)).join('') : '<p class="ylk-blank">FM에서 선수단 화면을 열면 등록된 선수의 유니폼이 걸려요.</p>')+'</div>'
      + (preview?'':'<aside class="ylk-brief"><small>CLUB NOTES</small><span>'+esc(info[0])+'</span><b>'+esc(info[1])+'</b><p>'+esc(info[2])+'</p>'
      + (p.hero && roster(d).some(x=>x.name===p.hero)?'<button type="button" data-ylk-player="'+esc(p.hero)+'">주인공 상세 ↗</button>':'')+'</aside>')+'</div>';
  }
  function personList(arr) {
    return arr.length ? arr.map(p=>'<button type="button" data-ylk-player="'+esc(p.name)+'">'+esc(p.name)+'</button>').join(' ') : '—';
  }
  function plan(d) {
    if (!roster(d).length) return '<p class="ylk-blank">선수단 데이터가 들어오면 포지션별 뎁스를 볼 수 있어요.</p>';
    const rows = Y.dkCheck(d).rows;
    return '<div class="ylk-plan"><table><thead><tr><th>포지션</th><th>주전</th><th>후보</th><th>U21 · 주전/후보 중</th><th>보강 진단</th></tr></thead><tbody>'+rows.map(r=>
      '<tr><th scope="row"><b>'+esc(r.k)+'</b> '+esc(Y.DK_KO[r.k]||'')+'</th><td>'+personList(r.st)+'</td><td>'+personList(r.bk)+'</td><td>'+personList(r.st.concat(r.bk).filter(p=>p.age>0 && p.age<=21))+'</td><td><strong class="ylk-'+esc(r.lv)+'">'+({bad:'보강 시급',warn:'점검',good:'안정'}[r.lv])+' · '+r.score+'</strong><small>'+esc(r.why.join(' · '))+'</small></td></tr>').join('')+'</tbody></table></div>';
  }
  function room(d) {
    sheet();
    const k=Y.careerKey(d,'clubskin')+'|'+d.club;
    if(k!==key){key=k;tab='rack';page=0;}
    const p=Object.assign(initial(d),Y.clubLook() || {});
    const pages=Math.ceil(roster(d).length/5);page=Math.max(0,Math.min(page,pages-1));
    return '<section class="ylk"><header><div><small>'+esc([d.season,d.division].filter(Boolean).join(' / '))+'</small><h2>'+esc(tab==='rack'?p.title:'스쿼드 설계도')+'</h2></div><div class="ylk-bar">'
      + ['rack','plan'].map((x,i)=>'<button type="button" data-ylk-tab="'+x+'" aria-pressed="'+(tab===x)+'">'+['라커룸','설계도'][i]+'</button>').join('')
      + (Y.aiOn(d)?'<button type="button" data-ylk-studio>AI 구단 스킨 ↗</button>':'')+'</div></header>'
      +(tab==='rack'?rack(d,p,false):plan(d))
      +'<footer><span>'+esc(d.club || '')+' · '+(tab==='rack'?'유니폼을 누르면 선수 상세가 열려요.':'현재 포메이션 기준 · 선수 이름을 누르면 상세가 열려요.')+'</span>'
      +(tab==='rack' && pages>1?'<div><button type="button" data-ylk-pg="-1" aria-label="이전 라커" '+(!page?'disabled':'')+'>←</button> '+(page+1)+' / '+pages+' <button type="button" data-ylk-pg="1" aria-label="다음 라커" '+(page+1>=pages?'disabled':'')+'>→</button></div>':'')+'</footer></section>';
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-ylk-tab],[data-ylk-pg],[data-ylk-studio],[data-ylk-player]');if(!b) return;
    const d=Y.state.data;
    if(b.hasAttribute('data-ylk-player')) {Y.openPlayer(b.dataset.ylkPlayer);return;}
    if(b.hasAttribute('data-ylk-studio')) {Y.loadMod('clubstudio',()=>Y.mods.clubstudio.open());return;}
    if(b.dataset.ylkTab) tab=b.dataset.ylkTab;
    if(b.dataset.ylkPg) page+=Number(b.dataset.ylkPg);
    const host=b.closest('.ylk'); if(host){host.outerHTML=room(d);const direction=b.dataset.ylkPg;
      const same=direction && document.querySelector('.ylk [data-ylk-pg="'+direction+'"]:not(:disabled)');
      const target=same || (direction && document.querySelector('.ylk [data-ylk-pg]:not(:disabled)')) || document.querySelector('.ylk [data-ylk-tab="'+tab+'"]');
      if(target)target.focus({preventScroll:true});}
  });
  Y.mods.locker={room,rack,initial,sheet,focus};
})();
