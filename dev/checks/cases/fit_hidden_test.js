// fit-hid-v1: the size correction of a window over FM never opens a window the page has just hidden; a shown one is still corrected.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const src=fs.readFileSync(path.join(path.resolve(process.argv[2]||'ai/SeasonRecapAI/live'),'app.js'),'utf8');
const a=src.indexOf('  var OVK = null, OVW = null;'),b=src.indexOf('  function ovVisLog(v)',a);assert(a>0&&b>a);
function page(){let now=1e6;const sent=[],timers=[];
  const c={location:{search:'?overlay=1'},document:{visibilityState:'visible',documentElement:{classList:{add(){},toggle(){}}}},localStorage:{getItem(){return null},setItem(){}},
    Date:{now:()=>now},JSON,Math,String,setInterval:f=>timers.push(f),ovVisLog(){},isOverlay:true,state:{},innerWidth:304,innerHeight:403};
  c.window=c;vm.createContext(c);vm.runInContext(src.slice(a,b)+'\nfunction hostMessage(t){ovrNote(t);sent(ovFitMsg(t));}',Object.assign(c,{sent:m=>sent.push(m)}));
  return {say:t=>c.hostMessage(t),wait:ms=>{for(const end=now+ms;now<end;){now+=700;timers.forEach(f=>f());}},sent,c};}
let p=page();p.say('ov:show:358x476');p.say('ov:show:358x476');p.wait(2100);assert(p.sent.length>2&&/^ov:show:/.test(p.sent.at(-1)),'a shown window is corrected');console.log('ok shown window corrected');
p=page();p.say('ov:show:358x476');p.say('ov:show:358x476');p.say('ov:hide');p.wait(7000);assert.equal(p.sent.at(-1),'ov:hide');console.log('ok hidden window stays hidden');
p.say('ov:show:358x476');p.wait(2100);assert(/^ov:show:/.test(p.sent.at(-1))&&p.sent.length>4,'corrected once it is back');console.log('ok corrected after it is back\nALL OK');
