import re
p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
a=s.index("    // 5 — competitions and the run of results"); b=s.index("    P.push(['대회 · 일정', rs]);")+len("    P.push(['대회 · 일정', rs]);")
new5 = r'''    // 5 — league table, competitions and the run of results
    var cupOf = {}; (d.cups || []).forEach(function (c) { cupOf[c.name] = c; });
    var alive = {}; (d.cupRuns || []).forEach(function (c) { if (c.status === 'alive') alive[c.name] = c; });
    var comps = (r.comps || []).slice(0, 4).map(function (c) { var cu = cupOf[c.name], out = c.league ? (s.position ? (done ? '최종 ' : '현재 ') + s.position + '위' : '리그') : cu ? cu.outcome : '';
      return '<div class="rc-cp' + (cu && cu.winner || (c.league && done && s.position === 1) ? ' win' : '') + '"><small>' + esc(c.name) + '</small><b>' + esc(out || '–') + '</b><span>' + c.played + '경기 ' + c.won + '승 ' + c.drawn + '무 ' + c.lost + '패 · ' + c.gf + '득 ' + c.ga + '실</span></div>'; }).join('');
    var T = d.table || [], zc = function (z) { return /champ/.test(z || '') ? 'zc' : /euro|promo|playoff/.test(z || '') ? 'ze' : /releg/.test(z || '') ? 'zr' : ''; };
    var lt = T.length ? '<div class="rc-lt' + (T.length > 20 ? ' many' : '') + '"><div class="rc-lr hd"><span class="c">#</span><span>팀</span><span class="c">경기</span><span class="c">승</span><span class="c">무</span><span class="c">패</span><span class="c">득실</span><span class="c">승점</span></div>'
      + T.map(function (x) { var g = x.gd != null ? x.gd : (x.gf || 0) - (x.ga || 0); return '<div class="rc-lr ' + zc(x.zone) + (x.mine ? ' me' : '') + '"><span class="c rk">' + x.pos + '</span><span class="n">' + esc(x.team) + '</span><span class="c">' + (x.played || 0) + '</span><span class="c">' + (x.won || 0) + '</span><span class="c">' + (x.drawn || 0) + '</span><span class="c">' + (x.lost || 0) + '</span><span class="c">' + (g > 0 ? '+' : '') + g + '</span><span class="c pt">' + (x.points || 0) + '</span></div>'; }).join('') + '</div>' : '<p class="rc-none">리그 순위표를 읽으면 여기에 나와요.</p>';
    var mo = {}, order = []; try { seasonGames(d).forEach(function (g) { if (!g.date || !g.res) return; var k = g.date.slice(0, 7); if (!mo[k]) { mo[k] = []; order.push(k); } mo[k].push(g); }); } catch (e) { }
    order.sort();
    var moHtml = order.slice(-11).map(function (k) { var gs = mo[k].sort(function (a, b) { return a.date.localeCompare(b.date); }); return '<span class="rc-mo"><b>' + (+k.slice(5)) + '월</b>' + gs.map(function (g) { return '<i class="' + g.res + '"></i>'; }).join('') + '</span>'; }).join('');
    var gline = function (g) { return g ? md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga : '–'; }, h = r.home, a = r.away;
    var kv = [['최고의 승리', gline(r.biggestWin)], ['가장 아픈 패배', gline(r.heaviestDefeat)], ['홈', h ? h.played + '경기 ' + h.won + '승 ' + h.drawn + '무 ' + h.lost + '패' : '–'], ['원정', a ? a.played + '경기 ' + a.won + '승 ' + a.drawn + '무 ' + a.lost + '패' : '–']];
    if (!done) (d.next || []).slice(0, 2).forEach(function (g, i) { kv.push([i ? '' : '다음 일정', md(g.date) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp + (g.comp ? ' · ' + g.comp : '')]); });
    var rs = '<div class="rc-body rc-rs"><div class="rc-card rc-ltc"><div class="rc-h">' + esc((d.division || '리그') + (done ? ' 최종 순위표' : ' 순위표 · ' + (s.played || 0) + '경기 시점')) + '</div>' + lt + '</div>'
      + '<div class="rc-side"><div class="rc-comps">' + (comps || '<p class="rc-none">대회 기록이 쌓이면 나와요.</p>') + '</div>'
      + '<div class="rc-card"><div class="rc-h">달마다 치른 경기 · 초록 승 · 회색 무 · 빨강 패</div><div class="rc-mos">' + (moHtml || '<p class="rc-none">Yagobi가 본 경기가 쌓이면 달마다 나와요.</p>') + '</div></div>'
      + '<div class="rc-card"><div class="rc-h">' + (done ? '시즌의 순간들' : '지금까지의 순간들 · 다음 일정') + '</div><div class="rc-kv">' + kv.map(function (x) { return '<small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b>'; }).join('') + '</div></div></div></div>';
    P.push(['순위표 · 대회', rs]);
    // 6 — the season's trophies and awards
    var wonT = [], seenT = {}, addT = function (nm) { var k = String(nm || '').replace(/\s+/g, ''); if (k && !seenT[k]) { seenT[k] = 1; wonT.push(nm); } };
    (d.trophies || []).forEach(function (t) { if ((t.seasons || []).indexOf(d.season) >= 0) addT(t.name); });
    (d.cups || []).forEach(function (c) { if (c.winner) addT(c.name); });
    if (done && s.position === 1 && d.division) addT(d.division);
    var nT = wonT.length, liveCups = Object.keys(alive);
    var tHead = nT >= 4 ? nT + '관왕' : nT === 3 ? '트레블' : nT === 2 ? '더블' : nT === 1 ? wonT[0] + ' 우승' : done ? '트로피 없이 마친 시즌' : '트로피는 아직';
    var tSub = nT ? (d.season || '') + ' 시즌에 든 트로피 ' + nT + '개' : done ? '다음 시즌 진열장을 채울 차례' : liveCups.length ? '아직 살아 있는 대회: ' + liveCups.join(', ') : '남은 경기에서 노려 볼 차례';
    var troHtml = nT ? '<div class="rc-tros n' + Math.min(nT, 4) + '">' + wonT.slice(0, 6).map(function (nm) { return '<div class="rc-troc"><span class="rc-tro" data-img="/img/comp/' + encodeURIComponent(nm) + '">🏆</span><b>' + esc(nm) + '</b><small>' + esc((d.season || '') + ' 우승') + '</small></div>'; }).join('') + '</div>'
      : '<div class="rc-tros none"><div class="rc-troc"><span class="rc-tro">🏆</span><b>' + (done ? '빈 진열장' : '진열장은 비어 있어요') + '</b><small>' + esc(d.trophyTotal ? '커리어 통산 트로피는 ' + d.trophyTotal + '개' : '첫 트로피를 기다리는 중') + '</small></div></div>';
    var runs = [[d.division || '리그', s.position ? (done ? '최종 ' : '현재 ') + s.position + '위' : '–']].concat((d.cups || []).slice(0, 4).map(function (c) { return [c.name, (c.outcome || '–') + (!done && alive[c.name] ? ' · 진행 중' : '')]; }));
    var aw = (d.awards || []).slice(-(port ? 5 : 4)).reverse().map(function (x) { return '<div class="rc-li"><b>' + esc(x.name) + '</b><strong>' + esc(cleanName(x.winner || '')) + '</strong><span>' + esc(x.detail || '') + '</span></div>'; }).join('');
    var ca = (d.clubAwards || []).slice(0, 3).map(function (x) { return '<div class="rc-li"><b>' + esc((x.icon ? x.icon + ' ' : '') + x.name) + '</b><strong>' + esc(cleanName(x.winner || '')) + '</strong><span>' + esc(x.detail || '') + '</span></div>'; }).join('');
    var tp = '<div class="rc-body rc-tp"><div class="rc-tpl"><div><span class="rc-kick">' + (done ? '시즌의 트로피' : '지금까지의 트로피') + '</span><h1>' + esc(tHead) + '</h1><p class="rc-tag">' + esc(tSub) + '</p></div>' + troHtml + '</div>'
      + '<div class="rc-side"><div class="rc-card"><div class="rc-h">대회별 성적</div><div class="rc-kv">' + runs.map(function (x) { return '<small>' + esc(x[0]) + '</small><b>' + esc(x[1]) + '</b>'; }).join('') + '</div></div>'
      + '<div class="rc-card"><div class="rc-h">받은 상</div>' + (aw || '<p class="rc-none">아직 받은 상이 없어요.</p>') + '</div>'
      + '<div class="rc-card"><div class="rc-h">구단 자체 시상</div>' + (ca || '<p class="rc-none">경기가 쌓이면 뽑혀요.</p>') + '</div></div></div>';
    P.push(['트로피 · 수상', tp]);'''
