// comp-look-v1 (jacob 12-27 '딱봐도 epl이야', '전부 이대로 만들기'): the goal scenes of the 16 leagues and cups, each built like its own television score bug.
// Left the goal banner (crest on the scoring club's colour, GOAL, GOL or TOR), right the score in the cells of that bug. C = the scoring club's colour, grey when
// a goal is against us or taken away. `em` is replaced by the user's own folder logo when there is one. Everything is our own drawing.
{const L=66,R=1214,EMBL=CMP.EMB,LC={},
 box=(x,X,Y,w,h,f)=>{x.fillStyle=f;x.fillRect(X,Y,w,h)},pg=(x,p,f)=>poly(x,p,f),
 grad=(x,X0,X1,st)=>{const g=x.createLinearGradient(X0,0,X1,0);st.forEach((c,i)=>g.addColorStop(i/(st.length-1),c));return g},
 up=(a,y=26,i=0)=>[['in',a,i,.32,'o',{y,o:0}]],left=(a,d=.34)=>[['wipe',a,0,d,'o']],
 crest=(side,x,y,d,a)=>({k:'crest',side,x,y,d,tr:up(a)}),num=(side,x,y,a)=>({k:'num',side,x,y,tr:up(a)}),
 min=(x,y,fs,c,a)=>({k:'text',min:1,x,y,fs,c,al:'center',tr:fade(a,.16)}),
 // the emblem as a sprite of side d around x, y
 emblem=(set,k,x,y,d)=>{const p=CMP.pic(set+'lg',-3,-3,106,106,()=>EMBL[k]());return q=>q.drawImage(p,x-d/2,y-d/2,d,d)},
 marks=(f,c,r=0)=>({art:q=>rr(q,824,162,120,44,r,f),node:{k:'mark',n:'mark',x:0,y:0,step:128,tx:60,fs:26,c,tr:[['in',1.05,.1,.26,'o',{y:16,o:0}]]}}),
 scene=(id,o)=>{const m=marks(o.mk[0],o.mk[1],o.mk[2]);
  FX[id]={fonts:[...new Set([o.nf,'p'])],pad:6,say:o.say,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],...(o.clubs?{clubs:o.clubs}:{}),
   word:{fl:'p',fh:'p',gap:o.gap||0,gh:-.04,x:o.w[0],y:o.w[1],w:o.w[2],h:o.w[3],ops:[[0,0,0,[o.ink,o.ink,o.calm||'#fff']]]},
   num:{fl:o.nf,fh:o.nf,skew:o.sk||0,h:o.n[0],w:o.n[1],hot:[[0,0,0,[o.hot,o.hot,o.dim]]],dim:[[0,0,0,o.dim]],roll:[o.roll||1.05,.3]},
   art:{...o.art,mark:m.art},nodes:[...o.nodes,m.node]};
  const w=o.row;ROW[id]={y:w.y,gap:10,shape:w.round?HOLE.round:HOLE.sq(w.r||0),ring:[w.bg,0],name:w.name,sub:w.sub,no:[o.nf,o.sk||0,w.name],chip:[w.sub,w.bg],
   cell:(q,x,y,X,Y,C,D,main)=>{rr(q,x,y,X-x,Y-y,w.r||0,w.bg);q.save();q.beginPath();q.roundRect(x,y,X-x,Y-y,w.r||0);q.clip();box(q,x,y,RCELL+(main?6:-8),Y-y,C);if(w.line)w.line(q,x+RCELL+(main?6:-8),y,X,Y);q.restore()}}},
 under=(c,h=6)=>(q,x,y,X,Y)=>{q.fillStyle=Array.isArray(c)?grad(q,x,X,c):c;q.fillRect(x,Y-h,X-x,h)};

