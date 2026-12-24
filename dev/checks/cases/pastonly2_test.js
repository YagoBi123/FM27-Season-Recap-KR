// past-only-v2 (A16): matches the loaded game has not reached are left out of every reader, never deleted.  node pastonly2_test.js <live dir>
const fs=require('fs'),L=process.argv[2];let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
function grab(src,head){const i=src.indexOf(head);if(i<0)throw new Error(head);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const app=fs.readFileSync(L+'/app.js','utf8');
const pastOnly=eval('('+grab(app,'function pastOnly(d, list, dateOf)')+')');
const log=[{date:'2027-04-20',opp:'A'},{date:'2027-04-26',opp:'B'},{date:'2027-04-28',opp:'웨스트햄'},{date:'2027-05-01',opp:'번리'},{date:'',opp:'x'}];
let r=pastOnly({gameDate:'2027-04-26'},log);is(r.length===3&&!r.some(m=>m.opp==='번리'),'loaded at 4/26: 4/28 and 5/1 are left out, undated kept');
is(log.length===5,'the stored list is not changed');
r=pastOnly({gameDate:'2027-04-26T00:00:00',recent:[{date:'2027-04-28',opp:'웨스트햄'}]},log);is(r.some(m=>m.opp==='웨스트햄')&&!r.some(m=>m.opp==='번리'),'a match FM itself lists as played stays even when the date read is behind');
is(pastOnly({gameDate:''},log).length===5&&pastOnly({gameDate:'2027-04-26',archive:true},log).length===5,'no game date or an archived season: untouched');
is(pastOnly({gameDate:'2027-05-01'},log).length===5,'when the game gets there they are back');
is(pastOnly({gameDate:'2027-04-26'},[{gd:'2027-05-01'}],x=>x.gd).length===0,'card batch from a dropped match is hidden');
is(/function recordMatches\(d\) \{ return pastOnly\(d, recordMatchesAll\(d\)\); \}/.test(app),'the match log goes through it for every reader');
is(/Y\.pastOnly \? Y\.pastOnly\(d, out\) : out/.test(fs.readFileSync(L+'/mod-desk10.js','utf8')),'매치볼 too');
is(/today && date > today && e\.kind !== 'own' && !e\.fixture/.test(fs.readFileSync(L+'/mod-ideas3.js','utf8')),'다이어리: only own notes and fixtures after today');
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
