// board-far-v1: nine board cards that look away from the ball (transfers, old club, last five, league ranks, rivals' round, next three, deadline, back from injury,
// contracts). Each one speaks only when its own figures are known, in its own minutes. OUT=<file> writes the cards for a drawing.
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..'),L=process.argv[2]||R+'/ai/SeasonRecapAI/live',src=fs.readFileSync(L+'/mod-infm.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0;for(let k=src.indexOf('{',i);k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
let half='',left=null;const Y={state:{},mcHalf:()=>half,dealsLeft:()=>left},cn=s=>String(s||'').trim(),ln=s=>cn(s).split(' ').pop(),boardText=(s,n)=>String(s||'').slice(0,n),matchKey=m=>m.date;
var S={lastData:null};var MEN={of:null,by:{}};
eval(['squadMan','faceOf','picMan','picSolo','findRow','boardClub','boardFarCards','fmForm','fmCond','fmPic','fmCard','boardGroups','cupOf','cupCut','boardFmTurn','voiceGroupOfCard'].map(grab).join('\n'));
function pnFaceSpec(){return 'none'}
const names=['Ryan Allsop','Ethan Laird','Min Kim','Sam Klarer','Lee Buchanan','Alex Bird','Tom Fry','Marc Leonard','Jan Lund','Che Adams','Jay Stansfield'],T={us:'버밍엄',th:'번리',c1:'#1c4fd6',c2:'#7a263a'};
const clubs=['셰필드 유나이티드','미들즈브러','왓퍼드','코번트리','버밍엄','노리치','헐 시티','스토크','번리','밀월','브리스톨 시티','웨스트 브로미치 앨비언','프레스턴','리즈','맨체스터 시티','맨체스터 유나이티드'];
function mk(o={}){half='';left=null;MEN={of:null,by:{}};
 const table=clubs.map((t,i)=>({team:t,pos:i+1,played:30,points:60-3*i,gf:50-i,ga:i===8?48:20+i,mine:t==='버밍엄'}));table[8].gf=44;
 return {d:{club:'버밍엄',gameDate:'2029-01-27',table,squad:names.map((n,i)=>({name:n,id:1005+i,number:i+1,apps:20+i,goals:i>7?i:0,assists:i,rating:7.12,contract:i===1?'2029-08-01':'2031-06-30'})).concat([{name:'Tomoki Iwata',id:1030,number:24},{name:'Keith Anderson',id:1031,number:25}]),
  stats:{transfers:[{team:'번리',spent:'£42.3M',spentRaw:42.3e6,received:'£18M',receivedRaw:18e6,topSigning:'Marcus Edwards',topSigningFee:'£15M',topSigningRaw:15e6}],teams:[{title:'점유율',rows:clubs.map((t,i)=>({team:t,pos:t==='번리'?2:i+3}))}]},
  market:{transferBudget:'£12.4M',arrivals:[{player:'Jan Lund',club:'번리',fee:'£6M',amount:6e6,date:'2028-07-12'}]},
  formFx:[['2029-01-20','번리','스토크',1,2],['2028-12-26','번리','왓퍼드',2,0],['2028-12-30','헐 시티','번리',0,1],['2029-01-04','번리','리즈',0,3],['2029-01-12','밀월','번리',1,1],['2028-12-20','번리','프레스턴',4,0],['2029-01-20','헐 시티','리즈',1,1]].map(([d,h,a,hs,as])=>({d,h,a,hs,as,r:true})),
  roundFx:[['2029-01-27','코번트리','셰필드 유나이티드'],['2029-01-28','노리치','헐 시티'],['2029-02-03','코번트리','밀월']].map(([d,h,a])=>({d,h,a})),
  next:[{date:'2029-01-27',opp:'번리',home:true},{date:'2029-01-30',opp:'셰필드 유나이티드',home:false},{date:'2029-02-03',opp:'헐 시티',home:true},{date:'2029-02-10',opp:'레알 마드리드',home:true},{date:'2029-02-17',opp:'밀월',home:true}],
  injuries:[{player:'Tomoki Iwata',days:4,duration:'2~5일'},{player:'Keith Anderson',days:11,duration:'1~2주'},{player:'Min Kim',days:3,duration:'3일'}]},
  m:{date:'2029-01-27',home:'버밍엄',away:'번리',mineHome:true,hs:0,as:0,league:true,hMen:names.map(name=>({name})),aMen:[],...o}};}
const got=(q,min)=>boardFarCards(q.m,q.d,true,min,T),one=(q,min,k)=>got(q,min).find(c=>c.key===k),out={};
const keep=(k,c,min)=>{is(c,k+' there');if(c){out[k]={c,min};const f=fmCard({},c,T);is(f.rows&&f.rows.length&&f.rows.every(r=>r.b!==''&&r.k),'rows for FM '+k);is(f.pic&&f.pic.t===c.pic.t,'picture for FM '+k);is(!/undefined|NaN|null|—/.test(JSON.stringify(c)),'clean '+k+JSON.stringify(c));is(voiceGroupOfCard(c)==='','stands beside the 비서 '+k);}return c||{pic:{L:[]}};};
{const q=mk(),c=keep('fdeal',one(q,12,'fdeal'),12);is(c.pic.L[0].v==='£42.3'&&c.pic.L[0].u==='M'&&c.pic.tail.v==='Edwards'&&c.pic.tail.k==='최고 영입 £15M','deals');q.d.stats.transfers[0].topSigningRaw=0;is(!one(q,12,'fdeal').pic.tail,'no dearest man');q.d.stats.transfers[0].spentRaw=q.d.stats.transfers[0].receivedRaw=0;is(!one(q,12,'fdeal'),'no deals at all');q.d.stats=null;is(!one(q,12,'fdeal'),'no list');}
{const q=mk(),c=keep('fexc',one(q,8,'fexc'),8);is(c.main==='Lund'&&c.sub==='번리에서 £6M'&&c.pic.v==='£6M'&&c.pic.x[0].v==='28'&&c.pic.x[1].v==='8','old club '+JSON.stringify(c));q.d.market.arrivals[0].free=true;is(one(q,8,'fexc').pic.u==='경기, 번리에서 온 선수','free');q.d.market.arrivals[0].loan=true;is(!one(q,8,'fexc'),'a loan is not a sale');delete q.d.market.arrivals[0].loan;q.m.hMen[8].off=5;is(!one(q,8,'fexc'),'he has gone off');}
{const q=mk(),c=keep('flast',one(q,16,'flast'),16);is(c.tag==='번리의 최근 리그 다섯 경기'&&c.pic.L.map(x=>x.v+x.a+x.c).join()==='2-0왓퍼드w,1-0헐 시티w,0-3리즈l,1-1밀월d,1-2스토크l','last five '+JSON.stringify(c.pic.L));q.d.formFx=q.d.formFx.slice(0,2);is(!one(q,16,'flast'),'two are too few');}
{const q=mk(),c=keep('frank',one(q,22,'frank'),22);is(c.main==='점유율 2위, 수비 16위','ranks '+c.main);q.d.table[8].ga=20;is(!one(q,22,'frank'),'nothing to say');q.d.table.forEach(r=>delete r.ga);is(!one(q,22,'frank'),'no figures');}
{const q=mk(),c=keep('fround',one(q,34,'fround'),34);is(c.pic.L.map(x=>x.a+'>'+x.v+x.h).join()==='4위 코번트리>셰필드1위,5위 우리>번리9위,6위 노리치>헐 시티7위','round '+JSON.stringify(c.pic.L));q.m.league=false;is(!one(q,34,'fround'),'a cup day');q.m.league=true;q.d.roundFx=[];is(!one(q,34,'fround'),'no round');}
{const q=mk();for(let t=1;t<=95;t++)is(!one(q,t,'fnext'),'another day is no news in play '+t);half='ht';const c=keep('fnext',one(q,45,'fnext'),45);is(c.pic.L.map(x=>x.a+x.v+x.h).join()==='3일 뒤 원정셰필드1위,7일 뒤 홈헐 시티7위,14일 뒤 홈레알 마드리드','next '+JSON.stringify(c.pic.L));q.d.next=q.d.next.slice(0,2);is(!one(q,45,'fnext'),'only one known');}
{const q=mk();is(!one(q,5,'fwin'),'no window');left={days:5,about:false,in:3,out:2};const c=keep('fwin',one(q,5,'fwin'),5);is(c.main==='이적시장 마감까지 5일'&&c.fmr.map(x=>x.k+x.b).join()==='영입3명,방출2명'&&c.pic.L[1].v==='£12.4','deadline');left.about=true;is(one(q,5,'fwin').pic.L[0].k==='남은 날(약)','about');left.days=0;is(one(q,5,'fwin').pic.L[0].v==='오늘','today');left.days=20;is(!one(q,5,'fwin'),'far');}
{const q=mk();is(!one(q,45,'fback'),'only at the break');half='ht';const c=keep('fback',one(q,45,'fback'),45);is(c.pic.t==='trio'&&c.pic.L.map(x=>x.n+x.v+x.u).join()==='Iwata2~5일 뒤,Anderson1~2주 뒤','back '+JSON.stringify(c.pic.L));q.d.injuries=[{player:'Tomoki Iwata',days:4}];is(one(q,45,'fback').pic.t==='solo','one man');q.d.injuries=[];is(!one(q,45,'fback'),'nobody');}
{const q=mk();half='ht';const c=keep('fdue',one(q,45,'fdue'),45);is(c.main==='Laird 6개월 남음'&&c.pic.x.length===2,'contract '+c.main);q.d.squad[1].loanedIn=true;is(!one(q,45,'fdue'),'on loan');}
{const q=mk(),seen=new Set();for(const day of ['2029-01-27','2029-01-28'])for(let t=1;t<=95;t++){half=t===45?'ht':'';left={days:5,in:1,out:1};const r=boardFmTurn(got(q,t).concat(t===45?[{k:'info',key:'half1'}]:[],[{k:'stat',key:'stat'},{k:'rank',key:'rank'},{k:'half',key:'half'}]),t,{...q.m,date:day},true);is(r.length<=5,'five a turn at '+t);r.forEach(c=>seen.add(c.key));}
 is(Object.keys(out).every(k=>seen.has(k)),'cards get their turn '+[...seen]);}
{const q=mk(),g=q.d.roundFx;g[0].a='맨체스터 유나이티드';g[1].a='맨체스터 시티';is(one(q,34,'fround').pic.L.map(x=>x.v).join()==='맨유,번리,맨시티','two clubs of one city');}
{const q=mk({date:''});q.d.gameDate='';is(got(q,12).length===0,'no day');is(boardFarCards({date:'2029-01-27',home:'버밍엄',away:'번리'},{},true,12,T).length===0,'an empty page');}
{const q=mk(),t=process.hrtime.bigint();for(let i=0;i<3000;i++)got(q,30);const us=Number(process.hrtime.bigint()-t)/3e6;console.log('one call '+us.toFixed(1)+' µs');is(us<400,'cheap');}
{const n=fs.readFileSync(L+'/mod-pnote.js','utf8'),r=fs.readFileSync(L+'/mod-pnoterare.js','utf8');is(!/rare\('(cup|nextg)'/.test(n),'no note of another day in play');is(/next: function \(c\) \{\s+if \(c\.sc\.us - c\.sc\.th < 2\) return null;/.test(r),'the next match only once this one is won');}
is(fs.readFileSync(R+'/basic/SeasonRecap/live/mod-infm.js','utf8')===fs.readFileSync(R+'/ai/SeasonRecapAI/live/mod-infm.js','utf8'),'both editions');
{ // far-short-v1: a game elsewhere is told with short names (the badges still go by the whole ones)
 const T=['맨체스터 유나이티드','맨체스터 시티','토트넘 핫스퍼','셰필드 유나이티드','셰필드 웬즈데이','풀럼'].map(team=>({team}));
 is(boardClub(T,'맨체스터 유나이티드')==='맨유'&&boardClub(T,'맨체스터 시티')==='맨시티'&&boardClub(T,'토트넘 핫스퍼')==='토트넘'&&boardClub(T,'셰필드 웬즈데이')==='셰필드 웬'&&boardClub(T,'풀럼')==='풀럼','short names');
 is(boardClub(T,'레알 마드리드')==='레알 마드리드','a club of another league keeps its name'); is(/r\.s = boardClub\(league, other\.h\) \+ '\|'/.test(src),'the rows of 타구장 carry them');
}
if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(out));console.log(ok?'PASS board_far '+Object.keys(out).length:'FAILED board_far');process.exit(ok?0:1);
