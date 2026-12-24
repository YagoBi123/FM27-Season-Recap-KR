// The goal scenes and scorer cells of the five shop sets of 12-24: crst 엠블럼, hanji 먹과 한지, pure 깔끔 화이트, dlab 데이터 분석실, metro 노선도.
// Loaded after art.js and rows.js, same rules as there.
const arcs=(x,X,Y,rs,c,w)=>rs.forEach(r=>circ(x,X,Y,r,null,c,w));

/* 엠블럼: the plate is the club colour, a crest drawn in thin lines turns into place behind the word */
{const L='rgba(255,255,255,.17)';
FX.crst={fonts:['p'],pad:8,tint:[['C','D'],['C','D'],['#46536e','#2b3550']],
 word:{fl:'p',fh:'p',gap:-.02,gh:-.03,x:106,y:310,w:640,h:138,ops:[[0,0,0,['#fff','#ffe08a','#fff']]]},
 num:{fl:'p',fh:'p',h:92,w:80,hot:[[0,0,0,['#fff','#ffe08a','#fff']]],dim:[[0,0,0,'#fff',.62]],roll:[1.15,.34]},
 art:{plate:(x,C,D)=>{rr(x,64,200,1152,246,6,C);rr(x,64,200,1152,246,6,'rgba(0,0,0,.14)');x.save();x.beginPath();x.roundRect(64,200,1152,246,6);x.clip();x.fillStyle='rgba(0,0,0,.34)';x.fillRect(64,416,1152,30);x.restore()},
  side:x=>{x.save();x.beginPath();x.rect(64,200,1152,216);x.clip();for(const d of[0,34]){x.beginPath();x.moveTo(792-d,190);x.lineTo(792-d,330);x.quadraticCurveTo(786-d,430,700-d,470);x.strokeStyle=L;x.lineWidth=9;x.stroke()}x.restore()},
  wheel:x=>{x.translate(300,308);arcs(x,0,0,[98,74],L,8);x.fillStyle=L;for(let i=0;i<4;i++){x.save();x.rotate(i*TAU/4);x.fillRect(-4,-94,8,90);x.restore()}},
  dash:x=>{circ(x,1000,292,7,'rgba(255,255,255,.75)');circ(x,1000,326,7,'rgba(255,255,255,.75)')},
  mark:(x,C)=>{rr(x,106,148,120,42,4,'#fff');ball(x,130,169,15)}},
 nodes:[S('plate',[['wipe',0,0,.32,'o']]),S('side',fade(.2,.3)),S('wheel',[['in',.12,0,.9,'o',{r:-150,o:0}]]),{k:'word',tr:[['in',.2,.05,.34,'o',{y:64,o:0}]]},...score([852,940,1056,1150],310,66,i=>[['in',.55+i*.05,0,.3,'o',{y:44,o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:132,tx:76,fs:28,c:'#14161b',tr:[['in',1,.14,.26,'o',{x:-30,o:0}]]}]};}

/* 먹과 한지: one stroke of ink across the paper, the word left white in it, a red seal struck last */
{const INK='#17130f',PAP='#efe6d2',RED='#a3201a';
// A stroke from x0 to x1: full in the middle, dry and split at the end where the brush lifts.
const stroke=(x,x0,x1,y0,y1,f,sd)=>{const n=Math.round((y1-y0)/3);x.fillStyle=f;for(let i=0;i<n;i++){const v=i/n-.5,e=Math.abs(v)*2,a=x0+Math.pow(e,4)*34+rnd(i*2+sd)*12,b=x1-Math.pow(e,3)*46-rnd(Math.floor(i/2)+sd+9)*66,y=y0+i*3+Math.sin(v*2)*2;x.fillRect(a,y,b-a,3.4);if(rnd(Math.floor(i/3)+sd+40)>.72)x.clearRect(b-150-rnd(i+sd)*120,y+.8,130,1.7)}};
const paper=(x,X,Y,w,h)=>{rr(x,X,Y,w,h,3,PAP);x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.lineWidth=1.4;for(let i=0;i<w/18;i++){const a=X+rnd(i+3)*w,b=Y+rnd(i+71)*h,q=rnd(i+9)*TAU;x.strokeStyle=i%2?'#e2d6bb':'#f8f1e2';x.beginPath();x.moveTo(a,b);x.quadraticCurveTo(a+Math.cos(q)*14,b+Math.sin(q)*14,a+Math.cos(q+.7)*26,b+Math.sin(q+.7)*26);x.stroke()}x.restore()};
const seal=(a,b,f=RED)=>x=>{x.translate(1160,390);x.rotate(-.05);rr(x,-41,-41,82,82,9,f);x.fillStyle=PAP;x.textAlign='center';x.textBaseline='middle';x.font='900 '+(b?35:25)+'px "Noto Serif KR"';if(b){x.fillText(a,0,-18);x.fillText(b,0,18)}else x.fillText(a,0,-1)};
FX.hanji={fonts:['dk','se'],pad:6,tint:[['C','D'],['C','D'],['#46536e','D']],
 word:{fl:'dk',fh:'dk',gap:0,gh:0,x:126,y:320,w:600,h:150,ops:[[0,0,0,[PAP,'#ffdf9a',PAP]]]},
 num:{fl:'se',fh:'se',h:78,w:74,hot:[[0,0,0,[RED,RED,INK]]],dim:[[0,0,0,'#7a6d58']],roll:[1.2,.3]},
 art:{paper:x=>paper(x,64,200,1152,246),ink:x=>stroke(x,80,826,222,420,INK,2),grey:x=>stroke(x,80,826,222,420,'#574f45',5),
  s0:seal('득','점'),s1:seal('활','약'),s2:seal('분','발','#6b6052'),e0:seal('GOAL'),e1:seal('STAR'),e2:seal('NEXT','','#6b6052'),dash:x=>rr(x,985,302,26,6,2,INK),
  mark:x=>{paper(x,106,146,122,44);x.strokeStyle=INK;x.lineWidth=2;x.strokeRect(109,149,116,38);circ(x,130,168,9,RED)}},
 nodes:[S('paper',[['wipe',0,0,.34,'o']]),S(['ink','ink','grey'],[['wipe',.24,0,.3,'o']]),{k:'word',whole:1,tr:[['wipe',.48,0,.46,'o']]},...score([876,946,1052,1138],300,60,i=>fade(.78+i*.05,.2)),S(['s0','s1','s2'],[['in',1.45,0,.16,'i',{s:.9,o:0}],['kick',1.61,0,.2,'l',{s:-.06}]],{lang:'ko'}),S(['e0','e1','e2'],[['in',1.45,0,.16,'i',{s:.9,o:0}],['kick',1.61,0,.2,'l',{s:-.06}]],{lang:'en'}),{k:'mark',n:'mark',x:0,y:0,step:134,tx:76,fs:28,c:INK,tr:[['in',1.05,.14,.24,'o',{o:0,y:14}]]}]};
ROW.hanji={y:466,shape:HOLE.sq(3),ring:[INK,3],name:INK,sub:RED,no:['se',0,INK],chip:[RED,PAP],cell:(g,x,y,X,Y,C,D,m)=>{paper(g,x,y,X-x,Y-y);g.fillStyle=INK;for(let i=0;i<4;i++)g.fillRect(x+(m?160:140)+i*3,Y-16+i*2.4,X-x-(m?190:166)-rnd(i+(m?1:7))*46,2.6)}};}

/* 깔끔 화이트: a black dot opens into a long pill, a blue ring closes round the ball */
{const B='#2f8fff',K='#0a0a0c';
FX.pure={fonts:['p'],pad:4,tint:[['C','D'],['C','D'],['C','D']],
 word:{fl:'p',fh:'p',gap:-.025,gh:-.035,x:320,y:322,w:456,h:114,ops:[[0,0,0,['#fff','#fff','#d4d4da']]]},
 num:{fl:'p',fh:'p',h:84,w:72,hot:[[0,0,0,['#fff','#fff','#fff']]],dim:[[0,0,0,'#8e8e93']],roll:[1.15,.3]},
 art:{cap0:x=>{x.beginPath();x.arc(187,323,123,Math.PI/2,Math.PI*1.5);x.lineTo(188,200);x.lineTo(188,446);x.closePath();x.fillStyle=K;x.fill()},cap1:x=>{x.beginPath();x.arc(1093,323,123,-Math.PI/2,Math.PI/2);x.lineTo(1092,446);x.lineTo(1092,200);x.closePath();x.fillStyle=K;x.fill()},mid:x=>{x.fillStyle=K;x.fillRect(186,200,908,246)},
  rail:x=>circ(x,190,323,82,null,'#2c2c31',15),ring:x=>{x.beginPath();x.arc(190,323,82,-Math.PI/2,Math.PI*1.18);x.strokeStyle=B;x.lineWidth=15;x.lineCap='round';x.stroke()},ring2:x=>{x.beginPath();x.arc(190,323,82,-Math.PI/2,Math.PI*1.18);x.strokeStyle='#8e8e93';x.lineWidth=15;x.lineCap='round';x.stroke()},ring3:x=>circ(x,190,323,82,null,'#ffcf4a',15),
  ball:x=>ball(x,190,323,50),dash:x=>{circ(x,1000,306,7,'#8e8e93');circ(x,1000,340,7,'#8e8e93')},mark:x=>{rr(x,322,140,122,46,23,K);circ(x,346,163,9,'#ffcf4a')}},
 nodes:[S('cap0',[['in',0,0,.12,'o',{o:0}],['in',.1,0,.42,'o',{x:453}]]),S('cap1',[['in',0,0,.12,'o',{o:0}],['in',.1,0,.42,'o',{x:-453}]]),S('mid',[['in',.1,0,.42,'o',{sx:-1}]]),S('rail',fade(.4,.2)),S(['ring','ring3','ring2'],[['in',.44,0,.7,'o',{r:-250,o:0}]]),S('ball',[['in',.42,0,.34,'b',{s:-1}]]),
  {k:'word',tr:[['in',.4,.05,.34,'o',{y:26,o:0}]]},...score([856,936,1056,1136],322,60,i=>[['in',.62+i*.05,0,.3,'o',{y:22,o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:134,tx:76,fs:28,c:'#fff',tr:[['in',1,.14,.24,'o',{o:0,y:16}]]}]};
ROW.pure={y:466,shape:HOLE.round,ring:['#fff',0],name:'#1d1d1f',sub:'#0060cc',no:['p',0,'#1d1d1f'],chip:['#0a6fe0','#fff'],cell:(g,x,y,X,Y)=>rr(g,x,y,X-x,Y-y,(Y-y)/2,'#f5f5f7')};}

/* 데이터 분석실: deep purple, the ball runs across the pitch board into the goal and the cells it crossed light up */
{const V='#1c0e2f',PK='#ff6fa8',CELL=[[250,'#54255c'],[288,'#8a2f70'],[326,'#c24084']],pit=x=>{x.strokeStyle='#8d79ab';x.lineWidth=2.5;x.strokeRect(92,240,272,166);x.beginPath();x.moveTo(182,240);x.lineTo(182,406);x.stroke();x.strokeRect(312,282,52,82);x.strokeRect(343,304,21,38);circ(x,182,323,24,null,'#8d79ab',2.5)};
FX.dlab={fonts:['bs','bh'],pad:4,tint:[['C','D'],['C','D'],['C','D']],
 word:{fl:'bs',fh:'bh',gap:-.008,gh:0,x:392,y:323,w:414,h:164,ops:[[0,0,0,[PK,'#ffd21f','#b9a8d4']]]},
 num:{fl:'bs',fh:'bs',h:118,w:78,hot:[[0,0,0,['#fff','#fff','#fff']]],dim:[[0,0,0,'#fff',.85]],roll:[1.2,.28]},
 art:{plate:x=>{rr(x,64,200,1152,246,0,V);x.fillStyle=PK;x.fillRect(64,200,1152,6)},pit,c0:x=>{x.fillStyle=CELL[0][1];x.fillRect(236,284,38,78)},c1:x=>{x.fillStyle=CELL[1][1];x.fillRect(274,284,38,78)},c2:x=>{x.fillStyle=CELL[2][1];x.fillRect(312,284,50,78)},ball:x=>ball(x,352,323,17),
  box:x=>{x.fillStyle='#7d2f68';x.fillRect(834,232,166,182);x.fillStyle='#43254f';x.fillRect(1004,232,186,182)},dash:x=>rr(x,1000,232,4,182,0,V),mark:x=>{rr(x,398,150,122,42,0,V);x.fillStyle='#ffd21f';x.fillRect(398,150,8,42)}},
 nodes:[S('plate',[['wipe',0,0,.28,'o']]),S('pit',[['wipe',.16,0,.4,'l']]),S('c0',fade(.5,.12)),S('c1',fade(.62,.12)),S('c2',fade(.74,.12)),S('ball',[['in',.3,0,.52,'l',{x:-236,y:46,r:-500}],['kick',.82,0,.3,'l',{s:.5}]]),{k:'word',tr:[['in',.3,.05,.26,'o',{sy:-1}]]},S('box',[['wipe',.56,0,.3,'o']]),
  ...score([876,952,1052,1140],323,64,i=>fade(.76+i*.04,.14)),{k:'mark',n:'mark',x:0,y:0,step:130,tx:66,fs:27,c:'#fff',tr:[['wipe',1.05,.14,.2,'o']]}]};
ROW.dlab={y:466,shape:HOLE.sq(0),ring:[PK,3],name:'#fff',sub:PK,no:['bs',0,'#fff'],chip:['#ffd21f',V],cell:(g,x,y,X,Y,C,D,m)=>{g.fillStyle=V;g.fillRect(x,y,X-x,Y-y);const c=m?['#54255c','#8a2f70','#c24084','#ff6fa8']:['#352048','#4a2a5c','#6a3570','#8a4585'];c.forEach((k,i)=>{g.fillStyle=k;g.fillRect(x+(X-x)*i/4,Y-9,(X-x)/4+1,9)})}};}

/* 노선도: the club line runs in from the left, stops at the goal station and goes on to the score */
{const BL='#1f4fd8',GN='#00794a';
FX.metro={fonts:['p'],pad:4,tint:[[BL,GN],['#c43a10',GN],['#8a1f3f',GN]],
 word:{fl:'p',fh:'p',gap:-.02,gh:-.035,x:202,y:323,w:500,h:104,ops:[[0,0,0,'#0f1420']]},
 num:{fl:'p',fh:'p',h:66,w:62,hot:[[0,0,0,'#fff']],dim:[[0,0,0,'#fff',.8]],roll:[1.2,.3]},
 art:{plate:x=>{rr(x,64,200,1152,246,4,'#fff')},line:(x,C)=>{x.fillStyle=C;x.fillRect(64,279,1152,88)},cap:(x,C)=>rr(x,157,227,590,192,96,'#fff',C,18),stop:(x,C)=>circ(x,850,323,53,'#fff',C,14),stop2:(x,C)=>circ(x,1150,323,53,'#fff',C,14),foot:x=>{x.fillStyle='#c9ced8';x.fillRect(770,226,420,4);x.fillRect(770,416,420,4)},train:x=>{rr(x,560,268,300,110,30,'#0f1420');rr(x,800,284,44,40,8,'#ffd23f');for(let i=0;i<4;i++)rr(x,584+i*52,286,40,36,6,'#dfe6f2')},
  dash:x=>{circ(x,1000,309,6,'#fff');circ(x,1000,337,6,'#fff')},mark:(x,C)=>{rr(x,202,146,122,44,22,'#fff',C,6);circ(x,226,168,8,C)}},
 nodes:[S('plate',[['in',0,0,.2,'o',{sy:-1}]]),S('foot',fade(.3,.2)),S('line',[['wipe',.12,0,.62,'l']]),S('train',[['in',.12,0,.62,'l',{x:-760}],['out',.7,0,.4,'i',{x:760}],['out',.98,0,.1,'l',{o:0}]]),S('cap',[['in',.46,0,.32,'b',{s:-1}]]),{k:'word',tr:[['in',.62,.04,.24,'o',{y:18,o:0}]]},S('stop',pop(1,.24)),S('stop2',pop(1.1,.24)),...score([850,944,1056,1150],323,64,i=>fade(1.02+i*.04,.16)),{k:'mark',n:'mark',x:0,y:0,step:136,tx:76,fs:28,c:'#0f1420',tr:[['in',1.15,.14,.24,'b',{s:-1}]]}]};
ROW.metro={y:466,shape:HOLE.round,ring:['C',8],name:'#0f1420',sub:'C',no:['p',0,'C'],chip:[GN,'#fff'],tint:[[BL,GN],['#c43a10',GN],['#8a1f3f',GN]],cell:(g,x,y,X,Y,C,D,m)=>{rr(g,x,y,X-x,Y-y,4,'#fff');g.fillStyle=C;g.fillRect(x+(m?152:136),Y-18,X-x-(m?152:136),9);circ(g,X-40,Y-13.5,8,'#fff',C,5)}};}

ROW.crst={y:466,shape:HOLE.sq(4),ring:['#fff',0],name:'#fff',sub:'#ffe08a',no:['p',0,'#ffe08a'],chip:['#ffe08a','#14161b'],cell:(g,x,y,X,Y,C,D,m)=>{rr(g,x,y,X-x,Y-y,6,m?C:'#1b2236');if(m)rr(g,x,y,X-x,Y-y,6,'rgba(0,0,0,.24)');g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,6);g.clip();arcs(g,X-60,y+62,[84,62],'rgba(255,255,255,.13)',7);g.restore()}};
