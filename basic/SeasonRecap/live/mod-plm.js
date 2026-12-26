/* plm-v1 (방 점검 12-26, jacob "셋 다"): the player window's 경기 tab and the head shared by 경기 · 스탯 · 커리어.
   One bar = one match of this season, then the latest matches and the kind of match he plays well in. Read from the
   per-match ledger (perfAll), and from the kept match reports where the ledger has no line for him: no request, no timer, no write. Loaded when one of those tabs opens. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.plm) return;
  const E = s => Y.esc(s), day = x => String(x || '').slice(0, 10), md = x => +x.slice(5, 7) + '.' + +x.slice(8, 10);
  const tone = r => r >= 7.5 ? 'g' : r >= 7 ? 'm' : r >= 6.5 ? 'n' : 'b', one = r => r > 0 ? (+r).toFixed(1) : '–';
  const uid = x => x == null || x === '' ? '' : String(x);
  // the same rule as app.js pdRecord: the ID when the line has one, the name only when nobody shares it
  const mine = (x, p, shared) => uid(x.id) ? uid(x.id) === uid(p.id) : !shared && Y.cleanName(x.n) === Y.cleanName(p.name);

  const was = x => +x.m > 0 || +x.r > 0;
  function games(d, p, shared) {
    let L = (Y.perfAll(d).games || []).filter(g => g && g.date && !g.multi && Array.isArray(g.ps) && (!g.club || !d.club || g.club === d.club));
    // 야고비 may have opened after the match, or read two matches at once: the ledger has no line then, but the report keeps the rating.
    try { Y.mcSeason(d).forEach(r => {
      if (r.live || r.done === false || r.hs == null || r.as == null) return;
      const k = day(r.date), h = r.mineHome != null ? !!r.mineHome : r.home === d.club, i = L.findIndex(g => day(g.date) === k), men = (h ? r.hMen : r.aMen) || [];
      const ps = men.filter(m => m && +m.rating > 0).map(m => ({ n: m.name, id: m.id, r: +m.rating, g: +m.goals || 0, a: +m.assists || 0, m: +m.minutes || 0 }));
      if (i >= 0 ? L[i].ps.some(x => mine(x, p, shared) && was(x)) || !ps.some(x => mine(x, p, shared)) : !ps.length) return;
      const gf = +(h ? r.hs : r.as), ga = +(h ? r.as : r.hs), g = { date: r.date, opp: h ? r.away : r.home, home: h, gf, ga, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', comp: r.comp, ps };
      if (i >= 0) L[i] = g; else L.push(g);
    }); } catch (e) { }
    L.sort((a, b) => a.date < b.date ? 1 : -1);
    const real = L.filter(g => !Y.isFriendlyComp(g.comp)); if (real.some(g => g.ps.some(x => mine(x, p, shared)))) L = real;
    return L.slice(0, 70).map(g => ({ g, x: g.ps.find(x => mine(x, p, shared) && was(x)) || null })).sort((a, b) => a.g.date < b.g.date ? -1 : 1);
  }
  function rank(d, p, k) {
    const v = +p[k] || 0; if (!(v > 0)) return 0;
    const n = (d.squad || []).filter(x => (k !== 'rating' || +x.apps >= 3) && +x[k] > v).length + 1;
    return k === 'rating' && !(+p.apps >= 3) ? 0 : n <= 3 ? n : 0;
  }
  function head(d, p, shared, id) {
    css();
    const cell = (v, label, r) => '<div><b>' + v + '</b><span>' + label + (r ? ' <em>팀 ' + r + '위</em>' : '') + '</span></div>', num = v => v == null ? '–' : +v;
    const kp = p.keeper ? games(d, p, shared).filter(r => r.x && +r.x.m >= 60) : [], cs = kp.filter(r => r.g.ga === 0).length;
    return '<div class="plm-h">' + Y.faceHtml(p.id, p.name, 'plm-f', 'me') + '<div class="plm-n"><h2>' + E(p.name) + '</h2><p>'
      + [p.number != null ? p.number + '번' : '', Y.fm642(p.pos) || '', p.age ? p.age + '세' : ''].filter(Boolean).map(E).join(' · ') + (p.injured ? ' <span class="tag inj">부상</span>' : '') + '</p>'
      + '<div class="plm-a">' + Y.modPiece('potm', 'chip', [d, p]) + '<button type="button" class="ghost sm cmp-add2" data-cmpadd="' + E(id) + '"' + (shared && !uid(p.id) ? ' disabled' : '') + ' title="다른 팀 선수나 우리 선수와 나란히 비교해요">⚖️ 비교에 담기</button></div></div>'
      + '<div class="plm-k">' + cell(p.rating > 0 ? (+p.rating).toFixed(2) : '–', '시즌 평점', rank(d, p, 'rating'))
      + (p.keeper ? kp.length ? cell(cs, '무실점') : '' : cell(num(p.goals), '골', rank(d, p, 'goals')) + cell(num(p.assists), '도움', rank(d, p, 'assists'))) + cell(num(p.apps), '경기') + '</div></div>';
  }
  // 스탯 tab of a goalkeeper: goals let in instead of goals scored
  function keeper(d, p, shared) {
    const R = games(d, p, shared).filter(r => r.x && +r.x.m >= 60), n = R.length; if (!n) return '';
    const ga = R.reduce((s, r) => s + (+r.g.ga || 0), 0), c = (a, b) => '<div><span>' + a + '</span><b>' + b + '</b></div>';
    return c('무실점', R.filter(r => r.g.ga === 0).length + '경기') + c('실점', ga + '골') + c('경기당 실점', (ga / n).toFixed(2));
  }
  function match(d, p, shared) {
    css();
    const all = games(d, p, shared), R = all.filter(r => r.x), rated = R.filter(r => r.x.r > 0);
    if (!R.length) return '<div class="pd-sec"><h3>경기별 평점</h3><p class="empty">아직 이 선수의 경기 기록이 없어요. 야고비를 켜 둔 채로 경기를 치르면 쌓여요.</p></div>';
    const recs = {}; try { (Y.mcStore(d).list || []).forEach(m => { if (m && m.id && m.date) recs[day(m.date)] = m.id; }); } catch (e) { }
    const go = r => { const id = recs[day(r.g.date)]; return id ? ' data-mcsel="' + E(id) + '"' : ' disabled'; };
    const got = x => [x.g ? x.g + '골' : '', x.a ? x.a + '도움' : ''].filter(Boolean).join(' '), avgOf = L => L.reduce((s, r) => s + +r.x.r, 0) / L.length;
    const say = r => md(r.g.date) + ' ' + (r.g.home ? '홈 ' : '원정 ') + r.g.opp + ' ' + r.g.gf + '-' + r.g.ga;
    const from = all.indexOf(R[0]), S = all.slice(from), avg = rated.length ? avgOf(rated) : 0;
    let mo = '';
    const bars = S.map(r => {
      const m = r.g.date.slice(5, 7), first = m !== mo; mo = m;
      const v = r.x && r.x.r > 0 ? +r.x.r : 0, clean = p.keeper && r.x && r.g.ga === 0 && +r.x.m >= 60;
      return '<button type="button" class="' + (r.x ? tone(v) : 'x') + (first ? ' f' : '') + '"' + (r.x ? go(r) : ' disabled') + ' title="' + E(say(r) + (r.x ? ' · 평점 ' + one(v) + (r.x.m ? ' · ' + r.x.m + '분' : '') + (got(r.x) ? ' · ' + got(r.x) : '') : ' · 뛰지 않았어요')) + '">'
        + '<span><b>' + (v ? one(v) : '') + '</b><i style="height:' + (v ? Math.max(4, Math.min(100, (v - 5.5) * 25)).toFixed(0) : 2) + '%"></i></span><em>' + (r.x && r.x.g ? r.x.g + '골' : clean ? '●' : '') + '</em><small>' + (first ? +m + '월' : '') + '</small></button>'; }).join('');
    const rows = R.slice().reverse().map((r, i) => '<button type="button" class="' + (i > 7 ? 'more' : '') + '"' + go(r) + '><span>' + md(r.g.date) + '</span><span>' + (r.g.home ? '홈' : '원정') + '</span><b>' + E(r.g.opp) + '</b><b class="r' + E(r.g.res) + '">' + r.g.gf + '-' + r.g.ga + '</b><span>' + (r.x.m ? r.x.m + '분' : '') + '</span><em>' + got(r.x) + '</em><strong class="' + tone(+r.x.r) + '">' + one(r.x.r) + '</strong></button>').join('');
    let split = '';
    if (rated.length >= 4) {
      const long = rated.filter(r => +r.x.m >= 60), T = [['홈', r => r.g.home], ['원정', r => !r.g.home], ['이긴 경기', r => r.g.res === 'W'], ['비긴 경기', r => r.g.res === 'D'], ['진 경기', r => r.g.res === 'L']].map(t => [t[0], rated.filter(t[1])]);
      if (long.length && long.length < rated.length) T.push(['60분 이상', long], ['60분 미만', rated.filter(r => r.x.m > 0 && r.x.m < 60)]);
      if (rated.length > 5) T.push(['최근 5경기', rated.slice(-5)]);
      const use = T.filter(t => t[1].length).map(t => [t[0], t[1], avgOf(t[1])]), lo = Math.min(6, ...use.map(t => t[2] - .2)), hi = Math.max(8, ...use.map(t => t[2] + .2)), at = v => ((v - lo) / (hi - lo) * 100).toFixed(1);
      split = '<div class="pd-sec plm-s"><h3>어떤 경기에서 잘했나<small>세로줄은 시즌 평균 ' + avg.toFixed(2) + '</small></h3>' + use.map(t => { const gk = p.keeper;
        return '<div><b>' + t[0] + '</b><i><u class="' + (t[2] >= avg ? 'g' : '') + '" style="width:' + at(t[2]) + '%"></u><s style="left:' + at(avg) + '%"></s></i><strong>' + t[2].toFixed(2) + '</strong><span>' + t[1].length + '경기</span><span>' + (gk ? '무실점 ' : '골+도움 ') + '<b>' + t[1].reduce((s, r) => s + (gk ? +(r.g.ga === 0) : (+r.x.g || 0) + (+r.x.a || 0)), 0) + '</b></span></div>'; }).join('') + '</div>';
    }
    const apps = +p.apps || 0, gap = apps > R.length ? '출전 ' + apps + '경기 중 야고비가 본 ' + R.length + '경기예요. ' : '';
    return '<div class="plm">' + (rated.length > 4 ? '<div class="pd-sec plm-b"><h3>시즌 경기별 평점<small>' + gap + '막대 하나가 한 경기예요. 누르면 그 경기로 가요' + (p.keeper ? '. ● 무실점' : '') + '</small></h3><div style="--n:' + S.length + '">' + bars + '</div></div>' : '')
      + '<div class="plm-2"><div class="pd-sec plm-l"><h3>최근 경기' + (R.length > 8 ? '<button type="button" class="ghost sm" data-plmall>' + R.length + '경기 모두 보기</button>' : '<small>' + (gap && rated.length < 5 ? gap : R.length + '경기') + '</small>') + '</h3>' + rows + '</div>' + split + '</div></div>';
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-plmall]'); if (!b) return; b.closest('.plm-l').classList.add('all'); b.remove(); });
  function css() {
    if (document.getElementById('plmCss')) return; const c = document.createElement('style'); c.id = 'plmCss';
    c.textContent = '#drawer #drawerCard .plm-h{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:14px 20px;margin:0 0 12px}.plm-f{width:92px!important;height:92px!important;border-radius:6px!important;object-fit:cover;flex:none}.plm-n{flex:1 1 260px;min-width:0}.plm-n h2{margin:0;font-size:27px;font-weight:850;letter-spacing:-.02em;line-height:1.2}.plm-n p{margin:3px 0 0;font-size:14px;color:var(--muted)}.plm-a{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}.plm-a .pm-chip{margin:0;padding:0;background:none;color:var(--acc)}'
      + '.plm-k{display:flex}.plm-k>div{padding:0 22px;border-left:1px solid var(--line)}.plm-k>div:last-child{padding-right:4px}.plm-k b{display:block;font-size:32px;font-weight:850;line-height:1.1;font-variant-numeric:tabular-nums}.plm-k span{font-size:13px;color:var(--muted);white-space:nowrap}.plm-k em{font-style:normal;font-weight:700;color:var(--acc)}'
      + '.plm{container-type:inline-size;column-span:all}.plm .pd-sec{margin:0;min-width:0}.plm h3 button{margin-left:auto}.plm button{font:inherit;color:inherit;text-align:inherit}'
      + '.plm-b>div{display:flex;justify-content:flex-start}.plm-b>div>button{flex:1 1 0;max-width:46px;min-width:0;display:flex;flex-direction:column;border:0;border-radius:0;background:none;padding:0 2px;height:auto;cursor:pointer;text-align:center;box-shadow:none}.plm-b button:disabled{cursor:default;opacity:1}.plm-b button.f:not(:first-child){box-shadow:-1px 0 var(--line)}.plm-b button:not(:disabled):hover{background:var(--soft)}'
      + '.plm-b button>span{height:184px;display:flex;flex-direction:column;justify-content:flex-end;padding-top:20px}.plm-b button b{font-size:12px;line-height:18px;font-weight:700;white-space:nowrap}.plm-b button i{display:block;border-radius:2px 2px 0 0;background:var(--faint)}.plm-b .g i{background:var(--ok)}.plm-b .m i{background:var(--ok);opacity:.55}.plm-b .b i{background:var(--bad)}.plm-b .x i{background:var(--line)}.plm-b button em{font-style:normal;font-size:12px;font-weight:800;line-height:20px;height:20px;color:var(--acc);white-space:nowrap}.plm-b button small{font-size:12px;line-height:18px;height:18px;color:var(--muted);text-align:left;white-space:nowrap}'
      + '.plm-2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));gap:12px;margin-top:12px;align-items:start}.plm-l>button{display:grid;grid-template-columns:44px 34px minmax(0,1fr) 44px 46px 76px 36px;gap:8px;align-items:center;width:100%;min-height:40px;height:auto;padding:0 4px;border:0;border-top:1px solid var(--line);border-radius:0;background:none;font-size:14px;cursor:pointer;box-shadow:none}.plm-l>button:disabled{cursor:default;opacity:1}.plm-l>button:not(:disabled):hover{background:var(--soft)}.plm-l .more{display:none}.plm-l.all .more{display:grid}.plm-l>button>span{color:var(--muted);white-space:nowrap}.plm-l>button>b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.plm-l b.rW{color:var(--ok)}.plm-l b.rL{color:var(--bad)}.plm-l em{font-style:normal;font-weight:700;color:var(--acc);white-space:nowrap}.plm-l strong{font-size:16px;text-align:right}.plm-l strong.g{color:var(--ok)}.plm-l strong.b{color:var(--bad)}'
      + '.plm-s>div{display:grid;grid-template-columns:78px minmax(0,1fr) 42px 48px 78px;gap:12px;align-items:center;min-height:40px;border-top:1px solid var(--line);font-size:14px}.plm-s>div>i{position:relative;height:8px;border-radius:4px;background:var(--soft)}.plm-s u{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--faint)}.plm-s u.g{background:var(--ok)}.plm-s s{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:var(--ink)}.plm-s strong{font-size:16px;text-align:right}.plm-s span{color:var(--muted);text-align:right;white-space:nowrap}.plm-s span b{color:var(--ink)}'
      + '@container (max-width:1000px){.plm-b button>span{height:150px}.plm-b>div>button{padding:0 1px}.plm-b button b,.plm-b button em{font-size:11px;letter-spacing:-.04em}}@container (max-width:700px){.plm-b button:not(.g):not(.b) b{visibility:hidden}.plm-l>button{grid-template-columns:36px 30px minmax(0,1fr) 38px 38px 66px 30px;gap:5px}}@media(max-width:1000px){.plm-k>div{padding:0 14px}.plm-k>div:first-child{border:0;padding-left:0}}';
    document.head.appendChild(c);
  }
  Y.mods.plm = { head, match, keeper };
})();
