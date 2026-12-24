// The goal scenes and scorer cells of 잉글랜드 중계 (isle), 유럽 대항전 중계 (nova) and 축구 게임 카드 (fcut). Same rules as art.js and rows.js.

/* 잉글랜드 중계: the club bar with the crest standing over it, the clock on a purple tab, the score in both colours */
{const{PV,LIME,shards,crown,bolt,box,clip,PO}=CAST,WH=[[0,0,0,'#fff']],half=(x,X,w,c,r)=>{box(x,X,352,w,64,r,c);clip(x,X,352,w,64,r,()=>shards(x,X,352,w,64,'#fff',1.4,.16))};
FX.isle={fonts:['fg','p'],pad:6,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],
 word:{fl:'fg',fh:'p',gap:-.02,gh:-.04,x:640,y:266,w:530,h:96,ops:WH},
 num:{fl:'fg',fh:'fg',h:52,w:66,hot:WH,dim:[[0,0,0,'#fff',.8]],roll:[1.2,.3]},
 art:{band:(x,C)=>{box(x,64,202,1152,128,[12,12,0,0],C);clip(x,64,202,1152,128,[12,12,0,0],()=>{shards(x,64,202,1152,128,'#fff',1.9,.13);bolt(x,372,202,200,128)})},
  tab:x=>box(x,330,330,380,86,[0,0,20,20],PV),l:(x,C)=>half(x,768,212,C,[14,0,0,14]),r:(x,C,D)=>half(x,980,212,D,[0,14,14,0]),em:x=>crown(x,980,388,72),ball:x=>ball(x,132,266,40),
  sheen:x=>poly(x,[[70,202],[150,202],[110,330],[30,330]],'rgba(255,255,255,.35)'),
  mark:x=>{box(x,640,146,118,42,0,'#fff');box(x,640,146,8,42,0,LIME);x.fillStyle=PO(x,640,146,8,42);x.fillRect(640,146,8,42)}},
 nodes:[S('band',[['wipe',0,0,.36,'o']]),S('tab',[['in',.28,0,.32,'o',{y:-86,o:0}]]),{k:'text',min:1,x:520,y:383,fs:50,c:'#fff',al:'center',tr:fade(.46,.16)},S('ball',[['in',.2,0,.5,'o',{x:-120,r:-300,o:0}]]),{k:'crest',side:2,x:520,y:262,d:176,tr:[['in',.18,0,.42,'b',{s:-1}]]},
  {k:'word',tr:[['in',.34,.05,.34,'o',{y:70,o:0}]]},S('l',[['wipe',.72,0,.3,'o']]),S('r',[['wipe',.82,0,.3,'o']]),S('em',pop(1,.26)),...score([792,884,1076,1168],384,86,i=>[['in',.95+i*.04,0,.28,'o',{y:26,o:0}]]).slice(0,4),S('sheen',[['in',1.35,0,.01,'l',{o:0}],['in',1.35,0,.6,'l',{x:0}],['out',1.35,0,.6,'l',{x:1060}],['out',1.8,0,.14,'l',{o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:128,tx:64,fs:27,c:PV,tr:[['in',1.05,.12,.24,'o',{y:30,o:0}]]}]};

ROW.isle={y:444,shape:HOLE.sq([0,20,20,0]),ring:['#fff',0],name:'#fff',sub:PV,no:['fg',0,'#fff'],chip:[LIME,PV],x:0,cell:(g,x,y,X,Y,C,D,m)=>{const a=m?C:D;g.fillStyle=a;g.fillRect(x,y+4,X-x,66);shards(g,x,y+4,X-x,66,'#fff',1.6,.13);const f=g.createLinearGradient(x,0,X,0);f.addColorStop(.7,'#fff');f.addColorStop(1,'#e9e4ec');g.fillStyle=f;g.fillRect(x,y+70,X-x,44)}};}

/* 유럽 대항전 중계: the white clock with the ball of stars, the blue bar with a rainbow edge, the light of the stars behind the score */
{const{deep,lights,bar,starball,outline,box}=CAST,NV='#05045c',TE='#4fe0e8',WH=[[0,0,0,'#fff']],panel=(x,k)=>deep(x,64,322,1152,124,()=>{lights(x,1186,264,240,12,11,2);lights(x,560,560,250,0,11,2);if(k){x.fillStyle='rgba(20,24,40,.55)';x.fillRect(64,322,1152,124)}});
FX.nova={fonts:['hi','p','an'],pad:6,tint:[['C','D'],['C','D'],['#5a6480','#2b3142']],
 word:{fl:'hi',fh:'p',gap:.01,gh:-.03,x:720,y:250,w:470,h:72,ops:WH},
 num:{fl:'an',fh:'an',h:86,w:86,hot:WH,dim:[[0,0,0,'#fff',.82]],roll:[1.2,.3]},
 art:{sq:x=>{box(x,64,200,106,100,0,'#0a0aa6');starball(x,117,250,78)},clock:x=>box(x,170,200,300,100,0,'#fff'),bar:(x,C)=>bar(x,510,200,706,100,C),chev:x=>{x.strokeStyle='#2f4dff';x.lineWidth=3;x.beginPath();x.moveTo(676,200);x.lineTo(708,250);x.lineTo(676,300);x.stroke()},
  panel:x=>panel(x,0),panelc:x=>panel(x,1),rule:x=>{x.fillStyle=TE;x.fillRect(104,364,6,44)},dash:x=>rr(x,911,379,28,11,2,'#fff'),mark:x=>{rr(x,510,142,124,44,0,'#fff');x.fillStyle='#1a35ff';x.fillRect(510,142,8,44)}},
 nodes:[S('sq',[['in',0,0,.3,'o',{x:-60,o:0}]]),S('clock',[['wipe',.1,0,.3,'o']]),{k:'text',min:1,x:320,y:250,fs:62,c:'#0a0a28',al:'center',tr:fade(.3,.16)},S('bar',[['wipe',.18,0,.42,'o']]),S('chev',fade(.5,.16)),{k:'crest',side:2,x:606,y:250,d:124,tr:[['in',.4,0,.4,'b',{s:-1}]]},{k:'word',tr:[['in',.46,.05,.34,'o',{y:60,o:0}]]},
  S(['panel','panel','panelc'],[['wipe',.7,0,.42,'o']]),S('rule',fade(.95,.2)),{k:'text',n:'@head',x:128,y:386,fs:38,c:TE,al:'left',tr:fade(1,.2)},...score([700,834,1016,1150],385,96,i=>[['in',.92+i*.04,0,.3,'o',{y:30,o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:134,tx:68,fs:28,c:'#0a0a50',tr:[['wipe',1.1,.13,.22,'o']]}]};
ROW.nova={y:460,shape:HOLE.sq(0),ring:['#fff',0],name:'#fff',sub:TE,no:['an',0,'#fff'],chip:['#fff','#0a0a50'],cell:(g,x,y,X,Y,C,D,m)=>deep(g,x,y,X-x,Y-y,()=>{lights(g,X-20,y-50,190,m?12:30,9,1.6)})};}

/* 축구 게임 카드: the stage of an opening, the club's card turning over between two boards */
{const{stage,navy}=CAST,GN='#1fe06a',WH=[[0,0,0,'#fff']],st=(x,C,D)=>stage(x,64,146,1152,300,{floor:254,C,D,sparks:90}),words=s=>x=>txt(x,s,640,402,23,'#fff');
FX.fcut={fonts:['mo','p'],pad:6,tint:[['#1c2d9a','#6a2fc0'],['#9a7424','#8a5f16'],['#465270','#4a5468']],
 word:{fl:'mo',fh:'p',gap:-.03,gh:-.045,x:92,y:300,w:396,h:118,ops:WH},
 num:{fl:'mo',fh:'mo',h:58,w:80,hot:[[0,0,0,GN]],dim:WH,roll:[1.3,.3]},
 art:{st,card:x=>navy(x,538,152,204,96),shine:x=>poly(x,[[560,160],[590,160],[560,420],[530,420]],'rgba(255,255,255,.55)'),k0:words('골 추가'),k1:words('특별한 골'),k2:words('다시 한 번'),e0:words('GOAL ADDED'),e1:words('SPECIAL'),e2:words('GO AGAIN'),dash:x=>rr(x,973,318,26,9,2,'#fff'),
  mark:x=>{rr(x,92,164,120,42,4,'#13141c');x.fillStyle=GN;x.fillRect(92,164,8,42)}},
 nodes:[S('st',[['in',0,0,.3,'o',{sy:-1}]]),S('card',[['in',.2,0,.5,'b',{sx:-1}],['in',.2,0,.5,'o',{y:-36}]]),{k:'crest',side:2,x:640,y:234,d:112,tr:[['in',.3,0,.4,'b',{sx:-1}]]},S(['k0','k1','k2'],fade(.72,.2),{lang:'ko'}),S(['e0','e1','e2'],fade(.72,.2),{lang:'en'}),S('shine',[['in',.8,0,.01,'l',{o:0}],['out',.8,0,.45,'l',{x:170}],['out',1.15,0,.1,'l',{o:0}]]),
  {k:'word',tr:[['in',.5,.05,.34,'o',{y:70,o:0}]]},...score([838,916,1056,1134],322,74,i=>[['in',.9+i*.05,0,.3,'o',{y:26,o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:124,tx:66,fs:27,c:'#fff',tr:[['in',1.1,.13,.24,'o',{y:20,o:0}]]}]};

ROW.fcut={y:460,shape:HOLE.sq(6),ring:['#e9eefc',4],name:'#fff',sub:GN,no:['mo',0,'#fff'],chip:[GN,'#07150c'],cell:(g,x,y,X,Y,C,D,m)=>{rr(g,x,y,X-x,Y-y,0,'#13141c');rr(g,x+1.5,y+1.5,X-x-3,Y-y-3,0,null,'#1f6f74',3);const f=(a,b,Q,cs)=>{const q=g.createLinearGradient(a,0,b,0);cs.forEach((c,i)=>q.addColorStop(i/(cs.length-1),c));g.fillStyle=q;g.fillRect(a,Q,b-a,3)};f(x+(X-x)*.2,x+(X-x)*.62,y,['#1f6f74','#c9ffe0','#3dffa8','#1f6f74']);f(x+(X-x)*.46,x+(X-x)*.86,Y-3,['#1f6f74','#5a8bff','#c9d6ff','#1f6f74'])}};}
