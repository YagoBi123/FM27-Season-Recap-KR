// full-card-v1 / one-story-v1: node dev/checks/cases/full_card_test.js <live dir>
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),L=process.argv[2]||'ai/SeasonRecapAI/live';
const src=f=>fs.readFileSync(L+'/'+f,'utf8'); let n=0; const ok=(v,t)=>{assert(v,t);console.log('ok',++n,t)};
const cleanName=s=>String(s??'').trim(), lastName=s=>cleanName(s).split(' ').pop();
const LEY='레이턴 오리엔트',CRY='크리스탈 팰리스',N='Manfred Ugalde',A='Casper Kristiansen';
const Y={mods:{},fjH:{cleanName,lastName,esc:s=>String(s),faceHtml:()=>'',loadJson:()=>null}};
const box={window:{YG:Y},localStorage:{getItem:()=>null,setItem(){}},document:{addEventListener(){},getElementById:()=>null},fetch:()=>Promise.resolve(),console,setTimeout};
box.window.window=box.window; vm.createContext(box); vm.runInContext(src('mod-fjcard.js'),box);
const M=Y.mods.fjcard;
function make(o){
  const me={name:N,id:9,no:10,goals:1,shots:o.sh,xg:o.xg,rating:o.r,passes:14,passesOk:11,km:5.6,keyPasses:1,cond:81};
  const match={live:true,date:'2029-08-18',home:CRY,away:LEY,hs:1,as:3,league:true,mineHome:false,hMen:[],aMen:[me],hInc:[],aInc:[{type:'1',time:"49'",p:N,p2:A}]};
  const d={club:LEY,season:'2029/30',gameDate:'2029-08-18',squad:[{name:N,id:9,goals:0,apps:o.rows?1:0,assists:0},{name:A,id:2,goals:0,apps:1,assists:0}],liveMatch:{match}};
  box.window.YG_COH=()=>({lgAll:()=>o.rows?[{n:N,id:9,apps:31,goals:12,rows:o.rows}]:[]}); Y.fjH.mcStore=()=>({list:o.arch||[]});
  const sh={mid:'2029-08-18|'+CRY+'|'+LEY,t:49,min:"49'",mean:'추가골',side:'a',home:CRY,away:LEY,hs:1,as:3,fjIn:{who:N,ast:A,tdy:1,tdyA:1,sh:o.sh,xg:o.xg,r:o.r,r0:o.r0,opp:CRY}},c={};
  M.data(d,sh,c); const card=M.goalModel(d,sh,c), html=M.labLease(card,d,sh,o.still).split('</style>')[1];
  return {card,html,d,sh,model:M.labModel(card,d,sh),kinds:[...html.matchAll(/data-[kx]="(\w+)"/g)].map(q=>q[1])};
}
let q=make({sh:0,xg:0,r:6.6,rows:{'2028/29':[31,12,4,7.12]}});
ok(q.kinds.length===3,'first goal of the season: three boxes'); ok(!/6\.6/.test(q.html),'a rating from before the goal stays off the card'); ok(q.html.includes('>'+N+'<'),'full name');
ok(!JSON.stringify(q.card).includes('"lab"'),'the FM packet is unchanged');
q=make({sh:0,xg:0,r:6.6}); ok(q.kinds.length===3&&!/지난 시즌|통산/.test(q.html),'no past known: his match so far, nothing invented');
q=make({sh:0,xg:0,r:6.6,arch:[{date:'2029-02-10',home:LEY,away:'X',mineHome:true,hInc:[{p:N,p2:A},{p:N,p2:'Z'}],aInc:[]}]}); ok(/Kristiansen 합작.*?2번째 골/.test(q.html),'same assister before: counted from filed matches');
// story-box-v1: which box suits which goal. The card is taken as the model gives it and its figures are set by hand.
let store={}; box.localStorage.getItem=k=>store[k]??null; box.localStorage.setItem=(k,v)=>{store[k]=v};
const story=(o={})=>{ const q=make({sh:0,xg:0,r:6.6}), c={...q.card}, total=o.total||8, today=o.today||1;
  c.wm=total; c.graphs=o.g||{}; c.rank={g:o.board||[]}; c.easy={...c.easy,up:o.up||0,rankLive:!!o.up,ribbon:'',matches:(o.form||[0,0,1,0,today]).map(g=>({g}))}; c.score={...c.score,min:o.min||"49'"};
  Object.defineProperty(c,'lab',{value:{club:0,clubApps:40,duo:0,run:0,vs:0,seasonA:0,record:{},ast:'',...o.lab}}); Object.assign(q.sh,{mid:'2029-08-18|'+(o.mid||'m1')}); Object.assign(q.d.squad[0],{goals:total-today,apps:20,...o.p});
  if (o.months) q.d.months=o.months.map(x=>({month:x[0],players:[{name:N,id:9,goals:x[1]}]}));
  if (o.aInc) q.d.liveMatch.match.aInc=o.aInc; if (o.hInc) q.d.liveMatch.match.hInc=o.hInc;
  Y.flPlace=(d,m,mh,us)=>o.place?{pos:us>=3?o.place[1]:o.place[0],mv:o.mv===undefined?1:o.mv,gap:1,rows:[]}:null; Y.mcLeagueMatch=()=>true;
  const html=M.glassLab(c,q.d,q.sh,true), all=M.glassLab(c,q.d,q.sh,true,true); return {html,all,of:k=>all.boxes.find(b=>b.kind===k),kinds:[...html.matchAll(/data-[kx]="(\w+)"/g)].map(q=>q[1])}; };