s=s[:a]+new5+s[b:]
# wages on the transfers page
x="rcTile('이적 수지', esc(m.net || '–'), m.netRaw > 0 ? '쓴 돈이 더 많음' : m.netRaw < 0 ? '번 돈이 더 많음' : '')"
assert s.count(x)==1
s=s.replace(x,"rcTile('이적 수지', esc(m.net || '–'), (m.netRaw > 0 ? '쓴 돈이 더 많음' : m.netRaw < 0 ? '번 돈이 더 많음' : '') + (m.wages ? ' · 주급 ' + m.wages : ''))")
# the popup becomes a section
a=s.index("  function openRecap(d) {"); b=s.index("  function paperSeed(d) {")
view = r'''  function rcOpts() {
    if (!state.rc) { var o = { kind: 'season', shape: 'land', theme: 'club', seasons: null, at: 0 }; try { var sv = JSON.parse(localStorage.getItem('yagobi.recap') || '{}'); ['kind', 'shape', 'theme'].forEach(function (k) { if (typeof sv[k] === 'string') o[k] = sv[k]; }); } catch (e) { } state.rc = o; }
    return state.rc;
  }
  function rcSave(d, o, pages, idx, next) {
    var holder = document.createElement('div'); holder.style.cssText = 'position:fixed;left:-99999px;top:0'; holder.innerHTML = pages[idx]; document.body.appendChild(holder);
    rcLoadImages(holder, function () { rcPng(holder.lastChild, function (blob) { holder.remove(); if (!blob) return next(false);
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'Yagobi_리캡_' + (d.club || 'club') + '_' + (o.kind === 'project' ? '프로젝트' : (d.season || '').replace('/', '-')) + '_' + (idx + 1) + '.png'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000); next(true); }); });
  }
  function rcFit() {
    var v = $('view-recap'), box = v && v.querySelector('.rc-stage'), sc = v && v.querySelector('.rc-scale'), p = sc && sc.firstChild, o = rcOpts(); if (!p || !box.clientWidth) return;
    var w = o.shape === 'land' ? 1600 : 1080, h = o.shape === 'land' ? 900 : 1350, k = Math.min((box.clientWidth - 4) / w, o.shape === 'land' ? 1 : 760 / h, 1);
    sc.style.width = Math.round(w * k) + 'px'; sc.style.height = Math.round(h * k) + 'px'; p.style.transform = 'scale(' + k + ')'; p.style.transformOrigin = '0 0';
  }
  function rcShow(i) {
    var v = $('view-recap'), pages = state.rcPages || [], o = rcOpts(), sc = v && v.querySelector('.rc-scale'); if (!sc || !pages.length) return;
    o.at = (i + pages.length) % pages.length; sc.innerHTML = pages[o.at]; v.querySelector('.rc-no').textContent = (o.at + 1) + ' / ' + pages.length;
    [].forEach.call(v.querySelectorAll('.rc-th'), function (b, n) { b.classList.toggle('on', n === o.at); });
    rcLoadImages(sc); rcFit();
  }
  // The recap section: pick what, shape and colour; the pages redraw at once, to read here or save as PNG.
  function renderRecap(d) {
    var v = $('view-recap'); if (!v) return;
    var o = rcOpts(), seasons = (d.seasonLines || []).map(function (l) { return l.season; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).sort();
    if (!o.seasons) o.seasons = seasons.slice(-3);
    o.seasons = o.seasons.filter(function (x) { return seasons.indexOf(x) >= 0; });
    if (o.kind === 'project' && seasons.length < 2) o.kind = 'season';
    var s = d.status || {}, doc = ''; try { doc = aiOn(d) && d.ai.documentary ? d.ai.documentary.title || '' : ''; } catch (e) { }
    var sig = [o.kind, o.shape, o.theme, o.seasons.join(','), d.club, d.season, d.gameDate, s.played, s.position, !!d.seasonComplete, doc, (d.squad || []).length].join('|');
    if (v.getAttribute('data-sig') === sig && v.querySelector('.rc-scale')) { rcFit(); return; }
    v.setAttribute('data-sig', sig);
    var pages = []; if (o.kind !== 'project' || o.seasons.length >= 2) { try { pages = rcBuild(d, o); } catch (er) { pages = []; } }
    state.rcPages = pages; if (o.at >= pages.length) o.at = 0;
    var seg = function (key, opts) { return '<div class="seg">' + opts.map(function (x) { return '<button type="button" class="' + (o[key] === x[0] ? 'on' : '') + '"' + (x[2] ? ' disabled title="' + x[2] + '"' : '') + ' data-rcset="' + key + ':' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; };
    var tw = o.shape === 'land' ? 1600 : 1080, th = o.shape === 'land' ? 900 : 1350, tk = o.shape === 'land' ? 0.11 : 0.1;
    v.innerHTML = '<div class="story-bar"><div><b>시즌 리캡</b><span>' + (d.seasonComplete ? '이번 시즌을 장표로 정리했어요' : '지금까지를 정리한 중간 리포트예요 · 시즌이 끝나면 최종판으로 바뀌어요') + ' · 여기서 넘겨 보거나 이미지로 저장해서 올리세요</span></div><button type="button" class="ghost" data-rcsave="one">이 장 저장</button><button type="button" class="primary" data-rcsave="all">전체 PNG 저장</button></div>'
      + '<div class="card rc-ctl"><div class="rc-opt"><span>무엇을</span>' + seg('kind', [['season', d.seasonComplete ? '이번 시즌 · 6장' : '지금까지 · 중간 리포트 6장'], ['project', '여러 시즌 합산 · 2장', seasons.length < 2 ? '두 시즌 이상 기록되면 열려요' : '']]) + '</div>'
      + (o.kind === 'project' ? '<div class="rc-opt"><span>어느 시즌</span><div class="rc-chk">' + seasons.map(function (sn) { return '<label><input type="checkbox" value="' + esc(sn) + '"' + (o.seasons.indexOf(sn) >= 0 ? ' checked' : '') + '> ' + esc(sn) + '</label>'; }).join('') + '</div></div>' : '')
      + '<div class="rc-opt"><span>모양</span>' + seg('shape', [['land', '가로 16:9 · 발표 · 커뮤니티'], ['port', '세로 4:5 · 모바일 · 인스타']]) + '</div><div class="rc-opt"><span>색</span>' + seg('theme', [['club', '구단 색'], ['navy', 'Yagobi 남색'], ['light', '밝은 종이']]) + '</div><p class="rc-msg" aria-live="polite"></p></div>'
      + (pages.length ? '<div class="rc-nav"><button type="button" class="ghost" data-rcstep="-1">‹ 이전</button><b class="rc-no"></b><button type="button" class="ghost" data-rcstep="1">다음 ›</button></div><div class="rc-stage"><div class="rc-scale"></div></div>'
        + '<div class="rc-ths">' + pages.map(function (pg, i) { var nm = (pg.match(/<em>([^<]*)<\/em>/) || [])[1] || ''; return '<button type="button" class="rc-th" data-rcgo="' + i + '"><span class="rc-thin" style="width:' + Math.round(tw * tk) + 'px;height:' + Math.round(th * tk) + 'px"><span style="display:block;transform:scale(' + tk + ');transform-origin:0 0;width:' + tw + 'px;height:' + th + 'px">' + pg + '</span></span><em>' + (i + 1) + ' ' + nm + '</em></button>'; }).join('') + '</div>'
        : '<div class="card"><p class="empty">' + (o.kind === 'project' ? '합산할 시즌을 두 개 이상 골라 주세요.' : '기록이 조금 더 쌓이면 리캡이 만들어져요.') + '</p></div>');
    [].forEach.call(v.querySelectorAll('.rc-ths'), function (t) { rcLoadImages(t); });
    rcShow(o.at);
    if (v.rcBound) return; v.rcBound = true;
    var keep = function () { try { localStorage.setItem('yagobi.recap', JSON.stringify({ kind: o.kind, shape: o.shape, theme: o.theme })); } catch (e) { } };
    v.addEventListener('click', function (e) {
      var o = rcOpts(), b = e.target.closest('[data-rcset]'), dd = state.data; if (!dd) return;
      if (b) { if (b.disabled) return; var kv = b.getAttribute('data-rcset').split(':'); o[kv[0]] = kv[1]; o.at = 0; keep(); return renderRecap(dd); }
      if ((b = e.target.closest('[data-rcstep]'))) return rcShow(o.at + (+b.getAttribute('data-rcstep')));
      if ((b = e.target.closest('[data-rcgo]'))) return rcShow(+b.getAttribute('data-rcgo'));
      if (!(b = e.target.closest('[data-rcsave]'))) return;
      var pages = state.rcPages || [], msg = v.querySelector('.rc-msg'); if (!pages.length || v.rcBusy) return;
      var todo = b.getAttribute('data-rcsave') === 'all' ? pages.map(function (_, i) { return i; }) : [o.at], ok = 0; v.rcBusy = true; if (msg) msg.textContent = '이미지를 만드는 중…';
      (function run() {
        if (!todo.length) { v.rcBusy = false; var m2 = v.querySelector('.rc-msg'); if (m2) m2.textContent = ok ? '✅ ' + ok + '장을 다운로드 폴더에 저장했어요.' : '저장하지 못했어요. 화면 캡처(Win+Shift+S)를 써 주세요.'; return; }
        rcSave(dd, o, pages, todo.shift(), function (good) { if (good) ok++; setTimeout(run, 450); });
      })();
    });
    v.addEventListener('change', function (e) { if (!e.target.closest('.rc-chk')) return; var o = rcOpts(); o.seasons = [].map.call(v.querySelectorAll('.rc-chk input:checked'), function (c) { return c.value; }).sort(); o.at = 0; if (state.data) renderRecap(state.data); });
    window.addEventListener('resize', function () { try { rcFit(); } catch (e) { } });
  }
'''
s=s[:a]+view+s[b:]
def rep(x,y):
    global s
    assert s.count(x)==1,(s.count(x),x[:70]); s=s.replace(x,y)
