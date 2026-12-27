// Sixteen match moments. In play: kick, red (small, in the middle), late, sub (the thin band, seen 135 x 76), rank (a card of its own). At the whistle, in the place
// of the win scene: clean, turn, derby, streak, big, pens, giant, hundred, round. In the title band, seen 320 x 180: stay, top.
// Texts from the page: us, op (the two clubs), comp, line, name, min, note. Numbers: u, o (ours, theirs), n. Pictures: u ours, o theirs.
MAKERS.push(()=>{
const CX=640,NK='#0f1420',WH='#fff';
const bg=(c,a=.2,d=0)=>R(0,0,W,H,c,t=>show(t,d,a),{full:1});
const letters=(ko,en,cx,cy,mw,mh,c,a,o={})=>KE(ko,en,(w,l)=>LET(w,o.font||P,cx,cy,mw,mh,o.gap??-6,[{f:c}],o.pose||((i,t)=>rise(t,a+i*(w.length>6?.03:.06),.35,o.y??60)),{id:(o.id||'m')+l,al:o.al}));
const sc=(x,y,s,c,a,id,g=.62)=>[DIG('u',x-s*g,y,s,c,P,t=>rise(t,a,.3,30),id,s?58:0),DIG('o',x+s*g,y,s,c,P,t=>rise(t,a+.08,.3,30),id,58),colon(x,y,s*.75,c,t=>show(t,a+.05))];
// the strip under a scene: our crest, score, their crest, one line
const strip=(y,c,ink,a,id,note)=>G(t=>rise(t,a,.35,60),[R(-100,y,W+200,H-y,c),CR('u',430,y+(H-y)/2,86),CR('o',850,y+(H-y)/2,86),...[DIG('u',570,y+(H-y)/2+2,92,ink,P,null,id,56),DIG('o',710,y+(H-y)/2+2,92,ink,P,null,id,56),colon(640,y+(H-y)/2,70,ink)],T('us',360,y+(H-y)/2,34,ink,null,{al:'r',w:320}),T('op',920,y+(H-y)/2,34,ink,null,{al:'l',w:320})]);

/* 킥오프: both colours push in from the sides and meet */
scene('kick',{dur:2.6},O=>{const HIT=.42,j=t=>{const h=t-HIT;return h>0?Math.sin(h*46)*14*Math.exp(-h*8):0},q=t=>inn(seg(t,0,HIT));return G(ends(O),[bg(WH,.05,HIT-.05),
 G(t=>({x:-700*(1-q(t))+j(t)}),[S(art('L',(x,C)=>{poly(x,[[-20,-10],[700,-10],[580,730],[-20,730]],C);circ(x,200,360,250,null,'rgba(255,255,255,.13)',20);circ(x,200,360,180,null,'rgba(255,255,255,.13)',20)},{box:[-20,-10,725,740],k:.8})),CR('u',290,250,250),T('us',270,455,54,WH,null,{w:430})]),
 G(t=>({x:700*(1-q(t))-j(t)}),[S(art('Rr',x=>{poly(x,[[715,-10],[1300,-10],[1300,730],[595,730]],'#2b3346');circ(x,1080,360,250,null,'rgba(255,255,255,.1)',20);circ(x,1080,360,180,null,'rgba(255,255,255,.1)',20)},{box:[590,-10,712,740],k:.8})),CR('o',1000,250,250),T('op',1010,455,54,WH,null,{w:430})]),
 RING(HIT,CX,360,WH,60,520,.5),G(t=>pops(t,HIT,.3,1.4),[S(art('pl',x=>rr(x,390,528,500,140,16,WH),{box:[390,528,500,140]})),letters('킥오프','KICK-OFF',CX,598,420,92,NK,0,{pose:()=>({})})],{pv:[CX,598]})])});

/* 퇴장: the card is slapped down. On our side the ground stays dark, on theirs it is bright */
scene('red',{dur:2.8},O=>{const HIT=.3;return G(ends(O),[R(0,0,W,H,'#f2efe8',t=>show(t,0,.15),{full:1,f:'them'}),R(0,0,W,H,'#171a22',t=>show(t,0,.15),{full:1,f:'!them'}),
 S(art('card',x=>{rr(x,-196,-262,400,540,34,'rgba(0,0,0,.28)');rr(x,-205,-275,400,540,34,'#d8232a')},{box:[-210,-280,420,564]}),t=>{const q=seg(t,.02,HIT-.02),h=t-HIT;return{s:lerp(2.2,1,inn(q)),r:lerp(.5,-.1,inn(q))+(h>0?Math.sin(h*30)*.03*Math.exp(-h*7):0),o:cl(q*3)}},{x:345-210,y:350-280,pv:[345,350]}),
 G(t=>({r:-.1,...show(t,HIT,.08)}),[KE('퇴장','RED',(w,l)=>LET(w,P,340,345,w>'~'?320:330,190,0,[{f:WH}],null,{id:'rd'+l}))],{pv:[345,350]}),
 G(t=>rise(t,.5,.35,50),[S(art('pl',x=>rr(x,620,170,600,380,18,WH),{box:[620,170,600,380]})),T('min',670,245,72,'#d8232a',null,{al:'l',w:300}),CR('o',1130,250,104,null,{f:'them'}),CR('u',1130,250,104,null,{f:'!them'}),T('name',670,365,76,NK,null,{al:'l',w:510}),T('note',670,465,40,'#5b626d',null,{al:'l',w:510})])])});

/* 극장골: the hand runs into the last minute, the dial lights up */
scene('late',{dur:3},O=>{const HIT=.62,X=400,Y=360;return G(ends(O),[bg('#141018',.15),S(art('rays',x=>{for(let i=0;i<24;i++){const q=i*TAU/24;poly(x,[[X+Math.cos(q)*330,Y+Math.sin(q)*330],[X+Math.cos(q-.05)*1100,Y+Math.sin(q-.05)*1100],[X+Math.cos(q+.05)*1100,Y+Math.sin(q+.05)*1100]],'#3a2413')}},{box:[0,0,W,H],k:.6}),t=>show(t,HIT,.12)),
 S(art('dial',x=>{circ(x,X,Y,300,'#fff8e6','#ffb01f',26);for(let i=0;i<60;i++){const q=i*TAU/60-Math.PI/2,b=i%5===0;line(x,[[X+Math.cos(q)*(b?232:252),Y+Math.sin(q)*(b?232:252)],[X+Math.cos(q)*274,Y+Math.sin(q)*274]],i>=50?'#d8232a':'#4a3a22',b?10:4,'butt')}},{box:[80,40,640,640]}),t=>pops(t,0,.24,1.3),{pv:[X,Y]}),
 S(art('hand',x=>{line(x,[[X,Y+46],[X,Y-218]],'#d8232a',15);circ(x,X,Y,24,'#d8232a')},{box:[X-30,Y-232,60,300]}),t=>({r:lerp(-1.9,-.02,io(seg(t,.12,HIT-.12)))+(t>HIT?Math.sin((t-HIT)*40)*.05*Math.exp(-(t-HIT)*7):0),o:seg(t,.1,.05)}),{pv:[X,Y]}),
 G(t=>pops(t,HIT,.26,1.8),[S(art('pl',x=>rr(x,X-190,Y+34,380,136,20,'#d8232a'),{box:[X-190,Y+34,380,136]})),T('min',X,Y+104,96,WH,null,{w:340})],{pv:[X,Y+100]}),
 letters('극장골','LATE!',975,300,500,200,'#ffd23f',0,{pose:(i,t)=>slam(t,HIT+.04+i*.07)}),T('name',975,470,60,WH,t=>rise(t,HIT+.35),{w:500})])});

/* 교체 투입 골: the board with the number of the man who came on, then a tick through it */
scene('sub',{dur:3},O=>{const lamp=(x,i)=>{const m=document.createElement('canvas');m.width=14;m.height=20;const q=m.getContext('2d',{willReadFrequently:true}),L=lay(String(i),P,13,19);word(q,L,7-L.w/2,10-L.h/2,{f:'#fff'});const d=q.getImageData(0,0,14,20).data;for(let a=0;a<14;a++)for(let b=0;b<20;b++)circ(x,a*18-117,b*18-171,7.4,d[(b*14+a)*4+3]>120?'#4dff88':'#12301f')};
 return G(ends(O),[bg('#0d3b2a',.15),S(art('sh',x=>{x.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<7;i++)x.fillRect(i*200,0,100,H)},{box:[0,0,W,H],k:.5}),t=>show(t,0,.15)),
 G(t=>{const p=back(seg(t,0,.34),1.3);return{y:700*(1-p)}},[S(art('board',x=>{rr(x,392,560,46,170,10,'#8a93a3');rr(x,120,80,590,490,46,'#0b0f14','#39424e',12);rr(x,150,110,530,430,26,'#0a1a12')},{box:[110,70,610,660]})),NUM('n',415,326,100,'#4dff88',null,{st:'led',step:258,draw:lamp,box:[-130,-184,260,368],k:.7})]),
 S(art('up',x=>poly(x,[[0,-86],[92,16],[38,16],[38,86],[-38,86],[-38,16],[-92,16]],'#4dff88'),{box:[-96,-90,192,180]}),t=>rise(t,.36,.3,90),{x:985-96,y:120}),
 letters('교체 카드 적중','SUPER SUB',985,400,500,110,WH,.5,{gap:-3}),T('name',985,515,60,'#4dff88',t=>rise(t,.75),{w:500})])});

/* 순위 변동 (rank-cast-v1, jacob 12-26 "리그느낌더나게, 리그 로고나 팀로고 그런것도나오게", picked "A. 중계 순위표"): the card of the league's own coverage, with its
   colour and pattern, its logo (or our emblem) and our crest. Marks epl, liga, bund, seri = whose look; none of them = the club's colour and no pattern.
   two, otwo = the new, the old place has two figures. Drawn on 372 x 209 (u = one pixel of that). Seen about 440 x 248. */
scene('rank',{dur:3.2},O=>{const u=1280/372,DK='#1b1210',DN='#b3263a',UP='#0f7a3c',ROLL=.6,q=t=>io(seg(t,ROLL,.45));
 const slant=(x,c)=>poly(x,[[-2,-2],[234*u,-2],[234*u*.72,H+2],[-2,H+2]],c);
 const LG={
  epl:['#2b0a3d',x=>{poly(x,[[.25*W,H],[.62*W,0],[W,0],[W,H]],'#3d1457');poly(x,[[.52*W,H],[.86*W,0],[W,0],[W,H*.35],[.8*W,H]],'#00e58a');poly(x,[[.8*W,H],[W,H*.35],[W,H*.75],[.92*W,H]],'#ff2d78')}],
  liga:['#ff4b44',x=>{const s=24*u,c=['#ff6a5e','#ffc52e','#ff8f86','#1f57d6','#ff6a5e','#ffd9d2'];for(let i=6;i*s<W;i++)for(let j=0;j*s<H;j++){const n=(i*7+j*11+i*j*3)%6,k=(i*3+j*5)%4;x.save();x.translate(i*s+s/2,j*s+s/2);x.rotate(k*Math.PI/2);x.beginPath();x.moveTo(-s/2,-s/2);x.arc(-s/2,-s/2,s+.4,0,Math.PI/2);x.closePath();x.fillStyle=c[n];x.fill();x.restore()}}],
  bund:['#d20515',x=>{for(let i=6;i*22*u<W;i++){x.fillStyle='#a30310';x.fillRect(i*22*u,0,2.4*u,H);x.fillStyle='#e5263a';x.fillRect(i*22*u+2.4*u,0,1.4*u,H)}}],
  seri:['#0a6fcb',x=>{const p=(c,...l)=>poly(x,l.map(([a,b])=>[a*W,b*H]),c);x.fillStyle='#0878d8';x.fillRect(0,0,W,H);p('#094c9e',[.3,0],[.55,0],[.5,.6],[.12,1]);p('#2ba7ff',[.55,0],[.85,0],[.5,.6]);p('#58beff',[1,0],[1,.7],[.5,.6],[.85,0]);p('#094c9e',[.5,.6],[1,.7],[1,1],[.35,1])}]};
 const IDL=Object.keys(LG),EM=IDL.map(l=>CMP.pic('rank'+l,-3,-3,106,106,CMP.EMB[l])),none=kids=>IDL.reduceRight((k,l)=>[G(null,k,{f:'!'+l})],kids);
 const field=(n,draw)=>S(art(n,draw,{box:[0,0,W,H],k:.5}),null,{x:0,y:0,w:W,h:H});
 const ink=make=>[G(null,make(WH),{f:'!liga'}),G(null,make(DK),{f:'liga'})];
 const Y1=108*u,at1=14*u+92,at2=14*u+184,fig=(v,mark,pose)=>c=>[['!'+mark,at1],[mark,at2]].map(([f,x])=>G(null,[NUM(v,x,Y1,92*u,c,pose,{st:'rk',step:58})],{f}));
 const roll=[['!down',1],['down',-1]].map(([f,s])=>G(null,[...ink(fig('o','otwo',t=>({y:-s*320*q(t),o:q(t)<1?1:0}))),...ink(fig('n','two',t=>({y:s*320*(1-q(t)),o:q(t)>0?1:0})))],{f}));
 const unit=c=>[['!otwo',0],['otwo',1]].map(([f,a])=>G(null,[['!two',0],['two',1]].map(([g,b])=>G(a===b?null:t=>({x:184*(a-b)*(1-q(t))}),SAY(
   S(art('wi'+c,x=>tx(x,'위',0,0,P(40*u),c,'left'),{box:[-6,-90,160,180]}),null,{x:14*u+190+184*b-6,y:416-90}),
   S(art('pos'+c,x=>tx(x,'POS',0,0,P(25*u),c,'left'),{box:[-6,-60,220,120]}),null,{x:14*u+194+184*b-6,y:444-60})),{f:g})),{f}));
 const chip=[['!down',UP,1],['down',DN,-1]].map(([f,c,s])=>G(null,[S(art('arr'+s,x=>poly(x,[[0,-s*5*u],[6*u,s*5*u],[-6*u,s*5*u]],c),{box:[-24,-20,48,40]}),null,{x:27*u-24,y:175*u-20}),NUM('d',44*u,175.4*u,17*u,c,null,{st:'rd',step:58})],{f}));
 const words=c=>[G(null,[T('comp',62*u,30*u,17*u,c,null,{al:'l',w:146*u})],{f:'logo'}),
  G(null,[...IDL.map(l=>G(null,[T('comp',62*u,30*u,17*u,c,null,{al:'l',w:146*u})],{f:l})),...none([T('comp',14*u,30*u,17*u,c,null,{al:'l',w:194*u})])],{f:'!logo'}),
  T('from',64*u,175.5*u,17*u,c,t=>rise(t,ROLL+.35,.25,24),{al:'l',w:100*u})];
 return G(ends(O),[G(t=>show(t,0,.2),[
  ...IDL.map(l=>G(null,[field('f'+l,x=>{x.fillStyle=LG[l][0];x.fillRect(0,0,W,H);LG[l][1](x);slant(x,LG[l][0])})],{f:l})),
  ...none([field('fc',(x,C,D)=>{x.fillStyle=C;x.fillRect(0,0,W,H);slant(x,D)})]),
  G(t=>rise(t,.1,.35,40),[CR('u',287*u,103*u,118*u)]),
  G(null,[S(art('tile',x=>rr(x,0,0,40*u,40*u,8*u,WH),{box:[0,0,40*u,40*u],k:.8}),null,{x:14*u,y:10*u}),CR('l',34*u,30*u,33*u)],{f:'logo'}),
  G(null,IDL.map((l,i)=>S(art('e'+l,x=>x.drawImage(EM[i],0,0,106,106),{box:[0,0,106,106],k:1.6}),null,{x:14*u,y:10*u,w:40*u,h:40*u,f:l})),{f:'!logo'}),
  ...ink(words),
  CUT(0,57*u,186*u,97*u,null,roll),...ink(unit),
  G(t=>pops(t,ROLL+.3,.25,1.2),[S(art('chip',x=>rr(x,0,0,44*u,23*u,5*u,WH),{box:[0,0,44*u,23*u],k:.8}),null,{x:14*u,y:163.5*u}),...chip],{pv:[36*u,175*u]})])])});

/* 무실점: a big nought is the net, the ball bounces off it */
wideWin('clean',{dur:4},1,[1.06],O=>{const HIT=.72,X=340,Y=350;return G(ends(O),[bg('#0c2f2a'),PUT(1.08,340,350,335,545,S(art('zero',x=>{x.save();x.beginPath();x.ellipse(X,Y,250,300,0,0,TAU);x.ellipse(X,Y,112,164,0,0,TAU,true);x.clip();x.fillStyle='#e9fff4';x.fillRect(0,0,700,720);x.strokeStyle='#8fbfae';x.lineWidth=3;x.beginPath();for(let i=-20;i<40;i++){x.moveTo(i*34-300,0);x.lineTo(i*34+300,720);x.moveTo(i*34+300,0);x.lineTo(i*34-300,720)}x.stroke();x.restore()},{box:[80,40,520,620]}),t=>{const h=t-HIT;return{s:Math.max(.01,pop(t,.05,.4,1.2)),x:h>0?-Math.sin(h*30)*16*Math.exp(-h*6):0}},{pv:[X,Y]}),
 S(art('b',x=>ball(x,0,0,78),{box:[-84,-84,168,168]}),t=>{if(t<HIT){const q=seg(t,.3,HIT-.3);return{x:lerp(760,190,q),y:lerp(300,60,q),r:-q*6,o:q>0?1:0}}const q=out(seg(t,HIT,.6));return{x:lerp(190,330,q),y:60+q*180-Math.sin(q*Math.PI)*120,r:-6+q*4}},{x:X-84,y:Y-84})),
 PUT(1.8,930,235,640,10,letters('무실점','CLEAN SHEET',930,235,560,180,'#e9fff4',.75)),PUT(1.15,930,390,930,360,T('name',930,390,56,'#8fe0c0',t=>rise(t,1.15),{w:540}),T('note',930,465,38,'#cfeee0',t=>rise(t,1.3),{w:540})),PUT(1.7,930,580,930,630,G(t=>show(t,1.4),sc(930,580,96,'#e9fff4',1.4,'cl')))])});

/* 역전승: our row climbs over theirs and our number counts past */
wideWin('turn',{dur:4.4},1,[1.06,380],O=>{const SW=.9,q=t=>io(seg(t,SW,.5)),row=(id,c,y)=>S(art('row'+id,(x,C)=>rr(x,0,0,860,220,14,c==='C'?C:c),{box:[0,0,860,220]}),null,{x:50,y});return G(ends(O),[bg('#f6f3ec'),
 PUT(1.3,480,345,640,480,G(t=>({y:250*(1-q(t)),x:-920*(1-out(seg(t,0,.35))),s:1+.05*Math.sin(q(t)*Math.PI)}),[row('u','C',110),CR('u',175,220,150),T('us',285,220,62,WH,null,{al:'l',w:380}),DIG('u',790,222,190,WH,P,t=>pops(t,SW+.4,.3,1.8),'tw',50)],{pv:[480,220]}),
 G(t=>({y:-250*(1-q(t)),x:-920*(1-out(seg(t,.08,.35))),s:1-.05*Math.sin(q(t)*Math.PI)}),[row('o','#cbc6ba',360),CR('o',175,470,150),T('op',285,470,62,'#4a463e',null,{al:'l',w:380}),DIG('o',790,472,190,'#4a463e',P,null,'tg',50)],{pv:[480,470]})),
 PUT(1.15,1095,220,205,-5,S(art('arr',x=>poly(x,[[0,-130],[110,0],[46,0],[46,130],[-46,130],[-46,0],[-110,0]],'#d8232a'),{box:[-114,-134,228,268]}),t=>rise(t,SW+.35,.4,160),{x:1095-114,y:90})),
 PUT(2.6,1095,480,760,-5,letters('역전승','COMEBACK',1095,480,300,130,NK,SW+.45,{gap:-4})),PUT(1.35,480,645,640,840,T('note',480,645,40,'#5d584e',t=>show(t,1.5),{w:820}))])});

/* 더비 승리: the town fills with our colour from the left */
scene('derby',{dur:4.4},O=>{const sky=c=>(x,C)=>{x.fillStyle=c==='C'?C:c;let X=-100,i=0;while(X<1380){const w=54+rnd(i+2)*74,h=130+rnd(i*3+1)*190;x.fillRect(X,560-h,w,h);if(rnd(i*5)>.62)x.fillRect(X+w/2-4,560-h-46,8,50);X+=w+4;i++}poly(x,[[420,560],[420,330],[500,270],[580,330],[580,560]],c==='C'?C:c);x.beginPath();x.moveTo(760,560);x.lineTo(760,350);x.quadraticCurveTo(880,270,1000,350);x.lineTo(1000,560);x.fill()};const wn=x=>{x.fillStyle='#ffe9a0';for(let i=0;i<170;i++)x.fillRect(rnd(i)*1440-90,400+rnd(i+300)*150,9,13)};
 return G(ends(O),[bg('#eef1f6'),PUT(1.9,640,560,640,700,S(art('s0',sky('#a7aebd'),{box:[-100,230,1480,340],k:.8}),t=>rise(t,.05,.35,200)),REV(-100,230,1480,340,.5,.8,S(art('s1',sky('C'),{box:[-100,230,1480,340],k:.8}))),S(art('wn',wn,{box:[-90,395,1460,170],k:.8}),t=>show(t,1.1,.3))),
 PUT(1.14,CX,130,CX,-30,letters('더비는 우리 것','DERBY IS OURS',CX,130,1040,140,NK,.75,{gap:-3})),HALF(R(-10,840,W+20,160,NK,t=>rise(t,.95,.35,300))),PUT(1,640,640,640,778,strip(560,NK,WH,.95,'db'))])});

/* 연승: one block for every win, stacked like a wall, then the number */
wideWin('streak',{dur:4},1,[1.12,345],O=>{const cell=i=>[60+(i%5)*122,500-(i/5|0)*122];return G(ends(O),[bg('#1a1440'),PUT(1.85,361,614,640,840,[...Array(10)].map((_,i)=>{const[x,y]=cell(i);return S(art('blk',(q,C)=>{rr(q,0,0,114,114,14,'#ff8a1f');rr(q,0,0,114,14,[14,14,0,0],'#ffc06a');tx(q,'W',57,64,P(68),WH)},{box:[0,0,114,114]}),t=>{const p=seg(t,.1+i*.08,.2);return{y:-520*(1-inn(p)),o:p>0?1:0}},{x,y,f:'k'+(i+1)})})),
 PUT(1.35,965,270,380,110,NUM('n',965,270,390,'#ffd23f',t=>pops(t,1,.32,1.7),{st:'sk',step:60})),KE('연승','IN A ROW',(w,l)=>PUT(l==='k'?1.8:1.15,965,545,930,160,LET(w,P,965,545,480,130,-6,[{f:WH}],(i,t)=>rise(t,1.15+i*(w.length>6?.03:.06),.35,60),{id:'m'+l})))])});

/* 대승: the numbers of a scoreboard fall in and bend it */
wideWin('big',{dur:4},1,[1.04],O=>{const HIT=.5,j=t=>{const h=t-HIT;return h>0?Math.sin(h*40)*16*Math.exp(-h*5):0},drop=(t,a)=>{const p=seg(t,a,.22);return{y:-560*(1-inn(p)),o:p>0?1:0}};return G(ends(O),[bg('#ffcf24'),CONF(HIT,30,['C',WH,NK],77),
 PUT(1.17,640,255,640,130,G(t=>({y:j(t),r:t>HIT?-.035*out(seg(t,HIT,.3)):0}),[S(art('bd',(x,C)=>{rr(x,130,60,1020,390,24,NK);rr(x,152,82,480,346,10,'#1c2434');rr(x,648,82,480,346,10,'#1c2434')},{box:[130,60,1020,390]}),t=>rise(t,0,.25,-200)),DIG('u',392,262,330,'#ffd23f',P,t=>drop(t,HIT-.22),'bg',54),DIG('o',888,262,230,'#8b95a8',P,t=>drop(t,HIT-.1),'bh',54)],{pv:[CX,250]})),
 KE('대승','BIG WIN',(w,l)=>PUT(l==='k'?2.1:1.5,CX,560,CX,640,LET(w,P,CX,560,760,170,-6,[{f:NK}],(i,t)=>slam(t,.8+i*.08),{id:'m'+l}))),PUT(1.17,640,680,640,415,T('us',392,680,34,NK,t=>show(t,1.2),{w:420}),T('op',888,680,34,NK,t=>show(t,1.2),{w:420}))])});

/* 승부차기 승리: the ball goes in, the net bulges */
wideWin('pens',{dur:4.2},1,[1.08,375],O=>{const HIT=.62;return G(ends(O),[bg('#0f2a20'),PUT(1.22,640,250,640,110,S(art('goal',x=>{x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=3;x.beginPath();for(let i=0;i<=20;i++){x.moveTo(180+i*46,90);x.lineTo(210+i*43,400)}for(let j=0;j<8;j++){x.moveTo(185,90+j*42);x.lineTo(1095,90+j*42)}x.stroke();line(x,[[170,430],[170,80],[1110,80],[1110,430]],WH,20,'butt')},{box:[155,65,970,370]}),t=>show(t,0,.2)),
 S(art('bul',x=>{for(let i=1;i<5;i++)circ(x,0,0,i*34,null,'rgba(255,255,255,.5)',4)},{box:[-142,-142,284,284]}),t=>{const q=seg(t,HIT,.6);return{s:.6+out(q)*.7,o:q>0?1-q:0}},{x:910-142,y:190-142}),S(art('b',x=>ball(x,0,0,58),{box:[-62,-62,124,124]}),t=>{const q=seg(t,.12,HIT-.12);if(t<HIT)return{x:lerp(-270,0,q),y:lerp(480,0,out(q)),s:lerp(1.9,1,q),r:q*8,o:q>0?1:0};const h=seg(t,HIT,.45);return{y:165*inn(h),r:8+h}},{x:910-62,y:190-62})),
 PUT(1.12,CX,520,CX,540,letters('승부차기 승리','WON ON PENS',CX,520,1080,140,'#ffd23f',.8,{gap:-4})),PUT(1.9,CX,645,CX,745,T('note',CX,645,52,WH,t=>rise(t,1.2),{w:620}))])});

/* 상위 팀 격파: a small crest runs at a big block and it goes over */
wideWin('giant',{dur:4.2},2,[1.05,500],O=>{const HIT=.62,X=700,Y=500;return G(ends(O),[bg('#e9e4d8'),PUT(1.36,640,500,640,640,R(-100,500,W+200,220,'#d3ccbc',t=>show(t,0,.2))),
 PUT(1.36,560,500,590,640,G(t=>{const h=seg(t,HIT,.6);return{r:1.5*inn(h),y:Math.sin(seg(t,HIT+.6,.2)*Math.PI)*-12}},[S(art('blk',x=>{rr(x,-250,-330,270,330,14,'#2b3346');x.fillStyle='rgba(255,255,255,.08)';x.fillRect(-250,-330,270,22)},{box:[-250,-330,270,330]}),null,{x:X-250,y:Y-330}),CR('o',X-115,Y-205,150),T('oprank',X-115,Y-68,68,WH,null,{w:240})],{pv:[X+20,Y]}),
 G(t=>{const q=inn(seg(t,.1,HIT-.1)),h=out(seg(t,HIT,.35));return{x:lerp(-460,12,q)-h*40,r:t<HIT?0:-.2*(1-h)}},[S(art('disc',(x,C)=>circ(x,0,0,104,C,WH,10),{box:[-112,-112,224,224]}),null,{x:330-112,y:394-112}),CR('u',330,394,132)],{pv:[330,394]}),
 S(art('hit',x=>star(x,0,0,120,'#ffd23f',null,0,.5),{box:[-122,-122,244,244]}),t=>{const q=seg(t,HIT,.3);return{s:.6+q*.7,o:q>0&&q<1?1-q:0}},{x:450-122,y:370-122})),
 PUT(1.06,CX,110,CX,-20,letters('거인을 잡았어요','GIANT KILLING',CX,110,1120,130,NK,.95,{gap:-3})),PUT(1.12,CX,620,CX,775,T('note',CX,620,48,'#4a463e',t=>rise(t,1.4),{w:1100}))])});

/* 감독 통산 100승: laurels close round the number */
scene('hundred',{dur:4.6},O=>{const leaf=s=>S(art('lf'+s,x=>{for(let i=0;i<10;i++){const a=1.4-i*.235;x.save();x.translate(s*Math.cos(a)*330,Math.sin(a)*250);x.rotate(Math.atan2(-Math.cos(a)*250,s*Math.sin(a)*330)+Math.PI/2+(i%2?.5:-.5));x.beginPath();x.moveTo(0,-50);x.quadraticCurveTo(36,0,0,50);x.quadraticCurveTo(-36,0,0,-50);x.fillStyle=i%2?'#d9a93c':'#f0c866';x.fill();x.restore()}},{box:[-400,-310,800,640],k:1}),t=>{const p=out(seg(t,.1,.7));return{r:s*.9*(1-p),o:p}},{x:CX-400,y:310-310,pv:[CX,310]});
 return G(ends(O),[bg('#10231c'),PUT(1.42,CX,350,CX,340,leaf(1),leaf(-1),NUM('n',CX,270,250,'#ffe9ad',t=>{const p=pop(t,.35,.4,1.5);return{s:Math.max(.01,p),o:p>0?1:0}},{st:'hd',step:62}),letters('승','WINS',CX,440,260,90,'#ffe9ad',.7),letters('감독 통산','AS MANAGER',CX,628,620,70,WH,.95,{gap:-2}),T('name',CX,690,30,'#b9d3c6',t=>show(t,1.2),{w:800}))])});

/* 다음 라운드 진출: our line goes on through the bracket, theirs stops */
wideWin('round',{dur:4},1,[1.1,380],O=>G(ends(O),[bg('#101a3a'),PUT(1.1,365,380,390,530,S(art('br',x=>{const c='#33437a';for(const y of[130,300,470,640]){line(x,[[60,y],[250,y]],c,12,'butt')}line(x,[[244,470],[244,640]],c,12,'square');line(x,[[250,555],[470,555]],c,12,'butt');line(x,[[244,130],[244,300]],c,12,'square');line(x,[[470,555],[470,360]],c,12,'square');line(x,[[250,215],[470,215]],c,12,'butt');line(x,[[470,215],[470,360]],c,12,'square')},{box:[50,110,440,550]}),t=>show(t,.05,.25)),
 REV(50,115,212,30,.2,.3,R(50,121,200,18,'#ffd23f')),REV(235,121,18,103,.45,.2,R(235,121,18,103,'#ffd23f')),REV(235,206,250,18,.6,.25,R(235,206,250,18,'#ffd23f')),R(461,206,18,163,'#ffd23f',t=>show(t,.82,.1)),REV(461,351,130,18,.9,.2,R(461,351,130,18,'#ffd23f')),
 G(t=>{const k=[[.2,0,0],[.45,170,0],[.62,170,85],[.85,390,85],[.95,390,230],[1.15,520,230]];let x=0,y=0;for(let i=1;i<k.length;i++){const p=io(seg(t,k[i-1][0],k[i][0]-k[i-1][0]));if(t>=k[i-1][0]){x=lerp(k[i-1][1],k[i][1],p);y=lerp(k[i-1][2],k[i][2],p)}}return{x,y,o:seg(t,.05,.15)}},[S(art('dc',(x,C)=>circ(x,0,0,62,WH,'#ffd23f',9),{box:[-68,-68,136,136]}),null,{x:90-68,y:130-68}),CR('u',90,130,84)])),
 PUT(2.05,960,270,640,0,letters('다음 라운드로','THROUGH',960,270,540,120,WH,1.05,{gap:-4})),PUT(1,960,530,985,560,T('note',960,400,56,'#ffd23f',t=>rise(t,1.35),{w:500}),G(null,sc(960,530,120,WH,1.45,'rd')),T('op',960,632,34,'#a9b6dd',t=>show(t,1.6),{w:500}))]));

/* 잔류 확정: the water comes up, our crest floats over the line */
scene('stay',{dur:6.4},O=>{const wy=t=>lerp(260,0,io(seg(t,.2,1.1)));return G(ends(O),[bg('#f3efe4'),R(640,366,640,9,'#c43a10',t=>show(t,.2)),
 [0,1,2].map(i=>G(t=>rise(t,.1+i*.08,.3,40),[S(art('rw'+(i?1:0),x=>rr(x,0,0,470,96,12,i?'#ded8c8':'#ded8c8'),{box:[0,0,470,96]}),null,{x:750,y:420+i*108})])),
 G(t=>({y:lerp(420,0,io(seg(t,.5,1.2)))+(t>1.7?Math.sin(t*3)*7:0),r:t>1.7?Math.sin(t*2.2)*.012:0}),[S(art('our',(x,C)=>rr(x,0,0,520,150,18,C),{box:[0,0,520,150]}),null,{x:725,y:190}),CR('u',815,265,110),T('us',890,265,52,WH,null,{al:'l',w:330})],{pv:[985,265]}),
 G(t=>({y:wy(t)+Math.sin(t*2)*6}),[S(art('wat',x=>{x.beginPath();x.moveTo(600,400);for(let X=600;X<=1300;X+=70)x.quadraticCurveTo(X+35,400+(X/70%2?-26:26),X+70,400);x.lineTo(1370,760);x.lineTo(600,760);x.closePath();x.fillStyle='rgba(36,110,176,.86)';x.fill()},{box:[600,370,700,390],k:.8}))]),
 S(art('mask',x=>{x.fillStyle='#f3efe4';x.fillRect(0,0,640,H)},{box:[0,0,640,H],k:.1}),t=>show(t,0,.2)),
 letters('잔류','SAFE',70,250,520,250,NK,1.3,{al:'l',y:120}),letters('확정','AT LAST',70,470,520,130,'#1c6aa8',1.55,{al:'l',y:80}),T('comp',76,620,42,'#4a463e',t=>show(t,2),{al:'l',w:540})])});

/* 1위 등극: up the steps to the top place */
scene('top',{dur:5},O=>G(ends(O),[bg('#17130a'),[3,2,1].map((n,i)=>S(art('st'+n,x=>{rr(x,0,0,230,520,[16,16,0,0],n===1?'#ffd23f':n===2?'#6b6149':'#4a4333');tx(x,String(n),115,110,P(150),n===1?'#17130a':'#a89c7c')},{box:[0,0,230,520]}),t=>{const p=out(seg(t,.05+i*.12,.4));return{y:560*(1-p)}},{x:520+i*240,y:[500,400,290][i]})),
 G(t=>{const h=(a,x0,x1,y0,y1)=>{const p=seg(t,a,.34);return[lerp(x0,x1,p),lerp(y0,y1,p)-Math.sin(p*Math.PI)*110]};let p=t<.95?h(.55,-480,-240,210,110):h(1.05,-240,0,110,0);return{x:p[0],y:p[1],o:seg(t,.4,.12),s:t>1.4?1+.06*Math.sin(seg(t,1.4,.3)*Math.PI):1}},[CR('u',1115,185,190)],{pv:[1115,185]}),RING(1.4,1115,185,'#ffd23f',90,360,.6),
 letters('1위 등극','TOP SPOT',70,200,560,150,WH,1.35,{al:'l',gap:-4}),T('us',74,350,50,'#ffd23f',t=>show(t,1.7),{al:'l',w:420}),T('comp',74,418,38,'#c9bd9a',t=>show(t,1.85),{al:'l',w:420})]));
});
