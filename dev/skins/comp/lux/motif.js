// 대회마다 하나뿐인 무늬. //#열쇠 로 나뉘고, 그 대회를 쓰는 테마에만 붙어요 (lux/home.js 의 mot, rep)
//#uel
  MO.uel = mot('<path fill="#c94400" d="M1080-20h540v460h-690l130-210z"/><path fill="#a83700" d="M1360-20h260v460h-150l50-240z"/>');
//#liga
  MO.liga = mot('<path fill="#ed3d36" d="M1060 0h180v140h-180zM1240 140h180v140h-180zM1420 0h200v140h-200zM1060 280h180v140h-180zM1420 280h200v140h-200z"/>');
//#bund
  MO.bund = mot('<g stroke="#9d0711" stroke-width="2">' + rep(17,function (i) { return '<path d="M' + (i*100) + ' 0v420"/>'; }) + '</g>');
//#seri
  MO.seri = mot('<path fill="#0c479b" d="M0-10h640l-150 440H0z"/><path fill="#1259b8" d="M640-10h330l160 440H490z"/><path fill="#0e4da6" d="M970-10h640v440h-480z"/>');
//#lc
  MO.lc = mot('<g fill="#0c6a4a">' + rep(8,function (r) { return rep(30,function (c) { return '<circle cx="' + (c*56+(r%2)*28) + '" cy="' + (r*56+20) + '" r="' + (2+c*.22) + '"/>'; }); }) + '</g>');
//#cdr
  MO.cdr = mot('<g fill="none" stroke="#17163d" stroke-width="30"><circle cx="1390" cy="210" r="270"/><circle cx="210" cy="210" r="270"/></g>');
//#dfb
  MO.dfb = mot('<g fill="#012023" opacity=".75">' + rep(9,function (r) { return rep(34,function (c) { var q=Math.sin(c*.33+r*.5)*.5+.5; return '<circle cx="' + (c*48+(r%2)*24) + '" cy="' + (r*48+18) + '" r="' + (2+q*15).toFixed(1) + '"/>'; }); }) + '</g>');
//#cit
  MO.cit = mot('<g fill="none" stroke-width="1.6"><g stroke="#16834a">' + rep(3,function (i) { return '<circle cx="800" cy="185" r="' + (660+i*11) + '"/>'; }) + '</g><g stroke="#c8343a">' + rep(3,function (i) { return '<circle cx="800" cy="185" r="' + (701+i*11) + '"/>'; }) + '</g></g>');
//#shield
  MO.shield = mot('<g fill="none" stroke="#b9c4da" stroke-width="1.6"><circle cx="800" cy="180" r="330"/><circle cx="800" cy="180" r="205"/>' + rep(24,function (i) { var a=i*Math.PI/12;return '<path d="M' + ((800+205*Math.cos(a)).toFixed(0)) + ' ' + ((180+205*Math.sin(a)).toFixed(0)) + 'L' + ((800+330*Math.cos(a+.1)).toFixed(0)) + ' ' + ((180+330*Math.sin(a+.1)).toFixed(0)) + '"/>'}) + '</g>');
//#sce
  MO.sce = mot('<circle cx="1290" cy="215" r="262" fill="none" stroke="#e8b321" stroke-width="2"/><circle cx="1290" cy="215" r="244" fill="#d92a0c"/>');
//#dsc
  MO.dsc = mot('<g fill="none" stroke="#c9a45c" stroke-width="1.4" opacity=".75">' + rep(8,function (i) { return '<path d="M' + (1250+i*26) + ' 440C' + (1390+i*22) + ' 380 ' + (1410+i*20) + ' ' + (140+i*10) + ' 1640 ' + (10+i*26) + '"/>'; }) + '</g>');
//#sci
  MO.sci = mot('<path fill="#d3b678" d="M0-10h640l-150 440H0z"/><path fill="#e6d2a0" d="M640-10h330l160 440H490z"/><path fill="#d3b678" d="M970-10h640v440h-480z"/>');
//#ecl
  MO.ecl = mot('<g fill="none" stroke="#00d65b" stroke-width="1.7">' + rep(11, function (i) { return '<path d="M-20 ' + (150 + i * 13) + 'C260 ' + (i * 30 - 10) + ' 420 ' + (420 - i * 12) + ' 760 ' + (250 + i * 4) + 'S1240 ' + (10 + i * 26) + ' 1640 ' + (230 + i * 7) + '"/>'; }) + '</g>');
//#fa
  MO.fa = '<svg class="cx-ln" viewBox="0 0 1600 470" preserveAspectRatio="xMidYMin slice" opacity=".3" aria-hidden="true"><g fill="none" stroke="#f2dfcf"><path stroke-width="1.6" d="M40 520C300-60 1300-60 1560 520M75 520C322-20 1278-20 1525 520"/><path stroke-width="1" d="M75 520L55 489L104 464L88 432L138 412L126 379L177 365L169 330L220 321L217 285L267 282L268 245L318 247L322 210L371 216L380 179L427 189L440 152L486 166L502 130L546 148L567 112L608 133L632 99L672 123L699 90L736 117L766 86L800 115L834 86L864 117L901 90L928 123L968 99L992 133L1033 112L1054 148L1098 130L1114 166L1160 152L1173 189L1220 179L1229 216L1278 210L1282 247L1332 245L1333 282L1383 285L1380 321L1431 330L1423 365L1474 379L1462 412L1512 432L1496 464L1545 489L1525 520"/></g></svg>';
//#nova
  MO.nova = (function () {   // 둥글게 꺾인 별 모서리를 따라 겹치는 무지개 빛 줄
    var l = function (d, x, y, a) { return '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ')">' + rep(8, function (i) { return '<path opacity="' + (1 - i * .09).toFixed(2) + '" transform="translate(0 ' + (i * -17) + ')" stroke-width="' + (3 - i * .2).toFixed(1) + '" d="' + d + '"/>'; }) + '</g>'; }, c = 'M-150 74L-12-12Q0-20 12-12L150 74';
    return mot('<defs><linearGradient id="cxr"><stop stop-color="#19e0ff"/><stop offset=".35" stop-color="#ff1fb4"/><stop offset=".55" stop-color="#ffe14a"/><stop offset=".75" stop-color="#19f0ff"/><stop offset="1" stop-color="#2a5bff"/></linearGradient></defs><g fill="none" stroke="url(#cxr)">' + l(c, 100, 330, 78) + l(c, 1500, 90, -102) + '</g>');
  })();
