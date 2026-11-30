f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
a="""      var r = da === 1 && c.r ? (c.r * c.a - (o.r || 0) * o.a) : 0;
      ps.push({ n: n, id: c.id, pos: c.pos, age: c.age, k: c.k, deb: !o.a ? 1 : 0, g: Math.max(0, c.g - o.g), a: Math.max(0, c.s - o.s), m: Math.max(0, c.m - o.m), r: r > 0 ? Math.max(3, Math.min(10, Math.round(r * 100) / 100)) : 0 });"""
b="""      // The match rating is worked out from how the season average moved. That only holds when the
      // earlier average was known: without it (or with an impossible result) the rating is left empty
      // rather than shown as a perfect 10.
      var r = da === 1 && c.r && (!o.a || o.r) ? (c.r * c.a - (o.r || 0) * o.a) : 0;
      if (!(r >= 2.5 && r <= 10.3)) r = 0;
      ps.push({ n: n, id: c.id, pos: c.pos, age: c.age, k: c.k, deb: !o.a ? 1 : 0, g: Math.max(0, c.g - o.g), a: Math.max(0, c.s - o.s), m: Math.max(0, c.m - o.m), r: r > 0 ? Math.max(3, Math.min(10, Math.round(r * 100) / 100)) : 0 });"""
assert s.count(a)==1; s=s.replace(a,b)
a="""    var g = (d.recent || [])[0], squad = d.squad || []; if (!g || !squad.length) return;
    var id = g.date + '|' + g.opp, P = perfAll(d), now = {};"""
b="""    var g = (d.recent || [])[0], squad = d.squad || []; if (!g || !squad.length) return;
    var id = g.date + '|' + g.opp, P = perfAll(d), now = {};
    if (!P.fix592) { // ratings wrongly worked out as a flat 10 before 5.9.2
      (P.games || []).forEach(function (gm) { (gm.ps || []).forEach(function (x) { if (x.r === 10) x.r = 0; }); });
      P.fix592 = 1; saveJson(perfKey(d), P);
    }"""
assert s.count(a)==1; s=s.replace(a,b)
a="""    S.rt = S.rt || {};
    var club = d.club, sea = d.season || '', pre = club + '|' + sea + '|', made = [], by = {};"""
b="""    S.rt = S.rt || {};
    if (!S.fix592) { // cards handed out for a wrongly worked-out "rating 10.0" before 5.9.2
      var badT = { perfect: 1, motm: 1, wall: 1, saves: 1, veteran: 1 };
      S.list = (S.list || []).filter(function (c) { var n10 = /평점 10\\.0\\s*$/.test(c.note || ''); return !(n10 && (badT[c.t] || (c.t === 'inform' && !/골/.test(c.note || '')))); });
      S.fix592 = 1; if (!first) saveJson(cardsKey(d), S);
    }
    var club = d.club, sea = d.season || '', pre = club + '|' + sea + '|', made = [], by = {};"""
assert s.count(a)==1; s=s.replace(a,b)
open(f,'w',encoding='utf-8').write(s)