rep("if (t.closest('#recapBtn')) { try { openRecap(state.data); } catch (er) { } return; }","if (t.closest('#recapBtn')) { state.userChose = true; showView('recap'); window.scrollTo(0, 0); return; }")
rep("['desk', renderDesk, '영입 데스크를']]","['desk', renderDesk, '영입 데스크를'], ['recap', renderRecap, '시즌 리캡을']]")
rep("    [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });\n  }","    [].forEach.call(document.querySelectorAll('.sub'), function (b) { b.classList.toggle('on', b.getAttribute('data-view') === view); });\n    if (view === 'recap') { try { rcFit(); } catch (e) { } }\n  }")
# page CSS: replace results block, add trophies
a=s.index("    // results\n"); b=s.index("    // project\n")
css5 = r"""    // results
    '.rc-rs{grid-template-columns:1.02fr 1fr}.port .rc-rs{grid-template-columns:1fr;grid-template-rows:auto 1fr}.rc-side{display:grid;gap:16px;align-content:start;min-width:0;min-height:0}.rc-comps{display:grid;grid-template-columns:1fr 1fr;gap:12px}',
    '.rc-cp{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:12px 16px;min-width:0}.rc-cp small{display:block;font-size:14px;font-weight:900;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cp b{display:block;font-size:25px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cp span{display:block;font-size:14.5px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-cp.win{border-color:#e8c547;box-shadow:inset 0 0 0 1px #e8c547}.rc-cp.win b{color:#e8c547}',
    '.rc-ltc{display:flex;flex-direction:column;padding:16px 18px}.rc-lt{flex:1;display:grid;grid-auto-rows:minmax(0,1fr);min-height:0}.port .rc-lt{flex:none;grid-auto-rows:25px}.rc-lr{display:grid;grid-template-columns:34px minmax(0,1fr) 50px 40px 40px 40px 56px 56px;gap:6px;align-items:center;padding:0 8px 0 6px;font-size:16.5px;font-variant-numeric:tabular-nums;border-left:4px solid transparent;border-bottom:1px solid var(--line)}.rc-lt.many .rc-lr{font-size:15px}',
    '.rc-lr > *{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-lr .c{text-align:center}.rc-lr .rk{font-weight:800;color:var(--mut)}.rc-lr .n{font-weight:700}.rc-lr .pt{font-weight:900}.rc-lr.hd{font-size:13px;font-weight:900;color:var(--mut);border-bottom:2px solid var(--line)}.rc-lr.zc{border-left-color:#e8c547}.rc-lr.ze{border-left-color:#38bdf8}.rc-lr.zr{border-left-color:#ef4444}.rc-lr.me{background:var(--c);color:var(--on);border-radius:8px;border-bottom-color:transparent}.rc-lr.me .rk,.rc-lr.me .n{color:var(--on);font-weight:900}',
    '.rc-mos{display:flex;flex-wrap:wrap;gap:8px 18px}.rc-mo{display:inline-flex;align-items:center;gap:4px}.rc-mo b{font-size:15px;font-weight:900;margin-right:3px}.rc-mo i{width:18px;height:18px;border-radius:4px;display:block}.rc-mo i.W{background:#22c55e}.rc-mo i.D{background:#94a3b8}.rc-mo i.L{background:#ef4444}',
    '.rc-kv{display:grid;grid-template-columns:auto 1fr;gap:7px 16px;align-items:baseline}.rc-kv small{font-size:14.5px;font-weight:900;color:var(--mut)}.rc-kv b{font-size:18.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    // trophies
    '.rc-tp{grid-template-columns:1.15fr 1fr}.port .rc-tp{grid-template-columns:1fr;grid-template-rows:auto 1fr}.rc-tpl{display:flex;flex-direction:column;gap:22px;min-width:0;min-height:0}.rc-tp h1{margin:14px 0 8px;font-size:64px;line-height:1.12;font-weight:900}.port .rc-tp h1{font-size:58px}',
    '.rc-tros{flex:1;display:grid;gap:16px;grid-template-columns:repeat(2,1fr);min-height:0}.rc-tros.n1,.rc-tros.none{grid-template-columns:1fr}.rc-tros.n3,.rc-tros.n4{grid-template-columns:repeat(3,1fr)}.rc-tros.n4{grid-template-columns:repeat(2,1fr)}.port .rc-tros{flex:none}',
    '.rc-troc{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:22px 16px;border-radius:20px;border:1px solid #e8c547;background:linear-gradient(180deg,rgba(232,197,71,.2),rgba(232,197,71,.04));min-width:0;min-height:0}.rc-troc b{font-size:26px;font-weight:900;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rc-troc small{font-size:16px;font-weight:800;color:var(--ct)}',
    '.rc-tro{display:flex;align-items:center;justify-content:center;width:150px;height:150px;font-size:104px;line-height:1;background:center/contain no-repeat}.rc-tro.has{font-size:0}.rc-tros.n3 .rc-tro,.rc-tros.n4 .rc-tro{width:110px;height:110px;font-size:78px}.rc-tros.n3 .rc-tro.has,.rc-tros.n4 .rc-tro.has{font-size:0}.rc-tros.none .rc-troc{border-style:dashed;border-color:var(--line);background:var(--panel)}.rc-tros.none .rc-tro{filter:grayscale(1);opacity:.4}.rc-tros.none small{color:var(--mut)}.port .rc-troc{padding:26px 16px}',
"""
s=s[:a]+css5+s[b:]
open(p,'w',encoding='utf-8').write(s)
h='/home/claude/src_ai/SeasonRecapAI/live/index.html'; t=open(h,encoding='utf-8').read()
x='''    <button type="button" class="sub" data-view="trophy"><i>🏆</i><span>트로피룸</span><kbd>0</kbd></button>\n'''
assert t.count(x)==1; t=t.replace(x,x+'''    <button type="button" class="sub" data-view="recap"><i>🖼️</i><span>시즌 리캡</span><kbd>R</kbd></button>\n''')
x='''  <section class="view" id="view-club"></section>\n'''; assert t.count(x)==1; t=t.replace(x,x+'''  <section class="view" id="view-recap"></section>\n''')
t=t.replace('Y·D·C·V·H로','Y·D·R·C·V·H로')
open(h,'w',encoding='utf-8').write(t)
c=open('/tmp/post57.css',encoding='utf-8').read()
a=c.index('/* Season recap images'); c=c[:a]+'''/* Season recap section: options, the page being read, thumbnails (the pages carry their own styles) */
.rc-ctl { padding: 12px 16px; margin-bottom: 12px; } .rc-opt { display: grid; grid-template-columns: 76px 1fr; gap: 10px; align-items: center; margin: 6px 0; } .rc-opt > span { font-weight: 800; font-size: 13.5px; color: var(--muted); } .rc-opt .seg { margin: 0; flex-wrap: wrap; }
.rc-chk { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 14px; } .rc-chk label { cursor: pointer; } .rc-ctl .rc-msg { margin: 6px 0 0; font-size: 13.5px; color: var(--muted); min-height: 0; } .rc-ctl .rc-msg:empty { display: none; }
.rc-nav { display: flex; gap: 10px; align-items: center; justify-content: center; margin: 0 0 10px; } .rc-nav .rc-no { min-width: 60px; text-align: center; }
.rc-stage { display: flex; justify-content: center; } .rc-scale { overflow: hidden; border-radius: 10px; box-shadow: 0 10px 34px rgba(0,0,0,.4); }
.rc-ths { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin: 14px 0 6px; } .rc-th { padding: 5px; border-radius: 10px; border: 2px solid transparent; background: none; cursor: pointer; color: inherit; font: inherit; } .rc-th.on { border-color: var(--accent, #f28c28); }
.rc-thin { display: block; overflow: hidden; border-radius: 6px; pointer-events: none; } .rc-th em { display: block; margin-top: 4px; font-style: normal; font-size: 12.5px; font-weight: 700; color: var(--muted); }
'''
open('/tmp/post57.css','w',encoding='utf-8').write(c)
