'use strict';
// R5: popup audit against the isolated loopback fixture only. The app.js response is
// instrumented in this browser context. Product files and real preferences are untouched.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {withCase}=require('./r2_mock.cjs'),F=require('./r5_fixture.cjs'),{scan}=require('./r5_audit.cjs');
const live=path.resolve(process.argv[2]),mode=process.argv[3]||'all',pick=process.argv[4],out=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'r5-pop-'));
const hook='window.YG.ftLook = feLook;';
function register({start,end,mid}){
  const d=state.data, p=d.squad[4], team=d.table[2].team;
  const g=d.recent[0]||{date:d.gameDate,opp:team,home:true,league:true,comp:'리그',gf:2,ga:1,res:'W'};
  const ng=d.next[0]||{date:d.gameDate,opp:team,home:true,comp:'리그'};
  const prior={...d,recent:[g]}, forthcoming={...d,next:[ng]},history=d.recent.length?d:mid;
  const senior={...d,legends:[{id:p.id,name:p.name,list:[{s:"2026/27",a:30,g:10,x:4,r:7}]}]};
  const over={...g,comp:'가상컵 결승',date:d.gameDate};
  const move={id:p.id,name:p.name,age:23,pos:p.pos,club:team,fee:'£7M',mid:10000000,lo:9000000,hi:11000000,ratio:0.7,date:d.gameDate,key:'fair'};
  const report={id:'window-audit',club:d.club,name:'여름',closedAt:d.gameDate,grade:['A','좋은 거래'],board:'정해진 예산 안에서 필요한 자리를 채웠어요.',buys:[move],sells:[],votes:{}};
  const item={name:'첫 승리',title:'첫 승리',detail:'가상 구단 첫 승리',tier:'gold',view:'ach',cicon:'🏅'};
  const cards=()=>{
    const s={list:[],packs:['qa'],seen:{},rt:{}};
    s.list.push({k:'qa',t:'midweek',n:p.name,id:p.id,pos:'ST',club:d.club,sea:d.season,date:d.gameDate,ovr:82,st:[80,86,74,70,80,75],note:'가상 경기'});
    saveJson(cardsKey(d),s);return s;
  };
  function flush(box){
    const x=celebrateQueue.splice(0).find(v=>v.custom);
    if(x&&!x.custom.isConnected)showCelebration(x);
    else if(box&&!box.isConnected)showCelebration({custom:box});
  }
  const later=ms=>new Promise(r=>setTimeout(r,ms));
  const cases=[], add=(id,label,sel,open,mods='',after)=>cases.push({id,label,sel,open,mods,after});
  const mod=(id,label,sel,k,fn)=>add(id,label,sel,()=>fn(YG.mods[k]),k);
  add('level','레벨','.lv-ov',()=>openLevel({...d,level:{level:3,reached:2,ladder:['첫발','도약','성장'],progress:60,xp:'600 XP',next:'400 XP 남음'}}));
  add('state','선수 상태','.sqs-ov',()=>openState('out'),'sqstate');
  add('preview','경기 미리 보기','.pvx-ov',()=>openPreview(forthcoming));
  add('player','선수 서랍','#drawer',()=>openPlayer(p),'',()=>closePlayer());
  add('league','리그 선수','#drawer',()=>{const old=d.stats;d.stats={league:[{title:'득점',rows:[{name:p.name,team,text:'4'}]}]};try{openLeaguePlayer(p.name,team)}finally{d.stats=old}},'',()=>closePlayer());
  add('patch','패치 노트','.pn-ov',()=>openWhatsNew(),'notes');
  add('settings','설정','.st-ov,.ns-ov',()=>openNotiSettings(),'stprefs');
  add('keys','바로 가기 키','.kh-ov',()=>openKeysHelp(),'sttools');
  add('backup','백업 안내','.diag-ov',()=>openBackup(),'sttools');
  add('uninstall','삭제 안내','.diag-ov',()=>openUninstall(),'sttools');
  add('feedback','오류 신고','.fb-pop',()=>openDiag(),'feedback');
  const paperData=prior;
  add('paper','경기 신문','.pp-ov',()=>{state.data=paperData;openPaper(paperData,g)},'olcol oltoon outlets paper',()=>{state.data=d});
  add('menu','메뉴 편집','.mn-ov',()=>openMenuEdit());
  add('facepack','페이스팩 안내','.fp-ov',()=>openFacePack(),'facepack');
  add('help','도움말','.hp-ov',()=>openHelp(),'help');
  add('rewind','시즌 리와인드','.rw-ov',()=>openRewind(d));
  add('bigmatch','빅매치 특집','.bm-ov',()=>openBigMatch({...d,next:[over]}));
  add('review','시즌 결산','.sr-ov',()=>openSeasonReview(d,'live'));
  add('coach','비서 설정','.co-ov',()=>openCoachSettings());
  add('chat','비서 대화','.cc-ov',()=>openCoachChat());
  add('month','이달의 결산','.mon-ov',()=>openMonthPopup(d,d.gameDate.slice(0,7),()=>{}));
  add('themes','빠른 테마','#thqPop',()=>thqOpen(document.querySelector('#thqBtn')||document.body));
  add('scout','스카우트','.sc-ov',()=>scOpen(scModel(d).all[0].key));
  add('intake','유소년 입단','.intake-ov',()=>showIntake({...d,youth:{players:d.squad.slice(0,12).map((v,i)=>({...v,age:16,track:{joined:d.gameDate},score:i+70}))}}));
  add('card','선수 카드','.yc-ov',()=>{cards();openCard(d,'qa')});
  add('pack','카드 팩','.packpop',()=>{cards();packPopup(d,true);flush();document.querySelector('.packpop .pkx')?.click()});
  add('toast','작은 알림','#toasts .toast',()=>toast('🔔','가상 경기','시즌 첫 승리',false,true));
  add('moment','올해의 순간','.mompop',()=>{const s=cards();s.momq='k';s.mom={k:{sea:d.season,list:s.list}};saveJson(cardsKey(d),s);momReveal(d);flush()});
  add('legacy','선수 발자취','.lgp-ov',()=>lgOpen(senior,lgAll(senior)[0].k));
  add('lab','데이터 카드','.lab-ov',()=>labOpenCard({...g,id:'qa',kind:'mine',kick:g.date}),'labcard');
  for(const [id,label,cicon] of [['ach','업적','🏅'],['trophy','우승','🏆'],['challenge','챌린지','🎯']]){
    add(id,label,'body>.celebrate',()=>showCelebration({...item,cicon,view:id,name:label}));
  }
  add('many','복수 달성','.celebrate',()=>celebrateMany([item,{...item,name:'연승'}]));
  add('summary','경기 뒤 소식','.pmsum',()=>pmsOpen([item,{...item,name:'연승'}]));
  add('match','경기 결과','.matchres',()=>flush(matchCard(d,d,g)),'ftflow ftcard');
  add('update','새 버전 확인','#updateBox',()=>showUpdate({version:'7.0.0',notes:'화면 조정'}));
  mod('aihelp','AI 도움말','.ah-ov','aihelp',m=>m.open('연결이 끊어졌습니다'));
  mod('aisetup','AI 설정','.as-ov','aisetup',m=>m.open());
  mod('board','보드','#bdOv','board',m=>m.open({}));
  mod('career','커리어','.ct-ov','career',m=>m.open(senior,lgAll(senior)[0].k));
  mod('cidpick','예전 기록 없음','#cpk','cidpick',m=>m.open(d));
  mod('film','시즌 영상','.fm-ov','film',m=>m.open(d));
  mod('find','통합 검색','.yf-ov','find',m=>m.open(p.name));
  add('funv','지난 오늘','#yz-td-ov',()=>{const old=YG.recordMatches;YG.recordMatches=()=>[{...g,date:String(+d.gameDate.slice(0,4)-1)+d.gameDate.slice(4),club:d.club}];try{YG.mods.funv.tdPop(d,'')}finally{YG.recordMatches=old}},'fun funv');
  mod('goalbook','골 모음','.gb-ov','goalbook',m=>{saveJson(careerKey(d,'gshot'),[{n:'fixture.png',d:'2027-06-01',h:d.club,a:team,opp:g.opp,m:45,w:p.name,side:'h',hs:1,as:0}]);m.open(d,'fixture.png')});
  add('goalhall','골 극장','.gb-ov',()=>YG.mods.goalhall.open(d),'goalbook goalhall');
  mod('goalclip','골 다시 보기','.gc-ov','goalclip',m=>m.fromReport({mk:'qa',date:g.date,mine:true,side:'h',hs:1,as:0,clip:{f:[[0,'555501255551026666'],[250,'655501255551026666']],pal:['123456ffffff','abcdef000000']}},{date:g.date,home:d.club,away:g.opp},{who:p.name,min:45}));
  mod('crisis','위기 알림','#crOv','halftime',m=>m.crisis({minute:45}));
  mod('insight','상대 분석','.in-ov','insight',m=>m.open(d,team));
  add('back','지난 이야기','.celebrate',()=>YG.mods.lastplay.show(d,5,'2027-05-01',()=>{}),'recq memo lastplay');
  add('program','매치데이 프로그램','#md-prog',()=>YG.mday.program(forthcoming),'matchday mdposter');
  mod('mvp','최우수 선수','.mv-ov','mvpclip',m=>pages(async x=>{const kit=await x.rvFilmKit(d);kit.show(await kit.film(d,p),()=>{})}));
  add('phone','사무실 전화','#ofPhone',()=>{YG.mods.office.phone(false);YG.mods.office.phone(true)},'office-core office phone',()=>YG.mods.office.phone(false));
  mod('news','신문','.np-ov','paper',m=>m.open(forthcoming));
  mod('pitch','전술판','#ypitch','pitch',m=>m.open(d));
  mod('plugins','확장 기능','.pc-ov','plugins',m=>m.open());
  mod('poster','이적 포스터','#ypo','poster',m=>m.open(d,move,[move],{}));
  mod('prevfilm','지난 이야기 영상','.pvf-ov','prevfilm',m=>m.show(history,5,()=>{}));
  mod('prs','시즌 프리뷰','.celebrate:has(.prs-popc)','prs',m=>{m.seed(start);m.popup(start);flush()});
  mod('recappost','결산 포스터','#yg-rpost','recappost',m=>m.open(d));
  mod('recshow','결산 재생','.rs-ov','recshow',m=>m.play(d,0));
  mod('roundrev','라운드 결산','.rr-ov','roundrev',m=>m.open(prior));
  mod('weather','날씨','.sp-ov','season',m=>m.openWx(history));
  mod('flow','시즌 흐름','.sp-ov','season',m=>m.openFlow({...d,chart:{teams:12,length:28,rounds:[{round:1,pos:2},{round:2,pos:3}]}}));
  add('seasonone','한 명씩 보기','dialog[open]',()=>pages(x=>x.oneTest(history)),'seasondata seasonone');
  mod('story','시즌 이야기','.sy-ov','seasonstory',()=>pages(x=>x.storyOpen(end)));
  mod('opening','시즌 오프닝','.sty-ov','seasontale',m=>m.opening(forthcoming,()=>{}));
  mod('episodes','회차 목록','.sty-ov','seasontale',m=>m.list(d));
  mod('credits','시즌 크레디트','.sty-ov','seasontale',m=>m.credits(d));
  mod('share','공유 미리 보기','.ysh-ov','share',m=>m.open(d,g,{}));
  mod('shop','상점','#ys2','fanchat',()=>YG.shop.open(''));
  mod('booth','상점 중계석','#ys2','fanchat',()=>YG.shop.open('ovchat:booth'));
  mod('coin','코인 장부','#ycl-ov','ycoinlog',m=>m.open());
  mod('window','이적시장 결산','.twx-ov','winreport',m=>{YG.wr.save(d,{[report.id]:report});m.open(d,report)});
  function pages(action){return new Promise((res,rej)=>seasonPages(x=>{try{res(action(x))}catch(e){rej(e)}},rej))}
  add('ovck','오버레이 편집','.ovs',()=>YG.mods.ovck.toggleMc(),'ovck ovstudio',()=>YG.mods.ovck.close());
  add('coachline','비서의 한마디','.cs-ov',()=>{const t=document.createElement('div');t.className='co-strip';t.innerHTML='<div class="cs-lines">새 소식</div>';document.body.append(t);t.firstChild.click();t.remove()});
  add('scoutbrief','스카우트 브리핑','.scb-ov',()=>{const old=aiState.status;aiState.status={answers:{['scout:'+scoutKey(d)]:{text:'상대 수비 간격을 살펴보세요.'}}};try{scoutBriefPopup(d)}finally{aiState.status=old}});
  add('whynot','연결 진단','.whn-ov',()=>YGWhy.open({fm:true},'7.0.0',{}),'whynot');
  add('labpick','데이터 카드 선택','.lp-ov',()=>labPickPopup(history));
  add('switch','화면 전환 진단','.dg-ov',()=>stPrefs(m=>m.openSwitchDiag()),'stprefs');
  add('alarm','알림함','#yqAl',()=>{YG.mods.qol.tick(d);YG.qol.alarm()},'qol');
  mod('potm','이달의 선수','.pm-dialog','potm',m=>m.openPoster(d,{ym:d.gameDate.slice(0,7),club:d.club,win:{n:p.name,pos:'ST',c:5,g:2,a:3,r:7.8,wins:3}},true));
  mod('pledge','시즌 공약','#pl-ov','pledge',m=>{m.tick(d);m.popOpen(d)});
  mod('ht','하프타임','#htOv','halftime',m=>m.open());
  add('session','오늘 한 판 요약','#yqSess',()=>{YG.mods.qol.tick(d);YG.qol.session()},'qol');
  add('zoom','배율','#zmPop',()=>document.querySelector('#zmBtn').click(),'zoom');
  mod('print','카드 인쇄','.d10p-ov','desk10',m=>{const s=cards();m.printOpen(d,s,{CARD_T,list:s.list,cardHtml})});
  mod('space','저장 공간','#stSpace','sttools',m=>m.storage());
  mod('layout','애드온 배치','#yg-addon-layout','addonlayout',m=>m.open({key:'r5a',club:d.club,current:()=>true}));
  mod('builder','맞춤 알림','#yg-addon-alerts','addonbuilder',m=>m.open({key:'r5b',club:d.club,current:()=>true,caption:()=>true,toast:()=>true}));
  mod('club13','구단 본부','#y13','club13',m=>m.open('hero'));
  add('toon','에펨툰 네 컷','#yg-toon4',()=>YG.toon4.open({d,club:d.club,title:'새 경기',text:'가상 경기 한 줄'},document.body),'oltoon4');
  add('bookshare','결산 이미지 공유','#yb-share-panel',()=>pages(x=>x.openBookShare()),'seasonpages');
  add('da','다음 경기 맞대결','.da-match',()=>pages(x=>{const bt=document.createElement('button');bt.dataset.daGame='0';const old=state.data;try{state.data=forthcoming;x.daAction(document.body,bt)}finally{state.data=old}}),'seasonpages');
  add('merit','시즌 평가 상세','.merit-dialog',()=>pages(x=>x.meritTest({...p,loan:true,club:team,group:'수비',score:76,grade:'B',parts:[{label:'출전',value:8,max:10}]})),'seasonpages');
  add('matched','예전 기록 선택','#cpk',()=>YG.mods.cidpick.draw(d,[{id:'한솔시티|구단',club:d.club,day:d.gameDate,n:81,own:2,bal:165000000},{id:'한솔시티-시즌2|구단',club:d.club,day:d.gameDate,n:12,cur:true,bal:2540000}],false),'cidpick');
  add('shop-confirm','상점 사용 범위 확인','.ys2-veil',async()=>{YG.shop.open('');await later(60);YG.shop.shop2.askMode()},'fanchat shop2',()=>YG.shop.shop2.close());
  for(const [id,label,btn,sel] of [['preset','알림 일괄 변경','[data-nsall=off]','.ns-diff'],['reset','설정 초기화','[data-sv-reset]','.sv2-resetBox']]){
    add(id,label,sel,async()=>{openNotiSettings('noti');await later(60);document.querySelector('.st-ov '+btn)?.click()},'stprefs setv2',()=>document.querySelector('.st-ov .tw-x')?.click());
  }
  add('ailv','자동 작성 변경 확인','.as-change',async()=>{YG.mods.aisetup.open(null,'usage');await later(160);for(let i=0;i<12&&!document.querySelector('.as-ov [data-as-plan]');i++)await later(40);document.querySelector('.as-ov [data-as-plan]')?.click()},'aisetup',()=>document.querySelector('.as-ov .tw-x')?.click());
  add('bye','떠나는 선수에게','.sty-ov',()=>YG.mods.seasontale.byeTest(d,p),'seasontale');
  for(const [k,label] of [['goal','골'],['paper','신문'],['round','라운드'],['next','다음 경기']]){
    let prior;
    add('ft-'+k,'경기 뒤 '+label,'.matchres',async()=>{
      const t={...d,table:d.table.map((x,i)=>({...x,mine:i===0})),formAllComps:true,recent:[g,...d.recent.slice(1)],next:[ng]};
      t.roundFx=[];
      for(let i=0;i+1<t.table.length;i+=2)t.roundFx.push({d:g.date,h:t.table[i].team,a:t.table[i+1].team,hs:1,as:0,r:true});
      prior=state.data;state.data=t;
      const b=matchCard(t,t,g);flush(b);
      if(k==='goal'){
        b._ffl.goals=[{full:p.name,who:p.name,min:21,home:true,hs:1,as:0}];
        YG.mods.ftflow._.go(b,'res');
      }
      const entry=b.querySelector('.ffl nav [data-ffl="'+k+'"]');
      if(!entry)throw Error('탭이 나타나지 않음');
      entry.click();await later(45);
      if(!b.querySelector('.ffl-st.is-'+k))throw Error('탭 전환 안 됨');
    },'ftflow ftcard goalbook goalclip goalhall',()=>{if(prior)state.data=prior});
  }
  if(document.documentElement.dataset.uiskin==='claude-classic')add('ink','먹빛 상대 수첩','#yInkBook',()=>{try{state.data=forthcoming;YG.mods.inkBook.tick(forthcoming,true);YG.mods.inkBook.open()}finally{state.data=d}},'ink-book');
  if(document.documentElement.dataset.uiskin==='pixel-town'){
    for(const [id,label,sel] of [['city','도시','#ptCities'],['honours','도시 명예','#ptCities'],['world','세계','#ptWorldBook'],['face-style','초상화 설정','#ptPortraits'],['coins','코인','#ptCoins'],['mini-shop','미니 상점','#ptCoins'],['centre','구단 본부','#y13'],['sm','마을 이야기','#sm127Panel'],['press','가판대','#ptPressDesk']]){
      add('pt-'+id,'픽셀 '+label,sel,()=>{if(id==='press'){state.data=prior;saveJson('yagobi.kiosk',{id:[g.date,g.opp,g.gf+'-'+g.ga,d.club].join('|'),big:{k:'city',n:'시티',h:'오늘의 경기'}})}window.__r5pixel(id)},id==='centre'?'townhub':'',()=>{state.data=d;if(id==='sm')state.data.youth=window.__r5oldYouth});
    }
  }
  window.__r5scKey=()=>scModel(d).all[0].key;
  window.__r5pack=()=>{packPopup(d,true);flush()};
  window.__r5duo=(x,g)=>{const box=matchCard(d,d,g);celebrateQueue.length=0;pmsOpen([{custom:box,gd:g.date,lab:'경기 결과'},x])};
  const oldCount=cases.length;
  additional({d,p,g,item,cards,add,mod,scAiShow,mcCardOpen,state,careerKey,saveJson});
  window.__r5cases=cases;
  window.__r5reset=()=>{celebrateQueue.length=0;celebrating=false;celebOpen=0;state.pmHeld=null;PMS=null;};
  return cases.map(({id,label,sel,mods},i)=>({id,label,sel,mods,extra:i>=oldCount}));
}
const extraRetry=new Set(['board','level','club13','toast','player','league','month','ink','ht','paper','goalbook','goalhall','goalclip','pack','ovck','alarm','session','ailv','story','phone','pt-sm','pt-coins','pt-mini-shop','pt-press']);
async function openCase(id){
  const c=window.__r5cases.find(x=>x.id===id);
  document.querySelectorAll('.celebrate').forEach(e=>e.remove());
  const before=new Set(document.body.children);
  const visible=e=>e?.isConnected&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0&&!e.hidden&&!e.classList.contains('out')&&getComputedStyle(e).visibility!=='hidden';
  const describe=n=>n.tagName.toLowerCase()+(n.id?'#'+n.id:'')+(n.className?' .'+String(n.className).split(' ').join('.'):'');
  window.__r5reset();
  if(document.body.matches('.hs-celeb,.hs-pack'))await new Promise(r=>requestAnimationFrame(r));
  for(const m of c.mods.split(' ').filter(Boolean))if(!YG.mods[m]){
    await new Promise((res,rej)=>YG.loadMod(m,res,()=>setTimeout(()=>YG.loadMod(m,res,()=>rej(Error('module '+m))),120)));
  }
  await c.open();
  const select=()=>id==='toon'?document.querySelector(c.sel)?.shadowRoot?.querySelector('dialog[open]'):Array.from(document.querySelectorAll(c.sel)).filter(visible).pop();
  for(let k=0;k<(id==='story'||id==='toast'?50:12)&&!select();k++)await new Promise(r=>setTimeout(r,45));
  const root=select(),news=[...document.body.children].filter(n=>!before.has(n)&&visible(n)).map(describe);
  if(!root)return {status:'missing',news,found:[...document.querySelectorAll(c.sel)].map(e=>[describe(e),getComputedStyle(e).display,e.offsetWidth,e.offsetHeight])};
  if(id==='pack'){root.querySelector('.pkx')?.click();for(let i=0;i<14&&root.querySelector('.pkx');i++)await new Promise(r=>setTimeout(r,45));}
  if(id==='paper')for(let k=0;k<12&&root.innerText.trim().length<26;k++)await new Promise(r=>setTimeout(r,60));
  root.dataset.r5pop=id;
  root.getBoundingClientRect();
  window.__r5root=root;
  root.getAnimations({subtree:true}).filter(a=>a.effect.getComputedTiming().iterations===1&&a.effect.getComputedTiming().endTime<=1200).forEach(a=>{try{a.finish()}catch{}});
  return {status:'shown',root:describe(root),news,preview:root.innerText?.slice(0,70),ft:[...root.querySelectorAll('.ffl nav button')].map(b=>b.dataset.ffl)};
}
function dismiss(){
  const root=window.__r5root;
  if(!root)return {state:'n/a'};
  const probe=[];
  for(const el of root.querySelectorAll('details:not([open])>summary,[role=tab][aria-selected=false]')){
    if(!el.offsetWidth||!el.offsetHeight||el.disabled||!el.isConnected||probe.length>1||el.closest('a,[download],form'))continue;
    const s=el.textContent.trim().slice(0,35);
    if(!s||/저장|구매|초기화|취소|닫기|보내기|적용|설정|삭제/.test(s))continue;
    const details=el.localName==='summary',before=root.innerText;
    el.click();
    const changed=details?el.parentElement?.open:el.ariaSelected==='true'||before!==root.innerText;
    probe.push([s,!!changed]);
    if(details&&changed&&el.isConnected)el.click();
  }
  const candidates=[...root.querySelectorAll('button,[role="button"],a,[data-close],.x,.close,.cb-x')].filter(b=>b.offsetWidth&&b.offsetHeight&&!b.disabled);
  if(root.matches('.sn-ov,.pkx')){
    root.click();return {state:'clicked',text:'연출 건너뛰기',probe};
  }
  const close=candidates.find(b=>b.matches('.tw-x,.cb-x,[data-close],.x,.close,[aria-label*="닫기"],[title*="닫기"]')||/^(닫기|닫기 [×✕✖]|모두 닫기|나중에|취소|알겠어요|그만 보기|건너뛰기|[×✕✖✗❌])$/.test(b.textContent.trim()));
  const buttons=candidates.slice(0,8).map(b=>b.textContent.trim().slice(0,10)+' '+b.className);
  if(!close)return {state:'none',buttons,probe};
  if(close.getBoundingClientRect().bottom>innerHeight||close.getBoundingClientRect().top<0)close.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  const r=close.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const point=document.elementFromPoint(x,y),hit=close.contains(point),behind=point?.id||point?.className||point?.tagName;
  close.click();
  return {state:'clicked',hit,behind,probe,at:[Math.round(x),Math.round(y)],sel:close.id||close.className,text:close.textContent.trim().slice(0,20)};
}
function cleanup(id){
  const c=window.__r5cases.find(x=>x.id===id),root=window.__r5root;
  const closed=!root?.isConnected||root.hidden||root.classList.contains('out')||!root.offsetWidth||getComputedStyle(root).visibility==='hidden';
  if(c.after)c.after();
  if(root?.matches('dialog[open]'))root.close();
  if(root){
    delete root.dataset.r5pop;
    if(root.isConnected&&!closed&&!['drawer','updateBox','thqPop','ys2','ofPhone'].includes(root.id))root.remove();
    if(root.isConnected&&!closed&&['updateBox','thqPop'].includes(root.id))root.hidden=true;
  }
  window.__r5root=null;
  return closed;
}
const scanShadow=Function('return ('+scan.toString().replace("document.querySelector(selector||'body')","document.querySelector('#yg-toon4').shadowRoot.querySelector(selector)")+')')();
async function audit(ctx,url,skin,width,phase){
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(String(e.message).slice(0,160)));
  await F.setup(page,skin);
  await page.addInitScript(()=>{HTMLMediaElement.prototype.play=async()=>{};window.AudioContext=window.webkitAudioContext=undefined});
  const raw=fs.readFileSync(path.join(live,'app.js'),'utf8');
  if(!raw.includes(hook))throw Error('test anchor not found');
  await page.route(u=>u.origin===url&&u.pathname==='/app.js',r=>r.fulfill({contentType:'application/javascript',body:raw.replace(hook,()=>hook+'window.__r5register='+register.toString().replace('additional({',()=> '('+require('./r5_pop_more.cjs').additional.toString()+')({')+';')}));
  // Only in-memory exports of existing popup functions, with a synthetic preview.
  const extra=require('./r5_pop_more.cjs');
  const hooks={...extra.hooks,
    seasonpages:['return { rvForFm, storyOpen,','return {oneTest(S){rvLookS=S;window.YG.mods.seasonone(rvKitTools(()=>{})).open(S,rvLookNow())},daAction,meritTest(p){const old=state.rvSeason,c=meritCache;const v=document.createElement("div");v.innerHTML="<button class=merit-active data-merit-id=loan></button>";try{state.rvSeason="live";meritCache={key:meritKey(state.data),data:{ids:new Map([["loan",p]])}};meritClick(v,{target:v.firstChild})}finally{state.rvSeason=old;meritCache=c}}, rvFilmKit,openSeasonOne,rvForFm, storyOpen,'],
    shop2:['S.shop2={open:mount','S.shop2={askMode:switchMode,open:mount'],
    cidpick:['Y.mods.cidpick = {','Y.mods.cidpick = {draw,'],
    'ink-book':['y.mods.inkBook={tick','y.mods.inkBook={open,tick'],
    'pixel-town':['const coins=coinStudio(Y);',`const coins=coinStudio(Y);
      window.__r5pixel=k=>{
        if(body.dataset.pt!=='map'){overview=false;go('now');draw()}
        const t=by('ptMenuButton')||by('ycenter')||document.body;
        if(k==='press'){stand.sync(S.data,'map',false);stand.open()}
        if(k==='city'||k==='honours')city.open(t,k==='honours');
        if(k==='world')world.open('check',t);
        if(k==='centre')centre.open('town',()=>{});
        if(k==='face-style')places.configure(t);
        if(k==='coins'||k==='mini-shop')coins.open(k==='coins'?'A':'M',t);
        if(k==='sm'){window.__r5oldYouth=S.data.youth;S.data.youth={...(window.__r5oldYouth||{}),intakeDays:2};season127.sync(S.data,'map',false,false);season127.link11(season127.list11()[0]?.[0],'',by('ycenter'))}
      };`],
    seasontale:['Y.mods.seasontale = {','Y.mods.seasontale = {byeTest(d,p){const original=LG.lgAll;try{LG.lgAll=()=>[{n:p.name,id:p.id,seasons:[d.season],rows:{[d.season]:[104,20,4]},apps:104,goals:20,trophies:[]}];open(byeCard(d,{player:p.name,id:p.id,club:d.table[1].team,date:d.gameDate}),"떠나는 선수에게")}finally{LG.lgAll=original}},'],
    potm:['Y.mods.potm = {','Y.mods.potm = { openPoster,'],
    pledge:['Y.mods.pledge = {','Y.mods.pledge = { popOpen,'],
    prs:['Y.mods.prs = {','Y.mods.prs = { seed(d){PV.k=(d.career||d.club||"")+"|"+yearOf(d);PV.j={ok:true,y:yearOf(d),media:d.table.map((t,i)=>({team:t.team,pos:i+1}))}},']
  };
  for(const [k,a] of Object.entries(hooks)){
    const pathname='/mod-'+k+'.js';
    if(!fs.existsSync(path.join(live,pathname.slice(1))))continue;
    await page.route(u=>u.origin===url&&u.pathname===pathname,r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync(path.join(live,pathname.slice(1)),'utf8').replace(...a)}));
  }
  try{
    if(skin==='pixel-town'&&process.env.YG_POP_CSS){
      const style=fs.readFileSync(process.env.YG_POP_CSS,'utf8');
      await page.route(u=>u.origin===url&&u.pathname==='/v6-uiskin-pixel-town.css',r=>r.fulfill({contentType:'text/css',body:style}));
    }
    await page.goto(url);
    await F.ready(page,skin);
    const cases=await page.evaluate(d=>window.__r5register(d),{start:F.data('start'),end:F.data('end'),mid:F.data('mid')});
    for(const c of cases){
      if(mode==='extra'&&!c.extra&&!extraRetry.has(c.id))continue;
      if(pick&&!pick.split(',').includes(c.id))continue;
      const rec={phase,skin,width,...c};
      try{
        const absent=c.mods.split(' ').find(k=>k&&!fs.existsSync(path.join(live,'mod-'+k+'.js')));
        if(absent){rec.status='absent';rec.file=absent;fs.appendFileSync(path.join(out,'pop.jsonl'),JSON.stringify(rec)+'\n');continue;}
        if(c.id==='mvp')await page.emulateMedia({reducedMotion:'no-preference'});
        Object.assign(rec,await page.evaluate(openCase,c.id));
        if(mode==='reach'&&c.id==='toast')rec.context=await page.evaluate(extra.visibleLayers);
        if(rec.status==='shown'){
          if(mode==='shots'||['paper','update','matched'].includes(c.id))await page.waitForTimeout(50);
          rec.result=await page.evaluate(c.id==='toon'?scanShadow:scan,{selector:'[data-r5pop]',limit:3});
          if(mode==='shots')await page.screenshot({path:path.join(out,c.id+'-'+skin+'-'+width+'-'+phase+'.png')});
          if(mode==='reach')rec.actions=await extra.reach(page,c.id,path.join(out,c.id+'-reach.png'));
          rec.close=c.id==='fmoff'?{state:'markup'}:await page.evaluate(dismiss);
          if(rec.close.state==='none'){if(['mcman','continue'].includes(c.id))await page.evaluate(()=>document.body.click());else await page.keyboard.press('Escape');if(c.id==='find')await page.keyboard.press('Escape');}
        }
      }catch(e){rec.status='error';rec.err=e.message.slice(0,250)}
      const closed=await page.evaluate(cleanup,c.id);
      if(c.id==='mvp')await page.emulateMedia({reducedMotion:'reduce'});
      if(rec.close)rec.close.closed=closed;
      if(errors.length)rec.errors=errors.splice(0);
      fs.appendFileSync(path.join(out,'pop.jsonl'),JSON.stringify(rec)+'\n');
    }
  }finally{await ctx.close()}
}
(async()=>{
  fs.writeFileSync(path.join(out,'pop.jsonl'),'');
  const full=mode==='all'||mode==='extra'||F.phases.includes(mode);
  for(const phase of ['all','extra'].includes(mode)?F.phases:[full?mode:process.argv[7]||'mid']){
    await withCase(live,async({ctl,context,url})=>{
      ctl(F.control(phase));
      for(const skin of full?F.skins:[process.argv[6]||F.skins[0]])for(const width of full?F.widths:[+(process.argv[5]||420)]){
        const ctx=await context({viewport:{width,height:F.height(width)},reducedMotion:'reduce'});
        await audit(ctx,url,skin,width,phase);
        console.log(phase,skin,width);
      }
    },{data:F.data(phase),timeout:600000});
  }
})().catch(e=>{console.error(e);process.exitCode=1});
