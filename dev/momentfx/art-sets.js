// The win, title and save scenes of the five shop sets (dev/goalfx/art-sets.js has their goal scenes). Ids: set + w, c or s.
// A win is cut at 3.2 s in FM, so every word stands by 2.2 s. A title is seen 320 x 180 beside its headline, a save 135 x 76: few and big parts.
const DK=s=>`400 ${s}px "East Sea Dokdo"`,BS=s=>`900 ${s}px "Big Shoulders Display"`;
const rise=(t,a,d=.4,y=60)=>{const p=out(seg(t,a,d));return{y:y*(1-p),o:p}},show=(t,a,d=.25)=>({o:seg(t,a,d)}),ends=O=>t=>({o:1-O(t)});
// Uncovers its kids from the left (dir 1), the right (-1), or from below (2).
const REV=(x,y,w,h,a,d,kids,dir=1)=>{const q=t=>1-out(seg(t,a,d)),v=t=>dir===2?{y:h*q(t)}:{x:-dir*w*q(t)},b=t=>dir===2?{y:-h*q(t)}:{x:dir*w*q(t)};return CUT(x,y,w,h,v,[G(b,[kids].flat(9))])};
// One word in both languages, or two of them for a win (승리, or 진출 when it was a tie over two matches).
const KE=(ko,en,f)=>SAY([f(ko,'k')].flat(9),[f(en,'e')].flat(9));
const WINS=f=>SAY([f('승리','k','!thru'),f('진출','k','thru')].flat(9),[f('WIN','e','!thru'),f('THROUGH','e','thru')].flat(9));
const CUPS=f=>SAY([f('우승','k','!up'),f('승격','k','up')].flat(9),[f('CHAMPIONS','e','!up'),f('PROMOTED','e','up')].flat(9));
const PEN=f=>SAY([f('선방','k','!pk'),f('PK 선방','k','pk')].flat(9),[f('SAVE','e','!pk'),f('PEN SAVE','e','pk')].flat(9));
const colon=(x,y,s,c,pose)=>S(art('col'+c,q=>{circ(q,0,-17,8,c);circ(q,0,17,8,c)},{box:[-10,-28,20,56]}),pose,{x:x-10*s/100,y:y-28*s/100,w:20*s/100,h:56*s/100});
const DIG=(v,x,y,s,c,font,pose,st,step)=>NUM(v,x,y,s,c,pose,{st,step,draw:(q,i,C)=>tx(q,String(i),0,0,font(100),c==='C'?C:c),box:[-40,-60,80,120]});
// A flat cup in two tones, h high, standing on Y.
const flatCup=(x,X,Y,h,a,b)=>{const k=h/200;x.save();x.translate(X,Y);x.scale(k,k);const half=(f,s)=>{x.save();x.beginPath();x.rect(s?0:-120,-210,120,220);x.clip();for(const m of[-1,1]){x.beginPath();x.ellipse(m*54,-140,30,38,0,0,TAU);x.strokeStyle=f;x.lineWidth=11;x.stroke()}x.fillStyle=f;x.beginPath();x.moveTo(-58,-196);x.lineTo(58,-196);x.lineTo(56,-140);x.quadraticCurveTo(50,-82,9,-70);x.lineTo(9,-40);x.lineTo(-9,-40);x.lineTo(-9,-70);x.quadraticCurveTo(-50,-82,-56,-140);x.closePath();x.fill();x.fillRect(-62,-200,124,13);x.fillRect(-32,-44,64,16);x.fillRect(-44,-28,88,28);x.restore()};half(a,0);half(b,1);x.restore()};

