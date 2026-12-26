  // 분데스리가: 검은 시계와 구단 색 네모 둘. 네모 안에 큰 숫자가 서고, 순위와 선발 명단도 네모난 판이에요. 우리 팀 판만 구단 색이에요.
  function rail(H, T) {
    return '<div class="ud-rl" style="--n:' + T.length + '">' + T.map(function (r, i) { var o = r.mine; return '<button type="button" class="ud-p' + (o ? ' us' : '') + ' z-' + esc(r.zone || 'no') + '" ' + tblGo + ' title="' + esc((r.pos || i + 1) + '위 ' + r.team + (H.K.zone && H.K.zone(r.zone) ? '\n' + H.K.zone(r.zone) : '')) + '">' + crest(H.d, H.K, r.team) + '<b>' + r.points + '</b><em>' + (r.pos || i + 1) + '</em></button>'; }).join('') + '</div>';
  }
  TH.home = function (H) {
    var R = strip(H, 7);
    return stage(H, 'ud-st') + (H.T.length ? '<div class="cp-st ud-r2"><p class="cp-hd"><b>순위, 승점으로 한 줄</b><span>' + (H.me ? '우리는 ' + H.me.pos + '위, 승점 ' + H.me.points : '') + '</span></p>' + rail(H, H.T) + '</div>' : '')
      + '<div class="cpgr ud-g">' + (R.length ? '<div class="ud-ms" style="--n:' + R.length + '">' + R.map(function (g) { return '<button type="button" class="ud-p' + (g.on ? ' us' : g.past ? ' gy' : '') + '" ' + g.attr + '><small class="dt">' + g.date + '</small>' + crest(H.d, H.K, g.opp) + '<strong>' + (g.sc || g.w) + '</strong><small>' + esc(g.opp) + '</small></button>'; }).join('') + '</div>' : '') + todo(H) + '</div>';
  };
  TH.big = function (p) {
    return '<button type="button" class="cp-ph cp-big" ' + open(p) + ' aria-label="' + esc(clean(p.name)) + ' 선수 창 열기"><strong>' + (p.number || '') + '</strong>' + face(p) + '</button><div class="cp-bd"><h2>' + esc(clean(p.name)) + '</h2><p class="cp-ps">' + who(p) + '</p>' + stats(p) + '<button type="button" class="cpb on" ' + open(p) + '>선수 창 열기</button></div>';
  };
  TH.squad = function (Q) {
    var one = function (p, c) { return man(p, 'ud-p nm ' + (c || ''), '<u>' + (p.number || '') + '</u><b>' + esc(last(p.name)) + '</b><strong>' + rate(p) + '</strong>' + tag(p)); };
    return '<div class="cp-st ud-sq"><div class="cp-l"><p class="cp-hd"><b>' + (Q.has ? '오늘의 선발' : '자주 뛴 11명') + (Q.form ? ' ' + esc(Q.form) : '') + '</b><span>' + side() + '</span></p>' + [['공격', 3], ['미드', 2], ['수비', 1], ['골키퍼', 0]].map(function (z) { var A = Q.xi.filter(function (a) { return a.ln === z[1]; }).sort(function (a, b) { return a.x - b.x; }); return A.length ? '<div class="cp-ln"><h2>' + z[0] + '</h2><div>' + A.map(function (a) { return one(a.p); }).join('') + '</div></div>' : ''; }).join('')
      + '<div class="cp-ln sb"><h2>교체</h2><div>' + Q.sub.slice(0, 8).map(function (p) { return one(p, 'gy'); }).join('') + '</div></div></div><section class="ud-p cp-me ud-me" id="uqPanel">' + TH.big(Q.me) + '</section></div>';
  };
  TH.live = function (V) {
    var F = V.flow(45);
    return stageL(V, 'ud-lv', (F ? '<div class="cp-fl" title="위쪽은 우리 공격, 아래쪽은 상대 공격">' + F.map(function (v, i) { var on = i * 2 < V.min || V.over; return '<i class="' + (!on ? 'z' : v >= 0 ? 'u' : 'o') + '" style="--q:' + (on ? Math.round(12 + Math.abs(v) * 88) : 6) + '%"></i>'; }).join('') + '</div>' : '')
      + '<p class="cp-hd"><b>' + (F ? '위는 우리 공격, 아래는 상대 공격' : '') + '</b>' + nowLine(V) + '</p>' + (V.now ? rail({ d: V.d, K: V.K }, V.now.T) : ''));
  };
