// node dev/checks/cases/potm_test.js <live directory> [screenshot folder]
// Loopback-only fixture server. Set CHROME if the Playwright browser is not installed.
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const {chromium} = require('playwright');
// Yagobi mock, all figures synthetic. Week, fan vote and match-centre records use their real storage shapes.
function potmFixture() {
  const club = 'Bradford City', season = '2027/28', division = 'Championship';
  const squad = [
    ['Swan','ST',9,7.62], ['Pointon','AMR',23,7.41], ['Aznar','GK',1,7.30],
    ['Detourbet','AMC',10,7.28], ['Devlin','DM',6,7.19], ['Monga','AML',11,7.11],
    ['Baldwin','DC',5,7.05], ['Neufville','DR',2,7.02], ['Cartwright','MC',8,6.82],
    ['Kelly','DC',4,6.42], ['Touray','DL',3,6.39], ['Doyle','ST',19,9.70]
  ].map(([name,pos,number,rating], i) => ({name,pos,number,rating,id:i+1,keeper:pos==='GK',
    card:80-i,age:20+i,apps:0,minutes:0,goals:0,assists:0,stats:[70,68,72,74,71,76]}));
  const perf = {fix592:1, games:[]}, matches = {list:[]}, votes = {mom:{}}, fixtures = [], recent = [];
  const name = id => squad[id-1].name, pad = x => String(x).padStart(2,'0');
  // One assist per scorer. The two deciders by Swan are at QPR and against Hull.
  const nov = [[[2,8],[1,2]], [[1,2]], [[4,1],[1,8]], [[6,2],[1,4]], [[4,6],[6,9]]];
  for (const [mo,days,star] of [[7,[15,22],1], [8,[3,10,16,24],4], [9,[3,10,16,24],3],
    [10,[3,10,16,24],2], [11,[3,9,15,21,28],1], [11,[24],12]]) {
    days.forEach((day,i) => {
      const fr = star===12, cup = !fr && i===2, home = i%2===1;
      const date = '2027-'+pad(mo)+'-'+pad(day), opp = fr ? 'York' : ['QPR','Hull','Derby','Oxford','Leeds'][i];
      const comp = fr ? 'Friendly' : cup ? 'EFL Cup' : division, id = date+'|'+opp;
      const goals = fr ? [[12,4],[12,4],[12,4]] : mo===11 ? nov[i] :
        [[star===3 ? 1 : star,star===2 ? 4 : 2],[6,8]];
      const gf = goals.length, ga = fr ? 0 : [1,0,0,2,0][i], res = gf>ga ? 'W' : gf===ga ? 'D' : 'L';
      const sub = fr || (mo===11 && i<2);
      const ps = squad.filter(p => p.id!==12 || sub).map(p => {
        const m = sub && p.id===12 ? 15 : sub && p.id===1 ? 75 : 90;
        const g = goals.filter(pair=>pair[0]===p.id).length, a = goals.filter(pair=>pair[1]===p.id).length;
        const r = mo===11 ? p.rating : p.id===star ? 8.65 : 6.8;
        if (!fr) { p.apps++; p.minutes+=m; p.goals+=g; p.assists+=a; }
        return {n:p.name,id:p.id,pos:p.pos,k:p.keeper,m,g,a,r};
      });
      const game = {id,date,opp,home,comp,league:comp===division,res,gf,ga,multi:false,ps};
      perf.games.unshift(game);
      recent.unshift({date,opp,home,comp,league:game.league,res,gf,ga});
      fixtures.push({d:date,c:comp,o:opp,r:res});
      const men = ps.map(x => ({id:x.id,name:x.n,pos:x.pos,minutes:x.m,goals:x.g,assists:x.a,rating:x.r,
        keyPasses:x.id===2 ? (i===4 ? 2 : 3) : x.id===4 ? 2 : 0,
        tackles:x.id===5 ? (i===4 ? 5 : 4) : x.id===7 ? 2 : 0,
        interceptions:x.id===7 ? (i===4 ? 2 : 3) : x.id===5 ? 1 : 0,
        saves:x.k ? (i===4 ? 3 : 4) : 0, dribbles:x.id===6 ? (i<2 ? 3 : 2) : 0,
        km:x.id===9 ? 11.6 : x.k ? 4 : x.m/10}));
      const ev = goals.map(([p,a],j)=>({k:'goal',t:i===1 ? 67 : j ? 82 : 25,home,who:name(p),ast:name(a),inc:1}));
      for (let j=0;j<ga;j++) ev.push({k:'goal',t:j ? 72 : 14,home:!home,who:'Smith',inc:1});
      const h=home ? club : opp, a=home ? opp : club;
      matches.list.unshift({id:[date,h,a].join('|'),date,home:h,away:a,mineHome:home,club,comp,season,
        hs:home ? gf : ga,as:home ? ga : gf,hMen:home ? men : [],aMen:home ? [] : men,done:true,
        ev:ev.sort((a,b)=>a.t-b.t)});
      const key = club+'|'+id, top = [star,star===2 ? 4 : 2,star===3 ? 7 : 3];
      votes.mom[key] = {id:key,club,date,kind:'mom',sea:season,title:opp+' '+gf+'-'+ga,
        c:top.map((n,j)=>({...ps[n-1],f:[55,28,17][j]})),win:name(star),pick:name(star)};
    });
  }
  perf.games.sort((a,b)=>b.date.localeCompare(a.date));
  matches.list.sort((a,b)=>b.date.localeCompare(a.date));
  recent.sort((a,b)=>b.date.localeCompare(a.date));
  fixtures.sort((a,b)=>a.d.localeCompare(b.d));
  const league = [
    ['kp','키패스',[61,49,48,44,43,42,40,38,37,36],{2:2,6:4}],
    ['goals','득점',[19,18,17,16,15,14,13,12,11,10],{5:6}],
    ['assists','도움',[21,20,19,18,17,16,15,14,13,12],{5:8}],
    ['tackles','태클',[84,81,79,77,75,73,70,68,67,66],{4:5}],
    ['rating','평점',[7.95,7.84,7.80,7.77,7.73,7.68,7.64,7.62,7.58,7.56],{7:1}]
  ].map(([type,title,values,ours]) => ({type,title,rows:values.map((value,i) => {
    const own=ours[i];
    return {id:own || 100+i, mine:!!own, value, name:own ? name(own) :
      ['Hamer','Dale','Baker','Edwards','Mustapha','Kabore','Piroe','Ito','Hart','Rose'][i],
      team:own ? club : ['Coventry','Leeds','Derby','Hull','Swansea','Burnley','Bristol','Sunderland','Millwall','QPR'][i]};
  })}));
  const players = squad.map(p=>({id:p.id,name:p.name,s:{kp:p.id===2 ? 48 : p.id===4 ? 40 : 9,tkc:p.id===5 ? 75 : 6}}));
  const d = {club,season,career:'potm-test',division,gameDate:'2027-11-28',squad,recent,fixtures,
    next:[{date:'2027-12-03',opp:'Watford',comp:division,home:true}],stats:{club,league,players},
    status:{played:19,position:3},color:'#7a1f3d',color2:'#f2a900',phase:'live'};
  return {d,perf,matches,votes};
}

