// node dev/checks/cases/xai_test.js <live directory>  (Playwright Chromium)
// All requests are answered in memory. No FM, external server, assets or save directory.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const live = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
const base = require('./r12_fixtures.cjs').data('desk');
const stats = 'Pace Acceleration Stamina WorkRate Finishing Composure OffTheBall Movement FirstTouch Technique Dribbling Heading JumpingReach Strength Anticipation Decisions Passing Vision Teamwork Bravery Balance Agility Concentration Determination Flair LongShots Crossing Marking Tackling Positioning';
const attrs = n => Object.fromEntries(stats.split(' ').map(k => [k, n]));
const squad = base.squad.map((p,i) => ({ ...p, attrs:attrs(10), valueMin:'£400K', valueMax:'£800K',
  contract:'2029-06-30', wage:10000+1000*i, rating:7, minutes:1800, starts:20, apps:24, age:28 }));
const scouting = Array.from({length:7}, (_,i)=>({
  id:801+i, name:'Candidate '+i, club:'Test United', pos:'ST (C)', group:'ST', clubPlayed:20, age:24,
  apps:5, ...(i===1?{}:{minutes:i===0?539:1200}), rating:7.4, goals:4, attrs:attrs(17-i),
  valueMin:'£1M', valueMax:'£2M', wage:i===1?null:9000, contract:'2029-06-30'
}));
const d = {...base, squad, scouting, gameDate:'2028-08-12', season:'2028/29', phase:'season',
  career:'xai|test1', formation:'4-2-3-1', seasonComplete:false, version:234501, liveMatch:{match:{live:false}},
  market:{...base.market, arrivals:[], departures:[], transferBudget:'£12M', transferBudgetRaw:12000000,
    wagesRaw:400000, budgetRaw:450000, wageLeftRaw:50000}};
