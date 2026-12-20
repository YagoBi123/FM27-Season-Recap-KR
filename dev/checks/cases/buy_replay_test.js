// node dev/checks/cases/buy_replay_test.js
// Real checkout and ledger-write helpers against disposable in-memory storage.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
for(const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']){
  const read=name=>fs.readFileSync(path.resolve(__dirname,'../../..',edition,'live',name),'utf8');
  const fan=read('mod-fanchat.js');
  const part=(from,to)=>{
    const i=fan.indexOf(from), j=fan.indexOf(to,i+1);
    assert(i>=0 && j>i,from); return fan.slice(i,j);
  };
  const key='big.museum', career='fixture', d={club:'Bradford',career,gameDate:'2029-04-22'};
  const s={ret4:1,own:{},eq:{},earned:32000000,spent:150000,log:[]};
  const Y={state:{data:d},mods:{},shop:{}};
  const fixture={Y, C:{id:'match',rep:true}, FC:{shop:s}, FC_KEY:career, FC_SHARED:false,
    IS_OV:false, shopShared:()=>false, fcKeyOf:d=>d.career, shMerge(){}, fcBase(){},
    localStorage:{getItem:k=>k===career?stored:null}};
  let stored='', writes=0, fail=false;
  Y.saveJson=(k,v)=>{assert.equal(k,career);if(fail)return false;stored=JSON.stringify(v);writes++;return true;};
  const buyGuard=fan.match(/\bnoBuy\s*:\s*(function\s*\(\s*\)\s*\{[^{}]*\})/);
  assert(buyGuard,'live shop purchase guard');
  vm.runInNewContext(part('function noPay()', 'var esc=')+
    part('function shLedgerKey()', 'function shLedgerSync()')+
    'this.noBuy='+buyGuard[1]+';',fixture);
  const X=Y.shop.__x={shop:()=>s, CUR:{per:1000}, hide:{}, hideIt:{},
    item:()=>['museum','클럽 박물관 한 칸',30000000], noPay:fixture.noPay, noBuy:fixture.noBuy,
    bridge:{family:()=>false,key:fixture.shLedgerKey,store:fixture.shStore}};
  const window={YG:Y,addEventListener(){}};
  vm.runInNewContext(read('mod-shop2.js').replace(/\}\)\(\);\s*$/, 'window.submit=buy;})();'),
    {window,location:{search:''},ResizeObserver:class {}});
  const quote=()=>Y.shop.shop2.quote(key);
  assert.equal(X.noPay(),true,'replay cannot mint rewards');
  assert.equal(X.noBuy(),false,'replay can spend existing funds');
  const q=quote(), before=s.spent;
  assert.equal(q.blocked,''); assert(q.due>0);
  d.archive=true;
  assert(quote().blocked);assert.equal(window.submit(q),false);
  delete d.archive;
  const now=Date.now();
  fixture.C=null; fixture.FC.rep={id:'match',at:now};
  assert(X.noPay()); assert(!X.noBuy());
  d.career='other';assert(!window.submit(q));d.career=career;
  fail=true;assert(!window.submit(q));fail=false;
  assert.equal(writes,0);assert.equal(s.spent,before);assert(!s.own[key]);
  assert.equal(window.submit(q),true,'fresh replay quote');
  assert.equal(s.spent,before+q.due*X.CUR.per);
  assert.equal(JSON.parse(stored).shop.paid[key][0],q.due*X.CUR.per);
  assert(!window.submit(q)); assert(quote().owned);
  assert.equal(writes,1,'duplicate confirmation must not charge');
  fixture.FC.rep.at=now-7200001;assert(!X.noPay());
  console.log(edition, 'buy-replay PASS');
}
