/* 야고비 — 배우는 야고비 (learn-v1, jacob 12-24 큰 버전 ①): 비서 성적표 한 장.
   One card for every kind of advice the 비서 gives: 하프타임 조언 · 교체 추천 · 영입 추천 · 훈련 추천. Only advice that was followed counts.
   A line opens its evidence. Half-time advice that keeps missing at this venue moves behind the next one (order(), used by mod-htcheck).
   - The marks are not made here: 하프타임 = mod-htrx grade(), 교체 = careerKey 'coadv' (15 minutes after), 영입 = careerKey 'desk10' rv
     (the targets kept with the lock), 훈련 = careerKey 'trlens' (monthly visible-attribute totals).
   - Under 3 cases: no verdict and no reordering. What the score asks for (앞서는 중 · 지는 중 · 버티기 · 퇴장) never moves.
   - Reads only; nothing is sent to FM. Loaded with the half-time sheet or when the card opens. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.learn) return;
  var esc = Y.esc, MIN = 3, GOOD = 0.6, WEAK = 0.4, UI = { k: '', v: '' };

  // ── 하프타임 조언의 종류: the same words as mod-htcheck build(). [이름, 순서를 바꿀 때의 무게] ──
  var KN = { poss: ['템포 낮추기 · 짧은 패스', 'bad'], att: ['라인 올리기 · 폭 넓히기', 'warn'], def: ['수비 라인 내리기', 'bad'], dm: ['수비형 미드필더 남기기', 'bad'], push: ['공격 쪽으로 바꾸기', 'bad'],
    shotq: ['박스 안까지 들어가기', 'warn'], tackle: ['중원 압박 다시 보기', 'warn'], back: ['뒷공간 막기', 'bad'], cross: ['측면 크로스 막기', 'warn'], build: ['빌드업 길게 하기', 'warn'], wide: ['좌우로 넓게 벌리기', 'warn'],
    lead: ['앞설 때 지키기', ''], chase: ['지고 있을 때 따라가기', ''], red: ['퇴장 뒤 다시 짜기', ''], etc: ['그 밖의 조언', ''] };
  var KO = ['poss', 'att', 'def', 'dm', 'push', 'shotq', 'tackle', 'back', 'cross', 'build', 'wide'];   // the order build() asks them in
  function kind(t) {
    var h = String(t && t.h || ''), p = String(t && t.p || '');
    if (/명이지만|명으로 싸워요|명 적어요/.test(h)) return 'red';
    if (/앞서는 중/.test(h)) return 'lead';
    if (/지는 중|버티기/.test(h)) return 'chase';
    if (/^🧭/.test(h)) return /뒷공간/.test(h) ? 'back' : /크로스/.test(h) ? 'cross' : /빌드업/.test(h) ? 'build' : /두 줄/.test(h) ? 'wide' : 'etc';
    if (/^역습형인데 점유/.test(h)) return 'att';
    if (/인데 점유 \d+%$/.test(h)) return 'poss';
    if (/^낮은 블록인데|밀려요$|^동점이지만 슈팅에서/.test(h)) return /지금 높이 그대로/.test(p) ? 'dm' : 'def';
    if (/^동점이지만 밀려요/.test(h)) return 'push';
    if (/슈팅당 xG|^유효 슈팅 \d/.test(h)) return 'shotq';
    if (/^태클 성공/.test(h)) return 'tackle';
    return 'etc';
  }
  function list(d, name) { try { var o = Y.loadJson(Y.careerKey(d, name), null); return Array.isArray(o) ? o : o && Array.isArray(o.L) ? o.L : []; } catch (e) { return []; } }
  function matches(d) { var M = {}; try { (Y.mcStore(d).list || []).forEach(function (r) { if (r && r.id) M[r.id] = r; }); } catch (e) { } return M; }

  // A manager can change clubs without changing careerKey. The match id is date|home|away.
  function current(d, r) {
    var id = String(r.id || '').split('|'), day = String(r.date || id[0]).slice(0, 10);
    if (r.club && r.club !== d.club || d.gameDate && /^\d{4}-\d\d-\d\d$/.test(day) && day > String(d.gameDate).slice(0, 10)) return false;
    if (id.length !== 3 || !d.club) return true;
    var club = tm(d.club);
    if (r.mineHome != null) return tm(id[r.mineHome ? 1 : 2]) === club;
    return (!r.opp || tm(r.opp) !== club) && (tm(id[1]) === club || tm(id[2]) === club);
  }

  // every half-time tip the user wrote down as done, with what the second half did
  function htCases(d) {
    var X = Y.mods.htrx; if (!X) return [];
    var M = matches(d), done = {}; list(d, 'htfix').forEach(function (x) { if (x && x.m) done[x.m] = x; });
    return list(d, 'htrx').map(function (S) {
      var F = S && done[S.m], r = F && M[S.m]; if (!r || !Array.isArray(S.t) || !S.t.length || !current(d, r)) return null;
      var t = F.h ? S.t.find(function (x) { return x && String(x.h || '').indexOf(F.h) === 0; }) : S.t[0];
      if (!t) return null; // a revised half-time snapshot can omit the tip that was actually followed
      var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, g = null;
      try { g = X.grade(r, mh, S, t); } catch (e) { }
      return g && { k: kind(t), ok: g.v === 'up', v: g.v, why: g.why, h: t.h, home: mh, date: S.at || r.date, opp: mh ? r.away : r.home, us: +(mh ? r.hs : r['as']) || 0, th: +(mh ? r['as'] : r.hs) || 0 };
    }).filter(Boolean);
  }
  function stat(L) { var n = 0, up = 0; L.forEach(function (x) { n++; if (x.ok) up++; }); return [n, up]; }
  function venue(C, home) { var by = {}; C.forEach(function (x) { if (x.home === home) (by[x.k] = by[x.k] || []).push(x); }); return function (k) { return stat(by[k] || []); }; }
  function level(s) { return s[0] < MIN ? 0 : s[1] / s[0] >= GOOD ? 1 : s[1] / s[0] < WEAK ? -1 : 0; }
  // one rule for the match and for the evidence table: an often-missed tip goes behind the next one, a proven tip goes before an equally
  // urgent one. Tips the score decides keep their place.
  function sorted(tips, st) {
    var at = [], L = []; tips.forEach(function (t, i) { var k = t.lk || kind(t); if (KN[k] && KN[k][1]) { at.push(i); L.push({ t: t, v: level(st(k)) }); } });
    for (var n = L.length; n > 1; n--) for (var i = 0; i < n - 1; i++) { var a = L[i], b = L[i + 1]; if (b.v > a.v && (a.v < 0 || a.t.c === b.t.c)) { L[i] = b; L[i + 1] = a; } }
    var out = tips.slice(); at.forEach(function (p, j) { out[p] = L[j].t; }); return out;
  }
  function miss(s, end) { return s[1] ? times(s) + '만 통' + end : s[0] + '번 모두 안 통' + end; }
  function times(s) { return s[0] + '번 중 ' + s[1] + '번'; }
  function order(d, tips, home) {
    if (!d || !tips || !tips.length || !Y.mods.htrx) return tips;
    var st = venue(htCases(d), !!home), out = sorted(tips, st), w = home ? '홈' : '원정', a = out[0], b = tips[0], ka = kind(a), sa = st(ka), sb = st(kind(b));
    if (a !== b) a.ln = (level(sa) > 0 ? w + '에서 ' + times(sa) + ' 통한 조언이에요.' : '') + (level(sb) < 0 ? (level(sa) > 0 ? ' ' : '') + '‘' + KN[kind(b)][0] + '’는 ' + w + '에서 ' + miss(sb, '해서') + ' 뒤로 뺐어요.' : '');
    else if (KN[ka][1] && level(sa)) a.ln = w + '에서 ' + (level(sa) > 0 ? times(sa) + ' 통한 조언이에요.' : miss(sa, '한 조언이에요.'));
    return out;
  }

  // ── the other three ──
  function subCases(d) {
    var out = []; list(d, 'coadv').forEach(function (r) { if (!r || !current(d, r)) return; (r.it || []).forEach(function (x) { if (x && x.who && x.gf != null && x.ga != null && x.fol != null) out.push({ fol: !!x.fol, ok: x.ga === 0 || x.gf > x.ga, who: x.who, min: x.min, gf: x.gf, ga: x.ga, opp: r.opp, date: r.date }); }); }); return out;
  }
  function dayN(s) { var n = Date.parse(String(s || '').slice(0, 10)); return isNaN(n) ? null : n / 864e5; }
  // a recommended player who is ours now: settled = the minutes the lock asked for. Before a year is over, too few minutes is 'not yet'.
  function buyCases(d) {
    var o = null, seen = {}, out = [], now = dayN(d.gameDate); try { o = Y.loadJson(Y.careerKey(d, 'desk10'), null); } catch (e) { }
    (o && Array.isArray(o.rv) ? o.rv.slice().reverse() : []).forEach(function (r) {
      var tg = r && r.b2 && Array.isArray(r.b2.target) ? r.b2.target[1] : null, at = r && dayN(r.at); if (!tg || at == null || now == null || r.club !== d.club || at > now) return;
      (r.rows || []).forEach(function (a) {
        var id = a && /^i[1-9]\d*$/.test(a[0]) ? a[0].slice(1) : ''; if (!id || seen[id]) return;
        var P = (d.squad || []).filter(function (p) { return p && String(p.id) === id; }); if (P.length !== 1 || P[0].minutes == null) return; seen[id] = 1;
        var m = +P[0].minutes || 0, old = now - at >= 365;
        out.push({ who: P[0].name, slot: r.slot || '', min: m, need: tg, ok: m >= tg, wait: m < tg && !old, date: r.at });
      });
    }); return out;
  }
  // three months on: did the players on the recommended focus grow more than the others?
  function trainCases(d) {
    var o = null; try { o = Y.loadJson(Y.careerKey(d, 'trlens'), null); } catch (e) { }
    var S = o && Array.isArray(o.snaps) ? o.snaps : [], mi = function (x) { return +String(x).slice(0, 4) * 12 + +String(x).slice(5, 7); }, now = mi(d.gameDate || '');
    // Match the training room's transfer rule. An unlabelled snapshot may belong to the previous team.
    var joined = String(d.clubJoined || '').slice(0, 7);
    S = S.filter(function (s) { return s && s.p && mi(s.m) <= now && (s.club ? s.club === d.club : !joined || s.m > joined); });
    var base = S.filter(function (s) { return now - mi(s.m) >= 3; }).pop(), out = { L: [], avg: null, no: 0, from: base ? base.m : '', wait: !base && S.length };
    if (!base) { if (S.length) out.fol = Object.keys(S[S.length - 1].p || {}).filter(function (k) { return S[S.length - 1].p[k]?.[2]; }).length; return out; }
    var count = new Map(), squad = d.squad || [];
    squad.forEach(function (p) { if (p) count.set(p.name, (count.get(p.name) || 0) + 1); });
    var yes = [], sum = 0; squad.forEach(function (p) {
      var b = base.p[p && p.name], A = p && p.attrs, ks = A ? Object.keys(A) : []; if (!p || !b || ks.length !== b[1] || (b[3] == null ? count.get(p.name) !== 1 : String(b[3]) !== String(p.id))) return;
      var g = ks.reduce(function (s, k) { return s + (+A[k] || 0); }, 0) - b[0]; if (b[2]) yes.push({ who: p.name, g: g }); else { sum += g; out.no++; }
    });
    out.fol = yes.length; if (out.no >= MIN) { out.avg = sum / out.no; out.L = yes.map(function (x) { x.ok = x.g > out.avg; return x; }).sort(function (a, b) { return b.g - a.g; }); }
    return out;
  }

  function model(d) {
    var ht = htCases(d), sub = subCases(d), sy = sub.filter(function (x) { return x.fol; }), buy = buyCases(d), bj = buy.filter(function (x) { return !x.wait; }), tr = trainCases(d);
    var row = function (k, n, s, done, none) { return { k: k, n: n, s: s, say: s[0] ? s[0] + done[0] + ' 중 ' + s[1] + done[1] : none }; };
    return { ht: ht, sub: sub, buy: buy, tr: tr, rows: [
      row('ht', '하프타임 조언', stat(ht), ['번', '번 후반이 나아짐'], '하프타임에 따른 조언을 기록해 주세요'),
      row('sub', '교체 추천', stat(sy), ['번', '번 효과'], '경기 중 추천한 선수를 바꾸면 쌓여요'),
      row('buy', '영입 추천', stat(bj), ['명', '명 주전으로 정착'], buy.length ? buy.length + '명 영입 · 아직 지켜보는 중' : '자리별 추천을 잠그고 그 선수를 데려오면 쌓여요'),
      row('tr', '훈련 추천', stat(tr.L), ['명', '명이 평균보다 더 성장'], tr.fol ? tr.fol + '명이 훈련 중이에요. 석 달 뒤에 비교해요' : '훈련 화면의 추천을 따르면 석 달 뒤 비교해요')] };
  }
  function verdict(s) { var r = s[0] ? s[1] / s[0] : 0; return s[0] < MIN ? ['', '기록 부족'] : r >= GOOD ? ['up', '믿을 만함'] : r >= WEAK ? ['mid', '반반'] : ['dn', '자주 빗나감']; }

  // ── card ──
  function nm(n) { try { return Y.lastName(Y.cleanName ? Y.cleanName(n) : n); } catch (e) { return String(n || ''); } }
  function tm(n) { return Y.cleanName ? Y.cleanName(n) : String(n || ''); }
  function md(s) { var m = /^\d{4}-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? +m[1] + '/' + +m[2] : ''; }
  function mark(ok, t) { return '<i class="' + (ok ? 'up' : 'dn') + '">' + t + '</i>'; }
  function lines(L) { return L.length ? '<ul class="ln-l">' + L.map(function (x) { return '<li><b>' + x[0] + '</b><span>' + x[1] + '</span>' + x[2] + '</li>'; }).join('') + '</ul>' : ''; }
  function evHt(d, M) {
    if (!M.ht.length) return '<p>아직 기록한 조언이 없어요. 하프타임에 조언대로 바꿨다면 ‘바꿨으면 눌러서 기록’을 눌러 주세요.</p>';
    var nx = (d.next || [])[0], home = UI.v ? UI.v === 'h' : !!(nx && nx.home), w = home ? '홈' : '원정', st = venue(M.ht, home), ot = venue(M.ht, !home), has = function (k) { return st(k)[0] + ot(k)[0]; };
    var base = KO.filter(has).map(function (k) { return { lk: k, c: KN[k][1] }; }), now = sorted(base, st), fixed = ['lead', 'chase', 'red', 'etc'].filter(has);
    var num = function (s) { return s[0] ? times(s) : '아직 없음'; };
    var rows = now.map(function (t, i) { var b = base.indexOf(t); return '<tr><td>' + (i + 1) + '</td><th>' + KN[t.lk][0] + '</th><td>' + num(st(t.lk)) + '</td><td>' + (b > i ? mark(1, '▲ ' + (b + 1) + '위에서') : b < i ? mark(0, '▼ ' + (b + 1) + '위에서') : '그대로') + '</td></tr>'; }).join('')
      + fixed.map(function (k) { return '<tr class="ln-fx"><td></td><th>' + KN[k][0] + '</th><td>' + num(st(k)) + '</td><td title="점수와 상황에 따라 나오는 조언이라 순서를 바꾸지 않아요">순서 고정</td></tr>'; }).join('');
    var why = now.filter(function (t) { return level(st(t.lk)) < 0; }).slice(0, 2).map(function (t) { var a = st(t.lk), b = ot(t.lk); return '<p>‘' + KN[t.lk][0] + '’는 ' + w + ' <b class="dn">' + times(a) + '</b>' + (b[0] ? ', ' + (home ? '원정' : '홈') + ' <b class="' + (b[1] / b[0] >= GOOD ? 'up' : '') + '">' + times(b) + '</b>' : '') + '이에요. 그래서 ' + w + '에서' + (level(b) < 0 ? '도' : '만') + (now.indexOf(t) > base.indexOf(t) ? ' 뒤로 미뤄요.' : ' 뒤쪽에 둬요.') + '</p>'; }).join('');
    return '<div class="ln-v"><span>' + w + '에서 쓰는 순서</span>' + ['a', 'h'].map(function (v) { return '<button type="button" data-lnv="' + v + '" class="' + ((v === 'h') === home ? 'on' : '') + '" aria-pressed="' + ((v === 'h') === home) + '">' + (v === 'h' ? '홈' : '원정') + '</button>'; }).join('') + '</div>'
      + '<table><thead><tr><td></td><th>조언</th><td>나아짐</td><td>순서</td></tr></thead><tbody>' + rows + '</tbody></table>' + (why || '<p>홈과 원정을 나눠서 ' + MIN + '번 이상 본 조언 중 자주 빗나간 건 뒤로 미뤄요.</p>')
      + lines(M.ht.slice(-4).reverse().map(function (x) { return [esc(tm(x.opp)) + ' ' + x.us + '-' + x.th, md(x.date) + ' · ' + esc(KN[x.k][0]) + ' · ' + esc(x.why), x.v === 'same' ? '<i>비슷</i>' : mark(x.ok, x.ok ? '나아짐' : '나빠짐')]; }));
  }
  function evSub(d, M) {
    var y = M.sub.filter(function (x) { return x.fol; }), n = M.sub.filter(function (x) { return !x.fol; }), g = function (L) { return L.reduce(function (s, x) { s[0] += x.gf; s[1] += x.ga; return s; }, [0, 0]); }, a = g(y), b = g(n);
    if (!M.sub.length) return '<p>아직 기록이 없어요. 추천 뒤 15분간 무실점이거나 상대보다 더 넣으면 효과로 봐요.</p>';
    return '<table><thead><tr><th>추천 뒤 15분</th><td>횟수</td><td>득점</td><td>실점</td></tr></thead><tbody><tr><th>추천대로 교체</th><td>' + y.length + '</td><td>' + a[0] + '</td><td>' + a[1] + '</td></tr><tr><th>교체 안 함</th><td>' + n.length + '</td><td>' + b[0] + '</td><td>' + b[1] + '</td></tr></tbody></table><p>추천한 때부터 15분간 봐요. 경기가 먼저 끝나면 그때까지만 세요.</p>'
      + lines(y.slice(-5).reverse().map(function (x) { return [esc(nm(x.who)) + ' ' + x.min + '′', md(x.date) + ' ' + esc(tm(x.opp)) + ' · 득점 ' + x.gf + ' 실점 ' + x.ga, mark(x.ok, x.ok ? '효과' : '빗나감')]; }));
  }
  function evBuy(d, M) {
    if (!M.buy.length) return '<p>스카우팅의 자리별 추천에서 오늘 추천을 잠가 두면, 그중 데려온 선수가 자리를 잡았는지 봐요.</p>';
    return lines(M.buy.slice(0, 8).map(function (x) { return [esc(nm(x.who)), (x.slot ? esc(x.slot) + ' · ' : '') + '올 시즌 ' + x.min + '분 / 기준 ' + x.need + '분', x.wait ? '<i>지켜보는 중</i>' : mark(x.ok, x.ok ? '정착' : '못 미침')]; })) + '<p>추천을 잠근 날 정한 출전 시간을 채우면 정착이에요. 1년이 지나기 전에는 못 미쳐도 세지 않아요.</p>';
  }
  function evTr(d, M) {
    var T = M.tr; if (!T.L.length) return '<p>' + (T.from && T.fol ? '추천을 안 따른 선수가 ' + MIN + '명은 있어야 비교할 수 있어요.' : '추천 훈련을 석 달 넘게 하면, 안 한 선수보다 능력치가 더 올랐는지 비교해요.') + '</p>';
    var f = function (v) { return (v > 0 ? '+' : '') + (Math.round(v * 10) / 10); };
    return lines(T.L.slice(0, 8).map(function (x) { return [esc(nm(x.who)), '보이는 능력치 합 ' + f(x.g), mark(x.ok, x.ok ? '더 자람' : '비슷하거나 덜')]; })) + '<p>' + esc(T.from.replace('-', '년 ')) + '월부터 봤어요. 추천을 안 따른 ' + T.no + '명은 평균 ' + f(T.avg) + '이에요. 나이 차이도 있어서 참고로만 봐요.</p>';
  }
  var EV = { ht: evHt, sub: evSub, buy: evBuy, tr: evTr };
  function inner(d) {
    var M = model(d), any = M.rows.some(function (r) { return r.s[0] >= MIN; });
    return '<header><b>비서 성적표</b><span>' + esc(tm(d.club)) + '</span></header>' + M.rows.map(function (r) {
      var v = verdict(r.s), on = UI.k === r.k;
      return '<button type="button" class="ln-r" data-lnk="' + r.k + '" aria-expanded="' + on + '"><span><b>' + r.n + '</b><small>' + esc(r.say) + '</small></span><u aria-hidden="true"><u class="' + v[0] + '" style="width:' + (v[0] ? Math.round(r.s[1] / r.s[0] * 100) : 0) + '%"></u></u><em class="' + v[0] + '">' + v[1] + '</em></button>' + (on ? '<div class="ln-e">' + EV[r.k](d, M) + '</div>' : '');
    }).join('') + '<footer>' + (any ? '직접 따른 조언만 평가해요.' : '<b>기록이 더 필요해요.</b> ' + MIN + '번 이상 쌓이면 평가해요.') + '</footer>';
  }
  function html(d) {
    if (!d) return ''; css();
    if (!Y.mods.htrx) Y.loadMod('htrx', redraw);
    return '<section class="ln" aria-label="비서 성적표">' + inner(d) + '</section>';
  }
  function redraw() { var d = Y.data ? Y.data() : Y.state.data; if (!d) return; [].forEach.call(document.querySelectorAll('.ln'), function (el) { el.innerHTML = inner(d); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.ln [data-lnk],.ln [data-lnv]'); if (!b) return; var v = b.getAttribute('data-lnv'), k = b.getAttribute('data-lnk');
    if (v) UI.v = v; else { UI.k = UI.k === k ? '' : k; UI.v = ''; }
    redraw(); var f = document.querySelector('.ln [' + (v ? 'data-lnv="' + v : 'data-lnk="' + k) + '"]'); if (f) f.focus({ preventScroll: true });
  });
  function css() {
    if (document.getElementById('ln-css')) return; var s = document.createElement('style'); s.id = 'ln-css';
    s.textContent = '.cc-ov.sc-on .cc-box{height:auto;max-height:calc(100vh - 40px)}.cc-ov.sc-on .cc-adv-list{flex:1 1 auto}.ln{overflow-wrap:anywhere;--lg:var(--uic5_14_1,#3fbf7f);--lw:var(--uic2_15_1,#f0a142);--lr:var(--uic1_15_1,#ff8f88);container-type:inline-size;max-width:720px;margin:0 auto;border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--panel);color:var(--ink);font-size:13px;line-height:1.45;word-break:keep-all;text-align:left}'
      + 'html[data-theme="light"] .ln{--lg:var(--uic5_9_1,#14603a);--lw:var(--uic2_10_1,#8a4b00);--lr:var(--uic1_10_2,#b3261e)}'
      + '.ln header{display:flex;justify-content:space-between;gap:10px;align-items:baseline;padding:9px 14px;border-bottom:1px solid var(--line);background:var(--soft)}.ln header b{font-size:15px}.ln header span{color:var(--muted)}'
      + '.ln .ln-r{display:grid;grid-template-columns:minmax(0,1fr) minmax(70px,130px) 84px;gap:12px;align-items:center;width:100%;margin:0;padding:9px 14px;border:0;border-bottom:1px solid var(--line);border-radius:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}'
      + '.ln .ln-r:hover,.ln .ln-r[aria-expanded="true"]{background:var(--soft)}.ln .ln-r:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}.ln-r b{display:block;font-size:14px}.ln-r small{display:block;font-size:12px;color:var(--muted)}'
      + '.ln-r>u{display:block;height:7px;border-radius:4px;background:var(--line);overflow:hidden;text-decoration:none}.ln-r>u>u{display:block;height:100%;background:var(--lw)}.ln-r>u>u.up{background:var(--lg)}.ln-r>u>u.dn{background:var(--lr)}'
      + '.ln-r em{font-style:normal;font-weight:800;text-align:right;color:var(--muted)}.ln .up{color:var(--lg)}.ln .dn{color:var(--lr)}.ln em.mid{color:var(--lw)}'
      + '.ln-e{padding:10px 14px;border-bottom:1px solid var(--line)}.ln-e p{margin:8px 0 0;color:var(--muted)}.ln-e p:first-child{margin-top:0}.ln-e i{font-style:normal;font-weight:700;white-space:nowrap}'
      + '.ln-v{display:flex;gap:6px;align-items:center;margin-bottom:6px}.ln-v span{flex:1;font-weight:700}.ln .ln-v button{font:inherit;font-size:12px;font-weight:700;padding:3px 11px;border-radius:7px;border:1px solid var(--line);background:none;color:var(--muted);cursor:pointer}.ln .ln-v button.on{border-color:var(--acc);color:var(--ink);background:var(--soft)}'
      + '.ln table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.ln tr,.ln td,.ln th{background:none}.ln td,.ln th{padding:5px 6px;border-bottom:1px solid var(--line);text-align:right;white-space:nowrap}.ln th{text-align:left;font-weight:600;white-space:normal;color:var(--ink)}.ln thead td,.ln thead th{font-size:12px;color:var(--muted)}.ln td:first-child{width:1.6em;text-align:left;font-weight:800}.ln tr.ln-fx th,.ln tr.ln-fx td{color:var(--muted)}'
      + '.ln-l{list-style:none;margin:8px 0 0;padding:0}.ln-l:first-child{margin-top:0}.ln-l li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;padding:5px 0;border-top:1px solid var(--line)}.ln-l:first-child li:first-child{border-top:0}.ln-l span{grid-row:2;color:var(--muted);font-size:12px}.ln-l i{grid-column:2;grid-row:1/3;align-self:center}'
      + '.ln footer{padding:9px 14px;font-size:12px;color:var(--muted);background:var(--soft)}.ln footer b{color:var(--ink)}'
      + '@container (max-width:420px){.ln .ln-r{grid-template-columns:minmax(0,1fr) 84px}.ln-r>u{grid-column:1/-1;grid-row:2}.ln .ln-r{gap:5px 8px;padding:10px 12px}.ln .ln-r>u{height:5px}.ln .ln-e{padding-inline:10px}.ln .ln-e :is(td,th){padding-inline:3px;white-space:normal}.ln .ln-e td:last-child{min-width:4.7em}.ln .ln-l li{overflow-wrap:anywhere}}';
    s.textContent += '@media(max-width:560px){.cc-ov.sc-on .cc-head{display:grid;grid-template-columns:1fr auto auto;align-items:start;gap:6px;padding:12px}.cc-ov.sc-on .cc-head .co-av,.cc-ov.sc-on .cc-head .cc-kick{display:none}.cc-ov.sc-on .cc-head>div{display:contents}.cc-ov.sc-on .cc-head h2{grid-area:1/1}.cc-ov.sc-on .cc-head [data-ccset]{grid-area:1/2;margin-right:48px}.cc-ov.sc-on .cc-head .tw-x{grid-area:1/3}.cc-ov.sc-on .cc-head>div>*{grid-column:1/-1}.cc-ov.sc-on .cc-head .cc-rel{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));width:100%}.cc-ov.sc-on .cc-adv-list{padding:10px}}';
    document.head.appendChild(s);
  }
  Y.mods.learn = { html: html, order: order, model: model, _: { kind: kind, sorted: sorted, venue: venue, level: level } };
  if (!Y.mods.htrx) Y.loadMod('htrx');
})();
