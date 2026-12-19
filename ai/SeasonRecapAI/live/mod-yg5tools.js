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
    const disabled=!valid || !alias(key) || full;
    const hint=full?'8개까지 고정할 수 있어요. 먼저 다른 고정을 해제해 주세요.':
      disabled?'이 화면은 고정할 수 없어요.':notice;
    return '<div class="y5-util">'+
      button('data-y5pin="'+Y.esc(key)+'" aria-pressed="'+on+'"'+(disabled?' disabled':''),on?'★ 이 화면 고정 해제':'☆ 이 화면 고정')+
      actions.map(([id,t])=>button('data-y5action="'+id+'"',t)).join('')+
      button('data-y5legacy','이전 메뉴로')+'<small role="status">'+hint+'</small></div>';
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