const J=x=>JSON.stringify(x);
q=story({place:[5,3]}); ok(q.kinds[0]==='place'&&/5 → 3위/.test(q.html),'the goal moved us in the table: that box first');
q=story({place:[5,3],mv:null}); ok(!q.of('place')&&!q.of('gap'),'no table yet: no place claimed'); q=story({place:[3,3]}); ok(!q.of('place')&&q.of('gap'),'same place: the gap instead');
store={}; q=story({lab:{club:50}}); ok(/50골 달성/.test(q.of('club').html)&&q.kinds[0]==='club','a round club total');
q=story({lab:{club:1,clubApps:1},total:1}); ok(q.of('debut')&&!q.of('club'),'debut goal'); q=story({lab:{record:{player:{wait:7}}}}); ok(/7경기 만의 골/.test(q.of('wait').html),'the first goal in seven');
q=story({g:{shots:1,onTarget:1,xg:.06}}); ok(/6%/.test(q.of('chance').html),'a hard chance: one shot, its own xG'); q=story({g:{shots:3,onTarget:2,xg:.3}}); ok(!q.of('chance'),'three shots: the sum is not this shot\'s chance');
q=story({p:{goals:7}}); ok(!q.all.boxes.some(b=>b.group==='S'),'filed goals do not add up: no season habits'); ok(q.kinds.length===3&&new Set(q.kinds).size===3,'always three different boxes');
const arch=Array.from({length:7},(_,i)=>({date:'2029-08-0'+(i+1),home:LEY,away:'X',mineHome:true,hs:2,as:i%2,hInc:[{type:'1',time:"70'",p:N},{type:'1',time:"80'",p:'Q'}],aInc:i%2?[{type:'1',time:"85'",p:'W'}]:[]}));
{ const c=make({sh:0,xg:0,r:6.6,arch}); c.card.wm=8; c.d.season='2029/30'; c.card.easy={...c.card.easy,matches:[{g:1}]};
  c.sh.mid='2029-08-18|h'; c.d.gameDate='2029-08-18'; const all=M.glassLab(c.card,c.d,c.sh,true,true).boxes, h=all.find(b=>b.kind==='half'); ok(h&&/8골 중 8골/.test(h.html)&&/7승/.test(all.find(b=>b.kind==='scored').html),'filed goals add up: when, where and with what result he scores'); }