/* 프리미어리그: the bar in the club's colour, the crest breaking out of its middle; then the mint to pink sweep and the huge score on violet behind a bolt */
{const Y=234,H=150,B=Y+H,M=Y+H/2,VI='#3a0a7a',PU='#2a0838',J=(q,X,f)=>{q.save();q.beginPath();q.roundRect(L,Y,R-L,H,14);q.clip();pg(q,[[L,Y],[X-34,Y],[X+20,M+12],[X-8,M+2],[X+44,B],[L,B]],f);q.restore()};
 const crown=q=>{q.save();q.translate(394,M-2);pg(q,[[-34,-40],[-46,-86],[-20,-64],[0,-98],[20,-64],[46,-86],[34,-40]],'#fff');for(const[a,b]of[[-46,-88],[0,-101],[46,-88]])circ(q,a,b,7,'#fff');q.restore();ball(q,394,M+16,46)};
 scene('isle',{say:'GOAL',nf:'ss',clubs:CLUBS,w:[800,M,372,88],n:[172,132],ink:'#fff',hot:'#fff',dim:'#fff',roll:1.75,mk:['#2a0838','#fff',8],row:{y:440,r:14,bg:'#f3eff7',name:'#2a0838',sub:'#6a1fc0',line:(q,x,y,X,Y)=>{q.fillStyle=grad(q,x,x+16,['#05e3ff','#a24dff']);q.fillRect(x,y,12,Y-y)}},
  art:{bar:(q,C)=>rr(q,L,Y,R-L,H,14,C),edge:q=>{J(q,764,grad(q,L,806,['#00f0b0','#16b9e8','#5b4ed6','#c22f8c','#a24dff','#16d5f5']))},panel:q=>{J(q,734,grad(q,L,760,[VI,'#5a17b4',VI]))},tab:q=>rr(q,294,B-6,200,46,[0,0,10,10],PU),em:crown,
   ...Object.fromEntries(Object.keys(CLUBART).map(k=>['m-'+k,(q,C)=>clubArt(q,k,700,500,88,C)]))},
  nodes:[S('bar',left(0,.3)),{k:'crest',side:2,x:640,y:M,d:206,tr:[['in',.16,0,.34,'b',{s:-.7,o:0}],['out',1.16,0,.2,'i',{o:0,s:.2}]]},{k:'word',tr:up(.24,40,.04)},S('tab',[['in',1.62,0,.24,'o',{y:-40,o:0}]]),S('edge',left(1.12,.36)),S('panel',left(1.3,.36)),
   crest(0,136,M,108,1.5),crest(1,652,M,108,1.56),num(0,262,M,1.5),num(1,526,M,1.56),S('em',up(1.6)),min(394,B+18,28,'#fff',1.74)]});}

/* 챔피언스리그: white clock, blue run, thin spaced word, chevrons, the rainbow line */
{const Y=240,H=140,B=Y+H,M=Y+H/2,chev=(q,x,d,c)=>{q.strokeStyle=c;q.lineWidth=5;q.beginPath();q.moveTo(x,Y+18);q.lineTo(x+d*24,M);q.lineTo(x,B-18);q.stroke()};
 scene('nova',{say:'GOAL',gap:.16,nf:'of',w:[392,M,372,62],n:[84,78],ink:'#fff',hot:'#fff',dim:'#d5ddff',mk:['#0a17b0','#fff',0],row:{y:404,bg:'#070c47',name:'#fff',sub:'#7ff0ff',line:under(['#19e0ff','#ff1fb4','#ffe14a','#19f0ff'],5)},
  art:{bar:q=>{box(q,L,Y,R-L,H,grad(q,L,R,['#0014f1','#010d93','#0014f1','#010d93','#0a1fff']));box(q,826,Y,R-826,H,'rgba(1,6,70,.45)');chev(q,790,1,'#8fb0ff');chev(q,808,1,'#4f74ff')},clock:q=>box(q,L,Y,150,H,'#fff'),line:q=>box(q,L+150,B-6,R-L-150,6,grad(q,L+150,R,['#19e0ff','#ff1fb4','#ffe14a','#19f0ff'])),em:emblem('nova','ucl',1016,M,54),
   shade:q=>box(q,L,Y,R-L,H,'rgba(20,22,40,.55)')},
  nodes:[S('bar',left(0,.4)),{...S('shade',fade(.1,.2)),only:[2]},S('clock',left(.06,.24)),min(L+75,M,46,'#0a1172',.26),{k:'crest',side:2,x:306,y:M,d:112,tr:pop(.22,.34)},{k:'word',tr:up(.3,34,.05)},S('line',left(.4,.7)),crest(0,868,M,84,.46),crest(1,1164,M,84,.52),num(0,948,M,.5),num(1,1084,M,.56),S('em',up(.66))]});}

