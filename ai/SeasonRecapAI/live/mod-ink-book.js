/* Yagobi optional ink home notebook. No observers. No changes to the FM bridge. */
(()=>{
  'use strict';
  const y=window.YG;if(!y||y.mods.inkBook)return;
    // Notes share a key across optional ink and town views, but never with a different career or club.
// careerKey is shared by all clubs of the career. Keep a separate value for each club.
// v14 data is read only as a fallback. The next successful save promotes the data.
function clubVault(Y,d,kind){
 const key=kind==='club13'?Y.careerKey(d,'club13'):Y.careerKey(d,'oppnotes'),club=JSON.stringify([d.career,d.club]);
 const legacy=(kind==='club13'?'yagobi.club13.v1.':'yagobi.opponents.notes.v1.')+club;
 function read(k){
  const v=Y.loadJson(k,null);
  if(v===null&&k in localStorage)throw Error('unreadable');
  return v
 }
 function root(){
  const r=read(key);
  if(r===null)return {v:1,clubs:{}};
  if(r.v!==1||!r.clubs||typeof r.clubs!=='object'||Array.isArray(r.clubs))throw Error('unknown');
  return r
 }
 function get(){const r=root();return Object.hasOwn(r.clubs,club)?r.clubs[club]:read(legacy)}
 function raw(){const x=get();return x===null?null:JSON.stringify(x)}
 function put(value){
  const r=root();r.clubs[club]=value;
  if(!Y.saveJson(key,r))throw Error('storage');
  return true
 }
 return {get,raw,put,key}
}
  function bookDay(value){
    if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d(?:$|[T ])/.test(value))return '';
    const iso=value.slice(0,10),y=+iso.slice(0,4),m=+iso.slice(5,7),d=+iso.slice(8);
    if(y<1||m<1||m>12||d<1||d>31)return '';
    if(d<=28)return iso;
    const feb=y%4===0&&(y%100!==0||y%400===0)?29:28;
    const end=m===2?feb:([4,6,9,11].includes(m)?30:31);
    return d<=end?iso:''
  }
  // Same rules in both lazy modules. Never infer aliases or use a different club's log.
  const norm=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
  const ref=x=>typeof x.matchId==='string'||Number.isSafeInteger(x.matchId)?String(x.matchId).trim():'';
  const sameSide=(a,b)=>typeof a.home!=='boolean'||typeof b.home!=='boolean'||a.home===b.home;
  const sameGame=(a,b)=>!!(sameSide(a,b)&&norm(a.opp)&&norm(a.opp)===norm(b.opp)&&
    ((ref(a)&&ref(b))?ref(a)===ref(b):norm(a.comp)&&norm(a.comp)===norm(b.comp))&&
    bookDay(a.date)&&bookDay(a.date)===bookDay(b.date));
  const scoreOk=v=>typeof v==='number'?Number.isSafeInteger(v)&&v>=0:typeof v==='string'&&/^\d{1,4}$/.test(v);
  const validScore=x=>scoreOk(x.gf)&&scoreOk(x.ga)&&x.res===(+x.gf>+x.ga?'W':+x.gf<+x.ga?'L':'D');
  const scoped=(x,d)=>!!(x&&(!x.club||x.club===d.club)&&(!x.career||x.career===d.career));
  const gameId=x=>JSON.stringify([bookDay(x.date),norm(x.opp),norm(x.comp)]);
  const safeNote=(x,d)=>scoped(x,d)&&typeof x.opp==='string'&&norm(x.opp)&&bookDay(x.date)&&bookDay(x.written)&&
    (x.matchId==null||!!ref(x)&&ref(x).length<=96)&&(x.comp==null||typeof x.comp==='string')&&(x.home==null||typeof x.home==='boolean')&&
    typeof x.note==='string'&&x.note.trim().length>0&&x.note.length<=180;
  function oneNote(x,notes){
    if(!x||x.uncertain)return;
    const candidates=notes.filter(n=>gameId(x)===gameId(n)||ref(x)&&ref(n)===ref(x));
    if(candidates.length===1&&sameGame(x,candidates[0]))return candidates[0]
  }
  function opponentBook(d){
    const text=x=>String(x??'').trim(), day=bookDay, id=gameId;
    const list=x=>Array.isArray(x)?x.filter(Boolean):[];
    const vault=clubVault(y,d,'oppnotes'),key=vault.key;
    const today=day(d.gameDate), active=!!(today&&d.career&&d.club&&!d.archive);
    const valid=x=>scoped(x,d)&&day(x.date)&&typeof x.opp==='string'&&norm(x.opp)&&(x.home==null||typeof x.home==='boolean')&&(x.comp==null||typeof x.comp==='string');
    const future=today?list(d.next).filter(f=>valid(f)&&day(f.date)>=today).sort((a,b)=>day(a.date).localeCompare(day(b.date))):[];
    function load(k){
      try{const x=k===key?vault.get():y.loadJson(k,[]);if(x===null)return [];return Array.isArray(x)?x:null}catch(_){return null}
    }
    const rows=active?load(key):null, values=list(rows).filter(x=>safeNote(x,d));
    const notes=values.filter(x=>day(x.written)<=today).sort((a,b)=>day(b.date).localeCompare(day(a.date)));
    const available=!!(rows&&rows.length===notes.length&&rows.length<=120&&new Set(notes.map(id)).size===notes.length);
    const match=x=>oneNote(x,notes);
    const canEdit=x=>available&&ref(x).length<=96&&!!(norm(x.comp)||ref(x))&&future.filter(z=>id(x)===id(z)).length===1&&
      !notes.some(n=>(id(x)===id(n)||ref(x)&&ref(n)===ref(x))&&!sameGame(x,n));
    const earlier=(n,x)=>norm(n.opp)===norm(x.opp)&&day(n.date)<day(x.date)&&day(n.date)<today;
    const lastNote=x=>notes.find(n=>earlier(n,x)&&match(n)===n);
    function past(){
      if(!active)return [];
      const data=new Map();
      const log=list(load('yagobi.matchlog.'+d.career)).filter(x=>x.club===d.club);
      // One observation may be in both feeds. Conflicting rows are not evidence of a result.
      for(const feed of [log,list(d.recent)]){
        const seen=new Set();
        for(const x of feed){
          if(!valid(x)||day(x.date)>today||!validScore(x))continue;
          const k=id(x),prior=data.get(k);
          if(prior===null)continue;
          if(prior&&(!sameSide(prior,x)||+prior.gf!==+x.gf||+prior.ga!==+x.ga||ref(prior)&&ref(x)&&ref(prior)!==ref(x))){data.set(k,null);continue}
          data.set(k,{...x,home:x.home??prior?.home,matchId:ref(x)||ref(prior||{}),uncertain:seen.has(k)||!!prior?.uncertain});
          seen.add(k)
        }
      }
      return [...data.values()].filter(Boolean).sort((a,b)=>day(b.date).localeCompare(day(a.date)));
    }
    const meetings=(x,results=past())=>results.filter(n=>earlier(n,x)).slice(0,5);
    function save(x,note){
      if(!canEdit(x)||!valid(x)||!text(note)||day(x.date)<today)return false;
      try{
        const live=load(key);
        if(!live||JSON.stringify(live)!==JSON.stringify(rows))return false;
        const one={opp:text(x.opp),date:day(x.date),comp:text(x.comp),season:text(d.season),home:x.home,written:today,note:text(note).slice(0,180)};
        if(ref(x))one.matchId=ref(x);
        const out=values.filter(n=>id(n)!==id(x)&&!(ref(x)&&ref(n)===ref(x)));
        out.push(one);vault.put(out.slice(-120));return true;
      }catch(_){return false}
    }
    return {notes,match,lastNote,future,past,save,available,canEdit,meetings,id};
  }
  function inkFirst(d){
    const today=bookDay(d.gameDate);
    if(!today||!Array.isArray(d.next))return;
    let first,earliest='';
    for(const x of d.next){
      if(!scoped(x,d)||typeof x.opp!=='string'||!x.opp.trim())continue;
      const s=bookDay(x.date);
      if(s>=today&&(!first||s<earliest)){first=x;earliest=s}
    }
    return first
  }
  let rail=null,box=null,token='',css=null,memory=null;
  const theme=()=>/^claude-(classic|claret)$/.test(document.documentElement.dataset.uiskin);
  const allowed=d=>!!(d?.career&&d.club&&bookDay(d.gameDate)&&!d.archive&&!y.state.noClub&&y.state.view==='now'&&y.state.mode!=='report'&&theme()&&y.mods.rooms?.on()&&document.body.classList.contains("v6")&&!y.matchOn?.()&&!(d.liveMatch?.match?.live&&!d.liveMatch.match.done)&&!/[?&](overlay|mini|win|note)=/.test(location.search));
  function remove(){
    if(box){box.close();box.remove();box=null}
    rail?.remove();rail=null;token='';memory=null;css?.remove();css=null
  }
  function sheet(){
   if(css)return;
   css=document.createElement('style');
   css.textContent=`
#yInkBar,#yInkBook{--a:#ffc768;--m:#acbfcc;--bg:#191c20;--fg:#f6f1e6;--rule:#4b4940;color:var(--fg);font:600 14px/1.5 system-ui,sans-serif;background:var(--bg);border:1px solid var(--rule);text-align:left;box-sizing:border-box}
html[data-uiskin="claude-claret"] :is(#yInkBar,#yInkBook){--a:#ffaaa9;--m:#c2c9e0;--bg:#131d32;--rule:#4d495f}
html[data-theme="light"] :is(#yInkBar,#yInkBook){--bg:#fffaf0;--fg:#211c1a;--a:#84351f;--rule:#bea583;--m:#645141;color-scheme:light}
#yInkBar{display:flex;gap:1em;align-items:center;border-left:4px solid var(--a);padding:.55em 1em;width:100%;margin:0 0 .7em;cursor:pointer;min-height:3.1em}
#yInkBar:hover{border-color:var(--a)}
#yInkBar :is(b,span),#yInkBook strong{color:var(--a);flex:none}
#yInkBar em{min-width:0;max-width:26%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-style:normal}
#yInkBar small{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--m);font:inherit;text-align:left}
#yInkBook{margin:auto;width:min(630px,94vw);padding:22px;max-height:90vh;overflow:auto;box-shadow:0 26px 95px #0008;border-top:3px solid var(--a);border-radius:5px}
#yInkBook *{box-sizing:border-box}
#yInkBook::backdrop{background:#08090db3}
#yInkBook h3{margin:.3em 0;font-weight:700;line-height:1.4;font-size:24px;color:var(--fg);overflow-wrap:anywhere}
#yInkBook section{border-block:1px solid var(--rule);padding:.95em 0;margin:1em 0;overflow-wrap:anywhere}
#yInkBook p{font-size:16px;line-height:1.65;color:var(--fg);white-space:pre-wrap;margin:.4em 0 0}
#yInkBook .yiOther{border-top:1px dashed var(--rule);padding-top:.65em;margin-top:.65em;color:var(--m)}
#yInkBook :is(small,[role=status]){color:var(--m);font-size:14px}
#yInkBook textarea{color:var(--fg);background:var(--bg);width:100%;font:inherit;font-size:16px;line-height:1.55;border:1px solid var(--rule);padding:.7em;margin:.55em 0;resize:vertical;min-height:6em;max-height:26vh}
#yInkBook footer{display:flex;align-items:center;gap:1em;justify-content:flex-end;flex-wrap:wrap}
#yInkBook footer span{margin-right:auto}
#yInkBook button{font:inherit;background:transparent;color:var(--fg);border:1px solid var(--rule);padding:.6em 1.3em;border-radius:4px;cursor:pointer}
#yInkBook button[data-store]{background:var(--a);color:var(--bg)}
#yInkBar button{background:transparent;border:0;color:inherit;cursor:pointer;font:inherit;padding:.2em;white-space:nowrap}
#yInkBar .yb-open{display:flex;align-items:center;gap:1em;flex:1;min-width:0;overflow:hidden}
#yInkBar [data-club13]{color:var(--a);border-left:1px solid var(--rule);padding-left:1em}
#yInkBar [data-fold]{color:var(--m)}
#yInkBar.folded{min-height:0;padding:.12em .7em}
#yInkBar.folded :is(small,span){display:none}
@media(max-width:900px){#yInkBar .yb-open :is(small,span){display:none}#yInkBar em{max-width:55%}}
#yInkBar{border-radius:8px;box-shadow:0 5px 14px #0001;font-variant-numeric:tabular-nums}
#yInkBar .yb-open b::before{content:"03　";font:bold .93em monospace;opacity:.78}
#yInkBook{border-radius:13px;padding:clamp(15px,3vw,30px);width:min(720px,95vw)}
#yInkBook>strong{letter-spacing:.09em}
#yInkBook h3{letter-spacing:-.045em;font-size:clamp(26px,3vw,38px)}
#yInkBook .yiResults,#yInkBook .yiQuick{display:flex;gap:9px;margin:11px 0;flex-wrap:wrap}
#yInkBook .yiResults div{flex:1 1 106px;border-left:2px solid var(--a);padding:4px 10px;background:#8881}
#yInkBook .yiResults small{display:block;font-size:.88em;overflow-wrap:anywhere}
#yInkBook .yiQuick button{padding:.4em .7em;font-size:.94em}
#yInkBook .yiQuick button:hover{background:var(--a);color:var(--bg)}
#yInkBook .yiMeter{float:right;font-variant-numeric:tabular-nums;color:var(--m)}
#yInkBook textarea{border-radius:7px}

#yInkBar :focus-visible,#yInkBook :focus-visible{outline:3px solid var(--a);outline-offset:2px}`;
   document.head.append(css)
  }
  const sign=(d,n)=>JSON.stringify([document.documentElement.dataset.uiskin,d.club,d.career,d.gameDate,d.season,n.opp,n.comp,n.date,n.home,ref(n),d.recent?.length,d.recent?.[0]?.date,d.recent?.[0]?.gf,d.recent?.[0]?.ga]);
  function remember(book,n){
    const g=book.meetings(n)[0],note=book.match(g),other=note?null:book.lastNote(n);
    const place=x=>x.home===true?'홈':x.home===false?'원정':'';
    const label=x=>[bookDay(x.date).replace(/-/g,'.'),x.comp,place(x)].filter(Boolean).join(' · ');
    const score=g?[place(g),g.gf+'–'+g.ga,({W:'승',D:'무',L:'패'})[g.res]].filter(Boolean).join(' '):'';
    return {heading:g?'최근 맞대결　'+label(g)+'　'+g.gf+'–'+g.ga+' '+({W:'승',D:'무',L:'패'})[g.res]:'이전 메모',
      text:note?note.note:other?(g?'별도 메모 · ':'')+label(other)+'　'+other.note:'',
      short:g?'지난 '+score+' · '+bookDay(g.date).replace(/-/g,'.')+(note?'　'+note.note:''):other?label(other)+'　'+other.note:'',
      separate:!!(g&&other)}
  }
  function open(){
    if(box)return;
    const d=y.state.data;if(!allowed(d))return;
    const book=opponentBook(d),n=book.future[0];
    if(!n||sign(d,n)!==token){draw();return}
    const recall=remember(book,n),editable=book.canEdit(n);
    const dialog=box=document.createElement('dialog');
    dialog.id='yInkBook';dialog.setAttribute('aria-labelledby','yiOpp');
    dialog.innerHTML='<strong>MUKBIT　03　/　상대별 수첩</strong><h3 id="yiOpp"></h3><small></small><div class="yiResults" aria-label="지난 맞대결"></div><section><strong></strong><p></p></section><label for="yiText">이번 경기 메모</label><small class="yiMeter"></small><div class="yiQuick"></div><textarea rows="4" maxlength="180" id="yiText"></textarea><footer><span role="status"></span><button type="button" data-exit>닫기</button><button type="button" data-store>저장</button></footer>';
    const q=s=>dialog.querySelector(s);
    q('h3').textContent=n.opp;q('small').textContent=[n.date,n.comp,n.home?'홈':n.home===false?'원정':''].filter(Boolean).join('　·　');
    q('section strong').textContent=recall.heading;
    q('section').hidden=!recall.short;
    q('p').textContent=recall.text;q('p').hidden=!recall.text;
    if(recall.separate)q('p').className='yiOther';
    const input=q('textarea'),status=q('[role=status]');
    input.value=book.match(n)?.note||'';input.readOnly=!editable;
    const meet=book.meetings(n).filter(x=>!x.uncertain);
    const strip=q('.yiResults'),meter=q('.yiMeter');
    for(const x of meet){
      const a=document.createElement('div'),tag=document.createElement('b'),line=document.createElement('small');
      tag.textContent=x.gf+' – '+x.ga+' '+({W:'승',L:'패',D:'무'})[x.res];
      line.textContent=[bookDay(x.date),x.home===true?'홈':x.home===false?'원정':'',x.comp].filter(Boolean).join(' · ');
      a.append(tag,line);strip.append(a)
    }
    if(!meet.length)strip.textContent='확인된 지난 맞대결이 없습니다.';
    const count=()=>{meter.textContent=input.value.length+' / 180'};
    count();input.addEventListener('input',count);
    for(const label of ['측면 뒷공간','세컨드 볼','세트피스','전방 압박']){
      const b=document.createElement('button');b.type='button';b.textContent='+ '+label;b.disabled=!editable;
      b.onclick=()=>{
        const entry=(input.value&&!input.value.endsWith('\n')?'\n':'')+label+'　';
        if(input.value.length+entry.length>180){status.textContent='남은 글자 수를 확인하세요.';return}
        input.value+=entry;input.focus();count()
      };
      q('.yiQuick').append(b)
    }


    status.textContent=editable?'이 기기에만 저장해요.':'날짜, 일정 또는 메모를 확인할 수 없어 읽기만 가능해요.';
    q('[data-store]').hidden=!editable;
    q('[data-store]').onclick=()=>{
      const fresh=y.state.data;
      if(!allowed(fresh)||sign(fresh,opponentBook(fresh).future[0]||{})!==token){remove();return}
      if(!input.value.trim()){status.textContent='메모를 입력해 주세요.';return}
      if(!book.save(n,input.value)){status.textContent='저장 실패. 내용과 저장 공간을 확인해 주세요.';return}
      token='';dialog.close();draw()
    };
    q('[data-exit]').onclick=()=>dialog.close();
    dialog.onclose=()=>{dialog.remove();if(box===dialog)box=null};
    document.body.appendChild(dialog);dialog.showModal();input.focus()
  }
  function render(){
    const d=y.state.data,root=document.getElementById('view-now');
    if(!allowed(d)||!root)return remove();
    const nx=inkFirst(d);
    const k=sign(d,nx||{});
    if(k!==token||!rail){
      remove();sheet();token=k;
      memory=opponentBook(d);
      const now=nx&&memory.match(nx),summary=!nx?'':now?'이번 경기　'+now.note:remember(memory,nx).short;
      rail=document.createElement('section');rail.id='yInkBar';
      rail.innerHTML='<button type="button" class="yb-open"><b>상대별 수첩</b><em></em><small></small><span></span></button><button type="button" data-club13>구단 본부</button><button type="button" data-fold></button>';
      const first=rail.querySelector('.yb-open'),fold=rail.querySelector('[data-fold]');
      first.querySelector('em').textContent=nx?.opp||'예정된 경기 없음';
      first.querySelector('small').textContent=summary||(nx?'다음 맞대결에 볼 메모를 남겨 보세요.':'');
      first.querySelector('span').textContent=nx?(now&&memory.canEdit(nx)?'메모 수정 ↗':'수첩 열기 ↗'):'';
      first.disabled=!nx;first.onclick=open;
      function compact(v){rail.classList.toggle('folded',v);fold.textContent=v?'펼치기':'접기';fold.setAttribute('aria-expanded',String(!v))}
      compact(!!y.loadJson('yagobi.ink.fold',false));
      fold.onclick=()=>{const v=!rail.classList.contains('folded');compact(v);y.saveJson('yagobi.ink.fold',v)}
    }
    if(!rail.isConnected||rail.nextElementSibling!==root)root.before(rail)
  }
  function draw(){try{render()}catch(_){remove()}}
  function tick(d,ok){
    if(!ok||!allowed(d)){if(rail||box)remove();return}
    if(!rail?.isConnected||sign(d,inkFirst(d)||{})!==token)draw()
  }
  y.mods.inkBook={tick,active:()=>!!(rail||box)};
  if(theme()&&!y.matchOn?.())draw()
})();
