'use strict';
// Deliberately fictional identities, public numbers and local-only files.
// Every process owns its fixtures. No read of a developer's captures.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {fixture}=require('./r2_mock.cjs');
const days=(iso,n)=>new Date(Date.parse(iso)+n*864e5).toISOString().slice(0,10);
const names=['Tori Handsafe','Moru Quickback','Koro Highwall','Kimo Deepfield','Rumi Leftside','Hani Anchor','Rono Middle','Rumi Wingtest','Binu Creator','Timo Crossover','Dano Centretest',
  'Nero Wildwind','Doru Rightline','Siru Watchpost','Jino Stonecap','Fira Stepwell','Toru Oakfield','Sora Bluepath','Miro Sharpturn','Naru Loanbench','Rino Fastlane','Mino Reserve'];
const shape=['GK','D (R)','D (C)','D (C)','D (L)','DM','M (C)','AM (R)','AM (C)','AM (L)','ST (C)'];
const keys='Acceleration Aggression Agility Anticipation Balance Bravery Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes Stamina Strength Tackling Teamwork Technique Vision WorkRate'.split(' ');
const attrs=(v,i)=>Object.fromEntries(keys.map((k,j)=>[k,v+(j+i)%4]));
function league(d){
  const teams=[d.club,'해솔 유나이티드','새봄 애슬레틱','가온 원더스','노을 로버스','별숲 시티','초롱 아틀레틱','모래 유나이티드',
    '꿈터 시티','봄비 로버스','누리 타운','보람 시티','가을 유나이티드','나무 애슬레틱','아침 원더스','여름 시티','강가 유나이티드',
    '새날 타운','겨울 로버스','다솔 시티','별빛 유나이티드','한결 원더스','호수 로버스','바다 타운'];
  const played=d.status.played;
  d.table=teams.map((team,i)=>{
    const pos=i+1,won=Math.round((played-3)*(26-i)/31),drawn=3,lost=played-won-drawn;
    const gf=2*won+drawn+lost,ga=won+drawn+2*lost;
    return {team,pos,mine:!i,played,won,drawn,lost,gf,ga,gd:gf-ga,points:won*3+drawn,logo:6600+i};
  });
  const {points,won,drawn,lost,gf,ga}=d.table[0];
  Object.assign(d.status,{size:teams.length,remaining:46-played,points,won,drawn,lost,goalsFor:gf,goalsAgainst:ga});
}
function candidates(d){
  return Array.from({length:33},(_,i)=>({
    id:8800+i,name:'모의후보 '+(i+1),club:d.table[1+i%19].team,clubId:6601+i%19,age:19+i%12,
    division:d.division,nation:'한국',pos:shape[i%11],keeper:i%11===0,attrs:attrs(9+i%7,i),
    apps:16,starts:10,minutes:960+i*4,rating:6.5+i%10/10,goals:i%7,assists:i%4,
    valueMin:'£0.8M',valueMax:'£1.2M',wage:2000+i*100,contract:'2030-06-30'
  }));
}
function data(kind='v52'){
  const d=fixture();
  const late=['rec','scout','nextstep','p62','nsp_plan'].includes(kind);
  const early=['v52','keep','nsp'].includes(kind);
  Object.assign(d,{career:'Test|2026-07-01',gameDate:late?'2029-04-21':early?'2027-10-20':'2028-08-12',
    season:early?'2027/28':'2028/29',phase:'season',formation:'4-2-3-1',division:'EFL 리그 원',
    version:12001,nation:'잉글랜드',color:'#305689',seasonComplete:false,readyForFinalReview:false});
  if(kind==='idle'||kind==='retired')d.gameDate='2028-10-27';
  if(kind==='keep'){d.gameDate='2029-05-22';d.seasonComplete=true;d.readyForFinalReview=true;d.phase='review';d.season='2028/29';}
  if(kind==='nsp'){d.gameDate='2027-06-02';d.season='2026/27';}
  if(kind==='rec'||kind==='nextstep')d.division='EFL 챔피언십';
  if(kind==='ch'){d.season='2026/27';d.gameDate='2026-12-01';}
  if(kind==='bet'||kind==='coin')d.gameDate='2027-10-20';
  d.status.played=late?43:kind==='keep'||kind==='nsp'?46:kind==='desk'?28:10;
  league(d);
  d.squad.forEach((p,i)=>{
    Object.assign(p,{id:1000+i,pos:shape[i%11],age:20+i%11,apps:10,starts:7,minutes:630,keeper:i%11===0,
      attrs:attrs(9,i),wage:3000+i*300,contract:'2030-06-30',valueMin:'£0.4M',valueMax:'£0.8M'});
    if(!early)p.name=names[i];
    if(i===10)p.assists=3;
  });
  if(kind==='keep')d.squad[2].name='Tori Proofi\u0301';
  if(kind==='scout'||kind==='nsp_plan'){
    d.squad[11].pos='ST (C)';d.squad[11].keeper=false;
    d.squad[12].pos='GK';d.squad[12].keeper=true;
  }
  if(kind==='desk'||kind==='idle'||kind==='retired'){
    d.squad[19].pos='ST (C)';
    if(kind==='idle'||kind==='retired'){
      d.squad[19].age=34;
      d.market.departures=[{player:'Rico Oldfoot',name:'Rico Oldfoot',to:'별빛 시티',date:'2028-08-01',fee:'£0.5M',amount:500000}];
      if(kind==='retired')d.squad=d.squad.filter(p=>![1019,1013].includes(p.id));
    }
  }
  d.lineup=d.squad.slice(0,11);
  Object.assign(d.market,{wageLeftRaw:44000,transferBudget:'£12.4M',transferBudgetRaw:12400000,
    transferBudgetNext:'£18M',wageBudget:'£1.2M',wageBudgetRaw:1200000});
  const fx=(date,i,home)=>({date,comp:d.division,opp:d.table[i].team,logo:d.table[i].logo,home,league:true});
  d.recent=Array.from({length:6},(_,i)=>({...fx(days(d.gameDate,-4-7*i),i+2,i%2===0),res:'W',gf:2,ga:i%2}));
  d.next=[fx(days(d.gameDate,5),1,true),fx(days(d.gameDate,12),8,false)];
  if(kind==='nextstep'){
    // Match the three-season museum test: starters hold the top ratings this year.
    // In particular Mino Reserve, last year's LW, is a reserve striker now.
    d.squad.forEach((p,i)=>{p.rating=(i<11?730-i:680-(i-11))/100;});
    // Same last six, including home/away, in the mock feed and both report stores.
    const dates=['03-10','03-17','03-31','04-07','04-14','04-18'];
    d.recent=[9,10,11,13,12,14].map((team,i)=>{
      const gf=[1,0,1,2,0,1][i],ga=[1,1,2,0,2,1][i];
      return {...fx('2029-'+dates[i],team,team%2===1),gf,ga,res:gf>ga?'W':gf===ga?'D':'L'};
    }).reverse();
    d.next=[21,22,23].map((team,i)=>fx(days(d.gameDate,5+7*i),team,team%2===1));
  }
  if(early||kind==='bet'||kind==='coin'){
    d.next[0]={...fx('2027-10-20',1,true),opp:'밀월',comp:'프리미어 리그'};
    if(kind==='keep'||kind==='nsp')d.next=[];
  }
  if(kind==='idle')d.recent=[{...fx('2028-10-21',1,true),opp:'스톡포트',res:'W',gf:3,ga:1},{...fx('2028-09-30',2,false),opp:'노츠 카운티',res:'W',gf:3,ga:0}];
  if(['scout','keep','nsp_plan','nextstep'].includes(kind))d.scouting=candidates(d);
  if(kind==='nsp')d.squad.forEach((p,i)=>{if(i%11===9||[6,10,14].includes(i))p.contract='2027-06-30';});
  if(kind==='rec'){
    d.careerSeasons=Array.from({length:4},(_,i)=>({season:(2025+i)+'/'+(26+i),club:d.club,division:['EFL 리그 투','EFL 리그 원','EFL 리그 원','EFL 챔피언십'][i],position:i+1,played:i===3?43:46,points:86-i*4}));
  }
  if(kind==='ch')hub(d);
  if(kind==='prs')summer(d);
  if(kind==='p62')medical(d);
  if(kind==='nsp_plan')plan(d);
  return d;
}


