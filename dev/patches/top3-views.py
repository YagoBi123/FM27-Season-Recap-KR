# TOP 3 views (jacob 12-03: "6개 다 넣고 버튼, 기본 A"): the dashboard's 득점·도움·평점 TOP 3 card gets six views switched
# from its top-right corner — TOP 3 (default) · 공격P · xG · 포지션 · 스탯 · 시상식 — remembered in localStorage yagobi.t3View.
# Usage: python3 top3-views.py <path to app.js> (idempotent).
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 't3Views(' in s: print('already patched'); sys.exit(0)
def rep(old, new):
    global s
    assert s.count(old) == 1, (old[:90], s.count(old)); s = s.replace(old, new)

rep("""    return '<div class="td-top3 kpi kt3 t3v2' + (R.length ? ' t3x3' : '') + '" data-go="squad"><div class="t3-ttl">득점 · 도움' + (R.length ? ' · 평점' : '') + ' TOP 3</div><div class="t3-2">'""",
    """    var t3V = t3View(), t3X = ''; try { t3X = t3Views(d, sq, minApps); } catch (e) { t3X = ''; } if (!t3X) t3V = 'top';
    return '<div class="td-top3 kpi kt3 t3v2 t3sx' + (R.length ? ' t3x3' : '') + '" data-t3v="' + t3V + '" data-go="squad"><div class="t3-ttl"><span class="t3-tt">' + T3_V.map(function (x) { return '<i data-t3s="' + x[0] + '">' + (x[0] === 'top' ? '득점 · 도움' + (R.length ? ' · 평점' : '') + ' TOP 3' : x[2]) + '</i>'; }).join('') + '</span>' + (t3X ? '<span class="sf-sw t3-sw" role="group" aria-label="보기">' + T3_V.map(function (x) { return '<button type="button" data-t3set="' + x[0] + '" title="' + x[2] + '">' + x[1] + '</button>'; }).join('') + '</span>' : '') + '</div><div class="t3-top">' + '<div class="t3-2">'""")
rep("""(sh ? ' · 팀 골의 <b>' + sh + '%</b>가 ' + nm(G[0]) : '') + '</div>' : '') + '</div>';""",
    """(sh ? ' · 팀 골의 <b>' + sh + '%</b>가 ' + nm(G[0]) : '') + '</div>' : '') + '</div>' + t3X + '</div>';""")

