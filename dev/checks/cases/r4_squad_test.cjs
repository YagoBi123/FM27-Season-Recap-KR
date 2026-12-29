'use strict';
// Isolated, synthetic fixture. Optional "bench" runs only the action measurements, uninstrumented.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {withCase,fixture,other}=require('./r2_mock.cjs');
const {original}=require('./r4_base.cjs');
const live=process.argv[2], bench=process.argv[3]==='bench';
const data=fixture();
data.next[0].date='2027-10-23';
data.recent=Array.from({length:8},(_,i)=>({...data.recent[0],date:'2027-10-'+String(19-i*2).padStart(2,'0')}));
function squad(size){
  return Array.from({length:size},(_,i)=>{
    const p=data.squad[i%22];
    return {...p,id:301+i,number:i+1,name:i===1?data.squad[0].name:p.name+(i>21?'-'+i:''),
      apps:i%7===2?0:8,starts:i%7===2?0:i%6,injured:i%7===1,loanedIn:i%13===6,loanFrom:other,
      joinedMid:i%5===3,minutes:i%7===2?0:81+(91*i)%630,cond:i%6===1?null:93-i%12,
      sharp:i%3===1?null:87,contract:i%5?'2029-06-01':'2028-04-01',morale:i%3?'Good':'Poor',
      card:63+i%26,attrs:{Pace:10,Finishing:12+i%5}};
  });
}
async function pageFor(context,url,skin,old){
  const ctx=await context({viewport:{width:1920,height:1080}}), p=await ctx.newPage();
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const source=(old?original(live,'app.js'):fs.readFileSync(path.join(live,'app.js'))).toString('utf8');
  const entry='function sqStates(p, issue, cw) {';
  assert.equal(source.split(entry).length,2);
  const body=bench?source:source.replace(entry,entry+'window.__sqCalls=(window.__sqCalls||0)+1;');
  await p.route(u=>u.origin===url && u.pathname.endsWith('/app.js'),r=>r.fulfill({contentType:'application/javascript;charset=utf-8',body}));
  await p.addInitScript(theme=>{
    for(const [k,v] of Object.entries({'yagobi.v6':'1','yagobi.v6.tour':'1','yagobi.whatsnew':'9.9.9','yagobi.uiskin':theme}))localStorage.setItem(k,v);
  },skin);
  await p.goto(url+'/');
  await p.waitForFunction(id=>window.YG?.state?.data?.squad?.length && document.documentElement.dataset.uiskin===id,skin,{timeout:12000});
  await p.evaluate(async()=>{
    await Promise.all(['rot3','mood','insight','sq642','yu5','deep','tale','ideas3','mgrcard','desk10'].map(id=>new Promise(r=>YG.loadMod(id,r))));
    await document.fonts.ready;
  });
  if(skin==='pixel-town'){
    await p.waitForFunction(()=>YG.mods.rooms?.open && window.YgTown && document.querySelector('[data-pt="squad"]'),null,{timeout:10000});
    await p.evaluate(()=>{YG.mods.rooms.open('squad');});
    await p.waitForFunction(()=>document.querySelector('#view-squad')?.offsetHeight>0,null,{timeout:10000});
  }
  return {p,errors,close:()=>ctx.close()};
}
async function exercise({roster,timed,full}){
  const s=YG.state, d=s.data, v=document.getElementById('view-squad');
  const q=s.squad, checks=[], stats=[], counts={};
  const find=sel=>v.querySelector(sel);
  const see=(cond,msg)=>{if(!cond)throw Error(msg);};
  const rows=()=>[...v.querySelectorAll('table.squad tbody tr.click')];
  Object.assign(q,{filter:'all',q:'',sort:'',asc:false,previous:false});
  d.squad=roster; d.injuries=roster.filter(p=>p.injured).map(p=>({playerId:p.id,player:p.name,days:4}));
  d.issues=[{player:roster[4].name,text:'출장 요청'}]; d.status.played=8;
  const open=tab=>{
    s.sqTab=tab;
    (s.dirty||={}).squad=true;
    YG.showView('squad');
    see(v.dataset.sqt===tab && v.offsetHeight>0,[tab,s.mode,s.view,v.dataset.sqt,v.offsetHeight,document.body.className].join(',')+' '+v.innerText.slice(0,100));
  };
  const snap=k=>{
    if(!timed){
      checks.push([k,v.outerHTML]);
      see(v.offsetWidth>0 && v.offsetHeight>0,'missing view '+k);
    }
  };
  const click=sel=>{
    const e=find(sel);
    see(e,'missing '+sel);
    e.click();
  };
  const action=(tag,fn,measure=false)=>{
    const old=rows(), c=window.__sqCalls, t=performance.now();
    fn(); void v.offsetHeight;
    const dt=performance.now()-t;
    const kept=new Set(old), next=rows(), made=next.filter(r=>!kept.has(r)).length;
    if(measure){
      see(s.data.squad===roster && next.length===(q.filter==='regular'?roster.filter(p=>p.starts>=1).length:roster.length), 'fixture changed');
      stats.push({tag,ms:dt,made});
    }
    else {
      counts[tag]=[window.__sqCalls-c,made,next.length];
      snap(tag);
    }
  };
  const head=k=>click('th[data-k="'+k+'"]'), filter=k=>click('#squadFilter [data-f="'+k+'"]');
  const text=t=>{
    const e=find('#squadSearch');
    e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}));
    see(find('#squadSearch').value===t,'search text');
  };
  open('now');snap('now');
  if(!timed) {
    open('now');snap('now2');
    open('now');snap('now3');
    if(full){
      find('details.lr-more').open=true;
      open('now');snap('now-after-details');
      see(!find('details.lr-more').open,'expanded panel must reset');
      roster[0].nation='한국'; q.mapOpen=true; open('now');snap('map-open');
      q.mapOpen=false; open('now');snap('map-closed');
    }
    roster[0].injured=true; open('now');snap('now-injured');
    roster[0].injured=false; open('now');snap('now-restored');
  }
  open('list');snap('list');
  see(rows().length===roster.length,'missing players');
  if(timed){
    head('age'); filter('regular'); filter('all');
    const frame=()=>new Promise(requestAnimationFrame);
    for(let i=0;i<12;i++){
      await frame(); action('sort',()=>head(i%2?'rating':'age'),true);
      await frame(); action('filter',()=>filter(i%2?'all':'regular'),true);
      await frame(); action('injury',()=>{roster[2].injured=!roster[2].injured;head('minutes');},true);
    }
  } else {
    if(full){
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    }
    action('sort',()=>head('name'));
    action('injury',()=>{roster[2].injured=true;head('st');});
    action('filter',()=>filter('injured'));
    see(rows().length===roster.filter(p=>p.injured).length,'injury count');
    see(rows().some(r=>r.dataset.puid==='302') && !rows().some(r=>r.dataset.puid==='301'),'duplicate names');
    action('all',()=>filter('all'));
    action('search',()=>text('없는 선수'));
    see(!rows().length && find('tbody .empty'),'empty');
    action('clear',()=>text(''));
    action('new-issue',()=>{d.issues.push({player:roster[3].name,text:'계약 확인'});filter('issue');});
    see(rows().length===2,'issue count');
    action('contract',()=>{roster[4].contract='2027-11-01';filter('contract');});
    action('regular',()=>filter('regular'));
    action('u21',()=>filter('u21'));
    action('all-again',()=>filter('all'));
    action('warning',()=>{
      YG.saveJson('yagobi.cwarn.'+d.career,{[roster[10].name]:{no:true,t:'계약 확인'}});
      head('st');
    });
    see(find('[data-puid="311"] .sq-st').textContent.includes('거부'),'letter');
    action('rating-correction',()=>{roster[3].rating=8.01;head('rating');});
    if(full){
      for(const k of ['st','name','pos','age','apps','goals','assists','gpa','rating','cond','sharp','mor','minutes','card','ten','grow','contract']){
        for(let j=0;j<3;j++)action(k+j,()=>head(k));
      }
      d.status.played=0;
      d.past={club:d.club,players:roster.map((p,i)=>({name:p.name,id:p.id,s:[[0,2026,11+i,1,2,7.25]]}))};
      open('list');
      action('previous',()=>click('[data-sq-season]'));
      see(find('[data-puid="301"]').cells[4].textContent==='11' && find('[data-puid="302"]').cells[4].textContent==='12','previous season / names');
      action('previous-sort',()=>head('apps'));
      action('current',()=>click('[data-sq-season]'));
      see(find('[data-puid="301"]').cells[4].textContent!=='11','restored');
      const season='2026/27';
      YG.saveJson(YG.careerKey(d,'rvsnaps'),[{club:d.club,season,d:{club:d.club,season,squad:roster.map((p,i)=>({...p,goals:31+i,starts:15,apps:18}))}}]);
      action('season-snapshot',()=>click('[data-sq-season]'));
      action('snapshot-sort',()=>head('goals'));
      see(find('[data-puid="301"]').cells[5].textContent==='31','previous snapshot');
      action('restore-current',()=>click('[data-sq-season]'));
      action('minutes',()=>{roster[1].minutes=800; head('minutes');});
      action('morale',()=>{roster[0].morale='Superb';head('mor');});
      action('position',()=>{roster[4].pos='ST (C)';head('pos');});
      action('name',()=>{roster[6].name='이 & 한';head('name');});
      action('reorder-source',()=>{roster.reverse();head('name');});
      action('mail',()=>{
        YG.saveJson(YG.careerKey(d,'availmail'),{P:{[roster[3].name]:{talk:{at:d.gameDate,t:'면담 요청'}}}});
        filter('issue');
      });
      see(rows().length===3,'mail');
      action('date',()=>{d.gameDate='2027-11-25';filter('issue');});
      see(rows().length===2,'expired mail');
      action('reset',()=>filter('all'));
      action('career',()=>{d.career='Case B|2027-07-01'; head('st');});
      see(!find('[data-puid="311"] .sq-st')?.textContent.includes('거부'),'old warning after career change');
      const wrap=find('.squad-wrap'), oldBody=wrap.querySelector('tbody');
      Object.defineProperty(oldBody,'moveBefore',{value:undefined,configurable:true});
      action('fallback',()=>head('pos'));
      const relist=YG.mods.sq642.relist;
      YG.mods.sq642.relist=undefined;
      action('without-helper',()=>filter('injured'));
      YG.mods.sq642.relist=relist;
      action('helper-restored',()=>filter('all'));
      for(const tab of ['xi','mins','grow','now']){open(tab);snap(tab);}
    }
  }
  return {checks,stats,counts};
}
function compare(a,b,label){
  assert.deepEqual(a.checks.map(x=>x[0]),b.checks.map(x=>x[0]));
  for(let i=0;i<a.checks.length;i++){
    const [key,x]=a.checks[i],y=b.checks[i][1];
    if(x===y)continue;
    let j=0;while(x[j]===y[j])j++;
    throw Error(label+'/'+key+' mismatch at '+j+'\n'+[x,y].map(t=>t.slice(Math.max(0,j-45),j+115)).join('\n'));
  }
}
function summarize(stats,k){
  const times=stats.filter(v=>v.tag===k).map(v=>v.ms).sort((a,b)=>a-b);
  assert.equal(times.length,12);
  return [(times[5]+times[6])/2,times[11]].map(x=>+x.toFixed(2));
}
withCase(live,async({context,url})=>{
  for(const skin of (bench?['claude-classic']:['claude-classic','pixel-town','claude-white'])){
    const old=await pageFor(context,url,skin,true), now=await pageFor(context,url,skin,false);
    try{
      for(const [width,height,n] of (bench?[[1920,1080,22],[1920,1080,44],[1920,1080,100]]:[[1920,1080,44],[1280,800,22],[420,900,100]])){
        const result=[], reverse=bench&&process.argv[4]==='reverse';
        for(const {p} of (reverse?[now,old]:[old,now])){
          await p.setViewportSize({width,height});
          result.push(await p.evaluate(exercise,{roster:squad(n),timed:bench,full:skin==='claude-classic'&&width===1920}));
        }
        const [a,b]=reverse?result.reverse():result;
        const label=skin+' '+width+' '+n;
        if(bench){
          console.log('raw',n,JSON.stringify([a.stats,b.stats]));
          for(const k of ['sort','filter','injury'])console.log(label,k,summarize(a.stats,k),summarize(b.stats,k),b.stats.filter(t=>t.tag===k).map(t=>t.made).join(','));
        }else{
          compare(a,b,label);
          for(const k of ['sort','injury','filter','search','all','clear','new-issue','contract','rating-correction']){
            const changes=+['injury','new-issue','contract'].includes(k);
            assert.equal(a.counts[k][0],n,k);
            assert.equal(b.counts[k][0],changes,k);
          }
          assert.equal(b.counts.sort[1],0);
          assert.equal(b.counts.injury[1],1);
          assert.equal(b.counts.filter[1],0);
          assert.equal(b.counts['rating-correction'][1],1);
          console.log('PASS',label,a.checks.length,'DOM equal',a.counts.sort,b.counts.sort,b.counts.injury);
        }
      }
      assert.deepEqual([...old.errors,...now.errors],[]);
    }finally{await old.close();await now.close();}
  }
},{data,timeout:135000}).catch(e=>{console.error(e);process.exitCode=1;});
