p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
a=s.index("    var lines = {}; (d.lineup || []).forEach(function (x) { (lines[x.line] = lines[x.line] || []).push(x); });")
b=s.index("    var awc = function (t, p, big, sub)")
s=s[:a]+r"""    // The same layout the squad pitch uses: sides from the game, and a lone DM behind a lone CM read as a double pivot.
    var xr = []; try { xr = xiLayout(d.lineup || [], function (x) { return x; }); } catch (e) { xr = []; }
    var rows = xr.map(function (row) { return '<div class="rc-row' + (row.merged ? ' mg' : '') + '">' + row.map(function (q) { var x = q.it, p = byN[cleanName(x.name)] || {}; return '<div class="rc-pl' + (row.merged ? (q.deep ? ' dp' : ' up') : '') + '" style="left:' + (q.x != null ? q.x : 50).toFixed(1) + '%">' + rcFace(x.id != null ? x.id : p.id, x.name) + '<b>' + esc(lastName(x.name)) + '</b><small>' + esc(posName(x.pos) || '') + (p.rating ? ' · ' + num(p.rating, 2) : '') + '</small></div>'; }).join('') + '</div>'; }).join('');
    var shape = xr.slice(0, -1).map(function (r0) { return r0.length; }).reverse().join('-'), shapeOk = xr.length > 2 && shape.split('-').reduce(function (t, v) { return t + (+v); }, 0) === 10;
    var fmName = d.formation && !/^[\d\s-]+$/.test(d.formation) ? d.formation : shapeOk ? shape : d.formation || '주 선발';
"""+s[b:]
rep("<span class=\"rc-fm\">' + esc(d.formation || '주 선발') + ' · 가장 많이 쓴 선발</span>","<span class=\"rc-fm\">' + esc(fmName) + ' · 가장 많이 쓴 선발</span>")
rep(".rc-row{position:relative;z-index:1;display:flex;justify-content:space-around;align-items:center}.rc-pl{width:150px;text-align:center;color:#fff}",".rc-row{position:relative;z-index:1;flex:1;min-height:0}.rc-row.mg{flex:1.7}.rc-pl{position:absolute;top:50%;width:150px;transform:translate(-50%,-50%);text-align:center;color:#fff}.rc-pl.up{top:30%}.rc-pl.dp{top:70%}")
rep(".rc-pitch{position:relative;border-radius:18px;overflow:hidden;border:2px solid rgba(255,255,255,.28);background:repeating-linear-gradient(0deg,#1b6a3a 0 12.5%,#176133 12.5% 25%);display:flex;flex-direction:column;justify-content:space-around;padding:20px 12px}",".rc-pitch{position:relative;border-radius:18px;overflow:hidden;border:2px solid rgba(255,255,255,.28);background:repeating-linear-gradient(0deg,#1b6a3a 0 12.5%,#176133 12.5% 25%);display:flex;flex-direction:column;padding:34px 12px 10px}")
# class clash with the app's own ".top"
rep("' top' : '') + '\">' + (p.goals || 0)","' rc-hi' : '') + '\">' + (p.goals || 0)")
rep("' top' : '') + '\">' + (p.assists || 0)","' rc-hi' : '') + '\">' + (p.assists || 0)")
rep(".rc-tr .top{color:var(--ct);font-weight:900}",".rc-tr .rc-hi{color:var(--ct);font-weight:900}")
# names with combining marks
rep("    return '<div class=\"rc-page ' + o.shape + ' t-' + o.theme","    try { body = body.normalize('NFC'); } catch (e) { }\n    return '<div class=\"rc-page ' + o.shape + ' t-' + o.theme")
open(p,'w',encoding='utf-8').write(s)
