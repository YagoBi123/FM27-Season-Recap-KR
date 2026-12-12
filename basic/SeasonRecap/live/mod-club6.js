/* 야고비 6 · 클럽하우스 다듬기 (club6-v1, jacob 12-11 02:21 KST card "12가지 전부 만들기")
 * Loaded the first time 신문 · 기자회견 · 팬 광장 opens under 6 (nothing at start-up, nothing in-match).
 * It only adds the look and two small helpers to what app.js draws:
 *  ① 신문: one header line (이번 호 · 버튼 4개 · AI 기자실 접기) and a right rail = 이번 호 차례 (built from the paper's own
 *     page tabs) + 신문 밖 이야기 (기자회견 · 팬 광장 · 시즌 다큐 · 시즌 결산). The 4 duplicate cards are gone from app.js.
 *  ② 기자회견: the open press conference as a broadcast stage (question big, answers in one row with their effect),
 *     one stat line, 내 발언 (회견 + 감독 SNS) and the interview style only after 3 answers.
 *  ③ 등번호: a number strip (no 22 identical faces); colour only where the number has a story.
 *  ④ 팬 광장: 팬 온도 (one number) · compact feed with filters · 이주의 팀 line.
 * CSS uses the theme variables (--panel --soft --line --ink --muted --acc …) so every skin follows.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.club6) return;

  function css() {
    if (document.getElementById('club6-css')) return; var c = document.createElement('style'); c.id = 'club6-css';
    c.textContent = ''
      // ① 신문 header line + rail
      + '.ch6-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:8px 12px;margin:0 0 10px}'
      + '.ch6-bar>b{font-size:15px;font-weight:800;white-space:nowrap}.ch6-bar .ch6-sub{color:var(--muted);font-size:12.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 160px}'
      + '.ch6-bar button{font-size:12.5px;padding:5px 10px;border-radius:8px;white-space:nowrap}'
      + '.ch6-bar button.ch6-aib{border-color:rgba(var(--acc-rgb),.7);color:var(--acc)}.ch6-bar button.ch6-aib.warn{border-color:var(--bad);color:var(--bad)}'
      + '.ch6-aibox{display:none;margin:-4px 0 10px}.ch6-aibox.on{display:block}.ch6-aibox .card{margin:0}'
      + '.ch6-pp{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:12px;align-items:start}'
      + '.ch6-pp>.card.paper{margin:0;min-width:0}'
      + '.ch6-rail{display:flex;flex-direction:column;gap:10px;position:sticky;top:8px}'
      + '.ch6-rc{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px}'
      + '.ch6-rc h4{font-size:12.5px;color:var(--muted);font-weight:700;margin:0 0 6px}'
      + '.ch6-toc button{display:flex;justify-content:space-between;align-items:center;width:100%;background:none;border:0;border-bottom:1px solid var(--line);border-radius:0;padding:7px 2px;font-size:13px;color:var(--ink);text-align:left;cursor:pointer}'
      + '.ch6-toc button:last-child{border-bottom:0}.ch6-toc button.on{color:var(--acc);font-weight:700}.ch6-toc button:hover{color:var(--acc)}'
      + '.ch6-toc small{color:var(--faint);font-size:11.5px;font-weight:500}'
      + '.ch6-go{display:flex;flex-direction:column;gap:6px}.ch6-go button{display:flex;justify-content:space-between;align-items:center;gap:6px;width:100%;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:7px 10px;font-size:13px;color:var(--ink);cursor:pointer;text-align:left}'
      + '.ch6-go button:hover{border-color:rgba(var(--acc-rgb),.6)}.ch6-go small{color:var(--muted);font-size:11.5px;white-space:nowrap}.ch6-go small.hot{color:var(--acc);font-weight:700}'
      + '.ch6-docu{margin-top:10px}.ch6-docu:not(.on){display:none}'
      + '.paper .pp-ai .ai-piece{background:transparent;border:0;border-top:2px solid currentColor;border-radius:0;padding:8px 0 10px;margin:0 0 6px;color:inherit}'
      + '.paper .pp-ai .ai-piece span{font-size:12px;font-weight:800;opacity:.75}.paper .pp-ai .ai-piece b{display:block;font-size:20px;line-height:1.3;margin:4px 0}.paper .pp-ai .ai-piece p{font-size:14px;line-height:1.65}'
      + '.paper .pp-ai .ai-chant{border:1px dashed currentColor;border-radius:6px;padding:8px 12px;margin-top:8px;font-style:italic;text-align:center}'
      + '.paper .pp-ai .aicolumn h3,.paper .pp-ai .aicolumn p,.paper .pp-ai .aicolumn blockquote{color:inherit}.paper .pp-ai .aicolumn{background:transparent;border:0;padding:0;margin:0}'
      + '@media (max-width:1180px){.ch6-pp{grid-template-columns:1fr}.ch6-rail{position:static;flex-direction:row;flex-wrap:wrap}.ch6-rail>.ch6-rc{flex:1 1 240px}}'
      // ② 기자회견 stage
      + '.ch6-press{position:relative;background:linear-gradient(180deg,var(--panel),var(--bg2,var(--panel)));border:1px solid var(--line);border-radius:12px;padding:14px 18px 16px 20px;overflow:hidden;margin-bottom:10px}'
      + '.ch6-press:before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--acc)}'
      + '.ch6-press .pc-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px}'
      + '.ch6-press .pc-head b{font-size:13px}.ch6-press .pc-kind{font-size:12px}'
      + '.ch6-press .pc-step{font-size:12px;color:var(--muted);margin:2px 0 6px}'
      + '.ch6-press .pc-q>p{font-size:20px;font-weight:800;line-height:1.35;margin:4px 0 12px;letter-spacing:-.02em}.ch6-press .pc-q>p i{display:block;background:none;padding:0;border-radius:0;font-style:normal;font-size:12px;font-weight:600;color:var(--muted);letter-spacing:0;margin-bottom:2px}'
      + '.ch6-press .pc-q.pc-done>p{font-size:13px;font-weight:600;margin:0 0 2px;color:var(--muted)}.ch6-press .pc-q.pc-done>p i{display:inline;margin-right:6px}.ch6-press .pc-q.pc-done .pc-ans{font-size:13px;margin-bottom:8px}'
      + '.ch6-press .pc-opts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}'
      + '.ch6-press .pc-opts button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:9px 11px;font-size:13px;line-height:1.4;color:var(--ink);min-height:74px}'
      + '.ch6-press .pc-opts button:hover{border-color:var(--acc)}.ch6-press .pc-opts button>span{font-weight:800;font-size:12.5px}'
      + '.ch6-press .pc-opts .pc-fxh{margin-top:auto;font-size:11.5px;color:var(--muted)}'
      + '.ch6-press .pc-news b{font-size:18px}.ch6-press.empty{color:var(--muted);font-size:13px}.ch6-press.empty b{color:var(--ink);font-size:15px;display:block;margin-bottom:2px}'
      + '@media (max-width:1100px){.ch6-press .pc-opts{grid-template-columns:repeat(2,minmax(0,1fr))}}'
      + '.ch6-older{display:flex;gap:8px;flex-wrap:wrap;margin:-2px 0 10px}.ch6-older .pc-block{flex:1 1 320px;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:10px 12px}'
      + '.ch6-strip{display:flex;gap:18px;align-items:center;flex-wrap:wrap;background:var(--soft);border-radius:9px;padding:9px 14px;margin-bottom:10px;font-size:12.5px;color:var(--muted)}'
      + '.ch6-strip b{color:var(--ink);font-size:14px;margin-right:3px}.ch6-strip .up{color:var(--ok)}.ch6-strip .dn{color:var(--bad)}.ch6-strip .ch6-tip{margin-left:auto;color:var(--faint)}'
      + '.ch6-row2{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:10px;align-items:start}.ch6-row2>.card{margin:0}'
      + '@media (max-width:1100px){.ch6-row2{grid-template-columns:1fr}}'
      + '.ch6-say div{display:grid;grid-template-columns:46px 22px minmax(0,1fr) auto;gap:6px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--line);font-size:13px}'
      + '.ch6-say div:last-child{border-bottom:0}.ch6-say span{color:var(--faint);font-size:12px}.ch6-say em{font-style:normal;color:var(--muted);font-size:11.5px;white-space:nowrap}.ch6-say em.ok{color:var(--ok)}.ch6-say em.no{color:var(--bad)}'
      + '.ch6-sty{display:flex;height:12px;border-radius:6px;overflow:hidden;margin:6px 0 10px;background:var(--soft)}.ch6-sty i{display:block;height:100%}'
      + '.ch6-styk{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12.5px;color:var(--muted)}.ch6-styk b{color:var(--ink)}.ch6-styk i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:4px}'
      // ③ 등번호 strip
      + '.sh-grid.ch6-nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px}'
      + '.ch6-nums .sh-tile{display:flex;flex-direction:column;align-items:center;gap:1px;padding:7px 4px 6px;min-height:0;background:var(--soft);border:1px solid transparent;border-radius:8px}'
      + '.ch6-nums .sh-tile .face{display:none}.sh-grid.ch6-nums .sh-tile>b{position:static;opacity:1;font-size:20px;font-weight:900;line-height:1.1;color:var(--ink)}.sh-grid.ch6-nums .sh-tile>span{font-weight:600}'
      + '.ch6-nums .sh-tile>span{font-size:11.5px;color:var(--muted);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.ch6-nums .sh-tile>small{font-size:10.5px;color:var(--faint)}.ch6-nums .sh-tile.ch6-st{border-color:rgba(var(--acc-rgb),.45)}.ch6-nums .sh-tile{position:relative}.ch6-nums .sh-tile.cursed::after{content:"\\1F47B";top:4px;right:5px;font-size:11px;opacity:.8}.ch6-nums .sh-tile.ch6-st>b{color:var(--acc)}'
      + '.sh-grid.ch6-nums .sh-tile.ch6-st>b{color:var(--acc)}.ch6-nums .sh-tile.on{background:rgba(var(--acc-rgb),.14);border-color:var(--acc)}.ch6-nums .sh-tile.vacant{opacity:.55}'
      + '.ch6-shl{display:flex;gap:8px;margin-top:10px}.ch6-shl button{flex:1;display:flex;justify-content:space-between;background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:7px 10px;font-size:13px;color:var(--ink)}.ch6-shl small{color:var(--muted)}'
      // ④ 팬 광장
      + '.ch6-fan{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:10px;align-items:start}.ch6-fan>.card,.ch6-fan>.stack>.card{margin:0}.ch6-fan>.stack{display:flex;flex-direction:column;gap:10px}'
      + '@media (max-width:1100px){.ch6-fan{grid-template-columns:1fr}}'
      + '.ch6-temp{display:grid;grid-template-columns:130px minmax(0,1fr);gap:16px;align-items:center}'
      + '.ch6-temp .big{font-size:46px;font-weight:900;line-height:1}.ch6-temp .big small{font-size:14px;color:var(--faint);font-weight:600}'
      + '.ch6-temp .lab{font-size:13px;font-weight:700;margin-top:4px}.ch6-temp .lab.up{color:var(--ok)}.ch6-temp .lab.dn{color:var(--bad)}'
      + '.ch6-tbar{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--bad),var(--warn) 45%,var(--ok));position:relative;margin:6px 0 10px}.ch6-tbar i{position:absolute;top:-4px;width:4px;height:16px;margin-left:-2px;background:var(--ink);border-radius:2px}'
      + '.ch6-src{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ch6-src div{background:var(--soft);border-radius:7px;padding:6px 8px;font-size:11.5px;color:var(--muted);min-width:0}.ch6-src b{display:block;color:var(--ink);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ch6-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}.ch6-tags span{font-size:12px;color:var(--acc);background:rgba(var(--acc-rgb),.1);padding:2px 8px;border-radius:999px}'
      + '.ch6-more{margin-top:10px}.ch6-more>summary{cursor:pointer;font-size:12.5px;color:var(--muted)}.ch6-more .card{margin:8px 0 0;border:0;padding:0;background:none}'
      + '.ch6-feed .sns-me{margin-bottom:8px}.ch6-fk{display:flex;gap:5px;margin:-2px 0 6px}.ch6-fk button{font-size:12px;padding:3px 10px;border-radius:999px}.ch6-fk button.on{border-color:var(--acc);color:var(--acc)}'
      + '.ch6-feed .ch6-fl>div{display:grid;grid-template-columns:24px minmax(0,1fr) auto;gap:8px;align-items:start;padding:7px 0;border-bottom:1px solid var(--line);font-size:13px;line-height:1.45}'
      + '.ch6-feed .ch6-fl>div:last-child{border-bottom:0}.ch6-feed .ch6-fl b{font-weight:700;margin-right:6px}.ch6-feed .ch6-fl em{font-style:normal;color:var(--faint);font-size:11.5px;margin-right:6px}'
      + '.ch6-feed .ch6-fl u{text-decoration:none;color:var(--faint);font-size:11.5px;white-space:nowrap}.ch6-feed .ch6-fl .mine{color:var(--acc)}'
      + '.ch6-feed[data-f="fan"] .ch6-fl>div:not([data-k="fan"]),.ch6-feed[data-f="opp"] .ch6-fl>div:not([data-k="opp"]),.ch6-feed[data-f="off"] .ch6-fl>div:not([data-k="off"]),.ch6-feed[data-f="me"] .ch6-fl>div:not([data-k="me"]){display:none}'
      + '.ch6-totw{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.ch6-totw span{background:var(--soft);border-radius:6px;padding:4px 8px;font-size:12.5px}.ch6-totw span b{color:var(--acc);margin-right:4px}'
      + '.ch6-totw button{margin-left:auto;font-size:12px}'
      + '.ch6-vstrip{display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;color:var(--muted);background:var(--soft);border-radius:9px;padding:8px 12px;margin-bottom:10px}.ch6-vstrip b{color:var(--ink);font-size:14px;margin-right:3px}';
    document.head.appendChild(c);
  }

  // ① the rail beside the paper: 차례 from the paper's own page tabs, then the other rooms
  function rail(host, d, o) {
    css(); if (!host) return; var R = host.querySelector('[data-ch6rail]'); if (!R) return; o = o || {};
    var tabs = [].slice.call(host.querySelectorAll('.card.paper .bk-tabs button'));
    var toc = tabs.length ? '<div class="ch6-rc ch6-toc"><h4>이번 호 차례</h4>' + tabs.map(function (b, i) {
      var t = (b.textContent || '').trim(); return '<button type="button" data-ch6toc="' + i + '" class="' + (b.classList.contains('on') ? 'on' : '') + '">' + Y.esc(t.replace(/^🗞\s*/, '')) + '<small>' + (/AI/.test(t) ? 'AI' : b.classList.contains('on') ? '지금' : '') + '</small></button>';
    }).join('') + '</div>' : '';
    var go = function (attr, label, sub, hot) { return '<button type="button" ' + attr + '>' + label + '<small class="' + (hot ? 'hot' : '') + '">' + sub + '</small></button>'; };
    var links = go('data-v6tab="club"', '🎙️ 기자회견', o.press ? '열림 · 질문 ' + o.press : '기록 보기', !!o.press)
      + go('data-v6tab="fans"', '📣 팬 광장', o.votes ? '투표 ' + o.votes + '개' : '팬 온도 ' + (o.temp != null ? o.temp : '–'), !!o.votes)
      + (o.docu ? go('data-ch6docu="1"', '🎬 시즌 다큐', 'AI 다큐', false) : '')
      + go('data-v6tab="@report"', '📊 시즌 결산', '기록실', false);
    R.innerHTML = toc + '<div class="ch6-rc"><h4>신문 밖 이야기</h4><div class="ch6-go">' + links + '</div></div>';
  }
  function syncToc(host) { var R = host && host.querySelector('.ch6-toc'); if (!R) return; var tabs = [].slice.call(host.querySelectorAll('.card.paper .bk-tabs button')); [].slice.call(R.querySelectorAll('button')).forEach(function (b, i) { var on = tabs[i] && tabs[i].classList.contains('on'); b.classList.toggle('on', !!on); var s = b.querySelector('small'); if (s && !/AI/.test(s.textContent)) s.textContent = on ? '지금' : ''; }); }

  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return; var b;
    if ((b = t.closest('[data-ch6toc]'))) { var host = b.closest('[id^="view-"]'), tabs = host ? [].slice.call(host.querySelectorAll('.card.paper .bk-tabs button')) : [], x = tabs[+b.getAttribute('data-ch6toc')]; if (x) { x.click(); setTimeout(function () { syncToc(host); }, 30); var p = host.querySelector('.card.paper'); if (p && p.getBoundingClientRect().top < 0) p.scrollIntoView({ block: 'start' }); } return; }
    if (t.closest('.card.paper .bk-tabs button, .card.paper .bk-nav button')) { var h2 = t.closest('[id^="view-"]'); setTimeout(function () { syncToc(h2); }, 30); }
    if ((b = t.closest('[data-ch6docu]'))) { var dv = document.getElementById('ch6Docu'); if (dv) { dv.classList.toggle('on'); if (dv.classList.contains('on')) dv.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } return; }
    if ((b = t.closest('[data-ch6ai]'))) { var ab = document.getElementById('ch6AiBox'); if (ab) { var on = !ab.classList.contains('on'); ab.classList.toggle('on', on); b.setAttribute('aria-expanded', on ? 'true' : 'false'); try { localStorage.setItem('yagobi.v6.aibox', on ? '1' : ''); } catch (x2) { } } return; }
    if ((b = t.closest('[data-ch6f]'))) { var f = b.closest('.ch6-feed'); if (f) { f.setAttribute('data-f', b.getAttribute('data-ch6f')); [].slice.call(f.querySelectorAll('[data-ch6f]')).forEach(function (x) { x.classList.toggle('on', x === b); }); } return; }
    if ((b = t.closest('[data-ch6copy]'))) { var txt = b.getAttribute('data-ch6copy') || ''; try { navigator.clipboard.writeText(txt); b.querySelector('small').textContent = '복사했어요'; } catch (x3) { } return; }
  });

  Y.mods.club6 = { css: css, rail: rail, syncToc: syncToc };
})();
