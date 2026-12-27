// Nine goal scenes for the new shop (jacob 12-27 "제품들 더 많이", picked all): marquee 극장 전구 간판, dancheong 단청, wave 파도 그림, stained 스테인드글라스,
// origami 종이접기, scratch 스크래치 복권, thunder 번개, blossom 벚꽃, cake 축하 케이크. Sold one by one, no set. Same rules as art.js and rows.js.
// The third kind (conceded, cancelled, video check) is the same picture without colour, so its drawn words must fit all three. Nothing stands above y = 132.
{const P2=(x,d,f,st,lw)=>{const p=new Path2D(d);if(f){x.fillStyle=f;x.fill(p)}if(st){x.strokeStyle=st;x.lineWidth=lw;x.lineCap=x.lineJoin='round';x.stroke(p)}};
const T=(x,s,X,Y,z,c,al='center',f='P',wt=900)=>{x.font=`${wt} ${z}px ${f}`;x.textAlign=al;x.textBaseline='middle';x.fillStyle=c;x.fillText(s,X,Y)};
const grey=(draw,k=.8)=>(x,C,D)=>{const c=document.createElement('canvas');c.width=1400;c.height=900;const g=c.getContext('2d');g.translate(60,200);draw(g,C,D);x.save();x.filter=`grayscale(1) brightness(${k})`;x.drawImage(c,-60,-200);x.restore()};
const lg=(x,a,b,c,d,cs)=>{const g=x.createLinearGradient(a,b,c,d);cs.forEach((k,i)=>g.addColorStop(i/(cs.length-1),k));return g};
const put=(x,X,Y,s,f,r=0)=>{x.save();x.translate(X,Y);x.rotate(r);x.scale(s,s);f();x.restore()};
// a sprite in colour and without
const two=(n,draw,k)=>({[n]:draw,[n+'c']:grey(draw,k)}),SS=(n,tr,o)=>S([n,n,n+'c'],tr,o),lang=(o,tr,kind=[0,0,2])=>['ko','en'].map(l=>S(kind.map(k=>o[l][k]),tr,{lang:l}));
const up=(t,s=.05,d=.3,y=36)=>i=>[['in',t+i*s,0,d,'o',{y,o:0}]];

/* 극장 전구 간판: the bulbs chase round the frame, the letters are hung on the rails */
{const RD=x=>lg(x,0,132,0,452,['#c92d2d','#7a1111']),pos=[];for(let i=0;i<=29;i++)for(const Y of[211,431])pos.push([85+i*38.28,Y]);for(let j=1;j<6;j++)for(const X of[85,1195])pos.push([X,211+j*36.7]);
const lamp=(k,lit)=>x=>pos.forEach(([X,Y],i)=>{if((Math.round((X-85)/38.28)+Math.round((Y-211)/36.7))%2!==k)return;if(lit)circ(x,X,Y,17,'rgba(255,214,110,.3)');circ(x,X,Y,9.5,lit?'#fff6cf':'#e8a02c','#7a3f00',2.5)});
const sign=(s,z)=>x=>T(x,s,640,167,z,'#ffe9a8','center','"Black Han Sans"',400);
FX.marquee={fonts:['al','bh'],pad:6,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'al',fh:'bh',gap:.05,gh:.03,x:138,y:321,w:566,h:136,ops:[[0,4,5,'#000',.22],[0,0,0,['#1a120c','#c22a2a','#3a3f49']]]},
 num:{fl:'al',fh:'al',h:88,w:78,hot:[[0,0,0,['#c22a2a','#c22a2a','#3a3f49']]],dim:[[0,0,0,'#7d7256']],roll:[1.25,.3]},
 art:{...two('box',x=>{poly(x,[[418,136],[862,136],[934,198],[346,198]],RD(x),'#4b0808',6);rr(x,64,190,1152,262,18,RD(x),'#4b0808',6);rr(x,110,234,1060,174,6,lg(x,0,234,0,408,['#fffdf4','#efe3c2']),'#2a0a0a',5);x.fillStyle='#d2c397';for(const Y of[276,321,366])x.fillRect(113,Y-1.5,1054,3)}),
  ...two('l0',lamp(0,0)),...two('l1',lamp(1,0)),b0:lamp(0,1),b1:lamp(1,1),k0:sign('오늘 상영',40),e0:sign('NOW SHOWING',38),k2:sign('잠시 멈춤',40),e2:sign('INTERMISSION',38),dash:dash(962,323,24,10,'#7d7256'),mark:x=>rr(x,130,140,96,42,8,'#17110c','#ffc53d',3)},
 nodes:[SS('box',[['in',0,0,.3,'b',{y:-150,o:0}]]),...lang({ko:['k0','k0','k2'],en:['e0','e0','e2']},fade(.24,.12)),SS('l0',fade(.24,.05)),SS('l1',fade(.24,.05)),
  ...[...Array(8)].map((_,i)=>S(i%2?'b1':'b0',[['in',R2(.4+i*.22),0,.05,'l',{o:0}],['out',R2(.6+i*.22),0,.05,'l',{o:0}]],{only:[0,1]})),S('b0',fade(2.2,.1),{only:[0,1]}),S('b1',fade(2.3,.1),{only:[0,1]}),
  {k:'word',alt:[1.4,1.5],tr:[['in',.38,.09,.2,'i',{y:-60,o:0}],['kick',.58,.09,.16,'l',{r:4}]]},...score([800,890,1034,1122],323,74,up(.85)),{k:'mark',n:'mark',x:0,y:0,step:112,tx:48,fs:27,c:'#ffd97a',tr:pop(1.05,.2)}]};
ROW.marquee={calm:1,y:470,shape:HOLE.round,ring:['#ffc53d',5],name:'#fff',sub:'#ffd97a',no:['al',0,'#ffc53d'],chip:['#ffc53d','#4b0808'],cell:(g,x,y,X,Y,C,D,m,cm)=>{const o=cm?['#2f343d','#8a919d','#c9ced8']:['#6d1212','#ffc53d','#fff3c2'];rr(g,x+2,y+2,X-x-4,Y-y-4,12,o[0],o[1],4);const n=Math.floor((X-x-60)/24);if(m)for(let i=0;i<=n;i++)circ(g,x+30+i*(X-x-60)/n,Y-13,4,i%2?o[1]:o[2])}};}

