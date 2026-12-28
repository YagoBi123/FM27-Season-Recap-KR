// TITLE and PROMOTION: seven scenes, 6.4 to 7.2 seconds. Mark up = promotion (no trophy anywhere), otherwise the title with the won competition's own trophy.
MAKERS.push(()=>{
const UP='up',TI='!up',GREEN='#7dffab',WH='#fff';
const big=(s,f,y,maxW,maxH,cx,t0,layers,id)=>[0,1].map(i=>LET(s[i],BH,cx[i],y,maxW,even(s,maxW,maxH),0,layers,(_,t)=>slam(t,t0+i*.12),{f,id:id+(f||'')+i}));
const badge=(X,Y,r)=>[S(art('badge',(x,C)=>{circ(x,0,0,172,'#fff');circ(x,0,0,162,C);circ(x,0,0,150,'#fff')},{box:[-174,-174,348,348]}),null,{x:X-r,y:Y-r,w:2*r,h:2*r}),CR('u',X,Y,r*1.34)];
const lit=(X,Y,n,t0,al=.17)=>[[GO,'#ffe08a',TI],['#78ffaa','#b9ffd2',UP]].map(([a,b,f])=>[GLOW(X,Y,600,a,t=>({o:.42*out(seg(t,t0,.4)),s:.4+.6*out(seg(t,t0,.4))}),{f}),RAYS(X,Y,n,b,t=>({r:t*.15,o:al*out(seg(t,t0,.4))}),{f})]);

/* 1 lifting the trophy */
scene('lift',{dur:6.4,foot:1},O=>{
 const HIT=1.15,cy=292,y=t=>t<.8?lerp(980,520,out(seg(t,.1,.7))):lerp(520,cy,back(seg(t,.86,HIT-.76),1.9)),bob=t=>t>1.6?Math.sin((t-1.6)*5)*7:0,Y=t=>y(t)+bob(t)-cy;
 const arm=(i,front)=>{const s=i+(front?40:0),n=front?8:9,k=i-(n-1)/2,bx=640+k*(front?118:128),gx=640+k*(front?34:44),hy=cy+(front?186:120)+Math.abs(k)*(front?26:34)+rnd(s)*20,by=960,sk=SKIN[(i*3+(front?1:0))%4],mx=bx+(gx-bx)*.55,my=by+(hy-by)*.62;
  return S(art('arm'+s,(x,C,D)=>{const sl=i%2?C:D;line(x,[[bx,by],[gx,hy]],'rgba(0,0,0,.35)',54);line(x,[[mx,my],[gx,hy]],sk,38);line(x,[[bx,by],[mx,my]],sl,56);line(x,[[lerp(bx,mx,.93),lerp(by,my,.93)],[mx,my]],'#fff',56,'butt');circ(x,gx,hy,25,sk);for(let q=-1.5;q<2;q++)line(x,[[gx+q*11,hy-8],[gx+q*13,hy-34+Math.abs(q)*4]],sk,12)},{box:[Math.min(bx,gx)-60,hy-60,Math.abs(bx-gx)+120,1000-hy],k:1}),t=>({y:lerp(960-hy,Y(t),out(seg(t,.05+rnd(s)*.2,.5)))}))};
 const word=(s,f,layers)=>big(s,f,270,310,330,[228,1052],HIT+.05,layers,'li');
 return G(t=>({o:1-O(t)}),[DIM(.66),lit(640,cy,18,HIT),[...Array(9)].map((_,i)=>arm(i,0)),G(t=>({y:Y(t)}),[TRO(640,cy,430)],{f:TI}),G(t=>({y:Y(t),r:Math.sin(t*2)*.03}),badge(640,cy,172),{f:UP,pv:[640,cy]}),[...Array(8)].map((_,i)=>arm(i,1)),
  CONF(HIT,100,[GO,WH,'C','#ffe9a0'],300),SAY([word('우승',TI,GOLD()),word('승격',UP,GOLD(GREEN,'#06391b'))],[word(['TITLE','WON!'],TI,GOLD()),word(['GOING','UP!'],UP,GOLD(GREEN,'#06391b'))]),STRAP(612,HIT+.5)])});

/* 2 engraving the name */
scene('grave',{dur:7.2},O=>{
 const Z=2.35,TX=320,TY=330,z=t=>io(seg(t,Z,.75)),a=t=>1-O(t);
 const shp=(x,s,f,st,lw)=>{x.beginPath();x.moveTo(-100*s,-108*s);x.quadraticCurveTo(-50*s,-92*s,0,-118*s);x.quadraticCurveTo(50*s,-92*s,100*s,-108*s);x.bezierCurveTo(112*s,0,80*s,84*s,0,126*s);x.bezierCurveTo(-80*s,84*s,-112*s,0,-100*s,-108*s);x.closePath();if(f){x.fillStyle=f;x.fill()}if(st){x.strokeStyle=st;x.lineWidth=lw;x.stroke()}};
 const plate=au=>art('plate'+au,x=>{const q=x.createLinearGradient(-240,-260,240,280);(au?['#fff2bd','#e9b53a','#fff0b0','#c98a16','#f7d675']:['#f8fafc','#aab2bd','#eef1f5','#8b949f','#dfe4ea']).forEach((c,i)=>q.addColorStop(i/4,c));shp(x,2.42,'#0008');shp(x,2.38,q,au?'#7a4a06':'#59616c',5);shp(x,2.2,null,au?'#a56d0f':'#79828d',3)},{box:[-280,-300,560,620],k:au?1.2:.7});
 const wood=art('wood',x=>{x.fillStyle=vg(x,0,64,'#2a211d','#0f0b0a','#1d1613','#070505');x.fillRect(0,0,4,64)},{box:[0,0,4,64],k:1});
 // The close-up rides one camera; the lines are cut into the plate one after another.
 const cam=t=>({s:lerp(1,.07,z(t)),x:lerp(0,TX-640,z(t)),y:lerp(0,520-340,z(t)),o:a(t)*(1-seg(z(t),.45,.3))*out(seg(t,0,.3))}),camU=t=>({s:lerp(1,.86,z(t)),x:lerp(0,TX-640,z(t)),y:lerp(0,12,z(t)),o:a(t)*out(seg(t,0,.3))});
 const ks=[['year',-128,74,.45,.55,420],['club',-22,54,1.0,.6,440],[null,92,94,1.6,.35,240]],cur=t=>t<1?0:t<1.6?1:2,tip=t=>{const[,y,,b,d,w]=ks[cur(t)];return[640-w/2+w*seg(t,b,d),340+y]};
 const cutLine=(y,w,b,d,kids,f)=>CUT(640-w/2,340+y-70,w,140,t=>({x:-w*(1-seg(t,b,d)),o:t>b?1:0}),[G(t=>({x:w*(1-seg(t,b,d))}),kids)],{f});
 const lines=[cutLine(-128,420,.45,.55,[T('year',641.5,214.5,70,'#fff6cf',null,{w:410}),T('year',640,212,70,'#4a2a02',null,{w:410})]),cutLine(-22,440,1,.6,[T('club',641.5,320.5,54,'#fff6cf',null,{w:430}),T('club',640,318,54,'#4a2a02',null,{w:430})]),
  ...SAY(...[[['우승','승격'],94],[['CHAMPIONS','PROMOTED'],50]].map(([w,z])=>w.map((s,i)=>cutLine(92,z>60?240:380,1.6,.35,[S(art('cut'+s,x=>{tx(x,s,641.5,434.5,SE(z),'#fff6cf');tx(x,s,640,432,SE(z),'#4a2a02')}))],i?UP:TI))))];
 const close=(pose,f)=>G(pose,[S(plate(1),null,{x:360,y:40,w:560,h:620}),lines,CUT(400,60,480,520,t=>({o:t>1.95&&t<2.36?1:0}),[S(art('streak',x=>poly(x,[[60,0],[140,0],[80,560],[0,560]],'rgba(255,255,255,.7)'),{box:[0,0,140,560],k:.6}),t=>({x:lerp(-200,560,seg(t,1.95,.4))}),{x:400,y:40})])],{pv:[640,340],f});
 const grv=art('graver',x=>{poly(x,[[0,0],[26,-54],[54,-30]],'#e8edf3','#59616c',2);at(x,40,-42,-.72,1,()=>{rr(x,-2,-20,90,40,6,'#aeb6c1');rr(x,84,-27,330,54,20,'#6d3417');rr(x,96,-20,300,12,6,'#a45c30')})},{box:[-4,-350,380,354],k:1.1});
 return[DIM(.9,t=>({o:a(t)})),
  G(t=>({o:a(t)*(1-seg(z(t),0,.6))*out(seg(t,0,.3))}),[{k:'s',n:wood,x:0,y:-60,w:W,h:800,full:1},[-1,1].map(i=>S(plate(0),null,{x:640+i*500-240,y:74,w:480,h:532}))]),
  GLOW(TX,TY,520,'#ffcd5a',t=>({o:.4*a(t)*seg(z(t),.5,.5)})),
  G(t=>({s:lerp(3.2,1,seg(z(t),.3,.7)),o:a(t)*seg(z(t),.4,.35)}),[TRO(TX,TY,540)],{pv:[TX,520],f:TI}),close(cam,TI),close(camU,UP),
  [...Array(14)].map((_,i)=>S(art('sp'+i%2,x=>circ(x,0,0,5,i%2?'#fff':'#ffc14a'),{box:[-6,-6,12,12]}),t=>{if(t<.45||t>1.96)return{o:0};const[X,Y]=tip(t),q=(t*3+rnd(i))%1,g=-.4-rnd(i+8)*2.3;return{x:X+Math.cos(g)*q*150,y:Y+Math.sin(g)*q*120+q*q*130,s:1.1*(1-q)+.1,o:1-q}},{x:-6,y:-6,lite:1})),
  S(grv,t=>{const[X,Y]=tip(t);return{x:X,y:Y+Math.sin(t*70)*20,o:t>.4&&t<1.98?1:0}},{x:-4,y:-350}),
  G(t=>({o:a(t)}),[CONF(Z+.6,60,[GO,'#fff3c4',WH],700,'rain'),SAY(...[['우승!','승격!',560,.1],['CHAMPIONS!','PROMOTED!',620,.04]].map(([a,b,w,d])=>[[a,TI],[b,UP]].map(([s,f])=>LET(s,BH,880,232,w,240,4,GOLD(),(i,t)=>slam(t,Z+.55+i*d),{f})))),
   G(t=>{const e=out(seg(t,Z+.9,.3));return{x:(1-e)*60,o:e}},[CR('u',640,468,116),T('club',718,444,48,WH,null,{al:'l',w:520}),T('line2',718,502,32,'#ffd977',null,{al:'l',w:520})])])]});

/* 3 breaking through the table */
scene('table',{dur:6.4},O=>{
 const RH=74,BX=290,BW=700,BY=234,T0=.5,st=.17,sh=HIT=>t=>{const b=t-HIT,s=b>0&&b<.35?(1-b/.35)*14:0;return{x:Math.sin(t*90)*s,y:Math.cos(t*76)*s,o:1-O(t)}};
 art('rowO',x=>rr(x,0,0,BW,RH-8,10,'#1c2230'),{box:[0,0,BW,RH-8]});art('rowU',(x,C)=>{rr(x,0,0,BW,RH-8,10,C);rr(x,0,0,BW,RH-8,10,shine(x,0,RH))},{box:[0,0,BW,RH-8]});
 for(let n=1;n<7;n++){art('n'+n,x=>tx(x,String(n),0,0,P(36),'#aab3c4'),{box:[-16,-20,32,40]});art('m'+n,x=>tx(x,String(n),0,0,P(36),'#fff'),{box:[-16,-20,32,40]})}
 const half=(up,f)=>{const end=up?4:5,HIT=T0+st*end+(up?.34:.05),pos=t=>{const s=t<T0?0:Math.min(end,Math.floor((t-T0)/st)),fr=t<T0||s>=end?0:io(((t-T0)/st)%1);return 5-(s+fr)},fade=t=>(1-seg(t,HIT+(up?.42:.05),.3))*out(seg(t,0,.35)),y0=t=>lerp(120,0,out(seg(t,0,.35)));
  const show=(k,name,fn)=>[1,2,3,4,5,6].map(n=>S(k+n,t=>({o:fn(t)===n?1:0}),name));
  const bigP=t=>back(seg(t,HIT+(up?.5:.1),.42),1.2),ry=t=>{let r=pos(t)*RH;if(up&&t>=T0+st*end){r=t<HIT-.16?r+10*seg(t,T0+st*end,.18):lerp(RH+10,-150,inn(seg(t,HIT-.16,.16)));if(t>HIT)r=lerp(-150,16,out(seg(t,HIT,.5)))}return r};
  const rows=G(t=>({o:fade(t),y:y0(t)}),[T('comp',BX+4,BY-26,32,WH,null,{al:'l',w:560}),
   [0,1,2,3,4].map(i=>G(t=>({y:(i+cl(i+1-pos(t)))*RH}),[S('rowO',null,{x:BX,y:BY}),show('n',{x:BX+34,y:BY+13},t=>Math.round(i+cl(i+1-pos(t)))+1),S(art('dot',x=>circ(x,0,0,17,'#39435a'),{box:[-18,-18,36,36]}),null,{x:BX+94,y:BY+15}),T('r'+i,BX+158,BY+34,34,'#d8deea',null,{al:'l',w:380}),T('p'+i,BX+BW-44,BY+34,36,'#d8deea',null,{al:'r',w:120})])),
   up?[G(t=>({o:t<HIT?1:0}),[S(art('roof',x=>rr(x,0,0,BW+180,50,8,'#2b3650','#8fa3cf',3),{box:[-3,-3,BW+186,56]}),null,{x:BX-93,y:BY-119}),T('upper',640,BY-90,32,WH,null,{w:820})]),
    [...Array(18)].map((_,i)=>S(art('chip'+i%2,x=>poly(x,[[-34,-12],[30,-14],[36,10],[-28,14]],i%2?'#2b3650':'#46557a','#8fa3cf',2),{box:[-38,-18,78,36]}),t=>{const q=Math.max(0,t-HIT),X=BX-90+(i%9)*98+40;return{x:X+(X-640)*q*1.9,y:BY-116+(i>8?25:0)+12-(260+rnd(i)*300)*q+900*q*q,r:(rnd(i)-.5)*14*q,o:t>HIT&&q<1.2?1:0}},{x:-38,y:-18}))]:null]);
  const us=G(t=>({y:ry(t)+y0(t),o:bigP(t)>0?0:out(seg(t,0,.35))}),[S('rowU',null,{x:BX,y:BY}),show('m',{x:BX+34,y:BY+13},t=>Math.round(pos(t))+1),CR('u',BX+112,BY+33,54),T('club',BX+158,BY+34,34,WH,null,{al:'l',w:380})]);
  const word=up?['승격 확정!','PROMOTED!']:['우승 확정!','CHAMPIONS!'],CY=340;
  const panel=G(t=>({sx:Math.max(.001,lerp(BW/1130,1,bigP(t))),sy:lerp(.27,1,bigP(t)),y:lerp(up?-90:-73,0,cl(bigP(t)*1.2)),o:bigP(t)>0?1:0}),[S(art('panel'+(up?'U':'T'),(x,C)=>{rr(x,8,12,1130,250,18,'rgba(0,0,0,.45)');rr(x,0,0,1130,250,18,C);rr(x,0,0,1130,250,18,shine(x,0,250),up?GREEN:GO,7)},{box:[-5,-5,1146,270]}),null,{x:70,y:CY-130})],{pv:[640,CY]});
  return G(sh(HIT),[lit(640,300,16,HIT+.1,.15).flat().filter(n=>n.f===(up?UP:TI)),rows,us,CONF(HIT+.1,64,up?[GREEN,WH,'C']:[GO,WH,'C'],900),panel,
   SAY(...word.map(s=>LET(s,BH,452,CY-28,520,150,2,FLAT(up?WH:'#ffe48a','rgba(40,0,6,.5)'),(i,t)=>pops(t,HIT+(up?.68:.3)+i*.05,.24,2.2),{al:'l',id:'tb'}))),T('line',454,CY+86,34,WH,t=>({o:seg(t,HIT+.8,.2)}),{al:'l',w:620}),
   G(t=>pops(t,HIT+(up?.83:.45),.35,1.8),[up?badge(256,CY,98):TRO(256,CY-34,400)],{pv:[256,CY]}),
   up?[0,1].map(i=>CUT(1060,CY-100,120,200,null,[S(art('chev'+i,x=>poly(x,[[-52,40],[0,-12],[52,40],[52,72],[0,20],[-52,72]],i?'#37d67a':GREEN),{box:[-54,-14,108,88]}),t=>({y:-((t*70)%16),o:bigP(t)>.9?1:0}),{x:1066,y:CY-4+i*66-20-14})])):G(t=>pops(t,HIT+.5,.35,1.8),[CR('u',1112,CY-6,120)],{pv:[1112,CY]})],{f})};
 return[DIM(.74,t=>({o:1-O(t)})),half(0,TI),half(1,UP)]});

/* 4 one more star / up through the sky */
scene('star',{dur:6.4,foot:1},O=>{
 const a=t=>out(seg(t,0,.35))*(1-O(t));
 const title=(()=>{const HIT=1.35,hit=t=>t-HIT;
  art('gstar',x=>{star(x,0,4,94,RIM);for(let i=0;i<10;i++){const q=-Math.PI/2+i*TAU/10,b=q+TAU/10,ra=i%2?38:84,rb=i%2?84:38;poly(x,[[0,0],[Math.cos(q)*ra,Math.sin(q)*ra],[Math.cos(b)*rb,Math.sin(b)*rb]],i%2?'#fff0ae':['#ffc83d','#f0a81c','#d98a0c','#e89a14','#ffd45c'][i>>1])}},{box:[-96,-96,192,196],k:1.7});
  const u=t=>{const q=seg(t,.62,HIT-.62);return inn(q)*.4+q*.6};
  return[VG(0,0,W,H,['#040515','#101544','#3a1a52'],t=>({o:a(t)*.95}),{full:1}),[0,1,2].map(j=>S(art('st'+j,x=>{for(let i=j;i<150;i+=3)circ(x,rnd(i)*1880-300,rnd(i+100)*900-90,.8+rnd(i+200)*2,WH)},{box:[-300,-100,1880,920],k:.9}),t=>({o:a(t)*(.2+.6*Math.sin(t*2.4+j*2)**2)}))),
   G(t=>{const h=hit(t),s=h>0&&h<.4?(1-h/.4)*13:0;return{x:Math.sin(t*88)*s,y:Math.cos(t*73)*s,o:1-O(t)}},[GLOW(640,140,640,'#ffcd5a',t=>({o:.55*out(seg(hit(t),0,.2))})),RAYS(640,140,14,'#ffe9a8',t=>({r:t*.12,o:.2*out(seg(hit(t),0,.3))})),
    CR('u',640,330,250,t=>{const h=hit(t);return{s:Math.max(.001,back(seg(t,.25,.4),1.4)*(h>0?1+.13*Math.max(0,1-h/.35)*Math.sin(h*18):1))}}),
    [...Array(16)].map((_,i)=>S(art('tl'+i%3,x=>circ(x,0,0,32,['#fff','#ffd86b','#ff9d3c'][i%3]),{box:[-33,-33,66,66],k:1}),t=>{const v=u(t)-i*.028,on=t>.62&&t<HIT&&v>0;return{x:lerp(1420,640,Math.max(0,v)),y:lerp(-260,142,Math.max(0,v)),s:1-i/16,o:on?(1-i/16)*.8:0}},{x:-33,y:-33,lite:1})),
    S('gstar',t=>{const h=hit(t);return h<0?{x:lerp(1420,640,u(t)),y:lerp(-260,142,u(t)),r:t*9,o:t>.62?1:0}:{x:640,y:142,s:lerp(1.55,1,out(seg(h,0,.25))),r:lerp(.9,0,out(seg(h,0,.3)))}},{x:-96,y:-96,pv:[0,0]}),
    RING(HIT,640,142,'#fff2c4',60,620,.6),RING(HIT,640,142,GO,30,390,.6),[...Array(20)].map((_,i)=>S(art('ss'+i%2,x=>star(x,0,0,20,i%2?WH:GO),{box:[-21,-21,42,42]}),t=>{const h=hit(t),r=out(seg(h,0,.6)),an=rnd(i)*TAU,q=60+r*(180+rnd(i+4)*380);return{x:640+Math.cos(an)*q,y:142+Math.sin(an)*q+r*r*120,s:1.1-r,o:h>0&&r<1?1:0}},{x:-21,y:-21,lite:1})),
    CONF(HIT+.2,50,[GO,'#fff3c4',WH],1300,'rain'),SAY(...['우승',['TITLE','WON!']].map(s=>big(s,null,330,280,290,[270,1010],HIT+.3,GOLD(),'st')))]),STRAP(560,HIT+.65)]})();
 const rise=(()=>{const HIT=1.9,u=t=>io(seg(t,.45,1.45)),cam=t=>u(t)*1900,sp=t=>Math.sin(u(t)*Math.PI);
  art('cloud',x=>{for(const[X,Y,r]of[[-90,10,52],[-30,-20,72],[45,-8,62],[105,16,44],[0,24,60]])circ(x,X,Y,r,WH)},{box:[-146,-96,300,184],k:1});
  const lev=(v,c,y)=>G(t=>({y:y(t)}),[S(art('lev'+c,x=>rr(x,253,-41,774,82,12,c,WH,5),{box:[248,-46,784,92]}),null,{x:248,y:-46}),T(v,640,0,46,WH,null,{w:740})]),y=t=>lerp(430,300,out(seg(t,.45,.6)))+(t<.45?14*seg(t,.25,.2):0)+(t>HIT?Math.sin((t-HIT)*3)*5:0)-300;
  const wing=s=>S(art('wing'+s,x=>{x.scale(s,1);for(let i=0;i<4;i++){x.save();x.rotate(-.42+i*.3);rr(x,-20,-17,158-i*24,34,17,i%2?'#eaf1fb':WH,'#9fb4d2',3);x.restore()}},{box:[-150,-90,300,230]}),t=>{const w=out(seg(t,.3,.3));return{s:Math.max(.01,w),r:s*(-.35*w+Math.sin(t*(t>HIT?4:14))*.16)}},{x:640+s*104-150,y:294-90,pv:[640+s*104,294]});
  return[VG(0,0,W,H,['#4a7fae','#8fc0dd','#cfe6ee'],t=>({o:a(t)*.96}),{full:1}),VG(0,0,W,H,['#0a1a4a','#2b63b8','#8fd0ff'],t=>({o:a(t)*u(t)}),{full:1}),GLOW(640,300,620,'#fff0aa',t=>({o:.6*a(t)*seg(u(t),.5,.5)})),RAYS(640,300,16,WH,t=>({r:t*.12,o:.16*a(t)*seg(u(t),.5,.5)})),
   G(t=>({o:a(t)}),[[...Array(12)].map((_,i)=>{const s=.8+rnd(i+9)*.8;return S('cloud',t=>{const Y=650-i*170+cam(t)*(.75+rnd(i+5)*.5);return{y:Y,s,o:Y>-160&&Y<900?.75:0}},{x:rnd(i)*W-146,y:-96,pv:[rnd(i)*W,0]})}),CONF(HIT,64,['C',WH,GO,GREEN],1500),
    lev('comp','#39455f',t=>600+cam(t)*.9),lev('upper','#0b7a43',t=>lerp(-1140,585,u(t))),[...Array(14)].map((_,i)=>R(rnd(i+3)*W,-140,5,140,WH,t=>({y:((rnd(i+60)*900+t*2600)%900),o:.5*sp(t)}),{lite:1})),
    G(t=>({y:y(t),s:Math.max(.001,back(seg(t,.05,.35),1.5))}),[S(art('flame',x=>{poly(x,[[-66,0],[66,0],[0,270]],'#ffb52e');poly(x,[[-34,0],[34,0],[0,160]],'#fff3b0')},{box:[-68,-2,136,274],k:1}),t=>({sy:Math.max(.01,(.35+.65*sp(t))*(1+Math.sin(t*60)*.07)),o:sp(t)>.05?1:0}),{x:572,y:394,pv:[640,396]}),wing(1),wing(-1),S(art('orb',(x,C)=>circ(x,640,300,134,WH,C,8),{box:[500,160,280,280]})),CR('u',640,300,206)],{pv:[640,300]}),
    SAY(...['승격',['GOING','UP!']].map(s=>big(s,null,290,250,260,[170,1110],HIT,GOLD(WH,'C'),'su')))])]})();
 return[G(null,title,{f:TI}),G(null,rise,{f:UP})]});

/* 5 casting gold */
scene('cast',{dur:6.6},O=>{
 const CR0=2.7,half=(s,f)=>{const L=lay(s,BH,s.length>4?880:760,300,6),px=640-L.w/2,py=330-L.h/2,id='c'+s,LV=t=>py+L.h+8-(L.h+16)*seg(t,.75,1.2);
  const metal=(n,c)=>art(n+id,x=>word(x,L,px,py,{f:vg(x,py,py+L.h,...c),st:vg(x,py,py+L.h,...c),lw:4}),{k:s.length>4?.9:1.4});metal('hot',['#fffac8','#ffbe28','#ff5a0a']);metal('cool',['#fff3b8',GO,'#e08f0c']);
  return[G(t=>({o:t<CR0?out(seg(t,0,.3)):0}),[S('mould'),S(art('hole'+id,x=>{word(x,L,px,py-5,{f:'#1d1714',st:'#1d1714',lw:12});word(x,L,px,py+4,{f:'#120d0b'})})),
    CUT(px-20,py-20,L.w+40,L.h+40,t=>({y:LV(t)-py+20}),[G(t=>({y:-(LV(t)-py+20)}),[S('hot'+id),S('cool'+id,t=>({o:seg(t,1.95,.5)}))])])],{f}),
   LET(s,BH,640,330,s.length>4?880:760,300,6,GOLD(),(i,t)=>({s:1+.1*Math.max(0,1-(t-CR0)/.25),o:t>=CR0?1:0}),{f,id:'cg'}),S(art('glint',x=>star(x,0,0,46,WH,null,0,.18),{box:[-47,-47,94,94]}),t=>{const q=seg(t,CR0+.35,.5);return{x:lerp(px+20,px+L.w-20,q),y:py+30,s:Math.max(.01,Math.sin(q*Math.PI)),o:q>0&&q<1?1:0}},{x:-47,y:-47,f})]};
 art('mould',x=>{rr(x,150,120,980,420,24,'#4a403a','#2a231f',10);for(let i=0;i<160;i++)circ(x,165+rnd(i)*950,135+rnd(i+300)*390,1+rnd(i+9)*3.4,i%2?'#5d5149':'#3a312c')},{box:[144,114,992,432],k:1});
 const kd=t=>out(seg(t,.2,.4))*(1-inn(seg(t,2.0,.35))),tilt=t=>io(seg(t,.5,.25))*(1-io(seg(t,1.9,.2))),cx=t=>lerp(330,900,seg(t,.8,1.05)),cy=t=>lerp(-200,40,kd(t));
 return G(t=>({o:1-O(t)}),[DIM(.82),GLOW(640,330,620,'#ffc850',t=>({o:.45*seg(t,CR0,.3)})),RAYS(640,330,18,'#ffe08a',t=>({r:t*.12,o:.17*seg(t,CR0,.3)})),GLOW(640,350,480,'#ff8214',t=>({o:t<CR0?.3*seg(t,.75,.6)*(1-seg(t,1.95,.5)):0})),
  SAY(...[['우승!','승격!'],['CHAMPIONS!','PROMOTED!']].map(([a,b])=>[half(a,TI),half(b,UP)])),
  [...Array(32)].map((_,i)=>S(art('clod'+i%2,x=>poly(x,[[-62,-40],[20,-46],[62,-30],[56,42],[-30,44],[-64,20]],i%2?'#4a403a':'#584b43','#2a231f',3),{box:[-67,-49,132,96],k:1}),t=>{const q=Math.max(0,t-CR0),X=150+(i%8+.5)*122,Y=120+(Math.floor(i/8)+.5)*105;return{x:X+(X-640)*q*1.2,y:Y-(120+rnd(i)*260)*q+1300*q*q,r:(rnd(i+2)-.5)*9*q,o:t>CR0&&q<1.1?1:0}},{x:-67,y:-49,lite:1})),
  R(-15,16,30,330,'#ffb52e',t=>({x:cx(t)+92,y:cy(t),o:tilt(t)>.8&&t<2?1:0})),R(-6,16,12,330,'#fff3b0',t=>({x:cx(t)+92,y:cy(t),o:tilt(t)>.8&&t<2?1:0})),
  [...Array(10)].map((_,i)=>S(art('drop',x=>circ(x,0,0,5,'#ffd86b'),{box:[-6,-6,12,12]}),t=>{const q=(t*2.6+rnd(i))%1;return{x:cx(t)+92+(rnd(i+4)-.5)*260*q,y:cy(t)+330-120*q+230*q*q,s:1.1-q,o:tilt(t)>.8&&t<2?1-q:0}},{x:-6,y:-6,lite:1})),
  S(art('pot',x=>{poly(x,[[-96,-74],[96,-74],[72,72],[-72,72]],'#3b4048','#1c1f24',5);x.fillStyle='#ff9d1e';x.fillRect(-88,-74,176,20);x.fillStyle='#fff0a8';x.fillRect(-80,-72,160,8);rr(x,-104,-90,208,20,8,'#565d68');rr(x,-10,-300,20,220,6,'#565d68')},{box:[-108,-302,216,378],k:1.1}),t=>({x:cx(t),y:cy(t),r:.95*tilt(t),o:kd(t)>0&&t<CR0?1:0}),{x:-108,y:-302,pv:[0,0]}),
  CONF(CR0,72,[GO,'#fff3c4',WH,'C'],2100),STRAP(592,CR0+.4)])});

/* 6 the parade */
scene('parade',{dur:6.6,foot:1},O=>{
 const a=t=>out(seg(t,0,.35))*(1-O(t));
 const street=L=>S(art('street'+L,x=>{for(let i=0;i<18;i++){const w=150+rnd(i+L*40)*70,X=-300+i*176,h=(L?300:430)+rnd(i+L*60)*130,c=L?['#b5533c','#c98a5b','#8d5a4a','#d8b48a'][i%4]:['#7fa9c9','#8fb6d3','#739dbd'][i%3];x.fillStyle=c;x.fillRect(X,610-h,w+34,h);if(L){x.fillStyle='#fff';x.fillRect(X,610-h,w+34,12);for(let r=0;r<4;r++)for(let q=0;q<3;q++)rr(x,X+22+q*54,640-h+r*76,32,46,4,(i+r+q)%3?'#ffe9a8':'#5d7f97')}}},{box:[-300,40,3100,570],k:.72}),t=>({x:-t*150*(L?1:.45)}));
 const bx=t=>lerp(-1250,0,out(seg(t,.1,1)))+Math.sin(t*1.6)*6;
 const man=i=>S(art('pl'+i,(x,C,D)=>{const X=228+i*104,m=i===4,y=282-(m?14:0),sk=SKIN[(i*3)%4];line(x,[[X-(m?28:26),y+34],[X-46,y-(m?64:34)]],sk,19);line(x,[[X+(m?28:26),y+34],[X+46,y-(m?64:34)]],sk,19);rr(x,X-35,y+20,70,130,20,i%2?D:C);x.fillStyle='#fff';x.fillRect(X-35,y+56,70,8);circ(x,X,y,28,sk);x.beginPath();x.arc(X,y,28,Math.PI*1.03,Math.PI*1.97);x.closePath();x.fillStyle=['#2b1a10','#141414','#6b3f1d','#d9a441'][i%4];x.fill();circ(x,X-9,y+3,3,'#111');circ(x,X+9,y+3,3,'#111');x.fillStyle='#fff';x.beginPath();x.arc(X,y+9,11,0,Math.PI);x.fill()},{box:[170+i*104,200,116,240]}),t=>({y:i===4?0:-Math.abs(Math.sin(t*6+i*1.7))*16}));
 const wheel=x=>[S(art('hub',q=>{circ(q,0,0,48,'#1b1d24');circ(q,0,0,28,'#c9ced8')},{box:[-49,-49,98,98]}),null,{x:x-49,y:567}),S(art('nuts',q=>{for(let i=0;i<5;i++)circ(q,Math.cos(i*TAU/5)*17,Math.sin(i*TAU/5)*17,4.5,'#5b6270')},{box:[-23,-23,46,46]}),t=>({r:t*4}),{x:x-23,y:593})];
 return G(t=>({o:a(t)}),[VG(0,0,W,H,['#3f8fd6','#a8dcf5','#fff2cf'],null,{full:1}),street(0),street(1),R(-400,600,2080,400,'#4a4f58'),CONF(-2,60,[GO,WH,'C','#7fd4ff'],2500,'rain'),
  G(t=>({x:bx(t),y:Math.sin(t*9)*2}),[R(170,622,960,18,'#000',()=>({o:.35})),[...Array(9)].map((_,i)=>man(i)),TRO(644,128,236,null,{f:TI}),G(null,badge(644,134,78),{f:UP}),
   S(art('coach',(x,C)=>{rr(x,160,366,970,250,[16,40,20,20],C);x.fillStyle='#fff';x.fillRect(160,366,970,10);rr(x,186,392,880,150,12,'#fff');rr(x,1080,392,38,100,8,'#cfe9f7')},{box:[158,364,974,254]})),
   SAY(...[['우승!','승격!',.12],['CHAMPIONS!','PROMOTED!',.05]].map(([a,b,d])=>[[a,TI],[b,UP]].map(([s,f])=>LET(s,BH,s.length>4?204:214,467,s.length>4?372:360,124,2,FLAT('C','rgba(0,0,0,.18)'),(i,t)=>slam(t,.7+i*d),{al:'l',f})))),
   T('club',826,440,54,INK,null,{w:460}),T('line2',826,504,36,'#5a6270',null,{w:460}),wheel(330),wheel(960)]),
  persons(24,0,{y:700,q:1,scarf:1,leave:()=>0}),persons(24,1,{y:700,q:1,scarf:1,leave:()=>0})])});

/* 7 flag on the summit */
scene('peak',{dur:6.6,foot:1},O=>{
 const HIT=1.75,u=t=>io(seg(t,.2,1.35)),hit=t=>t-HIT,cy=t=>lerp(-560,0,u(t)),a=t=>(1-O(t))*out(seg(t,0,.3));
 const far=(n,A,B,f)=>S(art(n,x=>{for(const[X,Y,w,c]of[[180,420,420,A],[1120,380,460,A],[420,500,360,B],[900,480,380,B]])poly(x,[[X-w,1000],[X,Y],[X+w,1000]],c)},{box:[-260,370,1860,630],k:.7}),t=>({y:cy(t)*.35}),{f});
 const body=[[640,330],[760,440],[800,430],[960,620],[1240,1400],[40,1400],[330,640],[470,470],[520,480]];
 const WP=[[400,1100],[520,900],[590,700],[560,560],[606,384]],man=t=>{const k=u(t)*4,i=Math.min(3,Math.floor(k)),f=k-i;return{x:lerp(WP[i][0],WP[i+1][0],f),y:lerp(WP[i][1],WP[i+1][1],f)-(hit(t)>0?Math.abs(Math.sin(hit(t)*7))*16:0)}};
 const leg=s=>S(art('leg',x=>line(x,[[0,0],[0,28]],'#fff',13),{box:[-8,-8,16,44]}),t=>({r:hit(t)>0?-s*.14:Math.sin(t*22)*.42*s-s*.1}),{x:s*7-8,y:-34,pv:[s*7,-26]});
 const N=10,fw=252/N,wy=(x,t)=>Math.sin(x*.024-t*8)*13*(x/300),fk=(x,t)=>(wy(x+6,t)-wy(x-6,t))/12,px=646,ln=250,py=336;
 const fl=x=>t=>({x:(x-0)*(out(seg(hit(t),0,.4))-1),y:wy(x,t),k:fk(x,t),sx:Math.max(.01,out(seg(hit(t),0,.4)))});
 return[VG(0,0,W,H,['#1a5fb0','#7cc4f0','#e8f7ff'],t=>({o:a(t)}),{full:1,f:UP}),VG(0,0,W,H,['#2a1a5e','#d1526b','#ffc36b'],t=>({o:a(t)}),{full:1,f:TI}),
  G(t=>({o:a(t)}),[S(art('sun',x=>circ(x,0,0,70,'rgba(255,240,190,.85)'),{box:[-72,-72,144,144],k:1}),t=>({y:lerp(560,200,u(t)),o:1-seg(hit(t),0,.3)}),{x:928,y:-72}),RAYS(640,250,16,WH,t=>({r:t*.1,o:.2*seg(hit(t),0,.3)})),far('farT','#6f6aa8','#5a5592',TI),far('farU','#8fb7d9','#6f9fc8',UP),
   G(t=>{const h=hit(t),s=h>0&&h<.3?(1-h/.3)*9:0;return{x:Math.sin(t*90)*s,y:cy(t)+Math.cos(t*80)*s}},[S(art('hill',x=>{poly(x,body,'#3b3f55');poly(x,[[640,330],[760,440],[800,430],[960,620],[1240,1400],[700,1400],[720,800],[640,600],[676,470]],'#2b2e41');poly(x,[[640,330],[760,440],[728,452],[706,430],[676,470],[640,440],[600,486],[572,440],[520,480]],'#fff');poly(x,[[640,330],[760,440],[728,452],[706,430],[676,470],[652,400]],'#d5dfef')},{box:[36,328,1208,1072],k:1})),
    G(t=>man(t),[leg(-1),leg(1),S(art('climber',(x,C)=>{line(x,[[18,-66],[36,-88]],SKIN[0],11);rr(x,-21,-76,42,54,12,C);circ(x,0,-94,19,SKIN[0]);x.beginPath();x.arc(0,-96,19,Math.PI,0);x.fillStyle='#3a2415';x.fill()},{box:[-24,-118,70,100],k:1.8})),S(art('hand',x=>line(x,[[0,0],[-20,16]],SKIN[0],11),{box:[-28,-8,36,32]}),t=>({r:hit(t)>0?1.6:0}),{x:-46,y:-74,pv:[-18,-66]}),
      G(t=>({o:hit(t)>0?0:1}),[R(31,-180,10,124,'#e9d7ad'),S(art('pen',(x,C)=>poly(x,[[0,0],[30,14],[0,28]],C),{box:[0,0,30,28]}),null,{x:40,y:-180})])],{pv:[0,0]}),
    G(t=>({o:hit(t)>0?1:0}),[S(art('mast',x=>rr(x,-5,0,10,264,4,'#e9d7ad','#6b5430',2),{box:[-7,-2,14,268]}),null,{x:px-7,y:py-ln-2}),
     [...Array(N)].map((_,i)=>[S(art('pf',(x,C)=>{x.fillStyle=C;x.fillRect(0,0,252,170);x.fillStyle='#fff';x.fillRect(0,0,252,14);x.fillRect(0,156,252,14);circ(x,126,85,62,'#fff')},{box:[0,0,252,170]}),fl(i*fw+fw/2),{u:[i*fw,fw],x:px+5+i*fw,y:py-ln+4,w:fw,h:170,bleed:1}),R(px+5+i*fw,py-ln+4,fw,170,'#000',t=>({...fl(i*fw+fw/2)(t),o:cl(fk(i*fw+fw/2,t)*.7,0,.25)}),{bleed:1})]),
     G(t=>{const q=fl(126)(t);return q},[CR('u',px+131,py-ln+89,96)],{pv:[px+131,py-ln+89]})]),
    G(t=>pops(t,HIT+.15,.35,1.7),[TRO(536,250,150)],{pv:[536,322],f:TI})]),
   [...Array(7)].map((_,i)=>S(art('cl',x=>{for(const[A,b,r]of[[-60,8,38],[-20,-12,52],[36,0,44],[76,14,30]])circ(x,A,b,r,'#fff')},{box:[-100,-66,208,114],k:1}),t=>({x:((i*230+t*40*(1+i%3))%1900)-300,y:[560,640,600,680,620,660,590][i]+cy(t)*.6+300*(1-u(t)),o:.85}),{x:-100,y:-66})),
   CONF(HIT+.1,64,[GO,WH,'C'],2900),SAY(...[['우승','승격'],[['TITLE','WON!'],['GOING','UP!']]].map(([a,b])=>[big(a,TI,250,270,280,[162,1118],HIT+.15,GOLD(),'pk'),big(b,UP,250,270,280,[162,1118],HIT+.15,GOLD(WH,'C'),'pk')])),STRAP(618,HIT+.6)])]});
});
