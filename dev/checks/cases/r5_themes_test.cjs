'use strict';
// Compare scoped rules in the browser after expanding the compact geometry in memory.
const {withCase}=require('./r2_mock.cjs');
const {spawn}=require('node:child_process'),path=require('node:path'),assert=require('node:assert/strict');
withCase(process.argv[2],async({context})=>{
  const ctx=await context(),p=await ctx.newPage();
  const verify=String.raw`
import sys,runpy,json,pathlib
sys.stdout.reconfigure(encoding="utf8",newline="\n")
live=pathlib.Path(sys.argv[1]).resolve()
root=live.parents[2]
M=runpy.run_path(str(root/'tools/skins.py'))
for d in (root/'skins').iterdir():
    if not (d/'skin.json').is_file() or d.name.startswith('_'):continue
    s,errors,_=M['load'](str(d))
    assert not errors,errors
    sid=d.name
    css=M['build_css'](s,str(live))
    geom=M['derived'](str(live),sid,s.get('layout',{}).get('radius',1),s.get('layout',{}).get('density',1))
    full=geom.replace('html[data-uiskin='+sid+']','html[data-uiskin="'+sid+'"]').replace('}html[','}\nhtml[').replace('}@media','}\n@media')
    assert not geom or (geom in css and '[data-uiskin='+sid+']' in geom)
    print(json.dumps([live.parents[1].name,sid,css.replace(geom,full,1) if geom else css,css],ensure_ascii=False),flush=True)
`;
  const z=spawn(process.env.YG_PYTHON||'python',['-B','-c',verify,path.resolve(process.argv[2])],{windowsHide:true,stdio:['ignore','pipe','inherit']});
  const done=new Promise(res=>z.once('exit',res));
  let count=0;
  for await(const line of require('node:readline').createInterface({input:z.stdout})){
    const [edition,sid,a,b]=JSON.parse(line);
    const result=await p.evaluate(([a,b])=>{
      const parse=css=>{const sheet=new CSSStyleSheet();sheet.replaceSync(css);return [...sheet.cssRules].map(r=>r.cssText);};
      const x=parse(a),y=parse(b);return [x.length,y.length,x.findIndex((s,i)=>s!==y[i])];
    },[a,b]);
    console.log(edition,sid,result.join(','));assert.ok(result[0]&&result[0]===result[1]&&result[2]<0);
    count++;
  }
  assert.equal(await done,0);assert.ok(count>=16);await ctx.close();
},{timeout:345000}).catch(e=>{console.error(e);process.exitCode=1;});
