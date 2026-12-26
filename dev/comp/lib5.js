/* 5차: 폴더에 그림이 없는 사람용 상징 16개. 공식 로고를 옮기지 않은 직접 만든 그림 */
EN.epl='PREMIER LEAGUE';EN.ucl='CHAMPIONS LEAGUE';
const ball=(x,y,r,a='#fff',b='#1a1330')=>{const id='b'+(++uid);return CC(x,y,r,a)+`<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><g clip-path="url(#${id})"><g transform="translate(${x} ${y}) scale(${r/20})">${PG([[0,-8],[7.6,-2.5],[4.7,6.5],[-4.7,6.5],[-7.6,-2.5]],b)}${[0,72,144,216,288].map(t=>`<g transform="rotate(${t})">${LN('M0-8V-14',b,2)}${PG([[-6,-22],[6,-22],[4.6,-15.5],[0,-13],[-4.6,-15.5]],b)}</g>`).join('')}</g></g>`+LN(`M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0`,b,2)};
const shp={sh:'M10 10H90V52C90 76 70 88 50 96C30 88 10 76 10 52z',hx:'M50 3 91 26V74L50 97 9 74V26z',ci:'M50 3a47 47 0 1 0 .01 0z',sq:'M8 8H92V92H8z'};
const frame=(k,f,st,inner,sw=5)=>CL(PT(shp[k],'#000'),RR(0,0,100,100,f)+inner)+LN(shp[k],st,sw,'stroke-linejoin="round"');
const cup=(k,cx,by,h,c)=>TR[k](cx,by,h,c),W2=['#fff','#D5DAE4','#8D97AB'];
const EMB={
 epl:()=>frame('sh','#2B0A3D','#fff',PG([[10,62],[90,34],[90,58],[10,88]],'#00E58A')+PG([[10,84],[90,56],[90,64],[10,92]],'#FF2D78'))+kron(50,42,46,'#fff','#C9BEDA','#FF2D78')+ball(50,60,17),
 liga:()=>frame('ci','#FF4B44','#fff',PT('M50 50V3A47 47 0 0 1 97 50z','#FFC52E')+PT('M50 50H97A47 47 0 0 1 50 97z','#1B1210')+PT('M50 50V97A47 47 0 0 1 3 50z','#C9152B'))+ball(50,50,21,'#fff','#1B1210'),
 bun:()=>RR(47,0,6,14,'#8b9099')+CC(50,5,5,'#c9ced6')+`<g transform="translate(0 6) scale(1 .94)">${frame('sq','#D20515','#fff','')}</g>`+schale(50,88,72),
 seri:()=>CL(PT(shp.sh,'#000'),ITA.map((q,i)=>RR(10+i*26.7,8,27,90,q)).join(''))+LN(shp.sh,'#0B3C8C',6)+PG([[50,26],[72,42],[64,68],[36,68],[28,42]],'#0878D8')+PG([[50,26],[72,42],[50,50]],'#58BEFF')+PG([[50,26],[28,42],[50,50]],'#2BA7FF')+PG([[36,68],[64,68],[50,50]],'#094C9E'),
 ucl:()=>frame('ci','#0A0C5E','#38D6FF',['#FF5F8F','#F4F06A','#5CF0A8','#8B6BFF'].map((q,i)=>LN(`M-4 ${70+i*7}C30 ${84+i*6} 70 ${40+i*7} 104 ${66+i*7}`,q,2.2)).join(''))+PG(Array.from({length:10},(_,i)=>{const r=i%2?14:35,a=-Math.PI/2+i*Math.PI/5;return[50+Math.cos(a)*r,48+Math.sin(a)*r]}),'#fff'),
 uel:()=>frame('hx','#0B0807','#FF5A00',PG([[50,0],[100,0],[100,100],[62,100],[72,50]],'#FF5A00')+[0,1,2].map(i=>LN(`M0 ${26+i*20}L14 ${18+i*20}L26 ${32+i*20}L38 ${20+i*20}L52 ${34+i*20}`,'#FF7A2B',2)).join(''))+cup('tall',50,86,72,W2),
 ecl:()=>frame('ci','#00D65B','#04120A',[0,1,2,3,4].map(i=>LN(`M-4 ${58+i*7}C24 ${30+i*7} 44 ${96+i*3} 70 ${66+i*5}S96 ${40+i*6} 106 ${44+i*7}`,i%2?'#fff':'#04120A',2.6)).join(''))+cup('slim',50,84,70,['#fff','#E3F7EA','#04120A']),
 fa:()=>frame('sh','#D71921','#fff',LN('M8 78C14 12 86 12 92 78','#fff',3)+LN('M17 80C22 24 78 24 83 80','#fff',2)+Array.from({length:9},(_,i)=>{const t=(i+1)/10*Math.PI;return LN(`M${50-42*Math.cos(t)} ${76-47*Math.sin(t)}L${50-33*Math.cos(t)} ${76-37*Math.sin(t)}`,'#fff',1.6)}).join(''))+cup('lid',50,85,56,['#fff','#F3C9CB','#7E0A10']),
 lc:()=>frame('hx','#008F5E','#100C08',PG([[-5,70],[105,34],[105,60],[-5,96]],'#FFD21F')+PG([[-5,74],[105,38],[105,56],[-5,92]],'#E2231A'))+cup('three',50,84,68,['#fff','#DDE2EA','#100C08']),
 cdr:()=>[[47,'#FF0B32'],[40,'#fff'],[37,'#221C35']].map(q=>CC(50,50,q[0],q[1])).join('')+kron(50,46,44)+PT('M24 52H76C74 72 62 80 50 82C38 80 26 72 24 52z','#E9B949')+PT('M50 52H76C74 72 62 80 50 82z','#C28E22')+RR(24,52,52,4,'#7a1020'),
 dfb:()=>PG(rough(6,10,88,40,9,4),'#0B7A45')+PG(rough(4,46,92,44,9,7),'#7A2BFF')+cup('pok',50,90,80,GOL)+RR(20,93,20,5,'#111')+RR(40,93,20,5,'#DD0000')+RR(60,93,20,5,'#FFCC00'),
 cit:()=>PG([[36,60],[20,98],[33,91],[42,99],[50,68]],'#009246')+PG([[64,60],[80,98],[67,91],[58,99],[50,68]],'#CE2B37')+cocc(50,40,38)+ball(50,40,13,'#fff','#16233F'),
 shield:()=>CC(50,50,49,'#0B1B45')+[[46,'#FF7A1A'],[44.5,'#FFD21F'],[43,'#6CC5F2']].map(q=>CC(50,50,q[0],q[1])).join('')+TR.plate(50,91,82,['#F1F4FA','#B4BDCF','#6C7892']),
 sce:()=>CC(50,50,48,'#C60B1E')+CC(50,50,43,'#FFC400')+CC(50,50,38,'#0D0B0C')+CC(50,50,33,'#FF2B07')+cup('bowl',50,80,48,['#fff','#E4E6EB','#0D0B0C'])+kron(50,34,18),
 dsc:()=>frame('ci','#0E0E10','#D8B56A',[['#DD0000',0],['#FFCC00',14]].map(q=>LN(`M-6 ${74+q[1]}C34 ${84+q[1]} 60 ${40+q[1]} 108 ${44+q[1]}`,q[0],13)).join(''))+cup('slim',50,84,70,['#FFF0C2','#E0B04A','#6d4708']),
 sci:()=>frame('sh','#E9C467','#0A1A3C',PG([[10,10],[50,10],[30,50]],'#FFE9AE')+PG([[50,10],[90,10],[72,48]],'#D09C2E')+PG([[10,40],[40,96],[10,96]],'#1A4FC0')+PG([[90,40],[60,96],[90,96]],'#C4202B'))+cup('three',50,82,56,['#fff','#D5DCEA','#0A1A3C'])+tri(29,16,42,6)};
const emb=(id,x,y,s)=>`<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s*10)/1000})">${EMB[id]()}</g>`;
/* 머리판: 폴더 로고가 없으면 상징 그림이 같은 자리에 */
const head0=head,headOwn=(c,x,y,w,h,s=1.22)=>{const S=h*s*1.12;MODE='pack';const r=head0(c,x,y,w,h,s);MODE='own';const t=tile(x,y+h/2-h*s/2,h*s);return r.replace(t,emb(c.id,x-S*.05,y+h/2-S/2,S))};
head=(c,x,y,w,h,s=1.22)=>MODE=='own'?headOwn(c,x,y,w,h,s):head0(c,x,y,w,h,s);
