/* 야고비 6 · 감독 도구 묶음 (kit-v1, 2026-12-05 "쓸모 아이디어")
 * Loaded at idle, never during a live match. Reads only what 야고비 already has (FM's visible data + 야고비's own match records).
 *  ① 출전 가능 경보: 경기 전 점검표(mod-sched)에 두 줄을 더한다: 지난 경기 퇴장 → 출장정지 가능 · 임대 원소속팀 상대 (부상 · 경고 누적은 점검표가 이미 보여 줌)
 *  ② 영입하면 얼마 남나 (영입 › 이적시장 맨 위): 주급 계산기 + 주급 여유 · 계약 끝나는 선수 주급 · 순지출 한 줄 (작전실 숫자는 되풀이하지 않음)
 *  ③ 기록 내보내기 (기록 › 팀 기록 맨 아래): 경기 · 선수 · 이적 기록을 엑셀(CSV)로 저장하거나 표로 복사
 *  ④ 제의 비교 (받은 편지함 안, mod-inbox 가 dealBox 를 부름): 팔면 생기는 구멍 · 같은 선수에게 온 제의 나란히
 *  ⑤ Esc = 맨 위 창 닫기 (창마다 따로 처리하지 않은 곳만)
 *  ⑥ 보기 편하게 (설정 › 화면): 색약용 색 · 움직임 줄이기
 * Nothing here writes to FM. Storage: localStorage yagobi.a11y.cb / yagobi.a11y.rm / yagobi.kit.fin (fold state).
 */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || window.__yKit)return;window.__yKit = true;
