// One fixture in this window. Never rewrite the user's notification settings.
(function(Y){
  'use strict';
  let armed=null, live=false, panel=null;
  const day=s=>String(s||'').slice(0,10);
  const same=(a,b)=>!!a&&!!b&&a.date===b.date&&a.opp===b.opp&&a.home===b.home&&(!a.comp||!b.comp||a.comp===b.comp);
  const valid=f=>f&&/^\d{4}-\d\d-\d\d$/.test(f.date)&&f.opp&&typeof f.home==='boolean';
  function pick(d,onlyCurrent=false){
    if(!d?.club||d.archive)return {};
    const m=d.liveMatch?.match, home=m?.mineHome??(m?.home===d.club);
    const mine=m&&(home?m.home:m.away)===d.club;
    const now=mine?{date:day(m.date||d.gameDate),opp:home?m.away:m.home,home,comp:m.comp}:null;
    const finished=m&&(m.done||/^\s*full\s*-?\s*time\s*$/i.test(m.period||''));
    const scope=JSON.stringify([d.career,d.club,d.season]);
    const played=f=>(Array.isArray(d.recent)&&d.recent.some(r=>r?.res&&same(f,r)))||(finished&&same(f,now));
    const on=!!(m?.live&&!finished&&valid(now));
    if(onlyCurrent&&on)return {scope,match:now,on};
    const next=(Array.isArray(d.next)?d.next:[]).filter(f=>valid(f)&&f.date>=day(d.gameDate)&&!played(f));
    const match=on?now:next[0];
    const following=match&&next.find(f=>f.date>match.date);
    return {scope,match,following,on};
  }
  function update(d){
    const previous=armed, wasLive=live;
    if(!armed&&!panel)return;
    const x=pick(d,!panel);
    if(armed&&(armed.scope!==x.scope||!same(armed.match,x.match)||(live&&!x.on)))armed=null;
    live=!!(armed&&x.on);
    const trigger=(panel||previous!==armed||wasLive!==live)&&typeof document!=='undefined'&&document.querySelector('[data-quiet-match]');
    if(trigger){
      const text=caption();
      if(trigger.textContent!==text)trigger.textContent=text;
    }
    if(panel)paint(d,x);
  }
  function caption(){return armed?(live?'쉬는 중':'예약 중'):'경기 보기';}
  function toggle(d){
    const x=pick(d);
    armed=armed||!x.match?null:{scope:x.scope,match:{...x.match}};
    live=!!(armed&&x.on);
    update(d);
  }
  function muted(view){return live&&/^(market|cards|club|fans)(@|$)/.test(view);}
  function paint(d,x){
    const f=x.match, n=x.following, esc=v=>Y.esc(String(v||'')), date=t=>t.date.slice(5).replace('-','.');
    const sig=JSON.stringify([x.scope,f&&[f.date,f.opp,f.comp,f.home],n&&[n.date,n.opp,n.home],x.on,!!armed]);
    if(sig===panel._sig)return;
    panel._sig=sig;
    const focus=panel.querySelector('[role=switch]')===document.activeElement;
    panel.innerHTML=`<header><div><span>설정　/　알림 · 소리　/　작은 알림</span>
      <h2 id="mq-name">이번 경기만 조용히</h2></div><button type="button" aria-label="닫기" data-mq-close>×</button></header>
      ${!f?'<p>진행 중이거나 예정된 경기가 없어요.</p>':`
      <div class="mq-body"><div class="mq-match"><span>${esc(f.comp)}　·　${date(f)}</span>
        <strong>${esc(d.club)}</strong>${esc(f.opp)}전 · ${f.home?'홈':'원정'}</div>
      <div class="mq-info"><button type="button" role="switch" aria-checked="${!!armed}">
        ${esc(f.opp)}전 알림 쉬기<i></i></button>
        <div class="mq-types"><b>이적 소식</b><b>카드</b><b>기자회견</b><b>팬 투표</b></div>
        <p>${x.on?'지금부터':'경기가 시작되면'} 이 네 종류의 작은 알림만 쉬어요. 알림함에서 다시 볼 수 있어요.</p></div></div>
      <footer><div>다음 경기<strong>${n?date(n)+' · '+esc(n.opp)+(n.home?' 홈':' 원정'):'일정이 아직 없어요'}</strong></div>
        <b>${armed?'경기가 끝나면 원래 설정으로 돌아와요.':'지금은 원래 설정을 써요.'}</b></footer>`}
      <div class="mq-note">경기 결과와 큰 팝업은 그대로 보여요. 야고비를 새로 고치면 예약이 풀려요.</div>`;
    if(focus)panel.querySelector('[role=switch]')?.focus();
  }
  function open(ov){
    if(!ov.isConnected||panel)return;
    if(!document.querySelector('link[href*="v6-art-tunnel.css"]')){
      const link=document.createElement('link');
      link.rel='stylesheet';link.href='v6-art-tunnel.css';document.head.append(link);
    }
    const el=panel=document.createElement('dialog');
    el.className='mq-panel';el.setAttribute('aria-labelledby','mq-name');
    el.onkeydown=e=>e.stopPropagation();
    el.onclick=e=>{
      if(e.target.closest('[data-mq-close]'))el.close();
      else if(e.target.closest('[role=switch]')){
        const sig=el._sig;
        update(Y.state.data);
        if(sig===el._sig)toggle(Y.state.data);
      }
    };
    const close=()=>el.close();
    ov.addEventListener('sv2-close',close,{once:true});
    el.onclose=()=>{ov.removeEventListener('sv2-close',close);el.remove();panel=null;};
    document.body.append(el);update(Y.state.data);el.showModal();
  }
  Y.mods.matchquiet={open,update,muted,pick,toggle,caption};
  if(typeof document==='undefined')return;
  const style=document.createElement('style');
  style.textContent=`
  .mq-panel{--mq-gold:#ffcf78;--mq-line:#645540;--mq-panel:#191a1c;--mq-mark:#372f23;
    color:#f6f4ef;background:var(--mq-panel);border:1px solid var(--mq-line);border-top:3px solid var(--mq-gold);border-radius:5px;
    width:min(43em,92vw);max-height:92vh;box-sizing:border-box;margin:auto 3vw auto auto;padding:1.3em;
    box-shadow:0 14px 64px #0009;font-size:clamp(14px,1vw,17px);line-height:1.55;word-break:keep-all;overflow-wrap:anywhere}
  [data-uiskin=split-time] .mq-panel{--mq-gold:#97dcff;--mq-line:#425d7c;--mq-panel:#101d30;--mq-mark:#163650;border-radius:15px}
  .mq-panel::backdrop{background:#0205089c}
  .mq-panel header,.mq-panel footer,.mq-panel button{display:flex;align-items:center;justify-content:space-between;gap:1em}
  .mq-panel header{color:var(--mq-gold);border-bottom:1px solid var(--mq-line);padding-bottom:.9em;font-weight:700}
  .mq-panel h2,.mq-panel strong{font:800 1.55em/1.4 var(--i-serif,sans-serif);margin:.2em 0 0;color:#fff;display:block}
  .mq-panel button{color:#fff;background:#ffffff09;font:inherit;font-weight:700;border:1px solid var(--mq-line);border-radius:4px;padding:.6em .95em;cursor:pointer;text-align:left}
  .mq-panel button:focus-visible,.mq-panel button:hover{outline:2px solid var(--mq-gold)}
  .mq-panel button[aria-checked=true]{background:var(--mq-mark);color:var(--mq-gold);border-color:currentColor}
  .mq-panel button i{display:block;flex:none;width:3em;padding:.2em;border-radius:2em;background:#9ca4ac;box-sizing:border-box}
  .mq-panel button i:after{content:"";display:block;height:1.1em;width:1.1em;border-radius:50%;background:#101116}
  .mq-panel [aria-checked=true] i{background:var(--mq-gold)}
  .mq-panel [aria-checked=true] i:after{margin-left:auto}
  .mq-body{display:grid;grid-template-columns:4fr 5fr;gap:1.3em;margin:1em 0}
  .mq-info,.mq-match{display:flex;flex-direction:column;min-width:0;gap:1em;justify-content:space-between}
  .mq-match{background:linear-gradient(#06070955,#070809ee 72%),var(--mga-tunnel,none) center/cover #0d1013;
    border:1px solid var(--mq-line);justify-content:end;gap:.25em;padding:1.2em;min-height:12em;text-shadow:0 1px 4px #000;font-weight:700}
  .mq-match span,.mq-types b:before{color:var(--mq-gold)}
  .mq-panel strong{font-size:1.25em}
  .mq-types{display:grid;grid-template-columns:1fr 1fr;gap:.65em}
  .mq-types b:before{content:"·";margin-right:.55em}
  .mq-panel p{margin:0;border-left:3px solid var(--mq-line);padding-left:.7em}
  .mq-panel footer{border-block:1px solid var(--mq-line);padding:.8em 0}
  .mq-panel footer b{color:#98e6c9;text-align:right}
  .mq-note{padding-top:1em;color:#dedbd6}
  @media(max-width:640px){.mq-body{grid-template-columns:1fr}.mq-match{min-height:7em}}
  `;
  document.head.append(style);
})(window.YG);
