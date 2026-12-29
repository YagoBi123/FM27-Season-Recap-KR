/* Yagobi — 🧾 하프타임 전술 체크 (screen audit M2).
   A read-only card beside the match flow at half-time: the first-half numbers we already read (점유율, 슈팅, xG,
   만든 기회, 코너킥, 태클 성공) set against the style picked in 전술 연구실, plus up to three things to look at.
   - Worked out ONCE when half-time is first seen and kept in memory for that match; nothing new per second.
   - Shown at half-time and until 55' of the second half, then it hides itself.
   - Advice only. Nothing is sent to FM: the user changes the tactic in FM.
   - There is no crossing or counter-attack count in the game's team stats, so the check never claims those. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.htcheck) return;
  var esc = Y.esc, C = {};
  var STY = { press: ['압박 점유형', 52, 'press'], possess: ['점유 지배형', 56, 'poss'], counter: ['빠른 역습형', 0, 'counter'], direct: ['직선 타깃형', 0, 'direct'], wide: ['측면 크로스형', 0, 'wide'], block: ['낮은 블록 버티기', 0, 'block'] };
  function st(m, home, k) { var s = home ? m.hStats : m.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; }
  function mid(m) { return [m.date || '', m.home || '', m.away || ''].join('|'); }
  function n1(v, k) { return v == null ? '–' : k === 2 ? (+v).toFixed(2) : k === '%' ? Math.round(v) + '%' : String(Math.round(v)); }
  function tacOf(d) { try { var s = Y.loadJson(Y.careerKey(d, 'tactic'), null); return s && s.cur ? s.cur : null; } catch (e) { return null; } }
  // htc-fm-v1 (블랙번 미들즈브러전 HT: '점유 지배형인데 점유 36%' while FM was on an FMAX 4-2-3-1 made outside the lab): the lab's last
  // tactic is only the yardstick while it can be the one in use. FM's own shape differing from it drops the style line by itself, and
  // '연구실 기준 빼기' drops it until the lab's tactic changes (FM's tactic itself cannot be read).
  function shape(f) { var m = String(f || '').match(/\d(?:\s*-\s*\d){2,4}/); return m ? m[0].replace(/\s/g, '') : ''; }
  function tacSig(t) { return t ? [t.form || '', t.st || '', t.name || ''].join('|') : ''; }
  function offKey(d) { return Y.careerKey(d, 'htcoff'); }
  function isOff(d, t) { try { return !!t && Y.loadJson(offKey(d), '') === tacSig(t); } catch (e) { return false; } }
  // htc-on-v1 (블랙번 8/21 스토크 55: FM ran the lab 4-3-3 DM wide from 2', the check said 'FM 포메이션 4-2-2-2 · 달라서 뺐어요'): FM's shape here is
  // the season's most-used match line-up, not the tactic on now (FM gives no live shape), so the user can say the lab tactic is the one in use
  function onKey(d) { return Y.careerKey(d, 'htcon'); }
  function isOn(d, t) { try { return !!t && Y.loadJson(onKey(d), '') === tacSig(t); } catch (e) { return false; } }
  function fmShape(d) { return shape(d.formation) || ''; }
  // ht-fold-v1 (PC 12-09 셰필드 HT: FM '3-4-2-1' vs lab '3-4-3' = '달라' while FM ran the lab's tactic): FM's names fold to the lab's shapes (mod-tactic formOfStr)
  function fold(f) { f = shape(f); if (/^3-4-2-1|^3-4-1-2/.test(f)) return '3-4-3'; if (/^4-1-2-3|^4-3-3/.test(f)) return '4-3-3'; if (/^4-5-1/.test(f)) return '4-1-4-1'; if (/^5-2/.test(f)) return '5-3-2'; return f; }
  // ht-floor-v1 (툴루즈 친선 HT: '압박 기준선 낮춰' while it already stood at 낮은 블록, the lowest): when the lab's tactic is the one in
  // use, a 'lower it' tip checks the lab's own values; a setting already at the bottom is not asked to go lower.
  function tiRow(t, name) {
    var ti = t && t.ti, rows = [];
    if (!ti) { try { var ST = Y.mods.tactic && Y.mods.tactic.STYLES; ti = ST && ST[t.st] && ST[t.st].ti; } catch (e) { ti = null; } }
    if (ti) ['oop', 'tr', 'ip'].forEach(function (g) { (ti[g] || []).forEach(function (r) { rows.push(r); }); });
    for (var i = 0; i < rows.length; i++) if (name.test(String(rows[i][0] || ''))) return String(rows[i][1] || '');
    return null;
  }
  function floorOf(t) {
    if (!t) return null;
    var shp = tiRow(t, /수비 형태/), pl = tiRow(t, /압박 (시작|기준)선/), ln = tiRow(t, /^수비 라인$/);
    if (shp == null && pl == null && ln == null) return null;
    return { press: /낮은 블록|가장 낮|훨씬 낮|더욱 낮/.test((shp || '') + ' ' + (pl || '')), line: /가장 낮|훨씬 낮|더욱 낮/.test(ln || '') };   // ht-floor-v2: FM27's lowest line is '더욱 낮게' (블랙번 레스터전 54)
  }
  var LOWER = /(수비 라인|압박 기준선)[^.]*(내리|낮춰|내려)/;
  function floorFix(p, F) {
    if (/이미 가장 낮/.test(String(p))) return String(p);   // ht-floor + ht-low (app htDeep) already said it: no second '이미 가장 낮은' sentence
    return String(p).split(/(?<=\.)\s+/).map(function (x) {
      if (!LOWER.test(x)) return x;
      if (!F) return x.replace(/\.$/, ' (FM에서 이미 가장 낮으면 그대로 둬요).');
      if (F.press && F.line) return '수비 라인·압박 기준선은 이미 가장 낮아요. 더 내리지 말고 수비형 미드필더를 한 명 더 넣어 박스 앞을 메워요.';
      if (F.press) return '수비 라인만 한 칸 내려서 박스 앞을 막아요 (압박 기준선은 이미 가장 낮은 낮은 블록이에요).';
      if (F.line) return '압박 기준선만 한 칸 낮춰서 박스 앞을 막아요 (수비 라인은 이미 가장 낮아요).';
      return x;
    }).join(' ');
  }

  function build(d, m, mineHome) {
    var u = function (k) { return st(m, mineHome, k); }, t = function (k) { return st(m, !mineHome, k); };
    var gf = +(mineHome ? m.hs : m['as']) || 0, ga = +(mineHome ? m['as'] : m.hs) || 0;
    // ht-live-shape-v1 (미들즈브러 HT: FM ran the lab 3-4-3, the sheet said '4-2-3-1 · 달라'): the men on the pitch decide, not FM's season record
    var tac = tacOf(d), S = tac && STY[tac.st] ? STY[tac.st] : null, skip = '';
    if (S) { var fs = fmShape(d), ls = shape(tac.form); if (isOff(d, tac)) skip = 'off'; else if (fs && ls && fold(fs) !== fold(ls) && !isOn(d, tac) && fold(Y.liveShape ? Y.liveShape(d) : '') !== fold(ls)) skip = fs + '|' + ls; if (skip) S = null; }
    var R = [['TotalPossession', '점유율', '%'], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ExpectedGoals', 'xG', 2], ['ChancesCreated', '만든 기회'], ['Corners', '코너킥'], ['TackleCompleted', '태클 성공']]
      .map(function (r) { var a = u(r[0]), b = t(r[0]); return a == null && b == null ? null : { k: r[0], n: r[1], f: r[2], a: a || 0, b: b || 0 }; }).filter(Boolean);
    if (R.length < 3) return null;
    var g = function (k) { for (var i = 0; i < R.length; i++) if (R[i].k === k) return R[i]; return null; };
    var tips = [], poss = g('TotalPossession'), sh = g('TotalShots'), on = g('ShotsOnTarget'), xg = g('ExpectedGoals'), ch = g('ChancesCreated'), tk = g('TackleCompleted');
    var add = function (cls, h, p, fm) { tips.push({ c: cls, h: h, p: p, fm: fm || (Y.fmPath ? String(Y.fmPath(p + ' 바꿔')).replace(/^FM: 전술 › /, '') : '') }); };   // ht-fm-v1: each tip names where FM changes it (FM27 KR names)
    // ht-red-v1 (블랙번 8/18 레스터 54: Henriksson off at 19', the HT check never said '10명'): a man down or up is the first line
    try { var rd = function (L) { return (L || []).filter(function (p) { return p && p.red; }).length; }, ru = rd(mineHome ? m.hMen : m.aMen), rt = rd(mineHome ? m.aMen : m.hMen);
      if (ru > rt && gf < ga) add('bad', (11 - ru + rt) + '명이지만 한 골이 필요해요', '공격수는 빼지 말고 미드필더 한 줄을 좁혀서 버텨요. 압박은 한 단계 낮춰 체력을 아끼고, 역습과 세트피스에는 사람을 올려요. 70분까지 그대로면 그때 한 명 더 올려요.', '선수 교체 · 전술 › 포메이션');   // red-chase-v1 (PC 링컨전 HT: 10명 · 지는 중인데 '공격수 빼고 4-4-1'만 나옴)
      else if (ru > rt) add('bad', (11 - ru + rt) + '명으로 싸워요', '공격수 한 명을 빼고 미드필더를 넣어 4-4-1로 간격을 좁혀요. ' + (gf >= ga ? '지키는 게 먼저예요. 템포를 낮추고 역습만 노려요.' : '쫓아가야 하면 측면 크로스와 세트피스로 기회를 만들어요.'), '선수 교체 · 전술 › 포메이션');
      else if (rt > ru) add('ok', '상대가 ' + (rt - ru) + '명 적어요', '폭을 넓게 쓰고 공을 오래 가지면 상대가 먼저 지쳐요.', '팀 지침 › 공 소유 시 › 폭'); } catch (e) { }
    // ht-chase-v1 (PC 12/8 웨스트햄 1-0 HT: header '후반에 뒤집자!!' and 후반 운영 '따라갈 때', but the 전술 card said 'drop the line and the
    // pressing line a notch' from shots/xG against): one goal down the late-gear table chases, so a defensive tip says how to chase
    // without leaving the back open, never 'go deeper' (two down = 🧊 버티기 keeps the deeper tip)
    var chase = ga - gf === 1, CHASE = '지금은 한 골을 따라가야 해요. 수비 라인은 지금 높이 그대로 두고, 수비형 미드필더 한 명은 뒤에 남겨 두고 풀백은 한쪽만 올려서 역습 한 방에 대비해요.', CHASE_FM = '선수 역할 · 팀 지침 › 공 소유 시 › 풀백 공격 가담';
    // ht-chase-v2 (PC 노리치 원정 HT 0-2, xG 0.03 : 2.44: header '한 골씩만 따라가자', card 'drop the line'): two or more down, the
    // tip keeps the line where it is too and fills the space in front of the box with a man; it goes up after one goal back (🧊 버티기)
    var hold = ga - gf >= 2, HOLD = (ga - gf) + '골 차라 더 먹히지 않는 게 먼저예요. 수비 라인은 지금 높이 그대로 두고, 수비형 미드필더 한 명을 박스 앞에 세워 그 앞 공간을 메워요. 한 골 따라가면 그때 올려요.', HOLD_FM = '선수 역할 · 수비형 미드필더 (박스 앞)';
    var deep = function (def) { return chase ? CHASE : hold ? HOLD : ((Y.htDeep && Y.htDeep(d)) || def); }, deepFm = function (fm) { return chase ? CHASE_FM : hold ? HOLD_FM : fm; };
    // the style's own promise first
    if (S && poss) {
      if ((S[2] === 'poss' || S[2] === 'press') && poss.a < S[1] - 6) add('bad', S[0] + '인데 점유 ' + Math.round(poss.a) + '%', '공을 못 갖고 있어요. 템포 낮추기 · 짧은 패스를 FM에서 확인해 보세요.', '팀 지침 › 공 소유 시 › 템포 · 패스 방식'), tips[tips.length - 1].n = poss.a < S[1] - 15 ? ' 연구실 밖에서 만든 전술을 쓰는 중이면 위 \'연구실 기준 빼기\'를 눌러요.' : '';   // tip-note-v1 (PC 12-24 웨스트햄 HT): '위 버튼을 눌러' belongs to the sheet that has the button; the 비서's words over FM have none
      else if (S[2] === 'counter' && poss.a > 58) add('warn', '역습형인데 점유 ' + Math.round(poss.a) + '%', '상대가 내려앉아 뒷공간이 없어요. 라인을 조금 올리거나 측면을 넓혀 보세요.', '팀 지침 › 공 소유 시 › 공격 폭 · 공 미소유 시 › 수비 라인');
      else if (S[2] === 'block' && ch && ch.b >= 5) add('bad', '낮은 블록인데 상대 기회 ' + ch.b, '박스 앞이 열려요. ' + deep('수비 라인과 압박 기준선을 한 칸 내려 보세요.'), deepFm('팀 지침 › 공 미소유 시 › 수비 라인 · 압박 기준선'));
    }
    if (xg && sh) {
      if (xg.a + 0.5 <= xg.b) add('bad', 'xG ' + n1(xg.a, 2) + ' : ' + n1(xg.b, 2) + ' 밀려요', '기회의 질에서 지고 있어요. ' + deep('수비 라인을 한 칸 내리고 압박 기준선도 한 칸 낮춰서 박스 앞 공간을 먼저 막아요.'), deepFm('팀 지침 › 공 미소유 시 › 수비 라인 · 압박 실행'));
      else if (sh.a >= 6 && xg.a / Math.max(sh.a, 1) < 0.08) add('warn', '슈팅 ' + sh.a + '개, 슈팅당 xG ' + (xg.a / sh.a).toFixed(2), '먼 거리 슈팅이 많아요. 박스 안으로 더 들어가게 침착하게 · 짧은 패스를 권해요.', '팀 지침 › 공 소유 시 › 중거리 슛 · 침착성');
      else if (gf === 0 && xg.a >= 1.0) add('ok', 'xG ' + n1(xg.a, 2) + '인데 무득점', '기회는 만들고 있어요. 전술은 그대로 두고 마무리만 기다려도 돼요.', '-');
    }
    // ht-shots-v1: shots against count, not only xG ('그대로' at 3 : 11 shots)
    // ht-lose-v1 (블랙번 버밍엄전 HT 0-2: '슈팅 3:6 → 수비 라인 내리기' with our xG 0.69 : 0.35, beside the 비서's '60분 전에 공격 카드'): behind
    // on the score with the better chances, the shots-against line does not ask for a deeper block
    if (sh && ((sh.b >= 2 * sh.a && sh.b - sh.a >= 4) || (on && on.b - on.a >= 3)) && !tips.some(function (x) { return x.c === 'bad'; }) && !(gf < ga && xg && xg.a >= xg.b)) add('bad', '슈팅 ' + sh.a + ' : ' + sh.b + (on ? ' · 유효 ' + on.a + ' : ' + on.b : '') + ' 밀려요', (Y.htXgLead ? Y.htXgLead(xg ? xg.a : null, xg ? xg.b : null) : '') + '슈팅을 너무 많이 줘요. ' + deep('수비 라인을 한 칸 내리고 압박 기준선을 낮춰 박스 앞부터 막아요.'), deepFm('팀 지침 › 공 미소유 시 › 수비 라인 · 압박 기준선'));
    if (on && sh && sh.a >= 5 && on.a <= 1) add('warn', '유효 슈팅 ' + on.a + ' / ' + sh.a, '골문으로 가는 슈팅이 거의 없어요. 먼 거리 슈팅을 줄이고 박스 안 기회를 기다리게 해 보세요.', '팀 지침 › 공 소유 시 › 중거리 슛 (줄이기) · 침착성');
    if (tk && tk.b - tk.a >= 6) add('warn', '태클 성공 ' + tk.a + ' : ' + tk.b, '상대가 더 많이 따내요. 중원 싸움을 한 번 보세요.', '팀 지침 › 공 미소유 시 › 태클 · 압박 실행');
    if (gf > ga && !tips.some(function (x) { return x.c === 'bad'; })) add('ok', gf + '-' + ga + ' 앞서는 중', '지금 흐름 유지. 시간을 쓰려면 후반 중반에 템포를 낮춰도 돼요.', '팀 지침 › 공 소유 시 › 템포 · 시간 보내기');
    // ht-dir-v1 (왓퍼드 HT: '수비 먼저' + '한 단계 공격적' 두 방향): when a defensive fix is already on the list, the losing line says the order
    else if (gf < ga) { var defFirst = tips.some(function (x) { return x.c === 'bad' && /내리|낮춰|막아|지켜|좁히/.test(x.p); }); // ht-strong-v1 (블랙번 노리치 원정 HT 0-1, xG 0.60:0.46, 상대 3위: 공격형 → 극단적 공격형 뒤 후반 xG 0.24:1.79, 0-3): against a much
      // stronger side with level or better chances, the mentality stays and one attacking sub goes on first; a step up only after 70'
      var strong = false; try { var T9 = d.table || [], cn9 = function (x) { return Y.cleanName ? Y.cleanName(x) : String(x || ''); }, op9 = cn9(mineHome ? m.away : m.home), me9 = T9.filter(function (r) { return r.mine; })[0], or9 = T9.filter(function (r) { return cn9(r.team) === op9; })[0];
        strong = !!(me9 && or9 && ((+me9.pos || 0) - (+or9.pos || 0) >= 8 || (+or9.points || 0) - (+me9.points || 0) >= 15)); } catch (e9) { }
      if (!defFirst && strong && xg && xg.a >= xg.b - 0.1) add('bad', gf + '-' + ga + ' 지는 중 · 강팀 상대', '기회는 밀리지 않아요. 플레이 성향은 그대로 두고 60분쯤 공격 교체 한 장부터. 70분 넘어도 지고 있으면 그때 한 단계 올려요. 강팀 상대로 일찍 올리면 뒷공간을 내줘요.', '교체 · 플레이 성향 (70분 뒤)');
      else if (ga - gf >= 2) add('bad', gf + '-' + ga + ' · 🧊 버티기', '두 골 이상 차이예요. 플레이 성향은 그대로 두고, 한 골 따라가면 그때 한 단계 올려요. 일찍 올리면 뒷공간이 열려서 더 먹혀요.', '플레이 성향 그대로 (한 골 따라가면 위로)');
      else add('bad', gf + '-' + ga + ' 지는 중', defFirst ? '순서가 중요해요. 후반 첫 15분은 위 수비 정리로 더 안 먹히게 하고, 60분쯤 플레이 성향을 한 단계 올리고 공격 교체를 해요.' : '후반에 플레이 성향을 한 단계 공격적으로 올리고, 60분 전에 공격 교체를 준비해요.', '플레이 성향 (한 단계 위로)'); }
    // ht-one-v1: a level game reads the same rule as the 비서's half-time plan (Y.htDraw)
    if (gf === ga && Y.htDraw && !tips.some(function (x) { return x.c === 'bad'; })) { var hd = Y.htDraw(xg ? xg.a : null, xg ? xg.b : null, sh ? { sh: sh.a, osh: sh.b, sot: on ? on.a : null, osot: on ? on.b : null } : null); add(hd[0] === 'even' ? 'warn' : hd[0], hd[1], hd[2]); }
    // (the 뒷공간 card replaces the generic 'xG … 밀려요' line, the 두 줄 card the '유효 슈팅' / '슈팅당 xG' lines: sharper reads of the same numbers)
    // sit-v1 (jacob 12-10 FM 마스터 툴킷 ② '위기·카운터 보드'): one situation card from the first-half numbers, guide only. The 75' lead (막판
    // 운영표), long-shot spam (슈팅당 xG line) and a man down (ht-red) already have their own lines, so only these four are new. The extra
    // numbers (패스 성공률 · 크로스) come with FM's full match stats; when only the running totals are there, those two just stay quiet.
    try { var sit = null, pc = g('PassCompletionPercentage') || (u('PassCompletionPercentage') != null ? { a: u('PassCompletionPercentage'), b: t('PassCompletionPercentage') } : null), cr = t('CrossAttempts'), ofs = t('Offsides');
      var has = function (re) { return tips.some(function (x) { return re.test(x.h + ' ' + x.p); }); };
      if (!sit && sh && xg && sh.b <= 6 && xg.b >= 0.8 && xg.b / Math.max(sh.b, 1) >= 0.15 && !has(/뒷공간/)) sit = ['bad', '상대 슈팅 ' + sh.b + '개에 xG ' + n1(xg.b, 2) + ' · 뒷공간', '상대 슈팅은 적은데 하나하나가 큰 기회예요. 수비 라인 뒤로 공이 넘어오고 있어요. ' + (chase || hold ? deep('') : '수비 라인을 한 칸 내리고, 오프사이드 트랩을 쓰는 중이면 꺼요.') + (ofs != null && ofs >= 3 ? ' 상대 오프사이드 ' + ofs + '번, 계속 뒤를 노려요.' : ''), chase || hold ? deepFm('') : '팀 지침 › 공 미소유 시 › 수비 라인 · 오프사이드 트랩'];
      if (!sit && cr != null && cr >= 10 && xg && xg.b >= xg.a && !has(/크로스/)) sit = ['warn', '상대 크로스 ' + Math.round(cr) + '개 · 측면이 열려요', '측면에서 크로스를 계속 내줘요. 크로스 막기를 적극적으로 바꾸고, 윙어에게 수비 가담을 맡겨 풀백 혼자 두 명을 막지 않게 해요. 먼 쪽 풀백은 안쪽으로 좁혀 파포스트를 지켜요.', '팀 지침 › 공 미소유 시 › 크로스 막기 · 선수 역할 (윙어)'];
      if (!sit && poss && poss.a <= 45 && pc && pc.a != null && pc.a <= 72 && !has(/빌드업|짧은 패스/)) sit = ['warn', '패스 성공 ' + Math.round(pc.a) + '% · 빌드업이 끊겨요', '뒤에서 짧게 풀다가 자주 뺏겨요. 골키퍼 배급을 길게 · 빌드업을 직선적으로 바꿔 압박을 건너뛰거나, 수비형 미드필더 옆에 한 명을 더 내려 공을 받게 해요.', '팀 지침 › 공 소유 시 › 빌드업 · 골키퍼 배급'];
      if (!sit && poss && xg && gf <= ga && poss.a >= 58 && xg.a < 0.6 && !(S && S[2] === 'counter') && !has(/두 줄/)) sit = ['warn', '점유 ' + Math.round(poss.a) + '%에 xG ' + n1(xg.a, 2) + ' · 두 줄에 막혀요', '공은 갖는데 박스 안 기회가 안 나와요. 공격 폭을 넓게 써서 상대 두 줄을 옆으로 벌리고, 최종 3분의1은 박스로 빨리 · 크로스는 낮게 · 컷백으로 바꿔요. 중거리 슛은 자제해요.', '팀 지침 › 공 소유 시 › 공격 폭 · 최종 3분의1 · 크로스'];
      if (sit) { var sx = { c: sit[0], h: '🧭 ' + sit[1], p: sit[2], fm: sit[3], sit: 1 }; if (/뒷공간/.test(sit[1])) tips = tips.filter(function (x) { return !/^xG .* 밀려요$/.test(x.h); }); if (/두 줄/.test(sit[1])) tips = tips.filter(function (x) { return !/^유효 슈팅 \d|^슈팅 \d+개, 슈팅당 xG/.test(x.h); }); if ((sx.c === 'bad' && !(tips[0] && tips[0].c === 'bad')) || (tips[0] && tips[0].c !== 'bad' && /^(비슷한 흐름|동점)/.test(tips[0].h))) tips.unshift(sx); else tips.splice(Math.min(1, tips.length), 0, sx); } } catch (e) { }   // a 'bad' situation leads unless a 'bad' line is already first, any situation leads over a plain '비슷한 흐름' / '동점'; else it is the first of 다른 조언
    if (!tips.length) add('ok', '전반 계획대로', '숫자상 크게 밀리는 곳이 없어요. 그대로 가도 돼요.', '-');
    var FL = tac && !skip ? floorOf(tac) : null; tips.forEach(function (x) { x.p = floorFix(x.p, FL); if (FL && FL.press && FL.line && /수비 라인|압박/.test(x.fm || '') && /이미 가장 낮아요/.test(x.p)) x.fm = '선수 교체 · 수비형 미드필더'; });
    // learn-v1: advice that keeps missing at this venue goes behind the next one (mod-learn order(); under 3 followed cases nothing moves)
    try { if (Y.mods.learn) tips = Y.mods.learn.order(d, tips, mineHome); } catch (e) { }
    return { S: S, R: R, tips: tips.slice(0, 3), gf: gf, ga: ga, skip: skip, sig: tacSig(tac) };
  }

  // ht-voice-v1 (ideas8 #7): half-time in one voice. 결정 3줄 = 전술 1 (this card's first tip, the same line the 비서 says as her
  // 후반 계획) · 교체 1 (the most tired or the weakest of ours) · 팀 토크 1 (what the 🏟️ 하프타임 popup would pick). The rest folds.
  function lastN(n) { try { return Y.lastName(Y.cleanName ? Y.cleanName(n) : n); } catch (e) { return String(n || ''); } }
  function subLine(m, mh) {
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && !p.red; });
    var tired = men.filter(function (p) { return p.cond != null && p.cond <= 75; }).sort(function (a, b) { return a.cond - b.cond; })[0];   // same line as the 비서's (≤75%)
    if (tired) return '후반 중반 ' + lastN(tired.name) + ' 교체 준비 (체력 ' + tired.cond + '%)';
    var low = men.filter(function (p) { return p.rating != null && p.rating < 6.3; }).sort(function (a, b) { return a.rating - b.rating; })[0];
    if (low) return lastN(low.name) + ' 평점 ' + (+low.rating).toFixed(1) + ' · 같은 자리 교체 준비';
    return '체력·평점 모두 괜찮아요 · 60분까지 지켜봐요';
  }
  // the team talk: the 🏟️ popup's pick when it is loaded, else the same score + xG rule it starts from (mod-halftime teamRec)
  var TONE = { calm: '😌 침착하게', praise: '👏 칭찬', passion: '🔥 열정적으로', demand: '📢 요구하기', disappoint: '😠 실망', encourage: '🙂 격려' };
  function talkLine(d, m, mh) {
    try { var H = Y.mods.halftime, t = H && H.talkRec ? H.talkRec(d, m) : null; if (t) return t[1] + ' ' + t[2]; } catch (e) { }
    var us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0, ux = st(m, mh, 'ExpectedGoals') || 0, tx = st(m, !mh, 'ExpectedGoals') || 0, k;
    if (us > ts) k = ux >= tx - 0.15 ? 'praise' : 'calm'; else if (us === ts) k = ux > tx + 0.3 ? 'encourage' : ux < tx - 0.4 ? 'demand' : 'passion'; else k = ux >= tx ? 'encourage' : us - ts <= -2 ? 'disappoint' : 'passion';
    return TONE[k] + ' (팀 전체)';
  }
  function planOf(d, m, mh) {
    // plan-sc-v1 (PC tour 12-23, 웨스트햄 1-1 HT: '2골 차라 더 먹히지 않는 게 먼저'): the same fixture played again without a restart
    // (a reloaded save) has the same id, so the check kept from the first run (0-2) spoke for the new one. Kept only for its own score.
    var id = mid(m), c = C[id], sc = (+m.hs || 0) + ':' + (+m['as'] || 0); if (!c || c.none || c.sc !== sc) { try { c = build(d, m, mh); } catch (e) { c = null; } }
    if (!c || !c.tips || !c.tips.length) return null;
    return { tac: c.tips[0], sub: subLine(m, mh), talk: talkLine(d, m, mh) };
  }
  function slot(d, m, mineHome) {
    if (!m || !m.live || m.done) return '';
    var half = '', mn = 0; try { half = Y.mcHalf(m); mn = Y.mcMinute(m) || 0; } catch (e) { }
    var id = mid(m), c = C[id];
    var sc = (+m.hs || 0) + ':' + (+m['as'] || 0);   // ht-sc-v1 (브라이튼 노리치전: 45+2' 동점골이 스포일러 대기 중이라 체크가 0-1로 굳음): at half-time a new score rebuilds it
    if (half === 'ht' && (!c || c.sc !== sc || c.offN !== offN)) { try { c = C[id] = build(d, m, mineHome) || { none: 1 }; } catch (e) { c = C[id] = { none: 1 }; } c.sc = sc; c.offN = offN; }
    if (half === 'ht') rxSnap(d, m, mineHome, c);   // htrx-v1
    if (!c || c.none || !(half === 'ht' || (half === '2h' && mn <= 55))) return '';
    if (half === 'ht' && SH.id === id) return '';   // ht-sheet-v1: the sheet at the top says it all at half-time
    if (half === 'ht' && repOn()) return '';   // one-ht-pop-v1: the 📊 하프타임 리포트 popup is the one half-time view
    var sk = c.skip ? c.skip.split('|') : null, by = c.S ? '<button type="button" class="htc-off" data-htcoff="' + esc(c.sig) + '" title="FM에서 연구실 밖에서 만든 전술을 쓰고 있으면 눌러요. 연구실 전술을 바꾸면 다시 기준이 돼요">연구실 기준 빼기</button>' : '';
    var skipP = sk ? '<p class="htc-sk">' + (sk[0] === 'off' ? '연구실 전술 기준은 뺐어요 · 숫자만 봐요' : 'FM 기록상 많이 쓴 포메이션 ' + esc(sk[0]) + ' · 연구실 ' + esc(sk[1]) + ' 달라서 스타일 기준은 뺐어요' + (c.sig ? ' <button type="button" class="htc-off" data-htcon="' + esc(c.sig) + '" title="FM에서 지금 연구실 전술(' + esc(sk[1]) + ')을 쓰고 있으면 눌러요">지금 연구실 전술 써요</button>' : '')) + '</p>' : '';
    var rows = c.R.map(function (r) { var tot = r.a + r.b, pu = tot > 0 ? r.a / tot * 100 : 50; return '<div class="htc-r"><b class="' + (r.a > r.b ? 'up' : '') + '">' + n1(r.a, r.f) + '</b><em>' + r.n + '</em><span><i style="width:' + pu.toFixed(0) + '%"></i></span><b class="' + (r.b > r.a ? 'up' : '') + '">' + n1(r.b, r.f) + '</b></div>'; }).join('');
    return '<div class="htc"><h4>🧾 하프타임 전술 체크<small>' + (c.S ? esc(c.S[0]) + ' 기준 · ' : '') + '전반 ' + c.gf + '-' + c.ga + by + '</small></h4>' + skipP
      + (function () { var P = { tac: c.tips[0], sub: subLine(m, mineHome), talk: talkLine(d, m, mineHome) }, li = function (k, v, cls) { return v ? '<li class="' + (cls || '') + '"><i>' + k + '</i><span>' + v + '</span></li>' : ''; }; return '<ol class="htc-dec">' + li('전술', '<b>' + esc(P.tac.h) + '</b> ' + esc(P.tac.p + (P.tac.n || '')) + (P.tac.fm && P.tac.fm !== '-' ? '<small class="htc-fm">🧭 FM: 전술 › ' + esc(P.tac.fm) + '</small>' : '') + lnNote(P.tac), P.tac.c) + li('교체', esc(P.sub)) + li('팀 토크', P.talk ? esc(P.talk) + ' <small>FM 라커룸 대화에서</small>' : '') + '</ol>'; })()
      + '<div class="htc-b"><div class="htc-rows">' + rows + '</div>' + (c.tips.length > 1 ? '<details class="htc-more"><summary>다른 조언 ' + (c.tips.length - 1) + '개</summary>' : '<div>') + '<ul class="htc-t">' + c.tips.slice(1).map(function (x) { return '<li class="' + x.c + '"><b>' + esc(x.h) + '</b><span>' + esc(x.p + (x.n || '')) + '</span>' + (x.fm && x.fm !== '-' ? '<small class="htc-fm">🧭 FM: 전술 › ' + esc(x.fm) + '</small>' : '') + '</li>'; }).join('') + '</ul>' + (c.tips.length > 1 ? '</details>' : '</div>') + '</div>'
      + '<p class="htc-f">조언만 해요 · 전술은 FM에서 직접 바꿔요 · 후반 10분까지 보여요</p></div>';
  }

  // ht-sheet-v1 (jacob 12-07 "하프타임 리포트도 보기좋게 다듬고 정보도 추가" · 시안 v6-design/ht-report OK "ㅇㅇㅇ ㄱㄱㄱㄱ", "더 다듬어서"):
  // at half-time the match screen opens on one sheet: 후반 계획 3줄 (전술 · 교체 · 팀 토크, the same lines the 비서 says) beside
  // 전반 한눈에 (two-sided bars; the 15분 표 is already on the slim scoreboard above), then 후반에 걸린 것 (points and league place, ht-stake-pts-v1; no win %) and the players to watch on both
  // sides. Everything else on the match screen folds under it. Read and guide only: nothing is sent to FM.
  function pctS(v) { var p = Math.round(v * 100); return p >= 99 && v < 1 ? '99%' : p < 1 && v > 0 ? '1%' : p + '%'; }
  // ht-done-v1 (PC 12-07 5cae80c9: Ramsay → Litherland already made at HT in FM, the sheet never said so): subs already made, in order
  function subsDone(m, mh) {
    var all = (mh ? m.hMen : m.aMen) || [], on = all.filter(function (p) { return p && p.name && +p.on > 0; }).sort(function (a, b) { return a.on - b.on; }),
      off = all.filter(function (p) { return p && p.name && !p.red && (p.gone || +p.off > 0); }).sort(function (a, b) { return (+a.off || 99) - (+b.off || 99); });
    return on.map(function (p, i) { return (off[i] ? lastN(off[i].name) + ' → ' : '') + lastN(p.name); });
  }
  function subPick(d, m, mh) {
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name && !p.red && !p.gone && !(p.off > 0); });
    var cand = [];
    men.forEach(function (p) {
      var why = [], sc = 0;
      if (p.cond != null && p.cond <= 75) { why.push('체력 ' + p.cond + '%'); sc += 100 - p.cond; }
      if (p.rating != null && p.rating < 6.3) { why.push('평점 ' + (+p.rating).toFixed(1)); sc += (6.3 - p.rating) * 40; }
      if (p.yellow && (+p.fouls || 0) >= 2) { why.push('🟨 경고 · 파울 ' + p.fouls); sc += 30; }
      var gk = /GK/.test(String(p.pos || '')); try { if (!gk && Y.mcGkMan) gk = Y.mcGkMan(d, p); } catch (e) { }
      if (gk && !p.inj && !p._inj) return;   // ht-gk-v1 (PC 12-09 스완지 HT 2순위 'Vitek → Brynn (평점 6.2)'): a keeper is changed only when hurt; FM's live man often has no 'GK' pos
      if (why.length) cand.push({ p: p, why: why, sc: sc, t: p.cond != null && p.cond <= 75 });
    });
    cand.sort(function (a, b) { return (b.t - a.t) || (b.sc - a.sc); });   // the most tired first, the same order as the 비서's ≤75% line
    var used = {}, out = [];
    // sub-same-first-v1 (PC 웨스트햄전 HT: 2순위 'Henriksson(CM) → Fevrier(윙어)' while Borodji (CM) sat on the bench, because the 1순위 had
    // taken him as a near-position man): each man is asked alone first; a bench man two of them want goes to the one whose own position he
    // plays, and only the other looks again
    var ask = function (c, u) { try { return Y.mcAltIn ? Y.mcAltIn(d, m, mh, c.p, u) : null; } catch (e) { return null; } }, exact = function (a) { return !!a && !a.near && !a.twice; };
    var two = cand.slice(0, 2), alts = two.map(function (c) { return ask(c, {}); });
    if (two.length === 2 && alts[0] && alts[1] && alts[0].n === alts[1].n) { var keep = exact(alts[1]) && !exact(alts[0]) ? 1 : 0, u1 = {}; u1[alts[keep].n] = 1; alts[1 - keep] = ask(two[1 - keep], u1); if (alts[1 - keep] && alts[1 - keep].n === alts[keep].n) alts[1 - keep] = null; }   /* the same man is never named for both */
    two.forEach(function (c, i) { var alt = alts[i]; out.push({ o: lastN(c.p.name), why: c.why, i: alt ? lastN(alt.n) : '', ic: alt && alt.c != null ? alt.c : null, near: alt && alt.near, rt: c.p.rating }); });
    return out;
  }
  function danger(men) {
    return (men || []).filter(function (p) { return p && p.name && !p.red && !p.gone; }).map(function (p) {
      var g = +p.goals || 0, xg = +p.xg || 0, sh = +p.shots || 0, kp = +p.keyPasses || 0, dr = +p.dribbles || 0, s = g * 3 + xg * 2.5 + sh * 0.35 + kp * 0.6 + dr * 0.3 + Math.max(0, (+p.rating || 6.5) - 6.5) * 2;
      var st = []; if (g) st.push(g + '골'); if (sh) st.push('슈팅 ' + sh + (xg ? ' · xG ' + xg.toFixed(2) : '')); if (kp) st.push('키패스 ' + kp); if (dr >= 2) st.push('드리블 ' + dr); if (!st.length && p.rating != null) st.push('평점 ' + (+p.rating).toFixed(1));
      return { n: lastN(p.name), no: p.no, s: s, st: st.slice(0, 2).join(' · '), r: p.rating };
    }).filter(function (x) { return x.s > 0.6; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
  }
  function watch(men) {
    return (men || []).filter(function (p) { return p && p.name && !p.red && !p.gone; }).map(function (p) {
      var st = [], s = 0;
      if (p.cond != null && p.cond <= 78) { st.push('<span class="' + (p.cond <= 70 ? 'lo' : 'am') + '">체력 ' + p.cond + '%</span>'); s += 80 - p.cond; }
      if (p.yellow) { st.push('<span class="am">🟨 경고' + ((+p.fouls || 0) >= 2 ? ' · 파울 ' + p.fouls : '') + '</span>'); s += (+p.fouls || 0) >= 2 ? 12 : 6; }
      if (p.rating != null && p.rating < 6.4) { st.push('<span class="lo">평점 ' + (+p.rating).toFixed(1) + '</span>'); s += (6.4 - p.rating) * 20; }
      return { n: lastN(p.name), st: st.join(' · '), s: s };
    }).filter(function (x) { return x.s > 0; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
  }
  var SH = { id: '' };
  // htrx-v1 (일레븐폼 study ①, jacob 12-13 card '1·2·3'): the half-time numbers and the tips we showed are kept once per match (a late
  //   HT goal rewrites it), so the match-end report can grade the prescription against the second half (mod-htrx.js). Read-only, nothing sent to FM.
  //   careerKey 'htrx' = { v, L: [{ m, at, gf, ga, R: [{k,a,b}], t: [{c,h,p,fm}] }] } (last 40) · 'htrxi' = the ids only (the report asks this one).
  var RX = {};
  function rxSnap(d, m, mh, c) {
    if (!d || !m || !c || c.none || !c.R || !c.tips || !c.tips.length) return; var id = mid(m); if (RX[id] === c.sc) return; RX[id] = c.sc;
    try {
      var k = Y.careerKey(d, 'htrx'), o = Y.loadJson(k, null); if (!o || !Array.isArray(o.L)) o = { v: 1, L: [] };
      o.L = o.L.filter(function (x) { return x && x.m !== id; });
      o.L.push({ m: id, at: String(d.gameDate || '').slice(0, 10), gf: c.gf, ga: c.ga, R: c.R.map(function (r) { return { k: r.k, a: r.a, b: r.b }; }),
        t: c.tips.slice(0, 3).map(function (x) { return { c: x.c || '', h: String(x.h || '').slice(0, 60), p: String(x.p || '').slice(0, 160), fm: String(x.fm || '').slice(0, 80) }; }) });
      o.L = o.L.slice(-40); Y.saveJson(k, o); Y.saveJson(Y.careerKey(d, 'htrxi'), o.L.map(function (x) { return x.m; }));
    } catch (e) { }
  }
  // ht-mem-v1 (jacob 12-07 '하프타임 수정 기억하기'): FM doesn't keep instructions changed in a match, so the next game starts on the old
  // default again (블랙번: the press line lowered at 5 half-times). '✓ 적용했어요' keeps one line per match per tactic; the lab sums them.
  function fixKey(d) { return Y.careerKey(d, 'htfix'); }
  function fixLog(d) { var o = Y.loadJson(fixKey(d), null); return o && Array.isArray(o.L) ? o : { v: 1, L: [] }; }
  function fixSet(d, id, tac) {
    var T0 = tacOf(d), tn = T0 && T0.name ? String(T0.name).slice(0, 40) : 'FM 전술', fl = fixLab(tac.fm), FL = fixLog(d);
    SH.fix = { m: id, at: String(d.gameDate || '').slice(0, 10), t: tn, f: fl, p: String(tac.fm).slice(0, 80), h: String(tac.h || '').slice(0, 40) };
    return { tn: tn, fl: fl, FL: FL, done: FL.L.some(function (x) { return x.m === id; }) };
  }
  // learn-v1: with the 📊 report on (default) the sheet is not drawn, so the 비서's half-time word in 매치센터 carries the same button
  function fixBtn(d, m, mh) {
    try { var P = planOf(d, m, mh), t = P && P.tac; if (!t || !t.fm || t.fm === '-' || t.c === 'ok') return ''; var done = fixSet(d, mid(m), t).done;
      return '<button type="button" class="hts-did" data-htfix="1"' + (done ? ' disabled' : '') + ' title="FM에서 이 조언대로 바꿨으면 눌러요 · 비서 성적표에 들어가요">' + (done ? '✓ 바꾼 걸로 기록함' : '바꿨으면 눌러서 기록') + '</button>'; } catch (e) { return ''; }
  }
  function lnNote(t) { return t.ln ? '<small class="htc-fm htc-ln">' + esc(t.ln) + '</small>' : ''; }
  // late-gear-v1: the second half of today's score row of the 막판 운영표 (app.js lateGear, one table for the tips, this sheet and the lab)
  // ht-dense-v1 (jacob 12-12 "이 화면도 좀더 고쳐보자", 시안 halftime-redo-1212 OK): the same gear in a row folds into one cell (60~85분 ⚙️ 기본), widths by span
  function gearCells(d, dd, wh) { var out = [];
    [[65, 60, 75], [80, 75, 85], [88, 85, 0]].forEach(function (x) { var g = Y.lateGear(d, dd, x[0]), p = out[out.length - 1]; if (p && p.g.k === g.k && p.g.n === g.n && p.g.mind === g.mind && (!wh || p.g.what === g.what)) { p.b = x[2]; p.n++; } else out.push({ g: g, a: x[1], b: x[2], n: 1 }); });
    return '<div class="hts-gear">' + out.map(function (r) { return '<span class="hts-lg ' + r.g.k + '" style="flex:' + r.n + ' 1 auto"><small>' + (r.b ? r.a + '~' + r.b + '분' : r.a + '분~') + '</small><b>' + r.g.ic + ' ' + esc(r.g.n) + '</b><i>' + esc(r.g.mind) + '</i>' + (wh && r.g.what ? '<i class="hts-lw">' + esc(r.g.what) + '</i>' : '') + '</span>'; }).join('') + '</div>'; }
  function lateRow(d, diff, wh) { try { if (!Y.lateGear) return ''; var dd = Math.max(-2, Math.min(2, diff)), C = gearCells(d, dd, wh);   /* wh: no 걸린 것 table (cup game) → each cell also says what to do */
    if (dd <= -2) {   // ht-late-2-v1 (PC 12-09 사우샘프턴 0-2 HT: three '버티기' cells read as giving up next to '한 골씩만 따라가자'): at two down the plan is one goal first, so the row after it shows too
      return '<div class="hts-late hts-late-x"><em>' + Math.abs(diff) + '골 차 그대로면 <small>서두르지 않기</small></em>' + C + '</div><div class="hts-late hts-late-x hts-late2"><em>한 골 따라가면 <small>그때부터 올려요</small></em>' + gearCells(d, -1, wh) + '</div>'; }
    return '<div class="hts-late">' + C + '</div>'; } catch (e) { return ''; } }
  function fixLab(fm) { return String(fm || '').split('›').pop().replace(/\s*\([^)]*\)/g, '').trim(); }
  var HTS_T = 0;
  function htsSync() { var on = false; try { on = !!document.querySelector('#view-game.on .hts2'); } catch (e) { on = false; } document.body.classList.toggle('hts-on', on); if (on && !HTS_T) HTS_T = setInterval(htsSync, 2000); if (!on && HTS_T) { clearInterval(HTS_T); HTS_T = 0; } }
  function sheet(d, m, mh, pts, say) {
    if (!m || !m.live || m.done) return '';
    var half = ''; try { half = Y.mcHalf(m); } catch (e) { }
    if (half !== 'ht') { SH.id = ''; return ''; }
    var id = mid(m), c = C[id], sc = (+m.hs || 0) + ':' + (+m['as'] || 0);
    if (!c || c.sc !== sc || c.offN !== offN) { try { c = C[id] = build(d, m, mh) || { none: 1 }; } catch (e) { c = C[id] = { none: 1 }; } c.sc = sc; c.offN = offN; }
    if (!c || c.none || !c.tips || !c.tips.length) { SH.id = ''; return ''; }
    SH.id = id; rxSnap(d, m, mh, c);   // htrx-v1
    var us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0, xu = st(m, mh, 'ExpectedGoals'), xt = st(m, !mh, 'ExpectedGoals');
    var tac = c.tips[0], subs = subPick(d, m, mh), talk = talkLine(d, m, mh), tk = String(talk || '').split(' (')[0];
    var fx = '', fxRep = ''; try { if (tac.fm && tac.fm !== '-' && tac.c !== 'ok') {
      var X = fixSet(d, id, tac), tn = X.tn, fl = X.fl, FL = X.FL, done = X.done;
      var same = FL.L.filter(function (x) { return x.t === tn; }).slice(-8), k = same.filter(function (x) { return x.f === fl && x.m !== id; }).length;
      fx = ' <button type="button" class="hts-did" data-htfix="1"' + (done ? ' disabled' : '') + ' title="FM에서 이 줄을 바꿨으면 눌러요 · 전술 연구실 \'하프타임에 자주 고친 것\'에 경기당 한 줄로 쌓여요">' + (done ? '✓ 바꾼 걸로 기록함' : '바꿨으면 눌러서 기록') + '</button>';
      if (k >= 2) fxRep = '<p class="hts-rep"><b>🔁 이 전술, 하프타임에 또 고치네요</b><span>최근 ' + same.length + '경기 중 ' + k + '번 \'' + esc(fl) + '\'을 바꿨어요. 경기 중 바꾼 지침은 FM이 저장하지 않아서 다음 경기엔 원래대로 돌아가요. 경기가 끝나면 FM 전술 화면에서 기본값을 바꾸고 저장하세요.</span></p>';
    } else SH.fix = null; } catch (e) { SH.fix = null; }
    var row = function (n, k, cls, b, s, i) { return '<li class="' + (cls || '') + '"><u>' + n + '</u><em>' + k + '</em><div><b>' + b + '</b>' + (s ? '<span>' + s + '</span>' : '') + (i ? '<i>' + i + '</i>' : '') + '</div></li>'; };
    var s0 = subs[0], s1 = subs[1], dn = 0; try { var rdn = function (L) { return (L || []).filter(function (p) { return p && p.red; }).length; }; dn = rdn(mh ? m.hMen : m.aMen) - rdn(mh ? m.aMen : m.hMen); } catch (e) { dn = 0; }
    var subB = s0 ? esc(s0.o) + (s0.i ? ' → ' + esc(s0.i) : '') + ' <small>' + (s0.why.some(function (w) { return /체력/.test(w); }) ? '60분 전후' : '지금 또는 55분') + '</small>' : '교체는 아직 필요 없어요';
    var subS = s0 ? esc(s0.why.join(' · ')) + (s0.i ? ' · ' + (s0.near ? '가까운 자리' : '같은 자리') + ' 후보' + (s0.ic != null ? ' 중 컨디션 ' + s0.ic + '%' : '') : ' · 같은 자리 후보 없음') : '체력·평점 모두 괜찮아요. 60분까지 지켜봐요.';
    var subI = s1 ? '2순위 교체: ' + esc(s1.o) + (s1.i ? ' → ' + esc(s1.i) : '') + ' (' + esc(s1.why[0]) + ')' : '';
    var SD = subsDone(m, mh); if (SD.length) subI = '✓ 이미 바꿈: ' + esc(SD.join(', ')) + (subI ? ' · ' + subI : '');
    else if (s0) subI = (subI ? subI + ' · ' : '') + '하프타임에 FM에서 바꿨다면 후반 시작 때 반영돼요';
    // ht-sheet-v2 (jacob 12-07 23:47 KST "후가 좋고": 결론 한 줄 → 할 일 카드 3장 → 숫자 · 선수 · 걸린 것): one big line per card, reason under it, FM path as a chip
    var card = function (n, k, cls, tag, b, p, foot) { return '<div class="hts-a ' + (cls || '') + '"><h5><u>' + n + '</u>' + k + (tag ? '<em>' + tag + '</em>' : '') + '</h5><b>' + b + '</b>' + (p ? '<p>' + p + '</p>' : '') + (foot ? '<div class="hts-af">' + foot + '</div>' : '') + '</div>'; };
    var subT = s0 ? (s0.why.some(function (w) { return /체력/.test(w); }) ? '60분 전후' : '지금 또는 55분') : '';
    var subM = s0 ? esc(s0.o) + (s0.i ? ' → ' + esc(s0.i) : ' 빼기') : '교체는 아직 필요 없어요';
    // red-sub-v1 (PC 링컨전 HT: 퇴장 뒤 지고 있는데 '교체는 아직 필요 없어요'): a man down, the card says what the subs are for
    if (!s0 && dn > 0) { subM = us < ts ? '60분쯤 공격 카드를 준비해요' : '빈 자리부터 메워요'; subS = us < ts ? '한 명이 적어 남은 선수들이 빨리 지쳐요. 지친 미드필더를 새 선수로 바꾸고, 한 골이 필요하면 공격수를 한 명 더 넣어요.' : '한 명이 적어 남은 선수들이 빨리 지쳐요. 퇴장으로 빈 자리에 맞는 선수를 넣고, 체력이 떨어지는 선수부터 바꿔요.'; subT = '60분 전후'; }
    var plan = '<div class="hts-acts">'
      + card(1, '전술', tac.c, '', esc(tac.h), esc(tac.p + (tac.n || '')), (tac.fm && tac.fm !== '-' ? '<span class="hts-fm">🧭 FM 전술 › ' + esc(tac.fm) + '</span>' : '') + fx + lnNote(tac))
      + card(2, '교체', s0 || dn > 0 ? 'warn' : 'ok', subT, subM, subS, subI ? '<span class="hts-nx">' + subI + '</span>' : '')
      + card(3, '팀 토크', '', '', esc(tk || '🙂 격려'), '팀 전체에게 · FM 라커룸 대화에서', '')
      + '</div>' + fxRep
      + (c.tips.length > 1 ? '<details class="htc-more hts-more"><summary>다른 조언 ' + (c.tips.length - 1) + '개</summary><ul class="htc-t">' + c.tips.slice(1).map(function (x) { return '<li class="' + x.c + '"><b>' + esc(x.h) + '</b><span>' + esc(x.p + (x.n || '')) + '</span>' + (x.fm && x.fm !== '-' ? '<small class="htc-fm">🧭 FM: 전술 › ' + esc(x.fm) + '</small>' : '') + '</li>'; }).join('') + '</ul></details>' : '');
    var KEYS = [['ExpectedGoals', '기대 득점 xG'], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ChancesCreated', '만든 기회'], ['TotalPossession', '점유율']], byK = {};
    c.R.forEach(function (r) { byK[r.k] = r; });
    var bars = KEYS.map(function (k) { var r = byK[k[0]]; if (!r) return ''; var tot = r.a + r.b, sh = r.f === '%' ? r.a : tot > 0 ? r.a / tot * 100 : 50;
      return '<div class="hts-r2"><em>' + k[1].replace(' xG', '') + '</em><b class="' + (r.a > r.b ? 'up' : '') + '">' + n1(r.a, r.f) + '</b><span><i style="width:' + Math.max(0, Math.min(100, Math.round(sh))) + '%"></i></span><b class="' + (r.b > r.a ? 'up' : '') + '">' + n1(r.b, r.f) + '</b></div>'; }).join('');
    var opp = Y.cleanName ? Y.cleanName(mh ? m.away : m.home) : (mh ? m.away : m.home), ours = Y.cleanName ? Y.cleanName(mh ? m.home : m.away) : (mh ? m.home : m.away);
    var vd = ''; try { var xr = byK.ExpectedGoals; if (xr && !/xG/.test(String(tac.h || ''))) {   /* the 전술 card already says xG → no third mention */ var dx = xr.a - xr.b; vd = '<p class="hts-vd">' + (Math.abs(dx) < 0.3 ? 'xG는 <b>비슷해요</b>' : 'xG <b>' + (dx > 0 ? '+' : '−') + Math.abs(dx).toFixed(2) + '</b> ' + (dx > 0 ? '앞서요' : '뒤져요')) + (dx > 0.3 && us <= ts ? ' <span>· 점수보다 내용이 좋아요</span>' : dx < -0.3 && us >= ts ? ' <span>· 점수보다 내용이 밀려요</span>' : '') + '</p>'; } } catch (e) { vd = ''; }
    var stake = '';
    // ht-stake-pts-v1 (PC 6.0.0 check, jacob's rule 'no win % anywhere': '승리 69% / 4%'): 걸린 것 says what the score does to the
    // league table, in points and place (other games left as they are), never a probability; a cup game shows no stake line
    try {
      var T = (d && d.table) || [], cn = function (x) { return Y.cleanName ? Y.cleanName(x) : String(x || ''); }, me = T.filter(function (r) { return r && r.mine; })[0], orow = T.filter(function (r) { return r && cn(r.team) === cn(opp); })[0];
      if (me && orow && T.length >= 6) {
        var pts = function (a, b) { return a > b ? 3 : a === b ? 1 : 0; }, rank = function (a, b) { var mp = (+me.points || 0) + pts(a, b), op = (+orow.points || 0) + pts(b, a), n = 1; T.forEach(function (r) { if (!r || r === me) return; var rp = r === orow ? op : (+r.points || 0); if (rp > mp || (rp === mp && (+r.pos || 99) < (+me.pos || 0))) n++; }); return n; };
        var mv = function (dv) { return dv > 0 ? '<em class="up">▲' + dv + '</em>' : dv < 0 ? '<em class="dn">▼' + (-dv) + '</em>' : '<em class="eq">그대로</em>'; }, pp = function (a, b) { var n = pts(a, b); return n ? '승점 +' + n : '승점 0'; }, word = function (a, b) { return a > b ? '승' : a === b ? '무' : '패'; }, p0 = +me.pos || rank(us, ts), pre0 = T.every(function (r) { return !r || (!(+r.played) && !(+r.gf) && !(+r.ga)); });   // md1-arrow-v1: matchday 1
        var lab = function (a, b) { var df = a - b; return df > 0 ? (us > ts ? '한 골 더 넣으면' : '앞서가면') : df === 0 ? '동점이 되면' : '한 골 따라가면'; };
        var labC = us === ts ? (us === 0 ? '선제골 내주면' : '한 골 내주면') : us > ts ? '한 골 내주면' : '한 골 더 내주면';
        // ht-dense-v1: 걸린 것 = a 3-row table (그대로 · 넣으면 · 내주면); no change says '그대로', never a bare '–'
        var trow = function (t, a, b, cls) { var rk = rank(a, b); return '<tr class="' + cls + '"><td>' + t + '</td><td><u class="' + (a > b ? 'w' : a < b ? 'l' : 'd') + '">' + word(a, b) + '</u>' + pp(a, b) + ' · ' + rk + '위' + (pre0 ? '' : ' ' + mv(p0 - rk)) + '</td></tr>'; };
        stake = '<table class="hts-tb">' + trow('지금 그대로 (' + us + '-' + ts + ')', us, ts, 'now') + trow('우리가 ' + lab(us + 1, ts), us + 1, ts, 'g') + trow(labC, us, ts + 1, 'l') + '</table><p class="hts-tbn">' + (pre0 ? '개막전' : '지금 ' + p0 + '위') + ' · 다른 경기는 지금 결과 그대로 둔 계산</p>';
      }
    } catch (e) { stake = ''; }
    var named = {}; subs.forEach(function (x) { named[x.o] = 1; }); var W = watch(mh ? m.hMen : m.aMen).filter(function (x) { return !named[x.n]; }), D = danger((function () { var our = {}; ((mh ? m.hMen : m.aMen) || []).concat((window.YG && YG.state && YG.state.data && YG.state.data.squad) || []).forEach(function (p) { if (p && p.name) our[String(p.name).replace(/\s+/g, ' ').trim().toLowerCase()] = 1; }); return ((mh ? m.aMen : m.hMen) || []).filter(function (p) { return !(p && p.name && our[String(p.name).replace(/\s+/g, ' ').trim().toLowerCase()]); }); })());   // hts-side-v1 (PC 12-09 볼턴: our Conway under '🔥 볼턴'): a man of ours (this match's list or the squad) is never shown as theirs
    var li = function (x, s) { return '<li><b>' + esc(x.n) + (x.no != null && s ? ' <small>' + x.no + '번</small>' : '') + '</b><span>' + (s ? esc(x.st) : x.st) + '</span></li>'; };
    var men = (W.length || D.length) ? '<div class="hts-men"><div><h5>⚠️ 우리</h5>' + (W.length ? '<ul>' + W.map(function (x) { return li(x, 0); }).join('') + '</ul>' : '<p>' + (subs.length ? '교체 줄에 적은 선수 말고는 괜찮아요' : '체력·경고·평점 모두 괜찮아요') + '</p>') + '</div><div><h5>🔥 ' + esc(opp) + '</h5>' + (D.length ? '<ul>' + D.map(function (x) { return li(x, 1); }).join('') + '</ul>' : '<p>눈에 띄는 선수가 아직 없어요</p>') + '</div></div>' : '';
    var sk = c.skip ? c.skip.split('|') : null, by = c.S ? '<button type="button" class="htc-off" data-htcoff="' + esc(c.sig) + '" title="FM에서 연구실 밖에서 만든 전술을 쓰고 있으면 눌러요. 연구실 전술을 바꾸면 다시 기준이 돼요">연구실 기준 빼기</button>' : '';
    var sub = (c.S ? esc(c.S[0]) + ' 기준' : '') + (sk ? (sk[0] === 'off' ? '연구실 기준 뺌 · 숫자만' : 'FM 기록상 많이 쓴 ' + esc(sk[0]) + ' · 연구실 ' + esc(sk[1]) + ' 달라 숫자만' + (c.sig ? ' <button type="button" class="htc-off" data-htcon="' + esc(c.sig) + '" title="FM에서 지금 연구실 전술(' + esc(sk[1]) + ')을 쓰고 있으면 눌러요">지금 연구실 전술 써요</button>' : '')) : '');   // htc-on-v1 in the sheet too
    setTimeout(htsSync, 0);
    var late = ''; try { late = lateRow(d, us - ts, !stake) || ''; } catch (e) { late = ''; }
    // ht-maps-slot-v1 (jacob 12-12 "히트맵이랑 패스맵은 하프타임 리포트에도"): the plugin-ideas thread fills Y.htMaps(d, m, mh) with up to two
    // '.hts-c.hts-map' boxes (first-half heat map · pass map); until then nothing is drawn
    var maps = ''; try { var mp = Y.htMaps ? Y.htMaps(d, m, mh) : ''; if (mp) maps = '<div class="hts-row3">' + mp + '</div>'; } catch (e) { maps = ''; }
    return '<section class="hts hts2" data-hts="' + esc(id) + '">'
      + '<div class="hts-lead"><h3>' + esc(say ? say[1] : tac.h) + '</h3><small>⏸ 후반 계획' + (say ? ' · 💬 ' + esc(say[0]) + ' 한마디' : '') + ' · 조언만 해요, 바꾸는 건 FM에서' + (sub ? '<br>' + sub : '') + by + '</small></div>'
      + plan
      + (function () { try { return window.YG && YG.fjHtRow ? YG.fjHtRow(d, m, mh) || '' : ''; } catch (e) { return ''; } })()   // fj-ht-v1: 전반 주인공 · ★ 내 예측 · 후반 조심 ('야고비가 다' only)
      + '<div class="hts-row2"><div class="hts-c hts-cmp"><h4><span>📊 전반 한눈에</span><small><i class="hts-sw a"></i>' + esc(ours) + ' <i class="hts-sw b"></i>' + esc(opp) + '</small></h4>' + bars + vd + '</div>'
      + (men ? '<div class="hts-c hts-mc"><h4><span>👥 후반에 볼 선수</span></h4>' + men + '</div>' : '')
      + (stake || late ? '<div class="hts-c hts-stk"><h4><span>' + (late ? '⏱ 후반 운영' + (stake ? ' · 🎯 걸린 것' : '') : '🎯 후반에 걸린 것') + '</span>' + (late && late.indexOf('hts-late-x') < 0 ? '<small>스코어 그대로면</small>' : '') + '</h4>' + late + stake + '</div>' : '') + '</div>' + maps + '</section>';   // late-gear row (tactic ④) lives in the third box: the sheet stays one screen at 1456×819
  }

  if (!document.getElementById('htc-css')) {
    var s = document.createElement('style'); s.id = 'htc-css';
    s.textContent = '.htc{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--soft)}'
      + '.htc h4{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 8px;font-size:13.5px}.htc h4 small{font-weight:500;color:var(--muted);font-size:11.5px}'
      + '.htc-b{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px;align-items:start}.htc-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}'
      + '.htc-r{display:grid;grid-template-columns:38px 62px minmax(0,1fr) 38px;align-items:center;gap:6px;font-size:12px;line-height:20px}'
      + '.htc-r b{font-variant-numeric:tabular-nums;text-align:center;color:var(--muted);font-weight:600}.htc-r b.up{color:var(--ink)}'
      + '.htc-r span{height:5px;border-radius:3px;background:rgba(var(--uin24r, 127, 127, 127), .25);overflow:hidden}.htc-r span i{display:block;height:100%;background:var(--acc,var(--uic1_13_2, #e5533d))}'
      + '.htc-r em{font-style:normal;color:var(--muted);font-size:11.5px;text-align:center;white-space:nowrap}'
      + '.htc-t{list-style:none;margin:0;padding:0;display:grid;gap:6px}.htc-t li{border-left:3px solid var(--uin25, #7a8699);padding:4px 8px;border-radius:4px;background:rgba(var(--uin24r, 127, 127, 127), .08);font-size:12px;line-height:1.4}'
      + '.htc-t li b{display:block;font-size:12.5px}.htc-t li span{color:var(--muted)}.htc-t li.bad{border-color:var(--uic1_13_2, #e5533d)}.htc-t li.warn{border-color:var(--uic3_15_1, #e0a422)}.htc-t li.ok{border-color:var(--uic5_14_1, #3bb273)}'
      + '.htc-off{margin-left:8px;border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:6px;font-size:11px;padding:1px 7px;cursor:pointer}.htc-off:hover{color:var(--ink)}'
      + '.htc-dec{list-style:none;margin:0 0 10px;padding:0;display:grid;gap:5px}.htc-dec li{display:grid;grid-template-columns:54px minmax(0,1fr);gap:8px;align-items:baseline;padding:6px 9px;border-radius:7px;background:rgba(var(--uin24r, 127, 127, 127), .1);border-left:3px solid var(--uin25, #7a8699);font-size:12.5px;line-height:1.45}.htc-dec li.bad{border-color:var(--uic1_13_2, #e5533d)}.htc-dec li.warn{border-color:var(--uic3_15_1, #e0a422)}.htc-dec li.ok{border-color:var(--uic5_14_1, #3bb273)}.htc-dec i{font-style:normal;font-weight:800;font-size:11.5px;color:var(--muted)}.htc-dec small{color:var(--muted);font-size:11px}.htc-dec small.htc-fm{color:var(--ink)}'
      + '.htc-more summary{cursor:pointer;font-size:12px;color:var(--muted);margin-bottom:6px}'
      + '.htc-sk{margin:-4px 0 8px;font-size:11.5px;color:var(--muted)}'
      + '.htc-f{margin:8px 0 0;font-size:11px;color:var(--muted)}.htc-ln{flex-basis:100%}.sbh-co .hts-did{order:8;margin:0 4px;padding:5px 11px;border-color:var(--acc);font-size:12.5px;white-space:nowrap}.htc-fm{display:block;margin-top:3px;font-size:11px;font-weight:700;color:var(--ink);opacity:.8}'
      + '.htc{max-height:min(72vh,520px);overflow:auto;overscroll-behavior:contain}.mtc-slot.w-flow{overflow:visible}'
      + '.htc{container-type:inline-size}@container (max-width:900px){.htc-rows{grid-template-columns:minmax(0,1fr)}}@container (max-width:620px){.htc-b{grid-template-columns:minmax(0,1fr)}}'
      + '.hts{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:10px;margin:10px 0 4px;container-type:inline-size}'
      + '.hts-col{display:flex;flex-direction:column;gap:10px;min-width:0}.hts-c{border:1px solid var(--line);border-radius:10px;padding:10px 13px;background:var(--soft);min-width:0}'
      + '.hts h4{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 6px;font-size:14px}.hts h4 small{font-weight:500;color:var(--muted);font-size:11.5px;text-align:right}'
      + '.hts-wp{margin-left:10px;color:var(--ink);font-size:12.5px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}'
      + '.hts-plan{list-style:none;margin:0;padding:0}.hts-plan li{display:grid;grid-template-columns:24px 52px minmax(0,1fr);gap:8px;align-items:start;padding:8px 0;border-top:1px solid var(--line)}.hts-plan li:first-child{border-top:0;padding-top:2px}'
      + '.hts-plan u{text-decoration:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:800;background:var(--uin25, #7a8699);color:#fff}.hts-plan li.bad u{background:var(--uic1_13_2, #e5533d)}.hts-plan li.warn u{background:var(--uic3_15_1, #d99a1c)}.hts-plan li.ok u{background:var(--uic5_14_1, #3bb273)}'
      + '.hts-plan em{font-style:normal;font-size:12px;font-weight:700;color:var(--muted);padding-top:3px}'
      + '.hts-plan b{display:block;font-size:14px;line-height:1.4}.hts-plan b small{font-weight:500;color:var(--muted);font-size:11.5px}.hts-plan span{display:block;margin-top:2px;font-size:12.5px;line-height:1.45;color:var(--muted)}.hts-plan i{display:block;margin-top:3px;font-style:normal;font-size:11.5px;font-weight:700;color:var(--ink);opacity:.85}'
      + '.hts-late{display:flex;flex-wrap:wrap;gap:6px;align-items:stretch;margin:6px 0 0;font-size:12px}.hts-late em{font-style:normal;font-weight:800;display:flex;flex-direction:column;justify-content:center;padding-right:4px}.hts-late em small{font-weight:500;color:var(--muted);font-size:10.5px}.hts-lg{display:flex;flex-direction:column;padding:4px 9px;border-radius:7px;border:1px solid var(--line);color:var(--muted);min-width:110px}.hts-lg small{font-size:10.5px}.hts-lg b{color:var(--ink);font-size:12px}.hts-lg.cha,.hts-lg.cha2{border-color:rgba(var(--uic2_15_1r, 255, 140, 80), .55)}.hts-lg.pro{border-color:rgba(var(--uic8_14_1r, 90, 170, 255), .55)}.hts-lg.hold{border-color:rgba(var(--uic10_14_2r, 170, 130, 255), .55)}'
      + '.hts-did{margin-left:6px;padding:1px 8px;border:1px solid var(--line);border-radius:6px;background:transparent;color:inherit;font:inherit;font-style:normal;font-size:11.5px;font-weight:700;cursor:pointer}.hts-did:disabled{opacity:.6;cursor:default}'
      + '.hts-rep{display:flex;flex-direction:column;gap:2px;margin:6px 0 0;padding:7px 10px;border-left:3px solid var(--warn,var(--uic3_15_1, #e0a422));border-radius:6px;background:rgba(var(--uic3_15_1r, 224, 164, 34), .1);font-size:12px;line-height:1.45}.hts-rep span{color:var(--muted)}'
      + '.hts-say{display:flex;gap:8px;align-items:baseline;margin:6px 0 0;padding:7px 10px;border-radius:8px;background:rgba(var(--uin24r, 127, 127, 127), .12);font-size:12.5px;line-height:1.45}.hts-say em{font-style:normal;font-weight:800;font-size:11.5px;white-space:nowrap;color:var(--muted)}'
      + '.hts-more{margin-top:6px}'
      + '.hts-lg{display:flex;justify-content:space-between;max-width:600px;margin-left:auto;margin-right:auto;font-size:11.5px;font-weight:800;margin:-2px 0 4px}.hts-lg .a{color:var(--acc-t,var(--acc))}.hts-lg .b{color:var(--muted)}'
      + '.hts-r{display:grid;grid-template-columns:40px minmax(0,210px) 84px minmax(0,210px) 40px;justify-content:center;align-items:center;gap:6px;font-size:12.5px;line-height:22px}'
      + '.hts-r b{font-variant-numeric:tabular-nums;color:var(--muted);font-weight:700}.hts-r b:first-child{text-align:right}.hts-r b.up{color:var(--ink)}.hts-r em{font-style:normal;text-align:center;color:var(--muted);font-size:11.5px;white-space:nowrap}'
      + '.hts-r span{height:7px;border-radius:4px;background:rgba(var(--uin24r, 127, 127, 127), .2);position:relative;overflow:hidden}.hts-r span i{position:absolute;top:0;bottom:0;border-radius:4px}.hts-r span.a i{right:0;background:var(--acc,var(--uic1_13_2, #e5533d))}.hts-r span.b i{left:0;background:var(--uin27, #8a96a8)}'
      + ''
      + '.hts-one em{font-style:normal;font-size:12px;font-weight:800;margin-left:4px}.hts-one em.up{color:var(--uic5_14_1, #3bb273)}.hts-one em.dn{color:var(--uic1_13_2, #e5533d)}.hts-note{font-size:13px!important;color:var(--muted);margin-top:-2px!important}'
      + '.hts-what small{display:block;font-size:11px;color:var(--muted)}'
      + '.hts-what{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.hts-what div{border-radius:7px;padding:6px 9px;background:rgba(var(--uin24r, 127, 127, 127), .1);border-left:3px solid var(--uin25, #7a8699)}.hts-what div.g{border-left-color:var(--uic5_14_1, #3bb273)}.hts-what div.l{border-left-color:var(--uic1_13_2, #e5533d)}.hts-what div.now{border-left-color:var(--acc,var(--uic1_13_2, #e5533d))}'
      + '.hts-what b{display:block;font-size:17px;line-height:1.3;font-variant-numeric:tabular-nums}.hts-what span{font-size:11px;color:var(--muted)}.hts-what em{font-style:normal;font-size:12px;font-weight:800;margin-left:4px}.hts-what em.up{color:var(--uic5_14_1, #3bb273)}.hts-what em.dn{color:var(--uic1_13_2, #e5533d)}'
      + '.hts-men{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.hts-men h5{margin:0 0 4px;font-size:12.5px;color:var(--muted)}.hts-men ul{list-style:none;margin:0;padding:0}.hts-men li{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-top:1px solid var(--line);font-size:12.5px}.hts-men li:first-child{border-top:0}'
      + '.hts-men li b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hts-men li b small{color:var(--muted);font-weight:500}.hts-men li span{color:var(--muted);font-size:12px;text-align:right}.hts-men p{margin:0;font-size:12px;color:var(--muted)}'
      + '.hts .lo{color:var(--uic1_13_2, #e5533d)}.hts .am{color:var(--uic3_15_1, #d99a1c)}'
      + '.hts-f{grid-column:1/-1;margin:0;font-size:11px;color:var(--muted)}'
      + '.mtc-htfold{margin-top:6px}.mtc-htfold>summary{cursor:pointer;display:inline-block;padding:5px 12px;border:1px solid var(--line);border-radius:999px;font-size:12.5px;font-weight:700;color:var(--muted);margin-bottom:8px}.mtc-htfold>summary:hover{color:var(--ink)}'
      + '@container (max-width:860px){.hts-r{grid-template-columns:36px minmax(0,1fr) 70px minmax(0,1fr) 36px}}'
      + '@media (max-width:1100px){.hts{grid-template-columns:minmax(0,1fr)}}@media (max-width:640px){.hts-what{grid-template-columns:minmax(0,1fr)}}'
      + '.hts2{display:block;margin:4px 0 6px}'
      + '.hts2 .hts-lead{display:flex;justify-content:space-between;align-items:flex-end;gap:14px;margin:2px 2px 10px}.hts2 .hts-lead h3{margin:0;font-size:24px;line-height:1.25;font-weight:800;color:var(--ink)}.hts2 .hts-lead p{margin:0;font-size:13.5px;color:var(--ink);opacity:.8}.hts2 .hts-lead small{font-size:13px;color:var(--ink);opacity:.75;text-align:right;flex:none;max-width:45%}'
      + '.hts2 .hts-acts{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:12px}'
      + '.hts2 .hts-a{display:flex;flex-direction:column;min-width:0;border:1px solid var(--line);border-top:4px solid var(--uin25, #7a8699);border-radius:12px;padding:13px 16px 14px;background:var(--soft)}.hts2 .hts-a.bad{border-top-color:var(--uic1_13_2, #e5533d)}.hts2 .hts-a.warn{border-top-color:var(--uic3_15_1, #d99a1c)}.hts2 .hts-a.ok{border-top-color:var(--uic5_14_1, #3bb273)}'
      + '.hts2 .hts-a h5{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:14px;font-weight:700;color:var(--ink);opacity:.9}.hts2 .hts-a h5 u{text-decoration:none;flex:none;width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;background:var(--uin25, #7a8699);color:#fff}.hts2 .hts-a.bad h5 u{background:var(--uic1_13_2, #e5533d)}.hts2 .hts-a.warn h5 u{background:var(--uic3_15_1, #d99a1c);color:var(--uin8, #1a1300)}.hts2 .hts-a.ok h5 u{background:var(--uic5_14_1, #3bb273)}'
      + '.hts2 .hts-a h5 em{font-style:normal;margin-left:auto;font-size:13px;font-weight:700;padding:2px 9px;border-radius:999px;background:rgba(var(--uic3_15_1r, 217, 154, 28), .18);color:var(--ink);white-space:nowrap}'
      + '.hts2 .hts-a>b{font-size:20px;line-height:1.3;font-weight:800;color:var(--ink);overflow-wrap:anywhere}.hts2 .hts-a>p{margin:6px 0 0;font-size:14.5px;line-height:1.5;color:var(--ink);opacity:.86}'
      + '.hts2 .hts-af{margin-top:auto;padding-top:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.hts2 .hts-fm{font-size:13px;padding:4px 9px;border-radius:8px;border:1px solid var(--line);background:rgba(var(--uin24r, 127, 127, 127), .1);color:var(--ink)}.hts2 .hts-nx{font-size:13.5px;line-height:1.45;color:var(--ink);opacity:.85}'
      + '.hts2 .hts-did{margin-left:auto;padding:5px 11px;border:0;border-radius:8px;background:var(--acc,var(--uic1_13_2, #e5533d));color:var(--on-acc,#fff);font-size:13px;font-weight:800}.hts2 .hts-did:disabled{background:rgba(var(--uin24r, 127, 127, 127), .25);color:var(--ink);opacity:.8}'
      + '.hts2 .hts-rep{font-size:13.5px;margin-top:10px}.hts2 .hts-rep span{color:var(--ink);opacity:.85}.hts2 .hts-more{margin-top:10px}.hts2 .hts-more summary{font-size:13.5px;color:var(--ink);opacity:.85}.hts2 .htc-t li{font-size:13.5px}.hts2 .htc-t li b{font-size:14px}.hts2 .htc-t li span{color:var(--ink);opacity:.85}.hts2 .htc-fm{font-size:13px}'
      + '.hts2 .hts-row2{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:12px;margin-top:12px}.hts2 .hts-row2>.hts-c{border-radius:12px;padding:13px 16px 14px}.hts2 .hts-row2>.hts-c:only-child,.hts2 .hts-row2>.hts-c:first-child:nth-last-child(2){grid-column:span 1}'
      + '.hts2 h4{margin:0 0 10px;font-size:15px}.hts2 h4 small{font-size:13px;color:var(--ink);opacity:.75}'
      + '.hts2 .hts-r2{display:grid;grid-template-columns:52px minmax(0,1fr) 52px 84px;align-items:center;gap:10px;line-height:30px}.hts2 .hts-r2 b{font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--ink);opacity:.7;text-align:right}.hts2 .hts-r2 span+b{text-align:left}.hts2 .hts-r2 b.up{opacity:1;font-weight:800}.hts2 .hts-r2 em{font-style:normal;font-size:13.5px;color:var(--ink);opacity:.85;white-space:nowrap}'
      + '.hts2 .hts-r2 span{display:block;height:9px;border-radius:5px;background:var(--uin27, #8a96a8);overflow:hidden}.hts2 .hts-r2 span i{display:block;height:100%;background:var(--acc,var(--uic1_13_2, #e5533d))}'
      + '.hts2 .hts-men h5{font-size:13px;color:var(--ink);opacity:.75;margin:0 0 2px}.hts2 .hts-men li{font-size:14.5px;padding:5px 0;border-top:0}.hts2 .hts-men li span{font-size:13.5px;color:var(--ink);opacity:.86}.hts2 .hts-men li span.lo,.hts2 .hts-men li span.am{opacity:1}.hts2 .hts-men p{font-size:13.5px;color:var(--ink);opacity:.85}'
      + '.hts2 .hts-what small{font-size:13px;color:var(--ink);opacity:.85}.hts2 .hts-what b{font-size:18px;white-space:nowrap}.hts2 .hts-what span{font-size:13px;color:var(--ink);opacity:.8}.hts2 .hts-what em{font-size:13.5px}.hts2 .hts-what div{padding:9px 11px;border-left-width:4px;border-radius:9px}'
      + '.hts2 .hts-late.hts-late-x>em{display:block;grid-column:1/-1;font-size:12px;color:var(--muted)}.hts2 .hts-late.hts-late-x>em small{font-weight:600;margin-left:6px}'   // ht-late-2-v1
      + '.hts2 .hts-late{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 8px;font-size:13px}.hts2 .hts-late>em{display:none}.hts2 .hts-late .hts-lg{display:flex;flex-direction:column;justify-content:flex-start;min-width:0;max-width:none;margin:0;padding:5px 8px;border-radius:8px;font-size:13px;font-weight:500;line-height:1.35;color:var(--ink)}.hts2 .hts-late .hts-lg small{font-size:13px;opacity:.75}.hts2 .hts-late .hts-lg b{font-size:14px;white-space:nowrap}'
      + '.hts2 .hts-stk .hts-what span{display:none}.hts2 .hts-stk .hts-what div{padding:6px 10px}.hts2 .hts-stk .hts-what b{font-size:17px}'
      + '.hts2 .hts-nt{margin:8px 0 0;font-size:13px;color:var(--ink);opacity:.75}.hts2 .hts-one{margin:0;font-size:15px;line-height:1.55;color:var(--ink)}'
      + '.hts2 .hts-f{margin:10px 2px 0;font-size:13px;color:var(--ink);opacity:.7}.hts2~.mtc-htfold>summary{font-size:14px;color:var(--ink);padding:7px 14px}'
      // ht-dense-v1 (jacob 12-12, 먹빛 density): 5 sizes (16 · 15.5 · 13 · 12 · 11.5), flat action cards, equal boxes
      + '.hts2 .hts-lead{margin:0 2px 8px;align-items:center}.hts2 .hts-lead h3{font-size:16px;line-height:1.3}.hts2 .hts-lead small{font-size:12px}'
      + '.hts2 .hts-acts{gap:8px}.hts2 .hts-a{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:12px;align-content:start;border-top:1px solid var(--line);border-left:3px solid var(--uin25, #7a8699);border-radius:9px;padding:9px 12px 10px}.hts2 .hts-a.bad{border-left-color:var(--uic1_13_2, #e5533d)}.hts2 .hts-a.warn{border-left-color:var(--uic3_15_1, #d99a1c)}.hts2 .hts-a.ok{border-left-color:var(--uic5_14_1, #3bb273)}'
      + '.hts2 .hts-a h5{grid-row:1/span 3;flex-wrap:wrap;align-content:flex-start;gap:5px;margin:0;padding-top:2px;font-size:12px;white-space:nowrap;max-width:104px}.hts2 .hts-a h5 u{width:18px;height:18px;font-size:11.5px;border-radius:5px}.hts2 .hts-a h5 em{flex-basis:100%;margin:2px 0 0;font-size:11.5px;padding:1px 7px;text-align:center}'
      + '.hts2 .hts-a>b,.hts2 .hts-a>p,.hts2 .hts-a>.hts-af{grid-column:2}.hts2 .hts-a>b{font-size:15.5px;line-height:1.3}.hts2 .hts-a>p{margin:2px 0 0;font-size:12.5px;line-height:1.45}.hts2 .hts-af{padding-top:6px;gap:6px}.hts2 .hts-af .hts-fm{min-width:0;white-space:normal;line-height:1.4}.hts2 .hts-af .hts-did{flex:none}.hts2 .hts-fm,.hts2 .hts-did{font-size:12px;padding:3px 8px}.hts2 .hts-nx{font-size:12px}'
      + '.hts2 .hts-row2{gap:8px;margin-top:8px;align-items:stretch}.hts2 .hts-row2>.hts-c{display:flex;flex-direction:column;border-radius:9px;padding:10px 13px 11px}.hts2 h4{margin:0 0 8px;font-size:13px}.hts2 h4 small{font-size:11.5px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;justify-content:flex-end}'
      + '.hts2 .hts-sw{display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--acc,var(--uic1_13_2, #e5533d))}.hts2 .hts-sw.b{background:var(--uin27, #8a96a8);margin-left:6px}'
      + '.hts2 .hts-r2{grid-template-columns:64px 44px minmax(0,1fr) 44px;gap:8px;line-height:25px}.hts2 .hts-r2 em{font-size:12px;opacity:.8}.hts2 .hts-r2 b{font-size:14px}.hts2 .hts-r2 span{height:7px;border-radius:4px}'
      + '.hts2 .hts-vd{margin:auto 0 0;padding-top:8px;border-top:1px solid var(--line);font-size:12.5px;color:var(--ink)}.hts2 .hts-vd span{opacity:.75}.hts2 .hts-cmp .hts-r2:last-of-type{margin-bottom:8px}'
      + '.hts2 .hts-men{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 14px}.hts2 .hts-men h5{font-size:11.5px;margin:0 0 3px}.hts2 .hts-men li{display:block;padding:5px 0;border-top:1px solid var(--line);font-size:13.5px}.hts2 .hts-men li:first-child{border-top:0}.hts2 .hts-men li b{display:block}.hts2 .hts-men li>span{display:block;text-align:left;font-size:12px;margin-top:1px}.hts2 .hts-men li>span span{display:inline;font-size:inherit}.hts2 .hts-men p{font-size:12px}'
      + '.hts2 .hts-late{display:block;margin:0 0 8px}.hts2 .hts-late.hts-late-x>em{display:block;margin:0 0 3px;font-style:normal;font-size:11.5px;font-weight:700;color:var(--ink);opacity:.85}.hts2 .hts-late-x>em small{font-size:11.5px}.hts2 .hts-late+.hts-late{margin-top:-2px}.hts2 .hts-late .hts-lg i.hts-lw{margin-top:3px;opacity:.9}.hts2 .hts-gear{display:flex;gap:4px}.hts2 .hts-late .hts-lg{min-width:0;flex-direction:column;border:0;border-top:2px solid var(--uin25, #7a8699);border-radius:6px;background:rgba(var(--uin24r, 127, 127, 127), .1);padding:5px 9px;font-size:12px}.hts2 .hts-late .hts-lg small{font-size:11.5px}.hts2 .hts-late .hts-lg b{font-size:13px}.hts2 .hts-late .hts-lg i{font-style:normal;font-size:12px;opacity:.75;line-height:1.35;word-break:keep-all;text-wrap:pretty}.hts2 .hts-late .hts-lg.cha,.hts2 .hts-late .hts-lg.cha2{border-top-color:var(--acc,#f0b43c)}.hts2 .hts-late .hts-lg.pro{border-top-color:var(--uic5_14_1, #3bb273)}.hts2 .hts-late .hts-lg.hold{border-top-color:var(--uin27, #8a96a8)}'
      + '.hts2 .hts-tb tr{background:none!important}.hts2 .hts-tb td{padding:4px 0!important}.hts2 .hts-tb{width:100%;border-collapse:collapse;font-size:12.5px;color:var(--ink)}.hts2 .hts-tb td{padding:4px 0;border-top:1px solid var(--line)}.hts2 .hts-tb tr:first-child td{border-top:0}.hts2 .hts-tb td:first-child{opacity:.75}.hts2 .hts-tb tr.now td:first-child{opacity:1;font-weight:700}.hts2 .hts-tb td+td{text-align:right;font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}'
      + '.hts2 .hts-tb u{text-decoration:none;display:inline-block;width:18px;text-align:left}.hts2 .hts-tb u.w{color:var(--uic5_14_1, #3bb273)}.hts2 .hts-tb u.l{color:var(--uic1_13_2, #e5533d)}.hts2 .hts-tb em{font-style:normal;font-size:12px}.hts2 .hts-tb em.eq{font-weight:600;opacity:.7}.hts2 .hts-tb em.up{color:var(--uic5_14_1, #3bb273)}.hts2 .hts-tb em.dn{color:var(--uic1_13_2, #e5533d)}'
      + '.hts2 .hts-row3{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin-top:8px}.hts2 .hts-row3>.hts-c{border-radius:9px;padding:8px 13px 9px;max-height:160px;overflow:hidden}.hts2 .hts-map h4{margin-bottom:4px}.hts2 .hts-map svg,.hts2 .hts-map canvas,.hts2 .hts-map img{display:block;max-width:100%;max-height:120px;margin:0 auto}@media (max-width:760px){.hts2 .hts-row3{grid-auto-flow:row}}'
      + '.hts2 .hts-tbn{margin:6px 0 0;font-size:11.5px;color:var(--ink);opacity:.7}'
      + 'body.hts-on #v6how,body.hts-on #view-game .gs-mc,body.hts-on #view-game .gm-top,body.hts-on.sbslim #sbBigT{display:none!important}body.hts-on #sbSlim .sbd-wrap:not(.uo)~.sbs-open{display:none}'
      + '@media (min-width:1800px){.hts2{zoom:1.12}}@media (min-width:2200px){.hts2{zoom:1.4}}@media (max-width:1180px){.hts2 .hts-acts,.hts2 .hts-row2{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.hts2 .hts-acts>.hts-a:first-child,.hts2 .hts-row2>.hts-c:first-child{grid-column:1/-1}}@media (max-width:760px){.hts2 .hts-acts,.hts2 .hts-row2{grid-template-columns:minmax(0,1fr)}.hts2 .hts-lead{flex-direction:column;align-items:flex-start}.hts2 .hts-lead small{max-width:none;text-align:left}}';
    document.head.appendChild(s);
  }
  var offN = 0;
  document.addEventListener('click', function (e) {
    var bf = e.target && e.target.closest && e.target.closest('[data-htfix]'); if (bf) { try { var d1 = Y.data ? Y.data() : null, F = SH.fix; if (d1 && F && !bf.disabled) { var o = fixLog(d1); o.L = o.L.filter(function (x) { return x.m !== F.m; }); o.L.push(F); o.L = o.L.slice(-60); Y.saveJson(fixKey(d1), o); bf.textContent = '✓ 적용 기록함'; bf.disabled = true; } } catch (x) { } return; }
    var bo = e.target && e.target.closest && e.target.closest('[data-htcon]'); if (bo) { try { var d0 = Y.data ? Y.data() : null; if (d0) { Y.saveJson(onKey(d0), bo.getAttribute('data-htcon')); Y.saveJson(offKey(d0), ''); offN++; bo.textContent = '연구실 기준으로 다시 봐요'; bo.disabled = true; } } catch (x) { } return; }
    var b = e.target && e.target.closest && e.target.closest('[data-htcoff]'); if (!b) return;
    try { var d = Y.data ? Y.data() : null; if (!d) return; Y.saveJson(offKey(d), b.getAttribute('data-htcoff')); Y.saveJson(onKey(d), ''); offN++; b.textContent = '기준 뺐어요 · 다음에 새로 읽을 때 반영'; b.disabled = true; } catch (x) { }
  });
  // one-ht-pop-v1 (jacob 12-14 22:03 KST "하프타임 팝업하나 경기후 팝업하나"): with the 📊 하프타임 리포트 on (default), the sheet no longer
  // takes over the match screen (app.js skips sheet()); its two lines the report lacks come from brief(): the first tactic tip and
  // what the score as it stands does to the table. Read only, built from the same once-per-match cache.
  function repOn() { try { return localStorage.getItem('yagobi.pop.htpop') !== 'off' && localStorage.getItem('yagobi.ht.auto') !== 'off'; } catch (e) { return true; } }
  function brief(d, m, mh) {
    var out = { tip: null, stake: '' };
    try {
      var id = mid(m), c = C[id], sc = (+m.hs || 0) + ':' + (+m['as'] || 0), ht = false; try { ht = Y.mcHalf(m) === 'ht'; } catch (e) { }
      if (ht && (!c || c.sc !== sc || c.offN !== offN)) { c = C[id] = build(d, m, mh) || { none: 1 }; c.sc = sc; c.offN = offN; }   // Fable ft #7: snap only at half-time
      if (ht && c) rxSnap(d, m, mh, c);
      if (c && !c.none && c.tips && c.tips[0] && c.tips[0].c !== 'ok') out.tip = { h: String(c.tips[0].h || ''), fm: c.tips[0].fm && c.tips[0].fm !== '-' ? String(c.tips[0].fm) : '' };
    } catch (e) { }
    if (Y.ftPlace) return out;   // the report draws 걸린 것 itself from Y.ftPlace (league games only, Fable ft #2)
    try {
      var us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0, T = (d && d.table) || [], cn = function (x) { return Y.cleanName ? Y.cleanName(x) : String(x || ''); }, opp = cn(mh ? m.away : m.home);
      var me = T.filter(function (r) { return r && r.mine; })[0], orow = T.filter(function (r) { return r && cn(r.team) === opp; })[0];
      if (me && orow && T.length >= 6) {
        var pts = function (a, b) { return a > b ? 3 : a === b ? 1 : 0; }, mp = (+me.points || 0) + pts(us, ts), op = (+orow.points || 0) + pts(ts, us), n = 1;
        T.forEach(function (r) { if (!r || r === me) return; var rp = r === orow ? op : (+r.points || 0); if (rp > mp || (rp === mp && (+r.pos || 99) < (+me.pos || 0))) n++; });
        var p0 = +me.pos || n, dv = p0 - n, pre0 = T.every(function (r) { return !r || (!(+r.played) && !(+r.gf) && !(+r.ga)); });
        out.stake = '이대로 끝나면 <b>승점 +' + pts(us, ts) + ' · ' + n + '위</b>' + (pre0 || !dv ? '' : dv > 0 ? ' ▲' + dv : ' ▼' + (-dv));
      }
    } catch (e) { out.stake = ''; }
    return out;
  }
  // learn-v1: the sheet speaks once per half-time, so it registers when 비서 성적표 is in too (or after 3 s without it)
  var set = 0; function ready() { if (set) return; set = 1;
  Y.mods.htcheck = { slot: slot, build: build, sheet: sheet, brief: brief, repOn: repOn, fixBtn: fixBtn, _subPick: subPick };
  Y.htPlan = planOf; try { Y.liveSlot('htc', slot, 'flow'); } catch (e) { }
  }
  Y.loadMod('learn', function () { if (Y.mods.htrx) ready(); else Y.loadMod('htrx', ready, ready); }, ready); setTimeout(ready, 3000);
})();
