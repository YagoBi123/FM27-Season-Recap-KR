/* 4차: 폴더의 로고와 트로피가 먼저, 없으면 직접 그린 것. 이름을 가려도 알아보게 상징을 더함 */
let MODE='own';
const EN={liga:'LALIGA',bun:'BUNDESLIGA',seri:'SERIE A',uel:'EUROPA LEAGUE',ecl:'CONFERENCE LEAGUE',fa:'FA CUP',lc:'CARABAO CUP',cdr:'COPA DEL REY',dfb:'DFB-POKAL',cit:'COPPA ITALIA',shield:'COMMUNITY SHIELD',sce:'SUPERCOPA DE ESPAÑA',dsc:'SUPERCUP',sci:'SUPERCOPPA ITALIANA'};
const PH={liga:'uel',bun:'super',seri:'ucl',uel:'uel',ecl:'uecl',fa:'cup',lc:'cont',cdr:'uel',dfb:'ucl',cit:'uecl',shield:'super',sce:'uel',dsc:'ucl',sci:'uecl'},HD={bun:['#141414','#fff'],fa:['#fff','#C4121A'],liga:['#1B1210','#fff'],ecl:['#04120A','#fff'],cdr:['#FF0B32','#fff'],cit:['#16233F','#fff'],dfb:['#F4F1E8','#0A1F16']};
const ITA=['#009246','#fff','#CE2B37'],ESP=['#C60B1E','#FFC400','#C60B1E'],GER=['#111','#DD0000','#FFCC00'];
const RBN={liga:ESP,bun:GER,seri:ITA,fa:['#D71921','#fff','#D71921'],lc:['#E2231A','#fff','#00A86B'],cdr:ESP,dfb:GER,cit:ITA,sce:ESP,dsc:GER,sci:ITA};
/* 손잡이에 묶어 늘어뜨린 띠 */
const ribbon=(cx,y,w,h,cs)=>[-1,1].map(s=>{const X=cx+s*w,t=h*.07;return cs.map((q,i)=>{const a=X+s*(i-1.5)*t,b=X+s*(i-.5)*t,k=s*h*.045;return PT(`M${n1(a)} ${n1(y)}H${n1(b)}C${n1(b+k*.2)} ${n1(y+h*.2)} ${n1(b+k*1.5)} ${n1(y+h*.3)} ${n1(b+k)} ${n1(y+h*.5)}L${n1(b+k-s*t*.5)} ${n1(y+h*(.47))}L${n1(a+k)} ${n1(y+h*.5)}C${n1(a+k*1.5)} ${n1(y+h*.3)} ${n1(a+k*.2)} ${n1(y+h*.2)} ${n1(a)} ${n1(y)}z`,q)}).join('')}).join('');
const kron=(cx,by,w,f='#FFC93C',d='#B47A0E',j='#E0122F')=>{const k=w/100;return `<g transform="translate(${n1(cx-w/2)} ${n1(by-78*k)}) scale(${k})">${PT('M8 78 0 26 26 46 50 8 74 46 100 26 92 78z',f)}${PT('M50 8 74 46 100 26 92 78H50z',d,'opacity=".35"')}${RR(8,66,84,12,d)}${CC(0,24,6,f)}${CC(100,24,6,f)}${CC(50,6,7,f)}${CC(50,54,6,j)}${CC(26,58,4.5,'#1b8f4d')}${CC(74,58,4.5,'#1b8f4d')}</g>`};
const scud=(cx,y,w,sw=8)=>{const h=w*1.16,X=cx-w/2,d=`M${X} ${y}H${X+w}V${y+h*.52}C${X+w} ${y+h*.8} ${cx+w*.2} ${y+h*.92} ${cx} ${y+h}C${cx-w*.2} ${y+h*.92} ${X} ${y+h*.8} ${X} ${y+h*.52}z`;return CL(PT(d,'#000'),ITA.map((q,i)=>RR(X+w*i/3,y,w/3+1,h,q)).join(''))+LN(d,'#F4C64B',sw)};
const cocc=(cx,cy,r)=>[[1,'#CE2B37'],[.69,'#fff'],[.38,'#009246']].map(q=>CC(cx,cy,r*q[0],q[1])).join('')+bez(36,i=>`<g transform="rotate(${i*10} ${cx} ${cy})">${LN(`M${cx} ${cy-r}V${cy-r*.42}`,'#000',1.6,'opacity=".13"')}</g>`);
const gate=(cx,by,w,f)=>{const k=w/220;return `<g transform="translate(${n1(cx-w/2)} ${n1(by-150*k)}) scale(${k})" fill="${f}">${[10,46,80,124,158,194].map((x,i)=>`<rect x="${x}" y="66" width="16" height="84"/>`).join('')}<path d="M0 40H220V66H0zM22 28H198V40H22zM76 14H144V28H76zM84 14C82 2 94 0 96 10L104 4 108-10 112 4 120 10C124 0 136 2 134 14z"/></g>`};
const schale=(cx,by,h)=>`<g transform="translate(${n1(cx)} ${n1(by-h/2)}) scale(${h/100})">${CC(0,0,50,'#8993A6')}${CC(0,0,48,'#E6EAF1')}${CC(0,0,48,'#C2CAD7','clip-path="inset(0 0 0 50%)"')}${CC(0,0,41,'#9AA4B6')}${CC(0,0,39.5,'#D9DFE9')}${bez(18,i=>`<g transform="rotate(${i*20})">${RR(-5.4,-38,10.8,4.6,'#7d889c')}${RR(-4.6,-31.5,9.2,4,'#7d889c')}</g>`)}${CC(0,0,25,'#8993A6')}${CC(0,0,23.5,'#F0F3F8')}${bez(10,i=>`<g transform="rotate(${i*36})">${PG([[-4.2,-15],[0,-21],[4.2,-15],[0,-9]],i%2?'#159A5C':'#0C6E41')}</g>`)}${CC(0,0,7.5,'#D8A63A')}${CC(0,0,5.5,'#F6D67F')}</g>`;
/* 분데스리가: 못에 건 점수판 */
K.bun={id:'bun',n:'분데스리가',f:'Big Shoulders Display',fw:900,k:'Black Han Sans',kw:400,on:'#fff',bg:'#D20515',ac:'#141414',acOn:'#fff',pa:'#fff',paOn:'#141414',hot:'#C00412',em:'#D20515',emOn:'#fff',tro:'pok',tc:SIL,lay:'L',
 back:(w,h)=>RR(0,0,w,h,'#D20515')+bez(Math.ceil(w/60),i=>RR(i*60,0,2.5,h,'#A30310')+(i%3==1?RR(i*60,0,60,h,'#DB1524'):'')),
 pl:(x,y,w,h,f)=>RR(x+3,y+4,w,h,'#00000040')+RR(x,y,w,h,f)+(h>50&&f!='#D20515'?CC(x+11,y+11,4,'#8b9099')+CC(x+w-11,y+11,4,'#8b9099'):'')};
