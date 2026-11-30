p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
rep("  function paperCard(d) {\n    var p = d.paper, news = d.news || [];\n",
r"""  // The people a season column needs: best rated, top scorer and maker, best youngster, the regular who struggled, most minutes, graded signings.
  function seasonPicks(d) {
    var sq = (d.squad || []).filter(function (p) { return p.name; }), played = (d.status || {}).played || 0;
    var by = function (k) { return sq.slice().sort(function (a, b) { return (b[k] || 0) - (a[k] || 0); })[0]; };
    var rated = sq.filter(function (p) { return p.rating && (p.apps || 0) >= Math.max(3, Math.round(played * 0.3)); }).sort(function (a, b) { return b.rating - a.rating; });
    var sign = []; try { sign = gradeSignings(d).filter(function (x) { return x.key !== 'wait' && x.key !== 'gone'; }).sort(function (a, b) { return b.score - a.score; }); } catch (e) { sign = []; }
    return { mvp: rated[0], scorer: by('goals'), maker: by('assists'), young: rated.filter(function (p) { return p.age && p.age <= 21; })[0], flop: rated.length > 3 ? rated[rated.length - 1] : null, iron: by('minutes'), sign: sign };
  }
  function paperCard(d) {
    var p = d.paper, news = d.news || [];
    // The season-end special: the front page the mod wrote, then the season column with its report card, the studio, the market and the back page.
    if (d.seasonComplete && p && d.status && d.status.played) {
      try {
        var sf2 = function (f) { try { return f(d) || ''; } catch (e) { return ''; } };
        var mast2 = '<div class="pp-mast"><b>FM 스포츠 데일리</b><span>' + esc(p.edition || ymd(d.gameDate)) + '</span></div>';
        var front = '<div class="pp-mast"><b>' + esc(p.masthead || 'FM 스포츠 데일리') + '</b><span>' + esc(p.edition || ymd(d.gameDate)) + '</span></div>'
          + (p.kicker ? '<span class="pp-kick">' + esc(p.kicker) + '</span>' : '') + '<h2>' + esc(p.headline) + '</h2>' + (p.subhead ? '<p class="pp-sub">' + esc(p.subhead) + '</p>' : '')
          + (p.lead ? '<p class="pp-lead">' + esc(p.lead) + '</p>' : '') + (p.body || []).slice(0, 4).map(function (t) { return '<p>' + esc(cleanText(t)) + '</p>'; }).join('')
          + (p.quote ? '<blockquote>“' + esc(p.quote) + '”' + (p.quoteBy ? '<cite>— ' + esc(String(p.quoteBy).replace(/^[—\-\s]+/, '')) + '</cite>' : '') + '</blockquote>' : '')
          + (news.length ? '<div class="pp-news">' + news.map(function (n) { return '<div><span>' + esc(n.kicker || '') + '</span><b>' + esc(cleanText(n.title)) + '</b><p>' + esc(cleanText(n.text)) + '</p></div>'; }).join('') + '</div>' : '');
        var colS = ''; try { colS = seasonColumnHtml(d, false, seasonPicks(d)); } catch (e) { colS = ''; }
        var sd2 = 0, sk2 = (d.season || '') + (d.club || ''); for (var q2 = 0; q2 < sk2.length; q2++) sd2 = (sd2 * 31 + sk2.charCodeAt(q2)) % 100003;
        var studio2 = ''; try { studio2 = punditHtml(d, function (list, salt) { return list[(sd2 + (salt || 0) * 7) % list.length]; }); } catch (e) { studio2 = ''; }
        var trn2 = sf2(transferNewsHtml), rum2 = sf2(paperRumorsHtml), back2 = sf2(paperRatingsHtml), toon2 = sf2(paperCartoonHtml), let2 = sf2(paperLettersHtml);
        var pages = [{ tab: '1면 · 결산 특집', html: front }, { tab: '2면 · 시즌 칼럼', html: colS ? '<div class="pp-col">' + mast2 + colS + '</div>' : '' }, { tab: '3면 · 스튜디오', html: studio2 ? mast2 + studio2 : '' },
          { tab: '4면 · 이적·루머', html: trn2 || rum2 ? mast2 + trn2 + rum2 : '' }, { tab: '5면 · 평점·만평·독자', html: back2 || toon2 || let2 ? mast2 + back2 + '<div class="pp-two"><div>' + toon2 + '</div><div>' + let2 + '</div></div>' : '' }].filter(function (x) { return x.html; });
        if (pages.length > 1) return '<div class="card paper"><button type="button" class="pp-zoom" data-ppzoom="1" title="신문을 크게 펼쳐 봐요">🔍 크게 보기</button>' + bookHtml('paper', pages) + '</div>';
      } catch (e) { }
    }
""")
if 'function cleanText' not in s:
    rep("  function cleanName(n) {","  function cleanText(t) { t = String(t == null ? '' : t); try { t = t.normalize('NFC'); } catch (e) { } return t.replace(/[\\u00B4\\u02CA\\u0301]/g, ''); }\n  function cleanName(n) {")
open(p,'w',encoding='utf-8').write(s)
