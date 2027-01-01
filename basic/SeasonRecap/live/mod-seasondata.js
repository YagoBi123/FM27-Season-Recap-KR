/* season-data-v1 · 결산의 새 모양(감독 수첩)과 '선수 한 명 결산'이 함께 쓰는 셈: 리그 전체의 라운드별 순위, 우리 리그 경기 목록, 같은 자리 선수와 견준 기록.
   The same reads and sums as in mod-seasongraph.js (데이터 그래픽), and the same store for finished seasons (yagobi.rc.graph).
   A rule changed there must be changed here on the same day. Loaded only with one of the two screens above. No chances or odds here. */
(function () {
  'use strict';
  window.YG.mods.seasondata = function (H) {
    const { state, redraw, final, seasonGames } = H;
    const ok = v => v != null && v !== '' && Number.isFinite(+v), sum = (L, f) => L.reduce((n, x) => n + (+f(x) || 0), 0), cut = (v, a, b) => Math.max(a, Math.min(b, v));
    let lab = {};
    const isLive = S => !S._rvArchived && S.club === state.data?.club && S.season === state.data?.season;
    const keep = S => [S.careerRaw ?? S.career ?? '', S.club, S.season].join('|');
    // season-race-v1 · pass on the last result of an existing read. Match app.js labLeagueKey.
    const teamKey = S => JSON.stringify([S.careerRaw || S.career, S.career, S.club, S.division, S.season,
      String(S.gameDate || '').slice(0,10), sum(S.table || [], t => t?.played)]);
    function share(S, T, f) {
      if (f?.all && f.cum) window.YG.seasonFlow = { key:teamKey(S), teams:T.map(t=>t.team), f };
      return f;
    }
    function read(S, want) {
      if (!isLive(S) || typeof fetch !== 'function') return {};
      const c = S.careerRaw || S.career, k = [c, S.club, S.division, S.season, S.gameDate, sum(S.table || [], t => t.played)].join('|');
      if (lab.k !== k) lab = { k };
      const get = (n, q) => {
        const m = lab[n] = lab[n] || {}, got = n === 'teams' && !m.v && window.YG.seasonTeams;
        if (got && got.key === teamKey(S)) { clearTimeout(m.t); m.v = { teams: got.teams }; H.reading?.(0); if (m.n) setTimeout(redraw); }
        if (m.v || m.busy || Date.now() < (m.at || 0)) return m.v; m.busy = 1; const mine = lab;
        // read-again-v1: FM answers {} while its own table is still being read. Ask again a few times, each further apart, then stop.
        if (m.n == null) { m.n = 0; if (n === 'teams') H.reading?.(1); }
        const miss = () => {
          const s = [2, 3, 5, 8, 12, 20, 30][m.n++];
          if (state.mode !== 'report') { m.at = 0; m.n = null; redraw(); return; }   // left the recap: the next opening asks afresh
          if (s) m.t = setTimeout(() => { if (mine === lab) { m.at = 0; get(n, q); } }, s * 1000);
          if (n === 'teams' && m.n > 5) H.reading?.(0);
        };
        fetch('/api/lab/' + n + '?' + q + 'c=' + encodeURIComponent(c), { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null).then(x => {
          m.busy = 0; m.at = Date.now() + 75000; if (mine !== lab || m.v) return; if (!x || x.c !== c || x.div !== S.division || x.season !== S.season) return miss();
          if (n === 'teams' ? !Array.isArray(x.teams) || x.teams.length < 4 : !x.q || !x.n || !Array.isArray(x.p)) return miss();
          const own = (S.table || []).find(t => t?.mine || t?.team === S.club), row = n === 'teams' && x.teams.find(t => t?.[2]);
          if (row && own && Array.isArray(row[3]) && row[3].length < own.played) return miss();   // our last game is not in it yet
          if (n === 'teams' && (!x.date || x.date <= String(S.gameDate || '').slice(0,10)))
            window.YG.seasonTeams = {key:teamKey(S),teams:x.teams};
          m.v = x; if (n === 'teams') H.reading?.(0); redraw();
        });
      };
      if (!c) return {};
      get('teams', ''); if (want) get('league', '');   // the player read is the 데이터랩 one: opening the 선수 chapter in this look asks for it, as opening 데이터랩 does
      return { teams: lab.teams?.v?.teams, base: lab.league?.v };
    }
    // every club's place and points after each of our league games
    function flow(S, me, T, X) {
      const own = (S.chart?.rounds || []).filter(r => r && r.round > 0).sort((a, b) => a.round - b.round);
      const solo = own.length > 2 && own.every(r => r.pos > 0) ? { n: own.length, us: own.map(r => r.pos), pts: own.map(r => +r.points), all: null } : null;
      const L = X?.teams, mine = L?.find(t => t[2]);
      if (L && mine && L.length === T.length && mine[3].length === me.played && me.played > 2) {
        const rows = L.map(t => ({ t: T.find(q => t[1] != null && q.logo === t[1]) || T.find(q => q.team === t[0]) || (t[2] ? T.find(q => q.mine) : null), g: t[3].slice().sort((a, b) => a[0] - b[0]) }));
        if (rows.every(r => r.t) && new Set(rows.map(r => r.t)).size === T.length) {
          // Nth game of each team for the moving map. Keep the date-based recap cache separate.
          const D = X.byRound ? Array.from({length:Math.max(...rows.map(r=>r.g.length))},(_,i)=>i) :
            rows.find(r => r.t === me || r.t.mine).g.map(g => g[0]), P = {}, C = {};
          rows.forEach(r => { P[r.t.pos] = []; C[r.t.pos] = []; r.i = r.p = r.d = r.f = 0; });
          D.forEach((d, i) => {
            rows.forEach(r => { while (r.i < r.g.length && (X.byRound ? r.i <= i : r.g[r.i][0] <= d || i === D.length - 1)) { const g = r.g[r.i++]; r.p += g[2] > g[3] ? 3 : g[2] === g[3] ? 1 : 0; r.d += g[2] - g[3]; r.f += g[2]; } });
            const O = i === D.length - 1 ? rows.slice().sort((a, b) => a.t.pos - b.t.pos) : rows.slice().sort((a, b) => b.p - a.p || b.d - a.d || b.f - a.f || a.t.pos - b.t.pos);
            O.forEach((r, j) => { P[r.t.pos].push(j + 1); C[r.t.pos].push(i === D.length - 1 && ok(r.t.points) ? +r.t.points : r.p); });
          });
          const out = { n: D.length, us: P[me.pos], pts: C[me.pos], all: P, cum: C }; if (out.us) { if(X.byRound)return out; save(S, T, out); return share(S, T, out); }
        }
      }
      return X?.byRound ? null : share(S, T, load(S, T, me) || solo);
    }
    const KEY = 'yagobi.rc.graph';
    function save(S, T, F) {
      if (!final(S)) return; const k = keep(S), pack = o => T.map(t => String.fromCharCode(...o[t.pos].map(v => v + 40))).join('~');
      try { const L = JSON.parse(localStorage.getItem(KEY) || '[]').filter(x => x && x.k !== k); L.unshift({ k, t: T.map(t => t.team), n: F.n, p: pack(F.all), c: pack(F.cum) }); localStorage.setItem(KEY, JSON.stringify(L.slice(0, 4))); } catch (_) { }
    }
    function load(S, T, me) {
      try {
        const x = JSON.parse(localStorage.getItem(KEY) || '[]').find(q => q && q.k === keep(S)); if (!x || x.n !== me.played || x.t.length !== T.length || x.t.some((t, i) => T[i].team !== t)) return null;
        // The delimiter '~' is also the character for 86 points. Rows have a fixed width.
        const un = s => {
          if (s.length !== (x.n+1)*T.length-1) throw Error('graph length');
          const o = {};
          T.forEach((t,i) => {
            const start = i*(x.n+1);
            if (i && s[start-1] !== '~') throw Error('graph boundary');
            o[t.pos] = Array.from(s.slice(start,start+x.n), c => c.charCodeAt(0)-40);
          });
          return o;
        }, P = un(x.p), C = un(x.c);
        return P[me.pos]?.length === x.n ? { n: x.n, us: P[me.pos], pts: C[me.pos], all: P, cum: C } : null;
      } catch (_) { return null; }
    }
    function games(S) {
      let F = (S.fixtures || []).filter(g => g && g.l && g.r && g.d);
      if (F.length < 3 && isLive(S)) try { F = (seasonGames(S) || []).filter(g => g && g.lg && g.date && /^[WDL]$/.test(g.res)).map(g => ({ d: g.date, o: g.opp, gf: g.gf, ga: g.ga, r: g.res, h: g.home })); } catch (_) { }
      return F.slice().sort((a, b) => a.d < b.d ? -1 : 1);
    }

    // ── player numbers against everyone in the same role
    const MK = [['xg', '기대 득점', 0], ['shots', '슈팅', 0], ['xa', '기대 도움', 1], ['kp', '키패스', 1], ['cc', '기회 창출', 1], ['drb', '드리블', 1], ['prog', '전진 패스', 1], ['pcp', '패스 성공', 1], ['tkc', '태클 성공', 2], ['int', '가로채기', 2], ['hdc', '공중볼 승리', 2]];
    const KX = ['xg', 'shots', 'xa', 'kp', 'cc', 'drb', 'prog', 'tkc', 'int', 'pcp', 'hdc'], ROLE = { CB: '센터백', FB: '풀백', CM: '중앙 미드필더', W: '윙어', AM: '공격형 미드필더', ST: '공격수' };
    const role = p => { const s = String(p?.pos || '').toUpperCase().replace(/[\s()]/g, ''); return !s || p.keeper || /^GK/.test(s) ? '' : /^(WB|D\/WB|[LR]W?B$|FB|D[LR]+$)/.test(s) ? 'FB' : /^(DC|CB|SW|DLC|DRC)/.test(s) ? 'CB' : /^(DM|MC|CDM|CM$|M$|MLC|MRC)/.test(s) ? 'CM' : /^(AMC|AM$|CAM|AMLC|AMRC)/.test(s) ? 'AM' : /^(ST|CF|FC)/.test(s) ? 'ST' : /^(W$|LW|RW|LM|RM|M[LR]|AM[LR])/.test(s) ? 'W' : ''; };
    function numbers(S) {
      const M = new Map(); ((S.stats && S.stats.players) || []).forEach(x => { if (x && x.name) M.set(x.id != null ? 'i' + x.id : x.name, x.s || {}); });
      return p => { const s = M.get('i' + p.id) || M.get(p.name); if (!s || !(p.minutes > 0)) return null; const o = { raw: s }; KX.forEach(k => { const v = s[k]; o[k] = !ok(v) ? null : k === 'pcp' ? +v : v * 90 / p.minutes; }); return o; };
    }
    function pctl(a, v, n) { let lo = 0, up = 0; a.forEach(x => { if (x < v) lo++; if (x > v) up++; }); const p = a.length > 1 ? (lo + (a.length - up)) / 2 / a.length : .5; return { p: cut(Math.round(p * 100), 1, 99), rank: 1 + Math.round(up / a.length * n), n }; }
    // where one player stands among the men of the same role in the league (450 minutes or more), else among our own outfield players
    function versus(S, p, base) {
      const V = numbers(S), v = V(p), r = role(p); if (!v || p.keeper) return null;
      const B = base && r && base.q[r] && base.n[r] >= 8 && p.minutes >= 450 ? base : null, pool = B ? null : (S.squad || []).filter(q => q && !q.keeper && q.minutes >= Math.min(450, p.minutes)).map(V).filter(Boolean);
      const L = MK.map(([k, l, g]) => { const a = B ? B.q[r][k] : pool.map(x => x[k]).filter(ok); return ok(v[k]) && a && a.length > 2 ? { k, l, g, v: k === 'pcp' ? Math.round(v[k]) + '%' : v[k].toFixed(2) + (k[0] === 'x' ? '' : '번'), ...pctl(a, Math.round(v[k] * 100) / 100, B ? B.n[r] : a.length) } : null; }).filter(Boolean);
      return L.length > 3 ? { L, league: !!B, n: B ? B.n[r] : pool.length, who: B ? ROLE[r] + ' ' + B.n[r] + '명' : '우리 팀 필드 선수 ' + pool.length + '명', raw: v.raw } : null;
    }
    return { read, flow, games, numbers, role, versus };
  };
})();