MAKERS.push(()=>{
const EX=100,PX=-EX,PY=0,PW=W+2*EX,PH=H,CX=640;   // EX: the ground reaches that far past 16 : 9, for FM's wide result window
// The ground fills the frame FM puts round it (and the whole screen when that size is chosen); the drawing on it is a sprite of its own.
const panel=(id,c,pose,draw,k=1)=>{const e=FXC.id.endsWith('w')?0:EX;return [R(0,0,W,H,c,pose,{full:1}),draw&&S(art('pan'+id,(x,C,D)=>{x.save();x.beginPath();x.rect(PX+e,0,PW-2*e,H);x.clip();draw(x,C,D);x.restore()},{box:[PX+e,0,PW-2*e,H],k}),pose)]};
const names=(y,fs,c,a,gap)=>[T('home',CX-gap,y,fs,c,t=>show(t,a),{al:'r',w:300}),T('away',CX+gap,y,fs,c,t=>show(t,a),{al:'l',w:300})];

/* ---- 엠블럼 ---- */
const LN='rgba(255,255,255,.16)',wheel=(x,X,Y,r,w)=>{circ(x,X,Y,r,null,LN,w);circ(x,X,Y,r*.76,null,LN,w);x.fillStyle=LN;x.fillRect(X-w/2,Y-r*.97,w,r*1.94);x.fillRect(X-r*.97,Y-w/2,r*1.94,w)};
const shieldP=(x,X,Y,k)=>{x.beginPath();x.moveTo(X,Y-250*k);x.quadraticCurveTo(X+110*k,-195*k+Y,X+210*k,Y-185*k);x.lineTo(X+210*k,Y);x.quadraticCurveTo(X+200*k,Y+170*k,X,Y+262*k);x.quadraticCurveTo(X-200*k,Y+170*k,X-210*k,Y);x.lineTo(X-210*k,Y-185*k);x.quadraticCurveTo(X-110*k,-195*k+Y,X,Y-250*k);x.closePath()};
const clubBg=(id,wx,wy)=>panel(id,'C',t=>({o:seg(t,0,.25)}),x=>{x.fillStyle='rgba(0,0,0,.16)';x.fillRect(PX,PY,PW,PH);wheel(x,wx,wy,250,16);for(const d of[0,56]){x.beginPath();x.moveTo(1130-d,-20);x.lineTo(1130-d,470);x.quadraticCurveTo(1115-d,680,930-d,740);x.strokeStyle=LN;x.lineWidth=15;x.stroke()}});
wideWin('crstw',{dur:4},1,[1.16,370],O=>G(ends(O),[PUT(1.56,640,360,640,360,clubBg('crst',420,330)),PUT(1.5,CX,205,CX,20,CR('u',CX,205,230,t=>{const q=seg(t,.1,.5);return{s:lerp(1.7,1,out(q)),o:cl(q*2)}})),
 WINS((w,l,f)=>PUT(l==='k'?2:1.35,CX,430,CX,430,LET(w,P,CX,430,900,150,-6,[{f:'#fff'}],(i,t)=>rise(t,.5+i*.07,.4,80),{id:'cw'+l,f}))),
 PUT(1.3,CX,585,CX,750,names(585,40,'#fff',1.1,150),DIG('h',CX-62,585,96,'#ffe08a',P,t=>rise(t,.95,.35,30),'s',58),DIG('a',CX+62,585,96,'#ffe08a',P,t=>rise(t,1.05,.35,30),'s',58),colon(CX,585,70,'#ffe08a',t=>show(t,1.1)))]));
scene('crstc',{dur:6.4},O=>G(ends(O),[clubBg('crstc',930,350),CR('u',200,160,140,t=>show(t,.4,.4)),
 CUPS((w,l,f)=>LET(w,P,130,360,560,220,-8,[{f:'#fff'}],(i,t)=>rise(t,.7+i*.08,.5,110),{id:'cc'+l,f,al:'l'})),
 REV(690,130,480,470,.5,.9,S(art('cup',x=>flatCup(x,930,590,440,'#ffe08a','#e2b850'),{box:[690,130,480,470]})),2),
 T('comp',140,535,44,'#fff',t=>show(t,1.4,.4),{al:'l',w:480}),T('year',140,595,34,'#ffe08a',t=>show(t,1.6,.4),{al:'l',w:480})]));
scene('crsts',{dur:2.6},O=>{const HIT=.34;return G(ends(O),[S(art('sh',(x,C)=>{shieldP(x,CX,350,1.28);x.fillStyle='#fff';x.fill();shieldP(x,CX,350,1.17);x.fillStyle=C;x.fill();shieldP(x,CX,350,1.02);x.strokeStyle=LN;x.lineWidth=11;x.stroke()},{box:[350,20,580,680]}),t=>{const h=t-HIT;return{s:Math.max(.01,pop(t,0,.28,1.3))*(h>0&&h<.25?1-.05*Math.sin(h/.25*Math.PI):1)}},{pv:[CX,380]}),
 S(art('b',x=>ball(x,0,0,108),{box:[-114,-114,228,228]}),t=>{const q=seg(t,.08,HIT-.08);return{x:lerp(620,0,q),y:lerp(-300,0,q),r:(1-q)*4,o:q>0?1:0}},{x:CX-114,y:210-114}),
 PEN((w,l,f)=>LET(w,P,CX,450,/^P/.test(w)?350:430,140,-5,[{f:'#fff'}],(i,t)=>rise(t,HIT+.04+i*.05,.28,50),{id:'cs'+l,f}))])});

/* ---- 먹과 한지 ---- */
const INK='#17130f',PAP='#efe6d2',RED='#a3201a';
const fibres=(x,n)=>{x.lineWidth=2;for(let i=0;i<n;i++){const a=PX+rnd(i+3)*PW,b=PY+rnd(i+71)*PH,q=rnd(i+9)*TAU;x.strokeStyle=i%2?'#e2d6bb':'#f8f1e2';x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+Math.cos(q)*22,b+Math.sin(q)*22,a+Math.cos(q+.7)*42,b+Math.sin(q+.7)*42);x.stroke()}};
const stroke=(x,x0,x1,y0,y1,f,sd,st=5)=>{const n=Math.round((y1-y0)/st);x.fillStyle=f;for(let i=0;i<n;i++){const v=i/n-.5,e=Math.abs(v)*2,a=x0+Math.pow(e,4)*60+rnd(i*2+sd)*20,b=x1-Math.pow(e,3)*80-rnd(Math.floor(i/2)+sd+9)*120;x.fillRect(a,y0+i*st,b-a,st+.5);if(rnd(Math.floor(i/3)+sd+40)>.72)x.clearRect(b-260-rnd(i+sd)*200,y0+i*st+1,230,st*.5)}};
const SEAL=(id,X,Y,d,a,ko,en,c=RED)=>SAY(...[ko,en].map((s,j)=>S(art('seal'+id+j,x=>{rr(x,-60,-60,120,120,12,c);const two=!j&&s.length===2;if(two)[...s].forEach((h,i)=>tx(x,h,0,i?27:-27,SE(52),PAP));else tx(x,s,0,0,SE(Math.min(52,170/s.length)),PAP)},{box:[-62,-62,124,124]}),t=>{const q=seg(t,a,.16);return{s:lerp(1.9,1,inn(q)),o:cl(q*2),r:-.05}},{x:X-d/2,y:Y-d/2,w:d,h:d})));
const hbg=()=>panel('han',PAP,t=>({o:seg(t,0,.25)}),x=>fibres(x,60),.6);
wideWin('hanjiw',{dur:4},1,[1.1,345],O=>G(ends(O),[PUT(1.56,640,360,640,360,hbg()),PUT(1.12,645,295,645,190,REV(80,110,1130,370,.15,.45,S(art('ink',x=>stroke(x,96,1206,120,470,INK,7,6),{box:[80,110,1130,370],k:1}))),
 WINS((w,l,f)=>REV(150,120,900,350,.55,.65,LET(w,DK,600,295,840,250,0,[{f:PAP}],null,{id:'hw'+l,f})))),
 PUT(1.3,CX,575,CX,690,names(575,40,INK,1.35,190),DIG('h',CX-70,575,108,RED,SE,t=>show(t,1.2),'se',62),DIG('a',CX+70,575,108,INK,SE,t=>show(t,1.3),'se',62),colon(CX,575,80,INK,t=>show(t,1.25))),PUT(1.5,1118,440,1090,440,SEAL('w',1118,440,122,1.7,'승전','WIN'))]));
scene('hanjic',{dur:6.6},O=>G(ends(O),[hbg(),S(art('enso',x=>{for(let i=0;i<15;i++){x.beginPath();x.arc(890,360,190+i*5.6,-1.2+rnd(i)*.12,-1.2+TAU*(.86+rnd(i+30)*.1));x.strokeStyle=INK;x.lineWidth=i%4===3?2.4:5;x.lineCap='round';x.stroke()}},{box:[600,70,580,580]}),t=>{const p=out(seg(t,.2,.7));return{r:-1.6*(1-p),o:p,s:lerp(1.12,1,p)}}),
 REV(700,190,380,340,.9,.8,S(art('cup',x=>flatCup(x,890,520,320,INK,'#5d5244'),{box:[700,190,380,340]})),2),
 CUPS((w,l,f)=>REV(90,130,520,300,1.2,.8,LET(w,DK,350,285,490,250,0,[{f:INK}],null,{id:'hc'+l,f}))),
 T('comp',130,505,42,INK,t=>show(t,1.9,.4),{al:'l',w:400}),T('year',130,565,34,'#5d5244',t=>show(t,2.1,.4),{al:'l',w:400}),SEAL('c',570,560,112,2.5,'정상','TOP')]));
scene('hanjis',{dur:2.8},O=>G(ends(O),[hbg(),S(art('splash',x=>{for(let i=0;i<30;i++){const a=rnd(i+4)*TAU,d=250+rnd(i+50)*150,r=7+rnd(i+80)*24;circ(x,CX+Math.cos(a)*d*1.18,350+Math.sin(a)*d*.8,r,INK)}const p=[...Array(48)].map((_,i)=>{const a=i/48*TAU,r=262+rnd(i+7)*34;return[CX+Math.cos(a)*r*1.3,350+Math.sin(a)*r]});poly(x,p,INK)},{box:[130,30,1020,660],k:1}),t=>({s:Math.max(.01,pop(t,0,.26,1.5))}),{pv:[CX,350]}),
 PEN((w,l,f)=>REV(320,170,640,360,.18,.4,LET(w,DK,CX,345,600,270,0,[{f:PAP}],null,{id:'hs'+l,f}))),SEAL('s',950,560,160,.62,'철벽','WALL')]));

/* ---- 깔끔 화이트 ---- */
const BLUE='#0a6fe0',NIGHT='#0a0a0c',grow=t=>{const p=pop(t,0,.45,1.1);return{s:lerp(.82,1,p),o:seg(t,0,.18)}};
scene('purew',{dur:4},O=>G(ends(O),[G(grow,[panel('pw','#f5f5f7',null),CAM(1.16,0,0,[
 WINS((w,l,f)=>{const L=lay(w,P,800,210,-10);return PUT(l==='k'?1.85:1.3,CX,225,CX,170,LET(w,P,CX-34,225,800,210,-10,[{f:'#1d1d1f'}],(i,t)=>rise(t,.25+i*.08,.45,60),{id:'pw'+l,f}),S(art('dot',x=>circ(x,0,0,25,BLUE),{box:[-27,-27,54,54]}),t=>pops(t,.6,.3),{x:CX-34+L.w/2+18,y:225+L.h/2-54,f}))}),
 PUT(1.12,640,525,640,660,G(t=>rise(t,.75,.4,50),[S(art('tile',x=>rr(x,120,440,660,170,36,'#fff'),{box:[120,440,660,170]})),CR('h',206,525,100),CR('a',694,525,100),DIG('h',382,527,116,'#1d1d1f',P,null,'t',66),DIG('a',518,527,116,'#1d1d1f',P,null,'t',66),colon(450,525,88,'#1d1d1f')]),
 G(t=>rise(t,.95,.4,50),[S(art('tile2',x=>rr(x,804,440,356,170,36,BLUE),{box:[804,440,356,170]})),T('comp',982,497,34,'#fff',null,{w:310}),T('win',982,553,30,'#dceaff',null,{w:310})]))],640,365,[1,0,0])],{pv:[CX,360]})]));
scene('purec',{dur:6.4},O=>G(ends(O),[G(grow,[panel('pc',NIGHT,null),
 SAY([['우','승','!up'],['승','격','up']].map(([a,b,f])=>[LET(a,P,285,330,350,320,0,[{f:'#f5f5f7'}],(i,t)=>{const p=out(seg(t,.35,.6));return{x:-140*(1-p),o:p}},{id:'pcA',f}),LET(b,P,995,330,350,320,0,[{f:'#f5f5f7'}],(i,t)=>{const p=out(seg(t,.35,.6));return{x:140*(1-p),o:p}},{id:'pcB',f})]),
  [['CHAMPIONS','!up'],['PROMOTED','up']].map(([w,f])=>LET(w,P,CX,515,1000,110,-4,[{f:'#f5f5f7'}],(i,t)=>rise(t,.5+i*.03,.4,50),{id:'pcE',f}))),
 SAY([S(art('cup',x=>flatCup(x,CX,540,430,'#f2cf7a','#cf9f3f'),{box:[440,90,400,460]}),t=>rise(t,.8,.6,120))],[S(art('cupE',x=>flatCup(x,CX,430,330,'#f2cf7a','#cf9f3f'),{box:[480,90,320,350]}),t=>rise(t,.8,.6,120))]),
 T('comp',CX,613,38,'#a1a1a6',t=>show(t,1.4,.4),{w:900})],{pv:[CX,360]})]));
scene('pures',{dur:2.6},O=>{const HIT=.5;return G(ends(O),[panel('ps','#f5f5f7',t=>show(t,0,.1)),S(art('pill',x=>rr(x,60,190,1160,340,170,NIGHT),{box:[60,190,1160,340],k:1}),t=>{const p=out(seg(t,0,.34));return{sx:lerp(.3,1,p),o:seg(t,0,.1)}},{pv:[CX,360]}),
 PEN((w,l,f)=>LET(w,P,480,362,600,200,-8,[{f:'#fff'}],(i,t)=>rise(t,.26+i*.05,.3,40),{id:'ps'+l,f})),
 S(art('rail',x=>circ(x,1010,360,118,null,'#2c2c31',24),{box:[870,220,280,280]}),t=>show(t,.2)),S(art('ring',x=>{x.beginPath();x.arc(1010,360,118,-Math.PI*.25,Math.PI*1.45);x.strokeStyle='#2f8fff';x.lineWidth=24;x.lineCap='round';x.stroke()},{box:[870,220,280,280]}),t=>{const p=out(seg(t,.3,.6));return{r:-4*(1-p),o:p}},{pv:[1010,360]}),
 S(art('b',x=>ball(x,0,0,62),{box:[-66,-66,132,132]}),t=>{if(t<HIT){const q=seg(t,.2,HIT-.2);return{x:lerp(-420,0,q),y:lerp(-260,0,q),r:q*5,o:q>0?1:0}}const q=out(seg(t,HIT,.45));return{x:q*104,y:-q*96,r:5+q*3}},{x:1010-66,y:360-66})])});

/* ---- 데이터 분석실 ---- */
const V='#1c0e2f',PK='#ff6fa8',HEAT=['#3b1c4b','#54255c','#8a2f70','#c24084','#ff6fa8'];
const dbg=(id,draw)=>panel(id,V,t=>({o:seg(t,0,.2)}),x=>{x.fillStyle=PK;x.fillRect(PX,0,PW,16);draw&&draw(x)});
const cell=(x,y,w,h,c,a)=>REV(x,y,w,h,a,.3,R(x,y,w,h,c));
// Each line of the match numbers is there only when the page sent it.
wideWin('dlabw',{dur:4},1,[1.12,380],O=>{const row=(i,y)=>G(t=>show(t,.9+i*.1,.2),[cell(700,y,150,86,['#c24084','#a23579','#8a2f70','#6f2b66'][i],.8+i*.1),cell(1020,y,150,86,'#43254f',.8+i*.1),T('x'+i+'h',775,y+43,50,'#fff',null,{w:130}),T('x'+i+'a',1095,y+43,50,'#e6d9f2',null,{w:130}),T('x'+i,935,y+43,32,'#cdbce0',null,{w:160})],{f:'x'+i});
 return G(ends(O),[PUT(1.56,640,0,640,-190,dbg('dw')),
 WINS((w,l,f)=>PUT(l==='k'?1.2:1.05,370,220,335,50,LET(w,/[가-힣]/.test(w)?BH:BS,370,220,520,210,0,[{f:PK}],(i,t)=>{const p=out(seg(t,.2+i*.06,.32));return{sy:Math.max(.01,p),o:p>0?1:0}},{id:'dw'+l,f}))),
 PUT(1.1,370,460,945,20,CR('h',150,460,120,t=>show(t,.7)),CR('a',590,460,120,t=>show(t,.7)),DIG('h',290,462,210,'#fff',BS,t=>rise(t,.6,.3,40),'b',46),DIG('a',450,462,210,'#cdbce0',BS,t=>rise(t,.7,.3,40),'b',46),R(355,455,30,14,'#cdbce0',t=>show(t,.75)),
 T('win',370,610,36,'#fff',t=>show(t,1),{w:540})),PUT(1.5,935,352,640,565,[0,1,2,3].map(i=>row(i,150+i*106)),
 G(null,[...Array(24)].map((_,i)=>{const c=i%6,r=i/6|0;return R(700+c*79,150+r*106,75,102,HEAT[Math.max(0,Math.min(4,c-1+(r===1||r===2?1:0)))],t=>show(t,.5+c*.08,.15))}),{f:'!x0'}))])});
scene('dlabc',{dur:6.4},O=>G(ends(O),[dbg('dc'),[...Array(7)].map((_,i)=>[...Array(i+1)].map((_,j)=>cell(620+i*80,590-j*66,76,62,HEAT[Math.min(4,Math.floor((i+j)/2.6))],.3+i*.12))),
 S(art('cup',x=>flatCup(x,0,0,220,'#ffd21f','#d9a400'),{box:[-110,-226,220,232]}),t=>{const p=seg(t,.4,.95);return{x:lerp(-330,0,p),y:lerp(266,0,p)-Math.abs(Math.sin(p*Math.PI*3))*36,s:lerp(.5,1,p),o:cl(p*6)}},{x:966-110,y:324-226}),
 CUPS((w,l,f)=>LET(w,/[가-힣]/.test(w)?BH:BS,350,240,500,250,0,[{f:PK}],(i,t)=>{const p=out(seg(t,.4+i*.05,.4));return{sy:Math.max(.01,p),o:p>0?1:0}},{id:'dc'+l,f})),
 CR('u',170,470,130,t=>show(t,1)),T('comp',255,445,40,'#fff',t=>show(t,1.2),{al:'l',w:340}),T('year',255,500,32,PK,t=>show(t,1.3),{al:'l',w:340})]));
scene('dlabs',{dur:2.6},O=>{const HIT=.42;return G(ends(O),[dbg('ds'),
 [...Array(6)].map((_,i)=>cell(700+(i%3)*158,170+(i/3|0)*200,150,192,HEAT[i===4?4:i%3],.08+i*.03)),S(art('bar',x=>{x.fillStyle='#fff';x.fillRect(682,144,504,14);x.fillRect(682,144,14,430);x.fillRect(1172,144,14,430)},{box:[680,140,510,440]}),t=>show(t,.05,.15)),
 S(art('b',x=>ball(x,0,0,84),{box:[-90,-90,180,180]}),t=>{const q=seg(t,.12,HIT-.12),h=t-HIT;return{x:lerp(-900,0,q),y:lerp(190,0,q),r:q*7,o:q>0?1:0,s:h>0&&h<.25?1+.18*Math.sin(h/.25*Math.PI):1}},{x:933-90,y:466-90}),
 PEN((w,l,f)=>LET(w,/[가-힣]/.test(w)?BH:BS,375,370,530,290,0,[{f:PK}],(i,t)=>{const p=out(seg(t,.2+i*.05,.25));return{sy:Math.max(.01,p),o:p>0?1:0}},{id:'ds'+l,f}))])});

/* ---- 노선도 ---- */
const LB='#1f4fd8',GN='#00794a',OR='#f08a00',GY='#c3c8d2',NK='#0f1420';
const others=x=>{line(x,[[PX,190],[300,190],[470,360],[470,740]],GN,15);line(x,[[600,-10],[600,300],[720,420],[720,740]],OR,15);line(x,[[PX,380],[690,380],[860,210],[1390,210]],GY,15)};
const stop=(x,y,a,o={})=>S(art('stop',q=>circ(q,0,0,23,'#fff',LB,9),{box:[-30,-30,60,60]}),t=>pops(t,a,.25),{x:x-30,y:y-30,f:o.f});
wideWin('metrow',{dur:4},0,[1.14,390],O=>G(ends(O),[PUT(1.56,640,360,640,360,panel('mw','#fff',t=>show(t,0,.2),others)),
 HALF(REV(-40,240,740,560,.2,.9,S(art('oursH',x=>line(x,[[-30,770],[320,770],[640,450],[640,240]],LB,42,'butt'),{box:[-40,240,740,560],k:.8})),2)),G(null,[REV(PX,250,830+EX,250,.2,.9,S(art('ours',x=>line(x,[[PX,474],[440,474],[610,304],[850,304]],LB,30,'butt'),{box:[PX,280,830+EX,220]})))],{f:'!half'}),
 PUT(1.5,200,474,110,770,stop(200,474,.55)),PUT(1.5,360,474,262,770,stop(360,474,.75)),PUT(1.5,525,389,490,600,stop(525,389,.95)),
 [0,1,2].map(i=>{const X=[200,360,560][i],Y=[525,525,430][i],o=i===2?{al:'l',w:180}:{w:150};return PUT(1.25,X,Y,...[[110,662],[262,662],[545,590]][i],G(t=>show(t,.65+i*.2),[T('g'+i+'m',X,Y,30,NK,null,o),T('g'+i,X,Y+36,28,'#4a5261',null,o)],{f:'g'+i}))}),
 PUT(2,985,304,640,70,G(t=>pops(t,1.05,.32,1.5),[S(art('cap',x=>rr(x,800,214,370,180,90,'#fff',LB,26),{box:[784,198,402,212]})),WINS((w,l,f)=>LET(w,P,985,304,280,104,-4,[{f:NK}],null,{id:'mw'+l,f}))],{pv:[985,304]})),
 PUT(1.75,985,485,890,760,G(t=>rise(t,1.35,.3,30),[S(art('plate',x=>rr(x,800,430,370,110,8,'#fff'),{box:[800,430,370,110]})),CR('h',850,484,72),CR('a',1120,484,72),DIG('h',938,486,92,NK,P,null,'m',56),DIG('a',1032,486,92,NK,P,null,'m',56),colon(985,485,70,NK)]))]));
scene('metroc',{dur:6.4},O=>{const X=860,Y=350,sp=[[[0,150],[560,150],[740,310]],[[860,0],[860,200]],[[1280,150],[1080,150],[960,270]],[[1280,350],[1010,350]],[[1280,590],[1090,590],[960,460]]],cs=[GN,'#b98a00',OR,'#c43a10','#6d4bb0'];
 return G(ends(O),[panel('mc','#fff',t=>show(t,0,.2)),sp.map((p,i)=>{const xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),b=[Math.min(...xs)-10,Math.min(...ys)-10,Math.max(...xs)-Math.min(...xs)+20,Math.max(...ys)-Math.min(...ys)+20];return REV(...b,.2+i*.08,.5,S(art('sp'+i,x=>line(x,p,cs[i],17,'butt'),{box:b,k:1})),i>1?-1:1)}),
 REV(0,420,760,170,.4,.9,S(art('ours',x=>line(x,[[-10,560],[560,560],[740,430]],LB,32,'butt'),{box:[0,420,760,170]}))),stop(150,560,.7),stop(290,560,.85),stop(430,560,1),
 G(t=>pops(t,1.1,.4,1.4),[S(art('hub',x=>circ(x,X,Y,172,'#fff',LB,30),{box:[X-190,Y-190,380,380]})),S(art('cup',x=>flatCup(x,X,Y+112,220,'#f5b81f','#d18f00'),{box:[X-130,Y-120,260,240]}),t=>rise(t,1.35,.4,50))],{pv:[X,Y]}),
 S(art('white',x=>rr(x,96,196,480,260,0,'#fff'),{box:[96,196,480,260]}),t=>show(t,.3)),CUPS((w,l,f)=>LET(w,P,110,300,460,180,-7,[{f:NK}],(i,t)=>rise(t,.6+i*.06,.4,50),{id:'mc'+l,f,al:'l'})),T('comp',110,430,36,'#4a5261',t=>show(t,1.4),{al:'l',w:460}),T('year',150,622,28,LB,t=>show(t,1.6),{w:200})])});
