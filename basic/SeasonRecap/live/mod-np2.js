/* 야고비 6 · 클럽하우스 › 신문 1면 다듬기 (np2-v1, 2026-12-10, jacob card "①–⑥ 전부", "⑥도 최대한 6에")
 * Learned from the 12-10 idea pack (FM 스포츠 데일리 A/B/C), rebuilt on the paper we already draw:
 *  ① the AI bar and the yellow 해설진 채점 box leave the page top: the AI bar sits small in the tool row,
 *    the pundit result and the last match become the two 'ears' beside the masthead, and one meta line
 *    under it says date · season · who wrote it (AI 편집국 / 야고비 편집국). The purple AI tag by the headline goes.
 *  ② 1면 spotlight under the byline: both crests + score, and the match's best-rated man (face, rating, minutes, G/A)
 *    from the match review (YG.matchReview). No spotlight when that match has no player ratings.
 *  ③ '숫자로 보는 {club}' rows regrouped: 득점/실점 big · form stamps · home/away bar · the rest as rows · best/worst day.
 *  ④ NEXT MATCH stamp at the end of the article (click → 매치센터 다음 경기).
 *  ⑤ names in the article: our players (data-pid → the player card) and rival / next-opponent clubs (→ 라이벌 · 다음 경기).
 *     First mention per name only. A small card shows on hover; nothing pops up by itself.
 *  ⑥ look picker at the top right: 기본 · 타블로이드 · 다크 (localStorage yagobi.v6.paperlook), current = 기본.
 * Only touches the paper's DOM after app.js drew it (renderStory / openPaper). Loaded the first time the paper shows;
 * nothing runs in-match. Numbers come from the data app.js already has (recent, next, table, squad, matchReview).
 */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || Y.mods.np2)return;
