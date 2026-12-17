/* Y코인 상점 · loaded only by an explicit shop request. */
(function () {
  'use strict';
  const Y=window.YG, S=Y && Y.shop;
  if(!S || !S.__x || S.__x.ov || /[?&]overlay=1(?:&|$)/.test(location.search)) return;
  const X=S.__x, Z=S.__x3, B=X.bridge;

  const feature={}, slots=['ovfjc','ovpp','ovtop','ovgoal','cap','ovother'];
  const families=['bcast','sprint','folio','orbit'];
  const split=key=>[key.split('.')[0],key.slice(key.indexOf('.')+1)];
  const esc=value=>String(value==null?'':value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fmt=n=>Number(n||0).toLocaleString('ko-KR')+' Y';
  const data=()=>Y.state && Y.state.data || {};
  const liveShop=()=>X.shop()||{};
  function price(key) {
    const [cat,id]=split(key), row=X.item(cat,id);
    const old=cat==='use' ? (Z.USE[id]||[])[0] : row && row[2]/X.CUR.per;
    return feature.price ? feature.price(key,old) : old||0;
  }


  // All amounts below the view boundary are integer ledger units.
  function ledgerDay(){
    var d = Y.state && Y.state.data || {};
    return String(d.gameDate || d.date || '');
  }
  function ledgerSeason(){
    var d = Y.state && Y.state.data || {};
    return String(d.season || ledgerDay().slice(0,4) || '?');
  }
  function ledgerStamp(s){
    var d = Y.state && Y.state.data || {};
    return [B.key(), d.career || '', d.club || '', ledgerDay(), ledgerSeason(), s.rev || 0, s.earned, s.spent];
  }
  function tx(mutator, apply){
    if (X.ov || !B.store(function(s){
      if (!s.ret4) return false;
      return mutator(s);
    })) return false;
    if (apply !== false) {
      try { X.apply(); } catch (e) { /* A saved purchase can be displayed on the next refresh. */ }
    }
    return true;
  }

})();
