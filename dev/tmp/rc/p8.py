p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
# the app's own font on the pages too
rep("    try { body = body.normalize('NFC'); } catch (e) { }\n","    try { body = body.normalize('NFC'); } catch (e) { }\n    var ff = ''; try { ff = String(getComputedStyle(document.body).fontFamily || '').replace(/\"/g, \"'\").replace(/[<>;]/g, ''); } catch (e) { ff = ''; }\n")
rep("style=\"' + (o.theme === 'navy' ? '' : vars) + '\">","style=\"' + (o.theme === 'navy' ? '' : vars) + (ff ? ';font-family:' + ff : '') + '\">")
rep(".rc-h{font-size:15px;font-weight:900;letter-spacing:.1em;",".rc-h{font-size:15.5px;font-weight:900;letter-spacing:.02em;")
rep("font-size:17px;font-weight:800;letter-spacing:.08em;color:var(--ct)}","font-size:17px;font-weight:800;letter-spacing:.02em;color:var(--ct)}")
rep("font-size:16px;font-weight:900;letter-spacing:.06em}","font-size:16px;font-weight:900;letter-spacing:.01em}")
# cup exits: when, to whom, how
rep("    var nComp = Math.min((r.comps || []).length, 4);","""    var logoOf = {}; (d.table || []).forEach(function (t) { if (t.logo != null) logoOf[t.team] = t.logo; });
    (d.next || []).concat(d.recent || []).forEach(function (g) { if (g && g.logo != null && logoOf[g.opp] == null) logoOf[g.opp] = g.logo; });
    (d.cupRuns || []).forEach(function (c) { (c.games || []).forEach(function (g) { if (g.logo != null && logoOf[g.opp] == null) logoOf[g.opp] = g.logo; }); });
    var cupExit = function (name) { var ru = runOf[nk(name)]; if (!ru || ru.status !== 'out') return ''; var gs = ru.games || [], g = gs[gs.length - 1], by = ru.outBy || (g && g.opp) || ''; if (!by) return '';
      var lg = ru.outLogo != null ? ru.outLogo : logoOf[by]; return rcLogo('club', lg) + esc((g && g.date ? md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') : '') + by + (ru.outScore ? ' ' + ru.outScore : g ? ' ' + g.gf + '-' + g.ga : '') + (g && g.res === 'D' ? ' 승부차기 패' : ' 패')); };
    var nComp = Math.min((r.comps || []).length, 4);""")
