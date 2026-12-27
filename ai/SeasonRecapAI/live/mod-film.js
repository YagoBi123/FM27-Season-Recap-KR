/* Yagobi next major — 🎬 시즌 필름 = 시즌 리캡의 ▶ 재생 모드 (merge B, jacob 12-04 "합친 시안도 다 좋아").
   No new menu and no new data: up to 9 scenes picked from what 야고비 already keeps, played one after another.
   · 오프닝   시즌 전망 기록의 첫 점 (목표 구간 확률)
   · ◆ 판     판을 바꾼 경기: 목표 확률이 10%p 넘게 움직인 경기 TOP 2 (시즌 전망과 같은 기준)
   · ⭐ 순간   올해의 순간 고르기 (momPick) 위 3장
   · ✚ 위기   가장 길었던 무승 구간 또는 가장 긴 부상 (부상 일지)
   · 시즌 랩  숫자로 (승점 · 득실 · 순위 · 득점왕)
   · 👋 엔딩   작별 한 줄 · 다음 시즌
   Each game scene carries 그날 1면 from 🗞 지난 호 when that paper exists. 경기 중에는 안 켜져요 (app.js checks).
   Images: 📷 each scene through Data Lab's snap (1080×1350), one by one. Writes nothing. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_FM) return;
  var H = window.YG_FM(), IN = window.YG_IN ? window.YG_IN() : null, esc = H.esc, num = H.num;
  var CSS = '.fm-ov{position:fixed;inset:0;z-index:9000;background:rgba(var(--uin5r, 5, 8, 14), .96);display:flex;align-items:center;justify-content:center;padding:18px}.fm-box{width:min(1180px,100%);max-height:100%;overflow:auto;display:grid;gap:10px;padding:18px;box-sizing:border-box}'
    + '.fm-top{display:flex;align-items:center;gap:10px;color:var(--uin38, #e8edf5)}.fm-top h3{margin:0;font-size:18px;flex:1}.fm-top button{font:inherit;font-size:13px;font-weight:750;padding:6px 12px;border-radius:9px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:var(--uin38, #e8edf5);cursor:pointer}'
    + '.fm-stage{position:relative;border-radius:16px;padding:26px 30px;min-height:420px;background:radial-gradient(120% 140% at 0 0,var(--uin11, #2a1f3d) 0,var(--uin9, #141a28) 55%,var(--uin7, #0e131d) 100%);color:var(--uin39, #f2f5fa);border:1px solid rgba(255,255,255,.1);overflow:hidden;container-type:inline-size}'
    + '.fm-k{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:14px;color:var(--uin31, #a9b3c4)}.fm-k b{font-size:12px;font-weight:850;padding:2px 8px;border-radius:6px;background:rgba(var(--uic1_13_2r, 229, 96, 79), .2);color:var(--uic1_15_1, #ff8a78)}'
    + '.fm-t{font-size:clamp(28px,5.2cqi,50px);font-weight:900;line-height:1.15;margin:14px 0 8px;white-space:pre-line;max-width:62%;letter-spacing:-.01em}.fm-s{font-size:16px;color:var(--uin32, #b8c1d0);max-width:62%}'
    + '.fm-sc{display:flex;align-items:center;gap:18px;margin:22px 0 0}.fm-sc .tm{display:grid;place-items:center;width:64px;height:64px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);font-weight:850;font-size:17px}.fm-sc .n{font-size:clamp(44px,8cqi,82px);font-weight:900;font-variant-numeric:tabular-nums;letter-spacing:.02em}.fm-sc .ln{font-size:14px;color:var(--uin31, #a9b3c4);line-height:1.7}'
    + '.fm-big{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0 0}.fm-big div{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:10px 16px;min-width:120px}.fm-big small{display:block;font-size:12px;color:var(--uin31, #a9b3c4)}.fm-big b{font-size:30px;font-weight:900}'
    + '.fm-say{display:flex;gap:12px;align-items:center;margin:22px 0 0;padding:12px 16px;border-radius:12px;background:rgba(var(--uic1_13_2r, 229, 96, 79), .1);border:1px solid rgba(var(--uic1_13_2r, 229, 96, 79), .35);font-size:15px}.fm-say i{width:28px;height:28px;border-radius:50%;flex:none;background:radial-gradient(circle at 35% 35%,var(--uic1_17_1, #ffb199),var(--uic1_13_2, #e5604f))}'
    + '.fm-pp{position:absolute;top:22px;right:24px;width:min(300px,30%);transform:rotate(2deg);background:var(--uin37, #f4e7dc);color:var(--uin10, #2a1d16);border-radius:6px;padding:12px 14px;box-shadow:0 10px 30px rgba(0,0,0,.4)}.fm-pp small{display:flex;justify-content:space-between;font-size:11px;font-weight:800;border-bottom:2px solid var(--uin10, #2a1d16);padding-bottom:4px}.fm-pp small em{font-style:normal;color:var(--uic1_9_2, #a3241a)}.fm-pp b{display:block;font-size:17px;font-weight:900;line-height:1.3;margin:8px 0 6px}.fm-pp span{display:block;font-size:12px;color:var(--uin17, #5a4a40)}'
    + '@container (max-width:860px){.fm-t,.fm-s{max-width:none}.fm-pp{position:static;width:auto;transform:none;margin:14px 0 0}}'
    + '.fm-ctl{display:flex;align-items:center;gap:12px;color:var(--uin38, #e8edf5)}.fm-ctl .pl{width:44px;height:44px;border-radius:50%;border:0;background:var(--uic1_13_2, #e5604f);display:grid;place-items:center;cursor:pointer;flex:none}.fm-ctl small{font-variant-numeric:tabular-nums;font-size:13px;color:var(--uin31, #a9b3c4);white-space:nowrap}.fm-bar{flex:1;height:6px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.fm-bar i{display:block;height:100%;background:var(--uic1_13_2, #e5604f);width:0}'
    + '.fm-ctl button.g{font:inherit;font-size:12.5px;font-weight:750;padding:6px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:var(--uin38, #e8edf5);cursor:pointer}'
    + '.fm-th{display:grid;grid-template-columns:repeat(auto-fit,minmax(112px,1fr));gap:7px}.fm-th button{text-align:left;font:inherit;padding:7px 9px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:var(--uin38, #e8edf5);cursor:pointer;min-width:0}.fm-th button.on{border-color:var(--uic1_13_2, #e5604f);background:rgba(var(--uic1_13_2r, 229, 96, 79), .14)}.fm-th em{display:inline-block;font-style:normal;font-size:11px;font-weight:800;padding:1px 6px;border-radius:5px;background:rgba(255,255,255,.1);color:var(--uin35, #cfd6e2)}.fm-th b{display:block;font-size:13px;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fm-th small{display:block;font-size:11.5px;color:var(--uin31, #a9b3c4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fm-why{font-size:12px;color:var(--uin27, #8b95a5)}';
  function css() { if (document.getElementById('fm-css')) return; var s = document.createElement('style'); s.id = 'fm-css'; s.textContent = CSS; document.head.appendChild(s); }
  var SEC = 7, P = { i: 0, t: 0, run: true, tm: 0, S: [] };
  function ini(n) { var w = String(n || '?').replace(/[^A-Za-z가-힣 ]/g, ' ').trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : String(w[0] || '?').slice(0, 2)).toUpperCase(); }
  function ln(n) { try { return H.lastName(n); } catch (e) { return n; } }
  function zoneTxt(z) { try { return IN.zoneLabel(z); } catch (e) { return z; } }

  // ═════ the scenes ═════
  function recOf(d, date, opp) { var L = []; try { L = H.mcStore(d).list || []; } catch (e) { } return L.filter(function (r) { return r && r.date === date && (!opp || r.home === opp || r.away === opp); })[0] || null; }
  function paperOf(d, date) { var A = H.loadJson(H.careerKey(d, 'paperarc'), null), L = A && A.list || []; return L.filter(function (x) { return x.date && x.date <= date && Date.parse(date) - Date.parse(x.date) <= 3 * 864e5; }).pop() || null; }
  function game(d, date, opp, base) {
    var r = recOf(d, date, opp), o = base; o.date = date; o.opp = opp; o.paper = paperOf(d, date);
    if (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, a = mh ? r.hStats : r.aStats, b = mh ? r.aStats : r.hStats;
      o.us = +(mh ? r.hs : r['as']); o.th = +(mh ? r['as'] : r.hs); o.mh = mh; o.comp = r.comp || '';
      o.gl = (r.ev || []).filter(function (e) { return e.k === 'goal' && e.home === mh && e.who; }).sort(function (x, y) { return x.t - y.t; }).map(function (e) { return ln(e.who) + ' ' + e.t + "'"; });
      o.xg = a && b && a.ExpectedGoals != null ? num(a.ExpectedGoals, 2) + ' : ' + num(b.ExpectedGoals, 2) : null; o.poss = a && a.TotalPossession != null ? Math.round(+a.TotalPossession) : null; }
    return o;
  }
  function scenes(d) {
    var S = [], sea = d.season || '', used = {}, log = (H.loadJson(H.matchLogKey(d), []) || []).filter(function (m) { return (!m.club || m.club === d.club) && (!m.season || m.season === sea); });
    var h = []; try { h = IN ? IN.oddsHistory(d) : []; } catch (e) { h = []; }
    // 오프닝
    var z = null; if (h.length) { var last = h[h.length - 1], best = -1; Object.keys(last.z || {}).forEach(function (k) { var p = last.z[k] || 0, v = Math.min(p, 1 - p); if (p > 0.001 && v > best) { best = v; z = k; } }); }
    var o0 = d.leagueObjective && (d.leagueObjective.text || d.leagueObjective.name || d.leagueObjective) || '';
    S.push({ tag: '시즌 전망', nm: '오프닝', why: '시즌 전망 기록의 첫 점', title: esc(sea) + '\n시즌의 시작', sub: (typeof o0 === 'string' && o0 ? '보드 목표 ' + o0 + ' · ' : '') + (z && h[0] ? '개막 무렵 ' + zoneTxt(z) + ' 확률 ' + Math.round((h[0].z[z] || 0) * 100) + '%' : (d.division || '')), big: h[0] && z ? [['개막 무렵 ' + zoneTxt(z), Math.round((h[0].z[z] || 0) * 100) + '%'], ['지금', Math.round((h[h.length - 1].z[z] || 0) * 100) + '%']] : null, say: '어떤 시즌이었는지, 처음부터 다시 볼게요.' });
    // ◆ 판을 바꾼 경기
    if (z && h.length > 1) {
      var sw = []; for (var i = 1; i < h.length; i++) { var dv = ((h[i].z && h[i].z[z]) || 0) - ((h[i - 1].z && h[i - 1].z[z]) || 0); if (Math.abs(dv) < 0.1) continue; var g = log.filter(function (m) { return m.date > String(h[i - 1].date || '') && m.date <= String(h[i].date || ''); }).pop(); if (g) sw.push({ dv: dv, g: g }); }
      sw.sort(function (a, b) { return Math.abs(b.dv) - Math.abs(a.dv); }).slice(0, 2).forEach(function (w) { var g = w.g, up = w.dv > 0; used[g.date] = 1;
        S.push(game(d, g.date, g.opp, { us: +g.gf, th: +g.ga, mh: !!g.home, comp: g.comp || '', tag: '◆ 판', nm: H.md(g.date), why: zoneTxt(z) + ' 확률 ' + (up ? '+' : '') + Math.round(w.dv * 100) + '%p', title: (up ? '판을 바꾼 ' : '흔들린 ') + (g.home ? '홈' : '원정') + '\nvs ' + esc(g.opp), sub: '이 경기 뒤 ' + zoneTxt(z) + ' 확률 ' + (up ? '+' : '') + Math.round(w.dv * 100) + '%p', say: up ? '여기서 시즌의 방향이 바뀌었어요.' : '이 경기 뒤로 계산이 복잡해졌어요.' })); });
    }
    // ⭐ 올해의 순간
    var M = []; try { M = H.momPick(d, {}); } catch (e) { M = []; }
    M.filter(function (m) { return !used[m.date]; }).slice(0, 3).forEach(function (m) { used[m.date] = 1; var K = H.MOM_K[m.k] || ['⭐', '순간'];
      S.push(game(d, m.date, m.opp, { tag: K[0] + ' 순간', nm: K[1], why: '올해의 순간 · ' + K[1], title: esc(m.title), sub: esc(m.sub || ''), say: m.k === 'comeback' ? '포기하지 않은 경기였어요.' : m.k === 'goal' ? '마지막 순간에 터졌어요.' : m.k === 'giant' ? '아무도 예상 못 한 결과였어요.' : m.k === 'trophy' ? '이 순간을 위해 달려왔어요.' : '오래 기억될 경기예요.' })); });
    // ✚ 위기: the longest run without a win (3+), else the longest injury
    var run = [], cur = []; log.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); }).forEach(function (m) { if (m.res === 'W' || m.gf > m.ga) { if (cur.length > run.length) run = cur; cur = []; } else cur.push(m); }); if (cur.length > run.length) run = cur;
    var inj = (H.loadJson(H.careerKey(d, 'injlog'), null) || {}).list || [], big = inj.filter(function (x) { return !x.season || x.season === sea; }).sort(function (a, b) { return (b.days0 || 0) - (a.days0 || 0); })[0];
    if (run.length >= 3) S.push({ tag: '✚ 위기', nm: H.md(run[0].date) + '~' + H.md(run[run.length - 1].date), why: '가장 길었던 무승 구간', title: run.length + '경기\n승리 없는 시간', sub: run.map(function (m) { return (m.gf > m.ga ? '승' : m.gf === m.ga ? '무' : '패') + ' ' + m.gf + '-' + m.ga; }).slice(0, 6).join(' · '), big: [['무승', run.length + '경기'], ['그동안 실점', run.reduce(function (t, m) { return t + (+m.ga || 0); }, 0) + '골']], say: '버티는 시간도 시즌의 일부였어요.' });
    else if (big) S.push({ tag: '✚ 위기', nm: '부상', why: '부상 일지 · 가장 긴 부상', title: esc(ln(big.p)) + '\n' + esc(big.what || '부상'), sub: H.md(big.start) + (big.end ? ' ~ ' + H.md(big.end) : ' ~ 지금') + ' · 예상 ' + (big.days0 || '?') + '일', say: '빈자리를 다 같이 메웠어요.' });
    // 시즌 랩
    var st = d.status || {}, me = (d.table || []).filter(function (t) { return t.mine; })[0] || {}, gf = log.reduce(function (t, m) { return t + (+m.gf || 0); }, 0), ga = log.reduce(function (t, m) { return t + (+m.ga || 0); }, 0);
    var top = (d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0];
    S.push({ tag: '시즌 랩', nm: '숫자로', why: '시즌 결산의 숫자', title: '숫자로 본\n' + esc(sea), sub: (me.pos ? me.pos + '위 · ' : '') + (st.played || log.length) + '경기', big: [['승점', String(me.points != null ? me.points : '–')], ['득점', String(me.gf != null ? me.gf : gf)], ['실점', String(me.ga != null ? me.ga : ga)], ['득점 1위', top && top.goals ? esc(ln(top.name)) + ' ' + top.goals : '–']], say: d.seasonComplete ? '이렇게 한 시즌이 끝났어요.' : '아직 시즌은 진행 중이에요. 지금까지의 숫자예요.' });
    // 👋 엔딩
    var dep = ((d.market && d.market.departures) || []).filter(function (t) { return t && t.player; }).slice(-1)[0];
    S.push({ tag: '👋 작별', nm: '엔딩', why: '작별 · 다음 시즌 한 줄', title: dep ? esc(ln(dep.player)) + ',\n고마웠어요' : d.seasonComplete ? '다음 시즌에\n또 만나요' : '이야기는\n계속돼요', sub: dep ? esc(dep.club ? window.YG.ro(dep.club) : '') + ' · ' + H.md(dep.date) : esc(d.club || ''), say: d.seasonComplete ? '다음 시즌 목표는 비서가 정리해 둘게요.' : '남은 경기도 같이 볼게요.' });
    return S.slice(0, 9);
  }

  // ═════ render ═════
  function scene(d, s, i, n) {
    var h = '<div class="fm-k"><b>장면 ' + (i + 1) + ' / ' + n + '</b>' + (s.date ? esc(H.ymd(s.date)) + ' · ' : '') + (s.comp ? esc(s.comp) + ' · ' : '') + (s.mh != null ? (s.mh ? '홈' : '원정') + ' · ' : '') + '<span>' + esc(s.why) + '</span></div>'
      + '<div class="fm-t">' + s.title + '</div><div class="fm-s">' + s.sub + '</div>';
    if (s.us != null && !isNaN(s.us)) h += '<div class="fm-sc"><span class="tm">' + esc(ini(s.mh ? d.club : s.opp)) + '</span><span class="n">' + (s.mh ? s.us + ' – ' + s.th : s.th + ' – ' + s.us) + '</span><span class="tm">' + esc(ini(s.mh ? s.opp : d.club)) + '</span><span class="ln">' + (s.gl && s.gl.length ? esc(s.gl.join(' · ')) + '<br>' : '') + [s.poss != null ? '점유 ' + s.poss + '%' : '', s.xg ? 'xG ' + s.xg : ''].filter(Boolean).join(' · ') + '</span></div>';
    if (s.big) h += '<div class="fm-big">' + s.big.map(function (b) { return '<div><small>' + esc(b[0]) + '</small><b>' + b[1] + '</b></div>'; }).join('') + '</div>';
    if (s.say) h += '<div class="fm-say"><i></i><span>' + esc(s.say) + '</span></div>';
    if (s.paper) h += '<div class="fm-pp"><small>' + esc(s.paper.name || '야고비 스포츠') + ' · ' + esc(H.md(s.paper.date)) + '<em>그날 1면</em></small><b>' + esc(s.paper.hl || '') + '</b><span>' + esc(s.paper.sub || '') + '</span></div>';
    return h;
  }
  function show(i) {
    var ov = document.querySelector('.fm-ov'), d = H.state.data; if (!ov || !d) return; var n = P.S.length; P.i = (i + n) % n; P.t = 0;
    ov.querySelector('.fm-stage').innerHTML = scene(d, P.S[P.i], P.i, n);
    [].forEach.call(ov.querySelectorAll('.fm-th button'), function (b, k) { b.classList.toggle('on', k === P.i); });
    tickBar();
  }
  function tickBar() { var ov = document.querySelector('.fm-ov'); if (!ov) return; var n = P.S.length, tot = n * SEC, at = P.i * SEC + Math.min(SEC, P.t), f = function (x) { x = Math.round(x); return Math.floor(x / 60) + ':' + ('0' + x % 60).slice(-2); };
    ov.querySelector('.fm-bar i').style.width = (at / tot * 100).toFixed(1) + '%'; ov.querySelector('.fm-ctl small').textContent = f(at) + ' / ' + f(tot); ov.querySelector('.fm-ctl .pl').innerHTML = '<svg viewBox="0 0 10 10" width="14" height="14" fill="#fff" aria-hidden="true">' + (P.run ? '<rect x="1.5" y="1" width="2.6" height="8" rx=".5"/><rect x="5.9" y="1" width="2.6" height="8" rx=".5"/>' : '<path d="M2.5 1l6.5 4-6.5 4z"/>') + '</svg>'; ov.querySelector('.fm-ctl .pl').setAttribute('aria-label', P.run ? '멈춤' : '재생'); }
  function loop() { clearInterval(P.tm); P.tm = setInterval(function () { if (!document.querySelector('.fm-ov')) return clearInterval(P.tm); if (!P.run || document.hidden) return; P.t += 0.5; if (P.t >= SEC) { if (P.i >= P.S.length - 1) { P.run = false; P.t = SEC; tickBar(); return; } show(P.i + 1); } else tickBar(); }, 500); }
  function close() { clearInterval(P.tm); var ov = document.querySelector('.fm-ov'); if (ov) ov.remove(); document.removeEventListener('keydown', key); }
  function key(e) { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(P.i + 1); else if (e.key === 'ArrowLeft') show(P.i - 1); else if (e.key === ' ') { e.preventDefault(); P.run = !P.run; tickBar(); } }
  function saveAll() {
    var d = H.state.data, k = 0, was = P.run; P.run = false;
    H.loadMod('labx', function () { var X = Y.mods.labx; if (!X || !X.snap) return; (function next() { if (k >= P.S.length) { P.run = was; return; } show(k); var st = document.querySelector('.fm-stage'); if (st) X.snap(st); k++; setTimeout(next, 1400); })(); });
  }
  function open(d) {
    css(); close(); P.S = scenes(d); P.i = 0; P.t = 0; P.run = true;
    var ov = document.createElement('div'); ov.className = 'fm-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '시즌 필름');
    ov.innerHTML = '<div class="fm-box"><div class="fm-top"><h3>🎬 ' + esc(d.season || '') + ' 시즌 필름 · ' + P.S.length + '장면</h3><button type="button" data-fmsave="1">🖼 이미지 ' + P.S.length + '장 저장</button><button type="button" data-fmx="1" aria-label="닫기">✕ 닫기</button></div>'
      + '<div class="fm-stage"></div><div class="fm-ctl"><button type="button" class="pl" data-fmpl="1"></button><small></small><div class="fm-bar"><i></i></div><button type="button" class="g" data-fmstep="-1">◀ 이전</button><button type="button" class="g" data-fmstep="1">다음 장면 ▶</button></div>'
      + '<div class="fm-th">' + P.S.map(function (s, i) { return '<button type="button" data-fmgo="' + i + '"><em>' + esc(s.tag) + '</em><b>' + esc(s.nm) + '</b><small>' + esc(String(s.title).replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, ' ').replace(/\n/g, ' ')) + '</small></button>'; }).join('') + '</div>'
      + '<p class="fm-why">장면은 시즌 전망 · 올해의 순간 · 부상 일지 · 지난 경기 기록에서 골라요. FM 경기 영상이 아니라 기록으로 만든 장면이에요. ←/→ 넘기기 · 스페이스 멈춤 · Esc 닫기</p></div>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function (e) { var b; if (e.target === ov || e.target.closest('[data-fmx]')) return close(); if ((b = e.target.closest('[data-fmgo]'))) return show(+b.getAttribute('data-fmgo')); if ((b = e.target.closest('[data-fmstep]'))) return show(P.i + (+b.getAttribute('data-fmstep'))); if (e.target.closest('[data-fmpl]')) { if (!P.run && P.i >= P.S.length - 1 && P.t >= SEC) show(0); P.run = !P.run; return tickBar(); } if (e.target.closest('[data-fmsave]')) return saveAll(); });
    document.addEventListener('keydown', key);
    show(0); loop();
  }
  Y.mods.film = { open: open, scenes: scenes };
})();
