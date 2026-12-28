// The goal scenes and scorer cells of 구단 다큐 (docu), 카드 섹션 (tifo) and 입장권 (tick), jacob 12-27. Helpers: ../trio.js, font cd (letters of cards) in build.js.
{const CR='#f5efe3',PX=66,PY=206,PW=1148,PH=234,MID=PY+PH/2,up=(a,i=0,y=30)=>[['in',a,i,.32,'o',{y,o:0}]],mark=(n,c,x=0)=>({k:'mark',n,x:0,y:0,step:132,tx:74,fs:27,c,tr:[['in',1,.12,.26,'o',{y:16,o:0}]]});
const pill=(f,b)=>(x,C)=>{rr(x,140,152,122,42,b?0:6,f==='C'?C:f);ball(x,163,173,14)};

/* 구단 다큐: a night photo, one coral line with the minute, the word as in the title of a film */
{const K='#f5f2ee',R='#ff8d84';
FX.docu={fonts:['p','b8'],pad:6,tint:[['C','D'],['C','D'],['C','D']],
 word:{fl:'p',fh:'p',gap:-.05,gh:-.05,x:122,y:MID+18,w:500,h:112,ops:[[0,0,0,[K,K,'#cfc8c4']]]},
 num:{fl:'b8',fh:'b8',h:116,w:88,hot:[[0,0,0,[K,K,K]]],dim:[[0,0,0,[K,K,K],.8]],roll:[1.2,.3]},
 art:{plate:x=>{x.save();x.beginPath();x.roundRect(PX,PY,PW,PH,14);x.clip();x.fillStyle='#0d0c0f';x.fillRect(PX,PY,PW,PH);night(x,'net',PX+500,PY,PW-500,PH,{fade:[0,.55],dim:.42,ax:1,ay:.45,q:.5});x.restore()},dash:x=>rr(x,941,MID-6,34,13,3,K),mark:pill('#1b181d')},
 nodes:[S('plate',[['in',0,0,.3,'o',{y:26,o:0}]]),{k:'text',min:1,x:124,y:PY+36,fs:30,c:R,al:'left',tr:fade(.2)},{k:'word',tr:up(.22,.04,34)},...[0,1].map(s=>({k:'crest',side:s,x:s?1138:778,y:MID,d:88,tr:up(.42+s*.1)})),{k:'num',side:0,x:878,y:MID,tr:up(.48)},S('dash',up(.54)),{k:'num',side:1,x:1038,y:MID,tr:up(.58)},mark('mark',K)]};
ROW.docu={y:PY+PH+10,shape:HOLE.sq(10),ring:['#322d35',0],name:K,sub:R,no:['b8',0,R],chip:[K,'#121014'],cell:(g,x,y,X,Y,C,D,m)=>rr(g,x,y,X-x,Y-y,12,m?'#1b181d':'#141216')};}

/* 카드 섹션: the whole plate is a stand full of cards in the club's colour; cream cards make the word, gold ones the score */
{const GO='#ffd23c',s=9;
FX.tifo={fonts:['cd','p'],pad:6,tint:[['C','D'],['C','D'],['#4a5060','#343a48']],
 word:{fl:'cd',fh:'cd',gap:.01,gh:0,x:132,y:MID,w:640,h:140,ops:[[4,0,0,'#17131a',.85],[0,0,0,[CR,CR,CR]]]},
 num:{fl:'cd',fh:'cd',h:118,w:104,hot:[[4,0,0,'#17131a',.85],[0,0,0,[GO,GO,CR]]],dim:[[4,0,0,'#17131a',.85],[0,0,0,[GO,GO,CR],.94]],roll:[1.2,.3]},
 art:{stand:(x,C)=>{x.save();x.beginPath();x.roundRect(PX,PY,PW,PH,8);x.clip();x.fillStyle=C;x.fillRect(PX,PY,PW,PH);stand(x,PX,PY,PW,PH,s);x.restore()},...Object.fromEntries([['dash',GO],['dash2',CR]].map(([n,c])=>[n,x=>{x.fillStyle='#17131a';x.fillRect(973,MID-13,53,26);x.fillStyle=c;for(let i=0;i<5;i++)for(let j=0;j<2;j++)x.fillRect(977+i*s+1,MID-9+j*s+1,s-1.4,s-1.4)}])),mark:pill('#17191f')},
 nodes:[S('stand',[['wipe',0,0,.45,'o']]),{k:'word',tr:[['in',.3,.06,.26,'o',{sy:-1}]]},{k:'num',side:0,x:890,y:MID,tr:[['in',.62,0,.26,'o',{sy:-1}]]},S(['dash','dash','dash2'],[['in',.7,0,.2,'o',{sy:-1}]]),{k:'num',side:1,x:1110,y:MID,tr:[['in',.76,0,.26,'o',{sy:-1}]]},mark('mark',CR)]};
ROW.tifo={y:PY+PH+10,shape:HOLE.sq(6),ring:['#17191f',0],name:'#fff',sub:GO,no:['p',0,GO],chip:[CR,'#17191f'],cell:(g,x,y,X,Y,C,D,m)=>{g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,8);g.clip();g.fillStyle=m?'#17191f':'#101217';g.fillRect(x,y,X-x,Y-y);g.fillStyle=C;g.fillRect(x,Y-18,X-x,18);stand(g,x,Y-18,X-x,18,s);g.restore()}};}