var KEY = 'yagobi.v6.paperlook',LOOKS =[['base','기본'],['tab','타블로이드'],['dark','다크']];
function esc(s){return Y.esc ? Y.esc(s):String(s == null ? '':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function cn(n){return Y.cleanName ? Y.cleanName(n || ''):String(n || '');}
function look(){try{var v = localStorage.getItem(KEY);return v === 'tab' || v === 'dark' ? v:'base';}catch(e){return 'base';}}
function md(dt) { dt = String(dt || ''); return dt.length >= 10 ? (+dt.slice(5, 7)) + '.' + (+dt.slice(8, 10)) : ''; }
  function LG() { try { return window.YG_LG ? window.YG_LG() : null; } catch (e) { return null; } }
  function crest(id) { var L = LG(); return L && L.clubLogo && id != null ? L.clubLogo(id) : ''; }
  function mine(d) { return (d.table || []).filter(function (t) { return t.mine; })[0] || null; }
  function rankOf(d, team) { var T = d.table || [], i; for (i = 0; i < T.length; i++) if (cn(T[i].team) === cn(team)) return T[i].pos || i + 1; return null; }
  function resKo(r) { return r === 'W' ? '승' : r === 'L' ? '패' : r === 'D' ? '무' : ''; }
  function rival(d, t) { try { var r = Y.rivalOf ? Y.rivalOf(d, t) : null; return r && r.tier && r.tier !== 'area' ? r : null; } catch (e) { return null; } }
  var TIER = { derby: '지역 더비', fm: 'FM 라이벌', born: '야고비가 만든 라이벌' };

  function css() {
    if (document.getElementById('np2-css')) return; var c = document.createElement('style'); c.id = 'np2-css';
    c.textContent = ''
      // tool row: AI bar (small) · look picker · 크게 보기, right of the page tabs
      + '.paper.np2 .np2-tools{position:absolute;right:14px;top:10px;z-index:3;display:flex;align-items:center;gap:6px}'
      + '.paper.np2:not(:has(.bk-tabs)){padding-top:50px}'   // np2-solo-v1 (night check 12-28): a one-page paper has no tab row, so the look picker lay on the masthead's right box
      + '.pp-ov .paper.np2 .np2-tools{right:58px}.paper.np2>.pp-zoom{display:none}.paper.np2 .np2-tools .pp-zoom{position:static;display:inline-block;white-space:nowrap}'
      + '.paper.np2 .book .bk-tabs{margin-top:36px}'   // np2-row-v1 (jacob 12-11: AI 칩 · 모양 고르기가 탭 줄을 덮고 지난 호가 밀림): the tools get their own row above the tabs
      + '.np2-tools .aip-bar{margin:0;padding:3px 4px 3px 8px;border-radius:999px;gap:6px;font-size:12px;max-width:360px;min-height:0;flex-wrap:nowrap;white-space:nowrap;/* ai-bar-one-v1: one line, never drops onto the tab row */background:rgba(0,0,0,.05);border:1px solid rgba(0,0,0,.12)}'
      + '.np2-tools .aip-bar .aip-st{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px;color:var(--uin15, #4a4134)}'
      + '.np2-tools .aip-bar .aip-st.none{display:none}.np2-tools .aip-bar .aip-go{padding:3px 9px;font-size:12px;border-radius:999px;white-space:nowrap}'
      + '.np2-pick{display:flex;gap:2px;padding:2px;border-radius:999px;border:1px solid var(--uin33, #cfc4ab);background:rgba(255,255,255,.55)}'
      + '.np2-pick button{border:0;background:transparent;color:var(--uin18, #5b5246);font:inherit;font-size:12px;font-weight:700;padding:3px 9px;border-radius:999px;cursor:pointer;white-space:nowrap}'
      + '.np2-pick button.on{background:var(--uin9, #1f1a14);color:var(--uin38, #f3eee2)}'
      // ① ears + meta
      + '.paper .np2-ears{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px;border-bottom:3px double currentColor;padding-bottom:7px;margin-bottom:6px}'
      + '.paper .np2-ears .pp-mast{border:0;margin:0;padding:0;justify-content:center}.paper .np2-ears .pp-mast b{font-size:30px;white-space:nowrap;border:0;padding:0}.paper .np2-ears .pp-mast::after,.paper .np2-ears .pp-mast b::after{display:none}'
      + '.np2-ear{font-size:12px;line-height:1.4;border:1px solid rgba(0,0,0,.22);padding:4px 8px;justify-self:start;max-width:260px;min-width:0}'
      + '.np2-ear>small{display:block;font-size:11px;font-weight:800;letter-spacing:.03em;opacity:.7}.np2-ear.r{justify-self:end;text-align:right}'
      + '.np2-ear b{font-variant-numeric:tabular-nums}'
      + '.np2-meta{display:flex;justify-content:center;flex-wrap:wrap;gap:4px 10px;font-size:12px;color:var(--uin18, #5b5246);margin:0 0 10px}'
      // ② spotlight
      + '.np2-pend{margin:0 0 8px;padding:7px 12px;border:1px dashed rgba(0,0,0,.35);background:rgba(var(--uic3_17_2r, 255, 196, 0), .14);font-size:13px;line-height:1.4}.np2-pend b{font-weight:800;margin-right:4px}'
      + '.np2-spot{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center;border:1px solid rgba(0,0,0,.16);background:rgba(0,0,0,.035);padding:9px 14px;margin:8px 0 14px}'
      + '.np2-sc{display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;white-space:nowrap}.np2-sc em{font-style:normal;font-size:24px;font-variant-numeric:tabular-nums;padding:0 2px}'
      + '.np2-sc .logo{width:24px;height:24px;object-fit:contain}'
      + '.np2-mom{display:flex;align-items:center;gap:12px;border-left:1px solid rgba(0,0,0,.16);padding-left:14px;min-width:0;cursor:pointer}'
      + '.np2-mom .np2-f{width:54px;height:54px;border-radius:50%;object-fit:cover;flex:none;background:rgba(0,0,0,.06)}.np2-mom span.np2-f{display:grid;place-items:center;font-weight:800}'
      + '.np2-mom div{min-width:0}.np2-mom i{display:block;font-style:normal;font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--uic1_10_2, #b3261e)}'
      + '.np2-mom b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.np2-mom small{font-size:12px;color:var(--uin18, #5b5246)}'
      + '.np2-rt{font-size:21px;font-weight:900;color:#fff;border-radius:6px;padding:3px 10px;font-variant-numeric:tabular-nums;background:var(--uic5_10_1, #1f7a4d)}.np2-rt.m{background:var(--uic3_11_1, #7a6a1f)}'
      + '.np2-tape{display:none}.paper.np2-tab .np2-tape{display:flex;gap:2px;margin:-6px 0 12px}.np2-tape span{flex:1;min-width:0;text-align:center;font-size:12px;font-weight:800;color:#fff;padding:4px 2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}'
      // ③ numbers box
      + '.paper aside.pp-box.np2b{display:flex;flex-direction:column;gap:10px}.paper aside.pp-box.np2b div{display:block;border:0;padding:0;margin:0;flex-direction:row}.paper aside.pp-box.np2b b{font-size:13px}.paper aside.pp-box.np2b span{font-size:12px}'
      + '.paper aside.pp-box.np2b .np2-k2{display:grid!important;grid-template-columns:1fr 1fr;gap:8px}.paper aside.pp-box.np2b .np2-k2>div{border:1px solid rgba(0,0,0,.18);padding:7px 4px;text-align:center}'
      + '.paper aside.pp-box.np2b .np2-k2 small{display:block;font-size:11.5px;color:#5b5246}.paper aside.pp-box.np2b .np2-k2 b{display:block;font-size:26px;line-height:1.15;font-weight:900;font-variant-numeric:tabular-nums}'
      + '.paper aside.pp-box.np2b .np2-fm{display:flex!important;align-items:center;gap:4px;flex-wrap:wrap}.paper aside.pp-box.np2b .np2-fm i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;color:#fff}'
      + '.paper aside.pp-box.np2b .np2-fm i.np2-w{background:#1f7a4d}.paper aside.pp-box.np2b .np2-fm i.np2-l{background:#b3261e}.paper aside.pp-box.np2b .np2-fm i.np2-d{background:#6b7280}.paper aside.pp-box.np2b .np2-fm small{margin-left:4px;font-size:11.5px;color:#5b5246}'
      + '.paper aside.pp-box.np2b .np2-ha{font-size:12px}.paper aside.pp-box.np2b .np2-ha p{display:flex;justify-content:space-between;margin:0 0 3px;font-size:12px;color:inherit}.paper aside.pp-box.np2b .np2-ha u{display:flex;height:8px;text-decoration:none}.paper aside.pp-box.np2b .np2-ha u s{display:block;height:8px}'
      + '.paper aside.pp-box.np2b .np2-ha u s:first-child{background:#1f7a4d}.paper aside.pp-box.np2b .np2-ha u s:last-child{background:#9aa0a6}'
      + '.paper aside.pp-box.np2b .np2-tb>div{display:flex;justify-content:space-between;gap:8px;padding:4px 0;border-bottom:1px dotted rgba(0,0,0,.25);font-size:13px}.paper aside.pp-box.np2b .np2-tb>div span{color:#5b5246}.paper aside.pp-box.np2b .np2-tb>div b{text-align:right}'
      + '.paper aside.pp-box.np2b .np2-bw{display:grid!important;grid-template-columns:1fr 1fr;gap:6px}.paper aside.pp-box.np2b .np2-bw>div{padding:6px 8px;font-size:12px}.paper aside.pp-box.np2b .np2-bw small{display:block;color:#5b5246;font-size:11.5px}.paper aside.pp-box.np2b .np2-bw b{display:block;font-size:13px;word-break:keep-all}'
      + '.paper aside.pp-box.np2b .np2-bw .np2-g{background:rgba(31,122,77,.12);border-left:3px solid #1f7a4d}.paper aside.pp-box.np2b .np2-bw .np2-x{background:rgba(179,38,30,.1);border-left:3px solid #b3261e}'
      // xi-box-v1 (jacob 12-11 '오른쪽 밑 포메넣을까 평점나오게해서'): the last match's shape with ratings under 숫자로 보는
      + '.paper aside.pp-box.np2b .np2-xi{margin-top:12px;padding-top:8px;border-top:2px solid currentColor}.np2-xi .shp6{display:flex;flex-direction:column;gap:6px}.np2-xi .mxg-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:2px 8px}.np2-xi .mxg-h b{font-size:13px;font-weight:900}.np2-xi .mxg-h small{font-size:12px;opacity:.75;white-space:nowrap}'
      + '.np2-xi .mx-pitch{height:330px!important;min-height:0;border-radius:4px}.np2-xi .mx-p{width:60px;transform:translate(-50%,-50%);gap:2px}.np2-xi .mx-p .mx-f{width:auto;height:auto;margin:0}.np2-xi .mx-p .mx-f .face,.np2-xi .mx-p .mx-f .initials,.np2-xi .mx-p .mx-f img{display:none}'
      + '.np2-xi .mx-p .mx-r{position:static;transform:none;display:inline-block;font-size:12px;padding:2px 6px;white-space:nowrap}.np2-xi .mx-p .mx-r.t-o{background:var(--uin18, #475569)}.np2-xi .mx-p .mx-t{max-width:60px;padding:1px 3px}.np2-xi .mx-p .mx-t b{display:block;max-width:56px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}.np2-xi .mx-p .mx-t small{display:none}.np2-xi .mx-p .mx-pos{display:none}.np2-xi .mx-p .mx-t{background:rgba(var(--uin6r, 10, 14, 12), .62);border-radius:3px}.np2-xi .mx-p .mx-t b{color:#fff}.np2-xi .mxg-h{display:block!important}.np2-xi .mxg-h b,.np2-xi .mxg-h small{display:block!important;white-space:normal!important}'
      + '.np2-xi .mx-p[data-on]::after{content:\'↺ \' attr(data-on);font-size:11px;font-weight:700;color:#fff;line-height:1;text-shadow:0 1px 2px rgba(0,0,0,.7);white-space:nowrap}'
      // ④ next stamp
      + '.np2-next{margin:14px 0 2px;border:2px solid currentColor;padding:7px 12px;display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px 12px;transform:rotate(-.6deg);cursor:pointer;max-width:100%}'
      + '.np2-next>i{font-style:normal;font-size:11px;font-weight:900;letter-spacing:.08em;background:var(--uin9, #1f1a14);color:var(--uin38, #f3eee2);padding:2px 6px}.np2-next b{font-size:15px}.np2-next small{font-size:12px;color:var(--uin18, #5b5246)}'
      // ⑤ names
      + '.np2-n{border-bottom:1.5px dotted currentColor;cursor:pointer;font-weight:650}.np2-n:hover{background:rgba(var(--uic2_15_2r, 245, 158, 11), .2)}'
      + '.np2-card{position:fixed;z-index:9000;pointer-events:none;background:var(--uin8, #16181d);color:var(--uin37, #e8e8ea);border:1px solid var(--uin13, #333);border-radius:10px;padding:9px 12px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 24px rgba(0,0,0,.4);font-size:13px;width:280px}'
      + '.np2-card .np2-cf{width:42px;height:42px;border-radius:50%;object-fit:cover;flex:none}.np2-card .logo{width:36px;height:36px;object-fit:contain;flex:none}.np2-card b{display:block;font-size:14px}.np2-card u{display:block;text-decoration:none;color:var(--uic3_16_1, #f5b041);font-weight:700;margin-top:3px;font-size:12px}'
      // ⑥ tabloid
      + '.paper.np2-tab{background:#faf7f0}'
      + '.paper.np2-tab .np2-ears{background:#7c1921;color:#fff;border-bottom:0;padding:9px 12px;margin-bottom:0}'
      + '.paper.np2-tab .np2-ears .pp-mast b{color:#fff;font-style:italic;font-weight:900;letter-spacing:-.5px}'
      + '.paper.np2-tab .np2-ear{border-color:rgba(255,255,255,.4);color:#fff}.paper.np2-tab .np2-ear>small{opacity:.85}'
      + '.paper.np2-tab .np2-meta{background:#111;color:#eee;padding:5px;margin-bottom:12px}'
      + '.paper.np2-tab .bk-page>h2{font-size:31px;font-weight:900;letter-spacing:-.8px;line-height:1.2}'
      + '.paper.np2-tab .pp-kick{background:#7c1921;color:#fff;padding:1px 7px}'
      + '.paper.np2-tab .pp-body blockquote{background:#111;color:#f2f2f2;border-left:4px solid #c9a106;font-style:normal}.paper.np2-tab .pp-body blockquote cite{color:#c8c8c8}'
      + '.paper.np2-tab .np2-spot{background:#fff;border:2px solid #111}.paper.np2-tab .np2-mom i{color:#7c1921}'
      + '.paper.np2-tab .bk-page>.pp-mast{background:#7c1921;color:#fff;padding:6px 10px;border-bottom:0}.paper.np2-tab .bk-page>.pp-mast b{color:#fff;font-style:italic}.paper.np2-tab .bk-page>.pp-mast span{color:#f1d6d6}'
      // ⑥ dark reader: the page is flipped light↔dark in one go (pictures flipped back), so every page and every
      // special edition stays readable without a rule per box; the accent stays warm.
      + '.paper.np2-dark{filter:invert(.9) hue-rotate(180deg) contrast(.96)}'
      + '.paper.np2-dark :is(img,svg image,span.initials){filter:invert(1) hue-rotate(180deg)}'
      + '.paper.np2-dark :is(.np2-rt,.np2-tape span,.np2-fm i,.np2-tools .aip-go,.pp-rate b.r,.np-badge){filter:invert(1) hue-rotate(180deg)}'
      // narrow: ears under the masthead, spotlight stacks
      + '@container (max-width: 760px){.paper .np2-ears{grid-template-columns:1fr 1fr}.paper .np2-ears>.np2-mid{grid-column:1/-1;order:-1}.np2-ear.r{justify-self:end}.np2-spot{grid-template-columns:1fr auto}.np2-sc{grid-column:1/-1}.np2-mom{border-left:0;padding-left:0}}'
      + '.paper.np2{container-type:inline-size}';
    document.head.appendChild(c);
  }

  // ── ① ears + meta ─────────────────────────────────────────────────────────
  function pundit(hit) { var hb = hit.querySelector('b'), hs = hit.querySelector('span'); var who = hs ? hs.textContent.replace(/^\s*🎯?\s*/, '') : ''; return '<div class="np2-ear r" title="' + esc((hb ? hb.textContent : '') + ' · ' + who) + '"><small>해설진 채점</small>' + esc(who) + '</div>'; }
  function ears(d, page, first) {
    var hit = first ? page.querySelector('.np-colhit') : null, have = page.querySelector('.np2-ears');
    if (have) { if (hit) { var r0 = have.querySelector('.np2-ear.r'); var t0 = document.createElement('div'); t0.innerHTML = pundit(hit); hit.remove(); if (r0) r0.replaceWith(t0.firstChild); else have.appendChild(t0.firstChild); } return; }
    var mast = page.querySelector(':scope > .pp-mast'); if (!mast) return;
    var g = (d.recent || [])[0];
    var L = g ? '<div class="np2-ear"><small>지난 경기</small>' + (g.home ? '홈' : '원정') + ' · ' + esc(g.opp) + ' <b>' + g.gf + '-' + g.ga + '</b> ' + resKo(g.res) + '</div>' : '<div></div>';
    var R = '<div></div>';
    if (hit) { R = pundit(hit); hit.remove(); }
    else { var st = d.status || {}; if (st.position && +st.played > 0) R = '<div class="np2-ear r"><small>' + esc(d.division || '리그') + '</small><b>' + st.position + '위</b> · 승점 ' + (st.points || 0) + '</div>'; }
    var sp = mast.querySelector('span'), when = sp ? sp.textContent : '';
    var ai = !!page.querySelector('.ai-badge') || /AI 칼럼니스트/.test((page.querySelector('.pp-by') || {}).textContent || '');
    [].forEach.call(page.querySelectorAll(':scope > h2 .ai-badge, :scope > .pp-kick .ai-badge'), function (b) { b.remove(); });
    var box = document.createElement('div'); box.className = 'np2-ears'; box.innerHTML = L + '<div class="np2-mid"></div>' + R;
    mast.parentNode.insertBefore(box, mast); box.querySelector('.np2-mid').appendChild(mast); if (sp) sp.remove();
    var meta = document.createElement('div'); meta.className = 'np2-meta';
    meta.innerHTML = when.split(' · ').filter(Boolean).map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('<span>·</span>') + '<span>·</span><span>' + (ai ? 'AI 편집국 발행' : '야고비 편집국 발행') + '</span>';
    box.after(meta);
  }

  // np-pend-v1 (jacob 12-10: after full time the paper still showed the match before): FM's results list only takes in the match just
  // played on a later read, so until then the paper says the new one is being written and that this is the last issue.
  function pend(d, page) {
    var o = page.querySelector('.np2-pend'); if (o) o.remove();
    var lm = d.liveMatch && d.liveMatch.match; if (!lm || !(lm.done || /^FullTime$/i.test(String(lm.period || '')))) { var w = Y.npWant ? Y.npWant(d) : null; if (!w) return; lm = { done: 1, date: w.day, mineHome: true, home: d.club, away: w.opp, hs: w.gf, as: w.ga }; }   // np-wait-v1: FT match kept after the live data is gone
    var day = String(lm.date || d.gameDate || '').slice(0, 10), r = (d.recent || [])[0]; if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
    if (r && String(r.date || '').slice(0, 10) >= day) return;
    var same = function (a, b) { a = String(a || '').replace(/\s+/g, ''); b = String(b || '').replace(/\s+/g, ''); return !!a && !!b && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0); };
    var mh = lm.mineHome != null ? !!lm.mineHome : same(lm.home, d.club); if (lm.mineHome == null && mh === same(lm.away, d.club)) return;
    var gf = +(mh ? lm.hs : lm.as) || 0, ga = +(mh ? lm.as : lm.hs) || 0, opp = mh ? lm.away : lm.home;
    var b = document.createElement('div'); b.className = 'np2-pend';
    b.innerHTML = '<b>' + esc(opp) + '전 ' + gf + '-' + ga + ' ' + (gf > ga ? '승' : gf < ga ? '패' : '무') + '</b> 신문은 지금 쓰는 중이에요 · 아래는 지난 호예요';
    var at = page.querySelector(':scope > .np2-ears') || page.firstElementChild; if (at) at.parentNode.insertBefore(b, at); else page.appendChild(b);
  }

  // ── ② spotlight (+ tabloid rating tape) ─────────────────────────────────────
  function bestOf(d) {
    var g = (d.recent || [])[0]; if (!g || !Y.matchReview) return null;
    var mr = null; try { mr = Y.matchReview(d, g.date, g); } catch (e) { mr = null; }
    if (!mr || !mr.rows || !mr.rows.length) return null;
    var rows = mr.rows.map(function (q) { return q.x; }).filter(function (x) { return x && x.r && (x.m == null || x.m >= 20); });
    return rows.length ? { g: g, best: rows[0], rows: rows } : null;
  }
  function spot(d, page) {
    if (page.querySelector('.np2-spot')) return; var by = page.querySelector(':scope > .pp-by') || page.querySelector(':scope > .pp-sub'); if (!by) return;
    var B = bestOf(d); if (!B) return;
    var g = B.g, x = B.best, me = mine(d), sq = {}; (d.squad || []).forEach(function (p) { sq[cn(p.name)] = p; });
    var p = sq[cn(x.n)] || {}, id = x.id != null ? x.id : p.id;
    var us = '<span>' + crest(me && me.logo) + ' ' + esc(d.club) + '</span>', them = '<span>' + esc(g.opp) + ' ' + crest(g.logo) + '</span>';
    var sc = g.home ? us + '<em>' + g.gf + ' - ' + g.ga + '</em>' + them : them + '<em>' + g.ga + ' - ' + g.gf + '</em>' + us;
    var bits = [Y.posName ? Y.posName(x.pos) || x.pos : x.pos, x.m ? x.m + '분' : '', x.g ? x.g + '골' : '', x.a ? x.a + '도움' : ''].filter(Boolean).join(' · ');
    var el = document.createElement('div'); el.className = 'np2-spot';
    el.innerHTML = '<div class="np2-sc">' + sc + '</div><div class="np2-mom" data-pid="' + esc(p.name || x.n) + '">' + (Y.faceHtml ? Y.faceHtml(id, x.n, 'np2-f', 'me') : '') + '<div><i>경기 최고 평점</i><b>' + esc(cn(x.n)) + '</b><small>' + esc(bits) + '</small></div></div><span class="np2-rt' + (x.r < 7 ? ' m' : '') + '">' + (+x.r).toFixed(1) + '</span>';
    by.after(el);
    var tape = document.createElement('div'); tape.className = 'np2-tape';
    tape.innerHTML = B.rows.slice(0, 8).map(function (r) { var l = Math.max(18, Math.min(52, 18 + (8.6 - r.r) * 13)); return '<span data-pid="' + esc((sq[cn(r.n)] || {}).name || r.n) + '" style="background:hsl(150,48%,' + l.toFixed(0) + '%)" title="' + esc(cn(r.n)) + ' ' + (+r.r).toFixed(1) + '">' + esc(Y.lastName ? Y.lastName(r.n) : r.n) + ' ' + (+r.r).toFixed(1) + '</span>'; }).join('');
    el.after(tape);
  }

  // ── ③ numbers box ─────────────────────────────────────────────────────────
  function xiHtml(d) {
    var g = d && (d.recent || [])[0]; if (!g || !Y.mcShapeHtml || !Y.mcStore) return '';
    var day = String(g.date || '').slice(0, 10), m = null; try { m = Y.mcStore(d).list.filter(function (r) { return r && String(r.date || '').slice(0, 10) === day; })[0]; } catch (e) { m = null; }
    if (!m) return ''; var mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, h = Y.mcShapeHtml(d, m, mh); if (!h) return '';
    return '<div class="np2-xi">' + h.replace('우리 포메이션 · 지금 평점', '지난 경기 평점 · ' + esc(g.opp) + '전') + '</div>';
  }
  function box(page, d) {
    var a = page.querySelector('aside.pp-box'); if (!a || a.classList.contains('np2b')) return;
    var h = a.querySelector('h4'); if (!h || !/숫자로 보는/.test(h.textContent)) return;
    var R = {}, order = [];
    [].forEach.call(a.querySelectorAll(':scope > div'), function (r) { var s = r.querySelector('span'), b = r.querySelector('b'); if (!s || !b) return; var k = s.textContent.trim(); R[k] = b.textContent.trim(); order.push(k); });
    if (order.length < 4) return;
    var used = {}, take = function (k) { used[k] = 1; return R[k]; };
    var big = function (k) { var v = take(k) || ''; var m = v.match(/^(\d+)\s*골?\s*(?:\((.*)\))?/); return '<div><small>' + esc(k) + '</small><b>' + esc(m ? m[1] : v) + '</b><small>' + esc(m && m[2] ? m[2] : '') + '</small></div>'; };
    var out = h.outerHTML;
    if (R['득점'] != null && R['실점'] != null) out += '<div class="np2-k2">' + big('득점') + big('실점') + '</div>';
    if (R['최근 흐름'] != null) { var f = take('최근 흐름').split(/\s+/).filter(Boolean); out += '<div class="np2-fm">' + f.map(function (t) { return '<i class="np2-' + (t === '승' ? 'w' : t === '패' ? 'l' : 'd') + '">' + esc(t) + '</i>'; }).join('') + '<small>최근 ' + f.length + '</small></div>'; }
    var ha = R['홈 / 원정 승점'], hm = ha && ha.match(/(\d+)\D+(\d+)/);
    if (hm) { take('홈 / 원정 승점'); var hv = +hm[1], av = +hm[2], tot = Math.max(1, hv + av); out += '<div class="np2-ha"><p><span>홈 <b>' + hv + '점</b></span><span>원정 <b>' + av + '점</b></span></p><u><s style="width:' + (hv * 100 / tot).toFixed(1) + '%"></s><s style="width:' + (av * 100 / tot).toFixed(1) + '%"></s></u></div>'; }
    var best = R['최고의 날'] != null ? take('최고의 날') : null, worst = R['잊고 싶은 날'] != null ? take('잊고 싶은 날') : null;
    var rest = order.filter(function (k) { return !used[k]; });
    if (rest.length) out += '<div class="np2-tb">' + rest.map(function (k) { return '<div><span>' + esc(k) + '</span><b>' + esc(R[k]) + '</b></div>'; }).join('') + '</div>';
    if (best || worst) out += '<div class="np2-bw">' + (best ? '<div class="np2-g"><small>최고의 날</small><b>' + esc(best.replace(/(\d)-(\d)/g, '$1\u2011$2')) + '</b></div>' : '') + (worst ? '<div class="np2-x"><small>잊고 싶은 날</small><b>' + esc(worst.replace(/(\d)-(\d)/g, '$1\u2011$2')) + '</b></div>' : '') + '</div>';
    try { out += xiHtml(d); } catch (e) { }
    a.innerHTML = out; a.classList.add('np2b');
  }

  // ── ④ next stamp ─────────────────────────────────────────────────────────
  function next(d, page) {
    var body = page.querySelector('.pp-body'), n = (d.next || [])[0]; if (!body || !n || body.querySelector('.np2-next')) return;
    var rk = rankOf(d, n.opp), m = (n.meetings || []).slice(-1)[0];
    var el = document.createElement('div'); el.className = 'np2-next'; el.setAttribute('data-np2go', 'game'); el.title = '매치센터에서 다음 경기 보기';
    el.innerHTML = '<i>NEXT MATCH</i><b>' + (n.home ? '홈' : '원정') + ' · ' + esc(n.opp) + (rk ? ' (' + rk + '위)' : '') + '</b><small>' + esc([md(n.date), n.comp && n.comp !== d.division ? n.comp : '', m ? '지난 맞대결 ' + (m.home ? '홈' : '원정') + ' ' + m.gf + '-' + m.ga + ' ' + resKo(m.res) : '첫 맞대결'].filter(Boolean).join(' · ')) + '</small>';
    body.appendChild(el);
  }

  // ── ⑤ names → chips ──────────────────────────────────────────────────────
  var NAMES = { k: '', list: null };
  function names(d) {
    var k = (d.club || '') + '|' + (d.gameDate || '') + '|' + ((d.squad || []).length); if (NAMES.k === k) return NAMES.list;
    var L = [], seenLast = {}, lastDup = {};
    (d.squad || []).forEach(function (p) { if (!p.name) return; var full = cn(p.name); if (full.length >= 4) L.push({ t: full, pid: p.name }); var ln = Y.lastName ? Y.lastName(p.name) : ''; if (ln && ln !== full && /^[A-Za-z][A-Za-z'\-]{3,}$/.test(ln)) { if (seenLast[ln]) lastDup[ln] = 1; seenLast[ln] = p.name; } });
    Object.keys(seenLast).forEach(function (ln) { if (!lastDup[ln]) L.push({ t: ln, pid: seenLast[ln] }); });
    var nx = (d.next || [])[0], clubs = {};
    (d.table || []).forEach(function (t) { if (t.team && !t.mine) clubs[t.team] = t.logo; }); (d.recent || []).slice(0, 6).forEach(function (g) { if (g.opp && !(g.opp in clubs)) clubs[g.opp] = g.logo; }); if (nx && nx.opp) clubs[nx.opp] = nx.logo;
    Object.keys(clubs).forEach(function (t) { if (t.length < 2) return; var r = rival(d, t); if (r) L.push({ t: t, club: t, logo: clubs[t], rv: r.tier }); else if (nx && t === nx.opp) L.push({ t: t, club: t, logo: clubs[t], nx: 1 }); });
    L.sort(function (a, b) { return b.t.length - a.t.length; });
    NAMES.k = k; NAMES.list = L; return L;
  }
  function chips(d, page) {
    if (page.querySelector('.np2-n')) return; var L = names(d); if (!L.length) return; var done = {};
    var re = new RegExp(L.map(function (x) { return x.t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|'), 'g'), by = {}; L.forEach(function (x) { if (!by[x.t]) by[x.t] = x; });
    [].forEach.call(page.querySelectorAll('.pp-body > p'), function (p) {
      var w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null), nodes = [], t; while ((t = w.nextNode())) { if (!t.parentNode.closest('.np2-n,[data-pid]')) nodes.push(t); }
      nodes.forEach(function (node) {
        var s = node.nodeValue, m, last = 0, frag = null; re.lastIndex = 0;
        while ((m = re.exec(s))) {
          var x = by[m[0]], pre = s.charAt(m.index - 1), post = s.charAt(m.index + m[0].length);
          if (!x || done[x.pid || x.club] || /[A-Za-z]/.test(pre) || /[A-Za-z]/.test(post)) continue;
          done[x.pid || x.club] = 1; frag = frag || document.createDocumentFragment();
          frag.appendChild(document.createTextNode(s.slice(last, m.index)));
          var sp = document.createElement('span'); sp.className = 'np2-n'; sp.textContent = m[0];
          if (x.pid) sp.setAttribute('data-pid', x.pid); else { sp.setAttribute('data-np2club', x.club); if (x.rv) sp.setAttribute('data-np2rv', x.rv); else sp.setAttribute('data-np2go', 'game'); }
          frag.appendChild(sp); last = m.index + m[0].length;
        }
        if (frag) { frag.appendChild(document.createTextNode(s.slice(last))); node.parentNode.replaceChild(frag, node); }
      });
    });
  }
  // the small hover card (one element, reused)
  var CARD = null;
  function cardFor(t) {
    var d = Y.state && Y.state.data; if (!d) return '';
    var pid = t.getAttribute('data-pid'), club = t.getAttribute('data-np2club');
    if (pid) {
      var p = (d.squad || []).filter(function (q) { return q.name === pid; })[0]; if (!p) return '';
      return (Y.faceHtml ? Y.faceHtml(p.id, p.name, 'np2-cf', 'me') : '') + '<div><b>' + esc(cn(p.name)) + '</b>' + esc([Y.fm642 ? fmtPos642(p.pos) || p.pos : p.pos, p.age ? p.age + '세' : ''].filter(Boolean).join(' · ')) + '<br>' + esc('시즌 ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움' + (p.rating ? ' · 평점 ' + (+p.rating).toFixed(2) : '')) + '<u>누르면 선수 카드</u></div>';
    }
    if (club) {
      var rv = t.getAttribute('data-np2rv'), n = (d.next || [])[0], rk = rankOf(d, club), lg = null;
      (d.table || []).forEach(function (r) { if (r.team === club) lg = r.logo; });
      return crest(lg != null ? lg : n && n.opp === club ? n.logo : null) + '<div><b>' + esc(club) + '</b>' + esc([rv ? TIER[rv] || '라이벌' : '', rk ? rk + '위' : '', n && n.opp === club ? '다음 상대 · ' + md(n.date) : ''].filter(Boolean).join(' · ')) + '<u>' + (rv ? '누르면 라이벌 탭' : '누르면 다음 경기') + '</u></div>';
    }
    return '';
  }
  function hoverOn() {
    if (hoverOn.done) return; hoverOn.done = 1;
    document.addEventListener('mouseover', function (e) {
      var t = e.target.closest ? e.target.closest('.paper .np2-n, .paper .np2-mom, .paper .np2-tape span') : null;
      if (!t) { if (CARD) CARD.hidden = true; return; }
      var h = cardFor(t); if (!h) return;
      if (!CARD) { CARD = document.createElement('div'); CARD.className = 'np2-card'; document.body.appendChild(CARD); }
      CARD.innerHTML = h; CARD.hidden = false;
      var r = t.getBoundingClientRect(), w = 280, x = Math.min(Math.max(8, r.left), window.innerWidth - w - 8), y = r.bottom + 6; if (y + 80 > window.innerHeight) y = r.top - 80;
      CARD.style.left = x + 'px'; CARD.style.top = y + 'px';
    });
    document.addEventListener('click', function (e) {
      if (CARD) CARD.hidden = true;
      var lk = e.target.closest ? e.target.closest('[data-np2look]') : null;
      if (lk) { try { localStorage.setItem(KEY, lk.getAttribute('data-np2look')); } catch (er) { } [].forEach.call(document.querySelectorAll('.paper.np2'), applyLook); return; }
      var c = e.target.closest ? e.target.closest('.paper [data-np2club], .paper [data-np2go]') : null; if (!c) return;
      var ov = c.closest('.pp-ov'); if (ov) ov.remove();
      var club = c.getAttribute('data-np2club');
      if (c.getAttribute('data-np2rv') && club) { if (Y.state) Y.state.rvPick = club; Y.navGo && Y.navGo('rival'); }
      else if (Y.navGo) Y.navGo('game');
    });
  }

  // ── ⑥ look picker + tool row ─────────────────────────────────────────────
  function applyLook(card) {
    var v = look(); card.classList.toggle('np2-tab', v === 'tab'); card.classList.toggle('np2-dark', v === 'dark');
    [].forEach.call(card.querySelectorAll('[data-np2look]'), function (b) { b.classList.toggle('on', b.getAttribute('data-np2look') === v); });
  }
  function tools(card) {
    if (card.querySelector(':scope > .np2-tools')) return;
    var t = document.createElement('div'); t.className = 'np2-tools';
    var bar = card.querySelector('.bk-page .aip-bar'); if (bar) t.appendChild(bar);
    var pk = document.createElement('div'); pk.className = 'np2-pick'; pk.title = '신문 모양 · 고른 모양은 기억돼요';
    pk.innerHTML = LOOKS.map(function (l) { return '<button type="button" data-np2look="' + l[0] + '">' + l[1] + '</button>'; }).join(''); t.appendChild(pk);
    var z = card.querySelector(':scope > .pp-zoom'); if (z && !card.closest('.pp-ov')) t.appendChild(z);
    card.appendChild(t);
  }

  function decorate(host, d) {
    d = d || (Y.state && Y.state.data); if (!host || !d) return;
    css(); hoverOn();
    [].forEach.call(host.querySelectorAll('.card.paper'), function (card) {
      try {
        card.classList.add('np2');
        var pages = card.querySelectorAll('.bk-page'), first = pages[0] || card;
        tools(card);
        if (first.querySelector(':scope > .pp-mast, :scope > .np2-ears')) ears(d, first, true);
        try { pend(d, first); } catch (e) { }
        if (first.querySelector('.mod-wait') && (card._np2w = (card._np2w || 0) + 1) <= 4) setTimeout(function () { if (card.isConnected) decorate(card.parentNode, null); }, 700);
        if (first.querySelector('.pp-cols')) { spot(d, first); box(first, d); next(d, first); chips(d, first); }
        applyLook(card);
      } catch (e) { if (Y.diag) Y.diag('np2', e); }
    });
  }
  Y.mods.np2 = { decorate: decorate, look: look };
})();
