'use strict';
// Heuristics for review, never an automatic pass for a screen. Run in a disposable local fixture.
function scan({selector,limit=4}={}){
  const root=document.querySelector(selector||'body');
  const keys=['contrast','tiny','clip','overlap','scroll','empty','dup','wide','tall'];
  const issues=Object.fromEntries(keys.map(k=>[k,0])),samples=Object.fromEntries(keys.map(k=>[k,[]]));
  const result={nodes:0,buttons:0,texts:0,issues,samples};
  if(!root)throw Error('missing root '+selector);
  const cs=new Map(),rs=new Map(),layers=new Map(),seen=new Set(),grid=new Map();
  const style=e=>{if(!cs.has(e))cs.set(e,getComputedStyle(e));return cs.get(e);};
  const rect=e=>{if(!rs.has(e))rs.set(e,e.getBoundingClientRect());return rs.get(e);};
  const trim=s=>String(s||'').replace(/\s+/g,' ').trim();
  function desc(e){
    const id=n=>n.id?'#'+n.id:n.localName+[...n.classList].slice(0,3).map(c=>'.'+c).join('');
    return (e.parentElement&&!e.id?id(e.parentElement)+' > ':'')+id(e);
  }
  function issue(type,e,t,why){
    const sel=desc(e),tag=type+'|'+sel+'|'+why.split(' ')[0];
    issues[type]++;
    if(samples[type].length>=limit||seen.has(tag))return;
    seen.add(tag);samples[type].push({sel,text:trim(t).slice(0,62),why});
  }
  function rgb(s){
    if(!s||!s.startsWith('rgb'))return null;
    const n=s.match(/[\d.]+/g)?.map(Number);
    if(!n||n.length<3)return null;
    return [n[0],n[1],n[2],n[3]??1];
  }
  const mix=(a,b,t)=>[0,1,2].map(i=>a[i]*t+b[i]*(1-t));
  const lum=c=>c.reduce((s,v,i)=>{v/=255;return s+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);},0)+.05;
  function layer(e){
    if(!e)return {bg:[255,255,255],a:1,complex:false};
    if(layers.has(e))return layers.get(e);
    const s=style(e),p=layer(e.parentElement),col=rgb(s.backgroundColor),a=p.a*Number(s.opacity);
    const v={bg:col?mix(col,p.bg,col[3]*a):p.bg,a,complex:!col||s.backgroundImage!=='none'||(p.complex&&col[3]*a<1)};
    layers.set(e,v);return v;
  }
  function intersect(e,r,t){
    if(r.width<3||r.height<5)return;
    const bins=[],checked=new Set();
    let hit=false;
    for(let x=Math.floor(r.left/128);x<=Math.floor(r.right/128);x++){
      for(let y=Math.floor(r.top/40);y<=Math.floor(r.bottom/40);y++){
        const k=x+','+y,bin=grid.get(k)||[];
        if(!hit)for(const b of bin){
          if(checked.has(b)||b.e===e||b.e.contains(e)||e.contains(b.e))continue;
          checked.add(b);
          const w=Math.min(b.r.right,r.right)-Math.max(b.r.left,r.left),h=Math.min(b.r.bottom,r.bottom)-Math.max(b.r.top,r.top);
          if(w>4&&h>Math.min(b.r.height,r.height)*.48){
            issue('overlap',e,t,'교차 '+Math.round(w)+'×'+Math.round(h)+' '+b.t.slice(0,24));hit=true;break;
          }
        }
        if(!grid.has(k))grid.set(k,bin);
        bins.push(bin);
      }
    }
    const item={e,r,t};for(const b of bins)b.push(item);
  }
  const boxSel='.card,.panel,.box,.tile,.kpi,.stat,.box-tile,article,section,dialog,aside,.item,[role="dialog"],[class*="-card"],[class*="-tile"],[class*="-box"]';
  const boxes=new Map(),numbers=new Map();
  const range=document.createRange(),tw=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  const visible=e=>{
    const s=style(e);if(s.display==='none'||s.visibility!=='visible'||layer(e).a<.05)return false;
    if(!e.getClientRects().length)return false;
    const b=rect(e);return b.width>.1&&b.height>.1;
  };
  const vCache=new Map(),vis=e=>{if(!vCache.has(e))vCache.set(e,visible(e));return vCache.get(e);};
  for(let n=root;n;n=tw.nextNode()){
    if(n.nodeType===1){
      if(n.namespaceURI!=='http://www.w3.org/1999/xhtml'||!vis(n))continue;
      result.nodes++;
      const s=style(n),b=rect(n);
      if(n.matches('button:not(:disabled),[role=button],a[href],summary'))result.buttons++;
      if(n.clientWidth>16&&n.scrollWidth>n.clientWidth+3&&/auto|scroll/.test(s.overflowX))
        issue('scroll',n,n.textContent,'가로 '+(n.scrollWidth-n.clientWidth)+'px');
      if(n.matches(boxSel)&&b.width>52&&b.height>12){
        const text=trim(n.innerText);
        if(!text&&b.height>=32&&!n.querySelector('canvas,picture,img,video,svg,input,button,select,textarea,iframe,progress,[role=img]')&&s.backgroundImage==='none'&&getComputedStyle(n,'::before').content==='none'&&getComputedStyle(n,'::after').content==='none')issue('empty',n,'','공백 '+Math.round(b.width)+'×'+Math.round(b.height));
        if(text&&b.width/b.height>8&&!n.querySelector('table,canvas,svg,img,video,iframe')&&n.children.length<=5)issue('wide',n,text,'가로비 '+(b.width/b.height).toFixed(1));
        if(text&&b.height>innerHeight*2)issue('tall',n,text,'높이 '+Math.round(b.height)+'px');
        if(text.length>=5&&!n.matches('section.view')){
          const a=boxes.get(text);
          if(a&&!a.contains(n)&&!n.contains(a))issue('dup',n,text,'상자 '+desc(a));
          else boxes.set(text,n);
        }
      }
      continue;
    }
    const t=trim(n.nodeValue),e=n.parentElement;
    if(!t||!e||e.matches('style,script,noscript,template,option')||e.namespaceURI!=='http://www.w3.org/1999/xhtml'||!vis(e))continue;
    const s=style(e),fs=parseFloat(s.fontSize);if(!fs)continue;
    range.selectNodeContents(n);
    const parts=[...range.getClientRects()].filter(b=>b.width>0&&b.height>0);
    if(!parts.length)continue;
    result.texts++;
    if(fs<11)issue('tiny',e,t,'크기 '+fs+'px');
    const col=rgb(s.color),p=layer(e);
    if(col&&col[3]>.01){
      const a=lum(mix(col,p.bg,col[3]*p.a)),b=lum(p.bg),r=Math.max(a,b)/Math.min(a,b);
      if(r<4.5)issue('contrast',e,t,(p.complex?'그림 추정 ':'단색 추정 ')+r.toFixed(2)+' '+s.color);
    }
    if(/^[+-]?\d+(?:[.,:/\-]\d+)*\s*(?:점|명|위|경기|골|%)?$/.test(t)){
      const label=trim(e.parentElement?.innerText);
      if(label&&label.length>t.length&&label.length<=42){
        const key=t+'|'+label,prior=numbers.get(key);
        if(prior&&prior.parentElement!==e.parentElement)issue('dup',e,label,'숫자와 표제 '+desc(prior));
        else numbers.set(key,e);
      }
    }
    let cut=false;
    for(const b of parts){
      let clipped=false;
      for(let a=e;a&&a!==document.documentElement;a=a.parentElement){
        const st=style(a);
        if(st.display==='inline')continue;
        const x=/hidden|clip/.test(st.overflowX),y=/hidden|clip/.test(st.overflowY);
        if(!x&&!y)continue;
        const r=rect(a),dx=x?Math.max(b.right-r.right,r.left-b.left):0,dy=y?Math.max(b.bottom-r.bottom,r.top-b.top):0;
        if(dx>2||dy>Math.max(3,fs*.25)){
          if(!cut){issue('clip',e,t,(st.textOverflow==='ellipsis'?'말줄임 ':'잘림 ')+Math.round(Math.max(dx,dy))+'px '+desc(a));cut=true;}
          clipped=true;break;
        }
      }
      if(!clipped)intersect(e,b,t);
    }
  }
  if(!result.nodes)issue('empty',root,'','표시 영역 없음');
  if(document.documentElement.scrollWidth>innerWidth+3)issue('scroll',root,'','문서 '+(document.documentElement.scrollWidth-innerWidth)+'px');
  return result;
}
// Only on fixture pages. A quiet click is a lead for inspection, not proof of a dead button.
async function probe(page,selector,limit=1){
  return page.evaluate(async({selector,limit})=>{
    const host=document.querySelector(selector),out=[];
    if(!host)return out;
    const skip=/저장|공유|삭제|실행|변경|복사|전송|구입|구매|열기|다운로드|업로드|백업|복구|돌리기|갱신|로그인|링크|초기화|설정|가져오기|내보내기|보내기|재시작|닫기|후원|승인|나가기|정산|적용|FM|파일|결제|음성|소리|AI|사진|업데이트|인쇄|연결|캡처|등록|불러오기|추천|고정/;
    for(const b of host.querySelectorAll('summary,button[type=button],[role=tab]')){
      if(out.length>=limit)break;
      if(!b.isConnected||!b.offsetWidth||!b.offsetHeight||b.disabled||b.matches('.on,.sel,.active,[aria-selected=true]'))continue;
      const text=b.innerText.trim().slice(0,55),sel=b.localName+'.'+b.className;
      if(!text||skip.test(text+' '+b.title)||b.closest('form,a,[download]')||!b.matches('summary,[role=tab],[aria-expanded],.seg button,[data-mdtab],[data-olpage],[data-sq-season]'))continue;
      const state=()=>[host.innerText.length,host.innerText.slice(0,400),b.className,b.getAttribute('aria-expanded'),b.parentElement?.open,window.YG?.state?.view,document.querySelectorAll('dialog[open],.modal.on').length].join('|');
      const before=state();let changed=false;
      const obs=new MutationObserver(x=>{if(x.length)changed=true;});
      obs.observe(host,{childList:true,subtree:true,attributes:true,characterData:true});
      try{
        b.click();await new Promise(r=>setTimeout(r,95));
        const response=changed||!b.isConnected||state()!==before;
        out.push({sel,text,state:response?'changed':'quiet'});
        if(b.localName==='summary'&&b.isConnected&&b.parentElement.open)b.click();
      }catch(_){out.push({sel,text,state:'error'});}
      finally{obs.disconnect();}
    }
    return out;
  },{selector,limit});
}
module.exports={scan,probe};
