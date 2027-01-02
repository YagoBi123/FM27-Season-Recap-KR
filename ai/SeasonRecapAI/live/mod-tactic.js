/* Yagobi — 🧠 전술 연구실: the 비서 helps the manager build or fix a tactic and finds the players who fit it.
   A tactic here is FM27's own shape: a formation, an in-possession and an out-of-possession role for every slot, and the
   team instructions in three groups (공 있을 때 / 전환 / 공 없을 때). Six style presets fill it in; every role can be changed.
   Players are matched with the visible attributes only (SC_ROLES weights, the same ones the scouting desk uses), from our
   squad, the scouting pool (shortlist, scouting centre, FM search, memory) and the academy. Hidden values are never read.
   Nothing is sent to FM: the tactic is a plan with a step-by-step guide to set it in FM's own tactics screen.
   With an AI connected, the 비서 also answers free text ("역습 위주로 투톱 짜 줘") with a whole tactic (piece family 'tactic');
   without one, the same box understands formations and style words on its own. Kept per career in careerKey 'tactic'. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
var esc = Y.esc;
var S ={tab:'xi',sel:null,pend:null,open:{},fo:(function(){try{return JSON.parse(localStorage.getItem('yagobi.tl.fo')|| '{}')||{};}catch(e){return{};}})()};
function foSave(){try{localStorage.setItem('yagobi.tl.fo',JSON.stringify(S.fo));}catch(e){}}

  // ── FM's grid: rows from the goal up, lanes left to right ──
  var ROW_Y ={GK:87,D:72,DM:58,M:45,AM: 29, ST: 11 }, LANE_X = { L: 11, LC: 30, C: 50, RC: 70, R: 89 };
  // form-one-v1: FM's columns, a pair with nobody between them stands at 36 · 64; a wing-back is a little behind the holders of his row
  function laneX(p, L) { return p.lane.length === 2 && L && !L.some(function (q) { return q && q.row === p.row && q.lane === 'C'; }) ? p.lane === 'LC' ? 36 : 64 : LANE_X[p.lane]; }
  function rowY(p, L) { return ROW_Y[p.row] + (p.row === 'DM' && /^[LR]$/.test(p.lane) && L && L.some(function (q) { return q && q.row === 'DM' && !/^[LR]$/.test(q.lane); }) ? 3 : 0); }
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
  var FMF = {};   // my-tac-v1: a tactic read from FM keeps FM's own spots (DCL · WBR · AMC …) as its slot set, keyed 'N-N-N·FM·ids'
  function slotsOf(form) {
    return (FMF[form] || FORMS[form] || FORMS['4-2-3-1']).split(' ').map(function (s, i, all) {
      var p = s.split('_'), L = all.map(function (z) { z = z.split('_'); return { row: z[0], lane: z[1] }; }), at = { row: p[0], lane: p[1] }, k = kindOf(p[0], p[1], form), side = p[1].charAt(0) === 'L' ? 'L' : p[1].charAt(0) === 'R' ? 'R' : 'C';
      var lab = KIND[k][0]; if (k === 'FB' || k === 'WB' || k === 'WM' || k === 'W') lab = side + lab; if (k === 'FB') lab = side + 'B';
      return { id: s, row: p[0], lane: p[1], k: k, side: side, lab: lab, x: laneX(at, L), y: rowY(at, L) };
    });
  }

  // ── styles: roles by kind ([ip, oop]; a second pair for the right-hand / second man of a pair), instructions, what to check ──
  var STYLES = {
    press: { n: '압박 점유형', ic: '⚡', sum: '높게 서서 공을 뺏고, 짧게 풀어 크게 이겨요', mind: '지배형', chips: ['중간 블록 + 압박', '역압박'],
      roles: { GK: ['n_bpgk', 'n_skp'], FB: [['n_awb', 'n_pfb'], ['n_ifb', 'n_fb']], WB: ['n_awb', 'n_pwb'], CB: [['n_bpcb', 'n_ccb'], ['n_nncb', 'n_scb']], DM: [['n_dlp', 'n_sdm'], ['n_b2b', 'n_pdm']],
        CM: [['n_chm', 'n_pcm'], ['n_b2b', 'n_wccm']], WM: ['n_wmip', 'n_twm'], W: [['n_if', 'n_twg'], ['n_wgip', 'n_wowg']], AM: ['n_amip', 'n_tam'], ST: [['n_cfip', 'n_tcf'], ['n_ss', 'n_cocf']] },
      ti: { ip: [['빌드업', '압박 뚫고 나가기'], ['패스 방식', '발밑 위주 · 약간 짧게'], ['템포', '약간 빠르게'], ['공격 폭', '넓게'], ['최종 3분의1', '침착하게'], ['크로스', '낮은 크로스 · 컷백'], ['중거리 슛', '자제']],
        tr: [['수비 전환', '역압박 (즉시 압박)'], ['공격 전환', '역습'], ['골키퍼', '빠르게 · 수비수에게 짧게'], ['창조성', '보통']],
        oop: [['수비 형태', '중간 블록'], ['압박 기준선', '약간 높게'], ['수비 라인', '약간 높게'], ['압박 강도', '더 자주'], ['태클', '서서 막기'], ['골키퍼 짧은 볼 배급', '막기']] },
      need: { all: ['WorkRate', 'Stamina', 'Teamwork', 'Acceleration', 'Aggression'] }, high: true },
    possess: { n: '점유 지배형', ic: '🎯', sum: '공을 오래 갖고 상대를 지치게 해요', mind: '일반형', chips: ['중간→높은 압박', '발밑 패스'],
      roles: { GK: ['n_bpgk', 'n_skp'], FB: [['n_invfb', 'n_fb'], ['n_awb', 'n_pfb']], WB: ['n_plwb', 'n_wb'], CB: [['n_bpcb', 'n_ccb'], ['n_bpcb', 'n_scb']], DM: [['n_dlp', 'n_sdm'], ['n_mpm', 'n_dm']],
        CM: [['n_chm', 'n_pcm'], ['n_b2b', 'n_wccm']], WM: ['n_wcm', 'n_twm'], W: [['n_wgip', 'n_twg'], ['n_if', 'n_twg']], AM: ['n_ap', 'n_tam'], ST: [['n_f9', 'n_tcf'], ['n_cfip', 'n_cf']] },
      ti: { ip: [['빌드업', '압박 뚫고 나가기'], ['패스 방식', '짧게 · 발밑'], ['템포', '보통'], ['공격 폭', '넓게'], ['최종 3분의1', '더 침착하게'], ['크로스', '낮은 크로스 · 컷백'], ['중거리 슛', '자제']],
        tr: [['수비 전환', '역압박'], ['공격 전환', '약팀전 정비 · 강팀전 역습'], ['골키퍼', '짧게 · 천천히'], ['창조성', '약간 자유롭게']],
        oop: [['수비 형태', '중간 블록 (약팀전 높은 압박)'], ['압박 기준선', '약간 높게'], ['수비 라인', '약간 높게'], ['압박 강도', '더 자주'], ['태클', '서서 막기'], ['크로스 막기', '적극적으로']] },
      need: { all: ['Passing', 'FirstTouch', 'Composure', 'Decisions', 'Technique'] }, high: true },
    counter: { n: '빠른 역습형', ic: '🏹', sum: '내려앉아 공을 뺏고, 빠른 발로 한 번에 찔러요', mind: '일반형', chips: ['중간 블록', '직선 전환'],
      roles: { GK: ['n_lhk', 'n_gk'], FB: [['n_fbip', 'n_fb'], ['n_fbip', 'n_fb']], WB: ['n_wbip', 'n_wb'], CB: [['n_nncb', 'n_cb'], ['n_nncb', 'n_ccb']], DM: [['n_dmip', 'n_dm'], ['n_b2b', 'n_pdm']],
        CM: [['n_b2b', 'n_cm'], ['n_cmip', 'n_scm']], WM: ['n_wmip', 'n_wowm'], W: [['n_wf', 'n_wowg'], ['n_if', 'n_wowg']], AM: ['n_ss', 'n_coam'], ST: [['n_chf', 'n_socf'], ['n_pch', 'n_cocf']] },
      ti: { ip: [['빌드업', '직선적으로'], ['패스 방식', '더 직선적으로'], ['템포', '빠르게'], ['공격 폭', '약간 넓게'], ['최종 3분의1', '뒷공간 공략'], ['크로스', '섞어서'], ['중거리 슛', '보통']],
        tr: [['수비 전환', '복귀'], ['공격 전환', '역습'], ['골키퍼', '빠르게 · 측면 공격수에게'], ['창조성', '보통']],
        oop: [['수비 형태', '중간 블록'], ['압박 기준선', '보통'], ['수비 라인', '약간 낮게'], ['압박 강도', '보통'], ['태클', '보통'], ['골키퍼 짧은 볼 배급', '허용']] },
      need: { front: ['Pace', 'Acceleration', 'Dribbling', 'Finishing', 'Movement'], back: ['Positioning', 'Concentration', 'Marking'] } },
    direct: { n: '직선 타깃형', ic: '🎳', sum: '큰 공격수를 향해 빠르게 보내고 두 번째 공을 잡아요', mind: '지배형', chips: ['긴 패스', '세컨드 볼'],
      roles: { GK: ['n_nngk', 'n_gk'], FB: [['n_fbip', 'n_hfb'], ['n_fbip', 'n_hfb']], WB: ['n_wbip', 'n_hwb'], CB: [['n_nncb', 'n_scb'], ['n_nncb', 'n_cb']], DM: [['n_dmip', 'n_dm'], ['n_b2b', 'n_pdm']],
        CM: [['n_b2b', 'n_pcm'], ['n_cmip', 'n_cm']], WM: ['n_wmip', 'n_wm'], W: [['n_wgip', 'n_wg'], ['n_wgip', 'n_wg']], AM: ['n_amip', 'n_am'], ST: [['n_tgf', 'n_cf'], ['n_pch', 'n_cocf']] },
      ti: { ip: [['빌드업', '길게 보내기'], ['패스 방식', '길게'], ['템포', '빠르게'], ['공격 폭', '보통'], ['최종 3분의1', '박스로 빨리'], ['크로스', '높은 크로스'], ['중거리 슛', '보통']],
        tr: [['수비 전환', '역압박'], ['공격 전환', '전방으로 바로'], ['골키퍼', '타깃맨에게 길게'], ['창조성', '단순하게']],
        oop: [['수비 형태', '중간 블록'], ['압박 기준선', '보통'], ['수비 라인', '보통'], ['압박 강도', '더 자주'], ['태클', '강하게 태클하라'], ['세컨드 볼', '앞으로 모이기']] },
      need: { st: ['Heading', 'JumpingReach', 'Strength', 'Bravery'], all: ['Strength', 'WorkRate', 'Aggression'] } },
    wide: { n: '측면 크로스형', ic: '🎯', sum: '양 측면에서 크로스를 쏟아 박스 안 타깃이 마무리해요', mind: '지배형', chips: ['측면 과부하', '크로스'],
      roles: { GK: ['n_lhk', 'n_gk'], FB: [['n_awb', 'n_fb'], ['n_awb', 'n_fb']], WB: ['n_awb', 'n_wb'], CB: [['n_nncb', 'n_cb'], ['n_nncb', 'n_ccb']], DM: [['n_dlp', 'n_dm'], ['n_dmip', 'n_sdm']],
        CM: [['n_b2b', 'n_cm'], ['n_cmip', 'n_scm']], WM: ['n_wmip', 'n_wm'], W: [['n_wgip', 'n_wg'], ['n_wgip', 'n_wg']], AM: ['n_amip', 'n_am'], ST: [['n_tgf', 'n_cf'], ['n_pch', 'n_cocf']] },
      ti: { ip: [['빌드업', '보통'], ['패스 방식', '보통'], ['템포', '약간 빠르게'], ['공격 폭', '아주 넓게'], ['최종 3분의1', '측면 과부하'], ['크로스', '자주 · 높게'], ['중거리 슛', '보통']],
        tr: [['수비 전환', '복귀'], ['공격 전환', '측면으로 빨리'], ['골키퍼', '풀백에게'], ['창조성', '보통']],
        oop: [['수비 형태', '중간 블록'], ['압박 기준선', '보통'], ['수비 라인', '보통'], ['압박 강도', '보통'], ['태클', '보통'], ['크로스 막기', '적극적으로']] },
      need: { wide: ['Crossing', 'Stamina', 'Pace'], st: ['Heading', 'JumpingReach', 'Finishing'] } },
    block: { n: '낮은 블록 버티기', ic: '🧱', sum: '박스 앞을 잠그고 한두 번의 역습으로 끝내요', mind: '신중형', chips: ['낮은 블록', '역습'],
      roles: { GK: ['n_lhk', 'n_gk'], FB: [['n_fbip', 'n_hfb'], ['n_fbip', 'n_hfb']], WB: ['n_wbip', 'n_hwb'], CB: [['n_nncb', 'n_cb'], ['n_nncb', 'n_ccb']], DM: [['n_dmip', 'n_ddm'], ['n_dmip', 'n_sdm']],
        CM: [['n_cmip', 'n_scm'], ['n_b2b', 'n_cm']], WM: ['n_wmip', 'n_twm'], W: [['n_wf', 'n_twg'], ['n_wgip', 'n_twg']], AM: ['n_amip', 'n_tam'], ST: [['n_chf', 'n_cocf'], ['n_tgf', 'n_cocf']] },
      ti: { ip: [['빌드업', '직선적으로'], ['패스 방식', '약간 직선적으로'], ['템포', '보통'], ['공격 폭', '약간 좁게'], ['최종 3분의1', '박스로 빨리'], ['크로스', '섞어서'], ['중거리 슛', '보통']],
        tr: [['수비 전환', '복귀'], ['공격 전환', '역습'], ['골키퍼', '천천히 · 시간 쓰기'], ['창조성', '단순하게']],
        oop: [['수비 형태', '낮은 블록'], ['압박 기준선', '낮게'], ['수비 라인', '낮게'], ['압박 강도', '덜 자주'], ['태클', '서서 막기'], ['수비 폭', '좁게']] },
      need: { back: ['Positioning', 'Concentration', 'Marking', 'Strength', 'Bravery', 'Heading'], front: ['Pace', 'Acceleration'] } }
  };
  /* fmax-v1: FMAX 전술 연구소 (FM27 27.1.1, 756 tested tactics, read 2026-12-06) — principles of the top tactics, put on normal 4-back/3-back shapes */
  STYLES.meta = { n: '테스트 상위형', ic: '🏆', sum: '풀백·윙백이 올라가 공격하고, 공을 뺏기면 5명이 뒤에 서요 (4백은 DM이 내려감). 앞에서 세게 누르고 라인은 낮게', mind: '공격형 (약한 팀·지친 날은 지배형)', chips: ['수비 시 5백', '좁게 · 아주 빠르게'],
    roles: { GK: ['n_bpgk', 'n_skp'], FB: [['n_wbip', 'n_pfb'], ['n_wbip', 'n_fb']], WB: ['n_awb', 'n_pwb'], CB: [['n_bpcb', 'n_cb'], ['n_bpcb', 'n_cb']], DM: [['n_dmip', 'n_ddm'], ['n_b2b', 'n_dm']],
      CM: [['n_chm', 'n_scm'], ['n_chm', 'n_cm']], WM: [['n_wgip', 'n_wm'], ['n_wgip', 'n_wm']], W: [['n_if', 'n_wg'], ['n_if', 'n_wg']], AM: ['n_ss', 'n_am'], ST: [['n_cfip', 'n_cf'], ['n_chf', 'n_cf']] },
    ti: { ip: [['빌드업', '압박 뚫고 나가기 (GK는 CB에게 짧고 빠르게)'], ['패스 방식', '더 직선적으로 · 공간으로'], ['템포', '아주 빠르게'], ['공격 폭', '아주 좁게 (폭은 풀백이)'], ['최종 3분의1', '드리블 장려'], ['크로스', '낮은 크로스 · 바이라인에서'], ['중거리 슛', '자제'], ['오버래핑', '양쪽 측면']],
      tr: [['수비 전환', '재정비'], ['공격 전환', '진형 유지'], ['골키퍼', '센터백에게 빠르게'], ['창조성', '보통']],
      oop: [['수비 형태', '중간 블록 · 수비 시 5백'], ['압박 기준선', '높게'], ['수비 라인', '낮게'], ['압박 강도', '훨씬 더 자주'], ['태클', '강하게 태클하라'], ['크로스 막기', '크로스 허용']] },
    need: { all: ['Pace', 'Acceleration', 'Stamina', 'WorkRate'], back: ['JumpingReach', 'Pace'], front: ['Dribbling', 'Movement'] } }; /* fmax-v2: every usual shape (jacob: 4-3-3/4-2-3-1 was only his taste); 2-back exploit shapes are not in FORMS */
  var STYLE_ORDER = ['meta', 'press', 'possess', 'counter', 'direct', 'wide', 'block'];
  var GROUPS_FRONT = ['W', 'AM', 'ST', 'WM'], GROUPS_BACK = ['CB', 'FB', 'WB', 'DM', 'GK'];

  // The roles a style gives every slot of a formation: pairs take the first and the second set in order, left to right.
  function styleRoles(form, st) {
    var sl = slotsOf(form), R = STYLES[st].roles, seen = {}, out = {};
    sl.forEach(function (s) {
      var r = R[s.k] || R.CM; var n = seen[s.k] = (seen[s.k] || 0) + 1;
      if (Array.isArray(r[0])) { var cnt = sl.filter(function (x) { return x.k === s.k; }).length; r = cnt === 1 ? r[0] : r[Math.min(n - 1, r.length - 1)]; }
      if (s.k === 'CB' && n === 3) r = R.CB[0];
      if (st === 'meta' && s.k === 'DM' && r[1] === 'n_ddm' && sl.filter(function (x) { return x.k === 'CB'; }).length >= 3) r = [r[0], 'n_dm']; /* fmax-v2: 3 CBs + wing-backs already make five; the DM stays in front */
      out[s.id] = { ip: r[0], oop: r[1] };
    });
    return out;
  }
  // FM27 roles each tactic slot really offers ([in possession], [out of possession]) — FM27's tactics screen, cross-checked with
  // FootballGPT / FM Sidekick role lists (2026-12). e.g. 어드밴스드 윙백 only at WB (not a back-four full-back), 박스 투 박스 only at DM.
  var SLOT_ROLES = {
    GK: [['n_bpgk', 'n_nngk', 'n_gk'], ['n_gk', 'n_lhk', 'n_skp']],
    CB: [['n_cb', 'n_bpcb', 'n_nncb', 'n_acb', 'n_ocb', 'n_wcb'], ['n_cb', 'n_ccb', 'n_scb', 'n_cwcb', 'n_swcb', 'n_wcb']],
    FB: [['n_fbip', 'n_ifb', 'n_iwb', 'n_plwb', 'n_wbip'], ['n_fb', 'n_hfb', 'n_pfb']],
    WB: [['n_wbip', 'n_awb', 'n_iwb', 'n_plwb'], ['n_wb', 'n_hwb', 'n_pwb']],
    DM: [['n_dmip', 'n_dlp', 'n_hb', 'n_b2b', 'n_b2bp'], ['n_dm', 'n_ddm', 'n_sdm', 'n_pdm', 'n_wcdm']],
    CM: [['n_cmip', 'n_chm', 'n_mpm', 'n_ap', 'n_amip', 'n_wcm'], ['n_cm', 'n_pcm', 'n_scm', 'n_wccm']],
    WM: [['n_wmip', 'n_wgip', 'n_isw', 'n_wpm'], ['n_wm', 'n_twm', 'n_wowm']],
    AM: [['n_amip', 'n_ap', 'n_chm', 'n_fr', 'n_ss'], ['n_am', 'n_tam', 'n_coam', 'n_soam']],
    W: [['n_wgip', 'n_if', 'n_wf', 'n_isw', 'n_wpm'], ['n_wg', 'n_twg', 'n_wowg', 'n_iow']],
    ST: [['n_cfip', 'n_chf', 'n_dlf', 'n_f9', 'n_pch', 'n_tgf'], ['n_cf', 'n_tcf', 'n_cocf', 'n_socf']]
  };
  // a role this slot doesn't offer → the closest one it does (else the slot's first)
  var ROLE_SWAP = { n_awb: 'n_wbip', n_b2b: 'n_cmip', n_b2bp: 'n_mpm', n_invfb: 'n_ifb', n_invwb: 'n_iwb', n_hsw: 'n_isw', n_hsf: 'n_chf', n_ss: 'n_dlf', n_hb: 'n_dmip', n_dlp: 'n_mpm', n_pdm: 'n_pcm', n_sdm: 'n_scm', n_wcdm: 'n_wccm', n_fbip: 'n_wbip', n_fb: 'n_wb', n_hfb: 'n_hwb', n_pfb: 'n_pwb', n_wb: 'n_fb', n_hwb: 'n_hfb', n_pwb: 'n_pfb' };
  function slotRoles(kind, ph) { var L = SLOT_ROLES[kind]; return L ? L[ph === 'oop' ? 1 : 0].filter(function (k) { return !!Y.SC_ROLES[k]; }) : []; }
  function fixRoles(t) {
    if (!t || !t.roles || t.fm) return t;
    slotsOf(t.form).forEach(function (s) { var r = t.roles[s.id] || (t.roles[s.id] = {}); ['ip', 'oop'].forEach(function (ph) { var L = slotRoles(s.k, ph); if (!L.length || L.indexOf(r[ph]) >= 0) return; var w = ROLE_SWAP[r[ph]]; r[ph] = w && L.indexOf(w) >= 0 ? w : L[0]; }); });
    return t;
  }
  function newTactic(form, st, name) { return fixRoles({ form: form, st: st, name: name || (STYLES[st].n + ' ' + form), roles: styleRoles(form, st), t: Date.now() }); }
  // ── my-style-v1 (jacob 12-05: "내가 원하는 스타일로도 만들어줘" — 비서에게 말로 세세하게, 쉽게는 키워드 클릭): keywords build the
  // tactic the manager wants. The style stays as he picked it; how the squad fits becomes advice (not applied) and the slots it
  // can't fill go to 영입 as "이 자리엔 이런 선수가 필요해요". t.my = { k: [keyword ids], src: 'chip'|'chat'|'ai' }.
  // Each keyword: n label, g group (ip 공 있을 때 / tr 전환 / oop 공 없을 때), v style votes (the base style = most votes),
  // ti rows [group, item, value] put over the base style's list, r roles per slot kind (lane: only that side), x keywords it rules out.
  var KW = [
    { id: 'possess', n: '점유', g: 'ip', w: /점유|티키|빌드업|패스\s*축구|지배|짧은\s*패스/, v: { possess: 3 }, ti: [['ip', '패스 방식', '짧게 · 발밑'], ['ip', '빌드업', '압박 뚫고 나가기'], ['ip', '템포', '보통']], x: ['long', 'direct'] },
    { id: 'tempo', n: '빠른 템포', g: 'ip', w: /빠른\s*템포|템포\s*(를\s*)?(빠르|올려)|빠르게\s*공격|속도\s*있게/, v: { press: 1, counter: 1 }, ti: [['ip', '템포', '빠르게']], x: [] },
    { id: 'direct', n: '직선 패스', g: 'ip', w: /직선|다이렉트|전진\s*패스|빠르게\s*앞으로/, v: { counter: 1, direct: 1 }, ti: [['ip', '패스 방식', '더 직선적으로'], ['ip', '빌드업', '직선적으로']], x: ['possess'] },
    { id: 'long', n: '롱볼 타깃맨', g: 'ip', w: /롱볼|타깃|타겟|긴\s*패스|킥\s*앤\s*러시|높이/, v: { direct: 3 }, ti: [['ip', '빌드업', '길게 보내기'], ['ip', '패스 방식', '길게'], ['tr', '골키퍼', '타깃맨에게 길게']], r: { ST: { ip: 'n_tgf', one: 1 } }, x: ['possess', 'f9'] },
    { id: 'cross', n: '측면 크로스', g: 'ip', w: /크로스|측면\s*(공격|위주)|사이드\s*공격|윙\s*플레이/, v: { wide: 3 }, ti: [['ip', '공격 폭', '아주 넓게'], ['ip', '최종 3분의1', '측면 과부하'], ['ip', '크로스', '자주 · 높게']], r: { W: { ip: 'n_wgip' }, WM: { ip: 'n_wgip' } }, x: ['inside', 'narrow'] },
    { id: 'narrow', n: '중앙 돌파', g: 'ip', w: /중앙\s*(돌파|공격|으로)|좁게|가운데로/, v: { possess: 1 }, ti: [['ip', '공격 폭', '좁게'], ['ip', '최종 3분의1', '박스까지 끌고'], ['ip', '크로스', '낮은 크로스 · 컷백']], x: ['cross'] },
    { id: 'runs', n: '뒷공간 침투', g: 'ip', w: /뒷\s*공간|침투|라인\s*깨|스루/, v: { counter: 2 }, ti: [['ip', '최종 3분의1', '뒷공간 공략']], r: { ST: { ip: 'n_chf', one: 1 } }, x: [] },
    { id: 'inside', n: '인사이드 윙어', g: 'ip', w: /인사이드|인버티드\s*윙|윙어(는|가)?\s*안(쪽)?으로|안으로\s*좁히|반대발\s*윙/, v: {}, ti: [['ip', '크로스', '낮은 크로스 · 컷백']], r: { W: { ip: 'n_isw' }, WM: { ip: 'n_isw' } }, x: ['cross'] },
    { id: 'fbatt', n: '공격적 풀백', g: 'ip', w: /공격적(인)?\s*(풀백|윙백)|오버래핑|풀백(이|은|들)?\s*(올라|공격|높게)|윙백(이|은|들)?\s*(올라|공격)/, v: { wide: 1 }, r: { FB: { ip: 'n_wbip' }, WB: { ip: 'n_awb' } }, x: ['invfb'] },
    { id: 'invfb', n: '인버티드 풀백', g: 'ip', w: /인버티드\s*(풀백|윙백)|풀백(이|은)?\s*안(쪽)?으로/, v: { possess: 1 }, r: { FB: { ip: 'n_iwb', lane: 'R' }, WB: { ip: 'n_iwb', lane: 'R' } }, x: ['fbatt'] },
    { id: 'f9', n: '폴스 9', g: 'ip', w: /폴스\s*(9|나인)|가짜\s*9/, v: { possess: 1 }, r: { ST: { ip: 'n_f9', one: 1 } }, x: ['long'] },
    { id: 'counter', n: '역습', g: 'tr', w: /역습|카운터|빠른\s*전환/, v: { counter: 3 }, ti: [['tr', '공격 전환', '역습']], r: { W: { oop: 'n_wowg' }, ST: { oop: 'n_cocf', one: 1 } }, x: ['hold'] },
    { id: 'cpress', n: '역압박', g: 'tr', w: /역압박|게겐|즉시\s*압박|뺏기(면|자마자)\s*(바로\s*)?압박/, v: { press: 2 }, ti: [['tr', '수비 전환', '역압박 (즉시 압박)']], x: ['hold'] },
    { id: 'hold', n: '천천히 정비', g: 'tr', w: /정비|천천히|템포\s*(를\s*)?(낮|죽)|공\s*지키/, v: { block: 1 }, ti: [['tr', '공격 전환', '정비'], ['tr', '수비 전환', '복귀']], x: ['counter', 'cpress'] },
    { id: 'press', n: '강한 압박', g: 'oop', w: /강한\s*압박|전방\s*압박|하이\s*프레스|높은\s*압박|압박(을)?\s*(세게|강하게|많이)|프레싱/, v: { press: 3 }, ti: [['oop', '압박 기준선', '높게'], ['oop', '압박 강도', '더 자주'], ['oop', '골키퍼 짧은 볼 배급', '막기']], r: { ST: { oop: 'n_tcf' }, AM: { oop: 'n_tam' } }, x: ['block'] },
    { id: 'high', n: '높은 라인', g: 'oop', w: /높은\s*(수비\s*)?라인|라인(을)?\s*(높|올려)/, v: { press: 1 }, ti: [['oop', '수비 라인', '높게']], x: ['block'] },
    { id: 'mid', n: '중간 블록', g: 'oop', w: /중간\s*블록|미드\s*블록/, v: {}, ti: [['oop', '수비 형태', '중간 블록'], ['oop', '압박 기준선', '보통']], x: ['block'] },
    { id: 'block', n: '내려앉기', g: 'oop', w: /내려\s*앉|낮은\s*블록|잠그|버티|수비적|버스/, v: { block: 3 }, ti: [['oop', '수비 형태', '낮은 블록'], ['oop', '압박 기준선', '낮게'], ['oop', '수비 라인', '낮게']], r: { W: { oop: 'n_twg' }, WM: { oop: 'n_twm' }, AM: { oop: 'n_tam' } }, x: ['press', 'high', 'mid'] },
    { id: 'tackle', n: '거친 태클', g: 'oop', w: /거친|태클(을)?\s*(세게|강하게|적극)|적극(적인)?\s*태클/, v: {}, ti: [['oop', '태클', '강하게 태클하라']], x: [] }
  ];
  // tac3-v1 (jacob 12-06 15:30 "키워드 더 세세하게 더 추가"): 63 keywords in sub-groups (플레이 성향 · 빌드업 · 패스·템포 · 어디로 · 마무리 / 전환 · 풀백 ·
  // 윙어 · 중원·공격수 / 수비 높이 · 압박 방식 · 크로스 · 세트피스). Rows use FM27 card names; side focus works through roles (FM27 has no
  // focus card); set pieces go to t.sp (FM 세트피스 화면) and the guide. ti2 = the stronger rows when a chip is tapped twice (✓✓).
  KW.push(
    { id: 'm_att', n: '공격형', g: 'ip', mind: '공격적', w: /공격형|공격적(으로|인)?\s*(축구|운영|사고|으로\s*가)|사고\s*방식\s*공격|^\s*공격적\s*$/, v: {}, x: ['m_att2', 'm_bal', 'm_cau'] },
    { id: 'm_att2', n: '극단적 공격형', g: 'ip', mind: '매우 공격적', w: /극단적\s*공격|매우\s*공격적|아주\s*공격적|올인/, v: { press: 1 }, x: ['m_att', 'm_bal', 'm_cau'] },
    { id: 'm_bal', n: '일반형', g: 'ip', mind: '균형', w: /일반형|균형|밸런스/, v: {}, x: ['m_att2', 'm_att', 'm_cau'] },
    { id: 'm_cau', n: '신중형', g: 'ip', mind: '조심스럽게', w: /조심|신중/, v: { block: 1 }, x: ['m_att2', 'm_att', 'm_bal'] },
    { id: 'gk_short', n: 'GK 짧게 시작', g: 'ip', w: /(골키퍼|GK|키퍼).{0,6}짧게|후방\s*빌드업/i, v: { possess: 1 }, ti: [['tr', '골키퍼', '짧게 · 센터백에게']], x: ['gk_long'] },
    { id: 'gk_long', n: 'GK 길게', g: 'ip', w: /(골키퍼|GK|키퍼).{0,6}길게|골킥\s*길게/i, v: { direct: 1 }, ti: [['tr', '골키퍼', '길게 · 앞으로']], x: ['gk_short'] },
    { id: 'slow', n: '느린 템포', g: 'ip', w: /느린\s*템포|템포\s*(를\s*)?(느리|낮)|천천히\s*공격/, v: { possess: 1 }, ti: [['ip', '템포', '느리게']], ti2: [['ip', '템포', '아주 느리게']], x: ['tempo'] },
    { id: 'patient', n: '침착하게 기다리기', g: 'ip', w: /침착|기다리|참을성/, v: { possess: 1 }, ti: [['ip', '최종 3분의1', '침착하게']], x: ['workin'] },
    { id: 'width', n: '넓게 벌리기', g: 'ip', w: /넓게|폭\s*(을\s*)?넓/, v: { wide: 1 }, ti: [['ip', '공격 폭', '넓게']], ti2: [['ip', '공격 폭', '아주 넓게']], x: ['narrow'] },
    { id: 'left', n: '왼쪽 위주', g: 'ip', w: /왼쪽\s*(위주|으로|공략|공격)/, v: {}, r: { FB: { ip: 'n_wbip', lane: 'L' }, WB: { ip: 'n_awb', lane: 'L' }, W: { ip: 'n_wgip', lane: 'L' }, WM: { ip: 'n_wgip', lane: 'L' } }, x: ['right'] },
    { id: 'right', n: '오른쪽 위주', g: 'ip', w: /오른쪽\s*(위주|으로|공략|공격)/, v: {}, r: { FB: { ip: 'n_wbip', lane: 'R' }, WB: { ip: 'n_awb', lane: 'R' }, W: { ip: 'n_wgip', lane: 'R' }, WM: { ip: 'n_wgip', lane: 'R' } }, x: ['left'] },
    { id: 'half', n: '하프 스페이스', g: 'ip', w: /하프\s*스페이스|사이\s*공간/, v: { possess: 1 }, r: { W: { ip: 'n_if' }, WM: { ip: 'n_isw' } }, x: ['cross', 'trad'] },
    { id: 'drib', n: '드리블 장려', g: 'ip', w: /드리블/, v: { counter: 1 }, ti: [['ip', '드리블', '장려']], x: [] },
    { id: 'hcross', n: '높은 크로스', g: 'ip', w: /높은\s*크로스|띄워/, v: { wide: 1 }, ti: [['ip', '크로스', '높은 크로스']], x: ['lcross'] },
    { id: 'lcross', n: '낮은 크로스·컷백', g: 'ip', w: /낮은\s*크로스|컷백|땅볼\s*크로스/, v: {}, ti: [['ip', '크로스', '낮은 크로스 · 컷백']], x: ['hcross'] },
    { id: 'workin', n: '박스까지 끌고', g: 'ip', w: /박스까지|끌고\s*들어|패스로\s*넣/, v: { possess: 1 }, ti: [['ip', '최종 3분의1', '박스까지 끌고']], x: ['longs', 'patient'] },
    { id: 'longs', n: '중거리 슛', g: 'ip', w: /중거리/, v: {}, ti: [['ip', '중거리 슛', '자주']], x: ['workin'] },
    { id: 'free', n: '자유롭게', g: 'ip', w: /자유롭|창의/, v: {}, ti: [['tr', '창의성', '자유롭게']], x: ['simple'] },
    { id: 'simple', n: '단순하게', g: 'ip', w: /단순|규율/, v: { direct: 1 }, ti: [['tr', '창의성', '단순하게']], x: ['free'] },
    { id: 'regroup', n: '재정비', g: 'tr', w: /재정비|뺏기면\s*(내려|물러)/, v: {}, ti: [['tr', '공 뺏겼을 때', '재정비']], x: ['cpress'] },
    { id: 'holdshape', n: '진형 유지', g: 'tr', w: /진형\s*유지|형태\s*유지/, v: {}, ti: [['tr', '공 뺏었을 때', '진형 유지']], x: ['counter'] },
    { id: 'fbdef', n: '수비적 풀백', g: 'tr', w: /수비적(인)?\s*(풀백|윙백)|풀백(은|이)?\s*(남|수비)/, v: { block: 1 }, r: { FB: { ip: 'n_fbip', oop: 'n_hfb' }, WB: { ip: 'n_wbip', oop: 'n_hwb' } }, x: ['fbatt', 'invfb', 'fbone'] },
    { id: 'fbone', n: '한쪽 풀백만 올라가기', g: 'tr', w: /한쪽\s*(풀백|윙백)|비대칭/, v: {}, r: { FB: [{ ip: 'n_wbip', oop: 'n_pfb', lane: 'L' }, { ip: 'n_ifb', oop: 'n_fb', lane: 'R' }], WB: [{ ip: 'n_awb', lane: 'L' }, { ip: 'n_iwb', lane: 'R' }] }, x: ['fbatt', 'invfb', 'fbdef'] },
    { id: 'trad', n: '전통 윙어', g: 'tr', w: /전통\s*윙|정통\s*윙|바깥으로\s*돌파/, v: { wide: 1 }, r: { W: { ip: 'n_wgip', oop: 'n_wg' }, WM: { ip: 'n_wgip', oop: 'n_wm' } }, x: ['inside', 'half'] },
    { id: 'wdef', n: '수비 가담 윙어', g: 'tr', w: /윙어.{0,4}수비|수비\s*가담/, v: { block: 1 }, r: { W: { oop: 'n_twg' }, WM: { oop: 'n_twm' } }, x: [] },
    { id: 'w441', n: '수비 때 윙어 한 줄 내리기', g: 'tr', w: /윙(어)?.{0,6}(하나씩|한\s*줄|한\s*칸)\s*내려|4-?4-?1-?1/, v: {}, r: { W: { oop: 'n_twg' }, AM: { oop: 'n_am' }, DM: { oop: 'n_dm' }, ST: { oop: 'n_cf' } }, x: ['back5', 'wdef'] },
    { id: 'b2b', n: '박스 투 박스', g: 'tr', w: /박스\s*투\s*박스|B2B/i, v: { press: 1 }, r: { DM: { ip: 'n_b2b', one: 1 } }, x: [] },
    { id: 'dlp', n: '후방 플레이메이커', g: 'tr', w: /플레이\s*메이커|딥\s*라잉|레지스타/, v: { possess: 1 }, r: { DM: { ip: 'n_dlp', one: 1 }, CM: { ip: 'n_mpm', one: 1, alt: 'DM' } }, x: [] },
    { id: 'ss', n: '섀도 스트라이커', g: 'tr', w: /섀도|쉐도|세컨\s*스트라이커/, v: { counter: 1 }, r: { AM: { ip: 'n_ss', one: 1 } }, x: [] },
    { id: 'two', n: '투톱', g: 'tr', w: /투\s*톱|2\s*톱|스트라이커\s*둘/, v: {}, two: 1, x: ['f9'] },
    { id: 'low', n: '라인 낮게', g: 'oop', w: /라인\s*(을\s*)?(낮|내려)|낮은\s*(수비\s*)?라인/, v: { block: 1 }, ti: [['oop', '수비 라인', '낮게']], x: ['high', 'offside'] },
    { id: 'back5', n: '수비 때 5백', g: 'oop', w: /5\s*백|파이브\s*백|수비\s*(때|시)\s*다섯/, v: {}, r: { DM: { oop: 'n_ddm', one: 1 } }, x: [] },
    { id: 'pmore', n: '압박 훨씬 더 자주', g: 'oop', w: /압박.{0,4}(훨씬|계속|끝까지)/, v: { press: 1 }, ti: [['oop', '압박 강도', '훨씬 더 자주']], x: ['pless'] },
    { id: 'pless', n: '압박 덜 하기', g: 'oop', w: /압박.{0,4}(덜|줄|약하게)/, v: { block: 1 }, ti: [['oop', '압박 강도', '덜 자주']], x: ['pmore', 'press'] },
    { id: 'wideshow', n: '측면으로 몰기', g: 'oop', w: /측면으로\s*몰|바깥으로\s*몰/, v: {}, ti: [['oop', '압박 트랩', '바깥쪽으로 몰기']], x: ['cshut'] },
    { id: 'cshut', n: '가운데 막기', g: 'oop', w: /가운데\s*(를\s*)?막|안쪽으로\s*몰|중앙\s*(을\s*)?막/, v: {}, ti: [['oop', '압박 트랩', '안쪽으로 몰기']], x: ['wideshow'] },
    { id: 'stand', n: '서서 막기', g: 'oop', w: /서서\s*막|태클\s*(을\s*)?(자제|아껴)/, v: {}, ti: [['oop', '태클', '서서 막기']], x: ['tackle'] },
    { id: 'offside', n: '오프사이드 트랩', g: 'oop', w: /오프\s*사이드/, v: { press: 1 }, ti: [['oop', '수비 라인 행동', '오프사이드 트랩']], x: ['low', 'block'] },
    { id: 'cstop', n: '크로스 막기', g: 'oop', w: /크로스\s*(를\s*)?막/, v: {}, ti: [['oop', '크로스 막기', '적극적으로']], x: ['cinvite'] },
    { id: 'cinvite', n: '크로스 허용', g: 'oop', w: /크로스\s*(를\s*)?허용|크로스\s*(는\s*)?줘/, v: {}, ti: [['oop', '크로스 막기', '크로스 허용']], x: ['cstop'] },
    { id: 'c_near', n: '코너 가까운 포스트', g: 'oop', w: /가까운\s*포스트|니어/, v: {}, sp: '코너킥: 가까운 포스트로', x: ['c_far', 'c_short'] },
    { id: 'c_far', n: '코너 먼 포스트', g: 'oop', w: /먼\s*포스트|파\s*포스트/, v: {}, sp: '코너킥: 먼 포스트로', x: ['c_near', 'c_short'] },
    { id: 'c_short', n: '짧은 코너', g: 'oop', w: /짧은\s*코너|코너.{0,4}짧게/, v: {}, sp: '코너킥: 짧게', x: ['c_near', 'c_far'] },
    { id: 'spfocus', n: '세트피스 유도', g: 'oop', w: /세트\s*피스\s*(유도|많이)/, v: { direct: 1 }, ti: [['ip', '세트피스 유도', '많이']], x: [] },
    { id: 'throw', n: '롱 스로인', g: 'oop', w: /스로인|던지기/, v: { direct: 1 }, sp: '스로인: 길게 (스로인 잘 던지는 선수)', x: [] }
  );
  // stronger rows for ✓✓ (tap the same chip twice)
  [['tempo', [['ip', '템포', '아주 빠르게']]], ['narrow', [['ip', '공격 폭', '아주 좁게'], ['ip', '최종 3분의1', '박스까지 끌고'], ['ip', '크로스', '낮은 크로스 · 컷백']]], ['direct', [['ip', '패스 방식', '훨씬 더 직선적으로'], ['ip', '빌드업', '직선적으로']]],
    ['press', [['oop', '압박 시작선', '아주 높게'], ['oop', '압박 강도', '훨씬 더 자주'], ['oop', '상대 GK 짧은 패스', '막기']]], ['high', [['oop', '수비 라인', '아주 높게']]], ['low', [['oop', '수비 라인', '아주 낮게']]], ['block', [['oop', '수비 형태', '낮은 블록'], ['oop', '압박 시작선', '아주 낮게'], ['oop', '수비 라인', '아주 낮게']]],
    ['possess', [['ip', '패스 방식', '훨씬 더 짧게'], ['ip', '빌드업', '압박 뚫고 나가기'], ['ip', '템포', '느리게']]], ['drib', [['ip', '드리블', '많이 장려']]], ['longs', [['ip', '중거리 슛', '아주 자주']]], ['cross', [['ip', '공격 폭', '아주 넓게'], ['ip', '최종 3분의1', '측면 과부하'], ['ip', '크로스', '아주 자주']]]
  ].forEach(function (x) { var k = KW.filter(function (y) { return y.id === x[0]; })[0]; if (k) k.ti2 = x[1]; });
  var KW_SUB = { ip: [['플레이 성향', ['m_att2', 'm_att', 'm_bal', 'm_cau']], ['빌드업', ['possess', 'gk_short', 'gk_long']], ['패스 · 템포', ['tempo', 'slow', 'direct', 'long', 'patient']], ['어디로', ['cross', 'narrow', 'width', 'left', 'right', 'half']], ['마무리', ['runs', 'drib', 'hcross', 'lcross', 'workin', 'longs', 'free', 'simple']]],
    tr: [['전환', ['counter', 'cpress', 'hold', 'regroup', 'holdshape']], ['풀백', ['fbatt', 'invfb', 'fbdef', 'fbone']], ['윙어', ['inside', 'trad', 'wdef', 'w441']], ['중원 · 공격수', ['f9', 'b2b', 'dlp', 'ss', 'two']]],
    oop: [['수비 높이', ['press', 'high', 'mid', 'block', 'low', 'back5']], ['압박 방식', ['pmore', 'pless', 'wideshow', 'cshut', 'tackle', 'stand', 'offside']], ['크로스', ['cstop', 'cinvite']], ['세트피스', ['c_near', 'c_far', 'c_short', 'spfocus', 'throw']]] };
  [['tempo', 'slow'], ['high', 'low', 'offside'], ['tackle', 'stand'], ['cpress', 'regroup'], ['counter', 'holdshape'], ['press', 'pless'], ['f9', 'two'], ['inside', 'trad', 'half'], ['fbatt', 'fbdef', 'fbone'], ['invfb', 'fbdef', 'fbone'], ['narrow', 'width'], ['block', 'offside'], ['back5', 'w441'], ['wdef', 'w441']].forEach(function (x) { var k = KW.filter(function (y) { return y.id === x[0]; })[0]; if (k) k.x = (k.x || []).concat(x.slice(1)); });
  var KWI = {}; KW.forEach(function (k) { KWI[k.id] = k; });
  var KW_G = [['ip', '⚽ 공 있을 때'], ['tr', '🔁 전환'], ['oop', '🛡️ 공 없을 때']];
  // the base style: most votes (ties → the first keyword's), none → the tactic's own
  function kwStyle(ids, st0) {
    var sc = {}, first = null; ids.forEach(function (id) { var k = KWI[id]; if (!k) return; Object.keys(k.v || {}).forEach(function (s) { sc[s] = (sc[s] || 0) + k.v[s]; if (!first) first = s; }); });
    var best = first, bv = 0; Object.keys(sc).forEach(function (s) { if (sc[s] > bv || (sc[s] === bv && s === first)) { best = s; bv = sc[s]; } });
    return best || (STYLES[st0] && st0 !== 'meta' ? st0 : 'possess');
  }
  function kwClean(ids) { var out = []; (ids || []).forEach(function (id) { if (!KWI[id] || out.indexOf(id) >= 0) return; out = out.filter(function (o) { return (KWI[id].x || []).indexOf(o) < 0; }); out.push(id); }); return out; }
  function kwName(ids) { var L = ids.map(function (id) { return KWI[id].n; }); return '내 스타일 · ' + L.slice(0, 3).join(' · ') + (L.length > 3 ? ' 외 ' + (L.length - 3) : ''); }
  // put the keywords' roles and instructions into a tactic (in order, so a later keyword wins); marks the rows it set with 'my'
  function kwApply(t, ids, keepTi, strong) {
    var sl = slotsOf(t.form), stg = strong || (t.my && t.my.s) || [];
    ids.forEach(function (id) { var k = KWI[id]; if (!k.r) return; Object.keys(k.r).forEach(function (kind) { [].concat(k.r[kind]).forEach(function (R) { if (R.alt && sl.some(function (s) { return s.k === R.alt; })) return; var hit = sl.filter(function (s) { return s.k === kind && (!R.lane || s.lane === R.lane); }); if (R.one) hit = hit.slice(0, 1); hit.forEach(function (s) { var r = t.roles[s.id]; if (!r) return; if (R.ip) r.ip = R.ip; if (R.oop) r.oop = R.oop; }); }); }); });
    fixRoles(t);
    var sp = ids.map(function (id) { return KWI[id].sp; }).filter(Boolean); if (sp.length) t.sp = sp; else delete t.sp;
    if (keepTi && t.ti) return t;
    var base = STYLES[t.st].ti, ti = {}; ['ip', 'tr', 'oop'].forEach(function (g) { ti[g] = base[g].map(function (x) { return [x[0], x[1]]; }); });
    ids.forEach(function (id) { ((stg.indexOf(id) >= 0 && KWI[id].ti2) || KWI[id].ti || []).forEach(function (x) { var row = ti[x[0]].filter(function (y) { return y[0] === x[1]; })[0]; if (row) row[1] = x[2]; else { row = [x[1], x[2]]; ti[x[0]].push(row); } row[4] = 'my'; }); });
    t.ti = ti; return t;
  }
  function kwMind(ids, st) { var m = ids.filter(function (id) { return KWI[id] && KWI[id].mind; }).pop(); if (m) return KWI[m].mind; return ids.indexOf('block') >= 0 || ids.indexOf('hold') >= 0 ? '조심스럽게' : ids.indexOf('press') >= 0 || ids.indexOf('high') >= 0 ? '긍정적' : STYLES[st].mind; }
  function compose(ids, form, st0, src, strong) {
    ids = kwClean(ids); var st = kwStyle(ids, st0), t = newTactic(form, st, ids.length ? kwName(ids) : null), stg = (strong || []).filter(function (id) { return ids.indexOf(id) >= 0; });
    kwApply(t, ids, false, stg); t.mind = kwMind(ids, st); t.my = { k: ids, src: src || 'chip' }; if (stg.length) t.my.s = stg; return t;
  }
  // "비서가 골라 줘": the formation where our men fit these keywords best (false 9 / target man → one striker up front)
  function kwForm(d, ids, st0) {
    var one = ids.indexOf('f9') >= 0, two = ids.indexOf('two') >= 0, best = null;
    // a formation must have a place for every keyword that sets roles (인사이드 윙어 needs wingers, 공격적 풀백 needs full backs)
    var need = ids.filter(function (id) { return KWI[id].r; }).map(function (id) { return Object.keys(KWI[id].r); });
    var ok = function (f) { var ks = slotsOf(f).map(function (s) { return s.k; }); return need.every(function (n) { return n.some(function (k) { return ks.indexOf(k) >= 0; }); }); };
    var forms = Object.keys(FORMS).filter(function (f) { var n = slotsOf(f).filter(function (s) { return s.k === 'ST'; }).length; return !(one && !two && n !== 1) && !(two && n < 2); }), fit = forms.filter(ok);
    (fit.length ? fit : forms).forEach(function (f) { var E = evaluate(d, compose(ids, f, st0)); if (!best || E.team > best.v) best = { f: f, v: E.team }; });
    return best ? best.f : '4-2-3-1';
  }
  // '으로/로' after a word (ㄹ받침 → 로)
  function ro(w) { var c = String(w || '').charCodeAt(String(w || '').length - 1), j = c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 : 0; return w + (j && j !== 8 ? '으로' : '로'); }
  function parseKw(q) { var s = String(q || ''); return kwClean(KW.filter(function (k) { return k.w.test(s); }).map(function (k) { return k.id; })); }
  // style first: the rows the squad argues against, as advice (not applied), each with the one-tap change
  function myAdvice(t, E) {
    // a row the manager set with a keyword gets advice only from his players' numbers, not from general test results
    var adv = tiAdvice(t, E), out = [], mine = {}; ['ip', 'tr', 'oop'].forEach(function (g) { ((t.ti || {})[g] || []).forEach(function (x) { if (x[4]) mine[g + '|' + x[0]] = 1; }); });
    ['ip', 'tr', 'oop'].forEach(function (g) { adv[g].forEach(function (x) { if (x[3] && x[1] !== x[2] && !(/^테스트/.test(x[3]) && mine[g + '|' + x[0]])) out.push({ g: g, n: x[0], now: x[2] || '–', to: x[1], why: x[3] }); }); });
    return out;
  }
  // The manager's own two tactics (from his pictures): offered as ready-made starting points.
  function mineA() { var t = newTactic('4-2-3-1', 'press', '① 4-2-3-1 압박 점유형'); t.roles.D_L = { ip: 'n_awb', oop: 'n_pfb' }; t.roles.D_R = { ip: 'n_ifb', oop: 'n_fb' }; t.roles.D_LC = { ip: 'n_bpcb', oop: 'n_ccb' }; t.roles.D_RC = { ip: 'n_nncb', oop: 'n_scb' }; t.roles.DM_LC = { ip: 'n_dlp', oop: 'n_sdm' }; t.roles.DM_RC = { ip: 'n_b2b', oop: 'n_pdm' }; t.roles.AM_L = { ip: 'n_if', oop: 'n_twg' }; t.roles.AM_C = { ip: 'n_amip', oop: 'n_tam' }; t.roles.AM_R = { ip: 'n_wgip', oop: 'n_wowg' }; t.roles.ST_C = { ip: 'n_cfip', oop: 'n_tcf' }; t.roles.GK_C = { ip: 'n_bpgk', oop: 'n_skp' }; return fixRoles(t); }
  function mineB() { var t = newTactic('4-3-3', 'possess', '② 4-3-3 점유 지배형'); t.roles.D_L = { ip: 'n_invfb', oop: 'n_fb' }; t.roles.D_R = { ip: 'n_awb', oop: 'n_pfb' }; t.roles.DM_C = { ip: 'n_dlp', oop: 'n_sdm' }; t.roles.M_LC = { ip: 'n_chm', oop: 'n_pcm' }; t.roles.M_RC = { ip: 'n_b2b', oop: 'n_wccm' }; t.roles.AM_L = { ip: 'n_wgip', oop: 'n_twg' }; t.roles.AM_R = { ip: 'n_if', oop: 'n_twg' }; t.roles.ST_C = { ip: 'n_cfip', oop: 'n_tcf' }; return fixRoles(t); }

  // ── store ──
  function key(d) { return Y.careerKey(d, 'tactic'); }
  function load(d) {
    var s = Y.loadJson(key(d), null); if (!s || typeof s !== 'object') s = {};
    if (s.cur && FORMS[s.cur.form] && !STYLES[s.cur.st]) { s.cur.stWas = s.cur.st; s.cur.st = 'press'; }   // tl-keep-v1 (새 버밍엄: 다시 열자 고른 4-3-3이 기본 4-2-3-1로): a style this build doesn't know keeps the tactic, not reset
    if (!s.cur || !FORMS[s.cur.form] || !STYLES[s.cur.st]) { var f = formOf(d); s.cur = f === '4-3-3' ? mineB() : f === '4-2-3-1' || !FORMS[f] ? mineA() : newTactic(f, 'press'); s.auto = 1; }
    s.saved = Array.isArray(s.saved) ? s.saved.slice(0, 3) : []; s.chat = Array.isArray(s.chat) ? s.chat.slice(-30) : [];
    if (s.fmnV !== 1) { s.fmnV = 1; var TIN = { '압박 시작선': '압박 기준선', '공 뺏겼을 때': '수비 전환', '공 뺏었을 때': '공격 전환', '창의성': '창조성', '상대 GK 짧은 패스': '골키퍼 짧은 볼 배급' }, MDN = { '긍정적': '지배형', '균형': '일반형', '조심스럽게': '신중형', '공격적': '공격형' };   // fm-names-v1: FM27's own words
      [s.cur].concat(s.saved).forEach(function (t) { if (!t) return; if (t.mind && MDN[t.mind]) t.mind = MDN[t.mind]; if (t.ti) ['ip', 'tr', 'oop'].forEach(function (g) { (t.ti[g] || []).forEach(function (x) { if (x && TIN[x[0]]) x[0] = TIN[x[0]]; }); }); }); }
    if (s.chatV !== 1) { s.chatV = 1; s.chat.forEach(function (m) { if (!m.at) m.at = 'old'; }); }
    return s;
  }
  function save(d, s) { var gd = String(d && d.gameDate || '').slice(0, 10) || 'old';
    // tac-log-v1 (season-end list A2 전술 변경 장부): the lab's current tactic, logged when its shape · style · name changes (one line per change)
    try { var c = s.cur || {}, sig = [c.form, c.st, c.name || ''].join('|'); s.hist = Array.isArray(s.hist) ? s.hist : []; var lh = s.hist[s.hist.length - 1]; if (!s.auto && c.form && (!lh || lh.sig !== sig)) { s.hist.push({ at: gd, sig: sig, f: c.form, n: String(c.name || '').slice(0, 40) }); s.hist = s.hist.slice(-30); } } catch (e) { }
    s.chatV = 1; s.chat = s.chat.slice(-30); s.chat.forEach(function (m) { if (!m.at) m.at = gd; }); Y.saveJson(key(d), s); }
  // tl-chat-v1 (QA 3/20 블랙번): a message counts as this week's talk when it was said within 7 days of FM's date
  function chatFresh(d, m) { var gd = String(d && d.gameDate || '').slice(0, 10), a = m && m.at; if (!a || a === 'old' || !gd) return false; var t = (Date.parse(gd) - Date.parse(a)) / 864e5; return t >= 0 && t <= 7; }
  function formOf(d) { return formOfStr(d.formation); }
  // now-shape-v1 (PC 01-02): d.formation is the shape of the last line-up. What FM has on its tactics screen today comes first when it was read.
  function nowShape(d) { var j = currentTactic(d); return j && /\d\s*-\s*\d/.test(j.ip || '') ? Y.fmDigits(j.ip) || j.ip : Y.formNow(d) || d.formation; }
  function formOfStr(x) { var m = String(x || '').match(/\d(?:\s*-\s*\d){2,4}/); var f = m ? m[0].replace(/\s/g, '') : ''; if (FORMS[f]) return f; if (f === '4-3-3' || /^4-1-2-3|^4-3-3/.test(f)) return '4-3-3'; if (/^4-5-1/.test(f)) return '4-1-4-1'; if (/^3-4-2-1|^3-4-1-2|^5-2-3|^5-2-2-1/.test(f)) return '3-4-3'; if (/^5-[12]/.test(f)) return '5-3-2'; return f; }

  // ── players: our squad, the scouting pool and the academy, one shape ──
  // fm-names-v1 (jacob 12-06 "인사이드 윙어는 IW"; PC capture idea-6/fm-names): FM27's own short names where we have seen them
  var FM_AB = { n_nngk: 'NGK', n_nncb: 'NCB', n_chm: 'CHM', n_chf: 'CHF', n_skp: 'SK', n_hfb: 'HFB', n_ccb: 'CCB', n_ddm: 'DDM', n_pcm: 'PCM', n_scm: 'SCM', n_twg: 'TWM', n_tcf: 'TCF', n_if: 'IF', n_fb: 'FB', n_wb: 'WB', n_cb: 'CB', n_dm: 'DM', n_cm: 'CM', n_isw: 'IW' };
  var AB_FIX = { n_fbip: 'FB', n_wbip: 'WB', n_dmip: 'DM', n_cmip: 'CM', n_wmip: 'WM', n_amip: 'AM', n_wgip: 'W', n_cfip: 'CF', n_wg: 'W', n_twg: 'TWM', n_wowg: 'WOW' };   // FM27: AM(R/L) out-of-possession tracking role is TWM (PC library test 12-06)
  function roleAb(k) { return FM_AB[k] || AB_FIX[k] || (Y.SC_ROLES[k] ? String(k).replace(/^n_/, '').toUpperCase() : '–'); }
  function roleName(k, short) { var r = Y.SC_ROLES[k]; if (!r) return k || '–'; var n = r[0]; return short ? n.replace(/\s*\(공격 시\)/, '') : n; }
  // tac-fr-memo-v1 (GPT 2차 ② 렉: coming back to 홈 after the tactic module loaded froze 0.6–1.5 s with a 1,000-man list): recommend()
  //   runs every style × formation, and each slot walked the whole scouting list through fitRole. A role's fit only depends on the man's
  //   attributes, so it is kept per attributes object for the one task that asks (dropped right after: no memory kept between draws).
  var FR = null;
  function fitRole(pl, rk) {
    if (!pl.attrs) return null;
    if (typeof WeakMap !== 'function' || typeof pl.attrs !== 'object') return fitRole0(pl, rk);
    if (!FR) { FR = new WeakMap(); setTimeout(function () { FR = null; }, 0); }
    var m = FR.get(pl.attrs); if (!m) FR.set(pl.attrs, m = {}); if (!Object.prototype.hasOwnProperty.call(m, rk)) m[rk] = fitRole0(pl, rk); return m[rk];
  }
  function fitRole0(pl, rk) {
    var r = Y.SC_ROLES[rk]; if (!r || !pl.attrs) return null;
    var acc = 0, tw = 0, ex = 0;
    [[r[3], 2], [r[4], 1]].forEach(function (x) { x[0].forEach(function (a) { ex += x[1]; var v = pl.attrs[a]; if (v == null) return; acc += v * x[1]; tw += x[1]; }); });
    if (!tw || tw / ex < 0.4) return null;
    return Math.max(0, Math.min(100, (acc / tw - 1) / 19 * 100));
  }
  // tl-gone-v1 (버밍엄 라이브 7/15: Goddard, out of contract 7/1, still showed as GK): FM can keep a player in the squad list for a while after
  // he left. Out = a permanent departure on or before today (not a loan, and no later return), or a contract that ended before today.
  function goneOf(d) {
    var o = {}, gd = String(d.gameDate || '').slice(0, 10), m = d.market || {}, back = {};
    (m.arrivals || []).forEach(function (a) { if (a && a.player) back[Y.cleanName(a.player)] = String(a.date || '').slice(0, 10); });
    (m.departures || []).forEach(function (x) { if (!x || !x.player || x.loan) return; var n = Y.cleanName(x.player), dt = String(x.date || '').slice(0, 10); if (gd && dt && dt > gd) return; if (back[n] && back[n] >= dt) return; o[n] = 1; });
    if (/^\d{4}-\d\d-\d\d$/.test(gd)) (d.squad || []).forEach(function (p) { var c = String(p && p.contract || ''); if (/^\d{4}-\d\d-\d\d$/.test(c) && c < gd) o[Y.cleanName(p.name)] = 1; });
    return o;
  }
  function people(d) {
    if (S.ppl && S.ppl.d === d && S.ppl.ex === (S.ex || null)) return S.ppl;
    var M = Y.scModel(d), gone = goneOf(d), mine = (M.mine || []).filter(function (x) { return x.attrs && !gone[Y.cleanName(x.name)] && Y.cleanName(x.name) !== S.ex; }), names = {};   // S.ex: sell-v1 leaves one man out to see the eleven without him
    mine.forEach(function (x) { names[Y.cleanName(x.name)] = 1; x.from = 'sq'; });
    var pool = (M.list || []).filter(function (x) { return x.attrs; }).map(function (x) { x.from = 'pool'; return x; });
    var youth = (((d.youth || {}).players) || []).filter(function (p) { return p && p.name && p.all && Object.keys(p.all).length >= 16 && !names[Y.cleanName(p.name)]; }).map(function (p) {
      return { key: 'y' + (p.id != null ? p.id : Y.cleanName(p.name)), raw: p, mine: true, name: Y.cleanName(p.name), age: p.age, attrs: p.all, groups: [p.group || 'CM'], from: 'youth', minutes: p.mins || 0, rating: p.rating || null };
    });
    S.ppl = { d: d, ex: S.ex || null, mine: mine, pool: pool, youth: youth };
    return S.ppl;
  }
  // ⚙️ 설정 → 🧠 전술 연구실 (app.js tacCfg, one set for every save). S.cfg is read once per draw.
  var CFG_DEF = { zone: 1, pair: 1, subs: 1, cmp: 1, ab: 0, roles: 1, on: 1, ai: 1, ti: 1, pi: 1, move: 1, autoplay: 0, opp: 1, checks: 1, meta: 1, pool: 1, youth: 1, recruit: 1, fit: 60 };
  function C0() { if (S.cfg) return S.cfg; var c = {}; try { c = Y.tacCfg ? Y.tacCfg() : {}; } catch (e) { c = {}; } var o = {}; Object.keys(CFG_DEF).forEach(function (k) { o[k] = c[k] == null ? CFG_DEF[k] : c[k]; }); return (S.cfg = o); }
  // How well a player fits a slot with its two roles: in possession weighs a little more (설정: 50/60/70%), out of position costs.
  function fitSlot(pl, s, r) {
    if ((s.k === 'GK') !== (pl.groups.indexOf('GK') >= 0)) return null;
    var a = fitRole(pl, r.ip), b = fitRole(pl, r.oop); if (a == null && b == null) return null;
    var w = (+C0().fit || 60) / 100, f = a != null && b != null ? a * w + b * (1 - w) : a != null ? a : b, nat = KIND[s.k][2], gi = -1;
    pl.groups.forEach(function (g) { var i = nat.indexOf(g); if (i >= 0 && (gi < 0 || i < gi)) gi = i; });
    var pen = gi === 0 ? 0 : gi > 0 ? 3 : 14;
    return { f: Math.max(0, f - pen), ip: a, oop: b, off: gi < 0, pen: pen };
  }
  // v5.24: a lab slot id (D_L, AM_C, …) as the scouting spot it stands for (mod-scoutx.js uses the same map).
  function dkOfSlot(id) { var p = String(id || '').split('_'), r = p[0], l = p[1] || 'C'; if (r === 'GK') return 'GK'; if (r === 'ST') return 'ST'; var side = l === 'L' ? 'L' : l === 'R' ? 'R' : ''; if (r === 'D') return side ? side + 'B' : 'CB'; if (r === 'DM') return side ? side + 'B' : 'CDM'; if (r === 'M') return side ? side + 'W' : 'CM'; if (r === 'AM') return side ? side + 'W' : 'CAM'; return null; }
  function grade(f) { return f >= 78 ? 'S' : f >= 68 ? 'A' : f >= 58 ? 'B' : f >= 48 ? 'C' : 'D'; }
  function lv(f) { return f == null ? 'na' : f >= 70 ? 'hi' : f >= 58 ? 'ok' : f >= 48 ? 'mid' : 'lo'; }

  // tl-form-v1 (PC 12-05 버밍엄: the lab left Priske out three times after 12 goals in three pre-season games, picking on attributes
  // 68 vs 64 alone; he asked to leave): the last six matches in Yagobi's own match records (friendlies too) move the pick.
  // Fit numbers on screen stay attribute-only; the form is a separate ± with its reason, and the 비서 gets it in the AI prompt too.
  function formMap(d) {
    if (S.fm && S.fm.d === d) return S.fm.m;
    var out = {}; try {
      var L = ((Y.state.mcS && Y.state.mcS.list) || (Y.mcStore ? Y.mcStore(d).list : null) || []).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); }).slice(0, 6);
      L.forEach(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club; ((mh ? r.hMen : r.aMen) || []).forEach(function (p) { if (!p || !p.name || !(+p.rating > 0)) return; var k = Y.cleanName(p.name), f = out[k] || (out[k] = { n: 0, rs: 0, g: 0 }); f.n++; f.rs += +p.rating; f.g += +p.goals || 0; }); });
      Object.keys(out).forEach(function (k) { var f = out[k]; f.r = f.rs / f.n; var a = (f.r - 6.8) * 7 + Math.min(8, f.g / f.n * 8); f.adj = f.n >= 2 ? Math.max(-6, Math.min(10, a)) : 0; });
    } catch (e) { out = {}; }
    S.fm = { d: d, m: out }; return out;
  }
  // tl-foot-v1 (PC 12-05 브라이튼: left-footed De Cuyper was put at right back): a full back / wing back on the side of his weak foot
  // costs a little in the pick (wingers and forwards may play inverted, so no cost there).
  function footSide(pl) { var r = pl && pl.raw || {}, f = String(r.foot || '').toLowerCase(), L = parseFloat(r.footL), R = parseFloat(r.footR);
    if (!isNaN(L) && !isNaN(R) && Math.abs(L - R) >= 6) return L > R ? 'L' : 'R'; return /왼|left/.test(f) && !/양|both|either/.test(f) ? 'L' : /오른|right/.test(f) && !/양|both|either/.test(f) ? 'R' : ''; }
  // tl-side-v1 (새 버밍엄: 왼쪽만 뛰는 Cochrane (D/WB L)을 오른쪽 인버티드 윙백에, FM 별점 ½ — Laird D/WB R 2.5★가 있었음): FM's own
  // position sides ('D/WB (L)') — a back on a side FM doesn't list for him costs a lot; the 비서's pin can't put him there either.
  function posSides(pl) { var r = pl && pl.raw || {}, t = String([r.poss, r.poss2].filter(Boolean).join(', ') || r.positions || r.bestPos || r.pos || ''), L = 0, R = 0; (t.match(/\(([LRC]+)\)/g) || []).forEach(function (x) { if (/L/.test(x)) L = 1; if (/R/.test(x)) R = 1; }); return L && !R ? 'L' : R && !L ? 'R' : ''; }
  function sideAdj(pl, s) { if (!s || (s.lane !== 'L' && s.lane !== 'R') || !/^(D|WB)$/.test(String(s.id || '').split('_')[0])) return 0; var sd = posSides(pl); return sd && sd !== s.lane ? -12 : 0; }
  // tl-row-v1 (새 버밍엄: RB Laird를 왼쪽 윙(AM L)에, FM ½★): a wide midfield / winger slot for a man whose FM positions have no M / AM costs a lot, wrong side a bit
  function rowAdj(pl, s) { var r = pl && pl.raw || {}, t = String([r.poss, r.poss2].filter(Boolean).join(', ')), row = String(s && s.id || '').split('_')[0]; if (!t || !/^(M|AM)$/.test(row) || (s.lane !== 'L' && s.lane !== 'R')) return 0;
    var has = new RegExp('(^|[\\s,/])' + (row === 'AM' ? 'AM' : 'M') + '(?=[\\s/(]|$)').test(t.replace(/D\/WB|WB/g, 'WB').replace(/DM/g, 'X')) || (row === 'M' && /WB/.test(t)); if (!has) return -12;
    var sides = (t.match(new RegExp((row === 'AM' ? 'AM' : 'M') + '[^,]*?\\(([LRC]+)\\)')) || [])[1] || ''; return sides && sides.indexOf(s.lane) < 0 ? -4 : 0; }
  function footAdj(pl, s) { if (!s || (s.lane !== 'L' && s.lane !== 'R') || !/^(D|WB|DM)$/.test(String(s.id || '').split('_')[0])) return 0; var f = footSide(pl); return f && f !== s.lane ? -6 : 0; }
  // tl-cur-v1 (PC 12-06 브라이튼 아스널 상담: GK Steele over the No.1 Verbruggen, Kadıoğlu LB / De Cuyper RB, the other way round from FM): FM's
  // current eleven (d.lineup) is the manager's own pick — a man in it gets a small plus, more on the same side, a minus on the other side.
  function luMap(d) { if (S.lu && S.lu.d === d) return S.lu.m; var m = {}; try { ((d && d.lineup) || []).forEach(function (x, i) { if (x && x.name && (x.index == null ? i : +x.index) < 11) m[Y.cleanName(x.name)] = String(x.pos || '').toUpperCase(); }); } catch (e) { m = {}; } S.lu = { d: d, m: m }; return m; }
  function curAdj(d, pl, s) { if (!pl || pl.from !== 'sq' || !s) return 0; var p = luMap(d)[Y.cleanName(pl.name)]; if (p == null) return 0; var row = String(s.id || '').split('_')[0];
    if (row === 'GK') return p === 'GK' ? 8 : 0; if (p === 'GK') return 0;
    var side = /^(L|R)(B|WB|M|W|WM|AM)$/.test(p) ? p.charAt(0) : /^(AM|M|D|WB)(L|R)$/.test(p) ? p.slice(-1) : '';
    if (side && (s.lane === 'L' || s.lane === 'R')) return side === s.lane ? 6 : -4; return 3; }
  // tl-avail-v2 (새 버밍엄: FM에서 '불가'인 Millar를 대체 선수로): injured, in FM's injury list, or agreed to leave = not picked unless nobody else can stand there
  function notAvail(d, pl) { if (!pl || pl.from !== 'sq') return ''; var n = Y.cleanName(pl.name); try { if ((d.injuries || []).some(function (i) { return i && Y.cleanName(i.player || '') === n; })) return '부상'; if (Y.pendOutSet && Y.pendOutSet(d)[n]) return '이적 합의'; if (Y.leaveSet && Y.leaveSet(d)[n]) return '떠날 예정'; if (Y.unregSet && Y.unregSet(d)[n]) return '리그 미등록';   /* unreg-mail-v1 */   /* leave-soft-v1: offer accepted, move not done yet */
      // tl-avail-v3 (버밍엄 스완지전 1/30: 아시안컵에 간 백승호를 AM에): FM 메일로 아는 출장 정지 · 대표팀 차출 · 병도 빠져요 (점검표와 같은 근거)
      var am = Y.sched && Y.sched.amOf ? Y.sched.amOf(d)[n] : null; if (am) { if (am.sus) return '출장 정지'; if (am.intl) return '대표팀 차출'; if (am.ill) return '병'; } } catch (e) { } return ''; }
  // tl-next-v2 (새 버밍엄: 7/19 Burgos 친선이 먼저인데 8/8 리그컵 울브스를 다음 경기로): the real next fixture, friendlies included and marked
  function nextGame(d) { var g = (d.next || [])[0] || null; try { var t = String(d.gameDate || '').slice(0, 10), f = (d.friendlies || []).filter(function (x) { return x && x.date && x.opp && String(x.date).slice(0, 10) >= t; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); })[0];
    if (f && (!g || String(f.date).slice(0, 10) < String(g.date || '').slice(0, 10))) return { date: f.date, opp: f.opp, home: !!f.home, comp: f.comp || '친선 경기', friendly: true, logo: f.logo }; } catch (e) { } return g; }
  function formOfPl(d, pl) { return pl && pl.from === 'sq' ? formMap(d)[Y.cleanName(pl.name)] || null : null; }
  function formTxt(f) { return f && f.n >= 2 ? '최근 ' + f.n + '경기 평점 ' + f.r.toFixed(1) + (f.g ? ' · ' + f.g + '골' : '') : ''; }
  // The best eleven for the tactic from the squad (injured men last), the alternatives and who would make each slot better.
  // sell-v1 (jacob 12-07 '팔기 전 빠지면 얼마나 약해지나 + 대체 먼저'; 블랙번: Alebiosu sold with no right back after him, Tóth's contract ran out):
  // each of the lab XI is taken out once and the eleven picked again with the same rules; the drop is the team fit (the lab's number).
  // 대체 후보 = scouting list / academy men who fit that spot at least about as well (visible attributes only). Nothing goes to FM.
  var DK_OF = { GK: 'GK', CB: 'CB', DM: 'CDM', CM: 'CM', AM: 'CAM', ST: 'ST' };
  function sellImpact(d) {
    return memo(d, 'sell', function () {
      var s = load(d), t = JSON.parse(JSON.stringify(s.cur)), E0 = evaluate(d, t), out = [], gd = String(d.gameDate || '').slice(0, 10), sq = {};
      (d.squad || []).forEach(function (p) { sq[Y.cleanName(p.name)] = p; });
      E0.rows.forEach(function (r) {
        if (!r.cur || r.cur.pl.from !== 'sq') return; var pl = r.cur.pl, nm = Y.cleanName(pl.name), E1 = null;
        S.ex = nm; try { E1 = evaluate(d, JSON.parse(JSON.stringify(t))); } catch (e) { E1 = null; } S.ex = null; S.ppl = null; if (!E1) return;
        var r1 = E1.rows.filter(function (x) { return x.s.id === r.s.id; })[0], nx = r1 && r1.cur ? r1.cur : null, reps = [];
        E0.P.pool.concat(E0.P.youth).forEach(function (q) { var x = fitSlot(q, r.s, r.r); if (x && !x.off && x.f >= r.cur.x.f - 3) reps.push({ n: q.name, f: x.f, from: q.from, key: q.key }); });
        reps.sort(function (a, b) { return b.f - a.f; });
        var raw = sq[nm] || pl.raw || {}, mo = raw.contract ? days(gd, String(raw.contract).slice(0, 10)) : null;
        var dk = r.s.k === 'FB' || r.s.k === 'WB' ? (r.s.side === 'L' ? 'LB' : 'RB') : r.s.k === 'W' || r.s.k === 'WM' ? (r.s.side === 'L' ? 'LW' : 'RW') : DK_OF[r.s.k] || 'CM';
        var drop = Math.max(0, E0.team - E1.team), thin = !nx || nx.x.off || nx.x.f < r.cur.x.f - 8;
        out.push({ n: pl.name, lab: r.s.lab, dk: dk, f: r.cur.x.f, drop: drop, nx: nx ? { n: nx.pl.name, f: nx.x.f, off: !!nx.x.off } : null, thin: thin, reps: reps.slice(0, 2), mo: mo != null ? Math.round(mo / 30.4) : null, first: drop >= 1.5 && !reps.length });
      });
      out.sort(function (a, b) { return b.drop - a.drop; });
      return { team: E0.team, form: t.form, name: t.name, list: out };
    });
  }
  function evaluate(d, t) {
    fixRoles(t); var P = people(d), sl = slotsOf(t.form), pairs = [];
    sl.forEach(function (s) { P.mine.forEach(function (pl) { var x = fitSlot(pl, s, t.roles[s.id]); if (x) { var fo = formOfPl(d, pl), ft = footAdj(pl, s) + sideAdj(pl, s) + rowAdj(pl, s), ca = curAdj(d, pl, s), na = notAvail(d, pl); pairs.push({ s: s, pl: pl, x: x, fo: fo, ft: ft, ca: ca, v: x.f - (pl.raw.injured || pl.raw.unavailable || na ? 100 : 0) + (fo ? fo.adj : 0) + ft + ca, na: na }); } }); });   // tl-avail-v1: an injured man only when nobody else can stand there
    pairs.sort(function (a, b) { return b.v - a.v; });
    var xi = {}, used = {}, pinNo = [];
    // tl-pin-v1 (PC 12-05: the 비서 wrote "Gray 오른쪽 · Vicente 왼쪽 안으로" while the board drew Gray left, Vicente right): the men the 비서 named
    // for a spot stand there, so its words and the drawing are one thing. Pins come from the AI answer's "xi" (and stay with the tactic).
    if (t.pin) Object.keys(t.pin).forEach(function (sid) { var nm = Y.cleanName(t.pin[sid] || ''); if (!nm || xi[sid]) return; var hit = pairs.filter(function (p) { return p.s.id === sid && !used[p.pl.key] && (Y.cleanName(p.pl.name) === nm || Y.lastName(p.pl.name) === Y.lastName(nm)); })[0], best = pairs.filter(function (p) { return p.s.id === sid && !used[p.pl.key]; })[0]; if (hit && !t.fm && (sideAdj(hit.pl, hit.s) < 0 || (best && best.v - hit.v >= 15))) { pinNo.push({ sid: sid, n: Y.lastName(hit.pl.name), side: sideAdj(hit.pl, hit.s) < 0 }); hit = null; } if (hit) { hit.pin = 1; xi[sid] = hit; used[hit.pl.key] = 1; } });
    pairs.forEach(function (p) { if (xi[p.s.id] || used[p.pl.key]) return; xi[p.s.id] = p; used[p.pl.key] = 1; });
    var rows = sl.map(function (s) {
      var r = t.roles[s.id], cur = xi[s.id] || null, fl = cur ? cur.x.f : 0;
      var alt = pairs.filter(function (p) { return p.s === s && p !== cur && !p.na && !(p.pl.raw && p.pl.raw.injured); }).slice(0, 6).map(function (p) { return p; });
      alt = alt.filter(function (p, i) { return i < 2; });
      var ext = [];
      (C0().pool ? P.pool : []).concat(C0().youth ? P.youth : []).forEach(function (pl) { var x = fitSlot(pl, s, r); if (x && !x.off && x.f >= fl + 4) ext.push({ pl: pl, x: x }); });
      ext.sort(function (a, b) { return b.x.f - a.x.f; });
      var ys = ext.filter(function (e) { return e.pl.from === 'youth'; }).slice(0, 1), ps = ext.filter(function (e) { return e.pl.from === 'pool'; }).slice(0, 2);
      return { s: s, r: r, fmI: t.fmIndex && t.fmIndex[s.id], cur: cur, alt: alt, ext: ps.concat(ys) };
    });
    var fs = rows.filter(function (x) { return x.cur; }).map(function (x) { return x.cur.x.f; }), team = fs.length ? fs.reduce(function (a, b) { return a + b; }, 0) / 11 : 0;
    var weak = rows.filter(function (x) { return !x.cur || x.cur.x.f < Math.max(50, team - 10); });
    // tl-miss-v1 (블랙번 9/11: after a day jump Afolayan · Bednarek left the XI with no word, others moved round): who would stand in the XI
    // but can't today (부상 · 출장 정지 · 대표팀 차출 · 미등록 …), so the board says why it changed
    var miss = [], mseen = {}; sl.forEach(function (s) { var top = pairs.filter(function (p) { return p.s === s && !mseen[p.pl.key]; }).sort(function (a, b) { var up = function (p) { return p.v + ((p.na || (p.pl.raw && (p.pl.raw.injured || p.pl.raw.unavailable))) ? 100 : 0); }; return up(b) - up(a); })[0];   /* tl-miss-v2 (미들즈브러 7/13 프리시즌: all 3 cards said '오늘 못 나와서'): the +100 was read as (v + flag) ? 100 : 0, so every man scored 100 and the first one in the list, often an absent one, was 'the man who would play' */
      if (top && !used[top.pl.key] && !(top.x && top.x.off) && (top.na || (top.pl.raw && top.pl.raw.injured))) { mseen[top.pl.key] = 1; miss.push({ n: top.pl.name, why: top.na || '부상', lab: s.lab }); } });
    return { rows: rows, team: team, weak: weak, xiUsed: used, P: P, pinNo: pinNo, miss: miss };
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
    if (E.miss && E.miss.length) out.push(['warn', '지금 못 나와서 XI가 바뀌었어요', E.miss.slice(0, 4).map(function (m) { return Y.lastName(m.n) + ' (' + m.why + ' · ' + m.lab + ')'; }).join(' · ') + '. 돌아오면 다시 들어가요.']);   // tl-miss-v1
    // tl-sharp-v1 (블랙번 10/9 선덜랜드 0-2: the lab XI started 4 men at ~66% 경기력, FM warned 'may not last', two were poor by HT): a starter
    // under 75% whose spot has a man nearly as good (≤5 points) at 85%+ gets one line. The XI itself is not changed: the swap is FM's to make.
    var shp = function (pl) { var v = pl && pl.raw && pl.raw.sharp; return v != null && !isNaN(+v) ? +v : null; }, low = [];
    R.forEach(function (r) { if (!r.cur) return; var v = shp(r.cur.pl); if (v == null || v >= 75) return; var alt = (r.alt || []).filter(function (a) { var w = shp(a.pl); return w != null && w >= 85 && a.x.f >= r.cur.x.f - 5; })[0];
      low.push({ n: Y.lastName(r.cur.pl.name), v: v, lab: r.s.lab, alt: alt ? Y.lastName(alt.pl.name) + ' ' + shp(alt.pl) + '%' : '' }); });
    low.sort(function (a, b) { return (b.alt ? 1 : 0) - (a.alt ? 1 : 0) || a.v - b.v; });
    if (low.length) { var la = low.filter(function (x) { return x.alt; }); out.push([la.length ? 'warn' : 'info', '경기력이 낮은 선발 ' + low.length + '명', low.slice(0, 4).map(function (x) { return x.n + ' ' + x.v + '%' + (x.alt ? ' → ' + x.alt + ' (' + x.lab + ')' : ''); }).join(' · ') + '. 75% 아래면 오래 못 뛰고 평점이 떨어지기 쉬워요.' + (la.length ? ' 비슷한 선수로 바꾸거나 일찍 교체를 생각해 보세요.' : ' 일찍 교체를 생각해 보세요.')]); }
    var spd = A(cb, ['Pace', 'Acceleration']);
    if (ST.high && spd != null) out.push(spd < 11.5 ? ['warn', '뒷공간 위험', '라인을 높게 서는데 센터백 평균 속도가 ' + spd.toFixed(1) + '예요. 수비 라인을 한 칸 내리거나, 한 명은 커버링 센터백으로 두는 게 안전해요.'] : ['good', '높은 라인 OK', '센터백 평균 속도 ' + spd.toFixed(1) + ' · 뒷공간을 맡겨도 돼요.']);
    var eng = A(out11, ['WorkRate', 'Stamina']);
    if ((t.st === 'press' || t.st === 'possess' || t.st === 'meta') && eng != null) out.push(eng < 12 ? ['warn', '압박 체력 부족', '활동량·체력 평균 ' + eng.toFixed(1) + '예요. 압박 강도를 "보통"으로 하거나 60분 전후 교체를 미리 정해 두세요.'] : ['good', '압박 엔진 충분', '활동량·체력 평균 ' + eng.toFixed(1) + '.']);
    var pas = A(mid.concat(cb), ['Passing', 'FirstTouch', 'Composure']);
    if ((t.st === 'possess' || t.st === 'press') && pas != null && pas < 12) out.push(['warn', '빌드업이 불안해요', '미드필더·센터백 패스·퍼스트 터치·침착성 평균 ' + pas.toFixed(1) + '. "압박 뚫고 나가기" 대신 "보통" 빌드업이 나아요.']);
    var air = A(st, ['Heading', 'JumpingReach', 'Strength']);
    if ((t.st === 'direct' || t.st === 'wide') && air != null) out.push(air < 12 ? ['warn', '박스 안 타깃이 약해요', '공격수 헤딩·점프·몸싸움 평균 ' + air.toFixed(1) + '. 높은 크로스보다 낮은 크로스·컷백이 나아요.'] : ['good', '공중볼 타깃 OK', '공격수 공중볼 평균 ' + air.toFixed(1) + '.']);
    var crs = A(wide, ['Crossing']);
    if (t.st === 'wide' && crs != null && crs < 12) out.push(['warn', '크로스가 약해요', '측면 선수 크로스 평균 ' + crs.toFixed(1) + '. 측면 보강 1순위예요.']);
    var fp = A(R.filter(function (r) { return GROUPS_FRONT.indexOf(r.s.k) >= 0; }), ['Pace', 'Acceleration']);
    if ((t.st === 'counter' || t.st === 'block') && fp != null) out.push(fp < 12.5 ? ['warn', '역습 속도가 느려요', '공격진 속도 평균 ' + fp.toFixed(1) + '. 공격 전환 "역습" 대신 "정비"가 나을 수 있어요.'] : ['good', '역습 속도 충분', '공격진 속도 평균 ' + fp.toFixed(1) + '.']);
    // bus-v1 (FMAX 매치엔진 실측 14,460판, jacob 12-05 "이것들도 고려해바"): sitting deep was the worst choice even for the weaker side;
    // the weak side's best were set-ups that keep three defenders back while attacking.
    if (t.st === 'block' && !(Y.held && Y.held('bus-v1'))) out.push(['warn', '내려앉기는 약팀에게도 손해가 커요', '실측 연구에서 약팀이 내려앉을 때 승점이 가장 낮았어요. 중간 블록에 공격 때도 수비 3명을 남기는 쪽이 나았어요.']);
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
  // res-v1 (jacob 12-08 '결과(xG차)로 점수 매기는 추천'): the fit says what should work, this says what did. Per shape FM filed
  // with each of our competitive matches this season (Y.mcSeason, the same filter the 기록실 uses), the average xG difference;
  // 3+ games before it counts, full weight at 6, at most ±10 points (fit scores sit around 55–70). xG, not goals: less luck.
  function resOf(d) {
    return memo(d, 'res', function () {
      var by = {}, L = []; try { L = Y.mcSeason ? Y.mcSeason(d) : []; } catch (e) { L = []; }
      L.forEach(function (r) {
        var f = formOfStr((Y.recShape && Y.recShape(d, r)) || r.form); if (!FORMS[f]) f = formOfStr(r.form); if (!FORMS[f]) return;   // rec-shape-v1: the shape played, else FM's record
        var h = r.mineHome != null ? !!r.mineHome : r.home === d.club, a = h ? r.hStats : r.aStats, b = h ? r.aStats : r.hStats;
        var o = by[f] || (by[f] = { f: f, n: 0, xn: 0, xd: 0, gf: 0, ga: 0, w: 0, dr: 0, l: 0, ops: [] }), g1 = +(h ? r.hs : r['as']) || 0, g2 = +(h ? r['as'] : r.hs) || 0; o.n++; o.gf += g1; o.ga += g2; if (g1 > g2) o.w++; else if (g1 < g2) o.l++; else o.dr++;
        if (a && b && a.ExpectedGoals != null && b.ExpectedGoals != null) { var xd = (+a.ExpectedGoals || 0) - (+b.ExpectedGoals || 0); o.xn++; o.xd += xd; o.ops.push([h ? r.away : r.home, xd]); }
      });
      Object.keys(by).forEach(function (k) { var o = by[k]; o.x = o.xn ? o.xd / o.xn : null; o.adj = o.xn >= 3 ? Math.max(-10, Math.min(10, Math.round(o.x * 12 * Math.min(1, o.xn / 6)))) : 0; });
      return by;
    });
  }
  function resAdj(d, f) { var o = resOf(d)[f]; return o ? o.adj : 0; }
  function resTxt(o) { return (o.x >= 0 ? '+' : '−') + Math.abs(o.x).toFixed(2); }
  // The 비서's pick for the squad: every style × formation, the eleven's fit and the style's fit together (+ res-v1 real results).
  function recommend(d) {
    if (S.rec && S.rec.d === d) return S.rec.list;
    var list = [];
    STYLE_ORDER.forEach(function (st) {
      Object.keys(FORMS).forEach(function (f) { if (STYLES[st].forms && STYLES[st].forms.indexOf(f) < 0) return; var t = newTactic(f, st), E = evaluate(d, t), sf = styleFit(E, st); if (sf == null) return; list.push({ st: st, form: f, team: E.team, sf: sf, res: resAdj(d, f), score: E.team * 0.6 + sf * 0.4 + resAdj(d, f), weak: E.weak.length }); });
    });
    list.sort(function (a, b) { return b.score - a.score; });
    S.rec = { d: d, list: list };
    return list;
  }

  // ── the 비서's words (no AI): what she says about the tactic in front of her ──
  function say(d, t, E, s) {
    var L = [], j = Y.jos || function (w, a, b) { return w + a; };
    var g = grade(E.team);
    L.push('감독님, ' + esc(t.name) + ' 기준으로 지금 스쿼드 적합도는 <b>' + Math.round(E.team) + '점 (' + g + ')</b>이에요.');
    if (E.weak.length) {
      var w = E.weak.slice(0, 2).map(function (r) { var e = r.ext[0]; return '<b>' + r.s.lab + '</b> ' + roleName(r.r.ip, 1) + ' — ' + (r.cur ? esc(Y.lastName(r.cur.pl.name)) + ' ' + Math.round(r.cur.x.f) + '점' : '맞는 선수 없음') + (e ? ', ' + (e.pl.from === 'youth' ? '🌱 ' : '🔭 ') + esc(Y.lastName(e.pl.name)) + '라면 <b>' + Math.round(e.x.f) + '점</b>' : ''); });
      L.push('약한 자리부터 볼게요. ' + w.join(' · ') + '.');
    } else L.push('약한 자리가 없어요. 이대로 써도 돼요. 👍');
    if (t.my) L.push('감독님 스타일대로 짰어요. 선수단과 안 맞는 곳은 <b>🎨 내 스타일 우선</b> 카드에 조언으로만 적어 뒀어요.');
    // tl-one-rec-v1 (PC 12-09 미들즈브러: chat said 5-4-1 while the list right above ranked it 3rd): one source = w1Top, the same list, same keep rule
    var top = w1Top(d)[0], rec = top && top.x;
    var swc = s && s.use && rec && rec.form !== s.use.form ? switchCost(famOf(d, s)) : 3;   // tl-long-v1: a new shape must beat the familiarity it throws away
    var gap = top ? top.fin - curScore(E, t, d) : 0;
    if (!t.my && rec && (rec.st !== t.st || rec.form !== t.form) && gap >= Math.max(5, swc)) L.push('비서 추천 1위는 <b>' + rec.form + ' ' + STYLES[rec.st].n + '</b>이에요 (종합 ' + Math.round(top.fin) + '점, 지금보다 +' + Math.round(gap) + '). <button type="button" class="tl-link" data-tlrec="' + rec.form + '|' + rec.st + '">그걸로 바꿔 보기</button>');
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
  function aiOn(d) { var A = Y.mods.ai; return !!(C0().ai && A && A.on && A.on(d)); }
  function aiAsk(d, s, q) {
    var A = Y.mods.ai, t = s.cur, E = evaluate(d, t), id = 'tactic.' + Date.now().toString(36);
    var rl = {}; Object.keys(Y.SC_ROLES).forEach(function (k) { var r = Y.SC_ROLES[k]; rl[k] = r[0] + '(' + r[2] + ':' + r[1].join('/') + ')'; });
    var squad = E.P.mine.slice(0, 30).map(function (pl) { var best = null; ['ip'].forEach(function () { Object.keys(Y.SC_ROLES).forEach(function (k) { var r = Y.SC_ROLES[k]; if (r[2] !== 'ip' || !pl.groups.some(function (g) { return r[1].indexOf(g) >= 0; })) return; var f = fitRole(pl, k); if (f != null && (!best || f > best.f)) best = { k: k, f: f }; }); }); return '- ' + pl.name + ' (' + pl.groups.join('/') + (posSides(pl) ? ' · ' + (posSides(pl) === 'L' ? '왼쪽만' : '오른쪽만') : '') + ', ' + (pl.age || '?') + '세' + (pl.raw.injured ? ', 부상' : notAvail(d, pl) ? ', 못 뜀(' + notAvail(d, pl) + ')' : '') + (function () { var fo = formOfPl(d, pl); return fo && fo.n >= 2 ? ', ' + formTxt(fo) : ''; })() + ') 최고 역할 ' + (best ? roleName(best.k) + ' ' + Math.round(best.f) : '-'); });
    var text = ['[지금 전술] ' + (t.name ? '"' + t.name + '" · ' : '') + t.form + ' · ' + STYLES[t.st].n + ' · 적합도 ' + Math.round(E.team),
      slotsOf(t.form).map(function (sl) { var r = E.rows.filter(function (x) { return x.s.id === sl.id; })[0]; return '- ' + sl.id + ' (' + sl.lab + ') 공 있을 때 ' + t.roles[sl.id].ip + ' / 공 없을 때 ' + t.roles[sl.id].oop + (r && r.cur ? ' · ' + r.cur.pl.name + ' ' + Math.round(r.cur.x.f) : ''); }).join('\n'),
      '[포메이션과 자리 이름] ' + Object.keys(FORMS).map(function (f) { return f + ': ' + FORMS[f]; }).join(' | '),
      '[스타일] ' + STYLE_ORDER.map(function (k) { return k + '=' + STYLES[k].n; }).join(', '),
      /* fam-v1 */ '[전술 숙련도 (커뮤니티 엔진 연구, FM27 27.0~27.1)] 공 소유 시 형태·압박 트랩이 가장 중요 (각 시즌 승점 약 3점), 압박 기준선 3순위, 나머지는 1점 안팎이거나 효과 불분명. 전술(모양)을 바꾸면 훈련·경기로 쌓은 몫을 다시 쌓아야 하니, 바꿀 땐 그 비용을 말하고 2~3주 전술 훈련을 늘리라고 하기.',
      /* fmax-v1 */ '[테스트 상위 전술 원리 (FMAX 연구소 27.1.1 756개 · 27.2 182개) — 모양은 익숙한 4백·3백·5백(4-3-3·4-2-3-1·4-4-2·4-1-4-1·3-4-3·3-5-2·5-3-2 등, 2백 같은 특이 모양 금지)을 쓰고 원리만 옮기기, 선수 능력치가 안 되면 맞춰 낮추기] 공 없을 때 5백(4백이면 DM이 드로핑 수비형 미드로 센터백 자리) · 풀백 둘 다 공 있을 때 윙백처럼 높게 · CM은 채널 미드필더 · 측면은 인사이드 포워드 · GK 볼 플레잉→스위퍼 · CB 볼 플레잉 · 공격적 · 더 직선적 · 템포 아주 빠르게 · 아주 좁게 · 드리블 장려 · 공간으로 패스 · 중거리 줄이기 · 수비 전환 재정비 · 뺏었을 때 진형 유지 · 압박 기준선 높게 + 수비 라인 낮게 · 압박 훨씬 더 자주(체력 13↑) · 크로스 허용 · 적극 태클',
      '[FM27 화면에 나오는 말 (대답에 이 말만 쓰기)] 플레이 성향: 극단적 수비형 · 수비형 · 신중형 · 일반형 · 지배형 · 공격형 · 극단적 공격형 | 팀 지침 공 소유 시: 패스 방식 · 템포 · 공격 폭 · 공격 전환 · 창조성 · 시간 보내기 · 중거리 슛 · 크로스 스타일 · 드리블 · 공격 가담 · 빌드업 전술 · 골킥 · 골키퍼 배급 | 공 미소유 시: 압박 기준선 · 수비 라인 · 수비 라인 행동 · 압박 실행 · 수비 전환 · 태클 · 골키퍼 짧은 볼 배급 · 압박 트랩 · 크로스 플레이',   // fm-names-v1
      '[역할 키 (이름)] ' + Object.keys(rl).map(function (k) { return k + '=' + Y.SC_ROLES[k][0]; }).join(', '),
      '[스타일 키워드 (kw에 이 id만)] ' + KW.map(function (k) { return k.id + '=' + k.n; }).join(', ') + (t.my ? ' · 지금 고른 것: ' + t.my.k.join(', ') : ''),
      '[FM27 자리별로 고를 수 있는 역할 (이것만 쓰기)] ' + Object.keys(SLOT_ROLES).map(function (kd) { return kd + ' ip:' + slotRoles(kd, 'ip').join('/') + ' oop:' + slotRoles(kd, 'oop').join('/'); }).join(' | '),
      '[우리 선수단 (보이는 능력치로 본 최고 역할)]', squad.join('\n'),
      '[FM 지금 선발 11명 (감독이 고른 자리)] ' + (function () { var m = luMap(d), k = Object.keys(m); return k.length ? k.map(function (n) { return n + ' ' + m[n]; }).join(', ') : '(모름)'; })(),
      '[다음 경기 (FM 일정)] ' + (function () { var n = nextGame(d); return n ? String(n.date || '').slice(0, 10) + ' ' + (n.home ? '홈' : '원정') + ' vs ' + n.opp + (n.comp ? ' (' + n.comp + ')' : '') + ' · 감독이 홈/원정을 다르게 말해도 이 일정이 맞아요' : '(없음)'; })(),
      '[오늘 FM 날짜] ' + String(d.gameDate || '').slice(0, 10), '[지금 부상자] ' + (E.P.mine.filter(function (pl) { return pl.from === 'sq' && pl.raw && pl.raw.injured; }).map(function (pl) { return pl.name; }).join(', ') || '없음'),
      '[지난 대화 (이번 주)]', s.chat.filter(function (m) { return chatFresh(d, m); }).slice(-6).map(function (m) { return (m.w === 'me' ? '감독: ' : '비서: ') + String(m.t).replace(/<[^>]+>/g, ''); }).join('\n') || '(없음)',
      '[감독의 말]', q].join('\n');
    var task = '너는 감독의 전속 비서야. FM27 전술을 같이 짜고 있어. 감독이 원하는 스타일을 말하면 그 스타일이 먼저야: 선수단과 조금 안 맞아도 감독이 말한 역할·지침은 바꾸지 말고 그대로 넣고, 안 맞는 자리는 text에서 "이 자리엔 이런 선수가 필요해요"로 짧게 짚어. 감독 말에 맞는 [스타일 키워드]를 kw에 넣어 (없으면 빈 배열). 감독의 말에 맞춰 전술을 새로 짜거나 [지금 전술]을 고쳐. 포메이션은 [포메이션과 자리 이름]에 있는 것만, 역할은 [역할 키]의 키만 써. 자리마다 공 있을 때(ip) 역할 하나와 공 없을 때(oop) 역할 하나를 줘(ip 칸엔 ip 역할, oop 칸엔 oop 역할). 선수단 능력치와 최근 폼(최근 경기 평점·골, 친선 포함)을 같이 보고 누가 어디 맞는지 짚어. 최근 폼이 좋은 선수를 선발에서 빼면 왜 뺐는지 한 문장으로 꼭 말해. 숨은 능력치나 지어낸 숫자는 쓰지 마. 부상은 [지금 부상자]만 믿어 (예전 대화에 나온 부상은 이미 나았을 수 있어). 짧고 다정한 존댓말. 포메이션이 그대로면 전술 이름은 바꾸지 말고 [지금 전술] 이름을 그대로 써.'
      + ' text에서 선수 이름을 말하면 그 선수는 xi에도 같은 자리로 꼭 넣고, 11자리 xi를 다 채워. [왼쪽만·오른쪽만] 표시된 선수는 반대쪽 풀백·윙백에 넣지 말고, GK와 좌우 풀백·윙어는 특별한 이유가 없으면 [FM 지금 선발 11명]의 자리와 같은 쪽으로 세워. 상대 맞춤 추천이 능력치 기준 최고 전술과 다르면 text에 왜 다른지 한 문장 넣어.\n출력은 아래 모양의 JSON 하나만. 키 이름은 그대로, 값은 한국어로.\n{ "text": "비서의 대답 2~4문장", "form": "포메이션", "style": "스타일 키", "name": "전술 이름 (짧게)", "roles": { "자리 이름(예: D_L)": ["ip 역할 키", "oop 역할 키"] }, "xi": { "자리 이름": "그 자리에 세울 선수 이름 (text에서 말한 자리와 똑같이)" }, "ti": { "ip": [["항목","값"]], "tr": [["항목","값"]], "oop": [["항목","값"]] }, "kw": ["스타일 키워드 id"], "follow": ["이어서 물어볼 짧은 말 2~3개"] }';
    A.ask(d, id, task, text, '비서 전술');
    S.pend = id; s.pend = id; delete s.late; save(d, s);
  }
  function aiTake(d, s) {
    var A = Y.mods.ai, id = s.pend; if (!id || !A || !A.get) return false;
    var p = A.get(d, id); if (!p || !p.o) { var age = Date.now() - parseInt(id.split('.')[1], 36); if ((A.chatState && !A.chatState(id) && age > 15000) || age > 240000) { s.late = id; delete s.pend; S.pend = null; s.chat.push({ w: 'co', t: '(AI 답이 4분 넘게 안 와요. 늦게라도 오면 여기 바로 붙여 줄게요 (15분까지). 급하면 아래 빠른 버튼은 바로 답해요.)' }); save(d, s); return true; } return false; }
    // tl-name-v1 (PC 12-05: '측면을 여는 역습' → '중원 경유 역습' → '왼쪽 안쪽 침투' without a word): same formation = same name; a new
    // formation may take the 비서's name, and the chat says so.
    var o = p.o, form = FORMS[o.form] ? o.form : s.cur.form, st = STYLES[o.style] ? o.style : s.cur.st, nm0 = s.cur && s.cur.name, nm1 = String(o.name || '').slice(0, 30) || null;
    var keepNm = !!(nm0 && s.cur.form === form), t = newTactic(form, st, keepNm ? nm0 : nm1);
    if (o.xi && typeof o.xi === 'object') { var pin = {}; slotsOf(form).forEach(function (sl) { var w = o.xi[sl.id]; if (typeof w === 'string' && w.trim()) pin[sl.id] = w.trim().slice(0, 40); }); if (Object.keys(pin).length) t.pin = pin; }
    if (o.roles && typeof o.roles === 'object') slotsOf(form).forEach(function (sl) { var r = o.roles[sl.id]; if (Array.isArray(r)) { var ip = slotRoles(sl.k, 'ip').indexOf(r[0]) >= 0 ? r[0] : null, op = slotRoles(sl.k, 'oop').indexOf(r[1]) >= 0 ? r[1] : null; if (ip) t.roles[sl.id].ip = ip; if (op) t.roles[sl.id].oop = op; } });
    if (o.ti && typeof o.ti === 'object') { var ti = {}; ['ip', 'tr', 'oop'].forEach(function (k) { if (Array.isArray(o.ti[k])) ti[k] = o.ti[k].filter(function (x) { return Array.isArray(x) && x.length >= 2; }).slice(0, 8).map(function (x) { return [String(x[0]).slice(0, 20), String(x[1]).slice(0, 30)]; }); }); if (ti.ip || ti.tr || ti.oop) { var base = STYLES[st].ti; ['ip', 'tr', 'oop'].forEach(function (k) { var L2 = base[k].map(function (x) { return x.slice(); }); (ti[k] || []).forEach(function (x) { var hit = L2.filter(function (y) { return y[0] === x[0]; })[0]; if (hit) hit[1] = x[1]; else L2.push(x); }); ti[k] = L2.slice(0, 8); }); t.ti = ti; } }
    var kw2 = Array.isArray(o.kw) ? kwClean(o.kw.map(String)) : [];
    if (kw2.length) { var R0 = o.roles && typeof o.roles === 'object' ? JSON.stringify(t.roles) : null, T0 = t.ti; kwApply(t, kw2); if (R0) t.roles = JSON.parse(R0); if (T0) t.ti = T0; t.my = { k: kw2, src: 'ai' }; S.kw = kw2.slice(); }
    var rn = !keepNm && nm0 && t.name && t.name !== nm0 ? ' <small class="tl-rn">전술 이름: ' + esc(nm0) + ' → <b>' + esc(t.name) + '</b> (포메이션이 바뀌어서)</small>' : '';
    push(s, t); s.chat.push({ w: 'co', t: esc(String(o.text || '전술을 짰어요.')) + rn, ai: 1, follow: Array.isArray(o.follow) ? o.follow.slice(0, 3).map(String) : [] });
    delete s.pend; S.pend = null; save(d, s); return true;
  }
  function pendTick() {
    clearTimeout(S.pendT); S.pendT = setTimeout(function () {
      var v = document.getElementById('view-tactic'), d = Y.state.data; if (!v || !v.classList.contains('on') || !d) return;
      var s = load(d); if (!s.pend) return; if (aiTake(d, s)) { redraw(); return; }
      var b = v.querySelector('.tl-el'), t = Math.round((Date.now() - parseInt(String(s.pend).split('.')[1], 36)) / 1000); if (b) b.textContent = t + '초' + (t >= 60 ? ' · 오래 걸리네요' : ''); pendTick();
    }, 3000);
  }
  function push(s, t) { s.prev = s.cur; s.cur = t; delete s.auto; }
  function talk(d, q) {
    q = String(q || '').trim(); if (!q) return;
    var s = load(d); s.chat.push({ w: 'me', t: esc(q) });
    if (q.length <= 24 && talkQuick(d, s, q)) { save(d, s); redraw(); return; }
    if (aiOn(d) && C0().ai && !s.pend) { save(d, s); aiAsk(d, s, q); return; }
    var o = parseText(q), t = s.cur, kw = parseKw(q);
    if (t.my && !kw.length && o.form && !o.st) { push(s, compose(t.my.k, o.form, t.st, t.my.src)); s.chat.push({ w: 'co', t: '키워드는 그대로 두고 <b>' + o.form + '</b>' + (/[013678]$/.test(o.form) ? '으로' : '로') + ' 바꿨어요.' }); save(d, s); redraw(); return; }
    if (kw.length >= 2 || (kw.length && t.my)) {
      var ids = kwClean((t.my && !/새로|처음부터|다시\s*짜/.test(q) ? t.my.k : []).concat(kw)), f2 = o.form || (o.rec ? kwForm(d, ids, t.st) : t.form);
      push(s, compose(ids, f2, t.st, 'chat')); S.kw = s.cur.my.k.slice(); var E2 = evaluate(d, s.cur), A2 = myAdvice(s.cur, E2);
      s.chat.push({ w: 'co', t: '말씀하신 대로 <b>' + esc(ro(s.cur.my.k.map(function (id) { return KWI[id].n; }).join(' · '))) + '</b> 짰어요 (' + f2 + ', 바탕 ' + STYLES[s.cur.st].n + '). 스타일은 그대로 두고, ' + (A2.length || E2.weak.length ? '선수단과 안 맞는 곳 ' + (A2.length + Math.min(3, E2.weak.length)) + '개는 🎨 카드에 조언으로만 적어 뒀어요.' : '선수단과 부딪히는 곳은 없어요.') });
      save(d, s); redraw(); return;
    }
    if (o.rec && !o.form && !o.st) { var r = (w1Top(d)[0] || {}).x; if (r) { push(s, newTactic(r.form, r.st)); s.chat.push({ w: 'co', t: '지금 스쿼드엔 <b>' + r.form + ' ' + STYLES[r.st].n + '</b>이 제일 잘 맞아요. 선수 적합도 ' + Math.round(r.team) + '점, 스타일 궁합 ' + Math.round(r.sf) + '점이에요.' }); } }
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

  // ── 비서 추천 1: team instructions fitted to our players (the style's list, with the rows the squad argues against changed) ──
  function avgOf(rows, attrs) { var s = 0, n = 0; rows.forEach(function (r) { if (!r.cur) return; attrs.forEach(function (a) { var v = r.cur.pl.attrs[a]; if (v != null) { s += v; n++; } }); }); return n ? s / n : null; }
  function tiAdvice(t, E) {
    var base = t.ti || STYLES[t.st].ti, out = {}, R = E.rows;
    ['ip', 'tr', 'oop'].forEach(function (k) { out[k] = (base[k] || STYLES[t.st].ti[k]).map(function (x) { return [x[0], x[1]]; }); });
    var set = function (g, name, val, why) { var row = out[g].filter(function (x) { return x[0] === name; })[0]; if (!row) { row = [name, val]; out[g].push(row); } else if (row[1] === val) return; else { row[2] = row[1]; row[1] = val; } row[3] = why; };
    var get = function (g, name) { var row = out[g].filter(function (x) { return x[0] === name; })[0]; return row ? row[1] : ''; };
    var cb = R.filter(function (r) { return r.s.k === 'CB'; }), out11 = R.filter(function (r) { return r.s.k !== 'GK'; }), st = R.filter(function (r) { return r.s.k === 'ST'; });
    var front = R.filter(function (r) { return GROUPS_FRONT.indexOf(r.s.k) >= 0; }), wide = R.filter(function (r) { return /FB|WB|WM|W/.test(r.s.k) && r.s.side !== 'C'; }), gk = R.filter(function (r) { return r.s.k === 'GK'; });
    var spd = avgOf(cb, ['Pace', 'Acceleration']), eng = avgOf(out11, ['WorkRate', 'Stamina']), pas = avgOf(R.filter(function (r) { return /CB|DM|CM/.test(r.s.k); }), ['Passing', 'FirstTouch', 'Composure']);
    var air = avgOf(st, ['Heading', 'JumpingReach']), fp = avgOf(front, ['Pace', 'Acceleration']), crs = avgOf(wide, ['Crossing']), kick = avgOf(gk, ['Kicking', 'Passing']), cre = avgOf(R.filter(function (r) { return /CM|AM|W/.test(r.s.k); }), ['Vision', 'Flair']);
    if (spd != null && spd < 11.5 && /높게/.test(get('oop', '수비 라인'))) set('oop', '수비 라인', '보통', '센터백 평균 속도 ' + spd.toFixed(1) + ' · 뒷공간을 줄여요');
    if (spd != null && spd >= 14 && /낮게|보통/.test(get('oop', '수비 라인')) && t.st !== 'block' && t.st !== 'meta') set('oop', '수비 라인', '약간 높게', '센터백 평균 속도 ' + spd.toFixed(1) + ' · 라인을 올려도 버텨요');
    if (eng != null && eng < 12 && /더 자주/.test(get('oop', '압박 강도'))) set('oop', '압박 강도', '보통', '활동량·체력 평균 ' + eng.toFixed(1) + ' · 70분 넘기면 무너져요');
    if (eng != null && eng >= 14.5 && /보통|덜/.test(get('oop', '압박 강도'))) set('oop', '압박 강도', '더 자주', '활동량·체력 평균 ' + eng.toFixed(1) + ' · 더 뛸 수 있어요');
    if (pas != null && pas < 12 && /뚫고/.test(get('ip', '빌드업'))) set('ip', '빌드업', '보통', '센터백·미드 패스·터치·침착성 평균 ' + pas.toFixed(1));
    if (pas != null && pas >= 14.5 && !/뚫고/.test(get('ip', '빌드업')) && t.st !== 'direct') set('ip', '빌드업', '압박 뚫고 나가기', '뒤쪽 패스 평균 ' + pas.toFixed(1) + ' · 짧게 풀 수 있어요');
    if (air != null && air >= 14 && /낮은/.test(get('ip', '크로스'))) set('ip', '크로스', '섞어서 · 높은 크로스 포함', '공격수 헤딩·점프 평균 ' + air.toFixed(1));
    if (air != null && air < 11 && /높/.test(get('ip', '크로스'))) set('ip', '크로스', '낮은 크로스 · 컷백', '공격수 헤딩·점프 평균 ' + air.toFixed(1) + ' · 높은 공은 손해예요');
    if (crs != null && crs < 11 && /자주/.test(get('ip', '크로스'))) set('ip', '크로스', '덜 자주 · 안으로 들어오기', '측면 크로스 평균 ' + crs.toFixed(1));
    if (fp != null && fp >= 14 && !/뒷공간/.test(get('ip', '최종 3분의1'))) set('ip', '최종 3분의1', '뒷공간 공략', '공격진 속도 평균 ' + fp.toFixed(1));
    if (fp != null && fp >= 14 && !/역습/.test(get('tr', '공격 전환')) && t.st !== 'meta') set('tr', '공격 전환', '역습', '공격진 속도 평균 ' + fp.toFixed(1) + ' · 뺏자마자 달려요');
    if (fp != null && fp < 11.5 && /역습/.test(get('tr', '공격 전환'))) set('tr', '공격 전환', '정비', '공격진 속도 평균 ' + fp.toFixed(1) + ' · 역습보다 다시 세팅');
    if (kick != null && kick < 10.5 && /짧게/.test(get('tr', '골키퍼'))) set('tr', '골키퍼', '길게 · 측면으로', '골키퍼 킥·패스 평균 ' + kick.toFixed(1));
    if (cre != null && cre >= 14.5 && !/자유/.test(get('tr', '창조성'))) set('tr', '창조성', '자유롭게', '미드·공격진 시야·창조성 평균 ' + cre.toFixed(1));
    if (cre != null && cre < 11 && /자유/.test(get('tr', '창조성'))) set('tr', '창조성', '단순하게', '미드·공격진 시야·창조성 평균 ' + cre.toFixed(1));
    // FM27 tests (FM-Arena · metaFM · fmscout ablation, 27.1.x): hard tackling and fewer long shots pay; 27.1.1 gives fewer yellows.
    var bite = avgOf(out11, ['Tackling', 'Aggression']);
    if (bite != null && bite >= 11 && /서서|보통/.test(get('oop', '태클'))) set('oop', '태클', '강하게 태클하라', '태클·적극성 평균 ' + bite.toFixed(1) + ' · 테스트에서 끄면 경기당 xG차 −0.46 (27.1.1은 옐로카드도 줄었어요)');
    var lsh = avgOf(R.filter(function (r) { return /CM|AM|W|ST/.test(r.s.k); }), ['LongShots']);
    if (lsh != null && lsh < 14 && /보통|자주/.test(get('ip', '중거리 슛'))) set('ip', '중거리 슛', '자제', '중거리 평균 ' + lsh.toFixed(1) + ' · 상위 테스트 전술 대부분이 줄여요');
    if (eng != null && eng < 12 && /아주 빠르게/.test(get('ip', '템포'))) set('ip', '템포', '빠르게', '활동량·체력 평균 ' + eng.toFixed(1) + ' · 아주 빠른 템포는 후반에 무너져요');
    if (/낮은 블록/.test(get('oop', '수비 형태')) && t.st !== 'block') set('oop', '수비 형태', '중간 블록', '테스트: 낮은 블록 + 재정비는 강등권 성적 · 중간 블록 + 보통 라인이 약팀에도 나아요');
    /* meta-tip-v1: tested meta values go straight into the default when the squad can carry them (block style keeps its own shape) */
    if (C0().meta && t.st !== 'block') {
      /* fmax-v1: FMAX 연구소 756개 (27.1.1) — 4백 271개 중 재정비 68.9점 vs 역압박 61.9 · 진형 유지 69.1 vs 역습 61.3 · 크로스 허용 68.8 vs 막기 59.9 · 낮은 라인 69.2 vs 높은 61.1 */
      if (t.st !== 'wide' && (air == null || air < 14) && /높/.test(get('ip', '크로스'))) set('ip', '크로스', '낮은 크로스 · 컷백', '테스트: 상위 전술 대부분 낮은 크로스' + (air != null ? ' · 공격수 헤딩·점프 ' + air.toFixed(1) : ''));
      if (/^적극/.test(get('oop', '크로스 막기')) && t.st !== 'wide') set('oop', '크로스 막기', '크로스 허용', 'FMAX 상위 50개 전부 크로스 허용 · 막으러 나가면 박스 안이 비어요');
      if (t.st === 'meta' && /높/.test(get('oop', '압박 기준선')) && /높/.test(get('oop', '수비 라인'))) set('oop', '수비 라인', '낮게', 'FMAX 상위 전술: 앞에서 세게 누르고 라인은 낮게 (뒷공간을 안 줘요)');
      if (t.st === 'meta' && eng != null && eng < 11.5 && /훨씬 더 자주/.test(get('oop', '압박 강도'))) set('oop', '압박 강도', '더 자주', '활동량·체력 평균 ' + eng.toFixed(1) + ' · 상위 전술만큼 누르면 70분에 지쳐요');
    }
    return out;
  }
  // ── 비서 추천 2: player instructions for the man in each slot (at most two, from his strongest and weakest numbers) ──
  // EF-5: fill only with groups confirmed in ef-pi-probe.txt. Word -> [phase, group].
  var FM_PI_GROUP = {};
  var piCache = { key: '', at: 0, slots: null };
  function piRead(d) {
    if (!Object.keys(FM_PI_GROUP).length) return;
    var k = [d.career, d.club, d.gameDate].join('|'), now = Date.now(), m = (d.liveMatch || {}).match;
    if (k !== piCache.key) piCache = { key: k, at: 0, slots: null };
    if (m && m.live && !m.done || piCache.busy || now - piCache.at < 15000) return;
    var c = piCache; c.busy = true;
    function finish(j) {
      if (c !== piCache) return;
      c.busy = false; c.at = Date.now();
      var slots = j && j.ok === true && Array.isArray(j.slots) ? j.slots : null;
      if (JSON.stringify(slots) === JSON.stringify(c.slots)) return;
      c.slots = slots;
      if (Y.state.view === 'tactic') redraw();
    }
    try {
      fetch('/api/tactics/pilocks', { cache: 'no-store' }).then(function (res) {
        return res.ok ? res.json() : null;
      }).then(finish, function () { finish(null); });
    } catch (e) { finish(null); }
  }
  function piIndex(r) {
    // TeamSelectionIndex is not left-to-right drawing order. Resolve the same slot in both phases.
    if (Number.isInteger(r.fmI)) return r.fmI;
    function find(list, pos, index) {
      var hits = (list || []).filter(function (x) {
        var p = x && fmPos(x[pos]); return p && p.row + '_' + p.lane === r.s.id;
      });
      return hits.length === 1 && Number.isInteger(hits[0][index]) ? hits[0][index] : null;
    }
    var d = Y.state.data || {}, j = FMT.j, i = null;
    if (j && j.at === String(d.gameDate || '').slice(0, 10)) i = find(j.men, 'ipPos', 'i');
    return i == null ? find(d.lineup, 'pos', 'index') : i;
  }
  function piValue(i, word) {
    if (!Object.prototype.hasOwnProperty.call(FM_PI_GROUP, word)) return null;
    var spec = FM_PI_GROUP[word];
    if (!spec || !Number.isInteger(i) || i < 0 || i > 10 || !piCache.slots) return null;
    var slot = piCache.slots.find(function (s) { return s && s.i === i; });
    var group = slot && slot[spec[0]], locked = group && group[spec[1]];
    return typeof locked === 'boolean' ? locked : null;
  }
  function piPicker(r) {
    if (!piCache.slots || !Object.keys(FM_PI_GROUP).length || !C0().pi || !r.cur) return '';
    var i = piIndex(r), opts = Object.keys(FM_PI_GROUP).filter(function (w) { return piValue(i, w) != null; });
    if (!opts.length) return '';
    return '<div class="ef-p7" data-tlpi-box><select aria-label="' + esc(r.s.lab) + ' 개인 지침 확인" data-tlpi="' + i
      + '"><option value="">개인 지침 확인</option>' + opts.map(function (w) {
        return '<option value="' + esc(w) + '">' + esc(w) + '</option>';
      }).join('') + '</select> <small role="status"></small></div>';
  }
  function piCheck(el) {
    var lock = piValue(+el.getAttribute('data-tlpi'), el.value);
    var status = el.nextElementSibling;
    if (lock === true) {
      status.innerHTML = '<span class="ef-lock-tag"><svg aria-hidden="true" width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3">'
        + '<rect x="2.2" y="5.5" width="7.6" height="5.2" rx="1.2"/><path d="M4 5.5V3.8a2 2 0 1 1 4 0v1.7"/></svg>FM에서 못 고름</span>';
    } else status.textContent = lock === false ? '고를 수 있음' : '';
  }
  function piFor(r) {
    var c = r.cur; if (!c) return []; var a = c.pl.attrs, ip = r.r.ip, op = r.r.oop, k = r.s.k, L = [];
    var v = function (n) { return a[n] == null ? 10 : a[n]; }, add = function (t, why) { if (L.length < 2 && (!FM_PI_GROUP[t] || piValue(piIndex(r), t) !== true) && !L.some(function (x) { return x[0] === t; })) L.push([t, why]); };
    if (k === 'GK') { if (v('Kicking') >= 14 && v('Passing') < 13) add('길게 배급', '킥 ' + v('Kicking')); else if (v('Passing') >= 13) add('센터백에게 짧게', '패스 ' + v('Passing')); if (v('RushingOut') >= 14) add('더 자주 뛰쳐나오기', '튀어나오기 ' + v('RushingOut')); return L; }
    if (/W|WM|AM|ST/.test(k) && v('Dribbling') >= 14) add('더 자주 드리블', '드리블 ' + v('Dribbling'));
    if (/FB|WB|W|WM/.test(k) && v('Crossing') >= 14 && !/n_if|n_isw|n_invfb|n_ifb|n_iwb|n_invwb/.test(ip)) add('더 자주 크로스', '크로스 ' + v('Crossing'));
    if (/AM|W|ST|CM/.test(k) && v('LongShots') >= 14) add('중거리 슛 더 자주', '중거리 슛 ' + v('LongShots'));
    if (/AM|W|ST/.test(k) && v('LongShots') <= 9) add('중거리 슛 자제', '중거리 슛 ' + v('LongShots'));
    if (/DM|CM|AM/.test(k) && v('Passing') >= 15 && v('Vision') >= 14) add('더 위험한 패스', '패스 ' + v('Passing') + ' · 시야 ' + v('Vision'));
    if (k === 'ST' && v('Pace') >= 15) add('뒷공간 침투 더 자주', '속도 ' + v('Pace'));
    if (k === 'ST' && v('Strength') >= 15 && v('Heading') >= 14) add('공중볼 받기', '몸싸움 ' + v('Strength') + ' · 헤딩 ' + v('Heading'));
    if (/CB|DM|FB|WB/.test(k) && v('Tackling') >= 15 && v('Aggression') >= 13) add('더 세게 태클', '태클 ' + v('Tackling'));
    if (/CB|DM|FB|WB|CM/.test(k) && v('Tackling') <= 9) add('태클 자제', '태클 ' + v('Tackling'));
    if (/CB/.test(k) && v('Composure') <= 10 && /n_bpcb/.test(ip)) add('안전하게 패스', '침착성 ' + v('Composure') + ' · 볼 플레잉은 위험해요');
    if (/n_p/.test(op) && v('Stamina') <= 10) add('압박 덜 하기', '체력 ' + v('Stamina'));
    if (/FB|WB/.test(k) && /n_awb|n_wbip/.test(ip) && v('Pace') <= 10) add('전진 자제', '속도 ' + v('Pace'));
    if (/CB|DM/.test(k) && v('Marking') >= 15) add('밀착 마크', '대인 마크 ' + v('Marking'));
    return L;
  }
  // ── 비서 추천 3: the kind of player a weak slot needs (the role's key numbers, the target and how far our man is) ──
  function typeFor(r, team) {
    var R1 = Y.SC_ROLES[r.r.ip] || [], R2 = Y.SC_ROLES[r.r.oop] || [], keys = [];
    (R1[3] || []).slice(0, 4).concat((R2[3] || []).slice(0, 2)).forEach(function (a) { if (keys.indexOf(a) < 0) keys.push(a); });
    var tgt = Math.max(13, Math.min(16, Math.round(team / 100 * 19 + 1) + 3)), c = r.cur;
    var rows = keys.slice(0, 6).map(function (a) { var now = c && c.pl.attrs[a] != null ? c.pl.attrs[a] : null; return { a: a, ko: Y.attrKo ? Y.attrKo(a) : a, now: now, tgt: tgt, gap: now == null ? null : tgt - now }; });
    var age = c && c.pl.age >= 30 ? '25세 이하' : c && c.pl.age && c.pl.age <= 21 ? '경험 있는 24~28세' : '';
    var hit = r.ext[0] || null;
    return { r: r, name: roleName(r.r.ip, 1) + ' + ' + roleName(r.r.oop, 1), rows: rows, age: age, hit: hit, tgt: tgt };
  }
  // ── 움직임: where each role goes with the ball and without it (pitch %, from FM27's role descriptions; a sketch, not the match engine) ──
  // [dx toward the touchline (+) / the middle (-), dy up the pitch (+)]
  var MOVE_IP = { n_awb: [3, 30], n_wbip: [2, 18], n_fbip: [1, 14], n_plwb: [-6, 18], n_ifb: [-10, 1], n_invfb: [-22, 14], n_iwb: [-20, 20], n_invwb: [-22, 30], n_ocb: [6, 20], n_acb: [0, 14], n_wcb: [8, 8], n_bpcb: [3, 2], n_nncb: [2, 0],
    n_bpgk: [0, 4], n_lhk: [0, 2], n_nngk: [0, 0], n_hb: [0, -12], n_dlp: [0, -2], n_dmip: [0, 2], n_mpm: [0, 10], n_b2b: [0, 22], n_b2bp: [0, 16], n_chm: [8, 18], n_cmip: [0, 8], n_wcm: [10, 4],
    n_wmip: [2, 12], n_wgip: [3, 12], n_if: [-20, 12], n_isw: [-16, 8], n_hsw: [-12, 6], n_iow: [-14, 4], n_wf: [-8, 16], n_wpm: [-14, -4], n_amip: [0, 6], n_ap: [0, 2], n_fr: [10, 4],
    n_cfip: [0, 2], n_f9: [0, -14], n_dlf: [0, -10], n_tgf: [0, 0], n_pch: [0, 3], n_chf: [12, 2], n_hsf: [10, 0], n_ss: [0, -6] };
  var MOVE_OOP = { n_pfb: [0, 6], n_pwb: [0, 8], n_hfb: [-4, -2], n_hwb: [-4, -6], n_fb: [0, 0], n_wb: [0, -2], n_swcb: [4, 4], n_cwcb: [2, -4], n_scb: [0, 6], n_ccb: [0, -5], n_cb: [0, 0], n_skp: [0, 6], n_gk: [0, 0],
    n_sdm: [0, -4], n_ddm: [0, -12], n_pdm: [0, 8], n_wcdm: [8, -3], n_dm: [0, 0], n_pcm: [0, 10], n_scm: [0, -6], n_wccm: [9, -4], n_cm: [0, 0],
    n_twm: [0, -18], n_wowm: [2, 6], n_wm: [0, -10], n_twg: [0, -18], n_wowg: [2, 6], n_wg: [0, -10], n_tam: [0, -14], n_coam: [0, 4], n_soam: [12, 2], n_am: [0, -6], n_tcf: [0, -12], n_cocf: [0, 2], n_socf: [14, 0], n_cf: [0, -4] };
  function posFor(s, mv, shift) {
    if (!mv) mv = [0, 0]; var out = s.side === 'L' ? -1 : s.side === 'R' ? 1 : 0, dx = mv[0];
    if (!out) { dx = mv[0] > 0 ? (s.lane === 'LC' ? -1 : s.lane === 'RC' ? 1 : 0) * mv[0] * 0.7 : mv[0] < 0 ? 0 : 0; out = 1; }
    var x = s.x + (s.side === 'C' ? dx : out * dx), y = s.y - mv[1] - shift;
    return [Math.max(5, Math.min(95, x)), Math.max(6, Math.min(90, y))];
  }
  function moves(t, ti) {
    var line = (ti.oop.filter(function (x) { return x[0] === '수비 라인'; })[0] || [])[1] || '보통', block = (ti.oop.filter(function (x) { return x[0] === '수비 형태'; })[0] || [])[1] || '';
    var oopShift = /낮은 블록|^낮게/.test(block + ' ' + line) ? -10 : /높게/.test(line) ? 4 : 0, ipShift = t.st === 'block' ? 2 : t.st === 'counter' ? 4 : 8;
    var M = {};
    slotsOf(t.form).forEach(function (s) { var r = t.roles[s.id]; M[s.id] = { b: [s.x, s.y], i: posFor(s, MOVE_IP[r.ip], s.k === 'GK' ? 0 : ipShift), o: posFor(s, MOVE_OOP[r.oop], s.k === 'GK' ? 0 : oopShift) }; });
    // my-tac-v1: FM's own tactic stands where FM puts each man in and out of possession (its two shapes), the role's movement on top
    if (t.fmXY) { var XYo = Object.keys(t.fmXY).map(function (k) { return t.fmXY[k].o; }), XYi = Object.keys(t.fmXY).map(function (k) { return t.fmXY[k].i; }); slotsOf(t.form).forEach(function (s) { var q = t.fmXY[s.id], r = t.roles[s.id]; if (!q) return; var at = function (pp, L) { return { x: laneX(pp, L), y: rowY(pp, L), k: s.k, lane: pp.lane, side: pp.lane.charAt(0) === 'L' ? 'L' : pp.lane.charAt(0) === 'R' ? 'R' : 'C' }; };
      if (q.o) M[s.id].o = posFor(at(q.o, XYo), null, s.k === 'GK' ? 0 : oopShift); if (q.i) M[s.id].i = posFor(at(q.i, XYi), MOVE_IP[r.ip], s.k === 'GK' ? 0 : ipShift); var ib = t.fmBase === 'i', qb = ib ? q.i || q.o : q.o || q.i, Lb = ib ? XYi : XYo; M[s.id].b = qb ? [laneX(qb, Lb), rowY(qb, Lb)] : M[s.id].b; }); }
    // tl-twg-v1 (jacob 12-06 "4231 수비때는 양 윙이 하나씩 내려온걸로"): a tracking winger drops to the next line below him, as in FM
    // (4-2-3-1 → 4-4-1-1 beside the DMs; 4-3-3 → 4-1-4-1 beside the CMs), not a fixed distance that left him between lines
    var SL = slotsOf(t.form); SL.forEach(function (s) { var r = t.roles[s.id]; if (s.k !== 'W' || (r.oop !== 'n_twg' && r.oop !== 'n_wg')) return; var below = SL.filter(function (x) { return x.y > s.y && x.k !== 'GK'; }).map(function (x) { return x.y; }).sort(function (a, c) { return a - c; })[0]; if (below == null || below >= 72) return; var ny = below - oopShift; if (r.oop === 'n_wg') ny = Math.min(ny, s.y + 16 - oopShift); M[s.id].o = [M[s.id].o[0], Math.max(M[s.id].o[1], Math.min(90, ny))]; });
    // tsim-v1 (jacob 12-10 '그림대로 ①②③'): mod-tacsim adds 빌드업 (u), moves men a team-mate's role pushes and says why; without it
    // u = halfway to 공 있을 때, so the 4-step bar draws exactly like the old 3-step one
    var TS = Y.mods.tacsim; moves.info = null;
    if (TS && !t.fmXY) { try { moves.info = TS.chain(t, SL, M); } catch (e) { Y.diag && Y.diag('tactic.tsim', e); moves.info = null; } }
    Object.keys(M).forEach(function (id) { var m = M[id]; if (!m.u) m.u = [(m.b[0] + m.i[0]) / 2, (m.b[1] + m.i[1]) / 2]; });
    // keep men from standing on each other: push close pairs apart (sideways when side by side, up/down when in one lane)
    ['i', 'o', 'u'].forEach(function (k) {
      var ids = Object.keys(M);
      for (var it = 0; it < 12; it++) ids.forEach(function (a, i) { ids.slice(i + 1).forEach(function (b) {
        var A = M[a][k], B = M[b][k], dx = B[0] - A[0], dy = B[1] - A[1];
        if (Math.abs(dx) >= 16 || Math.abs(dy) >= 12.5) return;
        if (Math.abs(dx) >= 6) { var px = (16 - Math.abs(dx)) / 2 * (dx < 0 ? -1 : 1); A[0] = Math.max(5, A[0] - px); B[0] = Math.min(95, B[0] + px); }
        else { var py = (12.5 - Math.abs(dy)) / 2 * (dy < 0 ? -1 : 1); A[1] = Math.max(6, Math.min(90, A[1] - py)); B[1] = Math.max(6, Math.min(90, B[1] + py)); }
      }); });
      ids.forEach(function (id) { M[id][k] = [Math.round(M[id][k][0] * 10) / 10, Math.round(M[id][k][1] * 10) / 10]; });
    });
    // tl-flat-v1 (PC check 12-06: covering CB drawn nearly on the GK, back four read 3+1): without the ball the back line holds one
    // height (role step-up/drop is small in FM), kept clear of the keeper; anyone squeezed under it is lifted to sit in front
    var LN = SL.filter(function (s) { var r = t.roles[s.id]; return s.row === 'D' || (s.k === 'DM' && r.oop === 'n_ddm'); }).map(function (s) { return s.id; });
    if (LN.length >= 3) {
      var gy = M.GK_C ? M.GK_C.o[1] : 90, ys = LN.map(function (id) { return M[id].o[1]; }).sort(function (a, b) { return a - b; }), ly = Math.min(ys[ys.length >> 1], gy - 11);
      LN.forEach(function (id) { M[id].o = [M[id].o[0], ly]; });
      Object.keys(M).forEach(function (id) { if (id === 'GK_C' || LN.indexOf(id) >= 0) return; if (M[id].o[1] > ly - 9) M[id].o = [M[id].o[0], ly - 9]; });
    }
    return M;
  }
  // The shape the players make: outfield men grouped into lines by height (e.g. 3-2-5 with the ball).
  function shapeOf(M, k) {
    var ys = Object.keys(M).filter(function (id) { return id !== 'GK_C'; }).map(function (id) { return M[id][k][1]; }).sort(function (a, b) { return b - a; });
    var L = [], cur = 0, last = null; ys.forEach(function (y) { if (last != null && last - y > 7) { L.push(cur); cur = 0; } cur++; last = y; }); L.push(cur);
    return L.join('-');
  }

  // ── drawing ──
  function face(pl, cls) { try { return Y.scFace(pl, cls || 'face'); } catch (e) { return ''; } }
  function bar(f) { return '<i class="tl-bar ' + lv(f) + '"><u style="width:' + Math.round(Math.max(4, f || 0)) + '%"></u></i>'; }
  function srcB(pl) { return pl.from === 'youth' ? '<em class="tl-src y" title="아카데미">🌱</em>' : pl.from === 'pool' ? '<em class="tl-src p" title="스카우팅 풀">🔭</em>' : ''; }
  var META_TI = [[/재정비/, '재정비'], [/진형 유지/, '진형 유지'], [/빠르게/, '템포'], [/뚫고/, '빌드업'], [/아주 좁게|^좁게/, '좁게'], [/크로스 허용/, '크로스 허용'], [/훨씬 더 자주/, '압박'], [/드리블 장려/, '드리블'], [/직선적/, '직선 패스']];
  var META_ROLES = { n_bpgk: 1, n_skp: 1, n_bpcb: 1, n_wbip: 1, n_awb: 1, n_pfb: 1, n_dmip: 1, n_ddm: 1, n_ccb: 1, n_chm: 1, n_b2b: 1, n_ss: 1, n_if: 1, n_wf: 1, n_cfip: 1, n_chf: 1 };
  function metaHot(v) { return !!C0().meta && META_TI.some(function (m) { return m[0].test(v); }); }
  function moveWord(mv) { if (!mv) return ''; var dx = mv[0], dy = mv[1]; return dy >= 15 ? '높이 올라가요' : dx <= -14 ? '안쪽으로 좁혀요' : dy <= -10 ? '아래로 내려와요' : dx >= 10 ? '바깥으로 벌려요' : dy >= 8 ? '앞으로 나가요' : dx <= -8 ? '안으로 들어와요' : dy <= -6 ? '조금 내려와요' : ''; }
  function fmL(t, id, k) { return t && t.fmMiss && t.fmMiss[id] && t.fmMiss[id][k] && t.fmLab[id] ? t.fmLab[id][k] : ''; }   // my-tac-v1
  // split: the caller places S.pitchTail (chain effects · role movement) itself
  function pitch(t, E, ti, split) {
    var M = moves(t, ti), pos = S.pos || 0, mode = modeOf(pos), ph = phaseOf(pos), TS = Y.mods.tacsim, info = moves.info; S.simInfo = info;
    var ar = function (k, cls) { return Object.keys(M).map(function (id) { var a = M[id].b, b = M[id][k]; if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 4) return ''; return '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" class="ar ' + cls + '"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="1.3" class="ag ' + cls + '"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="1.2" class="ad ' + cls + '"/>'; }).join(''); };
    var nodes = E.rows.map(function (r) {
      var c = r.cur, f = c ? c.x.f : null, s = r.s, on = S.sel === s.id, P = M[s.id], p = lerpPos(P.b, P.i, P.o, pos, P.u);
      return '<button type="button" class="tl-node ' + lv(f) + (on ? ' sel' : '') + (c && c.x.off ? ' off' : '') + '" style="left:' + p[0] + '%;top:' + p[1] + '%" data-tlslot="' + s.id + '" data-b="' + P.b.join(',') + '" data-i="' + P.i.join(',') + '" data-o="' + P.o.join(',') + '" data-u="' + P.u.join(',') + '">'
        + '<span class="tl-dot">' + (c ? face(c.pl, 'face') : '') + '<b>' + esc(s.lab) + '</b></span>'
        + '<span class="tl-nm">' + (c ? '<u>' + esc(Y.lastName(c.pl.name)) + '</u><i>' + Math.round(f) + '</i>' : '<i class="no">비어 있음</i>') + '</span>'
        + '<span class="tl-abs' + (C0().ab ? '' : ' full') + '"><span class="tl-ip" title="공 있을 때 · ' + esc(roleName(r.r.ip)) + '">' + esc(fmL(t, s.id, 0) || (C0().ab ? roleAb(r.r.ip) : roleName(r.r.ip, 1))) + '</span><span class="tl-oop" title="공 없을 때 · ' + esc(roleName(r.r.oop)) + '">' + esc(fmL(t, s.id, 1) || (C0().ab ? roleAb(r.r.oop) : roleName(r.r.oop, 1))) + '</span></span></button>';
    }).join('');
    var notes = function (ph) { var T = ph === 'ip' ? MOVE_IP : MOVE_OOP; return E.rows.map(function (r) { var mv = T[r.r[ph]], w = moveWord(mv); return w ? { lab: r.s.lab, role: roleName(r.r[ph], 1), w: w, m: Math.abs(mv[0]) + Math.abs(mv[1]) } : null; }).filter(Boolean).sort(function (a, b) { return b.m - a.m; }).slice(0, 5); };
    var cap = function (ph, ic) { return '<div class="tl-mv tl-mv-' + ph + '"><b>' + ic + '</b>' + notes(ph).map(function (x) { return '<span><em>' + esc(x.lab) + '</em> ' + esc(x.role) + ' · ' + esc(x.w) + '</span>'; }).join('') + '</div>'; };
    var lay = S.lay === 'zone' && C0().zone ? 'zone' : S.lay === 'pair' && C0().pair ? 'pair' : '', P = lay === 'pair' ? pairList(S.d, E) : null;
    var layBtns = (C0().zone ? '<button type="button" data-tllay="zone" class="tl-lay' + (lay === 'zone' ? ' on' : '') + '">🗺️ 약점</button>' : '') + (C0().pair ? '<button type="button" data-tllay="pair" class="tl-lay' + (lay === 'pair' ? ' on' : '') + '">🤝 호흡</button>' : '');
    var tail = S.pitchTail = (TS && info ? TS.card(info) : '')
      + '<details class="tl-mvd"' + (S.mvOpen ? ' open' : '') + '><summary>ⓘ 역할 움직임 설명 <small>공 있을 때 ' + notes('ip').length + ' · 공 없을 때 ' + notes('oop').length + ' · 선수 배치는 전술마다 적합도로 다시 골라요</small></summary><div class="tl-mvs m-' + mode + '">' + cap('ip', '⚽ 공 있을 때') + cap('oop', '🛡️ 공 없을 때') + '</div><p class="tl-mvnote">움직임은 역할 설명으로 그린 그림이에요. 실제 경기 엔진과 조금 다를 수 있어요.</p></details>';
    return '<div class="tl-pwrap"><div class="tl-pbar"><button type="button" data-tlmode="oop" class="' + (ph === 'oop' ? 'on' : '') + '">🛡️ 공 없을 때 <small>' + esc((t.fmShape && t.fmShape.o) || shapeOf(M, 'o')) + '</small></button><button type="button" data-tlmode="base" class="' + (ph === 'base' ? 'on' : '') + '">📍 기본 위치 <small>' + esc((t.fmShape && t.fmShape.b) || formShow(t.form)) + '</small></button><button type="button" data-tlmode="bu" class="' + (ph === 'bu' ? 'on' : '') + '" title="공을 가지고 뒤에서 풀어 나올 때">🧱 빌드업</button><button type="button" data-tlmode="ip" class="' + (ph === 'ip' ? 'on' : '') + '" title="상대 진영에서 공격을 마무리할 때">⚽ 마무리 <small>' + esc((t.fmShape && t.fmShape.i) || shapeOf(M, 'i')) + '</small></button></div>'
      + '<div class="tl-scrub"><button type="button" data-tlplay="1" class="tl-play' + (S.play ? ' on' : '') + '">' + (S.play ? '⏸ 멈춤' : '▶ 움직임 보기') + '</button><span class="o">🛡️ 공 없을 때</span><input type="range" min="-100" max="100" step="1" value="' + pos + '" data-tlscrub="1" aria-label="움직임 막대: 왼쪽 공 없을 때 · 가운데 기본 · 오른쪽으로 빌드업 · 끝 마무리"><span class="i">마무리 ⚽</span><small>막대를 끌면 선수들이 그만큼 움직여요 · 가운데 = 기본 위치 · 오른쪽 절반 = 빌드업 · 오른쪽 끝 = 마무리</small></div>'
      + '<div class="tl-prow"><div class="tl-pitch m-' + mode + (lay ? ' lay-' + lay : '') + '" style="' + arrowVars(pos) + '"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="2" y="1.5" width="96" height="97" class="ln"/><line x1="2" y1="50" x2="98" y2="50" class="ln"/><circle cx="50" cy="50" r="9" class="ln"/><rect x="24" y="1.5" width="52" height="15" class="ln"/><rect x="38" y="1.5" width="24" height="5.5" class="ln"/><rect x="24" y="83.5" width="52" height="15" class="ln"/><rect x="38" y="93" width="24" height="5.5" class="ln"/>' + ar('i', 'a-ip') + ar('o', 'a-oop') + (P ? pairLines(P) : '') + '</svg>' + (lay === 'zone' ? zoneLayer(E) : '') + nodes + '</div>'
      // v5.23 화면 점검 T4: the pitch gives up a narrow side column (25% smaller), and the controls + legend live there
      + '<div class="tl-pside">' + (layBtns ? '<div class="tl-lays">' + layBtns + '</div>' : '')
      + '<div class="tl-legend"><span class="tl-abt"><button type="button" data-tlab="1" class="' + (C0().ab ? 'on' : '') + '" title="역할을 FM 줄임말로">CHF</button><button type="button" data-tlab="0" class="' + (C0().ab ? '' : 'on') + '" title="역할을 한글 이름으로">한글</button></span><span><i class="lg-ip"></i>공 있을 때</span><span><i class="lg-oop"></i>공 없을 때</span><span><b>58</b> 역할 적합도</span><span><i class="lg-ring"></i>테두리 = 적합도</span>' + (C0().ab ? '<span class="tl-lgn">줄임말에 마우스 = 전체 이름</span>' : '') + '</div></div></div>'
      + (lay === 'zone' ? zoneCard(E) : lay === 'pair' ? pairCard(P) : '')
      + (split ? '' : tail) + '</div>';
  }
  // 움직임 막대: -100 = 공 없을 때 · 0 = 기본 · +100 = 공 있을 때, every node between its positions
  // tsim-v1: four steps on the same bar — -100 공 없을 때 · 0 기본 · +50 빌드업 · +100 마무리 (공 있을 때); CSS keeps the 3 old modes
  function phaseOf(v) { return v <= -50 ? 'oop' : v < 25 ? 'base' : v < 75 ? 'bu' : 'ip'; }
  function modeOf(v) { var p = phaseOf(v); return p === 'bu' ? 'ip' : p; }
  function lerpPos(b, i, o, v, u) {
    var a = b, to, k; if (v < 0) { to = o; k = Math.min(1, -v / 100); } else if (!u) { to = i; k = Math.min(1, v / 100); } else if (v <= 50) { to = u; k = v / 50; } else { a = u; to = i; k = Math.min(1, (v - 50) / 50); }
    return [Math.round((a[0] + (to[0] - a[0]) * k) * 10) / 10, Math.round((a[1] + (to[1] - a[1]) * k) * 10) / 10];
  }
  function arrowVars(v) { return '--ipo:' + (v > 0 ? Math.min(1, v / 60) : 0).toFixed(2) + ';--oopo:' + (v < 0 ? Math.min(1, -v / 60) : 0).toFixed(2); }
  /* meta-tip-v1: one line that says where our instructions differ from the tested meta (and why that can be fine) */
  var META_WANT = [['tr', '수비 전환', /정비/, '재정비'], ['tr', '공격 전환', /진형 유지/, '진형 유지'], ['ip', '템포', /빠르게/, '아주 빠르게'], ['ip', '공격 폭', /좁게/, '아주 좁게'], ['ip', '중거리 슛', /줄이|자제/, '자제'], ['oop', '압박 기준선', /높/, '높게'], ['oop', '수비 라인', /낮|보통/, '낮게'], ['oop', '태클', /적극|강하게/, '강하게 태클하라'], ['oop', '크로스 막기', /허용|없음/, '크로스 허용']];
  function metaDiff(ti, t) {
    if (!C0().meta) return '';
    var dif = [];
    // meta-mind-v1 (블랙번 12-06: '점유 지배형' starts 균형, FMAX top 50 = 49 공격형 · avg 공격형 67.2 > 지배형 65.7 > 균형 58.4): the mentality is compared too
    try { var mi = t && (t.mind || (STYLES[t.st] || {}).mind); if (mi && !/공격적|공격형/.test(mi) && t.st !== 'block') dif.push('<span>플레이 성향 <b>' + esc(mi) + '</b> <small>메타 공격형</small></span>'); } catch (e) { }
    META_WANT.forEach(function (m) { var row = (ti[m[0]] || []).filter(function (x) { return x[0] === m[1]; })[0], v = row ? row[1] : '없음'; if (!m[2].test(v)) dif.push('<span>' + esc(m[1]) + ' <b>' + esc(v) + '</b> <small>메타 ' + esc(m[3]) + '</small></span>'); });
    return '<p class="tl-mdiff" title="FMAX 전술 연구소 테스트 상위 전술과 비교 (27.1.1 756개 · 27.2 182개, 원리는 같아요). 스타일이나 우리 선수 능력치 때문에 일부러 다르게 둔 것일 수 있어요.">🔥 메타와 다른 점 ' + (dif.length ? dif.join('') : '<span>없음 · 테스트 상위 전술과 같은 지침이에요</span>') + '</p>';
  }
  function tiCards(t, ti) {
    var H = [['ip', '공 있을 때', 'g'], ['tr', '전환', 'o'], ['oop', '공 없을 때', 'b']], n = 0;
    ['ip', 'tr', 'oop'].forEach(function (k) { ti[k].forEach(function (x) { if (x[2] != null || x[3]) n++; }); });
    return metaDiff(ti, t) + '<div class="tl-ti">' + H.map(function (h) { return '<div class="tl-tic"><h4><i class="' + h[2] + '"></i>' + h[1] + (h[0] === 'ip' && n ? '<em class="tl-tin">💡 비서가 ' + n + '개 바꿨어요</em>' : '') + '</h4>' + ti[h[0]].map(function (x) { var ch = x[3]; return '<div class="' + (ch ? 'ch' : x[4] === 'my' ? 'my' : '') + '"' + (ch ? ' title="' + esc((x[2] ? '원래 ' + x[2] + ' → ' : '') + x[3]) + '"' : x[4] === 'my' ? ' title="내 키워드로 정한 지침"' : '') + '><span' + (fmTiName(x[0], String(x[1] || '')) !== x[0] ? ' title="FM27 카드 이름이에요 (야고비: ' + esc(x[0]) + ')">' + esc(fmTiName(x[0], String(x[1] || ''))) : '>' + esc(x[0])) + '</span><b>' + (ch ? '💡 ' : '') + esc(x[1]) + (metaHot(x[1]) ? ' <i class="tl-hot" title="사람들이 많이 쓰는 지침 (FM26·27 커뮤니티 저장 전술 기준)">🔥</i>' : '') + (ch && x[2] ? '<s>' + esc(x[2]) + '</s>' : '') + '</b>' + (ch ? '<small>' + esc(x[3]) + '</small>' : '') + '</div>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  // 🎭 역할 추천: which FM27 role suits a player by his visible attributes — for his slot in this tactic, and across his positions.
  function rolesFor(pl, kind, ph) {
    return slotRoles(kind, ph)
      .map(function (k) { return { k: k, f: fitRole(pl, k) }; }).filter(function (x) { return x.f != null; }).sort(function (a, b) { return b.f - a.f; });
  }
  // the starter's better role for this slot: shown only when it is clearly better (+4), one tap puts it in the tactic
  function roleTip(r) {
    var c = r.cur; if (!c || !C0().roles) return null; var grp = KIND[r.s.k][1], out = [];
    ['ip', 'oop'].forEach(function (ph) { var L = rolesFor(c.pl, r.s.k, ph), now = fitRole(c.pl, r.r[ph]); if (L[0] && L[0].k !== r.r[ph] && L[0].f - (now || 0) >= 4) out.push({ ph: ph, k: L[0].k, up: Math.round(L[0].f - (now || 0)) }); });
    return out.length ? out : null;
  }
  function roleTipHtml(r) {
    var T = roleTip(r); if (!T) return '';
    return '<span class="tl-rrs">' + T.map(function (x) { return '<button type="button" class="tl-rr" data-tlrr="' + r.s.id + '|' + x.ph + '|' + x.k + '" title="' + esc((x.ph === 'ip' ? '공 있을 때' : '공 없을 때') + ' 역할을 ' + roleName(x.k) + '로 바꾸기') + '">🎭 ' + (x.ph === 'ip' ? '공격 ' : '수비 ') + esc(roleName(x.k, 1)) + ' <b>+' + x.up + '</b></button>'; }).join('') + '</span>';
  }
  // the whole squad: each player's best roles over his positions, and where he is in this tactic
  function rolesHtml(E) {
    var on = {}; E.rows.forEach(function (r) { if (r.cur) on[r.cur.pl.key] = r; });
    var top = function (pl, ph) { var all = []; (pl.groups || []).slice(0, 2).forEach(function (g) { rolesFor(pl, g, ph).slice(0, 3).forEach(function (x) { if (!all.some(function (y) { return y.k === x.k; })) all.push(x); }); }); return all.sort(function (a, b) { return b.f - a.f; }).slice(0, 3); };
    var bst = {}; E.P.mine.forEach(function (pl) { var t0 = top(pl, 'ip')[0]; bst[pl.key] = t0 ? t0.f : 0; });
    var P = E.P.mine.slice().sort(function (a, b) { return (on[b.key] ? 1 : 0) - (on[a.key] ? 1 : 0) || bst[b.key] - bst[a.key]; }).slice(0, 28);
    var chip = function (x, cur) { return '<em class="' + lv(x.f) + (cur ? ' now' : '') + '">' + esc(roleName(x.k, 1)) + ' <b>' + Math.round(x.f) + '</b></em>'; };
    return '<table class="tl-tab sm tl-roles"><thead><tr><th>선수</th><th>⚽ 공 있을 때 추천 역할</th><th>🛡️ 공 없을 때 추천 역할</th><th>이 전술에서</th></tr></thead><tbody>' + P.map(function (pl) {
      var r = on[pl.key], ip = top(pl, 'ip'), oop = top(pl, 'oop'), T = r ? roleTip(r) : null;
      return '<tr><td><div class="tl-p sm">' + face(pl, 'face') + '<span><b>' + esc(pl.name) + '</b><small>' + esc((pl.groups || []).map(function (g) { return Y.SC_GKO && Y.SC_GKO[g] || g; }).slice(0, 2).join(' · ')) + (pl.age ? ' · ' + pl.age + '세' : '') + '</small></span></div></td>'
        + '<td class="tl-rc">' + (ip.map(function (x) { return chip(x, r && r.r.ip === x.k); }).join('') || '–') + '</td><td class="tl-rc">' + (oop.map(function (x) { return chip(x, r && r.r.oop === x.k); }).join('') || '–') + '</td>'
        + '<td>' + (r ? '<b class="tl-lab">' + esc(r.s.lab) + '</b> ' + esc(roleName(r.r.ip, 1)) + (T ? roleTipHtml(r) : ' <small class="tl-ok">✓ 잘 맞아요</small>') : '<small class="tl-none">벤치</small>') + '</td></tr>';
    }).join('') + '</tbody></table><p class="tl-foot">숫자 = 그 역할 적합도 (보이는 능력치의 주요 × 2 + 보조 × 1) · 테두리 = 지금 이 전술에서 맡은 역할 · 🎭 버튼을 누르면 그 역할로 바꿔요</p>';
  }
  function rowsTable(E) {
    return '<table class="tl-tab"><thead><tr><th>자리 · 역할</th><th>주전 (스쿼드 최고) · 💬 비서 개인 지침</th><th>대안</th><th>더 잘 맞는 후보</th></tr></thead><tbody>' + E.rows.map(function (r) {
      var c = r.cur, f = c ? c.x.f : null, pi = C0().pi ? piFor(r) : [];
      var who = c ? '<div class="tl-p" data-pid="' + esc(c.pl.raw.id != null ? c.pl.raw.id : '') + '">' + face(c.pl, 'face') + '<span><b>' + esc(c.pl.name) + (c.pl.raw.injured ? ' 🩹' : '') + (c.x.off ? ' <em class="tl-off">포지션 변경</em>' : '') + (c.fo && Math.abs(c.fo.adj) >= 3 ? ' <em class="tl-form ' + (c.fo.adj > 0 ? 'up' : 'dn') + '" title="' + esc(formTxt(c.fo)) + ' · 고를 때 ' + (c.fo.adj > 0 ? '+' : '') + Math.round(c.fo.adj) + '">' + (c.fo.adj > 0 ? '🔥 폼' : '📉 폼') + '</em>' : '') + '</b><small>공 있을 때 ' + (c.x.ip != null ? Math.round(c.x.ip) : '–') + ' · 없을 때 ' + (c.x.oop != null ? Math.round(c.x.oop) : '–') + '</small>' + (pi.length ? '<span class="tl-pis">' + pi.map(function (x) { return '<em title="' + esc(x[1]) + '">' + esc(x[0]) + ' <u>' + esc(x[1]) + '</u></em>'; }).join('') + '</span>' : '') + roleTipHtml(r) + '</span><strong class="' + lv(f) + '">' + Math.round(f) + '</strong>' + bar(f) + '</div>' : '<p class="empty">맞는 선수가 없어요</p>';
      var alt = r.alt.map(function (p) { return '<span class="tl-mini" title="' + esc(p.pl.name + (p.fo && p.fo.n >= 2 ? ' · ' + formTxt(p.fo) : '')) + '">' + (p.fo && p.fo.adj >= 3 ? '🔥' : '') + face(p.pl, 'face') + esc(Y.lastName(p.pl.name)) + ' <b class="' + lv(p.x.f) + '">' + Math.round(p.x.f) + '</b></span>'; }).join('') || '<small class="tl-none">–</small>';
      var ext = r.ext.map(function (e) { return '<span class="tl-mini up" data-tlext="' + esc(e.pl.key) + '" title="' + esc(e.pl.name + ' · ' + (e.pl.club || (e.pl.from === 'youth' ? '아카데미' : '')) + (e.pl.age ? ' · ' + e.pl.age + '세' : '')) + '">' + srcB(e.pl) + face(e.pl, 'face') + esc(Y.lastName(e.pl.name)) + ' <b class="' + lv(e.x.f) + '">' + Math.round(e.x.f) + '</b><i>+' + Math.round(e.x.f - (f || 0)) + '</i></span>'; }).join('') || '<small class="tl-none">' + (f != null && f >= 68 ? '지금이 최선' : '후보 풀에 없음') + '</small>';
      return '<tr class="' + (S.sel === r.s.id ? 'sel' : '') + '" data-tlslot="' + r.s.id + '"><td><b class="tl-lab">' + esc(r.s.lab) + '</b><span class="tl-rl">' + esc(roleName(r.r.ip, 1)) + (C0().meta && META_ROLES[r.r.ip] ? ' <i class="tl-hot" title="많이 쓰거나 테스트에서 강한 역할">🔥</i>' : '') + '<small>' + esc(roleName(r.r.oop, 1)) + '</small></span></td><td>' + who + piPicker(r) + '</td><td><div class="tl-minis">' + alt + '</div></td><td><div class="tl-minis">' + ext + (C0().recruit && (f == null || f < Math.max(58, E.team)) ? '<button type="button" class="tl-rcm" data-tlrc="' + esc(r.s.id) + '" title="비서 추천(스카우팅)에서 이 자리 유형 찾기">🧑‍💼 영입 추천</button>' : '') + '</div></td></tr>';
    }).join('') + '</tbody></table>';
  }
  // 🧩 the kinds of players the weak slots need
  // 🧑‍💼 → the scouting screen's 비서 추천 tab (mod-recruit.js, AI 영입 추천): the slot's type said in the words that tab reads,
  // so its chips, TOP 5 and FM 검색 guide come from the same engine. Only visible values; nothing is sent to FM.
  var RC_POS = { GK: '골키퍼', FB: '풀백', WB: '윙백', CB: '센터백', DM: '수비형 미드', CM: '중앙 미드', WM: '윙어', W: '윙어', AM: '공격형 미드', ST: '스트라이커' };   // cons-pos-v1
  var RC_ATTR = [[/^(Pace|Acceleration)$/, '빠른'], [/^(Dribbling|Flair)$/, '드리블'], [/^(Heading|JumpingReach|AerialReach)$/, '공중볼'], [/^Finishing$/, '결정력'], [/^(Passing|Vision)$/, '패스'], [/^Crossing$/, '크로스'],
    [/^(Tackling|Marking)$/, '수비 잘'], [/^(WorkRate|Stamina)$/, '활동량'], [/^LongShots$/, '중거리'], [/^Composure$/, '침착'], [/^Strength$/, '몸싸움'], [/^(Decisions|Anticipation|Positioning)$/, '영리'], [/^Agility$/, '민첩']];
  var RC_ROLE = [[/inv|iwb|ifb|^n_if$|isw|iow/, '인버티드'], [/^n_tgf$/, '타깃'], [/^n_ocb$|^n_awb$/, '오버래핑'], [/^n_f9$|^n_dlf$/, '연계'], [/^n_bpcb$|^n_bpgk$|^n_dlp$/, '빌드업'], [/^n_skp$|swcb/, '스위퍼']];
  function rcText(r, team) {
    var T = typeFor(r, team), w = [], add = function (x) { if (x && w.indexOf(x) < 0) w.push(x); };
    RC_ROLE.forEach(function (x) { if (x[0].test(r.r.ip) || x[0].test(r.r.oop)) add(x[1]); });
    T.rows.slice().sort(function (a, b) { return (b.gap == null ? 0 : b.gap) - (a.gap == null ? 0 : a.gap); }).forEach(function (x) { RC_ATTR.forEach(function (m) { if (m[0].test(x.a)) add(m[1]); }); });
    var age = /25세/.test(T.age) ? '23세 이하' : /24~28/.test(T.age) ? '전성기' : '';
    return (w.slice(0, 3).join(' ') + ' ' + (RC_POS[r.s.k] || '') + (age ? ' ' + age : '')).trim();
  }
  function toRecruit(d, text) {
    var done = false, open = function () {
      if (done) return; done = true; var R = Y.mods.recruit, S0 = Y.state;
      if (R && R.parse) { try { R.parse(d, text); } catch (e) { } S0.scTab = 'rec'; S0.scMore = false; Y.go('scout'); window.scrollTo(0, 0); return; }
      // a build without the 비서 추천 tab: the scouting screen, with the words to search
      try { Y.toast('🧑‍💼', '비서 추천 탭이 아직 없어요', '스카우팅 화면에서 "' + text + '"로 찾아보세요', false); } catch (e) { } Y.go('scout');
    };
    if (Y.mods.recruit) open(); else { try { Y.loadMod('recruit', open); } catch (e) { } setTimeout(open, 1500); }
  }
  function rcBtn(r, team) { return C0().recruit ? '<button type="button" class="ghost sm tl-rcb" data-tlrc="' + esc(r.s.id) + '" title="' + esc('비서 추천에 "' + rcText(r, team) + '"로 물어봐요') + '">🧑‍💼 비서 추천에서 이 유형 찾기</button>' : ''; }
  function typesHtml(E) {
    var list = E.rows.filter(function (r) { return !r.cur || r.cur.x.f < Math.max(58, E.team); }).sort(function (a, b) { return (a.cur ? a.cur.x.f : 0) - (b.cur ? b.cur.x.f : 0); }).slice(0, 6);
    if (!list.length) return '<p class="empty">모든 자리가 전술에 잘 맞아요. 지금은 보강이 급하지 않아요. 👍</p>';
    return '<div class="tl-types" style="--tc:' + (list.length <= 4 ? list.length : list.length === 8 ? 4 : 3) + '">' + list.map(function (r) {
      var T = typeFor(r, E.team), c = r.cur;
      return '<div class="tl-type"><h4><b class="tl-lab">' + esc(r.s.lab) + '</b>' + esc(T.name) + (T.age ? '<em>' + esc(T.age) + ' 우선</em>' : '') + '</h4><div class="tl-trows">' + T.rows.map(function (x) {
        var gap = x.gap; return '<div><span>' + esc(x.ko) + '</span><i class="tl-tgt"><u style="width:' + Math.round((x.now || 0) / 20 * 100) + '%"></u><s style="left:' + Math.round(x.tgt / 20 * 100) + '%"></s></i><b class="' + (gap == null ? '' : gap <= 0 ? 'hi' : gap <= 2 ? 'mid' : 'lo') + '">' + (x.now != null ? x.now : '–') + '<small>/' + x.tgt + '+</small></b></div>';
      }).join('') + '</div><p class="tl-tnow">' + (c ? '지금 ' + esc(Y.lastName(c.pl.name)) + ' ' + Math.round(c.x.f) + '점' : '지금 맞는 선수 없음') + (T.hit ? ' · <span data-tlext="' + esc(T.hit.pl.key) + '">' + srcB(T.hit.pl) + ' ' + esc(T.hit.pl.name) + ' ' + Math.round(T.hit.x.f) + '점</span>이 이 유형이에요' : ' · 후보 풀에 이 유형이 없어요') + '</p>' + rcBtn(r, E.team) + '</div>';
    }).join('') + '</div><p class="tl-foot">막대 = 지금 주전 능력치 · 세로선 = 목표치 · 목표는 우리 팀 수준에 맞춰 잡아요 (보이는 능력치만)</p>';
  }
  // 🅱️ plan B (protect a lead) and plan C (chase the game), for FM's tactic slots 2 and 3
  function planOf(t, k) {
    var c = JSON.parse(JSON.stringify(t)), base = STYLES[t.st].ti, ti = { ip: base.ip.map(function (x) { return x.slice(0, 2); }), tr: base.tr.map(function (x) { return x.slice(0, 2); }), oop: base.oop.map(function (x) { return x.slice(0, 2); }) };
    var put = function (g, n, v) { var r = ti[g].filter(function (x) { return x[0] === n; })[0]; if (r) r[1] = v; else ti[g].push([n, v]); };
    if (k === 'B') {
      c.name = '플랜 B · 리드 지키기 (' + t.form + ')'; c.mind = '신중형';
      slotsOf(t.form).forEach(function (s) { var r = c.roles[s.id]; if (/FB|WB/.test(s.k)) { r.ip = 'n_fbip'; r.oop = 'n_hfb'; } if (/W|WM/.test(s.k)) r.oop = s.k === 'W' ? 'n_twg' : 'n_twm'; if (s.k === 'AM') r.oop = 'n_tam'; if (s.k === 'DM') r.oop = 'n_sdm'; if (s.k === 'CM' && r.ip === 'n_b2b') r.ip = 'n_cmip'; if (s.k === 'ST') r.oop = 'n_tcf'; });
      put('ip', '템포', '낮게'); put('ip', '시간 끌기', '자주'); put('ip', '최종 3분의1', '공 지키기'); put('tr', '수비 전환', '복귀'); put('tr', '공격 전환', '정비'); put('oop', '수비 형태', '낮은 블록'); put('oop', '수비 라인', '약간 낮게'); put('oop', '압박 강도', '보통');
      c.when = '1골 차로 앞선 70분 이후 · 원정 강팀전'; c.sub = '지친 윙어 → 활동량 좋은 선수 · 공격수 1명 → 수비형 미드';
    } else {
      var one = slotsOf(t.form).filter(function (s) { return s.k === 'ST'; }).length < 2, back3 = /^3/.test(t.form);
      var f = one ? (back3 ? '3-5-2' : '4-4-2') : t.form; c = newTactic(f, 'wide'); c.name = '플랜 C · 따라가기 (' + f + ')'; c.mind = '공격형';
      slotsOf(f).forEach(function (s) { var r = c.roles[s.id]; if (/FB|WB/.test(s.k)) r.ip = 'n_awb'; if (s.k === 'CM' && r.ip === 'n_cmip') r.ip = 'n_b2b'; });
      ti = { ip: STYLES.wide.ti.ip.map(function (x) { return x.slice(0, 2); }), tr: STYLES.wide.ti.tr.map(function (x) { return x.slice(0, 2); }), oop: STYLES.wide.ti.oop.map(function (x) { return x.slice(0, 2); }) };
      put('ip', '템포', '빠르게'); put('ip', '최종 3분의1', '박스로 빨리'); put('tr', '수비 전환', '역압박'); put('oop', '압박 기준선', '높게'); put('oop', '압박 강도', '더 자주');
      c.when = '지고 있는 60분 이후 · 꼭 이겨야 하는 경기'; c.sub = one ? '수비형 미드 1명 → 공격수 (투톱)' : '풀백 → 윙어 · 지친 미드 → 박스 투 박스';
    }
    c.ti = ti; c.plan = k; return c;
  }
  // ── 피치 밑 4종: 🗺️ 약점 지도 · 🤝 호흡 짝꿍 (피치 위에 겹쳐 보기), 🔁 교체 플랜 (탭), 🆚 A/B 비교 (① 버튼) ──
  function zs(s) { return s.lane === 'L' ? 'L' : s.lane === 'R' ? 'R' : 'C'; }
  var SIDE_KO = { L: '왼쪽', C: '가운데', R: '오른쪽' };
  var ZROWS = [['공격', 0, 34], ['중원', 34, 66], ['수비', 66, 85]];
  function mean(a) { return a.length ? a.reduce(function (x, y) { return x + y; }, 0) / a.length : null; }
  function zval(r, ph) { var x = r.cur && r.cur.x; if (!x) return null; var v = ph === 'ip' ? x.ip : ph === 'oop' ? x.oop : null; return v == null ? x.f : Math.max(0, v - (x.pen || 0)); }
  function zones(E, ph) {
    var Z = [];
    ZROWS.forEach(function (zr, ri) { ['L', 'C', 'R'].forEach(function (sd, ci) {
      var rs = E.rows.filter(function (r) { return r.s.k !== 'GK' && zs(r.s) === sd && r.s.y > zr[1] && r.s.y <= zr[2]; });
      Z.push({ ri: ri, ci: ci, line: zr[0], side: sd, rows: rs, f: mean(rs.filter(function (r) { return r.cur; }).map(function (r) { return zval(r, ph); })), fi: mean(rs.filter(function (r) { return r.cur; }).map(function (r) { return zval(r, 'ip'); })), fo: mean(rs.filter(function (r) { return r.cur; }).map(function (r) { return zval(r, 'oop'); })) });
    }); });
    return Z;
  }
  function zoneLayer(E) {
    return '<div class="tl-zones">' + zones(E, S.zph).map(function (z) { return '<div class="tz z-' + (z.f == null ? 'na' : lv(z.f)) + '" data-tlzone="' + z.ri + ',' + z.ci + '" title="눌러서 이 칸 가장 약한 자리 고르기" style="grid-row:' + (z.ri + 1) + ';grid-column:' + (z.ci + 1) + '"><b>' + (z.f == null ? '–' : Math.round(z.f)) + '</b><i>' + z.line + ' ' + SIDE_KO[z.side] + '</i></div>'; }).join('') + '</div>';
  }
  function zoneCard(E) {
    var ph = S.zph || 'all', Z = zones(E, ph).filter(function (z) { return z.f != null; }); if (!Z.length) return '';
    Z.sort(function (a, b) { return a.f - b.f; });
    var lo = Z[0], hi = Z[Z.length - 1], lane = function (sd) { return mean(E.rows.filter(function (r) { return r.s.k !== 'GK' && zs(r.s) === sd && r.cur; }).map(function (r) { return zval(r, ph); })); };
    var wr = lo.rows.filter(function (r) { return r.cur; }).sort(function (a, b) { return zval(a, ph) - zval(b, ph); })[0], opts = [];
    var gap = Z.filter(function (z) { return z.fi != null && z.fo != null; }).sort(function (a, b) { return Math.abs(b.fi - b.fo) - Math.abs(a.fi - a.fo); })[0];
    if (wr) {
      (wr.alt || []).slice(0, 1).forEach(function (p) { opts.push('🔄 ' + esc(Y.lastName(p.pl.name)) + ' <b>' + Math.round(p.x.f) + '</b>'); });
      (wr.ext || []).slice(0, 1).forEach(function (e) { opts.push((e.pl.from === 'youth' ? '🌱 ' : '🔭 ') + esc(Y.lastName(e.pl.name)) + ' <b>' + Math.round(e.x.f) + '</b>'); });
      var tip = roleTip(wr); if (tip) opts.push('🎭 ' + esc(roleName(tip[0].k, 1)) + ' <b>+' + tip[0].up + '</b>');
    }
    var L = lane('L'), R = lane('R'), side = L != null && R != null && Math.abs(L - R) >= 6 ? (L < R ? ['왼쪽', L, '오른쪽', R] : ['오른쪽', R, '왼쪽', L]) : null;
    var seg = '<span class="tl-seg">' + [['all', '전체'], ['ip', '⚽ 공 있을 때'], ['oop', '🛡️ 공 없을 때']].map(function (x) { return '<button type="button" data-tlzph="' + x[0] + '" class="' + (ph === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>';
    var gp = gap && Math.abs(gap.fi - gap.fo) >= 8 ? '<div class="tl-zi mid"><b>⚖️ 공 있을 때 · 없을 때 차이가 큰 칸 · ' + SIDE_KO[gap.side] + ' ' + gap.line + '</b><span>공 있을 때 <b>' + Math.round(gap.fi) + '</b> · 공 없을 때 <b>' + Math.round(gap.fo) + '</b>. ' + (gap.fi > gap.fo ? '공격은 좋은데 수비 가담이 약해요. 공 없을 때 역할을 트래킹 · 커버 쪽으로 바꾸면 메워져요.' : '수비는 단단한데 공을 잡으면 막혀요. 공 있을 때 역할을 더 쉬운 쪽(윙어 · 중앙 미드필더 공격 시)으로 바꿔 보세요.') + '</span></div>' : '';
    return '<div class="card tl-zc"><h3>🗺️ 자리별 약점 지도<small>칸을 누르면 그 칸 가장 약한 자리를 골라요</small>' + seg + '</h3>' + (ph === 'all' ? gp : '')
      + '<div class="tl-zi lo"><b>🔴 가장 약한 칸 · ' + SIDE_KO[lo.side] + ' ' + lo.line + ' ' + Math.round(lo.f) + '</b><span>' + (wr ? esc(wr.s.lab) + ' ' + esc(Y.lastName(wr.cur.pl.name)) + ' — ' + esc(roleName(wr.r.ip, 1)) + ' ' + Math.round(wr.cur.x.f) + '점' : '') + '</span>' + (opts.length ? '<div class="tl-zo">' + opts.map(function (o) { return '<em>' + o + '</em>'; }).join('') + '</div>' : '') + (wr ? '<button type="button" class="tl-rcm" data-tlsel="' + esc(wr.s.id) + '">이 자리 역할 · 후보 보기</button>' : '') + '</div>'
      + (side ? '<div class="tl-zi mid"><b>🟡 ' + side[0] + ' 라인 평균 ' + Math.round(side[1]) + '</b><span>' + side[2] + ' ' + Math.round(side[3]) + '보다 ' + Math.round(side[3] - side[1]) + '점 낮아요. 공격을 ' + side[2] + '으로 몰거나 ' + side[0] + '에 수비적인 역할(추적형 윙어 · 홀딩 풀백)을 두면 덜 흔들려요.</span></div>' : '')
      + (hi !== lo ? '<div class="tl-zi hi"><b>🟢 가장 강한 칸 · ' + SIDE_KO[hi.side] + ' ' + hi.line + ' ' + Math.round(hi.f) + '</b><span>' + hi.rows.filter(function (r) { return r.cur; }).map(function (r) { return esc(r.s.lab) + ' ' + esc(Y.lastName(r.cur.pl.name)) + ' ' + Math.round(r.cur.x.f); }).join(' · ') + '</span></div>' : '')
      + '</div>';
  }
  // 🤝 호흡: neighbours in this XI, counted from 야고비's stored match line-ups (first eleven, friendlies left out)
  function pairList(d, E) {
    var M = []; try { M = Y.tacMatches ? Y.tacMatches(d) : []; } catch (e) { M = []; }
    var gaAll = mean(M.map(function (m) { return m.ga; })), R = E.rows.filter(function (r) { return r.cur && r.s.k !== 'GK'; }), out = [];
    for (var i = 0; i < R.length; i++) for (var j = i + 1; j < R.length; j++) {
      var a = R[i].s, b = R[j].s, dy = Math.abs(a.y - b.y), dx = Math.abs(a.x - b.x);
      var near = (dy < 6 && dx <= 42 && (zs(a) === 'C' || zs(b) === 'C' || dx <= 25)) || (zs(a) === zs(b) && zs(a) !== 'C' && dy <= 50) || (zs(a) === 'C' && zs(b) === 'C' && dx <= 22 && dy <= 32);
      if (!near) continue;
      var na = Y.cleanName(R[i].cur.pl.name), nb = Y.cleanName(R[j].cur.pl.name), T = M.filter(function (m) { return m.xi.indexOf(na) >= 0 && m.xi.indexOf(nb) >= 0; });
      var ga = mean(T.map(function (m) { return m.ga; })), gf = mean(T.map(function (m) { return m.gf; })), n = T.length;
      var lvl = n >= 15 && (ga == null || gaAll == null || ga <= gaAll) ? ['hi', '최고'] : n >= 10 ? ['hi', '좋음'] : n >= 5 ? ['ok', '보통'] : ['lo', n ? '아직 적음' : '처음 맞춤'];
      out.push({ a: R[i], b: R[j], n: n, ga: ga, gf: gf, gaAll: gaAll, lv: lvl, back: GROUPS_BACK.indexOf(a.k) >= 0 && GROUPS_BACK.indexOf(b.k) >= 0 });
    }
    // a new pair → the bench man who has played most with the other one and fits that slot (the familiar partner)
    var bench = E.P.mine.filter(function (pl) { return pl.from === 'sq' && !E.xiUsed[pl.key] && !(pl.raw && pl.raw.injured); });
    out.forEach(function (p) { if (p.n >= 5 || !M.length) return; [[p.a, p.b], [p.b, p.a]].forEach(function (q) { var stay = Y.cleanName(q[1].cur.pl.name); bench.forEach(function (pl) { var x = fitSlot(pl, q[0].s, q[0].r); if (!x || x.off) return; var nm = Y.cleanName(pl.name), k = M.filter(function (m) { return m.xi.indexOf(nm) >= 0 && m.xi.indexOf(stay) >= 0; }).length; if (k >= 5 && (!p.alt || k > p.alt.n)) p.alt = { pl: pl, n: k, f: x.f, slot: q[0], with: q[1] }; }); }); });
    // the eleven's own record together
    var names = R.map(function (r) { return Y.cleanName(r.cur.pl.name); }), core = M.filter(function (m) { return names.filter(function (n) { return m.xi.indexOf(n) >= 0; }).length >= 8; });
    return { L: out.sort(function (x, y) { return y.n - x.n; }), games: M.length, core: core.length, pts: core.length ? mean(core.map(function (m) { return m.gf > m.ga ? 3 : m.gf === m.ga ? 1 : 0; })) : null };
  }
  function pairLines(P) {
    var col = { hi: '#3fbf7f', ok: '#f2b84e', lo: '#e5604f' };
    return P.L.map(function (p) { return '<line x1="' + p.a.s.x + '" y1="' + p.a.s.y + '" x2="' + p.b.s.x + '" y2="' + p.b.s.y + '" class="tl-pl" stroke="' + col[p.lv[0]] + '"' + (p.lv[0] === 'lo' ? ' stroke-dasharray="2.4 1.6"' : '') + ' style="stroke-width:' + (1 + Math.min(1.6, p.n / 12)) + 'px"/>'; }).join('');
  }
  function pairCard(P) {
    if (!P.games) return '<div class="card tl-zc"><h3>🤝 호흡 짝꿍<small>야고비 경기 기록</small></h3><p class="empty">야고비가 저장한 공식 경기가 아직 없어요. 경기를 몇 번 치르면 같이 많이 뛴 짝이 여기 나와요.</p></div>';
    var top = P.L.filter(function (p) { return p.n >= 5; }).slice(0, 4), low = P.L.filter(function (p) { return p.n < 5; }).slice(-2), row = function (p) {
      var nm = esc(p.a.s.lab) + ' ' + esc(Y.lastName(p.a.cur.pl.name)) + ' · ' + esc(p.b.s.lab) + ' ' + esc(Y.lastName(p.b.cur.pl.name));
      var sub = p.n ? '함께 ' + p.n + '경기 · ' + (p.back && p.ga != null ? '그때 실점 ' + p.ga.toFixed(1) + (p.gaAll != null ? ' (평균 ' + p.gaAll.toFixed(1) + ')' : '') : p.gf != null ? '그때 득점 ' + p.gf.toFixed(1) : '') : '같이 선발로 뛴 적이 없어요';
      var alt = p.alt ? '<small class="tl-alt">🔄 ' + esc(p.alt.slot.s.lab) + '에 ' + esc(Y.lastName(p.alt.pl.name)) + '(' + Math.round(p.alt.f) + ')를 넣으면 ' + esc(Y.lastName(p.alt.with.cur.pl.name)) + '와 ' + p.alt.n + '경기 같이 뛴 짝이에요</small>' : '';
      return '<div class="tl-pp"><div><b>' + nm + '</b><small>' + sub + '</small>' + alt + '</div><div class="v"><b class="' + p.lv[0] + '">' + p.lv[1] + '</b><i class="tl-pbar2"><u class="' + p.lv[0] + '" style="width:' + Math.max(6, Math.min(100, p.n / 20 * 100)) + '%"></u></i></div></div>';
    };
    var core = '<div class="tl-zi ' + (P.core >= 10 ? 'hi' : P.core >= 4 ? 'mid' : 'lo') + '"><b>👥 이 11명 중 8명 이상이 같이 선발로 뛴 경기 ' + P.core + '번</b><span>' + (P.core ? '그때 경기당 승점 <b>' + P.pts.toFixed(2) + '</b>. ' : '') + (P.core >= 10 ? '손발이 맞는 조합이에요.' : P.core >= 4 ? '조금 더 같이 뛰면 좋아져요.' : '거의 새 조합이에요. 처음 몇 경기는 호흡이 흔들릴 수 있어요.') + '</span></div>';
    return '<div class="card tl-zc"><h3>🤝 호흡 짝꿍<small>공식 경기 ' + P.games + '번 · 첫 11명 기준</small></h3>' + core + top.concat(low).map(row).join('') + '<p class="tl-foot">호흡은 FM의 숨은 값이 아니라 야고비가 저장한 선발 명단과 경기 결과로 셈해요.</p></div>';
  }
  // 🔁 교체 플랜: when to take who off (age · 체력 · 컨디션 · 스타일), and the best bench man for that slot
  var SUBM = { draw: ['비기고 있을 때', null], lead: ['이기고 있을 때', 0.25], trail: ['지고 있을 때', 0.85] };
  function subFit(pl, s, r, w) { var x = fitSlot(pl, s, r); if (!x || x.off || w == null) return x; var a = x.ip, b = x.oop, f = a != null && b != null ? a * w + b * (1 - w) : a != null ? a : b; return { f: Math.max(0, f - x.pen), ip: a, oop: b, off: x.off, pen: x.pen }; }
  // form-one-v1 (PC 9-13: Lewis, who was not picked, came off at 'RB'): when FM's tactic was read, the men on the pitch and their places are FM's, not the lab plan's.
  function subsNow(d, t, E) {
    var j = FMT.j, T = null; if (currentTactic(d) && j.men && j.men.length === 11 && j.men.every(function (m) { return m && m.name; })) try { T = FMT.tf || (FMT.tf = fmToT(d, j)); } catch (e) { T = null; }
    return T ? '<p class="tl-foot">FM 전술 화면의 선발 11명 기준이에요.</p>' + subsHtml(T, evaluate(d, T)) : subsHtml(t, E);
  }
  function subsHtml(t, E) {
    var md = SUBM[S.subm] ? S.subm : 'draw', W = SUBM[md][1];
    var base = md === 'lead' ? { W: 65, WM: 65, ST: 68, AM: 68, FB: 75, WB: 72, CM: 75, DM: 80 } : md === 'trail' ? { DM: 60, CM: 65, FB: 70, WB: 70, W: 65, WM: 65, AM: 65, ST: 70 } : { W: 65, WM: 65, FB: 70, WB: 65, ST: 70, AM: 68, CM: 70, DM: 75 }, bench = E.P.mine.filter(function (pl) { return pl.from === 'sq' && !E.xiUsed[pl.key] && !(pl.raw && pl.raw.injured); }), used = {};
    if (!bench.length) return '<p class="empty">벤치 선수가 없어요. 스쿼드 화면을 한 번 열면 채워져요.</p>';
    var R = E.rows.filter(function (r) { return r.cur && base[r.s.k]; }).map(function (r) {
      var pl = r.cur.pl, A = pl.attrs || {}, age = +pl.age || 0, cond = pl.raw && pl.raw.cond != null ? +pl.raw.cond : null, why = [], m = base[r.s.k];
      var tired = 0;
      if (t.st === 'press' && md !== 'trail') m -= 5;
      if (age >= 31) { tired += 5; why.push(age + '세'); }
      if (A.Stamina != null && A.Stamina <= 11) { tired += 5; why.push('체력 ' + A.Stamina); }
      if (cond != null && cond < 90) { tired += 5; why.push('컨디션 ' + cond + '%'); }
      m -= Math.min(10, tired);
      if (!why.length && A.Stamina != null) why.push('체력 ' + A.Stamina);
      return { r: r, m: Math.max(55, Math.min(80, Math.round(m / 5) * 5)), why: why };
    }).sort(function (a, b) { return a.m - b.m || a.r.cur.x.f - b.r.cur.x.f; });
    var plan = [];
    R.forEach(function (x) {
      var best = null; bench.forEach(function (pl) { if (used[pl.key]) return; var f = subFit(pl, x.r.s, x.r.r, W); if (f && !f.off && (!best || f.f > best.f.f)) best = { pl: pl, f: f }; });
      var now = W == null ? x.r.cur.x.f : (subFit(x.r.cur.pl, x.r.s, x.r.r, W) || x.r.cur.x).f;
      if (best && plan.length < 5) { used[best.pl.key] = 1; plan.push({ x: x, b: best, dl: Math.round(best.f.f - now), now: now }); }
    });
    plan.forEach(function (p, i) { if (i && p.x.m <= plan[i - 1].x.m) p.x.m = Math.min(85, plan[i - 1].x.m + 5); }); // one change at a time, five minutes apart
    var emer = function (k, ic, lab) { var best = null; bench.forEach(function (pl) { var s = E.rows.filter(function (r) { return r.s.k === k; })[0]; if (!s) return; var f = fitSlot(pl, s.s, s.r); if (f && !f.off && (!best || f.f > best.f)) best = { pl: pl, f: f.f }; }); return best ? '<span>' + ic + ' ' + lab + ' 부상 시 ' + esc(Y.lastName(best.pl.name)) + ' <b class="' + lv(best.f) + '">' + Math.round(best.f) + '</b></span>' : ''; };
    var star = plan.filter(function (p) { return p.dl >= 4; })[0], hole = plan.filter(function (p) { return p.dl <= -12; })[0];
    var who = function (pl, f, sub) { return '<div class="tl-sp"><span class="tl-sf">' + face(pl, 'face') + '</span><div><b>' + esc(Y.lastName(pl.name)) + ' <em class="' + lv(f) + '">' + Math.round(f) + '</em></b><small>' + sub + '</small></div></div>'; };
    var sh = '';
    if (md !== 'draw') {
      var outK = md === 'trail' ? ['DM', 'CM'] : ['AM', 'W', 'ST'], inK = md === 'trail' ? 'ST' : 'CB', o = E.rows.filter(function (r) { return r.cur && outK.indexOf(r.s.k) >= 0 && !plan.some(function (p) { return p.x.r === r; }); }).sort(function (a, b) { return (md === 'trail' ? (a.cur.x.ip || 0) - (b.cur.x.ip || 0) : (a.cur.x.oop || 0) - (b.cur.x.oop || 0)); })[0], tgt = { s: { k: inK, id: 'x', lane: 'C', side: 'C' }, r: { ip: md === 'trail' ? 'n_pch' : 'n_nncb', oop: md === 'trail' ? 'n_cf' : 'n_scb' } }, nb = null;
      bench.forEach(function (pl) { if (used[pl.key]) return; var f = fitSlot(pl, tgt.s, tgt.r); if (f && !f.off && (!nb || f.f > nb.f)) nb = { pl: pl, f: f.f }; });
      if (o && nb) sh = '<div class="tl-zi ' + (md === 'trail' ? 'lo' : 'hi') + '"><b>' + (md === 'trail' ? '🔥 75분에도 지고 있으면 · 모양 바꾸기' : '🛡️ 80분 넘어 지키기 · 모양 바꾸기') + '</b><span>' + esc(o.s.lab) + ' ' + esc(Y.lastName(o.cur.pl.name)) + ' 빼고 ' + (md === 'trail' ? '공격수' : '센터백') + ' ' + esc(Y.lastName(nb.pl.name)) + ' <b class="' + lv(nb.f) + '">' + Math.round(nb.f) + '</b> 넣기 → ' + (md === 'trail' ? '투톱 · 플레이 성향 공격형 · 크로스 더 자주' : '5백 · 플레이 성향 신중형 · 시간 끌기') + '</span></div>';
    }
    var segs = '<div class="tl-seg tl-subm">' + Object.keys(SUBM).map(function (k) { return '<button type="button" data-tlsubm="' + k + '" class="' + (md === k ? 'on' : '') + '">' + SUBM[k][0] + '</button>'; }).join('') + '<small>' + (md === 'lead' ? '공 없을 때 역할 75% 비중으로 후보를 골라요' : md === 'trail' ? '공 있을 때 역할 85% 비중으로 후보를 골라요' : '평소 적합도로 골라요') + '</small></div>';
    return '<div class="tl-subs">' + segs + '<div class="tl-stl">' + [0, 45, 90].map(function (m) { return '<span class="ax" style="left:' + (5 + m) + '%">' + m + "'</span>"; }).join('') + plan.map(function (p) { return '<span class="pin" style="left:' + (5 + p.x.m) + '%">' + p.x.m + "'</span>"; }).join('') + '</div>'
      + plan.map(function (p) { var o = p.x.r; return '<div class="tl-sb"><span class="tl-min">' + p.x.m + "'</span>" + who(o.cur.pl, p.now, '<i class="tl-lab">' + esc(o.s.lab) + '</i> ' + esc(p.x.why.join(' · '))) + '<span class="tl-arw">→</span>' + who(p.b.pl, p.b.f.f, esc(roleAb(o.r.ip)) + ' ' + esc(roleName(o.r.ip, 1)) + (p.dl >= 4 ? ' <i class="tl-xi">선발감</i>' : '')) + '<b class="tl-dl ' + (p.dl >= 0 ? 'hi' : p.dl > -8 ? 'mid' : 'lo') + '">' + (p.dl > 0 ? '+' : p.dl < 0 ? '−' : '±') + Math.abs(p.dl) + '</b></div>'; }).join('')
      + sh + '<div class="tl-em">' + (hole ? '<span class="w">⚠️ ' + esc(hole.x.r.s.lab) + ' 뒤가 비어요 · ' + hole.dl + '</span>' : '') + emer('CB', '🚑', 'CB') + emer('GK', '🧤', 'GK') + (star ? '<span>💡 ' + esc(Y.jos(Y.lastName(star.b.pl.name), '이', '가')) + ' ' + esc(Y.lastName(star.x.r.cur.pl.name)) + '보다 ' + esc(star.x.r.s.lab) + '에 맞아요 → 선발로?</span>' : '') + '</div>'
      + '<p class="tl-foot">시간 = 자리 기본값에서 나이 31+ · 체력 11 이하 · 컨디션 90% 미만 · 압박 스타일이면 5분씩 앞당겨요. FM에서 교체는 직접 해 주세요.</p></div>';
  }
  // 🆚 A/B: this tactic against another of yours, slot by slot (sorted back to front, left to right)
  function cmpList(s, t) {
    var L = [['preset|a', '① 4-2-3-1 (감독님 전술)'], ['preset|b', '② 4-3-3 (감독님 전술)']].concat(s.saved.map(function (x, i) { return ['load|' + i, x.name]; }));
    return L.filter(function (x) { var o = cmpGet(s, x[0]); return o && o.name !== t.name; });
  }
  function cmpGet(s, k) { var q = String(k || '').split('|'); if (q[0] === 'preset') return q[1] === 'a' ? mineA() : mineB(); var x = s.saved[+q[1]]; return x ? fixRoles(JSON.parse(JSON.stringify(x))) : null; }
  function cmpCard(d, s, t, E) {
    var L = cmpList(s, t); if (!L.length) return '';
    var k = L.some(function (x) { return x[0] === S.cmpWith; }) ? S.cmpWith : L[0][0], o = cmpGet(s, k), E2 = evaluate(d, o);
    var A = E.rows.slice().sort(function (a, b) { return b.s.y - a.s.y || a.s.x - b.s.x; }), pr = [], ua = {}, ub = {}, mt = {};
    A.forEach(function (a, i) { E2.rows.forEach(function (b, j) { pr.push([Math.abs(a.s.x - b.s.x) + Math.abs(a.s.y - b.s.y) * 1.3, i, j]); }); });
    pr.sort(function (x, y) { return x[0] - y[0]; }).forEach(function (q) { if (ua[q[1]] || ub[q[2]]) return; ua[q[1]] = ub[q[2]] = 1; mt[q[1]] = E2.rows[q[2]]; }); // nearest places first, across the whole pitch
    var B = A.map(function (a, i) { return mt[i] || null; });
    var sf1 = styleFit(E, t.st), sf2 = styleFit(E2, o.st), sc1 = E.team + (sf1 || 0) * 0.3, sc2 = E2.team + (sf2 || 0) * 0.3;
    var cell = function (r) { return r && r.cur ? esc(Y.lastName(r.cur.pl.name)) + ' <i>' + esc(roleAb(r.r.ip)) + '</i>' : '–'; };
    var rows = A.map(function (a, i) { var b = B[i], fa = a.cur ? a.cur.x.f : null, fb = b && b.cur ? b.cur.x.f : null, df = fa != null && fb != null ? fb - fa : 0, w = Math.min(50, Math.abs(df) * 3);
      return '<div class="tl-cr"><span class="p">' + esc(a.s.lab) + (b && b.s.lab !== a.s.lab ? '/' + esc(b.s.lab) : '') + '</span><span class="n">' + cell(a) + '</span><b class="' + lv(fa) + '">' + (fa != null ? Math.round(fa) : '–') + '</b><i class="tl-dv"><u style="' + (df >= 0 ? 'left:50%' : 'left:' + (50 - w) + '%') + ';width:' + w + '%;background:' + (df >= 0 ? 'var(--uic5_14_1, #3fbf7f)' : 'var(--uic1_13_2, #e5604f)') + '"></u></i><b class="' + lv(fb) + '">' + (fb != null ? Math.round(fb) : '–') + '</b><span class="n r">' + cell(b) + '</span></div>'; }).join('');
    var tc = function (tt, EE, sf, win) { return '<div class="tl-tc' + (win ? ' win' : '') + '"><h4>' + esc(tt.name) + (win ? ' <i class="tl-xi">추천</i>' : '') + '</h4><b class="' + lv(EE.team) + '">' + Math.round(EE.team) + '</b> <small>스타일 궁합 ' + (sf != null ? Math.round(sf) : '–') + ' · 약한 자리 ' + EE.weak.length + '</small></div>'; };
    var press = function (st) { return st === 'press' ? '높음' : st === 'block' || st === 'counter' ? '낮음' : '보통'; };
    var nm = function (EE) { return EE.rows.filter(function (r) { return r.cur; }).map(function (r) { return r.cur.pl; }); }, X1 = nm(E), X2 = nm(E2), k1 = X1.map(function (p) { return p.key; }), k2 = X2.map(function (p) { return p.key; });
    var outs = X1.filter(function (p) { return k2.indexOf(p.key) < 0; }), ins = X2.filter(function (p) { return k1.indexOf(p.key) < 0; });
    var O = null; try { O = oppPlan(d); } catch (e) { O = null; }
    var opp = '';
    if (O && O.g && !O.none) {
      var me = (d.table || []).filter(function (x) { return x.mine; })[0] || {}, strong = me.pos && O.row.pos && O.row.pos < me.pos - 2, def = function (st) { return st === 'block' || st === 'counter' ? 2 : st === 'press' ? 0 : 1; };
      var pick = O.st && (O.st === o.st || O.st === t.st) ? (O.st === o.st ? 2 : 1) : strong ? (def(o.st) > def(t.st) ? 2 : def(t.st) > def(o.st) ? 1 : 0) : (sc2 > sc1 + 1 ? 2 : sc1 > sc2 + 1 ? 1 : 0);
      opp = '<div class="tl-zi ' + (pick ? 'hi' : 'mid') + '"><b>🆚 다음 상대 ' + esc(O.g.opp) + ' (' + O.row.pos + '위 · ' + (O.g.home ? '홈' : '원정') + ')</b><span>' + (pick ? '<b>' + (pick === 1 ? '왼쪽 ' + esc(t.name) : '오른쪽 ' + esc(o.name)) + '</b>이 더 맞아요. ' : '두 전술 차이가 크지 않아요. ') + (strong ? '상대가 우리보다 위라 덜 뛰고 단단한 쪽이 유리해요.' : '상대가 비슷하거나 아래라 우리 선수에 잘 맞는 쪽이 유리해요.') + '</span></div>';
    }
    var chg = outs.length ? '<div class="tl-zi"><b>🔁 오른쪽으로 바꾸면 선수 ' + outs.length + '명이 바뀌어요</b><span>빠지는 선수 ' + outs.map(function (p) { return esc(Y.lastName(p.name)); }).join(', ') + ' → 들어오는 선수 ' + ins.map(function (p) { return esc(Y.lastName(p.name)); }).join(', ') + '</span></div>' : '<div class="tl-zi"><b>🔁 두 전술 모두 같은 11명이에요</b><span>자리와 역할만 바뀌어요. 경기 중에 바꿔도 교체가 필요 없어요.</span></div>';
    return '<div class="card tl-cmp"><h3>🆚 전술 비교<small>막대가 오른쪽이면 오른쪽 전술이 그 자리에 더 맞아요</small><select data-tlcmpw="1">' + L.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === k ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select><button type="button" class="tl-x" data-tlcmp="0">✕</button></h3>'
      + '<div class="tl-tcs">' + tc(t, E, sf1, sc1 >= sc2) + tc(o, E2, sf2, sc2 > sc1) + '</div>' + rows + '<div class="tl-cmpx">' + opp + chg + '</div>'
      + '<div class="tl-sum"><div>체력 부담<b>' + press(t.st) + ' · ' + press(o.st) + '</b></div><div>약한 자리<b>' + E.weak.length + ' · ' + E2.weak.length + '</b></div><div>FM에서 쓰는 중<b>' + (s.use && s.use.name === t.name ? '왼쪽' : s.use && s.use.name === o.name ? '오른쪽' : '–') + '</b></div><div><button type="button" class="ghost sm" data-tlpickc="' + k + '">오른쪽 전술 열기</button></div></div></div>';
  }
  // 📒 라인업 북 (jacob 2026-12-04, replaces the 🅱️ 플랜 B · C tab): build every lineup ONCE before the season — league,
  // cup, continental, prospects, and plans B / C on the same slots — with the bench, whose size differs by competition.
  // Read only: nothing is sent to FM. The manager sets the same eleven in FM's own team selection and saves it there
  // (빠른 선발 ▼ → 팀 라인업 관리) under the name shown here; 야고비 keeps the plan and warns when it goes stale.
  var BK = [['L', '🏆', '리그', 9], ['C', '🥤', '컵', 9], ['K', '🌍', '대륙', 12], ['Y', '🌱', '유망주', 9], ['B', '🅱️', '플랜 B', 9], ['P', '🅲', '플랜 C', 9]];
  var BK_COLS = [['pos', '포지션'], ['age', '나이'], ['star', '★'], ['fit', '적합'], ['ctr', '계약'], ['min', '출전'], ['foot', '주발'], ['st', '상태']];
  var BK_CONT = /챔피언스|유로파|컨퍼런스|리베르타|수다메리카나|AFC|CAF|CONCACAF|클럽 월드컵|대륙|Champions|Europa|Conference|Libertadores/i;
  function bkComp(g) { if (!g || (window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(g.comp) : /친선|friendl/i.test(g.comp || ''))) return null; return g.league ? 'L' : BK_CONT.test(g.comp || '') ? 'K' : 'C'; }
  function bkOf(s) {
    var b = s.book && typeof s.book === 'object' ? s.book : {}; b.cur = b.cur || 'L'; var ids = BK_COLS.map(function (c) { return c[0]; }); b.cols = (Array.isArray(b.cols) ? b.cols : []).filter(function (c) { return ids.indexOf(c) >= 0; }); ids.forEach(function (c) { if (b.cols.indexOf(c) < 0) b.cols.push(c); });
    BK.forEach(function (x) { var o = b[x[0]] = b[x[0]] && typeof b[x[0]] === 'object' ? b[x[0]] : {}; o.xi = o.xi || {}; o.bench = Array.isArray(o.bench) ? o.bench : []; o.n = o.n > 0 ? o.n : x[3]; if (o.fm == null) o.fm = x[2]; });
    s.book = b; return b;
  }
  function bkTac(t, k) { return k === 'B' || k === 'P' ? planOf(t, k === 'B' ? 'B' : 'C') : t; }
  // the 비서's pick: the best eleven for the tactic, bent by the competition's rule (cup rests the league starters,
  // prospects lean on 21 and under), then a bench that starts with a keeper.
  function bkAuto(d, s, k, t) {
    var P = people(d).mine, sl = slotsOf(t.form), bk = bkOf(s), rest = {}, MR = {};
    try { (Y.dkMinuteRows ? Y.dkMinuteRows(d).flagged : []).forEach(function (r) { MR[Y.cleanName(r.p.name)] = r.flag[0]; }); } catch (e) { }
    if (k === 'C') Object.keys(bk.L.xi).forEach(function (id) { if (!/^GK/.test(id)) rest[bk.L.xi[id]] = 1; });
    var pairs = [];
    sl.forEach(function (sl0) { P.forEach(function (pl) { var x = fitSlot(pl, sl0, t.roles[sl0.id]); if (!x) return; var v = x.f - (pl.raw.injured ? 40 : 0) - (rest[pl.key] ? 9 : 0) - (MR[pl.name] === 'bad' ? 6 : 0) + (k === 'Y' && (pl.age || 99) <= 21 ? 14 : 0); pairs.push({ s: sl0, pl: pl, v: v }); }); });
    pairs.sort(function (a, b) { return b.v - a.v; });
    var xi = {}, used = {}; pairs.forEach(function (p) { if (xi[p.s.id] || used[p.pl.key]) return; xi[p.s.id] = p.pl.key; used[p.pl.key] = 1; });
    var best = {}; pairs.forEach(function (p) { if (!used[p.pl.key] && !p.pl.raw.injured && (best[p.pl.key] == null || p.v > best[p.pl.key].v)) best[p.pl.key] = p; });
    var left = Object.keys(best).map(function (kk) { return best[kk]; }).sort(function (a, b) { return b.v - a.v; }), bench = [];
    var gk = left.filter(function (p) { return p.s.k === 'GK'; })[0]; if (gk) bench.push(gk.pl.key);
    left.forEach(function (p) { if (bench.length < bk[k].n && bench.indexOf(p.pl.key) < 0 && p.s.k !== 'GK') bench.push(p.pl.key); });
    bk[k].xi = xi; bk[k].bench = bench; bk[k].auto = String(d.gameDate || '').slice(0, 10);
  }
  function bkStars(c) { if (!(c > 0)) return '–'; var v = Math.max(0.5, Math.min(5, Math.round(c / 10) / 2)); return v.toFixed(1).replace(/\.0$/, ''); }
  function bkMonths(d, ctr) { var a = Date.parse(d.gameDate), b = Date.parse(ctr); return isNaN(a) || isNaN(b) ? null : Math.round((b - a) / 2629746e3); }
  function bookHtml(d, s, t0) {
    var bk = bkOf(s), k = BK.some(function (x) { return x[0] === bk.cur; }) ? bk.cur : 'L', L = bk[k], t = bkTac(t0, k), sl = slotsOf(t.form), P = people(d).mine, by = {};
    P.forEach(function (pl) { by[pl.key] = pl; });
    if (!Object.keys(L.xi).length && !L.bench.length && P.length && !L.auto) { bkAuto(d, s, k, t); save(d, s); }
    // forget men who left the club; a slot that no longer exists in the shape (plan C changes it) is dropped too
    Object.keys(L.xi).forEach(function (id) { if (!by[L.xi[id]] || !sl.some(function (x) { return x.id === id; })) delete L.xi[id]; });
    L.bench = L.bench.filter(function (kk) { return by[kk]; }).slice(0, L.n);
    var sel = S.lbSel && S.lbSel.c === k ? S.lbSel : null, selS = sel && sel.t === 'xi' ? sl.filter(function (x) { return x.id === sel.id; })[0] : null;
    var inXi = {}, inB = {}; Object.keys(L.xi).forEach(function (id) { inXi[L.xi[id]] = id; }); L.bench.forEach(function (kk, i) { inB[kk] = i + 1; });
    var MR = {}; try { (Y.dkMinuteRows ? Y.dkMinuteRows(d).flagged : []).forEach(function (r) { MR[Y.cleanName(r.p.name)] = r.flag; }); } catch (e) { }
    var nx = (d.next || []).filter(function (g) { return bkComp(g); })[0], nk = bkComp(nx);
    // competition chips
    var chips = '<div class="lb-cs">' + BK.map(function (x) {
      var o = bk[x[0]], n = Object.keys(o.xi).length, nb = o.bench.length;
      return '<button type="button" class="lb-c' + (x[0] === k ? ' on' : '') + (x[0] === 'B' ? ' gap' : '') + '" data-lbc="' + x[0] + '"><b>' + x[1] + ' ' + x[2] + '</b><small>' + (n ? n + '/11 · 벤치 ' + nb + '/' + o.n : '아직 비어 있어요') + '</small>' + (o.fm ? '<em title="FM에 저장할 이름">FM “' + esc(o.fm) + '”</em>' : '') + (nk === x[0] ? '<i class="lb-next">다음 경기</i>' : '') + '</button>';
    }).join('') + '</div>';
    // the pitch: the tactic's slots with the chosen men
    var nodes = sl.map(function (x) {
      var pl = by[L.xi[x.id]], f = pl ? (fitSlot(pl, x, t.roles[x.id]) || { f: null }).f : null, on = selS && selS.id === x.id, fl = pl && MR[pl.name];
      return '<button type="button" class="lb-n ' + (pl ? lv(f) : 'empty') + (on ? ' sel' : '') + '" style="left:' + x.x + '%;top:' + x.y + '%" data-lbslot="' + x.id + '"><span class="lb-d">' + (pl ? face(pl, 'face') : '') + '<b>' + esc(x.lab) + '</b>' + (pl && (pl.raw.injured || (fl && fl[0] === 'bad')) ? '<i class="lb-al">!</i>' : '') + '</span><span class="lb-nm">' + (pl ? esc(Y.lastName(pl.name)) + (f != null ? ' <i>' + Math.round(f) + '</i>' : '') : '<i class="no">비어 있음</i>') + '</span>'
        + (pl ? '<span class="lb-rm" data-lbrm="' + x.id + '" title="빼기">✕</span>' : '') + '</button>';
    }).join('');
    var bench = '<div class="lb-bench"><div class="lb-bh"><b>🪑 후보 <u>' + L.bench.length + '/' + L.n + '</u></b><span class="lb-bn"><button type="button" data-lbn="-1" title="후보 수 줄이기">−</button><button type="button" data-lbn="1" title="후보 수 늘리기">+</button></span><small>' + esc(BK.filter(function (x) { return x[0] === k; })[0][2]) + ' 규칙에 맞춰 바꿔요</small></div><div class="lb-bs">'
      + Array.apply(null, Array(L.n)).map(function (_, i) { var pl = by[L.bench[i]], on = sel && sel.t === 'b' && sel.i === i; return '<button type="button" class="lb-b' + (pl ? '' : ' empty') + (on ? ' sel' : '') + '" data-lbb="' + i + '">' + (pl ? face(pl, 'face') + '<span><b>' + esc(Y.lastName(pl.name)) + '<em class="lb-i sm" data-lbinfo="' + esc(pl.key) + '">i</em></b><small>' + esc(Y.fm642 ? (fmtPos642(pl.raw.pos) || pl.raw.pos || '') : pl.raw.pos || '') + '</small></span><i class="lb-rm" data-lbrmb="' + i + '">✕</i>' : '<span><small>' + (i + 1) + '번 · 비어 있음</small></span>') + '</button>'; }).join('') + '</div></div>';
    // the squad list: FM-style columns (drag a header to move it, click to sort), i = the player window with attributes
    var fitOf = function (pl) { if (selS) { var x = fitSlot(pl, selS, t.roles[selS.id]); return x ? x.f : null; } var m = null; sl.forEach(function (x0) { var x = fitSlot(pl, x0, t.roles[x0.id]); if (x && !x.off && (m == null || x.f > m)) m = x.f; }); return m; };
    var V = {
      pos: function (pl) { return [pl.groups[0] || '', esc(Y.fm642 ? (fmtPos642(pl.raw.pos) || pl.raw.pos || '') : pl.raw.pos || '')]; },
      age: function (pl) { return [pl.age || 0, pl.age ? pl.age + '' : '–']; },
      star: function (pl) { return [pl.raw.card || 0, '<b class="lb-st">' + bkStars(pl.raw.card) + '</b>']; },
      fit: function (pl) { var f = fitOf(pl); return [f == null ? -1 : f, f == null ? '–' : '<b class="' + lv(f) + '">' + Math.round(f) + '</b>']; },
      ctr: function (pl) { var m = bkMonths(d, pl.raw.contract), y = String(pl.raw.contract || '').slice(0, 4); return [m == null ? 999 : m, y ? '<span class="' + (m != null && m <= 6 ? 'lb-bad' : m != null && m <= 12 ? 'lb-warn' : '') + '">' + esc(y) + '</span>' : '–']; },
      min: function (pl) { var m = pl.raw.minutes || 0; return [m, Y.num ? Y.num(m) + "'" : m + "'"]; },
      foot: function (pl) { var f = pl.raw.foot; return [f || '~', f ? esc(f) : '<small class="lb-na" title="다음 업데이트부터 FM에서 읽어요">–</small>']; },
      st: function (pl) { var f = MR[pl.name]; return [pl.raw.injured ? 0 : f ? 1 : 2, pl.raw.injured ? '<em class="lb-tag bad">부상</em>' : f ? '<em class="lb-tag ' + f[0] + '" title="' + esc(f[2]) + '">' + esc(f[1]) + '</em>' : '<em class="lb-tag ok">좋음</em>']; }
    };
    var sk = S.lbSort || (selS ? 'fit' : 'pos'), dir = S.lbDir || (sk === 'pos' || sk === 'age' || sk === 'ctr' ? 1 : -1), G = ['GK', 'CB', 'FB', 'WB', 'DM', 'CM', 'WM', 'W', 'AM', 'ST'];
    var list = P.slice().sort(function (a, b) {
      if (sk === 'pos') { var ga = G.indexOf(a.groups[0]), gb = G.indexOf(b.groups[0]); return (ga - gb) * dir || (fitOf(b) || 0) - (fitOf(a) || 0); }
      var va = V[sk](a)[0], vb = V[sk](b)[0]; return va < vb ? -dir : va > vb ? dir : 0;
    });
    var head = '<tr><th class="lb-h0">선수</th>' + bk.cols.map(function (c) { var n = BK_COLS.filter(function (x) { return x[0] === c; })[0]; return n ? '<th draggable="true" data-lbcol="' + c + '" class="' + (sk === c ? 'on' : '') + '" title="눌러서 정렬 · 끌어서 순서 바꾸기">' + n[1] + (sk === c ? (dir > 0 ? ' ▲' : ' ▼') : '') + '</th>' : ''; }).join('') + '</tr>';
    var rows = list.map(function (pl) {
      var w = inXi[pl.key] ? '<em class="lb-in xi">' + esc((sl.filter(function (x) { return x.id === inXi[pl.key]; })[0] || {}).lab || '선발') + '</em>' : inB[pl.key] ? '<em class="lb-in b">후보</em>' : '';
      return '<tr class="' + (inXi[pl.key] || inB[pl.key] ? 'used' : '') + (pl.raw.injured ? ' inj' : '') + '" data-lbput="' + esc(pl.key) + '"><td><div class="lb-p">' + face(pl, 'face') + '<span><b>' + esc(pl.name) + '</b><button type="button" class="lb-i" data-lbinfo="' + esc(pl.key) + '" title="프로필 · 능력치">i</button>' + w + '</span></div></td>' + bk.cols.map(function (c) { return V[c] ? '<td>' + V[c](pl)[1] + '</td>' : ''; }).join('') + '</tr>';
    }).join('');
    var hint = selS ? '<b>' + esc(selS.lab) + '</b> 자리에 넣을 선수를 고르세요 · 적합 = 이 자리 역할에 맞는 정도' : sel && sel.t === 'b' ? '후보 ' + (sel.i + 1) + '번에 넣을 선수를 고르세요' : '선수를 누르면 빈자리(가장 잘 맞는 곳)나 후보에 들어가요 · 자리를 먼저 누르면 그 자리에 넣어요';
    // checks: the minutes traffic light (스쿼드 플랜 · 출전 시간), injuries, contracts, overlap with the league lineup
    var W = [], names = function (a) { return a.slice(0, 3).map(function (pl) { return Y.lastName(pl.name); }).join(', ') + (a.length > 3 ? ' 외 ' + (a.length - 3) + '명' : ''); };
    var xiP = Object.keys(L.xi).map(function (id) { return by[L.xi[id]]; }).filter(Boolean), allP = xiP.concat(L.bench.map(function (kk) { return by[kk]; }).filter(Boolean));
    var empty = sl.length - xiP.length; if (empty) W.push(['warn', '빈자리 ' + empty + '곳', '자리를 누르고 선수를 골라 주세요.']);
    var inj = allP.filter(function (pl) { return pl.raw.injured; }); if (inj.length) W.push(['bad', '부상자 ' + inj.length + '명', names(inj) + ' · 복귀 전까지 다른 선수로 바꿔 두세요.']);
    var tired = xiP.filter(function (pl) { var f = MR[pl.name]; return f && (f[0] === 'bad' || /노장/.test(f[1])); }); if (tired.length) W.push(['warn', '쉬게 해 줄 선수 ' + tired.length + '명', names(tired) + ' · 선수단 출전 시간 신호등 기준이에요.']);
    var wantP = allP.filter(function (pl) { var f = MR[pl.name]; return f && f[0] === 'good'; }); var wantOut = P.filter(function (pl) { var f = MR[pl.name]; return f && /불만|기회/.test(f[1]) && !inXi[pl.key] && !inB[pl.key]; });
    if (wantOut.length) W.push(['info', '기회가 필요한 선수 ' + wantOut.length + '명', names(wantOut) + ' · 이 명단에 넣으면 출전 시간 불만을 줄여요.']);
    var exp = allP.filter(function (pl) { var m = bkMonths(d, pl.raw.contract); return m != null && m <= 6; }); if (exp.length) W.push(['warn', '계약이 곧 끝나요', names(exp) + ' · 6개월 안에 만료.']);
    if (L.bench.length && !L.bench.some(function (kk) { return by[kk] && by[kk].groups[0] === 'GK'; })) W.push(['warn', '후보에 골키퍼가 없어요', '골키퍼 한 명은 꼭 넣어 두세요.']);
    if (k === 'C' || k === 'K') { var both = xiP.filter(function (pl) { return pl.groups[0] !== 'GK' && Object.keys(bk.L.xi).some(function (id) { return bk.L.xi[id] === pl.key; }); }); if (both.length >= 7) W.push(['info', '리그 선발과 ' + both.length + '명 겹쳐요', '주중 경기라면 몇 명은 쉬게 해도 돼요 · ' + names(both)]); }
    if (k === 'Y') { var u21 = xiP.filter(function (pl) { return (pl.age || 99) <= 21; }).length; W.push([u21 >= 4 ? 'good' : 'info', '21세 이하 선발 ' + u21 + '명', u21 >= 4 ? '유망주에게 출전 시간을 주는 명단이에요.' : '4명 이상이면 유망주 명단다워요.']); }
    if (!W.length) W.push(['good', '확인할 것 없음', '부상 · 피로 · 계약 모두 괜찮아요.']);
    var chk = '<div class="lb-chk"><h4>⚠️ 확인할 것</h4>' + W.map(function (w) { return '<div class="tl-c ' + (w[0] === 'bad' ? 'warn' : w[0]) + '"><b>' + (w[0] === 'good' ? '✅ ' : w[0] === 'info' ? 'ℹ️ ' : '⚠️ ') + esc(w[1]) + '</b><span>' + esc(w[2]) + '</span></div>'; }).join('') + '</div>';
    var fm = '<div class="lb-fm"><h4>💾 FM에 저장하기 <small>야고비는 FM을 건드리지 않아요</small></h4><ol><li>FM <b>전술 → 선발 명단</b>에서 왼쪽 그림대로 넣기</li><li><b>빠른 선발 ▼ → 팀 라인업 관리</b>에서 저장</li><li>이름: <input type="text" maxlength="24" data-lbfm="' + k + '" value="' + esc(L.fm || '') + '" placeholder="예: 컵"></li></ol>'
      + '<button type="button" class="ghost sm" data-lbcopy="1">📋 자리별 명단 복사</button>' + (k === 'B' || k === 'P' ? ' <button type="button" class="ghost sm" data-tlplan="' + (k === 'B' ? 'B' : 'C') + '">이 플랜 전술 펼쳐 보기 · FM 전술 ' + (k === 'B' ? 2 : 3) + '번 칸</button>' : '')
      + '<p class="lb-soon">🧪 다음 경기 대회에 맞춰 FM에 저장한 명단을 자동으로 불러오기 · 준비 중 (FM 시험 뒤 실험 기능으로)</p></div>';
    var plan = k === 'B' || k === 'P' ? '<p class="lb-plan"><b>' + esc(t.name) + '</b> · ' + esc(t.when || '') + ' · 교체: ' + esc(t.sub || '') + '</p>' : '';
    return '<div class="lb">' + chips + plan + '<div class="lb-main"><div class="lb-left"><div class="lb-pitch"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><rect x="2" y="1.5" width="96" height="97" class="ln"/><line x1="2" y1="50" x2="98" y2="50" class="ln"/><circle cx="50" cy="50" r="9" class="ln"/><rect x="24" y="1.5" width="52" height="15" class="ln"/><rect x="24" y="83.5" width="52" height="15" class="ln"/></svg>' + nodes + '<small class="tl-key">' + esc(t.form) + ' · 숫자 = 그 자리 적합도</small></div>' + bench
      + '<div class="lb-tools"><button type="button" class="ghost sm" data-lbauto="1">🪄 비서가 채우기</button><button type="button" class="ghost sm" data-lbclear="1">🧹 비우기</button>' + (k !== 'L' ? '<button type="button" class="ghost sm" data-lbfrom="L">📄 리그 명단 복사해 오기</button>' : '') + '</div></div>'
      + '<div class="lb-right"><p class="lb-hint">' + hint + '</p><div class="lb-list"><table class="tl-tab sm lb-tab"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div><div class="lb-side">' + chk + fm + '</div></div></div>'
      + '<p class="tl-foot">명단은 시즌 전에 한 번 만들어 두는 용도예요. ' + (nx ? '다음 경기: ' + esc(nx.comp || '') + ' → ' + esc((BK.filter(function (x) { return x[0] === nk; })[0] || ['', '', ''])[2]) + ' 명단' : '') + ' · 바뀐 내용은 이 세이브에 자동 저장돼요.</p></div>';
  }
  // ⓘ beside a name: FM-style profile on hover (click pins it) — the visible attributes in FM's three columns, colour by band.
  var PF_COLS = { gk: [['골키핑', ['AerialReach', 'CommandOfArea', 'Communication', 'Eccentricity', 'FirstTouch', 'Handling', 'Kicking', 'OneOnOnes', 'Passing', 'TendencyToPunch', 'Reflexes', 'RushingOut', 'Throwing']]],
    out: [['기술', ['Corners', 'Crossing', 'Dribbling', 'Finishing', 'FirstTouch', 'FreeKicks', 'Heading', 'LongShots', 'LongThrows', 'Marking', 'Passing', 'PenaltyTaking', 'Tackling', 'Technique']]],
    both: [['정신', ['Aggression', 'Anticipation', 'Bravery', 'Composure', 'Concentration', 'Decisions', 'Determination', 'Flair', 'Leadership', 'Movement', 'Positioning', 'Teamwork', 'Vision', 'WorkRate']], ['신체', ['Acceleration', 'Agility', 'Balance', 'JumpingReach', 'NaturalFitness', 'Pace', 'Stamina', 'Strength']]] };
  var PF_KO = { Eccentricity: '기행', TendencyToPunch: '펀칭 성향', PenaltyTaking: '페널티킥', Movement: '오프 더 볼', Communication: '소통', RushingOut: '뛰쳐나오기' };
  function pfKo(a) { return PF_KO[a] || (Y.attrKo ? Y.attrKo(a) : a); }
  function profileHtml(d, pl, t, sl) {
    var A = pl.attrs || {}, gk = pl.groups[0] === 'GK', cols = (gk ? PF_COLS.gk : PF_COLS.out).concat(PF_COLS.both), r = pl.raw, MR = null;
    try { (Y.dkMinuteRows ? Y.dkMinuteRows(d).flagged : []).forEach(function (x) { if (Y.cleanName(x.p.name) === pl.name) MR = x.flag; }); } catch (e) { }
    var cell = function (a) { var v = A[a]; return v == null ? '' : '<div><span>' + esc(pfKo(a)) + '</span><b class="pf' + (v >= 16 ? 4 : v >= 11 ? 3 : v >= 6 ? 2 : 1) + '">' + v + '</b></div>'; };
    var roles = []; (pl.groups || []).slice(0, 2).forEach(function (g) { rolesFor(pl, g, 'ip').slice(0, 2).forEach(function (x) { if (!roles.some(function (y) { return y.k === x.k; })) roles.push(x); }); });
    roles.sort(function (a, b) { return b.f - a.f; });
    var best = null; (sl || []).forEach(function (x) { var f = fitSlot(pl, x, t.roles[x.id]); if (f && (!best || f.f > best.f)) best = { lab: x.lab, f: f.f }; });
    var m = bkMonths(d, r.contract), kv = function (k, v, c) { return '<div><small>' + k + '</small><b' + (c ? ' class="' + c + '"' : '') + '>' + v + '</b></div>'; };
    return '<div class="pf-h">' + face(pl, 'face') + '<div><b>' + esc(pl.name) + '</b><small>' + (pl.age ? pl.age + '세 · ' : '') + esc(Y.fm642 ? (fmtPos642(r.pos) || r.pos || '') : r.pos || '') + (r.number ? ' · #' + esc(r.number) : '') + '</small></div><span class="pf-st">★ ' + bkStars(r.card) + '</span></div>'
      + '<div class="pf-k">' + kv('계약', esc(String(r.contract || '–').slice(0, 7)), m != null && m <= 6 ? 'lb-bad' : m != null && m <= 12 ? 'lb-warn' : '') + kv('주급', esc(r.wageText ? r.wageText.replace(/\s*p\/w$/, '') : '–')) + kv('출전', (r.apps || 0) + '경기 · ' + (Y.num ? Y.num(r.minutes || 0) : r.minutes || 0) + "'") + kv('평점', r.rating ? (+r.rating).toFixed(2) : '–') + kv('상태', r.injured ? '부상' : MR ? esc(MR[1]) : esc(r.morale ? (Y.moraleLevel ? (Y.moraleLevel(r.morale) || {}).t || r.morale : r.morale) : '좋음'), r.injured ? 'lb-bad' : MR && MR[0] !== 'good' ? 'lb-warn' : '') + '</div>'
      + pfPos(r) + (Object.keys(A).length ? '<div class="pf-a">' + cols.map(function (c) { return '<div class="pf-c"><h5>' + c[0] + '</h5>' + c[1].map(cell).join('') + '</div>'; }).join('') + '</div>' : '<p class="pf-none">능력치를 아직 못 받았어요. FM에서 이 선수 화면을 한 번 열면 채워져요.</p>')
      + (roles.length || best ? '<div class="pf-r">' + (best ? '<span class="on">이 전술 최적 <b>' + esc(best.lab) + ' ' + Math.round(best.f) + '</b></span>' : '') + roles.slice(0, 3).map(function (x) { return '<span>' + esc(roleName(x.k, 1)) + ' <b class="' + lv(x.f) + '">' + Math.round(x.f) + '</b></span>'; }).join('') + '</div>' : '')
      + '<p class="pf-f">보이는 능력치만 · <button type="button" data-lbfull="' + esc(r.name) + '">선수 창 전체 보기 ›</button></p>';
  }
  // every position he can play (FM's natural ones bright, the secondary ones dim) and his feet; older data only has the best position
  function pfPos(r) {
    var sp = function (x) { return String(x || '').split(/\s*,\s*/).filter(Boolean); }, nat = sp(r.poss), sec = sp(r.poss2);
    if (!nat.length) nat = sp(r.bestPos || r.pos);
    var feet = r.foot || r.footL || r.footR ? '<span class="pf-ft">🦶 ' + (r.foot ? '<b>' + esc(r.foot) + '</b>' : '') + (r.footL ? ' <small>왼발 ' + esc(r.footL) + '</small>' : '') + (r.footR ? ' <small>오른발 ' + esc(r.footR) + '</small>' : '') + '</span>' : '<span class="pf-ft na" title="다음 업데이트(PC 확인 뒤)부터 FM에서 읽어요">🦶 주발 –</span>';
    return '<div class="pf-pos"><span class="pf-pl">가능 포지션</span>' + nat.map(function (x) { return '<em class="n">' + esc(x) + '</em>'; }).join('') + sec.map(function (x) { return '<em>' + esc(x) + '</em>'; }).join('') + feet + '</div>';
  }
  var PF = { el: null, key: null, pin: false, t: 0 };
  function pfShow(btn, pin) {
    var d = Y.state.data; if (!d) return; var k = btn.getAttribute('data-lbinfo'), pl = people(d).mine.filter(function (x) { return x.key === k; })[0]; if (!pl) return;
    clearTimeout(PF.t); var s = load(d), bk = bkOf(s), t = bkTac(s.cur, bk.cur);
    if (!PF.el) { PF.el = document.createElement('div'); PF.el.className = 'pf-card'; document.body.appendChild(PF.el); PF.el.addEventListener('mouseenter', function () { clearTimeout(PF.t); }); PF.el.addEventListener('mouseleave', function () { if (!PF.pin) pfHide(200); }); }
    if (PF.key !== k) PF.el.innerHTML = profileHtml(d, pl, t, slotsOf(t.form)); PF.key = k; PF.pin = !!pin; PF.el.classList.toggle('pin', PF.pin); PF.el.style.display = 'block';
    var r = btn.getBoundingClientRect(), w = PF.el.offsetWidth, h = PF.el.offsetHeight, x = r.right + 10, y = r.top - 20;
    if (x + w > window.innerWidth - 8) x = Math.max(8, r.left - w - 10); y = Math.max(8, Math.min(y, window.innerHeight - h - 8));
    PF.el.style.left = x + 'px'; PF.el.style.top = y + 'px';
  }
  function pfHide(ms) { clearTimeout(PF.t); PF.t = setTimeout(function () { if (PF.el) PF.el.style.display = 'none'; PF.key = null; PF.pin = false; }, ms || 0); }
  document.addEventListener('mouseover', function (e) { var b = e.target.closest && e.target.closest('[data-lbinfo]'); if (b && !PF.pin) { clearTimeout(PF.t); PF.t = setTimeout(function () { pfShow(b, false); }, 120); } });
  document.addEventListener('mouseout', function (e) { var b = e.target.closest && e.target.closest('[data-lbinfo]'); if (b && !PF.pin && !(e.relatedTarget && PF.el && PF.el.contains(e.relatedTarget))) pfHide(220); });
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('.te-kbtn[data-tlmine]')) { e.preventDefault(); e.target.click(); } });   // shape-use-v1: KPI button by keyboard
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && PF.el && PF.el.style.display === 'block') pfHide(0); });
  document.addEventListener('click', function (e) { if (!PF.el || PF.el.style.display !== 'block') return; var f = e.target.closest && e.target.closest('[data-lbfull]'); if (f) { pfHide(0); try { Y.openPlayer(f.getAttribute('data-lbfull')); } catch (er) { } return; } if (!PF.el.contains(e.target) && !(e.target.closest && e.target.closest('[data-lbinfo]'))) pfHide(0); }, true);
  function bookCopy(d, s) {
    var bk = bkOf(s), k = bk.cur, L = bk[k], t = bkTac(s.cur, k), by = {}; people(d).mine.forEach(function (pl) { by[pl.key] = pl; });
    var x = BK.filter(function (z) { return z[0] === k; })[0], lines = [x[2] + ' 명단 (' + t.form + ') · FM 저장 이름 "' + (L.fm || x[2]) + '"'];
    slotsOf(t.form).forEach(function (sl0) { var pl = by[L.xi[sl0.id]]; lines.push(sl0.lab + ' ' + (pl ? pl.name : '–')); });
    lines.push('후보: ' + L.bench.map(function (kk) { return by[kk] ? by[kk].name : ''; }).filter(Boolean).join(', '));
    return lines.join('\n');
  }
  // a click on a player: into the chosen slot / bench place, or the best empty slot, or the first empty bench place
  function bookPut(d, s, key) {
    var bk = bkOf(s), k = bk.cur, L = bk[k], t = bkTac(s.cur, k), sel = S.lbSel && S.lbSel.c === k ? S.lbSel : null, pl = people(d).mine.filter(function (x) { return x.key === key; })[0]; if (!pl) return;
    var from = null; Object.keys(L.xi).forEach(function (id) { if (L.xi[id] === key) from = { t: 'xi', id: id }; }); var bi = L.bench.indexOf(key); if (bi >= 0) from = { t: 'b', i: bi };
    var take = function () { if (!from) return; if (from.t === 'xi') delete L.xi[from.id]; else L.bench.splice(from.i, 1); };
    if (sel && sel.t === 'xi') { var old = L.xi[sel.id]; take(); if (old && old !== key && from) { if (from.t === 'xi') L.xi[from.id] = old; else L.bench.splice(Math.min(from.i, L.bench.length), 0, old); } L.xi[sel.id] = key; S.lbSel = null; return; }
    if (sel && sel.t === 'b') { var o2 = L.bench[sel.i]; take(); if (o2 && o2 !== key && from && from.t === 'xi') L.xi[from.id] = o2; else if (o2 && o2 !== key) { var j = L.bench.indexOf(o2); if (j >= 0) L.bench.splice(j, 1); } L.bench.splice(Math.min(sel.i, L.bench.length), 0, key); L.bench = L.bench.slice(0, L.n); S.lbSel = null; return; }
    if (from) return;
    var best = null; slotsOf(t.form).forEach(function (x) { if (L.xi[x.id]) return; var f = fitSlot(pl, x, t.roles[x.id]); if (f && (!best || f.f > best.f)) best = { id: x.id, f: f.f }; });
    if (best) L.xi[best.id] = key; else if (L.bench.length < L.n) L.bench.push(key); else try { Y.toast('🪑', '후보가 꽉 찼어요', '후보 칸을 먼저 비우거나 + 로 늘려 주세요', false); } catch (e) { }
  }
  // 🎯 set-piece takers from the visible numbers
  // sp-corner-v1 (jacob 12-10 울티밋 스위트 '코너킥 루틴 설계'): one attacking-corner routine from our own visible attributes — where the
  // ball goes and who stands where (FM 전술 › 세트피스 화면). Foot (in/out-swing) is not visible, so the delivery spot follows the box's
  // air power only. Community rule of thumb, not an engine number; the lab's own corner keyword (t.sp) is compared when there is one.
  function cornerPlan(E, t) {
    var all = E.P.mine.filter(function (pl) { return !pl.raw.injured && pl.groups.indexOf('GK') < 0 && pl.attrs; }), xi = E.xiUsed, used = {};
    var g = function (a, k) { return a[k] == null ? 0 : +a[k]; }, bonus = function (pl) { return xi[pl.key] ? 0.6 : 0; };
    var take = function (fn) { var b = null; all.forEach(function (pl) { if (used[pl.key]) return; var v = fn(pl.attrs); if (v == null) return; v += bonus(pl); if (!b || v > b.v) b = { pl: pl, v: v }; }); if (b) used[b.pl.key] = 1; return b; };
    var air = function (a) { return g(a, 'Heading') * 0.35 + g(a, 'JumpingReach') * 0.35 + g(a, 'Strength') * 0.15 + g(a, 'Bravery') * 0.15; };
    var kick = take(function (a) { return a.Corners == null ? null : g(a, 'Corners') * 0.7 + g(a, 'Technique') * 0.3; });
    var t1 = take(air), t2 = take(air), scr = take(function (a) { return g(a, 'Strength') * 0.5 + g(a, 'Bravery') * 0.3 + g(a, 'JumpingReach') * 0.2; });
    var edge = take(function (a) { return g(a, 'LongShots') * 0.5 + g(a, 'Technique') * 0.3 + g(a, 'Composure') * 0.2; });
    var back = [take(function (a) { return g(a, 'Pace') * 0.5 + g(a, 'Acceleration') * 0.2 + g(a, 'Positioning') * 0.3; }), take(function (a) { return g(a, 'Pace') * 0.5 + g(a, 'Acceleration') * 0.2 + g(a, 'Positioning') * 0.3; })].filter(Boolean);
    if (!kick || !t1) return null;
    var top = [t1, t2].filter(Boolean).map(function (x) { return x.v - bonus(x.pl); }), pw = top.reduce(function (a, b) { return a + b; }, 0) / top.length;
    var R = pw >= 14 ? { k: 'near', n: '니어 포스트 공략', ball: '가까운 포스트', why: '박스 안 공중볼이 강해요 (상위 두 명 평균 ' + pw.toFixed(1) + '). 가까운 포스트로 빠르게 붙이고 제일 센 선수가 먼저 들어가요.' }
      : pw >= 12 ? { k: 'far', n: '파포스트 + 중앙 섞기', ball: '먼 포스트', why: '공중볼은 보통이에요 (평균 ' + pw.toFixed(1) + '). 먼 포스트로 띄워 수비가 따라 움직이게 하고, 떨어진 공을 중앙에서 노려요.' }
      : { k: 'short', n: '짧은 코너 · 컷백', ball: '짧게', why: '박스 안 공중볼이 약해요 (평균 ' + pw.toFixed(1) + '). 높게 띄우면 수비가 먼저 따요. 짧게 주고받아 박스 가장자리로 컷백해요.' };
    var rows = R.k === 'short' ? [['키커', kick, '짧게 받을 선수와 주고받기'], ['박스 가장자리', edge, '컷백 받아 슈팅'], ['가까운 포스트', t1, '수비를 끌고 들어가기'], ['먼 포스트', t2, '흘러나온 공']]
      : [['키커', kick, R.ball + '로'], ['가까운 포스트', R.k === 'near' ? t1 : t2, R.k === 'near' ? '제일 센 공중볼 · 먼저 들어가기' : '수비 끌어내기'], ['먼 포스트', R.k === 'near' ? t2 : t1, R.k === 'near' ? '흘러온 공 마무리' : '제일 센 공중볼 · 늦게 들어가기'], ['골키퍼 방해', scr, '키퍼 앞에 서서 막기'], ['박스 가장자리', edge, '세컨드 볼 · 중거리']];
    rows = rows.filter(function (r) { return r[1]; }).concat(back.length ? [['뒤에 남기', back, '역습 대비 · 빠른 선수']] : []);
    var cur = (t && t.sp || []).join(' '), curK = /가까운/.test(cur) ? 'near' : /먼/.test(cur) ? 'far' : /짧/.test(cur) ? 'short' : '';
    return { R: R, rows: rows, cur: curK, curTxt: cur };
  }
  function cornerHtml(E, t) {
    var C = null; try { C = cornerPlan(E, t); } catch (e) { C = null; } if (!C) return '';
    var nm = function (x) { return '<b>' + esc(Y.lastName ? Y.lastName(x.pl.name) : x.pl.name) + '</b>' + (E.xiUsed[x.pl.key] ? '<em class="tl-xi">주전</em>' : ''); };
    var note = C.cur && C.cur !== C.R.k ? '<p class="tl-cn-w">지금 계획은 "' + esc(C.curTxt) + '"예요. 우리 선수로는 ' + esc(C.R.ball) + ' 쪽이 더 맞아 보여요.</p>' : C.cur ? '<p class="tl-cn-ok">✓ 지금 계획의 코너 방향과 같아요</p>' : '';
    return '<div class="tl-cn"><h4>🚩 코너킥 루틴 추천 <small>' + esc(C.R.n) + ' · 보이는 능력치로</small></h4><p class="tl-cn-why">' + esc(C.R.why) + '</p>' + note
      + '<div class="tl-cn-g">' + C.rows.map(function (r) { return '<div><small>' + esc(r[0]) + '</small><span>' + (Array.isArray(r[1]) ? r[1].map(nm).join(' · ') : nm(r[1])) + '</span><i>' + esc(r[2]) + '</i></div>'; }).join('') + '</div>'
      + '<p class="tl-foot">FM: 전술 › 세트피스 › 공격 코너킥에서 이 자리대로 넣어요. 왼발 · 오른발(인스윙 · 아웃스윙)은 게임이 안 보여줘서 빼고 골랐어요. 커뮤니티 통설이라 검증된 수치는 아니에요.</p></div>';
  }
  function setHtml(E, t) {
    var all = E.P.mine.filter(function (pl) { return !pl.raw.injured && pl.groups.indexOf('GK') < 0; }), xi = E.xiUsed;
    var pick = function (fn, n) { return all.map(function (pl) { return { pl: pl, v: fn(pl.attrs) }; }).filter(function (x) { return x.v != null; }).sort(function (a, b) { return (b.v + (xi[b.pl.key] ? 0.6 : 0)) - (a.v + (xi[a.pl.key] ? 0.6 : 0)); }).slice(0, n); };
    var g = function (a, k) { return a[k] == null ? 0 : a[k]; };
    var B = [['🚩 코너킥', function (a) { return a.Corners == null ? null : g(a, 'Corners') * 0.7 + g(a, 'Technique') * 0.3; }, 2, '코너 · 테크닉', '오른발/왼발은 게임이 안 보여줘서 양쪽 다 이 둘로 맞춰 보세요'],
      ['🎯 프리킥', function (a) { return a.FreeKicks == null ? null : g(a, 'FreeKicks') * 0.6 + g(a, 'Technique') * 0.2 + g(a, 'LongShots') * 0.2; }, 2, '프리킥 · 테크닉 · 중거리', ''],
      ['⚪ 페널티킥', function (a) { return a.PenaltyTaking == null ? null : g(a, 'PenaltyTaking') * 0.6 + g(a, 'Composure') * 0.4; }, 3, '페널티 · 침착성', '1·2·3순위'],
      ['🗼 공중볼 타깃', function (a) { return g(a, 'Heading') * 0.35 + g(a, 'JumpingReach') * 0.35 + g(a, 'Strength') * 0.15 + g(a, 'Bravery') * 0.15; }, 3, '헤딩 · 점프 · 몸싸움 · 용감성', '코너 때 니어·파·박스 중앙에 한 명씩'],
      ['🤾 롱 스로인', function (a) { return a.LongThrows == null || a.LongThrows < 13 ? null : a.LongThrows; }, 2, '롱 스로인 13+', '']];
    return cornerHtml(E, t) + '<div class="tl-sets">' + B.map(function (b) {
      var L = pick(b[1], b[2]);
      return '<div class="tl-set"><h4>' + b[0] + '<small>' + esc(b[3]) + '</small></h4>' + (L.length ? L.map(function (x, i) { return '<div class="tl-p sm">' + face(x.pl, 'face') + '<span><b>' + (b[2] === 3 && /페널티/.test(b[0]) ? (i + 1) + '. ' : '') + esc(x.pl.name) + (xi[x.pl.key] ? ' <em class="tl-xi">주전</em>' : '') + '</b></span><strong class="' + lv((x.v - 1) / 19 * 100) + '">' + x.v.toFixed(1) + '</strong></div>'; }).join('') : '<p class="empty">선수가 없어요.</p>') + (b[4] ? '<p class="tl-foot">' + esc(b[4]) + '</p>' : '') + '</div>';
    }).join('') + '</div><p class="tl-foot">🔥 커뮤니티에서는 니어 포스트 코너가 엔진에서 골이 잘 난다는 이야기가 많아요 (검증된 수치는 아니에요).</p>';
  }
  // 📊 report card: the matches played while a tactic was marked "쓰는 중" (the manager marks it; FM's own tactic is not read)
  function matchList(d) {
    var R = (d.recent || []).filter(function (g) { return g && g.date && g.gf != null; }), X = {};
    try { (Y.mcStore(d).list || []).forEach(function (r) { var h = r.mineHome != null ? !!r.mineHome : r.home === d.club, a = h ? r.hStats : r.aStats, b = h ? r.aStats : r.hStats; X[String(r.date).slice(0, 10)] = { xf: a && a.ExpectedGoals != null ? +a.ExpectedGoals : null, xa: b && b.ExpectedGoals != null ? +b.ExpectedGoals : null, pos: a && a.TotalPossession != null ? +a.TotalPossession : null, tk: a && a.TackleCompleted != null ? +a.TackleCompleted : null, inc: h ? r.aInc : r.hInc, mine: h ? r.hInc : r.aInc, hs: h ? +r.hs : +r['as'], as: h ? +r['as'] : +r.hs }; }); } catch (e) { }
    return R.map(function (g) { var x = X[String(g.date).slice(0, 10)] || {}; return { id: g.date + '|' + g.opp, date: String(g.date).slice(0, 10), opp: g.opp, home: g.home, gf: +g.gf, ga: +g.ga, xf: x.xf, xa: x.xa, pos: x.pos, tk: x.tk, inc: x.inc, mine: x.mine }; });
  }
  function tally(d, s) {
    var L = matchList(d), ch = false; s.games = s.games || {};
    if (s.use && (s.use.src!=='current' || currentTactic(d)?.name===s.use.name)) L.forEach(function (g) { if (!s.games[g.id] && g.date >= s.use.from) { s.games[g.id] = s.use.name; ch = true; } });
    if (ch) save(d, s);
    var by = Object.create(null); L.forEach(function (g) { var n = s.games[g.id]; if (!n) return; var o = by[n] = by[n] || { n: n, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, xf: 0, xa: 0, xn: 0, last: [] }; o.p++; o.gf += g.gf; o.ga += g.ga; if (g.gf > g.ga) o.w++; else if (g.gf < g.ga) o.l++; else o.d++; if (g.xf != null && g.xa != null) { o.xf += g.xf; o.xa += g.xa; o.xn++; } o.last.push(g.gf > g.ga ? 'W' : g.gf < g.ga ? 'L' : 'D'); });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.p - a.p; });
  }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  // tl-long-v1 (jacob 12-07 '한 전술 오래 쓰기' + 'FM27 전술 숙련도 학습해서'): FM27's tactical familiarity rewards keeping one shape
  // (Ingenuity ~30k matches: the same 4-3-3 learned vs new = 55% vs 47% wins; FM-Arena ≈ +3 pts). Yagobi can't read FM's bar, so it
  // logs the shape FM reports and prices a switch: a better fit only wins when it beats the cost of starting familiarity again.
  var MIND7 = ['극단적 수비형', '수비형', '신중형', '일반형', '지배형', '공격형', '극단적 공격형'];
  function mindStep(m, k) { var i = MIND7.indexOf(fmMind(m).split(' (')[0].trim()); if (i < 0) i = 3; return MIND7[Math.max(0, Math.min(6, i + k))]; }
  function fmShapeLog(d, s) { try { var f = formOf(d), gd = String(d.gameDate || '').slice(0, 10); if (!FORMS[f] || !gd) return; s.fmf = Array.isArray(s.fmf) ? s.fmf : []; var l = s.fmf[s.fmf.length - 1]; if (!l || l.f !== f) { s.fmf.push({ at: gd, f: f }); s.fmf = s.fmf.slice(-12); save(d, s); } } catch (e) { } }
  function famOf(d, s) { var u = s.use; if (!u) return null; var dd = Math.max(0, days(u.from, d.gameDate) || 0), gp = (tally(d, s).filter(function (x) { return x.n === u.name; })[0] || { p: 0 }).p; return { fam: Math.min(100, Math.round(dd * 1.6 + gp * 7 + (u.base || 0))), dd: dd, gp: gp }; }
  function switchCost(F) { return 3 + Math.round((F ? F.fam : 0) / 12); }   // 3 (nothing learned yet) … 11 (fully learned) fit points
  function curScore(E, t, d) { return E.team * 0.6 + (styleFit(E, t.st) || 0) * 0.4 + (d ? resAdj(d, t.form) : 0); }
  function htFixes(d, t) { var o = Y.loadJson(Y.careerKey(d, 'htfix'), null), nm = String(t.name || '').replace(/ · 수정$/, '').slice(0, 40); var L = (o && Array.isArray(o.L) ? o.L : []).filter(function (x) { return String(x.t || '').replace(/ · 수정$/, '') === nm; }).slice(-8), by = {};
    L.forEach(function (x) { var b = by[x.f] || (by[x.f] = { f: x.f, p: x.p, n: 0, h: [] }); b.n++; if (x.h) b.h.push(x.h); }); return { n: L.length, R: Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.n - a.n; }) }; }
  function longCard(d, s, t, E) {
    fmShapeLog(d, s);
    var gd = String(d.gameDate || '').slice(0, 10), F = famOf(d, s), sw = (s.fmf || []).filter(function (x, i) { return i > 0 && (days(x.at, gd) || 0) <= 56; });
    var chain = sw.length ? [(s.fmf[s.fmf.indexOf(sw[0]) - 1] || {}).f].concat(sw.map(function (x) { return x.f; })).filter(Boolean).join(' → ') : '';
    var churn = 2 * Math.min(3, Math.max(0, sw.length - 1)), rec = recommend(d)[0], cost = switchCost(F) + churn, gap = rec && rec.form !== t.form ? rec.score - curScore(E, t, d) : 0, ti = tiOf(t, E);
    var tv = function (g, nm) { var r = (ti[g] || []).filter(function (x) { return x[0] === nm; })[0]; return r ? String(r[1]).split(' · ')[0].split(' (')[0] : ''; };
    var m0 = fmMind(t.mind || STYLES[t.st].mind).split(' (')[0].trim(), up = mindStep(m0, 1) === '극단적 공격형' ? m0 : mindStep(m0, 1);
    var gears = [['⚙️', '기본', '처음부터', [m0, tv('oop', '압박 기준선') ? '압박 기준선 ' + tv('oop', '압박 기준선') : '', tv('ip', '템포') ? '템포 ' + tv('ip', '템포') : ''].filter(Boolean).join(' · ')],
      ['🛡', '지킬 때', '이기고 75분+', mindStep(m0, -1) + ' · 템포 낮게 · 시간 보내기 · 낮은 블록은 여기서만'],
      ['⚡', '따라갈 때', '한 골 지고 60분+', up + (up === m0 ? ' 그대로' : '') + ' · 풀백 공격 가담 · 2골 차로 지면 더 올리지 않기']];
    var L = '<div class="tl-lg"><h4>🧭 한 전술 오래 쓰기<small>FM27 전술 숙련도</small></h4>'
      + (F ? '<div class="tl-fam-r"><span>' + esc(s.use.name) + '</span>' + bar(F.fam) + '<b class="' + lv(F.fam) + '">' + F.fam + '%</b></div><p class="tl-hint">적응 (추정) · ' + F.gp + '경기째 · FM 전술 화면의 숙련도 막대가 정확한 값이에요</p>' : '<p class="tl-hint">FM에 옮긴 뒤 3단계의 \'✅ 다 옮겼어요\'를 누르면 이 전술 적응을 짐작해요.</p>')
      + (sw.length === 1 ? '<p class="tl-hint">최근 8주 안에 모양을 한 번 바꿨어요 (' + esc(chain) + '). 공 소유 시 형태·압박 트랩 숙련도를 다시 쌓는 중이라, 전술 훈련을 조금 늘리는 걸 추천해요.</p>' : '')   // fam-v1 (Fable 1211)
      + (sw.length >= 2 ? '<p class="tl-lgw">⚠️ 최근 8주 동안 FM 전술 모양을 <b>' + sw.length + '번</b> 바꿨어요 (' + esc(chain) + '). 바꿀 때마다 새 모양에 다시 익숙해져야 해요. 가장 중요한 공 소유 시 형태·압박 트랩 숙련도도 다시 쌓아야 해요 (다 익히면 각 시즌 승점 약 3점 차이).</p>' : '')
      + (gap > 0 ? '<p class="tl-lgc"><span>비서 추천 맨 위 <b>' + rec.form + ' ' + esc(STYLES[rec.st].n) + '</b> +' + Math.round(gap) + '점</span><em class="' + (gap < cost ? 'k' : 'g') + '">' + (gap < cost ? '&lt;' : '&gt;') + '</em><span>바꾸는 비용 <b>' + cost + '점</b>' + (churn ? ' <small>(자주 바꿔서 +' + churn + ')</small>' : '') + '</span><small>' + (gap < cost ? '모양은 그대로 두고 지침 기어로 맞춰요' : '바꿀 만해요. 바꾸면 최소 6경기는 그대로 쓰고, 2~3주는 전술 훈련을 늘리는 걸 추천해요') + '</small></p>' : '')
      + '<div class="tl-gears">' + gears.map(function (g) { return '<div><b>' + g[0] + ' ' + g[1] + '</b><small>' + g[2] + '</small><span>' + esc(g[3]) + '</span></div>'; }).join('') + '</div>'
      + '<details class="tl-lgf"><summary>FM27 숙련도에서 배운 것</summary><ul><li>숙련도 8칸 중 경기에 가장 크게 남는 건 <b>공 소유 시 형태 · 압박 트랩</b> (각 시즌 승점 약 3점), 그다음 <b>압박 기준선</b> (40 아래로만 안 떨어지게)이에요. 나머지는 1점 안팎이거나 뚜렷한 효과가 없어요 (커뮤니티 엔진 연구, 12월 정정판).</li><li>훈련으로 쌓은 몫은 시간이 지나면 줄어요. 시즌 중에도 매주 이 둘이 든 전술 훈련을 넣는 걸 추천해요 (훈련 › 📅 이번 주 카드).</li><li>같은 4-3-3이라도 익숙한 팀이 새로 쓴 팀보다 승률 +8%p (약 3만 경기 실험). 낯선 모양으로 바꾸면 그만큼 손해예요.</li><li>지침이 적고 단순할수록 빨리 익혀요. 복잡한 전술은 다 익히면 더 세지만 오래 걸려요.</li><li>FM 전술 화면에서 이 전술을 1순위(주 훈련 전술)로 두면 훈련 때 익혀요. 2·3순위도 조금씩 익어요.</li><li>몇 경기 졌다고 바로 갈아엎지 않기. 기어(지침만)로 맞추고 6경기쯤 보고 정해요.</li><li>야고비는 FM의 숙련도 막대를 읽지 못해서 날짜와 경기 수로 짐작해요.</li></ul></details></div>';
    var H = htFixes(d, t), R0 = '<div class="tl-lg"><h4>🔁 하프타임에 자주 고친 것<small>매치센터에서 ✓ 누른 기록 · 이 전술만</small></h4>';
    if (!H.n) R0 += '<p class="tl-hint">하프타임 계획의 \'바꿨으면 눌러서 기록\'을 누르면 여기에 경기당 한 줄로 쌓여요. 경기 중 바꾼 지침은 FM이 저장하지 않아서 다음 경기엔 원래대로 돌아가요.</p>';
    else R0 += '<p class="tl-hint">최근 ' + H.n + '경기 기록 · 경기 중 바꾼 지침은 FM이 저장하지 않아요</p>' + H.R.slice(0, 4).map(function (r) { var hot = r.n >= 3; return '<div class="tl-hf' + (hot ? ' hot' : '') + '"><span><b>' + esc(r.f) + '</b>' + (r.h[0] ? '<small>' + esc(r.h[r.h.length - 1]) + '</small>' : '') + '</span><i>' + new Array(Math.min(r.n, 8) + 1).join('<u></u>') + '</i><em>' + r.n + '번</em>' + (hot ? '<p><span>' + r.n + '번 고쳤어요 → <b>기본값으로 바꾸는 게 좋아요</b></span><small>🧭 FM: 전술 › ' + esc(r.p || r.f) + ' → 바꾼 뒤 전술 저장 · 연구실에서도 같은 줄을 바꿔 두면 다음 체크가 맞아요</small></p>' : '') + '</div>'; }).join('');
    R0 += '</div>';
    var LT = ''; try { var TB = Y.lateTable && Y.lateTable(d); if (TB) LT = '<details class="tl-lt"' + (S.ltOpen === false ? '' : ' open') + ' data-tllt="1"><summary>⏱ 막판 운영표 <small>' + (TB.base ? '지금 연구실 전술 (' + esc(TB.base) + ') 기준' : 'FM 플레이 성향 기준 · 연구실 전술을 FM에서 쓰면 이름으로 나와요') + ' · 모양은 그대로, FM 경기 중 지침만 · 경기 중엔 칸이 바뀔 때 비서가 한 번 알려요</small></summary><table><thead><tr><th></th><th>~60분</th><th>60~75분</th><th>75~85분</th><th>85분~</th></tr></thead><tbody>'
      + TB.rows.map(function (r) { return '<tr><th>' + esc(r.lab) + '</th>' + r.cells.map(function (g) { return '<td class="' + g.k + '"><b>' + g.ic + ' ' + esc(g.n) + '</b><span>' + esc(g.mind) + (g.what ? ' · ' + esc(g.what) : '') + '</span></td>'; }).join('') + '</tr>'; }).join('')
      + '</tbody></table><p class="tl-hint">🧊 버티기 = 두 골 차 이상 질 때 더 올리지 않기 (일찍 올리면 뒷공간이 열려 더 먹어요). 극단적 공격형은 85분 넘어 한 골 차일 때만.</p></details>'; } catch (e) { LT = ''; }
    return '<div class="card tl-long"><div class="tl-long-b">' + L + R0 + '</div>' + LT + '</div>';
  }
  // shape-use-v1 (jacob 12-08 '지금 내가 쓰는 전술은 어떤지 · 내가 쓴 다른 전술들이랑 차이' + Fable my-tactics/검수-결과.md):
  //   FM's 데이터 허브 › 사용한 포메이션 (d.stats.shapes, the weekly stats read) per SHAPE, joined to 야고비's own per-shape record
  //   (resOf) only when the shape text maps to exactly one row. 'Now' = the shape FM has today (formOf), never FM's picked row.
  //   A comparison sentence only when both sides have 540+ minutes and 8+ chances, and 'more / fewer' only from a 30% gap.
  function fmShapes(d) {
    var S0 = d && d.stats && d.stats.shapes; if (!S0) return null;
    var dg = function (x) { var m = String(x || '').match(/\d(?:\s*-\s*\d){2,4}/); return m ? m[0].replace(/\s/g, '') : ''; };   // exact digits: no 3-4-2-1 → 3-4-3 folding (Fable 빌드 검수 2)
    var prep = function (L) { return (L || []).filter(function (x) { return x && x.f && x.min != null; }).map(function (x) { var k = dg(x.f); return { f: x.f, k: FORMS[k] ? k : '', dg: k, st: x.st, min: +x.min || 0, ch: x.ch == null ? null : +x.ch, pct: x.pct, p90: x.ch != null && x.min > 0 ? x.ch / x.min * 90 : null }; }).sort(function (a, b) { return b.min - a.min; }); };
    var ip = prep(S0.ip), oop = prep(S0.oop); if (!ip.length && !oop.length) return null;
    var cnt = {}; ip.forEach(function (x) { if (x.dg) cnt[x.dg] = (cnt[x.dg] || 0) + 1; }); ip.forEach(function (x) { x.one = !!x.k && cnt[x.dg] === 1; });
    var now = dg(nowShape(d)); ip.forEach(function (x) { x.now = !!now && x.one && x.dg === now; });
    // now-fold-v1 (PC 01-02: FM's tactics screen wrote the shape another way, its list has '4-3-3 DM 넓게'): one row of the same family is the one
    if (now && !ip.some(function (x) { return x.now; })) { var fam = ip.filter(function (x) { return x.one && formOfStr(x.dg) === formOfStr(now); }); if (fam.length === 1) fam[0].now = true; }
    return { ip: ip, oop: oop, now: ip.filter(function (x) { return x.now; })[0] || null };
  }
  function shapeCmp(F) {
    if (!F || !F.now) return null;
    var other = F.ip.filter(function (x) { return x !== F.now; })[0]; if (!other) return null;
    var ok = function (x) { return x.min >= 540 && x.ch != null && x.ch >= 8; };
    if (!ok(F.now) || !ok(other)) return { wait: 1, other: other };
    var r = F.now.p90 / (other.p90 || 1e-9), w = r >= 1.3 ? '더 많아요' : r <= 1 / 1.3 ? '더 적어요' : '비슷해요';
    return { now: F.now, other: other, w: w, short: w === '비슷해요' ? '다른 모양과 기회 비슷' : '다른 모양보다 기회 ' + (r >= 1.3 ? '많음' : '적음') };
  }
  // opp-even-v1 (jacob 01-01 card, from the 8.0 RC1 pack): a shape met mostly by weak teams looks good on the plain average. The same
  // games split by where the opponent stands NOW (top / middle / bottom third of our table), then every third counts the same. Two shapes
  // are judged only on thirds where both have 2+ games, two thirds at least; under 0.15 xG a game apart they are called alike.
  // The recommendation's own points (resOf adj) are left as they were.
  function evenOf(d) {
    return memo(d, 'even', function () {
      var T = (d.table || []).filter(function (r) { return r && r.team && +r.pos > 0; }).sort(function (a, b) { return a.pos - b.pos; }), n = T.length; if (n < 6) return null;
      var k = Math.round(n / 3), at = {}; T.forEach(function (r, i) { at[String(r.team).trim()] = i < k ? 0 : i < n - k ? 1 : 2; });
      var R = resOf(d), now = formOfStr(nowShape(d)), out = 0, A = Object.keys(R).map(function (f) {
        var o = R[f], g = [[0, 0], [0, 0], [0, 0]]; o.ops.forEach(function (x) { var i = at[String(x[0] || '').trim()]; if (i == null) { out++; return; } g[i][0]++; g[i][1] += x[1]; });
        var m = g[0][0] + g[1][0] + g[2][0]; return { f: f, now: f === now, x: o.x, n: m, g: g.map(function (v) { return [v[0], v[0] ? v[1] / v[0] : null]; }), easy: m ? (g[1][0] + 2 * g[2][0]) / m : 0 };
      }).filter(function (s) { return s.n >= 3; }).sort(function (a, b) { return (b.now - a.now) || b.n - a.n; }).slice(0, 2);
      if (A.length < 2) return null;
      var a = A[0], b = A[1], C = [0, 1, 2].filter(function (i) { return a.g[i][0] > 1 && b.g[i][0] > 1; }), L = [[1, k], [k + 1, n - k], [n - k + 1, n]];
      if (C.length < 2) return { A: A, L: L, out: out, wait: 1 };
      A.forEach(function (s) { s.even = C.reduce(function (z, i) { return z + s.g[i][1]; }, 0) / C.length; });
      var top = Math.abs(a.even - b.even) < 0.15 ? null : a.even > b.even ? a : b, raw = Math.abs(a.x - b.x) < 0.15 ? null : a.x > b.x ? a : b;
      return { A: A, L: L, C: C, out: out, top: top, flip: !!top && !!raw && top !== raw, raw: raw };
    });
  }
  var EV_N = ['위쪽 팀', '가운데 팀', '아래쪽 팀'];
  function evenSay(V) {
    var jo = function (w, a, b) { return esc(Y.jos ? Y.jos(w, a, b) : w + a); }, a = V.A[0], b = V.A[1];
    if (V.wait) return '두 모양이 비슷한 상대를 만난 경기가 아직 적어요. 위쪽, 가운데, 아래쪽 가운데 두 곳에서 2경기씩 쌓이면 비교해 드려요.';
    if (!V.top) return '비슷한 상대끼리 보면 ' + jo(a.f, '과', '와') + ' ' + jo(b.f, '은', '는') + ' 거의 같아요.';
    var o = V.top === a ? b : a;
    if (V.flip) return (o.easy > V.top.easy ? jo(o.f, '이', '가') + ' 좋아 보인 건 약한 팀을 더 많이 만나서예요. ' : '') + '비슷한 상대끼리 보면 ' + jo(V.top.f, '이', '가') + ' 더 좋아요.';
    return '비슷한 상대끼리 봐도 ' + jo(V.top.f, '이', '가') + ' ' + jo(o.f, '보다', '보다') + ' 더 좋아요.';
  }
  function evenHtml(d) {
    var V = evenOf(d); if (!V) return '';
    var M = Math.max(1, Math.max.apply(null, V.A.map(function (s) { return Math.max.apply(null, s.g.map(function (g) { return Math.abs(g[1] || 0); })); }))), tx = function (x) { return resTxt({ x: x }); };
    return '<section class="tl-even" data-tleven="1"><p class="tl-evs">' + evenSay(V) + '</p><div class="tl-evg">' + V.A.map(function (s) {
      return '<div class="tl-evc' + (V.top === s ? ' best' : '') + '"><h5>' + esc(s.f) + (s.now ? '<em>지금</em>' : '') + (V.top === s ? '<em class="b">더 좋아요</em>' : '') + '</h5>' + s.g.map(function (g, i) {
        var w = g[0] ? Math.max(1, Math.abs(g[1]) / M * 50) : 0, few = !V.C || V.C.indexOf(i) < 0;
        return '<div class="tl-evr' + (few ? ' few' : '') + '"><span>' + EV_N[i] + '<small>' + V.L[i][0] + '~' + V.L[i][1] + '위 · ' + g[0] + '경기</small></span><i>' + (g[0] ? '<u class="' + (g[1] < 0 ? 'n' : 'p') + '" style="width:' + w.toFixed(1) + '%"></u>' : '') + '</i><b>' + (g[0] ? tx(g[1]) : '–') + '</b></div>';
      }).join('') + '<div class="tl-evf"><span>그냥 평균<b>' + (s.x == null ? '–' : tx(s.x)) + '</b></span><span class="m">상대를 맞춘 평균<b>' + (s.even == null ? '–' : tx(s.even)) + '</b></span></div></div>';
    }).join('') + '</div><p class="tl-hint">경기마다 만든 기회의 차이(xG)예요. 상대는 지금 순위로 나눴고, 맞춘 평균은 두 모양이 모두 2경기 이상 만난 묶음만 똑같은 비중으로 셌어요.' + (V.out ? ' 우리 리그에 없는 상대와 한 ' + V.out + '경기는 뺐어요.' : '') + '</p></section>';
  }
  function every(x) { return x.ch ? Math.round(x.min / x.ch) + '분마다' : '–'; }
  function mineHtml(d, s, t, E) {
    var F = fmShapes(d), R = resOf(d), v = S.mineV || 'score', C = shapeCmp(F);
    var seg = '<div class="tl-mseg"><button type="button" data-tlminev="score" class="' + (v === 'score' || v === 'name' ? 'on' : '') + '">🏅 점수·순위 (저장 이름)</button><button type="button" data-tlminev="shape" class="' + (v === 'shape' ? 'on' : '') + '">모양별</button></div>';
    var say = '';
    if (F && F.now) say = C && !C.wait ? '지금 <b>' + esc(F.now.f) + '</b>은 완벽한 득점 기회 <b>90분당 ' + F.now.p90.toFixed(2) + '번</b>이에요. 가장 오래 쓴 다른 모양 ' + esc(C.other.f) + '(90분당 ' + C.other.p90.toFixed(2) + '번)과 비교하면 <b>' + C.w + '</b>.'
      : '지금 <b>' + esc(F.now.f) + '</b> · ' + F.now.min + '분 · 완벽한 득점 기회 ' + (F.now.ch == null ? '–' : F.now.ch + '번') + '. 다른 모양과 비교는 두 모양 모두 6경기(540분) · 기회 8번을 넘으면 알려 드려요.';
    else if (F && F.ip.length) say = '지금 FM 전술 모양(' + esc(formOfStr(nowShape(d)) || '–') + ')과 딱 맞는 줄이 FM 목록에 없어서 표만 보여 드려요.';
    var body = '';
    if (v === 'shape' && F && F.ip.length) {
      var big = F.ip.filter(function (x) { return x.min >= 90; }), small = F.ip.filter(function (x) { return x.min < 90; });
      var row = function (x) { var o = x.one && R[x.k]; return '<tr class="' + (x.now ? 'cur' : '') + '"><td><b>' + esc(x.f) + '</b>' + (x.now ? ' <em class="tl-xi">지금</em>' : '') + '</td>'
        + '<td>' + (o ? o.n + '<small>' + o.w + '-' + o.dr + '-' + o.l + '</small>' : '–') + '</td><td>' + (o ? o.gf + '-' + o.ga : '–') + '</td><td>' + (o && o.xn ? (o.x >= 0 ? '+' : '') + o.x.toFixed(2) : '–') + '</td>'
        + '<td class="fmc">' + (x.st == null ? '–' : x.st) + '</td><td class="fmc">' + x.min + '분' + (x.pct != null ? ' <small>' + x.pct + '%</small>' : '') + '</td><td class="fmc"><b>' + (x.p90 == null ? '–' : x.p90.toFixed(2)) + '</b><small>' + every(x) + '</small></td></tr>'; };
      var head = '<thead><tr><th>공 있을 때 모양</th><th title="야고비가 본 경기 (시작 모양 기준)">경기<small>승-무-패</small></th><th>득-실</th><th title="경기당 xG 차이 (야고비 기록)">xG차</th><th class="fmc" title="FM이 센 선발 횟수"><i>FM</i> 시작</th><th class="fmc" title="경기 중 바꾼 시간까지"><i>FM</i> 쓴 시간</th><th class="fmc" title="90분마다 만든 완벽한 득점 기회 (FM 데이터 허브)"><i>FM</i> 완벽한 득점 기회<small>90분당</small></th></tr></thead>';
      body = '<table class="tl-tab sm tl-mine">' + head + '<tbody>' + big.map(row).join('') + '</tbody></table>'
        + (small.length ? '<details class="tl-pfold"><summary>90분 안 쓴 모양 ' + small.length + '개</summary><table class="tl-tab sm tl-mine">' + head + '<tbody>' + small.map(row).join('') + '</tbody></table></details>' : '');
      if (F.oop.length === 1) { var o0 = F.oop[0]; body += '<p class="tl-msay">공 없을 때는 <b>' + esc(o0.f) + '</b> 하나로 ' + o0.min + '분 · 상대 완벽한 득점 기회 <b>90분당 ' + (o0.p90 == null ? '–' : o0.p90.toFixed(2)) + '번</b> <small>(' + every(o0) + ' · 적을수록 좋아요)</small></p>'; }
      else if (F.oop.length > 1) body += '<table class="tl-tab sm tl-mine"><thead><tr><th>공 없을 때 모양</th><th class="fmc"><i>FM</i> 쓴 시간</th><th class="fmc"><i>FM</i> 상대 완벽한 득점 기회<small>90분당 · 적을수록 좋아요</small></th></tr></thead><tbody>' + F.oop.map(function (x) { return '<tr><td><b>' + esc(x.f) + '</b></td><td class="fmc">' + x.min + '분</td><td class="fmc"><b>' + (x.p90 == null ? '–' : x.p90.toFixed(2)) + '</b><small>' + every(x) + '</small></td></tr>'; }).join('') + '</tbody></table>';
      body += '<p class="tl-hint"><i class="fmi">FM</i> = FM 데이터 허브 값 (경기 중 바꾼 시간까지 셈) · 나머지 = 야고비가 본 경기 (– = 그 모양으로 시작한 경기가 없거나 모양 이름이 딱 맞지 않음) · 상대와 경기 상황이 달라서 참고만 (쫓아갈 때 쓴 모양이 유리해 보일 수 있어요)</p>';
    } else if (v === 'shape') body = (Y.modPiece ? Y.modPiece('insight', 'forms', [d]) : '');
    else { var TC = Y.mods.tacscore; if (!TC && !S.tcLoad && Y.loadMod) { S.tcLoad = 1; Y.loadMod('tacscore', function () { redraw(); }); }   // tsc-v1 (lazy)
      body = TC ? TC.html(TCA(), d, s, t) : '<p class="tl-hint">점수·순위를 불러오는 중…</p>'; say = ''; }
    var ev = ''; try { var V = evenOf(d); ev = v === 'shape' ? evenHtml(d) : V && V.flip ? '<p class="tl-evs sm">' + evenSay(V) + ' <button type="button" class="ghost sm" data-tlminev="shape">비교 보기</button></p>' : ''; } catch (e) { Y.diag && Y.diag('tactic.even', e); }
    return '<div class="card tl-minec" data-tlminec="1"><h4>📊 써 본 전술 성적<small>' + (v === 'shape' ? '지금 전술과 전에 쓴 전술 · ' + (F ? 'FM 데이터 허브 + ' : '') + '야고비 경기 기록' : '저장한 전술 이름별 점수 · 순위 · 바꿔 볼 지침') + '</small></h4>' + (v === 'shape' ? seg + ev + (say ? '<p class="tl-msay">' + say + '</p>' : '') : ev + seg) + body + '</div>';
  }
  // tsc-v1: what mod-tacscore needs from the lab (records, the plan's instructions, saving)
  function TCA() { return { current: currentTactic, matchList: matchList, save: save, redraw: redraw, tiOf: tiOf, evaluate: evaluate, tiClash: tiClash, expShape: expShape, META_WANT: META_WANT }; }
  function cardHtml(d, s, t, E) {
    var T = tally(d, s), u = s.use, same = u && u.name === t.name;
    var dd = u ? Math.max(0, days(u.from, d.gameDate) || 0) : 0, gp = u ? (T.filter(function (x) { return x.n === u.name; })[0] || { p: 0 }).p : 0;
    var nat = E.rows.filter(function (r) { return r.cur && !r.cur.x.off; }).length, fam = u ? Math.min(100, Math.round(dd * 1.6 + gp * 7 + (u.base || 0))) : 0;
    var famC = '<div class="tl-fam"><h4>🧪 전술 적응 (추정)</h4>' + (u ? '<p><b>' + esc(u.name) + '</b> · 쓰기 시작한 지 ' + dd + '일 · ' + gp + '경기 · 원래 포지션 ' + nat + '/11명. 적응 막대는 위 🧭 한 전술 오래 쓰기 카드에 있어요 (' + fam + '%).</p>' + (same ? '' : '<p class="tl-warn">⚠️ 지금 연구실의 전술은 FM에서 쓰는 전술과 달라요. 바꾸면 적응이 다시 시작돼요. 역할만 몇 개 바꾸는 건 영향이 작아요.</p>') : '<p>FM에서 이 전술을 쓰기 시작하면 아래 버튼을 눌러 주세요. 그날부터 경기가 이 전술 성적표에 쌓여요.</p>') + '<button type="button" class="ghost sm" data-tluse="1">' + (same ? '✅ 지금 쓰는 전술' : '✅ "' + esc(t.name) + '" 쓰기 시작') + '</button></div>';
    var rows = T.length ? '<table class="tl-tab sm"><thead><tr><th>전술</th><th>경기</th><th>승-무-패</th><th>승률</th><th>득-실</th><th>xG 득/실 (경기당)</th><th>최근</th></tr></thead><tbody>' + T.map(function (x) { var wr = x.p ? Math.round(x.w / x.p * 100) : 0; return '<tr><td><b>' + esc(x.n) + '</b>' + (u && u.name === x.n ? ' <em class="tl-xi">사용 중</em>' : '') + '</td><td>' + x.p + '</td><td>' + x.w + '-' + x.d + '-' + x.l + '</td><td><b class="' + lv(wr) + '">' + wr + '%</b></td><td>' + x.gf + '-' + x.ga + '</td><td>' + (x.xn ? (x.xf / x.xn).toFixed(2) + ' / ' + (x.xa / x.xn).toFixed(2) : '–') + '</td><td>' + x.last.slice(-5).map(function (r) { return '<i class="tl-f ' + r + '">' + ({ W: '승', D: '무', L: '패' })[r] + '</i>'; }).join('') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">아직 기록된 경기가 없어요. "쓰기 시작"을 누른 뒤 치른 경기부터 쌓여요.</p>';
    return '<div class="tl-card2">' + famC + '<div><h4>전술 이름별</h4>' + rows + '</div></div>';
  }
  // v5.23 화면 점검 T2 🔬 실전 검증: what the 비서 체크 expected vs what the matches with this tactic showed.
  // One tab instead of 성적표·적응 + 실점 패턴 (both stay inside it). Everything comes from match records Yagobi already keeps.
  function proofFacts(d, s, t) {
    var L = matchList(d), u = s.use, mine = u ? L.filter(function (g) { return s.games && s.games[g.id] === u.name; }) : [];
    var G = mine.length >= 3 ? mine : L, own = G === mine && mine.length >= 3;
    var late = 0, tot = 0, xf = 0, xa = 0, xn = 0, pos = 0, pn = 0, tk = 0, tn = 0, w = 0, dr = 0, l = 0, gf = 0, ga = 0, band = [0, 0, 0, 0, 0, 0];
    G.forEach(function (g) {
      gf += g.gf; ga += g.ga; if (g.gf > g.ga) w++; else if (g.gf < g.ga) l++; else dr++;
      if (g.xf != null && g.xa != null) { xf += g.xf; xa += g.xa; xn++; } if (g.pos != null) { pos += g.pos; pn++; } if (g.tk != null) { tk += g.tk; tn++; }
      (g.inc || []).filter(function (i) { return String(i.type) === '1' || /goal/i.test(String(i.type)); }).forEach(function (i) { var m = Y.mcMinute({ time: i.time }) || 0; band[m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : m <= 75 ? 4 : 5]++; tot++; if (m > 60) late++; });
    });
    return { G: G, own: own, n: G.length, w: w, dr: dr, l: l, gf: gf, ga: ga, xf: xn ? xf / xn : null, xa: xn ? xa / xn : null, xn: xn, pos: pn ? pos / pn : null, tk: tn ? tk / tn : null, late: tot ? late / tot : null, tot: tot, band: band };
  }
  function proofRows(F, C) {
    var R = [];
    C.forEach(function (c) {
      var k = c[1], warn = c[0] === 'warn', real = null, txt = '';
      if (/뒷공간|높은 라인/.test(k) && F.xa != null) { real = F.xa >= 1.6; txt = '상대 xG 경기당 ' + F.xa.toFixed(2); }
      else if (/압박 체력|압박 엔진/.test(k) && F.late != null && F.tot >= 3) { real = F.late >= 0.45; txt = '61분 이후 실점 ' + Math.round(F.late * 100) + '% (' + F.tot + '골 중)'; }
      else if (/빌드업/.test(k) && F.xf != null) { real = F.xf < 1.1; txt = '우리 xG 경기당 ' + F.xf.toFixed(2) + ' (추정)'; }
      else if (/크로스|타깃|공중볼/.test(k) && F.xf != null) { real = F.xf < 1.1; txt = '우리 xG 경기당 ' + F.xf.toFixed(2) + ' (추정)'; }
      if (real == null) return;
      var bad = real; // real = the match numbers show the weakness: a warning confirmed, or a "good" contradicted (the good case was inverted)
      R.push({ k: k, warn: warn, txt: txt, bad: bad, res: warn ? (real ? '⚠ 실제로도 그래요' : '✅ 실제론 괜찮아요') : (real ? '⚠ 실제론 달라요' : '✅ 맞아요') });
    });
    return R;
  }
  // viz-v1: 🗺️ 실제로 선 자리 (mod-viz.js, the same numbers as the 경기 끝 리포트 map). Loaded only once a match has a map;
  // before that a quiet closed fold says how the maps start.
  function vizLab(d, t) {
    var L = null; try { L = Y.loadJson(Y.careerKey(d, 'vizi'), null); } catch (e) { }
    var st = t && STYLES[t.st]; if (L && L.length) return Y.modPiece('viz', 'lab', [d, t && t.form, t && t.st, null, st ? st.ic + ' ' + st.n : '']);
    return '<details class="tl-pfold"><summary>🗺️ 실제로 선 자리 <small>공격 때 · 수비 때 모양</small></summary><p class="empty" style="margin:4px 0">경기 끝 리포트의 <b>🗺️ 평균 위치</b>와 같은 숫자로, 이 전술로 치른 경기에서 공 가졌을 때 · 공 없을 때 실제로 어떤 모양이었는지 보여 줘요. 지도는 <b>설정 › 경기 중 성능 › 2D 피치</b>를 켜고 치른 경기부터 쌓여요.</p></details>';
  }
  function proofHtml(d, s, t, E, C) {
    var F = proofFacts(d, s, t);
    if (F.n < 3) return '<p class="empty">경기가 3경기 이상 쌓이면 비서 체크가 실제로 맞았는지 보여 드려요.</p>' + leakHtml(d, t) + '<p class="tl-hint tl-mlink">📊 써 본 전술 성적 (전술 이름별 · 모양별)은 <button type="button" class="te-link" data-tlmine="1">이 페이지 맨 위</button>에 있어요.</p>' + vizLab(d, t);
    var R = proofRows(F, C), hit = R.filter(function (r) { return r.bad; }), ST = STYLES[t.st] || {};
    var xd = F.xf != null ? F.xf - F.xa : null, wantPos = t.st === 'possess' || t.st === 'press' || t.st === 'meta';
    var kp = [['경기', F.n + '<small>' + F.w + '승 ' + F.dr + '무 ' + F.l + '패</small>'], ['득 · 실 (경기당)', (F.gf / F.n).toFixed(2) + ' · ' + (F.ga / F.n).toFixed(2)], ['xG 차 (경기당)', xd == null ? '–' : '<b class="' + (xd >= 0 ? 'hi' : 'lo') + '">' + (xd >= 0 ? '+' : '') + xd.toFixed(2) + '</b>'],
      ['점유 (경기당)', F.pos == null ? '–' : Math.round(F.pos) + '%' + (wantPos ? '<small>계획 55%+ ' + (F.pos >= 55 ? '✅' : F.pos >= 50 ? '≈' : '⚠') + '</small>' : '')], ['태클 (경기당)', F.tk == null ? '–' : F.tk.toFixed(1) + (ST.high ? '<small>압박 계획</small>' : '')]];
    var head = '<div class="tl-pf-kpi">' + kp.map(function (x) { return '<div><small>' + x[0] + '</small><b>' + x[1] + '</b></div>'; }).join('') + '</div>'
      + '<p class="tl-pf-src">' + (F.own ? '지금 쓰는 전술 「' + esc(s.use.name) + '」로 치른 ' + F.n + '경기 기준' : '전술을 따로 기록하기 전이라 최근 ' + F.n + '경기 전체 기준') + ' · xG · 점유 · 태클은 야고비가 본 ' + F.xn + '경기만</p>';
    var tab = R.length ? '<table class="tl-tab sm tl-pf"><thead><tr><th>비서가 본 것</th><th>실제 경기</th><th>결과</th></tr></thead><tbody>' + R.map(function (r) { return '<tr><td><b>' + (r.warn ? '⚠ ' : '✅ ') + esc(r.k) + '</b></td><td>' + esc(r.txt) + '</td><td><b class="' + (r.bad ? 'lo' : 'hi') + '">' + r.res + '</b></td></tr>'; }).join('') + '</tbody></table>' : '<p class="empty">이 전술의 비서 체크 항목은 경기 기록으로 확인할 수 있는 게 아직 없어요. 야고비를 켜 둔 채 경기를 보면 xG · 점유가 쌓여요.</p>';
    var fix = !R.length ? '' : hit.length ? '<div class="tl-pf-fix"><b>💡 비서 제안</b><span>' + hit.map(function (r) { return /뒷공간|높은 라인/.test(r.k) ? '수비 라인 한 칸 내리기' : /압박/.test(r.k) ? '압박 강도 한 단계 낮추기 + 65분 교체 (🔁 교체 플랜)' : /빌드업/.test(r.k) ? '빌드업은 "보통"으로' : '측면 · 공중볼 대신 낮은 크로스'; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' · ') + '</span><button type="button" class="primary" data-tlplanb="' + esc(hit.map(function (r) { return r.k; }).join('|')) + '">🅱️ 플랜 B로 저장</button></div>' : '<div class="tl-pf-fix ok"><b>✅ 걱정했던 게 실제로는 괜찮았어요</b><span>지금 전술을 그대로 써도 돼요.</span></div>';
    return '<div class="tl-proof"><div>' + head + tab + fix + '</div><div>' + leakHtml(d, t) + '</div></div><p class="tl-hint tl-mlink">📊 써 본 전술 성적 (전술 이름별 · 모양별)은 <button type="button" class="te-link" data-tlmine="1">이 페이지 맨 위</button>에 있어요.</p>' + vizLab(d, t);
  }
  function planB(d, s, keys) {
    var c = JSON.parse(JSON.stringify(s.cur)), STEP = ['높게', '약간 높게', '보통', '약간 낮게', '낮게'], ch = [];
    var set = function (ph, lab, fn) { (c.ti && c.ti[ph] || []).forEach(function (x) { if (x && x[0] === lab) { var nv = fn(String(x[1])); if (nv && nv !== x[1]) { ch.push(lab + ' ' + x[1] + ' → ' + nv); x[1] = nv; } } }); };
    if (/뒷공간|높은 라인/.test(keys)) set('oop', '수비 라인', function (v) { var i = STEP.indexOf(v.replace(/\s*\(.*$/, '')); return i >= 0 && i < STEP.length - 1 ? STEP[i + 1] : null; });
    if (/압박/.test(keys)) set('oop', '압박 강도', function (v) { return /더 자주/.test(v) ? '보통' : /보통/.test(v) ? '덜 자주' : null; });
    c.name = String(c.name || '전술').replace(/ · 플랜 B$/, '') + ' · 플랜 B';
    s.saved = s.saved.filter(function (y) { return y.name !== c.name; }); s.saved.unshift(c); s.saved = s.saved.slice(0, 3); save(d, s);
    Y.toast('🅱️', '플랜 B를 저장했어요', ch.length ? ch.join(' · ') : '지침은 그대로 · 불러오기에서 골라 쓰세요');
  }
  // 🩹 where the goals against come from: minute bands, home/away, goals let in while ahead, xG against
  function leakHtml(d, t) {
    var L = matchList(d); if (L.length < 3) return '<p class="empty">경기가 3경기 이상 쌓이면 실점 패턴을 볼 수 있어요.</p>';
    var band = [0, 0, 0, 0, 0, 0], tot = 0, ahead = 0, known = 0, h = { p: 0, ga: 0 }, a = { p: 0, ga: 0 }, xa = 0, xn = 0, ga = 0;
    var bi = function (m) { return m <= 15 ? 0 : m <= 30 ? 1 : m <= 45 ? 2 : m <= 60 ? 3 : m <= 75 ? 4 : 5; };
    L.forEach(function (g) {
      var o = g.home ? h : a; o.p++; o.ga += g.ga; ga += g.ga; if (g.xa != null) { xa += g.xa; xn++; }
      var them = (g.inc || []).filter(function (i) { return String(i.type) === '1' || /goal/i.test(String(i.type)); }).map(function (i) { return Y.mcMinute({ time: i.time }) || 0; }), us = (g.mine || []).filter(function (i) { return String(i.type) === '1' || /goal/i.test(String(i.type)); }).map(function (i) { return Y.mcMinute({ time: i.time }) || 0; });
      if (!them.length) return; known++;
      them.forEach(function (m) { band[bi(m)]++; tot++; var u = us.filter(function (x) { return x < m; }).length, th = them.filter(function (x) { return x < m; }).length; if (u > th) ahead++; });
    });
    var B = ['0-15', '16-30', '31-45', '46-60', '61-75', '76-90+'], mx = Math.max.apply(null, band) || 1, late = tot ? (band[4] + band[5]) / tot : 0;
    var tips = [];
    if (tot >= 4 && late >= 0.45) tips.push(['warn', '후반 막판 실점이 많아요', '61분 이후 실점이 ' + Math.round(late * 100) + '%예요. 체력이 떨어지는 시간이에요. 65분 전후 교체와 플랜 B를 미리 정해 두세요.']);
    if (tot >= 3 && band[0] / tot >= 0.3) tips.push(['warn', '초반 실점이 잦아요', '경기 시작 15분 실점이 ' + Math.round(band[0] / tot * 100) + '%예요. 초반엔 압박 기준선을 한 칸 내려 보세요.']);
    if (ahead >= 3) tips.push(['warn', '앞서다 실점 ' + ahead + '번', '리드를 잡은 뒤 실점이 많아요. 플랜 B(리드 지키기)를 FM 전술 2번 칸에 넣어 두세요.']);
    if (h.p >= 2 && a.p >= 2 && a.ga / a.p - h.ga / h.p >= 0.7) tips.push(['info', '원정에서 많이 내줘요', '원정 경기당 ' + (a.ga / a.p).toFixed(1) + '실점 · 홈 ' + (h.ga / h.p).toFixed(1) + '. 원정에선 수비 라인을 한 칸 내리는 걸 추천해요.']);
    if (xn >= 3) { var xpg = xa / xn, gpg = ga / L.length; tips.push(xpg >= 1.6 ? ['warn', '상대에게 좋은 기회를 많이 줘요', '경기당 상대 xG ' + xpg.toFixed(2) + '. 수비 라인과 압박 강도부터 조정하세요.'] : gpg - xpg >= 0.5 ? ['info', '운이 나쁜 편이에요', '상대 xG ' + xpg.toFixed(2) + '보다 실점 ' + gpg.toFixed(2) + '가 많아요. 골키퍼나 마무리 운 문제일 수 있어요. 전술은 그대로 둬도 돼요.'] : ['good', '수비 구조는 괜찮아요', '경기당 상대 xG ' + xpg.toFixed(2) + ' · 실점 ' + gpg.toFixed(2) + '.']); }
    if (!tips.length && known) tips.push(['good', '뚜렷한 실점 패턴은 없어요', L.length + '경기 기준이에요.']);
    return '<div class="tl-leak"><div><h4>⏱️ 시간대별 실점 <small>' + (known ? known + '경기의 골 기록 기준' : '골 시간 기록이 아직 없어요') + '</small></h4><div class="tl-bands"' + (known ? '' : ' hidden') + '>' + band.map(function (n, i) { return '<div><i style="height:' + Math.round(n / mx * 100) + '%" class="' + (i >= 4 && n === mx ? 'lo' : '') + '"></i><b>' + n + '</b><small>' + B[i] + '</small></div>'; }).join('') + '</div><div class="tl-hk"><span>홈 경기당 <b>' + (h.p ? (h.ga / h.p).toFixed(1) : '–') + '</b>실점</span><span>원정 경기당 <b>' + (a.p ? (a.ga / a.p).toFixed(1) : '–') + '</b>실점</span><span>앞서다 실점 <b>' + (known ? ahead + '</b>번' : '–</b>') + '</span><span>상대 xG <b>' + (xn ? (xa / xn).toFixed(2) : '–') + '</b>/경기</span></div></div><div class="tl-chk">' + tips.map(function (c) { return '<div class="tl-c ' + c[0] + '"><b>' + (c[0] === 'warn' ? '⚠️' : c[0] === 'good' ? '✅' : 'ℹ️') + ' ' + esc(c[1]) + '</b><span>' + esc(c[2]) + '</span></div>'; }).join('') + '</div></div>';
  }
  // 🌱 the academy players' road into this tactic: best slot, the gap to the starter, what to train
  function youthHtml(E) {
    var Ls = E.P.youth.map(function (pl) {
      var best = null; E.rows.forEach(function (r) { var x = fitSlot(pl, r.s, r.r); if (x && !x.off && (!best || x.f > best.x.f)) best = { r: r, x: x }; });
      if (!best) return null; var st = best.r.cur, R1 = Y.SC_ROLES[best.r.r.ip] || [];
      var gaps = (R1[3] || []).map(function (a) { var me = pl.attrs[a], th = st ? st.pl.attrs[a] : null; return me != null && th != null && th > me ? { a: a, me: me, th: th, g: th - me } : null; }).filter(Boolean).sort(function (a, b) { return b.g - a.g; }).slice(0, 3);
      return { pl: pl, b: best, st: st, gaps: gaps, gap: st ? st.x.f - best.x.f : -99 };
    }).filter(Boolean).sort(function (a, b) { return a.gap - b.gap; }).slice(0, 8);
    if (!Ls.length) return '<p class="empty">능력치가 보이는 아카데미 선수가 아직 없어요. 유소년 화면을 한 번 열면 채워져요.</p>';
    return '<table class="tl-tab sm tl-youth"><thead><tr><th>유망주</th><th>이 전술에서 목표 자리</th><th>지금</th><th>주전과 차이</th><th>더 키울 능력치 (주전 기준)</th><th>개인 훈련</th></tr></thead><tbody>' + Ls.map(function (x) {
      return '<tr><td><div class="tl-p sm">' + face(x.pl, 'face') + '<span><b>' + esc(x.pl.name) + '</b><small>' + (x.pl.age || '?') + '세 · ' + esc(x.pl.groups[0]) + '</small></span></div></td><td><b class="tl-lab">' + esc(x.b.r.s.lab) + '</b>' + esc(roleName(x.b.r.r.ip, 1)) + '</td><td><b class="' + lv(x.b.x.f) + '">' + Math.round(x.b.x.f) + '</b></td><td>' + (x.st ? (x.gap <= 0 ? '<b class="hi">이미 앞서요</b>' : '<b class="' + (x.gap <= 6 ? 'mid' : 'lo') + '">−' + Math.round(x.gap) + '</b> <small>' + esc(Y.lastName(x.st.pl.name)) + '</small>') : '–') + '</td><td>' + (x.gaps.map(function (g) { return '<em class="tl-gap">' + esc(Y.attrKo ? Y.attrKo(g.a) : g.a) + ' ' + g.me + '<u>→' + g.th + '</u></em>'; }).join('') || '<small class="tl-none">–</small>') + '</td><td><small>' + esc(roleName(x.b.r.r.ip, 1)) + ' 역할 훈련</small></td></tr>';
    }).join('') + '</tbody></table><p class="tl-foot">성장 예측이 아니라 지금 보이는 능력치 차이예요. 숨은 잠재력은 읽지 않아요.</p>';
  }
  // 🔥 the meta: what testers and the community use (summarised from public pages; see the sources)
  var META = {
    forms: [['2백 변형 (2-1-3-1-3 등) · 1~60위 전부', '2.25', 'FMAX 상위 50 평균 · 모양이 특이해서 야고비는 원리만 가져와요'], ['4-3-3 DM (4-1-2-3) → 수비 시 5-2-3', '2.04', '4백 4-3-3 계열 최고 · FMAX 78.4점'], ['4-3-3 DM (4-1-2-2-1) → 수비 시 5-2-3', '2.06', '같은 모양 72개 중 최고 · 78.3점'], ['4-2-3-1 DM → 수비 시 5-2-3', '2.00', '4-2-3-1 계열 최고 · 74.8점'], ['4백 → 수비 시 5백 (상위 10개)', '2.06', '실점 1.21 · 평균 69.8점'], ['4백 → 수비 시 4백 (상위 10개)', '1.93', '실점 1.32 · 평균 62.8점']],
    facts: ['FMAX 연구소 756개 전술 · 전술마다 수천 경기 같은 조건 (27.1.1).', '4백도 수비 때 DM이 내려가 5백이 되면 평균 +7점.', '뺏기면 재정비 · 뺏으면 진형 유지 (상위 50개 전부).', '압박은 높게 + 수비 라인은 낮게 (50개 중 45개).', '크로스 허용 · 아주 좁게 · 폭은 풀백이.', '1~60위는 전부 2백 같은 특이한 모양 → 야고비는 원리만 익숙한 4백 · 3백 · 5백 모양에 옮겨요.'],
    ti: [['압박 기준선 높게', 50], ['템포 아주 빠르게', 50], ['공격 전환 진형 유지', 50], ['수비 전환 재정비', 50], ['드리블 장려', 50], ['중거리 슛 자제', 50], ['크로스 허용', 50], ['공격 폭 아주 좁게', 48], ['압박 훨씬 더 자주', 48], ['수비 라인 낮게', 45], ['패스 더 직선적으로', 42]],
    roles: [['볼 플레잉 센터백', 116], ['수비형 미드필더 (공격 시)', 53], ['볼 플레잉 골키퍼', 51], ['채널 미드필더', 51], ['센터 포워드 (공격 시)', 48], ['어드밴스드 윙백', 45], ['윙백 (공격 시)', 40], ['인사이드 포워드', 36], ['채널 포워드', 24], ['세컨드 스트라이커', 20]],
    strong: ['DM → 공 없을 때 센터백 자리 (5백)', '풀백 둘 다 → 공 있을 때 윙백처럼 높게', 'CM 둘 → 채널 침투, 공 없을 땐 DM 둘', '앞 3명 → 공 없을 때 윙어 · 공격형 미드로 압박', '볼 플레잉 골키퍼 → 스위퍼 키퍼', '센터백 → 압박 덜 자주, 자리 지키기'],
    attrs: [['속도 · 가속', '가장 값진 능력치: 1점당 경기당 +0.06~0.07 기대승점, 12 아래 팀일수록 더 커요'], ['체력 · 활동량', '압박 "훨씬 더 자주"를 90분 버티려면 13~15 이상'], ['드리블 · 움직임 (공격진)', '상위 전술은 드리블 장려 + 수비 라인 공략'], ['점프 (CB)', '9 넘으면 값이 확 뛰어요 · 세트피스 1순위'], ['테크닉 · 퍼스트 터치 · 크로스 · 태클 · 대인 · 위치 선정', '테스트에서 뚜렷한 효과 없음']],
    src: [['FMAX 전술 연구소 (27.1.1)', 'https://getfmax.com/en/lab/'], ['metaFM 순위 (27.1.1)', 'https://metafm.net/leaderboard'], ['metaFM: 448개 전술이 알려 준 것', 'https://metafm.net/guides/what-448-fm27-tactics-taught-us'], ['FM-Arena 전술 테스트 (FM27)', 'https://fm-arena.com/tactic-testing/versions/27/'], ['FM-Arena: FM27 엔진 정리', 'https://fm-arena.com/threads/fm27-match-engine-what-we-know-so-far.122/']]
  };
  // meta272-v1 (FM 27.2.0, 2026-12-09; jacob 6.0.15 "부드럽고 깔끔하게"): the meta follows the FM build the player runs. /api/compat says
  // which FM it is (27.1.x keeps the 27.1.1 table, anything else gets 27.2); unknown → 27.2 (most players updated, FMAX dropped 27.1.1).
  // The player can switch the table by hand (remembered). META stays the 27.1.1 table; META272 overrides only what 27.2 tests changed.
  var META272 = {
    ver: '27.2',
    forms: [['3-4-3 DM (3백 + DM 하나 + 앞 3명)', '2.25', 'metaFM 27.2 상위 10개 중 5개 · 평범한 모양 중 최고'], ['2백 변형 (2-1-2-2-3 · 2-1-3-1-3 등)', '2.24', 'FMAX 27.2 상위 10개 전부 · 모양이 특이해서 야고비는 원리만 가져와요'], ['2-4-1-3 DM → 수비 시 3-4-3', '2.24', 'metaFM 27.2 상위권'], ['2-3-2-3 DM → 수비 시 5-2-3', '2.24', 'metaFM 27.2 상위 10개 중 4개'], ['3-4-3 DM 평균 (10개)', '2.20', 'metaFM 27.2 메타 · 27.1.1과 같음'], ['3-4-2-1 (경기 적음)', '−0.08', '27.1.1보다 내려간 모양']],
    facts: ['27.2 테스트 40만 경기 (metaFM 125개 · FMAX · FM-Arena 83개).', '두 버전 모두 시험한 39개 중 22개가 27.2에서 조금 올랐어요: 평균 +0.01, 상위 전술엔 거의 그대로예요.', '27.2 엔진: 마무리가 좋아지고 먼 쪽 포스트로 뛰어드는 측면 침투가 강해졌어요.', '이유 없는 중거리 슛이 줄었어요: 중거리 슛 자제는 여전히 좋지만 덜 중요해졌어요.', 'DM이 앞으로 덜 나가요: DM이 내려가 5백이 되는 구조가 더 자연스러워요.', '전술 효과(Tactical Effectiveness) 계산이 다시 맞춰졌어요: 예전 효과 숫자는 다시 확인하세요.', 'FMAX 27.2: 182개 · 53만 경기. 상위 50개 중 49개가 공격형, 48개가 수비 때 5-2-3.', '4백 최고는 46위라 상위보다 3~10점 낮아요. 모양은 익숙한 4백 · 3백 · 5백에 원리만 옮겨요.'],
    ti: [['공격 폭 아주 좁게', 50], ['공격 전환 진형 유지', 50], ['드리블 장려', 50], ['중거리 슛 자제', 50], ['공간 침투 패스', 50], ['압박 시작선 높게', 50], ['낮은 크로스', 49], ['압박 훨씬 더 자주', 49], ['수비 전환 재정비', 49], ['크로스 허용', 49], ['템포 아주 빠르게', 48], ['수비 라인 낮게', 45]],
    roleH: '4백 상위 76개 역할',
    roles: [['볼 플레잉 센터백', 100], ['센터 포워드 (공격 시)', 87], ['윙백 (지원)', 69], ['세컨드 스트라이커', 58], ['어드밴스드 윙백', 56], ['수비형 미드필더 (공격 시)', 56], ['인사이드 포워드', 56], ['볼 플레잉 골키퍼', 50], ['공격형 미드필더', 45], ['채널 미드필더', 40]],
    strong: ['DM → 공 없을 때 센터백 자리 (5백) · 상위 50개 중 48개', '윙어 → 공 없을 때 윙백으로 내려와 5백', '앞 3명 → 공 없을 때 바깥 둘 + 공격형 미드로 압박', '볼 플레잉 골키퍼 → 스위퍼 키퍼', '센터백 둘은 볼 플레잉 (상위 50개 중 97자리)', '4백이면 역압박도 통해요 (4백 76개 중 21개)'],
    src: [['FMAX 전술 연구소 (27.2.0)', 'https://getfmax.com/en/lab/'], ['metaFM 순위 (27.2.0)', 'https://metafm.net/leaderboard'], ['metaFM 27.2.0 패치 리포트', 'https://metafm.net/patch/27.2.0'], ['FM-Arena 전술 테스트 (FM27)', 'https://fm-arena.com/tactic-testing/versions/27/']]
  };
  var MV = { fm: null, raw: '', asked: 0 }, MV_KEY = 'yagobi.tl.metaVer';
  function metaFm() {
    if (!MV.asked) { MV.asked = 1; try { fetch('/api/compat', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (c) { var g = c && c.game ? String(c.game) : ''; MV.raw = g; MV.fm = /^27\.1\./.test(g) ? '27.1.1' : /^27\.2(\.|$)/.test(g) ? '27.2' : null; if (MV.fm === '27.1.1' || S.tab === 'meta') redraw(); }).catch(function () { }); } catch (e) { } }
    return MV.fm;
  }
  function metaPick() { var v = ''; try { v = localStorage.getItem(MV_KEY) || ''; } catch (e) { } return v === '27.1.1' || v === '27.2' ? v : ''; }
  function metaVer() { return metaPick() || metaFm() || '27.2'; }
  function metaCur() { if (metaVer() !== '27.2') return META; var o = {}; Object.keys(META).concat(Object.keys(META272)).forEach(function (k) { o[k] = META272[k] || META[k]; }); o.ver = '27.2'; return o; }
  function metaVerBar() {
    var v = metaVer(), fm = metaFm(), pick = metaPick();
    return '<div class="tl-mver"><span>자료 기준</span>' + [['27.2', 'FM 27.2'], ['27.1.1', 'FM 27.1.1']].map(function (x) { return '<button type="button" data-tlmver="' + x[0] + '" class="' + (x[0] === v ? 'on' : '') + '">' + x[1] + '</button>'; }).join('')
      + '<small>' + (pick ? '직접 골랐어요' + (fm ? ' · 내 FM ' + fm : '') : fm ? '내 FM ' + fm + '에 맞췄어요' : MV.raw && MV.raw !== '?' ? '내 FM ' + esc(MV.raw) + '용 자료가 아직 없어 27.2로 보여요' : '내 FM 버전을 몰라서 27.2로 보여요') + '</small></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-tlmver]'); if (!b) return; var v = b.getAttribute('data-tlmver'), fm = metaFm(); try { if (fm && v === fm) localStorage.removeItem(MV_KEY); else localStorage.setItem(MV_KEY, v); } catch (er) { } redraw(); });
  function metaHtml(t, E, ti) {
    var back5 = slotsOf(t.form).filter(function (s) { return s.k === 'CB'; }).length >= 3 || E.rows.some(function (r) { return /n_ddm|n_ccb/.test(r.r.oop) && /DM/.test(r.s.k); });
    var strongN = E.rows.filter(function (r) { return META_ROLES[r.r.ip] || META_ROLES[r.r.oop]; }).length, hotN = 0; ['ip', 'tr', 'oop'].forEach(function (k) { ti[k].forEach(function (x) { if (metaHot(x[1])) hotN++; }); });
    var META = metaCur();
    var mx = META.ti[0][1], mr = META.roles[0][1];
    return metaVerBar() + '<div class="tl-meta"><div class="tl-meta-me"><h4>우리 전술과 메타</h4><div class="tl-pk"><div><small>수비 시 5백</small><b class="' + (back5 ? 'hi' : 'mid') + '">' + (back5 ? '예' : '아니오') + '</b></div><div><small>메타 역할</small><b>' + strongN + '<small>/11</small></b></div><div><small>많이 쓰는 지침</small><b>' + hotN + '</b></div></div><p>' + (back5 ? '공을 뺏기면 5명이 뒤에 서는 구조라 요즘 상위 전술과 같은 뼈대예요.' : slotsOf(t.form).some(function (s) { return s.k === 'DM'; }) ? '요즘 상위 전술은 공 없을 때 5백이에요. DM의 공 없을 때 역할을 드로핑 수비형 미드필더로 바꾸면 4백도 같은 뼈대가 돼요.' : '이 모양은 DM이 없어 공 없을 때 4백이에요. FMAX에선 같은 4백이라도 수비 때 5명이 서는 전술이 평균 7점 높았어요. DM이 있는 모양(4-1-4-1 · 4-3-3)이나 3백도 비교해 보세요.') + '</p><h4 style="margin-top:10px">⚙️ 엔진이 중시하는 능력치</h4>' + META.attrs.map(function (x) { return '<div class="tl-mrow"><span>' + esc(x[0]) + '<small>' + esc(x[1]) + '</small></span></div>'; }).join('') + '</div>'
      + '<div><h4>🏆 테스트 상위 모양 <small>경기당 승점</small></h4>' + META.forms.map(function (f) { return '<div class="tl-mrow"><span>' + esc(f[0]) + '<small>' + esc(f[2]) + '</small></span><b>' + f[1] + '</b></div>'; }).join('') + '<h4 style="margin-top:10px">💡 알아 둘 것</h4>' + META.facts.map(function (x) { return '<p class="tl-fact">· ' + esc(x) + '</p>'; }).join('') + '</div>'
      + '<div><h4>🔥 상위 전술 팀 지침 <small>상위 50개 중</small></h4>' + META.ti.map(function (x) { return '<div class="tl-mbar"><span>' + esc(x[0]) + '</span><i><u style="width:' + Math.round(x[1] / mx * 100) + '%"></u></i><b>' + x[1].toLocaleString() + '</b></div>'; }).join('') + '</div>'
      + '<div><h4>🔥 ' + (META.roleH || '4백 상위 60개 역할') + ' <small>쓴 자리 수</small></h4>' + META.roles.map(function (x) { return '<div class="tl-mbar"><span>' + esc(x[0]) + '</span><i><u style="width:' + Math.round(x[1] / mr * 100) + '%"></u></i><b>' + x[1].toLocaleString() + '</b></div>'; }).join('') + '<h4 style="margin-top:8px">💪 테스트에서 강한 역할</h4><p class="tl-tags">' + META.strong.map(function (x) { return '<em>' + esc(x) + '</em>'; }).join('') + '</p></div>'
      + '</div>'
      + '<p class="tl-foot">출처 (2026년 12월에 읽고 우리 말로 요약): ' + META.src.map(function (x) { return '<a href="' + x[1] + '" target="_blank" rel="noopener">' + esc(x[0]) + '</a>'; }).join(' · ') + ' · 엔진 버전마다 결과가 달라요.</p>';
  }
  // 🆚 the next opponent: a plan from the table (their place, goals for and against, form) — FM shows no line-up before the day
  function oppPlan(d) {
    var g = nextGame(d); if (!g) return null; if (g.friendly) return { g: g, none: 1 };
    var P = Y.mods.paper; if (!P) { Y.loadMod('paper', function () { S.oppTry = (S.oppTry || 0) + 1; if (S.oppTry < 3) redraw(); }); return null; }
    var B = null; try { B = P.build(d); } catch (e) { B = null; } var oi = B && B.oppInfo, row = oi && oi.row; if (!row) return { g: g, none: 1 };
    var me = (d.table || []).filter(function (x) { return x.mine; })[0] || {}, pl = Math.max(1, +row.played || 0), gf = (+row.gf || 0) / pl, ga = (+row.ga || 0) / pl;
    var diff = (me.pos || 10) - (row.pos || 10), strong = diff >= 6 || (gf >= 1.9 && diff >= 2), weak = diff <= -6 || ga >= 1.8;
    var st = strong ? (g.home ? 'counter' : 'block') : weak ? (g.home ? 'press' : 'possess') : null, why = [], tw = [];
    if (strong) why.push('상대가 ' + row.pos + '위로 우리보다 ' + Math.abs(diff) + '계단 위' + (gf >= 1.9 ? ' · 경기당 ' + gf.toFixed(1) + '골' : ''));
    if (weak) why.push('상대가 ' + row.pos + '위' + (ga >= 1.8 ? ' · 경기당 ' + ga.toFixed(1) + '실점' : ''));
    if (gf >= 1.8) tw.push(['수비 라인', '약간 낮게', '득점력 높은 상대']);
    if (ga >= 1.6) tw.push(['최종 3분의1', '박스로 빨리', '실점이 많은 상대']);
    var lw = String(row.form || '').slice(-5), losing = (lw.match(/L|패/g) || []).length;
    if (losing >= 3) tw.push(['압박 기준선', '높게', '최근 5경기 ' + losing + '패 · 자신감이 떨어진 상대']);
    if (!g.home && strong) tw.push(['시간 끌기', '후반에 자주', '원정 강팀전']);
    if (ga <= 0.9 && pl >= 4) tw.push(['공격 폭', '넓게', '경기당 ' + ga.toFixed(1) + '실점 · 단단한 수비는 측면으로 벌려요']);
    if (gf <= 0.9 && pl >= 4) tw.push(['수비 라인', '약간 높게', '경기당 ' + gf.toFixed(1) + '골 · 득점력 낮은 상대엔 라인을 올려 눌러요']);
    var m = g.meetings || [], mw = m.filter(function (x) { return x.res === 'W'; }).length;
    var rec = st ? recommend(d).filter(function (x) { return x.st === st; })[0] : null;
    return { g: g, row: row, gf: gf, ga: ga, st: st, form: rec ? rec.form : null, fit: rec ? rec.team : null, why: why, tw: tw, oi: oi, meet: m.length ? m.length + '번 만나 ' + mw + '승' : '' };
  }
  function oppHtml(d) {
    var O = oppPlan(d); if (!O) return ''; try { O.cur = load(d).cur; } catch (e) { O.cur = null; }
    if (O.none) return '<div class="card tl-opp"><h3>🆚 ' + esc(O.g.opp) + '전 맞춤<small>' + (O.g.friendly ? '친선 경기 · ' + esc(String(O.g.date || '').slice(5, 10).replace('-', '/')) + ' · ' : '') + (O.g.home ? '홈' : '원정') + '</small></h3><p class="empty">' + (O.g.friendly ? '친선 경기라 상대 맞춤 분석은 쉬어요. 새 전술을 시험해 보기 좋은 경기예요.' : '상대 순위 정보가 아직 없어요.') + '</p></div>';
    return '<div class="card tl-opp"><h3>🆚 ' + esc(O.g.opp) + '전 맞춤' + Y.freshTag(d.updated, true) + '<small>' + (O.g.home ? '홈' : '원정') + ' · ' + esc(String(O.g.date || '').slice(5).replace('-', '.')) + (O.meet ? ' · ' + esc(O.meet) : '') + '</small></h3>'
      + '<div class="tl-opp-g"><div class="tl-opp-c">' + oppBars(d, O) + oppLast(d, O) + '</div><div class="tl-opp-c">'
      + (O.st ? '<p class="tl-opp-r">비서 추천 <b>' + esc(O.form + ' ' + STYLES[O.st].n) + '</b> · 적합도 ' + Math.round(O.fit) + '<br><small>' + esc(O.why.join(' · ')) + '</small></p>' : '<p class="tl-opp-r">비슷한 수준이에요. 지금 전술 그대로 가도 돼요.</p>')
      + (O.tw.length ? '<div class="tl-tw2"><small>비서 추천 조정 · 누르면 전술판에 바로 들어가요 (↩ 되돌리기 가능)</small><div>' + O.tw.map(function (x) { var on = twOn(O.cur, x); return '<button type="button" class="' + (on ? 'on' : '') + '" data-tltw="' + esc(x[0] + '|' + x[1]) + '" title="' + esc(x[2]) + '">' + (on ? '✓ ' : '') + '<b>' + esc(x[0]) + '</b> ' + esc(x[1]) + '</button>'; }).join('') + '</div></div>' : '')
      + (O.oi && O.oi.weak && O.oi.weak.length ? '<p class="tl-foot">약점: ' + esc(O.oi.weak.slice(0, 2).join(' · ')) + '</p>' : '')
      + '<div class="tl-opp-acts">' + (O.st ? '<button type="button" class="ghost sm" data-tlopp="' + O.form + '|' + O.st + '">' + esc(O.g.opp) + '전 플랜 펼쳐 보기</button>' : '') + '<button type="button" class="ghost sm" data-tloppbook="1">📒 ' + esc(O.g.opp) + '전 플랜 저장 · 라인업 북</button></div></div></div><p class="tl-foot">숫자 = 리그 순위표 · 최근 경기 · 맞대결 (보이는 정보만). 세트피스 실점은 FM이 알려 주지 않아요.</p></div>';
  }
  // v5.23 화면 점검 T3: the opponent in bars against the league (리그 n위 = rank among all teams), not three bare numbers
  function oppBars(d, O) {
    var T = (d.table || []).filter(function (r) { return +r.played > 0; }); if (!T.length) return '';
    var per = function (r, k) { return (+r[k] || 0) / Math.max(1, +r.played); }, rank = function (k, low) { var v = per(O.row, k); return 1 + T.filter(function (r) { return low ? per(r, k) < v : per(r, k) > v; }).length; };
    var fp = function (f) { return String(f || '').slice(-5).split('').reduce(function (a, c) { return a + (c === 'W' || c === '승' ? 3 : c === 'D' || c === '무' ? 1 : 0); }, 0); };
    var mx = function (k) { return Math.max.apply(null, T.map(function (r) { return per(r, k); })) || 1; };
    var gr = rank('gf'), dr = rank('ga', true), f5 = fp(O.row.form), fr = 1 + T.filter(function (r) { return fp(r.form) > f5; }).length, n = T.length;
    var B = [['득점력', O.gf.toFixed(2), O.gf / mx('gf'), gr, '경기당 득점'], ['수비', O.ga.toFixed(2), 1 - O.ga / mx('ga') * .85, dr, '경기당 실점 · 적을수록 길게'], ['최근 폼', f5 + '점', f5 / 15, fr, '최근 5경기 ' + String(O.row.form || '').slice(-5)]];
    return '<div class="tl-ob"><div class="tl-ob-h"><b>' + O.row.pos + '위</b><small>승점 ' + (O.row.points != null ? O.row.points : '–') + ' · ' + (O.row.played || 0) + '경기</small><small class="tl-ob-k"><i></i>빨강 = 상대가 강한 부분</small></div>' + B.map(function (x) { var c = x[3] <= Math.ceil(n / 3) ? 'lo' : x[3] > n - Math.ceil(n / 3) ? 'hi' : 'mid'; return '<div class="tl-ob-r" title="' + esc(x[4]) + '"><span>' + x[0] + '</span><i><u class="' + c + '" style="width:' + Math.round(Math.max(6, Math.min(100, x[2] * 100))) + '%"></u></i><b>' + x[1] + '</b><small>리그 ' + x[3] + '위</small></div>'; }).join('') + '</div>';
  }
  // the last meeting, with the match record Yagobi kept of it (possession, xG) when it watched that game
  function oppLast(d, O) {
    var m = (O.g.meetings || []).slice().sort(function (a, b) { return String(a.date) < String(b.date) ? -1 : 1; }), x = m[m.length - 1]; if (!x) return '<p class="tl-ol">처음 만나는 상대예요.</p>';
    var r = null; try { r = matchList(d).filter(function (g) { return g.date === String(x.date).slice(0, 10); })[0] || null; } catch (e) { r = null; }
    var res = x.res === 'W' ? ['승', 'hi'] : x.res === 'L' ? ['패', 'lo'] : ['무', 'mid'];
    return '<p class="tl-ol"><small>지난 맞대결</small> ' + esc(String(x.date || '').slice(5).replace('-', '.')) + ' ' + (x.home ? '홈' : '원정') + ' <b class="' + res[1] + '">' + (x.gf != null ? x.gf + '-' + x.ga + ' ' : '') + res[0] + '</b>' + (r && r.pos != null ? ' · 점유 ' + Math.round(r.pos) + '%' : '') + (r && r.xf != null ? ' · xG ' + r.xf.toFixed(2) + ' : ' + r.xa.toFixed(2) : '') + '</p>';
  }
  function twFind(t, lab) { var hit = null; ['ip', 'tr', 'oop'].forEach(function (ph) { (t && t.ti && t.ti[ph] || []).forEach(function (x) { if (!hit && x && x[0] === lab) hit = x; }); }); return hit; }
  function twOn(t, x) { var h = twFind(t, x[0]); return !!(h && String(h[1]) === x[1]); }
  function twApply(d, s, lab, val) {
    var c = JSON.parse(JSON.stringify(s.cur)), h = twFind(c, lab);
    if (h) { if (String(h[1]) === val) return false; h[1] = val; } else { c.ti = c.ti || {}; var ph = /라인|압박|태클|블록|수비/.test(lab) ? 'oop' : 'ip'; (c.ti[ph] = c.ti[ph] || []).push([lab, val]); }
    push(s, c); save(d, s); return true;
  }
  // The role picker for the slot picked on the pitch: every role FM27 offers there, with our best man's fit for each.
  function picker(d, t, E) {
    var r = E.rows.filter(function (x) { return x.s.id === S.sel; })[0]; if (!r) return '';
    var grp = KIND[r.s.k][1], P = E.P.mine;
    var list = function (ph) {
      return slotRoles(r.s.k, ph).map(function (k) {
        var best = null; P.forEach(function (pl) { var tr = {}; tr[ph] = k; tr[ph === 'ip' ? 'oop' : 'ip'] = r.r[ph === 'ip' ? 'oop' : 'ip']; var x = fitSlot(pl, r.s, tr); if (x && (!best || x.f > best.f)) best = { f: x.f, pl: pl }; });
        var on = r.r[ph] === k;
        return '<button type="button" class="tl-role' + (on ? ' on' : '') + '" data-tlrole="' + ph + '|' + k + '"><span>' + (C0().ab ? '<em class="tl-rab">' + esc(roleAb(k)) + '</em>' : '') + esc(roleName(k, 1)) + '</span>' + (best ? '<small>' + esc(Y.lastName(best.pl.name)) + '</small><b class="' + lv(best.f) + '">' + Math.round(best.f) + '</b>' : '<small>–</small>') + '</button>';
      }).join('');
    };
    return '<div class="card tl-pick"><h3>✏️ ' + esc(r.s.lab) + ' 역할 고르기<small>숫자 = 그 역할에 가장 잘 맞는 우리 선수의 적합도</small><button type="button" class="tl-x" data-tlsel="">✕</button></h3><div class="tl-pick-g"><div><h4>공 있을 때</h4>' + list('ip') + '</div><div><h4>공 없을 때</h4>' + list('oop') + '</div></div>' + (Y.mods.tacsim ? Y.mods.tacsim.slot(r.s.id, r.r, S.simInfo) : '') + '</div>';
  }
  function myCard(t, E) {
    if (!t.my) return '';
    var A = myAdvice(t, E).slice(0, 4), W = E.weak.slice(0, 3);
    return '<div class="card tl-my"><h3>🎨 내 스타일 우선<small>' + esc(t.my.k.map(function (id) { return KWI[id] ? KWI[id].n : id; }).join(' · ') || '비서와 말로 정한 스타일') + '</small></h3>'
      + '<p class="tl-hint">고른 스타일은 그대로 뒀어요. 아래는 선수단 능력치로 본 <b>조언</b>이라, 누를 때만 바뀌어요.</p>'
      + '<div class="tl-my-l"><h5>지침 조언</h5>' + (A.length ? A.map(function (a) { return '<div class="tl-my-r"><span><b>' + esc(a.n) + '</b> ' + esc(a.now) + ' → <b>' + esc(a.to) + '</b><small>' + esc(a.why) + '</small></span><button type="button" class="ghost sm" data-tlmyti="' + esc(a.g + '|' + a.n + '|' + a.to) + '">이것만 바꾸기</button></div>'; }).join('') : '<p class="tl-ok2">✓ 지침은 선수단과 부딪히는 곳이 없어요</p>') + '</div>'
      + '<div class="tl-my-l"><h5>이 자리엔 이런 선수가 필요해요</h5>' + (W.length ? W.map(function (r) { return '<div class="tl-my-r"><span><b class="tl-lab">' + esc(r.s.lab) + '</b> ' + esc(roleName(r.r.ip, 1)) + '<small>' + (r.cur ? '지금 ' + esc(Y.lastName(r.cur.pl.name)) + ' ' + Math.round(r.cur.x.f) + '점' : '맞는 선수 없음') + ' · 필요: ' + esc(rcText(r, E.team)) + '</small></span>' + (C0().recruit ? '<button type="button" class="ghost sm" data-tlrc="' + esc(r.s.id) + '">🧑‍💼 영입에서 찾기</button>' : '') + '</div>'; }).join('') : '<p class="tl-ok2">✓ 모든 자리를 지금 선수로 채울 수 있어요</p>') + '</div></div>';
  }
  function chatBox(d, s, E) {
    var ai = aiOn(d), lines = say(d, s.cur, E, s), busy = !!s.pend;
    var all = s.chat.slice(-20), nOld = all.filter(function (m) { return !chatFresh(d, m); }).length, oldAt = '';
    if (nOld && !S.chatOld) all = all.filter(function (m) { return chatFresh(d, m); });
    var el = busy ? Math.max(0, Math.round((Date.now() - parseInt(String(s.pend).split('.')[1], 36)) / 1000)) : 0;
    var log = (nOld ? '<button type="button" class="tl-old" data-tlold="1">' + (S.chatOld ? '▴ 예전 대화 접기' : '▾ 예전 대화 ' + nOld + '개 · 그때 상황이라 지금과 다를 수 있어요') + '</button>' : '') + all.map(function (m) { var o = !chatFresh(d, m); return '<div class="tl-msg ' + (m.w === 'me' ? 'me' : 'co') + (o ? ' old' : '') + '">' + (m.w === 'me' ? '' : (Y.coachAv ? Y.coachAv('sm') : '')) + '<p>' + m.t + (m.ai ? ' <span class="aip-tag">AI</span>' : '') + '</p></div>' + (m.follow && m.follow.length ? '<div class="tl-chips">' + m.follow.map(function (f) { return '<button type="button" data-tlsay="' + esc(f) + '">' + esc(f) + '</button>'; }).join('') + '</div>' : ''); }).join('');
    var st = ai && s.pend && Y.mods.ai.chatState ? Y.mods.ai.chatState(s.pend) : '';
    return '<div class="card tl-chat"><div class="tl-chat-h">' + (Y.coachAv ? Y.coachAv('') : '') + '<div><b>' + esc(Y.coachName ? Y.coachName() : '비서') + '</b><small>전술 같이 짜기' + (ai ? ' · AI 연결됨' : '') + '</small></div></div>'
      + '<div class="tl-msgs"><div class="tl-msg co now">' + (Y.coachAv ? Y.coachAv('sm') : '') + '<p>' + lines.join(' ') + '</p></div>' + log + (busy ? '<div class="tl-msg co"><p class="tl-typing">' + (st === 'queued' ? '다른 글 다음 차례로 기다리는 중…' : '전술 짜는 중…') + '<i></i><i></i><i></i> <b class="tl-el">' + (el ? el + '초' : '') + '</b> <button type="button" class="tl-cancel" data-tlcancel="1">그만 기다리기</button></p></div>' : '') + '</div>'
      + '<div class="tl-chips">' + ['우리 약점 알려줘', '다음 상대 맞춤', '체력 아끼는 버전', '지고 있을 때 플랜', 'FM에 옮기는 법'].map(function (q) { return '<button type="button" data-tlsay="' + esc(q) + '">' + esc(q) + '</button>'; }).join('') + '</div>'
      + (ai ? '<form class="tl-in"><input type="text" maxlength="200" data-tlin="1" placeholder="' + (ai ? '예: 왼쪽은 윙백이 올라가고 오른쪽은 안으로 좁히는 4-2-3-1' : '예: 점유, 강한 압박, 윙어는 안쪽으로 (4-3-3)') + '"' + (busy ? ' disabled' : '') + '><button type="submit" class="primary"' + (busy ? ' disabled' : '') + '>보내기</button></form>' : '<p class="te-fine te-noai">AI를 연결하면 말로도 물어볼 수 있어요 (⚙️ 설정 › AI 연결)</p>') + '</div>';
  }
  // ── tac3-v1 (jacob 12-06 15:20–15:45 "전술 짜는곳에 3가지"): ① 비서 추천 (우리 선수 장단점) · ② 원하는 대로 (키워드 · 말) · ③ 상위 전술 따라
  // (많이 쓰는 지침). A slim 3-tab bar on top, the picked way's panel under it, then the result (pitch + 4 meters) with "세 방식 비교" and the
  // 비서 chat. Read/guide only: nothing is sent to FM. ③'s numbers are aggregated usage only (자료: FMAX 연구소), no tactic files or names.
  var WAYS = [['비서 추천', '🧑‍💼', '우리 선수에 맞춰'], ['원하는 스타일로', '🎨', '키워드를 눌러서'], ['많이 이긴 전술 따라', '🏆', '검증 메타 · 여러 테스트 종합']];   // tl-easy-v1 names (jacob 12-08: '검증 메타' stays as the small line)
  function memo(d, k, fn) { if (!S.mm || S.mm.d !== d) S.mm = { d: d, v: {} }; if (!Object.prototype.hasOwnProperty.call(S.mm.v, k)) S.mm.v[k] = fn(); return S.mm.v[k]; }
  function wayGet() { if (S.way == null) { var w = 0; try { w = +localStorage.getItem('yagobi.tl3.way') || 0; } catch (e) { } S.way = w >= 0 && w <= 2 ? w : 0; } return S.way; }
  function waySet(w) { S.way = w; try { localStorage.setItem('yagobi.tl3.way', String(w)); } catch (e) { } }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function tiOf(t, E) {
    var cp = function (L) { return (L || []).map(function (x) { return x.slice(); }); }, B = t.ti || STYLES[t.st].ti;
    if (t.plan) return { ip: t.ti.ip, tr: t.ti.tr, oop: t.ti.oop };
    if ((t.my || t.fx || t.own || t.lib) && t.ti) return { ip: cp(t.ti.ip), tr: cp(t.ti.tr), oop: cp(t.ti.oop) };
    if (C0().ti) return tiAdvice(t, E);
    return { ip: B.ip.map(function (x) { return x.slice(0, 2); }), tr: B.tr.map(function (x) { return x.slice(0, 2); }), oop: B.oop.map(function (x) { return x.slice(0, 2); }) };
  }
  function tiHas(ti, g, n, rx) { return ((ti && ti[g]) || []).some(function (x) { return (n == null || x[0] === n) && rx.test(String(x[1] || '')); }); }
  function isBack5(t) { return /^[35]/.test(t.form) || Object.keys(t.roles || {}).some(function (id) { return t.roles[id] && t.roles[id].oop === 'n_ddm'; }); }
  function miniForm(form) { return '<svg class="t3-mini" viewBox="0 0 100 100" aria-hidden="true"><rect x="2" y="2" width="96" height="96" rx="8"/><line x1="2" y1="50" x2="98" y2="50"/>' + slotsOf(form).map(function (s) { return '<circle cx="' + s.x + '" cy="' + s.y + '" r="6"/>'; }).join('') + '</svg>'; }
  // the four numbers under the result pitch (and ②'s preview): fit, attack, defensive cover, legs
  function metersOf(t, E, ti) {
    var J = function (g) { return ((ti && ti[g]) || []).map(function (x) { return x[0] + ' ' + x[1]; }).join(' | '); }, ip = J('ip'), tr = J('tr'), oop = J('oop');
    var out = E.rows.filter(function (r) { return r.s.k !== 'GK'; }), eng = avgOf(out, ['Stamina', 'WorkRate']), spd = avgOf(E.rows.filter(function (r) { return r.s.k === 'CB'; }), ['Pace', 'Acceleration']);
    var load = 30 + (/압박 강도 훨씬/.test(oop) ? 25 : /압박 강도 더 자주/.test(oop) ? 15 : /압박 강도 덜/.test(oop) ? -10 : 0) + (/템포 아주 빠르/.test(ip) ? 15 : /템포 (약간 )?빠르/.test(ip) ? 8 : /템포 (아주 )?느리/.test(ip) ? -8 : 0) + (/압박 시작선 (아주 )?높/.test(oop) ? 12 : 0) + (/역압박/.test(tr) ? 10 : 0) + (eng != null ? (12.5 - eng) * 6 : 0);
    var att = E.rows.filter(function (r) { return /W|WM|AM|ST/.test(r.s.k) || ((r.s.k === 'FB' || r.s.k === 'WB') && /n_awb|n_wbip|n_plwb/.test(r.r.ip)) || (/CM|DM/.test(r.s.k) && /n_b2b|n_chm|n_amip|n_ap/.test(r.r.ip)); }).length;
    var risk = 25 + (/수비 라인 (아주 )?높/.test(oop) ? 25 : /수비 라인 약간 높/.test(oop) ? 12 : /수비 라인 (아주 )?낮/.test(oop) ? -10 : 0) + (/오프사이드/.test(oop) ? 10 : 0) + (spd != null ? (12.5 - spd) * 7 : 0) + Math.max(0, att - 6) * 6 - (isBack5(t) ? 12 : 0);
    var front = mean(E.rows.filter(function (r) { return r.cur && /W|WM|AM|ST/.test(r.s.k); }).map(function (r) { return r.cur.x.ip != null ? r.cur.x.ip : r.cur.x.f; })), back = mean(E.rows.filter(function (r) { return r.cur && /CB|FB|WB|DM/.test(r.s.k); }).map(function (r) { return r.cur.x.oop != null ? r.cur.x.oop : r.cur.x.f; }));
    load = clamp(load, 3, 100); risk = clamp(risk, 3, 100);
    var w = function (v, hiBad) { return hiBad ? (v >= 70 ? ['lo', '높음'] : v >= 48 ? ['mid', '보통'] : ['hi', '낮음']) : null; };
    return { fit: E.team, front: front, back: back, load: load, loadW: w(load, 1), risk: risk, riskW: w(risk, 1), att: att };
  }
  // ti-clash-v1 (jacob 12-10 FM 마스터 툴킷 ① '상충 지침 경고'): team instructions that pull against each other, read from the same
  // 'name value' strings the meters use. Only clear clashes from public FM27 guides; nothing about hidden engine numbers. The FMAX top
  // pattern (공격형 + 높은 압박 + 낮은 라인 + 재정비, 짧은 빌드업 + 직선 패스) is a known working mix, so it never counts (clash_test). Advice only: FM is changed by the user.
  function tiClash(t, ti) {
    var J = function (g) { return ((ti && ti[g]) || []).map(function (x) { return x[0] + ' ' + x[1]; }).join(' | '); }, ip = J('ip'), tr = J('tr'), oop = J('oop'), mi = String((t && t.mind) || '');
    var lineHi = /수비 라인 (아주 |약간 )?높/.test(oop), lineLo = /수비 라인 (아주 |약간 )?낮/.test(oop), pressLo = /압박 (기준|시작)선 (아주 |약간 )?낮/.test(oop) || /낮은 블록/.test(oop), pressHi = /압박 (기준|시작)선 (아주 |약간 )?높/.test(oop) || /높은 압박/.test(oop);
    var out = [], add = function (h, p, fm) { out.push({ h: h, p: p, fm: fm }); };
    if (lineHi && pressLo) add('수비 라인은 높은데 압박은 뒤에서 시작해요', '두 줄 사이가 벌어져서 상대 공격형 미드필더가 그 공간에서 공을 받아요. 라인을 내리거나 압박 기준선을 올려서 간격을 맞춰요.', '팀 지침 › 공 미소유 시 › 수비 라인 · 압박 기준선');
    if (/오프사이드/.test(oop) && lineLo) add('낮은 라인에 오프사이드 트랩', '라인이 낮으면 트랩이 잘 안 걸리고, 한 명만 늦어도 뒷공간이 열려요. 트랩을 끄거나 라인을 보통 이상으로 올려요.', '팀 지침 › 공 미소유 시 › 오프사이드 트랩');
    if (/공격 폭 (아주 |약간 )?좁/.test(ip) && /크로스 (자주|높은)/.test(ip)) add('좁게 서면서 높은 크로스', '측면에 사람이 적어서 크로스를 올릴 자리가 잘 안 나와요. 폭을 보통 이상으로 넓히거나 크로스를 낮게 · 컷백으로 바꿔요. 윙백이 폭을 맡는 전술이면 괜찮아요.', '팀 지침 › 공 소유 시 › 공격 폭 · 크로스');
    if (/수비 전환 역압박/.test(tr) && /낮은 블록/.test(oop)) add('역압박 뒤에 낮은 블록', '공을 뺏기자마자 누르고 다시 박스 앞까지 내려가요. 체력만 쓰고 둘 다 어중간해져요. 수비 전환을 복귀로 바꾸거나 블록을 중간으로 올려요.', '팀 지침 › 공 미소유 시 › 수비 전환 · 수비 형태');
    if (/공격 전환 역습/.test(tr) && /템포 (아주 |약간 )?느리/.test(ip)) add('역습인데 템포는 느리게', '공을 뺏으면 바로 달리라고 해 놓고, 그다음엔 천천히 하라고 해요. 역습 한 번이 끝나면 공을 돌리는 팀이 아니면 템포를 보통 이상으로 맞춰요.', '팀 지침 › 공 소유 시 › 템포 · 공격 전환');
    if (/극단적\s*수비|수비형|신중|조심/.test(mi) && lineHi && pressHi) add('플레이 성향은 수비적인데 지침은 앞에서 눌러요', '성향은 내려앉으라는데 라인과 압박은 위로 올라가요. 선수들이 앞뒤로 갈라져요. 성향을 일반형 이상으로 올리거나 라인 · 압박을 한 칸씩 내려요.', '플레이 성향 · 팀 지침 › 공 미소유 시');
    return out;
  }
  function clashHtml(L, full) {
    if (!L.length) return full ? '<p class="tl-clok">✓ 서로 부딪히는 팀 지침이 없어요</p>' : '';
    if (!full) return '<p class="tl-clash"><button type="button" data-tlclash="1">⚠ 팀 지침 ' + L.length + '곳이 서로 부딪혀요 · 보기</button></p>';
    return '<div class="tl-clbox"><h4>⚠ 서로 부딪히는 팀 지침 <small>FM에서 직접 고쳐요</small> ' + (window.YG.fmGo ? window.YG.fmGo('screen', 'tactics', 'FM 전술 열기') : '') + '</h4>' + L.map(function (c) { return '<div><b>' + esc(c.h) + '</b><p>' + esc(c.p) + '</p><small>FM: ' + esc(c.fm) + '</small></div>'; }).join('') + '</div>';
  }
  function meterHtml(L) { return '<div class="t3-mt">' + L.map(function (m) { return '<div title="' + esc(m[4] || '') + '"><span>' + m[0] + '</span><i><u class="' + m[2] + '" style="width:' + Math.round(clamp(m[1] || 0, 3, 100)) + '%"></u></i><b class="' + m[2] + '">' + m[3] + '</b></div>'; }).join('') + '</div>'; }
  function resultMeters(t, E, ti) {
    var M = metersOf(t, E, ti);
    return meterHtml([['적합도', M.fit, lv(M.fit), Math.round(M.fit), '자리별 선수 적합도 평균'], ['공격', M.front, lv(M.front), M.front != null ? Math.round(M.front) : '–', '앞쪽 선수들의 공 있을 때 역할 적합도'], ['수비 안정', M.back, lv(M.back), M.back != null ? Math.round(M.back) : '–', '뒤쪽 선수들의 공 없을 때 역할 적합도'], ['체력 부담', M.load, M.loadW[0], M.loadW[1], '압박 · 템포 지침과 선수들 체력·활동량으로 본 부담']]);
  }

  // ① 비서 추천: the squad's strengths and weaknesses, then the best three (one per style), each minus a weakness penalty
  var HU = [['센터백', ['CB']], ['측면 수비', ['FB', 'WB']], ['중원', ['DM', 'CM', 'AM']], ['공격진', ['W', 'WM', 'ST']]];
  var HA = [['속도', ['Pace', 'Acceleration']], ['체력', ['Stamina', 'WorkRate']], ['패스', ['Passing', 'FirstTouch']], ['공중볼', ['Heading', 'JumpingReach']], ['태클', ['Tackling', 'Marking']], ['드리블', ['Dribbling', 'Technique']]];
  function heatOf(E) { return HU.map(function (u) { var rows = E.rows.filter(function (r) { return u[1].indexOf(r.s.k) >= 0; }); return { n: u[0], v: HA.map(function (a) { return rows.length ? avgOf(rows, a[1]) : null; }) }; }); }
  function heatCls(v) { return v == null ? 'na' : v >= 14 ? 'hi' : v >= 12.5 ? 'ok' : v >= 11 ? 'mid' : 'lo'; }
  function heatChips(H) { var c = []; H.forEach(function (u) { u.v.forEach(function (v, i) { if (v != null) c.push({ t: u.n + ' ' + HA[i][0], v: v }); }); }); c.sort(function (a, b) { return b.v - a.v; }); return { hi: c.slice(0, 3).filter(function (x) { return x.v >= 12.5; }), lo: c.slice(-3).reverse().filter(function (x) { return x.v < 12; }) }; }
  function w1Top(d) {
    return memo(d, 'w1', function () {
      var by = {}; recommend(d).forEach(function (x) { if (!by[x.st]) by[x.st] = x; });
      var L = Object.keys(by).map(function (k) { var x = by[k], t = newTactic(x.form, x.st), E = evaluate(d, t), C = checks(d, t, E), w = C.filter(function (c) { return c[0] === 'warn'; }), pen = Math.min(6, w.length * 2); return { x: x, t: t, E: E, C: C, w: w, pen: pen, fin: x.score - pen }; });
      L.sort(function (a, b) { return b.fin - a.fin; }); return L.slice(0, 3);
    });
  }
  // res-v1: one line per card: what this shape really did this season (xG difference per game), and what it added to the score
  function resLine(d, x) {
    var o = resOf(d)[x.form];
    if (!o || !o.n) return '<span class="t3-res na">이번 시즌 이 모양은 안 써 봤어요</span>';
    if (o.xn < 3) return '<span class="t3-res na">실전 ' + o.n + '경기 · 3경기부터 점수에 섞어요</span>';
    return '<span class="t3-res ' + (o.adj > 0 ? 'pos' : o.adj < 0 ? 'neg' : 'na') + '" title="이번 시즌 공식 경기 중 FM이 이 모양(' + esc(x.form) + ')으로 기록한 경기의 경기당 xG 차이 · 6경기부터 전부 반영 · 최대 ±10점 · ' + o.gf + '득 ' + o.ga + '실">실전 xG차 <em class="v">' + resTxt(o) + '</em> · ' + o.xn + '경기 → <em class="v">' + (o.adj > 0 ? '+' : o.adj < 0 ? '−' : '±') + Math.abs(o.adj) + '점</em></span>';
  }
  function jb(w) { var j = Y.jos ? Y.jos(w, '이', '가') : w + '이(가)'; return '<b>' + esc(w) + '</b>' + esc(String(j).slice(String(w).length)); }
  function resNote(d, L) {
    var R = resOf(d), used = Object.keys(R).filter(function (k) { return R[k].xn >= 3; });
    if (!used.length) return '<p class="t3-resn">점수 = 선수 적합 60% + 스타일 궁합 40%. 이번 시즌 한 모양으로 3경기를 넘게 뛰면 그 모양의 <b>실제 결과(xG차)</b>도 점수에 섞어요.</p>';
    var top = L[0], nr = function (c) { return c.x.score - c.x.res - c.pen; }, flip = L.slice(1).filter(function (c) { return nr(c) > nr(top) + 0.01; }).sort(function (a, b) { return nr(b) - nr(a); })[0];
    return '<p class="t3-resn">실제 결과도 섞었어요: ' + used.map(function (k) { var o = R[k]; return '<b>' + esc(k) + '</b> ' + resTxt(o) + ' (' + o.xn + '경기)'; }).join(' · ')
      + (flip ? '. 능력치로만 보면 ' + jb(flip.x.form + ' ' + STYLES[flip.x.st].n) + ' 1위였지만, 실제로 뛴 결과까지 보면 ' + jb(top.x.form + ' ' + STYLES[top.x.st].n) + ' 나아요.' : '.') + '</p>';
  }
  function way1Html(d, s) {
    var L = w1Top(d); if (!L.length) return '<p class="empty">선수 능력치를 받으면 추천이 나와요.</p>';
    var top = L[0], H = heatOf(top.E), ch = heatChips(H), cur = s.cur;
    var heat = '<table class="t3-heat"><thead><tr><th></th>' + HA.map(function (a) { return '<th>' + a[0] + '</th>'; }).join('') + '</tr></thead><tbody>' + H.map(function (u) { return '<tr><th>' + u.n + '</th>' + u.v.map(function (v) { return '<td class="' + heatCls(v) + '">' + (v == null ? '–' : v.toFixed(1)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>';
    var chip = function (x, c) { return '<em class="' + c + '">' + esc(x.t) + ' <b>' + x.v.toFixed(1) + '</b></em>'; };
    var card = function (c, i) {
      var x = c.x, on = cur.form === x.form && cur.st === x.st && !cur.my && !cur.fx && !cur.plan && !cur.own, key = c.E.rows.filter(function (r) { return r.cur; }).sort(function (a, b) { return b.cur.x.f - a.cur.x.f; }).slice(0, 3);
      var good = c.C.filter(function (k) { return k[0] === 'good'; })[0], why = c.w[0] ? '⚠️ ' + c.w[0][1] + (/못 나와서/.test(c.w[0][1]) && c.w[0][2] ? ' · ' + String(c.w[0][2]).split('. ')[0] : '') /* tl-miss-v2: the card names who */ + (c.w.length > 1 ? ' 외 ' + (c.w.length - 1) : '') : good ? '✅ ' + good[1] : '';
      return '<div class="t3-top' + (i === 0 ? ' best' : '') + (on ? ' on' : '') + '"><div class="t3-tt">' + miniForm(x.form) + '<div><small>' + (i + 1) + '위' + (i === 0 ? ' · 추천' : '') + '</small><b>' + x.form + ' ' + STYLES[x.st].ic + ' ' + esc(STYLES[x.st].n) + '</b><span class="t3-sc"><strong class="' + lv(c.fin) + '">' + Math.round(c.fin) + '</strong> 선수 ' + Math.round(x.team) + ' · 궁합 ' + Math.round(x.sf) + (c.pen ? ' · 약점 −' + c.pen : '') + '</span>' + resLine(d, x) + '</div></div>'
        + '<div class="t3-sbar" title="선수 적합 60% + 스타일 궁합 40% − 약점 감점"><i class="a" style="width:' + (x.team * 0.6).toFixed(1) + '%"></i><i class="b" style="width:' + (x.sf * 0.4).toFixed(1) + '%"></i>' + (c.pen ? '<i class="c" style="width:' + c.pen + '%"></i>' : '') + '</div>'
        + '<p class="t3-key">핵심 ' + key.map(function (r) { return esc(Y.lastName(r.cur.pl.name)) + ' <em>' + esc(r.s.lab) + '</em>' + (r.cur.na ? ' <em class="t3-na">⚠ ' + esc(r.cur.na) + '</em>' : ''); }).join(' · ') + '</p>' + (why ? '<p class="t3-why">' + esc(why) + '</p>' : '')
        + '<button type="button" class="' + (on ? 'ghost' : 'primary') + ' sm" data-tlrec="' + x.form + '|' + x.st + '"' + (on ? ' disabled' : '') + '>' + (on ? '✓ 지금 전술' : '이걸로 만들기') + '</button></div>';
    };
    var adv = tiAdvice(top.t, top.E), fx = []; ['ip', 'tr', 'oop'].forEach(function (g) { adv[g].forEach(function (x) { if (x[3] && x[2] != null) fx.push(x); }); });
    var weak = top.E.weak.slice(0, 3);
    return '<div class="t3-w1"><div class="t3-box"><h5>우리 선수 장단점 <small>주전 11명 평균 · 12 = 보통</small></h5>' + heat
      + '<div class="t3-chs">' + (ch.hi.length ? '<span>강점</span>' + ch.hi.map(function (x) { return chip(x, 'hi'); }).join('') : '') + '</div><div class="t3-chs">' + (ch.lo.length ? '<span>약점</span>' + ch.lo.map(function (x) { return chip(x, 'lo'); }).join('') : '<span>약점</span><em class="hi">눈에 띄는 약점 없음</em>') + '</div></div>'
      + '<div class="t3-tops">' + L.map(card).join('') + resNote(d, L) + '</div></div>'
      + '<div class="t3-w1b"><div class="t3-box"><h5>약점 때문에 바꾼 지침 <small>1위 ' + esc(top.x.form + ' ' + STYLES[top.x.st].n) + ' 기준</small></h5>' + (fx.length ? fx.slice(0, 5).map(function (x) { return '<p class="t3-fx"><span><b>' + esc(fmTiName(x[0], String(x[1]))) + '</b> <s>' + esc(x[2]) + '</s> → <b>' + esc(x[1]) + '</b></span><small>' + esc(x[3]) + '</small></p>'; }).join('') : '<p class="tl-ok2">✓ 바꿀 지침 없이 그대로 맞아요</p>') + '</div>'
      + '<div class="t3-box"><h5>약한 자리 → 영입 <small>이 자리엔 이런 선수가 필요해요</small></h5>' + (weak.length ? weak.map(function (r) { return '<p class="t3-fx"><span><b class="tl-lab">' + esc(r.s.lab) + '</b> ' + esc(roleName(r.r.ip, 1)) + (r.cur ? ' · 지금 ' + esc(Y.lastName(r.cur.pl.name)) + ' ' + Math.round(r.cur.x.f) : ' · 맞는 선수 없음') + '</span><small>필요: ' + esc(rcText(r, top.E.team)) + '</small>' + (C0().recruit ? '<button type="button" class="ghost sm" data-tl3rc="' + top.x.form + '|' + top.x.st + '|' + esc(r.s.id) + '">🧑‍💼 이적시장에서 찾기</button>' : '') + '</p>'; }).join('') : '<p class="tl-ok2">✓ 모든 자리를 지금 선수로 채울 수 있어요</p>') + '</div></div>';
  }

  // ② 원하는 대로: presets, 63 keywords (✓ / ✓✓), what the 비서 understood from words, a style map and four meters
  var PRESETS = [['티키타카', ['possess', 'patient', 'narrow', 'cpress', 'high', 'free', 'lcross']], ['게겐프레싱', ['press', 'cpress', 'tempo', 'direct', 'high', 'pmore', 'tackle']], ['역습 축구', ['mid', 'counter', 'runs', 'direct', 'tempo', 'stand']],
    ['측면 크로스', ['cross', 'width', 'fbatt', 'trad', 'hcross']], ['롱볼 · 세컨드 볼', ['long', 'gk_long', 'tackle', 'hcross', 'simple']], ['수비 후 역습', ['block', 'counter', 'runs', 'wdef', 'stand']],
    ['많이 이긴 전술', ['m_att', 'direct', 'narrow', '!tempo', 'drib', 'regroup', 'holdshape', 'press', 'pmore', 'low', 'cinvite', 'back5', 'lcross']]];
  var MXY = { possess: [-2, 0], patient: [-1, 0], slow: [-1, 0], workin: [-1, 0], gk_short: [-1, 0], tempo: [1, 0], direct: [2, 0], long: [3, 0], gk_long: [1, 0], counter: [2, -1], runs: [1, 0], simple: [1, 0], press: [0, 2], high: [0, 1], pmore: [0, 1], cpress: [0, 1], offside: [0, 1], block: [0, -2], low: [0, -1], hold: [-1, -1], regroup: [0, -1], pless: [0, -1], m_att2: [0, 1], m_cau: [0, -1], fbdef: [0, -1], back5: [0, -1] };
  function kwSel(s) { if (!S.kw) { S.kw = s.cur.my ? s.cur.my.k.slice() : []; S.kwS = s.cur.my && s.cur.my.s ? s.cur.my.s.slice() : []; } S.kwS = (S.kwS || []).filter(function (id) { return S.kw.indexOf(id) >= 0; }); return S.kw; }
  function kwPreview(d, s) {
    var sel = kwSel(s); if (!sel.length) return null; var fm = S.kwF === 'auto' ? null : FORMS[S.kwF] ? S.kwF : s.cur.form;
    return memo(d, 'w2|' + sel.join(',') + '|' + S.kwS.join(',') + '|' + (fm || 'auto') + '|' + s.cur.st, function () { var f = fm || kwForm(d, sel, s.cur.st); var t = compose(sel, f, s.cur.st, 'chip', S.kwS), E = evaluate(d, t); return { t: t, E: E, ti: tiOf(t, E) }; });
  }
  function styleMap(sel, E) {
    var x = 0, y = 0; sel.forEach(function (id) { var m = MXY[id]; if (m) { x += m[0]; y += m[1]; } }); x = clamp(x, -4, 4); y = clamp(y, -4, 4);
    var out = E.rows.filter(function (r) { return r.s.k !== 'GK'; }), fp = avgOf(E.rows.filter(function (r) { return /W|WM|ST/.test(r.s.k); }), ['Pace', 'Acceleration']), pas = avgOf(E.rows.filter(function (r) { return /CB|DM|CM/.test(r.s.k); }), ['Passing', 'FirstTouch', 'Composure']), eng = avgOf(out, ['Stamina', 'WorkRate']);
    var sx = fp != null && pas != null ? clamp((fp - pas) * 1.5, -3.2, 3.2) : 0, sy = eng != null ? clamp((eng - 12) * 1.5, -3, 3) : 0, X = function (v) { return 60 + v * 11; }, Yv = function (v) { return 45 - v * 8.5; };
    return '<svg class="t3-map" viewBox="0 0 120 90" role="img" aria-label="스타일 지도"><rect x="6" y="6" width="108" height="78" rx="6"/><line x1="60" y1="6" x2="60" y2="84"/><line x1="6" y1="45" x2="114" y2="45"/>'
      + '<text x="9" y="48">점유</text><text x="111" y="48" text-anchor="end">직선</text><text x="60" y="13" text-anchor="middle">압박</text><text x="60" y="81" text-anchor="middle">내려앉기</text>'
      + '<circle class="sq" cx="' + X(sx) + '" cy="' + Yv(sy) + '" r="13"/><text class="sqt" x="' + X(sx) + '" y="' + (Yv(sy) + 2) + '" text-anchor="middle">우리 선수</text>'
      + '<circle class="me" cx="' + X(x) + '" cy="' + Yv(y) + '" r="4.2"/><text class="met" x="' + X(x) + '" y="' + (Yv(y) - 6.5) + '" text-anchor="middle">내 선택</text></svg>';
  }
  function way2Html(d, s) {
    var t = s.cur, sel = kwSel(s), strong = S.kwS, P = kwPreview(d, s), st = kwStyle(sel, t.st);
    var chip = function (id) { var k = KWI[id]; if (!k) return ''; var on = sel.indexOf(id) >= 0, two = on && strong.indexOf(id) >= 0; return '<button type="button" data-tlkw="' + id + '" class="' + (two ? 'on s2' : on ? 'on' : '') + '" aria-pressed="' + on + '" title="' + (k.ti2 ? '한 번 더 누르면 ✓✓ 더 강하게' : '') + '">' + (two ? '✓✓ ' : on ? '✓ ' : '') + esc(k.n) + '</button>'; };
    var cols = KW_G.map(function (g) { return '<div class="t3-col"><h5>' + g[1] + '</h5>' + KW_SUB[g[0]].map(function (sb) { return '<div class="t3-sub"><small>' + sb[0] + '</small><div class="t3-chips">' + sb[1].map(chip).join('') + '</div></div>'; }).join('') + '</div>'; }).join('');
    var E2 = P ? P.E : evaluate(d, t), M = P ? metersOf(P.t, P.E, P.ti) : null, sf = P ? styleFit(P.E, P.t.st) : null;
    var heard = S.kwHeard ? '<p class="t3-heard">' + (S.kwHeard.length ? '알아들은 것: ' + S.kwHeard.map(function (id) { return '<em>' + esc(KWI[id].n) + '</em>'; }).join('') : '알아듣지 못했어요. 키워드를 눌러 주세요.') + '</p>' : '';
    var side = '<div class="t3-side"><form class="t3-q"><input type="text" maxlength="160" data-tl3q="1" placeholder="예) 윙어는 안으로, 라인은 높게"><button type="submit" class="ghost sm">넣기</button></form>' + heard
      + styleMap(sel, E2)
      + (M ? meterHtml([['체력 부담', M.load, M.loadW[0], M.loadW[1]], ['뒷공간 위험', M.risk, M.riskW[0], M.riskW[1]], ['공격 숫자', M.att / 8 * 100, 'ok', M.att + '명'], ['궁합', sf, lv(sf), sf != null ? Math.round(sf) : '–']]) : '<p class="tl-hint">키워드를 고르면 체력 부담 · 뒷공간 위험 · 공격 숫자 · 궁합이 바로 나와요.</p>')
      + '<label class="t3-fm"><small>포메이션</small><select data-tlkwf="1"><option value=""' + (!S.kwF ? ' selected' : '') + '>지금 전술 모양 (' + t.form + ')</option><option value="auto"' + (S.kwF === 'auto' ? ' selected' : '') + '>비서가 골라 줘' + (S.kwF === 'auto' && P ? ' (' + P.t.form + ')' : '') + '</option>' + Object.keys(FORMS).map(function (f) { return '<option value="' + f + '"' + (S.kwF === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label>'
      + '<p class="tl-kw-sum">' + (sel.length ? '키워드 <b>' + sel.length + '</b>개' + (strong.length ? ' (✓✓ ' + strong.length + ')' : '') + ' · 바탕 <b>' + STYLES[st].ic + ' ' + esc(STYLES[st].n) + '</b>' + (P ? ' · 만들 모양 <b>' + P.t.form + '</b>' : '') + (P ? ' · 적합도 <b class="' + lv(P.E.team) + '">' + Math.round(P.E.team) + '</b>' : '') : '키워드를 하나 이상 골라 주세요') + (S.kwNote ? '<em>' + esc(S.kwNote) + '</em>' : '') + '</p>'
      + '<div class="t3-acts">' + ((S.kwH || []).length ? '<button type="button" class="ghost sm" data-tl3undo="1">↩ 하나 전으로</button>' : '') + (sel.length ? '<button type="button" class="ghost sm" data-tlkwclr="1">모두 지우기</button>' : '') + '<button type="button" class="primary" data-tlkwgo="1"' + (sel.length ? '' : ' disabled') + '>이대로 만들기</button></div></div>';
    return '<div class="t3-pre"><small>바로 시작</small>' + PRESETS.map(function (p, i) { return '<button type="button" data-tl3pre="' + i + '">' + esc(p[0]) + '</button>'; }).join('') + '<small class="t3-tip">한 번 누르면 ✓ · 한 번 더 ✓✓ 더 강하게 · 같이 못 쓰는 건 저절로 빠져요</small></div>'
      + '<div class="t3-w2"><div class="t3-cols">' + cols + '</div>' + side + '</div>';
  }

  // ③ FMAX × 야고비 (was 상위 전술 따라; jacob 12-06 17:44 KST): instruction usage among the top-50 tested FM27 tactics (FMAX 연구소 27.1.1, aggregated), and the 4-back group's
  // average with vs without each one; the role map; "우리 선수에 맞춰 조절" tones down what our players can't carry
  var FX_ROWS = [['팀', '플레이 성향', '공격형', 98, '+8.8', function (t) { return /공격/.test(t.mind || ''); }, ['혼합', '플레이 성향', '공격형'], [1, 1, 0, -1, -1]],
    ['공 있을 때', '템포', '아주 빠르게', 100, null, function (t, ti) { return tiHas(ti, 'ip', '템포', /아주 빠르/); }, ['팀 지침 › 공 소유 시', '템포', '더욱 높게'], [1, 1, 0, 0, 1]],
    ['공 있을 때', '패스', '더 직선적으로', 84, '+8.2', function (t, ti) { return tiHas(ti, 'ip', '패스 방식', /직선/); }, ['팀 지침 › 공 소유 시', '패스 방식', '더 직선적으로'], [1, 1, 0, 1, -1]],
    ['공 있을 때', '공격 폭', '아주 좁게', 96, '+6.4', function (t, ti) { return tiHas(ti, 'ip', '공격 폭', /좁게/); }, ['팀 지침 › 공 소유 시', '공격 폭', '아주 좁게'], [1, 1, 0, 0, -1]],
    ['공 있을 때', '드리블', '장려', 100, '+9.4', function (t, ti) { return tiHas(ti, 'ip', null, /장려/); }, ['팀 지침 › 공 소유 시', '드리블', '장려'], [1, 0, 0, 0, 0]],
    ['공 있을 때', '중거리 슛', '자제', 100, null, function (t, ti) { return tiHas(ti, 'ip', '중거리 슛', /줄|자제/); }, ['팀 지침 › 공 소유 시', '중거리 슛', '자제'], [1, 1, 0, 0, 0]],
    ['전환', '공 뺏겼을 때', '재정비', 100, '+7.0', function (t, ti) { return tiHas(ti, 'tr', '공 뺏겼을 때', /재정비/); }, ['팀 지침 › 공 미소유 시', '수비 전환', '재정비'], [1, -1, -1, -1, -1]],
    ['전환', '공 뺏었을 때', '진형 유지', 100, '+7.8', function (t, ti) { return tiHas(ti, 'tr', '공 뺏었을 때', /진형 유지/); }, ['팀 지침 › 공 소유 시', '공격 전환', '진형 유지'], [1, -1, 0, -1, -1]],
    ['공 없을 때', '압박 시작선', '높게', 100, null, function (t, ti) { return tiHas(ti, 'oop', '압박 시작선', /높/) || tiHas(ti, 'oop', '수비 형태', /높은 압박/); }, ['팀 지침 › 공 미소유 시', '압박 기준선', '강한 압박'], [1, 1, 0, -1, 1]],
    ['공 없을 때', '압박 강도', '훨씬 더 자주', 96, null, function (t, ti) { return tiHas(ti, 'oop', '압박 강도', /훨씬/); }, ['팀 지침 › 공 미소유 시', '압박 실행', '훨씬 더 자주'], [1, 1, -1, -1, 1]],
    ['공 없을 때', '태클', '강하게 태클하라', 18, null, function (t, ti) { return tiHas(ti, 'oop', '태클', /적극|강하게/); }, ['팀 지침 › 공 미소유 시', '태클', '강하게 태클하라'], [0, 1, 1, -1, 0]],
    ['공 없을 때', '수비 라인', '낮게', 90, '+8.1', function (t, ti) { return tiHas(ti, 'oop', '수비 라인', /낮/); }, ['팀 지침 › 공 미소유 시', '수비 라인', '낮게'], [1, 1, 0, 1, 0]],
    ['공 없을 때', '크로스', '크로스 허용', 100, '+8.9', function (t, ti) { return tiHas(ti, 'oop', '크로스 막기', /허용/); }, ['팀 지침 › 공 미소유 시', '크로스 플레이', '크로스 허용'], [1, 0, -1, 0, 0]],
    ['공 없을 때', '수비할 때', '5백 (DM이 내려감)', 77, '+7.0', function (t) { return isBack5(t); }, ['공 미소유 시', 'DM 역할', '내려오는 수비형 미드 (5백)'], [1, 1, 1, 1, 0]]];
  // meta272-v1: share of the FMAX top 50 using each line on 27.2.0 (182 tactics, read 12-15 from the board's own data). The score column stays the
  // 27.1.1 4-back group's with-vs-without average (27.2 gives no per-value averages yet; metaFM: top tactics moved +0.01 on average).
  var FX272 = { '플레이 성향': 98, '템포': 96, '패스': 98, '공격 폭': 100, '드리블': 100, '중거리 슛': 100, '공 뺏겼을 때': 98, '공 뺏었을 때': 100, '압박 시작선': 100, '압박 강도': 98, '태클': 10, '수비 라인': 90, '크로스': 98, '수비할 때': 96 };
  function fxRows() { if (metaVer() !== '27.2') return FX_ROWS; return FX_ROWS.map(function (r) { var c = r.slice(); if (FX272[r[1]] != null) c[3] = FX272[r[1]]; return c; }); }
  function fxSrc() { return metaVer() === '27.2' ? FX_SRC.replace('FM27 (27.1.1) 테스트 결과', 'FM27 (27.2.0, 점수 칸은 27.1.1) 테스트 결과') : FX_SRC; }
  function fxFrom() { if (metaVer() !== '27.2') return FX_FROM; var f = FX_FROM.slice(); f[0] = ['상위 테스트', 'FMAX 연구소 27.2.0 182개 중 상위 50개 (전술마다 수천 경기)']; return f; }
  // FX_SRC: where the trend numbers come from; swap here if the source set changes (FMAX + other public tests, jacob 12-06).
  var FX_SRC = '<b>자료 협조</b> FMAX 연구소 · 그 밖에 FM-Arena · metaFM · fmscout 실험 · FM코리아 FM27 전술 게시판 인기 글 · 해외 가이드에 공개된 FM27 (27.1.1) 테스트 결과와 후기를 우리 말로 정리했어요 (전술 파일이나 이름은 쓰지 않아요)';   // FMAX permission: jacob 12-06 17:35 KST
  // the 4 kinds of place we learned from (r[7] = 1 추천 · 0 자료 없음/중립 · -1 반대); keep each kind generic so any one site can drop out
  var FX_FROM = [['상위 테스트', 'FMAX 연구소 756개 중 상위 50개 (전술마다 수천 경기)'], ['테스트 사이트', 'FM-Arena · metaFM 순위와 약팀 테스트'], ['지침 실험', 'fmscout 등 한 지침만 바꿔 본 실험'], ['국내 커뮤니티', 'FM코리아 FM27 전술 게시판 추천 많은 글과 후기'], ['해외 가이드', '공개 가이드 · 약팀 가이드 · 저장 전술 통계']];
  function fxDots(r) { var a = r[7] || [], yes = a.filter(function (v) { return v > 0; }).length, no = a.filter(function (v) { return v < 0; }).length;
    var tip = fxFrom().map(function (f, i) { var v = a[i] || 0; return (v > 0 ? '👍 ' : v < 0 ? '👎 ' : '· ') + f[0] + (v > 0 ? ' 추천' : v < 0 ? ' 반대' : ' 자료 없음') + (i === 0 && r[3] != null && v > 0 ? ' (' + r[3] + '%가 씀)' : ''); }).join('\n');
    return '<td class="t3-src" title="' + esc(tip) + '"><i>' + a.map(function (v) { return '<u class="' + (v > 0 ? 'y' : v < 0 ? 'n' : '') + '"></u>'; }).join('') + '</i><b>' + yes + '곳</b>' + (no ? '<em>의견 갈림</em>' : '') + '</td>'; }
  var FX_ROLE = { GK: ['BGK', 85], CB: ['BCB', 97], FB: ['윙백형', 71], WB: ['윙백형', 71], DM: ['DM → CB', 77], CM: ['채널 미드', 43], W: ['IF', 30], WM: ['IF', 30], AM: ['SS', 33], ST: ['CF', 80] };
  // meta272-v1: 27.2.0 4-back group (76 tactics): BPGK 50/76, BPD 100/152, WB(S)+AWB 125/152, DM drops to make 5 in 56/76; other slots show the role only
  var FX_ROLE272 = { GK: ['BGK', 66], CB: ['BCB', 66], FB: ['윙백형', 82], WB: ['윙백형', 82], DM: ['DM → CB', 74], CM: ['채널 미드', null], W: ['IF', null], WM: ['IF', null], AM: ['SS', null], ST: ['CF', null] };
  // tl-easy-v1: the role map speaks FM27's Korean role names (from the same SC_ROLES table the pitch uses), the short form stays in the tooltip
  function fxRoleKo(ab) { if (ab === '윙백형') return '윙백'; if (/DM\s*→\s*CB/.test(ab)) return '수비 땐 센터백'; if (ab === 'DM') return '수비형 미드필더'; var FIX = { BCB: '볼 플레잉 센터백', BGK: '볼 플레잉 골키퍼', IF: '인사이드 포워드', CF: '센터 포워드' }; if (FIX[ab]) return FIX[ab]; var k = Object.keys(Y.SC_ROLES || {}).filter(function (x) { return roleAb(x) === ab; })[0]; return k ? roleName(k, 1) : ab; }
  function fxForm(s) { return FORMS[S.fxF] ? S.fxF : s.cur.fx ? s.cur.form : /^4/.test(s.cur.form) ? s.cur.form : '4-3-3'; }
  // tl-lvl-v1 (jacob 12-07 '수준 맞춤 다이얼'): top tests run on strong squads; a weaker side keeps the principles but steps the risk down.
  // 5 sources (SOURCES-1207): low block as a default hurts even weak teams → the dial stops at 중간 블록; '훨씬 더 자주' too much for 4/5
  var FX_LV = { top: ['상위권', '공격형 그대로'], mid: ['중위권', '한 단계 낮춤'], low: ['하위권', '두 단계 낮춤'] };
  function fxLvAuto(d) {
    var T = (d.table || []).filter(function (r) { return r && r.pos && r.points != null; }), me = T.filter(function (r) { return r.mine; })[0];
    if (!me || T.length < 6 || (+me.played || 0) < 4) return { k: 'mid', why: '시즌 초라 중위권으로 봤어요 (4경기부터 순위로 골라요)' };
    var q = (me.pos - 1) / Math.max(1, T.length - 1), k = q <= 0.3 ? 'top' : q >= 0.7 ? 'low' : 'mid';
    return { k: k, why: '리그 ' + me.pos + '위 / ' + T.length + '팀' };
  }
  function fxLvKey(d) { return Y.careerKey(d, 'tl3lvl'); }
  function fxLvGet(d) { var v = ''; try { v = localStorage.getItem(fxLvKey(d)) || ''; } catch (e) { } return FX_LV[v] ? v : 'auto'; }
  function fxLv(d) { var m = fxLvGet(d), A = fxLvAuto(d); return m === 'auto' ? { k: A.k, auto: 1, why: A.why } : { k: m, auto: 0, why: '직접 골랐어요 · 자동이면 ' + FX_LV[A.k][0] + ' (' + A.why + ')' }; }
  function fxBuild(d, form, adj) {
    var LV = fxLv(d).k;
    return memo(d, 'fx|' + form + '|' + (adj ? 1 : 0) + '|' + LV, function () {
      var t = newTactic(form, 'meta', '많이 이긴 전술 · ' + form), E = evaluate(d, t), ti = {}, ch = [];
      ['ip', 'tr', 'oop'].forEach(function (g) { ti[g] = STYLES.meta.ti[g].map(function (x) { return [x[0], x[1]]; }); }); t.mind = '공격적';
      if (adj) {
        var set = function (g, n, v, why) { var r = ti[g].filter(function (x) { return x[0] === n; })[0]; if (!r || r[1] === v) return; ch.push({ n: n, from: r[1], to: v || '빼기', why: why }); if (v == null) ti[g] = ti[g].filter(function (x) { return x !== r; }); else { r[1] = v; r[3] = why; } };
        var out = E.rows.filter(function (r) { return r.s.k !== 'GK'; }), pas = avgOf(E.rows.filter(function (r) { return /CB|DM|CM/.test(r.s.k); }), ['Passing', 'FirstTouch']), eng = avgOf(out, ['Stamina', 'WorkRate']), drb = avgOf(E.rows.filter(function (r) { return /W|WM|AM|ST/.test(r.s.k); }), ['Dribbling']);
        if (pas != null && pas < 13) set('ip', '템포', '빠르게', '패스 · 퍼스트 터치 평균 ' + pas.toFixed(1) + ' · 아주 빠르면 공을 자주 잃어요');
        if (eng != null && eng < 13.5) set('oop', '압박 강도', '더 자주', '체력 · 활동량 평균 ' + eng.toFixed(1) + ' · 훨씬 더 자주는 70분에 지쳐요');
        if (drb != null && drb < 13) set('ip', '최종 3분의1', null, '공격진 드리블 평균 ' + drb.toFixed(1) + ' · 드리블 장려는 빼요');
        if (LV !== 'top') {   // the level steps (tagged lv so the dial lists them on their own)
          var n0 = ch.length; t.mind = LV === 'low' ? '일반형' : '지배형';
          ch.push({ n: '플레이 성향', from: '공격형', to: t.mind, why: LV === 'low' ? '두 단계 낮춤 · 우승 후기·가이드는 약팀에 일반형 (상위 테스트만 공격형 · 갈림)' : '한 단계 낮춤 · 공격형은 강한 선수단으로 시험한 값이에요', lv: 1 });
          if (!ch.some(function (c) { return c.n === '압박 강도'; })) set('oop', '압박 강도', '더 자주', '5곳 중 4곳: 훨씬 더 자주는 약한 선수단엔 세요');
          if (LV === 'low') {
            set('tr', '공격 전환', '역습', '5곳 중 3곳: 약팀은 뺏으면 바로 앞으로 (상위 테스트만 진형 유지 · 갈림)');
            set('oop', '태클', '보통', '강하게는 카드·뒷공간 위험 · 이길 때만 (갈림)');
            set('ip', '공격 폭', '좁게', '아주 좁게는 측면이 빈약한 팀엔 막혀요');
            set('tr', '골키퍼', '섞어서', '짧게만 하면 약팀은 앞에서 뺏겨요');
          }
          for (var i = n0; i < ch.length; i++) ch[i].lv = 1;
        }
        E.rows.forEach(function (r) { if (r.s.k !== 'FB' || !r.cur) return; var p = avgOf([r], ['Pace', 'Acceleration']); if (p != null && p < 12) { t.roles[r.s.id] = { ip: 'n_ifb', oop: 'n_fb' }; ch.push({ n: r.s.lab + ' 역할', from: roleName('n_wbip', 1), to: roleName('n_ifb', 1), why: Y.lastName(r.cur.pl.name) + ' 속도 ' + p.toFixed(1) + ' · 올라가면 뒤가 비어요' }); } });
      }
      fixRoles(t); t.ti = ti; t.fx = { adj: adj ? 1 : 0, lv: adj ? LV : 'top' }; if (adj && LV !== 'top') t.name += ' · ' + FX_LV[LV][0]; if (adj && ch.some(function (c) { return !c.lv; })) t.name += ' · 우리 선수 맞춤';
      var E2 = evaluate(d, t); return { t: t, E: E2, ch: ch };
    });
  }
  function way3Html(d, s, ti) {
    var t = s.cur, form = fxForm(s), adj = S.fxAdj !== false, F = fxBuild(d, form, adj), g0 = '', n = 0;
    var rows = fxRows().map(function (r, i) { var ok = !!r[5](t, ti); if (ok) n++; var h = r[0] !== g0 ? '<tr class="t3-g"><th colspan="4">' + r[0] + '</th></tr>' : ''; g0 = r[0];
      return h + '<tr><td><b>' + esc(r[1]) + '</b> ' + esc(r[2]) + '</td>' + fxDots(r) + '<td class="t3-ef">' + (r[4] ? r[4] + '점' : '–') + '</td><td class="' + (ok ? 'ok' : 'no') + '">' + (ok ? '✓' : '✗') + '</td></tr>'; }).join('');
    var miss = FX_ROWS.filter(function (r) { return !r[5](t, ti); });
    var nDM = 0, pit = '<div class="t3-rmap">' + slotsOf(form).map(function (sl) { var R = (metaVer() === '27.2' ? FX_ROLE272 : FX_ROLE)[sl.k] || ['', null]; if (sl.k === 'DM' && nDM++) R = ['DM', metaVer() === '27.2' ? null : 88]; return '<span style="left:' + sl.x + '%;top:' + sl.y + '%" title="' + esc(R[0]) + '"><b>' + esc(fxRoleKo(R[0])) + '</b>' + (R[1] != null ? '<small>' + R[1] + '%</small>' : '') + '</span>'; }).join('') + '</div>';
    var on = t.fx && t.form === form && !!t.fx.adj === adj && (!adj || (t.fx.lv || 'top') === (F.t.fx.lv || 'top'));
    var L = fxLv(d), lm = fxLvGet(d), lvCh = F.ch.filter(function (c) { return c.lv; }), plCh = F.ch.filter(function (c) { return !c.lv; });
    var chP = function (c) { return '<p class="t3-fx"><span><b>' + esc(c.n) + '</b> <s>' + esc(c.from) + '</s> → <b>' + esc(c.to) + '</b></span><small>' + esc(c.why) + '</small></p>'; };
    var dial = '<div class="t3-lv"><div class="t3-lvh"><b>우리 수준 맞춤</b><small>상위 전술은 강한 선수단으로 시험한 결과예요. 원리는 그대로, 위험만 우리 수준에 맞춰요</small></div><div class="t3-seg" role="group">'
      + ['auto', 'top', 'mid', 'low'].map(function (k) { return '<button type="button" data-tl3lv="' + k + '" class="' + (lm === k ? 'on' : '') + '"' + (adj ? '' : ' disabled') + '>' + (k === 'auto' ? '자동 · ' + FX_LV[fxLvAuto(d).k][0] : FX_LV[k][0]) + '<small>' + (k === 'auto' ? '순위로' : FX_LV[k][1]) + '</small></button>'; }).join('') + '</div>'
      + (adj ? '<p class="tl-hint">' + (L.auto ? '자동으로 골랐어요: ' : '') + esc(L.why) + '</p>' + (lvCh.length ? '<div class="t3-lvc">' + lvCh.map(chP).join('') + '</div>' : '<p class="tl-ok2">✓ 상위 테스트 값 그대로예요</p>') + (L.k !== 'top' ? '<p class="tl-hint">그대로 두는 것: 공 없을 때 5백 · 수비 라인 낮게 · 재정비 · 중거리 자제. 낮은 블록은 기본값으로 안 써요 (약팀도 내려앉으면 손해 · 경기 중 \'지킬 때\'만).</p>' : '') : '<p class="tl-hint">우리 선수에 맞춰 조절을 켜면 수준도 맞춰요.</p>') + '</div>';
    return '<div class="t3-w3"><div class="t3-box"><h5>여러 곳에서 통한 지침 <small>지금 내 전술 ' + n + ' / ' + FX_ROWS.length + ' 맞음</small></h5><table class="t3-fxt"><thead><tr><th>지침</th><th title="FMAX 상위 전술 · 테스트 사이트 · 지침 실험 · 커뮤니티 팁, 다섯 곳 중 몇 곳이 추천했는지 (마우스를 올리면 어디인지)">추천한 곳 (5곳 중)</th><th title="4백 전술 중 이 지침을 쓴 쪽이 안 쓴 쪽보다 테스트에서 평균 몇 점 높았는지 (FMAX 27.1.1 자료)">테스트 점수</th><th>지금</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + (miss.length ? '<div class="t3-diff"><button type="button" class="ghost sm" data-tl3diff="1">📋 바뀐 줄만 옮기는 법 (' + miss.length + '줄)</button>' + (S.fxDiff ? '<ol>' + miss.map(function (r) { return '<li>' + esc(r[6][0]) + ' › <b>' + esc(r[6][1]) + '</b>: ' + esc(r[6][2]) + '</li>'; }).join('') + '</ol><p class="tl-hint">FM 전술 화면에서 이 줄만 손으로 바꾸면 돼요. 야고비는 FM을 바꾸지 않아요.</p>' : '') + '</div>' : '<p class="tl-ok2">✓ 많이 쓰는 지침을 모두 쓰고 있어요</p>') + '</div>'
      + '<div class="t3-box"><h5>자리별로 많이 쓰는 역할 <small>테스트 상위 4백 전술 · 공 있을 때' + (/^4/.test(t.form) ? '' : ' · 지금 전술(' + esc(t.form) + ')은 3백·5백이라 참고만 하세요 (테스트 자료가 4백 위주예요)') + '</small><select data-tl3f="1">' + Object.keys(FORMS).map(function (f) { return '<option value="' + f + '"' + (f === form ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></h5>' + pit
      + '<label class="t3-tog"><input type="checkbox" data-tl3adj="1"' + (adj ? ' checked' : '') + '> 우리 선수에 맞춰 조절</label></div></div>'
      + '<div class="t3-box t3-tune"><div class="t3-tg">' + dial   // tl-tune-v1 (PC 12-07 stage 24: dial in the right column left ~350 px empty beside the table): dial + 우리 선수 맞춤 get their own full-width row
      + (adj ? '<div class="t3-pl"><b>우리 선수 맞춤</b>' + (plCh.length ? '<div class="t3-lvc">' + plCh.map(chP).join('') + '</div>' : '<p class="tl-ok2">✓ 우리 선수로 그대로 따라 할 수 있어요</p>') + '</div>' : '<p class="tl-hint">상위 전술 그대로예요. 선수들이 못 버티는 줄도 그대로 들어가요.</p>') + '</div>'
      + (s.use && s.use.form && s.use.form !== form ? '<p class="tl-lgw">⚠️ FM에서 쓰는 모양은 <b>' + esc(s.use.form) + '</b>이에요. 바꾸면 적응이 처음부터예요. 같은 모양으로 만들려면 위에서 ' + esc(s.use.form) + '를 고르세요.</p>' : '')
      + '<div class="t3-acts"><span class="t3-fit">만들 모양 <b>' + esc(form) + '</b> · 적합도 <b class="' + lv(F.E.team) + '">' + Math.round(F.E.team) + '</b></span><button type="button" class="' + (on ? 'ghost' : 'primary') + '" data-tl3fx="1"' + (on ? ' disabled' : '') + '>' + (on ? '✓ 지금 전술' : '이걸로 만들기') + '</button></div></div>'
      + '<p class="t3-cav">' + fxSrc() + '. 다섯 곳: ' + fxFrom().map(function (f) { return f[0]; }).join(' · ') + '. <b>의견 갈림</b> = 어딘가는 반대해요. 우리 선수에 맞춰 고르세요. 점수만 보고 뽑은 순위의 이상한 모양은 빼고 원리만 가져왔고, 효과는 보장이 아니라 평균이에요.</p>';
  }
  function wayPanel(d, s, ti) {
    var w = wayGet(), body = '';
    try { body = w === 1 ? way2Html(d, s) : w === 2 ? way3Html(d, s, ti) : way1Html(d, s); } catch (e) { Y.diag && Y.diag('tactic.way' + w, e); body = '<p class="empty">이 방식을 그리지 못했어요.</p>'; }
    return '<div class="card t3-pan t3-p' + w + '">' + body + '</div>';
  }
  // ⚖️ 세 방식 비교: ① 1위 · ② 내 키워드 · ③ 상위 전술 — a row jumps to its tab
  function cmp3Html(d, s) {
    var R = [], top = w1Top(d)[0], P = kwPreview(d, s), F = fxBuild(d, fxForm(s), S.fxAdj !== false);
    R.push([0, top ? top.t : null, top ? top.E : null]); R.push([1, P ? P.t : null, P ? P.E : null]); R.push([2, F.t, F.E]);
    var cur = s.cur, same = function (t) { return t && cur.form === t.form && cur.st === t.st && !!cur.my === !!t.my && !!cur.fx === !!t.fx && (!t.my || String(cur.my.k) === String(t.my.k)); };
    // tl-cmp-v2 (버밍엄 라이브 7/15: the table and the tabs looked like they disagreed): each row is what that way WOULD make;
    // the tactic in use (= the big pitch) gets its own first row so the two are never mixed up
    var Ec = evaluate(d, cur), tic = tiOf(cur, Ec), tvc = function (g, n) { var r = (tic[g] || []).filter(function (y) { return y[0] === n; })[0]; return r ? String(r[1]).split(' · ')[0] : '–'; };
    var nowRow = '<tr class="t3-cur"><td>📌 지금 야고비 계획</td><td>' + cur.form + '</td><td><b class="' + lv(Ec.team) + '">' + Math.round(Ec.team) + '</b></td><td>' + (isBack5(cur) ? '5백' : /^3/.test(cur.form) ? '3백' : '4백') + '</td><td>' + esc(tvc('ip', '템포')) + ' · ' + esc(tvc('oop', '수비 라인')) + '</td></tr>';
    return '<div class="card t3-cmp"><h3>⚖️ 세 방식 비교<small>각 방식으로 새로 만들면 · 줄을 누르면 그 방식으로 가요</small></h3><table><thead><tr><th>방식</th><th>모양</th><th>적합도</th><th>수비 때</th><th>템포 · 라인</th></tr></thead><tbody>' + nowRow + R.map(function (x) {
      var t = x[1], E = x[2], ti = t ? tiOf(t, E) : null, tv = function (g, n) { var r = ti && (ti[g] || []).filter(function (y) { return y[0] === n; })[0]; return r ? String(r[1]).split(' · ')[0] : '–'; };
      return '<tr data-tl3way="' + x[0] + '" class="' + (wayGet() === x[0] ? 'sel' : '') + (same(t) ? ' now' : '') + '"><td>' + WAYS[x[0]][1] + ' ' + WAYS[x[0]][0] + '</td>' + (t ? '<td>' + t.form + (same(t) ? ' <i class="tl-xi">지금</i>' : '') + '</td><td><b class="' + lv(E.team) + '">' + Math.round(E.team) + '</b></td><td>' + (isBack5(t) ? '5백' : /^3/.test(t.form) ? '3백' : '4백') + '</td><td>' + esc(tv('ip', '템포')) + ' · ' + esc(tv('oop', '수비 라인')) + '</td>' : '<td colspan="4" class="t3-na">키워드를 고르면 보여요</td>') + '</tr>';
    }).join('') + '</tbody></table></div>';
  }
  // the 비서's quick answers (no AI needed); a tactic she offers goes in with one tap (s.offer), and stays a suggestion until then
  function offerBtn(s, t) { s.offer = { id: Date.now().toString(36), t: t }; return ' <button type="button" class="t3-offer" data-tloffer="' + s.offer.id + '">✓ 전술에 넣기</button>'; }
  function talkQuick(d, s, q) {
    var t = s.cur, E = evaluate(d, t), say1 = function (h) { s.chat.push({ w: 'co', t: h }); };
    if (/약점/.test(q)) {
      var top = w1Top(d)[0], c = heatChips(heatOf(top ? top.E : E));
      say1('숫자로 보면 우리 약점은 ' + (c.lo.length ? c.lo.map(function (x) { return '<b>' + esc(x.t) + '</b> ' + x.v.toFixed(1); }).join(' · ') : '크게 없어요') + (c.hi.length ? '이고, 강점은 ' + c.hi.map(function (x) { return '<b>' + esc(x.t) + '</b> ' + x.v.toFixed(1); }).join(' · ') : '') + '예요. ' + (E.weak.length ? '지금 전술에선 ' + E.weak.slice(0, 3).map(function (r) { return r.s.lab + (r.cur ? ' ' + esc(Y.lastName(r.cur.pl.name)) + ' ' + Math.round(r.cur.x.f) : ''); }).join(' · ') + ' 자리가 약해요.' : '지금 전술엔 약한 자리가 없어요.') + ' 위 <b>① 비서 추천</b>에 약점을 피한 조합이 있어요.');
      return true;
    }
    if (/다음\s*상대|상대\s*맞춤/.test(q)) {
      var O = oppPlan(d);
      if (!O) say1('다음 경기 정보를 아직 못 받았어요. 조금 뒤에 다시 물어봐 주세요.');
      else if (O.none) say1(esc(O.g.opp) + '전은 ' + (O.g.friendly ? '친선 경기라 맞춤 분석은 쉬어요. 새 전술을 시험해 보기 좋아요.' : '상대 순위 정보가 아직 없어요.'));
      else if (!O.st) say1(O.row.pos + '위 ' + esc((Y.jos || function (w, x) { return w + x; })(O.g.opp, '과', '와')) + '는 비슷한 수준이에요. 지금 전술 그대로 가도 돼요.' + (O.tw.length ? ' 바꾼다면 ' + O.tw.slice(0, 2).map(function (x) { return '<b>' + esc(x[0] + ' ' + x[1]) + '</b>'; }).join(', ') + ' 정도예요.' : ''));
      else say1(esc(O.g.opp) + '전엔 <b>' + O.form + ' ' + STYLES[O.st].n + '</b>을 추천해요. ' + esc(O.why.join(' · ')) + '.' + offerBtn(s, newTactic(O.form, O.st, O.g.opp + '전 ' + O.form + ' ' + STYLES[O.st].n)));
      return true;
    }
    if (/체력/.test(q) && /아끼|버전|부담|덜/.test(q)) {
      var c2 = JSON.parse(JSON.stringify(t)), ti = tiOf(c2, E), chg = [], put = function (g, n, rx, v) { var r = (ti[g] || []).filter(function (x) { return x[0] === n; })[0]; if (r && rx.test(String(r[1]))) { chg.push(n + ' ' + String(r[1]).split(' · ')[0] + ' → ' + v); r[1] = v; r[2] = null; r[3] = null; } };
      put('oop', '압박 강도', /자주/, '보통'); put('ip', '템포', /빠르/, '보통'); put('oop', '압박 시작선', /높/, '보통'); put('tr', '공 뺏겼을 때', /역압박/, '재정비');
      if (!chg.length) { say1('지금 전술은 이미 체력 부담이 크지 않아요. 60분쯤 지친 선수만 바꿔 주면 돼요.'); return true; }
      c2.ti = ti; c2.own = 1; c2.name = String(c2.name).replace(/ · 체력 아끼기$/, '') + ' · 체력 아끼기';
      say1('체력 아끼는 버전이에요. ' + chg.map(function (x) { return '<b>' + esc(x) + '</b>'; }).join(' · ') + '. 빡빡한 일정이나 원정 연전에 좋아요.' + offerBtn(s, c2)); return true;
    }
    if (/플랜|지고\s*있/.test(q)) { var p = planOf(t, 'C'); say1('지고 있을 때는 <b>' + esc(p.name) + '</b>로 가요. ' + esc(p.when) + ' · 교체 ' + esc(p.sub) + '.' + offerBtn(s, p)); return true; }
    if (/FM에\s*옮기|옮기는\s*법/.test(q)) { S.guide = true; say1('위에 <b>📋 FM에 옮기는 법</b>을 열어 뒀어요. FM 전술 화면 순서대로 한 줄씩 체크하면 돼요. 야고비는 FM을 직접 바꾸지 않아요.'); return true; }
    return false;
  }
  var TGROUPS = [['선수', ['xi', 'roles', 'type', 'youth']], ['경기 준비', ['book', 'subs', 'set']], ['기록 · 분석', ['proof', 'meta']]];
  var TABS = [['xi', '👥 자리별 선수 · 개인 지침'], ['subs', '🔁 교체 플랜'], ['type', '🧩 필요한 선수 유형'], ['book', '📒 라인업 북'], ['set', '🎯 세트피스'], ['proof', '🔬 실전 검증'], ['youth', '🌱 유스 성장 경로'], ['roles', '🎭 선수별 역할 추천'], ['meta', '🔥 FM 메타']];
  // tl-guide-v2 (PC 12-05: moving the 3-4-3 into FM meant opening a pop-up per man, 11 × 2, in a different order from Yagobi's list, and
  // after an interruption there was no telling how far it got): the guide follows FM's own screens — 혼합 (formation · 플레이 성향) →
  // 공 소유 시 (11 roles) → 공 미소유 시 (11 roles) → 팀 지침 → 개인 지침 — with a tick per step that stays until the tactic changes.
  // A CM-slot role also names its DM twin, since FM moves some 'CM' spots to the DM line (스크리닝 중앙 MF → 스크리닝 수비형 MF).
  var DM_TWIN = { n_cm: 'n_dm', n_scm: 'n_sdm', n_pcm: 'n_pdm', n_cmip: 'n_dmip', n_wccm: 'n_wcdm' };
  var DM_LINE = { n_dm: 1, n_sdm: 1, n_pdm: 1, n_dmip: 1, n_wcdm: 1, n_ddm: 1, n_hb: 1 };
  var FM_KO = { n_twg: '추적형 와이드 미드필더', n_nngk: '안정형 골키퍼', n_nncb: '안정형 센터백', n_pcm: '압박형 중앙 미드필더' };   // fm-ko-v2 (버밍엄 PC 12-06)
  // fm-ti-v1 (버밍엄 PC 12-06, FMAX 4-3-3을 FM27로 옮기며): the guide speaks FM27's own team-instruction cards. Two of ours are one FM control
  // (수비 형태 + 압박 기준선 = 압박 기준선), 전환 rows live in 공 소유 시 (공격 전환 · 골키퍼 배급) and 공 미소유 시 (수비 전환), tempo uses FM's steps,
  // and pieces FM27 has no card for (바이라인에서) are left out.
  var FM_TI_NM = { '압박 기준선': '압박 기준선', '압박 강도': '압박 실행', '빌드업': '빌드업 전술', '크로스': '크로스 스타일', '크로스 막기': '크로스 플레이', '창조성': '창조성', '공격 전환': '공격 전환', '수비 전환': '수비 전환', '골키퍼': '골키퍼 배급' };
  // fm-ti-v2 (버밍엄 셰필드전 8/15: the lab said '오버래핑 양쪽 측면' and FM27 has no card by that name): more of our rows in FM27's names,
  // the last-third row by what it asks, and a row FM27 has no card for says so instead of sending the user to look for it.
  FM_TI_NM['오버래핑'] = '공격 가담'; FM_TI_NM['시간 끌기'] = '시간 보내기'; FM_TI_NM['골키퍼 짧은 볼 배급'] = '골키퍼 짧은 볼 배급';
  var FM27_TI = /^(패스 방식|템포|공격 폭|공격 전환|창조성|시간 보내기|세트피스 유도|침착성|중거리 슛|크로스 스타일|드리블|공격 가담|전진|패스 스타일|빌드업 전술|골키퍼 배급|압박 기준선|수비 라인|수비 라인 행동|압박 실행|수비 전환|태클|골키퍼 짧은 볼 배급|압박 트랩|크로스 플레이)$/;
  function fmTiName(n, v) { if (n === '최종 3분의1') return /드리블/.test(v) ? '드리블' : /침착/.test(v) ? '침착성' : n; return FM_TI_NM[n] || n; }
  // tl-fmv-v1 (버밍엄 라이브 블랙번 7/15): our words whose FM27 card value reads differently, and FM's off value per card
  var FM_TI_V = { '중거리 슛': { '줄이기': '자제' }, '태클': { '적극적으로': '강하게 태클하라' }, '수비 전환': { '복귀': '재정비' }, '창조성': { '단순하게': '전술대로 플레이' }, '패스 방식': { '약간 직선적으로': '더 다이렉트하게' } };
  var FM_TI_DEF = { '공격 가담': '균형', '창조성': '균형', '빌드업 전술': '균형' };
  var FM_TEMPO = [[/아주 빠르|매우 빠르/, '더욱 높게'], [/빠르/, '높게'], [/아주 느리|매우 느리/, '더욱 낮게'], [/느리/, '낮게']];
  function fmTiRows(ti) {
    var ip = (ti.ip || []).slice(), tr = ti.tr || [], oop = (ti.oop || []).slice(), out = { ip: [], oop: [] };
    var cv = function (x) { var n = x[0], v = String(x[1] || ''); v = v.split(/\s*·\s*/).filter(function (p) { return !/바이라인/.test(p); }).join(' · '); if (!v) return null;
      if (n === '템포') { for (var i = 0; i < FM_TEMPO.length; i++) if (FM_TEMPO[i][0].test(v)) { v = FM_TEMPO[i][1] + ' (' + v + ')'; break; } }
      if (n === '빌드업' && /^직선적으로$/.test(v)) v = '압박 회피 (직선적으로)';   // FM27 card name (PC 12-06)
      var fn = fmTiName(n, v), fv = (FM_TI_V[fn] || {})[v]; if (fv) v = v + ' (FM: ' + fv + ')'; return [fn, FM27_TI.test(fn) ? v : v + ' (FM27엔 이 이름 카드가 없어요 · 건너뛰어도 돼요)']; };
    tr.forEach(function (x) { (/뺏겼|수비\s*전환/.test(x[0]) ? oop : ip).push(x); });   /* tl-tr-side-v1 (던디 3/12: '수비 전환 → 재정비' and '수비 전환 → 끄기' together): since fmnV the card is named 수비 전환, not 공 뺏겼을 때 */
    var shape = oop.filter(function (x) { return x[0] === '수비 형태'; })[0], line = oop.filter(function (x) { return x[0] === '압박 기준선'; })[0];
    if (shape || line) { var tx = (shape ? shape[1] : '') + ' ' + (line ? line[1] : ''), v = /높은 압박|강한 압박|전방 압박|높게|아주 높/.test(String(shape ? shape[1] : '')) || (!/블록/.test(String(shape ? shape[1] : '')) && /높/.test(String(line ? line[1] : ''))) ? '강한 압박' : /낮은 블록|낮게|내려/.test(tx) ? '낮은 블록' : '중간 블록';
      oop = oop.filter(function (x) { return x !== shape && x !== line; }); oop.unshift(['압박 기준선', v + (shape && line ? ' (수비 형태 ' + shape[1] + ' · 압박 기준선 ' + line[1] + ')' : '')]); }
    ip.forEach(function (x) { var y = cv(x); if (y) out.ip.push(y); }); oop.forEach(function (x) { var y = x[0] === '압박 기준선' ? x : cv(x); if (y) out.oop.push(y); });
    return out;
  }   // FM's own Korean names where they differ (seen on the PC); more as they are checked
  function fmRole(k) { var n = roleName(k, 1), f = FM_KO[k]; return f && f !== n ? n + ' (FM: ' + f + ')' : n; }
  function fmRoleTwin(k) { var w = DM_TWIN[k]; return w && Y.SC_ROLES[w] ? ' · DM 줄이면 ' + roleName(w, 1) : ''; }
  // ── tl-lib-v1 원터치 (jacob 12-06 "야고비 저장하면 자동으로 텍틱 폴더에 / 유저는 게임에서 전술 불러오기", picked "만들기 시작" 17:17 KST):
  // FM's tactic files are encrypted, so 야고비 never makes one. A library of files made BY FM (PC, by hand, from the presets below) ships in
  // mod-taclib.js (lazy: { files: { id: { name, sig, b64 } } }); ⚡ picks the same-formation file with the fewest different lines and asks
  // Yagobi.exe to copy it into 문서\Sports Interactive\Football Manager 27\tactics ('tac:fmf:'). Nothing is sent to FM: the user loads it
  // with FM's own 불러오기, then changes the few lines 야고비 lists. PC library test 12-06: 10/10 files load clean, other save too.
  var LIB = [['4231m', '4-2-3-1', 'meta'], ['433m', '4-3-3', 'meta'], ['442m', '4-4-2', 'meta'], ['4141m', '4-1-4-1', 'meta'], ['4411m', '4-4-1-1', 'meta'], ['4222m', '4-2-2-2', 'meta'],
    ['4312m', '4-3-1-2', 'meta'], ['343m', '3-4-3', 'meta'], ['352m', '3-5-2', 'meta'], ['532m', '5-3-2', 'meta'], ['541m', '5-4-1', 'meta'],
    ['4231p', '4-2-3-1', 'press'], ['433p', '4-3-3', 'press'], ['442p', '4-4-2', 'press'], ['4222p', '4-2-2-2', 'press'], ['343p', '3-4-3', 'press'],
    ['4231o', '4-2-3-1', 'possess'], ['433o', '4-3-3', 'possess'], ['4141o', '4-1-4-1', 'possess'], ['4312o', '4-3-1-2', 'possess'], ['352o', '3-5-2', 'possess'],
    ['4231c', '4-2-3-1', 'counter'], ['442c', '4-4-2', 'counter'], ['4411c', '4-4-1-1', 'counter'], ['343c', '3-4-3', 'counter'], ['532c', '5-3-2', 'counter'],
    ['541b', '5-4-1', 'block'], ['4411b', '4-4-1-1', 'block'], ['532b', '5-3-2', 'block'], ['442w', '4-4-2', 'wide'], ['4231d', '4-2-3-1', 'direct']];
  // fm-mind-v1 (블랙번 7/17: the lab said '사고방식 → 조심스럽게'; FM27 calls it 플레이 성향 and the step 신중형, so the match ran on 공격형):
  // every mentality the lab shows is said in FM27's seven steps (극단적 수비형 · 수비형 · 신중형 · 일반형 · 지배형 · 공격형 · 극단적 공격형).
  // Stored tactics and the FM-made file signatures keep their old words; they are translated where shown and compared.
  function fmMind(v) { return String(v == null ? '' : v).replace(/극단적\s*공격(형|적(으로)?)?|매우\s*공격적(으로)?/g, '\u0001').replace(/극단적\s*수비(형|적(으로)?)?|매우\s*수비적(으로)?/g, '\u0002')
    .replace(/조심스럽게|조심스러운|신중(하게)?(?!형)/g, '신중형').replace(/균형(형)?/g, '일반형').replace(/긍정적(으로)?|지원형/g, '지배형').replace(/공격적(으로)?/g, '공격형').replace(/수비적(으로)?/g, '수비형')
    .replace(/\u0001/g, '극단적 공격형').replace(/\u0002/g, '극단적 수비형'); }
  function libName(e) { return '야고비 ' + e[1] + ' ' + STYLES[e[2]].n; }
  function libTac(e) { var B = STYLES[e[2]].ti, cp = function (L) { return L.map(function (x) { return x.slice(0, 2); }); }, t = newTactic(e[1], e[2], libName(e)); t.ti = { ip: cp(B.ip), tr: cp(B.tr), oop: cp(B.oop) }; t.mind = STYLES[e[2]].mind; t.lib = e[0]; return t; }
  // what a file holds, in the words the diff compares (team instructions as FM names them; players are never in a file)
  function libSig(t, ti) { var FT = fmTiRows(ti), o = { f: t.form, m: t.mind || STYLES[t.st].mind, r: {}, ti: {} }; slotsOf(t.form).forEach(function (s) { var r = t.roles[s.id]; o.r[s.id] = [r.ip, r.oop]; }); ['ip', 'oop'].forEach(function (g) { FT[g].forEach(function (x) { o.ti[g + '|' + x[0]] = String(x[1]); }); }); return o; }
  function libDiff(t, E, ti, sg) {
    // compare without the notes in brackets ("공격적 (약한 팀…)" = "공격적"); cards FM27 doesn't have can't be in a file, so they never count
    var me = libSig(t, ti), L = [], nm = function (r) { return r.cur ? ' ' + Y.lastName(r.cur.pl.name) : ''; }, bare = function (v) { var b = String(v == null ? '' : v).replace(/\s*\([^)]*\)/g, '').trim(); return b; }, none = function (v) { return /건너뛰어도/.test(String(v || '')); };
    if (fmMind(bare(me.m)) !== fmMind(bare(sg.m))) L.push({ h: '혼합', t: '⚠️ 플레이 성향 → ' + fmMind(bare(me.m)) + ' (혼합 탭 맨 위 · 결과에 크게 영향)' });
    // sg.no[slot] = a role FM27 doesn't offer in that preset slot (the file holds the nearest one): asking for it would be a dead end
    var cant = function (id, i, v) { var n = sg.no && sg.no[id]; return !!(n && n[i] === v); };
    // tl-dm-v1: a CM spot the file's FM shape puts on the DM line (its roles there are DM ones) has no 중앙 미드필더 in FM's list → name the DM twin too
    var onDM = function (r) { var b = sg.r[r.s.id] || []; return r.s.k === 'CM' && (DM_LINE[b[0]] || DM_LINE[b[1]]); };
    var rl = function (r, k) { var w = onDM(r) && DM_TWIN[k]; return w && Y.SC_ROLES[w] ? roleName(k, 1) + ' (FM: ' + roleName(w, 1) + ')' : fmRole(k); };
    E.rows.forEach(function (r) { var a = me.r[r.s.id], b = sg.r[r.s.id] || []; if (a[0] !== b[0] && !cant(r.s.id, 0, a[0])) L.push({ h: '공 소유 시', t: r.s.lab + nm(r) + ' → ' + rl(r, a[0]) }); });
    E.rows.forEach(function (r) { var a = me.r[r.s.id], b = sg.r[r.s.id] || []; if (a[1] !== b[1] && !cant(r.s.id, 1, a[1])) L.push({ h: '공 미소유 시', t: r.s.lab + nm(r) + ' → ' + rl(r, a[1]) }); });
    var gl = { ip: '공 소유 시', oop: '공 미소유 시' }, ks = Object.keys(me.ti).concat(Object.keys(sg.ti).filter(function (k) { return !(k in me.ti); })).sort(function (a, b) { return (a.charAt(0) === 'i' ? 0 : 1) - (b.charAt(0) === 'i' ? 0 : 1); });
    // the same FM card value written two ways counts as the same (PC check 1: 3 of 19 lines were already in the file)
    // tl-same-fm-v1 (미들즈브러 7/13: '빌드업 전술 → 압박 회피' while the file already had it): the library lists hold the plan's words
    // ('직선적으로', '길게', '복귀') and FM27 saved its own card ('압박 회피', '재정비'), so both sides are compared in FM27's words too
    var fmw = function (k, v) { var n = k.split('|')[1], x = bare(v); if (/빌드업/.test(n) && /^(직선적으로|길게|압박 회피)$/.test(x)) return '압박 회피'; var fn = (FM_TI_V[n] || {})[x]; return fn || x; };
    var same = function (k, a, b) { if (a == null || b == null) return false; var fv = /\(FM: ([^)]+)\)/.exec(String(a)); if (fv && bare(b) === fv[1]) return true; if (fmw(k, a) === fmw(k, b)) return true; var n = k.split('|')[1], x = bare(a).replace(n.split(' ')[0] + ' ', ''), y = bare(b).replace(n.split(' ')[0] + ' ', '');
      if (x === y || x.split(' · ')[0] === y.split(' · ')[0]) return true; return /골키퍼 배급/.test(n) && /빠르/.test(x) && /빠르/.test(y); };
    ks.forEach(function (k) { var a = me.ti[k], b = sg.ti[k], g = k.split('|'); if (none(a) && (b == null || none(b))) return; if (a != null && !none(a) && same(k, a, b)) return;
      L.push({ h: '팀 지침 · ' + gl[g[0]], t: g[1] + ' → ' + (a == null || none(a) ? (FM_TI_DEF[g[1]] ? '끄기 (FM: ' + FM_TI_DEF[g[1]] + ')' : '끄기 (기본값)') : a) }); });
    return L;
  }
  function libPick(t, E, ti) {
    var F = (Y.mods.taclib || {}).files || {}, best = null;
    LIB.forEach(function (e) { var f = F[e[0]]; if (!f || !f.b64 || !f.sig || f.sig.f !== t.form) return; var df = libDiff(t, E, ti, f.sig); if (!best || df.length < best.diff.length) best = { e: e, f: f, diff: df }; });
    return best;
  }
  function fmfSend() {
    var d = S.d, s = load(d), t = s.cur, E = evaluate(d, t), ti = tiOf(t, E), b = libPick(t, E, ti);
    if (!b) { S.fmf = { st: 'none', form: t.form }; redraw(); return; }
    window.yTacFmf = function (ok, name, msg) { if (!S.fmf || S.fmf.name !== name) return; S.fmf.st = ok ? 'ok' : 'fail'; S.fmf.msg = msg || ''; redraw(); fmfShow(); };
    S.fmf = { st: 'send', name: b.f.name, fm: b.f.fm || '', diff: b.diff, n: E.rows.length, tn: t.name, f0: t.form, own: b.e[2] === t.st && !t.my && !t.own, on: {} };
    var sent = Y.hostMessage && Y.hostMessage('tac:fmf:' + b.f.name + '\n' + b.f.b64);
    if (!sent) { S.fmf.st = 'fail'; S.fmf.msg = '야고비 앱 창에서만 파일을 넣을 수 있어요'; }
    redraw();
  }
  function fmfShow() { setTimeout(function () { try { var c = document.querySelector('#view-tactic .t3-fmf'); if (c) c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { } }, 30); }
  // tl-xi-line-v1 (PC 12-09 미들즈브러: after loading the file FM kept the old XI in the new shape) — the 11 the lab picked, one line, by FM's own slot order
  function xiLine(t) { try { var E = evaluate(S.d, t), L = E.rows.filter(function (r) { return r.cur; }).map(function (r) { return r.s.lab + ' ' + esc(Y.lastName(r.cur.pl.name)); }); return L.length >= 9 ? '<small class="tl-xi">추천 선발: ' + L.join(' · ') + '</small>' : ''; } catch (e) { return ''; } }
  function fmfCard(t) {
    var f = S.fmf; if (!f) return '';
    if ((f.tn && f.tn !== t.name) || (f.form && f.form !== t.form) || (f.f0 && f.f0 !== t.form)) { S.fmf = null; return ''; }   // another tactic now: the card would be stale
    var x = '<button type="button" class="ghost sm" data-tlfmf="0">닫기</button>';
    if (f.st === 'none') return '<div class="card t3-fmf"><h3>⚡ FM 파일로 넣기 ' + x + '</h3><p class="tl-hint">' + esc(f.form) + '은 아직 준비된 파일이 없어요. <button type="button" class="tl-link" data-tlguide="1">📋 옮기는 법</button>으로 한 줄씩 맞춰 주세요.</p></div>';
    if (f.st === 'send') return '<div class="card t3-fmf"><h3>⚡ FM 파일로 넣는 중… ' + x + '</h3></div>';
    if (f.st === 'fail') return '<div class="card t3-fmf bad"><h3>⚡ 파일을 못 넣었어요 ' + x + '</h3><p class="tl-hint">' + esc(f.msg || '') + ' · 대신 <button type="button" class="tl-link" data-tlguide="1">📋 옮기는 법</button>으로 맞출 수 있어요.</p></div>';
    // tl-card-v2 (버밍엄 라이브 7/15): which file and how far from the picked tactic comes first; the lines get ticks and a count;
    // loading goes through the + menu (전술 불러오기) so the tactic in use stays where it is
    var on = f.on || (f.on = {}), nd = f.diff.length, dn = f.diff.filter(function (y, i) { return on[i]; }).length, h0 = '';
    var li = f.diff.map(function (y, i) { var hh = y.h !== h0 ? '<li class="h">' + esc(y.h) + '</li>' : ''; h0 = y.h; return hh + '<li><label class="tl-gck' + (on[i] ? ' on' : '') + '"><input type="checkbox" data-tlfmck="' + i + '"' + (on[i] ? ' checked' : '') + '><span>' + esc(y.t) + '</span></label></li>'; }).join('');
    var top = '<p class="t3-fmft">가장 가까운 파일 = <b>' + esc(f.name) + '</b> <em class="' + (nd > 15 ? 'lo' : nd ? 'mid' : 'hi') + '">' + (nd ? '고른 전술과 ' + nd + '줄 다름' : '고른 전술과 같아요') + '</em>' + (f.own || !nd ? '' : '<small>‘' + esc(f.tn) + '’와 같은 파일은 아직 없어서 줄이 가장 적게 다른 파일을 골랐어요</small>') + '</p>';
    return '<div class="card t3-fmf"><h3>⚡ FM 전술 폴더에 넣었어요 ' + x + '</h3>' + top + '<ol class="t3-fmfs">'
      + '<li><b>FM 전술 화면</b> 위쪽 <b>+</b> › <b>전술 불러오기</b> › <b>' + esc(f.name) + '</b><small>빈 슬롯에 들어가서 지금 쓰는 전술은 그대로 남아요 · 불러온 슬롯이 바로 쓰는 전술이 되고 선수 배치도 FM이 다시 골라요</small></li>'
      + '<li>불러온 뒤 슬롯 메뉴 › <b>이름 바꾸기</b>로 ‘' + esc(f.tn) + '’처럼 알아보기 쉬운 이름으로 바꿔 두세요</li>'
      + (f.fm ? '<li>FM27 모양: <b>' + esc(f.fm) + '</b><small>FM27은 정해진 모양 중에서만 골라요 · 그 자리에 없는 역할은 비슷한 걸로 넣었어요</small></li>' : '') + '<li>선수는 파일에 없어요. <b>빠른 선택</b>으로 선수를 채우거나 야고비 추천대로 자리를 맞추세요' + xiLine(t) + '</li>'
      + '<li>' + (nd ? '아래 <b>' + nd + '줄</b>만 바꾸면 ‘' + esc(f.tn) + '’ 그대로예요 · 한 줄 끝내면 체크' : '바꿀 줄 없이 ‘' + esc(f.tn) + '’ 그대로예요') + ' · FM 그 자리에 없는 역할은 건너뛰어도 돼요 · 개인 지침은 📋 옮기는 법에서</li></ol>'
      + (nd ? '<div class="t3-fmfp"><b>' + dn + ' / ' + nd + '</b><div class="tl-gbar"><i style="width:' + Math.round(dn / nd * 100) + '%"></i></div>' + (dn ? '<button type="button" class="ghost sm" data-tlfmck="__reset">처음부터</button>' : '') + '</div><ul class="t3-fmfd">' + li + '</ul>' : '') + '<p class="tl-hint">야고비는 파일만 넣고 FM에는 아무것도 보내지 않아요. 파일은 FM이 직접 만든 거예요.</p></div>';
  }
  function guideSteps(t, E, ti) {
    var st = [], nm = function (r) { return r.cur ? Y.lastName(r.cur.pl.name) : '–'; };
    st.push({ id: 'f', h: '혼합', t: '포메이션 ' + t.form + ' · 플레이 성향 ' + fmMind(t.mind || STYLES[t.st].mind) });
    E.rows.forEach(function (r) { st.push({ id: 'i' + r.s.id, h: '공 소유 시', t: r.s.lab + ' ' + nm(r) + ' → ' + fmRole(r.r.ip) + fmRoleTwin(r.r.ip) }); });
    E.rows.forEach(function (r) { st.push({ id: 'o' + r.s.id, h: '공 미소유 시', t: r.s.lab + ' ' + nm(r) + ' → ' + fmRole(r.r.oop) + fmRoleTwin(r.r.oop) }); });
    if (t.sp && t.sp.length) st.push({ id: 'sp', h: '세트피스', t: t.sp.join(' · ') + ' (FM 전술 › 세트피스 화면에서)' });
    var FT = fmTiRows(ti), gkShort = (FT.ip.concat(FT.oop)).some(function (x) { return /골키퍼|빌드업/.test(x[0]) && /짧/.test(x[1]); });
    [['ip', '공 소유 시'], ['oop', '공 미소유 시']].forEach(function (h) { if (FT[h[0]].length) st.push({ id: 't' + h[0], h: '팀 지침', t: h[1] + ': ' + FT[h[0]].map(function (x) { return x[0] + ' ' + x[1]; }).join(' · ') }); });
    if (FT.ip.length || FT.oop.length) st.push({ id: 'tdef', h: '팀 지침', t: '여기 없는 팀 지침은 끄거나 기본값으로 (예전 전술에서 켜 둔 드리블 장려 · 시간 보내기 등)' });
    // fm-pi-v1: a 안정형 GK has no distribution PI in FM, and 길게 배급 against a short-from-the-back team instruction is dropped; PIs are set on the player, not the position
    if (C0().pi) E.rows.forEach(function (r) { var pi = piFor(r).filter(function (x) { return !(r.s.k === 'GK' && /배급|센터백에게/.test(x[0]) && (r.r.ip === 'n_nngk' || (gkShort && /길게/.test(x[0])))); }); if (pi.length) st.push({ id: 'p' + r.s.id, h: '개인 지침', t: r.s.lab + ' ' + nm(r) + ': ' + pi.map(function (x) { return x[0]; }).join(', ') + ' (선수에만 적용)' }); });
    return st;
  }
  function guide(t, E, ti) {
    var lines = ['FM 전술 화면에서 이 순서대로 맞추면 돼요 (' + t.name + ')'], h0 = '';
    guideSteps(t, E, ti).forEach(function (x) { if (x.h !== h0) { h0 = x.h; lines.push('[' + x.h + ']'); } lines.push('□ ' + x.t); });
    return lines;
  }
  function gkKey(d, t) { return Y.careerKey(d, 'tlguide'); }
  function gkGet(d, t) { var o = Y.loadJson(gkKey(d, t), null) || {}; return o.t === String(t.t || t.name) ? o : { t: String(t.t || t.name), on: {} }; }
  function guideHtml(d, t, E, ti) {
    var G = gkGet(d, t), L = guideSteps(t, E, ti), done = L.filter(function (x) { return G.on[x.id]; }).length, h0 = '', out = '';
    L.forEach(function (x) { if (x.h !== h0) { if (h0) out += '</div>'; h0 = x.h; var sub = L.filter(function (y) { return y.h === x.h; }), sd = sub.filter(function (y) { return G.on[y.id]; }).length; out += '<div class="tl-gsec"><h5>' + esc(x.h) + ' <small>' + sd + ' / ' + sub.length + '</small></h5>'; }
      out += '<label class="tl-gck' + (G.on[x.id] ? ' on' : '') + '"><input type="checkbox" data-tlck="' + esc(x.id) + '"' + (G.on[x.id] ? ' checked' : '') + '><span>' + esc(x.t) + '</span></label>'; });
    if (h0) out += '</div>';
    return '<div class="card tl-guide"><h3>📋 FM에 옮기는 법<small>FM 화면 순서대로 · 한 줄 끝내면 체크 · ' + done + ' / ' + L.length + ' 완료</small><button type="button" class="ghost sm" data-tlck="__reset">처음부터</button><button type="button" class="ghost sm" data-tlcopy="1">복사</button><button type="button" class="tl-x" data-tlguide="0">✕</button></h3><div class="tl-gbar"><i style="width:' + Math.round(done / Math.max(1, L.length) * 100) + '%"></i></div><div class="tl-gsecs">' + out + '</div></div>';
  }
  // tl-easy-v1 (jacob 12-08 14:48 KST "전술창 너무 어려워 · 처음 쓰는 사람도 쉽게"): one guide line, three numbers said in words,
  // ① 시작할 전술 고르기 · ② 바꾸면 좋은 것 (top 3 + why) · ③ FM에 넣기; everything else folded (same content as before, one tap away)
  var EZ_POS = { GK: '골키퍼', LB: '왼쪽 풀백', RB: '오른쪽 풀백', CB: '센터백', LWB: '왼쪽 윙백', RWB: '오른쪽 윙백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', LM: '왼쪽 미드', RM: '오른쪽 미드', LW: '왼쪽 윙', RW: '오른쪽 윙', ST: '스트라이커' };
  function posKo(lab) { return EZ_POS[lab] || lab; }
  var EZ_LV = { hi: '아주 좋음', ok: '좋음', mid: '보통', lo: '낮음', na: '' };
  function ezFold(id, title, sub, body) {
    if (!body) return '';
    return '<details class="te-fold" data-tlfo="' + id + '"' + (S.fo && S.fo[id] ? ' open' : '') + '><summary><b>' + title + '</b><span>' + sub + '</span></summary><div class="te-fb">' + body + '</div></details>';
  }
  var EZ_GL = [['맞는 정도', '선수 능력치(보이는 값)가 그 자리 역할에 맞는 정도예요. 100점 만점, 58점 넘으면 좋아요.'], ['약한 자리', '맞는 정도가 낮아서 상대가 노리기 쉬운 자리예요.'], ['써 본 결과 (xG차)', '이번 시즌 그 모양으로 뛴 경기에서 우리가 만든 득점 기회(xG)에서 내준 기회를 뺀 값이에요. +면 좋아요.'],
    ['공 있을 때 · 공 없을 때', 'FM27 전술 화면의 두 판이에요. 공을 가졌을 때와 뺏겼을 때 선수 위치·역할이 달라요.'], ['많이 이긴 전술 (검증 메타)', '상위 전술 테스트 · 테스트 사이트 · 지침 실험 · 국내 커뮤니티 · 해외 가이드, 다섯 곳에서 많이 이긴 설정을 모은 거예요.'],
    ['의견 갈림', '다섯 곳 중 어딘가는 반대하는 지침이에요. 우리 선수에 맞게 고르면 돼요.'], ['테스트 점수', '4백 전술 중 그 지침을 쓴 쪽이 안 쓴 쪽보다 테스트에서 평균 몇 점 높았는지예요.'], ['역할 줄임말', 'FM 영어판 역할 이름이에요 (예: BCB = 볼 플레잉 센터백). 그림 아래 ‘한글’을 누르면 한글로 보여요.'], ['💡 줄', '비서가 우리 선수에 맞게 바꿔 둔 지침이에요. 마우스를 올리면 이유가 보여요.'], ['완벽한 득점 기회', 'FM이 골이 될 만했다고 센 기회예요. 90분당 몇 번인지로 비교해요 (FM 데이터 허브 › 사용한 포메이션).']];
  function ezTop(d, s, t, E0) {
    var L = w1Top(d); if (!L.length) return '<p class="te-empty">선수 능력치를 받으면 추천이 나와요.</p>';
    var R = resOf(d); E0 = E0 || evaluate(d, t); var gap = L[0].fin - curScore(E0, t, d), isTop = t.form === L[0].x.form && t.st === L[0].x.st && !t.my && !t.fx && !t.plan && !t.own, keep = !isTop && gap < 5;
    var ban = keep ? '<p class="te-keep">✓ <b>지금 전술 그대로가 좋아요.</b> 1위와 ' + (gap <= 1 ? '거의 같은 점수라' : Math.max(0, Math.round(gap)) + '점 차이라') + ' 바꿔도 크게 안 달라지고, 바꾸면 익숙해지는 데 몇 경기 걸려요.</p>' : '';
    return ban + '<table class="te-t"><thead><tr><th>전술</th><th class="r" title="선수와 맞는 정도 60% + 스타일 궁합 40% − 약점 + 써 본 결과">종합 점수</th><th class="r">써 본 결과</th><th></th></tr></thead><tbody>' + L.map(function (c, i) {
      var x = c.x, on = t.form === x.form && t.st === x.st && !t.my && !t.fx && !t.plan && !t.own, o = R[x.form];
      var res = o && o.xn >= 3 ? '<span class="' + (o.x >= 0 ? 'good' : 'bad') + '">' + resTxt(o) + ' · ' + o.xn + '경기</span>' : o && o.n ? '<span class="t3">' + o.n + '경기 · 3경기부터</span>' : '<span class="t3">안 써 봄</span>';
      return '<tr class="' + (on ? 'now' : '') + '"><td><b>' + x.form + ' ' + esc(STYLES[x.st].n) + '</b>' + (i === 0 && !keep ? '<i class="te-tag ht">추천</i>' : '') + (on ? '<i class="te-tag">지금</i>' : '') + '</td><td class="r"><b class="' + lv(c.fin) + '">' + Math.round(c.fin) + '</b></td><td class="r">' + res + '</td><td class="r">' + (on ? '<span class="t3">쓰는 중</span>' : '<button type="button" class="ghost sm" data-tlrec="' + x.form + '|' + x.st + '" title="야고비 계획만 바뀌어요 · FM에는 ③에서 옮겨요">' + (keep ? '그래도 이걸로' : '이걸로') + '</button>') + '</td></tr>';
    }).join('') + '</tbody></table><p class="te-fine">종합 점수 = 선수와 맞는 정도(위 숫자) 60% + 스타일 궁합 40%에, 써 본 결과가 좋으면 올리고 나쁘면 내려요. ‘안 써 봄’은 능력치로만 본 점수라 덜 확실해요.</p>';
  }
  function ezStep1(d, s, t, ti, W3, wOpen, E) {
    var body = '';
    if (W3 === 0) body = ezTop(d, s, t, E);
    else if (W3 === 1) body = '<p class="te-p">' + (t.my ? '지금 고른 키워드: <b>' + esc(t.my.k.map(function (id) { return KWI[id] ? KWI[id].n : id; }).slice(0, 6).join(' · ')) + '</b>' : '원하는 축구를 <b>키워드</b>로 누르거나 말로 적으면, 비서가 우리 선수에 맞춰 전술을 만들어요.') + '</p>';
    else {
      var n = FX_ROWS.filter(function (r) { return r[5](t, ti); }).length, lk = fxLvGet(d), la = fxLvAuto(d), lvk = lk === 'auto' ? la.k : lk;
      body = '<p class="te-p">지금 전술은 많이 이긴 설정 <b class="' + (n >= FX_ROWS.length * 0.6 ? 'good' : 'warn') + '">' + FX_ROWS.length + '줄 중 ' + n + '줄</b>과 같아요.</p>'
        + '<p class="te-fine">우리 수준: <b>' + FX_LV[lvk][0] + '</b> (' + (lk === 'auto' ? '자동 · ' + esc(la.why) : '직접 고름') + ') · ' + FX_LV[lvk][1] + '</p>'
        + '<div class="te-row"><button type="button" class="primary sm" data-tl3fx="1">이 설정으로 만들기</button><span class="te-fine">우리 선수가 못 버티는 줄은 자동으로 낮춰요</span></div>';
    }
    var det = '<button type="button" class="te-link" data-tl3det="1" aria-expanded="' + wOpen + '">' + (W3 === 1 ? (wOpen ? '키워드 판 접기 ▴' : '키워드 고르기 ▾') : (wOpen ? '자세히 접기 ▴' : (W3 === 0 ? '장단점 표 · 약한 자리 자세히 ▾' : '다섯 곳 표 · 자리별 역할 자세히 ▾'))) + '</button>';
    return '<div class="te-seg" role="tablist">' + WAYS.map(function (w, i) { var on = W3 === i; return '<button type="button" role="tab" aria-selected="' + on + '" data-tl3way="' + i + '" class="' + (on ? 'on' : '') + '"><b>' + w[0] + '</b><small>' + w[2] + '</small></button>'; }).join('') + '</div>' + body + det;
  }
  function ezStep2(d, s, t, E, ti, W3) {
    var L = [], more = 0, head = '', note = '';
    if (W3 === 2) {
      var miss = FX_ROWS.filter(function (r) { return !r[5](t, ti); }).map(function (r) { var a = r[7] || []; return { r: r, y: a.filter(function (v) { return v > 0; }).length, no: a.some(function (v) { return v < 0; }) }; });
      miss.sort(function (a, b) { return (a.no - b.no) || (b.y - a.y); });
      head = '많이 이긴 설정과 다른 점 · 많이 추천한 순서 <span title="' + esc(fxFrom().map(function (f) { return f[0] + ': ' + f[1]; }).join('\n')) + '">(전술 자료 5곳)</span>';
      L = miss.slice(0, 3).map(function (m) { return '<div class="te-ch"><div class="w">' + esc(m.r[1]) + ' → <span class="to">' + esc(m.r[2]) + '</span></div><div class="y">다섯 곳 중 ' + m.y + '곳 추천' + (m.no ? ' · 의견 갈림' : '') + (m.r[4] ? ' · 이 설정을 쓴 전술이 테스트에서 더 많이 이겼어요' : '') + '</div></div>'; });
      more = Math.max(0, miss.length - 3); note = (more ? '나머지 ' + more + '줄은 ① ‘자세히’ 표에 있어요 · ' : '') + '①의 ‘이 설정으로 만들기’를 누르면 야고비 계획이 한 번에 바뀌어요';
    } else if (t.my) {
      var A = myAdvice(t, E); head = '고른 스타일은 그대로 · 선수에 맞춘 조언';
      L = A.slice(0, 3).map(function (a) { return '<div class="te-ch"><div class="w">' + esc(a.n) + ' <span class="fr">' + esc(a.now) + '</span> → <span class="to">' + esc(a.to) + '</span></div><div class="y">' + esc(a.why) + '</div><button type="button" class="ghost sm" data-tlmyti="' + esc(a.g + '|' + a.n + '|' + a.to) + '" title="야고비 계획만 바뀌어요 · FM에는 ③에서 옮겨요">계획에 넣기</button></div>'; });
      more = Math.max(0, A.length - 3); if (L.length) note = '‘계획에 넣기’는 야고비 계획만 바꿔요 · FM에는 ③에서 옮겨요';
    } else {
      var C = []; ['ip', 'tr', 'oop'].forEach(function (g) { (ti[g] || []).forEach(function (x) { if (x[3]) C.push(x); }); });
      head = '비서가 우리 선수에 맞게 바꿔 둔 것';
      L = C.slice(0, 3).map(function (x) { return '<div class="te-ch"><div class="w">' + esc(fmTiName(x[0], String(x[1] || ''))) + (x[2] ? ' <span class="fr">' + esc(x[2]) + '</span> →' : '') + ' <span class="to">' + esc(String(x[1]).split(' · ')[0]) + '</span></div><div class="y">' + esc(x[3]) + '</div></div>'; });
      more = Math.max(0, C.length - 3); if (L.length) note = '이미 전술에 넣어 뒀어요' + (more ? ' · ' + more + '개 더는 아래 ‘팀 지침 전체’' : '');
    }
    if (!L.length) L = [E && E.P && !E.P.mine.length ? '<p class="te-p">선수 능력치를 받으면 우리 선수와 부딪히는 지침을 찾아 드려요.</p>' : '<p class="te-ok">✓ 우리 선수와 부딪히는 지침이 없어요. 이대로 써도 돼요.</p>'];   // es-v1: no '이대로 써도 돼요' before anything was read
    var nt = S.ezNote ? '<p class="te-ok">' + esc(S.ezNote) + '</p>' : ''; S.ezNote = '';
    return nt + '<p class="te-sub">' + head + '</p>' + L.join('') + (note ? '<p class="te-fine">' + note + '</p>' : '') + '<p class="te-fine">선수 역할은 아래 그림에서 선수를 눌러 바꿔요.</p>';
  }
  function ezHead(d, s, t, E, C, ti, W3, wOpen) {
    var ST = STYLES[t.st], fit = Math.round(E.team), fl = lv(E.team), o = resOf(d)[t.form];
    var wk = E.weak.map(function (r) { return posKo(r.s.lab); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    var k3 = o && o.xn >= 3 ? ['<b class="' + (o.x >= 0 ? 'good' : 'bad') + '">' + resTxt(o) + '</b><em class="' + (o.x >= 0 ? 'good' : 'bad') + '">' + (o.x >= 0.2 ? '좋음' : o.x <= -0.2 ? '나쁨' : '비슷') + '</em>', o.xn + '경기 · 기회 차이(xG차)']
      : ['<b class="t3">아직</b>', o && o.n ? o.n + '경기 · 3경기부터 보여요' : '이 모양으로 뛰면 쌓여요'];
    var k3c = ''; try { var C3 = shapeCmp(fmShapes(d)); if (C3 && !C3.wait && o && o.xn >= 3 && C3.now && C3.now.k === t.form) k3c = C3.short; } catch (e) { }   // shape-use-v1: only past the Fable bar
    var noAb = !(E.team > 0);   /* te-noab-v1 (Fable final 12-10: '맞는 정도 0 낮음 · 약한 자리 9곳' before any ability was read): say 아직, like 써 본 결과 */
    var kpi = '<div class="te-kpis">' + (noAb ? '<div><span>우리 선수와 맞는 정도</span><b>아직</b><small>FM에서 선수 능력치를 보면 채워져요</small></div><div><span>약한 자리</span><b>아직</b><small>능력치를 읽은 뒤에 골라요</small></div>' : '<div title="선수 능력치(보이는 값)가 각 자리 역할에 맞는 정도의 평균"><span>우리 선수와 맞는 정도</span><b class="' + fl + '">' + fit + '</b><em class="' + fl + '">' + EZ_LV[fl] + '</em><small>100점 · 58 넘으면 좋아요</small></div>'
      + '<div><span>약한 자리</span><b class="' + (wk.length ? 'lo' : 'hi') + '">' + (wk.length ? wk.length + '곳' : '없음') + '</b><small>' + (wk.length ? esc(wk.slice(0, 3).join(' · ')) : '모든 자리를 지금 선수로 채워요') + '</small></div>')
      + '<div class="te-kbtn" role="button" tabindex="0" data-tlmine="1" title="이번 시즌 이 모양(' + esc(t.form) + ')으로 뛴 경기의 경기당 xG 차이 · 누르면 📊 써 본 전술 성적"><span>써 본 결과</span>' + k3[0] + '<small>' + k3[1] + (k3c ? ' · ' + k3c : '') + '</small></div></div>';
    var own = '<details class="t3-own te-own"' + (S.ownOpen ? ' open' : '') + '><summary>직접 고르기 · 저장한 전술 불러오기</summary><div class="tl-pick3">'
      + '<label><small>내 전술</small><select data-tlpick="mine"><option value="">— 불러오기 —</option><option value="preset|a">① 4-2-3-1 (감독님 전술)</option><option value="preset|b">② 4-3-3 (감독님 전술)</option>' + s.saved.map(function (x, i) { return '<option value="load|' + i + '">' + esc(x.name) + '</option>'; }).join('') + '</select></label>'
      + '<label><small>포메이션</small><select data-tlpick="form">' + Object.keys(FORMS).map(function (f) { return '<option value="' + f + '"' + (t.form === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></label>'
      + '<label><small>스타일</small><select data-tlpick="st">' + (t.plan || t.my || t.fx || t.own ? '<option value="" selected>' + esc(t.name) + '</option>' : '') + STYLE_ORDER.map(function (k) { return '<option value="' + k + '"' + (t.st === k && !t.plan && !t.my && !t.fx && !t.own ? ' selected' : '') + '>' + STYLES[k].ic + ' ' + STYLES[k].n + '</option>'; }).join('') + '</select></label>'
      + (C0().cmp && cmpList(s, t).length ? '<button type="button" class="ghost sm tl-cmpb" data-tlcmp="1">🆚 다른 전술과 비교</button>' : '') + '</div></details>';
    var head = '<div class="card tl-head te-head"><div class="tl-ttl"><span class="tl-kick">전술 연구실</span><h2>' + esc(t.name) + '</h2>'
      + '<p class="te-guide">처음이면 이렇게: <i><u>1</u>시작할 전술 고르기</i><span>→</span><i><u>2</u>바꾸면 좋은 것 보기</i><span>→</span><i><u>3</u>FM에 넣기</i><span class="t3">야고비는 FM을 직접 바꾸지 않아요</span></p>'
      + '<p class="tl-stsum">플레이 성향 <b>' + esc(fmMind(t.mind || ST.mind)) + '</b> · ' + (t.my ? t.my.k.map(function (id) { return KWI[id] ? KWI[id].n + ((t.my.s || []).indexOf(id) >= 0 ? '✓✓' : '') : id; }) : ST.chips).slice(0, 6).map(function (c) { return esc(c); }).join(' · ') + '</p></div>' + kpi + '</div>';
    var st1 = '<div class="card te-step"><h3><i>1</i>시작할 전술 고르기</h3>' + ezStep1(d, s, t, ti, W3, wOpen, E) + own + '</div>';
    var st2 = '<div class="card te-step"><h3><i>2</i>바꾸면 좋은 것</h3>' + ezStep2(d, s, t, E, ti, W3) + '</div>';
    var st3 = '<div class="card te-step"><h3><i>3</i>FM에 넣기<button type="button" class="ghost tl-hcfg t3-cfg" data-tlcfg="1" title="전술 연구실 설정 · 보이는 것과 비서 도움을 켜고 꺼요">⚙️</button></h3>'
      + '<div class="te-row"><button type="button" class="ghost sm" data-tlfmf="1" title="FM이 만든 가장 가까운 전술 파일을 FM 전술 폴더에 저장해요">FM 전술 폴더에 저장</button><small>적용은 FM에서 불러오기</small></div>'
      + '<ol class="te-ol"><li>위 버튼을 누르면 FM 전술 폴더에 <b>야고비</b> 파일이 생겨요</li><li>FM <b>전술</b> 화면 → <b>전술 ▸ 전술 불러오기</b>에서 고르기</li><li>파일에 안 들어가는 것(개인 지침 · 세트피스 등)은 <b>옮기는 법</b>을 보고 직접 바꾸기</li></ol>'
      + '<div class="te-row"><button type="button" class="ghost sm" data-tlguide="1">📋 옮기는 법</button><button type="button" class="ghost sm" data-tluse="1">' + (s.use && s.use.name === t.name ? '✅ FM에서 쓰는 중' : '✅ FM에서 불러왔어요') + '</button><button type="button" class="ghost sm" data-tlsave="1">💾 야고비에 보관</button>' + (window.YG.fmGo ? window.YG.fmGo('screen', 'tactics', 'FM 전술 열기') : '') + '' + (s.prev ? '<button type="button" class="ghost sm" data-tlundo="1">↩ 되돌리기</button>' : '') + '</div>'
      + '<p class="te-fine">✅ = FM에 옮겼다고 표시해요 (그때부터 써 본 결과를 모아요) · 💾 = 야고비 ‘내 전술’에 보관 · ↩ = 바로 전 계획으로</p></div>';
    S.ezp = { head: head, st1: st1, st2: st2, st3: st3 };   // my-tac-v1: the pages take these apart
    return head + '<div class="te-steps">' + st1 + st2 + st3 + '</div>';
  }
  function ezWeak(d, t, E, C) {
    var W = E.weak.slice(0, 4), warn = (C || []).filter(function (c) { return c[0] === 'warn'; }).slice(0, 3);
    var rows = W.map(function (r) { var e = r.ext && r.ext[0];
      return '<div class="te-wr"><div class="pos">' + esc(posKo(r.s.lab)) + '<small>' + esc(roleName(r.r.ip, 1)) + '</small></div><div class="who">' + (r.cur ? '지금 <b>' + esc(Y.lastName(r.cur.pl.name)) + ' <span class="' + lv(r.cur.x.f) + '">' + Math.round(r.cur.x.f) + '</span></b>' : '맞는 선수 없음') + '' + '</div>' + (C0().recruit ? '<button type="button" class="ghost sm" data-tlrc="' + esc(r.s.id) + '" title="이적시장에서 이 자리에 맞는 선수를 찾아요">이적시장에서 찾기</button>' : '<span></span>') + '</div>'; }).join('');
    var ck = warn.map(function (c) { return '<div class="te-ck"><b>⚠️ ' + esc(c[1]) + '</b><span>' + esc(c[2]) + '</span></div>'; }).join('');
    return '<div class="card te-weak"><h3>' + (W.length ? '약한 자리 ' + E.weak.length + '곳' : '약한 자리 없음') + '<small>' + (W.length ? '누가 메울 수 있나' : '지금 선수로 다 채워요') + '</small></h3>' + rows + (ck ? '<p class="te-sub">비서 체크 · 이 전술에서 조심할 것</p>' + ck : '') + '</div>';
  }
  // ══ my-tac-v1 (jacob 12-12 "전술도 다 갈아엎어야" + "내가 지금 쓰는 전술 보는 기능도 없고", A안): 전술 = five pages, and the first
  // one is the tactic FM is using right now (DLL /api/tactics/mine, read only). FM's roles are matched to the lab's own role keys so
  // the same pitch, arrows and ▶ movement draw it; a role the lab doesn't know keeps FM's own words on the pitch.
  var PG = [['mine', '내 전술'], ['tune', '바꿔 보기'], ['new', '새로 짜기'], ['prep', '경기 준비'], ['rec', '성적표']];
  var PG_TABS = { tune: ['xi', 'roles', 'type'], prep: ['subs', 'book', 'set'], rec: ['proof', 'meta', 'youth'] };
  function pgGet() { if (S.pg) return S.pg; try { var v = localStorage.getItem('yagobi.tl.pg'); if (PG.some(function (p) { return p[0] === v; })) return (S.pg = v); } catch (e) { } return (S.pg = 'mine'); }
  function pgSet(v) { S.pg = v; try { localStorage.setItem('yagobi.tl.pg', v); } catch (e) { } }
  var FMT = { j: null, at: 0, ask: 0, busy: 0, sig: '' };
  // tlx-v1 (12-15): 바꿔 보기 › ✏️ 편집 · ⚖️ 두 전술 비교 — logic mod-tlx.js, look mod-tlxui.js, both lazy. Reads FM, never writes to it.
  // 💾 .fmf shows only when the private mod-fmfc.js sits next to the app (not shipped; jacob's PC only).
  var TLXC = 0;
  function tlxHost(sub) { setTimeout(tlxMount, 0); return '<div class="tlx-host" data-tlxk="' + sub + '"><p class="empty">편집 도구를 불러오는 중이에요…</p></div>'; }
  function tlxMount() {
    var h = document.querySelector('#view-tactic .tlx-host'); if (!h) return; var k = h.getAttribute('data-tlxk'), d = S.d || (Y.state && Y.state.data);
    fmtFetch(true);   // throttled to one ask per 2 min; a tactic changed in FM shows up here too
    setTimeout(function () { var h3 = document.querySelector('#view-tactic .tlx-host'); if (!done && h3 && /불러오는 중/.test(h3.textContent)) h3.innerHTML = '<p class="empty">편집 도구를 불러오지 못했어요. 탭을 다시 눌러 주세요.</p>'; }, 12000);
    var left = 4, done = false, one = function () { if (--left > 0 || done) return; done = true; var U = Y.mods.tlxui, h2 = document.querySelector('#view-tactic .tlx-host');
      if (!h2) return; k = h2.getAttribute('data-tlxk'); if (!U || !Y.mods.tlx) { h2.innerHTML = '<p class="empty">편집 도구를 불러오지 못했어요.</p>'; return; }
      if (!document.getElementById('tlx-css')) { var st = document.createElement('style'); st.id = 'tlx-css'; st.textContent = U.css; document.head.appendChild(st); }
      try { U.mount(h2, k, { mine: FMT.j, mineSig: FMT.sig, ck: d ? String(d.career || d.club || '') : '', go: function (s) { if (U.st) U.st.msg = null; S.tsub = s; try { localStorage.setItem('yagobi.tl.sub', s); } catch (e) { } redraw(); } }); } catch (e) { Y.diag && Y.diag('tactic.tlx', e); h2.innerHTML = '<p class="empty">편집 화면을 그리지 못했어요.</p>'; }
    };
    ['tlx', 'taclib', 'tlxui'].forEach(function (n) { Y.loadMod(n, one); });
    if (TLXC) { one(); return; } TLXC = 1;
    try { fetch('/mod-fmfc.js', { cache: 'no-store' }).then(function (r) { if (r.ok) Y.loadMod('fmfc', one); else one(); }, one); } catch (e) { one(); }
  }
  // A failed refresh never turns fresh again just because GET returned the same cached record.
  // Scorecards use only the current save, club and day, never a preview slot or the newest file.
  function currentTactic(d) {
    const j=FMT.j, day=String(d.gameDate||'').slice(0,10);
    if (!j?.ok || !day || day!==j.at || FMT.owner!==[d.career,d.club,d.gameDate].join('|') ||
        (FMT.failed && !(Date.parse(j.readAt)>FMT.failed))) return null;
    const name=[j.name,j.slotName].map(n=>typeof n==='string'?n.trim():'').find(n=>n && !(n in Object.prototype) && !/^(?:-|–|unknown|none|미상)$/i.test(n));
    return name ? {name,at:day,ip:j.ip,oop:j.oop} : null;
  }
  function fmtFailed() {
    FMT.failed = Date.now();
    var el = document.querySelector('#view-tactic [data-ef-mine]');
    if (el && FMT.j) el.innerHTML = Y.freshTag(FMT.j.readAt, false);
  }
  function fmtSeen(j) {
    if (!j || !j.ok) {
      fmtFailed();
      var d = Y.state.data || {};
      return FMT.j && FMT.owner === [d.career, d.club, d.gameDate].join('|') ? FMT.j : null;
    }
    var read = j.readAt;
    FMT.owner = FMT.request;
    if (FMT.j && read && read !== FMT.j.readAt) {
      FMT.j.readAt = read;
      var el = document.querySelector('#view-tactic [data-ef-mine]');
      if (el) el.innerHTML = Y.freshTag(read, !FMT.failed || Date.parse(read) > FMT.failed);
    }
    return j;
  }
  // GET what the DLL has; POST asks it to read again (it does so between reads, never in a match), then look twice
  // tac-follow-v1 (PC 01-02: another tactic slot was picked in FM and 내 전술 stayed on the old one): while that page is open it asks again
  //   about once a minute, and at once when the manager comes back from FM's window. Nothing is asked from any other page or during a match.
  function fmtFollow() {
    var d = Y.state.data; if (!d || Y.state.view !== 'tactic' || document.hidden || (d.liveMatch && d.liveMatch.match && d.liveMatch.match.live)) return;
    if (pgGet() === 'mine' || document.querySelector('#view-tactic .tlx-host')) fmtFetch(true);
  }
  setInterval(fmtFollow, 30000); window.addEventListener('focus', fmtFollow);
  function fmtFetch(ask) {
    var now = Date.now();
    if (ask && now - FMT.ask > 58000) { FMT.ask = now; try { fetch('/api/tactics/mine', { method: 'POST' }).then(function (r) { if (!r.ok) fmtFailed(); }, fmtFailed); } catch (e) { fmtFailed(); } [8000, 25000].forEach(function (ms) { setTimeout(function () { fmtFetch(false); }, ms); }); }
    var owner = Y.state.data || {}, key = [owner.career, owner.club, owner.gameDate].join('|');
    if (FMT.busy || (FMT.request === key && !ask && now - FMT.at < 5000)) return;
    if (FMT.owner && FMT.owner !== key) { FMT.j = FMT.tf = FMT.tfp = null; FMT.sig = ''; FMT.owner = ''; S.slotView = null; }
    FMT.busy = 1; FMT.request = key;
    try {
      fetch('/api/tactics/mine', { cache: 'no-store' }).then(function (r) { if (r.status === 404 && !FMT.old) { FMT.old = 1; if (pgGet() === 'mine') redraw(); } return r.ok ? r.json() : null; })
        .catch(function () { return null; }).then(function (j) {
        var current = Y.state.data || {};
        if (key !== [current.career, current.club, current.gameDate].join('|')) { FMT.busy = 0; return; }
        j = fmtSeen(j);
        FMT.busy = 0; FMT.at = Date.now(); var ok = j && j.ok ? j : null, sig = ok ? JSON.stringify([ok.name, ok.slotName, ok.at, !!(FMT.failed && !(Date.parse(ok.readAt)>FMT.failed)), ok.ip, ok.oop, ok.men, ok.ti, ok.fam, ok.slot]) : '';
        var extra = ok ? JSON.stringify([ok.intensity, ok.setPieceTakers]) : '';
        if (sig !== FMT.sig || extra !== (FMT.extra || '')) { S.mm = null; FMT.extra = extra; FMT.sig = sig; FMT.j = ok; FMT.tf = null; FMT.tfp = null; S.slotView = null; if (pgGet() === 'mine' || pgGet() === 'tune' || (pgGet()==='rec' && Y.state.view==='tactic') || document.querySelector('#view-tactic .tlx-host')) redraw(); }
      }).catch(function () { FMT.busy = 0; FMT.at = Date.now(); });
    } catch (e) { FMT.busy = 0; }
  }
  // role words FM may answer (Korean as FM27 shows them, our own Korean, FM's short names, English) → the lab's keys
  var FM_ROLE_ALIAS = { '노넌센스 키퍼': 'n_nngk', '노넌센스 센터백': 'n_nncb', '어드밴스드 플레이메이커': 'n_ap', '트래킹 윙어': 'n_twg', '와이드 아웃렛 윙어': 'n_wowg', '센트럴 아웃렛 공격형 미드필더': 'n_coam', '센트럴 아웃렛 센터 포워드': 'n_cocf', '드로핑 수비형 미드필더': 'n_ddm', '스크리닝 수비형 미드필더': 'n_sdm' };
  var ROLE_IX = null;
  function roleKey(txt) {
    if (!txt) return null; var R = Y.SC_ROLES || {};
    if (!ROLE_IX) {
      ROLE_IX = {}; var put = function (k, v) { if (v) ROLE_IX[String(v).toLowerCase().replace(/[\s()·\-_]/g, '')] = k; };
      Object.keys(R).forEach(function (k) { put(k, R[k][0]); put(k, k.replace(/^n_/, '')); put(k, FM_AB[k]); put(k, AB_FIX[k] && !/^(FB|WB|DM|CM|WM|AM|W|CF)$/.test(AB_FIX[k]) ? AB_FIX[k] : null); });
      Object.keys(FM_ROLE_ALIAS).forEach(function (n) { put(FM_ROLE_ALIAS[n], n); });
    }
    var n = String(txt).toLowerCase().replace(/[\s()·\-_]/g, '');
    return ROLE_IX[n] || ROLE_IX[n.replace(/공격시$|inpossession$/, '')] || null;
  }
  // FM's position word → the lab's row/lane (GK, D L/C/R, WB, DM, M, AM, ST; "DMCL", "AM R", "D (C)" all read)
  // PC v3 (12-12, Venezia 27.2.0): FM sends positions as bit masks (1 GK · 4 DR · 16 DC · 128 DMC · 1024 MC · 16384 STC …,
  //   +0x100000 = the left one of a pair, +0x200000 = the right one), the same masks 매치센터 reads.
  var FM_PBITS = [[1, 'GK'], [2, 'DC'], [4, 'DR'], [8, 'DL'], [16, 'DC'], [32, 'WBR'], [64, 'WBL'], [128, 'DMC'], [256, 'MR'], [512, 'ML'], [1024, 'MC'], [2048, 'AMR'], [4096, 'AML'], [8192, 'AMC'], [16384, 'STC']];
  function fmPosBits(n) {
    n = +n; if (!(n > 0)) return ''; var lo = n % 32768, code = '';
    for (var i = 0; i < FM_PBITS.length; i++) if (lo & FM_PBITS[i][0]) { code = FM_PBITS[i][1]; break; }
    if (!code) return ''; var side = n & 0x100000 ? 'L' : n & 0x200000 ? 'R' : '';
    return side && /C$/.test(code) ? code + side : code;
  }
  // the role's words: FM's own text when it sends text, else the man's role name FM shows (TacticsRoleName, 'IP / OOP' when two)
  function fmRoleTxt(m, k) {
    var v = m && m[k]; if (v && !/^\d+$/.test(String(v))) return String(v);
    var n = String((m && (m.roleName || m.roleDrop)) || ''); if (!n || /^\d+$/.test(n)) return '';
    var ps = n.split(/\s*[\/|]\s*/); return k === 'ipRole' ? ps[0] : (ps[1] || '');   // PC v4: FM names the in-possession role only
  }
  function fmPos(p) {
    if (/^\d+$/.test(String(p || ''))) p = fmPosBits(p);
    var s = String(p || '').toUpperCase().replace(/[^A-Z]/g, ''); if (!s) return null;
    var m = /^(GK|WB|DM|AM|ST|SC|D|M|F)(L|R|C|LC|RC|CL|CR)?$/.exec(s); if (!m) return null;
    var row = { GK: 'GK', D: 'D', WB: 'DM', DM: 'DM', M: 'M', AM: 'AM', ST: 'ST', SC: 'ST', F: 'ST' }[m[1]], l = m[2] || 'C';
    var lane = l === 'L' ? 'L' : l === 'R' ? 'R' : l === 'LC' || l === 'CL' ? 'LC' : l === 'RC' || l === 'CR' ? 'RC' : 'C';
    return { row: row, lane: lane };
  }
  // the shape FM's spots make: the one name rule of every screen (form-one-v1)
  function fmShapeOf(ps) {
    var L = ps.filter(function (p) { return p && p.row !== 'GK'; }).map(function (p) { var wide = p.lane === 'L' || p.lane === 'R'; return p.row === 'DM' && wide ? 'WB' + p.lane : p.row === 'D' || p.row === 'M' || p.row === 'AM' ? p.row + (wide ? p.lane : 'C') : p.row; });
    return Y.fmShape(L);
  }
  // FM's shape name, or for a custom one ('임의') the shape its spots make: '임의 · 4-1-4-1 꼴'
  function fmShapeName(nm, men, k) {
    var x = String(nm || ''); if (/\d-\d/.test(x)) return x.replace('4-1-2-3', '4-3-3');   // FM writes its own '4-3-3 DM 넓게' both ways
    var sh = men && men.length >= 8 ? fmShapeOf(men.map(function (m) { return fmPos(m[k]); })) : '';
    return sh ? (x ? x + ' · ' : '') + sh + ' 꼴' : (x || null);
  }
  function formShow(f) { var x = String(f || '').split('·')[0]; return x === 'FM' ? '' : x; }
  function shapeKey(x) { var m = /\d(?:-\d){2,4}/.exec(String(x || '')); return m && FORMS[m[0]] ? m[0] : null; }
  // the FM tactic as a lab tactic: shape, roles per slot, the men FM picked (pins), FM's words kept
  function fmToT(d, j) {
    if (!j || !j.men || j.men.length < 7) return null;
    // FM's own spots first: one slot per man at the spot FM shows without the ball (the same place FM's tactic screen draws him)
    // fm-spot-v1 (jacob 12-13, 6.0.18: 채널 미드필더 drawn on the DM line): FM names the in-possession role only, so each man stands
    //   at his in-possession spot (where FM's tactics screen draws that role); his out-of-possession spot is where ▶ 움직임 takes him.
    //   The out-of-possession spots are the fallback when two men share an in-possession spot or one can't be read.
    var spot = function (m, b) { return b === 'i' ? fmPos(m.ipPos) || fmPos(m.oopPos) : fmPos(m.oopPos) || fmPos(m.ipPos); };
    var ids, seen, fx, base = null;
    ['i', 'o'].some(function (b) {
      ids = []; seen = {}; fx = [];
      j.men.forEach(function (m) { var p = spot(m, b); if (!p) return; var id = p.row + '_' + p.lane; if (seen[id]) return; seen[id] = 1; ids.push(id); fx.push({ m: m, id: id, ip: roleKey(fmRoleTxt(m, 'ipRole')), oop: roleKey(fmRoleTxt(m, 'oopRole')) }); });
      if (fx.length >= 7 && seen.GK_C && fx.length === j.men.length) { base = b; return true; }
      return false;
    });
    if (base) {
      var bsh = fmShapeOf(fx.map(function (x) { return spot(x.m, base); })), sh = Y.fmDigits(base === 'i' ? j.ip : j.oop) || bsh, fk = (sh || 'FM') + '·FM·' + ids.join(' ');
      FMF[fk] = ids.join(' ');
      var t1 = { form: fk, st: 'press', name: j.name || 'FM 전술', roles: {}, pin: {}, fmLab: {}, fmMiss: {}, fmXY: {}, fm: 1, fmBase: base, fmShape: { o: fmShapeName(j.oop, j.men, 'oopPos'), i: fmShapeName(j.ip, j.men, 'ipPos'), b: sh || null }, mind: j.mentality || null, t: 0 }, def1 = styleRoles(fk, 'press');
      fx.forEach(function (x) { var dd = def1[x.id] || {}; t1.roles[x.id] = { ip: x.ip || dd.ip, oop: x.oop || dd.oop }; t1.fmXY[x.id] = { i: fmPos(x.m.ipPos) || fmPos(x.m.oopPos), o: fmPos(x.m.oopPos) || fmPos(x.m.ipPos) }; t1.fmLab[x.id] = [fmRoleTxt(x.m, 'ipRole'), fmRoleTxt(x.m, 'oopRole')]; t1.fmMiss[x.id] = [!x.ip && !!t1.fmLab[x.id][0], !x.oop && !!t1.fmLab[x.id][1]]; if (x.m.name) t1.pin[x.id] = x.m.name; });
      t1.fmIndex = {}; fx.forEach(function (x) { t1.fmIndex[x.id] = x.m.i; });
      return t1;
    }
    return fmToTpl(d, j);
  }
  // the same tactic on the nearest of the lab's own shapes (what 바꿔 보기 keeps: the plan has to survive a reload)
  function fmToTpl(d, j) {
    if (!j || !j.men || j.men.length < 7) return null;
    var form = shapeKey(j.oop) || shapeKey(j.ip) || '4-2-3-1', sl = slotsOf(form), men = j.men.map(function (m) { return { m: m, ip: roleKey(fmRoleTxt(m, 'ipRole')), oop: roleKey(fmRoleTxt(m, 'oopRole')), p: fmPos(m.ipPos) || fmPos(m.oopPos) }; });
    var grp = function (x) { var k = x.oop || x.ip, r = k && Y.SC_ROLES[k]; return r ? r[1][0] : null; };
    var score = function (x, s) { var v = 0, g = grp(x); if (x.p) { if (x.p.row === s.row) v += 6; if (x.p.lane === s.lane) v += 4; else if (x.p.lane.charAt(0) === s.lane.charAt(0)) v += 2; } if (g && g === KIND[s.k][1]) v += 5; else if (g && KIND[s.k][2].indexOf(g) >= 0) v += 2; if (s.k === 'GK' && x.m.i === 0) v += 9; return v; };
    var used = {}, t = { form: form, st: 'press', name: j.name || 'FM 전술', roles: {}, pin: {}, fmLab: {}, fmMiss: {}, fmXY: {}, fm: 1, fmShape: { o: fmShapeName(j.oop, j.men, 'oopPos'), i: fmShapeName(j.ip, j.men, 'ipPos') }, mind: j.mentality || null, t: 0 };
    sl.map(function (s) { return s; }).sort(function (a, b) { return (a.k === 'GK' ? -1 : 0) - (b.k === 'GK' ? -1 : 0); }).forEach(function (s) {
      var best = null, bv = -1; men.forEach(function (x, i) { if (used[i]) return; var v = score(x, s); if (v > bv) { bv = v; best = i; } }); if (best == null) return; used[best] = 1;
      (t.fmIndex || (t.fmIndex = {}))[s.id] = men[best].m.i;
      var x = men[best], def = styleRoles(form, 'press')[s.id] || {};
      t.roles[s.id] = { ip: x.ip || def.ip, oop: x.oop || def.oop }; t.fmXY[s.id] = { i: fmPos(x.m.ipPos), o: fmPos(x.m.oopPos) }; t.fmLab[s.id] = [fmRoleTxt(x.m, 'ipRole'), fmRoleTxt(x.m, 'oopRole')]; t.fmMiss[s.id] = [!x.ip && !!t.fmLab[s.id][0], !x.oop && !!t.fmLab[s.id][1]];
      if (x.m.name) t.pin[s.id] = x.m.name;
    });
    var dflt = styleRoles(form, 'press'); sl.forEach(function (s) { if (!t.roles[s.id]) t.roles[s.id] = { ip: (dflt[s.id] || {}).ip || 'n_cm', oop: (dflt[s.id] || {}).oop || 'n_cm' }; });   // Fable 12-12: fewer men than slots → the rest keep the shape's default roles
    t.fmNear = 1; t.fmXY = null;   // drawn on the nearest lab shape (its own spots: FM's could not be read or two men share one)
    return t;
  }
  // FM 27.2 team instructions as FM's own screen shows them (PC v4, 12-12): two tabs — 공 소유 시 (incl. 공격 전환) and 공 미소유 시
  //   (incl. 수비 전환), in FM's order and FM's Korean labels.
  var FM_TI_KO = { PassingDirectness: ['ip', '패스 방식'], Tempo: ['ip', '템포'], TacticWidth: ['ip', '공격 폭'], AttackingTransition: ['ip', '공격 전환'], CreativeFreedom: ['ip', '창조성'], TimeWasting: ['ip', '시간 보내기'], StoppageStrategy: ['ip', '세트피스 유도'], Patience: ['ip', '참을성'], ShotsFromDistance: ['ip', '중거리 슛'], CrossingStyle: ['ip', '크로스 스타일'], Dribbling: ['ip', '드리블'], SupportingRuns: ['ip', '공격 가담'], ProgressThrough: ['ip', '전진'], PassReception: ['ip', '패스 스타일'], BuildUpStrategy: ['ip', '빌드업 전술'], GoalKicks: ['ip', '골킥'], GoalkeeperDistributionSpeed: ['ip', '골키퍼 배급 속도'], GoalkeeperDistributionTarget: ['ip', '골키퍼 배급'],
    LineOfEngagement: ['oop', '압박 기준선'], DefensiveLine: ['oop', '수비 라인'], DefensiveLineBehaviour: ['oop', '수비 라인 행동'], PressingTrigger: ['oop', '압박 실행'], DefensiveTransition: ['oop', '수비 전환'], Tackling: ['oop', '태클'], PreventGKShort: ['oop', '골키퍼 짧은 볼 배급'], PressingTrap: ['oop', '압박 트랩'], CrossEngagement: ['oop', '크로스 플레이'] };
  // FM sends each choice as a per-field option id (a 4-letter code as a number; the same word has a different id in each field).
  //   Words per id from FM's own screen (PC v4, Venezia 27.2.0, one tactic). An id not in here yet shows as 'FM에서 확인'.
  //   (?) = paired by elimination on that screen.
  var FM_TI_VAL = { PassingDirectness: { 2019653698: '더 다이렉트하게' }, Tempo: { 1345339954: '높게' }, TacticWidth: { 1347573861: '매우 넓게' }, AttackingTransition: { 1734436950: '역습' }, CreativeFreedom: { 1934574368: '균형' }, TimeWasting: { 1315850041: '자제' }, StoppageStrategy: { 1869829494: '인플레이 상황 유지' }, Patience: { 1364668513: '보통' }, ShotsFromDistance: { 1951290700: '균형' }, CrossingStyle: { 1817334343: '균형' }, Dribbling: { 1480870768: '균형' }, SupportingRuns: { 1128871265: '양쪽 측면 오버랩' }, ProgressThrough: { 1849981002: '양쪽 측면' }, PassReception: { 1196126273: '균형' }, BuildUpStrategy: { 1732331848: '균형' }, GoalKicks: { 1248478788: '혼합' }, GoalkeeperDistributionSpeed: { 842232368: '균형' }, GoalkeeperDistributionTarget: { 1732531317: '풀백' },
    LineOfEngagement: { 1196979288: '중간 블록' }, DefensiveLine: { 894978671: '보통' }, DefensiveLineBehaviour: { 1397124971: '균형' }, PressingTrigger: { 2000905329: '더 자주' }, DefensiveTransition: { 1396068403: '보통' }, Tackling: { 1297249398: '보통' }, PreventGKShort: { 1667524405: '아니요' }, PressingTrap: { 1381658469: '밖으로 유도' }, CrossEngagement: { 1097682775: '균형' } };
  function fmTiVal(k, v) { var L = FM_TI_VAL[k]; if (L && L[v] != null) return L[v]; if (/^\d+$/.test(String(v))) return +v <= 20 ? '단계 ' + v : null; return String(v); }   // PC v3: FM sends each choice as a 4-letter option id (Tempo 1345339954 = 'P0B2'), not a step → null until FM_TI_VAL knows it
  var FAM_KO = [['InPossessionShape', '공 소유 시 형태'], ['OutOfPossessionShape', '공 비소유 시 형태'], ['LineOfEngagement', '압박 기준선'], ['PressingTrap', '압박 트랩'], ['BuildUpStrategy', '빌드업'], ['ChanceCreation', '찬스 만들기'], ['PassingStyle', '패스 스타일'], ['PressingIntensity', '압박 강도']];
  function pgNav(pg) {
    return '<div class="tl-pgn" role="tablist">' + PG.map(function (p) { return '<button type="button" role="tab" data-tlpg="' + p[0] + '" class="' + (p[0] === pg ? 'on' : '') + '">' + p[1] + '</button>'; }).join('')
      + '<span>야고비는 보고 알려 주기만 해요 · FM 전술은 FM에서 바꿔요</span>' + (window.YG.fmGo ? window.YG.fmGo('screen', 'tactics', 'FM 전술 열기') : '') + '<button type="button" class="ghost tl-hcfg" data-tlcfg="1" title="전술 연구실 설정">⚙️</button></div>';
  }
  // ── 내 전술: FM's tactic (or, until it is read, the lab's plan with a plain word saying so) ──
  // tl-slotv-v1 (jacob 12-13 "여기 클릭하면 전술 바꿀수있어야"): FM tells only the tactic in use, so each read is kept under its slot
  //   (careerKey 'tlslots'); a slot chip shows that slot's last read here, read only. Changing the tactic stays in FM.
  function slotAct(j) { if (!j || !j.slots) return -1; if (j.slot != null && j.slot >= 0 && j.slot < 3 && j.name && j.slots[j.slot] === j.name) return j.slot; var i = j.slots.indexOf(j.name); return i >= 0 && j.name ? i : j.slot != null && j.slot >= 0 && j.slot < 3 ? j.slot : -1; }
  function slotsGet(d) { var o = null; try { o = Y.loadJson(Y.careerKey(d, 'tlslots'), null); } catch (e) { } return o && typeof o === 'object' ? o : {}; }
  function slotsKeep(d, j) {
    var a = slotAct(j); if (a < 0 || !j.men || j.men.length < 7) return;
    var sg = FMT.sig + '|' + a; if (S.slotKept === sg) return; S.slotKept = sg;
    try { var o = slotsGet(d); o[a] = { n: j.name || '', j: j, t: Date.now() }; localStorage.setItem(Y.careerKey(d, 'tlslots'), JSON.stringify(o)); } catch (e) { }
  }
  function slotChips(d, j, act, view, o) {
    if (!j || !j.slots || !j.slots.some(Boolean)) return '';
    return '<div class="tm-slotw"><div class="tm-slots">' + j.slots.map(function (n, i) {
      var on = i === act, sv = i === view && !on, got = on || (o[i] && o[i].n === n), sub = on ? ' · 쓰는 중' : sv ? ' · 보는 중' : n && !got ? ' · 아직 못 읽음' : '';
      var tip = !n ? '' : on ? 'FM에서 지금 쓰는 전술이에요' : got ? '이 칸 전술을 야고비에서 봐요 (읽기만) · 실제로 바꾸는 건 FM 전술 화면에서' : 'FM에서 이 칸으로 한 번 바꿔 쓰면 야고비가 읽어 둬요';
      return n ? '<button type="button" class="tm-slot' + (on ? ' on' : '') + (sv ? ' sv' : '') + (got ? '' : ' nogo') + '" data-tlslotv="' + i + '" title="' + esc(n + ' · ' + tip) + '"><small>' + (i + 1) + '번 칸' + sub + '</small>' + esc(n) + '</button>'
        : '<div class="tm-slot empty"><small>' + (i + 1) + '번 칸</small>비어 있음</div>';
    }).join('') + '</div><small class="tm-sloth">칸을 누르면 그 전술을 여기서 봐요 · 실제로 바꾸는 건 FM 전술 화면에서</small></div>';
  }
  // EF-4: only confirmed FM intensity identifiers belong here. Never infer a level from its spelling.
  var FM_INT_VAL = {};
  function fmBusyWeek(d) {
    var today = Date.parse(String(d.gameDate || '').slice(0, 10)), days = [];
    if (!isFinite(today) || !Array.isArray(d.next)) return false;
    return d.next.some(function (g) {
      if (!g || !g.date || g.played || g.cancelled || g.postponed) return false;
      var n = (Date.parse(String(g.date).slice(0, 10)) - today) / 86400000;
      if (!(n >= 0 && n < 14) || days.indexOf(n) >= 0) return false;
      if (days.some(function (x) { return Math.abs(x - n) < 7; })) return true;
      days.push(n); return false;
    });
  }
  function fmLoadCard(d, j, tune, past) {
    if (!j) return '';
    var cx = j.fam && j.fam.cx || {}, raw = j.intensity && j.intensity.raw;
    var lv = typeof raw === 'string' && raw && Object.prototype.hasOwnProperty.call(FM_INT_VAL, raw) ? FM_INT_VAL[raw] : null;
    var power = Number.isInteger(lv) && lv >= 0 && lv <= 6;
    var known = function (k) { return Number.isInteger(cx[k]) && cx[k] >= 0 && cx[k] <= 100; };
    var rows = [['team', '팀 지침'], ['player', '개인 지침'], ['opp', '상대 대응']].filter(function (a) { return known(a[0]); });
    var hard = known('overall') || rows.length;
    if (!hard && !power) return '';
    var title = power ? (hard ? '강도 · 익히기 어려움' : '강도') : '익히기 어려움';
    function kpi(label, value, units, tone) {
      // Six equal cells. A percentage can fill just part of the last coloured cell.
      var bar = [0,1,2,3,4,5].map(function (n) {
        var fill = Math.max(0, Math.min(100, units - n * 100));
        return '<i><u style="width:' + fill + '%"></u></i>';
      }).join('');
      return '<div class="' + tone + '"><span>' + label + '</span><b>' + value + '</b><div aria-hidden="true">' + bar + '</div></div>';
    }
    var blocks = power ? kpi('강도 (체력 소모)', lv + ' / 6', lv * 100, 'ef-power') : '';
    var pct = known('overall') ? kpi('익히기 어려움', cx.overall + '%', cx.overall * 6, 'ef-complexity') : '';
    var warn = power && lv >= 5 && !past && fmBusyWeek(d);
    return '<section class="card tm-load"><h3>' + title + '<small>' + (tune ? '지금 쓰는 FM 전술' : past ? '읽어 둔 전술' : 'FM 값') + '</small></h3>'
      + (blocks || pct ? '<div class="tm-levels">' + blocks + pct + '</div>' : '')
      + (rows.length ? '<div class="tm-pcts">' + rows.map(function (a) { return '<span>' + a[1] + ' <b>' + cx[a[0]] + '%</b></span>'; }).join('') + '</div>' : '')
      + (warn ? '<button type="button" class="te-link" data-nav="squad@mins">경기가 몰린 주예요 · 로테이션을 같이 보세요</button>' : '') + '</section>';
  }

  // Use only real slot positions. Missing players are not filled from a lab preset.
  function fmPhases(j) {
    if (!j) return '';
    var ti = j.ti || {}, men = Array.isArray(j.men) ? j.men.filter(Boolean).slice(0, 11) : [];
    function words(keys) {
      return keys.map(function (k) {
        var w = ti[k] != null && fmTiVal(k, ti[k]);
        if (typeof w !== 'string' || !/[가-힣]/.test(w) || /[?<>]/.test(w)) return '';
        return FM_TI_KO[k][1] + ' ' + w;
      }).filter(Boolean).join(' · ');
    }
    function shape(key) {
      var digits = /\d(?:-\d){1,5}/.exec(String(j[key] || ''));
      if (digits) return digits[0];
      var spots = men.map(function (m) { return fmPos(m[key + 'Pos']); });
      return spots.filter(function (p) { return p && p.row !== 'GK'; }).length === 10 ? fmShapeOf(spots) : '';
    }
    var runners = [];
    men.forEach(function (m) {
      var key = roleKey(fmRoleTxt(m, 'ipRole')), mv = MOVE_IP[key], p = fmPos(m.ipPos);
      if (!mv || mv[1] <= 0) return;
      var group = (Y.SC_ROLES[key] && Y.SC_ROLES[key][1] || [])[0];
      var row = p ? p.row : { ST: 'ST', W: 'AM', AM: 'AM', CM: 'M', WM: 'M' }[group];
      if (!row || ROW_Y[row] - mv[1] > ROW_Y.M) return;
      runners.push({ m: m, y: ROW_Y[row] - mv[1], name: m.name && !/[?<>]/.test(m.name) ? Y.lastName(m.name) : roleAb(key) });
    });
    runners.sort(function (a, b) { return a.y - b.y; }); runners = runners.slice(0, 2);
    function mini(n) {
      var svg = '<svg aria-hidden="true" viewBox="0 0 100 60"><g fill="none" stroke="#ffffff66" stroke-width=".7">'
        + '<path d="M1 1H99V59H1ZM50 1V59M1 13H16V47H1M99 13H84V47H99M1 22H7V38H1M99 22H93V38H99"/><circle cx="50" cy="30" r="8"/></g>';
      if (n === 4) return svg + '<path d="M94 1a5 5 0 0 0 5 5" stroke="#fff" fill="none"/></svg>';
      var PL = men.map(function (m) { return fmPos(n === 2 ? m.oopPos : m.ipPos); });
      var seen = {}, ink = ['#fff','#ffca59','#99ccff','#73f6a8'][n];
      men.forEach(function (m) {
        var p = fmPos(n === 2 ? m.oopPos : m.ipPos);
        if (!p || seen[p.row + p.lane]) return;
        seen[p.row + p.lane] = true;
        var x = 100 - rowY(p, PL), y = Math.round(laneX(p, PL) * .6);
        var run = n === 3 && runners.some(function (r) { return r.m === m; });
        svg += '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="' + (n === 3 && !run ? '#ffffff66' : ink) + '"/>';
      });
      return svg + '</svg>';
    }
    var ip = Object.keys(FM_TI_KO).filter(function (k) { return FM_TI_KO[k][0] === 'ip' && k !== 'AttackingTransition' && k !== 'StoppageStrategy'; });
    var takers = Array.isArray(j.setPieceTakers) ? j.setPieceTakers.map(function (t) { return t && (t.name || t); }).filter(function (s) { return typeof s === 'string' && s.trim() && !/[?<>]/.test(s); }) : [];
    var phases = [
      ['공 있을 때', shape('ip'), words(ip)],
      ['공 잃은 직후', words(['DefensiveTransition']), words(['PressingTrigger'])],
      ['공 없을 때', shape('oop'), words(['LineOfEngagement', 'DefensiveLine', 'PressingTrap'])],
      ['공 뺏은 직후', words(['AttackingTransition']), runners.map(function (r) { return r.name; }).join(' · ')],
      ['세트피스', words(['StoppageStrategy']), takers.length ? '키커 ' + takers.join(' · ') : '']
    ];
    // Keep the original index for the pitch, count only visible cards in the heading.
    var shown = 0, cards = phases.map(function (a, n) {
      if (!a[1] && !a[2]) return '';
      var tag = ['IP', '전환', 'OOP', '전환', '코너'][n];
      return '<div tabindex="0"><b>' + '①②③④⑤'[shown++] + ' ' + a[0] + '<em>' + tag + '</em></b>' + mini(n) + a.slice(1).filter(Boolean).map(function (line) {
        var short = line.replace(/^압박 기준선 |^세트피스 유도 |^공격 전환 /, '');
        return '<span title="' + esc(line) + '">' + esc(short) + '</span>';
      }).join('') + '</div>';
    }).join('');
    return cards ? '<section class="tm-phases"><div>' + cards + '</div><small>어느 지침이 어느 순간인지는 야고비가 묶은 거예요</small></section>' : '';
  }

  function minePage(d, s, t, E, C, ti, CF) {
    var j0 = FMT.j, j = j0, tf = null, act = slotAct(j0), view = S.slotView != null ? S.slotView : act, so = j0 ? slotsGet(d) : {}, past = null, miss = -1;
    if (j0) slotsKeep(d, j0);
    if (j0 && view !== act && view >= 0) { var sn = so[view]; if (sn && sn.j && sn.n === j0.slots[view]) { past = sn; j = sn.j; } else miss = view; }
    if (past) { if (FMT.tfv !== view || !FMT.tfp) { FMT.tfv = view; FMT.tfp = null; try { FMT.tfp = fmToT(d, j); } catch (e) { Y.diag && Y.diag('tactic.fmToT', e); } } tf = FMT.tfp; }
    else if (j) { if (!FMT.tf) { try { FMT.tf = fmToT(d, j); } catch (e) { Y.diag && Y.diag('tactic.fmToT', e); } } tf = FMT.tf; }
    S.mineJ = j;
    var Et0 = null, tit0 = null; if (tf) { try { Et0 = evaluate(d, tf); tit0 = tiOf(tf, Et0); } catch (e) { Y.diag && Y.diag('tactic.fmEval', e); tf = null; } }   // Fable 12-12: a tactic the lab can't score falls back to the plan instead of freezing the page
    var tt = tf || t, Et = tf ? Et0 : E, tit = tf ? tit0 : ti, fit = Math.round(Et.team), fl = lv(Et.team);
    var slotRow = slotChips(d, j0, act, past ? view : act, so);
    var fam = j && j.fam ? j.fam : null, famTop = fam && (fam.overall != null ? fam.overall : fam.understanding);
    var low = fam && fam.areas ? FAM_KO.filter(function (a) { return fam.areas[a[0]] != null; }).sort(function (a, b) { return fam.areas[a[0]] - fam.areas[b[0]]; })[0] : null;
    var famBox = famTop != null ? '<div class="tm-fam"><div><span>전술 익숙함 <em>FM 값</em></span><b class="' + (famTop >= 70 ? 'good' : 'warn') + '">' + famTop + '%</b></div><i class="tm-bar"><u style="width:' + famTop + '%"></u></i><small>' + (low ? '가장 낮은 곳: ' + low[1] + ' · 자세히 ↓' : '') + '</small></div>'
      : '<div class="tm-fam"><div><span>적합도 <em>야고비 계산</em></span><b class="' + fl + '">' + fit + '</b></div><i class="tm-bar"><u style="width:' + Math.max(0, Math.min(100, fit)) + '%"></u></i><small>' + EZ_LV[fl] + ' · 보이는 능력치로 낸 점수 · FM 익숙함과 달라요</small></div>';
    var dt = function (x) { return x ? esc(String(x).slice(5, 10).replace('-', '.')) : ''; };
    var src = past ? '<div class="tm-src past"><i></i>' + (view + 1) + '번 칸 · ' + (j.at ? dt(j.at) + '에 ' : '') + 'FM에서 읽어 둔 모습 · 읽기만 해요 <button type="button" class="te-link" data-tlslotv="' + act + '">' + (act >= 0 ? '지금 쓰는 ' + (act + 1) + '번 칸 보기' : '지금 전술 보기') + '</button></div>'
      : miss >= 0 ? '<div class="tm-src wait"><i></i>' + (miss + 1) + '번 칸은 아직 못 읽었어요 · FM에서 이 칸으로 한 번 바꿔 쓰면 야고비가 읽어 둬요 · 아래는 지금 쓰는 ' + (act >= 0 ? (act + 1) + '번 칸' : '전술') + '</div>'
      : j ? '<div class="tm-src"><i></i>FM에서 읽은 지금 전술<span data-ef-mine>' + Y.freshTag(j.readAt, !FMT.failed || Date.parse(j.readAt) > FMT.failed) + '</span>' + (j.at ? ' · ' + dt(j.at) + ' 기준' : '') + (tf && tf.fmNear ? ' · <b>그림은 가장 비슷한 모양으로 추정</b>' : '') + '</div>'   // tac-label-v1 (swp S5)
      : '<div class="tm-src wait"><i></i>' + (FMT.old ? '이 야고비 버전은 FM 전술을 못 읽어요 · 야고비를 업데이트하면 보여요' : FMT.at ? 'FM 전술을 아직 못 읽었어요 · FM 홈이나 받은 편지함에서 잠깐 기다리면 읽어요' : 'FM 전술 읽는 중…') + '</div>';
    var facts = [];
    var fip = j && fmShapeName(j.ip, j.men, 'ipPos'), foop = j && fmShapeName(j.oop, j.men, 'oopPos');
    if (fip) facts.push('공 있을 때 <b>' + esc(fip) + '</b>'); if (foop) facts.push('공 없을 때 <b>' + esc(foop) + '</b>');
    if (!j) facts.push('모양 <b>' + esc(formShow(tt.form)) + '</b>');
    var mind = j ? j.mentality : (tt.mind || (STYLES[tt.st] || {}).mind); if (mind) facts.push('플레이 성향 <b>' + esc(fmMind(mind)) + '</b>');
    var head = '<div class="card tm-head"><div class="tm-ttl">' + src + '<h2>' + (j ? esc(j.name || 'FM 전술') : '<span class="tm-plan">야고비 계획</span>' + esc(tt.name)) + '</h2><p class="tm-facts">' + facts.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</p></div>' + slotRow + famBox + '</div>';
    // right column: team instructions in FM's order and words, then three lines from the 비서
    var tiBox;
    if (j && j.ti && Object.keys(j.ti).some(function (k) { return FM_TI_KO[k] && fmTiVal(k, j.ti[k]) != null; })) {
      var tiKnown = Object.keys(FM_TI_KO).filter(function (k) { return j.ti[k] != null && fmTiVal(k, j.ti[k]) != null; }).length, tiAll = Object.keys(FM_TI_KO).filter(function (k) { return j.ti[k] != null; }).length;
      var G = [['ip', '공 소유 시'], ['oop', '공 미소유 시']];
      tiBox = '<div class="card tm-ti"><h3>팀 지침<small>FM 화면과 같은 순서 · FM 값</small></h3>' + (tiKnown < tiAll ? '<p class="tm-fine">' + tiKnown + '/' + tiAll + '칸을 FM 말로 읽었어요. \'FM에서 확인\' 칸은 야고비가 아직 그 선택지 이름을 몰라요.</p>' : '') + G.map(function (g) { var rows = Object.keys(FM_TI_KO).filter(function (k) { return FM_TI_KO[k][0] === g[0] && j.ti[k] != null; }); return rows.length ? '<h4>' + g[1] + '</h4><div class="tm-tig">' + rows.map(function (k) { return (function () { var w = fmTiVal(k, j.ti[k]); return '<div' + (w == null ? ' class="unk"' : '') + '><span>' + FM_TI_KO[k][1] + '</span><b>' + esc(w == null ? 'FM에서 확인' : w) + '</b></div>'; })(); }).join('') + '</div>' : ''; }).join('') + '</div>';
    } else {
      var G2 = [['ip', '공 있을 때'], ['tr', '전환'], ['oop', '공 없을 때']];
      tiBox = '<div class="card tm-ti"><h3>팀 지침<small>' + (j ? '야고비 계획' : '야고비 계획') + '</small></h3>' + (j ? '<p class="tm-fine">FM 팀 지침은 아직 FM 말로 못 읽어요 (FM이 칸마다 암호 같은 번호로 보내요). 그동안 야고비 계획의 지침을 보여 줘요.</p>' : '') + G2.map(function (g) { return (tit[g[0]] || []).length ? '<h4>' + g[1] + '</h4><div class="tm-tig">' + tit[g[0]].map(function (x) { return '<div' + (x[3] ? ' class="sug" title="' + esc(x[3]) + '"' : '') + '><span>' + esc(fmTiName(x[0], String(x[1] || ''))) + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>' : ''; }).join('') + '</div>';
    }
    var Ct = C; if (tf) { try { Ct = checks(d, tf, Et); } catch (e) { Ct = []; } }
    var good = Et.rows.filter(function (r) { return r.cur && r.cur.x.f >= 63; }).sort(function (a, b) { return b.cur.x.f - a.cur.x.f; }).slice(0, 2);
    var say = [];
    if (good.length) say.push(['g', '잘 맞아요', good.map(function (r) { return '<b>' + esc(Y.lastName(r.cur.pl.name)) + '</b> ' + esc(roleName(r.r.ip, 1)) + ' ' + Math.round(r.cur.x.f); }).join(' · ') + (good.length > 1 ? ' · 이 전술의 핵심이에요' : ''), '']);
    var w1 = (Ct || []).filter(function (c) { return c[0] === 'warn'; })[0]; if (w1) say.push(['w', '조심', '<b>' + esc(w1[1]) + '</b> ' + esc(w1[2]), '']);
    var wk = Et.weak[0]; if (wk) say.push(['i', '약한 자리', (function () { var pk = posKo(wk.s.lab), rn = roleName(wk.r.ip, 1); return esc(rn.indexOf(pk) >= 0 ? rn : pk.indexOf(rn) >= 0 ? pk : pk + ' ' + rn); })() + (wk.cur ? ' · 지금 <b>' + esc(Y.lastName(wk.cur.pl.name)) + ' ' + Math.round(wk.cur.x.f) + '</b>' : ' · 맞는 선수 없음'), '<button type="button" class="ghost sm" data-tlpg="tune">바꿔 보기 ›</button>']);
    var sayBox = '<div class="card tm-say"><h3>야고비 한마디<small>우리 선수 능력치(보이는 값)로 본 이 전술</small></h3>' + (say.length ? say.map(function (x) { return '<div class="tm-sr"><span class="tm-tag ' + x[0] + '">' + x[1] + '</span><span>' + x[2] + '</span>' + x[3] + '</div>'; }).join('') : '<p class="te-empty">선수 능력치를 받으면 나와요.</p>') + '</div>';
    // bottom row: FM familiarity · results of this shape · next match
    var famCard = fam && fam.areas && Object.keys(fam.areas).length ? '<div class="card tm-famc"><h3>전술 익숙함<small>FM 전술 화면과 같은 값</small></h3>' + FAM_KO.filter(function (a) { return fam.areas[a[0]] != null; }).map(function (a) { var v = fam.areas[a[0]]; return '<div class="tm-fb"><span>' + a[1] + '</span><i class="tm-bar"><u class="' + (v >= 70 ? 'good' : 'warn') + '" style="width:' + v + '%"></u></i><b>' + v + '</b></div>'; }).join('') + '</div>'
      : '<div class="card tm-famc"><h3>전술 익숙함<small>FM 값</small></h3><p class="te-empty">' + (j ? 'FM이 아직 익숙함 값을 안 보여 줬어요. FM 전술 화면 › 익숙함을 한 번 열면 채워져요.' : 'FM 전술을 읽으면 FM 익숙함 막대가 여기 나와요.') + '</p></div>';
    var fsh = formShow(tt.form), o = resOf(d)[fsh], res = o && o.xn >= 3 ? '<div class="tm-mini"><div><b class="' + (o.x >= 0 ? 'good' : 'bad') + '">' + resTxt(o) + '</b><small>경기당 xG 차</small></div><div><b>' + o.xn + '</b><small>경기</small></div></div><p class="tm-fine">이번 시즌 이 모양(' + esc(fsh) + ')으로 뛴 경기 · 비교는 성적표</p>'
      : '<p class="te-empty">' + (o && o.n ? o.n + '경기 · 3경기부터 보여요' : '이 모양으로 뛰면 쌓여요') + '</p>';
    var resCard = '<div class="card tm-res"><h3>이 전술로 뛴 결과<small>이번 시즌</small></h3>' + res + '<button type="button" class="ghost sm" data-tlpg="rec">성적표 ›</button></div>';
    var nx = Array.isArray(d.next) ? d.next[0] : d.next, nxCard = '<div class="card tm-next"><h3>다음 경기' + (nx && nx.date ? '<small>' + esc(String(nx.date).slice(5).replace('-', '.')) + '</small>' : '') + '</h3>' + (nx ? '<p><b>vs ' + esc(nx.opp || nx.opponent || nx.team || '') + '</b>' + (nx.home != null ? ' · ' + (nx.home ? '홈' : '원정') : '') + '</p>' : '<p class="te-empty">다음 경기가 잡히면 나와요.</p>') + '<button type="button" class="ghost sm" data-tlpg="prep">경기 준비 ›</button></div>';
    // form-one-v1 (버밍엄: FM had no keeper and no AM(L), the picture showed two men there): say which places FM leaves empty
    var open0 = tf ? slotsOf(tf.form).filter(function (s) { return !tf.pin[s.id]; }) : [], openSay = open0.length && open0.length < 8 ? '<p class="tl-pcap tm-warn"><b>' + open0.map(function (s) { return esc(s.lab); }).join(' · ') + '</b> 자리는 FM에서 비어 있어요. 그림에는 야고비가 추천 선수를 넣었어요</p>' : '';
    var pcap = openSay + (tf ? '<p class="tl-pcap">위 그림 = ' + (past ? (view + 1) + '번 칸 ' : '') + 'FM 전술 <b>' + esc(j.name || '') + '</b>' + (tf.fmNear ? ' · FM 자리를 다 못 읽어 <b>가장 비슷한 모양(' + esc(formShow(tf.form)) + ')</b>으로 그렸어요' : '') + (Object.keys(tf.fmMiss).some(function (k) { return tf.fmMiss[k][0] || tf.fmMiss[k][1]; }) ? ' · 야고비가 모르는 역할은 FM 이름 그대로, 움직임은 비슷한 역할로 그려요' : '') + ' · 바꿔 보려면 <button type="button" class="te-link" data-tlfmuse="1">이 전술로 바꿔 보기</button> (모양·역할·선수만 옮겨요, 팀 지침은 야고비 기본)</p>'
      : '<p class="tl-pcap tm-warn">위 그림은 FM 전술이 아니라 <b>야고비 계획 ' + esc(formShow(t.form)) + '</b>이에요 · FM 전술을 읽으면 그걸로 바뀌어요</p>');
    S.mineT = tf;
    var match = d.liveMatch && d.liveMatch.match, show = j && !(match && match.live && !match.done);
    return head + '<div class="tl-main tm-main"><div class="tl-left">' + (CF.move ? pitch(tt, Et, tit) : pitch(tt, Et, tit).replace('class="tl-pwrap"', 'class="tl-pwrap no-move"')) + pcap + (show ? fmPhases(j) : '') + '</div><div class="tl-right">' + (show ? fmLoadCard(d, j, false, past) : '') + tiBox + sayBox + famCard
      + '<div class="tm-row3">' + resCard + nxCard + '</div></div></div>';   // tidy-all-1219: row3 in the right column
  }
  // gapfreeze-v1: only 성적표 (or the lab without squad attributes). No clip index, no module.
  function recentConceded(d) {
    try {
      var index = Y.loadJson('yagobi.gclip.idx', null);
      if (index && Object.keys(index).length) return Y.modPiece('gapfreeze', 'recent', [d]);
    } catch (e) { }
    return '';
  }
  // Remember the user's intent before lazy modules can replace the clicked node.
  var absenceOpen = '';
  function absenceScope(d) {
    return d && d.career && d.club && !d.noClub && !Y.state.noClub && !d.jobless && !d.unemployed ?
      JSON.stringify([d.careerRaw,d.career,d.club,d.season,d.division,d.gameDate]) : '';
  }
  function absenceTarget() {
    if (!absenceOpen || Y.state.view!=='tactic' || absenceScope(Y.state.data)!==absenceOpen || Y.matchOn()) return null;
    return document.querySelector('#view-tactic [data-slp="tactic"] [data-slp-open]');
  }
  document.addEventListener('click', function (e) {
    var b=e.target.closest?.('[data-slp-open],[data-slp-close]');
    if (b && b.closest('#view-tactic [data-slp="tactic"]')) {
      absenceOpen=b.hasAttribute('data-slp-open') && !Y.matchOn() ? absenceScope(Y.state.data) : '';
    }
  },true);
  function actualBoard(d) {
    if (Y.state.view !== 'tactic') return '';
    if (!Y.mods.actualpositions) {
      if (!S.actualLoad && Y.loadMod) {
        S.actualLoad = true;
        Y.loadMod('actualpositions', function () { if (Y.state.view === 'tactic') redraw(); }, function () { S.actualLoad = false; });
      }
      return '';
    }
    // The no-attributes branch never opens minePage. GET the existing snapshot only.
    if (!people(d).mine.length && !d.liveMatch?.match?.live) fmtFetch(false);
    return Y.mods.actualpositions.html(d, function () { return currentTactic(d) ? FMT.j : null; }, fmTiVal);
  }
  function html(d) {
    if (absenceOpen && absenceScope(d)!==absenceOpen) absenceOpen='';
    S.cfg = null; var CF = C0();
    if (d && d.club && CF.on && CF.pi && Y.state.view === 'tactic') piRead(d);
    if (!Y.mods.tacsim && !S.tsLoad && Y.loadMod) { S.tsLoad = 1; Y.loadMod('tacsim', function () { redraw(); }); }   // tsim-v1: 4 steps · 연쇄 반응 · 역할 사전 (lazy, ~30 KB)
    if (!CF.on) return '<div class="card tl-offc"><h3>🧠 전술 연구실이 꺼져 있어요</h3><p class="empty">설정에서 끄면 왼쪽 메뉴와 비서 채팅의 "전술 같이 짜기"가 숨어요.</p><button type="button" class="primary" data-tlon="1">다시 켜기</button> <button type="button" class="ghost" data-tlcfg="1">⚙️ 설정 열기</button></div>';
    if (!d || !d.club) return '<div class="card"><p class="empty">세이브를 읽으면 전술 연구실이 열려요.</p></div>';
    var s = load(d);
    if (Y.state.view==='tactic' && pgGet()==='rec' && people(d).mine.length) {
      fmtFetch(false);
      const fm=currentTactic(d);
      if (fm && (!s.use || s.use.name!==fm.name || s.use.from>fm.at)) {
        s.use={name:fm.name,from:fm.at,src:'current',form:d.formation||null,base:0};
        save(d,s);
      }
    }
    if (!s.pend && s.late && Y.mods.ai && Y.mods.ai.get) { var lt = Y.mods.ai.get(d, s.late); if (lt && lt.o) { s.pend = s.late; delete s.late; } else if (Date.now() - parseInt(String(s.late).split('.')[1], 36) > 900000) { delete s.late; save(d, s); } }
    if (s.pend) { S.pend = s.pend; if (aiTake(d, s)) s = load(d); else pendTick(); }
    var t = s.cur, E = evaluate(d, t), C = checks(d, t, E), sf = styleFit(E, t.st), ST = STYLES[t.st], ti = tiOf(t, E);
    try { var xk = Y.careerKey(d, 'labxi'), xo = { at: String(d.gameDate || '').slice(0, 10), form: t.form, name: t.name, xi: E.rows.map(function (r) { return [r.s.lab || r.s.k, r.s.k, r.cur ? Y.cleanName(r.cur.pl.name) : '']; }) }, xs = JSON.stringify(xo); if (S.xiSaved !== xs) { S.xiSaved = xs; localStorage.setItem(xk, xs); } } catch (e) { }   // pre-check-v1: the lab's eleven for 매치센터 › ✅ 경기 전 확인 (it never loads this file)
    var noAttr = !E.P.mine.length, W3 = wayGet(), wOpen = S.wayOpen != null ? !!S.wayOpen : W3 === 1;   // tl-easy-v1: ②'s keyword board opens by itself, ①/③'s detail on '자세히'
    var head = ezHead(d, s, t, E, C, ti, W3, wOpen);
    var simultaneous = Y.slp('tactic','한 명이 빠지면 · 전술별 동시 배치');
    if (absenceOpen && simultaneous) queueMicrotask(function () {
      var button=absenceTarget();
      if (button && Y.mods.slplayer && Y.mods.evidence) Y.mods.slplayer.open(button,true);
    });
    S.d = d;
    if (noAttr) return '<div class="tl-wrap"><div class="card"><div class="yes"><b>FM에서 스쿼드 화면을 한 번 열어 주세요</b><span>선수 능력치를 받으면 우리 선수에 맞춘 추천이 나와요.</span></div></div>'
      + actualBoard(d) + simultaneous + head + fmfCard(t) + recentConceded(d) + '</div>';
    var chk = '<div class="card tl-chk"><h3>🔎 비서 체크<small>능력치(보이는 값)로 본 전술 궁합</small></h3>' + C.map(function (c) { return '<div class="tl-c ' + c[0] + '"><b>' + (c[0] === 'warn' ? '⚠️' : c[0] === 'good' ? '✅' : 'ℹ️') + ' ' + esc(c[1]) + '</b><span>' + esc(c[2]) + '</span></div>'; }).join('') + '</div>';
    var gd = S.guide ? guideHtml(d, t, E, ti) : '';
    var tab = S.tab === 'card' || S.tab === 'leak' ? 'proof' : S.tab || 'xi', body = '';
    var pg = pgGet(); if (PG_TABS[pg] && PG_TABS[pg].indexOf(tab) < 0) tab = PG_TABS[pg][0];   // my-tac-v1: each page shows its own tabs
    try { body = tab === 'type' ? typesHtml(E) : tab === 'book' ? bookHtml(d, s, t) : tab === 'set' ? setHtml(E, t) : tab === 'proof' ? proofHtml(d, s, t, E, C) : tab === 'youth' ? youthHtml(E) : tab === 'roles' ? rolesHtml(E) : tab === 'meta' ? metaHtml(t, E, ti) : tab === 'subs' ? subsNow(d, t, E) : rowsTable(E); } catch (e) { Y.diag && Y.diag('tactic.' + tab, e); body = '<p class="empty">이 탭을 그리지 못했어요.</p>'; }
    var opp = ''; if (CF.opp) { try { opp = oppHtml(d); } catch (e) { opp = ''; } } if (!CF.checks || t.my) chk = '';
    var tabs = TABS.filter(function (x) { return (x[0] !== 'meta' || CF.meta) && (x[0] !== 'youth' || CF.youth) && (x[0] !== 'roles' || CF.roles) && (x[0] !== 'subs' || CF.subs); }); if (PG_TABS[pg]) tabs = tabs.filter(function (x) { return PG_TABS[pg].indexOf(x[0]) >= 0; }); if (!tabs.some(function (x) { return x[0] === tab; })) { tab = 'xi'; body = rowsTable(E); }
    if (CF.move && CF.autoplay && !S.autoDone) { S.autoDone = 1; setTimeout(function () { if (!S.play) play(true); }, 400); }
    var cmp = ''; if (CF.cmp && S.cmp) { try { cmp = cmpCard(d, s, t, E); } catch (e) { Y.diag && Y.diag('tactic.cmp', e); } }
    var pan = wOpen ? wayPanel(d, s, ti) : '';
    var fmf = fmfCard(t);
    var lg = ''; if (!noAttr) { try { lg = longCard(d, s, t, E); } catch (e) { Y.diag && Y.diag('tactic.long', e); } }
    var rows = function () { return '<div class="card tl-rows"><div class="tl-tabs">' + TGROUPS.map(function (g) { var bt = tabs.filter(function (x) { return g[1].indexOf(x[0]) >= 0; }); return bt.length ? '<div class="tl-tg"><small>' + g[0] + '</small>' + bt.map(function (x) { return '<button type="button" data-tltab="' + x[0] + '" class="' + (tab === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>' : ''; }).join('') + '</div>' + (tab === 'xi' ? '<p class="tl-foot">🔭 스카우팅 풀 · 🌱 아카데미 · 숫자 = 역할 적합도 (공 있을 때 60% + 없을 때 40%) · 🔥 많이 쓰는 역할 · 보이는 능력치만</p>' : '') + body + '</div></div>'; };
    var ff = function (id, title, sub, fn) { return ezFold(id, title, sub, S.fo[id] ? (function () { try { return fn(); } catch (e) { Y.diag && Y.diag('tactic.fold.' + id, e); return '<p class="empty">이 칸을 그리지 못했어요.</p>'; } })() : ' '); };
        var main = function () { return '<div class="tl-main"><div class="tl-left">' + (CF.move ? pitch(t, E, ti, 1) : pitch(t, E, ti, 1).replace('class="tl-pwrap"', 'class="tl-pwrap no-move"')) + '<p class="tl-pcap">위 그림 = 지금 계획 <b>' + esc(t.form) + '</b> · 선수를 누르면 역할을 바꾸거나 다른 선수로 바꿔 볼 수 있어요</p>' + (function () { try { return clashHtml(tiClash(t, ti), 0); } catch (e) { return ''; } })() + (E.pinNo && E.pinNo.length ? '<p class="tl-pinno">💬 비서가 말한 ' + E.pinNo.map(function (x) { var r = E.rows.filter(function (y) { return y.s.id === x.sid; })[0]; return (x.side ? esc(Y.jos(x.n, '은', '는')) : esc(x.n)) + (x.side ? ' FM에서 이쪽(' + esc(r ? r.s.lab : x.sid) + ')을 안 뛰어서' : '보다 맞는 선수가 있어서') + ' ' + (r && r.cur ? esc(Y.lastName(r.cur.pl.name)) : '다른 선수') + '로 세웠어요'; }).join(' · ') + '</p>' : '') + '</div><div class="tl-right">' + (S.sel ? picker(d, t, E) : '') + ezWeak(d, t, E, CF.checks && !t.my ? C : []) + chatBox(d, s, E) + S.pitchTail + '</div></div>'; };
    var nav = pgNav(pg), EP = S.ezp || {};
    if (pg === 'mine') { fmtFetch(true); return '<div class="tl-wrap tl-pg-mine">' + nav + actualBoard(d) + minePage(d, s, t, E, C, ti, CF) + '</div>'; }
    if (pg === 'new') return '<div class="tl-wrap tl-pg-new">' + nav + String(EP.st1 || '').replace('<h3><i>1</i>시작할 전술 고르기</h3>', '<h3>새 전술 고르기<small>야고비 계획을 새로 만들어요 · FM 전술은 그대로예요</small></h3>') + pan + cmp + cmp3Html(d, s) + '</div>';
    if (pg === 'prep') return '<div class="tl-wrap tl-pg-prep">' + nav + (opp || '') + (lg || '') + rows() + '</div>';
    if (pg === 'rec') { var mh = ''; try { mh = mineHtml(d, s, t, E); } catch (e) { Y.diag && Y.diag('tactic.mine', e); } return '<div class="tl-wrap tl-pg-rec">' + nav + recentConceded(d) + mh + rows() + '<div class="te-folds">' + ff('rd', '역할 사전', '헷갈리는 역할 8쌍 1:1 비교 · 예전 이름(FM24 이전) → FM27 역할', function () { return Y.mods.tacsim ? Y.mods.tacsim.dict() : '<p class="empty">불러오는 중이에요…</p>'; }) + ff('gl', '용어 풀이', '맞는 정도 · 써 본 결과 · 의견 갈림 · 역할 줄임말', function () { return '<dl class="te-gl">' + EZ_GL.map(function (g) { return '<div><dt>' + g[0] + '</dt><dd>' + g[1] + '</dd></div>'; }).join('') + '</dl>'; }) + '</div></div>'; }
    // 바꿔 보기: the lab's plan (KPIs · what to change · into FM) with the board, the squad tabs and the full instructions
    // 바꿔 보기 (jacob 12-12 "전술 안에 내용이 많아 → 방처럼 나눠야"): three rooms of its own — 계획·피치 · 선수·역할 · 팀 지침
    var sub = S.tsub || (function () { try { return localStorage.getItem('yagobi.tl.sub') || 'plan'; } catch (e) { return 'plan'; } })(); if (['plan', 'squad', 'ti', 'edit', 'cmp'].indexOf(sub) < 0) sub = 'plan';
    var subNav = '<div class="tl-sub" role="tablist">' + [['plan', '① 계획 · 피치', '바꾸면 좋은 것 · FM에 넣기 · 움직임'], ['squad', '② 선수 · 역할', '자리별 선수 · 필요한 유형 · 역할 추천'], ['ti', '③ 팀 지침 전체', '공 있을 때 · 전환 · 공 없을 때'], ['edit', '✏️ 편집', 'FM 전술에서 시작 · 역할·지침 바꾸기'], ['cmp', '⚖️ 두 전술 비교', '다른 점만 · 27.2 메타와 닮음']].map(function (x) { return '<button type="button" role="tab" data-tlsub="' + x[0] + '" class="' + (sub === x[0] ? 'on' : '') + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>'; }).join('') + '</div>';
    var tuneHead = String(EP.head || '').replace(/<p class="te-guide">[\s\S]*?<\/p>/, '').replace('전술 연구실</span>', '야고비 계획 · FM 전술을 바꾸기 전에 여기서 시험해요</span>');
    var tuneBody = sub === 'edit' || sub === 'cmp' ? tlxHost(sub) : sub === 'squad' ? rows() : sub === 'ti' ? (function () { try { var CL = tiClash(t, ti); return '<div class="card">' + clashHtml(CL, 1) + (t.my ? myCard(t, E) : '') + resultMeters(t, E, ti) + tiCards(t, ti) + '</div>'; } catch (e) { Y.diag && Y.diag('tactic.tisub', e); return '<p class="empty">팀 지침을 그리지 못했어요.</p>'; } })()
      : '<div class="te-steps two">' + String(EP.st2 || '').replace('<i>2</i>', '<i>1</i>') + String(EP.st3 || '').replace('<i>3</i>', '<i>2</i>') + '</div>' + fmf + gd + cmp + main();
    var match = d.liveMatch && d.liveMatch.match, show = !(match && match.live && !match.done);
    if (show) fmtFetch(false);   // read the current snapshot even if tune was the initial page
    return '<div class="tl-wrap tl-pg-tune">' + nav + tuneHead + (show ? fmLoadCard(d, FMT.j, true) : '') + subNav + simultaneous + tuneBody + '</div>';
  }
  // ▶ the movement: base → with the ball → base → without it, by moving the nodes (no redraw)
  function setPos(v, glide) {
    v = Math.max(-100, Math.min(100, Math.round(+v || 0))); S.pos = v; var mode = modeOf(v), ph = phaseOf(v); S.mode = mode;
    var w = document.getElementById('view-tactic'); if (!w) return; var p = w.querySelector('.tl-pitch'); if (!p) return;
    p.className = 'tl-pitch m-' + mode + (glide ? '' : ' drag'); p.setAttribute('style', arrowVars(v));
    var mv0 = w.querySelector('.tl-mvs'); if (mv0) mv0.className = 'tl-mvs m-' + mode;
    var num = function (n, k) { var a = n.getAttribute(k); return a ? a.split(',').map(Number) : null; };
    [].forEach.call(p.querySelectorAll('.tl-node'), function (n) { var xy = lerpPos(num(n, 'data-b'), num(n, 'data-i'), num(n, 'data-o'), v, num(n, 'data-u')); n.style.left = xy[0] + '%'; n.style.top = xy[1] + '%'; });
    var r = w.querySelector('[data-tlscrub]'); if (r && +r.value !== v) r.value = v;
    [].forEach.call(w.querySelectorAll('[data-tlmode]'), function (b) { b.classList.toggle('on', b.getAttribute('data-tlmode') === ph); });
  }
  function applyMode(mode) { setPos(mode === 'ip' ? 100 : mode === 'bu' ? 50 : mode === 'oop' ? -100 : 0, true); }
  // ▶ 재생 slides the bar itself: 기본 → 공 있을 때 → 기본 → 공 없을 때, with a short hold at each end
  function play(on) {
    clearInterval(S.playT); S.play = !!on; var b = document.querySelector('[data-tlplay]'); if (b) { b.classList.toggle('on', S.play); b.textContent = S.play ? '⏸ 멈춤' : '▶ 움직임 보기'; }
    if (!on) return; var seq = [50, 100, 0, -100, 0], i = 0, hold = 0, v = S.pos || 0;   // tsim-v1: 기본 → 빌드업 → 마무리 → 기본 → 공 없을 때
    S.playT = setInterval(function () {
      if (!document.querySelector('#view-tactic.on .tl-pitch')) { play(false); return; }
      if (hold > 0) { hold--; return; } var to = seq[i], step = 4;
      v = Math.abs(to - v) <= step ? to : v + (to > v ? step : -step); setPos(v, false);
      if (v === to) { i = (i + 1) % seq.length; hold = to === 0 ? 6 : to === 50 ? 10 : 14; }
    }, 40);
  }
  function redraw() { var v = document.getElementById('view-tactic'), d = Y.state.data; if (!v || !d) return; var f = document.activeElement, val = f && f.hasAttribute && f.hasAttribute('data-tlin') ? f.value : null; v.innerHTML = html(d); try { if (Y.zeroMute) Y.zeroMute(v); } catch (e0) { } v._yagobiHtml = null; if (val != null) { var i = v.querySelector('[data-tlin]'); if (i) { i.value = val; i.focus(); } } var m = v.querySelector('.tl-msgs'); if (m) m.scrollTop = m.scrollHeight; }

  document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-tllt')) S.ltOpen = !!t.open; }, true);
  document.addEventListener('toggle', function (e) { var t = e.target, id = t && t.getAttribute && t.getAttribute('data-tlfo'); if (!id || !!S.fo[id] === !!t.open) return; if (t.open) S.fo[id] = 1; else delete S.fo[id]; foSave(); if (t.open) redraw(); }, true);   // tl-easy-v1: folders draw when opened
  document.addEventListener('change', function (e) {
    var el = e.target; if (el && el.getAttribute && el.getAttribute('data-tlcmpw')) { S.cmpWith = el.value; redraw(); return; }
    if (el && el.getAttribute && el.getAttribute('data-tscuse') && Y.mods.tacscore && Y.state.data) { var d0 = Y.state.data, s0 = load(d0); Y.mods.tacscore.change(TCA(), e, d0, s0); return; }
    if (el && el.getAttribute && el.getAttribute('data-tlkwf')) { S.kwF = el.value; redraw(); return; }
    if (el && el.getAttribute && el.getAttribute('data-tl3f')) { S.fxF = el.value; redraw(); return; }
    if (el && el.getAttribute && el.getAttribute('data-tl3adj')) { S.fxAdj = !!el.checked; redraw(); return; }
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-tlpi')) { piCheck(e.target); return; }
    var el = e.target; if (!el || !el.getAttribute || !el.getAttribute('data-tlpick')) return; var d = Y.state.data; if (!d) return; var s = load(d), k = el.getAttribute('data-tlpick'), v = el.value; if (!v) return;
    if (k === 'form') push(s, s.cur.my ? compose(s.cur.my.k, v, s.cur.st, s.cur.my.src) : newTactic(v, s.cur.plan ? 'press' : s.cur.st)); else if (k === 'st') push(s, newTactic(s.cur.form, v));
    else { var q = v.split('|'); if (q[0] === 'preset') push(s, q[1] === 'a' ? mineA() : mineB()); else if (s.saved[+q[1]]) push(s, JSON.parse(JSON.stringify(s.saved[+q[1]]))); }
    S.sel = null; save(d, s); redraw();
  });
  document.addEventListener('input', function (e) { var r = e.target; if (!r || !r.hasAttribute || !r.hasAttribute('data-tlscrub')) return; if (S.play) play(false); setPos(r.value, false); });
  // ── clicks ──
  // The instructions moved from a details folder to the tune subtab.
  // Follow the same path as the tab itself so it survives a redraw.
  document.addEventListener('click', function (e) {
    if (!e.target.closest?.('[data-tlclash]')) return;
    const v=document.getElementById('view-tactic');
    v?.querySelector('[data-tlsub="ti"]')?.click();
    v?.querySelector('.tl-clbox')?.scrollIntoView({block:'start',behavior:'smooth'});
  });   // ti-clash-v1
  document.addEventListener('click', function (e) {
    var v = document.getElementById('view-tactic'); if (!v || !v.contains(e.target)) return;
    var d = Y.state.data; if (!d) return; var s = load(d), b;
    if ((b = e.target.closest('[data-tlkwopen]'))) { S.kwOpen = b.getAttribute('data-tlkwopen') === '1'; if (S.kwOpen) { S.kw = s.cur.my ? s.cur.my.k.slice() : (S.kw || []); S.kwNote = ''; } redraw(); return; }
    if ((b = e.target.closest('[data-tlkw]'))) { var kid = b.getAttribute('data-tlkw'), cur = kwSel(s).slice(), cs = (S.kwS || []).slice(); S.kwH = (S.kwH || []).concat([[cur, cs]]).slice(-20); S.kwNote = ''; S.kwHeard = null;
      if (cur.indexOf(kid) >= 0) { if (KWI[kid].ti2 && cs.indexOf(kid) < 0) S.kwS = cs.concat([kid]); else { S.kw = cur.filter(function (x) { return x !== kid; }); S.kwS = cs.filter(function (x) { return x !== kid; }); } }
      else { S.kw = kwClean(cur.concat([kid])); var gone = cur.filter(function (x) { return S.kw.indexOf(x) < 0; }); if (gone.length) { var jo = Y.jos || function (w, a, b) { return w + a; }, gl = gone.map(function (x) { return KWI[x].n; }), last = gl[gl.length - 1]; S.kwNote = '‘' + KWI[kid].n + '’' + jo(KWI[kid].n, '과', '와').slice(KWI[kid].n.length) + ' 같이 쓸 수 없어서 ‘' + gl.join('’, ‘') + '’' + jo(last, '은', '는').slice(last.length) + ' 뺐어요'; } }
      redraw(); return; }
    if (e.target.closest('[data-tl3undo]')) { var h = (S.kwH || []).pop(); if (h) { S.kw = h[0]; S.kwS = h[1]; S.kwNote = ''; } redraw(); return; }
    if ((b = e.target.closest('[data-tl3pre]'))) { var pr = PRESETS[+b.getAttribute('data-tl3pre')]; if (pr) { S.kwH = (S.kwH || []).concat([[kwSel(s).slice(), (S.kwS || []).slice()]]).slice(-20); S.kw = kwClean(pr[1].map(function (x) { return x.replace(/^!/, ''); })); S.kwS = pr[1].filter(function (x) { return x.charAt(0) === '!'; }).map(function (x) { return x.slice(1); }); S.kwNote = '‘' + pr[0] + '’ 키워드를 골랐어요. 더 누르거나 빼서 다듬으세요.'; S.kwHeard = null; } redraw(); return; }
    if (e.target.closest('[data-tl3det]')) { var w0 = wayGet(); S.wayOpen = !(S.wayOpen != null ? S.wayOpen : w0 === 1); redraw(); if (S.wayOpen) { var pn0 = document.querySelector('#view-tactic .t3-pan'); if (pn0 && pn0.scrollIntoView) pn0.scrollIntoView({ block: 'nearest' }); } return; }
    if ((b = e.target.closest('[data-tlminev]'))) { S.mineV = b.getAttribute('data-tlminev'); redraw(); return; }
    if (Y.mods.tacscore && e.target.closest('.tsc') && Y.mods.tacscore.click(TCA(), e, d, s, s.cur)) return;
    if (e.target.closest('[data-tlmine]')) { if (pgGet() !== 'rec') { pgSet('rec'); redraw(); } setTimeout(function () { var c0 = document.querySelector('#view-tactic [data-tlminec]'); if (c0 && c0.scrollIntoView) c0.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); return; }
    if ((b = e.target.closest('[data-tsdict]'))) { var di = +b.getAttribute('data-tsdict'); if (Y.mods.tacsim) Y.mods.tacsim.dict(di); var was = !!S.fo.rd && pgGet() === 'rec'; S.fo.rd = 1; foSave(); pgSet('rec'); redraw();
      if (!was || !b.closest('[data-tlfo="rd"]')) setTimeout(function () { var f = document.querySelector('#view-tactic [data-tlfo="rd"]'); if (f && f.scrollIntoView) f.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 60); return; }
    if ((b = e.target.closest('[data-tlfoall]'))) { var on0 = b.getAttribute('data-tlfoall') === '1'; ['ti', 'run', 'rows', 'opp', 'rd', 'gl'].forEach(function (k) { if (on0) S.fo[k] = 1; else delete S.fo[k]; }); foSave(); redraw(); return; }
    if ((b = e.target.closest('[data-tl3way]'))) { var wv = +b.getAttribute('data-tl3way'); if (b.tagName === 'BUTTON' && wv === wayGet()) S.wayOpen = !(S.wayOpen != null ? S.wayOpen : wv === 1); else { waySet(wv); S.wayOpen = b.tagName === 'TR' ? true : null; } redraw(); if (b.tagName === 'TR') { var pn = document.querySelector('#view-tactic .t3-pan'); if (pn && pn.scrollIntoView) pn.scrollIntoView({ block: 'nearest' }); } return; }
    if ((b = e.target.closest('[data-tl3rc]'))) { var q4 = b.getAttribute('data-tl3rc').split('|'), t4 = newTactic(q4[0], q4[1]), E4 = evaluate(d, t4), r4 = E4.rows.filter(function (x) { return x.s.id === q4[2]; })[0]; if (r4) toRecruit(d, rcText(r4, E4.team)); return; }
    if (e.target.closest('[data-tl3diff]')) { S.fxDiff = !S.fxDiff; redraw(); return; }
    var lvB = e.target.closest('[data-tl3lv]'); if (lvB && !lvB.disabled) { try { var lk = lvB.getAttribute('data-tl3lv'); if (lk === 'auto') localStorage.removeItem(fxLvKey(d)); else localStorage.setItem(fxLvKey(d), lk); } catch (e2) { } S.mm = null; redraw(); return; }
    if (e.target.closest('[data-tl3fx]')) { var F5 = fxBuild(d, fxForm(s), S.fxAdj !== false), t5 = JSON.parse(JSON.stringify(F5.t)); t5.t = Date.now(); push(s, t5); S.sel = null; s.chat.push({ w: 'co', t: '많이 쓰는 지침으로 <b>' + esc(t5.name) + '</b>을 만들었어요.' + (F5.ch.length ? ' 우리 선수가 못 버티는 ' + F5.ch.length + '줄은 맞춰 바꿨어요.' : '') }); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tloffer]'))) { if (s.offer && s.offer.id === b.getAttribute('data-tloffer')) { var t6 = s.offer.t; t6.t = Date.now(); push(s, t6); delete s.offer; S.sel = null; s.chat.push({ w: 'co', t: '<b>' + esc(t6.name) + '</b>을 전술판에 넣었어요. ↩ 되돌리기로 취소할 수 있어요.' }); save(d, s); redraw(); } else Y.toast('ℹ️', '지난 제안이에요', '비서에게 다시 물어봐 주세요'); return; }
    if (e.target.closest('[data-tlkwclr]')) { S.kw = []; S.kwNote = ''; redraw(); return; }
    if (e.target.closest('[data-tlkwgo]')) { var ks = kwClean(S.kw || []); if (!ks.length) return; var fm = S.kwF === 'auto' ? kwForm(d, ks, s.cur.st) : FORMS[S.kwF] ? S.kwF : s.cur.form; push(s, compose(ks, fm, s.cur.st, 'chip', S.kwS)); S.sel = null; S.kwOpen = false; S.kwH = []; var Ek = evaluate(d, s.cur), Ak = myAdvice(s.cur, Ek); s.chat.push({ w: 'co', t: '<b>' + esc(ro(ks.map(function (id) { return KWI[id].n; }).join(' · '))) + '</b> ' + fm + ' 전술을 만들었어요 (바탕 ' + STYLES[s.cur.st].n + '). ' + (Ak.length || Ek.weak.length ? '선수단과 안 맞는 곳은 🎨 카드에 조언으로만 적어 뒀어요.' : '선수단과 부딪히는 곳은 없어요.') }); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlmyti]'))) { var q3 = b.getAttribute('data-tlmyti').split('|'), L3 = s.cur.ti && s.cur.ti[q3[0]]; if (L3) { var row3 = L3.filter(function (x) { return x[0] === q3[1]; })[0]; if (row3) { row3[1] = q3[2]; row3[4] = 'adv'; } else L3.push([q3[1], q3[2], null, null, 'adv']); S.ezNote = '계획에 넣었어요 ✓ FM에는 ③에서 옮겨요'; save(d, s); redraw(); } return; }
    if ((b = e.target.closest('[data-tlform]'))) { var f = b.getAttribute('data-tlform'); push(s, newTactic(f, s.cur.st)); S.sel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlst]'))) { push(s, newTactic(s.cur.form, b.getAttribute('data-tlst'))); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlrec]'))) { var p = b.getAttribute('data-tlrec').split('|'); push(s, newTactic(p[0], p[1])); S.sel = null; s.chat.push({ w: 'co', t: '<b>' + p[0] + ' ' + STYLES[p[1]].n + '</b>으로 바꿨어요.' }); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlpreset]'))) { push(s, b.getAttribute('data-tlpreset') === 'a' ? mineA() : mineB()); S.sel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tlload]'))) { var x = s.saved[+b.getAttribute('data-tlload')]; if (x) { push(s, JSON.parse(JSON.stringify(x))); S.sel = null; save(d, s); redraw(); } return; }
    if (e.target.closest('[data-tlsave]')) { var c = JSON.parse(JSON.stringify(s.cur)); s.saved = s.saved.filter(function (y) { return y.name !== c.name; }); s.saved.unshift(c); s.saved = s.saved.slice(0, 3); save(d, s); Y.toast('💾', '전술을 저장했어요', c.name + ' · 최근 3개까지 남아요'); redraw(); return; }
    if (e.target.closest('[data-tlundo]')) { if (s.prev) { var t0 = s.cur; s.cur = s.prev; s.prev = t0; save(d, s); redraw(); } return; }
    if ((b = e.target.closest('[data-tlck]'))) { var ck = b.getAttribute('data-tlck'), G0 = gkGet(d, s.cur); if (ck === '__reset') G0.on = {}; else if (G0.on[ck]) delete G0.on[ck]; else G0.on[ck] = 1; Y.saveJson(gkKey(d, s.cur), G0); redraw(); return; }
    if ((b = e.target.closest('[data-tlfmck]'))) { var fk = b.getAttribute('data-tlfmck'); if (S.fmf) { var fo = S.fmf.on || (S.fmf.on = {}); if (fk === '__reset') S.fmf.on = {}; else if (fo[fk]) delete fo[fk]; else fo[fk] = 1; } redraw(); return; }
    if ((b = e.target.closest('[data-tlfmf]'))) { if (b.getAttribute('data-tlfmf') === '0') { S.fmf = null; redraw(); return; } S.fmf = { st: 'send', name: '' }; redraw(); fmfShow(); Y.loadMod('taclib', function () { try { fmfSend(); } catch (er) { if (Y.diag) Y.diag('tactic.fmf', er); try { console.warn('tactic.fmf', er); } catch (e2) { } S.fmf = { st: 'fail', msg: '파일 목록을 못 읽었어요' }; redraw(); } }); return; }
    if ((b = e.target.closest('[data-tlguide]'))) { S.guide = b.getAttribute('data-tlguide') !== '0'; redraw(); return; }
    if (e.target.closest('[data-tlcopy]')) { var E0 = evaluate(d, s.cur), txt = guide(s.cur, E0, tiOf(s.cur, E0)).join('\n'); var ok = function () { Y.toast('📋', '복사했어요', 'FM 옆에 메모로 띄워 두고 따라 하세요'); }, old = function () { try { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta); ta.select(); var r = document.execCommand('copy'); ta.remove(); if (r) ok(); else Y.toast('⚠️', '복사하지 못했어요', '글을 직접 골라 복사해 주세요'); } catch (er2) { } };
      try { navigator.clipboard.writeText(txt).then(ok, old); } catch (er) { old(); } return; }
    if ((b = e.target.closest('[data-tlrr]'))) { var q0 = b.getAttribute('data-tlrr').split('|'); if (s.cur.roles[q0[0]]) { s.prev = JSON.parse(JSON.stringify(s.cur)); s.cur.roles[q0[0]][q0[1]] = q0[2]; if (!/ · 수정$/.test(s.cur.name)) s.cur.name += ' · 수정'; if (s.use && s.use.name === s.cur.name.replace(/ · 수정$/, '')) s.use.name = s.cur.name; save(d, s); redraw(); } return; }
    if ((b = e.target.closest('[data-tlrole]'))) { var q = b.getAttribute('data-tlrole').split('|'); if (S.sel && s.cur.roles[S.sel]) { s.prev = JSON.parse(JSON.stringify(s.cur)); s.cur.roles[S.sel][q[0]] = q[1]; if (!/ · 수정$/.test(s.cur.name)) s.cur.name += ' · 수정'; if (s.use && s.use.name === s.cur.name.replace(/ · 수정$/, '')) s.use.name = s.cur.name; save(d, s); redraw(); } return; }
    if ((b = e.target.closest('[data-tlsel]'))) { S.sel = b.getAttribute('data-tlsel') || null; redraw(); return; }
    if (e.target.closest('[data-tlold]')) { S.chatOld = !S.chatOld; redraw(); return; }
    if (e.target.closest('[data-tlcancel]')) { if (s.pend) { s.late = s.pend; delete s.pend; S.pend = null; s.chat.push({ w: 'co', t: '(기다리기를 멈췄어요. 다시 물어봐 주세요.)' }); save(d, s); } redraw(); return; }
    if ((b = e.target.closest('[data-tlsay]'))) { if (!s.pend) talk(d, b.getAttribute('data-tlsay')); else redraw(); return; }
    if ((b = e.target.closest('[data-tlrc]'))) { var E0 = evaluate(d, s.cur), r0 = E0.rows.filter(function (x) { return x.s.id === b.getAttribute('data-tlrc'); })[0]; if (r0) toRecruit(d, rcText(r0, E0.team)); return; }
    if (e.target.closest('[data-tlcfg]')) { try { Y.openSettings('tactic'); } catch (er) { } return; }
    if (e.target.closest('[data-tlon]')) { try { Y.tacSet('on', 1); } catch (er) { } redraw(); return; }
    if ((b = e.target.closest('[data-tlext]'))) { var k = b.getAttribute('data-tlext'), tr = b.closest('[data-tlslot]'), dk = tr ? dkOfSlot(tr.getAttribute('data-tlslot')) : null; try { if (k.charAt(0) === 'y') Y.go('youth'); else if (dk && Y.scStore) { var SS = Y.scStore(d); SS.form = 'lab'; Y.scSave(d, SS); Y.state.scS = SS; Y.state.scSlot = dk; Y.state.scTab = 'rank'; Y.state.scMore = false; Y.go('scout'); if (Y.renderScout) Y.renderScout(d); } else Y.scOpen(k); } catch (er) { try { Y.scOpen(k); } catch (e2) { } } return; }
    if ((b = e.target.closest('[data-tlmode]'))) { play(false); applyMode(b.getAttribute('data-tlmode')); return; }
    if (e.target.closest('[data-tlscrub]')) return;
    if ((b = e.target.closest('[data-tllay]'))) { var ly = b.getAttribute('data-tllay'); S.lay = S.lay === ly ? null : ly; if (S.lay && S.play) play(false); redraw(); return; }
    if ((b = e.target.closest('[data-tlzph]'))) { S.zph = b.getAttribute('data-tlzph'); redraw(); return; }
    if ((b = e.target.closest('[data-tlsubm]'))) { S.subm = b.getAttribute('data-tlsubm'); redraw(); return; }
    if ((b = e.target.closest('[data-tlzone]')) && !e.target.closest('[data-tlslot]')) { var zq = b.getAttribute('data-tlzone').split(',').map(Number), Ez = evaluate(d, s.cur), zz = zones(Ez, S.zph).filter(function (z) { return z.ri === zq[0] && z.ci === zq[1]; })[0], wz = zz && zz.rows.filter(function (r) { return r.cur; }).sort(function (a, c) { return zval(a, S.zph) - zval(c, S.zph); })[0]; if (wz) { S.sel = wz.s.id; redraw(); } return; }
    if ((b = e.target.closest('[data-tlcmp]'))) { S.cmp = b.getAttribute('data-tlcmp') === '1'; redraw(); return; }
    if ((b = e.target.closest('[data-tlpickc]'))) { var oc = cmpGet(s, b.getAttribute('data-tlpickc')); if (oc) { push(s, oc); S.cmp = false; S.sel = null; save(d, s); redraw(); window.scrollTo(0, 0); } return; }
    if ((b = e.target.closest('[data-tlab]'))) { try { Y.tacSet('ab', +b.getAttribute('data-tlab')); } catch (er) { } S.cfg = null; redraw(); return; }
    if (e.target.closest('[data-tlplay]')) { play(!S.play); return; }
    // 📒 라인업 북
    if ((b = e.target.closest('[data-lbc]'))) { bkOf(s).cur = b.getAttribute('data-lbc'); S.lbSel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-lbinfo]'))) { e.preventDefault(); pfShow(b, !(PF.pin && PF.key === b.getAttribute('data-lbinfo'))); if (PF.pin === false) pfHide(0); return; }
    if ((b = e.target.closest('[data-lbrm]'))) { delete bkOf(s)[bkOf(s).cur].xi[b.getAttribute('data-lbrm')]; S.lbSel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-lbrmb]'))) { bkOf(s)[bkOf(s).cur].bench.splice(+b.getAttribute('data-lbrmb'), 1); S.lbSel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-lbslot]'))) { var c1 = bkOf(s).cur, id1 = b.getAttribute('data-lbslot'); S.lbSel = S.lbSel && S.lbSel.t === 'xi' && S.lbSel.id === id1 ? null : { c: c1, t: 'xi', id: id1 }; S.lbSort = null; S.lbDir = null; redraw(); return; }
    if ((b = e.target.closest('[data-lbb]'))) { var i1 = +b.getAttribute('data-lbb'); S.lbSel = S.lbSel && S.lbSel.t === 'b' && S.lbSel.i === i1 ? null : { c: bkOf(s).cur, t: 'b', i: i1 }; redraw(); return; }
    if ((b = e.target.closest('[data-lbn]'))) { var o1 = bkOf(s)[bkOf(s).cur]; o1.n = Math.max(3, Math.min(15, o1.n + +b.getAttribute('data-lbn'))); o1.bench = o1.bench.slice(0, o1.n); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-lbcol]'))) { var c2 = b.getAttribute('data-lbcol'); if (S.lbSort === c2) S.lbDir = -(S.lbDir || 1); else { S.lbSort = c2; S.lbDir = c2 === 'pos' || c2 === 'age' || c2 === 'ctr' ? 1 : -1; } redraw(); return; }
    if (e.target.closest('[data-lbauto]')) { var k1 = bkOf(s).cur; bkAuto(d, s, k1, bkTac(s.cur, k1)); S.lbSel = null; save(d, s); redraw(); return; }
    if (e.target.closest('[data-lbclear]')) { var o2 = bkOf(s)[bkOf(s).cur]; o2.xi = {}; o2.bench = []; o2.auto = 'clear'; S.lbSel = null; save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-lbfrom]'))) { var bk1 = bkOf(s), src = bk1[b.getAttribute('data-lbfrom')], dst = bk1[bk1.cur]; dst.xi = JSON.parse(JSON.stringify(src.xi)); dst.bench = src.bench.slice(0, dst.n); save(d, s); redraw(); return; }
    if (e.target.closest('[data-lbcopy]')) { var txt1 = bookCopy(d, s), ok1 = function () { Y.toast('📋', '복사했어요', 'FM 선발 명단 화면 옆에 띄워 두고 넣으세요', false); }; try { navigator.clipboard.writeText(txt1).then(ok1, ok1); } catch (er) { } return; }
    if (e.target.closest('[data-lbfm]')) return;
    if ((b = e.target.closest('[data-lbput]'))) { bookPut(d, s, b.getAttribute('data-lbput')); save(d, s); redraw(); return; }
    if ((b = e.target.closest('[data-tltab]'))) { S.tab = b.getAttribute('data-tltab'); redraw(); return; }
    if ((b = e.target.closest('[data-tlsub]'))) { S.tsub = b.getAttribute('data-tlsub'); try { localStorage.setItem('yagobi.tl.sub', S.tsub); } catch (e2) { } S.sel = null; if (Y.mods.tlxui) Y.mods.tlxui.st.msg = null; redraw(); return; }
    if ((b = e.target.closest('[data-tlslotv]'))) { var sv = +b.getAttribute('data-tlslotv'); S.slotView = sv === slotAct(FMT.j) ? null : sv; S.sel = null; redraw(); return; }   // tl-slotv-v1: look only
    if ((b = e.target.closest('[data-tlpg]'))) { pgSet(b.getAttribute('data-tlpg')); S.sel = null; redraw(); var w0 = document.getElementById('view-tactic'); if (w0) window.scrollTo(0, 0); return; }   // my-tac-v1 · pg-top-v1: the page opens from the very top, tabs and all
    if (e.target.closest('[data-tlfmuse]')) { if (S.mineT) { var tq = null; try { tq = fmToTpl(d, S.mineJ || FMT.j); } catch (e2) { Y.diag && Y.diag('tactic.fmuse', e2); tq = null; } if (!tq) { pgSet('tune'); redraw(); return; } tq = JSON.parse(JSON.stringify(tq)); delete tq.fm; delete tq.fmLab; delete tq.fmMiss; delete tq.fmXY; delete tq.fmShape; delete tq.fmNear; if (!tq.mind || /^\d+$/.test(String(tq.mind))) delete tq.mind; else tq.mind = fmMind(tq.mind); fixRoles(tq); tq.own = 1; tq.name = (tq.name || 'FM 전술') + ' (FM에서)'; tq.t = Date.now(); push(s, tq); save(d, s); } pgSet('tune'); S.sel = null; redraw(); return; }
    if ((b = e.target.closest('[data-tltw]'))) { var tw = b.getAttribute('data-tltw').split('|'); if (twApply(d, s, tw[0], tw[1])) Y.toast('🆚', tw[0] + ' → ' + tw[1], '전술판에 넣었어요 · ↩ 되돌리기로 취소'); redraw(); return; }
    if (e.target.closest('[data-tloppbook]')) { var g9 = (d.next || [])[0], c9 = JSON.parse(JSON.stringify(s.cur)); c9.name = (g9 ? g9.opp + '전 · ' : '') + String(c9.name || '전술').replace(/^.+?전 · /, ''); s.saved = s.saved.filter(function (y) { return y.name !== c9.name; }); s.saved.unshift(c9); s.saved = s.saved.slice(0, 3); save(d, s); S.tab = 'book'; Y.toast('📒', '상대 맞춤 플랜을 저장했어요', c9.name + ' · 라인업 북에서 대회별 명단과 같이 쓰세요'); redraw(); return; }
    if ((b = e.target.closest('[data-tlplanb]'))) { planB(d, s, b.getAttribute('data-tlplanb')); redraw(); return; }
    if ((b = e.target.closest('[data-tlplan]'))) { push(s, planOf(s.cur, b.getAttribute('data-tlplan'))); S.sel = null; save(d, s); redraw(); window.scrollTo(0, 0); return; }
    if ((b = e.target.closest('[data-tlopp]'))) { var o = b.getAttribute('data-tlopp').split('|'), g = (d.next || [])[0]; push(s, newTactic(o[0], o[1], (g ? g.opp + '전 ' : '') + o[0] + ' ' + STYLES[o[1]].n)); S.sel = null; s.chat.push({ w: 'co', t: (g ? esc(g.opp) + '전에 맞춰 ' : '') + '<b>' + o[0] + ' ' + STYLES[o[1]].n + '</b>으로 짜 봤어요.' }); save(d, s); redraw(); return; }
    if (e.target.closest('[data-tluse]')) { var n0 = s.cur.name, same = s.use && s.use.name === n0; if (!same) { s.use = { name: n0, from: String(d.gameDate || '').slice(0, 10), base: s.use && s.use.form === s.cur.form ? 40 : 0, form: s.cur.form, lab: n0 }; save(d, s); Y.toast('✅', 'FM에서 쓰는 전술로 표시했어요', n0 + ' · 오늘부터 경기가 성적표에 쌓여요'); } S.tab = 'card'; redraw(); return; }
    if (e.target.closest('[data-tlpi-box]')) return;
    if ((b = e.target.closest('[data-tlslot]')) && !e.target.closest('[data-pid]')) { var id = b.getAttribute('data-tlslot'); S.sel = S.sel === id ? null : id; redraw(); return; }
  });
  // 📒 라인업 북: the FM name of a lineup, and the squad list's columns dragged into the manager's own order (like FM)
  document.addEventListener('change', function (e) { var i = e.target.closest && e.target.closest('[data-lbfm]'), d = Y.state.data; if (!i || !d) return; var s = load(d), o = bkOf(s)[i.getAttribute('data-lbfm')]; if (!o) return; o.fm = String(i.value || '').trim().slice(0, 24); save(d, s); redraw(); });
  document.addEventListener('dragstart', function (e) { var h = e.target.closest && e.target.closest('[data-lbcol]'); if (!h) return; S.lbDrag = h.getAttribute('data-lbcol'); try { e.dataTransfer.setData('text/plain', S.lbDrag); e.dataTransfer.effectAllowed = 'move'; } catch (er) { } });
  document.addEventListener('dragover', function (e) { if (S.lbDrag && e.target.closest && e.target.closest('[data-lbcol]')) e.preventDefault(); });
  document.addEventListener('drop', function (e) {
    var h = e.target.closest && e.target.closest('[data-lbcol]'), d = Y.state.data, from = S.lbDrag; S.lbDrag = null; if (!h || !d || !from) return; e.preventDefault();
    var to = h.getAttribute('data-lbcol'); if (to === from) return; var s = load(d), bk = bkOf(s), c = bk.cols.filter(function (x) { return x !== from; }); c.splice(c.indexOf(to) + (bk.cols.indexOf(from) < bk.cols.indexOf(to) ? 1 : 0), 0, from); bk.cols = c; save(d, s); redraw();
  });
  document.addEventListener('submit', function (e) { var f = e.target.closest && e.target.closest('.t3-q'); if (!f) return; e.preventDefault(); var i = f.querySelector('input'), d = Y.state.data; if (!d || !i) return; var ids = parseKw(i.value); if (!i.value.trim()) return; var s = load(d), cur = kwSel(s).slice(); S.kwH = (S.kwH || []).concat([[cur, (S.kwS || []).slice()]]).slice(-20); S.kw = kwClean(cur.concat(ids)); S.kwHeard = ids; var o = parseText(i.value); if (o.form) S.kwF = o.form; i.value = ''; redraw(); });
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
      '.tl-slots small{color:var(--faint);font-weight:800;margin-right:2px}.tl-mind,.tl-chip{font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;border:1px solid rgba(var(--uic5_14_1r, 63, 191, 127), .45);color:var(--uic5_17_1, #7fe0ad)}.tl-chip{border-color:rgba(var(--acc-rgb),.45);color:var(--acc)}',
      '.tl-main{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(340px,.85fr);gap:14px;align-items:start}.tl-left,.tl-right{display:grid;gap:14px;min-width:0}',
      '.tm-load,.tm-phases{box-sizing:border-box;font-variant-numeric:tabular-nums}.card.tm-load,.tm-phases>div>div{background:var(--panel);color:var(--ink);border:1px solid var(--line);box-shadow:none;border-radius:6px}',
      '.card.tm-load{width:100%;max-width:360px;padding:12px}.tm-load h3{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px;margin:0 0 8px;font-size:14px}.tm-load h3 small{margin-left:auto;font-size:11px;color:var(--faint)}',
      '.tm-levels{display:flex;flex-wrap:wrap;gap:10px}.tm-levels>div{flex:1 1 114px;box-sizing:border-box;background:var(--soft);border:1px solid var(--line);border-radius:4px;padding:8px 10px;font-size:11px;color:var(--muted)}.tm-levels b{display:block;color:var(--ink);font-size:20px;font-weight:800;line-height:1.15;margin:4px 0 6px}',
      '.tm-levels>div>div{display:flex;gap:3px}.tm-levels i{flex:1;height:6px;border-radius:1px;overflow:hidden;background:var(--line)}.tm-levels u{display:block;height:100%}.tm-levels .ef-power u{background:var(--ef-warn,#e8a33d)}.tm-levels .ef-complexity u{background:var(--ef-blue,#5b9bd5)}',
      '.tm-pcts{margin-top:8px}.tm-pcts>span{display:flex;justify-content:space-between;gap:8px;padding:5px 0;border-top:1px solid var(--line);font-size:12px;color:var(--muted)}.tm-pcts b{color:var(--ink)}.tm-load .te-link{margin-top:8px;font-size:12px}',
      '.tm-phases{grid-column:1/-1;min-width:0;max-width:1120px}.tm-phases>div{display:flex;gap:10px;overflow-x:auto}.tm-phases>div>div{box-sizing:border-box;flex:1 0 130px;min-width:0;max-width:216px;padding:7px}',
      '.tm-phases b{display:flex;justify-content:space-between;align-items:center;gap:3px;word-break:keep-all;letter-spacing:-.02em;font-size:11.5px}.tm-phases em{flex:none;border-radius:3px;font-size:11px;line-height:18px;font-weight:600;font-style:normal;background:var(--soft);color:var(--muted);padding:0 3px}',
      '.tm-phases span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted);font-size:12px;line-height:1.55}.tm-phases [tabindex]:focus{outline:1px solid var(--acc);outline-offset:-1px}.tm-phases [tabindex]:focus span{white-space:normal;overflow-wrap:anywhere}',
      '.tm-phases svg{display:block;width:100%;height:auto;aspect-ratio:100/60;background:repeating-linear-gradient(90deg,#143321 0 10%,#173a25 10% 20%);border-radius:4px;margin:7px 0}.tm-phases small{display:block;color:var(--faint);font-size:11.5px;margin-top:6px}',
      '.ef-p7{display:flex;align-items:center;flex-wrap:wrap;gap:4px;margin-top:4px;max-width:400px}.ef-p7 select{max-width:100%;font-size:12px}.ef-p7:has(.ef-lock-tag) select{color:var(--faint)}.ef-p7 small{font-size:11px;color:var(--muted)}',
      '.ef-p7 .ef-lock-tag{box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;font-size:11px;font-weight:700;line-height:1;height:20px;padding:0 7px;border:1px solid currentColor;border-radius:4px;color:var(--ef-warn,#e8a33d);background:color-mix(in srgb,currentColor 10%,var(--panel))}',
      /* my-tac-v1: five pages + 내 전술 (FM) */
      '.tl-pgn{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.tl-pgn>button[data-tlpg]{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:7px 15px;font-size:13px;font-weight:800;color:var(--muted)}.tl-pgn>button[data-tlpg].on{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#fff)}.tl-pgn>span{margin-left:auto;font-size:12px;color:var(--faint)}.tl-pgn .tl-hcfg{padding:5px 9px}',
      '.tm-head{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(200px,240px);gap:12px 20px;align-items:center}.tm-src{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;color:var(--ok,#3fc47f)}.tm-src i{width:7px;height:7px;border-radius:50%;background:currentColor}.tm-src.wait{color:var(--warn)}',
      '.tm-ttl h2{margin:2px 0 6px;font-size:21px;line-height:1.2}.tm-facts{display:flex;flex-wrap:wrap;gap:6px;margin:0}.tm-facts span{background:var(--soft);border-radius:6px;padding:3px 8px;font-size:12.5px;color:var(--muted)}.tm-facts b{color:var(--ink)}',
      '.tm-slots{display:flex;gap:6px}.tm-slot{border:1px solid var(--line);border-radius:8px;padding:5px 10px;background:var(--soft);font-size:12.5px;font-weight:700;line-height:1.25;max-width:190px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tm-slot small{display:block;color:var(--faint);font-size:11px;font-weight:700}.tm-slot.on{border-color:var(--acc);box-shadow:inset 0 0 0 1px var(--acc)}.tm-slot.empty{color:var(--faint);border-style:dashed;font-weight:600}',
      '.tm-slotw{display:grid;gap:4px;min-width:0}.tm-slotw .tm-slot{flex:0 1 auto;min-width:92px}button.tm-slot{text-align:left;color:var(--ink);cursor:pointer;font-family:inherit}button.tm-slot:hover{border-color:var(--acc)}.tm-slot.sv{border-color:var(--warn);border-style:dashed;background:rgba(227,166,64,.14);box-shadow:inset 0 0 0 1px var(--warn)}.tm-slot.nogo{color:var(--muted)}.tm-slot.nogo small{color:var(--warn)}.tm-sloth{font-size:11px;color:var(--faint)}.tm-src.past{color:var(--warn)}.tm-src .te-link{font-size:12px;margin-left:4px}',
      '.tm-fam>div{display:flex;justify-content:space-between;align-items:baseline;font-size:12.5px;color:var(--muted)}.tm-fam em{font-style:normal;color:var(--faint);font-size:11px}.tm-fam b{font-size:18px}.tm-fam small{display:block;font-size:11.5px;color:var(--faint)}.tm-bar{display:block;height:8px;border-radius:4px;background:var(--soft);overflow:hidden;margin:4px 0}.tm-bar u{display:block;height:100%;background:var(--ok,#3fc47f)}.tm-bar u.warn{background:var(--warn)}',
      '.tm-ti h3,.tm-say h3{margin:0 0 6px}.tm-ti h4{margin:9px 0 2px;font-size:12px;color:var(--acc)}.tm-ti h4:first-of-type{margin-top:0}.tm-tig .unk b{color:var(--faint);font-weight:600}.tm-tig{display:grid;grid-template-columns:repeat(2,minmax(0,300px));column-gap:28px}.tm-tig>div{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px solid var(--line);font-size:12.5px}.tm-tig span{color:var(--muted)}.tm-tig b{text-align:right;font-weight:700}.tm-tig .sug b::after{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--warn);margin-left:6px;vertical-align:middle}',
      '.tm-say{display:grid;gap:6px}.tm-sr{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;background:var(--soft);border-radius:8px;padding:7px 10px;font-size:12.5px}.tm-tag{font-size:11px;font-weight:800;border-radius:5px;padding:2px 7px;white-space:nowrap}.tm-tag.g{background:rgba(63,196,127,.16);color:var(--ok,#3fc47f)}.tm-tag.w{background:rgba(227,166,64,.16);color:var(--warn)}.tm-tag.i{background:rgba(var(--acc-rgb),.16);color:var(--acc)}',
      '.tm-row3{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}.tm-plan{display:inline-block;font-size:12px;font-weight:900;color:var(--warn);border:1px solid currentColor;border-radius:6px;padding:1px 7px;margin-right:8px;vertical-align:middle}.tl-pcap.tm-warn{color:var(--warn)}.tm-row3 h3{margin:0 0 8px}.tm-fb{display:grid;grid-template-columns:112px minmax(0,1fr) 30px;gap:8px;align-items:center;font-size:12.5px}.tm-fb span{color:var(--muted)}.tm-fb b{text-align:right}.tm-fb .tm-bar{margin:0}',
      '.tm-mini{display:grid;grid-template-columns:1fr 1fr;gap:6px;text-align:center}.tm-mini>div{background:var(--soft);border-radius:8px;padding:6px}.tm-mini b{display:block;font-size:18px}.tm-mini small,.tm-fine{color:var(--faint);font-size:11.5px}.tm-res,.tm-next{display:grid;gap:6px;align-content:start}.tm-res>button,.tm-next>button{justify-self:start}.tm-next p{margin:0}',
      '.tl-scrub{grid-template-columns:auto auto 1fr auto!important}.tl-scrub .tl-play{grid-row:1/3;align-self:stretch;border:1px solid var(--acc);background:var(--acc);color:var(--on-acc,#fff);border-radius:10px;font-size:14px;font-weight:900;padding:0 16px;white-space:nowrap;cursor:pointer}.tl-scrub .tl-play:not(.on){box-shadow:0 0 0 3px rgba(var(--acc-rgb),.22)}.tl-scrub .tl-play.on{background:var(--soft);color:var(--ink);border-color:var(--line)}.tl-scrub small{grid-column:2/-1!important}.tl-lays{display:flex;gap:6px;flex-wrap:wrap}.tl-sub{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}@media(max-width:1400px){.tl-sub{grid-template-columns:repeat(3,minmax(0,1fr))}}.tl-sub button{display:grid;gap:2px;text-align:left;border:1px solid var(--line);background:var(--panel);border-radius:10px;padding:8px 12px;cursor:pointer;color:var(--muted)}.tl-sub button b{font-size:13.5px;color:var(--ink)}.tl-sub button small{font-size:11.5px;color:var(--faint)}.tl-sub button.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset;background:rgba(var(--acc-rgb),.1)}@media(max-width:1100px){.tl-sub{grid-template-columns:1fr}}.tl-lays>button{border:1px solid var(--line);background:var(--panel);border-radius:8px;padding:6px 10px;font-size:12.5px;font-weight:800;color:var(--ink);cursor:pointer;margin:0}.tl-lays>button.on{background:var(--acc);color:var(--on-acc,#fff);border-color:var(--acc)}.te-steps.two>.te-step:last-child{grid-column:auto}.tl-pg-mine .tl-pitch.m-base .a-ip{opacity:.6}.te-steps.two{grid-template-columns:minmax(0,1.2fr) minmax(0,.8fr)}',
      '@media (max-width:1400px){.tm-head{grid-template-columns:minmax(0,1fr) minmax(190px,220px)}.tm-slotw{grid-column:1/-1;order:3}}@media (max-width:1100px){.tm-row3{grid-template-columns:1fr}.te-steps.two{grid-template-columns:1fr}.tl-pgn>span{display:none}.tm-tig{grid-template-columns:1fr}}',
      '.tl-pitch{position:relative;aspect-ratio:100/112;min-height:0;border-radius:14px;background:repeating-linear-gradient(180deg,var(--uin13, #17402c) 0 9%,var(--uic5_7_0, #1a4831) 9% 18%);border:1px solid var(--uic5_8_0, #24593f);overflow:hidden}',
      '.tl-pitch svg{position:absolute;inset:0;width:100%;height:100%}.tl-pitch .ln{fill:none;stroke:rgba(255,255,255,.22);stroke-width:.35;vector-effect:non-scaling-stroke}',
      '.tl-node{position:absolute;transform:translate(-50%,-34%);display:grid;justify-items:center;gap:1px;background:none;border:0;padding:0;width:19%;color:#fff;text-align:center}',
      '.tl-dot{position:relative;width:37px;height:37px;border-radius:50%;background:var(--uin38, #e9eef5);border:2.5px solid var(--uic5_14_1, #3fbf7f);display:grid;place-items:center;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.35)}',
      '.tl-dot img.face,.tl-dot .initials{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;font-size:13px;display:grid;place-items:center;color:var(--uin12, #24303f);font-weight:800}',
      '.tl-dot b{white-space:nowrap;position:absolute;bottom:-1px;left:50%;transform:translateX(-50%);font-size:8.5px;font-weight:900;background:rgba(var(--uin7r, 10, 16, 24), .85);color:#fff;padding:0 4px;border-radius:5px;line-height:12px}',
      '.tl-node.hi .tl-dot{border-color:var(--uic5_14_1, #3fbf7f)}.tl-node.ok .tl-dot{border-color:var(--uic4_16_2, #9bd35a)}.tl-node.mid .tl-dot{border-color:var(--uic3_16_1, #f0b23c)}.tl-node.lo .tl-dot,.tl-node.na .tl-dot{border-color:var(--uic1_13_2, #e5604f)}.tl-node.sel .tl-dot{box-shadow:0 0 0 3px rgba(var(--acc-rgb),.9),0 2px 8px rgba(0,0,0,.35)}.tl-node.off .tl-dot{border-style:dashed}',
      '.tl-nm{font-size:12px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.7);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.tl-nm i{font-style:normal;font-size:11px;padding:0 4px;border-radius:5px;background:rgba(0,0,0,.45);margin-left:2px}.tl-nm i.no{color:var(--uic1_17_1, #ffb4a8)}',
      '.tl-ip,.tl-oop{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tl-ip{font-size:11.5px;font-weight:700;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.7)}.tl-oop{font-size:10.5px;color:var(--uin36, #d8e1ec);background:rgba(var(--uin7r, 10, 16, 24), .62);border-radius:6px;padding:0 6px}',
      '.tl-key{position:absolute;left:8px;top:6px;font-size:10.5px;color:var(--uin36, #d8e1ec);background:rgba(var(--uin7r, 10, 16, 24), .6);border-radius:6px;padding:1px 7px}',
      '.tl-mdiff{margin:0 0 8px;font-size:12px;font-weight:700;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.tl-mdiff span{font-weight:600;color:var(--muted)}.tl-mdiff span b{color:var(--text)}.tl-mdiff small{color:var(--warn);font-size:11px}' + '.tl-ti{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.tl-tic{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tl-tic h4{margin:0 0 6px;font-size:13.5px;display:flex;align-items:center;gap:6px}.tl-tic h4 i{width:8px;height:8px;border-radius:50%}.tl-tic h4 i.g{background:var(--uic5_14_1, #3fbf7f)}.tl-tic h4 i.o{background:var(--uic3_16_1, #f0b23c)}.tl-tic h4 i.b{background:var(--uic9_14_1, #5b9cf0)}',
      '.tl-tic div{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-top:1px solid var(--hair)}.tl-tic div span{color:var(--muted)}.tl-tic div b{text-align:right}',
      '.tl-chat{display:grid;gap:8px}.tl-chat-h{display:flex;align-items:center;gap:10px}.tl-chat-h b{display:block;font-size:15px}.tl-chat-h small{color:var(--muted);font-size:12px}',
      '.tl-msgs{display:grid;gap:7px;max-height:340px;overflow:auto;overscroll-behavior:contain;padding-right:2px}.tl-msg.old{opacity:.62}.tl-old{justify-self:center;border:1px dashed var(--line);border-radius:999px;background:transparent;color:var(--muted);font:inherit;font-size:12px;padding:3px 12px;cursor:pointer}.tl-el{font-weight:600;color:var(--muted);font-size:12px}.tl-cancel{margin-left:6px;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--ink);font:inherit;font-size:12px;padding:1px 8px;cursor:pointer}.tl-msg{display:flex;gap:7px;align-items:flex-start}.tl-msg p{margin:0;padding:7px 11px;border-radius:12px;background:var(--soft);font-size:13px;line-height:1.55}.tl-msg.me{justify-content:flex-end}.tl-msg.me p{background:rgba(var(--acc-rgb),.18)}.tl-msg .co-av{flex:none;width:28px;height:28px}',
      '.tl-link{border:0;background:none;color:var(--acc);font-weight:800;padding:0;text-decoration:underline}',
      '.tl-mybtn{height:34px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-weight:800;font-size:12.5px;padding:0 10px}.tl-mybtn.on,.tl-mybtn:hover{border-color:rgba(var(--acc-rgb),.6)}',
      '.tl-kw{grid-column:1/-1;background:var(--soft);border:1px solid rgba(var(--acc-rgb),.45);border-radius:12px;padding:10px 12px;display:grid;gap:9px}.tl-kw-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}.tl-kw-h b{font-size:13.5px}.tl-kw-h small{font-size:12px;color:var(--muted)}',
      '.tl-kw-g{display:grid;grid-template-columns:1.3fr .8fr 1fr;gap:10px}.tl-kw-g>div>small{display:block;font-size:11.5px;font-weight:800;color:var(--muted);margin-bottom:5px}.tl-kw-c{display:flex;flex-wrap:wrap;gap:6px}@media(max-width:1100px){.tl-kw-g{grid-template-columns:1fr}}',
      '.tl-kw-c button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:700;color:var(--ink)}.tl-kw-c button:hover{border-color:rgba(var(--acc-rgb),.6)}.tl-kw-c button.on{background:rgba(var(--acc-rgb),.18);border-color:rgba(var(--acc-rgb),.85);color:var(--ink)}',
      '.tl-kw-f{display:flex;flex-wrap:wrap;align-items:end;gap:10px;border-top:1px solid var(--line);padding-top:9px}.tl-kw-f label{display:grid;gap:3px}.tl-kw-f label small{font-size:11.5px;color:var(--muted);font-weight:700}.tl-kw-f select{height:34px}.tl-kw-sum{margin:0 auto 0 0;font-size:12.5px;color:var(--muted);align-self:center;line-height:1.5}.tl-kw-sum b{color:var(--ink)}.tl-kw-sum em{display:block;font-style:normal;color:var(--warn);font-size:12px}.tl-kw-f .primary{height:34px;padding:0 16px}.tl-kw-f .primary[disabled]{opacity:.5}',
      '.tl-my{display:grid;gap:8px}.tl-my h3 small{font-size:12px;color:var(--muted);font-weight:600}.tl-my-l{display:grid;gap:5px}.tl-my-l h5{margin:2px 0 0;font-size:12px;color:var(--muted)}.tl-my-r{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:9px;background:var(--soft);border-left:3px solid rgba(var(--acc-rgb),.7)}.tl-my-r span{flex:1;min-width:0;font-size:12.5px;line-height:1.45}.tl-my-r small{display:block;font-size:11.5px;color:var(--muted)}.tl-my-r .tl-lab{display:inline-block;width:auto;margin-right:4px}.tl-my-r button{flex:none;white-space:nowrap}',
      '.tl-tic div.my b::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:rgb(var(--acc-rgb));margin-right:6px;vertical-align:middle}',
      '.tl-chips{display:flex;flex-wrap:wrap;gap:5px}.tl-chips button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:3px 10px;font-size:12px;color:var(--muted)}.tl-chips button:hover{color:var(--ink);border-color:rgba(var(--acc-rgb),.5)}',
      '.tl-in{display:flex;gap:6px}.tl-in input{flex:1;min-width:0;background:var(--bg2);border:1px solid var(--line);border-radius:10px;color:var(--ink);padding:7px 10px;font:inherit;font-size:13px}',
      '.tl-typing i{display:inline-block;width:5px;height:5px;margin-left:3px;border-radius:50%;background:var(--muted);animation:pulse 1.2s infinite}',
      '.tl-chk{display:grid;gap:6px}.tl-c{display:grid;gap:1px;padding:6px 10px;border-radius:9px;border-left:3px solid var(--line);background:var(--soft)}.tl-c b{font-size:12.5px}.tl-c span{font-size:12px;color:var(--muted)}.tl-c.warn{border-color:var(--warn)}.tl-c.good{border-color:var(--ok)}.tl-c.info{border-color:var(--uic9_14_1, #5b9cf0)}',
      '.tl-sty{display:grid;gap:5px}.tl-strow{display:grid;grid-template-columns:150px 1fr 34px auto;gap:8px;align-items:center;border:1px solid transparent;background:none;border-radius:9px;padding:4px 6px;text-align:left}.tl-strow:hover,.tl-strow.on{background:var(--soft);border-color:var(--line)}.tl-strow span b{font-size:12.5px}.tl-strow span small{margin-left:5px;color:var(--faint);font-size:11px}.tl-strow strong{text-align:right;font-variant-numeric:tabular-nums}.tl-strow em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--on-acc);background:var(--acc);border-radius:6px;padding:0 6px}',
      '.tl-bar{display:block;height:6px;border-radius:4px;background:var(--hair);overflow:hidden}.tl-bar u{display:block;height:100%;border-radius:4px;background:var(--muted)}.tl-bar.hi u{background:var(--uic5_14_1, #3fbf7f)}.tl-bar.ok u{background:var(--uic4_16_2, #9bd35a)}.tl-bar.mid u{background:var(--uic3_16_1, #f0b23c)}.tl-bar.lo u{background:var(--uic1_13_2, #e5604f)}',
      'b.hi,strong.hi{color:var(--uic5_14_1, #3fbf7f)}b.ok,strong.ok{color:var(--uic4_16_2, #9bd35a)}b.mid,strong.mid{color:var(--uic3_16_1, #f0b23c)}b.lo,strong.lo{color:var(--uic1_13_2, #e5604f)}',
      '.tl-tab{width:100%;border-collapse:collapse;font-size:13px}.tl-tab:is(:not(.sm),.tl-youth) :is(td,th){white-space:normal;overflow-wrap:anywhere}.tl-tab th{text-align:left;color:var(--faint);font-size:11.5px;font-weight:800;padding:4px 8px;border-bottom:1px solid var(--line)}.tl-tab td{padding:5px 8px;border-bottom:1px solid var(--hair);vertical-align:middle}.tl-tab tr{cursor:pointer}.tl-tab tr:hover td,.tl-tab tr.sel td{background:var(--soft)}',
      '.tl-lab{display:inline-block;min-width:34px;font-size:11px;font-weight:900;text-align:center;border-radius:6px;background:var(--soft);border:1px solid var(--line);padding:1px 4px;margin-right:6px}.tl-rl{display:inline-grid;vertical-align:middle;font-weight:700}.tl-rl small{color:var(--faint);font-weight:600;font-size:11px}',
      '.tl-p{display:grid;grid-template-columns:30px minmax(8em,1fr) 30px 48px;gap:6px;align-items:center}.tl-p img.face,.tl-p .initials,.tl-mini img.face,.tl-mini .initials{width:28px;height:28px;border-radius:50%;object-fit:cover;background:var(--soft);font-size:10px;display:inline-grid;place-items:center}.tl-p b{font-size:12.5px}.tl-p small{display:block;color:var(--faint);font-size:11px}.tl-p strong{font-size:16px;text-align:right;font-variant-numeric:tabular-nums}',
      '.tl-form{font-style:normal;font-size:10.5px;font-weight:800;border-radius:5px;padding:0 5px;margin-left:4px}.tl-form.up{color:var(--uic2_16_1, #ffb35c);background:rgba(var(--uic2_15_2r, 255, 140, 40), .14)}.tl-form.dn{color:var(--muted);background:var(--soft)}',
      '.tl-off{font-style:normal;font-size:10px;color:var(--warn);border:1px solid rgba(var(--uic3_16_1r, 240, 178, 60), .5);border-radius:5px;padding:0 4px}',
      '.tl-minis{display:flex;flex-wrap:wrap;gap:4px}.tl-mini{display:inline-flex;align-items:center;gap:4px;background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:1px 8px 1px 1px;font-size:12px;max-width:100%}.tl-mini :is(b,i){white-space:nowrap}.tl-mini img.face,.tl-mini .initials{width:22px;height:22px}.tl-mini i{font-style:normal;font-size:10.5px;font-weight:900;color:var(--uic5_14_1, #3fbf7f)}.tl-mini.up{color:var(--ink);border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .45);cursor:pointer}.tl-src{font-style:normal;margin-left:4px}.tl-none{color:var(--faint)}',
      '.tl-pick h3,.tl-guide h3,.tl-chk h3,.tl-sty h3,.tl-rows h3{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.tl-x{margin-left:auto;border:0;background:none;color:var(--muted)}',
      '.tl-pick-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.tl-pick h4{margin:0 0 5px;font-size:12px;color:var(--muted)}.tl-role{display:grid;grid-template-columns:minmax(0,1fr) auto 28px;gap:6px;align-items:center;width:100%;text-align:left;border:1px solid transparent;background:none;border-radius:8px;padding:3px 7px;font-size:12px}.tl-role small{color:var(--faint);font-size:11px}.tl-role b{text-align:right}.tl-role:hover{background:var(--soft)}.tl-role.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.5)}',
      '.tl-guide ol{margin:0;padding-left:20px;columns:2;column-gap:28px;font-size:12.5px}.tl-guide li{break-inside:avoid;padding:1px 0}',
      '.tl-gbar{height:6px;border-radius:4px;background:var(--soft);margin:8px 0 10px;overflow:hidden}.tl-gbar i{display:block;height:100%;background:var(--ok)}.tl-gsecs{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px 18px;align-items:start}.tl-gsec h5{margin:0 0 4px;font-size:12.5px;color:var(--ink)}.tl-gsec h5 small{color:var(--muted);font-weight:600}',
      '.tl-gck{display:flex;gap:7px;align-items:flex-start;font-size:12.5px;line-height:1.45;padding:2px 0;cursor:pointer}.tl-gck input{margin:2px 0 0;flex:none}.tl-gck.on span{color:var(--muted);text-decoration:line-through}',
      '.tl-pwrap{display:grid;gap:8px}.tl-pbar{display:flex;flex-wrap:wrap;gap:6px}.tl-pbar button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:5px 12px;font-size:12.5px;font-weight:800;color:var(--muted)}.tl-pbar button small{margin-left:4px;font-weight:900;color:var(--acc)}.tl-pbar button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.6);color:var(--ink)}.tl-pbar .tl-play{margin-left:auto;background:var(--acc);color:var(--on-acc);border-color:var(--acc)}.tl-pbar .tl-play.on{background:var(--soft);color:var(--ink)}',
      '.tl-node{transition:left .9s cubic-bezier(.45,.05,.3,1),top .9s cubic-bezier(.45,.05,.3,1)}',
      '.tl-pitch .ar{stroke-width:.5;stroke-dasharray:1.4 1.1;vector-effect:non-scaling-stroke;opacity:0;transition:opacity .5s}.tl-pitch .ad{opacity:0;transition:opacity .5s}.tl-pitch .a-ip{stroke:var(--uic3_17_1, #f2c14e);fill:var(--uic3_17_1, #f2c14e)}.tl-pitch .a-oop{stroke:var(--uic9_15_1, #7fb4ff);fill:var(--uic9_15_1, #7fb4ff)}.tl-pitch.m-ip .a-ip,.tl-pitch.m-oop .a-oop{opacity:.95}.tl-pitch .ar{stroke-width:2}',
      '.tl-mv{display:none;flex-wrap:wrap;gap:4px;align-items:center}.tl-mvs.m-ip .tl-mv-ip,.tl-mvs.m-oop .tl-mv-oop,.tl-mvs.m-base .tl-mv{display:flex}.tl-mvs.m-base .tl-mv-oop{margin-top:4px}.tl-mv b{font-size:12px;margin-right:2px}.tl-mv span{font-size:11.5px;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:1px 7px}.tl-mv em{font-style:normal;font-weight:900;color:var(--uic3_15_1, #d9a520);margin-right:3px}.tl-mv-oop em{color:var(--uic9_14_1, #5b9cf0)}',
      '.tl-mvnote{margin:0;font-size:11px;color:var(--faint)}',
      '.tl-ob{display:grid;gap:5px;background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:8px 10px}.tl-ob-h{display:flex;align-items:baseline;gap:8px}.tl-ob-h b{font-size:18px;font-weight:900}.tl-ob-h small{color:var(--muted);font-size:11.5px}.tl-ob-k{margin-left:auto}.tl-ob-k i{display:inline-block;width:10px;height:6px;border-radius:3px;background:var(--uic1_13_2, #e5604f);margin-right:4px}.tl-ob-r{display:grid;grid-template-columns:56px minmax(0,1fr) 44px 52px;gap:8px;align-items:center;font-size:12px}.tl-ob-r span{color:var(--muted);font-weight:700}.tl-ob-r i{height:7px;border-radius:4px;background:rgba(var(--uin24r, 127, 127, 127), .18);overflow:hidden}.tl-ob-r u{display:block;height:100%;border-radius:4px;background:var(--uic9_14_1, #5b9cf0)}.tl-ob-r u.lo{background:var(--uic1_13_2, #e5604f)}.tl-ob-r u.hi{background:var(--uic5_14_1, #3fbf7f)}.tl-ob-r b{text-align:right;font-weight:900}.tl-ob-r small{color:var(--faint);font-size:11px;white-space:nowrap}',
      '.tl-ol{margin:0;font-size:12.5px}.tl-ol small{color:var(--muted);font-weight:700;margin-right:4px}.tl-ol b.hi{color:var(--uic5_14_1, #3fbf7f)}.tl-ol b.lo{color:var(--uic1_13_2, #e5604f)}.tl-tw2{display:grid;gap:5px}.tl-tw2>small{font-size:11px;color:var(--faint)}.tl-tw2>div{display:flex;flex-wrap:wrap;gap:5px}.tl-tw2 button{border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:7px;padding:5px 9px;font-size:12px;cursor:pointer}.tl-tw2 button b{font-weight:800;margin-right:2px}.tl-tw2 button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.6)}.tl-opp-acts{display:flex;flex-wrap:wrap;gap:6px}[data-theme="light"] .tl-pside .tl-legend b{color:var(--uic5_11_1, #15803d)}[data-theme="light"] .tl-ol b.hi,[data-theme="light"] .tl-pf b.hi,[data-theme="light"] .tl-pf-kpi b .hi{color:var(--uic5_11_1, #15803d)}.tl-opp{container-type:inline-size}.tl-opp-g{display:grid;gap:10px}.tl-opp-c{display:grid;gap:8px;align-content:start}@container (min-width:720px){.tl-opp-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px}}',
      '.tl-proof{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:16px;align-items:start}.tl-proof .tl-leak{grid-template-columns:1fr}.tl-pf-kpi{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}.tl-pf-kpi div{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:6px 9px;display:grid;gap:1px}.tl-pf-kpi small{font-size:11px;color:var(--muted);font-weight:600}.tl-pf-kpi b{font-size:15px;font-weight:900}.tl-pf-kpi b small{display:block;font-size:11px;color:var(--muted);font-weight:700}.tl-pf-kpi b .hi,.tl-pf b.hi{color:var(--uic5_14_1, #3fbf7f)}.tl-pf-kpi b .lo,.tl-pf b.lo{color:var(--bad,var(--uic1_13_2, #e5604f))}',
      '.tl-pf-src{margin:6px 0 8px;font-size:11.5px;color:var(--faint)}.tl-pf td,.tl-pf th{text-align:left}.tl-pf-fix{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:10px;padding:9px 11px;border:1px solid var(--line);border-left:3px solid var(--warn,var(--uic3_16_1, #f0b23c));border-radius:8px;background:var(--soft);font-size:12.5px}.tl-pf-fix.ok{border-left-color:var(--uic5_14_1, #3fbf7f)}.tl-pf-fix span{color:var(--muted);flex:1;min-width:200px}.tl-pf-fix button{margin-left:auto}',
      '.tl-pfold{margin-top:14px;border:1px solid var(--line);border-radius:8px;padding:8px 12px;background:var(--soft)}.tl-pfold summary{cursor:pointer;font-weight:800;font-size:13px}.tl-pfold summary small{font-weight:600;color:var(--muted);margin-left:6px}.tl-pfold[open] summary{margin-bottom:10px}',
      '@media (min-width:1700px){.tl-main{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}}@media (max-width:1100px){.tl-proof{grid-template-columns:1fr}.tl-pf-kpi{grid-template-columns:repeat(3,minmax(0,1fr))}}',
      '.tl-prow{display:grid;grid-template-columns:minmax(0,1fr) 140px;gap:10px;align-items:start}.tl-pside{display:grid;gap:7px;align-content:start}.tl-pside>button{border:1px solid var(--line);background:var(--panel);border-radius:8px;padding:7px 10px;font-size:12.5px;font-weight:800;color:var(--ink);text-align:left;cursor:pointer;margin:0}.tl-pside .tl-play{background:var(--acc);color:var(--on-acc,#fff);border-color:var(--acc)}.tl-pside .tl-play.on{background:var(--soft);color:var(--ink)}.tl-pside .tl-legend{flex-direction:column;flex-wrap:nowrap;gap:7px;padding:9px 10px;border:1px solid var(--line);border-radius:8px;background:var(--soft);font-size:11.5px}.tl-pside .tl-abt button:first-of-type{margin-left:0}.tl-pside .tl-lgn{color:var(--faint);font-size:11px}',
      '.tl-mvd{border:1px solid var(--line);border-radius:8px;background:var(--soft);padding:7px 10px}.tl-mvd summary{cursor:pointer;font-size:12.5px;font-weight:800;color:var(--ink);list-style:none}.tl-mvd summary::-webkit-details-marker{display:none}.tl-mvd summary::after{content:" ▾";color:var(--muted)}.tl-mvd[open] summary::after{content:" ▴"}.tl-mvd summary small{font-weight:600;color:var(--muted);margin-left:6px}.tl-mvd[open] .tl-mvs{margin-top:8px}',
      '.tl-tin{font-style:normal;margin-left:auto;font-size:10.5px;font-weight:800;color:var(--acc)}.tl-tic div.ch{flex-wrap:wrap;background:rgba(var(--acc-rgb),.07);border-radius:6px;padding:3px 5px}.tl-tic div.ch b{color:var(--acc)}.tl-tic div s{display:block;font-size:10.5px;color:var(--faint);font-weight:600}.tl-tic div small{flex-basis:100%;font-size:10.5px;color:var(--muted)}.tl-hot{font-style:normal;font-size:10.5px}',
      '.tl-pis{display:flex;flex-wrap:wrap;gap:3px;margin-top:2px}.tl-pis em{font-style:normal;font-size:10.5px;font-weight:700;color:var(--ink);background:rgba(var(--uic9_14_1r, 91, 156, 240), .14);border:1px solid rgba(var(--uic9_14_1r, 91, 156, 240), .35);border-radius:6px;padding:0 5px}.tl-pis u{text-decoration:none;color:var(--faint);font-weight:600;margin-left:2px}',
      '.tl-tabs{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px;border-bottom:1px solid var(--line);padding-bottom:8px}.tl-tabs button{border:0;background:none;border-radius:8px;padding:5px 11px;font-size:13px;font-weight:800;color:var(--muted)}.tl-tabs button.on{background:rgba(var(--acc-rgb),.16);color:var(--ink)}.tl-tabs button:hover{color:var(--ink)}',
      '.tl-clash{margin:6px 0 0}.tl-clash button{border:1px solid rgba(var(--warn-rgb,224,160,40),.45);background:rgba(var(--warn-rgb,224,160,40),.10);color:var(--warn);font:inherit;font-size:12px;font-weight:800;border-radius:8px;padding:4px 10px;cursor:pointer}.tl-clok{margin:0 0 8px;font-size:12px;color:var(--muted)}.tl-clbox{border:1px solid rgba(var(--warn-rgb,224,160,40),.4);border-radius:10px;padding:8px 10px;margin:0 0 10px;display:grid;gap:6px;max-width:820px}.tl-clbox h4{margin:0;font-size:13px;color:var(--warn)}.tl-clbox h4 small{font-weight:600;color:var(--muted);margin-left:6px;font-size:11px}.tl-clbox div{display:grid;gap:1px}.tl-clbox b{font-size:12.5px;color:var(--ink)}.tl-clbox p{margin:0;font-size:12px;color:var(--muted);line-height:1.45}.tl-clbox small{font-size:11px;color:var(--faint)}',
      '.tl-cn{box-sizing:border-box;max-width:990px;border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:0 auto 12px}.tl-cn h4{margin:0 0 4px;font-size:14px}.tl-cn h4 small{font-weight:600;color:var(--muted);margin-left:6px;font-size:11.5px}.tl-cn-why{margin:0 0 6px;font-size:12.5px;color:var(--muted);line-height:1.45}.tl-cn-w{margin:0 0 6px;font-size:12px;font-weight:700;color:var(--warn)}.tl-cn-ok{margin:0 0 6px;font-size:12px;color:var(--good,var(--uic5_14_1, #3fb27f))}.tl-cn-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}.tl-cn-g>div{display:grid;gap:1px;background:var(--soft);border-radius:8px;padding:6px 8px}.tl-cn-g small{font-size:11px;color:var(--faint);font-weight:700}.tl-cn-g span{font-size:13px}.tl-cn-g i{font-style:normal;font-size:11.5px;color:var(--muted)}.tl-cn-g em.tl-xi{margin:0 4px}',
      '.tl-pinno{margin:8px 0 0;font-size:12px;color:var(--warn);font-weight:700}.tl-foot{margin:6px 0 0;font-size:11.5px;color:var(--faint)}.tl-foot a{color:var(--muted)}',
      '.tl-types{display:grid;grid-template-columns:repeat(var(--tc,3),minmax(0,1fr));gap:10px}@media(max-width:1100px){.tl-types{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:700px){.tl-types{grid-template-columns:1fr}}.tl-type{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tl-type h4{margin:0 0 6px;font-size:13px;display:flex;align-items:center;gap:4px;flex-wrap:wrap}.tl-type h4 em{font-style:normal;margin-left:auto;font-size:11px;color:var(--warn);font-weight:800}',
      '.tl-trows div{display:grid;grid-template-columns:72px 1fr 46px;gap:8px;align-items:center;font-size:12px;padding:2px 0}.tl-trows b{text-align:right;font-variant-numeric:tabular-nums}.tl-trows b small{color:var(--faint);font-weight:600}.tl-tgt{position:relative;height:7px;border-radius:4px;background:var(--hair)}.tl-tgt u{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--muted)}.tl-tgt s{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--acc)}.tl-tnow{margin:6px 0 0;font-size:12px;color:var(--muted)}.tl-tnow span{color:var(--ink);font-weight:700;cursor:pointer}',
      '.lb{display:grid;gap:10px}.lb-cs{display:flex;flex-wrap:wrap;gap:6px}.lb-c{position:relative;display:grid;gap:1px;text-align:left;border:1px solid var(--line);background:var(--soft);border-radius:10px;padding:6px 11px 6px 10px;min-width:128px;color:var(--ink)}.lb-c.gap{margin-left:10px}.lb-c b{font-size:13px}.lb-c small{font-size:11px;color:var(--muted)}.lb-c em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--faint)}.lb-c.on{border-color:rgba(var(--acc-rgb),.7);background:rgba(var(--acc-rgb),.12)}.lb-c.on em{color:var(--acc)}.lb-next{position:absolute;right:-5px;top:-7px;font-style:normal;font-size:10px;font-weight:900;background:var(--uic5_14_1, #3fbf7f);color:var(--uin9, #06210f);border-radius:6px;padding:0 5px}',
      '.lb-plan{margin:0;font-size:12px;color:var(--muted)}.lb-plan b{color:var(--ink)}.lb-main{display:grid;grid-template-columns:minmax(300px,420px) minmax(0,1fr);gap:14px;align-items:start}.lb-left,.lb-right{display:grid;gap:8px;min-width:0}',
      '.lb-pitch{position:relative;aspect-ratio:100/108;border-radius:12px;background:repeating-linear-gradient(180deg,var(--uin13, #17402c) 0 9%,var(--uic5_7_0, #1a4831) 9% 18%);border:1px solid var(--uic5_8_0, #24593f);overflow:hidden}.lb-pitch svg{position:absolute;inset:0;width:100%;height:100%}.lb-pitch .ln{fill:none;stroke:rgba(255,255,255,.22);stroke-width:.35;vector-effect:non-scaling-stroke}',
      '.lb-n{position:absolute;transform:translate(-50%,-34%);display:grid;justify-items:center;gap:1px;background:none;border:0;padding:0;width:21%;color:#fff}.lb-d{position:relative;width:38px;height:38px;border-radius:50%;background:var(--uin38, #e9eef5);border:3px solid var(--uic5_14_1, #3fbf7f);display:grid;place-items:center;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.35)}.lb-d img.face,.lb-d .initials{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;font-size:11px;display:grid;place-items:center;color:var(--uin12, #24303f);font-weight:800}.lb-d b{position:absolute;bottom:-1px;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:9px;font-weight:900;background:rgba(var(--uin7r, 10, 16, 24), .85);padding:0 4px;border-radius:5px;line-height:13px}',
      '.lb-n.ok .lb-d{border-color:var(--uic4_16_2, #9bd35a)}.lb-n.mid .lb-d{border-color:var(--uic3_16_1, #f0b23c)}.lb-n.lo .lb-d,.lb-n.na .lb-d{border-color:var(--uic1_13_2, #e5604f)}.lb-n.empty .lb-d{background:rgba(var(--uin7r, 10, 16, 24), .35);border:2px dashed rgba(255,255,255,.55);box-shadow:none}.lb-n.sel .lb-d{box-shadow:0 0 0 3px rgba(var(--acc-rgb),.95),0 0 16px rgba(var(--acc-rgb),.6)}.lb-al{position:absolute;right:0;top:0;width:13px;height:13px;border-radius:50%;background:var(--uic1_13_2, #e5604f);color:#fff;font-style:normal;font-size:9px;font-weight:900;display:grid;place-items:center}',
      '.lb-nm{font-size:11.5px;font-weight:800;text-shadow:0 1px 2px rgba(0,0,0,.7);white-space:nowrap;max-width:100%;overflow:hidden;text-overflow:ellipsis}.lb-nm i{font-style:normal;font-size:10.5px;padding:0 4px;border-radius:5px;background:rgba(0,0,0,.45)}.lb-nm i.no{color:var(--uin36, #d8e1ec);background:none}.lb-n .lb-rm{position:absolute;right:16%;top:-6px;width:15px;height:15px;border-radius:50%;background:rgba(var(--uin7r, 10, 16, 24), .8);font-size:9px;line-height:15px;display:none}.lb-n:hover .lb-rm,.lb-n.sel .lb-rm{display:block}',
      '.lb-bench{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:8px 10px;display:grid;gap:6px}.lb-bh{display:flex;align-items:center;gap:8px;font-size:12.5px}.lb-bh u{text-decoration:none;color:var(--acc)}.lb-bh small{margin-left:auto;color:var(--faint);font-size:11px}.lb-bn{display:inline-flex;gap:3px}.lb-bn button{width:22px;height:22px;border-radius:6px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-weight:900;padding:0;line-height:1}',
      '.lb-bs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.lb-b{position:relative;display:flex;align-items:center;gap:5px;text-align:left;border:1px solid var(--line);background:var(--panel);border-radius:8px;padding:3px 6px;min-height:32px;color:var(--ink);min-width:0}.lb-b span{display:grid;min-width:0}.lb-b b{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lb-b small{font-size:10px;color:var(--faint);white-space:nowrap}.lb-b img.face,.lb-b .initials{width:22px;height:22px;border-radius:50%;object-fit:cover;flex:none;font-size:9px}.lb-b.empty{border-style:dashed;background:none}.lb-b.sel{border-color:rgba(var(--acc-rgb),.9);box-shadow:0 0 0 2px rgba(var(--acc-rgb),.35)}.lb-b .lb-rm{position:absolute;right:4px;top:2px;font-style:normal;font-size:9px;color:var(--faint);display:none}.lb-b:hover .lb-rm{display:block}',
      '.lb-tools{display:flex;flex-wrap:wrap;gap:6px}.lb-hint{margin:0;font-size:12px;color:var(--muted)}.lb-hint b{color:var(--acc)}.lb-list{max-height:430px;overflow:auto;border:1px solid var(--line);border-radius:10px}.lb-tab thead th{position:sticky;top:0;background:var(--panel);z-index:1;cursor:pointer;user-select:none;white-space:nowrap}.lb-tab thead th[draggable]{cursor:grab}.lb-tab th.on{color:var(--acc)}.lb-tab tbody tr{cursor:pointer}.lb-tab tbody tr:hover{background:rgba(var(--acc-rgb),.06)}.lb-tab tr.used td{opacity:.62}.lb-tab tr.inj td:first-child b{color:var(--uic1_13_2, #e5604f)}.lb-tab td{white-space:nowrap}',
      '.lb-p{display:flex;align-items:center;gap:7px;min-width:0}.lb-p img.face,.lb-p .initials{width:24px;height:24px;border-radius:50%;object-fit:cover;flex:none;font-size:9px}.lb-p b{font-size:12.5px}.lb-in{font-style:normal;font-size:10px;font-weight:900;border-radius:5px;padding:0 5px;margin-left:5px}.lb-in.xi{background:rgba(var(--uic5_14_1r, 63, 191, 127), .18);color:var(--uic5_17_1, #7fe0ad)}.lb-in.b{background:rgba(var(--uic9_14_1r, 91, 156, 240), .18);color:var(--uic9_16_1, #9cc3ff)}.lb-st{color:var(--uic3_17_1, #f2c14e)}.lb-bad{color:var(--uic1_13_2, #e5604f);font-weight:800}.lb-warn{color:var(--uic3_16_1, #f0b23c);font-weight:800}',
      '.lb-tag{font-style:normal;font-size:10.5px;font-weight:800;border-radius:5px;padding:0 5px;border:1px solid var(--line);color:var(--muted)}.lb-tag.bad{color:var(--uic1_15_1, #ff8a7a);border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .5)}.lb-tag.warn{color:var(--uic3_16_1, #f0b23c);border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .5)}.lb-tag.good{color:var(--uic5_17_1, #7fe0ad);border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .5)}.lb-tag.ok{border-color:transparent;color:var(--faint)}.lb-tag.wait{color:var(--uic9_16_1, #9cc3ff)}',
      '.lb-i{display:inline-grid;place-items:center;width:17px;height:17px;margin-left:5px;vertical-align:1px;border-radius:50%;border:1px solid rgba(var(--uic9_14_1r, 91, 156, 240), .55);background:rgba(var(--uic9_14_1r, 91, 156, 240), .12);color:var(--uic9_16_1, #9cc3ff);font-size:10.5px;font-weight:900;font-style:italic;font-family:Georgia,serif;padding:0;cursor:help;line-height:1}.lb-i:hover{background:var(--uic9_14_1, #5b9cf0);color:#fff}.lb-i.sm{width:14px;height:14px;font-size:9px;margin-left:4px}',
      '.pf-card{position:fixed;z-index:9000;display:none;width:430px;max-width:calc(100vw - 16px);background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.45);padding:11px 12px;font-size:12px;color:var(--ink)}.pf-card.pin{border-color:rgba(var(--acc-rgb),.55)}',
      '.pf-h{display:flex;align-items:center;gap:9px}.pf-h img.face,.pf-h .initials{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;font-size:13px}.pf-h b{display:block;font-size:15px}.pf-h small{color:var(--muted);font-size:11.5px}.pf-st{margin-left:auto;color:var(--uic3_17_1, #f2c14e);font-weight:900;font-size:13px}',
      '.pf-k{display:grid;grid-template-columns:minmax(0,.95fr) minmax(0,1fr) minmax(0,1.35fr) minmax(0,.65fr) minmax(0,1fr);gap:5px;margin:9px 0}.pf-k div{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:3px 7px;min-width:0}.pf-k small{display:block;font-size:10.5px;color:var(--faint);font-weight:700}.pf-k b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}',
      '.pf-a{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.pf-c h5{margin:0 0 3px;font-size:11.5px;color:var(--muted);border-bottom:1px solid var(--line);padding-bottom:2px}.pf-c div{display:flex;justify-content:space-between;gap:4px;padding:1px 0;font-size:11.5px}.pf-c span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pf-c b{font-variant-numeric:tabular-nums;min-width:18px;text-align:right}',
      '.pf-pos{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0 0 9px}.pf-pl{font-size:10.5px;color:var(--faint);font-weight:800;margin-right:2px}.pf-pos em{font-style:normal;font-size:11px;font-weight:800;border-radius:6px;padding:1px 7px;border:1px solid var(--line);color:var(--muted)}.pf-pos em.n{border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .55);background:rgba(var(--uic5_14_1r, 63, 191, 127), .14);color:var(--uic5_17_1, #7fe0ad)}.pf-ft{margin-left:auto;font-size:11.5px}.pf-ft small{color:var(--muted);margin-left:3px}.pf-ft.na{color:var(--faint)}.lb-na{color:var(--faint)}',
      '.pf1{color:var(--uin26, #8a919c)}.pf2{color:var(--ink)}.pf3{color:var(--uic4_16_2, #9bd35a)}.pf4{color:var(--uic5_16_2, #3fd88a);text-shadow:0 0 8px rgba(var(--uic5_16_2r, 63, 216, 138), .35)}.pf-none{margin:6px 0;color:var(--muted)}',
      '.pf-r{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.pf-r span{font-size:11px;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:1px 7px}.pf-r span.on{border-color:rgba(var(--acc-rgb),.55);background:rgba(var(--acc-rgb),.1)}.pf-f{margin:7px 0 0;font-size:11px;color:var(--faint)}.pf-f button{border:0;background:none;color:var(--acc);font-weight:800;padding:0;font-size:11px}',
      '.lb-side{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.lb-chk,.lb-fm{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:9px 11px;display:grid;gap:5px;align-content:start}.lb-chk h4,.lb-fm h4{margin:0;font-size:13px}.lb-fm h4 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:4px}.lb-fm ol{margin:0;padding-left:18px;font-size:12px;display:grid;gap:3px}.lb-fm input{background:var(--bg2);border:1px solid var(--line);border-radius:7px;color:var(--ink);padding:2px 7px;font:inherit;font-size:12px;width:110px}.lb-soon{margin:2px 0 0;font-size:11px;color:var(--faint)}',
      '@media (max-width:1320px){.lb-main{grid-template-columns:minmax(0,380px) minmax(0,1fr);grid-template-areas:"pitch bench" "pitch side" "tools side" "hint hint" "list list";align-items:start}.lb-left,.lb-right{display:contents}.lb-pitch{grid-area:pitch}.lb-bench{grid-area:bench}.lb-tools{grid-area:tools}.lb-hint{grid-area:hint}.lb-list{grid-area:list}.lb-side{grid-area:side;grid-template-columns:1fr}}@media (max-width:760px){.lb-main{grid-template-columns:1fr;grid-template-areas:"pitch" "bench" "tools" "hint" "list" "side"}}',
      '.tl-pk{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.tl-pk div{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:4px 8px}.tl-pk small{display:block;font-size:10.5px;color:var(--faint);font-weight:700}.tl-pk b{font-size:16px;font-weight:900}.tl-pk b small{display:inline;font-size:11px}',
      '.tl-sets{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}.tl-set{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:5px;align-content:start}.tl-set h4{margin:0;font-size:13px}.tl-set h4 small{display:block;font-size:11px;color:var(--faint);font-weight:600}.tl-p.sm{grid-template-columns:26px minmax(0,1fr) 42px}.tl-p.sm strong{white-space:nowrap;text-align:right}.tl-p.sm img.face,.tl-p.sm .initials{width:24px;height:24px}.tl-steps{grid-column:1/-1;display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:10px;margin-top:4px}.tl-step{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:7px;align-content:start}.tl-step h4{margin:0;font-size:13.5px;display:flex;align-items:center;gap:7px}.tl-step h4 i{font-style:normal;width:20px;height:20px;border-radius:50%;background:var(--acc);color:var(--on-acc,#fff);display:grid;place-items:center;font-size:12px;font-weight:900}.tl-pick3{display:flex;flex-wrap:wrap;gap:8px;align-items:end}.tl-pick3 label{display:grid;gap:2px}.tl-pick3 small{font-size:11px;color:var(--faint);font-weight:700}.tl-pick3 select{min-width:120px;height:34px;border-radius:9px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-weight:800;font-size:13px;padding:0 8px}.tl-magic{height:34px;border-radius:9px;border:1px solid rgba(var(--acc-rgb),.6);background:rgba(var(--acc-rgb),.14);color:var(--ink);font-weight:800;font-size:12.5px;padding:0 10px}.tl-magic b{color:var(--acc)}.tl-ok2{font-size:12px;color:var(--ok);font-weight:700;align-self:center}.tl-stsum,.tl-hint{margin:0;font-size:12px;color:var(--muted);line-height:1.5}.tl-acts{display:flex;flex-wrap:wrap;gap:6px}.tl-tabs{display:flex;flex-wrap:wrap;gap:6px 14px}.tl-tg{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding-right:14px;border-right:1px solid var(--line)}.tl-tg:last-child{border-right:0}.tl-tg small{font-size:11px;font-weight:800;color:var(--faint);margin-right:2px}@media(max-width:1100px){.tl-steps{grid-template-columns:1fr}}.tl-scrub{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:10px;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:7px 12px}.tl-scrub span{font-size:12.5px;font-weight:800;white-space:nowrap}.tl-scrub span.o{color:var(--uic9_15_1, #7fb4ff)}.tl-scrub span.i{color:var(--uic3_17_1, #f2c14e)}.tl-scrub small{grid-column:1/-1;text-align:center;font-size:11px;color:var(--faint);margin-top:-4px}.tl-scrub input{width:100%;height:24px;-webkit-appearance:none;appearance:none;background:transparent;cursor:grab}.tl-scrub input:active{cursor:grabbing}.tl-scrub input::-webkit-slider-runnable-track{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--uic9_15_1, #7fb4ff),rgba(255,255,255,.25) 50%,var(--uic3_17_1, #f2c14e))}.tl-scrub input::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;margin-top:-7px;border-radius:50%;background:#fff;border:3px solid var(--acc);box-shadow:0 2px 6px rgba(0,0,0,.4)}.tl-scrub input::-moz-range-track{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--uic9_15_1, #7fb4ff),rgba(255,255,255,.25) 50%,var(--uic3_17_1, #f2c14e))}.tl-scrub input::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#fff;border:3px solid var(--acc)}.tl-pitch.drag .tl-node{transition:none}.tl-pitch .ar{opacity:0;stroke-dasharray:none;stroke-width:3;stroke-linecap:round}.tl-pitch .ag{fill:none;stroke-width:2;vector-effect:non-scaling-stroke;opacity:0}.tl-pitch .ad{opacity:0}.tl-pitch .a-ip.ar,.tl-pitch .a-ip.ad,.tl-pitch .a-ip.ag{opacity:var(--ipo,0)}.tl-pitch .a-oop.ar,.tl-pitch .a-oop.ad,.tl-pitch .a-oop.ag{opacity:var(--oopo,0)}.tl-pitch .ag.a-ip{stroke:var(--uic3_17_1, #f2c14e);fill:rgba(var(--uic3_17_1r, 242, 193, 78), .15)}.tl-pitch .ag.a-oop{stroke:var(--uic9_15_1, #7fb4ff);fill:rgba(var(--uic9_15_1r, 127, 180, 255), .15)}.tl-nm{display:inline-flex;align-items:center;gap:4px;background:rgba(var(--uin6r, 8, 13, 20), .78);border-radius:8px;padding:1px 3px 1px 8px;text-shadow:none;margin-top:2px}.tl-nm u{text-decoration:none;font-size:12.5px;font-weight:800;overflow:hidden;text-overflow:ellipsis}.tl-nm i{background:rgba(255,255,255,.14);font-weight:900;margin:0}.tl-node.hi .tl-nm i{color:var(--uic5_17_1, #7ee2a8)}.tl-node.ok .tl-nm i{color:var(--uic4_18_1, #c4ea8e)}.tl-node.mid .tl-nm i{color:var(--uic3_18_1, #ffd27a)}.tl-node.lo .tl-nm i,.tl-node.na .tl-nm i{color:var(--uic1_16_1, #ffa596)}.tl-ip,.tl-oop{display:inline-block;border-radius:6px;padding:1px 7px;margin-top:2px;text-shadow:none;font-size:11px;font-weight:700;line-height:16px}.tl-ip{color:var(--uic3_19_1, #ffe7a8);background:rgba(var(--uic3_7_0r, 70, 50, 8), .82);border:1px solid rgba(var(--uic3_17_1r, 242, 193, 78), .55)}.tl-oop{color:var(--uin37, #d6e7ff);background:rgba(var(--uic9_5_0r, 14, 36, 70), .82);border:1px solid rgba(var(--uic9_15_1r, 127, 180, 255), .5)}.tl-pitch.m-ip .tl-oop,.tl-pitch.m-oop .tl-ip{display:none}.tl-pitch.m-ip .tl-ip,.tl-pitch.m-oop .tl-oop{font-size:12px}.tl-abs{display:flex;gap:3px;justify-content:center}.tl-abs .tl-ip,.tl-abs .tl-oop{font-size:11px;font-weight:900;letter-spacing:.3px;padding:0 5px;line-height:15px}.tl-abs.full{flex-direction:column;align-items:center;gap:0}.tl-abs.full .tl-ip,.tl-abs.full .tl-oop{font-weight:700;letter-spacing:0;padding:0 6px;max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tl-abt{gap:0!important}.tl-abt button{font-size:11.5px;font-weight:800;border:1px solid var(--line);background:var(--soft);color:var(--muted);padding:2px 8px;cursor:pointer;margin-left:0}.tl-abt button:first-of-type{border-radius:7px 0 0 7px;margin-left:6px}.tl-abt button:last-of-type{border-radius:0 7px 7px 0;border-left:0}.tl-abt button.on{background:var(--acc);color:var(--on-acc,#fff);border-color:var(--acc)}.tl-rab{font-style:normal;font-size:10px;font-weight:900;color:var(--acc);border:1px solid var(--line);border-radius:4px;padding:0 4px;margin-right:5px}.tl-zones{position:absolute;left:2%;right:2%;top:1.5%;bottom:1.5%;display:grid;grid-template-rows:33fr 32fr 19fr 16fr;grid-template-columns:1fr 1fr 1fr;gap:4px;pointer-events:none;z-index:0}.tz{border:1.5px solid;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:6px}.tz b{font-size:22px;font-weight:900;line-height:1;text-shadow:0 1px 3px rgba(0,0,0,.6)}.tz i{font-style:normal;font-size:10.5px;font-weight:700;color:var(--uin38, #e8eef5);opacity:.85}.z-hi{background:rgba(var(--uic5_14_1r, 63, 191, 127), .28);border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .7)}.z-hi b{color:var(--uic5_17_1, #7ee2a8)}.z-ok{background:rgba(var(--uic4_16_1r, 160, 210, 90), .2);border-color:rgba(var(--uic4_16_1r, 160, 210, 90), .55)}.z-ok b{color:var(--uic4_18_1, #c4ea8e)}.z-mid{background:rgba(var(--uic3_17_1r, 255, 190, 60), .2);border-color:rgba(var(--uic3_17_1r, 255, 190, 60), .55)}.z-mid b{color:var(--uic3_18_1, #ffd27a)}.z-lo{background:rgba(var(--uic1_13_2r, 229, 96, 79), .3);border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .75)}.z-lo b{color:var(--uic1_16_1, #ffa596)}.z-na{background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.2);border-style:dashed}.z-na b{color:var(--uin30, #9fb0c3)}.tl-pitch.lay-zone .tl-node,.tl-pitch.lay-pair .tl-node{z-index:1}.tl-pitch.lay-zone .ar,.tl-pitch.lay-zone .ad,.tl-pitch.lay-zone .ag,.tl-pitch.lay-pair .ar,.tl-pitch.lay-pair .ad,.tl-pitch.lay-pair .ag{display:none}.tl-pl{stroke-linecap:round;vector-effect:non-scaling-stroke;opacity:.95}.tl-lay{margin-left:4px}.tl-lay.on{background:var(--acc);color:var(--on-acc,#fff);border-color:var(--acc)}.tl-zc{display:grid;gap:8px;margin:0}.tl-zc h3{margin:0}.tl-zi{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:8px 11px;font-size:13px;line-height:1.5;display:grid;gap:3px}.tl-zi>b{font-size:12.5px}.tl-zi.lo>b{color:var(--uic1_16_1, #ffa596)}.tl-zi.mid>b{color:var(--uic3_18_1, #ffd27a)}.tl-zi.hi>b{color:var(--uic5_17_1, #7ee2a8)}.tl-zo{display:flex;flex-wrap:wrap;gap:5px}.tl-zo em{font-style:normal;font-size:11.5px;border:1px solid var(--line);border-radius:6px;padding:0 7px}.tl-zi .tl-rcm{justify-self:start}.tl-pp{display:grid;grid-template-columns:1fr 100px;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line);font-size:13px}.tl-pp small{display:block;font-size:11.5px;color:var(--muted)}.tl-pp .v{text-align:right;font-size:12px}.tl-pbar2{display:block;height:7px;border-radius:99px;background:var(--soft);overflow:hidden;margin-top:3px}.tl-pbar2 u{display:block;height:100%;border-radius:99px;background:var(--uic5_14_1, #3fbf7f)}.tl-pbar2 u.ok{background:var(--uic3_16_1, #f2b84e)}.tl-pbar2 u.lo{background:var(--uic1_13_2, #e5604f)}.tl-subs{display:grid;gap:2px}.tl-stl{position:relative;height:34px;border-radius:8px;background:var(--soft);border:1px solid var(--line);margin-bottom:6px}.tl-stl .ax{position:absolute;top:19px;font-size:10.5px;color:var(--faint);transform:translateX(-50%)}.tl-stl .pin{position:absolute;top:3px;transform:translateX(-50%);background:var(--acc);color:var(--on-acc,#fff);font-size:10.5px;font-weight:900;border-radius:5px;padding:0 5px}.tl-sb{display:grid;grid-template-columns:44px minmax(0,1fr) 20px minmax(0,1fr) 46px;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line);font-size:13px}.tl-min{font-weight:900;background:var(--soft);border-radius:7px;text-align:center;padding:3px 0}.tl-sp{display:flex;gap:7px;align-items:center;min-width:0}.tl-sp>div{min-width:0}.tl-sp b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tl-sp em{font-style:normal}.tl-sp small{display:block;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tl-sf img.face,.tl-sf .initials{width:26px;height:26px}.tl-lab{font-style:normal;font-weight:900;color:var(--faint)}.tl-arw{color:var(--faint);text-align:center}.tl-dl{text-align:right;font-weight:900}.tl-em{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;font-size:12px}.tl-em span{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:3px 9px}.tl-em span.w{color:var(--warn)}.tl-cmpb{margin-top:2px}.tl-cmp{grid-column:1/-1;display:grid;gap:2px}.tl-cmp h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tl-cmp h3 select{margin-left:auto;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--panel);color:var(--ink);font-weight:700}.tl-tcs{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:6px}.tl-tc{border:1px solid var(--line);border-radius:12px;padding:8px 12px;background:var(--soft)}.tl-tc.win{border-color:var(--uic5_14_1, #3fbf7f);box-shadow:0 0 0 1px rgba(var(--uic5_14_1r, 63, 191, 127), .4) inset}.tl-tc h4{margin:0;font-size:13.5px}.tl-tc>b{font-size:26px;font-weight:900}.tl-tc small{color:var(--muted);font-size:12px}.tl-cr{display:grid;grid-template-columns:62px minmax(0,1fr) 34px 140px 34px minmax(0,1fr);gap:6px;align-items:center;padding:4px 0;border-top:1px solid var(--line);font-size:12.5px}.tl-cr .p{font-weight:900;color:var(--faint)}.tl-cr .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tl-cr .n i{font-style:normal;font-size:10.5px;font-weight:900;color:var(--faint)}.tl-cr .n.r{text-align:right}.tl-cr>b{text-align:center}.tl-dv{position:relative;display:block;height:8px;border-radius:99px;background:var(--soft)}.tl-dv u{position:absolute;top:0;height:8px;border-radius:99px}.tl-dv:after{content:"";position:absolute;left:50%;top:-3px;width:1px;height:14px;background:var(--line)}.tl-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:8px}.tl-sum>div{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:6px 9px;font-size:11.5px;color:var(--muted)}.tl-sum b{display:block;font-size:13.5px;color:var(--ink)}@media(max-width:1100px){.tl-cr{grid-template-columns:52px minmax(0,1fr) 30px 70px 30px minmax(0,1fr)}.tl-sum{grid-template-columns:1fr 1fr}}.tl-seg{display:inline-flex;margin-left:auto;border:1px solid var(--line);border-radius:8px;overflow:hidden}.tl-seg button{border:0;border-right:1px solid var(--line);background:var(--soft);color:var(--muted);font-size:11.5px;font-weight:800;padding:3px 9px;cursor:pointer}.tl-seg button:last-of-type{border-right:0}.tl-seg button.on{background:var(--acc);color:var(--on-acc,#fff)}.tl-zc h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tl-subm{display:flex;flex-wrap:wrap;align-items:center;gap:0;margin:0 0 8px;border:0;overflow:visible}.tl-subm button{border:1px solid var(--line);border-right:0}.tl-subm button:first-child{border-radius:8px 0 0 8px}.tl-subm button:last-of-type{border-right:1px solid var(--line);border-radius:0 8px 8px 0}.tl-subm small{margin-left:10px;font-size:11.5px;color:var(--faint)}.tl-alt{display:block;color:var(--acc)!important;font-weight:700}.tl-cmpx{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.tl-zones .tz{pointer-events:auto;cursor:pointer}.tl-zones .tz:hover{filter:brightness(1.25)}@media(max-width:1100px){.tl-cmpx{grid-template-columns:1fr}}.tl-legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--muted)}.tl-legend span{display:inline-flex;align-items:center;gap:6px}.tl-legend i{display:inline-block;width:18px;height:4px;border-radius:2px}.tl-legend .lg-ip{background:var(--uic3_17_1, #f2c14e)}.tl-legend .lg-oop{background:var(--uic9_15_1, #7fb4ff)}.tl-legend .lg-ring{width:12px;height:12px;border-radius:50%;border:3px solid var(--uic5_14_1, #3fbf7f);box-shadow:6px 0 0 -3px var(--uic1_13_2, #e5604f)}.tl-legend b{font-size:11px;background:var(--soft);border:1px solid var(--line);border-radius:5px;padding:0 5px;color:var(--uic5_17_1, #7ee2a8)}.tl-rrs{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.tl-rr{font-size:10.5px;font-weight:700;border:1px solid rgba(var(--uic3_17_1r, 255, 190, 60), .45);background:rgba(var(--uic3_17_1r, 255, 190, 60), .08);color:var(--warn);border-radius:6px;padding:1px 6px;cursor:pointer}.tl-rr b{color:var(--ok)}.tl-rr:hover{background:rgba(var(--uic3_17_1r, 255, 190, 60), .18)}.tl-roles td:first-child{width:190px;min-width:190px}.tl-youth .tl-p.sm{grid-template-columns:26px minmax(6em,1fr)}.tl-roles .tl-p.sm{grid-template-columns:26px minmax(0,1fr)}.tl-roles .tl-p.sm b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}.tl-roles{table-layout:fixed;width:100%}.tl-roles td{white-space:normal}.tl-roles th:first-child{width:190px}.tl-roles th:last-child{width:240px}.tl-roles .tl-rc{line-height:1.2}.tl-roles .tl-rc em{display:inline-block;font-style:normal;font-size:11.5px;border:1px solid var(--line);border-radius:6px;padding:1px 6px;margin:2px 4px 2px 0}.tl-roles .tl-rc em.now{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}.tl-roles .tl-rc em b{margin-left:2px}.tl-ok{color:var(--ok)}.tl-rcb{margin-top:6px;justify-self:start}.tl-rcm{font-size:11px;font-weight:700;border:1px dashed var(--line);background:transparent;color:var(--acc);border-radius:7px;padding:2px 7px;cursor:pointer;white-space:nowrap}.tl-rcm:hover{border-style:solid}.tl-pwrap.no-move .tl-pbar,.tl-pwrap.no-move .tl-mvs,.tl-pwrap.no-move .tl-mvnote,.tl-pwrap.no-move .ar,.tl-pwrap.no-move .ad{display:none}.tl-offc{display:grid;gap:10px;justify-items:start;padding:22px}.tl-hcfg{margin-left:6px}.tl-xi{font-style:normal;font-size:10px;color:var(--ok);border:1px solid rgba(var(--uic5_14_1r, 63, 191, 127), .45);border-radius:5px;padding:0 4px}',
      '.tl-even{margin:0 0 14px}.tl-evs{margin:0 0 10px;padding:4px 0 4px 12px;border-left:4px solid var(--acc);font-size:15px;font-weight:700;line-height:1.5;color:var(--ink)}.tl-evs.sm{font-size:13.5px}.tl-evs .ghost{margin-left:6px}.tl-evg{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:12px;max-width:1100px;margin:0 0 8px}.tl-evc{border:1px solid var(--line);border-radius:12px;padding:12px 14px}.tl-evc.best{border:2px solid var(--acc);padding:11px 13px}.tl-evc h5{margin:0 0 8px;font-size:15px;display:flex;gap:6px;align-items:center}.tl-evc h5 em{font-style:normal;font-size:12px;font-weight:700;border:1px solid var(--line);border-radius:6px;padding:1px 6px;color:var(--muted)}.tl-evc h5 em.b{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#fff)}',
      '.tl-evr{display:grid;grid-template-columns:132px 1fr 52px;gap:10px;align-items:center;min-height:44px;font-size:13px}.tl-evr small{display:block;font-size:12px;color:var(--muted)}.tl-evr i{position:relative;height:12px;border-radius:4px;background:linear-gradient(var(--muted),var(--muted)) center/1px 100% no-repeat,var(--soft)}.tl-evr u{position:absolute;top:0;bottom:0;border-radius:3px;background:var(--acc)}.tl-evr u.p{left:50%}.tl-evr u.n{right:50%;background:#dd5b22}.tl-evr b{text-align:right;font-variant-numeric:tabular-nums}.tl-evr.few u{opacity:.45}.tl-evf{display:flex;gap:28px;border-top:1px solid var(--line);margin-top:8px;padding-top:8px;font-size:12px;color:var(--muted)}.tl-evf b{display:block;font-size:17px;font-variant-numeric:tabular-nums}.tl-evf .m b{font-size:21px;line-height:1.2;color:var(--ink)}',
      '.tl-minec{margin-bottom:12px}.tl-minec h4{margin:0 0 6px;font-size:14px}.tl-minec h4 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:6px}.tl-msay{margin:0 0 8px;font-size:13px;line-height:1.55;max-width:80ch}.tl-mseg{display:inline-flex;gap:3px;margin:0 0 8px;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:3px}.tl-mseg button{border:0;background:transparent;color:var(--muted);font-size:12px;font-weight:700;padding:4px 10px;border-radius:6px;cursor:pointer}.tl-mseg button.on{background:var(--acc);color:var(--on-acc,#fff)}.tl-mine td small,.tl-mine th small{display:block;font-size:10.5px;color:var(--faint);font-weight:500}.tl-mine tr.cur td{background:var(--soft)}.tl-mine .fmc i,.fmi{font-style:normal;font-size:9.5px;font-weight:800;border:1px solid var(--line);border-radius:4px;padding:0 3px;margin-right:3px;color:var(--muted)}.te-kbtn{cursor:pointer}.te-kbtn:hover{border-color:var(--acc)}',
      '.tl-card2{display:grid;grid-template-columns:minmax(260px,.8fr) 1.6fr;gap:14px}.tl-card2 h4,.tl-leak h4,.tl-meta h4{margin:0 0 6px;font-size:13px}.tl-card2 h4 small,.tl-leak h4 small,.tl-meta h4 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:4px}.tl-fam{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:6px;align-content:start}.tl-fam p{margin:0;font-size:12px;color:var(--muted)}.tl-fam-r{display:grid;grid-template-columns:minmax(0,1fr) 90px 40px;gap:8px;align-items:center;font-size:12.5px;font-weight:700}.tl-warn{color:var(--warn)!important}',
      '.tl-tab.sm td,.tl-tab.sm th{padding:4px 7px}.tl-f{font-style:normal;display:inline-grid;place-items:center;width:18px;height:18px;border-radius:4px;font-size:10px;font-weight:900;margin-right:2px;color:#fff;background:var(--draw)}.tl-f.W{background:var(--win)}.tl-f.L{background:var(--loss)}',
      '.tl-leak{display:grid;grid-template-columns:1.1fr 1fr;gap:14px}.tl-bands{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;height:130px;align-items:end}.tl-bands div{display:grid;grid-template-rows:1fr auto auto;height:100%;justify-items:center;gap:2px}.tl-bands i{align-self:end;width:70%;min-height:3px;border-radius:5px 5px 2px 2px;background:var(--uic9_14_1, #5b9cf0)}.tl-bands i.lo{background:var(--bad)}.tl-bands b{font-size:13px}.tl-bands small{font-size:10.5px;color:var(--faint)}.tl-hk{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.tl-hk span{font-size:12px;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:3px 9px;color:var(--muted)}.tl-hk b{color:var(--ink)}',
      '.tl-gap{font-style:normal;font-size:11px;background:var(--soft);border:1px solid var(--line);border-radius:6px;padding:0 5px;margin-right:3px;white-space:nowrap}.tl-gap u{text-decoration:none;color:var(--ok);font-weight:800;margin-left:2px}',
      '.tl-mver{display:flex;align-items:center;gap:6px;margin:0 0 10px;font-size:12px}.tl-mver span{color:var(--muted);margin-right:2px}.tl-mver button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700;color:var(--muted);cursor:pointer}.tl-mver button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.6);color:var(--ink)}.tl-mver button:hover{color:var(--ink)}.tl-mver small{color:var(--muted);margin-left:4px;font-size:12px}' +
      '.tl-meta{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;align-items:stretch}@media (max-width:1500px){.tl-meta{grid-template-columns:repeat(2,minmax(0,1fr))}}.tl-mrow>b{white-space:nowrap;flex:none}@media (max-width:640px){.tl-meta{grid-template-columns:1fr}}.tl-meta>div{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.tl-meta-me p{margin:6px 0 0;font-size:12px;color:var(--muted)}.tl-mrow{display:flex;justify-content:space-between;gap:8px;padding:3px 0;border-top:1px solid var(--hair);font-size:12.5px}.tl-mrow span small{display:block;font-size:10.5px;color:var(--faint)}.tl-mrow b{font-size:15px;color:var(--acc)}',
      '.tl-mbar{display:grid;grid-template-columns:minmax(0,1.3fr) 1fr 44px;gap:6px;align-items:center;font-size:12px;padding:2px 0}.tl-mbar i{height:6px;border-radius:4px;background:var(--hair);overflow:hidden}.tl-mbar u{display:block;height:100%;background:var(--uic3_16_1, #f0b23c)}.tl-mbar b{text-align:right;font-size:11px;color:var(--muted)}.tl-tags{display:flex;flex-wrap:wrap;gap:4px;margin:0}.tl-tags em{font-style:normal;font-size:11.5px;background:var(--panel);border:1px solid var(--line);border-radius:6px;padding:1px 7px}.tl-fact{margin:2px 0;font-size:12px;color:var(--muted)}',
      '.tl-opp{display:grid;gap:8px}.tl-opp-r{margin:0;font-size:13px}.tl-opp-r small{color:var(--faint)}.tl-tw{display:grid;gap:4px}.tl-tw span{font-size:12px;background:var(--soft);border-radius:8px;padding:4px 9px}.tl-tw small{display:block;font-size:10.5px;color:var(--faint)}',
      '@media (max-width:1100px){.tl-card2,.tl-leak{grid-template-columns:1fr}}',
      '@media (max-width:1380px){.tl-main{grid-template-columns:1fr}.tl-left{grid-template-columns:minmax(0,600px) minmax(0,1fr);align-items:start}.tl-left .tl-ti{grid-template-columns:1fr}}@media (max-width:1380px){.tl-prow{grid-template-columns:1fr}.tl-pside{display:flex;flex-wrap:wrap;gap:6px}.tl-pside .tl-legend{flex-direction:row;flex-wrap:wrap;padding:6px 10px}}@media (max-width:900px){.tl-left{grid-template-columns:1fr}}@media (max-width:1100px){.tl-head{grid-template-columns:1fr}.tl-guide ol{columns:1}}',
      '@media (max-width:640px){.tl-ti{grid-template-columns:1fr}.tl-kpi{grid-template-columns:repeat(2,1fr)}.tl-tab th:nth-child(3),.tl-tab td:nth-child(3){display:none}}',
      /* tac3-v1: 전술 만들기 3가지 방식 */
      '.t3-ways{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.t3-ways button{display:grid;gap:1px;text-align:left;border:1px solid var(--line);background:var(--panel);border-radius:10px;padding:7px 10px;color:var(--ink);cursor:pointer;min-width:0}.t3-ways button b{font-size:13px;font-weight:800;line-height:1.25}.t3-ways button small{font-size:11px;color:var(--muted);line-height:1.25}.t3-ways button:hover{border-color:rgba(var(--acc-rgb),.6)}.t3-ways button.on{background:rgba(var(--acc-rgb),.16);border-color:rgba(var(--acc-rgb),.85);box-shadow:inset 0 -3px 0 var(--acc)}.t3-ways button.fold{box-shadow:none}.t3-ways .t3-fd{font-style:normal;float:right;color:var(--muted);font-size:11px;margin-left:4px}@media (min-width:901px) and (max-width:1499px){.tl-steps{grid-template-columns:1fr 1fr}.tl-steps>.t3-s1{grid-column:1/-1}}',
      '.t3-own summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--muted)}.t3-own[open] summary{margin-bottom:6px}.t3-s1 .tl-stsum{margin:0}',
      '.t3-pan{display:grid;gap:10px}.t3-box{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:9px 11px;display:grid;gap:6px;align-content:start;min-width:0}.t3-box h5{margin:0;font-size:13px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.t3-box h5 small{font-size:11px;color:var(--faint);font-weight:600}.t3-box h5 select{margin-left:auto;font-size:12px}',
      '.t3-w1{display:grid;grid-template-columns:minmax(300px,.85fr) minmax(0,2fr);gap:10px;align-items:start}.t3-w1b{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;align-items:start}',
      '.t3-heat{border-collapse:separate;border-spacing:3px;font-size:12px;width:100%}.t3-heat th{font-size:11px;color:var(--muted);font-weight:700;text-align:center;white-space:nowrap}.t3-heat tbody th{text-align:left;padding-right:4px}.t3-heat td{text-align:center;border-radius:6px;padding:4px 2px;font-weight:800;font-variant-numeric:tabular-nums}.t3-heat td.hi{background:rgba(var(--uic5_14_1r, 63, 191, 127), .32)}.t3-heat td.ok{background:rgba(var(--uic4_16_2r, 155, 211, 90), .22)}.t3-heat td.mid{background:rgba(var(--uic3_16_1r, 240, 178, 60), .22)}.t3-heat td.lo{background:rgba(var(--uic1_13_2r, 229, 96, 79), .32)}.t3-heat td.na{color:var(--faint)}',
      '.t3-chs{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:12px}.t3-chs>span{font-size:11px;font-weight:800;color:var(--muted);width:30px}.t3-chs em{font-style:normal;border-radius:999px;padding:2px 8px;border:1px solid var(--line)}.t3-chs em.hi{border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .6)}.t3-chs em.lo{border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .7)}',
      '.t3-tops{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.t3-top{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:9px 10px;display:grid;gap:6px;align-content:start;min-width:0}.t3-top.best{border-color:rgba(var(--acc-rgb),.75)}.t3-top.on{outline:2px solid rgba(var(--uic5_14_1r, 63, 191, 127), .5)}',
      '.t3-tt{display:grid;grid-template-columns:46px minmax(0,1fr);gap:8px;align-items:center}.t3-tt small{font-size:11px;color:var(--acc);font-weight:800}.t3-tt b{display:block;font-size:13px;line-height:1.25}.t3-sc{font-size:11.5px;color:var(--muted)}.t3-res{display:block;font-size:11.5px;color:var(--muted);margin-top:2px;line-height:1.35}.t3-res em.v{font-style:normal;font-weight:800;color:var(--ink)}.t3-res.pos em.v{color:var(--ok)}.t3-res.neg em.v{color:var(--bad,var(--uic1_13_2, #e5534b))}.t3-res.na{color:var(--faint)}.t3-resn{grid-column:1/-1;margin:2px 0 0;font-size:12px;color:var(--muted);line-height:1.5}.t3-resn b{color:var(--ink)}.t3-sc strong{font-size:17px;font-weight:900;margin-right:4px;font-variant-numeric:tabular-nums}',
      '.t3-mini{width:46px;height:46px}.t3-mini rect{fill:var(--uic5_7_0, #1a4831);stroke:var(--uic5_8_0, #24593f)}.t3-mini line{stroke:rgba(255,255,255,.25);stroke-width:1}.t3-mini circle{fill:#fff;opacity:.9}',
      '.t3-sbar{display:flex;height:7px;border-radius:4px;background:var(--hair);overflow:hidden}.t3-sbar i{display:block;height:100%}.t3-sbar .a{background:var(--acc)}.t3-sbar .b{background:var(--uic5_14_1, #3fbf7f)}.t3-sbar .c{background:var(--uic1_13_2, #e5604f);margin-left:-1px}',
      '.t3-key,.t3-why{margin:0;font-size:12px;color:var(--muted)}.t3-key em{font-style:normal;font-size:10.5px;color:var(--faint)}.t3-why{color:var(--ink)}.t3-top button{justify-self:start}',
      '.t3-fx{margin:0;font-size:12.5px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;align-items:center}.t3-fx s{color:var(--faint)}.t3-fx small{grid-column:1;font-size:11.5px;color:var(--muted)}.t3-fx button{grid-column:2;grid-row:1/span 2}',
      '.t3-pre{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.t3-pre>small{font-size:11.5px;font-weight:800;color:var(--muted);margin-right:2px}.t3-pre .t3-tip{font-weight:600;color:var(--faint);margin-left:auto}.t3-pre button{border:1px solid rgba(var(--acc-rgb),.45);background:var(--panel);color:var(--ink);border-radius:8px;padding:4px 10px;font-size:12.5px;font-weight:700;cursor:pointer}.t3-pre button:hover{background:rgba(var(--acc-rgb),.14)}',
      '.t3-w2{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:12px;align-items:start}.t3-cols{display:grid;grid-template-columns:1.15fr 1fr 1fr;gap:10px}.t3-col{display:grid;gap:7px;align-content:start;min-width:0}.t3-col h5{margin:0;font-size:12.5px}',
      '.t3-sub small{display:block;font-size:11px;font-weight:800;color:var(--faint);margin-bottom:3px}.t3-chips{display:flex;flex-wrap:wrap;gap:4px}.t3-chips button{border:1px solid var(--line);background:var(--panel);border-radius:999px;padding:3px 9px;font-size:12px;font-weight:700;color:var(--ink);cursor:pointer}.t3-chips button:hover{border-color:rgba(var(--acc-rgb),.6)}.t3-chips button.on{background:rgba(var(--acc-rgb),.18);border-color:rgba(var(--acc-rgb),.85)}.t3-chips button.s2{background:rgba(var(--acc-rgb),.34);font-weight:900}',
      '.t3-side{display:grid;gap:8px;align-content:start;background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:9px 10px}.t3-q{display:flex;gap:5px}.t3-q input{flex:1;min-width:0;font-size:13px}.t3-heard{margin:0;font-size:12px;color:var(--muted)}.t3-heard em{font-style:normal;margin-left:4px;padding:1px 7px;border-radius:999px;background:rgba(var(--acc-rgb),.16);color:var(--ink)}',
      '.t3-map{width:100%;max-height:170px}.t3-map rect{fill:var(--panel);stroke:var(--line)}.t3-map line{stroke:var(--hair);stroke-dasharray:2 2}.t3-map text{font-size:5.6px;fill:var(--muted);font-weight:700}.t3-map .sq{fill:rgba(var(--uic5_14_1r, 63, 191, 127), .18);stroke:var(--uic5_14_1, #3fbf7f);stroke-dasharray:2 1.5}.t3-map .sqt{fill:var(--uic5_14_1, #3fbf7f)}.t3-map .me{fill:var(--acc)}.t3-map .met{fill:var(--ink);font-weight:800}',
      '.t3-mt{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 10px}.t3-mt div{display:grid;grid-template-columns:auto minmax(30px,1fr) auto;gap:6px;align-items:center;font-size:11.5px}.t3-mt span{color:var(--muted);font-weight:700;white-space:nowrap}.t3-mt i{height:6px;border-radius:4px;background:var(--hair);overflow:hidden}.t3-mt u{display:block;height:100%;background:var(--muted)}.t3-mt u.hi{background:var(--uic5_14_1, #3fbf7f)}.t3-mt u.ok{background:var(--uic4_16_2, #9bd35a)}.t3-mt u.mid{background:var(--uic3_16_1, #f0b23c)}.t3-mt u.lo{background:var(--uic1_13_2, #e5604f)}.t3-mt b{font-size:12px;white-space:nowrap}.tl-left>.t3-mt{grid-column:1/-1;grid-template-columns:repeat(4,minmax(0,1fr));background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:8px 10px}',
      '.t3-side .t3-mt{grid-template-columns:1fr}.t3-fm{display:flex;gap:6px;align-items:center}.t3-fm small{font-size:11.5px;color:var(--muted);font-weight:700}.t3-fm select{flex:1;min-width:0}.t3-acts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:flex-end}.t3-fit{font-size:12px;color:var(--muted);margin-right:auto}.t3-fit b{font-size:15px}',
      '.t3-w3{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(300px,1fr);gap:10px;align-items:start}.t3-fxt{width:100%;border-collapse:collapse;font-size:12.5px}.t3-fxt th{text-align:left;font-size:11px;color:var(--faint);font-weight:800;padding:3px 6px;border-bottom:1px solid var(--line)}.t3-fxt td{padding:3px 6px;border-bottom:1px solid var(--hair);white-space:nowrap}.t3-fxt td:first-child{white-space:normal}.t3-fxt tr.t3-g th{color:var(--acc);padding-top:6px;border-bottom:0}.t3-fxt td.ok{color:var(--uic5_14_1, #3fbf7f);font-weight:900;text-align:center}.t3-fxt td.no{color:var(--uic1_13_2, #e5604f);font-weight:900;text-align:center}.t3-fmf h3{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.t3-fmf h3 small{font-weight:600;color:var(--muted)}.t3-fmf h3 button{margin-left:auto}.t3-fmf.bad h3{color:var(--uic1_13_2, #e5604f)}.t3-fmfs{margin:6px 0 4px 18px;padding:0;font-size:13px;line-height:1.55}.t3-fmfs small{display:block;color:var(--muted);font-size:11.5px}.t3-fmfd{columns:2 300px;margin:6px 0;padding-left:18px;font-size:12.5px;line-height:1.5}.t3-fmfd li.h{list-style:none;margin:5px 0 1px -18px;color:var(--acc);font-weight:800;font-size:11.5px;break-after:avoid}.t3-fmfd{list-style:none;padding-left:0}.t3-fmfd li.h{margin-left:0}.t3-fmfd label{display:flex;gap:6px;align-items:flex-start;cursor:pointer;padding:1px 0}.t3-fmfd label input{margin-top:3px;flex:none}.t3-fmfd label.on span{color:var(--muted);text-decoration:line-through}.t3-fmft{margin:4px 0 6px;padding:8px 10px;border-radius:8px;background:var(--bg2,rgba(var(--uin24r, 127, 127, 127), .08));font-size:14px;line-height:1.45}.t3-fmft em{font-style:normal;font-weight:800;margin-left:6px}.t3-fmft em.lo{color:var(--uic1_14_1, #f07a6a)}.t3-fmft em.mid{color:var(--uic3_16_1, #f0b23c)}.t3-fmft em.hi{color:var(--uic5_15_1, #4cc27f)}[data-theme="light"] .t3-fmft em.lo{color:var(--uic1_11_2, #c0392b)}[data-theme="light"] .t3-fmft em.mid{color:var(--uic2_11_1, #b45309)}[data-theme="light"] .t3-fmft em.hi{color:var(--uic5_10_1, #1e7d46)}.t3-fmft small{display:block;color:var(--muted);font-size:12px}.t3-fmfp{display:flex;align-items:center;gap:8px;margin:6px 0 0;font-size:13px}.t3-fmfp .tl-gbar{flex:1;max-width:320px;margin:0}.tl-step h4 .t3-cfg{margin-left:auto;padding:2px 7px;font-size:12px;line-height:1.2}.t3-src{white-space:nowrap}.t3-src i{display:inline-flex;gap:2px;vertical-align:middle;margin-right:5px}.t3-src u{display:block;width:7px;height:7px;border-radius:50%;background:var(--faint);opacity:.45;text-decoration:none}.t3-src u.y{background:var(--uic5_14_1, #3fbf7f);opacity:1}.t3-src u.n{background:var(--uic1_13_2, #e5604f);opacity:1}.t3-src b{font-variant-numeric:tabular-nums}.t3-src em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--uic3_15_1, #e0a33a);margin-left:5px}[data-theme="light"] .t3-src u.y{background:var(--uic5_11_1, #15803d)}[data-theme="light"] .t3-src u.n{background:var(--uic1_10_2, #b91c1c)}[data-theme="light"] .t3-src em{color:var(--uic2_11_1, #a16207)}.t3-ef{color:var(--muted);font-variant-numeric:tabular-nums}',
      '.t3-diff{display:grid;gap:4px}.t3-diff button{justify-self:start}.t3-diff ol{margin:0;padding-left:20px;font-size:12.5px;display:grid;gap:2px}',
      '.t3-rmap{position:relative;aspect-ratio:100/72;border-radius:10px;background:repeating-linear-gradient(180deg,var(--uin13, #17402c) 0 12%,var(--uic5_7_0, #1a4831) 12% 24%);border:1px solid var(--uic5_8_0, #24593f)}.t3-rmap span{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;background:rgba(0,0,0,.55);color:#fff;border-radius:7px;padding:2px 6px;line-height:1.15;white-space:nowrap}.t3-rmap b{font-size:11.5px}.t3-rmap small{font-size:10.5px;color:var(--uin36, #cfe9d8)}',
      '.t3-tog{display:flex;gap:6px;align-items:center;font-size:12.5px;font-weight:700;cursor:pointer}.t3-cav{margin:0;font-size:11px;color:var(--faint)}',
      '.tl-long-b{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px}@media (max-width:1100px){.tl-long-b{grid-template-columns:1fr}}.tl-lg{display:flex;flex-direction:column;gap:6px;min-width:0}.tl-lg h4{margin:0;font-size:13.5px}.tl-lg h4 small{font-weight:600;color:var(--faint);font-size:11px;margin-left:6px}.tl-lg p{margin:0}.tl-lgw{font-size:12px;color:var(--warn);font-weight:600}.tl-lgc{display:grid;grid-template-columns:auto auto auto;justify-content:start;gap:2px 8px;align-items:center;font-size:12.5px;padding:6px 8px;border-radius:8px;background:var(--soft)}.tl-lgc em{font-style:normal;font-weight:800;font-size:15px}.tl-lgc em.k{color:var(--warn)}.tl-lgc em.g{color:var(--ok)}.tl-lgc small{grid-column:1/-1;color:var(--muted);font-size:11.5px}.tl-gears{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.tl-gears div{display:flex;flex-direction:column;gap:1px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;font-size:12px}.tl-gears small{color:var(--faint);font-size:10.5px}.tl-gears span{color:var(--muted);font-size:11.5px;line-height:1.35}.tl-lgf summary{cursor:pointer;font-size:12px;font-weight:700;color:var(--muted)}.tl-lgf ul{margin:4px 0 0;padding-left:16px;font-size:11.5px;color:var(--muted);line-height:1.45}.tl-hf{display:grid;grid-template-columns:minmax(0,1fr) auto 34px;gap:2px 8px;align-items:center;font-size:12.5px;padding:4px 0;border-bottom:1px solid var(--hair)}.tl-hf span{display:flex;flex-direction:column}.tl-hf span small{color:var(--faint);font-size:10.5px}.tl-hf i{display:flex;gap:2px}.tl-hf i u{width:8px;height:8px;border-radius:2px;background:rgba(var(--acc-rgb),.55)}.tl-hf.hot i u{background:var(--warn)}.tl-hf em{font-style:normal;font-weight:700;text-align:right}.tl-hf p{grid-column:1/-1;font-size:12px;display:flex;flex-direction:column;gap:1px}.tl-hf p span{display:block}.tl-hf p small{color:var(--muted);font-size:11px}',
      '.tl-lt{margin-top:10px;border-top:1px solid var(--line);padding-top:8px}.tl-lt summary{cursor:pointer;font-weight:750;font-size:13.5px}.tl-lt summary small{font-weight:500;color:var(--faint);font-size:11px;margin-left:6px}.tl-lt table{width:100%;border-collapse:separate;border-spacing:4px;table-layout:fixed;margin-top:4px}.tl-lt th{font-size:11.5px;color:var(--muted);font-weight:600;text-align:center}.tl-lt thead th:first-child{width:104px}.tl-lt tbody th{text-align:left;color:var(--ink);font-weight:700;font-size:12px}.tl-lt td{white-space:normal;overflow-wrap:anywhere;word-break:keep-all;border:1px solid var(--line);border-radius:7px;padding:5px 7px;font-size:11.5px;line-height:1.35;vertical-align:top;color:var(--muted)}.tl-lt td span{display:block}.tl-lt td b{display:block;color:var(--ink);font-size:12px}.tl-lt td.pro{border-color:rgba(var(--uic8_14_1r, 90, 170, 255), .55);background:rgba(var(--uic8_14_1r, 90, 170, 255), .08)}.tl-lt td.cha,.tl-lt td.cha2{border-color:rgba(var(--uic2_15_1r, 255, 140, 80), .55);background:rgba(var(--uic2_15_1r, 255, 140, 80), .08)}.tl-lt td.hold{border-color:rgba(var(--uic10_14_2r, 170, 130, 255), .55);background:rgba(var(--uic10_14_2r, 170, 130, 255), .08)}',
      '.t3-lvc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 14px;align-items:start}@media (max-width:1300px){.t3-lvc{grid-template-columns:1fr}}.t3-tune{margin-top:10px}.t3-tg{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px 22px;align-items:start}@media (max-width:1250px){.t3-tg{grid-template-columns:1fr}}.t3-pl{display:flex;flex-direction:column;gap:5px}.t3-pl>b{font-size:13px}.t3-lv{display:flex;flex-direction:column;gap:5px}.t3-lvh{display:flex;flex-direction:column;gap:1px}.t3-lvh b{font-size:13px}.t3-lvh small{font-size:11.5px;color:var(--muted)}.t3-seg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.t3-seg button{display:flex;flex-direction:column;align-items:center;gap:1px;padding:5px 4px;border:1px solid var(--line);border-radius:7px;background:transparent;color:inherit;font-size:12.5px;font-weight:700;cursor:pointer}.t3-seg button small{font-size:10.5px;font-weight:500;color:var(--muted)}.t3-seg button.on{border-color:var(--acc);background:rgba(var(--acc-rgb),.16)}.t3-seg button:disabled{opacity:.45;cursor:default}',
      '.t3-cmp table{width:100%;border-collapse:collapse;font-size:12.5px}.t3-cmp th{text-align:left;font-size:11px;color:var(--faint);font-weight:800;padding:3px 6px;border-bottom:1px solid var(--line)}.t3-cmp td{padding:5px 6px;border-bottom:1px solid var(--hair);white-space:nowrap}.t3-cmp tbody tr{cursor:pointer}.t3-cmp tbody tr:hover{background:var(--soft)}.t3-cmp tr.sel td:first-child{box-shadow:inset 3px 0 0 var(--acc);font-weight:800}.t3-cmp tr.t3-cur td{color:var(--muted);border-bottom:1px dashed var(--line,rgba(var(--uin24r, 127, 127, 127), .3));cursor:default}.t3-cmp tr.t3-cur td:first-child{font-weight:700}.tl-pcap{margin:4px 0 6px;font-size:12px;color:var(--muted)}.tl-pcap b{color:var(--text,inherit)}.t3-cmp .t3-na{color:var(--faint);white-space:normal}',
      '.t3-offer{margin-left:4px;border:1px solid rgba(var(--acc-rgb),.7);background:rgba(var(--acc-rgb),.16);color:var(--ink);border-radius:7px;padding:2px 8px;font-size:12px;font-weight:800;cursor:pointer}',
      '[data-theme="light"] .t3-pan b.ok,[data-theme="light"] .t3-pan strong.ok,[data-theme="light"] .t3-mt b.ok,[data-theme="light"] .t3-cmp b.ok{color:var(--uic4_11_1, #4d7c0f)}[data-theme="light"] .t3-pan b.hi,[data-theme="light"] .t3-pan strong.hi,[data-theme="light"] .t3-mt b.hi,[data-theme="light"] .t3-cmp b.hi,[data-theme="light"] .t3-fxt td.ok,[data-theme="light"] .t3-map .sqt{color:var(--uic5_11_1, #15803d);fill:var(--uic5_11_1, #15803d)}[data-theme="light"] .t3-pan b.mid,[data-theme="light"] .t3-mt b.mid,[data-theme="light"] .t3-pan strong.mid,[data-theme="light"] .t3-cmp b.mid{color:var(--uic2_11_1, #b45309)}[data-theme="light"] .t3-fxt td.no,[data-theme="light"] .t3-mt b.lo,[data-theme="light"] .t3-pan b.lo,[data-theme="light"] .t3-pan strong.lo{color:var(--uic1_10_2, #b91c1c)}',
      '@media (max-width:1500px){.t3-w1{grid-template-columns:1fr}.t3-w2{grid-template-columns:minmax(0,1fr) 270px}}@media (max-width:1200px){.t3-w2,.t3-w3,.t3-w1b{grid-template-columns:1fr}.t3-cols{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (max-width:900px){.t3-tops,.t3-cols{grid-template-columns:1fr}.t3-ways{grid-template-columns:1fr}.tl-left>.t3-mt{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    ].join('\n');
    document.head.appendChild(c);
  })();
  document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('tl-mvd')) S.mvOpen = t.open; }, true);
  // t3-own-keep-v1 (미들즈브러 7/13: comparing 6 styles meant opening '직접 고르기' 6 times): the fold stays as the user left it after a pick
  document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('t3-own')) S.ownOpen = t.open; }, true);

  // tl-easy-v1 styles: steps row (① ② ③), three plain numbers, folders. Plain classes only (no :has), ≥12px text.
  (function () {
    if (document.getElementById('tl-ez-css')) return; var c = document.createElement('style'); c.id = 'tl-ez-css';
    c.textContent = [
      '.te-head{grid-template-columns:minmax(0,1fr) auto}.te-head .tl-stsum{margin:4px 0 0;font-size:12.5px;color:var(--muted)}',
      '.te-guide{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:4px 0 0;font-size:13px;color:var(--muted)}.te-guide i{font-style:normal;display:inline-flex;align-items:center;gap:5px;background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:2px 10px 2px 3px;color:var(--ink);font-weight:700}',
      '.te-guide u{text-decoration:none;width:18px;height:18px;border-radius:50%;background:var(--acc);color:#fff;font-size:11px;font-weight:800;display:grid;place-items:center}.te-guide .t3{color:var(--faint);font-size:12.5px}',
      '.te-kpis{display:grid;grid-template-columns:repeat(3,minmax(140px,190px));gap:8px}.te-kpis>div{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:7px 11px;min-width:0}',
      '.te-kpis span{display:block;font-size:12px;color:var(--muted);font-weight:700}.te-kpis b{font-size:22px;font-weight:900;font-variant-numeric:tabular-nums}.te-kpis em{font-style:normal;font-size:13px;font-weight:700;margin-left:6px}.te-kpis small{display:block;font-size:12px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.te-kpis .hi,.te-kpis .ok,.te-t .hi,.te-t .ok,.te-wr .hi,.te-wr .ok,.te-t .good,.te-kpis .good{color:var(--uic5_14_1, #3fbf7f)}.te-kpis .mid,.te-t .mid,.te-wr .mid{color:var(--uic3_16_1, #f2b632)}.te-kpis .lo,.te-t .lo,.te-wr .lo,.te-t .bad,.te-kpis .bad{color:var(--uic1_13_2, #ef5b5b)}.te-kpis .t3,.te-t .t3{color:var(--faint)}',
      'html[data-theme="light"] .te-kpis .hi,html[data-theme="light"] .te-kpis .ok,html[data-theme="light"] .te-t .good,html[data-theme="light"] .te-t .hi,html[data-theme="light"] .te-t .ok,html[data-theme="light"] .te-wr .hi,html[data-theme="light"] .te-wr .ok,html[data-theme="light"] .te-kpis .good{color:var(--uic5_10_1, #0f7a3d)}html[data-theme="light"] .te-kpis .mid,html[data-theme="light"] .te-t .mid,html[data-theme="light"] .te-wr .mid{color:var(--uic3_10_1, #8a5d00)}html[data-theme="light"] .te-kpis .lo,html[data-theme="light"] .te-t .lo,html[data-theme="light"] .te-t .bad,html[data-theme="light"] .te-wr .lo,html[data-theme="light"] .te-kpis .bad{color:var(--uic1_11_2, #c62f2f)}',
      '.te-steps{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1.15fr) minmax(0,.8fr);gap:14px;align-items:stretch}',
      '.te-step{display:flex;flex-direction:column;gap:8px;min-width:0}.te-step>h3{display:flex;align-items:center;gap:8px;margin:0}.te-step>h3>i{font-style:normal;width:22px;height:22px;border-radius:50%;background:var(--acc);color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center;flex:none}.te-step>h3 .t3-cfg{margin-left:auto}',
      '.te-seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:3px}',
      '.te-seg button{display:grid;gap:1px;text-align:center;border:0;background:none;border-radius:6px;padding:5px 4px;color:var(--muted);cursor:pointer;min-width:0}.te-seg button b{font-size:13px}.te-seg button small{font-size:11.5px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.te-seg button.on{background:var(--panel);color:var(--ink);box-shadow:inset 0 -2px 0 var(--acc)}.te-seg button:hover{color:var(--ink)}',
      '.te-t{width:100%;border-collapse:collapse}.te-t th,.te-t td{padding:6px 5px;border-bottom:1px solid var(--line);font-size:13px;text-align:left;vertical-align:middle}.te-t th{font-size:12px;color:var(--faint);font-weight:700}.te-t .r{text-align:right;white-space:nowrap}.te-t tr.now td{background:var(--soft)}',
      '.te-tag{font-style:normal;display:inline-block;font-size:11.5px;font-weight:700;padding:0 6px;border-radius:4px;background:var(--soft);border:1px solid var(--line);color:var(--muted);margin-left:6px}.te-tag.ht{color:var(--acc);border-color:var(--acc)}',
      '.te-keep{margin:0;padding:7px 10px;border-radius:7px;background:rgba(var(--uic5_14_1r, 63, 191, 127), .1);border:1px solid rgba(var(--uic5_14_1r, 63, 191, 127), .35);font-size:13px;color:var(--ink)}',
      '.te-p{margin:0;font-size:13.5px;line-height:1.5}.te-p .good{color:var(--uic5_14_1, #3fbf7f)}.te-p .warn{color:var(--uic3_16_1, #f2b632)}html[data-theme="light"] .te-p .warn{color:var(--uic3_10_1, #8a5d00)}html[data-theme="light"] .te-p .good{color:var(--uic5_10_1, #0f7a3d)}',
      '.te-fine{margin:0;font-size:12px;color:var(--faint);line-height:1.5}.te-sub{margin:0;font-size:12.5px;font-weight:700;color:var(--muted)}.te-ok{margin:0;font-size:13px;color:var(--uic5_14_1, #3fbf7f);font-weight:700}html[data-theme="light"] .te-ok{color:var(--uic5_10_1, #0f7a3d)}',
      '.te-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.te-link{border:0;background:none;color:var(--acc);font-weight:700;font-size:12.5px;padding:2px 0;cursor:pointer;text-align:left;align-self:flex-start}',
      '.te-ch{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px;padding:7px 0;border-bottom:1px solid var(--line)}.te-ch .w{font-weight:800;font-size:13.5px}.te-ch .w .fr{color:var(--faint);font-weight:600}.te-ch .w .to{color:var(--uic3_16_1, #f2b632)}html[data-theme="light"] .te-ch .w .to{color:var(--uic3_10_1, #8a5d00)}',
      '.te-ch .y{grid-column:1;font-size:12.5px;color:var(--muted);line-height:1.45}.te-ch>button{grid-row:1/3;grid-column:2;align-self:center}',
      '.te-big{width:100%;min-height:40px;font-size:14.5px;font-weight:800}.te-ol{margin:0;padding-left:18px;display:grid;gap:3px;font-size:12.5px;color:var(--muted)}.te-ol b{color:var(--ink)}',
      '.te-own{margin-top:auto}.te-own summary{font-size:12.5px}',
      '.te-weak{display:grid;gap:2px}.te-weak h3{margin-bottom:4px}.te-wr{display:grid;grid-template-columns:110px minmax(0,1fr) auto;gap:10px;align-items:center;padding:7px 0;border-bottom:1px solid var(--line)}',
      '.te-wr .pos{font-weight:800;font-size:13.5px}.te-wr .pos small{display:block;font-size:12px;color:var(--faint);font-weight:600}.te-wr .who{font-size:13px;color:var(--muted)}.te-wr .who b{color:var(--ink)}',
      '.te-ck{display:grid;gap:1px;padding:6px 0;border-bottom:1px solid var(--line)}.te-ck b{font-size:13px}.te-ck span{font-size:12.5px;color:var(--muted)}.te-weak .te-sub{margin-top:6px}',
      '.te-folds{display:grid;gap:8px}.te-fh{display:flex;align-items:baseline;gap:10px}.te-fh b{font-size:15px}.te-fh span{font-size:12px;color:var(--faint)}.te-fh .te-link{margin-left:auto}',
      '.te-fold{background:var(--panel);border:1px solid var(--line);border-radius:10px}.te-fold>summary{list-style:none;cursor:pointer;display:flex;align-items:baseline;gap:10px;padding:10px 14px}.te-fold>summary::-webkit-details-marker{display:none}',
      '.te-fold>summary::before{content:"▸";color:var(--faint);font-size:12px}.te-fold[open]>summary::before{content:"▾"}.te-fold>summary b{font-size:14px;white-space:nowrap}.te-fold>summary span{font-size:12px;color:var(--faint);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.te-fb{padding:0 14px 14px;display:grid;gap:12px;min-width:0}.te-fb>.card{margin:0}',
      '.tl-pitch:not(.m-oop) .tl-abs.full .tl-oop{display:none}.tl-abs.full .tl-ip,.tl-abs.full .tl-oop{font-size:11.5px}',   // Korean names: one line per player (공 없을 때 판에서는 그 역할), so the D and DM rows never overlap
      '.te-gl{margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px 18px}.te-gl dt{font-weight:800;font-size:13px}.te-gl dd{margin:1px 0 0;font-size:12.5px;color:var(--muted);line-height:1.5}',
      '@media (max-width:1380px){.te-steps{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.te-steps>.te-step:last-child{grid-column:1/-1}.te-steps>.te-step:last-child .te-big{max-width:460px}.te-head{grid-template-columns:1fr}}',
      '@media (max-width:1380px) and (min-width:1001px){.tl-main{grid-template-columns:minmax(0,1fr) minmax(320px,.8fr)}.tl-left{grid-template-columns:minmax(0,1fr)}}',
      '@media (max-width:900px){.te-steps{grid-template-columns:1fr}.te-kpis{grid-template-columns:repeat(3,minmax(0,1fr))}}'
    ].join('\n'); document.head.appendChild(c);
  })();
  // tsim-v1: the expected shapes of the plan in use (마무리 · 공 없을 때), for 엔진 통역's 예상 ↔ 실제 line
  function expShape(d) { try { var t = load(d).cur; if (!t) return null; var ti; try { ti = tiOf(t, evaluate(d, t)); } catch (e2) { ti = t.ti || STYLES[t.st].ti; } var M = moves(t, ti); return { form: t.form, att: shapeOf(M, 'i'), def: shapeOf(M, 'o') }; } catch (e) { return null; } }
  Y.mods.tactic = { slp: { KIND, goneOf, load, absenceTarget }, roleAb: roleAb, tiClash: tiClash, cornerPlan: cornerPlan, sim: { MOVE_IP: MOVE_IP, MOVE_OOP: MOVE_OOP, FORMS: FORMS, slotsOf: slotsOf, newTactic: newTactic, moves: moves, shapeOf: shapeOf, tiOf: tiOf, SLOT_ROLES: SLOT_ROLES }, expShape: expShape, xi: function () { return S.d ? xiLine(load(S.d).cur) : ''; }, fold: function (id) { var m = /^tab:(\w+)$/.exec(id || ''), pg0 = pgGet(), to = m ? (Object.keys(PG_TABS).filter(function (k) { return PG_TABS[k].indexOf(m[1]) >= 0; })[0] || 'tune') : id === 'ti' ? 'tune' : id === 'run' || id === 'opp' ? 'prep' : id === 'rd' || id === 'gl' || id === 'rows' ? 'rec' : pg0; var ch = to !== pg0; if (m) { ch = ch || S.tab !== m[1]; S.tab = m[1]; if (to === 'tune' && S.tsub !== 'squad') { S.tsub = 'squad'; ch = true; } } else if (id === 'ti') { if (S.tsub !== 'ti') { S.tsub = 'ti'; ch = true; } } else if (id && !S.fo[id]) { S.fo[id] = 1; foSave(); ch = true; } if (to !== pg0) pgSet(to); if (ch) redraw(); }, page: function (v) { pgSet(v); redraw(); }, lib: { LIB: LIB, tac: libTac, name: libName, sig: function (t) { return libSig(t, tiOf(t, null)); }, guide: function (t) { return guide(t, evaluate(S.d, t), tiOf(t, null)); } }, compose: compose, parseKw: parseKw, KW: KW, html: html, cur: function (d) { return load(d).cur; }, evaluate: evaluate, sellImpact: sellImpact, recommend: recommend, parseText: parseText, FORMS: FORMS, STYLES: STYLES };
  // TLX reads the same FM vocabulary, slot rules and 27.2 aggregates as this lab.
  Y.mods.tactic.tlx = Object.freeze({
    roleKey, roleName, roleAb, slotRoles, kindOf, slotsOf, fmPos, fmShapeOf, fmRoleTxt, fmMind,
    FM_TI_KO, FM_TI_VAL, FM_TI_V, FM_KO, EZ_POS, DM_TWIN, FX_ROWS, FX272, FX_ROLE272, META272
  });
})();