/* 유로파, 컨퍼런스: emblem, black clock with a coloured line, crest on the club's colour, the word in the league's colour, white score cells */
for(const[id,k,nf,hot,r,bg]of[['roar','uel','bs','#ff7a1a',0,'#1a1a1b'],['road','ecl','fg','#2bea5e',8,'#1a1d1b']]){const Y=234,H=150,B=Y+H,M=Y+H/2;
 scene(id,{say:'GOAL',nf,w:[526,M,336,86],n:[id==='roar'?112:88,64],ink:hot,calm:'#d8d8d8',hot:'#111',dim:'#111',mk:[bg,'#fff',r],row:{y:404,r,bg,name:'#fff',sub:hot,line:under(hot,5)},
  art:{bar:q=>rr(q,L,Y,R-L,H,r,bg),ck:q=>{box(q,L+142,Y,166,H,'#000');box(q,L+142,B-9,166,9,hot)},club:(q,C)=>box(q,L+308,Y,140,H,C),em:emblem(id,k,L+71,M,112),
   s0:q=>box(q,974,Y,76,H,'#fff'),s1:q=>box(q,1053,Y,76,H,'#fff')},
  nodes:[S('bar',left(0,.4)),S('em',pop(.1,.3)),S('ck',left(.14,.24)),min(L+225,M-4,44,'#fff',.32),S('club',left(.24,.24)),{k:'crest',side:2,x:L+378,y:M,d:112,tr:pop(.32,.32)},{k:'word',tr:up(.36,34,.05)},
   S('s0',up(.46)),S('s1',up(.5)),crest(0,922,M,80,.46),crest(1,1171,M,72,.52),num(0,1012,M,.5),num(1,1091,M,.56)]});}

/* 라리가, 스페인 슈퍼컵: the crest on a square of the club's colour, a huge GOL over the league's line, two rows with white score cells */
for(const[id,k,nf,line,dark,tile,hot]of[['liga','liga','fg','#ff4b44','#0b0a1a','#ff4b44','#e5352d'],['sce','sce','ub','#ffc400','#2a0406','#ffc400','#c60b1e']]){const Y=214,H=190,B=Y+H,M=Y+H/2;
 scene(id,{say:'GOL',gap:.08,nf,w:[288,M-16,440,112],n:[id==='sce'?54:62,96],ink:dark,calm:'#4a5168',hot,dim:dark,mk:['#fff',dark,0],row:{y:414,bg:'#fff',name:'#14121f',sub:id==='sce'?'#b00a1b':'#cf2a23',line:under(line,5)},
  art:{sq:(q,C)=>box(q,L,Y,H,H,C),bar:q=>box(q,L+H,Y,520,H,'#fff'),line:q=>box(q,300,B-40,416,9,line),tile:q=>box(q,776,Y,128,H,tile),rows:q=>{box(q,904,Y,R-904,H,dark);box(q,904,M-1,R-904,2,'rgba(255,255,255,.22)')},cells:q=>{box(q,1090,Y,R-1090,H,'#fff');box(q,1108,M-2,88,4,dark)},em:emblem(id,k,840,M,104)},
  nodes:[S('sq',left(0,.26)),S('bar',left(.1,.34)),{k:'crest',side:2,x:L+H/2,y:M,d:148,tr:pop(.18,.34)},{k:'word',tr:up(.28,40,.06)},S('line',left(.5,.4)),S('tile',left(.36,.24)),S('em',pop(.5,.3)),S('rows',left(.42,.26)),S('cells',left(.5,.24)),
   crest(0,997,M-47,76,.52),crest(1,997,M+48,76,.58),num(0,1152,M-47,.56),num(1,1152,M+48,.62)]});}

