// The win, title, save and MOM scenes of the 대회 큰 세트: one look per competition from dev/comp (CMP.K), one plan for all of them.
// Ids: set + w, c, s or m. Places are written in the 718 x 376 units of the picked pictures (comp-sets-1225, 4차 and 5차); q() brings them to scene units.
// The logo and the trophy of the user's FM graphics come first (marks logo, tro); without them our own emblem and trophy stand in the same place.
MAKERS.push(()=>{
const{K,TR,EMB,EN,HD,IDS,pic:svg,own}=CMP,Z=1.78,DY=25,X0=-52,XW=1384;
const fam=(f,w)=>s=>`${w} ${s}px "${f}", P`;
for(const set in IDS){
const c=K[IDS[set]],lay_=c.lay,C_=lay_==='C',R_=lay_==='R',tilt=(c.tilt||0)*Math.PI/180,skew=c.sk?Math.tan(-c.sk*Math.PI/180):0;
const Fl=fam(c.f,c.fw),Fk=fam(c.k,c.kw),FT=w=>/[가-힣]/.test(w)?Fk:Fl;
const strip0=s=>s.replace(/<rect[^>]*height="[45]"[^>]*>/g,'').replace(/<path[^>]*stroke-width="1.2"[^>]*>/,'').replace(/<circle[^>]*r="4"[^>]*>/g,'');
let n=0;
// a drawing in picture units, as one sprite
const box=(x,y,w,h,inner,pose,o={})=>{const id=(o.id||'b')+[x,y,w,h].map(v=>Math.round(v)).join('_')+(o.f0||''),i=svg(set+id,x,y,w,h,inner);return S(art(id,g=>g.drawImage(i,0,0,100,100),{box:[0,0,100,100],k:Math.max(w,h)*Z*(o.k||1)/100}),pose,{x:x*Z,y:y*Z+DY,w:w*Z,h:h*Z,f:o.f})};
const plate=(x,y,w,h,f,o={})=>box(x-9,y-6,w+18,h+15,()=>(o.bare?strip0:s=>s)(c.pl(x,y,w,h,f)),null,{id:'p',f0:f.slice(1),f:o.f});
const ground=pose=>[R(0,0,W,H,c.bg,t=>show(t,0,.15),{full:1}),(()=>{const i=svg(set+'ground',0,0,692,360,()=>c.back(692,360));return S(art('ground',g=>g.drawImage(i,0,0,692,360),{box:[0,0,692,360],k:1.35}),pose||(t=>show(t,.05,.3)),{x:X0,y:0,w:XW,h:H})})()];
const X=x=>x*Z,Y=y=>y*Z+DY;
const text=(v,x,base,fs,col,o={})=>T(v,X(x),Y(base-fs*.35),fs*Z,col,null,{al:o.al,w:(o.w||200)*Z,f:o.f});
const small=(id,ko,en,x,base,fs,col,al='center',f)=>[[ko,'!en'],[en,'en']].map(([s,m],i)=>S(art('say'+id+i,q=>tx(q,s,al==='center'?0:al==='left'?-230:230,0,`800 ${fs*Z}px P`,col,al),{box:[-240,-fs*Z*.75,480,fs*Z*1.5]}),null,{x:X(x)-(al==='center'?240:al==='left'?10:470),y:Y(base-fs*.35)-fs*Z*.75,f:m}));
// Letters with the slant of the look and the dark rim that 코파 델 레이 needs over its circles.
const word=(s,cx,cy,mw,mh,col,pose,o={})=>{const font=o.font||FT(s),L=lay_w(s,font,mw,mh),px=cx-(o.al==='l'?0:L.w/2),py=cy-L.h/2,rim=o.rim;return L.ls.map((l,i)=>l.c===' '?null:S(art('w'+(o.id||'')+s+i,g=>{if(skew){g.translate(0,0);g.transform(1,0,-skew,1,skew*cy,0)}if(rim)gly(g,L,l,px,py,{f:rim,st:rim,lw:o.lw||22});gly(g,L,l,px,py,{f:col})},{k:o.k||1.5}),pose&&(t=>pose(i,t)),{f:o.f}))};
const lay_w=(s,font,mw,mh)=>lay(s,font,mw,mh,c.f==='Montserrat'||c.f==='Figtree'||c.f==='Unbounded'?-3:0);
const rim=set==='copa'?'#221C35':0;
// head band: the competition's name in its own letters, with the logo or our emblem at its left end
const head=(x,y,w,h,s=1.22)=>{const T_=h*s,m=T_*1.12,bx=x+T_*.78,bw=w-T_*.78,[f,ink]=HD[c.id]||[c.em,c.emOn],cx=bx+bw/2+T_*.1,e=svg(set+'emb',-3,-3,106,106,()=>EMB[c.id]());
 const L=lay(EN[c.id],Fl,(bw-h*.9-T_*.2)*Z,h*.5*Z,0),mid=Y(y+h/2);
 return[plate(bx,y,bw,h,f,{bare:1}),S(art('en'+w,g=>{if(skew)g.transform(1,0,-skew,1,skew*mid,0);L.ls.forEach(l=>gly(g,L,l,X(cx)-L.w/2,mid-L.h/2,{f:ink}))},{k:1.6})),
 S(art('emb',g=>g.drawImage(e,0,0,106,106),{box:[0,0,106,106],k:1.5}),null,{x:X(x-m*.05),y:mid-m*Z/2,w:m*Z,h:m*Z,f:'!logo'}),
 G(null,[S(art('tile',g=>rr(g,0,0,100,100,13,'#fff'),{box:[0,0,100,100],k:1.4}),null,{x:X(x),y:mid-T_*Z/2,w:T_*Z,h:T_*Z}),CR('l',X(x+T_/2),mid,T_*Z*.84)],{f:'logo'})]};
const from=(a,d=.42)=>t=>{const p=out(seg(t,a,d)),q=1-p;return set==='road'?{y:26*q,s:.9+.1*p,o:p}:set==='bund'?{y:-70*q,r:.05*q*Math.sin(t*16),o:cl(p*2)}:set==='pokal'?{s:1+.35*q,r:-.04*q,o:cl(p*2)}:set==='lcup'?{x:(R_?1:-1)*-120*q,y:40*q,o:p}:set==='dsc'?{y:18*q,o:p}:{x:(R_?-1:1)*-90*q,o:p}};
const grp=(a,x,y,w,h,...kids)=>G(from(a),kids,{pv:[X(x+w/2),Y(y+h/2)]});
const put=(z,x,y,w,h,XX,YY,...kids)=>PUT(z,X(x+w/2),Y(y+h/2),XX,YY,...kids);
const letters=(a)=>(i,t)=>set==='dsc'||set==='road'?show(t,a+i*.08,.4):rise(t,a+i*.09,.42,90);
const stats=(a)=>grp(a,24,316,670,44,plate(24,316,670,44,c.pa),[0,1,2].map(i=>{const m=24+670*(i+.5)/3;return[text('x'+i,m,343,14.5,c.paOn,{w:82}),text('x'+i+'h',m-48,345,22,c.paOn,{al:'r',w:56}),text('x'+i+'a',m+48,345,22,c.paOn,{al:'l',w:56})]}));
// every figure sits on the middle of its own ink, whatever the font's own middle line is
const num=(v,x,mid,s,col,st)=>NUM(v,X(x),Y(mid),s*Z,col,null,{st,step:Math.round(ADV[c.f]||60),box:[-56,-60,112,120],draw:(q,i)=>{q.font=Fl(100);q.textBaseline='alphabetic';q.textAlign='left';const m=q.measureText(String(i));q.fillStyle=col;q.fillText(String(i),(m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2,m.actualBoundingBoxAscent/2)}});
const goalInk=set==='facup'?['#7E0A10','#fff']:set==='lcup'?['#E2231A','#fff']:[c.ac,c.acOn];
// where the accent is also the colour of the ground a plate stands on
const [bigBg,bigInk]=set==='roar'?['#0B0807','#FFF4EA']:set==='sce'?['#0D0B0C','#fff']:goalInk,[rateBg,rateInk]=set==='sce'||set==='road'?[c.pa,c.paOn]:[c.em,c.emOn];
const ADV={Montserrat:68,'Bricolage Grotesque':60,Anton:46,Outfit:64,'Barlow Condensed':46,Antonio:43,'Big Shoulders Display':48,Figtree:62,Unbounded:80,'Bodoni Moda':62};
const adv=(ADV[c.f]||60)/100,dashOf=(x,y,s,col)=>R(X(x)-s*Z*.12,Y(y)-s*Z*.055,s*Z*.24,s*Z*.11,col);

/* ---- 승리 ---- */
{const L=lay_==='L',card=set==='lcup'?'#fff':set==='sce'||set==='roar'?c.bg:L?c.pa:c.ac,ink=set==='lcup'?'#100C08':set==='sce'?'#fff':set==='roar'?'#FF5A00':L?c.paOn:c.acOn;
const big=C_?98:set==='sce'?96:/^(seri|sci|liga|shield)$/.test(set)?128:/^(dsc|road)$/.test(set)?128:158,g=adv*.5+.18;
const score=(x,y,s)=>[num('u',x-s*g,y,s,C_?c.paOn:ink,'w'),dashOf(x,y,s,C_?c.paOn:ink),num('o',x+s*g,y,s,C_?c.paOn:ink,'w')];
const goals=(x,y,w,h,fs)=>[plate(x,y,w,h,goalInk[0]),text('goals',x+w/2,y+h/2+fs*.35,fs,goalInk[1],{w:w-24})];
scene(set+'w',{dur:4},O=>G(ends(O),[PUT(1.56,C_?640:362,360,640,360,ground()),...(C_?[
 put(1.35,209,4,300,36,640,-126,grp(.15,209,4,300,36,head(209,4,300,36))),
 put(1.4,189,50,340,92,640,54,grp(.2,189,50,340,92,plate(189,50,340,92,c.ac)),WINS((w,l,f)=>word(w,X(359),Y(96),X(290),X(66),c.acOn,letters(.3),{id:'w'+l,f}))),
 put(1.42,139,150,440,112,640,330,grp(.42,139,150,440,112,plate(139,150,440,112,c.pa),CR('u',X(204),Y(206),X(72)),CR('o',X(514),Y(206),X(72)),score(359,206,98))),
 put(1.9,209,270,300,34,640,566,G(null,[grp(.65,209,270,300,34,goals(209,270,300,34,15.5))],{f:'goals'})),
 put(1.03,24,316,670,44,640,770,G(null,[stats(.8)],{f:'x0'}))]:[
 put(1.1,388,12,300,46,945,-122,grp(.15,388,12,300,46,head(388,12,300,46))),
 put(1.08,30,40,322,112,338,130,G(()=>({r:tilt}),WINS((w,l,f)=>word(w,X(36),Y(97),X(316),X(112),c.on,letters(.25),{id:'w'+l,al:'l',f,rim})),{pv:[X(36),Y(97)]})),
 put(1.1,388,66,300,196,945,134,grp(.4,388,66,300,196,plate(388,66,300,196,card),score(538,164,big))),
 put(2.05,30,176,322,54,640,440,grp(.6,30,176,322,54,plate(30,176,322,54,c.pa),CR('u',X(67),Y(203),X(38)),text('us',96,210,20,c.paOn,{al:'l',w:92}),text('op',286,210,20,c.paOn,{al:'r',w:92}),CR('o',X(315),Y(203),X(38)))),
 put(2.05,30,246,322,36,640,632,G(null,[grp(.7,30,246,322,36,goals(30,246,322,36,16))],{f:'goals'})),
 put(1.03,24,316,670,44,640,796,G(null,[stats(.8)],{f:'x0'}))])]))}

/* ---- 우승 ---- */
{const id=c.id,tx0=C_?359:{fa:540,shield:540,lc:540,liga:540,dfb:540,cdr:531,sce:503}[id]||534,h=C_?262:id==='shield'?264:318,by=C_?282:id==='shield'?320:352,trophy=svg(set+'cup',tx0-h*.6,by-h*1.06,h*1.2,h*1.12,()=>own(id,tx0,by,h));
const cup=t=>rise(t,.25,.8,90),tro=()=>[TRO(X(tx0),Y(by-h/2),X(h),cup,{f:'tro'}),S(art('trophy',g=>g.drawImage(trophy,0,0,120,112),{box:[0,0,120,112],k:h*Z/100*1.05}),cup,{x:X(tx0-h*.6),y:Y(by-h*1.06),w:X(h*1.2),h:X(h*1.12),f:'!tro'})];
const cols=[c.ac,c.em,c.pa,c.hot],conf=(m,seed)=>S(art('conf',x=>{for(let i=0;i<m;i++){x.save();x.translate(X0+rnd(i*3+seed)*XW,rnd(i*7+seed)*500);x.rotate(rnd(i+seed)*6);x.fillStyle=cols[i%4];x.fillRect(-8,-4,16,8+rnd(i)*5);x.restore()}},{box:[X0-10,-10,XW+20,520],k:1}),t=>({o:seg(t,.9,.4),y:-40+t*10}),{});
const base=(x,w)=>grp(.8,x,290,w,58,plate(x,290,w,58,c.pa),CR('u',X(x+44),Y(319),X(42)),text('club',x+74,327,25,c.paOn,{al:'l',w:w-190}),text('comp',x+w-18,314,14,c.paOn,{al:'r',w:96}),text('year',x+w-18,336,14,c.paOn,{al:'r',w:96}));
scene(set+'c',{dur:6.4},O=>G(ends(O),[ground(),conf(54,set.length+7),...(C_?[
 SAY([['우','승','!up'],['승','격','up']].map(([a,b,f])=>[word(a,X(120),Y(160),X(190),X(150),set==='coppa'?'#fff':c.on,letters(.5),{id:'cA',f}),word(b,X(598),Y(160),X(190),X(150),'#fff',letters(.6),{id:'cB',f})]),
  [['CHAM','PIONS','!up'],['PRO','MOTED','up']].map(([a,b,f])=>[word(a,X(120),Y(160),X(200),X(90),set==='coppa'?'#fff':c.on,letters(.5),{id:'cC',f}),word(b,X(598),Y(160),X(200),X(90),'#fff',letters(.6),{id:'cD',f})])),
 tro(),base(166,386),grp(.3,18,16,250,46,head(18,16,250,46))]:[tro(),
 G(()=>({r:tilt}),CUPS((w,l,f)=>word(w,X(30),Y(165),X(350),X(146),c.on,letters(.35),{id:'c'+l,al:'l',f,rim})),{pv:[X(30),Y(165)]}),
 base(30,372),grp(.2,30,16,320,48,head(30,16,320,48))])]))}

/* ---- 선방 ---- */
{const L=!R_,fx=L?522:196,wx=L?24:398,b=lay_==='C'&&set==='coppa';
scene(set+'s',{dur:2.6},O=>G(ends(O),[ground(t=>show(t,0,.2)),
 G(t=>rise(t,.2,.45,150),[CR('p',X(fx),Y(376-182),X(380))],{f:'face'}),
 S(art('b',g=>ball(g,0,0,170),{box:[-180,-180,360,360]}),t=>{const p=out(seg(t,.2,.45));return{x:lerp(L?500:-500,0,p),y:lerp(-260,0,p),r:(1-p)*(L?5:-5),o:p>0?1:0}},{x:X(fx)-180,y:Y(190)-180,f:'!face'}),
 G(()=>({r:tilt}),[grp(.12,wx,96,296,170,plate(wx,96,296,170,bigBg)),PEN((w,l,f)=>word(w,X(wx+148),Y(181),X(256),X(116),bigInk,letters(.22),{id:'s'+l,f}))],{pv:[X(wx+148),Y(181)]}),
 grp(.35,wx,284,296,46,head(wx,284,296,46))]))}

/* ---- MOM ---- */
{const L=R_||C_,fx=L?338:16,px=L?34:398,WW=288,hx=L?430:18;
const chips=()=>[0,1,2].map(i=>G(null,[grp(.75+i*.08,px+i*98,202,92,104,plate(px+i*98,202,92,104,c.pa),text('v'+i,px+i*98+46,259,46,c.paOn,{w:80}),text('k'+i,px+i*98+46,290,16.5,c.paOn,{w:82}))],{f:'v'+i}));
scene(set+'m',{dur:4,size:1},O=>G(ends(O),[PUT(2.05,L?980:420,360,640,360,ground()),
 put(1.4,fx,-6,390,382,640,96,G(t=>rise(t,.15,.5,140),[CR('p',X(fx+195),Y(376-190),X(390))],{f:'face'}),G(t=>rise(t,.15,.5,140),[CR('u',X(fx+195),Y(180),X(230))],{f:'!face'})),
 put(1.45,px,26,WW,64,640,470,grp(.35,px,26,168,64,plate(px,26,168,64,bigBg),word('MOM',X(px+84),Y(58),X(136),X(42),bigInk,null,{id:'mm'})),
  grp(.45,px+178,26,110,64,plate(px+178,26,110,64,rateBg),text('rate',px+233,72,40,rateInk,{w:92}))),
 put(1.7,px,102,WW,86,640,680,grp(.55,px,102,WW,86,plate(px,102,WW,86,c.pa),text('last',px+22,163,54,c.paOn,{al:'l',w:172}),small('mm','최우수 선수','BEST PLAYER',px+WW-18,160,14.5,c.hot,'right'))),
 put(1.55,px,202,WW,104,640,945,chips()),
 G(null,[grp(.95,px,318,WW,34,plate(px,318,WW,34,c.ac),text('comp',px+WW/2,341,16,c.acOn,{w:WW-30}))],{f:'!half'}),
 put(1.15,hx,316,270,42,368,-300,grp(.25,hx,316,270,42,head(hx,316,270,42)))]))}
}
});