// one big story
const three=[{type:'1',time:"12'",p:N},{type:'1',time:"30'",p:N},{type:'1',time:"49'",p:N,p2:A}], one=[{type:'1',time:"20'",p:'W'}];
q=story({mid:'h1',today:3,aInc:three,hInc:one}); ok(q.kinds.join()==='hat'&&/12′.*0 - 1.*30′.*1 - 2.*49′.*1 - 3/.test(q.html),'hat-trick: his minutes and the score after each'); ok(!/fl-m/.test(q.html),'his minutes only once');
q=story({mid:'h2',today:3,aInc:three,hInc:[]}); ok(!q.kinds.includes('hat')&&q.kinds.length===3,'a goal missing from the list: no false score line');
q=story({mid:'h3',total:9,lab:{record:{best:8}}}); ok(q.kinds.join()==='best','a personal record: one big story'); q=story({total:10,mid:'m2',lab:{record:{best:8}}}); ok(q.kinds.length===3,'the goal after it: boxes again');
q=story({up:2,mid:'m3',board:[{rk:'1',n:'A',v:12},{rk:'2',n:N,v:8,me:true},{rk:'3',n:'B',v:7}]}); ok(q.kinds.join()==='race','into the top three scorers');
q=story({mid:'m4',lab:{run:6},form:[1,1,1,1,1]}); ok(q.kinds.join()==='run','six in a row'); q=story({mid:'m5',lab:{run:7},form:[1,1,1,1,1]}); ok(q.kinds.length===3,'not the same big story at the next goal');
// story-box-v2: more kinds
{ Y.rivalOf=()=>({tier:'derby',name:'런던 더비'}); q=story({mid:'r1',lab:{vs:2}}); ok(/런던 더비/.test(q.of('derby').html)&&!q.of('vs'),'a derby takes the place of the plain opponent box');
  Y.rivalOf=()=>({tier:'area',name:'x'}); ok(!story({mid:'r2'}).of('derby'),'the same area only: no derby'); delete Y.rivalOf; }
