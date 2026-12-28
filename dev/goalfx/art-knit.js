// 응원 머플러 (knit-set-v1, jacob 12-27): the goal scene is a scarf in the yarn of the club that scored, letters and figures knitted in cream (font kn, build.js).
{const CR='#f3ead8',PX=108,PY=206,PW=1064,PH=234,MID=PY+PH/2,up=(a,i=0,y=30)=>[['in',a,i,.32,'o',{y,o:0}]];
const fringe=(x,s,C)=>{for(let j=0;j<19;j++){const y=PY+8+j*12.1,X=s?PX+PW:PX,m=s?1:-1;x.strokeStyle=j%2?CR:C;x.lineWidth=8;x.lineCap='round';x.beginPath();x.moveTo(X,y);x.quadraticCurveTo(X+m*18,y+Math.sin(j)*3,X+m*(36+rnd(j+s*30)*7),y+Math.sin(j*2.3)*4);x.stroke();x.strokeStyle='rgba(0,0,0,.2)';x.lineWidth=1.5;x.beginPath();x.moveTo(X,y+4);x.lineTo(X+m*34,y+4);x.stroke()}};
FX.knit={fonts:['kn','p'],pad:6,tint:[['C','D'],['C','D'],['#4a5060','#343a48']],
 word:{fl:'kn',fh:'kn',gap:.02,gh:0,x:140,y:MID,w:560,h:132,ops:[[0,0,0,[CR,'#ffdf8a',CR]]]},
 num:{fl:'kn',fh:'kn',h:104,w:88,hot:[[0,0,0,[CR,'#ffdf8a',CR]]],dim:[[0,0,0,[CR,CR,CR],.82]],roll:[1.2,.3]},
 art:{scarf:(x,C)=>{fringe(x,0,C);fringe(x,1,C);x.fillStyle=C;x.fillRect(PX,PY,PW,PH);x.fillStyle=CR;for(const y of[PY+8,PY+PH-20])x.fillRect(PX,y,PW,12);cloth(x,PX,PY,PW,PH)},
  dash:x=>{x.fillStyle=CR;x.fillRect(938,MID-8,32,16);cloth(x,938,MID-8,32,16,8,.3)},
  mark:(x,C)=>{rr(x,140,152,122,42,6,CR);ball(x,163,173,14)}},
 nodes:[S('scarf',[['in',0,0,.42,'o',{sx:-.7,o:0}]]),{k:'word',tr:up(.26,.05,44)},...[0,1].flatMap(s=>[{k:'crest',side:s,x:s?1112:796,y:MID,d:82,tr:up(.5+s*.12)}]),{k:'num',side:0,x:886,y:MID,tr:up(.56)},S('dash',up(.6)),{k:'num',side:1,x:1022,y:MID,tr:up(.64)},
  {k:'mark',n:'mark',x:0,y:0,step:132,tx:74,fs:27,c:'#2a1a17',tr:[['in',1,.12,.26,'o',{y:16,o:0}]]}]};
ROW.knit={y:PY+PH+10,shape:HOLE.round,ring:[CR,5],name:'#fff',sub:CR,no:['p',0,CR],chip:[CR,'#2a1a17'],cell:(g,x,y,X,Y,C,D,m)=>{g.fillStyle=C;g.fillRect(x,y,X-x,Y-y);if(!m){g.fillStyle='rgba(0,0,0,.24)';g.fillRect(x,y,X-x,Y-y)}g.fillStyle=CR;g.fillRect(x,Y-9,X-x,5);cloth(g,x,y,X-x,Y-y,8,.16)}};}
