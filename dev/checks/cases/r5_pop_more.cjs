'use strict';
// Only used by r5_popups_test. Expose existing drawing functions on the in-memory
// app response; none of the host, file, FM or confirmation actions are invoked.
const hooks={
  rooms:['Y.mods.rooms = { ROOMS:','Y.mods.rooms = {tour, ROOMS:'],
  compday:['Y.mods.compday = {','Y.mods.compday = {bar,'],
  fanchat:['Y.shop = {','Y.shop = {fcLoad,setShow,'],
  desk9:['Y.mods.desk9 = {','Y.mods.desk9 = {stripShow,css,'],
  pptab:['Y.mods.pptab = {','Y.mods.pptab = {openMenu,css,'],
  tactic:['Y.mods.tactic = {','Y.mods.tactic = {profile(d,b){b.dataset.lbinfo=people(d).mine[0].key;pfShow(b,true)},'],
  continue:['Y.mods.cont = {','Y.mods.cont = {popup(d,b){S.d=d;css();menu(b)},']
};
function additional({d,p,g,item,cards,add,mod,scAiShow,mcCardOpen,state,careerKey,saveJson}){
  let labPrev;
  add('labzoom','데이터 카드 크게 보기','.lq-ov',async()=>{
    labPrev={tab:state.labTab,view:state.view};
    state.labTab='race';showView('lab');renderLab(d);
    await new Promise(r=>setTimeout(r,180));
    document.querySelector('#view-lab [data-labbig]')?.click();
  },'slteam',()=>{if(labPrev){state.labTab=labPrev.tab;showView(labPrev.view)}});

  // Extract only static markup. Never run a host lifecycle function or either choice.
  add('fmoff','FM 종료 안내 (문구만)','.fmoff-ov',()=>{
    const bits=fmOffTick.toString().match(/var ov = el\(('[^']+'(?:\s*\+\s*'[^']+')*)\)\.firstChild;/);
    if(!bits)throw Error('FM-off text not found');
    const html=bits[1].slice(1,-1).split(/'\s*\+\s*'/).join('');
    if(!html.includes('fmoff-ov'))throw Error('Unexpected markup');
    document.body.insertAdjacentHTML('beforeend',html);
  });
  const anchor=()=>document.querySelector('#zmBtn')||document.body;
  mod('intro','일곱 방 둘러보기','#v6tour','rooms',m=>{localStorage.removeItem('yagobi.v6.tour');m.tour()});
  add('scattr','스카우트 능력치','#sc-aipop',()=>{
    const a=anchor();a.dataset.scai=YG.state.data.squad[0].name;
    a.dataset.scai=window.__r5scKey();try{scAiShow(a,true)}finally{delete a.dataset.scai}
  });
  add('mcman','경기 중 선수 카드','.mtc-pc',()=>{
    const old=state.mcMenBy;state.mcMenBy={[p.name]:p};
    try{mcCardOpen(p.name,anchor())}finally{state.mcMenBy=old}
  });
  mod('pptab','경기 중 선수 메뉴','#ppMenu','pptab',m=>{
    const a=anchor(),old=d.liveMatch;
    d.liveMatch={match:{...g,mineHome:true,home:d.club,away:g.opp,hMen:d.squad}};
    try{m.css();a.dataset.ppman=p.name;m.openMenu(a)}finally{delete a.dataset.ppman;d.liveMatch=old}
  });
  mod('tacdetail','전술 선수 상세','.pf-card','tactic',m=>{const a=anchor(),old=state.data;state.data={...d,squad:[{...p,attrs:{pac:14,acc:13,agi:11,str:15,sta:9,bal:14,pas:13,fin:11,dri:14,tec:15}},...d.squad]};try{m.profile(state.data,a)}finally{state.data=old;delete a.dataset.lbinfo}});
  add('continue','진행 데스크 메뉴','.yct-menu',()=>YG.mods.cont.popup(d,anchor()),'continue');
  add('photocard','골 사진 카드','.pco',()=>{
    const c={n:'qa.png',d:'2027-05-01',o:g.opp,H:1,s:'1 : 0',t:'35',w:p.name,l:'결승골',c:'리그',z:6,sea:d.season,cl:d.club};
    saveJson(careerKey(d,'gcard'),[c]);YG.mods.photocard.big(d,c.n);
  },'goalbook photocard');
  add('strip','골 세 컷 만화','#d9-strip',()=>{
    const m=YG.mods.desk9;m.css();
    const cv=document.createElement('canvas');cv.width=600;cv.height=180;
    const ctx=cv.getContext('2d');for(let i=0;i<3;i++){ctx.fillStyle='#294b3b';ctx.fillRect(i*200+3,3,194,174);ctx.fillStyle='#eee';ctx.fillText('장면 '+(i+1),i*200+72,84)}
    m.stripShow(d,cards().list[0],cv.toDataURL(),'가상 경기',true);
  },'desk9');
  mod('cday','대회 당일 알림','#cday','compday',m=>m.bar({id:'@duel'}));
  add('settle','경기 정산','#ysk-settle',()=>{
    YG.shop.fcLoad(d);const S=YG.shop.__x.shop();
    S.last={id:g.date+'|'+g.opp,at:Date.now(),base:700000,rb:400000,extra:0,gk:0,opp:g.opp,res:'w',sc:'2-1',cs:d.club};
    YG.shop.setShow(true);
  },'fanchat',()=>YG.shop.setShow(false));
  for(const [id,label] of [['light','조명'],['film','영사기'],['press','신문'],['stamp','도장'],['ribbon','리본'],['bus','버스']]){
    add('sn-'+id,'장식 연출 '+label,'.sn-ov.k-'+id,()=>{
      const m=YG.mods.shop10;
      if(['light','film','press'].includes(id))m.opener(id,d);
      else{
        const x=YG.shop.__x,old=x.eq;
        x.eq=k=>k==='cer'?id:old(k);
        try{m.ceremony('우승','별빛 리그')}finally{x.eq=old}
      }
    },'fanchat shop10');
  }
  add('walk','카드 개봉 연출','.packpop .pkx',()=>{
    cards();window.__r5pack();
  },'',()=>document.querySelector('.packpop .cb-x')?.click());
  add('pm-duo','결과와 경기 뒤 소식','.pmsum',()=>window.__r5duo(item,g),'ftcard ftflow');
  add('pm-detail','소식 크게 보기','.pmsum',()=>{
    window.__r5duo(item,g);
    document.querySelector('.pmsum .pms-t[data-pmi]')?.click();
  },'ftcard ftflow');
}
// Read-only checks of preview toggles. Assert a real mouse hit before pressing,
// since HTMLElement.click() alone would not notice another layer over a button.
async function reach(page,id,shot) {
  const result=[];
  if(id==='level')await page.waitForTimeout(910);
  if(!['pt-coins','pt-mini-shop'].includes(id))return result;
  const read=(act,scroll)=>page.evaluate(({act,scroll})=>{
    const b=document.querySelector('#ptCoins [data-pc="'+act+'"]');
    if(!b)return {absent:true};
    if(scroll)b.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
    const r=b.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
    return {x,y,hit:b.contains(document.elementFromPoint(x,y)),text:b.innerText.trim()};
  },{act,scroll});
  for(const act of ['zoom8','compare']){
    for(let i=0;i<2;i++){
      let target=await read(act,true);
      if(!target.hit){await page.waitForTimeout(180);target=await read(act,true)}
      if(!target.hit){result.push({act,target});break}
      if(!i&&act==='zoom8')await page.screenshot({path:shot});
      await page.mouse.click(target.x,target.y);await page.waitForTimeout(80);
      const after=await read(act,false);
      result.push({act,target,after,changed:!after.absent&&target.text!==after.text});
    }
  }
  return result;
}
function visibleLayers(){
  const list='aside.drawer:not([hidden]),div.overlay:not([hidden]),.ynote-wrap,.intake-ov,.np-ov,.mp-ov,.tw-ov,.rw-ov,.celebrate,.diag-ov,.pl-ov,.pn-ov,.gc-ov,.ysh-ov,.yz-ov, #toasts, #toasts .toast';
  return {body:document.body.className,layers:[...document.querySelectorAll(list)].map(el=>[el.id,el.className,getComputedStyle(el).visibility,el.offsetHeight])};
}
module.exports={additional,hooks,reach,visibleLayers};
