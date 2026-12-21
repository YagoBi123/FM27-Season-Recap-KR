(()=>{
'use strict';
const Y=window.YG;
let motionQuery7;
const held7=()=>document.hidden||!document.hasFocus()||Y.matchOn?.()||(motionQuery7??=matchMedia('(prefers-reduced-motion: reduce)')).matches;


// Ten architectural families, five distinct premises per family.
// A local grid is fixed across years, even when a business is shuttered.

// Stable IDs 0…49 preserve old stamps. The second district occupies separate lots.
const district5=[
 '유스 유니폼점','스카프 직조소','경기 공방','원정 리본점','수집가 시장',
 '운하 찻집','어시장 식당','광장 분식점','동문 제과점','강변 식당',
 '여자축구 편집실','유스 신문사','오디오 자료실','선수 인터뷰실','다큐 제작실',
 '심야 버스 차고','서부 철도역','자전거 대여소','운하 부두','원정 안내소',
 '신인 선수관','훈련 캠프','시티 호텔','청소년 기숙사','원정 캠핑장',
 '구단 역사관','주장 전시실','도시 기록관','유니폼 전시관','감독 도서관',
 '골키퍼 학교','잔디 연구소','유소년 운동장','선수 회복실','지역 축구 교실',
 '로컬 밴드 클럽','시민 극장','시즌권 센터','서포터 공방','원정 응원단실',
 '영입 회의실','라이벌 분석실','육성 회의실','선수 상담실','아카데미 행정실',
 '상영관 별관','영사실','회고전 극장','유스 영상실','레전드 무대'
];
const weather5=['맑음','비','눈','아침 안개','장대비','폭설','붉은 석양','이슬비','흐림','달빛','첫눈','번개비'];
const grounds5=['벽돌 아치','톱니 지붕','은빛 리본','강철 트러스','조개 지붕','원정 깃발','개방 테라스','쌍탑','유리 난간','등불 회랑','왕관 지붕','빛의 고리'];
const citizens5=[
 ['윤서','구단 사진사','다정한',2,'사진은 그날의 표정까지 남겨 두죠.'],
 ['테오','원정 버스 기사','꼼꼼한',6,'첫차보다 일찍 나와 깃발부터 달았죠.'],
 ['리아','빵집 주인','활달한',4,'오늘도 오븐에서 홈 셔츠 모양 빵이 나왔어요.'],
 ['노아','기록원','차분한',3,'티켓 뒷면에 그날의 스코어를 적어요.'],
 ['루','어린 팬','호기심 많은',1,'저기 골대 뒤가 내 자리예요.'],
 ['미아','역무원','친절한',2,'종점까지 응원가가 끊이지 않았어요.'],
 ['리암','정원사','섬세한',0,'잔디 결이 바뀌는 계절이군요.'],
 ['이든','신문 배달원','부지런한',5,'스포츠 면부터 펴 보는 집이 많아요.'],
 ['마야','아카데미 코치','인내심 강한',1,'첫 훈련의 긴장을 아직 기억해요.'],
 ['아벨','안내원','유쾌한',3,'동상 앞에서 다들 같은 포즈를 취해요.'],
 ['소피','음악가','대담한',6,'새 응원가의 첫 소절을 써 봤어요.'],
 ['엘리','바리스타','사교적인',4,'킥오프 전 마지막 잔이에요.'],
 ['벤','택시 기사','수다스러운',2,'지름길은 팬숍 골목이에요.'],
 ['수현','지역 기자','집요한',5,'작은 숫자 하나가 기사 방향을 바꾸죠.'],
 ['해리','정비사','묵묵한',2,'원정 버스의 오래된 좌석도 손봤어요.'],
 ['제이드','심판 지망생','공정한',1,'오프사이드 그림을 그려 봤어요.'],
 ['카이','배지 제작자','정교한',4,'시즌마다 테두리에 다른 색을 입혀요.'],
 ['하나','팬 라디오 진행자','밝은',5,'문자 사연이 쏟아지고 있어요.'],
 ['맥스','티켓 수집가','향수 어린',3,'낡은 표도 제게는 책 한 권이에요.'],
 ['이브','기념관 학예사','신중한',3,'다음 전시의 주인공을 찾는 중이에요.'],
 ['준','축구화 수선공','손재주 좋은',1,'오늘도 한 켤레 살렸어요.'],
 ['리즈','호텔 매니저','침착한',2,'원정 손님들 체크인이 시작됐어요.'],
 ['로빈','수문 관리인','느긋한',4,'강 위로 불빛이 번지는 때가 좋아요.'],
 ['이안','경기장 장내 아나운서','힘찬',0,'선수 이름을 크게 불러 볼까요.'],
 ['베라','자원봉사자','따뜻한',0,'처음 온 팬에게 자리를 안내했어요.'],
 ['토비','응원단장','열정적인',6,'오늘은 첫 북을 조금 더 크게 칠게요.'],
 ['레오','서점 주인','사색적인',4,'구단 연감은 입구 바로 곁에 있어요.'],
 ['수아','다큐 감독','관찰력 좋은',5,'관중석에 카메라를 고정했어요.'],
 ['빌','은퇴한 기관사','노련한',2,'막차를 기다리며 경기를 복기하죠.'],
 ['닐','머플러 상인','재치 있는',6,'목소리가 쉬면 머플러를 높이 드세요.']
];
const commute5=(i,t)=>i<4?[[4,2,0,6,4],[5,1,3,2,5],[4,6,3,0,4],[2,0,1,6,2]][i][t]:[(i+3)%7,i%2?2:1,citizens5[i][3],i%3?0:6,(i*5+1)%7][t];

const shops4=[
 ['팬숍','복각 유니폼점','원정용품점','축구화 공방','배지 상점'],
 ['매점','빵집','야시장 포장마차','커피 바','선수단 식당'],
 ['지역 신문사','중계 스튜디오','사진관','라디오 방송국','경기 분석실'],
 ['버스 터미널','공항 청사','택시 정류장','여객선 매표소','관광 안내소'],
 ['선수 기숙사','선수단 호텔','강변 여관','가족 숙소','원정 팬 호스텔'],
 ['명예의 전당','구단 문서고','레전드 기념관','우승컵 박물관','시립 도서관'],
 ['유스 교실','재활 센터','실내 훈련장','피지컬 랩','풋살 클럽'],
 ['서포터 펍','응원단 회관','공연장','팬 라디오 광장','깃발 공방'],
 ['감독 사무실','전술 회의실','스카우트 사무국','구단 회의실','연봉 상담실'],
 ['구단 극장','야외 상영관','음악당','작은 영화관','시즌 전시실']
].flat().concat(district5);
const sites4=(()=>{
 const a=[];
 for(let x=-7;x<=7;x++)for(let y=-7;y<=7;y++){
  if(Math.abs(x)===2||Math.abs(y)===2||y===4||y===5||Math.abs(x)<2&&Math.abs(y)<2||(!x&&Math.abs(y)===3)||(!y&&Math.abs(x)===3))continue;
  a.push([x,y])
 }
 const priority=[[1,3],[-1,3],[3,-1],[-3,1],[3,1],[1,-3],[-1,-3],[4,0],[-4,0],[0,-4]];
 const distance=([x,y])=>Math.abs(x-y)*1.05+Math.abs(x+y-1);
 a.sort((a,b)=>distance(a)-distance(b)||a[0]-b[0]);
 const pts=[...priority, ...a.filter(t=>!priority.some(p=>p[0]===t[0]&&p[1]===t[1]))].slice(0,100);
 return shops4.map((name,i)=>{const q=i%5,kind=Math.floor(i/5)%10;
  const [x,y]=pts[i>=50?i:(((i===18?35:i===35?18:i)%5*10)+Math.floor((i===18?35:i===35?18:i)/5))*17%50];
  return {x,y,name,i,kind,q,h:[16,11,28,13,33,19,12,16,25,21][kind]+q*2+(i>=50?7:0),route:['design','game4','press4','game4','life4','museum4','academy3','fans4','boss4','finale'][kind]}
 })
})();
const byCell4=new Map(sites4.map(t=>[t.x+','+t.y,t]));
const quarter4=['봄','여름','가을','겨울'];
function closed4(t,v){
 if(!t||t.q<2)return false;
 return v.closed&&t.q>=3||t.q===4&&(v.stage??v.level)<1
}
function interior4(c,v){
 const px=!!c.closest?.('#y13.ypixel');
 const {t,colors:[kit,trim],hour,club}=v,g=c.getContext('2d',{alpha:false}),n=hour===0||hour===4,
  wood='#713c3e',shade='#1a2037',gold='#f6b75c',paper='#fff1c6',brass='#d9a06b',turf='#22865e';
 const r=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x|0,y|0,w|0,h|0)};
 const text=(s,x,y,size,col,max=720)=>{g.font='bold '+size+'px system-ui';g.fillStyle=col;g.textAlign='center';g.fillText(s,x,y,max)};
 const edge=(x,y,w,h,k)=>{r(x-3,y-3,w+6,h+6,shade);r(x,y,w,h,k)};
 const pane=(x,y,w,h)=>{edge(x,y,w,h,n?'#464369':hour===3?'#ffb475':'#95dcdf');
  if(px){
   for(let i=0;i<8;i++)r(x,y+i*11,w,11,n?'#101b36'+(9-i)+'0':'#ffe195'+(i+1)+'1');
   for(let i=0;i<11;i++)r(x+7+(i*17+t.i)%112,y+10+(i*23)%54,n?2:13,n?2:3,n?paper:'#fff9da96');
   r(x-5,y+h+3,w+10,5,wood);r(x-6,y+h+1,w+12,3,brass);
  }
  for(let i=0;i<6;i++){let ht=10+(i*9+t.i)%24;r(x+i*w/6,y+h-ht,w/6,ht,'#556486');for(let j=0;j<3;j++)r(x+4+i*w/6,y+h-ht+4+j*6,5,3,j*6+4<ht?(n?gold:'#5e829f'):'#566481')}
  if(px){
   // Small trees, mullions and tied-back club drapes inside the frame.
   for(let i=0;i<7;i++){
    const u=x+7+i*18,z=y+h-10-(t.i+11*i)%19;
    r(u,z,4,y+h-z,wood);r(u-6,z+3,17,9,n?'#284352':'#3d7766');r(u-4,z,12,11,n?'#35566b':'#6d9a60');r(u-3,z,6,4,n?'#506c85':'#bad880')
   }
   for(const a of [x+w/4,x+3*w/4])r(a,y,3,h,shade);
   for(let i=0;i<4;i++){
    const a=37-i*7;
    for(const u of [x,x+w-a]){r(u,y+9*i,a,9,kit);r(u,y+9*i+6,a,3,'#16112d42')}
   }
   for(const u of [x,x+w-12]){r(u,y+35,12,h-35,kit);r(u+5,y+35,4,h-35,'#12152650');r(u,y+54,12,5,gold)}
  }
  r(x+w/2-3,y,6,h,shade);r(x,y+h*.48,w,4,shade)
 };
 const trophy=(x,y)=>{edge(x-9,y,18,10,wood);r(x-3,y-13,6,14,brass);r(x-12,y-30,24,18,gold);r(x-17,y-31,34,5,paper);r(x-9,y-25,4,10,paper);
  if(px){for(const a of [x-18,x+12]){r(a,y-27,6,3,brass);r(a,y-18,6,3,brass);r(a+(a<x?0:3),y-25,3,8,gold)}
   r(x-7,y-13,14,4,gold);r(x+7,y-26,4,14,brass);r(x-6,y+3,12,4,paper);r(x+8,y-34,3,10,'#fff');r(x+4,y-30,11,2,'#fff')}
 };
 const shirt=(x,y,k)=>{r(x-22,y,44,16,k);r(x-14,y,28,38,k);r(x-6,y,12,5,shade);r(x-14,y+12,28,4,trim);r(x+6,y+6,4,4,paper)};
 const table=(x,y,w)=>{r(x+6,y+6,7,28,shade);r(x+w-12,y+6,7,28,shade);edge(x,y,w,10,brass)};
 const person=(x,y,k,h)=>{r(x-11,y,22,4,'#2620338a');r(x-7,y-14,5,15,shade);r(x+3,y-14,5,15,shade);r(x-10,y-32,20,20,k);r(x-14,y-30,4,16,k);r(x+10,y-30,4,16,k);r(x-9,y-47,18,15,h);r(x-10,y-50,20,7,shade);r(x+4,y-41,3,3,shade);r(x-8,y-33,18,5,trim);
  if(px){r(x-16,y+1,32,3,'#21162a60');r(x-9,y-2,8,4,shade);r(x+3,y-2,8,4,shade);r(x-10,y-45,5,8,shade);r(x-8,y-49,10,2,'#765244');r(x-8,y-25,16,3,'#fff3');r(x-13,y-14,4,4,h);r(x+10,y-14,4,4,h);r(x-6,y-28,4,10,trim)}
 };
 const pitch=(x,y)=>{edge(x,y,136,74,turf);for(let i=0;i<=2;i++)r(x+6+i*62,y+6,2,62,paper);for(let i=0;i<2;i++)r(x+7,y+6+i*61,124,2,paper);
  for(let i=0;i<11;i++)r(x+11+i*10,y+12+(i*31)%48,5,5,i%2?trim:paper)};
 const hue=['#465072','#934c49','#355475','#3e716f','#714565','#374e5f','#336058','#763d48','#365367','#512f51'][t.kind];
 r(0,0,864,350,shade);r(15,14,834,216,hue);
 for(let x=20;x<845;x+=24)r(x,16,2,211,'#13163826');
 for(let y=216;y<350;y+=18){r(15,y,834,16,y%4?'#965b44':'#ab664d');for(let x=18+(y%4)*36;x<844;x+=123)r(x,y,2,16,wood)}
 r(15,207,834,10,wood);r(15,14,834,11,brass);pane(46,50,137,102);pane(681,50,137,102);
 for(let j=0;j<5;j++){
  const x=73+j*179;r(x,20,3,25,shade);r(x-17,43,36,8,shade);r(x-10,52,22,4,paper);
  let a=g.createRadialGradient(x,55,3,x,55,68);a.addColorStop(0,'#ffdf8b77');a.addColorStop(1,'#ffdf8b00');r(x-68,30,136,95,a)
 }
 if(px){
  for(let i=0;i<8;i++)r(16,216+i*18,832,2,'#ffd98438');
  for(const a of [32,830]){
   for(const d of [-1,1])for(let j=0;j<5;j++)r(a+d*(j*3+1)-5,189-5*j,11,8,j%2?'#368465':'#84ba66');
   r(a-10,193,20,21,'#9c503d');r(a-14,192,28,6,brass);r(a-8,198,5,13,'#df8550')
  }
  for(let j=0;j<5;j++){
   const x=73+j*179;r(x-18,47,38,2,brass);
   for(let i=1;i<8;i++)r(x-12-i*4,56+i*12-12,26+i*8,12,'#ffdf8b0'+(9-i));
  }
  for(let i=0;i<96;i++){
   const u=26+(59*i+t.i)%776,z=218+(i*17)%116;
   r(u,z,7+(i*7)%24,2,i%3?'#45233c47':'#ffda9b57')
  }
  for(const u of [191,657]){
   r(u-3,29,23,63,shade);r(u,30,17,58,kit);r(u,73,17,5,trim);
   for(let j=0;j<5;j++)r(u+2*j,88+j*2,17-j*4,2,gold);
   for(let j=-2;j<=2;j++)r(u+2+2*Math.abs(j),51+j*3,13-4*Math.abs(j),3,paper)
  }
  r(272,34,320,58,brass);if(t.kind!==9)r(302,281,270,6,'#26182790');
  r(284,291,306,50,kit);r(284,295,306,3,trim);r(284,334,306,3,trim)
 }
 edge(277,39,310,48,kit);if(px)r(281,43,302,40,'#101c2bcc');text(t.name,432,72,24,paper,285);
 const x=239+10*t.q;
 if(t.kind===0){for(let i=0;i<7;i++){r(222+i*60,105,48,75,wood);shirt(246+i*60,122,i%2?kit:paper)}table(51,194,112);trophy(110,184)}
 if(t.kind===1||t.kind===7){
  for(let j=0;j<2;j++){table(216,128+57*j,416);for(let i=0;i<14;i++){r(222+i*29,108+57*j,16,19,i%3===0?kit:i%3===1?turf:gold);r(226+i*29,103+57*j,7,7,paper)}}
  for(let a of [108,629]){table(a,259,120);r(a+43,236,17,23,paper);r(a+45,239,13,16,gold)}
 }
 if([2,8].includes(t.kind)){pitch(x,105);for(let i=0;i<2;i++){edge(451+i*85,118,74,45,shade);for(let j=0;j<7;j++)r(460+i*85+j*8,133+(i+j)%4*3,4,12,trim);r(484+i*85,161,6,21,shade)}table(430,184,205)}
 if(t.kind===3){for(let i=0;i<4;i++){edge(233+i*101,111,92,80,'#132737');text(['A','B','C','D'][i]+'  0'+(t.q+1),279+101*i,140,17,gold);for(let j=0;j<3;j++)r(247+101*i,151+9*j,64-j*5,3,paper)}for(let i=0;i<6;i++){edge(51+i*53,242,42,40,kit);r(52+53*i,260,42,5,paper)}}
 if(t.kind===4){for(let i=0;i<5;i++){edge(236+i*83,109,55,100,wood);text('2'+(10+5*t.q+i),264+i*83,139,13,paper);r(275+i*83,160,6,6,gold)}edge(590,248,187,47,kit);r(603,247,52,25,trim)}
 if(t.kind===5){for(let i=0;i<5;i++){edge(241+i*80,105,62,92,brass);r(247+i*80,110,50,82,'#39344c');trophy(272+i*80,165);r(260+i*80,181,24,4,gold)}}
 if(t.kind===6){pitch(363,105);for(let i=0;i<4;i++){edge(223+i%2*60+(i>1?305:0),104,46,108,kit);shirt(246+i%2*60+(i>1?305:0),128,paper)}r(84,279,265,33,turf)}
 if(t.kind===9){edge(259,99,346,105,'#152337');text(club,432,145,25,paper,308);text('SEASON  •  '+v.s,432,179,16,gold);for(let i=0;i<7;i++){edge(214+i*64,255,54,39,kit);edge(239+i*64,305,54,36,kit)}}
 if(t.kind!==9){edge(328,216,218,62,wood);r(322,210,230,10,brass);r(346,232,181,28,kit);
  if(px){r(347,233,179,26,'#101c2bbb');r(322,210,230,3,paper)}
  text(club,436,252,16,paper,167);person(425,212,kit,'#f4bb86')}
 for(let i=0;i<3+t.q;i++)person(px?86+(i*202+t.i*11)%692:100+((t.i*13+i*149)%680),px?314+(i*7+t.i)%20:299-((i*87)%62),[kit,'#509292',wood][i%3],i%2?'#d99664':'#fcd399');
 const grad=g.createLinearGradient(0,215,0,350);grad.addColorStop(0,'#0e193100');grad.addColorStop(1,'#0e193164');r(15,215,834,135,grad)
}

// Orthographic projection in world metres. A single baked city layer per current view.

// Original pixel badges. Appearance is a user choice. Never infer skin tone.
function badgePlayer7(c,v){
 const ctx=c.getContext('2d'),[hair,skin,size,build,band,pose,stage]=v.parts;
 const face=['#ffc681','#ffe0bc','#ecb183','#bf7c54','#8f503a','#61322c'][skin];
 const bg='#172334',dark='#1c172a',line='#32233a',shine='#ffebc6',col=v.kit,trim=v.trim;
 const silver=stage===3||stage===0&&v.age>=34,small=stage===1||stage===0&&v.age>0&&v.age<=18;
 const lid=silver?'#cfd1cd':['#1e1a25','#372435','#935039','#e2a962','#3b2631','#332330','#182338'][hair];
 const top=7+(size===1?3:size===2?-2:0)+(small?2:0),chest=top+14,half=(build===2?8:build===1?5:7)-(small?1:0);
 const rect=(x,y,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 rect(0,0,44,54,bg);for(let i=0;i<70;i++)rect(i*17%44,i*i*13%54,1,1,'#34405a');
 for(let i=0;i<41;i++){rect(i+3,44-i,1,8,col);rect(i+3,42-i,1,1,trim)}
 rect(7,50,30,2,'#0c1422');
 const leg=chest+15;
 for(let j of [-1,1]){
  const x=22+4*j;
  rect(x-2,leg,5,49-leg,line);rect(x-1,leg+1,3,48-leg,face);
  rect(x-2,44,5,5,col);rect(x-2,44,5,1,trim);rect(x-2+(j<0?-1:0),49,6,2,dark);rect(x-2,49,3,1,shine);
  const up=pose===1||pose===2&&j===1;
  const y=up?chest-8:chest+3;
  rect(22+j*(half+2)-2,y,5,11,line);rect(22+j*(half+2)-1,y+1,3,9,face);
  rect(22+j*(half+2)-2,chest+1,5,5,col);
  if(up)rect(22+j*(half+2)-1,chest-9,4,4,face);
  if(band&&j>0)rect(22+j*(half+2)-2,chest+3,5,2,'#ffe149')
 }
 rect(22-half,chest,2*half+1,14,dark);rect(23-half,chest+1,2*half-1,12,col);
 rect(23-half,chest+2,2,10,'#ffffff46');rect(20+half,chest+2,2,10,'#0d183f55');
 rect(19,chest,7,2,trim);rect(20,chest+1,5,2,face);rect(22-half,leg-2,2*half,5,'#19243c');
 rect(22-half,leg-2,2*half,1,trim);
 rect(15,top+1,15,10,dark);rect(17,top+10,11,3,dark);rect(18,top+12,9,2,dark);
 rect(16,top+2,13,8,face);rect(17,top+9,11,3,face);rect(19,top+11,7,2,face);rect(14,top+6,17,3,face);
 rect(19,top+7,2,2,dark);rect(25,top+7,2,2,dark);rect(21,top+10,4,1,'#784644');
 if(hair!==5){rect(15,top,15,3,lid);rect(17,top-1,11,2,lid);rect(15,top+1,2,5,lid);rect(28,top+1,2,5,lid)}
 if(hair===1)for(let i=0;i<4;i++)rect(16+i*3,top-2+i%2,3,7-i%2,lid);
 if(hair===2){rect(21,top-3,7,3,lid);rect(15,top+2,6,2,lid)}
 if(hair===3){rect(15,top+2,12,2,lid);rect(18,top+4,4,1,lid)}
 if(hair===4)for(let i of [14,29])rect(i,top,2,11,lid);
 if(hair===6)rect(20,top-3,5,5,lid);
 if(silver){rect(16,top+4,1,3,shine);rect(28,top+4,1,3,shine)}
 if(pose===3)for(let i=0;i<6;i++)rect(18+i,chest+4+i%3,3,2,face);
 else{
  const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  const n=/^\d{1,2}$/.test(String(v.number))?String(v.number):'';
  rect(22-Math.ceil(n.length*2),chest+5,n.length*4+1,7,'#12172999');
  [...n].forEach((dig,k)=>[...digits[+dig]].forEach((row,j)=>{for(let i=0;i<3;i++)if(+row&(4>>i))rect(23-n.length*2+k*4+i,chest+6+j,1,1,shine)}))
 }
 if(v.prize)for(let [x,y] of [[6,11],[36,19],[31,5],[8,34]]){rect(x-1,y,3,1,'#ffc846');rect(x,y-1,1,3,'#fff0ae')}
}


function district3(c,v){
 const w=864,h=422,ctx=c.getContext('2d',{alpha:false}),base=document.createElement('canvas');
 base.width=w;base.height=h;let g=base.getContext('2d');
 const {hour,sky,level,zoom,site,focus,colors,layout,quiet}=v;
 const night=hour===4||hour===0||sky===9,dusk=hour===3||sky===6,wet=[1,4,7,11].includes(sky),snow=[2,5,10].includes(sky);
 const [kit,trim]=colors,targets=[],four=v.four??1;
 const town=!!c.closest?.('#y13.ypixel'),walls=[];
 const generation=c.sceneGeneration=(c.sceneGeneration||0)+1;
 const seasonal=['#f3adc2','#72b472','#ed813c','#ddd6c5'][four];
 let seed=v.seed||2711,random=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n);
 const rot=v.spin7||0,cos=[1,0,-1,0][rot],sin=[0,1,0,-1][rot],east=cos+sin>0,south=cos-sin>0;
 const depthAt=([x,y])=>(cos+sin)*x+(cos-sin)*y;
 const origin=[432,212],px=51*zoom,py=24*zoom,depth=zoom*1.16;
 function point(a,b,z=0){const x=(a-focus[0])*cos-(b-focus[1])*sin,y=(a-focus[0])*sin+(b-focus[1])*cos;return [Math.round(origin[0]+(x-y)*px),Math.round(origin[1]+(x+y)*py-z*depth)]}
 const rect=(x,y,a,b,k)=>{g.fillStyle=k;g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))};
 // Occlusion in the same projected space as the rotated lots. Anchor at ground contact.
 function wall(a,b,u,r,height){if(town)walls.push([...point(a,b),px*(u+r)*.5,height*depth])}
 const covered=(x,y)=>town&&walls.some(([cx,cy,w,h])=>{
  const dy=(w-Math.abs(cx-x))*py/px;
  return dy>0&&y>=cy-dy-h&&y<cy+dy
 });
 function foot(x,y,w){
  if(!town)return;
  g.fillStyle='#0d193686';g.beginPath();g.ellipse(x,y,w*zoom,w*.36*zoom,0,0,7);g.fill()
 }
 function path(pts,k,s=false,l=1){
  g.beginPath();pts.forEach((a,i)=>{const [x,y]=point(...a);if(i)g.lineTo(x,y);else g.moveTo(x,y)});
  if(s){g.strokeStyle=k;g.lineWidth=l;g.stroke()}else{g.closePath();g.fillStyle=k;g.fill()}
 }
 const flat=(a,b,u,r,z,k)=>path([[a,b,z],[a+u,b,z],[a+u,b+r,z],[a,b+r,z]],k);
 const line=(a,b,k,l=1)=>path([a,b],k,true,l);
 const draw=(x,y,t,k,size=10)=>{g.fillStyle=k;g.font='800 '+Math.round(size*zoom)+'px system-ui';g.textAlign='center';g.fillText(t,x,y)};
 const glow=(x,y,r,k)=>{const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,k);f.addColorStop(1,'transparent');rect(x-r,y-r,r*2,r*2,f)};
 const cream='#fff3c8',black='#151932',blue='#253254',gold='#ffca65',shadow='#111b3555',lime='#91db98',sea=night?'#18354e':wet?'#41788e':'#3d9eb4',soil=snow?'#d7dfee':night?'#204358':'#5e9b76',lane=wet?'#384963':night?'#29334d':'#526079',lamp=night||dusk?'#ffc760':'#8ed5dc';
 function box(a,b,u,r,z,t,k,f=blue,l=black){
  const front=south?b+r:b,side=east?a+u:a;
  path([[a,front,z],[a+u,front,z],[a+u,front,z+t],[a,front,z+t]],f);
  path([[side,b,z],[side,b+r,z],[side,b+r,z+t],[side,b,z+t]],l);
  flat(a,b,u,r,z+t,k)
 }
 function tree(a,b,t){
  const [x,y]=point(a,b);flat(a-.06,b-.09,.23,.18,.12,shadow);
  const size=t*zoom;rect(x-1,y-size,3,size,'#654143');
  for(let j=0;j<3;j++){
   const n=Math.round(size*(.75-j*.13));rect(x-n/2,y-size*(1+j*.3),n,size*.58,['#14404b',night?'#285566':'#247263',snow?'#e8f1fb':night?'#46817a':seasonal][j])
  }
 }
 function bulb(a,b,z){
  const [x,y]=point(a,b,z);line([a,b],[a,b,z],black,2);rect(x-3,y-2,6,4,cream);if(night||dusk)glow(x,y,18*zoom,'#ffd582aa')
 }
 function label(a,b,z,t,k){
  const [x,y]=point(a,b,z),l=(Math.min(12,t.length)*10+20)*Math.min(1.4,zoom);
  if(x<l/2||x>w-l/2||y<14||y>h-10)return;
  rect(x-l/2-1,y-13,l+2,20,black);rect(x-l/2,y-12,l,18,k);draw(x,y+1,t.slice(0,12),cream,Math.min(10,14/zoom))
 }
 const roof=[['#b95444','#ffd7a4','#c08a78'],['#3f6273','#c4e2d3','#6c92a1'],['#72445b','#f3ab77','#b06359'],['#305978','#a0b5c3','#66768a']];
 function house(a,b,high,style,wide=false){
  const [tile,front,side]=roof[style],u=wide?.77:.42+random(23)/100,r=wide?.71:.54;
  const x=a-u/2,y=b-r/2;wall(a,b,u,r,high+3);
  flat(x-.06,y+.06,u+.26,r+.14,0,shadow);
  box(x,y,u,r,0,high,front,front,side);
  for(let j=4;j<high-3;j+=9)for(let i=.07;i<u-.08;i+=.16){
   for(let z of [[x+i,y+r,j],[x+u,y+i,j]]){
    const [sx,sy]=point(...z);rect(sx-2*zoom,sy-4*zoom,5*zoom,6*zoom,blue);rect(sx-zoom,sy-3*zoom,3*zoom,4*zoom,random(4)?lamp:'#4c516b')
   }
  }
  box(x-.035,y-.035,u+.07,r+.07,high,2,snow?'#e9eef2':tile,blue,black);
  if(high<=30){
   path([[x,y,high+2],[x+u,y,high+2],[x+u,y+r/2,high+11],[x,y+r/2,high+11]],snow?cream:'#89535a');
   path([[x,y+r,high+2],[x+u,y+r,high+2],[x+u,y+r/2,high+11],[x,y+r/2,high+11]],snow?'#d0d9ea':tile);
   path([[x+u,y,high+2],[x+u,y+r,high+2],[x+u,y+r/2,high+11]],side);
   line([x,y+r/2,high+11],[x+u,y+r/2,high+11],cream)
  }
  box(x+.14,y+.1,.09,.09,high+3,10,'#906269','#724352','#453554');
  if(wide){box(x,y+r,.68,.1,11,3,trim,kit,black);for(let i=0;i<4;i++)flat(x+i*.17,y+r,.08,.11,14,kit)}
 }
 
 function venue(t){
  const {x:a,y:b,kind,q,i}=t,down=closed4(t,v),u=.66+.05*(q%3),r=.59+.047*(kind%4),x=a-u/2,y=b-r/2,H=t.h;
  wall(a,b,u,r,H+2);
  const tones=[['#416498','#9ed5e7','#587e95'],['#b74636','#f3bc73','#cb824f'],['#355e7d','#80b1c3','#407289'],['#3a797e','#c0ddd3','#658d94'],['#553341','#d69f8b','#a16a60'],['#4a5b72','#f4e1ac','#bda77e'],['#24756b','#9ed4a6','#4a8972'],['#802e43','#c8714f','#8c4842'],['#234f68','#90bebe','#436e8a'],['#823f60','#f4a792','#b86465']];
  const [top,front,side]=tones[kind];
  if(v.life6&&i%3===0)flat(x-.05,y-.07,u+.13,r+.13,.48,kit);
  if(t.i>=50)box(x-.045,y-.045,u+.09,r+.09,.25,4,trim,kit,blue);
  const col=down?'#858897':v.life6&&i%9===0?kit:top;
  path([[x,y],[x+u,y],[x+u+.2,y+r+.27],[x+.18,y+r+.27]],'#16172a45');
  box(x,y,u,r,.15,H,snow?cream:col,down?'#9c948c':front,down?'#656277':side);
  for(let j=0;j<1+Math.floor((H-10)/9);j++){
   for(let l=0;l<4;l++){
    let z=2+9*j,wc=down||((i+j*7+l*5+hour)%7<2)?blue:lamp;
    const start=x+.045+l*(u-.035)/4;
    path([[start,y+r,z],[start+.111,y+r,z],[start+.111,y+r,z+6],[start,y+r,z+6]],wc);
    const yy=y+.045+l*(r-.035)/4;
    path([[x+u,yy,z],[x+u,yy+.09,z],[x+u,yy+.09,z+6],[x+u,yy,z+6]],wc===blue?'#32334d':night?gold:'#84a4ac');
   }
  }
  box(x-.03,y-.03,u+.06,r+.06,H,2,snow?'#efeff6':col,down?blue:trim,black);
  if(v.life6&&i%4===0){
   for(let m=0;m<3;m++){box(x+.065+m*.17,y+.08,.135,.36,H+2,1,'#204766','#548099',black);line([x+.065+m*.17,y+.26,H+3],[x+.2+m*.17,y+.26,H+3],cream)}
  }
  if(kind===0||kind===1||kind===7){
   for(let j=0;j<7;j++)box(x+j*u/7,y+r,u/7+.003,.105,7,1.9,j%2?cream:col,j%2?cream:col,blue);
   if(kind===7)box(x+.13,y+.09,.11,.14,H+1,12,black,wood4,blue)
  }else if(kind===2||kind===8){
   box(x+.1,y+.12,u*.52,r*.54,H+2,4,col,front,side);
   line([a,b,H+6],[a,b,H+20],black,zoom);
   for(let i=0;i<2;i++)line([a-.08,b,H+12+5*i],[a+.08,b,H+12+5*i],cream,zoom);
   const [sx,sy]=point(a,b,H+20);rect(sx-zoom,sy-zoom,2*zoom,2*zoom,'#ff715f')
  }else if(kind===5){
   for(let k=0;k<5;k++)box(x+.035+k*(u-.13)/4,y+r,.067,.064,.3,H,cream,cream,'#ab907c');
   path([[x-.06,y+r,H+2],[a,y+r,H+10],[x+u+.06,y+r,H+2]],snow?cream:front);line([x-.06,y+r,H+2],[a,y+r,H+10],cream,2*zoom);line([a,y+r,H+10],[x+u+.06,y+r,H+2],cream,2*zoom)
  }else if(kind===3){
   box(x+.04,y+.09,.225,.2,H+1,10,cream,side,blue);box(x+.01,y+.06,.285,.27,H+11,4,blue,lamp,side);
   for(let j=0;j<3;j++)flat(x+.35+j*.107,y+.08,.06,r-.14,H+2.2,cream)
  }else if(kind===6){
   for(let j=0;j<5;j++)box(x+.01+j*u/5,y+.02,u/5-.015,r-.04,H+2,1+Math.min(j,4-j)*1.8,snow?cream:front,side,blue)
  }else if(kind===4){
   box(x+.13,y+.12,.45,.39,H+2,5,front,side,blue);
   for(let j=0;j<3;j++)box(x+u-.05,y+.04,.08,.11,8+j*8,2,cream,blue,blue)
  }else{
   box(x+.03,y+r-.09,u-.06,.1,H+2,9,col,black,blue);
   for(let j=0;j<6;j++){const [sx,sy]=point(x+.11+j*.09,y+r,H+6);rect(sx,sy,2*zoom,3*zoom,j%2?trim:cream)}
  }
  if(!down&&kind===3&&q===1){
   const [px,py]=point(a,b,H+27);
   rect(px-11*zoom,py,21*zoom,2*zoom,cream);
   rect(px-3*zoom,py-8*zoom,4*zoom,17*zoom,cream);
   rect(px-10*zoom,py-3*zoom,3*zoom,8*zoom,kit);
  }
  if(!down&&kind===1){
   const [px,py]=point(a,b+.4,2);
   rect(px-6*zoom,py-2*zoom,12*zoom,3*zoom,wood4);
   rect(px,py-12*zoom,zoom,10*zoom,blue);
   for(let j=0;j<5;j++)rect(px+(j*3-7)*zoom,py-12*zoom,j===4?2*zoom:3*zoom,4*zoom,j%2?cream:kit)
  }
  if(down){box(x,y+r-.01,u,.02,0,7,blue,'#414965');for(let j=0;j<3;j++)line([x,y+r+.02,j*2],[x+u,y+r+.02,j*2],'#818595',zoom)}
  const [sx,sy]=point(a,b,H*.59);
  if((night||dusk)&&!down)glow(sx,sy+5,12*zoom,'#ffb14747');
  if(zoom>1.65&&i%3===1||i===v.selected)label(a,b,H+13,down?'휴업':t.name,i===v.selected?'#925028':blue);
  if(!down&&v.life6&&i%5===2){
   const [xx,yy]=point(a,b,H+9),W=zoom*(i===12?32:13);
   rect(xx-W,yy-8*zoom,W*2,10*zoom,black);rect(xx-W+zoom,yy-7*zoom,W*2-2*zoom,8*zoom,kit);
   draw(xx,yy-zoom,i===12&&v.face7?v.face7.slice(0,7):['FC','★','90','11','GO'][kind%5],cream,6)
  }
  if(!down&&q===4&&v.stage>=2){const [sx,sy]=point(a,b,H+17);line([a,b,H+2],[a,b,H+17],black,zoom);rect(sx,sy,10*zoom,6*zoom,kit);rect(sx,sy+2*zoom,10*zoom,2*zoom,trim)}
  targets.push({t,sx,sy,rx:34*zoom,ry:(16+H/2)*zoom})
 }
 const wood4='#994642';


 function arena(){
  const ext=v.exterior??0,tier=level+1,top=14+tier*4+[0,3,2,3,5,1,-2,4,1,2,7,4][ext];
  wall(0,0,2.9,2.2,top+3);
  flat(-1.57,-1.34,3.14,2.68,0,'#bcc2bc');flat(-1.42,-1.21,2.84,2.42,0,black);
  function stands(edge){
   const north=edge<2,side=edge%2===1,sg=north?-1:1,len=side?.74:1.15;
   const at=(x,y,z)=>side?[sg*(1.06+y),x,z]:[x,sg*(.67+y),z];
   const steps=5+tier*2;
   for(let j=0;j<steps;j++){
    const y=j*.43/steps,z=3+j*(top-3)/steps,hue=j%4===0?trim:kit;
    path([at(-len,y,z),at(len,y,z),at(len,y+.49/steps,z+1.9),at(-len,y+.49/steps,z+1.9)],hue);
    for(let i=0;i<44;i++){
     const [sx,sy]=point(...at(-len+(i+.5)*2*len/44,y,z+1));
     const stripe=v.derby?Math.abs(i-22)+Math.abs(j-steps/2)*2<11:v.mosaic===1?(i+j)%8<3:v.mosaic===2?Math.abs(i-22)<(j<steps/2?j+1:steps-j)*1.6:Math.floor(i/6)%2===1;
     rect(sx,sy,Math.max(1,zoom*1.5),Math.max(1,zoom*1.6),i%11===0?black:stripe?trim:random(6)?kit:cream)
    }
   }
   const q=.44;
   if(!north){
    path([at(-len,q,0),at(len,q,0),at(len,q,top),at(-len,q,top)],side?'#374461':'#53658a');
    for(let j=0;j<20;j++){
     const x=-len+j*2*len/20;
     line(at(x,q,.2),at(x,q,top),j%5?'#9fa6b3':cream,1.5*zoom);
     if(j%3===0)path([at(x+.02,q,1),at(x+.08,q,1),at(x+.08,q,8),at(x+.02,q,8)],black)
    }
    path([at(-len,q,top-9),at(len,q,top-9),at(len,q,top-3),at(-len,q,top-3)],kit);
    for(let j=0;j<16;j++)line(at(-len+j*len/8,q,top-8),at(-len+j*len/8+.025,q,top-8),trim,2*zoom)
   }
   for(let j=0;j<12;j++){
    const s=-len+2*len*j/12,r=s+len/6,cap=top+4,peak=Math.sin(j*Math.PI/12);
    if(ext===0&&!north)line(at(s,q,5),at(s,q,.65*top),'#99453b',3*zoom);
    if(ext===1)path([at(s,q,cap),at(r,q,cap+7),at(r,q,cap)],cream);
    if(ext===2)line(at(s,q,top-2),at(r,q,top-2),'#cdedff',5*zoom);
    if(ext===3)path([at(s,q,cap),at((s+r)/2,q,cap+9),at(r,q,cap)],cream,true,2);
    if(ext===4)path([at(s,.13,cap),at(s,q,cap+peak*15),at(r,q,cap+peak*15),at(r,.13,cap)],j%2?trim:cream);
    if(ext===5&&j%2===1){line(at(s,q,top),at(s,q,cap+11),cream);path([at(s,q,cap+11),at(r,q,cap+10),at(r,q,cap+5),at(s,q,cap+6)],kit)}
    if(ext===6)line(at(s,q,top),at(r,q,top),gold,2);
    if(ext===7&&(j===1||j===10)){path([at(s,q,2),at(r,q,2),at(r,q,cap+18),at(s,q,cap+18)],blue);line(at(s,q,cap+17),at(r,q,cap+17),gold,4)}
    if(ext===8)path([at(s,q,top*.52),at(r,q,top*.52),at(r,q,cap+4),at(s,q,cap+2)],j%2?'#81c9e3b0':'#55a0bd99');
    if(ext===9){const [x,y]=point(...at(s,q,top-3));glow(x,y,7*zoom,'#ffb533');rect(x,y,2,4,cream)}
    if(ext===10)path([at(s,q,cap),at((s+r)/2,q,cap+(j%2?7:15)),at(r,q,cap)],j%2?gold:trim);
    if(ext===11){line(at(s,q,cap+6),at(r,q,cap+6),trim,4*zoom);line(at(s,q,cap+6),at(s,q,top),cream)}
   }

   if(!v.open&&ext!==6){
    const band=north?.31:.17;
    path([at(-len,q-band,top+3),at(len,q-band,top+3),at(len,q+.05,top+2),at(-len,q+.05,top+2)],snow?cream:north?'#e6dfcf':'#bdc6d6');
    for(let i=0;i<=16;i++){const t=-len+i*len/8;line(at(t,q-band,top+3),at(t,q+.05,top+2),'#82859e')}
    line(at(-len,q-band,top+3),at(len,q-band,top+3),cream,2)
   }
  }
  stands(south?0:2);stands(east?1:3);
  for(let j=0;j<14;j++)flat(-1.05+j*.15,-.64,.152,1.28,1,j%2?'#448952':'#54a867');
  const touch=(x,y,a,b)=>path([[x,y,2],[x+a,y,2],[x+a,y+b,2],[x,y+b,2],[x,y,2]],cream,true,1.05*zoom);
  touch(-.99,-.58,1.98,1.16);touch(-.99,-.34,.28,.68);touch(.71,-.34,.28,.68);line([0,-.58,2],[0,.58,2],cream,zoom);
  const ring=Array.from({length:31},(_,i)=>[Math.sin(i*Math.PI/15)*.17,Math.cos(i*Math.PI/15)*.17,2]);path(ring,cream,true,zoom);
  for(const x of [-.99,.99])path([[x,-.115,2],[x,-.115,8],[x,.115,8],[x,.115,2]],cream,true,1.3*zoom);
  for(let i=0;i<22;i++){const [x,y]=point((i<11?-1:1)*(.12+.23*(i%11%4)),((i%11)*7%11-5)/10,3);rect(x,y-3*zoom,2*zoom,3*zoom,i<11?kit:cream)}
  stands(south?2:0);stands(east?3:1);
  for(let x of [-1.25,1.25])for(let y of [-.96,.96]){
   const [a,b]=point(x,y,top+22);line([x,y,0],[x,y,top+22],blue,2*zoom);rect(a-7*zoom,b-4*zoom,15*zoom,8*zoom,black);
   for(let j=0;j<8;j++)rect(a+(j%4*3-5)*zoom,b+(Math.floor(j/4)*3-3)*zoom,2*zoom,2*zoom,cream);
   if(night||dusk||v.matchDay===0)glow(a,b,26*zoom,'#ffedbdc4')
  }
  if(v.scaffold)for(let j=0;j<2;j++){
   let [x,y]=point(-1.45,.13+j*.75,top+25);
   rect(x,y,3,53*zoom,gold);rect(x-10,y,60,3,gold);rect(x+45,y,1,14,black);rect(x+41,y+14,9,3,gold)
  }
 }
 const terrain=night?'#1b3452':dusk?'#af776b':snow?'#dae5ef':'#80af88';
 rect(0,0,w,h,terrain);
 const cells=[];for(let x=-11;x<=11;x++)for(let y=-11;y<=11;y++)cells.push([x,y]);
 cells.sort((a,b)=>depthAt(a)-depthAt(b));
 const bridge=(x,y)=>Math.abs(x)===2||Math.abs(y)===2;
 for(const [x,y] of cells){
  const river=y===4||y===5,road=bridge(x,y);
  flat(x-.51,y-.51,1.02,1.02,0,river?sea:soil);
  if(river)for(let i=0;i<8;i++)flat(x-.5+random(95)/100,y-.5+random(90)/100,.11,.025,0,random(2)?'#ffffff44':'#04274633');
  if(road){
   const dx=Math.abs(x)===2;
   flat(x-.5,y-.5,1,1,0,'#ababac');
   for(const t of [0,1]){
    if(!(t?Math.abs(x)===2:Math.abs(y)===2))continue;
    flat(x-(t?.32:.5),y-(t?.5:.32),t?.64:1,t?1:.64,0,lane);
    for(let i=0;i<3;i++)flat(x+(t?0:-.4+i*.32),y+(t?-.4+i*.32:0),t?.025:.17,t?.17:.025,0,'#efe1bb');
    if(wet&&night)for(let j=0;j<4;j++)flat(x-.19+j*.11,y-.15,.055,.27+j*.035,.15,j===1?'#ffbe7766':'#91d7ee45');
    if(wet)for(let j=0;j<3;j++)flat(x-.25+random(45)/100,y-.25+random(45)/100,.12,.05,0,'#8db9c888')
   }
  }else if(!river){
   flat(x-.455,y-.455,.91,.91,.2,snow?'#e2e5f3':night?'#304955':random(2)?'#91ad7d':'#a5b588')
  }
 }
 if(town&&!quiet)tracks();
 for(const [x,y] of cells){
  const [sx,sy]=point(x,y);if(sx<-160||sx>w+160||sy<-90||sy>h+245)continue;
  if(x===0&&y===0){arena();continue}
  if(Math.abs(x)<2&&Math.abs(y)<2)continue;
  seed=(Math.imul(x+18,13177)^Math.imul(y+18,17893)^(v.seed||2711))>>>0;
  if(bridge(x,y)){
   if(x%3===0||y%3===0)bulb(x+.38,y+.36,16);
   continue
  }
  if(y===4||y===5)continue;
  if(x===0&&y===3){
   flat(-.48,2.52,.96,.96,.7,'#baaba0');box(-.16,2.84,.32,.32,1,7,'#eac387',blue,black);
   if(v.monument){const [a,b]=point(0,3,10);rect(a-3*zoom,b-14*zoom,6*zoom,14*zoom,gold);rect(a-2*zoom,b-19*zoom,5*zoom,5*zoom,cream);line([0,3,18],[.08,2.94,29],gold,3)}
   else flat(-.1,2.9,.2,.2,8,sea);
   for(const i of [-.31,.31])tree(i,3,13);
   continue
  }
  if(x===3&&y===0){
   wall(3,0,.91,.86,23);box(2.54,-.43,.91,.86,.6,19,trim,kit,black);
   for(let j=0;j<5;j++)box(2.56+j*.17,-.43,.1,.86,20,3,cream,blue,blue);
   box(2.52,-.37,.23,.23,19,22,'#985348','#cb9274','#96524c');
   const [a,b]=point(2.61,-.12,35);rect(a-4*zoom,b-4*zoom,8*zoom,8*zoom,cream);rect(a,b-3*zoom,1,4,black);
   continue
  }
  if(x===-3&&y===0){flat(-3.41,-.36,.82,.72,1,'#309367');flat(-3.4,-.01,.79,.025,1.2,cream);tree(-3.32,.4,17);tree(-2.66,.32,16);continue}
  const t=byCell4.get(x+','+y);
  if(t){venue(t);continue}
  const closed=(v.closed||level===0)&&x===1&&y===3;
  if(closed){flat(.58,2.6,.83,.83,1,'#8d8886');box(.72,2.8,.36,.17,1,4,'#66677f');continue}
  const tall=(x+y<-3||x+y>6)&&v.stage>0;
  if(random(4)===0&&!(x===0&&y===-3)){tree(x,y,19);tree(x-.27,y+.2,13);tree(x+.21,y-.2,12)}
  else{
   house(x,y,tall?22+random(42+level*9):12+random(17),(layout+random(4))%4,x===0||y===0);
   if(random(3))tree(x-.35,y+.35,8+random(7))
  }
 }
 if(v.festival)for(let j=0;j<39;j++){
  const [a,b]=point(-1.4+j*.075,2.45,2);rect(a,b,3,6,j%2?kit:trim);rect(a,b-2,3,2,cream)
 }
 rect(0,0,w,h,['#66337840','#ffd28022','#ffdb840c','#f35c393d','#081c5790'][hour]);
 if(wet)rect(0,0,w,h,'#435b8428');
 if(night||dusk)for(let i=-4;i<=4;i++){bulb(i+.3,2.35,16);bulb(-2.38,i+.25,14)}
 if(four===3){
  for(let i=-3;i<=3;i++){
   let [x,y]=point(i,2.45,18);for(let j=0;j<6;j++){
    let [a,b]=point(i+j*.1667,2.45,18-5*Math.sin(j*.52));rect(a,b,3*zoom,3*zoom,[gold,'#e86668','#73e3cc'][j%3])
   }
  }
  const [x,y]=point(0,3.39);rect(x-2,y-10*zoom,4,11*zoom,black);
  for(let j=0;j<4;j++)for(let k=0;k<11;k++){
   rect(x-(k+1)*zoom,y-(44-j*8-k)*zoom,(k+1)*2*zoom,2*zoom,k===10?cream:'#1e765c');
   if(k%3===2)rect(x+(j%2?1:-1)*k*.69*zoom,y-(44-j*8-k)*zoom,2*zoom,2*zoom,j%2?gold:trim)
  }
  rect(x-2*zoom,y-48*zoom,4*zoom,5*zoom,gold)
 }
 if(!snow&&four!==1)for(let i=-5;i<=5;i++)tree(i,-2.44,12+Math.abs(i%2)*3);
 if(v.banner&&v.festival){const [x,y]=point(0,1.14,12);rect(x-57*zoom,y-10*zoom,114*zoom,16*zoom,black);draw(x,y+2*zoom,v.banner.slice(0,12),trim,9)}
 const pins=[];
 for(let j=0;j<v.spots.length;j++){
  const [name,x,y,z]=v.spots[j],pt=point(x,y,z);
  if(zoom<=1.1||j===site){label(x,y,z,name,j===site?'#9b3846':black);pins.push({j,x:pt[0],y:pt[1]})}
 }
 function tracks(){
  for(let i=-8;i<=8;i++){
   flat(i-.5,-2.43,1,.02,1,'#acb6c4');flat(i-.5,-2.26,1,.02,1,'#acb6c4')
  }
 }
 // Worst case: Pixel Town uses a single still per viewpoint, including user pans.
 function landscape5(t){
 const route=v.railSeed||0;
 if(!quiet){
  for(let n=0;n<(town?5:30);n++){
   const j=town?((+v.localId||0)+n*7)%30:n;
   const stop=commute5(j,hour),end=[[0,2],[-3,2],[3,2],[2,3],[2,-3],[-2,-2],[-3,-2]][stop];
   const u=(j%2?1:-1)*Math.sin(t*(.38+j%5*.04)+j*2.4)*.48;
   const [x,y]=point(end[0]+(Math.abs(end[1])===2?u:.36),end[1]+(Math.abs(end[1])===2?.36:u),0);
   if(covered(x,y))continue;
   foot(x,y,3.8);
   const s=zoom*(j===4&&v.kid?.74:1);
   rect(x-2*s,y-7*s,4*s,5*s,[kit,trim,'#5297bd','#e8815f','#45a885'][j%5]);rect(x-s,y-10*s,3*s,3*s,'#f2be85');rect(x-2*s,y-11*s,4*s,s,black);
   rect(x-1.7*s,y-2*s,1.6*s,2*s,black);rect(x+Math.sin(t*7+j)*s,y-2*s,1.4*s,2*s,black);
   if(v.localId===j){rect(x-s,y-17*s,3*s,3*s,gold);rect(x,y-14*s,s,s,gold)}
  }
  const r=(t*.89+route)%14-7;
  if(!town)tracks();
  for(let j=0;j<4;j++){
   const x=r-j*.78;if(covered(...point(x+.375,-2.33)))continue;
   box(x,-2.45,.75,.24,1,11,'#afd3db',j?'#356077':kit,'#142335');
   for(let i=0;i<5;i++){const [a,b]=point(x+.06+.14*i,-2.2,8);rect(a,b,4*zoom,4*zoom,lamp)}
  }
  for(let i=0;i<(town?1:3);i++){
   const [x,y]=point(-2.31,4.7-((t*.67+i*3.1)%9.3),1),s=zoom;
   if(covered(x,y))continue;foot(x,y+3*s,6);
   for(let a of [-4,4]){g.strokeStyle=black;g.beginPath();g.arc(x+a*s,y,2.6*s,0,Math.PI*2);g.stroke()}
   rect(x-4*s,y-2*s,9*s,2*s,trim);rect(x,y-8*s,3*s,7*s,kit);rect(x+2*s,y-11*s,3*s,3*s,cream)
  }
 }
 if(v.matchDay===0||v.matchDay===1||v.parade){
  const q=v.parade?((t*.6+2)%7)-3.5:Math.min(.15,quiet?.15:-3+t*.74);
  if(!covered(...point(q+.41,2.03))){
   if(town)flat(q,1.90,.83,.28,0,shadow);
   box(q,1.91,.82,.25,1,14,trim,kit,black);
  for(let j=0;j<9;j++){
   const [x,y]=point(q+.045+j*.086,2.17,11);
   rect(x,y,3*zoom,5*zoom,lamp);
   if(v.parade){rect(x,y-12*zoom,3*zoom,7*zoom,trim);rect(x,y-14*zoom,3*zoom,3*zoom,cream)}
  }
   if(v.parade){const [x,y]=point(q+.43,2,34);rect(x-4*zoom,y,9*zoom,6*zoom,gold);rect(x-zoom,y,2*zoom,13*zoom,gold)}
  }
 }
 if(sky===3)for(let i=0;i<(town?1:9);i++){let x=town?208+t*8:(i*211+t*8)%1200-180,y=town?164:45+i*42;let a=g.createRadialGradient(x,y,0,x,y,225);a.addColorStop(0,'#e5eaf4ac');a.addColorStop(1,'#e5eaf400');rect(x-225,y-225,450,450,a)}
 if(sky===6||sky===9||sky===8){const o=g.createLinearGradient(0,0,0,h);o.addColorStop(0,sky===6?'#ff774a8a':sky===9?'#4b68bb88':'#b4bada7a');o.addColorStop(1,'#6434730d');rect(0,0,w,h,o)}
 if(sky===11){const j=Math.floor(t/4)%3;path([[122+j*245,0],[98+j*245,26],[115+j*245,22],[78+j*245,70]],'#fff3bfaa',true,2)}
}


 
 // Street accents use the same projection as the underlying district.
 function streets6(t){
  if(!v.life6)return;
  const s=zoom,month=v.holiday6;
  if(night||dusk){
   for(const u of sites4){
    if(u.i%4||closed4(u,v))continue;
    const [x,y]=point(u.x-.19,u.y+.32,5);
    if(x<0||x>w||y<0||y>h)continue;
    const lit=Math.sin((town?0:.46*t)+u.i*3)>-.55;
    rect(x,y,4*s,4*s,lit?lamp:blue);
    if(lit&&!quiet)glow(x+2*s,y+2*s,8*s,'#ffb86742')
   }
  }
  if(wet)for(let i=0;i<44;i++){
   const u=i%2?2:-2,b=i%4<2,away=(i*2.303)%10-5;
   const [x,y]=point(b?away:u,b?u:away);
   for(let a=0;a<4;a++)rect(x+(a-1+Math.sin((town?0:t*3)+i+a)*2)*s,y+a*2*s,(6-a)*s,s,[night?'#f79c653f':'#dbefff46','#b3c9ef69','#ffe6ae44','#ffe6ae26'][a])
  }
  if(month){
   for(let i=-4;i<=4;i++){
    const [x,y]=point(i,1.43,7);
    if(month==='크리스마스'){
     rect(x,y-3*s,3*s,11*s,'#742f25');
     for(let k=0;k<6;k++){rect(x-k*1.9*s,y+(k*2-11)*s,(k*4+2)*s,3*s,k%2?'#266758':'#258c68');rect(x+(k%2?k:-k)*s,y+(k*2-11)*s,2*s,2*s,k%2?gold:cream)}
     rect(x,y-14*s,3*s,3*s,lamp)
    }else{
     rect(x,y-11*s,s,24*s,black);rect(x,y-11*s,10*s,6*s,i%2?kit:trim);rect(x,y-6*s,10*s,s,cream)
    }
   }
  }
  if(v.pre6||v.post6){
   const after=v.post6;
   for(let j=0;j<(town?6:v.closed?9:30);j++){
    const a=(quiet?.52:(t*.115+j*.618)%1),u=(after?a:1-a)*3.85+1.25,b=(j%3-1)*.095;
    const [x,y]=point(j%2?u:-u,j%2?1.64+b:-1.64+b,0);
    if(covered(x,y))continue;foot(x+2*s,y,3.5);
    const jump=after==='W'?Math.max(0,Math.sin(j+t*7))*2.6*s:0;
    rect(x,y-7*s-jump,4*s,5*s,j%2?kit:trim);rect(x+s,y-10*s-jump,3*s,3*s,'#ecac71');
    rect(x,y-2*s+Math.sin(t*9+j)*s,s,2*s,black);rect(x+3*s,y-2*s,s,2*s,black);
    if(wet)rect(x-3*s,y-12*s-jump,11*s,2*s,blue);
    else if(after!=='L'){rect(x-2*s,y-13*s-jump,10*s,2*s,kit);rect(x-2*s,y-12*s-jump,2*s,3*s,trim)}
   }
  }
  if(v.legend6){
   const [x,y]=point(-.63,3,15);
   rect(x-14*s,y-18*s,28*s,24*s,black);rect(x-13*s,y-17*s,26*s,22*s,kit);
   rect(x-3*s,y-14*s,6*s,6*s,cream);rect(x-6*s,y-8*s,12*s,10*s,trim);
   rect(x-s,y-5*s,2*s,5*s,kit);rect(x-16*s,y+6*s,32*s,3*s,cream)
  }
 }



// Quarter turns rotate the world before projecting it. Vehicles and pedestrians
// use the same street coordinates and clock as the signal cycle.
function traffic7(t){
 const building=v.build7||0,s=zoom,walk=v.pre6||v.parade;
 const sign=(a,b,color)=>{
  const [x,y]=point(a,b,13);rect(x-1*s,y,1.8*s,15*s,black);rect(x-3*s,y-8*s,6*s,10*s,black);
  rect(x-s*1.7,y-(color?3:7)*s,3.5*s,3.5*s,color?'#80ff9c':'#ff6449')
 };
 const phase=t%12,green=phase<5.2;
 for(const a of [-1,1])for(const b of [-1,1]){
  const x=a*2,y=b*2;
  for(let j=0;j<6;j++){
   flat(x-.27+.09*j,y+.32,.055,.16,.56,'#f3ede1b0');
   flat(x+.31,y-.27+.09*j,.16,.055,.56,'#f3ede1b0')
  }
  sign(x+.32,y+.31,green);sign(x-.31,y-.31,phase>=6&&phase<11.2)
 }
 function car(a,b,heading,j){
  if(covered(...point(a,b)))return;
  const orient=(dx,dy,z)=>[a+dx*Math.cos(heading)-dy*Math.sin(heading),b+dx*Math.sin(heading)+dy*Math.cos(heading),z];
  const pathCar=(z,len,wide,n)=>[orient(-len,-wide,z),orient(len,-wide,z),orient(len,wide,z),orient(-len,wide,z)];
  const body=[kit,'#4a82ab','#db6943','#36817b','#e0bea0'][j%5],u=j%4===0?.24:.15;
  const base=pathCar(1,u,.077),roof=pathCar(5,u,.077);
  if(town){
   path(pathCar(0,u+.025,.106),shadow);
   if(night)path([[u,-.06],[u+.39,-.14],[u+.39,.14],[u,.06]].map(p=>orient(...p,0)),'#ffe7a755')
  }
  for(let i=0;i<4;i++){let q=(i+1)%4;path([base[i],base[q],roof[q],roof[i]],i%2?blue:body)}
  path(roof,body);path(pathCar(6,u*.63,.068),'#81afbc');path(pathCar(7,u*.4,.068),cream);
  for(const dy of [-.055,.055]){
   const [x,y]=point(...orient(u,dy,4));rect(x,y,s*2,s*1.6,lamp);
   if(night||wet)glow(x,y,6*s,'#fff4a780')
  }
 }
 const smooth=u=>u*u*(3-2*u);
 // Opposing lanes clear the junction before the crosswalk gets its turn.
 for(let j=0;j<(v.closed?3:8);j++){
  const turn=j%4,dx=[1,0,-1,0][turn],dy=[0,1,0,-1][turn],q=(phase+(turn%2?6:0))%12;
  const start=turn<2?-2:2,leave=turn%2?2:-2,tail=j>=4?.58:0;
  const dist=q<5.5?-.54-tail+6.6*Math.pow(q/5.5,1.32):q<6?6.06-tail:-6.45-tail+5.91*smooth((q-6)/6);
  const z=Math.max(0,Math.min(1,(dist+.36)/.58)),u=Math.sin(Math.PI*z/2)*.36-.36,vv=.36*(1-Math.cos(Math.PI*z/2))+Math.max(0,dist-.22);
  const f=j<4&&dist>-.36?u:dist,r=j<4?vv:0;
  const ax=turn===0||turn===3?-2:2,by=turn<2?-2:2;
  car(ax+f*dx-r*dy-dy*.11,by+f*dy+r*dx+dx*.11,turn*Math.PI/2+(j<4?z*Math.PI/2:0),j)
 }
 for(let j=0;j<(town?4:9);j++){
  const u=Math.max(0,Math.min(1,(phase-6-j*.11)/3.8)),[x,y]=point(1.54+u*.92,2.38+(j%3)*.04,1);
  const dx=x+(Math.floor(j/3)-1)*3*s;
  if(covered(dx,y))continue;foot(dx+s,y,3.5);
  rect(dx,y-7*s,3*s,5*s,j%2?kit:cream);rect(dx,y-10*s,3*s,3*s,'#d7a979');rect(dx,y-2*s,2*s,2*s,blue)
 }
 if(walk||v.post6||v.build7||v.shop7){
  for(let j=0;j<(walk?3:1);j++){
   const a=-.92+j*.71,b=1.58;
   box(a,b,.44,.2,1,9,cream,'#cb683e',kit);
   for(let h=0;h<6;h++)flat(a+.077*h,b+.12,.075,.18,10,h%2?cream:kit);
   const [x,y]=point(a+.2,b+.22,3);
   for(const r of [-7,7])rect(x+r*s,y,4*s,3*s,black);
   if(!quiet)for(let u=0;u<(town?1:3);u++){const k=(t*4+4*u)%14;rect(x+Math.sin(k*.41)*s*2,y-(10+k)*s,2*s,2*s,'#fff3db9a')}
  }
 }
 if(walk){
  for(let i=0;i<(town?4:17);i++){
   const [x,y]=point(2.44,-1.71+((i*(town?.81:.191)+t*.21)%3.3),.7),lift=Math.sin(t*5+i)*s;
   if(covered(x,y))continue;foot(x+s,y,4);
   if(town){rect(x+Math.round(lift),y-2*s,s,2*s,black);rect(x+2*s-Math.round(lift),y-2*s,s,2*s,black)}
   rect(x,y-8*s,4*s,7*s,'#4982ad');rect(x,y-11*s,4*s,3*s,'#f1b783');
   rect(x-2*s,y-14*s+lift,8*s,2*s,cream);
   if(i%6===0){rect(x,y-23*s,s,12*s,black);rect(x,y-23*s,10*s,6*s,'#315c88');rect(x,y-20*s,10*s,s,cream)}
  }
 }
 if(building){
  const [x,y]=point(-1.25,-1.02,70);
  rect(x,y,4*s,72*s,gold);rect(x-14*s,y,63*s,3*s,gold);
  for(let i=0;i<8;i++)rect(x-2*s,y+8*i*s,8*s,s,black);
  const hoist=30+Math.sin(t*.86)*12;
  rect(x+hoist*s,y,s,18*s,blue);rect(x+(hoist-5)*s,y+18*s,10*s,4*s,trim);
  for(let j=0;j<building*3;j++)box(-1.2+j*.24,1.32,.21,.08,1,4+j%2*3,cream,gold,black)
 }
}


 function frame(t){
  g=ctx;ctx.drawImage(base,0,0);
  if(v.life6)traffic7(t);else for(let i=0;i<(v.closed?4:hour===1||hour===3?11:7);i++){
   const u=i%2?1:-1,phase=(t+(i<4?0:3))%6;
   // Each cycle advances one block. Hold the queue back from the crossings.
   const p=Math.min(1,phase/4);
   const q=town?((p*p*(3-2*p)*4+Math.floor((t+(i<4?0:3))/6)*4+Math.floor((i<4?i:i-4)/2)*3.8+3.42)%12)-6:((t*(i%2?.55:.81)+i*1.32)%11)-5.5;
   let [a,b]=i<4?[q,2+.14*u]:[2-.14*u,q];if(u<0){if(i<4)a=-a;else b=-b}
   const [l,r]=point(a,b,1);if(l<-80||l>w+80||r<0||r>h+60)continue;
   const bus=i%4===0,dx=i<4?(bus?.45:.21):.13,dy=i<4?.13:(bus?.45:.21),z=bus?9:5;
   if(covered(l,r))continue;
   if(town)flat(a-dx/2,b-dy/2,dx,dy,0,shadow);
   box(a-dx/2,b-dy/2,dx,dy,1,z,cream,i%2?kit:'#c6593a',blue);
   if(bus)for(let j=0;j<5;j++){let [x,y]=point(a-dx/2+dx*j/5,b+dy/2,z-1);rect(x,y,3*zoom,3*zoom,lamp)}
   if(night)glow(l,r,11,'#ffcf77a8')
  }
  landscape5(t);streets6(t);
  const density=(v.matchDay===0||v.parade?65:0)+(v.closed?9:18)+(v.stage??level)*7+(v.festival?27:0)+(hour===1||hour===3?14:0);
  const count=town?Math.min(v.life6?5:14,density):night&&!v.festival?density*.5:density;
  for(let j=0;j<count;j++){
   const lane=j%4,k=((j*37%85)/10+t*(hour===3?-.17:.17)+8.5)%8.5-4.25;
   let [a,b]=point(lane===0?k:lane===1?-k:lane===2?1.55:2.44,lane===0?2.41:lane===1?1.54:lane===2?-k:k,0);
   if(covered(a,b))continue;foot(a+zoom,b,3.5);
   const s=town?zoom*(.84+.32*Math.max(0,Math.min(1,b/h))):zoom,shade=[kit,trim,'#cd724a','#325184'][lane],step=Math.round(Math.sin(j+t*9));
   rect(a-2*s,b,6*s,1.5*s,shadow);rect(a,b-6*s,3*s,5*s,shade);rect(a,b-8*s,3*s,2*s,j%3?'#efbf8a':'#b97759');rect(a,b-9*s,3*s,s,black);rect(a+step*s,b-2*s,s,2*s,black);rect(a+(2-step)*s,b-2*s,s,2*s,blue);
   if(v.festival)rect(a-1*s,b-6*s,5*s,1.3*s,trim);
   if(wet){rect(a+3*s,b-12*s,s,8*s,black);rect(a-3*s,b-11*s,10*s,2*s,shade);rect(a-1*s,b-13*s,6*s,2*s,shade);rect(a,b+2*s,3*s,6*s,'#ffcd8b4a')}
  }
  const fx=v.life6?9:22;
  if(!sky&&(four===0||four===2)&&(!town||!v.festival))for(let i=0;i<(town?fx:65);i++)rect((i*111+t*12+6*Math.sin(t+i))%w,(i*131+t*20)%h,3,2,seasonal);
  if(v.festival&&night)for(let i=0;i<(town?1:3);i++){
   const u=(t*.68+i*.73)%1;
   if(u<.83)for(let j=0;j<(town?6:24);j++){
     const theta=j*Math.PI/(town?3:12),rr=(23+j%2*23)*u;
    rect((167+251*i)+rr*Math.cos(theta),64+rr*Math.sin(theta)+27*u*u,2,2,[trim,cream,'#fb869d'][i])
   }
  }
  if(wet||snow||v.festival)for(let k=0;k<(town?fx-(v.festival&&night?6:0):[4,5,11].includes(sky)?520:[7,10].includes(sky)?55:160);k++){
   let x=(k*379+28*t)%w,y=(k*101+(wet?sky===4?340:200:sky===5?65:28)*t)%h;
   if(wet){rect(x,y,1,sky===4?12:5,'#d6ecff9c');rect(x-1,y+4,1,3,'#d6ecff99')}
   else rect(x,y,2,snow?2:3,snow?'#ffffffbb':[trim,cream,kit][k%3])
  }
 }
 frame(0);
 if(town)c.until7=v.until7??(performance.now()+14500);
 else if(!quiet&&c.isConnected&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const start=performance.now(),end=v.preview7?Infinity:start+14500;
  let last=-1;
  function run(t){
   if(c.sceneGeneration!==generation||!c.isConnected||document.hidden||t>=end)return;
   if(t-start-last>82){frame((t-start)/1000);last=t-start}
   requestAnimationFrame(run)
  }
  requestAnimationFrame(run)
 }

 if(!v.interactive)return;
 c.style.touchAction='none';c.tabIndex=0;
 const coords=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)*w/r.width,(e.clientY-r.top)*h/r.height]};
 const hit=(x,y)=>pins.find(a=>Math.abs(x-a.x)<39&&Math.abs(y-a.y+4)<13)||
   targets.slice().reverse().find(a=>Math.abs((x-a.sx)/a.rx)+Math.abs((y-a.sy)/a.ry)<1);
 const pan=(dx,dy)=>[focus[0]+cos*(-dx/(2*px)-dy/(2*py))+sin*(dx/(2*px)-dy/(2*py)),focus[1]+cos*(dx/(2*px)-dy/(2*py))-sin*(-dx/(2*px)-dy/(2*py))].map(k=>Math.min(6.5,Math.max(-6.5,k)));
 let drag,queued=0;
 c.onpointerdown=e=>{if(e.isPrimary&&e.button===0){drag={p:coords(e),id:e.pointerId};c.setPointerCapture(e.pointerId)}};
 c.onpointermove=e=>{
  const [x,y]=coords(e);
  if(drag&&e.pointerId===drag.id){
   const dx=x-drag.p[0],dy=y-drag.p[1];
   if(Math.abs(dx)+Math.abs(dy)>6||drag.moved){drag.moved=true;drag.next=pan(dx,dy);
    if(!queued)queued=requestAnimationFrame(()=>{queued=0;if(c.isConnected&&drag?.next)v.pan(drag.next,true)})}
   return
  }
  const a=hit(x,y);c.title=a?.t?.name||v.spots[a?.j]?.[0]||'드래그로 이동 · 휠로 확대';c.style.cursor=a?'pointer':'grab'
 };
 c.onpointerup=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const save=drag;drag=null;
  if(save.moved){v.pan(save.next,false);return}
  const choice=hit(...coords(e));
  if(choice?.t)v.visit(choice.t.i);else if(choice)v.jump(choice.j)
 };
 c.onpointercancel=()=>{drag=null;v.pan(focus,false)};
 c.onwheel=e=>{if(!e.deltaY||e.ctrlKey)return;e.preventDefault();v.zoomBy(e.deltaY>0?-1:1)};
 c.onkeydown=e=>{
  const by={ArrowDown:[0,-48],ArrowUp:[0,48],ArrowLeft:[72,0],ArrowRight:[-72,0]}[e.key];
  if(by){e.preventDefault();e.stopPropagation();v.pan(pan(...by),false)}
  if(['+','=','-'].includes(e.key)){e.preventDefault();v.zoomBy(e.key==='-'?-1:1)}
 };

}
const chapters={city:'항구 개발',people:'선수 인연',fans:'응원석',legacy:'왕조',study:'내 감독실',studio:'특집 방송',dna:'전술 DNA',away:'유럽 원정',book:'감독 자서전'};
const decks=['유스 부두','트로피 광장','레전드 거리','야시장'],ties=['멘토 → 제자','라이벌','주장 계승','등번호 계승','은퇴 후 코치','은퇴 후 홍보대사'],items=['비워 두기','우승컵','유니폼','액자','화분','공','전술판'],venues=['오크 서재','원정 라운지','심야 편집실'];
const towns=[['도시 선택',0,0],['런던',162,130],['브래드포드',148,101],['버밍엄',151,118],['맨체스터',139,106],['글래스고',128,80],['더블린',103,106],['마드리드',139,238],['바르셀로나',178,225],['리스본',90,248],['파리',180,162],['암스테르담',210,125],['브뤼셀',198,142],['뮌헨',253,171],['도르트문트',225,140],['베를린',272,120],['밀라노',236,196],['로마',263,220],['나폴리',283,232],['빈',292,172],['포르투',98,229],['오슬로',241,53],['이스탄불',405,241],['아테네',353,256],['코펜하겐',258,97],['바르샤바',320,124]];
const forms=['4-2-3-1','4-3-3','4-4-2','4-1-4-1','4-2-4','3-4-2-1','3-5-2','3-4-3','5-3-2','5-4-1','4-3-1-2','4-4-1-1','4-2-2-2','4-1-2-1-2','3-2-4-1'];
const size={build:4,tie:96,fan:1,hall:64,room:1,dna:320,pin:50,rank:80,end:1};
function create(X){
 const {m,d,p,sel,people,life20,years20,day,fmt,esc,arr,num,summary,form,make,options,row,block,line,grid,empty,metric,brief,tint,$,save,realFace,film,art,info}=X;
 const mode=sel.arc,log=p.log30||[],of=k=>log.filter(x=>x.k===k),find=(k,r='-')=>of(k).find(x=>x.r===r)?.a||[],by=(k,r)=>log.find(x=>x.k===k&&x.r===r);
 const pick=(key,values,v,h)=>options('z'+key,values.map((x,i)=>[''+i,x]),''+v,h);
 const zap=(key,title)=>make('z:'+key,title),undo=(k,x)=>zap('undo:'+log.indexOf(x),'취소');
 const desc=s=>'<p>'+esc(s)+'</p>',note=s=>'<div class="n30">'+esc(s)+'</div>',input=(key,value,cap,title)=>'<label class="ctl20">'+esc(title)+'<input id="a30'+key+'" maxlength="'+cap+'" value="'+esc(value)+'"></label>';
 const get=(key,n)=>brief($('#a30'+key)?.value||'',n).trim(), name=x=>x.name+' · '+x.id;
 const roster=people(),who=x=>roster.find(y=>y.id===x),person=(key,v,t,skip)=>options('z'+key,roster.filter(x=>x.id!==skip).map(x=>[x.id,name(x)]),v,t);
 const first=who(sel.zA)||who(sel.who)||who(p.focus)||roster[0],second=roster.filter(x=>x!==first).find(x=>x.id===sel.zB)||roster.find(x=>x!==first),fav=who(sel.zFav)||who(find('fan')[0])||first;
 const hall=of('hall'),fans=find('fan'),season=m.season,date=m.today,club=m.club,ink=!art;
 const year=years20();
 const role=({square:art?'fan':'history',memo:'player',homecoming:'memoir',terrace:art?'fan':'board',gazette:art?'paper':'history',pair:art?'review':'board',golden:'history',editor:art?'coach':'board',decade:'memoir',vault:'history',street:'fan',family:'player',lab:'review',recruit:'scout',tour:'review',edit:'film',council:'board',access:'history',city:'board',people:'player',fans:'fan',legacy:'history',study:'board',studio:'interview',dna:'review',away:'review',book:'memoir'})[mode];
 const good=(k,r,a,msg)=>{if(!by(k,r)&&of(k).length>=size[k]){info('보관함이 찼어요. 먼저 한 건을 지워 주세요.');return}
 save(q=>q.log30=[...log.filter(x=>x.k!==k||x.r!==r),{k,r,a,date,s:season}],msg)};
 const remove=x=>save(q=>q.log30=log.filter(v=>v!==x),'선택한 기록을 지웠어요.');
 const fansongs=['끝까지 함께, '+club+'!','저 멀리서 여기까지, 오늘도 우리 곁에','한 골 더, 한 번 더, 우리 동네를 위해'];
 
 const banner=fans[2]||club+' · 언제나 함께',song=fans[1]||fansongs[0];
 const projects=of('build'),wins=summary(m.games).W,cash=24+Math.min(96,m.all.length*2+m.cups.length*6)-projects.length*24;
 const g=m.games[0],last=g?g.opp+'전 '+g.gf+'–'+g.ga:'시즌 개막을 기다리며';
 const status=()=>line(metric('공식전',m.all.length+'경기',form(m.all)),metric('우승',m.cups.length+'회','구단 수집 기록'),metric('헌액',hall.length+'명','감독 선정'));
 function city(){
  const hour=+sel.zHour||0,round=hour|| (m.next[0]?.date===date?2:g?.date===date?3:1);
  const peak=round===2||round===3,festival=m.cups.some(t=>t.s===season)?'우승 퍼레이드':by('build','3')?'야시장':round===3?'팬의 밤':'광장 장터';
  const base=10+Math.min(35,wins)+projects.length*4;
  const shops=['서포터 펍','팬숍','원정 호텔','유스 상점'].map((n,i)=>{
   const visits=Math.round((base+[3,9,1,0][i])*[[1,1,1,1],[.4,1,.7,1.4],[1.6,2,1.6,.8],[2.3,.5,1.4,.3]][round][i]*(by('build',''+[3,2,1,0][i])?1.4:1));
   return {n,visits,total:visits*[4,8,12,3][i]}
  });
  return grid(block('마을 예산',line(metric('잔여',cash+' P','사업당 24 P'),metric('오늘 행사',festival,peak?'경기 특수':'평일 풍경'))+note('기본 24 P에 기록된 경기당 2 P, 우승당 6 P를 더해 최대 120 P까지 지급해요. FM 재정과 무관한 테마 전용 예산이에요.')+decks.map((x,i)=>{const t=by('build',''+i);return line('<b>'+x+'</b>',t?esc(t.date)+'　'+undo('build',t):cash>=24?zap('build:'+i,'착공 · 24 P'):'예산 대기')}).join('')+make('wmode:map','부두 지도 보기 ▸','gold')),
  block('시민의 하루',pick('Hour',['오늘','아침','킥오프 전','경기 후'],hour,'방문 시각')+desc(['','학교 앞 빵집 → 아카데미 → 팬숍','기차역 → 팬숍 → 홈구장','홈구장 → 서포터 펍 → 부두'][round])+shops.map(x=>row(x.n,x.visits+'명',x.total+' G')).join('')+note('가상 상권 · 관람 시각과 승수, 개발한 구역에 따라 손님 수와 매출이 달라져요. 시각을 바꿔도 예산은 늘지 않아요.')+make('door:'+(round===3?0:1),'가게 둘러보기')))
 }
 function relations(){
  if(!first)return empty('아이디가 확인된 선수부터 인연을 남길 수 있어요.');
  const i=+sel.zTie||0,solo=i>=4;
  const card=x=>{const v=x.sq||x.leg||x.y||{},events=life20(x);
   return block(x.name,'<div class="profile30">'+(realFace(x)||'<i>'+esc(v.number||'★')+'</i>')+'<div>'+esc(x.sq?'현역 명단':x.leg?'구단 기록':'보관 선수')+'<b>'+esc([v.pos||v.position,v.apps!=null?v.apps+'경기':'',v.goals!=null?v.goals+'골':''].filter(Boolean).join(' · ')||'기록 대기')+'</b></div></div>'+events.slice(-3).map(a=>row(a.date,a.tag,a.who)).join('')+(people().some(t=>t.id===x.id)?make('who:'+x.id,'선수 일지 열기'):note('인연 기록으로 보관한 선수')))};
  const related=of('tie').filter(x=>x.a[0]===first.id||x.a[1]===first.id);
  const shared=second&&!solo?year.filter(t=>[first,second].every(x=>t.r.some(q=>q[0]===x.id&&q[3]>0))).map(t=>t.s):[];
  return block('내가 기억하는 관계',line(person('A',first.id,'중심 선수'),pick('Tie',ties,i,'관계'),!solo&&second?person('B',second.id,'상대 선수',first.id):'',solo||second?zap('link','인연 기록'):'')+note('감독이 직접 남기는 이야기예요. '+(shared.length?'두 선수의 출전이 모두 기록된 시즌은 '+shared.join(', ')+'입니다. 같은 경기 출전 여부는 알 수 없어요.':'같은 시즌 출전 기록이 있는 경우에만 함께 표시해요.')))+grid(card(first),solo||!second?'':card(second))+
  block(first.name+'의 인연',related.length?related.map(x=>line(row(x.date,x.a[3],ties[+x.a[2]],x.a[4]),undo('tie',x))).join(''):empty('멘토나 라이벌을 선택하거나, 은퇴 후 두 번째 진로를 기록해 보세요.'))
 }
 function terrace(){
  const i=+sel.zGroup||0,f=summary(m.games.slice(0,5)),mood=f.W>f.L?'상승세':f.L>f.W?'반전이 필요한 때':'팽팽한 흐름';
  const voices=['최근 다섯 경기 이내에 '+f.W+'승이에요. '+(f.W>f.L?'오늘도 목이 쉬도록 응원합시다.':'이런 날 더 크게 부릅시다.'),m.pupils.size?'우리 유스 출신 '+m.pupils.size+'명에게도 응원이 들렸으면 좋겠어요.':'다음 데뷔전엔 우리 응원기를 들고 갈게요.',g?'지난 경기 '+g.ga+'실점. '+(g.ga?'다음엔 뒷공간을 봐야겠네요.':'한 번 더 무실점으로 가죠!'):'다음 경기에서는 어느 쪽 측면이 열릴까요?',m.next[0]?m.next[0].opp+'전에는 다 같이 머플러를 들어요.':'다음 원정 공지가 올라오면 바로 표를 구할게요.'];
  return '<div class="flag30"><small>'+esc(fans[3]||'HOME END')+'</small><strong>'+esc(banner)+'</strong>'+esc(song)+'</div>'+grid(
  block('나의 응원석',line(fav?person('Fav',fav.id,'팬의 영웅'):'',pick('Song',['한목소리','원정 응원','추가 득점'],sel.zSong||0,'추천 응원가'))+input('Song',sel.draftSong??(sel.zSong==null?song:fansongs[+sel.zSong]),80,'응원가')+input('Flag',sel.draftFlag??banner,60,'걸개 문구')+zap('sing','영웅과 응원 문구 저장')),
  block('관중석 이야기',pick('Group',['오랜 팬','유스 팬','전술 팬','원정단'],i,'서포터 그룹')+desc('“'+voices[i]+'”')+note('가상 팬 대화 · '+last+' / '+mood)+line(zap('reply:1','믿어 주세요'),zap('reply:2','다음 경기에 집중하죠'))+(sel.zReply?desc(+sel.zReply===1?'“그럼 다음 경기에도 우리 자리를 지킬게요!”':'“좋아요. '+(m.next[0]?.opp||'다음 상대')+'전에서 봐요.”'):'')+make('door:0','서포터 펍 ▸')))
 }
 function streak(){
  const cups=new Map();for(const x of m.cups)if(/^\d{4}/.test(x.s)){if(!cups.has(x.n))cups.set(x.n,new Set());cups.get(x.n).add(+x.s.slice(0,4))}
  let best=0,title='우승 대회 미확인',end=0;
  for(const [n,ys] of cups){let last=0,k=0;for(const y of [...ys].sort((a,b)=>a-b)){k=y===last+1?k+1:1;last=y;if(k>best){best=k;title=n;end=y}}}
  return {best,title,end}
 }
 const voice=()=>{const v=summary(m.games),n=m.games.length;
 return !n?'공식전 대기':v.gf>=2*n&&v.ga<=n?'공수 균형':v.gf>=2*n?'공격 중심':v.ga<=n?'수비 중심':'접전형'};
 function legacy(){
  const {best,title,end}=streak(),v=summary(m.games);
  const manual='<details class="ym-picks"><summary>감독이 고른 이름 ('+hall.length+'명)</summary>'
   +(first?line(person('A',first.id,'헌액할 선수'),zap('hall','헌액')):'')
   +(hall.length?hall.map(x=>line(row(x.date,x.a[0],x.a[1]),undo('hall',x))).join(''):empty('오랫동안 기억할 선수를 직접 선택하세요.'))
   +make('arc:book','감독의 회고록 ▸')+'</details>';
  const medals=Y.matchOn()?'':Y.modPiece('mgrcard','hall',[d,null,null,true]);
  return block('명예의 전당',medals+manual)+status()+block('같은 대회 최장 연속 우승',line(metric(title,best?best+'시즌 연속':'—',best?(end-best+1)+' – '+end+' 시작 시즌':''),metric('올 시즌의 색깔',voice(),v.gf+'득점 '+v.ga+'실점'))+note('동일 대회명과 연속된 시즌 시작 연도만 세요. 경기당 2득점 이상과 1실점 이하를 각각 공격과 수비 기준으로 삼았어요.')+year.slice(-8).reverse().map(x=>row(x.s,x.div||'—',x.rank?x.rank+'위':'—',x.t.join(' · ')||'')).join(''))
 }
 function study(){
  const a=find('room'),theme=+(sel.zStyle??a[0]??0),layout=Array.from({length:4},(_,i)=>+(sel['zShelf'+i]??a[1+i]??[3,1,2,4][i]));
  return '<div class="s30" data-room="'+theme+'" style="--wall:'+['#503333','#163751','#221a3c'][theme]+'"><canvas width="450" height="146" aria-label="감독의 서재와 트로피 선반"></canvas><div>'+esc(club)+'　/　'+esc(venues[theme])+'</div></div>'+
  grid(block('진열장',line(pick('Style',venues,theme,'실내 테마'),...layout.map((x,i)=>pick('Shelf'+i,items,x,'전시물 '+(i+1))),zap('room','배치 저장'))+note('기념용 소품입니다. 공식 우승 기록은 왕조에서 확인하세요.')),
  block('구단주와의 가상 회의',pick('Agenda',['계약 관리','성적 점검','차세대 선수'],sel.zAgenda||0,'회의 안건')+desc([m.exp.length?'180일 안에 계약이 끝나는 선수가 '+m.exp.length+'명입니다. 이번 주에 누구부터 만날까요?':'현재 기록에서 180일 이내 만료 대상이 확인되지 않습니다.',form(m.games)+'입니다. 다음 상대를 앞두고 경기당 실점을 검토합시다.',m.pupils.size+'명의 유스 이력이 있군요. 출전 기록부터 검토합시다.'][+sel.zAgenda||0])+make(art?['tab:scout','arc:dna','tab:class'][+sel.zAgenda||0]:'tab:hero','기록으로 이동')))
 }

 const shows=['매치 리뷰','이적시장 속보','시즌 결산','더비 특집'];
 const opps=[...new Set([...m.next,...m.all].map(x=>x.opp).concat(arr(d.table).map(x=>x.team)).filter(x=>x&&x!==club))].sort();
 const opp=opps.includes(sel.zTarget)?sel.zTarget:opps[0],series=m.all.filter(x=>x.opp===opp);
 const target=()=>opps.length?options('zTarget',opps.map(s=>[s,s]),opp,'상대 구단'):'';
 function script(){
  const index=+sel.zShow||0,title=shows[index],games=index===3?series:m.games;
  const v=summary(games),x=games[+sel.zFixture||0]||games[0];
  const list=index===2&&!games.length&&!m.cups.some(h=>h.s===season)?[]:index===1?[...m.arrive.map(h=>[day(h.date),'합류',h.player||h.name,h.club||h.from]),...m.away.map(h=>[day(h.date),'작별',h.player||h.name,h.to||h.club])].sort((a,b)=>a[0].localeCompare(b[0])).slice(-10):
  index===2?[[season,'시즌 성적',form(games),v.gf+'득점 '+v.ga+'실점'],...m.cups.filter(h=>h.s===season).map(h=>[h.s,'우승',h.n,club])]:
  index===3?series.slice(0,5).reverse().map(h=>[h.date,h.comp,h.opp+'전 '+h.gf+' – '+h.ga,club+' 기준']):
  x?[[x.date,x.comp,x.opp+'전 '+x.gf+' – '+x.ga,x.home==null?'장소 미상':x.home?'홈':'원정']]:[];
  const question=['결과를 가른 지표를 하나 꼽는다면?','다음 보강은 어느 포지션인가요?','올 시즌 우리 팀의 특징은 무엇인가요?','맞대결에서 배운 점이 있다면요?'][index];
  const answers=[x?['득점에 집중했습니다. '+x.gf+'골을 넣었어요.','수비부터 보겠습니다. '+x.ga+'실점했어요.']:[],['만료 예정 '+m.exp.length+'명부터 점검합니다.','확인한 후보 '+m.pool.length+'명을 검토 중입니다.'],[voice()+'의 색깔이 보였습니다.',form(games)+'를 기록했습니다.'],['맞대결에서 총 '+v.gf+'득점했습니다.','실점은 모두 '+v.ga+'골입니다.']][index];
  return {index,title,question,answers,games,parts:list.map(([date,tag,title,body])=>({date,tag:tag||'공식전',title,body:body||''}))}
 }
 function studio(){
  const {index,title,question,answers,games,parts}=script();
  return line(pick('Show',shows,index,'프로그램'),index===3?target():index===0&&games.length?pick('Fixture',games.map(x=>x.date+' · '+x.opp),sel.zFixture||0,'경기'):'')+
  '<div class="flag30 news30"><small>YTV　/　'+esc(title)+'　　'+esc(date)+'</small><strong>'+esc(parts.at(-1)?.title||'자료 대기')+'</strong>'+esc(club)+'</div>'+
  (parts.length?grid(block('방송 순서',parts.map(x=>row(x.date,x.tag,x.title,x.body)).join('')+zap('show','다큐로 재생 · 영상 저장')),
  block('가상 기자회견',desc(question)+line(...answers.map((v,i)=>zap('answer:'+i,v)))+(sel.zAnswer!=null?note('내일자 가상 지면　/　'+club+' 감독 “'+answers[sel.zAnswer]+'”')+desc(+sel.zAnswer?'기자　다음 경기 준비에 어떤 변화가 있을까요?':'기자　선수들과 공유할 첫 과제는요?')+line(zap('plan:0','회복 우선'),zap('plan:1','전술 점검'))+(sel.zPlan!=null?desc('발표한 계획 · '+['회복 우선','전술 점검'][sel.zPlan]):''):''))):empty('이 주제에는 아직 확인된 기록이 없어요.'))
 }
 const signature=g=>JSON.stringify([g.season,g.date,g.opp,g.comp,g.home,g.gf,g.ga,g.res]);
 const formation=s=>{const z=brief(s).match(/\b[3-5](?:-[1-6]){2,4}\b/)?.[0];return z&&z.split('-').reduce((a,b)=>a+ +b,0)===10?z:''};
 let sample;
 function percentage6(x,h){
  const a=x.hPoss??x.homePossession,b=x.aPoss??x.awayPossession;
  return [a,b].every(t=>Number.isFinite(t)&&t>=0&&t<=100)&&Math.abs(a+b-100)<.51?(h?a:b):null
 }
 function analysis(){
  if(sample)return sample;
  const lookup=sel.reportIndex30||new Map(),key=(date,opp,comp)=>JSON.stringify([date,opp,comp]);
  if(!p.world.safe&&!sel.reportIndex30)try{
   const all=arr(Y.loadJson(Y.careerKey(d,'matches'),{})?.list);
   for(const x of all){
    const h=x.home===club;if(h===(x.away===club)||x.mineHome!=null&&x.mineHome!==h||!m.past(x.date)||x.live&&!x.done)continue;
    const k=key(day(x.date),h?x.away:x.home,x.comp||'');
    const members=a=>arr(a).filter(t=>X.pid(t)).map(t=>({id:X.pid(t),n:brief(t.name,80),g:ints(t.goals,0,50)?t.goals:null,role:brief(t.role,42)||(brief(t.pos||t.position,32)?'포지션 '+brief(t.pos||t.position,32):''),assist6:ints(t.assists,0,50)?t.assists:null,min:ints(t.mins??t.minutes,0,180)?t.mins??t.minutes:null,rating:num(t.rating??t.avg)}));
    lookup.set(k,lookup.has(k)?null:{h,poss6:percentage6(x,h),members:members(h?x.hMen:x.aMen),visitors:members(h?x.aMen:x.hMen),mgr:brief(h?x.aMgr:x.hMgr,80),gf:h?x.hs:x.as,ga:h?x.as:x.hs,a:formation(x.shape)||formation(x.shape?.name)||formation(x.form),b:formation(x.oppForm)})
   }
   sel.reportIndex30=lookup
  }catch(_){lookup.clear()}
  const result=m.all.slice(0,900).map(x=>{
   const r=signature(x),mark=find('dna',r),v=lookup.get(key(x.date,x.opp,x.comp)),report=v&&v.gf===x.gf&&v.ga===x.ga&&(x.home==null||x.home===v.h)?v:null;
   const reason=p.world.safe?'안전 모드 · 보고서 제외':v===null?'중복 보고서':!v?'날짜·대회·상대 일치 없음':v.gf!==x.gf||v.ga!==x.ga?'스코어 불일치':!report?'장소 불일치':!report.a?'일치 · 전형 없음':'날짜·상대·대회·득실 일치';
   return {...x,r,mark,reason,poss6:report?.poss6,members:report?.members,visitors:report?.visitors,mgr:report?.mgr,auto:report?.a||'',autoB:report?.b||'',a:mark[0]||report?.a||'',b:mark[1]||report?.b||'',side:mark[2],player:mark[3]}
  });
  const cur=result[+sel.zMatch||0]||result[0],f=result.filter(t=>(!sel.zAgainst||t.b===sel.zAgainst)&&(!sel.zVenue||t.home===(sel.zVenue==='h')));
  const group=(key,g)=>[...new Set(g.map(x=>x[key]).filter(Boolean))].map(k=>[k,g.filter(x=>x[key]===k)]).sort((a,b)=>b[1].length-a[1].length);
  return sample={cur,result,f,group}
 }
 function dna(){
  const {cur:x,result,f,group}=analysis();if(!x)return empty('공식 경기가 쌓이면 전술을 비교할 수 있어요.');
  const vals=[...new Set([...forms,...result.flatMap(x=>[x.a,x.b]).filter(Boolean)])].map(n=>[n,n]);
  const choose=(id,h,index,auto)=>options(id,[['','자동 · '+(auto||'미확인')],...vals],sel[id]??x.mark[index]??'',h);
  function stats(label,a){
   if(!a.length)return row(label,'표본 없음');
   const n=a.length,t=summary(a);
   return row(label,n+'경기',form(a),Math.round(t.W*100/n)+'%',(t.gf/n).toFixed(2)+' / '+(t.ga/n).toFixed(2))
  }
  const groups=group('a',f),marked=of('dna'),bySeason=group('season',f).sort((a,b)=>b[0].localeCompare(a[0]));
  return block('경기별 전술 수첩',line(pick('Match',result.map(x=>x.date+' · '+x.opp+' '+x.gf+'–'+x.ga),sel.zMatch||0,'경기 선택'),'<b>우리</b>',choose('zMine','우리 포메이션',0,x.auto),'<b>상대</b>',choose('zTheirs','상대 포메이션',1,x.autoB),options('zRB',[['','오른쪽 미표시'],['high','윙백 한 칸 위'],['low','수비 라인 유지']],sel.zRB??x.side??'','오른쪽 배치'),options('zUsed',[['','주목 선수 없음'],...roster.map(x=>[x.id,name(x)])],sel.zUsed??x.player??'','직접 확인한 출전 선수'),zap('mark','이 경기 저장'),x.mark.length?zap('erase','표시 지우기'):'')+
  note('우리 팀 '+(x.a||'미확인')+' · '+(x.mark[0]?'감독 표시':x.auto?'경기 보고서':'자료 없음')+'　/　상대 '+(x.b||'미확인')+' · '+(x.mark[1]?'감독 표시':x.autoB?'경기 보고서':'자료 없음')+'　/　직접 표시 '+marked.length+'건. 보고서의 한 시점이며 경기 전체를 대표하지 않을 수 있어요.'))+
  line(options('zAgainst',[['','모든 상대 전형'],...vals],sel.zAgainst||'','상대 전형 필터'),options('zVenue',[['','홈과 원정'],['h','홈'],['a','원정']],sel.zVenue||'','경기 장소'),make('tab:tactics','전술판 ▸'))+
  grid(block('우리 전형별 성적',note('경기 수 · 승무패 · 승률 · 경기당 득점 / 실점')+(groups.map(([k,a])=>stats(k,a)).join('')||empty('전형이 확인된 경기가 없어요.'))+stats('미확인',f.filter(x=>!x.a))),
  block('오른쪽 윙백 실험',stats('한 칸 위',f.filter(x=>x.side==='high'))+stats('기본 위치',f.filter(x=>x.side==='low'))+note('직접 표시한 경기만 비교해요. 상대 전력과 동시 변경을 통제하지 않은 관찰치입니다.')))+
  grid(block('시즌별 최다 사용 전형',bySeason.slice(0,12).map(([s,a])=>{const top=group('a',a)[0];return top?stats(s+' · '+top[0],top[1]):row(s,'미확인')}).join('')),
  block('선수와 전형',first?person('A',first.id,'전형별 비교 선수')+(group('a',f.filter(x=>x.player===first.id)).map(([k,a])=>stats(k,a)).join('')||empty('주목 선수와 우리 전형을 함께 기록해 보세요.'))+note('주목 선수로 직접 표시한 경기의 팀 성적이에요. 개인 능력 평가는 포함하지 않아요.'):''),
  block('선택한 경기 전후',stats('직전 5경기',f.filter(a=>a.date<x.date).slice(0,5))+stats('당일부터 5경기',f.filter(a=>a.date>=x.date).slice(-5))+note(x.date+' 기준 · 현재 필터 적용')))+
  (marked.length?'<details><summary>저장한 표시 관리</summary>'+marked.map(r=>line(row(r.date,r.a[4],r.a[0],r.a[1]),undo('dna',r))).join('')+'</details>':'')
 }
 function atlas(){
  const team=arr(d.table).filter(t=>t.team===opp),now=team.length===1&&Number.isInteger(team[0].pos)&&team[0].pos>0?team[0]:null,div=brief(d.division||'',80);
  const ranks=of('rank').filter(t=>t.a[0]===opp&&t.a[1]===div&&t.s===season).reverse(),old=ranks.find(t=>t.date<date),diff=now&&old&&div?+old.a[2]-now.pos:null;
  const pins=of('pin'),t=+(sel.zTown??find('pin',opp)[0]??0),pos=towns[t],v=summary(series);
  const dot=(town,active,label)=>'<g transform="translate('+town[1]+','+town[2]+')"><title>'+esc(label)+'</title><circle r="7" fill="'+(active?'#ffba66':'#89e2c5')+'" stroke="#112c43" stroke-width="2"/><circle r="2" fill="#fff"/></g>';
  const map='<svg viewBox="0 0 480 300" aria-label="유럽 도시 약도" role="img"><defs><pattern id="g30" patternUnits="userSpaceOnUse" width="22" height="22"><path d="M22 0H0V22" stroke="#79b7d133" fill="none"/></pattern></defs><rect width="480" height="300" fill="#123049"/><rect width="480" height="300" fill="url(#g30)"/><g fill="#367478" stroke="#7cbaac" stroke-linejoin="round"><path d="M474 0H345L310 31 333 54 298 62 285 97 251 115 239 91 231 98 230 116 206 125 193 143 173 153 143 151 164 175 153 202 101 198 84 253 128 267 199 217 194 205 220 204 239 210 268 239 286 243 261 211 254 188 285 213 308 220 355 275 366 258 346 232 405 243 406 218 387 197 418 175 474 162Z"/><path d="M300 0L212 48 224 72 241 57 250 89 270 69 266 45 312 10Z M129 64L116 83 136 93 132 111 114 134 171 135 180 116 157 108 144 85 157 71Z M98 92L78 121 109 118 116 99Z M413 234L470 215 469 263 379 269Z"/></g>'+pins.filter(x=>x.r!==opp).map(x=>dot(towns[x.a[0]],false,x.r)).join('')+(opp&&pos&&t?'<path d="M'+pos[1]+' '+pos[2]+'V'+(pos[2]-16)+'" stroke="#ffbd78"/>'+dot(pos,true,opp)+'<text x="'+pos[1]+'" y="'+(pos[2]-21)+'" text-anchor="middle" font-size="14" fill="#fff">'+esc(pos[0])+'</text>':'')+'</svg>';
  return grid(block('원정 수첩',map+note('유럽 주요 도시 약도 · 주황색은 선택 미리보기, 민트색은 저장한 도시입니다. 위치는 직접 지정한 근사치입니다.')),
  block('라이벌 도시',opp?line(target(),pick('Town',towns.map(x=>x[0]),t,'유럽 도시'),t?zap('pin','위치 저장'):'')+line(metric('맞대결',form(series),v.gf+'득점 '+v.ga+'실점'),metric('현재 순위',now?now.pos+'위':'—',diff==null?'이전 기록 대기':diff===0?'유지':Math.abs(diff)+'계단 '+(diff>0?'상승':'하락')))+
  (now?zap('rank','오늘 순위 기록'):'')+ranks.slice(0,4).map(x=>row(x.date,x.a[2]+'위',x.a[1])).join('')+series.slice(0,4).map(x=>row(x.date,x.comp,x.gf+'–'+x.ga)).join('')+zap('derby','맞대결 특집 ▸'):empty('상대가 확인되면 원정 도시를 표시하세요.')))+block('저장한 원정지',pins.map(x=>line(row(x.r,towns[x.a[0]][0]),undo('pin',x))).join('')||empty('저장한 도시가 없어요.'))+(of('rank').length?'<details><summary>순위 기록 관리</summary>'+of('rank').map(x=>line(row(x.date,x.a[0],x.a[2]+'위'),undo('rank',x))).join('')+'</details>':'')
 }

 function memoir(){
  const records=[...m.seasons].sort((a,b)=>a.season.localeCompare(b.season)),v=summary(m.all),out=[],ret=of('end')[0];
  function add(date,tag,title,body,kind='open'){out.push({date,tag,title,body,kind})}
  const start=records[0],peak=[...m.all].sort((a,b)=>(b.gf-b.ga)-(a.gf-a.ga))[0],titles=streak();
  add(start?.season||year[0]?.s||season,'01　출발',start?.club||club,start?'확인할 수 있는 첫 시즌은 '+start.season+' 시즌, '+start.club+' 시절이다. '+(start.division?'그때의 무대는 '+start.division+'였다.':''):'처음 펼친 노트에는 '+club+'의 이름이 적혀 있다.');
  const trail=records.filter((t,i)=>i&&t.club!==records[i-1].club);
  for(const t of trail.slice(-6))add(t.season,'새 유니폼',t.club,t.season+' 시즌에 나는 '+t.club+'의 지휘봉을 잡았다.');
  if(m.all.length)add(date,'02　터치라인',club+' · '+m.all.length+'경기',club+'에서 남긴 공식전 기록은 '+form(m.all)+'. 우리는 '+v.gf+'골을 넣고 '+v.ga+'골을 내줬다.');
  if(peak?.res==='W'&&peak.gf>peak.ga)add(peak.date,'기억에 남은 승리',peak.opp+'전 '+peak.gf+' – '+peak.ga,'남아 있는 경기 중 가장 큰 점수 차로 이긴 날이다. '+(peak.comp||'공식전')+'에서 우리는 '+(peak.gf-peak.ga)+'골 차로 앞섰다.','match');
  if(titles.best)add(''+titles.end,'03　트로피',titles.title,club+'의 우승 기록 가운데 '+titles.title+'에서 '+(titles.best>1?titles.best+'시즌 연속 정상에 섰다.':'정상에 오른 시즌이 있다.'));
  for(const t of hall.slice(-6))add(t.date,'04　명예의 전당',t.a[0],'나는 '+t.a[0]+'의 이름을 구단 명예의 전당에 남겼다. '+t.a[1],'player');
  add(ret?.date||date,'05　에필로그',ret?'마지막 인사':'다음 장을 기다리며',ret?.a[0]|| (ret?'내 감독 노트를 여기서 덮는다.':'이 글을 쓰는 지금도 '+club+'의 이야기는 계속된다.'),'end');
  return out
 }
 function book(){
  const ret=of('end')[0];
  return '<div class="book30"><small>THE TOUCHLINE　 /　'+esc(d.manager||'감독')+'</small><h2>'+esc(club)+'에서 보낸 날들</h2>'+memoir().map(x=>'<section><small>'+esc(x.date)+'　'+esc(x.tag)+'</small><h3>'+esc(x.title)+'</h3>'+desc(x.body)+'</section>').join('')+'</div>'+
  block('나의 감독 기록',note('구단 기록으로 쓴 회고 초안입니다. 은퇴는 기념 표시예요. 이후에도 기록을 반영하며 게임은 계속됩니다. HTML과 다큐에는 헌액자와 저장한 마지막 인사가 포함됩니다.')+line(ret?zap('resume','은퇴 기념 취소'):input('Farewell',sel.zFarewell||'',140,'마지막 인사')+zap('retire',sel.zConfirm?'은퇴 기념 확정':'은퇴 기념 남기기'),zap('html','자서전 HTML 저장'),zap('movie','다큐로 재생 · 영상 저장')))
 }
 function download(){
  const html='<!doctype html><html lang="ko"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(club)+' · 감독 자서전</title><style>body{margin:8vw auto;padding:20px;max-width:610px;background:#f5eddf;color:#2b2532;line-height:1.85;font-family:serif;overflow-wrap:anywhere}section{break-inside:avoid;border-top:1px solid #bca484;padding:22px 0}small{color:#783656}h2{font-size:2rem}h3{margin:4px 0}</style>'+$('.book30').outerHTML+'<footer>야고비 · 게임 공개 기록과 감독의 직접 입력으로 만든 회고록</footer></html>';
  const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='Yagobi-Memoir-'+date+'.html';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
 }
 // V31–100. Everything here runs from a user-opened panel.
const sections={vault:'보관함',street:'경기일 거리',family:'선수 계보',lab:'전술 비교',recruit:'영입 회고',tour:'원정 일지',edit:'방송 편집',council:'감독 회의',access:'화면·점검'};
const allowed=art?Object.keys(sections):['vault','family','edit','council','access'];
const manual=p.h100?.entries||[],history=k=>manual.filter(t=>t.k===k),saved=(k,id)=>history(k).find(t=>t.id===String(id))?.values||[];
const actions={},B=(a,t,c='')=>make('z:x'+a,t,c),sub=(a,t)=>make('arc:'+a,t),text100=x=>brief(x,400),ints=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const f100=(label,k,v='',length=180,type='text')=>'<label class="ctl20">'+esc(label)+'<input type="'+type+'" id="v100'+k+'" value="'+esc(v)+'" maxlength="'+length+'"></label>';
const field=k=>$('#v100'+k)?.value.trim()||'',fmt100=a=>Math.ceil(a/1024).toLocaleString('ko-KR')+' KB';
const alert100=t=>{info(t);return true};
function record(k,id,values,msg){
 id=String(id);const rest=manual.filter(t=>t.k!==k||t.id!==id);
 if(rest.length>=360)return alert100('최대 360개까지 보관합니다. 보관함에서 기록을 정리해 주세요.');
 return save(q=>q.h100={...(q.h100||X.init()),entries:[...rest,{k,id,day:date,values:values.map(x=>String(x).slice(0,480))}]},msg||'감독 기록을 저장했어요.')
}
function settings100(edit,msg){
 return save(q=>{const h={...(q.h100||X.init())};edit(h,q);q.h100=h},msg)
}
const titles100={vault:'어떤 기록을 이어갈까요?',street:'우리 동네의 하루',family:'한 유니폼, 세 세대',lab:'한 자리의 차이',recruit:'영입 노트를 다시 펼치면',tour:'원정길에서',edit:'편집실에서 만나는 시즌',council:'오늘의 감독 회의',access:'내게 맞는 야고비'};
const clue=(l,v)=>'<span class="chip100">'+esc(l)+'　<b>'+esc(v)+'</b></span>';
const title100=()=>'<header class="head100"><div><small>'+esc(sections[mode])+'</small><h2>'+esc(titles100[mode])+'</h2></div>'+clue(season,club)+'</header>';
const download100=(str,name,type)=>{const u=URL.createObjectURL(new Blob([str],{type})),a=document.createElement('a');a.href=u;a.download='Yagobi-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(u),8000);return false};
const years100=()=>year.filter(x=>!x.date||x.date<=date);
function fix100(q,db){
 if(!q||db.valid(q)||q.date>date)return;
 const pairs=[[q,[]],[q.world,['world']],[q.h100,['h100']]];
 let total=0;
 for(const [obj,path] of pairs){
  for(const k of Object.keys(obj||{})){
   const a=obj[k];if(!Array.isArray(a)||a.length>620||!a.length)continue;
   const strip=b=>path.length?{...q,[path[0]]:{...obj,[k]:b}}:{...q,[k]:b};
   if(!db.valid(strip([])))continue;
   const index=a.findIndex(t=>!db.valid(strip([t])));
   if(index<0||a.filter(t=>!db.valid(strip([t]))).length!==1)continue;
   const recovered=strip(a.filter((t,i)=>i!==index));
   if(db.valid(recovered))return {recovered,label:[...path,k].join('.')+' · '+(index+1)+'번'}
  }
 }
}
function vault(){
 let db;try{db=X.vault()}catch(e){return empty('기록 저장소를 안전하게 열 수 없습니다. 원본은 변경하지 않았습니다.')}
 const {q,a,clubs}=db,good=t=>!!t&&db.valid(t),active=good(q)?q:null,issue=active?db.conflict(active):'',broken=q&&!active?fix100(q,db):null;
 const photos=p.world.photos,kind=x=>x?([x.book?.length||0,x.world?.seasons?.length||0,x.world?.photos?.length||0,x.log30?.length||0,x.h100?.entries?.length||0]):[0,0,0,0,0];
 const entries=[{name:'현재 기록',q},...a,...clubs],at=+sel.zVault||0,chosen=entries[at]||entries[0],t=chosen.q;
 const readable=good(t)&&t.date<=date,reason=good(t)?db.conflict(t):'검증 실패';
 const summary100=(t)=>{if(!good(t))return empty(t?'읽기 전용 · 검증 실패':'아직 기록이 없습니다.');
 const key=t.h100?.fixtures?.[0];
 return line(metric('저장 일자',t.date||'—'),metric('일지 · 시즌 · 사진',kind(t).slice(0,3).join(' / ')),metric('테마 · 감독 기록',kind(t).slice(3).join(' / ')))+note(t.date>date?'이후 시점의 사건과 결과는 숨겼어요.':key?'경기 키　'+key.join('　'):'저장한 경기 키가 없어요.')};
 const ticket=(verb,target,name,index=-1)=>{
  if(sel.pending100!==verb){sel.pending100=verb;info('비교 내용을 확인하고 한 번 더 눌러 주세요.');return}
  delete sel.pending100;try{db.swap(target,name,index)}catch(e){info(e.message||'원본 보존을 위해 전환을 중단했습니다.')}
 };
 actions.fork=()=>{
  if(field('Branch'))sel.branch100=field('Branch');const suffix=field('Branch')||'분기 전 '+(q?.date||date);
  const base=active&&!issue?active:{...db.defaults(),date};
  ticket('fork',{...base,date,h100:{...(base.h100||db.init()),fixtures:db.fixtures()}},suffix)
 };
 actions.restore=()=>{if(at&&readable&&!chosen.other&&!reason)ticket('restore',t,'교체 전 '+(q?.date||date),at-1)};
 actions.repair=()=>{if(broken)ticket('repair',broken.recovered,'격리 원본 '+date)};
 actions.undo=()=>{if(db.undo)X.rollback()};
 actions.photo=i=>{if(photos[i])save(q=>q.world={...p.world,photos:photos.filter((x,j)=>j!==+i)},'사진을 제외했어요. 이 창에서 실행 취소할 수 있습니다.')};
 actions.forget=i=>{if(manual[i])settings100(h=>h.entries=manual.filter((x,j)=>j!==+i),'기록을 정리했어요.')};
 const preview=at>0&&readable?row('차이 · 일지 / 시즌 / 사진 / 테마 / 감독',kind(t).map((x,i)=>{const n=x-kind(active)[i];return (n>0?'+':'')+n}).join(' / ')):'';
 const dates=day(sel.zAsOf)&&sel.zAsOf<=date?sel.zAsOf:date;
 const exact=t&&t.date<=date&&good(t)?t:null;
 const list=exact?[...(exact.world?.seasons||[]).map(x=>[x.date,x.s,x.div+' · '+(x.rank?x.rank+'위':'순위 미상')]),...(exact.book||[]).map(x=>[x.date,x.name,x.body]),...(exact.world?.manual||[]).map(x=>[x.date,x.name,x.tag]),...(exact.h100?.entries||[]).filter(x=>x.k!=='wai').map(x=>[x.day,x.k,x.values.slice(0,2).join(' · ')]),...(exact.log30||[]).map(x=>[x.date,x.s,x.a.filter(t=>t&&!/^\d+$/.test(t)).slice(0,2).join(' · ')])].filter(x=>x[0]&&x[0]<=dates).sort((a,b)=>b[0].localeCompare(a[0])):[];
 const term=sel.zQuery||'',filtered=list.filter(x=>x.join(' ').toLowerCase().includes(term.toLowerCase()));
 actions.search=()=>{sel.zQuery=field('Search');sel.zAsOf=day(field('Date'))||date;sel.zLimit=60};
 actions.more=()=>sel.zLimit=(sel.zLimit||60)+60;
 const confirm=(k,t)=>B(k,sel.pending100===k?'한 번 더 눌러 확정':t,'gold');
 return grid(block('커리어 보관함',pick('Vault',entries.map((e,i)=>(e.other?'이전 구단 · ':i?'보관 · ':'')+e.name+'　'+brief(e.q?.date,10)),at,'기록 선택')+summary100(t)+preview+
 (at?chosen.other?note('이전 구단의 기록은 열람만 가능합니다.'):readable&&!reason?confirm('restore','이 기록으로 전환'):note(reason+' · 전환 제한'):note((db.reason||'정상')+' · '+(db.lock?'기록 보호 중':'편집 가능')))+
 (at?'':(active||!q?f100('기존 기록에 붙일 이름','Branch',sel.branch100||'',36)+line(confirm('fork',issue?'새 기록으로 분기':'현재 기록 복제'),db.undo?B('undo','마지막 변경 취소'):'')+note('분기하면 기존 기록은 보관됩니다. 날짜가 앞서거나 경기 결과가 달라진 경우 새 분기는 빈 기록으로 시작합니다.'):broken?note('격리 대상　'+broken.label)+confirm('repair','한 항목만 격리하고 복구'):empty('손상된 항목을 특정할 수 없어 원본을 보존했어요.'))),a.length+' / 8'),
 block('기록 용량','<div class="yl hubCapacity">'+metric('구단 본부 전체','저장 공간 약 '+fmt100(db.bytes))+metric('현재 사진',photos.length+' / 6',fmt100(photos.reduce((n,v)=>n+v.url.length*2,0)))+'</div>'+
 photos.map((x,i)=>line(row(x.name,fmt100(x.url.length*2)),B('photo:'+i,'사진 제외'))).join('')+
 note('브라우저 전체의 남은 공간은 알 수 없어요. 취소는 이 창의 직전 일반 저장 1회에만 가능합니다.')+
 '<details><summary>현재 감독 기록 '+manual.length+' / 360</summary>'+manual.map((x,i)=>line(row(x.day,kind200[x.k]||x.k,x.k==='wai'?'보관한 대화':brief(x.values[0],30)),B('forget:'+i,'제외'))).join('')+'</details>'))+
 block('기록 검색',line(f100('시즌 · 선수 · 내용','Search',term,60),f100('여기까지 보기','Date',dates,10,'date'),B('search','검색'))+note('선택한 기록의 저장 일자 기준 · 실시간 데이터와 합치지 않습니다.')+filtered.slice(0,sel.zLimit||60).map(x=>row(...x)).join('')+(filtered.length>(sel.zLimit||60)?B('more','60건 더 보기'):'')+(!filtered.length?empty('이 날짜까지 표시할 항목이 없습니다.'):'') ,filtered.length+'건')
}

const cityNames=['언덕','해안','야경','무역항','공업','설산','전원','강변'],cityKeys=['hill','coast','metro','port','mill','alps','green','capital'];
const routes=['아침 출근','킥오프 전','경기 후','원정 귀환','겨울 야시장','우승 행진'],seasons100=['봄','여름','가을','겨울'];
const trophies=m.cups.filter(x=>x.s===season);
const art100=mode==='street'?art?.model(d,m,p):null;
const artCity=+(sel.zCity100??Math.max(0,cityKeys.indexOf(art100?.map))),quarter=+(sel.zQuarter??Math.max(0,['spring','summer','fall','winter'].indexOf(art100?.s))),rush=+(sel.zRush??(g?.home===false?3:day(m.next[0]?.date)===date?1:2));
const parade=saved('parade',season);
const paradeTeam=['유스부터','선수단부터','팬부터'];
function street(){
 const events=m.seasons.filter(t=>t.club===club&&/승격|강등|promot|relegat/i.test(t.outcome||''));
 const period=rush===5&&trophies.length?5:Math.min(4,rush),sequence=+parade[0]||0;
 const caps=years100().filter(t=>t.cap);
 const view=(before)=>'<figure class="vista100"><canvas width="520" height="184" data-prev="'+before+'" aria-label="'+(before?'이전':'현재')+' 마을 거리"></canvas><figcaption>'+esc(before?'개발 전 재현 · '+(caps[0]?.s||'첫 모습'):'현재 연출 · '+(projects.length)+'개 구역과 '+(hall.length)+'명 헌액')+'</figcaption></figure>';
 actions.parade=()=>{if(trophies.length)record('parade',season,[sel.zOrder??sequence,field('Parade')||club+' 우승!'],'우승 행진을 편집했어요.')};
 return line(pick('City100',cityNames,artCity,'도시 전경'),pick('Quarter',seasons100,quarter,'계절'),pick('Rush',routes.slice(0,trophies.length?6:5),period,'시각과 행사'),B('compare',sel.before100?'현재 거리만':'개발 전과 비교'),B('pause',sel.still100?'움직임 켜기':'움직임 끄기'))+
 (sel.before100?grid(view(1),view(0)):view(0))+
 grid(block(routes[period],desc(['주택가 → 역 → 사무실','역 → 매표소 → 동쪽 출입구','관중석 → 서포터 펍','원정 버스 → 홈구장 → 역','야시장 → 항구 광장',paradeTeam[sequence]+' · '+(parade[1]||club+' 우승!')][period])+note('테마 연출입니다. '+(period===3?(m.games.find(x=>x.home===false)?.opp||'가상')+' 원정 후 귀환을 재현합니다.':'감독 설정과 공개 기록을 반영합니다.'))+sub('city','부두 개발')),
 block('우리 동네의 기억',events.map(x=>row(x.season,x.division,x.outcome)).join('')+(events.length?'':empty('승격과 강등이 기록되면 기념 표지가 생겨요.'))+
 (trophies.length?line(pick('Order',paradeTeam,sel.zOrder??sequence,'행진 순서'),f100('우승 현수막','Parade',parade[1]||'',32),B('parade','행진 저장')):note('올 시즌 우승 기록이 있을 때 행진 편집이 열립니다.'))))
}
actions.compare=()=>sel.before100=!sel.before100;
actions.pause=()=>sel.still100=!sel.still100;
function renderStreet(c){
 const C=c.getContext('2d'),past=!!+c.dataset.prev,city=artCity,period=rush===5&&!trophies.length?2:rush;
 const night=period===4||city===2||period===3,kit=tint(),ink='#1c2337',cream='#fff3d4',sun='#ffc966',red='#b44452',leaf=['#f2a19d','#87ba66','#de7741','#c0e3df'][quarter],
 rect=(x,y,w,h,s)=>{C.fillStyle=s;C.fillRect(Math.floor(x),Math.floor(y),w,h)},pixel=(x,y,n,s)=>rect(x,y,n,n,s),letters=(s,x,y,color,max=130)=>{C.fillStyle=color;C.font='bold 9px system-ui';C.textAlign='center';C.fillText(s,x,y,max)};
 let seed=26813+city;const rnd=n=>(seed=(seed*16807)%2147483647)%n;
 for(let j=0;j<9;j++)rect(0,j*10,520,10,(night?['#211831','#292044','#382d57','#463864','#674465','#905564','#b76b68','#ce7867','#fbac83']:['#609cbf','#6fafcb','#7db9d1','#94cfde','#aad9e2','#b8e2df','#ede4c4','#f5d898','#fed593'])[j]);
 for(let j=-11;j<12;j++){const w=Math.floor(Math.sqrt(121-j*j));rect(430-w,28+j,w*2,1,cream)}
 if(night)for(let j=0;j<56;j++)pixel(rnd(520),rnd(40),1,cream);
 for(let x=0;x<540;x+=18){
  const h=17+rnd([18,9,49,21,30,39,8,27][city]),y=88-h;
  if([0,5,6].includes(city))for(let i=0;i<h;i++){rect(x-i,y+i,i,1,city===5&&i<15?cream:'#487775');rect(x,y+i,i+1,1,city===5&&i<12?'#b4d7de':'#355b66')}
  else {rect(x,y,17,h,night?'#25203d':'#54677a');for(let i=y+3;i<86;i+=5)for(let k=2;k<16;k+=5)if(rnd(3))rect(x+k,i,2,2,night?sun:'#8ab6b3')}
 }
 if(city===1||city===3||city===7){rect(0,74,520,20,'#397f9e');for(let i=0;i<60;i++)rect(rnd(520),75+rnd(16),3+rnd(11),1,'#8ac7d4')}
 if(city===1){for(let i=0;i<8;i++)rect(58,28+i*6,11,6,i%2?red:cream);rect(55,23,17,6,ink);rect(58,24,11,4,sun)}
 if(city===3)for(const x of [70,448]){rect(x,25,5,60,red);rect(x-8,24,46,4,red);rect(x+30,28,2,21,ink);rect(x+25,47,12,8,sun)}
 if(city===4)for(let i=0;i<4;i++){rect(30+i*30,27+i*6,8,50,red);for(let t=0;t<4;t++)rect(30+i*30+t*6,19+i*6-3*t,12,6,'#dbc4be')}
 if(city===6){rect(80,44,5,43,cream);for(let i=0;i<4;i++)for(let t=1;t<22;t++)pixel(81+Math.cos(.4+i*Math.PI/2)*t,44+Math.sin(.4+i*Math.PI/2)*t,3,cream)}
 if(city===7){rect(0,73,520,4,ink);for(let i=0;i<520;i++){const a=i%116-58;pixel(i,61-a*a/118,2,ink);if(i%116===0)rect(i,30,6,53,ink)}}
 rect(0,93,520,91,quarter===3?'#d4e4eb':'#c09771');
 rect(0,134,520,33,'#444059');for(let j=0;j<520;j+=31)rect(j,149,18,2,cream);
 const building=(x,y,w,label,shade)=>{
 rect(x+5,y+4,w,123-y,'#21192c70');rect(x,y,w,123-y,ink);rect(x+2,y+3,w-4,118-y,shade);rect(x-4,y-4,w+8,6,quarter===3?cream:ink);
 for(let j=x+6;j<x+w-9;j+=13)rect(j,y+8,8,11,night?sun:'#a1d0d3');
 rect(x+w/2-8,106,16,17,ink);rect(x+1,91,w-2,13,ink);letters(label,x+w/2,101,cream,w-4)};
 building(8,69,72,'CENTRAL · 역','#397b76');building(417,64,92,'서포터 펍',red);
 if(!past&&projects.length)building(91,80,49,'부두','#a75b51');
 const h=past?72:53-Math.min(12,projects.length*2+Math.floor((d.crowd?.average||0)/12000)),roof=quarter===3?cream:kit;
 rect(148,h,230,123-h,ink);rect(151,h+3,224,117-h,kit);rect(141,h-6,244,9,roof);
 for(let x=156;x<373;x+=14){rect(x,h+8,9,110-h,x%4?'#423049':'#69415b');rect(x,h+10,9,11,night?sun:cream)}
 for(const x of [154,368]){rect(x,24,3,h-20,ink);rect(x-8,21,19,7,ink);rect(x-7,22,17,5,night?sun:cream)}
 rect(210,92,110,32,ink);rect(223,98,84,25,'#352739');rect(225,100,80,23,'#106c53');
 rect(171,72,183,19,ink);letters(period===5&&!past?parade[1]||club+' 우승!':club,263,85,cream,174);
 if(!past){const marks=m.seasons.filter(t=>t.club===club&&/승격|강등|promot|relegat/i.test(t.outcome||'')).slice(-5);
 marks.forEach((t,i)=>{rect(176+i*29,h-21,2,17,ink);rect(178+i*29,h-22,26,12,kit);letters((/강등|relegat/i.test(t.outcome)?'▼':'▲')+t.season.slice(2,4),191+i*29,h-13,cream,25)})}
 for(const x of [87,142,391,513]){rect(x,88,4,36,ink);for(let i=0;i<5;i++)rect(x-7+rnd(5),83+rnd(16),12,15,leaf)}
 if(period===4){for(let x=12;x<513;x+=46){rect(x,112,30,17,ink);rect(x,115,30,9,sun);for(let j=0;j<6;j++)rect(x+j*5,107,5,7,j%2?red:cream);rect(x-1,129,33,1,'#ffbd6480')}}
 if(quarter===3)for(let k=0;k<155;k++)pixel(rnd(520),rnd(132),2,cream);
 const frozen=!!art||past||p.world.safe||p.quality==='lite'||art100?.move==='off'||matchMedia('(prefers-reduced-motion:reduce)').matches||sel.still100;
 const bg=C.getImageData(0,0,520,184),start=performance.now(),count=past?4:Math.min(art?40:Infinity,[10,23,19,14,18,32][period]+projects.length);
 function people100(now){
  if(art&&now!==start&&(held7()||now-start>=14500))return;
  const f=frozen?.62:Math.min(1,(now-start)/6800);C.putImageData(bg,0,0);
  for(let j=0;j<count;j++){
   const group=(Math.floor(j/10)+(+parade[0]||0))%3;
   const to=[53+j*2,254-6*j,451+j*2,50+j*4,18+(j*37)%465,472-12*j][period];
   const from=[180+15*j,25+j*3,267+j,230+5*j,315+j,80-10*j][period];
   const t=Math.max(0,Math.min(1,f*1.55-(j%7)*.052)),x=from+(to-from)*t,y=(period===5?158:130)+(j%3)*2-(art&&period===1?7*t:0);
   if(art){C.fillStyle='#1e133d55';C.beginPath();C.ellipse(x+2,y,5,1.7,0,0,7);C.fill()}
   const color=period===5?[cream,kit,sun][group]:[kit,cream,'#3b8c95',red,sun][j%5];
   rect(x-2,y+1,7,1,'#251c3b77');rect(x,y-8,4,6,color);rect(x,y-11,4,4,j%3?'#edba83':'#ab7859');rect(x-1,y-12,5,2,ink);rect(x+(Math.floor(f*37+j)%2),y-2,2,3,ink);rect(x+3,y-2,1,2,ink)
  }
  if(period===3||period===5){
   const x=period===3?-68+Math.min(1,f*1.6)*292:22+f*337;
   if(art){rect(x,160,74,3,'#18132e7a');if(night)rect(x+73,154,15,4,'#ffe59866')}
   rect(x,137,73,22,ink);rect(x+2,139,69,16,kit);for(let j=0;j<6;j++)rect(x+4+j*11,140,9,7,cream);
   for(let j of [8,57])pixel(x+j,155,7,ink);letters(period===3?'AWAY':'CUP',x+36,155,cream,53)
  }
  if(!frozen&&f<1&&c.isConnected&&!document.hidden&&(!art||!held7()))requestAnimationFrame(people100)
 }
 people100(start)
}

const pathNames=['유스 입단','첫 1군 동행','임대 복귀','주장 선임','라이벌 재회','은퇴식','프로 데뷔'];
const matches100=()=>analysis().result;
function player100(x,id){
 const a=x.members?.filter(v=>v.id===id);
 return a?.length===1?a[0]:null
}
function family(){
 if(!first)return empty('선수 ID가 있는 공개 명단을 기다리고 있어요.');
 const rows=matches100(),y=first.y||{},shared=second?rows.filter(t=>[first,second].every(x=>player100(t,x.id)?.min>0)):[];
 const timeline=x=>{
  const a=life20(x).map(t=>[t.date,t.tag,t.who]);
  const path=history('path').filter(t=>t.values[0]===x.id);
  for(const t of path)a.push([t.values[1],t.values[2]+(t.values[3]?' · '+t.values[3]:''),'감독 입력']);
  for(const [k,v] of [['joined','유스 입단'],['loanReturnDate','임대 복귀'],['firstTeamDate','첫 1군 동행'],['captainDate','주장 선임']]){
   const t=day(k==='joined'?x.y?.joined:x.sq?.[k]||x.y?.[k]);
   if(t&&t<=date&&!a.some(r=>r[0]===t&&r[1]===v))a.push([t,v,'공개 날짜'])
  }
  const debut=day(x.y?.firstApp||x.sq?.firstApp);
  if(debut&&debut<=date&&!a.some(r=>r[0]===debut&&/데뷔|첫 출전/.test(r[1])))a.push([debut,'첫 출전','공개 날짜']);
  return a.filter(t=>day(t[0])&&t[0]<=date).sort((a,b)=>a[0].localeCompare(b[0]))
 };
 const facts=timeline(first),ret=facts.filter(t=>/^은퇴/.test(t[1])).at(-1);
 const personCard=x=>{
  const facts=timeline(x),debut=facts.find(r=>/데뷔|첫 출전/.test(r[1])),initial=x.y?.debut;
  const season100=m.before(initial)?initial:debut?rows.find(t=>t.date===debut[0]&&player100(t,x.id)?.min>0)?.season:null;
  const stat=year.find(a=>a.s===season100)?.r.find(v=>v[0]===x.id),league=arr(x.leg?.list).find(a=>a.s===season100);
  return block(x.name,(realFace(x)||'')+row('첫 출전 기록',debut?.[0]||'—')+row('데뷔 시즌',season100||'미확인')+row('출전 · 득점',fmt(stat?.[3]??league?.a),fmt(stat?.[4]??league?.g)))
 };
 const cap=facts.find(t=>t[1].startsWith('주장 선임')),loan=facts.filter(t=>t[1].startsWith('임대 복귀')).at(-1);
 actions.path=()=>{
  const dt=day(field('Milestone')),tag=pathNames[+sel.zMilestone||0];
  if(!dt||dt>date||!tag)return alert100('게임 날짜까지의 정확한 일자를 입력하세요.');
  record('path',[first.id,dt,tag].join('/'),[first.id,dt,tag,field('Caption'),first.name])
 };
 const jersey=first.sq?.number||first.leg?.number;
 const shirts=[...new Set(year.flatMap(a=>a.r.filter(v=>v[7]>0).map(v=>v[7])))].sort((a,b)=>a-b),no=+(sel.zNo||jersey||shirts[0]);
 const ties100=of('tie').filter(t=>['0','2','3'].includes(t.a[2]));
 const lineage=ties100.flatMap(a=>ties100.filter(b=>a.a[2]===b.a[2]&&a.a[1]===b.a[0]&&b.a[1]!==a.a[0]&&[a.a[0],a.a[1],b.a[1]].includes(first.id)).map(b=>[ties[+a.a[2]],a.a[3],a.a[4],b.a[4]]));
 const rivals=of('tie').filter(x=>x.a[2]==='1'&&[x.a[0],x.a[1]].includes(first.id)).map(x=>x.a[0]===first.id?x.a[1]:x.a[0]);
 const rematches=rows.filter(t=>player100(t,first.id)?.min>0&&t.visitors?.some(v=>rivals.includes(v.id)&&v.min>0));
 actions.tribute=()=>{if(ret)X.film(facts.filter(x=>x[0]<=ret[0]).slice(-12).map(([date,title,tag])=>({date,title,tag,body:first.name,kind:'player'})),'은퇴식 앨범')};
 return line(person('A',first.id,'주인공'),second?person('B',second.id,'비교 선수',first.id):'',sub('people','인연 연결'))+grid(personCard(first),second?personCard(second):'')+
 grid(block('유스부터 마지막 인사까지',row('입단 기수',m.before(y.cohort)?y.cohort:'—')+row('첫 주장 선임 기록',cap?.[0]||'—')+row('최근 임대 복귀',loan?.[0]||'—')+facts.slice(-12).map(x=>row(...x)).join('')+(ret?B('tribute','은퇴식 앨범 상영','gold'):note('은퇴일이나 직접 남긴 은퇴식이 있어야 앨범을 만듭니다.'))+
 '<details><summary>직접 이력 남기기</summary>'+pick('Milestone',pathNames,sel.zMilestone||0,'기념일 종류')+f100('일자','Milestone',date,10,'date')+f100('기억할 장면','Caption')+B('path','이력 저장')+'</details>'),
 block('동행과 재회',second?row('두 선수 모두 출전 확인',shared.length+'경기')+shared.slice(0,6).map(t=>row(t.date,t.opp,player100(t,first.id).min+'분',player100(t,second.id).min+'분')).join(''):'')+
 block('라이벌과의 재회',rematches.slice(0,5).map(t=>row(t.date,t.opp,t.gf+' – '+t.ga)).join('')||note('연결한 라이벌과 상대 팀 출전 ID가 일치할 때 표시합니다.')))+
 grid(block('세 세대의 연결',lineage.slice(0,30).map(x=>row(...x)).join('')||note('인연에 같은 종류로 A → B와 B → C를 남겨 보세요.')),block('시즌별 등번호',shirts.length?options('zNo',shirts.map(k=>[k,k+'번']),no,'등번호')+year.flatMap(a=>a.r.filter(v=>v[7]===no).map(v=>row(a.s,v[1],v[0]))).join(''):note('시즌 앨범에서 등번호를 찾을 수 없어요.')))+note('경기 보고서에 선수 ID와 출전 시간이 함께 있을 때만 출전을 확인합니다. 경기 도중 같은 시각에 뛰었는지는 판단하지 않아요.')
}
const matchPick=(id,set,n)=>pick(id,set.map(x=>x.date+' · '+x.opp+' '+x.gf+'–'+x.ga),n,'기준 경기');
function avg100(a){return a.length?(a.reduce((t,n)=>t+n,0)/a.length).toFixed(2):'—'}
function result100(label,rows){
 const n=rows.length,v=summary(rows);
 if(!n)return row(label,'표본 없음');
 return row(label,n+'경기',form(rows),'승률 '+Math.round(100*v.W/n)+'%',(v.gf/n).toFixed(2)+' 득점 / '+(v.ga/n).toFixed(2)+' 실점')
}
function lab100(){
 const rows=matches100(),cur=rows[+sel.zMatch||0]||rows[0];
 if(!cur)return empty('공식전 기록을 기다리고 있습니다.');
 const criteria=(key,a,label)=>options(key,[['',label],...[...new Set(a.filter(Boolean))].map(x=>[x,x])],sel[key]||'',label);
 const f=analysis().f.filter(x=>(!sel.zComp100||sel.zComp100===x.comp)&&(!sel.zSeason100||sel.zSeason100===x.season));
 const before=f.filter(x=>x.date<cur.date).slice(0,5),after=f.filter(x=>x.date>=cur.date).slice(-5);
 const people100=first?f.map(t=>({t,v:player100(t,first.id)})).filter(x=>x.v?.min>0):[];
 const roles100=[...new Set(people100.map(x=>x.v.role||'미기록'))],notes=history('lab');
 const label=signature(cur);
 actions.lab=()=>{
  const a=field('From'),b=field('To'),pos=field('Slot');
  if(!a||!b||!pos||a===b)return alert100('한 자리와 바꾼 전후 역할을 적어 주세요.');
  record('lab',label,[cur.date,cur.opp,pos,a,b,field('Why')])
 };
 const current=saved('lab',label);
 return block('보고서 판독',line(matchPick('Match',rows,sel.zMatch||0),sub('dna','전형과 윙백 표시하기'))+row('자동 판독',cur.reason,cur.auto||'전형 미확인')+row('직접 표시',cur.mark[0]||'—',cur.side==='high'?'오른쪽 전진':cur.side==='low'?'수비 라인':'—')+
 line(options('zVenue',[['','모든 장소'],['h','홈'],['a','원정']],sel.zVenue||'','장소'),criteria('zComp100',rows.map(x=>x.comp),'모든 대회'),criteria('zAgainst',rows.map(x=>x.b),'상대 전형 전체'),criteria('zSeason100',rows.map(x=>x.season),'모든 시즌'),B('clear','필터 지우기'))+
 note(f.length?f.at(-1).date+' ~ '+f[0].date+' · '+f.length+'경기. 결과는 관찰치이며 전술 변경의 효과를 확정하지 않아요.':'조건에 맞는 경기가 없어요.'))+
 grid(block('주력 전형 대결',...[( ['4-3-3','4-2-3-1'].map(k=>result100(k,f.filter(x=>x.a===k))).join('')+note('같은 필터 · 감독이 직접 표시한 값 우선')+result100('전형 미확인',f.filter(x=>!x.a)))]),
 block('우측 전진 전후',result100('기준일 이전 · 기본',before.filter(x=>x.side==='low'))+result100('기준일부터 · 전진',after.filter(x=>x.side==='high'))+note(cur.date+' 기준 양쪽 최대 5경기에서 직접 표시한 경기만 포함합니다.')))+
 grid(block('선수별 출전과 역할',first?person('A',first.id,'출전 선수')+row('확인 경기',people100.length+'경기',people100.reduce((n,x)=>n+x.v.min,0)+'분')+roles100.map(k=>{const m=people100.filter(x=>(x.v.role||'미기록')===k);return row(k,m.length+'경기',m.reduce((n,x)=>n+x.v.min,0)+'분','평균 평점 '+avg100(m.map(x=>x.v.rating).filter(x=>x>0)))}).join('')+note('공개 역할이 없으면 포지션을 구분해 표시합니다. 선발 여부로 출전 시간을 추정하지 않아요.'):''),
 block('한 자리 변경 일지',line(f100('위치','Slot',current[2]||'DR',16),f100('변경 전','From',current[3],24),f100('변경 후','To',current[4],24))+f100('확인할 점','Why',current[5])+B('lab','이 경기에 기록')+notes.slice(-5).reverse().map(t=>row(...t.values)).join('')))
}
actions.clear=()=>{for(const k of ['zVenue','zComp100','zSeason100','zAgainst'])delete sel[k]};
function recruit(){
 const pool=m.pool.filter(x=>X.pid(x)&&m.pool.filter(y=>X.pid(y)===X.pid(x)).length===1);
 const x=pool.find(x=>X.pid(x)===sel.zTarget100)||pool[0],watches=history('target'),reviews=history('contract');
 actions.watch=()=>{if(x&&!saved('target',X.pid(x)).length)record('target',X.pid(x),[x.name,field('Role'),field('Expect'),date])};
 actions.contract=()=>{
  if(!first?.sq)return;
  const end=day(first.sq.contract);
  if(!end||end<date)return alert100('현재 계약의 공개 만료일이 필요합니다.');
  record('contract',first.id+'@'+end,[first.id,first.name,end,field('Contract')])
 };
 actions.grade=i=>{
  const t=reviews[i];if(t&&t.values[2]<date&&field('Grade'+i))record('grade',t.id,[field('Grade'+i)])
 };
 const games=matches100();
 const arrivals=history('target').map(t=>{
  const move=m.arrive.filter(v=>X.pid(v)===t.id&&day(v.date)>=t.day).sort((a,b)=>a.date.localeCompare(b.date))[0];
  const joined=day(move?.date)||day(who(t.id)?.sq?.joined);
  const known=joined&&joined>=t.day&&joined<=date;
  const played=known?games.filter(x=>x.date>=joined&&player100(x,t.id)?.min>0).reverse().slice(0,10):[];
  return block(t.values[0],row(t.day,t.values[1],t.values[2])+(!known?note('입단일이 확인되면 공개 출전 기록을 연결합니다.'):row('입단',joined,played.length+' / 10경기')+row('출전',played.reduce((s,x)=>s+player100(x,t.id).min,0)+'분','평균 평점 '+avg100(played.map(x=>player100(x,t.id).rating).filter(n=>n>0)))+result100('출전 경기 팀 성적',played)+note(played.length<10?'확인된 출전이 10경기보다 적습니다.':'보유한 보고서에서 입단 후 출전이 확인된 첫 10경기입니다.')))
 });
 return grid(block('영입 전 기대',x?options('zTarget100',pool.map(v=>[X.pid(v),v.name+' · '+X.pid(v)]),X.pid(x),'후보')+f100('맡길 역할','Role','',40)+f100('기대하는 변화','Expect')+(saved('target',X.pid(x)).length?note('영입 전 평가는 보존됩니다.'):B('watch','기대 기록 남기기')):empty('공개 ID가 있는 후보가 없습니다.')),
 block('계약 만료 회고',first?person('A',first.id,'계약 선수')+row('계약 만료 예정',day(first.sq?.contract)||'미상')+f100('만료 후 돌아볼 점','Contract')+B('contract','확인할 계약 등록'):'') )+
 grid(...arrivals)+block('약속한 시점 돌아보기',reviews.map((x,i)=>row(x.values[1],x.values[2],x.values[3])+(x.values[2]<date?f100('계약 평가','Grade'+i,saved('grade',x.id)[0])+B('grade:'+i,'평가 저장'):note('만료일이 지난 뒤 평가할 수 있습니다.'))).join('')||empty('계약을 등록하면 여기에 모입니다.'))+note('계약이 연장돼도 원래 등록한 날짜를 기준으로 평가합니다. 만료일만으로 이탈 여부를 판단하지 않아요.')
}

function tour(){
 if(!opp)return empty('확인된 상대가 없습니다.');
 const data=matches100().filter(x=>x.opp===opp),away=data.filter(t=>t.home===false),t=away[+sel.zAway100||0]||away[0];
 const rivalSet=[...(Array.isArray(d.rivals)?d.rivals:[]),...(Array.isArray(d.rivalsFierce)?d.rivalsFierce:[])].map(v=>v?.name||v);
 const managers=[...new Set(data.map(x=>x.mgr).filter(Boolean))],rank=of('rank').filter(x=>x.a[0]===opp).slice(-5),pin=towns[find('pin',opp)[0]],entry=t?saved('travel',signature(t)):[];
 const dup=arr(d.table).filter(x=>x.team===opp).length>1;
 if(dup)return block('이름이 겹치는 상대',target()+note('현재 순위표에 같은 이름의 구단이 여럿 있습니다. 이 이름으로 전적을 합치지 않습니다.'));
 actions.travel=()=>{if(t&&field('Trip'))record('travel',signature(t),[t.date,t.opp,field('Trip')])};
 const map=of('pin').map(x=>[x,towns[+x.a[0]]]).filter(x=>x[1]);
 const front=()=>'<svg viewBox="0 0 480 300" role="img" aria-label="저장한 원정지별 원정 경기 수"><rect width="480" height="300" rx="10" fill="#152f42"/><path fill="#256a6f" d="M100 208L150 198L152 152L225 112L335 82L455 88L448 205L377 235L285 204L283 243L234 195L132 268L85 254Z M72 124L105 90L110 124Z M110 140L141 65L169 132Z M204 54L297 8L254 87Z"/>'+map.map(([v,city],i)=>{
  const games=m.all.filter(t=>t.home===false&&t.opp===v.r);
  return '<g transform="translate('+city[1]+','+city[2]+')"><title>'+esc(v.r)+' · '+games.length+'회</title><circle r="'+Math.min(12,4+games.length)+'" fill="'+(v.r===opp?'#ffc95c':'#9eeadd')+'"/></g>'
 }).join('')+(pin?'<text text-anchor="middle" x="'+pin[1]+'" y="'+(pin[2]-14)+'" font-size="14" fill="white">'+esc(pin[0])+'</text>':'')+'</svg>';
 return line(target(),sub('away','도시와 순위 기록하기'))+
 grid(block('원정 도시의 변화',front()+note('직접 지정한 위치 · 원 크기는 확인한 원정 수입니다. 같은 위치의 구단은 지도에서 겹칠 수 있습니다.')+row(pin?.[0]||'도시 미지정',opp,away.length+'회 방문')+rank.map(x=>row(x.date,x.s,x.a[1],x.a[2]+'위')).join('')),
 block('지난 원정',t?matchPick('Away100',away,sel.zAway100||0)+row(t.comp,t.gf+'–'+t.ga,t.mgr||'상대 감독 미상')+f100('내 원정 일기','Trip',entry[2],360)+B('travel','일기 남기기')+away.slice(0,6).map(x=>row(x.date,x.gf+'–'+x.ga,saved('travel',signature(x))[2]||'')).join(''):empty('홈·원정 구분이 명확한 원정 경기만 기록해요.')))+
 grid(block('상대 감독별 전적',managers.map(n=>result100(n,data.filter(x=>x.mgr===n))).join('')||empty('보고서에 상대 감독 이름이 없어요.')),block(rivalSet.includes(opp)?'더비 연표':'맞대결 연표',data.slice(-60).reverse().map(t=>row(t.date,t.comp,t.home===true?'홈':t.home===false?'원정':'—',t.gf+'–'+t.ga)).join('')||empty('맞대결이 없습니다.')))
}
function cut100(){
 const competition=sel.zShowComp||'';
 const all=m.games.filter(t=>!competition||t.comp===competition).slice().reverse();
 const highlights=all.filter((t,i)=>i===0||i===all.length-1||t.gf>=3||Math.abs(t.gf-t.ga)>=2);
 const pick=sel.zCut==='1'?all:highlights;
 const scenes=pick.slice(-16).map(x=>({tag:x.comp||'공식전',date:x.date,title:x.opp+'전 '+x.gf+'–'+x.ga,body:saved('script',signature(x))[0]||club+' · '+(x.home===true?'홈':x.home===false?'원정':'장소 미상')+' 경기',kind:'match',id:signature(x)}));
 return {all,scenes}
}
function editor(){
 const {all,scenes}=cut100(),games=[...new Set(m.games.map(x=>x.comp).filter(Boolean))],cur=scenes[+sel.zCue||0]||scenes[0];
 actions.caption=()=>{if(cur&&field('Caption'))record('script',cur.id,[field('Caption')],'대본을 저장했어요.')};
 actions.play=()=>{if(cur){sel.length='1';X.film(scenes.map(({date,title,body,tag,kind})=>({date,title,body,tag,kind})),sel.zShowComp||'시즌 하이라이트')}};
 const stamp=ms=>new Date(ms).toISOString().slice(11,23);
 actions.subtitles=()=>download100('WEBVTT\n\n'+scenes.map((v,i)=>stamp(2300*i)+' --> '+stamp(2300*i+2299)+'\n'+(v.date+' · '+v.title+'\n'+v.body).replace(/[\r<>]/g,' ').replace(/-->/g,'—')).join('\n\n')+'\n','Highlights-'+date+'.vtt','text/vtt;charset=utf-8');
 return block('시즌 상영회',line(options('zShowComp',[['','모든 대회'],...games.map(x=>[x,x])],sel.zShowComp||'','컵 또는 대회 선택'),pick('Cut',['시즌 하이라이트','대회별 전 경기'],sel.zCut||0,'편집 방식'))+
 result100(sel.zShowComp||'올 시즌',all)+note('하이라이트는 첫 경기와 마지막 경기, 3득점 이상 또는 2골 차 이상에서 선정합니다. 상영은 선택한 장면 중 최근 16개까지, 저장 영상은 장면당 2.3초입니다.'))+
 (!cur?empty('공식전이 기록되면 편집할 수 있습니다.'):grid(block('장면 대본',pick('Cue',scenes.map(x=>x.date+' · '+x.title),sel.zCue||0,'장면 선택')+f100('한 줄 대본','Caption',cur.body,90)+B('caption','이 장면 저장')+note('직접 쓴 대본은 영상과 자막에 들어갑니다. 저장 후 내보내세요.')),
 block('상영 순서',line(B('play','상영 · 영상 저장','gold'),B('subtitles','WebVTT 저장'))+note('영상 저장을 지원하지 않아도 자막 파일을 받을 수 있어요. 전체 길이로 저장할 때의 시간입니다.')+scenes.map((v,i)=>row(stamp(2300*i).slice(3),v.title,v.body)).join(''))))
}
function council(){
 const v=summary(m.games),n=m.games.length,op=m.next[0]?.opp;
 const topics=[
 ['다음 상대와 전에 만났나?',op?op+' · '+form(m.all.filter(x=>x.opp===op)):'일정 미확인','tour','이전 맞대결과 달리 준비할 점은?'],
 ['우리가 득점한 비율은?',n?m.games.filter(x=>x.gf>0).length+' / '+n+'경기 · '+v.gf+'득점':'공식전 대기','lab','결정력을 더 살릴 자리는?'],
 ['계약부터 살펴볼까?',m.exp.length+'명 · 180일 이내 만료 표시','recruit','누구부터 면담하실 건가요?'],
 ['유스는 얼마나 올라왔지?',m.pupils.size+'명 · 확인된 기수와 유스 명단','family','다음 기회를 주고 싶은 선수는?'],
 ['우리 팀은 얼마나 버텼나?',m.games.filter(x=>!x.ga).length+' / '+n+'경기 무실점','lab','수비에서 지키고 싶은 원칙은?'],
 ['올 시즌 남길 기록은?',trophies.map(t=>t.n).join(' · ')||'시즌 우승 기록 미확인','edit','라커룸에 어떤 말을 남길 건가요?']];
 const i=+sel.zIssue||0,[question,answer,key,next]=topics[i],past=history('answer').filter(t=>t.values[0]===question);
 actions.meet=()=>{if(field('Meet'))record('meet',date+'/'+i,[question,field('Meet')])};
 actions.reply=()=>{if(field('Quote'))record('answer',date+'/'+i+'/'+past.length,[question,field('Quote'),next,answer])};
 actions.follow=()=>{if(field('Extra')&&past.length){const t=past.at(-1);record('answer',t.id,[...t.values.slice(0,4),field('Extra')])}};
 return grid(block('기기에서 묻기',pick('Issue',topics.map(v=>v[0]),i,'회의 주제')+desc(answer)+note('근거 · '+date+' 기준, 확인한 구단 기록')+sub(art?key:['legacy','legacy','study','family','legacy','edit'][i],'근거 확인')+f100('회의 안건','Meet',saved('meet',date+'/'+i)[1])+B('meet','안건 보관')),
 block('가상 기자와 대화',desc('“'+question+'”')+f100('감독 답변','Quote')+B('reply','대답하기')+
 (past.length?desc('“'+brief(past.at(-1).values[1],36)+'”라고 하셨는데, '+next)+f100('추가 답변','Extra',past.at(-1).values[4])+B('follow','후속 답변 저장'):'')))+
 grid(block('같은 질문에 남긴 답변',past.slice(-6).reverse().map(x=>row(x.day,x.values[1],x.values[4]||'추가 답변 전')).join('')||empty('답변이 쌓이면 예전 결정과 비교할 수 있어요.')),
 block('지난 안건',history('meet').slice(-8).reverse().map(x=>row(x.day,...x.values)).join('')||empty('저장한 안건이 없습니다.')))
}
function access(){
 const h=p.h100||X.init(),safe=p.world.safe;
 actions.display=()=>settings100(k=>{k.font=$('[data-v=zFont]').value;k.contrast=$('[data-v=zContrast]').value},'다음에 본부를 열어도 같은 설정을 사용합니다.');
 actions.reset=()=>{delete sel.zFont;delete sel.zContrast;settings100(k=>{k.font='100';k.contrast='normal'})};
 actions.safe=()=>save(q=>q.world={...p.world,safe:!safe},safe?'기본 기능을 복구했어요.':'사진과 음향, 움직임과 새 요청을 줄였어요.');
 actions.screen=()=>X.monitor();
 actions.feedback=()=>{if(field('Device'))record('feedback',date+'/'+history('feedback').length,[field('Device'),field('Observation'),field('Check')])};
 actions.report=()=>download100(JSON.stringify({version:'7.0.0',viewport:[innerWidth,innerHeight],scale:devicePixelRatio,skin:art?'pixel-town':'ink',reduced:matchMedia('(prefers-reduced-motion:reduce)').matches,webm:!!window.MediaRecorder,feedback:history('feedback').map(v=>v.values)},null,2),'QA.json','application/json');
 return grid(block('화면 설정',line(options('zFont',['100','115','130','150'].map(x=>[x,x+'%']),sel.zFont||h.font,'글자 크기'),options('zContrast',[['normal','기본 색'],['strong','고대비'],['pattern','색각 보조 · 무늬']],sel.zContrast||h.contrast,'대비'),B('display','적용','gold'),B('reset','원래 표시로'))+note('Alt+1~3은 자주 쓰는 화면, Alt+R은 기록 관리를 엽니다. 방향키로 메뉴를 옮기고 Esc로 접습니다.')+
 line(B('safe',safe?'안전 모드 해제':'안전 모드 켜기'),B('screen','보조 창 열기'))+(sel.show100?desc(form(m.games)+' · 다음 상대 '+(m.next[0]?.opp||'미정')):'')),
 block('이 환경의 지원 상태',row('창 크기',innerWidth+' × '+innerHeight,devicePixelRatio+'×')+row('영상 · 쓰기 조정',window.MediaRecorder?'녹화 API 지원':'자막 저장',navigator.locks?'창 잠금 지원':'변경 감지')+row('본부 모드',safe?'안전 모드':'일반',art?'픽셀 타운':'먹빛')+note('보조 창은 직접 연 시점의 고정 화면이며 경기 시작 또는 본부 종료 시 닫혀요.')))+
 block('실기 피드백 수첩',line(f100('기기·배율','Device'),f100('재현 순서와 증상','Observation'),f100('수정 확인 결과','Check'),B('feedback','기기에 보관'),B('report','점검 JSON 저장'))+note('창 크기, 지원 상태와 직접 적은 피드백만 파일에 들어갑니다. 자동 전송은 없습니다.')+history('feedback').slice(-6).map(x=>row(...x.values)).join(''))
}
const chapters100={vault,street,family,lab:lab100,recruit,tour,edit:editor,council,access};
const active100=allowed.includes(mode);
function bind100(){
 paint();
 if(mode==='street')for(const c of $('.ar30').querySelectorAll('canvas[data-prev]'))renderStreet(c)
}


 
// Draw a fixed-resolution town. The skyline, terraces, interior and reflection are separate layers.
function paint200(canvas,view){
 const {stage,festival,clock,weather,district,inside,stamp,banner,captain,sculpture,gate,place,quiet}=view;
 const w=560,h=204,c=canvas.getContext('2d',{alpha:false}),layer=document.createElement('canvas');
 layer.width=w;layer.height=h;
 let g=layer.getContext('2d'),seed=801+district*19;
 const rand=n=>((seed=Math.imul(48271,seed)>>>0)%n);
 const rect=(x,y,a,b,k)=>{g.fillStyle=k;g.fillRect(Math.floor(x),Math.floor(y),a,b)};
 const text=(x,y,t,k,s=8)=>{g.font='bold '+s+'px monospace';g.fillStyle=k;g.textAlign='center';g.fillText(t,x,y)};
 const line=(x,y,X,Y,k)=>{let l=Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y)))||1;for(let i=0;i<=l;i++)rect(x+(X-x)*i/l,y+(Y-y)*i/l,1,1,k)};
 const dot=(x,y,r,k)=>{for(let i=-r;i<=r;i++){const n=Math.round(Math.sqrt(r*r-i*i));rect(x-n,y+i,2*n+1,1,k)}};
 const dark='#191a33',black='#110f24',cream='#fff3cd',lamp='#ffcc72',gold='#ffa456',teal='#2c9096',wood='#9c5347',kit=tint(),night=clock===2,wet=weather===1,snow=weather===2;
 const sky=night?['#191840','#344585','#af629a','#ffa08a']:wet?['#485978','#607b98','#9bb1c0','#ecba9e']:clock===0?['#559dc3','#7fcbd6','#ffe3be','#ffcea2']:['#515598','#ac72a4','#ff967a','#ffda8a'];
 const windowColor=night?lamp:wet?'#93b7c2':'#abd3d8';
 const brick=(x,y,a,b,k,bk)=>{rect(x,y,a,b,k);for(let j=0;j<b/4;j++)for(let i=0;i<a/6;i++)if(rand(4)===0)rect(x+6*i,y+4*j,4,1,bk)};
 function human(x,y,i,t,guest=false){
     const color=guest?'#68ceda':[kit,'#ffbc46','#5479b6','#ef8162','#41a484',cream][i%6],skin=['#f4b888','#c47f5f','#eb986b','#955751'][i%4],step=art&&!i?0:Math.round(t*7+i)%2;
  if(art){g.fillStyle='#15112266';g.beginPath();g.ellipse(x,y,5,1.7,0,0,7);g.fill()}
  rect(x-4,y,9,1,'#15112277');rect(x-2,y-5,5,4,dark);rect(x-2,y-1-step,2,2,dark);rect(x+1,y-2+step,2,2,dark);
  rect(x-3,y-8,7,5,black);rect(x-2,y-8,5,5,color);rect(x-2,y-12,5,4,skin);rect(x-2,y-13,5,2,dark);rect(x+(art&&i%2?-2:2),y-11,1,1,dark);
  rect(x-3,y-8,7,1,cream);rect(x-2,y-7,1,3,cream);
  if(guest){rect(x-4,y-11,9,1,lamp);rect(x-2,y-14,5,3,cream);rect(x+4,y-5,4,5,wood)}
  if(wet&&!inside){rect(x+3,y-15,1,11,dark);rect(x-6,y-16,13,2,color);rect(x-4,y-18,9,2,color);rect(x-2,y-19,5,1,color)}
 }
 function jersey(x,y,k,n){
  rect(x-7,y,15,5,k);rect(x-4,y,9,12,k);rect(x-2,y,5,2,dark);rect(x-7,y+4,3,1,cream);rect(x+5,y+4,3,1,cream);text(x,y+10,n,cream,7)
 }
 function trophy(x,y){
  rect(x-6,y,13,6,gold);rect(x-5,y+1,11,4,dark);rect(x-3,y-1,7,8,lamp);rect(x-1,y+5,3,6,gold);rect(x-4,y+10,9,2,lamp);rect(x-2,y,1,5,cream)
 }
 function bunt(y){
  for(let x=0;x<w;x++){const v=y+Math.round(Math.abs(Math.sin(x*Math.PI/94))*11);rect(x,v,1,1,dark);if(x%5===0)rect(x,v+1,1,1,cream);if(x%10===0)for(let j=0;j<5;j++)rect(x-2+j/2,v+1+j,5-j,1,[lamp,kit,cream,teal][x/10%4])}
 }
 function roof(x,y,a){
  rect(x-3,y-3,a+6,5,dark);rect(x-3,y-4,a+6,2,snow?cream:'#df9072');
  for(let j=0;j<10;j++)rect(x+j,y-j-5,a-2*j,1,j%3?'#2f3149':'#554263');
  rect(x+9,y-17,a-18,3,dark);rect(x+8,y-18,a-16,1,snow?cream:'#d77562');
  rect(x+a-15,y-23,7,13,wood);rect(x+a-16,y-24,9,3,dark)
 }
 function shop(x,y,a,k,name,i){
  brick(x,y,a,157-y,k,'#ffffff23');roof(x,y,a);
  for(let j=x+6;j<x+a-12;j+=14){
   rect(j-1,y+5,10,17,dark);rect(j,y+6,8,14,rand(3)?windowColor:'#5c6783');rect(j+3,y+6,2,15,'#38324c');rect(j,y+11,8,1,dark);rect(j-2,y+20,12,2,'#efa878')
  }
  rect(x+1,116,a-2,41,black);rect(x+4,118,a-8,11,[teal,kit,'#464363','#974b44'][i]);text(x+a/2,126,name,cream,8);
  for(let j=x+4;j<x+a-11;j+=10){rect(j,134,8,19,night?'#ff9c54':'#7ba5b1');rect(j,136,8,4,night?lamp:'#b4d5d5');rect(j+2,142,3,10,'#63395377')}
  rect(x+7,136,12,21,dark);rect(x+9,137,8,12,lamp);rect(x+16,151,1,2,cream);
  for(let j=0;j<a-5;j+=5)rect(x+j+1,129,5,j%10?5:6,j%10?'#fbcd94':kit);
  if(i===1){jersey(x+28,140,kit,'9');jersey(x+45,140,dark,'7')}
  if(i===2&&captain){rect(x+17,y+3,a-34,27,kit);jersey(x+a/2,y+6,black,'★');text(x+a/2,y+27,captain.slice(0,6),cream,7)}
 }
 function skybox(){
  for(let j=0;j<4;j++)rect(0,j*22,w,24,sky[j]);
  if(!wet){dot(399,30,18,night?'#fff5cc':'#ffe4a6');if(night)dot(405,26,15,sky[1])}
  for(let i=0;i<68;i++){let x=rand(w),y=rand(58);if(night)rect(x,y,1,1,cream);else if(i<22){rect(x,y,18+rand(40),2,'#fff5cb77');rect(x+10,y-2,12,2,'#fff5cb88')}}
  for(let i=0;i<560;i+=3){let y=54+Math.floor(10*Math.cos(i/34+district)+4*Math.sin(i/9));rect(i,y,3,110,['#634e7c','#526c85','#5b497a','#38687c','#685676','#716280','#49747d','#556281'][district])}
  for(let i=0;i<60;i++){
   let x=rand(w),z=rand(16)+7,y=70-rand(15+stage*7+district%3*4);
   rect(x,y,z,99,'#393c61');rect(x,y,z,2,'#985d76');
   for(let j=y+4;j<103;j+=5)for(let f=x+2;f<x+z-2;f+=4)rect(f,j,2,2,rand(5)?'#5c5980':lamp)
  }
  const tower=99+district*44;
  if(district===4||district===0){for(let dx of [0,18]){brick(tower+dx,32,9,60,'#764357','#a45a59');rect(tower+dx-1,31,11,3,dark);for(let i=0;i<6;i++)rect(tower+dx+3+i*4,26-i*3,6+i*2,5,'#fee4c644')}}
  else if(district===1||district===3){rect(tower,32,13,52,cream);rect(tower,44,13,13,'#b64753');rect(tower-2,31,17,3,dark);rect(tower+1,23,11,8,lamp);rect(tower-1,20,15,3,kit)}
  else if(district===7||district===2){rect(tower,12,5,72,dark);rect(tower-5,27,15,5,lamp);rect(tower+2,4,1,12,cream)}
  else for(let x=30;x<560;x+=70){for(let j=0;j<39;j++)rect(x-j,29+j,2*j+1,1,j<11?'#e6dbda':'#6c7692')}
 }
 function ground(){
  for(let j=0;j<14;j++){const y=156+j*4;rect(0,y,560,4,j<4?'#6a5971':wet?'#35435d':'#413952');for(let i=0;i<33;i++)rect(rand(w),y+rand(4),2+rand(12),1,'#dad1de28')}
  if(wet)for(let j=0;j<240;j++)rect(rand(w),168+rand(36),rand(13),1,j%2?'#fdb36559':'#fb849950');
  if(snow)rect(0,155,w,5,'#dedfec');
  rect(0,173,w,2,'#aaa0a2');for(let i=0;i<560;i+=34)rect(i,190,18,2,'#e3c391');
 }
 function stadium(){
  for(let side of [-1,1]){
   const x=280+side*(71+stage*4);
   rect(x-1,47,3,78,dark);rect(x-11,36,23,14,dark);
   for(let i=0;i<5;i++)for(let j=0;j<3;j++)rect(x-9+i*4,38+j*4,3,2,cream);
   if(night)dot(x,43,20,'#ffc5632c');
   for(let i=0;i<7;i++)line(x-4,51+i*6,x+4,57+i*6,dark)
  }
  let y=81-stage*5;
  for(let j=0;j<17;j++)rect(165+j*3,y+17-j,230-6*j,1,j%3?'#d9aca1':'#faf1d2');
  rect(163,y+16,234,6,dark);rect(161,y+15,238,2,cream);rect(169,y+21,222,135-y,dark);
  for(let i=0;i<17;i++){let x=170+i*13;rect(x,y+22,11,118-y,kit);rect(x,y+22,1,119-y,'#ff9a80');rect(x+2,y+25,7,7,lamp);rect(x,128,10,23,teal);rect(x,128,10,3,cream)}
  rect(214,y+15,132,16,dark);rect(216,y+16,128,14,kit);text(280,y+26,gate.slice(0,17).toUpperCase(),cream,9);
  rect(246,121,68,35,black);rect(249,124,62,27,'#406d67');for(let j=0;j<8;j++)rect(251+j*8,124,2,30,dark);
  if(stage>=2){rect(208,40,2,y-40,dark);rect(210,40,19,10,kit);rect(210,44,18,2,cream)}
  if(sculpture){rect(268,153,24,11,wood);rect(272,154,16,4,lamp);rect(272,149,16,4,black);dot(280,122,4,'#ffc772');rect(276,127,9,14,'#cf8452');for(let j=0;j<2;j++){rect(276+6*j,139,3,11,gold);line(278+4*j,128,271+18*j,120,lamp);line(278+4*j,129,270+20*j,120,lamp)}trophy(280,110)}
 }
 function indoor(){
  brick(0,0,w,204,'#713e47','#90534e');
  for(let j=0;j<12;j++)rect(j*52,0,5,164,dark);
  for(let j=0;j<7;j++){rect(0,150+j*8,w,8,j%2?'#824641':'#944e44');rect(0,150+j*8,w,2,dark)}
  for(let i=0;i<5;i++){
   let x=23+i*107;rect(x,34,86,89,dark);rect(x+3,37,80,81,'#37243b');
   if(i===2){rect(x+3,37,80,81,sky[1]);for(let j=0;j<11;j++){let y=60+rand(36);rect(x+4+j*7,y,7,118-y,dark);rect(x+5+j*7,y+4,3,4,lamp)}rect(x+40,37,4,80,black);rect(x+3,72,80,3,black)}
   else for(let j=0;j<3;j++){rect(x+4,59+j*25,78,4,wood);
    for(let u=0;u<4;u++){let a=x+13+u*19,b=44+j*25;
     if(inside===2)jersey(a,b,(u+j)%2?kit:teal,String(1+j*4+u));
     else if(inside===3){if(u+j<=stage+1)trophy(a,b)}
     else for(let s=-1;s<=1;s++){rect(a+s*5,b+3,4,11,[gold,teal,kit][rand(3)]);rect(a+s*5+1,b,2,5,cream);rect(a+s*5,b+7,4,3,cream)}
    }
   }
   rect(x+40,0,2,20,black);rect(x+33,19,17,4,dark);rect(x+34,23,15,3,lamp);dot(x+41,24,18,'#ffd48219')
  }
  rect(0,0,w,7,black);rect(72,117,416,38,dark);rect(72,117,416,5,lamp);brick(78,124,402,25,wood,'#7b4140');
  for(let i=0;i<8;i++){let x=90+i*52;human(x,136,i,0);rect(x-8,136,16,5,kit);rect(x-1,141,3,18,black);rect(x-6,159,13,2,dark)}
  if(canvas.closest?.('#y13.ypixel')){
   for(let j=0;j<5;j++){
    const a=23+j*107;rect(a+2,34,82,2,gold);rect(a+2,36,2,79,wood);
    for(let i=1;i<=7;i++)rect(a+34-4*i,17+i*9,15+i*8,9,'#ffdd770'+(9-i))
   }
   rect(72,117,416,2,cream);rect(205,3,149,27,wood);rect(207,5,145,23,lamp)
  }
  rect(209,6,141,21,dark);text(280,21,['','THE CORNER','CLUB STORE','MEMORY HALL'][inside],cream,12)
 }
 if(inside)indoor();else{
  skybox();ground();stadium();
  shop(-8,83,73,'#9b5049','THE PUB',0);shop(66,92,54,'#42547b','KITS',1);shop(122,80,53,'#954058','HOME',2);
  shop(386,89,60,'#ad6250',stage>=2?'TRAVEL':'CAFE',3);shop(448,78,56,'#427677',stage>=1?'STORE':'BOOKS',1);shop(506,95,65,'#8c4554',stage>=3?'HOTEL':'PIES',0);
  if(stage===0){rect(450,130,51,27,'#55465b');for(let j=0;j<7;j++)rect(450,130+j*4,51,1,'#8a7180')}
  for(let x of [26,159,361,524]){
   rect(x,111,2,57,black);rect(x-3,108,8,9,lamp);rect(x-4,106,10,3,black);rect(x-2,104,6,2,dark);rect(x-3,116,8,2,dark);dot(x+1,112,night?15:7,'#ffbf5e29')
  }
  if(festival){bunt(22);rect(201,2,158,18,black);rect(203,4,154,14,kit);text(280,14,banner.slice(0,19),cream,9)}
 }
 const n=inside?8:Math.min(art?36:Infinity,10+stage*3+(festival?16:0));
 const row=i=>inside?174+(i*7%20):i%4?160+(i*7%12):202;
 const order=art?Array.from({length:n},(_,i)=>i).sort((a,b)=>row(a)-row(b)):null;
 function frame(t){
  g=c;c.drawImage(layer,0,0);
  function bus(){
   const d=(t*43+62)%743;
   const pos=art?(d<309?d:d<362?309:d-53)-80:(t*43+62)%690-80;
   if(art){
    g.fillStyle='#100e207a';g.beginPath();g.ellipse(pos+31,193,35,3,0,0,7);g.fill();
    if(night)for(let j=0;j<22;j++)rect(pos+62+j,186-j*.14,1,3+j*.35,'#ffeda459')
   }
   rect(pos,163,62,28,dark);rect(pos+1,164,60,24,kit);rect(pos+2,186,58,2,cream);
   for(let a=0;a<2;a++)for(let i=0;i<7;i++)rect(pos+3+i*8,166+a*10,6,6,i%3?lamp:windowColor);
   for(let x of [12,48]){dot(Math.floor(pos+x),190,4,black);dot(Math.floor(pos+x),190,2,'#9292a9')}
  }
  let vehicle=!inside;
  if(!art&&vehicle){bus();vehicle=false}
  for(let j=0;j<n;j++){
   const i=art?order[j]:j;
   if(vehicle&&row(i)>193){bus();vehicle=false}
   let x=(i*107+t*(10+i%6*3))%590-15;
   if(i%2)x=560-x;
   if(i===0)x=place;
   human(x,row(i),i,t,i>0&&stage>1&&i%5===0)
  }
  if(vehicle)bus();
  if(!inside)for(let i=0;i<(art?22:140);i++){
   const x=(i*211+t*(wet?45:10))%560,y=(i*53+t*(wet?150:22))%204;
   if(wet)line(x,y,x-2,y+5,'#b6e0f065');else if(snow)rect(x,y,2,2,'#ffffffe0');
   else if(festival)rect(x,y,2,1,[gold,kit,cream,teal][i%4])
  }
  if(stamp){rect(8,7,87,14,black);text(51,17,stamp,cream,9)}
 }
 frame(0);
 if(art||quiet||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 let start=performance.now(),last=-90;
 function tick(t){
  if(!canvas.isConnected||document.hidden||(art&&held7())||t-start>=14500)return;
  if(t-start-last>76){frame((t-start)/1000);last=t-start}
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}



// Season-to-season world. Records go through the host's date, lock and fork checks.
const pages200={square:'우리 동네',memo:'선수의 편지',homecoming:'감독의 길',terrace:'서포터즈',gazette:'오늘의 신문',pair:'전술 연구소',golden:'역대 XI',editor:'먹빛 브리핑',decade:'타임캡슐'};
const is200=Object.hasOwn(pages200,mode);
const data200={};
const get200=(k,i)=>saved('w'+k,i),set200=(k,i,a,msg)=>record('w'+k,i,a,msg);
const val200=(k,list,def=0)=>{const i=Number(sel['z'+k]);return list[i]!=null?i:def};
const choose200=(k,names,start,label)=>pick(k,names,val200(k,names,start),label);
const act200=(k,label,c='')=>make('z:u'+k,label,c);
const hero200=(k,h,s,extra='')=>'<div class="lead200"><div><small>'+esc(k)+'</small><h2>'+esc(h)+'</h2><p>'+esc(s)+'</p></div>'+extra+'</div>';
const pill200=a=>'<div class="pills200">'+a.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>';
const safe200=p.quality==='lite'||p.world.safe;
const cities200=['언덕 도시','해안 도시','야경 도시','무역항','공업 도시','설산 도시','전원 마을','강변 대도시'];
const hash200=x=>[...x].reduce((a,b)=>(a*31+b.codePointAt(0))>>>0,13);
const seasons200=year.length?year:[{s:season||'기록 대기',r:[],t:[],news:[]}];
function era200(){
 let growth=0,sculpture=false,trail=[];
 const years=seasons200.map((h,i)=>{
  const rise=/승격|promot/i.test(h.note||''),drop=/강등|relegat/i.test(h.note||''),cups=h.t.length;
  const league=h.t.some(t=>t===h.div&&!!t)||/^(리그\s*우승|league champions?)$/i.test(h.note||'');
  const euro=/유럽|UEFA|UCL|UEL|UECL/i.test(h.note||'')||m.all.some(x=>x.season===h.s&&/유럽|UEFA|챔피언스 리그|유로파 리그/i.test(x.comp));
  const filled=h.avg>0&&h.cap>0&&h.avg/h.cap>=.85;
  const delta=drop?-2:(rise?1:0)+(cups?1:0)+(euro?1:0);
  growth=Math.max(0,Math.min(3,growth+delta));sculpture||=league;
  const stage=Math.min(3,growth+(filled&&!drop?1:0));
  const labels=[rise?'승격':'',drop?'강등':'',cups?'우승 '+cups+'회':'',euro?'유럽 무대':'',filled?'관중 85% 이상':''].filter(Boolean);
  if(labels.length)trail.push([h.s,...labels]);
  return {...h,stage,sculpture,labels,trail:[...trail],festival:!!(rise||cups),shops:['동네 서점','두 번째 팬숍','원정 여행사','광장 호텔'][stage]}
 });
 return years
}
const sites200=['광장','서포터 펍','구단 상점','기념관'];
const locals200=[['윤서','구단 사진사',[2,0,3],['새 유니폼을 먼저 찍어 둘게요.','경기장 지붕 너머 빛이 좋아요.','다음 전시엔 관중석 사진을 걸 거예요.']],['테오','원정 버스 기사',[0,2,1],['첫차를 기다리는 사람이 벌써 있네요.','원정용 머플러를 찾고 있어요.','오늘은 저도 여기서 응원할게요.']],['리아','빵집 주인',[1,3,0],['아침 빵을 배달하러 왔어요.','어린 시절에 보던 유니폼이네요.','돌아가는 팬들한테 빵을 나눠 줄래요.']],['준','유스팀 팬',[3,1,2],['선배들의 사진을 보고 가요.','오늘은 유스 이야기를 듣고 싶어요.','언젠가 제 이름도 등에 새기겠죠?']]];
const sky200=['맑음','비','눈'],time200=['아침','해 질 녘','밤'];
const loc200=()=>({person:val200('Local',locals200),site:val200('Site',sites200),hour:val200('Light',time200,1)});
const paintings=[];
function homeMap200(){const k=['hill','coast','metro','port','mill','alps','green','capital'].indexOf(art?.model?.(d,m,p)?.map);return k>=0?k:hash200(club)%8}
function vista200(h,place=0,frozen=false){
 const {person,hour}=loc200(),a=locals200[person],district=val200('District',cities200,homeMap200()),sky=val200('Sky',sky200,art?.model?.(d,m,p)?.s==='winter'?2:0);
 const retired=history('path').find(x=>x.values[2]==='은퇴식'&&x.values[1] <= (h.date||(+h.s.slice(0,4)+1)+'-06-30'));
 const official=roster.find(x=>[x.sq?.retiredDate,x.leg?.retiredDate,x.leg?.retireDate].some(t=>day(t)&&day(t)<=date&&day(t)<=(h.date||(+h.s.slice(0,4)+1)+'-06-30')));
 const captain=retired?.values[4]||official?.name||hall.find(t=>t.s<=h.s)?.a[0]||'';
 const parade=h.festival||date.slice(5,7)==='12'&&h.s===season;
 const plan={stage:h.stage,clock:hour,weather:sky,district,inside:place,festival:parade,stamp:h.s,gate:h.stad||'HOME GROUND',sculpture:h.sculpture,captain,banner:h.t[0]||'OUR TOWN',quiet:frozen||safe200||sel.still200||art?.model?.(d,m,p)?.move==='off',place:a[2][hour]===place?[214,144,315,428][person]:-40};
 const i=paintings.push(plan)-1;
 return '<figure class="town200"><canvas data-town="'+i+'" width="560" height="204" aria-label="'+esc([h.s,cities200[district],sites200[place],sky200[sky],time200[hour]].join(' '))+'"></canvas>'+(!place&&!frozen?'<div class="scene200">'+[1,3,2].map(a=>act200('site:'+a,sites200[a]+' ↗')).join('')+'</div>':'')+'<figcaption>'+esc([h.s,h.div,h.rank?h.rank+'위':'',h.shops,parade?'축제':'',h.sculpture?'감독 동상':'',captain?'벽화 · '+captain:''].filter(Boolean).join('　·　'))+'</figcaption></figure>'
}
function square200(){
 const e=era200(),i=val200('Age',e,e.length-1),v=e[i],{person:j,site,hour}=loc200(),a=locals200[j],here=a[2][hour],present=site===here;
 const visits=history('wvisit').filter(x=>x.values[0]===''+j),visited=visits.some(t=>t.day===date);
 const stamp=get200('visit',date+'/'+j),now=i===e.length-1;
 const festival=v.festival?'기념 축제':date.slice(5,7)==='12'&&now?'겨울 장터':'동네 산책';
 const event=now&&(g||m.next[0])?(g?g.opp+'전 '+g.gf+'–'+g.ga+' 기억나세요?':'다음 상대는 '+m.next[0].opp+'이죠.'):'그때 이 거리에는 '+v.shops+' 간판이 보였어요.';
 data200.context={풍경시즌:v.s,관찰:v.labels,우승:v.t,가상행사:festival};
 return line(choose200('Age',e.map(x=>x.s),i,'시즌'),choose200('District',cities200,homeMap200(),'도시'),choose200('Light',time200,1,'시각'),choose200('Sky',sky200,art?.model?.(d,m,p)?.s==='winter'?2:0,'날씨'),choose200('Site',sites200,0,'건물'),act200('still',sel.still200?'움직임 재생':'정지'),act200('split',sel.split200?'비교 닫기':'첫 시즌과 비교'))+
 (sel.split200?vista200(e[0],site,true):'')+vista200(v,site)+
 grid(block(festival+' · '+v.s,pill200(v.labels.length?v.labels:['일반 영업'])+desc(['서점 앞 셔터에 오래된 포스터가 붙어 있어요.','팬숍에 새 유니폼이 들어왔어요.','원정 여행사 앞에 여행객이 모여요.','호텔 창마다 불이 켜지고 마지막 버스가 떠나요.'][v.stage])+
 v.trail.slice(-4).reverse().map(x=>row(...x)).join('')+note('테마 속 풍경입니다. 승격·우승·유럽 대회에 각 한 단계, 강등에 두 단계 하락해요. 관중이 정원의 85% 이상이면 한 단계 더해 최대 세 단계예요. 리그 우승 기록에는 동상이 남아요.')),
 block('동네 단골',line(choose200('Local',locals200.map(x=>x[0]+' · '+x[1]),j,'주민'),present?'':act200('find',sites200[here]+' 가기','gold'))+
 desc(a[2].map(x=>sites200[x]).join(' → '))+(present?desc('“'+(visits.length?'감독님, 또 보네요! ':'')+a[3][hour]+' '+event+'”')+(now?visited?note('오늘의 도장 · '+stamp[1]):act200('visit','인사하고 도장 받기','gold'):note('과거 장면에서는 도장을 받지 않아요.')):empty('지금은 '+sites200[here]+'에 있어요.'))+
 note('가상 주민 · 만난 날 '+visits.length+'일 · 하루에 주민별 한 번')+visits.slice(-3).reverse().map(x=>row(x.day,x.values[1])).join('')))
}
const minds200=['담담한 기록가','활달한 동료','말없는 승부사','낙천적인 선배'];
const subjects200=['처음 만난 날','가장 가까운 동료','부상과 복귀','작별과 재회'];
function with200(x){
 const list=matches100().filter(t=>player100(t,x.id)?.min>0),pairs=new Map();
 for(const t of list)for(const v of new Set(t.members.map(q=>q.id)))if(v!==x.id&&player100(t,v)?.min>0&&who(v))pairs.set(v,(pairs.get(v)||0)+1);
 const allies=[...pairs].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const firstGame=list.at(-1),debut=life20(x).find(t=>/데뷔|첫 출전/.test(t.tag)&&!/대표/.test(t.tag)&&t.who==='공개 기록');
 const exact=debut&&list.find(t=>t.date===debut.date),squad=exact||firstGame;
 const labels=Array.from(new Set(squad?.members.map(t=>t.id))).filter(k=>k!==x.id&&player100(squad,k)?.min>0&&who(k)).map(k=>who(k).name);
 return {list,allies,squad,labels,exact}
}
function memo200(){
 if(!first)return empty('선수 ID가 있는 명단을 기다리고 있어요.');
 const x=first,id=x.id,profile=get200('mind',id),tone=val200('Tone',minds200,profile.length?Math.max(0,minds200.indexOf(profile[0])):hash200(id)%4),q=val200('Question',subjects200),{list,allies,squad,labels,exact}=with200(x);
 const best=allies[0],sum=list.reduce((s,t)=>s+player100(t,id).min,0),tiesList=of('tie').filter(t=>t.a.slice(0,2).includes(id));
 const pub=life20(x).filter(t=>t.who==='공개 기록'||t.who==='이적 기록 대조');
 const timeline=life20(x).map(t=>[t.date,t.tag,t.who]);
 for(const t of history('path').filter(t=>t.values[0]===id))timeline.push([t.values[1],t.values[2],t.values[3]||'감독 입력','감독 기록']);
 const fields=[['injuryDate','부상 시작'],['returnDate','복귀'],['retiredDate','은퇴'],['lastApp','마지막 출전']];
 for(const [k,v] of fields){const dt=day(x.sq?.[k]||x.leg?.[k]);if(m.past(dt)&&!timeline.some(t=>t[0]===dt&&t[1]===v))timeline.push([dt,v,'공개 기록'])}
 timeline.sort((a,b)=>a[0].localeCompare(b[0]));
 const event=timeline.find(t=>/데뷔|첫 출전|유스 입단/.test(t[1])),recover=timeline.filter(t=>/복귀|부상/.test(t[1])).at(-1),retire=timeline.find(t=>/은퇴/.test(t[1]));
 const last=list[0],story=[event?event[0]+'에 적어 둔 ‘'+event[1]+'’부터 다시 읽고 싶어요.':squad?squad.date+' '+squad.opp+'전부터 앨범이 남아 있어요.':'첫 만남을 여백에 적어 주세요.',best?who(best[0]).name+'하고 같은 경기에서 뛴 기록이 '+best[1]+'번이나 있네요.':'같이 뛴 동료들의 이름도 남기고 싶어요.',recover?recover[0]+'의 '+recover[1]+' 기록이 남아 있네요.':m.health.includes(x.sq)?'지금은 회복에 집중할게요.':'몸이 힘들었던 날들을 적어 두면 어떨까요?',retire?'마지막 장에 '+retire[0]+'의 은퇴 이야기를 남겨 주세요.':last?'마지막으로 기록된 '+last.opp+'전도 잊지 말아 주세요.':'다시 만나는 날엔 어떤 이야기를 하게 될까요?'][q];
 const reply=['감독님, 기록을 함께 볼까요? ','아, 그 얘기요! ','짧게 말할게요. ','천천히 돌아봐도 괜찮아요. '][tone]+story;
 const memories=history('wletter').filter(t=>t.values[0]===id),replyId=JSON.stringify([id,date,q]);
 data200.context={선수:x.name,창작화자:minds200[tone],주제:subjects200[q],출전확인:list.length,분:sum,동료:allies.slice(0,3).map(([k,n])=>[who(k).name,n]),공개이력:pub.slice(-5).map(t=>[t.date,t.tag])};
 data200.letter=[replyId,[id,x.name,subjects200[q],reply]];
 data200.film=timeline.map(([date,tag,body,kind])=>({date,tag,title:x.name,body:[body,kind].filter(Boolean).join(' ')}));
 return hero200('PLAYER LETTER   /   '+season,x.name+'의 편지',list.length+'경기 · '+sum+'분 확인　/　'+(best?'함께 뛴 동료 1위 '+who(best[0]).name:'동료 기록 대기'),realFace(x)||'<b class="shirt200">'+esc(x.sq?.number||'★')+'</b>')+
 line(person('A',id,'선수'),choose200('Tone',minds200,tone,'창작 말투'),act200('mind','성격 기억'),sub('people','인연 편집'),sub('family','계보·은퇴식'))+
 grid(block('감독님께',choose200('Question',subjects200,q,'편지 주제')+desc('“'+reply+'”')+note('창작 대화 · 실제 발언이나 성격이 아닙니다.')+act200('letter','오늘의 편지 보관','gold')+memories.slice(-4).reverse().map(t=>row(t.day,t.values[2],t.values[3])).join('')),
 block(exact?'데뷔전 동료':'확인된 첫 경기의 동료',(squad?desc(squad.date+' · '+squad.opp+'전')+pill200(labels):empty('경기별 출전 시간을 기다립니다.'))+note('최근 900경기 내 양쪽 모두 출전 시간이 있는 경기입니다. 같은 시각의 출전이나 선발 여부는 추정하지 않아요.')+
 allies.slice(0,4).map(([k,n])=>row(who(k).name,n+'경기')).join('')+tiesList.map(t=>row(t.a[3],ties[+t.a[2]],t.a[4],'감독 지정')).join('')))+
 block('선수 연표',timeline.map(t=>row(...t)).join('')+(timeline.length?act200('film','개인 다큐 보기'):'')+line(choose200('Life',['부상 시작','복귀','마지막 출전','코치로 재회','선수로 재회'],0,'직접 기록'),f100('기록 날짜','Life',date,10,'date'),f100('장면 설명','LifeText','',100),act200('life','연표에 기록')))
}


function homecoming200(){
 let old=[];try{old=X.vault().clubs.filter(t=>t.q.date&&t.q.date<=date)}catch(_){}
 const names=[...new Set([...m.seasons.map(x=>x.club),...old.map(t=>t.name)])].filter(x=>x&&x!==club);
 const target=names[val200('Ex',names)],past=m.seasons.filter(x=>x.club===target).sort((a,b)=>a.season.localeCompare(b.season)),ex=old.find(t=>t.name===target)?.q;
 const games=target?matches100().filter(x=>x.opp===target):[],onRoad=games.filter(x=>x.home===false).at(-1),next=m.next.find(x=>x.opp===target);
 const table=arr(d.table).filter(v=>v.team===target),rank=table.length===1&&table[0].pos>0?table[0].pos:null;
 const former=new Map();
 for(const y of ex?.world?.seasons||[])if(y.date<=date)for(const r of y.r)former.set(r[0],r[1]);
 const met=games.flatMap(t=>[...former].flatMap(([id,n])=>{
  const a=t.visitors?.filter(u=>u.id===id);return a?.length===1&&a[0].min>0?[[t.date,n,a[0].min+'분']]:[]
 }));
 const same=[...former].filter(([id,n])=>m.players.get(id)?.sq).map(([id,n])=>n);
 const track=history('wafter').filter(x=>x.values[0]===target),h=track.at(-1);
 const honors=[];let pts=0;
 for(const a of era200()){
  const score=2*a.t.length+(/승격/.test(a.note||'')?1:0)-(/강등/.test(a.note||'')?1:0);
  pts+=score;if(score)honors.push([a.s,a.t.join(' · ')||a.note,pts+'점'])
 }
 const similar=h&&past.filter(t=>t.division===h.values[1]&&num(t.position)>0).sort((a,b)=>a.position-b.position)[0];
 const chapter=m.seasons.slice().sort((a,b)=>a.season.localeCompare(b.season));
 data200.context={친정팀:target,과거성적:past.slice(-5).map(t=>[t.season,t.division,t.position]),확인한맞대결:games.length,최근상대감독:games.find(x=>x.mgr)?.mgr,현재순위:rank};
 data200.film=chapter.map(t=>({date:t.season,tag:t.division||'경력',title:t.club,body:[t.position?t.position+'위':'',t.outcome].filter(Boolean).join(' ')}));
 const my=get200('desk','main');
 return hero200('MANAGER   /   '+(d.manager||'MY CAREER'),my[0]||'나의 감독실',club+' 테마 명성 '+pts+'점　·　우승 +2, 승격 +1, 강등 −1　·　FM과 무관',sub('study','감독실 꾸미기'))+
 grid(block('감독 수첩',f100('감독실 명패','Name',my[0],40)+f100('이번 시즌의 목표','Goal',get200('goal',season)[0],120)+line(act200('desk','명패 저장'),act200('goal','목표 저장'),act200('film','경력 다큐'))+history('wgoal').slice(-5).reverse().map(t=>row(t.id,t.values[0])).join('')),
 block('명성의 전환점',honors.slice(-6).map(t=>row(...t)).join('')||empty('승격·우승·강등 기록 대기')))+
 (target?block('다시 찾은 '+target,line(choose200('Ex',names,0,'전 소속팀'),metric('직접 맞대결',form(games),'최근 900경기 범위'),metric('현재 순위',rank?rank+'위':'미확인',rank?d.division:'현재 순위표 기준'))+desc(onRoad?'확인한 첫 방문 · '+onRoad.date+'　'+onRoad.gf+'–'+onRoad.ga:next?'다음 재회 · '+day(next.date):'확인된 원정 기록이 없어요.')+
 grid(block('지나온 시즌',past.slice(-8).map(t=>row(t.season,t.division,t.position?t.position+'위':'—',t.points!=null?t.points+'점':'—')).join('')+games.slice(0,5).map(t=>row(t.date,t.mgr||'감독 미확인',t.gf+'–'+t.ga)).join('')),
 block('제자와의 재회',pill200(same)+note('전 구단 앨범에서 지금 선수단으로 이어진 선수 '+same.length+'명')+(met.length?met.slice(0,6).map(t=>row(...t)).join(''):empty('전 구단 앨범과 상대 출전 명단에서 일치하는 ID를 기다립니다.'))))+
 line(f100('후임 감독','Successor','',50),f100('대회','Division',rank?d.division:'',70),f100('확인한 순위','Place',rank||'',3,'number'),act200('after','관찰 저장'))+note('경기 감독과 후임 감독은 구분합니다. 후임 기록은 직접 입력하며 같은 대회의 순위끼리만 비교합니다.')+
 track.slice(-8).reverse().map(t=>row(t.day,t.values[2],t.values[1],t.values[3]+'위','직접 기록')).join('')+(similar?desc('같은 대회 내 최고 '+similar.position+'위 · '+h.values[2]+' 감독 '+h.values[3]+'위 · '+(similar.position>+h.values[3]?'내 순위를 넘어섰어요.':similar.position===+h.values[3]?'같은 순위입니다.':'내 최고 순위가 앞서요.')):'')):empty('다른 구단에서 보낸 시즌이 확인되면 후임 감독과 친정팀을 비교할 수 있어요.'))+
 block('감독 경력',chapter.slice().reverse().map(t=>row(t.season,t.club,t.division,t.outcome||'')).join('')||empty('시즌 경력 대기'))
}
const supporter200=['골대 뒤 원정단','오래된 시즌권','유스 가족석','전술 연구회'];
const lastFive=m.games.slice(0,5),swing=summary(lastFive);
function voice200(i){
 const form5=form(lastFive),focus=m.next[0]?.opp,play=m.pupils.size;
 return [
  focus?focus+'전에는 머플러를 같이 들어요. 첫 소절은 우리가 부를게요.':'다음 일정이 뜨면 버스부터 알아볼게요.',
  lastFive.length?form5+'. '+(swing.W>swing.L?'이럴 때일수록 다음 한 경기가 중요하지.':'오래 봤지만 응원이 가장 필요한 건 바로 지금이에요.'):'개막일만 기다리고 있어요.',
  play?'유스 기록에 '+play+'명이나 있네요. 다음 경기 명단부터 보고 싶어요.':'유스 소식을 먼저 들려주세요.',
  lastFive.length?'최근 '+lastFive.length+'경기 '+swing.gf+'득점 '+swing.ga+'실점. '+(swing.ga>lastFive.length?'수비 간격부터 짚어 보죠.':'무실점 경기들을 다시 볼까요?'):'날짜와 상대가 맞는 보고서가 필요해요.'
 ][i]
}
function terrace200(){
 const group=val200('Stand',supporter200),n=supporter200[group],votes=history('wvote').filter(t=>t.values[0]===season);
 const counts=[...new Set(votes.map(t=>t.values[2]))].map(id=>[votes.find(t=>t.values[2]===id).values[3],votes.filter(t=>t.values[2]===id).length]).sort((a,b)=>b[1]-a[1]);
 const s=get200('chant',group),own=votes.find(t=>t.values[1]===n),chant=s[0]||song,b=s[1]||banner;
 const days=lastFive.slice().reverse().map(t=>t.res==='W'?'승':t.res==='D'?'무':'패');
 const support=(a)=>a.length?Math.round(a.reduce((n,x)=>n+({W:3,D:1,L:0}[x.res]),0)*100/(3*a.length)):null;
 data200.context={가상응원단:n,실제최근전적:form(lastFive),창작표시필수:true};
 return '<div class="flag30"><small>'+esc(n)+'</small><strong>'+esc(b)+'</strong>'+esc(chant)+'</div>'+
 grid(block('관중석에서',choose200('Stand',supporter200,group,'응원단')+desc('“'+voice200(group)+'”')+pill200(days)+note('창작 반응 · 최근 최대 5경기 승점 비율을 가상 열기로 표현합니다.')+
 row('현재 열기',lastFive.length?support(lastFive)+'%':'—','직전 5경기',m.games.length>=10?support(m.games.slice(5,10))+'%':'—')+
 f100('응원가','Chant',chant,80)+f100('걸개','Banner',b,55)+line(act200('chant','응원석 저장'),act200('beat','응원 박자 듣기'))+'<output id="beat200"></output>'),
 block('올해의 레전드 투표',note('감독이 네 응원단을 대표해 각 한 표씩 행사합니다. 같은 응원단에서 다시 고르면 표가 바뀝니다.')+(first?line(person('A',first.id,'후보'),act200('vote','한 표 행사','gold')):'')+
 desc(n+'　/　'+(own?own.values[3]:'투표 대기'))+
 counts.map(([n,v])=>row(n,v+'표',v===counts[0][1]?(counts[1]?.[1]===v?'공동 1위':'1위'):'')).join('')+
 votes.map(t=>row(t.values[1],t.values[3])).join('')+line(sub('golden','역대 XI'),sub('legacy','레전드 헌액'))))
}
const mast200=['우리 동네 신문','전국 스포츠','전술 노트','이적 통신','팬 게시판','구단 매거진'];
function articles200(){
 const match=(m.games[+sel.zNewsGame||0]||g),v=summary(m.games),name=match?.opp,score=match?match.gf+'–'+match.ga:'',paper=m.next[0];
 const moves=[...m.arrive.map(x=>[day(x.date),x.player||x.name,'합류']),...m.away.map(x=>[day(x.date),x.player||x.name,'이동'])].sort((a,b)=>b[0].localeCompare(a[0]));
 const shape=match&&matches100().find(t=>signature(match)===t.r);
 const flow=match?({W:'승리를 기록했다',D:'승부를 가리지 못했다',L:'아쉬운 패배를 기록했다'})[match.res]:'';
 const call=paper?'다음 상대는 '+paper.opp+'. '+day(paper.date)+' 일정을 확인하자.':'다음 경기 공지를 기다린다.';
 const teams=arr(d.table).filter(t=>num(t.pos)>0).sort((a,b)=>a.pos-b.pos).slice(0,3).map(t=>t.pos+'위 '+t.team);
 return [
  [name?name+'전 '+score+', 우리 동네의 하루':club+'의 새 출발',match?match.date+', '+club+'의 '+match.comp+' 경기. '+(match.home==null?'':match.home?'홈에서 ':'원정에서 ')+flow+'.':'시즌의 첫 결과를 기다리고 있다.',call],
  [d.status?.position?d.division+' '+d.status.position+'위, 다음 한 발은?':'시즌 판도는 아직 안갯속',teams.length?teams.join(' · '):'리그 상위권 자료가 아직 들어오지 않았다.',club+'의 확인된 시즌 공식전은 '+form(m.games)+'. 리그 순위와 별도 집계다.'],
  [shape?.a?shape.a+'의 맞은편, '+(shape.b||'전형 미확인'):'전형 확인이 먼저다',match?name+'전 결과는 '+score+'. '+(shape?.reason||'최근 900경기 범위 밖')+(shape?.mark?.length?' · 감독 수동 표시 포함':''):'경기 대조 전이다.',m.games.length?'시즌 공식전 '+m.games.length+'경기에서 '+v.gf+'득점 '+v.ga+'실점. 두 선수가 함께 뛴 경기를 따로 살펴보자.':'선수 조합별 출전 자료가 필요하다.'],
  [moves.length?moves[0][1]+'의 '+moves[0][2]+', 달라진 명단':'이적 소식 대기',moves.slice(0,4).map(a=>a.join(' ')).join(' / ')||'확인된 변동이 없다.','180일 안에 계약이 끝나는 선수는 '+m.exp.length+'명이다. 연장 여부는 확인 전이다.'],
  ['경기장 밖 네 목소리',supporter200.slice(0,2).map((t,i)=>t+'　“'+voice200(i)+'”').join('　'),supporter200.slice(2).map((t,i)=>t+'　“'+voice200(i+2)+'”').join('　')],
  [club+'의 기록실을 열다',m.cups.length?'보관한 우승 '+m.cups.length+'건. '+m.cups.slice(-3).map(t=>t.s+' '+t.n).join(' / '):'오늘은 한 시즌의 기록을 한 장에 모았다.',m.pupils.size+'명의 유스 기록이 남았다. '+call]
 ]
}
function gazette200(){
 const i=val200('News',mast200),all=articles200(),[title,body,tail]=all[i],x=m.games[+sel.zNewsGame||0]||g;
 const file=history('wnews').slice().reverse();
 const label=x?x.date+' · '+x.comp+' · '+x.opp:'시즌 개막';
 data200.context={매체:mast200[i],창작여부:i===4,기사기준일:date,선택경기:x?[x.date,x.opp,x.comp,x.gf,x.ga]:null,기사재료:[body,tail]};
 data200.news=[JSON.stringify([date,i,x?.date||'',brief(x?.opp,90)]),[mast200[i],title,body,tail]];
 data200.film=all.map(([title,body],j)=>({date,tag:mast200[j]+(j===4?' · 창작':''),title,body}));
 return line(choose200('News',mast200,0,'매체'),m.games.length?choose200('NewsGame',m.games.map(t=>t.date+' · '+t.opp),0,'지역·전술판의 경기'):'',act200('news','스크랩'),act200('film','스포츠 방송 보기','gold'))+
 '<div class="paper200"><small>YAGOBI　/　'+esc(date)+'　/　'+(i===4?'가상 팬들의 창작 대화':'경기 기록으로 만든 가상 기사')+'</small><h2>'+esc(mast200[i])+'</h2><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p><p>'+esc(tail)+'</p></div>'+
 note('오늘자 신문입니다. 경기 선택은 지역지와 전술판에 적용됩니다. '+label)+
 block('내 스크랩',file.length?file.map(t=>'<details><summary>'+esc(t.day+'　'+t.values[0]+' · '+t.values[1])+'</summary>'+desc(t.values[2])+desc(t.values[3])+act200('del:'+manual.indexOf(t),'스크랩 삭제')+'</details>').join(''):empty('남겨 두고 싶은 지면을 스크랩하세요.'))
}


function pair200(){
 if(!first||!second)return empty('서로 다른 선수 ID가 두 개 이상 필요합니다.');
 const all=matches100(),opponents=['모든 상대',...new Set(all.map(t=>t.opp))],at=val200('Enemy',opponents);
 const venue=['모든 장소','홈 경기','원정 경기'],site=val200('Ground200',venue),sides=['윙백 위치 전체','높게','기본'],side=val200('Height',sides);
 const rows=all.filter(t=>(!at||t.opp===opponents[at])&&(!site||t.home===(site===1))&&(!side||t.side===(side===1?'high':'low')));
 const valid=rows.filter(t=>player100(t,first.id)?.min!=null&&player100(t,second.id)?.min!=null);
 const both=valid.filter(t=>player100(t,first.id).min>0&&player100(t,second.id).min>0),solo=valid.filter(t=>!both.includes(t));
 const known=rows.filter(t=>t.a),r=all.filter(t=>t.opp===m.next[0]?.opp);
 function stats(v){
  const f=summary(v);return [v.length,form(v),f.gf+'득 '+f.ga+'실',v.length?'경기당 득실 '+((f.gf-f.ga)/v.length).toFixed(2):'—']
 }
 const groups=[['동반 출전',both],['한 명 이상 0분',solo],...['4-3-3','4-2-3-1'].map(a=>['함께 · '+a,both.filter(t=>t.a===a)]),['전체 · 4-3-3',known.filter(t=>t.a==='4-3-3')],['전체 · 4-2-3-1',known.filter(t=>t.a==='4-2-3-1')]];
 const query=[first.id,second.id,opponents[at],venue[site],sides[side]],savedKey=JSON.stringify(query);
 const next=m.next[0],review=history('wreview').filter(x=>x.values[0]===first.id&&x.values[1]===second.id);
 const advice=both.length<3?'동반 출전 표본이 세 경기 미만이에요. 조건을 풀어 보세요.':summary(both).ga>both.length?'수비 코치 · 첫 실점 전 두 선수의 복귀 위치를 확인해 보세요.':'공격 코치 · 두 선수의 측면과 중앙 간격을 한 자리만 바꿔 비교하세요.';
 data200.context={조합:[first.name,second.name],조건:query.slice(2),감독표시포함:true,근거:groups.map(([n,a])=>[n,...stats(a)]),다음상대:next?.opp,해당상대전적:stats(r),인과추론금지:true};
 data200.review=[savedKey,[...query,form(both),first.name,second.name]];
 return line(person('A',first.id,'선수 A'),person('B',second.id,'선수 B',first.id),choose200('Enemy',opponents,0,'상대'),choose200('Ground200',venue,0,'장소'),choose200('Height',sides,0,'우측 윙백'))+
 hero200('TACTICAL LAB   /   '+rows.length+'경기',first.name+' × '+second.name,advice,sub('dna','전형·윙백 표시'))+
 grid(block('같은 경기에 뛴 조합',groups.map(([n,a])=>row(n,...stats(a))).join('')+note('최근 최대 900경기에서 두 선수의 출전 분이 모두 확인된 '+valid.length+'경기 기준입니다. 명단 누락과 중복은 제외합니다. 전체 전형 행은 조합과 관계없이 집계합니다.')+note('전형 미상 '+(rows.length-known.length)+'건 · 감독 표시 '+rows.filter(t=>t.mark.length).length+'건 · 교체 시간 중첩과 인과관계는 알 수 없어요.')),
 block('다음 상대 · '+(next?.opp||'미정'),desc('조건 필터와 별도로 최근 대결을 봅니다. '+form(r))+
 r.slice(0,5).map(t=>row(t.date,t.home==null?'—':t.home?'홈':'원정',t.a||'—',t.b||'—',t.gf+'–'+t.ga)).join('')+
 desc(r.length<3?'아직 맞대결이 적어요. 첫 15분의 압박 방향을 기록해 보세요.':summary(r).ga>r.length?'지난 대결의 실점을 복기하고 수비 폭을 한 단계씩 점검하세요.':'지난 대결에서 사용한 전형을 먼저 확인하세요.')+
 f100('한 자리 실험과 관전 포인트','Try','',160)+line(act200('review','실험 기록','gold'),art?sub('lab','전술 비교'):'')+
 review.slice(-4).reverse().map(x=>row(x.day,x.values.slice(2,5).join(' / '),x.values[5],x.values[8])).join('')))+
 block('동반 출전 근거',both.slice(0,16).map(t=>row(t.date,t.opp,t.comp,t.a||'—',player100(t,first.id).min+'분',player100(t,second.id).min+'분',t.gf+'–'+t.ga)).join('')||empty('경기 보고서의 두 선수 출전 시간을 확인하세요.'))
}
const positions200=['GK','FB','CB','CM','AM','W','ST'];
function best200(archiveOnly=false){
 const choices=['전 시즌',...seasons200.map(t=>t.s)],idx=val200('Epoch',choices),selected=idx?seasons200.slice(idx-1,idx):seasons200;
 const roles=sel.zXI==='1'?[1,2,2,3,0,2,1]:[1,2,2,2,1,2,1],table=new Map();
 const since=selected.filter(t=>t.r.length);
 for(const h of since)for(const r of h.r){
  if(h.r.filter(t=>t[0]===r[0]).length!==1)continue;
  const [id,n,pos,app,goals,assists]=r;if(!(app>0))continue;
  const a=table.get(id)||{id,n,apps:0,points:0,roles:{},seasons:0};a.apps+=app;a.seasons++;
  const role=X.role200({pos});if(role)a.roles[role]=(a.roles[role]||0)+app;
  const rate=num(r[8])>0&&r[8]<=10?r[8]:null;
  a.points+=app+(goals||0)*2+(assists||0)+(rate?Math.max(0,rate-6)*app:0);table.set(id,a)
 }
 const ranking=[...table.values()].sort((a,b)=>b.points-a.points||b.apps-a.apps||a.id.localeCompare(b.id));
 for(const a of ranking)a.role=Object.entries(a.roles).sort((a,b)=>b[1]-a[1])[0]?.[0];
 const group=positions200.map((k,i)=>Array.from({length:roles[i]},(_,j)=>ranking.filter(a=>a.role===k)[j]||{role:k}));
 const xi=group.flat().filter(a=>a.id),count=xi.length,slots=[group[0],[group[1][0],...group[2],group[1][1]],group[3],[group[5][0],...group[4],group[5][1]],group[6]];
 if(archiveOnly)return xi.map(t=>[t.role,t.n,t.apps+"경기",t.seasons+"시즌"]);
 const peaks=seasons200.map((h,i)=>{const prev=seasons200[i-1],ids=new Set((prev?.r||[]).filter(x=>x[3]>0).map(r=>r[0]));
 const keep=h.r.filter(t=>t[3]>0&&ids.has(t[0])).length;
 return [h.s,h.t.length,keep,h.t.join(' · '),prev&&+prev.s.slice(0,4)+1===+h.s.slice(0,4)&&ids.size&&h.r.length?keep+'명 유지':'명단 대조 대기']
 }).sort((a,b)=>b[1]-a[1]||b[2]-a[2]);
 const {best,title}=streak();
 const name=choices[idx]+' · '+(sel.zXI==='1'?'4-3-3':'4-2-3-1');
 data200.xi=[name,xi.map(t=>t.n+' · '+t.role)];
 data200.context={앨범기준:name,집계시즌:since.length,후보:xi.map(t=>[t.n,t.role,t.apps,Math.round(t.points)]),최다연속우승:best};
 return line(choose200('Epoch',choices,0,'세대'),choose200('XI',['4-2-3-1','4-3-3'],0,'선정 전형'),act200('xi','선정 명단 전시','gold'),sub('legacy','왕조와 헌액'))+
 grid(block('역대 XI · '+count+' / 11','<div class="pitch200">'+slots.slice().reverse().map(a=>'<div>'+a.map(t=>'<span><b>'+esc(t.role)+'</b>'+esc(t.n||'미정')+'</span>').join('')+'</div>').join('')+'</div>'+
 note('선수 명단이 있는 '+since.length+'시즌 · 출전 수 + 골×2 + 도움 + 평점 6 초과분×출전 수. 확인된 항목만 반영해요. 가장 많이 뛴 시즌 포지션별로 선발하며 빈자리는 남겨 둬요.')),
 block('황금세대 전시관',desc(best?title+' · 최장 '+best+'시즌 연속 우승':'같은 대회 우승 기록 대기')+peaks.slice(0,5).map(t=>row(t[0],t[1]?'우승 '+t[1]+'회':'우승 기록 없음',t[4],t[3])).join('')+note('우승 횟수가 많은 시즌부터 전시해요. 유지 인원은 직전 시즌과 현재 모두 출전이 확인된 선수입니다.')+history('wxi').slice(-4).reverse().map(t=>'<details><summary>'+esc(t.id)+'</summary>'+pill200(t.values)+'</details>').join('')))+
 block('선정 근거',xi.map(t=>row(t.role,t.n,t.seasons+'시즌',t.apps+'경기',t.points.toFixed(1)+'점')).join('')||empty('출전 수와 포지션이 있는 시즌 명단을 기다려요.'))
}
function editor200(){
 const a=m.games.slice(0,8),hi=Math.max(1,...a.flatMap(t=>[t.gf,t.ga])),next=m.next[0],s=summary(a),leader=[...roster].filter(t=>t.sq&&num(t.sq.goals)!=null).sort((a,b)=>b.sq.goals-a.sq.goals)[0];
 const player=who(sel.zA)||leader||first;
 data200.focus=player?.id;data200.context={경기수:a.length,득실:[s.gf,s.ga],선택선수:player?.name,다음상대:next?.opp};
 return '<div class="ink200">'+hero200('먹빛 브리핑　·　'+date,next?next.opp+'전 준비':'감독 브리핑',[d.division,season,d.status?.position?d.status.position+'위':'',next?.date&&day(next.date),next?.comp].filter(Boolean).join('    /    '),'<strong class="big200">'+esc(num(d.status?.points)??'—')+'<small> 승점</small></strong>')+
 grid(block('최근 공식전',line(metric('기록',form(a),a.length+'경기'),metric('득실',s.gf+' : '+s.ga,'구단 기준'))+
 '<div class="bars200">'+a.slice().reverse().map(t=>'<div title="'+esc(t.date+' '+t.opp)+'"><div><i style="height:'+Math.round(80*t.gf/hi)+'px"></i><i style="height:'+Math.round(80*t.ga/hi)+'px"></i></div>'+t.gf+'–'+t.ga+'<small>'+esc(t.opp.slice(0,4))+'</small></div>').join('')+'</div>'+note('왼쪽 밝은 막대는 득점, 오른쪽 빗금은 실점')+line(sub('pair','조합 분석'),sub('gazette','신문 보기'))),
 block('선수 집중 분석',player?line(person('A',player.id,'주목할 선수'))+hero200('PLAYER FILE',player.name,[player.sq?.pos,player.sq?.apps!=null?player.sq.apps+'경기':'',player.sq?.goals!=null?player.sq.goals+'골':'',player.sq?.assists!=null?player.sq.assists+'도움':''].filter(Boolean).join(' · '),realFace(player)||'<b class="shirt200">'+esc(player.sq?.number||'★')+'</b>')+
 line(act200('read','선수의 편지'),sub('family','커리어 기록')):empty('명단 수신 대기')))+
 grid(block('선수단 점검',row('부상 표시',m.health.length+'명')+m.health.slice(0,4).map(t=>row(t.name,t.injury||'부상 표시')).join('')+row('180일 안에 만료',m.exp.length+'명')+m.exp.slice(0,4).map(t=>row(t.name,day(t.contract))).join('')),
 block('코치 회의',desc(m.health.length?'의무팀 · 부상 표시가 있는 선수의 출전 가능 여부부터 확인하세요.':'수석 코치 · 경기 보고서와 전형을 먼저 대조하세요.')+desc(m.exp.length?'단장 · '+m.exp[0].name+'의 계약 기간을 점검하세요.':'유스 코치 · 유스와 1군의 동반 출전 경기를 비교하세요.')+line(sub('council','안건 남기기'),sub('edit','시즌 다큐'))))+'</div>'
}
function decade200(){
 const e=era200(),a=val200('FromYear',e,0),b=val200('ToYear',e,e.length-1),lo=Math.min(a,b),hi=Math.max(a,b),f=e[lo],t=e[hi],slice=e.slice(lo,hi+1),key=JSON.stringify([f.s,t.s]),old=get200('time',key),cups=slice.flatMap(x=>x.t);
 const shared=t.r.filter(r=>r[3]>0&&f.r.some(v=>v[0]===r[0]&&v[3]>0));
 const years=slice.map(x=>({date:x.s,tag:x.div||'구단 기록',title:x.t.join(' · ')||x.note||club,body:[x.rank?x.rank+'위':'',x.pts!=null?x.pts+'점':'',x.stad].filter(Boolean).join(' · ')}));
 data200.context={비교시즌:[f.s,t.s],기록시즌:slice.length,같은선수:shared.map(x=>x[1]).slice(0,8),우승:cups,시대별성과:years.slice(-8)};
 data200.film=years;data200.time=key;
 const story=[club+'　'+f.s+' – '+t.s,'앨범 '+slice.length+'권 / 우승 '+cups.length+'건',...years.map(x=>[x.date,x.tag,x.title,x.body].join('　')),'두 시즌 모두 출전한 선수 · '+(shared.map(x=>x[1]).join(' / ')||'대조 대기'),'감독이 남긴 글 · '+(old[0]||'')];
 data200.download=story.join('\n');
 return line(choose200('FromYear',e.map(x=>x.s),0,'첫 장'),choose200('ToYear',e.map(x=>x.s),e.length-1,'마지막 장'),act200('film','시즌 다큐','gold'),act200('download','회고록 TXT'))+
 grid(vista200(f,0,true),vista200(t,0,true))+
 grid(block('그때와 지금',row('구장',f.stad||'—',t.stad||'—')+row('정원',fmt(f.cap),fmt(t.cap))+row('평균 관중',fmt(f.avg),fmt(t.avg))+row('대회 우승',f.t.join(' · ')||'—',t.t.join(' · ')||'—')+row('기간 내 우승',cups.length+'건')+note('두 시점의 기록을 같은 날씨로 재현했습니다. 실제 과거 캡처가 아닙니다.')+pill200(shared.map(x=>x[1]))+note('양쪽 시즌 모두 출전한 선수 · 중간 시즌의 연속 재적은 별도 확인')),
 block('미래의 나에게',f100('이 구간에 남기는 한 줄','Time',old[0],200)+act200('time','타임캡슐 봉인')+history('wtime').slice(-5).reverse().map(x=>row(x.day,x.values[1],x.values[0])).join('')+line(sub('book','자서전'),sub('vault','기록 관리'),sub('access','화면·점검'))))+
 block('기억 서랍',note('월드 기록을 개별 삭제할 수 있어요. AI 대화는 선택한 코치 창에서만 다시 표시해요.')+manual.map((t,i)=>t.k.startsWith('w')?line(row(t.day,kind200[t.k],t.k==='wai'?'저장한 대화':t.values[1]||t.values[0]),act200('del:'+i,'삭제')):'').join(''))
}


const kind200={w7avatar:'선수 배지',w7digest:'하루 요약',w7cup:'팬 시상',w7meeting:'회의 결정',w6track:'선수 추적',w6mark:'감독 이정표',w6vote:'팬 반응',w5ground:'시즌 디자인',w5met:'동네 사람들',w5decision:'감독의 결정',w5story:'인생 시나리오',w5watch:'관전 포인트',w5ink:'먹빛 배치',w5voice:'방송 투고',w5lead:'구단 계보',w5rival:'더비 지정',w4visit:'도시 수첩',w4chapter:'면담 기억',w4boss:'감독 계보',w4fan:'팬 응답',w4banner:'광장 걸개',w4ticket:'경기 티켓',w4answer:'기자회견',w4exhibit:'기념관',w4album:'시즌 요약',w3talk:'선수 면담',w3local:'동네 인사',w3stands:'응원석',w3pledge:'선수 약속',w3derby:'맞대결',w3alum:'동창회',w3goal:'감독 철학',w3pin:'배지',w3look:'테마',w3widgets:'위젯',w3turn:'역전승',w3ending:'은퇴식',wvisit:'주민 도장',wmind:'성격',wletter:'편지',wdesk:'명패',wgoal:'목표',wafter:'후임 관찰',wchant:'응원석',wvote:'대표 투표',wnews:'스크랩',wreview:'전술 실험',wxi:'역대 XI',wtime:'회고',wai:'AI 대화'};
function page200(){
 const html=({square:square200,memo:memo200,homecoming:homecoming200,terrace:terrace200,gazette:gazette200,pair:pair200,golden:best200,editor:editor200,decade:decade200})[mode]();
 return '<div class="ar30 edition200">'+html+'</div>'
}
function user200(n,z){
 const {person:j,site,hour}=loc200(),fo=locals200[j],group=val200('Stand',supporter200),ex=data200.context?.친정팀;
 if(n==='site'&&sites200[z])sel.zSite=z; if(n==='still')sel.still200=!sel.still200;
 if(n==='split')sel.split200=!sel.split200;
 if(n==='find')sel.zSite=String(fo[2][hour]);
 if(n==='visit'&&site===fo[2][hour]&&!get200('visit',date+'/'+j).length)set200('visit',date+'/'+j,[j,sites200[site],fo[0]]);
 if(n==='mind'&&first)set200('mind',first.id,[data200.context.창작화자,first.name]);
 if(n==='letter'&&data200.letter)set200('letter',...data200.letter);
 if(n==='life'&&first){
  const tag=['부상 시작','복귀','마지막 출전','코치로 재회','선수로 재회'][+sel.zLife||0],dt=day(field('Life'));
  if(!dt||dt>date)return alert100('게임 날짜 이전의 올바른 날짜를 선택하세요.');
  record('path',[first.id,dt,tag].join('/'),[first.id,dt,tag,field('LifeText'),first.name])
 }
 if(n==='desk'&&field('Name'))set200('desk','main',[field('Name')]);
 if(n==='goal'&&field('Goal'))set200('goal',season,[field('Goal')]);
 if(n==='after'&&ex){
  const k=+field('Place');if(!ints(k,1,300)||!field('Division')||!field('Successor'))return alert100('후임 감독·대회·순위(1~300)를 확인하세요.');
  set200('after',JSON.stringify([brief(ex,180),date]),[ex,field('Division'),field('Successor'),k])
 }
 if(n==='chant'&&field('Chant')&&field('Banner'))set200('chant',group,[field('Chant'),field('Banner')]);
 if(n==='beat'){if(art&&(!art.canStart?.()||held7()))return false;if(safe200)return alert100('안전 모드 또는 절전 상태에서는 음향을 끕니다.');
  const out=$('#beat200');try{
   const ctx=new (window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});
   const tune=[[0,4,7,4,7,9,7],[0,0,5,4,2,0],[7,9,12,9,7,4],[0,3,7,10,7,3]][group];
   tune.forEach((pitch,i)=>{const osc=ctx.createOscillator(),v=ctx.createGain(),when=ctx.currentTime+i*.225;osc.type='triangle';osc.frequency.value=220*2**(pitch/12);v.gain.setValueAtTime(.0001,when);v.gain.exponentialRampToValueAtTime(.09,when+.025);v.gain.exponentialRampToValueAtTime(.0001,when+.195);osc.connect(v);v.connect(ctx.destination);osc.start(when);osc.stop(when+.2)});
   out.textContent=' ♪ '+supporter200[group];let ended=false;
   const epoch=art?.epoch?.(),guard=art&&setInterval(()=>{if(epoch!==art.epoch?.()||held7())stop()},120);
   if(art)document.addEventListener('visibilitychange',stop);
   function stop(){if(ended)return;ended=true;if(guard){clearInterval(guard);document.removeEventListener('visibilitychange',stop)}ctx.close().catch(()=>{});out.textContent=''}
   X.cleanup200(stop);setTimeout(stop,1800)
  }catch(_){out.textContent='이 기기는 음향 재생을 지원하지 않아요.'}
  return false
 }
 if(n==='vote'&&first)set200('vote',season+'/'+group,[season,supporter200[group],first.id,first.name]);
 if(n==='news'&&data200.news)set200('news',...data200.news);
 if(n==='review'&&data200.review){
  if(!field('Try'))return alert100('실험할 내용을 적어 주세요.');
  set200('review',JSON.stringify([date,...JSON.parse(data200.review[0])]),[...data200.review[1],field('Try')])
 }
 if(n==='xi'&&data200.xi?.[1].length)set200('xi',...data200.xi);
 if(n==='read'){sel.zA=sel.zA||data200.focus;sel.arc='memo';delete sel.aiTopic;delete sel.reply}
 if(n==='time'&&field('Time'))set200('time',data200.time,[field('Time'),JSON.parse(data200.time).join(' → ')]);
 if(n==='film'){if(!data200.film?.length)return alert100('상영할 기록이 없어요.');film(data200.film.slice(-60),pages200[mode]+' · '+club)}
 if(n==='del'&&manual[+z]?.k.startsWith('w'))settings100(h=>h.entries=h.entries.filter((x,i)=>i!==+z),'선택한 월드 기록을 지웠어요.');
 if(n==='download'&&data200.download){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\uFEFF',data200.download],{type:'text/plain;charset=utf-8'}));a.href=url;a.download='Yagobi-Memoir.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);return false
 }
 return true
}
function bind200(){
 for(const c of $('.edition200').querySelectorAll('[data-town]'))paint200(c,paintings[+c.dataset.town])
}


function css200(){return '<style>'+ "#y13 .edition200{display:grid;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}#y13 .edition200 .yg{grid-template-columns:repeat(auto-fit,minmax(min(375px,100%),1fr));align-items:start}#y13 .edition200 .ctl20{flex:1 1 150px;display:grid;gap:4px}#y13 .edition200 .yr{display:flex;gap:9px;flex-wrap:wrap;white-space:normal;justify-content:space-between}#y13 .edition200 .yr span{white-space:normal}#y13 .edition200 input{width:100%;padding:10px;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:6px}#y13 .edition200 .n30{font-size:.9em;color:var(--mut);padding:9px 0}#y13 .edition200 .flag30{text-align:center;padding:26px 14px;background:repeating-linear-gradient(115deg,#211a2a 0 30px,#301f31 30px 60px);color:#fee6ba;border-block:4px solid var(--shirt)}#y13 .edition200 .flag30 strong{display:block;font:800 1.7em var(--face);color:white;margin:10px auto}#y13 .edition200 button{max-width:100%;white-space:normal}" + "#y13 .edition200{gap:15px;line-height:1.55;word-break:keep-all;min-width:0}\n#y13 .edition200 .routes200{display:flex;flex-wrap:wrap;gap:6px;padding:0 0 13px;border-bottom:1px solid var(--line)}\n#y13 .edition200 .routes200 button{flex:auto;font-size:.94em;padding:.52em .6em}\n#y13 .edition200 .lead200,#y13 .brief200{position:relative;display:flex;align-items:center;justify-content:space-between;gap:14px;padding:clamp(14px,2vw,30px);overflow:hidden;background:linear-gradient(110deg,#131f30 24%,#233e50 70%,#33485d 70% 73%,#223343 73%);border-left:5px solid #efb965;border-radius:10px;color:#f9f3e2;flex-wrap:wrap}\n#y13 .lead200 h2,#y13 .brief200 h2{margin:4px 0 6px;letter-spacing:-.045em;line-height:1.2;color:#fff;font:800 clamp(22px,2vw,34px)/1.25 var(--face)}\n#y13 .lead200 p,#y13 .brief200 p{color:#d6e2ef;margin:0;line-height:1.5}\n#y13 :is(.lead200,.brief200) small{font:700 .86em monospace;color:#ffcd7f;letter-spacing:.13em}\n#y13 .town200{margin:0;overflow:hidden;border-radius:9px;background:#130f22;border:1px solid #8c6779}\n#y13 .town200 canvas{width:100%;height:auto;display:block;image-rendering:pixelated}\n#y13 .town200 figcaption{font-weight:650;font-size:.91em;padding:10px 14px;color:#ffe7b2;text-align:center}\n#y13 .edition200 .pills200{display:flex;gap:.45em;flex-wrap:wrap;margin-block:.6em}\n#y13 .pills200 span,#y13 .edition200 summary{padding:.45em .72em;background:var(--bg);color:var(--mint);border-radius:6px}\n#y13 .edition200 summary{margin:5px 0;cursor:pointer}\n#y13 .edition200 .shirt200{font:bold 2em var(--face);color:#fff;text-shadow:0 2px 3px #000;background:var(--shirt);width:90px;aspect-ratio:1.2;display:grid;place-items:center;clip-path:polygon(34% 0,41% 9%,59% 9%,66% 0,100% 12%,92% 40%,81% 37%,81% 100%,19% 100%,19% 37%,8% 40%,0 12%)}\n#y13 .edition200 .paper200{padding:clamp(19px,3vw,45px);background:linear-gradient(130deg,#fffaf0,#eee3c8);color:#1e1a24;font-family:Georgia,serif;box-shadow:inset 0 0 0 1px #d3ad74}\n#y13 .paper200 h2{font:900 clamp(28px,4vw,58px)/1.25 serif;text-align:center;color:#1f1b26;border-block:4px double #251922;padding:.32em 0;margin:10px 0 .6em;letter-spacing:-.06em}\n#y13 .paper200 h3{font:800 clamp(20px,2.2vw,34px)/1.5 serif;letter-spacing:-.03em;color:#30263a;display:block;margin:0 0 .5em}\n#y13 .paper200 p{font:500 1.1em/1.9 serif;color:#31232d;margin:.35em 0}\n#y13 .paper200 small{color:#873647;font:bold .91em system-ui}\n#y13 .pitch200{padding:13px 6px;border:1px solid #bfe5ca;border-radius:6px;position:relative;background:radial-gradient(circle at center,transparent 12%,#ffe8bd8c 12.2% 12.5%,transparent 13%),linear-gradient(transparent 49.8%,#ffe8bd88 50% 50.3%,transparent 50.5%),repeating-linear-gradient(#134941 0 35px,#1b5147 35px 70px)}\n#y13 .pitch200 div{display:flex;gap:5px;margin:10px 0;justify-content:space-evenly;text-align:center}\n#y13 .pitch200 span{flex:0 1 24%;font-size:.85em;color:white}\n#y13 .pitch200 span b{display:block;font:bold 1em/2.5 system-ui;background:#17223b;border:1px solid #dcb575;border-radius:50%;width:2.6em;margin:0 auto 4px;color:#ffe8b6}\n#y13 .edition200 .ink200{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;--panel:#18222e;--mut:#b1bdcd;--fg:#f5f3e9;--mint:#8adecf;--acc:#ecbd82;--bg:#101623;--line:#374454;color:var(--fg);font-family:system-ui}\n#y13 .big200{font-size:2.4em;font-variant-numeric:tabular-nums}\n#y13 .big200 small{font-size:.36em}\n#y13 .bars200{display:flex;align-items:flex-end;overflow:hidden;gap:3px;padding:16px 0}\n#y13 .bars200>div{flex:1;text-align:center;font:700 .91em system-ui}\n#y13 .bars200>div>div{display:flex;gap:1px;align-items:flex-end;justify-content:center;height:85px;border-bottom:1px solid #688299;margin-bottom:6px}\n#y13 .bars200 i{width:34%;background:#78cabd}\n#y13 .bars200 i+i{background:repeating-linear-gradient(45deg,#e7ac6e 0 4px,#8c5738 4px 6px)}\n#y13 .bars200 small{display:block;font-size:.81em;color:#bfccdb}\n#y13[data-vision=strong] .ink200{--bg:black;--panel:black;--mut:white;--fg:white;--line:white}\n@media(max-width:700px){#y13 .edition200 .routes200{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}#y13 .routes200 button{min-height:36px}#y13 .edition200 .lead200{padding:16px}#y13 .bars200 small{display:none}#y13 .edition200 .yl{flex-wrap:wrap}}\n\n#y13 .town200 .scene200{display:flex;justify-content:space-between;padding:.42em 1em 0;gap:.25em;background:#130f22}\n#y13 .scene200 button{font-size:.86em;border-color:#63566e;background:#241833;color:#ffda97;min-height:30px;padding:.35em .7em}" +'</style>'}

// v4.0.0-rc.1 / Local functions share the V200 career store, read model and navigation.
const forward7=act;
const v3rooms={council:'감독 회의',metro:'도시 탐방',inside4:'실내 탐방',life4:'선수 인생',boss4:'감독 계보',fans4:'팬 광장',game4:'매치데이',press4:'스포츠지',museum4:'기념관',desk3:'먹빛 홈',bowl:'경기장',promise:'약속',feud:'라이벌',academy3:'동창회',tv3:'방송국',quest:'감독 수첩',design:'스튜디오',tactic4:'전술 분석',finale:'엔딩'};
if(Object.hasOwn(v3rooms,mode))return v3open();
function v3open(){
 const actions={},memo={},yes=(id,title,cls='')=>make('z:j'+id,title,cls);
 const select=(k,a,start,title)=>choose200('J'+k,a,start,title);
 const index=(k,a,start=0)=>val200('J'+k,a,start);
 const action=(key,f)=>actions[key]=f;
 const list=k=>history('w3'+k),item=(k,id)=>saved('w3'+k,id);
 const put=(k,n,v,t)=>record('w3'+k,n,v,t);
 const textField=(label,k,val,n=100)=>f100(label,'J'+k,val||'',n);
 const read=k=>field('J'+k);
 const tab=(k,label)=>make('arc:'+k,label||v3rooms[k]);
 const cards=(list,fn,alt='아직 확인할 기록이 없어요.')=>list.length?list.map(fn).join(''):empty(alt);
 const head=(name,main,sub,b='')=>'<div class="title3"><div><small>'+esc(name)+'</small><h2>'+esc(main)+'</h2><p>'+esc(sub)+'</p></div>'+b+'</div>';
 const frame=(title,a,body,tail='')=>'<div class="frame3"><div><small>'+esc(title)+'</small><strong>'+esc(a)+'</strong></div><p>'+esc(body)+'</p>'+tail+'</div>';
 const dates=h=>[h.s,h.div,h.rank?h.rank+'위':'',h.t.join(' · ')].filter(Boolean).join(' / ');
 const name=t=>t?.name||'명단 대기';
 const jump=(k)=>{$('[data-a="arc:'+k+'"]')?.click();return false};
 const terms=['새벽','아침','낮','노을','심야'],climate=weather5,tiers=['동네 구장','지역 스타디움','도시 아레나','대형 아레나'];
 const schemes=['세로 줄무늬','사선 응원석','다이아몬드'],zones=['홈 구장','유스 훈련장','중앙역','기념 광장','주택가','강변 다리','서포터 펍'];
 const places=[[0,0,56],[-3,0,14],[3,0,49],[0,3,26],[0,-3,45],[2,4,12],[-3,-2.8,50]];
 const districts=['붉은 벽돌','항구의 청록','라즈베리','슬레이트'],cuts=['클래식','세로 줄무늬','대각선','가슴띠'];
 const validHex=x=>/^#[0-9a-f]{6}$/i.test(x);
 const paint=item('look','club'),theme={title:paint[0]||club,kit:validHex(paint[1])?paint[1]:validHex(tint())?tint():'#852541',trim:validHex(paint[2])?paint[2]:'#ffce78',layout:districts[+paint[3]]?+paint[3]:0,pattern:cuts[+paint[4]]?+paint[4]:0,ground:paint[5]||d.crowd?.stadium||'홈 구장',pub:paint[6]||'서포터 펍'};
 const allYears=era200(),latest=allYears.at(-1),yr=index('Year',allYears,allYears.length-1),when=allYears[yr];
 const yearSelect=()=>select('Year',allYears.map(h=>h.s),allYears.length-1,'시즌');
 const level=h=>h.cap>0?h.cap>=45000?3:h.cap>=25000?2:h.cap>=15000?1:0:null;
 const zone=mode==='bowl'?0:index('Area',zones),hour=index('Sun',terms,3),sky=index('Cloud',climate),zoomSteps=['전체','가까이','확대'],scale=index('Zoom',zoomSteps,mode==='bowl'?2:0);
 const mosaic=index('Flag',schemes,schemes[item('stands','current')[0]]?+item('stands','current')[0]:0),sceneLevel=level(when)??when.stage;
 const placesUI=()=>line(yearSelect(),select('Leaf',quarter4,quarterDefault,'계절'),select('Sun',terms,3,'시간대'),select('Cloud',climate,0,'날씨'),select('Zoom',zoomSteps,mode==='bowl'?2:0,'지도 배율'),yes('still',sel.pause3?'다시 재생':'정지'));
 const change=(k,i)=>{const el=$('[data-v="zJ'+k+'"]');if(el){el.value=''+i;el.dispatchEvent(new Event('change',{bubbles:true}))}return false};
 let view;
 function map3(stage,scaffold=false){
  const zoom=mode==='bowl'?[1,1.55,2.32][scale]:[1,1.5,2.15][scale];
  const spots=zones.map((label,i)=>[i===6?theme.pub:i?label:theme.ground,...places[i]]);
  const dayGame=day(m.next[0]?.date)===date||g?.date===date;
  const home=yr===allYears.length-1;
  const visitor=home&&dayGame;
  view={spots,closed:when.labels.includes('강등'),site:zone,focus:scale?places[zone].slice(0,2):[0,0],hour,sky,level:stage,zoom,layout:theme.layout,colors:[theme.kit,theme.trim],monument:when.sculpture||all4('exhibit').some(t=>t.values[2]==='기념 동상'&&t.values[3]<=when.s),festival:when.festival,mosaic,open:!!sel.cutaway,scaffold,quiet:safe200||sel.pause3||art?.model?.(d,m,p)?.move==='off',jump:j=>mode==='bowl'?change('Zoom',(scale+1)%3):change('Area',j)};
  action('still',()=>{sel.ambient7=false;sel.pause3=!sel.pause3;sel.tour5=false});action('roof',()=>{sel.cutaway=!sel.cutaway});
  citySetup4();const label=[when.s,quarter4[leaf],terms[hour],climate[sky],scaffold?'증축 상상도':when.festival?'축제':visitor?'경기일':'평일 풍경'].join(' · ');
  return '<figure class="map3"><canvas id="iso3" width="864" height="422" aria-label="'+esc(label)+'"></canvas><figcaption><b>'+esc(theme.title)+'</b><span>'+esc(label)+'</span></figcaption></figure>'
 }
 function metro(){
  return placesUI()+map3(sceneLevel)+camera7()+walkPanel6()+cityControls4()+'<div id="guide5" aria-live="polite"></div>'+city5()
 }
 function stadium(){
  const sim=['기록 기준',...tiers],plan=index('Capacity',sim),current=level(when);
  const history=allYears.flatMap((h,i)=>{
   const prev=allYears.slice(0,i).reverse().find(t=>t.cap>0&&!!t.stad&&t.stad===h.stad);
   return h.cap>0?[{h,delta:prev?h.cap-prev.cap:null}]:[]
  });
  const stage=plan?plan-1:sceneLevel;
  memo.box={구장기록:history.slice(-5).map(x=>[x.h.s,x.h.stad,x.h.cap,x.h.avg]),실제수용인원:when.cap||null,테마미리보기:!!plan};
  action('stands',()=>put('stands','current',[mosaic],'응원석을 기억했어요.'));
  return line(yearSelect(),select('Capacity',sim,0,'외관 미리보기'),select('Flag',schemes,mosaic,'관중석 무늬'),select('Zoom',zoomSteps,2,'지도 배율'),yes('roof',sel.cutaway?'지붕 덮기':'지붕 열기'),yes('stands','무늬 저장'))+
  map3(stage,!!plan)+line(metric('기록상 수용 인원',when.cap?fmt(when.cap)+'석':'—',when.stad||'구장명 미확인'),metric('평균 관중',when.avg?fmt(when.avg)+'명':'—',when.avg&&when.cap?Math.round(100*when.avg/when.cap)+'%':'점유율 대기'),metric('현재 장면',tiers[stage],plan?'가상 공사 장면':current==null?'도시 단계로 재현':'수용 인원 단계'))+
  block('같은 이름의 구장별 관찰',cards(history.slice(-12).reverse(),({h,delta})=>row(h.s,h.stad||'이름 미상',fmt(h.cap)+'석',delta==null?'첫 관찰':delta===0?'유지':(delta>0?'+':'')+fmt(Math.abs(delta))+(delta<0?'석 감소':'석 증가')))+note('수용 인원 차이를 기록합니다. 다른 구장으로 이사했거나 명칭이 달라지면 별도로 셉니다. 증축 미리보기와 응원석은 테마 안에서만 바뀝니다.'))
 }
 const identity=x=>JSON.stringify([x.season,x.date,x.opp,x.comp]);
 const confirmed=x=>x&&x.members&&x.reason!=='중복 보고서';
 const gameTitle=x=>x.opp+'전 '+x.gf+'–'+x.ga;
 const leagueName=brief(d.division||'',120);
 const unique=(a,id)=>{const f=a?.filter(t=>t.id===id);return f?.length===1&&f[0].min>0?f[0]:null};
 const checks=x=>matches100().filter(g=>g.season===x.values[2]&&g.date>=x.day&&(!x.values[3]||g.comp===x.values[3]));
 function progress(x){
  const [id,n,s,c,metric,target]=x.values,scope=checks(x),hits=scope.filter(t=>unique(t.members,id)),used=hits.reduce((z,t)=>z+(metric==='출전 분'?unique(t.members,id).min:1),0),goal=+target;
  const done=used>=goal;
  const miss=scope.filter(g=>!confirmed(g)||player100(g,id)?.min==null).length;
  const over=s!==season;
  const state=done?'이행 확인':over?'시즌 종료 · 달성 근거 부족':'진행 중';
  return {id,n,s,c,metric,used,goal,done,miss,state,hits,scope}
 }
 function promises(){
  const rows=list('pledge').slice().reverse(),audit=rows.map(progress);
  const comps=['이번 시즌 공식전',...new Set([leagueName,...m.games.map(t=>t.comp)].filter(Boolean))],j=index('Division3',comps,leagueName?1:0),types=['출전 경기','출전 분'],measure=types[index('Unit',types)];
  const contacts=first?audit.filter(t=>t.id===first.id):[];
  memo.actor=first?.id;memo.box={선수:first?.name,선택한약속_감독지정:contacts.slice(0,5).map(t=>[t.s,t.c,t.metric,t.goal,t.used,t.state]),미확인제외:true};
  action('pledge',()=>{
   if(!first||!season)return info('선수 ID와 시즌을 확인하세요.');
   const limit=measure==='출전 분'?20000:150,target=Number(read('Goal'));
   if(!Number.isInteger(target)||target<1||target>limit)return info('1부터 '+limit+' 사이의 정수를 입력하세요.');
   const comp=j?comps[j]:'',id=JSON.stringify([first.id,season,comp,measure]);
   if(item('pledge',id).length)return info('같은 선수와 시즌의 동일 조건 약속은 한 번만 기록합니다.');
   put('pledge',id,[first.id,first.name,season,comp,measure,target],'약속을 남겼어요. 오늘 경기부터 포함해요.')
  });
  const firstWin=contacts.find(t=>t.done);
  const replies=['다음 출전 계획을 함께 정한다','함께 뛰고 싶은 동료를 묻는다','지금까지의 기여를 인정한다'];
  const ask=index('Answer',replies),previous=first?list('talk').filter(t=>t.values[0]===first.id):[];
  const partner=second&&second.id!==first?.id?second:null;
  const mutual=first&&partner?matches100().filter(t=>unique(t.members,first.id)&&unique(t.members,partner.id)):[],lastTalk=previous.at(-1);
  const response=[firstWin?'그때 지킨 약속처럼 이번에도 제 몫을 해 볼게요.':'기회가 언제 올지 미리 들을 수 있으면 좋겠어요.',mutual.length?partner.name+' 선수와 함께 뛴 '+mutual.length+'경기가 떠오르네요. 다음에도 호흡을 맞춰 보고 싶어요.':'같이 뛴 기록을 더 쌓아 가고 싶어요.',lastTalk?'지난번 대화도 기억해요. 오늘도 먼저 불러 주셔서 감사합니다.':'먼저 말씀해 주시니 힘이 나요.'][ask];
  action('talk',()=>{if(first)put('talk',JSON.stringify([first.id,date,ask]),[first.id,first.name,replies[ask],response,partner&&ask===1?partner.id:'',season])});
  const captain=first&&life20(first).find(t=>/주장/.test(t.tag));
  const quote=contacts.length?firstWin?'그때 약속한 기회를 기억해요. 그 경기들을 다시 보고 싶어요.':'남은 기회가 있다면 훈련장에서 먼저 보여 드릴게요.':'이번 시즌엔 저한테 어떤 기회를 주실 건가요?';
  return head('THE PROMISE',first?first.name+' · 출전 약속':'함께할 선수를 기다려요',firstWin&&captain?firstWin.s+'의 약속과 '+captain.date+' 주장 기록을 함께 보관합니다.':'기록한 날부터 시즌 종료까지 공개 출전 자료를 대조합니다.',tab('memo','선수의 편지 ↗'))+
   (first?block('새 약속',line(person('A',first.id,'약속할 선수'),select('Division3',comps,j,'대상 대회'),select('Unit',types,0,'약속 기준'),textField('목표','Goal',measure==='출전 분'?'900':'10',5),yes('pledge','약속 기록','gold'))+note('동일 선수·시즌·대회·기준마다 한 건입니다. 공식전 전체 또는 해당 대회명과 정확히 일치하는 경기만 봅니다.'))+
   frame('창작 인터뷰',first.name,'“'+quote+'”',line(select('Answer',replies,0,'감독의 답변'),ask===1&&partner?person('B',partner.id,'동료',first.id):'',yes('talk','답변 남기기'))+
    cards(previous.slice(-3).reverse(),t=>row(t.day,t.values[2],'“'+t.values[3]+'”'),note('대화는 이 선수의 기억으로 남고, 공식 출전 집계에는 영향을 주지 않습니다.'))):'')+
   block('약속 장부',cards(audit,(v,i)=>'<details '+(i===0?'open':'')+'><summary>'+esc(v.n+'　·　'+v.s+'　'+(v.c||'공식전')+'　'+v.used+' / '+v.goal+' '+v.metric+'　'+v.state)+'</summary><progress max="'+v.goal+'" value="'+Math.min(v.used,v.goal)+'"></progress>'+note(rows[i].day+'부터 최근 900경기 내 '+v.scope.length+'경기 대조 · 출전 여부 미확인 '+v.miss+'건')+v.hits.map(t=>row(t.date,gameTitle(t),t.comp,unique(t.members,v.id).min+'분')).join('')+'</details>')+note('취소는 타임캡슐의 기억 서랍에서 할 수 있어요. 명단에 없는 선수를 결장으로 추정하지 않습니다. 최근 900경기 밖의 과거 약속은 증거가 부족해질 수 있어요.'))
 }
 function feud(){
  const games=matches100(),names=[...new Set([...m.next,...games].map(t=>t.opp).filter(Boolean))],idx=index('Rival',names),r=names[idx];
  if(!r)return empty('대진이 확인되면 지난 만남을 보여 드립니다.');
  const a=games.filter(t=>t.opp===r),next=m.next.find(t=>t.opp===r),prior=a[0],days=prior&&next?Math.round((Date.parse(day(next.date))-Date.parse(prior.date))/864e5):0;
  const losses=a.findIndex(t=>t.res!=='L'),streak=losses<0?a.length:losses;
  const leaders=new Map(),coaches=new Map(),returns=[],ex=new Map([...m.away.filter(t=>X.pid(t)).map(t=>[X.pid(t),[brief(t.player||t.name),day(t.date)]]),...p.cards.filter(t=>t.type==='작별'&&t.id).map(t=>[String(t.id),[t.name,t.date]])]);
  for(const t of a){
   if(t.mgr){const g=coaches.get(t.mgr)||[];g.push(t);coaches.set(t.mgr,g)}
   const visitors=t.visitors||[],total=visitors.reduce((n,x)=>n+(x.g||0),0);
   for(const x of visitors){
    if(!unique(visitors,x.id))continue;
    const player=ex.get(x.id);
    if(player&&player[1]<t.date&&x.min>0&&!(t.members||[]).some(m=>m.id===x.id))returns.push([t.date,player[0],x.min+'분']);
    if(x.g>0&&total<=t.ga){const old=leaders.get(x.id)||[x.n||'선수 #'+x.id,0];old[1]+=x.g;leaders.set(x.id,old)}
   }
  }
  const story=list('derby').filter(t=>t.values[0]===r),isDerby=arr(d.rivals).some(t=>t.name===r)||(Array.isArray(d.rivals)&&d.rivals.includes(r))||story.some(t=>t.values[1]==='지역 더비');
  const marks=['지역 더비','결승','승격 결정전','승격 좌절','복수전'],mi=index('RMatch',a),kind=marks[index('Mark3',marks)];
  const lossCoaches=[...coaches].map(([key,t])=>[key,form(t),t.findIndex(x=>x.res!=='L')<0?t.length:t.findIndex(x=>x.res!=='L')]);
  const revenge=prior?.res==='L'&&next;
  const lead=(isDerby?'지역 더비 · ':'')+(days>0?days.toLocaleString('ko-KR')+'일 만의 재회':next?'다가오는 맞대결':'마지막 대결의 기억');
  memo.actor=r;memo.box={상대:r,대결:form(a),상대감독표기명:lossCoaches.slice(0,4),다음일정:day(next?.date),상대득점:[...leaders.values()].slice(0,3)};
  action('mark',()=>{if(a[mi])put('derby',JSON.stringify([r,a[mi].date,a[mi].comp,kind]),[r,kind,a[mi].date,a[mi].comp,gameTitle(a[mi])])});
  return line(tab('pair','선수 조합 분석'),tab('tour','원정 기록'))+
   head('HEAD TO HEAD',r,lead+'　/　'+(prior?prior.date+'　'+gameTitle(prior):'첫 만남 대기'),metric('최근 전적',form(a),streak?streak+'연패 중':revenge?'설욕의 기회':'같은 구단명 기준'))+
   (revenge?frame('다음 경기',day(next.date)+'　'+(next.comp||''),'지난 맞대결에서 패한 상대입니다. 이번에는 어떤 한 자리를 바꿀까요?'):'')+
   grid(block('상대 감독별 맞대결',cards(lossCoaches,t=>row(t[0],t[1],t[2]?t[2]+'연패 중':''))+note('동일 표기명 기준입니다. 동명이인과 감독 미표기 경기에 주의하세요.')),
    block('다시 만난 선수',cards(returns,t=>row(...t),'작별 이후 상대 팀 출전이 확인된 선수가 없어요.')+cards([...leaders.values()].sort((a,b)=>b[1]-a[1]).slice(0,5),t=>row(t[0],t[1]+'골','상대팀 기록'),'조합이 맞는 상대 득점 자료 대기')))+
   block('대결의 의미',a.length?line(select('RMatch',a.map(x=>x.date+' '+x.comp+' '+x.gf+'–'+x.ga),0,'경기'),select('Mark3',marks,0,'표시'),yes('mark','표시 저장'))+note('결승·승격·더비 등 의미는 감독이 직접 붙입니다.')+cards(story,t=>row(t.values[2],t.values[1],t.values[4],'감독 지정')):empty('완료된 경기가 필요합니다.'))
 }


 function shot(h,i,flag=false){
  return {hour:i,four:leaf,stage:h.stage,seed:clubSeed,sky:0,level:level(h)??h.stage,zoom:1.14,site:0,focus:[0,0],spots:[],monument:h.sculpture||flag,festival:h.festival||flag,layout:theme.layout,mosaic,colors:[theme.kit,theme.trim],quiet:true,closed:h.labels.includes('강등')}
 }
 const scene=(time,tag,title,body,extra={})=>({date:time||date,tag,title,body,...extra});
 const link=(key,label,a,title)=>{action(key,()=>film(a,title));return yes(key,label,'gold')};
 const cohortNames=()=>[...new Set([...m.pupils.values()].map(t=>t.cohort).filter(Boolean))].sort().reverse();
 function academy3(){
  const years=cohortNames(),cohort=years[index('Class',years)];
  if(!cohort)return empty('추정 기수는 제외합니다. 연도가 확인된 유스 기수가 오면 여기에 동창회가 열려요.')+line(tab('family','선수 계보'));
  const pool=[...m.pupils.entries()].filter(([id,t])=>t.cohort===cohort);
  const people=pool.map(([id,t])=>{
   const x=who(id),sources=x?life20(x).filter(t=>t.who==='공개 기록'):[],debut=sources.find(t=>/데뷔|첫 출전/.test(t.tag)&&!/대표/.test(t.tag)),ret=sources.find(t=>/은퇴/.test(t.tag));
   const away=m.away.filter(t=>X.pid(t)===id).sort((a,b)=>day(b.date).localeCompare(day(a.date)))[0];
   const back=sources.find(t=>/복귀/.test(t.tag)),phase=ret?'은퇴 기록':x?.sq?'현재 선수단':away?'이적 기록':'근황 대기';
   const entries=list('alum').filter(t=>t.values[0]===id);
   return {id,n:t.name,x,debut,entries,phase,sources,away,ret,back}
  });
  const i=index('Mate',people),chosen=people[i],events=['첫 프로 계약','국가대표 발탁','친정팀 복귀','이적','은퇴','코치 부임','동창회에 초대'],sign=events[index('Moment',events)];
  const title=cohort+' 기수의 오늘',up=people.filter(a=>a.debut),still=people.filter(a=>a.x?.sq);
  const bio=a=>[a.debut?a.debut.date+' 데뷔':'데뷔일 미확인',a.phase,a.ret?.date||day(a.away?.date)].filter(Boolean).join(' · ');
  const reel=[scene(date,'아카데미',title,club+'　/　'+pool.length+'명의 시작',{visual3:shot(allYears.find(h=>h.s===cohort)||latest,1)}),
    ...[chosen,...people.filter(a=>a!==chosen)].slice(0,10).map(a=>scene(date,'동창회',a.n,bio(a)+(a.entries.length?' · 감독 기록 '+a.entries.at(-1).values[2]:''))),
    scene(date,'EPILOGUE',still.length+'명은 지금도 선수단에',up.length+'명의 데뷔 날짜를 확인했습니다.',{visual3:shot(latest,3)})];
  action('alum',()=>put('alum',JSON.stringify([chosen.id,date,sign]),[chosen.id,chosen.n,sign,read('Letter'),cohort]));
  action('profile',()=>{sel.zA=chosen.id;return jump('memo')});
  memo.actor=chosen.id;memo.box={기수:cohort,인원:pool.length,데뷔일확인:up.length,선수:chosen.n,근황:bio(chosen),기록:chosen.sources.slice(0,6).map(t=>[t.date,t.tag])};
  return line(select('Class',years,0,'기수'),select('Mate',people.map(a=>a.n+' · '+a.id),0,'주인공'),link('reunion','동창회 다큐 재생',reel,title))+
  head('THE CLASS OF　/　'+cohort,chosen.n,bio(chosen),chosen.x?realFace(chosen.x):'')+
  line(metric('확인한 기수',people.length+'명',cohort),metric('데뷔일 확인',up.length+'명','공개 기록'),metric('현재 선수단',still.length+'명','동일 ID 대조'))+
  grid(block('한 사람의 발자취',cards(chosen.sources,t=>row(t.date,t.tag,t.who))+cards(chosen.entries,t=>row(t.day,t.values[2],t.values[3],'감독 기록'),'')+(chosen.x?line(yes('profile','이 선수의 편지 읽기')):'')),
   block('직접 확인한 소식',line(select('Moment',events,0,'소식'),textField('근황','Letter',''),yes('alum','기록'))+note('감독이 남긴 소식은 자동 판정과 구분합니다. 같은 날 같은 소식은 새 기록으로 바뀝니다.')))+
  block(title,cards(people,a=>row(a.n,a.phase,a.debut?.date||'데뷔일 대기',a.entries.at(-1)?.values[2]||''))+note('다큐는 선택한 선수부터 최대 10명입니다. 명단에 없다는 이유만으로 은퇴나 이적을 판단하지 않습니다.'))
 }
 function honours(h){
  const all=h.r.filter(r=>r[3]>0&&h.r.filter(x=>x[0]===r[0]).length===1),rated=all.filter(r=>r[8]>0&&r[8]<=10&&r[3]>=5);
  const top=(a,i)=>{const n=Math.max(0,...a.map(r=>r[i]||0));return n>0?a.filter(r=>r[i]===n).map(r=>r[1]).join(' · ')+'　'+n:'기록 대기'};
  const slots=[1,2,2,2,1,2,1],xi=positions200.map((k,i)=>{
   const a=all.filter(r=>X.role200({pos:r[2]})===k).sort((a,b)=>b[3]-a[3]||(b[4]||0)-(a[4]||0)||String(a[0]).localeCompare(String(b[0]))).slice(0,slots[i]);
   return [k,a.map(r=>r[1]).join(' · ')||'—',a.length,slots[i]]
  });
  return {xi,rows:[['평점상',top(rated,8)],['득점상',top(all,4)],['도움상',top(all,5)],['최다 출전',top(all,3)]]}
 }
 function poster(c,data){
  const ctx=c.getContext('2d');c.width=1080;c.height=1320;
  const art=document.createElement('canvas');art.width=864;art.height=422;district3(art,data.shot);
  const write=(txt,x,y,s,col='#fff9e5',w=916)=>{ctx.fillStyle=col;ctx.font='bold '+s+'px system-ui,sans-serif';ctx.fillText(txt,x,y,w)};
  ctx.fillStyle='#102230';ctx.fillRect(0,0,1080,1320);ctx.drawImage(art,0,0,1080,527);
  ctx.fillStyle=theme.kit;ctx.fillRect(0,520,1080,19);ctx.fillStyle=theme.trim;ctx.fillRect(0,539,1080,5);
  write('YAGOBI     /     CLUB TV                                      '+data.s,72,622,29,'#a0d6cd');
  write(data.title,72,744,90);write(data.sub,72,817,35,'#ffcd87');
  data.lines.slice(0,5).forEach((t,i)=>write(brief(t,54),75,919+68*i,34));
  write('야고비 월드　　/　　'+date+' 기준     ·     개인 편집본',75,1270,25,'#9fbbcd')
 }
 function tv3(){
  const shows=['시즌 개막','이적시장 마감','우승 경쟁','잔류 경쟁','시즌 시상식','베스트 XI','시즌 다큐'],j=index('Show',shows,4),h=when;
  const games=m.all.filter(x=>x.season===h.s),aw=honours(h),a=games.at(-1),active=h.s===season,table=active?arr(d.table).filter(t=>t.team&&t.pos>0).sort((x,y)=>x.pos-y.pos):[];
  const gamesLine=games.slice(0,5).map(t=>t.date+'   '+gameTitle(t)),names=x=>brief(x.player||x.name||'이름 미확인',48);
  const trans=active?[...m.arrive.map(t=>[day(t.date),'합류',names(t)]),...m.away.map(t=>[day(t.date),'작별',names(t)])].filter(t=>t[0]).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,5).map(t=>t.join('　')):[];
  const race=(t)=>t.map(x=>x.pos+'위　'+x.team+(num(x.points)!=null?'　'+x.points+'점':''));
  const sub=dates(h)+'　'+form(games),turn=h.labels.length?h.labels.join(' · '):'기록한 경기들';
  const lines=[[a?a.date+'　'+gameTitle(a):active&&m.next.length?'다음 상대　'+m.next[0].opp:'첫 경기 대기',...games.slice(-4,-1).reverse().map(t=>t.date+'　'+gameTitle(t))],trans,race(table.slice(0,5)),race(table.slice(-5)),aw.rows.map(x=>x.join('　')),aw.xi.map(x=>x[0]+'　'+x[1]),[turn,...gamesLine]][j];
  const infoText=['가장 이른 공식전부터 순서대로 보여 줍니다.','현재 제공된 이적 내역 중 최신 5건입니다. 마감일을 추정하지 않습니다.','제공된 순위표의 상위 다섯 팀입니다.','제공된 표의 하위 다섯 팀입니다. 강등 규정은 별도로 확인해 주세요.','5경기 이상 평점과 각 부문 최댓값 기준의 자체 시상입니다.','4-2-3-1 · 포지션별 출전 수, 득점, ID 순입니다. 빈자리는 남겨 둡니다.','전환점과 최근 공식전으로 만드는 다큐입니다.'][j];
  const title=shows[j],facts=lines.length?lines:['선택한 시즌 자료 대기'],img=shot(h,3);
  const reel=[scene(date,club,title,sub,{visual3:img}),...lines.map(t=>scene(date,title,brief(t,74),h.s+'　/　'+club)),scene(date,'CLUB TV',theme.title,turn,{visual3:shot(h,4)})];
  memo.actor=h.s+'/'+j;memo.poster={shot:img,title,sub:club+'　/　'+sub,s:h.s,lines:j===5?[lines[0],lines.slice(1,3).join('    '),lines.slice(3,5).join('    '),...lines.slice(5)]:facts};
  memo.box={프로그램:title,시즌:h.s,근거:lines.slice(0,8),기준:infoText};
  action('print',()=>{const c=$('#poster3');if(c)c.toBlob(b=>{if(b)download100(b,'ClubTV-'+date+'-'+j+'.png','image/png')});return false});
  return line(yearSelect(),select('Show',shows,4,'기획 방송'),lines.length?link('air','방송 재생',reel,title):'',yes('print','포스터 PNG'))+
   '<div class="broadcast3"><canvas id="poster3" aria-label="방송용 포스터"></canvas><div>'+head('CLUB TV　 /　 0'+(j+1),title,sub)+block(club,cards(lines,t=>desc(t),'해당 시즌 자료를 기다리고 있어요.')+note(infoText))+line(tab('golden','역대 XI'),tab('edit','직접 편집'))+'</div></div>'
 }
 function quest(){
  const games=m.games,won=games.filter(t=>t.res==='W').length,none=games.filter(t=>t.ga===0).length,stars=roster.filter(t=>t.y&&t.sq?.apps>0).length,visits=new Set(list('local').map(t=>t.values[0])).size,met=list('pledge').map(progress).filter(t=>t.done).length;
  const routes=[['승리를 쌓는 감독',won,10,'시즌 10승'],['수비의 달인',none,5,'시즌 무실점 5회'],['기회를 주는 감독',stars,3,'유스 출신 3명 출전'],['약속을 지키는 감독',met,1,'약속 이행 1건'],['우리 동네 단골',visits,locals200.length,'주민별 인사'],['우승 수집가',m.cups.length,3,'우승 3회']];
  const target=index('Badge',routes,routes[item('goal',season)[0]]?+item('goal',season)[0]:0),held=list('pin'),badges=routes.filter(r=>r[1]>=r[2]),shelf=season+'/'+target,cur=routes[target];
  action('challenge',()=>put('goal',season,[target,read('Style')]));
  action('pin',()=>{if(cur[1]>=cur[2]&&!item('pin',shelf).length)put('pin',shelf,[cur[0],cur[3],season,cur[1]])});
  memo.box={시즌:season,도전:cur,달성수:badges.length};
  return head('THE MANAGER　/　'+season,cur[0],cur[3]+'　·　'+cur[1]+' / '+cur[2],metric('획득 가능',badges.length+' / '+routes.length,'저장한 기념 배지 '+held.length+'개'))+
  block('나의 축구',line(select('Badge',routes.map(r=>r[3]),target,'대표 도전'),textField('감독 철학','Style',item('goal',season)[1],140),yes('challenge','대표 도전과 철학 저장'),cur[1]>=cur[2]&&!item('pin',shelf).length?yes('pin','배지 보관','gold'):'')+note('시즌 도전과 누적 도전이 함께 있어요. 기준에 도달한 도전을 선택하면 시즌별 배지를 남길 수 있습니다.'))+
  grid(block('도전 현황',cards(routes,r=>row(r[0],r[1]+' / '+r[2],r[1]>=r[2]?'달성':r[3]))),block('나의 기념품',cards(held,t=>row(t.values[2],t.values[0],t.day))))+
  block('시즌별 철학',cards(list('goal'),t=>row(t.id,t.values[1],routes[+t.values[0]]?.[3])))+line(tab('council','감독 회의'),tab('study','감독실'))
 }


 function kit3(cut,k,t){
  const parts=['','<path d="M35 15v86m14-86v86m14-86v86" stroke="'+t+'" stroke-width="6"/>','<path d="M7 88L94 7" stroke="'+t+'" stroke-width="15"/>','<path d="M18 48h62" stroke="'+t+'" stroke-width="13"/>'];
  return '<svg width="115" height="122" viewBox="0 0 100 105" role="img" aria-label="유니폼"><defs><clipPath id="jersey3"><path d="M8 19L34 7Q50 24 66 7L92 19L99 42L78 50L75 39L75 96H25V39L22 50L1 42Z"/></clipPath></defs><g clip-path="url(#jersey3)"><rect width="100" height="105" fill="'+k+'"/>'+parts[cut]+'<circle cx="64" cy="32" r="5" fill="'+t+'"/><path d="M32 7Q50 27 68 7M0 39L25 49M75 49L100 39" stroke="'+t+'" fill="none" stroke-width="5"/></g></svg>'
 }
 function design(){
  const style=index('Facade',districts,theme.layout),shirt=index('Cut',cuts,theme.pattern);
  const formState=sel.look3||{},color=(t,k,v)=>f100(t,'J'+k,formState[k]||v,7,'color');
  action('apply',()=>{
   const kit=read('Kit'),trim=read('Trim');
   if(!validHex(kit)||!validHex(trim)||kit===trim)return info('서로 다른 두 색을 골라 주세요.');
   delete sel.look3;put('look','club',[read('Town')||club,kit,trim,style,shirt,read('Ground')||'홈 구장',read('Pub')||'서포터 펍'],'테마에 적용했어요.')
  });
  memo.box={외관:districts[theme.layout],유니폼:cuts[theme.pattern],색상:[theme.kit,theme.trim]};
  return head('THE STUDIO　/　'+districts[theme.layout],theme.title,theme.ground+'　·　'+theme.pub,kit3(theme.pattern,theme.kit,theme.trim))+
  block('도시와 응원복',line(select('Facade',districts,theme.layout,'거리 색감'),select('Cut',cuts,theme.pattern,'유니폼 무늬'))+
    line(textField('도시 이름','Town',formState.Town??theme.title,24),textField('경기장 이름','Ground',formState.Ground??theme.ground,24),textField('펍 이름','Pub',formState.Pub??theme.pub,24))+
    line(color('유니폼','Kit',theme.kit),color('보조색','Trim',theme.trim),yes('apply','테마 적용','gold'),tab('bowl','응원석 편집'))+
   note('이름과 색을 고른 뒤 테마 적용을 눌러 주세요. 위 유니폼과 아래 도시는 적용한 상태입니다. 도시·방송·엔딩에서 사용하며 게임 데이터와 유니폼 파일은 바뀌지 않습니다.'))+map3(sceneLevel)
 }
 function desk3(){
  const panels=panelNames4,prefs=item('widgets','home'),savedSlots=[0,1,3].map((v,i)=>panels[prefs[i]]?+prefs[i]:v);
  const slots=savedSlots.map((k,i)=>index('Widget'+i,panels,k)),t=m.next[0],record=first?.sq||{},last5=m.games.slice(0,5),a=summary(last5);
  const hero=first?'<div class="hero3">'+(realFace(first)||'<b class="no3">'+esc(record.number||'✦')+'</b>')+'<div><strong>'+esc(first.name)+'</strong><p>'+esc([record.pos,record.apps!=null?record.apps+'경기':'',record.goals!=null?record.goals+'골':'',record.assists!=null?record.assists+'도움':''].filter(Boolean).join(' · ')||'시즌 기록 대기')+'</p></div></div>':'';
  const board=[()=>t?desc(day(t.date)+'　'+t.opp)+note(t.comp)+tab('feud','맞대결 보기'):empty('다음 대진 대기'),
  ()=>first?hero+line(person('A',first.id,'주목할 선수'),tab('memo','편지')):empty('선수단 대기'),
  ()=>row('180일 내 만료',m.exp.length+'명')+row('부상 표시',m.health.length+'명')+cards([...m.exp,...m.health].slice(0,4),t=>row(t.name,t.pos||''),'')+tab('editor','브리핑 열기'),
  ()=>cards(last5,t=>row(t.date.slice(5),t.opp,t.gf+' – '+t.ga,t.res)),
  ()=>cards(list('pledge').slice(-4).map(progress),v=>row(v.n,v.used+'/'+v.goal,v.metric,v.state))+tab('promise','약속 장부')];
  board.push(...widget4(slots),...boards5());
  action('widgets',()=>{if(new Set(slots).size===3)put('widgets','home',slots);else info('서로 다른 위젯 세 개를 선택하세요.')});
  action('display',()=>{X.monitor([first,second].filter(Boolean).map(x=>[x.name,x.sq?.apps??'—',x.sq?.goals??'—',x.sq?.assists??'—']));return true});
  memo.actor=first?.id;memo.box={주목선수:first?.name,다음상대:t?.opp,최근성적:a,시즌:season,계약만료임박:m.exp.length,부상표시:m.health.length};
  return '<section class="desk3 skin5 mode5-'+layout5()+'" style="--club4:'+theme.kit+';--year5:'+['#294560','#274747','#53394a','#332e59'][hash200(season)%4]+'">'+head('먹빛　·　'+date,club,t?'다음 상대　'+t.opp+'　·　'+day(t.date):season+'　/　'+form(m.games),yes('display','보조 창에 고정'))+
   ink5()+(layout5()===3?'':brief4())+'<div class="fives3">'+last5.map(x=>'<div class="r'+x.res+'"><small>'+esc(x.opp)+'</small><b>'+x.gf+' – '+x.ga+'</b></div>').join('')+'</div>'+
   '<div class="columns3">'+slots.map(i=>'<section class="widget4" draggable="true"><button type="button" class="handle4" aria-label="'+esc(panels[i]+' 위치 바꾸기')+'">⠿　끌기 · 다음 칸과 교환</button>'+block(panels[i],board[i]())+'</section>').join('')+'</div><div hidden>'+yes('swap4','교환')+'</div>'+line(yes('light4',sel.light4?'사진과 움직임 복귀':'이번 창 경량 모드'),tab('tactic4'),tab('life4'),tab('game4'))+
   '<details><summary>위젯 구성 편집</summary>'+line(...slots.map((x,i)=>select('Widget'+i,panels,savedSlots[i],(i+1)+'번')),yes('widgets','구성 저장','gold'))+note('보조 창에는 현재 시점의 구단 요약을 고정합니다. 경기 중에는 본부가 닫힙니다.')+'</details>'+
   (sel.show100?desc(form(last5)+' · 계약 '+m.exp.length+' · 부상 '+m.health.length):'')+line(tab('editor','상세 브리핑'),tab('access','화면·경량 설정'),tab('tv3','방송국'))+'</section>'
 }
 function finale(){
  const a=m.all,old=a.at(-1),home=a.find(t=>t.home===true),win=[...a].reverse().find(t=>t.res==='W'),loss=[...a].reverse().find(t=>t.res==='L');
  const byMargin=(k)=>a.filter(x=>x.res===k).sort((a,b)=>Math.abs(b.gf-b.ga)-Math.abs(a.gf-a.ga))[0];
  const rise=allYears.find(t=>t.labels.includes('승격')),start=allYears[0],manual=item('turn',season);
  const legend=first,cap=legend&&life20(legend).find(t=>t.who==='공개 기록'&&/주장/.test(t.tag)),path=legend&&life20(legend).filter(t=>t.who==='공개 기록');
  const candidates=a.filter(x=>x.res==='W'&&x.ga>0).slice(0,100),chosen=candidates[index('Return',candidates)];
  const marked=manual.length&&a.find(t=>identity(t)===manual[0]&&t.res==='W'&&t.ga>0);
  const arrival=m.past(d.clubJoined)?day(d.clubJoined):null,retire=item('ending','career');
  const scenes=[],push=(...args)=>scenes.push(scene(...args)),game=(x,k)=>{if(x)push(x.date,k,gameTitle(x),x.season+'　/　'+x.comp,{kind:'match'})};
  push(arrival||old?.date||date,arrival?'부임일':'기록 속 첫 풍경',club,start.s+'　/　'+start.shops,{visual3:shot(start,0)});
  game(old,'보관된 첫 경기');game(win,'가장 이른 승리');game(loss,'가장 이른 패배');
  if(rise)push(rise.s,'승격 첫 기록',rise.s,rise.div||club,{visual3:shot(rise,1)});
  game(byMargin('W'),'최대 점수 차 승리');game(byMargin('L'),'최대 점수 차 패배');
  game(marked,'직접 확인한 역전승 · 감독 지정');
  if(legend){
   const events=[path.find(t=>/첫 출전|데뷔/.test(t.tag)),cap,path.find(t=>/은퇴/.test(t.tag))].filter(Boolean);
   push(date,'감독이 고른 주인공',legend.name,events.length?events.map(t=>t.date+' '+t.tag).join(' / '):'이 시절을 함께한 이름');
   if(cap)push(cap.date,'완장을 차던 날',legend.name,cap.tag+'　/　공개 기록');
  }
  game(home,'기록상 마지막 홈경기');
  push(date,'오늘의 광장',theme.title,allYears.length+'개 시즌　·　'+m.cups.length+'회 우승 기록',{visual3:shot(latest,3)});
  if(retire.length)push(retire[0],'가상 은퇴식　/　감독의 선택',retire[1]||'경기장을 떠나며',theme.ground+' 앞에 세운 기념 동상',{visual3:shot(latest,4,true)});
  const memory=list('talk').filter(t=>t.values[0]===legend?.id).at(-1);
  if(memory)push(memory.day,'창작 대화의 기억',legend.name,memory.values[3],{visual3:shot(latest,3)});
  const cast=[...new Set([legend?.name,...hall.map(t=>who(t.r)?.name),...m.leg.map(t=>t.name),...roster.map(t=>t.name)].filter(Boolean))].slice(0,24);
  for(let i=0;i<Math.max(cast.length,1);i+=6)push(date,'CREDITS　 /　'+(1+i/6),club,cast.slice(i,i+6).join('　·　')||'함께한 모든 분께',{visual3:shot(latest,4),credits:true});
  memo.actor=legend?.id;memo.box={구단:club,기록시즌:allYears.length,공개장면:scenes.filter(t=>!t.tag.startsWith('가상')&&!t.tag.startsWith('감독')&&!t.tag.startsWith('직접')&&!t.visual3).map(t=>[t.date,t.tag,t.title])};
  action('turn',()=>{if(chosen)put('turn',season,[identity(chosen),gameTitle(chosen)])});
  action('retire',()=>{sel.farewell3=true});action('cancel',()=>{delete sel.farewell3});
  action('confirm',()=>{if(sel.farewell3){delete sel.farewell3;put('ending','career',[date,read('Farewell')||'마지막 인사',legend?.id||''],'가상 은퇴식을 추가했어요. 커리어는 계속됩니다.')}});
  const extra4=extension4(scenes,legend);
  return head('THE FINAL REEL　/　'+scenes.length+' SCENES',retire.length?retire[1]:'우리가 함께한 도시',start.s+'　—　'+latest.s+'　/　보관 자료 기준',link('ending','엔딩 재생',scenes,'우리가 함께한 도시'))+
  line(first?person('A',first.id,'주인공'):'',retire.length?note('가상 은퇴식 포함 · 기억 서랍에서 취소 가능'):sel.farewell3?line(textField('마지막 한마디','Farewell','',60),yes('confirm','가상 은퇴식 추가','gold'),yes('cancel','돌아가기')):yes('retire','은퇴식 연출하기'))+
  (candidates.length?'<details><summary>직접 확인한 역전승 선택</summary>'+line(select('Return',candidates.map(t=>t.date+'　'+gameTitle(t)),0,'실점한 승리'),yes('turn','역전승으로 표시'))+note('득점 순서를 직접 확인한 경기만 선택하세요. 실점한 승리 중 최근 100경기를 표시하고 이번 시즌에 한 장면을 저장합니다.')+'</details>':'')+
  legacy5()+extra4+block('상영 순서',cards(scenes,(t,i)=>row(String(i+1).padStart(2,'0'),t.tag,t.title,t.body))+note('자료가 있는 장면만 엮습니다. 초반 도시는 당시 자료를 현재 테마로 재해석합니다. 은퇴식과 동상은 창작 연출이며 FM과 저장 파일에 영향이 없습니다. 크레딧은 최대 120명이며 감독 자서전 TXT에는 전체 이름이 실립니다.'))
 }
 
 // v4 · No background fetches. All data is from the open club snapshot.
 const all4=k=>history('w4'+k),one4=(k,i)=>saved('w4'+k,i);
 const store4=(k,i,a,msg)=>record('w4'+k,i,a,msg);
 const quarterDefault=(()=>{const n=Number(date.slice(5,7));return n<3||n>11?3:n<6?0:n<9?1:2})();
 const leaf=index('Leaf',quarter4,quarterDefault),clubSeed=hash200(club)||13;
 const mini4=p.quality==='lite'||p.world.safe||sel.light4;
 const color4=()=>'<i class="strip4" style="--k4:'+theme.kit+';--t4:'+theme.trim+'"></i>';
 const band4=(tag,title,detail,tail='')=>'<div class="band4">'+color4()+'<div><small>'+esc(tag)+'</small><h2>'+esc(title)+'</h2><p>'+esc(detail)+'</p></div>'+tail+'</div>';
 const title4=t=>t.i===35?theme.pub:(walk6.find(v=>v[0]===t.i)?.[1]||t.name);
 const stats4=(a)=>{const r=summary(a);return [form(a),r.gf+'득점',r.ga+'실점'].join('　')};
 const selectRoom4=(k)=>{const b=$('[data-a="arc:'+k+'"]');if(b)b.click();return false};
 const frames4=(a,emptyText)=>cards(a,t=>'<article><small>'+esc(t[0])+'</small><div><strong>'+esc(t[1])+'</strong><small>'+esc(t[2]||'')+'</small></div></article>',emptyText);
 const log4=(h,a)=>block(h,'<div class="log4">'+frames4(a)+'</div>');
 const festival4=t=>t?.res==='W';
 const trips=all4('visit'),stamps=new Set(trips.map(t=>t.id));
 const focused=index('Venue',sites4),spot4=sites4[focused],currentYear4=when.s===season;
 const under4=when.labels.includes('강등'),banner4=one4('banner','town')[1]||'';
 function citySetup4(){
  if(mode==='metro'&&zone===6&&scale)view.focus=[-3,-3];
  const q=sel.focus4&&mode==='metro'?sel.focus4:null;
  Object.assign(view,{stage:when.stage,four:leaf,seed:clubSeed,interactive:mode==='metro'||mode==='bowl',selected:q?focused:-1,quiet:mini4||view.quiet,closed:under4,banner:currentYear4?banner4:'',festival:view.festival||currentYear4&&festival4(g)&&g.date===date});
  Object.assign(view,{exterior:styleIndex5(),kid:year5(when)-year5(allYears[0])<8,localId:index('Citizen',citizens5),parade:when.t.length>0});
  if(mode==='metro'){
   const month=date.slice(5),active=currentYear4,opening=active&&m.games.length<=1&&m.next.length>0;
   const holiday=active?(month>='12-20'&&month<='12-26'?'크리스마스':month>='12-31'||month<='01-03'?'새해':opening?'시즌 개막':''):'';
   Object.assign(view,{life6:true,holiday6:holiday,pre6:active&&day(m.next[0]?.date)===date&&g?.date!==date,post6:active&&g?.date===date?g.res:'',legend6:!!legends5().length,parade:!under4&&when.t.length>0&&(!active||g?.date!==date||g.res==='W')});
   if(holiday==='새해')view.festival=true;
   const hon=legends5();if(hon.length)view.spots[3][0]='레전드 거리 · '+cap5(hon.at(-1)[1],10)}
  if(view.interactive){
   if(q)view.focus=q;
   if(sel.pan4)view.focus=sel.pan4;
   view.pan=(pair,moving)=>{sel.pan4=pair;district3($('#iso3'),{...view,focus:pair,quiet:moving||view.quiet,interactive:!moving})};
   view.visit=j=>{sel.zJVenue=''+j;return selectRoom4('inside4')};
   view.zoomBy=n=>{const ix=Math.min(2,Math.max(0,scale+n));if(ix!==scale)change('Zoom',ix)}
  }
 }
 function cityControls4(){
  action('center4',()=>{delete sel.pan4;delete sel.focus4;sel.zJZoom='0';sel.zJArea='0'});
  action('locate4',()=>{delete sel.pan4;sel.focus4=[spot4.x,spot4.y];sel.zJZoom='2'});
  return line(select('Venue',sites4.map(t=>title4(t)+(stamps.has(''+t.i)?' ✓':'')),0,'건물 100곳'),yes('locate4','위치 보기'),tab('inside4','건물 안으로'),yes('center4','지도 초기화'),'<span class="hint4">드래그로 이동 · 휠로 확대 · 건물을 눌러 입장</span>')
 }
 const quote4=[
 ['태어나 처음 산 유니폼엔 누구의 이름을 새겼나요?','전시대 맨 위에 오래된 원정 셔츠가 걸려 있다.'],
 ['이곳에서는 경기 시작 두 시간 전부터 빵을 굽는다.','팬들이 종이컵을 들고 구장 쪽으로 걷는다.'],
 ['기자는 마지막 문장에 어떤 이름을 남길지 고민 중이다.','편집실 벽엔 지난 호의 지면이 빼곡하다.'],
 ['안내판에 원정 팬들이 모일 곳이 적혀 있다.','탑승을 기다리는 사람들이 목도리를 고쳐 맨다.'],
 ['프런트 뒤로 여러 구단의 머플러가 나란히 걸려 있다.','이곳에서의 첫날밤은 어떤 기분이었을까.'],
 ['기록 담당자는 빛바랜 입장권을 유리판 아래에 넣었다.','오래된 사진 뒤에 작은 글씨로 날짜가 남아 있다.'],
 ['훈련을 마친 아이들이 유니폼 등번호를 서로 읽어 준다.','노트 한가운데 다음 경기의 목표가 적혀 있다.'],
 ['응원단이 첫 소절을 맞춰 보더니 다시 웃는다.','새로 만든 깃발을 어디에 걸지 의견이 분분하다.'],
 ['작전판 한가운데 자석이 열한 개 놓여 있다.','코치들이 다음 경기의 첫 장면부터 다시 그려 본다.'],
 ['불이 꺼지고 오늘의 상영작이 시작된다.','객석 맨 뒤에 감독의 자리가 비어 있다.']
 ];
 function inside4(){
  const t=spot4,shut=closed4(t,{stage:when.stage,closed:under4}),title=title4(t);
  const gs=m.all.filter(x=>x.season===when.s),rec=gs[0],due=m.next[0],lastVisit=trips.find(x=>x.id===''+t.i),stamped=lastVisit?.values[1]===season;
  const detail=[cuts[theme.pattern]+' · '+theme.ground,rec?gameTitle(rec):'경기 대기',form(gs),currentYear4&&due?day(due.date)+' '+due.opp:'해당 시즌 일정 대기',currentYear4?m.sq.length+'명 · 현 선수단':'이전 시즌 앨범',when.t.join(' · ')||'시즌 기념관',currentYear4?m.pupils.size+'명의 유스 기록':'유스 앨범',when.shops,stats4(gs),when.s+' 상영작'][t.kind];
  if(!shut)memo.indoor={t:{...t,name:title},colors:[theme.kit,theme.trim],hour,club,s:when.s};
  action('stamp4',()=>{if(!shut&&currentYear4&&!stamped)store4('visit',t.i,[title,season,quarter4[leaf]],'방문 수첩에 기록했어요.')});
  action('locateBack4',()=>{sel.focus4=[t.x,t.y];sel.zJZoom='2';return selectRoom4('metro')});
  memo.actor='shop/'+t.i;memo.box={시설:t.name,시즌:when.s,영업:!shut,기록:form(gs),테마장소:true};
  return line(yearSelect(),select('Venue',sites4.map(t=>title4(t)),0,'실내 선택'),yes('locateBack4','지도에서 보기'),tab('metro','광장으로'))+
    band4('TOWN GUIDE　/　'+String(t.i+1).padStart(3,'0'),title,shut?'이번 풍경에서 영업을 쉬고 있어요.':detail,metric('방문 수첩',stamps.size+' / 100',lastVisit?lastVisit.day:'첫 방문 대기'))+
    (shut?empty(under4?'강등 시즌의 가상 휴업입니다. 다른 해 또는 다른 장소를 골라 보세요.':'도시가 한 단계 더 성장하면 문을 열어요.'):
    '<canvas class="interior4" width="864" height="350" aria-label="'+esc(title+' 실내')+'"></canvas>'+frame('동네 풍경 · 창작',title,quote4[t.kind][(leaf+t.q+hour)%2],line(currentYear4&&!stamped?yes('stamp4','방문 도장 찍기','gold'):'',tab(t.route,v3rooms[t.route]+' 열기'),t.kind===8?tab('tactic4','전술판'):'')))+
    note('명칭과 영업 상태는 가상 설정입니다. 도장은 시즌마다 한 번씩 갱신할 수 있어요. 장소마다 최근 방문만 남아요.')+
    '<details><summary>방문한 곳　'+stamps.size+'</summary>'+cards(trips,t=>row(t.day,t.values[0],t.values[2]))+'</details>'
 }
 // Database rows, theme decisions and reconstructed scenes stay separate.
 function past4(x){
  const lines=life20(x).map(t=>[t.date,t.tag,t.who]);
  const add=(d,k,w)=>{if(m.past(d)&&!lines.some(t=>t[0]===d&&t[1]===k))lines.push([d,k,w])};
  for(const [a,k] of [[m.arrive,'구단 합류'],[m.away,'구단과 작별']])for(const t of a)if(X.pid(t)===x.id)add(day(t.date),k,'이적 자료');
  const exits=lines.filter(t=>/작별|이적|방출/.test(t[1])&&t[2]!=='감독 입력').map(t=>t[0]);
  for(const t of p.cards)if(t.type==='작별'&&String(t.id)===x.id&&m.past(t.date))exits.push(t.date);
  const against=matches100().filter(t=>exits.some(dt=>dt<t.date)&&unique(t.visitors,x.id));
  for(const t of against.slice(0,5))add(t.date,t.opp+' 소속으로 재회',unique(t.visitors,x.id).min+'분 · 경기 보고서');
  for(const t of history('path'))if(t.values[0]===x.id)add(t.values[1],t.values[2],'감독 입력');
  for(const t of all4('chapter'))if(t.values[0]===x.id)add(t.day,t.values[1],'감독의 선택');
  const st=allYears.flatMap(h=>{const r=h.r.filter(r=>r[0]===x.id);return r.length===1?[{s:h.s,a:r[0][3],g:r[0][4],r:r[0][8]}]:[]});
  const games=matches100().filter(t=>unique(t.members,x.id)).map(t=>({dt:t.date,n:unique(t.members,x.id).rating,o:t.opp,min:unique(t.members,x.id).min}));
  const rated=games.filter(t=>t.n>0&&t.n<=10).reverse();
  let revival=null;
  for(let i=2;i<rated.length;i++)if(rated[i-2].n<6.5&&rated[i-1].n<6.5&&rated[i].n>=7.4)revival=rated[i];
  if(revival)add(revival.dt,'평점 반등 · '+revival.n,'앞선 두 평점 6.5 미만 · 기록 해석');
  const parts=st.slice(-2),inc=parts.length===2&&parts.every(t=>num(t.a)!=null)?parts[1].a-parts[0].a:null;
  const growth=inc==null?'시즌별 기록 대기':parts[0].s+' → '+parts[1].s+'　출전 '+(inc>0?'+':'')+inc+'경기';
  const help=first&&second?matches100().filter(t=>unique(t.members,x.id)&&unique(t.members,second.id)):[];
  return {lines:lines.sort((a,b)=>a[0].localeCompare(b[0])),st,games,revival,growth,help}
 }
 const choices4=['다음 경기를 함께 준비한다','교체로 뛴 시간도 함께 돌아본다','후배의 멘토를 맡긴다','힘들었던 경기를 다시 본다','이별 인사를 건넨다'];
 function life4(){
  if(!first)return empty('ID가 확인되는 선수가 등록되면 연표와 면담을 엽니다.');
  const x=first,book=past4(x),profile=get200('mind',x.id),tone=profile.length?Math.max(0,minds200.indexOf(profile[0])):hash200(x.id)%4;
  const cm=index('Choice4',choices4),past=all4('chapter').filter(t=>t.values[0]===x.id),latestTalk=past.at(-1),partner=second?.name;
  const quote=['날짜까지 적어 뒀어요.','동료들이랑 그날 얘기를 했어요.','다음 훈련 때 보여 드리겠습니다.','후배들도 언젠가 이 얘기를 하겠죠.'][tone];
  const line4=[book.games.length?book.games[0].o+'전에서 뛰었던 '+book.games[0].min+'분을 다시 보고 싶어요.':'첫 기회를 기다리고 있어요.','짧게 뛰어도 마지막까지 할 일이 있어요.',partner?partner+' 선수와 먼저 얘기해 볼게요.':'먼저 제 얘기를 들려주고 싶어요.',book.revival?'흔들렸던 날도 있어야 그날을 기억할 수 있겠죠.':'아쉬운 장면부터 차근차근 다시 볼게요.','그동안 불러 주신 제 이름을 잊지 않을게요.'][cm];
  const answer=(latestTalk?'지난번엔 “'+latestTalk.values[1]+'”라고 적으셨죠. ':'')+line4+' '+quote;
  action('chapter4',()=>{const id=x.id+'/'+date;if(!one4('chapter',id).length)store4('chapter',id,[x.id,choices4[cm],answer,cm===2?second?.id||'':'',season,x.name])});
  const confirmed=book.lines.filter(t=>!['감독의 선택','감독 입력','테마 기념'].includes(t[2]));
  memo.actor=x.id;memo.box={선수:x.name,말투_창작:minds200[tone],이력:confirmed.slice(-10),시즌:book.st.slice(-5),면담선택:choices4[cm],동료:partner,함께뛴경기:book.help.length};
  const reel=confirmed.slice(-12).map(t=>scene(t[0],t[2],x.name,t[1]));
  return line(second?person('B',second.id,'비교 동료',x.id):'',tab('promise'),tab('memo','편지와 말투'))+
   band4('THE PLAYER　/　'+minds200[tone],x.name,book.growth,realFace(x)||kit3(theme.pattern,theme.kit,theme.trim))+
   line(metric('출전 확인',book.games.length+'경기','최근 900경기 범위'),metric('동반 출전',book.help.length+'경기',partner||'동료 대기'),metric('면담',past.length+'건','창작 기록'))+
   story5(x,book)+grid(log4('한 사람의 발자취',book.lines),block('시즌별 기록',cards(book.st,t=>row(t.s,t.a==null?'—':t.a+'경기',t.g==null?'—':t.g+'골',t.r||'—'))+note('최근 두 시즌 앨범에서 출전 수를 비교합니다. 부상이나 이적 사유를 추정하지 않습니다.')+line(reel.length?link('biopic4','기록 다큐',reel,x.name+'의 여정'):'',tab('family','인생 사건 기록'))))+
   block('오늘의 면담 · 가상 대화',line(select('Choice4',choices4,0,'면담 주제'),one4('chapter',x.id+'/'+date).length?note('오늘의 선택을 남겼어요.'):yes('chapter4','대화 남기기','gold'))+
    note('선수별 하루 한 번입니다. 아래 대화는 공식 기록과 구별하여 보관합니다.')+cards(past.slice(-5).reverse(),t=>frame(t.day,t.values[1],t.values[2]),desc('“'+answer+'”')))+line(tab('museum4'),tab('finale'))
 }
 function rivalRows4(){
  const managers=new Map();
  for(const t of matches100()){
   if(!t.mgr)continue;
   const a=managers.get(t.mgr)||[];a.push(t);managers.set(t.mgr,a)
  }
  return [...managers].sort((a,b)=>b[1].length-a[1].length)
 }
 function rep4(){
  const last=m.all.slice(0,10),x=summary(last),aw=allYears.filter(t=>t.labels.includes('승격')).length;
  const series=allYears.filter(t=>t.t.length).length;
  const points=(last.length?Math.round((3*x.W+x.D)/(3*last.length)*60):0)+Math.min(20,aw*10)+Math.min(20,series*5);
  return {points,s:series,rise:aw,label:!last.length&&!aw&&!series?'첫 페이지':points>=75?'왕조를 이끄는 감독':points>=52?'승부처의 감독':points>=30?'도약하는 감독':'도전을 이어가는 감독'}
 }
 function boss4(){
  const coaches=rivalRows4(),[coach,a]=coaches[index('Boss',coaches)]||['기록 대기',[]],rep=rep4();
  const rel=['나의 스승','함께한 코치','내 뒤를 이은 감독','독립한 제자','평생의 라이벌'],k=index('Lineage',rel);
  const track=all4('boss'),future=m.next.find(v=>a.some(t=>t.opp===v.opp)),succ=history('wafter');
  action('boss4',()=>{
   const person=read('BossName')||(a.length?coach:'');
   if(!person||person===d.manager)return info('다른 감독의 이름을 적어 주세요.');
   store4('boss',JSON.stringify([person,k,season]),[person,rel[k],season,club])
  });
  const outcomes=a.map(t=>[t.date,t.opp+'　'+t.gf+' – '+t.ga,t.comp+'　'+t.res]);
  memo.actor=coach;memo.box={상대감독표기명:a.length?coach:null,최근대결:outcomes.slice(0,8),대결전적:form(a),창작평판:rep.label};
  return band4('MANAGER PROFILE　/　'+season,rep.label,'가상 평판 · 최근 공식전 승점 60점, 승격 20점, 우승 시즌 20점 한도',metric('구단 내 기록',rep.points+' / 100','FM 평판과 별도'))+
   line(metric('최근 10경기 이내',form(m.all.slice(0,10)),'한 경기당 승점 비율'),metric('승격',rep.rise+'시즌','한 시즌에 10점'),metric('트로피',rep.s+'시즌','한 시즌에 5점'))+
   grid(block('라이벌 감독',coaches.length?line(select('Boss',coaches.map(([n,v])=>n+'　'+v.length+'경기'),0,'상대 감독'),tab('feud'))+desc(coach+'　'+form(a))+note('동일 표기명 기준입니다. 다음 상대의 감독이 바뀌었을 수 있어요.')+(future?row('다시 만날 팀',future.opp,day(future.date)):'')+'<div class="log4">'+frames4(outcomes.slice(0,12))+'</div>':empty('감독명이 확인된 보고서를 기다려요.')),
   block('나의 감독 계보',line(select('Lineage',rel,0,'관계'),textField('감독 이름','BossName',a.length?coach:'',55),yes('boss4','관계 기록'))+note('직접 지정한 관계입니다. 자동으로 실제 사제 관계를 추정하지 않습니다.')+cards(track,t=>row(t.values[2],t.values[1],t.values[0]))+line(tab('homecoming','친정팀과 후임'),tab('quest'))))
 }


 const groups4=['올드팬','유스파','공격 축구파','성적 우선파','지역 팬','해외 팬','열성 응원단'];
 function debate4(match=g){
  const last=m.games.slice(0,5),a=summary(last),firstSeason=allYears[0],nxt=m.next[0],young=roster.filter(t=>t.y&&t.sq?.apps>0);
  const story=[...allYears].reverse().find(t=>t.labels.includes('승격')),oldest=allYears.length>1?firstSeason.s+'부터 기록이 남았네요.':'이제 첫 페이지인가요?';
  const saved=all4('answer').at(-1),id=match&&signature(match),run=match?m.all.filter(t=>t.date<=match.date&&t.season===match.season).slice(0,5):[];
  const recent=summary(run),result=match?.res,needs=result==='L',shots=last.length?(a.gf/last.length).toFixed(1):null;
  const mark=match?gameTitle(match):'개막을 기다리며',against=nxt?.opp,rank=latest.rank;
  const quotes=[
    (story?story.s+' 승격을 기억해요. ':oldest+' ')+(needs?'이런 날일수록 자리를 지켜야죠.':'새 기록도 오래 기억합시다.'),
    young.length?young[0].name+' 선수처럼 유스에서 올라온 '+young.length+'명이 이번 시즌에 뛰었어요. 다음 기회도 기대할게요.':'우리 유스의 이름을 응원가에 넣을 날이 기다려져요.',
    !match?'첫 골은 누가 넣을까요?':(match.gf>=3?'이 맛에 직관하죠! ':match.gf?'골은 반가웠지만 더 몰아붙였으면 해요. ':'한 골이 그렇게 어려웠나요? ')+(shots?'최근 경기당 '+shots+'골이네요.':''),
    (last.length?form(last)+'예요. ':'')+(rank?rank+'위에서 어디까지 갈 수 있을까요?':needs?'다음 결과를 보고 싶어요.':'끝까지 승점을 챙겨야 해요.'),
    (latest.avg?'홈 평균 '+fmt(latest.avg)+'명이 같이 뛰고 있어요. ':'동네 유니폼을 입은 아이들이 많아졌으면 해요. ')+(latest.labels.includes('강등')?'다시 문을 열 날을 기다릴게요.':'광장에서 만나요.'),
    (match?'여기서도 '+mark+' 소식을 들었어요. ':'멀리서도 소식을 기다려요. ')+(saved?'지난 인터뷰의 답변도 읽었어요.':'다음 경기 소식도 꼭 전해 주세요.'),
    against?against+'전에는 목이 쉬도록 부를 겁니다. '+(needs?'이번엔 꼭 웃자고요.':'같이 갈 거죠?'):'다음 경기에 펼칠 깃발부터 준비합시다.'
  ];
  const labels=['기대','응원','더 공격적으로','결과 중시','연대','관심','결집'];
  return {mark,quotes,labels,young,form:form(last),last,run,recent,id}
 }
 function fans4(){
  const a=debate4(),i=index('Fan4',groups4),stance=['함께 응원한다','다음 경기에서 증명한다','팬들의 의견을 더 듣는다'],ix=index('FanReply',stance);
  const thread=all4('fan').filter(t=>t.values[0]===groups4[i]),old=thread.at(-1);
  const responses=['경기장에서 그 말을 기억할게요.','다음 경기가 더 기다려지네요.','우리 이야기를 들어 주셔서 고맙습니다.'];
  const follow=old?responses[stance.indexOf(old.values[1])]||'다시 만나 반가워요.':'';
  action('respond4',()=>store4('fan',date+'/'+i,[groups4[i],stance[ix],a.mark,season,follow],'오늘 이 모임에 남긴 답변을 기억할게요.'));
  action('flag4',()=>{const text=read('Flag4');if(!text)return info('걸개 문구를 입력하세요.');store4('banner','town',[groups4[i],text,season])});
  memo.actor=groups4[i];memo.box={가상팬그룹:groups4[i],직전경기:a.mark,최근전적:a.form,유스출전선수수:a.young.length,이전답변선택:old?.values[1],토론대상:groups4[(i+3)%7]};
  return band4('THE TERRACES　/　가상 반응',a.mark,'서로 다른 일곱 모임의 관점입니다. 실제 여론이나 선수의 감정으로 사용하지 않습니다.',tab('terrace','응원가·투표'))+
   '<div class="flag4" style="background:'+theme.kit+';border-color:'+theme.trim+'"><strong>'+esc(banner4||'끝까지 함께, '+club)+'</strong></div>'+
   line(select('Fan4',groups4,0,'응원 모임'),textField('걸개','Flag4',banner4||'끝까지 함께',12),yes('flag4','광장과 경기일에 걸기'))+
   frame(groups4[i]+'　/　가상 대화',a.quotes[i],follow+(old?'　지난 답변 · '+old.values[1]:'')+'　↳ '+groups4[(i+3)%7]+'　“'+a.quotes[(i+3)%7]+'”',line(select('FanReply',stance,0,'감독 답변'),yes('respond4','답변 남기기','gold')))+
   '<div class="fanGrid4">'+groups4.map((x,j)=>'<article><small>'+esc(x)+'</small><p>'+esc(a.quotes[j])+'</p></article>').join('')+'</div>'+line(tab('press4'),tab('game4'))
 }
 const phases4=['킥오프 전','원정길','경기 후','축제'];
 function game4(){
  const trips=m.all.filter(t=>t.home===false),next=m.next[0],visits=m.next.filter(t=>t.home===false),bus=visits[0]||trips[0],cup=[...allYears].reverse().find(h=>h.festival),win=m.all.find(x=>x.res==='W');
  const idx=index('Phase',phases4,next?0:2),h=idx===3&&cup?cup:latest;
  const match=[next,bus,g,cup?null:win][idx];
  const line1=idx===3&&cup?dates(cup):match?match.date+'　'+match.comp:'경기 정보 대기';
  const line2=idx===3&&cup?cup.labels.join(' · '):match?match.res?gameTitle(match):club+'　×　'+match.opp:'기록을 기다리는 구장';
  const isFest=idx===3?!!(cup||win):idx===2&&festival4(g);
  const t=[1,2,3,4][idx],loc=idx===1?[3,0]:idx===3?[0,3]:[0,0];
  const poster={...shot(h,t),hour:t,focus:loc,open:idx===2,zoom:idx===0?1.5:1.45,seed:clubSeed,stage:h.stage,four:leaf,sky,quiet:!!(mini4||sel.pause3||art?.model?.(d,m,p)?.move==='off'),festival:isFest,banner:banner4,matchDay:idx};
  view=poster;
  const matches=match?m.all.filter(t=>t.opp===match.opp&&t.date<day(match.date)):[],tickets=all4('ticket'),key=match?JSON.stringify([day(match.date),match.opp,match.comp,idx]):h.s+'/'+idx;
  action('ticket4',()=>{if((match||isFest)&&!one4('ticket',key).length)store4('ticket',key,[phases4[idx],line1,line2,h.s])});
  action('still',()=>{sel.ambient7=false;sel.pause3=!sel.pause3});
  const reel=[scene(date,phases4[idx],line2,line1,{visual3:{...poster,quiet:true}}),...matches.slice(0,4).map(x=>scene(x.date,x.comp,gameTitle(x),x.season,{kind:'match'}))];
  memo.actor=key.slice(0,165);memo.box={경기단계:phases4[idx],선택:line2,기준:line1,이전맞대결:form(matches),완료된경기:!!match?.res};
  if(idx===3&&cup&&cup.t.length){view.parade=true;view.festival=true}
  return line(select('Phase',phases4,idx,'경기일 장면'),select('Cloud',climate,0,'날씨'),select('Leaf',quarter4,quarterDefault,'계절'),yes('still',sel.pause3?'다시 재생':'정지'),tab('tactic4'))+
   '<div class="live4"><canvas id="iso3" width="864" height="422" aria-label="'+esc(phases4[idx])+'"></canvas><div><small>MATCHDAY　 /　'+phases4[idx]+'　 ·　'+esc(line1)+'</small><h2>'+esc(line2)+'</h2><p>'+esc(banner4||(['경기 전 거리','원정 버스와 중앙역','경기 후 구장','기념 광장'][idx]))+'</p></div></div>'+
   (match?day5(match):'')+line(match||isFest?link('play4','방송 재생',reel,phases4[idx]):'',one4('ticket',key).length?note('티켓을 보관했어요.'):match||isFest?yes('ticket4','기념 티켓 보관'):'',tab('fans4'),tab('feud'))+
   grid(block('경기 수첩',row('이 경기 전 맞대결',form(matches))+cards(matches.slice(0,4),t=>row(t.date,gameTitle(t),t.comp))+note('원정길은 예정된 원정을 우선하며 없으면 최근 원정을 보여 줍니다. 축제는 최근 우승·승격 시즌 또는 최근 승리를 돌아봅니다.')),
   block('보관한 티켓',cards(tickets.slice(-8).reverse(),v=>row(v.values[0],v.values[1],v.values[2]))))
 }
 function press4(){
  const questions=['최근 흐름을 어떻게 보고 계신가요?','어린 선수에게 어떤 기회를 주실 건가요?','다음 경기에서 어디에 집중하실 건가요?','예전 라이벌과 다시 만난다면요?'];
  const answers=[['결과에 책임을 지겠다','경기 내용부터 개선하겠다','한 경기씩 준비하겠다'],['유스에게 기회를 열겠다','훈련 과정을 더 지켜보겠다','선배와 한 조로 묶겠다'],['수비 간격을 줄이겠다','측면을 넓게 쓰겠다','마지막 패스에 집중하겠다'],['지난 경기를 복기하겠다','우리 색깔을 지키겠다','냉정하게 준비하겠다']];
  const f=debate4(),q=index('Question4',questions),aa=answers[q],ai=index('Quote4',aa),past=all4('answer'),quote=past.at(-1),last=m.games[0];
  const line1=last?(last.res==='W'?'승점보다 오래 남을 하루':last.res==='L'?'다시 훈련장으로':'다음 승부를 기약하며'):'다시 문을 여는 구장';
  const headline=club+'　'+(last?gameTitle(last):'시즌의 출발선'),next=m.next[0],future=next?day(next.date)+' '+next.opp+'전이 기다린다.':'다음 대진은 아직 확인되지 않았다.';
  const prompt=['다음 경기에 무엇을 바꾸실 건가요?','그 기회를 맡길 선수가 정해졌나요?','훈련에서 어떤 장면을 반복하실 건가요?'][ai];
  const article=[headline,'최근 공식전 '+f.last.length+'경기 · '+f.form+'. '+future,quote?'감독이 남긴 답변은 “'+quote.values[1]+'”였다. ('+quote.day+' · 가상 회견)':'감독의 첫 기자회견을 기다린다.',f.quotes[0]+' (가상 팬 기고)'];
  const reel=[scene(date,'스포츠 데스크',line1,headline,{visual3:shot(latest,3)}),...article.map(t=>scene(date,'구단 소식',t,club))];
  action('interview4',()=>store4('answer',date+'/'+q,[questions[q],aa[ai],prompt,season,headline]));
  action('press4',()=>download100([date,club,line1,...article].join('\n\n'),'Sport-'+date+'.txt','text/plain;charset=utf-8'));
  memo.actor='interview/'+q;memo.box={매체:'경기 후 기자회견',질문:questions[q],선택한답변:aa[ai],이전발언:quote?.values.slice(0,2),최근전적:f.form,경기:f.mark};
  return '<article class="news4"><div><b>THE MATCH JOURNAL</b><small>'+esc(date)+'　 /　 구단 특집</small></div><h2>'+esc(line1)+'</h2><h3>'+esc(headline)+'</h3><p>'+esc(article[1])+'</p><blockquote>'+esc(article[2])+'</blockquote><p>'+esc(article[3])+'</p></article>'+
   line(link('broadcast4','스포츠 뉴스 재생',reel,'구단 뉴스'),yes('press4','기사 TXT'),tab('gazette','다른 매체'),tab('tv3'))+
   block('기자회견 · 가상 문답',line(select('Question4',questions,0,'기자 질문'),select('Quote4',aa,0,'발언'),yes('interview4','회견에 남기기','gold'))+note('후속 질문　'+prompt)+cards(past.slice(-6).reverse(),v=>row(v.day,v.values[0],v.values[1],v.values[2])))
 }
 function museum4(){
  const kinds=['명예의 전당','기념 동상','유니폼 전시','감독이 꼽은 제자'],ix=index('Exhibit',kinds),shelves=all4('exhibit'),ret=p.world.honors;
  action('exhibit4',()=>{
   if(!first)return;
   store4('exhibit',first.id+'/'+ix,[first.id,first.name,kinds[ix],season,read('Plaque')])
  });
  action('number4',()=>{
   const n=Number(read('Shirt'));
   if(!first||!Number.isInteger(n)||n<1||n>99)return info('1~99 중 숫자를 입력하세요.');
   if(ret.some(t=>t.no===n))return info('이미 기념한 번호예요.');
   save(q=>q.world={...q.world,honors:[...q.world.honors,{no:n,id:first.id,name:brief(first.name,120),date}]},'테마에 영구결번을 남겼어요.')
  });
  const letters=shelves.filter(t=>t.values[2]===kinds[1]),name=letters.at(-1)?.values[1];
  const art4={...shot(latest,3),seed:clubSeed,stage:latest.stage,monument:latest.sculpture||!!name,focus:[0,3],zoom:2.23,spots:name?[[brief(name,12),0,3,39]]:[],four:leaf};
  view=art4;
  memo.actor=first?.id;memo.box={기념선수:first?.name,전시종류:kinds[ix],우승기록:m.cups.slice(-6).map(t=>[t.s,t.n]),전시건수:shelves.length,결번수:ret.length};
  return band4('CLUB HERITAGE',theme.title+' 기념관','테마에서 지정한 선수와 기록으로 꾸민 전시입니다.',metric('트로피',m.cups.length+'개','공개 기록'))+
   grid('<figure class="map3"><canvas width="864" height="422" aria-label="기념 광장" id="iso3"></canvas><figcaption>'+esc(name?name+' 기념 동상':latest.sculpture?'리그 우승 기념 동상':'기념 광장')+'</figcaption></figure>',
    block('기념품 남기기',first?line(person('A',first.id,'기념할 선수'),select('Exhibit',kinds,0,'전시'),textField('명패','Plaque','',70),yes('exhibit4','전시하기','gold'))+line(textField('등번호','Shirt',first.sq?.number||'',2),yes('number4','테마 영구결번'))+note('기념 동상은 마지막으로 전시한 한 명을 광장에 표시합니다. 실제 등번호와 선수 상태는 바뀌지 않습니다.'):empty('선수 명단을 기다려요.')))+
   '<div class="fanGrid4">'+shelves.slice().reverse().map(t=>'<article>'+kit3(theme.pattern,theme.kit,theme.trim).replaceAll('jersey3','shirt'+t.values[0]+kinds.indexOf(t.values[2]))+'<small>'+esc(t.values[2]+'　'+t.day)+'</small><strong>'+esc(t.values[1])+'</strong><p>'+esc(t.values[4])+'</p></article>').join('')+'</div>'+
   grid(block('영구결번',cards(ret,t=>row(t.date,'#'+t.no,t.name))),block('우승 진열장',cards(m.cups,t=>row(t.s,t.n))))+line(tab('life4'),tab('finale'))
 }


 function field4(team,i,small=false){
  return '<div class="field4 '+(small?'small4':'')+'" role="img" aria-label="'+esc(p.plan+' 전술 배치')+'"><i></i>'+team.map((t,j)=>'<span class="'+(i===j?'focus4':'')+'" title="'+esc(who(t.id)?.name||'미배정')+'" style="left:'+t.x+'%;top:'+t.y+'%">'+esc(t.r)+'</span>').join('')+'</div>'
 }
 function tactic4(){
  const phase=index('Ball4',['소유','미소유'])?'off':'on',team=X.board4(phase),defaultTeam=X.board4(phase,true),names=team.map((t,j)=>(j+1)+'　'+t.r+'　'+(who(t.id)?.name||'미배정')),i=index('Position',team,4);
  const opp=m.next[0],specific=matches100().filter(t=>t.auto===p.plan),baseline=X.shape4(team),r=team[i],alt=team.map(t=>({...t}));
  const directions=['그대로','5m 전진','5m 후퇴','중앙으로 5m','바깥으로 5m','기본 위치'],dir=index('Adjust',directions);
  const cap=n=>Math.min(93,Math.max(7,n));
  if(dir===5){alt[i].x=defaultTeam[i].x;alt[i].y=defaultTeam[i].y}
  else{alt[i].y=cap(r.y+(dir===1?-5:dir===2?5:0));alt[i].x=cap(r.x+(r.x>50?-1:1)*(dir===3?7:dir===4?-7:0))}
  const test=X.shape4(alt),features=['폭','깊이','고립','근접','후방'];
  action('shift4',()=>{if(!dir)return info('이동 방향을 골라 주세요.');
   if(save(q=>q.boards=[...q.boards.filter(b=>b.plan!==p.plan||b.phase!==phase),{phase,plan:p.plan,team:alt}],'야고비 전술판에 배치를 저장했어요.'))sel.zJAdjust='0'
  });
  memo.actor=p.plan+'/'+phase+'/'+i;memo.box={전형:p.plan,소유여부:phase,위치이동:directions[dir],선수역할:r.r,기존:baseline.values,수정안:test.values,지표순서:features,전형일치전적:form(specific),다음상대:opp?.opp};
  return line(select('Ball4',['공 소유','공 미소유'],0,'상황'),select('Position',names,4,'바꿀 한 자리'),select('Adjust',directions,0,'움직임'),yes('shift4','배치 저장','gold'))+
   '<div class="split4">'+field4(alt,i)+'<div>'+band4('COACHING BOARD　/　'+p.plan,r.r+'　'+(who(r.id)?.name||'미배정'),opp?'다음 상대　'+opp.opp:'다음 일정 대기')+
   block('현재 → 이동 후',features.map((x,i)=>row(x,baseline.values[i],test.values[i])).join('')+note('23m 안에 가까운 동료가 없는 필드 선수를 고립, 8m 미만을 근접으로 셉니다. 크기는 68×105m 환산이며 실제 경기 위치와 다를 수 있습니다.'))+
   block('일치하는 경기 보고서',row(p.plan,specific.length+'경기',form(specific))+note('공식 보고서의 전형이 일치하는 경기입니다. 위치 이동의 효과를 경기 결과로 예측하지 않습니다.')+line(tab('pair','선수 조합'),tab('game4'),tab('desk3')))+'</div></div>'
 }
 const panelNames4=['다음 경기','선수 기록','계약과 부상','최근 경기','약속 확인','전술판','서포터 한마디','기념관','득실 비교','홈 성적','원정 성적','득점 순위','도움 순위','출전 순위','우승컵','다가오는 일정','영입 현황','작별한 선수','유스 출신','계약 만료','부상 표시','기록 임박','다음 상대 전적','최근 회견','결정 평가','시즌 순위'];
 function graph4(){
  const games=m.games.slice(0,6).reverse(),n=Math.max(2,...games.flatMap(t=>[t.gf,t.ga]));
  return '<div class="graph4">'+games.map(t=>'<div title="'+esc(t.opp)+'"><div><i style="height:'+(t.gf/n*82+1)+'%"><b>'+t.gf+'</b></i><i style="height:'+(t.ga/n*82+1)+'%"><b>'+t.ga+'</b></i></div><small>'+esc(t.date.slice(5))+'</small></div>').join('')+'</div>'+note('왼쪽은 득점, 오른쪽은 실점입니다.')
 }
 function widget4(slots){
  const extra=[()=>field4(X.board4('on'),-1,true)+line(tab('tactic4','전술 비교')),()=>desc(debate4().quotes[0])+note('올드팬 · 창작')+line(tab('fans4')),()=>row('트로피',m.cups.length)+row('기념품',all4('exhibit').length)+row('영구결번',p.world.honors.length)+line(tab('museum4')),()=>graph4()];
  memo.drag=[...slots];
  action('swap4',()=>{if(sel.drop4?.length===3&&new Set(sel.drop4).size===3){const keep=sel.drop4;delete sel.drop4;keep.forEach((j,i)=>sel['zJWidget'+i]=''+j);put('widgets','home',keep,'위젯 순서를 저장했습니다.')}});
  action('light4',()=>{sel.light4=!sel.light4});
  return extra
 }
 function inkBind4(){
  const panels=[...$('.columns3').querySelectorAll('.widget4')];let from=null;
  const shift=(a,b)=>{if(a===null||a===b||new Set(memo.drag).size!==3)return;const slots=[...memo.drag];[slots[a],slots[b]]=[slots[b],slots[a]];sel.drop4=slots;$('[data-a="z:jswap4"]').click()};
  panels.forEach((el,i)=>{
   el.ondragstart=e=>{from=i;e.dataTransfer.setData('text/plain','widget');e.dataTransfer.effectAllowed='move'};
   el.ondragover=e=>{if(from!=null){e.preventDefault();el.classList.add('over4')}};
   el.ondragleave=()=>el.classList.remove('over4');
   el.ondrop=e=>{e.preventDefault();shift(from,i)};
   el.ondragend=()=>{from=null;panels.forEach(t=>t.classList.remove('over4'))};
   const handle=el.querySelector('.handle4');handle.onclick=()=>shift(i,(i+1)%3)
  })
 }
 function jersey4(t){
  const kit=theme.kit,trim=theme.trim;
  return '<svg aria-hidden="true" class="jersey4" viewBox="0 0 100 100"><path fill="'+kit+'" stroke="'+trim+'" stroke-width="2" d="M9 19L35 7Q50 20 65 7L91 19L98 40L79 50L74 40L74 93H26V40L21 50L2 40Z"/><path d="M34 8Q50 29 66 8M4 36L22 45M78 45L96 36M27 87H73" fill="none" stroke="'+trim+'" stroke-width="4"/><text x="50" y="65" fill="#fff" style="paint-order:stroke;stroke:#162031;stroke-width:2px" font-size="32" font-weight="900" text-anchor="middle">'+esc(t.sq.number||'·')+'</text></svg>'
 }
 function brief4(){
  const next=m.next[0],top=roster.filter(t=>t.sq?.apps>0).sort((a,b)=>(b.sq.goals||0)-(a.sq.goals||0)).slice(0,6),due=m.exp[0];
  const recent=next?m.all.filter(t=>t.opp===next.opp).slice(0,5):[];
  const tasks=[next?next.opp+'와 최근 맞대결　'+form(recent):'다음 일정은 아직 비어 있어요.',due?due.name+' · 계약 종료일 '+day(due.contract):'180일 내 만료 계약 없음',m.health.length?'부상 표시　'+m.health.slice(0,3).map(x=>x.name).join(', '):'부상 표시 없음'];
  const stats=summary(m.games);
  return '<div class="stat4">'+[['순위',d.status?.position?d.status.position+'위':'—'],['승점',d.status?.points??'—'],['공식전',m.games.length+'경기'],['득점',stats.gf],['실점',stats.ga]].map(t=>'<div><small>'+esc(t[0])+'</small><b>'+esc(t[1])+'</b></div>').join('')+'</div>'+
   '<div class="brief4">'+tasks.map((t,i)=>'<span><b>0'+(i+1)+'</b>'+esc(t)+'</span>').join('')+'</div>'+
   (mini4?'':'<div class="photos4">'+top.map((t,i)=>'<button data-a="z:jpick4:'+i+'">'+(realFace(t)||jersey4(t))+'<strong>'+esc(t.name)+'</strong><small>'+esc(t.sq.apps+'경기　'+(t.sq.goals??'—')+'골')+'</small></button>').join('')+'</div>')
 }
 action('pick4',n=>{
  const x=roster.filter(t=>t.sq?.apps>0).sort((a,b)=>(b.sq.goals||0)-(a.sq.goals||0))[+n];
  if(x){sel.zA=x.id;delete sel.zB;return selectRoom4('life4')}
 });
 function seasonCapsule4(){
  const arrivals=m.arrive.slice().sort((a,b)=>day(a.date).localeCompare(day(b.date))),departures=m.away.slice().sort((a,b)=>day(a.date).localeCompare(day(b.date)));
  const compact=t=>t?day(t.date)+'　'+brief(t.player||t.name,75):'';
  const key=t=>t?t.date+'　'+brief(gameTitle(t),105):'';
  return [season,stats4(m.games),compact(arrivals[0]),compact(departures[0]),key(m.games.at(-1)),key([...m.games].reverse().find(t=>t.res==='W')),key([...m.games].reverse().find(t=>t.res==='L')),key(m.games.find(t=>t.home)),latest.t.join(' · '),latest.labels.join(' · '),theme.ground,date]
 }
 function extension4(scenes,legend){
  const archives=all4('album').filter(t=>m.before(t.values[0])&&t.day<=date).map(t=>t.values).sort((a,b)=>a[0].localeCompare(b[0]));
  const snapNow=seasonCapsule4(),merged=archives.find(t=>t[0]===season);
  if(merged){for(const i of [2,3,4,5,6])if(merged[i]&&(!snapNow[i]||merged[i].slice(0,10)<snapNow[i].slice(0,10)))snapNow[i]=merged[i]}
  const snapshots=[...archives.filter(t=>t[0]!==season),snapNow];
  const extra=[],newFrame=(time,tag,title,body,h=latest)=>extra.push(scene(time,tag,title,body,{visual3:shot(h,2)}));
  const earliest=(i)=>snapshots.find(x=>x[i]);
  const oldNames=['','', '가장 이른 영입 기록','첫 작별 기록','첫 경기 기록','첫 승리 기록','첫 패배 기록'];
  for(let k=2;k<7;k++){
   const snap=earliest(k);if(!snap||k>=4&&m.all.some(t=>t.date<=snap[k].slice(0,10)&&(k===4||t.res===(k===5?'W':'L'))))continue;
   const h=allYears.find(h=>h.s===snap[0])||latest;
   newFrame(snap[k].slice(0,10),oldNames[k],snap[k].slice(11),snap[0]+'　/　시즌 보관본',h)
  }
  const firstCup=(pats)=>allYears.find(y=>y.t.some(t=>pats.test(t)));
  const leagues=[/^(?:잉글랜드 |English )?(?:프리미어 ?리그|Premier League|EPL)$/i,/^(?:UEFA )?(?:챔피언스 ?리그|Champions League|UCL)$/i];
  for(const reg of leagues){const h=firstCup(reg);if(h)newFrame(h.s,'첫 우승 기록',h.t.find(t=>reg.test(t)),club,h)}
  const u=legend&&all4('chapter').findLast(t=>t.values[0]===legend.id);
  if(u)newFrame(u.day,'면담 · 창작',legend.name,brief(u.values[2],74));
  for(const name of ['명예의 전당','기념 동상']){
   const t=all4('exhibit').findLast(t=>t.values[2]===name);
   if(t)newFrame(t.day,'기념관 · 감독 지정',name,t.values[1]);
  }
  for(const e of scenes){
   if(e.tag==='가상 은퇴식　/　감독의 선택')e.visual3={...shot(latest,4,true),focus:[0,3],zoom:2.22};
   if(e.tag==='기록상 마지막 홈경기')e.visual3={...shot(latest,3),open:true,zoom:1.79};
   if(e.tag==='기록 속 첫 풍경'||e.tag==='부임일')e.visual3={...e.visual3,hour:1,zoom:.95};
  }
  const original=scenes.findIndex(t=>t.tag==='기록상 마지막 홈경기'||t.tag==='오늘의 광장');
  scenes.splice(original<0?scenes.length:original,0,...extra);
  const landmark=scenes.findIndex(t=>t.tag==='기록상 마지막 홈경기'||t.tag==='오늘의 광장');
  if(landmark>1){
   const chronology=scenes.slice(1,landmark).sort((a,b)=>String(a.date).slice(0,10).localeCompare(String(b.date).slice(0,10)));
   scenes.splice(1,landmark-1,...chronology)
  }
  const names=[...new Set([...roster.map(x=>x.name),...allYears.flatMap(t=>t.r.map(x=>x[1])),...all4('exhibit').map(t=>t.values[1])])].filter(Boolean);
  const max=120;
  const start=scenes.findIndex(t=>t.credits);
  const people=[...new Set([legend?.name,...names].filter(Boolean))];
  if(start>=0&&people.length){
   scenes.splice(start);
   for(let i=0;i<Math.min(max,people.length);i+=6)scenes.push(scene(date,'CREDITS　/　'+(i/6+1),club,people.slice(i,i+6).join('　·　'),{visual3:shot(latest,4),credits:true}))
  }
  const doc=[club+'　/　나의 축구 인생',date+'까지 확인한 자료 · 야고비 월드',...allYears.flatMap(h=>{
   const rec=snapshots.find(t=>t[0]===h.s),games=m.all.filter(t=>t.season===h.s);
   const notes=all4('chapter').filter(t=>t.values[4]===h.s).map(t=>'[가상 면담] '+t.day+' '+t.values[5]+'　'+t.values[2]);
   const arrivals=rec?.[2]?'가장 이른 영입 기록　'+rec[2]:'';
   return ['\n◆ '+dates(h),h.labels.join(' · '),rec?.[1]||stats4(games),arrivals,rec?.[3]?'작별 기록　'+rec[3]:'',...notes].filter(Boolean)
  }),'\n◆ 주요 장면',...scenes.filter(t=>!t.credits).map(t=>[t.date,t.tag,t.title,t.body].join('　')),'\n◆ 함께한 이름들',...people];
  action('memoir4',()=>download100(doc.join('\n'),'Career-'+date+'.txt','text/plain;charset=utf-8'));
  action('album4',()=>{if(season&&m.games.length)store4('album',season,snapNow,'이번 시즌의 전적과 주요 장면을 보관했어요.')});
  memo.box.주요기록=extra.filter(t=>!t.tag.includes('창작')&&!t.tag.includes('감독 지정')).map(t=>[t.date,t.tag,t.title]);
  return line(yes('memoir4','감독 자서전 TXT','gold'),m.games.length?yes('album4','시즌 요약 보관'):'',tab('museum4'))+
   '<details><summary>시즌 보관본　'+archives.length+'개</summary>'+cards(archives,t=>row(t[0],t[1],t[2],t[11]))+note('시즌마다 같은 보관본을 갱신합니다. 시즌이 넘어가기 전 주요 장면과 집계를 남기세요. 자서전 파일에는 가상 대화도 구분해 기록합니다.')+'</details>'
 }



// Features below use the club's existing read model. Only explicit saves touch its local notebook.
 const recall5=(k,id)=>saved('w5'+k,id),save5=(k,id,v,msg)=>record('w5'+k,id,v,msg);
 const join5=xs=>xs.filter(x=>x!==null&&x!==''&&x!==undefined).join(' · ');
 const year5=h=>/^\d{4}/.test(h?.s)?Number(h.s.slice(0,4)):null;
 const strip5=(label,title,summary,actions='')=>'<section class="focus5" style="--club5:'+theme.kit+'"><div><small>'+esc(label)+'</small><h2>'+esc(title)+'</h2><p>'+esc(summary)+'</p></div>'+actions+'</section>';
 const wrap5=(label,body,key,open=false)=>'<details class="fold5" data-fold5="'+key+'" '+((sel.fold5?.[key]??open)?'open':'')+'><summary>'+esc(label)+'</summary><div>'+body+'</div></details>';
 const filter5=(k,opts,start=0)=>index('V'+k,opts,start);
 const pick5=(k,opts,title,start=0)=>select('V'+k,opts,start,title);
 const known5=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(+v);
 const cap5=(x,n=32)=>brief(String(x??''),n);
 const styleIndex5=()=>filter5('Roof',grounds5,+(recall5('ground',season)[0]??(clubSeed%12)));
 const cityModel5=h=>({...shot(h,h.festival?3:2),exterior:+(recall5('ground',h.s)[0]??(clubSeed%12)),four:leaf,quiet:true,zoom:1.25,parade:h.t.length>0,monument:h.sculpture});
 const models5=(a)=>'<div class="models5">'+a.map(h=>'<figure><canvas width="864" height="422" data-city5="'+allYears.indexOf(h)+'" aria-label="'+esc(h.s+' 도시 모형')+'"></canvas><figcaption><b>'+esc(h.s)+'</b> '+esc(join5([h.div,h.labels.join(' · '),h.shops]))+'</figcaption></figure>').join('')+'</div>';
 const legends5=()=>[...new Map([...all4('exhibit').filter(e=>e.values[3]===when.s||!year5(when)||parseInt(e.values[3])<=year5(when)).map(e=>[e.values[0],e.values[1]]),...hall.filter(e=>e.s===when.s||parseInt(e.s)<=year5(when)).map(e=>[e.r,who(e.r)?.name])]).entries()].filter(t=>t[1]);
 function city5(){
  const a=index('Citizen',citizens5),[n,work,temper,base,say]=citizens5[a],to=commute5(a,hour),here=to===zone;
  const span=Math.max(0,(year5(when)||0)-(year5(allYears[0])||0)),age=8+span;
  const job=a===4?age>=21?'동네 축구 코치':age>=16?'유스 응원단장':age>=12?'볼보이':work:work;
  const annual=recall5('met',a),old=list('local').filter(t=>t.values[0]===String(a)&&t.day<=date).at(-1);
  const sig=annual[0]||(old?.day),speech=a===4&&age>=16?'그날의 작은 유니폼은 지금도 방에 걸어 뒀어요.':say;
  const title=n+' · '+job+(a===4?' · '+age+'살':'');
  const past=allYears.filter(h=>year5(h)&&year5(latest)&&year5(h)<=year5(latest)-10).at(-1)||allYears[0];
  const tools=['빗소리','관중','기차','도시'];
  action('meet',()=>{if(here&&currentYear4&&sig!==date)save5('met',a,[date,n,zones[to],terms[hour],season],'주민 수첩에 오늘의 인사를 기록했어요.')});
  action('go',()=>change('Area',to));
  action('compare5',()=>{sel.compare5=!sel.compare5});
  action('focus5',()=>{delete sel.pan4;delete sel.focus4;sel.zJArea='0';sel.zJZoom='2';sel.tour5=false});
  action('tour5',()=>{sel.ambient7=false;sel.tour5=!sel.tour5;sel.pause3=false;delete sel.pan4;delete sel.focus4});
  action('ground5',()=>{if(currentYear4)save5('ground',season,[styleIndex5(),theme.kit,theme.trim,theme.pattern],'이번 시즌의 구장과 유니폼을 기록했어요.')});
  const tag=when.t.length?'우승을 기념하는 거리':under4?'잠시 문을 닫은 가게들':when.labels.includes('승격')?'승격을 축하하는 거리':when.shops;
  const path=[0,1,2,3,4].map(i=>'<span '+(hour===i?'class="now5"':'')+'><small>'+terms[i]+'</small>'+esc(zones[commute5(a,i)])+'</span>').join('');
  const people=block('동네 사람들　·　30명',line(select('Citizen',citizens5.map((v,i)=>v[0]+' · '+(i===4?job5(age):v[1])),0,'주민'),here?currentYear4&&sig!==date?yes('meet','인사 남기기','gold'):note(currentYear4?'오늘 만난 주민이에요.':'지난 시즌의 풍경이에요.'):yes('go',zones[to]+'에서 만나기','gold'))+
    '<div class="voice5"><b>'+esc(title)+'</b><small>'+esc(temper+' 성격 · 단골 '+zones[base])+'</small><p>“'+esc((currentYear4&&sig&&sig<date?'지난번 '+(annual[2]||old?.values[2]||'광장')+'에서 봤죠? ':'')+speech)+'”</p></div><div class="walk5">'+path+'</div>'+note('가상 주민 · 실제 연도 차이로 루의 성장 모습을 그려요.'));
  const street=legends5();
  const styling=line(pick5('Roof',grounds5,'구장 외관',styleIndex5()),currentYear4?yes('ground5','시즌 디자인 보관'):'',yes('focus5','구장 확대'),mini4?'':yes('tour5',sel.tour5?'관광 종료':'자동 관광'))+
   (mini4?note('경량 모드에서는 자동 관광과 환경음을 쉽니다.'):line(...tools.map((s,i)=>'<button type="button" data-sound5="'+i+'" aria-pressed="false">'+s+'</button>'),'<span aria-live="polite" id="hear5"></span>')+note('소리는 직접 켠 뒤 이 장면에서만 들려요. 자동 관광은 여섯 장소를 차례로 보여 줍니다.'));
  memo.box={시즌:when.s,기록:when.labels,도시단계:when.stage,가상주민:[n,job,temper,zones[to]],가상화자:true};
  return grid(people,block(tag,line(select('Area',zones,0,'탐방 구역'),yes('compare5',sel.compare5?'비교 접기':'10년 전과 비교'),tab('square','거리 눈높이'))+
   note('가상 상권 · '+sites4.filter(t=>!closed4(t,{stage:when.stage,closed:under4})).length+'곳 영업 · '+when.shops)+
   '<h3>레전드 거리</h3>'+line(...street.slice(0,8).map(([id,n],i)=>{action('statue5'+i,()=>{if(who(id))sel.zA=id;return jump('museum4')});return yes('statue5'+i,n)}),tab('museum4',street.length?'기념관':'첫 레전드 헌액하기'))))+
   (sel.compare5?year5(past)!==year5(latest)?note((year5(latest)-year5(past))+'년 간격 · 10년 전 자료가 없으면 보관된 인접 시즌을 표시해요.')+models5([past,latest]):empty('서로 다른 연도의 기록이 필요합니다.'):'')+wrap5('카메라 · 구장 외관 · 환경음',styling,'city');
  function job5(v){return v>=21?'동네 축구 코치':v>=16?'유스 응원단장':v>=12?'볼보이':'어린 팬'}
 }
 function binding5(){
  for(const el of $('main').querySelectorAll('[data-fold5]'))el.ontoggle=()=>{if(el.isConnected)(sel.fold5??={})[el.dataset.fold5]=el.open};
  for(const el of $('main').querySelectorAll('[data-city5]')){const h=allYears[+el.dataset.city5];if(h)district3(el,cityModel5(h))}
  if(mode==='desk3'&&[1,2].includes(layout5())){const dlg=$('main').parentElement;dlg.classList.add('wide5');X.cleanup200(()=>dlg.classList.remove('wide5'))}
  if(mode!=='metro')return;
  const c=$('#iso3'),guide=$('#guide5');
  if(art&&sel.tour5&&(mini4||sel.pause3||!c||view.quiet||held7()||!art.canStart?.())){
   sel.tour5=false;const b=$('[data-a="z:jtour5"]');if(b)b.textContent='자동 관광'
  }
  if(!mini4&&sel.tour5&&!sel.pause3&&c&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   let turn=0,token=c.sceneGeneration;const epoch=art?.epoch?.(),until7=art?c.until7:undefined;
   const timer=setInterval(()=>{
    if(!c.isConnected||document.hidden||(art&&(epoch!==art.epoch?.()||held7()||view.quiet||performance.now()>=until7))||turn>=6||token!==c.sceneGeneration){
     clearInterval(timer);sel.tour5=false;
     if(art&&c.isConnected){const b=$('[data-a="z:jtour5"]');if(b)b.textContent='자동 관광'}
     return
    }
    const i=[1,2,4,6,3,0][turn++];if(guide)guide.textContent=zones[i];
    district3(c,{...view,until7,site:i,zoom:1.64,focus:places[i].slice(0,2)});token=c.sceneGeneration;
    if(turn===6){clearInterval(timer);sel.tour5=false;const b=$('[data-a="z:jtour5"]');if(b)b.textContent='자동 관광'}
   },art?2150:3100);X.cleanup200(()=>clearInterval(timer))
  }
  if(mini4)return;
  let ctx=null,guard=0;const loops=new Map();
  const stop=()=>{clearInterval(guard);guard=0;if(ctx){ctx.close().catch(()=>{});ctx=null}loops.clear();for(const b of $('main')?.querySelectorAll('[data-sound5]')||[])b.setAttribute('aria-pressed','false')};
  const mute=()=>{if(document.hidden)stop()};
  document.addEventListener('visibilitychange',mute);
  X.cleanup200(()=>{clearInterval(guard);document.removeEventListener('visibilitychange',mute);if(ctx)ctx.close().catch(()=>{});ctx=null;loops.clear()});
  for(const b of $('main').querySelectorAll('[data-sound5]'))b.onclick=()=>{
   if(art&&(!art.canStart?.()||held7()))return stop();
    const i=+b.dataset.sound5;
   if(loops.has(i)){loops.get(i).stop();loops.delete(i);b.setAttribute('aria-pressed','false');if(art&&!loops.size)stop();return}
   try{
    ctx??=new AudioContext();ctx.resume().catch(()=>{});const hz=ctx.sampleRate,N=hz*6,buffer=ctx.createBuffer(1,N,hz),x=buffer.getChannelData(0);
    let z=0;
    for(let n=0;n<N;n++){
     const t=n/hz,noise=Math.random()*2-1;z+=.105*(noise-z);
     x[n]=[.043*noise+.05*z,.27*z*(.56+.4*Math.sin(t*3.14159)),(.18*z+.035*Math.sin(2*Math.PI*95*t))*(.19+.81*Math.exp(-18*(t%.25)))*Math.sin(t*.5236),.115*z+.012*Math.sin(t*377)][i]*Math.min(1,t*8,(6-t)*8)
    }
    const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true;src.connect(ctx.destination);src.start();loops.set(i,src);b.setAttribute('aria-pressed','true');
    if(art&&!guard){const epoch=art.epoch?.(),end=performance.now()+14500;guard=setInterval(()=>{if(epoch!==art.epoch?.()||held7()||performance.now()>=end)stop()},120)}
   }catch(_){$('#hear5').textContent='이 환경에서는 소리를 재생할 수 없어요.'}
  }
 }


 const stories5=['미완의 천재','늦게 핀 꽃','돌아온 영웅','라스트 댄스','주장 완장의 무게','제2의 전성기','원클럽맨','잊지 못할 라이벌'];
 function story5(x,b){
  const age=x.sq?.age,tot=b.st.reduce((n,r)=>n+(+r.a||0),0),duel=new Map();
  for(const t of b.games)duel.set(t.o,(duel.get(t.o)||0)+1);
  const rival=[...duel].sort((a,b)=>b[1]-a[1])[0];
  const captain=b.lines.find(t=>/주장/.test(t[1])&&t[2]==='공개 기록');
  const late=age>=26&&b.st.length>1&&b.st.at(-1).a>=15&&b.st.slice(0,-1).every(h=>known5(h.a)&&h.a<10);
  const back=b.lines.some(e=>/작별|방출/.test(e[1])&&e[2]==='이적 자료'&&b.lines.some(t=>t[0]>e[0]&&t[1]==='구단 합류'));
  const active=[age>0&&age<=21&&known5(x.sq.apps)&&x.sq.apps<10,late,back,age>=33||b.lines.some(t=>t[1]==='은퇴'&&t[2]==='공개 기록'),!!captain,!!b.revival,!!(x.y&&x.sq&&b.st.length>=5&&tot>=100&&!b.lines.some(t=>/이적|작별/.test(t[1]))),rival?.[1]>=3];
  const facts=[age+'세 · 시즌 '+x.sq?.apps+'경기','26세 이상 · 보관 시즌 중 첫 15경기 이상','작별 이후 다시 들어온 이적 기록',age>=33?age+'세':'공개 은퇴 기록',captain?.[0]+' 주장 선임','최근 확인 평점 반등','유스부터 보관 시즌 '+tot+'경기 · 전체 경력은 미확인',rival?.[0]+'전 '+rival?.[1]+'회 출전'];
  const cues=['다음 기회까지 자신감을 지킬 수 있을까요?','저를 오래 기다린 분들을 기억해요.','처음 왔을 때와 같은 자리에 앉았어요.','마지막 인사는 어느 경기장에서 할까요?','팀이 흔들릴 때 무슨 말을 해 줘야 할까요?','한동안 잊었던 감각이 돌아온 것 같아요.','어릴 때 사진에도 이 유니폼이 있어요.','다시 만나는 날엔 먼저 인사하고 싶어요.'];
  const opts=['한 번 더 믿고 기다린다','다음 다섯 경기의 과제를 준다','동료와 함께 돌아본다'];
  const history=allStories5(x.id),old=history.filter(v=>v.day<date).at(-1),def=Math.max(0,active.lastIndexOf(true));
  const ix=filter5('Tale',stories5,def),pick=filter5('Reply',opts),recent=b.games[0];
  const replies=['서두르지 않을게요. 제 시간은 이제부터니까요.','경기마다 하나씩 적어 둘게요.','훈련이 끝나면 '+(second?.name||'동료')+'에게 먼저 말을 걸어 볼게요.'];
  const sceneText=(old?'그날 “'+old.values[3]+'”라고 해 주셨죠. ':'')+cues[ix]+' '+replies[pick];
  const own=old?matches100().filter(g=>g.date>old.day).reverse().slice(0,5):[],minutes=own.map(g=>unique(g.members,x.id)?.min).filter(Boolean);
  action('path5',()=>save5('story',x.id+'/'+date,[x.id,ix,pick,opts[pick],sceneText,season],'선수별 가상 이야기를 남겼어요. 같은 날짜에는 한 장면만 보관합니다.'));
  const label=active[ix]?'기록에서 고른 창작 주제 · '+facts[ix]:'가정한 이야기 · 이 선수의 실제 이력으로 확인되지 않았어요.';
  memo.box.창작주제=stories5[ix];memo.box.감독의선택=opts[pick];memo.box.확인근거=active[ix]?facts[ix]:'가정';
  memo.box.이전선택=old?[old.day,stories5[old.values[1]],opts[old.values[2]]]:[];
  const reel=history.slice(-18).map(t=>scene(t.day,'가상 이야기 · '+stories5[t.values[1]],x.name,t.values[4],{visual3:cityModel5(latest)}));
  return wrap5('선수의 다음 장면　·　'+stories5[ix],line(pick5('Tale',stories5.map((t,i)=>t+(active[i]?' · 추천':'')),'인생 이야기',def),pick5('Reply',opts,'감독의 대답'),yes('path5','오늘의 장면 보관','gold'),reel.length?link('film5',reel.length+'장면 재생',reel,'선수의 이야기'):'')+
   strip5(label,x.name+'의 이야기',sceneText)+note('가상 대화 · 선택은 이 수첩에만 남아요. '+(recent?recent.dt+' '+recent.o+'전 '+recent.min+'분 출전.':''))+
   (old?row('직전 선택 이후',own.length+'/5경기',minutes.length?'출전 확인 '+minutes.length+'경기 · '+minutes.reduce((a,b)=>a+b,0)+'분':'출전 자료 대기'):'')+cards(history.slice(-3).reverse(),v=>row(v.day,stories5[v.values[1]],v.values[3]),''),'play',true)
 }
 function allStories5(id){return history('w5story').filter(t=>t.values[0]===id)}
 const kinds5=['영입','방출','유망주 기회','전술 변경','기자회견'];
 function result5(kind,key,dt,label,quote){
  const match=matches100(),pre=match.filter(t=>t.date<dt).slice(0,5),post=match.filter(t=>t.date>dt).reverse().slice(0,5);
  const stat=a=>{const r=summary(a);return 3*r.W+r.D};
  const enough=post.length===5&&pre.length===5,delta=enough?stat(post)-stat(pre):null;
  const seen=post.map(t=>unique(kind===1?t.visitors:t.members,key)).filter(Boolean),mins=seen.reduce((s,t)=>s+t.min,0);
  const ratings=seen.filter(t=>t.rating>0&&t.rating<=10).map(t=>t.rating);
  const count=ratings.length?avg100(ratings):'—',full=key&&post.length===5&&post.every(t=>confirmed(t)&&t.members.length>=11&&t.members.every(p=>known5(p.min))&&new Set(t.members.map(x=>x.id)).size===t.members.length);
  const transfer=kind===0||kind===2;
  const grade=transfer?(full?mins>=270?'출전 정착':mins<90?'기회 부족':'교체 활용':'평가 대기'):kind===1?(seen.length?'상대로 재회':'이후 소속 성적 미확인'):delta==null?'5경기 대기':delta>0?'성적 상승':delta<0?'성적 하락':'같은 성적';
  const points=transfer?(full?mins/30:null):delta==null?null:Math.abs(delta);
  return {kind,key,dt,label,quote,pre,post,grade,points,delta,mins,rate:count,mark:seen.length?'확인 '+seen.length+'경기 '+mins+'분 · 평점 '+count:transfer&&!full?'출전 자료 대기':kind===1?'이후 상대 출전 미확인':kind===0||kind===2?'확인 0분':quote}
 }
 function moves5(){
  const rows=[];
  for(const [kind,items] of [[0,m.arrive],[1,m.away]])for(const t of items.slice(0,80)){
   const key=X.pid(t);rows.push(result5(kind,key,day(t.date),t.name||t.player,kind?'이후 상대팀 보고서':'이적 내역'))
  }
  for(const t of history('w5decision')){
   const [k,dt,id,name,txt]=t.values;
   if(!rows.some(x=>id&&x.key===id&&x.kind===+k&&x.dt===dt))rows.push(result5(+k,id,dt,name,txt))
  }
  return rows.sort((a,b)=>b.dt.localeCompare(a.dt))
 }
 function look5(){
  const avail=matches100().slice(0,100),dates=[...new Set([date,...avail.map(t=>t.date)])];
  const k=filter5('Decision',kinds5),dt=dates[filter5('When',dates)],actor=k<=2?first:null;
  const subject=['영입 확인','작별 확인','유스 기회','전술 변경','회견 발언'][k];
  const label=actor?.name||subject;
  action('decide5',()=>{
   if(k<=2&&!actor)return info('기록을 연결할 선수를 먼저 선택해 주세요.');
   const short=read('Decision5')||subject;
   save5('decision',[dt,k,actor?.id||'-'].join('/'),[k,dt,actor?.id||'',label,short,season],'감독이 표시한 결정을 남겼어요.')
  });
  const rows=moves5(),plans=all4('answer').slice(-25).map(t=>result5(4,'',t.day,'가상 회견',t.values[1]));
  const a=[...rows,...plans].sort((a,b)=>b.dt.localeCompare(a.dt)),at=filter5('Review',a),selected=a[at];
  const score=a=>a.length?form(a)+' · '+summary(a).gf+'득점 '+summary(a).ga+'실점':'대기';
  const table=[...a].filter(t=>t.points!=null).sort((a,b)=>b.points-a.points||b.dt.localeCompare(a.dt));
  const best=table.filter(r=>r.kind===0),last=best.at(-1);
  const display=t=>row(t.dt,kinds5[t.kind]+' · '+t.label,t.grade,t.mark||t.quote);
  if(memo.box)memo.box.이적검토=rows.filter(r=>r.kind<=1&&['이적 내역','이후 상대팀 보고서'].includes(r.quote)).slice(0,6).map(t=>[t.label,t.dt,kinds5[t.kind],t.grade,t.mark]);
  if(memo.box)memo.box.결정검토=selected?{구분:kinds5[selected.kind],날짜:selected.dt,공식전전:score(selected.pre),공식전후:score(selected.post),인과관계:'미확인'}:null;
  return wrap5('결정 이후 다섯 경기　·　'+a.length+'건',line(pick5('Decision',kinds5,'결정 유형'),pick5('When',dates,'기준일'),first?person('A',first.id,'대상 선수'):'',textField('당시 생각','Decision5','',80),yes('decide5','결정 기록','gold'))+
   note('경기 날짜는 그날을 제외하고 직전·직후 공식전 5경기씩 비교해요. 감독이 직접 표시한 결정은 게임에 반영되지 않습니다.')+
   (selected?line(pick5('Review',a.map(t=>[t.dt,kinds5[t.kind],t.label].join(' · ')),'결정 선택'))+strip5(kinds5[selected.kind]+' · '+selected.dt,selected.label,join5([selected.quote,selected.grade,selected.mark===selected.quote?'':selected.mark]))+
   grid(...[selected.pre,selected.post].map((rows,i)=>block((i?'이후':'이전')+' '+rows.length+'경기',desc(score(rows))+cards(rows,x=>row(x.date,gameTitle(x),x.a||'전형 미상'))))):empty('이적 자료나 직접 남긴 결정을 기다립니다.'))+
   line(metric('출전 분 최다 영입',best[0]?.label||'평가 대기',best[0]?.mark||''),metric('아쉬운 영입',last?.grade==='기회 부족'?last.label:'판단 보류','5경기 합계 90분 미만'))+
   block('결정 TOP 10',cards(table.slice(0,10),display,'비교 가능한 결정이 쌓이면 열립니다.')+note('영입·유스는 이후 확인된 30분당 1점, 그 외에는 전후 승 3·무 1 환산점의 절대 차이순입니다. 인과관계나 이적 후 타 구단 성적을 추정하지 않아요.'))+
   (plans.length?block('회견 다시 읽기',cards(plans.slice(-3).reverse(),x=>row(x.dt,x.quote,x.grade))):''),'review',true)
 }
 const channels5=['구단 공식 방송','지역지','전국 스포츠지','팬 게시판','라디오','전술 분석실','이적시장 특집','시즌 다큐'];
 function media5(){
  const c=filter5('Channel',channels5),x=debate4(),t=m.next[0],r=matches100()[0],v=all4('answer').at(-1),a=m.games.slice(0,5);
  const b=[['구단 소식',last,t?day(t.date)+' '+t.opp+'전 준비':'다음 대진 대기'],
  ['우리 동네의 주말',theme.ground+'에서 본 이번 시즌',form(m.games.filter(t=>t.home===true)),latest.shops+' 주변의 이야기 · 가상 풍경'],
  ['전국판',join5([d.division,d.status?.position?d.status.position+'위':'',season]),stats4(m.games)],
  ['광장 인기 글 · 창작',...x.quotes.slice(0,4)],
  ['경기장 가는 길 · 가상 방송','진행자　'+club+'의 최근 성적은 '+form(a)+'입니다.','해설　'+(a.length?'다섯 경기 이내 '+summary(a).gf+'골을 넣었습니다.':'첫 경기를 기다립니다.'),'청취자　'+x.quotes[0]],
  ['경기 보고서',r?gameTitle(r):'공식전 대기',r?.a?'우리 전형 '+r.a+' · 상대 '+(r.b||'미확인'):'전형 기록 대기','최근 실점 '+summary(a).ga+'골 · '+a.length+'경기'],
  ['시즌 이적 동향','영입 '+m.arrive.length+'명 · 작별 '+m.away.length+'명',...moves5().filter(e=>e.kind<2).slice(0,4).map(t=>t.label+' · '+t.grade)],
  ['올해의 발자취',...allYears.slice(-8).map(h=>join5([h.s,h.div,h.labels.join(' · ')||'시즌 기록']))]][c];
  const comment=['기대되는 점을 묻는다','다른 의견을 낸다','기록을 확인한다'],i=filter5('Call',comment),line5=[t?'다음 '+t.opp+'전에서 무엇부터 볼까요?':'다음 대진을 기다립니다.','다른 관점도 있죠. '+x.quotes[1],stats4(a)][i];
  const show=channels5[c],output=[...b.slice(1),'청취자　'+comment[i],'진행자　'+line5];
  action('onair5',()=>save5('voice',date+'/'+c,[c,i,show,line5],'오늘의 방송에 참여했어요.'));
  action('text5',()=>download100([show+' · 가상 편집',b[0],...output].join('\n'),'Studio-'+date+'.txt','text/plain;charset=utf-8'));
  const segments=output.map((s,j)=>scene(date,show+' · 가상 편집',b[0],s,{visual3:shot(latest,j%5)}));
  if(memo.box)memo.box.방송={매체:show,방식:comment[i],창작:true};
  return wrap5('미디어 센터　·　'+show,line(pick5('Channel',channels5,'매체'),link('show5','방송 재생',segments,show),yes('text5','대본 저장'))+
   strip5(show+'　/　가상 편집',b[0],b.slice(1).join('　'))+line(pick5('Call',comment,'방송에 참여하기'),yes('onair5','참여 남기기'))+note('진행자　'+line5)+
   (v?row('최근 가상 회견',v.values[1],v.values[2]):'')+cards(history('w5voice').filter(t=>t.values[0]==c).slice(-3),t=>row(t.day,comment[t.values[1]],t.values[3]),''),'media',true)
 }


 function close5(){
  return m.sq.flatMap(q=>[['출전',q.apps,10],['득점',q.goals,5],['도움',q.assists,5]].filter(([k,n,step])=>Number.isInteger(n)&&n>0&&n%step===step-1).map(([k,n,step])=>[q.name,k,n+1])).slice(0,6)
 }
 function ticket5(v,derby,final){
  const key=JSON.stringify([day(v.date),v.opp,v.comp||'',v.home]),code=hash200(key).toString(36).toUpperCase(),label=final?'결승전':derby?'더비 매치':'공식전';
  const side=v.home===true?'홈':v.home===false?'원정':'장소 미정',tone=['#123245','#382144','#173e36','#1b2442'][hash200(key)%4];
  action('pass5',()=>{
   const cn=document.createElement('canvas');cn.width=1280;cn.height=512;
   const q=cn.getContext('2d');q.fillStyle=tone;q.fillRect(0,0,1280,512);q.fillStyle=theme.kit;q.fillRect(0,0,32,512);q.fillRect(953,0,327,512);
   q.fillStyle='#ffffff1c';for(let i=0;i<10;i++)q.fillRect(1050+i*25,0,11,512);
   q.fillStyle='#fff2cd';for(let i=0;i<60;i++)q.fillRect(1010+i*3.5,340,1+hash200(code+i)%3,73);
   function glyph(s,x,y,n,w){q.fillStyle='#fff8e9';q.font='bold '+n+'px system-ui';q.fillText(s,x,y,w)}
   glyph(label+'   /   '+side+'     ·     '+(v.comp||'대회 대기'),84,92,34,795);glyph(club,83,212,78,810);glyph('VS   '+v.opp,84,322,67,811);
   glyph(day(v.date)+'      '+(v.res?v.gf+' – '+v.ga:'킥오프 전'),84,438,38,800);glyph('기념 티켓',1000,116,42,235);glyph(code,1000,245,43,220);glyph('입장용이 아닙니다',1006,455,22,225);
   const a=document.createElement('a');a.download='Match-'+day(v.date)+'-'+code+'.png';a.href=cn.toDataURL('image/png');a.click();return false
  });
  return '<div class="pass5" style="--kit5:'+theme.kit+';--paper5:'+tone+'"><div><small>'+esc([label,day(v.date),v.comp,side].filter(Boolean).join('　·　'))+'</small><h2>'+esc(club)+' <span>'+(v.res?v.gf+' – '+v.ga:'vs')+'</span> '+esc(v.opp)+'</h2></div><div><b>'+code+'</b>'+yes('pass5','티켓 PNG')+'</div></div>'
 }
 function day5(target){
  const past=m.all.filter(x=>x.date<day(target.date)&&x.opp===target.opp),lastFive=m.all.filter(t=>t.date<day(target.date)).slice(0,5);
  const mark=recall5('rival','club')[0],derby=mark===target.opp;
  const stages=[target.round,target.stage,target.comp].filter(x=>typeof x==='string').map(x=>x.trim());
  const final=stages.some(v=>/(?:^|[\s·/])(?:결승전?|final)$/i.test(v))&&!stages.some(v=>/준결승|semi.?final|quarter/i.test(v));
  const opening=[...new Set([club,target.opp])].map((n,i)=>scene(day(target.date),final?'결승을 여는 밤':'킥오프 전',n,i?'원정 버스가 들어옵니다.':'관중석을 물들이는 구단의 색',{visual3:{...shot(latest,i?3:1),matchDay:1,open:true,zoom:1.64,focus:i?[0,2]:[0,0]}}));
  opening.push(scene(day(target.date),derby?'더비의 함성':'킥오프',club+' × '+target.opp,target.comp||'',{visual3:{...shot(latest,4),zoom:2.2,derby,open:true}}));
  if(view){view.derby=derby;if(derby)view.open=true;view.exterior=styleIndex5();if(final)view.hour=4}
  action('derby5',()=>{if(derby)settings100(h=>h.entries=h.entries.filter(t=>t.k!=='w5rival'),'더비 지정을 해제했어요.');else save5('rival','club',[target.opp],'이번 상대를 더비로 지정했어요.')});
  const summary5=summary(lastFive),n=lastFive.length?Math.max(1,Math.ceil(summary5.gf/lastFive.length)):1;
  const guide=[n,past[0]?.gf??0,past[0]?.ga??0],key=JSON.stringify([day(target.date),target.opp,target.comp||'',target.home??null]);
  const pre=history('w5watch').find(t=>t.id===key||t.id===JSON.stringify([day(target.date),target.opp,target.comp||'',null])),ready=!!target.res;
  action('watch5',()=>{if(!ready&&!pre)save5('watch',key,[day(target.date),target.opp,target.comp||'',...guide],'관전 포인트를 고정했어요. 같은 경기의 결과가 들어오면 대조합니다.')});
  const marks=pre?pre.values.slice(3).map(Number):guide;
  const goals=['최근 득점 기준 '+marks[0]+'골 이상','무실점으로 마무리',past.length||pre&&marks[1]+marks[2]!==0?'직전 맞대결 득실차 '+(marks[1]-marks[2])+' 초과':'승리하기'];
  const success=[target.gf>=marks[0],target.ga===0,target.gf-target.ga>marks[1]-marks[2]];
  if(memo.box)memo.box.관전포인트=goals.map((q,i)=>[q,ready?success[i]?'달성':'미달':'경기 전']);
  const near=close5();
  const archived=history('w5watch').slice(-12).reverse().map(t=>{const [dt,o,c,n,f,a]=t.values;
    const game=m.all.filter(r=>r.date===dt&&r.opp===o&&r.comp===c&&(t.id===JSON.stringify([dt,o,c,r.home??null])||t.id===JSON.stringify([dt,o,c,null])));
    const v=game.length===1?game[0]:null;return [dt,o,v?gameTitle(v):'경기 결과 대기',v?[v.gf>=+n,!v.ga,v.gf-v.ga>f-a].map((s,i)=>(i+1)+(s?' 성공':' 미달')).join(' · '):'']});
  return ticket5(target,derby,final)+line(yes('derby5',derby?'더비 해제':'더비 지정'),link('intro5',final?'결승 오프닝':'오프닝 재생',opening,'경기장의 하루'),ready?'':pre?note('관전 포인트 보관됨'):yes('watch5','관전 포인트 고정','gold'))+
   '<div class="points5">'+goals.map((e,i)=>'<article><small>0'+(i+1)+'　'+(ready?success[i]?'달성':'미달':'관전 포인트')+'</small><b>'+esc(e)+'</b></article>').join('')+'</div>'+
   (ready&&!pre?note('기준을 미리 저장하지 않아 경기 전 기록으로 복원한 비교입니다.'):'')+
   (near.length?'<div class="near5">'+near.map(([who,k,v])=>'<span>'+esc(who)+' · 시즌 '+k+' '+v+'까지 1</span>').join('')+'</div>':'')+
   (archived.length?wrap5('고정한 경기와 결과',archived.map(t=>row(...t)).join(''),'fixture',true):'')
 }
 const styles5=['시즌 테마','초광폭','두 화면','미니멀','야간'];
 function layout5(){return filter5('Layout',styles5,+(recall5('ink','home')[0]||0))}
 function ink5(){
  const k=layout5(),q=first?.sq||{},b=second?.sq||{},last=m.games[0];
  const split=()=>grid(block('경기 분석',last?row(gameTitle(last),last.comp,last.date)+graph4()+tab('tactic4','전술 분석'):empty('첫 경기 대기')),block('선수 비교',first&&second?line(person('A',first.id,'왼쪽 선수'),person('B',second.id,'오른쪽 선수',first.id))+row('기록',first.name,second.name)+[['출전','apps'],['득점','goals'],['도움','assists'],['평점','rating']].map(([t,x])=>row(t,q[x]??(x==='rating'?q.avg:null),b[x]??(x==='rating'?b.avg:null))).join('')+tab('life4','선수 페이지'):empty('두 선수의 기록 대기')));
  const pronoun=q.name?join5([q.pos,q.apps!=null?q.apps+'경기':'',q.goals!=null?q.goals+'골':'',q.assists!=null?q.assists+'도움':'']):'보관한 선수';
  action('layout5',()=>save5('ink','home',[k],'먹빛 화면 배치를 저장했습니다.'));
  return line(pick5('Layout',styles5,'화면 스타일',+(recall5('ink','home')[0]||0)),yes('layout5','배치 저장'),first?person('A',first.id,'헤드라인 선수'):'',tab('life4','선수 페이지'))+
   (k===3?'':'<div class="headline5"><div><small>'+esc(season+'　/　'+(d.division||club))+'</small><h2>'+esc(first?.name||club)+'</h2><p>'+esc(first?pronoun:'선수단을 기다립니다.')+'</p></div>'+(first?mini4?jersey4(first):realFace(first)||jersey4(first):'')+'</div>')+
   wrap5('경기 분석과 선수 비교',split(),'split'+k,k===2||k===1)
 }
 function boards5(){
  const home=m.games.filter(t=>t.home===true),away=m.games.filter(t=>t.home===false),r=m.next[0],dup=m.sq.filter(t=>X.pid(t));
  const chart=(list,s,k)=>cards(list.filter(t=>known5(t[s])).sort((a,b)=>b[s]-a[s]).slice(0,5),t=>row(t.name,t[s]+k));
  const performance=gs=>gs.length?desc(form(gs))+row('득점',summary(gs).gf,'실점',summary(gs).ga):empty('일정 대기');
  return [()=>performance(home),()=>performance(away),()=>chart([...dup],'goals','골'),()=>chart([...dup],'assists','도움'),()=>chart([...dup],'apps','경기'),
    ()=>cards(m.cups.slice(-5),v=>row(v.s,v.n))+tab('museum4'),()=>cards(m.next.slice(0,4),v=>row(day(v.date),v.opp,v.comp)),()=>cards(m.arrive.slice(0,4),v=>row(v.name||v.player,v.date))+tab('boss4','결정 평가'),
    ()=>cards(m.away.slice(0,4),v=>row(v.name||v.player,v.date)),()=>cards([...m.pupils.values()].slice(0,5),v=>row(v.name,v.cohort))+tab('academy3'),
    ()=>cards(m.exp.slice(0,5),v=>row(v.name,day(v.contract))),()=>cards(m.health.slice(0,5),v=>row(v.name,v.injury||'부상 표시')),()=>cards(close5(),v=>row(v[0],v[1],v[2]+'까지 1')),
    ()=>r?performance(m.all.filter(t=>t.opp===r.opp)):empty('다음 상대 대기'),()=>cards(all4('answer').slice(-3),t=>row(t.day,t.values[1]))+tab('press4'),
    ()=>cards(moves5().slice(0,3),t=>row(t.label,t.grade))+tab('boss4','더 보기'),()=>cards(allYears.slice(-4),h=>row(h.s,h.div,h.rank?h.rank+'위':'—'))+tab('finale')]
 }


 function epochs5(){
  const groups=[];
  for(const y of allYears){
   const label=y.labels.includes('강등')?'재정비':y.t.length?'우승':y.labels.includes('승격')?'도약':y.div||'출발';
   const prev=groups.at(-1);
   if(prev&&prev.kind===label&&year5(prev.end)+1===year5(y)){prev.end=y;prev.total+=y.t.length;prev.n++}
   else groups.push({kind:label,start:y,end:y,total:y.t.length,n:1})
  }
  return groups.map(t=>[t.start.s+(t.n>1?' — '+t.end.s:''),t.kind==='우승'&&t.n>1?'연속 우승 왕조':t.kind,t.n+'시즌',t.total?'트로피 '+t.total+'개':''])
 }
 function jersey5(y,i){
  const saved=recall5('ground',y.s),kit=saved[1]||(/^#[a-f\d]{6}$/i.test(y.col||'')?y.col:theme.kit);
  return '<figure>'+kit3(+(saved[3]??i%4),kit,saved[2]||theme.trim).replaceAll('jersey3','kit5x'+i)+'<figcaption>'+esc(y.s)+'<small>'+(saved.length?'감독 보관':'테마 재구성')+'</small></figcaption></figure>'
 }
 function timeline5(){
  return allYears.map(y=>{
   const games=m.all.filter(t=>t.season===y.s),pl=recall5('lead',y.s);
   return [y.s,join5([y.div,y.rank?y.rank+'위':'',y.labels.join(' · ')]),games.length?stats4(games):y.gp?y.gp+'경기':'경기 자료 대기',y.t.join(' · '),pl.length?'감독 입력 · '+pl[1]+' / 주장 '+(pl[2]||'미지정'):'']
  })
 }
 function hall5(){
  const idx=filter5('History',allYears,allYears.length-1),h=allYears[idx],q=recall5('lead',h.s);
  const retired=history('w5lead').map(t=>t.values).sort((a,b)=>a[0].localeCompare(b[0]));
  const leaders=roster.flatMap(t=>life20(t).filter(x=>x.who==='공개 기록'&&/주장/.test(x.tag)).map(v=>[v.date,t.name,v.tag])).sort((a,b)=>a[0].localeCompare(b[0]));
  const academy=[...m.pupils.values()].map(x=>[x.cohort||'기수 미상',x.name,m.past(x.firstApp)?day(x.firstApp)+' 데뷔':'기록 대기',m.past(x.firstGoal)?day(x.firstGoal)+' 첫 골':'']).sort((a,b)=>a[0].localeCompare(b[0]));
  const family=all4('chapter').filter(t=>t.values[3]).map(t=>[t.day,t.values[5],who(t.values[3])?.name||'기록 대기','가상 멘토']);
  const market=moves5().filter(t=>t.kind<2).map(t=>[t.dt,kinds5[t.kind],t.label,t.grade,t.mark]);
  const xi=best200(true),events=timeline5(),eras=epochs5();
  const common=(a)=>cards(a,t=>row(...t));
  const list5=roster.filter(t=>t.leg||hall.some(v=>v.r===t.id)||all4('exhibit').some(v=>v.values[0]===t.id));
  const hero=list5[filter5('Legend',list5)]||first,career=hero?past4(hero):null;
  const clues=career?career.st.map(t=>[t.s,t.a!=null?t.a+'경기':'',t.g!=null?t.g+'골':'',t.r??'']):[];
  const medals=all4('exhibit').filter(t=>t.values[0]===hero?.id).map(t=>[t.day,t.values[2],t.values[3]]);
  const legend=hero?join5([hero.name,hero.leg?.apps!=null?'통산 '+hero.leg.apps+'경기':'',hero.leg?.goals!=null?hero.leg.goals+'골':'']):'선수 기록 대기';
  const kits='<div class="kits5">'+allYears.map(jersey5).join('')+'</div>';
  const blockList=[['시즌 연표',events.map(t=>t.slice(0,4))],['구단의 시대',eras],['역대 베스트 XI',xi],['공개 주장 선임 기록',leaders],['유스의 발자취',academy],['이적과 이후 기록',market],['개인 전시실　'+legend,clues]];
  action('lead5',()=>{const boss=read('LeadName5'),captain=read('Captain5');if(!boss)return info('감독 이름을 적어 주세요.');save5('lead',h.s,[h.s,boss,captain,'감독 입력'],'선택한 시즌의 계보를 기록했어요.')});
  action('shared5',()=>{download100(archive5(blockList,kits,h),'Museum-'+date+'.html','text/html;charset=utf-8');return false});
  action('print5',()=>{
   const iframe=document.createElement('iframe');iframe.title='구단 역사책 인쇄';iframe.style.cssText='position:absolute;left:-4000px;width:1080px;height:1300px;border:0';
   iframe.onload=()=>{try{iframe.contentWindow.focus();iframe.contentWindow.print()}catch(_){info('박물관 HTML을 열고 인쇄에서 PDF를 선택하세요.')}};
   iframe.srcdoc=archive5(blockList,kits,h);$('.app3').append(iframe);X.cleanup200(()=>iframe.remove());return false
  });
  const museum=strip5('구단 역사관 · '+allYears.length+'시즌',club+'의 기억',h.s+'　'+h.shops,line(yes('shared5','박물관 HTML','gold'),yes('print5','역사책 인쇄 · PDF')))+
   note('공유본에는 구단과 선수 이름, 공개 기록, 선택한 시즌 모형과 유니폼 재구성이 들어갑니다. 직접 쓴 계보·면담·사진·AI 대화는 제외합니다. PDF는 인쇄 창에서 PDF로 저장하세요.')+
   line(pick5('History',allYears.map(x=>x.s),'역사관 시즌',allYears.length-1),tab('golden','베스트 XI 편집'),tab('finale','커리어 영화'))+
   models5([h])+wrap5('시대별 성적과 유니폼',common(eras)+kits,'eras',true)+
   wrap5('역대 베스트 XI',common(xi)+note('보관 시즌의 포지션별 출전, 득점, 도움, 평점으로 선발합니다. 자료가 없는 자리는 비워 둡니다.'),'eleven')+
   wrap5('역대 감독과 주장',line(textField('감독','LeadName5',q[1]||(h.s===season?d.manager:''),60),textField('주장','Captain5',q[2],60),yes('lead5','선택 시즌 계보 기록'))+common(retired)+common(leaders),'leaders')+
   wrap5('영입과 작별',common(market)+note('이적 이후 공식전 5경기 기준 · 구단 밖 성적은 추정하지 않습니다.'),'transfers')+
   wrap5('유스 계보와 멘토',common(academy)+common(family),'family')+
   wrap5('개인 전시실　·　'+legend,(list5.length?line(pick5('Legend',list5.map(x=>x.name+' · '+x.id),'전시 선수')):'')+common(clues)+common(medals),'star',true);
  return museum
 }
 function archive5(sections,kits,h){
  const c=document.createElement('canvas');c.width=864;c.height=422;district3(c,cityModel5(h));
  const entries=sections.map(([title,list],i)=>'<section id="s'+i+'"><h2>'+esc(title)+'</h2>'+(list.length?list.map(t=>'<article>'+t.map(k=>'<span>'+esc(k??'')+'</span>').join('')+'</article>').join(''):'<p>확인된 기록이 없습니다.</p>')+'</section>').join('');
  return '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'"><title>'+esc(club)+' · 구단 역사관</title><style>'+
   'body{margin:0 auto;max-width:980px;background:#f6f1e7;color:#172637;font:16px/1.6 system-ui;padding:4vw}h1{font-size:clamp(32px,7vw,70px);line-height:1.1;margin:.5em 0}small{display:block;color:#625448}header{padding:2em 0}img{width:100%;border-radius:9px}article{display:flex;gap:1em;border-top:1px solid #cec4b2;padding:.6em 0;break-inside:avoid}article span{flex:1;word-break:keep-all;overflow-wrap:anywhere}article span:empty{display:none}article span:first-child{font-weight:bold}h2{color:#893d31;border-top:3px solid;padding-top:.55em;break-after:avoid}a{color:#1c4955;display:inline-block;padding:6px}figure{margin:0;break-inside:avoid;text-align:center}.kits5{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:1em}@media(max-width:600px){article{display:grid;grid-template-columns:repeat(2,1fr)}}@page{size:A4;margin:16mm}@media print{nav{display:none}body{padding:0;background:white;font-size:10pt}header{break-inside:avoid}img{max-height:290px;object-fit:contain}section{margin-top:1.2em}h1{font-size:30pt}}'+
   '</style><header><small>구단 역사관　/　'+esc(date)+' 기준</small><h1>'+esc(club)+'</h1><p>'+esc(h.s)+'　·　가상 도시 모형</p><img alt="구장과 도시" src="'+c.toDataURL('image/png')+'"></header><nav>'+sections.map(([t],i)=>'<a href="#s'+i+'">'+esc(t)+'</a>').join('')+'</nav>'+entries+'<h2>시즌 유니폼</h2>'+kits+'<footer>야고비 월드　·　보관한 공개 기록 범위에서 구성했습니다. 베스트 XI와 이적 평가는 기록에 따른 해석입니다.</footer></html>'
 }
 function legacy5(){
  const rows=timeline5(),year=allYears[0],lead=first,ending=item('ending','career');
  const cast=lead?allStories5(lead.id):[],frames=[];
  for(const [i,h] of allYears.entries()){
   const sceneTitle=h.t.length?h.t.join(' · '):h.labels.join(' · ')||(i===0?'모든 것이 시작된 날':'다시 쓰는 한 시즌');
   const model=cityModel5(h);
   frames.push(scene(h.s,'구단의 역사',sceneTitle,join5([rows[i][1],rows[i][2]]),{visual3:model}));
   const captain=recall5('lead',h.s);if(captain[2])frames.push(scene(h.s,'감독이 기록한 주장',captain[2],captain[1]+' 감독',{visual3:{...model,zoom:2.1}}));
   const talk=cast.filter(t=>t.values[5]===h.s).at(-1);
   if(talk)frames.push(scene(talk.day,'창작 회상 · '+stories5[talk.values[1]],lead.name,talk.values[4],{visual3:{...model,focus:[-3,0],zoom:1.9}}))
  }
  const last=m.all.find(t=>t.home===true),current=cityModel5(latest);
  if(last)frames.push(scene(last.date,'기록상 마지막 홈경기',gameTitle(last),last.comp,{visual3:{...current,open:true,zoom:2.4}}));
  if(ending.length){
   frames.push(scene(ending[0],'가상 은퇴 헌정',ending[1],theme.ground+'에서 보내는 마지막 인사',{visual3:{...current,hour:3,monument:true,focus:[0,3],zoom:2.1}}));
   frames.push(scene(ending[0],'가상 헌정 · 서포터즈','우리가 함께한 '+allYears.length+'시즌','이 도시의 다음 경기도, 당신의 첫날에서 시작됩니다.',{visual3:{...current,hour:4,festival:true}}))
  }
  frames.push(scene(date,'제작진',club,roster.slice(0,8).map(x=>x.name).join(' · ')||'서포터즈',{visual3:current,credits:true}));
  const chap=rows.map((r,i)=>'<section><h2>'+esc(r[0])+'</h2><p>'+esc(join5(r.slice(1)))+'</p>'+(allYears[i].t.length?'<p>그해 우리는 '+esc(allYears[i].t.join(' · '))+' 우승을 기록했다.</p>':'')+'</section>').join('');
  const doc='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>나의 감독 생활</title><style>body{background:#fbf7ed;color:#202939;font:17px/1.8 serif;max-width:680px;margin:auto;padding:6vw}header{border-bottom:4px double;padding:2em 0}h2{color:#823447}section{break-inside:avoid;border-bottom:1px solid #dccfb5}p{overflow-wrap:anywhere}</style><header>감독의 자서전　/　개인 보관용<h1>'+esc(club)+'</h1>'+esc(year.s+' — '+latest.s)+'</header>'+chap+'<h2>내가 고른 장면들</h2>'+frames.filter(f=>!f.credits).map(f=>'<p><b>'+esc(f.date+'　'+f.tag)+'</b><br>'+esc(f.title)+'　'+esc(f.body)+'</p>').join('')+'</html>';
  action('book5',()=>{download100(doc,'My-seasons-'+date+'.html','text/html;charset=utf-8');return false});
  return strip5('커리어 영화　/　'+year.s+' — '+latest.s,allYears.length+'시즌, 이 도시에 남긴 것',ending.length?'가상 은퇴 헌정 포함':'은퇴식을 선택하면 마지막 헌정 장면을 더합니다.',line(link('legacy5','커리어 영화 재생',frames,'이 도시에 남긴 것'),yes('book5','개인 자서전 HTML')))+note('개인 자서전에는 직접 쓴 계보와 가상 대사가 포함됩니다. 공개용 파일은 기념관에서 만드세요.')+wrap5('구단 역사 연표',rows.map(t=>row(...t)).join(''),'history',true)
 }
 function extra5(){
  return ({boss4:look5,press4:media5,tv3:media5,museum4:hall5})[mode]?.()||''
 }


 
// Living World. This index is discarded when the current page is replaced.
// Never join a player by display name, or a match by opponent alone.
const key6=X.pid, facts6={}, pure6=()=>structuredClone(facts6);
const validCount6=v=>Number.isSafeInteger(v)&&v>=0&&v<100000?v:null;
const shown6=(n,s)=>validCount6(n)==null?'':n+s;
const score6=r=>r.opp+' '+r.gf+'–'+r.ga;
const empty6='확인할 기록이 더 필요해요.';
const elements6=(xs,fn)=>xs.map(fn).join('');
const day6=x=>day(x.date);
const fmt6=x=>join5([shown6(x.apps,'경기'),shown6(x.goals,'골'),shown6(x.assists,'도움')]);
const heading6=(tag,title,copy,buttons='',cl='')=>'<div class="lead6 '+cl+'"><div><small>'+esc(tag)+'</small><h2>'+esc(title)+'</h2><p>'+esc(copy)+'</p></div>'+buttons+'</div>';
const card6=(tag,title,body,buttons='')=>'<article class="tile6"><small>'+esc(tag)+'</small><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p>'+buttons+'</article>';
const rail6=(...a)=>'<div class="rail6">'+a.join('')+'</div>';
const posts6=a=>'<ol class="events6">'+a.map(([k,t,x])=>'<li><time>'+esc(k)+'</time><div><b>'+esc(t)+'</b><small>'+esc(x)+'</small></div></li>').join('')+'</ol>';
function store6(t,id,values){record('w6'+t,id,values,'구단 기록에 보관했어요.')}
const marks6=history('w6track'),way6=history('w6mark');
let built6;
function living6(){
 if(built6)return built6;
 const reports=matches100(),base=new Map(),duels=new Map(),current=m.next[0];
 const person=(id,n)=>{
  if(!id||!n&&!base.has(id))return;
  if(!base.has(id))base.set(id,{id,n,old:[],ours:[],visits:[],moves:[],checks:[],saved:[],joined:[],seen:[],obs:[],pupil:m.pupils.get(id)});
  return base.get(id)
 };
 for(const r of roster)person(r.id,r.name);
 for(const a of allYears)for(const row of a.r||[])if(key6({id:row[0]}))person(String(row[0]),row[1])?.old.push(a.s);
 for(const a of p.world.seasons)for(const o of a.observed6||[]){
  const q=person(o.id,o.name);if(!q)continue;q.obs.push({...o,s:a.s});if(a.leave.includes(o.id)&&!q.old.includes(a.s))q.old.push(a.s)
 }
 for(const e of marks6){
  const [id,n,type,team,s,at,apps,g,a,src]=e.values;
  person(id,n)?.saved.push({id,n,type,team,s,at,apps,goals:g,assists:a,src})
 }
 for(const x of m.away)person(key6(x),x.player||x.name)?.moves.push([day6(x),x.to||x.club||'']);
 for(const x of m.arrive)person(key6(x),x.player||x.name)?.joined.push(day6(x));
 for(const x of m.pool){
  const id=key6(x);
  if(!id||m.conflicts6.has(id))continue;
  person(id,x.name)?.checks.push(x)
 }
 for(const t of history('w5decision')){
  const [k,at,id,n]=t.values;
  if(k==='1'&&key6({id}))person(id,n)?.seen.push([at,'감독의 작별 기록'])
 }
 const count=a=>{const res=new Map();for(const e of a||[])res.set(e.id,(res.get(e.id)||0)+1);return res};
 for(const x of reports.slice().reverse()){
  if(!duels.has(x.opp))duels.set(x.opp,[]);
  duels.get(x.opp).push(x);
  const a=count(x.members),b=count(x.visitors);
  for(const t of x.members||[])if(t.min>0&&a.get(t.id)===1&&!b.has(t.id))person(t.id,t.n)?.ours.push({x,t});
  for(const t of x.visitors||[])if(t.min>0&&b.get(t.id)===1&&!a.has(t.id)){
   const q=base.get(t.id);
   if(q)q.visits.push({x,t})
  }
 }
 const ties=[],alumni=[],list=[];
 for(const q of base.values()){
  q.saved.sort((a,b)=>a.at.localeCompare(b.at));
  q.moves.sort((a,b)=>a[0].localeCompare(b[0]));
  const y=q.pupil,lastExit=q.moves.at(-1),sc=q.checks.length===1?q.checks[0]:null;
  const oldDates=[q.ours[0]?.x.date,lastExit?.[0],y&&day(y.firstApp),...q.saved.filter(z=>z.type==='작별').map(z=>z.at)].filter(Boolean).sort();
  q.confirmed=q.visits.filter(v=>oldDates.some(at=>at<v.x.date)||q.old.some(s=>/^\d{4}/.test(s)&&/^\d{4}/.test(v.x.season)&&+s.slice(0,4)<+v.x.season.slice(0,4)));
  const lastSeen=q.visits.at(-1);
  q.follow=!!(y||q.obs.length||q.seen.length||q.moves.length||q.confirmed.length||q.saved.length);
  q.traces=[...q.obs.map(z=>[z.date,z.team,'시즌 앨범']),...q.saved.map(z=>[z.at,z.team,z.src]),...q.moves.map(([a,n])=>[a,n,'이적']),...[sc&&[day6(sc)||date,sc.club,'스카우트'],lastSeen&&[lastSeen.x.date,lastSeen.x.opp,'상대 출전'],q.ours.length&&[q.ours.at(-1).x.date,club,'우리 팀 출전'],...q.joined.map(at=>[at,club,'합류'])].filter(Boolean)].filter(t=>t[1]).sort((a,b)=>b[0].localeCompare(a[0]));
  const newest=q.traces[0];
  q.out=m.players.get(q.id)?.sq?null:newest?.[1]!==club&&!q.traces.some(t=>t[0]===newest?.[0]&&t[1]!==newest?.[1])?newest:null;
  q.sc=sc;
  const seen=q.out&&current&&q.out[1]===current.opp&&!!(oldDates.length||q.old.length);
  if(q.confirmed.length||seen)ties.push({q,seen,visit:q.confirmed.at(-1)});
  if(q.follow)alumni.push(q);
  if(q.follow||sc)list.push(q)
 }
 ties.sort((a,b)=>Number(!!b.seen)-Number(!!a.seen)||(b.visit?.x.date||'').localeCompare(a.visit?.x.date||''));
 const rivals=[...duels].map(([n,a])=>{
  const finals=a.filter(x=>/(?:결승(?!전? 진출)|\bfinal\b)/i.test(x.comp)&&!/(?:준결승|semi|quarter|round of)/i.test(x.comp)),close=a.filter(x=>Math.abs(x.ga-x.gf)<=1).length;
  const stat=summary(a),times=new Set(a.map(x=>x.season)).size;
  const heat=2*Math.min(12,a.length)+3*Math.min(close,8)+6*finals.length+Math.min(8,times)+Math.min(6,stat.W,stat.L)*2;
  return {n,a,stat,times,heat,close,finals}
 }).filter(x=>x.a.length>=2||x.finals.length).sort((a,b)=>b.heat-a.heat||b.a.at(-1).date.localeCompare(a.a.at(-1).date));
 const headline=ties[0],next=current;
 const live=headline?.seen,lead=headline?.q;
 const former=m.seasons.find(t=>t.club===next?.opp&&t.club!==club);
 const story=live?lead.n+'와 다시 만날까':former?former.club+', 예전 소속팀과의 대결':headline?.visit&&g&&g.date===headline.visit.x.date?lead.n+', 이번엔 상대 유니폼을 입고':next?next.opp+'전, 오늘의 준비':g?score6(g):club+'의 새 시즌';
 const copy=live?join5([day6(next),next.comp,lead.out[1],lead.out[0]+' '+lead.out[2]+' 기준', '출전 미정']):g?join5([g.date,score6(g),g.comp]):'첫 경기가 기록되면 이곳에 이야기가 쌓입니다.';
 return built6={reports,base,alumni,list,ties,rivals,lead,live,story,copy,next}
}
function publish6(){
 const w=living6();
 const t=w.ties.filter(e=>e.visit).slice(0,3);
 Object.assign(facts6,{최근공개맞대결:t.map(({q,visit:v})=>[q.n,v.x.date,v.x.opp,v.t.min+'분']),반복대진:w.rivals.slice(0,4).map(v=>[v.n,v.a.length,v.close]),주의:'친정팀 상대 출전은 종료 보고서로 확인한 경기만. 미래 출전, 선수 심리, 실제 인용은 미상.'})
}
function register6(){
 const w=living6(),a=w.list;
 if(!a.length)return empty('이적 내역, 유스 또는 고유 번호가 있는 스카우트 기록을 기다립니다.');
 const q=a[index('Watch6',a,Math.max(0,a.indexOf(w.lead)))],sc=q.sc,depart=q.moves.at(-1);
 const kind=['관심 후보','영입 보류','작별','제자'],k=index('Kind6',kind,depart?2:q.pupil?3:0);
 const tm=k===2?depart?.[1]:sc?.club||q.out?.[1]||(m.players.get(q.id)?.sq?club:'');
 const at=k===2?depart?.[0]:sc?day6(sc)||date:date;
 const checked=k===2?null:sc||m.players.get(q.id)?.sq;
 const value=u=>validCount6(checked?.[u])??'';
 const v=[q.id,q.n,kind[k],tm||'',season,at||'',value('apps'),value('goals'),value('assists'),k===2?'이적':sc?'스카우트':'감독 선택'];
 const saveKey=q.id+'-'+k+'-'+(at||date);
 const can=!!at&&(k!==2||!!depart);
 action('track6',()=>{if(can)store6('track',saveKey,v)});
 const past=q.saved.map(z=>[z.at,z.type+' · '+(z.team||'소속 미확인'),join5([z.s,z.src,...[z.apps,z.goals,z.assists].map((x,j)=>x===''?'':x+['경기','골','도움'][j])])]);
 for(const t of q.obs)past.push([t.date,t.s+' · '+t.team,join5(['시즌 앨범',t.src,fmt6(t)])]);
 past.sort((a,b)=>a[0].localeCompare(b[0]));
 const baseline=q.saved.find(z=>z.type==='영입 보류'||z.type==='관심 후보'||z.type==='작별');
 const diff=baseline&&sc&&(day6(sc)||date)>baseline.at;
 if(sc)facts6.현재스카우트=[sc.name,sc.club,day6(sc)||date,fmt6(sc)];

 const then=diff?join5([baseline.at+' 이후 다시 확인',sc.club,fmt6(sc),'두 시점의 공개 수치이며 이적 효과를 뜻하지 않아요.']):baseline?'이후 공개 자료가 들어오면 같은 선수 번호로 비교합니다.':'후보를 선택해 오늘 기준 기록을 남겨 보세요.';
 return block('만약 그때',line(select('Watch6',a.map(t=>t.n+' · '+t.id),a.indexOf(q),'추적할 선수'),select('Kind6',kind,k,'결정'),can?yes('track6',saved('w6track',saveKey).length?'같은 날짜 갱신':'기록 남기기'):'')+desc(join5([q.n,at,tm,checked&&fmt6(checked)]))+
  (can?'':note('공개 이적 날짜가 있는 선수만 작별로 저장할 수 있어요.'))+posts6(past)+note(then)+note('시즌 앨범을 저장하면 추적 선수의 최신 공개 수치를 시즌마다 한 번씩 남겨요. 자동 기록 설정을 따릅니다.'))
}
function reunion6(){
 const w=living6(),xs=w.ties;
 if(!xs.length)return heading6('인연의 기록','다시 만나는 날','이전 소속과 상대 출전이 선수 번호로 확인되면 이곳에 표시됩니다.',tab('boss4','떠난 선수 추적'));
 const i=mode==='life4'?Math.max(0,xs.findIndex(z=>z.q.id===first?.id)):index('Tie6',xs),{q,seen,visit}=xs[i],last=q.ours.at(-1),first=q.ours[0],firstGoal=q.ours.find(z=>z.t.g>0);
 const log=[];
 if(q.pupil&&m.past(q.pupil.firstApp))log.push([day(q.pupil.firstApp),'첫 출전','유스 기록']);
 if(first)log.push([first.x.date,'가장 이른 우리 팀 출전',score6(first.x)]);
 if(firstGoal)log.push([firstGoal.x.date,'보고서에서 확인한 첫 골',firstGoal.t.g+'골 · '+firstGoal.x.opp+'전']);
 if(last&&last!==first)log.push([last.x.date,'마지막으로 확인한 우리 팀 출전',last.x.comp]);
 for(const [a,n] of q.moves)log.push([a,'작별',n]);
 for(const {x,t} of q.confirmed.slice(-5))log.push([x.date,'상대 선수로 '+t.min+'분 출전',join5([score6(x),shown6(t.g,'골'),x.comp])]);
 if(seen)log.push([day6(w.next),'재회 가능성 · 출전 미정',w.next.opp]);
 const opts=mode!=='life4'&&xs.length>1?select('Tie6',xs.map(t=>t.q.n+' · '+t.q.id),i,'인연 선택'):'';
 const lines=log.sort((a,b)=>a[0].localeCompare(b[0]));
 action('past6',()=>{sel.zA=q.id;return jump('life4')});
 return '<section class="tie6">'+heading6('인연의 기록　/　'+(seen?'출전 미정':'출전 확인'),q.n+(seen?'와 다시 만날까':', 같은 잔디 위에서'),join5(['보고서 기준',q.ours.length+'경기 동행',q.confirmed.length+'회 맞대결',seen?q.out[1]:visit.x.opp]),opts)+
 posts6(lines)+line(who(q.id)&&mode!=='life4'?yes('past6','선수 인생'):'',tab('press4','오늘 신문'),tab('boss4','선수 추적'))+'</section>'
}
function mentor6(){
 const w=living6();
 const xs=w.alumni.slice().sort((a,b)=>Number(!!b.out)-Number(!!a.out)||b.saved.length-a.saved.length);
 const filters=['전체','제자와 유스','떠난 선수','관심과 보류'],k=index('Group6',filters);
 const picked=xs.filter(q=>!k||k===1&&(q.pupil||q.saved.some(v=>v.type==='제자'))||k===2&&(q.moves.length||q.confirmed.length||q.saved.some(v=>v.type==='작별'))||k===3&&q.saved.some(v=>['관심 후보','영입 보류'].includes(v.type)));
 const rows=[...m.seasons].sort((a,b)=>String(a.season).localeCompare(String(b.season))).map(t=>[t.season,t.club,join5([t.division,shown6(t.position,'위')])]);
 return heading6('감독의 발자취','나의 제자들',join5([m.pupils.size+'명 유스 기록',w.ties.length+'명 재회 단서','기록은 현재 구단별로 보관']),select('Group6',filters,k,'범위'))+
 rail6(...picked.slice(0,6).map(q=>card6(q.pupil?'유스 · '+(q.pupil.cohort||'기수 미상'):q.saved.at(-1)?.type||'친정팀 인연',q.n,join5([q.out?q.out[1]+' · '+q.out[0]+' 기준':m.players.get(q.id)?.sq?club:'최근 소속 미확인',q.sc&&fmt6(q.sc),q.confirmed.length?q.confirmed.length+'회 맞대결':'',q.obs.length?q.obs.length+'개 시즌 관찰':'']))))+
 (picked.length?'':empty('이 분류에는 아직 선수가 없어요.'))+
 (picked.length>6?wrap5('나머지 '+(picked.length-6)+'명',posts6(picked.slice(6).map(q=>[q.out?.[0]||'기록',q.n,q.out?.[1]||'소속 미확인'])),'more6'):'')+register6()+wrap5('역대 부임 구단',posts6(rows)||empty(empty6),'clubs6')
}


function dna6(){
 const w=living6(),rows=w.reports,years=[...new Set(rows.map(r=>r.season))];
 if(!years.length)return heading6('감독의 축구 DNA','첫 공식전을 기다립니다','일치하는 경기 기록으로 시즌별 차이를 비교합니다.');
 const idx=index('Dna6',years),focus=years[idx];
 const summarize=s=>{
  const f=rows.filter(r=>r.season===s),shapes=analysis().group('auto',f.filter(r=>r.auto)),sum=summary(f);
  const report=f.filter(r=>r.members?.length),players=new Set(),academy=new Set();
  let time=0,ytime=0;
  for(const x of report)for(const a of x.members.filter(a=>a.min>0)){
   if(!player100(x,a.id))continue;
   time+=a.min;players.add(a.id);if(m.pupils.has(a.id)){academy.add(a.id);ytime+=a.min}
  }
  const big=f.filter(r=>/준결승|결승|semi.final|\bfinal\b/i.test(r.comp)),away=f.filter(r=>r.home===false);
  const poss=f.map(x=>x.poss6).filter(x=>x!=null);
  const pct=(a,b)=>b?Math.round(a/b*100):null;
  const data=[['승률',pct(sum.W,f.length),f.length+'경기'],['원정 승률',pct(summary(away).W,away.length),away.length+'경기'],['무실점',pct(f.filter(x=>!x.ga).length,f.length),f.length+'경기'],['유스 출전 비중',pct(ytime,time),time+'분 중 '+ytime+'분'],['준결승·결승 승률',pct(summary(big).W,big.length),big.length+'경기'],['평균 점유율',poss.length?Math.round(poss.reduce((a,b)=>a+b)/poss.length):null,poss.length+'경기']];
  const titles=[time&&report.length>=3&&ytime/time>=.2?'유스 중심':null,away.length>=4&&data[1][1]>=60?'원정 강세':null,f.length>=5&&sum.gf>=f.length*2?'다득점형':null,f.length>=5&&data[2][1]>=50?'무실점 강점':null,big.length>=3&&data[4][1]>=67?'빅매치 강세':null,poss.length>=5&&data[5][1]>=55?'점유율 중심':null].filter(Boolean);
  return {s,data,titles,shape:shapes[0]?.[0],shapeCount:shapes[0]?.[1].length,games:f.length,gf:sum.gf,ga:sum.ga,players:players.size,academy:academy.size}
 };
 const now=summarize(focus),past=years[idx+1]?summarize(years[idx+1]):null;
 facts6.팀성향=[now,past].filter(Boolean).map(x=>[x.s,x.shape,x.games,x.gf,x.ga,x.data]);
 const list=now.data.map(([label,value,detail],i)=>{
  const b=past?.data[i][1],delta=b!=null&&value!=null?value-b:null;
  return '<div><span>'+esc(label)+'</span><div class="bar6"><i style="width:'+(value??0)+'%"></i></div><b>'+(value==null?'—':value+'%')+'</b><small>'+esc(detail+(delta!=null?' · '+(delta>0?'+':'')+delta+'%p':''))+'</small></div>'
 }).join('');
 return heading6('감독의 축구 DNA　/　'+focus,now.titles.join(' · ')||'우리 팀의 경기 지문',join5([now.games+'경기',now.gf+'득점',now.ga+'실점',now.shape?'최다 전형 '+now.shape+' · '+now.shapeCount+'회':'전형 미확인',past?past.s+' 대비':'비교 시즌 대기']),select('Dna6',years,idx,'분석 시즌'))+
 '<section class="bars6">'+list+'</section>'+wrap5('성향 판단 기준',desc('공식전 5경기 이상에서 경기당 2득점 또는 무실점 50%, 점유율 보고 5건 이상에서 평균 55%, 원정 4경기 이상 승률 60%, 준결승·결승 3경기 이상 승률 67%, 출전 보고 3건 이상 유스 시간 비중 20%가 각각 기준입니다. 출전 비중은 분 단위 기록이 있는 선수만 계산합니다. 자료가 없으면 —로 남깁니다.'),'why6')
}
function map6(){
 const w=living6(),a=w.rivals,names=[...new Set([...m.next,...w.reports].map(t=>t.opp).filter(Boolean))];
 const menu=names.length?select('Rival',names,0,'상대'):'',choice=names[index('Rival',names)];
 if(!a.length)return heading6('라이벌 지도','첫 인연을 기다리는 중','공식전에서 두 번 만나거나 결승전에서 만나면 지도에 올립니다.',menu);
 const r=a.find(t=>t.n===choice)||{n:choice,a:w.reports.filter(x=>x.opp===choice),stat:summary(w.reports.filter(x=>x.opp===choice)),times:0,close:0,finals:[],heat:0};
 const near=[...a.slice(0,6)];if(r.times&&!near.includes(r))near[near.length-1]=r;
 const points=near.map((t,i)=>{const rad=2*Math.PI*i/near.length-Math.PI/2;return [50+Math.cos(rad)*33,50+Math.sin(rad)*36]});
 const svg='<div class="rmap6"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+points.map(([x,y],i)=>'<line x1="50" y1="50" x2="'+x+'" y2="'+y+'" stroke="'+(near[i]===r?'var(--acc)':'#84979f')+'" stroke-width="'+Math.min(1.4,.35+near[i].heat*.02)+'"/>').join('')+'</svg><b>'+esc(club)+'</b>'+points.map(([x,y],i)=>{
  const z=near[i];action('node6'+i,()=>{sel.zJRival=''+names.indexOf(z.n);delete sel.zJRMatch});
  return '<span style="left:'+x+'%;top:'+y+'%">'+yes('node6'+i,z.n+(z.finals.length?' ★':''),z===r?'gold':'')+'</span>'
 }).join('')+'</div>';
 const former=m.seasons.filter(t=>t.club===r.n).map(t=>[t.season,'이전 부임 구단',t.division]);
 const dates=r.a.slice(-6).reverse().map(x=>[x.date,score6(x),join5([x.comp,x.mgr?'상대 감독 '+x.mgr:''])]);
 facts6.선택상대=[r.n,r.a.length,r.close,r.finals.length,dates];
 return heading6('라이벌 지도　/　구단 간 관계',r.n,r.times?join5([r.times+'시즌',r.stat.W+'승 '+r.stat.D+'무 '+r.stat.L+'패',r.close+'번의 접전',r.finals.length+'번의 결승']):'선택한 상대는 아직 반복 대결이나 결승 기록이 없습니다.',menu)+
 '<section class="duo6">'+svg+posts6([...former,...dates])+'</section>'+note('선의 굵기는 맞대결 빈도, 1골 차 이내 접전, 결승과 서로 승리를 거둔 기록을 반영합니다. 별표는 결승 상대입니다. 실제 지리와 공식 라이벌 지정은 별개예요.')
}
function today6(){
 const w=living6(),nx=w.next,r=w.rivals.find(x=>x.n===nx?.opp)||w.rivals[0],result=g?.res;
 const todo=[
  [w.live?96:0,'지난 맞대결',w.lead?.n,w.ties[0]?.visit?join5([w.ties[0].visit.x.date,w.ties[0].visit.t.min+'분 출전']):'첫 맞대결을 기다립니다.','game4'],
  [nx?day6(nx)===date?94:68:0,'다가오는 경기',nx?.opp,join5([day(nx?.date),nx?.comp]),'game4'],
  [m.exp.length?90:0,'계약 확인',m.exp[0]?.name,join5([day(m.exp[0]?.contract),'180일 내 '+m.exp.length+'명']),'boss4'],
  [m.health.length?80:0,'몸 상태',m.health[0]?.name,'부상 표시 '+m.health.length+'명','life4'],
  [r?70:0,'다시 만나는 상대',r?.n,(r?.close||0)+'회 접전','feud'],
  [g?78:0,'최근 경기',g?score6(g):'',g?.date,'tactic4'],
  [70,'이 동네 소식',w.ties.length?'새 인연과 오래된 얼굴':'오늘의 골목',season,'metro']
 ].filter(t=>t[0]>0&&t[4]!=='desk3').sort((a,b)=>b[0]-a[0]).slice(0,3);
 const detail=layout5()!==3;
 return heading6('오늘의 구단　 /　'+date,w.story,w.copy,tab(w.live?'game4':'press4',w.live?'재회 기록 보기':'오늘 신문'),'home6 '+(result||''))+
 (detail?rail6(...todo.map(([,tag,t,b,k])=>card6(tag,t,b,tab(k,'열기')))):'')
}
function paper6(){
 const w=living6(),game=g?join5([g.date,score6(g),g.comp]):'공식전 결과 대기',t=w.ties[0],i=hash200(date+club)%3;
 const back=t?.visit?join5([t.visit.x.date,t.q.n,t.visit.x.opp+' 소속으로 '+t.visit.t.min+'분 출전']):'지금은 지난 맞대결보다 다음 경기에 집중할 시간입니다.';
 const voices=[
 ['오래된 시즌권','그 선수를 처음 본 날을 아직도 기억해요.','결과보다 우리 방식이 보였으면 해요.'],
 ['골대 뒤 좌석','추억은 잠깐 접어 두고 오늘만큼은 우리가 이겨야죠.','먼저 한 골을 넣으면 경기장 분위기가 달라질 텐데요.'],
 ['동네 유스 코치','오늘 뛰는 아이들도 언젠가 여길 기억하겠죠.','벤치에서 시작하는 어린 선수도 지켜봐 주세요.']
 ];
 const type=['스포츠 신문','방송 대본','팬 게시판'],k=index('News6',type,mode==='fans4'?2:mode==='tv3'?1:0);
 const key=date+'-'+k,vote=saved('w6vote',key)[0],viewer=['기억에 남는 건 과정이죠.','오늘은 결과부터 봅시다.','다음 세대에 기회를 주세요.'];
 const body=[()=>'<div class="paper6"><div>'+esc(club)+'　 /　 구단 소식　　'+esc(date)+'</div><h2>'+esc(w.story)+'</h2><p>'+esc(w.copy)+'</p><hr><b>'+esc(game)+'</b><p>'+esc(back)+'</p></div>',
 ()=>posts6([['진행','오늘의 첫 소식',w.story],['자료',game,back],['가상 해설',voices[i][0],voices[i][t?1:2]]]),
 ()=>rail6(...voices.map(([n,a,b],j)=>card6('가상 팬 의견',n,t?a:b,yes('opinion6'+j,vote===''+j?'선택됨':'이 의견 지지',vote===''+j?'gold':''))))][k]();
 for(let j=0;j<3;j++)action('opinion6'+j,()=>store6('vote',key,[j]));
 return line(select('News6',type,k,'오늘의 매체'),tab('feud','라이벌 지도'))+body+(k===2&&vote!=null?note('나의 선택 · '+viewer[+vote]):'')
}
function life6(){
 const q=first,w=living6(),catalog=['첫 만남','프로 데뷔','첫 골','첫 도움','주전 도약','부진과 부활','부상 복귀','주장 선임','작별','은퇴와 헌정'];
 const sub=q?way6.filter(t=>t.values[0]===q.id):[];
 const h=q?w.base.get(q.id):null,info=h?.ours||[];
 const k=index('Mile6',catalog);
 const marks=sub.map(e=>[e.values[2],catalog[+e.values[1]],'감독 표시']);
 const auto=[];
 if(q){
  const start=info[0],goal=info.find(x=>x.t.g>0),assist=info.find(x=>x.t.assist6>0);
  for(const [v,title] of [[start,'출전'],[goal,'득점'],[assist,'도움']])if(v)auto.push([v.x.date,'보고서상 첫 '+title,v.x.opp+'전']);
  for(const v of h?.confirmed||[])auto.push([v.x.date,'친정팀 상대 출전',v.x.opp]);
  action('life6',()=>{const at=day(field('At6'));if(!at||at>date){infoBad6();return}store6('mark',q.id+'-'+k,[q.id,k,at,q.name])})
 }
 function infoBad6(){X.info('경기 날짜를 넘지 않는 실제 날짜를 선택하세요.')}
 const last=sub.find(t=>+t.values[1]===k);
 return (w.ties.some(e=>e.q.id===q?.id)?reunion6():w.ties.length?line('<small>재회 기록 · '+esc(w.lead.n)+'</small>',tab('game4','인연의 기록 보기')):'')+(q?wrap5(q.name+' · 선수 연표 편집',line(select('Mile6',catalog,k,'이정표'),f100('시점','At6',last?.values[2]||date,10,'date'),yes('life6','이정표 저장'))+posts6([...marks,...auto].sort((a,b)=>a[0].localeCompare(b[0])))+note('감독이 남긴 이정표는 경기 보고서와 구분해 보관해요.'),'edit6'):'')
}
function film6(){
 const w=living6(),f=w.reports.slice().reverse(),wins=f.filter(t=>t.res==='W'),v=w.ties.find(t=>t.visit);
 const models=cityModel5(latest);
 const scenes=[],add=(date,tag,title,body,j=0)=>scenes.push(scene(date,tag,title,body,{visual3:{...models,focus:places[j].slice(0,2),zoom:j?1.8:1.25,hour:scenes.length%3+2}}));
 const start=allYears[0];
 add(start.s,'프롤로그',club,'기록이 시작된 곳 · '+(start.div||theme.ground),2);
 if(wins.length)add(wins[0].date,'기록상 첫 승리',score6(wins[0]),wins[0].comp);
 const seasons=[...new Set(f.map(t=>t.season))].map(s=>[s,f.filter(t=>t.season===s)]).filter(x=>x[1].length>=3).sort((a,b)=>summary(b[1]).L/b[1].length-summary(a[1]).L/a[1].length);
 if(seasons.length>1&&summary(seasons[0][1]).L)add(seasons[0][0],'패배 비율이 가장 높았던 시즌',summary(seasons[0][1]).L+'패',seasons[0][1].length+'경기 · 3경기 이상 시즌 기준',4);
 const sign=m.arrive.map(a=>[a,m.players.get(key6(a))?.sq]).filter(([a,t])=>t&&validCount6(t.apps)!=null).sort((a,b)=>b[1].apps-a[1].apps)[0];
 if(sign)add(day6(sign[0]),'이번 시즌 영입 중 최다 출전',sign[1].name,fmt6(sign[1]),1);
 const y=[...m.pupils.values()].filter(t=>m.past(t.firstApp)).sort((a,b)=>day(a.firstApp).localeCompare(day(b.firstApp)))[0];
 if(y)add(day(y.firstApp),'제자의 첫걸음',y.name,'유스에서 첫 출전까지',1);
 if(v)add(v.visit.x.date,'재회',v.q.n,v.visit.x.opp+' 소속으로 '+v.visit.t.min+'분 출전',2);
 const cup=allYears.find(y=>y.t.length);
 if(cup)add(cup.s,'기록상 첫 우승',cup.t.join(' · '),club,3);
 if(f.length)add(f.at(-1).date,'가장 최근의 경기',score6(f.at(-1)),f.at(-1).comp);
 const prologue=scenes.shift();
 const sequence=x=>day(x.date)||String(x.date).slice(0,4)+'-07-01';
 scenes.sort((a,b)=>sequence(a).localeCompare(sequence(b)));
 scenes.unshift(prologue);
 add(date,'에필로그',theme.ground,'관중석의 불이 꺼진 뒤에도 기억은 남습니다.',3);
 scenes.push(scene(date,'제작진',club,roster.slice(0,9).map(x=>x.name).join(' · ')||'서포터즈',{visual3:models,credits:true}));
 action('film6',()=>{film(scenes,'다시 그 경기장으로')});
 return heading6('감독 은퇴 다큐멘터리　/　'+scenes.length+'장면','다시 그 경기장으로','보고서가 남은 순간만 골랐어요. 날짜와 장면을 확인한 뒤 영상으로 간직하세요.',yes('film6','영화 열기','gold'))+wrap5('장면 목록과 근거',posts6(scenes.map(x=>[x.date,x.tag,join5([x.title,x.body])])),'credits6')
}


const walk6=[
 [82,'동네 축구장','academy3','유스와 졸업생'],[35,'서포터즈 펍','fans4','팬 의견 듣기'],[43,'구단 회장실','boss4','운영과 영입 돌아보기'],
 [11,'방송국','tv3','방송 듣기'],[10,'신문사','press4','오늘 신문'],[66,'기차역','game4','원정과 재회'],
 [27,'레전드 광장','museum4','명예의 전당'],[79,'감독의 집','finale','커리어 영화'],[78,'유니폼 매장','design','유니폼 디자인'],[12,'구단 사진관','museum4','시즌 앨범'],
 [15,'지하철역','feud','라이벌 지도'],[16,'공항','game4','다음 경기']
];
function walkPanel6(){
 const w=living6(),ix=index('Stop6',walk6),[j,label,route,verb]=walk6[ix],site=sites4[j],next=w.next,match=currentYear4&&day(next?.date)===date;
 const street=under4?'강등 이후 · 다시 모이는 응원단':when.labels.includes('승격')?'승격 기념 거리':view.holiday6||match&&'경기일 · 경기장 가는 길'||when.festival&&'트로피 축제'||'동네 산책';
 action('loc6',()=>{sel.zJVenue=''+j;sel.focus4=[site.x,site.y];sel.zJZoom='2';delete sel.pan4});
 action('in6',()=>{sel.zJVenue=''+j;return jump('inside4')});
 const details=[m.pupils.size+'명 · 유스 기록',form(m.games.slice(0,5)),m.arrive.length+'명 합류',w.story,w.copy,w.lead?.n||next?.opp,legends5().at(-1)?.[1],allYears.length+'시즌',theme.title,when.s,w.rivals[0]?.n,next?.opp];
 return '<div class="walk6">'+line(select('Stop6',walk6.map(t=>t[1]),ix,'동네 명소'),yes('loc6','지도에서 보기'),yes('in6','들어가기'),tab(route,verb))+
 '<small>'+esc(join5([street,label,details[ix],currentYear4?w.story:'과거 풍경 · 명소 정보는 현재 기준']))+'</small></div>'
}
function arrivals6(){
 const stop=walk6.find(t=>t[0]===focused);if(!stop)return '';
 const w=living6();
 const lines=[m.pupils.size+'명의 유스 기록을 살펴보세요.',w.story,'이번 시즌 이적 자료와 지난 결정을 확인해 보세요.',w.copy,w.story,w.lead?.n?w.lead.n+'의 흔적이 이곳에 남아 있습니다.':'원정 날짜를 확인하세요.',legends5().map(t=>t[1]).slice(-3).join(' · '),club+'에서의 '+allYears.length+'시즌',theme.title+'의 구단색으로 새 옷을 맞춰 보세요.',when.s+' 시즌 전시',w.rivals[0]?.n,w.next?.opp];
 const i=walk6.indexOf(stop);
 return heading6('도시 탐방　 /　'+theme.title,stop[1],lines[i]||empty6,tab(stop[2],stop[3]))
}
function enter6(){
 const handlers={game4:reunion6,desk3:today6,life4:life6,boss4:mentor6,press4:paper6,tv3:paper6,fans4:paper6,tactic4:dna6,feud:map6,finale:film6,inside4:arrivals6};
 if(!Object.hasOwn(handlers,mode))return '';
 const html=handlers[mode]();
 if(!html)return '';
 if(!['inside4'].includes(mode))publish6();
 return '<div class="living6" style="--club6:'+theme.kit+'">'+html+'</div>'
}



// Director's Cut, local-only until a separate explicit request in the AI edition.
const keep7=(kind,id,val)=>record('w7'+kind,id,val,'이 구단에 저장했어요.');
const get7=(kind,id)=>saved('w7'+kind,id);
const form7=x=>x.length?join5([x.length+'경기',form(x),summary(x).gf+'득점',summary(x).ga+'실점']):'공식전 기록 대기';
const choices7=(k,options,title,start=0)=>select('D'+k,options,start,title);
const choose7=(k,options,start=0)=>index('D'+k,options,start);
const pane7=(content,css='')=>'<section class="dc7 '+css+'" style="--kit7:'+theme.kit+';--trim7:'+theme.trim+'">'+content+'</section>';
const badge7=(s,x)=>'<span class="pill7"><small>'+esc(s)+'</small><strong>'+esc(x)+'</strong></span>';
const text7=x=>String(x??'').slice(0,90);
const days7=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
const tally7=(a,test)=>a.filter(test).length;
const mark7=(x,u)=>x==null?'—':x+u;
const trace7=(a,b)=>'<div class="measure7"><i style="width:'+Math.max(0,Math.min(100,Math.round(a/Math.max(1,b)*100)))+'%"></i></div>';
const tags7=['오른쪽 윙백 한 칸 전진','중원 압박 강화','유스 선발 기용','선수단 로테이션','영입 후보 검토','실점 줄이기','다음 경기 준비','계약과 세대교체','팬과 언론 대응'];
const decision7=['한 경기 시험','현재 방식 유지','추가 관찰'];
const staff7=['수석코치','전술 코치','공격 코치','수비 코치','데이터 분석관','스카우트','유소년 책임자','스포츠 디렉터','언론 담당자'];
const roles7=['coach','shape','coach','coach','review','scout','academy','contracts','interview'];
const plans7=[[2,3,4],[1,3,4],[6,1,4],[1,6,7],[5,7,4],[3,1,4],[1,2,3],[7,5,6],[8,4,0]];
const counts7=()=>m.games.slice(0,5);
const band7=(title,sub,body)=>'<article class="staff7"><small>'+esc(title)+'</small><b>'+esc(sub)+'</b><p>'+esc(body)+'</p></article>';
function review7(){
 const prior=history('w7meeting').slice().sort((a,b)=>b.day.localeCompare(a.day));
 const reviews=prior.map(o=>{
  const [q,k,s,person]=o.values,a=m.all.filter(t=>t.date<o.day).slice(0,5),b=m.all.filter(t=>t.date>o.day).reverse().slice(0,5);
  const rate=xs=>xs.length?(summary(xs).gf-summary(xs).ga)/xs.length:null;
  const gap=a.length===5&&b.length===5?rate(b)-rate(a):null;
  return [o.day,join5([tags7[q],decision7[k],person]),join5([s,'이전 '+form7(a),b.length?'이후 '+form7(b):'다음 경기 대기',gap==null?'비교 대기 '+b.length+'/5':'경기당 득실차 변화 '+(gap>0?'+':'')+gap.toFixed(1)])]
 });
 return wrap5('결정 성적표 · '+reviews.length+'건',note('기준일 양쪽의 공식전 5경기씩을 봅니다. 같은 날은 제외해요. 결과에는 대진과 선수 구성도 영향을 줍니다.')+(reviews.length?posts6(reviews):empty('아래 결정을 남기면 다음 경기부터 결과가 연결됩니다.'))+tab('boss4','영입과 방출 평가'),'review7',!!reviews.length&&mode==='council')
}
function team7(){
 const k=choose7('Topic',tags7),issue=tags7[k],s=m.games.slice(0,5),l=summary(s),nx=m.next[0],n=s.length,duel=m.all.filter(t=>t.opp===nx?.opp).slice(0,5);
 const young=roster.filter(q=>q.sq&&(q.y||q.sq.age<=21)),group= k===4?m.pool.slice(0,400):k===2?young:roster.filter(q=>q.sq);
 const keys=group.map(a=>a.name+' · '+(a.club||a.sq?.pos||a.pos||club)+'　'+(a.id||''));
 const z=group[choose7('StaffPerson',keys)],x=z?.sq||z,person=z?.name||'',tally=n?l.ga/n:null;
 const days=nx?days7(day(nx.date),date):null,at=nx?nx.opp+' · '+day(nx.date):'일정 미확인';
 const rn=roster.filter(q=>q.sq&&Number.isFinite(q.sq.age)),late=rn.filter(t=>t.sq.age>=30).length;
 const clean=n-s.filter(a=>a.ga>0).length,risk=tally!=null&&tally>=1.6,crowded=m.next.filter(t=>days7(day(t.date),date)<=7).length>=2;
 const facts=join5([person,x?.pos||x?.position,fmt6(x||{}),x?.club,x?.value]);
 const trend=n?form7(s):'공식전 표본이 없습니다.';
 const teamStats=n?'최근 '+n+'경기 중 무실점 '+clean+'회 · 무득점 '+tally7(s,t=>t.gf===0)+'회':'첫 공식전부터 집계합니다.';
 const lines=[
  [['공격 폭','오른쪽 선수가 안으로 들어오면 윙백이 바깥을 받아줄 수 있어요. 높은 위치에서 컷백 기회를 확인하세요.'],['전환 위험','오른쪽 뒷공간이 비면 수비형 미드필더의 커버가 늦을 수 있어요. 반대쪽 풀백의 높이는 유지하세요.'],['비교 기준',trend+' 한 자리만 바꾼 경기와 기존 경기의 실점을 나눠 보세요.']],
  [['압박 출발점','볼이 상대 측면으로 갔을 때 중앙 한 명만 먼저 전진시켜 보세요.'],['중앙 보호','첫 압박이 풀리면 수비형 미드필더 앞이 열릴 수 있어요. 두 명이 동시에 나가지 않도록 하세요.'],['남길 수치',teamStats+' 전후 실점과 상대 전형을 함께 남기세요.']],
  [['기회 배분',person?person+'에게 익숙한 위치부터 맡겨 보세요. '+fmt6(x):'확인할 유스나 21세 이하 명단이 없어요.'],['주변 지원','경험 많은 선수 옆에서 시작하면 역할을 단순하게 줄 수 있어요.'],['검증',young.length+'명 후보 · 선발 여부와 출전 시간, 교체 시점을 확인하세요.']],
  [['전형 유지',crowded?'7일 안에 두 경기 이상이에요. 포지션별로 나눠 교체하세요.':'대규모 변경보다 한 자리씩 바꿔 보세요.'],['벤치 자원','유스와 21세 이하 1군 후보 '+young.length+'명입니다. 교체 시간을 먼저 정하세요.'],['가용 인원','부상 표시 '+m.health.length+'명 · 등록과 경기 당일 가용 여부를 직접 확인하세요.']],
  [['공개 자료',facts||'스카우트 후보가 없습니다.'],['우선순위','만료 임박 '+m.exp.length+'명과 후보의 포지션이 겹치는지 비교하세요. 표시 가치는 실제 요구 이적료와 다를 수 있어요.'],['추가 관찰',person?'출전 수와 역할이 비슷한 후보와 비교하고 표본 기간을 확인하세요.':'공개 후보가 들어오면 당일 수치를 먼저 보관하세요.']],
  [['수비 균형',risk?'최근 경기당 실점이 1.6 이상입니다. 양쪽 풀백 동시 전진부터 줄여 보세요.':'커버하는 선수 한 명을 남기고 중앙 침투를 확인하세요.'],['전술 대가','수비 라인을 내리면 중원과 거리가 벌어질 수 있습니다. 한 번에 한 가지 지시만 바꾸세요.'],['현재 기준',teamStats]],
  [['상대의 습관',duel.length?'과거 맞대결 · '+form7(duel):'맞대결 표본이 없어 전형을 단정하기 어려워요.'],['첫 공격','첫 15분에 측면 공간이 열리는지 관찰한 뒤 공격 방향을 정하세요.'],['보험','세트피스 뒤에 남는 인원과 전환 수비를 먼저 확인하세요.']],
  [['계약 검토',m.exp.length?'180일 내 계약 만료 표시 '+m.exp.length+'명입니다. '+m.exp.slice(0,3).map(t=>t.name).join(' · '):'180일 내 만료 표시가 없습니다.'],['외부 대안',m.pool.length+'명의 공개 후보가 있습니다. 비슷한 역할의 선수와 비교하세요.'],['내부 승계','나이 확인 '+rn.length+'명 중 30세 이상 '+late+'명 · 유스와 21세 이하 후보 '+young.length+'명입니다.']],
  [['가상 논평',g?score6(g)+' 이후 결과와 다음 경기 준비를 분리해 이야기하세요.':'첫 경기 전에는 준비 과정을 설명하세요.'],['근거',trend],['발언 주의','확인되지 않은 부상 기간과 선발 약속을 피하세요.']]
 ];
 const point=['오른쪽 전진 뒤 실점·득점과 같은 쪽 역습 장면','탈압박을 허용한 장면과 경기당 실점','실제 출전 시간과 다음 선발 여부','경기 사이 휴식일과 출전 시간','출전·득점·도움과 지불 가능한 비용','무실점 경기 수와 평균 실점','첫 득실과 상대 전형','만료 예정 인원과 같은 포지션의 후계자','실제 경기 결과와 발표한 목표'][k];
 const plan=[
  !n?'기준 경기를 먼저 남기세요.':risk?'기본 위치를 유지하고 경기 후반에만 한 칸 올려 보세요.':'우측 윙백만 한 칸 올려 한 경기 시험하세요.',
  crowded?'강한 압박은 짧은 구간에서만 시험하세요.':'한 명만 압박 출발점을 높이고 중앙 간격을 관찰하세요.',
  !person?'선수 선정을 보류하세요.':m.health.some(t=>key6(t)===z.id)?'부상 표시가 있어 출전 가능 여부부터 확인하세요.':person+'의 교체 투입부터 검토하세요.',
  crowded?'다가오는 두 경기에 출전 시간을 나눠 주세요.':'선발 한 자리만 교체하고 나머지는 유지하세요.',
  person?person+'의 역할 적합성과 요구액을 확인할 때까지 영입 판단을 보류하세요.':'후보 자료가 필요합니다.',
  risk?'양쪽 중 한쪽 풀백만 전진시키는 안을 먼저 시험하세요.':'현재 수비 배치를 유지하고 같은 조건의 표본을 늘리세요.',
  nx?nx.opp+'전 전반에는 기존 전형을 유지한 뒤 조정하세요.':'다음 상대가 확인된 뒤 다시 검토하세요.',
  m.exp.length?'만료가 가장 빠른 선수부터 대체 가능성을 검토하세요.':'연령대별 공백과 유스 기회를 확인하세요.',
  '확인된 결과 한 가지와 개선할 과제 한 가지만 발표하세요.'
 ][k];
 const scoped=[2,3,4,7].includes(k);
 const idx=plans7[k],ballot=choose7('Decision',decision7);
 const reviewers=idx.map(i=>staff7[i]);
 memo.roles7=[...new Set(['coach',...idx.map(i=>roles7[i])])];
 memo.box={안건:issue,참석:reviewers.join(' · '),확인할지표:point};
 memo.squad7={유스후보:young.length,만료임박:m.exp.length,부상표시:m.health.length,대상:scoped?facts:undefined};
 memo.stats7={최근성적:trend,무실점:clean,상대전적:form7(duel),다가오는경기:at};
 action('resolve7',()=>keep7('meeting',date+'-'+k,[k,ballot,season,scoped?person:'']));
 const past=get7('meeting',date+'-'+k);
 const left='<div class="talk7"><div><small>코치진 검토 · 일반 조언(내 전술은 읽지 않아요)　 /　 기기 분석</small><h2>'+esc(issue)+'</h2><p>'+esc(join5([club,season,at]))+'</p></div><div class="board7">'+board7(k)+'</div></div>';
 return pane7(left+line(choices7('Topic',tags7,'안건'),scoped&&keys.length?choices7('StaffPerson',keys,'검토 선수'):'')+
 '<div class="evidence7">'+badge7('최근 공식전',n+'경기')+badge7('득실',n?l.gf+'득점 '+l.ga+'실점':'—')+badge7('무실점',n?clean+'회':'—')+badge7('다음 경기',days==null?'미정':days===0?'오늘':days+'일 뒤')+'</div>'+
 rail6(...idx.map((v,i)=>band7(staff7[v],...lines[k][i])))+
 '<div class="verdict7"><small>수석코치의 제안</small><strong>'+esc(plan)+'</strong><p>'+esc('확인할 지표 · '+point)+'</p></div>'+
 (X.aiPanel7?'<button type="button" id="staffOpen7">AI 회의 자료 확인</button><small>회의는 직접 요청할 때만 연결합니다. 한 번의 요청으로 모든 의견을 받아요.</small>':'')+
 line(choices7('Decision',decision7,'내 판단'),yes('resolve7',past.length?'결정 갱신':'결정 기록','gold'),past.length?note('오늘 남긴 결정 · '+decision7[+past[1]]):'')+note('결정은 이 구단의 기록에만 남습니다. 게임의 전술과 라인업은 바뀌지 않아요.')+review7()+
 wrap5('기존 안건과 가상 기자 문답',council(),'prior7',true),'meeting7')
}
function board7(k){
 const pos=[[13,56],[32,19],[29,45],[29,70],[32,95],[51,39],[51,74],[77,20],[80,56],[77,92],[100,56]];
 return '<svg viewBox="0 0 152 112" aria-hidden="true"><rect x="2" y="2" width="148" height="108" rx="4"/><path d="M76 2V110M2 28H24V84H2M150 28H128V84H150"/><circle cx="76" cy="56" r="15"/>'+pos.map(([x,y],j)=>'<circle class="'+(j===4&&k===0?'focus7':'man7')+'" cx="'+x+'" cy="'+y+'" r="4.8"/>').join('')+(k===0?'<path class="arrow7" d="M41 95L64 95M58 89L64 95L58 101"/>':'')+'</svg>'
}
function digest7(){
 const enabled=get7('digest','home')[0]==='1',w=living6();
 action('digest7',()=>keep7('digest','home',[enabled?0:1]));
 const s=join5([w.story,m.health.length?'부상 표시 '+m.health.length+'명':'',m.exp.length?'계약 만료 임박 '+m.exp.length+'명':'',g?'최근 '+score6(g):'공식전 대기']);
 return pane7((enabled?heading6('하루 요약　 /　'+date,club,s,tab('council','코치진 의견')):'')+line(yes('digest7',enabled?'하루 요약 끄기':'하루 요약 켜기'),tab('boss4','선수단 계획')),'daily7')
}


const styles7=[['짧은 머리','곱슬','올림','옆가르마','긴 머리','민머리','묶은 머리'],['기본','살구','모래','밤색','구리','짙은 갈색'],['보통','작게','크게'],['표준','슬림','넓은 어깨'],['기본','주장 완장'],['기본','양팔 번쩍','한 손 인사','하트'],['현재 나이','유망주','전성기','베테랑']];
const names7=['머리','피부색','키 표현','체형','완장','포즈','시기'];
const looks7=(q)=>{
 const age=q.sq?.age,height=q.sq?.heightCm??q.sq?.height;
 const old=get7('avatar',q.id);
 return old.length===7?old.map(Number):[hash200(q.id)%7,0,Number.isFinite(height)?height<171?1:height>=187?2:0:0,0,+(q.sq?.captain===true),0,0]
};
const badgeList7=[];
function sprite7(q,parts=looks7(q),prize=false){
 const i=badgeList7.push({parts,age:q.sq?.age,number:q.sq?.number,kit:theme.kit,trim:theme.trim,prize})-1;
 return '<canvas data-px7="'+i+'" class="px7" width="44" height="54" aria-label="'+esc(q.name)+' 픽셀 배지"></canvas>'
}
function identity7(){
 const q=first;
 if(!q)return empty('선수의 고유 번호와 이름을 기다립니다.');
 const style=looks7(q),data=styles7.map((a,i)=>choose7('Part'+i,a,style[i]));
 const highlights=history('w6mark').filter(t=>t.values[0]===q.id&&['6','9'].includes(t.values[1]));
 const retired=highlights.some(t=>t.values[1]==='9');
 const stage=retired?'기념관 헌정':highlights.length?'복귀 기념':styles7[6][data[6]];
 action('look7',()=>keep7('avatar',q.id,data));
 action('reset7',()=>{for(let j=0;j<styles7.length;j++)delete sel['zJDPart'+j];settings100(h=>{h.entries=h.entries.filter(t=>t.k!=='w7avatar'||t.id!==q.id)},'기본 배지로 복원했어요.')});
 return pane7('<div class="player7">'+sprite7(q,data,retired)+'<div><small>'+esc(join5(['선수 배지',stage,mark7(q.sq?.age,'세')]))+'</small><h2>'+esc(q.name)+'</h2><p>'+esc(join5([q.sq?.pos,fmt6(q.sq||{}),data[4]?'주장 표시':'']))+'</p>'+line(person('A',q.id,'선수 선택'))+'</div></div>'+
 wrap5('픽셀 배지 꾸미기',line(...styles7.map((a,i)=>choices7('Part'+i,a,names7[i],style[i])))+line(yes('look7','배지 저장','gold'),yes('reset7','기본으로 복원'))+note('기본 외형은 상징용입니다. 현재 나이는 공개된 나이를 따르며 시기와 완장을 직접 고를 수 있어요.'),'look7'))
}
function seasonRank7(h){
 const rows=h.r||[],ratings=rows.filter(t=>Number(t[3])>0);
 if(!ratings.length)return [];
 // Percentiles are only relative to this album. Missing statistics never get a bonus.
 const metric=(a,i)=>Math.max(0,Number(a[i])||0);
 const max=[3,4,5,8].map(i=>Math.max(1,...ratings.map(t=>metric(t,i))));
 return ratings.map(t=>{
  const [a,g,b,r]=[3,4,5,8].map((k,i)=>metric(t,k)/max[i]);
  return {id:t[0],name:t[1],pos:t[2],apps:t[3],goals:t[4],assists:t[5],rating:t[8],score:Math.round(a*35+g*21+b*14+r*30)}
 }).sort((a,b)=>b.score-a.score||b.apps-a.apps||a.id.localeCompare(b.id))
}
function legends7(){
 const leaders=new Map();
 for(const h of allYears)for(const t of seasonRank7(h)){
  const r=leaders.get(t.id)||{id:t.id,name:t.name,score:0,years:0,apps:0,titles:0};
  r.score+=t.score;r.years++;r.apps+=t.apps;r.titles+=h.t.length;r.score+=h.t.length*4;
  leaders.set(t.id,r)
 }
 return [...leaders.values()].sort((a,b)=>b.score-a.score||b.apps-a.apps)
}
function hall7(){
 const list=legends7(),h=when,tops=seasonRank7(h);
 const honors=history('w6mark').filter(t=>t.values[1]==='9');
 const people=honors.map(t=>who(t.values[0])||{id:t.values[0],name:t.values[3]});
 const era=recall5('ground',h.s),kit=validHex(era[1])?era[1]:h.col;
 const color=validHex(kit)?kit:theme.kit;
 const summary=join5([h.div,h.rank?h.rank+'위':'',h.stad,mark7(h.cap,'석'),...h.t]);
 const table=posts6(tops.slice(0,7).map(t=>[t.pos,t.name,fmt6(t)]));
 const news=(h.news||[]).slice(-3).reverse();
 return pane7(heading6('구단 역사 타임머신',h.s+'　'+club,summary||'시즌 기록 대기',yearSelect())+
 '<div class="history7"><canvas width="864" height="422" id="archive7" aria-label="선택한 시즌의 도시"></canvas><div class="jersey7" style="--season7:'+color+'"><b>'+esc(h.s)+'</b><span>'+esc(validHex(kit)?'당시 구단색':'현재 구단색으로 표현')+'</span></div></div>'+
 wrap5('당시 선수단과 소식',line(...(h.r||[]).map(t=>badge7(t[2]||'선수',t[1])))+(table||empty('당시 선수단을 저장한 앨범이 없습니다.'))+(news.length?posts6(news):note('저장된 기사가 없습니다.')),'past7')+
 wrap5('역대 선수 순위',posts6(list.slice(0,20).map((r,i)=>[(i+1)+'위',r.name,join5([r.years+'시즌',r.apps+'경기',r.titles+'개 팀 우승 기록',r.score+'점'])]))+note('시즌 내 최고 수치에 비례해 출전 35점, 골 21점, 도움 14점, 평점 30점을 합산합니다. 한 경기 이상 출전한 우승 시즌은 트로피당 4점을 더합니다. 보관한 시즌만 집계하며 개인의 우승 기여도를 확정하지 않습니다.'),'rank7',true)+
 (people.length?wrap5('은퇴 기념관',rail6(...people.map(q=>'<article>'+sprite7(q,looks7(q),true)+'<b>'+esc(q.name)+'</b></article>')),'honor7',true):''))
}
function voting7(){
 const order=seasonRank7(latest),winner=order[0],scores=counts7(),trend=summary(scores);
 const fans=[
 ['골대 뒤 응원단','득점과 승부',t=>t.goals??0,trend.gf>trend.ga?'다음 경기에도 밀어붙이자.':'먼저 한 골이 필요해.'],
 ['원정 서포터즈','꾸준한 출전',t=>t.apps??0,form7(m.games.filter(g=>g.home===false).slice(0,4))],
 ['유스 가족석','유스와 도움',t=>(m.pupils.has(t.id)?10:0)+(t.assists||0),'홈그라운드에서 자란 이름이 반가워요.'],
 ['기록 동호회','평점과 출전',t=>t.rating>0?t.rating*Math.min(1,t.apps/8):0,form7(scores)]
 ];
 const voters=fans.map(([name,reason,fn,comment])=>{
  const a=order.slice().sort((a,b)=>fn(b)-fn(a));return {name,reason,t:a[0]&&fn(a[0])>0?a[0]:null,comment}
 });
 const ranking=order.map(t=>({...t,v:tally7(voters,z=>z.t===t)})).sort((a,b)=>b.v-a.v||b.score-a.score);
 const champion=ranking[0],q=champion&&(who(champion.id)||champion),w=get7('cup',season);
 const previous=allYears.slice().reverse().find(h=>h.s!==season&&h.r?.length);
 const last=previous?seasonRank7(previous):[];
 action('awards7',()=>{if(champion)keep7('cup',season,[champion.id,champion.name,champion.v,date])});
 return pane7(heading6('가상 팬 투표　/　'+season,champion?champion.name+' · 올해의 선수 후보':'선수단을 기다립니다',join5(['응원 모임별 한 표','동률이면 시즌 점수순','실제 팬 투표와 무관']),q?sprite7(q,[...looks7(q).slice(0,5),1,0],true):'')+
 rail6(...voters.map(a=>band7(a.name,a.t?a.t.name:'투표 보류',join5([a.reason,a.comment]))))+
 (champion?line(yes('awards7',w.length?'현재 투표로 시상 갱신':'시상식 열기','gold'),tab('museum4','역대 순위')):'')+
 (w.length?'<div class="prize7">'+sprite7(who(w[0])||{id:w[0],name:w[1]},[...looks7(who(w[0])||{id:w[0]}).slice(0,5),1,0],true)+'<div><small>'+esc(w[3])+'　 /　 팬 선정 올해의 선수</small><h2>'+esc(w[1])+'</h2><p>'+esc(season+' · '+w[2]+'표 · 가상 헌정')+'</p></div></div>':'')+
 wrap5('인기 순위와 지난 시즌 활약',posts6(ranking.slice(0,8).map(t=>{const j=last.findIndex(x=>x.id===t.id);return [t.v+'표',t.name,join5([fmt6(t),'시즌 '+t.score+'점',j>=0?previous.s+' '+last[j].score+'점':'이전 자료 없음'])]}))+note('득점, 출전, 유스·도움, 평점별 지지가 가장 높은 선수에게 한 표씩 줍니다. 기록이 없으면 해당 모임은 기권합니다.'),'fans7'))
}
function balance7(){
 const terms=allYears.filter(h=>h.cap>0||h.avg>0).slice(-8);
 const amounts=(t)=>text7(t.feeText??t.fee??t.transferFee??'');
 const seats=terms.map(h=>[h.s,h.stad||'홈구장',join5([h.avg!=null?'평균 '+fmt(h.avg)+'명':'',h.cap?'수용 '+fmt(h.cap)+'명':'',h.cap&&h.avg!=null?'평균 관중 비율 '+Math.round(h.avg/h.cap*100)+'%':''])]);
 const deals=[...m.arrive.map(t=>[day6(t),'영입',t.player||t.name,t.from||t.club,amounts(t)]),...m.away.map(t=>[day6(t),'작별',t.player||t.name,t.to||t.club,amounts(t)])].sort((a,b)=>b[0].localeCompare(a[0]));
 const known=deals.filter(t=>t[4]!=='');
 const now=terms.at(-1),before=terms.at(-2),change=now&&before&&now.cap&&before.cap?now.cap-before.cap:null;
 return pane7(wrap5('관중과 시설 · 이적 결산','<div class="evidence7">'+badge7('확인한 영입',m.arrive.length+'명')+badge7('확인한 작별',m.away.length+'명')+badge7('금액 공개',known.length+'건')+badge7('최근 수용 규모 변화',change==null?'—':(change>0?'+':'')+fmt(Math.abs(change))+(change<0?'석 감소':'석'))+'</div>'+
 posts6(seats)+posts6(deals.slice(0,20).map(t=>[t[0],t[1]+' · '+t[2],join5([t[3],t[4]?t[4]+' · 표시 금액':'금액 미확인'])]))+note('구장 변경이나 증축은 수용 인원 차이만으로 판정하지 않아요. 공개 이적료만 보여 주며 가치와 수입을 추산하지 않습니다.')+line(tab('bowl','경기장 변천사'),tab('council','영입 검토')),'econ7')+review7())
}
function seasonMovie7(){
 const spans=['최근 세 시즌','최근 열 시즌','전체 앨범'],years=allYears.slice(-[3,10,60][choose7('Film',spans,1)]),scenes=[];
 for(const y of years){
  const reps=m.all.filter(t=>t.season===y.s),bg=cityModel5(y),heroes=seasonRank7(y);
  const add=(dt,k,t,body,opts={})=>scenes.push(scene(dt,k,t,body,{visual3:{...bg,...opts}}));
  add(y.s,'시즌 개막',club,join5([y.div,y.stad,y.labels.join(' · ')]),{hour:1});
  const best=reps.filter(t=>t.res==='W').sort((a,b)=>(b.gf-b.ga)-(a.gf-a.ga))[0];
  if(best)add(best.date,'가장 큰 점수 차의 승리',score6(best),best.comp,{open:true,zoom:2.2});
  const moves=y.s===season?m.arrive.map(t=>t.player||t.name):(y.join||[]).map(id=>who(id)?.name).filter(Boolean);
  if(moves.length)add(y.s,'새로 합류한 이름',moves.slice(0,3).join(' · '),club,{focus:[3,0],zoom:1.9});
  if(heroes[0])add(y.s,'시즌 활약',heroes[0].name,fmt6(heroes[0]),{focus:[-3,0],zoom:1.9});
  if(y.t.length)add(y.s,'우승의 날',y.t.join(' · '),club,{festival:true,monument:true,hour:4});
  const award=get7('cup',y.s);
  if(award.length)add(award[3],'팬 선정 · 가상 시상',award[1],award[2]+'표',{focus:[0,3],zoom:1.9});
  const left=y.s===season?m.away.map(t=>t.player||t.name):(y.leave||[]).map(id=>who(id)?.name).filter(Boolean);
  if(left.length)add(y.s,'작별의 플랫폼',left.slice(0,3).join(' · '),club,{hour:3,focus:[3,0],zoom:1.9})
 }
 for(const u of history('w6mark').filter(t=>t.values[1]==='9'&&t.values[2]>=years[0].s.slice(0,4)+'-01-01').slice(-5))scenes.push(scene(u.values[2],'감독이 남긴 은퇴 헌정',u.values[3],club,{visual3:{...cityModel5(latest),hour:4,monument:true}}));
 scenes.push(scene(date,'제작진',club,legends7().slice(0,6).map(t=>t.name).join(' · ')||'서포터즈',{visual3:cityModel5(latest),credits:true}));
 action('reel7',()=>film(scenes,'우리가 함께한 계절'));
 return pane7(wrap5('장편 다큐 · 우리가 함께한 계절',line(choices7('Film',spans,'수록 범위',1),yes('reel7','장편 영화 열기','gold'))+desc(join5([years.length+'시즌',scenes.length+'장면','저장 예상 최소 '+Math.ceil(scenes.length*2.3)+'초']))+note('확인되는 장면만 넣습니다. 재생과 저장 시간은 기기에 따라 달라요. 경기 시작 시 중단됩니다.'),'movie7'))
}


function timetable7(){
 const fixtures=[...m.games.map(t=>({...t,played:true})),...m.next.map(t=>({...t,date:day(t.date),played:false}))],months=[...new Set([date,...fixtures.map(t=>t.date)].map(t=>t.slice(0,7)))].sort();
 const key=months[choose7('Calendar',months,months.indexOf(date.slice(0,7)))];
 const start=Date.parse(key+'-01'),blank=(new Date(start).getUTCDay()+6)%7,days=new Date(Date.UTC(+key.slice(0,4),+key.slice(5),0)).getUTCDate();
 let html=['월','화','수','목','금','토','일'].map(t=>'<b>'+t+'</b>').join('')+'<span></span>'.repeat(blank);
 for(let i=1;i<=days;i++){
  const stamp=key+'-'+String(i).padStart(2,'0'),games=fixtures.filter(t=>t.date===stamp);
  html+='<div class="'+(stamp===date?'now7 ':'')+(games.length?'match7':'')+'"><time>'+i+'</time>'+games.map(t=>'<small class="score7'+esc(t.res||'')+'">'+esc(t.played?score6(t):join5([t.opp,t.home===true?'홈':t.home===false?'원정':'']))+'</small>').join('')+'</div>'
 }
 return line(choices7('Calendar',months,'월 선택',months.indexOf(date.slice(0,7))),tab('game4','매치데이'))+'<div class="cal7">'+html+'</div>'
}
function trend7(){
 const subject=who(sel.zJDGrowth)||first;
 if(!subject)return empty('선수 기록 대기');
 const xs=allYears.map(h=>[h.s,h.r.find(t=>t[0]===subject.id)]).filter(a=>a[1]),opts=['출전','골','도움','평점'],j=choose7('Stat',opts);
 const col=[3,4,5,8][j],max=Math.max(1,...xs.map(a=>+a[1][col]||0));
 return line(person('JDGrowth',subject.id,'선수'),choices7('Stat',opts,'기록 항목'))+ '<div class="historyBars7">'+xs.map(([s,r])=>'<div>'+esc(s)+trace7(+r[col]||0,max)+'<b>'+esc(r[col]??'—')+'</b></div>').join('')+'</div>'+note(xs.length<2?'같은 선수를 두 시즌 이상 보관하면 변화가 나타납니다.':'앨범에 기록이 있는 시즌만 표시합니다.')
}
function tactics7(){
 const source=matches100().filter(t=>t.season===season&&t.auto),shapes=analysis().group('auto',source);
 return (shapes.length?shapes.map(([s,f])=>{
  const rec=summary(f),per=Math.round(100*rec.W/f.length);
  return '<div class="shape7">'+badge7('전형',s)+trace7(per,100)+badge7('승률',per+'%')+badge7('득실차',rec.gf-rec.ga)+badge7('표본',f.length+'경기')+'</div>'
 }).join(''):empty('전형이 확인되는 경기 보고서가 없습니다.'))+note('같은 시즌, 보고서에서 확인한 전형 기준입니다. 대진과 선수 구성이 달라질 수 있어요.')+line(tab('tactic4','축구 DNA'),tab('council','코치진과 검토'))
}
function compare7(){
 const a=m.pool.slice(0,400),arr=a.map(q=>join5([q.name,q.club,q.pos]));
 if(!arr.length)return empty('공개 스카우트 후보가 없습니다.');
 const i=choose7('L',arr),b=a.filter((_,k)=>k!==i),other=arr.filter((_,k)=>k!==i),j=choose7('R',other);
 const comp=[a[i],b[j]].filter(Boolean);
 return line(choices7('L',arr,'후보 A'),other.length?choices7('R',other,'후보 B'):'')+rail6(...comp.map(x=>card6(join5([x.club,x.pos]),x.name,join5([mark7(x.age,'세'),fmt6(x),x.value,mark7(x.avg??x.rating,'점')]))))+note('표시 가치는 예상 이적료와 다릅니다. 소속 리그와 누적 기간을 함께 확인하세요.')
}
function future7(){
 const opts=['이번 시즌','한 시즌 뒤','두 시즌 뒤','세 시즌 뒤','다섯 시즌 뒤'],v=choose7('Years',opts,2),n=[0,1,2,3,5][v],sq=roster.filter(q=>q.sq&&Number.isInteger(q.sq.age)&&q.sq.age>0&&q.sq.age<70);
 const cells=['골키퍼','수비','중원','공격','미분류'].map((t,i)=>{
  const a=sq.filter(q=>({GK:0,CB:1,FB:1,CM:2,AM:2,W:3,ST:3}[X.role200(q.sq)]??4)===i);
  const young=tally7(a,q=>q.sq.age+n<=21),old=a.filter(q=>q.sq.age+n>=30);
  return a.length?card6(t+' · '+a.length+'명','30세 이상 '+old.length+'명',join5(['21세 이하 '+young+'명',old.slice(0,4).map(t=>t.name).join(' · ')])):''
 });
 return line(choices7('Years',opts,'가정 시점',2))+rail6(...cells)+note('현재 나이가 있는 '+sq.length+'명이 모두 남는 가정입니다. 이적과 은퇴, 능력 변화는 예측하지 않습니다.')
}
function studio7(){
 const tabs=['오늘','경기 달력','선수 성장','전형별 성적','후보 비교','세대교체'],k=choose7('Studio',tabs),fn=[()=>'',timetable7,trend7,tactics7,compare7,future7];
 action('cast7',()=>{sel.broadcast7=!sel.broadcast7});
 const ui=line(choices7('Studio',tabs,'스튜디오'),yes('cast7',sel.broadcast7?'기본 화면':'큰 화면'),tab('council','감독 회의'));
 const cast=sel.broadcast7?'<div class="cast7">'+badge7('최근 경기',g?score6(g):'대기')+badge7('다음 상대',m.next[0]?.opp||'대기')+badge7('리그',d.division||'대기')+'<button type="button" id="full7">전체 화면</button><small id="fullStatus7" role="status"></small></div>':'';
 return pane7(ui+cast+fn[k]()+(k===0?digest7():''),'studio7')
}
function matchCinema7(){
 const nx=m.next[0],phases=['입장 전','원정 응원석','마지막 휘슬','기념 촬영'],k=choose7('Shot',phases);
 const current=k<2?nx:g,h=latest;
 if(!current)return pane7(line(choices7('Shot',phases,'경기 장면'))+note('해당 시점의 대진을 기다립니다.'));
 const type=/결승|\bfinal\b/i.test(current.comp||'')&&!/준결승|semi|quarter/i.test(current.comp)?'결승':get7('derby',current.opp).length||history('w5rival').some(t=>t.values[0]===current.opp)?'더비':current.comp;
 const score=k<2?current.opp+'전':score6(current);
 const copy=[['구장으로 향하는 길','경기장 앞에서 모이는 서포터즈'],['원정 블록','원정 깃발이 관중석에 오릅니다.'],['경기 종료',g?.res==='W'?'승리의 함성':g?.res==='L'?'다음 경기를 기다리며':'승부를 가리지 못한 날'],['경기 사진첩',day6(current)]][k];
 const visual={...cityModel5(h),spots:[],life6:true,shop7:true,zoom:[1.28,2.05,1.64,1.22][k],focus:[[0,0],[1.3,0],[0,0],[0,0]][k],pre6:k<2,post6:k>=2?g?.res:'',derby:type==='더비',hour:[2,3,4,3][k],festival:k>=2&&g?.res==='W',quiet:true};
 memo.movie7=visual;
 action('scene7',()=>film(phases.map((tag,i)=>{const v=i<2?nx:g;if(!v)return null;return scene(day6(v),tag,i<2?v.opp+'전':score6(v),v.comp,{visual3:{...visual,zoom:[1.15,2,1.68,1.2][i],pre6:i<2,post6:i>=2?g.res:'',focus:i===1?[1,0]:[0,0],hour:[1,3,4,3][i],festival:i>=2&&g.res==='W'}})}).filter(Boolean),'매치데이 · 다음 경기와 지난 결과'));
 return pane7(wrap5('매치데이 시네마 · 다음 경기와 지난 결과',line(choices7('Shot',phases,'경기 장면'),yes('scene7','장면 재생'))+'<div class="cine7"><canvas width="864" height="422" id="match7"></canvas><div><small>'+esc(join5([day6(current),type,copy[0]]))+'</small><h2>'+esc(score)+'</h2><p>'+esc(copy[1])+'</p></div></div>','cine7'))
}
function camera7(){
 const angles=['남동쪽','북동쪽','북서쪽','남서쪽'],sites=['도시 전경','구장 앞','역 광장','강 건너','관중석'],build=['현재 모습','기초 공사','관중석 증축','마감 공사'];
 const dest=choose7('Cam',sites),spin=choose7('Angle',angles),stage=choose7('Build',build);
 const hero=first?.name;
 Object.assign(view,{spin7:spin,build7:stage,shop7:true,face7:hero,scaffold:!!stage,preview7:!!sel.ambient7});
 if(dest&&!sel.pan4&&!sel.focus4){view.focus=[[0,0],[.72,1],[3,0],[.2,3.1],[0,0]][dest];view.zoom=[1,1.8,1.75,1.45,2.24][dest];if(dest===4)view.open=true}
 action('watch7',()=>{sel.ambient7=!sel.ambient7;sel.tour5=false;sel.pause3=false});
 return pane7(line(choices7('Angle',angles,'시점'),choices7('Cam',sites,'카메라'),choices7('Build',build,'공사 상상도'),mini4?'':yes('watch7',sel.ambient7?'감상 종료':'도시 감상'))+(stage?note('선택한 공사 장면은 가상 연출입니다.'):''),'camera7')
}
function bindDirector7(){
 for(const el of $('main').querySelectorAll('[data-px7]'))badgePlayer7(el,badgeList7[+el.dataset.px7]);
 const old=$('#archive7');if(old){const badge=recall5('ground',when.s),color=validHex(badge[1])?badge[1]:validHex(when.col)?when.col:theme.kit;
  district3(old,{...cityModel5(when),colors:[color,validHex(badge[2])?badge[2]:theme.trim]})}
 const screen=$('#match7');if(screen&&memo.movie7)district3(screen,memo.movie7);
 const big=$('#full7'),root=$('main').parentElement;
 if(mode==='desk3'&&sel.broadcast7){
  root.classList.add('castMode7');
  X.cleanup200(()=>{root.classList.remove('castMode7');if(root.dataset.fullscreen7&&document.fullscreenElement===document.documentElement)document.exitFullscreen().catch(()=>{})})
 }
 if(big)big.onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else{await document.documentElement.requestFullscreen();root.dataset.fullscreen7='active'}}
  catch(e){const msg=$('#fullStatus7');if(msg)msg.textContent='전체 화면 권한이 없어 넓은 화면을 유지합니다.'}
 };
 const ai=$('#staffOpen7');if(ai){
  const panel=$('#coach20');
  if(!panel||!panel.querySelector('[data-a=send20]')){ai.disabled=true;ai.textContent='현재 설정 · 기기 분석 사용'}
  else ai.onclick=()=>{panel.open=true;panel.querySelector('[data-a=brief20]')?.click();panel.scrollIntoView({block:'start'});$('#question20')?.focus({preventScroll:true})}
 }
}
function director7(){
 const parts={desk3:studio7,game4:matchCinema7,life4:identity7,boss4:balance7,fans4:voting7,museum4:hall7,finale:seasonMovie7};
 return Object.hasOwn(parts,mode)?parts[mode]():''
}


 const role3=({council:'coach',inside4:'history',life4:'player',boss4:'memoir',fans4:art?'fan':'board',game4:art?'tv':'film',press4:art?'interview':'history',museum4:'history',tactic4:art?'coach':'board',metro:art?'fan':'history',bowl:'history',promise:'player',feud:art?'review':'history',academy3:art?'academy':'history',tv3:art?'tv':'film',quest:'board',design:'history',desk3:art?'coach':'board',finale:'memoir'})[mode];
 function view3(){
  const body=({council:team7,inside4,life4,boss4,fans4,game4,press4,museum4,tactic4,metro,bowl:stadium,promise:promises,feud,academy3,tv3,quest,design,desk3,finale})[mode]();
  return css200()+'<style>'+ "\n#y13 .dc7{display:grid;gap:.9em;container-type:inline-size;min-width:0;text-align:left;line-height:1.48}\n#y13 .dc7 *{min-width:0;word-break:keep-all;overflow-wrap:anywhere;box-sizing:border-box}\n#y13 .dc7 :is(h2,h3,p){margin:0;color:inherit}\n#y13 .dc7 :is(h2,h3){line-height:1.22;letter-spacing:-.045em}\n#y13 .dc7 h2{font-size:clamp(1.55em,3.25cqi,2.75em);margin:.26em 0 .36em}\n#y13 .dc7 small{display:block;font-size:.9em;letter-spacing:.02em;color:var(--mut)}\n#y13 .dc7 .yl{margin:0}\n#y13 .dc7 .ctl20{flex:1 1 10em;margin:0;display:grid;gap:.35em}\n#y13 .dc7 select{max-width:100%;width:100%;font-size:1em}\n#y13 .dc7 button{min-height:2.2em;height:auto;white-space:normal}\n#y13 .dc7 :is(.talk7,.player7,.prize7){position:relative;display:flex;align-items:center;gap:1.6em;justify-content:space-between;border-radius:12px;border:1px solid #fff2;background:linear-gradient(110deg,#141d30 8%,color-mix(in srgb,var(--kit7) 65%,#101524));padding:1.35em 1.75em;color:#fff;isolation:isolate;overflow:hidden}\n#y13 .dc7 :is(.talk7,.player7,.prize7):after{content:\"\";inset:0 0 0 50%;position:absolute;z-index:-1;background:repeating-linear-gradient(-55deg,#fff0 0 25px,#ffffff09 25px 52px)}\n#y13 .dc7 :is(.talk7,.player7,.prize7,.cine7) small{color:#ffd691}\n#y13 .dc7 .talk7 p{color:#dae2ec}\n#y13 .dc7 .board7{flex:0 1 13em;transform:rotate(-6deg);margin:-1em 1em}\n#y13 .board7 svg{display:block;width:100%;stroke-width:1.3;stroke:#c5dfcd99;fill:none}\n#y13 .board7 rect{fill:#0b393999}\n#y13 .board7 .man7{fill:#ffe6bd;stroke:#162733}\n#y13 .board7 .focus7{fill:#65ffcf;stroke:white}\n#y13 .board7 .arrow7{stroke:#65ffcf;stroke-width:2.1}\n#y13 .staff7,#y13 .verdict7,#y13 .evidence7,#y13 .cast7{border:1px solid var(--line);background:var(--panel);padding:1.15em 1.35em;border-radius:9px}\n#y13 .dc7 .staff7{border-top:3px solid #74b5d2}\n#y13 .dc7 .staff7:nth-child(2){border-top-color:#ea945c}\n#y13 .dc7 .staff7:nth-child(3){border-top-color:#58c4b5}\n#y13 .staff7 b,#y13 .verdict7 strong{display:block;font-size:1.21em;margin:.22em 0 .45em;line-height:1.45}\n#y13 .dc7 .staff7 p{color:var(--mut)}\n#y13 .verdict7{background:linear-gradient(120deg,#15413e,#13323a);color:#ecfbf8}\n#y13 .dc7 .verdict7 small{color:#8ce5c9}\n#y13 .dc7 .rail6{grid-template-columns:repeat(auto-fit,minmax(min(17em,100%),1fr))}\n#y13 .dc7 :is(.evidence7,.cast7,.shape7){display:flex;gap:.9em;flex-wrap:wrap;align-items:center}\n#y13 .dc7 .pill7{flex:1 1 7em;display:grid;text-align:left;gap:.16em}\n#y13 .pill7 strong{font-variant-numeric:tabular-nums;font-size:1.2em}\n#y13 .player7>div,#y13 .prize7>div{flex:1}\n#y13 .dc7 .px7{display:block;width:6.5em;max-width:29%;height:auto;image-rendering:pixelated;border-radius:5px;box-shadow:0 5px 10px #13121a40}\n#y13 .dc7 .player7 .px7{width:8.1em}\n#y13 .dc7 .prize7{background:radial-gradient(ellipse at 5% 22%,#985919,#4d331f,#1e2231)}\n#y13 .dc7 .history7{display:grid;grid-template-columns:3fr 1fr;gap:.8em}\n#y13 .history7 canvas,#y13 .cine7 canvas{display:block;width:100%;height:auto;image-rendering:pixelated;border-radius:8px}\n#y13 .jersey7{display:grid;place-content:center;gap:.4em;background:var(--panel);border-radius:8px;justify-items:center;text-align:center}\n#y13 .jersey7:before{content:\"\";width:min(9em,15cqi);aspect-ratio:1;background:repeating-linear-gradient(90deg,#fff2 0 11%,transparent 11% 21%),var(--season7);clip-path:polygon(32% 0,41% 7%,58% 7%,68% 0,100% 19%,89% 42%,77% 36%,77% 100%,23% 100%,23% 36%,10% 42%,0 19%)}\n#y13 .jersey7 span{font-size:.86em;color:var(--mut)}\n#y13 .dc7 .cal7{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}\n#y13 .cal7>b{padding:.3em;text-align:center;color:var(--mut)}\n#y13 .cal7>div{min-height:4.5em;background:var(--panel);padding:.48em;border:1px solid var(--line);border-radius:5px;font-variant-numeric:tabular-nums}\n#y13 .cal7>div.match7{background:color-mix(in srgb,var(--kit7) 32%,var(--panel))}\n#y13 .cal7>div.now7{border-color:var(--acc)}\n#y13 .cal7 small{color:var(--fg);font-size:.88em}\n#y13 .cal7 .score7W{color:var(--mint)}\n#y13 .cal7 .score7L{color:var(--bad)}\n#y13 .historyBars7>div{display:grid;grid-template-columns:7em 1fr 4em;align-items:center;gap:.85em;margin:.75em 0}\n#y13 .measure7{background:#91acbe22;height:.86em;border-radius:4px;overflow:hidden;flex:4 1 12em}\n#y13 .measure7 i{height:100%;display:block;background:linear-gradient(90deg,#287d8f,var(--mint));border-radius:4px}\n#y13 .dc7 .cine7{border-radius:9px;position:relative;overflow:hidden;margin-top:.85em}\n#y13 .cine7>div{background:linear-gradient(transparent,#070d20ea);color:white;position:absolute;padding:12% 4% 3%;inset:auto 0 0}\n#y13.castMode7[open]{max-width:none!important;width:98vw!important;height:97vh!important;max-height:none!important}\n#y13.castMode7 .cast7{font-size:1.26em;background:linear-gradient(100deg,#1a2935,#1c3849)}\n#y13.castMode7 .fives3,#y13.castMode7 .columns3{font-size:1.18em}\n#y13 .camera7 .ctl20{flex:1 1 8em}\n#y13.ypixel .dc7 :is(.talk7,.staff7,.player7,.verdict7){border-radius:4px}\n@container (max-width:550px){#y13 .dc7 .board7{display:none}#y13 .dc7 :is(.talk7,.player7,.prize7){padding:1em;gap:.75em}#y13 .cal7>div{font-size:.85em;padding:.2em}#y13 .dc7 .cal7 small{word-break:break-all}#y13 .dc7 .history7{grid-template-columns:1fr}#y13 .dc7 .jersey7{padding:.6em}#y13 .dc7 .cine7 p{display:none}#y13 .dc7 .evidence7{gap:.6em;padding:.82em}#y13 .dc7 .evidence7 .pill7{flex:1 1 40%}}\n\n"+ "\n#y13 .living6{display:grid;gap:.84em;container-type:inline-size;text-align:left;line-height:1.52}\n#y13 :is(.living6,.walk6) :is(p,h2,h3,b,small,time,span){word-break:keep-all;overflow-wrap:anywhere}\n#y13 .living6 :is(p,h2,h3){margin:0;line-height:1.45}\n#y13 .living6 small,#y13 .walk6 small{display:block;font-size:.9em;color:var(--mut)}\n#y13 .living6 .lead6{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:1em;padding:1.28em 1.55em;background:linear-gradient(108deg,#101f31 5%,color-mix(in srgb,var(--club6) 58%,#162131));border:1px solid #ffffff28;border-radius:10px;color:#fff;isolation:isolate;position:relative;overflow:hidden}\n#y13 .living6 .lead6>div{flex:1 1 19em}\n#y13 .living6 .lead6:before{content:'';position:absolute;inset:-100% -44% -100% 40%;background:repeating-linear-gradient(124deg,transparent 0 27px,#ffffff06 28px 52px);z-index:-1}\n#y13 .living6 .lead6 small{color:#ffd891;font-weight:700;letter-spacing:.07em}\n#y13 .living6 .lead6 p{color:#e3e6ed}\n#y13 .living6 .lead6 h2{font-size:clamp(1.35em,3.1cqi,2.05em);letter-spacing:-.038em;color:white;margin:.13em 0 .21em}\n#y13 .living6 .lead6 label{flex:0 1 17em}\n#y13 .living6 .lead6 button,#y13 .living6 .lead6 select{max-width:100%}\n#y13 .rail6,#y13 .duo6{display:grid;gap:.75em;grid-template-columns:repeat(auto-fit,minmax(min(15em,100%),1fr))}\n#y13 .tile6,#y13 .events6,#y13 .walk6,#y13 .bars6{background:var(--panel);border:1px solid var(--line);padding:1.1em 1.25em;border-radius:9px;margin:0}\n#y13 .tile6{display:flex;flex-direction:column;gap:.35em;align-items:start;min-width:0}\n#y13 .living6 .tile6 p{font-size:.95em;color:var(--mut);margin-bottom:.6em}\n#y13 .living6 .tile6 button{margin-top:auto}\n#y13 .living6 .tile6 h3{font-size:1.2em;color:var(--fg)}\n#y13 .tile6>small{color:var(--acc)}\n#y13 .living6 .events6{list-style:none;margin:0}\n#y13 .living6 .events6:empty{display:none}\n#y13 .living6 .events6 li{display:grid;align-items:baseline;grid-template-columns:minmax(5.5em,19%) 1fr;padding:.65em 0;gap:.7em}\n#y13 .living6 .events6 div{position:relative;border-left:1px solid var(--line);padding-left:1.2em}\n#y13 .living6 .events6 div:before{position:absolute;left:-.24em;top:.55em;background:var(--acc);width:.47em;height:.47em;border-radius:50%;content:''}\n#y13 .events6 time{color:var(--acc);font-size:.88em;font-variant-numeric:tabular-nums}\n#y13 .living6 .bars6>div{display:grid;grid-template-columns:9em minmax(3em,2fr) 4.5em minmax(5em,1fr);gap:1em;align-items:center;padding:.52em 0}\n#y13 .bar6{background:#ffffff18;height:.62em;border-radius:1em}\n#y13 .bar6 i{background:linear-gradient(90deg,var(--mint),var(--acc));height:100%;display:block;border-radius:1em}\n#y13 .rmap6{min-height:20em;border:1px solid var(--line);border-radius:9px;position:relative;background:repeating-radial-gradient(ellipse at center,#ffffff14 0px,#ffffff14 1px,transparent 1px,transparent 31px),linear-gradient(150deg,#152a35,#151926)}\n#y13 .rmap6 svg{position:absolute;width:100%;height:100%;inset:0}\n#y13 .rmap6 b,#y13 .rmap6 span{position:absolute;transform:translate(-50%,-50%);max-width:31%;text-align:center;left:50%;top:50%}\n#y13 .rmap6 b{padding:.6em .75em;border-radius:6px;background:color-mix(in srgb,var(--club6) 56%,#192439);color:white}\n#y13 .living6 .rmap6 button{white-space:normal;max-width:100%;font-size:.93em;padding:.5em}\n#y13 .living6 .paper6{padding:1.25em 2.1em;background:#f4edda;color:#242026;border:1px solid #c2b5a1;border-radius:5px;font-family:Georgia,'Noto Serif KR',serif}\n#y13 .living6 .paper6>div{padding:.46em 0;border-block:3px double currentColor;font-weight:700;letter-spacing:.08em}\n#y13 .living6 .paper6 h2{font-size:clamp(1.55em,4cqi,2.5em);margin:.44em 0 .25em;color:#311728}\n#y13 .living6 .paper6 p{color:#37323b;margin:.5em 0}\n#y13 .living6 .paper6 hr{border:0;border-top:1px solid #807668;margin:1em 0}\n#y13 .y6tag{color:var(--mint)}\n#y13 .tie6{display:grid;gap:.7em}\n#y13 .walk6{display:grid;gap:.55em;padding:.7em 1em}\n#y13 .app3 .walk6 .yl{margin:0}\n#y13.yink .living6{font-family:system-ui,sans-serif;letter-spacing:-.014em}\n#y13.yink .living6 .lead6{border-left:4px solid var(--acc)}\n#y13.ypixel .living6 :is(.lead6,.tile6){border-radius:3px;box-shadow:0 3px 0 #0b11234d}\n@container (max-width:560px){#y13 .living6 .bars6>div{grid-template-columns:7em 1fr 3em;gap:.46em}#y13 .living6 .bars6 small{grid-column:1/-1}#y13 .living6 :is(.events6,.bars6,.lead6,.paper6){padding:1em}#y13 .living6 .rmap6{font-size:.89em;min-height:25em}#y13 .living6 .rmap6 button{padding:.45em .2em}}\n\n"+ "\n#y13 .app3 :is(.focus5,.pass5,.fold5,.skin5,.points5,.walk5,.models5,.kits5,.near5,.headline5){max-width:100%;min-width:0;word-break:keep-all;overflow-wrap:anywhere}\n#y13 .app3 .focus5,#y13 .app3 .pass5{position:relative;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:1em;padding:1.3em 1.55em;border-radius:9px;background:linear-gradient(105deg,#152633 20%,color-mix(in srgb,var(--club5) 55%,#162b3b));border-left:5px solid var(--club5);color:#fff}\n#y13 .app3 .focus5>div:first-child,#y13 .app3 .pass5>div:first-child{flex:1 1 19em}\n#y13 .app3 .focus5 :is(p,small),#y13 .app3 .pass5 small,#y13 .app3 .headline5 :is(small,p){color:#ede6d5}\n#y13 .app3 .focus5 h2,#y13 .app3 .pass5 h2,#y13 .app3 .headline5 h2{color:#fffaf2;margin:.28em 0;font:800 1.6em/1.25 system-ui;letter-spacing:-.04em}\n#y13 .app3 .fold5{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:0;overflow:hidden}\n#y13 .app3 .fold5>summary{padding:.95em 1.18em;font-weight:750;cursor:pointer;color:var(--acc)}\n#y13 .app3 .fold5[open]>summary{border-bottom:1px solid var(--line)}\n#y13 .app3 .fold5>div{display:grid;grid-template-columns:minmax(0,1fr);gap:13px;padding:1em 1.15em}\n#y13 .app3 .walk5,#y13 .app3 .models5,#y13 .app3 .kits5,#y13 .app3 .points5{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(min(15em,100%),1fr))}\n#y13 .app3 .walk5{grid-template-columns:repeat(auto-fit,minmax(min(5.1em,100%),1fr));gap:4px}\n#y13 .app3 .walk5>span,#y13 .app3 .points5>article{display:grid;gap:.35em;background:var(--bg);border-radius:5px;align-content:center;padding:.8em;text-align:center;font-size:.94em}\n#y13 .app3 .walk5 .now5,#y13 .app3 .walk5 .now5 small,#y13 .app3 [data-sound5][aria-pressed=true]{background:var(--acc);color:var(--bg)}\n#y13 .app3 .voice5{display:grid;gap:.3em;border-left:2px solid var(--acc);padding:0 1em;margin:1em 0}\n#y13 .app3 .models5 figure,#y13 .app3 .kits5 figure{margin:0;background:var(--bg);border-radius:7px;overflow:hidden}\n#y13 .app3 .models5 canvas{display:block;width:100%;image-rendering:pixelated}\n#y13 .app3 .models5 figcaption,#y13 .app3 .kits5 figcaption{padding:.8em 1em}\n#y13 .app3 .kits5{grid-template-columns:repeat(auto-fit,minmax(min(10em,100%),1fr))}\n#y13 .app3 .kits5 figure{padding-top:1em;text-align:center}\n#y13 .app3 .kits5 small{display:block}\n#y13 .app3 .pass5{background:linear-gradient(110deg,var(--paper5) 20%,var(--kit5));border-left:5px solid var(--kit5)}\n#y13 .app3 .pass5>div:last-child{display:flex;align-items:center;gap:.85em;padding-left:1.5em;border-left:2px dashed #fff7;font:700 .94em system-ui}\n#y13 .app3 .pass5 h2 span{color:#ffde98;font-family:monospace;margin:0 .4em}\n#y13 .app3 .points5>article{background:var(--panel);border-top:2px solid var(--mint);padding:1.05em;text-align:left}\n#y13 .app3 .points5 small{color:var(--mint)}\n#y13 .app3 .near5{display:flex;gap:7px;flex-wrap:wrap}\n#y13 .app3 .near5 span{border:1px solid var(--line);padding:.48em .8em;color:var(--acc);border-radius:4px}\n#y13 .app3 #guide5:empty{display:none}\n#y13 .app3 #guide5{color:var(--acc);font-weight:bold}\n#y13 .app3 .skin5{display:grid;gap:13px;grid-template-columns:minmax(0,1fr);color:var(--fg)}\n#y13 .app3 .skin5 .title3{background:none;padding:.25em 0 .4em;border:0;border-bottom:1px solid var(--line)}\n#y13 .app3 .skin5 .title3 h2{font-size:1.5em}\n#y13 .app3 .headline5{display:flex;gap:6%;justify-content:space-between;align-items:center;min-height:175px;padding:0 6%;color:#fff;border-radius:12px;overflow:hidden;background:repeating-linear-gradient(-60deg,transparent,transparent 54px,#fff1 54px,#fff1 57px),linear-gradient(115deg,#0a1523 5%,var(--year5) 47%,var(--club4))}\n#y13 .app3 .headline5>div{padding:1.25em 0}\n#y13 .app3 .headline5 .por14,#y13 .app3 .headline5 .portrait14,#y13 .app3 .headline5 svg{height:190px;max-height:none;width:min(33vw,211px);max-width:100%;object-fit:contain;object-position:center bottom;border:0;background:none;border-radius:0;display:block;flex:none;align-self:end}\n#y13 .app3 .headline5 .portrait14{width:100%}\n#y13 .app3 .headline5 h2{font:850 clamp(29px,5vw,64px)/1.12 system-ui;letter-spacing:-.045em;margin:.18em 0}\n#y13 .app3 .skin5.mode5-4{--bg:#070e18;--panel:#111b29;--fg:#e5e1d7;--mut:#b3bccb;--acc:#d7b483;--line:#253447;background:#070e18;padding:1.15em}\n#y13 .app3 .mode5-4 .headline5{filter:brightness(.78)}\n#y13 .app3 .mode5-3 .fives3,#y13 .app3 .mode5-3 .handle4{display:none}\n#y13.wide5[open]{width:96vw;max-width:96vw;height:95vh;max-height:95vh}\n@container(min-width:1340px){\n #y13 .app3 .skin5:is(.mode5-1,.mode5-2){grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);align-items:start;column-gap:1.2em}\n #y13 .app3 .skin5:is(.mode5-1,.mode5-2)>*{grid-column:1/-1}\n #y13 .app3 .skin5:is(.mode5-1,.mode5-2) .headline5{grid-column:1;grid-row:3}\n #y13 .app3 .skin5:is(.mode5-1,.mode5-2)>.fold5{grid-column:2;grid-row:3/6}\n #y13 .app3 .skin5:is(.mode5-1,.mode5-2)>.stat4,#y13 .app3 .skin5:is(.mode5-1,.mode5-2)>.brief4{grid-column:1}\n}\n@container(max-width:630px){\n #y13 .app3 .headline5{padding:0 4%;min-height:134px;gap:3%}\n #y13 .app3 .headline5 .por14,#y13 .app3 .headline5 svg,#y13 .app3 .headline5 .portrait14{height:132px}\n #y13 .app3 .focus5,#y13 .app3 .pass5,#y13 .app3 .fold5>div{padding:.85em}\n #y13 .app3 .pass5>div:last-child{border:0;padding:0}\n #y13 .app3 .points5{gap:5px}\n}\n\n"+"#y13 .app3{gap:14px;display:grid;container-type:inline-size;max-width:100%;min-width:0;overflow-wrap:anywhere}\n#y13 .app3 *{box-sizing:border-box;min-width:0}\n#y13 .app3 .nav3{display:grid;grid-template-columns:repeat(10,1fr);gap:5px}\n#y13 .nav3 button{line-height:1.3;min-height:38px;font-size:.94em;padding:6px 3px}\n#y13 .nav3 button.sel{background:var(--acc);color:var(--bg)}\n#y13 .map3{margin:0;border:1px solid var(--line);background:#17182b;position:relative;border-radius:10px;overflow:hidden}\n#y13 .map3 canvas{display:block;width:100%;height:auto;cursor:pointer;image-rendering:pixelated}\n#y13 .map3 figcaption,#y13 .title3,#y13 .frame3>div,#y13 .hero3{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between}\n#y13 .map3 figcaption{color:#f6ebda;padding:10px 15px;font-size:1em}\n#y13 .map3 figcaption span{color:#ffcd8a}\n#y13 .title3,#y13 .frame3{padding:1.3em 1.45em;background:linear-gradient(113deg,#162132,#253346 75%,#38454d);border-radius:12px;color:#fffaef;border:1px solid #839eae55}\n#y13 .app3 h2{font-size:clamp(22px,4cqw,35px);letter-spacing:-.036em;margin:.32em 0;color:#fff8ea;line-height:1.24}\n#y13 .app3 p{margin:.28em 0;line-height:1.58}\n#y13 .title3 p{color:#dce1e3}\n#y13 .title3 small,#y13 .frame3 small{color:#f2c48a;letter-spacing:.14em;font-weight:700;font-size:.85em}\n#y13 .frame3>div{justify-content:flex-start}\n#y13 .app3 summary{cursor:pointer;padding:.6em 0;color:var(--acc);line-height:1.5}\n#y13 .app3 progress{accent-color:#62b59a;width:100%}\n#y13 .app3 .ctl20,#y13 .app3 input,#y13 .app3 select{max-width:100%}\n#y13 .app3 input[type=color]{padding:3px;width:80px;height:38px}\n#y13 .broadcast3{display:grid;grid-template-columns:minmax(0,44%) minmax(0,1fr);gap:18px}\n#y13 .broadcast3 canvas{max-width:100%;border-radius:10px;box-shadow:0 8px 24px #0002}\n#y13 .broadcast3>div,#y13 .desk3{display:grid;align-content:start;gap:14px}\n#y13 .desk3{font-family:system-ui,sans-serif;background:#101b26;border:1px solid #465461;border-radius:12px;color:#e1eceb;padding:16px;--panel:#1c2a38;--line:#3a4957;--acc:#f5cd91;--fg:#e1eceb;--mut:#b6c5d4;--bg:#101b26}\n#y13 .desk3 .title3{background:none;border:0;padding:.8em}\n#y13 .desk3 h2{font-family:Georgia,serif}\n#y13 .fives3,#y13 .columns3{display:grid;grid-template-columns:repeat(5,1fr);gap:9px}\n#y13 .columns3{grid-template-columns:repeat(auto-fit,minmax(min(274px,100%),1fr))}\n#y13 .fives3 div{border-top:3px solid #a8b0bf;background:#1b2937;text-align:center;padding:.8em}\n#y13 .fives3 .rW{border-color:#64c8a9}\n#y13 .fives3 .rL{border-color:#e28d80}\n#y13 .fives3 b,#y13 .hero3 strong{display:block;font-size:1.4em;color:#fff4dd}\n#y13 .hero3{justify-content:flex-start;padding:.5em 0}\n#y13 .hero3 .no3{display:grid;place-items:center;background:var(--shirt);color:white;border-radius:50%;font-size:1.6em;width:60px;height:60px}\n#y13 .hero3 img,#y13 .title3 img{width:72px;height:80px;object-fit:cover}\n@container(max-width:805px){#y13 .app3 .nav3{grid-template-columns:repeat(5,1fr)}#y13 .broadcast3{grid-template-columns:1fr}#y13 .broadcast3 canvas{max-width:min(340px,100%);margin:auto}}\n@container(max-width:500px){#y13 .app3 .nav3{grid-template-columns:repeat(4,1fr)}#y13 .nav3 button{font-size:.84em}#y13 .desk3{padding:8px}#y13 .fives3{display:flex;flex-wrap:wrap}#y13 .fives3 div{flex:1 1 76px}#y13 .map3 figcaption{gap:6px}#y13 .title3{padding:1em}}\n"+"#y13 .app3{gap:12px;--brand4:#f3c781;--cool4:#91dcc8}\n#y13 .app3 .nav3{display:grid;grid-template-columns:repeat(9,minmax(0,1fr));gap:4px;padding:4px;background:#14172790;border:1px solid #bec7ed20;border-radius:10px}\n#y13 .app3 .nav3 button{border:1px solid transparent;background:transparent;color:var(--mut);font-size:.9em;min-height:31px;padding:.28em .22em}\n#y13 .app3 .nav3 button:hover{border-color:var(--brand4);color:var(--brand4)}\n#y13 .app3 .nav3 button.sel{background:var(--brand4);color:#222032;font-weight:bold}\n#y13 .app3 button:focus-visible,#y13 .app3 canvas:focus-visible{outline:2px solid var(--cool4);outline-offset:-3px}\n#y13 .app3 .hint4{font-size:.88em;color:var(--mut)}\n#y13 .map3 canvas{cursor:grab}\n#y13 .map3 canvas:active{cursor:grabbing}\n#y13 .interior4{width:100%;height:auto;image-rendering:pixelated;border:1px solid #ffd78654;border-radius:12px}\n#y13 .band4{display:flex;flex-wrap:wrap;align-items:center;gap:16px;padding:1.25em 1.6em;background:linear-gradient(112deg,#20293d,#162434);border-radius:11px;position:relative;overflow:hidden;color:#e7e8ed}\n#y13 .band4>div:first-of-type{flex:1 1 225px}\n#y13 .band4 .strip4{position:absolute;left:0;top:0;width:8px;height:100%;background:repeating-linear-gradient(155deg,var(--k4) 0 22px,var(--t4) 22px 30px)}\n#y13 .band4 small,#y13 .fanGrid4 small,#y13 .live4 small{letter-spacing:.1em;color:var(--brand4);font-weight:bold}\n#y13 .band4 svg{max-width:96px;max-height:100px}\n#y13 .band4 img{max-height:116px;object-fit:contain}\n#y13 .log4 article{display:grid;grid-template-columns:105px 1fr;position:relative;align-items:baseline;gap:1.8em;padding:.72em .6em .85em;border-bottom:1px solid #8790b52d}\n#y13 .log4 small{display:block;font-size:.91em;color:var(--mut)}\n#y13 .log4 article:after{content:\"\";width:9px;height:9px;border-radius:50%;background:var(--cool4);position:absolute;top:1.08em;left:calc(105px + 1em)}\n#y13 .log4 strong{color:var(--fg);display:block;margin-bottom:4px}\n#y13 .fanGrid4{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(248px,100%),1fr))}\n#y13 .fanGrid4 article{background:linear-gradient(125deg,#202a3b,#253047);color:#f6f1e6;border-radius:10px;padding:1.3em;border:1px solid #eee2;line-height:1.6}\n#y13 .fanGrid4 article strong{display:block;font-size:1.2em}\n#y13 .fanGrid4 article svg{display:block;margin:0 auto 1em;max-width:130px}\n#y13 .flag4{padding:1.4em 1em;border-top:7px solid;border-bottom:7px solid;text-align:center;color:white;font-weight:900;text-shadow:1px 2px 3px #111;font-size:clamp(20px,3.6cqw,36px);letter-spacing:.04em;background-image:repeating-linear-gradient(85deg,#fff2 0 2px,#0001 2px 7px)!important}\n#y13 .live4{display:grid;overflow:hidden;border-radius:12px;color:#faf6e8;border:1px solid #fff3;background:#10202e}\n#y13 .live4 canvas,#y13 .live4>div{grid-area:1 / 1 / 2 / 2;align-self:end}\n#y13 .live4 canvas{width:100%;image-rendering:pixelated}\n#y13 .live4>div{background:linear-gradient(transparent,#0c1726ee 55%,#0c1726);padding:5em 1.8em 1.5em}\n#y13 .news4{background:#f7f0dd;color:#202b35;padding:clamp(18px,5cqw,62px);border-radius:4px;font-family:Georgia,serif;line-height:1.65}\n#y13 .news4>div{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;border-top:4px solid #24303a;border-bottom:1px solid #24303a;padding:.7em 0;gap:6px;letter-spacing:.06em}\n#y13 .news4 h2{font-size:clamp(30px,5.4cqw,66px);color:#1e2e32;margin:.68em 0 .32em;font-family:Georgia,serif}\n#y13 .news4 h3,#y13 .news4 small{color:#715337}\n#y13 .news4 blockquote{margin:1.3em 0;border-left:3px solid #a0524d;padding:1em;font-size:1.12em;background:#e9dfc8}\n#y13 .split4{display:grid;grid-template-columns:40% minmax(0,1fr);gap:15px;align-items:start}\n#y13 .split4>div+div{display:grid;gap:12px}\n#y13 .field4{width:100%;position:relative;aspect-ratio:68/94;background:repeating-linear-gradient(#235a4f 0 10%,#1d5248 10% 20%);border-radius:12px;outline:1px solid #efeee68a;outline-offset:-6px;font-family:system-ui}\n#y13 .field4:before,#y13 .field4:after{content:\"\";position:absolute;width:48%;height:15%;top:5px;left:26%;border:1px solid #fff7}\n#y13 .field4:after{bottom:5px;top:auto}\n#y13 .field4 i{position:absolute;left:5px;right:5px;top:50%;height:1px;background:#fff7}\n#y13 .field4 i:before{content:\"\";position:absolute;border-radius:50%;border:1px solid #fff7;width:25%;aspect-ratio:1;left:37.5%;transform:translateY(-50%)}\n#y13 .field4 span{position:absolute;background:#162838;color:#f7f7e8;border:1px solid #e4ebc4aa;font-weight:750;font-size:clamp(10px,1.6cqw,14px);transform:translate(-50%,-50%);padding:.45em;border-radius:7px;z-index:1}\n#y13 .field4 span.focus4{background:var(--brand4);color:#202437}\n#y13 .field4.small4{aspect-ratio:1;max-width:315px;margin:auto}\n#y13 .field4.small4 span{font-size:10px}\n#y13 .desk3{background:radial-gradient(120% 145% at 110% -65%,var(--club4),transparent 75%),#101c27;--panel:#172633;--line:#344655;--fg:#f2f4ed;--mut:#a6b7cb;gap:15px;padding:22px}\n#y13 .desk3 .title3{border-left:4px solid var(--club4);border-radius:0;padding:8px 14px}\n#y13 .desk3 .title3 h2{font:750 clamp(25px,4.8cqw,53px)/1.13 system-ui;letter-spacing:-.05em}\n#y13 .stat4,#y13 .photos4,#y13 .brief4{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}\n#y13 .stat4 div{padding:.75em 1em;border:1px solid #d8e8ef21;background:#0c1824ab;border-radius:9px}\n#y13 .stat4 small,#y13 .photos4 small{display:block;color:#bed0dd}\n#y13 .stat4 b{font-size:clamp(19px,2.8cqw,30px);color:#edf0df;font-variant-numeric:tabular-nums}\n#y13 .brief4{grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));font-size:.93em;color:#d6e4ea}\n#y13 .brief4 b{display:inline-block;margin-right:10px;color:#9cd8bf}\n#y13 .photos4{grid-template-columns:repeat(6,1fr)}\n#y13 .photos4 button{display:grid;gap:5px;justify-items:center;background:#1e3141;border:1px solid #4c5c69;padding:10px 4px;font-size:.9em;color:#fff}\n#y13 .photos4 b{display:grid;place-items:center;background:var(--club4);width:64px;height:64px;border-radius:50%;font-size:22px;color:white;text-shadow:0 1px 3px #000}\n#y13 .photos4 img,#y13 .photos4 .por14{width:68px;height:64px;object-fit:contain}#y13 .photos4 .jersey4{display:block;width:72px;height:64px}\n#y13 .widget4{background:#192937;border-radius:11px;display:grid;align-content:start;border:1px solid #324655;padding:.65em}\n#y13 .desk3 .widget4 .yc{background:transparent;border:none;padding:.45em}\n#y13 .widget4.over4{outline:2px solid #74d9ba}\n#y13 .widget4 .handle4{border:none;background:transparent;color:var(--mut);padding:2px 6px;font-size:.82em;text-align:right;cursor:grab}\n#y13 .graph4{display:flex;align-items:end;padding:10px 0}\n#y13 .graph4>div{width:16.66%;text-align:center}\n#y13 .graph4>div>div{height:128px;display:flex;justify-content:center;align-items:end;gap:3px}\n#y13 .graph4 i{display:block;width:28%;position:relative;background:#85d5b2;font-size:11px;font-style:normal;color:#e9f4fe;line-height:1.2em;text-indent:0;padding-top:0}\n#y13 .graph4 i+i{background:#cc806f}\n#y13 .graph4 small{font-size:.7em}\n@container(max-width:800px){#y13 .app3 .nav3{grid-template-columns:repeat(6,1fr)}#y13 .photos4{grid-template-columns:repeat(3,1fr)}#y13 .split4{grid-template-columns:1fr}#y13 .field4{max-width:360px;margin:auto}}\n@container(max-width:500px){#y13 .app3 .nav3{display:flex;overflow-x:auto;gap:5px;padding:4px;scrollbar-width:thin}#y13 .app3 .nav3 button{flex:none;font-size:.9em;padding:6px 9px}#y13 .desk3{padding:9px}#y13 .stat4{grid-template-columns:repeat(3,1fr)}#y13 .live4>div{grid-area:auto;padding:1em}#y13 .stat4 div{padding:6px}#y13 .log4 article{grid-template-columns:84px 1fr;gap:1.1em}#y13 .log4 article:after{left:90px}#y13 .app3 .yl{max-width:100%}#y13 .desk3 .photos4 button{font-size:.84em}}\n#y13 .graph4 i b{position:absolute;bottom:100%;left:50%;transform:translateX(-50%)}"+'</style><div class="ar30 edition200 app3">'+director7()+enter6()+body+extra5()+'</div>'
 }
 return {role:role3,view:view3,get roles7(){return memo.roles7||[]},get squad7(){return memo.squad7},get stats7(){return memo.stats7},act(n,z){if(mode==='council'&&n[0]==='x')return forward7(n,z);if(n[0]==='j'&&Object.hasOwn(actions,n.slice(1)))return actions[n.slice(1)](z);return false},bind(){
 if(memo.indoor)interior4($('.interior4'),memo.indoor);
 if(mode==='desk3')inkBind4();
 if(mode==='design')for(const k of ['Town','Ground','Pub','Kit','Trim']){
  const el=$('#v100J'+k);el.oninput=()=>{sel.look3={...sel.look3,[k]:el.value}}
 }if(view)district3($('#iso3'),view);binding5();bindDirector7();if(memo.poster)poster($('#poster3'),memo.poster)},facts:()=>({...structuredClone(memo.box||{}),...pure6()}),topic200:mode,get actor200(){return memo.actor||''}}
}


 function act(n,z){
 if(n[0]==='u'&&is200&&n!=='undo')return user200(n.slice(1),z);
  if(n[0]==='x'){const fn=actions[n.slice(1)];if(fn){const result=fn(z);return !['subtitles','report'].includes(n.slice(1))}return false}
 
  if(n==='undo'){const x=log[+z];if(x)remove(x)}
  if(n==='build'&&decks[z]&&cash>=24&&!by('build',z))good('build',z,[decks[z]],decks[z]+' 완공 · 지도에서 확인하세요.');
  if(n==='link'&&first){
   const i=sel.zTie||'0',b=+i>=4?null:second;
   if(b||+i>=4)good('tie',[first.id,b?.id||'0',i].join('/'),[first.id,b?.id||'',i,brief(first.name,96),brief(b?.name,96)],'감독이 기억하는 인연을 남겼어요.')
  }
  if(n==='sing'){delete sel.zSong;delete sel.draftSong;delete sel.draftFlag;good('fan','-',[fav?.id||'',get('Song',80)||song,get('Flag',60)||banner,brief(fav?.name,96)],'응원석을 꾸몄어요.')}
  if(n==='reply')sel.zReply=z;
  if(n==='hall'&&first&&!by('hall',first.id)){
   const a=first.leg||first.sq;good('hall',first.id,[brief(first.name,96),a?.apps!=null?(first.leg?'구단 통산 ':'당시 시즌 ')+fmt(a.apps)+'경기':'감독이 선정한 선수'],'명예의 전당에 이름을 남겼어요.')
  }else if(n==='hall')info('이미 헌액된 선수예요.');
  if(n==='room')good('room','-',['Style','Shelf0','Shelf1','Shelf2','Shelf3'].map(k=>$('[data-v=z'+k+']').value),'서재를 저장했어요.');
  if(n==='answer'){sel.zAnswer=z;delete sel.zPlan}
  if(n==='plan')sel.zPlan=z;
  if(n==='show')film(script().parts,'방송 특집');
  if(n==='mark'||n==='erase'){
   const x=analysis().cur;
   if(n==='mark'){
    const vals=['Mine','Theirs','RB','Used'].map(k=>$('[data-v=z'+k+']').value);
    if(!vals.some(Boolean)){info('저장할 전형이나 선수, 오른쪽 배치를 표시하세요.');return}
    good('dna',x.r,[...vals,x.date+' · '+brief(x.opp,80)],'이 경기의 전술 표시를 저장했어요.')
   }else remove(by('dna',x.r));
   for(const k of ['zMine','zTheirs','zRB','zUsed'])delete sel[k]
  }
  if(n==='pin'&&opp){const t=$('[data-v=zTown]').value;if(+t)good('pin',opp,[t],'원정지를 저장했어요.')}
  if(n==='rank'){
   const t=arr(d.table).filter(x=>x.team===opp);if(t.length===1&&Number.isInteger(t[0].pos)&&t[0].pos>0)good('rank',JSON.stringify([opp,season,date]),[opp,brief(d.division,80),String(t[0].pos)],'오늘의 순위를 기록했어요.')
  }
  if(n==='derby'){delete sel.reply;sel.arc='studio';sel.zShow='3';delete sel.zAnswer;delete sel.aiTopic}
  if(n==='retire'){
   const s=get('Farewell',140);
   if(!sel.zConfirm){sel.zConfirm=true;sel.zFarewell=s;info('한 번 더 누르면 회고에 남겨요.')}
   else {good('end','-',[s]);delete sel.zConfirm;delete sel.zFarewell}
  }
  if(n==='resume')remove(of('end')[0]);
  if(n==='html'){download();return false}
  if(n==='movie')film(memoir(),'감독 자서전');
  return true
 }
 function paint(){
  const c=$('.s30 canvas');if(!c)return;
  const ctx=c.getContext('2d'),fill=(x,y,w,h,k)=>{ctx.fillStyle=k;ctx.fillRect(x,y,w,h)};
  const art=+$('.s30').dataset.room,wood=['#986444','#417696','#6c4868'][art],ink='#211d30',cream='#fff1c9',gold='#ffd170',kit=tint(),green='#389771';
  for(let x=0;x<450;x+=15)fill(x,0,1,144,'#10091933');
  for(let i=0;i<5;i++){fill(0,105+9*i,450,8,wood);for(let x=0;x<450;x+=36)fill(x+13*(i%2),105+9*i,2,8,ink)}
  fill(8,6,132,93,ink);fill(12,10,124,83,['#ffc481','#8bcfdf','#302e63'][art]);fill(99,19,14,14,cream);
  for(let i=0;i<23;i++){const y=42+(i*17%37);fill(11+i*5,y,10,93-y,'#38415e');for(let j=y+4;j<90;j+=6)fill(14+i*5,j,2,2,i%4?gold:cream)}
  for(let i=0;i<3;i++)fill(41+i*32,8,3,85,ink);fill(12,48,125,3,ink);
  for(let i=0;i<4;i++){
   const x=154+i*73,t=+$('[data-v=zShelf'+i+']').value;
   fill(x,13,66,65,ink);fill(x+3,15,60,59,wood);fill(x+5,17,56,55,'#201329ac');fill(x+8,68,50,3,ink);fill(x+20,18,26,2,cream);
   if(t===1){fill(x+16,34,34,15,gold);fill(x+19,37,28,9,ink);fill(x+22,32,22,19,gold);fill(x+28,50,10,11,gold);fill(x+22,60,22,4,gold);fill(x+20,64,26,4,ink);fill(x+25,35,3,10,cream)}
   if(t===2){fill(x+12,31,42,13,kit);fill(x+21,31,24,31,kit);fill(x+28,31,10,4,cream);fill(x+31,40,5,14,cream)}
   if(t===3){fill(x+11,26,44,36,cream);fill(x+14,29,38,29,'#58a3ab');fill(x+14,47,38,11,green);fill(x+26,38,13,17,kit);fill(x+28,32,9,9,'#eeb67a')}
   if(t===4){fill(x+31,35,3,29,green);for(let j=0;j<5;j++)fill(x+19+j%2*14,29+j*5,15,7,j%2?'#7ebd77':green);fill(x+23,54,20,14,'#d77a52')}
   if(t===5){fill(x+20,42,26,26,cream);fill(x+17,47,32,16,cream);for(let j=0;j<5;j++)fill(x+20+j*5,46+(j%3)*7,6,6,ink)}
   if(t===6){fill(x+10,26,46,35,green);fill(x+32,26,1,35,cream);for(let j=0;j<11;j++)fill(x+12+9*(j%5),30+j%3*10,3,3,j%2?kit:cream)}
  }
  fill(210,112,190,25,ink);fill(213,114,184,20,wood);fill(290,78,40,32,kit);fill(220,96,14,10,cream);fill(228,106,181,4,ink);fill(192,104,220,7,'#e9aa64');fill(267,102,49,3,cream);fill(353,98,31,6,green);fill(353,93,31,5,kit);
  for(let j=0;j<4;j++){fill(16+j*23,93+j%2*3,19,20,kit);fill(19+j*23,92+j%2*3,13,2,cream)}fill(12,108,101,18,kit);fill(11,125,102,3,ink)
 }
 function facts(k){
  if(is200)return data200.context;
  if(k==='memoir')return {경력:m.seasons.slice(-10).map(x=>[x.season,x.club,x.division,x.position]),우승:m.cups.slice(-10),구단공식전:summary(m.all)};
  if(k==='board')return {만료임박인원:m.exp.length,유스기록인원:m.pupils.size,성적:summary(m.games)};
  if(k==='interview')return {방송:script().title,자료:script().parts.slice(-4)};
  if(k==='review'&&(mode==='dna'||mode==='lab')){const {group,f:all}=analysis(),f=mode==='lab'?all.filter(x=>(!sel.zComp100||sel.zComp100===x.comp)&&(!sel.zSeason100||sel.zSeason100===x.season)):all;return {감독표시포함_인과추론금지:group('a',f).slice(0,6).map(([s,v])=>[s,v.length,summary(v)]),윙백위:summary(f.filter(x=>x.side==='high')),기본위치:summary(f.filter(x=>x.side==='low'))}}
  if(k==='review'&&['away','tour'].includes(mode))return {상대:opp,맞대결:summary(series)};
  return undefined
 }
 function view(){
 if(is200)return css200()+page200();
  const body=active100?chapters100[mode]():({city,people:relations,fans:terrace,legacy,study,studio,dna,away:atlas,book})[mode]();
  return '<style>'+ "#y13 .ar30{display:grid;grid-template-columns:minmax(0,1fr);gap:14px;overflow-wrap:anywhere;max-width:100%}\n#y13 .rail30{display:flex;gap:6px;flex-wrap:wrap;padding-bottom:12px;border-bottom:1px solid #9994}\n#y13 .ar30 .yc,#y13 .ar30 .yg{margin:0}\n#y13 .ar30 .yg{grid-template-columns:repeat(auto-fit,minmax(min(390px,100%),1fr));align-items:start}\n#y13 .ar30 svg,#y13 .s30 canvas{width:100%;display:block;max-height:340px;image-rendering:pixelated}\n#y13 .ar30 .ctl20{flex:1 1 180px;display:grid;margin:6px 0;gap:4px}\n#y13 .ar30 input{min-width:0;width:100%}\n#y13 .ar30 select,#y13 .ar30 button{max-width:100%;white-space:normal}\n#y13 .ar30 .yr{display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;flex:auto;font-variant-numeric:tabular-nums}\n#y13 .ar30 .yr span{white-space:normal;min-width:0}\n#y13 .n30{font-size:13px;opacity:.84;line-height:1.75;padding:8px 0}\n#y13 .profile30{display:flex;gap:16px;align-items:center;margin-bottom:12px}\n#y13 .profile30 b{display:block;margin-top:6px}\n#y13 .profile30 i{display:grid;place-items:center;width:80px;height:80px;border-radius:18px;background:var(--shirt);color:white;font:900 24px system-ui}\n#y13 .flag30{padding:32px 18px;background:linear-gradient(115deg,#191120ef,#24162d88),repeating-linear-gradient(-75deg,var(--shirt) 0 26px,#352043 26px 52px);border-block:4px solid #deb368;text-align:center;color:#fff3d9}\n#y13 .news30{background:linear-gradient(120deg,#152138 0 57%,#234263 57% 65%,#a33944 65% 68%,#152138 68%);text-align:left;padding:28px}\n#y13 .flag30 strong{display:block;font-size:clamp(24px,3vw,42px);margin:8px 0 14px;color:#fff}\n#y13 .s30{background:var(--wall);text-align:center;color:#fff8de;font-weight:800;padding-bottom:12px}#y13 .s30 div{margin-top:10px}\n#y13 .book30{background:#f5efdf;color:#282032;padding:clamp(18px,4vw,64px);line-height:1.7;columns:2 320px;column-gap:50px}\n#y13 .book30 section{border-top:1px solid #b1956d;padding-top:12px;break-inside:avoid}\n#y13 .book30 h2,#y13 .book30 h3,#y13 .book30 p{font-family:serif;color:#2a1e2a;margin:4px 0 14px}\n#y13 .book30 small{color:#87394a;letter-spacing:1px}\n#y13.yink .ar30 .yc{border-radius:12px;border-top:2px solid #af855a}\n#y13.yink .ar30 .rail30 .sel{background:#f0ddbb;color:#261e24}\n#y13.yink .profile30 .por14{border-bottom:3px solid #af855a}\n@media(max-width:650px){#y13 .ar30 .yg{grid-template-columns:minmax(0,1fr)}#y13 .ar30 .yr{font-size:13px}}\n" +'</style><div class="ar30">'+(active100?title100():'')+body+'</div>'
 }
 return {role,act,view,bind:is200?bind200:bind100,facts,topic200:is200?mode:'',actor200:is200&&['memo','pair'].includes(mode)?first?.id+(mode==='pair'?'/'+second?.id:''):''}
}
Y.mods.archive30={create,district3}
})();