/* 단청: a tiled roof comes down on a painted beam, flowers open at both ends */
{const g='#1d6b57',gd='#0f4034',r='#b8322a',b='#1f4c8f',y='#f0b83c',w='#fff4dd';
const roof=x=>{P2(x,'M36 196C250 150 420 134 640 134S1030 150 1244 196L1214 214H66Z','#26302f','#0c1211',6);for(let i=0;i<34;i++){const X=62+i*35,Y=203-Math.sin((X-36)/1208*Math.PI)*20;circ(x,X,Y,14.5,i%2?r:g,w,3);circ(x,X,Y,5,y)}};
const beam=x=>{rr(x,64,214,1152,236,4,g,gd,6);x.fillStyle=r;x.fillRect(67,217,1146,20);x.fillStyle=b;x.fillRect(67,427,1146,20);for(let i=0;i<32;i++){const X=68+i*35.8;poly(x,[[X,237],[X+35.8,237],[X+17.9,254]],y);poly(x,[[X,427],[X+35.8,427],[X+17.9,410]],w)}rr(x,752,262,336,140,70,gd,y,4)};
const lotus=X=>x=>put(x,X,366,1.35,()=>{[-62,-31,0,31,62].forEach((q,i)=>{x.save();x.rotate(q*Math.PI/180);P2(x,'M0 0C-16-18-12-42 0-52C12-42 16-18 0 0Z',[b,r,y,r,b][i],w,3);x.restore()});circ(x,0,2,12,w,gd,3)});
FX.dancheong={fonts:['ci','se'],pad:9,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'ci',fh:'se',gap:.01,gh:0,x:214,y:332,w:508,h:106,ops:[[7,0,3,[gd,gd,'#20252d']],[0,0,0,[w,'#ffd97a','#e8ebf0']]]},
 num:{fl:'ci',fh:'ci',h:62,w:60,hot:[[0,0,0,[y,y,'#fff']]],dim:[[0,0,0,'#d6e5dd']],roll:[1.25,.3]},
 art:{...two('beam',beam),...two('roof',roof),...two('f0',lotus(140)),...two('f1',lotus(1140)),dash:dash(920,332,18,8,'#d6e5dd'),mark:x=>rr(x,486,146,92,32,16,'#0f4034',y,2.5)},
 nodes:[SS('beam',[['wipe',.12,0,.5,'o']]),SS('roof',[['in',0,0,.32,'i',{y:-110,o:0}],['kick',.32,0,.2,'l',{y:7}]]),SS('f0',[['in',.5,0,.4,'b',{s:-1,r:-90}]]),SS('f1',[['in',.56,0,.4,'b',{s:-1,r:90}]]),{k:'word',tr:[['in',.42,.07,.32,'o',{s:.4,o:0}]]},...score([808,874,966,1032],332,58,up(.8)),{k:'mark',n:'mark',x:0,y:0,step:104,tx:46,fs:23,c:y,tr:pop(1.05,.2)}]};
ROW.dancheong={calm:1,y:468,shape:HOLE.sq(8),ring:[y,5],name:w,sub:y,no:['ci',0,y],chip:[y,gd],cell:(q,x,Y0,X,Y,C,D,m,cm)=>{const o=cm?['#2b3038','#8d95a2','#6c7480','#aab1bc']:[gd,y,r,w];rr(q,x+2,Y0+2,X-x-4,Y-Y0-4,4,o[0],o[1],4);q.fillStyle=o[2];q.fillRect(x+6,Y0+6,X-x-12,8);if(m)for(let X1=x+14;X1<X-26;X1+=26)poly(q,[[X1,Y-6],[X1+26,Y-6],[X1+13,Y-18]],o[3])}};}

