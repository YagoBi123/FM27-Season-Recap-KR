/* Overlay onboarding. Only the settings page can open it. Snapshot saved choices
   directly, without triggering ovCfg migrations, FM probes or host messages. */
(function () {
  'use strict';
  const Y=window.YG;
  if(!Y?.mods||Y.mods.firstmatch)return;
  const slots={tl:'왼쪽 위',tc:'위 가운데',tr:'오른쪽 위',ml:'왼쪽 가운데',mc:'가운데',mr:'오른쪽 가운데',
    bl:'왼쪽 아래',bc:'아래 가운데',br:'오른쪽 아래'};
  const names={pp:'선수 기록 판',on:'팬 채팅',gslive:'위쪽 정보창',cap:'비서 자막',goal:'골 연출',gstrip:'골 순간 띠'};
  function snapshot(get,lm,pins={}) {
    function obj(k){try{return JSON.parse(get(k))||{}}catch(_){return {}}}
    const c=obj('overlay'), fan=obj('fanchat'), m=get('ovmode'), layout=get('ovlay');
    const basic=m==='basic', mini=m==='minimal', mode=mini?'최소':basic?'기본':'방송';
    const connected=lm?.infm===true, fmOnly=connected&&get('infm.only')==='1';
    const pieces=get('infm')==='1'?get('infm.pcs')||'':'';
    const owned=k=>connected&&pieces.includes(','+k+',');
    const chat=c.on==null?fan.ov!==false:c.on===true, cap=c.cap==null?c.on===true:c.cap===true;
    const fanOff=fan.on===false||fan.ov===false, pinned=chat&&!fanOff&&!['a','c','pp'].includes(c.capStyle);
    const pp=c.pp!==false, strip=c.gstrip!==false, fx=c.goal!==false;
    let custom=false;
    function spot(id,p,name,fallback) {
      const saved=pins[id];
      if(saved && [saved.x,saved.y].every(n=>Number.isFinite(n)&&n>=0&&n<=1)){
        custom=true;
        return (saved.y<.25?'t':saved.y<.75?'m':'b')+(saved.x<.25?'l':saved.x<.75?'c':'r');
      }
      if(name==='tc0')return 'tc';
      if(name==='mid')return 'mc';
      if(typeof name==='string'&&Object.hasOwn(slots,name))return name;
      if(p.fx!=null&&p.fy!=null&&p.fx>=0&&p.fx<=1&&p.fy>=0&&p.fy<=1){
        custom=true;
        return (p.fy<.28?'t':p.fy<.62?'m':'b')+(p.fx<.26?'l':p.fx<.58?'c':'r');
      }
      return fallback;
    }
    const pc=obj('ovcap'), pb=obj('ovpp'), pn=obj('ovnote'), pg=obj('ovgoal');
    const ch=spot('chat',c,c.place,'br'), cp=spot('cap',pc,pc.at,c.capStyle==='c'?'tr':'br');
    const onPanel=c.capStyle==='pp'&&pp&&!owned('pp');
    const taken=s=>chat&&!fanOff&&ch===s||cap&&!onPanel&&!pinned&&cp===s;
    const board=spot('pp',pb,pb.pl,taken('bl')?'br':'bl');
    const merged=pp&&!owned('pp')&&['card','line'].includes(get('ovmerge'));
    const topLeft=taken('tl')||get('fmjh')==='on'?'tc':'tl';
    const stack=chat&&ch==='bl'?'tl':pp&&board==='bl'&&!(get('ovblu')==='1'&&obj('pph').h>40)?topLeft:'bl';
    const top=layout==='b'?topLeft:layout==='c'?stack:'tc';
    const info=spot('note',pn,pn.pl,top), goal=spot('goal',pg,pg.pl,'mc');
    const play=[],score=[],rest=[];
    let count=0;
    function add(key,on,slot,where,reason) {
      const isGoal=key==='goal'||key==='gstrip';
      const inGame=['pp','goal','cap'].includes(key)&&pieces.includes(','+key+',');
      const masked=mini?key!=='goal':basic&&!['goal','on','pp'].includes(key);
      const why=inGame&&connected?'FM 안에서 표시':!on?(inGame?'FM 연결 대기':'꺼짐'):fmOnly?'FM 안에서만 표시':
        masked?(key==='cap'&&mini?'긴급 알림만':mode+' 모드로 숨김'):reason;
      if(on&&(key!=='gslive'||strip))count++;
      const row={key,name:names[key],slot,where:why||where||slots[slot],isGoal};
      (why?rest:isGoal?score:play).push(row);
    }
    add('pp',pp,board);
    add('on',chat,ch,null,fanOff?'팬 채팅 꺼짐':'');
    add('gslive',c.gslive!==false,merged?board:info,merged?'선수 기록 판에 합침':'',
      !strip?'골 순간 띠 꺼짐':c.gsq===true?'큰 순간만 표시':'');
    add('cap',cap,pinned?ch:onPanel?board:cp,pinned?'채팅 안':onPanel?'선수 기록 판 위':'');
    add('goal',fx,goal);
    add('gstrip',strip,info,null,get('fjmode')==='all'&&fx?'방송 패널로 대체':'');
    return {play,score,rest,count,mode,connected,custom,when:c.when,urgent:mini&&c.cap!==false&&!fmOnly&&!owned('cap')};
  }
  function scene(model,key) {
    const {play,score}=model;
    const shared=play.some(x=>x.key==='gslive'&&score.some(y=>y.key==='gstrip'&&y.slot===x.slot));
    const rows=play.filter(x=>key!=='goal'||x.key!=='gslive'||!shared).concat(key==='play'?[]:score);
    let hint=key==='play'?'경기 중에 보이는 창이에요.':key==='goal'?'우리 팀이 골을 넣을 때예요.':'두 장면을 겹쳐 봐요.';
    if(!rows.length)hint='이 장면에 표시할 별도 창이 없어요.';
    else if(key!=='play'&&shared)hint+=' 골 순간 띠는 위쪽 정보창과 같은 자리를 써요.';
    else if(key!=='play'&&!score.length)hint+=' 따로 켜 둔 득점 연출은 없어요.';
    if(model.when==='3d'&&play.length)hint+=' 하이라이트 때만 보도록 설정했어요.';
    if(model.urgent)hint+=' 최소 모드에서도 긴급 자막은 떠요.';
    if(model.custom)hint+=' 직접 옮긴 위치는 가까운 자리로 표시해요.';
    return {rows,hint};
  }
  function summary(title,rows,kind) {
    return '<div class="fp-group '+kind+'">'+(title?'<strong>'+title+'　'+rows.length+'개</strong>':'')+
      rows.map(x=>'<div class="fp-pair"><span>'+x.name+'</span><b>'+x.where+'</b></div>').join('')+'</div>';
  }
  function open(ov,state) {
    const get=k=>{try{return localStorage.getItem('yagobi.'+k)}catch(_){return null}};
    // Read the saved positions only for this career, resolution and DPI.
    // Never probe the host or apply a preset just to draw the preview.
    let pins;
    try{
      const ratio=window.devicePixelRatio||1, size=n=>Math.round(n*ratio);
      const key=size(screen.width)+'x'+size(screen.height)+'@'+size(100);
      const layouts=JSON.parse(localStorage.getItem(Y.careerKey(state.data,'addon.layout')));
      pins=layouts?.[key]||undefined;
    }catch(_){}
    const model=snapshot(get,state.data?.liveMatch,pins);
    const d=document.createElement('dialog');
    if(!d.showModal)return false;
    d.id='firstMatchPreview';d.setAttribute('aria-labelledby','firstMatchTitle');
    if(get('art')!=='off')Y.esCss('mga-pitch2','v6-art-pitch2.css');
    else d.style.setProperty('--mga-pitch2','none');
    d.innerHTML=`<style>${style}</style>
      <div class="fp-flex fp-top">
        <div><strong>설정　/　경기 중　/　오버레이</strong><h2 id="firstMatchTitle">첫 경기에는 뭐가 뜰까요?</h2></div>
        <div class="fp-flex"><strong class="fp-tag">${model.mode} 모드</strong>별도 창 ${model.count}개 선택
        <button type="button" data-done aria-label="닫기">×</button></div>
      </div>
      <div class="fp-grid">
        <div class="fp-panel">
          <div class="fp-flex"><b>경기 화면 미리 보기</b>
            <div class="fp-flex" role="group" aria-label="경기 장면">
              <button type="button" data-scene="all" autofocus>한눈에</button>
              <button type="button" data-scene="play">경기 중</button>
              <button type="button" data-scene="goal">우리 팀 득점</button>
            </div>
          </div>
          <div class="fp-pitch" aria-hidden="true"></div>
          <div class="fp-tip" role="status"></div>
        </div>
        <div class="fp-panel fp-list">
          ${summary('경기 중',model.play,'fp-play')}${summary('득점 때',model.score,'fp-goal')}
          ${model.rest.length?summary('',model.rest,'fp-rest'):''}
        </div>
      </div>
      <div class="fp-flex fp-foot">
        <span>별도 창 기준이에요. ${model.connected?'FM 안에 표시할 항목은 상세 설정에서 확인해요.':'FM 안에 표시할 항목은 연결 후 확인해요.'}</span>
        <button type="button" data-done>이대로 볼게요</button>
      </div>`;
    function paint(key) {
      const {rows,hint}=scene(model,key);
      d.querySelectorAll('[data-scene]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.scene===key)));
      d.querySelector('.fp-pitch').innerHTML=Object.keys(slots).map(slot=>'<div>'+
        rows.filter(r=>r.slot===slot).map(r=>'<b class="'+(r.isGoal?'fp-goal':'fp-play')+'">'+r.name+'</b>').join('')+'</div>').join('');
      d.querySelector('.fp-tip').textContent=hint;
    }
    paint('all');
    d.onclick=e=>{
      const b=e.target.closest('button');
      if(b?.hasAttribute('data-done'))d.close();
      else if(b?.dataset.scene)paint(b.dataset.scene);
    };
    const close=()=>d.close();
    ov.addEventListener('sv2-close',close);
    d.onclose=()=>{ov.removeEventListener('sv2-close',close);d.remove()};
    d.onkeydown=e=>e.stopPropagation();
    document.body.appendChild(d);
    d.showModal();
    return true;
  }
  const style=`
    #firstMatchPreview{
      --gold:#efc477;--jade:#9dd5bc;--edge:#896e43;--line:#504e45;--card:#20211f;--base:#191a19;
      color:#fcf7e9;background:var(--base);width:min(68em,96vw);max-width:none;max-height:94vh;padding:1.15em;
      border:1px solid var(--edge);border-top:2px solid var(--gold);border-radius:4px;box-shadow:0 16px 50px #0009;
      margin:auto;box-sizing:border-box;font:500 clamp(13px,.88vw,21px)/1.48 Pretendard,"Malgun Gothic",sans-serif;
      text-align:left;word-break:keep-all;overflow:auto;overscroll-behavior:contain
    }
    html:is([data-uiskin=split-time],[data-y7skin=split-time]) #firstMatchPreview{
      --gold:#ffc18c;--jade:#9aecd6;--edge:#91664c;--line:#634655;--card:#30202b;--base:#201820
    }
    #firstMatchPreview::backdrop{background:#070807b8}
    #firstMatchPreview *{box-sizing:border-box}
    #firstMatchPreview .fp-flex,#firstMatchPreview .fp-pair{display:flex;align-items:center;justify-content:space-between;gap:.65em;flex-wrap:wrap}
    #firstMatchPreview .fp-flex .fp-flex{gap:.4em}
    #firstMatchPreview .fp-top{padding-bottom:.84em;border-bottom:1px solid var(--edge);color:var(--gold)}
    #firstMatchPreview .fp-top>.fp-flex{gap:.75em;color:#ece7d9}
    #firstMatchPreview h2{margin:.18em 0 0;font:800 1.62em/1.32 "Noto Serif KR",Batang,serif;color:#fffaf2;letter-spacing:-.055em}
    #firstMatchPreview button,#firstMatchPreview .fp-tag{
      border:1px solid #676558;padding:.48em .83em;color:#fcf7e9;background:#2b2c29;
      font:inherit;font-weight:700;white-space:nowrap;cursor:pointer;box-shadow:none;border-radius:2px;min-width:0
    }
    #firstMatchPreview .fp-top button{padding:.12em .45em;font-size:1.22em}
    #firstMatchPreview button[aria-pressed=true],#firstMatchPreview .fp-tag{
      background:#423420;color:var(--gold);border-color:var(--edge);box-shadow:inset 0 -2px var(--gold)
    }
    #firstMatchPreview .fp-tag{cursor:default;box-shadow:none;padding:.25em .48em}
    #firstMatchPreview button:hover{border-color:var(--gold)}
    #firstMatchPreview button:focus-visible{outline:2px solid #fff;outline-offset:2px}
    #firstMatchPreview .fp-grid{display:grid;grid-template-columns:1.9fr 1fr;gap:.88em;margin:.88em 0}
    #firstMatchPreview .fp-panel{display:flex;flex-direction:column;gap:.85em;min-width:0;padding:1em;background:var(--card);border:1px solid var(--line);border-radius:3px}
    #firstMatchPreview .fp-panel>.fp-flex>b,#firstMatchPreview .fp-group strong{font-size:1.13em;font-weight:800}
    #firstMatchPreview .fp-pitch{
      display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:1fr auto 1fr;gap:.46em;
      aspect-ratio:2;min-height:18em;padding:4.8%;border:1px solid var(--edge);
      background:linear-gradient(#11171228,#11171246),var(--mga-pitch2,repeating-linear-gradient(90deg,#1e3c2b 0 8%,#234832 8% 16%)) center/cover #183421
    }
    #firstMatchPreview .fp-pitch>div{display:flex;flex-direction:column;align-items:center;gap:.36em;justify-content:center}
    #firstMatchPreview .fp-pitch>div:nth-child(-n+3){justify-content:start}
    #firstMatchPreview .fp-pitch>div:nth-last-child(-n+3){justify-content:end}
    #firstMatchPreview .fp-pitch>div:nth-child(3n+1){align-items:start}
    #firstMatchPreview .fp-pitch>div:nth-child(3n){align-items:end}
    #firstMatchPreview .fp-pitch b{
      padding:.55em .84em;box-shadow:0 3px 10px #0007;border-radius:2px;font-weight:750;
      color:#b9f1d6;background:#142c25;border:1px solid var(--jade);text-align:center
    }
    #firstMatchPreview .fp-pitch b.fp-goal{color:#ffe0a7;background:#382a16;border-color:var(--gold)}
    #firstMatchPreview .fp-tip{border-left:3px solid var(--edge);padding:.15em .8em;color:#ece7d9}
    #firstMatchPreview .fp-list{position:relative;isolation:isolate;border-color:var(--edge);background:linear-gradient(165deg,var(--card),#372d1e)}
    #firstMatchPreview .fp-list:before,#firstMatchPreview .fp-list:after{
      content:"";position:absolute;z-index:-1;inset:26% 0 0;background:#efc47716;
      clip-path:polygon(0 20%,15% 55%,22% 41%,34% 61%,42% 57%,54% 72%,68% 52%,72% 57%,88% 18%,92% 22%,100% 0,100% 100%,0 100%)
    }
    #firstMatchPreview .fp-list:after{inset:39% 0 0;transform:scaleX(-1)}
    #firstMatchPreview .fp-group{border-left:3px solid var(--jade);padding-left:1em}
    #firstMatchPreview .fp-group strong{color:var(--jade)}
    #firstMatchPreview .fp-group.fp-goal{border-color:var(--gold)}
    #firstMatchPreview .fp-goal strong{color:var(--gold)}
    #firstMatchPreview .fp-pair{padding:.55em 0;color:#fcf7e9;gap:.3em}
    #firstMatchPreview .fp-pair+.fp-pair{border-top:1px solid #ffffff24}
    #firstMatchPreview .fp-rest{margin-top:auto;padding:0;border:0;border-top:1px solid #ffffff36}
    #firstMatchPreview .fp-rest .fp-pair:last-child{padding-bottom:0}
    #firstMatchPreview .fp-rest b{font-weight:600;background:#282924;border:1px solid #ffffff36;padding:.12em .42em}
    #firstMatchPreview .fp-foot{padding-top:.85em;border-top:1px solid var(--line);color:#e0ddcf}
    #firstMatchPreview .fp-foot button{color:#1a130a;background:var(--gold);font-weight:800;border-color:var(--gold)}
    @media(max-width:750px){#firstMatchPreview .fp-grid{grid-template-columns:1fr}}
    @media(max-width:490px){#firstMatchPreview .fp-pitch{padding:.4em}#firstMatchPreview .fp-pitch b{padding:.24em .26em}}
  `;
  Y.mods.firstmatch={open,snapshot,scene};
})();