const origin = 'http://127.0.0.1:39141';
const errors=[];
let count=0;
async function run() {
  const browser=await chromium.launch({headless:true, ...(process.env.XAI_CHROME?{executablePath:process.env.XAI_CHROME}:{})});
  try {
    const pg=await browser.newPage({viewport:{width:1600,height:1000}, serviceWorkers:'block'});
    pg.setDefaultTimeout(9500);
    pg.on('pageerror', e=>errors.push(String(e)));
    pg.on('console', m=>{if(m.type()==='log' && m.text().startsWith('ok ')) {count++;console.log(m.text());}});
    await pg.route('**/*', route=>{
      const {origin:host,pathname:p}=new URL(route.request().url());
      if(host!==origin) return route.abort();
      if(p==='/api/version') return route.fulfill({json:{version:d.version,report:true,fv:1}});
      if(p==='/api/live') return route.fulfill({json:d});
      if(p.startsWith('/api/')) return route.fulfill({json:{}});
      const f=path.join(live,p==='/'?'index.html':path.basename(p));
      if (/\.(html|js|css)$/.test(f) && fs.existsSync(f)) return route.fulfill({path:f});
      return route.fulfill({status:404,body:''});
    });
    await pg.addInitScript(()=>{
      localStorage.setItem('yagobi.whatsnew','9.9.9');
      localStorage.setItem('yagobi.v6.tour','1');
      localStorage.setItem('yagobi.v6','1');
      localStorage.setItem('yagobi.uiskin','claude-classic');
      localStorage.setItem('yagobi.rc.look','now');
      window.check=(condition,label)=>{if(!condition)throw new Error(label);console.log('ok '+label);};
    });
    async function open(){
      await pg.goto(origin+'/');
      await pg.waitForFunction(()=>window.YG && YG.state.data?.club && YG.mods.kit);
      await pg.evaluate(()=>document.querySelectorAll('.celebrate,.modal').forEach(el=>el.remove()));
    }
    await open();
    await pg.evaluate(()=>{
      check(!YG.mods.xai, 'ordinary home does not load xai');
      YG.navGo('market');
    });
    await pg.waitForSelector('#view-market .xc .xc-add');
    await pg.evaluate(()=>{
      const q=s=>document.querySelector(s), y=YG, data=y.state.data;
      check(!!q('#yk-fin .xc-col[data-side=buy]') && !!q('#yk-fin .xc-col[data-side=sell]'),'cart in finance card');
      check(document.querySelectorAll('.xc-res > .xc-r').length===3,'three result lines');
      const add=(side,key)=>{
        const col=q('.xc-col[data-side='+side+']');
        col.querySelector('select').value=key;
        col.querySelector('.xc-add').click();
      };
      add('buy','i801'); add('buy','i802');
      check(q('.xc-col[data-side=buy]').textContent.includes('주급 모름'),'unknown wage is explicit');
      check(q('.xc-r[data-k=fee]').textContent.includes('£9.0M'),'two midpoints, no wage double charge');
      check(q('.xc-r[data-k=wage]').dataset.lv==='tight' && q('.xc-r[data-k=wage]').textContent.includes('모름 1명 제외') &&
        q('.xc-r[data-k=wage] .xc-val').textContent==='£41K','partial weekly projection labelled');
      const key=y.careerKey(data,'xcart'), cart=()=>y.loadJson(key,{});
      for(let i=3;i<=5;i++)add('buy','i80'+i);
      for(const p of data.squad.slice(0,5))add('sell',p.name);
      check(cart().buy.length===5 && cart().sell.length===5 && document.querySelectorAll('.xc-add:disabled').length===2,'5 + 5 limit');
      const x=y.mods.xai;
      for(const [side,key] of [['buy','i806'],['sell',data.squad[5].name],['buy','i801']]) x.cartModel(data,{side,key});
      check(cart().buy.length===5 && !cart().buy.includes('i806') && !cart().sell.includes(data.squad[5].name),'limit enforced on data path');
      q('[data-xcremove="i801"]').click();
      check(!cart().buy.includes('i801') && !q('.xc-col[data-side=buy] .xc-add').disabled,'remove and re-enable');
      const typed=q('[data-ykbuy]'); typed.value='20000'; typed.dispatchEvent(new Event('input',{bubbles:true}));
      const sold=q('[data-yksell]'); sold.value=data.squad[0].name; sold.dispatchEvent(new Event('change',{bubbles:true}));
      check(q('#yk-finres').textContent.includes('£40K') && q('#yk-finres').textContent.includes('팔면'),'direct input and a sale still work');
    });


    await pg.evaluate(()=>{
      const y=YG, x=y.mods.xai, data=y.state.data, target=data.scouting[0];
      const fixture=(id,patch={})=>({...data,career:'xai|'+id,scouting:[],scouted:[],scoutSearch:[],squad:[],...patch});
      const put=(s,buy,sell)=>y.saveJson(y.careerKey(s,'xcart'),{buy,sell});
      const a=fixture('empty');
      check(x.cart(a).includes('보드에 더 담을') && x.cartModel(a).fee.lv==='ok','empty board');
      put(a,[],['Left']); const cleaned=x.cartModel(a);
      check(!cleaned.cart.sell.length && cleaned.notice.includes('Left') && !y.loadJson(y.careerKey(a,'xcart')).sell.length, 'already sold player pruned and announced');
      const g={...target,id:975,pos:'GK',name:'Goalie',keeper:true,group:'GK',wage:8000};
      const b=fixture('gk',{squad:[g],scouting:[{...target,pos:'GK',group:'GK'}]});
      put(b,[],['Goalie']);let r=x.cartModel(b);
      check(r.depth.counts.GK===0 && r.depth.lv==='over','last GK sold');
      r=x.cartModel(b,{side:'buy',key:'i801'});
      check(r.depth.counts.GK===1 && r.depth.lv==='ok' && r.wage.left===49000 && r.fee.left===12000000,'GK replacement restores depth and offsets sale');
      let sb=y.scStore(b); sb.board.i801.st='drop'; y.scSave(b,sb); r=x.cartModel(b);
      check(!r.cart.buy.length && r.notice.includes('Candidate 0'),'dropped board entry pruned');
      const won=fixture('won',{scouting:[{...target,valueMin:'10억 원',valueMax:'20억 원'}],market:{...data.market,transferBudget:'120억 원',transferBudgetRaw:12000000}});
      put(won,['i801'],[]); const html=x.cart(won);
      check(html.includes('105억 원') && html.includes('15억 원') && html.includes('4,100만 원') && !html.includes('£'),'won amounts scaled exactly once');
      const limit=fixture('limits',{scouting:[{...target,valueMin:'£1M',valueMax:'£1.4M',wage:20000}],market:{...data.market,transferBudgetRaw:1e6,budgetRaw:1e5,wagesRaw:1e5,wageLeftRaw:0}});
      put(limit,['i801'],[]);r=x.cartModel(limit);
      check(r.fee.lv==='tight' && r.wage.lv==='tight','120% inclusive');
      r=x.cartModel({...limit,market:{...limit.market,transferBudgetRaw:999999,wagesRaw:100001}});
      check(r.fee.lv==='over' && r.wage.lv==='over','above 120%');
      check(y.mods.dbuy.cost({mine:true,value:100,wage:2})===256,'original dbuy cost unchanged');
      const signed=fixture('signed',{scouting:[target]}); x.cartModel(signed,{side:'buy',key:'i801'});
      const done={...signed,gameDate:'2028-08-15',market:{...data.market,arrivals:[{id:801,player:target.name,date:'2028-08-14'},{id:801,player:target.name}]}};
      check(x.cartModel(done).cart.buy.length===0 && x.recap(done).includes('성사 1명'),'signed once even after removal');
      check(!x.recap({...done,club:'Elsewhere'}) && !x.recap({...done,season:'2029/30'}) && !x.recap({...done,career:'new'}),'recap isolated by club, season and save');
      check(!x.recap({...done,market:{arrivals:[{id:809,player:target.name}]}}),'same name different id');
      check(!x.recap({...done,market:{arrivals:[{id:801,player:target.name,date:'2028-08-11'}]}}),'exclude arrival before plan');
      const ghost=fixture('stale',{squad:[g],market:{departures:[{player:g.name,id:g.id,date:'2028-08-10'}]}});
      put(ghost,[],[g.name]);check(x.cartModel(ghost).cart.sell.length===0,'departure before squad refresh');
      const stale={...ghost,squad:undefined};put(stale,[],[g.name]);
      check(x.cartModel(stale).error && y.loadJson(y.careerKey(stale,'xcart')).sell.length===1,'partial snapshot keeps stored sale');
      const replacement=fixture('older',{scouting:[target], market:{...data.market,transferBudget:'0원',transferBudgetRaw:0,wageBudget:'45억 원',budgetRaw:450000}});
      check(y.mods.warroom.displayRate(replacement.market)===10000,'wage budget as won rate fallback');
      const blocked=fixture('stages');y.scSave(blocked,{board:Object.fromEntries(['watch','scout','talk','done','drop'].map(st=>[st,{name:st,st}]))});
      check(Object.keys(x.cartModel(blocked).by.buy).join(',')==='watch,scout,talk','only active board stages');
      const missing=x.cartModel(blocked,{side:'buy',key:'watch'});
      check(missing.fee.missing===1 && missing.wage.missing===1,'missing scout data never counted as a free signing');
      const testBand=(wage,age=29,n=3,extra={})=>{
        const p={name:'Test',pos:'CB',wage,age,rating:7,contract:'2029-06-30',minutes:3000,apps:28,...extra};
        const peers=[10000,20000,30000,90000].slice(0,n).map((w,i)=>({...p,name:'B'+i,rating:[6.7,6.8,7.3,7.31][i],wage:w,minutes:1900}));
        return x.band({...data,squad:[p,...peers,{...p,name:'Loan',loanedIn:true},{...p,name:'Keeper',keeper:true}]},p);
      };
      check(!testBand(1,29,2).includes('xw-band'),'fewer than 3 eligible teammates');
      check(/data-lv="low".*올려 줘야 할 수도/.test(testBand(14000,29,4)) && testBand(14000,29,4).includes('£15K ~ £25K'),'rating ±0.3 and interquartile range');
      check((testBand(10000).match(/재계약 먼저/g)||[]).length===1,'one renewal recommendation');
      check(testBand(15000).includes('data-lv="fair"') && testBand(25000).includes('data-lv="fair"'),'fair endpoints');
      check(/data-lv="high".*줄일 여지.*짧은 계약 권장/.test(testBand(26000,31)), 'high wage and short contract advice');
      check(testBand(5000,27,4,{rating:0}).includes('전체 4명'),'fallback to position');
      check(!testBand(5000,27,4,{contract:'2030-01-01'}).includes('xw-band'),'outside renewal horizon');
      const row=(minutes,up=0,extra={})=>({up,ev:{},pl:{key:'i7',raw:{minutes,club:'Other',apps:5,...extra},groups:['GK']}});
      const hd={...data,status:{played:19,remaining:19},table:[{team:'Other',played:20}]};
      check(!x.hungry(hd,row(null)) && !x.hungry(hd,row(undefined)), 'missing minutes ignored');
      check(x.hungry(hd,row(0)) && x.hungry(hd,row(539)) && !x.hungry(hd,row(540)), 'GK, 0 minutes, starter tie and strict 30%');
      check(!x.hungry(hd,row(0,null)) && !x.hungry(hd,row(10,-1)), 'no starter comparison or below starter');
      const hf={...hd,table:[]};
      check(x.hungry(hf,row(90)) && !x.hungry(hf,row(90,1,{apps:6})) && !x.hungry(hf,row(90,1,{apps:null})) && !x.hungry({...hf,status:{played:18,remaining:20}},row(90)),'five apps and halfway fallback');
      const dl=fixture('deadline',{gameDate:'2028-08-31',squad:[{name:'Outgoing'}]});
      const notes=[], note=y.noteOut; y.noteOut=(...p)=>notes.push(p);
      try {
        y.scSave(dl,{board:{a:{st:'talk',name:'A'},b:{st:'talk',name:'B'},c:{st:'watch',name:'C'}}});
        y.saveJson(y.careerKey(dl,'offers'),[{p:'Outgoing'},{p:'Gone'}]);
        check(x.strip({...dl,gameDate:'2028-10-10'})==='' && !notes.length,'closed market');
        const active={...dl,liveMatch:{match:{live:true}}};
        check(!x.cart(active) && !x.band(active,{}) && !x.strip(active) && !x.hungry(active,row(1)) && !x.recap(active) && !notes.length,'match guard');
        const line=x.strip(dl);x.strip(dl);x.deadline(dl);
        check(line.includes('D-1') && ['협상 중 2명','들어온 제안 1건','남은 예산 £12M'].every(f=>line.includes('<span class="xd-f">'+f+'</span>')) && notes.length===1 && notes[0][3]==='market','one quiet daily notification');
        x.dismiss(dl);check(!x.strip(dl) && !x.strip({...dl,gameDate:'2028-09-01'}) && notes.length===2,'dismiss through deadline, quiet inbox once per day');
        check(x.strip({...dl,gameDate:'2029-02-01'}).includes('D-DAY') && notes.length===3, 'new market reopens');
      } finally { y.noteOut=note; }
      y.navGo('desk@alert');
    });
    await pg.waitForSelector('#view-desk .dc-row .xw-band',{state:'attached'});
    await pg.evaluate(()=>{
      check((document.querySelector('#view-desk .dc-row .xw-band')||{}).offsetWidth>0,'contract centre row shows the band (visible)');
      const y=YG;
      y.state.scSlot=y.scSlots(y.state.data).find(s=>s.group==='ST').k;
      y.navGo('scout@rank');
    });
    await pg.waitForSelector('#view-scout .sm-tools [data-xhonly]',{state:'attached'});
    await pg.evaluate(()=>{
      const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
      const row=q('.sm-table [data-sm-row="i801"]'), chip=row?.querySelector('.xh-chip');
      check(chip && chip.textContent.includes('출전 적음') && chip.title.includes('539분') && chip.title.includes('30% 미만'),'rank row renders chip');
      row.querySelector('[data-sm-pick]').click();
      const file=q('.sm-file[data-sm-key="i801"] .sm-chips'), tags=file && [...file.children];
      check(tags && tags.some(t=>t.classList.contains('xh-chip')) &&
        all('.sm-table [data-sm-row]').every(r=>r.querySelectorAll('.sc-ch').length<=1) &&
        tags.filter(t=>t.classList.contains('sc-ch')).length<=3 &&
        tags.every((t,i)=>i<3 && t.classList.contains('sc-ch') || i===3 && t.classList.contains('sc-rest') && /^\+\d+$/.test(t.textContent)),
        'one chip per table row, at most three chips and +N in file');
    });
    await pg.fill('[data-sm-find]','Candidate 2');
    await pg.evaluate(()=>check(document.querySelector('.sm-tools [data-xhonly]').textContent.trim().endsWith(' 0'),
      'search excludes the low-minute candidate from the count'));
    await pg.fill('[data-sm-find]','');
    await pg.evaluate(()=>check(document.querySelector('.sm-tools [data-xhonly]').textContent.trim().endsWith(' 1'),
      'clearing search restores the count'));
    await pg.click('.sm-tools > summary');
    await pg.evaluate(()=>YG.mods.scmap.open(YG.state.data,'i807'));
    await pg.waitForSelector('.sm-file[data-sm-key="i807"]');
    await pg.evaluate(()=>check(!/ 0$/.test(document.querySelector('.sm-tools [data-xhonly]').textContent.trim()),
      'no invented zero before all positions are checked'));
    await pg.click('.sm-tools [data-xhonly]');
    await pg.evaluate(()=>{
      const q=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
      check(YG.state.scHungry && all('.sm-table [data-sm-row]').length===1 && q('.sm-table [data-sm-row="i801"] .xh-chip'),'rank filter');
      // Restore the striker view after checking a direct player link.
      q('.sm-slots [data-sm-slot="ST"]').click();
      const btn=document.createElement('button'); btn.dataset.ndslot=YG.state.scSlot;document.body.appendChild(btn);btn.click();btn.remove();
      check(!YG.state.scHungry && q('[data-scansback]')?.textContent.includes('적게 뛴 선수만'),'today clears filter and offers restore');
      q('[data-scansback]').click();check(YG.state.scHungry && all('.sm-table [data-sm-row]').length===1,'restore filter');
    });
    await pg.evaluate(()=>{
      const y=YG, data=y.state.data; y.state.scHungry=false;
      const row=[802,'Candidate 1',24,'ST (C)','Test United',null,'England',5,1,2,1,7,0]; row[23]=20;
      const store=v=>{y.saveJson(y.careerKey(data,'scworld'),{v,date:data.gameDate,p:[row]});y.state.scWorld=null;y.state.scM=null;return y.scWorldRows(data)[0];};
      check(store(1).minutes===null && store(2).minutes===0,'world legacy unknown and current zero distinguished');
      y.navGo('scout@world');
    });
    await pg.waitForSelector('#view-scout [data-xhonly=world]');
    await pg.evaluate(()=>{
      const pack=YG.mods.world._t.pack;
      check(pack({})[12]===null && pack({minutes:0})[12]===0 && pack({})[7]===null,'new world rows keep unknown minutes and apps');
      document.querySelector('[data-xhonly=world]').click();
      check(YG.state.scHungry && YG.state.scTab==='rank' && document.querySelectorAll('.sm-table [data-sm-row]').length===2 &&
        ['i801','i802'].every(id=>document.querySelector('.sm-table [data-sm-row="'+id+'"] .xh-chip')),'world shortcut and same-club data merge');
    });
    await open();
    await pg.evaluate(()=>{
      const y=YG; y.state.scSlot=y.scSlots(y.state.data).find(s=>s.group==='ST').k;
      y.navGo('scout@rank');
    });
    await pg.waitForSelector('#view-scout .sm-table [data-sm-row=i801] .xh-chip',{state:'attached'});
    await pg.evaluate(()=>check(!!document.querySelector('#view-scout [data-xhonly]'),'cold rank loads chips and toggle'));
    await pg.evaluate(()=>YG.navGo('market'));
    await pg.waitForSelector('#view-market .xc',{state:'attached'});
    await pg.evaluate(()=>check(document.querySelectorAll('.xc-col[data-side=sell] .xc-it').length===5,'cart survives reload and navigation'));
    d.gameDate='2028-08-31';d.version++;
    d.market.arrivals=[{id:801,player:'Candidate 0',club:'Test United',date:'2028-08-13',amount:1000000}];
    await open();
    // 홈 has one D-1 strip only (the header dlstrip); the xai strip opens with 이적시장
    await pg.evaluate(()=>check(!document.querySelector('#view-now .xd-strip'),'home: no second deadline strip'));
    await pg.evaluate(()=>YG.navGo('market'));
    await pg.waitForSelector('#view-market .xd-strip',{state:'attached'});
    await pg.waitForSelector('#view-market .xc',{state:'attached'});
    await pg.evaluate(()=>{
      const market=document.querySelector('#view-market');
      check(market.firstElementChild.matches('.xd-strip'),'deadline before finance and war room');
      const hs=document.querySelector('#dlStrip'); check(!hs || hs.hidden || !hs.offsetHeight,'이적시장: header strip hidden (one strip)');
      market.querySelector('[data-xdclose]').click();
      check(!document.querySelector('.xd-strip'),'close both strips');
    });
    await open();
    await pg.evaluate(()=>{
      check(!document.querySelector('.xd-strip') && YG.loadJson(YG.careerKey(YG.state.data,'xdl')).closed,'dismissal persists after reload');
      document.querySelector('[data-mode=report]').click();
      document.querySelector('[data-rv=market]').click();
    });
    await pg.waitForSelector('#view-review .xc-recap',{state:'attached'});
    await pg.evaluate(()=>{
      const line=document.querySelectorAll('#view-review .xc-recap');
      check(line.length===1 && line[0].textContent.includes('성사 1명'),'one line in season transfer review');
      document.querySelector('[data-rv=recap]').click();
    });
    // The share panel now builds each chapter from an offscreen document.
    // Count the actual rendered label in the transfer image, not the main page.
    await pg.waitForSelector('#yb-share-panel canvas[data-print=market][data-ready=true]',{timeout:20000});
    await pg.evaluate(()=>{
      const canvas=document.querySelector('#yb-share-panel canvas[data-print=market]');
      const source=[...document.querySelectorAll('iframe[aria-hidden=true]')].map(f=>f.contentDocument)
        .find(d=>d?.querySelector('#view-review .sh-foot'));
      const lines=source?.querySelectorAll('#view-review .xc-recap');
      check(canvas.width>0 && canvas.height>0 && lines?.length===1 && lines[0].getBoundingClientRect().height>0 &&
        lines[0].textContent.includes('성사 1명') && source.body.innerText.split('성사 1명').length===2,
        'transfer recap image footer once');
      document.querySelector('#yb-share-panel [data-dismiss]').click();
    });
    await pg.waitForSelector('#yb-share-panel',{state:'detached'});
    await pg.evaluate(()=>YG.navGo('desk@ledger'));
    await pg.waitForSelector('.lgx-strip .xc-recap',{state:'attached'});
    await pg.evaluate(()=>check(document.querySelector('.lgx-strip .xc-recap').textContent.includes('성사 1명'),'ledger line'));
    await pg.evaluate(()=>new Promise(resolve=>YG.loadMod('park',resolve)));
    await pg.evaluate(()=>{
      const ids=YG.mods.park._others('current','club',['yagobi.xcart.test|xcart','yagobi.xdl.test|xdl']);
      check(ids.includes('test|xcart') && ids.includes('test|xdl'),'park recognises both new key families');
    });


    assert.deepEqual(errors, []);
    console.log('xai: '+count+' checks passed; no page errors');
  } finally { await browser.close(); }
}
run().catch(e=>{console.error(e,errors);process.exitCode=1;});
