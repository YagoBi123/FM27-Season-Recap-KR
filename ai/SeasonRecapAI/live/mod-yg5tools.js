// 화면 도구 · 이전 메뉴와 고정 목록을 공유해요.
(function(Y){
  'use strict';
  if(!Y?.mods || Y.mods.yg5tools)return;
  const storage='yagobi.pins', read=()=>{const v=Y.loadJson(storage,null);return v==null?['now','youth','scout']:v};
  let notice='';
  const actions=[['menuBtn','메뉴 관리 <small>이름 · 숨김 · 단축키</small>'],
    ['backupBtn','기록 백업'],['plugBtn','플러그인 점검'],['helpBtn','도움말']];
  function tools(key,button,alias){
    const raw=read(), valid=Array.isArray(raw), pins=valid?raw.map(alias):[];
    const on=pins.includes(key), full=!on && pins.length>=8;
    const disabled=!valid || !alias(key) || full&&pins.length!==8;
    const hint=disabled?'이 화면은 고정할 수 없어요.':notice||(full?'8개가 모두 찼어요. 바꿀 자리를 고르세요.':'');
    return '<div class="y5-util">'+
      button('data-y5pin="'+Y.esc(key)+'" aria-pressed="'+on+'"'+(disabled?' disabled':''),on?'★ 이 화면 고정 해제':full?'★ 고정 바꾸기':'☆ 이 화면 고정')+
      actions.map(([id,t])=>button('data-y5action="'+id+'"',t)).join('')+
      button('data-y5legacy','이전 메뉴로')+'<small role="status">'+hint+'</small></div>';
  }
  const scope=()=>{const d=Y.state.data;return JSON.stringify([d?.career,d?.club,d?.season]);};
  function swap(key,raw,S){
    if(document.querySelector('.y5-swap'))return;
    const owner=scope(),B=Y.mods.rooms.bridge,dialog=document.createElement('dialog');
    dialog.className='y5-swap';
    dialog.setAttribute('aria-labelledby','y5-swap-title');
    const rows=raw.map((k,i)=>{
      const id=B.pinKey(k), t=id?S.title(id):'이전 고정';
      return '<label><input type="radio" name="slot" value="'+i+'"><span>'+String(i+1).padStart(2,'0')+'</span><strong>'+Y.esc(t)+'</strong><small>'+(!id?'이전 메뉴':B.hidden(id)?'숨김':Y.esc(S.rooms[S.roomFor(id)]))+'</small></label>';
    }).join('');
    dialog.innerHTML='<style>.y5-swap{width:min(560px,95vw);max-height:92vh;overflow:auto;color:var(--y5-ink);background:var(--y5-card);border:1px solid var(--y5-line);border-radius:15px;padding:22px;box-shadow:0 22px 68px #0005}.y5-swap::backdrop{background:#050b17ab}.y5-swap h2{font-size:21px;margin:0 0 8px}.y5-swap p{font-size:15px;margin:0 0 15px;overflow-wrap:anywhere}.y5-swap label{cursor:pointer;display:flex;align-items:center;gap:11px;font-size:15px;border-top:1px solid var(--y5-line);padding:10px}.y5-swap input{margin:0;accent-color:var(--y5-accent)}.y5-swap label:is(:hover,:focus-within),.y5-swap label.selected,.y5-swap .apply{background:color-mix(in srgb,var(--y5-accent) 14%,var(--y5-card))}.y5-swap strong{overflow-wrap:anywhere}.y5-swap span,.y5-swap small{color:var(--y5-muted);font-size:13px}.y5-swap small{margin-left:auto;white-space:nowrap}.y5-swap footer{border-top:1px solid var(--y5-line);padding-top:15px;display:flex;gap:10px;justify-content:flex-end}.y5-swap button{border:1px solid var(--y5-line);border-radius:8px;color:inherit;background:none;padding:8px 16px;font-size:15px}.y5-swap button.apply{border-color:var(--y5-accent);font-weight:700}.y5-swap button:disabled{opacity:.55}</style>'+
      '<form><h2 id="y5-swap-title">★ 고정 바꾸기</h2><p><b>'+Y.esc(S.title(key))+'</b> 화면을 고정할 자리를 골라 주세요.</p>'+rows+
      '<footer><button type="button">취소</button><button type="submit" class="apply" disabled>이 자리에 고정</button></footer></form>';
    const form=dialog.querySelector('form');
    form.onchange=()=>{
      form.querySelector('.apply').disabled=false;
      for(const label of form.querySelectorAll('label'))label.classList.toggle('selected',label.querySelector('input').checked);
    };
    form.querySelector('[type=button]').onclick=()=>dialog.close();
    form.onsubmit=e=>{
      e.preventDefault();
      const i=form.querySelector(':checked')?.value;
      if(!i)return;
      const next=raw.slice();next[+i]=key;
      if(owner!==scope()||S.route().key!==key||JSON.stringify(read())!==JSON.stringify(raw)||!B.pinKey(key)||B.hidden(key)){
        notice='목록이나 화면이 바뀌었어요. 다시 골라 주세요.';
      }else notice=Y.saveJson(storage,next)?'':'고정 목록을 저장하지 못했어요.';
      dialog.close();S.sync();
    };
    dialog.onkeydown=e=>{if(e.key!=='Escape')e.stopPropagation();};
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('#y5Rail .y5-util button');
    if(!b)return;
    const a=b.dataset,S=Y.mods.yg5;
    if('y5legacy' in a)return Y.mods.rooms.bridge.choose7('yg6-legacy');
    if(a.y5action)return document.getElementById(a.y5action)?.click();
    const key=a.y5pin,raw=read();
    if(!key || S.route().key!==key || !Array.isArray(raw))return;
    const next=raw.filter(k=>Y.mods.rooms.bridge.pinKey(k)!==key);
    const removing=next.length!==raw.length;
    if(!removing && next.length===8)return swap(key,raw,S);
    if(!removing && next.length<8)next.push(key);
    if(removing || next.length!==raw.length){
      notice=Y.saveJson(storage,next)?'':'고정 목록을 저장하지 못했어요.';
    }
    S.sync();
    requestAnimationFrame(()=>document.querySelector('#y5Rail [data-y5pin]')?.focus({preventScroll:true}));
  });
  Y.mods.yg5tools=tools;
  Y.mods.rooms.draw();
})(window.YG);