/* 파도 그림: a wood-block print, the big wave pushes the letters in */
{const NV='#0f2f55',LN='#0a2746',PA='#f3e6c6';
const paper=x=>{rr(x,64,182,1152,268,8,lg(x,0,182,0,450,[PA,'#e2cb99']),LN,6);circ(x,800,236,30,'#d9482b');P2(x,'M838 432L972 306H1018L1150 432Z','#54708c');P2(x,'M932 344L972 306H1018L1058 344L1030 336L1010 352L988 336L962 354Z','#fff');rr(x,846,204,340,88,44,NV,PA,3)};
const sea=x=>{P2(x,'M67 447V414C120 392 160 428 224 412S340 398 410 418S540 396 610 414S740 432 810 412S930 398 1000 416S1130 396 1213 410V447Z','#1c5a96',LN,5);for(let i=0;i<14;i++)P2(x,`M${96+i*80} 436q18-11 36 0`,'','#cfe1ec',4)};
const claw=(X,Y,s)=>x=>put(x,X,Y,s,()=>{P2(x,'M-20 60C-16 20-8-30 14-56C40-92 96-104 132-74C160-50 150-8 122 2C134-20 108-42 82-26C54-8 56 34 78 60Z','#16487c',LN,4);P2(x,'M6 40C6-10 26-50 60-66C90-78 116-70 128-54C104-60 76-52 58-30C42-8 42 24 52 54','','#dfeaf0',7);[[140,-62,9],[150,-44,8],[148,-26,8],[138,-10,7],[122,0,6],[158,-60,5],[160,-20,4]].forEach(([a,b,r])=>circ(x,a,b,r,'#fff',LN,2.4))});
FX.wave={fonts:['sl','bh'],pad:4,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'sl',fh:'bh',gap:.01,gh:.01,x:292,y:312,w:470,h:112,ops:[[0,0,0,[NV,'#b8321c','#3d4552']]]},
 num:{fl:'sl',fh:'sl',h:50,w:62,hot:[[0,0,0,['#ffd9a0','#ffd9a0','#fff']]],dim:[[0,0,0,'#c3d4e4']],roll:[1.3,.3]},
 art:{...two('paper',paper),...two('sea',sea),...two('w0',claw(54,356,1.36)),...two('w1',claw(26,398,.85)),dash:dash(1016,248,18,8,'#c3d4e4'),mark:x=>rr(x,300,204,92,36,18,'#d9482b')},
 nodes:[SS('paper',[['in',0,0,.26,'o',{sy:-1}]]),{k:'word',tr:[['in',.44,.07,.36,'o',{x:-190,o:0}],['beat',.86,.07,.3,'l',{y:-16}]]},SS('w0',[['in',.2,0,.5,'o',{x:-150,y:120,r:-24,o:0}],['beat',1,0,1.3,'l',{y:10}]]),SS('sea',[['in',.16,0,.4,'o',{y:70,o:0}],['beat',1,0,1.4,'l',{x:9}]]),SS('w1',[['in',.3,0,.5,'o',{x:-120,y:80,o:0}],['beat',1.1,0,1.2,'l',{y:-8}]]),...score([896,962,1070,1136],248,58,up(.8)),{k:'mark',n:'mark',x:0,y:0,step:102,tx:46,fs:23,c:'#fff',tr:pop(1.05,.2)}]};
ROW.wave={calm:1,y:466,shape:HOLE.round,ring:[PA,5],name:'#fff',sub:'#ffd9a0',no:['sl',0,'#ffd9a0'],chip:['#d9482b','#fff'],cell:(g,x,y,X,Y,C,D,m,cm)=>{const o=cm?['#2c323c','#aab1bc','#49515e']:[NV,PA,'#1c5a96'];rr(g,x+2,y+2,X-x-4,Y-y-4,8,o[0],o[1],4);g.save();g.beginPath();g.roundRect(x+4,y+4,X-x-8,Y-y-8,6);g.clip();let d=`M${x} ${Y}V${Y-18}`;for(let a=x;a<X;a+=60)d+=`q15-14 30 0t30 0`;P2(g,d+`V${Y}Z`,o[2]);g.restore()}};}