GO.bun=c=>RR(20,16,644,130,'#D20515')+bez(10,i=>RR(20+i*66,16,2.5,130,'#A30310'))+c.pl(34,34,112,94,'#1F57D6')+IM('bc.svg',44,58,46)+F(c,116,106,'2',72,'#fff','middle')+c.pl(538,34,112,94,'#141414')+F(c,568,106,'1',72,'#fff','middle')+IM('bu.svg',594,58,46)+[0,1,2,3].map(i=>`<g transform="rotate(${[0,0,0,7][i]} ${162+i*92} 26)">${c.pl(160+i*92,24,84,116,'#fff')}${F(c,202+i*92,127,'GOAL'[i],112,'#141414','middle')}</g>`).join('')+strip(c,88,164,508);
/* 바탕 보강 */
{const b=K.fa.back;K.fa.back=(w,h)=>b(w,h).replace('opacity="0.42"','opacity=".42"')+'';
 const g0=(w,h)=>{const g=GR(['#E32A30','#A80F17']);return g[0]+RR(0,0,w,h,g[1])+PT(`M${w*.56} 0H${w*.7}L${w*.93} ${h}H${w*.76}z`,'#fff')+PT(`M${w*.7} 0H${w*.79}L${w} ${h*.88}V${h}H${w*.93}z`,'#F2C9CB')+PT(`M${w*.79} 0H${w*.86}L${w} ${h*.52}V${h*.88}z`,'#7E0A10')+CL(PT(`M0 0H${w*.56}L${w*.76} ${h}H0z`,'#000'),archW(w,h,'#fff',.62,.07))+CL(PT(`M${w*.56} 0H${w}V${h}H${w*.76}z`,'#000'),archW(w,h,'#B0141C',.5,.07))};K.fa.back=g0;
 K.dsc.back=(w,h)=>RR(0,0,w,h,'#0E0E10')+[['#2b2b2e',0],['#DD0000',1],['#FFCC00',2]].map(q=>{const o=q[1]*h*.2;return LN(`M${n1(w*.1)} ${n1(h*1.3+o)}C${n1(w*.62)} ${n1(h*1.0+o)} ${n1(w*.62)} ${n1(h*.22+o)} ${n1(w*1.03)} ${n1(h*.1+o)}`,q[0],n1(h*.19))}).join('')+bez(6,i=>LN(`M${n1(w*.3)} ${n1(h*(.86-i*.035))}C${n1(w*.6)} ${n1(h*(.84-i*.03))} ${n1(w*.6)} ${n1(h*(.08-i*.03))} ${n1(w*1.03)} ${n1(h*(-.04-i*.03))}`,'#D8B56A',1.3,'opacity=".7"'));
 K.sce.back=(w,h)=>RR(0,0,w,h,'#0D0B0C')+[[.86,'#C60B1E'],[.79,'#FFC400'],[.71,'#0D0B0C'],[.66,'#FF2B07']].map(q=>CC(w*.7,h*.5,h*q[0],q[1])).join('');
 const d=K.dfb.back;K.dfb.back=(w,h)=>{const s=d(w,h),i=s.indexOf('<polygon',s.indexOf('#7A2BFF'));return s.replace(/<rect[^>]*height="7"[^>]*>/g,'')+gate(w*.75,h*.97,w*.46,'#042b1c')+RR(0,h-15,w,5,'#111')+RR(0,h-10,w,5,'#DD0000')+RR(0,h-5,w,5,'#FFCC00')};
 const s0=K.seri.back;K.seri.back=(w,h)=>s0(w,h)+tri(0,h-12,w,12)}
