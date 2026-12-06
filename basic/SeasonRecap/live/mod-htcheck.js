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
  function fmShape(d) { return shape(d.formation) || ''; }

  function build(d, m, mineHome) {
    var u = function (k) { return st(m, mineHome, k); }, t = function (k) { return st(m, !mineHome, k); };
    var gf = +(mineHome ? m.hs : m['as']) || 0, ga = +(mineHome ? m['as'] : m.hs) || 0;
    var tac = tacOf(d), S = tac && STY[tac.st] ? STY[tac.st] : null, skip = '';
    if (S) { var fs = fmShape(d), ls = shape(tac.form); if (isOff(d, tac)) skip = 'off'; else if (fs && ls && fs !== ls) skip = fs + '|' + ls; if (skip) S = null; }
    var R = [['TotalPossession', '점유율', '%'], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ExpectedGoals', 'xG', 2], ['ChancesCreated', '만든 기회'], ['Corners', '코너킥'], ['TackleCompleted', '태클 성공']]
      .map(function (r) { var a = u(r[0]), b = t(r[0]); return a == null && b == null ? null : { k: r[0], n: r[1], f: r[2], a: a || 0, b: b || 0 }; }).filter(Boolean);
    if (R.length < 3) return null;
    var g = function (k) { for (var i = 0; i < R.length; i++) if (R[i].k === k) return R[i]; return null; };
    var tips = [], poss = g('TotalPossession'), sh = g('TotalShots'), on = g('ShotsOnTarget'), xg = g('ExpectedGoals'), ch = g('ChancesCreated'), tk = g('TackleCompleted');
    var add = function (cls, h, p, fm) { tips.push({ c: cls, h: h, p: p, fm: fm || (Y.fmPath ? String(Y.fmPath(p + ' 바꿔')).replace(/^FM: 전술 › /, '') : '') }); };   // ht-fm-v1: each tip names where FM changes it (FM27 KR names)
    // the style's own promise first
    if (S && poss) {
      if ((S[2] === 'poss' || S[2] === 'press') && poss.a < S[1] - 6) add('bad', S[0] + '인데 점유 ' + Math.round(poss.a) + '%', '공을 못 갖고 있어요. 템포 낮추기 · 짧은 패스를 FM에서 확인해 보세요.' + (poss.a < S[1] - 15 ? ' 연구실 밖에서 만든 전술을 쓰는 중이면 위 \'연구실 기준 빼기\'를 눌러요.' : ''), '팀 지침 › 공 소유 시 › 템포 · 패스 방식');
      else if (S[2] === 'counter' && poss.a > 58) add('warn', '역습형인데 점유 ' + Math.round(poss.a) + '%', '상대가 내려앉아 뒷공간이 없어요. 라인을 조금 올리거나 측면을 넓혀 보세요.', '팀 지침 › 공 소유 시 › 공격 폭 · 공 미소유 시 › 수비 라인');
      else if (S[2] === 'block' && ch && ch.b >= 5) add('bad', '낮은 블록인데 상대 기회 ' + ch.b, '박스 앞이 열려요. ' + ((Y.htDeep && Y.htDeep(d)) || '수비 라인과 압박 기준선을 한 칸 내려 보세요.'), '팀 지침 › 공 미소유 시 › 수비 라인 · 압박 기준선');
    }
    if (xg && sh) {
      if (xg.a + 0.5 <= xg.b) add('bad', 'xG ' + n1(xg.a, 2) + ' : ' + n1(xg.b, 2) + ' 밀려요', '기회의 질에서 지고 있어요. ' + ((Y.htDeep && Y.htDeep(d)) || '수비 라인을 한 칸 내리고 압박 기준선도 한 칸 낮춰서 박스 앞 공간을 먼저 막아요.'), '팀 지침 › 공 미소유 시 › 수비 라인 · 압박 실행');
      else if (sh.a >= 6 && xg.a / Math.max(sh.a, 1) < 0.08) add('warn', '슈팅 ' + sh.a + '개, 슈팅당 xG ' + (xg.a / sh.a).toFixed(2), '먼 거리 슈팅이 많아요. 박스 안으로 더 들어가게 침착하게 · 짧은 패스를 권해요.', '팀 지침 › 공 소유 시 › 중거리 슛 · 침착성');
      else if (gf === 0 && xg.a >= 1.0) add('ok', 'xG ' + n1(xg.a, 2) + '인데 무득점', '기회는 만들고 있어요. 전술은 그대로 두고 마무리만 기다려도 돼요.', '-');
    }
    // ht-shots-v1: shots against count, not only xG ('그대로' at 3 : 11 shots)
    // ht-lose-v1 (블랙번 버밍엄전 HT 0-2: '슈팅 3:6 → 수비 라인 내리기' with our xG 0.69 : 0.35, beside the 비서's '60분 전에 공격 카드'): behind
    // on the score with the better chances, the shots-against line does not ask for a deeper block
    if (sh && ((sh.b >= 2 * sh.a && sh.b - sh.a >= 4) || (on && on.b - on.a >= 3)) && !tips.some(function (x) { return x.c === 'bad'; }) && !(gf < ga && xg && xg.a >= xg.b)) add('bad', '슈팅 ' + sh.a + ' : ' + sh.b + (on ? ' · 유효 ' + on.a + ' : ' + on.b : '') + ' 밀려요', (Y.htXgLead ? Y.htXgLead(xg ? xg.a : null, xg ? xg.b : null) : '') + '슈팅을 너무 많이 줘요. ' + ((Y.htDeep && Y.htDeep(d)) || '수비 라인을 한 칸 내리고 압박 기준선을 낮춰 박스 앞부터 막아요.'), '팀 지침 › 공 미소유 시 › 수비 라인 · 압박 기준선');
    if (on && sh && sh.a >= 5 && on.a <= 1) add('warn', '유효 슈팅 ' + on.a + ' / ' + sh.a, '골문으로 가는 슈팅이 거의 없어요. 먼 거리 슈팅을 줄이고 박스 안 기회를 기다리게 해 보세요.', '팀 지침 › 공 소유 시 › 중거리 슛 (줄이기) · 침착성');
    if (tk && tk.b - tk.a >= 6) add('warn', '태클 성공 ' + tk.a + ' : ' + tk.b, '상대가 더 많이 따내요. 중원 싸움을 한 번 보세요.', '팀 지침 › 공 미소유 시 › 태클 · 압박 실행');
    if (gf > ga && !tips.some(function (x) { return x.c === 'bad'; })) add('ok', gf + '-' + ga + ' 앞서는 중', '지금 흐름 유지. 시간을 쓰려면 후반 중반에 템포를 낮춰도 돼요.', '팀 지침 › 공 소유 시 › 템포 · 시간 보내기');
    // ht-dir-v1 (왓퍼드 HT: '수비 먼저' + '한 단계 공격적' 두 방향): when a defensive fix is already on the list, the losing line says the order
    else if (gf < ga) { var defFirst = tips.some(function (x) { return x.c === 'bad' && /내리|낮춰|막아|지켜|좁히/.test(x.p); }); // ht-strong-v1 (블랙번 노리치 원정 HT 0-1, xG 0.60:0.46, 상대 3위: 공격형 → 극단적 공격형 뒤 후반 xG 0.24:1.79, 0-3): against a much
      // stronger side with level or better chances, the mentality stays and one attacking sub goes on first; a step up only after 70'
      var strong = false; try { var T9 = d.table || [], cn9 = function (x) { return Y.cleanName ? Y.cleanName(x) : String(x || ''); }, op9 = cn9(mineHome ? m.away : m.home), me9 = T9.filter(function (r) { return r.mine; })[0], or9 = T9.filter(function (r) { return cn9(r.team) === op9; })[0];
        strong = !!(me9 && or9 && ((+me9.pos || 0) - (+or9.pos || 0) >= 8 || (+or9.points || 0) - (+me9.points || 0) >= 15)); } catch (e9) { }
      if (!defFirst && strong && xg && xg.a >= xg.b - 0.1) add('bad', gf + '-' + ga + ' 지는 중 · 강팀 상대', '기회는 밀리지 않아요. 마음가짐은 그대로 두고 60분쯤 공격 교체 한 장부터. 70분 넘어도 지고 있으면 그때 한 단계 올려요. 강팀 상대로 일찍 올리면 뒷공간을 내줘요.', '교체 · 사고방식 (70분 뒤)');
      else add('bad', gf + '-' + ga + ' 지는 중', defFirst ? '순서가 중요해요. 후반 첫 15분은 위 수비 정리로 더 안 먹히게 하고, 60분쯤 마음가짐을 한 단계 올리고 공격 교체를 해요.' : '후반에 마음가짐을 한 단계 공격적으로 올리고, 60분 전에 공격 교체를 준비해요.', '사고방식 (한 단계 위로)'); }
    // ht-one-v1: a level game reads the same rule as the 비서's half-time plan (Y.htDraw)
    if (gf === ga && Y.htDraw && !tips.some(function (x) { return x.c === 'bad'; })) { var hd = Y.htDraw(xg ? xg.a : null, xg ? xg.b : null, sh ? { sh: sh.a, osh: sh.b, sot: on ? on.a : null, osot: on ? on.b : null } : null); add(hd[0] === 'even' ? 'warn' : hd[0], hd[1], hd[2]); }
    if (!tips.length) add('ok', '전반 계획대로', '숫자상 크게 밀리는 곳이 없어요. 그대로 가도 돼요.', '-');
    return { S: S, R: R, tips: tips.slice(0, 3), gf: gf, ga: ga, skip: skip, sig: tacSig(tac) };
  }

  function slot(d, m, mineHome) {
    if (!m || !m.live || m.done) return '';
    var half = '', mn = 0; try { half = Y.mcHalf(m); mn = Y.mcMinute(m) || 0; } catch (e) { }
    var id = mid(m), c = C[id];
    var sc = (+m.hs || 0) + ':' + (+m['as'] || 0);   // ht-sc-v1 (브라이튼 노리치전: 45+2' 동점골이 스포일러 대기 중이라 체크가 0-1로 굳음): at half-time a new score rebuilds it
    if (half === 'ht' && (!c || c.sc !== sc || c.offN !== offN)) { try { c = C[id] = build(d, m, mineHome) || { none: 1 }; } catch (e) { c = C[id] = { none: 1 }; } c.sc = sc; c.offN = offN; }
    if (!c || c.none || !(half === 'ht' || (half === '2h' && mn <= 55))) return '';
    var sk = c.skip ? c.skip.split('|') : null, by = c.S ? '<button type="button" class="htc-off" data-htcoff="' + esc(c.sig) + '" title="FM에서 연구실 밖에서 만든 전술을 쓰고 있으면 눌러요. 연구실 전술을 바꾸면 다시 기준이 돼요">연구실 기준 빼기</button>' : '';
    var skipP = sk ? '<p class="htc-sk">' + (sk[0] === 'off' ? '연구실 전술 기준은 뺐어요 · 숫자만 봐요' : 'FM 포메이션 ' + esc(sk[0]) + ' · 연구실 ' + esc(sk[1]) + ' 달라서 스타일 기준은 뺐어요') + '</p>' : '';
    var rows = c.R.map(function (r) { var tot = r.a + r.b, pu = tot > 0 ? r.a / tot * 100 : 50; return '<div class="htc-r"><b class="' + (r.a > r.b ? 'up' : '') + '">' + n1(r.a, r.f) + '</b><em>' + r.n + '</em><span><i style="width:' + pu.toFixed(0) + '%"></i></span><b class="' + (r.b > r.a ? 'up' : '') + '">' + n1(r.b, r.f) + '</b></div>'; }).join('');
    return '<div class="htc"><h4>🧾 하프타임 전술 체크<small>' + (c.S ? esc(c.S[0]) + ' 기준 · ' : '') + '전반 ' + c.gf + '-' + c.ga + by + '</small></h4>' + skipP
      + '<div class="htc-b"><div class="htc-rows">' + rows + '</div><ul class="htc-t">' + c.tips.map(function (x) { return '<li class="' + x.c + '"><b>' + esc(x.h) + '</b><span>' + esc(x.p) + '</span>' + (x.fm && x.fm !== '-' ? '<small class="htc-fm">🧭 FM: 전술 › ' + esc(x.fm) + '</small>' : '') + '</li>'; }).join('') + '</ul></div>'
      + '<p class="htc-f">조언만 해요 · 전술은 FM에서 직접 바꿔요 · 후반 10분까지 보여요</p></div>';
  }

  if (!document.getElementById('htc-css')) {
    var s = document.createElement('style'); s.id = 'htc-css';
    s.textContent = '.htc{border:1px solid var(--line);border-radius:10px;padding:10px 12px;background:var(--soft)}'
      + '.htc h4{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin:0 0 8px;font-size:13.5px}.htc h4 small{font-weight:500;color:var(--muted);font-size:11.5px}'
      + '.htc-b{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:14px;align-items:start}.htc-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 18px}'
      + '.htc-r{display:grid;grid-template-columns:38px 62px minmax(0,1fr) 38px;align-items:center;gap:6px;font-size:12px;line-height:20px}'
      + '.htc-r b{font-variant-numeric:tabular-nums;text-align:center;color:var(--muted);font-weight:600}.htc-r b.up{color:var(--ink)}'
      + '.htc-r span{height:5px;border-radius:3px;background:rgba(127,127,127,.25);overflow:hidden}.htc-r span i{display:block;height:100%;background:var(--acc,#e5533d)}'
      + '.htc-r em{font-style:normal;color:var(--muted);font-size:11.5px;text-align:center;white-space:nowrap}'
      + '.htc-t{list-style:none;margin:0;padding:0;display:grid;gap:6px}.htc-t li{border-left:3px solid #7a8699;padding:4px 8px;border-radius:4px;background:rgba(127,127,127,.08);font-size:12px;line-height:1.4}'
      + '.htc-t li b{display:block;font-size:12.5px}.htc-t li span{color:var(--muted)}.htc-t li.bad{border-color:#e5533d}.htc-t li.warn{border-color:#e0a422}.htc-t li.ok{border-color:#3bb273}'
      + '.htc-off{margin-left:8px;border:1px solid var(--line);background:transparent;color:var(--muted);border-radius:6px;font-size:11px;padding:1px 7px;cursor:pointer}.htc-off:hover{color:var(--ink)}'
      + '.htc-sk{margin:-4px 0 8px;font-size:11.5px;color:var(--muted)}'
      + '.htc-f{margin:8px 0 0;font-size:11px;color:var(--muted)}.htc-fm{display:block;margin-top:3px;font-size:11px;font-weight:700;color:var(--ink);opacity:.8}'
      + '.htc{max-height:min(72vh,520px);overflow:auto;overscroll-behavior:contain}.mtc-slot.w-flow{overflow:visible}'
      + '.htc{container-type:inline-size}@container (max-width:900px){.htc-rows{grid-template-columns:minmax(0,1fr)}}@container (max-width:620px){.htc-b{grid-template-columns:minmax(0,1fr)}}';
    document.head.appendChild(s);
  }
  var offN = 0;
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-htcoff]'); if (!b) return;
    try { var d = Y.data ? Y.data() : null; if (!d) return; Y.saveJson(offKey(d), b.getAttribute('data-htcoff')); offN++; b.textContent = '기준 뺐어요 · 다음 갱신 때 반영'; b.disabled = true; } catch (x) { }
  });
  Y.mods.htcheck = { slot: slot, build: build };
  try { Y.liveSlot('htc', slot, 'flow'); } catch (e) { }
})();