/* 스테인드글라스: the panes light up from left to right */
{const cols=['#c0282f','#e0982a','#23558f','#2b7a58','#6a3c8c','#d8b545','#8f1f3d','#2f86a6'],K='#14110f',GD='#d8b545';
const panes=x=>{rr(x,64,186,1152,266,20,K,'#4b4238',6);x.save();x.beginPath();x.roundRect(78,200,1124,238,10);x.clip();for(let i=0;i<16;i++)for(let j=0;j<4;j++){const X=q=>78+q*70.3,Y=q=>200+q*59.5,q=(a,b)=>[X(a)+(a%16?(rnd(a*7+b*3)-.5)*36:0),Y(b)+(b%4?(rnd(a*5+b*11)-.5)*30:0)];x.globalAlpha=.78+rnd(i*4+j)*.22;poly(x,[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)],cols[Math.floor(rnd(i*4+j+9)*8)]);x.globalAlpha=1;poly(x,[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)],null,K,6)}x.restore()};
const dark=x=>{x.save();x.beginPath();x.roundRect(78,200,1124,238,10);x.clip();x.fillStyle='rgba(12,9,8,.72)';x.fillRect(78,200,1124,238);x.restore()},glow=x=>[190,150,110].forEach(r=>{x.beginPath();x.ellipse(440,319,r*2,r*.6,0,0,TAU);x.fillStyle='rgba(255,240,190,.17)';x.fill()});
FX.stained={fonts:['ci','se'],pad:14,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'ci',fh:'se',gap:.02,gh:0,x:122,y:328,w:640,h:126,ops:[[10,0,0,K],[0,0,0,['#fffbe8','#ffe08a','#e6e9ef']]]},
 num:{fl:'ci',fh:'ci',h:72,w:80,hot:[[0,0,0,['#ffe9a8','#ffe9a8','#fff']]],dim:[[0,0,0,'#cfc4ad']],roll:[1.3,.3]},
 art:{...two('panes',panes),dark,glow,...two('arch',x=>P2(x,'M842 226L992 196L1142 226V350C1142 400 1050 424 992 442C934 424 842 400 842 350Z',K,GD,5)),dash:dash(992,288,20,8,'#cfc4ad'),mark:x=>rr(x,126,196,96,34,17,K,GD,2.5)},
 nodes:[SS('panes',fade(0,.16)),S('dark',[['in',0,0,.05,'l',{o:0}],['drain',.18,0,.62,'l']],{wr:1}),S('glow',[['in',.7,0,.4,'o',{s:-.6,o:0}]],{only:[0,1]}),{k:'word',tr:[['in',.34,.08,.34,'o',{o:0,y:20}]]},SS('arch',[['in',.62,0,.32,'b',{y:-70,o:0}]]),...score([938,938,1046,1046],288,1,up(.84),{noCrest:1}),{k:'crest',side:0,x:938,y:366,d:50,tr:fade(1,.2)},{k:'crest',side:1,x:1046,y:366,d:50,tr:fade(1,.2)},{k:'mark',n:'mark',x:0,y:0,step:106,tx:48,fs:23,c:'#ffe08a',tr:pop(1.05,.2)}]};
ROW.stained={calm:1,y:470,shape:HOLE.round,ring:[GD,5],name:'#fff',sub:'#ffe08a',no:['ci',0,'#ffe08a'],chip:[GD,K],cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x+2,y+2,X-x-4,Y-y-4,24,K,cm?'#8d95a2':GD,4);g.save();g.beginPath();g.roundRect(x+6,y+6,X-x-12,Y-y-12,20);g.clip();for(let i=0;i<(m?6:4);i++){const a=X-26-i*30;poly(g,[[a,Y],[a+30,Y],[a+34,Y-22-rnd(i)*10],[a+4,Y-20-rnd(i+4)*10]],cm?['#6b7280','#8b93a0','#59606c'][i%3]:cols[i%8],K,4)}g.restore()}};}