q=story({mid:'k1',min:"3'"}); ok(/3분 만에 골/.test(q.of('kickoff').html),'three minutes in'); ok(!story({mid:'k2',min:"45+2'"}).of('kickoff'),'added time of the first half is not the second half');
const back={aInc:[{type:'1',time:"40'",p:'Q'},{type:'1',time:"44'",p:'Z'},{type:'1',time:"49'",p:N}]}; q=story({mid:'c1',...back,hInc:[{type:'1',time:"12'",p:'W'}]}); ok(q.kinds[0]!=='back'&&/오늘 3명째/.test(q.of('scorers').html),'one behind only: no comeback story');
q=story({mid:'c2',total:20,months:[['2029-08',5],['2029-09',8],['2029-10',6]]}); ok(q.kinds.join()==='ten'&&/3달/.test(q.html),'a round season figure: month by month'); ok(!story({mid:'c3',total:20,months:[['2029-08',5],['2029-09',8],['2029-10',5]]}).kinds.includes('ten'),'months that do not add up: no such story');
q=story({mid:'c4',lab:{club:50,seasons:[['27/28',22],['28/29',20],['올 시즌',8]]}}); ok(q.kinds.join()==='club50','fifty for the club: season by season'); ok(!story({mid:'c5',lab:{club:50,seasons:[['28/29',20],['올 시즌',8]]}}).kinds.includes('club50'),'seasons missing: the box instead');
// the same goal drawn again, and the next one
store={}; q=story({mid:'a',min:"62'"}); const was=J(q.kinds); q=story({mid:'a',min:"62'",g:{shots:2,onTarget:1,xg:.3}}); ok(J(q.kinds)===was&&/기대 득점/.test(q.html),'FM adds shots: same boxes, one line fuller');
q=story({mid:'b',min:"62'"}); ok(J(q.kinds)!==was,'the next goal: not the same three'); ok(JSON.parse(store['yagobi.fjbox']).length<=4,'the memory stays four goals long');
store={'yagobi.fjbox':'{bad'}; ok(story().kinds.length===3,'a broken memory does no harm');
const inf=src('mod-infm.js'), i=inf.indexOf('var SCORER_UP'), j=inf.indexOf('function scorerChatLook');
const cut=new Function('cn','ln','scorerMs',inf.slice(i,j)+';return {scorerUp,scorerSame,scorerCut}')(cleanName,lastName,()=>15000), now=Date.now();
const deck=[{key:'star',main:'Ugalde'},{key:'rank',main:'2위'}];
ok(cut.scorerCut(deck,now).length===2,'no goal card: board as it was'); cut.scorerUp(N);
ok(cut.scorerCut(deck,now).map(c=>c.key).join()==='rank','goal card up: his board card steps aside'); ok(cut.scorerCut([deck[0]],now).length===1,'never an empty board');
ok(cut.scorerCut(deck,now+14500).length===1,'still aside at 14.5 s'); ok(cut.scorerCut(deck,now+15500).length===2,'back after the goal card');
// story-box-v4: the fourteen of 12-25, each with its figure and without it
{ const notes={}; box.window.YG_COH=()=>({careerKey:(d,k)=>k,loadJson:(k,z)=>notes[k]||z,lgAll:()=>[]}); const day=(n,o)=>({date:'2029-07-'+String(n).padStart(2,'0'),comp:'리그',home:LEY,away:'팀'+n,mineHome:true,hs:1,as:0,hInc:[{type:'1',time:"50'",p:N}],aInc:[],...o});
  const S=(o,k)=>{ const q=make({sh:0,xg:0,r:6.6}); box.window.YG_COH=()=>({careerKey:(d,k)=>k,loadJson:(k,z)=>notes[k]||z}); const total=o.total||8, c={...q.card};
    c.wm=total; c.graphs=o.g||{}; c.rank={g:o.board||[]}; c.easy={...c.easy,how:"49′ · "+(o.how||'왼발'),matches:[{g:1}]}; Object.defineProperty(c,'lab',{value:{club:0,clubApps:40,duo:0,run:0,vs:0,seasonA:0,record:{},ast:'',...o.lab}}); q.sh.mid='2029-08-18|v4';
    Object.assign(q.d.squad[0],{goals:total-1,apps:20,...o.p}); Object.assign(q.d,o.d); Object.assign(q.d.liveMatch.match,o.m); if (o.men) q.d.squad.push(...o.men); Object.assign(q.d.liveMatch.match.aMen[0],o.live); Y.fjH.mcStore=()=>({list:o.arch||[]}); Y.mcLeagueMatch=()=>o.cup!==1; Y.flPlace=()=>null;
    const all=M.glassLab(c,q.d,q.sh,true,true); const hit=all.boxes.find(b=>b.kind===k)||all.wides.find(b=>b.kind===k); return hit?String(hit.html).replace(/<[^>]+>/g,' ').replace(/\s+/g,' '):''; };
  const has=(o,k,re,t)=>{ const h=S(o,k); ok(re.test(h),t+':'+h); }, no=(o,k,t)=>ok(!S(o,k),t), men=[...Array(9)].map((_,i)=>({name:'s'+i,id:70+i,pos:'MC',attrs:{Finishing:8,Heading:9}}));
  has({p:{foot:'오른발',footL:'약함'}},'foot',/왼발 로/,'the weak foot'); no({p:{foot:'왼발'}},'foot','his own foot'); no({p:{foot:'양발'}},'foot','two good feet'); no({p:{foot:'오른발',footL:'매우 강함'}},'foot','right-footed with a strong left'); no({},'foot','no foot known');
  has({how:'헤더',p:{attrs:{Heading:17,Finishing:8}},men},'attr',/헤딩 능력치 17 \/20 팀에서 1위/,'a header: heading'); no({p:{attrs:{Finishing:16}}},'attr','no team to set it against');
  const eleven=r=>[...Array(20)].map((_,i)=>({name:'h'+i,rating:r})); has({live:{rating:8.4},m:{hMen:eleven(7)}},'toprate',/8\.4 양 팀에서 1위/,'the best on the pitch'); no({live:{rating:8.4},m:{hMen:eleven(8.4)}},'toprate','level with another'); no({live:{rating:8.4}},'toprate','the other ratings unknown');
  const st=(xg,shots)=>({stats:{players:[{id:9,s:{xg,shots}}]}}); has({total:11,g:{shots:1,xg:.3},d:st(8.6,61)},'over',/기대 득점 8\.9 11 2골/,'more than expected'); has({total:11,d:st(7.6,61)},'over',/오늘 전 기대 득점 7\.6 10/,'no xG for this one yet: said so'); no({total:11,p:{goals:9},d:st(5,61)},'over','goals do not agree');
  has({total:11,g:{shots:1},d:st(0,61)},'rate',/18% 62번 중 11골/,'shots to goals'); no({total:5,d:st(1,12)},'rate','too few shots');
  const arch=[1,2,3,4,5,6,7].map(n=>day(n)), aw=(name,date)=>({awards:[{name,winner:N,date,detail:'리그 · 6월'}]}); has({arch,d:aw('이달의 선수','2029-07-05')},'potm',/6월 이달의 선수 4 골/,'goals since the award'); no({arch,d:aw('이달의 감독','2029-07-05')},'potm','a manager award'); no({arch:arch.slice(1),d:aw('이달의 선수','2029-07-05')},'potm','a goal not filed');
  const inj=(date,days,active=false)=>({medical:{log:[{player:N,date,days,active}]}}); has({arch,d:inj('2029-07-10',28)},'hurt',/첫 골 약 4주/,'first goal back from injury'); no({arch,d:inj('2029-07-03',14)},'hurt','he has scored since'); no({arch,d:inj('2029-07-10',5)},'hurt','a knock'); no({arch,d:inj('2029-07-10',28,true)},'hurt','still on the list');
  const buy=(fee,x)=>({market:{arrivals:[{player:N,id:9,fee,date:'2029-07-01',...x}]}}), val={valueMin:'£11M',valueMax:'£13M'}; has({p:val,d:buy('£4M')},'worth',/£4M £12M 산 값의 3배/,'worth three times the fee'); no({p:val,d:buy('£10M')},'worth','hardly up'); no({p:val,d:buy('€4M')},'worth','two currencies'); no({p:val,d:buy('£4M',{loan:true})},'worth','a loan');
  notes['buys.'+LEY]={b:{x:{n:N,id:9,fee:'£900K',date:'2027-07-01'}}}; has({p:val},'worth',/£900K £12M 산 값의 13배/,'a signing of an earlier season'); delete notes['buys.'+LEY];
  const kid=t=>({youth:{players:[{id:9,name:N,track:t}]}}); has({lab:{club:8},d:kid({cohort:'2026',joined:'2026-07-01'})},'homegrown',/4 년째 1군 통산 8골/,'through our youth'); has({lab:{club:8},d:kid({cohort:'2026',joined:'~2026/27'})},'homegrown',/8 골 1군 통산/,'the year he came is not known'); no({lab:{club:8},d:kid({joined:'2026-07-01'})},'homegrown','a bought youngster');
  const table=f=>[...Array(20)].map((_,i)=>({team:i===5?LEY:i===9?CRY:'팀'+i,mine:i===5,pos:i+1,played:20,points:50-2*i,gf:30,ga:20+i,...(f?f(i):{})})); has({d:{table:table(i=>i===9?{ga:10}:{})}},'wall',/1 위/,'the best defence'); no({d:{table:table()}},'wall','an ordinary defence');
  notes.mgrh2h={list:[[1,0],[1,1],[0,2],[1,3]].map((x,i)=>({mgr:'Sean Dyche',date:'2027-0'+(i+1)+'-01',gf:x[0],ga:x[1]}))}; has({m:{hMgr:'Sean Dyche'}},'boss',/Dyche 감독과 1승 1무 2패/,'the manager across'); no({m:{hMgr:'New Man'}},'boss','a manager not met'); notes.mgrh2h.list.pop(); notes.mgrh2h.list.pop(); no({m:{hMgr:'Sean Dyche'}},'boss','met twice only'); delete notes.mgrh2h;
  const nx=opp=>({next:[{date:'2029-08-18',opp:CRY},{date:'2029-08-25',opp}]}); has({arch,d:nx('팀3')},'nextup',/다음은 팀3 1 골/,'the next side has met him'); no({arch,d:nx('팀40')},'nextup','never scored against them'); no({arch,d:nx(CRY)},'nextup','the same side again');
  const leg=x=>({recent:[{date:'2029-08-04',comp:'컵',opp:CRY,league:false,gf:0,ga:1,...x}]}), cup={comp:'컵',stage:'4강 2차전',league:false}; has({cup:1,m:cup,d:leg()},'agg',/합계 3-2 로 뒤집었어요 1차전 0-1/,'the tie turned round'); no({cup:1,m:{...cup,stage:'4강'},d:leg()},'agg','not said to be a second leg'); no({cup:1,m:cup,d:leg({comp:'다른 컵'})},'agg','another cup');
  const board=[{rk:'1',n:'A',v:20},{rk:'2',n:N,v:14,me:true}], fourteen=[...Array(14)].map((_,i)=>day(i+1)); has({total:15,board,arch:fourteen,m:{comp:'리그'},d:{table:table()}},'pts',/승점 28점 없었다면 \d+위 이대로면 43 골이 없다면 15/,'points his goals were worth'); no({total:15,board,arch:fourteen.slice(1),m:{comp:'리그'},d:{table:table()}},'pts','a match missing: no such sum'); no({total:14,board:[board[0],{...board[1],v:13}],arch:fourteen.slice(1),m:{comp:'리그'},d:{table:table()}},'pts','only every fifth goal');
}
// fj-pane-v1: one box per match and the race's three under the card
const past=(n,g)=>[...Array(n)].map((_,i)=>({date:'2029-08-0'+(i+1),home:LEY,away:'팀'+i,mineHome:true,hs:2,as:0,hMen:[{name:N,id:9,goals:g?.[i]??0,shots:3,xg:.4,rating:7+i/10}],aMen:[],hInc:[],aInc:[]}));
q=make({sh:1,xg:.3,r:7.1}); ok(!/fl-g"/.test(q.html),'today alone: no row of matches');
function pane(o){
  const before=o.g.reduce((a,b)=>a+b,0), me={name:N,id:9,goals:1,shots:2,xg:.31,rating:7.4}, match={live:true,date:'2029-08-18',home:CRY,away:LEY,hs:1,as:3,league:!o.cup,comp:o.cup||'리그',mineHome:false,hMen:[],aMen:[me,{name:A,id:2,goals:2}],hInc:[],aInc:[]};
  const rows=o.board||[['V. Osimhen',5],['K. Lee',4],['Z. Q',3],['Y. P',3],[N,before]];
  const d={club:LEY,season:'2029/30',division:'리그',gameDate:'2029-08-18',squad:[{name:N,id:9,goals:before,apps:o.g.length,assists:0},{name:A,id:2,goals:1,apps:3,assists:0}],liveMatch:{match},stats:{date:'2029-08-17',division:'리그',table:[],league:[{title:'골',rows:rows.map(r=>({name:r[0],value:r[1],text:String(r[1]),club:r[0]===N?LEY:'X',mine:r[0]===N}))}]}};
  Y.fjH.mcStore=()=>({list:past(o.g.length,o.g)}); Y.fjH.perfAll=()=>({games:[]});
  const sh={mid:'2029-08-18|'+CRY+'|'+LEY,min:"49'",mean:'추가골',side:'a',home:CRY,away:LEY,hs:1,as:3,fjIn:{who:N,tdy:1,sh:2,xg:.31,r:7.4,opp:CRY,lg:!o.cup}};
  const card=M.goalModel(d,sh,null); return {card,q:M.labModel(card,d,sh).q,html:M.labLease(card,d,sh).split('</style>')[1]};
}
q=pane({g:[1,0,1,2]}); ok(q.q.g.map(m=>m.o).join()==='팀0,팀1,팀2,팀3,'+CRY&&q.q.g.map(m=>m.g).join()==='1,0,1,2,1','each match with its opponent and goals'); ok(q.q.g[4].x===.31&&q.q.g[1].s===3&&q.q.g[1].r===7.1,'rating, shots and xG stand under their own match');
ok(JSON.stringify(q.q.k.r)===JSON.stringify([[1,'V. Osimhen',5],[1,N,5,1,2,4],[3,'K. Lee',4]])&&q.q.k.e==='공동 선두','level at the top: both first, from 2nd and 4 goals'); ok(!/"opp"/.test(JSON.stringify(q.card)),'the FM packet table is unchanged'); ok(/최근 \d경기</.test(q.html)===false,'the recent-matches box is not told twice');
q=pane({g:[0,0,1,0]}); ok(q.q.k.r.map(r=>r[1]).join()==='V. Osimhen,Y. P,'+N||q.q.k.r.map(r=>r[1]).join()==='V. Osimhen,Z. Q,'+N,'further down: the leader, the man above, himself'); ok(q.q.k.r[2][0]===5&&q.q.k.e==='1위와 3골 차','his place and the gap');
q=pane({g:[1,0,1,2],board:[['V. Osimhen',5],['K. Lee',4]]}); ok(q.q.k.h==='팀 득점 순위'&&q.q.k.r.some(r=>r[1]===N&&r[2]===5),'not on the league list: the club\'s own scorers');
