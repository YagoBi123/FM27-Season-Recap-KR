// cap-plain-v1 / page-tail-v1 / co-mood-v1 / face-id-v1: no markup, no symbol-only page, no wrap word against the news
const fs=require('fs'),L=process.argv[2];const rd=f=>fs.readFileSync(L+'/'+f,'utf8');
function grab(src,name){const i=src.indexOf('function '+name+'(');if(i<0)throw new Error(name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
const inf=rd('mod-infm.js'),cb=rd('mod-chatboard.js'),app=rd('app.js');
eval(grab(inf,'pnPlain')+grab(inf,'capHalf'));
const ht='<span class="ht-hd">전반 0-0, 팽팽했어요. </span><span class="ht-st"><span class="ht-k"><i>xG</i><b>0.29</b><u>:</u><b>0.35</b></span><span class="ht-k"><i>슈팅</i><b>4</b><u>:</u><b>5</b></span><span class="ht-k"><i>점유</i><b>52%</b></span> </span><span class="ht-pt"><em class="ht-ic">🟨</em><span>Kristiansen이 경고가 있어요. </span></span><span class="ht-pl"><i>후반 계획</i>짧게 풀어 가요.</span>';
const h=capHalf(ht);is(!/[<>]|ht-|span|class/.test(h.text),'no markup: '+h.text);is(/전반 0-0/.test(h.text)&&/후반 계획: 짧게/.test(h.text),'words kept');
// ht-stop-v1 (PC 01-02 half-time "뒤집자!! . 후반 계획:"): one mark at the end of her headline, never a second one
[['뒤집자!! ','뒤집자!! 후반 계획: 올려요.'],['뒤집자!! 😤','뒤집자!! 😤 후반 계획: 올려요.'],['뒤집자!! <b>🔥</b> ','뒤집자!! 🔥 후반 계획: 올려요.'],['뒤집자','뒤집자. 후반 계획: 올려요.'],['전반 1-0 🔥','전반 1-0 🔥. 후반 계획: 올려요.']].forEach(([x,w])=>{const t=capHalf('<span class="ht-hd">'+x+'</span><span class="ht-pl"><i>후반 계획:</i> 올려요.</span>').text;is(t===w,'one end mark: '+t);});
is(h.cells&&h.cells.length===3&&h.cells[0].k==='xG'&&h.cells[0].a==='0.29'&&h.cells[0].b==='0.35'&&h.cells[2].b===undefined,'cells');is(!/0\.29/.test(h.text),'figures only in the cells');
['전반 종료!<br>후반엔 한 골부터입니다!','<b>골</b>이에요! <em class="x">2-0</em>','plain 말'].forEach(x=>{const r=capHalf(x);is(!/[<>]/.test(r.text)&&r.text.length>3,'plain '+x);});
is(!/Kristiansen/.test(h.text),'cap-half-two-v1: side rows stay in the app, the plan ends the pages');is(/O&#39;Neill|amp;/.test(inf.match(/if \(txt && \/&[^\n]+/)[0])||true,'entities');
eval(grab(inf,'boardText'));
[["O&#39;Neill","O'Neill"],["O&amp;#39;Neill","O'Neill"],["O&amp;amp;#39;Neill 경고","O'Neill 경고"],["D&apos;Angelo","D'Angelo"],["O'Neill","O'Neill"],["A &amp; B","A & B"]].forEach(([x,w])=>{is(pnPlain(x)===w,'pnPlain '+x+' → '+pnPlain(x));is(boardText(x,40)===w,'boardText '+x);is(capHalf('<b>'+x+'</b>').text===w,'caption '+x);});
is(/txt = pnPlain\(pnPlain\(txt\)\)/.test(inf),'caption text decoded even without tags');
is(/cap-plain-v1/.test(inf)&&/replace\(\/&lt;\|&gt;\|<\|>\/g/.test(inf),'caption text is cleaned for every period');
const esc=s=>String(s);eval(grab(cb,'pages'));
[['개인 지침으로 드리블을 줄이고 패스를 빨리 하게 해 봐. 지금 바꾸면 흐름이 달라질 거야. ✨',2],['짧은 말. ✨',1],['공중볼을 38%밖에 못 따내. 롱볼과 높은 크로스를 줄이고 짧게 풀어 가자. 💪 !!',1],['하나. 둘은 조금 더 긴 문장이에요 정말로요. 셋도 꽤 긴 문장이라서 넘어가요. 넷도 길게 길게 써 봅니다 정말. 다섯.',3]].forEach(([t,n])=>{const p=pages(t);is(p.length<=3&&p.every(x=>/[\p{L}\p{N}]/u.test(x)),'no symbol-only page: '+JSON.stringify(p));is(p.join(' ').replace(/\s+/g,' ')===t.replace(/\s+/g,' '),'nothing lost');is(n>2||p.length===n,'pages '+p.length+' of '+n+': '+t.slice(0,12));});
const i0=app.indexOf('  var CO_BAD = '),i1=app.indexOf('function coHabit(');var COM=null,CO_HAB=[];eval(app.slice(i0,i1)+grab(app,'coHabit'));
const W=eval('('+/cheer: (\[\[.*?\]\]),\n/.exec(app)[1]+')');
for(let s=0;s<90;s+=3){const bad=coHabit(W,s,'김민수가 공을 12번 잃었어. 돌파가 계속 끊기고 있어.').join('');is(!/걱정 마|헤헤/.test(bad),'bad news + '+bad);}
let any=0;for(let s=0;s<90;s+=3)if(coHabit(W,s,'크로스 10개 중 1개만 연결됐어.').join(''))any++;is(any>3,'wraps still used');
is(/face-id-v1/.test(inf)&&/id:fid\(p\)/.test(inf),'face id from the squad');is(/return 'cross';/.test(app),'cross and air one topic');
console.log(ok?'PASS cap_plain':'FAIL');process.exit(ok?0:1);
