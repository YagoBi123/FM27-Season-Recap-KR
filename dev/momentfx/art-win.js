// WIN: seven scenes, about five seconds each. Marks: thru = went through on aggregate, sub = the small line exists.
MAKERS.push(()=>{
const TH='thru',NO='!thru';
/* 1 scarf */
scene('scarf',{dur:5.2,size:.86,foot:1},O=>{
 const u=6,knit=w=>(x,C)=>{const nx=200,ny=36,m=document.createElement('canvas');m.width=nx;m.height=ny;const q=m.getContext('2d',{willReadFrequently:true}),L=lay(w,BH,w>'~'?100:60,30);word(q,L,100-L.w/2,ny/2-L.h/2,{f:'#fff'});const d=q.getImageData(0,0,nx,ny).data;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const ed=Math.min(i,nx-1-i);let c=C;if(ed<19)c=Math.floor(ed/4)%2?'#fff':C;else if(ed<20||j===1||j===ny-2)c='#fff';if(d[(j*nx+i)*4+3]>120)c='#fffdf4';stitch(x,i*u,j*u,c)}},
 stitch=(x,X,Y,c)=>{x.fillStyle=c;x.fillRect(X,Y,u,u);x.lineWidth=1;x.strokeStyle='rgba(0,0,0,.24)';x.beginPath();x.moveTo(X,Y);x.lineTo(X+u/2,Y+u*.62);x.lineTo(X+u,Y);x.stroke();x.strokeStyle='rgba(255,255,255,.2)';x.beginPath();x.moveTo(X,Y+2);x.lineTo(X+u/2,Y+u*.62+2);x.stroke()};
 for(const[n,w]of[['knitW','승리'],['knitT','진출'],['knitWe','WIN!'],['knitTe','THRU!']])art(n,knit(w),{box:[0,0,1200,216],k:1});
 const kd=(x,i)=>{const m=document.createElement('canvas');m.width=16;m.height=22;const q=m.getContext('2d',{willReadFrequently:true}),L=lay(String(i),P,14,20);word(q,L,8-L.w/2,11-L.h/2,{f:'#fff'});const d=q.getImageData(0,0,16,22).data;for(let a=0;a<16;a++)for(let b=0;b<22;b++)if(d[(b*16+a)*4+3]>120)stitch(x,a*u-48,b*u-66,'#ffd23f')};
 const p=t=>back(seg(t,0,.5),1.3),pull=t=>out(seg(t,.35,.35)),wd=t=>lerp(.55,1,pull(t)),y0=t=>lerp(800,300,p(t))+inn(O(t))*620;
 const wy=(x,t)=>Math.sin(x*.0062-t*4.2)*(20-10*pull(t))+Math.sin(x*.0024+1)*6+Math.pow((x-600)/600,2)*lerp(-70,-18,pull(t))+Math.sin(t*2.6)*(1-.4*pull(t))*(x-600)*.02;
 // a point of the scarf: where it is, how steep the cloth is there
 const on=(x,o={})=>t=>({x:(x-600)*(wd(t)-1),y:y0(t)-300+wy(x,t),sx:o.flat?1:wd(t),k:(wy(x+8,t)-wy(x-8,t))/16});
 const N=24,w=1200/N,strip=(a,b)=>[...Array(N)].flatMap((_,i)=>[[a,NO],[b,TH]].map(([n,f])=>S(n,on(i*w+w/2),{f,u:[i*w,w],x:40+i*w,y:192,w,h:216,bleed:1}))),strips=[SAY(strip('knitW','knitT'),strip('knitWe','knitTe'))].concat([...Array(N)].map((_,i)=>{const X=i*w+w/2;return R(40+i*w,192,w,216,'#000',t=>({...on(X)(t),o:cl((wy(X+w,t)-wy(X-w,t))/2*.05,0,.34)}),{bleed:1})}));
 art('fringe',(x,C)=>{for(let j=0;j<16;j++)line(x,[[0,7+j*13.4],[36+Math.sin(j*2)*5,14+j*13.4+Math.sin(j)*4]],j%2?'#fff':C,8)},{box:[-6,0,54,218]});art('fringeL',(x,C)=>{for(let j=0;j<16;j++)line(x,[[0,7+j*13.4],[-36+Math.sin(j*2)*5,14+j*13.4+Math.sin(j)*4]],j%2?'#fff':C,8)},{box:[-48,0,54,218]});
 const fist=(n,sk)=>art(n,(x,C,D)=>{poly(x,[[-40,40],[40,40],[78,760],[-78,760]],D);poly(x,[[-40,40],[-14,40],[-24,760],[-78,760]],C);rr(x,-46,26,92,32,8,'#fff');rr(x,-31,0,62,40,10,sk);rr(x,-44,-52,88,70,24,sk,'rgba(60,25,8,.55)',3);for(let i=1;i<4;i++)line(x,[[-44+i*22,-48],[-44+i*22,-8]],'rgba(60,25,8,.5)',3);rr(x,-40,-14,66,24,12,sk,'rgba(60,25,8,.55)',3)},{box:[-80,-58,160,820],k:1});
 const hold=(n,x,X,m)=>S(fist(n,SKIN[m>0?0:2]),t=>({x:m*560*(1-wd(t)),y:y0(t)-300+wy(x,t)}),{x:X-80,y:154,w:160,h:820});
 const hc=(v,x)=>G(on(x,{flat:1}),[S(art('disc',(q,C,D)=>circ(q,0,0,57,'#fff',D,4),{box:[-61,-61,122,122]}),null,{x:x+40-61,y:308-61}),CR(v,x+40,308,84)],{pv:[x+40,300]});
 return[CAM(1.6,0,-150,[persons(24,0,{y:660,leave:O}),persons(24,1,{y:660,leave:O})],640,360,[2.4,0,-230]),CAM(1.15,0,0,[CONF(.6,44,['C','#fff'],20)],640,360,[1.3,0,0]),CAM(1.05,0,44,[
  S('fringeL',on(0),{x:40-48,y:192}),S('fringe',on(1200),{x:1240-6,y:192}),strips,
  NUM('h',370,300,110,'knit',on(330,{flat:1}),{draw:kd,box:[-48,-66,96,132],k:1,step:86}),NUM('a',910,300,110,'knit',on(870,{flat:1}),{draw:kd,box:[-48,-66,96,132],k:1,step:86}),
  hc('h',192),hc('a',1008),hold('fistL',40,80,1),hold('fistR',1160,1200,-1),SUB(640,470,1.3)],640,360,[.99,0,10])]});

/* 2 stamp */
scene('stamp',{dur:5.2,size:.9},O=>{
 const HIT=1.12,HX=296,HY=6,X0=640,Y0=350,typ=(v,X,a)=>NUM(v,X0+X,Y0+12,150,INK,t=>({s:t<a+.07?1.25:1,o:t>a?1:0}),{step:80});
 art('sheet',(x,C)=>{x.fillStyle='rgba(0,0,0,.32)';x.fillRect(-424,-218,876,472);poly(x,[[-438,-236],[438,-236],[438,200],[402,236],[-438,236]],'#fbf7ec');poly(x,[[438,200],[402,236],[396,194]],'#d8d0ba');x.fillStyle=C;x.fillRect(-438,-236,876,68);for(const Y of[-104,122,180])line(x,[[-408,Y],[408,Y]],'#d9d1bd',2,'butt');},{box:[-440,-238,896,496]});for(const[n,a,b]of[['sayKo','경기 결과지','감독 확인'],['sayEn','MATCH REPORT','MANAGER']])art(n,x=>{tx(x,a,-408,-200,P(36),'#fff','left');tx(x,b,-408,152,P(25),'#6b6453','left')},{box:[-440,-238,896,496]});
 art('sign',x=>{const r=[];for(let i=0;i<=70;i++)r.push([-270+i*2.7,152+Math.sin(i*.62)*15*Math.cos(i*.09)-(i>58?(i-58)*1.4:0)]);line(x,r,'#1b3b8f',4.5)},{box:[-276,122,204,56]});
 const ink=w=>x=>{const c='#d3131f';rr(x,14,14,392,212,26,null,c,15);rr(x,32,32,356,176,14,null,c,5);const L=lay(w,BH,310,136,2);word(x,L,210-L.w/2,120-L.h/2,{f:c});x.globalCompositeOperation='destination-out';for(let i=0;i<620;i++){x.globalAlpha=.35+rnd(i)*.6;circ(x,rnd(i+9)*420,rnd(i+800)*240,Math.pow(rnd(i+77),5)*7+.7,'#000')}};
 for(const[n,w]of[['inkW','승리!'],['inkT','진출!'],['inkWe','WIN!'],['inkTe','THRU!']])art(n,ink(w),{box:[0,0,420,240]});
 art('block',x=>{rr(x,-222,-122,444,246,28,'#5a2f16');rr(x,-222,-134,444,244,28,'#8a4d26');rr(x,-196,-112,392,200,20,null,'#a9683a',5);circ(x,0,-10,82,'#5a2f16');circ(x,0,-22,80,'#b8763f');circ(x,-18,-42,30,'#d69a62')},{box:[-226,-138,452,268]});
 art('puff',x=>{for(let i=0;i<26;i++){const a=i/26*TAU;circ(x,Math.cos(a)*230,Math.sin(a)*178,13*(.4+rnd(i)),'#cfc6ae')}},{box:[-250,-198,500,396]});
 const stamp=(n,f)=>S(n,t=>({r:-.17,o:t>=HIT?.94:0}),{f,x:X0+HX-184,y:Y0+HY-104,w:368,h:210});
 art('desk',(x,C,D)=>{x.fillStyle=D;x.fillRect(0,0,4,4)},{box:[0,0,4,4],k:1});const spare=(x,r,a)=>G(t=>({o:.42*out(seg(t,a,.3))*(1-O(t)),r,y:60*(1-out(seg(t,a,.3)))}),[S('sheet',null,{x:x-440,y:380-238})],{pv:[x,380]});
 return[WIDE(S('desk',t=>({o:.85*seg(t,0,.25)*(1-O(t))}),{x:0,y:0,w:W,h:H,full:1}),PUT(1.25,640,360,827,-10,spare(180,.2,.05)),PUT(1.25,640,360,452,730,spare(1110,-.17,.12))),CAM(1.34,-22,8,[G(t=>{const p=out(seg(t,0,.32)),h=t-HIT,sh=h>0&&h<.3?(1-h/.3)*12:0;return{x:lerp(500,0,p)+Math.sin(t*95)*sh,y:lerp(700,0,p)+inn(O(t))*760+Math.cos(t*80)*sh,r:lerp(.5,-.035,p)+inn(O(t))*.3}},[
  S('sheet',null,{x:X0-440,y:Y0-238}),SAY(...['sayKo','sayEn'].map(n=>S(n,null,{x:X0-440,y:Y0-238}))),T('comp',X0+408,Y0-200,28,'#fff',null,{al:'r',w:520}),T('home',X0-408,Y0-136,30,INK,null,{al:'l',w:400}),T('away',X0+46,Y0-136,30,INK,null,{w:380,al:'l'}),
  CR('h',X0-335,Y0+8,124),CR('a',X0+46,Y0+8,124),typ('h',-208,.4),DASH(X0-136,Y0+12,150,INK,t=>({o:t>.52?1:0})),typ('a',-64,.64),
  CUT(X0-276,Y0+122,204,56,t=>({x:-204*(1-seg(t,.7,.35))}),[S('sign',t=>({x:204*(1-seg(t,.7,.35))}),{x:X0-276,y:Y0+122})]),
  T('sub',X0+385,Y0+152,28,'#b3101f',t=>pops(t,HIT+.25,.2),{al:'r',w:400}),
  SAY([stamp('inkW',NO),stamp('inkT',TH)],[stamp('inkWe',NO),stamp('inkTe',TH)]),S('puff',t=>{const q=seg(t,HIT,.35);return{s:.8+out(q)*.5,o:q>0&&q<1?1-q:0}},{x:X0+HX-250,y:Y0+HY-198}),
  S('block',t=>{const dn=inn(seg(t,.86,HIT-.86)),up=io(seg(t,HIT+.1,.32));return{y:lerp(-420,0,dn)-up*620,s:lerp(1.5,1,dn)+up*.5,r:-.17,o:t>.86&&t<HIT+.42?1:0}},{x:X0+HX-185,y:Y0+HY-113,w:371,h:220})],{pv:[X0,Y0]})],640,360,[1.22,-24,0])]});

/* 3 fireworks */
scene('fire',{dur:5.2,size:.94,foot:1},O=>{
 const a=t=>out(seg(t,0,.35))*(1-O(t)),dots=(n,mode)=>(x,C)=>{for(let i=0;i<n;i++){const m=i%3===0?.55:i%3===1?.8:1,an=i/n*TAU+rnd(i)*.2;for(let j=0;j<(mode?1:3);j++){const r=100*m*(1-j*.07)*(.93+rnd(i+5)*.12);circ(x,Math.cos(an)*r,Math.sin(an)*r,(2.9-j*.8)*(mode?.8:1),mode?'#fff':C)}}};
 const burst=(at0,X,Y,Rr,c,i)=>{const n='b'+c;art(n,(x,C)=>dots(54)(x,c==='C'?C:c),{box:[-112,-112,224,224],k:1.7});art('spark',dots(54,1),{box:[-112,-112,224,224],k:1.7});const q=t=>seg(t,at0,1.25),ps=t=>({s:Math.max(.02,out(q(t)))*Rr/100,y:q(t)*q(t)*70,o:q(t)>0&&q(t)<1?1-q(t)**2:0});return[S(art('tail',x=>{for(let i=0;i<9;i++){x.globalAlpha=1-i/9;circ(x,0,i*11,5-i*.45,i?'#ffd98a':'#fff')}},{box:[-6,-6,12,104]}),t=>{const u=seg(t,at0-.42,.42);return{y:lerp(H-Y,0,out(u)),o:u>0&&u<1?a(t):0}},{x:X-6,y:Y-6}),S(n,t=>{const k=ps(t);return{...k,o:k.o*a(t)}},{x:X-112,y:Y-112}),S('spark',t=>{const k=ps(t);return{...k,s:k.s*.94,o:q(t)<.35?k.o*a(t):0}},{x:X-112,y:Y-112})]};
 const letters=(s,f)=>{const L=lay(s,BH,640,250,8),px=640-L.w/2;return L.ls.flatMap((l,i)=>{const mk=(id,pick,r,c)=>art('fw'+id+s+i,x=>{const w=Math.ceil(L.w)+60,m=document.createElement('canvas');m.width=w;m.height=Math.ceil(L.h)+4;const q=m.getContext('2d',{willReadFrequently:true});gly(q,L,l,2,2,{f:'#fff'});const d=q.getImageData(0,0,m.width,m.height).data,st=9.5;for(let j=0,b=0;j<m.height;j+=st*.87,b++)for(let X=(b%2)*st/2,e=0;X<w;X+=st,e++)if(d[((j|0)*w+(X|0))*4+3]>130&&pick(e*7+b*13)){const y=j/m.height;circ(x,px+X,70+j,r,c||((e+b)%5===0?'#fff':y<.5?'#ffe9a0':GO))}},{k:s<'~'?1:1.5});
   const T0=.62+i*.2,pose=(t,o)=>{const p=seg(t,T0,.55);return{s:Math.max(.02,back(p,1.6)),o:p>0?o*a(t):0}};
   return[S(mk('g',e=>1,8,'rgba(255,200,61,.26)'),t=>pose(t,1),{f}),S(mk('a',e=>e%2,4.4),t=>pose(t,.72+.28*Math.sin(t*9)),{f}),S(mk('b',e=>e%2===0,4.4),t=>pose(t,.72+.28*Math.sin(t*9+2.4)),{f})]})};
 return[VG(0,0,W,H,['#050716','#0d1233','#1b1c49'],t=>({o:a(t)*.94}),{full:1}),
  [0,1].map(j=>S(art('sky'+j,x=>{for(let i=j;i<120;i+=2)circ(x,rnd(i)*1880-300,rnd(i+100)*600-20,1+rnd(i+200)*1.6,'#fff')},{box:[-300,-30,1880,640],k:1}),t=>({o:a(t)*(.25+.35*Math.sin(t*3+j*1.6)**2)}))),
  CAM(1.1,0,64,[S(art('ground',x=>{x.beginPath();x.moveTo(-400,1000);x.lineTo(-400,660);x.quadraticCurveTo(640,560,1680,660);x.lineTo(1680,1000);x.fillStyle='#04050d';x.fill();for(const X of[150,1130]){x.fillStyle='#04050d';x.fillRect(X-5,500,10,160);rr(x,X-46,462,92,46,6,'#04050d');for(let i=0;i<8;i++)circ(x,X-33+(i%4)*22,475+(i>>2)*20,6.5,'#fff6c9')}},{box:[-400,455,2080,440],k:1}),t=>({o:a(t)}))],640,360,[1.1,0,320]),
  [[.55,150,200,150,'C'],[.8,1130,180,160,GO],[1.75,170,330,150,'#7fd4ff'],[1.95,1120,360,160,'#ff8bd0'],[2.9,140,170,150,GO],[3.2,1150,170,150,'C']].map((b,i)=>CAM(1.2,b[1]<640?-40:40,0,[burst(...b,i)],b[1],b[2],[1.5,b[1]<640?20:-20,i%2?-230:190])),
  CAM(1.32,0,12,[SAY([letters('승리!',NO),letters('진출!',TH)],[letters('WIN!',NO),letters('THRU!',TH)])],640,195,[1.42,0,-130]),
  CAM(1.18,0,28,[G(t=>({o:seg(t,1.35,.3)*a(t),y:14*(1-out(seg(t,1.35,.4)))}),[SCORE(640,440,138,'#fff',null,{cr:.92,cg:.48}),T('win',640,546,38,'#ffe9a0',null,{w:560})],{pv:[640,440]}),SUB(640,612,1.7)],640,440,[1.4,0,110])]});

/* 4 victory bus */
scene('bus',{dur:5.2,size:.92},O=>{
 const X=t=>lerp(-1450,0,1-Math.pow(1-seg(t,0,.85),3))+inn(O(t))*1700,bob=t=>t>1?-Math.abs(Math.sin((t-1)*7.5))*7:0;
 art('bus',(x,C,D)=>{rr(x,124,130,1040,440,[46,70,26,26],C);rr(x,124,500,1040,70,[0,0,26,26],D);x.fillStyle='#fff';x.fillRect(124,492,1040,8);rr(x,140,140,990,10,5,'rgba(255,255,255,.45)');for(let i=0;i<7;i++)rr(x,156+i*128,166,114,96,12,'#ffe7a3','#1a1d26',5);rr(x,1052,166,96,96,[12,46,12,12],'#cfe9f7','#1a1d26',5);rr(x,142,276,1006,206,16,'#fff');rr(x,1138,508,30,38,10,'#fff3b8');rr(x,120,508,18,38,8,'#ff5b4d')},{box:[116,126,1056,448]});
 const men=i=>S(art('fan'+i,(x,C,D)=>{const cx=156+i*128+57,cy=226,sk=SKIN[i%4];x.beginPath();x.roundRect(158+i*128,150,110,110,8);x.clip();line(x,[[cx-20,cy+26],[cx-38,cy-32]],sk,13);line(x,[[cx+20,cy+26],[cx+38,cy-32]],sk,13);rr(x,cx-25,cy+16,50,70,14,i%2?'#fff':D);circ(x,cx,cy,20,sk);poly(x,[[cx-20,cy-4],[cx-14,cy-21],[cx+14,cy-21],[cx+20,cy-4]],['#2b1a10','#141414','#0d0d0d','#6b3f1d'][i%4]);circ(x,cx-7,cy+1,2.4,'#111');circ(x,cx+7,cy+1,2.4,'#111');x.fillStyle='#fff';x.beginPath();x.arc(cx,cy+6,8,0,Math.PI);x.fill()}),t=>({y:-Math.abs(Math.sin(t*7+rnd(i*3)*5))*13}));
 const wheel=x=>[S(art('hub',q=>{q.beginPath();q.arc(0,-4,66,Math.PI,0);q.fillStyle=INK;q.fill();circ(q,0,0,52,'#1b1d24');circ(q,0,0,31,'#c9ced8')},{box:[-68,-72,136,126]}),null,{x:x-68,y:502}),S(art('nuts',q=>{for(let i=0;i<5;i++)circ(q,Math.cos(i*TAU/5)*18,Math.sin(i*TAU/5)*18,5,'#5b6270');circ(q,0,0,7,'#5b6270')},{box:[-24,-24,48,48]}),t=>({r:X(t)/52}),{x:x-24,y:550})];
 const letters=(s,f)=>LET(s,BH,180+215,379,430,158,4,[{dx:6,dy:7,f:'rgba(0,0,0,.18)'},{f:'C'}],(i,t)=>pops(t,.6+i*.12,.26,2.4),{f});
 return[CAM(1.2,0,-30,[WIDE(persons(24,0,{y:600,leave:O}),persons(24,1,{y:600,leave:O}))],640,360,[2.4,0,-640]),HALF(R(0,704,W,240,'#0a0c12',t=>({o:1-O(t)}))),PUT(1.5,640,700,640,800,WIDE(R(-460,664,2200,60,'#0a0c12',t=>({o:1-O(t)})),[...Array(9)].map((_,i)=>R(-420+i*250,690,130,8,'#ffd98a',t=>({o:.8*(1-O(t))}))))),CAM(1.2,0,-18,[S(art('shade',x=>{x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.ellipse(640,612,540,24,0,0,TAU);x.fill()},{box:[98,586,1084,52],k:.8}),t=>({x:X(t)})),
  [...Array(7)].map((_,i)=>R(60-260-rnd(i)*160,230+i*52,230,6,'#fff',t=>({x:X(t),o:.55*(t<.85?1-seg(t,0,.85):O(t))}))),CONF(1,56,['C','#fff',GO],70),
  G(t=>({x:X(t),r:t>.55&&t<1.3?Math.sin((t-.55)/.75*Math.PI)*.02:0}),[G(t=>({y:bob(t)}),[S('bus'),[...Array(7)].map((_,i)=>men(i)),SAY([letters('승리!',NO),letters('진출!',TH)],[letters('WINNERS!',NO),letters('THROUGH!',TH)]),
   SCORE(896,380,122,INK,t=>pops(t,1,.3,1.6),{gap:.54,cr:.77,cg:.43}),T('club',640,534,34,'#fff',null,{w:760})]),wheel(308),wheel(980)],{pv:[640,600]})],640,375,[1.18,0,60]),CAM(1,0,-52,[SUB(640,92,1.35)],640,92,[1.6,0,-190])]});

/* 5 big flag */
scene('flag',{dur:5.2,size:.9,foot:1},O=>{
 const cloth=w=>(x,C,D)=>{x.fillStyle=C;x.fillRect(0,0,1040,500);x.fillStyle=D;x.fillRect(0,340,1040,160);x.fillStyle='#fff';x.fillRect(0,332,1040,10);const L=lay(w,BH,640,250,4);word(x,L,366+(640-L.w)/2,170-L.h/2,{f:'#fff'})};
 for(const[n,w]of[['clothW','승리!'],['clothT','진출!'],['clothWe','VICTORY!'],['clothTe','THROUGH!']])art(n,cloth(w),{box:[0,0,1040,500],k:1.15});
 const FX0=120,FY0=45,y=(a,t)=>Math.sin(a*.0095-t*7)*40*(a/1040)**.75+a*.03,k=(a,t)=>(y(a+10,t)-y(Math.max(0,a-10),t))/(a<10?a+10:20);
 const on=x=>t=>({y:y(x,t),k:k(x,t)}),N=32,w=1040/N;
 return[CAM(1.3,0,-36,[WIDE(persons(24,0,{y:640,leave:O}),persons(24,1,{y:640,leave:O}))],640,360,[2,0,-90]),CAM(1.16,0,38,[G(t=>({r:lerp(-1.75,-.03,back(seg(t,0,.65),1.1))+Math.sin(t*2.2)*.025+inn(O(t))*1.7}),[
  S(art('pole',x=>{rr(x,-13,-800,26,1100,12,'#e9d7ad','#6b5430',3);circ(x,0,-808,24,GO,'#6b5430',3)},{box:[-28,-836,56,1140],k:1}),null,{x:110-28,y:820-836}),
  SAY(...[['clothW','clothT'],['clothWe','clothTe']].map(([a,b])=>[...Array(N)].flatMap((_,i)=>[[a,NO],[b,TH]].map(([n,f])=>S(n,on(i*w+w/2),{f,u:[i*w,w],x:FX0+i*w,y:FY0,w,h:500,bleed:1}))))),
  [...Array(N)].map((_,i)=>{const X=i*w+w/2;return R(FX0+i*w,FY0,w,500,'#000',t=>({...on(X)(t),o:cl(k(X,t)*.8,0,.3)}),{bleed:1})}),
  G(on(196),[CR('u',FX0+196,FY0+170,230)],{pv:[FX0+196,FY0+250]}),
  ...[['h',330,'c'],['a',710,'c']].map(([v,x])=>G(on(x),[CR(v,FX0+x,FY0+420,96)],{pv:[FX0+x,FY0+250]})),
  ...[['h',440],['a',600]].map(([v,x])=>G(on(x),[NUM(v,FX0+x,FY0+422,112,'#fff')],{pv:[FX0+x,FY0+250]})),G(on(520),[DASH(FX0+520,FY0+422,112,'#fff')],{pv:[FX0+520,FY0+250]}),
  G(on(860),[T('sub',FX0+860,FY0+422,30,'#ffe9a0',null,{w:230})],{pv:[FX0+860,FY0+250]})],{pv:[110,820]})],640,330,[1.16,0,-30])]});

/* 6 magnets on the tactics board */
scene('magnet',{dur:5.4,size:.86},O=>{
 art('board',x=>{rr(x,122,62,1060,590,22,'rgba(0,0,0,.35)');rr(x,110,46,1060,590,22,'#c9ced6','#8a919c',4);rr(x,130,66,1020,550,10,'#1f7a43');x.save();x.beginPath();x.roundRect(130,66,1020,550,10);x.clip();x.fillStyle='#237f48';for(let i=0;i<6;i++)x.fillRect(130+i*170,66,85,550);x.restore();x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=4;x.strokeRect(150,86,980,510);line(x,[[640,86],[640,596]],'rgba(255,255,255,.5)',4);circ(x,640,341,74,null,'rgba(255,255,255,.5)',4);x.strokeRect(150,216,130,250);x.strokeRect(1000,216,130,250)},{box:[106,42,1080,614]});
 art('boardW',x=>{rr(x,-26,26,1344,682,24,'rgba(0,0,0,.35)');rr(x,-34,12,1348,682,24,'#c9ced6','#8a919c',4);rr(x,-14,32,1308,642,10,'#1f7a43');x.save();x.beginPath();x.roundRect(-14,32,1308,642,10);x.clip();x.fillStyle='#237f48';for(let i=0;i<6;i++)x.fillRect(-14+i*218,32,109,642);x.restore();x.strokeStyle='rgba(255,255,255,.5)';x.lineWidth=4;x.strokeRect(8,54,1264,598);line(x,[[640,54],[640,652]],'rgba(255,255,255,.5)',4);circ(x,640,353,88,null,'rgba(255,255,255,.5)',4);x.strokeRect(8,200,158,306);x.strokeRect(1114,200,158,306)},{box:[-38,8,1360,704],k:1});
 const mag=(n,f,st)=>art(n,(x,C)=>{circ(x,3,4,13.5,'rgba(0,0,0,.35)');circ(x,0,0,13.5,f==='C'?C:f,st==='C'?C:st,2.5)},{box:[-16,-16,34,35],k:1.8});
 mag('mC','C','#fff');mag('mY','#ffd23f','#fff');mag('mW','#fff','C');
 const F0=[[200,341],[320,150],[320,280],[320,402],[320,532],[450,270],[450,412],[560,150],[560,341],[560,532],[600,250]];
 const grid=s=>{const L=lay(s,BH,760,290,8),m=document.createElement('canvas');m.width=Math.ceil(L.w)+4;m.height=Math.ceil(L.h)+4;const q=m.getContext('2d',{willReadFrequently:true});word(q,L,2,2,{f:'#fff'});const d=q.getImageData(0,0,m.width,m.height).data,r=[];for(let j=0,b=0;j<m.height;j+=28*.87,b++)for(let i=(b%2)*14;i<m.width;i+=28)if(d[((j|0)*m.width+(i|0))*4+3]>130)r.push([640-m.width/2+i,100+j]);return r};
 const set=(s,f)=>{const D=grid(s),st=Math.floor(D.length/22);return D.flatMap((q,i)=>{const kk=Math.floor(i/st),is=i%st===0&&kk<22,a=is?(kk<11?F0[kk]:[1280-F0[kk-11][0],F0[kk-11][1]]):[170+rnd(i)*940,700+rnd(i+5)*60],s0=.75+rnd(i+3)*.55,e=t=>io(seg(t,s0,.6));
   const go=vis=>t=>{const v=e(t),an=(1-Math.abs(2*v-1))*40*(rnd(i+8)-.5),X=lerp(a[0],q[0],v)+an,Y=lerp(a[1],q[1],v)-an;return{x:X-q[0],y:Y-q[1],o:vis(v)&&Y<600&&(is||v>0)?1:0}},N0={x:q[0]-16,y:q[1]-16,f,lite:1};
   return is?[S(kk>=11?'mY':'mC',go(v=>v<.5),{...N0}),S('mW',go(v=>v>=.5),{...N0})]:S('mW',go(()=>1),{...N0})})};
 return G(t=>({y:lerp(-760,0,out(seg(t,0,.35)))-inn(O(t))*800}),[SLIM(S('board')),WIDE(PUT(1.56,640,353,640,360,S('boardW'))),CAM(1.28,0,8,[SAY([set('승리!',NO),set('진출!',TH)],[set('WIN!',NO),set('THRU!',TH)])],640,250,[1.42,0,-90]),
  CAM(1.25,0,58,[G(t=>pops(t,1.9,.3,1.6),[S(art('tray',x=>rr(x,310,412,660,126,20,'#fff','#8a919c',4),{box:[306,408,668,134]})),SCORE(640,477,108,INK,null)],{pv:[640,475]}),SUB(640,572,2.2)],640,475,[1.55,0,145])])});

/* 7 drum */
scene('drum',{dur:5,size:.9},O=>{
 const H1=[.5,.85,1.2,2.1,2.4,3.1,3.4],dt=t=>{const l=H1.filter(h=>h<=t).pop();return l==null?9:t-l},k=t=>Math.exp(-dt(t)*9)*Math.sin(dt(t)*46),p=t=>back(seg(t,0,.34),1.3)*(1-inn(O(t)));
 art('drum',(x,C,D)=>{circ(x,640,342,226,'rgba(0,0,0,.4)');circ(x,640,330,222,C,D,8);for(let i=0;i<12;i++){const a=i/12*TAU+.13;at(x,640+Math.cos(a)*205,330+Math.sin(a)*205,a,1,()=>rr(x,-15,-11,32,22,5,'#dfe4ec','#737b88',3))}circ(x,640,330,184,'#fbf4e2','#cdbf9d',5)},{box:[412,102,456,468]});
 art('mallet',x=>{rr(x,-13,-400,26,430,12,'#c98d4a','#6b4420',3);circ(x,0,-410,44,'#f4efe4','#a89a7c',4)},{box:[-48,-458,96,492]});
 const mal=s=>{const hs=H1.filter((h,i)=>i===2||i%2===s),m=s?1:-1;return S('mallet',t=>{const nx=hs.find(h=>h>t-.02),pr=hs.filter(h=>h<=t).pop(),u=Math.max(nx!=null?seg(t,nx-.16,.16)**2:0,pr!=null?1-out(seg(t,pr,.22)):0);return{r:m*lerp(0,-.42,u),y:(1-seg(t,0,.34))*260+O(t)*360}},{x:640+m*250-48,y:690-458,pv:[640+m*250,690]})};
 const big=(s,f)=>[0,1].map(i=>CAM(1.14,i?22:-22,4,[LET(s[i],BH,i?1070:210,300,290,even(s,290,300),0,GOLD('#fff','C'),(_,t)=>{const q=slam(t,H1[i]);return{s:q.s*(1+k(t)*.04),o:q.o*(1-O(t))}},{f,id:'dr'+f+i})],i?1070:210,300,[1.3,i?-160:160,-255]));
 return[DIM(.45,t=>({o:1-O(t)})),PUT(1.2,640,330,640,530,H1.flatMap(h=>[RING(h,640,330,'C',190,610,.7),RING(h,640,330,'#fff',190,470,.7)])),
  CAM(1.1,0,-2,[G(t=>({s:Math.max(.001,p(t)*(1+k(t)*.05)),o:1-O(t)}),[S('drum'),CR('u',640,330,220,t=>({s:1+k(t)*.06}))],{pv:[640,330]}),mal(0),mal(1)],640,330,[1.35,0,205]),
  SAY([big('승리',NO),big('진출',TH)],[big(['WE','WON'],NO),big(["WE'RE",'THRU'],TH)]),
  PUT(1.35,640,632,640,818,G(t=>{const q=pops(t,1.22,.3,1.6);return{...q,o:q.o*(1-O(t))}},[S(art('tag',(x,C)=>rr(x,340,576,600,112,16,'#fff',C,6),{box:[336,572,608,120]})),SCORE(640,634,92,INK,null)],{pv:[640,632]})),PUT(1.3,640,66,640,690,SUB(640,66,1.5))]});
});