/* 트로피: 폴더 사진 먼저 */
for(const id in EN){const c=K[id],old=TR[c.tro];c.tro='T_'+id;TR[c.tro]=(cx,by,h,tc)=>{
 const pack=MODE=='pack',ph=()=>IM2('trophy-drawn-'+PH[id]+'.png',cx-h*.375,by-h,h*.75,h);
 let bk='';if(id=='seri')bk=scud(cx,by-h*.98,h*.8,6);if(id=='cit')bk=cocc(cx,by-h*.56,h*.5);
 if(pack)return bk+ph();
 if(id=='bun')return schale(cx,by,h*.98);
 if(id=='seri')h*=.74;if(id=='cit')h*=.76;
 const m={liga:[.27,.76],fa:[.27,.58],lc:[.3,.7],cdr:[.3,.62],dfb:[.24,.82],sce:[.3,.62],dsc:[.24,.8],sci:[.3,.7]}[id];
 return bk+(m?ribbon(cx,by-h*m[1],h*m[0],h,RBN[id]):'')+old(cx,by,h,tc)+((id=='cdr'||id=='sce')?kron(cx,by-h*.7,h*(id=='cdr'?.34:.26)):'')}}
const IM2=(f,x,y,w,h)=>`<image href="a/${f}" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" style="filter:drop-shadow(0 8px 10px #0006)"/>`;
/* 로고 자리: 폴더 로고 + 이름, 없으면 그 대회 글자체로 쓴 이름 */
const tile=(x,y,s)=>`${RR(x,y,s,s,'#fff',`rx="${s*.14}"`)}${RR(x+3,y+3,s-6,s-6,'none',`rx="${s*.11}" stroke="#7d8697" stroke-width="1.6" stroke-dasharray="5 4"`)}${TT(x+s/2,y+s*.47,'대회',s*.27,'#333b49','P',850,'middle')}${TT(x+s/2,y+s*.76,'로고',s*.27,'#333b49','P',850,'middle')}`;
let head=(c,x,y,w,h,s=1.22,al='l')=>{if(MODE=='blind')return '';const S=h*s,p=MODE=='pack',X=p?x+S*.78:x,W=p?w-S*.78:w;return c.pl(X,y,W,h,(HD[c.id]||[c.em])[0]).replace(/<rect[^>]*height="[45]"[^>]*>/g,'').replace(/<path[^>]*stroke-width="1.2"[^>]*>/,'').replace(/<circle[^>]*r="4"[^>]*>/g,'')+F(c,X+W/2+(p?S*.1:0),y+h*.5,EN[c.id],h*.66,(HD[c.id]||[0,c.emOn])[1],'middle',` data-fit="${n1(W-h*.9-(p?S*.2:0))}" data-h="${n1(h*.7)}" data-cy="${n1(y+h*.5)}"`)+(p?tile(x,y+h/2-S/2,S):'')};
const inj=(s,x)=>s.replace(/<\/svg>$/,x+'</svg>');
const win4=c=>inj(winT(c),c.lay=='C'?head(c,18,14,164,36):head(c,388,12,300,46))+'';
const mom4=c=>{const R=c.lay!='L';return inj(momT(c),head(c,R?430:18,R?316:316,R?270:270,42))};
const cup4=c=>inj(cupT(c),c.lay=='C'?head(c,18,16,250,46):head(c,30,16,320,48));
{const g=GO.cdr;GO.cdr=c=>g(c)+'';}
const goal4=c=>pitch(271,`<svg width="684" height="262" viewBox="0 0 684 262" style="display:block">${`<g transform="translate(30 26) scale(.912)">${GO[c.id](c)}${c.id=='cdr'?kron(342,34,40):''}</g>`}${head(c,222,2,240,34,1.45)}</svg>`);
const mini4=c=>mini(c).replace(/<\/svg>/,head(c,506,14,196,46,1.35)+'</svg>');
const hero4=(c,a,b)=>heroV(c,a,b).replace(/<\/svg>$/,MODE=='pack'?tile(226,84,64)+'</svg>':MODE=='own'?emb(c.id,224,82,68)+'</svg>':'</svg>');
const fitAll=()=>document.querySelectorAll('[data-fit]').forEach(t=>{let f=+t.getAttribute('font-size');const w=t.getBBox().width,W=+t.dataset.fit;if(w>W){f*=W/w;t.setAttribute('font-size',f)}const m=document.createElement('canvas').getContext('2d');m.font=`${t.getAttribute('font-weight')} ${f}px "${t.getAttribute('font-family')}"`;const q=m.measureText('H');const by=+t.dataset.cy+q.actualBoundingBoxAscent/2;t.setAttribute('y',by);if(t.style.transformOrigin)t.style.transformOrigin=t.getAttribute('x')+'px '+by+'px'});
const inMode=(m,c,f)=>{const o=MODE,n=c.n;MODE=m;if(m=='blind')c.n='';const r=f(c);MODE=o;c.n=n;return r};
K.fa.tc=['#E3E8F1','#8F9AB0','#46516B'];
