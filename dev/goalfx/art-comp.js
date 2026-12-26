// The goal scenes and scorer cells of the 대회 큰 세트: the ground of the picked pictures (dev/comp, 4차), words and figures laid over it live.
// Places are in the 684 units of those pictures. No club tint: a competition keeps its own colours whoever scores.
{const{K,EMB,EN,HD,IDS,pic:svg,goalGround}=CMP,Z=1.81,X=x=>x*Z+21,Y=y=>(y-10)*Z+190;
const FN={'Bricolage Grotesque':'bg',Outfit:'of',Antonio:'ao',Unbounded:'ub','Bodoni Moda':'bo',Anton:'al','Big Shoulders Display':'bs',Montserrat:'mo',Figtree:'fg'},HN={P:'p','Black Han Sans':'bh','Noto Serif KR':'se'};
const plates=(c,f)=>c.pl(12,28,140,100,f)+c.pl(532,28,140,100,f),pair=[48,113,571,636];
// w: word [middle x, middle y, width, height]; s: [our crest, our figure, their figure, their crest], y, crest size, figure height
const G={
 seri:{w:[342,79,350,88],s:pair,y:76,g:c=>{const p=[[146,14],[538,14],[518,144],[166,144]].map(q=>q.join()).join(' ');return`<clipPath id="cc"><polygon points="${p}"/></clipPath><g clip-path="url(#cc)"><g transform="translate(146 10)">${c.back(392,134)}</g></g>${plates(c,'#0A1A3C')}`},ink:'#fff',num:'#fff'},
 // 이탈리아 슈퍼컵: 세리에A와 헷갈리지 않게, 끝이 뾰족한 두 장의 삼각기와 그 사이의 금빛 현수막
 sci:{w:[342,74,336,84],s:[62,112,572,622],y:62,cs:42,nh:44,g:c=>{const f=(x,m)=>`<g transform="translate(${x} 0)${m?' translate(148 0) scale(-1 1)':''}"><path d="M0 12H148V92L74 160 0 92z" fill="#C4202B"/><path d="M6 12H142V89L74 152 6 89z" fill="#0A1A3C"/><path d="M14 104 74 160 134 104 142 97V89L74 152 6 89V97z" fill="#F3D27A"/></g>`;return`<clipPath id="cc"><path d="M164 12H520V136L342 154 164 136z"/></clipPath><g clip-path="url(#cc)"><g transform="translate(164 8) scale(1.16 1.24)">${c.back(392,134)}</g></g>${f(10)}${f(526,1)}<rect x="4" y="8" width="676" height="6" rx="3" fill="#0A1A3C"/>`},ink:'#0A1A3C',num:'#F3D27A'},
 liga:{w:[342,73,306,84],s:[54,106,578,630],y:73,ink:'#1B1210',num:'#1B1210',cs:46,nh:42,g:c=>{const q=(x,y,d,f)=>`<path transform="translate(${x} ${y}) scale(56)" d="${d}" fill="${f}"/>`,A='M0 1V0A1 1 0 0 1 1 1z',B='M0 0H1A1 1 0 0 1 0 1z',D='M1 0V1A1 1 0 0 1 0 0z',E='M1 1H0A1 1 0 0 1 1 0z';return`<clipPath id="cc">${c.pl(140,16,404,114,'#000')}</clipPath><g clip-path="url(#cc)"><rect x="140" y="16" width="404" height="114" fill="#FF4B44"/>${[[140,17,E,'#FFC52E'],[140,73,D,'#FFD9D2'],[196,17,B,'#FF6A5E'],[196,73,A,'#FF7F75'],[252,17,D,'#FF6A5E'],[308,73,E,'#FF7F75'],[364,17,A,'#FF6A5E'],[420,73,B,'#FF7F75'],[432,17,E,'#FF7F75'],[488,17,A,'#1F57D6'],[488,73,B,'#FFC52E']].map(z=>q(...z)).join('')}</g>${c.pl(18,30,112,86,'#fff')}${c.pl(554,30,112,86,'#fff')}`}},
 bund:{cells:1,w:[342,81,376,86],g:c=>{let p='';for(let i=0;i<10;i++)p+=`<rect x="${20+i*66}" y="16" width="2.5" height="130" fill="#A30310"/>`;return`<rect x="20" y="16" width="644" height="130" fill="#D20515"/>${p}${c.pl(34,32,112,98,'#141414')}${c.pl(538,32,112,98,'#141414')}`},s:[66,116,566,617],y:81,ink:'#141414',num:'#fff',cs:46,nh:52},
 roar:{w:[342,79,340,96],s:[55,116,568,629],y:78,ink:'#FFF4EA',num:'#FFF4EA',rim:'#0B0807'},
 road:{w:[342,76,320,78],s:[60,121,563,625],y:76,ink:'#fff',num:'#04120A'},
 facup:{nw:42,w:[342,70,310,82],s:[88,142,542,596],y:68,ink:'#fff',num:'#fff'},
 lcup:{w:[346,76,320,88],s:[92,136,560,606],y:75,ink:'#fff',num:'#fff',cs:42,nh:42,nw:36},
 copa:{dy:-13,w:[342,88,360,74],s:[62,106,578,622],y:72,ink:'#fff',num:'#221C35',cs:42,nh:38},
 pokal:{w:[342,74,340,90],s:[56,108,576,626],y:76,nw:44,ink:'#fff',num:'#fff'},
 coppa:{w:[342,82,280,90],s:[56,122,562,628],y:80,ink:'#16233F',num:'#fff'},
 shield:{w:[372,80,286,74],s:[86,134,582,628],y:80,nw:40,ink:'#0B1B45',num:'#fff',cs:44,nh:44},
 sce:{w:[342,78,350,70],s:[46,106,578,638],y:78,ink:'#fff',num:'#fff',nh:42,g:()=>`<rect x="12" y="24" width="660" height="108" fill="#0D0B0C"/><g>${[[82,'#C60B1E'],[75,'#FFC400'],[68,'#0D0B0C'],[63,'#FF2B07']].map(q=>`<circle cx="342" cy="78" r="${q[0]}" fill="${q[1]}"/>`).join('')}</g><rect x="12" y="128" width="660" height="4" fill="#FF2B07"/>`},
 dsc:{w:[342,80,360,72],s:[52,112,572,632],y:80,ink:'#F7EFDC',num:'#14110A',rim:'#0E0E10'}};
for(const set in IDS){const c=K[IDS[set]],g=G[set],dy=g.dy||0,YY=y=>Y(y+dy),fl=FN[c.f]||(c.fw===900?'b9':'b8'),fh=HN[c.k],[hb,hi]=HD[c.id]||[c.em,c.emOn];
 const ground=svg('goal-'+set,0,0,684,176,()=>g.g?g.g(c):goalGround(c.id)),emb=svg(set+'emb',-3,-3,106,106,()=>EMB[c.id]()),strip=s=>s.replace(/<rect[^>]*height="[45]"[^>]*>/g,'').replace(/<path[^>]*stroke-width="1.2"[^>]*>/,'').replace(/<circle[^>]*r="4"[^>]*>/g,'');
 const tab=svg(set+'tab',0,0,200,34,()=>strip(c.pl(6,4,188,25,hb))),mk=svg(set+'mk',0,0,74,30,()=>strip(c.pl(4,3,64,23,hb))),cell=g.cells&&svg(set+'cell',0,0,60,80,()=>c.pl(1,1,56,75,c.pa));
 const draw=x=>x.drawImage(ground,X(0),YY(0),684*Z,176*Z),ch=g.cells?92:0,ringed=g.rim?[[7,0,0,g.rim]]:[];
 const pin=(k)=>k.map(v=>Math.round(X(v)));
 FX[set]={fonts:[...new Set([fl,fh])],pad:g.rim?12:6,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],
  word:{fl,fh,gap:c.f==='Montserrat'||c.f==='Figtree'||c.f==='Unbounded'?-.02:.01,gh:c.k==='P'?-.04:0,skew:c.sk?.21:0,x:X(g.w[0])-g.w[2]*Z/2,y:YY(g.w[1]),w:g.w[2]*Z,h:g.w[3]*Z*(g.cells?.86:1),ops:[...ringed,[0,0,0,[g.ink,g.ink,g.cells?g.ink:'#fff']]]},
  num:{fl,fh:fl,h:(g.nh||46)*Z,w:(g.nw||56)*Z,skew:c.sk?.21:0,hot:[[0,0,0,[g.num,g.num,'#fff']]],dim:[[0,0,0,[g.num,g.num,'#fff'],.86]],roll:[1.2,.3]},
  art:{ground:draw,shade:x=>{draw(x);x.globalCompositeOperation='source-in';x.fillStyle='rgba(20,22,30,.62)';x.fillRect(-100,-300,1600,1100);x.globalCompositeOperation='source-over'},
   tab:x=>{x.drawImage(tab,470,140,340,58);const fit=n=>{x.font=`${c.fw} ${n}px "${c.f}"`;return x.measureText(EN[c.id])};let n=27,m=fit(n);while(m.width>250||m.actualBoundingBoxAscent>21)m=fit(--n);x.textAlign='center';x.textBaseline='alphabetic';x.fillStyle=hi;x.fillText(EN[c.id],656,167+m.actualBoundingBoxAscent/2)},em:x=>x.drawImage(emb,452,132,68,68),
   mark:x=>x.drawImage(mk,824,143,126,51),...(g.cells?{cell:x=>x.drawImage(cell,0,0,150,200)}:{})},
  ...(g.cells?{tiles:{cell:[150,200]}}:{}),
  nodes:[S('ground',set==='pokal'?[['in',0,0,.24,'o',{s:.3,o:0}]]:set==='bund'?[['in',0,0,.34,'b',{y:-90,o:0}]]:set==='dsc'||set==='road'?[['wipe',0,0,.5,'o']]:[['wipe',0,0,.36,'o']]),
   {...S('shade',fade(.1,.2)),only:[2]},
   {k:'crest',side:0,x:pin(g.s)[0],y:YY(g.y),d:(g.cs||50)*Z,tr:[['in',.3,0,.36,'b',{s:-1}]]},{k:'crest',side:1,x:pin(g.s)[3],y:YY(g.y),d:(g.cs||50)*Z,tr:[['in',.36,0,.36,'b',{s:-1}]]},
   {k:'word',...(g.cells?{y:YY(g.w[1]),cells:{x:X(g.w[0])-g.w[2]*Z/2,w:g.w[2]*Z,max:88*Z*.6,h:ch*Z,tr:[['in',.3,.07,.34,'b',{y:-60,o:0}]]}}:{}),tr:set==='pokal'?[['in',.26,.05,.2,'o',{s:.8,o:0}]]:set==='dsc'||set==='road'?[['in',.32,.07,.4,'o',{o:0}]]:g.cells?[['in',.3,.07,.34,'b',{y:-60,o:0}]]:[['in',.3,.05,.34,'o',{y:70,o:0}]]},
   {k:'num',side:0,x:pin(g.s)[1],y:YY(g.y),tr:[['in',.62,0,.28,'o',{y:26,o:0}]]},{k:'num',side:1,x:pin(g.s)[2],y:YY(g.y),tr:[['in',.68,0,.28,'o',{y:26,o:0}]]},
   S('tab',[['in',.8,0,.3,'o',{y:24,o:0}]]),S('em',pop(.95,.3)),{k:'mark',n:'mark',x:0,y:0,step:128,tx:63,fs:26,c:hi,tr:[['in',1.05,.12,.24,'o',{y:24,o:0}]]}]};
 const plate=(w,m)=>svg(set+'row'+w,0,0,w/Z,130/Z,()=>c.pl(0,0,w/Z-(set==='bund'?3:0),130/Z-(set==='bund'?4:/^(seri|sci)$/.test(set)?4:0),c.pa));
 const size=[676,452],im=size.map(plate);
 ROW[set]={y:462,x:c.id==='seri'||c.id==='sci'||c.id==='lc'?38:26,shape:set==='road'?HOLE.round:HOLE.sq(set==='liga'||set==='copa'?10:0),ring:[c.em===c.pa?c.ac:c.em,4],name:c.paOn,sub:c.hot,no:[fl,0,c.paOn],chip:[c.em,c.emOn],cell:(q,x,y,X1,Y1,C,D,m)=>q.drawImage(im[m?0:1],x,y,X1-x,Y1-y)};
}}
