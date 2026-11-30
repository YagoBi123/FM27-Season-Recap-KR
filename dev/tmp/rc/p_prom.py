f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
i=s.index("    if (prom.length) rows.push(['🤝', '약속 ' + prom.length + '건', prom.slice(0, 4).map(function (p) {"); j=s.index("\n    // 5) Dressing room",i)
new="""    if (prom.length) rows.push(['🤝', '약속 ' + prom.length + '건', '<div class="bf-proms">' + prom.slice(0, 4).map(function (p) {
      var pl = (d.squad || []).filter(function (x) { return x.name === p.target; })[0], soon = p.daysLeft != null && p.daysLeft <= 14;
      var stt = p.status || '', tone = /나쁨|bad|poor|위험|실패|어김/i.test(stt) ? 'bad' : /좋|good|순조|지킴|잘/i.test(stt) ? 'good' : /이름|이르|early|판단/i.test(stt) ? 'wait' : 'mid';
      var bar = p.pct != null ? Math.max(3, Math.min(100, p.pct)) : null;
      return '<div class="bf-prom ' + tone + (soon ? ' soon' : '') + '"' + (pl ? ' data-pid="' + esc(pl.name) + '"' : ' data-go="squad"') + (p.text ? ' title="' + esc(p.text) + '"' : '') + '><span class="pm-who">' + (pl ? faceHtml(pl.id, pl.name, 'face xs', 'me') : '') + '<b>' + esc(p.target && p.target !== p.title ? lastName(p.target) : '팀') + '</b><em>' + esc(p.title || p.text || '약속') + '</em></span>'
        + '<span class="pm-bar">' + (bar != null ? '<i><u style="width:' + bar + '%"></u></i>' : '') + '<b>' + (p.daysLeft != null ? (p.daysLeft <= 0 ? '기한 지남' : p.daysLeft + '일') : '') + '</b></span>'
        + '<span class="pm-st">' + ({ bad: '👎 ', good: '👍 ', wait: '🕒 ', mid: '' }[tone]) + esc(stt || '진행 중') + '</span></div>';
    }).join('') + (prom.length > 4 ? '<span class="bf-more">+' + (prom.length - 4) + '건</span>' : '') + '</div>', prom.some(function (p) { return (p.daysLeft != null && p.daysLeft <= 14) || /나쁨|bad|poor/i.test(p.status || ''); }) ? 'warn' : '', prom.some(function (p) { return /나쁨|bad|poor/i.test(p.status || ''); }) ? '지키기 어려움' : prom.some(function (p) { return p.daysLeft != null && p.daysLeft <= 14; }) ? '기한 임박' : '']);"""
s=s[:i]+new+s[j:]
a="""      MF.filter(function (r) { return r.flag[1] === '불만이 쌓일 수 있어요' && !seen[r.p.name] && !seen[cleanName(r.p.name)]; }).forEach(function (r) { room.push([chip(r.p, r.p.name, '거의 못 뜀 · ' + r.flag[2].split(' · ')[0], false), false]); });"""
assert s.count(a)==1
s=s.replace(a,"""      // Playing time, before anyone complains: senior players who matter (by wage) and are getting few minutes, or who hold a playing-time promise.
      var MR = dkMinuteRows(d), wages = (d.squad || []).map(function (p) { return p.wage || 0; }).filter(function (w) { return w > 0; }).sort(function (x, y) { return y - x; }), wageMid = wages.length ? wages[Math.floor(wages.length / 2)] : 0;
      var ptProm = {}; (d.promises || []).forEach(function (p) { if (p.ongoing && p.target && /출전|기용|주전|playing|minutes|game time/i.test((p.title || '') + ' ' + (p.text || ''))) ptProm[cleanName(p.target)] = p; });
      var watch = [];
      if (((d.status || {}).played || 0) >= 5) MR.rows.forEach(function (r) {
        var p = r.p, nm = cleanName(p.name); if (p.injured || seen[p.name] || seen[nm]) return;
        var pp = ptProm[nm], pct = Math.round(r.share * 100), l5 = MR.games.length ? ' · 최근 ' + MR.games.length + '경기 ' + r.l5 + '분' : '';
        if (pp && r.share < 0.55) watch.push([r.share < 0.3 ? 0 : 1, chip(p, p.name, '약속 있음 · 출전 ' + pct + '%' + l5, r.share < 0.3)]);
        else if ((p.age || 0) >= 22 && (p.wage || 0) >= wageMid && wageMid > 0 && r.share < 0.3) watch.push([r.share < 0.12 ? 0 : 2, chip(p, p.name, (r.share < 0.12 ? '곧 불만 · ' : '') + '출전 ' + pct + '%' + l5, r.share < 0.12)]);
        else if (r.flag && r.flag[1] === '불만이 쌓일 수 있어요') watch.push([1, chip(p, p.name, '거의 못 뜀 · 출전 ' + pct + '%', false)]);
        else if (r.flag && r.flag[1] === '최근 결장') watch.push([2, chip(p, p.name, '주전인데 최근 결장', false)]);
      });
      watch.sort(function (x, y) { return x[0] - y[0]; });""")
a="""      // 6) Overload: full matches in a row"""; assert s.count(a)==1
s=s.replace(a,"""      if (watch.length) { var soonN = watch.filter(function (x) { return x[0] === 0; }).length; rows.push(['⏱️', '출전 시간 주의 ' + watch.length + '명', watch.slice(0, 4).map(function (x) { return x[1]; }).join('') + (watch.length > 4 ? '<span class="bf-more">+' + (watch.length - 4) + '명</span>' : '') + '<button type="button" class="bf-go" data-godesk="mins">자세히 →</button>', soonN ? 'warn' : '', soonN ? '불만 전 단계' : '미리 챙기기']); }
"""+a)
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