rep("'</b><span>' + (out ? rec : c.played + '경기') + (nComp >= 3 ? '' : ' · ' + c.gf + '득 ' + c.ga + '실') + '</span></div>'; }).join('');","'</b>' + (!c.league && cupExit(c.name) ? '<span class=\"rc-ex\">' + cupExit(c.name) + '</span>' : '') + '<span>' + (out ? rec : c.played + '경기') + (nComp >= 3 ? '' : ' · ' + c.gf + '득 ' + c.ga + '실') + '</span></div>'; }).join('');")
rep(".rc-cp.win{border-color:#e8c547;",".rc-cp .rc-ex{font-weight:800;color:var(--ink)}.rc-cp .rc-ex .rc-lg.has{width:18px;height:18px;vertical-align:-4px;margin-right:5px}.rc-cp.win{border-color:#e8c547;")
# moments as tiles with crests
a=s.index("    var gline = function (g) {"); b=s.index("    var rs = '<div class=\"rc-body rc-rs\">")
s=s[:a]+r"""    var h = r.home, a = r.away;
    var mTile = function (label, g, cls) { return '<div class="rc-mt ' + cls + '"><small>' + label + '</small>' + (g ? '<div class="rc-mtr"><i class="rc-mlg"' + (logoOf[g.opp] != null ? ' data-img="/img/club/' + logoOf[g.opp] + '"' : '') + '>' + esc(String(g.opp || '?').charAt(0)) + '</i><b>' + g.gf + ' - ' + g.ga + '</b></div><span>' + esc(md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp) + '</span>' : '<span>아직 없어요</span>') + '</div>'; };
    var haTile = function (label, q) { if (!q || !q.played) return '<div class="rc-mt"><small>' + label + '</small><span>기록 없음</span></div>'; var n = q.played;
      return '<div class="rc-mt"><small>' + label + ' · ' + n + '경기</small><div class="rc-wdl"><s class="W" style="flex:' + (q.won || 0.001) + '"></s><s class="D" style="flex:' + (q.drawn || 0.001) + '"></s><s class="L" style="flex:' + (q.lost || 0.001) + '"></s></div><b class="rc-wt">' + q.won + '승 ' + q.drawn + '무 ' + q.lost + '패</b><span>' + (q.gf || 0) + '득 ' + (q.ga || 0) + '실 · 승률 ' + Math.round(q.won * 100 / n) + '%</span></div>'; };
    var nx = !done ? (d.next || []).slice(0, port ? 1 : 2).map(function (g) { return '<div class="rc-nx"><i class="rc-mlg sm"' + (g.logo != null || logoOf[g.opp] != null ? ' data-img="/img/club/' + (g.logo != null ? g.logo : logoOf[g.opp]) + '"' : '') + '>' + esc(String(g.opp || '?').charAt(0)) + '</i><b>' + esc(md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp) + '</b><span>' + esc(g.comp || '') + '</span></div>'; }).join('') : '';
    var mm = '<div class="rc-mm">' + mTile('🔥 최고의 승리', r.biggestWin, 'w') + mTile('💧 가장 아픈 패배', r.heaviestDefeat, 'l') + haTile('🏠 홈', h) + haTile('✈️ 원정', a) + '</div>' + (nx ? '<div class="rc-nxs"><small>다음 일정</small>' + nx + '</div>' : '');
"""+s[b:]
a=s.index("      + '<div class=\"rc-card\"><div class=\"rc-h\">' + (done ? '시즌의 순간들' : '지금까지의 순간들 · 다음 일정')"); b=s.index("    P.push(['순위표 · 대회', rs, 'table']);")
s=s[:a]+"      + '<div class=\"rc-card\"><div class=\"rc-h\">' + (done ? '시즌의 순간들' : '지금까지의 순간들') + '</div>' + mm + '</div></div></div>';\n"+s[b:]
rep("    // column\n","""    '.rc-mm{display:grid;grid-template-columns:1fr 1fr;gap:10px}.rc-mt{border:1px solid var(--line);border-radius:14px;padding:10px 14px;min-width:0;background:var(--panel)}.rc-mt small{display:block;font-size:14px;font-weight:900;color:var(--mut)}.rc-mt span{display:block;font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-mtr{display:flex;align-items:center;gap:12px;margin:4px 0 2px}.rc-mtr b{font-size:34px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.rc-mt.w .rc-mtr b{color:#22c55e}.rc-mt.l .rc-mtr b{color:#ef4444}.t-light .rc-mt.w .rc-mtr b{color:#15803d}.t-light .rc-mt.l .rc-mtr b{color:#b91c1c}',
    '.rc-mlg{display:inline-flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;background:var(--line) center/contain no-repeat;font-style:normal;font-weight:900;font-size:18px;color:var(--mut);flex:none}.rc-mlg.has{background-color:transparent;border-radius:0;color:transparent}.rc-mlg.sm{width:26px;height:26px;font-size:13px}.rc-wdl{display:flex;height:12px;border-radius:6px;overflow:hidden;margin:8px 0 6px;gap:2px}.rc-wdl s{display:block;min-width:0}.rc-wdl .W{background:#22c55e}.rc-wdl .D{background:#94a3b8}.rc-wdl .L{background:#ef4444}.rc-wt{display:block;font-size:20px;font-weight:900}',
    '.rc-nxs{margin-top:10px;display:grid;gap:6px}.rc-nxs > small{font-size:14px;font-weight:900;color:var(--mut)}.rc-nx{display:flex;align-items:center;gap:10px;min-width:0}.rc-nx b{font-size:18px;font-weight:900;white-space:nowrap}.rc-nx span{font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.port .rc-wx small{display:none}.port .rc-wx i{font-size:24px}.port .rc-lt{grid-auto-rows:24px}',
    // column
""")
open(p,'w',encoding='utf-8').write(s)
