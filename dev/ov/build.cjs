#!/usr/bin/env node
'use strict';
// Run on the release machine, never in the host.  Same sources, same scope, no runtime eval.
// node dev/ov/build.cjs ai/SeasonRecapAI/live [--check]
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const assert = require('node:assert/strict');
function parser() {
  try { return require('acorn'); } catch (_) {
    // Stock Node also bundles Acorn. Do not download a package as a side effect of building.
    const id = 'internal/deps/acorn/acorn/dist/acorn', js = process.binding('natives')[id];
    assert(js, 'Build with Node 20/22/24/26 or Acorn 8');
    const mod = {exports:{}};
    require('node:vm').runInThisContext('(function(module,exports){'+js+'\n})')(mod,mod.exports);
    return mod.exports;
  }
}
const acorn=parser(), parse=(s,options={})=>acorn.parse(s,{ecmaVersion:'latest',...options});
function each(n, visit) {
  if (!n || typeof n.type!=='string') return;
  if (visit(n)===false) return;
  for (const v of Object.values(n)) {
    if (Array.isArray(v)) { for (const c of v) each(c,visit); }
    else if (v && typeof v==='object') each(v,visit);
  }
}
function block(s){
  const top=parse(s).body;
  assert.equal(top.length,1);
  const b=top[0].expression.callee.body.body;
  assert.equal(b[0].directive,'use strict');
  return b;
}
function rewrite(s,changes) {
  let a='',pos=0;
  for (const [start,end,r=''] of changes.sort((a,b)=>a[0]-b[0])) {
    assert(start>=pos && end>=start,'overlapping transforms');
    a+=s.slice(pos,start)+r;
    pos=end;
  }
  return a+s.slice(pos);
}
const hash=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,16);
const decl=n=>n.type==='FunctionDeclaration';
// lines=true keeps every line break, so an error's line number is still the one in the source.
function strip(s, lines=false) {
  // Only discard comments and indentation BETWEEN tokens. Keep newlines (ASI), regexps and template data.
  const changes=[],tokens=[];
  parse(s,{onToken:tokens});
  let pos=0;
  for(const t of tokens){
    if(t.start>pos){
      const gap=s.slice(pos,t.start);
      // Punctuation delimits tokens without a space. Keep ASI boundaries and check token identity below.
      const tight=/[,;:(){}\[\]]/.test(s[pos-1]||'') || /[,;:(){}\[\]]/.test(s[t.start]||'');
      const breaks=gap.match(/\r\n|[\r\n\u2028\u2029]/g);
      changes.push([pos,t.start,breaks?'\n'.repeat(lines?breaks.length:1):tight?'':' ']);
    }
    pos=t.end;
  }
  const lean=(lines?rewrite(s,changes).trimEnd():rewrite(s,changes).trim())+'\n';
  let i=0;
  parse(lean,{onToken(t){
    const prev=tokens[i++];
    assert(prev && prev.type===t.type && s.slice(prev.start,prev.end)===lean.slice(t.start,t.end),'token drift');
  }});
  assert.equal(i,tokens.length);
  return lean;
}
function prune(s,debug){
  const body=block(s), funcs=new Map();
  for(const n of body)if(decl(n)){
    assert(!funcs.has(n.id.name),'duplicate '+n.id.name);
    funcs.set(n.id.name,n);
  }
  // Every remaining top-level statement is a root. Retain refs in callbacks, nested scopes,
  // assignments, short names shadowed in other scopes, and strings naming a function.
  const used=new Map();
  function mark(n,from){
    each(n,x=>{
      const id=x.type==='Identifier'?x.name:x.type==='Literal'?x.value:null;
      if(funcs.has(id)&&!used.has(id))used.set(id,from);
      if(x.type==='CallExpression' && x.callee.name==='eval')throw Error('audit direct eval before slicing');
    });
  }
  for(const n of body)if(!decl(n))mark(n,s.slice(n.start,n.start+44).replace(/\s+/g,' '));
  for(const [id] of used)mark(funcs.get(id).body,id);
  if(debug)debug(funcs,used,s);
  const drop=[];
  for(const [id,n] of funcs)if(!used.has(id))drop.push([n.start,n.end]);
  return {s:rewrite(s,drop),removed:drop.length};
}
function generate(s,mini,ref,debug){
  const body=block(s), text=n=>s.slice(n.start,n.end);
  const F=new Map(body.filter(decl).map(n=>[n.id.name,n]));
  const views=F.get('viewRenderers').body.body[0].argument.elements.map(e=>e.elements[1].name);
  assert(views.length>=30 && views.every(x=>/^render[A-Z]/.test(x)&&F.has(x)) && !views.includes('renderMini'));
  const changes=[];
  // The mini host still owns all bookkeeping in load() and the whole public API.
  // Its only visible view is #view-mini. Overlay HTML hides every body child except #ovRoot.
  for(const id of views){
    const b=F.get(id).body;
    changes.push([b.start,b.end,'{}']);
  }
  // v6SideCards writes only the main window's aside.side and its chips (top-menu-v1), absent in both
  // hosts. Leave the callback in place. A changed body needs a new review.
  const cards=F.get('v6SideCards')?.body;
  if(cards && hash(text(cards))==='57d93bfa21135916') changes.push([cards.start,cards.end,'{}']);
  // The overlay document uses the read-through client only. The small window
  // keeps both: in Yagobi.exe it stands in for the main page (solo-v1).
  if (!mini && F.has('makeRecords') && F.has('recordClient')) {
    const init=body.find(n=>n.type==='VariableDeclaration' && text(n).startsWith('var records = '));
    assert(init && text(init).endsWith('? recordClient() : makeRecords();'));
    changes.push([init.start,init.end,'var records = recordClient();']);
    const legacy=body.find(n=>n.type==='IfStatement' && text(n).startsWith('if (records.fill) try { mdOpen();'));
    assert(legacy);
    changes.push([legacy.start,legacy.end]);
  }
  if(!mini){
    let branch=0;
    each(F.get('load'),n=>{
      if(n.type!=='BlockStatement')return;
      const i=n.body.findIndex(x=>x.type==='IfStatement' && x.test.name==='isOverlay' &&
         /^if\s*\(isOverlay\)\s*\{\s*liveOverlayRead\(d\);\s*return;\s*\}$/.test(text(x)));
      if(i<0)return;
      assert.equal(text(n.body.at(-1)),'render(first, phaseChanged);');
      changes.push([n.body[i].end,n.body.at(-1).end]);
      branch++;
    });
    assert.equal(branch,1,'review new liveOverlayRead control flow');
    const b=F.get('render').body;
    changes.push([b.start,b.end,'{}']);
    for(const n of body){
      if(decl(n))continue;
      const code=text(n);
      // Exact match only. If a reviewed handler changes, keep it and all of its dependencies.
      if(ref.drop.has(hash(code))) { changes.push([n.start,n.end]); continue; }
      if(n.type!=='ExpressionStatement' || n.expression.type!=='AssignmentExpression')continue;
      const a=n.expression, lhs=text(a.left);
      if(lhs==='window.YG'&&a.right.type==='ObjectExpression'){
        const fields=a.right.properties.filter(p=>{
          assert(!p.computed && p.key?.name);
          return !ref.omit(p.key.name);
        });
        changes.push([a.right.start,a.right.end,'{'+fields.map(text).join(',')+'}']);
      }else if(/^window\.YG\.\w+$/.test(lhs)&&ref.omit(lhs.split('.')[2]))changes.push([n.start,n.end]);
    }
  }
  const result=prune(rewrite(s,changes),debug);
  const out=strip(result.s);
  parse(out);
  assert(out.includes('function overlayTick(')&&out.includes('function poll('));
  if(mini)assert(out.includes('function renderMini('));
  return {out,views,removed:result.removed};
}
function references(dir,src){
  const omitList=require('./desktop.json');
  // If a future module starts reading a previously unused desktop bridge, keep it.
  const active=/^mod-(?:ai\w*|art|autoarrange|captionview|chatlive|cohist|facepack|fan\w+|fc\w+|fjcard|ftcard|goal\w+|halftime|ht\w+|hubx|infm\w*|matchday|noteview|ov\w+|paper|pnote\w*|pp\w+|sbslim|shop\w+|st\w+|subs|uiskin|ybx|ycoinlog|mytone|help|notes|feedback|gloss|viz|potm|thermo|dash|park|ledger|olcol|oltoon|outlets|np2|find|scoutx|dbuy)\.js$/;
  const tokens=new Set();
  for(const f of fs.readdirSync(dir).filter(f=>f!=='mod-ovlean.js'&&active.test(f))){
    const raw=fs.readFileSync(path.join(dir,f),'utf8');
    for(const id of raw.match(/[A-Za-z_$][\w$]*/g)||[])tokens.add(id);
  }
  for(const m of src.matchAll(/\bYG\.([\w$]+)(?![\w$])(?!\s*=(?!=))/g))tokens.add(m[1]);
  const unused=new Set(omitList.exports);
  return {drop:new Set(Object.keys(omitList.registrations)),omit:k=>unused.has(k)&&!tokens.has(k)};
}
function build(dir,check=false,debug){
  const read=f=>fs.readFileSync(path.join(dir,f),'utf8').replace(/\r\n/g,'\n');
  const src=read('app.js'),css=read('app.css'),ref=references(dir,src);
  const files={};
  for(const mini of [false,true]){
    const {out,views,removed}=generate(src,mini,ref,mini?null:debug);
    const name=mini?'mod-minilean.js':'mod-ovlean.js';
    files[name]='// GENERATED by dev/ov/build.cjs from app.js '+hash(src)+'. Do not edit.\n'+out;
    console.log(name,Buffer.byteLength(files[name]),'bytes;',views.length,'rooms;',removed,'unreachable functions removed');
  }
  // feed-v1 (basic edition): what OverlayFeed.cs adds to mod-ovlean.js when it runs it inside FM without a page: the step below and the
  // functions only it needs. Kept apart, so the overlay windows of the full Yagobi do not grow.
  if(fs.existsSync(path.join(dir,'mod-feedhost.js'))){
    const step="window.YG._feed=function(d){try{state.mcS=mcTick(d)}catch(e){diagNote('mc '+e)}coachMatchTick(d);try{momentTick(d,!state.mq);state.mq=1}catch(e){diagNote('moment '+e)}try{castTick(d)}catch(e){diagNote('cast '+e)}};\n";
    const names=t=>new Set(block(t).filter(decl).map(n=>n.id.name)),lean=files['mod-ovlean.js'].replace(/^.*\n/,''),had=names(lean);
    const wins='if (isHelper) return;\n    var worn';
    const cast='if (isHelper || !m';   // laliga-cast-v1
    if(src.split(wins).length!==2||src.split(cast).length!==2)throw Error('feed: momentTick or castTick changed');
    const own=src.replace(wins,'var worn').replace(cast,'if (!m'),at=own.lastIndexOf('})();');
    const full=generate(own.slice(0,at)+step+own.slice(at),false,ref).out;
    const more=block(full).filter(n=>decl(n)&&!had.has(n.id.name)).map(n=>full.slice(n.start,n.end));
    files['mod-feedpart.js']='// GENERATED by dev/ov/build.cjs from app.js '+hash(src)+'. Do not edit.\n'+more.join('\n')+'\n'+step;
    parse(lean.slice(0,lean.lastIndexOf('})();'))+files['mod-feedpart.js']+'})();');
    console.log('mod-feedpart.js',Buffer.byteLength(files['mod-feedpart.js']),'bytes;',more.length,'functions');
  }
  const sheet=require('./css.cjs')(css);
  files['v6-ovlean.css']='/* GENERATED by dev/ov/build.cjs from app.css '+hash(css)+'. Do not edit. */\n'+sheet;
  console.log('v6-ovlean.css',Buffer.byteLength(files['v6-ovlean.css']),'bytes');
  for(const [name,value] of Object.entries(files)){
    if(check)assert(read(name)===value,'stale asset: '+name);
    else fs.writeFileSync(path.join(dir,name),value);
  }
}
module.exports={block,hash,build,strip};
if(require.main===module)build(process.argv[2]||'ai/SeasonRecapAI/live',process.argv.includes('--check'));
