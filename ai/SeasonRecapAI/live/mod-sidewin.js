/* side-v1 (jacob 12-26 "A에 B의 1면만 더하기"): the slim window beside FM. It draws one small panel for the screen that is open in FM:
   our player, another player, a team, the portal, tactics, training, a table, a match, scouting, and the match while it runs.
   Every number comes from the functions the rooms use; nothing is stored here but the window's own settings ('yagobi.side').
   Opened through renderSide() in app.js; the window itself is SideWindow.cs. The front page is mod-sidepaper.js, read on the press. */
(function () {
  'use strict';
  window.YG.mods.sidewin = function (H) {
    const Y = window.YG, E = H.esc, cn = H.cleanName, num = H.num;
    const fold = s => cn(String(s || '')).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const same = (a, b) => !!a && !!b && fold(a) === fold(b);
    const plain = h => { const t = document.createElement('i'); t.innerHTML = String(h || ''); return t.textContent.replace(/\s+/g, ' ').trim(); };
    const D10 = s => String(s || '').slice(0, 10);
    const RES = { W: '승', D: '무', L: '패' };
    const W = { full: 372, slim: 148, fold: 60, paper: 1080 };
    const svg = p => '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
    const ICON = { slim: svg('<path d="M2 8h4M4 6l2 2-2 2M14 8h-4M12 6l-2 2 2 2M8 2v12"/>'), wide: svg('<path d="M7 8H2M4 6 2 8l2 2M9 8h5M12 6l2 2-2 2"/>'), fold: svg('<path d="M3 11h10"/>'), gear: svg('<path d="M2 5h6M12 5h2M2 11h2M8 11h6"/><circle cx="10" cy="5" r="1.8"/><circle cx="6" cy="11" r="1.8"/>') };
    const ui = { hand: null, seen: '', html: '', set: false, menu: false, paper: false, ask: '' };

    // ---- small pieces ----
    const sec = (title, body, note) => body ? '<section><h4>' + title + (note ? '<small>' + note + '</small>' : '') + '</h4>' + body + '</section>' : '';
    const row = (l, v, tone, sub) => '<div class="sd-r"><span>' + l + (sub ? '<small>' + sub + '</small>' : '') + '</span><b' + (tone ? ' class="' + tone + '"' : '') + '>' + v + '</b></div>';
    const kpi = a => '<div class="sd-k">' + a.filter(Boolean).map(x => '<div><small>' + x[0] + '</small><b' + (x[2] ? ' class="' + x[2] + '"' : '') + '>' + x[1] + '</b></div>').join('') + '</div>';
    const bar = (now, max, label) => '<u class="sd-bar" role="img" aria-label="' + E(label || '') + '"><i style="width:' + Math.max(2, Math.min(100, Math.round(100 * now / (max || 1)))) + '%"></i></u>';
    const badge = r => '<i class="sd-b ' + r + '">' + (RES[r] || '') + '</i>';
    const go = (key, val, label, main) => '<button type="button" data-sd="' + key + '" data-v="' + E(val == null ? '' : val) + '"' + (main ? ' class="main"' : '') + '>' + label + '</button>';
    const last = n => E(H.lastName(cn(n || '')));
    const rate = v => v > 0 ? num(+v, 2) : '–';
    const tone = v => !(v > 0) ? '' : v >= 7.2 ? 'ok' : v < 6.5 ? 'bad' : '';
    const crest = (d, t) => same(t, d.club) ? (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.remove()">' : '') : H.teamLogo(d, t, '');
    const head = (pic, name, sub) => '<div class="sd-who">' + (pic || '') + '<div><b title="' + E(name) + '">' + E(name) + '</b><span>' + sub.filter(x => x != null && x !== '').map(E).join(' · ') + '</span></div></div>';
    const day = d => D10(H.topDate(d));
    const until = (d, date) => H.daysBetween(day(d), D10(date));
    const inDays = n => n == null ? '' : n > 0 ? n + '일 뒤' : n === 0 ? '오늘' : -n + '일 전';
    const wdl = L => ['W', 'D', 'L'].map(k => L.filter(m => m.res === k).length).map((n, i) => n + ['승', '무', '패'][i]).join(' ');
    // Another module that a panel needs. The panel is drawn again when it is here; never asked for during a match.
    const asked = {};
    const need = name => { if (!asked[name] && !H.matchOnNow()) { asked[name] = 1; H.loadMod(name, () => { if (H.state.data) draw(H.state.data); }); } };

    const nextGame = d => (d.next || []).filter(g => g && g.opp && D10(g.date) >= day(d))[0] || null;
    const games = d => H.recordMatches(d).filter(m => m && m.date && (!m.club || m.club === d.club) && (!d.clubJoined || D10(m.date) >= D10(d.clubJoined))).sort((a, b) => String(b.date).localeCompare(String(a.date)));
    // Match reports span a career, including the previous club and a replay's later fixtures.
    const homeSide = (d, r) => r.mineHome != null ? r.mineHome : r.home === d.club || same(r.home, d.club);
    function ours(d, r) {
      const dt = D10(r.date), club = homeSide(d, r) ? r.home : r.away;
      if (!dt || d.clubJoined && dt < D10(d.clubJoined) || !(club === d.club || same(club, d.club))) return false;
      return d.archive || !d.gameDate || dt <= D10(d.gameDate) || (d.recent || []).some(g => g && D10(g.date) === dt);
    }
    const kept = (d, date, opp) => (H.mcStore(d).list || []).find(r => r && D10(r.date) === D10(date) && ours(d, r) && same(homeSide(d, r) ? r.away : r.home, opp)) || null;
    const safeInfo = (d, info) => info && info.rec && !ours(d, info.rec) ? null : info;
    const table = d => d._tableOld ? [] : (d.table || []).filter(r => r && r.team && r.points != null);

    // ---- 우리 선수 ----
    function lines(d, p) {
      const twin = d.squad.filter(q => same(q.name, p.name)).length > 1, out = [];
      for (const g of H.perfAll(d).games || []) {
        if (g.multi) continue;
        const x = (g.ps || []).filter(y => y.id != null && p.id != null ? String(y.id) === String(p.id) : !twin && same(y.n, p.name))[0];
        if (x) out.push({ g, x }); if (out.length === 3) break;
      }
      return out;
    }
    function mine(d, p) {
      const L = lines(d, p), rated = L.filter(l => l.x.r > 0), avg = rated.length ? rated.reduce((t, l) => t + l.x.r, 0) / rated.length : null;
      const left = p.contract && day(d) ? Math.floor(H.daysBetween(day(d), p.contract) / 30.4) : null;
      const st = ((d.stats && d.stats.players) || []).filter(x => String(x.id) === String(p.id))[0], yc = st && st.s ? +st.s.yc || 0 : 0;
      const goals = H.cdItems(d).filter(c => c.n && same(c.n, p.name) && c.left > 0 && c.target).slice(0, 2);
      let say;
      if (p.injured) { const i = (d.injuries || []).filter(x => same(x.player, p.name))[0]; say = '지금 다쳐서 쉬고 있어요.' + (i && i.duration ? ' ' + E(i.what || '부상') + ', ' + E(i.duration) + ' 걸려요.' : ''); }
      else if (rated.length >= 2 && avg - p.rating >= 0.3) say = '최근 ' + rated.length + '경기 평점이 시즌 평균보다 ' + num(avg - p.rating, 2) + ' 높아요. 지금 흐름이 좋아요.';
      else if (rated.length >= 2 && p.rating - avg >= 0.3) say = '최근 ' + rated.length + '경기 평점이 시즌 평균보다 ' + num(p.rating - avg, 2) + ' 낮아요. 한 경기 쉬게 하는 것도 방법이에요.';
      else if (goals[0]) say = plain(goals[0].t) + ' ' + goals[0].left + goals[0].u + ' 남았어요.';
      else {
        const all = d.squad.filter(q => q.rating > 0 && q.apps >= 3), n = 1 + all.filter(q => q.rating > p.rating).length;
        say = p.apps > 0 && all.includes(p) && all.length >= 5 ? '팀 내 평점 ' + n + '위예요.' : p.apps > 0 ? '이번 시즌 ' + p.apps + '경기에 나왔어요.' : '이번 시즌은 아직 나온 경기가 없어요.';
      }
      const keep = [];
      if (left != null) keep.push(row('계약', E(D10(p.contract).slice(0, 7).replace('-', '년 ').replace(/ 0?/, ' ') + '월까지'), left <= 12 ? 'warn' : '', left <= 0 ? '곧 끝나요' : left + '개월 남음'));
      if (yc) keep.push(row('경고', yc + '장'));
      if (p.wageText) keep.push(row('주급', E(p.wageText)));
      const form = L.map(l => '<div class="sd-g">' + badge(l.g.res) + '<span>' + E(cn(l.g.opp)) + ' <em>' + l.g.gf + '-' + l.g.ga + '</em></span><small>' + (l.x.g ? l.x.g + '골 ' : '') + (l.x.a ? l.x.a + '도움' : '') + '</small><b class="' + tone(l.x.r) + '">' + rate(l.x.r) + '</b></div>').join('');
      return {
        name: '우리 선수', say,
        body: head(H.faceHtml(p.id, p.name, 'face', 'me'), cn(p.name), [p.number != null ? '#' + p.number : '', H.fm642(p.pos), p.age ? p.age + '세' : ''])
          + kpi([['평점', rate(p.rating), tone(p.rating)], p.keeper ? null : ['골 · 도움', (p.goals || 0) + ' · ' + (p.assists || 0)], ['출전', p.apps == null ? '–' : p.apps + '경기']])
          + sec('최근 ' + (L.length > 1 ? L.length + '경기' : '경기'), form, '상대 · 평점')
          + sec('가까운 기록', goals.map(c => '<div class="sd-t"><div class="sd-r"><span>' + E(plain(c.t)) + '</span><b>' + c.left + c.u + '</b></div>' + bar(c.target - c.left, c.target, plain(c.t)) + '</div>').join(''))
          + sec('잊지 말 것', keep.join('')),
        btns: go('player', p.id != null ? 'i' + p.id : 'n' + p.name, '전체 기록', true),
        nums: [['평점', rate(p.rating), tone(p.rating)], p.keeper ? null : ['골 · 도움', (p.goals || 0) + ' · ' + (p.assists || 0)], avg ? ['최근 ' + rated.length + '경기', num(avg, 2), tone(avg)] : null, left != null ? ['계약', left <= 0 ? '곧 끝' : left + '개월', left <= 12 ? 'warn' : ''] : null], who: H.lastName(cn(p.name))
      };
    }

    // ---- 다른 팀 선수 ----
    function other(d, v) {
      let all = []; try { all = H.scModel(d).all.filter(x => !x.mine); } catch (e) { }
      let hit = all.filter(x => v.id && x.raw.id != null && String(x.raw.id) === String(v.id)); if (!hit.length) hit = all.filter(x => x.raw.id == null && same(x.name, v.n));
      if (hit.length !== 1) {
        // Not in any scouting list, but the league's own top lists may hold him.
        const st = d.stats && (!d.stats.club || same(d.stats.club, d.club)) ? d.stats.league || [] : [], found = [];
        st.forEach(c => { const L = (c && c.rows) || [], i = L.findIndex(r => r && !r.mine && (v.id && r.id != null ? String(r.id) === String(v.id) : same(r.name, v.n))); if (i >= 0) found.push({ t: c.title, i: i + 1, r: L[i] }); });
        if (found.length) return { name: '다른 팀 선수', say: '우리 리그 ' + E(found[0].t) + ' ' + found[0].i + '위 선수예요.', body: head(H.faceHtml(v.id, v.n, 'face'), cn(v.n), [cn(found[0].r.team || '')]) + sec('리그에서', found.slice(0, 6).map(f => row(E(f.t), E(f.r.text), '', f.i + '위')).join(''), '이번 시즌'), btns: go('nav', 'leaders', '리그 TOP 보기', true), nums: found.slice(0, 3).map(f => [E(f.t), E(f.r.text)]), who: H.lastName(cn(v.n)) };
      }
      if (hit.length !== 1) return { name: '다른 팀 선수', say: '아직 본 적이 없는 선수예요. FM의 선수 검색이나 스카우트 명단에 나오면 여기에 채워져요.', body: head('', cn(v.n), []), btns: '', nums: [], who: H.lastName(cn(v.n)) };
      const x = hit[0], p = x.raw, S = H.scStore(d), b = S.board[x.key], on = b && b.st !== 'done' && b.st !== 'drop';
      ui.watch = { key: x.key, st: b?.st, on };
      const ours = H.scModel(d).mine.filter(m => m.groups[0] && x.groups.includes(m.groups[0])).sort((a, c) => (c.minutes || 0) - (a.minutes || 0))[0];
      const money = p.valueMin && p.valueMax && p.valueMin !== p.valueMax ? p.valueMin + ' ~ ' + p.valueMax : p.valueMin || p.valueMax || '';
      const ga = m => (m.raw.goals || 0) + (m.raw.assists || 0), gk = x.groups[0] === 'GK';
      const cmp = !ours ? '' : '<div class="sd-c"><b>' + E(H.lastName(x.name)) + '</b><i></i><b>' + E(H.lastName(ours.name)) + '</b>' + [['평점', x.rating, ours.rating, 2], gk ? null : ['골+도움', ga(x), ga(ours), 0], ['출전 분', x.minutes, ours.minutes, 0], ['나이', x.age, ours.age, 0, 1]].filter(Boolean).map(r =>
        '<b class="' + (r[1] != null && r[2] != null && r[1] !== r[2] && (r[4] ? r[1] < r[2] : r[1] > r[2]) ? 'ok' : '') + '">' + (r[1] == null ? '–' : num(r[1], r[3])) + '</b><i>' + r[0] + '</i><b class="' + (r[1] != null && r[2] != null && r[1] !== r[2] && (r[4] ? r[2] < r[1] : r[2] > r[1]) ? 'ok' : '') + '">' + (r[2] == null ? '–' : num(r[2], r[3])) + '</b>').join('') + '</div>';
      const diff = ours && x.rating && ours.rating ? x.rating - ours.rating : null;
      const say = H.scBlocked(x) ? '지금은 데려오기 어려운 선수예요.' : diff != null && Math.abs(diff) >= 0.1 ? '같은 자리의 ' + E(H.jos(H.lastName(ours.name), '보다', '보다')) + ' 평점이 ' + num(Math.abs(diff), 2) + (diff > 0 ? ' 높아요.' : ' 낮아요.') : ours ? '같은 자리에는 ' + E(H.lastName(ours.name)) + H.jos(H.lastName(ours.name), '이', '가').slice(H.lastName(ours.name).length) + ' 있어요.' : '우리 팀에 없는 자리의 선수예요.';
      return {
        name: '다른 팀 선수', say,
        body: head(H.faceHtml(p.id, p.name, 'face'), x.name, [p.club, H.fm642(x.pos), x.age ? x.age + '세' : ''])
          + sec('우리 주전과 비교', cmp, '이번 시즌')
          + sec('데려오려면', (money ? row('몸값', E(money)) : '') + (p.wageText ? row('주급', E(p.wageText)) : '') + (p.contract ? row('계약', E(D10(p.contract))) : '') + (d.market && d.market.transferBudget ? row('남은 이적료', E(d.market.transferBudget)) : '')),
        btns: go('scout', x.key, '영입 분석', true) + go('watch', x.key, on ? '관심 목록에 있음' : '관심 목록에 넣기'),
        nums: [['평점', rate(x.rating), tone(x.rating)], ours ? ['우리 주전', rate(ours.rating)] : null, gk ? null : ['골+도움', ga(x)], ['나이', x.age || '–']], who: H.lastName(x.name)
      };
    }

    // ---- 상대 팀 ----
    function team(d, name) {
      const t = table(d).filter(r => same(r.team, name))[0], me = table(d).filter(r => r.mine)[0], met = games(d).filter(m => same(m.opp, name));
      const nx = (d.next || []).filter(g => g && same(g.opp, name) && D10(g.date) >= day(d))[0], n = nx ? until(d, nx.date) : null;
      let odds = null; try { odds = nx && t ? H.matchOdds(H.strengths(d), H.myTeamName(d), nx.opp, nx.home) : null; } catch (e) { }
      let info = null; if (Y.mods.paper) { try { info = (Y.mods.paper.build(d, nx || { date: day(d), opp: t ? t.team : name, home: true, comp: '' }) || {}).oppInfo; } catch (e) { } } else need('paper');
      info = safeInfo(d, info);
      const men = ((info && info.men) || []).slice(0, 3);
      if (!t && !met.length && !nx) return { name: '다른 팀', say: '우리와 만난 적이 없는 다른 리그 팀이에요.', body: head(crest(d, name), name, []), btns: '', nums: [], who: name };
      const gap = t && me ? me.points - t.points : null;
      const say = n != null && n <= 14 ? (n ? n + '일 뒤 ' : '오늘 ') + (nx.home ? '홈' : '원정') + '에서 만나요.' + (odds ? ' 이길 확률은 ' + Math.round(odds.win * 100) + '%로 봐요.' : '')
        : gap != null ? '우리보다 승점이 ' + (gap ? Math.abs(gap) + '점 ' + (gap > 0 ? '적어요.' : '많아요.') : '같아요.') : '지금까지 ' + met.length + '번 만나 ' + wdl(met) + '예요.';
      return {
        name: '상대 팀', say,
        body: head(crest(d, t ? t.team : name), t ? t.team : name, [t ? (d.division || '리그') + ' ' + t.pos + '위' : nx ? nx.comp : '다른 리그'])
          + (t ? kpi([['승점', t.points], ['득 · 실', (t.gf == null ? '–' : t.gf) + ' · ' + (t.ga == null ? '–' : t.ga)], ['최근 5경기', '<span class="sd-f">' + String(t.form || '').slice(-5).split('').map(badge).join('') + '</span>']]) : '')
          + sec('지난 맞대결', met.slice(0, 3).map(m => '<div class="sd-g">' + badge(m.res) + '<span>' + (m.home ? '홈' : '원정') + ' <em>' + m.gf + '-' + m.ga + '</em></span><small>' + E(D10(m.date).slice(2).replace(/-/g, '.')) + '</small></div>').join(''), met.length ? wdl(met) : '')
          + sec('조심할 선수', men.map(m => row(E(cn(m.name)), rate(m.rating), tone(m.rating))).join(''), '지난 맞대결 평점')
          + sec('이 팀은', ((info && info.strong) || []).slice(0, 2).map(s => '<p class="sd-p"><b>강점</b>' + E(plain(s)) + '</p>').join('') + ((info && info.weak) || []).filter(s => !/최소 실점/.test(s) || !((info.strong || []).some(x => /최소 실점/.test(x)))).slice(0, 2).map(s => '<p class="sd-p"><b class="warn">약점</b>' + E(plain(s)) + '</p>').join('')),
        btns: (nx && n <= 14 ? go('nav', 'now', '경기 준비 보기', true) : '') + (met[0] && kept(d, met[0].date, met[0].opp) ? go('match', H.matchId(kept(d, met[0].date, met[0].opp)), '지난 맞대결', !(nx && n <= 14)) : ''),
        nums: [t ? ['순위', t.pos + '위'] : null, t ? ['승점', t.points] : null, met.length ? ['우리와', wdl(met).replace(/승 |무 /g, '-').replace('패', '')] : null, n != null ? ['경기', inDays(n)] : null], who: t ? t.team : name
      };
    }

    // ---- 포털 ----
    function todo(d, n) {
      if (!Y.sched || !Y.sched.check) { need('sched'); return []; }
      // The eleven comes from FM's tactics screen or the last kept match, and both can arrive after the first look.
      const x = H.xiNow(d), k = [d.version, d.gameDate, x.xiSrc, x.xiSrc === 'fm' ? x.lineup.map(p => p.name).join() : '', (H.mcStore(d).list || []).length].join('|');
      if (!ui.chk || ui.chkV !== k) {
        ui.chkV = k;
        try { ui.chk = H.hhRows(Y.sched.check(d), 12); } catch (e) { ui.chk = []; }
      }
      return n === 12 ? ui.chk : ui.chk.slice(0, n || 3);
    }
    function portal(d) {
      const g = nextGame(d), n = g ? until(d, g.date) : null, all = todo(d, 12), T = all.slice(0, 3), lg = games(d)[0], ago = lg ? until(d, lg.date) : null, s = d.status || {};
      let tip = ''; try { const x = H.coachDayTips(d)[0]; if (x) { tip = plain(x.text); if (tip.length > 84 && x.short) tip = plain(x.short); } } catch (e) { }
      return {
        name: '포털', say: E(tip) || (T.length ? '오늘 챙길 일이 ' + all.length + '개 있어요.' : '지금 급한 일은 없어요.'),
        body: (g ? '<div class="sd-n">' + (crest(d, g.opp) || '') + '<div><small>' + (n ? n + '일 뒤' : '오늘 경기') + '</small><b>' + E(cn(g.opp)) + '</b><span>' + [g.home == null ? '' : g.home ? '홈' : '원정', H.md(D10(g.date)), g.comp].filter(Boolean).map(E).join(' · ') + '</span></div></div>' : '')
          + sec('오늘 할 일', T.length ? T.map(r => '<p class="sd-p"><b class="' + (r.lv === 'bad' ? 'bad' : 'warn') + '">' + (r.lv === 'bad' ? '급함' : '확인') + '</b>' + '<span>' + E(plain(r.t)) + '</span>' + '</p>').join('') : '<p class="sd-p">급한 일이 없어요.</p>', all.length > 3 ? '그 밖에 ' + (all.length - 3) + '개' : '')
          + (lg && ago != null && ago <= 0 && ago >= -7 ? sec('지난 경기', '<div class="sd-g">' + badge(lg.res) + '<span>' + E(cn(lg.opp)) + ' <em>' + lg.gf + '-' + lg.ga + '</em></span><small>' + inDays(ago) + '</small></div>') : '')
          + (s.position ? sec('우리 순위', '<div class="sd-r"><span>' + E(d.division || '리그') + '</span><b>' + s.position + '위' + (s.points == null ? '' : ' · ' + s.points + '점') + '</b></div>') : ''),
        btns: go('paper', '', '오늘 신문', true) + go('nav', 'now', '홈'),
        nums: [g ? [cn(g.opp), n ? 'D-' + n : '오늘', 'warn'] : null, ['할 일', all.length + '개', all.some(r => r.lv === 'bad') ? 'bad' : ''], s.position ? ['순위', s.position + '위'] : null], who: ''
      };
    }

    // ---- 전술 ----
    function tactics(d) {
      const by = {}, L = (H.mcStore(d).list || []).filter(r => r && r.form && r.hs != null && !H.isFriendlyComp(r.comp) && (!r.season || r.season === d.season) && ours(d, r));
      L.forEach(r => { const mh = homeSide(d, r), u = +(mh ? r.hs : r.as) || 0, t = +(mh ? r.as : r.hs) || 0, o = by[r.form] = by[r.form] || { f: r.form, n: 0, w: 0, dr: 0, gf: 0, ga: 0 }; o.n++; o.gf += u; o.ga += t; if (u > t) o.w++; else if (u === t) o.dr++; });
      const R = Object.values(by).sort((a, b) => b.n - a.n).slice(0, 3), big = R.filter(o => o.n >= 5), best = big.slice().sort((a, b) => (b.w * 3 + b.dr) / b.n - (a.w * 3 + a.dr) / a.n)[0];
      // d.lineup is the season's most used eleven. Only FM's own tactics screen says what is picked now.
      const X = H.xiNow(d), fm = X.xiSrc === 'fm', shape = H.formNow(X), f0 = f => H.formLabel(f, null);
      const xi = (fm ? X.lineup : []).map(x => (d.squad || []).filter(p => String(p.id) === String(x.id) || same(p.name, x.name))[0]).filter(Boolean), tired = xi.filter(p => p.cond != null).sort((a, b) => a.cond - b.cond);
      const out = xi.filter(p => p.injured);
      return {
        name: '전술', say: out.length ? '선발에 다친 선수가 있어요. ' + out.slice(0, 2).map(p => last(p.name)).join(', ') + ' 자리를 바꿔 주세요.' : big.length > 1 ? E(best.f) + '일 때 경기당 승점이 ' + num((best.w * 3 + best.dr) / best.n, 2) + '점으로 가장 좋아요.' : L.length ? '전술을 견주려면 경기가 더 필요해요. 아직 판단은 일러요.' : '다음 경기부터 전술별 기록이 여기에 쌓여요.',
        body: head('', shape || '전술', [fm ? '지금 전술' : '이번 시즌 가장 자주 쓴 전술'])
          + sec('전술별 기록', R.map(o => '<div class="sd-t"><div class="sd-r"><span>' + E(o.f) + (fm && f0(o.f) === shape ? ' <u class="sd-now">지금</u>' : '') + '<small>' + o.n + '경기 · 득 ' + num(o.gf / o.n, 1) + ' · 실 ' + num(o.ga / o.n, 1) + '</small></span><b>' + (o.n >= 5 ? '승률 ' + Math.round(100 * o.w / o.n) + '%' : o.w + '승') + '</b></div>' + bar(o.w, o.n, '승률') + '</div>').join(''), '이번 시즌')
          + sec('선발 중 체력이 낮은 선수', tired.filter(p => p.cond < 90).slice(0, 3).map(p => row(E(cn(p.name)), Math.round(p.cond) + '%', p.cond < 75 ? 'bad' : 'warn')).join('')),
        btns: go('nav', 'tactic', '전술별 기록 전부', true),
        nums: [[fm ? '지금' : '자주 씀', E(shape || '–')]].concat(R.slice(0, 2).map(o => [E(o.f), o.w + '승 ' + o.dr + '무 ' + (o.n - o.w - o.dr) + '패'])), who: ''
      };
    }

    // ---- 선수단 ----
    function squad(d) {
      const S = (d.squad || []).filter(p => p && p.name && !p.loanedOut), hurt = S.filter(p => p.injured), when = p => ((d.injuries || []).filter(x => same(x.player, p.name))[0] || {}).duration || '부상';
      const fit = S.filter(p => !p.injured), tired = fit.filter(p => p.cond != null && p.cond < 80).sort((a, b) => a.cond - b.cond), best = S.filter(p => p.rating > 0 && p.apps >= 3).sort((a, b) => b.rating - a.rating);
      const left = p => p.contract && day(d) ? H.daysBetween(day(d), D10(p.contract)) : null, ending = S.filter(p => { const n = left(p); return n != null && n >= 0 && n <= 183; }).sort((a, b) => left(a) - left(b));
      const rows = (L, f) => L.slice(0, 3).map(f).join(''), more = L => L.length > 3 ? '그 밖에 ' + (L.length - 3) + '명' : '';
      return {
        name: '선수단', say: hurt.length ? '지금 ' + hurt.length + '명이 다쳐서 쉬고 있어요.' : tired.length ? '다친 선수는 없고, ' + tired.length + '명은 체력이 낮아요.' : '다친 선수 없이 모두 뛸 수 있어요.',
        body: head(crest(d, d.club), cn(d.club), [S.length + '명'])
          + kpi([['뛸 수 있음', fit.length + '명'], ['부상', hurt.length + '명', hurt.length ? 'bad' : ''], ['계약 반년 안', ending.length + '명', ending.length ? 'warn' : '']])
          + sec('다친 선수', rows(hurt, p => row(E(cn(p.name)), E(when(p)), 'bad')), more(hurt))
          + sec('체력이 낮은 선수', rows(tired, p => row(E(cn(p.name)), Math.round(p.cond) + '%', p.cond < 70 ? 'bad' : 'warn')), more(tired))
          + sec('평점이 높은 선수', rows(best, p => row(E(cn(p.name)), rate(p.rating), tone(p.rating))), '이번 시즌')
          + sec('곧 끝나는 계약', rows(ending, p => row(E(cn(p.name)), E(D10(p.contract).replace(/-/g, '.')), 'warn')), more(ending)),
        btns: go('nav', 'squad', '선수단 방 열기', true),
        nums: [['뛸 수 있음', fit.length + '명'], ['부상', hurt.length + '명', hurt.length ? 'bad' : ''], best[0] ? [last(best[0].name), rate(best[0].rating), tone(best[0].rating)] : null], who: ''
      };
    }

    // ---- 훈련 ----
    function training(d) {
      const T = d.training || {}, R = H.trPlayers(d), tip = H.trTips(d, R)[0], rated = R.filter(x => x.rating != null).sort((a, b) => b.rating - a.rating);
      const grown = R.map(x => ({ p: x.p, g: H.seasonGrowth(d, x.p) })).filter(x => x.g && x.g.sum > 0).sort((a, b) => b.g.sum - a.g.sum).slice(0, 3);
      return {
        name: '훈련', say: T.avg == null && !rated.length ? '이번 주 훈련 기록이 아직 없어요.' : tip ? E(plain(tip.text).length > 84 && tip.short ? plain(tip.short) : plain(tip.text)) : '이번 주 훈련은 순조로워요.',
        body: head('', '팀 훈련', [T.lastWeek ? '지난주 ' + T.lastWeek : '이번 주'])
          + kpi([['팀 평점', T.avg != null ? num(T.avg, 2) : '–', T.avg >= 7.5 ? 'ok' : T.avg > 0 && T.avg <= 6.5 ? 'bad' : ''], ['오른 선수', T.improving != null ? T.improving + '명' : '–', T.improving ? 'ok' : ''], ['내린 선수', T.regressing != null ? T.regressing + '명' : '–', T.regressing ? 'bad' : '']])
          + sec('훈련을 잘한 선수', rated.slice(0, 3).map(x => row(E(cn(x.p.name)), num(x.rating, 2), x.rating >= 7.5 ? 'ok' : '')).join(''))
          + sec('많이 자란 선수', grown.map(x => row(E(cn(x.p.name)), '+' + x.g.sum, 'ok', (x.g.ups || []).slice(0, 2).map(u => E(H.attrKo(u[0]))).join(' · '))).join(''), '이번 시즌'),
        btns: go('nav', 'training', '훈련 방 열기', true),
        nums: [['팀 평점', T.avg != null ? num(T.avg, 2) : '–'], ['오른 선수', T.improving != null ? T.improving + '명' : '–', 'ok'], ['내린 선수', T.regressing != null ? T.regressing + '명' : '–', T.regressing ? 'bad' : '']], who: ''
      };
    }

    // ---- 대회 순위 ----
    function comp(d, name) {
      const T = table(d), i = T.findIndex(r => r.mine), cup = name && !same(name, d.division) ? (d.cupRuns || []).filter(c => same(c.name, name))[0] : null;
      if (cup) { const nx = cup.next && cup.next.opp && until(d, cup.next.date) >= 0 ? cup.next : null; return { name: '대회', say: cup.status === 'alive' ? '아직 이 대회에 참가 중이에요.' + (cup.objective ? ' 구단 목표는 ' + E(cup.objective) + H.jos(cup.objective, '이에요', '예요').slice(cup.objective.length) + '.' : '') : '이 대회는 끝났어요.', body: head('', cup.name, [d.season]) + sec('다음 경기', nx && nx.opp ? row(E(cn(nx.opp)), E(inDays(until(d, nx.date))), '', [nx.home ? '홈' : '원정', nx.stage].filter(Boolean).map(E).join(' · ')) : '') + sec('지난 경기', (cup.games || []).slice(-4).map(g => '<div class="sd-g">' + badge(g.res) + '<span>' + E(cn(g.opp || '')) + ' <em>' + g.gf + '-' + g.ga + '</em></span><small>' + E(g.stage || '') + '</small></div>').join('')), btns: go('nav', 'comps', '대회 기록 보기', true), nums: [nx && nx.opp ? [cn(nx.opp), inDays(until(d, nx.date))] : null], who: cup.name }; }
      const other = name && !same(name, d.division); if (i < 0) return { name: '대회', say: '아직 순위가 없어요.', body: head('', name || d.division || '', []), btns: '', nums: [], who: '' };
      let f = null; try { f = (H.getSim(d) || []).filter(x => x.mine)[0]; } catch (e) { }
      const z = f ? Object.keys(f.zones).filter(k => f.zones[k] >= 0.005) : [], me = T[i], near = T[i - 1] || T[i + 1];
      const pick = [...new Set([0, i - 2, i - 1, i, i + 1, i + 2])].filter(k => k >= 0 && k < T.length).sort((a, b) => a - b);
      return {
        name: '대회 순위', say: near ? (i ? '한 계단 위 ' : '바로 아래 ') + E(H.jos(cn(near.team), '과', '와')) + ' 승점 ' + Math.abs(near.points - me.points) + '점 차이예요.' : '',
        body: head('', d.division || '리그', [me.pos + '위', me.played + '경기'].concat(other ? ['우리 리그로 보여 드려요'] : []))
          + sec('순위', '<div class="sd-tb">' + pick.map((k, j) => (j && k - pick[j - 1] > 1 ? '<u></u>' : '') + '<div class="' + (k === i ? 'me' : '') + '"><i>' + T[k].pos + '</i><span>' + E(cn(T[k].team)) + '</span><small>' + (T[k].gd > 0 ? '+' : '') + (T[k].gd == null ? '–' : T[k].gd) + '</small><b>' + T[k].points + '</b></div>').join('') + '</div>', T.some(r => r.gd != null) ? '득실 · 승점' : '승점')
          + sec('시즌 전망', f ? row('예상 순위', f.likely + '위', '', '예상 승점 ' + num(f.exp, 0) + '점') + z.map(k => row(E((H.zoneLabel(k) || k) + (k === 'playoff' ? ' 이상' : '')), f.zones[k] >= 0.995 ? '확실해요' : Math.round(f.zones[k] * 100) + '%', k === 'down' ? 'bad' : 'ok')).join('') : ''),
        btns: go('nav', 'predict', '시즌 전망 보기', true),
        nums: [['순위', me.pos + '위'], ['승점', me.points], f ? ['예상', f.likely + '위'] : null], who: ''
      };
    }

    // ---- 경기 하나 ----
    function match(d, v) {
      const opp = same(v.n, d.club) ? v.a : same(v.a, d.club) ? v.n : null; if (!opp) return null;
      const g = games(d).filter(m => same(m.opp, opp) && (!v.d || D10(m.date) === v.d))[0]; if (!g) return team(d, opp);
      const r = kept(d, g.date, g.opp), mh = r ? homeSide(d, r) : g.home;
      const x = r ? [H.mcSt(r, mh, 'ExpectedGoals'), H.mcSt(r, !mh, 'ExpectedGoals')] : [], sh = r ? [H.mcSt(r, mh, 'TotalShots'), H.mcSt(r, !mh, 'TotalShots')] : [];
      let rv = []; try { rv = r ? H.mcReview(d, r).map(plain) : []; } catch (e) { }
      const ev = ((r && r.ev) || []).filter(e => e.k === 'goal').sort((a, b) => (a.t || 0) - (b.t || 0)), men = r ? ((mh ? r.hMen : r.aMen) || []).filter(m => m.rating > 0).sort((a, b) => b.rating - a.rating).slice(0, 3) : [];
      return {
        name: '지난 경기', say: rv[1] ? E(rv[1].split(/(?<=[.])\s+/).slice(0, 2).join(' ')) : (g.home ? '홈' : '원정') + '에서 ' + g.gf + '-' + g.ga + H.jos({ W: '승리', D: '무승부', L: '패배' }[g.res], '이었어요', '였어요').replace(/^/, '로 ').replace('로 승리', ' 승리').replace('로 무승부', ' 무승부').replace('로 패배', ' 패배') + '.',
        body: head(crest(d, opp), cn(opp) + '전 ' + g.gf + '-' + g.ga + (RES[g.res] ? ' ' + RES[g.res] : ''), [g.home ? '홈' : '원정', H.md(D10(g.date)), g.comp])
          + (x[0] != null || sh[0] != null ? kpi([x[0] != null ? ['우리 xG', num(x[0], 2), x[0] > x[1] ? 'ok' : ''] : null, x[1] != null ? ['상대 xG', num(x[1], 2), x[1] > x[0] ? 'bad' : ''] : null, sh[0] != null ? ['슈팅', sh[0] + ' · ' + (sh[1] == null ? '–' : sh[1])] : null]) : '')
          + sec('골 순서', ev.slice(0, 6).map(e => '<div class="sd-g"><i class="sd-m">' + (e.t != null ? e.t + "'" : '') + '</i><span>' + E(cn(e.who || (e.home === mh ? d.club : opp))) + '</span><small class="' + (e.home === mh ? 'ok' : 'bad') + '">' + (e.home === mh ? '득점' : '실점') + '</small></div>').join(''))
          + sec('잘한 선수', men.map(m => row(E(cn(m.name)), num(m.rating, 1), tone(m.rating))).join(''), '평점'),
        btns: (r ? go('match', H.matchId(r), '경기 분석', true) : go('nav', 'matches', '경기 기록', true)),
        nums: [['결과', g.gf + '-' + g.ga, g.res === 'W' ? 'ok' : g.res === 'L' ? 'bad' : ''], x[0] != null ? ['xG', num(x[0], 1) + ' · ' + num(x[1], 1)] : null, sh[0] != null ? ['슈팅', sh[0] + ' · ' + sh[1]] : null], who: cn(opp)
      };
    }

    // ---- 스카우트 ----
    function scout(d) {
      const S = H.scStore(d), M = d.market || {}, by = {}; let pool = []; try { pool = H.scModel(d).all; } catch (e) { } pool.forEach(x => { by[x.key] = x; });
      const L = Object.keys(S.board).filter(k => !/^(done|drop)$/.test(S.board[k].st) && by[k] && !by[k].mine).map(k => ({ x: by[k], b: S.board[k] })).sort((a, b) => (b.b.pr || 0) - (a.b.pr || 0) || (b.x.rating || 0) - (a.x.rating || 0));
      return {
        name: '스카우트', say: L.length ? '관심 목록에 ' + L.length + '명이 있어요.' + (M.transferBudget ? ' 쓸 수 있는 이적료는 ' + E(M.transferBudget) + '예요.' : '') : '관심 목록이 비어 있어요. FM에서 선수를 열면 여기서 바로 넣을 수 있어요.',
        body: head('', '영입 후보', [])
          + kpi([M.transferBudget ? ['남은 이적료', E(M.transferBudget)] : null, M.wageLeft ? ['남은 주급', E(M.wageLeft)] : null])
          + sec('관심 목록', L.slice(0, 5).map(o => '<button type="button" class="sd-r" data-sd="scout" data-v="' + E(o.x.key) + '"><span>' + E(o.x.name) + '<small>' + [H.fm642(o.x.pos), o.x.age ? o.x.age + '세' : '', o.x.club].filter(Boolean).map(E).join(' · ') + '</small></span><b>' + E(o.x.raw.valueMin || o.x.raw.valueMax || rate(o.x.rating)) + '</b></button>').join(''), '눌러서 분석 보기'),
        btns: go('nav', 'scout', '스카우팅 방 열기', true),
        nums: [['후보', L.length + '명'], M.transferBudget ? ['이적료', E(M.transferBudget)] : null, M.wageLeft ? ['주급', E(M.wageLeft)] : null], who: ''
      };
    }

    // ---- 경기 중 ---- (the info board, the assistant and the chat stay over FM where they are; here only what they do not hold)
    function live(d) {
      const m = d.liveMatch.match, mh = H.mnMineHome(d, m), sc = H.spoilSc(m) || m, u = +(mh ? sc.hs : sc.as) || 0, t = +(mh ? sc.as : sc.hs) || 0, opp = mh ? m.away : m.home;
      const on = H.mcOnPitch((mh ? m.hMen : m.aMen) || []), tired = on.filter(p => p.cond != null).sort((a, b) => a.cond - b.cond).slice(0, 4), booked = on.filter(p => p.yellow && !p.red);
      const fin = !!m.done || /^FullTime$/i.test(String(m.period || '')), pk = /penalt|shoot/i.test(String(m.period || '')), end = u > t ? '승' : u < t ? '패' : pk ? '승부차기' : '무';
      const best = fin ? ((mh ? m.hMen : m.aMen) || []).filter(p => +p.rating > 0).sort((a, b) => b.rating - a.rating).slice(0, 4) : [];
      const near = fin ? [] : H.cdItems(d).filter(c => c.left > 0 && c.left <= 2 && (!c.n || on.some(p => same(p.name, c.n)))).slice(0, 3);
      return {
        name: fin ? '경기 끝' : '경기 중', say: fin ? '경기가 끝났어요.' + (best[0] ? ' ' + last(best[0].name) + '의 평점이 ' + num(+best[0].rating, 1) + '점으로 가장 높아요.' : '') : tired[0] && tired[0].cond <= 65 ? last(tired[0].name) + '의 체력이 ' + Math.round(tired[0].cond) + '%까지 내려갔어요. 교체를 생각해 보세요.' : booked.length ? '경고를 받은 선수가 ' + booked.length + '명 있어요.' : '크게 지친 선수는 아직 없어요.',
        body: head(crest(d, opp), u + '-' + t + ' ' + (fin ? end : u > t ? '리드' : u < t ? '뒤짐' : '동점'), [cn(opp) + '전', mh ? '홈' : '원정', !fin && H.mcMinute(m) != null ? H.mcMinute(m) + '분' : '', m.comp])
          + sec('평점이 높은 선수', best.map(p => row(E(cn(p.name)), num(+p.rating, 1))).join(''))
          + sec('지친 선수', (fin ? [] : tired).map(p => '<div class="sd-t">' + row(E(cn(p.name)), Math.round(p.cond) + '%', p.cond <= 65 ? 'bad' : p.cond <= 75 ? 'warn' : '') + bar(p.cond, 100, '체력') + '</div>').join(''), '체력')
          + sec('경고', (fin ? [] : booked).slice(0, 3).map(p => row(E(cn(p.name)), '1장', 'warn')).join(''))
          + sec('오늘 나올 수 있는 기록', near.map(c => row(E(plain(c.t)), c.left + c.u)).join('')),
        btns: '',
        nums: [['점수', u + '-' + t]].concat(fin ? best.slice(0, 3).map(p => [H.lastName(cn(p.name)), num(+p.rating, 1)]) : tired.slice(0, 3).map(p => [H.lastName(cn(p.name)), Math.round(p.cond) + '%', p.cond <= 65 ? 'bad' : p.cond <= 75 ? 'warn' : ''])), who: ''
      };
    }

    // ---- which panel ----
    const LIST = [['portal', '포털'], ['squad', '선수단'], ['tactics', '전술'], ['training', '훈련'], ['comp', '대회 순위'], ['match', '지난 경기'], ['scout', '스카우트']];
    const TAB = { 1: 'squad', 2: 'tactics', 3: 'scout', 4: 'training' };
    const pinFor = (c, d) => c.pin && c.pin.v && c.pin.career === d.career && c.pin.club === d.club;
    function pick(d) {
      if (H.matchOnNow()) return live(d);
      const c = H.sideCfg(), v = H.fm(), key = JSON.stringify(v || null);
      if (key !== ui.seen) { ui.seen = key; ui.hand = null; }
      const at = pinFor(c, d) ? c.pin.v : ui.hand || v || { k: 't', t: 0 }; ui.at = at;
      const hand = at.k === 'h' ? at.h : at.k === 't' ? TAB[at.t] || 'portal' : '';
      if (hand === 'squad') return squad(d); if (hand === 'tactics') return tactics(d); if (hand === 'training') return training(d); if (hand === 'scout') return scout(d); if (hand === 'comp') return comp(d, '');
      if (hand === 'match') { const g = games(d)[0]; return g && match(d, { n: d.club, a: g.opp, d: D10(g.date) }) || portal(d); }
      if (at.k === 'p' && same(at.n, d.manager) && !(d.squad || []).some(q => same(q.name, at.n))) return portal(d); // our own manager's page
      if (at.k === 'p') { const p = (d.squad || []).filter(q => at.id ? String(q.id) === String(at.id) : same(q.name, at.n))[0]; return p ? mine(d, p) : other(d, at); }
      if (at.k === 'c') { const own = same(at.n, d.club) || table(d).some(r => r.mine && same(r.team, at.n)); return own ? comp(d, '') : team(d, at.n); }
      if (at.k === 'l') return comp(d, at.n);
      if (at.k === 'm') return match(d, at) || portal(d);
      return portal(d);
    }

    // ---- drawing ----
    function settings() {
      const c = H.sideCfg(), seg = (key, opts) => '<div class="sd-seg">' + opts.map(o => '<button type="button" data-sd="set" data-v="' + key + ':' + o[0] + '" class="' + (c[key] === o[0] ? 'on' : '') + '" aria-pressed="' + (c[key] === o[0]) + '">' + o[1] + '</button>').join('') + '</div>';
      return '<div class="sd-set"><h4>창 자리</h4>' + seg('place', [['left', 'FM 왼쪽'], ['right', 'FM 오른쪽'], ['other', '다른 모니터']]) + '<h4>야고비를 켰을 때 먼저 뜰 창</h4>' + seg('start', [['main', '큰 창'], ['side', '옆 창']]) + '</div>';
    }
    function draw(d) {
      if (document.hidden) return;
      if (d && (ui.club !== d.club || ui.career !== d.career)) {
        ui.club = d.club; ui.career = d.career; ui.chk = ui.hand = ui.at = ui.watch = null; ui.paper = ui.menu = false;
      }
      const root = H.$('view-mini'); if (!root) return;
      css();
      if (!d || !d.club) { put(root, '<div class="sd full"><p class="sd-say">커리어를 불러오면 여기에 나와요.</p></div>', 'full'); return; }
      const c = H.sideCfg();
      if (ui.paper && H.matchOnNow()) ui.paper = false;
      if (ui.paper && Y.mods.sidepaper) { put(root, '<div class="sd paper">' + Y.mods.sidepaper(H, d, { todo: todo(d, 12), next: nextGame(d), games: games(d), until, table: table(d), kept, homeSide, safeInfo }) + '</div>', 'paper'); return; }
      if (c.size === 'fold') { const hot = !H.matchOnNow() && todo(d, 12).some(r => r.lv === 'bad'); put(root, '<button type="button" class="sd fold" data-sd="size" data-v="' + c.last + '" title="옆 창 펼치기" aria-label="옆 창 펼치기">' + (d.hasCrest ? '<img src="/img/crest" alt="" onerror="this.outerHTML=\'<b>Y</b>\'">' : '<b>Y</b>') + (hot ? '<i title="급한 일이 있어요"></i>' : '') + '</button>', 'fold'); return; }
      let P; try { P = pick(d); } catch (e) { try { window.console.error('Yagobi side', e); } catch (_) { } P = { name: '옆 창', say: '이 화면은 지금 그리지 못했어요. 다른 화면을 열면 다시 나와요.', body: '', btns: '', nums: [], who: '' }; }
      const pinned = !!(pinFor(c, d)) && !H.matchOnNow(), slim = c.size === 'slim';
      const top = '<header><button type="button" class="sd-ttl" data-sd="menu" aria-expanded="' + ui.menu + '"' + (slim ? '' : ' title="다른 화면 고르기"') + '><i class="' + (pinned || ui.hand ? 'off' : '') + '"></i>' + (slim ? '' : '<small>' + (pinned ? '고정' : ui.hand ? '고른 화면' : 'FM 따라가는 중') + '</small>') + '<b>' + E(P.name) + '</b></button><div>'
        + (slim ? '' : '<button type="button" data-sd="pin" aria-pressed="' + pinned + '" title="' + (pinned ? '고정 풀기' : '이 화면에 고정') + '">📌</button><button type="button" data-sd="opt" aria-pressed="' + ui.set + '" title="옆 창 설정">' + ICON.gear + '</button>')
        + '<button type="button" data-sd="size" data-v="' + (slim ? 'full' : 'slim') + '" aria-label="' + (slim ? '펼치기' : '좁게') + '"' + (slim ? '' : ' title="숫자만 좁게"') + '>' + ICON[slim ? 'wide' : 'slim'] + '</button><button type="button" data-sd="size" data-v="fold" aria-label="접기"' + (slim ? '' : ' title="단추 하나로 접기"') + '>' + ICON.fold + '</button></div></header>';
      const menu = ui.menu ? '<nav>' + LIST.map(l => '<button type="button" data-sd="hand" data-v="' + l[0] + '">' + l[1] + '</button>').join('') + '</nav>' : '';
      const body = slim ? (P.who ? '<p class="sd-w">' + E(P.who) + '</p>' : '') + '<div class="sd-ns">' + P.nums.filter(Boolean).map(n => '<div><small>' + n[0] + '</small><b' + (n[2] ? ' class="' + n[2] + '"' : '') + '>' + n[1] + '</b></div>').join('') + '</div>'
        : (ui.set ? settings() : '') + (P.say ? '<p class="sd-say">' + P.say + '</p>' : '') + P.body;
      put(root, '<div class="sd ' + c.size + '">' + top + menu + body + '<footer>' + (slim ? '' : P.btns) + go('main', '', slim ? '큰 창' : '큰 창 열기') + '</footer></div>', c.size);
    }
    function put(root, html, size) {
      document.body.classList.toggle('sd-folded', size === 'fold');
      if (html !== ui.html) {
        const f = document.activeElement, k = f && root.contains(f) && f.dataset.sd ? [f.dataset.sd, f.dataset.v] : null, y = window.scrollY;
        ui.html = html; root.innerHTML = html; if (ui.kind === size) window.scrollTo(0, y); else window.scrollTo(0, 0); ui.kind = size;
        if (k) { const b = [...root.querySelectorAll('[data-sd]')].filter(x => x.dataset.sd === k[0] && (x.dataset.v || '') === (k[1] || ''))[0]; if (b) b.focus({ preventScroll: true }); }
      }
      const el = root.firstElementChild; el.style.width = size === 'paper' ? '' : W[size] + 'px';
      const h = size === 'fold' ? W.fold : size === 'paper' ? 760 : Math.ceil(el.getBoundingClientRect().height), a = W[size] + ':' + h + ':' + H.sideCfg().place;
      if (h > 0 && a !== ui.ask) { ui.ask = a; H.sideAsk(W[size], h); }
    }
    function press(b) {
      const d = H.state.data, key = b.dataset.sd, v = b.dataset.v;
      if (key !== 'paper') ui.paper = false;
      if (key === 'menu') ui.menu = !ui.menu; else ui.menu = false;
      if (key === 'size') H.sideSet(v === 'fold' ? { size: 'fold', last: H.sideCfg().size === 'slim' ? 'slim' : 'full' } : { size: v, last: v });
      else if (key === 'opt') ui.set = !ui.set;
      else if (key === 'set') { const i = v.indexOf(':'); H.sideSet({ [v.slice(0, i)]: v.slice(i + 1) }); }
      else if (key === 'pin') { if (H.matchOnNow() || !ui.at) return; H.sideSet({ pin: pinFor(H.sideCfg(), d) ? null : { career: d.career, club: d.club, v: ui.at } }); }
      else if (key === 'hand') { H.sideSet({ pin: null }); ui.hand = { k: 'h', h: v }; }
      else if (key === 'main') { H.sideLeave(null); return; }
      else if (key === 'nav') { H.sideLeave({ attr: 'data-nav', val: v }); return; }
      else if (key === 'match') { H.sideLeave({ attr: 'data-mcsel', val: v }); return; }
      else if (key === 'scout') { H.sideLeave({ scout: v }); return; }
      else if (key === 'player') { const p = d.squad.filter(q => v === (q.id != null ? 'i' + q.id : 'n' + q.name))[0]; if (p) H.sideLeave({ player: { name: p.name, id: p.id } }); return; }
      else if (key === 'watch') {
        // If the other page moved this player, refresh rather than reverse its edit.
        const x = H.scModel(d).all.find(q => q.key === v && !q.mine), S = H.scStore(d), o = S.board[v];
        if (x && ui.watch?.key === v && ui.watch.st === o?.st && ui.club === d.club && ui.career === d.career) {
          if (o) { o.st = ui.watch.on ? 'drop' : 'watch'; o.t2 = d.gameDate; }
          else S.board[v] = { st: 'watch', pr: 0, name: x.name, t: d.gameDate, own: 1 };
          H.scSave(d, S);
        }
      }
      else if (key === 'paper') {
        if (ui.paper) return;
        ui.paper = true;
        if (!Y.mods.sidepaper) { H.loadMod('paper', loadPaper, cancelPaper); return; }
      }
      draw(d);
    }
    function cancelPaper() { ui.paper = false; }
    function loadPaper() { if (ui.paper) H.loadMod('sidepaper', () => { if (ui.paper) draw(H.state.data); }, cancelPaper); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && H.state.data) draw(H.state.data); });
    document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#view-mini [data-sd]'); if (b) press(b); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && (ui.paper || ui.menu || ui.set)) { ui.paper = ui.menu = ui.set = false; draw(H.state.data); } });

    function css() {
      if (document.getElementById('sd-css')) return;
      const s = document.createElement('style'); s.id = 'sd-css';
      s.textContent = 'body.mini.sidew{overflow-x:hidden}html:has(body.sidew){scrollbar-width:thin}.sd:is(.full,.slim) header{position:sticky;top:0;z-index:3;background:linear-gradient(var(--soft),var(--soft)),var(--panel)!important}body.sidew main{padding:0;max-width:none;margin:0}body.sidew .layout>:not(.content),body.sidew .content>:not(main),body.sidew main>:not(#view-mini){display:none!important}body.sidew #view-mini{display:block}body.sidew :is(#toasts,.co-toast,.celebrate,#pm-pill,#overlayRetry+*){display:none!important}'
        + '.sd{box-sizing:border-box;color:var(--ink);background:var(--panel);font-size:14px;line-height:1.45;font-variant-numeric:tabular-nums}.sd *{box-sizing:border-box}.sd.full{overflow-wrap:anywhere}@media(min-width:240px){.sd.full{max-width:100%}}'
        + '.sd button{font:inherit;color:inherit;cursor:pointer}.sd :focus-visible{outline:2px solid var(--acc);outline-offset:-2px}'
        + '.sd header{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:7px 6px 7px 10px;border-bottom:1px solid var(--line);background:var(--soft)}.sd header>div{display:flex;flex:none}'
        + '.sd header>div button{width:30px;height:30px;padding:0;border:0;border-radius:7px;background:none;color:var(--muted);font-size:14px;display:grid;place-items:center}.sd header button:hover{background:var(--line);color:var(--ink)}.sd header>div button[aria-pressed=true]{background:var(--acc);color:var(--on-acc,#14100a)}'
        + '.sd-ttl{display:flex;align-items:center;gap:7px;min-width:0;padding:4px 7px;border:0;border-radius:7px;background:none;text-align:left}.sd-ttl small{font-size:12.5px;color:var(--muted);white-space:nowrap}.sd-ttl b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sd-ttl b::after{content:" ▾";font-size:11px;color:var(--muted)}'
        + '.sd-ttl>i{flex:none;width:8px;height:8px;border-radius:50%;background:var(--ok,#3fbf7f)}.sd-ttl>i.off{background:var(--faint)}'
        + 'body.frameless .sd header{-webkit-app-region:drag;app-region:drag}body.frameless .sd header button{-webkit-app-region:no-drag;app-region:no-drag}'
        + '@media(min-width:240px) and (max-width:360px){.sd.full .sd-ttl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 6px}.sd.full .sd-ttl i{grid-row:span 2}.sd.full .sd-ttl small{font-size:12px}.sd.full .sd-k b{font-size:15px}.sd.full .sd-f{gap:1px}.sd.full .sd-f .sd-b{width:15px}.sd.full footer button{padding-inline:6px}}.sd nav{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:10px 12px;border-bottom:1px solid var(--line)}.sd.slim nav{grid-template-columns:1fr;padding:8px}.sd nav button,.sd-seg button{padding:7px 4px;border:1px solid var(--line);border-radius:8px;background:none;font-size:13px}.sd nav button:hover{border-color:var(--acc)}'
        + '.sd-set{padding:10px 14px 12px;border-bottom:1px solid var(--line)}.sd-set h4{margin:4px 0 6px;font-size:13px}.sd-seg{display:flex;gap:6px;margin-bottom:8px}.sd-seg button{flex:1}.sd-seg .on{border-color:var(--acc);background:var(--acc);color:var(--on-acc,#14100a);font-weight:700}'
        + '.sd-say{margin:12px 14px 0;padding:9px 12px;border-left:3px solid var(--acc);border-radius:0 9px 9px 0;background:var(--soft);font-size:14.5px;line-height:1.5}'
        + '.sd-who{display:flex;align-items:center;gap:11px;padding:12px 14px 0}.sd-who>:is(img,.face,span){width:46px;height:46px;flex:none;object-fit:contain}.sd-who>div{min-width:0}.sd-who b{display:block;font-size:19px;line-height:1.25;overflow-wrap:anywhere;white-space:normal}.sd-who div span{display:block;font-size:13px;color:var(--muted);overflow-wrap:anywhere}'
        + '.sd-k{display:flex;margin:12px 14px 0;border:1px solid var(--line);border-radius:10px}.sd-k>div{flex:1;padding:7px 4px;text-align:center;min-width:0}.sd-k>div+div{border-left:1px solid var(--line)}.sd-k small{display:block;font-size:12px;color:var(--muted)}.sd-k b{font-size:17px;white-space:nowrap}'
        + '.sd section{padding:12px 14px 0}.sd section h4{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 3px;font-size:13px;color:var(--ink)}.sd h4 small{font-size:12px;font-weight:400;color:var(--muted)}'
        + '.sd-r,.sd-g{display:flex;align-items:center;justify-content:space-between;gap:9px;min-height:31px;padding:3px 0;border-top:1px solid var(--line)}.sd-r>span{min-width:0;overflow:hidden;text-overflow:ellipsis}.sd-r small{display:block;font-size:12px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sd-r>b,.sd-g>b{flex:none;white-space:nowrap}.sd.full .sd-r>b{max-width:60%;white-space:normal;text-align:right}'
        + 'button.sd-r{width:100%;border:0;border-top:1px solid var(--line);background:none;text-align:left}button.sd-r:hover{background:var(--soft)}'
        + '.sd-g>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sd-g em{font-style:normal;font-weight:700}.sd-g small{flex:none;font-size:12.5px;color:var(--muted)}.sd-m{flex:none;width:30px;font-style:normal;color:var(--muted)}'
        + '.sd-b{flex:none;display:inline-block;width:21px;height:21px;border-radius:5px;font-style:normal;font-size:12px;line-height:21px;text-align:center;background:var(--soft);color:var(--ink);border:0}.sd-b.W{background:#1f7a4d;color:#fff}.sd-b.L{background:#a53a34;color:#fff}.sd-b.D{background:#6b6f78;color:#fff}.sd-f{display:inline-flex;gap:2px}.sd-f .sd-b{width:17px;height:19px;line-height:19px;font-size:11px}'
        + '.sd-t{padding-bottom:7px}.sd-bar{display:block;height:5px;border-radius:3px;background:var(--line);overflow:hidden;text-decoration:none}.sd-bar i{display:block;height:100%;background:var(--acc)}.sd-now{padding:1px 6px;border-radius:5px;background:var(--acc);color:var(--on-acc,#14100a);font-size:11.5px;font-weight:700;text-decoration:none}'
        + '.sd-c{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:3px 12px;align-items:center;padding-top:5px;border-top:1px solid var(--line);text-align:center}.sd-c i{font-style:normal;font-size:12.5px;color:var(--muted)}.sd-c>b:first-child,.sd-c>b:nth-child(3){font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
        + '.sd-p{display:flex;gap:8px;margin:0;padding:6px 0;border-top:1px solid var(--line);font-size:13.5px}.sd-p>b{flex:none;color:var(--ok,#3fbf7f)}'
        + '.sd-n{display:flex;align-items:center;gap:11px;margin:12px 14px 0;padding:10px 12px;border:1px solid var(--line);border-radius:10px}.sd-n img{width:42px;height:42px;flex:none;object-fit:contain}.sd-n>div{min-width:0}.sd-n small{display:block;font-weight:700;color:var(--acc);font-size:13px}.sd-n b{display:block;font-size:18px;line-height:1.25}.sd-n span{font-size:13px;color:var(--muted)}'
        + '.sd-tb>div{display:flex;align-items:center;gap:9px;padding:4px 6px;border-radius:6px}.sd-tb .me{background:var(--soft);font-weight:700;box-shadow:inset 3px 0 0 var(--acc)}.sd-tb i{width:20px;font-style:normal;text-align:right;color:var(--muted)}.sd-tb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sd-tb small{width:34px;text-align:right;color:var(--muted)}.sd-tb b{width:28px;text-align:right}.sd-tb u{display:block;height:0;margin:3px 6px;border-top:1px dashed var(--line)}'
        + '.sd footer{display:flex;flex-wrap:wrap;gap:7px;margin-top:14px;padding:11px 14px 13px;border-top:1px solid var(--line)}.sd footer button{flex:1 1 auto;padding:8px 10px;border:1px solid var(--line);border-radius:9px;background:none;font-size:13.5px;font-weight:600;white-space:nowrap}.sd footer button:hover{border-color:var(--acc)}.sd footer .main{border-color:var(--acc);background:var(--acc);color:var(--on-acc,#14100a);font-weight:800}.sd button:disabled{opacity:.6}'
        + '.sd .ok{color:var(--ok,#3fbf7f)}.sd .warn{color:var(--warn,#e8b23a)}.sd .bad{color:var(--bad,#ef6a5a)}html[data-theme="light"] .sd .ok,html[data-theme="light"] .sd-p>b{color:#14603a}html[data-theme="light"] .sd .warn{color:#8a4b00}html[data-theme="light"] .sd .bad{color:#b3261e}'
        + '.sd.slim header{padding:5px 3px 5px 4px}.sd.slim header>div button{width:24px}.sd.slim .sd-ttl{gap:5px;padding:4px 3px}.sd.slim .sd-ttl b{font-size:13px}.sd-w{margin:8px 10px 0;font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sd-ns{padding:4px 10px 0}.sd-ns>div{padding:6px 0}.sd-ns>div+div{border-top:1px solid var(--line)}.sd-ns small{display:block;font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sd-ns b{display:block;font-size:18px;line-height:1.3;overflow-wrap:anywhere}.sd.slim footer{margin-top:6px;padding:8px}'
        + '.sd.fold{position:relative;display:grid;place-items:center;height:60px;padding:0;border:1px solid var(--line)}.sd.fold img{width:38px;height:38px;object-fit:contain}.sd.fold b{font-size:24px}.sd.fold:hover{background:var(--soft)}.sd.fold i{position:absolute;right:6px;top:6px;width:11px;height:11px;border-radius:50%;background:var(--bad,#ef6a5a)}body.sd-folded{overflow:hidden}';
      document.head.appendChild(s);
    }
    return { draw, _: { pick, ui } };
  };

  // The native host navigates away from the main page. On its timeout only, read
  // the verified row without upgrading, migrating, writing, or attaching a listener.
  window.YG.mods.sidewin.readHistory = async function (key, checked) {
    const row = await new Promise((resolve, reject) => {
      const q = indexedDB.open('yagobi-park', 1);
      q.onupgradeneeded = () => q.transaction.abort();
      q.onerror = q.onblocked = () => reject(Error('history unavailable'));
      q.onsuccess = () => {
        const db = q.result;
        try {
          const tx = db.transaction('save', 'readonly'), r = tx.objectStore('save').get([1, key]);
          tx.oncomplete = () => resolve(r.result);
          tx.onabort = () => reject(tx.error);
        } catch (e) { reject(e); } finally { db.close(); }
      };
    });
    return { s: checked(row), v: false };
  };
})();
