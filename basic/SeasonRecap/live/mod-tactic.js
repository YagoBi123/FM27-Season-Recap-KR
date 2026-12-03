/* Yagobi — 🧠 전술 연구실: the 비서 helps the manager build or fix a tactic and finds the players who fit it.
   A tactic here is FM27's own shape: a formation, an in-possession and an out-of-possession role for every slot, and the
   team instructions in three groups (공 있을 때 / 전환 / 공 없을 때). Six style presets fill it in; every role can be changed.
   Players are matched with the visible attributes only (SC_ROLES weights, the same ones the scouting desk uses), from our
   squad, the scouting pool (shortlist, scouting centre, FM search, memory) and the academy. Hidden values are never read.
   Nothing is sent to FM: the tactic is a plan with a step-by-step guide to set it in FM's own tactics screen.
   With an AI connected, the 비서 also answers free text ("역습 위주로 투톱 짜 줘") with a whole tactic (piece family 'tactic');
   without one, the same box understands formations and style words on its own. Kept per career in careerKey 'tactic'. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var S = { tab: 'xi', sel: null, pend: null, open: {} };

  // ── FM's grid: rows from the goal up, lanes left to right ──
  var ROW_Y = { GK: 87, D: 72, DM: 58, M: 45, AM: 29, ST: 11 }, LANE_X = { L: 11, LC: 30, C: 50, RC: 70, R: 89 };
  // slot = row_lane; its kind decides the label, the role list and which players are natural there.
  function kindOf(row, lane, form) {
    var wide = lane === 'L' || lane === 'R';
    if (row === 'GK') return 'GK';
    if (row === 'D') return wide ? (/^5/.test(form) ? 'WB' : 'FB') : 'CB';
    if (row === 'DM') return wide ? 'WB' : 'DM';
    if (row === 'M') return wide ? 'WM' : 'CM';
    if (row === 'AM') return wide ? 'W' : 'AM';
    return 'ST';
  }
  var KIND = { // label, role group (SC_ROLES), natural player groups (first = best)
    GK: ['GK', 'GK', ['GK']], FB: ['B', 'FB', ['FB']], WB: ['WB', 'FB', ['FB', 'W']], CB: ['CB', 'CB', ['CB']], DM: ['DM', 'DM', ['DM', 'CM']],
    CM: ['CM', 'CM', ['CM', 'DM', 'AM']], WM: ['M', 'WM', ['W', 'FB']], W: ['W', 'W', ['W', 'AM']], AM: ['AM', 'AM', ['AM', 'CM']], ST: ['ST', 'ST', ['ST']]
  };
  var FORMS = {
    '4-2-3-1': 'GK_C D_L D_LC D_RC D_R DM_LC DM_RC AM_L AM_C AM_R ST_C',
    '4-3-3': 'GK_C D_L D_LC D_RC D_R DM_C M_LC M_RC AM_L AM_R ST_C',
    '4-4-2': 'GK_C D_L D_LC D_RC D_R M_L M_LC M_RC M_R ST_LC ST_RC',
    '4-1-4-1': 'GK_C D_L D_LC D_RC D_R DM_C M_L M_LC M_RC M_R ST_C',
    '4-4-1-1': 'GK_C D_L D_LC D_RC D_R M_L M_LC M_RC M_R AM_C ST_C',
    '4-2-2-2': 'GK_C D_L D_LC D_RC D_R DM_LC DM_RC AM_LC AM_RC ST_LC ST_RC',
    '4-3-1-2': 'GK_C D_L D_LC D_RC D_R DM_C M_LC M_RC AM_C ST_LC ST_RC',
    '3-4-3': 'GK_C D_LC D_C D_RC DM_L DM_R M_LC M_RC AM_L AM_R ST_C',
    '3-5-2': 'GK_C D_LC D_C D_RC DM_L DM_C DM_R M_LC M_RC ST_LC ST_RC',
    '5-3-2': 'GK_C D_L D_LC D_C D_RC D_R M_LC M_C M_RC ST_LC ST_RC',
    '5-4-1': 'GK_C D_L D_LC D_C D_RC D_R M_L M_LC M_RC M_R ST_C'
  };
  function slotsOf(form) {
    return (FORMS[form] || FORMS['4-2-3-1']).split(' ').map(function (s) {
      var p = s.split('_'), k = kindOf(p[0], p[1], form), side = p[1].charAt(0) === 'L' ? 'L' : p[1].charAt(0) === 'R' ? 'R' : 'C';
      var lab = KIND[k][0]; if (k === 'FB' || k === 'WB' || k === 'WM' || k === 'W') lab = side + lab; if (k === 'FB') lab = side + 'B';
      return { id: s, row: p[0], lane: p[1], k: k, side: side, lab: lab, x: LANE_X[p[1]], y: ROW_Y[p[0]] };
    });
  }

  // ── styles: roles by kind ([ip, oop]; a second pair for the right-hand / second man of a pair), instructions, what to check ──
  var STYLES = {
    press: { n: '압박 점유형', ic: '⚡', sum: '높게 서서 공을 뺏고, 짧게 풀어 크게 이겨요', mind: '긍정적', chips: ['중간 블록 + 압박', '역압박'],
      roles: { GK: ['n_bpgk', 'n_skp'], FB: [['n_awb', 'n_pfb'], ['n_ifb', 'n_fb']], WB: ['n_awb', 'n_pwb'], CB: [['n_bpcb', 'n_ccb'], ['n_nncb', 'n_scb']], DM: [['n_dlp', 'n_sdm'], ['n_b2b', 'n_pdm']],
        CM: [['n_chm', 'n_pcm'], ['n_b2b', 'n_wccm']], WM: ['n_wmip', 'n_twm'], W: [['n_if', 'n_twg'], ['n_wgip', 'n_wowg']], AM: ['n_amip', 'n_tam'], ST: [['n_cfip', 'n_tcf'], ['n_ss', 'n_cocf']] },
      ti: { ip: [['빌드업', '압박 뚫고 나가기'], ['패스 방식', '발밑 위주 · 약간 짧게'], ['템포', '약간 빠르게'], ['공격 폭', '넓게'], ['최종 3분의1', '침착하게'], ['크로스', '낮은 크로스 · 컷백'], ['중거리 슛', '줄이기']],
        tr: [['공 뺏겼을 때', '역압박 (즉시 압박)'], ['공 뺏었을 때', '역습'], ['골키퍼', '빠르게 · 수비수에게 짧게'], ['창의성', '보통']],
        oop: [['수비 형태', '중간 블록'], ['압박 시작선', '약간 높게'], ['수비 라인', '약간 높게'], ['압박 강도', '더 자주'], ['태클', '서서 막기'], ['상대 GK 짧은 패스', '막기']] },
      need: { all: ['WorkRate', 'Stamina', 'Teamwork', 'Acceleration', 'Aggression'] }, high: true },
    possess: { n: '점유 지배형', ic: '🎯', sum: '공을 오래 갖고 상대를 지치게 해요', mind: '균형', chips: ['중간→높은 압박', '발밑 패스'],
      roles: { GK: ['n_bpgk', 'n_skp'], FB: [['n_invfb', 'n_fb'], ['n_awb', 'n_pfb']], WB: ['n_plwb', 'n_wb'], CB: [['n_bpcb', 'n_ccb'], ['n_bpcb', 'n_scb']], DM: [['n_dlp', 'n_sdm'], ['n_mpm', 'n_dm']],
        CM: [['n_chm', 'n_pcm'], ['n_b2b', 'n_wccm']], WM: ['n_wcm', 'n_twm'], W: [['n_wgip', 'n_twg'], ['n_if', 'n_twg']], AM: ['n_ap', 'n_tam'], ST: [['n_f9', 'n_tcf'], ['n_cfip', 'n_cf']] },
      ti: { ip: [['빌드업', '압박 뚫고 나가기'], ['패스 방식', '짧게 · 발밑'], ['템포', '보통'], ['공격 폭', '넓게'], ['최종 3분의1', '더 침착하게'], ['크로스', '낮은 크로스 · 컷백'], ['중거리 슛', '줄이기']],
        tr: [['공 뺏겼을 때', '역압박'], ['공 뺏었을 때', '약팀전 정비 · 강팀전 역습'], ['골키퍼', '짧게 · 천천히'], ['창의성', '약간 자유롭게']],
        oop: [['수비 형태', '중간 블록 (약팀전 높은 압박)'], ['압박 시작선', '약간 높게'], ['수비 라인', '약간 높게'], ['압박 강도', '더 자주'], ['태클', '서서 막기'], ['크로스 막기', '적극적으로']] },
      need: { all: ['Passing', 'FirstTouch', 'Composure', 'Decisions', 'Technique'] }, high: true },
    counter: { n: '빠른 역습형', ic: '🏹', sum: '내려앉아 공을 뺏고, 빠른 발로 한 번에 찔러요', mind: '균형', chips: ['중간 블록', '직선 전환'],
      roles: { GK: ['n_lhk', 'n_gk'], FB: [['n_fbip', 'n_fb'], ['n_fbip', 'n_fb']], WB: ['n_wbip', 'n_wb'], CB: [['n_nncb', 'n_cb'], ['n_nncb', 'n_ccb']], DM: [['n_dmip', 'n_dm'], ['n_b2b', 'n_pdm']],
        CM: [['n_b2b', 'n_cm'], ['n_cmip', 'n_scm']], WM: ['n_wmip', 'n_wowm'], W: [['n_wf', 'n_wowg'], ['n_if', 'n_wowg']], AM: ['n_ss', 'n_coam'], ST: [['n_chf', 'n_socf'], ['n_pch', 'n_cocf']] },
      ti: { ip: [['빌드업', '직선적으로'], ['패스 방식', '더 직선적으로'], ['템포', '빠르게'], ['공격 폭', '약간 넓게'], ['최종 3분의1', '뒷공간 공략'], ['크로스', '섞어서'], ['중거리 슛', '보통']],
        tr: [['공 뺏겼을 때', '복귀'], ['공 뺏었을 때', '역습'], ['골키퍼', '빠르게 · 측면 공격수에게'], ['창의성', '보통']],
        oop: [['수비 형태', '중간 블록'], ['압박 시작선', '보통'], ['수비 라인', '약간 낮게'], ['압박 강도', '보통'], ['태클', '보통'], ['상대 GK 짧은 패스', '허용']] },
      need: { front: ['Pace', 'Acceleration', 'Dribbling', 'Finishing', 'Movement'], back: ['Positioning', 'Concentration', 'Marking'] } },
    direct: { n: '직선 타깃형', ic: '🎳', sum: '큰 공격수를 향해 빠르게 보내고 두 번째 공을 잡아요', mind: '긍정적', chips: ['긴 패스', '세컨드 볼'],
      roles: { GK: ['n_nngk', 'n_gk'], FB: [['n_fbip', 'n_hfb'], ['n_fbip', 'n_hfb']], WB: ['n_wbip', 'n_hwb'], CB: [['n_nncb', 'n_scb'], ['n_nncb', 'n_cb']], DM: [['n_dmip', 'n_dm'], ['n_b2b', 'n_pdm']],
        CM: [['n_b2b', 'n_pcm'], ['n_cmip', 'n_cm']], WM: ['n_wmip', 'n_wm'], W: [['n_wgip', 'n_wg'], ['n_wgip', 'n_wg']], AM: ['n_amip', 'n_am'], ST: [['n_tgf', 'n_cf'], ['n_pch', 'n_cocf']] },
      ti: { ip: [['빌드업', '길게 보내기'], ['패스 방식', '길게'], ['템포', '빠르게'], ['공격 폭', '보통'], ['최종 3분의1', '박스로 빨리'], ['크로스', '높은 크로스'], ['중거리 슛', '보통']],
        tr: [['공 뺏겼을 때', '역압박'], ['공 뺏었을 때', '전방으로 바로'], ['골키퍼', '타깃맨에게 길게'], ['창의성', '단순하게']],
        oop: [['수비 형태', '중간 블록'], ['압박 시작선', '보통'], ['수비 라인', '보통'], ['압박 강도', '더 자주'], ['태클', '적극적으로'], ['세컨드 볼', '앞으로 모이기']] },
      need: { st: ['Heading', 'JumpingReach', 'Strength', 'Bravery'], all: ['Strength', 'WorkRate', 'Aggression'] } },
    wide: { n: '측면 크로스형', ic: '🎯', sum: '양 측면에서 크로스를 쏟아 박스 안 타깃이 마무리해요', mind: '긍정적', chips: ['측면 과부하', '크로스'],
      roles: { GK: ['n_lhk', 'n_gk'], FB: [['n_awb', 'n_fb'], ['n_awb', 'n_fb']], WB: ['n_awb', 'n_wb'], CB: [['n_nncb', 'n_cb'], ['n_nncb', 'n_ccb']], DM: [['n_dlp', 'n_dm'], ['n_dmip', 'n_sdm']],
        CM: [['n_b2b', 'n_cm'], ['n_cmip', 'n_scm']], WM: ['n_wmip', 'n_wm'], W: [['n_wgip', 'n_wg'], ['n_wgip', 'n_wg']], AM: ['n_amip', 'n_am'], ST: [['n_tgf', 'n_cf'], ['n_pch', 'n_cocf']] },
      ti: { ip: [['빌드업', '보통'], ['패스 방식', '보통'], ['템포', '약간 빠르게'], ['공격 폭', '아주 넓게'], ['최종 3분의1', '측면 과부하'], ['크로스', '자주 · 높게'], ['중거리 슛', '보통']],
        tr: [['공 뺏겼을 때', '복귀'], ['공 뺏었을 때', '측면으로 빨리'], ['골키퍼', '풀백에게'], ['창의성', '보통']],
        oop: [['수비 형태', '중간 블록'], ['압박 시작선', '보통'], ['수비 라인', '보통'], ['압박 강도', '보통'], ['태클', '보통'], ['크로스 막기', '적극적으로']] },
      need: { wide: ['Crossing', 'Stamina', 'Pace'], st: ['Heading', 'JumpingReach', 'Finishing'] } },
    block: { n: '낮은 블록 버티기', ic: '🧱', sum: '박스 앞을 잠그고 한두 번의 역습으로 끝내요', mind: '조심스럽게', chips: ['낮은 블록', '역습'],
      roles: { GK: ['n_lhk', 'n_gk'], FB: [['n_fbip', 'n_hfb'], ['n_fbip', 'n_hfb']], WB: ['n_wbip', 'n_hwb'], CB: [['n_nncb', 'n_cb'], ['n_nncb', 'n_ccb']], DM: [['n_dmip', 'n_ddm'], ['n_dmip', 'n_sdm']],
        CM: [['n_cmip', 'n_scm'], ['n_b2b', 'n_cm']], WM: ['n_wmip', 'n_twm'], W: [['n_wf', 'n_twg'], ['n_wgip', 'n_twg']], AM: ['n_amip', 'n_tam'], ST: [['n_chf', 'n_cocf'], ['n_tgf', 'n_cocf']] },
      ti: { ip: [['빌드업', '직선적으로'], ['패스 방식', '약간 직선적으로'], ['템포', '보통'], ['공격 폭', '약간 좁게'], ['최종 3분의1', '박스로 빨리'], ['크로스', '섞어서'], ['중거리 슛', '보통']],
        tr: [['공 뺏겼을 때', '복귀'], ['공 뺏었을 때', '역습'], ['골키퍼', '천천히 · 시간 쓰기'], ['창의성', '단순하게']],
        oop: [['수비 형태', '낮은 블록'], ['압박 시작선', '낮게'], ['수비 라인', '낮게'], ['압박 강도', '덜 자주'], ['태클', '서서 막기'], ['수비 폭', '좁게']] },
      need: { back: ['Positioning', 'Concentration', 'Marking', 'Strength', 'Bravery', 'Heading'], front: ['Pace', 'Acceleration'] } }
  };
  var STYLE_ORDER = ['press', 'possess', 'counter', 'direct', 'wide', 'block'];
  var GROUPS_FRONT = ['W', 'AM', 'ST', 'WM'], GROUPS_BACK = ['CB', 'FB', 'WB', 'DM', 'GK'];

  // The roles a style gives every slot of a formation: pairs take the first and the second set in order, left to right.
  function styleRoles(form, st) {
    var sl = slotsOf(form), R = STYLES[st].roles, seen = {}, out = {};
    sl.forEach(function (s) {
      var r = R[s.k] || R.CM; var n = seen[s.k] = (seen[s.k] || 0) + 1;
      if (Array.isArray(r[0])) { var cnt = sl.filter(function (x) { return x.k === s.k; }).length; r = cnt === 1 ? r[0] : r[Math.min(n - 1, r.length - 1)]; }
      if (s.k === 'CB' && n === 3) r = R.CB[0];
      out[s.id] = { ip: r[0], oop: r[1] };
    });
    return out;
  }
  function newTactic(form, st, name) { return { form: form, st: st, name: name || (STYLES[st].n + ' ' + form), roles: styleRoles(form, st), t: Date.now() }; }
  // The manager's own two tactics (from his pictures): offered as ready-made starting points.
  function mineA() { var t = newTactic('4-2-3-1', 'press', '① 4-2-3-1 압박 점유형'); t.roles.D_L = { ip: 'n_awb', oop: 'n_pfb' }; t.roles.D_R = { ip: 'n_ifb', oop: 'n_fb' }; t.roles.D_LC = { ip: 'n_bpcb', oop: 'n_ccb' }; t.roles.D_RC = { ip: 'n_nncb', oop: 'n_scb' }; t.roles.DM_LC = { ip: 'n_dlp', oop: 'n_sdm' }; t.roles.DM_RC = { ip: 'n_b2b', oop: 'n_pdm' }; t.roles.AM_L = { ip: 'n_if', oop: 'n_twg' }; t.roles.AM_C = { ip: 'n_amip', oop: 'n_tam' }; t.roles.AM_R = { ip: 'n_wgip', oop: 'n_wowg' }; t.roles.ST_C = { ip: 'n_cfip', oop: 'n_tcf' }; t.roles.GK_C = { ip: 'n_bpgk', oop: 'n_skp' }; return t; }
  function mineB() { var t = newTactic('4-3-3', 'possess', '② 4-3-3 점유 지배형'); t.roles.D_L = { ip: 'n_invfb', oop: 'n_fb' }; t.roles.D_R = { ip: 'n_awb', oop: 'n_pfb' }; t.roles.DM_C = { ip: 'n_dlp', oop: 'n_sdm' }; t.roles.M_LC = { ip: 'n_chm', oop: 'n_pcm' }; t.roles.M_RC = { ip: 'n_b2b', oop: 'n_wccm' }; t.roles.AM_L = { ip: 'n_wgip', oop: 'n_twg' }; t.roles.AM_R = { ip: 'n_if', oop: 'n_twg' }; t.roles.ST_C = { ip: 'n_cfip', oop: 'n_tcf' }; return t; }

  // ── store ──
  function key(d) { return Y.careerKey(d, 'tactic'); }
  function load(d) {
    var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {};
    if (!s.cur || !FORMS[s.cur.form] || !STYLES[s.cur.st]) { var f = formOf(d); s.cur = f === '4-3-3' ? mineB() : f === '4-2-3-1' || !FORMS[f] ? mineA() : newTactic(f, 'press'); s.auto = 1; }
    s.saved = Array.isArray(s.saved) ? s.saved.slice(0, 3) : []; s.chat = Array.isArray(s.chat) ? s.chat.slice(-30) : [];
    return s;
  }
  function save(d, s) { s.chat = s.chat.slice(-30); Y.saveJson(key(d), s); }
  function formOf(d) { var m = String(d.formation || '').match(/\d(?:\s*-\s*\d){2,4}/); var f = m ? m[0].replace(/\s/g, '') : ''; if (FORMS[f]) return f; if (f === '4-3-3' || /^4-1-2-3|^4-3-3/.test(f)) return '4-3-3'; if (/^4-5-1/.test(f)) return '4-1-4-1'; if (/^3-4-2-1|^3-4-1-2/.test(f)) return '3-4-3'; if (/^5-2/.test(f)) return '5-3-2'; return f; }

  // ── players: our squad, the scouting pool and the academy, one shape ──
  function roleName(k, short) { var r = Y.SC_ROLES[k]; if (!r) return k || '–'; var n = r[0]; return short ? n.replace(/\s*\(공격 시\)/, '') : n; }
  function fitRole(pl, rk) {
    var r = Y.SC_ROLES[rk]; if (!r || !pl.attrs) return null;
    var acc = 0, tw = 0, ex = 0;
    [[r[3], 2], [r[4], 1]].forEach(function (x) { x[0].forEach(function (a) { ex += x[1]; var v = pl.attrs[a]; if (v == null) return; acc += v * x[1]; tw += x[1]; }); });
    if (!tw || tw / ex < 0.4) return null;
    return Math.max(0, Math.min(100, (acc / tw - 1) / 19 * 100));
  }
  function people(d) {
    if (S.ppl && S.ppl.d === d) return S.ppl;
    var M = Y.scModel(d), mine = (M.mine || []).filter(function (x) { return x.attrs; }), names = {};
    mine.forEach(function (x) { names[Y.cleanName(x.name)] = 1; x.from = 'sq'; });
    var pool = (M.list || []).filter(function (x) { return x.attrs; }).map(function (x) { x.from = 'pool'; return x; });
    var youth = (((d.youth || {}).players) || []).filter(function (p) { return p && p.name && p.all && Object.keys(p.all).length >= 16 && !names[Y.cleanName(p.name)]; }).map(function (p) {
      return { key: 'y' + (p.id != null ? p.id : Y.cleanName(p.name)), raw: p, mine: true, name: Y.cleanName(p.name), age: p.age, attrs: p.all, groups: [p.group || 'CM'], from: 'youth', minutes: p.mins || 0, rating: p.rating || null };
    });
    S.ppl = { d: d, mine: mine, pool: pool, youth: youth };
    return S.ppl;
  }
  // How well a player fits a slot with its two roles: in possession weighs a little more, out of position costs.
  function fitSlot(pl, s, r) {
    if ((s.k === 'GK') !== (pl.groups.indexOf('GK') >= 0)) return null;
    var a = fitRole(pl, r.ip), b = fitRole(pl, r.oop); if (a == null && b == null) return null;
    var f = a != null && b != null ? a * 0.6 + b * 0.4 : a != null ? a : b, nat = KIND[s.k][2], gi = -1;
    pl.groups.forEach(function (g) { var i = nat.indexOf(g); if (i >= 0 && (gi < 0 || i < gi)) gi = i; });
    var pen = gi === 0 ? 0 : gi > 0 ? 3 : 14;
    return { f: Math.max(0, f - pen), ip: a, oop: b, off: gi < 0, pen: pen };
  }
  function grade(f) { return f >= 78 ? 'S' : f >= 68 ? 'A' : f >= 58 ? 'B' : f >= 48 ? 'C' : 'D'; }
  function lv(f) { return f == null ? 'na' : f >= 70 ? 'hi' : f >= 58 ? 'ok' : f >= 48 ? 'mid' : 'lo'; }

  // The best eleven for the tactic from the squad (injured men last), the alternatives and who would make each slot better.
  function evaluate(d, t) {
    var P = people(d), sl = slotsOf(t.form), pairs = [];
    sl.forEach(function (s) { P.mine.forEach(function (pl) { var x = fitSlot(pl, s, t.roles[s.id]); if (x) pairs.push({ s: s, pl: pl, x: x, v: x.f - (pl.raw.injured ? 30 : 0) }); }); });
    pairs.sort(function (a, b) { return b.v - a.v; });
    var xi = {}, used = {};
    pairs.forEach(function (p) { if (xi[p.s.id] || used[p.pl.key]) return; xi[p.s.id] = p; used[p.pl.key] = 1; });
    var rows = sl.map(function (s) {
      var r = t.roles[s.id], cur = xi[s.id] || null, fl = cur ? cur.x.f : 0;
      var alt = pairs.filter(function (p) { return p.s === s && p !== cur; }).slice(0, 6).map(function (p) { return p; });
      alt = alt.filter(function (p, i) { return i < 2; });
      var ext = [];
      P.pool.concat(P.youth).forEach(function (pl) { var x = fitSlot(pl, s, r); if (x && !x.off && x.f >= fl + 4) ext.push({ pl: pl, x: x }); });
      ext.sort(function (a, b) { return b.x.f - a.x.f; });
      var ys = ext.filter(function (e) { return e.pl.from === 'youth'; }).slice(0, 1), ps = ext.filter(function (e) { return e.pl.from === 'pool'; }).slice(0, 2);
      return { s: s, r: r, cur: cur, alt: alt, ext: ps.concat(ys) };
    });
    var fs = rows.filter(function (x) { return x.cur; }).map(function (x) { return x.cur.x.f; }), team = fs.length ? fs.reduce(function (a, b) { return a + b; }, 0) / 11 : 0;
    var weak = rows.filter(function (x) { return !x.cur || x.cur.x.f < Math.max(50, team - 10); });
    return { rows: rows, team: team, weak: weak, xiUsed: used, P: P };
  }
  // How the eleven suits a style, from the attributes the style leans on (front, back, wide men, strikers, everyone).
  function styleFit(E, st) {
    var need = STYLES[st].need, parts = [];
    var avg = function (rows, attrs) { var s = 0, n = 0; rows.forEach(function (r) { if (!r.cur) return; attrs.forEach(function (a) { var v = r.cur.pl.attrs[a]; if (v != null) { s += v; n++; } }); }); return n ? s / n : null; };
    var out = E.rows.filter(function (r) { return r.s.k !== 'GK'; });
    var sets = { all: out, front: out.filter(function (r) { return GROUPS_FRONT.indexOf(r.s.k) >= 0; }), back: out.filter(function (r) { return GROUPS_BACK.indexOf(r.s.k) >= 0; }), st: out.filter(function (r) { return r.s.k === 'ST'; }), wide: out.filter(function (r) { return /FB|WB|WM|W/.test(r.s.k) && r.s.side !== 'C'; }) };
    Object.keys(need).forEach(function (k) { var v = avg(sets[k] && sets[k].length ? sets[k] : out, need[k]); if (v != null) parts.push(v); });
    if (!parts.length) return null;
    var v = parts.reduce(function (a, b) { return a + b; }, 0) / parts.length;
    return Math.max(0, Math.min(100, (v - 6) / 10 * 100));
  }
  // The 비서's checks: places where the plan and the players do not agree, with the number behind each.
  function checks(d, t, E) {
    var out = [], A = function (rows, attrs) { var s = 0, n = 0; rows.forEach(function (r) { if (!r.cur) return; attrs.forEach(function (a) { var v = r.cur.pl.attrs[a]; if (v != null) { s += v; n++; } }); }); return n ? s / n : null; };
    var R = E.rows, cb = R.filter(function (r) { return r.s.k === 'CB'; }), st = R.filter(function (r) { return r.s.k === 'ST'; }), wide = R.filter(function (r) { return /FB|WB|WM|W/.test(r.s.k) && r.s.side !== 'C'; }), mid = R.filter(function (r) { return /DM|CM|AM/.test(r.s.k); });
    var out11 = R.filter(function (r) { return r.s.k !== 'GK'; }), ST = STYLES[t.st];
    var spd = A(cb, ['Pace', 'Acceleration']);
    if (ST.high && spd != null) out.push(spd < 11.5 ? ['warn', '뒷공간 위험', '라인을 높게 서는데 센터백 평균 속도가 ' + spd.toFixed(1) + '예요. 수비 라인을 한 칸 내리거나, 한 명은 커버링 센터백으로 두는 게 안전해요.'] : ['good', '높은 라인 OK', '센터백 평균 속도 ' + spd.toFixed(1) + ' · 뒷공간을 맡겨도 돼요.']);
    var eng = A(out11, ['WorkRate', 'Stamina']);
    if ((t.st === 'press' || t.st === 'possess') && eng != null) out.push(eng < 12 ? ['warn', '압박 체력 부족', '활동량·체력 평균 ' + eng.toFixed(1) + '예요. 압박 강도를 "보통"으로 하거나 60분 전후 교체를 미리 정해 두세요.'] : ['good', '압박 엔진 충분', '활동량·체력 평균 ' + eng.toFixed(1) + '.']);
    var pas = A(mid.concat(cb), ['Passing', 'FirstTouch', 'Composure']);
    if ((t.st === 'possess' || t.st === 'press') && pas != null && pas < 12) out.push(['warn', '빌드업이 불안해요', '미드필더·센터백 패스·퍼스트 터치·침착성 평균 ' + pas.toFixed(1) + '. "압박 뚫고 나가기" 대신 "보통" 빌드업이 나아요.']);
    var air = A(st, ['Heading', 'JumpingReach', 'Strength']);
    if ((t.st === 'direct' || t.st === 'wide') && air != null) out.push(air < 12 ? ['warn', '박스 안 타깃이 약해요', '공격수 헤딩·점프·몸싸움 평균 ' + air.toFixed(1) + '. 높은 크로스보다 낮은 크로스·컷백이 나아요.'] : ['good', '공중볼 타깃 OK', '공격수 공중볼 평균 ' + air.toFixed(1) + '.']);
    var crs = A(wide, ['Crossing']);
    if (t.st === 'wide' && crs != null && crs < 12) out.push(['warn', '크로스가 약해요', '측면 선수 크로스 평균 ' + crs.toFixed(1) + '. 측면 보강 1순위예요.']);
    var fp = A(R.filter(function (r) { return GROUPS_FRONT.indexOf(r.s.k) >= 0; }), ['Pace', 'Acceleration']);
    if ((t.st === 'counter' || t.st === 'block') && fp != null) out.push(fp < 12.5 ? ['warn', '역습 속도가 느려요', '공격진 속도 평균 ' + fp.toFixed(1) + '. 공 뺏었을 때 "역습" 대신 "정비"가 나을 수 있어요.'] : ['good', '역습 속도 충분', '공격진 속도 평균 ' + fp.toFixed(1) + '.']);
    // Shape: two attacking full-backs with no one screening behind them.
    var att = R.filter(function (r) { return (r.s.k === 'FB' || r.s.k === 'WB') && /n_awb|n_wbip|n_plwb|n_ocb/.test(r.r.ip); }).length;
    var scr = R.some(function (r) { return /n_sdm|n_scm|n_ddm|n_hb|n_dm$|n_ifb|n_invfb|n_iwb/.test(r.r.oop + ' ' + r.r.ip); });
    if (att >= 2 && !scr) out.push(['warn', '양쪽 풀백이 다 올라가요', '뒤에 남는 사람이 센터백 둘뿐이에요. 한쪽을 인사이드 풀백으로 두거나 스크리닝 DM을 쓰세요.']);
    var off = R.filter(function (r) { return r.cur && r.cur.x.off; });
    if (off.length) out.push(['info', '원래 포지션이 아닌 선수', off.map(function (r) { return Y.lastName(r.cur.pl.name) + ' → ' + r.s.lab; }).join(', ') + ' · 개인 훈련에서 새 포지션 익히기를 걸어 두세요.']);
    var inj = R.filter(function (r) { return r.cur && r.cur.pl.raw.injured; });
    if (inj.length) out.push(['warn', '부상자가 들어가 있어요', inj.map(function (r) { return Y.lastName(r.cur.pl.name); }).join(', ') + ' · 이 자리에 맞는 다른 선수가 없어요.']);
    var best = R.filter(function (r) { return r.cur; }).sort(function (a, b) { return b.cur.x.f - a.cur.x.f; })[0];
    if (best) out.push(['good', '가장 잘 맞는 자리', Y.lastName(best.cur.pl.name) + ' · ' + best.s.lab + ' ' + roleName(best.r.ip, 1) + ' ' + Math.round(best.cur.x.f) + '점.']);
    return out;
  }
  // The 비서's pick for the squad: every style × formation, the eleven's fit and the style's fit together.
  function recommend(d) {
    if (S.rec && S.rec.d === d) return S.rec.list;
    var list = [];
    STYLE_ORDER.forEach(function (st) {
      Object.keys(FORMS).forEach(function (f) { var t = newTactic(f, st), E = evaluate(d, t), sf = styleFit(E, st); if (sf == null) return; list.push({ st: st, form: f, team: E.team, sf: sf, score: E.team * 0.6 + sf * 0.4, weak: E.weak.length }); });
    });
    list.sort(function (a, b) { return b.score - a.score; });
    S.rec = { d: d, list: list };
    return list;
  }

  // ── the 비서's words (no AI): what she says about the tactic in front of her ──
  function say(d, t, E) {
    var L = [], j = Y.jos || function (w, a, b) { return w + a; };
    var g = grade(E.team);
    L.push('감독님, ' + esc(t.name) + ' 기준으로 지금 스쿼드 적합도는 <b>' + Math.round(E.team) + '점 (' + g + ')</b>이에요.');
    if (E.weak.length) {
      var w = E.weak.slice(0, 2).map(function (r) { var e = r.ext[0]; return '<b>' + r.s.lab + '</b> ' + roleName(r.r.ip, 1) + ' — ' + (r.cur ? esc(Y.lastName(r.cur.pl.name)) + ' ' + Math.round(r.cur.x.f) + '점' : '맞는 선수 없음') + (e ? ', ' + (e.pl.from === 'youth' ? '🌱 ' : '🔭 ') + esc(Y.lastName(e.pl.name)) + '라면 <b>' + Math.round(e.x.f) + '점</b>' : ''); });
      L.push('약한 자리부터 볼게요. ' + w.join(' · ') + '.');
    } else L.push('약한 자리가 없어요. 이대로 써도 돼요. 👍');
    var rec = recommend(d)[0];
    if (rec && (rec.st !== t.st || rec.form !== t.form) && rec.score > E.team * 0.6 + (styleFit(E, t.st) || 0) * 0.4 + 3) L.push('우리 선수들 능력치로만 보면 <b>' + rec.form + ' ' + STYLES[rec.st].n + '</b>이 제일 잘 맞아요 (' + Math.round(rec.team) + '점). <button type="button" class="tl-link" data-tlrec="' + rec.form + '|' + rec.st + '">그걸로 바꿔 보기</button>');
    return L;
  }

  // ── free text: formations and style words (AI answers whole tactics when connected) ──
  var WORDS = [[/게겐|압박|프레싱|하이\s*프레스|전방\s*압박/, 'press'], [/점유|티키|빌드업|패스\s*축구|지배/, 'possess'], [/역습|카운터|빠른\s*전환|뒷공간/, 'counter'], [/롱볼|타깃|직선|다이렉트|킥\s*앤\s*러시|세컨드/, 'direct'], [/측면|크로스|윙\s*플레이|사이드/, 'wide'], [/수비적|잠그|버티|내려\s*앉|낮은\s*블록|버스|실점\s*줄/, 'block']];
  function parseText(q) {
    var o = {}, m = String(q).match(/[345]\s*-\s*\d(?:\s*-\s*\d){1,3}/);
    if (m) { var f = m[0].replace(/\s/g, ''); o.form = FORMS[f] ? f : f === '4-1-2-3' ? '4-3-3' : f === '4-5-1' ? '4-1-4-1' : f === '3-4-2-1' ? '3-4-3' : f === '5-2-3' || f === '5-2-1-2' ? '5-3-2' : null; }
    if (!o.form) { if (/쓰리백|3백|스리백/.test(q)) o.form = /투톱|2톱/.test(q) ? '3-5-2' : '3-4-3'; else if (/파이브백|5백/.test(q)) o.form = /원톱|1톱/.test(q) ? '5-4-1' : '5-3-2'; else if (/투톱|2톱/.test(q)) o.form = /다이아/.test(q) ? '4-3-1-2' : '4-4-2'; else if (/다이아/.test(q)) o.form = '4-3-1-2'; }
    WORDS.forEach(function (w) { if (!o.st && w[0].test(q)) o.st = w[1]; });
    if (/추천|맞는|알아서|어울리|골라|최고/.test(q)) o.rec = 1;
    return o;
  }
  function aiOn(d) { var A = Y.mods.ai; return !!(A && A.on && A.on(d)); }
  function aiAsk(d, s, q) {
    var A = Y.mods.ai, t = s.cur, E = evaluate(d, t), id = 'tactic.' + Date.now().toString(36);
    var rl = {}; Object.keys(Y.SC_ROLES).forEach(function (k) { var r = Y.SC_ROLES[k]; rl[k] = r[0] + '(' + r[2] + ':' + r[1].join('/') + ')'; });
    var squad = E.P.mine.slice(0, 30).map(function (pl) { var best = null; ['ip'].forEach(function () { Object.keys(Y.SC_ROLES).forEach(function (k) { var r = Y.SC_ROLES[k]; if (r[2] !== 'ip' || !pl.groups.some(function (g) { return r[1].indexOf(g) >= 0; })) return; var f = fitRole(pl, k); if (f != null && (!best || f > best.f)) best = { k: k, f: f }; }); }); return '- ' + pl.name + ' (' + pl.groups.join('/') + ', ' + (pl.age || '?') + '세' + (pl.raw.injured ? ', 부상' : '') + ') 최고 역할 ' + (best ? roleName(best.k) + ' ' + Math.round(best.f) : '-'); });
    var text = ['[지금 전술] ' + t.form + ' · ' + STYLES[t.st].n + ' · 적합도 ' + Math.round(E.team),
      slotsOf(t.form).map(function (sl) { var r = E.rows.filter(function (x) { return x.s.id === sl.id; })[0]; return '- ' + sl.id + ' (' + sl.lab + ') 공 있을 때 ' + t.roles[sl.id].ip + ' / 공 없을 때 ' + t.roles[sl.id].oop + (r && r.cur ? ' · ' + r.cur.pl.name + ' ' + Math.round(r.cur.x.f) : ''); }).join('\n'),
      '[포메이션과 자리 이름] ' + Object.keys(FORMS).map(function (f) { return f + ': ' + FORMS[f]; }).join(' | '),
      '[스타일] ' + STYLE_ORDER.map(function (k) { return k + '=' + STYLES[k].n; }).join(', '),
      '[역할 키 (이름(ip|oop:맞는 포지션))] ' + Object.keys(rl).map(function (k) { return k + '=' + rl[k]; }).join(', '),
      '[우리 선수단 (보이는 능력치로 본 최고 역할)]', squad.join('\n'),
      '[지난 대화]', s.chat.slice(-6).map(function (m) { return (m.w === 'me' ? '감독: ' : '비서: ') + String(m.t).replace(/<[^>]+>/g, ''); }).join('\n') || '(없음)',
      '[감독의 말]', q].join('\n');
    var task = '너는 감독의 전속 비서야. FM27 전술을 같이 짜고 있어. 감독의 말에 맞춰 전술을 새로 짜거나 [지금 전술]을 고쳐. 포메이션은 [포메이션과 자리 이름]에 있는 것만, 역할은 [역할 키]의 키만 써. 자리마다 공 있을 때(ip) 역할 하나와 공 없을 때(oop) 역할 하나를 줘(ip 칸엔 ip 역할, oop 칸엔 oop 역할). 선수단 능력치를 근거로 누가 어디 맞는지 짚고, 숨은 능력치나 지어낸 숫자는 쓰지 마. 짧고 다정한 존댓말.'
      + '\n출력은 아래 모양의 JSON 하나만. 키 이름은 그대로, 값은 한국어로.\n{ "text": "비서의 대답 2~4문장", "form": "포메이션", "style": "스타일 키", "name": "전술 이름 (짧게)", "roles": { "자리 이름(예: D_L)": ["ip 역할 키", "oop 역할 키"] }, "ti": { "ip": [["항목","값"]], "tr": [["항목","값"]], "oop": [["항목","값"]] }, "follow": ["이어서 물어볼 짧은 말 2~3개"] }';
    A.ask(d, id, task, text, '비서 전술');
    S.pend = id; s.pend = id; save(d, s);
  }
  function aiTake(d, s) {
    var A = Y.mods.ai, id = s.pend; if (!id || !A || !A.get) return false;
    var p = A.get(d, id); if (!p || !p.o) { if (A.chatState && !A.chatState(id) && Date.now() - parseInt(id.split('.')[1], 36) > 180000) { delete s.pend; s.chat.push({ w: 'co', t: '(답을 받지 못했어요. 다시 말해 주세요.)' }); save(d, s); return true; } return false; }
    var o = p.o, form = FORMS[o.form] ? o.form : s.cur.form, st = STYLES[o.style] ? o.style : s.cur.st, t = newTactic(form, st, String(o.name || '').slice(0, 30) || null);
    if (o.roles && typeof o.roles === 'object') slotsOf(form).forEach(function (sl) { var r = o.roles[sl.id]; if (Array.isArray(r)) { var ip = Y.SC_ROLES[r[0]] && Y.SC_ROLES[r[0]][2] === 'ip' ? r[0] : null, op = Y.SC_ROLES[r[1]] && Y.SC_ROLES[r[1]][2] === 'oop' ? r[1] : null; if (ip) t.roles[sl.id].ip = ip; if (op) t.roles[sl.id].oop = op; } });
    if (o.ti && typeof o.ti === 'object') { var ti = {}; ['ip', 'tr', 'oop'].forEach(function (k) { if (Array.isArray(o.ti[k])) ti[k] = o.ti[k].filter(function (x) { return Array.isArray(x) && x.length >= 2; }).slice(0, 8).map(function (x) { return [String(x[0]).slice(0, 20), String(x[1]).slice(0, 30)]; }); }); if (ti.ip || ti.tr || ti.oop) { var base = STYLES[st].ti; ['ip', 'tr', 'oop'].forEach(function (k) { var L2 = base[k].map(function (x) { return x.slice(); }); (ti[k] || []).forEach(function (x) { var hit = L2.filter(function (y) { return y[0] === x[0]; })[0]; if (hit) hit[1] = x[1]; else L2.push(x); }); ti[k] = L2.slice(0, 8); }); t.ti = ti; } }
    push(s, t); s.chat.push({ w: 'co', t: esc(String(o.text || '전술을 짰어요.')), ai: 1, follow: Array.isArray(o.follow) ? o.follow.slice(0, 3).map(String) : [] });
    delete s.pend; S.pend = null; save(d, s); return true;
  }
  function push(s, t) { s.prev = s.cur; s.cur = t; delete s.auto; }
  function talk(d, q) {
    q = String(q || '').trim(); if (!q) return;
    var s = load(d); s.chat.push({ w: 'me', t: esc(q) });
    if (aiOn(d) && !s.pend) { save(d, s); aiAsk(d, s, q); return; }
    var o = parseText(q), t = s.cur;
    if (o.rec && !o.form && !o.st) { var r = recommend(d)[0]; if (r) { push(s, newTactic(r.form, r.st)); s.chat.push({ w: 'co', t: '지금 스쿼드엔 <b>' + r.form + ' ' + STYLES[r.st].n + '</b>이 제일 잘 맞아요. 선수 적합도 ' + Math.round(r.team) + '점, 스타일 궁합 ' + Math.round(r.sf) + '점이에요.' }); } }
    else if (o.form || o.st) {
      var f = o.form || t.form, st = o.st || t.st;
      if (o.rec && !o.form) { var r2 = recommend(d).filter(function (x) { return x.st === st; })[0]; if (r2) f = r2.form; }
      if (o.rec && !o.st) { var r3 = recommend(d).filter(function (x) { return x.form === f; })[0]; if (r3) st = r3.st; }
      push(s, newTactic(f, st));
      var E = evaluate(d, s.cur);
      s.chat.push({ w: 'co', t: '<b>' + f + ' ' + STYLES[st].n + '</b>으로 짜 봤어요. ' + STYLES[st].sum + '. 적합도는 ' + Math.round(E.team) + '점이고, ' + (E.weak.length ? '약한 자리는 ' + E.weak.slice(0, 3).map(function (r) { return r.s.lab; }).join(', ') + '예요.' : '약한 자리는 없어요.') });
    } else s.chat.push({ w: 'co', t: '음… 포메이션(예: 4-4-2, 쓰리백)이나 스타일(압박, 점유, 역습, 롱볼, 측면, 수비적)로 말해 주시면 바로 짜 볼게요.' + (aiOn(d) ? '' : ' AI를 연결하면 아무 말로나 같이 짤 수 있어요.') });
    save(d, s); redraw();
  }

  // ── drawing ──
  function face(pl, cls) { try { return Y.scFace(pl, cls || 'face'); } catch (e) { return ''; } }
  function bar(f) { return '<i class="tl-bar ' + lv(f) + '"><u style="width:' + Math.round(Math.max(4, f || 0)) + '%"></u></i>'; }
  function srcB(pl) { return pl.from === 'youth' ? '<em class="tl-src y" title="아카데미">🌱</em>' : pl.from === 'pool' ? '<em class="tl-src p" title="스카우팅 풀">🔭</em>' : ''; }
  function pitch(t, E) {
    var arrows = '';
    var nodes = E.rows.map(function (r) {
      var c = r.cur, f = c ? c.x.f : null, s = r.s, on = S.sel === s.id;
      return '<button type="button" class="tl-node ' + lv(f) + (on ? ' sel' : '') + (c && c.x.off ? ' off' : '') + '" style="left:' + s.x + '%;top:' + s.y + '%" data-tlslot="' + s.id + '">'
        + '<span class="tl-dot">' + (c ? face(c.pl, 'face') : '') + '<b>' + esc(s.lab) + '</b></span>'
        + '<span class="tl-nm">' + (c ? esc(Y.lastName(c.pl.name)) + ' <i>' + Math.round(f) + '</i>' : '<i class="no">비어 있음</i>') + '</span>'
        + '<span class="tl-ip" title="공 있을 때 · ' + esc(roleName(r.r.ip)) + '">' + esc(roleName(r.r.ip, 1)) + '</span><span class="tl-oop" title="공 없을 때 · ' + esc(roleName(r.r.oop)) + '">' + esc(roleName(r.r.oop, 1)) + '</span></button>';
    }).join('');
    return '<div class="tl-pitch"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="2" y="1.5" width="96" height="97" class="ln"/><line x1="2" y1="50" x2="98" y2="50" class="ln"/><circle cx="50" cy="50" r="9" class="ln"/><rect x="24" y="1.5" width="52" height="15" class="ln"/><rect x="38" y="1.5" width="24" height="5.5" class="ln"/><rect x="24" y="83.5" width="52" height="15" class="ln"/><rect x="38" y="93" width="24" height="5.5" class="ln"/>' + arrows + '</svg>' + nodes
      + '<small class="tl-key">흰 글씨 = 공 있을 때 역할 · 회색 = 공 없을 때 · 숫자 = 적합도</small></div>';
  }
  function tiCards(t) {
    var ti = t.ti || STYLES[t.st].ti, H = [['ip', '공 있을 때', 'g'], ['tr', '전환', 'o'], ['oop', '공 없을 때', 'b']];
    return '<div class="tl-ti">' + H.map(function (h) { return '<div class="tl-tic"><h4><i class="' + h[2] + '"></i>' + h[1] + '</h4>' + (ti[h[0]] || STYLES[t.st].ti[h[0]]).map(function (x) { return '<div><span>' + esc(x[0]) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  function rowsTable(E) {
    return '<table class="tl-tab"><thead><tr><th>자리 · 역할</th><th>주전 (스쿼드 최고)</th><th>대안</th><th>더 잘 맞는 후보</th></tr></thead><tbody>' + E.rows.map(function (r) {
      var c = r.cur, f = c ? c.x.f : null;
      var who = c ? '<div class="tl-p" data-pid="' + esc(c.pl.raw.id != null ? c.pl.raw.id : '') + '">' + face(c.pl, 'face') + '<span><b>' + esc(c.pl.name) + (c.pl.raw.injured ? ' 🩹' : '') + (c.x.off ? ' <em class="tl-off">포지션 변경</em>' : '') + '</b><small>공 있을 때 ' + (c.x.ip != null ? Math.round(c.x.ip) : '–') + ' · 없을 때 ' + (c.x.oop != null ? Math.round(c.x.oop) : '–') + '</small></span><strong class="' + lv(f) + '">' + Math.round(f) + '</strong>' + bar(f) + '</div>' : '<p class="empty">맞는 선수가 없어요</p>';
      var alt = r.alt.map(function (p) { return '<span class="tl-mini" title="' + esc(p.pl.name) + '">' + face(p.pl, 'face') + esc(Y.lastName(p.pl.name)) + ' <b class="' + lv(p.x.f) + '">' + Math.round(p.x.f) + '</b></span>'; }).join('') || '<small class="tl-none">–</small>';
      var ext = r.ext.map(function (e) { return '<span class="tl-mini up" data-tlext="' + esc(e.pl.key) + '" title="' + esc(e.pl.name + ' · ' + (e.pl.club || (e.pl.from === 'youth' ? '아카데미' : '')) + (e.pl.age ? ' · ' + e.pl.age + '세' : '')) + '">' + srcB(e.pl) + face(e.pl, 'face') + esc(Y.lastName(e.pl.name)) + ' <b class="' + lv(e.x.f) + '">' + Math.round(e.x.f) + '</b><i>+' + Math.round(e.x.f - (f || 0)) + '</i></span>'; }).join('') || '<small class="tl-none">' + (f != null && f >= 68 ? '지금이 최선' : '후보 풀에 없음') + '</small>';
      return '<tr class="' + (S.sel === r.s.id ? 'sel' : '') + '" data-tlslot="' + r.s.id + '"><td><b class="tl-lab">' + esc(r.s.lab) + '</b><span class="tl-rl">' + esc(roleName(r.r.ip, 1)) + '<small>' + esc(roleName(r.r.oop, 1)) + '</small></span></td><td>' + who + '</td><td><div class="tl-minis">' + alt + '</div></td><td><div class="tl-minis">' + ext + '</div></td></tr>';
    }).join('') + '</tbody></table>';
  }
  // The role picker for the slot picked on the pitch: every role FM27 offers there, with our best man's fit for each.
  function picker(d, t, E) {
    var r = E.rows.filter(function (x) { return x.s.id === S.sel; })[0]; if (!r) return '';
    var grp = KIND[r.s.k][1], P = E.P.mine;
    var list = function (ph) {
      return Object.keys(Y.SC_ROLES).filter(function (k) { var x = Y.SC_ROLES[k]; return x[2] === ph && x[1].indexOf(grp) >= 0; }).map(function (k) {
        var best = null; P.forEach(function (pl) { var tr = {}; tr[ph] = k; tr[ph === 'ip' ? 'oop' : 'ip'] = r.r[ph === 'ip' ? 'oop' : 'ip']; var x = fitSlot(pl, r.s, tr); if (x && (!best || x.f > best.f)) best = { f: x.f, pl: pl }; });
        var on = r.r[ph] === k;
        return '<button type="button" class="tl-role' + (on ? ' on' : '') + '" data-tlrole="' + ph + '|' + k + '"><span>' + esc(roleName(k, 1)) + '</span>' + (best ? '<small>' + esc(Y.lastName(best.pl.name)) + '</small><b class="' + lv(best.f) + '">' + Math.round(best.f) + '</b>' : '<small>–</small>') + '</button>';
      }).join('');
    };
    return '<div class="card tl-pick"><h3>✏️ ' + esc(r.s.lab) + ' 역할 고르기<small>숫자 = 그 역할에 가장 잘 맞는 우리 선수의 적합도</small><button type="button" class="tl-x" data-tlsel="">✕</button></h3><div class="tl-pick-g"><div><h4>공 있을 때</h4>' + list('ip') + '</div><div><h4>공 없을 때</h4>' + list('oop') + '</div></div></div>';
  }
  function styleBars(d, t) {
    var rec = recommend(d), by = {};
    rec.forEach(function (x) { if (!by[x.st] || x.score > by[x.st].score) by[x.st] = x; });
    var top = rec[0];
    return '<div class="card tl-sty"><h3>🧭 우리 스쿼드와 스타일 궁합<small>6개 스타일 × 11개 포메이션을 모두 맞춰 본 결과</small></h3>' + STYLE_ORDER.map(function (k) {
      var x = by[k]; if (!x) return '';
      return '<button type="button" class="tl-strow' + (t.st === k && t.form === x.form ? ' on' : '') + (top && top === x ? ' best' : '') + '" data-tlrec="' + x.form + '|' + k + '"><span>' + STYLES[k].ic + ' <b>' + STYLES[k].n + '</b><small>' + x.form + '</small></span>' + bar(x.score) + '<strong class="' + lv(x.score) + '">' + Math.round(x.score) + '</strong>' + (top === x ? '<em>추천</em>' : '') + '</button>';
    }).join('') + '</div>';
  }
  function chatBox(d, s, E) {
    var ai = aiOn(d), lines = say(d, s.cur, E), busy = !!s.pend;
    var log = s.chat.slice(-8).map(function (m) { return '<div class="tl-msg ' + (m.w === 'me' ? 'me' : 'co') + '">' + (m.w === 'me' ? '' : (Y.coachAv ? Y.coachAv('sm') : '')) + '<p>' + m.t + (m.ai ? ' <span class="aip-tag">AI</span>' : '') + '</p></div>' + (m.follow && m.follow.length ? '<div class="tl-chips">' + m.follow.map(function (f) { return '<button type="button" data-tlsay="' + esc(f) + '">' + esc(f) + '</button>'; }).join('') + '</div>' : ''); }).join('');
    var st = ai && s.pend && Y.mods.ai.chatState ? Y.mods.ai.chatState(s.pend) : '';
    return '<div class="card tl-chat"><div class="tl-chat-h">' + (Y.coachAv ? Y.coachAv('') : '') + '<div><b>' + esc(Y.coachName ? Y.coachName() : '비서') + '</b><small>전술 같이 짜기' + (ai ? ' · AI 연결됨' : '') + '</small></div></div>'
      + '<div class="tl-msgs"><div class="tl-msg co now">' + (Y.coachAv ? Y.coachAv('sm') : '') + '<p>' + lines.join(' ') + '</p></div>' + log + (busy ? '<div class="tl-msg co"><p class="tl-typing">' + (st === 'queued' ? '다른 글 다음 차례로 기다리는 중…' : '전술 짜는 중…') + '<i></i><i></i><i></i></p></div>' : '') + '</div>'
      + '<div class="tl-chips">' + ['지금 스쿼드에 맞게 추천해 줘', '역습 위주로 투톱', '점유하면서 압박', '쓰리백으로 바꿔 줘', '수비적으로 잠그기'].map(function (q) { return '<button type="button" data-tlsay="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>'
      + '<form class="tl-in"><input type="text" maxlength="200" data-tlin="1" placeholder="' + (ai ? '예: 왼쪽은 윙백이 올라가고 오른쪽은 안으로 좁히는 4-2-3-1' : '예: 4-4-2 역습, 쓰리백 점유, 롱볼 타깃형') + '"' + (busy ? ' disabled' : '') + '><button type="submit" class="primary"' + (busy ? ' disabled' : '') + '>보내기</button></form></div>';
  }
  function guide(t, E) {
    var lines = ['FM 전술 화면에서 이렇게 맞추면 돼요 (' + t.name + ')', '1. 포메이션: ' + t.form, '2. 사고방식: ' + STYLES[t.st].mind];
    E.rows.forEach(function (r, i) { lines.push((i + 3) + '. ' + r.s.lab + ' · 공 있을 때 ' + roleName(r.r.ip, 1) + ' · 공 없을 때 ' + roleName(r.r.oop, 1) + (r.cur ? ' · ' + r.cur.pl.name : '')); });
    var ti = t.ti || STYLES[t.st].ti; [['ip', '공 있을 때'], ['tr', '전환'], ['oop', '공 없을 때']].forEach(function (h) { lines.push('[' + h[1] + '] ' + (ti[h[0]] || STYLES[t.st].ti[h[0]]).map(function (x) { return x[0] + ' ' + x[1]; }).join(' · ')); });
    return lines;
  }
  function html(d) {
    if (!d || !d.club) return '<div class="card"><p class="empty">세이브를 읽으면 전술 연구실이 열려요.</p></div>';
    var s = load(d);
    if (s.pend) { S.pend = s.pend; if (aiTake(d, s)) s = load(d); }
    var t = s.cur, E = evaluate(d, t), C = checks(d, t, E), sf = styleFit(E, t.st), ST = STYLES[t.st];
    var noAttr = !E.P.mine.length;
    var head = '<div class="card tl-head"><div class="tl-ttl"><span class="tl-kick">🧠 전술 연구실 · 비서와 같이</span><h2>' + esc(t.name) + '</h2><p>' + esc(ST.sum) + '</p></div>'
      + '<div class="tl-kpi"><div><span>팀 적합도</span><b class="' + lv(E.team) + '">' + Math.round(E.team) + '<em>' + grade(E.team) + '</em></b></div><div><span>스타일 궁합</span><b class="' + lv(sf) + '">' + (sf != null ? Math.round(sf) : '–') + '</b></div><div><span>약한 자리</span><b class="' + (E.weak.length ? 'lo' : 'hi') + '">' + E.weak.length + '</b></div><div><span>보강 후보</span><b>' + E.rows.reduce(function (n, r) { return n + r.ext.length; }, 0) + '</b></div></div>'
      + '<div class="tl-ctl"><div class="tl-forms">' + Object.keys(FORMS).map(function (f) { return '<button type="button" data-tlform="' + f + '" class="' + (t.form === f ? 'on' : '') + '">' + f + '</button>'; }).join('') + '</div>'
      + '<div class="tl-stys">' + STYLE_ORDER.map(function (k) { return '<button type="button" data-tlst="' + k + '" class="' + (t.st === k ? 'on' : '') + '">' + STYLES[k].ic + ' ' + STYLES[k].n + '</button>'; }).join('') + '<span class="tl-mind">사고방식 · ' + esc(ST.mind) + '</span>' + ST.chips.map(function (c) { return '<span class="tl-chip">' + esc(c) + '</span>'; }).join('') + '</div>'
      + '<div class="tl-slots"><small>내 전술</small><button type="button" data-tlpreset="a">① 4-2-3-1</button><button type="button" data-tlpreset="b">② 4-3-3</button>' + s.saved.map(function (x, i) { return '<button type="button" data-tlload="' + i + '" title="' + esc(x.name) + '">' + esc(x.name.length > 14 ? x.name.slice(0, 13) + '…' : x.name) + '</button>'; }).join('') + '<button type="button" class="ghost" data-tlsave="1">💾 저장</button>' + (s.prev ? '<button type="button" class="ghost" data-tlundo="1">↩ 되돌리기</button>' : '') + '<button type="button" class="ghost" data-tlguide="1">📋 FM에 옮기는 법</button></div></div></div>';
    if (noAttr) return head + '<div class="card"><p class="empty">선수 능력치를 아직 못 받았어요. FM에서 스쿼드 화면을 한 번 열면 채워져요.</p></div>';
    var chk = '<div class="card tl-chk"><h3>🔎 비서 체크<small>능력치(보이는 값)로 본 전술 궁합</small></h3>' + C.map(function (c) { return '<div class="tl-c ' + c[0] + '"><b>' + (c[0] === 'warn' ? '⚠️' : c[0] === 'good' ? '✅' : 'ℹ️') + ' ' + esc(c[1]) + '</b><span>' + esc(c[2]) + '</span></div>'; }).join('') + '</div>';
    var gd = S.guide ? '<div class="card tl-guide"><h3>📋 FM에 옮기는 법<small>야고비는 FM에 직접 보내지 않아요 · FM 전술 화면에서 순서대로 맞추세요</small><button type="button" class="ghost sm" data-tlcopy="1">복사</button><button type="button" class="tl-x" data-tlguide="0">✕</button></h3><ol>' + guide(t, E).slice(1).map(function (l) { return '<li>' + esc(l.replace(/^\d+\.\s*/, '')) + '</li>'; }).join('') + '</ol></div>' : '';
    return '<div class="tl-wrap">' + head + gd
      + '<div class="tl-main"><div class="tl-left">' + pitch(t, E) + tiCards(t) + '</div><div class="tl-right">' + chatBox(d, s, E) + (S.sel ? picker(d, t, E) : '') + chk + styleBars(d, t) + '</div></div>'
      + '<div class="card tl-rows"><h3>👥 자리별로 맞는 선수<small>🔭 스카우팅 풀 · 🌱 아카데미 · 숫자 = 역할 적합도 (공 있을 때 60% + 없을 때 40%) · 보이는 능력치만</small></h3>' + rowsTable(E) + '</div></div>';
  }
  function redraw() { var v = document.getElementById('view-tactic'), d = Y.state.data; if (!v || !d) return; var f = document.activeElement, val = f && f.hasAttribute && f.hasAttribute('data-tlin') ? f.value : null; v.innerHTML = html(d); v._yagobiHtml = null; if (val != null) { var i = v.querySelector('[data-tlin]'); if (i) { i.value = val; i.focus(); } } var m = v.querySelector('.tl-msgs'); if (m) m.scrollTop = m.scrollHeight; }

  // ── clicks ──
  document.addEventListener('click', function (e) {
    var v = document.getElementById('view-tactic'); if (!v || !v.contains(e.target)) return;
    var d = Y.state.data; if (!d) return; var s = load(d), b;
    if ((b = e.target.closest('[data-tlform]'))) { var f = b.getAttribute('data-tlform'); push(s, newTactic(f, s.cur.st)); S.sel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlst]'))) { push(s, newTactic(s.cur.form, b.getAttribute('data-tlst'))); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlrec]'))) { var p = b.getAttribute('data-tlrec').split('|'); push(s, newTactic(p[0], p[1])); S.sel = null; s.chat.push({ w: 'co', t: '<b>' + p[0] + ' ' + STYLES[p[1]].n + '</b>으로 바꿨어요.' }); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlpreset]'))) { push(s, b.getAttribute('data-tlpreset') === 'a' ? mineA() : mineB()); S.sel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlload]'))) { var x = s.saved[+b.getAttribute('data-tlload')]; if (x) { push(s, JSON.parse(JSON.stringify(x))); S.sel = null; save(d, s); redraw(); } return; }
    if (e.target.closest('[data-tlsave]')) { var c = JSON.parse(JSON.stringify(s.cur)); s.saved = s.saved.filter(function (y) { return y.name !== c.name; }); s.saved.unshift(c); s.saved = s.saved.slice(0, 3); save(d, s); Y.toast('💾', '전술을 저장했어요', c.name + ' · 최근 3개까지 남아요'); redraw(); return; }
    if (e.target.closest('[data-tlundo]')) { if (s.prev) { var t0 = s.cur; s.cur = s.prev; s.prev = t0; save(d, s); redraw(); } return; }
    if ((b = e.target.closest('[data-tlguide]'))) { S.guide = b.getAttribute('data-tlguide') !== '0'; redraw(); return; }
    if (e.target.closest('[data-tlcopy]')) { var txt = guide(s.cur, evaluate(d, s.cur)).join('\n'); try { navigator.clipboard.writeText(txt); Y.toast('📋', '복사했어요', 'FM 옆에 메모로 띄워 두고 따라 하세요'); } catch (er) { } return; }
    if ((b = e.target.closest('[data-tlrole]'))) { var q = b.getAttribute('data-tlrole').split('|'); if (S.sel && s.cur.roles[S.sel]) { s.prev = JSON.parse(JSON.stringify(s.cur)); s.cur.roles[S.sel][q[0]] = q[1]; if (!/ · 수정$/.test(s.cur.name)) s.cur.name += ' · 수정'; save(d, s); redraw(); } return; }
    if ((b = e.target.closest('[data-tlsel]'))) { S.sel = b.getAttribute('data-tlsel') || null; redraw(); return; }
    if ((b = e.target.closest('[data-tlsay]'))) { if (!s.pend) talk(d, b.getAttribute('data-tlsay')); else redraw(); return; }
    if ((b = e.target.closest('[data-tlext]'))) { var k = b.getAttribute('data-tlext'); try { if (k.charAt(0) === 'y') Y.go('youth'); else Y.scOpen(k); } catch (er) { } return; }
    if ((b = e.target.closest('[data-tlslot]')) && !e.target.closest('[data-pid]')) { var id = b.getAttribute('data-tlslot'); S.sel = S.sel === id ? null : id; redraw(); return; }
  });
  document.addEventListener('submit', function (e) { var f = e.target.closest && e.target.closest('.tl-in'); if (!f) return; e.preventDefault(); var i = f.querySelector('input'), d = Y.state.data; if (d && i && i.value.trim()) { var q = i.value; i.value = ''; talk(d, q); } });

  // ── styles (own sheet, so app.css stays untouched) ──
  (function () {
    if (document.getElementById('tl-css')) return; var c = document.createElement('style'); c.id = 'tl-css';
    c.textContent = [
      '.tl-wrap{display:grid;gap:14px}',
      '.tl-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 18px;align-items:center}',
      '.tl-kick{font-size:12px;font-weight:800;color:var(--acc);letter-spacing:.02em}.tl-ttl h2{margin:2px 0 2px;font-size:22px;letter-spacing:-.01em}.tl-ttl p{margin:0;color:var(--muted);font-size:13px}',
      '.tl-kpi{display:grid;grid-template-columns:repeat(4,minmax(82px,1fr));gap:8px}.tl-kpi div{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:7px 10px}.tl-kpi span{display:block;font-size:11.5px;color:var(--muted);font-weight:700}.tl-kpi b{font-size:22px;font-weight:900;font-variant-numeric:tabular-nums}.tl-kpi em{font-style:normal;font-size:12px;margin-left:4px;opacity:.8}',
      '.tl-ctl{grid-column:1/-1;display:grid;gap:8px}.tl-forms,.tl-stys,.tl-slots{display:flex;flex-wrap:wrap;gap:6px;align-items:center}',
      '.tl-ctl button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:4px 11px;font-size:12.5px;font-weight:700;color:var(--muted)}.tl-ctl button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.6);color:var(--ink)}.tl-ctl button:hover{color:var(--ink)}',
      '.tl-slots small{color:var(--faint);font-weight:800;margin-right:2px}.tl-mind,.tl-chip{font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;border:1px solid rgba(63,191,127,.45);color:#7fe0ad}.tl-chip{border-color:rgba(var(--acc-rgb),.45);color:var(--acc)}',
      '.tl-main{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(340px,.85fr);gap:14px;align-items:start}.tl-left,.tl-right{display:grid;gap:14px;min-width:0}',
      '.tl-pitch{position:relative;aspect-ratio:100/112;min-height:640px;border-radius:14px;background:repeating-linear-gradient(180deg,#17402c 0 9%,#1a4831 9% 18%);border:1px solid #24593f;overflow:hidden}',
      '.tl-pitch svg{position:absolute;inset:0;width:100%;height:100%}.tl-pitch .ln{fill:none;stroke:rgba(255,255,255,.22);stroke-width:.35;vector-effect:non-scaling-stroke}',
      '.tl-node{position:absolute;transform:translate(-50%,-34%);display:grid;justify-items:center;gap:1px;background:none;border:0;padding:0;width:19%;color:#fff;text-align:center}',
      '.tl-dot{position:relative;width:46px;height:46px;border-radius:50%;background:#e9eef5;border:3px solid #3fbf7f;display:grid;place-items:center;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
      '.tl-dot img.face,.tl-dot .initials{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;font-size:13px;display:grid;place-items:center;color:#24303f;font-weight:800}',
      '.tl-dot b{white-space:nowrap;position:absolute;bottom:-1px;left:50%;transform:translateX(-50%);font-size:9.5px;font-weight:900;background:rgba(10,16,24,.85);color:#fff;padding:0 5px;border-radius:6px;line-height:14px}',
      '.tl-node.hi .tl-dot{border-color:#3fbf7f}.tl-node.ok .tl-dot{border-color:#9bd35a}.tl-node.mid .tl-dot{border-color:#f0b23c}.tl-node.lo .tl-dot,.tl-node.na .tl-dot{border-color:#e5604f}.tl-node.sel .tl-dot{box-shadow:0 0 0 3px rgba(var(--acc-rgb),.9),0 2px 8px rgba(0,0,0,.35)}.tl-node.off .tl-dot{border-style:dashed}',
      '.tl-nm{font-size:12px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.7);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.tl-nm i{font-style:normal;font-size:11px;padding:0 4px;border-radius:5px;background:rgba(0,0,0,.45);margin-left:2px}.tl-nm i.no{color:#ffb4a8}',
      '.tl-ip,.tl-oop{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tl-ip{font-size:11.5px;font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.7)}.tl-oop{font-size:10.5px;color:#d8e1ec;background:rgba(10,16,24,.62);border-radius:6px;padding:0 6px}',
      '.tl-key{position:absolute;left:8px;top:6px;font-size:10.5px;color:#d8e1ec;background:rgba(10,16,24,.6);border-radius:6px;padding:1px 7px}',
      '.tl-ti{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.tl-tic{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tl-tic h4{margin:0 0 6px;font-size:13.5px;display:flex;align-items:center;gap:6px}.tl-tic h4 i{width:8px;height:8px;border-radius:50%}.tl-tic h4 i.g{background:#3fbf7f}.tl-tic h4 i.o{background:#f0b23c}.tl-tic h4 i.b{background:#5b9cf0}',
      '.tl-tic div{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-top:1px solid var(--hair)}.tl-tic div span{color:var(--muted)}.tl-tic div b{text-align:right}',
      '.tl-chat{display:grid;gap:8px}.tl-chat-h{display:flex;align-items:center;gap:10px}.tl-chat-h b{display:block;font-size:15px}.tl-chat-h small{color:var(--muted);font-size:12px}',
      '.tl-msgs{display:grid;gap:7px;max-height:300px;overflow:auto;padding-right:2px}.tl-msg{display:flex;gap:7px;align-items:flex-start}.tl-msg p{margin:0;padding:7px 11px;border-radius:12px;background:var(--soft);font-size:13px;line-height:1.55}.tl-msg.me{justify-content:flex-end}.tl-msg.me p{background:rgba(var(--acc-rgb),.18)}.tl-msg .co-av{flex:none;width:28px;height:28px}',
      '.tl-link{border:0;background:none;color:var(--acc);font-weight:800;padding:0;text-decoration:underline}',
      '.tl-chips{display:flex;flex-wrap:wrap;gap:5px}.tl-chips button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:3px 10px;font-size:12px;color:var(--muted)}.tl-chips button:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.5)}',
      '.tl-in{display:flex;gap:6px}.tl-in input{flex:1;min-width:0;background:var(--bg2);border:1px solid var(--line);border-radius:10px;color:var(--ink);padding:7px 10px;font:inherit;font-size:13px}',
      '.tl-typing i{display:inline-block;width:5px;height:5px;margin-left:3px;border-radius:50%;background:var(--muted);animation:pulse 1.2s infinite}',
      '.tl-chk{display:grid;gap:6px}.tl-c{display:grid;gap:1px;padding:6px 10px;border-radius:9px;border-left:3px solid var(--line);background:var(--soft)}.tl-c b{font-size:12.5px}.tl-c span{font-size:12px;color:var(--muted)}.tl-c.warn{border-color:var(--warn)}.tl-c.good{border-color:var(--ok)}.tl-c.info{border-color:#5b9cf0}',
      '.tl-sty{display:grid;gap:5px}.tl-strow{display:grid;grid-template-columns:150px 1fr 34px auto;gap:8px;align-items:center;border:1px solid transparent;background:none;border-radius:9px;padding:4px 6px;text-align:left}.tl-strow:hover,.tl-strow.on{background:var(--soft);border-color:var(--line)}.tl-strow span b{font-size:12.5px}.tl-strow span small{margin-left:5px;color:var(--faint);font-size:11px}.tl-strow strong{text-align:right;font-variant-numeric:tabular-nums}.tl-strow em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--on-acc);background:var(--acc);border-radius:6px;padding:0 6px}',
      '.tl-bar{display:block;height:6px;border-radius:4px;background:var(--hair);overflow:hidden}.tl-bar u{display:block;height:100%;border-radius:4px;background:var(--muted)}.tl-bar.hi u{background:#3fbf7f}.tl-bar.ok u{background:#9bd35a}.tl-bar.mid u{background:#f0b23c}.tl-bar.lo u{background:#e5604f}',
      'b.hi,strong.hi{color:#3fbf7f}b.ok,strong.ok{color:#9bd35a}b.mid,strong.mid{color:#f0b23c}b.lo,strong.lo{color:#e5604f}',
      '.tl-tab{width:100%;border-collapse:collapse;font-size:12.5px}.tl-tab th{text-align:left;color:var(--faint);font-size:11.5px;font-weight:800;padding:4px 8px;border-bottom:1px solid var(--line)}.tl-tab td{padding:5px 8px;border-bottom:1px solid var(--hair);vertical-align:middle}.tl-tab tr{cursor:pointer}.tl-tab tr:hover td,.tl-tab tr.sel td{background:var(--soft)}',
      '.tl-lab{display:inline-block;min-width:34px;font-size:11px;font-weight:900;text-align:center;border-radius:6px;background:var(--soft);border:1px solid var(--line);padding:1px 4px;margin-right:6px}.tl-rl{display:inline-grid;vertical-align:middle;font-weight:700}.tl-rl small{color:var(--faint);font-weight:600;font-size:11px}',
      '.tl-p{display:grid;grid-template-columns:30px minmax(0,1fr) 30px 60px;gap:8px;align-items:center}.tl-p img.face,.tl-p .initials,.tl-mini img.face,.tl-mini .initials{width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--soft);font-size:10px;display:inline-grid;place-items:center}.tl-p b{font-size:12.5px}.tl-p small{display:block;color:var(--faint);font-size:11px}.tl-p strong{font-size:16px;text-align:right;font-variant-numeric:tabular-nums}',
      '.tl-off{font-style:normal;font-size:10px;color:var(--warn);border:1px solid rgba(240,178,60,.5);border-radius:5px;padding:0 4px}',
      '.tl-minis{display:flex;flex-wrap:wrap;gap:4px}.tl-mini{display:inline-flex;align-items:center;gap:4px;background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:1px 8px 1px 1px;font-size:12px;white-space:nowrap}.tl-mini img.face,.tl-mini .initials{width:22px;height:22px}.tl-mini i{font-style:normal;font-size:10.5px;font-weight:900;color:#3fbf7f}.tl-mini.up{color:var(--ink);border-color:rgba(63,191,127,.45);cursor:pointer}.tl-src{font-style:normal;margin-left:4px}.tl-none{color:var(--faint)}',
      '.tl-pick h3,.tl-guide h3,.tl-chk h3,.tl-sty h3,.tl-rows h3{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.tl-x{margin-left:auto;border:0;background:none;color:var(--muted)}',
      '.tl-pick-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tl-pick h4{margin:0 0 5px;font-size:12px;color:var(--muted)}.tl-role{display:grid;grid-template-columns:minmax(0,1fr) auto 28px;gap:6px;align-items:center;width:100%;text-align:left;border:1px solid transparent;background:none;border-radius:8px;padding:3px 7px;font-size:12px}.tl-role small{color:var(--faint);font-size:11px}.tl-role b{text-align:right}.tl-role:hover{background:var(--soft)}.tl-role.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.5)}',
      '.tl-guide ol{margin:0;padding-left:20px;columns:2;column-gap:28px;font-size:12.5px}.tl-guide li{break-inside:avoid;padding:1px 0}',
      '@media (max-width:1380px){.tl-main{grid-template-columns:1fr}.tl-left{grid-template-columns:minmax(0,600px) minmax(0,1fr);align-items:start}.tl-left .tl-ti{grid-template-columns:1fr}}@media (max-width:900px){.tl-left{grid-template-columns:1fr}.tl-pitch{min-height:560px}}@media (max-width:1100px){.tl-head{grid-template-columns:1fr}.tl-guide ol{columns:1}}',
      '@media (max-width:640px){.tl-ti{grid-template-columns:1fr}.tl-kpi{grid-template-columns:repeat(2,1fr)}.tl-tab th:nth-child(3),.tl-tab td:nth-child(3){display:none}}'
    ].join('\n');
    document.head.appendChild(c);
  })();

  Y.mods.tactic = { html: html, evaluate: evaluate, recommend: recommend, parseText: parseText, FORMS: FORMS, STYLES: STYLES };
})();
