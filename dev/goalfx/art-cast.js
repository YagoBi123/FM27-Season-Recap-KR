// The goal scenes and scorer cells of 잉글랜드 중계 (isle), 유럽 대항전 중계 (nova) and 축구 게임 카드 (fcut). Same rules as art.js and rows.js.

// What stands in for the O of GOAL!, by club: our own small drawings of what a town or a ground is known for, never a badge. White on the club's
// colour, C for the lines cut into them. A club that is not listed gets the ball and the first three letters of its name.
const CLUBS=[['MCI','moon','mancity','manchestercity','맨시티','맨체스터시티','맨체스터c'],['MUN','fork','manutd','manunited','manchesterunited','manufc','맨유','맨체스터유나이티드','맨체스터u'],['ARS','cannon','arsenal','아스널','아스날'],['AVL','','astonvilla','애스턴','아스톤'],['BHA','wave','brighton','브라이튼'],['BOU','cherry','bournemouth','afcbournemouth','본머스','afc본머스'],['BRE','bee','brentford','브렌트포드','브렌트퍼드'],['CHE','','chelsea','첼시'],['COV','','coventry','코번트리','코벤트리'],['CRY','','crystalpalace','크리스탈','크리스털'],['EVE','tower','everton','에버턴','에버튼'],['FUL','house','fulham','풀럼','풀햄'],['HUL','paw','hull','헐'],['IPS','shoe','ipswich','입스위치'],['LEE','rose','leeds','리즈'],['LIV','','liverpool','리버풀'],['NEW','stripe','newcastle','뉴캐슬'],['NFO','tree','nott','노팅엄','노팅험'],['SUN','stripe','sunderland','선덜랜드'],['TOT','','tottenham','spurs','토트넘'],['WHU','hammer','westham','웨스트햄'],['WBA','','westbrom','웨스트브롬','웨스트브로미치'],['WOL','','wolv','울버햄','울브스'],['BIR','globe','birmingham','버밍엄','버밍험'],['BLB','rose','blackburn','블랙번'],['POR','moon','portsmouth','포츠머스'],['BUR','','burnley','번리'],['LEI','','leicester','레스터'],['SOU','','southampton','사우샘프턴','사우스햄튼','사우샘프톤'],['SHU','','sheffieldunited','sheffutd','sheffieldutd','셰필드유나이티드'],['SHW','','sheffieldwed','sheffwed','셰필드웬즈데이'],['NOR','','norwich','노리치'],['QPR','','qpr','queenspark','퀸즈파크','퀸스파크'],['BRA','','bradford','브래드퍼드','브래드포드']];
const CLUBART=(()=>{const T=Math.PI*2,W='#fff',P=(x,d,c=W,w)=>{const p=new Path2D(d);if(w){x.lineWidth=w;x.strokeStyle=c;x.stroke(p)}else{x.fillStyle=c;x.fill(p)}},O=(x,a,b,r,c=W)=>{x.beginPath();x.arc(a,b,r,0,T);x.fillStyle=c;x.fill()},disc=(x,f)=>{x.save();x.beginPath();x.arc(50,50,47,0,T);x.fillStyle=W;x.fill();x.clip();f();x.restore()};
return{ball:x=>ball(x,50,50,46),
moon:(x,C)=>{disc(x,()=>{x.globalAlpha=.34;O(x,34,34,11,C);O(x,66,28,6,C);O(x,62,62,14,C);O(x,30,68,7,C);O(x,80,48,5,C);O(x,46,84,6,C);x.globalAlpha=.2;P(x,'M50 0A50 50 0 0 1 50 100A64 64 0 0 0 50 0z',C)})},
globe:(x,C)=>{disc(x,()=>{for(const d of['M50 0V100','M0 50H100','M8 26H92','M8 74H92','M50 3C18 26 18 74 50 97','M50 3C82 26 82 74 50 97'])P(x,d,C,5)})},
fork:x=>{P(x,'M50 40V97',W,9);P(x,'M22 18V38Q22 56 50 56T78 38V18M50 56V14',W,9);for(const a of[22,50,78]){const y=a===50?0:6;P(x,`M${a-11} ${y+20}L${a} ${y-1}L${a+11} ${y+20}z`)}},
cannon:(x,C)=>{x.save();x.translate(38,60);x.rotate(-.33);P(x,'M-28-15H-20L50-12V-17H58V15H50V10L-20 15H-28Q-38 0-28-15z');x.restore();P(x,'M30 66 4 92H18L46 74z');O(x,46,72,24);O(x,46,72,16,C);for(let i=0;i<4;i++){x.save();x.translate(46,72);x.rotate(i*Math.PI/4);x.fillStyle=W;x.fillRect(-2.5,-18,5,36);x.restore()}O(x,46,72,6)},
wave:(x,C)=>{disc(x,()=>{P(x,'M-6 62Q10 46 26 62T58 62T90 62T122 62V110H-6z',C);P(x,'M-6 80Q10 64 26 80T58 80T90 80T122 80',W,6);O(x,50,34,14,C);x.save();x.beginPath();x.rect(0,0,100,50);x.clip();for(let i=0;i<7;i++){x.save();x.translate(50,34);x.rotate(-Math.PI/2+(i-3)*.52);x.fillStyle=C;x.fillRect(19,-2.500,9,5);x.restore()}x.restore()})},
cherry:(x,C)=>{P(x,'M30 60Q36 28 66 8Q66 34 72 56',W,6);P(x,'M64 10Q82-2 98 10Q84 26 64 10z');O(x,28,74,23);O(x,73,71,23);x.globalAlpha=.5;P(x,'M14 72Q16 62 24 60M59 69Q61 59 69 57',C,5);x.globalAlpha=1},
bee:(x,C)=>{for(let i=0;i<8;i++){x.save();x.translate(50,50);x.rotate(i*Math.PI/4);x.beginPath();x.ellipse(0,-33,11.500,16,0,0,T);x.fillStyle=W;x.fill();x.restore()}O(x,50,50,25,C);O(x,50,50,20);for(const y of[41,50,59]){x.fillStyle=C;x.fillRect(33,y-2.200,34,4.400)}},
tower:(x,C)=>{P(x,'M50 0 84 40H72V52H86V98H14V52H28V40H16z');P(x,'M42 98V78A8 8 0 0 1 58 78V98z',C);x.fillStyle=C;x.fillRect(34,43,32,5);x.fillRect(24,60,8,16);x.fillRect(68,60,8,16);x.fillRect(46,54,8,12)},
house:(x,C)=>{P(x,'M50 10 100 50 92 58 86 53V94H14V53L8 58 0 50z');x.fillStyle=C;for(const a of[24,43,62])x.fillRect(a,60,14,12);x.fillRect(43,78,14,16);P(x,'M50 24 66 38H34z',C)},
paw:x=>{P(x,'M50 46C68 46 86 68 82 84C78 98 62 90 50 90S22 98 18 84C14 68 32 46 50 46z');for(const[a,b,r]of[[14,44,-.4],[35,20,-.15],[65,20,.15],[86,44,.4]]){x.save();x.translate(a,b);x.rotate(r);x.beginPath();x.ellipse(0,0,11,16,0,0,T);x.fillStyle=W;x.fill();x.restore()}},
shoe:(x,C)=>{P(x,'M22 90C4 64 4 12 50 12S96 64 78 90',W,20);for(const[a,b]of[[17,66],[17,42],[31,21],[69,21],[83,42],[83,66]])O(x,a,b,3.600,C)},
rose:(x,C)=>{for(let i=0;i<5;i++){x.save();x.translate(50,50);x.rotate(i*T/5);P(x,'M0 0C-32-14-28-48-9-47Q-3-46 0-41Q3-46 9-47C28-48 32-14 0 0z');P(x,'M-6-32Q0-22 6-32',C,3);x.restore()}for(let i=0;i<5;i++){x.save();x.translate(50,50);x.rotate(i*T/5);P(x,'M0-6V-30',C,3);x.restore()}O(x,50,50,13,C);O(x,50,50,8.500)},
stripe:(x,C)=>{disc(x,()=>{x.fillStyle=C;for(const a of[15,43,71])x.fillRect(a,0,14,100)});x.beginPath();x.arc(50,50,44,0,T);x.lineWidth=7;x.strokeStyle=W;x.stroke()},
tree:(x,C)=>{P(x,'M50 0 72 28H62L82 52H68L92 80H8L32 52H18L38 28H28z');x.fillStyle=W;x.fillRect(43,78,14,20);P(x,'M50 24V80M50 50 38 40M50 62 64 50',C,3.500)},
hammer:x=>{for(const m of[1,-1]){x.save();x.translate(50,54);x.scale(m,1);x.rotate(.68);x.fillStyle=W;x.fillRect(-4.500,-34,9,82);x.beginPath();x.roundRect(-22,-50,44,21,4);x.fill();x.restore()}}}})();
const clubArt=(x,k,X,Y,s,C)=>{x.save();x.translate(X,Y);x.scale(s/100,s/100);x.lineCap='butt';x.lineJoin='miter';CLUBART[k](x,C);x.restore()};