var esc = Y.esc || function(s){return String(s == null ? '':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
var D = null;
function $(id){return document.getElementById(id);}
function live(){try{return !!(Y.matchOn && Y.matchOn());}catch(e){return false;}}
function ls(k,v){try{if(v === undefined)return localStorage.getItem(k);if(v === null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}return null;}
function dnum(s){var t = Date.parse(String(s || '').slice(0,10));return isNaN(t)? null : Math.round(t / 864e5); }
  function last(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || n; }
  // kit-won-v1: amounts follow the game's money (원 on a Korean game), like the war room above it.
  function rate() { try { return Y.moneyRate ? Y.moneyRate() || 0 : 0; } catch (e) { return 0; } }
  function money(v) { if (v == null || isNaN(v)) return '–'; if (Y.moneyRawD) try { return Y.moneyRawD(v); } catch (e) { } var a = Math.abs(v), s = v < 0 ? '−' : ''; return s + '£' + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'K' : Math.round(a)); }
  function posGroup(p) {
    p = String(p || '').toUpperCase();
    if (/GK|골키퍼/.test(p)) return 'GK';
    if (/ST|FW|CF|스트라이커|공격수/.test(p)) return 'ST';
    if (/AM|W[LR]?\b|윙|M \(?[RL]/.test(p)) return 'AM';
    if (/DM|CM|M\b|M \(C|미드/.test(p)) return 'CM';
    if (/WB|[RL]B|D \(?[RL]|풀백|윙백/.test(p)) return 'FB';
    if (/CB|D\b|D \(C|수비/.test(p)) return 'CB';
    return p.slice(0, 2);
  }
  var GN = { GK: '골키퍼', CB: '센터백', FB: '풀백', CM: '중앙 미드', AM: '측면·공격형', ST: '스트라이커' };
  function css() {
    if ($('ykit-css')) return;
    var s = document.createElement('style'); s.id = 'ykit-css';
    s.textContent = [
      '.yk-card{background:var(--panel);border:1px solid var(--line);border-radius:var(--r,10px);padding:12px 14px;margin:0 0 14px}',
      '.yk-h{display:flex;align-items:center;gap:8px;margin:0 0 8px;font-size:13.5px;font-weight:800}.yk-h small{color:var(--muted);font-weight:600;font-size:12px}.yk-h .yk-r{margin-left:auto;display:flex;gap:6px;align-items:center}',
      '.yk-tag{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:4px;border:1px solid var(--line);font-size:11.5px;font-weight:800;color:var(--muted);white-space:nowrap}',
      '.yk-t-r{color:var(--uic1_15_1, #ff8a8d);border-color:rgba(var(--uic1_13_2r, 229, 72, 77), .45)}.yk-t-a{color:var(--uic3_16_1, #f5b740);border-color:rgba(var(--uic3_16_1r, 245, 183, 64), .45)}.yk-t-b{color:var(--uic9_15_1, #8fb8f0);border-color:rgba(var(--uic9_14_1r, 91, 156, 245), .45)}.yk-t-g{color:var(--uic5_16_1, #5fd39a);border-color:rgba(var(--uic5_16_2r, 61, 214, 140), .4)}',
      '.yk-av{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 16px}.yk-col>p{margin:0 0 2px;font-size:11.5px;font-weight:800}',
      '.yk-it{display:flex;gap:8px;align-items:baseline;padding:5px 0;border-bottom:1px solid var(--line);font-size:12.5px;min-width:0}.yk-it:last-child{border:0}.yk-it b{white-space:nowrap}.yk-it span{color:var(--muted);min-width:0}',
      '.yk-ok{font-size:12.5px;color:var(--muted)}.yk-ok b{color:var(--ink)}',
      '.yk-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:10px}.yk-kpi{border:1px solid var(--line);border-radius:6px;padding:8px 10px;background:var(--soft)}',
      '.yk-kpi small{display:block;color:var(--muted);font-size:11.5px}.yk-kpi b{font-size:19px;font-variant-numeric:tabular-nums}.yk-kpi em{font-style:normal;font-size:11.5px;color:var(--muted);margin-left:5px}',
      '.yk-bar{height:8px;border-radius:4px;background:var(--soft);overflow:hidden;border:1px solid var(--line)}.yk-bar i{display:block;height:100%}',
      '.yk-g2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:14px}.yk-calc label{display:flex;align-items:center;gap:8px;font-size:12.5px;margin:0 0 6px}',
      '.yk-calc input,.yk-calc select{height:28px;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:var(--ink);padding:0 8px;font-size:12.5px;min-width:0}.yk-calc input{width:110px}.yk-calc select{flex:1;max-width:260px}',
      '.yk-res{font-size:13px}.yk-res b{font-size:15px}.yk-row{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:center}.yk-row label{margin:0}',
      '.yk-sub{color:var(--muted);font-size:11.5px;margin-top:6px}',
      '.yk-fold{background:none;border:1px solid var(--line);border-radius:6px;color:var(--muted);font-size:11.5px;font-weight:700;height:24px;padding:0 9px;cursor:pointer}',
      '.yk-ex{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.yk-ex button{height:30px;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12.5px;font-weight:700;padding:0 12px;cursor:pointer}.yk-ex button.p{background:rgb(var(--acc-rgb,229 72 77));border-color:transparent;color:#fff}',
      '.yk-deal{margin:10px 0;border:1px solid var(--line);border-radius:8px;padding:10px 12px;background:var(--soft)}.yk-deal table{width:100%;border-collapse:collapse;font-size:12.5px;margin-top:6px}.yk-deal td,.yk-deal th{padding:4px 6px;border-bottom:1px solid var(--line);text-align:left}.yk-deal th{color:var(--muted);font-size:11.5px}',
      '@container (max-width: 760px){.yk-av{grid-template-columns:1fr}.yk-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.yk-g2{grid-template-columns:1fr}}',
      '#yk-offer{margin-bottom:12px}.yk-offs{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}.yk-off{display:inline-flex;align-items:center;gap:4px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft,transparent);color:var(--ink);font:inherit;font-size:12.5px;cursor:pointer}.yk-off small{color:var(--muted);font-size:11px}.yk-off i{font-style:normal;color:var(--acc);font-weight:700;margin-left:4px}.yk-off:hover{border-color:var(--acc)}',
      '#yk-fin,#yk-exp{container-type:inline-size}#yk-exp{margin-top:14px}.yk-ex button[disabled]{opacity:.45;cursor:default}',
      // ⑥ 보기 편하게
      'html[data-theme="light"] .yk-t-r{color:var(--uic1_10_2, #b42318);border-color:rgba(var(--uic1_10_2r, 180, 35, 24), .4)}html[data-theme="light"] .yk-t-a{color:var(--uic2_10_1, #8a5a00);border-color:rgba(var(--uic2_10_1r, 138, 90, 0), .4)}html[data-theme="light"] .yk-t-b{color:var(--uic9_10_2, #1d4ed8);border-color:rgba(var(--uic9_10_2r, 29, 78, 216), .35)}html[data-theme="light"] .yk-t-g{color:var(--uic5_11_1, #15803d);border-color:rgba(var(--uic5_11_1r, 21, 128, 61), .35)}',
      'body.yk-cb{--win:var(--uic8_12_1, #2f7fd8);--ok:var(--uic8_13_1, #3b8ee8);--good:var(--uic8_13_1, #3b8ee8);--loss:var(--uic2_14_1, #e8833a);--bad:var(--uic2_14_1, #e8833a)}',
      '/* results that use fixed greens/reds */body.yk-cb :is(.tg-form b,.sf-ms i,.rc-mo i,.rc-wdl *,.ys-dots i,.fmt .fm *,.yq-dot,.yq-f,.yq-r,.ys-res,.tl-f).W,body.yk-cb :is(.rr-f,.ts-wdl,.sf-wdl,.hx-odds,.md-fif) .w{background:#3b8ee8!important}body.yk-cb :is(.tg-form b,.sf-ms i,.rc-mo i,.rc-wdl *,.ys-dots i,.fmt .fm *,.yq-dot,.yq-f,.yq-r,.ys-res,.tl-f).L,body.yk-cb :is(.rr-f,.ts-wdl,.sf-wdl,.hx-odds,.md-fif) .l{background:#e8833a!important}',
      'body.yk-cb .yk-t-r{color:var(--uic2_15_1, #f0a060);border-color:rgba(var(--uic2_14_1r, 232, 131, 58), .5)}body.yk-cb .yk-t-g{color:var(--uic8_15_1, #7fb2f0);border-color:rgba(var(--uic8_13_1r, 59, 142, 232), .5)}',
      'body.yk-rm *,body.yk-rm *::before,body.yk-rm *::after{animation-duration:.001s!important;animation-iteration-count:1!important;transition-duration:.001s!important;scroll-behavior:auto!important}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // ── ① 출전 가능 경보 → 경기 전 점검표에 더하는 줄 ─────────────────
  function recs(d) { try { var s = (Y.mcStore ? Y.mcStore(d) : Y.loadJson(Y.careerKey(d, 'matches'), {})) || {}; return Array.isArray(s.list) ? s.list : []; } catch (e) { return []; } }
  function ours(r, ev, d) { return !!ev.home === (r.mineHome != null ? !!r.mineHome : r.home === d.club); }
  function checkExtra(d, sq, nk) {
    nk = nk || function (n) { return n; }; var out = [], nx = (d.next || [])[0]; if (!nx) return out;
    var by = {}; (sq || d.squad || []).forEach(function (p) { by[nk(p.name)] = p; });
    var r = recs(d)[0];
    if (r && dnum(r.date) != null && dnum(d.gameDate) - dnum(r.date) <= 21) (r.ev || []).forEach(function (e) { var p = e.k === 'red' && ours(r, e, d) && by[nk(e.who)]; if (p) out.push({ lv: 'r', p: p, t: '지난 경기 퇴장 · 출장정지일 수 있어요', v: '<b class="bd">🟥 FM에서 확인</b>', sc: 95 }); });
    ((d.market && d.market.arrivals) || []).forEach(function (a) { var p = a.loan && a.club && nx.opp && (a.club === nx.opp || String(nx.opp).indexOf(a.club) >= 0) && by[nk(a.player)]; if (p) out.push({ lv: 'y', p: p, t: '원소속팀(' + a.club + ') 상대 · 임대 계약상 못 뛸 수 있어요', v: '<b class="yc">🔁 임대</b>', sc: 60 }); });
    return out;
  }

  // ── ② 재정 건강 검진 ─────────────────────────────────────────────
  var FIN = { buy: '', sell: '' };
  function finHtml(d) {
    var m = d.market, cfOn = !!(d.finance && d.finance.bal != null), CF = cfOn && Y.mods.coffer;   // coffer-v1: 💷 구단 금고 (mod-coffer, lazy) in the same card
    if (cfOn && !CF && Y.loadMod) Y.loadMod('coffer', function () { try { finPaint(); } catch (e) { } });
    if (!m && !CF) return '';
    m = m || {};
    var open = ls('yagobi.kit.fin') !== '0';
    var w = +m.wagesRaw || 0, wb = +m.budgetRaw || 0, left = m.wageLeftRaw != null ? +m.wageLeftRaw : (wb ? wb - w : null);
    
    var pct = wb ? Math.min(100, Math.round(w / wb * 100)) : null;
    var sq = (d.squad || []).filter(function (p) { return +p.wage > 0; });
    var end = String(d.season || '').match(/\d{4}\/(\d{2,4})/), endY = end ? (end[1].length === 2 ? '20' + end[1] : end[1]) : null;
    var exp = endY ? sq.filter(function (p) { return String(p.contract || '').slice(0, 4) === endY; }) : [], expW = exp.reduce(function (a, p) { return a + (+p.wage || 0); }, 0);
    var head = '<div class="yk-h">' + (CF ? '💷 구단 금고 <small>잔고 · 달마다 늘고 준 돈 · 주급 부담 · 영입 장바구니 — FM 재정 숫자로 계산</small>' : '🛒 영입하면 얼마 남나 <small>영입 장바구니 · FM 재정 숫자로 계산</small>') + '<span class="yk-r"><button type="button" class="yk-fold" data-ykfin="1">' + (open ? '접기' : '펼치기') + '</button></span></div>';
    var facts = [left != null && !(Y.mods && Y.mods.warroom) ? '주급 여유 <b>' + money(left) + '/주</b>' + (pct != null ? ' (예산의 ' + pct + '% 사용)' : '') : '', exp.length ? endY + '년 여름 계약 끝나는 <b>' + exp.length + '명</b>의 주급 <b>' + money(expW) + '/주</b>가 비어요' : '', m.net ? '이번 시즌 이적 수지 <b>' + esc(Y.tfNet ? Y.tfNet(d, m.netRaw).v : m.net) + '</b>' + (m.paid || m.received ? ' (씀 ' + esc(m.paid || '0') + ' · 받음 ' + esc(m.received || '0') + ')' : '') : ''].filter(Boolean);
    var line = facts.length ? '<p class="yk-ok" style="margin:0">' + facts.join(' · ') + '</p>' : '';
    if (!open) return '<div class="yk-card" id="yk-fin">' + head + (CF ? '<p class="yk-ok" style="margin:0 0 4px">' + CF.line(d) + '</p>' : '') + line + '</div>';
    var cfh = CF ? CF.html(d) : '';
    var opts = '<option value="">팔 선수 없음</option>' + sq.slice().sort(function (a, b) { return b.wage - a.wage; }).map(function (p) { return '<option value="' + esc(p.name) + '"' + (FIN.sell === p.name ? ' selected' : '') + '>' + esc(p.name + ' · ' + (p.pos || '') + ' · ' + money(+p.wage) + '/주') + '</option>'; }).join('');
    var cart = Y.modPiece('xai', 'cart', [d]);
    var calc = '<div class="yk-calc yk-row"><label>직접 입력 · 데려올 선수 주급 ' + (rate() ? '원' : '£') + '<input type="number" min="0" step="' + (rate() ? 1000000 : 500) + '" placeholder="' + (rate() ? '예: 50000000' : '예: 32000') + '" data-ykbuy value="' + esc(FIN.buy) + '">/주</label>'
      + '<label>같이 팔 선수 <select data-yksell>' + opts + '</select></label><div class="yk-res" id="yk-finres">' + finRes(d) + '</div></div>';
    var noWage = (d.squad || []).length && !sq.length ? '<p class="yk-sub">선수 주급이 아직 안 읽혀서 "팔 선수"는 비어 있어요. FM에서 스쿼드 화면을 한 번 열면 채워져요.</p>' : '';
    return '<div class="yk-card" id="yk-fin">' + head + cfh + cart + calc + line.replace('margin:0', 'margin:8px 0 0') + noWage + '</div>';
  }
  // bo-now-v1: one wage calculator — this card and 이적시장 › 🧩 스쿼드 보강판's 가정 table (Y.mods.kit.fin). Raw game units.
  function finCalc(d, buy, sell) {
    var m = d.market || {}, w = +m.wagesRaw || 0, wb = +m.budgetRaw || 0, sw = 0, by = {};
    (sell || []).forEach(function (n) { by[n] = 1; }); (d.squad || []).forEach(function (p) { if (by[p.name]) sw += +p.wage || 0; });
    var after = w + (+buy || 0) - sw; return { wb: wb, now: w, after: after, room0: wb - w, room: wb - after };
  }
  function finRes(d) {
    var m = d.market || {}, w = +m.wagesRaw || 0, wb = +m.budgetRaw || 0, buy = +FIN.buy || 0, rt = rate(); if (rt) buy = buy / rt;   // typed in 원 → the game's base unit
    if (!wb) return '<span class="yk-sub">주급 예산이 읽히면 계산돼요.</span>';
    if (!buy && !FIN.sell) return '<span class="yk-sub">주급을 넣으면 예산 안에 들어오는지 바로 보여줘요.</span>';
    var R = finCalc(d, buy, FIN.sell ? [FIN.sell] : []), after = R.after, room = R.room;
    var sp = FIN.sell && (d.squad || []).find(function (p) { return p.name === FIN.sell; }), sw = sp ? +sp.wage || 0 : 0;
    var tag = room < 0 ? '<span class="yk-tag yk-t-r">예산 넘음</span>' : room < wb * 0.03 ? '<span class="yk-tag yk-t-a">빠듯</span>' : '<span class="yk-tag yk-t-g">여유 있음</span>';
    return '영입 뒤 주급 <b>' + money(after) + '</b> / ' + money(wb) + ' · 남는 여유 <b style="color:' + (room < 0 ? 'var(--uic1_15_1, #ff8a8d)' : 'var(--uic5_16_1, #5fd39a)') + '">' + money(room) + '/주</b> ' + tag
      + (sp ? '<div class="yk-sub">' + esc(last(sp.name)) + '를 팔면 ' + money(sw) + '/주가 비고, ' + (GN[posGroup(sp.pos)] || '같은 자리') + ' 선수가 ' + Math.max(0, depth(d, sp) - 1) + '명 남아요.</div>' : '');
  }
  function depth(d, p) { var g = posGroup(p.pos); return (d.squad || []).filter(function (x) { return posGroup(x.pos) === g; }).length; }
  var finObs = null;
  // xai: insert both cards after the deadline strip, even while its module is loading.
  function marketHead(v) { var b = v.firstElementChild; return b && b.matches('.xd-strip,.xd-wait') ? b.nextElementSibling : b; }
  function finPaint() {
    var v = $('view-market'); if (!v || live() || !D || Y.state.view !== 'market' || Y.state.mode === 'report') return;
    var old = $('yk-fin'), ae = document.activeElement;
    if (old && old.contains(ae) && ae.matches('input,select') && old.__save === Y.careerKey(D, 'xcart')) return;   // typing or selecting a player
    var h = finHtml(D); if (!h) { if (old) old.remove(); return; }
    var tmp = document.createElement('div'); tmp.innerHTML = h; var el = tmp.firstChild;
    el.__save = Y.careerKey(D, 'xcart');
    if (old) old.replaceWith(el); if (el.parentNode !== v) v.insertBefore(el, marketHead(v));
    try { offerPaint(); } catch (e) { }   // todo-v1: 들어온 제의는 계산기 바로 위
    if (!finObs && window.MutationObserver) { var q = 0; finObs = new MutationObserver(function () { if (q || live()) return; var head = marketHead(v); if (head && head.id !== 'yk-fin' && head.id !== 'yk-offer') { q = 1; setTimeout(function () { q = 0; finPaint(); }, 60); } }); finObs.observe(v, { childList: true }); }
  }

  // ── ③ 기록 내보내기 ─────────────────────────────────────────────
  function csvCell(v) { v = v == null ? '' : String(v); return /[",\n\t]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function table(kind, d) {
    var rows = [];
    if (kind === 'matches') {
      rows.push(['날짜', '대회', '홈/원정', '상대', '우리', '상대 득점', '결과', '우리 xG', '상대 xG', '우리 슈팅', '상대 슈팅', '점유율', '관중', 'MOM']);
      recs(d).slice().reverse().forEach(function (r) {
        var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = +(mh ? r.hs : r['as']), th = +(mh ? r['as'] : r.hs);
        var S = function (o, k) { return o && o[k] != null ? o[k] : ''; }, hs = r.hStats || {}, as = r.aStats || {}, U = mh ? hs : as, T = mh ? as : hs;
        rows.push([r.date, r.comp || '', mh ? '홈' : '원정', mh ? r.away : r.home, us, th, us > th ? '승' : us < th ? '패' : '무', S(U, 'ExpectedGoals'), S(T, 'ExpectedGoals'), S(U, 'TotalShots'), S(T, 'TotalShots'), S(U, 'TotalPossession'), r.att || '', r.potm || '']);
      });
    } else if (kind === 'squad') {
      rows.push(['이름', '포지션', '나이', '출전', '선발', '골', '도움', '출전 시간', '평균 평점', '주급(£/주)', '계약 만료']);
      (d.squad || []).forEach(function (p) { rows.push([p.name, p.pos || '', p.age || '', p.apps || 0, p.starts || 0, p.goals || 0, p.assists || 0, p.minutes || 0, p.rating || '', p.wage || '', p.contract || '']); });
    } else {
      rows.push(['구분', '날짜', '선수', '상대 클럽', '이적료(£)', '방식']);
      var m = d.market || {};
      (m.arrivals || []).forEach(function (a) { rows.push(['영입', a.date || '', a.player, a.club || '', a.amount || 0, a.loan ? '임대' : a.free ? '자유 이적' : '이적']); });
      (m.departures || []).forEach(function (a) { rows.push(['방출', a.date || '', a.player, a.club || '', a.amount || 0, a.loan ? '임대' : a.free ? '자유 이적' : '이적']); });
    }
    return rows;
  }
  var EXK = [['matches', '경기 기록', '날짜 · 상대 · 스코어 · xG · 슈팅 · 점유율 · MOM'], ['squad', '선수 시즌 기록', '출전 · 골 · 도움 · 평점 · 주급 · 계약'], ['xfer', '이적 기록', '이번 시즌 영입 · 방출 · 이적료']];
  function expHtml(d) {
    var n = { matches: recs(d).length, squad: (d.squad || []).length, xfer: ((d.market && d.market.arrivals) || []).length + ((d.market && d.market.departures) || []).length };
    return '<div class="yk-card" id="yk-exp"><div class="yk-h">📤 기록 내보내기 <small>엑셀 · 구글 시트에서 내 마음대로 분석</small></div><div class="yk-ex">'
      + EXK.map(function (k) { return '<span class="yk-tag" title="' + esc(k[2]) + '">' + esc(k[1]) + ' ' + n[k[0]] + '줄</span><button type="button" class="p" data-ykcsv="' + k[0] + '"' + (n[k[0]] ? '' : ' disabled') + '>CSV 저장</button><button type="button" data-ykcopy="' + k[0] + '"' + (n[k[0]] ? '' : ' disabled') + '>표 복사</button>'; }).join('<span style="width:10px"></span>')
      + '</div><p class="yk-sub">CSV는 엑셀에서 바로 열려요 (한글 깨짐 없음). "표 복사"는 엑셀이나 구글 시트 빈칸에 붙여 넣으면 돼요. 경기 기록은 야고비가 지켜본 경기만 있어요.</p></div>';
  }
  function save(kind) {
    var rows = table(kind, D), body = '﻿' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var name = 'yagobi-' + ({ matches: '경기기록', squad: '선수기록', xfer: '이적기록' })[kind] + '-' + String(D.gameDate || '').slice(0, 10) + '.csv';
    try { var url = URL.createObjectURL(new Blob([body], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000); toast('📤', name + ' 저장', '다운로드 폴더에 저장돼요 (' + (rows.length - 1) + '줄)'); }
    catch (e) { toast('📤', '저장하지 못했어요', '"표 복사"로 붙여 넣어 주세요'); }
  }
  function copy(kind) {
    var txt = table(kind, D).map(function (r) { return r.map(function (v) { return String(v == null ? '' : v).replace(/[\t\n]/g, ' '); }).join('\t'); }).join('\n');
    var ok = function () { toast('📋', '표를 복사했어요', '엑셀이나 구글 시트 빈칸에 붙여 넣으세요'); };
    try { navigator.clipboard.writeText(txt).then(ok, function () { fallback(txt); ok(); }); } catch (e) { fallback(txt); ok(); }
  }
  function fallback(t) { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) { } ta.remove(); }
  function toast(i, t, s) { try { Y.toast(i, t, s, false); } catch (e) { } }
  var exObs = null;
  function expPaint() {
    var v = $('view-records'); if (!v || live() || !D) return;
    var old = $('yk-exp'), tmp = document.createElement('div'); tmp.innerHTML = expHtml(D); var el = tmp.firstChild;
    if (old) old.replaceWith(el); if (el.parentNode !== v || v.lastChild !== el) v.appendChild(el);
    if (!exObs && window.MutationObserver) { var q = 0; exObs = new MutationObserver(function () { if (q || live()) return; if (v.lastChild && v.lastChild.id !== 'yk-exp') { q = 1; setTimeout(function () { q = 0; expPaint(); }, 60); } }); exObs.observe(v, { childList: true }); }
  }

  // ── ④ 제의 비교 (받은 편지함) ─────────────────────────────────────
  var FEE = /£\s?\d+(?:[.,]\d+)?\s?(?:M|K|백만|만)?|\d+(?:[.,]\d+)?\s?(?:억|만)\s?(?:파운드|원|유로)?/gi;
  function who(i, d) {
    var t = (i.title || '') + ' ' + (i.task || '') + ' ' + (i.body || '');
    var hit = (d.squad || []).filter(function (p) { return t.indexOf(p.name) >= 0; });
    if (!hit.length) hit = (d.squad || []).filter(function (p) { var l = last(p.name); return l.length > 2 && new RegExp('(^|[^\\w가-힣])' + l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^\\w가-힣]|$)').test(t); });
    return hit[0] || null;
  }
  // sell-v1 (jacob 12-07): the lab's '빠지면 얼마나 약해지나' for the man in the offer (same numbers as 이적시장 › 영입 센터)
  var kitTl = 0;
  function sellRows(d, p) {
    try { var T = Y.mods.tactic; if (!T || !T.sellImpact) { if (!kitTl && Y.loadMod) { kitTl = 1; Y.loadMod('tactic'); } return ''; }
      var cn = Y.cleanName || function (x) { return String(x || ''); }, R = T.sellImpact(d), x = R.list.filter(function (q) { return cn(q.n) === cn(p.name); })[0];
      if (!x) return '<tr><th>팀 적합도</th><td>연구실 주전 11명이 아니라 그대로예요 (' + Math.round(R.team) + ')</td></tr>';
      var rp = x.reps.length ? x.reps.map(function (q) { return (q.from === 'youth' ? '🌱 ' : '🔭 ') + esc(last(q.n)) + ' ' + Math.round(q.f); }).join(' · ') : '스카우팅 목록에 없음';
      return '<tr><th>팀 적합도</th><td><b>' + Math.round(R.team) + ' → ' + (R.team - x.drop).toFixed(1) + ' (−' + x.drop.toFixed(1) + ')</b>' + (!x.nx || x.nx.off ? ' · 원래 자리 선수 없음' : '') + '</td></tr>'
        + '<tr><th>대체 후보</th><td>' + rp + (x.first ? ' <span class="yk-tag yk-t-r">대체 먼저</span>' : '') + '</td></tr>'
        + (x.first ? '<tr><th></th><td>팔기 전에 이 자리 후보부터 찾아요 · 이적시장 › 스카우팅</td></tr>' : '');
    } catch (e) { return ''; } }
  function dealBox(i, d) {
    try {
      d = d || D; if (!d || !i) return '';
      var t = (i.title || '') + ' ' + (i.body || ''); if (!/이적|임대|제안|제의|입찰|offer|bid|loan/i.test(t)) return '';
      var p = who(i, d); if (!p) return '';
      var g = posGroup(p.pos), same = (d.squad || []).filter(function (x) { return posGroup(x.pos) === g && x.name !== p.name; });
      var fees = (t.match(FEE) || []).slice(0, 3);
      var rows = '<tr><th>팔면</th><td>' + esc(GN[g] || p.pos || '같은 자리') + ' <b>' + (same.length + 1) + '명 → ' + same.length + '명</b>' + (same.length <= 1 ? ' <span class="yk-tag yk-t-r">구멍</span>' : same.length === 2 ? ' <span class="yk-tag yk-t-a">얇아짐</span>' : '') + '</td></tr>'
        + '<tr><th>이번 시즌</th><td>' + (p.apps || 0) + '경기 (선발 ' + (p.starts || 0) + ') · ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움' + (p.rating ? ' · 평점 ' + (+p.rating).toFixed(2) : '') + '</td></tr>'
        + (p.wage ? '<tr><th>비는 주급</th><td>' + money(+p.wage) + '/주' + (p.contract ? ' · 계약 ' + esc(String(p.contract).slice(0, 7)) + '까지' : '') + '</td></tr>' : '')
        + (fees.length ? '<tr><th>메시지 속 금액</th><td>' + fees.map(esc).join(' · ') + '</td></tr>' : '')
        + (same.length ? '<tr><th>대신 뛸 선수</th><td>' + same.slice().sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); }).slice(0, 3).map(function (x) { return esc(last(x.name)) + (x.rating ? ' ' + (+x.rating).toFixed(2) : ''); }).join(' · ') + '</td></tr>' : '') + sellRows(d, p);
      return '<div class="yk-deal"><div class="yk-h" style="margin:0">📨 ' + esc(last(p.name)) + ' 제의 살펴보기 <small>야고비 계산 · 결정은 FM에서</small></div><table>' + rows + '</table></div>';
    } catch (e) { return ''; }
  }

  // ── ⑥ FM 이 답을 기다리는 것 (todo-v1, 6.0.1) ─────────────────────
  // idle QA U4 · U13 · U18: 이적 제의 · 선수 요청 · 재계약 신호가 FM 에서만 보여 경기 전에 막혔다. 받은 편지함이 이미 읽어 둔 목록
  // (실험 기능 · 진행) 에서 '답장 필요' 만 골라 홈 감독 체크리스트 한 줄과 이적시장 맨 위 한 칸에 보여 준다. 새로 읽는 것 없음.
  function asks(d) {
    try {
      d = d || D; var I = Y.mods.inbox, st = I && I._state && I._state.st, items = st && st.items || []; if (!items.length || !d) return [];
      // ask-real-v1 (PC 12-24: 'FM 답장 28건' while FM showed 2 to do): 'stop' is a guess from words in the title ('완전 회복', '금주의 팀'),
      // so only a mail FM lets us answer counts, and an optional one (match story, scout update) only on the day it came
      var gone = function (i) { return /\d+\s*(일|주|개월|달|day|week|month)/i.test(String(i.age || '')) && !/제안|제의|입찰|면담|요청|재계약|부상|offer|bid|injur|request/i.test((i.title || '') + ' ' + (i.task || '')); };
      return items.filter(function (i) { return i && i.respond && !i.responded && (i.deadline || !gone(i)); }).map(function (i) {
        var c = I._cat ? I._cat(i) : { k: 'etc', l: '소식' }, t = (i.title || '') + ' ' + (i.body || '');
        return { id: String(i.id), t: String(i.title || i.task || '소식'), k: c.k, l: c.l, stop: !!i.stop, p: c.k === 'deal' || c.k === 'player' ? who(i, d) : null, fees: (t.match(FEE) || []).slice(0, 2), deal: c.k === 'deal' && /이적|임대|제안|제의|입찰|offer|bid|loan/i.test(t) };
      });
    } catch (e) { return []; }
  }
  function askGo(id) {
    try { Y.navGo('inbox'); var I = Y.mods.inbox; if (I && I._state) { I._state.open = id; I._state.filter = 'all'; if (I._draw) I._draw(); } } catch (e) { }
  }
  function offerHtml(d) {
    var L = asks(d).filter(function (a) { return a.deal && a.p; }); if (!L.length) return '';
    return '<div class="yk-card" id="yk-offer"><div class="yk-h">📨 들어온 제의 <b>' + L.length + '</b><small>FM 받은 편지함에서 · 답장은 FM에서</small></div><div class="yk-offs">' + L.slice(0, 4).map(function (a) {
      var g = posGroup(a.p.pos), n = (d.squad || []).filter(function (x) { return posGroup(x.pos) === g; }).length;
      return '<button type="button" class="yk-off" data-ykask="' + esc(a.id) + '"><b>' + esc(last(a.p.name)) + '</b>' + (a.p.pos ? ' <small>' + esc(fmtPos642(a.p.pos)) + '</small>' : '') + (a.fees.length ? ' · ' + esc(a.fees[0]) : '') + ' · ' + esc(GN[g] || '같은 자리') + ' ' + n + '→' + (n - 1) + '명' + (n - 1 <= 1 ? ' <span class="yk-tag yk-t-r">구멍</span>' : '') + '<i>보기 ›</i></button>';
    }).join('') + (L.length > 4 ? '<span class="yk-sub">+' + (L.length - 4) + '건은 받은 편지함에</span>' : '') + '</div></div>';
  }
  function offerPaint() {
    var v = $('view-market'), old = $('yk-offer'); if (!v || live() || !D) { if (old) old.remove(); return; }
    var h = offerHtml(D); if (!h) { if (old) old.remove(); return; }
    if (old && old._h === h && old.parentNode === v) return;
    var tmp = document.createElement('div'); tmp.innerHTML = h; var el = tmp.firstChild; el._h = h;
    if (old) old.remove(); v.insertBefore(el, marketHead(v));
  }

  // ── ⑤ Esc = 맨 위 창 닫기 ───────────────────────────────────────
  function topOverlay() {
    var all = document.querySelectorAll('body > div, body > section, body > aside'), best = null, bz = -1;
    for (var k = 0; k < all.length; k++) {
      var e = all[k]; if (e.id === 'yq-al' || (e.offsetParent === null || e.closest('.view:not(.on)')) && getComputedStyle(e).position !== 'fixed') continue;
      var cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      var r = e.getBoundingClientRect(); if (r.width < 240 || r.height < 120) continue;   // toasts, chips, bars
      var z = +cs.zIndex || 0; if (z >= bz) { bz = z; best = e; }
    }
    return best;
  }
  function closeBtn(o) {
    var c = o.querySelector('[data-close],[data-x],.x,.close,.ns-x,.st-x,button[aria-label="닫기"],button[title="닫기"]'); if (c) return c;
    var bs = o.querySelectorAll('button'); for (var k = 0; k < bs.length; k++) { var t = bs[k].textContent.trim(); if (t === '✕' || t === '×' || t === 'X' || t === '닫기') return bs[k]; }
    return null;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    var a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.value) return;
    setTimeout(function () { var o = topOverlay(); if (!o) return; var b = closeBtn(o); if (b) b.click(); }, 0);   // after the window's own Esc handler (if it closed itself, nothing is left to close)
  });

  // ── ⑥ 보기 편하게 (설정 › 화면) ─────────────────────────────────
  function a11y() { document.body.classList.toggle('yk-cb', ls('yagobi.a11y.cb') === '1'); document.body.classList.toggle('yk-rm', ls('yagobi.a11y.rm') === '1'); }
  function setRows(ov) {
    var g = ov.querySelector('#st-look .st-lookx') || ov.querySelector('#st-look .st-grid'); if (!g || ov.querySelector('[data-yka11y]')) return;   // set-tidy-v2: into the ⭐ 기본 fold
    var row = function (k, ic, t, s) { var on = ls('yagobi.a11y.' + k) === '1'; return '<label class="ns-row st-tog" data-sttxt="' + esc((t + ' ' + s + ' 접근성 색약 색맹 애니메이션').toLowerCase()) + '"><span class="ns-ic">' + ic + '</span><span><b>' + t + '</b><small>' + s + '</small></span><input type="checkbox" data-yka11y="' + k + '"' + (on ? ' checked' : '') + '><i class="ns-sw"></i></label>'; };
    var box = document.createElement('div'); box.className = 'st-grid';
    box.innerHTML = row('cb', '👓', '색약용 색', '빨강 · 초록 대신 좋음은 파랑, 나쁨은 주황으로 보여요') + row('rm', '🌫', '움직임 줄이기', '켜면 팝업 · 카드가 움직이지 않고 바로 떠요');
    g.parentNode.insertBefore(box, g.nextSibling);
    box.addEventListener('change', function (e) { var k = e.target.getAttribute('data-yka11y'); if (!k) return; ls('yagobi.a11y.' + k, e.target.checked ? '1' : null); a11y(); });
  }
  if (window.MutationObserver) new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.classList && n.classList.contains('ns-ov')) { try { setRows(n); } catch (e) { } return; } } }).observe(document.body, { childList: true });

  // ── clicks ─────────────────────────────────────────────────────
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var b;
    if ((b = t.closest('[data-ykask]'))) { askGo(b.getAttribute('data-ykask')); return; }
    if ((b = t.closest('[data-ykfin]'))) { ls('yagobi.kit.fin', ls('yagobi.kit.fin') === '0' ? null : '0'); finPaint(); return; }
    if ((b = t.closest('[data-ykcsv]'))) { save(b.getAttribute('data-ykcsv')); return; }
    if ((b = t.closest('[data-ykcopy]'))) { copy(b.getAttribute('data-ykcopy')); return; }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-ykbuy')) { FIN.buy = t.value; var r = $('yk-finres'); if (r) r.innerHTML = finRes(D); }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.hasAttribute && t.hasAttribute('data-yksell')) { FIN.sell = t.value; var r = $('yk-finres'); if (r) r.innerHTML = finRes(D); }
  });

  function tick(d) {
    if (!d) return; D = d; css(); a11y();
    if (live()) return;
    try { finPaint(); } catch (e) { }
    try { expPaint(); } catch (e) { }
  }
  Y.mods = Y.mods || {};
  Y.mods.kit = { setRows: setRows, tick: tick, finPaint: function (d) { if (d) D = d; finPaint(); }, dealBox: dealBox, checkExtra: checkExtra, asks: asks, fin: finCalc, _: { table: table, posGroup: posGroup } };
  try { a11y(); } catch (e) { }
})();
