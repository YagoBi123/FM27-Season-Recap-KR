// The goal scenes and scorer cells of 잉글랜드 중계 (isle); the other broadcast sets are drawn in art-comp.js. Same rules as art.js and rows.js.

// What stands in for the O of GOAL!, by club: our own small drawings of what a town or a ground is known for, never a badge. Purple on the
// green of the plate, C for the lines cut into them. A club that is not listed gets the ball and the first three letters of its name.
const CLUBS=[['MCI','moon','mancity','manchestercity','맨시티','맨체스터시티','맨체스터c'],['MUN','fork','manutd','manunited','manchesterunited','manufc','맨유','맨체스터유나이티드','맨체스터u'],['ARS','cannon','arsenal','아스널','아스날'],['AVL','','astonvilla','애스턴','아스톤'],['BHA','wave','brighton','브라이튼'],['BOU','cherry','bournemouth','afcbournemouth','본머스','afc본머스'],['BRE','bee','brentford','브렌트포드','브렌트퍼드'],['CHE','','chelsea','첼시'],['COV','','coventry','코번트리','코벤트리'],['CRY','','crystalpalace','크리스탈','크리스털'],['EVE','tower','everton','에버턴','에버튼'],['FUL','house','fulham','풀럼','풀햄'],['HUL','paw','hull','헐'],['IPS','shoe','ipswich','입스위치'],['LEE','rose','leeds','리즈'],['LIV','','liverpool','리버풀'],['NEW','stripe','newcastle','뉴캐슬'],['NFO','tree','nott','노팅엄','노팅험'],['SUN','stripe','sunderland','선덜랜드'],['TOT','','tottenham','spurs','토트넘'],['WHU','hammer','westham','웨스트햄'],['WBA','','westbrom','웨스트브롬','웨스트브로미치'],['WOL','','wolv','울버햄','울브스'],['BIR','globe','birmingham','버밍엄','버밍험'],['BLB','rose','blackburn','블랙번'],['POR','moon','portsmouth','포츠머스'],['BUR','','burnley','번리'],['LEI','','leicester','레스터'],['SOU','','southampton','사우샘프턴','사우스햄튼','사우샘프톤'],['SHU','','sheffieldunited','sheffutd','sheffieldutd','셰필드유나이티드'],['SHW','','sheffieldwed','sheffwed','셰필드웬즈데이'],['NOR','','norwich','노리치'],['QPR','','qpr','queenspark','퀸즈파크','퀸스파크'],['BRA','','bradford','브래드퍼드','브래드포드']];
const CLUBART=(()=>{const T=Math.PI*2,W='#37003c',P=(x,d,c=W,w)=>{const p=new Path2D(d);if(w){x.lineWidth=w;x.strokeStyle=c;x.stroke(p)}else{x.fillStyle=c;x.fill(p)}},O=(x,a,b,r,c=W)=>{x.beginPath();x.arc(a,b,r,0,T);x.fillStyle=c;x.fill()},disc=(x,f)=>{x.save();x.beginPath();x.arc(50,50,47,0,T);x.fillStyle=W;x.fill();x.clip();f();x.restore()};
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

/* 잉글랜드 중계 (epl-bolt-v1, jacob 12-26 "2 과감하게"): GOAL! on green, a flash of lightning, the score on purple. */
{const PV='#37003c',GR='#00ff85',X=66,Y=214,W=1148,H=190,M=Y+H/2,clip=(x,f)=>{x.save();x.beginPath();x.roundRect(X,Y,W,H,16);x.clip();f();x.restore()};
FX.isle={fonts:['fg','p'],pad:6,clubs:CLUBS,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],
 word:{fl:'fg',fh:'p',gap:-.02,gh:-.04,x:104,y:M,w:530,h:104,ops:[[0,0,0,[PV,PV,'#fff']]]},
 num:{fl:'fg',fh:'fg',h:78,w:92,hot:[[0,0,0,[GR,GR,'#fff']]],dim:[[0,0,0,'#fff',.88]],roll:[1.2,.3]},
 art:{band:x=>clip(x,()=>{x.fillStyle=PV;x.fillRect(X,Y,W,H)}),flash:x=>clip(x,()=>poly(x,[[X,Y],[764,Y],[694,M+10],[742,M-6],[656,Y+H],[X,Y+H]],GR)),
  shade:x=>clip(x,()=>{x.fillStyle='rgba(20,22,30,.62)';x.fillRect(X,Y,W,H)}),...Object.fromEntries(Object.keys(CLUBART).map(k=>['m-'+k,x=>clubArt(x,k,700,500,88,GR)])),dash:x=>rr(x,978,M-5,22,9,2,'#fff'),mark:x=>rr(x,453,162,120,44,8,'#fff')},
 nodes:[S('band',[['wipe',0,0,.42,'o']]),S('flash',[['wipe',.08,0,.36,'o']]),{...S('shade',fade(.1,.2)),only:[2]},
  {k:'word',tr:[['in',.28,.05,.34,'o',{y:44,o:0}]]},{k:'crest',side:0,x:838,y:M,d:104,tr:[['in',.4,0,.34,'o',{y:26,o:0}]]},{k:'crest',side:1,x:1140,y:M,d:104,tr:[['in',.46,0,.34,'o',{y:26,o:0}]]},
  {k:'num',side:0,x:938,y:M,tr:[['in',.54,0,.34,'o',{y:26,o:0}]]},{k:'num',side:1,x:1040,y:M,tr:[['in',.6,0,.34,'o',{y:26,o:0}]]},S('dash',fade(.66,.2)),
  {k:'mark',n:'mark',x:0,y:0,step:128,tx:60,fs:26,c:PV,tr:[['in',1.05,.1,.26,'o',{y:16,o:0}]]}]};
ROW.isle={y:Y+H+10,gap:10,shape:HOLE.sq(10),ring:[PV,0],name:'#fff',sub:GR,no:['fg',0,'#fff'],chip:[GR,PV],cell:(g,x,y,X,Y)=>rr(g,x,y,X-x,Y-y,16,PV)};}

