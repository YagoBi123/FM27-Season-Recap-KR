// The win, title, save and MOM scenes of the smaller occasions and of the five calm sets (no emblem); the 16 leagues and cups are in art-league.js: one look per competition from dev/comp (CMP.K, lib8.js), one plan for all of them.
// Ids: set + w, c, s or m. comp-lux-v1: words, crests and figures stand straight on one deep ground with the competition's own fine symbol; hairlines
// instead of plates. Places are scene units (1280 x 720); PUT gives the place in the 6 : 4 window that a win and the MOM share.
// The logo and the trophy of the user's FM graphics come first (marks logo, tro); without them our own emblem and trophy stand in the same place.
MAKERS.push(()=>{
const{K,EMB,EN,IDS,pic:svg,own}=CMP,X0=-52,XW=1384;
const fam=(f,w)=>s=>`${w} ${s}px "${f}", P`,PB=s=>`850 ${s}px P`;
const TALL={Anton:1.12,Antonio:1.06,'Barlow Condensed':1.1,'Big Shoulders Display':1.1,'Bodoni Moda':1,Unbounded:.74,Montserrat:.88,Figtree:.92,Outfit:.94,'Bricolage Grotesque':.94};   // figures of one size to the eye
const ADV={Montserrat:68,'Bricolage Grotesque':60,Anton:46,Outfit:64,'Barlow Condensed':46,Antonio:43,'Big Shoulders Display':48,Figtree:62,Unbounded:80,'Bodoni Moda':62};
for(const set of ['duel','frost','medal','debut','pure','fcut','term','note','pixel']){
const c=K[IDS[set]],x_=c.lx,C_=x_.al==='c',Fl=fam(c.f,c.fw),FT=w=>/[가-힣]/.test(w)?PB:Fl,big=TALL[c.f]||1;
// medal and debut say what the day is (mark day, mod-moment.js); worn on another day it is a plain win
const DAYW={medal:['결승 승리','WE WON IT'],debut:['첫 승!','OFF TO A WIN']}[set],SAYW=DAYW?f=>[G(null,[WINS(f)],{f:'!day'}),G(null,SAY([f(DAYW[0],'k')].flat(9),[f(DAYW[1],'e')].flat(9)),{f:'day'})]:WINS;
const sh=(a,d=.35)=>t=>show(t,a,d),up=(a,d=.45,y=26)=>t=>rise(t,a,d,y);
// the ground: one colour to every edge, then the symbol, faint where figures stand on it
const ground=(id,o,a=.05)=>[R(0,0,W,H,c.bg,sh(0,.15),{full:1}),x_.rim?[[X0,14,XW,3],[X0,703,XW,3]].map(q=>R(...q,x_.rim,sh(a,.4),{f:'!half'})):null,o?(()=>{const i=svg(set+id,0,0,692,360,()=>c.sym(692,360,o));return S(art(id,g=>g.drawImage(i,0,0,692,360),{box:[0,0,692,360],k:1.35}),sh(a,.4),{x:X0,y:0,w:XW,h:H})})():null];
const say=(id,ko,en,x,y,fs,col,al='left',pose,w=800)=>[[ko,'!en'],[en,'en']].map(([s,m],i)=>S(art('say'+id+i,q=>tx(q,s,al==='left'?-230:al==='right'?230:0,0,`${w} ${fs}px P`,col,al),{box:[-240,-fs*.75,480,fs*1.5]}),pose||null,{x:x-(al==='left'?10:al==='right'?470:240),y:y-fs*.75,f:m}));
const word=(s,x,y,mw,mh,col,pose,o={})=>{const L=lay(s,FT(s),mw,mh,/[가-힣]/.test(s)?-5:0),px=x-(o.al==='l'?0:L.w/2),py=y-L.h/2;return L.ls.map((l,i)=>l.c===' '?null:S(art('w'+(o.id||'')+s+i,g=>gly(g,L,l,px,py,{f:col}),{k:o.k||1.3}),pose&&(t=>pose(i,t)),{f:o.f}))};
const letters=a=>(i,t)=>rise(t,a+i*.07,.5,40);
const line=(x,y,w,h,a,o={})=>R(x,y,w,h,o.c||x_.line,t=>({sx:h<w?out(seg(t,a,.5)):1,sy:h<w?1:out(seg(t,a,.5))}),{f:o.f});
// every figure sits on the middle of its own ink, whatever the font's own middle line is
const num=(v,x,y,s,col)=>NUM(v,x,y,s*big,col,null,{st:'w',step:Math.round(ADV[c.f]||60),box:[-56,-60,112,120],draw:(q,i)=>{q.font=Fl(100);q.textBaseline='alphabetic';q.textAlign='left';const m=q.measureText(String(i));q.fillStyle=col;q.fillText(String(i),(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2)}});
// the logo of the competition, or our own emblem
const mark=(x,y,d,pose)=>{const e=c.plain?null:svg(set+'emb',-3,-3,106,106,()=>EMB[c.id]()),m=d*1.08;return G(pose,[e&&S(art('emb',g=>g.drawImage(e,0,0,106,106),{box:[0,0,106,106],k:1.5}),null,{x:x-m/2,y:y-m/2,w:m,h:m,f:'!logo'}),G(null,[S(art('tile',g=>rr(g,0,0,100,100,Math.max(4,x_.r*1.4),'#fff'),{box:[0,0,100,100],k:1.4}),null,{x:x-d/2,y:y-d/2,w:d,h:d}),CR('l',x,y,d*.82)],{f:'logo'})],{pv:[x,y]})};

/* ---- 승리 ---- */
{const S_=232,half=(ADV[c.f]||60)/200*S_*big,g=half+42,NW=Math.min(300,640-g-half-258),side=(v,name,goal,x,al,a)=>{const cx=al==='l'?x+80:x-80,tx_=al==='l'?x+184:x-184,st={al,w:NW};return[CR(v,cx,362,160,up(a)),
 G(up(a+.08),[G(null,[T(name,tx_,362,48,x_.on,null,st)],{f:'!'+goal+'0'}),G(null,[T(name,tx_,318,48,x_.on,null,st),[0,1,2].map(i=>T(goal+i,tx_,376+i*38,28,x_.soft,null,st))],{f:goal+'0'})])]};
scene(set+'w',{dur:4},O=>G(ends(O),[PUT(1.56,640,360,640,360,ground('soft',x_.wo)),
 C_?PUT(1.15,640,110,640,-88,mark(640,82,86,up(.15)),SAYW((w,l,f)=>word(w,640,176,620,66,x_.on,letters(.2),{id:'w'+l,f}))):
  PUT(1.15,60,110,70,-70,mark(108,112,96,up(.15)),(c.plain?[[60,'!logo'],[178,'logo']]:[[178]]).map(([x,g])=>G(null,SAYW((w,l,f)=>word(w,x,113,760,80,x_.on,letters(.2),{id:'w'+l,f,al:'l'})),{f:g}))),
 PUT(1.45,640,362,640,205,G(up(.35,.5,34),[num('u',640-g,362,S_,x_.acc),R(640-25,362-11,50,22,x_.acc),num('o',640+g,362,S_,x_.acc)])),
 PUT(1.2,60,362,70,530,side('u','us','g',60,'l',.5)),PUT(1.2,1220,362,1210,530,side('o','op','o',1220,'r',.58)),
 G(null,[PUT(1,640,590,640,760,line(60,582,1160,2,.75)),PUT(1.08,640,640,640,830,G(sh(.85),[0,1,2].map(i=>{const m=640+(i-1)*376;return[i?R(m-188,618,2,44,x_.line):null,T('x'+i,m,641,25,x_.soft,null,{w:128}),T('x'+i+'h',m-74,640,36,x_.on,null,{al:'r',w:100}),T('x'+i+'a',m+74,640,36,x_.on,null,{al:'l',w:100})]})))],{f:'x0'})]))}

/* ---- 우승 ---- */
{const id=c.id,h=id==='shield'?470:C_?560:600,tx0=C_?640:id==='uel'?990:958,by=C_?634:id==='shield'?602:660,trophy=svg(set+'cup',tx0-h*.6,by-h*1.06,h*1.2,h*1.12,()=>own(id,tx0,by,h));
const cup=t=>rise(t,.25,.8,60),tro=()=>[TRO(tx0,by-h/2,h,cup,{f:'tro'}),S(art('trophy',g=>g.drawImage(trophy,0,0,120,112),{box:[0,0,120,112],k:h/100*1.05}),cup,{x:tx0-h*.6,y:by-h*1.06,w:h*1.2,h:h*1.12,f:'!tro'})];
const base=(x,y)=>G(up(.9),[CR('u',x+52,y,104),T('club',x+128,y-34,46,x_.on,null,{al:'l',w:C_?290:430}),T('comp',x+128,y+12,28,x_.soft,null,{al:'l',w:C_?290:430}),T('year',x+128,y+46,25,x_.soft,null,{al:'l',w:200})]);
scene(set+'c',{dur:6.4},O=>G(ends(O),[ground('ground',x_.so??1),tro(),...(C_?[
 SAY([['우','승','!up'],['승','격','up']].map(([a,b,f])=>[word(a,218,300,300,216,x_.on,letters(.5),{id:'cA',f}),word(b,1062,300,300,216,x_.on,letters(.6),{id:'cB',f})]),
  [['CHAM','PIONS','!up'],['PRO','MOTED','up']].map(([a,b,f])=>[word(a,218,300,350,150,x_.on,letters(.5),{id:'cC',f}),word(b,1062,300,350,150,x_.on,letters(.6),{id:'cD',f})])),
 base(60,612),mark(1172,612,96,up(1))]:[
 mark(108,116,96,up(.2)),CUPS((w,l,f)=>word(w,56,330,600,236,x_.on,letters(.35),{id:'c'+l,al:'l',f})),base(60,560)])]))}

/* ---- 선방 ---- */
{const fx=956,wx=60;
scene(set+'s',{dur:2.6},O=>G(ends(O),[ground('ground',x_.so??1,0),
 G(t=>rise(t,.15,.45,90),[CR('p',fx,382,676)],{f:'face'}),
 S(art('b',g=>ball(g,0,0,170),{box:[-180,-180,360,360]}),t=>{const p=out(seg(t,.2,.45));return{x:lerp(500,0,p),y:lerp(-260,0,p),r:(1-p)*5,o:p>0?1:0}},{x:fx-180,y:180,f:'!face'}),
 mark(wx+48,150,96,up(.12,.3)),PEN((w,l,f)=>word(w,wx,346,560,214,x_.on,letters(.15),{id:'s'+l,f,al:'l'})),
 line(wx,500,220,3,.35,{c:x_.acc}),G(up(.4,.35),[T('gk',wx,560,46,x_.on,null,{al:'l',w:540})])]))}

/* ---- MOM ---- */
{const L=x_.al==='l',fx=L?330:944,x=L?700:60,chip=i=>[T('v'+i,x+i*172,378,68,x_.on,null,{al:'l',w:150}),T('k'+i,x+i*172,436,27,x_.soft,null,{al:'l',w:150})];
scene(set+'m',{dur:4,size:1},O=>G(ends(O),[PUT(2.05,L?420:880,360,640,360,ground('ground',x_.so??1)),
 PUT(1.05,fx,378,640,-59,G(t=>rise(t,.15,.55,70),[CR('p',fx,378,684)],{f:'face'}),G(t=>rise(t,.15,.55,70),[CR('u',fx,340,400)],{f:'!face'})),
 HALF(R(0,300,1280,793,c.bg,sh(0,.15)),R(130,299,1020,3,x_.line,sh(.3))),
 PUT(1.22,x,360,130,658,say('mm','최우수 선수','PLAYER OF THE MATCH',x,124,29,x_.soft,'left',up(.3)),G(up(.38),[T('last',x,204,96,x_.on,null,{al:'l',w:500})]),
  line(x,296,500,2,.5),G(up(.6),[0,1,2].map(i=>G(null,chip(i),{f:'v'+i}))),
  G(up(.78),[T('rate',x,572,176,x_.acc,null,{al:'l',w:300}),say('rt','평점','RATING',x+318,616,29,x_.soft)]),mark(x+356,536,88,up(.95)))]))}
}
});
