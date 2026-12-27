// The win, title, save and MOM scenes of 응원 머플러 (knit-set-v1, jacob 12-27): one scarf in the club's yarn. Words, figures and the cup are knitted in cream
// (dev/knit.js), names and numbers of the match stand on plain cream. Ids knitw, knitc, knits, knitm; the places follow art-comp.js.
MAKERS.push(()=>{
const CR_='#f3ead8',PA='#fbf6ec',NK='#2a1a17',SO='#5c4d46',LN='#dccfb6',X0=-52,XW=1384,sh=(a,d=.35)=>t=>show(t,a,d),up=(a,d=.45,y=26)=>t=>rise(t,a,d,y);
// draws with plain canvas calls, then knits what was drawn: s = the width of a stitch in scene units, q = the k of its sprite, so that no pixel is resampled (a third of the bytes)
const knitted=(box,s,draw,q=1.2)=>x=>{const m=document.createElement('canvas');m.width=Math.ceil(box[2]*q);m.height=Math.ceil(box[3]*q);const g=m.getContext('2d',{willReadFrequently:true});g.scale(q,q);g.translate(-box[0],-box[1]);draw(g);const d=g.getImageData(0,0,m.width,m.height);stitch(d.data,m.width,s*q);
 for(let i=0;i<d.data.length;i+=4){d.data[i]=243;d.data[i+1]=234;d.data[i+2]=216}g.putImageData(d,0,0);x.imageSmoothingEnabled=false;x.drawImage(m,box[0],box[1],m.width/q,m.height/q)};
const word=(s,x,y,mw,mh,pose,o={})=>{const L=lay(s,BH,mw,mh,4),px=x-(o.al==='l'?0:L.w/2),py=y-L.h/2,st=o.s||12;return L.ls.map((l,i)=>{if(l.c===' ')return null;const b=[px+l.x+l.l*0-14,py-14,l.a*L.h/1+0,L.h+28];b[2]=(i+1<L.ls.length?L.ls[i+1].x-l.x:L.w-l.x)+28;return S(art('w'+(o.id||'')+s+i,knitted(b,st,g=>gly(g,L,l,px,py,{f:'#fff'})),{box:b,k:1.2}),pose&&(t=>pose(i,t)),{x:b[0],y:b[1],f:o.f})})};
const letters=a=>(i,t)=>rise(t,a+i*.08,.5,44);
const num=(v,x,y,s)=>NUM(v,x,y,s,CR_,null,{st:'k',step:60,box:[-44,-56,88,112],k:2,draw:(q,i)=>knitted([-44,-56,88,112],1150/s*1.0,g=>{g.font=BH(100);g.textBaseline='alphabetic';const m=g.measureText(String(i));g.fillStyle='#fff';g.fillText(String(i),(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2)},3)(q)});
const bar=(x,y,w,h)=>S(art('bar'+w+h,knitted([0,0,w,h],12,g=>{g.fillStyle='#fff';g.fillRect(0,0,w,h)}),{box:[0,0,w,h],k:1.2}),null,{x,y});
// cloth over the whole frame: the yarn, then the stitches
const ground=(a=.2)=>[R(0,0,W,H,'C',sh(0,.15),{full:1}),PUT(1.56,640,360,640,360,S(art('cloth',g=>cloth(g,0,0,692,360,8,a),{box:[0,0,692,360],k:1.5}),sh(0,.15),{x:X0,y:0,w:XW,h:H}))];
// a band of cream rows from edge to edge, and one of blocks as on the hem of a scarf
const band=(y,h,a)=>R(X0,y,XW,h,CR_,t=>({sx:out(seg(t,a,.5))}));
const hem=(y,a)=>S(art('hem',g=>{for(let i=0;i<17;i++){g.fillStyle=CR_;g.fillRect(i*84,0,42,44);}cloth(g,0,0,XW,44,16,.2)},{box:[0,0,XW,44],k:.75}),sh(a),{x:X0,y});
const bars=(x,y,w,h,n)=>S(art('bars'+n,g=>{for(let i=0;i<n;i++){g.fillStyle=i%2?CR_:'rgba(0,0,0,0)';g.fillRect(i*w/n,0,w/n+.5,h)}cloth(g,0,0,w,h,16,.2)},{box:[0,0,w,h],k:.75}),null,{x,y});

/* ---- 승리 ---- */
const side=(v,name,goal,x,a)=>{const st={al:'l',w:330};return[CR(v,x+62,528,118,up(a)),G(up(a+.08),[G(null,[T(name,x+142,528,44,NK,null,st)],{f:'!'+goal+'0'}),G(null,[T(name,x+142,474,44,NK,null,st),[0,1,2].map(i=>T(goal+i,x+142,524+i*34,26,SO,null,st))],{f:goal+'0'})])]};
scene('knitw',{dur:4},O=>G(ends(O),[ground(),
 HALF(R(0,476,1280,440,PA,sh(.1,.2)),R(0,-162,1280,10,CR_,sh(.1)),R(0,440,1280,10,CR_,sh(.1))),SLIM({k:'g',c:[R(X0,420,XW,310,PA,sh(.1,.2)),band(22,9,.1),band(394,9,.15)],f:'!half'}),WIDE({k:'g',c:[R(X0,420,XW,310,PA,sh(.1,.2)),band(22,9,.1),band(394,9,.15)],f:'!half'}),
 PUT(1.22,320,212,640,-6,WINS((w,l,f)=>word(w,320,212,500,220,letters(.2),{id:'w'+l,f}))),
 PUT(1.35,930,212,640,292,G(up(.38,.5,40),[num("u",762,212,216),bar(916,196,52,32),num("o",1106,212,216)])),
 PUT(1,70,528,40,580,side('u','us','g',70,.5)),PUT(1,690,528,670,580,side('o','op','o',690,.58)),
 PUT(1.12,640,668,640,812,G(null,[R(60,620,1160,2,LN),G(sh(.85),[0,1,2].map(i=>{const m=640+(i-1)*376;return[T('x'+i,m,672,24,SO,null,{w:128}),T('x'+i+'h',m-74,671,34,NK,null,{al:'r',w:100}),T('x'+i+'a',m+74,671,34,NK,null,{al:'l',w:100})]}))],{f:'x0'}))]));

/* ---- 우승 ---- */
{const h=560,tx0=968,by=640,cup=t=>rise(t,.25,.8,60),b=[tx0-252,by-h-12,504,h+24];
scene('knitc',{dur:6.4},O=>G(ends(O),[ground(),hem(0,.15),hem(676,.15),TRO(tx0,by-h/2,h,cup,{f:'tro'}),S(art('cup',knitted(b,14,g=>flatCup(g,tx0,by,h-20,'#fff','#fff'),1),{box:b,k:1}),cup,{x:b[0],y:b[1],f:'!tro'}),
 CUPS((w,l,f)=>word(w,64,270,620,270,letters(.35),{id:'c'+l,al:'l',f,s:/[가-힣]/.test(w)?14:9})),
 G(up(.9),[S(art('plate',g=>rr(g,0,0,560,150,14,PA),{box:[0,0,560,150],k:1}),null,{x:64,y:478}),CR('u',140,553,108),T('club',212,518,44,NK,null,{al:'l',w:390}),T('comp',212,562,27,SO,null,{al:'l',w:390}),T('year',212,597,25,SO,null,{al:'l',w:300})])]))}

/* ---- 선방 ---- */
scene('knits',{dur:2.6},O=>G(ends(O),[ground(),band(22,9,.05),band(689,9,.05),G(t=>rise(t,.15,.45,90),[CR('p',956,382,676)],{f:'face'}),
 S(art('b',g=>ball(g,0,0,170),{box:[-180,-180,360,360]}),t=>{const p=out(seg(t,.2,.45));return{x:lerp(500,0,p),y:lerp(-260,0,p),r:(1-p)*5,o:p>0?1:0}},{x:776,y:180,f:'!face'}),
 PEN((w,l,f)=>word(w,60,300,600,230,letters(.15),{id:'s'+l,f,al:'l',s:9})),G(up(.4,.35),[T('gk',64,500,46,'#fff',null,{al:'l',w:540})])]));

/* ---- MOM ---- */
{const x=64,chip=i=>[T('v'+i,x+i*172,500,60,NK,null,{al:'l',w:150}),T('k'+i,x+i*172,550,26,SO,null,{al:'l',w:150})],say=(id,ko,en,X,y,fs,c)=>[[ko,'!en'],[en,'en']].map(([s,m],i)=>S(art('say'+id+i,q=>tx(q,s,-230,0,`800 ${fs}px P`,c,'left'),{box:[-240,-fs*.75,480,fs*1.5]}),null,{x:X-10,y:y-fs*.75,f:m}));
scene('knitm',{dur:4,size:1},O=>G(ends(O),[PUT(2.05,880,360,640,360,ground()),
 PUT(1.7,1000,360,640,-10,bars(660,0,672,720,8)),PUT(1.05,970,378,640,-59,G(t=>rise(t,.15,.55,70),[CR('p',970,386,700)],{f:'face'}),G(t=>rise(t,.15,.55,70),[S(art('patch',g=>circ(g,0,0,215,PA),{box:[-216,-216,432,432],k:.8}),null,{x:754,y:124}),CR('u',970,340,300)],{f:'!face'})),
 G(null,[R(X0,0,660-X0,720,'C',sh(0,.1)),S(art('cloth2',g=>cloth(g,0,0,712,250,16,.2),{box:[0,0,712,250],k:.75}),null,{x:X0,y:0}),R(X0,250,660-X0,480,PA,sh(0,.15)),R(X0,232,660-X0,9,CR_,sh(0,.15))],{f:'!half'}),
 HALF(R(0,300,1280,900,PA,sh(0,.15)),R(0,284,1280,16,'C',sh(0,.15))),
 G(null,word('MOM',344,126,520,168,letters(.2),{id:'m',s:10}),{f:'!half'}),
 PUT(1.22,x,330,130,400,G(up(.38),[say('mm','최우수 선수','PLAYER OF THE MATCH',x,306,27,SO),T('last',x,372,76,NK,null,{al:'l',w:560})])),
 PUT(1.22,x,500,130,640,G(up(.6),[0,1,2].map(i=>G(null,chip(i),{f:'v'+i})))),
 PUT(1.5,x,640,130,870,G(up(.78),[R(x,594,176,92,'C'),T('rate',x+88,641,74,PA,null,{w:170}),say('rt','평점','RATING',x+200,641,27,SO)]))]))}
});
