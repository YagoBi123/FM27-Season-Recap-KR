/* Yagobi • A1 다크 이적 포스터. Lazy, local assets only. No game writes.
   API: render(d, row, history, scale, format, reaction), renderGroup(d, list, scale, format, today).
   Settings remain under yagobi.poster. Legacy three-line preferences migrate on read. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var KEY = 'yagobi.poster', W = 310, H = 466, SC = 3.5;
  var FONT = 'YgLatin,"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';
  var TFONT = 'Impact,"Arial Narrow","Bahnschrift",sans-serif', HEAVY = '"Arial Black","Segoe UI Black",' + FONT;
  var PATS = [['classic', '① 홈 클래식'], ['pin', '② 핀스트라이프'], ['away', '③ 원정 흰색'], ['yoke', '④ 어깨 띠'], ['fade', '⑤ 그라데이션'], ['stripes', '⑥ 세로 줄무늬'], ['hoops', '⑦ 가로 줄'], ['sash', '⑧ 사선 띠'], ['halves', '⑨ 반반'], ['plain', '⑩ 단색']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cfg() { var c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { } return { img: c.img === 'shirt' ? 'shirt' : 'face', kit: c.kit === 'away' ? 'away' : 'home', pat: PATS.some(function (p) { return p[0] === c.pat; }) ? c.pat : 'classic', fans: c.fans === '0' ? '0' : '2', mild: !!c.mild }; }
  function setCfg(k, v) { var c = cfg(); c[k] = v; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } }

  // ── colours ──
  function rgb(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return [30, 58, 177]; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lum(c) { return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255; }
  // Preserve the team's kit colours, darkening only the poster inks for white lettering.
  function palette(d) {
    var shirt = rgb(d && d.color), c = lum(shirt) > .86 ? [36, 43, 56] : shirt;
    var rel = c.map(function (v) { v /= 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    var l = .2126 * rel[0] + .7152 * rel[1] + .0722 * rel[2];
    if (l > .155) c = c.map(function (v) { return v * Math.pow(.155 / l, .47); });
    return { c: c, shirt: hex(shirt), shirtL: lum(shirt) };
  }

  // Hold decoded faces and fallback shirts, never full-size poster copies.
  var IMG = new Map(), MASK = new WeakMap();
  function load(src) {
    if (IMG.has(src)) return IMG.get(src);
    var job = new Promise(function (ok) {
      var img = new Image();
      img.onload = function () { ok(img.naturalWidth ? img : null); };
      img.onerror = function () { ok(null); };
      img.src = src;
    });
    if (IMG.size >= 48) IMG.delete(IMG.keys().next().value);
    IMG.set(src, job);
    job.then(function (img) { if (!img && IMG.get(src) === job) IMG.delete(src); });
    return job;
  }
  function portrait(img) {
    if (!img) return null;
    if (MASK.has(img)) return MASK.get(img);
    // Only an opaque photo needs the old soft mask. Check once per decoded source.
    var c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = c.height = 4;
    x.drawImage(img, 0, 0, 4, 4);
    var data = x.getImageData(0, 0, 4, 4).data;
    if ([3, 15, 51, 63].some(function (k) { return data[k] < 220; })) { MASK.set(img, img); return img; }
    var k = Math.min(1, 540 / Math.max(img.naturalHeight, img.naturalWidth));
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    x.drawImage(img, 0, 0, c.width, c.height);
    x.scale(c.width, c.height); x.globalCompositeOperation = 'destination-in';
    var g = x.createRadialGradient(.5, .46, .27, .5, .46, .5);
    g.addColorStop(0, '#000'); g.addColorStop(1, 'transparent'); x.fillStyle = g; x.fillRect(0, 0, 1, 1);
    MASK.set(img, c); return c;
  }
  function crestFor(d) {
    return d.hasCrest === false ? Promise.resolve(null) : load('/img/crest?v=' + encodeURIComponent(d.club || ''));
  }
  function playerImage(r, pal, c, num, small) {
    var photo = c.img === 'face' && r.id != null ? load('/img/face/' + encodeURIComponent(r.id)) : Promise.resolve(null);
    return photo.then(function (img) {
      if (img) return { img: portrait(img), kit: false };
      var name = small ? '' : lastName(r.n);
      return svgImg(shirtSvg(shirtOpts(pal, name, num, c))).then(function (shirt) { return { img: shirt, kit: true }; });
    });
  }

  // ── the back of the shirt (SVG, the same drawing as the SHIRT2 시안) ──
  function shirtSvg(o) {
    var P = 'M70 18 Q100 30 130 18 L172 34 Q186 40 192 54 L214 112 Q216 120 208 124 L178 136 Q170 139 167 131 L160 112 L160 270 Q160 280 150 281 L50 281 Q40 280 40 270 L40 112 L33 131 Q30 139 22 136 L-8 124 Q-16 120 -14 112 L8 54 Q14 40 28 34 Z';
    var c1 = o.c1, c2 = o.c2, pat = '', extra = '', panel = '';
    if (o.pat === 'stripes') pat = '<pattern id="p" width="36" height="10" patternUnits="userSpaceOnUse"><rect width="18" height="10" fill="' + c1 + '"/><rect x="18" width="18" height="10" fill="' + c2 + '"/></pattern>';
    if (o.pat === 'pin') pat = '<pattern id="p" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="' + c1 + '"/><rect x="6" width="2" height="10" fill="' + c2 + '" opacity=".35"/></pattern>';
    if (o.pat === 'hoops') pat = '<pattern id="p" width="10" height="40" patternUnits="userSpaceOnUse"><rect width="10" height="20" fill="' + c1 + '"/><rect y="20" width="10" height="20" fill="' + c2 + '"/></pattern>';
    if (o.pat === 'sash') extra = '<path d="M10 40 L60 40 L190 281 L140 281 Z" fill="' + c2 + '" clip-path="url(#c)"/>';
    if (o.pat === 'halves') extra = '<rect x="100" y="0" width="140" height="290" fill="' + c2 + '" clip-path="url(#c)"/>';
    if (o.pat === 'yoke') extra = '<path d="M-20 30 L220 30 L220 56 Q100 70 -20 56 Z" fill="' + c2 + '" clip-path="url(#c)"/>';
    if (o.pat === 'fade') extra = '<rect x="-20" y="150" width="240" height="140" fill="url(#gf)" clip-path="url(#c)"/>';
    if (o.panel) panel = '<rect x="58" y="' + o.panel + '" width="84" height="104" rx="6" fill="' + o.panelC + '" clip-path="url(#c)"/>';
    var fill = pat ? 'url(#p)' : c1, txt = o.txt, out = o.out, trim = o.trim, ny = o.panel ? o.panel + 22 : 84, my = o.panel ? o.panel + 92 : 178;
    var nm = String(o.name || '').toUpperCase().replace(/[&<>]/g, ''), fs = 20; if (nm.length > 9) nm = nm.slice(0, 8) + '…';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 0 240 290" width="480" height="580"><defs>' + pat
      + '<clipPath id="c"><path d="' + P + '"/></clipPath>'
      + '<linearGradient id="sh" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".18" stop-color="#000" stop-opacity=".05"/><stop offset=".5" stop-color="#fff" stop-opacity=".10"/><stop offset=".82" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>'
      + '<linearGradient id="vs" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>'
      + '<linearGradient id="gf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + c2 + '" stop-opacity="0"/><stop offset="1" stop-color="' + c2 + '" stop-opacity=".9"/></linearGradient>'
      + '<pattern id="m" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".7" fill="#000" opacity=".18"/></pattern>'
      + '<filter id="b"><feGaussianBlur stdDeviation="4"/></filter></defs>'
      + '<path d="' + P + '" fill="' + fill + '"/>' + extra + panel
      + '<rect x="-20" y="0" width="240" height="290" fill="url(#m)" clip-path="url(#c)"/>'
      + '<g clip-path="url(#c)" filter="url(#b)" opacity=".55"><path d="M62 120 Q70 190 60 270" stroke="#000" stroke-width="7" fill="none" opacity=".35"/><path d="M140 125 Q132 200 142 275" stroke="#000" stroke-width="7" fill="none" opacity=".3"/><path d="M100 230 Q120 250 150 245" stroke="#fff" stroke-width="5" fill="none" opacity=".25"/><path d="M45 60 Q60 80 52 110" stroke="#fff" stroke-width="5" fill="none" opacity=".3"/></g>'
      + '<path d="' + P + '" fill="url(#sh)"/><path d="' + P + '" fill="url(#vs)"/>'
      + '<path d="M70 18 Q100 30 130 18 Q100 40 70 18 Z" fill="' + trim + '"/><path d="M68 17 Q100 36 132 17" stroke="' + trim + '" stroke-width="5" fill="none"/>'
      + '<path d="M-10 118 L20 131" stroke="' + trim + '" stroke-width="5"/><path d="M180 131 L210 118" stroke="' + trim + '" stroke-width="5"/>'
      + '<text x="100" y="' + ny + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="' + fs + '" letter-spacing="1" fill="' + txt + '" stroke="' + out + '" stroke-width=".8" paint-order="stroke">' + nm + '</text>'
      + '<g transform="translate(100 ' + my + ') scale(.78 1)"><text x="0" y="0" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="86" fill="' + txt + '" stroke="' + (o.numOut || out) + '" stroke-width="' + (o.numOutW || 3) + '" paint-order="stroke" letter-spacing="-3">' + esc(o.num || '') + '</text></g></svg>';
  }
  function shirtOpts(pal, name, num, c) {
    var B = pal.shirt, L = pal.shirtL, ink = L > 0.6 ? '#111827' : '#ffffff', alt = L > 0.6 ? '#111827' : '#ffffff';
    var o = { c1: B, c2: alt, trim: alt, txt: ink, out: L > 0.6 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.35)', name: name, num: num, pat: '' };
    if (c.kit === 'away' || c.pat === 'away') { o.c1 = L > 0.86 ? '#111827' : '#f8fafc'; o.c2 = B; o.trim = B; o.txt = L > 0.86 ? '#ffffff' : B; o.out = 'rgba(255,255,255,.55)'; if (c.pat === 'away') return o; }
    var p = c.pat;
    if (p === 'pin') { o.pat = 'pin'; o.numOut = 'rgba(0,0,0,.55)'; o.numOutW = 5; }
    else if (p === 'yoke') { o.pat = 'yoke'; o.c1 = '#0b1020'; o.c2 = '#d4af37'; o.trim = '#d4af37'; o.txt = '#d4af37'; o.out = '#000'; }
    else if (p === 'fade') { o.pat = 'fade'; o.c2 = hex(mix(rgb(o.c1), [255, 255, 255], 0.45)); }
    else if (p === 'stripes' || p === 'hoops') { o.pat = p; o.c2 = o.c1 === '#f8fafc' ? B : '#ffffff'; o.panel = p === 'stripes' ? 62 : 0; o.panelC = '#ffffff'; o.txt = p === 'stripes' ? '#111827' : o.txt; o.out = p === 'stripes' ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.55)'; o.numOutW = 5; o.numOut = p === 'hoops' ? 'rgba(0,0,0,.55)' : o.out; if (p === 'stripes') o.panel = 62; else o.panel = 0; }
    else if (p === 'sash') { o.pat = 'sash'; o.c1 = c.kit === 'away' ? o.c1 : '#ffffff'; o.c2 = B; o.txt = B; o.trim = B; o.out = 'rgba(255,255,255,.7)'; o.numOutW = 5; }
    else if (p === 'halves') { o.pat = 'halves'; o.c2 = '#111827'; o.txt = '#ffffff'; o.out = 'rgba(0,0,0,.6)'; o.numOutW = 5; o.numOut = 'rgba(0,0,0,.6)'; }
    else if (p === 'plain') { o.trim = o.c1; }
    if (!o.panel) delete o.panel;
    return o;
  }
  function svgImg(svg) { return load('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)); }

  // Amounts stay in game units until the last step. A historic row may only carry a won string.
  function isFree(r) { return r.free === true || (r.free == null && /^(자유 방출|자유 이적)$/.test(r.fee)); }
  function knownFee(r) { return isFree(r) || (r.feeKnown !== false && (r.amt > 0 || r.feeWon > 0)); }
  function rateOf(d) {
    try { var lg = window.YG_LG(); return lg.moneyRate && lg.moneyRate(d) || 0; } catch (e) { return 0; }
  }
  function wonText(a, fan) {
    a = Math.round(a);
    if (a >= 1e8 && fan) return Math.round(a / 1e8).toLocaleString('ko-KR') + '억';
    if (a >= 1e8) {
      var units = Math.round(a / 1e7), tail = units % 10;
      return Math.floor(units / 10).toLocaleString('ko-KR') + '억' + (tail ? ' ' + tail + '천만' : '') + ' 원';
    }
    if (a >= 1e4) {
      var man = Math.round(a / 1e4);
      return (man === 10000 ? '1억' : man.toLocaleString('ko-KR') + '만') + (fan ? '' : ' 원');
    }
    return a.toLocaleString('ko-KR') + '원';
  }
  function moneyText(d, raw, amountWon, rate, fan) {
    if (amountWon > 0) return wonText(amountWon, fan);
    if (raw > 0 && rate) return wonText(raw * rate, fan);
    if (amountWon > 0 || rate) return wonText(amountWon, fan);
    if (!(raw > 0)) return '£0';
    if (raw < 1000) return '£' + Math.round(raw).toLocaleString('en-GB');
    try { return window.YG_LG().moneyRaw(d, raw); } catch (e) { return '£' + Math.round(raw).toLocaleString('en-GB'); }
  }
  function feeText(d, r, fan) {
    if ((r.loan || r.t === 'loan') && (!knownFee(r) || isFree(r))) return '임대';
    if (isFree(r)) return r.t === 'in' ? '자유 이적' : '자유 방출';
    if (!knownFee(r)) return r.loan || r.t === 'loan' ? '임대' : '금액 모름';
    var txt = moneyText(d, +r.amt || 0, +r.feeWon || 0, rateOf(d), fan);
    return !fan && r.compensation ? '보상금 ' + txt : txt;
  }
  function totals(d, items) {
    var rate = rateOf(d), won = rate > 0 || items.some(function (r) { return r.feeWon > 0; });
    var paid = 0, got = 0, excluded = 0, seen = new Set();
    items.forEach(function (r) {
      var key = [r.t, r.id != null ? r.id : r.k || r.n, r.date, r.from || r.to || ''].join('|');
      if (seen.has(key)) return;
      seen.add(key);
      if (isFree(r) || ((r.loan || r.t === 'loan') && !(r.amt > 0 || r.feeWon > 0))) return;
      // Sum in a single unit. When the rate is unavailable do not silently add pounds to won.
      var a = rate ? (+r.amt || +r.feeWon / rate) : won ? +r.feeWon : +r.amt;
      if (!knownFee(r) || !Number.isFinite(a) || !(a > 0)) { excluded++; return; }
      if (r.t === 'in') paid += a; else got += a;
    });
    var fmt = function (v) { return won ? wonText(v * (rate || 1)) : moneyText(d, v, 0, 0); };
    return [fmt(paid), fmt(got), paid >= got ? '순지출' : '순수입', fmt(Math.abs(paid - got)), excluded];
  }

  function ymd(s) {
    var m = /^(\d{4})[-.](\d{1,2})[-.](\d{1,2})/.exec(String(s || ''));
    return m ? m[1] + '.' + (+m[2]) + '.' + (+m[3]) : '';
  }
  // The days the moves were completed, not the day the window opened.
  function sureDays(items) {
    var L = items.map(function (r) { return ymd(r.date); }).filter(Boolean).map(function (s) { return s.split('.').map(Number); })
      .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || a[2] - b[2]; });
    if (!L.length) return '확정일 모름';
    var a = L[0], b = L[L.length - 1], md = function (x) { return x[1] + '월 ' + x[2] + '일'; };
    return a[0] + '년 ' + md(a) + (a.join() === b.join() ? '' : ' ~ ' + (a[0] === b[0] ? '' : b[0] + '년 ') + md(b)) + ' 확정';
  }
  function moveDate(r) {
    var dt = ymd(r.date).split('.');
    return dt.length === 3 ? dt[1] + '월 ' + dt[2] + '일 ' + (r.t === 'in' ? '합류' : r.t === 'loan' ? '임대' : '이적') : '일정 미정';
  }
  function shirtNo(d, r) {
    var n = r.number, p;
    if (n == null && r.id != null) {
      p = (d.squad || []).find(function (a) { return !a.loanedOut && a.id != null && String(a.id) === String(r.id); });
      n = p && p.number;
    }
    return /^\d{1,2}$/.test(n) && +n > 0 ? String(+n) : '';
  }

  // Fan reactions are assigned to the complete batch before any filtering or paging.
  var VOICES = ['홈 서포터', '시즌권자', '원정석', '골대 뒤', '전술 노트', '북쪽 관중', '응원단', '동쪽 관중', '유니폼 팬', '직관파'];
  function seed(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function lastName(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }

  function sitOf(d, r, all) {
    var age = +r.ag || 0, paid = !isFree(r) && knownFee(r) && (r.amt > 0 || r.feeWon > 0);
    if (r.t === 'loan') return 'loanout';
    if (r.t === 'out') {
      // r.now belongs to the NEW club. Only confirmed appearances for us count here.
      if (r.legend || (r.us && r.us.apps >= 150)) return 'legend';
      if (isFree(r)) return age >= 31 ? 'vetfree' : 'free_out';
      if (!paid) return 'sale';
      if (r.tone === 'bad') return 'badsale';
      if (r.tone === 'good') return 'goodsale';
      return age > 0 && age <= 21 ? 'kidsale' : 'sale';
    }
    var apps = r.now && r.now.a;
    if (apps >= 10 && /^[SA]$/.test(r.gr)) return 'hit';
    if (apps >= 10 && r.gr === 'D') return 'flop';
    if (r.loan) return 'loanin';
    if (isFree(r)) return 'free';
    if (paid && r.amt > 0) {
      var top = 0, count = 0;
      (all || []).forEach(function (x) {
        if (x.t !== 'in' || x.loan || isFree(x) || !knownFee(x) || !(x.amt > 0)) return;
        count++;
        if (x !== r && (!r.k || x.k !== r.k)) top = Math.max(top, x.amt);
      });
      if (count >= 3 && r.amt > top) return 'record';
    }
    var mo = +String(r.date || '').slice(5, 7), dy = +String(r.date || '').slice(8, 10);
    if ((mo === 8 && dy >= 28) || (mo === 9 && dy <= 2) || (mo === 1 && dy >= 29) || (mo === 2 && dy <= 2)) return 'deadline';
    if (paid && r.snap && r.snap.bud >= 35) return 'pricey';
    return age > 0 && age <= 20 ? 'kid' : age >= 31 ? 'vet' : 'normal';
  }

  // [approval %, support, concern, preferred support count, preferred concern count].
  // Each special situation inherits the full fallback pool for its direction.
  function pool(good, yes, no, base) {
    var a = yes.split('|'), b = no.split('|');
    return [good, a.concat(base ? base[1] : []), b.concat(base ? base[2] : []), a.length, b.length];
  }
  var IN_LINES = pool(70,
    '첫 홈 경기부터 보러 갈게|우리 유니폼 잘 어울리겠다|이제 선발 경쟁 볼만하겠네|응원가부터 정하자|첫 경기 벌써 기다려진다|우리 팀에 온 걸 환영해|어디에 쓸지 기대된다|전술에 잘 맞을 것 같아|유니폼에 이름 새겨야지|직관 갈 이유가 하나 늘었네|{n}, 어서 와|이런 영입 기다렸어|첫 훈련 영상도 챙겨 봐야지|잘 적응했으면 좋겠다',
    '첫 경기는 일단 지켜볼래|적응할 시간은 줘야지|누가 벤치로 가려나|선발로 바로 쓸 수 있을까|감독이 어떻게 쓸지 궁금해|뛰는 거 보고 판단할게|우리 전술에 맞을까|다른 자리도 챙겨야 할 텐데|훈련부터 잘 따라가야지|팀에 녹아드는 게 먼저야|기대는 조금만 할래|기회는 충분히 주겠지');
  var OUT_LINES = pool(62,
    '어디서 뛰든 응원할게|앞으로도 좋은 소식 들려줘|다음에 만나면 박수 쳐 줄게|잘 지내고 다치지 마|새 출발 응원한다|다음 경기 꼭 챙겨 볼게|언젠가 다시 보자|건강하게 오래 뛰자|그동안 고마웠어|다음엔 웃으면서 만나자|{n}, 잘 가|우리 팀에 와 줘서 고마워|새 팀에서도 잘해 줘|종종 소식 전해 줘',
    '한 시즌 더 보고 싶었어|이렇게 보내려니 아쉽네|작별은 매번 어렵다|홈에서 인사하고 가지|조금만 더 같이 뛰지|막상 떠나니 허전하다|다른 유니폼은 낯설겠네|헤어질 때가 벌써 왔네|떠난다니 실감이 안 나|끝까지 남아 주길 바랐어|마지막 인사라도 하고 싶다|다음 명단 보면 허전하겠네');
  var LINES = {
    normal: IN_LINES, sale: OUT_LINES,
    record: pool(64, '제대로 힘을 실어 줬네|이왕 데려왔으니 믿어 보자|큰맘 먹은 보람 있길|구단도 이번엔 작정했네',
      '이적료만큼 해 줘야 할 텐데|기대가 커서 더 걱정이야|다음 영입 예산은 남았나|몸값 얘긴 한동안 나오겠다', IN_LINES),
    pricey: pool(55, '쓸 때는 제대로 써야지|이 정도 투자는 반갑네|이왕 쓴 돈 잘해 주길|과감한 선택 마음에 든다',
      '한 명한테 너무 쓴 거 아냐|다른 자리 채울 돈은 남았나|값이 좀 세긴 하네|주급까지 생각하면 부담돼', IN_LINES),
    deadline: pool(58, '지금이라도 와서 다행이야|늦게 온 만큼 더 반갑네|소식 기다린 보람 있네|막판까지 지켜보길 잘했다',
      '조금만 더 일찍 오지|호흡 맞출 시간은 있을까|서두른 건 아닌지 걱정돼|합을 빨리 맞춰야 할 텐데', IN_LINES),
    kid: pool(78, '어떻게 클지 기대된다|우리 팀에서 자리 잡자|어린 선수 데려온 건 좋아|천천히 키워 보자',
      '급하게 키우진 말자|벤치에만 앉히진 않겠지|실수해도 좀 기다려 주자|당장 주전은 무리 아닐까', IN_LINES),
    vet: pool(52, '이런 경험이 필요했어|큰 경기에서 힘이 되겠다|후배들이 많이 배우겠네|노련한 선수라 든든해',
      '빡빡한 일정이 걱정이야|체력 안배 잘해 줘야지|다음 시즌까지 뛸 수 있을까|무리해서 쓰진 말자', IN_LINES),
    free: pool(80, '이적료 없이 잘 데려왔네|자유 이적이라 더 반갑다|아낀 돈으로 또 영입하자|이적료 안 든 건 마음에 들어',
      '계약금은 얼마나 줬을까|주급이 좀 걱정되네|이적료만 보고 좋아하긴 일러|결국 뛰는 게 중요하지', IN_LINES),
    loanin: pool(66, '임대라도 와 줘서 고마워|짧아도 좋은 기억 남기자|임대로 먼저 보는 것도 좋아|있는 동안 잘 부탁해',
      '잘하면 더 아쉽겠네|정들면 또 보내야 하잖아|다음엔 완전 영입도 되나|임대 끝나면 또 구해야겠네', IN_LINES),
    hit: pool(92, '데려오길 진짜 잘했어|믿고 본 보람이 있네|우리 전술에 딱 맞네|이 맛에 영입 소식 기다리지|이제는 없으면 허전해|스카우트 칭찬 좀 해 주자|다음 경기에도 부탁해|{n}, 계속 이렇게만 해 줘|요즘 보는 맛이 나|이대로 쭉 가자|이젠 믿고 맡길 수 있겠네|다음 경기도 기대된다|더 잘할 것 같아',
      '다른 팀에서 눈독 들이겠네|잘할 때 너무 무리시키지 마|다음 시즌에도 볼 수 있을까|다치지만 않았으면 좋겠다|쉬어 갈 때도 있어야지|상대 견제도 심해지겠다|이제 기대치가 너무 높아졌어|계속 이 정도면 좋겠는데|너무 기대해도 되나|지금 리듬만 안 깨졌으면|체력 관리 잘해 줘야지|이럴 때 부상 조심해야 해'),
    flop: pool(18, '반등할 수 있다고 봐|한 번만 더 믿어 보자|아직 포기하긴 일러|한 경기만 풀리면 될 텐데|나는 좀 더 기다려 볼래|다음 경기엔 꼭 웃자|역할을 바꿔 보면 어떨까|기회는 더 줘 봤으면|아직 기회는 있어|주눅 들지 말자|잘하는 것부터 해 보자|좋은 날도 곧 오겠지',
      '솔직히 기대에 못 미쳐|이젠 보여 줘야지|다른 선수도 써 보자|어디서부터 꼬였을까|기대했던 모습은 이게 아냐|한동안 벤치에서 쉬면 어때|이대로는 선발 힘들겠네|경기 볼 때마다 아쉽다|기다리는 것도 쉽진 않네|아직은 손발이 안 맞네|자리부터 다시 찾아보자|이대로 가도 괜찮을까'),
    loanout: pool(60, '가서 많이 뛰고 와|임대 가는 동안에도 응원할게|돌아올 때가 기대된다|경험 쌓고 다시 만나자|거기서 주전 꿰차고 와|다치지 말고 잘 다녀와|경기 소식 기다릴게|이번 임대가 기회가 되길|적응 잘하고 돌아와|꾸준히 뛰고 오면 좋겠다|임대 경기 챙겨 봐야겠네|성장해서 돌아오길',
      '우리 팀에서도 써 보지|거기선 자주 뛸 수 있을까|적응하자마자 끝날까 봐|임대 기간이 좀 걱정돼|돌아오면 자리가 있을까|가서도 기회는 줘야 할 텐데|다른 팀에 맡겨도 괜찮을까|직접 키웠으면 좋았을 텐데|여기서 뛰는 걸 보고 싶었어|중간에 불러올 수는 있나|경기 감각 잃지만 않길|기회가 없다면 일찍 돌아와'),
    goodsale: pool(82, '이 값이면 괜찮은 거래네|좋은 조건에 보낸 것 같아|받은 돈 잘 써 보자|구단 선택 이해돼',
      '값을 떠나 보내기 아쉽다|다음 영입이 더 중요해|이젠 누가 그 자리에 설까|이적료보다 빈자리가 걱정돼', OUT_LINES),
    badsale: pool(22, '선수한텐 기회일 수 있지|그 돈이라도 잘 쓰자|다른 곳에서 꽃피우길|좋은 기억만 챙겨 갈게',
      '그 값에 꼭 보내야 했나|조금 더 받을 수 있었잖아|이적료가 너무 아쉽다|좀 더 기다려 보지', OUT_LINES),
    kidsale: pool(35, '다음 팀에선 주전 잡자|더 크게 자라길 바랄게|앞날이 긴 만큼 응원할게|더 자라서 다시 만나자',
      '벌써 보내긴 이른 것 같아|조금 더 키워 보지|몇 년 뒤가 더 궁금했는데|우리 팀에서 클 줄 알았어', OUT_LINES),
    free_out: pool(55, '새 팀에서는 맘껏 뛰어라|다음 팀에서 자리 잡길|새 유니폼 입고도 잘해라|좋은 기회 꼭 잡아|앞으로도 경기 챙겨 볼게|앞으로 더 자주 뛰길|새 출발 잘 풀리길|좋은 곳에서 다시 만나자',
      '재계약은 어려웠을까|이적료 없이 보내기 아깝네|계약 한 번 더 해 보지|한 번만 더 기회 주지|그냥 보내긴 아까운데|조금 더 지켜보고 싶었어|이대로 끝이라니 아쉽다|다시 볼 수는 있을까', OUT_LINES),
    vetfree: pool(70, '그동안 정말 수고했어|오래오래 그라운드에서 보자|다음 도전도 응원한다|나중에 코치로 또 보자',
      '딱 한 해만 더 함께하지|그 경험이 아쉬울 때가 올걸|여기서 은퇴했으면 했는데|후배들이 더 배웠으면 했어', OUT_LINES),
    legend: pool(96, '오래 함께해 줘서 고마워|두고두고 얘기할 선수야|넌 우리한테 늘 전설이야|언젠가 꼭 다시 돌아와',
      '이런 날이 안 오길 바랐어|아직 작별할 준비가 안 됐어|빈자리가 너무 크다|어떻게 널 보내냐', OUT_LINES)
  };
  var MILD = {
    '한 명한테 너무 쓴 거 아냐': '예산이 조금 걱정되네', '그 값에 꼭 보내야 했나': '조금 더 받았다면 좋았겠어',
    '조금 더 받을 수 있었잖아': '다음 거래는 더 잘해 보자', '솔직히 기대에 못 미쳐': '아직은 조금 아쉽네',
    '이젠 보여 줘야지': '잘 풀리는 날이 올 거야', '이대로는 선발 힘들겠네': '선발 경쟁이 쉽진 않겠네',
    '기대했던 모습은 이게 아냐': '다음 경기를 기다려 볼게', '어떻게 널 보내냐': '많이 그리울 거야',
    '이적료 없이 보내기 아깝네': '조금 아쉬운 이별이네', '{f}이면 부담 좀 되겠다': '{f}, 기대도 크겠네',
    '이적료 {f}, 좀 세네': '이적료 {f}, 기대할게'
  };

  // All layouts reserve at least this much room for a full, untruncated comment.
  var fanCtx, fanWidths = new Map();
  function fanFits(text) {
    if (!text || text.length > 40) return false;
    if (!fanWidths.has(text)) {
      if (!fanCtx) {
        var canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
        fanCtx = canvas.getContext('2d'); fanCtx.font = '500 14px ' + FONT;
      }
      if (fanWidths.size >= 384) fanWidths.clear();
      fanWidths.set(text, fanCtx.measureText(text).width <= 196);
    }
    return fanWidths.get(text);
  }
  function assignReactions(d, items, all, c) {
    var used = new Set(), bodies = new Set(), result = new Array(items.length);
    var entries = items.map(function (r, i) {
      var key = [d && d.club, d && d.gameDate, r.t, r.id, r.date, r.from, r.to, r.k, r.n].join('|');
      return { key: key, row: r, index: i };
    }).sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    entries.forEach(function (entry) {
      var r = entry.row, sit = sitOf(d, r, all), L = LINES[sit], s = seed(entry.key + '|' + sit);
      var good = Math.min(96, Math.max(4, L[0] + (seed((r.k || entry.key) + '|' + sit) % 7) - 3));
      var lines = [], positive = [], negative = [], us = r.us || {};
      var vars = { n: lastName(r.n), c: r.t === 'in' ? r.from : r.to, a: us.apps, y: us.seasons };
      if (!c || c.fans !== '0') {
        if (r.t === 'out') {
          if (us.seasons >= 2) positive.push('{y}시즌 동안 고마웠어');
          if (us.goals >= 1 && us.apps >= 1) positive.push('네 첫 골 아직도 생각나');
          if (r.to && r.to !== '?') positive.push('{c}에서도 응원할게');
          if (us.apps > 0 && us.apps <= 5) negative.push('{a}경기로는 좀 아쉽지');
          if (us.apps >= 96 && us.apps < 100) negative.push('100경기 채우고 가지');
          if (r.pos === 'CB' && r.ag > 0 && r.ag <= 21) negative.push('센터백은 좀 더 기다려 주지');
        } else if (r.t === 'in' && !r.loan && !isFree(r) && knownFee(r) && (r.amt > 0 || r.feeWon > 0) && sit !== 'hit') {
          vars.f = feeText(d, r, true);
          if (vars.f && !/[?]/.test(vars.f)) negative.push(/[억만원]$/.test(vars.f) ? '{f}이면 부담 좀 되겠다' : '이적료 {f}, 좀 세네');
        }
        choose(1, positive, s >>> 3, '#6ae4bc');
        choose(2, negative, s >>> 9, '#ff9094');
      }
      function choose(side, personal, start, color) {
        var choices = L[side], first = L[side + 2];
        // Rotate within each tier, not across tiers. Unused generic lines are the last resort.
        if (take(personal, 0, personal.length) || take(choices, 0, first)) return;
        take(choices, first, choices.length - first);
        function take(pool, from, count) {
          for (var j = 0; j < count; j++) {
            var tpl = pool[from + (start + j) % count];
            if (used.has(tpl) || (tpl.indexOf('{n}') !== -1 && !vars.n)) continue;
            var line = c && c.mild && MILD[tpl] || tpl;
            line = line.replace(/\{([ncfay])\}/g, function (m, k) { return vars[k]; }).replace(/\s+/g, ' ').trim();
            var key = line.normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]/gu, '');
            if (!key || bodies.has(key) || !fanFits(line)) continue;
            used.add(tpl); bodies.add(key);
            lines.push([color, VOICES[(s + (side - 1) * 3) % VOICES.length], line]);
            return true;
          }
        }
      }
      if (good < 50) lines.reverse();
      result[entry.index] = { good: good, lines: lines, sit: sit };
    });
    return result;
  }
  function reactions(d, r, all, c) { return assignReactions(d, [r], all, c)[0]; }
  function titleOf(r, sit) {
    if (r.t === 'in') return 'HERE WE GO';
    if (r.t === 'loan') return 'SEE YOU SOON';
    if (sit === 'legend') return 'LEGEND';
    if (sit === 'vetfree') return 'GOOD LUCK';
    return isFree(r) ? 'FAREWELL' : 'THANK YOU';
  }

  // Layout is in logical pixels. Only the last scale step knows the export dimensions.
  var SIZES = { base: [1085, 1631], port: [1080, 1350], square: [1080, 1080], wide: [1280, 720], compact: [1085, 812] };
  var WHITE = '#fff', DARK = '#101218', MUTED = '#c2c6d0', GOLD = '#ffdc8c', YES = '#6ae4bc', NO = '#ff9094';
  function dims(format) { return Object.prototype.hasOwnProperty.call(SIZES, format) ? SIZES[format] : SIZES.base; }
  function makeCanvas(sc, format) {
    var size = dims(format), w = format === 'wide' ? 640 : W, h = w * size[1] / size[0];
    var c = document.createElement('canvas'), full = !sc || sc === SC;
    c.width = full ? size[0] : Math.round(sc * w); c.height = full ? size[1] : Math.round(sc * h);
    var x = c.getContext('2d');
    x.scale(c.width / w, c.height / h);
    return { c: c, x: x, w: w, h: h };
  }
  function finish(cv) {
    var shop = Y.mods.shop10;
    if (shop && shop.finish) {
      try { shop.finish(cv.x, cv.w, cv.h, FONT); } catch (err) { if (Y.modDiag) Y.modDiag('shop10', err); }
    }
    return cv.c;
  }
  function rect(x, a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
  function text(x, s, a, b, size, color, max, align, family, weight) {
    x.font = (weight || 700) + ' ' + size + 'px ' + (family || FONT);
    x.textAlign = align || 'left'; x.fillStyle = color || WHITE;
    x.fillText(s, a, b, max || 1000);
  }
  function bg(x, pal, w, h) {
    var g = x.createLinearGradient(0, 0, w * .9, h * .43), c = pal.c;
    var mid = hex(c), low = hex(mix(c, [30, 0, 20], .25)), soft = hex(mix(c, [42, 0, 15], .10));
    g.addColorStop(0, low); g.addColorStop(.21, soft); g.addColorStop(.21, mid);
    g.addColorStop(.28, mid); g.addColorStop(.28, soft); g.addColorStop(.67, mid);
    g.addColorStop(.67, low); g.addColorStop(.865, low); g.addColorStop(.865, mid); g.addColorStop(1, low);
    rect(x, 0, 0, w, h, g);
  }
  function drawCrest(x, crest, cx, y, side) {
    if (!crest || !side) return;
    var k = side / Math.max(crest.naturalWidth, crest.naturalHeight), w = crest.naturalWidth * k, h = crest.naturalHeight * k;
    x.globalAlpha = .07; x.drawImage(crest, cx - w / 2, y, w, h); x.globalAlpha = 1;
  }
  function drawFace(x, media, cx, y, w, h) {
    var img = media.img; if (!img) return;
    var k = Math.min(w / img.width, h / img.height);
    x.drawImage(img, cx - img.width * k / 2, y, img.width * k, img.height * k);
  }
  function drawFade(x, w, bottom, height) {
    var g = x.createLinearGradient(0, bottom - height, 0, bottom);
    g.addColorStop(0, 'rgba(29,0,8,0)'); g.addColorStop(.55, 'rgba(32,2,12,.80)'); g.addColorStop(1, DARK);
    rect(x, 0, bottom - height, w, height, g);
  }
  function drawTitle(x, title, cx, base, width, size, straight) {
    x.save(); x.translate(cx, base);
    if (!straight) x.rotate(-.042);
    x.transform(1, 0, -.175, 1, 0, 0);
    x.font = '400 ' + size + 'px ' + TFONT; x.textAlign = 'center'; x.fillStyle = WHITE;
    x.scale(width / Math.max(1, x.measureText(title).width), 1); x.fillText(title, 0, 0); x.restore();
  }
  function drawTag(x, inbound, y) {
    x.save(); x.translate(15, y); x.transform(1, 0, -.14, 1, 0, 0);
    text(x, inbound ? 'YAGOBI  속보' : 'YAGOBI', 0, 0, 14, WHITE, 112, 'left', HEAVY, 900); x.restore();
  }
  function drawChip(x, p) { text(x, p.date, 295, 25, 14, WHITE, 152, 'right'); }
  function statNum(v) { return v != null && v !== '' && Number.isFinite(+v) && +v >= 0 ? String(+v) : '—'; }
  function statsFor(r) {
    var incoming = r.t === 'in', u = (incoming ? r.prev : r.us) || {};
    var apps = statNum(u.apps), g = statNum(u.goals), a = statNum(u.assists);
    var rating = u.rating > 0 && u.rating <= 10 && u.apps > 0 ? (+u.rating).toFixed(2) : '—';
    var values = incoming ? [apps, g, a, rating] : [statNum(u.seasons), apps, g + ' / ' + a, rating];
    return {
      values: values, tags: incoming ? ['출전', '골', '도움', '평점'] : ['시즌', '출전', '골 · 도움', '평점'],
      caption: incoming ? '지난 시즌 기록' : '우리 팀 기록',
      empty: values.every(function (s) { return s === '—' || s === '— / —'; })
    };
  }
  function cardInfo(d, r, R) {
    var num = shirtNo(d, r), info = [r.pos, r.ag > 0 ? r.ag + '세' : ''].filter(Boolean).join('  ·  ');
    var incoming = r.t === 'in', path = incoming ? [r.from, d.club] : [d.club, r.to];
    return { num: num, info: info, combined: [num ? '#' + num : '', info].filter(Boolean).join('   '),
      name: String(r.n || '').toUpperCase(), route: path.filter(Boolean).join(' → '), fee: feeText(d, r, false),
      date: moveDate(r), title: titleOf(r, R.sit), stats: statsFor(r), incoming: incoming };
  }
  function drawLines(x, p, left, right, y, size) {
    x.font = '700 ' + size + 'px ' + FONT;
    var fw = Math.min((right - left) * .46, Math.ceil(x.measureText(p.fee).width) + 1);
    var rw = right - left - fw - 10, path = p.route;
    if (path.length > 14 && x.measureText(path).width > rw * 1.2) {
      path = path.split(' → ').map(function (s) { return s.length > 10 ? Array.from(s).slice(0, 9).join('') + '…' : s; }).join(' → ');
    }
    text(x, path, left, y, size, WHITE, rw);
    text(x, p.fee, right, y, size, GOLD, fw, 'right');
  }
  function drawStats(x, st, left, w, y, scale, tight) {
    var cx = left + w / 2, k = scale, gap = st.empty ? 77 : 58;
    rect(x, left + 6, y - 5, w / 2 - gap - 6, 1, '#454850');
    rect(x, cx + gap, y - 5, w / 2 - gap - 6, 1, '#454850');
    text(x, st.caption + (st.empty ? ' 없음' : ''), cx, y, 14 * k, MUTED, gap * 2 - 6, 'center');
    if (st.empty) return;
    for (var i = 0; i < 4; i++) {
      var a = left + w * (i + .5) / 4;
      text(x, st.values[i], a, y + (tight ? 21 : 37) * k, (tight ? 18 : st.values[i].length > 4 ? 21 : 24) * k, WHITE, w / 4 - 5, 'center', HEAVY, 900);
      text(x, st.tags[i], a, y + (tight ? 37 : 57) * k, 14 * k, MUTED, w / 4 - 4, 'center');
    }
  }
  function drawFans(x, R, left, y, w, k, tight) {
    var pad = 63 * k, mid = w - 2 * pad, cut = mid * R.good / 100;
    text(x, '좋아 ' + R.good + '%', left, y, 14 * k, YES, pad - 5);
    text(x, '싫어 ' + (100 - R.good) + '%', left + w, y, 14 * k, NO, pad - 5, 'right');
    rect(x, left + pad, y - 7 * k, cut - 1, 5 * k, '#4fd3a4');
    rect(x, left + pad + cut + 1, y - 7 * k, mid - cut - 1, 5 * k, '#f97381');
    R.lines.forEach(function (m, i) {
      var yy = y + (tight ? 17 + 16 * i : 26 + 22 * i) * k;
      text(x, m[1], left, yy, 14 * k, m[0], 74 * k);
      text(x, m[2], left + 82 * k, yy, 14 * k, '#f4f5f7', w - 82 * k, 'left', FONT, 500);
    });
  }
  function posterTall(cv, p, R, pal, crest, media, fans, port) {
    var x = cv.x, h = cv.h, cut = port ? 170 : 247;
    // Give the picture the space saved by an empty record or disabled fan block.
    if (!fans) cut += 55;
    if (p.stats.empty) cut += 38;
    bg(x, pal, W, cut + 1);
    drawCrest(x, crest, 162, 34, cut - 39);
    var label = p.num || p.info;
    var cx = label ? (media.kit ? 200 : 178) : 155;
    var photoTop = media.kit ? Math.max(31, Math.floor((cut - 224) / 2)) : 31;
    drawFace(x, media, cx, photoTop, label && media.kit ? 185 : 214, cut - photoTop - 4);
    drawFade(x, W, cut, port ? 76 : 102);
    rect(x, 0, cut, W, h - cut, DARK);
    drawTag(x, p.incoming, 25); drawChip(x, p);
    if (p.num) {
      x.save(); x.translate(14, port ? 78 : 103); x.transform(1, 0, -.09, 1, 0, 0);
      text(x, '#' + p.num, 0, 0, port ? 41 : 54, WHITE, 82, 'left', TFONT, 400); x.restore();
    }
    if (p.info) text(x, p.info, 15, p.num ? (port ? 102 : 127) : 69, 14, WHITE, 86);
    var width = p.title === 'LEGEND' ? 208 : p.title.length > 9 ? 275 : 254;
    drawTitle(x, p.title, 149, cut - 14, width, port ? 43 : 58);
    text(x, p.name, 155, cut + 15, 20, WHITE, 278, 'center', HEAVY, 900);
    drawLines(x, p, 15, 295, cut + 39, 14);
    drawStats(x, p.stats, 7, 296, h - (fans ? (p.stats.empty ? 111 : 150) : (p.stats.empty ? 34 : 88)), 1);
    if (fans) drawFans(x, R, 15, h - 63, 280, 1);
  }
  function posterShort(cv, p, R, pal, crest, media, fans, tight) {
    var x = cv.x, cut = tight ? 91 : 126;
    if (!fans) cut += tight ? 36 : 54;
    if (p.stats.empty) cut += tight ? 19 : 38;
    bg(x, pal, W, cut + 1);
    var top = tight ? 4 : 30, offset = Math.round((cut - (tight ? 91 : 126)) / 2);
    drawCrest(x, crest, 243, top, Math.min(cut - top, 117));
    drawFace(x, media, 244, top, 123, cut - top + 8);
    rect(x, 0, cut, W, cv.h - cut, DARK);
    if (tight) text(x, p.date, 12, 18, 14, WHITE, 170);
    else { drawTag(x, p.incoming, 25); drawChip(x, p); }
    drawTitle(x, p.title, 94, (tight ? 47 : 65) + offset, 162, tight ? 29 : 39, true);
    if (tight) {
      text(x, p.name, 12, 66 + offset, 16, WHITE, 165, 'left', HEAVY, 900);
      text(x, p.combined, 12, 84 + offset, 14, WHITE, 166);
    } else {
      text(x, p.name, 11, 91 + offset, 16, WHITE, 164, 'left', HEAVY, 900);
      text(x, p.combined, 12, 114 + offset, 14, WHITE, 170);
    }
    drawLines(x, p, 13, 297, cut + (tight ? 17 : 22), 14);
    drawStats(x, p.stats, 6, 298, cut + (tight ? 36 : 43), 1, tight);
    if (fans) drawFans(x, R, 13, cv.h - (tight ? 40 : 57), 284, 1, tight);
  }
  function posterWide(cv, p, R, pal, crest, media, fans) {
    var x = cv.x;
    rect(x, 0, 0, 640, 360, DARK);
    x.save(); x.beginPath(); x.rect(0, 0, 285, 360); x.clip();
    bg(x, pal, 285, 360); drawCrest(x, crest, 142, 42, 262);
    drawFace(x, media, 147, 38, 284, 334);
    drawFade(x, 285, 360, 135); drawTag(x, p.incoming, 27);
    drawTitle(x, p.title, 137, 325, 248, 58); x.restore();
    text(x, p.combined, 304, 36, 17, MUTED, 166);
    text(x, p.date, 622, 36, 16, WHITE, 144, 'right');
    text(x, p.name, 304, 76, 30, WHITE, 317, 'left', HEAVY, 900);
    drawLines(x, p, 304, 622, 109, 16);
    drawStats(x, p.stats, 300, 326, (fans ? 151 : 194) + (p.stats.empty ? 28 : 0), 1.14);
    if (fans) drawFans(x, R, 304, 271, 318, 1.15);
  }
  function one(d, r, all, sc, format, reaction) {
    var c = cfg(), pal = palette(d), R = reaction || reactions(d, r, all, c), p = cardInfo(d, r, R);
    var short = format === 'square' || format === 'compact', fans = c.fans !== '0';
    return Promise.all([crestFor(d), playerImage(r, pal, c, p.num, short || format === 'port')]).then(function (images) {
      var cv = makeCanvas(sc, format);
      if (format === 'wide') posterWide(cv, p, R, pal, images[0], images[1], fans);
      else if (short) posterShort(cv, p, R, pal, images[0], images[1], fans, format === 'compact');
      else posterTall(cv, p, R, pal, images[0], images[1], fans, format === 'port');
      return finish(cv);
    });
  }

  // One sheet for the chosen subset. Keep the order in the window, including departures.
  function group(d, list, sc, format, today) {
    var c = cfg(), pal = palette(d), n = list.length, many = n > 8;
    var jobs = [crestFor(d)].concat(list.map(function (r) {
      return many ? null : playerImage(r, pal, c, shirtNo(d, r), true);
    }));
    return Promise.all(jobs).then(function (assets) {
      var cv = makeCanvas(sc, format), x = cv.x, w = cv.w, h = cv.h, wide = format === 'wide';
      var top = wide ? 72 : 67, gap = n > 6 ? 2 : 4, pad = wide ? 17 : 10;
      var cols = many ? Math.ceil(n / Math.floor((h - top - pad) / 26)) : 1, rows = Math.ceil(n / cols);
      var rowH = (h - top - pad) / Math.max(1, rows), rowW = (w - 2 * pad + gap) / cols - gap;
      var count = list.filter(function (r) { return r.t === 'in'; }).length;
      rect(x, 0, 0, w, h, DARK);
      bg(x, pal, w, top - gap); drawCrest(x, assets[0], w * .53, 4, top - 12);
      text(x, d.club || 'YAGOBI', pad, 23, 15, WHITE, w * .50, 'left', FONT, 800);
      text(x, today ? [ymd(d.gameDate), '확정'].filter(Boolean).join(' ') : d.season || '', w - pad, 23, 14, WHITE, w * .40, 'right');
      drawTitle(x, 'TRANSFERS', wide ? 118 : 91, top - 12, wide ? 198 : 154, wide ? 32 : 28, true);
      text(x, '영입 ' + count + '  ·  떠남 ' + (n - count), w - pad, top - 14, 14, WHITE, w * .39, 'right');
      list.forEach(function (r, i) {
        var a = pad + Math.floor(i / rows) * (rowW + gap), y = top + (i % rows) * rowH, ht = rowH - gap;
        var inb = r.t === 'in', club = (inb ? r.from : r.to) || '', right = a + rowW - 6;
        var pw = Math.min(wide ? 105 : 61, ht * 1.4), left = a + pw + 7, num = shirtNo(d, r);
        var name = String(r.n || '').toUpperCase(), fee = feeText(d, r, false);
        rect(x, a, y, rowW, ht, '#21252e');
        if (many) {
          text(x, (inb ? '영입 ' : r.t === 'loan' ? '임대 ' : '이적 ') + name, a + 4, y + ht / 2 + 4, 13, WHITE, rowW * .59);
          text(x, fee, right, y + ht / 2 + 4, 13, GOLD, rowW * .35, 'right');
          return;
        }
        rect(x, a, y, pw, ht, hex(pal.c));
        x.save(); x.beginPath(); x.rect(a, y, pw, ht); x.clip();
        drawFace(x, assets[i + 1], a + pw / 2, y + 2, pw, ht * 1.18); x.restore();
        var mid = y + ht / 2, sz = wide ? 16 : 13, line = Math.min(ht * .31, wide ? 16 : 12);
        var rightW = wide ? 147 : 92;
        text(x, name, left, mid + 4 - line * .8, sz + 1, WHITE, right - left - rightW - 3, 'left', HEAVY, 900);
        text(x, moveDate(r), right, mid + 4 - line * .8, sz, MUTED, rightW, 'right');
        var trail = (inb ? '영입' : r.t === 'loan' ? '임대' : '떠남') + (club ? ' · ' + club : '');
        if (wide && num) trail = '#' + num + '   ' + trail;
        text(x, trail, left, mid + 4 + line, sz, '#e3e6ed', right - left - rightW - 4);
        text(x, fee, right, mid + 4 + line, sz, GOLD, rightW, 'right');
      });
      return finish(cv);
    });
  }

  // A1 window. Indices always refer to the original list, including across filters and pages.
  var PER = 8, CUR = null, BIG_AREA = 470000;   // CSS px²: 559 × 840 for 원본
  var FORMAT_LABELS = { base: '원본', port: '4:5', square: '1:1', wide: '1280×720' };
  var CSS = [
    '#ypo{position:fixed;inset:0;z-index:9500;display:flex;align-items:center;justify-content:center;padding:44px 16px 12px;background:rgba(6,8,12,.79);backdrop-filter:blur(3px);color:#f5f6fa;color-scheme:dark;font:14px/1.4 "Segoe UI",YgLatin,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums}',
    '#ypo,#ypo *{box-sizing:border-box}#ypo .ypo{position:relative;display:flex;flex-direction:column;width:min(1680px,100%);max-height:100%;border-radius:16px;border:1px solid #373b43;background:#1c1f25;box-shadow:0 18px 44px #0005;overflow:hidden}',
    '#ypo button,#ypo select{appearance:none;font:700 13px/1 "Segoe UI",YgLatin,"Malgun Gothic",sans-serif;display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:7px;border:1px solid transparent;background:none;color:inherit;height:36px;padding:0 11px;margin:0;cursor:pointer;white-space:nowrap;box-shadow:none}',
    '#ypo button:disabled{opacity:.42;cursor:default}#ypo :focus-visible{outline:2px solid #ffc456;outline-offset:2px}',
    '#ypo .ypo-p,#ypo select{border-color:#454951;background:#2a2e36}#ypo .ypo-b{padding:0;width:32px;height:32px;color:#c8cdd6;flex:none}',
    '#ypo .ypo-i{font:normal 16px/1 "Segoe Fluent Icons","Segoe MDL2 Assets";display:inline-block;flex:none}',
    '#ypo .ypo-hd,#ypo .ypo-fl,#ypo .ypo-tools,#ypo .ypo-tabs,#ypo .ypo-fz,#ypo .ypo-tt,#ypo .ypo-sum,#ypo .ypo-title,#ypo .ypo-seg{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '#ypo .ypo-hd,#ypo .ypo-fl,#ypo .ypo-tt{justify-content:space-between;flex:none}#ypo .ypo-hd{padding:18px 20px 16px}',
    '#ypo .ypo-title{gap:13px;flex-wrap:nowrap;min-width:0;flex:1 1 244px}#ypo .ypo-title>div{min-width:0}#ypo .ypo-title>.ypo-i{font-size:29px;color:#ffc456}',
    '#ypo .ypo-title h3,#ypo .ypo-title small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;color:inherit;font:700 20px/1.36 "Segoe UI",YgLatin,"Malgun Gothic",sans-serif;letter-spacing:-.6px}#ypo .ypo-title b{color:#ffc456}',
    '#ypo .ypo-title small{display:block;color:#c4c9d2;font-size:13px;letter-spacing:0;font-weight:500;margin-top:4px}#ypo .ypo-title i{display:inline-block;width:1px;height:10px;margin:0 10px;background:#626670}',
    '#ypo .ypo-tools{font-size:13px;color:#bbc0ca}#ypo .ypo-tools .ypo-p{color:#f3f5f8}#ypo .ypo-seg{padding:3px;gap:2px;background:#111419;border-radius:8px}#ypo .ypo-seg button{height:30px;padding:0 9px;color:#bec4cd;border-radius:5px}',
    '#ypo .ypo-seg button.on{background:#3b404a;color:#fff}#ypo button.ypo-pri{background:#ffc456;color:#231b0b;min-width:110px}#ypo button:not(:disabled):hover{background:#393e49;color:white}#ypo button.ypo-pri:not(:disabled):hover{background:#ffda90;color:#231b0b}',
    '#ypo .ypo-fl{padding:0 20px;background:#181b21;border-block:1px solid #31353d}#ypo .ypo-tabs{gap:18px}#ypo .ypo-tabs button{height:50px;font-size:14px;border:0;color:#b7bcc7;border-radius:0;padding:0 2px}',
    '#ypo .ypo-tabs button.on{color:#ffc456;box-shadow:inset 0 -3px #ffc456}#ypo .ypo-sum{gap:18px;color:#bcc3cf;font-size:13px;padding:8px 0}#ypo .ypo-sum strong{border-right:1px solid #474b54;padding-right:16px}#ypo .ypo-sum b{font-size:14px;color:#f5f6fa;margin-left:8px}#ypo b.ypo-spend{color:#ff9fa5}#ypo b.ypo-get{color:#70debc}',
    '#ypo .ypo-bd{min-height:0;overflow:auto;padding:20px 20px 16px}#ypo .ypo-grid{display:grid;justify-content:safe center;gap:12px}#ypo .ypo-cell{min-width:0}',
    '#ypo .ypo-pv{display:grid;place-items:center;position:relative;width:100%;height:auto;overflow:hidden;padding:0;border:0;color:#c4c9d2;font-size:13px;background:#101218;box-shadow:0 0 0 1px #ffffff1c;border-radius:9px}#ypo .ypo-t{cursor:zoom-in}#ypo .ypo-t:hover,#ypo .ypo-t.on{box-shadow:0 0 0 2px #ffc456}#ypo .ypo-t.off{opacity:.56;cursor:pointer}',
    '#ypo .ypo-pv canvas{display:block;position:absolute;inset:0;width:100%;height:100%;max-width:none}#ypo .ypo-tt{padding-top:8px;gap:2px;flex-wrap:nowrap}#ypo .ypo-tt .ypo-b:hover,#ypo .ypo-b.on,#ypo .ypo-ck.on{color:#ffc456}#ypo .ypo-ck{font-size:12px;color:#c3c9d4;margin-right:auto;padding:0 5px;height:32px}',
    '#ypo .ypo-fz{flex-wrap:nowrap;justify-content:safe center;gap:14px}#ypo .ypo-fz .ypo-pv{flex:none}#ypo button.ypo-nav{height:56px;font-size:24px;padding:0;width:34px;flex:none}#ypo .ypo-pages{display:flex;align-items:center;gap:4px;font-size:13px}#ypo .ypo-pages button{font-size:22px}',
    '#ypo .ypo-side{position:absolute;z-index:1;top:8px;right:8px;width:min(284px,96%);max-height:calc(100% - 16px);padding:16px;overflow:auto;border:1px solid #525661;box-shadow:0 8px 38px #000b;border-radius:12px;background:#23262d}#ypo .ypo-side b{display:block;font-size:13px;color:#d6dbe3;margin:12px 0 5px}#ypo .ypo-side small{display:block;font-size:12px;color:#c0c6d0;margin-top:7px}#ypo .ypo-side select{appearance:auto;width:100%;margin-top:7px}#ypo .ypo-side .ypo-b{position:absolute;top:9px;right:10px}',
    '#ypo .ypo-status{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);font-size:14px;font-weight:700;background:#f5f6fa;border-radius:8px;padding:10px 16px;color:#101218;pointer-events:none}#ypo .ypo-status:empty{display:none}',
    '#ypo .ypo-solo{width:min(1080px,100%)}#ypo .ypo-dense .ypo-hd{padding-block:10px}#ypo .ypo-dense .ypo-tabs button{height:41px}#ypo .ypo-dense .ypo-grid{gap:10px}#ypo .ypo-dense .ypo-bd{padding-block:12px}#ypo .ypo-dense .ypo-tt{padding-top:4px}',
    '@media(min-width:1550px){#ypo .ypo-hd{padding:22px 25px 20px}#ypo .ypo-fl{padding-inline:25px}#ypo .ypo-title h3{font-size:23px}#ypo .ypo-title small,#ypo .ypo-sum{font-size:14px}#ypo .ypo-grid{gap:18px}#ypo .ypo-bd{padding:24px 24px 17px}#ypo .ypo-tabs button{height:55px}#ypo .ypo-tools{gap:11px}}',
    '@media(max-width:1320px){#ypo .ypo-tools{gap:6px}#ypo .ypo-sum{gap:12px}}',
    '@media(max-width:1240px){#ypo{padding-inline:10px}#ypo .ypo-bd,#ypo .ypo-hd,#ypo .ypo-fl{padding-inline:12px}#ypo .ypo-grid{gap:8px}}',
    '@media(max-width:1060px){#ypo .ypo-caption{display:none}#ypo .ypo-title{flex-basis:100%}#ypo .ypo-sum{gap:8px;flex-wrap:wrap}#ypo .ypo-hd{padding-block:9px}}'
  ].join('');
  function css() {
    if (document.getElementById('ypo-css')) return;
    var s = document.createElement('style'); s.id = 'ypo-css'; s.textContent = CSS; document.head.appendChild(s);
  }
  function icon(glyph) { return '<span aria-hidden="true" class="ypo-i">' + esc(glyph) + '</span>'; }
  function btn(action, value, label, cls, glyph, disabled, active, title) {
    return '<button type="button" data-ypo' + (action ? '-' + action : '') + '="' + esc(value) + '" class="ypo-' + cls + (active ? ' on' : '') + '"' +
      (disabled ? ' disabled' : '') + (active == null ? '' : ' aria-pressed="' + !!active + '"') +
      (title ? ' title="' + esc(title) + '"' : '') + (cls === 'b' ? ' aria-label="' + esc(label) + '"' : '') + '>' +
      (glyph ? icon(glyph) : '') + (cls === 'b' ? '' : esc(label)) + '</button>';
  }
  function tool(action, i, label, glyph, player) {
    return btn(action, i, player ? player + ' ' + label : label, 'b', glyph, false, null, label);
  }
  function seg(k, opts) {
    var v = cfg()[k];
    return '<div class="ypo-seg">' + opts.map(function (o) {
      return btn('', k + ':' + o[0], o[1], 'opt', null, false, k === 'mild' ? v : v === o[0]);
    }).join('') + '</div>';
  }
  function side() {
    var c = cfg();
    return '<div class="ypo-side" role="group" aria-label="포스터 설정"><strong>포스터 설정</strong>' + tool('gear', 0, '설정 닫기', '\uE711') +
      '<b>선수 그림</b>' + seg('img', [['face', '얼굴 사진'], ['shirt', '등판 유니폼']]) +
      '<small>사진이 없으면 유니폼으로 표시해요.</small><b>유니폼</b>' + seg('kit', [['home', '홈'], ['away', '원정']]) +
      '<select data-ypopat="1" aria-label="유니폼 무늬">' + PATS.map(function (p) {
        return '<option value="' + esc(p[0]) + '"' + (p[0] === c.pat ? ' selected' : '') + '>' + esc(p[1]) + '</option>';
      }).join('') + '</select><b>팬 반응</b>' + seg('fans', [['2', '2줄'], ['0', '끄기']]) +
      '<b>팬 말투</b>' + seg('mild', [[c.mild ? '0' : '1', '순하게']]) +
      '<small>모든 카드에 같이 적용돼요. 이적 장부에서도 다시 열 수 있어요.</small></div>';
  }
  function itemAt(i) { return i === -1 ? null : CUR.items[i]; }
  function fileOf(i) {
    var r = itemAt(i), name = r ? r.n + '_' + (r.t === 'in' ? 'in' : r.t === 'loan' ? 'loan' : 'out') : (CUR.d.season || '') + ' 이적';
    return 'Yagobi_' + String(name).replace(/[\\/:*?"<>|\x00-\x1f]/g, '') + '.png';
  }
  function pageItems() { return CUR.ids.slice(CUR.pg * PER, (CUR.pg + 1) * PER); }
  function targets() { return CUR.pick ? CUR.ids.filter(function (i) { return CUR.sel.has(i); }) : CUR.ids; }
  function isIn(i) { return itemAt(i).t === 'in'; }
  function visible(c) {
    return c.indices.filter(function (i) { return c.filter === 'all' || (c.filter === 'in') === isIn(i); });
  }
  function headline(c) {
    var n = c.items.length, r = c.fi == null ? null : itemAt(c.fi);
    var t = c.today ? (c.late ? '새로 확정된 이적' : '오늘 확정된 이적') : c.grp ? '이번 시즌 영입' : '이적 포스터';
    var title = c.fi === -1 ? '한 장으로' : r ? r.n : t;
    var count = c.fi === -1 ? c.bundle.length + '명' : r ? n > 1 ? (c.ids.indexOf(c.fi) + 1) + ' / ' + c.ids.length : '' : n + (c.grp ? '명' : '건');
    var sub = c.today ? sureDays(c.items) : c.d.season;
    return '<div class="ypo-title">' + (c.fi != null && n > 1 ? btn('back', 1, '모아 보기', 'p', '\uE72B') : icon('\uE722')) +
      '<div><h3>' + esc(title) + ' <b>' + esc(count) + '</b></h3><small>' + esc(c.d.club) + (sub ? '<i></i>' + esc(sub) : '') + '</small></div></div>';
  }
  function head(c) {
    var n = targets().length, active = c.ids.length;
    var h = headline(c) + '<div class="ypo-tools"><span class="ypo-caption">저장 크기</span><div class="ypo-seg" role="group" aria-label="저장 크기">' +
      Object.keys(FORMAT_LABELS).map(function (k) {
        return btn('fmt', k, FORMAT_LABELS[k], 'opt', null, false, c.fmt === k, dims(k).join(' × ') + ' px');
      }).join('') + '</div>';
    if (c.fi == null) {
      h += btn('open', -1, '한 장으로', 'p', '\uE8A9', (n || active) < 2);
      h += c.pick ? btn('all', 1, n === active ? '전부 해제' : '전부 선택', 'p') + btn('pick', 0, '고르기 끝', 'p') : btn('pick', 1, '골라서 저장', 'p', '\uE73A');
      h += btn('saveall', 1, (c.pick ? '선택 ' : c.filter === 'all' ? '전체 ' : c.filter === 'in' ? '영입 ' : '떠남 ') + n + '장 저장', 'pri', '\uE896', !n);
    } else h += btn('save', c.fi, '이 장 저장', 'pri', '\uE896') + btn('copy', c.fi, '복사', 'p', '\uE8C8');
    return '<div class="ypo-hd">' + h + tool('gear', 1, '포스터 설정', '\uE713') + tool('close', 1, '닫기 (Esc)', '\uE711') + '</div></div>';
  }
  function filterRow(c) {
    var n = c.items.length, incoming = c.indices.filter(isIn).length, pages = Math.ceil(c.ids.length / PER);
    var h = '<div class="ypo-fl"><div class="ypo-tabs">' +
      [['all', '전체', n], ['in', '영입', incoming], ['out', '떠남', n - incoming]].map(function (t) {
        return btn('filter', t[0], t[1] + '  ' + t[2], 'tab', null, !t[2], c.filter === t[0]);
      }).join('') + '</div>';
    if (pages > 1) h += '<div class="ypo-pages">' + btn('pg', -1, '‹', 'p', null, !c.pg, null, '이전 페이지') +
      esc((c.pg + 1) + ' / ' + pages) + btn('pg', 1, '›', 'p', null, c.pg + 1 >= pages, null, '다음 페이지') + '</div>';
    var m = c.money;
    return h + '<div class="ypo-sum"><strong>' + (c.today ? c.late ? '이번' : '오늘' : '시즌') + ' 이적료</strong>' +
      '<span>지출<b class="ypo-spend">' + esc(m[0]) + '</b></span><span>수입<b class="ypo-get">' + esc(m[1]) + '</b></span>' +
      '<span>' + esc(m[2]) + '<b>' + esc(m[3]) + '</b></span>' + (m[4] ? '<span>미확인 ' + esc(m[4]) + '건 제외</span>' : '') + '</div></div>';
  }
  function tile(c, i) {
    var yes = c.sel.has(i), n = c.items[i].n || '';
    return '<div class="ypo-cell"><button type="button" data-ypo-tile="' + esc(i) + '" class="ypo-pv ypo-t' + (yes ? ' on' : c.pick ? ' off' : '') +
      '" aria-label="' + esc(n + (c.pick ? ' 선택 전환' : ' 크게 보기')) + '">만드는 중…</button>' +
      '<div class="ypo-tt">' + btn('select', i, yes ? '선택됨' : '선택', 'ck', yes ? '\uE73A' : '\uE739', false, yes, n + ' 선택') +
      tool('open', i, '크게 보기', '\uE740', n) + tool('copy', i, '복사', '\uE8C8', n) + tool('save', i, '이 장 저장', '\uE896', n) + '</div></div>';
  }
  function big(c) {
    var p = c.ids.indexOf(c.fi), arrows = c.ids.length > 1 && p >= 0;
    return '<div class="ypo-fz">' + (arrows ? btn('step', -1, '‹', 'nav', null, !p, null, '이전 선수') : '') +
      '<div class="ypo-pv" role="img" aria-label="' + esc(c.fi < 0 ? '단체 포스터' : itemAt(c.fi).n) + '">만드는 중…</div>' +
      (arrows ? btn('step', 1, '›', 'nav', null, p === c.ids.length - 1, null, '다음 선수') : '') + '</div>';
  }
  function scene(c, i, sc, format) {
    if (i === -1) return group(c.d, c.bundle.map(function (j) { return c.items[j]; }), sc, format, c.today);
    return one(c.d, c.items[i], c.all, sc, format, c.reactions[i]);
  }
  // One queue per window. Superseded tasks bail out before loading or allocating a canvas.
  function enqueue(c, work) {
    var p = c.queue.then(function () { return CUR === c ? work() : null; });
    c.queue = p.catch(function (err) { try { if (Y.modDiag) Y.modDiag('poster', err); } catch (e) {} });
    return p;
  }
  function full(c, i) {
    var key = [i, c.fmt, c.ver, i === -1 ? c.bundle.join(',') : ''].join('|');
    if (c.large && c.large.key === key) return c.large.promise;
    var slot = c.large = { key: key };
    slot.promise = enqueue(c, function () { return c.large === slot ? scene(c, i, SC, c.fmt) : null; });
    slot.promise.catch(function () { if (c.large === slot) c.large = null; });
    return slot.promise;
  }
  function canvasInto(box, promise, c, revision) {
    function live() { return CUR === c && c.revision === revision && box.isConnected; }
    promise.then(function (cv) {
      if (cv && live() && box.firstChild !== cv) { box.textContent = ''; box.appendChild(cv); }
    }, function () { if (live()) box.textContent = '이미지를 만들지 못했어요'; });
  }
  function tileSc(w) { return Math.min(2, Math.ceil(w * (window.devicePixelRatio || 1)) / W); }
  function thumbnails(c, grid, ids, w, format) {
    var sc = tileSc(w), revision = ++c.revision, ver = c.ver;
    ids.forEach(function (i) {
      var box = grid.querySelector('[data-ypo-tile="' + i + '"]'), key = [i, sc, format, ver].join('|');
      var cached = c.tiles.get(key);
      if (cached) { canvasInto(box, Promise.resolve(cached), c, revision); return; }
      var work = enqueue(c, function () {
        if (c.revision !== revision) return null;
        return c.tiles.get(key) || scene(c, i, sc, format);
      });
      work.then(function (cv) {
        if (!cv || CUR !== c || c.ver !== ver) return;
        c.tiles.set(key, cv);
        if (c.tiles.size > PER) c.tiles.delete(c.tiles.keys().next().value);
      }, function () {});
      canvasInto(box, work, c, revision);
    });
  }
  function fit(n, aw, ah, gap, tools) {
    // At 14 logical px, a 222px-wide preview keeps the smallest label at 10 CSS px.
    var cols = Math.min(n > 5 ? Math.ceil(n / 2) : n, Math.max(1, Math.floor((aw + gap) / (222 + gap))));
    var rows = Math.ceil(n / cols), slot = (ah - gap * (rows - 1)) / rows - tools;
    var fmt = slot < 222 * H / W ? 'compact' : 'base', d = dims(fmt);
    var width = Math.floor(Math.min((aw - (cols - 1) * gap) / cols, slot * d[0] / d[1], 336));
    return { cols: cols, w: Math.max(222, width), fmt: fmt, ratio: d[0] + ' / ' + d[1] };
  }
  function boxSpace(el) {
    var s = getComputedStyle(el);
    return [el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
      el.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)];
  }
  function layout(c) {
    if (CUR !== c) return;
    var panel = c.wrap.firstChild, body = panel.querySelector('.ypo-bd'), space = boxSpace(c.wrap);
    var hd = panel.querySelector('.ypo-hd'), fl = panel.querySelector('.ypo-fl'), style = getComputedStyle(body);
    var aw = boxSpace(body)[0], ah = Math.floor(space[1] - (panel.offsetHeight - panel.clientHeight) -
      hd.getBoundingClientRect().height - (fl ? fl.getBoundingClientRect().height : 0) - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom));
    if (c.fi != null) {
      var box = body.querySelector('.ypo-pv'), dimsNow = dims(c.fmt), nav = body.querySelector('.ypo-nav');
      var room = aw - (nav ? 2 * (nav.offsetWidth + parseFloat(getComputedStyle(box.parentElement).columnGap)) : 0);
      // poster-size-v1 (jacob 12-27 "왜케크게나와"): one poster used to fill the whole window height. Every save size now gets the same area.
      var ratio = dimsNow[0] / dimsNow[1], w = Math.max(1, Math.floor(Math.min(room, ah * ratio, Math.sqrt(BIG_AREA * ratio))));
      box.style.width = w + 'px'; box.style.aspectRatio = dimsNow.join(' / ');
      if (!c.layoutKey) { c.layoutKey = 'big'; canvasInto(box, full(c, c.fi), c, ++c.revision); }
      return;
    }
    var grid = body.firstChild, ids = pageItems();
    var f = fit(ids.length, aw, ah, parseFloat(getComputedStyle(grid).columnGap), grid.querySelector('.ypo-tt').offsetHeight);
    var key = [f.cols, f.w, f.fmt, window.devicePixelRatio].join('|');
    if (key === c.layoutKey) return;
    c.layoutKey = key;
    grid.style.gridTemplateColumns = 'repeat(' + f.cols + ',' + f.w + 'px)';
    grid.querySelectorAll('.ypo-t').forEach(function (t) { t.style.aspectRatio = f.ratio; });
    thumbnails(c, grid, ids, f.w, f.fmt);
  }
  function onResize() {
    var c = CUR;
    if (!c || c.frame) return;
    c.frame = requestAnimationFrame(function () { c.frame = 0; layout(c); });
  }
  function draw() {
    var c = CUR, el = c.wrap.firstChild, grid = c.fi == null, ids = grid ? pageItems() : [];
    var old = document.activeElement, focus = old && el.contains(old) && Array.from(old.attributes).find(function (a) { return a.name.indexOf('data-ypo') === 0; });
    if (c.ro) c.ro.disconnect();
    c.layoutKey = '';
    el.className = 'ypo' + (ids.length > 5 ? ' ypo-dense' : '') + (grid ? '' : ' ypo-solo');
    el.innerHTML = head(c) + (grid ? filterRow(c) : '') + '<div class="ypo-bd">' +
      (grid ? '<div class="ypo-grid">' + ids.map(function (i) { return tile(c, i); }).join('') + '</div>' : big(c)) +
      '</div>' + (c.side ? side() : '') + '<div class="ypo-status" role="status"></div>';
    layout(c);
    if (c.ro) {
      c.ro.observe(c.wrap);
      el.querySelectorAll('.ypo-hd,.ypo-fl').forEach(function (bar) { c.ro.observe(bar); });
    }
    if (focus) {
      var b = Array.from(el.querySelectorAll('[' + focus.name + ']')).find(function (x) { return x.getAttribute(focus.name) === focus.value && !x.disabled; });
      (b || el).focus({ preventScroll: true });
    }
  }
  function start(d, items, all, today, grp, initial) {
    if (!items.length) return;
    close(); css();
    var w = document.createElement('div'); w.className = 'ypo-wrap ypo-ov'; w.id = 'ypo';
    w.innerHTML = '<div class="ypo" role="dialog" aria-modal="true" tabindex="-1" aria-label="이적 포스터"></div>';
    var ids = items.map(function (_, i) { return i; });
    CUR = { d: d, items: items, all: all, today: today, late: today && items.some(function (r) { return ymd(r.date) !== ymd(d.gameDate); }), grp: grp, wrap: w, fi: items.length === 1 ? 0 : null,
      pg: Math.floor(Math.max(0, items.indexOf(initial)) / PER), indices: ids, ids: ids, filter: 'all', fmt: 'base',
      sel: new Set(), pick: false, bundle: [], side: false, money: totals(d, items), reactions: assignReactions(d, items, all, cfg()),
      ver: 0, revision: 0, tiles: new Map(), queue: Promise.resolve(), ro: window.ResizeObserver ? new ResizeObserver(onResize) : null };
    w.addEventListener('click', onClick);
    w.addEventListener('change', function (e) {
      if (CUR && !CUR.saving && e.target.matches('[data-ypopat]')) applySetting('pat', e.target.value);
    });
    document.body.appendChild(w); window.addEventListener('resize', onResize); draw();
  }
  function open(d, r, all, q) {
    var today = !!(q && q.length), items = today ? q.slice() : r ? [r] : [];
    start(d, items, all || items, today, false, r);
  }
  function openGroup(d, list) {
    if (!list || !list.length) return;
    var items = list.slice().sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')); });
    start(d, items, list, false, true);
  }
  function close() {
    var c = CUR;
    if (!c) return;
    CUR = null;
    if (c.ro) c.ro.disconnect();
    if (c.frame) cancelAnimationFrame(c.frame);
    window.removeEventListener('resize', onResize);
    clearTimeout(c.notice); c.tiles.clear(); c.large = null; c.wrap.remove();
    IMG.clear();   // decoded faces/shirts are not kept once the window is gone
  }
  function flash(c, s) {
    if (CUR !== c) return;
    var out = c.wrap.querySelector('.ypo-status');
    clearTimeout(c.notice); out.textContent = s;
    c.notice = setTimeout(function () { out.textContent = ''; }, 2000);
  }
  function png(cv) {
    return new Promise(function (resolve, reject) {
      cv.toBlob(function (blob) { if (blob) resolve(blob); else reject(new Error('PNG')); }, 'image/png');
    });
  }
  async function download(c, i) {
    var cv = await full(c, i);
    if (!cv || c !== CUR) return;
    var blob = await png(cv);
    if (CUR !== c) return;
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileOf(i);
    document.body.appendChild(a);
    try { a.click(); await new Promise(function (ok) { setTimeout(ok, 400); }); }
    finally { URL.revokeObjectURL(a.href); a.remove(); }
  }
  async function saveAll(ids) {
    var c = CUR, failed = 0, btn = c.wrap.querySelector('[data-ypo-saveall]');
    if (!ids.length || c.saving) return;
    c.saving = true;
    try {
      for (var k = 0; k < ids.length && c === CUR; ++k) {
        if (btn && ids.length > 1) btn.textContent = '저장 중 ' + (k + 1) + '/' + ids.length;
        try { await download(c, ids[k]); } catch (e) { failed++; }
        if (c.fi == null) c.large = null;
      }
    } finally {
      c.saving = false;
      if (c === CUR) {
        if (btn && ids.length > 1) draw();
        flash(c, failed ? failed + '장을 저장하지 못했어요' : ids.length + '장 저장을 요청했어요');
      }
    }
  }
  async function copyOne(i) {
    var c = CUR; c.saving = true;
    try {
      var cv = await full(c, i);
      if (!cv || CUR !== c) return;
      var blob = await png(cv); if (CUR !== c) return;
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      flash(c, '포스터를 복사했어요');
    } catch (e) { flash(c, '복사하지 못했어요. PNG로 저장해 주세요.'); }
    finally { c.saving = false; if (c.fi == null) c.large = null; }
  }
  function applySetting(k, value) {
    setCfg(k, value);
    CUR.ver++; CUR.tiles.clear(); CUR.large = null;
    if (k === 'mild' || k === 'fans') CUR.reactions = assignReactions(CUR.d, CUR.items, CUR.all, cfg());
    draw();
  }
  function endPick(c) { c.pick = false; c.sel.clear(); }
  function select(c, i) {
    c.pick = true;
    if (c.sel.has(i)) c.sel.delete(i); else c.sel.add(i);
  }
  function back(c) {
    if (c.fi >= 0) c.pg = Math.floor(c.ids.indexOf(c.fi) / PER);
    c.fi = null; c.large = null; c.bundle = [];
  }
  function step(c, delta) {
    var next = c.ids[c.ids.indexOf(c.fi) + delta];
    if (c.fi >= 0 && next != null) { c.fi = next; draw(); }
  }
  function onClick(e) {
    var c = CUR, t = e.target;
    if (!c || this !== c.wrap) return;
    if (t === c.wrap || t.closest('[data-ypo-close]')) { close(); return; }
    if (c.saving) return;
    if (c.side && !t.closest('.ypo-side')) { c.side = false; draw(); return; }
    var b = t.closest('button');
    if (!b || b.disabled) return;
    var a = b.dataset;
    if (a.ypoGear != null) c.side = !c.side;
    else if (a.ypoSave != null) { saveAll([+a.ypoSave]); return; }
    else if (a.ypoCopy != null) { copyOne(+a.ypoCopy); return; }
    else if (a.ypoSaveall != null) { saveAll(targets()); return; }
    else if (a.ypoFmt != null) {
      if (a.ypoFmt === c.fmt) return;
      c.fmt = a.ypoFmt; c.large = null;
    } else if (a.ypoFilter != null) {
      if (c.filter === a.ypoFilter) return;
      c.filter = a.ypoFilter; c.ids = visible(c); c.pg = 0; endPick(c);
    } else if (a.ypoPg != null) c.pg += +a.ypoPg;
    else if (a.ypoPick != null) { endPick(c); c.pick = a.ypoPick === '1'; }
    else if (a.ypoAll != null) c.sel = new Set(c.sel.size === c.ids.length ? [] : c.ids);
    else if (a.ypoSelect != null) select(c, +a.ypoSelect);
    else if (a.ypoTile != null) {
      if (c.pick) select(c, +a.ypoTile); else c.fi = +a.ypoTile;
    } else if (a.ypoOpen != null) {
      c.fi = +a.ypoOpen;
      if (c.fi === -1) c.bundle = (c.sel.size ? targets() : c.ids).slice();
    } else if (a.ypoBack != null) back(c);
    else if (a.ypoStep != null) { step(c, +a.ypoStep); return; }
    else if (a.ypo) {
      var kv = a.ypo.split(':');
      applySetting(kv[0], kv[0] === 'mild' ? kv[1] === '1' : kv[1]); return;
    } else return;
    draw();
  }
  // Consume Esc at window capture, ahead of document-level closing helpers.
  window.addEventListener('keydown', function (e) {
    var c = CUR; if (!c || e.defaultPrevented) return;
    if (e.key === 'Escape') {
      if (e.shiftKey) { close(); return; }
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.repeat) return;
      if (c.side) c.side = false;
      else if (c.pick && c.fi == null) endPick(c);
      else if (c.fi != null && c.items.length > 1) back(c);
      else { close(); return; }
      draw(); return;
    }
    if (c.saving || c.fi == null || c.fi < 0 || /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName || '')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault(); e.stopImmediatePropagation(); step(c, e.key === 'ArrowLeft' ? -1 : 1);
    }
  }, true);
  Y.mods.poster = { open: open, openGroup: openGroup, render: one, renderGroup: group, reactions: reactions, assignReactions: assignReactions, shirtSvg: shirtSvg };
})();
