// Three goal scenes that carry on what people liked of the old GOAL 연출 (jacob 12-26 "둘 다 하기"): dragon 드래곤, space 우주, trophy 황금 트로피.
// Drawn anew for the centre of FM. Sold one by one, no set. Same rules as art.js and rows.js; the third kind (conceded, cancelled, video check) is the same picture without colour.
{const grey=(draw,k=.78)=>(x,C,D)=>{const c=document.createElement('canvas');c.width=1400;c.height=900;const g=c.getContext('2d');g.translate(60,200);draw(g,C,D);x.save();x.filter=`grayscale(1) brightness(${k})`;x.drawImage(c,-60,-200);x.restore()};
const up=(t,s=.05,d=.3,y=36)=>i=>[['in',t+i*s,0,d,'o',{y,o:0}]];
const line=(x,p,c,w)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.strokeStyle=c;x.lineWidth=w;x.lineCap='round';x.lineJoin='round';x.stroke()};

/* 드래곤: the body winds round a black and gold plate, crosses it between the word and the score, and the head breathes fire */
{// The red is C and the gold is D, so the scene without colour needs no pictures of its own.
const INK='#1d0605',GOLD='#ffc83d';
// the spine as one smooth line, cut in two: what lies behind the plate and what lies in front of it
const K=[[58,418],[92,452],[150,436],[196,344],[226,246],[300,200],[380,232],[440,322],[520,436],[600,452],[664,400],[672,322],[680,250],[742,200],[828,206],[880,276],[912,372],[968,436],[1040,418],[1072,350],[1066,284]];
const spine=[];for(let i=0;i<K.length-1;i++){const p=j=>K[Math.max(0,Math.min(K.length-1,j))],[a,b,c,d]=[p(i-1),p(i),p(i+1),p(i+2)];for(let s=0;s<14;s++){const t=s/14,q=m=>.5*(2*b[m]+(c[m]-a[m])*t+(2*a[m]-5*b[m]+4*c[m]-d[m])*t*t+(3*b[m]-a[m]-3*c[m]+d[m])*t*t*t);spine.push([q(0),q(1)])}}spine.push(K[K.length-1]);
const N=spine.length,rad=i=>{const u=i/(N-1);return 5+27*Math.pow(Math.sin(Math.PI*Math.min(1,u*.62+.02)),.8)*(u>.93?1-(u-.93)*2.4:1)};
const nor=i=>{const a=spine[Math.max(0,i-1)],b=spine[Math.min(N-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return[(b[1]-a[1])/l,-(b[0]-a[0])/l]};
const tube=(x,A,B,w,off,f,o=1)=>{const L=[],R=[];for(let i=A;i<=B;i++){const n=nor(i),r=rad(i),[X,Y]=spine[i];L.push([X+n[0]*r*(off+w),Y+n[1]*r*(off+w)]);R.unshift([X+n[0]*r*(off-w),Y+n[1]*r*(off-w)])}x.globalAlpha=o;poly(x,L.concat(R),f);x.globalAlpha=1};
const body=(A,B)=>(x,RED,GO)=>{
 for(let i=A;i<=B;i+=5){if(i<5||i>N-6)continue;const n=nor(i),r=rad(i),[X,Y]=spine[i],t=[-n[1],n[0]],P=(a,b)=>[X+n[0]*r*a+t[0]*r*b,Y+n[1]*r*a+t[1]*r*b];poly(x,[P(.8,-.62),P(1.72,-.42),P(.8,.5)],GO,INK,4)}
 tube(x,A,B,1,0,INK);if(!A)circ(x,...spine[0],rad(0),INK);
 tube(x,A,B,.86,0,RED);tube(x,A,B,.2,.5,'#ffb48a',.42);tube(x,A,B,.27,-.58,GO);tube(x,A,B,.27,-.58,'#fff',.5);
 for(let i=A;i<=B;i+=3){const n=nor(i),r=rad(i),[X,Y]=spine[i];if(r<10)continue;line(x,[[X-n[0]*r*.84,Y-n[1]*r*.84],[X-n[0]*r*.34,Y-n[1]*r*.34]],'rgba(60,20,8,.42)',2.4);const a=Math.atan2(n[1],n[0]);for(const o of[.02,.42]){x.beginPath();x.arc(X+n[0]*r*o,Y+n[1]*r*o,r*.27,a+Math.PI/2-1.3,a+Math.PI/2+1.3);x.strokeStyle='rgba(20,0,0,.4)';x.lineWidth=2.6;x.stroke()}}};
const head=(x,RED,GO)=>{const cream=f=>{x.fillStyle=GO;f();x.fillStyle='rgba(255,255,255,.5)';f()};x.save();x.translate(1070,274);x.rotate(-.06);
 // mane
 [[-74,34,-112,58],[-78,4,-122,8],[-70,-24,-112,-48],[-46,-44,-80,-84],[-58,54,-86,92]].forEach(([a,b,c,d],i)=>{poly(x,[[a-6,b-15],[c,d],[a+14,b+15],[a+44,b+4]],GO,INK,5)});
 // horns
 [[-24,-44,-62,-104,-48,-66],[4,-46,-16,-112,-10,-72]].forEach(([a,b,c,d,e,f])=>{x.beginPath();x.moveTo(a-11,b+6);x.quadraticCurveTo(e-10,f,c,d);x.quadraticCurveTo(e+16,f+4,a+13,b+2);x.closePath();cream(()=>x.fill());x.strokeStyle=INK;x.lineWidth=5;x.stroke()});
 // lower jaw, mouth, upper jaw
 const J=(p,f)=>{x.beginPath();x.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=4)x.quadraticCurveTo(p[i],p[i+1],p[i+2],p[i+3]);x.closePath();x.fillStyle=f;x.fill();x.strokeStyle=INK;x.lineWidth=6;x.lineJoin='round';x.stroke()};
 J([-60,18,-52,66,-6,66,46,70,86,50,92,42,84,36,34,32,0,10],RED);x.fillStyle='rgba(20,0,0,.36)';x.fill();poly(x,[[-8,8],[94,20],[84,42],[20,40]],'#3a0908');
 J([-78,16,-84,-48,-26,-52,20,-58,44,-30,72,-34,100,-22,116,-10,106,12,96,22,78,18,44,8,8,16,-30,38,-78,16],RED);
 [[92,18,8,20],[70,15,7,15],[48,11,6,13],[28,13,6,12]].forEach(([a,b,w,h])=>poly(x,[[a-w,b-2],[a+w,b],[a+1,b+h]],'#fff',INK,2.5));[[78,40,6,-13],[58,45,6,-13],[38,46,5,-11]].forEach(([a,b,w,h])=>poly(x,[[a-w,b],[a+w,b-1],[a,b+h]],'#fff',INK,2.5));
 x.beginPath();x.moveTo(-34,-38);x.quadraticCurveTo(14,-48,42,-22);x.strokeStyle='rgba(255,180,138,.5)';x.lineWidth=9;x.lineCap='round';x.stroke();
 poly(x,[[-16,-26],[34,-22],[44,-6],[12,-2]],'#fff6c8',INK,4);circ(x,22,-12,7.5,INK);circ(x,24,-15,2.4,'#fff');line(x,[[-24,-36],[40,-24]],INK,9);
 circ(x,92,-6,5,INK);x.beginPath();x.moveTo(96,-12);x.bezierCurveTo(128,-40,150,-34,146,-66);x.strokeStyle=INK;x.lineWidth=9;x.stroke();x.strokeStyle=GO;x.lineWidth=4.5;x.stroke();
 x.beginPath();x.moveTo(-6,60);x.quadraticCurveTo(-2,92,-26,104);x.quadraticCurveTo(-34,82,-34,56);x.fillStyle=GO;x.fill();x.strokeStyle=INK;x.lineWidth=4;x.stroke();x.restore()};
const claw=(X,Y,s)=>(x,RED,GO)=>{x.save();x.translate(X,Y);x.scale(1,s);[-30,0,30].forEach(a=>{x.beginPath();x.moveTo(a-13,-22);x.quadraticCurveTo(a-15,8,a-2,30);x.quadraticCurveTo(a+15,8,a+13,-22);x.closePath();x.fillStyle=GO;x.fill();x.fillStyle='rgba(255,255,255,.5)';x.fill();x.strokeStyle=INK;x.lineWidth=5;x.stroke()});rr(x,-48,-46,96,34,17,RED,INK,6);x.restore()};
const plate=(x,C,GO)=>{const P=e=>[[150-e,238-e],[1010+e,238-e],[984+e*.8,408+e],[124-e,408+e]];poly(x,P(13),INK);poly(x,P(9),GO);poly(x,P(3),INK);poly(x,P(0),'#120708');x.save();poly(x,P(0));x.clip();for(let k=0;k<5;k++){x.globalAlpha=.1;x.fillStyle=C;x.fillRect(100,274+k*28,930,190)}x.globalAlpha=1;x.restore()};
const flame=(w,h)=>x=>[['#e5391c',1,1],['#ff8a1c',.8,.68],['#ffe27a',.56,.36]].forEach(([c,a,b])=>{const X0=1174,Y0=298,W=w*a,H=h*b;x.beginPath();x.moveTo(X0-14,Y0);x.bezierCurveTo(X0+W*.2,Y0-H*.3,X0+W*.45,Y0-H*.95,X0+W*.86,Y0-H);x.quadraticCurveTo(X0+W*.66,Y0-H*.45,X0+W,Y0-H*.34);x.quadraticCurveTo(X0+W*.76,Y0,X0+W*.98,Y0+H*.44);x.quadraticCurveTo(X0+W*.62,Y0+H*.42,X0+W*.74,Y0+H*.98);x.bezierCurveTo(X0+W*.4,Y0+H*.8,X0+W*.2,Y0+H*.34,X0-14,Y0+10);x.closePath();x.fillStyle=c;x.fill()});
const M=136,Q=178,back=(x,C,D)=>{body(0,M)(x,C,D);body(Q,N-1)(x,C,D)};
FX.dragon={fonts:['bh','al'],pad:8,tint:[['#c92a22','#ffc83d'],['#c92a22','#ffc83d'],['#535a68','#a9b0bc']],
 word:{fl:'al',fh:'bh',gap:.015,gh:-.01,skew:.1,x:174,y:326,w:410,h:104,ops:[[4,0,5,'#1d0605'],[0,0,0,{g:['#ffffff','D','D']}]]},
 num:{fl:'al',fh:'al',h:70,w:58,hot:[[0,0,0,'#ffd257']],dim:[[0,0,0,'#fff',.82]],roll:[1.25,.3]},
 stage:[['shake',.62,0,.32,'l',{x:7,y:5}]],
 art:{plate,back,front:body(M-6,Q+6),head,f1:flame(96,78),claw:claw(300,430,1),dash:dash(830,326,14,8,'#ffe3a0',2),mark:x=>{poly(x,[[342,196],[440,196],[428,236],[330,236]],INK);poly(x,[[348,200],[433,200],[423,232],[337,232]],GOLD)}},
 nodes:[S('back',[['wipe',0,0,.62,'o']]),S('plate',[['in',.12,0,.3,'o',{sy:-1}]]),S('front',[['in',.44,0,.24,'o',{y:-60,o:0}]]),S('claw',[['in',.5,0,.2,'b',{y:40,o:0}]]),S(['f1','f1',''],[['in',.66,0,.16,'o',{sx:-1,o:0}],['beat',.9,0,.3,'l',{x:-8}],['beat',1.3,0,.3,'l',{x:-8}],['beat',1.7,0,.3,'l',{x:-8}]]),S('head',[['in',.4,0,.26,'b',{x:-120,o:0}],['kick',.66,0,.2,'l',{s:.05}]]),
  {k:'word',tr:[['in',.4,.06,.3,'o',{s:.6,o:0}]]},...score([742,794,866,918],326,50,up(.7),{}),{k:'mark',n:'mark',x:0,y:0,step:104,tx:55,fs:24,c:INK,tr:pop(1.05,.2)}]};
ROW.dragon={y:474,shape:HOLE.oct,ring:[GOLD,5],name:'#fff',sub:GOLD,no:['al',0,GOLD],chip:[GOLD,INK],cell:(g,x,y,X,Y,C,D,m)=>{const P=e=>[[x+18+e,y+4+e],[X-4-e,y+4+e],[X-18-e,Y-4-e],[x+4+e,Y-4-e]];poly(g,P(0),m?GOLD:'#a9762a');poly(g,P(4),INK);poly(g,P(7),'#16090a');if(m)for(let i=0;i<7;i++)poly(g,[[X-40-i*24,Y-12],[X-28-i*24,Y-34],[X-16-i*24,Y-12]],'#c92a22')}};}

/* 우주: a window into space, a ringed planet over its corner, and the ball as a comet across the whole of it */
{const CY='#8fe3ff',DK='#050817',BX=(x,f,s,w)=>rr(x,64,204,1152,240,34,f,s,w);
const sky=(x,C)=>{BX(x,'#0a0f2c');x.save();x.beginPath();x.roundRect(64,204,1152,240,34);x.clip();const g=x.createLinearGradient(64,204,1216,444);['#060a20','#111a4a','#2a1a5e','#0a0f2c'].forEach((c,i)=>g.addColorStop(i/3,c));x.fillStyle=g;x.fillRect(64,204,1152,240);
 [[520,470,300,90,'rgba(110,70,220,.34)'],[860,190,340,80,'rgba(40,130,230,.3)'],[1150,430,220,90,'rgba(220,80,170,.24)']].forEach(([X,Y,a,b,c])=>[1,.75,.5,.28].forEach(k=>{x.beginPath();x.ellipse(X,Y,a*k,b*k,-.12,0,TAU);x.globalAlpha=.42;x.fillStyle=c.replace(/[\d.]+\)$/,'1)');x.globalAlpha=.09;x.fill();x.globalAlpha=1}));
 for(let i=0;i<150;i++){const X=72+rnd(i)*1136,Y=210+rnd(i+200)*228,q=rnd(i+400);circ(x,X,Y,.8+q*1.7,q>.8?'#ffe9b0':'#fff')}
 for(let i=0;i<9;i++){const X=230+rnd(i+31)*950,Y=222+rnd(i+77)*60,r=5+rnd(i+9)*6;poly(x,[[X,Y-r],[X+1.6,Y-1.6],[X+r,Y],[X+1.6,Y+1.6],[X,Y+r],[X-1.6,Y+1.6],[X-r,Y],[X-1.6,Y-1.6]],'#fff')}x.restore();BX(x,null,DK,10);BX(x,null,CY,4)};
const planet=x=>{const X=152,Y=246,r=78;const ring=(a,b)=>{x.save();x.translate(X,Y);x.rotate(-.34);[[122,30,16,'#f7e2b8'],[122,30,5,'#c98d4a'],[104,24,5,'#d8b27a']].forEach(([A,B,w,c])=>{x.beginPath();x.ellipse(0,0,A,B,0,a,b);x.strokeStyle=c;x.lineWidth=w;x.stroke()});x.restore()};
 ring(Math.PI,TAU);circ(x,X,Y,r+5,DK);circ(x,X,Y,r,'#d8703a');x.save();x.beginPath();x.arc(X,Y,r,0,TAU);x.clip();x.translate(X,Y);x.rotate(-.34);[[-78,26,'#f6b56a'],[-46,14,'#e88b4a'],[-26,20,'#fbd091'],[0,12,'#c95a2c'],[18,24,'#eda05a'],[48,34,'#a8431f']].forEach(([a,b,c])=>{x.fillStyle=c;x.fillRect(-90,a,180,b)});x.beginPath();x.ellipse(30,28,17,9,0,0,TAU);x.fillStyle='#a8431f';x.fill();x.restore();
 x.save();x.beginPath();x.arc(X,Y,r,0,TAU);x.clip();x.beginPath();x.rect(X-100,Y-100,200,200);x.arc(X-20,Y-22,r+6,0,TAU,true);x.fillStyle='rgba(20,8,30,.5)';x.fill();x.restore();ring(0,Math.PI)};
const AR=t=>[230+t*560,474-Math.sin(t*1.42)*286],tail=x=>{for(const[w,c]of[[30,'rgba(80,190,255,.26)'],[18,'rgba(140,225,255,.5)'],[8,'#e9fbff']]){const L=[],R=[];for(let i=0;i<=40;i++){const t=i/40,[X,Y]=AR(t),[a,b]=AR(Math.min(1,t+.01)),[a0,b0]=AR(Math.min(1,t+.01)-.02),l=Math.hypot(a-a0,b-b0),n=[(b-b0)/l,-(a-a0)/l],r=w*.5*Math.pow(t,1.1);L.push([X+n[0]*r,Y+n[1]*r]);R.unshift([X-n[0]*r,Y-n[1]*r])}poly(x,L.concat(R),c)}};
const [EX,EY]=AR(1);
FX.space={fonts:['p','of'],pad:6,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'of',fh:'p',gap:.01,gh:-.02,skew:.12,x:272,y:340,w:492,h:122,ops:[[5,0,0,DK],[0,0,0,['#fff','#ffe48a','#c7cee0']]]},
 num:{fl:'of',fh:'of',h:78,w:78,hot:[[0,0,0,CY]],dim:[[0,0,0,'#fff',.8]],roll:[1.25,.3]},
 art:{sky,skyc:grey(sky,.85),planet,planetc:grey(planet,.7),tail,ball:x=>{circ(x,EX,EY,40,'rgba(143,227,255,.3)');ball(x,EX,EY,29,.5)},dash:dash(1012,340,18,9,'#fff',4),mark:x=>{rr(x,300,226,112,40,20,DK,CY,3)}},
 nodes:[S(['sky','sky','skyc'],[['wipe',0,0,.36,'o']]),S(['planet','planet','planetc'],[['in',.18,0,.42,'b',{s:-1}]]),S(['tail','tail',''],[['wipe',.3,0,.5,'l'],['out',2.1,0,.6,'l',{o:0}]]),{k:'word',tr:[['in',.46,.06,.32,'o',{x:-60,o:0}]]},S(['ball','ball',''],[['in',.3,0,.5,'o',{x:-560,y:260,o:0}],['beat',.95,0,.5,'l',{y:-12}]]),...score([876,954,1070,1148],340,66,up(.72)),{k:'mark',n:'mark',x:0,y:0,step:124,tx:56,fs:26,c:CY,tr:pop(1.05,.2)}]};