/* 종이접기: folded letters, a paper plane crosses the sheet */
{const plane=(X,Y,s,c,d)=>x=>put(x,X,Y,s,()=>{poly(x,[[0,0],[120,-46],[40,20]],c,'#8d95a6',1.5);poly(x,[[40,20],[120,-46],[56,48]],d,'#8d95a6',1.5)}),DK='#2b2a33',PP='#fbf7ee';
const fold=cs=>x=>{cs.forEach((c,i)=>{const X=i*122;x.fillStyle=c[0];x.fillRect(X,0,122,184);poly(x,[[X,0],[X+122,0],[X,92]],c[2]);poly(x,[[X+122,84],[X+122,184],[X+16,184]],c[1])})};
FX.origami={fonts:['bh'],pad:10,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'bh',fh:'bh',gap:.05,gh:.04,x:116,y:320,w:606,h:142,ops:[[0,6,8,'#000',.2],[0,0,0,{t:['fold','fold2','fold3']}]]},
 num:{fl:'bh',fh:'bh',h:84,w:80,hot:[[0,0,0,[DK,'#8c3fb0',DK]]],dim:[[0,0,0,'#857f72']],roll:[1.25,.3]},
 art:{sheet:x=>{rr(x,64,196,1152,254,10,PP,'#cfc5b0',4);x.save();x.beginPath();x.roundRect(66,198,1148,250,8);x.clip();x.strokeStyle='#ebe2cf';x.lineWidth=3;x.beginPath();for(let i=0;i<10;i++){x.moveTo(64+i*128,196);x.lineTo(124+i*128,450)}x.stroke();x.restore()},
  fold:fold([['#e8505b','#b93440','#f07a82'],['#f08a24','#c96a10','#f7ab5c'],['#23a591','#147a68','#55c2b2'],['#3f7fd9','#2458a5','#74a5ea'],['#8c5bd1','#6438a4','#ac86e2']]),fold2:fold([['#8c3fb0','#662a86','#ab6cc9'],['#d8487a','#a82c58','#e87ea2'],['#e58a1c','#b5650a','#f2ae5c'],['#8c3fb0','#662a86','#ab6cc9'],['#d8487a','#a82c58','#e87ea2']]),fold3:fold([['#6b7280','#525a67','#8b929f'],['#7a818d','#5e6572','#989faa'],['#6b7280','#525a67','#8b929f'],['#7a818d','#5e6572','#989faa'],['#636a77','#4b525e','#838a97']]),
  big:plane(1052,196,1.25,'#fff','#d3dae6'),...two('small',plane(44,430,.8,'#ffd257','#d9a31c')),trail:x=>{x.setLineDash([3,15]);P2(x,'M700 172C800 134 920 150 1040 190','','#fff',5);x.setLineDash([])},dash:dash(964,324,26,11,'#857f72'),mark:x=>poly(x,[[118,206],[210,206],[220,224],[210,242],[118,242]],'#e8505b')},
 tiles:{fold:[610,184],fold2:[610,184],fold3:[610,184]},
 nodes:[S('sheet',[['in',0,0,.3,'o',{sx:-.9,o:0}]]),{k:'word',whole:1,tr:[['in',.3,0,.42,'b',{sy:-1,o:0}]]},S('trail',[['wipe',.75,0,.4,'l']],{only:[0,1]}),S('big',[['in',.65,0,.6,'o',{x:-560,y:70,r:14,o:0}],['beat',1.3,0,.8,'l',{y:-10}]]),SS('small',[['in',.9,0,.4,'o',{x:-120,y:50,o:0}]]),...score([808,892,1036,1120],324,74,up(.85)),{k:'mark',n:'mark',x:0,y:0,step:112,tx:48,fs:24,c:'#fff',tr:pop(1.05,.2)}]};
ROW.origami={calm:1,y:468,shape:HOLE.oct,ring:[PP,5],name:'#fff',sub:'#ffd257',no:['bh',0,'#ffd257'],chip:['#ffd257',DK],cell:(g,x,y,X,Y,C,D,m,cm)=>{const c=30;poly(g,[[x+2,y+2],[X-2,y+2],[X-2,Y-c],[X-c,Y-2],[x+2,Y-2]],DK,PP,4);poly(g,[[X-2,Y-c],[X-c,Y-2],[X-c,Y-c]],cm?'#9aa1ad':m?'#e8505b':'#3f7fd9',PP,3)}};}

