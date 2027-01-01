/* Yagobi 이적시장 결산 window (win-report-v2, jacob 12-23 "이것도 새로만들자 · 보기좋게 · 가로 좀더 늘려도").
   He picked the ledger (A 장부): every move is one row (face, club, fee against the shown value, gain, verdict, own vote), then one row of board / fans / studio.
   A box with nothing in it is never drawn. Read only when a report is opened (app.js openWindowReport). */
(function () {
'use strict';
var Y = window.YG; if (!Y || !Y.wr) return;
var W = Y.wr, esc = Y.esc;
var CSS = '.tw-box.twx{width:min(1180px,100%);padding:0;overflow-x:hidden;word-break:keep-all;height:auto!important;max-height:calc(100vh - 40px)!important}'
  + '.twx-h{display:flex;align-items:center;gap:20px;padding:14px 62px 14px 22px;background:linear-gradient(90deg,rgba(var(--acc-rgb),.17),rgba(var(--acc-rgb),.03) 55%,transparent)}'
  + '.twx-s{flex:none;width:78px;height:78px;border-radius:50%;display:grid;place-content:center;text-align:center;line-height:1;background:var(--acc);color:var(--on-acc,#14100a)}.twx-s.good{background:#2f7d55;color:#fff}.twx-s.bad{background:#a8402f;color:#fff}.twx-s.none{background:#5b626c;color:#fff}.twx-s small{font-size:12px;font-weight:700}.twx-s b{font-size:42px;font-weight:900}'
  + '.twx-t{flex:1;min-width:0}.twx-t small{color:var(--acc-t,var(--acc));font-weight:700;font-size:13px}.twx .twx-t h2{font-size:24px;font-weight:800;letter-spacing:-.4px;line-height:1.3;margin:2px 0 3px}.twx-t p{margin:0;font-size:14px;color:var(--ink)}'
  + '.twx-k{display:flex;flex:none;margin-top:20px}.twx-k span{padding:0 16px;border-left:1px solid var(--line);text-align:right;white-space:nowrap}.twx-k small{display:block;font-size:13px;color:var(--muted)}.twx-k b{display:block;font-size:21px;font-weight:800;font-variant-numeric:tabular-nums}'
  + '.twx .up{color:var(--ok)}.twx .dn{color:var(--bad)}'
  + '.twx-b{padding:4px 22px 18px}.twx-d{display:flex;align-items:baseline;gap:8px;padding:10px 0 5px;border-bottom:1px solid var(--line)}.twx-d b{font-size:17px;font-weight:800}.twx-d span{color:var(--muted);font-size:14px}.twx-d i{font-style:normal;font-weight:700;font-size:14px;margin-left:auto}'
  + '.twx-w{display:grid;grid-template-columns:40px minmax(0,1.15fr) minmax(0,1.2fr) 80px minmax(110px,1.15fr) 104px 68px 92px 118px;gap:0 12px;align-items:center;padding:4px 0;border-bottom:1px solid var(--hair,var(--line));font-size:14px}.twx-w.th{padding:4px 0;font-size:13px;color:var(--muted)}.twx.many .twx-w:not(.th){padding:3px 0}'
  + '.twx .face,.twx .initials{width:40px;height:40px;border-radius:50%;object-fit:cover}.twx .initials{display:grid;place-items:center;overflow:hidden}.twx.many .face,.twx.many .initials{width:34px;height:34px}.twx [hidden]{display:none!important}'
  + '.twx-n b,.twx-n small,.twx-l small{display:block}.twx-n{min-width:0}.twx-n b{font-size:15px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}.twx-w small{font-size:13px;color:var(--muted);line-height:1.3}.twx-l{display:flex;align-items:center;gap:8px;min-width:0}.twx-l>span{min-width:0}.twx-l img{width:20px;height:20px;object-fit:contain;flex:none}'
  + '.twx-w .r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.twx-w b.g{font-size:15px;font-weight:800}'
  + '.twx-r{position:relative;height:16px;background:linear-gradient(var(--line),var(--line)) center/100% 2px no-repeat}.twx-r i,.twx-r u,.twx-r s{position:absolute;text-decoration:none}.twx-r i{top:3px;height:10px;min-width:4px;background:#94a3b8;border-radius:2px}.twx-r u{top:0;width:4px;height:16px;margin-left:-2px;background:var(--acc)}.twx-r s{top:7px;height:2px;background:var(--ok)}.bad .twx-r s{background:var(--bad)}'
  + '.twx-e{justify-self:start;font-size:13px;font-weight:700;padding:3px 7px;border-radius:3px;border:1px solid var(--line);color:var(--ink);white-space:nowrap}.good .twx-e{border-color:var(--ok);color:var(--ok)}.bad .twx-e{border-color:var(--bad);color:var(--bad)}'
  + '.twx-v{display:flex;gap:4px}.twx-v button{font:inherit;font-size:13px;padding:3px 7px;min-height:28px;border:1px solid var(--line);border-radius:3px;background:var(--panel);color:var(--ink);cursor:pointer;white-space:nowrap}.twx-v button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#14100a);font-weight:700}'
  + '.twx-o{display:grid;grid-template-columns:1fr 1.5fr 1.5fr;gap:12px;margin-top:12px}.twx-o.n2{grid-template-columns:1fr 1fr}.twx-o>div{padding:10px 14px;background:var(--soft);border-radius:3px}.twx-o small{font-size:13px;color:var(--muted)}.twx-o p{margin:5px 0 0;font-size:14px;line-height:1.5}.twx-o p b{margin-right:6px;font-weight:800}'
  + '.twx-q{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:9px 0 0;font-size:13px;color:var(--muted)}.twx-q u{width:4px;height:14px;background:var(--acc)}.twx-q i{width:20px;height:9px;background:#94a3b8;border-radius:2px;margin-left:6px}'
  + '.twx.live .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1.2fr) 80px minmax(110px,1.15fr) 104px 68px 92px}'
  + '.twx.nov .twx-r,.twx.nov .rh,.twx.nov .vl,.twx.nov .g{display:none}.twx.nov .twx-w,.twx.nov.live .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1fr) 104px 92px 118px}'
  + '.tw-box.twx.single{width:min(852px,100%)}.twx-ov.pf-on>.tw-box.twx.single.pf.pf-fix>.tw-x{margin:8px 8px 0 0}.tw-box.twx.single.nov{width:min(702px,100%)}'
  + '.twx.single .twx-h{gap:12px;padding:12px 50px 12px 16px}.twx.single .twx-s{width:68px;height:68px}.twx.single .twx-s b{font-size:27px}.twx.single .twx-t{min-width:0;overflow-wrap:anywhere}.twx.single .twx-t h2{font-size:20px}'
  + '.twx.single .twx-k{margin-top:0}.twx.single .twx-k span{padding:0 10px}.twx.single .twx-k b{font-size:18px}.twx.single .twx-b{padding:2px 16px 14px}.twx.single .twx-o{gap:8px}.twx.single .twx-o>div{padding:8px 10px;overflow-wrap:anywhere}'
  + '@media(min-width:821px){.twx.single .twx-w{column-gap:8px;grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 68px minmax(65px,.9fr) 94px 60px 80px 108px}.twx.single.live .twx-w{grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 68px minmax(65px,.9fr) 94px 60px 80px}'
  + '.twx.single.nov .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1fr) 76px 86px 108px}.twx.single.nov.live .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1fr) 76px 86px}.twx.single:not(.nov) .twx-r,.twx.single:not(.nov) .rh{display:block}}'
  + '@media(max-width:640px){.twx.single .twx-k{flex-basis:100%}.twx.single .twx-h{gap:8px 12px}.twx.single .twx-t h2{font-size:18px}.twx.single .twx-k span{display:flex;align-items:center;gap:6px}.twx.single .twx-k b{font-size:16px}}'
  + '@media(max-width:1060px){.twx .twx-r,.twx .rh{display:none}.twx .twx-w{grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 84px 104px 68px 92px 118px}.twx.live .twx-w{grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 84px 104px 68px 92px}.twx-h{flex-wrap:wrap}.twx-t{min-width:300px}.twx-k{margin-top:0}.twx-k span:first-child{border:0;padding-left:0}}'
  + '@media(max-width:820px){.twx.nov .twx-w,.twx.nov.live .twx-w{grid-template-columns:40px minmax(0,1fr) auto auto}.twx .twx-w.th,.twx .twx-w .vl{display:none}.twx .twx-w,.twx.live .twx-w{grid-template-columns:40px minmax(0,1fr) auto auto;gap:4px 10px}.twx .twx-w>:first-child{grid-row:1/3}.twx .twx-l{grid-area:2/2}.twx .twx-w>b.r:not(.g){grid-area:1/3}.twx .twx-w>b.g{grid-area:1/4}.twx .twx-e{grid-area:2/3/3/5;justify-self:end}.twx .twx-v{grid-area:3/2/4/5}.twx-o,.twx-o.n2{grid-template-columns:minmax(0,1fr)}}';


// One formation, one scoring basis. No squad snapshot means the original ledger alone.
const mwscCSS = `
body.v6 .twx-ov.pf-on>.tw-box.twx.pf.pf-fix>.tw-x{margin:9px 10px 0 0}
.tw-box.twx:has(.mwsc){width:min(1180px,100%)}
.mwsc{container-type:inline-size;margin:8px 0 14px;padding:15px 16px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:12px;font-size:14px;line-height:1.5;overflow-wrap:anywhere}
.mwsc *{box-sizing:border-box}
.mwsc .mwsc-h,.mwsc .mwsc-switch{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mwsc .mwsc-h{justify-content:space-between;margin-bottom:10px}
.mwsc .mwsc-h strong{font-size:19px}
.mwsc .mwsc-switch button{background:var(--soft);color:var(--ink);border:1px solid var(--line);border-radius:6px;padding:6px 13px;cursor:pointer;font:inherit;font-weight:700}
.mwsc .mwsc-switch button[aria-pressed=true]{background:#176247;color:#fff;border-color:#176247}
.mwsc button:focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.mwsc-body{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:18px}
.mwsc-pitch{position:relative;display:grid;align-content:space-evenly;gap:6px;padding:14px 10px;min-height:340px;background:repeating-linear-gradient(90deg,#124638 0 10%,#154c3f 10% 20%);border-radius:9px;isolation:isolate;color:white}
.mwsc-pitch:before,.mwsc-pitch:after{content:"";position:absolute;z-index:-1;inset:9px;border:1px solid #bdf5db66;background:linear-gradient(#bdf5db66,#bdf5db66) center / 100% 1px no-repeat}
.mwsc-pitch:after{margin:auto;width:24%;height:auto;aspect-ratio:1;border-radius:50%;background:none}
.mwsc-line{display:flex;gap:6px;justify-content:space-evenly;align-items:center}
.mwsc-line>div{background:#092821f5;border:1px solid #74a897;border-radius:6px;padding:4px 6px;text-align:center;flex:1;max-width:44%;min-width:0;font-size:13px;line-height:1.35;color:#fff}
.mwsc-line b{display:block;font-size:14px;color:white}
.mwsc-line i{display:inline-block;font-style:normal;margin-left:5px;padding:0 5px;border-radius:4px;font-weight:800;background:#a5f0cb;color:#102d24}
.mwsc-line i.mwsc-urgent{background:#ffbdb4;color:#501708}
.mwsc-line i.mwsc-watch{background:#ffdf88;color:#392700}
.mwsc-data{display:flex;flex-direction:column;gap:10px;min-width:0;justify-content:center}
.mwsc-sums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;font-variant-numeric:tabular-nums}
.mwsc-sums>div{background:var(--soft);padding:8px;border-radius:6px}
.mwsc-sums b,.mwsc-sums span{display:block}
.mwsc-sums b{font-size:17px}
.mwsc small,.mwsc-sums span{font-size:13px;color:var(--ink)}
.mwsc-diff{display:grid;grid-template-columns:minmax(90px,1fr) minmax(55px,2fr) auto;gap:10px;align-items:center;min-height:27px}
.mwsc-track{height:5px;border-radius:5px;background:var(--line);position:relative}
.mwsc-track i{background:#2ab181;position:absolute;height:100%;border-radius:5px}
.mwsc-track .mwsc-fall{background:#e37367}
.mwsc-track i:before,.mwsc-track i:after{content:"";position:absolute;top:-3px;width:11px;height:11px;border-radius:50%;border:2px solid var(--ink);box-sizing:border-box}
.mwsc-track i:before{left:-4px;background:var(--panel)}
.mwsc-track i:after{right:-4px;background:var(--ink)}
.mwsc-track i.mwsc-fall:before{left:auto;right:-4px}
.mwsc-track i.mwsc-fall:after{right:auto;left:-4px}
.mwsc-moves{display:grid;grid-template-columns:1fr 1fr;gap:10px;border-top:1px solid var(--line);padding-top:8px}
.mwsc-moves span{display:block;margin-top:4px}
.mwsc-key{display:block;margin-top:10px}
@container(max-width:870px){.mwsc-body{grid-template-columns:1fr}.mwsc-pitch{min-height:320px}}
@container(max-width:440px){.mwsc-sums{grid-template-columns:1fr 1fr}.mwsc-line{flex-wrap:wrap}.mwsc-line>div{flex-basis:28%;padding:3px}}
`;
function mwscData(d,r) {
  if (!r.squad || r.live || r.club!==d.club || !r.squad.after?.men?.length) return;
  const before=Y.loadJson(Y.careerKey(d,'winsquad'),[]).find(x=>x.club===r.club && x.id===r.id && x.day<=r.to);
  if (!before?.men?.length) return;
  const {after,need,depart}=r.squad;
  const lines=[['ST'],['LW','CAM','RW'],['CM'],['CDM'],['LB','CB','RB'],['GK']].map(l=>l.filter(k=>need?.[k]>0)).filter(l=>l.length);
  if (!lines.length || lines.flat().reduce((n,k)=>n+need[k],0)!==11) return;
  const sides=[before,after].map(side=>lines.flat().map(k=>{
    const men=side.men.filter(p=>p.pos===k);
    return {k,st:men.slice(0,need[k]),bk:men.slice(need[k])};
  }));
  const first=sides.flat().flatMap(x=>x.st);
  const mode=!first.length ? 'none' : first.every(p=>p.card>0) ? 'card' :
    first.every(p=>p.apps>=5 && p.rating>0 && p.rating<=10) ? 'rating' : 'none';
  const compare=p=>({...p,injured:false,card:mode==='card'?p.card:null,rating:mode==='rating' && p.apps>=5?p.rating:null});
  if (mode!=='none') for (const row of sides.flat())
    row.score=Y.dkRow(row.k,need[row.k],row.st.map(compare),row.bk.map(compare),{},{noInj:true}).score;
  const same=(a,b)=>a.id!=null && b.id!=null?String(a.id)===String(b.id):W.clean(a.name)===W.clean(b.name);
  const moved=(to,from)=>to.men.filter(p=>!from.men.some(q=>same(p,q)));
  return {mode,lines,sides,before,after,depart,joined:moved(after,before),left:moved(before,after)};
}
function mwscPitch(x,idx) {
  return x.lines.map(line=>'<div class="mwsc-line">'+line.map(k=>{
    const row=x.sides[idx].find(p=>p.k===k),score=row.score;
    const num=score==null?'':'<i data-mw-score="'+score+'" class="'+(score<50?'mwsc-urgent':score<70?'mwsc-watch':'')+'">'+score+'</i>';
    return '<div data-mw-pos="'+k+'">'+esc(Y.DK_KO[k])+num+'<b>'+(row.st.map(p=>esc(p.name)).join(' · ')||'빈 자리')+'</b></div>';
  }).join('')+'</div>').join('');
}
function mwscHtml(d,r) {
  const x=mwscData(d,r);
  if (!x) return '';
  const {sides,mode,before,after,depart,joined,left}=x;
  const basis=mode==='card'?'두 시점 모두 선수 카드 숫자로 비교해요.':mode==='rating'?'두 시점 모두 5경기 이상 뛴 선수의 평점으로 비교해요.':'같은 기준으로 매길 수 없어 이름만 보여요.';
  const group=(label,get)=>'<div><span>'+label+'</span><span>전 '+esc(get(before.men,0))+'</span><b>후 '+esc(get(after.men,1))+'</b></div>';
  const totals=group('급한 자리',(_,i)=>mode==='none'?'미상':sides[i].filter(y=>y.score<50).length+'곳')+
    group('선수단',m=>m.length+'명')+group('평균 나이',m=>m.every(p=>p.age>0)?(sum(m,p=>p.age)/m.length).toFixed(1)+'세':'미상')+
    group('한 주 주급',m=>m.every(p=>p.wage!=null && p.wage>=0)?Y.xb.moneyRaw(d,sum(m,p=>p.wage)):'미상');
  const diff=sides[0].map(({k,score:a},i)=>({k,a,b:sides[1][i].score})).filter(z=>z.a!==z.b)
    .sort((u,v)=>Math.abs(v.b-v.a)-Math.abs(u.b-u.a)).map(({k,a,b})=>
      '<div class="mwsc-diff"><span>'+esc(Y.DK_KO[k])+'</span><div class="mwsc-track"><i class="'+(a>b?'mwsc-fall':'')+'" style="left:'+Math.min(a,b)+'%;width:'+Math.abs(a-b)+'%"></i></div><span>'+a+'점 · <b>'+b+'점</b></span></div>').join('');
  const list=(label,arr,incoming)=>'<div><strong>'+label+' '+arr.length+'명</strong>'+arr.map((p,i)=>
    '<span>'+esc(p.name)+' <small>'+esc(incoming?(after.loans.includes(p.id??p.name)?'임대':Y.DK_KO[p.pos]||p.pos):depart[i]||'명단에서 빠짐')+'</small></span>').join('')+'</div>';
  const title=before.day>r.from ? day(before.day)+' 선수단' : '열리기 전';
  return '<section class="mwsc" data-mode="'+mode+'"><div class="mwsc-h"><strong>팀이 이렇게 달라졌어요</strong><div class="mwsc-switch">'+
    [title,'닫힌 뒤'].map((label,i)=>'<button type="button" aria-pressed="'+!!i+'" data-mw-side="'+i+'">'+esc(label)+'</button>').join('')+'</div></div>'+
    '<div class="mwsc-body"><div class="mwsc-pitch">'+mwscPitch(x,1)+'</div><div class="mwsc-data"><div class="mwsc-sums">'+totals+'</div>'+
    (diff?'<div><strong>점수가 바뀐 자리</strong> <small>'+esc(title)+' · 닫힌 뒤</small>'+diff+'</div>':'')+
    '<div class="mwsc-moves">'+list('온 선수',joined,true)+list('떠난 선수',left,false)+'</div></div></div><small class="mwsc-key">'+
    esc(day(before.day)+' · '+day(after.day))+' 기준이에요. '+basis+(mode==='none'?'':' 부상은 빼고 50점 미만은 급한 자리, 70점 미만은 살펴볼 자리예요.')+'</small></section>';
}



// Checkpoints are read-only here. A later season must not change an earlier verdict.
const mwrgCSS=`
.mwrg{container-type:inline-size;margin:10px 0 16px;padding:15px 16px;background:var(--panel);border:1px solid var(--line);border-radius:12px;color:var(--ink);font-size:14px;line-height:1.5;overflow-wrap:anywhere}
.mwrg .mwrg-top,.mwrg-tabs,.mwrg-kpis{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.mwrg .mwrg-top{justify-content:space-between}
.mwrg strong{font-size:19px}
.mwrg-tabs button{font:inherit;font-weight:700;border:1px solid var(--line);border-radius:7px;padding:6px 12px;cursor:pointer;color:var(--ink);background:var(--soft)}
.mwrg-tabs button:disabled{color:var(--ink);cursor:default;opacity:1;border-style:dashed;font-weight:400;background:none}
.mwrg-tabs button[aria-pressed=true]{background:#175a71;color:#fff}
.mwrg :is(button,summary):focus-visible{outline:3px solid var(--ink);outline-offset:2px}
.mwrg-kpis{background:var(--soft);border-radius:7px;padding:9px 13px;margin:12px 0;gap:6px 21px}
.mwrg-kpis b{font-size:19px;margin-left:6px}
.mwrg-kpis small{margin-left:auto}
.mwrg small,.mwrg summary,.mwrg details,.mwrg-cell{font-size:13px;color:inherit}
.mwrg-row{display:grid;grid-template-columns:minmax(135px,1.2fr) minmax(0,3.5fr) 52px minmax(85px,1fr) minmax(100px,1.1fr) minmax(89px,1fr);align-items:center;gap:10px;border-bottom:1px solid var(--line);padding:10px 0;font-variant-numeric:tabular-nums}
.mwrg-row b,.mwrg-row small{display:block}
.mwrg-who{display:flex;align-items:center;gap:8px;min-width:0}.mwrg-who b{min-width:0}
.twx .mwrg-who :is(.face,.initials){width:34px;height:34px;flex:none}
.mwrg-strip{display:grid;gap:3px;grid-template-columns:repeat(15,minmax(0,1fr))}
.mwrg-strip.mwrg-caption{display:block}
.mwrg-cell{min-height:30px;border-radius:4px;background:var(--soft);display:grid;place-items:center;font-weight:700;line-height:1.2}
.mwrg-cell.mwrg-hi{color:#093823;background:#97e2c3}
.mwrg-cell.mwrg-mid{color:#183052;background:#c5dafa}
.mwrg-cell.mwrg-low{color:#551d18;background:#fac3b9}
.mwrg-foot{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:12px;margin-top:13px}
.mwrg-foot>div{background:var(--soft);border-radius:8px;padding:10px 13px}
.mwrg-foot p,.mwrg details{margin:6px 0 0;font-size:14px}
.mwrg summary{cursor:pointer;display:inline list-item}
@container(max-width:1020px){.mwrg-row{grid-template-columns:repeat(5,minmax(0,1fr))}.mwrg-strip{grid-column:1/-1;grid-row:2}.mwrg-row.mwrg-head .mwrg-strip{display:none}.mwrg-cell{min-height:27px}}
@container(max-width:540px){.mwrg-strip{grid-template-columns:repeat(8,minmax(0,1fr))}.mwrg-row{gap:5px;font-size:13px}.mwrg-tabs button{padding:5px}.mwrg-kpis small{margin-left:0}}
`;
function mwVoteKey(r,x) {
  const twins=(r.buys||[]).concat(r.sells||[]).filter(p=>p.name===x.name);
  return x.id!=null && (twins.length>1 || Object.hasOwn(Object.prototype,x.name)) ? '#'+x.id : x.name;
}
function mwrgBody(d,r,n) {
  const c=r.chk?.[n], zero=r.chk?.[0], original=zero?.grade || r.grade[0];
  if (!c) return '';
  const range=x=>x?.lo || x?.hi ? amt(d,x.lo||x.hi)+(x.hi>x.lo && x.lo?'~'+amt(d,x.hi):'') : '모름';
  const result=k=>/^(jackpot|hit|value|good|fine)$/.test(k)?'up':/^(meh|flop|bust|disaster)$/.test(k)?'down':'';
  const tasks=[];
  const buys=r.buys.map((b,i)=>{
    const x=c.buys[i]; if (!x) return '';
    const vote=r.votes?.[mwVoteKey(r,b)], verdict=result(x.key);
    const mine=vote?(vote==='up'?'잘했다':'별로'):'기록 없음';
    const hit=vote && verdict && n ? (vote===verdict?'내 생각과 맞았어요':'내 생각과 달랐어요') : '';
    const cells=x.values.map((v,j)=>{
      const tone=v==null?'':v>=7.0?' mwrg-hi':v>=6.5?' mwrg-mid':' mwrg-low';
      const text=v==null?'':v.toFixed(1), title=day(c.days[j])+' '+(text||'평점 없음');
      return '<span class="mwrg-cell'+tone+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+text+'</span>';
    }).join('');
    if (x.key==='wait') tasks.push(b.name+'의 출전 기록을 더 모아 봐요.');
    else if (verdict==='down') tasks.push(b.name+'의 최근 평점과 맡은 자리를 살펴봐요.');
    return '<div class="mwrg-row mwrg-buy"><span class="mwrg-who">'+W.face(b.id,b.name,'face')+'<b>'+esc(b.name)+'</b></span><div class="mwrg-strip">'+cells+'</div><b>'+(x.avg==null?'없음':x.avg.toFixed(2))+'</b>'+
      '<div><small>'+esc(range(b))+'</small><b>'+esc(range(x))+'</b></div><div><small>'+esc(W.BUY_V[b.key]?.[1]||'보류')+'</small><b>'+
      esc(x.key==='wait'?'기다리는 중':W.info[x.key]?.[1]||'보류')+'</b></div><div><small>'+esc(mine)+'</small><b>'+esc(hit)+'</b></div></div>';
  }).join('');
  const gone=r.sells.map((s,i)=>{
    const x=c.sells[i];
    if (!x || !(x.apps!=null || x.rating>0 || x.lo || x.hi)) return '';
    const paid=s.key!=='loan' && W.parse(s.fee);
    const words=[x.apps!=null?x.apps+'경기':'',x.rating>0?'평점 '+Number(x.rating).toFixed(2):'',
      paid>0?'판 값 '+amt(d,paid):'',x.lo || x.hi?'몸값 '+range(x):'',
      paid>0 && x.hi>0 && paid>x.hi?'지금 몸값보다 비싸게 잘 팔았어요':''].filter(Boolean);
    return '<p><b>'+esc(s.name)+'</b> · '+esc(words.join(' · '))+'</p>';
  }).join('');
  const grade=n?(c.grade||'아직 일러요'):original;
  const team=c.pre!=null && c.post!=null ? '<span>첫 영입 전 <b>'+c.pre.toFixed(2)+'점</b></span><span>이후 <b>'+c.post.toFixed(2)+'점</b> · 리그 경기당</span>':'';
  return '<div class="mwrg-kpis"><span class="mwrg-grade">마감 <b>'+esc(original)+'</b>'+(n?' · 다시 매긴 등급 <b>'+esc(grade)+'</b>':'')+'</span>'+team+
    '<small>'+esc(day(c.at))+' 기록'+(buys?' · '+c.days.length+'경기 중 '+c.recorded+'경기 기록':'')+'</small></div>'+
    (buys?'<div class="mwrg-row mwrg-head"><span>온 선수</span><span class="mwrg-strip mwrg-caption">최근 경기 평점 · 오른쪽이 최근이에요</span><span>평균</span><span>몸값</span><span>마감과 활약</span><span>내 생각</span></div>'+buys+
    '<small>몸값은 위가 마감 때, 아래가 선택한 때예요. 빈칸은 미출전 또는 기록이 없는 경기예요. 평균은 평점이 있는 경기만 셌어요.</small>':'')+
    (gone || tasks.length?'<div class="mwrg-foot">'+(gone?'<div class="mwrg-gone"><b>떠난 선수의 기록</b>'+gone+'</div>':'')+
    (tasks.length?'<div><b>다음에 할 일</b>'+tasks.slice(0,3).map(t=>'<p>'+esc(t)+'</p>').join('')+'</div>':'')+'</div>':'')+
    '<details><summary>등급은 어떻게 매겼나요?</summary>마감 점수와 4경기 이상 뛴 영입의 활약을 반씩 섞고, 나머지는 마감 점수로 셌어요. 거래 금액이 클수록 무게가 커요.</details>';
}
function mwrgHtml(d,r) {
  if (r.live || r.club!==d.club || !r.chk || !r.to || !Number.isFinite(Date.parse(r.to))) return '';
  const have=n=>r.chk[n] && r.chk[n].at<=d.gameDate;
  const selected=[90,30].find(have);   // on the closing day there is nothing to judge again yet
  if (!selected) return '';
  const tabs=[0,30,90].map((n,i)=>{
    const due=new Date(Date.parse(r.to)+n*864e5).toISOString().slice(0,10);
    return '<button type="button" data-mw-check="'+n+'" aria-pressed="'+(selected===n)+'"'+(have(n)?'':' disabled')+'>'+
      ['닫힌 날','한 달 뒤','석 달 뒤'][i]+' · '+esc(day(due))+(due<=d.gameDate && !have(n)?' 기록 없음':'')+'</button>';
  }).join('');
  return '<section class="mwrg"><div class="mwrg-top"><strong>다시 매긴 이적시장 성적</strong><div class="mwrg-tabs">'+tabs+
    '</div></div><div class="mwrg-body">'+mwrgBody(d,r,selected)+'</div></section>';
}


function css() { if (document.getElementById('twxCss')) return; var s = document.createElement('style'); s.id = 'twxCss'; s.textContent = CSS + mwscCSS + mwrgCSS; document.head.appendChild(s); }
function day(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? +p[1] + '월 ' + +p[2] + '일' : ''; }
// Short amount in the shown money: 792억, 42.5 → 43억, 8.7억, 5,000만, £12M.
function amt(d, v) {
  v = Math.abs(+v || 0);
  if (!W.rate(d)) return v >= 1e6 ? '£' + (v >= 1e7 ? Math.round(v / 1e6) : Math.round(v / 1e5) / 10) + 'M' : '£' + Math.round(v / 1e3) + 'K';
  return v >= 1e8 ? (v >= 4e9 ? Math.round(v / 1e8) : Math.round(v / 1e7) / 10).toLocaleString('en-US') + '억' : Math.round(v / 1e4).toLocaleString('en-US') + '만';
}
var EUL = function (n) { return W.jos(n, '을', '를'); }, EUN = function (n) { return W.jos(n, '은', '는'); };
function feeOf(x) { return W.parse(x.fee) || 0; }
function sum(l, f) { return l.reduce(function (a, x) { return a + (f(x) || 0); }, 0); }

function talk(d, r, P) {
  // The title says what the money did; a value is named only when every paid signing has one.
  var paid = P.buys.filter(function (x) { return x.key !== 'loan' && feeOf(x); }), sold = P.sells.filter(function (x) { return x.key !== 'loan' && feeOf(x); });
  var sp = sum(paid, feeOf), got = sum(sold, feeOf), worth = paid.length && paid.every(function (x) { return x.mid; }) ? sum(paid, function (x) { return x.mid; }) : 0, n = r.buys.length, h;
  if (worth && worth >= sp * 1.05) h = amt(d, sp) + '으로 ' + amt(d, worth) + '어치를 ' + '샀어요';
  else if (worth && worth <= sp * .95) h = amt(d, worth) + '어치를 ' + amt(d, sp) + '에 샀어요';
  else if (paid.length) h = amt(d, sp) + '으로 ' + n + '명을 데려왔어요';
  else if (got) h = amt(d, got) + '을 벌었어요';
  else if (n) h = '이적료 없이 ' + n + '명을 데려왔어요';
  else h = r.sells.length + '명을 보냈어요';
  var L = [], cheap = paid.filter(function (x) { return W.gain(x, true) > 0 && x.ratio <= .88; }), B = P.eb.worst, S = P.es;
  if (cheap.length) L.push((cheap.length === 1 ? EUL(cheap[0].name) : (cheap.length === paid.length && cheap.length > 1 ? '이적료를 낸 ' : '') + cheap.length + '명을') + ' 몸값보다 싸게 데려왔어요.');
  if (B && B.x.ratio > 1.2) L.push(EUN(B.x.name) + ' 몸값보다 ' + amt(d, B.g) + ' 비싸게 샀어요.');
  if (S.worst && S.worst.x.ratio < .8) L.push(EUN(S.worst.x.name) + ' 몸값보다 ' + amt(d, S.worst.g) + ' 싸게 보냈어요.');
  else if (S.best && S.best.x.ratio >= 1.1) L.push(EUN(S.best.x.name) + ' 몸값보다 ' + amt(d, S.best.g) + ' 더 받았어요.');
  return { h: h, p: L.slice(0, 2).join(' ') || r.grade[2] || '', sp: sp, got: got };
}

function html(d, r) {
  var old = !r.live && r.closedAt && (Date.parse(d.gameDate || '') - Date.parse(r.closedAt)) / 864e5 >= 30, perf = {}, votes = r.votes || {};
  try { W.perf(d).forEach(function (x) { if (x.p && x.p.apps >= 4) perf[mwVoteKey(r,{name:W.clean(x.t.player),id:x.t.id})] = x.key; }); } catch (e) { }
  var P = { buys: r.buys || [], sells: r.sells || [] }; P.eb = W.extremes(P.buys, true); P.es = W.extremes(P.sells, false);
  var T = talk(d, r, P), g = r.grade[0];
  var all = P.buys.map(function (x) { return { x: x, buy: true }; }).concat(P.sells.map(function (x) { return { x: x, buy: false }; }));
  all.forEach(function (z) { z.g = W.gain(z.x, z.buy); z.v = (z.buy ? W.BUY_V : W.SELL_V)[z.x.key] || W.BUY_V.unknown; z.fee = z.x.key === 'loan' ? 0 : feeOf(z.x); });
  var order = function (a, b) { return (b.buy ? 1 : 0) - (a.buy ? 1 : 0) || (b.g == null ? -1e15 : b.g) - (a.g == null ? -1e15 : a.g) || b.fee - a.fee; };
  all.sort(order);
  var top = Math.max.apply(null, all.map(function (z) { return Math.max(z.fee, z.x.hi || 0); }).concat([1])) * 1.03;
  var who = function (x) { return [x.pos ? (Y.fm642 ? Y.fm642(x.pos) : x.pos) : '', x.age ? x.age + '세' : ''].filter(Boolean); };
  var vote = function (z) { if (r.live) return ''; var v = votes[mwVoteKey(r,z.x)]; return '<span class="twx-v" data-n="' + esc(mwVoteKey(r,z.x)) + '">' + [['up', '잘했다'], ['down', '별로']].map(function (b) { return '<button type="button" data-v="' + b[0] + '" aria-pressed="' + (v === b[0]) + '" aria-label="' + b[1] + '" title="' + b[1] + '"' + (v === b[0] ? ' class="on"' : '') + '>' + b[1] + '</button>'; }).join('') + '</span>'; };
  var after = function (z) {
    var k = perf[mwVoteKey(r,z.x)], I = z.buy && k && k !== 'wait' && k !== 'gone' && W.info[k]; if (!I) return '';
    var v = votes[mwVoteKey(r,z.x)], good = /jackpot|hit|value|good|fine/.test(k), bad = /flop|bust|disaster|meh/.test(k), hit = old && v && (good || bad) ? ((v === 'up') === good ? ' · 내 예측 적중' : ' · 내 예측 빗나감') : '';
    return ' · 활약 ' + esc(I[1]) + (z.x.rev === 'up' ? ' · 평가 반전' : z.x.rev === 'down' ? ' · 먹튀 판정' : '') + hit;
  };
  var pc = function (v) { return Math.max(0, Math.min(100, v / top * 100)).toFixed(1) + '%'; };
  var row = function (z) {
    var x = z.x, logo = x.clubId != null && Y.logoSrc ? Y.logoSrc(x.clubId, x.club) : null, tone = z.g == null || z.v[3] === 'even' ? '' : z.g >= 0 ? 'good' : 'bad', a = Math.min(z.fee, x.mid || 0), lo = x.lo, hi = x.hi;
    return '<div class="twx-w ' + tone + '">' + '<span>' + W.face(x.id, x.name, 'face') + '</span><span class="twx-n"><b>' + esc(x.name) + '</b><small>' + esc(who(x).join(' · ')) + after(z) + '</small></span>'
      + '<span class="twx-l">' + (logo ? '<img src="' + logo + '" alt="" onerror="this.remove()">' : '') + '<span>' + esc(x.club || '소속 없음') + '<small>' + day(x.date) + '</small></span></span>'
      + '<b class="r">' + (z.fee ? amt(d, z.fee) : x.key === 'loan' ? '임대' : '없음') + '</b>'
      + '<span class="twx-r">' + (x.mid ? (z.fee && z.g != null ? '<s style="left:' + pc(a) + ';width:' + pc(Math.abs(z.fee - x.mid)) + '"></s>' : '') + '<i style="left:' + pc(lo) + ';width:' + pc(hi - lo) + '"></i>' : '') + (z.fee ? '<u style="left:' + pc(z.fee) + '"></u>' : '') + '</span>'
      + '<span class="r vl">' + (x.mid ? amt(d, lo) + (hi > lo ? '~' + amt(d, hi) : '') : '') + '</span><b class="r g ' + (z.g >= 0 ? 'up' : 'dn') + '">' + (z.g != null ? (z.g >= 0 ? '+' : '−') + amt(d, z.g) : '') + '</b>'
      + '<span class="twx-e">' + esc(x.key === 'unknown' ? '몸값 모름' : x.key === 'free' && z.buy ? '자유 계약' : z.v[1]) + '</span>' + vote(z) + '</div>';
  };
  var part = function (buy, name, money) {
    var L = all.filter(function (z) { return z.buy === buy; }); if (!L.length) return '';
    return '<div class="twx-d"><b>' + name + '</b><span>' + L.length + '명</span>' + (money ? '<i>' + (buy ? '쓴 돈 ' : '번 돈 ') + amt(d, money) + '</i>' : '') + '</div><div class="twx-w th"><span></span><span>선수</span><span>' + (buy ? '전 소속' : '새 소속') + '</span><span class="r">이적료</span><span class="rh">이적료와 몸값</span><span class="r vl">몸값</span><span class="r g">이득</span><span>평가</span>' + (r.live ? '' : '<span>내 생각</span>') + '</div>' + L.map(row).join('');
  };

  var seed = 0; (r.id + (r.club || '')).split('').forEach(function (c) { seed = (seed * 31 + c.charCodeAt(0)) % 9973; });
  var said = all.filter(function (z) { return z.g != null; }).sort(function (a, b) { return b.g - a.g; }), first = said[0] || all.filter(function (z) { return z.x.key === 'free' || z.x.key === 'loan'; })[0], last = said.length > 1 && said[said.length - 1].g < 0 ? said[said.length - 1] : said[1];
  var nick = ['북쪽스탠드', '시즌권17년차', '전술충', '유스덕후', '주말직관러', '이적시장중독'], fans = [first, last].filter(Boolean).map(function (z, i) {
    var k = z.buy ? z.x.key : z.x.key === 'fair' ? 'sfair' : z.x.key === 'free' ? 'sfree' : z.x.key; return '<p><b>' + nick[(seed + i) % 6] + '</b>' + esc(z.x.name) + ', ' + esc(W.line(k, z.x.name)) + '</p>'; }).join('');
  var good = said.filter(function (z) { return z.v[2] >= 4; }).length, bads = said.filter(function (z) { return z.v[2] <= 1.5; }).length, mood = good > bads + 1 ? '대만족' : bads > good + 1 ? '부글부글' : good || bads ? '반신반의' : '조용';
  var crane = g === 'S' || g === 'A' ? '인정할 건 인정하죠. 이번 이적시장은 잘했어요.' : bads > good ? '돈을 이렇게 쓰는 걸 보면 제가 단장실에 들어가고 싶어요.' : '무난했어요. 무난함으로 우승하는 팀은 없지만요.';
  var bell = P.buys.length >= 4 ? '영입이 많으면 조직력이 흔들려요. 첫 두 달이 고비예요.' : P.sells.length > P.buys.length ? '판 만큼 채웠는지가 관건이에요. 선수층을 확인해야 해요.' : '필요한 자리만 정확히 건드린 이적시장이었어요.';
  var O = [r.board ? '<div><small>이사회</small><p>' + esc(r.board) + '</p></div>' : '', fans ? '<div><small>팬 게시판 · ' + mood + '</small>' + fans + '</div>' : '', '<div><small>스튜디오 (가상 해설진)</small><p><b>마틴 크레인</b>' + crane + '</p><p><b>토마스 벨</b>' + bell + '</p></div>'].filter(Boolean);
  // The balance is the difference of the two amounts as shown (792억 − 373억 = 419억).
  var eok = function (v) { return W.rate(d) && v >= 4e9 ? Math.round(v / 1e8) * 1e8 : v; }, net = eok(T.sp) - eok(T.got), tone = g === 'S' || g === 'A' ? 'good' : g === 'D' || g === 'F' ? 'bad' : g === '?' ? 'none' : '';
  return '<button type="button" class="tw-x" aria-label="닫기">✕</button><div class="twx-h"><div class="twx-s ' + tone + '"><small>단장 평가</small><b>' + esc(g) + '</b></div><div class="twx-t"><small>' + esc([r.club, r.name + ' 이적시장', r.live ? '진행 중' : '', r.grade[1]].filter(Boolean).join(' · ')) + '</small><h2>' + esc(T.h) + '</h2><p>' + esc(T.p) + '</p></div>'
    + '<div class="twx-k">' + (P.buys.length ? '<span><small>영입 ' + P.buys.length + '명</small><b>' + (T.sp ? amt(d, T.sp) : '0') + '</b></span>' : '') + (P.sells.length ? '<span><small>방출 ' + P.sells.length + '명</small><b>' + (T.got ? amt(d, T.got) : '0') + '</b></span>' : '') + (net ? '<span><small>이적 수지</small><b class="' + (net > 0 ? 'dn' : 'up') + '">' + (net > 0 ? '−' : '+') + amt(d, net) + '</b></span>' : '') + '</div></div>'
    + '<div class="twx-b">' + mwrgHtml(d,r) + mwscHtml(d,r) + part(true, '영입', T.sp) + part(false, '방출', T.got)
      + (all.some(function (z) { return z.x.mid; }) ? '<p class="twx-q"><u></u>이적료 <i></i>게임이 보여 주는 몸값 범위' + (r.live ? '' : ' · 내 생각을 눌러 두면 한 달 뒤 실제 활약과 맞춰 봐요') + '</p>' : '')
    + Y.modPiece('tide', 'duelBox', [d, r])   // tide-v1
    + (O.length ? '<div class="twx-o' + (O.length < 3 ? ' n2' : '') + '">' + O.join('') + '</div>' : '')
    + '</div>';
}

function open(d, r) {
  css();
  var was = document.querySelector('.tw-ov'); if (was) { if (typeof was._ygCloseAi === 'function') was._ygCloseAi(); else was.remove(); }
  var ov = document.createElement('div'); ov.className = 'tw-ov twx-ov';
  var count = (r.buys || []).length + (r.sells || []).length;
  ov.innerHTML = '<div class="tw-box twx' + (r.live ? ' live' : '') + (count === 1 ? ' single' : count > 12 ? ' many' : '') + ((r.buys || []).concat(r.sells || []).some(function (x) { return x.mid; }) ? '' : ' nov') + '" role="dialog" aria-label="이적시장 결산">' + html(d, r) + '</div>';
  document.body.appendChild(ov);
  var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  ov.onclick = function (e) {
    const tab=e.target.closest('[data-mw-check]');
    if (tab && !tab.disabled) {
      ov.querySelector('.mwrg-body').innerHTML=mwrgBody(d,r,+tab.dataset.mwCheck);
      ov.querySelectorAll('[data-mw-check]').forEach(b=>b.setAttribute('aria-pressed',String(b===tab)));
      return;
    }
    const pick=e.target.closest('[data-mw-side]');
    if (pick) {
      const x=mwscData(d,r);
      if (!x) return;
      ov.querySelector('.mwsc-pitch').innerHTML=mwscPitch(x,+pick.dataset.mwSide);
      ov.querySelectorAll('[data-mw-side]').forEach(b=>b.setAttribute('aria-pressed',String(pick===b)));
      return;
    }
    var b = e.target.closest('.twx-v button');
    if (b) {
      var box = b.parentNode, nm = box.getAttribute('data-n'), all = W.saved(d), rep = all[r.id]; if (!rep) return;
      rep.votes = rep.votes || {}; rep.votes[nm] = rep.votes[nm] === b.getAttribute('data-v') ? undefined : b.getAttribute('data-v'); r.votes = rep.votes; W.save(d, all);
      const current=ov.querySelector('[data-mw-check][aria-pressed=true]');
      if (current) ov.querySelector('.mwrg-body').innerHTML=mwrgBody(d,r,+current.dataset.mwCheck);
      [].forEach.call(box.children, function (x) { var on = rep.votes[nm] === x.getAttribute('data-v'); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      return;
    }
    if (e.target === ov || e.target.closest('.tw-x')) close();
  };
}
Y.mods = Y.mods || {}; Y.mods.winreport = { open: open, html: html };
})();
