// fm-one-read-v1 (queue D2): every /api/continue/fm answer is time-stamped so the ⏸ strip reuses the watcher's read.  node fmread_test.js <live dir>
const fs=require('fs'),s=fs.readFileSync(process.argv[2]+'/mod-continue.js','utf8');let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
const sets=s.match(/WT\.fm = j;/g)||[];is(sets.length===2&&(s.match(/j\.at = Date\.now\(\); WT\.fm = j;/g)||[]).length===2,'both watcher reads stamp the answer before sharing it');
is(/document\.hidden \? 20000 : 6000/.test(s),'a minimised window asks every 20 s');
is(/now - \(fm\.at \|\| 0\) > 9500\) && now - FW\.at > 5000/.test(s),'the strip asks by itself only when the shared answer is older than the slowest watcher gap');
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
