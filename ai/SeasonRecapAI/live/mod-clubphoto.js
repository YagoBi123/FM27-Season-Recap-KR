/* Yagobi — club-photo-v1 (jacob 12-26 "셋 다"): 팬 광장 › 구단 계정. The club's own photo account in place of the text feed.
   Every post is made from what already happened (results, scorers, clean sheets, signings, injuries, the next match); nothing
   is posted by hand. Pictures = the eleven newspaper photos the app already ships (np-*.webp). Comments = the fan posts app.js
   keeps per match (snsfeed). In-app only: nothing leaves this PC, "그림 저장" draws the open post when it is pressed. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, UI = { id: '', n: 9, key: '' }, LAST = null, FEED = [];
  var CSS = '.cph2{display:grid;grid-template-columns:minmax(0,.86fr) minmax(0,1fr);gap:16px;margin:0 0 14px;align-items:start;container:cph/inline-size}.cph2>*{min-width:0}'
    + '.cph-w{container:cphw/inline-size}.cph-p{background:var(--panel);border:1px solid var(--line);border-radius:14px;overflow:hidden}'
    + '.cph-h{display:flex;align-items:center;gap:10px;padding:11px 14px;font-size:15px}.cph-h b{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cph-h small{margin-left:auto;font-size:13px;color:var(--muted);white-space:nowrap}'
    + '.cph-c{flex:none;width:32px;height:32px;display:grid;place-items:center}.cph-c img{width:100%;height:100%;object-fit:contain}.cph-c i{width:100%;height:100%;border-radius:50%;display:grid;place-items:center;font:800 13px/1 inherit;font-style:normal;color:#fff;background:var(--cc)}'
    + '.cph-i{position:relative;aspect-ratio:1/.93;background-size:cover;background-position:center;color:#fff;overflow:hidden}.cph-i::before,.cph-g button::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.5) 0,rgba(0,0,0,.08) 30%,rgba(8,7,10,.55) 62%,color-mix(in srgb,var(--cc) 26%,#08070a) 100%)}'
    + '.cph-k{position:absolute;left:24px;right:76px;top:20px;font-size:17px;font-weight:700;text-shadow:0 1px 4px #000}.cph-i>.cph-c{position:absolute;right:22px;top:16px;width:44px;height:44px}'
    + '.cph-t{position:absolute;left:24px;right:24px;bottom:22px;text-shadow:0 1px 6px rgba(0,0,0,.8)}.cph-t em{display:block;font-style:normal;font-size:19px;font-weight:700;color:#ffd06b}.cph-t strong{display:block;font-size:34px;line-height:1.25;font-weight:850;overflow-wrap:anywhere}.cph-t strong.n{display:flex;align-items:center;gap:18px;font-size:84px;line-height:1.1;font-variant-numeric:tabular-nums}.cph-t strong.n .cph-c{width:62px;height:62px}.cph-t p{margin:5px 0 0;font-size:17px;line-height:1.4;font-weight:600;color:#fff}'
    + '.cph-m{padding:12px 14px 14px;font-size:15px;line-height:1.45}.cph-m>b{display:block;font-size:14px}.cph-m p{margin:6px 0 0;display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;overflow-wrap:anywhere}.cph-m p b{font-weight:750}.cph-m p.me b{color:var(--acc)}.cph-m .sns-me{margin-top:10px}'
    + '.cph-r{display:flex;align-items:center;gap:14px;padding:14px 16px;background:var(--panel);border:1px solid var(--line);border-radius:14px;margin-bottom:10px}.cph-r .cph-c{width:52px;height:52px}.cph-r div{min-width:0}.cph-r b{display:block;font-size:19px;line-height:1.3}.cph-r small{font-size:14px;color:var(--muted)}.cph-r button{margin-left:auto;flex:none}'
    + '.cph-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}#view-fans .cph-g button{all:unset;box-sizing:border-box;cursor:pointer;position:relative;aspect-ratio:1/1;border-radius:9px;overflow:hidden;background-size:cover;background-position:center;color:#fff}#view-fans .cph-g button.on{box-shadow:0 0 0 3px var(--acc)}#view-fans .cph-g button:focus-visible{outline:3px solid #6cb2ff;outline-offset:2px}'
    + '.cph-f{position:absolute;left:50%;top:9%;width:46%;aspect-ratio:1;transform:translateX(-50%);border-radius:50%;overflow:hidden;background:color-mix(in srgb,var(--cc) 55%,#14161c);box-shadow:0 0 0 3px rgba(255,255,255,.85)}.cph-f>*{position:static!important;width:100%!important;height:100%!important;border-radius:0!important;border:0!important;object-fit:cover}#view-fans .cph-f [hidden]{display:none!important}.cph-g span:not(.cph-f):not(.cph-f *){position:absolute;left:11px;right:9px;bottom:10px;font-size:16px;line-height:1.28;font-weight:800;text-shadow:0 1px 5px #000;overflow-wrap:anywhere}.cph-g span small{display:block;font-size:13px;font-weight:650;color:#ffd06b}.cph-more{display:block;width:100%;margin-top:9px}'
    + '@container cphw (max-width:860px){.cph2{grid-template-columns:1fr}}@container cphw (max-width:1080px){.cph-g span{font-size:14px}.cph-t strong.n{font-size:62px}.cph-t strong{font-size:27px}}@container cphw (min-width:1500px){.cph-g span{font-size:19px}.cph-g span small{font-size:15px}.cph-t strong.n{font-size:104px}}';
  function css() { if (document.getElementById('cph-css')) return; var s = document.createElement('style'); s.id = 'cph-css'; s.textContent = CSS; document.head.appendChild(s); }

  function day(s) { return String(s || '').slice(0, 10); }
  function color(d) { return /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#33507d'; }
  // The photo of red shirts, the red scarves and the red pieces on the board only fit a red club.
  function red(d) { var c = color(d), r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return r > 70 && r > g * 1.6 && r > b * 1.35; }
  function mine(d) { return '<span class="cph-c">' + (d.hasCrest ? '<img src="/img/crest?v=' + encodeURIComponent(d.club || '') + '" alt="">' : '<i>' + esc(String(d.club || '?').charAt(0)) + '</i>') + '</span>'; }
  function theirs(d, team) { var h = Y.teamLogo ? Y.teamLogo(d, team, '') : ''; return h ? '<span class="cph-c">' + h + '</span>' : ''; }
  // "Swan 12′ 58′" from the match record, "Swan 2골" when only the line-up numbers are known
  function scorers(d, g, perf) {
    var rec = null, out = [], by = {};
    try { rec = (Y.mcStore(d).list || []).filter(function (r) { return r && day(r.date) === day(g.date) && (r.home === d.club || r.away === d.club); })[0]; } catch (e) { }
    if (rec) { var h = rec.mineHome != null ? !!rec.mineHome : rec.home === d.club; (rec.ev || []).forEach(function (e) { if (!e || e.k !== 'goal' || e.og || e.t == null || !!e.home !== h || !e.who) return; var n = Y.lastName(e.who); if (!by[n]) { by[n] = []; out.push(n); } by[n].push(String(e.tx || e.t).replace(/['′]/g, '') + '′'); }); }
    var count = out.reduce(function (t, n) { return t + by[n].length; }, 0);
    if (count && count >= g.gf - 1) return out.map(function (n) { return n + ' ' + by[n].join(' '); }).join(' · ');
    return ((perf && perf.ps) || []).filter(function (x) { return x.g > 0; }).sort(function (a, b) { return b.g - a.g; }).map(function (x) { return Y.lastName(x.n) + (x.g > 1 ? ' ' + x.g + '골' : ''); }).join(' · ');
  }
  function build(d) {
    var L = [], add = function (x) { if (x.date) L.push(x); }, now = day(d.gameDate), perf = {}, games = [], R = red(d);
    try { (Y.perfAll(d).games || []).forEach(function (g) { if (g && !g.multi) perf[day(g.date)] = g; }); } catch (e) { }
    try { games = (Y.recordMatches(d) || []).slice(); } catch (e) { }
    var have = {}; games = games.concat(d.recent || [], Object.keys(perf).map(function (k) { return perf[k]; })).filter(function (g) { if (!g || !g.date || g.gf == null || g.ga == null || have[day(g.date)] || day(g.date) > now || g.season && d.season && g.season !== d.season) return false; have[day(g.date)] = 1; return true; }).sort(function (a, b) { return day(a.date) < day(b.date) ? -1 : 1; });
    var clean = 0, goals = {}, spot = 0;
    games.forEach(function (g) {
      var dt = day(g.date), p = perf[dt], res = g.res || (g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D'), sc = g.gf + '–' + g.ga, who = scorers(d, g, p), id = dt + '|' + g.opp;
      add({ id: 'ft|' + id, m: id, date: dt, o: 1, ph: res === 'W' ? (g.ga ? ['net', 'stad', R ? 'scarf' : 'day'] : ['day', 'net', 'stad'])[games.indexOf(g) % 3] : res === 'L' ? 'rain' : 'stad', k: g.comp || '경기', e: '경기 종료', sc: sc, opp: g.opp, t: g.opp + ' ' + sc, s: res === 'W' ? (g.home ? '홈 승리' : '원정 승리') : res === 'L' ? '패배' : '무승부', p: who });
      if (p) (p.ps || []).forEach(function (x) { if (x.g > 0) goals[x.n] = (goals[x.n] || 0) + x.g; });
      var brace = p && (p.ps || []).filter(function (x) { return x.g >= 2; }).sort(function (a, b) { return b.g - a.g; })[0], deb = p && (p.ps || []).filter(function (x) { return x.deb && x.m >= 1; })[0];
      if (g.ga === 0 && res !== 'L') clean++;
      if (brace) add({ id: 'hero|' + id, m: id, date: dt, o: 2, ph: R ? 'boots' : 'spot', who: brace.n, k: g.opp + '전', e: brace.g >= 3 ? '해트트릭' : '오늘의 주인공', t: Y.lastName(brace.n) + ', ' + brace.g + '골', s: brace.g >= 3 ? '해트트릭' : '오늘의 주인공', p: brace.r ? '평점 ' + brace.r.toFixed(1) : '' });
      else if (g.ga === 0 && res === 'W') { var gk = p && (p.ps || []).filter(function (x) { return x.k; })[0]; add({ id: 'cs|' + id, m: id, date: dt, o: 2, ph: 'glove', who: gk && gk.n, k: g.opp + '전', e: '무실점', t: gk ? Y.lastName(gk.n) + ', 무실점' : '골문을 지켰어요', s: '시즌 ' + clean + '번째', p: '이번 시즌 무실점 ' + clean + '번째 경기예요' }); }
      else if (deb && games.indexOf(g) > 0) add({ id: 'deb|' + id, m: id, date: dt, o: 2, ph: 'tunnel', who: deb.n, k: g.opp + '전', e: '첫 경기', t: Y.lastName(deb.n) + ', 데뷔전', s: '첫 경기', p: deb.m + '분 뛰었어요' });
      else if (who && !spot && g.gf > 0) add({ id: 'first|' + id, m: id, date: dt, o: 2, ph: 'spot', k: g.opp + '전', e: '순간', t: '시즌 첫 골 소식', s: '순간', p: who });
      if (g.gf > 0) spot = 1;
    });
    ((d.market || {}).arrivals || []).forEach(function (x) { var dt = day(x && x.date); if (!x || !x.player || !dt || dt > now) return; add({ id: 'in|' + dt + x.player, date: dt, o: 1, ph: 'tunnel', who: x.player, k: '새 선수', e: x.loan ? '임대 영입' : '영입', t: '반가워요, ' + Y.lastName(x.player), s: x.loan ? '임대 영입' : '영입', p: x.club ? x.club + '에서 왔어요' : '' }); });
    var s = d.status || {}, last = games[games.length - 1];
    if (s.position && last && s.played >= 3) add({ id: 'pos|' + day(last.date), date: day(last.date), o: 3, ph: R ? 'board' : 'day', k: d.division || '리그', e: '지금 순위', t: '리그 ' + s.position + '위', s: '지금 순위', p: s.played + '경기 ' + s.points + '점' });
    (d.injuries || []).slice(0, 1).forEach(function (x) { if (x && x.player && x.days >= 7) add({ id: 'inj|' + x.player, date: now, o: 4, ph: 'bench', who: x.player, k: '선수 소식', e: '부상', t: Y.lastName(x.player) + ', 잠시 쉬어요', s: '부상', p: [x.what, x.duration].filter(Boolean).join(' · ') }); });
    var nx = Y.nextAny(d), left = nx && nx.date ? Math.round((Date.parse(day(nx.date)) - Date.parse(now)) / 864e5) : -1;
    if (nx && nx.opp && left >= 0 && left <= 7) add({ id: 'next|' + day(nx.date), date: now, o: 5, ph: left ? 'stad' : 'tunnel', k: nx.comp || '다음 경기', e: left ? left + '일 뒤' : '경기 날', t: (nx.home ? '홈에서 ' : '원정에서 ') + nx.opp + '전', s: left ? left + '일 뒤' : '경기 날', p: Y.md(day(nx.date)) + (nx.home ? ' 홈 경기' : ' 원정 경기') });
    L.sort(function (a, b) { return a.date === b.date ? b.o - a.o : a.date < b.date ? 1 : -1; });
    return L;
  }
  // face-post-v1 (night check 12-28: seven signings, seven times the same tunnel and no face): a post about a man shows him
  function idOf(d, p) { var k = p.who && Y.cleanName(p.who), q = k && (d.squad || []).filter(function (s) { return s && Y.cleanName(s.name) === k; })[0]; return q && q.id != null ? q.id : null; }
  function man(d, p) { return p.who && Y.faceHtml ? '<span class="cph-f">' + Y.faceHtml(idOf(d, p), p.who, 'face') + '</span>' : ''; }
  function likes(d, p, sns) { var o = p.m && sns.filter(function (x) { return x.match === p.m && x.icon === '📢'; })[0]; if (o && p.o === 1) return o.likes; return Math.round(300 + Math.sqrt(+((d.crowd || {}).average) || 6000) * (4 + Y.seedOf(p.id) % 9)); }
  function big(d, p) {
    return '<div class="cph-i" style="background-image:url(/np-' + p.ph + '.webp)"><div class="cph-k">' + esc(p.k) + '</div>' + (p.sc ? '' : mine(d)) + man(d, p) + '<div class="cph-t"><em>' + esc(p.e) + '</em>' + (p.sc ? '<strong class="n">' + mine(d) + esc(p.sc) + theirs(d, p.opp) + '</strong><p>' + esc(p.opp) + '전' + (p.p ? '<br>' + esc(p.p) : '') + '</p>' : '<strong>' + esc(p.t) + '</strong>' + (p.p ? '<p>' + esc(p.p) + '</p>' : '')) + '</div></div>';
  }
  // H = { sns: snsfeed store, posts: FM's fan lines, rivals: AI rival fans, say: the "내 발언" buttons (html, latest match only) }
  function html(d, H) {
    css(); LAST = [d, H]; var key = (d.career || '') + '|' + d.club + '|' + d.season; if (UI.key !== key) UI = { id: '', n: 9, key: key };
    var L = FEED = build(d), sns = H.sns || [];
    var subs = 0; try { subs = window.yagobiChannel ? window.yagobiChannel.subs() : 0; } catch (e) { }
    var top = '<div class="cph-r">' + mine(d) + '<div><b>' + esc(d.club || '우리 구단') + ' 공식</b><small>게시물 ' + L.length + (subs ? ' · 팔로워 ' + subs.toLocaleString('ko-KR') : '') + '</small></div>' + (L.length ? '<button type="button" class="ghost" data-cphsave>그림 저장</button>' : '') + '</div>';
    if (!L.length) return '<div class="cph-w" style="--cc:' + color(d) + '">' + top + '<div class="cph-r">첫 경기를 치르면 구단 계정에 사진이 올라와요.</div></div>';
    var on = L.filter(function (x) { return x.id === UI.id; })[0] || L.filter(function (x) { return x.sc; })[0] || L[0], newest = L.filter(function (x) { return x.sc; })[0];
    var talk = on.m ? sns.filter(function (x) { return x.match === on.m && x.icon !== '📢'; }) : [];
    var rows = talk.filter(function (x) { return x.mine; }).concat(talk.filter(function (x) { return !x.mine; })).slice(0, 4).map(function (x) { return '<p' + (x.mine ? ' class="me"' : '') + '><b>' + esc(x.who) + '</b><span>' + esc(x.text) + '</span></p>'; });
    if (on === newest) { (H.rivals || []).filter(function (x) { return x && x.team === on.opp; }).slice(0, 1).forEach(function (x) { rows.push('<p><b>' + esc((x.team || '') + ' 팬') + '</b><span>' + esc(x.text || '') + '</span></p>'); }); (H.posts || []).slice(0, Math.max(0, 4 - rows.length)).forEach(function (t) { rows.push('<p><b>팬</b><span>' + esc(t) + '</span></p>'); }); }
    return '<div class="cph-w" style="--cc:' + color(d) + '"><div class="cph2"><article class="cph-p"><div class="cph-h">' + mine(d) + '<b>' + esc(d.club || '') + '</b><small>' + esc(Y.md(on.date)) + '</small></div>' + big(d, on)
      + '<div class="cph-m"><b>좋아요 ' + likes(d, on, sns).toLocaleString('ko-KR') + '</b>' + rows.join('') + (on === newest ? H.say || '' : '') + '</div></article>'
      + '<div>' + top + '<div class="cph-g">' + L.slice(0, UI.n).map(function (x) { return '<button type="button" data-cph="' + esc(x.id) + '" class="' + (x === on ? 'on' : '') + '" aria-pressed="' + (x === on) + '" style="background-image:url(/np-' + x.ph + '.webp)">' + man(d, x) + '<span><small>' + esc(x.s) + '</small>' + esc(x.t) + '</span></button>'; }).join('') + '</div>'
      + (L.length > UI.n ? '<button type="button" class="ghost cph-more" data-cphmore>지난 게시물 더 보기</button>' : '') + '</div></div></div>';
  }
  function redraw(focus) { var el = document.querySelector('#view-fans .cph-w'); if (!el || !LAST) return; var t = document.createElement('div'); t.innerHTML = html.apply(null, LAST); el.replaceWith(t.firstChild); var b = focus && document.querySelector('#view-fans .cph-w ' + focus); if (b) b.focus({ preventScroll: true }); }

  function pic(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i.naturalWidth ? i : null); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function save(d, p, b) {
    b.disabled = true;
    Promise.all([pic('/np-' + p.ph + '.webp'), d.hasCrest ? pic('/img/crest?v=' + encodeURIComponent(d.club || '')) : null, idOf(d, p) != null ? pic('/img/face/' + idOf(d, p)) : null]).then(function (P) {
      var W = 1080, c = document.createElement('canvas'), g = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily || 'sans-serif', i = P[0]; c.width = c.height = W;
      if (i) { var z = Math.max(W / i.naturalWidth, W / i.naturalHeight), w = i.naturalWidth * z, h = i.naturalHeight * z; g.drawImage(i, (W - w) / 2, (W - h) / 2, w, h); }
      var gr = g.createLinearGradient(0, 0, 0, W); gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(.3, 'rgba(0,0,0,.08)'); gr.addColorStop(.62, 'rgba(8,7,10,.62)'); gr.addColorStop(1, 'rgba(8,7,10,.97)'); g.fillStyle = gr; g.fillRect(0, 0, W, W); g.fillStyle = color(d); g.fillRect(0, W - 14, W, 14);
      var put = function (t, y, size, col, wt) { t = String(t || ''); g.fillStyle = col; do { g.font = (wt || 700) + ' ' + size + 'px ' + F; } while (g.measureText(t).width > W - 120 && --size > 20); g.fillText(t, 60, y); };
      if (P[2]) { var f = P[2], fz = 470 / Math.min(f.naturalWidth, f.naturalHeight), fw = f.naturalWidth * fz, fh = f.naturalHeight * fz; g.save(); g.beginPath(); g.arc(W / 2, 375, 235, 0, 7); g.fillStyle = color(d); g.fill(); g.lineWidth = 12; g.strokeStyle = '#fff'; g.stroke(); g.clip(); g.drawImage(f, (W - fw) / 2, 140, fw, fh); g.restore(); }
      if (P[1]) { var q = Math.min(110 / P[1].naturalWidth, 110 / P[1].naturalHeight); g.drawImage(P[1], W - 60 - P[1].naturalWidth * q, 48, P[1].naturalWidth * q, P[1].naturalHeight * q); }
      put(p.k, 100, 38, '#fff'); put(p.e, p.sc ? 730 : 830, 44, '#ffd06b'); put(p.sc || p.t, p.sc ? 890 : 920, p.sc ? 170 : 78, '#fff', 900); put(p.sc ? p.opp + '전' + (p.p ? ' · ' + p.p : '') : p.p, 985, 38, '#fff', 600);
      c.toBlob(function (o) { b.disabled = false; if (!o) return; var a = document.createElement('a'); a.href = URL.createObjectURL(o); a.download = 'yagobi-' + p.date + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }, 'image/png');
    }).catch(function () { b.disabled = false; });
  }
  document.addEventListener('click', function (e) {
    var t = e.target, b; if (!t.closest || !LAST) return;
    if ((b = t.closest('[data-cph]'))) { UI.id = b.getAttribute('data-cph'); redraw('.cph-g .on'); }
    else if (t.closest('[data-cphmore]')) { UI.n += 9; redraw('.cph-g button:nth-child(' + (UI.n - 8) + ')'); }
    else if ((b = t.closest('[data-cphsave]'))) { var p = FEED.filter(function (x) { return x.id === UI.id; })[0] || FEED.filter(function (x) { return x.sc; })[0] || FEED[0]; if (p) save(LAST[0], p, b); }
  });
  Y.mods.clubphoto = { html: html, _build: build };
})();
