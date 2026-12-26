// The win, title and save scenes of 잉글랜드 중계 (isle), 유럽 대항전 중계 (nova) and 축구 게임 카드 (fcut); dev/castart.js has their shapes.
// A win tells it from our side: u is always us, o the other side. The wide window (x -48 to 1328) is the shape they are laid out for.
const FG=s=>`900 ${s}px Figtree, P`,MO=s=>`900 ${s}px Montserrat, P`,HI=s=>`700 ${s}px Hind, P`,AN=s=>`400 ${s}px Anton`,FN=(w,f)=>/[가-힣]/.test(w)?P:f;
MAKERS.push(()=>{
const{box,shard,shards,crown,PV,LIME,PO,lights,outline,deep,starball,stage,navy,gold,star5,trophy}=CAST,X0=-52,XW=1384;
// A drawing of its own size; k is low because these grounds are soft.
const pic=(id,x,y,w,h,pose,draw,k=1,o={})=>S(art(id,draw,{box:[x,y,w,h],k}),pose,o);
const say=(id,ko,en,x,y,fs,c,pose,al='center',o={})=>[[ko,'!en'],[en,'en']].map(([s,f],i)=>S(art('say'+id+i,q=>tx(q,s,al==='center'?0:al==='left'?-230:230,0,`800 ${fs}px P`,c,al),{box:[-240,-fs*.75,480,fs*1.5]}),pose,{x:x-(al==='center'?240:al==='left'?10:470),y:y-fs*.75,f}));
const up=(a,d=.4,y=60)=>t=>rise(t,a,d,y),sh=(a,d=.25)=>t=>show(t,a,d);
const conf=(n,cols,h,seed)=>x=>{for(let i=0;i<n;i++){x.save();x.translate(X0+rnd(i*3+seed)*XW,rnd(i*7+seed)*h);x.rotate(rnd(i+seed)*6);x.fillStyle=cols[i%cols.length];x.fillRect(-8,-4,16,8+rnd(i)*5);x.restore()}};
const cup=(X,Y,h,silver,base,pose)=>[TRO(X,Y-h/2,h,pose,{f:'tro'}),S(art('cup',(x,C)=>trophy(x,silver,C,base),{box:[-108,-240,216,242],k:h/240*1.1}),pose,{x:X-h*.45,y:Y-h,w:h*.9,h:h*242/240,f:'!tro'})];
// The competition's own logo from the user's FM graphics, or our drawn mark.
const mark=(X,Y,d,pose,own,plate)=>G(pose,[S(art('mk',x=>own(x),{box:[-60,-64,120,128],k:d/100*1.3}),null,{x:X-d*.6,y:Y-d*.64,w:d*1.2,h:d*1.28,f:'!logo'}),G(null,[plate&&S(art('mkp',x=>circ(x,0,0,58,plate),{box:[-60,-60,120,120],k:1.6}),null,{x:X-d*.66,y:Y-d*.66,w:d*1.32,h:d*1.32}),CR('l',X,Y,d*.86)],{f:'logo'})],{pv:[X,Y]});
const dash=(X,Y,w,h,c,pose)=>S(art('dash'+c,x=>rr(x,0,0,60,18,4,c),{box:[0,0,60,18]}),pose,{x:X-w/2,y:Y-h/2,w,h});

/* ---- 잉글랜드 중계 ---- */
const em=x=>crown(x,0,0,100),half=(id,x,w,c,r,a,dir)=>REV(x,0,w,H,a,.5,pic(id,x,0,w,H,null,(q,C,D)=>{q.save();q.beginPath();q.roundRect(x,0,w,H,r);q.clip();q.fillStyle=c(C,D);q.fillRect(x,0,w,H);shard(q,x-w*.12,-60,5.4,'#fff',.1);shard(q,x+w*.32,-240,6.2,'#fff',.08);shard(q,x+w*.6,150,5.4,'#fff',.07);q.restore()},.7),dir);
scene('islew',{dur:4},O=>G(ends(O),[R(0,0,W,H,'D',sh(0,.15),{full:1}),PUT(1.56,640,360,640,360,half('ir',640,692,(C,D)=>D,0,0,-1),half('il',X0,692,C=>C,[0,34,0,0],0,1)),
 PUT(1.05,345,175,320,10,WINS((w,l,f)=>LET(w,FN(w,FG),345,175,/THR/.test(w)?560:520,220,-7,[{f:'#fff'}],(i,t)=>rise(t,.3+i*.08,.45,110),{id:'iw'+l,f}))),
 PUT(1.2,925,470,960,400,DIG('u',800,470,270,'#fff',FG,up(.45,.45,120),'f',66),dash(925,478,74,40,'#fff',up(.5,.45,120)),DIG('o',1050,470,270,'#fff',FG,up(.55,.45,120),'f',66)),
 PUT(1.7,146,520,320,390,CR('u',146,520,186,t=>pops(t,.5,.4))),PUT(1.25,1136,170,960,20,CR('o',1136,170,186,t=>pops(t,.6,.4))),PUT(1.1,628,414,636,190,mark(628,414,126,t=>pops(t,.4,.4),em,'#fff')),
 PUT(1.3,268,460,150,650,[0,1,2].map(i=>T('g'+i,268,460+i*52,34,'#fff',sh(.85+i*.08),{al:'l',w:300}))),PUT(1.3,772,120,790,650,[0,1,2].map(i=>T('o'+i,772,120+i*52,34,'#fff',sh(.85+i*.08),{al:'l',w:270}))),
 G(null,[REV(666,634,566,60,1.05,.4,[pic('mom',666,634,566,60,null,x=>{box(x,666,634,566,60,0,'#fff');x.fillStyle=PO(x,1108,634,124,60);x.fillRect(1108,634,124,60)})]),say('m','최우수 선수','MAN OF THE MATCH',684,665,25,PV,sh(1.25),'left'),T('mom',1088,664,29,PV,sh(1.3),{al:'r',w:200}),T('rate',1170,664,40,'#fff',sh(1.35),{w:110})],{f:'mom'})]));
scene('islec',{dur:6.4},O=>G(ends(O),[R(0,0,W,H,'#10cbb4',sh(0,.15),{full:1}),pic('grc',690,0,642,H,sh(0,.3),x=>{x.fillStyle=CAST.lg(x,690,0,1332,H,['#0bd36b','#0fcfa0','#12c4dc']);x.fillRect(690,0,642,H);x.save();x.beginPath();x.rect(690,0,642,H);x.clip();shard(x,772,-120,4.6,'#12c4dc',.75);shard(x,992,150,5,'#0bd36b',.55);x.restore()},.6),
 half('il',X0,794,C=>C,[0,40,40,0],0,1),pic('conf',X0,0,XW,H,t=>({o:seg(t,.9,.4),y:-40+t*10}),x=>{x.save();x.beginPath();x.rect(750,0,600,H);x.clip();conf(110,['#fff',LIME,PV,'#4a86ff'],H,6)(x);x.restore()},1),
 CUPS((w,l,f)=>LET(w,FN(w,FG),345,210,640,260,-8,[{f:'#fff'}],(i,t)=>rise(t,.4+i*(w.length>4?.04:.14),.55,120),{id:'ic'+l,f})),
 cup(1036,664,590,1,PV,t=>rise(t,.25,.8,90)),CR('u',100,540,146,t=>pops(t,.7,.5)),T('club',204,520,58,'#fff',sh(.9,.4),{al:'l',w:470}),T('comp',204,588,33,'#fff',sh(1,.4),{al:'l',w:290}),T('year',648,588,33,'#fff',sh(1.1,.4),{al:'r',w:140}),mark(742,606,122,t=>pops(t,.8,.5),em,'#fff')]));
scene('isles',{dur:2.6},O=>G(ends(O),[R(0,0,W,H,'C',sh(0,.15),{full:1}),half('il',X0,820,C=>C,0,0,1),REV(770,0,562,H,.3,.4,pic('po',770,0,562,H,null,x=>{x.save();x.beginPath();x.roundRect(770,0,562,H,[0,0,0,0]);x.clip();x.fillStyle=PO(x,770,0,562,H);x.fillRect(770,0,562,H);shard(x,760,-40,5.6,'#fff',.12);x.restore()},.6),-1),
 PEN((w,l,f)=>LET(w,FN(w,FG),390,360,660,280,-8,[{f:'#fff'}],(i,t)=>rise(t,.15+i*.06,.4,100),{id:'is'+l,f})),
 G(t=>rise(t,.25,.45,160),[CR('p',1050,410,620)],{f:'face'}),S(art('b',x=>ball(x,0,0,170),{box:[-180,-180,360,360]}),t=>{const q=out(seg(t,.2,.45));return{x:lerp(500,0,q),y:lerp(-260,0,q),r:(1-q)*5,o:q>0?1:0}},{x:870,y:180,f:'!face'}),mark(790,560,170,t=>pops(t,.5,.3),em)]));
// comp-sets-v1: the MOM scenes of the two older sets, for match days of the 대회 큰 세트. In the 6 : 4 window the player stands above his figures.
const stat3=(x0,dx,yk,yv,fk,fv,ck,cv,a)=>[0,1,2].map(i=>[T('v'+i,x0+i*dx,yv,fv,cv,sh(a+i*.08),{w:dx-14}),T('k'+i,x0+i*dx,yk,fk,ck,sh(a+i*.08),{w:dx-10})]);
const him=(z,x,y,d,X,Y,cx=x)=>PUT(z,x,y,X,Y,G(t=>rise(t,.2,.5,140),[CR('p',x,y,d)],{f:'face'}),G(t=>rise(t,.2,.5,140),[CR('u',cx,y-20,d*.62)],{f:'!face'}));
scene('islem',{dur:4},O=>G(ends(O),[R(0,0,W,H,LIME,sh(0,.15),{full:1}),PUT(2.05,640,360,640,360,pic('lm',X0,0,XW,H,sh(0,.25),x=>{x.fillStyle=LIME;x.fillRect(X0,0,XW,H);shard(x,-90,120,5.4,'#8fa000',.22);shard(x,250,-180,6.2,'#8fa000',.16);shard(x,420,260,5,'#8fa000',.2)},.6)),
 him(1.1,330,400,640,440,35),PUT(1.75,998,360,640,960,half('ir',664,668,C=>C,[44,0,0,0],.05,-1)),
 PUT(1.9,972,231,640,700,REV(712,62,520,338,.4,.45,[pic('cd',712,62,520,338,null,x=>{x.save();x.beginPath();x.roundRect(712,62,520,338,[0,0,44,0]);x.clip();x.fillStyle='#fff';x.fillRect(712,62,520,338);x.fillStyle=PV;x.fillRect(712,62,520,104);x.restore()},1)]),
  LET('MOM',FG,838,114,190,56,-2,[{f:'#fff'}],(i,t)=>show(t,.6+i*.05,.25),{id:'im'}),say('b','최우수 선수','BEST PLAYER',1206,116,27,'#fff',sh(.75),'right'),
  T('last',744,220,66,PV,sh(.75),{al:'l',w:460}),stat3(806,166,290,346,25,54,'#5c3a62',PV,.9)),
 PUT(1.15,1056,512,985,-215,REV(880,432,352,160,.7,.4,[pic('po',880,432,352,160,null,x=>{x.save();x.beginPath();x.roundRect(880,432,352,160,[0,0,44,0]);x.clip();x.fillStyle=CAST.lg(x,1126,432,986,592,['#ff8a3c','#ff4f6d','#c93bd8']);x.fillRect(880,432,352,160);x.restore()},1)]),
  say('r','평점','RATING',950,514,29,PV,sh(1)),T('rate',1108,512,96,PV,sh(1),{w:220})),
 PUT(1.3,790,520,985,70,mark(790,520,126,t=>pops(t,.85,.4),em,'#fff')),G(null,[T('comp',1232,652,30,'#fff',sh(1.1),{al:'r',w:520})],{f:'!half'})]));

/* ---- 유럽 대항전 중계 ---- */
const NV='#04033f',TE='#4fe0e8',sky=(id,draw)=>[R(0,0,W,H,NV,sh(0,.15),{full:1}),pic(id,X0,0,XW,H,sh(0,.4),x=>{const g=x.createRadialGradient(0,0,0,0,0,1);[[0,'#0a0a86'],[.5,'#06045e'],[1,'#03023a']].forEach(q=>g.addColorStop(...q));x.save();x.beginPath();x.rect(X0,0,XW,H);x.clip();x.save();x.translate(640,330);x.scale(960,650);x.fillStyle=g;x.fillRect(-1,-1,2,2);x.restore();draw(x);x.restore()},.85)];
const three=x=>{lights(x,1262,60,430,14,17,3);lights(x,-68,760,430,-24,17,3);lights(x,742,1010,400,4,17,3)},sb=x=>{x.fillStyle='#fff';x.fill(star5(0,4,50,0,.16,.52))};
scene('novaw',{dur:4},O=>G(ends(O),[PUT(1.56,640,360,640,360,sky('nw',three)),PUT(1.65,640,112,640,10,WINS((w,l,f)=>LET(w,FN(w,HI),640,112,700,138,-3,[{f:'#fff'}],(i,t)=>rise(t,.25+i*.08,.5,70),{id:'nw'+l,f}))),PUT(1.2,640,366,640,370,
 REV(140,214,1000,304,.45,.6,pic('p1',140,214,1000,304,null,x=>deep(x,140,214,1000,304,()=>outline(x,400,280,420,12),5))),
 CR('u',265,338,150,t=>pops(t,.75,.35)),CR('o',1015,338,150,t=>pops(t,.8,.35)),DIG('u',540,344,182,'#fff',AN,up(.7,.35,50),'a',52),DIG('o',740,344,182,'#fff',AN,up(.8,.35,50),'a',52),dash(640,348,50,20,'#fff',sh(.85)),
 T('us',265,456,34,'#fff',sh(.95),{w:240}),T('op',1015,456,34,'#fff',sh(1),{w:240}),T('goals',640,488,25,'#dfe4ff',sh(1.05),{w:500})),
 PUT(1.2,640,595,640,700,G(null,[REV(140,532,1000,126,.85,.5,pic('p2',140,532,1000,126,null,x=>deep(x,140,532,1000,126,()=>{x.fillStyle='#2f45e0';x.fillRect(473,556,2,80);x.fillRect(806,556,2,80)}))),
  [0,1,2].map(i=>[T('x'+i+'h',197+i*333,597,46,'#fff',sh(1.1+i*.06),{w:110}),T('x'+i,306+i*333,598,24,'#dfe4ff',sh(1.1+i*.06),{w:88}),T('x'+i+'a',416+i*333,597,46,'#fff',sh(1.1+i*.06),{w:110})])],{f:'x0'}))]));
scene('novac',{dur:6.4},O=>G(ends(O),[sky('nc',x=>{const p=star5(640,330,520,0,.05,.5);x.fillStyle='rgba(30,60,240,.38)';x.fill(p);const g=CAST.lg(x,200,-100,1100,800,['#ff8a5a','#ffe04a','#3dffa8','#30c8ff','#5a6bff','#e05aff']);x.strokeStyle=g;x.globalAlpha=.25;x.lineWidth=10;x.stroke(p);x.globalAlpha=1;x.lineWidth=3.5;x.stroke(p);lights(x,1392,-40,430,14,17,3);lights(x,-108,800,430,-24,17,3)}),
 pic('conf',X0,0,XW,540,t=>({o:seg(t,1,.4),y:-40+t*10}),conf(70,['#fff','#ff3f8e','#ffce54','#8dff7a','#45ffd2'],540,4)),
 SAY([['우','승','!up'],['승','격','up']].map(([a,b,f])=>[LET(a,P,175,300,300,250,0,[{f:'#fff'}],(i,t)=>show(t,.7,.7),{id:'ncA',f}),LET(b,P,1105,300,300,250,0,[{f:'#fff'}],(i,t)=>show(t,.7,.7),{id:'ncB',f})]),
  [['CHAMPIONS','!up'],['PROMOTED','up']].map(([w,f])=>LET(w,HI,640,474,1100,96,4,[{f:'#fff'}],(i,t)=>show(t,.7+i*.04,.5),{id:'ncE',f}))),
 G(null,cup(640,530,486,1,'#0b0d3c',t=>rise(t,.2,.9,80)),{f:'!en'}),G(null,cup(640,404,384,1,'#0b0d3c',t=>rise(t,.2,.9,80)),{f:'en'}),
 REV(340,552,600,136,1,.5,pic('p1',340,552,600,136,null,x=>deep(x,340,552,600,136))),CR('u',412,622,94,sh(1.2,.3)),T('club',480,598,44,'#fff',sh(1.25,.3),{al:'l',w:330}),T('comp',480,650,27,TE,sh(1.35,.3),{al:'l',w:330}),mark(872,622,84,sh(1.4,.3),sb,'#fff')]));
scene('novas',{dur:2.6},O=>G(ends(O),[R(0,0,W,H,NV,sh(0,.12),{full:1}),pic('ns',X0,0,XW,H,sh(0,.3),x=>deep(x,X0,0,XW,H,()=>{outline(x,360,500,560,10);lights(x,1240,120,760,12,30,5)},16),.8),
 PEN((w,l,f)=>LET(w,FN(w,HI),385,360,660,280,-4,[{f:'#fff'}],(i,t)=>rise(t,.2+i*.07,.45,90),{id:'ns'+l,f})),
 G(t=>rise(t,.25,.45,140),[CR('p',1000,406,628)],{f:'face'}),S(art('b',x=>{x.fillStyle='#fff';x.fill(star5(0,15,190,0,.16,.52))},{box:[-196,-196,392,392]}),t=>{const q=out(seg(t,.2,.5));return{x:lerp(420,0,q),r:(1-q)*3,o:q>0?1:0}},{x:790,y:164,f:'!face'})]));
scene('novam',{dur:4},O=>G(ends(O),[PUT(2.05,640,360,640,360,sky('nm',x=>{outline(x,660,380,560,0);lights(x,1206,520,430,14,17,3)})),PUT(1.2,640,5,640,-367,REV(X0,0,XW,10,.1,.6,[pic('rb',X0,0,XW,10,null,x=>{x.fillStyle=CAST.lg(x,X0,0,1332,0,CAST.RB);x.fillRect(X0,0,XW,10)},.5)])),
 him(1.35,650,410,620,665,430),
 PUT(1.5,220,210,358,-105,LET('MOM',AN,200,140,280,130,3,[{f:'#fff'}],(i,t)=>rise(t,.35+i*.08,.45,70),{id:'nm'}),T('last',60,262,62,'#fff',sh(.75),{al:'l',w:330}),say('b','최우수 선수','BEST PLAYER',60,326,29,TE,sh(.85),'left')),
 PUT(1.35,1089,206,985,-140,REV(962,78,254,256,.55,.45,[pic('wh',962,78,254,256,null,x=>{x.fillStyle='#fff';x.fillRect(962,78,254,256)},.3)]),T('rate',1089,186,124,NV,sh(.9),{w:236}),say('r','평점','RATING',1089,288,30,NV,sh(.95))),
 PUT(2.3,1013,540,640,876,REV(810,462,406,156,.75,.45,[pic('st',810,462,406,156,null,x=>deep(x,810,462,406,156,()=>{x.fillStyle='#2f45e0';x.fillRect(944,488,2,104);x.fillRect(1080,488,2,104)}))]),stat3(878,135,582,526,25,58,'#dfe4ff','#fff',1)),
 PUT(1.3,112,618,185,570,mark(112,618,92,t=>pops(t,.9,.4),sb,'#fff')),G(null,[T('comp',176,618,30,'#fff',sh(1.1),{al:'l',w:270})],{f:'!half'})]));

/* ---- 축구 게임 카드 ---- */
const GN='#1fe06a',flip=(a,d=.6)=>t=>{const q=seg(t,a,d);return{sx:q<=0?.01:Math.max(.02,Math.abs(Math.cos((1-out(q))*Math.PI*1.5))),o:q>0?1:0}};
scene('fcutw',{dur:4},O=>{const card=(n,X,Y,w,a,g)=>G(flip(a),[S(art(g?'cg':'cs',x=>gold(x,0,0,100,!g),{box:[-2,-2,104,144],k:w/100*1.15}),null,{x:X-w/2-w*.02,y:Y-w*.02,w:w*1.04,h:w*1.44}),CR(n,X+w*(g?.13:.16),Y+w*(g?.57:.625),w*(g?.68:.57))],{pv:[X,Y],f:n==='p'?'mom':'n'+n});
 return G(ends(O),[R(0,0,W,H,'#0d1a14',sh(0,.12),{full:1}),PUT(1.56,897,400,640,425,pic('fw',X0,0,XW,H,sh(0,.3),x=>{x.fillStyle=CAST.lg(x,0,0,0,H,[[0,'#120f22'],[.3,'#17301f'],[1,'#0c1f14']]);x.fillRect(X0,0,XW,H);poly(x,[[512,90],[1282,90],[1452,720],[332,720]],'#1b4a2a');for(let i=0;i<4;i++)poly(x,[[502-i*46,120+i*158],[1282+i*42,120+i*158],[1304+i*42,190+i*158],[482-i*46,190+i*158]],'rgba(32,87,51,.7)');x.strokeStyle='rgba(207,238,221,.5)';x.lineWidth=3;poly(x,[[512,90],[1282,90],[1452,720],[332,720]],null,'rgba(207,238,221,.5)',3);line(x,[[742,90],[724,180],[1070,180],[1052,90]],'rgba(207,238,221,.5)',3);x.beginPath();x.ellipse(897,640,200,66,0,0,TAU);x.stroke()},.7)),
 PUT(1.4,200,150,330,-30,WINS((w,l,f)=>LET(w,FN(w,MO),200,150,400,190,-6,[{f:'#fff'}],(i,t)=>rise(t,.2+i*.08,.45,90),{id:'fw'+l,f}))),
 PUT(1.35,224,382,930,-45,G(sh(.5,.35),[pic('hud',8,296,432,172,null,x=>{box(x,8,296,86,172,0,GN);x.save();x.translate(51,382);x.scale(1.05,1.05);x.fillStyle='#07150c';x.fill(new Path2D('M-28-34H28V6Q28 20 0 34-28 20-28 6z'));circ(x,0,-6,13,GN);x.restore();box(x,100,296,340,120,0,'#f7f8f7');box(x,100,420,200,48,0,'#0b0e0c')}),T('us',116,328,32,'#0b0e0c',null,{al:'l',w:190}),T('op',116,384,32,'#0b0e0c',null,{al:'l',w:190}),CR('u',340,328,42),CR('o',340,384,42),DIG('u',402,329,50,'#0b0e0c',MO,null,'m',66),DIG('o',402,385,50,'#0b0e0c',MO,null,'m',66),say('f','경기 종료','FULL TIME',116,445,25,'#fff',null,'left')]),
 T('goals',8,505,25,'#fff',sh(.8),{al:'l',w:430})),
 PUT(1.35,222,618,640,805,[['pt','승점','POINTS'],['rk','순위','PLACE'],['rn','연승','WINS']].map(([v,k,e],i)=>G(t=>rise(t,.9+i*.1,.35,40),[S(art('tile',x=>{box(x,0,0,136,116,0,'#13141c');x.strokeStyle='#1f6f74';x.lineWidth=3;x.strokeRect(1.5,1.5,133,113)},{box:[0,0,136,116]}),null,{x:8+i*146,y:560}),say('t'+i,k,e,22+i*146,587,22,'#c2c9d8',null,'left'),T(v,22+i*146,638,42,'#fff',null,{al:'l',w:110})],{f:v}))),
 PUT(1.25,892,330,640,430,card('q',622,216,224,.75,0),T('nq',622,440,24,'#12161b',sh(1.25),{w:190,f:'nq'}),T('rq',566,262,40,'#12161b',sh(1.25),{w:90,f:'nq'}),
 card('r',1160,216,224,.9,0),T('nr',1160,440,24,'#12161b',sh(1.4),{w:190,f:'nr'}),T('rr',1104,262,40,'#12161b',sh(1.4),{w:90,f:'nr'}),
 card('p',897,106,310,.45,1),T('rate',832,170,62,'#15110a',sh(1),{w:120,f:'mom'}),T('mom',897,414,34,'#15110a',sh(1),{w:260,f:'mom'}),T('stats',897,462,24,'#15110a',sh(1.05),{w:262,f:'mom'}),
 G(t=>pops(t,.6,.45),[S(art('cg0',x=>gold(x,0,0,100),{box:[-2,-2,104,144],k:3.4}),null,{x:742-6,y:106-6,w:322,h:446}),CR('u',897,250,190),T('us',897,440,38,'#15110a',null,{w:260})],{pv:[897,320],f:'!mom'}),
 G(t=>show(t,1.1,.3),[pic('aim',716,84,362,500,null,x=>{for(const[a,b,c,d]of[[1,1,720,88],[-1,1,1074,88],[1,-1,720,580],[-1,-1,1074,580]])line(x,[[c,d+b*42],[c,d],[c+a*42,d]],'#35f0ff',7,'butt')}),say('m','최우수 선수','MAN OF THE MATCH',897,628,32,'#35f0ff')],{f:'mom'}))])});
scene('fcutc',{dur:6.4},O=>G(ends(O),[R(0,0,W,H,'#1a1206',sh(0,.12),{full:1}),pic('st',X0,0,XW,H,sh(0,.35),x=>stage(x,X0,0,XW,H,{floor:620,tone:'gold',wall:.36,sparks:90}),.62),
 SAY([['우','승','!up'],['승','격','up']].map(([a,b,f])=>[LET(a,P,150,350,300,240,0,[{f:'#fff'}],(i,t)=>rise(t,.6,.5,90),{id:'fcA',f}),LET(b,P,1130,350,300,240,0,[{f:'#fff'}],(i,t)=>rise(t,.7,.5,90),{id:'fcB',f})]),
  [['CHAM','PIONS','!up'],['PRO','MOTED','up']].map(([a,b,f])=>[LET(a,MO,166,370,300,64,-4,[{f:'#fff'}],(i,t)=>rise(t,.6+i*.03,.5,80),{id:'fcC',f}),LET(b,MO,1114,370,300,64,-4,[{f:'#fff'}],(i,t)=>rise(t,.7+i*.03,.5,80),{id:'fcD',f})])),
 cup(640,590,560,0,'#4a300a',t=>rise(t,.2,.8,110)),pic('conf',X0,0,XW,560,t=>({o:seg(t,.9,.4),y:-40+t*10}),conf(60,['#ffe28a','#fff','#ffb43a'],560,9)),
 T('club',640,622,30,'#fff',sh(.9,.3),{w:340}),T('comp',640,682,34,'#fff',sh(1,.3),{w:520})]));
scene('fcuts',{dur:2.6},O=>G(ends(O),[R(0,0,W,H,'#12092e',sh(0,.12),{full:1}),pic('st',X0,0,XW,H,sh(0,.3),x=>stage(x,X0,0,XW,H,{floor:640,wall:.6,wr:.09,c:1012,pd:.15,sparks:80}),.6),
 PEN((w,l,f)=>LET(w,FN(w,MO),365,390,610,260,-8,[{f:'#fff'}],(i,t)=>rise(t,.25+i*.07,.4,90),{id:'fs'+l,f})),
 G(flip(.15,.5),[S(art('card',x=>navy(x,0,0,100,112),{box:[-1,-1,102,144],k:4.4}),null,{x:738,y:30,w:460,h:649}),CR('p',990,280,390,null,{f:'face'}),S(art('b',x=>{x.fillStyle='#fff';x.fill(star5(0,10,125,0,.16,.52))},{box:[-130,-130,260,260]}),null,{x:838,y:170,f:'!face'}),T('gk',968,592,46,'#fff',null,{w:360})],{pv:[968,360]})]));
});
