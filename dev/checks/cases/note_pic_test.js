// note-pic-v1 + score-out-v1: the web board reads each note's small picture as values, and crests stand outside the score
const fs=require('fs'),assert=require('assert'),L=process.argv[2];
const inf=fs.readFileSync(L+'/mod-infm.js','utf8'),pn=fs.readFileSync(L+'/mod-pnote.js','utf8'),rare=fs.readFileSync(L+'/mod-pnoterare.js','utf8'),cb=fs.readFileSync(L+'/mod-chatboard.js','utf8');
function grab(src,name,ind){const i=src.indexOf(ind+'function '+name+'(');assert(i>=0,name);let e=src.indexOf('\n'+ind+'}',i),one=src.indexOf('\n',i);return src.slice(one-1,one).includes('}')&&(src.slice(i,one).split('{').length===src.slice(i,one).split('}').length)?src.slice(i,one):src.slice(i,e+ind.length+2);}
const E=s=>String(s),esc=E,pct=(a,b)=>a+b>0?a/(a+b)*100:50,tmc=()=>'<span></span>',ln=s=>s,boardText=(s,n)=>String(s==null?'':s).slice(0,n),pnPlain=s=>String(s||'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),faceOf=(d,p)=>p.name==='Junji Araki'?'/img/face/4':undefined;
eval(['icon','dots','gauge','rank','spark','pie'].map(n=>grab(pn,n,'  ')).join('\n')+'\n'+grab(rare,'vs','    ')+'\n'+grab(inf,'notePic','  '));
const N=(g,o)=>notePic({},Object.assign({g,t:'제목',l1:'',l2:''},o),o&&o.img),c={U:{col:'#d8122f'},T:{col:'#0a4bb0'}};
assert.deepEqual(N(icon('🧤'),{id:'gk',l1:'<em>Araki</em> 선방 7개',l2:'상대 유효 슈팅 8개 중',img:'face:Junji Araki'}),{f:'/img/face/4',sv:7,sot:8,n:'Araki'});
assert.deepEqual(N(vs(c,62,48,'x')),{a:'62',b:'48',p:56,k:'제목'});
assert.deepEqual(N(vs(c,78,86,'','78%','86%')).b,'86%');
assert.deepEqual(N(pie(62,'#6fe3a0','홈')+pie(38,'#8b97ab','원정')),{pie:[{p:62,t:'홈'},{p:38,t:'원정'}]});
assert.deepEqual(N(pie(45,'var(--a, #ffcf4a)','45%')).pie[0],{p:45,t:'45%'});
assert.deepEqual(N(dots(['W','D','L','W','W'])),{wdl:'WDLWW'});
assert.deepEqual(N(gauge(74,50,'#6fe3a0')),{bar:74,mark:50});
assert.deepEqual(N(rank([{n:1,name:'Adams',v:12,t:'12골',me:1},{n:2,name:'Doumbia',v:7}])).top.map(r=>[r.n,r.k,r.v,r.me]),[['1','Adams','12골',1],['2','Doumbia','7',undefined]]);
assert(/^[\d., -]+$/.test(N(spark([17,15,9,6],1)).line));
assert.deepEqual(N(icon('🧤')),{ic:'🧤'});
assert.equal(N(''),null);
assert(/enumerable:false/.test(inf),'the FM ribbon must not get the extra values');
const home1=t=>t.h!==0,crest=u=>'['+u+']',odo=v=>v;eval(grab(cb,'scoreHtml','  '));
const plain=t=>scoreHtml(t).replace(/<[^>]+>/g,'');
assert.equal(plain({lu:'us',lt:'th',sc:[2,0],h:1}),'[us]2:0[th]');assert.equal(plain({lu:'us',lt:'th',sc:[2,0],h:0}),'[th]0:2[us]');
console.log('PASS note_pic',L);
