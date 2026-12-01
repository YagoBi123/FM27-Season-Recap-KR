const fs=require('fs');
function load(file, list){
  const s=fs.readFileSync(file,'utf8');
  const a=s.indexOf('  var MR_ROLE = '), b=s.indexOf('  // league · cup · continental');
  const bits=s.slice(s.indexOf('  var MC_BITS'), s.indexOf('  var MC_POS_ORDER'));
  const src=`var state={data:{}}; function posName(x){return x} function mcStore(){return {list:LIST}}\n${bits}\n${s.slice(a,b)}\nreturn {mrScore, mrRaw: typeof mrRaw!=="undefined"?mrRaw:null, MR_ROLE, mcBitPos, mrMins: typeof mrMins!=='undefined'?mrMins:null, state};`;
  return new Function('LIST', src)(list);
}
module.exports={load};