ROW.space={y:468,shape:HOLE.round,ring:[CY,5],name:'#fff',sub:CY,no:['of',0,CY],chip:[CY,DK],cell:(g,x,y,X,Y,C,D,m)=>{rr(g,x+3,y+3,X-x-6,Y-y-6,30,'#0e1540',m?CY:'#56679a',m?4:3);for(let i=0;i<22;i++)circ(g,x+150+rnd(i+x)*(X-x-180),y+14+rnd(i+60)*(Y-y-28),.8+rnd(i+5)*1.2,'rgba(255,255,255,.5)')}};}

/* 황금 트로피: rays behind a black plate, the cup rises on the left with the club's shield, the word is poured in gold */
{// the gold is D with light and shade laid over it, so the scene without colour uses the same pictures
const DK='#130e08',G2='#f2b93a',lit=(x,X0,X1)=>{const g=x.createLinearGradient(X0,0,X1,0);[[0,'rgba(30,10,0,.55)'],[.16,'rgba(30,10,0,.12)'],[.34,'rgba(255,255,255,.72)'],[.5,'rgba(255,255,255,.04)'],[.72,'rgba(30,10,0,.28)'],[.88,'rgba(255,255,255,.3)'],[1,'rgba(30,10,0,.5)']].forEach(([a,c])=>g.addColorStop(a,c));return g};
const plate=(x,C,G)=>{rr(x,64,212,1152,226,10,G);rr(x,64,212,1152,226,10,'rgba(30,10,0,.45)');rr(x,67,215,1146,220,8,G);rr(x,72,220,1136,210,5,DK);x.save();x.beginPath();x.roundRect(72,220,1136,210,5);x.clip();for(let i=0;i<30;i++){const a=i*TAU/30;poly(x,[[206,322],[206+1300*Math.cos(a),322+1300*Math.sin(a)],[206+1300*Math.cos(a+.1),322+1300*Math.sin(a+.1)]],null);x.globalAlpha=.15;x.fillStyle=G;x.fill();x.globalAlpha=1}x.restore();[[88,236],[1192,236],[88,414],[1192,414]].forEach(([X,Y])=>circ(x,X,Y,4.5,G))};
const cup=(x,C,G)=>{const X=206,fil=(a,b)=>{x.fillStyle=G;x.fill();x.fillStyle=lit(x,a,b);x.fill()},box=(X,Y,w,h,r,s)=>{x.beginPath();x.roundRect(X,Y,w,h,r);fil(X,X+w);if(s){x.strokeStyle=DK;x.lineWidth=s;x.stroke()}},path=(f)=>{x.beginPath();f();x.closePath()},ol=(w=7)=>{x.strokeStyle=DK;x.lineWidth=w;x.lineJoin='round';x.stroke()};
 [-1,1].forEach(s=>{x.beginPath();x.moveTo(X+s*70,176);x.bezierCurveTo(X+s*136,160,X+s*132,268,X+s*50,280);x.strokeStyle=DK;x.lineWidth=27;x.lineCap='round';x.stroke();x.strokeStyle=G;x.lineWidth=15;x.stroke();x.strokeStyle='rgba(255,255,255,.4)';x.lineWidth=5;x.stroke()});
 path(()=>{x.moveTo(X-84,150);x.lineTo(X+84,150);x.bezierCurveTo(X+84,250,X+56,300,X+18,318);x.lineTo(X+16,352);x.lineTo(X-16,352);x.lineTo(X-18,318);x.bezierCurveTo(X-56,300,X-84,250,X-84,150)});fil(X-84,X+84);ol();
 box(X-92,142,184,22,8,6);box(X-30,334,60,15,7,5);
 path(()=>{x.moveTo(X-22,349);x.lineTo(X+22,349);x.quadraticCurveTo(X+26,372,X+58,380);x.lineTo(X-58,380);x.quadraticCurveTo(X-26,372,X-22,349)});fil(X-58,X+58);ol(5);rr(x,X-72,378,144,42,6,'#2b2014',G,4);box(X-46,388,92,22,3);
 x.beginPath();x.moveTo(X-58,172);x.quadraticCurveTo(X-56,236,X-32,276);x.strokeStyle='rgba(255,255,255,.75)';x.lineWidth=8;x.stroke()};
const spark=(X,Y,r)=>x=>{poly(x,[[X,Y-r],[X+r*.16,Y-r*.16],[X+r,Y],[X+r*.16,Y+r*.16],[X,Y+r],[X-r*.16,Y+r*.16],[X-r,Y],[X-r*.16,Y-r*.16]],'#fff')};
FX.trophy={fonts:['ci','se'],pad:6,tint:[['C','#f2b93a'],['C','#f2b93a'],['#5a6070','#9da5b3']],
 word:{fl:'ci',fh:'se',gap:.015,gh:.0,x:356,y:326,w:430,h:112,ops:[[4,0,4,'#0c0805'],[0,0,0,{g:['#ffffff','D','D']}]]},
 num:{fl:'ci',fh:'ci',h:72,w:74,hot:[[0,0,0,'#ffd766']],dim:[[0,0,0,'#fff',.82]],roll:[1.25,.3]},
 art:{plate,cup,k0:spark(148,166,30),k1:spark(266,206,22),k2:spark(772,268,26),dash:dash(1016,326,18,8,'#f2b93a',2),mark:x=>{rr(x,398,190,116,42,6,DK,G2,3)}},
 nodes:[S('plate',[['wipe',0,0,.36,'o']]),S('cup',[['in',.2,0,.46,'b',{y:170,o:0}],['kick',.66,0,.24,'l',{s:.05}]]),{k:'crest',side:2,x:206,y:226,d:84,tr:pop(.62,.26)},{k:'word',tr:[['in',.4,.07,.36,'o',{y:46,o:0}]]},
  S(['k0','k0',''],[['in',.86,0,.14,'b',{s:-1}],['out',1.05,0,.3,'l',{o:0}]]),S(['k1','k1',''],[['in',1.1,0,.14,'b',{s:-1}],['out',1.3,0,.3,'l',{o:0}]]),S(['k2','k2',''],[['in',1.3,0,.14,'b',{s:-1}],['out',1.5,0,.34,'l',{o:0}]]),...score([882,960,1072,1150],326,66,up(.72)),{k:'mark',n:'mark',x:0,y:0,step:128,tx:58,fs:26,c:'#ffd766',tr:pop(1.05,.2)}]};
ROW.trophy={y:462,shape:HOLE.round,ring:[G2,5],name:'#fff',sub:'#ffd766',no:['ci',0,'#ffd766'],chip:[G2,DK],cell:(g,x,y,X,Y,C,D,m)=>{rr(g,x+2,y+2,X-x-4,Y-y-4,9,m?G2:'#80602a');rr(g,x+7,y+7,X-x-14,Y-y-14,5,DK);rr(g,x+12,y+12,X-x-24,Y-y-24,3,null,'rgba(242,185,58,.4)',1.5)}};}
}
