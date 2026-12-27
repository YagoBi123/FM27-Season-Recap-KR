// The win, title, save and MOM scenes of 구단 다큐 (docu), 카드 섹션 (tifo) and 입장권 (tick), jacob 12-27. Ids <set>w, c, s, m; helpers in ../trio.js.
// The frames are those of kit.js: 1280 x 720, wide (x -48 to 1328), half (a win 1280 x 1090, the MOM 1140 x 1466).
MAKERS.push(()=>{
const X0=-52,XW=1384,BC=s=>`800 ${s}px "Barlow Condensed"`,PX=s=>`850 ${s}px P`,sh=(a,d=.35)=>t=>show(t,a,d),up=(a,d=.45,y=26)=>t=>rise(t,a,d,y),L_=w=>({al:'l',w}),R_=w=>({al:'r',w});
const say=(id,ko,en,x,y,fs,c)=>[[ko,'!en'],[en,'en']].map(([s,m],i)=>S(art('say'+id+i,q=>tx(q,s,-230,0,`800 ${fs}px P`,c,'left'),{box:[-240,-fs*.75,480,fs*1.5]}),null,{x:x-10,y:y-fs*.75,f:m}));
const num=(v,x,y,s,c,f=BC,step=47)=>NUM(v,x,y,s,c,null,{st:'b',step,box:[-30,-52,60,104],k:2,draw:(q,i,C)=>{q.font=f(128);q.textBaseline='alphabetic';const m=q.measureText(String(i));q.fillStyle=c==='C'?C:c;q.fillText(String(i),(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2)}});
const shape=(name,box,draw,x,y,pose,o={})=>S(art(name,draw,{box,k:o.k||1}),pose||null,{x:x+box[0],y:y+box[1],...(o.f?{f:o.f}:{}),...(o.w?{w:o.w,h:o.h}:{})});
// team: crest, name, up to three scorers
const side=(v,name,goal,x,y,a,ink,so)=>{const st=L_(330);return[CR(v,x+56,y,112,up(a)),G(up(a+.08),[G(null,[T(name,x+134,y,42,ink,null,st)],{f:'!'+goal+'0'}),G(null,[T(name,x+134,y-48,42,ink,null,st),[0,1,2].map(i=>T(goal+i,x+134,y-1+i*33,26,so,null,st))],{f:goal+'0'})])]};
const stats=(y,ink,so,a=.85)=>G(sh(a),[0,1,2].map(i=>{const m=640+(i-1)*376;return[T('x'+i,m,y,24,so,null,{w:128}),T('x'+i+'h',m-74,y-1,34,ink,null,R_(100)),T('x'+i+'a',m+74,y-1,34,ink,null,L_(100))]}));
const three=(x,y,gap,ink,so,big=60)=>[0,1,2].map(i=>G(null,[T('v'+i,x+i*gap,y,big,ink,null,L_(150)),T('k'+i,x+i*gap,y+big*.83,26,so,null,L_(150))],{f:'v'+i}));

/* ================ 구단 다큐 ================ */
{const K='#f5f2ee',R1='#ff8d84',MU='#b9b3ae',BG='#0d0c0f',LN='#3a353d',W1=(s,x,y,mw,mh,pose,o={})=>LET(s,PX,x,y,mw,mh,-7,[{f:K}],pose,{al:'l',k:1.3,...o}),let_=a=>(i,t)=>rise(t,a+i*.06,.5,34);
const photo=()=>S(art('stad',x=>night(x,'stad',0,0,692,390,{q:.62,dim:.5,ay:.3,floor:.45,blur:.4}),{box:[0,0,692,390],k:.62}),t=>({o:seg(t,0,.5)}),{x:X0,y:0,w:XW,h:780});
const base=()=>[R(0,0,W,H,BG,sh(0,.12),{full:1}),PUT(1.2,640,0,640,-200,photo())],ep=(x,y,id,ko,en)=>G(sh(.15),[T('ep'+id,x,y,32,R1,null,L_(620))],{f:'ep'+id});
scene('docuw',{dur:4},O=>G(ends(O),[base(),
 PUT(1.12,64,160,70,-20,ep(66,62,'w'),WINS((w,l,f)=>W1(w,64,186,520,170,let_(.2),{id:'w'+l,f}))),
 PUT(1.12,1216,190,1210,110,G(up(.38,.5,40),[num('u',836,190,300,K),R(976,180,58,20,K),num('o',1144,190,300,K)])),
 PUT(1.12,64,450,70,520,side('u','us','g',66,450,.5,K,MU)),PUT(1.12,690,450,700,520,side('o','op','o',690,450,.58,K,MU)),
 PUT(1,640,640,640,800,G(null,[R(60,590,1160,2,LN,sh(.75)),stats(646,K,MU)],{f:'x0'}))]));
{const cup=t=>rise(t,.25,.8,50),h=560,by=650;
scene('docuc',{dur:6.4},O=>G(ends(O),[base(),TRO(980,by-h/2,h,cup,{f:'tro'}),shape('cup',[-250,-h-6,500,h+6],g=>flatCup(g,0,0,h-20,'#d9b25c','#b98f3c'),980,by,cup,{f:'!tro',k:.8}),
 ep(66,96,'c'),CUPS((w,l,f)=>W1(w,62,278,630,240,let_(.35),{id:'c'+l,f})),
 G(up(.9),[CR('u',122,540,116),T('club',206,500,44,K,null,L_(480)),T('comp',206,548,28,MU,null,L_(480)),T('year',206,586,26,MU,null,L_(300))])]))}
scene('docus',{dur:2.6},O=>G(ends(O),[base(),G(t=>rise(t,.15,.45,70),[CR('p',956,382,676)],{f:'face'}),shape('b',[-150,-150,300,300],g=>ball(g,0,0,140),950,380,t=>({...rise(t,.15,.45,70),r:(1-out(seg(t,.15,.8)))*2}),{f:'!face'}),
 PEN((w,l,f)=>W1(w,62,300,600,210,let_(.15),{id:'s'+l,f})),G(up(.4,.35),[T('gk',66,480,46,K,null,L_(540))])]));
{const x=66;scene('docum',{dur:4,size:1},O=>G(ends(O),[R(0,0,W,H,BG,sh(0,.12),{full:1}),PUT(1.55,900,300,640,-20,photo()),
 PUT(1.12,944,378,640,-30,G(t=>rise(t,.15,.6,50),[CR('p',944,386,700)],{f:'face'}),G(t=>rise(t,.15,.6,50),[CR('u',944,360,360)],{f:'!face'})),
 HALF(S(art('fall',g=>{g.fillStyle=vg(g,0,120,'rgba(13,12,15,0)',BG);g.fillRect(0,0,8,120)},{box:[0,0,8,120],k:1}),null,{x:0,y:150,w:1280,h:240}),R(0,389,1280,720,BG)),
 G(null,[ep(x,62,'m'),W1('MOM',x-2,152,470,118,let_(.2),{id:'m'})],{f:'!half'}),HALF(PUT(1.3,x,62,130,455,ep(x,62,'m'))),
 PUT(1.25,x,300,130,570,G(up(.38),[say('mm','최우수 선수','PLAYER OF THE MATCH',x,262,27,MU),T('last',x,324,72,K,null,L_(560))])),
 PUT(1.35,x,470,130,765,G(up(.55),[T('rate',x-2,456,128,K,null,L_(300)),say('rt','평점','RATING',x+232,488,28,MU)])),
 PUT(1.25,x,610,130,950,G(up(.72),three(x,590,176,K,MU)))]))}}

/* ================ 카드 섹션 ================ */
{const CRM=[245,239,227],GO=[255,206,52],PA='#17191f',SO='#b9bcc6',INK='#fff',s0=12;
const sheet=(box,draw,rgb,sz=s0)=>x=>{const m=document.createElement('canvas'),w=m.width=Math.ceil(box[2]),h=m.height=Math.ceil(box[3]),g=m.getContext('2d',{willReadFrequently:true});g.translate(-box[0],-box[1]);draw(g);const d=g.getImageData(0,0,w,h);cards(d.data,w,sz,rgb);g.putImageData(d,0,0);x.drawImage(m,box[0],box[1])};
const W2=(s,x,y,mw,mh,pose,o={})=>{const L=lay(s,BH,mw,mh,8),px=x-(o.al==='l'?0:L.w/2),py=y-L.h/2,z=o.s||s0,snap=v=>Math.floor(v/z)*z;return L.ls.map((l,i)=>{if(l.c===' ')return null;const a=snap(px+l.x)-z,b=[a,snap(py)-z,snap((i+1<L.ls.length?px+L.ls[i+1].x:px+L.w))+z-a,Math.ceil((L.h+3*z)/z)*z];return shape('w'+(o.id||'')+s+i,b,sheet(b,g=>gly(g,L,l,px,py,{f:'#fff'}),CRM,z),0,0,pose&&(t=>pose(i,t)),{f:o.f,k:1})})};
const flip=a=>(i,t)=>{const p=out(seg(t,a+i*.09,.32));return{sy:Math.max(p,.001),o:p>0?1:0}};
const n2=(v,x,y,s)=>NUM(v,x,y,s,'#f5efe3',null,{st:'t',step:66,box:[-39,-58,78,116],k:2,draw:(q,i)=>sheet([-78,-116,156,232],g=>{g.font=BH(200);g.textBaseline='alphabetic';const m=g.measureText(String(i));g.fillStyle='#fff';g.fillText(String(i),(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2)},CRM,s0*200/s)({drawImage:(m,a,b)=>q.drawImage(m,a/2,b/2,78,116)})});
const field=(o={})=>[R(0,0,W,H,'C',sh(0,.12),{full:1}),PUT(1.56,640,360,640,360,S(art('stand',g=>stand(g,0,0,692,360,s0/2),{box:[0,0,692,360],k:2}),t=>({o:seg(t,0,.25)}),{x:X0,y:0,w:XW,h:H}))];
const dash=(x,y)=>shape('dash',[0,0,72,36],g=>{g.fillStyle='#18151a';g.fillRect(0,0,72,36);for(let i=0;i<5;i++)for(let j=0;j<2;j++){g.fillStyle=`rgb(${CRM})`;g.fillRect(6+i*12+2,6+j*12+2,10,10)}},x-36,y-18);
scene('tifow',{dur:4},O=>G(ends(O),[field(),
 HALF(R(0,440,1280,480,PA,sh(.1,.2))),G(null,[R(X0,430,XW,310,PA,sh(.1,.2))],{f:'!half'}),
 PUT(1.22,320,216,640,-24,WINS((w,l,f)=>W2(w,320,216,500,220,flip(.2),{id:'w'+l,f}))),PUT(1.35,930,216,640,276,G(up(.5,.4,30),[n2('u',770,216,220),dash(930,216),n2('o',1090,216,220)])),
 PUT(1.1,70,528,40,580,side('u','us','g',70,528,.5,INK,SO)),PUT(1.1,690,528,670,580,side('o','op','o',690,528,.58,INK,SO)),PUT(1.1,640,668,640,812,G(null,[R(60,620,1160,2,'#343842'),stats(672,INK,SO)],{f:'x0'}))]));
{const h=560,by=644,tx0=980,b=[tx0-252,by-h-12,504,h+24],cup=t=>{const p=out(seg(t,.3,.6));return{sy:Math.max(p,.001),o:p>0?1:0}};
scene('tifoc',{dur:6.4},O=>G(ends(O),[field(),TRO(tx0,by-h/2,h,t=>rise(t,.25,.8,60),{f:'tro'}),shape('cup',b,sheet(b,g=>flatCup(g,tx0,by,h-20,'#fff','#fff'),GO),0,0,cup,{f:'!tro'}),
 CUPS((w,l,f)=>W2(w,60,262,650,270,flip(.35),{id:'c'+l,al:'l',f,s:/[가-힣]/.test(w)?12:9})),
 G(up(.9),[shape('plate',[0,0,580,156],g=>rr(g,0,0,580,156,10,PA),60,478),CR('u',138,556,108),T('club',212,520,44,INK,null,L_(410)),T('comp',212,565,27,SO,null,L_(410)),T('year',212,600,25,SO,null,L_(300))])]))}
scene('tifos',{dur:2.6},O=>G(ends(O),[field(),G(t=>rise(t,.15,.45,90),[CR('p',956,382,676)],{f:'face'}),(b=>shape('b',b,sheet(b,g=>{g.fillStyle='#fff';g.beginPath();g.arc(0,0,190,0,TAU);g.fill();g.globalCompositeOperation='destination-out';[0,1,2,3,4,5].forEach(i=>{const a=i*TAU/5+Math.PI/2,X=i<5?Math.cos(a)*122:0,Y=i<5?Math.sin(a)*122:0;g.beginPath();g.arc(X,Y,i<5?30:46,0,TAU);g.fill()})},CRM),960,370,t=>({sy:Math.max(.001,out(seg(t,.2,.35)))}),{f:'!face'}))([-204,-204,408,408]),
 PEN((w,l,f)=>W2(w,60,290,620,230,flip(.15),{id:'s'+l,f,al:'l',s:9})),G(up(.4,.35),[shape('gkp',[0,0,560,84],g=>rr(g,0,0,560,84,10,PA),60,452),T('gk',88,494,44,INK,null,L_(510))],{f:'gk'})]));
{const x=64;scene('tifom',{dur:4,size:1},O=>G(ends(O),[R(0,0,W,H,'C',sh(0,.12),{full:1}),PUT(2,1000,360,640,-40,shape('wave',[0,0,336,360],g=>{waves(g,0,0,336,360,6,'#f1ebdf');stand(g,0,0,336,360,6)},660,0,sh(0,.2),{k:2,w:672,h:720})),
 PUT(1.05,970,378,640,-59,G(t=>rise(t,.15,.55,70),[CR('p',970,386,700)],{f:'face'}),G(t=>rise(t,.15,.55,70),[shape('patch',[-200,-200,400,400],g=>rr(g,-200,-200,400,400,28,PA),970,350),CR('u',970,350,290)],{f:'!face'})),
 G(null,[S(art('stand',g=>stand(g,0,0,692,360,s0/2),{box:[0,0,692,360],k:2}),null,{x:660-XW,y:0,w:XW,h:H}),R(X0,250,660-X0,480,PA,sh(0,.15))],{f:'!half'}),HALF(R(0,300,1280,900,PA,sh(0,.15))),
 G(null,W2('MOM',344,126,520,168,flip(.2),{id:'m'}),{f:'!half'}),
 PUT(1.22,x,330,130,400,G(up(.38),[say('mm','최우수 선수','PLAYER OF THE MATCH',x,300,27,SO),T('last',x,362,72,INK,null,L_(560))])),
 PUT(1.35,x,500,130,610,G(up(.55),[T('rate',x-2,482,120,INK,null,L_(300)),say('rt','평점','RATING',x+222,512,28,SO)])),
 PUT(1.25,x,610,130,850,G(up(.72),three(x,606,176,INK,SO,56)))]))}}

/* ================ 입장권 ================ */
{const PA='#f6efe2',NK='#1a1817',SO='#5b524a',HO='#8b8071',PL='rgba(96,66,10,.2)',GOLD_='#e3bb55',let_=a=>(i,t)=>rise(t,a+i*.06,.42,22);
const W3=(s,x,y,mw,mh,pose,o={})=>LET(s,/[가-힣]/.test(s)?P:BC,x,y,mw,mh,o.g??-2,[{f:o.c||NK}],pose,{al:'l',k:1.3,...o});
const tear=x=>S(art('tear',g=>holes(g,4,0,360,HO,9,1.9),{box:[0,0,8,360],k:2}),null,{x:x-8,y:-190,w:16,h:1100}),lines=(c=PL,n='lines')=>S(art(n,g=>print(g,0,0,692,360,c,9,.3),{box:[0,0,692,360],k:1.5}),sh(0,.3),{x:X0,y:0,w:XW,h:H});
const slide=t=>({x:70*(1-out(seg(t,.12,.4))),o:seg(t,.12,.2)});
const stamp=t=>{const p=seg(t,.55,.2);return{s:lerp(1.9,1,inn(p)),o:cl(p*2)}};
const ink=(w,l,f)=>shape('st'+l+w,[-200,-200,400,400],(g,C)=>{circ(g,0,0,186,null,C,11);circ(g,0,0,164,null,C,4);g.rotate(-.21);const q=/[가-힣]/.test(w)?P:BC,L=lay(w,q,262,150,-3);L.ls.forEach(c=>gly(g,L,c,-L.w/2,-L.h/2,{f:C}))},690,262,null,{f,k:1.15});
const row=(i,y)=>[T('x'+i+'h',66,y,32,NK,null,L_(180)),T('x'+i,474,y,25,SO,null,{w:300}),T('x'+i+'a',884,y,32,NK,null,R_(180))];
scene('tickw',{dur:4},O=>G(ends(O),[R(0,0,W,H,PA,sh(0,.12),{full:1}),PUT(1.56,640,360,640,360,lines()),
 G(slide,[G(null,[R(930,-200,420,1140,'C'),tear(914),num('u',1112,186,290,'#fff'),R(1080,351,64,18,'#fff'),num('o',1112,534,290,'#fff')])]),
 PUT(1,64,300,64,170,side('u','us','g',62,170,.4,NK,SO),side('o','op','o',62,356,.48,NK,SO),G(stamp,WINS((w,l,f)=>ink(w,l,f)),{pv:[690,262]})),
 PUT(1,64,600,64,730,G(null,[R(62,494,826,3,NK,sh(.7)),G(sh(.8),[0,1,2].map(i=>row(i,540+i*56)))],{f:'x0'}))]));
scene('tickc',{dur:6.4},O=>G(ends(O),[R(0,0,W,H,GOLD_,sh(0,.12),{full:1}),lines(),G(slide,[R(930,-10,420,740,NK),tear(914),TRO(1124,360,440,up(.4,.6,40),{f:'tro'}),shape('cup',[-160,-330,320,330],g=>flatCup(g,0,0,320,GOLD_,GOLD_),1124,520,up(.4,.6,40),{f:'!tro'})]),
 CUPS((w,l,f)=>W3(w,62,200,800,250,let_(.3),{id:'c'+l,f})),G(up(.8),[CR('u',120,440,112),T('club',200,402,44,NK,null,L_(660)),T('comp',200,448,28,'#3a2c0c',null,L_(660)),T('year',200,486,26,'#3a2c0c',null,L_(400))]),
 shape('bar',[0,0,520,84],g=>{g.fillStyle=NK;let u=0,i=0;while(u<514){const w=2+Math.floor(rnd(i*3+1)*4)*1.6;g.fillRect(u,0,w,84);u+=w+2+Math.floor(rnd(i*3+2)*3)*2;i++}},64,580,sh(1.1))]));
scene('ticks',{dur:2.6},O=>G(ends(O),[R(0,0,W,H,PA,sh(0,.12),{full:1}),lines(),G(slide,[R(700,-10,640,740,'C'),tear(684),G(t=>rise(t,.15,.45,70),[CR('p',1010,382,676)],{f:'face'}),shape('b',[-160,-160,320,320],g=>ball(g,0,0,150),1000,360,t=>({r:(1-out(seg(t,.15,.7)))*3}),{f:'!face'})]),
 PEN((w,l,f)=>W3(w,62,290,570,220,let_(.15),{id:'s'+l,f})),G(up(.4,.35),[T('gk',66,470,46,NK,null,L_(560))])]));
{const x=66;scene('tickm',{dur:4,size:1},O=>G(ends(O),[R(0,0,W,H,PA,sh(0,.12),{full:1}),PUT(2.05,640,360,640,520,lines()),
 HALF(PUT(4.5,640,0,640,-500,R(480,0,320,180.5,'C',sh(0,.15))),S(art('tearh',g=>{g.fillStyle=HO;for(let u=9;u<692;u+=9){g.beginPath();g.arc(u,4,1.9,0,TAU);g.fill()}},{box:[0,0,692,8],k:2}),null,{x:0,y:320,w:1384,h:16})),
 G(slide,[R(660,-10,680,740,'C'),tear(644)],{f:'!half'}),
 PUT(1.05,970,378,640,-52,G(t=>rise(t,.15,.55,60),[CR('p',990,386,700)],{f:'face'}),G(t=>rise(t,.15,.55,60),[shape('patch',[-190,-190,380,380],g=>rr(g,-190,-190,380,380,18,PA),990,360),CR('u',990,360,280)],{f:'!face'})),
 G(null,W3('MOM',x,124,480,150,let_(.2),{id:'m'}),{f:'!half'}),
 PUT(1.22,x,300,130,430,G(up(.38),[say('mm','최우수 선수','PLAYER OF THE MATCH',x,262,27,SO),T('last',x,324,72,NK,null,L_(560))])),
 PUT(1.35,x,470,130,640,G(up(.55),[T('rate',x-2,456,124,'C',null,L_(300)),say('rt','평점','RATING',x+228,488,28,SO)])),
 PUT(1.25,x,610,130,870,G(up(.72),three(x,596,176,NK,SO)))]))}}
});