/* 분데스리가, 독일 슈퍼컵: a clock tab over the crest, TOR on one field of the club's colour, a light emblem cell, the score with a white line under it */
for(const[id,k,nf,tile,tick,dark]of[['bund','bund','b9','#dcdcde','#d3010c','#2b2c2e'],['dsc','dsc','bo','#d8b56a','#d8b56a','#14110a']]){const Y=214,H=190,B=Y+H,M=Y+H/2;
 scene(id,{say:'TOR',nf,w:[270,M,440,124],n:[104,80],ink:'#fff',hot:'#fff',dim:'#fff',mk:[dark,'#fff',0],row:id==='dsc'?{y:420,bg:'#14110a',name:'#f7efdc',sub:'#d8b56a',line:under(tick,6)}:{y:420,bg:'#ececee',name:'#141414',sub:'#bd0010',line:under(tick,6)},
  art:{club:(q,C)=>box(q,L,Y,694,H,C),tab:q=>box(q,L,Y,196,48,dark),tile:q=>box(q,760,Y,130,H,tile),f0:(q,C)=>box(q,890,Y,162,H,C),f0n:q=>box(q,890,Y,162,H,'#4a4c50'),f1:(q,C)=>box(q,1052,Y,162,H,C),f1n:q=>box(q,1052,Y,162,H,'#4a4c50'),mid:q=>box(q,1051,Y,2,H,'rgba(255,255,255,.5)'),line:q=>box(q,890,B,324,6,'#fff'),em:emblem(id,k,825,M,110)},
  nodes:[S('club',left(0,.36)),S('tab',left(.16,.24)),min(L+98,Y+25,32,'#fff',.34),{k:'crest',side:2,x:L+98,y:M+24,d:128,tr:pop(.2,.34)},{k:'word',tr:up(.3,44,.06)},S('tile',left(.34,.22)),S('em',pop(.46,.3)),{...S(['f0','f0n'],left(.42,.24)),side:0},{...S(['f1','f1n'],left(.48,.24)),side:1},S('mid',fade(.7,.1)),S('line',left(.6,.4)),
   crest(0,926,M,62,.52),crest(1,1178,M,62,.58),num(0,1002,M,.56),num(1,1102,M,.62)]});}

/* 세리에 A, 코파 이탈리아, 이탈리아 슈퍼컵: slanted cells; white for the emblem, the club's colour in stripes for GOL, white score */
for(const[id,k,nf,dash,navy,hot]of[['seri','seri','mo','#19d5f5','#0b2a63','#1a4fd0'],['coppa','cit','b9','#008c45','#0f2247','#00713a'],['sci','sci','mo','#dcc38a','#0a1a3c','#8a6a22']]){const Y=234,H=150,B=Y+H,M=Y+H/2,s=44,sl=(q,a,b,f)=>pg(q,[[a+s,Y],[b+s,Y],[b,B],[a,B]],f);
 scene(id,{say:'GOL',gap:.12,nf,w:[402,M,360,86],n:[nf==='b9'?98:74,78],ink:'#fff',hot,dim:navy,mk:['#fff',navy,0],row:{y:404,bg:'#fff',name:'#0a1a3c',sub:hot,line:under(id==='coppa'?['#008c45','#008c45','#cd212a']:dash,5)},
  art:{club:(q,C)=>{sl(q,216,780,C);q.save();q.beginPath();q.moveTo(216+s,Y);q.lineTo(780+s,Y);q.lineTo(780,B);q.lineTo(216,B);q.clip();for(let i=0;i<8;i+=2)sl(q,230+i*78,308+i*78,'rgba(0,0,0,.13)');q.restore()},tile:q=>pg(q,[[L-20,Y],[216+s,Y],[216,B],[L-20,B]],'#fff'),
   f0:q=>sl(q,788,904,navy),f1:q=>sl(q,1096,R+20-s,navy),cell:q=>{sl(q,904,1096,'#fff');sl(q,998,1001,'#c9d2df')},em:emblem(id,k,L+68,M,124),line:q=>{for(let i=0;i<9;i++)pg(q,[[402+i*42+5,B-16],[430+i*42+5,B-16],[430+i*42,B-8],[402+i*42,B-8]],id==='coppa'?(i<3?'#7be3a6':i<6?'#fff':'#ff9a9f'):dash)}},
  nodes:[S('club',left(0,.38)),S('tile',left(0,.26)),S('em',pop(.14,.32)),{k:'crest',side:2,x:336,y:M,d:116,tr:pop(.24,.34)},{k:'word',tr:up(.32,34,.06)},S('line',left(.55,.4)),S('f0',left(.38,.22)),S('cell',left(.44,.24)),S('f1',left(.52,.22)),crest(0,868,M,74,.5),crest(1,1166,M,68,.58),num(0,974,M,.54),num(1,1070,M,.6)]});}

