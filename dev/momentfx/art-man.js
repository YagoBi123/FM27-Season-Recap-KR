// MOM (five seconds) and SAVE (under three). Marks: face = the player's own picture was found, pk = a penalty was saved, any text key.
MAKERS.push(()=>{
const shirt=(X,Y,s,pose)=>G(pose,[S(art('shirt',(x,C,D)=>{const body=()=>{x.beginPath();x.moveTo(-62,-150);x.quadraticCurveTo(0,-122,62,-150);x.lineTo(122,-126);x.lineTo(186,-20);x.lineTo(122,16);x.lineTo(104,-22);x.lineTo(108,170);x.lineTo(-108,170);x.lineTo(-104,-22);x.lineTo(-122,16);x.lineTo(-186,-20);x.lineTo(-122,-126);x.closePath()};body();x.fillStyle=C;x.fill();x.save();x.clip();x.fillStyle=D;for(let i=-3;i<4;i+=2)x.fillRect(i*31-15,-160,31,340);x.fillStyle='rgba(0,0,0,.18)';x.fillRect(70,-160,120,340);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(-190,-160,100,340);line(x,[[190,-28],[118,16]],'#fff',12,'butt');line(x,[[-190,-28],[-118,16]],'#fff',12,'butt');x.restore();body();x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=4;x.stroke();x.strokeStyle='#fff';x.lineWidth=11;x.beginPath();x.moveTo(-62,-150);x.quadraticCurveTo(0,-122,62,-150);x.stroke()},{box:[-190,-158,380,332]}),null,{x:X-190*s,y:Y-158*s,w:380*s,h:332*s}),
  T('shirt',X,Y-88*s,31*s,'#fff',null,{w:200*s}),NUM('no',X,Y+35*s,178*s,'#fff',null,{st:'o',step:60,draw:(x,i)=>tx(x,String(i),0,0,P(100),'#fff','center','rgba(0,0,0,.45)',7),box:[-38,-50,76,100]})],{pv:[X,Y],f:'!face'});
const face=(X,Y,d,pose)=>CR('p',X,Y,d,pose,{f:'face'});
const RATE=(X,Y,s,c,pose)=>T('rate',X,Y,s,c,pose,{w:s*2.4});

/* card flip */
scene('card',{dur:5,size:.9},O=>{
 const HIT=1.35,an=t=>lerp(-3,0,out(seg(t,.1,HIT-.1)))*Math.PI,front=t=>Math.cos(an(t))>0&&t>1,turn=t=>{const p=out(seg(t,0,.5));return{x:lerp(-610,0,p),y:Math.sin(t*2.4)*5,sx:Math.max(.03,Math.abs(Math.cos(an(t)))),r:(1-p)*-.3}};
 art('cardF',(x,C)=>{rr(x,-172,-236,356,488,26,'rgba(0,0,0,.4)');rr(x,-178,-244,356,488,26,vg(x,-244,244,'#fff3b8',GO,'#a86a08'));rr(x,-164,-230,328,460,18,C);rr(x,-164,-230,328,460,18,vg(x,-230,230,'rgba(0,0,0,.6)','rgba(0,0,0,.05)','rgba(0,0,0,.66)'));x.save();x.beginPath();x.roundRect(-164,-230,328,460,18);x.clip();for(let i=0;i<9;i++)poly(x,[[-300+i*80,240],[-270+i*80,240],[-90+i*80,-240],[-120+i*80,-240]],'rgba(255,255,255,.06)');x.restore()},{box:[-180,-246,366,500]});
 art('cardB',x=>{rr(x,-172,-236,356,488,26,'rgba(0,0,0,.4)');rr(x,-178,-244,356,488,26,vg(x,-244,244,GO,'#a86a08'));rr(x,-164,-230,328,460,18,'#1b1020');for(let i=0;i<6;i++)for(let j=0;j<8;j++)star(x,-136+i*54,-204+j*58,12,'rgba(255,200,61,.3)');circ(x,0,0,92,'#1b1020',GO,6)},{box:[-180,-246,366,500]});
 const X=350,Y=340;
 return G(t=>({o:1-O(t)}),[DIM(.68),GLOW(X,Y,480,'#ffc850',t=>({o:.45*seg(t,HIT,.3)})),RAYS(X,Y,16,'#ffe08a',t=>({s:1.5,r:t*.14,o:.18*seg(t,HIT,.3)})),CONF(HIT,44,[GO,'#fff','C'],3300),
  G(turn,[G(t=>({o:front(t)?0:1}),[S('cardB',null,{x:X-180,y:Y-246}),CR('u',X,Y,124)]),G(t=>({o:front(t)?1:0}),[S('cardF',null,{x:X-180,y:Y-246}),face(X,Y+6,268),shirt(X,Y-22,.82),S(art('foot',x=>rr(x,-164,140,328,90,[0,0,18,18],'#14060a'),{box:[-164,140,328,90]}),null,{x:X-164,y:Y+140}),
   CUT(X-164,Y-230,328,460,t=>({o:t>HIT+.1&&t<HIT+.6?1:0}),[S(art('gl',x=>poly(x,[[60,0],[140,0],[80,500],[0,500]],'rgba(255,255,255,.4)'),{box:[0,0,140,500],k:.7}),t=>({x:lerp(-200,400,seg(t,HIT+.1,.5))}),{x:X-164,y:Y-250})]),RATE(X-108,Y-188,58,'#ffe08a'),CR('u',X+118,Y-186,64),T('name',X,Y+186,34,'#fff',null,{w:310})])],{pv:[X,Y]}),
  LET('MOM',P,870,196,560,210,2,GOLD(),(i,t)=>slam(t,HIT+.05+i*.09)),T('name',870,366,60,'#fff',t=>{const e=out(seg(t,HIT+.4,.3));return{x:(1-e)*50,o:e}},{w:640}),
  [0,1,2].map(i=>G(t=>pops(t,HIT+.6+i*.1,.25),[S(art('chip',x=>rr(x,-92,-29,184,58,12,'rgba(255,255,255,.14)','rgba(255,255,255,.5)',2),{box:[-94,-31,188,62]}),null,{x:870+(i-1)*204-94,y:431}),T('s'+i,870+(i-1)*204,462,28,'#fff',null,{w:172})],{pv:[870+(i-1)*204,462],f:'s'+i}))])});

/* curtain */
scene('stage',{dur:5.4,foot:1},O=>{
 const OP=1.05,q=t=>io(seg(t,OP,.6))*(1-io(O(t))),up=t=>t-OP,a=t=>out(seg(t,0,.25))*(1-inn(O(t)));
 art('spot',x=>{poly(x,[[590,0],[690,0],[900,600],[380,600]],'rgba(255,246,200,.3)');x.fillStyle='rgba(255,246,200,.5)';x.beginPath();x.ellipse(640,600,260,38,0,0,TAU);x.fill()},{box:[378,0,524,640],k:1});
 art('podium',x=>{poly(x,[[480,640],[800,640],[770,540],[510,540]],GO,'#7a4a06',5);tx(x,'MOM',640,592,P(72),'#4a2a02')},{box:[474,535,332,110]});
 const cur=s=>S(art('cur'+s,x=>{const w=660;for(let i=0;i<9;i++){const X=i*w/9,q=x.createLinearGradient(X,0,X+w/9,0);q.addColorStop(0,'#5e0612');q.addColorStop(.45,'#d5122e');q.addColorStop(1,'#6e0816');x.fillStyle=q;x.fillRect(X,0,w/9+1,612+Math.sin(i*2)*7)}},{box:[0,0,660,622],k:.8}),t=>({sx:lerp(1,.115,q(t))}),{x:s?620:0,y:0,pv:[s?1280:0,0]});
 art('swag',x=>{for(let i=-2;i<11;i++){x.beginPath();x.ellipse(i*160,0,92,92,0,0,Math.PI);x.fillStyle=(i&1)?'#a80d24':'#c5102a';x.fill();x.strokeStyle=GO;x.lineWidth=9;x.stroke()}},{box:[-420,0,2120,98],k:1});
 const bulbs=k=>S(art('bulb'+k,x=>{for(let i=0;i<20;i++)circ(x,Math.cos(i/20*TAU)*111,Math.sin(i/20*TAU)*111,6.5,(i+k)%2?'#fff6c9':'#a86a08')},{box:[-119,-119,238,238]}),t=>({o:Math.floor(t*4)%2===k?1:0}),{x:1016-119,y:350-119});
 return G(t=>({o:a(t)}),[R(0,0,W,H,'#160609',null,{full:1}),VG(0,0,W,570,['#2a0d3a','#5b1c4e'],null),[0,1].map(j=>S(art('ds'+j,x=>{for(let i=j;i<40;i+=2)star(x,rnd(i)*W,rnd(i+50)*480,5+rnd(i+9)*9,'#ffdc82')},{box:[0,0,W,500],k:.8}),t=>({o:.25+.4*Math.sin(t*4+j*1.6)**2}))),VG(0,560,W,160,['#a5632f','#5e3014'],null),
  G(t=>({o:up(t)>0?1:0}),[S('spot'),S('podium'),face(640,396,290,t=>({y:lerp(60,0,out(seg(up(t),.1,.5)))})),shirt(640,370,1,t=>({y:lerp(60,0,out(seg(up(t),.1,.5)))})),
   G(t=>({o:out(seg(up(t),.6,.3))}),[T('first',290,300,54,'#fff',null,{w:400}),T('last',290,370,64,'#ffe08a',null,{w:400}),T('stats',290,440,27,'#fff',null,{w:400})]),
   G(t=>pops(up(t),.8,.35,2),[S(art('dial',x=>circ(x,0,0,128,'#14060a',GO,9),{box:[-134,-134,268,268]}),null,{x:882,y:216}),bulbs(0),bulbs(1),RATE(1016,350,92,'#fff'),SAY(...['평점','RATING'].map(s=>S(art('rl'+s,x=>tx(x,s,0,0,P(25),'#ffe08a'),{box:[-60,-16,120,32]}),null,{x:956,y:396})))],{pv:[1016,350]})]),
  cur(0),cur(1),S('swag'),
  [0,1].map(s=>S(art('light',x=>{x.fillStyle='rgba(255,248,210,.34)';x.beginPath();x.ellipse(0,0,170,190,0,0,TAU);x.fill()},{box:[-172,-192,344,384],k:.6}),t=>({x:640+Math.sin(t*4.4+s*Math.PI)*380,y:330,o:1-seg(up(t),0,.25)}),{x:-172,y:-192})),
  SAY(...['오늘의 MOM은?',"TODAY'S MOM IS..."].map(s=>S(art('who'+s,x=>tx(x,s,640,330,P(76),'#fff','center','rgba(60,0,10,.8)',14),{box:[240,270,800,120]}),t=>({o:up(t)<0?1:0}))))])});

/* magazine */
scene('mag',{dur:5,size:.92,foot:1},O=>{
 const HIT=.75,p=t=>out(seg(t,.3,HIT-.3));
 const pg=(n,c)=>art(n,x=>rr(x,-250,-326,500,652,4,c),{box:[-250,-326,500,652],k:.3});
 return G(t=>({o:1-O(t)}),[DIM(.6),S(pg('pgA','#c9ced6'),t=>({r:.06,o:t>HIT?1:0}),{x:402,y:30}),S(pg('pgB','#e6e9ee'),t=>({r:-.03,o:t>HIT?1:0}),{x:382,y:30}),
  G(t=>({r:lerp(.9,.018,p(t)),s:lerp(3,1,p(t)),o:cl(seg(t,.3,HIT-.3)*2)}),[S(art('cover',(x,C)=>{x.fillStyle='rgba(0,0,0,.4)';x.fillRect(-240,-312,500,652);x.fillStyle=vg(x,-326,326,'#ffe9c9','#ffd257','#ff9d3c');x.fillRect(-250,-326,500,652);circ(x,0,40,226,'rgba(255,255,255,.45)');tx(x,'YAGOBI',0,-256,P(124),C);x.fillStyle=INK;x.fillRect(-250,222,500,104)},{box:[-250,-326,512,668]}),null,{x:390,y:30}),
   face(640,412,380),shirt(640,390,1.22),S(art('foot',x=>{x.fillStyle=INK;x.fillRect(-250,222,500,104)},{box:[-250,222,500,104],k:.4}),null,{x:390,y:578}),T('name',414,612,38,'#fff',null,{al:'l',w:340}),T('stats',414,656,24,'#ffd257',null,{al:'l',w:340}),RATE(824,630,74,'#ffd257'),
   S(art('seal',(x,C)=>{at(x,0,0,-.16,1,()=>{star(x,0,0,86,C,'#fff',5,.8);tx(x,'MOM',0,2,P(47),'#fff')})},{box:[-92,-92,184,184]}),t=>pops(t,HIT+.35,.3,2.2),{x:376,y:128})],{pv:[640,356]}),
  [0,1].map(s=>[0,1,2].map(i=>{const X=s?1180-i*110:100+i*110,Y=610+(i%2)*42,at0=[.55,.95,1.25,1.7,2.3,3].map((h,j)=>h+((i+s*3+j)%6)*.09),fl=t=>at0.find(h=>t>=h&&t<h+.16),q=t=>fl(t)==null?1:(t-fl(t))/.16,rise=t=>lerp(200,0,out(seg(t,.05+i*.08,.35)));
   return[S(art('cam',x=>{rr(x,-52,-34,104,72,12,'#191c24','#4a5160',4);rr(x,-20,-50,42,20,5,'#191c24');circ(x,0,2,26,'#323846','#8a93a5',5);circ(x,0,2,12,'#5d7fb0')},{box:[-56,-54,112,96]}),t=>({y:rise(t)}),{x:X-56,y:Y-54}),GLOW(X,Y-52,150,'#ffffff',t=>({o:.85*(1-q(t))})),S(art('flash',x=>star(x,0,0,70,'#fff',null,0,.2),{box:[-71,-71,142,142]}),t=>({s:1-q(t)*.5,o:q(t)<1?1:0}),{x:X-71,y:Y-123})]}))])});

// ---- saves ----
const PK='pk',NP='!pk';
const gloveArt=art=>art('glove',x=>{const c='#19b36b',d='#0a3d25';rr(x,-70,96,150,90,16,'#0f1a2e');rr(x,-82,70,172,46,14,'#fff');rr(x,-88,-60,180,146,40,c,d,6);[[-88,-150,42],[-43,-178,44],[4,-176,44],[50,-148,40]].forEach(([X,Y,w])=>rr(x,X,Y,w,150,21,c,d,6));at(x,98,20,.75,1,()=>rr(x,-24,-92,48,122,23,c,d,6));rr(x,-62,-40,124,96,26,'#eafff4',d,4);for(let i=0;i<3;i++)rr(x,-44,-22+i*24,88,10,5,'#9fe8c4')},{box:[-94,-184,254,374]});
const GLOVE=(X,Y,s,flip,pose)=>G(pose,[S(gloveArt(art),flip?()=>({sx:-1}):null,{x:X-94*s,y:Y-184*s,w:254*s,h:374*s,pv:[X,Y]})],{pv:[X,Y]});
const BALL=(pose)=>S(art('ball',x=>ball(x,0,0,50),{box:[-53,-53,106,106],k:2}),pose,{x:-53,y:-53});
const PLATE=(t0,y)=>SAY(...[[['선방!',NP,540],['PK 선방!',PK,760]],[['SAVE!',NP,540],['PENALTY SAVE!',PK,760]]].map(l=>l.map(([s,f,w])=>G(t=>({sx:Math.max(.001,back(seg(t,t0,.28),1.4)),r:-.02,o:t>t0?1:0}),[S(art('sv'+w,x=>poly(x,[[-w/2+22,-62],[w/2+22,-62],[w/2-22,62],[-w/2-22,62]],'#0f1a2e','#fff',6),{box:[-w/2-30,-66,w+60,132]}),null,{x:640-w/2-30,y:y-66}),LET(s,BH,640,y,w-90,96,3,FLAT('#ffd23f','rgba(0,0,0,.6)'),(i,t)=>slam(t,t0+.12+i*(s.length>6?.03:.06)),{id:'sv'})],{pv:[640,y],f}))));
const SPIKE=(t0,X,Y)=>[RING(t0,X,Y,'#fff',90,420),S(art('spikes',x=>{for(let i=0;i<16;i++){const a=i/16*TAU;line(x,[[Math.cos(a)*120,Math.sin(a)*120],[Math.cos(a)*180,Math.sin(a)*180]],i%2?'#ffd23f':'#fff',8)}},{box:[-186,-186,372,372],k:1}),t=>{const q=seg(t,t0,.45);return{s:1+out(q)*1.3,o:q>0&&q<1?1-q:0}},{x:X-186,y:Y-186})];

scene('glove',{dur:2.7,size:.62},O=>{const HIT=.55,j=t=>t>HIT?Math.sin((t-HIT)*50)*9*Math.exp(-(t-HIT)*9):0,c=t=>inn(seg(t,.3,HIT-.3));
 return G(t=>({x:j(t),y:inn(O(t))*620,o:1-seg(O(t),.6,.4)}),[SPIKE(HIT,640,250),BALL(t=>{const q=seg(t,0,HIT);return{x:lerp(980,640,q),y:lerp(120,250,q)-Math.sin(q*Math.PI)*60,s:lerp(6,104,inn(q))/50,r:t<HIT?t*14:HIT*14}}),
  [-1,1].map(s=>GLOVE(640,270,1.12,s>0,t=>({x:s*lerp(760,176,c(t)),r:s*lerp(.5,-.12,c(t))}))),PLATE(HIT+.1,524)])});

scene('shut',{dur:2.9,size:.62},O=>{const HIT=.62,X0=250,Y0=130,w=780,h=360,d=t=>inn(seg(t,.28,.24)),jj=t=>t>HIT?Math.sin((t-HIT)*60)*8*Math.exp(-(t-HIT)*10):0;
 const word=(s,f)=>S(art('sh'+s,x=>{const L=lay(s,BH,650,210,4);word_(x,L,640-L.w/2,Y0+176-L.h/2)}),null,{f}),word_=(x,L,px,py)=>{L.ls.forEach(l=>gly(x,L,l,px,py,{f:'#c4122b',st:'#fff',lw:20}));L.ls.forEach(l=>gly(x,L,l,px,py,{f:'#c4122b'}))};
 return G(t=>({x:jj(t),y:lerp(-40,0,out(seg(t,0,.22)))-inn(O(t))*620,o:out(seg(t,0,.22))}),[S(art('net',x=>{x.fillStyle='rgba(8,18,30,.55)';x.fillRect(X0,Y0,w,h);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=2;x.beginPath();for(let X=0;X<=w;X+=30){x.moveTo(X0+X,Y0);x.lineTo(X0+X,Y0+h)}for(let y=0;y<=h;y+=30){x.moveTo(X0,Y0+y);x.lineTo(X0+w,Y0+y)}x.stroke()},{box:[X0,Y0,w,h],k:1})),
  CUT(X0,Y0,w,h,null,[G(t=>({y:-h*(1-d(t))}),[S(art('door',x=>{for(let i=0;i<12;i++){const y=Y0+i*30;x.fillStyle=vg(x,y,y+30,'#e4e9f0','#aab4c2','#7b8797');x.fillRect(X0,y,w,30);x.fillStyle='#59636f';x.fillRect(X0,y+27,w,3)}rr(x,X0+w/2-60,Y0+318,120,20,8,'#39424e')},{box:[X0,Y0,w,h],k:1})),SAY([word('선방!',NP),word('PK 선방!',PK)],[word('SAVE!',NP),word('PEN SAVE!',PK)]),S(art('dent',x=>{for(let i=1;i<4;i++)circ(x,900,Y0+80,i*17,null,'rgba(40,50,62,.55)',4)},{box:[840,Y0+20,120,120]}),t=>({o:t>HIT?1:0}))])]),
  S(art('post',x=>{line(x,[[X0-6,Y0+h+16],[X0-6,Y0-6],[X0+w+6,Y0-6],[X0+w+6,Y0+h+16]],'#fff',20,'butt');rr(x,X0-6,Y0-52,w+12,46,10,'#39424e','#fff',4);},{box:[X0-20,Y0-56,w+40,h+76]})),SAY(...['오늘은 문 닫았어요',"SORRY, WE'RE CLOSED"].map(s=>S(art('shop'+s,x=>tx(x,s,640,Y0-28,P(27),'#ffd23f'),{box:[X0,Y0-56,w,56]})))),SPIKE(HIT,900,210),
  BALL(t=>{if(t<HIT){const q=seg(t,.1,HIT-.1);return{x:lerp(1330,900,q),y:lerp(660,210,q),s:lerp(74,42,q)/50,r:t*16,o:q>0?1:0}}const q=t-HIT;return{x:900+q*480,y:210-q*340+q*q*900,s:(42+q*46)/50,r:-q*12,o:q<1.1?1:0}})])});

scene('octo',{dur:3,size:.62},O=>{const c1='#f2653a',c2='#b83d1a',cx=640,cy=250,TT=[[-1,-.62],[-1,-.08],[-1,.42],[1,-.62],[1,-.08],[1,.42]],BHT=[.5,.75,1,.62,.88,1.12];
 art('body',(x,C)=>{rr(x,cx-86,cy+20,172,130,50,'#19b36b','#0a3d25',6);tx(x,'1',cx,cy+100,P(72),'#fff');x.beginPath();x.ellipse(cx,cy-46,124,116,0,0,TAU);x.fillStyle=c1;x.fill();x.strokeStyle=c2;x.lineWidth=6;x.stroke();circ(x,cx-58,cy-112,12,'#ff8f69');circ(x,cx-32,cy-128,8,'#ff8f69');x.beginPath();x.arc(cx,cy+8,26,.1,Math.PI-.1);x.closePath();x.fillStyle='#6b210c';x.fill();poly(x,[[cx-114,cy-92],[cx-100,cy-134],[cx+100,cy-134],[cx+114,cy-92]],C)},{box:[cx-130,cy-166,260,320]});
 const eye=s=>[S(art('eye'+s,x=>{circ(x,0,0,30,'#fff',c2,4);circ(x,s*4,2,15,'#141414');circ(x,s*4-5,-4,5,'#fff')},{box:[-34,-34,68,68]}),t=>({sy:Math.sin(t*2.3)>.97?.1:1}),{x:cx+s*42-34,y:cy-74}),S(art('brow'+s,x=>poly(x,[[s*14,-76],[s*74,-92],[s*72,-80],[s*16,-64]],'#6b210c'),{box:[-78,-96,156,36]}),null,{x:cx-78,y:cy-96})];
 const tent=([s,k],i)=>{const hx=cx+s*(330-Math.abs(k)*60),hy=cy+k*270,x1=cx+s*60,y1=cy+70,h=t=>t-BHT[i],kick=t=>h(t)>0?Math.exp(-h(t)*8)*Math.sin(h(t)*40)*14:0,r=t=>out(seg(t,.15+i*.04,.3));
  return[G(t=>({s:Math.max(.01,r(t)),r:Math.sin(t*4+i*1.3)*.04+kick(t)*.0022*s}),[S(art('ten'+i,x=>{for(const[w,c]of[[46,c2],[36,c1]]){x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.beginPath();x.moveTo(x1,y1);x.bezierCurveTo(cx+s*170,y1+90-k*60,cx+s*190,hy+30*Math.sin(i),hx,hy);x.stroke()}},{box:[Math.min(x1,hx)-40,Math.min(y1,hy)-60,Math.abs(hx-x1)+80,Math.abs(hy-y1)+190]})),GLOVE(hx+s*22,hy,.42,s>0,()=>({r:s*(.5+k*.6)}))],{pv:[x1,y1]}),
   BALL(t=>{const q=h(t);if(q<-.4||q>.7)return{o:0};return q<0?{x:lerp(hx+s*620,hx+s*74,1+q/.4),y:lerp(hy-160,hy,1+q/.4),s:.6,r:t*15}:{x:hx+s*(74+q*700),y:hy-q*260+q*q*900,s:.6,r:-t*12}}),S(art('pow',x=>star(x,0,0,70,'#fff',null,0,.4),{box:[-71,-71,142,142],k:1}),t=>{const q=seg(t,BHT[i],.25);return{s:1-q*.4,o:q>0&&q<1?1-q:0}},{x:hx+s*60-71,y:hy-71})]};
 return G(t=>({y:lerp(520,0,back(seg(t,0,.35),1.5))+inn(O(t))*640,o:1-seg(O(t),.6,.4)}),[TT.map(tent),S('body'),eye(-1),eye(1),PLATE(.85,506)])});
});
