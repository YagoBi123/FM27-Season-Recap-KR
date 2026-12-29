// Run with node dev/checks/cases/ov_one_fm_test.js. Source contracts only, no FM or user files.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const keys = 'board info cap pp goal scorer subcard pktrack mcard notice recap'.split(' ').sort();
const rgb = hex => hex.match(/../g).map(x => parseInt(x,16)/255);
function luminance(hex) {
  const [r, g, b] = (Array.isArray(hex) ? hex : rgb(hex))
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
  assert.deepEqual(pages.flatMap(([i,n])=>ids.slice(i,i+n)),ids.filter(id=>id!=='info'&&id!=='pp'));   // the fan chat holds both; 오버레이 설정 takes them out
  assert(pages.every(([,count])=>count>0 && count<=6));
  assert.match(quick,/QuickResolved\(id\)/);
  assert.match(quick,/QueueQuickPlace\(/);
  assert.match(quick,/\("board","정보판 \(가운데 위\)"\), \("cap","비서 자막"\)[\s\S]*\("info","경기 기록 따로"\), \("pp","선수 기록 따로"\)/);
  assert.match(quick,/QuickCaptionPlaces = \{ "board", "one", "chat", "solo" \}/);
  assert.match(quick,/QueueQuickCaption\(where, seed\)/);
  assert.match(core,/where is "board" or "one" or "chat" or "solo"/);
  assert.match(core,/pc\["where"\] = JsonSerializer\.SerializeToElement\(where\)/);
  assert.match(core,/KnownPlaceIds = \{ "board", "cap", "info"/);
  assert.match(core,/!map\.ContainsKey\("board\.on"\).*pcs\.Add\("board"\)/);
  assert.match(core,/map\.TryGetValue\("info\." \+ key,[^\n]+map\.TryAdd\("board\." \+ key/);
  assert.match(core,/if \(lab < 0\) return/);
  assert.doesNotMatch(core,/if \(lab == 0\) return/);
  assert.match(core,/!map\.ContainsKey\("info\.on"\) && !pcs\.Contains\("board"\)\) pcs\.Add\("info"\)/);
  assert.match(switches,/infoOn = false/);
  assert.match(switches,/InFmCfg\.GetStr\("info", "place", "tr"\)/);
  assert.match(switches,/boardOn = true/);
  assert.match(switches,/AddW\(_boardOn, "board"\)/);
  assert.doesNotMatch(switches,/AddW\(_infoOn, "info"\)/);
  assert.match(switches,/GetStr\("cap", "where", "board"\)/);
  assert.match(switches,/AddW\(FmCaptionOn, "cap"\); AddW\(_capOn && _capWhere == "chat", "capchat"\)/);
  assert(switches.includes("ForceHideCaption();") && switches.indexOf("ForceHideCaption();") < switches.indexOf("InFmPushStore.SetState("));
  assert.match(core,/lock \(CaptionGate\)[\s\S]*?st = _stateJson;[\s\S]*?if \(_chatCaption\)/);
  assert.match(core,/until = DateTimeOffset\.UtcNow\.ToUnixTimeMilliseconds\(\) \+ 2200/);
  assert.match(core,/Interlocked\.Exchange\(ref _chatUntil, until \+ 120\)/);
  assert.match(core,/capChatUntil/);
  assert.match(core,/_chatCaption = on && !_capEnabled/);
  assert.match(switches,/InFmCfg\.MasterExplicitlyOff/);
  for (const id of keys) assert(switches.includes('InFmCfg.PieceOn("'+id+'")'),id+' switch missing');
  for (const name of ['Coin','Ht','Ft','FtPass','FtSides','BarGoals','BarSkin','BoardSkin','BoardData',
      'FmBoard','Lineup','SubQ','SubQSlots','SubQLook','SubsTab','SubsOpen']) {
    assert(!fs.existsSync(path.join(dir,'ReportPanel.InFm'+name+'.cs')),name+' should be retired');
  }
  // Bar.cs was reused for bar-moments-v1. The retired independent Bar ticker must still be gone.
  const bars = fm('Bar');
  assert.doesNotMatch(bars,/\bTickInFmBar\(/);
  assert.match(bars,/private void TickInFmBars\(\)/);
  assert.match(bars,/if \(!GoalBar\.Has\(id\) \|\| _barBroken\) id = null;/);
  assert.match(bars,/if \(id == null\) \{ _barsOn = false;/);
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
  const layout = fm("StripLayout"), move = fm("Move"), flow = fm("Flow");
  assert.match(desk,/!DeskEnabled/);
  assert.match(layout,/DeskEnabled => _boardOn \|\| _infoOn \|\| FmCaptionOn/);
  assert.match(layout,/FmCaptionOn => _capOn && _capWhere != "chat"/);
  assert.match(layout,/MayDrawCaption => FmCaptionOn && !InFmPushStore.ChatLeaseActive/);
  assert.match(layout,/SoloCaption => FmCaptionOn && \(_capWhere == "solo" \|\| _deskBreak && !_mvBoard\.Folded && !_mvBoard\.IsClosed\(OverlayMatchKey\)\)/);   // ht-seat-v2: in a break it leaves the board
  assert.match(layout,/BoardVisibleNow => \(_boardOn \|\| \(FmCaptionOn && !SoloCaption\)\) && !_ifAside/);
  // A goal at the other side of the screen may now coexist with the board.
  assert.match(layout,/\(!GoalOverBoard\(\) && !CastRests\(\) \|\| _arOn\) && !PkUp && !_mvBoard\.IsClosed/);
  assert.match(bars,/PkUp => _pkVisible \|\| BarIs\("pens"\)/);
  const overlap=fm('GoalBoard');
  assert.match(overlap,/if \(!IsInFmGoalShowing \|\| _igCard == null \|\| !\(_igPlateUp \|\| _gtUp\)\) return false;/);
  assert.match(overlap,/GoalLiesOver\(_mvBoard\.StripBounds\)/);
  assert.match(overlap,/if \(Meet\(plate, it, gap\)\) return true;/);
  assert.match(desk,/if \(_boardVisible && !BoardVisibleNow\) SetBoardVisible\(false\)/);
  assert.match(desk,/if \(_capVisible && !SoloVisibleNow\) SetSoloVisible\(false\)/);
  assert.match(layout,/Mathf.Max\(0f, _scaleW \* \.41f - 16f\)/);
  assert.match(layout,/_scaleW \* \.464f \/ PpPanelScale\(\) - width \* \.5f/);
  assert.match(layout,/Mathf.Min\(Mathf.Clamp\(600f \/ PpPanelScale\(\), 450f \* unit, 556f \* unit\), BoardGapWidth\(\)\)/);
  assert.match(layout,/_headerHover.OnlyInside = true/);
  assert.match(move,/if \(!IsStrip \|\| _stripMoved\) Save\(\)/);
  assert.match(move,/_onTap\?\.Invoke\(\)/);
  assert.match(move,/_mvBoard.CheckPlaceReset\(\); _mvCap.CheckPlaceReset\(\)/);
  assert.match(kick,/!_infoBroken && DeskEnabled/);
  assert.doesNotMatch(build,/DeskTabs|d\.Tabs|d\.GridPage/);
  assert.match(build,/d.Title.Set\("경기 기록"\)/);
  assert.match(build,/BoardSteps\(root, d\)/);
  const board = fm("Board");
  assert.match(board,/_mvBoard\.AttachStrip\(this, _boardHolder, _boardCard,[^\n]+TapBoard\)/);
  assert.match(board,/_mvCap\.AttachStrip\(this, _capHolder, _capCard,/);
  assert.match(board,/_mvBoard\.PlaceStrip\(w, h, u, false\)/);
  assert.match(board,/_mvCap\.PlaceStrip\(w, h, u, true\)/);
  assert.match(board,/bool cap = MayDrawCaption .*bottom \? SoloVisibleNow : top/);
  assert.match(board,/bool show = page != null \|\| cap && !bottom/);
  assert.match(board,/SetSoloVisible\(bottom && cap\)/);
  // goal-beside-v1 freezes the data source on replay, not rotation of the already released pages.
  assert.match(flow,/if \(!_boardOn \|\| InFmStatsHeld\) return null;/);
  assert.match(desk,/bool still = _goalAhead \|\| GoalReplay;[\s\S]*?if \(\(!_infoOn && !_boardOn\) \|\| InFmStatsHeld \|\| still\) return;\s*var m = LiveMatch\.MatchNow;/);
  assert.match(flow,/_deskStripUntil > now && !\(_deskStripGoal && GoalPlateUp\)/);
  assert.doesNotMatch(board,/CreateDocument(?:Steps)?\(|new (Label|VisualElement)\(/);
  assert.match(build,/_mvBoard\.StripBounds/);
  assert.match(core,/if \(_chatCaption\) return true;/);
  assert.match(fm("Sub"),/stackalloc SubBounds\[IpSlotCount \+ 7\]/);
  assert.match(fm("Sub"),/if \(LiveSceneUp is \{ \} scene\) blocked\[n\+\+\] = SubObstacle\(scene.Host, scene.Holder, root\)/);
  assert.match(fm("Sub"),/SubObstacle\(_infoObject, _boardCard, root\)/);
  assert.match(fm("Sub"),/SubObstacle\(_infoObject, _capCard, root\)/);
  assert.match(flow,/case "board" when _boardOn/);
  assert.match(flow,/case "cap" when FmCaptionOn/);
  assert.match(flow,/_deskStripUntil = now\.AddSeconds\(DeskLife\(item, 6\)\)/);
  assert.match(fm("Caption"),/Math\.Clamp\(ttl, 0, seconds\)/);
  assert.match(fm("Caption"),/_deskCapPriority && now < _deskCapUntil && !priority/);
  assert.match(desk,/HoldForSpoiler\(/);
  assert.match(desk,/InFmStatsHeld/);
  assert.match(desk,/InFmPerf\.Record\(PerfPart\.Info/);
  assert.match(fm('Caption'),/LastCapUrgentUntil/);
  assert.match(fm('Other'),/ReadBoardDeck\(JsonElement item\)/);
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
  // Quick now paints from the worn set. Check the actual call sites and both rows of every built-in family.
  const family = fm('Set51');
  for (const binding of ['PushLook(FamilyLook("other"))','On(look.HeadText, look.Head)','On(look.HeadAccent, look.Head)',
    'On(look.Text, look.Cell)','On(look.Dim, look.Cell)','On(look.Dim, look.Bg)','Color.Lerp(look.Cell, accent, .17f)',
    'On(look.Text, active)','On(accent, active)','onAccent = P4Contrast(accent)',
    'EnsureContrast(ink, ground, 4.5f, RelLum(ground) >= .179f)']) assert(quick.includes(binding),binding);
  assert.match(fm('Pp4'),/P4Contrast\(Color bg\) => RelLum\(bg\) >= \.179f \? Color\.black : Color\.white/);
  assert.match(fm('Parts'),/Color\.Lerp\(fg, target, step \/ 20f\);\s*if \(ContrastRatio\(cand, bg\) >= minRatio\) return cand;/);
  const mix = (a,b,t) => a.map((x,i) => x+(b[i]-x)*t);
  const ink = (fg,bg) => {
    const target=luminance(bg)>=.179 ? [.06,.05,.04] : [.98,.98,.99];
    for(let step=0;step<=20;step++) {
      const candidate=mix(fg,target,step/20);
      if(contrast(candidate,bg)>=4.5) return candidate;
    }
    return target;
  };
  const colors=[...family.matchAll(/new\("([a-g])",\s*([^;]+)\);/g)];
  assert.equal(colors.map(m=>m[1]).sort().join(''),'abcdefg');
  const stock=family.match(/Color\[\] Purple =\s*\{([^}]+)\}/)[1];
  const purple=[...stock.matchAll(/Pc\((\d+), (\d+), (\d+)\)/g)].map(m=>m.slice(1).map(x=>Number(x)/255));
  assert.equal(purple.length,15);
  const palettes=colors.map(([,id,values]) => [id,[...values.matchAll(/0x([a-f0-9]{6})/gi)].map(m=>rgb(m[1]))]);
  palettes.push(['muk',[purple[0],purple[2],purple[2],purple[4],purple[5],purple[6],purple[6],purple[8]]]);
  let min=Infinity;
  for(const [id,[bg,head,cell,,text,dim,,accent]] of palettes) {
    const active=mix(cell,accent,.17);
    for(const [fg,ground] of [[text,cell],[dim,cell],[dim,bg],[text,active],[accent,active],
        [id==='b'?rgb('ffffff'):text,head],[id==='b'?rgb('7ef5ce'):accent,head]]) {
      min=Math.min(min,contrast(ink(fg,ground),ground));
    }
    min=Math.min(min,contrast(text,bg),contrast(luminance(accent)>=.179?'000000':'ffffff',accent));
  }
  assert(min>=4.5,'Contrast below 4.5:1');
  for (const [w,h] of [[1280,720],[1920,1080],[2203,1390]]) {
    const u=Math.min(Math.max(1,Math.min(1.45,h/819)),Math.max(1,(w*.25-12)/322));
    // Physical pixels. The reserved edges come from the supplied FM top row.
    const unit=Math.max(.92,Math.sqrt((w/1920)*(h/1080))), width=Math.min(556*unit,.41*w-16);
    const left=.464*w-width/2,right=left+width;
    assert(left>w*650/2538+8 && right<w*1700/2538-8,"score or tactics overlap");
    assert(width>=180*unit && 12.5*unit>=11.5 && 6*unit+58*unit<h*.1);
    for (const [start,count] of pages) {
      const height=171+37*Math.ceil(count/2)+(start===0?37:0);
      if(start===0) assert(253+32<=height-29 && 12+235+63<=322);
      assert(322*u < w && height*u+Math.max(60*u,h*56/819)<h);
      assert(11.5*u>=11.5);
      assert(142+37*(Math.ceil(count/2)-1)+32<=height-29);
    }
  }
  console.log(edition+' FM source contracts OK · '+ids.length+' switches · '+pages.length+' quick pages · min contrast '+min.toFixed(2)+':1');
}