/* FA컵, 커뮤니티 실드: a white bar with the club's colour at the ends, the crest rising out of it, the clock on a tab below */
for(const[id,k,nf,c,tab,hot,r]of[['facup','fa','b9','#c8102e','#c8102e','#c8102e',0],['shield','shield','fg','#e8640a','#0c1a40','#b84a00',6]]){const Y=234,H=150,B=Y+H,M=Y+H/2;
 scene(id,{say:'GOAL',nf,w:[96,M,370,84],n:[nf==='b9'?104:82,84],ink:id==='shield'?'#c85000':c,calm:'#4a5168',hot,dim:'#1a1a2a',mk:[tab,'#fff',r],row:{y:440,r,bg:'#f6f7f8',name:'#1a1416',sub:hot,line:under(c,5)},
  art:{bar:q=>rr(q,L,Y,R-L,H,r,'#f4f6f7'),e0:(q,C)=>{rr(q,L,Y,14,H,[r,0,0,r],C);rr(q,R-14,Y,14,H,[0,r,r,0],C)},tab:q=>rr(q,494,B-14,196,60,[0,0,r,r],tab),cells:q=>{box(q,836,Y,104,H,'#d9e0e4');box(q,1026,Y,104,H,'#d9e0e4')},em:emblem(id,k,983,M,78)},
  nodes:[S('bar',left(0,.4)),S('e0',fade(.2,.2)),S('tab',[['in',.3,0,.26,'o',{y:-50,o:0}]]),min(592,B+23,34,'#fff',.46),{k:'crest',side:2,x:592,y:M-32,d:208,tr:[['in',.18,0,.4,'b',{y:90,s:-.5,o:0}]]},{k:'word',tr:up(.3,34,.05)},S('cells',up(.44)),S('em',pop(.6,.3)),crest(0,776,M,92,.44),crest(1,1168-6,M,58,.52),num(0,888,M,.5),num(1,1078,M,.56)]});}

/* 카라바오컵: white emblem cell, crest and word on the club's colour, leaning score on white, white clock */
{const Y=234,H=150,B=Y+H,M=Y+H/2;
 scene('lcup',{say:'GOAL',nf:'b9',sk:.16,w:[348,M,330,86],n:[104,88],ink:'#fff',hot:'#0b6b3a',dim:'#0a1a33',mk:['#0b4a35','#fff',0],row:{y:404,bg:'#fff',name:'#0a1a33',sub:'#0b6b3a',line:under('#34d870',6)},
  art:{tile:q=>box(q,L,Y,130,H,'#fff'),club:(q,C)=>box(q,196,Y,504,H,C),score:q=>box(q,700,Y,360,H,'#fff'),dash:q=>pg(q,[[872,M-5],[892,M-5],[890,M+5],[870,M+5]],'#0a1a33'),ck:q=>{box(q,1060,Y,R-1060,H,'#0b4a35');box(q,1060,B-8,R-1060,8,'#34d870')},em:emblem('lcup','lc',L+65,M,108)},
  nodes:[S('tile',left(0,.2)),S('club',left(.08,.32)),S('em',pop(.14,.32)),{k:'crest',side:2,x:274,y:M,d:120,tr:pop(.24,.34)},{k:'word',tr:up(.32,34,.05)},S('score',left(.36,.26)),S('ck',left(.46,.22)),min(1137,M-3,44,'#fff',.62),crest(0,752,M,82,.48),crest(1,1010,M,82,.56),num(0,832,M,.52),num(1,930,M,.58),S('dash',fade(.7,.15))]});}

