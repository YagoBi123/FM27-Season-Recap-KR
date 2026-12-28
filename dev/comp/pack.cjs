// The drawings of the 14 competition sets (lib3.js to lib8.js, all ours) as one page script: CMP.K = looks, CMP.TR = trophies, CMP.EMB = emblems.
// Used by dev/momentfx/build.js and dev/goalfx/build.js. SVG pictures cannot use page fonts, so words are painted on the canvas by the scenes.
const fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, f + '.js'), 'utf8').replace(/^(const|let) /gm, 'var ');
exports.source = 'const CMP=(()=>{' + ['../castart', 'lib', 'lib2', 'lib3', 'lib4', 'lib5', 'lib6', 'lib7', 'lib8'].map(read).join('\n') + `
K.bund=K.bun;EMB.bund=EMB.bun;EN.bund=EN.bun;HD.bund=HD.bun;K.bund.id='bund';K.ucl.id='ucl';delete K.bun;GO.bund=GO.bun;
const IDS={nova:'ucl',seri:'seri',liga:'liga',bund:'bund',roar:'uel',road:'ecl',facup:'fa',lcup:'lc',copa:'cdr',pokal:'dfb',coppa:'cit',shield:'shield',sce:'sce',dsc:'dsc',sci:'sci',duel:'duel',frost:'frost',medal:'medal',debut:'debut',pure:'pure',fcut:'fcut',term:'term',note:'note',pixel:'pixel'};
// svg markup to a picture that the canvas can draw; build.js waits for PRE before it draws anything
const PRE=[],made=new Map();
const pic=(key,x,y,w,h,inner)=>{let i=made.get(key);if(!i){i=new Image();made.set(key,i);const u='data:image/svg+xml;charset=utf-8,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="'+Math.ceil(w*2)+'" height="'+Math.ceil(h*2)+'" viewBox="'+[x,y,w,h].join(' ')+'">'+inner()+'</svg>');PRE.push(new Promise((ok,no)=>{i.onload=ok;i.onerror=()=>no(new Error('svg '+key))}));i.src=u}return i};
// the cup alone: no ribbon, no shield behind it (comp-lux-v1)
const own=(id,cx,by,h)=>{const was=[scud,cocc];scud=cocc=()=>'';MODE='own';const r=TR[K[id].tro](cx,by,h/({seri:.74,cit:.76}[id]||1),K[id].tc);[scud,cocc]=was;return r};
return{K,TR,EMB,EN,HD,CL,IDS,PRE,pic,own}})();
`;