scene('metros',{dur:2.7},O=>{const HIT=.4,d=t=>out(seg(t,.04,.3));return G(ends(O),[S(art('frame',x=>{x.fillStyle='#8b95a5';x.fillRect(90,110,1100,34);x.fillRect(90,110,30,520);x.fillRect(1160,110,30,520)},{box:[90,110,1100,520],k:1}),t=>show(t,0,.1)),
 CUT(120,144,1040,486,null,[-1,1].map(s=>S(art('door',x=>{rr(x,0,0,518,486,0,'#e8ecf1');rr(x,50,46,418,340,14,'#cfe0ee');x.fillStyle='#aab4c2';x.fillRect(0,0,6,486);x.fillRect(512,0,6,486)},{box:[0,0,518,486],k:1}),t=>({x:s*520*(1-d(t))}),{x:s<0?120:642,y:144}))),
 REV(90,270,1100,220,.3,.3,S(art('band',x=>{x.fillStyle='#c43a10';x.fillRect(90,270,1100,220)},{box:[90,270,1100,220],k:1}))),PEN((w,l,f)=>LET(w,P,CX,380,860,176,-6,[{f:'#fff'}],(i,t)=>rise(t,.42+i*.05,.25,40),{id:'ms'+l,f})),
 S(art('b',x=>ball(x,0,0,92),{box:[-98,-98,196,196]}),t=>{if(t<HIT){const q=t/HIT;return{x:lerp(-240,0,q),y:lerp(480,0,q),s:lerp(1.5,1,q),r:q*5}}const q=out(seg(t,HIT,.5));return{x:q*110,y:-q*110,r:5+q*2}},{x:1000-98,y:210-98})])});
});