/* 코파 델 레이: navy bar, the crest in a big ringed disc, white score cells round the emblem */
{const Y=240,H=138,B=Y+H,M=Y+H/2;
 scene('copa',{say:'GOL',nf:'ao',w:[96,M,350,84],n:[88,92],ink:'#fff',hot:'#d5042a',dim:'#17163d',mk:['#17163d','#fff',0],row:{y:434,bg:'#fff',name:'#17163d',sub:'#c4001f',line:under('#e4082f',5)},
  art:{bar:q=>box(q,L,Y,R-L,H,'#17163d'),ring:q=>{circ(q,592,M,118,'#17163d');circ(q,592,M,106,'#fff')},disc:(q,C)=>circ(q,592,M,95,C),cells:q=>box(q,828,Y,310,H,'#fff'),em:emblem('copa','cdr',983,M,116)},
  nodes:[S('bar',left(0,.4)),S('ring',pop(.12,.34)),S('disc',pop(.18,.34)),{k:'crest',side:2,x:592,y:M+2,d:124,tr:pop(.28,.34)},{k:'word',tr:up(.3,34,.06)},S('cells',up(.42)),S('em',pop(.56,.32)),crest(0,768,M,86,.46),crest(1,1176,M,56,.54),num(0,876,M,.5),num(1,1090,M,.56)]});}

/* DFB 포칼: the gold cup on a white disc hanging over the end, a mint word on a green field of dots, mint score cells */
{const Y=238,H=142,B=Y+H,M=Y+H/2;
 const cup=CMP.pic('pokalcup',-60,-104,120,112,()=>CMP.own('dfb',0,0,96));
 scene('pokal',{say:'TOR',nf:'ub',w:[424,M,390,92],n:[62,80],ink:'#c8f3df',calm:'#dfe8e4',hot:'#034c43',dim:'#00251e',mk:['#012023','#c8f3df',0],row:{y:414,bg:'#012023',name:'#f4faf6',sub:'#a8e6c8',line:under('#a8926a',6)},
  art:{bar:q=>{box(q,130,Y,R-130,H,'#034c43');q.save();q.beginPath();q.rect(130,Y,700,H);q.clip();for(let i=0;i<30;i++)for(let j=0;j<7;j++){const r=7.5-Math.abs(i-15)*.22;circ(q,140+i*24+(j%2)*12,Y+4+j*22,Math.max(2.4,r),'rgba(1,32,35,.62)')}q.restore()},disc:q=>{circ(q,146,M,98,'#fff');q.lineWidth=7;[['#111',2.55,2.95],['#d3010c',2.05,2.45],['#e8b400',1.55,1.95]].forEach(([c,a,b])=>{q.strokeStyle=c;q.beginPath();q.arc(146,M,86,a-.7,b-.7);q.stroke()})},em:q=>q.drawImage(cup,146-76,M-76,152,142),cells:q=>{box(q,936,Y,96,H,'#c8f3df');box(q,1036,Y,96,H,'#c8f3df')},c0:q=>box(q,836,Y,R-836,H,'#012023')},
  nodes:[S('bar',left(0,.4)),S('c0',left(.34,.26)),S('disc',pop(.06,.32)),S('em',pop(.16,.34)),{k:'crest',side:2,x:326,y:M,d:118,tr:pop(.26,.34)},{k:'word',tr:up(.32,34,.06)},S('cells',up(.44)),crest(0,886,M,78,.46),crest(1,1174,M,66,.54),num(0,984,M,.5),num(1,1084,M,.56)]});}
}