/* 스크래치 복권: a coin rubs the silver off, the word lies under it */
{const Y0='#f5c22b',BR='#8a5a00',RD='#8a1c1c',X0=112,W0=700,TP=244,HH=172,foil=j=>x=>{const h=HH/4,y=TP+j*h;x.save();x.beginPath();x.rect(X0,y,W0,h);x.clip();rr(x,X0,TP,W0,HH,12,lg(x,X0,0,X0+W0,0,['#c3c9d1','#eef1f5','#b4bbc5','#e6eaf0','#a5adb8']));for(let i=0;i<30;i++)T(x,'Y',X0+36+(i%10)*70,TP+30+Math.floor(i/10)*56,32,'#98a0ab');x.restore()};
FX.scratch={fonts:['sl','bh'],pad:4,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'sl',fh:'bh',gap:.01,gh:.01,x:146,y:330,w:632,h:124,ops:[[0,0,0,['#d8232a','#a3178a','#4a515d']]]},
 num:{fl:'sl',fh:'sl',h:60,w:66,hot:[[0,0,0,['#ffe08a','#ffe08a','#fff']]],dim:[[0,0,0,'#f0c9c9']],roll:[1.6,.3]},
 art:{...two('card',x=>{rr(x,64,186,1152,264,16,Y0,BR,5);x.save();x.globalCompositeOperation='destination-out';for(let i=0;i<30;i++)for(const Y of[186,450])circ(x,84+i*38.3,Y,8,'#000');x.restore();rr(x,X0,TP,W0,HH,12,'#fff8df',BR,4);rr(x,844,214,336,202,12,RD)}),rest:x=>{x.save();x.beginPath();x.roundRect(X0+2,TP+2,W0-4,HH-4,10);x.clip();for(let i=0;i<34;i++){const a=rnd(i+3)<.5,b=rnd(i+60);const X=a?(i%2?X0+rnd(i)*34:X0+W0-rnd(i)*34):X0+rnd(i+9)*W0,Y=a?TP+b*HH:(i%2?TP:TP+HH);x.save();x.translate(X,Y);x.rotate(-.12);rr(x,-30-b*30,-5,60+b*60,8+b*6,4,i%3?'#c9cfd7':'#b1b8c3');x.restore()}x.restore()},
  ...Object.fromEntries([0,1,2,3].map(j=>['s'+j,foil(j)])),k0:x=>T(x,'긁어서 골!',X0+4,216,33,RD,'left','"Black Han Sans"',400),e0:x=>T(x,'SCRATCH & GOAL',X0+4,216,29,RD,'left'),k2:x=>T(x,'결과를 확인해요',X0+4,216,33,'#3d434d','left','"Black Han Sans"',400),e2:x=>T(x,'CHECK THE RESULT',X0+4,216,29,'#3d434d','left'),
  p0:x=>T(x,'당첨 점수',1012,244,27,'#ffe08a'),q0:x=>T(x,'WINNING SCORE',1012,244,24,'#ffe08a'),p2:x=>T(x,'지금 점수',1012,244,27,'#e8ebf0'),q2:x=>T(x,'SCORE NOW',1012,244,24,'#e8ebf0'),
  ...two('coin',x=>{circ(x,770,408,44,'#e8a81a',BR,5);circ(x,770,408,33,null,'#fff0b0',3);T(x,'Y',770,410,44,BR)}),dash:dash(1012,330,18,8,'#f0c9c9'),mark:x=>rr(x,470,197,92,36,18,RD)},
 nodes:[SS('card',[['in',0,0,.28,'b',{s:-.5,o:0}]]),{k:'word',whole:1,tr:fade(.26,.05)},S('rest',fade(.26,.05)),...[0,1,2,3].map(j=>S('s'+j,[['in',0,0,.28,'b',{o:0}],['drain',R2(.42+j*.2),0,.22,'l']],{wr:j%2?0:1})),SS('coin',[['in',.3,0,.1,'l',{o:0}],['in',.42,0,.82,'l',{x:-290,y:-140}],['shake',.42,0,.86,'l',{x:330}]]),
  ...lang({ko:['k0','k0','k2'],en:['e0','e0','e2']},fade(.2,.12)),...lang({ko:['p0','p0','p2'],en:['q0','q0','q2']},fade(.2,.12)),...score([890,956,1068,1134],330,58,up(1.3)),{k:'mark',n:'mark',x:0,y:0,step:100,tx:46,fs:23,c:'#fff',tr:pop(1.4,.2)}]};
ROW.scratch={calm:1,y:468,shape:HOLE.round,ring:[Y0,5],name:'#fff',sub:'#ffe08a',no:['sl',0,'#ffe08a'],chip:[Y0,RD],cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x+2,y+2,X-x-4,Y-y-4,14,cm?'#2f343d':RD,cm?'#aab1bc':Y0,5);g.setLineDash([7,8]);g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2.5;g.beginPath();g.moveTo(X-34,y+14);g.lineTo(X-34,Y-14);g.stroke();g.setLineDash([])}};}

/* 번개: clouds roll in, two bolts strike and the letters flash */
{const YL='#ffe14d',K='#0d1020',clouds=(cs,dx,dy)=>x=>{x.save();x.beginPath();x.rect(20,120,1240,150);x.clip();cs[1].forEach(([X,Y,r])=>circ(x,X+dx,Y+dy,r,cs[0]));x.restore()},A=[[170,226,78],[300,214,82],[450,222,86],[620,212,80],[780,224,86],[930,214,80],[1070,226,76]];
const bolt=X=>x=>put(x,X,150,1.55,()=>poly(x,[[30,0],[-26,92],[4,92],[-22,190],[62,66],[24,66],[60,0]],YL,K,5));
FX.thunder={fonts:['al','bh'],pad:8,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],stage:[['shake',.44,0,.34,'l',{x:9,y:7}]],
 word:{fl:'al',fh:'bh',gap:.02,gh:.01,skew:.12,x:238,y:332,w:470,h:146,ops:[[6,0,4,K],[0,0,0,['#fff',YL,'#cfd5e2']]]},
 num:{fl:'al',fh:'al',h:76,w:66,hot:[[0,0,0,[YL,YL,'#fff']]],dim:[[0,0,0,'#b9c0e2']],roll:[1.2,.3]},
 art:{...two('c0',clouds(['#3b436e',A],0,0)),...two('c1',clouds(['#59639a',A.map(([X,Y,r])=>[X+14,Y+16,r*.86])],0,0)),...two('pl',x=>poly(x,[[92,224],[1214,212],[1190,440],[66,452]],lg(x,0,212,0,452,['#2c335c',K]),YL,5)),...two('b0',bolt(118)),...two('b1',bolt(724)),flash:x=>{poly(x,[[92,224],[1214,212],[1190,440],[66,452]],'#fff')},dash:dash(994,332,20,9,'#b9c0e2'),mark:x=>poly(x,[[256,228],[344,227],[338,260],[250,261]],YL)},
 nodes:[SS('c0',[['in',0,0,.4,'o',{x:-150,o:0}]]),SS('c1',[['in',.04,0,.4,'o',{x:150,o:0}]]),SS('pl',[['in',.16,0,.24,'o',{sy:-1}]]),S('flash',[['in',.42,0,.02,'l',{o:0}],['out',.46,0,.2,'l',{o:0}]],{only:[0,1]}),{k:'word',tr:[['in',.46,.03,.12,'l',{o:0,s:.25}],['kick',.6,.05,.2,'l',{s:.1}]]},SS('b0',[['in',.4,0,.09,'i',{y:-260,o:0}]]),SS('b1',[['in',.56,0,.09,'i',{y:-260,o:0}]]),S('flash',[['in',1.02,0,.02,'l',{o:0}],['out',1.05,0,.12,'l',{o:0}]],{only:[1]}),...score([846,924,1062,1144],332,60,up(.8)),{k:'mark',n:'mark',x:0,y:0,step:98,tx:42,fs:23,c:K,tr:pop(1.05,.2)}]};
