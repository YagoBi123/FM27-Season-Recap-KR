// sb-ev-v1: the big scoreboard lists a goal FM's record list lacks, from the app's own timeline (never when the counts do not fit)
// var-side-v1: the VAR line names the side whose goal went.  pace-end-v1: no '이 속도면' once the season is over.   node m7_test.js <live dir>
const fs=require('fs'),L=process.argv[2];let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
function grab(src,head){const i=src.indexOf(head);if(i<0)throw new Error(head);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
{ const sb=fs.readFileSync(L+'/mod-sbslim.js','utf8');let EV=null;const Y={mcEvNow:()=>EV};
  const kind=t=>String(t)==='1'?'goal':'',minute=i=>{const m=/(\d+)/.exec(String(i&&i.time||''));return m?+m[1]:null;};
  const goalsOf=eval('('+grab(sb,'function goalsOf(m)')+')');
  const m={hs:2,as:0,hInc:[{type:'1',time:'14',p:'Demarai Gray',p2:'Max Bird'},{type:'38',time:'30',p:'X'}],aInc:[]};
  EV=[{k:'goal',home:true,t:14,who:'Demarai Gray',ast:'Max Bird',inc:1},{k:'goal',home:true,t:61,who:'Dael Fry',ast:'Roberts'},{k:'yellow',home:true,t:30,who:'X'}];
  let g=goalsOf(m);is(g.length===2&&g[1].p==='Dael Fry'&&g[1].t===61&&g[1].side==='h'&&g[1].p2==='Roberts','a goal missing from FM\'s list comes from the timeline: '+g.map(x=>x.p+' '+x.t).join(', '));
  EV=[{k:'goal',home:true,t:14,who:'Demarai Gray'}];g=goalsOf(m);is(g.length===1&&!g[0].app,'timeline short too: FM\'s list stays as it is');
  EV=null;g=goalsOf(m);is(g.length===1,'no timeline: FM\'s list stays');
  EV=[{k:'goal',home:true,t:14,who:'A'},{k:'goal',home:true,t:61,who:'B'}];const m2={hs:2,as:0,hInc:[{type:'1',time:'14',p:'Demarai Gray'},{type:'1',time:'60',p:'Dael Fry'}],aInc:[]};
  g=goalsOf(m2);is(g.length===2&&g[1].t===60&&g[1].p==='Dael Fry','FM\'s list complete: it wins (FM\'s minute 60 kept)');
  EV=[{k:'goal',home:true,t:14,who:'Gray'},{k:'goal',home:true,t:61,who:'Fry'},{k:'goal',home:false,t:42,who:'Danns'}];
  g=goalsOf(m);is(g.filter(x=>x.side==='a').length===0,'a side whose score is 0 gets nothing from the timeline');
  is(/sb-ev-v1: a goal named from the timeline redraws the board/.test(sb),'the board redraws when the list changes'); }
{ const app=fs.readFileSync(L+'/app.js','utf8');const esc=x=>String(x),lastName=n=>String(n).split(' ').pop();
  const gsHtml=eval('('+grab(app,'function gsHtml(c, sample)').replace(/\n    \}\n[\s\S]*$/,'\n    }\n  }')+')');
  let h=gsHtml({var:1,min:"42'",home:'버밍엄',away:'번리',hs:1,as:0,vt:'번리',vp:''});is(/42' 득점 취소<\/strong><span>번리 골<\/span>/.test(h),'VAR line names the side: '+h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' '));
  h=gsHtml({var:1,min:"42'",home:'버밍엄',away:'번리',hs:1,as:0,vt:'번리',vp:'Jayden Danns'});is(/번리 골 · Danns/.test(h),'and the scorer when the goal card had him confirmed');
  h=gsHtml({var:1,min:"42'",home:'버밍엄',away:'번리',hs:1,as:0});is(/버밍엄 \/ 번리/.test(h),'an old item without the side keeps the two names');
  is(/vt: cleanName\(cut === !!mh \? m\.home : m\.away\)/.test(app)&&/previous\.giOk && previous\.who/.test(app),'side = ours when our goal was cut; scorer only from a confirmed card'); }
{ for(const f of ['mod-claude-white.js','mod-claude-note.js']){const w=fs.readFileSync(L+'/'+f,'utf8');
    const line=/var seaEnd = ([^;]+);/.exec(w)[1];const run=(d,s,me)=>eval(line);
    is(run({},{remaining:0,played:46},{played:46})===true&&run({},{remaining:3,played:43},{played:43})===false&&run({},{remaining:0,played:0},null)===false&&run({seasonComplete:true},{remaining:2},null)===true&&run({},{},null)===false&&/pace = !seaEnd && OK\(pts\)/.test(w),f+': no pace when no league match is left'); } }
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
