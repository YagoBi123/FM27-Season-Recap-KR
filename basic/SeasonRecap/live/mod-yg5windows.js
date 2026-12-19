(function (W,doc) {
  'use strict';
  const q=new URLSearchParams(location.search), root=doc.documentElement,cls=root.classList,style=root.style;
  const on=k=>q.get(k)==='1';
  if(W.__y7Windows||!on('overlay')&&!on('mini')) return;
  const kind = ['mini','rep','ck','pp','fj','goal','note','cap'].find(on)||'chat';
  const [title,key]={
    mini:['미니','all'], rep:['경기 리포트','all'], ck:['빠른 설정','all'],
    pp:['선수 기록','pp'], fj:['득점 카드','fj'], goal:['골 장면','goal'],
    note:['경기 정보','gslive'], cap:['비서 자막','cap'], chat:['팬 채팅','on']
  }[kind], mini=kind==='mini', height=32;
  const el=id=>doc.getElementById(id),makeEl=t=>doc.createElement(t);
  const host=text=>{
    try {const w=W.chrome?.webview;if(w) {w.postMessage(text);return true;}} catch{}
  };
  const shell=W.__y7Source;
  let enabled, folded, closed, covered, shown, pending;
  let bar, main, resize, watch, base='', dim='', cursor, pos, wake, fan, lock=false, serial=0;
  const held=()=>!!(enabled&&(folded||closed||covered||doc.hidden));
  function unblock() {
    if(held()) return;
    if(stock)fit();
    if(wake) {const run=wake;wake=null;run();}
    if(fan) queueMicrotask(()=>{
      if(fan&&!doc.hidden&&!held()) {const run=fan;fan=null;run();}
    });
    if(pending&&enabled) {pending=false;serial++;ready(true);send(dim);}
  }
  function visibility(value){
    if(covered===!!value)return;
    covered=!!value;
    if(!covered) unblock();
  }

  function spot() {
    if(!main||!pos)return;
    const w=bar.offsetWidth||200, h=(folded?0:(kind==='goal'?main.querySelector('.gw')?.offsetHeight||0:kind==='note'?main.getBoundingClientRect().height:main.offsetHeight))+height;
    const x=Math.max(0,Math.min(innerWidth-w,pos.x))-bar.offsetLeft, y=Math.max(0,Math.min(innerHeight-h,pos.y))-bar.offsetTop;
    style.setProperty('--y7-x',Math.round(x)+'px');style.setProperty('--y7-y',Math.round(y)+'px');
  }
  function size(w) {
    if(!bar||!enabled) return;
    if(kind==='note' && main) w=main.getBoundingClientRect().width||w;
    const card=kind==='goal' ? main?.querySelector('.gw') : null;
    const px=mini?'100%':(folded?202:Math.max(202,Math.ceil(w||card?.offsetWidth||main?.offsetWidth||202)))+'px';
    if(!mini) {
      const x=(folded?0:Math.max(0,(main?.offsetLeft||0)+(card?.offsetLeft||0)))+'px';
      if(bar.style.left!==x) bar.style.left=x;
    }
    if(bar.style.width!==px) bar.style.width=px;
    spot();
  }
  const stock=!shell&&kind==='goal';
  function fit(){
    if(!enabled||held()||!main)return;
    size();
    if(shell||mini)return;
    const c=stock?main.querySelector('.gw')||main.firstElementChild:main;
    const up=!!(main.childElementCount&&c?.offsetHeight&&!cls.contains('ov-rest'));
    if(stock){
      const msg=up?'ov:show:'+c.offsetWidth+'x'+c.offsetHeight:'';
      if(msg!==dim){
        dim=msg;
        try{if(localStorage.getItem('yagobi.autoarr')==='0')host(dim||'ov:hide')}catch{}
      }
    }
    ready(up);
  }
  function bind() {
    const n=el(mini?'view-mini':'ovRoot');
    if(!n||n===main||!enabled) return;
    main=n;resize?.disconnect();watch?.disconnect();
    if(W.ResizeObserver){
      resize=new ResizeObserver(fit);resize.observe(n);
    }
    if(stock){
      watch=new MutationObserver(fit);
      watch.observe(n,{childList:true});
    }
    fit();
  }
  function ready(show) {
    shown=!!show;
    const hide=!enabled||closed||(!shown&&!folded);
    if(bar&&bar.hidden!==hide) bar.hidden=hide;
  }
  function message(text) {
    if(!enabled||mini||lock||typeof text!=='string') return text;
    if(text.startsWith('ov:show:')) {
      const m=/^ov:show:(\d+)x(\d+)$/.exec(text); if(!m) return text;
      bind(); base=text; dim='ov:show:'+Math.max(202,+m[1])+'x'+(+m[2]+height);
      if(held()) {pending=true;return null;}
      serial++; size(+m[1]); ready(true); return dim;
    }
    if(text==='ov:hide') {
      if(folded) return null;
      pending=false; serial++; ready(false);
      if(kind==='ck') {
        try {localStorage.setItem('yagobi.yg5.ckdone',String(Date.now()));} catch{}
      }
    }
    return text;
  }
  function send(text) {
    lock=true;
    try { if(shell) shell.post(text); else host(text); } finally {lock=false;}
  }
  function fold(on) {
    if(!enabled||closed||!!folded===on) return;
    folded=on; el('y7MiniOptions')?.remove();
    cls.toggle('y7-fold',on);
    const b=bar.querySelector('[data-y7w="fold"]');
    const label=on?'다시 열기':'최소화';
    b.title=label;b.setAttribute('aria-label',label);b.setAttribute('aria-expanded',String(!on));
    b.innerHTML=icon(on?'restore':'fold');
    if(mini) {
      host(on?'mini:y7fold':'mini:y7open');
    } else {
      host(on?'ov:y7:fold':'ov:y7:open');
      if(on) send('ov:show:202x32');
    }
    size();
    if(!on) {
      const last=serial;
      unblock();shell?.paint();
      if(!mini&&dim&&last===serial) {if(held()) pending=true; else send(dim);}
    }
  }
  function leave() {
    if(mini) {if(!host('mini:off')) el('miniBack')?.click(); return;}
    if(folded) fold(false);
    const Y=W.YG;
    if(kind==='rep') {
      const old=main?.querySelector('[data-ht="close"]');
      if(old) {old.click();closed=true;cls.add('y7-closed');ready(false);send('ov:hide');return;}
    }
    if(kind==='ck'&&Y?.mods?.ovck?.isOpen()) {
      Y.mods.ovck.close();shell?.paint();
      if(!main?.querySelector('.ovk-pill')) {
        closed=true;cls.add('y7-closed');ready(false);send('ov:hide');
        try {localStorage.setItem('yagobi.yg5.ckdone',String(Date.now()));} catch{}
      }
      return;
    }
    if(Y?.ovck?.set&&key!=='all') Y.ovck.set(kind==='note'?'gstrip':key,false);
    else if(kind==='ck') Y?.ovck?.set('ck',false);
    else if(kind==='rep') {
      try {const data=JSON.parse(localStorage.getItem('yagobi.htrep')||'null');
        if(data?.id)localStorage.setItem('yagobi.htrep.close',data.id+'|'+Date.now());} catch{}
    }
    closed=true;cls.add('y7-closed');ready(false);
    if(W.YG?.state?.ovMove) host('ov:movedone');
    send('ov:hide');
  }
  function miniPlace(x,y) {
    if(!mini||!enabled||!Number.isInteger(x)||!Number.isInteger(y)) return;
    try { localStorage.setItem('yagobi.yg5.miniplace',JSON.stringify([x,y])); } catch{}
  }
  function options() {
    if(folded) fold(false);
    if(mini) {
      const old=el('y7MiniOptions'); if(old) {old.remove();return;}
      const box=makeEl('div');box.id='y7MiniOptions';box.setAttribute('role','group');box.setAttribute('aria-label','미니 빠른 설정');
      for (const [id,text] of [['miniSize','크기'],['miniOp','진하기'],['miniAuto','자동 숨김'],['miniBell','알림']]) {
        if(!el(id)) continue;
        const btn=makeEl('button');btn.type='button';btn.textContent=text;
        btn.onclick=()=>{box.remove();el(id)?.click();};box.append(btn);
      }
      if(box.childElementCount) doc.body.append(box);return;
    }
    if(kind==='ck') {
      const pill=main?.querySelector('[data-ovkopen]');
      if(pill&&!W.YG?.mods?.ovck?.isOpen()) {pill.click();return;}
    }
    if(kind==='ck'||!W.YG?.ovck?.is?.('ck')) {
      if(!host('ov:y7:settings')) bar.querySelector('[data-y7w="settings"]').title='야고비 설정 → 경기 중 별도 창';
      return;
    }
    try {localStorage.setItem('yagobi.ovckask',JSON.stringify({k:key,at:Date.now()}));} catch{}
  }
  function icon(name) {
    const shapes={
      settings:'M3 6h5m5 0h8M3 12h11m5 0h2M3 18h4m5 0h9M9 4h4v4H9zM14 10h4v4h-4zM7 16h4v4H7z',
      fold:'M5 16h14',restore:'M5 5h14v14H5z M5 9h14',close:'M5 5l14 14M19 5 5 19'
    };
    return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+shapes[name]+'"/></svg>';
  }
  function make() {
    if(!el('y7WindowSheet')) {const css=makeEl('link');css.rel='stylesheet';css.id='y7WindowSheet';css.href='/v6-yg5windows.css';if(kind==='rep')css.onload=shell?.paint;doc.head.append(css);}
    const h=makeEl('div'); h.id='y7Window';h.hidden=true;
    h.setAttribute('role','group');h.setAttribute('aria-label',title+' 창');
    h.innerHTML='<div class="y7-grab" title="머리를 끌어 이동합니다"><i aria-hidden="true"></i><strong>'+title+'</strong></div>'+
      [['settings','빠른 설정'],['fold','최소화'],['close',mini?'미니 닫기':kind==='rep'||kind==='ck'?'닫기':'이 창 끄기']].map(([k,t])=>
      '<button type="button" data-y7w="'+k+'" title="'+t+'" aria-label="'+t+'">'+icon(k)+'</button>').join('');
    h.onclick=e=>{
      const k=e.target.closest('button')?.dataset.y7w;
      if(k==='settings')options(); else if(k==='fold')fold(!folded); else if(k==='close')leave();
    };
    h.onpointerdown=e=>{
      if(e.target.closest('button')) {e.stopPropagation();return;}
      if(e.button!==0||!e.target.closest('.y7-grab')) return;
      e.preventDefault(); e.stopPropagation();
      if(!W.YG?.state?.ovMove&&host(mini?'mini:y7grab':'ov:grab')) return;
      const r=h.getBoundingClientRect();
      cursor={x:e.clientX,y:e.clientY,dx:e.clientX-r.left,dy:e.clientY-r.top};
      h.setPointerCapture(e.pointerId);
    };
    h.onpointermove=e=>{
      if(!cursor) return;
      const dx=Math.round(e.clientX-cursor.x),dy=Math.round(e.clientY-cursor.y);
      if((!dx&&!dy)||host('ov:pos:'+dx+':'+dy)) {cursor.x=e.clientX;cursor.y=e.clientY;return;}
      pos={x:e.clientX-cursor.dx,y:e.clientY-cursor.dy}; spot();
    };
    h.onpointercancel=()=>{cursor=null;};
    h.onpointerup=()=>{
      if(cursor&&pos&&!mini) {
        const r=h.getBoundingClientRect();W.__ovMoved?.(r.left/innerWidth,r.top/innerHeight,1);
      }
      cursor=null;
    };
    doc.body.append(h);return h;
  }
  function refresh() {
    const skin=root.dataset.y7skin,on=!!skin&&skin!=='legacy';
    if(on===enabled) return;
    if(!on) {
      if(folded) fold(false);
      enabled=closed=covered=pending=false;main=cursor=pos=null;
      resize?.disconnect();watch?.disconnect();el('y7MiniOptions')?.remove();bar?.remove();bar=null;
      cls.remove('y7-window','y7-fold','y7-closed');delete root.dataset.y7window;
      style.removeProperty('--y7-x');style.removeProperty('--y7-y');
      if(mini) host('mini:y7off');
      else {host('ov:y7:off');if(shown&&base)send(base);}
      unblock(); shell?.paint();return;
    }
    enabled=true;root.dataset.y7window=kind; cls.add('y7-window');bar=make();
    if(!mini) host(shell?'ov:y7:bar':'ov:y7:raw');
    else {
      host('mini:y7bar');
      try {
        const pos=JSON.parse(localStorage.getItem('yagobi.yg5.miniplace'));
        if(Array.isArray(pos)&&pos.length===2&&pos.every(Number.isInteger))host('mini:y7place:'+pos.join(':'));
      } catch{}
    }
    bind();
    if(!main) {
      watch=new MutationObserver(bind);
      watch.observe(doc.body,{childList:true});
    }
    const last=serial;
    shell?.paint();
    if(mini) ready(true);
    else if(!stock&&last===serial&&main?.childElementCount&&!cls.contains('ov-rest')) {
      const w=main.offsetWidth,h=main.offsetHeight;
      if(w&&h){const msg=message('ov:show:'+w+'x'+h);if(msg&&shell)send(msg);}
    }
  }
  W.addEventListener('storage',e=>{
    if(!e.key||e.key.startsWith('yagobi.yg5')||e.key==='yagobi.uiskin') refresh();
    if(!enabled||!closed) return;
    if((e.key==='yagobi.overlay'||e.key==='yagobi.fjmode')&&key!=='all'&&W.YG?.ovck?.is?.(key) ||
        kind==='rep'&&e.key==='yagobi.htrep'&&e.newValue||kind==='ck'&&e.key==='yagobi.ovckask'&&e.newValue) {
      closed=false; cls.remove('y7-closed');unblock();shell?.paint();
    }
  });
  doc.addEventListener('visibilitychange',unblock);
  W.__y7Windows={message,visibility,held,miniPlace,fit:()=>{if(dim&&!held())send(dim);},sleep:fn=>{wake=fn;},
    deferFan:fn=>!!(fan=held()?fn:null),get active(){return enabled;}};
  refresh();
})(window,document);
