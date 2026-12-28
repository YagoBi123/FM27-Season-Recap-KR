/* momentfx-v1 (jacob 12-22 "좋다 다 만들어보고 더 종류 만들어보자" + "ㅇㅇ 다만들어바"): plays the win, title/promotion, MOM and save
   scenes in the coin shop. The art is the same pack FM draws from (/moment-<id>.bin, embedded once in the DLL). MomentArt.cs +
   ReportPanel.InFmMoment.cs are the other half: a change in the pack format or in the motion belongs in both. The packs are drawn by
   dev/momentfx/build.js. Nothing is loaded or drawn until a preview asks for it. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {}; Y.mods = Y.mods || {};
  var W = 1280, H = 720, packs = {};
  function load(id) {
    return packs[id] || (packs[id] = fetch('/moment-' + id + '.bin').then(function (r) {
      if (!r.ok) throw new Error('moment ' + id);
      return new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer();
    }).then(parse).then(share).catch(function (e) { delete packs[id]; throw e; }));
  }
  // 'MX1' + json length + json, then per sprite: colour count, rows (r g b a w1 w2), one index byte per pixel.
  function parse(buf) {
    var b = new Uint8Array(buf), len = b[3] | b[4] << 8 | b[5] << 16, spec = JSON.parse(new TextDecoder().decode(b.subarray(6, 6 + len))), at = 6 + len;
    spec.art = {};
    spec.sprites.forEach(function (s) {
      var n = b[at++] + 1, a = { w: s[1], h: s[2], at: s, pal: b.subarray(at, at + n * 6) };
      at += n * 6; a.px = b.subarray(at, at + a.w * a.h); at += a.w * a.h; spec.art[s[0]] = a;
    });
    return spec;
  }
  // pack-share-v1: what the scenes of one competition have in common lies once, in moment-<set>x.bin: share = [that pack, picture, picture …].
  function share(spec) {
    var take = spec.share; if (!take) return spec;
    return load(take[0]).then(function (all) { take.slice(1).forEach(function (n) { spec.art[n] = all.art[n]; }); return spec; });
  }
  function paint(a, c, d) {
    var cv = document.createElement('canvas'), out, P = a.pal; cv.width = a.w; cv.height = a.h;
    out = new ImageData(a.w, a.h);
    for (var i = 0; i < a.px.length; i++) {
      var p = a.px[i] * 6; if (!P[p + 3]) continue;
      for (var k = 0; k < 3; k++) out.data[i * 4 + k] = P[p + k] + (c[k] * P[p + 4] + d[k] * P[p + 5]) / 255;
      out.data[i * 4 + 3] = P[p + 3];
    }
    cv.getContext('2d').putImageData(out, 0, 0); return cv;
  }
  function rgb(v) { var n = parseInt(String(v || '').replace('#', ''), 16) || 0; return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  // Straight lines between keys: [frame, value, frame, value …], 60 frames a second.
  function key(k, f, def) {
    if (!k) return def;
    var n = k.length; if (f <= k[0]) return k[1]; if (f >= k[n - 2]) return k[n - 1];
    var lo = 0, hi = n / 2 - 1; while (hi - lo > 1) { var m = lo + hi >> 1; if (k[m * 2] <= f) lo = m; else hi = m; }
    return k[lo * 2 + 1] + (k[hi * 2 + 1] - k[lo * 2 + 1]) * (f - k[lo * 2]) / (k[hi * 2] - k[lo * 2]);
  }
  function wanted(f, on) { return !f || (f[0] === '!' ? !on[f.slice(1)] : !!on[f]); }
  // data: {club:'#…', text:{home, away, club, comp, line, sub …}, num:{h, a, no}, img:{h, a, u, p, t}}. A mark is any text or number that is there.
  function marks(data) { var on = {}, k; for (k in data.text) if (data.text[k]) on[k] = 1; for (k in data.on || {}) if (data.on[k]) on[k] = 1; if (data.img) { if (data.img.p) on.face = 1; if (data.img.l) on.logo = 1; if (data.img.t) on.tro = 1; } return on; }
  // How wide a line is, in em: enough to shrink a long name before it is drawn. Same table in MomentArt.cs.
  function em(s) { var w = 0; for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); w += c >= 0x1100 ? .92 : c === 32 || c === 46 || c === 44 || c === 39 ? .28 : c >= 65 && c <= 90 ? .68 : c === 0xb7 ? .3 : .57; } return w; }
  function draw(x, spec, data, t, view) {
    var f = t * 60, on = data.marks || (data.marks = marks(data)), pics = data.pics || (data.pics = {}), club = rgb(data.club || '#d5122e'), dark = club.map(function (v) { return v * .66; });
    function pic(n) { return pics[n] || (pics[n] = paint(spec.art[n], club, dark)); }
    function one(n) {
      if (!wanted(n.f, on)) return;
      var k = n.t || {}, o = key(k.o, f, 100) / 100; if (o < .01) return;
      var tx = key(k.x, f, 0) / 2, ty = key(k.y, f, 0) / 2, r = key(k.r, f, 0) / 573, sx = key(k.sx, f, 500) / 500, sy = key(k.sy, f, 500) / 500, sh = key(k.k, f, 0) / 1000;
      x.save(); x.globalAlpha *= o;
      var bx = n.x || 0, by = n.y || 0, px = bx + (n.p ? n.p[0] : (n.w || 0) / 2), py = by + (n.p ? n.p[1] : (n.k === 'n' ? 0 : (n.h || 0) / 2));
      if (n.k === 'n') px = bx;
      x.translate(px + tx, py + ty); if (r) x.rotate(r); if (sh) x.transform(1, sh, 0, 1, 0, 0); if (sx !== 1 || sy !== 1) x.scale(sx, sy); x.translate(-px, -py);
      var z = on.half && n.hz || on.wide && n.wz; if (z) { x.translate(px + z[1], py + z[2]); x.scale(z[0], z[0]); x.translate(-px, -py); }   // moment-wide-v1, moment-pair-v1
      if (n.k === 'g') n.c.forEach(one);
      else if (n.k === 'x') { x.beginPath(); x.rect(bx, by, n.w, n.h); x.clip(); x.translate(bx, by); n.c.forEach(one); }
      else if (n.k === 's') {
        var a = pic(n.n), u = n.u, full = n.full && view;
        if (full) x.drawImage(a, view.x, view.y, view.w, view.h); else if (u) x.drawImage(a, u[0] / 1e4 * a.width, 0, u[1] / 1e4 * a.width, a.height, bx, by, n.w, n.h); else x.drawImage(a, bx, by, n.w, n.h);
      } else if (n.k === 'c') { var im = data.img && data.img[n.v]; if (im && im.width) { var q = Math.min(n.w / im.width, n.h / im.height); x.drawImage(im, bx + (n.w - im.width * q) / 2, by + (n.h - im.height * q) / 2, im.width * q, im.height * q); } }
      else if (n.k === 'n') {
        var s = data.num && data.num[n.v]; if (s == null) { x.restore(); return; } s = String(s);
        for (var i = 0; i < s.length; i++) { var m = spec.art[n.n + s[i]].at; x.drawImage(pic(n.n + s[i]), bx + (i - (s.length - 1) / 2) * n.w + m[3] * n.h, by + m[4] * n.h, m[5] * n.h, m[6] * n.h); }
      } else if (n.k === 't') {
        var line = data.text[n.v]; if (line) {
          line = String(line); var fs = Math.min(n.fs, n.w / em(line)); x.font = '800 ' + fs + "px YgLatin,Pretendard,P,'Malgun Gothic',sans-serif"; x.fillStyle = n.c; x.textBaseline = 'middle'; x.textAlign = n.al === 'l' ? 'left' : n.al === 'r' ? 'right' : 'center';
          x.fillText(line, n.al === 'l' ? bx : n.al === 'r' ? bx + n.w : bx + n.w / 2, by + n.h / 2 + fs * .04);
        }
      }
      x.restore();
    }
    spec.nodes.forEach(one);
  }
  // A canvas shows the scene whole; the background layers fill it to the edge.
  function show(cv, spec, data, t) {
    var x = cv.getContext('2d'), z = Math.min(cv.width / W, cv.height / H); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    var ox = (cv.width - W * z) / 2, oy = (cv.height - H * z) / 2; x.setTransform(z, 0, 0, z, ox, oy); x.globalAlpha = 1; x.imageSmoothingQuality = 'high';
    draw(x, spec, data, t, { x: -ox / z, y: -oy / z, w: cv.width / z, h: cv.height / z });
  }
  // ---- coin shop ----
  // Tiles show one still picture, painted once and kept. Only the big preview moves, and it goes through the cases: a plain win, a first leg,
  // a second leg on aggregate, a shoot-out … A MOM is shown with the shirt, because most players have no photo.
  var AT = { scarf: 3, stamp: 3, fire: 3.2, bus: 2.8, flag: 2.8, magnet: 3.6, drum: 3.2, lift: 4, grave: 5.2, table: 4.6, star: 4.4, cast: 4.6, parade: 3.6, peak: 4.4, card: 3.4, stage: 3.6, mag: 3.4, glove: 1.4, shut: 1.5, octo: 1.6,
    crsts: 1.3, hanjis: 1.4, pures: 1.4, dlabs: 1.4, metros: 1.4, isles: 1.4, novas: 1.4, fcuts: 1.4, terms: 1.4, termw: 2.6, termc: 4, islew: 2.6, novaw: 2.6, fcutw: 2.6, islec: 4, novac: 4, fcutc: 4, crstw: 2.6, hanjiw: 2.6, purew: 2.6, dlabw: 2.6, metrow: 2.6, crstc: 4, hanjic: 4.4, purec: 4, dlabc: 4, metroc: 4,
    phones: 3, cannon: 1.2, deliver: 3, bell: 2.6, balcony: 3.4, mural: 4, ring: 3.4, plane: 3.4, frame: 3, throne: 3, astro: 3.2, jumbo: 3, hat: 3, fort: 3, jinx: 3, train: 3,
    kick: 1.3, red: 1.6, late: 1.6, sub: 1.6, rank: 1.8, stay: 4, top: 3 };
  var MORE = /^(kick|red|late|sub|rank|clean|turn|derby|streak|big|pens|giant|hundred|round|stay|top|hat|fort|jinx|train)$/;   // moment-more-v1
  var CUP = /^(lift|grave|table|star|cast|parade|peak|balcony|mural|ring|plane|(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)c)$/, MOM = /^(card|stage|mag|frame|throne|astro|jumbo|(isle|nova|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|pure|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)m)$/, SAVE = /^(glove|shut|octo|(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)s)$/;
  var SETW = /^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)w$/;
  var running = [], stills = {}, queue = Promise.resolve(), pics = null, picsOf = '';
  function clubInk(hex) {   // the same colour rule as mod-goalfx.js and MomentClub() in FM
    var c = /^#?[0-9a-f]{6}$/i.test(hex || '') ? rgb(hex) : [213, 18, 46], top = Math.max.apply(0, c), low = Math.min.apply(0, c);
    if (top - low < 31 && top > 89) c = [213, 18, 46]; else if (c[0] > 178 && c[1] > c[0] * .6 && c[2] < c[1] * .6) c = [c[0], c[1] * .72, c[2]];
    function lum() { return c.reduce(function (s, v, i) { v /= 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); }
    for (var i = 0; i < 16 && lum() > .25; i++) c = c.map(function (v) { return v * .86; });
    return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('');
  }
  // 응원 머플러 is dyed as CompArt.Yarn() says: cream reads on it, a white or grey club knits in charcoal, a yellow one in amber
  function knitInk(hex) {
    var c = /^#?[0-9a-f]{6}$/i.test(hex || '') ? rgb(hex) : [213, 18, 46], top = Math.max.apply(0, c), i;
    if (top - Math.min.apply(0, c) < 31 && top > 89) c = [45, 52, 64]; else if (c[0] > 178 && c[1] > c[0] * .6 && c[2] < c[1] * .6) c = [c[0], c[1] * .72, c[2]];
    function lum() { return c.reduce(function (s, v, i) { v /= 255; return s + [.2126, .7152, .0722][i] * (v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); }, 0); }
    for (i = 0; i < 30 && .878 / (lum() + .05) < 5; i++) c = c.map(function (v) { return v * .94; });
    return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('');
  }
  function shield(col) {
    var c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 96;
    g.beginPath(); g.moveTo(12, 8); g.lineTo(84, 8); g.lineTo(84, 48); g.quadraticCurveTo(82, 78, 48, 92); g.quadraticCurveTo(14, 78, 12, 48); g.closePath();
    g.fillStyle = col; g.fill(); g.lineWidth = 6; g.strokeStyle = '#fff'; g.stroke(); return c;
  }
  function image(src, other) { return new Promise(function (done) { if (!src) return done(other); var i = new Image(); i.onload = function () { done(i); }; i.onerror = function () { done(other); }; i.src = src; }); }
  // rank-cast-v1: a crest stands on a league's pattern: a thin white rim keeps it apart.
  function rim(im) {
    var s = 256, r = 7, q = (s - 2 * r) / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height), w = (im.naturalWidth || im.width) * q, h = (im.naturalHeight || im.height) * q, c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.round(w + 2 * r); c.height = Math.round(h + 2 * r); x.imageSmoothingQuality = 'high';
    for (var i = 0; i < 24; i++) x.drawImage(im, r + Math.cos(i * Math.PI / 12) * r, r + Math.sin(i * Math.PI / 12) * r, w, h);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'source-over'; x.drawImage(im, r, r, w, h); return c;
  }
  function pictures(d, ink) {
    var key = (d && d.hasCrest ? d.club : '') + '|' + ink + '|' + (d && d.division || '');
    if (picsOf === key && pics) return pics;
    picsOf = key;
    return (pics = Promise.all([image(d && d.hasCrest ? '/img/crest?v=' + encodeURIComponent(d.club || '') : '', shield(ink)), image('/img/trophy/' + encodeURIComponent(d && d.division || 'League One'), null), image(d && d.division ? '/img/complogo/' + encodeURIComponent(d.division) : '', null)])
      .then(function (r) { var them = shield('#78869c'); return { h: r[0], u: r[0], a: them, o: them, t: r[1], p: null, lg: r[2], ur: rim(r[0]) }; }));
  }
  function sample(id, n, d, ink, img, en) {
    var club = d && d.club || '우리 팀', lg = d && d.division || (en ? 'League' : '리그'), year = d && d.season || '', ours = Y.ourCast(d, en), man = { name: ours.men[0].full, number: ours.men[0].no }, foe = en ? 'Opponent' : '상대 선수';
    var last = ours.men[0].n, words = ours.men[0].real ? man.name.split(' ').slice(0, -1) : [], text = { home: club, away: '상대 팀', club: club, win: club + ' 승리', comp: lg, year: year }, on = {}, num = { h: 2, a: 1 };
    if (MORE.test(id)) {
      text = { us: club, op: '상대 팀', comp: lg, name: man.name, min: '90+3′' }; num = { u: 2, o: 1, n: man.number || 9 };
      if (id === 'kick') num = {};
      else if (id === 'red') { text.min = '71′'; text.name = n ? foe : man.name; text.note = (n ? '상대 팀' : club) + ' · 10명'; if (n) on.them = 1; }
      else if (id === 'rank') { var look = ''; try { look = Y.mods.compday.look(d && d.division, d); } catch (e) { } num = n ? { o: 2, n: 4, d: 2 } : { o: 3, n: 2, d: 1 }; text.from = num.o + '위에서'; if (n) on.down = 1; if (look) on[look] = 1; }
      else if (id === 'clean') { num = { u: 2, o: 0 }; text.name = ours.gk; }
      else if (id === 'turn') { num = { u: 3, o: 2 }; text.note = '0 : 2에서 3 : 2로'; }
      else if (id === 'streak') { num.n = 5; for (var k0 = 1; k0 < 6; k0++) on['k' + k0] = 1; }
      else if (id === 'big') num = { u: 5, o: 0 };
      else if (id === 'pens') text.note = '4 - 3';
      else if (id === 'giant') { text.oprank = '2위'; text.note = '2위를 2 : 1로 이겼어요'; }
      else if (id === 'hundred') { num.n = 100; text.name = '리그 경기 기준'; }
      else if (id === 'hat') { num = { u: 4, o: 1 }; text.note = '경기 공은 ' + last + '에게'; }
      else if (id === 'fort') num.n = 10;
      else if (id === 'jinx') text.note = '6경기 만에 이겼어요';
      else if (id === 'train') num = { u: 2, o: 1 };
      else if (id === 'round') text.note = en ? 'Cup' : '컵 대회';
    } else if (CUP.test(id)) {
      var up = n === 1, what = up ? '상위 리그 승격' : lg + ' 우승'; if (up) { on.up = 1; text.upper = '상위 리그'; }
      if (id === 'docuc') text.epc = (year ? year + ', ' : '') + '46화'; text.line = club + ', ' + what; text.line2 = what + (year ? ' · ' + year : '');
      (d && d.table || []).filter(function (r) { return r.team && !r.mine; }).slice(0, 5).forEach(function (r, i) { text['r' + i] = r.team; text['p' + i] = String(r.points == null ? '' : r.points); });
    } else if (MOM.test(id)) {
      num = { no: man.number || 9 }; text = { name: man.name, first: words.join(' '), last: last, shirt: last.toUpperCase(), rate: '8.4', stats: '1골 · 키패스 3 · 태클 5', s0: '1골', s1: '키패스 3', s2: '태클 5', v0: '1', k0: '골', v1: '3', k1: '키패스', v2: '5', k2: '태클', comp: lg };
      if (id === 'docum') text.epm = '25화 주연';
    } else if (SAVE.test(id)) { text = { gk: ours.gk }; num = {}; on.pk = 1; }   // save-pen-v1: penalties only
    else if (id === 'dlabw') { [['기대 득점', '1.84', '0.92'], ['슈팅', '14', '8'], ['유효 슈팅', '6', '3'], ['점유율', '57%', '43%']].forEach(function (r, i) { text['x' + i] = r[0]; text['x' + i + 'h'] = r[1]; text['x' + i + 'a'] = r[2]; }); }
    else if (SETW.test(id) && !/^(crst|hanji|dlab|metro)w$/.test(id)) {
      num = { u: 2, o: 1 }; if (id === 'docuw') text.epw = (year ? year + ', ' : '') + '25화 끝'; text.us = club; text.op = '상대 팀'; text.mom = last; text.rate = '8.4'; text.stats = '1골 · 키패스 3';
      text.g0 = last + ' 23′'; text.g1 = ours.men[1].n + ' 71′'; text.o0 = foe + ' 58′';
      [['기대 득점', '1.84', '0.92'], ['슈팅', '14', '8'], ['점유율', '57%', '43%']].forEach(function (r, i) { text['x' + i] = r[0]; text['x' + i + 'h'] = r[1]; text['x' + i + 'a'] = r[2]; });
    }
    else if (id === 'metrow') { text.g0 = last; text.g0m = '23′'; text.g1 = ours.men[1].n; text.g1m = '71′'; }
    if (id === 'deliver' && (n === 2 || n === 3)) on.cup = 1;   // no league points in a cup tie
    if (n === 0 && /^(medal|debut)w$/.test(id)) on.day = 1;   // the day itself has its own words
    if (/w$/.test(id) && SETW.test(id)) { if (n === 1) { on.thru = 1; text.win = club + ' 진출'; } }
    else if (MORE.test(id) || CUP.test(id) || MOM.test(id) || SAVE.test(id)) { }
    else if (n === 1) text.sub = '1차전';
    else if (n === 2) { on.thru = 1; text.sub = '합계 3 - 2'; text.win = club + ' 진출'; }
    else if (n === 3) { num = { h: 1, a: 1 }; text.sub = '승부차기 4 - 3'; }
    if (en) { on.en = 1; for (var q in text) if (typeof text[q] === 'string') text[q] = EN.reduce(function (t, r) { return t.replace(r[0], r[1]); }, text[q]); }
    var all = {}; for (var k in img) all[k] = up && k === 't' ? null : img[k];
    if (id === 'rank') { all.u = img.ur; all.l = img.lg; }
    return { club: /^(knit|tifo|tick)/.test(id) ? knitInk(d && d.color) : ink, on: on, text: text, num: num, img: all };
  }
  // The sample lines in English. FM says the real ones itself (SceneWords.cs).
  var EN = [[/^(\d+)위에서$/, 'from No. $1'], [/^상대 팀$/, 'Away'], [/^우리 팀/, 'Home'], [/^상위 리그$/, 'THE NEXT DIVISION'], [/상위 리그 승격/, 'Up to the next division'], [/(^|, )(.+) 우승/, '$1$2 champions'], [/ 승리$/, ' WIN'], [/ 진출$/, ' GO THROUGH'],
    [/^1차전$/, 'FIRST LEG'], [/^합계/, 'AGG'], [/^승부차기/, 'PENS'], [/1골/, '1 goal'], [/키패스 3/, '3 key passes'], [/태클 5/, '5 tackles'],
    [/^기대 득점$/, 'xG'], [/^슈팅$/, 'Shots'], [/^유효 슈팅$/, 'On target'], [/^점유율$/, 'Possession'], [/^(\d+ : \d+)에서 (\d+ : \d+)로$/, 'From $1 to $2'], [/ · 10명$/, ' · 10 men'], [/^상대 팀 · /, 'Away · '], [/^(\d+)위를 (\d+ : \d+)로 이겼어요$/, 'Beat No. $1, $2'], [/^경기 공은 (.+)에게$/, 'The match ball goes to $1'], [/^(\d+)경기 만에 이겼어요$/, 'First win in $1 meetings'], [/^2위$/, '2ND'], [/^4위$/, '4TH'], [/^리그 경기 기준$/, 'League matches']];
  function cases(id) { return MORE.test(id) ? id === 'red' || id === 'rank' ? 2 : 1 : SETW.test(id) || CUP.test(id) || SAVE.test(id) ? 2 : MOM.test(id) ? 1 : 4; }
  function shop(root, d, en) {
    running.forEach(function (r) { r.dead = true; }); running = [];
    var ink = clubInk(d && d.color), quiet = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, list = [].slice.call(root.querySelectorAll('canvas[data-mo]'));
    if (Object.keys(stills).length > 60) stills = {};
    pictures(d, ink).then(function (img) {
      list.forEach(function (c) {
        var id = c.getAttribute('data-mo'), box = c.getBoundingClientRect(), z = Math.min(2, window.devicePixelRatio || 1), w = Math.round(Math.min(1100, (box.width || 240) * z)), h = Math.round(w * (box.height || 120) / (box.width || 240));
        if (!c.isConnected || !w || !h) return;
        c.width = w; c.height = h;
        if (c.hasAttribute('data-live') && !quiet) {
          var run = { dead: false }; running.push(run);
          load(id).then(function (spec) {
            var n = 0, from = performance.now(), data = sample(id, 0, d, ink, img, en);
            (function step(now) {
              if (run.dead || !c.isConnected) return;
              var t = (now - from) / 1000;
              if (t > spec.dur + .4) { n = (n + 1) % cases(id); from = now; t = 0; var pics0 = data.pics; data = sample(id, n, d, ink, img, en); data.pics = pics0; }
              if (t >= 0) show(c, spec, data, Math.min(t, spec.dur));
              requestAnimationFrame(step);
            })(from);
          }).catch(function () { });
          return;
        }
        var key = [id, ink, picsOf, Y.ourCast(d, en).id, w, h, en ? 'en' : ''].join('|');
        if (stills[key]) { c.getContext('2d').drawImage(stills[key], 0, 0); return; }
        queue = queue.then(function () {   // one tile at a time, so opening the shelf never holds the page
          if (!c.isConnected) return;
          return load(id).then(function (spec) {
            show(c, spec, sample(id, 0, d, ink, img, en), AT[id] || (CUP.test(id) ? 4 : MOM.test(id) ? 3 : SAVE.test(id) ? 1.4 : 2.6));
            var keep = document.createElement('canvas'); keep.width = w; keep.height = h; keep.getContext('2d').drawImage(c, 0, 0); stills[key] = keep;
            return new Promise(function (r) { setTimeout(r, 16); });
          });
        }).catch(function () { });
      });
    });
  }
  Y.mods.momentfx = { load: load, parse: parse, draw: draw, show: show, em: em, key: key, shop: shop };
})();
