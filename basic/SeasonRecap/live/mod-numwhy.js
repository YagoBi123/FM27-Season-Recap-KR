/* num-why-v1 (director plan 4, "숫자를 누르면 근거 경기"): a season number of one player → the matches it is made of.
   FM's own number stays the total. The matches come from what 야고비 kept on this PC: the per-match ledger (how FM's season
   numbers moved from one match to the next) first, the match report's player line second. What neither holds is said as
   "기록 부족", never guessed. Loaded on the first press; reads the store only: no request, no timer, no write. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.numwhy) return;
  const K = { goals: ['골', '골', 'g'], assists: ['도움', '도움', 'a'], apps: ['출전', '경기', null] };
  const day = x => String(x || '').slice(0, 10), fin = x => x != null && x !== '' && isFinite(+x) ? +x : null;
  const key = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
  const friendly = c => { try { return !!Y.isFriendlyComp(c); } catch (e) { return /친선|friendl/i.test(String(c || '')); } };

  const clean = n => { try { return Y.cleanName(n); } catch (e) { return n; } }, last = n => { try { return Y.lastName(n); } catch (e) { return String(n || '').split(' ').pop(); } };
  // The report writes a name as FM showed it that day ("C. Wood"): the full name first, else the one man with that last name and first letter.
  function manOf(men, name) {
    const k = key(name), k2 = key(clean(name)), hit = men.filter(m => key(m.n) === k || key(m.n) === k2); if (hit.length) return hit[0];
    const l = key(last(name)), part = men.filter(m => key(last(m.n)) === l && (key(m.n).slice(0, 1) === k.slice(0, 1) || !/\s/.test(String(m.n).trim())));
    return l && part.length === 1 ? part[0] : null;
  }
  // rows = mod-recq rows (every match on record, with the men of our side), games = this season's per-match ledger.
  function build(d, p, kind, rows, games) {
    const def = K[kind], total = fin(p && p[kind]); if (!def || total == null) return null;
    const me = key(p.name), me2 = key(clean(p.name)), pid = p.id != null ? String(p.id) : '', sea = d.season || '';
    const mine = x => x.id != null && pid ? String(x.id) === pid : key(x.n) === me || key(x.n) === me2;
    const by = {}, order = [];
    const at = dt => { if (!by[dt]) { by[dt] = { date: dt }; order.push(dt); } return by[dt]; };
    (rows || []).forEach(x => {
      if (!x || !x.date || sea && x.season && x.season !== sea) return;
      const it = at(x.date); if (it.rec) return;   // one match a day: a second record of the same day is never added twice
      it.rec = x;
    });
    (games || []).forEach(g => { if (!g || !g.date) return; const it = at(day(g.date)); if (!it.led) it.led = g; });
    const items = [];
    order.sort().forEach(dt => {
      const it = by[dt], x = it.rec, g = it.led, usable = g && !g.multi && (g.ps || []).length;
      const line = usable ? g.ps.filter(mine)[0] : null;
      const man = x && x.men && x.men.length ? manOf(x.men, p.name) : null;
      const manPlayed = man && (man.min == null ? fin(man.m && man.m.rating) != null : man.min > 0);
      let v = null, src = '';
      if (line) { v = def[2] ? fin(line[def[2]]) || 0 : 1; src = 'led'; }
      else if (!usable && manPlayed) { v = kind === 'apps' ? 1 : fin(man.m && man.m[kind]) || 0; src = 'rec'; }   // the ledger has no line for this match: the report's own line
      if (!v) return;
      const comp = (x && x.comp) || (g && g.comp) || '', lg = x && x.league != null ? x.league : g && g.league != null ? !!g.league : d.division && comp ? comp === d.division : null;
      const gf = x ? x.gf : g ? fin(g.gf) : null, ga = x ? x.ga : g ? fin(g.ga) : null;
      items.push({ date: dt, id: x && x.id || '', opp: (x && x.opp) || (g && g.opp) || '', home: x ? x.home : g ? g.home : null, comp: comp,
        kind: friendly(comp) ? 'fr' : lg === true ? 'lg' : lg === false ? 'cup' : 'etc', gf: gf, ga: ga, res: (x && x.res) || (g && g.res) || '',
        v: v, sub: man && manPlayed ? !!man.sub : null, min: line && fin(line.m) ? +line.m : man && man.min != null ? man.min : null, fix: !!(g && g.replay), src: src });
    });
    const sum = k => items.filter(i => !k || i.kind === k).reduce((a, i) => a + i.v, 0), found = sum();
    return { kind: kind, label: def[0], unit: def[1], total: total, found: found, lg: sum('lg'), cup: sum('cup'), fr: sum('fr'), etc: sum('etc'),
      miss: Math.max(0, total - found), over: Math.max(0, found - total), items: items.reverse(),
      starts: items.filter(i => i.sub === false).length, subs: items.filter(i => i.sub === true).length };
  }
  // "리그 13 + 컵 2 = 15": the parts always add up to FM's number, with what 야고비 does not hold named as its own part.
  function sumLine(b) {
    const parts = [['리그', b.lg], ['컵', b.cup], ['친선', b.fr], ['대회 모름', b.etc], ['기록 부족', b.miss]].filter(x => x[1] > 0);
    if (b.over) return 'FM 숫자 ' + b.total + ' · 야고비가 찾은 경기 합 ' + b.found + ' (' + b.over + ' 많음: ' + (b.team ? '순위표가 아직 새 경기를 받기 전이거나 다시 치른 경기일 수 있어요' : '다시 치른 경기나 이름이 같은 선수가 섞였을 수 있어요') + ')';
    if (!parts.length || !b.found) return '';   // nothing found: '기록 부족 23 = 23' says nothing, the line below explains it
    return parts.map(x => x[0] + ' ' + x[1]).join(' + ') + ' = ' + b.total;
  }
  function css() {
    if (document.getElementById('nwCss')) return; const e = document.createElement('style'); e.id = 'nwCss';
    e.textContent = '.nw{margin-top:8px;padding:10px 12px;border:1px solid var(--line);border-radius:8px;font-size:13px}.nw-h{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px}.nw-h b{font-size:15px}.nw-h span{grid-column:1/-1;grid-row:2;color:var(--muted);line-height:1.5}'
      + '.nw-l{margin-top:8px;max-height:264px;overflow:auto}.nw-r{all:unset;box-sizing:border-box;display:grid;grid-template-columns:44px minmax(0,1fr) auto auto;gap:8px;align-items:center;width:100%;padding:5px 4px;border-top:1px solid var(--line);cursor:default}.nw-r[data-mcsel]{cursor:pointer}.nw-r[data-mcsel]:hover{background:var(--soft)}'
      + '.nw-r>span{color:var(--muted)}.nw-r>b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nw-r>b small{margin-left:6px;font-weight:400;color:var(--muted)}.nw-r em{font-style:normal;color:var(--muted);white-space:nowrap}.nw-r strong{min-width:34px;text-align:right;white-space:nowrap}'
      + '.nw-c{display:inline-block;margin-right:4px;padding:0 5px;border-radius:4px;background:var(--soft);font-size:12px;font-style:normal}.nw-c.fix{color:var(--warn,#b7791f)}.nw-f{margin:8px 0 0;color:var(--muted);line-height:1.5}';
    document.head.appendChild(e);
  }
  const KIND = { lg: '리그', cup: '컵', fr: '친선', etc: '' };
  function html(b) {
    const E = Y.esc, eq = sumLine(b);
    const rows = b.items.map(i => {
      const sc = i.gf != null && i.ga != null ? ' ' + i.gf + '-' + i.ga : '', tag = KIND[i.kind] || i.comp;
      const role = i.sub === true ? '교체' : i.sub === false ? '선발' : '';
      return '<' + (i.id ? 'button type="button" data-mcsel="' + E(i.id) + '" title="이 경기 분석 열기"' : 'div') + ' class="nw-r"><span>' + E(i.date.slice(5).replace('-', '.')) + '</span>'
        + '<b>' + (i.home === true ? '홈 ' : i.home === false ? '원정 ' : '') + E(i.opp) + sc + (tag ? '<small>' + E(tag) + '</small>' : '') + '</b>'
        + '<em>' + (role ? '<i class="nw-c">' + role + '</i>' : '') + (i.fix ? '<i class="nw-c fix" title="다시 치러 결과가 바뀐 경기예요">정정</i>' : '') + (i.min != null ? i.min + '분' : '') + '</em>'
        + '<strong>' + (b.kind === 'apps' || b.plain ? (i.res === 'W' ? '승' : i.res === 'L' ? '패' : i.res === 'D' ? '무' : '') : i.v + b.unit) + '</strong></' + (i.id ? 'button' : 'div') + '>';
    }).join('');
    const role = b.kind === 'apps' && b.starts + b.subs ? ' · 야고비가 본 경기 중 선발 ' + b.starts + ', 교체 ' + b.subs : '';
    let foot = '';
    if (b.team) foot = b.miss && !b.items.length ? '기록 부족: 이 시즌 리그 경기 결과가 야고비에 남아 있지 않아요.' : b.miss ? '기록 부족 ' + b.miss + b.unit + ': 결과가 야고비에 남지 않은 리그 경기예요. 합계는 FM 순위표 숫자 그대로예요.' : b.over ? '' : '찾은 경기의 합이 FM 순위표 숫자와 같아요.';
    else if (b.miss && !b.items.length) foot = '기록 부족: ' + (b.kind === 'apps' ? '출전한 경기가' : b.label + '이 나온 경기가') + ' 야고비에 남아 있지 않아요. 야고비를 켜 둔 채로 치른 경기부터 쌓여요.';
    else if (b.miss) foot = '기록 부족 ' + b.miss + b.unit + ': 야고비를 켜지 않고 치렀거나 여러 경기를 한꺼번에 넘긴 때라 어느 경기인지 몰라요. 합계는 FM 숫자 그대로예요.';
    else if (!b.total) foot = '아직 ' + b.label + ' 기록이 없어요.';
    else if (!b.over) foot = '찾은 경기의 합이 FM 숫자와 같아요.';
    return '<div class="nw"><div class="nw-h"><b>' + b.label + ' ' + b.total + (b.kind === 'apps' ? '경기' : '') + '</b><span>' + E(eq) + role + '</span><button type="button" class="ghost sm" data-nwx>닫기</button></div>'
      + (rows ? '<div class="nw-l">' + rows + '</div>' : '') + (foot ? '<p class="nw-f">' + foot + '</p>' : '') + '</div>';
  }
  // Our row of the league table (num-why-v4): FM's table number is the total, the season's league results on record are the matches.
  const TK = { won: ['승', '승', 'W'], drawn: ['무', '무', 'D'], lost: ['패', '패', 'L'], gf: ['득점', '골', null], ga: ['실점', '골', null] };
  function teamBuild(d, row, kind, rows) {
    const def = TK[kind], total = fin(row && row[kind]); if (!def || total == null) return null;
    const sea = d.season || '', seen = {}, items = [];
    (rows || []).forEach(x => {
      if (!x || !x.date || seen[x.date] || sea && x.season && x.season !== sea) return;
      const lg = x.league != null ? x.league : !!d.division && x.comp === d.division; if (!lg || friendly(x.comp) || x.gf == null || x.ga == null) return;
      seen[x.date] = 1;
      const v = def[2] ? (x.res === def[2] ? 1 : 0) : kind === 'gf' ? +x.gf : +x.ga; if (!v) return;
      items.push({ date: x.date, id: x.id || '', opp: x.opp || '', home: x.home, comp: x.comp || '', kind: 'lg', gf: x.gf, ga: x.ga, res: x.res, v: v, sub: null, min: null, fix: false, src: 'rec' });
    });
    const found = items.reduce((a, i) => a + i.v, 0);
    return { kind: kind, team: true, plain: !!def[2], label: def[0], unit: def[1], total: total, found: found, lg: found, cup: 0, fr: 0, etc: 0, miss: Math.max(0, total - found), over: Math.max(0, found - total), items: items.reverse(), starts: 0, subs: 0 };
  }
  function openTeam(cell, d) {
    const card = cell.closest('.card'), box = card && card.querySelector('[data-twbox]'), kind = cell.getAttribute('data-twgo'); if (!box) return;
    if (box.getAttribute('data-nwk') === kind && !box.hidden) { box.hidden = true; box.innerHTML = ''; return; }
    const draw = () => {
      let b = null; try { const row = (d.table || []).filter(r => r && r.mine)[0]; b = teamBuild(d, row, kind, Y.mods.recq ? Y.mods.recq.rows(d) : []); } catch (e) { b = null; }
      if (!b || !box.isConnected) return;
      css(); box.innerHTML = html(b); box.hidden = false; box.setAttribute('data-nwk', kind);
    };
    if (Y.mods.recq) draw(); else Y.loadMod('recq', draw, draw);
  }
  // The button toggles one box under the season numbers; another number replaces what is shown.
  function open(btn, d, p) {
    const sec = btn.closest('.pd-sec'), box = sec && sec.querySelector('[data-nwbox]'), kind = btn.getAttribute('data-nw'); if (!box) return;
    const was = box.getAttribute('data-nwk') === kind && !box.hidden;
    sec.querySelectorAll('[data-nw]').forEach(x => x.setAttribute('aria-expanded', 'false'));
    if (was) { box.hidden = true; box.innerHTML = ''; return; }
    const draw = () => {
      let b = null; try { b = build(d, p, kind, Y.mods.recq ? Y.mods.recq.rows(d) : [], (Y.perfAll(d) || {}).games || []); } catch (e) { b = null; }
      if (!b || !box.isConnected) return;
      css(); box.innerHTML = html(b); box.hidden = false; box.setAttribute('data-nwk', kind); btn.setAttribute('aria-expanded', 'true');
    };
    if (Y.mods.recq) draw(); else Y.loadMod('recq', draw, draw);
  }
  document.addEventListener('click', e => {
    const t = e.target.closest ? e.target : null; if (!t) return;
    const x = t.closest('[data-nwx]'); if (x) { const box = x.closest('[data-nwbox]'), sec = x.closest('.pd-sec'); if (box) { box.hidden = true; box.innerHTML = ''; } if (sec) sec.querySelectorAll('[data-nw]').forEach(b => b.setAttribute('aria-expanded', 'false')); return; }
    if (t.closest('.nw [data-mcsel]')) setTimeout(() => { const c = document.getElementById('drawerClose'); if (c && !document.getElementById('drawer').hidden) c.click(); });   // the match opens behind the player window
  });
  // Esc closes this box first; the player window stays for the next Esc.
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return; const x = document.querySelector('#drawer:not([hidden]) [data-nwbox]:not([hidden]) [data-nwx]');
    if (x) { e.preventDefault(); e.stopImmediatePropagation(); x.click(); }
  }, true);
  Y.mods.numwhy = { build, sumLine, html, open, css, teamBuild, openTeam };
})();