ROW.thunder={calm:1,y:468,shape:HOLE.slant,ring:[YL,5],name:'#fff',sub:YL,no:['al',.12,YL],chip:[YL,K],cell:(g,x,y,X,Y,C,D,m,cm)=>{poly(g,[[x+16,y+3],[X-3,y+3],[X-16,Y-3],[x+3,Y-3]],K,cm?'#aab1bc':YL,4);if(m)put(g,X-86,y+12,.58,()=>poly(g,[[30,0],[-26,92],[4,92],[-22,190],[62,66],[24,66],[60,0]],cm?'#59606e':'#3b436e'))}};}

/* 벚꽃: a branch grows in, blossoms open one after another, petals fall */
{const BK='#5a3a33',PK='#e8a7b8',DP='#c22f5b',flower=(x,X,Y,s,k,r)=>put(x,X,Y,s,()=>{for(let i=0;i<5;i++){x.save();x.rotate(i*TAU/5);P2(x,'M0 0C-16-14-14-34-4-38L0-32L4-38C14-34 16-14 0 0Z',k?'#f7b5c8':'#fbd3de','#df7f9c',1.8);x.restore()}circ(x,0,0,6,'#d9476f')},r);
const FL=[[78,432,1.1],[132,394,.9],[176,326,1.25],[222,196,1.35],[180,250,.9],[272,268,1.2],[344,236,.95],[414,200,1.25],[506,158,1.3],[494,226,.9],[462,176,.9],[114,446,.8],[254,226,.8]];
const petal=x=>put(x,40,40,1.3,()=>P2(x,'M0-12C10-6 10 8 0 13C-10 8-10-6 0-12Z','#f9c3d2','#e79bb1',1.5));
FX.blossom={fonts:['se'],pad:5,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'se',fh:'se',gap:.01,gh:0,x:296,y:338,w:474,h:112,ops:[[0,0,0,[DP,'#8c2f9e','#4a515d']]]},
 num:{fl:'se',fh:'se',h:62,w:72,hot:[[0,0,0,[DP,'#8c2f9e',BK]]],dim:[[0,0,0,'#806a68']],roll:[1.3,.3]},
 art:{pl:x=>rr(x,64,198,1152,250,125,'#fff7f4',PK,5),plc:x=>rr(x,64,198,1152,250,125,'#eef0f3','#a5adb8',5),...two('br',x=>{P2(x,'M60 440C150 400 190 320 290 270C380 234 430 214 506 152','',BK,18);P2(x,'M208 334C170 280 180 230 226 190','',BK,11);P2(x,'M340 250C390 260 440 246 494 224','',BK,8)}),...Object.assign({},...FL.map(([X,Y,s],i)=>two('f'+i,x=>flower(x,X,Y,s,i%3,i)))),petal,dash:dash(996,338,20,8,'#806a68'),mark:x=>rr(x,590,214,92,36,18,DP)},
 nodes:[S(['pl','pl','plc'],[['in',0,0,.34,'o',{sx:-.7,o:0}]]),SS('br',[['wipe',.18,0,.5,'o']]),...FL.map((_,i)=>SS('f'+i,[['in',R2(.4+i*.05),0,.3,'b',{s:-1,r:-80}]])),{k:'word',tr:[['in',.5,.08,.4,'o',{y:26,o:0}]]},...score([850,928,1062,1138],338,68,up(.85)),
  ...[...Array(10)].map((_,i)=>S('petal',[['in',R2(.7+i*.14),0,.1,'l',{o:0}],['fly',R2(.7+i*.14),0,1.8,0,{x:R2(60+rnd(i)*90),y:60,g:34,r:R2((rnd(i+5)-.5)*260)}]],{x:Math.round(230+rnd(i+20)*820),y:150+i%3*14,only:[0,1]})),{k:'mark',n:'mark',x:0,y:0,step:100,tx:46,fs:23,c:'#fff',tr:pop(1.05,.2)}]};
