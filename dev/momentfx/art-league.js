// comp-look-v1 (jacob 12-27 '딱봐도 epl이야', '전부 이대로 만들기'): the win, title, save and MOM scenes of the 16 leagues and cups, built like their own television graphics.
// Ids: set + w, c, s or m. One plan, and per competition its colours, its figures, the way two fields meet (EDGE) and the drawing on its field (PAT). C = our club's colour.
// The logo and the trophy of the user's FM graphics come first (marks logo, tro); without them our own emblem and trophy stand in the same place.
MAKERS.push(()=>{
const{EMB,pic:svg,own}=CMP,X0=-52,XW=1384,X1=X0+XW;
const FONT={ss:['Sofia Sans Semi Condensed',900,1.2],of:['Outfit',800,.98],mo:['Montserrat',900,.9],fg:['Figtree',900,.95],b9:['Barlow Condensed',900,1.12],bs:['Big Shoulders Display',900,1.12],ao:['Antonio',700,1.04],ub:['Unbounded',800,.72],bo:['Bodoni Moda',800,1.02]};
// how two fields meet, from the top to the foot, round x: [dx, 0..1]
const EDGE={bolt:[[-58,0],[14,.47],[-34,.455],[58,1]],bar:[[0,0],[0,1]],lean:[[34,0],[-34,1]],slant:[[84,0],[-84,1]],chev:[[-34,0],[34,.5],[-34,1]],hex:[[34,0],[-34,.5],[34,1]],
 wave:[...Array(25)].map((_,i)=>[Math.sin(i/24*TAU)*30,i/24]),disc:[...Array(33)].map((_,i)=>[Math.sin(i/32*Math.PI)*92-46,i/32])};
const PAT={
 none:()=>{},
 bolt:(x,t,b)=>{x.globalAlpha=.16;x.fillStyle='#fff';for(const X of[X0+180,980])poly(x,[[X,t],[X+90,t],[X+190,(t+b)/2+20],[X+130,(t+b)/2],[X+330,b],[X+240,b],[X+90,(t+b)/2-10],[X+150,(t+b)/2+8]],'#fff')},
 star:(x,t,b)=>{x.lineWidth=2;for(let i=0;i<5;i++){x.globalAlpha=.4-i*.06;star(x,640,(t+b)/2-30,300+i*46,null,['#7fd4ff','#8fb0ff','#c9b8ff','#ff9be0','#ffe9a0'][i],3,.48)}},
 facet:(x,t,b)=>{const h=b-t;for(let i=0;i<9;i+=2){const a=X0+i*180;poly(x,[[a,t],[a+180,t],[a+180-h*.3,b],[a-h*.3,b]],'rgba(0,0,0,.1)')}},
 quarter:(x,t,b)=>{x.globalAlpha=.16;const s=230;for(let i=0;i<7;i++)for(let j=0;j*s<b-t;j++){const X=X0+i*s,Y=t+j*s,q=(i*2+j*3)%4;x.fillStyle=(i+j)%3?'#fff':'#000';x.beginPath();x.moveTo(X+(q%2)*s,Y+(q>1)*s);x.arc(X+(q%2)*s,Y+(q>1)*s,s,[0,Math.PI/2,-Math.PI/2,Math.PI][q],[Math.PI/2,Math.PI,0,-Math.PI/2][q]);x.fill()}},
 bars:(x,t,b)=>{x.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<14;i+=2)x.fillRect(X0+i*100,t,100,b-t)},
 hexa:(x,t,b)=>{x.globalAlpha=.2;for(let i=0;i<7;i++)for(let j=0;j*150<b-t+150;j++){const X=X0+i*230+(j%2)*115,Y=t+j*150;poly(x,[0,1,2,3,4,5].map(k=>[X+Math.sin(k*TAU/6)*88,Y+Math.cos(k*TAU/6)*88]),null,'#fff',5)}},
 waves:(x,t,b)=>{x.globalAlpha=.24;x.lineWidth=5;x.strokeStyle='#fff';for(let j=0;j*46<b-t+80;j++){x.beginPath();for(let i=0;i<=50;i++){const X=X0+i*XW/50,Y=t+j*46+Math.sin(i/50*9+j*.35)*26;x[i?'lineTo':'moveTo'](X,Y)}x.stroke()}},
 arch:(x,t,b)=>{x.globalAlpha=.18;for(let i=0;i<4;i++)circ(x,640,b+40,330+i*120,null,'#fff',i%2?6:26)},
 dots:(x,t,b)=>{x.fillStyle='rgba(0,0,0,.24)';for(let j=0;j*30<b-t+30;j++)for(let i=0;i<48;i++){const r=3+10*Math.abs(Math.sin(i/47*Math.PI-.0)-.35);circ(x,X0+i*30+(j%2)*15,t+j*30,r,'rgba(0,0,0,.2)')}},
 rings:(x,t,b)=>{x.globalAlpha=.22;for(let i=0;i<5;i++)circ(x,1000,(t+b)/2,150+i*110,null,'#fff',5)},
 sun:(x,t,b)=>{x.globalAlpha=.12;x.fillStyle='#fff';for(let i=0;i<24;i+=2){const a=i*TAU/24,q=(i+1)*TAU/24,m=(t+b)/2;poly(x,[[640,m],[640+Math.cos(a)*1600,m+Math.sin(a)*1600],[640+Math.cos(q)*1600,m+Math.sin(q)*1600]],'#fff')}}};
// pp paper and its words; lo the darkest ground; fd the league's field (left to right), on = words on it; mid the middle of a win and its figures; opp the other side; tr the seams
const LG={
 isle:{k:'epl',f:'ss',e:'bolt',p:'none',pp:'#f3eff7',ink:'#2a0838',soft:'#65506e',hot:'#6a1fc0',num:'#37003c',lo:'#37003c',fd:['#3a7bff','#5b4ed6','#c22f8c'],mf:['#05e3ff','#4a8bff','#7a4df0'],v:1,mid:['#6d23bd','#2a0838','#6d23bd'],dig:'#fff',opp:'#5a3a72',tr:['#fff',10],tab:'#37003c'},
 nova:{k:'ucl',f:'of',e:'chev',p:'star',pp:'#070c47',ink:'#fff',soft:'#b4c0f5',hot:'#7ff0ff',num:'#fff',lo:'#04073a',fd:['#0a1ff0','#010d93','#0a1ff0'],mid:['#0014f1','#010d93','#0014f1'],dig:'#fff',opp:'#141c62',tr:['#8fb0ff',5],tab:'#fff',ti:'#0a1172',rb:['#19e0ff','#ff1fb4','#ffe14a','#19f0ff']},
 roar:{k:'uel',f:'bs',e:'hex',p:'hexa',pp:'#161616',ink:'#fff',soft:'#c6c6c6',hot:'#ff8a3c',num:'#ff8a3c',lo:'#0b0b0b',fd:['#f2620c'],mid:['#161616','#161616'],cell:'#fff',dig:'#111',opp:'#4a4643',tr:['#ff7a1a',9],tab:'#ff7a1a',ti:'#140800'},
 road:{k:'ecl',f:'fg',e:'wave',p:'waves',pp:'#17211c',ink:'#fff',soft:'#c2ccc6',hot:'#2bea5e',num:'#2bea5e',lo:'#0c1a15',fd:['#0a6a35'],mid:['#17211c','#17211c'],cell:'#fff',dig:'#111',opp:'#41504a',tr:['#2bea5e',8],tab:'#2bea5e',ti:'#04160b'},
 liga:{k:'liga',f:'fg',e:'bar',p:'quarter',pp:'#fff',ink:'#0f0e1c',soft:'#625e6b',hot:'#cf2a23',num:'#e5352d',lo:'#0b0a1a',fd:['#ff4b44'],mid:['#fff','#fff'],dig:'#0b0a1a',opp:'#0b0a1a',tr:['#ff4b44',14],tab:'#ff4b44',ti:'#1b0a08'},
 bund:{k:'bund',f:'b9',e:'bar',p:'bars',pp:'#ececee',ink:'#141414',soft:'#58595c',hot:'#bd0010',num:'#141414',lo:'#2b2c2e',fd:['#d3010c'],mid:['#dcdcde','#dcdcde'],dig:'#141414',opp:'#55575b',tr:['#fff',10],tab:'#2b2c2e'},
 seri:{k:'seri',f:'mo',e:'slant',p:'facet',pp:'#fff',ink:'#0a1a3c',soft:'#53627f',hot:'#1a4fd0',num:'#1a4fd0',lo:'#0b2a63',fd:['#2456da'],mid:['#fff','#fff'],dig:'#0b2a63',opp:'#0b2a63',tr:['#19d5f5',14],tab:'#0b2a63'},
 facup:{k:'fa',f:'b9',e:'bar',p:'arch',pp:'#f6f7f8',ink:'#1a1416',soft:'#5d5558',hot:'#b00d27',num:'#c8102e',lo:'#7d0a1c',fd:['#c8102e'],mid:['#f1f4f5','#f1f4f5'],cell:'#d9e0e4',dig:'#1a1416',opp:'#5d5558',tr:['#c8102e',14],tab:'#c8102e'},
 lcup:{k:'lc',f:'b9',e:'lean',p:'dots',pp:'#fff',ink:'#0a1a33',soft:'#53675c',hot:'#0b6b3a',num:'#0b6b3a',lo:'#0b4a35',fd:['#0d6a3e'],mid:['#fff','#fff'],dig:'#0a1a33',opp:'#33475f',tr:['#34d870',14],tab:'#0b4a35',sk:.16},
 copa:{k:'cdr',f:'ao',e:'disc',p:'rings',pp:'#fff',ink:'#17163d',soft:'#625c74',hot:'#c4001f',num:'#d5042a',lo:'#17163d',fd:['#d5062d'],mid:['#fff','#fff'],dig:'#17163d',opp:'#17163d',tr:['#17163d',16],tab:'#17163d',sym:1},
 pokal:{k:'dfb',f:'ub',e:'bar',p:'dots',pp:'#f4faf6',ink:'#00251e',soft:'#48655b',hot:'#034c43',num:'#034c43',lo:'#012023',fd:['#04594c'],mid:['#c8f3df','#c8f3df'],dig:'#00251e',opp:'#012023',tr:['#a8926a',14],tab:'#034c43',ti:'#c8f3df'},
 coppa:{k:'cit',f:'b9',e:'slant',p:'facet',pp:'#fff',ink:'#16233f',soft:'#56627a',hot:'#00713a',num:'#00793c',lo:'#0f2247',fd:['#1b3566'],mid:['#fff','#fff'],dig:'#16233f',opp:'#0f2247',tr:['#008c45',14],tab:'#0f2247',rb:['#008c45','#008c45','#fff','#cd212a','#cd212a']},
 shield:{k:'shield',f:'fg',e:'bar',p:'sun',pp:'#fff',ink:'#0b1b45',soft:'#546184',hot:'#af4803',num:'#b84a00',lo:'#0c1a40',fd:['#14275c'],mid:['#fff','#fff'],cell:'#d5dded',dig:'#0b1b45',opp:'#0c1a40',tr:['#ff7a1a',14],tab:'#0c1a40'},
 sce:{k:'sce',f:'ub',e:'bar',p:'quarter',pp:'#fff',ink:'#15110f',soft:'#6a5f59',hot:'#b00a1b',num:'#c60b1e',lo:'#2a0406',fd:['#c60b1e'],mid:['#fff','#fff'],dig:'#15110f',opp:'#2a0406',tr:['#ffc400',16],tab:'#ffc400',ti:'#2a0406'},
 dsc:{k:'dsc',f:'bo',e:'bar',p:'bars',pp:'#14110a',ink:'#f7efdc',soft:'#cfc2a4',hot:'#d8b56a',num:'#d8b56a',lo:'#0e0e10',fd:['#2c2616'],mid:['#14110a','#14110a'],dig:'#d8b56a',opp:'#4a4640',tr:['#d8b56a',10],tab:'#d8b56a',ti:'#14110a',rb:['#111','#d3010c','#e8b400']},
 sci:{k:'sci',f:'mo',e:'slant',p:'facet',pp:'#fff',ink:'#0a1a3c',soft:'#5a5f71',hot:'#7d6225',num:'#8a6a22',lo:'#0a1a3c',fd:['#d3b776'],mid:['#fff','#fff'],dig:'#0a1a3c',opp:'#0a1a3c',tr:['#dcc38a',16],tab:'#0a1a3c'}};
const eplCup=x=>{const g=CAST.lg(x,58,0,162,0,[[0,'#8d96ab'],[.24,'#e6eaf2'],[.42,'#f7f8fb'],[.62,'#c0c7d6'],[.86,'#7a849b'],[1,'#a5adbf']]),P=(d,f)=>{x.fillStyle=f;x.fill(new Path2D(d))};x.lineWidth=6.5;x.strokeStyle=g;x.stroke(new Path2D('M66 66C24 58 22 112 78 122M154 66c42-8 44 46-12 56'));P('M80 46 74 18l16 12 20-20 20 20 16-12-6 28z',CAST.lg(x,74,0,146,0,['#a98a4a','#ecd9a6','#8f7136']));P('M62 50h96l-3 34c-3 40-19 62-37 68v26h-16v-26C84 146 68 124 65 84zM58 46h104v7H58zM100 176h20c2 12 10 17 24 21v7H76v-7c14-4 22-9 24-21z',g);P('M74 204h72v34H74z','#240028')};
const fill=(x,cs,v,t,b)=>{if(cs.length<2)return cs[0];const g=v?x.createLinearGradient(0,t,0,b):x.createLinearGradient(X0,0,X1,0);cs.forEach((c,i)=>g.addColorStop(i/(cs.length-1),c));return g};
const crown=x=>{const c=(f,s)=>{const p=[[-34,-10],[-48,-56],[-21,-34],[0,-68],[21,-34],[48,-56],[34,-10]];if(s){x.lineJoin='round';x.lineWidth=26;x.strokeStyle=s;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.closePath();x.stroke();circ(x,0,34,56,s)}else{poly(x,p,f);for(const[a,b]of[[-48,-58],[0,-72],[48,-58]])circ(x,a,b,7,f)}};c(0,'#2a0838');c('#fff');ball(x,0,34,44)};
for(const set in LG){
const c=LG[set],[fam,wt,TALL]=FONT[c.f],Fg=s=>`${wt} ${s}px "${fam}", P`,sh=(a,d=.3)=>t=>show(t,a,d),up=(a,d=.45,y=30)=>t=>rise(t,a,d,y),lets=a=>(i,t)=>rise(t,a+i*.07,.45,40);
const edge=(X,t,b,k=1)=>EDGE[c.e].map(([d,q])=>[X+d*k,t+q*(b-t)]);
const draw=(id,t,b,fn,o)=>S(art(id,(x,C)=>fn(x,C,t,b),{box:[X0,t,XW,b-t],k:.7}),sh(0,.25),o);
// the ground, and for a win also the tall one of the 6 : 4 window
const ground=(id,fn,half)=>[R(0,0,W,H,c.lo,sh(0,.15),{full:1}),draw(id,0,H,fn,half?{f:'!half'}:{}),half&&draw(id+'t',-190,910,fn,{f:'half'})];
const seam=(x,p,col=c.tr)=>{x.lineJoin='miter';x.lineCap='butt';x.lineWidth=col[1];x.strokeStyle=col[0];x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.stroke()};
// the league's own field right of a seam, with its drawing
const field=(x,p,cs,v,t,b,al=1)=>{x.save();x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.lineTo(X1+20,b);x.lineTo(X1+20,t);x.closePath();x.clip();x.fillStyle=cs==='C'?al:fill(x,cs,v,t,b);x.fillRect(X0,t,XW,b-t);x.save();PAT[c.p](x,t,b);x.restore();x.restore()};
const foot=(x,X,b)=>{if(!c.rb)return;const g=x.createLinearGradient(X,0,X1,0),n=c.rb.length;if(c.k==='ucl')c.rb.forEach((q,i)=>g.addColorStop(i/(n-1),q));else c.rb.forEach((q,i)=>{g.addColorStop(i/n,q);g.addColorStop((i+1)/n,q)});x.fillStyle=g;x.fillRect(X,b-12,X1-X,12)};
const num=(v,x,y,s,col,id='')=>NUM(v,x,y,s*TALL,col,null,{st:'l'+id,step:64,box:[-62,-60,124,120],draw:(q,i)=>{q.save();if(c.sk)q.transform(1,0,-c.sk,1,0,0);q.font=Fg(100);q.textBaseline='alphabetic';q.textAlign='left';const m=q.measureText(String(i));q.fillStyle=col;q.fillText(String(i),(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2);q.restore()}});
const word=(s,x,y,mw,mh,col,pose,o={})=>LET(s,P,x,y,mw,mh,/[가-힣]/.test(s)?-6:0,[{f:col}],pose,{k:1.4,...o});
const say=(id,ko,en,x,y,fs,col,pose,al='l')=>[[ko,'!en'],[en,'en']].map(([s,m],i)=>S(art('say'+id+i,q=>tx(q,s,al==='l'?-230:0,0,`800 ${fs}px P`,col,al==='l'?'left':'center'),{box:[-240,-fs*.75,480,fs*1.5]}),pose,{x:x-(al==='l'?10:240),y:y-fs*.75,f:m}));
// the logo of the competition from the user's folder, or our own emblem
const mark=(x,y,d,pose)=>{const e=c.k==='epl'?null:c.k==='dfb'?svg(set+'emb',-3,-3,106,106,()=>'<circle cx="50" cy="50" r="51" fill="#fff"/>'+own('dfb',50,88,76)):svg(set+'emb',-3,-3,106,106,()=>EMB[c.k]()),m=d*1.08;return G(pose,[e?S(art('emb',g=>g.drawImage(e,0,0,106,106),{box:[0,0,106,106],k:1.5}),null,{x:x-m/2,y:y-m/2,w:m,h:m,f:'!logo'}):S(art('emb',crown,{box:[-66,-90,132,184],k:1.7}),null,{x:x-d*.5,y:y-d*.7,w:d,h:d*184/132,f:'!logo'}),
 G(null,[S(art('tile',g=>circ(g,50,50,50,'#fff'),{box:[-1,-1,102,102],k:1.4}),null,{x:x-d*.58,y:y-d*.58,w:d*1.16,h:d*1.16}),CR('l',x,y,d*.82)],{f:'logo'})],{pv:[x,y]})};

/* ---- 승리: the score bug grown to the whole picture. Our club's colour, the score in the middle, the other side ---- */
{const L=404,Q=876,S_=set==='isle'?250:c.cell||c.e==='disc'?200:/ub|mo|bo/.test(c.f)?204:228,g=c.cell?116:set==='isle'?142:c.e==='disc'?110:128;
const side=(v,name,go,x,a)=>[CR(v,x,206,178,up(a,.45)),T(name,x,344,46,'#fff',up(a+.08),{w:320}),G(up(a+.14),[0,1,2].map(i=>T(go+i,x,402+i*40,29,'#fff',null,{w:310})))];
const win=(x,C,t,b)=>{const m=c.e==='disc'||c.e==='hex'||c.e==='wave',p=edge(L,t,b),r0=edge(Q,t,b,m||c.e==='chev'?-1:1);x.fillStyle=C;x.fillRect(X0,t,XW,b-t);
 x.save();x.beginPath();[...p,...[...r0].reverse()].forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.closePath();x.clip();const g=x.createLinearGradient(L,0,Q,0);c.mid.forEach((k,i)=>g.addColorStop(i/(c.mid.length-1),k));x.fillStyle=g;x.fillRect(X0,t,XW,b-t);x.restore();
 poly(x,[...r0,[X1+20,b],[X1+20,t]],c.opp);seam(x,p);seam(x,r0);if(c.k==='ucl')foot(x,X0,b)};
const bottom=set==='isle';
scene(set+'w',{dur:4},O=>G(ends(O),[ground('gr',win,1),
 bottom?PUT(1.12,640,650,640,836,G(t=>rise(t,.3,.4,130),[S(art('tab',x=>rr(x,508,592,264,340,20,c.tab)),null),WINS((w,l,f)=>word(w,640,652,220,66,c.ti||'#fff',null,{id:'w'+l,f}))]))
  :PUT(1.12,640,48,640,-134,G(t=>rise(t,.3,.4,-120),[S(art('tab',x=>rr(x,508,-240,264,340,0,c.tab)),null),WINS((w,l,f)=>word(w,640,50,220,62,c.ti||'#fff',null,{id:'w'+l,f}))])),
 PUT(1.12,640,330,640,280,G(up(.35,.5,40),[c.cell&&[640-g,640+g].map(X=>R(X-70,220,140,220,c.cell)),num('u',640-g,330,S_,c.dig),num('o',640+g,330,S_,c.dig)]),mark(640,set==='isle'?326:330,c.cell?84:set==='isle'?132:c.e==='disc'?88:104,t=>pops(t,.6,.35))),
 PUT(1.12,190,330,200,300,side('u','us','g',190,.45)),PUT(1.12,1090,330,1080,300,side('o','op','o',1090,.53)),
 bottom?null:G(null,[PUT(1.12,640,640,640,836,G(up(.85),[R(X0-100,600,XW+200,84,c.lo),[0,1,2].map(i=>{const m=640+(i-1)*376;return[T('x'+i,m,641,25,'#dfe4ea',null,{w:128}),T('x'+i+'h',m-74,641,36,'#fff',null,{al:'r',w:100}),T('x'+i+'a',m+74,641,36,'#fff',null,{al:'l',w:100})]})]))],{f:'x0'}),
 bottom?PUT(1.08,640,520,640,600,G(sh(1.1),[say('m','최우수 선수','MAN OF THE MATCH',640,500,24,'#e6d6f2',null,'c'),T('mom',640,546,38,'#fff',null,{w:330})],{f:'mom'})):null]))}

/* ---- 우승: the dark ground with the word, the league's field with the cup ---- */
{const X=800,h={shield:450,ucl:520,bund:470,cdr:560,sce:560}[c.k]||580,cx=1058,by=360+h/2,epl=c.k==='epl',tr=epl?null:svg(set+'cup',cx-h*.6,by-h*1.06,h*1.2,h*1.12,()=>own(c.k,cx,by,h)),cup=t=>rise(t,.25,.8,60);
scene(set+'c',{dur:6.4},O=>G(ends(O),[ground('gc',(x,C,t,b)=>{x.fillStyle=c.lo;x.fillRect(X0,t,XW,b-t);const p=edge(X,t,b,1.15);field(x,p,c.fd,0,t,b);seam(x,p,set==='isle'?['#a24dff',10]:c.tr);foot(x,X0,b)}),
 TRO(cx,by-h/2,h,cup,{f:'tro'}),epl?S(art('trophy',eplCup,{box:[20,6,180,234],k:h/234*1.1}),cup,{x:cx-90*h/234,y:by-h,w:180*h/234,h,f:'!tro'}):S(art('trophy',g=>g.drawImage(tr,0,0,120,112),{box:[0,0,120,112],k:h/100*1.05}),cup,{x:cx-h*.6,y:by-h*1.06,w:h*1.2,h:h*1.12,f:'!tro'}),
 mark(112,108,92,t=>pops(t,.4,.4)),CUPS((w,l,f)=>word(w,56,312,590,230,'#fff',(i,t)=>rise(t,.35+i*(w.length>4?.04:.1),.5,70),{id:'c'+l,f,al:'l'})),
 CR('u',112,556,112,up(.9)),G(up(.95),[T('club',192,524,48,'#fff',null,{al:'l',w:430}),T('comp',192,574,29,'#dfe4ea',null,{al:'l',w:430}),T('year',192,612,26,'#dfe4ea',null,{al:'l',w:200})])]))}

/* ---- 선방 ---- */
scene(set+'s',{dur:2.6},O=>G(ends(O),[ground('gs',(x,C,t,b)=>{x.fillStyle=c.lo;x.fillRect(X0,t,XW,b-t);const p=edge(700,t,b);poly(x,[...p,[X1+20,b],[X1+20,t]],C);seam(x,p);foot(x,X0,b)}),
 G(t=>rise(t,.15,.45,90),[CR('p',986,382,676)],{f:'face'}),S(art('b',x=>ball(x,0,0,170),{box:[-180,-180,360,360]}),t=>{const q=out(seg(t,.2,.45));return{x:lerp(500,0,q),y:lerp(-260,0,q),r:(1-q)*5,o:q>0?1:0}},{x:806,y:180,f:'!face'}),
 mark(112,140,92,t=>pops(t,.3,.35)),PEN((w,l,f)=>word(w,60,340,540,208,'#fff',(i,t)=>rise(t,.12+i*.06,.4,60),{id:'s'+l,f,al:'l'})),T('gk',60,540,46,'#fff',up(.4,.35,26),{al:'l',w:470})]));

/* ---- MOM: the paper with the huge rating, the player on the league's field ---- */
{const pic=(id,t,b,k,o,fn)=>S(art(id,(x,C)=>fn(x,C),{box:[X0,t,XW,b-t],k}),sh(0,.25),o),Y=350,flat=EDGE[c.e].map(([d,q])=>[X0-20+q*(XW+40),Y-d*.7]);
scene(set+'m',{dur:4,size:1},O=>G(ends(O),[R(0,0,W,H,c.pp,sh(0,.15),{full:1}),pic('gm',0,H,.7,{f:'!half'},x=>{x.fillStyle=c.pp;x.fillRect(X0,0,XW,H);const p=edge(660,0,H,1.2);field(x,p,c.mf||c.fd,c.v,0,H);seam(x,p,set==='isle'?['#fff',8]:c.tr);foot(x,X0,H)}),
 HALF(pic('gmt',-380,1100,.45,{},x=>{x.fillStyle=c.mf||c.fd?fill(x,c.mf||c.fd,c.v,-380,Y+60):c.lo;x.fillRect(X0,-380,XW,1480);x.save();PAT[c.p](x,-380,Y+60);x.restore()})),
 PUT(1.12,960,378,640,-28,G(t=>rise(t,.15,.55,70),[CR('p',960,378,684)],{f:'face'}),G(t=>rise(t,.15,.55,70),[CR('u',980,340,380)],{f:'!face'})),
 HALF(pic('gme',Y-90,1100,.6,{},x=>{poly(x,[...flat,[X1+20,1110],[X0-20,1110]],c.pp);seam(x,flat,set==='isle'?['#fff',8]:c.tr);if(c.rb)foot(x,X0,1093)})),
 PUT(1.2,60,360,130,722,say('mm','최우수 선수','PLAYER OF THE MATCH',60,112,30,c.hot,up(.3,.4,24)),T('last',60,192,92,c.ink,up(.36,.4,24),{al:'l',w:490}),T('rate',60,376,210,c.num,up(.5,.45,30),{al:'l',w:380}),
  G(up(.7,.4,24),[0,1,2].map(i=>G(null,[T('v'+i,60+i*160,556,66,c.ink,null,{al:'l',w:140}),T('k'+i,60+i*160,614,27,c.soft,null,{al:'l',w:140})],{f:'v'+i}))),mark(470,392,88,t=>pops(t,.9,.4)))]))}
}
});
