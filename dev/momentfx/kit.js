// Drawing and layout helpers for the moment scenes (win, title/promotion, MOM, save). Loaded in the page that build.js opens.
// Scene space is 1280 x 720. Motion is written as plain functions of time; build.js samples them into short key lists,
// so FM and the shop preview only have to interpolate.
const W=1280,H=720,TAU=Math.PI*2;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),seg=(t,a,d)=>cl((t-a)/d),out=x=>1-Math.pow(1-x,3),inn=x=>x*x*x,io=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,back=(x,c=1.7)=>1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2),lerp=(a,b,p)=>a+(b-a)*p,pop=(t,a,d=.3,c=1.9)=>t<a?0:back(seg(t,a,d),c);
const rnd=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)};
const GO='#ffc83d',INK='#12141a',RIM='#5b3204',SKIN=['#f1c7a0','#c98d62','#8a5a3a','#e0ac82'];
const BH=s=>`400 ${s}px "Black Han Sans"`,P=s=>`900 ${s}px P`,SE=s=>`900 ${s}px "Noto Serif KR"`;
const mc=document.createElement('canvas').getContext('2d');
function lay(word,font,maxW,maxH,gap=0){mc.font=font(100);const ls=[...word].map(c=>{const m=mc.measureText(c);return{c,a:m.width,l:-m.actualBoundingBoxLeft,r:m.actualBoundingBoxRight,u:m.actualBoundingBoxAscent,d:m.actualBoundingBoxDescent}}),u=Math.max(...ls.map(l=>l.u)),d=Math.max(...ls.map(l=>l.d));let x=0;ls.forEach(l=>{l.x=x;x+=l.a+gap});const L=ls[0].l,e=ls[ls.length-1],R=e.x+e.r,s=Math.min(maxW/(R-L),maxH/(u+d));ls.forEach(l=>{l.x=(l.x-L)*s;l.cx=l.x+(l.l+l.r)/2*s});return{font:font(100*s),ls,w:(R-L)*s,h:(u+d)*s,base:u*s}}
// Two words left and right of a scene get one letter height.
const even=(s,maxW,maxH)=>Array.isArray(s)?Math.min(...s.map(w=>lay(w,BH,maxW,maxH).h)):maxH;
function gly(x,L,l,px,py,o={}){x.save();x.translate(px+(o.dx||0),py+(o.dy||0));if(o.a!=null)x.globalAlpha*=o.a;x.font=L.font;x.textBaseline='alphabetic';x.textAlign='left';x.lineJoin='round';if(o.st){x.lineWidth=o.lw;x.strokeStyle=o.st;x.strokeText(l.c,l.x,L.base)}if(o.f){x.fillStyle=o.f;x.fillText(l.c,l.x,L.base)}x.restore()}
const word=(x,L,px,py,o)=>L.ls.forEach(l=>gly(x,L,l,px,py,o));
function poly(x,p,f,st,lw){x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.closePath();if(f){x.fillStyle=f;x.fill()}if(st){x.strokeStyle=st;x.lineWidth=lw||2;x.lineJoin='miter';x.stroke()}}
function rr(x,X,Y,w,h,r,f,st,lw){x.beginPath();x.roundRect(X,Y,w,h,r);if(f){x.fillStyle=f;x.fill()}if(st){x.strokeStyle=st;x.lineWidth=lw;x.stroke()}}
function circ(x,X,Y,r,f,st,lw){x.beginPath();x.arc(X,Y,Math.max(0,r),0,TAU);if(f){x.fillStyle=f;x.fill()}if(st){x.strokeStyle=st;x.lineWidth=lw;x.stroke()}}
function line(x,p,c,lw,cap='round'){x.strokeStyle=c;x.lineWidth=lw;x.lineCap=cap;x.lineJoin='round';x.beginPath();p.forEach((q,i)=>i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]));x.stroke()}
function tx(x,s,X,Y,font,f,al='center',st,lw){x.font=font;x.textAlign=al;x.textBaseline='middle';x.lineJoin='round';if(st){x.strokeStyle=st;x.lineWidth=lw;x.strokeText(s,X,Y)}x.fillStyle=f;x.fillText(s,X,Y)}
function at(x,X,Y,r,s,f){x.save();x.translate(X,Y);x.rotate(r);x.scale(s,s);f();x.restore()}
function ball(x,X,Y,r){x.save();x.translate(X,Y);circ(x,0,0,r,'#fff','#15171c',Math.max(1.5,r*.07));x.beginPath();x.arc(0,0,r*.96,0,TAU);x.clip();const pent=(cx,cy,q,a)=>poly(x,[0,1,2,3,4].map(i=>[cx+Math.cos(a+i*TAU/5)*q,cy+Math.sin(a+i*TAU/5)*q]),'#15171c');pent(0,0,r*.36,-Math.PI/2);for(let i=0;i<5;i++){const a=-Math.PI/2+i*TAU/5;line(x,[[Math.cos(a)*r*.36,Math.sin(a)*r*.36],[Math.cos(a)*r*.72,Math.sin(a)*r*.72]],'#15171c',Math.max(1,r*.07));pent(Math.cos(a)*r*.98,Math.sin(a)*r*.98,r*.34,a+Math.PI)}x.restore()}
const star=(x,X,Y,R,f,st,lw,q=.45)=>poly(x,[...Array(10)].map((_,j)=>{const a=-Math.PI/2+j*TAU/10,r=j%2?R*q:R;return[X+Math.cos(a)*r,Y+Math.sin(a)*r]}),f,st,lw);
const vg=(x,y0,y1,...c)=>{const G=x.createLinearGradient(0,y0,0,y1);c.forEach((k,i)=>G.addColorStop(i/(c.length-1),k));return G};
const shine=(x,y0,y1,a=.2,b=.36)=>vg(x,y0,y1,`rgba(255,255,255,${a})`,'rgba(255,255,255,0)',`rgba(0,0,0,${b})`);

