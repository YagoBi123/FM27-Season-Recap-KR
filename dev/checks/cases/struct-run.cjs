// From the repo root: node dev/checks/cases/struct-run.cjs [06 ... 12 issue04 issue07]
// Serve the kit fixture in memory. No live endpoint, disk profile or game is needed.
const {chromium}=require('playwright'), fs=require('node:fs'), path=require('node:path');
const assert=require('node:assert/strict');
const repo=path.resolve(__dirname,'../../..'), dataDir=path.join(repo,'dev/livetest');
const origin='http://127.0.0.1:28627/';
async function mock(p,ai,theme,skin='yagobi-seven',upgrade){
  const live=path.join(repo,ai?'ai/SeasonRecapAI/live':'basic/SeasonRecap/live');
  const d=JSON.parse(fs.readFileSync(path.join(dataDir,'live_desk8_bfd.json')));
  // This fixture also has unrelated sample clubs in its optional panels.
  for(const k of ['stats','paper','trophyRooms','trophies','trophyTotal','seasonLines','extras','issues','issuePlayers','promises','fans','injuries','awards','clubAwards'])delete d[k];
  d.ai={edition:ai};
  const routes={live:d,version:{version:d.version,report:false},ai:{edition:ai,pieces:ai,state:'idle',ready:false},update:{available:false,checking:false,state:'idle'}};
  await p.route('**/*',r=>{
    const url=r.request().url();
    if(!url.startsWith(origin)||r.request().method()!=='GET')return r.abort();
    const file=new URL(url).pathname.slice(1)||'index.html';
    if(file.startsWith('api/'))return r.fulfill({json:routes[file.slice(4)]||{}});
    if(file.startsWith('img/'))return r.fulfill({path:path.join(dataDir,'mock_'+(file.includes('/comp/')?'cup':file.includes('/face/')?'face':'logo')+'.png')});
    if(/^[\w-]+\.(css|js|html|webp|woff2)$/.test(file)&&fs.existsSync(path.join(live,file)))return r.fulfill({path:path.join(live,file)});
    return r.fulfill({status:404,body:''});
  });
  await p.addInitScript(({theme,skin,upgrade})=>{
    window.__yagobiZoom=true;
    const init={theme,'pop.toast':'off',v6:'1','v6.tour':'1',yg5:'1','yg5.guide':'1','yg5.release':'7','yg5.skin':skin,uiskin:skin==='yagobi-seven'?'default':skin};
    if(upgrade && localStorage.getItem('yagobi.v6'))return;
    const settings=upgrade?{theme,v6:'1','pop.toast':'off','v6.tour':'1',uiskin:skin,...upgrade}:init;
    for(const [k,v] of Object.entries(settings))localStorage.setItem('yagobi.'+k,typeof v==='string'?v:JSON.stringify(v));
  },{theme,skin,upgrade});
  await p.goto(origin);
  await p.waitForSelector('#y5Rail [data-y5news]');
  await p.waitForSelector(skin==='pixel-town'?'#pt7Dock':'#y5Desk');
}
module.exports=mock;
async function main(){
  const ids=process.argv.slice(2);
  if(!ids.length)ids.push(...fs.readdirSync(__dirname).filter(f=>/^struct-(issue)?\d\d\.cjs$/.test(f)).sort().map(f=>f.slice(7,-4)));
  const b=await chromium.launch(process.env.YAGOBI_CHROME?{executablePath:process.env.YAGOBI_CHROME}:{});
  try{
    for(const ai of [true,false])for(const id of ids){
      assert.match(id,/^(issue)?\d\d$/);
      const width=ai?1280:1920;
      const p=await b.newPage({viewport:{width,height:width*9/16},serviceWorkers:'block',locale:'ko-KR'});
      p.setDefaultTimeout(5500);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const name=(ai?'AI':'Basic')+' '+id;
      try{
        await mock(p,ai,ai?'dark':'light');
        await require('./struct-'+id+'.cjs')(p,assert);
        assert.deepEqual(errors,[]);
        console.log('PASS',name);
      }catch(err){console.error('FAIL',name,err,errors);process.exitCode=1;}
      finally{await p.context().close();}
    }
  } finally{await b.close();}
}
if(require.main===module)main().catch(err=>{console.error(err);process.exitCode=1;});
