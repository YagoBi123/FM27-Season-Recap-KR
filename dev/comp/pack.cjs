// The drawings of the 14 competition sets (lib3.js to lib5.js, all ours) as one page script: CMP.K = looks, CMP.TR = trophies, CMP.EMB = emblems.
// Used by dev/momentfx/build.js and dev/goalfx/build.js. SVG pictures cannot use page fonts, so words are painted on the canvas by the scenes.
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8').replace(/^(const|let) /gm, 'var ');
exports.source = 'const CMP=(()=>{' + ['../castart', 'lib', 'lib2', 'lib3', 'lib4', 'lib5'].map(read).join('\n') + `
K.bund=K.bun;EMB.bund=EMB.bun;EN.bund=EN.bun;HD.bund=HD.bun;K.bund.id='bund';delete K.bun;GO.bund=GO.bun;
const IDS={seri:'seri',liga:'liga',bund:'bund',roar:'uel',road:'ecl',facup:'fa',lcup:'lc',copa:'cdr',pokal:'dfb',coppa:'cit',shield:'shield',sce:'sce',dsc:'dsc',sci:'sci'};
// svg markup to a picture that the canvas can draw; build.js waits for PRE before it draws anything
const PRE=[],made=new Map();
const pic=(key,x,y,w,h,inner)=>{let i=made.get(key);if(!i){i=new Image();made.set(key,i);const u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.ceil(w*2)+'" height="'+Math.ceil(h*2)+'" viewBox="'+[x,y,w,h].join(' ')+'">'+inner()+'</svg>');PRE.push(new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(new Error('svg '+key))}));i.src=u}return i};
// the goal scene of a look without its words, faces and scorer strip: those are laid over it live
const goalGround=id=>{const was=[strip,IM,F,TT,Q];strip=IM=F=TT=Q=()=>'';MODE='own';const r=GO[id]({...K[id],id:id==='bund'?'bun':id});[strip,IM,F,TT,Q]=was;return r};
const own=(id,cx,by,h)=>{MODE='own';return TR[K[id].tro](cx,by,h,K[id].tc)};
return{K,TR,EMB,EN,HD,GO,goalGround,IDS,PRE,pic,own,rough}})();
`;
