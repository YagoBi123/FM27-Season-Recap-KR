// Two independent documents. Control message order and one late storage read.
// Driver: node r3_wallet_test.cjs <live>. No saved data or external service.
'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), live=process.argv[2];
const read=name=>fs.readFileSync(path.join(live,name),'utf8');
const slice=(str,start,end)=>{const a=str.indexOf(start),b=str.indexOf(end,a+1);assert(a!==-1 && b>a,start);return str.slice(a,b);};
const app=read('app.js'), chat=read('mod-fanchat.js');
const store = 'var isHelper=/[?&](overlay|mini)=1/.test(location.search);' + slice(app,'  function loadJson(key,','  var SJ =')+slice(app,'  function recordKind(','  var records = ');
const fan=slice(chat,'  var FC = null,','  function shopMode(')+slice(chat,'  function shLedgerKey(','  function shLedgerSync(');
async function trial(context,url,shared,sameMs=false,queued=0,lag=false) {
  const ctx=await context();
  try { await runWallet(ctx,url,shared,sameMs,queued,lag); }
  finally { await ctx.close(); }
}
async function runWallet(ctx,url,shared,sameMs,queued,lag) {
  const main=await ctx.newPage(), side=await ctx.newPage();
  const load=async (p,remote,seed)=>{
    await p.goto(url+'/api/version'+(remote?'?overlay=1':''));
    await p.evaluate(async ({remote,seed,shared,store,fan})=>{
      const d={career:'한솔|2027-07-01'}, key='yagobi.fanclub.'+d.career, sk=shared?'yagobi.shopall':key;
      const y=Function('state','sjLog','sjKeys','mdIsKey','remote',store+
        ';var logMemo13,records=remote?recordClient():makeRecords();return {records,loadJson,saveJson,state}')({data:d},console.warn,()=>[],()=>false,remote);
      const r=y.records;
      if(seed){
        localStorage.setItem('yagobi.shopmode',shared?'all':'save');
        const s={earned:100,spent:5,rev:7,v3:1,own:{}};
        await r.read(key,true);
        if(shared)y.saveJson(sk,s);
        if(!y.saveJson(key,shared?{fans:{}}:{fans:{},shop:s}))throw Error('seed');
        await r.flush();
      }
      await r.read(key,true);
      window.w=Function('Y','IS_OV','d',fan+
        ';if(!fcLoad(d)) throw Error("load"); return {r:Y.records, sk:shLedgerKey(), write:Y.saveJson,'+
        'read:()=>[FC.shop.earned,FC.shop.spent], base:()=>[FC_B.e,FC_B.s],'+
        'reload:()=>!!fcLoad(d), merge:shMerge, buy:n=>shStore(o=>{o.spent+=n;o.own.blue=1;}),'+
        'settle:(id,at,e)=>{var sh=FC.shop;sh.earned+=e;sh.last={id:id,at:at};fcPay(sh,id,e,"x",0);return fcSave(true);},'+
        'pay:(e,s)=>{FC.shop.earned+=e;FC.shop.spent+=s;return fcSave(true);}}')(y,remote,d);
      const post=BroadcastChannel.prototype.postMessage;
      const send=msg=>msg.op==='set'&&msg.k===sk;
      w.hold=()=>{w.wait=new Promise(resolve=>{
        BroadcastChannel.prototype.postMessage=function(msg){
          if(!send(msg))return post.call(this,msg);
          BroadcastChannel.prototype.postMessage=post;w.send=()=>post.call(this,msg);resolve();
        };
      });};
      w.fail=after=>{
        BroadcastChannel.prototype.postMessage=function(msg){
          if(after?msg.to&&msg.s&&msg.s.includes('"earned"'):send(msg)){
            BroadcastChannel.prototype.postMessage=post;
            if(after)return post.call(this,{to:msg.to,n:msg.n,err:'lost acknowledgement'});
            this.onmessage({data:{to:msg.from,n:msg.n,err:'failed before commit'}});return;
          }
          return post.call(this,msg);
        };
      };
    },{store,fan,shared,seed,remote});
  };
  await load(main,false,true);await load(side,true,false);
  const saved=()=>main.evaluate(async ()=>{
    const row=JSON.parse(await w.r.read(w.sk,true)), s=row.shop||row;
    return [s.earned,s.spent,s.own.blue];
  });
  const flush=p=>p.evaluate(()=>w.r.flush());
  const check=async (amounts,label)=>{
    const actual=await saved();
    console.log(shared?'all':'career',label,actual);assert.deepEqual(actual,amounts,label);
  };
  const sent=await side.evaluate(async ()=>{
    w.hold();if(!w.pay(17,2))throw Error('chat');
    if(w.sk!=='yagobi.shopall'||w.r.wallet)await w.wait;
    const b=w.base();w.pay(3,4);w.pay(2,1);return b;
  });
  assert(await main.evaluate(()=>w.buy(15)));await flush(main);
  await side.evaluate(()=>{if(w.send)w.send();});await flush(side);
  await check([122,27,1],'three coalesced chat edits + main purchase');
  assert.deepEqual(sent,[100,5],'acceptance is not a commit');
  assert.deepEqual(await side.evaluate(()=>w.read()),[122,27]);
  // Repeated merges must not pay again, even without a rev change.
  assert(await main.evaluate(()=>{w.merge();w.merge();return w.pay(11,3);}));await flush(main);
  await check([133,30,1],'main after receipt');
  // Drop before commit, then lose an ACK after commit. Another main edit occurs before each retry.
  for(const after of [false,true]){
    await side.evaluate(()=>w.r.read(w.sk,true));
    await (after?main:side).evaluate(a=>w.fail(a),after);
    assert(await side.evaluate(()=>w.pay(5,1)));
    await assert.rejects(flush(side),after?/lost acknowledgement/:/failed before commit/);
    await check(after?[144,33,1]:[133,30,1],after?'ack lost':'write failed');
    assert(await main.evaluate(()=>w.pay(1,1)));await flush(main);
    await side.evaluate(()=>w.r.read(w.sk,true));
    assert(await side.evaluate(()=>w.reload() && w.pay(0,0)));await flush(side);
    await check(after?[145,34,1]:[139,32,1],'resubmit once');
  }
  // A long-lived side can outlast the bounded receipts of eight other sessions.
  for(let i=0;i<8;i++){
    const fresh=await ctx.newPage();
    await load(fresh,true,false);
    assert(await fresh.evaluate(()=>w.pay(1,1)));
    await flush(fresh);
    await fresh.close();
  }
  await check([153,42,1],'eight other chat sessions');
  await side.evaluate(()=>w.r.read(w.sk,true));
  // A shared localStorage write can become visible AFTER the writer receives
  // its BroadcastChannel reply. Hold only this read back, not the reply.
  if(lag)await side.evaluate(()=>{
    const prior=Storage.prototype.getItem, row=localStorage.getItem(w.sk);
    w.restore=()=>{Storage.prototype.getItem=prior;};
    Storage.prototype.getItem=function(k){return k===w.sk?row:prior.call(this,k);};
  });
  assert(await side.evaluate(()=>w.pay(4,1)));await flush(side);
  if(lag){
    const value=await side.evaluate(()=>{w.restore();return w.read();});
    console.log('ack before localStorage',value);
    assert.deepEqual(value,[157,43],'a confirmed credit must survive a late storage event');
  }
  await check([157,43,1],'old receipt evicted');
  // The first submitted snapshot also needs a receipt if the destination is empty.
  await main.evaluate(async()=>{
    if(w.sk==='yagobi.shopall')localStorage.removeItem(w.sk);
    else if(!w.write(w.sk,{fans:{}}))throw Error('clear');
    await w.r.flush();w.fail(true);
  });
  assert(await side.evaluate(()=>w.pay(2,1)));
  await assert.rejects(flush(side),/lost acknowledgement/);
  await side.evaluate(()=>w.r.read(w.sk,true));
  assert(await side.evaluate(()=>w.pay(0,0)));await flush(side);
  await check([159,44,1],'missing destination and lost first acknowledgement');
  // Both windows settle the same match before either sees the other's save: one pay, also when the reply is lost and the chat sends again.
  await side.evaluate(()=>w.r.read(w.sk,true));await side.evaluate(()=>w.pay(0,0));await flush(side);
  let sum=(await saved())[0], sp=(await saved())[1];
  for(const lost of [false,true])for(const later of [false,true]){
    const id='m'+lost+later, at=Date.now()+(later?1e6:2e6)+(lost?5e6:0);
    await side.evaluate(async o=>{
      w.hold();
      w.settle(o.id,o.sameMs?o.at:o.at+(o.later?5:-5),10);
      await w.wait;
      if(o.queued && !w.pay(o.queued,0)) throw Error('second, unrelated credit');
    },{id,at,later,sameMs,queued});
    await main.evaluate(o=>{w.merge();w.settle(o.id,o.at,10);},{id,at});await flush(main);
    if(lost)await main.evaluate(()=>w.fail(true));
    await side.evaluate(()=>w.send());
    if(lost){await assert.rejects(flush(side),/lost acknowledgement/);await side.evaluate(()=>w.r.read(w.sk,true));await side.evaluate(()=>w.pay(0,0));}
    await flush(side);sum+=10+queued;
    await check([sum,sp,1].slice(0,(await saved()).length),'same match paid by both '+id);
    await side.evaluate(()=>w.r.read(w.sk,true));await side.evaluate(()=>w.pay(3,0));await flush(side);sum+=3;
    await main.evaluate(()=>{w.merge();w.pay(1,0);});await flush(main);sum+=1;
    await check([sum,sp,1],'and both go on '+id);
  }
  await side.evaluate(()=>w.r.flush());const end=[sum,sp];
  await side.close();
  await load(main,false,false);assert.deepEqual(await main.evaluate(()=>w.read()),end);
}
withCase(live,async ({context,url})=>{
  await trial(context,url,true,false,0,true);
  for(const shared of [false,true])await trial(context,url,shared);
  // Same millisecond, and another credit below, at or above the match pay while the first message is held.
  for(const shared of [false,true]){
    await trial(context,url,shared,true);
    for(const extra of [9,10,17])for(const same of [false,true])await trial(context,url,shared,same,extra);
  }
  console.log('PASS two-window FC / IndexedDB / shared wallet');
}).catch(e=>{console.error(e);process.exitCode=1;});
