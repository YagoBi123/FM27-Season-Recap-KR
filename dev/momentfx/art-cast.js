// The win, title and save scenes of 잉글랜드 중계 (isle); dev/castart.js has their shapes.
// A win tells it from our side: u is always us, o the other side. The wide window (x -48 to 1328) is the shape they are laid out for.
const FG=s=>`900 ${s}px Figtree, P`,MO=s=>`900 ${s}px Montserrat, P`,HI=s=>`700 ${s}px Hind, P`,AN=s=>`400 ${s}px Anton`,FN=(w,f)=>/[가-힣]/.test(w)?P:f;
MAKERS.push(()=>{
const{box,shard,shards,crown,PV,LIME,PO,lights,outline,deep,starball,stage,navy,gold,star5,trophy}=CAST,X0=-52,XW=1384;
// A drawing of its own size; k is low because these grounds are soft.
const pic=(id,x,y,w,h,pose,draw,k=1,o={})=>S(art(id,draw,{box:[x,y,w,h],k}),pose,o);
const say=(id,ko,en,x,y,fs,c,pose,al='center',o={})=>[[ko,'!en'],[en,'en']].map(([s,f],i)=>S(art('say'+id+i,q=>tx(q,s,al==='center'?0:al==='left'?-230:230,0,`800 ${fs}px P`,c,al),{box:[-240,-fs*.75,480,fs*1.5]}),pose,{x:x-(al==='center'?240:al==='left'?10:470),y:y-fs*.75,f}));
const up=(a,d=.4,y=60)=>t=>rise(t,a,d,y),sh=(a,d=.25)=>t=>show(t,a,d);
const conf=(n,cols,h,seed)=>x=>{for(let i=0;i<n;i++){x.save();x.translate(X0+rnd(i*3+seed)*XW,rnd(i*7+seed)*h);x.rotate(rnd(i+seed)*6);x.fillStyle=cols[i%cols.length];x.fillRect(-8,-4,16,8+rnd(i)*5);x.restore()}};
const cup=(X,Y,h,silver,base,pose)=>[TRO(X,Y-h/2,h,pose,{f:'tro'}),S(art('cup',(x,C)=>trophy(x,silver,C,base),{box:[-108,-240,216,242],k:h/240*1.1}),pose,{x:X-h*.45,y:Y-h,w:h*.9,h:h*242/240,f:'!tro'})];
// The competition's own logo from the user's FM graphics, or our drawn mark.
const mark=(X,Y,d,pose,own,plate)=>G(pose,[S(art('mk',x=>own(x),{box:[-60,-64,120,128],k:d/100*1.3}),null,{x:X-d*.6,y:Y-d*.64,w:d*1.2,h:d*1.28,f:'!logo'}),G(null,[plate&&S(art('mkp',x=>circ(x,0,0,58,plate),{box:[-60,-60,120,120],k:1.6}),null,{x:X-d*.66,y:Y-d*.66,w:d*1.32,h:d*1.32}),CR('l',X,Y,d*.86)],{f:'logo'})],{pv:[X,Y]});
const dash=(X,Y,w,h,c,pose)=>S(art('dash'+c,x=>rr(x,0,0,60,18,4,c),{box:[0,0,60,18]}),pose,{x:X-w/2,y:Y-h/2,w,h});

/* ---- 잉글랜드 중계 ---- */
// epl-bolt-v1 (jacob 12-26 23:45 KST "2 과감하게"): club colour and purple meet on a green flash of lightning. The tall ground is for the 6 : 4 window.
const GR='#00ff85',PL='#5c1f8a',SOFT='#dcc9e3',em=x=>crown(x,0,0,100);
// the seam from (a, top) to (b, bottom), with the step of a flash in the middle
const seam=(a,b,top,bot)=>{const m=(top+bot)/2,k=(a-b)*.5,s=46;return[[a,top],[a-k-s/2,m+8],[a-k+s,m-6],[b,bot]]};
const fields=(id,top,bot,parts,o={})=>pic(id,X0,top,XW,bot-top,sh(0,.25),(x,C)=>{x.fillStyle=PV;x.fillRect(X0,top,XW,bot-top);parts.forEach(([a,b,side,f])=>{const p=seam(a,b,top-10,bot+10),e=side<0?X0-9:X0+XW+9;poly(x,[...p,[e,bot+10],[e,top-10]],f==='C'?C:f)});parts.forEach(([a,b])=>{const p=seam(a,b,top-10,bot+10);x.lineJoin='miter';x.lineWidth=13;x.strokeStyle=GR;x.beginPath();p.forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.stroke()})},.7,o);
const two=(...parts)=>[R(0,0,W,H,PV,sh(0,.15),{full:1}),fields('gr',0,H,parts,{f:'!half'})],tall=(top,bot,...parts)=>fields('grt',top,bot,parts,{f:'half'});
const digit=(v,x,y,s,c)=>DIG(v,x,y,s,c,FG,null,'f',66),bar=(x,y,w,h,c,pose)=>R(x-w/2,y-h/2,w,h,c,pose);
{const side=(v,name,g,x,a)=>[CR(v,x,206,176,up(a,.45,30)),T(name,x,344,46,'#fff',up(a+.08,.4,24),{w:330}),G(up(a+.14,.4,24),[0,1,2].map(i=>T(g+i,x,402+i*40,29,SOFT,null,{w:320})))];
scene('islew',{dur:4},O=>G(ends(O),[two([520,390,-1,'C'],[892,762,1,PL]),tall(-190,910,[548,352,-1,'C'],[930,734,1,PL]),
 PUT(1.12,640,140,640,-30,WINS((w,l,f)=>LET(w,FN(w,FG),640,140,300,94,-3,[{f:'#fff'}],(i,t)=>rise(t,.25+i*.08,.45,40),{id:'iw'+l,f}))),
 PUT(1.12,640,330,640,250,G(up(.35,.5,40),[digit('u',568,330,190,GR),bar(640,334,44,22,GR),digit('o',712,330,190,GR)])),
 PUT(1.12,198,330,206,300,side('u','us','g',198,.45)),PUT(1.12,1082,330,1074,300,side('o','op','o',1082,.53)),
 PUT(1.1,628,560,628,650,G(sh(1.1,.3),[say('m','최우수 선수','MAN OF THE MATCH',616,508,25,SOFT,null),T('mom',616,562,44,'#fff',null,{w:250}),T('rate',616,626,50,GR,null,{w:200})],{f:'mom'}))]));}
const eplCup=(x)=>{const g=CAST.lg(x,58,0,162,0,[[0,'#8d96ab'],[.24,'#e6eaf2'],[.42,'#f7f8fb'],[.62,'#c0c7d6'],[.86,'#7a849b'],[1,'#a5adbf']]),P=(d,f)=>{x.fillStyle=f;x.fill(new Path2D(d))};x.lineWidth=6.5;x.strokeStyle=g;x.stroke(new Path2D('M66 66C24 58 22 112 78 122M154 66c42-8 44 46-12 56'));P('M80 46 74 18l16 12 20-20 20 20 16-12-6 28z',CAST.lg(x,74,0,146,0,['#a98a4a','#ecd9a6','#8f7136']));P('M62 50h96l-3 34c-3 40-19 62-37 68v26h-16v-26C84 146 68 124 65 84zM58 46h104v7H58zM100 176h20c2 12 10 17 24 21v7H76v-7c14-4 22-9 24-21z',g);P('M74 204h72v34H74z','#240028')};
{const pose=t=>rise(t,.25,.8,70),ch=600;
scene('islec',{dur:6.4},O=>G(ends(O),[two([880,640,1,PL]),TRO(1000,360,ch,pose,{f:'tro'}),S(art('cup',eplCup,{box:[20,6,180,234],k:ch/234*1.1}),pose,{x:1000-90*ch/234,y:60,w:180*ch/234,h:ch,f:'!tro'}),
 mark(104,108,92,t=>pops(t,.4,.4),em,'#fff'),CUPS((w,l,f)=>LET(w,FN(w,FG),56,300,560,226,-8,[{f:'#fff'}],(i,t)=>rise(t,.35+i*(w.length>4?.04:.1),.5,70),{id:'ic'+l,f,al:'l'})),
 CR('u',112,556,112,up(.9)),G(up(.95),[T('club',192,524,48,'#fff',null,{al:'l',w:430}),T('comp',192,574,29,SOFT,null,{al:'l',w:430}),T('year',192,612,26,SOFT,null,{al:'l',w:200})])]));}
scene('isles',{dur:2.6},O=>G(ends(O),[two([820,600,1,'C']),G(t=>rise(t,.15,.45,90),[CR('p',986,382,676)],{f:'face'}),S(art('b',x=>ball(x,0,0,170),{box:[-180,-180,360,360]}),t=>{const q=out(seg(t,.2,.45));return{x:lerp(500,0,q),y:lerp(-260,0,q),r:(1-q)*5,o:q>0?1:0}},{x:810,y:180,f:'!face'}),
 mark(104,140,92,t=>pops(t,.3,.35),em,'#fff'),PEN((w,l,f)=>LET(w,FN(w,FG),60,340,540,208,-8,[{f:'#fff'}],(i,t)=>rise(t,.12+i*.06,.4,60),{id:'is'+l,f,al:'l'})),T('gk',60,540,46,GR,up(.4,.35,26),{al:'l',w:470})]));
scene('islem',{dur:4},O=>G(ends(O),[two([830,610,1,'C']),HALF(pic('grt',X0,-380,XW,1480,sh(0,.25),(x,C)=>{x.fillStyle=PV;x.fillRect(X0,-380,XW,1480);const e=[[X0-9,360],[610,318],[590,372],[1341,300]];poly(x,[[X0-9,-390],[1341,-390],...[...e].reverse()],C)},.5)),
 PUT(1.12,960,378,640,-60,G(t=>rise(t,.15,.55,70),[CR('p',960,378,684)],{f:'face'}),G(t=>rise(t,.15,.55,70),[CR('u',980,340,380)],{f:'!face'})),
 HALF(pic('gre',X0,280,XW,820,null,x=>{const e=[[X0-9,360],[610,318],[590,372],[1341,300]];poly(x,[...e,[1341,1110],[X0-9,1110]],PV);x.lineWidth=13;x.strokeStyle=GR;x.beginPath();e.forEach((q,i)=>x[i?'lineTo':'moveTo'](...q));x.stroke()},.8)),
 PUT(1.2,60,360,130,690,say('b','최우수 선수','PLAYER OF THE MATCH',60,116,29,SOFT,up(.3,.4,24),'left'),T('last',60,200,100,'#fff',up(.36,.4,24),{al:'l',w:500}),T('rate',60,376,190,GR,up(.5,.45,30),{al:'l',w:330}),
  G(up(.7,.4,24),[0,1,2].map(i=>G(null,[T('v'+i,60+i*160,556,66,'#fff',null,{al:'l',w:140}),T('k'+i,60+i*160,614,27,SOFT,null,{al:'l',w:140})],{f:'v'+i}))),mark(452,414,84,t=>pops(t,.9,.4),em,'#fff'))]));
});