// ---- a scene under construction ----
let FXC=null;const FX={};
function scene(id,o,make){FXC={id,dur:o.dur,size:o.size||1,foot:!!o.foot,art:{},nodes:[]};FXC.nodes=[make(t=>seg(t,o.dur-.4,.4))].flat(9).filter(Boolean);FX[id]=FXC}
// Named sprite. o.box = [x, y, w, h] drawn, o.k = pixels per unit.
const art=(name,draw,o={})=>{FXC.art[name]??=[draw,o];return name};
// Two versions of the words, of which the chosen language is shown (mark en). They wrap the other marks, so a scene keeps its own.
const SAY=(ko,en)=>[{k:'g',c:[ko],f:'!en'},{k:'g',c:[en],f:'en'}];
const S=(n,pose,o={})=>({k:'s',n,pose,...o});
const G=(pose,kids,o={})=>({k:'g',pose,c:kids,...o});
// moment-wide-v1: over FM's result window a win is about 1.9 : 1 and must fill it (scene units 1376 x 720, x from -48 to 1328). CAM enlarges and moves a
// part there and does nothing in the ordinary 16 : 9 frame, so both share the art. WIDE / SLIM = only in that shape.
const CAM=(z,dx,dy,kids,cx=640,cy=360,hz)=>({k:'g',c:kids,pv:[cx,cy],wz:[z,dx,dy],hz});
// moment-pair-v1: a win and the MOM share FM's result window, 6 : 4 (mark half). The win then has 1280 x about 1090 units (y from -185 to 905), the MOM
// about 1140 x 1466 (x 70 to 1210, y -373 to 1093). PUT brings the point (x, y) of its kids to (X, Y) and enlarges them z times, there and nowhere else.
// The seventh argument of CAM is the same for a part that also has a place in the wide window. HALF = only in that shape.
const PUT=(z,x,y,X,Y,...kids)=>({k:'g',c:kids,pv:[x,y],hz:[z,X-x,Y-y]}),HALF=(...kids)=>({k:'g',c:kids,f:'half'});
// A win whose ground (the first `keep` parts) stays and whose drawing grows as one piece in the wide window.
const wideWin=(id,o,keep,cam,make)=>scene(id,o,O=>{const g=make(O),[z,cy=360,cx=640]=cam;g.c=[...g.c.slice(0,keep),CAM(z,0,0,g.c.slice(keep),cx,cy,[1,0,0])];return g});
const WIDE=(...kids)=>({k:'g',c:kids,f:'wide'}),SLIM=(...kids)=>({k:'g',c:kids,f:'!wide'});
const CUT=(x,y,w,h,pose,kids,o={})=>({k:'x',x,y,w,h,pose,c:kids,...o});
const CR=(v,x,y,d,pose,o={})=>({k:'c',v,x:x-d/2,y:y-d/2,w:d,h:d,pose,...o});   // h home, a away, u us, p the player's face
const T=(v,x,y,fs,c,pose,o={})=>({k:'t',v,al:o.al||'c',w:o.w||700,h:fs*1.5,x:x-(o.al==='l'?0:o.al==='r'?(o.w||700):(o.w||700)/2),y:y-fs*.75,fs,c,pose,f:o.f});
const col=c=>art('px'+c,(x,C,D)=>{x.fillStyle=c==='C'?C:c==='D'?D:c;x.fillRect(0,0,4,4)},{box:[0,0,4,4],k:1});
const R=(x,y,w,h,c,pose,o={})=>({k:'s',n:col(c),x,y,w,h,pose,...o});
const VG=(x,y,w,h,cs,pose,o={})=>({k:'s',n:art('vg'+cs.join(),x=>{x.fillStyle=vg(x,0,64,...cs);x.fillRect(0,0,4,64)},{box:[0,0,4,64],k:1}),x,y,w,h,pose,...o});
// Full-screen layers reach past the scene on any window shape.
const DIM=(a,pose)=>R(0,0,W,H,'#060810',t=>({...pose?.(t),o:a*seg(t,0,.3)*(pose?.(t)?.o??1)}),{full:1});
const GLOW=(X,Y,r,c,pose,o={})=>({k:'s',n:art('glow'+c,x=>{const q=x.createRadialGradient(64,64,0,64,64,64),h=c==='C'?null:c,n=parseInt((h||'#ffffff').slice(1),16),f=a=>`rgba(${n>>16},${n>>8&255},${n&255},${a})`;q.addColorStop(0,f(1));q.addColorStop(.35,f(.5));q.addColorStop(.7,f(.13));q.addColorStop(1,f(0));x.fillStyle=q;x.fillRect(0,0,128,128)},{box:[0,0,128,128],k:1}),x:X-r,y:Y-r,w:2*r,h:2*r,pose,...o});
const RAYS=(X,Y,n,c,pose,o={})=>({k:'s',n:art('rays'+n+c,x=>{x.fillStyle=c;for(let i=0;i<n;i++){const q=i*TAU/n,w=TAU/n*.26;poly(x,[[0,0],[Math.cos(q-w)*840,Math.sin(q-w)*840],[Math.cos(q+w)*840,Math.sin(q+w)*840]],c)}},{box:[-845,-845,1690,1690],k:.42}),x:X-845,y:Y-845,w:1690,h:1690,pose,...o});
// Letters, one sprite each so they can land one by one. pose(i, t). mk = layers painted for every letter.
function LET(s,font,cx,cy,maxW,maxH,gap,layers,pose,o={}){const L=lay(s,font,maxW,maxH,gap),px=cx-(o.al==='l'?0:L.w/2),py=cy-L.h/2;return L.ls.map((l,i)=>l.c===' '?null:S(art('w'+(o.id||'')+s+i,(x,C,D)=>layers.forEach(q=>gly(x,L,l,px,py,{...q,f:q.f==='C'?C:q.f==='D'?D:typeof q.f==='function'?q.f(x,py,py+L.h):q.f,st:q.st==='C'?C:q.st==='D'?D:q.st})),{k:o.k||1.6}),pose&&(t=>pose(i,t)),{f:o.f}))}
const GOLD=(f=(x,a,b)=>vg(x,a,b,'#fff6cf',GO,'#e08f0c'),rim=RIM,lw=16)=>[{dy:10,f:'rgba(0,0,0,.5)',st:'rgba(0,0,0,.5)',lw},{f:rim,st:rim,lw},{f}];
const FLAT=(f,sd='rgba(0,0,0,.35)')=>[{dx:6,dy:8,f:sd},{f}];
const slam=(t,a)=>{const p=seg(t,a,.2);return{s:lerp(2,1,out(p)),o:cl(p*2.2)}};
const pops=(t,a,d,c)=>{const q=pop(t,a,d,c);return{s:Math.max(q,.001),o:q>0?1:0}};
// Figures: ten sprites per style, placed when the numbers are known. v: h a = the score.
function NUM(v,x,y,size,c,pose,o={}){const st=c+(o.st||'');for(let i=0;i<10;i++)art('d'+st+i,o.draw?(q,C,D)=>o.draw(q,i,C,D):(q,C,D)=>tx(q,String(i),0,0,P(100),c==='C'?C:c==='D'?D:c),{box:o.box||[-34,-46,68,92],k:o.k||1.5});const z=size/100;return{k:'n',v,n:'d'+st,x,y,h:z,w:(o.step||62)*z,pose,f:o.f}}
const DASH=(x,y,s,c,pose,o={})=>R(x-s*.13,y-s*.05,s*.26,s*.1,c,pose,o);
// crest 2 - 1 crest
const SCORE=(x,y,s,c,pose,o={})=>{const g=s*(o.gap||.56),cg=s*(o.cg||.5),d=s*(o.cr||.86);return G(pose,[CR('h',x-g-s*.62-cg,y,d),CR('a',x+g+s*.62+cg,y,d),NUM('h',x-g,y,s,c),NUM('a',x+g,y,s,c),DASH(x,y,s,c)],{pv:[x,y],f:o.f})};
// The small line under a win: 1차전, 합계 3 - 2, 승부차기 4 - 3. Only when there is one.
const SUB=(x,y,a,o={})=>G(t=>pops(t,a,.3,1.6),[S(art('sub',q=>rr(q,-190,-27,380,54,27,'#0d1220',GO,4),{box:[-196,-34,392,68]}),null,{x:x-196,y:y-34}),T('sub',x,y,30,'#ffe9a0',null,{w:350})],{pv:[x,y],f:o.f||'sub'});
// Name strip at the bottom of a title scene.
const STRAP=(y,a)=>CUT(640-520,y-40,1040,80,null,[G(t=>({x:-1060*(1-out(seg(t,a,.4)))}),[S(art('strap',(x,C)=>{poly(x,[[-470,-32],[470,-32],[450,32],[-490,32]],C);x.fillStyle='rgba(255,255,255,.85)';poly(x,[[-470,-32],[-458,-32],[-478,32],[-490,32]],GO);poly(x,[[458,-32],[470,-32],[450,32],[438,32]],GO)},{box:[-500,-40,980,80]}),null,{x:140,y:y-40}),T('line',630,y,38,'#fff',null,{w:860})])]);
// Paper: n pieces. mode side = two cannons, rain = from above.
function CONF(t0,n,cols,seed=0,mode='side',end=9){const r=[];for(let i=0;i<n;i++){const s=i+seed,d=rnd(s+500)*(mode==='rain'?2.2:.25),w=9+rnd(s+3)*10;r.push(R(-w/2,-w*.32,w,w*.64,cols[i%cols.length],t=>{const q=t-t0-d;if(q<=0||t>end)return{o:0,x:-60};let X,Y;if(mode==='side'){const L=i%2,a=.62+rnd(s+90)*.62,v=700+rnd(s+40)*1150,k=(1-Math.exp(-2.1*q))/2.1;X=(L?1300:-20)+(L?-1:1)*Math.cos(a)*v*k;Y=600-Math.sin(a)*v*k+q*q*34+q*62}else{X=rnd(s)*1320-20;Y=-30+q*(150+rnd(s+7)*130)}return{x:X+Math.sin(q*3+s)*16,y:Y,r:s%6+q*(2+rnd(s+8)*3),sy:Math.cos(q*5+s)*.8+.2,o:Y>H+30||Y<-60?0:1}},{pv:[0,0],lite:1}))}return r}
const RING=(a,X,Y,c,r0,r1,d=.45)=>S(art('ring'+c,(x,C)=>circ(x,0,0,100,null,c==='C'?C:c,10),{box:[-108,-108,216,216],k:1.6}),t=>{const q=seg(t,a,d);return{s:(r0+out(q)*(r1-r0))/100,o:q>0&&q<1?1-q:0}},{x:X-108,y:Y-108});
const persons=(n,row,o={})=>{const r=[],c=row?['#0c0f16','#141926']:['#1a1f2b','#28304a'],q=o.q||0,Y=o.y+(row?44:0);for(let j=0;j<3;j++)r.push(S(art('men'+row+j,(x,C)=>{for(let i=j;i<n;i+=3){const s=i+row*30,X=-300+i*82+(row?0:40);circ(x,X,Y-44,25,c[q]);rr(x,X-36,Y-22,72,150,24,c[q]);if(rnd(s+4)>.45)line(x,[[X-26,Y],[X-44,Y-86]],c[q],17),line(x,[[X+26,Y],[X+44,Y-86]],c[q],17);if(o.scarf&&rnd(s+4)>.62)line(x,[[X-42,Y-84],[X,Y-70],[X+42,Y-84]],rnd(s)>.5?C:'#fff',12)}},{box:[-360,Y-140,2000,280],k:1}),t=>({y:lerp(230,0,out(seg(t,.05+j*.08,.4)))-Math.abs(Math.sin(t*5+j*2.1+row))*16+300*o.leave(t)})));return r};
const loadArt=async()=>{for(const f of [BH,P,SE,DK,BS,FG,MO,HI,AN,...COMPF])await document.fonts.load(f(40),'승리진출우승격확정선방전정상철벽MOMPK!0123456789/오늘은문닫았어요의?경기결과지감독인점평홈순위ABCDEFGHIJKLMNOPQRSTUVWXYZ\'');await document.fonts.ready;for(const make of MAKERS)make();await Promise.all(CMP.PRE)};
// Letters of the competition sets (art-comp.js).
const COMPF=[['Bricolage Grotesque',800],['Outfit',800],['Barlow Condensed',800],['Barlow Condensed',900],['Antonio',700],['Unbounded',800],['Bodoni Moda',800],['Sofia Sans Semi Condensed',900]].map(([f,w])=>s=>`${w} ${s}px "${f}"`);
const TRO=(X,Y,h,pose,o={})=>({k:'c',v:'t',x:X-h*.375,y:Y-h/2,w:h*.75,h,pose,...o});   // the picture of the competition that was won
const MAKERS=[];