helpers = r'''
  // ---- TOP 3 card views (12-03). All from the squad (goals, assists, rating, minutes, line) and the season stats (xG, xA, …).
  var T3_V = [['top', 'TOP 3', '득점 · 도움 · 평점 TOP 3'], ['ga', '공격P', '공격 포인트 레이스'], ['xg', 'xG', '기대 대비 결정력'], ['pos', '포지션', '포지션별 MVP'], ['st', '스탯', '팀 스탯 리더'], ['aw', '시상식', '올해의 선수 레이스']];
  function t3View() { var v = ''; try { v = localStorage.getItem('yagobi.t3View') || ''; } catch (e) { } return /^(top|ga|xg|pos|st|aw)$/.test(v) ? v : 'top'; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-t3set]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var v = b.getAttribute('data-t3set'), box = b.closest('.td-top3'); if (box) box.setAttribute('data-t3v', v);
    try { localStorage.setItem('yagobi.t3View', v); } catch (er) { }
  }, true);
  function t3Views(d, sq, minApps) {
    var S = {}; ((d.stats && d.stats.players) || []).forEach(function (x) { if (x && x.s) { if (x.id != null) S['i' + x.id] = x.s; S['n' + cleanName(x.name || '')] = S['n' + cleanName(x.name || '')] || x.s; } });
    var st = function (p) { return S['i' + p.id] || S['n' + cleanName(p.name)] || {}; };
    var nm = function (p) { return esc(lastName(cleanName(p.name))); }, pid = function (p) { return ' data-pid="' + esc(p.name) + '"'; };
    var face = function (p) { return faceHtml(p.id, p.name, 'face xs', 'me'); };
    var n1 = function (v) { return num(v, 1); }, sg = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + num(Math.abs(v), 1); };
    var hasX = sq.some(function (p) { var x = st(p); return (x.xg || 0) + (x.xa || 0) > 0; });
    var out = '';
    // 공격P: goals + assists as one bar, the expected (xG + xA) as a dashed mark.
    var GA = sq.filter(function (p) { return (p.goals || 0) + (p.assists || 0) > 0; }).sort(function (a, b) { return ((b.goals || 0) + (b.assists || 0)) - ((a.goals || 0) + (a.assists || 0)) || (b.goals || 0) - (a.goals || 0); }).slice(0, 5);
    if (!GA.length) return '';
    var mx = GA.reduce(function (m, p) { var x = st(p); return Math.max(m, (p.goals || 0) + (p.assists || 0), (x.xg || 0) + (x.xa || 0)); }, 1);
    var tg = sq.reduce(function (t, p) { return t + (p.goals || 0); }, 0);
    out += '<div class="t3x t3x-ga">' + GA.map(function (p, i) { var x = st(p), e = (x.xg || 0) + (x.xa || 0); return '<div class="t3-gr"' + pid(p) + ' title="' + esc(cleanName(p.name) + ' · ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움' + (e ? ' · 기대 ' + n1(e) : '')) + '"><span class="t3-n">' + (i + 1) + '</span>' + face(p) + '<b>' + nm(p) + '</b><span class="t3-gb"><i class="g" style="width:' + ((p.goals || 0) / mx * 100) + '%"></i><i class="a" style="width:' + ((p.assists || 0) / mx * 100) + '%"></i>' + (e && hasX ? '<u style="left:' + (e / mx * 100) + '%"></u>' : '') + '</span><em>' + ((p.goals || 0) + (p.assists || 0)) + '<small>' + (p.goals || 0) + '+' + (p.assists || 0) + '</small></em></div>'; }).join('')
      + '<p class="t3-ft"><i class="lg g"></i>골 <i class="lg a"></i>도움' + (hasX ? ' · 점선 = 기대(xG+xA)' : '') + (tg ? ' · 팀 득점 <b>' + tg + '</b>' : '') + '</p></div>';
    // xG: how far over (or under) the expected each player finished and created.
    if (hasX) {
      var dl = function (k, xk, unit, xl) { return sq.map(function (p) { var x = st(p); return { p: p, v: p[k] || 0, x: x[xk] || 0 }; }).filter(function (o) { return o.v + o.x >= 2; }).sort(function (a, b) { return (b.v - b.x) - (a.v - a.x); }).slice(0, 4).map(function (o) { var df = o.v - o.x; return '<div class="t3-xr"' + pid(o.p) + '>' + face(o.p) + '<b>' + nm(o.p) + '</b><span>' + o.v + unit + ' · ' + xl + ' ' + n1(o.x) + '</span><em class="' + (df >= 0 ? 'up' : 'dn') + '">' + sg(df) + '</em></div>'; }).join(''); };
      var tx = sq.reduce(function (t, p) { return t + (st(p).xg || 0); }, 0), tgd = tg - tx;
      out += '<div class="t3x t3x-xg"><div class="t3-xc"><h5>🎯 xG보다 더 넣은</h5>' + (dl('goals', 'xg', '골', 'xG') || '<p class="t3-none">아직 없어요</p>') + '</div><div class="t3-xc"><h5>🅰️ xA보다 더 만든</h5>' + (dl('assists', 'xa', '도움', 'xA') || '<p class="t3-none">아직 없어요</p>') + '</div>'
        + '<p class="t3-ft">팀 전체 <b>득점 ' + tg + ' · xG ' + n1(tx) + '</b> → 결정력 <b class="' + (tgd >= 0 ? 'up' : 'dn') + '">' + sg(tgd) + '</b></p></div>';
    } else out += '<div class="t3x t3x-xg"><p class="t3-none">이번 시즌 xG 기록을 아직 못 읽었어요</p></div>';
    // 포지션: the best regular (by average rating) in each part of the team, with the stats that matter there.
    var reg = sq.filter(function (p) { return (p.rating || 0) > 0 && (p.apps || 0) >= minApps; });
    var grp = [['공격', 'atk', function (p) { return !p.keeper && p.line >= 4; }, function (p, x) { return [['골', p.goals || 0], ['xG', x.xg != null ? n1(x.xg) : '–']]; }],
      ['중원', 'mid', function (p) { return !p.keeper && (p.line === 2 || p.line === 3); }, function (p, x) { return [['기회 창출', x.cc != null ? x.cc : (x.kp != null ? x.kp : '–')], ['도움', p.assists || 0]]; }],
      ['수비', 'def', function (p) { return !p.keeper && p.line === 1; }, function (p, x) { return [['태클+가로채기', (x.tkc || 0) + (x.int || 0)], ['헤더 성공', x.hdc != null ? x.hdc : '–']]; }],
      ['골키퍼', 'gk', function (p) { return p.keeper || p.line === 0; }, function (p, x) { return [['선방률', x.svp != null ? Math.round(x.svp) + '%' : '–'], ['무실점', x.cs != null ? x.cs : '–']]; }]];
    out += '<div class="t3x t3x-pos">' + grp.map(function (g) { var b = reg.filter(g[2]).sort(function (a, c) { return (c.rating || 0) - (a.rating || 0); })[0]; if (!b) return '<div class="t3-mc k-' + g[1] + '"><span class="t3-mp">' + g[0] + '</span><p class="t3-none">아직 없어요</p></div>'; var kv = g[3](b, st(b));
      return '<div class="t3-mc k-' + g[1] + '"' + pid(b) + '><span class="t3-mp">' + g[0] + '<em>' + num(b.rating, 2) + '</em></span><div class="t3-mw">' + face(b) + '<b>' + nm(b) + '</b></div><div class="t3-mb"><i style="width:' + Math.max(6, Math.min(100, ((b.rating || 6) - 6) / 2 * 100)) + '%"></i></div>' + kv.map(function (k) { return '<div class="t3-kv"><span>' + k[0] + '</span><b>' + k[1] + '</b></div>'; }).join('') + '</div>'; }).join('') + '</div>';
    // 스탯: the team leader per 90 minutes in six areas (regulars with 450+ minutes), the runner-up underneath.
    var p90 = sq.filter(function (p) { return (p.minutes || 0) >= 450; });
    var cats = [['슈팅', 'shots'], ['키패스', 'kp'], ['드리블', 'drb'], ['전진 패스', 'prog'], ['태클', 'tkc'], ['가로채기', 'int']];
    var tiles = cats.map(function (c) { var L = p90.map(function (p) { var v = st(p)[c[1]]; return v ? { p: p, v: v * 90 / p.minutes, t: v } : null; }).filter(Boolean).sort(function (a, b) { return b.v - a.v; }); if (!L.length) return ''; var a = L[0], b = L[1];
      return '<div class="t3-st"' + pid(a.p) + '><small>' + c[0] + '<u>90분당</u></small><div class="t3-sw2">' + face(a.p) + '<b>' + nm(a.p) + '</b><em>' + num(a.v, 1) + '</em></div><div class="t3-sb2"><i style="width:' + (b ? Math.round(b.v / a.v * 100) : 0) + '%"></i></div><span>시즌 ' + Math.round(a.t) + (b ? ' · 2위 ' + nm(b.p) + ' ' + num(b.v, 1) : '') + '</span></div>'; }).filter(Boolean);
    out += '<div class="t3x t3x-st">' + (tiles.length ? tiles.join('') : '<p class="t3-none">450분 이상 뛴 선수의 기록이 쌓이면 나와요</p>') + '</div>';
    // 시상식: a Yagobi guess at the club's player of the season — rating, goals, assists and match MVPs (team-best rating).
    var mom = {}; try { perfAll(d).games.forEach(function (g) { if (!g || !g.ps || g.multi) return; var b = null; g.ps.forEach(function (x) { if (x.r && (!b || x.r > b.r)) b = x; }); if (b) mom[b.n] = (mom[b.n] || 0) + 1; }); } catch (e) { }
    var C = reg.map(function (p) { var m = mom[cleanName(p.name)] || 0; return { p: p, m: m, sc: Math.max(0.1, ((p.rating || 6) - 6.4) * 12 + (p.goals || 0) * 0.55 + (p.assists || 0) * 0.4 + m * 0.9) }; }).sort(function (a, b) { return b.sc - a.sc; }).slice(0, 4);
    var tot = C.reduce(function (t, c) { return t + c.sc * c.sc; }, 0) || 1;
    out += '<div class="t3x t3x-aw"><div class="t3-ah"><span></span><span>선수</span><span>평점</span><span>골</span><span>도움</span><span>MOM</span><span>가능성</span></div>' + C.map(function (c, i) { var pc = Math.round(c.sc * c.sc * 100 / tot); return '<div class="t3-ar' + (i ? '' : ' h1') + '"' + pid(c.p) + '><span class="t3-n">' + (i + 1) + '</span><span class="t3-aw2">' + face(c.p) + '<b>' + nm(c.p) + '</b></span><span>' + num(c.p.rating, 2) + '</span><span>' + (c.p.goals || 0) + '</span><span>' + (c.p.assists || 0) + '</span><span>' + c.m + '</span><span class="t3-pc"><i><u style="width:' + pc + '%"></u></i><em>' + pc + '%</em></span></div>'; }).join('')
      + '<p class="t3-ft">야고비 예상 · 평점 · 골 · 도움 · MOM(그 경기 팀 최고 평점)으로 계산해요</p></div>';
    return out;
  }
'''
anchor = '  function top3Card(d) {'
assert s.count(anchor) == 1
s = s.replace(anchor, helpers + anchor)
open(p, 'w', encoding='utf-8').write(s); print('patched')
