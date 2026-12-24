// chat-pp-v1 (jacob 12-22 "이거 두개 합친버전도 잘 시안뽑아바" → "A좋은데 펼쳤을때 포지션순으로해줘"): the 선수 기록 판 inside the
// FM-top fan chat. A slot under the head (and under the 비서 slot): one line of team numbers, today's top three, one press opens
// the eleven in position order. It reads the match the chat window already has; nothing is fetched and there is no timer.
// chat-holds-v1 (jacob 12-23 '지금이 디폴트로하고 원하면 다 따로 뺄수도있게'): both parts are there by default: rec = the team numbers (경기 기록), pp = the
// players (선수 기록). false = taken out on its own (or off) in 오버레이 설정, and that part leaves the chat, so nothing stands on the screen twice.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.chatpp) return;
  var KEY = 'yagobi.chatpp', CFG = 'yagobi.fanchat', el = null, sig = '', last = null, styled = 0, kept = '';
  var POS = { GK: 'GK', SW: 'SW', CB: 'DC', LB: 'DL', RB: 'DR', LWB: 'WBL', RWB: 'WBR', CDM: 'DM', CM: 'MC', LM: 'ML', RM: 'MR', CAM: 'AMC', LW: 'AML', RW: 'AMR', ST: 'ST' };
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function part() { var c = {}; try { c = JSON.parse(localStorage.getItem(CFG) || '{}') || {}; } catch (e) { } return { rec: c.rec !== false, pp: c.pp !== false }; }
  function on() { var p = part(); return p.rec || p.pp; }
  function st() { var s = null; try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { } s = s || {}; return { open: !!s.open, them: !!s.them, rt: !!s.rt }; }
  function put(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { } }
  function num(v) { return v != null && v !== '' && isFinite(+v) ? +v : null; }
  function nm(p) { var n = Y.cleanName ? Y.cleanName(p.name || '') : String(p.name || ''); try { if (Y.lastName) n = Y.lastName(n) || n; } catch (e) { } return n; }
  // big-v1 (jacob 12-22 "윗부분 좀더 키우고"): the numbers, names and ratings of the strip are a good size larger and the three cells carry the
  // player's face (the same /img/face the other screens use; a face that does not load just leaves)
  function face(p) { var id = p && (p._sq && p._sq.id != null ? p._sq.id : p.id); return id != null && /^[\w-]+$/.test(String(id)) ? '<img class="pf" alt="" src="/img/face/' + id + '" onerror="this.remove()">' : ''; }
  function tone(r) { return r >= 8 ? 'b' : r >= 7 ? 'g' : r >= 6.5 ? 'o' : 'r'; }
  function chip(r, c) { return '<b class="pr ' + (c || tone(r)) + '">' + (+r).toFixed(1) + '</b>'; }
  function style() {
    if (styled) return; styled = 1; var n = document.createElement('style'); n.id = 'chatpp-css';
    n.textContent = [
      '.ov-fan>.ovf-pp{flex:none;margin:1px 0 4px;border-radius:8px;overflow:hidden;border:1px solid rgba(192,132,252,.38);background:rgba(23,13,43,.92);color:#f4f0ff;text-shadow:none;font-size:12px;line-height:1.25;text-align:left;white-space:nowrap;container-type:inline-size}',
      '.ovf-pp *{box-sizing:border-box;min-width:0}',
      '.ovf-pp .pt{display:flex;align-items:center;height:38px;padding:0 5px 0 2px}',
      '.ovf-pp .pt>span{flex:1;text-align:center;border-right:1px solid rgba(192,132,252,.2);overflow:hidden}.ovf-pp .pt small{color:#b3a6d0;font-size:12.5px;margin-right:5px}.ovf-pp .pt b{font-size:18px;font-weight:800;letter-spacing:-.2px}.ovf-pp .pt u{text-decoration:none;color:#ff7ab8}',
      '',
      '.ovf-pp .tg{flex:none;display:flex;align-items:center;gap:4px;height:26px;padding:0 9px;margin-left:5px;border-radius:7px;border:1px solid rgba(192,132,252,.5);background:rgba(124,58,237,.28);color:#fff;font:inherit;font-weight:800;font-size:14px;cursor:pointer}.ovf-pp .tg i{font-style:normal;color:#ffb84a;font-size:11px}',
      '.ovf-pp .pbar{height:4px;background:rgba(192,132,252,.22)}.ovf-pp .pbar s{display:block;height:4px;background:linear-gradient(90deg,#a66bff,#ff3f8e)}',
      '.ovf-pp .p3{display:flex;gap:6px;padding:5px 6px 6px}.ovf-pp .p3>div{flex:1;display:flex;align-items:center;gap:5px;height:46px;padding:0 6px 0 4px;border-radius:8px;background:rgba(124,58,237,.2);border-left:3px solid #8b6be0;font-size:15.5px}.ovf-pp .p3 .pf{flex:none;width:32px;height:32px;border-radius:50%;object-fit:cover;object-position:50% 12%;background:rgba(255,255,255,.1);border:1.5px solid rgba(192,132,252,.6)}.ovf-pp .p3>div:first-child .pf{border-color:#ff3f8e}.ovf-pp .p3 .nm{flex:1;display:flex;flex-direction:column;justify-content:center;line-height:1.12;overflow:hidden}.ovf-pp .p3 .nm .t{display:flex;align-items:center;justify-content:space-between;gap:4px}.ovf-pp .p3 .nm>span{white-space:nowrap}.ovf-pp .p3 .pr{font-size:14px;line-height:18px;min-width:0;padding:0 6px}.ovf-pp .p3>div:first-child{border-left-color:#ff3f8e}',
      '.ovf-pp .p3 small{color:#ff9cc8;font-size:12px;font-weight:700}.ovf-pp .p3 span{font-weight:800;overflow:hidden;text-overflow:ellipsis}',
      '.ovf-pp .pr{flex:none;display:inline-block;min-width:30px;text-align:center;border-radius:4px;padding:0 4px;font-weight:800;font-size:12px;line-height:17px;color:#fff;background:#16a34a}.ovf-pp .pr.b{background:#2563eb}.ovf-pp .pr.o{background:#d97706}.ovf-pp .pr.r{background:#dc2626}.ovf-pp .pr.n{background:rgba(255,255,255,.14);color:#cfc4e6}',
      '.ovf-pp .al{padding:3px 8px;font-size:12.5px;background:rgba(120,70,10,.42);color:#ffc86b;font-size:11.5px;overflow:hidden;text-overflow:ellipsis}',
      '.ovf-pp .ph{display:flex;align-items:center;gap:6px;height:28px;padding:0 6px;border-top:1px solid rgba(192,132,252,.2);color:#a89bc4;font-size:10.5px}.ovf-pp .ph>span{flex:1}',
      '.ovf-pp .ph button{flex:none;height:22px;padding:0 8px;border-radius:6px;border:1px solid rgba(192,132,252,.45);background:rgba(124,58,237,.22);color:#efe8ff;font:inherit;font-size:12px;font-weight:700;cursor:pointer}',
      '.ovf-pp .pl>div{display:grid;grid-template-columns:40px minmax(0,1fr) 34px 64px 30px 40px;align-items:center;height:24px;padding:0 7px;font-size:14.5px}.ovf-pp .pl>div:nth-child(odd){background:rgba(124,58,237,.12)}',
      '.ovf-pp .pl i{font-style:normal;color:#a89bc4;font-size:12px}.ovf-pp .pl .pr{font-size:13.5px;line-height:19px}.ovf-pp .pl span{font-weight:700;overflow:hidden;text-overflow:ellipsis}.ovf-pp .pl .ic{font-size:10.5px;letter-spacing:-1px;color:#fff}',
      '.ovf-pp .pl .sb{height:5px;border-radius:3px;background:rgba(255,255,255,.14);overflow:hidden}.ovf-pp .pl .sb s{display:block;height:5px;background:#3fd17a}.ovf-pp .pl .w .sb s{background:#ff6b6b}.ovf-pp .pl .w>i.cn{color:#ff9a9a;font-weight:800}.ovf-pp .pl i.cn{text-align:right;padding-right:4px}',
      '.ovf-pp .pl .gp{border-top:1px solid rgba(192,132,252,.3)}.ovf-pp .yc,.ovf-pp .rc{display:inline-block;width:7px;height:10px;border-radius:1.5px;background:#ffd23f;vertical-align:-1px}.ovf-pp .rc{background:#ff4d4d}',
      '.ovf-pp .pl.two{display:grid;grid-auto-flow:column;grid-template-rows:repeat(var(--ppn,6),23px);grid-template-columns:1fr 1fr;column-gap:1px}.ovf-pp .pl.two>div{grid-template-columns:34px minmax(0,1fr) 24px 26px 38px;padding:0 5px;font-size:13.5px;background:none}.ovf-pp .pl.two .sb{display:none}.ovf-pp .pl.two .gp{border-top:0}.ovf-pp .pl.two>div:nth-child(-n+6){border-right:1px solid rgba(192,132,252,.2)}',
      '.ovf-pp .none{padding:5px 8px;color:#b3a6d0}.ovf-pp .pt>.nm1{text-align:left;border:0;padding-left:8px}.ovf-pp .pt>.nm1 small{display:inline;font-size:13.5px;font-weight:700}',
      // a narrow window gives the room back to the chat: first the faces go, then the small sizes of before
      '@container (max-width:420px){.ovf-pp .p3 .pf{display:none}.ovf-pp .p3>div{height:42px;font-size:14.5px}.ovf-pp .pt small{font-size:11px;margin-right:3px}.ovf-pp .pt b{font-size:15px}}',
      '@container (max-width:330px){.ovf-pp .pt{height:26px}.ovf-pp .pt small{display:none}.ovf-pp .pt b{font-size:13.5px}.ovf-pp .p3 small{display:none}.ovf-pp .p3>div{height:26px;font-size:13px}.ovf-pp .p3 .nm{flex-direction:row;align-items:center;gap:4px}.ovf-pp .p3 .nm>span{flex:1;order:1}.ovf-pp .p3 .nm .t{order:2}.ovf-pp .p3 .pr{font-size:12.5px;line-height:18px;min-width:32px}.ovf-pp .pl>div{grid-template-columns:32px minmax(0,1fr) 26px 24px 36px;font-size:13px;height:21px}.ovf-pp .pl .sb{display:none}}'
    ].join('');
    document.head.appendChild(n);
  }
  function stat(m, home, k) { var s = home ? m.hStats : m.aStats, v = s ? num(s[k]) : null; return v; }
  function pair(a, b, d) { var f = function (v) { return v == null ? '–' : d ? (+v).toFixed(d) : String(Math.round(v)); }; return '<u>' + f(a) + '</u>:' + f(b); }
  function order(list, d, rt) {
    var men = []; try { men = (Y.mcOrder(list || [], 16, d).men || []).slice(); } catch (e) { men = (list || []).slice(); }
    men = men.filter(function (p) { return p && p.name && !p._gone; });
    var pitch = men.filter(function (p, i) { return i < 11 || p._came; }).slice(0, 11);
    if (rt) pitch = pitch.slice().sort(function (a, b) { return (num(b.rating) || 0) - (num(a.rating) || 0); });
    return pitch;
  }
  function grp(p) { var k = p._ps || ''; return k === 'GK' ? 0 : /^(SW|CB|LB|RB|LWB|RWB)$/.test(k) ? 1 : /^(CDM|CM|LM|RM)$/.test(k) ? 2 : k ? 3 : 4; }
  function alerts(men) {
    var o = []; men.forEach(function (p) { var w = []; if (p._inj) w.push('부상'); if (p.red) w.push('퇴장'); else if (p.yellow) w.push('경고'); var c = num(p.cond); if (c != null && c < 70) w.push('체력 ' + Math.round(c) + '%'); if (w.length) o.push(nm(p) + ' ' + w.join(' · ')); });
    return o;
  }
  function html(m, d, mh, two) {
    var s = st(), has = part(), min = 0; if (!has.pp) s.open = false; try { min = Y.mcMinute ? (Y.mcMinute(m) || 0) : 0; } catch (e) { }
    var sh = stat(m, mh, 'TotalShots'), osh = stat(m, !mh, 'TotalShots'), ps = stat(m, mh, 'TotalPossession'), ops = stat(m, !mh, 'TotalPossession'), flat;
    var sot = stat(m, mh, 'ShotsOnTarget'), osot = stat(m, !mh, 'ShotsOnTarget');
    var ours = order(mh ? m.hMen : m.aMen, d, false), rated = ours.filter(function (p) { return num(p.rating) > 0; });
    flat = rated.length > 1 && rated.every(function (p) { return +p.rating === +rated[0].rating; });
    // early-one-v1 (the same rule as the board in FM, agreed with its thread 12-22 after jacob's 1′ photo: every rating 6.7 and "오늘 1위"):
    // 점유율 is '–' with an even bar before the fifth minute; xG is '–' while nobody has shot; today's 1·2·3위 waits for the tenth
    // minute and for ratings that differ, unless somebody already has a goal or an assist.
    var noSh = !((sh || 0) + (osh || 0)), pEarly = min < 5 || ps == null, xEarly = noSh || stat(m, mh, 'ExpectedGoals') == null;
    var sorted = rated.slice().sort(function (a, b) { return b.rating - a.rating; });
    var ga = ours.some(function (p) { return +p.goals > 0 || +p.assists > 0; });
    // early-hide-v1 (jacob 12-23 picked '초반에는 세 칸 숨기기'): no season leaders in the cells any more; they simply are not there until this
    // match has its own 1·2·3위, so nothing shows and then changes. After the tenth minute they stay once shown, also when ratings tie again.
    var mid = [m.date || '', m.home || '', m.away || ''].join('|');
    var early = !(sorted.length >= 3 && (ga || min >= 10 && (kept === mid || +sorted[0].rating !== +sorted[2].rating)));
    if (!early && min >= 10) kept = mid;
    var al = alerts(ours), tg = '<button type="button" class="tg" data-ovpp="tg">' + (al.length && !s.open ? '<i>⚠' + al.length + '</i>' : '') + (s.open ? '접기 ▴' : '선수 ▾') + '</button>';
    if (ops == null && ps != null) ops = 100 - ps;
    var cell = function (t, v) { return '<span><small>' + t + '</small><b>' + v + '</b></span>'; };
    if (!has.pp) tg = '';
    var h = !has.rec ? '<div class="pt"><span class="nm1"><small>선수 기록</small></span>' + tg + '</div>' : '<div class="pt">' + cell('점유율', pEarly ? '–' : pair(ps, ops)) + cell('슈팅', pair(sh || 0, osh || 0)) + (sot != null || osot != null ? cell('유효', pair(sot, osot)) : '') + cell('xG', xEarly ? '–' : pair(stat(m, mh, 'ExpectedGoals'), stat(m, !mh, 'ExpectedGoals'), 2)) + tg + '</div>'
      + '<div class="pbar"><s style="width:' + (pEarly ? 50 : Math.max(0, Math.min(100, ps))) + '%"></s></div>';
    if (!has.pp) return h;
    if (!s.open) {
      var top = [];
      if (!early) top = sorted.slice(0, 3).map(function (p, i) { return '<div>' + face(p) + '<div class="nm"><div class="t"><small>' + (i + 1) + '위</small>' + chip(p.rating) + '</div><span>' + esc(nm(p)) + '</span></div></div>'; });
      if (top.length) h += '<div class="p3">' + top.join('') + '</div>';
      return h;
    }
    var men = s.them ? order(mh ? m.aMen : m.hMen, d, s.rt) : s.rt ? order(mh ? m.hMen : m.aMen, d, true) : ours;
    if (!s.them && al.length) h += '<div class="al">⚠ ' + esc(al.slice(0, 3).join(' / ')) + (al.length > 3 ? ' 외 ' + (al.length - 3) : '') + '</div>';
    h += '<div class="ph"><button type="button" data-ovpp="side">' + (s.them ? '상대 ⇄ 우리' : '우리 ⇄ 상대') + '</button><button type="button" data-ovpp="sort">' + (s.rt ? '평점순 ⇄ 포지션' : '포지션순 ⇄ 평점') + '</button><span></span>체력 · 평점</div>';
    if (!men.length) return h + '<div class="none">선수 기록을 아직 못 받았어요</div>';
    var pg = -1;
    h += '<div class="pl' + (two ? ' two' : '') + '" style="--ppn:' + Math.ceil(men.length / 2) + '">' + men.map(function (p) {
      var c = num(p.cond), r = num(p.rating), g = grp(p), cut = !s.rt && pg >= 0 && g !== pg; pg = g;
      var ic = (+p.goals > 0 ? '⚽' + (+p.goals > 1 ? p.goals : '') : '') + (+p.assists > 0 ? '🅰' : '') + (p.red ? '<b class="rc"></b>' : p.yellow ? '<b class="yc"></b>' : '') + (p._inj ? '✚' : '');
      return '<div class="' + (c != null && c < 70 ? 'w' : '') + (cut ? ' gp' : '') + '"><i>' + esc(POS[p._ps] || p._ps || '') + '</i><span>' + esc(nm(p)) + '</span><i class="ic">' + ic + '</i>'
        + (c != null ? '<div class="sb"><s style="width:' + Math.max(0, Math.min(100, c)) + '%"></s></div><i class="cn">' + Math.round(c) + '</i>' : '<div></div><i></i>')
        + (r > 0 ? chip(r, flat && !s.them ? 'n' : '') : '<b class="pr n">–</b>') + '</div>';
    }).join('') + '</div>';
    return h;
  }
  function spot(fan) { var cap = fan.querySelector(':scope>.ovf-capln.top'), head = fan.querySelector(':scope>.ovf-h'); return cap || head; }
  // While the strip is on screen it says so every 2 s; mod-infm.js passes that to the core and FM leaves its own 선수 기록 판 out.
  // No beat (chat hidden or folded, strip off, window gone) and the board in FM is back by itself; no saved setting is touched.
  var BEAT = 'yagobi.chatpp.at', beat = 0;
  function tell(up) { var now = Date.now(); try { if (up) { if (now - beat > 2000) { beat = now; localStorage.setItem(BEAT, String(now)); } } else if (beat) { beat = 0; localStorage.setItem(BEAT, '0'); } } catch (e) { } }
  function clear() { if (el) { el.remove(); el = null; } sig = ''; last = null; tell(false); }
  function sync(fe, m, d, mh) {
    var fan = fe && m && on() ? fe.querySelector(':scope>.ov-fan:not(.ovf-chip)') : null;
    if (!fan || !fan.querySelector(':scope>.ovf-h')) return clear();
    last = [fe, m, d, mh]; style();
    // a short window: the open table goes to two columns (down, then across) so the chat keeps its lines
    var room = 0; try { room = parseFloat(fe.style.getPropertyValue('--ovmx')) || fan.clientHeight || 0; } catch (e) { }
    var h = ''; try { h = html(m, d, mh, room > 0 && room < 560); } catch (e) { return clear(); }
    if (!el) { el = document.createElement('div'); el.className = 'ovf-pp'; sig = ''; }
    if (h !== sig) { sig = h; el.innerHTML = h; }
    var after = spot(fan); if (el.parentNode !== fan || el.previousElementSibling !== after) fan.insertBefore(el, after.nextSibling);
    tell(!document.hidden && el.offsetHeight > 0 && part().pp);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.ovf-pp [data-ovpp]') : null; if (!t) return; e.preventDefault();
    var s = st(), k = t.getAttribute('data-ovpp'); if (k === 'tg') s.open = !s.open; else if (k === 'side') s.them = !s.them; else if (k === 'sort') s.rt = !s.rt;
    put(s); if (last) { sync.apply(null, last); try { if (Y.ovHotAgain) Y.ovHotAgain(); } catch (er) { } }
  });
  Y.mods.chatpp = { sync: sync, on: on, _html: html };
})(window.YG);
