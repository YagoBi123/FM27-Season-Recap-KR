(function(Y) {
  'use strict';
  if(!Y||Y.mods.slmatch||!Y.mods.starlab)return;
  const {panel,inspect,esc,num,text,int,date,today,active,cell}=Y.mods.starlab;
  const version='포아송 1',maxRecords=400,maxBytes=480*1024;
  const scope=d=>JSON.stringify([d.club,d.division,d.season]),identity=d=>JSON.stringify([d.career,scope(d)]);
  const inRoom=()=>Y.state.view==='lab'&&Y.state.labTab==='race';
  const key=d=>Y.careerKey(d,'slxp');
  const result=g=>g.gf>g.ga?'W':g.gf===g.ga?'D':'L';
  const final=g=>g&&g.league===true&&date(g.date)&&typeof g.home==='boolean'&&text(g.opp)&&int(g.gf,50)&&int(g.ga,50)&&g.res===result(g)&&!g.live&&!g.postponed&&!g.cancelled&&g.done!==false;
  function sameLeague(d,g){
    if(g.comp!==d.division || g.friendly || g.penWin || g.penLoss || g.lv ||
       g.club && g.club!==d.club || g.career && g.career!==d.career ||
       g.division && g.division!==d.division || g.season && g.season!==d.season)return false;
    const season=/^(\d{4})([\/-]\d{2,4})?$/.exec(d.season);
    if(!season)return true;
    const month=season[2]?'-07-01':'-01-01';
    return g.date>=season[1]+month&&g.date<(+season[1]+1)+month;
  }
  const match=(r,g)=>r.date===g.date&&r.home===g.home&&r.opp===g.opp;
  const probability=p=>Array.isArray(p)&&p.length===3&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&Math.abs(p[0]+p[1]+p[2]-1)<1e-8;
  const expected=p=>p[0]*3+p[1],pts=i=>[3,1,0][i];
  const brier=(p,i)=>p.reduce((s,v,k)=>s+(v-Number(k===i))**2,0);
  const ownerOk=d=>!Y.state.noClub&&!d?.noClub&&text(d?.career)&&text(d.club)&&text(d.division)&&text(d.season)&&date(today(d))&&!d.unemployed&&!d.jobless;
  // slxp is the shared immutable contract. Scoring metadata stays in slxr.
  const mid=r=>JSON.stringify([r.scope,r.date,r.opp,r.home]);
  const pack=r=>({mid:mid(r),date:r.date,comp:'league',opp:r.opp,oppId:r.oppId??null,home:r.home,
    xp:expected(r.p),pW:r.p[0],pD:r.p[1],pL:r.p[2],model:'xp1',fixedAt:r.at});
  const fits=s=>Math.max(new TextEncoder().encode(s).length,s.length*2)<=maxBytes;
  const read=k=>localStorage.getItem(k);
  function decode(d,raw,more){
    const x=raw==null?{v:1,rows:[]}:JSON.parse(raw);
    const y=more==null?{v:1,assistant:false,meta:{}}:JSON.parse(more);
    if(x?.v!==1||!Array.isArray(x.rows)||x.rows.length>maxRecords||y?.v!==1||!y.meta||typeof y.meta!=='object'||Array.isArray(y.meta))throw Error('data');
    const seen=new Set(),rows=x.rows.map(v=>{
      if(typeof v?.mid!=='string'||seen.has(v.mid)||v.comp!=='league'||v.model!=='xp1'||!text(v.opp)||!date(v.date)||!date(v.fixedAt)||
         v.fixedAt>v.date||typeof v.home!=='boolean'||v.oppId!==null&&(!Number.isSafeInteger(v.oppId)||v.oppId<=0))throw Error('data');
      seen.add(v.mid);
      const [s]=JSON.parse(v.mid),p=[v.pW,v.pD,v.pL],m=y.meta[v.mid]||{};
      const r={scope:s,at:v.fixedAt,date:v.date,opp:v.opp,oppId:v.oppId,home:v.home,p,ref:m.ref,done:m.done};
      if(mid(r)!==v.mid||typeof s!=='string'||!probability(p)||!Number.isFinite(v.xp)||Math.abs(expected(p)-v.xp)>1e-9||
        m.ref&&!probability(m.ref)||m.done&&(!date(m.done.at)||m.done.at<r.date||!int(m.done.score,2)))throw Error('data');
      return r;
    });
    const future=rows.some(r=>r.at>today(d)||r.done&&r.done.at>today(d));
    return {book:{rows,assistant:y.assistant===true},future};
  }
  // One bounded snapshot per career. Recover syntax failures only, never a deleted or newer record.
  const copy=(id,x,y)=>'[1,'+JSON.stringify(id)+','+x+','+y+']';
  function storage(d){
    const id=key(d),aux=Y.careerKey(d,'slxr'),good=Y.careerKey(d,'slxg'),raw=read(id),more=read(aux);
    const store={id,raw,aux,more,good};
    try{return {...store,...decode(d,raw,more)};}
    catch(error){
      if(!(error instanceof SyntaxError))throw error;
      const saved=read(good);
      if(!saved||!fits(good+saved))throw error;
      const [v,owner,x,y]=JSON.parse(saved);
      if(v!==1||owner!==id||(!x&&!y))throw error;
      function repair(current,old){
        let parsed;
        try{parsed=JSON.parse(current);}catch(_){if(old!=null)return JSON.stringify(old);throw error;}
        if(JSON.stringify(parsed)!==JSON.stringify(old))throw error;
        return current;
      }
      const a=repair(raw,x),b=repair(more,y);
      return {...store,...decode(d,a,b),recover:{a,b,saved}};
    }
  }
  function commit({id,aux,good,raw,more},value,extra,snapshot){
    if(read(id)!==raw||read(aux)!==more)throw Error('conflict');
    let a=false,b=false;
    try{
      if(extra!==more){localStorage.setItem(aux,extra);a=true;}
      if(value!==raw){localStorage.setItem(id,value);b=true;}
      if(snapshot!=null&&read(good)!==snapshot)localStorage.setItem(good,snapshot);
    }catch(e){
      const undo=(k,v)=>v==null?localStorage.removeItem(k):localStorage.setItem(k,v);
      if(b)undo(id,raw);
      if(a)undo(aux,more);
      throw e;
    }
  }
  function persist(store,changeRows=false){
    const {book,id,raw,aux,more,good}=store;
    const value=changeRows?JSON.stringify({v:1,rows:book.rows.map(pack)}):raw;
    const extra=JSON.stringify({v:1,assistant:book.assistant,meta:Object.fromEntries(book.rows.map(r=>[mid(r),{ref:r.ref,done:r.done}]))});
    if(value===raw&&extra===more)return;
    const snapshot=copy(id,value,extra);
    if(book.rows.length>maxRecords||!fits(id+value+aux+extra)||!fits(good+snapshot)){
      notice='보관 한도에 닿았어요. 오래된 기록을 정리한 뒤 다시 시도해 주세요.';return;
    }
    commit(store,value,extra,snapshot);
  }
  function prospect(d,a,strengths,matchOdds){
    if(!a.ok)return {reason:'리그 기록을 확인할 때까지 새 전망을 보류해요.'};
    if(d.seasonComplete||d.status?.remaining===0)return {reason:'이번 시즌 남은 리그 경기가 없어요.'};
    const list=(Array.isArray(d.next)?d.next:[]).filter(g=>g?.league===true&&sameLeague(d,g)&&date(g.date)&&g.date>=today(d)&&
      !g.cancelled&&!g.postponed&&!g.done&&!g.live&&!g.res&&g.gf==null&&g.ga==null).sort((a,b)=>a.date.localeCompare(b.date));
    const g=list[0];
    if(!g)return {reason:'다음 리그 일정이 확인되면 전망을 열 수 있어요. 컵 경기는 제외해요.'};
    if(!a.teams.has(g.opp)||g.opp===d.club||typeof g.home!=='boolean'||list[1]?.date===g.date||
       (Array.isArray(d.recent)?d.recent:[]).some(x=>x?.league&&sameLeague(d,x)&&match(g,x)))return {reason:'상대·날짜·홈 여부가 분명한 한 경기만 고정할 수 있어요.'};
    const st=strengths(d);
    if(!st)return {reason:'리그에 팀당 평균 한 경기 이상의 기록이 필요해요.'};
    const neutral={att:1,def:1};
    const odds=s=>{const line=matchOdds(s,d.club,g.opp,g.home);return [line?.win,line?.draw,line?.loss];};
    const p=odds(st),ref=odds({avg:st.avg,map:{[d.club]:neutral,[g.opp]:neutral}});
    if(!probability(p)||!probability(ref))return {reason:'두 팀의 득실 자료를 확인해 주세요.'};
    return {row:{scope:scope(d),at:today(d),date:g.date,opp:g.opp,oppId:Number.isSafeInteger(g.oppId)&&g.oppId>0?g.oppId:null,home:g.home,p,ref}};
  }
  function scored(d,r){
    if(r.done)return r.done.at<=today(d)?r.done:null;
    if(r.date>today(d))return null;
    const games=(Array.isArray(d.recent)?d.recent:[]).filter(g=>g?.league===true&&sameLeague(d,g)&&match(r,g));
    if(games.length!==1||!final(games[0])||r.oppId!=null&&games[0].oppId!=null&&r.oppId!==games[0].oppId)return null;
    return {at:today(d),score:['W','D','L'].indexOf(games[0].res)};
  }
  function percentages(p){
    const q=p.map(x=>Math.floor(x*100));
    const ix=[0,1,2].sort((i,j)=>(p[j]*100-q[j])-(p[i]*100-q[i]));
    const gap=100-q.reduce((x,y)=>x+y,0);
    for(let i=0;i<gap;i++)q[ix[i]]++;
    return q;
  }
  function strip(r){
    const pc=percentages(r.p);
    return '<div class="slodds">'+pc.map((v,i)=>cell(['승','무','패'][i],v+'%')).join('')+cell('기대 승점',expected(r.p).toFixed(2)+'점')+
      '</div><div class="slbar" aria-hidden="true">'+r.p.map(v=>'<i style="flex:'+v+'"></i>').join('')+'</div>';
  }
  const button=(k,s)=>'<button type="button" data-slab="'+k+'">'+s+'</button>';
  const title=r=>esc(r.date)+' · '+(r.home?'홈':'원정')+' · '+esc(r.opp);
  function history(d,rows,assist,writable){
    const items=rows.map(r=>({r,hit:scored(d,r)})).sort((a,b)=>b.r.date.localeCompare(a.r.date));
    const done=items.filter(x=>x.hit);
    let s='<section class="slsep"><div class="slrow"><strong>예측 검증 · '+done.length+' / '+rows.length+'경기 채점</strong>'+
      (writable?'<label><input type="checkbox" data-slab="assistant" '+(assist?'checked':'')+'>경기 후 비서 한 줄</label>':'')+'</div>';
    if(!rows.length)return s+'<p>전망을 고정하면 경기 후 여기서 실제 승점과 비교해요.</p></section>';
    if(done.length){
      const avg=f=>(done.reduce((t,x)=>t+f(x.r,x.hit.score),0)/done.length).toFixed(3);
      const {r,hit}=done[0];
      if(assist)s+='<p class="slflag" data-slab-line>비서 · 예상 '+expected(r.p).toFixed(1)+'점 → 실제 '+pts(hit.score)+'점</p>';
      s+='<p>승점 평균 절대오차 '+avg((r,i)=>Math.abs(expected(r.p)-pts(i)))+'점 · 브라이어 점수 '+avg((r,i)=>brier(r.p,i))+' · 리그 평균 기준 '+(done.every(x=>x.r.ref)?avg((r,i)=>brier(r.ref,i)):'자료 부족 · 기준값 없음')+'</p><p>세 결과의 확률 오차를 제곱해 더한 값이에요. 낮을수록 실제 결과에 가까워요.</p>';
      if(writable&&done.some(x=>!x.r.done))s+='<p>'+button('score','채점 결과 보관')+' 최근 경기 목록에서 빠진 뒤에도 다시 볼 수 있어요.</p>';
    }
    const size=6,end=Math.ceil(items.length/size)-1;
    page=Math.max(0,Math.min(end,page));
    if(end>0)s+='<div class="slrow slsep">'+(page?button('prev','이전 기록'):'')+'<span aria-live="polite">'+(page+1)+' / '+(end+1)+'쪽</span>'+(page<end?button('next','다음 기록'):'')+'</div>';
    for(const {r,hit} of items.slice(page*size,(page+1)*size)){
      const pc=percentages(r.p);
      const state=hit?'실제 '+pts(hit.score)+'점 · 오차 '+Math.abs(expected(r.p)-pts(hit.score)).toFixed(2)+'점':r.date<today(d)?'결과 미확인 · 일정 변경 여부를 확인해 주세요.':'경기 전 고정';
      s+='<div class="sldetail"><div class="slrow"><b>'+title(r)+'</b><span>'+state+'</span></div><small>'+r.at+' 기준 · 승 '+pc[0]+'% · 무 '+pc[1]+'% · 패 '+pc[2]+'% · 기대 승점 '+expected(r.p).toFixed(2)+'점'+(hit?' · 브라이어 '+brier(r.p,hit.score).toFixed(3):'')+'</small></div>';
    }
    return s+'</section>';
  }
  let page=0,current=null,notice='',focus='',confirmKey='';
  function analysis(d,a,strengths,matchOdds){
    if(d!==Y.state.data||!inRoom()||active(d))return '';
    const head='<section class="slsep" aria-label="경기 분석실"><div class="slhead"><strong>분석실 · 경기 전망</strong><small>우리 팀 기준 · '+version+'</small></div>';
    if(!ownerOk(d)){current=null;return head+'<p>자료 부족 · 현재 구단과 리그가 확인되면 열려요.</p></section>';}
    if(current?.id!==identity(d)||current?.at!==today(d)){page=0;notice='';confirmKey='';}
    let store=null;
    try{store=storage(d);}catch(_){}
    const next=prospect(d,a,strengths,matchOdds);
    const book=store?.book;
    const rows=(book?.rows||[]).filter(r=>r.scope===scope(d)&&r.at<=today(d)&&(!r.done||r.done.at<=today(d)));
    const fixed=next.row&&rows.find(r=>match(r,next.row));
    const r=fixed||next.row;
    const allowed=!!store&&!store.future&&!d.archive&&!Y.state.holdFrom&&!!navigator.locks?.request;
    const writable=allowed&&!store.recover;
    if(writable&&(store.raw||store.more)&&seeded!==store.id&&!read(store.good))seed(d,store);
    current={id:identity(d),at:today(d),d,strengths,matchOdds,r,writable,recovery:store?.recover&&allowed?store:null};
    let s=head;
    if(!r)s+='<p class="slnote">자료 부족 · '+next.reason+'</p>';
    else s+='<p><b>'+title(r)+'</b> · '+r.at+' 기준'+(fixed?' · 고정됨':'')+'</p>'+strip(r)+
      '<div class="slrow"><small>승리 확률 × 3 + 무승부 확률로 계산해요. 표시는 반올림해요.</small>'+
      (!fixed&&writable?button('lock','경기 전 전망 고정'):'')+'</div>';
    if(!store)s+='<p>기록을 읽지 못해요. 저장된 내용은 그대로 두었어요.</p>';
    else if(store.future)s+='<p>되돌린 날짜보다 나중 기록은 숨겼어요. 앞선 날짜의 기록은 변경하지 않아요.</p>';
    else if(store.recover)s+='<p>원본 기록을 읽지 못해 마지막 정상 사본을 보여 드려요. '+(allowed?button('restore','마지막 정상 기록 복구'):'')+'</p>';
    else if(!writable)s+='<p>지금은 전망 기록을 읽기만 할 수 있어요.</p>';
    s+='<p role="status">'+esc(notice)+'</p>'+history(d,rows,!!book?.assistant,writable);
    if(writable&&book.rows.length)s+='<div class="slrow slsep"><small>커리어 기록 '+book.rows.length+' / '+maxRecords+'건 · 최대 480 KB</small>'+
      (confirmKey===key(d)?button('remove','가장 오래된 기록 1건 삭제 확인')+button('cancel','취소'):button('ask','오래된 기록 정리'))+'</div>';
    return s+'</section>';
  }
  function redraw(c){
    const el=document.querySelector('#view-lab .sllab');
    if(!el||!inRoom()||c.d!==Y.state.data||active(c.d))return;
    el.outerHTML=panel(c.d,c.strengths,c.matchOdds);
    if(focus)document.querySelector('#view-lab [data-slab="'+focus+'"]')?.focus({preventScroll:true});
  }
  function grade(d,book){
    let n=0;
    for(const r of book.rows)if(r.scope===scope(d)&&!r.done){const z=scored(d,r);if(z){r.done=z;n++;}}
    return n;
  }
  let seeded='',last='';
  const ready=d=>ownerOk(d)&&!active(d)&&!d.archive&&!Y.state.holdFrom;
  // Migrate records written before this copy existed, without changing either primary key.
  function seed(d,s){
    if(!ready(d))return;
    seeded=s.id;
    navigator.locks.request(s.id,()=>{
      if(!ready(Y.state.data)||key(Y.state.data)!==s.id||read(s.good))return;
      const snapshot=copy(s.id,s.raw,s.more);
      if(fits(s.good+snapshot))commit(s,s.raw,s.more,snapshot);
    }).catch(()=>{notice='정상 사본을 남기지 못했어요. 저장 공간을 확인해 주세요.';});
  }
  function stamp(d){
    if(!ready(d))return '';
    const games=(Array.isArray(d.recent)?d.recent:[]).filter(g=>g?.league===true&&sameLeague(d,g)&&date(g.date)&&g.date<=today(d));
    return games.some(final)?JSON.stringify([identity(d),games.map(g=>[g.date,g.home,g.opp,g.oppId,g.res,!!final(g)])]):'';
  }
  function archive(d){
    if(!navigator.locks?.request||d!==Y.state.data)return;
    const token=stamp(d);
    if(!token){last='';return;}
    if(token===last)return;
    last=token;
    const id=key(d);
    navigator.locks.request(id,()=>{
      const now=Y.state.data;
      if(token!==last||stamp(now)!==token||key(now)!==id)return;
      const store=storage(now);
      if(store.recover||store.future||!grade(now,store.book))return;
      persist(store);
      if(current?.d===now)redraw(current);
    }).catch(()=>{notice='채점 결과를 보관하지 못했어요. 저장 공간과 기록을 확인해 주세요.';});
  }
  function sync(d){
    archive(d);
    if(current&&(!ownerOk(d)||identity(d)!==current.id||active(d)||current.at!==today(d))){
      current=null;notice='';confirmKey='';
      document.querySelector('#view-lab .sllab')?.remove();
      Y.state.dirty.lab=true;
    }
  }
  async function handle(event){
    const el=event.target.closest?.('#view-lab .sllab [data-slab]'),c=current;
    if(!el||!c||!inRoom()||!ownerOk(c.d)||active(c.d)||c.d!==Y.state.data||identity(c.d)!==c.id||today(c.d)!==c.at)return;
    const action=el.dataset.slab;
    if(action==='prev'||action==='next'){
      page+=action==='next'?1:-1;
      focus=action;redraw(c);return;
    }
    if(!c.writable&&action!=='restore')return;
    focus=action;notice='';
    if(action==='ask'||action==='cancel'){confirmKey=action==='ask'?key(c.d):'';focus=action==='ask'?'remove':'ask';redraw(c);return;}
    const toggle=el.checked;
    try{
      await navigator.locks.request(key(c.d),()=>{
        if(c!==current||!ready(c.d)||c.d!==Y.state.data||!inRoom()||today(c.d)!==c.at||identity(c.d)!==c.id)return;
        const store=storage(c.d),{book,id,future}=store;
        if(future)return;
        if(store.recover){
          const {a,b,saved}=store.recover;
          if(action!=='restore'||!c.recovery||read(store.good)!==saved||c.recovery.recover.saved!==saved||
            c.recovery.raw!==store.raw||c.recovery.more!==store.more)return;
          commit(store,a,b);last='';notice='마지막 정상 기록을 복구했어요.';return;
        }
        if(!c.writable)return;
        if(action==='lock'){
          const now=prospect(c.d,inspect(c.d),c.strengths,c.matchOdds).row;
          if(!now||JSON.stringify(now)!==JSON.stringify(c.r))return;
          if(book.rows.some(r=>r.scope===now.scope&&match(r,now))){notice='이미 고정한 경기예요.';return;}
          page=0;book.rows.push(now);notice='경기 전 전망을 고정했어요.';
        }else if(action==='score'){
          const n=grade(c.d,book);
          if(!n)return;
          notice=n+'경기의 채점 결과를 보관했어요.';
        }else if(action==='assistant'){book.assistant=!!toggle;notice=toggle?'이 분석실에서만 경기 후 문구를 보여 드려요.':'경기 후 문구를 껐어요.';}
        else if(action==='remove'&&confirmKey===id){book.rows.shift();confirmKey='';notice='가장 오래된 기록 1건을 정리했어요.';}
        else return;
        persist(store,action==='lock'||action==='remove');
      });
    }catch(_){notice='저장하지 못했어요. 공간과 다른 창의 변경 사항을 확인해 주세요.';}
    if(c===current)redraw(c);
  }
  document.addEventListener('click',handle);
  window.addEventListener('storage',e=>{const c=current;if(c&&(e.key===key(c.d)||e.key===Y.careerKey(c.d,'slxr')))redraw(c);});


  Y.mods.slmatch={analysis,sync};
})(window.YG);
