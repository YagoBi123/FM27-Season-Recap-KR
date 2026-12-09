/* Only public club names leave the PC during lookup. Limit scope to anonymous MediaWiki reads. */
(function () {
  'use strict';
  const normalize=s=>String(s||'').toLowerCase().normalize('NFKC').replace(/(?:association )?football club|축구단|축구 클럽|\b(?:a\.?)?f\.?c\.?\b/gi,'').replace(/[\s.()·-]/g,'');
  const football=/association football|football club|soccer club|축구 (?:클럽|구단|팀)|축구단|축구 클럽|프로 축구/i;
  const api=async(lang,params,signal)=>{
    const u=new URL('https://'+lang+'.wikipedia.org/w/api.php');
    Object.entries(Object.assign({format:'json',formatversion:2,origin:'*',action:'query'},params)).forEach(([k,v])=>u.searchParams.set(k,v));
    const r=await fetch(u.href,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error('구단 자료 서버가 응답하지 않았어요.');
    const j=await r.json();if(j.error)throw Error('구단 자료를 읽지 못했어요.');return j.query || {};
  };
  async function find(name,signal) {
    const lang=/[가-힣]/.test(name)?'ko':'en';
    const q=await api(lang,{generator:'search',gsrsearch:name,gsrlimit:5,gsrnamespace:0,prop:'extracts|pageprops',exintro:1,explaintext:1,exlimit:5},signal);
    const pages=(q.pages||[]).filter(x=>x.pageid && !(x.pageprops && 'disambiguation' in x.pageprops) && football.test((x.extract||'').slice(0,650)))
      .sort((a,b)=>a.index-b.index).map(x=>({lang,id:x.pageid,title:x.title,intro:(x.extract||'').slice(0,230)}));
    const exact=pages.filter(x=>normalize(x.title)===normalize(name));
    return {pages,exact:exact.length===1?exact[0]:null};
  }
  async function read(hit,signal) {
    const opts={prop:'extracts|langlinks',explaintext:1,exsectionformat:'wiki',lllang:'en',lllimit:1};
    const q=await api(hit.lang,Object.assign({pageids:hit.id},opts),signal), primary=(q.pages||[])[0];
    if(!primary || !primary.extract)throw Error('선택한 문서 본문을 읽을 수 없어요.');
    const docs=[{lang:hit.lang,page:primary}];
    const en=hit.lang!=='en' && (primary.langlinks||[]).find(x=>x.lang==='en');
    if(en){try{const enq=await api('en',Object.assign({titles:en.title,redirects:1},opts),signal);const page=enq.pages&&enq.pages[0];if(page&&page.extract)docs.push({lang:'en',page});}catch(err){if(signal.aborted)throw err;}}
    const topics=[['구단 소개',null],['역사',/history|역사|연혁/i],['연고지 · 구장',/ground|stadium|구장|연고지|경기장/i],['유니폼 · 상징',/colo[u]?rs|kit|crest|유니폼|상징|색상/i],['라이벌 · 팬 문화',/support|fan|rival|derb|라이벌|서포터|팬 문화|더비/i],['구단의 인물',/legends|notable.*players|player of the year|명예의 전당|유명 선수/i]];
    const sources=[];
    for(const {lang,page} of docs){
      const text=String(page.extract).slice(0,350000), sections=[{head:'',start:0}];
      const re=/^={2,6}\s*(.+?)\s*={2,6}\s*$/gm;let m;
      while((m=re.exec(text)))sections.push({head:m[1],start:re.lastIndex,before:m.index});
      const chunks=sections.map((s,i)=>({head:s.head,body:text.slice(s.start,sections[i+1]?sections[i+1].before:text.length).replace(/\s+/g,' ').trim()}));
      topics.forEach(([label,rx])=>{
        let ix=rx?chunks.findIndex(x=>rx.test(x.head)):0;
        if(ix<0)return;
        const heading=chunks[ix].head;
        const body=(chunks[ix].body || (chunks[ix+1]||{}).body || '').slice(0,750);
        if(body.length<35)return;
        const url='https://'+lang+'.wikipedia.org/wiki/'+encodeURIComponent(page.title.replace(/ /g,'_'))+(heading?'#'+encodeURIComponent(heading.replace(/ /g,'_')):'');
        if(!sources.some(s=>s.label===label && s.text.length>=250))sources.push({label,title:page.title,url,text:body});
      });
    }
    if(!sources.length)throw Error('사용할 수 있는 구단 자료가 없어요.');
    return sources.slice(0,9);
  }
  window.YG.mods.clubresearch={find,read};
})();
