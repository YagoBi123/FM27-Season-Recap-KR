f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:70]); s=s.replace(a,b)
rep("    var lab = c.kp ? ['DIV', 'HAN', 'KIC', 'REF', 'SPD', 'POS'] : ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'];\n    var starRow",
"""    var lab = c.kp ? ['DIV', 'HAN', 'KIC', 'REF', 'SPD', 'POS'] : ['PAC', 'SHO', 'PAS', 'DRI', 'DEF', 'PHY'];
    // The frame grows with the number on the card: plain up to 59, then a step up every five (60, 65 … 90+).
    var shownOvr = cardShow(c, S), ovrN = parseInt(shownOvr, 10); if (!(ovrN > 0)) ovrN = c.ovr || 0;
    var step = ovrN >= 60 ? Math.min(7, Math.floor((ovrN - 55) / 5)) : 0, stepCls = step ? ' ot o' + (55 + step * 5) : '';
    var pips = step ? '<i class="yc-step" title="카드 등급 ' + step + '단계 (숫자 ' + (55 + step * 5) + (step >= 7 ? '+' : '~' + (59 + step * 5)) + ')">' + new Array(step + 1).join('<u></u>') + '</i>' : '';
    var starRow""")
rep("""(c.shiny ? ' shiny' : '') + (opt && opt.small ? ' sm' : '') + '" data-ycard=""", """(c.shiny ? ' shiny' : '') + stepCls + (opt && opt.small ? ' sm' : '') + '" data-ycard=""")
rep("""'<div class="yc-top"><b class="yc-ovr">' + cardShow(c, S) + '</b>""", """'<div class="yc-top"><b class="yc-ovr">' + shownOvr + '</b>' + pips + '""")
a="""pitchHtml(d) + leadersHtml(players, ['rating', 'goals', 'assists']) + '</div>'"""
rep(a, """pitchHtml(d) + '<div class="pitch-side">' + leadersHtml(players, ['rating', 'goals', 'assists']) + (function () { var on = true; try { on = localStorage.getItem('yagobi.pitchcards') !== 'off'; } catch (e) { } if (!on) return ''; var more = ''; try { more = leadersHtml(players, ['ga', 'mins']).replace('leaders l2', 'leaders l3') + rareCardsBox(d); } catch (e) { more = ''; } return more; })() + '</div></div>'""")
rep("  function leadersHtml(players, keys) {", """  // Beside the card pitch: the season's rarest cards, so the tall pitch has company.
  function rareCardsBox(d) {
    var S = cardsAll(d), list = (S.list || []).filter(function (c) { return c.club === d.club && c.sea === d.season && CARD_T[c.t] && c.t !== 'base'; }).sort(function (a, b) { return CARD_T[b.t].rar - CARD_T[a.t].rar || (b.ovr || 0) - (a.ovr || 0); }).slice(0, 6);
    if (!list.length) return '';
    return '<div class="card ps-rare"><h3>🎴 이번 시즌 귀한 카드<small>귀한 순서 · <button type="button" class="linkbtn" data-go="cards">카드 앨범 →</button></small></h3><div class="ps-cards">' + list.map(function (c) { return '<span data-pid="' + esc(c.n) + '">' + cardHtml(c, S, { small: true }).replace(/ data-ycard="[^"]*"/, '') + '</span>'; }).join('') + '</div></div>';
  }
  function leadersHtml(players, keys) {""")
open(f,'w',encoding='utf-8').write(s)
