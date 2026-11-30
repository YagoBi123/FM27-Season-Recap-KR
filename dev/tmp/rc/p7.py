import base64
p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
logo=base64.b64encode(open('/tmp/rc/logo64.png','rb').read()).decode()
rep("  var rcImgCache = {};","  var RC_LOGO = 'data:image/png;base64,"+logo+"';\n  var rcImgCache = {}, rcImgWait = {};")
# one fetch per picture, however many places show it
a=s.index("  function rcLoadImages(root, done) {"); b=s.index("  function rcFace(")
s=s[:a]+r"""  function rcLoadImages(root, done) {
    var els = [].slice.call(root.querySelectorAll('[data-img]')), left = els.length;
    if (!left) return done && done();
    var one = function () { if (--left === 0 && done) done(); };
    els.forEach(function (e) {
      var u = e.getAttribute('data-img'), set = function (v) { if (v) { e.style.backgroundImage = 'url(' + v + ')'; e.classList.add('has'); } one(); };
      if (u in rcImgCache) return set(rcImgCache[u]);
      if (rcImgWait[u]) return rcImgWait[u].push(set);
      rcImgWait[u] = [set];
      var fin = function (v) { rcImgCache[u] = v || ''; var w = rcImgWait[u] || []; delete rcImgWait[u]; w.forEach(function (f) { try { f(v || ''); } catch (er) { } }); };
      try {
        fetch(u).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
          if (!b || !/^image\//.test(b.type || '')) return fin('');
          var fr = new FileReader(); fr.onload = function () { fin(fr.result); }; fr.onerror = function () { fin(''); }; fr.readAsDataURL(b);
        }).catch(function () { fin(''); });
      } catch (er) { fin(''); }
    });
  }
  function rcLogo(kind, id) { return id == null || id === '' ? '' : '<i class="rc-lg" data-img="/img/' + kind + '/' + (kind === 'comp' ? encodeURIComponent(id) : id) + '"></i>'; }
"""+s[b:]
rep(".rc-crest.has{background-color:transparent}",".rc-crest.has{background-color:transparent;color:transparent}.rc-lg{display:none}.rc-lg.has{display:inline-block;width:24px;height:24px;margin-right:8px;vertical-align:-5px;background:center/contain no-repeat;flex:none}.rc-lr .rc-lg.has{width:20px;height:20px;vertical-align:-4px}.rc-ylogo{display:inline-block;width:20px;height:20px;margin-right:7px;vertical-align:-5px;border-radius:5px;background:center/contain no-repeat}")
rep("<span class=\"rc-made\">Made with Yagobi</span>","<span class=\"rc-made\"><i class=\"rc-ylogo\" style=\"background-image:url(' + RC_LOGO + ')\"></i>Made with Yagobi</span>")
rep(".rc-made{opacity:.75;letter-spacing:.04em}",".rc-made{opacity:.85;letter-spacing:.04em}")
# table logos
rep("<span class=\"n\">' + esc(x.team) + '</span>","<span class=\"n\">' + rcLogo('club', x.logo) + esc(x.team) + '</span>")
# transfers: club logos
rep("'</strong><span>' + esc((x.club ? x.club + '에서' : '') + (p ?","'</strong><span>' + rcLogo('club', x.clubId) + esc((x.club ? x.club + '에서' : '') + (p ?")
rep("'</strong><span>' + esc(x.club ? x.club + '(으)로' : '') + '</span></div>'; };","'</strong><span>' + rcLogo('club', x.clubId) + esc(x.club ? x.club + '(으)로' : '') + '</span></div>'; };")
# competitions: logos, and a result even when the cup list has no outcome
a=s.index("    var cupOf = {}; (d.cups || []).forEach(function (c) { cupOf[c.name] = c; });"); b=s.index("    var T = d.table || [], zc =")
s=s[:a]+r"""    var nk = function (v) { return String(v || '').replace(/\s+/g, ''); }, cupOf = {}, alive = {}, runOf = {};
    (d.cups || []).forEach(function (c) { cupOf[nk(c.name)] = c; });
    (d.cupRuns || []).forEach(function (c) { runOf[nk(c.name)] = c; if (c.status === 'alive') alive[c.name] = c; });
    var cupOut = function (name) { var cu = cupOf[nk(name)], ru = runOf[nk(name)]; return cu && cu.winner ? '우승' : cu && cu.outcome ? cu.outcome : ru && ru.status === 'out' ? (ru.outStage ? ru.outStage + ' 탈락' : '탈락') : ru && ru.status === 'alive' ? (ru.next && ru.next.stage ? ru.next.stage + ' 진출' : '진행 중') : ru && ru.status === 'won' ? '우승' : ''; };
    var nComp = Math.min((r.comps || []).length, 4);
    var comps = (r.comps || []).slice(0, 4).map(function (c) { var cu = cupOf[nk(c.name)], out = c.league ? (s.position ? (done ? '최종 ' : '현재 ') + s.position + '위' : '리그') : cupOut(c.name), rec = c.played + '경기 ' + c.won + '승 ' + c.drawn + '무 ' + c.lost + '패';
      return '<div class="rc-cp' + (cu && cu.winner || (c.league && done && s.position === 1) ? ' win' : '') + '"><small>' + rcLogo('comp', c.name) + esc(c.name) + '</small><b>' + esc(out || c.won + '승 ' + c.drawn + '무 ' + c.lost + '패') + '</b><span>' + (out ? rec : c.played + '경기') + (nComp >= 3 ? '' : ' · ' + c.gf + '득 ' + c.ga + '실') + '</span></div>'; }).join('');
"""+s[b:]
rep(".rc-cp small{display:block;",".rc-cp small .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:6px}.rc-cp small{display:block;")
# trophies page run list uses the same outcome
rep(".concat((d.cups || []).slice(0, 4).map(function (c) { return [c.name, (c.outcome || '–') + (!done && !c.winner && alive[c.name] ? ' · 진행 중' : '')]; }));",".concat((d.cups || []).slice(0, 4).map(function (c) { return [c.name, (cupOut(c.name) || '–') + (!done && !c.winner && alive[c.name] && !/진행|진출/.test(cupOut(c.name)) ? ' · 진행 중' : '')]; }));")
rep(".rc-li span{grid-column:1/-1;",".rc-li span .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:6px}.rc-li span{grid-column:1/-1;")
open(p,'w',encoding='utf-8').write(s)
