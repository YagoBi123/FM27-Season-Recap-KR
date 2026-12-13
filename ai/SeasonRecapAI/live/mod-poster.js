/* Yagobi — 📸 영입 · 작별 포스터 (jacob 2026-12-05, A안).
   SNS-style image for one move (or a whole window's signings), drawn only when 📸 is pressed.
   · background = our FM team colour (too light → dark fallback), our crest from the logo pack as white line-art,
     +25 % size with its top edge on the card's top edge (jacob 04:02 KST)
   · big face photo; no photo (생성 선수, no facepack) → drawn back of the shirt (default ① 홈 클래식, 10 patterns)
   · good or bad deal looks the same; titles always English; only the 3 fan lines differ (rule-based, no slurs)
   · settings live in localStorage yagobi.poster: img face|shirt, kit home|away, pat, fans 3|0, mild
   Reads only what 야고비 already has. Writes nothing to the game. Nothing loads until the button is pressed. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var KEY = 'yagobi.poster', W = 310, H = 466, SC = 3.5;
  var FONT = '"Pretendard","Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",system-ui,sans-serif';
  var TFONT = '"Arial Narrow","Bahnschrift","Roboto Condensed",Impact,"Arial Black",sans-serif';
  var PATS = [['classic', '① 홈 클래식'], ['pin', '② 핀스트라이프'], ['away', '③ 원정 흰색'], ['yoke', '④ 어깨 띠'], ['fade', '⑤ 그라데이션'], ['stripes', '⑥ 세로 줄무늬'], ['hoops', '⑦ 가로 줄'], ['sash', '⑧ 사선 띠'], ['halves', '⑨ 반반'], ['plain', '⑩ 단색']];

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function cfg() { var c = {}; try { c = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { } return { img: c.img === 'shirt' ? 'shirt' : 'face', kit: c.kit === 'away' ? 'away' : 'home', pat: c.pat || 'classic', fans: c.fans === '0' ? '0' : '3', mild: !!c.mild }; }
  function setCfg(k, v) { var c = cfg(); c[k] = v; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { } }

  // ── colours ──
  function rgb(hex) { var m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim()); if (!m) return [30, 58, 177]; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function hex(c) { return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function lum(c) { return (c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114) / 255; }
  // The poster colour: the club's FM colour; near-white → near-black (white crest lines must show), light (gold) → keep but darken the crest lines.
  function palette(d) {
    var c = rgb(d && d.color), L = lum(c), light = false;
    if (L > 0.86) c = [24, 24, 27]; else if (L > 0.6) light = true;
    var top = light ? mix(c, [255, 255, 255], 0.15) : mix(c, [255, 255, 255], 0.22);
    return { c: c, top: top, bot: [5, 7, 13], light: light, shirt: hex(rgb(d && d.color)), shirtL: lum(rgb(d && d.color)) };
  }

  // ── images ──
  var IMG = {};
  function load(src) {
    if (IMG[src]) return IMG[src];
    IMG[src] = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i.naturalWidth ? i : null); }; i.onerror = function () { ok(null); }; i.src = src; });
    return IMG[src];
  }
  // Our crest from the logo pack → white line-art: strong outer outline, inner details at 35 %.
  var ART = {};
  function crestArt(img, light) {
    var k = (img.src || '') + (light ? 'L' : ''); if (ART[k]) return ART[k];
    var S = 520, r = Math.min(S / img.naturalWidth, S / img.naturalHeight), w = Math.max(8, Math.round(img.naturalWidth * r)), h = Math.max(8, Math.round(img.naturalHeight * r));
    var a = document.createElement('canvas'); a.width = w + 8; a.height = h + 8; var x = a.getContext('2d'); x.drawImage(img, 4, 4, w, h);
    var W0 = a.width, H0 = a.height, src = x.getImageData(0, 0, W0, H0).data, n = W0 * H0, A = new Float32Array(n), G = new Float32Array(n), i;
    var minX = W0, minY = H0, maxX = 0, maxY = 0;
    for (i = 0; i < n; i++) {
      var al = src[i * 4 + 3] / 255; A[i] = al; G[i] = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) * al;
      if (al > 0.3) { var px = i % W0, py = (i / W0) | 0; if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py; }
    }
    if (maxX <= minX) return null;
    // round badge? (corners of the box are empty) → the outer outline is a thin ring
    var bw = maxX - minX, bh = maxY - minY, cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var ci = function (px, py) { return A[(Math.round(py) * W0 + Math.round(px))] || 0; };
    var round = Math.abs(bw - bh) / Math.max(bw, bh) < 0.08 && ci(minX + bw * 0.1, minY + bh * 0.1) < 0.2 && ci(maxX - bw * 0.1, maxY - bh * 0.1) < 0.2;
    var o = x.createImageData(W0, H0), od = o.data, col = light ? 20 : 255;
    for (var yy = 1; yy < H0 - 1; yy++) for (var xx = 1; xx < W0 - 1; xx++) {
      i = yy * W0 + xx;
      var sx = function (F) { return (F[i - W0 + 1] + 2 * F[i + 1] + F[i + W0 + 1]) - (F[i - W0 - 1] + 2 * F[i - 1] + F[i + W0 - 1]); };
      var sy = function (F) { return (F[i + W0 - 1] + 2 * F[i + W0] + F[i + W0 + 1]) - (F[i - W0 - 1] + 2 * F[i - W0] + F[i - W0 + 1]); };
      var ea = Math.sqrt(Math.pow(sx(A), 2) + Math.pow(sy(A), 2)), eg = Math.sqrt(Math.pow(sx(G), 2) + Math.pow(sy(G), 2)) / 255;
      var outer = Math.min(1, ea * 1.6), inner = A[i] > 0.6 ? Math.max(0, Math.min(1, (eg - 0.12) * 2.6)) : 0;
      if (round) { var dd = Math.sqrt((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy)) / (bw / 2); if (dd > 0.86) inner = 0; outer = Math.max(Math.abs(dd - 0.9) < 0.012 ? 0.9 : 0, dd < 0.97 ? 0 : outer * 0.4); }
      var v = Math.max(outer, inner * 0.55);
      if (v > 0.06) { od[i * 4] = od[i * 4 + 1] = od[i * 4 + 2] = col; od[i * 4 + 3] = Math.round(v * 255); }
    }
    var b = document.createElement('canvas'); b.width = W0; b.height = H0; var y2 = b.getContext('2d'); y2.putImageData(o, 0, 0);
    var c = document.createElement('canvas'); c.width = bw + 6; c.height = bh + 6; var z = c.getContext('2d');
    try { z.filter = 'blur(0.6px)'; } catch (e) { }
    z.drawImage(b, minX - 3, minY - 3, bw + 6, bh + 6, 0, 0, bw + 6, bh + 6);
    return (ART[k] = { cv: c, round: round });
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
    var nm = String(o.name || '').toUpperCase().replace(/[&<>]/g, ''), fs = nm.length > 10 ? 13 : 17;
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
      + '<text x="100" y="' + ny + '" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="' + fs + '" letter-spacing="3.5" fill="' + txt + '" stroke="' + out + '" stroke-width=".8" paint-order="stroke">' + nm + '</text>'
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

  // ── fan reactions: rule-based, 3 voices (for · against · joke); no slurs, no looks/family/nationality ──
  var VOICES = ['홈 서포터', '시즌권 20년차', '이적시장러', 'KRO', '원정석', '응원가 담당', '분석충', '익명의 팬'];
  function seed(s) { var h = 2166136261; s = String(s || ''); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(a, s) { return a[s % a.length]; }
  function sitOf(d, r, all) {
    var t = r.t, amt = r.amt || 0, ag = r.ag || 0, n = r.now || {}, apps = n.a || 0, rt = n.r || 0;
    var bud = r.snap && r.snap.bud != null ? r.snap.bud : null, top = 0;
    (all || []).forEach(function (x) { if (x.t === t && x.k !== r.k && (x.amt || 0) > top) top = x.amt || 0; });
    var mo = r.date ? +String(r.date).slice(5, 7) : 0, dy = r.date ? +String(r.date).slice(8, 10) : 0, late = (mo === 8 && dy >= 28) || (mo === 9 && dy <= 2) || (mo === 1 && dy >= 29) || (mo === 2 && dy <= 2);
    if (t === 'in') {
      if (apps >= 10 && /S|A/.test(r.gr || '')) return 'hit';
      if (apps >= 10 && /D/.test(r.gr || '')) return 'flop';
      if (r.loan) return 'loanin';
      if (r.free || !amt) return 'free';
      if (amt > 0 && amt > top && (all || []).filter(function (x) { return x.t === 'in' && x.amt > 0; }).length >= 3) return 'record';
      if (late) return 'deadline';
      if (bud != null && bud >= 35) return 'pricey';
      if (ag && ag <= 20) return 'kid';
      if (ag >= 31) return 'vet';
      return 'normal';
    }
    if (t === 'loan') return 'loanout';
    if (t === 'out') {
      if (apps >= 150 || r.legend) return 'legend';
      if (r.tone === 'bad') return 'badsale';
      if (r.tone === 'good') return 'goodsale';
      if (!amt) return ag >= 31 ? 'vetfree' : 'free_out';
      if (ag && ag <= 21) return 'kidsale';
      return 'sale';
    }
    return 'normal';
  }
  // [good %, [for…], [against…], [joke…]]; {n} = last name, {f} = fee, {c} = other club
  var LINES = {
    normal: [70, ['{n} 어서 와! 기대된다', '딱 필요한 자리 채웠네', '스카우트 일 잘한다'], ['{f}면 좀 비싼 거 아님?', '굳이 이 선수였어야 했나', '벤치만 늘어나는 거 아니지?'], ['이름 외우기 쉬워서 합격', '유니폼 마킹 벌써 고민 중', '오늘부터 {n} 팬클럽 회장']],
    record: [64, ['구단 역사상 최고액 실화', '이게 진짜 야망이지', '드디어 돈 쓰는 구단'], ['{f}?? 숫자 잘못 본 줄', '이 돈이면 둘은 샀다', '실패하면 몇 년 고생한다'], ['보드진 지갑 털렸다', '{n} 연봉 협상 내가 했어야', '응원 현수막 크게 만든다']],
    pricey: [55, ['비싸도 좋은 선수면 됐지', '이 선수라면 이 정도는 쓸 만해'], ['예산 절반을 한 명에?', '{f}면 오버페이 맞다', '보드진 이거 누가 결재했냐'], ['통장 잔고 보고 울었다', '이제 라면만 먹는 구단']],
    deadline: [58, ['마감 직전에 해냈다!!', '막판 뒤집기 영입'], ['급하게 산 거 티 난다', '마감 패닉 바이 아니냐'], ['밤새 새로고침한 보람', '단장 커피 몇 잔 마셨을까']],
    kid: [78, ['{n} 우리가 키운다', '어린데 벌써 이 정도면'], ['당장 쓸 수 있는 선수가 필요했는데', '육성은 장기전이다'], ['내 막내 동생보다 어림', '10년 뒤 레전드 예약']],
    vet: [52, ['경험이 필요했어', '라커룸 리더 왔다'], ['{n} 나이가 좀…', '2년 뒤가 걱정이다'], ['노련미로 다 뛴다', '마지막 불꽃 보여줘']],
    free: [80, ['공짜로 이 선수를!', '자유 이적이면 무조건 이득'], ['주급은 비쌀 텐데', '공짜엔 다 이유가 있다'], ['이적료 0원 단장 칭찬해', '공짜 좋아하는 구단 ㅋㅋ']],
    loanin: [66, ['임대라도 반갑다', '딱 필요한 시즌에 왔다'], ['정 붙이면 떠나잖아', '임대는 늘 아쉽다'], ['완전 영입 옵션 없냐', '반년 동안 잘 부탁해']],
    hit: [92, ['{n} 영입 원탑 인정', '{f} 비싸다던 사람 손', '이건 단장 업적이다'], ['이제 다른 팀이 노린다', '재계약 빨리 해라'], ['{c} 고맙다 진짜', '{n} 유니폼 품절']],
    flop: [18, ['아직 적응 중이잖아', '조금만 더 기다려 보자'], ['{f} 주고 이게 뭐냐', '환불 되냐', '보드진 이거 누가 결재했냐'], ['벤치가 제일 잘 어울림', '이적시장 흑역사 추가']],
    loanout: [60, ['가서 많이 뛰고 와', '임대가 정답이다'], ['우리 팀에서 쓸 생각은 없나', '돈 주고 사서 임대라니'], ['딴 사람 돼서 돌아와', '임대 일기 써서 보내줘']],
    goodsale: [82, ['이 가격이면 잘 팔았다', '서로 윈윈'], ['그래도 정든 선수인데', '대체자는 있냐'], ['{c} 가서 잘 살아라', '이적료로 뭐 살까']],
    badsale: [22, ['파는 게 맞을 수도', '본인이 원했겠지'], ['그 돈에 {n} 판다고? 정신 차려', '헐값 세일이다', '이거 누가 승인했냐'], ['{c} 팬들만 신났다', '고마웠다 {n}…']],
    sale: [62, ['좋은 값에 보냈다', '새 출발 응원한다'], ['굳이 팔아야 했나', '대체자부터 구해라'], ['{c}에서도 잘해라', '다음 경기 상대로 만나면 무섭겠다']],
    kidsale: [35, ['큰 돈 받았으면 된 거지'], ['키워서 팔 거면 왜 키웠냐', '우리 미래였는데', '유스 출신을 벌써 판다고?'], ['나중에 비싸게 다시 사 오겠지']],
    free_out: [55, ['길이 달랐을 뿐', '새 팀에서 잘 되길'], ['공짜로 보내기엔 아깝다', '계약 관리 좀 하자'], ['그동안 고마웠다', '{n} 마지막 인사 짠하다']],
    vetfree: [70, ['수고 많았다 {n}', '나이는 어쩔 수 없지'], ['1년만 더 해주지 아쉽네', '라커룸 분위기 메이커였는데'], ['다음엔 코치로 와라', '은퇴 경기 꼭 보러 간다']],
    legend: [96, ['평생 고마워 {n}', '등번호 영구결번 가자'], ['보내는 게 맞나… 아직도 모르겠다'], ['눈물 난다 진짜', '경기장 앞에 동상 세우자']]
  };
  var MILD = { '보드진 이거 누가 결재했냐': '조금 아쉬운 결정이다', '환불 되냐': '반등을 기다려 본다', '이거 누가 승인했냐': '조금 아쉬운 결정이다', '그 돈에 {n} 판다고? 정신 차려': '그 값에 보내긴 아쉽다', '{f} 주고 이게 뭐냐': '{f}만큼 해주길', '헐값 세일이다': '값이 좀 아쉽다', '통장 잔고 보고 울었다': '지갑이 가벼워졌다' };
  function reactions(d, r, all, c) {
    var sit = sitOf(d, r, all), L = LINES[sit] || LINES.normal, s = seed(r.k + '|' + sit);
    var sub = function (t) { if (c.mild && MILD[t]) t = MILD[t]; return t.replace(/\{n\}/g, lastName(r.n)).replace(/\{f\}/g, r.fee && !/^(자유|임대)/.test(r.fee) ? String(r.fee).replace(/ 판매$/, '') : '이 돈').replace(/\{c\}/g, r.to || r.from || '그쪽'); };
    var v0 = s % VOICES.length, good = L[0] + (s % 7) - 3;
    var lines = [[good >= 50 ? '#86efac' : '#93c5fd', VOICES[v0], sub(pick(L[1], s >>> 3))], ['#fca5a5', VOICES[(v0 + 3) % VOICES.length], sub(pick(L[2], s >>> 5))], ['#cbd5e1', VOICES[(v0 + 5) % VOICES.length], sub(pick(L[3], s >>> 7))]];
    if (good < 50) lines = [lines[1], lines[0], lines[2]];
    return { good: Math.max(4, Math.min(97, good)), lines: lines, sit: sit };
  }
  function lastName(n) { var p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[p.length - 1] : p[0] || ''; }

  // ── what the poster says ──
  function titleOf(r, sit) {
    if (r.t === 'in') return 'HERE WE GO';
    if (r.t === 'loan') return 'SEE YOU SOON';
    if (sit === 'legend') return 'LEGEND';
    if (sit === 'vetfree' || sit === 'free_out') return sit === 'vetfree' ? 'GOOD LUCK' : 'FAREWELL';
    return r.amt > 0 ? 'THANK YOU' : 'FAREWELL';
  }
  function ribbonOf(title) { return title === 'HERE WE GO' ? '' : title === 'SEE YOU SOON' ? 'ON LOAN' : title === 'LEGEND' ? 'LEGEND' : title === 'THANK YOU' ? 'THANK YOU' : 'FAREWELL'; }
  function ymd(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? m[1] + '.' + (+m[2]) + '.' + (+m[3]) : '';   /* cons-date-v1: 2026.3.5 */ }
  function shirtNo(d, r) { var p = ((d && d.squad) || []).filter(function (x) { return x.id != null && String(x.id) === String(r.id); })[0]; return p && p.number ? String(p.number) : ''; }

  // ── drawing ──
  function rr(x, X, Yp, w, h, rad) { x.beginPath(); x.moveTo(X + rad, Yp); x.arcTo(X + w, Yp, X + w, Yp + h, rad); x.arcTo(X + w, Yp + h, X, Yp + h, rad); x.arcTo(X, Yp + h, X, Yp, rad); x.arcTo(X, Yp, X + w, Yp, rad); x.closePath(); }
  function fitText(x, t, max) { t = String(t || ''); if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
  function bg(x, pal) {
    var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hex(pal.top)); g.addColorStop(0.5, hex(pal.c)); g.addColorStop(1, hex(pal.bot));
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,255,.07)'; for (var yy = 250; yy < 360; yy += 12) x.fillRect(0, yy, W, 5);
  }
  function drawCrest(x, art, pal) {
    if (!art) return;
    var w = art.round ? 251 : 295, h = w * art.cv.height / art.cv.width;
    x.save(); x.globalAlpha = pal.light ? 0.3 : 1; x.shadowColor = pal.light ? 'rgba(0,0,0,0)' : 'rgba(255,255,255,.5)'; x.shadowBlur = 8;
    // the very top of the crest sits under the tag/ribbon and the chip → that first band is a little softer
    if (!art.soft) { var t = document.createElement('canvas'); t.width = art.cv.width; t.height = art.cv.height; var tz = t.getContext('2d'); tz.drawImage(art.cv, 0, 0); tz.globalCompositeOperation = 'destination-out'; var band = t.height * 34 / h, g = tz.createLinearGradient(0, 0, 0, band); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); tz.fillStyle = g; tz.fillRect(0, 0, t.width, band); art.soft = t; }
    x.drawImage(art.soft, (W - w) / 2, 0, w, h); x.restore();
  }
  function drawFace(x, img, cxp, top, w, h) {
    var c = document.createElement('canvas'), k = 3; c.width = w * k; c.height = h * k; var z = c.getContext('2d');
    var s = Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
    z.drawImage(img, (c.width - iw) / 2, (c.height - ih) * 0.12, iw, ih);
    z.globalCompositeOperation = 'destination-in';
    z.save(); z.translate(c.width * 0.5, c.height * 0.36); z.scale(0.5 * c.width / (0.6 * c.height), 1);
    var R = 0.6 * c.height, g = z.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, '#000'); g.addColorStop(0.5, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
    z.fillStyle = g; z.fillRect(-c.width * 2, -c.height * 2, c.width * 4, c.height * 4); z.restore();
    x.drawImage(c, cxp - w / 2, top, w, h);
  }
  function drawFade(x) { var g = x.createLinearGradient(0, 170, 0, 360); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, 'rgba(0,0,0,.78)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(0, 170, W, H - 170); }
  function drawTag(x, rib, pal) {
    if (rib) {
      x.save(); x.translate(51, 52); x.rotate(-38 * Math.PI / 180); x.fillStyle = '#fff'; x.fillRect(-95, -10, 190, 20);
      x.fillStyle = pal.light ? '#111827' : hex(pal.c); x.font = '900 11px ' + FONT; x.textAlign = 'center'; x.textBaseline = 'middle';
      var t = rib.split('').join(String.fromCharCode(8202)); x.fillText(t, 0, 1); x.restore();
    } else {
      x.fillStyle = 'rgba(255,255,255,.9)'; x.font = 'italic 900 11px ' + FONT; x.textAlign = 'left'; x.textBaseline = 'top'; x.fillText('YAGOBI', 12, 10); x.fillText('속보', 12, 22);
    }
  }
  function drawChip(x, crest, date, ps) {
    x.font = '900 11px ' + FONT; var w1 = x.measureText(date).width; x.font = '700 10px ' + FONT; var w2 = x.measureText(ps).width;
    var w = 5 + 26 + 7 + Math.max(w1, w2) + 9, X0 = W - 10 - w;
    rr(x, X0, 10, w, 36, 18); x.fillStyle = 'rgba(2,6,23,.45)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; x.stroke();
    if (crest) x.drawImage(crest, X0 + 5, 15, 26, 26 * crest.naturalHeight / crest.naturalWidth > 26 ? 26 : 26 * crest.naturalHeight / crest.naturalWidth);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff'; x.font = '900 11px ' + FONT; x.fillText(date, X0 + 38, 26); x.fillStyle = '#bfdbfe'; x.font = '700 10px ' + FONT; x.fillText(ps, X0 + 38, 39);
  }
  function drawTitle(x, t, yb) {
    x.save(); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; var fs = 46; x.font = 'italic 900 ' + fs + 'px ' + TFONT;
    while (x.measureText(t).width > W - 18 && fs > 28) { fs -= 2; x.font = 'italic 900 ' + fs + 'px ' + TFONT; }
    x.translate(W / 2, yb); x.scale(1, 1.12); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 4; x.shadowOffsetY = 3; x.fillStyle = '#fff'; x.fillText(t, 0, 0); x.restore();
  }
  function drawLines(x, name, sub) {
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 13px ' + FONT; x.fillText(fitText(x, name, W - 20), W / 2, 297);
    x.fillStyle = '#cbd5e1'; x.font = '800 11px ' + FONT; x.fillText(fitText(x, sub, W - 16), W / 2, 315);
  }
  function drawFans(x, R) {
    var bh = 90, X0 = 10, Y0 = H - 10 - bh, w = W - 20;
    rr(x, X0, Y0, w, bh, 9); x.fillStyle = 'rgba(2,6,23,.75)'; x.fill(); x.strokeStyle = 'rgba(255,255,255,.12)'; x.stroke();
    var mw = w - 20, gw = Math.round(mw * R.good / 100);
    rr(x, X0 + 10, Y0 + 7, mw, 6, 3); x.save(); x.clip(); x.fillStyle = '#22c55e'; x.fillRect(X0 + 10, Y0 + 7, gw, 6); x.fillStyle = '#ef4444'; x.fillRect(X0 + 10 + gw, Y0 + 7, mw - gw, 6); x.restore();
    x.font = '800 10px ' + FONT; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#86efac'; x.fillText('좋아 ' + R.good, X0 + 10, Y0 + 24); x.textAlign = 'right'; x.fillStyle = '#fca5a5'; x.fillText('싫어 ' + (100 - R.good), X0 + w - 10, Y0 + 24);
    x.textAlign = 'left';
    R.lines.forEach(function (m, i) {
      var yy = Y0 + 42 + i * 17; x.font = '800 11.5px ' + FONT; x.fillStyle = m[0]; x.fillText(m[1], X0 + 10, yy);
      var nw = x.measureText(m[1]).width + 5; x.font = '500 11.5px ' + FONT; x.fillStyle = '#e2e8f0'; x.fillText(fitText(x, m[2], w - 20 - nw), X0 + 10 + nw, yy);
    });
  }
  // pp-grid-v1: sc = draw scale (grid tiles draw at screen size; 3.5× only for the big view and when saving)
  function makeCanvas(sc) { sc = sc || SC; var c = document.createElement('canvas'); c.width = Math.round(W * sc); c.height = Math.round(H * sc); var x = c.getContext('2d'); x.scale(sc, sc); return { c: c, x: x }; }

  function one(d, r, all, sc) {
    var c = cfg(), pal = palette(d), cv = makeCanvas(sc), x = cv.x, R = reactions(d, r, all, c), title = titleOf(r, R.sit);
    var nm = (r.n || '').toUpperCase(), num = shirtNo(d, r), wantFace = c.img === 'face' && r.id != null;
    return Promise.all([load('/img/crest'), wantFace ? load('/img/face/' + r.id) : Promise.resolve(null)]).then(function (got) {
      var crest = d.hasCrest === false ? null : got[0], face = got[1];
      var draw = function (shirtImg) {
        bg(x, pal); if (crest) drawCrest(x, crestArt(crest, pal.light), pal);
        if (face) drawFace(x, face, W / 2, 62, 190, 210);
        else if (shirtImg) { x.save(); x.shadowColor = 'rgba(0,0,0,.55)'; x.shadowBlur = 16; x.shadowOffsetY = 14; x.drawImage(shirtImg, W / 2 - 100, 64, 200, 242); x.restore(); }
        drawFade(x); drawTag(x, ribbonOf(title), pal);
        var pos = [r.pos, r.ag ? r.ag + '세' : ''].filter(Boolean).join(' · ');
        drawChip(x, crest, ymd(r.date) || String(d.season || ''), pos || (r.t === 'in' ? '영입' : '작별'));
        drawTitle(x, title, 270);
        var club = d.club || '';
        var sub = r.t === 'in' ? [(r.from ? r.from + ' → ' : '') + club, r.fee].filter(Boolean).join(' · ') : [club + ' → ' + (r.to || '?'), r.fee].filter(Boolean).join(' · ');
        drawLines(x, nm + (num ? ' · #' + num : ''), sub);
        if (c.fans !== '0') drawFans(x, R);
        x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.35)'; x.font = '700 7px ' + FONT; if (c.fans === '0') x.fillText('Yagobi · FM27', W - 10, H - 8);
        try { if (YG.mods && YG.mods.shop10) YG.mods.shop10.finish(x, W, H, FONT); } catch (e) { }   // shop10-v1 포스터 마감
        return cv.c;
      };
      if (face) return draw(null);
      return svgImg(shirtSvg(shirtOpts(pal, lastName(r.n), num, c))).then(draw);
    });
  }

  // Several signings: one poster, the most expensive big, the rest small (2–4 side by side, 5+ as a grid).
  function group(d, list, sc) {
    var c = cfg(), pal = palette(d), cv = makeCanvas(sc), x = cv.x;
    list = list.slice().sort(function (a, b) { return (b.amt || 0) - (a.amt || 0); }).slice(0, 9);
    var mo = list[0] && list[0].date ? +String(list[0].date).slice(5, 7) : 7, title = mo >= 1 && mo <= 3 ? 'WINTER SIGNINGS' : 'SUMMER SIGNINGS';
    var jobs = [load('/img/crest')].concat(list.map(function (r) { return c.img === 'face' && r.id != null ? load('/img/face/' + r.id) : Promise.resolve(null); }));
    return Promise.all(jobs).then(function (got) {
      var crest = d.hasCrest === false ? null : got[0], faces = got.slice(1);
      return Promise.all(list.map(function (r, i) { return faces[i] ? Promise.resolve(null) : svgImg(shirtSvg(shirtOpts(pal, lastName(r.n), shirtNo(d, r), c))); })).then(function (shirts) {
        bg(x, pal); if (crest) drawCrest(x, crestArt(crest, pal.light), pal);
        drawTag(x, '', pal); drawChip(x, crest, String(d.season || ''), list.length + '명 영입');
        var tile = function (r, i, X0, Y0, w, h, big) {
          rr(x, X0, Y0, w, h, 8); x.save(); x.clip(); x.fillStyle = 'rgba(2,6,23,.35)'; x.fillRect(X0, Y0, w, h);
          if (faces[i]) drawFace(x, faces[i], X0 + w / 2, Y0 + 2, w * 0.92, h * 0.86);
          else if (shirts[i]) x.drawImage(shirts[i], X0 + w * 0.12, Y0 + h * 0.06, w * 0.76, w * 0.76 * 1.21);
          var g = x.createLinearGradient(0, Y0 + h * 0.55, 0, Y0 + h); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.85)'); x.fillStyle = g; x.fillRect(X0, Y0, w, h);
          x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 ' + (big ? 12 : 9.5) + 'px ' + FONT; x.fillText(fitText(x, lastName(r.n).toUpperCase(), w - 6), X0 + w / 2, Y0 + h - (big ? 20 : 15));
          x.fillStyle = '#cbd5e1'; x.font = '700 ' + (big ? 10 : 8.5) + 'px ' + FONT; x.fillText(fitText(x, r.fee || '', w - 6), X0 + w / 2, Y0 + h - (big ? 7 : 5));
          x.restore(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 1; rr(x, X0, Y0, w, h, 8); x.stroke();
        };
        var n = list.length, top = 66, area = 300;
        if (n <= 4) { var gap = 8, w = (W - 24 - gap * (n - 1)) / n; list.forEach(function (r, i) { tile(r, i, 12 + i * (w + gap), top + 20, w, Math.min(area - 40, w * 1.6), n <= 2); }); }
        else {
          tile(list[0], 0, 12, top, 140, 226, true);
          var rest = list.slice(1), cols = 2, sw = (W - 24 - 140 - 8 - 8) / cols, rows = Math.ceil(rest.length / cols), sh = Math.min(110, (226 - 8 * (rows - 1)) / rows);
          rest.forEach(function (r, j) { tile(r, j + 1, 12 + 148 + (j % cols) * (sw + 8), top + Math.floor(j / cols) * (sh + 8), sw, sh, false); });
        }
        var g2 = x.createLinearGradient(0, 300, 0, H); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.4, 'rgba(0,0,0,.7)'); x.fillStyle = g2; x.fillRect(0, 300, W, H - 300);
        drawTitle(x, title, 352);
        var tot = list.reduce(function (t, r) { return t + (r.amt || 0); }, 0);
        x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '900 13px ' + FONT; x.fillText((d.club || '') + ' · ' + (d.season || ''), W / 2, 380);
        x.fillStyle = '#cbd5e1'; x.font = '800 11px ' + FONT; x.fillText(n + '명' + (tot && window.YG_LG ? ' · 총 ' + window.YG_LG().moneyRaw(d, tot) : ''), W / 2, 398);
        x.textAlign = 'right'; x.fillStyle = 'rgba(255,255,255,.35)'; x.font = '700 7px ' + FONT; x.fillText('Yagobi · FM27', W - 10, H - 8);
        try { if (YG.mods && YG.mods.shop10) YG.mods.shop10.finish(x, W, H, FONT); } catch (e) { }   // shop10-v1 포스터 마감
        return cv.c;
      });
    });
  }

  // ── the window (pp-grid-v1, jacob 12-14 "사진만 + 구석 설정 + 8장까지 한 창") ──
  // one poster → the poster alone + a slim rail (⚙ 💾 📋 ✕); ⚙ slides the settings out on the right.
  // 2+ posters → one window, up to 8 at a time in an auto grid (biggest poster that fits, fewest empty cells);
  // hover → ⤢ 💾 📋, click → big view with ‹ ›; 전부 저장 / 골라서 저장. Grid tiles draw at screen size, 3.5× only for the big view / saving.
  var PER = 8, GEAR = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.17V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 7.2 19.7l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3.2 14H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.3 7.2l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 10 3.2V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.17l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 20.8 10H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';
  var L = 'var(--line,var(--uin13, #2a3342))', SOFT = 'var(--soft,var(--uin10, #1b2230))', INK = 'var(--ink,var(--uin37, #e2e8f0))', MUT = 'var(--muted,var(--uin28, #94a3b8))', ACC = 'var(--acc,var(--uic9_13_2, #4f8dff))';
  var CSS = '.ypo-wrap{position:fixed;inset:0;z-index:9500;display:grid;place-items:center;padding:44px 0 12px;box-sizing:border-box;background:rgba(var(--uin5r, 5, 8, 16), .62);backdrop-filter:blur(3px)}'
    + '.ypo{position:relative;display:flex;max-width:96vw;max-height:calc(100vh - 56px);border-radius:14px;background:var(--card,var(--uin9, #141a24));border:1px solid ' + L + ';box-shadow:0 30px 80px rgba(0,0,0,.6)}'
    + '.ypo-one{padding:12px;gap:8px;align-items:flex-start}'
    + '.ypo-pv{position:relative;flex:none;aspect-ratio:310/466;border-radius:10px;overflow:hidden;background:var(--uin7, #0b1020);display:grid;place-items:center;color:' + MUT + ';font-size:12px}.ypo-pv canvas{width:100%;height:100%;display:block}'
    + '.ypo-rail{display:flex;flex-direction:column;gap:6px}'
    + '.ypo-b{width:32px;height:32px;flex:none;display:grid;place-items:center;font:inherit;font-size:14px;border-radius:8px;border:1px solid ' + L + ';background:' + SOFT + ';color:' + INK + ';cursor:pointer;padding:0}.ypo-b:hover{border-color:' + ACC + '}.ypo-b.on{border-color:' + ACC + ';color:' + ACC + '}'
    + '.ypo-side{display:none;width:250px;flex:none;flex-direction:column;gap:11px;font-size:13px;padding:2px 4px 2px 6px;overflow:auto;max-height:calc(100vh - 82px)}.ypo.on .ypo-side{display:flex}'
    + '.ypo-side h3{margin:0;font-size:15px}.ypo-side small{color:' + MUT + ';font-size:11.5px;line-height:1.4}'
    + '.ypo-row b{display:block;font-size:12px;color:' + MUT + ';margin-bottom:5px}.ypo-seg{display:flex;flex-wrap:wrap;gap:5px}.ypo-seg button{font:inherit;font-size:12px;font-weight:750;padding:5px 9px;border-radius:8px;border:1px solid ' + L + ';background:' + SOFT + ';color:' + INK + ';cursor:pointer}.ypo-seg button.on{border-color:' + ACC + ';box-shadow:0 0 0 1px ' + ACC + ' inset}'
    + '.ypo-side select{font:inherit;font-size:12.5px;padding:5px 8px;border-radius:8px;border:1px solid ' + L + ';background:' + SOFT + ';color:' + INK + ';width:100%;margin-top:6px}'
    + '.ypo-g{flex-direction:column}.ypo-hd{display:flex;align-items:center;gap:8px;padding:9px 10px 9px 14px;border-bottom:1px solid ' + L + ';font-size:13px;white-space:nowrap}.ypo-hd h3{margin:0;font-size:14.5px}.ypo-hd .mut{color:' + MUT + ';font-size:12px;overflow:hidden;text-overflow:ellipsis}.ypo-hd .sp{flex:1}'
    + '.ypo-p{font:inherit;font-size:12.5px;font-weight:800;padding:6px 11px;border-radius:9px;border:1px solid ' + L + ';background:' + SOFT + ';color:' + INK + ';cursor:pointer;white-space:nowrap}.ypo-p.pri{background:' + ACC + ';border-color:' + ACC + ';color:var(--on-acc,#fff)}.ypo-p:disabled{opacity:.45;cursor:default}'
    + '.ypo-bd{display:flex;justify-content:center;min-height:0;padding:12px;gap:12px}.ypo-grid{display:grid;gap:10px;align-content:center;justify-content:center}'
    + '.ypo-t{cursor:zoom-in}.ypo-t:hover{outline:2px solid ' + ACC + ';outline-offset:2px}.ypo-tt{position:absolute;top:6px;right:6px;display:none;gap:4px}.ypo-t:hover .ypo-tt{display:flex}.ypo-tt .ypo-b{width:28px;height:28px;font-size:13px;background:rgba(10,10,10,.7);border-color:rgba(255,255,255,.2);color:#fff}'
    + '.ypo-ck{position:absolute;left:6px;top:6px;width:22px;height:22px;border-radius:6px;background:rgba(0,0,0,.6);border:1.5px solid rgba(255,255,255,.65);display:grid;place-items:center;font-size:13px;font-weight:900;color:#111}.ypo-ck.on{background:' + ACC + ';border-color:#fff;box-shadow:0 0 0 2px rgba(0,0,0,.65)}.ypo-picking .ypo-t{cursor:pointer}.ypo-t.off canvas{opacity:.4}'
    + '.ypo-fz{display:flex;align-items:center;gap:10px}.ypo-nav{width:34px;height:60px;border-radius:9px;border:1px solid ' + L + ';background:' + SOFT + ';color:' + INK + ';font:inherit;font-size:22px;font-weight:800;cursor:pointer}.ypo-nav:disabled{opacity:.3;cursor:default}';
  function css() { if (document.getElementById('ypo-css')) return; var s = document.createElement('style'); s.id = 'ypo-css'; s.textContent = CSS; document.head.appendChild(s); }
  var CUR = null;
  function seg(k, opts) { var v = cfg()[k]; return '<div class="ypo-seg">' + opts.map(function (o) { return '<button type="button" data-ypo="' + k + ':' + o[0] + '" class="' + (String(v) === String(o[0]) ? 'on' : '') + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
  function side() {
    var c = cfg(), many = CUR.items.length > 1;
    return '<h3>포스터 설정</h3><small>' + (many ? '모든 포스터에 같이 적용돼요. ' : '') + '잘한 이적이든 아니든 포스터는 같고, 팬 반응만 달라요.</small>'
      + '<div class="ypo-row"><b>선수 그림</b>' + seg('img', [['face', '얼굴 사진'], ['shirt', '등판 유니폼']]) + '<small>얼굴 사진이 없는 선수(생성 선수 등)는 자동으로 등판 유니폼</small></div>'
      + '<div class="ypo-row"><b>유니폼</b>' + seg('kit', [['home', '홈'], ['away', '원정']]) + '<select data-ypopat="1">' + PATS.map(function (p) { return '<option value="' + p[0] + '"' + (c.pat === p[0] ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select></div>'
      + '<div class="ypo-row"><b>팬 반응</b>' + seg('fans', [['3', '3줄'], ['0', '끄기']]).replace(/<\/div>$/, '') + '<button type="button" data-ypo="mild:' + (c.mild ? '0' : '1') + '" class="' + (c.mild ? 'on' : '') + '">순하게</button></div></div>'
      + '<small>' + (CUR.today ? 'FM이 오늘 이적을 마무리했어요. ' : '') + '이적 장부 📸에서 언제든 다시 만들 수 있어요 · 설정 › 팝업 › 📸 이적 포스터로 끌 수 있어요.</small>';
  }
  function lab(r) { return r.t === 'in' ? '영입 포스터' : r.t === 'loan' ? '임대 포스터' : '작별 포스터'; }
  function itemAt(i) { return i === -1 ? null : CUR.items[i]; }   // -1 = the 'all in one' group poster
  function render(i, sc) { return i === -1 ? group(CUR.d, CUR.items, sc) : one(CUR.d, CUR.items[i], CUR.all, sc); }
  function fileOf(i) { var r = itemAt(i); return 'Yagobi_' + String(r ? r.n + '_' + (r.t === 'in' ? 'in' : r.t === 'loan' ? 'loan' : 'out') : (CUR.d.season || '') + ' 영입').replace(/[\\/:*?"<>|]/g, '') + '.png'; }
  function bigH(head) { return Math.max(300, Math.min(innerHeight - 56 - 26 - (head ? 52 : 0), 760)); }   // 44 px top room: the app's 🐞 오류 신고 button sits there
  // grid: biggest poster height for n tiles in aw × ah; prefer fewer empty cells when sizes are close
  function fit(n, aw, ah, gap) {
    var best = null; for (var c = 1; c <= n; c++) { var r = Math.ceil(n / c), h = Math.min((ah - gap * (r - 1)) / r, (aw - gap * (c - 1)) / c * H / W), e = r * c - n; if (!best || h > best.h * 1.03 || (h > best.h * 0.97 && e < best.e)) best = { c: c, r: r, h: Math.floor(h), e: e }; }
    return best;
  }
  function pageItems() { var s = CUR.pg * PER; return CUR.items.slice(s, s + PER).map(function (r, j) { return s + j; }); }
  function head() {
    var n = CUR.items.length, pages = Math.ceil(n / PER), x = '<button type="button" class="ypo-b' + (CUR.side ? ' on' : '') + '" data-ypo-gear="1" title="포스터 설정">' + GEAR + '</button><button type="button" class="ypo-b" data-ypo-close="1" title="닫기 (Esc)">✕</button>';
    if (CUR.fi != null) {
      var cnt = CUR.fi === -1 ? '한 장으로' : (CUR.fi + 1) + ' / ' + n;
      return '<button type="button" class="ypo-p" data-ypo-back="1" data-close="1" title="모아 보기로 (Esc)">‹ ' + (n > PER ? '모아 보기' : n + '장 모아 보기') + '</button><h3>' + cnt + '</h3><span class="mut">' + esc(CUR.fi === -1 ? '이번 시즌 영입 한 장' : lab(CUR.items[CUR.fi]) + ' · ' + (CUR.items[CUR.fi].n || '')) + '</span><span class="sp"></span>'
        + '<button type="button" class="ypo-p pri" data-ypo-save="' + CUR.fi + '">💾 이 장 저장</button><button type="button" class="ypo-p" data-ypo-copy="' + CUR.fi + '">📋 복사</button>' + x;
    }
    var pk = CUR.pick ? CUR.sel : null, ns = pk ? Object.keys(pk).length : n;
    return '<h3>📸 ' + esc(CUR.title) + '</h3><span class="mut">' + esc(CUR.sub) + (CUR.pick ? '' : ' · 누르면 크게') + '</span><span class="sp"></span>'
      + (pages > 1 ? '<button type="button" class="ypo-p" data-ypo-pg="-1"' + (CUR.pg ? '' : ' disabled') + '>‹</button><b style="font-variant-numeric:tabular-nums">' + (CUR.pg + 1) + '/' + pages + '</b><button type="button" class="ypo-p" data-ypo-pg="1"' + (CUR.pg < pages - 1 ? '' : ' disabled') + '>›</button>' : '')
      + (CUR.grp ? '<button type="button" class="ypo-p" data-ypo-open="-1" title="영입 전부를 한 장에">🖼 한 장으로</button>' : '')
      + (CUR.pick ? '<button type="button" class="ypo-p" data-ypo-all="1">' + (ns === n ? '전부 해제' : '전부 선택') + '</button><button type="button" class="ypo-p" data-ypo-pick="0">고르기 끝</button>' : '<button type="button" class="ypo-p" data-ypo-pick="1">☑ 골라서 저장</button>')
      + '<button type="button" class="ypo-p pri" data-ypo-saveall="1"' + (ns && !CUR.saving ? '' : ' disabled') + '>💾 ' + (CUR.saving ? '저장 중…' : CUR.pick ? '고른 ' + ns + '장 저장' : '전부 저장 (' + n + '장)') + '</button>' + x;
  }
  function tileSc(w) { return Math.min(2, Math.max(1, Math.ceil((w * (window.devicePixelRatio || 1) / W - 0.06) * 2) / 2)); }
  function canvasInto(box, i, sc) {
    var key = i + '|' + sc + '|' + CUR.ver, have = CUR.th[key];
    var put = function (cv) { if (!CUR || !box.isConnected) return; var old = box.querySelector('canvas'); if (old === cv) return; if (old) old.remove(); box.insertBefore(cv, box.firstChild); var t = box.querySelector('.ypo-ld'); if (t) t.remove(); };
    if (have) { have.then(put); return have; }
    if (sc === SC) Object.keys(CUR.th).forEach(function (k) { if (k.split('|')[1] === String(SC)) delete CUR.th[k]; });   // one 3.5× copy at a time (~7 MB each)
    var p = CUR.th[key] = render(i, sc); p.then(put, function (e) { box.textContent = '이미지를 만들지 못했어요'; try { Y.modDiag && Y.modDiag('poster', e); } catch (x) { } });
    return p;
  }
  function draw() {
    var w = document.getElementById('ypo'); if (!w || !CUR) return;
    var many = CUR.items.length > 1, el = w.firstChild;
    if (!many) {
      el.className = 'ypo ypo-one' + (CUR.side ? ' on' : '');
      el.innerHTML = '<div class="ypo-pv" style="height:' + bigH(false) + 'px"><span class="ypo-ld">만드는 중…</span></div><div class="ypo-rail"><button type="button" class="ypo-b' + (CUR.side ? ' on' : '') + '" data-ypo-gear="1" title="포스터 설정">' + GEAR + '</button><button type="button" class="ypo-b" data-ypo-save="0" title="PNG로 저장">💾</button><button type="button" class="ypo-b" data-ypo-copy="0" title="복사">📋</button><button type="button" class="ypo-b" data-ypo-close="1" title="닫기 (Esc)">✕</button></div><div class="ypo-side">' + side() + '</div>';
      canvasInto(el.querySelector('.ypo-pv'), 0, SC); return;
    }
    el.className = 'ypo ypo-g' + (CUR.side ? ' on' : '') + (CUR.pick ? ' ypo-picking' : '');
    var body;
    if (CUR.fi != null) {
      var i = CUR.fi, last = CUR.items.length - 1;
      body = '<div class="ypo-fz"><button type="button" class="ypo-nav" data-ypo-step="-1"' + (i > 0 ? '' : ' disabled') + '>‹</button><div class="ypo-pv" style="height:' + bigH(true) + 'px"><span class="ypo-ld">만드는 중…</span></div><button type="button" class="ypo-nav" data-ypo-step="1"' + (i >= 0 && i < last ? '' : ' disabled') + '>›</button></div>';
    } else body = '<div class="ypo-grid"></div>';
    el.innerHTML = '<div class="ypo-hd">' + head() + '</div><div class="ypo-bd">' + body + '<div class="ypo-side">' + side() + '</div></div>';
    if (CUR.fi != null) { canvasInto(el.querySelector('.ypo-pv'), CUR.fi, SC); return; }
    var g = el.querySelector('.ypo-grid'), ids = pageItems(), f = fit(ids.length, Math.min(innerWidth * 0.96, 1880) - 26 - (CUR.side ? 262 : 0), innerHeight - 56 - 52 - 26, 10), tw = Math.floor(f.h * W / H), sc = tileSc(tw);
    g.style.gridTemplateColumns = 'repeat(' + f.c + ',' + tw + 'px)';
    g.innerHTML = ids.map(function (i) {
      var on = !CUR.pick || CUR.sel[i];
      return '<div class="ypo-pv ypo-t' + (on ? '' : ' off') + '" data-ypo-tile="' + i + '" style="height:' + f.h + 'px"><span class="ypo-ld">만드는 중…</span>'
        + (CUR.pick ? '<span class="ypo-ck' + (on ? ' on' : '') + '">' + (on ? '✓' : '') + '</span>' : '<span class="ypo-tt"><button type="button" class="ypo-b" data-ypo-open="' + i + '" title="크게">⤢</button><button type="button" class="ypo-b" data-ypo-save="' + i + '" title="이 장 저장">💾</button><button type="button" class="ypo-b" data-ypo-copy="' + i + '" title="복사">📋</button></span>') + '</div>';
    }).join('');
    // tiles one after another (not 8 at once) so the window opens without a stall
    var q = ids.slice(), next = function () { if (!CUR || !q.length) return; var i = q.shift(), box = g.querySelector('[data-ypo-tile="' + i + '"]'); if (!box) return; canvasInto(box, i, sc).then(next, next); };
    next();
  }
  var rzT = 0; function onResize() { clearTimeout(rzT); rzT = setTimeout(draw, 160); }
  function start(o) {
    css(); close();
    CUR = { d: o.d, all: o.all || [], items: o.items, title: o.title || '', sub: o.sub || '', today: !!o.today, grp: !!o.grp, fi: o.items.length > 1 ? null : 0, pg: 0, side: false, pick: false, sel: {}, th: {}, ver: 0 };
    var w = document.createElement('div'); w.className = 'ypo-wrap'; w.id = 'ypo';
    w.innerHTML = '<div class="ypo" role="dialog" aria-label="포스터"></div>';
    document.body.appendChild(w); window.addEventListener('resize', onResize); draw();
  }
  // tf-post-v1: q = the day's completed moves → one window (deadline day stays one pop-up); now a grid when 2+
  function open(d, r, all, q) {
    var items = q && q.length > 1 ? q.slice() : [r], dt = ymd(r && r.date);
    start({ d: d, all: all, items: items, today: !!(q && q.length), title: q && q.length > 1 ? '오늘 확정된 이적 ' + items.length + '건' : lab(r), sub: dt });
    if (CUR && items.length > 1) { var k = items.indexOf(r); if (k > 0) { CUR.pg = Math.floor(k / PER); draw(); } }
  }
  function openGroup(d, list) {
    if (!list || !list.length) return; if (list.length === 1) return open(d, list[0], list);
    var items = list.slice().sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')); });
    start({ d: d, all: list, items: items, grp: true, title: '이번 시즌 영입 ' + items.length + '명', sub: String(d.season || '') });
  }
  function close() { var w = document.getElementById('ypo'); if (w) w.remove(); window.removeEventListener('resize', onResize); CUR = null; }
  function download(cv, name) { return new Promise(function (ok) { cv.toBlob(function (blob) { if (!blob) return ok(); var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); ok(); }, 400); }, 'image/png'); }); }
  function full(i) { var k = i + '|' + SC + '|' + CUR.ver; return CUR.th[k] || render(i, SC); }   // saving never keeps the 3.5× copies of grid tiles
  function saveOne(i, btn) { var c = CUR, ic = btn.classList.contains('ypo-b'); btn.textContent = '…'; full(i).then(function (cv) { return download(cv, fileOf(i)); }).then(function () { if (c === CUR && btn.isConnected) btn.textContent = ic ? '✓' : '✓ 저장됨'; }); }
  function copyOne(i, btn) {
    full(i).then(function (cv) { cv.toBlob(function (blob) { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]).then(function () { btn.textContent = btn.classList.contains('ypo-b') ? '✓' : '✓ 복사됨'; }, function () { btn.textContent = '복사 안 됨'; }); } catch (er) { btn.textContent = '복사 안 됨'; } }, 'image/png'); });
  }
  function saveAll(btn) {
    if (CUR.saving) return; var c = CUR, ids = CUR.items.map(function (r, i) { return i; }).filter(function (i) { return !c.pick || c.sel[i]; }), k = 0;
    c.saving = true; btn.disabled = true;
    var step = function () { if (CUR !== c) return; btn = document.querySelector('[data-ypo-saveall]') || btn; if (k >= ids.length) { c.saving = false; btn.textContent = '✓ ' + ids.length + '장 저장됨'; setTimeout(function () { if (CUR === c) draw(); }, 1600); return; }
      btn.textContent = '저장 중 ' + (k + 1) + '/' + ids.length + '…'; var i = ids[k++]; full(i).then(function (cv) { return download(cv, fileOf(i)); }).then(step, step); };
    step();
  }
  document.addEventListener('click', function (e) {
    if (!CUR || !e.target.closest) return; var b, t = e.target;
    if (t.id === 'ypo' || t.closest('[data-ypo-close]')) { close(); return; }
    if (t.closest('[data-ypo-gear]')) { CUR.side = !CUR.side; draw(); return; }
    if ((b = t.closest('[data-ypo-save]'))) { saveOne(+b.getAttribute('data-ypo-save'), b); return; }
    if ((b = t.closest('[data-ypo-copy]'))) { copyOne(+b.getAttribute('data-ypo-copy'), b); return; }
    if ((b = t.closest('[data-ypo-saveall]'))) { saveAll(b); return; }
    if ((b = t.closest('[data-ypo-open]'))) { CUR.fi = +b.getAttribute('data-ypo-open'); draw(); return; }
    if (t.closest('[data-ypo-back]')) { if (CUR.fi >= 0) CUR.pg = Math.floor(CUR.fi / PER); CUR.fi = null; draw(); return; }
    if ((b = t.closest('[data-ypo-step]'))) { var j = CUR.fi + (+b.getAttribute('data-ypo-step')); if (j >= 0 && j < CUR.items.length) { CUR.fi = j; draw(); } return; }
    if ((b = t.closest('[data-ypo-pg]'))) { var p2 = CUR.pg + (+b.getAttribute('data-ypo-pg')); if (p2 >= 0 && p2 * PER < CUR.items.length) { CUR.pg = p2; draw(); } return; }
    if ((b = t.closest('[data-ypo-pick]'))) { CUR.pick = b.getAttribute('data-ypo-pick') === '1'; CUR.sel = {}; if (CUR.pick) CUR.items.forEach(function (r, i) { CUR.sel[i] = 1; }); draw(); return; }
    if (t.closest('[data-ypo-all]')) { var allOn = Object.keys(CUR.sel).length === CUR.items.length; CUR.sel = {}; if (!allOn) CUR.items.forEach(function (r, i) { CUR.sel[i] = 1; }); draw(); return; }
    if ((b = t.closest('[data-ypo-tile]'))) { var ti = +b.getAttribute('data-ypo-tile'); if (CUR.pick) { if (CUR.sel[ti]) delete CUR.sel[ti]; else CUR.sel[ti] = 1; draw(); } else { CUR.fi = ti; draw(); } return; }
    if ((b = t.closest('[data-ypo]'))) { var kv = b.getAttribute('data-ypo').split(':'); setCfg(kv[0], kv[0] === 'mild' ? kv[1] === '1' : kv[1]); CUR.ver++; CUR.th = {}; draw(); return; }
  });
  document.addEventListener('change', function (e) { var s = e.target.closest && e.target.closest('[data-ypopat]'); if (!s || !CUR) return; setCfg('pat', s.value); CUR.ver++; CUR.th = {}; draw(); });
  // Esc in the big view → back to the grid (capture: the app's 'Esc closes the top window' helpers run later and see defaultPrevented)
  window.addEventListener('keydown', function (e) {
    if (CUR && CUR.pick && CUR.fi == null && e.key === 'Escape' && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); CUR.pick = false; CUR.sel = {}; draw(); return; }   // Esc ends 고르기 first
    if (!CUR || CUR.fi == null || CUR.items.length < 2) return;
    if (e.key === 'Escape' && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); if (CUR.fi >= 0) CUR.pg = Math.floor(CUR.fi / PER); CUR.fi = null; draw(); return; }
    if (CUR.fi >= 0 && !/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName || '') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { var j = CUR.fi + (e.key === 'ArrowLeft' ? -1 : 1); if (j >= 0 && j < CUR.items.length) { e.preventDefault(); CUR.fi = j; draw(); } }
  }, true);
  document.addEventListener('keydown', function (e) { if (CUR && e.key === 'Escape' && !e.defaultPrevented) close(); });
  Y.mods.poster = { open: open, openGroup: openGroup, render: one, renderGroup: group, reactions: reactions, shirtSvg: shirtSvg };
})();
