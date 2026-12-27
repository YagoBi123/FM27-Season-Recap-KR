// Sixteen scenes for the new shop (jacob 12-27 "제품들 더 많이", picked all).
// Win: phones 휴대폰 불빛, cannon 꽃가루 대포, deliver 승점 배달, bell 종 울리기. Title: balcony 시청 발코니, mural 거리 벽화, ring 우승 반지, plane 비행기 현수막.
// MOM: frame 유니폼 액자, throne 왕좌, astro 별자리, jumbo 대형 전광판. Moments: hat 해트트릭, fort 홈 무패 요새, jinx 징크스 탈출, train 원정 승리 열차.
// Still pictures are svg on a 1012 x 580 sheet (SH below, V places them); words and figures are kit letters. Mark cup on a win = no league points in it.
const SH=(()=>{let id=0;const uid=()=>'q'+(++id),R=i=>{const v=Math.sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)},N=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const RR=(x,y,w,h,r,f,st='none',sw=0,ex='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" stroke="${st}" stroke-width="${sw}" ${ex}/>`,PL=(p,f,st='none',sw=0,ex='')=>`<polygon points="${p}" fill="${f}" stroke="${st}" stroke-width="${sw}" stroke-linejoin="round" ${ex}/>`;
const PA=(d,f='none',st='none',sw=0,ex='')=>`<path d="${d}" fill="${f||'none'}" stroke="${st}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`,CI=(x,y,r,f,st='none',sw=0,ex='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${st}" stroke-width="${sw}" ${ex}/>`;
const LG=(i,cs,v=1)=>`<defs><linearGradient id="${i}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}">${cs.map((c,k)=>`<stop offset="${k/(cs.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient></defs>`,g=(t,s)=>`<g transform="${t}">${s}</g>`;
return{uid,R,N,RR,PL,PA,CI,LG,g,GOLD:['#8a5a12','#fff2b8','#e8b23a','#7a4a0c'],SK:['#f0c49b','#8a5a3a','#d9a273','#5a3b28']}})();
MAKERS.push(()=>{
const {uid,R:q,N,RR,PL,PA,CI,LG,g,GOLD:GD,SK}=SH,Z=1.265,Y0=-7,X=v=>v*Z,Y=v=>v*Z+Y0,WH='#fff',K='#17110c';
const V=(n,b,f,pose,o={})=>{const s=[X(b[0]),Y(b[1]),b[2]*Z,b[3]*Z],key=FXC.id+n,p=(C,D)=>CMP.pic(key+C+D,...b,()=>f(C,D));[['#000','#000'],[WH,'#000'],['#000',WH]].forEach(c=>p(...c));return S(art(n,(x,C,D)=>x.drawImage(p(C,D),...s),{box:s,k:o.k||1.15}),pose,{f:o.f,...(o.pv?{pv:[X(o.pv[0]),Y(o.pv[1])]}:{})})};
const EDGE=(rim,f=WH,lw=24)=>[{dy:9,f:'rgba(0,0,0,.4)',st:'rgba(0,0,0,.4)',lw},{f:rim,st:rim,lw},{f}],GOLDEN=GOLD();
const WL=(cx,cy,mw,mh,layers,pose,o={})=>SAY(...[['승리!','진출!'],['VICTORY!','THROUGH!']].map((w,l)=>[['!thru',w[0]],['thru',w[1]]].map(([f,s])=>LET(s,BH,cx,cy,mw,mh,o.gap??2,layers,pose,{f,id:'w'+l+f.length}))));
// Two halves of a word on the two sides of a picture: [ko, en] for each mark.
const PAIR=(sets,cx,cy,mw,mh,layers,t0)=>SAY(...[0,1].map(l=>sets.map(([f,...w])=>[0,1].map(i=>LET(w[l][i],BH,cx[i],cy,mw,even(w[l],mw,mh),0,layers,(_,t)=>slam(t,t0+i*.14),{f,id:'p'+l+i+(f||'')})))));
const UPS=[['!up',['우','승'],['CHAM','PIONS']],['up',['승','격'],['GOING','UP']]];
const TITLE=(cx,cy,mw,mh,layers,pose)=>SAY(...[['우승','승격'],['CHAMPIONS','PROMOTED']].map((w,l)=>[['!up',w[0]],['up',w[1]]].map(([f,s])=>LET(s,BH,cx,cy,mw,mh,4,layers,pose,{f,id:'t'+l+f.length}))));
const plate=(n,x,y,w,h,r,f,st,lw)=>S(art(n,(c,C)=>rr(c,x-w/2,y-h/2,w,h,r,f,st==='C'?C:st,lw),{box:[x-w/2-lw,y-h/2-lw,w+2*lw,h+2*lw]}));
const PILL=(x,y,s,f,st,ink,a,r)=>G(t=>pops(t,a,.32,1.5),[plate('pill',x,y,s*4.7,s*1.16,r??s*.58,f,st,5),SCORE(x,y,s*.86,ink,null)],{pv:[x,y]});
// our crest, our goals, theirs, their crest (the moments count from our side)
const OURS=(x,y,s,ink,id)=>[CR('u',x-s*1.75,y,s*1.1),CR('o',x+s*1.75,y,s*1.1),DIG('u',x-s*.62,y,s,ink,P,null,id,58),DIG('o',x+s*.62,y,s,ink,P,null,id,58),DASH(x,y,s,ink)];
const CUP=(x,y,h,pose)=>[TRO(x,y,h,pose,{f:'!up'}),G(pose,[S(art('bdg',(c,C)=>{circ(c,0,0,172,WH);circ(c,0,0,162,C);circ(c,0,0,150,WH)},{box:[-174,-174,348,348]}),null,{x:x-h*.4,y:y-h*.4,w:h*.8,h:h*.8}),CR('u',x,y,h*.54)],{f:'up',pv:[x,y]})];
const crowd=(n,y,a=0)=>[0,1].map(j=>V('cr'+j,[-60,y-20,1132,420],(C,D)=>N(n,i=>{if((i+(i/22|0))%2!==j)return'';const r=i/22|0,x=-40+(i%22)*52+(r%2)*26,Y=y+r*40;return CI(x,Y+18,17,SK[i%4])+PA(`M${x-25} ${Y+70}q0-36 25-36t25 36V${Y+330}H${x-25}Z`,i%3?C:D)+(i%5?'':PA(`M${x-34} ${Y+4}h68`,'',D,12))}),t=>({y:lerp(300,0,out(seg(t,.05+j*.08,.4)))-Math.abs(Math.sin(t*5+j*1.6))*12})));

/* 휴대폰 불빛: the stand is dark, phones come on row by row, the word glows over them */
scene('phones',{dur:5.2,size:.92,foot:1},O=>{const a=ends(O);return G(a,[VG(0,0,W,H,['#060a1a','#121a3c','#1b2348'],null,{full:1}),GLOW(640,250,620,'#6f8cff',t=>({o:.34*seg(t,.6,.6)})),
 CAM(1,0,0,[V('stand',[-60,300,1132,480],()=>N(28,i=>PA(`M${i*42-60} ${336-q(i)*12}q21-34 42 0V800H${i*42-60}Z`,'#0f142c')),t=>rise(t,0,.35,120)),
  ...[0,1,2,3].map(j=>V('ph'+j,[-60,300,1132,480],()=>N(190,i=>{if(i%4!==j)return'';const y=316+q(i+300)*440,s=.5+(y-300)/330,x=-50+q(i)*1112;return CI(x,y,14*s,'#cfe3ff','none',0,'opacity=".17"')+RR(x-3.6*s,y-6.5*s,7.2*s,13*s,1.6,i%5?'#eaf3ff':'#ffe9a8')}),t=>({o:seg(t,.25+j*.22,.25)*(.72+.28*Math.sin(t*3.4+j*1.7)),x:Math.sin(t*1.6+j)*5}),{k:.85})),
  ...[0,1].map(j=>V('hd'+j,[-60,380,1132,420],()=>N(10,i=>{if(i%2!==j)return'';const x=-14+i*114,y=408+(i%3)*22;return PA(`M${x-8} 820q12-240 2-${780-y-20}q22-14 36 6q8 70 26 ${800-y}Z`,'#040714')+RR(x-7,y-6,44,62,7,'#e9f2ff','#040714',5)+CI(x+30,y+3,3.4,'#040714')}),t=>({y:lerp(330,0,out(seg(t,.3+j*.12,.5)))+Math.sin(t*2.2+j*2)*9,r:Math.sin(t*1.7+j)*.008}),{pv:[506,700]}))],640,360,[1.02,0,150]),
 CAM(1.12,0,14,[WL(640,212,760,210,EDGE('C'),(i,t)=>{const p=seg(t,.7+i*.1,.3);return{o:p*(.86+.14*Math.sin(t*5+i)),s:lerp(1.25,1,out(p))}}),PILL(640,398,76,'#050817','#cfe3ff',WH,1.25)],640,300,[1.28,0,-150]),CAM(1,0,0,[SUB(640,496,1.55)],640,496,[1.3,0,-50])])});

/* 꽃가루 대포: two cannons fire together, the word lands in the paper */
scene('cannon',{dur:5.2,size:.92},O=>{const HIT=.6,kick=t=>{const h=t-HIT;return h>0?Math.exp(-h*7)*Math.cos(h*14)*46:lerp(0,-10,seg(t,HIT-.2,.2))};
 const gun=(n,x,m)=>[S(art('fl',c=>{for(const[r,f]of[[96,'#ff9d2e'],[66,'#ffe27a'],[36,WH]])star(c,0,0,r,f,null,0,.42)},{box:[-98,-98,196,196]}),t=>{const h=seg(t,HIT,.22);return{s:.5+h*1.2,o:h>0&&h<1?1-h*h:0}},{x:X(x+m*92)-98,y:Y(350)-98}),
  V(n,[x-120,300,240,260],(C,D)=>g(`translate(${x} 470) scale(${m} 1)`,g('rotate(-52)',RR(-30,-36,190,72,16,C,'#241016',6)+RR(146,-42,24,84,6,D,'#241016',5)+RR(-10,-36,16,72,0,D)+RR(-26,-26,170,12,6,'rgba(255,255,255,.22)'))+CI(0,40,50,'#6b4526','#241016',7)+N(8,i=>g(`rotate(${i*45} 0 40)`,PA('M0 36V-4','','#241016',6)))+CI(0,40,14,D,'#241016',4)),t=>({x:lerp(-m*340,0,back(seg(t,0,.4),1.1))-m*kick(t)*.8,y:kick(t)*.5}))];
 return G(ends(O),[VG(0,0,W,H,['#24654b','#174634','#0e2b21'],null,{full:1}),V('lawn',[-60,-160,1132,900],()=>N(10,i=>RR(-60+i*126,-160,63,900,0,WH,'none',0,'opacity=".035"'))),
 CAM(1.05,0,0,[...[0,1,2].map(j=>V('rib'+j,[20,20,972,420],(C,D)=>N(42,i=>{if(i%3!==j)return'';const l=i%2,a=(l?-1:1)*(18+q(i)*54)*Math.PI/180,d=130+q(i+20)*430,x=(l?870:142)+Math.sin(a)*d,y=380-Math.cos(a)*d*.86;return PA(`M${x} ${y}q12-16 24 0t24 0`,'',[D,WH,'#ff6b7a','#5cc3f2'][i%4],7,`transform="rotate(${q(i+5)*360} ${x} ${y})"`)}),t=>{const p=seg(t,HIT,.5);return{o:p>0?1-seg(t,3+j*.3,.9):0,s:lerp(.55,1,out(p)),y:lerp(150,0,out(p))+Math.max(0,t-HIT-.5)*(16+j*9)}},{pv:[506,400]})),CONF(HIT,64,['D',WH,'#ff6b7a','#5cc3f2','#ffd257'],410),CAM(1,0,0,[gun('gl',130,1),gun('gr',882,-1)],640,560,[1.1,0,190])],640,360,[1.15,0,-40]),
 CAM(1.05,0,-6,[WL(640,262,800,230,EDGE('C',WH,30),(i,t)=>pops(t,HIT+.06+i*.07,.34,2.2)),PILL(640,506,82,K,'#ffd257',WH,1.3,18)],640,360,[1.3,0,0]),CAM(1,0,0,[SUB(640,620,1.6)],640,620,[1.4,0,140])])});

/* 승점 배달: a rider brings three points; in a cup the box carries our crest */
scene('deliver',{dur:5.2,size:.92,foot:1},O=>{const x=t=>lerp(-1150,0,1-Math.pow(1-seg(t,.05,.95),3))+inn(O(t))*1500,bob=t=>-Math.abs(Math.sin(t*9))*(t<1.1?8:3);
 const wheel=n=>V('wh'+n,[n-60,418,120,120],()=>CI(n,478,56,'#17181d')+CI(n,478,30,'#c9ced8')+N(5,i=>g(`rotate(${i*72} ${n} 478)`,PA(`M${n} 474V454`,'','#7d8595',7)))+CI(n,478,9,'#17181d'),t=>({r:x(t)/62}),{pv:[n,478]});
 const bike=(C,D)=>g('translate(150 128)',PA('M30 322C36 270 90 250 160 262L340 272C356 210 380 180 404 160L452 176L480 280C520 288 540 312 540 330H410C400 340 380 344 350 344H150C140 320 100 296 30 322Z',C,'#17181d',7)+RR(-6,40,262,206,14,WH,'#17181d',7)+PA('M-6 88V54Q-6 40 8 40H242Q256 40 256 54V88Z',D,'#17181d',7)
  +PA('M280 268C270 190 296 140 330 124L380 150C366 180 352 214 356 270Z','#2456c8','#17181d',7)+PA('M340 150C366 190 392 196 430 184','','#17181d',32)+PA('M340 150C366 190 392 196 430 184','','#f0b990',20)+CI(356,82,50,C,'#17181d',7)+PA('M362 62H412V98H368Z','#dff1ff','#17181d',5)+PA('M396 160L444 150','','#17181d',10));
 return G(ends(O),[VG(0,0,W,H,['#ffdf94','#ffb27a','#ff9468'],null,{full:1}),PUT(1.15,600,565,640,800,
  V('town',[-90,40,1200,420],()=>N(14,i=>{const y=232-q(i)*110;return RR(i*92-100,y,82,420,4,['#d96b4f','#c55a45','#e58a5e'][i%3])+N(8,j=>RR(i*92-84+(j%2)*32,y+20+(j>>1)*44,18,24,2,(i+j)%3?'#ffe6b0':'#a8483a'))}),t=>rise(t,0,.35,160)),R(-300,565,W+600,420,'#3b3f4c'),[...Array(9)].map((_,i)=>R(-120+i*180,645,100,11,'#ffe6b0')),
  ...[0,1,2].map(i=>R([40,0,60][i],[463,514,411][i],[150,130,120][i],11,WH,t=>({x:x(t)*.96-60,o:t<1.1?.8*(1-seg(t,.8,.3)):O(t)}))),
  G(t=>({x:x(t),y:bob(t),r:t>.75&&t<1.35?Math.sin((t-.75)/.6*Math.PI)*.035:0}),[R(230,640,640,14,'#000',()=>({o:.28})),wheel(230),wheel(620),V('bike',[140,150,560,340],bike),
   SAY(...[['승리 배달',40],['DELIVERY',36]].map(([s,z])=>S(art('lb'+z,c=>tx(c,s,X(275),Y(193),BH(z),WH,'center','#17181d',7),{box:[X(150),Y(170),X(250),60]})))),G(null,[S(art('p3',(c,C)=>tx(c,'+3',X(275),Y(296),BH(150),C),{box:[X(150),Y(222),X(250),180]}))],{f:'!cup'}),CR('u',X(275),Y(296),150,null,{f:'cup'})],{pv:[640,600]})),
  PUT(1.45,990,180,640,10,G(t=>({y:lerp(-420,0,back(seg(t,.9,.45),1.3))}),[S(art('bd',(c,C)=>{for(const p of[830,1150])rr(c,p-5,-400,10,480,4,'#17181d');rr(c,760,64,460,266,24,'#17181d',WH,6)},{box:[750,-410,480,748]})),WL(990,146,390,104,[{f:'#ffd257'}],(i,t)=>pops(t,1.2+i*.08,.26,2)),SCORE(990,264,84,WH,null)])),
  CAM(1,0,0,[SUB(990,390,1.6)],990,390,[1.35,-350,-105])])});

/* 종 울리기: the big bell swings, the word stands on its two sides */
scene('bell',{dur:5.2,size:.92},O=>{const sw=t=>Math.sin(t*4.4)*.24*Math.min(1,t*2.4)*(1-.45*seg(t,2,3));
 return G(ends(O),[VG(0,0,W,H,['#2d1c47','#1a1230','#0c0916'],null,{full:1}),V('st',[-60,-150,1132,560],()=>N(60,i=>CI(-50+q(i)*1112,-140+q(i+50)*520,1.5+q(i+9)*1.7,WH)),t=>({o:.55+.3*Math.sin(t*2)})),
 CAM(1.12,0,0,[V('tower',[130,30,752,800],()=>PA('M150 830V90C150 40 862 40 862 90V830H800V130H212V830Z','#4a3a31','#1c1512',6)+N(9,i=>RR(156,150+i*72,50,4,0,'#2a201b')+RR(806,150+i*72,50,4,0,'#2a201b')),t=>rise(t,0,.35,200)),GLOW(640,350,420,'#ffc850',t=>({o:.3*seg(t,.4,.4)})),
  ...[1,2,3].map(i=>V('rg'+i,[200,180,612,200],()=>PA(`M${350-i*42} 200q-26 80 0 160M${662+i*42} 200q26 80 0 160`,'','#ffe08a',8),t=>{const p=(t*1.4+3-i*.33)%1;return{o:t<.4?0:(1-p)*.8}})),
  G(t=>({r:sw(t)}),[V('clap',[480,380,60,90],()=>PA('M506 380V424','','#6b3d0c',9)+CI(506,430,25,'#a8701f','#3b2207',6),t=>({r:-sw(t)*1.1}),{pv:[506,200]}),V('bell',[376,110,260,300],()=>{const a=uid();return LG(a,['#7a4a12','#ffe08a','#e0a02c','#6b3d0c'],0)+CI(506,136,22,'none','#d99a28',12)+PA('M396 380C420 330 410 170 506 160C602 170 592 330 616 380Z',`url(#${a})`,'#3b2207',7)+RR(382,374,248,30,12,`url(#${a})`,'#3b2207',6)+PA('M407 316Q506 330 605 316','','#6b3d0c',8)+PA('M418 292Q506 304 594 292','','#6b3d0c',4)}),CR('u',X(506),Y(246),104)],{pv:[X(506),Y(118)]}),
  V('beam',[200,92,612,34],()=>RR(200,96,612,26,4,'#6f4d2c','#1c1512',5))],640,340,[1.2,0,-60]),
 CAM(1,0,0,[PAIR([['!thru',['승','리'],['WE','WON']],['thru',['진','출'],['GOING','THRU']]],[182,1098],360,300,210,EDGE('#7a4a12'),.65)],640,360,[1,0,60]),
 CAM(1,0,-6,[PILL(640,628,80,'#1c1512','#d99a28',WH,1.25,16)],640,628,[1.45,0,90]),CAM(1,0,0,[SUB(640,44,1.5)],640,44,[1.3,0,-140])])});

/* 시청 발코니: the team stands on the balcony, the square is full */
scene('balcony',{dur:6.4,foot:1},O=>{const HIT=1.25;return G(ends(O),[VG(0,0,W,H,['#2f63aa','#7fb2df','#cfe4f2'],null,{full:1}),
 V('hall',[-60,-40,1132,520],()=>RR(60,40,892,460,0,'#ead9b8','#8a7450',6)+PL('40,40 972,40 506,-70','#dcc79c','#8a7450',6)+N(6,i=>{const x=92+i*144;return RR(x,86,108,190,54,'#54432f','#8a7450',7)+PA(`M${x+54} 90V274M${x} 170H${x+108}`,'','#ead9b8',5)})+RR(40,292,932,16,3,'#c9b184','#8a7450',4),t=>rise(t,0,.4,100)),
 ...[...Array(8)].map((_,i)=>{const x=170+i*96;return V('m'+i,[x-60,150,120,170],(C,D)=>PA(`M${x-20} 244L${x-40} ${188-i%2*6}M${x+20} 244L${x+40} ${188+i%2*6}`,'',SK[i%3],13)+PA(`M${x-34} 312V262q4-34 34-34t34 34V312Z`,i%3===1?D:C,'#2a1a10',3)+CI(x,206,24,SK[i%3],'#2a1a10',3)+PA(`M${x-24} 202a24 24 0 0 1 48 0q-24-12-48 0Z`,['#2b1a10','#141414','#6b3f1d'][i%3]),t=>({y:lerp(170,0,back(seg(t,.35+i*.05,.4),1.2))-(t>HIT?Math.abs(Math.sin(t*6+i*1.3))*13:0)}))}),
 CUP(640,150,250,t=>({y:lerp(330,0,back(seg(t,HIT-.35,.5),1.6)),o:seg(t,HIT-.35,.1)})),
 V('rail',[120,264,772,220],(C,D)=>RR(130,300,752,46,0,'#d9c49a','#6b5636',5)+N(24,i=>RR(142+i*31,302,8,42,2,'#6b5636'))+RR(120,284,772,20,4,'#efe0bd','#6b5636',5)+PA('M296 304H716V452Q610 474 506 462T296 452Z',C,D,7),t=>rise(t,.1,.4,140)),
 TITLE(640,Y(382),440,122,FLAT(WH,'rgba(0,0,0,.3)'),(i,t)=>slam(t,HIT+i*.1)),
 crowd(66,456),CONF(HIT,60,['D',WH,'C',GO],2700,'rain'),STRAP(662,HIT+.4)])});

/* 거리 벽화: a roller goes over the brick wall and the picture stays */
scene('mural',{dur:7,foot:1},O=>{const T0=.35,D=1.25,p=t=>out(seg(t,T0,D));
 const wall=()=>`<rect x="-60" y="-10" width="1132" height="500" fill="#7a3a28"/>`+N(13*15,k=>{const i=k%15,j=k/15|0;return RR(-90+i*84-(j%2)*42,-10+j*40,80,36,3,['#a4553f','#97492f','#b0624a'][q(k)*3|0])});
 const sheet=(C,D)=>PA('M52 40Q300 26 506 38T960 34L956 470H56Z','#17224a')+`<clipPath id="mu"><path d="M52 40Q300 26 506 38T960 34L956 470H56Z"/></clipPath><g clip-path="url(#mu)">`+N(20,i=>{const a=i*18*Math.PI/180;return PL(`506,250 ${506+700*Math.cos(a)},${250+700*Math.sin(a)} ${506+700*Math.cos(a+.13)},${250+700*Math.sin(a+.13)}`,D,'none',0,'opacity=".34"')})+[250,506,762].map((x,i)=>PA(`M${x-112} 480C${x-106} 360 ${x-62} 336 ${x} 336S${x+106} 360 ${x+112} 480Z`,C,'#0c1026',7)+CI(x,276,54,SK[[2,0,1][i]],'#0c1026',7)+PA(`M${x-56} 268C${x-58} 200 ${x+58} 200 ${x+56} 268C${x+30} 240 ${x-30} 240 ${x-56} 268Z`,['#17110c','#6b3f1d','#17110c'][i])+PA(`M${x-20} 298q20 16 40 0`,'','#0c1026',6)).join('')+'</g>'+N(10,i=>PA(`M${90+i*92} 466v${16+q(i)*34}`,'',i%2?D:'#17224a',7));
 return G(ends(O),[R(0,0,W,H,'#7a3a28',null,{full:1}),V('wall',[-60,-10,1132,500],wall),R(-200,590,W+400,400,'#8c8f96'),R(-200,590,W+400,12,'#6b6e75'),
 REV(56,20,1168,620,T0,D,[V('sheet',[46,20,920,500],sheet),CUP(640,170,216),PAIR(UPS,[250,1030],178,320,140,[{f:'#0c1026',st:'#0c1026',lw:20},{f:'#ffe9a8'}],T0)]),
 G(t=>({x:lerp(0,1168,p(t))+(t>T0+D?160*seg(t,T0+D,.3):0),y:Math.sin(t*13)*150,o:seg(t,.1,.15)*(1-seg(t,T0+D,.3))}),[V('roll',[-10,120,130,220],(C,D)=>PA('M40 330V250H86V206','','#c9ced8',9)+RR(26,300,28,50,8,'#2b2f3a')+RR(20,126,44,150,14,D,'#0c1026',6)+PA('M64 200H86','','#c9ced8',9))]),
 STRAP(656,1.75)])});

/* 우승 반지: the box opens and the ring comes up in the light */
scene('ring',{dur:6.6,foot:1},O=>{const HIT=.95,up=t=>out(seg(t,HIT-.2,.6));
 const spark=(x,y,r,a)=>S(art('sp',c=>poly(c,[[0,-40],[7,-7],[40,0],[7,7],[0,40],[-7,7],[-40,0],[-7,-7]],WH),{box:[-42,-42,84,84]}),t=>{const h=((t-a)%1.5+1.5)%1.5;return{s:r*Math.sin(Math.min(1,h/.6)*Math.PI),o:t>a?1:0,r:h}},{x:x-42,y:y-42});
 const ring=(C)=>{const a=uid(),e=(rx,ry,w,c)=>`<ellipse cx="506" cy="378" rx="${rx}" ry="${ry}" fill="none" stroke="${c}" stroke-width="${w}"/>`;return LG(a,GD,0)+e(106,82,42,'#3b2207')+e(106,82,32,`url(#${a})`)+PA('M414 316C414 254 458 232 506 232S598 254 598 316C598 356 554 370 506 370S414 356 414 316Z',`url(#${a})`,'#3b2207',6)+`<ellipse cx="506" cy="300" rx="66" ry="45" fill="${C}" stroke="#3b2207" stroke-width="4"/>`+N(20,i=>CI(506+79*Math.cos(i*18*Math.PI/180),300+55*Math.sin(i*18*Math.PI/180),6.5,WH,'#b9c6d8',1.5))};
 return G(ends(O),[VG(0,0,W,H,['#2a121b','#16080d','#070304'],null,{full:1}),GLOW(640,300,620,'#ffd27a',t=>({o:.5*seg(t,HIT-.2,.5)})),RAYS(640,300,18,'#ffe08a',t=>({r:t*.12,o:.16*seg(t,HIT,.5)})),
 G(t=>rise(t,0,.4,220),[V('lid',[240,50,532,250],()=>PL('246,300 296,56 716,56 766,300','#2a0a10','#12060a',7)+PL('272,284 314,78 698,78 740,284','#6b1a2b')+PA('M300 270L330 92H682L712 270','','rgba(255,224,138,.5)',2.5),t=>({sy:Math.max(.02,out(seg(t,.4,.45)))}),{pv:[506,300]}),
  G(t=>({o:seg(t,.8,.2)}),[CR('u',640,Y(136),104)]),V('box',[180,290,652,220],()=>PL('246,300 766,300 820,500 192,500','#3a0d16','#12060a',7)+PL('276,318 736,318 772,470 240,470','#85243a')+PA('M420 460q86-48 172 0','','#5c1624',12))]),
 G(t=>({y:lerp(210,0,up(t))+Math.sin(t*2)*5,o:seg(t,HIT-.2,.1),s:lerp(.7,1,up(t))}),[V('rg',[370,220,272,270],ring,null,{k:1.5}),T('year',640,Y(300),50,WH,null,{w:150})],{pv:[640,Y(420)]}),
 spark(X(424),Y(250),1,1.4),spark(X(594),Y(282),.8,1.9),spark(X(606),Y(420),.6,2.3),PAIR(UPS,[158,1122],330,250,190,GOLDEN,HIT+.25),STRAP(664,HIT+.7)])});

/* 비행기 현수막: a small plane pulls the news across the sky */
scene('plane',{dur:6.6,foot:1},O=>{const x=t=>lerp(1650,0,1-Math.pow(1-seg(t,.1,1.5),3))-inn(O(t))*300,wv=t=>Math.sin(t*3)*7;
 const cloud=(n,cs,v)=>V(n,[-160,40,1340,480],()=>cs.map(([a,b,r])=>CI(a,b,r,WH)+CI(a+r*1.05,b+r*.24,r*.76,WH)+CI(a-r*1.05,b+r*.28,r*.7,WH)+RR(a-r*1.7,b+r*.25,r*3.4,r*.72,r*.36,WH)).join(''),t=>({x:60-t*v,o:.9}));
 return G(ends(O),[VG(0,0,W,H,['#2f74c8','#7db8e8','#dceefa'],null,{full:1}),cloud('c0',[[150,130,40],[640,90,34],[980,180,44]],12),
 G(t=>({x:x(t),y:wv(t),s:.94}),[
  V('ban',[296,130,712,340],(C)=>PA('M262 262L352 188M262 262L352 420','','#17233a',5)+PA('M352 176C480 140 600 226 740 184S920 170 990 190L962 300L990 418C920 392 820 400 740 416S480 372 352 424Z',C,'#17233a',7),t=>({sy:1+Math.sin(t*4.2)*.02,r:Math.sin(t*2.6)*.012}),{pv:[352,300]}),
  G(t=>({r:Math.sin(t*2.6)*.012}),[TITLE(X(612),Y(302),500,200,EDGE('#17233a',WH,18),(i,t)=>pops(t,1.15+i*.12,.3,2)),CUP(X(884),Y(300),216,t=>pops(t,1.5,.35,1.8))],{pv:[X(352),Y(300)]}),
  G(t=>({r:Math.sin(t*2.2)*.03}),[V('pl',[20,80,280,240],(C)=>g('translate(150 210)',g('scale(-1 1)',PA('M-120 0C-120-34-60-44 20-40L110-18C128-8 128 14 110 22L20 36C-60 40-116 34-120 0Z',WH,'#17233a',7)+PL('-116,-8 -150,-70 -112,-70 -70,-24','#d8323f','#17233a',6)+PL('-10,8 60,8 20,86 -14,86',C,'#17233a',6)+N(4,i=>CI(-44+i*28,-12,9,'#8fc4ea','#17233a',4))+PA('M92-26C112-22 118-8 114 0H88Z','#8fc4ea','#17233a',5))),null,{k:1.4}),
   V('prop',[0,150,40,120],()=>`<ellipse cx="16" cy="212" rx="9" ry="54" fill="#fff" opacity=".75" stroke="#17233a" stroke-width="3"/>`,t=>({sy:Math.abs(Math.sin(t*40))*.7+.3}),{pv:[16,212]})],{pv:[X(150),Y(210)]})],{pv:[646,380]}),
 cloud('c1',[[60,470,58],[470,500,50],[900,470,62]],38),STRAP(652,1.6)])});

// ---- MOM ----
const {shirt,face,RATE}=MEN,dial=(x,y,r,c,a)=>G(t=>pops(t,a,.35,2),[S(art('dl',q=>circ(q,x,y,r,K,c,9),{box:[x-r-8,y-r-8,2*r+16,2*r+16]})),RATE(x,y,r*.76,WH),SAY(...['평점','RATING'].map((s,i)=>S(art('rl'+i,q=>tx(q,s,x,y+r*.62,P(r*.24),c),{box:[x-r,y+r*.45,2*r,r*.36]}))))],{pv:[x,y]});
const names=(x,y,c,a)=>G(t=>rise(t,a,.4,40),[T('first',x,y-62,44,WH,null,{w:380}),T('last',x,y,62,c,null,{w:380}),T('stats',x,y+68,28,WH,null,{w:380})]);

/* 유니폼 액자: the shirt hangs framed on the wall under a lamp */
scene('frame',{dur:5.2},O=>{const HIT=.6;return G(ends(O),[VG(0,0,W,H,['#6a5342','#4a382a','#33261c'],null,{full:1}),PUT(1.35,640,360,640,250,V('lamp',[180,-60,652,560],()=>PL('470,-50 542,-50 800,480 212,480','#ffe9b8','none',0,'opacity=".2"'),t=>show(t,HIT+.1,.3))),
 PUT(1.75,640,310,640,150,G(t=>{const h=t-HIT;return{y:lerp(-720,0,out(seg(t,.05,HIT-.05))),r:h>0?Math.sin(h*7)*.05*Math.exp(-h*2.2):.05}},[V('fr',[276,30,460,470],()=>PA('M506 -20V44','','#120a05',5)+RR(286,40,440,440,6,'#2b1a10','#120a05',6)+RR(298,52,416,416,3,'#b98b3a')+RR(312,66,388,388,2,'#f6f1e6')+RR(322,76,368,368,2,'none','#d8ccb2',3)),
  shirt(640,Y(228),1.02),face(640,Y(236),330),S(art('tag',c=>{rr(c,520,Y(396),240,52,5,'#d9b45a','#7a5a1c',4);tx(c,'MOM',640,Y(396)+27,P(36),'#2b1a10')},{box:[514,Y(396)-6,252,64]})),
  CUT(X(312),Y(66),388*Z,388*Z,t=>({o:t>1.3&&t<2?1:0}),[S(art('gl',c=>poly(c,[[80,0],[190,0],[110,500],[0,500]],'rgba(255,255,255,.4)'),{box:[0,0,190,500],k:.7}),t=>({x:lerp(-260,560,seg(t,1.3,.6))}),{x:X(312),y:Y(66)})])],{pv:[640,-20]})),
 PUT(1.75,186,310,640,868,names(186,300,'#ffe08a',HIT+.35)),PUT(1.15,1096,300,1040,-250,dial(1096,300,98,'#ffe08a',HIT+.55))])});

/* 왕좌: the best man of the day takes the throne */
scene('throne',{dur:5.2,foot:1},O=>{const HIT=.8;return G(ends(O),[VG(0,0,W,H,['#371450','#220c33','#10051a'],null,{full:1}),PUT(1.7,640,560,640,640,
  V('hall',[-60,-60,1132,520],()=>N(8,i=>RR(4+i*146,-60,50,510,0,'#44205f')+RR(8+i*146,-60,10,510,0,'#5a2f7a'))),V('steps',[120,430,772,370],()=>PL('240,500 772,500 730,440 282,440','#5b4674','#12061c',5)+PL('190,560 822,560 772,500 240,500','#6c5488','#12061c',5)+PL('120,800 892,800 822,560 190,560','#7a6198','#12061c',5)+PL('380,800 632,800 566,440 446,440','#b8263a'),t=>rise(t,0,.4,160)),
  GLOW(640,320,460,'#ffcf6a',t=>({o:.4*seg(t,HIT-.2,.4)})),
  V('seat',[356,16,300,430],()=>{const a=uid();return LG(a,GD,0)+PA('M390 440V150C390 70 440 50 506 30C572 50 622 70 622 150V440Z',`url(#${a})`,'#3b2207',7)+PA('M416 430V160C416 104 456 84 506 70C556 84 596 104 596 160V430Z','#a11f2f','#3b2207',5)+N(15,i=>CI(446+i%3*60,130+(i/3|0)*46,5,'#ffe08a'))+RR(362,300,56,140,12,`url(#${a})`,'#3b2207',6)+RR(594,300,56,140,12,`url(#${a})`,'#3b2207',6)},t=>{const p=pop(t,.15,.4,1.3);return{s:Math.max(.01,p),o:p>0?1:0}},{pv:[506,440]}),
  shirt(640,365,.92,t=>({y:lerp(-60,0,out(seg(t,HIT-.2,.3))),o:seg(t,HIT-.2,.15)})),face(640,360,270,t=>({y:lerp(-60,0,out(seg(t,HIT-.2,.3))),o:seg(t,HIT-.2,.15)})),
  V('crown',[424,60,164,110],()=>{const a=uid();return LG(a,GD,0)+PL('440,150 430,96 466,122 506,76 546,122 582,96 572,150',`url(#${a})`,'#3b2207',6)+CI(506,132,9,'#e8505b')+CI(466,136,6,'#5cc3f2')+CI(546,136,6,'#5cc3f2')},t=>{const p=seg(t,HIT+.05,.3);return{y:lerp(-260,0,inn(p))-(p>=1?Math.sin(seg(t,HIT+.35,.25)*Math.PI)*14:0),o:p>0?1:0}},{k:1.4})),
 CONF(HIT+.35,30,[GO,WH,'C'],3900),PUT(1.6,200,330,360,960,names(200,320,'#ffe08a',HIT+.35)),PUT(1.3,1084,310,985,920,dial(1084,310,100,'#ffe08a',HIT+.55)),
 PUT(1.25,640,663,640,1035,HALF(),SLIM(G(t=>pops(t,HIT+.8,.3),[S(art('mom',c=>{rr(c,530,632,220,64,8,'#ffe08a');tx(c,'MOM',640,666,P(46),'#12061c')},{box:[528,630,224,68]}))],{pv:[640,663],f:'!half'})))])});

/* 별자리: stars join up into a player and his ball */
scene('astro',{dur:5.4},O=>{const Pt=[[330,470],[400,380],[430,290],[506,230],[582,290],[612,380],[682,470],[506,150],[430,120],[582,120],[506,330]].map(([a,b])=>[X(a*1.06-30),Y(b*1.06-6)]),Ln=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[3,7],[7,8],[7,9],[2,10],[4,10]],LN='#9fc0ff';
 return G(ends(O),[VG(0,0,W,H,['#060d26','#10214d','#1f3a74'],null,{full:1}),...[0,1].map(j=>V('sk'+j,[-60,-320,1132,1200],()=>N(190,i=>i%2===j?CI(-50+q(i)*1112,-310+q(i+200)*1180,.8+q(i+400)*1.9,WH):''),t=>({o:.45+.35*Math.sin(t*1.8+j*2)}),{k:.9})),
 PUT(1.6,640,360,640,140,GLOW(640,340,430,'#5b86ff',t=>({o:.3*seg(t,.4,.8)})),
  ...Ln.map(([a,b],i)=>{const[p,r]=[Pt[a],Pt[b]],L=Math.hypot(r[0]-p[0],r[1]-p[1]);return S(art('ln'+i,c=>{c.setLineDash([3,11]);line(c,[p,r],LN,4)},{box:[Math.min(p[0],r[0])-6,Math.min(p[1],r[1])-6,Math.abs(r[0]-p[0])+12,Math.abs(r[1]-p[1])+12]}),t=>show(t,.35+i*.08,.2))}),
  S(art('hd',c=>{c.setLineDash([3,10]);circ(c,Pt[7][0],Pt[7][1]-84,44,null,LN,4)},{box:[Pt[7][0]-50,Pt[7][1]-134,100,100]}),t=>show(t,1.2,.3)),
  ...Pt.map(([x,y],i)=>G(t=>{const p=pop(t,.15+i*.08,.3,2.2);return{s:Math.max(.01,p)*(1+.12*Math.sin(t*4+i)),o:p>0?1:0}},[S(art('s',c=>{circ(c,0,0,26,'rgba(159,192,255,.22)');poly(c,[[0,-21],[5,-5],[21,0],[5,5],[0,21],[-5,5],[-21,0],[-5,-5]],WH)},{box:[-28,-28,56,56]}),null,{x:x-28,y:y-28})],{pv:[x,y]})),
  S(art('bl',c=>ball(c,0,0,32),{box:[-36,-36,72,72]}),t=>({...pops(t,1.35,.35,2),r:t*.6}),{x:X(706)-36,y:Y(470)-36})),
 PUT(1.7,205,300,640,860,SAY(...[['오늘의 별',46],['STAR OF THE DAY',36]].map(([s,z],i)=>S(art('od'+i,c=>tx(c,s,205,192,P(z),LN),{box:[10,160,390,64]}),t=>rise(t,.9))))),PUT(1.7,205,330,640,900,names(205,330,'#ffe08a',1)),PUT(1.15,1090,300,1040,-250,dial(1090,300,100,LN,1.25)),
 G(t=>show(t,1.4),[shirt(1090,520,.42),face(1090,520,170)],{f:'!half'})])});

/* 대형 전광판: the big screen of the ground shows him */
scene('jumbo',{dur:5.2,foot:1},O=>{const HIT=.7;return G(ends(O),[VG(0,0,W,H,['#16224a','#0c1430','#060a18'],null,{full:1}),
 G(null,[G(t=>rise(t,0,.4,-520),[V('leg',[100,320,812,480],()=>[120,892].map(x=>RR(x-10,330,20,480,0,'#39435c')).join('')),
  V('bd',[44,24,924,420],(C)=>RR(60,36,892,390,14,'#28344f','#5d6b8e',8)+RR(82,58,848,346,4,'#0a0f1e')+PL('82,58 520,58 420,404 82,404',C)+PL('82,58 520,58 420,404 82,404','rgba(0,0,0,.18)')),
  G(t=>({o:t<HIT?0:t<HIT+.3?(Math.floor(t*22)%2?.45:1):1}),[shirt(X(262),Y(236),1.02),face(X(262),Y(236),300),T('name',X(690),Y(196),66,WH,null,{w:500}),T('stats',X(690),Y(252),34,'#dfe5f2',null,{w:490}),RATE(X(690),Y(338),128,'#ffe08a'),
   SAY(...['오늘의 MOM','MAN OF THE MATCH'].map((s,i)=>S(art('om'+i,c=>tx(c,s,X(690),Y(126),P(i?36:44),'#ffe08a'),{box:[X(520),Y(96),X(340),74]}))))]),
  V('dots',[82,58,848,346],()=>N(43,i=>PA(`M${82+i*20} 58V404`,'','#000',1.6,'opacity=".2"'))+N(18,i=>PA(`M82 ${58+i*20.4}H930`,'','#000',1.6,'opacity=".2"')),null,{k:1})])],{f:'!half'}),
 G(t=>rise(t,0,.4,-700),[S(art('tb',(c,C)=>{rr(c,120,-318,1040,1010,18,'#28344f','#5d6b8e',10);rr(c,152,-286,976,946,4,'#0a0f1e');poly(c,[[152,-286],[1128,-286],[1128,150],[152,260]],C);poly(c,[[152,-286],[1128,-286],[1128,150],[152,260]],'rgba(0,0,0,.18)')},{box:[112,-326,1056,1026],k:.8})),
  G(t=>({o:t<HIT?0:t<HIT+.3?(Math.floor(t*22)%2?.45:1):1}),[shirt(640,-30,1.12),face(640,-30,360),SAY(...['오늘의 MOM','MAN OF THE MATCH'].map((s,i)=>S(art('ot'+i,c=>tx(c,s,640,296,P(i?48:56),'#ffe08a'),{box:[340,256,600,80]})))),T('name',640,384,84,WH,null,{w:900}),T('stats',640,464,46,'#dfe5f2',null,{w:900}),RATE(640,574,150,'#ffe08a')])],{f:'half'}),
 CAM(1,0,0,[persons(24,0,{y:690,leave:O}),persons(24,1,{y:690,leave:O})],640,690,[1.7,200,330])])});

// ---- moments ----
const say2=(ko,en,cx,cy,mw,mh,c,a,o={})=>KE(ko,en,(w,l)=>LET(w,BH,cx,cy,mw,mh,o.gap??2,typeof c==='string'?[{f:c}]:c,o.pose||((i,t)=>slam(t,a+i*(w.length>6?.03:.07))),{id:(o.id||'s')+l}));

/* 해트트릭: the match ball, signed by everybody */
scene('hat',{dur:4.6},O=>{const HIT=.55;return G(ends(O),[VG(0,0,W,H,['#1f5a43','#123a2b','#0a2018'],null,{full:1}),
 PUT(1.45,640,330,640,330,GLOW(640,330,430,'#8fffc8',t=>({o:.28*seg(t,.2,.4)})),S(art('sh',c=>{c.beginPath();c.ellipse(640,566,240,26,0,0,TAU);c.fillStyle='rgba(0,0,0,.35)';c.fill()},{box:[398,538,484,56],k:.8}),t=>show(t,HIT-.1,.15)),
  G(t=>{const h=t-HIT;return h<0?{y:-760*(1-inn(seg(t,.1,HIT-.1))),r:-1.4*(1-seg(t,.1,HIT-.1))}:{y:-Math.abs(Math.sin(h*8))*70*Math.exp(-h*4)}},[S(art('b',c=>ball(c,640,330,216),{box:[420,110,440,440]})),
   ...[[532,226,-.24,'최고다!','GREAT!'],[748,252,.2,'축하해','WELL DONE'],[556,440,-.14,'한 골 더!','ONE MORE!'],[738,428,.17,'3골!','3 GOALS!']].map(([x,y,r,ko,en],i)=>SAY(...[ko,en].map((s,l)=>S(art('sg'+i+l,c=>at(c,x,y,r,1,()=>tx(c,s,0,0,l?`400 44px Anton`:DK(66),'#d8232a','center',WH,13)),{box:[x-130,y-60,260,120]}),t=>({...show(t,HIT+.35+i*.18,.12),s:lerp(1.3,1,seg(t,HIT+.35+i*.18,.15))}),{pv:[x,y]}))))],{pv:[640,330]})),
 CAM(1,0,0,[SAY(...[['해트','트릭'],['HAT','TRICK']].map((w,l)=>w.map((s,i)=>PUT(1.35,[205,1075][i],330,[330,950][i],-20,LET(s,BH,[205,1075][i],330,330,even(w,330,170),2,EDGE(K,WH,16),(k,t)=>slam(t,HIT+.15+i*.16+k*.06),{id:'h'+l+i})))))]),
 PUT(1.45,640,640,640,770,G(t=>rise(t,1.15,.35,120),[plate('st',640,642,860,88,16,K,'#ffd257',5),T('note',640,642,46,WH,null,{w:820})]))])});

/* 홈 무패 요새: the gate shuts, the count hangs over it */
scene('fort',{dur:4.6,foot:1},O=>{const HIT=.75,j=t=>{const h=t-HIT;return h>0?Math.sin(h*40)*9*Math.exp(-h*6):0};return G(ends(O),[VG(0,0,W,H,['#ffb873','#e07a5c','#7d3a4b'],null,{full:1}),S(art('sun',c=>circ(c,0,0,84,'#ffe6b0'),{box:[-86,-86,172,172],k:1}),t=>({y:lerp(120,0,out(seg(t,0,.8)))}),{x:1050,y:60}),
 PUT(1.3,640,600,640,830,V('hill',[-200,370,1412,600],()=>PA('M-200 470L40 420L180 390L360 450L620 380L1012 450L1212 420V970H-200Z','#4a2a3a')),G(t=>({x:j(t)}),[
  V('wall',[150,90,712,410],()=>RR(236,246,540,254,0,'#77727f','#1f1c28',7)+N(9,i=>RR(236+i*62,214,40,36,0,'#77727f','#1f1c28',6))+[170,722].map(x=>RR(x,150,120,350,0,'#8d8798','#1f1c28',7)+N(3,i=>RR(x-4+i*46,118,34,36,0,'#8d8798','#1f1c28',6))+RR(x+48,220,24,50,12,'#1f1c28')).join('')+N(34,i=>RR(250+q(i)*484,262+(q(i+9)*9|0)*24,38,15,2,'#625d6e')),t=>rise(t,0,.4,380)),
  ...[214,766].map((x,i)=>V('fl'+i,[x-10,10,120,120],(C)=>PA(`M${x+16} 118V22`,'','#1f1c28',8)+PA(`M${x+20} 24Q${x+50} 14 ${x+92} 34L${x+76} 52L${x+92} 74Q${x+50} 62 ${x+20} 72Z`,C,'#1f1c28',5),t=>({...rise(t,.35,.35,150),k:Math.sin(t*6+i)*.06}),{pv:[x+16,70]})),
  CUT(X(430),Y(330),X(152),Y(170)+8,null,[V('gate',[430,320,152,190],()=>PA('M440 506V400C440 340 572 340 572 400V506Z','#5a3a22','#1f1c28',7)+N(3,i=>PA(`M${472+i*34} 350V500`,'','#2f1d10',6))+PA('M444 420H568M444 470H568','','#1f1c28',7),t=>({y:lerp(-260,0,inn(seg(t,HIT-.3,.3)))}))])])),
 PUT(1.2,640,235,640,45,say2('홈 무패','UNBEATEN AT HOME',640,196,620,118,EDGE('#1f1c28',WH,18),HIT)),
 PUT(1.55,640,380,640,470,G(t=>pops(t,HIT+.3,.36,2),[NUM('n',640,380,220,'#ffe08a',null,{st:'ft',step:60,draw:(c,i)=>tx(c,String(i),0,0,P(100),'#ffe08a','center','#1f1c28',13),box:[-44,-54,88,108]})],{pv:[640,380]})),
 PUT(1.3,640,632,640,800,G(t=>rise(t,1.2,.35,120),[plate('sc',640,642,560,108,54,'#1f1c28',WH,5),OURS(640,644,84,WH,'fo')]))])});

/* 징크스 탈출: the chain tightens and breaks */
scene('jinx',{dur:4.6},O=>{const HIT=.8,off=t=>t>HIT?1:0;
 const link=(x,y,r)=>g(`translate(${x} ${y}) rotate(${r})`,'<rect x="-46" y="-24" width="92" height="48" rx="24" fill="none" stroke="#1b2028" stroke-width="24"/><rect x="-46" y="-24" width="92" height="48" rx="24" fill="none" stroke="#a3aebd" stroke-width="14"/>');
 return G(ends(O),[VG(0,0,W,H,['#f4f6f9','#dfe5ed','#c3cdd9'],null,{full:1}),RAYS(640,350,20,WH,t=>({s:1.2,r:t*.08,o:.85*seg(t,HIT,.15)})),
 CAM(1.05,0,0,[...[[-1,[[-70,236,10],[10,250,10],[90,264,10],[170,280,12],[250,298,12],[330,314,10]]],[1,[[1082,236,-10],[1002,250,-10],[922,264,-10],[842,280,-12],[762,298,-12],[682,314,-10]]]].map(([m,L],i)=>V('ch'+i,m<0?[-130,190,530,190]:[612,190,530,190],()=>L.map(l=>link(...l)).join(''),t=>{const h=t-HIT;return h<0?{x:m*-60*(1-seg(t,0,.3))+Math.sin(t*60)*4*seg(t,.3,.4),o:seg(t,0,.2)}:{x:m*(60*out(seg(h,0,.2))),y:h*h*380,r:m*h*.35}},{pv:[506,300]})),
  V('mid',[340,266,332,116],()=>link(418,324,6)+link(506,328,0)+link(594,324,-6),t=>({x:Math.sin(t*60)*4*seg(t,.3,.4),o:seg(t,0,.2)*(1-off(t))})),
  ...[...Array(12)].map((_,i)=>S(art('bit'+i%3,c=>poly(c,[[[0,0],[30,8],[10,30]],[[0,10],[26,0],[32,24],[8,32]],[[4,0],[34,14],[0,26]]][i%3],'#8b96a6','#1b2028',3),{box:[-3,-3,40,40]}),t=>{const h=t-HIT,a=i/12*TAU;return h<0?{o:0}:{x:Math.cos(a)*(520+rnd(i)*380)*h,y:Math.sin(a)*(360+rnd(i+4)*200)*h+h*h*520,r:h*(4+i),o:1-seg(h,.7,.3)}},{x:620,y:390}))],640,360,[1.1,0,-40]),
 CAM(1.2,0,-34,[G(t=>slam(t,HIT),[V('pl',[270,130,480,280],(C)=>PL('300,190 720,150 746,350 280,396',C,'#1b2028',9)),G(()=>({r:-.085}),[say2('징크스 탈출','JINX BROKEN',645,346,470,122,WH,HIT+.05,{pose:()=>({})})],{pv:[645,346]})],{pv:[640,346]})],640,346,[1.42,0,-60]),
 PUT(1.55,640,560,640,680,T('note',640,558,54,'#1b2028',t=>rise(t,1.15,.35,50),{w:900})),PUT(1.45,640,650,640,830,G(t=>rise(t,1.35,.35,60),OURS(640,650,78,'#1b2028','jx')))])});

/* 원정 승리 열차: the train home, everybody at the windows */
scene('train',{dur:4.8,foot:1},O=>{const x=t=>lerp(-1500,0,1-Math.pow(1-seg(t,.05,1.05),3))+inn(O(t))*1600,hum=t=>Math.sin(t*20)*1.6;return G(ends(O),[VG(0,0,W,H,['#ffd29b','#ffb08a','#ee7f6b'],null,{full:1}),
 PUT(1.4,640,620,640,850,S(art('sun',c=>circ(c,0,0,90,'#fff0c9'),{box:[-92,-92,184,184],k:1}),null,{x:930,y:150}),V('hills',[-200,280,1412,320],()=>PA('M-200 410C160 300 300 340 440 380S760 280 1212 360V600H-200Z','#8a5468')+PA('M-200 440C200 390 420 430 620 420S900 390 1212 420V600H-200Z','#573a4d'),t=>({x:-t*7})),R(-300,Y(494),W+600,400,'#2c2330'),V('rail',[-100,486,1212,30],()=>N(20,i=>RR(-100+i*62,498,34,14,0,'#7a5a48'))+RR(-100,488,1212,9,0,'#c9ced8')),
  G(t=>({x:x(t),y:hum(t)}),[V('tr',[-260,276,1200,230],(C)=>g('translate(0 26)',PA('M-250 260H700C800 260 880 330 924 420C930 440 920 452 900 452H-250Z','#f6f3ec','#1c1826',7)+PA('M-250 372H900L924 420C930 440 920 452 900 452H-250Z',C,'#1c1826',5)+PA('M716 284C780 290 826 330 850 366H716Z','#9fd4ee','#1c1826',5)+N(7,i=>RR(-244+i*132,290,104,62,10,'#ffe9b8','#1c1826',5)))),
   ...[...Array(7)].map((_,i)=>{const a=-192+i*132;return CUT(X(a-49),Y(319),98*Z,56*Z,null,[V('f'+i,[a-52,312,104,70],(C,D)=>PA(`M${a-22} 364L${a-34} 328M${a+22} 364L${a+34} 328`,'',SK[i%3],9)+PA(`M${a-26} 382q0-24 26-24t26 24Z`,i%2?C:D)+CI(a,344,18,SK[i%3])+PA(`M${a-18} 341a18 18 0 0 1 36 0q-18-8-36 0Z`,['#2b1a10','#141414','#6b3f1d'][i%3]),t=>({y:4-Math.abs(Math.sin(t*7+i*1.7))*9}))])}),
   ...[...Array(8)].map((_,i)=>{const a=-200+i*138;return V('w'+i,[a-28,460,56,56],()=>CI(a,488,22,'#1c1826','#7d8595',6)+PA(`M${a-14} 488H${a+14}M${a} 474V502`,'','#7d8595',4),t=>({r:x(t)/30}),{pv:[a,488]})})])),
 PUT(1.45,400,150,640,-10,say2('원정 승리!','AWAY WIN!',400,150,660,170,EDGE('#1c1826',WH,20),.75)),
 PUT(1.2,1030,150,640,320,G(t=>pops(t,1.15,.32,1.5),[plate('sc',1030,150,400,104,52,'#1c1826',WH,5),OURS(1030,152,72,WH,'tn')],{pv:[1030,150]})),
 PUT(1.4,400,290,640,170,SAY(...[['원정 응원단과 함께 집으로',38],['HOME WITH THE AWAY FANS',34]].map(([s,z],i)=>S(art('hm'+i,c=>{rr(c,130,258,540,66,33,'#1c1826');tx(c,s,400,292,P(z),'#ffe9b8')},{box:[128,256,544,70]}),t=>rise(t,1.25,.35,40)))))])});
});