async function run(live, checks) {
  const fixture = potmFixture(), types = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript', '.svg':'image/svg+xml', '.woff2':'font/woff2'};
  const server = http.createServer((req,res) => {
    const u = req.url.split('?')[0], file = u==='/' ? 'index.html' : u.slice(1);
    function send(type, body) { res.writeHead(200, {'content-type':type+'; charset=utf-8'}); res.end(body); }
    if (u.startsWith('/api/')) {
      const d = u==='/api/version' ? {version:1} : u==='/api/live' ?
        {version:1,club:'Test',career:'boot',season:'2027/28',gameDate:'2027-07-01',phase:'live',squad:[],table:[],next:[],recent:[],stats:{},status:{}} : {};
      return send('application/json',JSON.stringify(d));
    }
    if (/^[-.a-zA-Z0-9_]+$/.test(file) && types[path.extname(file)] && fs.existsSync(path.join(live,file)))
      return send(types[path.extname(file)],fs.readFileSync(path.join(live,file)));
    res.writeHead(404); res.end();
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const origin = 'http://127.0.0.1:'+server.address().port;
  let browser;
  try {
    const exe = process.env.CHROME || (process.platform==='win32' && 'C:/Program Files/Google/Chrome/Application/chrome.exe');
    browser = await chromium.launch({headless:true,executablePath:exe && fs.existsSync(exe) ? exe : undefined,
      args:['--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']});
    const page = await browser.newPage({viewport:{width:1280,height:720}});
    const errs = [];
    page.on('pageerror',e=>errs.push(e.stack));
    await page.route('**/*',r=>new URL(r.request().url()).origin===origin ? r.continue() : r.abort());
    await page.addInitScript(()=> {
      for (const k of ['whatsnew','prs','bigmatch','gmpause','welcome']) localStorage.setItem('yagobi.pop.'+k,'off');
      localStorage.setItem('yagobi.achpop','off');
    });
    await page.goto(origin);
    await page.waitForFunction(()=>window.YG && YG.state.data && YG.state.data.career==='boot',null,{timeout:14000});
    await page.evaluate(async f=>{
      const Y = window.YG;
      await Promise.all(['potm','pnote'].map(n=>new Promise(r=>Y.loadMod(n,r))));
      const {d,perf,matches,votes} = f;
      Y.state.data = d; Y.state.view='now'; Y.state.mode='live'; Y.state.noClub=false;
      Y.saveJson(Y.saveKey(d,'perf'),perf); Y.saveJson(Y.careerKey(d,'matches'),matches); Y.saveJson(Y.careerKey(d,'fanvote'),votes);
      window.pmTest = f;
      Y.pnoteH = Y.pnoteH || Y;
      Y.mods.pnote.board(null,'feed');
      window.pmNote = (id, data = d, match = f.matches.list[0]) => {
        const m = {...match,live:true,done:false,minute:59};
        const card = Y.mods.pnote._cards.find(x=>x.id===id).make({d:data,m,mh:m.mineHome,min:59});
        return card && {...card,id};
      };
    },fixture);
    await checks(page);
    if (errs.length) throw new Error(errs.join('\n'));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
}
async function test(page) {
  await page.evaluate(async()=>{
    await new Promise(r=>YG.loadMod('rooms',r));
    YG.state.dirty={now:true}; YG.go('now');
  });
  await page.waitForFunction(()=>{
    const el=document.querySelector('#view-now .pm-cand');
    return el && el.offsetHeight>0 && !el.closest('.nf');
  },null,{timeout:5000});
  const events = await page.evaluate(async()=>{
    const ok = (s,c) => { if (!c) throw Error(s); log.push(s); }, log = [];
    const Y=window.YG, P=Y.potm, {d,perf,matches,votes}=pmTest, ym='2027-11', key=Y.careerKey(d,'potm');
    const read = ()=>Y.loadJson(key,{}), dialog=()=>document.querySelector('.pm-dialog[open]');
    const r=P.month(d,ym), win=r && r.win;
    ok('July · 2 matches skipped', !P.month(d,'2027-07'));
    ok('League + cup, excluding friendly', r.games===5 && r.cand.length===8 && win.n==='Swan' && win.g===4 && win.m===420);
    ok('Position bonuses and winning goals', win.gw===2 && win.r===7.62 && Math.abs(win.base-8.38)<.001 && r.cand.some(x=>x.n==='Aznar' && x.cs===3 && x.base===7.72));
    ok('Manager pick and fan vote', win.votes===280 && r.cand.some(x=>x.score!==x.base));
    const list=P.leaders(d,ym);
    ok('Eight leaders', list.length===8 && list.some(x=>x.key==='tk'&&x.value===21) && list.some(x=>x.key==='kp'&&x.value===14));
    const top=P.lgTop(d,'kp');
    ok('FM league board',top.league && top.rows.length===10 && top.rows[2].us && top.rows[2].value===48);
    const team=P.lgTop({...d,stats:{players:d.stats.players}},'kp');
    ok('Missing league board',!team.league && team.title==='팀 안 순위' && team.rows[0].n==='Pointon');
    const nx = {...d,next:[{date:'2027-11-30',comp:'FA Cup'}]};
    ok('Later cup defers nominations', !P.isLast(nx,ym) && P.isLast({...nx,next:[{date:'2027-11-30',comp:'친선'}]},ym));
    // PC 12-23: a start-up read with no next match, no results and no fixtures is not the end of the month
    ok('Empty read decides nothing', !P.isLast({...d,next:[],recent:[],fixtures:null},ym) && P.isLast({...d,next:[]},ym));
    const early={...d,career:'early',gameDate:'2027-11-16',next:[{date:'2027-11-21',opp:'Oxford',comp:d.division}],
      recent:d.recent.filter(g=>g.date<'2027-11-16'),fixtures:d.fixtures.map(g=>g.d>'2027-11-16'?{...g,r:null}:g)};
    Y.saveJson(Y.saveKey(early,'perf'),{games:perf.games.filter(g=>g.date<'2027-11-16')});
    const wrong=()=>({[ym]:{ym,season:d.season,club:d.club,last:'2027-11-15',games:3,win:{...win,n:'Wrong',cs:9},cand:r.cand,at:'2027-11-15',shown:{cand:true,win:true},published:'2027-11-16'}});
    const ek=Y.careerKey(early,'potm'); Y.saveJson(ek,wrong());
    P.records(early); ok('Award given too early is taken back',!Y.loadJson(ek,{})[ym]);
    const after={...d,career:'after',gameDate:'2027-12-05'}, ak=Y.careerKey(after,'potm');
    Y.saveJson(Y.saveKey(after,'perf'),perf); Y.saveJson(ak,wrong()); P.records(after);
    ok('Past month decided again quietly',Y.loadJson(ak,{})[ym].games===5 && Y.loadJson(ak,{})[ym].win.n!=='Wrong' && !dialog());
    const alt={...d,career:'tie',next:[],recent:[],fixtures:[],stats:{},squad:[]};
    const three = [1,2,3].map((v,i)=>({date:'2027-11-0'+v,comp:'EFL Cup',gf:1,ga:0,opp:'Test'+v,ps:[
      {n:'Aaron',pos:'ST',r:7,m:70,g:0,a:i===0?2:0},
      {n:'Zed',pos:'ST',r:6.92,m:i===0?60:70,g:i<2?1:0,a:0},
      {n:'Ken',pos:'ST',r:7.24,m:70,g:0,a:0},
      {n:'TooShort',pos:'ST',r:9,m:i===0?59:70,g:0,a:0},
      {n:'Twice',pos:'ST',r:9,m:i===0?0:100,g:0,a:0}
    ]}));
    Y.saveJson(Y.saveKey(alt,'perf'),{games:three});
    const ties=P.month(alt,ym);
    ok('200 minutes included, 199 and two games excluded',ties.cand.length===3 && ties.win.m===200);
    ok('Score → winning goals → rating',ties.cand.map(x=>x.n).join(',')==='Zed,Ken,Aaron' && ties.cand.every(x=>x.score===7.24));
    ok('Absent metrics omitted',P.leaders(alt,ym).length===2);
    const threeWins = {};
    for(const m of ['08','09','10']) threeWins['2027-'+m]={win:r.win,shown:{win:true},season:d.season,club:d.club};
    Y.saveJson(Y.careerKey(alt,'potm'),threeWins);
    ok('Three wins for one player',P.triple(alt) && P.chip(alt,d.squad[0]).includes('3회'));
    const streak = {...d,career:'triple',gameDate:'2027-12-01'};
    Y.saveJson(Y.saveKey(streak,'perf'),{games:perf.games.map(g=>({...g,ps:g.ps.map(p=>({...p,r:p.n==='Swan'?9.8:6}))}))});
    P.records(streak);
    ok('Triple achievement stored quietly',!!Y.loadJson(Y.careerKey(streak,'yachc'),{}).potm3 && !dialog());
    const live={...matches.list[0],live:true,done:false};
    d.liveMatch={match:live}; P.screen(d);
    ok('No in-match announcement', !P.home(d) && !dialog() && !read()[ym].shown.win);
    d.liveMatch=null;
    Y.state.dirty={now:true}; Y.go('now');
    ok('App home hook',document.querySelectorAll('#view-now .pm-cand .pm-c').length===8);
    const board=P.home(d);
    ok('Candidates first',board.includes('pm-cand') && read()[ym].shown.cand && !read()[ym].shown.win && !dialog());
    ok('Quiet backfill',Object.keys(read()).length===4 && read()['2027-08'].shown.win && !P.recap(d).includes('11월'));
    document.querySelector('#view-now [data-pm-hide]').click();
    ok('Dismissal persists', !P.home(d).includes('pm-cand') && read()[ym].closed);
    d.gameDate='2027-12-01'; d.liveMatch={match:live}; P.screen(d);
    ok('Pending poster held during play', !dialog() && !read()[ym].shown.win);
    d.liveMatch=null;
    const busy=document.createElement('div'); busy.className='wn-ov'; document.body.appendChild(busy); P.screen(d);
    ok('Another popup defers the award', !dialog() && !read()[ym].shown.win);
    busy.remove(); P.screen(d);
    ok('One poster with four stats',
      dialog() && dialog().querySelectorAll('.pm-post-st>div>b+small').length===4 && read()[ym].shown.win);
    dialog().querySelector('.pm-x').click();
    ok('X only closes',!dialog() && Y.state.view==='now');
    for (const how of ['outside','esc','shelf']) {
      const s=read(); s[ym].shown.win=false; s[ym].published=''; Y.saveJson(key,s); P.screen(d);
      const p=dialog(); ok('Announced again for '+how,!!p);
      if (how==='outside') p.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      else if (how==='esc') p.dispatchEvent(new Event('cancel',{cancelable:true}));
      else p.querySelector('.pm-go').click();
      ok(how+(how==='shelf'?' button → shelf':' only closes'),!dialog() && Y.state.view===(how==='shelf'?'records':'now'));
    }
    ok('Shelf holds four',document.querySelectorAll('#view-records .pm-shelf-row>button.pm-t').length===4);
    P.screen(d);
    ok('Only once',!dialog());
    const album=Y.loadJson(Y.careerKey(d,'cards'),{}).list||[];
    ok('Collection boost +4 once',album.filter(x=>x.t==='potm' && x.n==='Swan' && x.ovr===84).length===1);
    ok('Recap line',P.recap(d)==='이달의 선수: 8월 Detourbet · 9월 Aznar · 10월 Pointon · 11월 Swan');
    ok('Player detail chip',P.chip(d,d.squad[0]).includes('1회'));
    const view=document.getElementById('view-records');
    view.querySelector('[data-pm-rank="r"]').click();
    ok('Five rank tabs',view.querySelectorAll('[data-pm-rank]').length===5 && view.querySelector('.pm-lg li u').textContent==='7.95');
    view.querySelector('[data-pm-rank="kp"]').click();
    view.querySelector('[data-pm-show="2027-11"]').click();
    ok('Reopen from shelf',!!dialog()); dialog().querySelector('.pm-x').click();
    const report=document.implementation.createHTMLDocument('recap');
    report.body.innerHTML='<div class="wrap"></div>'; P.embed(report,d); P.embed(report,d);
    ok('Embedded report once',report.querySelectorAll('.pm-recap').length===1 && report.querySelector('.pm-recap').textContent===P.recap(d));
    const rec=P.records(d);
    ok('Markup',rec.includes('pm-shelf') && rec.includes('pm-lg') && rec.includes('YAGOBI'));
    const rank=pmNote('lgrank'), lead=pmNote('mlead'), cand=pmNote('potmc');
    ok('lgrank',rank && rank.l1.includes('Pointon') && rank.l2.includes('공동 2위'));
    ok('mlead',lead && lead.l1.includes('Devlin') && lead.l2.includes('Pointon'));
    ok('potmc',cand && cand.l1.includes('Swan') && cand.l1.includes('4골'));
    ok('No premature note',!pmNote('mlead',nx) && !pmNote('potmc',nx));
    ok('No empty notes',['lgrank','mlead','potmc'].every(k=>!pmNote(k,{...alt,career:'blank'})));
    const replay={...d,career:'old',season:'2028/29',gameDate:'2028-08-01'};
    Y.saveJson(Y.saveKey({...replay,season:'2027/28'},'perf'),perf);
    // past seasons live in the record store, which lists a key once it is on disk
    for (let i=0;i<60 && !Y.records.names().some(k=>k===Y.saveKey({...replay,season:'2027/28'},'perf'));i++) await new Promise(r=>setTimeout(r,100));
    const h=P.records(replay); P.screen(replay);
    ok('Earlier season retained, no popup',h.includes('2027/28') && !dialog() && !P.recap(replay));
    return log;
  });
  console.log('potm',events.length+'/'+events.length, events.join(' | '));
  const shots=process.argv[3];
  if (shots) {
    fs.mkdirSync(shots,{recursive:true});
    for(const view of ['home','records']) {
      await page.evaluate(view=>{
        const d=pmTest.d,P=YG.potm,a=YG.loadJson(YG.careerKey(d,'potm'),{})['2027-11'];
        let demo = document.getElementById('pm-preview');
        if (!demo) { demo=document.createElement('div'); demo.id='pm-preview'; document.body.appendChild(demo); }
        demo.style.cssText='position:absolute;inset:0 auto auto 0;width:1280px;min-height:720px;z-index:9999999;background:#101422;padding:10px;box-sizing:border-box';
        demo.innerHTML='<div style="width:960px;margin:auto">'+(view==='home' ?
          '<div class="pm-home">'+P.candidates(a)+P.leaderHtml(d,'2027-11')+'</div>' : P.records(d))+'</div>';
        demo.querySelectorAll('img').forEach(img=>{img.loading='eager';});
      },view);
      await page.waitForFunction(()=>[...document.querySelectorAll('#pm-preview img')].every(x=>x.complete));
      await page.locator('#pm-preview').screenshot({path:path.join(shots,'preview-'+view+'.png')});
    }
  }
}
module.exports={run,potmFixture};
if (require.main===module) run(path.resolve(process.argv[2]),test).catch(e=>{console.error(e);process.exitCode=1;});
