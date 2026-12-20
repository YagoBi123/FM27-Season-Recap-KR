/* Shared read-only charts. Labels stay in CSS pixels, only plot geometry scales. */
(function(Y){
'use strict';
if(!Y||Y.charts)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>(typeof v==='number'||typeof v==='string'&&v.trim())&&Number.isFinite(+v)?+v:null;
const fmt=(v,o)=>v==null?'—':(o.format?o.format(v):v.toLocaleString('ko-KR',{maximumFractionDigits:o.digits??2})+(o.unit||''));
const missing=t=>'<span class="gc-missing">'+esc(t)+'</span>';
const at=(o,i)=>o.labels?.[i]??(i+1)+'번째';
const cap=(o,i,v)=>esc([o.label,at(o,i),fmt(v,o)].filter(x=>x!=null&&x!=='').join(' · '));
const pct=(a,m)=>m>0?Math.min(100,Math.max(0,100*a/m)).toFixed(2):0;
function delta(a,o){
 const b=a.at(-1),p=a.at(-2);
 if(p==null||b==null)return '';
 const diff=+(b-p).toFixed(o.digits??2),better=o.reverse?-diff:diff;
 return '<small class="gc-delta" title="'+esc(at(o,a.length-2)+' 대비')+'">'+(diff?(better>0?'▲ ':'▼ ')+esc(fmt(Math.abs(diff),o.reverse&&o.unit==='위'?{...o,unit:'계단'}:o)):'변동 없음')+'</small>';
}
function plot(values,o,tiny){
 const a=values.map(n),b=o.other?.values.map(n);
 const valid=a.concat(b||[]).filter(v=>v!=null);
 if(!valid.length)return tiny?'':missing('받은 기록이 없어요.');
 if(a.length<2||valid.length<2)return tiny?'':missing('두 번의 기록부터 흐름이 보여요.');
 const lo=Math.min(...valid,n(o.min)??Infinity),hi=Math.max(...valid,n(o.max)??-Infinity);
 const domain=o.x?.map(n),axis=domain?.length===a.length&&domain.every((x,i)=>x!=null&&(!i||x>domain[i-1]));
 const x=i=>+(6+388*(axis?(domain[i]-domain[0])/(domain.at(-1)-domain[0]):i/(a.length-1))).toFixed(2);
 const y=v=>hi===lo?50:+(8+84*(o.reverse?v-lo:hi-v)/(hi-lo)).toFixed(2);
 const title=esc(o.label||'기록 흐름');
 function path(arr,opts,alt){
  let from,seq=[],lines='',dots='';
  function end(){
   if(seq.length>1){
    const xy=seq.join(' ');
    if(!b&&!o.reverse)lines+='<polygon points="'+from+',96 '+xy+' '+seq.at(-1).split(',')[0]+',96" opacity=".10" fill="currentColor"/>';
    lines+='<polyline points="'+xy+'" stroke="currentColor" fill="none" stroke-width="'+(tiny?1.7:2.3)+'" vector-effect="non-scaling-stroke" stroke-linejoin="round"'+(alt?' stroke-dasharray="5 4"':'')+'/>';
   }
   seq=[];
  }
  for(let i=0;i<arr.length;i++){
   const v=arr[i];if(v==null){end();continue}
   const xx=x(i),pos=xx+','+y(v);if(!seq.length)from=xx;
   seq.push(pos);
   const last=i===arr.length-1;
   if(tiny&&!last)continue;
   const dot=width=>'<path d="M'+pos+'h.01" vector-effect="non-scaling-stroke" stroke="currentColor" stroke-linecap="round" stroke-width="'+width+'"/>';
   dots+='<g><title>'+cap(opts,i,v)+'</title>'+(last&&!tiny?'<g opacity=".19">'+dot(14)+'</g>':'')+dot(last?(tiny?4:7):arr.length>28?2:4)+(tiny?'':'<g opacity="0">'+dot(11)+'</g>')+'</g>';
  }
  end();
  return '<g class="'+(alt?'gc-alt':'gc-primary')+'">'+lines+dots+'</g>';
 }
 const grid=tiny?'':'<path d="M6 8H394M6 50H394M6 92H394" fill="none" stroke="currentColor" opacity=".24" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>';
 const svg='<svg class="'+(tiny?'gc-spark':'gc-plot')+'" viewBox="0 0 400 100" preserveAspectRatio="none" role="img" aria-label="'+title+' · '+cap(o,0,a[0])+' → '+cap(o,a.length-1,a.at(-1))+'">'+grid+path(a,o,false)+(b?path(b,{...o,...o.other},true):'')+'</svg>';
 if(tiny)return svg;
 let ticks=[o.reverse?lo:hi,o.reverse?hi:lo];
 const legend=b?'<figcaption><span>'+title+' '+esc(fmt(a.at(-1),o))+'</span><span>'+esc(o.other.label)+' '+esc(fmt(b.at(-1),o))+'</span></figcaption>':'';
 return '<figure class="gc-line">'+legend+'<div class="gc-scale"><span>'+esc(fmt(ticks[0],o))+'</span><span>'+(lo===hi?'':esc(fmt(ticks[1],o)))+'</span></div>'+svg+
 '<div class="gc-axis"><span>'+esc(at(o,0))+'</span>'+(a.length>4?'<span>'+esc(at(o,Math.floor((a.length-1)/2)))+'</span>':'')+'<span>'+esc(at(o,a.length-1))+'</span></div></figure>';
}
function kpi(label,values,o={}){
 const a=values.map(n),opts={...o,label};
 return '<div class="gc-kpi"><span>'+esc(label)+'</span><strong>'+esc(fmt(a.at(-1),o))+'</strong>'+delta(a,o)+plot(a,opts,true)+'</div>';
}
function cell(value,max,o={}){
 const v=n(value),label=esc(o.text??fmt(v,o)),p=pct(Math.abs(v),n(max));
 return '<span class="gc-cell" style="--gc-p:'+p+'%" title="'+esc(o.label||'')+' '+label+'">'+label+'</span>';
}
function bars(labels,values,o={}){
 const a=values.map(n),max=Math.max(0,n(o.max)??0,...a.filter(v=>v!=null));
 if(!a.some(v=>v!=null))return missing('받은 기록이 없어요.');
 return '<figure class="gc-bars" aria-label="'+esc(o.label)+'">'+a.map((v,i)=>'<div title="'+cap({...o,labels},i,v)+'"><b>'+esc(fmt(v,o))+'</b><i style="--gc-p:'+pct(v,max)+'%"></i><span>'+esc(labels[i])+'</span></div>').join('')+'</figure>';
}
function split(a,b,label,fa,fb){
 const x=n(a),y=n(b);
 return ' title="'+esc([label,fa??x??'—','대',fb??y??'—'].join(' '))+'"'+(x!=null&&y!=null&&x>=0&&y>=0&&x+y>0?' style="--split:'+pct(x,x+y)+'%"':'');
}
Y.charts=Y.mods.charts={line:(a,o={})=>plot(a,o,false),spark:(a,o={})=>plot(a,o,true),kpi,cell,bars,split};
})(window.YG);