/* 입장권: a ticket. The word is printed on the paper, crests and score stand on the stub behind the tear line */
{const PA='#f6efe2',NK='#1a1817',TX=836;
FX.tick={fonts:['b8','p'],pad:6,tint:[['C','D'],['C','D'],['#4a5060','#343a48']],
 word:{fl:'b8',fh:'p',gap:.01,gh:-.03,x:122,y:MID,w:640,h:170,ops:[[0,0,0,[NK,NK,'#4a4541']]]},
 num:{fl:'b8',fh:'b8',h:112,w:76,hot:[[0,0,0,'#fff']],dim:[[0,0,0,'#fff']],roll:[1.2,.3]},
 art:{paper:x=>{x.save();x.beginPath();x.roundRect(PX,PY,TX-PX,PH,[8,0,0,8]);x.clip();x.fillStyle=PA;x.fillRect(PX,PY,TX-PX,PH);print(x,PX,PY,TX-PX,PH,'#dfd3bc',8,.3);x.restore();holes(x,TX-10,PY,PH,'#8b8071')},stub:(x,C)=>{x.fillStyle=C;x.beginPath();x.roundRect(TX,PY,PX+PW-TX,PH,[0,8,8,0]);x.fill();for(const X of[TX+16,1120])rr(x,X,MID-39,78,78,6,PA)},dash:x=>{x.fillStyle='#fff';x.fillRect(1010,MID-6,30,12)},mark:pill(NK,1)},
 nodes:[S('paper',[['wipe',0,0,.36,'o']]),S('stub',[['in',.3,0,.3,'o',{x:46,r:3,o:0}]]),{k:'word',tr:up(.24,.04,26)},...[0,1].map(s=>({k:'crest',side:s,x:s?1159:891,y:MID,d:64,tr:fade(.56)})),{k:'num',side:0,x:970,y:MID,tr:up(.6)},S('dash',fade(.66)),{k:'num',side:1,x:1080,y:MID,tr:up(.66)},mark('mark',PA)]};
ROW.tick={y:PY+PH+10,shape:HOLE.sq(4),ring:[PA,0],name:NK,sub:'#5b524a',no:['b8',0,'C'],chip:[NK,PA],cell:(g,x,y,X,Y,C,D,m)=>{g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,6);g.clip();g.fillStyle=m?PA:'#ebe2d1';g.fillRect(x,y,X-x,Y-y);g.fillStyle=C;g.fillRect(X-34,y,34,Y-y);holes(g,X-44,y,Y-y,'#8b8071');g.restore()}};}
}