/* 잉글랜드 중계: one block round the middle of the screen (goal-block-v1, jacob's 7.3.0 match 12-26): crest, GOAL! and the clock on the club bar, the score
   in both colours right under it, as wide as the two names below (238 to 1042). */
{const{PV,LIME,shards,crown,bolt,box,clip,PO}=CAST,WH=[[0,0,0,'#fff']],half=(x,X,w,c,r)=>{box(x,X,358,w,72,r,c);clip(x,X,358,w,72,r,()=>shards(x,X,358,w,72,'#fff',1.4,.16))};
FX.isle={fonts:['fg','p'],pad:6,clubs:CLUBS,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],
 word:{fl:'fg',fh:'p',gap:-.02,gh:-.04,x:320,y:294,w:640,h:98,ops:WH},
 num:{fl:'fg',fh:'fg',h:52,w:66,hot:WH,dim:[[0,0,0,'#fff',.8]],roll:[1.2,.3]},
 art:{band:(x,C)=>{box(x,64,230,1152,128,12,C);clip(x,64,230,1152,128,12,()=>shards(x,64,230,1152,128,'#fff',1.9,.13))},
  tab:x=>clip(x,64,230,1152,128,12,()=>poly(x,[[1036,230],[1216,230],[1216,358],[996,358]],PV)),l:(x,C)=>half(x,238,402,C,[0,0,0,12]),r:(x,C,D)=>half(x,640,402,D,[0,0,12,0]),em:x=>crown(x,640,398,72),...Object.fromEntries(Object.keys(CLUBART).map(k=>['m-'+k,(x,C)=>clubArt(x,k,700,500,88,C)])),
  sheen:x=>poly(x,[[70,230],[150,230],[110,358],[30,358]],'rgba(255,255,255,.35)'),
  mark:x=>{box(x,453,176,118,42,0,'#fff');x.fillStyle=PO(x,453,176,8,42);x.fillRect(453,176,8,42)}},
 nodes:[S('band',[['wipe',0,0,.36,'o']]),S('tab',[['in',.28,0,.32,'o',{x:60,o:0}]]),{k:'text',min:1,x:1114,y:294,fs:52,c:'#fff',al:'center',tr:fade(.46,.16)},{k:'crest',side:2,x:176,y:292,d:156,tr:[['in',.18,0,.42,'b',{s:-1}]]},
  {k:'word',tr:[['in',.34,.05,.34,'o',{y:70,o:0}]]},S('l',[['wipe',.72,0,.3,'o']]),S('r',[['wipe',.82,0,.3,'o']]),S('em',pop(1,.26)),...score([292,470,810,988],394,64,i=>[['in',.95+i*.04,0,.28,'o',{y:26,o:0}]]).slice(0,4),S('sheen',[['in',1.35,0,.01,'l',{o:0}],['in',1.35,0,.6,'l',{x:0}],['out',1.35,0,.6,'l',{x:1060}],['out',1.8,0,.14,'l',{o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:128,tx:64,fs:27,c:PV,tr:[['in',1.05,.12,.24,'o',{y:30,o:0}]]}]};

ROW.isle={y:440,shape:HOLE.sq([0,20,20,0]),ring:['#fff',0],name:'#fff',sub:PV,no:['fg',0,'#fff'],chip:[LIME,PV],x:0,cell:(g,x,y,X,Y,C,D,m)=>{const a=m?C:D;g.fillStyle=a;g.fillRect(x,y+4,X-x,66);shards(g,x,y+4,X-x,66,'#fff',1.6,.13);const f=g.createLinearGradient(x,0,X,0);f.addColorStop(.7,'#fff');f.addColorStop(1,'#e9e4ec');g.fillStyle=f;g.fillRect(x,y+70,X-x,44)}};}

/* 유럽 대항전 중계: the blue bar that ends in the club's colour, the clock inside a white star, the light of the stars behind the score */
{const{deep,lights,star5,box}=CAST,TE='#5fe8f0',NV='#07077c',WH=[[0,0,0,'#fff']],arrow=(x,w,c)=>poly(x,[[64,204],[64+w,204],[64+w+58,264],[64+w,324],[64,324]],c),panel=(x,k)=>deep(x,330,330,886,100,()=>{lights(x,1160,250,250,12,12,2.2);if(k){x.fillStyle='rgba(20,24,40,.55)';x.fillRect(330,330,886,100)}});
FX.nova={fonts:['mo','p'],pad:6,tint:[['C','D'],['C','D'],['#5a6480','#2b3142']],
 word:{fl:'mo',fh:'p',gap:-.02,gh:-.03,x:392,y:264,w:500,h:92,ops:WH},
 num:{fl:'mo',fh:'mo',h:62,w:74,hot:WH,dim:[[0,0,0,'#fff',.82]],roll:[1.2,.3]},
 art:{bar:x=>{const g=x.createLinearGradient(0,204,0,324);g.addColorStop(0,'#2140f6');g.addColorStop(1,'#0a12b4');x.fillStyle=g;x.fillRect(64,204,1152,120);x.fillStyle='#7fb0ff';x.fillRect(64,200,1152,4)},edge:(x,C)=>{arrow(x,250,'rgba(255,255,255,.3)');arrow(x,226,C)},
  star:x=>{const p=star5(1072,274,126,0,.16,.52);x.save();x.shadowColor='rgba(130,180,255,.95)';x.shadowBlur=26;x.fillStyle='#fff';x.fill(p);x.restore()},
  panel:x=>panel(x,0),panelc:x=>panel(x,1),dash:x=>box(x,585,375,26,10,2,'#fff'),mark:x=>{box(x,392,146,124,44,0,'#fff');box(x,392,146,8,44,0,'#1a35ff')}},
 nodes:[S('bar',[['wipe',0,0,.4,'o']]),S('edge',[['in',.14,0,.36,'o',{x:-120,o:0}]]),S(['panel','panel','panelc'],[['wipe',.62,0,.42,'o']]),S('star',[['in',.26,0,.44,'b',{s:-1}]]),{k:'text',min:1,x:1072,y:282,fs:56,c:NV,al:'center',tr:fade(.6,.16)},{k:'crest',side:2,x:178,y:264,d:140,tr:[['in',.3,0,.4,'b',{s:-1}]]},{k:'word',tr:[['in',.4,.05,.34,'o',{y:70,o:0}]]},
  ...score([400,508,688,796],380,82,i=>[['in',.84+i*.04,0,.3,'o',{y:30,o:0}]]),{k:'mark',n:'mark',x:0,y:0,step:134,tx:68,fs:28,c:'#0a0a50',tr:[['wipe',1.1,.13,.22,'o']]}]};
ROW.nova={y:460,shape:HOLE.sq(0),ring:['#fff',0],name:'#fff',sub:TE,no:['mo',0,'#fff'],chip:['#fff','#0a0a50'],cell:(g,x,y,X,Y,C,D,m)=>deep(g,x,y,X-x,Y-y,()=>{lights(g,X-20,y-50,190,m?12:30,9,1.6)})};}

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
