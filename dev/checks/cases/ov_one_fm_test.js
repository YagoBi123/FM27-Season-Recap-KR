// Run with node dev/checks/cases/ov_one_fm_test.js. Source contracts only, no FM or user files.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const keys = 'info cap pp goal scorer subcard pktrack mcard notice recap'.split(' ').sort();
function luminance(hex) {
  const [r, g, b] = hex.match(/../g).map(x => parseInt(x,16)/255)
    .map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126*r + .7152*g + .0722*b;
}
function contrast(fg,bg) {
  const a = luminance(fg), b = luminance(bg);
  return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
}
for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const src = path.resolve(__dirname,'../../..',edition,'src');
  const dir = path.join(src,'SeasonReview');
  const read = name => fs.readFileSync(path.join(dir,name+'.cs'),'utf8').replace(/\r/g,'');
  const fm = name => read('ReportPanel.InFm'+name);
  const core = read('../SeasonReview.Core/InFmPush');
  const panel = read('ReportPanel'), quick = fm('Quick'), switches = fm('Goal');
  const web = name => fs.readFileSync(path.join(src,'../live',name+'.js'),'utf8');
  const options = web('mod-infmset').match(/var UI_OPTS\s*=\s*\[([\s\S]*?)\n\s*\];/);
  assert(options && !/['"]bottom['"]/.test(options[1]), 'fb-off-v1: no switch');
  assert(!/\bFB\.probe\b/.test(web('app')), 'fb-off-v1: no startup probe');
  const override = switches.lastIndexOf('fmBottom = false; // fb-off-v1');
  const use = switches.indexOf('if (fmBottom != _fmBottomOn)');
  assert(override > switches.lastIndexOf('fmBottom =', override - 1) && use > override);
  assert(!/\bfmBottom\s*=[^=]/.test(switches.slice(override+1,use)), 'legacy config cannot re-enable hiding');
  console.log(edition, 'fb-off-v1 PASS: forced off after legacy reads, no UI switch, no startup probe');
  const ids = Array.from(quick.match(/QuickItems = \{([^}]+)\}/)[1].matchAll(/\("(\w+)",/g),m=>m[1]);
  const allowed = Array.from(core.match(/QuickIds\s*=\s*\{([^}]+)\}/)[1].matchAll(/"(\w+)"/g),m=>m[1]);
  assert.deepEqual([...ids].sort(),keys);
  assert.deepEqual(allowed.sort(),keys);
  const pages = Array.from(quick.match(/QuickPages = \{([^}]+)\}/)[1].matchAll(/\((\d+), (\d+),/g),m=>[+m[1],+m[2]]);
  assert.deepEqual(pages.flatMap(([i,n])=>ids.slice(i,i+n)),ids);
  assert(pages.every(([,count])=>count>0 && count<=6));
  assert.match(quick,/QuickResolved\(id\)/);
  assert.match(quick,/QueueQuickPlace\(/);
  assert.match(core,/if \(lab < 0\) return/);
  assert.doesNotMatch(core,/if \(lab == 0\) return/);
  assert.match(core,/!map\.ContainsKey\("info\.on"\).*pcs\.Add\("info"\)/);
  assert.match(switches,/infoOn = true/);
  assert.match(switches,/InFmCfg\.GetStr\("info", "place", "tr"\)/);
  assert.match(switches,/AddW\(_infoOn, "info"\)/);
  assert.match(switches,/InFmCfg\.MasterExplicitlyOff/);
  for (const id of keys) assert(switches.includes('InFmCfg.PieceOn("'+id+'")'),id+' switch missing');
  for (const name of ['Coin','Ht','Ft','FtPass','FtSides','Bar','BarGoals','BarSkin','BoardSkin','BoardData',
      'FmBoard','Lineup','SubQ','SubQSlots','SubQLook','SubsTab','SubsOpen']) {
    assert(!fs.existsSync(path.join(dir,'ReportPanel.InFm'+name+'.cs')),name+' should be retired');
  }
  assert(!fs.existsSync(path.join(src,'SeasonReview.Core/InFmCoin.cs')));
  assert(!fs.existsSync(path.join(src,'SeasonReview.Core/PassMap.cs')));
  assert.doesNotMatch(panel,/\b(?:TickInFm(?:Bar|Coin|Ht|Ft|Lineup|Other|Flow)|TickSubQ|MeasureSubQ)\(/);
  assert.doesNotMatch(fm('Pp4'),/\b(?:SubOpen|BuildSubsTab|SyncSubsTab)\b|"[^"\n]*⚙/);
  assert.match(fm('Move'),/GearGlyph\(_gearBtn/);
  for (const kind of ['Info','Pp','Goal','Scorer','Sub','Pk','Recap','Push']) {
    assert(panel.includes('TickInFm'+kind+'()'),kind+' not called');
  }
  const desk = fm('Info'), build = fm('InfoBtn'), queue = fm('BuildQ'), kick = fm('KickBuild');
  for (const field of ['ExpectedGoals','TotalPossession','TotalShots','ShotsOnTarget','gsq','gstrip']) {
    assert(desk.includes('"'+field+'"'),field+' missing');
  }
  assert.match(desk,/!_infoOn && !_capOn/);
  assert.match(desk,/HoldForSpoiler\(/);
  assert.match(desk,/InFmStatsHeld/);
  assert.match(desk,/InFmPerf\.Record\(PerfPart\.Info/);
  assert.match(fm('Caption'),/LastCapUrgentUntil/);
  assert.match(fm('Other'),/AddSeconds\(6\)/);
  assert.match(kick,/case KickPart\.Info:[\s\S]*?done = WarmInfoDesk\(\)/);
  assert.match(queue,/Stopwatch\.Frequency \/ 500/);
  assert.match(build,/BuildSlice\(ref _deskSteps/);
  assert.match(build,/DeskShow\(_infoCard, false\)/);
  assert.match(build,/_mvInfo\.AttachHeader/);
  assert.equal((build.match(/CreateDocumentSteps\(OwnName/g)||[]).length,1);
  assert.match(kick,/draft == KickPart\.Info.*_deskSteps\?\.Dispose\(/);
  assert.match(kick,/KickPart\.Info => _deskSteps == null/);
  assert.match(panel,/_deskSteps != null\) HideInFmInfo\("panel off"\)/);
  assert.doesNotMatch(desk,/CreateDocument(?:Steps)?\(|new (Label|VisualElement)\(/);
  const palette = name => quick.match(new RegExp(name+' = P4Rgb\\(0x([A-F0-9]{6})'))[1];
  let min=Infinity;
  for(const [fg,bg] of [['QuickText','273644'],['QuickText','204443'],['QuickMute','273644'],
      ['QuickMute','121C28'],['QuickMint','204443'],['QuickInk','FFCA64'],
      ['QuickText','23544B'],['QuickMute','26403B'],['QuickMint','23544B'],['QuickInk','FFD786']]) {
    assert(quick.includes('0x'+bg),'Update contrast test for the current palette');
    min=Math.min(min,contrast(palette(fg),bg));
  }
  assert(min>=4.5,'Contrast below 4.5:1');
  for (const [w,h] of [[1280,720],[1920,1080],[2203,1390]]) {
    const u=Math.min(Math.max(1,Math.min(1.45,h/819)),Math.max(1,(w*.25-12)/322));
    for (const [,count] of pages) {
      const height=171+37*Math.ceil(count/2);
      assert(322*u < w && height*u+Math.max(60*u,h*56/819)<h);
      assert(11.5*u>=11.5);
      assert(142+37*(Math.ceil(count/2)-1)+32<=height-29);
    }
  }
  console.log(edition+' FM source contracts OK · '+ids.length+' switches · '+pages.length+' quick pages · min contrast '+min.toFixed(2)+':1');
}
