/* addon-layout · Opened from 경기 중 only. Store a locked override per window.
   All measurements are device px. x/y are shares of remaining travel, not of
   screen size. The host applies zoom; editing a sample never moves a live window. */
(function () {
  'use strict';
  const names = {pp:'선수 기록판', note:'정보창 · 골 띠', cap:'비서 자막', chat:'팬 채팅', goal:'골 연출', fj:'득점자 카드', ck:'빠른 설정', rep:'경기 리포트'};
  const sizes = {pp:[394,365], note:[550,92], cap:[504,108], chat:[330,410], goal:[820,344], fj:[375,198], ck:[187,54], rep:[770,530]};
  const spots = {pp:'bl', note:'tc0', cap:'bc', chat:'br', goal:'mid', fj:'tl', ck:'tr', rep:'mid'};
  const between = (n,a,b) => Number.isFinite(n) && n>=a && n<=b;
  const fit = (n,a=0,b=1) => Math.min(b,Math.max(a,n));
  const norm = n => Math.round(fit(n)*1000000)/1000000;
  const object = a => !!a && typeof a==='object' && !Array.isArray(a);
  const own = (a,k) => Object.prototype.hasOwnProperty.call(a,k);
  const validKey = k => /^[1-9]\d{2,4}x[1-9]\d{2,4}@[1-9]\d{1,3}$/.test(k);
  const validEntry = a => object(a) && Object.keys(a).length===3 && between(a.x,0,1) && between(a.y,0,1) && between(a.zoom,.6,2);
  function decode(s) {
    const map = s===null ? {} : JSON.parse(s);
    if ((s && s.length>131072) || !object(map) || Object.keys(map).length>64 || !Object.keys(map).every(k =>
      validKey(k) && object(map[k]) && Object.keys(map[k]).every(id=>own(names,id) && validEntry(map[k][id])))) throw Error('배치 형식을 확인해 주세요.');
    return map;
  }
  function read(k) { try { return JSON.parse(localStorage.getItem('yagobi.'+k))||{}; } catch (_) { return {}; } }
  function legacy() {
    // __ovPlaces() calls ovCfg(), which can migrate older saves. Even opening
    // then cancelling must be read-only. Live host geometry takes precedence.
    const chat=read('overlay'),cap=read('ovcap'),pp=read('ovpp'),fj=read('ovfj'),note=read('ovnote'),goal=read('ovgoal');
    const free=k=>between(k.fx,0,1)&&between(k.fy,0,1)?'free:'+k.fx+':'+k.fy:'';
    const named=p=>typeof p==='string'&&/^(?:[tb][rlc]|mid)$/.test(p)?p:'';
    const corner=k=>k.pl==='tc'?'tc0':named(k.pl);
    const lockedCap=chat.capStyle==='c'?'pint:0.986:0.08':'pinb:0.96:0.735';
    let mode='';
    try { mode=localStorage.getItem('yagobi.ovlay'); } catch (_) {}
    return {
      places:{
        chat:chat.place==='free'?free(chat):named(chat.place),
        cap:named(cap.at)||free(cap)||lockedCap,
        pp:corner(pp)||free(pp)||(chat.place==='bl'?'br':'bl'),
        goal:free(goal)||corner(goal),
        note:corner(note)||free(note)||(mode==='b'&&chat.place!=='tl'?'tl':'tc0'),
        fj:(fj.v===7&&free(fj))||corner(fj), ck:free(read('ovckp')), rep:free(read('ovrep'))
      },
      boxes:read('ovbox'),zooms:read('ovzoom'),pinned:chat.on!==false && chat.cap!==false && (!chat.capStyle||chat.capStyle==='pin'||chat.capStyle==='line')
    };
  }
  function seed(screen,id,old) {
    const native = (screen.windows||{})[id]||{}, kind=id==='note'?'gs':id;
    const box = (old.boxes||{})[kind]||{}, z = (old.zooms||{})[kind], s=screen.scale;
    const zoom=between(native.baseZoom,.6,2)?native.baseZoom:between(z,.6,2)?z:1;
    const w=between(native.w,1,50000)?native.w:s*(between(box.w,120,3000)?box.w:sizes[id][0]);
    const h=between(native.h,1,50000)?native.h:s*(between(box.h,50,2000)?box.h:sizes[id][1]);
    const W=w*zoom,H=h*zoom, dx=Math.max(0,screen.w-W),dy=Math.max(0,screen.h-H);
    const spot=String((old.places||{})[id]||spots[id]), free=spot.match(/^(free|pinb|pint):([\d.]+):([\d.]+)$/);
    let x=spot.endsWith('r')?dx-16*s:spot.endsWith('l')||spot.startsWith('blu')?16*s:dx/2;
    let y=spot==='mid'?screen.h*.42-H/2:spot==='tc0'?0:spot.startsWith('b')?dy-150*s:84*s;
    if (free && between(+free[2],0,1) && between(+free[3],0,1)) {
      x=+free[2]*screen.w-(free[1]==='free'?0:W);
      y=+free[3]*screen.h-(free[1]==='pinb'?H:0);
    } else if (id!=='goal') y=Math.min(y,screen.h*.75-H);
    const base={x:between(native.baseX,0,1)?native.baseX:norm(x/(dx||1)),y:between(native.baseY,0,1)?native.baseY:norm(y/(dy||1)),zoom};
    const live={x:native.x,y:native.y,zoom:native.zoom};
    return {id,w,h,base,visible:native.visible===true,initial:validEntry(live)?live:base};
  }
  function rect(s,id) {
    const a=s.draft[id], b=s.win[id], w=Math.min(s.screen.w,b.w*a.zoom), h=Math.min(s.screen.h,b.h*a.zoom);
    return {x:a.x*(s.screen.w-w),y:a.y*(s.screen.h-h),w,h};
  }
  function snap(v,end,enabled) {
    if (!enabled) return fit(v,0,end);
    for (const anchor of [0,end,end/2]) if (Math.abs(v-anchor)<=10) return anchor;
    return fit(Math.round(v/16)*16,0,end);
  }
  function update(s,id,x,y,zoom,grid) {
    if (!s.edit[id] || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(zoom)) return;
    const z=zoom===s.draft[id].zoom?zoom:fit(Math.round(zoom*20)/20,.6,2), p=s.win[id];
    const room=(value,end)=>end<=0?0:norm(snap(value,end,grid)/end);
    s.draft[id]={x:room(x,s.screen.w-p.w*z),y:room(y,s.screen.h-p.h*z),zoom:z};
    s.pin[id]=true;
  }
  function session(screen,saved,old) {
    const win={},draft={},edit={},pin={};
    const ids=Object.keys(names).filter(id=>id!=='rep'||(screen.windows||{}).rep);
    ids.forEach(id=>{
      const w=win[id]=seed(screen,id,old);
      draft[id]=saved[id]||w.initial;
      pin[id]=!!saved[id]; edit[id]=false;
    });
    return {screen,ids,win,draft,edit,pin};
  }
  function reset(s,ids) {
    ids.forEach(id=>{s.draft[id]=s.win[id].base; s.pin[id]=s.edit[id]=false;});
  }
  function persist(store,key,raw,s) {
    if (!/^yagobi\.addon\.layout\..+/.test(key) || !validKey(s.screen.key)) throw Error('저장할 구단이나 화면을 확인할 수 없습니다.');
    if (store.getItem(key)!==raw) throw Error('다른 창에서 설정이 바뀌었습니다. 다시 열어 주세요.');
    const map=decode(raw), row={};
    if (!s.ids.includes('rep') && (map[s.screen.key]||{}).rep) row.rep=map[s.screen.key].rep;
    s.ids.forEach(id=>{if (s.pin[id]) row[id]=s.draft[id];});
    if (Object.keys(row).length) map[s.screen.key]=row; else delete map[s.screen.key];
    const next=JSON.stringify(map);
    decode(next);
    if (Object.keys(map).length) store.setItem(key,next); else store.removeItem(key);
    return map;
  }
  function overlap(a,b) { return a.x<b.x+b.w-.1 && b.x<a.x+a.w-.1 && a.y<b.y+b.h-.1 && b.y<a.y+a.h-.1; }
  function collisions(s,id,box,guard) {
    const others=s.ids.filter(k=>k!==id && (s.win[k].visible || s.pin[k]) && !(k==='rep'&&id==='goal'||k==='goal'&&id==='rep'));
    const hits=others.filter(k=>overlap(box,rect(s,k))).map(k=>names[k]);
    if (guard && box.y+box.h>s.screen.h*.75+.1) hits.push('FM 아래 25%');
    return hits;
  }
  function near(s,id,guard) {
    const r=rect(s,id), a=[], dx=s.screen.w-r.w,dy=s.screen.h*(guard ? .75 : 1)-r.h;
    if (dx<0 || dy<0) return a;
    for(let i=0;i<=8;i++) for(let j=0;j<=8;j++) {
      const x=dx*i/8, y=dy*j/8;
      if (!collisions(s,id,{x,y,w:r.w,h:r.h},guard).length) a.push({x,y,d:(x-r.x)**2+(y-r.y)**2});
    }
    return a.sort((l,r)=>l.d-r.d).filter((p,i,all)=>!i || Math.hypot(p.x-all[0].x,p.y-all[0].y)>8).slice(0,2);
  }

  if (typeof window==='undefined') {
    if (typeof module!=='undefined') module.exports={session,legacy,decode,rect,snap,update,persist,reset,collisions,near};
    return;
  }
  const Y=window.YG;
  if (!Y || !Y.mods || Y.mods.addonlayout) return;
  let active=null;
  function pitch() {
    const home=[[152,285],[311,243],[344,381],[382,140],[447,326],[506,417],[498,206],[607,276],[668,141],[745,352],[684,478]];
    const away=[[1050,298],[920,160],[886,293],[840,402],[1003,461],[721,246],[767,481],[648,338],[604,132],[388,305],[540,493]];
    const dots=(list,col)=>list.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="10" fill="'+col+'" stroke="#fff9"/>').join('');
    return '<svg viewBox="0 0 1200 675" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#b5e2cc66" stroke-width="2"><path d="M79 47H1121V628H79ZM600 47V628M79 155H243V520H79M79 251H135V424H79M1121 155H957V520H1121M1121 251H1065V424H1121M243 270Q299 337 243 405M957 270Q901 337 957 405"/><circle cx="600" cy="337.5" r="91"/></g><circle cx="600" cy="337" r="4" fill="#b5e2cc88"/>'+dots(home,'#ed4356')+dots(away,'#dae7eb')+'<circle cx="607" cy="276" r="20" stroke="#ffc254" stroke-width="3" fill="none"/><circle cx="628" cy="265" r="5" fill="white"/></svg>';
  }
  function open(api) {
    if (active) active.close();
    const doc=document;
    if (!doc.getElementById('addon-layout-style')) {
      const l=doc.createElement('link');l.id='addon-layout-style';l.rel='stylesheet';
      l.href='/v6-addonlayout.css?b='+encodeURIComponent(window.BUILD_TAG||'1');
      doc.head.appendChild(l);
    }
    const isHost=api.screen && validKey(api.screen.key) && between(api.screen.w,1,100000) && between(api.screen.h,1,100000) && between(api.screen.scale,.5,10);
    const screen=isHost?api.screen:{w:window.innerWidth,h:window.innerHeight,scale:1,windows:{}};
    let raw=null,map={},warn='';
    if (!isHost) warn='지원되는 앱에서 열면 배치를 저장할 수 있습니다. 지금은 견본만 표시합니다.';
    else if (!api.key) warn='구단을 확인한 뒤 다시 열어 주세요.';
    else try { raw=localStorage.getItem(api.key); map=decode(raw); } catch (_) { warn='저장된 정보를 읽지 못했습니다. 기존 배치는 유지됩니다.'; }
    const old=legacy(), s=session(screen,map[screen.key]||{},old);
    let id='pp', grid=true, ghosts=true, guard=false, drag=null, previous=null, suggestions=[], stale=false;
    s.edit[id]=!s.pin[id];
    const root=doc.createElement('dialog');
    root.id='yg-addon-layout';
    root.setAttribute('aria-labelledby','al-title');
    const button=(k,label)=>'<button type="button" data-act="'+k+'">'+label+'</button>';
    const boxes=s.ids.map(k=>'<button type="button" data-box="'+k+'" aria-label="'+names[k]+'"><strong>'+names[k]+'</strong><small></small><i data-grip title="끌어서 배율 조정"></i></button>').join('');
    const choices=s.ids.map(k=>'<button type="button" data-pick="'+k+'"><i></i>'+names[k]+'</button>').join('');
    root.innerHTML=`
      <div class="al-head"><div><small>설정　/　경기 중 별도 창</small><h2 id="al-title">오버레이 배치</h2></div>
        <div class="al-size"><b></b><small></small></div>${button('cancel','닫기')}</div>
      <div class="al-main"><div class="al-work">
        <div class="al-tools"><b>경기 화면 견본</b>${button('grid','격자 맞춤')}${button('guard','FM 아래 보호')}${button('ghost','숨긴 창 목록 보기')}</div>
        <div class="al-stage"><div class="al-field">${pitch()}<div class="al-guide"></div><div class="al-zone">FM 해설 · 선수 줄</div>${boxes}</div></div>
        <div class="al-list">${choices}</div>
        <p class="al-tip">점선은 숨은 창의 예상 크기입니다. 창을 배치해도 표시 설정은 바뀌지 않습니다.</p>
      </div><div class="al-side">
        <div class="al-row"><h3></h3>${button('lock','잠금')}</div>
        <div class="al-row"><small class="al-pos"></small><strong class="al-percent"></strong></div>
        <hr><div class="al-label">위치 맞추기</div>
        <div class="al-row"><div class="al-anchors">${['왼쪽 위','위 가운데','오른쪽 위','왼쪽 가운데','화면 가운데','오른쪽 가운데','왼쪽 아래','아래 가운데','오른쪽 아래'].map((label,i)=>'<button type="button" data-dock="'+i+'" aria-label="'+label+'" title="'+label+'">●</button>').join('')}</div>
        <small class="al-help">창을 끌거나 방향키로 이동합니다.<br>Shift를 누르면 8px씩 움직입니다.</small></div>
        <hr><div class="al-label">창 배율</div>
        <div class="al-presets">${[85,100,120].map(z=>'<button type="button" data-zoom="'+z+'">'+z+'%</button>').join('')}</div>
        <input type="range" min="60" max="200" step="5" aria-label="창 배율">
        <div class="al-feedback" role="status"></div><div class="al-options"></div>
        <div class="al-pair">${button('clear','이 창 초기화')}${button('pin','모두 잠그기')}</div>
      </div></div>
      <div class="al-foot">${button('reset','이 해상도 초기화')}<small role="status"></small>
      ${button('undo','되돌리기')}${button('save','잠그고 저장')}</div>`;
    const one=q=>root.querySelector(q), each=(q,f)=>root.querySelectorAll(q).forEach(f);
    const act=v=>one('[data-act="'+v+'"]');
    const field=one('.al-field'), range=one('input');
    const pressed=(el,b)=>el.setAttribute('aria-pressed',String(!!b));
    const ratio=screen.w/screen.h;
    field.style.aspectRatio=String(ratio);
    field.style.setProperty('--al-ratio',String(ratio));
    field.style.setProperty('--al-grid-x',64/screen.w*100+'%');
    field.style.setProperty('--al-grid-y',64/screen.h*100+'%');
    one('.al-size b').textContent=api.club||'현재 구단';
    one('.al-size small').textContent=isHost?screen.key.replace('x',' × ').replace('@','   ·   ')+'%':'앱 연결 대기';
    const msg=t=>{one('.al-foot small').textContent=warn||t;};
    function memo() {
      previous={pin:{...s.pin},edit:{...s.edit},draft:{...s.draft}};
      msg('저장하면 수정한 창이 이 해상도에만 고정됩니다.');
    }
    function paint(fast) {
      const r=rect(s,id), z=s.draft[id].zoom, can=s.edit[id];
      each('[data-box]',el=>{
        const k=el.dataset.box, v=s.win[k], b=rect(s,k);
        el.hidden=!ghosts&&!v.visible&&k!==id;
        el.style.left=b.x/screen.w*100+'%';el.style.top=b.y/screen.h*100+'%';
        el.style.width=b.w/screen.w*100+'%';el.style.height=b.h/screen.h*100+'%';
        el.className=(v.visible?'':'al-ghost ')+(s.edit[k]?'al-free ':'')+(id===k?'al-chosen':'');
        el.querySelector('small').textContent=(s.edit[k]?'이동 가능':s.pin[k]?'고정':'기존 위치')+' · '+Math.round(s.draft[k].zoom*100)+'%';
        pressed(el,id===k);
      });
      one('.al-pos').textContent='X '+Math.round(r.x)+'　Y '+Math.round(r.y)+'　·　'+Math.round(r.w)+' × '+Math.round(r.h);
      one('.al-percent').textContent=Math.round(z*100)+'%';
      range.value=Math.round(z*100);
      each('[data-zoom]',el=>pressed(el,+el.dataset.zoom===Math.round(z*100)));
      if (fast) return;
      each('[data-pick]',el=>{
        const k=el.dataset.pick;
        pressed(el,k===id);el.classList.toggle('al-live',s.win[k].visible);
        el.title=(s.win[k].visible?'화면에 표시 중':'견본')+(s.pin[k]?' · 이 해상도에 고정':' · 기존 배치');
      });
      pressed(act('grid'),grid);pressed(act('guard'),guard);pressed(act('ghost'),ghosts);
      one('.al-guide').hidden=!grid;one('.al-zone').hidden=!guard;
      one('h3').textContent=names[id];
      act('lock').textContent=can?'위치 잠그기':'편집 잠금 해제';
      pressed(act('lock'),!can);
      each('[data-zoom],[data-dock],input',el=>{el.disabled=!can;});
      act('undo').disabled=!previous;
      act('clear').disabled=!s.pin[id];
      act('save').disabled=!!warn || stale;
      const hits=collisions(s,id,r,guard), note=one('.al-feedback');
      const over=s.win[id].w*z>screen.w+1 || s.win[id].h*z>screen.h+1;
      note.classList.toggle('al-caution',!!hits.length||over);
      note.textContent=over?'화면보다 큽니다. 배율을 낮춰 주세요.':hits.length?'겹침 주의 · '+hits.join(', '):id==='cap'&&old.pinned?'채팅에 붙인 자막은 팬 채팅과 함께 움직입니다.':'선택한 창이 표시 영역 안에 있습니다.';
      suggestions=hits.length&&can?near(s,id,guard):[];
      one('.al-options').innerHTML=suggestions.map((p,i)=>'<button type="button" data-alt="'+i+'">빈자리 '+(i+1)+'</button>').join('');
    }
    function choose(k) {
      id=k;
      if (!s.pin[id]) s.edit[id]=true;
      paint();
    }
    function close() {
      if (!active || active.root!==root) return;
      active=null;drag=null;
      root.close();root.remove();
      if (isHost && api.edit) api.edit(false);
    }
    function invalidate() {
      stale=true; warn='세이브나 화면이 바뀌었습니다. 편집기를 다시 열어 주세요.';msg('');paint();
    }
    function save() {
      if (warn||stale) return;
      if (api.current&&!api.current()) return invalidate();
      const bad=s.ids.find(k=>s.pin[k]&&(s.win[k].w*s.draft[k].zoom>screen.w+1||s.win[k].h*s.draft[k].zoom>screen.h+1));
      if (bad) {choose(bad);msg(names[bad]+'의 배율을 낮추거나 이 창을 초기화하세요.');return;}
      let result;
      try { result=persist(localStorage,api.key,raw,s); }
      catch (err) { msg(err.name==='Error'?err.message:'저장 공간을 확인한 뒤 다시 시도해 주세요.');return; }
      close();
      if (api.apply) api.apply(result);
    }
    const boxFor=k=>one('[data-box="'+k+'"]');
    function scale(z) {
      if (!s.edit[id]) return;
      const a=s.draft[id];s.draft[id]={x:a.x,y:a.y,zoom:z};s.pin[id]=true;
    }
    root.addEventListener('click',e=>{
      const el=e.target.closest('button');if(!el || el.disabled) return;
      const d=el.dataset, a=d.act;
      if (a==='cancel') return close();
      if (a==='save') return save();
      if (d.pick || d.box) {
        choose(d.pick||d.box);
        if (d.pick) boxFor(id).focus({preventScroll:true});
        return;
      }
      if (a==='ghost') ghosts=!ghosts;
      else if (a==='grid') grid=!grid;
      else if (a==='guard') guard=!guard;
      else if (a==='undo' && previous) {
        Object.assign(s,previous);previous=null;
        msg('직전 변경을 되돌렸습니다.');
      } else {
        memo();
        if (a==='reset') {
          reset(s,s.ids);msg('저장하면 이 해상도의 고정만 해제하고 기존 배치를 사용합니다.');
        } else if (a==='clear') {
          reset(s,[id]);msg('저장하면 이 창은 기존 배치를 사용합니다.');
        } else if (a==='pin') {
          s.ids.forEach(k=>{s.pin[k]=true;s.edit[k]=false;});
          msg('숨은 창도 견본 위치에 고정합니다. 취소하려면 되돌리세요.');
        } else if (a==='lock') {
          s.edit[id]=!s.edit[id]; if (!s.edit[id]) s.pin[id]=true;
        } else if (d.zoom) scale(+d.zoom/100);
        else if (d.dock!=null && s.edit[id]) {
          const n=+d.dock;
          s.draft[id]={x:(n%3)/2,y:Math.floor(n/3)/2,zoom:s.draft[id].zoom};s.pin[id]=true;
        } else if (d.alt!=null) {
          const p=suggestions[+d.alt];
          if (p) update(s,id,p.x,p.y,s.draft[id].zoom,false);
        }
      }
      paint();
    });
    let sliding=false;
    range.oninput=()=>{if (!sliding) memo();sliding=true;scale(+range.value/100);paint();};
    range.onchange=()=>{sliding=false;};
    field.onpointerdown=e=>{
      const el=e.target.closest('[data-box]');
      if (!el || drag || !e.isPrimary || e.button!==0) return;
      choose(el.dataset.box);
      if (!s.edit[id]) return;
      el.focus({preventScroll:true});
      const r=rect(s,id), area=field.getBoundingClientRect();
      drag={id,pid:e.pointerId,x:e.clientX,y:e.clientY,r,grip:e.target.hasAttribute('data-grip'),z:s.draft[id].zoom,
        dx:screen.w/area.width,dy:screen.h/area.height,moved:false,prior:previous};
      el.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    field.onpointermove=e=>{
      const g=drag;
      if (!g || g.pid!==e.pointerId || g.id!==id) return;
      const dx=(e.clientX-g.x)*g.dx,dy=(e.clientY-g.y)*g.dy;
      if (!g.moved && Math.abs(dx)+Math.abs(dy)<2) return;
      if (!g.moved) {memo();g.moved=true;}
      if (g.grip) {
        const dz=(dx*g.r.w+dy*g.r.h)/(g.r.w*g.r.w+g.r.h*g.r.h);
        update(s,id,g.r.x,g.r.y,g.z*(1+dz),false);
      } else update(s,id,g.r.x+dx,g.r.y+dy,g.z,grid);
      paint(true);
    };
    field.onpointerup=field.onpointercancel=field.onlostpointercapture=e=>{
      if (!drag || drag.pid!==e.pointerId) return;
      if (drag.moved && e.type==='pointercancel') {Object.assign(s,previous);previous=drag.prior;}
      drag=null;paint();
    };
    root.addEventListener('keydown',e=>{
      e.stopPropagation();
      if (e.key==='Escape') {e.preventDefault();close();return;}
      if (!e.target.hasAttribute('data-box') || !/^Arrow(Left|Right|Up|Down)$/.test(e.key) || drag) return;
      e.preventDefault();id=e.target.dataset.box;
      if (!s.edit[id]) {paint();msg('편집 잠금을 해제한 뒤 창을 옮기세요.');return;}
      memo();const r=rect(s,id),step=e.shiftKey?8:1;
      const dx=e.key==='ArrowLeft'?-step:e.key==='ArrowRight'?step:0;
      const dy=e.key==='ArrowUp'?-step:e.key==='ArrowDown'?step:0;
      update(s,id,r.x+dx,r.y+dy,s.draft[id].zoom,false);paint();
    });
    root.addEventListener('cancel',e=>{e.preventDefault();close();});
    root.addEventListener('close',close);
    active={root,close,invalidate};
    doc.body.appendChild(root);
    msg('수정한 창만 이 구단과 해상도에 고정합니다. FM 안 그래픽은 별도로 조정하세요.');
    paint();root.showModal();boxFor(id).focus({preventScroll:true});
    if (isHost && api.edit) api.edit(true);
  }
  Y.mods.addonlayout={open,invalidate(){if(active) active.invalidate();}};
}());
