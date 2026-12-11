/* 야고비 6 — 🧠 전술 연구실 › 움직임 4단계 · 연쇄 반응 · 동선 경고 · 📒 역할 사전 (mod-tacsim.js · tsim-v1)
   jacob 12-10 23:55 KST picked "그림대로 ①②③ 합치기" for the tactic-simulator zip he sent: no new screen; the lab's pitch gets a 4th
   step (빌드업 between 기본 and 마무리), one-line reasons when a team-mate's role moves another man (연쇄 반응), warnings while
   building (같은 칸 · 폭 · 남는 수비 · 박스 침투 — the same 6 × 4 zones as 엔진 통역 › 두 선수), and a role dictionary in FM27 names.
   Everything here is a sketch from FM27's role descriptions, never the match engine; read/guide only, nothing goes to FM.
   Loaded lazily the first time the lab opens (YG.loadMod('tacsim')); without it the lab draws exactly as before. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  Y.mods = Y.mods || {};

  // ── role groups (FM27 SC_ROLES keys) ──
  function set(s) { var o = {}; s.split(' ').forEach(function (k) { o[k] = 1; }); return o; }
  var IFB3 = set('n_ifb'),                                   // comes inside on the back line → third centre-back
    INV = set('n_invfb n_iwb n_invwb'),                      // comes inside into midfield
    HB = set('n_hb'),
    WIDE_FB = set('n_wbip n_awb n_fbip'),                    // keeps the touchline with the ball
    INSIDE_W = set('n_if n_isw n_hsw n_wf n_wpm'),           // wide man who comes inside
    DROP_ST = set('n_f9 n_dlf'),
    RUNNER = set('n_if n_wf n_isw n_ss n_b2b n_b2bp n_chm n_amip n_hsf n_chf n_awb'),
    OUTLET = set('n_wowg n_wowm n_iow n_coam n_soam n_cocf n_socf');

  // ── one line per role: what it does (FM27 role descriptions, said plainly) ──
  var DESC = {
    n_bpgk: '센터백 사이까지 나와 받아 주고 짧게 풀어요', n_nngk: '위험 없이 멀리 · 안전하게 처리해요', n_gk: '골문 가까이 서서 막는 데 집중해요',
    n_lhk: '골라인을 지키며 선방에 집중해요', n_skp: '박스 밖까지 나와 뒷공간으로 온 공을 걷어내요',
    n_cb: '라인을 지키며 상대 공격수를 막아요', n_bpcb: '자리는 센터백 그대로, 앞으로 찌르는 패스를 더 자주 해요', n_nncb: '위험한 패스 없이 바로 걷어내요',
    n_acb: '공을 몰고 중원까지 올라가요', n_ocb: '3백 바깥에서 측면으로 올라가 겹쳐 뛰어요', n_wcb: '3백 옆에서 넓게 벌려 측면 빌드업을 도와요',
    n_scb: '라인 앞으로 튀어나가 공격수를 먼저 막아요', n_ccb: '반 발 뒤에서 뒷공간을 지켜요', n_swcb: '측면으로 튀어나가 윙어를 먼저 막아요', n_cwcb: '측면 뒷공간을 커버해요',
    n_fbip: '측면에서 받쳐 주다 가끔 올라가요', n_wbip: '터치라인을 따라 높이 올라가 폭을 줘요', n_awb: '거의 윙어처럼 끝까지 올라가요',
    n_ifb: '안으로 좁혀 세 번째 센터백이 돼요', n_invfb: '안쪽 중원으로 들어가 수비형 미드필더 옆에 서요', n_iwb: '안쪽 반공간으로 올라가 중원을 도와요',
    n_invwb: '중원 높이까지 안으로 들어가 패스를 받아요', n_plwb: '측면 · 반공간에서 패스를 뿌려요',
    n_fb: '수비 라인에 맞춰 측면을 지켜요', n_hfb: '깊게 머물며 크로스와 뒷공간을 막아요', n_pfb: '앞으로 나가 상대 윙어를 일찍 압박해요',
    n_wb: '측면 대형으로 돌아와 지켜요', n_hwb: '깊게 머물며 측면 뒷공간을 지켜요', n_pwb: '높은 곳에서 상대 측면을 일찍 압박해요',
    n_dmip: '수비 앞에서 짧게 연결해요', n_dlp: '수비 앞 깊은 곳에서 템포를 조율해요', n_hb: '공을 가지면 두 센터백 사이로 내려가 3백을 만들어요',
    n_b2b: '우리 박스부터 상대 박스까지 위아래로 뛰어요', n_b2bp: '올라가면서 패스와 드리블로 전진해요',
    n_dm: '자리를 지키며 수비 앞을 막아요', n_ddm: '수비 때 수비 라인까지 내려가 사실상 센터백이 돼요', n_sdm: '수비 라인 바로 앞을 지키며 패스길을 막아요',
    n_pdm: '튀어나가 공 가진 선수를 압박해요', n_wcdm: '측면 쪽으로 가서 풀백 뒤를 메워요',
    n_cmip: '중원에서 공을 돌리며 받쳐 줘요', n_chm: '반공간 · 측면 채널로 앞으로 파고들어요', n_mpm: '중원을 넓게 돌며 내려와 받고 조율해요',
    n_ap: '라인 사이 빈 곳으로 가서 킬패스를 노려요', n_amip: '라인 사이에서 받아 슈팅 · 패스해요', n_wcm: '측면 쪽으로 벌려 측면을 도와요',
    n_cm: '중원 대형을 지켜요', n_pcm: '튀어나가 공 가진 선수를 압박해요', n_scm: '수비 앞에서 가운데 패스길을 막아요', n_wccm: '측면 뒤를 메워 줘요',
    n_wmip: '측면에서 크로스 · 패스로 받쳐 줘요', n_wgip: '터치라인 끝까지 벌려 돌파 · 크로스해요', n_isw: '측면에서 안으로 좁혀 슈팅을 노려요',
    n_hsw: '반공간에 서서 받아 연결해요', n_wpm: '측면에서 안쪽으로 들어와 찬스를 만들어요', n_wf: '측면 높은 곳에서 박스 안으로 대각선으로 뛰어요',
    n_if: '측면에서 안으로 파고들어 직접 골을 노려요', n_fr: '공격 진영 어디든 돌며 빈틈을 찾아요', n_ss: '조금 내려왔다가 늦게 박스로 뛰어들어요',
    n_wm: '측면 대형을 지켜요', n_twm: '깊게 내려와 상대 풀백을 따라가요', n_wowm: '수비 때 높이 남아 역습 출구가 돼요',
    n_wg: '측면 대형으로 돌아와요', n_twg: '한 줄 아래까지 내려와 수비를 도와요', n_wowg: '수비 때 측면 높은 곳에 남아 역습을 기다려요',
    n_iow: '수비 때 안쪽 높은 곳에 남아 역습을 기다려요', n_am: '2선에서 대형을 지키며 압박해요', n_tam: '깊게 내려와 상대 수비형 미드필더를 막아요',
    n_coam: '수비 때 앞에 남아 투톱처럼 역습을 기다려요', n_soam: '수비 때 앞에 남았다가 상대 풀백 뒤로 빠져요',
    n_cfip: '최전방에서 연계 · 침투를 다 해요', n_f9: '중원까지 내려와 상대 센터백을 끌어내요', n_dlf: '내려와서 등지고 받아 연결해요',
    n_tgf: '몸싸움 · 헤더로 공을 지켜 연결해요', n_pch: '수비 라인 어깨에서 박스 안 마무리만 노려요', n_chf: '측면 채널 뒷공간으로 대각선 침투를 반복해요',
    n_hsf: '반공간으로 빠져 침투해요', n_cf: '최전방에서 압박을 이끌어요', n_tcf: '중원까지 내려와 상대 빌드업을 방해해요',
    n_cocf: '수비 때 최전방에 남아 역습 목표가 돼요', n_socf: '수비 때 앞에 있다가 상대 풀백 뒤 측면으로 빠져요'
  };

  // ── ③ 헷갈리는 역할 1:1 (FM27 names). a/b = role keys, p = [a point, b point], w = when to pick which ──
  var PAIRS = [
    { a: 'n_if', b: 'n_isw', tag: '측면 공격수', sum: '둘 다 안으로 들어오지만, 인사이드 포워드는 <b>공 받기 전에</b> 뒷공간으로 뛰고, 인사이드 윙어는 <b>공 받은 뒤</b> 안으로 몰고 들어와요.',
      p: ['골문을 직접 노리는 측면 공격수 · 같은 쪽 풀백이 바깥을 맡아 주면 좋아요', '발밑으로 받아 슈팅 · 패스 · 받을 때까진 폭을 조금 지켜요'], w: '공격수가 골이 적으면 인사이드 포워드, 측면에서 만들어 줄 선수가 필요하면 인사이드 윙어' },
    { a: 'n_ifb', b: 'n_invfb', tag: '안으로 오는 풀백', sum: '인사이드 풀백은 <b>수비 라인 높이</b>에서 안으로 와 3백이 되고, 인버티드 풀백은 <b>중원까지</b> 들어가요.',
      p: ['뒤가 단단해져요 · 공격 숫자는 그대로', '중원 숫자가 늘어요 · 그 측면 뒷공간은 비어요'], w: '역습이 무서우면 인사이드 풀백, 중원 싸움에서 지면 인버티드 풀백' },
    { a: 'n_iwb', b: 'n_invwb', tag: '안으로 오는 윙백', sum: '인사이드 윙백은 <b>반공간 중간 높이</b>, 인버티드 윙백은 <b>더 높이 · 더 안으로</b> 들어가 미드필더처럼 받아요.',
      p: ['수비 앞 패스길을 하나 더 만들어요', '공격형 미드필더 가까이까지 올라가요 · 뒤 커버가 필요해요'], w: '빌드업이 막히면 인사이드 윙백, 2선에 사람이 모자라면 인버티드 윙백' },
    { a: 'n_hb', b: 'n_ddm', tag: '내려앉는 미드필더', sum: '하프백은 <b>공을 가졌을 때</b> 센터백 사이로 내려가고, 드롭핑 DM은 <b>공이 없을 때</b> 수비 라인으로 내려가요.',
      p: ['빌드업이 3백이 돼 양 풀백이 올라갈 수 있어요', '수비 때 5백(또는 4백 + 1)이 돼 크로스 · 박스 수비가 단단해져요'], w: '압박당할 때 빌드업이 문제면 하프백, 박스 안 수비가 문제면 드롭핑 DM' },
    { a: 'n_f9', b: 'n_dlf', tag: '내려오는 공격수', sum: '폴스 나인은 <b>중원 깊이</b>까지 내려와 센터백을 끌어내고, 딥라잉 포워드는 <b>조금만</b> 내려와 등지고 연결해요.',
      p: ['그 뒤 빈 공간으로 뛰어들 선수(인사이드 포워드 · 세컨드 스트라이커)가 꼭 필요해요', '최전방 기준점은 남아 있어요 · 주변 선수와 원투 패스'], w: '침투형 2선이 있으면 폴스 나인, 공격수가 혼자 버텨 줘야 하면 딥라잉 포워드' },
    { a: 'n_chm', b: 'n_b2b', tag: '앞으로 가는 중앙 MF', sum: '채널 미드필더는 <b>옆 채널(반공간)</b>으로 비스듬히 뛰고, 박스 투 박스는 <b>가운데 위아래</b>로 뛰어요.',
      p: ['측면 윙어가 안으로 들어오면 바깥 채널이 비니 짝이 좋아요', '양쪽 박스에 모두 가요 · 체력이 많이 들어요'], w: '측면 공격을 두껍게 하려면 채널 미드필더, 중원 숫자와 박스 침투를 둘 다 원하면 박스 투 박스' },
    { a: 'n_sdm', b: 'n_pdm', tag: '수비형 미드필더 (공 없을 때)', sum: '스크리닝 DM은 <b>자리를 지키며</b> 패스길을 막고, 압박형 DM은 <b>튀어나가</b> 공을 뺏으러 가요.',
      p: ['수비 앞이 비지 않아요 · 뒷공간 스루패스를 줄여요', '공을 빨리 되찾아요 · 나간 뒤 그 자리(14번 구역)가 비어요'], w: '센터백 앞이 자주 뚫리면 스크리닝, 상대 미드필더가 편하게 공을 돌리면 압박형' },
    { a: 'n_twg', b: 'n_wowg', tag: '윙어 (공 없을 때)', sum: '추적형 윙어는 <b>깊게 내려와</b> 수비를 돕고, 측면 지향 윙어는 <b>높이 남아</b> 역습을 기다려요.',
      p: ['풀백이 2대1로 몰리는 걸 막아요 · 4-4-1-1처럼 단단해져요', '공을 뺏는 순간 바로 앞으로 보낼 곳이 생겨요 · 그 측면 수비는 얇아요'], w: '상대 측면 공격이 세면 추적형, 우리가 역습으로 이기려면 측면 지향' }
  ];
  // ── 예전 이름 → FM27 (가까운 역할이지 똑같진 않아요) ──
  var OLD = [
    ['인버티드 풀백 (FM24)', 'n_ifb'], ['인버티드 윙백 (FM24)', 'n_iwb'], ['메짤라', 'n_chm'], ['카릴레로', 'n_wcm'], ['세군도 볼란테', 'n_b2b'],
    ['레지스타 · 로밍 플레이메이커', 'n_mpm'], ['앵커맨', 'n_sdm'], ['볼 위닝 미드필더', 'n_pcm'], ['트레콰르티스타', 'n_fr'], ['엔간체', 'n_ap'],
    ['쉐도우 스트라이커', 'n_ss'], ['인버티드 윙어', 'n_isw'], ['와이드 플레이메이커', 'n_wpm'], ['컴플리트 윙백', 'n_awb'], ['리베로', 'n_acb'],
    ['스토퍼 (수비 임무)', 'n_scb'], ['커버 (수비 임무)', 'n_ccb'], ['어드밴스드 · 컴플리트 포워드', 'n_cfip']
  ];

  function nm(k) { var r = Y.SC_ROLES && Y.SC_ROLES[k]; return r ? String(r[0]) : k; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pairOf(k) { for (var i = 0; i < PAIRS.length; i++) if (PAIRS[i].a === k || PAIRS[i].b === k) return i; return -1; }

  // the same 6 × 4 zones as 엔진 통역 › 두 선수 (length from our goal × width from the left); the lab's y runs from their goal (0) to ours
  var ZX = ['우리 박스 앞', '우리 진영', '중앙선 뒤', '중앙선 앞', '상대 진영', '상대 박스 앞'], ZY = ['왼쪽 측면', '왼쪽 안쪽', '오른쪽 안쪽', '오른쪽 측면'];
  function zone(p) { return [Math.min(5, Math.max(0, Math.floor((100 - p[1]) / 100 * 6))), Math.min(3, Math.max(0, Math.floor(p[0] / 100 * 4)))]; }
  function meters(a, b) { return Math.hypot((a[0] - b[0]) * 0.68, (a[1] - b[1]) * 1.05); }

  /* chain(t, SL, M): M[id] = { b, i, o } raw targets (before the lab pushes men apart). Adds u (빌드업), moves men a team-mate's
     role pushes, and says why. Returns { notes: { id: [..] }, chain: [..], warn: [..] } — lines are plain text with <b>. */
  function chain(t, SL, M) {
    var R = function (id) { return (t.roles && t.roles[id]) || {}; }, by = {}, notes = {}, CH = [], W = [];
    SL.forEach(function (s) { by[s.id] = s; notes[s.id] = []; });
    var lab = function (id) { return by[id] ? by[id].lab : id; }, rn = function (id, ph) { return nm(R(id)[ph || 'ip']); };
    var mv = function (id, dx, dy, ks) { (ks || ['u', 'i']).forEach(function (k) { var p = M[id] && M[id][k]; if (p) M[id][k] = [Math.max(5, Math.min(95, p[0] + dx)), Math.max(6, Math.min(90, p[1] + dy))]; }); };
    var note = function (id, s) { if (notes[id] && notes[id].indexOf(s) < 0) notes[id].push(s); };
    // 빌드업: the back line, the DMs and full-backs who come inside are already in their build-up places; the rest are on the way
    SL.forEach(function (s) {
      var r = R(s.id), m = M[s.id], back = s.k === 'GK' || s.k === 'CB' || (s.k === 'DM' && r.ip !== 'n_b2b' && r.ip !== 'n_b2bp') || IFB3[r.ip] || INV[r.ip];
      var k = back ? 1 : (s.k === 'FB' || s.k === 'WB') ? 0.5 : 0.35;
      m.u = [m.b[0] + (m.i[0] - m.b[0]) * k, m.b[1] + (m.i[1] - m.b[1]) * k];
    });
    var CB = SL.filter(function (s) { return s.k === 'CB'; }), FB = SL.filter(function (s) { return s.k === 'FB' || s.k === 'WB'; }),
      DM = SL.filter(function (s) { return s.k === 'DM'; }), dir = function (side) { return side === 'L' ? 1 : -1; };
    // ① 인사이드 풀백 = 세 번째 센터백 → the two centre-backs slide one step away from him
    var ins = FB.filter(function (s) { return IFB3[R(s.id).ip]; });
    if (CB.length === 2 && ins.length === 1) {
      var f = ins[0], dx = 7 * dir(f.side);
      CB.forEach(function (c) { mv(c.id, dx, 0); note(c.id, '<b>' + esc(f.lab) + '</b>가 안으로 들어와 세 번째 센터백이 되니, ' + (dx > 0 ? '오른쪽' : '왼쪽') + '으로 한 칸 옮겨 3백 간격을 맞춰요'); });
      note(f.id, '두 센터백이 반대쪽으로 비켜 줘서 3백의 ' + (f.side === 'L' ? '왼쪽' : '오른쪽') + ' 자리를 맡아요');
      CH.push('<b>' + esc(f.lab) + '</b> 인사이드 풀백 → 센터백 둘이 ' + (dx > 0 ? '오른쪽' : '왼쪽') + '으로 옮겨 <b>3백</b>이 돼요');
    } else if (CB.length === 2 && ins.length === 2) CH.push('양쪽 풀백이 모두 <b>인사이드 풀백</b>이라 공격 때도 뒤에 <b>4명</b>이 남아요 · 단단하지만 앞 숫자는 줄어요');
    // ② 하프백 → the centre-backs split wide and the full-backs can push on
    var hb = DM.filter(function (s) { return HB[R(s.id).ip]; });
    if (hb.length === 1 && CB.length === 2) {
      var h = hb[0];
      if (DM.length === 1) {
        CB.forEach(function (c) { mv(c.id, c.side === 'L' ? -8 : 8, 0); note(c.id, '<b>' + esc(h.lab) + '</b> 하프백이 센터백 사이로 내려오니 바깥으로 넓게 벌려요'); });
        FB.forEach(function (fb) { if (!IFB3[R(fb.id).ip]) { mv(fb.id, 0, -6, ['i']); note(fb.id, '하프백 덕분에 뒤가 3명이라 조금 더 높이 올라가요'); } });
        CH.push('<b>' + esc(h.lab) + '</b> 하프백이 센터백 사이로 내려와 <b>3백</b> → 센터백은 넓게, 풀백은 더 높이');
      } else {
        var dx2 = 6 * dir(h.side); CB.forEach(function (c) { mv(c.id, dx2, 0); note(c.id, '<b>' + esc(h.lab) + '</b> 하프백이 ' + (h.side === 'L' ? '왼쪽' : '오른쪽') + ' 센터백 자리로 내려와 ' + (dx2 > 0 ? '오른쪽' : '왼쪽') + '으로 옮겨요'); });
        CH.push('<b>' + esc(h.lab) + '</b> 하프백이 ' + (h.side === 'L' ? '왼쪽' : '오른쪽') + ' 센터백 자리로 내려와 <b>3백</b>이 돼요');
      }
      note(h.id, '센터백 사이로 내려가 공을 받아요 · 그동안 중원 바닥은 비어요');
    }
    // ③ 풀백 · 윙백이 중원으로 → a lone DM steps aside and two hold the middle
    var inv = FB.filter(function (s) { return INV[R(s.id).ip]; });
    if (inv.length === 1 && DM.length === 1 && !HB[R(DM[0].id).ip]) {
      var g = inv[0], d1 = DM[0], dx3 = 8 * dir(g.side);
      mv(d1.id, dx3, 0); note(d1.id, '<b>' + esc(g.lab) + '</b>가 중원으로 들어오니 ' + (dx3 > 0 ? '오른쪽' : '왼쪽') + '으로 비켜 둘이 나란히 받쳐요');
      note(g.id, '중원으로 들어와 <b>' + esc(d1.lab) + '</b> 옆에 서요 · 그 측면 뒷공간은 비어요');
      CH.push('<b>' + esc(g.lab) + '</b> ' + esc(rn(g.id)) + ' → <b>' + esc(d1.lab) + '</b>가 옆으로 비켜 중원 바닥이 <b>2명</b>');
      SL.forEach(function (s) { if (s.k === 'CM' && s.side === g.side && RUNNER[R(s.id).ip]) note(s.id, '<b>' + esc(g.lab) + '</b>가 들어온 자리를 믿고 더 앞으로 나가요'); });
    } else if (inv.length === 2) CH.push('양쪽 풀백이 모두 중원으로 들어가 중원 바닥이 <b>' + (DM.length + 2) + '명</b> · 측면 폭은 윙어가 다 맡아야 해요');
    // ④ 안으로 오는 윙어 + 바깥을 지키는 풀백 = 한 쌍
    SL.forEach(function (s) {
      if ((s.k !== 'W' && s.k !== 'WM') || !INSIDE_W[R(s.id).ip]) return;
      var fb = FB.filter(function (x) { return x.side === s.side; })[0]; if (!fb) return;
      if (WIDE_FB[R(fb.id).ip]) { mv(fb.id, s.side === 'L' ? -3 : 3, 0, ['i']); note(fb.id, '<b>' + esc(s.lab) + '</b>가 안으로 좁히니 터치라인 폭은 내가 맡아요'); note(s.id, '<b>' + esc(fb.lab) + '</b>가 바깥을 맡아 줘서 안쪽으로 마음껏 들어가요');
        CH.push('<b>' + esc(s.lab) + '</b> 안으로 · <b>' + esc(fb.lab) + '</b> 바깥으로 → ' + (s.side === 'L' ? '왼쪽' : '오른쪽') + ' 폭과 안쪽을 나눠 맡아요'); }
    });
    // ⑤ 내려오는 공격수 → who runs into the space behind him
    var sts = SL.filter(function (s) { return s.k === 'ST'; });
    if (sts.length === 1 && DROP_ST[R(sts[0].id).ip]) {
      var st = sts[0], run = SL.filter(function (s) { return s.k !== 'ST' && s.k !== 'GK' && RUNNER[R(s.id).ip]; });
      if (run.length) { run.forEach(function (s) { mv(s.id, 0, -4, ['i']); note(s.id, '<b>' + esc(st.lab) + '</b>가 내려와 비운 박스 앞 공간으로 뛰어들어요'); });
        note(st.id, '내려와 상대 센터백을 끌어내고 그 뒤를 ' + run.map(function (s) { return esc(s.lab); }).join(' · ') + '에게 열어 줘요');
        CH.push('<b>' + esc(st.lab) + '</b> ' + esc(rn(st.id)) + '가 내려오면 → ' + run.map(function (s) { return '<b>' + esc(s.lab) + '</b>'; }).join(' · ') + '가 그 뒤로 뛰어들어요'); }
      else W.push({ k: 'run', t: '<b>' + esc(st.lab) + '</b> ' + esc(rn(st.id)) + '가 내려오는데 <b>박스로 뛰어들 선수가 없어요</b> · 측면을 인사이드 포워드, 2선을 세컨드 스트라이커나 채널 미드필더로 바꿔 보세요' });
    }
    // ── ② 짤 때 확인할 것: computed on the 마무리 targets (raw, before the drawing pushes men apart) ──
    var out = SL.filter(function (s) { return s.k !== 'GK'; }), P = function (s) { return M[s.id].i; };
    // 같은 칸: the zones of 엔진 통역 › 두 선수 (6 × 4), but only men who start in different lanes and meet in the attacking half
    // closer than 10 m — two roles steering into one space (an AM under his own striker is the shape, not a clash)
    var hits = [];
    out.forEach(function (a, i) { out.slice(i + 1).forEach(function (b) {
      if (a.lane === b.lane) return; var za = zone(P(a)), zb = zone(P(b)), dm = meters(P(a), P(b));
      if (za[0] >= 3 && za[0] === zb[0] && za[1] === zb[1] && dm < 10) hits.push({ a: a, b: b, z: za, m: dm });
    }); });
    hits.sort(function (x, y) { return x.m - y.m; }).slice(0, 2).forEach(function (h) {
      W.push({ k: 'zone', ids: [h.a.id, h.b.id], t: '<b>' + esc(h.a.lab) + '</b> ' + esc(rn(h.a.id)) + ' · <b>' + esc(h.b.lab) + '</b> ' + esc(rn(h.b.id)) + ' → 공격 때 <b>같은 칸</b>(' + ZX[h.z[0]] + ' ' + ZY[h.z[1]] + ')으로 가요 · 한 명은 다른 길로 뛰게 하면 넓게 써요' });
      note(h.a.id, '⚠ 공격 때 <b>' + esc(h.b.lab) + '</b>와 같은 칸으로 가요'); note(h.b.id, '⚠ 공격 때 <b>' + esc(h.a.lab) + '</b>와 같은 칸으로 가요');
    });
    // 폭: someone has to hold each touchline when we attack
    [['L', '왼쪽', function (p) { return p[0] <= 20; }], ['R', '오른쪽', function (p) { return p[0] >= 80; }]].forEach(function (sd) {
      if (out.some(function (s) { return sd[2](P(s)); })) return;
      var fb = FB.filter(function (x) { return x.side === sd[0]; })[0], wg = SL.filter(function (x) { return (x.k === 'W' || x.k === 'WM') && x.side === sd[0]; })[0], fix = [];
      if (fb) fix.push('<b>' + esc(fb.lab) + '</b>를 윙백(공격 시) · 어드밴스드 윙백으로'); if (wg) fix.push('<b>' + esc(wg.lab) + '</b>를 윙어(공격 시)처럼 바깥에 서는 역할로');
      W.push({ k: 'wide', t: '마무리 때 <b>' + sd[1] + ' 터치라인</b>을 맡는 선수가 없어요 · 상대가 가운데만 막아도 돼요' + (fix.length ? ' → ' + fix.join(' 또는 ') : '') });
    });
    // 남는 수비: men behind the ball when it's lost (own half, roughly)
    var rest = out.filter(function (s) { return P(s)[1] >= 44; }).length;   // the sketch's own half ends ~y 44 (its 마무리 is compressed)
    var need = CB.length >= 3 ? 3 : 4;   // a back three keeps 3 (+ a midfielder); a back four 4
    if (rest < need) W.push({ k: 'rest', t: '공을 잃는 순간 뒤에 <b>' + rest + '명</b>뿐이에요 (보통 ' + need + '~5명) · ' + (CB.length >= 3 ? '중원 한 명을 덜 올라가는 역할(수비형 미드필더 공격 시 · 딥라잉 플레이메이커)로' : '풀백 하나를 인사이드 풀백으로, 또는 중원 하나를 덜 올라가는 역할로') });
    else CH.push('공을 잃어도 뒤에 <b>' + rest + '명</b>이 남아 있어요');
    // 수비 때 앞에 남는 선수
    var ol = SL.filter(function (s) { return OUTLET[R(s.id).oop]; });
    if (ol.length >= 3) W.push({ k: 'outlet', t: '수비 때 앞에 남는 선수가 <b>' + ol.length + '명</b>(' + ol.map(function (s) { return esc(s.lab); }).join(' · ') + ') · 역습은 빠르지만 수비 숫자가 모자랄 수 있어요' });
    return { notes: notes, chain: CH, warn: W };
  }

  // ── card under the lab's pitch: 확인할 것 first (warnings), then 연쇄 반응 (at most 3 open, rest folded) ──
  function card(info) {
    if (!info) return '';
    var W = info.warn, C = info.chain, top = C.slice(0, 3), more = C.slice(3);
    return '<div class="ts-card"><div class="ts-h"><b>' + (W.length ? '⚠ 짤 때 확인할 것 ' + W.length : '✅ 동선 · 폭 · 남는 수비 문제없어요') + '</b><small>역할 설명으로 그린 예상이에요 · 실제는 경기 뒤 🗺️ 실제로 선 자리에서 확인</small></div>'
      + (W.length ? '<ul class="ts-w">' + W.map(function (w) { return '<li>' + w.t + '</li>'; }).join('') + '</ul>' : '')
      + (C.length ? '<div class="ts-c"><h5>🔗 연쇄 반응 <small>한 선수의 역할이 옆 동료를 움직여요</small></h5><ul>' + top.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul>'
        + (more.length ? '<details><summary>' + more.length + '개 더</summary><ul>' + more.map(function (c) { return '<li>' + c + '</li>'; }).join('') + '</ul></details>' : '') + '</div>' : '')
      + '</div>';
  }
  // ── one slot (role picker footer): what the role does, what moved it, the look-alike to compare ──
  function slot(id, r, info) {
    var L = []; if (!r) return '';
    ['ip', 'oop'].forEach(function (ph) { var k = r[ph]; if (DESC[k]) L.push('<p><b>' + (ph === 'ip' ? '⚽ ' : '🛡️ ') + esc(nm(k)) + '</b> ' + esc(DESC[k]) + '</p>'); });
    var N = info && info.notes && info.notes[id] || [];
    var pi = pairOf(r.ip), po = pairOf(r.oop), pp = pi >= 0 ? pi : po;
    var pair = pp >= 0 ? (function () { var P = PAIRS[pp], me = (P.a === r.ip || P.a === r.oop) ? P.a : P.b, ot = me === P.a ? P.b : P.a; return '<p class="ts-pp">헷갈리는 짝: <b>' + esc(nm(ot)) + '</b> <button type="button" class="te-link" data-tsdict="' + pp + '">📒 차이 보기</button></p>'; })() : '';
    return '<div class="ts-slot">' + L.join('') + (N.length ? '<div class="ts-n"><h5>🔗 옆 동료 때문에</h5>' + N.map(function (n) { return '<p>' + n + '</p>'; }).join('') + '</div>' : '') + pair + '</div>';
  }
  // ── 📒 역할 사전 (folder in the lab): 1:1 pairs with a tiny movement sketch + 예전 이름 table ──
  function mini(k, ph) {
    var T = (Y.mods.tactic && Y.mods.tactic.sim && Y.mods.tactic.sim[ph === 'oop' ? 'MOVE_OOP' : 'MOVE_IP']) || {}, mv = T[k] || [0, 0];
    // start where that kind of man stands (a left-side man for wide roles); + dx = toward the touchline (left), + dy = forward
    var g = ((Y.SC_ROLES && Y.SC_ROLES[k] && Y.SC_ROLES[k][1]) || ['CM'])[0], ST0 = { GK: [30, 44], CB: [22, 38], FB: [9, 36], DM: [26, 32], CM: [24, 27], WM: [9, 25], W: [9, 18], AM: [30, 19], ST: [30, 12] }[g] || [30, 30];
    var x0 = ST0[0], y0 = ST0[1], x1 = Math.max(4, Math.min(56, x0 - mv[0] * 0.9)), y1 = Math.max(4, Math.min(44, y0 - mv[1] * 0.9));
    return '<svg class="ts-mini" viewBox="0 0 60 48" aria-hidden="true"><rect x="1" y="1" width="58" height="46" rx="3"/><line x1="30" y1="1" x2="30" y2="47" class="c"/>'
      + (Math.abs(mv[0]) + Math.abs(mv[1]) >= 3 ? '<line x1="' + x0 + '" y1="' + y0 + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '" class="a"/>' : '') + '<circle cx="' + x0 + '" cy="' + y0 + '" r="3" class="o"/><circle cx="' + x1.toFixed(1) + '" cy="' + y1.toFixed(1) + '" r="3.4" class="e"/></svg>';
  }
  var DSEL = 0;
  function dict(sel) {
    if (sel != null && sel >= 0 && sel < PAIRS.length) DSEL = sel;
    var P = PAIRS[DSEL], ph = /공 없을 때/.test(P.tag) ? 'oop' : 'ip';
    var side = function (k, pt) { return '<div class="ts-ds"><div class="ts-dh">' + mini(k, ph) + '<div><b>' + esc(nm(k)) + '</b><small>' + esc(DESC[k] || '') + '</small></div></div><p>' + esc(pt) + '</p></div>'; };
    return '<div class="ts-dict"><div class="ts-dtabs" role="tablist">' + PAIRS.map(function (x, i) { return '<button type="button" role="tab" aria-selected="' + (i === DSEL) + '" data-tsdict="' + i + '"' + (i === DSEL ? ' class="on"' : '') + '>' + esc(nm(x.a)) + ' · ' + esc(nm(x.b)) + '</button>'; }).join('') + '</div>'
      + '<p class="ts-sum"><em>' + esc(P.tag) + '</em> ' + P.sum + '</p><div class="ts-dg">' + side(P.a, P.p[0]) + side(P.b, P.p[1]) + '<div class="ts-ds ts-when"><b>💡 언제 뭘 고르나</b><p>' + esc(P.w) + '</p></div></div>'
      + '<p class="ts-src">그림 = 위가 상대 골문 · 측면 역할은 왼쪽 선수 기준 · 초록 점이 ' + (ph === 'oop' ? '공 없을 때' : '공 있을 때') + ' 가는 곳 · FM27 역할 설명으로 그린 예상</p>'
      + '<details class="ts-old"><summary>예전 이름으로 찾기 <small>FM24 이전 역할 → FM27에서 가까운 역할 ' + OLD.length + '개</small></summary><table class="tl-tab sm"><thead><tr><th>예전 이름</th><th>FM27에서 가까운 역할</th><th>하는 일</th></tr></thead><tbody>'
      + OLD.map(function (o) { return '<tr><td>' + esc(o[0]) + '</td><td><b>' + esc(nm(o[1])) + '</b></td><td>' + esc(DESC[o[1]] || '') + '</td></tr>'; }).join('') + '</tbody></table><p class="ts-src">이름이 바뀌면서 움직임도 조금씩 달라졌어요. 똑같은 역할이 아니라 가장 가까운 역할이에요.</p></details></div>';
  }
  // ── 예상 ↔ 실제 (엔진 통역 › 모양 side): the lab's 마무리 / 공 없을 때 sketch against the shape FM measured ──
  function versus(exp, actA, actD) {
    if (!exp) return '';
    var cmp = function (e, a) { if (!e || !a) return null; if (e === a) return 2; return e.split('-')[0] === a.split('-')[0] ? 1 : 0; };
    var row = function (lb, e, a) { var c = cmp(e, a); if (c == null) return ''; return '<span><small>' + lb + '</small> 예상 <b>' + esc(e) + '</b> · 실제 <b>' + esc(a) + '</b> <em class="' + (c === 2 ? 'hi' : c === 1 ? 'md' : 'lo') + '">' + (c === 2 ? '✓ 예상대로' : c === 1 ? '≈ 뒤 숫자만 같아요' : '✗ 달라요') + '</em></span>'; };
    var a = row('공격 때', exp.att, actA), d = row('수비 때', exp.def, actD);
    if (!a && !d) return '';
    return '<p class="vz-say ts-vs"><b>📐 전술 연구실 그림과 비교</b>' + a + d + '<small>그림은 역할 설명으로 그린 예상이라, 다르면 선수 버릇이나 상대 때문일 수 있어요</small></p>';
  }

  var CSS = '.ts-card{margin:8px 0 2px;padding:9px 12px;border:1px solid var(--line,var(--uin13, #2a3442));border-radius:10px;background:var(--soft);font-size:13px;line-height:1.5}'
    + '.ts-h{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.ts-h small{opacity:.75;font-size:11.5px}'
    + '.ts-w{margin:6px 0 0;padding:0;list-style:none}.ts-w li{padding:4px 8px;margin:3px 0;border-left:3px solid var(--uic3_15_1, #e0a030);background:rgba(var(--uic3_15_1r, 224, 160, 48), .09);border-radius:4px}'
    + '.ts-c h5{margin:8px 0 2px;font-size:13px}.ts-c h5 small{font-weight:400;opacity:.75;font-size:11.5px}.ts-c ul{margin:0;padding-left:18px}.ts-c li{margin:2px 0}.ts-c details summary{cursor:pointer;font-size:12px;opacity:.85}'
    + '.ts-slot{margin-top:8px;padding-top:8px;border-top:1px solid var(--line,var(--uin13, #2a3442));font-size:13px;line-height:1.5}.ts-slot p{margin:2px 0}.ts-n h5{margin:6px 0 2px;font-size:12.5px}.ts-pp .te-link{margin-left:4px}'
    + '.ts-dtabs{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0 8px}.ts-dtabs button{font-size:12px;padding:4px 8px;border-radius:7px;border:1px solid var(--line,var(--uin13, #2a3442));background:none;color:inherit;cursor:pointer}.ts-dtabs button.on{background:var(--acc,var(--uic9_12_1, #3d7bd9));border-color:transparent;color:var(--on-acc,#fff)}'
    + '.ts-sum{margin:2px 0 8px;font-size:13.5px;line-height:1.55;max-width:78ch}.ts-sum em{font-style:normal;font-size:11.5px;padding:1px 6px;border-radius:5px;background:rgba(var(--uin24r, 127, 127, 127), .15);margin-right:6px}'
    + '.ts-dg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;max-width:1500px}.ts-ds{border:1px solid var(--line,var(--uin13, #2a3442));border-radius:9px;padding:8px 10px}.ts-ds p{margin:6px 0 0;font-size:13px;line-height:1.5}'
    + '.ts-dh{display:flex;gap:10px;align-items:center}.ts-dh b{display:block;font-size:14px}.ts-dh small{font-size:12px;opacity:.85}'
    + '.ts-mini{width:60px;height:48px;flex:none}.ts-mini rect{fill:rgba(var(--uic5_11_1r, 46, 125, 80), .25);stroke:rgba(var(--uin24r, 127, 127, 127), .5)}.ts-mini .c{stroke:rgba(var(--uin24r, 127, 127, 127), .35);stroke-dasharray:2 2}.ts-mini .a{stroke:var(--uic5_14_1, #3fbf7f);stroke-width:1.6}.ts-mini .o{fill:none;stroke:var(--uin29, #9aa7b5);stroke-width:1.2}.ts-mini .e{fill:var(--uic5_14_1, #3fbf7f)}'
    + '.ts-when{background:rgba(var(--acc-rgb,61,123,217),.08)}.ts-when b{font-size:13.5px}.ts-src{font-size:11.5px;opacity:.75;margin:4px 0}.ts-old{margin-top:8px}.ts-old summary{cursor:pointer;font-size:13px}.ts-old summary small{opacity:.75;font-size:11.5px}.ts-old table{max-width:900px}'
    + '.ts-vs span{display:block;margin-top:2px}.ts-vs small{opacity:.75;font-size:11.5px;margin-right:4px}.ts-vs em{font-style:normal;font-weight:600;margin-left:4px}.ts-vs em.hi{color:var(--uic5_14_1, #3fbf7f)}.ts-vs em.md{color:var(--uic3_15_1, #d9a43a)}.ts-vs em.lo{color:var(--uic1_13_1, #e0675b)}.ts-vs>small{display:block;margin-top:2px}'
    + '@media (max-width:1500px){.ts-dg{grid-template-columns:1fr 1fr}.ts-dg .ts-when{grid-column:1 / -1}}@media (max-width:1100px){.ts-dg{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('ts-css')) return; var s = document.createElement('style'); s.id = 'ts-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  Y.mods.tacsim = { chain: chain, card: card, slot: slot, dict: dict, versus: versus, pairOf: pairOf, DESC: DESC, PAIRS: PAIRS, OLD: OLD, _t: { zone: zone, meters: meters } };
})();
