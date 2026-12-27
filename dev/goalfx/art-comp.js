// The goal scenes and scorer cells of the smaller occasions and of the app theme sets; the 16 leagues and cups are in art-league.js. comp-lux-v1: one plain plate on the competition's deep ground with its fine symbol, the crests and the
// score at both ends, the word in the middle, a small emblem over it (the user's own folder logo when there is one). No club tint: a competition keeps
// its own colours whoever scores. Looks come from dev/comp (CMP.K, lib8.js).
{const{K,EMB,IDS,CL,pic:svg}=CMP,PX=66,PY=214,PW=1148,PH=190,MID=PY+PH/2;
const FN={'Bricolage Grotesque':'bg',Outfit:'of',Antonio:'ao',Unbounded:'ub','Bodoni Moda':'bo',Anton:'al','Big Shoulders Display':'bs',Montserrat:'mo',Figtree:'fg',P:'p'},FLAT_=/^(Unbounded|Montserrat|Figtree|Outfit|Bricolage Grotesque|P)$/;
const shade=draw=>x=>{draw(x);x.globalCompositeOperation='source-in';x.fillStyle='rgba(20,22,30,.62)';x.fillRect(-100,-300,1600,1100);x.globalCompositeOperation='source-over'};
for(const set of ['duel','frost','medal','debut','pure','fcut','term','note','pixel']){const c=K[IDS[set]],l=c.lx,fl=FN[c.f]||(c.fw===900?'b9':'b8'),low=FLAT_.test(c.f),k=1/2;
 const ground=svg('goal-'+set,0,0,PW*k,PH*k,()=>CL(c.pl(0,0,PW*k,PH*k,'#000'),c.back(PW*k,PH*k)+(l.ac===l.g?'':`<rect x="0" y="${PH*k-2}" width="${PW*k}" height="2" fill="${l.ac}"/>`)));   // half size: svg() doubles its pixels
 const emb=c.plain?null:svg(set+'emb',-3,-3,106,106,()=>EMB[c.id]()),draw=x=>x.drawImage(ground,PX,PY,PW,PH),up=(a,i=0,y=26)=>[['in',a,i,.34,'o',{y,o:0}]];
 FX[set]={fonts:[...new Set([fl,'p'])],pad:6,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],
  word:{fl,fh:'p',gap:low?-.02:.01,gh:-.04,x:340,y:MID+(emb?22:0),w:600,h:low?92:104,ops:[[0,0,0,[l.on,l.on,'#fff']]]},
  num:{fl,fh:fl,h:low?72:84,w:104,hot:[[0,0,0,[l.acc,l.acc,'#fff']]],dim:[[0,0,0,[l.on,l.on,'#fff'],.86]],roll:[1.2,.3]},
  art:{ground:draw,shade:shade(draw),...(emb?{em:x=>x.drawImage(emb,614,PY+14,52,52)}:{}),mark:x=>rr(x,824,162,120,44,l.r?8:0,l.slab)},
  nodes:[S('ground',[['wipe',0,0,.42,'o']]),{...S('shade',fade(.1,.2)),only:[2]},
   {k:'crest',side:0,x:PX+96,y:MID,d:112,tr:up(.24)},{k:'crest',side:1,x:PX+PW-96,y:MID,d:112,tr:up(.3)},
   {k:'word',tr:up(.3,.05,40)},{k:'num',side:0,x:PX+224,y:MID,tr:up(.5)},{k:'num',side:1,x:PX+PW-224,y:MID,tr:up(.56)},
   ...(emb?[S('em',up(.62))]:[]),{k:'mark',n:'mark',x:0,y:0,step:128,tx:60,fs:26,c:l.ink,tr:[['in',1.05,.1,.26,'o',{y:16,o:0}]]}]};
 ROW[set]={y:PY+PH+10,gap:10,shape:l.r>6?HOLE.round:HOLE.sq(l.r),ring:[l.g,0],name:l.ink,sub:l.ac2,no:[fl,0,l.ink],chip:[l.g,l.on],
  cell:(q,x,y,X1,Y1)=>rr(q,x,y,X1-x,Y1-y,l.r*1.6,l.slab)};
}}
