f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
i=s.index("    var lo = Math.min.apply(null, list.map(function (z) { return Math.min(z.x, z.r.points); }))"); j=s.index("\n  }\n",i)
new="""    list.forEach(function (z) { z.o = z.r.points - z.x; }); list.sort(function (a, b) { return b.o - a.o; });
    var mx = Math.max(1, Math.max.apply(null, list.map(function (z) { return Math.abs(z.o); }))), top = list[0], low = list[list.length - 1];
    var sg = function (v) { return (v > 0 ? '+' : '') + num(v, 1); };
    return '<div class="lab-xp"><p class="xp-sum"><span class="up">▲ 기대보다 가장 잘하는 팀 <b>' + esc(top.r.team) + '</b> ' + sg(top.o) + '</span><span class="dn">▼ 가장 아쉬운 팀 <b>' + esc(low.r.team) + '</b> ' + sg(low.o) + '</span></p>'
      + '<div class="xp-row xp-h"><span>팀</span><span>실제</span><span>기대</span><span class="xp-ax"><i>◀ 기대보다 못함</i><i>기대보다 잘함 ▶</i></span><span>차이</span></div>'
      + list.map(function (z) {
        var w = (Math.abs(z.o) * 50 / mx).toFixed(1), cls = z.o >= 0.5 ? 'up' : z.o <= -0.5 ? 'dn' : 'eq';
        return '<div class="xp-row' + (z.r.mine ? ' mine' : '') + '"><span class="db-t">' + (z.r.logo != null ? clubLogo(z.r.logo) : '<i class="logo"></i>') + '<b>' + esc(z.r.team) + '</b></span><b class="xp-p">' + z.r.points + '</b><span class="xp-x">' + num(z.x, 1) + '</span>'
          + '<span class="xp-bar"><i class="' + cls + '" style="' + (z.o >= 0 ? 'left:50%' : 'right:50%') + ';width:' + w + '%"></i></span><b class="xp-d ' + cls + '">' + sg(z.o) + '</b></div>'; }).join('')
      + '<p class="lab-key">기대 승점 = 득점·실점으로 따져 본 "받았어야 할" 승점 · 초록이 길수록 결과가 내용보다 좋고, 빨강이 길수록 내용보다 결과가 아쉬운 팀</p></div>';"""
s=s[:i]+new+s[j:]
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
