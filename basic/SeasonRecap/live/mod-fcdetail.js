/* Fan chat. Donation details, settings and secondary match tabs. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var st = document.createElement("style"); st.id = "fc-detail-css";
  st.textContent =
    '.fc-don,.fc-hl{height:100%;overflow-y:auto;padding:10px 12px;display:grid;align-content:start;gap:6px}.fc-dsum{display:flex;align-items:baseline;gap:8px;padding:8px 10px;border-radius:9px;background:rgba(var(--uic3_16_1r, 240, 178, 60), .12)}.fc-dsum b{font-size:20px;color:var(--uic3_17_2, #fbbf24)}.fc-dsum small{color:var(--muted)}'
    + '.fc-drank{display:flex;flex-wrap:wrap;gap:6px}.fc-drank span{font-size:12px;background:var(--soft);border-radius:7px;padding:2px 8px}.fc-drank b{color:var(--uic3_17_2, #fbbf24)}'
    + '.fc-dl{display:grid;grid-template-columns:30px auto auto 1fr;gap:6px;align-items:baseline;font-size:12.5px}.fc-dl em,.fc-hi em{font-style:normal;color:var(--faint);font-variant-numeric:tabular-nums}.fc-dl u{text-decoration:none;color:var(--uic3_17_2, #fbbf24);font-weight:800}.fc-dl span{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.fc-hi{display:grid;grid-template-columns:30px 22px 1fr;gap:6px;padding:7px 8px;border-radius:9px;background:var(--soft)}.fc-hi b{display:block;font-size:13px}.fc-hi span{display:block;font-size:12px;color:var(--muted)}'
    + '.fc-empty{color:var(--muted);font-size:12.5px;text-align:center;margin:30px 10px}'
    + '.card.fc[data-fc]>.fc-set{max-height:clamp(130px,calc(100% - 420px),48vh);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scroll-padding-block:6px}.card.fc[data-fc]>.fc-set .fc-seg{flex-wrap:wrap}.card.fc[data-fc]>.fc-set .fc-seg button{min-width:max-content;flex:1 0 auto}'
    + '.fc-set{grid-template-columns:78px minmax(0,1fr)!important}.fc-set label{line-height:1.25}.fc-set .fc-seg{min-width:0}.fc-set .fc-seg button{white-space:nowrap;min-width:0;padding:3px 1px;font-size:11.5px}.fc-set{border-bottom:1px solid var(--hair);display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--hair);background:var(--soft);font-size:12px}.fc-set label{color:var(--muted);font-weight:700}.fc-seg{display:flex;gap:4px}.fc-seg button{flex:1;border:1px solid var(--line);background:var(--panel);border-radius:7px;padding:3px 6px;font-size:12px}.fc-seg button.on{background:rgba(var(--acc-rgb),.22);border-color:var(--acc);font-weight:800}.fc-offb{grid-column:1/-1}'
    + '.fc-club{padding:0 0 4px;border-bottom:1px solid var(--hair);margin-bottom:4px}.fc-club h5{margin:0 0 6px;font-size:12px;color:var(--muted)}.fc-cl{display:grid;grid-template-columns:18px 1fr auto;gap:6px;align-items:center;font-size:12.5px;padding:3px 0}.fc-cl i{font-style:normal;color:var(--faint);font-weight:800}.fc-cl small{color:var(--faint)}.fc-cl u{text-decoration:none;color:var(--uic3_17_2, #fbbf24);font-weight:800}'
    + '.fc-set .fc-seg button[data-fcset="donlook"]{flex:1 1 auto;white-space:normal;word-break:keep-all}'
    + '.fp-sc{display:flex;align-items:center;gap:6px;margin-top:8px}.fp-sc span{font-size:11.5px;font-weight:700}.fp-sc span small{display:block;font-weight:500;color:var(--uin29, #9aa6ba);font-size:10px}.fp-sc>div{margin-left:auto;display:flex;align-items:center;gap:4px}'
    + '.fp-sc button{width:24px;height:24px;border-radius:7px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;font:inherit;font-weight:800;cursor:pointer}.fp-sc button[disabled]{opacity:.35;cursor:default}.fp-sc b{min-width:16px;text-align:center;font-size:15px}.fp-sc i{font-style:normal;opacity:.6;margin:0 2px}'
    + '.fp-big.pl{background:rgba(var(--uic10_14_2r, 180, 140, 255), .18);color:var(--uic10_17_1, #d9c6ff)}'
    + '.fpl-box{margin:0 0 10px;padding:9px 10px;border-radius:11px;border:1px solid rgba(var(--uic10_14_2r, 180, 140, 255), .3);background:rgba(var(--uic10_14_2r, 180, 140, 255), .06)}.fpl-hd{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.fpl-hd b{font-size:13px}.fpl-hd small{font-size:10.5px;color:var(--uin29, #9aa6ba)}'
    + '.fpl-today{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;margin-bottom:6px;color:var(--uin36, #d9e0ef)}.fpl-today i{font-style:normal;color:var(--uin29, #9aa6ba)}.fpl-today b{font-variant-numeric:tabular-nums}'
    + '.fpl-tbl{width:100%;border-collapse:collapse;font-size:11.5px}.fpl-tbl th{font-size:10px;font-weight:700;color:var(--uin29, #9aa6ba);text-align:right;padding:2px 4px;border-bottom:1px solid rgba(255,255,255,.1)}.fpl-tbl th:nth-child(2),.fpl-tbl td:nth-child(2){text-align:left}'
    + '.fpl-tbl td{text-align:right;padding:3px 4px;border-bottom:1px solid rgba(255,255,255,.05);font-variant-numeric:tabular-nums}.fpl-tbl td.fpl-nm{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fpl-tbl td.fpl-nm small{font-size:9.5px;color:var(--uin29, #9aa6ba)}.fpl-tbl td.fpl-pts{font-weight:800}.fpl-tbl tr.fpl-me td{color:var(--uic3_18_1, #ffd36b);font-weight:800;background:rgba(var(--uic3_16_1r, 242, 178, 51), .1)}'
    + '.fc-don.dpw{display:block}.fc-don.dpw>.fc-pred,.fc-don.dpw>.fpl-box{margin:0 0 10px}.dq-list .fc-dl{margin-bottom:4px}'
    + '.dq-list h5{margin:0 0 6px;font-size:12px}.dq-list .fc-dl u{text-decoration:none;font-size:10px;letter-spacing:-1px}';
  document.head.insertBefore(st, document.getElementById("fc-dp-css"));

  Y.mods.fcdetail = function ({
      cfg, QUIET, CUR, tickMode, tickLabel, tickClick, TICK_CLICK, last, cardsStrip, tierOf, lvOf, won, wonN,
      ttHtml, ybRecHtml, predInfo, predBet, predOpen, shWallet, PRED_L, noPay, repOn, plGet, plFill, plRank, PL_KIND
  }) {
    // The passive overlay receives only feed HTML. Carry the two-line style with the
    // open message so it never has to load this module just to display a remote feed.
    function notice(C) {
      var x = C.tick.find(function (t) { return t.id === C.tkOpen.id; });
      if (!x) return null;
      var text = x.sub ? (x.gift ? '구독 선물 고마워요!' : x.sub === 1 ? '새 구독자님, 환영해요!' : '오래 함께해 줘서 고마워요!') : '“' + x.text + '”';
      var title = esc(x.nick) + ' · ' + esc(tickLabel(x) + (x.am && !x.sub && !x.gift ? ' ' + CUR.mark : ''));
      var style = 'border:1px solid var(--tk-edge);border-radius:7px;background:var(--tk-face);color:var(--tk-text);font-size:13px;line-height:1.45;overflow-wrap:anywhere;';
      if (x.sub) style += 'background:var(--tk-blue);border-color:var(--tk-line);';
      function render(layout) {
        return '<div class="fc-tkopen' + (x.sub ? ' sub' : '') + '" data-tkopen="' + (+x.id) + '" style="' + style + layout + '">'
          + '<b style="color:var(' + (x.sub ? '--tk-sky' : '--tk-fg') + ')">' + title + '</b> · ' + esc(text) + '</div>';
      }
      return { sub: x.sub || x.gift, main: render('margin:5px 8px 0;padding:5px 9px'),
        overlay: render('margin:2px 0 3px;padding:2px 6px;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2') };
    }
    function toggle(b) {
      var strip = b.closest('.fc-tick'); if (!strip) return;
      var id = +b.getAttribute('data-fctk'), slot = strip.nextElementSibling;
      var close = slot && slot.querySelector('[data-tkopen="' + id + '"]');
      var v = { id: id, at: +b.getAttribute('data-at'), until: close ? 0 : Date.now() + 6000 };
      tickClick(v);
      try { localStorage.setItem(TICK_CLICK, JSON.stringify(v)); localStorage.removeItem(TICK_CLICK); } catch (err) { }
    }

    function settings() {
      var c = cfg(), seg = function (k, opts) { return '<div class="fc-seg">' + opts.map(function (o) { return '<button type="button" data-fcset="' + k + '" data-fcval="' + o[0] + '" class="' + (String(c[k]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
      var overlay = Y.loadJson('yagobi.overlay', {}) || {};
      c.strip = overlay.strip === true;
      c.donlook = tickMode() ? 'tick' : 'row';
      return '<div class="fc-set"><label>채팅 컨셉</label>' + seg('concept', [['', '스트리머'], ['global', '글로벌'], ['gall', '갤러리'], ['away', '응원석'], ['tac', '분석실']]) + '<label>채팅 속도</label>' + seg('speed', [['slow', '느긋'], ['mid', '보통'], ['fast', '폭주']])
        + '<label>채팅 수위</label>' + seg('heat', [['mild', '순한맛'], ['mid', '보통'], ['hot', '매운맛']]) + '<label>상대 팬</label>' + seg('rival', [[true, '있음'], [false, '없음']])
        + '<label>' + (QUIET ? '후원' : CUR.name) + '</label>' + seg('don', [[true, '있음'], [false, '없음']])
        + '<label>후원·구독 알림</label>' + seg('donlook', [['tick', '위쪽 띠(기본)'], ['row', '예전처럼 채팅 안에']])
        + (QUIET ? '<label>승부 예측·YagoBet</label>' + seg('pred', [[true, '있음'], [false, '없음']]) : '') + '<label>경기 화면 위</label>' + seg('ov', [[true, '보기'], [false, '안 보기']])
        + '<label>경기 숫자 줄 ' + (c.strip ? '켜짐' : '꺼짐') + '</label>' + seg('strip', [[true, '켜기'], [false, '끄기']])
        + '<label>내 채팅</label>' + seg('me', [[true, '켜기'], [false, '끄기']]) + '<label>게임 화면 위 채팅</label>' + (function () { var a = overlay.top === 'any'; return '<div class="fc-seg"><button type="button" data-fctop="game" class="' + (a ? '' : 'on') + '">게임 볼 때만</button><button type="button" data-fctop="any" class="' + (a ? 'on' : '') + '">다른 창 쓸 때도</button></div>'; })() + '<label>위 화면 줄 수</label>' + (overlay.look === 'c' ? '<span>최근 2줄</span>' : seg('ovn', [[5, '5줄'], [8, '8줄'], [10, '10줄'], [14, '14줄'], [18, '18줄'], [22, '22줄'], [24, '24줄'], [28, '28줄']])) + '<label>조용할 땐 접기</label>' + seg('fold', [[true, '켜기 · 3줄'], [false, '끄기']]) + '<button type="button" class="ghost fc-offb" data-fcset="on" data-fcval="0">채팅 끄기</button></div>';
    }
    // qa522b-v1: the live centre keeps the chat card between renders, so the settings box is drawn in place.
    function setPaint(C) { if (!C) return; [].forEach.call(document.querySelectorAll('[data-fc]'), function (card) { var o = card.querySelector('.fc-set'); if (o) o.remove(); var bd = card.querySelector('.fc-body'); if (C.setOpen && bd) bd.insertAdjacentHTML('beforebegin', settings()); }); var f = document.querySelector('[data-fc] .fc-set'); if (f && f.scrollIntoView) try { f.scrollIntoView({ block: 'nearest' }); } catch (e) { } }

    // Only for the highlights tab before the first event. Read the existing feed.
    function recentFans(C) {
      const posts = C.msgs.filter(x=>x.who && !x.who.staff && !x.sys && x.html).slice(-30);
      if (!posts.length) return '<p class="fc-empty">첫 팬 반응을 기다리고 있어요.</p>';
      const text = posts.map(x=>String(x.html).replace(/<[^>]*>/g,'').trim());
      const men = (C.snap?.men || []).filter(p=>p?.name);
      const mentions = name => {
        const literal = esc(name).replace(/[.*+?^$()|[\]\\]/g,'\\$&');
        return new RegExp('(?:^|[^\\p{Script=Latin}])'+literal+'(?!\\p{Script=Latin})','iu');
      };
      let top='', count=0;
      for (const p of men) {
        const short = last(p.name), unique = short && men.filter(m=>last(m.name)===short).length===1;
        const full = mentions(p.name), alias = unique && mentions(short);
        const n = text.filter(t=>full.test(t) || (alias && alias.test(t))).length;
        if (n>count) {count=n; top=p.name;}
      }
      const recent = posts.slice(-3).reverse().map(x=>'<div class="fc-hi"><em>'+esc(x.t??'')+"′</em><i>💬</i><div><b>"+
        esc(x.who.nick||'팬')+'</b><span>'+x.html+'</span></div></div>').join('');
      return '<p class="fc-empty">최근 팬 반응'+(top?' · 최다 언급 '+esc(top)+' ('+count+'건)':'')+'</p>'+recent;
    }
    function tab(C, FC) {
