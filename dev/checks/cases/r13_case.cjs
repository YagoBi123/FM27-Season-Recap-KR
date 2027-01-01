'use strict';
// The shared Linux command passes a live folder. The source checks still
// compare both editions, whereas the app mock must serve the requested one.
const path=require('node:path'), fs=require('node:fs'), os=require('node:os');

function paths(input=process.argv[2]) {
  const arg=!input || input.startsWith('--') ? path.resolve(__dirname,'../../..') : path.resolve(input);
  const ai=path.join(arg,'ai','SeasonRecapAI','live');
  if (!fs.existsSync(ai) && (path.basename(arg).toLowerCase()==='live' || fs.existsSync(path.join(arg,'app.js'))))
    return {root:path.resolve(arg,'../../..'),live:arg};
  return {root:arg,live:ai};
}

// Keep --dump and --model-only in argv. A numeric port still consumes
// the original slot before [3d] or [shot]. With no port that slot is free.
const hasPort=/^\d+$/.test(process.argv[3]||'');
const extra=process.argv[4] || (!hasPort && process.argv[3]) || '';

function scoutData() {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'yg-scout-'));
  try {
    const file=require('./r12_scout_fixture.cjs').writeScoutFixture(dir);
    return JSON.parse(fs.readFileSync(file,'utf8'));
  } finally {
    const f=path.join(dir,'scout-case.json');
    if (fs.existsSync(f)) fs.unlinkSync(f);
    fs.rmdirSync(dir);
  }
}

async function run(test,options={}) {
  const {live}=paths();
  const port=Number(options.port ?? (hasPort?process.argv[3]:0));
  const data=options.data || JSON.parse(fs.readFileSync(process.env.MOCK_LIVE || require('./r12_fixtures.cjs').file('v52'),'utf8').replace(/^\uFEFF/,''));
  if (!Number.isInteger(port) || port<0 || port>65535) throw Error('invalid port');
  // A fixed port must prove ownership just like an ephemeral one. Never
  // probe a listener before the child has announced its successful bind.
  return require('./r2_mock.cjs').withCase(live,test,{
    data, timeout:options.timeout || 165000, fixedPort:port, serverOnly:options.serverOnly
  });
}

function fail(error) { console.error(error);process.exitCode=1; }
module.exports={paths,extra,scoutData,run,fail};