function medical(d){
  d.finance={start:'2028-07-01',balStart:16200000,bal:12200000,inc:10300000,
    wages:241000,wageBudget:280000,
    hist:Array.from({length:10},(_,i)=>[new Date(Date.UTC(2028,6+i,18)).toISOString().slice(0,10),16200000-(i+1)*400000])};
  d.market.arrivals=[{player:names[9],amount:1000000,date:'2029-01-08'}];
  const sample=[[17,46,35],[19,62,34],[2,76,33],[10,42,5],[9,58,2]];
  d.medical={log:sample.map(([i,sharp,ago],z)=>{
    const p=d.squad[i],active=z>=3;
    Object.assign(p,{sharp,injured:active});
    return {player:p.name,date:days(d.gameDate,-ago),days:32,what:'허벅지 부상',active};
  })};
  d.training={players:d.squad.map(p=>({name:p.name,sharp:p.sharp??92}))};
}
function hub(d){
  const club=d.table[0].team;
  d.table[0].team=d.table[5].team;d.table[0].mine=false;
  Object.assign(d.table[5],{team:club,mine:true,played:4,won:2,drawn:2,lost:0,points:8});
  Object.assign(d.status,{position:6,played:4,won:2,drawn:2,lost:0,points:8,remaining:42});
  d.recent=d.recent.slice(0,4).map((g,i)=>({...g,res:i%2?'W':'D',gf:i%2?2:1,ga:1}));
  Object.assign(d.table[5],{gf:6,ga:4,gd:2});
  Object.assign(d.status,{goalsFor:6,goalsAgainst:4});
  const game=(stage,opp,date)=>({date,stage,opp,home:true,gf:2,ga:0,res:'W'});
  d.cupRuns=[
    {name:'EFL 컵',status:'alive',objective:'2라운드 진출',games:[game('1라운드','위건','2026-08-12'),game('2라운드','오월 시티','2026-08-26')],next:{stage:'3라운드',date:'2026-12-06',opp:'동산 시티',home:true}},
    {name:'EFL 트로피',status:'alive',games:[game('조별 리그','뉴캐슬 U21','2026-09-02')],next:{stage:'조별 리그',date:'2026-12-10',opp:'봄비 U21',home:false}}
  ];
}
function performance(d){
  const p=(i,g,a)=>({n:names[i],id:1000+i,g,a,m:90,r:7.4});
  const games=d.recent.map((g,i)=>({...g,ps:[p(17,i===3?2:1,0),p(7,0,i===3?0:1)]}));
  for(const [i,r] of d.cupRuns.entries()){
    for(const g of r.games)games.push({...g,comp:r.name,league:false,ps:[p(19,2,0),p(5,0,i?2:1)]});
  }
  return {games:games.map(g=>({...g,id:g.date+'|'+g.opp}))};
}
function plan(d){
  const paused=new Set([2,3,9,10,13,14,15,18,20]);
  for(const [i,p] of d.squad.entries()){
    p.wage=i===2?42000:i===21?9000:i===0?24500:15000;
    p.contract=paused.has(i)?'2029-06-30':'2031-06-30';
    if(i===1){p.pos='D (C), D (R)';p.minutes=3200;p.apps=39;}
    if(i===13)p.pos='D (C)';
    if(i===12)p.pos='GK';
    if(i===21){p.age=18;p.pos='M (C)';}
  }
  d.youth={players:[{name:'Juru Newleaf',age:18,team:'U21',pos:'ST (C)',id:9501,contract:'2032-06-30',grade:'A'}]};
  const p=d.scouting.slice(0,3);
  for(const [i,r] of p.entries())Object.assign(r,{
    name:['Dini Cloudfall','Yuri Shoremoss','Miku Sunbrook'][i],pos:i===1?'D (R)':'AM (L)',group:i===1?'FB':'W',keeper:false,
    age:21,minutes:2230,starts:26,apps:31,rating:7.5-i*.3,wage:i===1?7900:17400,
    attrs:attrs(16-i*3,i),valueMin:'£8M',valueMax:i===1?'£12.9M':'£13.2M'
  });
  d.scouting=p;
}
function summer(d){
  const teams=['아스날','맨체스터 시티','리버풀','첼시','뉴캐슬','맨유','토트넘','풀럼','노팅엄','애스턴 빌라','브렌트포드','울버햄튼','브라이튼','본머스','팰리스','에버턴','웨스트햄','리즈','선덜랜드',d.club];
  d.gameDate='2028-07-09';d.division='프리미어 리그';d.leagueObjective='강등권 탈출';
  d.table=teams.map((team,i)=>({team,pos:i+1,mine:team===d.club,logo:7100+i,played:0,points:0,won:0,drawn:0,lost:0,gf:0,ga:0,gd:0,zone:i===0?'champion':i<4?'europe':i>=17?'down':''}));
  d.status={played:0,size:20,remaining:38,position:20,points:0,won:0,drawn:0,lost:0};
  d.past={club:d.club,league:[{y:2000,comp:d.division,pos:20},{y:2027,comp:'EFL 챔피언십',fate:'승격',pos:1}]};
  d.next=d.table.slice(1,9).map((r,i)=>({date:days('2028-08-05',7*i),opp:r.team,logo:r.logo,home:i%2===1,league:true,comp:d.division}));
  d.recent=[];d.fixtures=d.next;
  d.friendlies=[{date:'2028-07-01',opp:'파도 유나이티드',home:true,gf:1,ga:1,res:'D'},
    {date:'2028-07-07',opp:'무지개 시티',home:true,gf:3,ga:0,res:'W'},{date:'2028-07-15',opp:'여름 FC',home:true},{date:'2028-07-22',opp:'달빛 시티',home:false}];
  d.stats.transfers=d.table.slice(0,10).map((r,i)=>({team:r.team,spentRaw:90000000-i*1000000,spent:'£'+(90-i)+'M',topSigning:i?'Rio Draft'+i:'Riko Strongsea',topSigningRaw:22000000-i*1000000,inCount:3}));
  d.youth={players:[{name:'Yu Wavecrest',pos:'AM (C)',grade:'A',age:17}]};
  d.market.arrivals=[{player:'Hiro Sundrop',date:'2028-07-02',amount:1700000,fee:'£1.7M',from:'여름 FC'}];
  d.squad.forEach(p=>{p.apps=0;p.minutes=0;p.goals=0;p.assists=0;p.starts=0;p.sharp=76;});
}
function preview(d){
  const last=d.table.map((r,i)=>({...r,team:['더비','남산 FC','일월 타운'][i-17]||r.team,played:38,points:90-3*i,pts:90-3*i,gf:73-2*i,ga:27+i}));
  const media=d.table.map((r,i)=>({...r,pos:i===0?2:i===1?1:i+1})).sort((a,b)=>a.pos-b.pos);
  const hist=[{y:2027,win:'아스날'},{y:2026,win:'맨체스터 시티'},{y:2003,win:'아스날'}];
  const lead=['골','도움','평점'].map((title,i)=>({title,rows:[{name:['Soni Redfin','Miku Airball','Yura Spring'][i],team:last[i].team,value:[25,17,7.95][i]}]}));
  return {ok:true,y:2028,last,media,hist,leadPast:true,lead};
}
function friendlies(d){
  const list=[0,1].map(i=>({id:'friendly-'+i,date:i?'2028-07-07':'2028-07-01',season:d.season,comp:'친선 경기',
    mineHome:true,home:d.club,away:i?'무지개 시티':'파도 유나이티드',hs:i?3:1,as:i?0:1,done:true,
    hMen:d.squad.slice(0,11).map(p=>({name:p.name,goals:0,rating:7})),aMen:[]}));
  return {list};
}
let folder;
const generated=new Map();
function file(kind='v52'){
  if(generated.has(kind))return generated.get(kind);
  if(!/^[a-z0-9_]+$/.test(kind))throw Error('unexpected fixture');
  if(!folder){
    folder=fs.mkdtempSync(path.join(os.tmpdir(),'r12-fx-'));
    process.once('exit',()=>{
      for(const name of generated.values())try{fs.unlinkSync(name);}catch{}
      try{fs.rmdirSync(folder);}catch{}
    });
  }
  const put=(tag,obj)=>{
    const name=path.join(folder,tag+'.json');
    fs.writeFileSync(name,JSON.stringify(obj),{flag:'wx'});
    generated.set(tag,name);
  };
  const d=data(kind);
  put(kind,d);
  if(kind==='ch')put(kind+'_perf',performance(d));
  if(kind==='prs'){put(kind+'_preview',preview(d));put(kind+'_matches',friendlies(d));}
  return generated.get(kind);
}
module.exports={data,file};