ROW.blossom={calm:1,y:466,shape:HOLE.round,ring:[PK,5],name:'#3f2a28',sub:DP,no:['se',0,DP],chip:[DP,'#fff'],cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x+3,y+3,X-x-6,Y-y-6,(Y-y)/2-3,cm?'#eef0f3':'#fff7f4',cm?'#a5adb8':PK,5);if(m&&!cm){flower(g,X-52,Y-34,.62,1,1);flower(g,X-88,Y-22,.42,0,2)}}};}

/* 축하 케이크: the cake rises, the cream runs down, the candles are lit one by one */
{const K='#7a3b52',PK='#ff9bb8',DP='#c2305b',CR='#fff1dc',XS=[130,276,422,568,714,860,1006,1150];
const drip=(x,x0,x1,y,c)=>{let d=`M${x0} ${y}`;const n=26,w=(x1-x0)/n;for(let i=0;i<n;i++){const h=16+rnd(i+3)*22;d+=`q0 ${h} ${w/2} ${h}t${w/2} ${-h}`}P2(x,d+`V${y-30}Q${x1} ${y-44} ${x1-14} ${y-44}H${x0+14}Q${x0} ${y-44} ${x0} ${y-30}Z`,c,K,4)};
const cream=x=>drip(x,66,1214,232,PK);
FX.cake={fonts:['ju'],pad:16,tint:[['C','D'],['C','D'],['#5a6070','#3a4050']],
 word:{fl:'ju',fh:'ju',gap:.01,gh:.01,x:120,y:326,w:600,h:136,ops:[[11,0,4,[DP,'#7d2fa0','#4a515d']],[0,0,0,'#fff']]},
 num:{fl:'ju',fh:'ju',h:70,w:72,hot:[[0,0,0,[DP,'#7d2fa0','#3d434d']]],dim:[[0,0,0,'#8a6673']],roll:[1.3,.3]},
 art:{...two('cake',x=>{rr(x,66,194,1148,248,24,CR,K,5);x.fillStyle='#e86a8a';x.fillRect(69,354,1142,26);for(let i=0;i<29;i++)circ(x,86+i*39.6,436,14,'#fff',K,3);rr(x,40,444,1200,10,5,'#dfe5ee',K,3);rr(x,778,268,396,116,58,'#fff',DP,4)}),...two('cream',cream),...two('can',x=>XS.forEach((X,i)=>{rr(x,X-7,160,14,46,3,['#7fd6ff','#ffd257','#a8e08a','#c9a2ff'][i%4],K,3)})),...Object.assign({},...XS.map((X,i)=>({['l'+i]:x=>{circ(x,X,146,20,'rgba(255,200,90,.25)');P2(x,`M${X} 132C${X+11} 144 ${X+7} 158 ${X} 158S${X-11} 144 ${X} 132Z`,'#ffbd4a','#e5641c',2.5)}}))),dash:dash(976,326,20,9,'#8a6673'),mark:x=>{rr(x,806,391,94,34,17,DP)}},
 nodes:[SS('can',[['in',.26,0,.24,'b',{y:50,o:0}]]),SS('cake',[['in',0,0,.34,'b',{y:150,o:0}]]),SS('cream',[['wipe',.2,0,.4,'o']]),...XS.map((_,i)=>S('l'+i,[['in',R2(.56+i*.09),0,.18,'b',{s:-1}],['beat',R2(1.4+i*.05),0,.4,'l',{s:.16}],['beat',R2(2+i*.05),0,.4,'l',{s:.16}]],{only:[0,1]})),{k:'word',tr:[['in',.4,.08,.28,'b',{s:-1}],['beat',1.3,.08,.3,'l',{y:-12}]]},...score([834,906,1046,1118],326,66,up(.85)),{k:'mark',n:'mark',x:0,y:0,step:122,tx:47,fs:23,c:'#fff',tr:pop(1.05,.2)}]};
ROW.cake={calm:1,y:468,shape:HOLE.round,ring:[PK,5],name:'#4a2333',sub:DP,no:['ju',0,DP],chip:[DP,'#fff'],cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x+3,y+3,X-x-6,Y-y-6,28,cm?'#eef0f3':CR,cm?'#8d95a2':K,4);g.save();g.beginPath();g.roundRect(x+5,y+5,X-x-10,Y-y-10,26);g.clip();const n=Math.round((X-x)/38),w=(X-x)/n;let d=`M${x} ${y+9}`;for(let i=0;i<n;i++){const h=8+rnd(i)*9;d+=`q0 ${h} ${w/2} ${h}t${w/2} ${-h}`}P2(g,d+`V${y-10}H${x}Z`,cm?'#b6bdc8':PK);g.restore()}};}
}
