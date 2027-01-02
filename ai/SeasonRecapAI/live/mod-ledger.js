/* Yagobi next major — 📒 이적 장부 (merge A, jacob 12-04 "합친 시안도 다 좋아").
   One list for every move: 영입 · 방출 · 임대 · 놓친 후보 · 📼 야고비 이전. It replaces 영입 성적표 (desk + 레전드관),
   임대 리포트 and the planned 이적 일기 / 영입 성공 리포트.
   · grades are the 영입 성적표 grades (byJudge in app.js, unchanged); older ledger rows use dkVerdict
   · "그때" = the snapshot app.js keeps on the day of a signing (lgSnap: age, budget share, who played there, 3 shortlist
     players of the same position we did not buy, two of them auto-followed for a year through ★ 팔로우)
   · 📼 rows come from the game's past deals (PastRecords) and are graded from FM's own numbers; they never count for
     업적 or Y코인 (nothing here gives coins at all)
   Reads only what 야고비 already keeps. Writes nothing. YG.ledger.habits(d) feeds the scouting 비교 tab. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || !window.YG_LG)return;
var H = window.YG_LG(),esc = H.esc,num = H.num,cn = H.cleanName;
var CSS = '.lgx-top{display:flex;flex-wrap:wrap;gap:8px clamp(16px,2.2cqw,30px);align-items:center}.lgx-top .lgx-kpi{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}.lgx-top .lgx-kpi+.lgx-kpi{border-left:1px solid var(--line);padding-left:clamp(16px,2.2cqw,30px)}.lgx-top .lgx-sea{align-self:center;margin:0}.lgx-top .lgx-kpi>small{align-self:center}.lgx-sc{margin-left:auto;font:inherit;font-size:14px;font-weight:750;padding:8px 14px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.lgx-sc:hover{border-color:var(--acc)}.lgx-kpi small{display:block;font-size:12px;color:var(--muted)}.lgx-kpi b{font-size:30px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}.lgx-kpi b em{font-size:14px;font-style:normal;color:var(--muted);margin-left:6px}.lgx-kpi u{display:block;text-decoration:none;font-size:12px;color:var(--faint)}'
+ '.lgx-sea{display:flex;flex-wrap:wrap;gap:6px}.lgx-sea button{display:inline-flex;align-items:center;gap:7px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:inherit;font-size:13px;font-weight:750;cursor:pointer}.lgx-sea button.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}'
+ '.lgx-g{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 5px;border-radius:6px;font-weight:900;font-size:13px;color:var(--uin8, #10151d)}.lgx-g.S{background:var(--uic3_17_1, #f5c84b)}.lgx-g.A{background:var(--uic5_14_1, #3fbf7f)}.lgx-g.B{background:var(--uic9_13_2, #4f8dff);color:#fff}.lgx-g.C{background:var(--uic2_15_1, #f0a142)}.lgx-g.D{background:var(--uic1_13_2, #e5604f);color:#fff}.lgx-g.W{background:var(--line);color:var(--muted)}.lgx-g.big{min-width:52px;height:46px;font-size:24px;border-radius:10px}.lgx-g.big.W{flex:none;height:30px;padding:0 10px;font-size:13px;white-space:nowrap}'
+ '.lgx-hab{margin-top:8px;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 18px;align-items:baseline}.lgx-hab small{color:var(--muted);font-size:12px}.lgx-hab i{font-style:normal;font-size:11px;font-weight:800;padding:1px 6px;border-radius:5px;margin-right:6px}.lgx-hab .ok i{background:rgba(var(--uic5_14_1r, 63, 191, 127), .18);color:var(--uic5_14_1, #3fbf7f)}.lgx-hab .no i{background:rgba(var(--uic1_13_2r, 229, 96, 79), .18);color:var(--uic1_13_2, #e5604f)}'
+ '.lgx-f{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 10px}.lgx-lc .lgx-f button{font-size:12px;padding:3px 9px}.lgx-rc{display:flex;flex-direction:column;gap:12px;min-width:0}.lgx-rc>.card{margin:0}.lgx-note u{text-decoration:none;color:var(--faint)}.lgx-f button{font:inherit;font-size:13px;font-weight:750;padding:5px 11px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.lgx-f button.on{border-color:var(--acc);color:var(--acc)}'
+ '.lgx-page,.lgx-wrap{container-type:inline-size}.lgx-vw{margin-bottom:16px}.lgx-vw button{font-size:14px;padding:7px 13px}.lgx-two{display:grid;grid-template-columns:minmax(260px,.95fr) minmax(0,2fr);gap:28px;align-items:start}@container (max-width:820px){.lgx-two{grid-template-columns:minmax(0,1fr)}}'
+ '.lgx-list{max-height:max(560px,calc(100vh - 340px));overflow:auto}.lgx-gh{font-size:12px;font-weight:800;color:var(--muted);margin:10px 0 4px}.lgx-gh:first-child{margin-top:0}.lgx-row{display:flex;align-items:center;gap:9px;padding:7px 8px;border-radius:9px;cursor:pointer;border:1px solid transparent}.lgx-row:hover{background:var(--soft)}.lgx-row.on{border-color:var(--acc);background:var(--soft)}.lgx-row .face,.lgx-row .initials{width:30px;height:30px;flex:none}'
+ '.lgx-row .lgx-nm{flex:1;min-width:0}.lgx-row b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lgx-row small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lgx-tg{font-size:12px;font-weight:800;padding:2px 7px;border-radius:6px;background:var(--line);color:var(--muted);white-space:nowrap}.lgx-tg.good{background:rgba(var(--uic5_14_1r, 63, 191, 127), .16);color:var(--uic5_14_1, #3fbf7f)}.lgx-tg.bad{background:rgba(var(--uic1_13_2r, 229, 96, 79), .16);color:var(--uic1_13_2, #e5604f)}.lgx-tg.miss{background:rgba(var(--uic10_13_2r, 155, 123, 234), .18);color:var(--uic10_15_1, #b59cf5)}'
+ '.lgx-hd{display:flex;align-items:center;gap:10px;margin:0 0 10px}.lgx-shot{flex:none;font:inherit;font-size:15px;line-height:1;padding:6px 8px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}.lgx-shot:hover{border-color:var(--acc)}.lgx-shot.sm{font-size:12px;font-weight:800;padding:3px 8px;margin-left:8px;vertical-align:1px}.lgx-hd h4{margin:0;font-size:19px}.lgx-hd small{color:var(--muted);font-size:13px;flex:1;min-width:0}.lgx-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}@container (max-width:620px){.lgx-cols{grid-template-columns:1fr}}'
+ '.lgx-lab{font-size:12px;color:var(--muted);margin:0 0 6px}.lgx-lab b{font-size:12px;padding:1px 7px;border-radius:5px;background:var(--soft);border:1px solid var(--line);color:var(--ink);margin-right:6px}.lgx-cells{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0 0 8px}.lgx-c{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 9px;min-width:0}.lgx-c small{display:block;font-size:11px;color:var(--muted)}.lgx-c b{display:block;font-size:17px;font-weight:850;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+ '.lgx-chk{display:flex;gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--line);font-size:13px}.lgx-chk:first-child{border-top:0}.lgx-chk span{flex:1;min-width:0}.lgx-chk em{font-style:normal;font-weight:800;white-space:nowrap}.lgx-chk em.y{color:var(--uic5_14_1, #3fbf7f)}.lgx-chk em.n{color:var(--uic1_13_2, #e5604f)}.lgx-chk em.w{color:var(--muted)}'
+ '.lgx-bar{display:grid;grid-template-columns:76px minmax(0,1fr) 30px;gap:8px;align-items:center;font-size:13px;padding:3px 0}.lgx-bar i{height:8px;border-radius:4px;background:var(--line);overflow:hidden}.lgx-bar i u{display:block;height:100%;background:var(--uic5_14_1, #3fbf7f);border-radius:4px}.lgx-bar i u.b{background:var(--uic9_13_2, #4f8dff)}.lgx-bar b{text-align:right;font-variant-numeric:tabular-nums}'
+ '.lgx-box{border:1px solid var(--line);border-radius:10px;padding:8px 10px;background:var(--soft);margin-top:8px}.lgx-box h5{margin:0 0 6px;font-size:13px}.lgx-box h5 small{font-weight:600;color:var(--muted);margin-left:6px;font-size:12px}'
+ '.lgx-tr{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:8px 16px;align-items:center;margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}.lgx-tr>small{font-size:12px;font-weight:800;color:var(--muted);white-space:nowrap}.lgx-tc{min-width:0;font-size:13px}.lgx-tc small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lgx-tc b{display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden;font-size:14px}@container (max-width:820px){.lgx-tr{grid-template-columns:repeat(2,minmax(0,1fr))}.lgx-tr>small{grid-column:1/-1}}'
+ '.lgx-sb{display:flex;gap:8px;align-items:flex-end;height:96px}.lgx-sb div{flex:1;max-width:160px;display:flex;flex-direction:column;justify-content:flex-end;height:100%;min-width:0}.lgx-sb div i{display:block;width:100%;max-width:64px;margin:0 auto;background:var(--uic5_14_1, #3fbf7f);border-radius:5px 5px 0 0;min-height:4px}.lgx-sb div.old i{background:var(--uic5_11_1, #2a8a5c)}.lgx-sb div.pre i{background:var(--line)}.lgx-sb small{font-size:11px;color:var(--muted);text-align:center;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
+ '.lgx-bdg{display:flex;flex-wrap:wrap;gap:5px;margin:6px 0 0}.lgx-bdg span{font-size:12px;padding:2px 7px;border-radius:6px;background:var(--panel);border:1px solid var(--line)}.lgx-note{font-size:12px;color:var(--faint);margin:8px 0 0;line-height:1.5}'
+ 'html[data-theme="light"] .lgx-chk em.y,html[data-theme="light"] .lgx-tg.good,html[data-theme="light"] .lgx-hab .ok i{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .lgx-chk em.n,html[data-theme="light"] .lgx-tg.bad,html[data-theme="light"] .lgx-hab .no i{color:var(--uic1_9_2, #a3241a)}html[data-theme="light"] .lgx-tg.miss{color:var(--uic10_9_2, #5b3fb0)}'
    // sold-tag-v1: the verdict box on a sale (잘 팔았다 · 본전 · 아쉽다 + the funny line + 근거)
    + '.lgx-vd{display:grid;gap:2px;margin:0 0 10px}.lgx-vd>b{font-size:14px;font-weight:900;color:var(--ink)}.lgx-vd p,.lgx-vd small{margin:0;font-size:13px;color:var(--muted)}.lgx-vd small{font-size:12px}.lgx-vd.good{border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .45)}.lgx-vd.good>b{color:var(--uic5_14_1, #3fbf7f)}.lgx-vd.bad{border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .45)}.lgx-vd.bad>b{color:var(--uic1_13_2, #e5604f)}html[data-theme="light"] .lgx-vd.good>b{color:var(--uic5_9_1, #14603a)}html[data-theme="light"] .lgx-vd.bad>b{color:var(--uic1_9_2, #a3241a)}'
    + '.lgx-prog{display:block;height:8px;border-radius:4px;background:var(--line);overflow:hidden}.lgx-prog u{display:block;height:100%;border-radius:4px;background:var(--acc)}.lgx-100{margin-top:16px}.lgx-100 .lgx-vd{margin:0 0 8px}.lgx-100 .lgx-cells{margin:0}.lgx-100 .lgx-c b small{display:inline;font-size:12px;font-weight:650;margin-left:3px}'
    // lg-lay4-v1: no box in a box. A theme can give the four cards a fill again (.lgx-page .card); --lay-line = the hairline colour.
    + '.lgx-page{--lgh:var(--lay-line,var(--line))}html[data-uiskin="pixel-town"] .lgx-page{--lay-pad:12px}body.v6 #main .lgx-page .card{margin:0;padding:var(--lay-pad,0);border:0;border-radius:0;background:none;box-shadow:none}body.v6 #main .lgx-page .lgx-strip{padding:max(4px,var(--lay-pad,0px)) max(2px,var(--lay-pad,0px)) 12px;margin-bottom:14px;border-bottom:1px solid var(--lgh)}.lgx-rc{gap:20px;border-left:1px solid var(--lgh);padding-left:28px}.lgx-c,.lgx-box{border:0;border-radius:0;background:none;padding-inline:0}.lgx-cells{border-bottom:1px solid var(--lgh)}.lgx-cols{gap:28px}.lgx-bdg span{border:0;background:none;padding-left:0;margin-right:10px}.lgx-row{border-radius:0;border-width:0 0 0 3px}.lgx-page:not(.sc-on)>.d10-score:not(.b2-due){display:none}'
    + '.lgx-sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 20px;padding:12px 2px;border-bottom:1px solid var(--lgh);font-size:15px;color:var(--muted)}.lgx-sum b{margin-left:6px;font-size:26px;font-weight:850;color:var(--ink)}.lgx-sum em{font-style:normal;font-size:21px;font-weight:850}.lgx-sum small{margin-left:auto;font-size:13px}.lgx-st em.up{color:var(--ok,var(--uic5_14_1,#3fbf7f))}.lgx-st em.dn{color:var(--bad,var(--uic1_13_2,#e5604f))}'
    + 'body.v6 #main .lgx-st .stocks .stk{display:grid;grid-template-columns:minmax(120px,.7fr) minmax(60px,1.2fr) minmax(150px,auto) 58px 56px;gap:14px;align-items:center;margin:0;padding:10px 2px;border:0;border-bottom:1px solid var(--lgh);border-radius:0;background:none}.lgx-st .mv-n{display:flex;align-items:center;gap:9px;min-width:0}.lgx-st .mv-n span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lgx-st :is(.face,.initials){flex:none;width:28px;height:28px}.lgx-vb{display:flex;height:11px;border-radius:5px;background:var(--soft);overflow:hidden}.lgx-vb u{background:var(--faint)}.lgx-vb s{background:var(--uic5_14_1,#3fbf7f)}.lgx-vb s.d{background:var(--uic1_13_2,#e5604f)}.lgx-pr,.lgx-st .stk>em,.lgx-st .stk>small{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.lgx-st .stk>em{font-style:normal;font-weight:800}.lgx-st .stk>small{color:var(--muted)}'
    + '@container (max-width:820px){.lgx-rc{border-left:0;padding-left:0}}@container (max-width:980px){body.v6 #main .lgx-st .stocks .stk{grid-template-columns:minmax(0,1fr) minmax(40px,.7fr) auto 52px}.lgx-st .stk>small{display:none}}';
function css() { if (document.getElementById('lgx-css')) return; var s = document.createElement('style'); s.id = 'lgx-css'; s.textContent = CSS; document.head.appendChild(s); }
  var UI = { f: 'all', sel: null, v: 'book' }, VIEWS = [['book', '📒 장부'], ['versus', '⚖️ 산 11명 대 판 11명'], ['money', '💰 돈의 족보'], ['duel', '⚔️ 라이벌 대결'], ['index', '📈 팀 주가지수']];   // fun4-v1
  var PTS = { S: 4.5, A: 2.5, B: 0.5, C: -1.5, D: -3 }, DKG = { jackpot: 'S', hit: 'A', ok: 'B', miss: 'C', flop: 'D', wait: 'W' };
  function letter(p) { return p >= 4 ? 'S' : p >= 1.8 ? 'A' : p >= -0.8 ? 'B' : p >= -2.5 ? 'C' : 'D'; }
  function M(d, v) { return v > 0 ? H.moneyRaw(d, v) : '0'; }
  // Money in a deal is raw when available. A display-only fee may have several Korean units.
  function feeWon(t) {
    var s = String(t || '').replace(/[\s,]/g, '').replace(/(판매|보상금)$/, '');
    if (!/[원₩만억조]/.test(s)) return null;
    var v = 0, units = { '조': 1e12, '억': 1e8, '천만': 1e7, '백만': 1e6, '십만': 1e5, '만': 1e4, '천': 1e3 };
    s = s.replace(/^₩|원$/g, '').replace(/(\d+(?:\.\d+)?)(조|억|천만|백만|십만|만|천)?/g, function (_, n, u) { v += +n * (units[u] || 1); return ''; });
    return !s && isFinite(v) && v > 0 ? Math.round(v) : null;
  }
  function FEE(d, t) {
    if (!/[원₩만억조]/.test(String(t))) return H.gnMoney(t) || 0;
    var mk = d.market || {}, rate = H.moneyRate ? H.moneyRate(d) : feeWon(mk.transferBudget) / +mk.transferBudgetRaw;
    return rate > 0 ? (feeWon(t) || 0) / rate : 0;
  }
  function face(id, n) { try { return H.faceHtml(id, n, 'face', null); } catch (e) { return '<span class="initials">' + esc(String(n || '?').slice(0, 2)) + '</span>'; } }
  function win(t, sea) { var m = +String(t || '').slice(5, 7), y = +String(t || '').slice(0, 4); return !m ? (sea || '') : m >= 5 && m <= 9 ? y + ' 여름' : (m >= 10 ? y + 1 : y) + ' 겨울'; }
  function shortSea(s) { var m = String(s || '').match(/(\d{2})(\d{2})\D+(\d{2,4})/); return m ? m[2] + '/' + String(m[3]).slice(-2) : String(s || ''); }
  function isAtt(pos) { return /ST|S\b|AM|W|F|공격|윙|스트라이커/.test(String(pos || '')); }

  // ═════ every row of the ledger ═════
  function rows(d, poster) {
    var out = [], seen = {}, L = { list: [] };
    try { L = H.dkLedgerTick(d) || L; } catch (e) { }
    var dk = {}; (L.list || []).forEach(function (x) { if (x.club === d.club) dk[cn(x.n)] = x; });
    var B = []; try { B = H.byList(d); } catch (e) { }
    B.forEach(function (x) {
      var b = x.b, n = b.now || {}, k = cn(b.n), l = dk[k] || null; seen[k] = 1;
      if (l && ((b.id != null && l.pid != null && String(l.pid) !== String(b.id)) || (b.date && l.date && String(b.date).slice(0, 10) !== String(l.date).slice(0, 10)))) l = null;
      out.push({ t: 'in', k: 'in|' + k, n: cn(b.n), id: b.id, pos: n.ps ? H.posName(n.ps) : l && l.pos || '', ag: n.ag || l && l.age, fee: b.loan ? '임대' : b.free ? '자유 이적' : b.fee || '이적', amt: b.loan || b.free ? 0 : (l && +l.amount > 0 ? +l.amount : FEE(d, b.fee)), date: b.date || l && l.date, sea: b.s, from: b.from, loan: !!b.loan, free: !!b.free, here: n.here !== false,
        gr: x.j.gr, pts: x.j.pts, badges: x.j.badges || [], share: x.j.share, ratio: x.j.r, now: { a: n.a || 0, g: n.g || 0, x: n.x || 0, r: n.r || null, tp: n.tp || 0, v1: n.v1, v2: n.v2 }, cp: b.cp || {}, d100: b.d100 || null, snap: l && l.snap, seas: l && l.seas || {} });
    });
    Object.keys(dk).forEach(function (k) {
      if (seen[k]) return; var l = dk[k], v = H.dkVerdict(l), g = DKG[v.key] || 'W', last = l.seas[Object.keys(l.seas).pop()] || {};
      out.push({ t: 'in', k: 'in|' + k, n: l.n, id: l.pid, pos: l.pos || '', ag: l.age, fee: l.loan ? '임대' : l.free ? '자유 이적' : l.fee || '금액 모름', amt: l.loan || l.free ? 0 : +l.amount || FEE(d, l.fee), date: l.date, sea: l.sea, from: l.from, loan: l.loan, free: l.free, here: !l.gone,
        gr: g, pts: PTS[g], badges: [], share: v.share, ratio: null, now: { a: v.a, g: v.g, x: v.s, r: v.r || null, tp: last.t || 0 }, cp: {}, snap: l.snap, seas: l.seas || {} });
    });
    // 방출: 떠난 선수 근황 (sales and frees; loans out are below)
    var G = []; try { G = H.gnList(d); } catch (e) { }
    G.forEach(function (x) {
      var e = x.e; if (!e || e.loan) return; var n = e.now || {}, dl = x.deal || {};
      out.push({ t: 'out', k: 'out|' + x.k, n: cn(e.n), id: e.id, pos: '', ag: n.ag || null, free: !!e.free, fee: e.free ? '자유 방출' : (H.compSet && H.compSet(d)[cn(e.n)]) ? (e.fee ? e.fee + ' 보상금' : '보상금 이적') : e.fee ? e.fee + ' 판매' : '이적', amt: e.free ? 0 : +e.amount > 0 ? +e.amount : FEE(d, e.fee), date: e.date, sea: e.s || '', to: n.c || e.to || '', to0: e.to || n.c || '',
        tone: dl.k === 'good' ? 'good' : dl.k === 'regret' ? 'bad' : '', tag: dl.k === 'pre' ? '전임 감독 때' : dl.k === 'unk' ? '판정 없음' : dl.v || '지켜보는 중', fun: dl.t ? (dl.ic || '') + ' ' + dl.t : '', cmp: dl.cmp || '', why: dl.why || '', line: dl.line || '', us: x.us, now: { a: n.a || 0, g: n.g || 0, x: n.x || 0, r: n.r || null, v1: n.v1, v2: n.v2 } });
    });
    // sold-list-v1 (PC 01-02): a sale Yagobi did not watch happen is only in FM's own list of this season. It was missing from the sum, the
    //   산 11명 대 판 11명 and the 돈의 족보.
    var sold = {}; out.forEach(function (r) { if (r.t === 'out') { sold[r.n] = 1; if (r.id != null) sold['i' + r.id] = 1; } });
    ((d.market && d.market.departures) || []).forEach(function (x) {
      if (!x || !x.player || x.loan || !/[A-Za-z가-힣À-ɏ]/.test(x.player)) return;
      var n = cn(x.player); if (sold[n] || (x.id != null && sold['i' + x.id])) return; sold[n] = 1;
      out.push({ t: 'out', k: 'out|m' + (x.id != null ? x.id : n), n: n, id: x.id, pos: '', ag: x.age || null, free: !!x.free, fee: x.free ? '자유 방출' : x.fee ? x.fee + ' 판매' : '이적', amt: x.free ? 0 : +x.amount > 0 ? +x.amount : FEE(d, x.fee), date: x.date, sea: d.season || '', to: x.nowClub || x.club || '', to0: x.club || '',
        tone: '', tag: '지켜보는 중', fun: '', cmp: '', why: '', line: '', us: null, now: { a: x.apps || 0, g: x.goals || 0, x: x.assists || 0, r: x.rating || null, v1: x.vmin, v2: x.vmax } });
    });
    // 임대 보낸 선수
    ((d.youth && d.youth.players) || []).filter(function (p) { return p.onLoan; }).forEach(function (p) {
      var a = p.loanApps || 0, r = p.loanRating || 0, g = a < 5 ? 'W' : r >= 7.2 ? 'A' : r >= 6.9 ? 'B' : r >= 6.6 ? 'C' : 'D';
      out.push({ t: 'loan', k: 'loan|' + cn(p.name), n: cn(p.name), id: p.id, p: p, pos: H.posName(p.pos), ag: p.age, fee: '임대 보냄', amt: 0, date: '', sea: d.season, to: p.loanClub || '', gr: g, now: { a: a, g: p.loanGoals || 0, x: p.loanAssists || 0, r: r || null } });
    });
    // lg-loan-v1 (idle QA 12-04, Mayo → 이스틀레이): only the youth list's loanees were here, so a first-team player sent on loan was
    // missing ('임대 0'). FM's own transfer list has every loan out: one not listed above is added from it.
    G.forEach(function (x) {
      var e = x.e; if (!e || !e.loan || !e.n || out.some(function (r) { return r.t === 'loan' && r.n === cn(e.n); })) return;
      var n = e.now || {}, ago = e.date && d.gameDate ? (Date.parse(String(d.gameDate).slice(0, 10)) - Date.parse(String(e.date).slice(0, 10))) / 864e5 : null; if (ago == null || ago < 0 || ago > 330 || (n.c && n.c === d.club)) return;   /* only a loan still running: this season, not back home */
      var a = n.a || 0, r = n.r || 0, g = a < 5 ? 'W' : r >= 7.2 ? 'A' : r >= 6.9 ? 'B' : r >= 6.6 ? 'C' : 'D';
      out.push({ t: 'loan', k: 'loan|' + cn(e.n), n: cn(e.n), id: e.id, pos: '', ag: n.ag || null, fee: '임대 보냄', amt: 0, date: e.date || '', sea: e.s || d.season, to: n.c || e.to || '', to0: e.to || n.c || '', us: x.us, gr: g, now: { a: a, g: n.g || 0, x: n.x || 0, r: r || null } });
    });
    // 놓친 후보: the shortlist of the day we signed someone
    var all = {}; try { (H.scModel(d).all || []).forEach(function (x) { all[x.key] = x; }); } catch (e) { }
    out.filter(function (r) { return r.t === 'in' && r.snap && r.snap.alt; }).forEach(function (r) {
      r.snap.alt.forEach(function (a) { if (seen['m' + a.k]) return; seen['m' + a.k] = 1; var x = all[a.k];
        out.push({ t: 'miss', k: 'miss|' + a.k, n: a.n, id: a.id, pos: a.pos, ag: a.ag, fee: '놓친 후보', amt: 0, date: r.date, sea: r.sea, vs: r, a0: a, fol: !!(Y.follow && Y.follow.isOn(d, 'p', a.k)),
          now: x ? { a: x.raw.apps || 0, g: x.raw.goals || 0, x: x.raw.assists || 0, r: x.rating || null, v: x.value || null, c: x.club } : null });
      });
    });
    // 📼 before 야고비: the game's own past deals, graded from FM's numbers (never for 업적 or Y코인)
    var P = H.pastOf(d); if (P && P.deals) {
      var us = {}; try { H.lgAll(d).forEach(function (p) { us['n' + cn(p.n)] = p; }); } catch (e) { }
      var cur = String(d.season || '').slice(0, 4);
      P.deals.filter(function (t) { return t.arrival && !t.loan && t.name && !seen[cn(t.name)] && String(t.y) < cur; }).slice(0, 60).forEach(function (t) {
        var u = us['n' + cn(t.name)], g = !u || (u.apps || 0) < 10 ? 'W' : (u.apps >= 60 && (u.rating || 0) >= 7) ? 'A' : (u.apps >= 30 && (u.rating || 0) >= 6.85) ? 'B' : (u.rating || 0) >= 6.6 ? 'C' : 'D';
        if (g === 'A' && u.apps >= 120 && u.rating >= 7.1) g = 'S';
        seen[cn(t.name)] = 1;
        out.push({ t: 'past', k: 'past|' + cn(t.name) + '|' + t.y, n: cn(t.name), id: t.id, pos: '', ag: null, fee: t.amount > 0 ? H.moneyRaw(d, t.amount) : '자유 이적', amt: t.amount || 0, date: '', sea: H.pastSea(d, t.y), y: t.y, from: t.club, gr: g, us: u, now: u ? { a: u.apps || 0, g: u.goals || 0, x: u.assists || 0, r: u.rating || null } : { a: 0, g: 0, x: 0, r: null } });
      });
    }
    // a deal FM hands over without a name: the man's name by his id, else said plainly (never '?')
    out.forEach(function (r) { if (r.n && r.n !== '?') return; var m = r.id != null && (d.squad || []).filter(function (p) { return p && String(p.id) === String(r.id); })[0]; r.n = m ? cn(m.name) : '이름을 못 읽은 선수'; });
    if (poster) {
      poster.fill = posterFields(d, L);
      out.forEach(function (r) { if (r.t === 'in' || r.t === 'out' || r.t === 'loan') poster.fill(r); });
    }
    return out;
  }

  // ═════ the strip: 판단 적중 · 순지출 · 시즌별 단장 성적 · 내 영입 버릇 ═════
  function habits(d, R) {
    R = (R || rows(d)).filter(function (r) { return r.t === 'in' && r.gr !== 'W'; });
    var M5 = 5e6, M10 = 1e7, ok = function (r) { return /S|A|B/.test(r.gr); };
    var bk = [
      ['23세 이하 · ' + M(d, M5) + ' 이하', function (r) { return r.ag && r.ag <= 23 && (r.free || r.amt>0) && r.amt <= M5 && !r.loan; }],
      ['24~27세', function (r) { return r.ag >= 24 && r.ag <= 27; }],
      ['28세+ · ' + M(d, M10) + '+', function (r) { return r.ag >= 28 && r.amt >= M10; }],
      ['자유 이적 · 임대', function (r) { return r.free || r.loan; }],
      [M(d, 15e6) + ' 이상', function (r) { return r.amt >= 15e6; }]
    ].map(function (b) { var L = R.filter(b[1]), n = L.length, w = L.filter(ok).length; return { label: b[0], n: n, ok: w, rate: n ? w / n : null }; }).filter(function (b) { return b.n >= 2; });
    var good = bk.slice().sort(function (a, b) { return b.rate - a.rate || b.n - a.n; })[0], warn = bk.slice().sort(function (a, b) { return a.rate - b.rate || b.n - a.n; })[0];
    return { good: good && good.rate >= 0.6 ? good : null, warn: warn && warn !== good && warn.rate <= 0.5 ? warn : null, n: R.length };
  }
  // tf-net-v1 (PC 12-07: 결산 −82.41억 vs 장부 '순지출 +89.64억'): the big number is THIS season's 이적 수지 from the same calculator as 결산 · 이적 목록
  // (H.tfNet on d.market.netRaw, + = 번 돈이 더 많음); the ledger's own whole-career sum sits under it with its label, so two numbers never look like one.
  function kpiNet(d, net, ga, hid) {
    var m = d.market || {}, T = H.tfNet || function (d0, r) { return { v: (r < 0 ? '+' : r > 0 ? '−' : '') + M(d0, Math.abs(r)), sub: r < 0 ? '번 돈이 더 많음' : '쓴 돈이 더 많음' }; };
    var se = m.netRaw != null ? T(d, +m.netRaw) : null;
    var cr = net == null ? {v:'합계 모름',sub:'환산할 수 없는 금액이 있어요'} : T(d, net);
    if (hid && net != null) cr.sub += ' · 금액 모르는 ' + hid + '건 빼고';
    return '<div class="lgx-kpi"><small>이적 수지 · ' + (se ? '이번 시즌' + (m.seasonAll ? ', 내가 온 뒤' : '') : '커리어') + '</small><b>' + esc((se || cr).v) + '</b><u>' + esc((se || cr).sub) + (se && m.seasonAll && m.seasonAll.netRaw != null ? ' · 시즌 전체 ' + esc(T(d, +m.seasonAll.netRaw).v) : '') + (se ? ' · 커리어 ' + esc(cr.v) + (hid && net != null ? ' (금액 모르는 ' + hid + '건 빼고)' : '') : '') + (ga && net > 0 ? ' · 1골당 ' + esc(M(d, net / ga)) : '') + '</u></div>';
  }
  // dbuy-v1 ④ (jacob 12-11 데이터 영입 "사고팔기 성적"): under the strip, one row about money: the best buy for what he cost, the dearest
  //   miss, and what the sales made over what we had paid (a sale whose buy we know: an earlier 영입 row or FM's past deal; free = 0)
  function tradeRow(d, R) {
    var IN = R.filter(function (r) { return r.t === 'in' && r.gr && r.gr !== 'W' && !r.loan; }), paid = IN.filter(function (r) { return r.amt > 0; });
    var best = paid.slice().sort(function (a, b) { return ((PTS[b.gr] || 0) + 4) / b.amt - ((PTS[a.gr] || 0) + 4) / a.amt; })[0];
    if (best && !/S|A|B/.test(best.gr)) best = null;
    var freeHit = IN.filter(function (r) { return r.free && /S|A/.test(r.gr); });
    var miss = paid.filter(function (r) { return /C|D/.test(r.gr); }).sort(function (a, b) { return b.amt - a.amt; })[0];
    var buyOf = function (n) { var x = R.filter(function (r) { return (r.t === 'in' || r.t === 'past') && r.n === n && !r.loan; })[0]; return x && (x.amt>0 || x.free || x.t==='past') ? x.amt || 0 : null; };
    var fl = R.filter(function (r) { return r.t === 'out' && r.amt > 0; }).map(function (r) { var b = buyOf(r.n); return b == null ? null : { r: r, b: b, p: r.amt - b }; }).filter(Boolean);
    var unk = R.filter(function (r) { return r.t === 'out' && r.amt > 0; }).length - fl.length;
    if (!best && !miss && !fl.length && !freeHit.length) return '';
    var sum = fl.reduce(function (t, x) { return t + x.p; }, 0), top = fl.slice().sort(function (a, b) { return b.p - a.p; })[0];
    var cell = function (lab, b, sub) { return '<div class="lgx-tc"><small>' + lab + '</small><b>' + b + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; };
    return '<div class="lgx-tr"><small>💷 사고팔기</small>'
      + (best ? cell('돈값 제일 한 영입', esc(best.n) + ' <span class="lgx-g ' + best.gr + '">' + best.gr + '</span>', esc(M(d, best.amt)) + ' · ' + esc(shortSea(best.sea || '')) + (freeHit.length ? ' · 공짜로 A 이상 ' + freeHit.length + '명' : '')) : freeHit.length ? cell('돈값 제일 한 영입', esc(freeHit[0].n) + ' <span class="lgx-g ' + freeHit[0].gr + '">' + freeHit[0].gr + '</span>', '자유 이적 · 공짜로 A 이상 ' + freeHit.length + '명') : cell('돈값 제일 한 영입', '–', '평가 끝난 유료 영입이 아직 없어요'))
      + (miss ? cell('제일 비싼 아쉬움', esc(miss.n) + ' <span class="lgx-g ' + miss.gr + '">' + miss.gr + '</span>', esc(M(d, miss.amt)) + ' · ' + esc(shortSea(miss.sea || ''))) : cell('제일 비싼 아쉬움', '없음', 'C 이하로 끝난 유료 영입이 없어요'))
      + (fl.length ? cell('되판 이익 · ' + fl.length + '명', '<span style="color:' + (sum >= 0 ? 'var(--uic5_14_1, #3fbf7f)' : 'var(--uic1_13_2, #ef4444)') + '">' + (sum >= 0 ? '+' : '−') + esc(M(d, Math.abs(sum))) + '</span>', top && top.p > 0 ? '최고 ' + esc(top.r.n) + ' ' + esc(M(d, top.b)) + ' → ' + esc(M(d, top.r.amt)) : '산 값보다 싸게 판 선수가 더 많아요') : cell('되판 이익', '–', unk ? '판 ' + unk + '명은 산 값을 몰라서 (유스 출신 · 야고비 이전) 빼요' : '아직 판 선수가 없어요'))
      + '</div>';
  }
  function strip(d, R, score) {
    var IN = R.filter(function (r) { return r.t === 'in'; }), J = IN.filter(function (r) { return r.gr !== 'W'; }), hit = J.filter(function (r) { return /S|A|B/.test(r.gr); }).length;
    var spent = IN.reduce(function (t, r) { return t + (r.amt || 0); }, 0), got = R.filter(function (r) { return r.t === 'out'; }).reduce(function (t, r) { return t + (r.amt || 0); }, 0), net = spent - got;
    // A missing rate for a display-only fee is not evidence of a free transfer.
    // The sum keeps the known ones and says how many are left out; none known = no sum.
    // career-net-v1 (PC 01-02: 이번 시즌 −74.21억 beside 커리어 −137.94억): this season counts with FM's own figure, the same one the big number shows.
    var P = R.filter(r=>r.t==='in'||r.t==='out'), sea = d.market && d.market.netRaw != null ? +d.market.netRaw : null;
    if (sea != null) { P = P.filter(r=>r.sea!==d.season); net = P.reduce((t, r)=>t+(r.t==='in'?1:-1)*(r.amt||0), 0) + sea; }
    var hid = P.filter(r=>!r.loan&&!r.free&&!(r.amt>0)).length;
    if (hid && !P.some(r=>r.amt>0)) net=null;
    var ga = IN.reduce(function (t, r) { return t + (r.now.g || 0) + (r.now.x || 0); }, 0);
    var by = {}; IN.forEach(function (r) { if (!r.sea) return; var s = by[r.sea] = by[r.sea] || { n: 0, ok: 0, p: 0, j: 0 }; s.n++; if (r.gr !== 'W') { s.j++; s.p += r.pts || 0; if (/S|A|B/.test(r.gr)) s.ok++; } });
    var ss = Object.keys(by).sort(function (a, b) { return H.seasonSortKey(b) - H.seasonSortKey(a); }).slice(0, 5);
    var hb = habits(d, R);
    // lg-lay4-v1 (jacob 12-23 '화면정리는 다하고'): one line on top (수지 · 적중 · 시즌 · 성적표 button). 버릇 and 사고팔기 rows come only when they say something.
    var wait = IN.length - J.length;
    return '<div class="card lgx-strip"><div class="lgx-top">'
      + kpiNet(d, net, ga, hid)   // lg-tidy-v1 (jacob 12-10 '이적 장부 창도 더 다듬자'): 이적 수지 first
      + '<div class="lgx-kpi" title="B 이상으로 끝난 결정"><small>판단 적중</small><b>' + (J.length ? hit + ' / ' + J.length : '–') + '</b>' + (wait ? '<u>평가 대기 ' + wait + '명</u>' : '') + '</div>'
      + '<div class="lgx-kpi" title="시즌별 단장 성적 · 누르면 그 시즌만"><small>시즌</small><div class="lgx-sea">' + (ss.length ? ss.map(function (s) { var o = by[s], g = o.j ? letter(o.p / o.j) : 'W', cur = s === d.season;
        return '<button type="button" data-lgxf="sea:' + esc(s) + '" class="' + (UI.f === 'sea:' + s ? 'on' : '') + '">' + esc(shortSea(s)) + (cur ? ' 진행' : '') + (o.j ? ' · ' + o.ok + '/' + o.j + ' <span class="lgx-g ' + g + '">' + g + '</span>' : ' · 평가 전') + '</button>'; }).join('') : '<small>영입이 생기면 시즌마다 매겨요</small>') + '</div></div>'
      + (score ? '<button type="button" class="lgx-sc" data-lgxsc title="추천 상위 5명 성적표" aria-expanded="' + !!UI.sc + '">추천 성적표 ' + (UI.sc ? '접기' : '›') + '</button>' : '')
      + '</div>'
      + (hb.good || hb.warn ? '<div class="lgx-hab"><small>🧭 내 영입 버릇</small>'
        + (hb.good ? '<div class="ok"><i>강점</i>' + esc(hb.good.label) + ' → <b>' + Math.round(hb.good.rate * 100) + '%</b> 성공 (' + hb.good.n + '명)</div>' : '')
        + (hb.warn ? '<div class="no"><i>주의</i>' + esc(hb.warn.label) + ' ' + hb.warn.n + '명 중 <b>' + (hb.warn.n - hb.warn.ok) + '명 C 이하</b></div>' : '') + '</div>' : '')
      + tradeRow(d, R) + (Y.matchOn() ? '' : Y.modPiece('xai', 'recap', [d])) + '</div>';
  }
  // 선수 주가: what the men on the list cost, what they are worth now, and one bar a man (paid → now). A price that can't be read gets no bar.
  // stk-real-v1 (PC 12-24 Bird: '재판매 가치 172.5억' above, '지금 가치 75.35억' below): the C# board's 'now' is the fee times a grade, not a price. The value FM
  // shows for the man (the same middle the verdict uses) takes its place; the old figure stays only where FM shows none.
  function stkReal(d, R, x, n) { var r = (R || []).filter(function (q) { return q.t === 'in' && q.n === n && q.amt > 0 && !q.loan; })[0], v = r ? worth(d, r) : null; return v > 0 ? { name: x.name, grade: x.grade, buy: M(d, r.amt), now: M(d, v), change: (v / r.amt - 1) * 100 } : x; }
  function stocks(d, R) {
    var L = ((d.extras || {}).stocks || []).filter(function (x) { return x && x.name; }).map(function (x) { var n = (H.cleanName || String)(x.name); x = stkReal(d, R, x, n); var p = (d.squad || []).filter(function (q) { return q.name === n; }), a = Y.parseMoney(x.buy), b = Y.parseMoney(x.now);
      return { n: n, id: p.length === 1 ? p[0].id : null, x: x, a: a, b: b, ok: a > 0 && b > 0 }; }).sort(function (p, q) { return (+q.x.change || 0) - (+p.x.change || 0); }); if (!L.length) return '';
    var K = L.filter(function (o) { return o.ok; }), sum = function (k) { return K.reduce(function (t, o) { return t + o[k]; }, 0); }, A = sum('a'), B = sum('b'), mx = Math.max.apply(null, [1].concat(K.map(function (o) { return Math.max(o.a, o.b); })));
    var won = K.length && K.every(function (o) { return /원/.test(o.x.buy) && /원/.test(o.x.now); }), show = function (v) { return v >= 1e8 ? Math.round(v / 1e8).toLocaleString('ko-KR') + '억 원' : Math.round(v / 1e4).toLocaleString('ko-KR') + '만 원'; }, pc = A ? Math.round((B / A - 1) * 100) : 0;
    return '<div class="card lgx-st"><h3>선수 주가<small>산 값과 지금 가치</small></h3>'
      + (K.length > 1 ? '<div class="lgx-sum"><span>' + K.length + '명' + (won ? '을 산 값 <b>' + show(A) + '</b></span><span>지금 가치 <b>' + show(B) + '</b></span>' : ' 합계</span>') + '<em class="' + (pc >= 0 ? 'up' : 'dn') + '">' + (pc >= 0 ? '▲' : '▼') + Math.abs(pc) + '%</em><small>회색 산 값 · 초록 오른 값 · 빨강 내린 값</small></div>' : '')
      + '<div class="stocks">' + L.map(function (o) { var up = o.x.change >= 0, lo = o.ok ? Math.min(o.a, o.b) / mx * 100 : 0, hi = o.ok ? Math.max(o.a, o.b) / mx * 100 : 0;
        return '<div class="stk" data-pid="' + esc(o.n) + '"><b class="mv-n">' + face(o.id, o.n) + '<span>' + esc(o.n) + '</span></b>' + (o.ok ? '<i class="lgx-vb"><u style="width:' + lo.toFixed(1) + '%"></u><s class="' + (o.b < o.a ? 'd' : '') + '" style="width:' + (hi - lo).toFixed(1) + '%"></s></i>' : '<i></i>')
          + '<span class="lgx-pr">' + esc(o.x.buy || '') + ' → ' + esc(o.x.now || '') + '</span><em class="' + (up ? 'up' : 'dn') + '">' + (up ? '▲' : '▼') + Math.abs(Math.round(o.x.change)) + '%</em><small>' + esc(o.x.grade || '') + '</small></div>'; }).join('') + '</div></div>';
  }

  // ═════ the list ═════
  var FILT = [['all', '전체'], ['in', '영입'], ['out', '방출'], ['loan', '임대'], ['miss', '놓친 후보'], ['wait', '평가 대기']];
  function pass(r) { var f = UI.f; return f === 'all' ? r.t !== 'miss' : f === 'wait' ? r.gr === 'W' && (r.t === 'in' || r.t === 'loan') : /^sea:/.test(f) ? r.t === 'in' && r.sea === f.slice(4) : f === 'in' ? r.t === 'in' || r.t === 'past' : r.t === f; }
  function tag(r) {
    if (r.t === 'miss') return '<span class="lgx-tg miss">' + (r.fol ? '★ 팔로우' : '놓침') + '</span>';
    if (r.t === 'out') return '<span class="lgx-tg ' + (r.tone || '') + '"' + (r.fun ? ' title="' + esc(r.fun) + '"' : '') + '>' + esc(r.tag) + '</span>';   // sold-tag-v1: plain 잘 팔았다 · 본전 · 아쉽다
    if (r.t === 'loan') return r.gr === 'W' ? '<span class="lgx-tg">임대 중</span>' : '<span class="lgx-tg good">임대 ' + r.gr + '</span>';
    if (r.gr === 'W') return '<span class="lgx-tg">평가 대기</span>';
    return '<span class="lgx-g ' + r.gr + '">' + r.gr + '</span>';
  }
  function sub(r) {
    var a = [r.pos, r.ag ? r.ag + '세' : ''].filter(Boolean);
    if (r.t === 'in') a.push(r.loan ? '임대 영입' : r.fee);
    else if (r.t === 'out') a.push(r.fee + (r.to ? ' → ' + r.to : ''));
    else if (r.t === 'loan') a.push((r.to ? r.to + ' · ' : '') + (r.now.a ? r.now.a + '경기 · 평점 ' + num(r.now.r, 2) : '임대 보냄'));
    else if (r.t === 'miss') a.push((r.vs ? lastName(r.vs.n) + ' 대신' : '놓친 후보') + (r.now && r.now.g ? ' · 지금 ' + r.now.g + '골' : ''));
    else if (r.t === 'past') a.push(r.fee, 'FM 기록으로 채점');
    return a.filter(Boolean).join(' · ');
  }
  function lastName(n) { try { return H.lastName(n); } catch (e) { return n; } }
  function group(r, d) { return r.t === 'past' ? '📼 ' + (r.sea || '') + ' · 야고비 이전' : r.t === 'loan' ? '🔄 지금 임대 보낸 선수' : win(r.date, r.sea); }
  function list(d, R) {
    var L = R.filter(pass).sort(function (a, b) { var pa = a.t === 'past' ? 1 : 0, pb = b.t === 'past' ? 1 : 0; return pa - pb || (a.t === 'loan') - (b.t === 'loan') || String(b.date || b.y || '').localeCompare(String(a.date || a.y || '')); });
    if (!L.length) return '<p class="empty">' + (UI.f === 'all' ? '영입 · 방출이 생기면 여기에 쌓여요. 시즌이 지나도 계속 추적해요.' : '이 칸에 해당하는 기록이 아직 없어요.') + '</p>';
    var g0 = null, h = '';
    L.slice(0, 120).forEach(function (r) { var g = group(r, d); if (g !== g0) { h += '<div class="lgx-gh">' + esc(g) + '</div>'; g0 = g; }
      h += '<div class="lgx-row' + (UI.sel === r.k ? ' on' : '') + '" data-lgxsel="' + esc(r.k) + '">' + face(r.id, r.n) + '<span class="lgx-nm"><b>' + esc(r.n) + '</b><small>' + esc(sub(r)) + '</small></span>' + tag(r) + '</div>'; });
    return h;
  }

  // ═════ the detail: 그때 vs 1년 뒤 ═════
  function cells(a) { return '<div class="lgx-cells">' + a.map(function (c) { return '<div class="lgx-c"><small>' + esc(c[0]) + '</small><b' + (c[2] ? ' style="color:' + c[2] + '"' : '') + '>' + c[1] + '</b></div>'; }).join('') + '</div>'; }
  function chk(t, ok, v) { return '<div class="lgx-chk"><span>' + t + '</span><em class="' + (ok == null ? 'w' : ok ? 'y' : 'n') + '">' + (ok == null ? '… ' : ok ? '✓ ' : '✗ ') + esc(v) + '</em></div>'; }
  function bar(t, v, blue) { v = Math.max(0, Math.min(100, Math.round(v))); return '<div class="lgx-bar"><span>' + esc(t) + '</span><i><u class="' + (blue ? 'b' : '') + '" style="width:' + v + '%"></u></i><b>' + v + '</b></div>'; }
  // own-value-v1 (PC 01-02): FM's deal list leaves out the value of a man who is still ours; his own line in our squad has it.
  function worth(d, r) { var v = val(r.now, d); if (v != null || r.t !== 'in' || r.here === false) return v; var p = (d.squad || []).filter(function (q) { return r.id != null && q.id != null ? String(q.id) === String(r.id) : cn(q.name) === r.n; })[0]; return p ? val({ v1: p.valueMin, v2: p.valueMax }, d) : null; }
  function val(n, d) { var f = function (t) { return H.gnMoney(t) == null ? null : FEE(d, t) || null; }, a = f(n && n.v1), b = f(n && n.v2); return a != null && b != null ? (a + b) / 2 : a != null ? a : b; }
  // 📸 포스터 (mod-poster.js, loaded only when pressed)
  function shot(r) { return r.t === 'in' || r.t === 'out' || r.t === 'loan' ? '<button type="button" class="lgx-shot" data-lgxshot="' + esc(r.k) + '" title="SNS용 포스터 이미지">📸</button>' : ''; }
  function winList(d, R) { var s = d.season; return R.filter(function (r) { return r.t === 'in' && r.sea === s; }); }
  // first100-v1: the report card of his first 100 days. app.js keeps the figures of that day (byTick); a signing from before that shows nothing.
  function first100(d, r) {
    if (r.loan && !r.here && !r.d100) return '';
    var f = r.d100, day = Y.lfDays(r.date, d.gameDate), box = function (sub, body) { return '<div class="lgx-box lgx-100"><h5>🗓️ 첫 100일<small>' + sub + '</small></h5>' + body + '</div>'; };
    if (!f) {
      if (r.sea !== d.season || !r.here || day == null || day < 0 || day >= 100) return '';
      var due = new Date(Date.parse(String(r.date).slice(0, 10)) + 864e7).toISOString().slice(0, 10);
      return box(day + '일째', '<i class="lgx-prog" role="img" aria-label="100일 중 ' + day + '일"><u style="width:' + day + '%"></u></i><p class="lgx-note">' + esc(H.ymd(due)) + '에 그때까지의 성적표를 남겨 드려요.</p>');
    }
    var share = f.m >= 5 ? Math.min(1, f.a / f.m) : null, few = share != null ? share < 0.25 : f.a < 5;
    var v = few ? ['기회가 적었어요', '아직 판단하기 일러요. 출전 시간을 더 준 뒤에 보세요.', ''] : f.r >= 7 && (share == null || share >= 0.5) ? ['빠르게 자리 잡았어요', '꾸준히 뛰면서 평점도 좋았어요.', 'good'] : f.r && f.r < 6.6 ? ['적응이 더 필요해요', '뛴 경기에 비해 평점이 낮았어요.', 'bad'] : ['무난하게 시작했어요', '크게 튀지 않고 제 몫을 했어요.', ''];
    return box(H.ymd(f.d) + ' · ' + f.day + '일째 기록', '<div class="lgx-vd ' + v[2] + '"><b>' + v[0] + '</b><p>' + v[1] + '</p></div>'
      + cells([['출전', f.a + '경기' + (share != null ? ' / ' + f.m : '')], ['골 · 도움', f.g + ' · ' + f.x], ['평점', f.r ? num(f.r, 2) + (f.rk ? ' <small>팀 ' + f.rk + '위</small>' : '') : '–']]));
  }
  function detailIn(d, r, R) {
    var n = r.now, s = r.snap, att = isAtt(r.pos), ga = (n.g || 0) + (n.x || 0), per = n.a ? ga / n.a : 0, v = worth(d, r), share = r.share != null ? r.share : n.tp ? n.a / n.tp : null, wait = r.gr === 'W';
    var big = r.amt >= 1e7 || s && s.bud >= 30, h = '';
    h += '<div class="lgx-hd">' + face(r.id, r.n) + '<h4 data-pid="' + esc(r.n) + '">' + esc(r.n) + '</h4><span class="lgx-tg good">' + (r.loan ? '임대 영입' : '영입') + '</span><small>' + esc([fmtPos642(r.pos), (r.from ? r.from + ' → ' : '') + (d.club || ''), H.ymd(r.date || ''), r.fee].filter(Boolean).join(' · ')) + '</small><span class="lgx-g big ' + r.gr + '"' + (wait ? ' title="아직 평가 전이에요 · 경기를 더 뛰면 등급이 나와요">평가 대기' : '>' + r.gr) + '</span>' + shot(r) + '</div>';
    var left = '<div class="lgx-lab"><b>그때</b>영입한 날 자동 저장</div>';
    left += s ? cells([['나이 · 포지션', esc((s.ag || r.ag || '?') + ' · ' + (s.pos || r.pos || '?'))], ['예산 대비', s.bud != null ? s.bud + '%' : r.free ? '자유' : r.loan ? '임대' : '–'], ['그때 우리 ' + (s.grp || '자리'), s.inc ? esc(lastName(s.inc.n)) + (s.inc.inj ? ' 부상' : '') : '없음']])
      : cells([['나이', esc(String(r.ag || '?'))], ['이적료', esc(r.fee)], ['기록', '스냅숏 전']]);
    left += '<div class="lgx-box" style="margin-top:0">'
      + chk(big ? '⚽ 주전 (출전 60%+)' : '🔁 로테이션 (출전 30%+)', wait || share == null ? null : share >= (big ? 0.6 : 0.3), share != null ? '출전 ' + Math.round(share * 100) + '%' : '아직')
      + (att ? chk('🥅 공격 포인트 경기당 0.4+', wait ? null : per >= 0.4, ga + '개 · ' + num(per, 2)) : chk('📊 평점 6.90+', wait || !n.r ? null : n.r >= 6.9, n.r ? num(n.r, 2) : '–'))
      + (r.amt > 0 ? chk('💷 재판매 가치 ≥ 이적료', v == null ? null : v >= r.amt, v != null ? M(d, v) : '가치 정보 없음') : r.free ? chk('🎁 공짜로 와서 5경기+', wait ? null : n.a >= 5, n.a + '경기') : '')
      + '</div>';
    left += first100(d, r);
    if (s && s.alt && s.alt.length) {
      var all = {}; try { (H.scModel(d).all || []).forEach(function (x) { all[x.key] = x; }); } catch (e) { }
      left += '<div class="lgx-box"><h5>🔁 그때 다른 후보<small>안 산 후보는 1년 자동 팔로우 (최대 10명)</small></h5>' + s.alt.map(function (a) { var x = all[a.k], nr = x ? x.rating : null, ng = x ? x.raw.goals || 0 : null, better = nr && n.r && nr > n.r + 0.15;
        return '<div class="lgx-row" style="cursor:default">' + face(a.id, a.n) + '<span class="lgx-nm"><b>' + esc(a.n) + (Y.follow && Y.follow.isOn(d, 'p', a.k) ? ' <small style="display:inline;color:var(--uic3_15_1, #e0a92e)">★</small>' : '') + '</b><small>' + (x ? '지금 ' + ng + '골 · ' + (nr ? num(nr, 2) : '–') + (x.value ? ' · ' + esc(M(d, x.value)) : '') + (x.club ? ' · ' + esc(x.club) : '') : '그때 ' + (a.r ? num(a.r, 2) : '–') + ' · 지금 기록은 FM에서 보면 갱신') + '</small></span>'
          + (x && nr && n.r ? '<span class="lgx-tg ' + (better ? 'bad' : 'good') + '">' + (better ? '더 잘함' : '우리 판단 ✓') + '</span>' : '') + '</div>'; }).join('') + '</div>';
    }
    var right = '<div class="lgx-lab"><b style="color:var(--uic9_13_2, #4f8dff)">' + (r.sea === d.season ? '지금' : '1년 뒤') + '</b>야고비 경기 기록으로 채점</div>' + cells([['출전', n.a + '경기'], ['골 · 도움', n.g + ' · ' + n.x], ['평점', n.r ? num(n.r, 2) : '–', n.r >= 7 ? '#3fbf7f' : '']]);
    if (!wait) {
      var sc = [share != null ? share * 100 : 50, Math.min(100, per / (att ? 0.6 : 0.25) * 100), n.r ? (n.r - 6.2) / 1.4 * 100 : 40, r.amt > 0 && v != null ? Math.min(100, v / r.amt / 1.5 * 100) : r.free || r.loan ? 70 : 50];
      right += '<div class="lgx-lab">' + r.gr + ' 등급 이유 · ' + Math.round((sc[0] + sc[1] + sc[2] + sc[3]) / 4) + '점</div>' + bar('출전 비중', sc[0]) + bar('골 · 도움', sc[1]) + bar('평점', sc[2]) + bar('재판매', sc[3], 1);
    } else {   // wait-why-v1 (12-11): say when the grade comes, not just '대기' (same rule as app.js dkVerdict: 5 team games after the signing)
      var tg = 0; Object.keys(r.seas || {}).forEach(function (k) { tg += (r.seas[k] && r.seas[k].t) || 0; });
      right += '<p class="lgx-note">등급은 영입 뒤 야고비가 본 팀 경기 <b>5경기</b>가 지나면 나와요 · 지금 <b>' + Math.min(tg, 4) + ' / 5</b>' + (tg >= 5 ? '' : ' (' + (5 - tg) + '경기 남음)') + '. 출전 비중 · 평점 · 이적료 대비로 매겨요.</p>';
    }
    if (r.badges && r.badges.length) right += '<div class="lgx-bdg">' + r.badges.slice(0, 4).map(function (b) { return '<span title="' + esc(b.why) + '">' + b.ic + ' ' + esc(b.t) + '</span>'; }).join('') + '</div>';
    var ks = Object.keys(r.seas || {}).sort(function (a, b) { return H.seasonSortKey(a) - H.seasonSortKey(b); });
    if (ks.length) { var mx = Math.max.apply(null, ks.map(function (k) { var e = r.seas[k]; return e.t ? e.a / e.t : e.a / 38; }).concat([0.2]));
      right += '<div class="lgx-box"><h5>📊 시즌별<small>막대 = 출전 비중 · 골 · 평점</small></h5><div class="lgx-sb">' + ks.map(function (k, i) { var e = r.seas[k], sh = e.t ? e.a / e.t : e.a / 38;
        return '<div class="' + (i < ks.length - 1 ? 'old' : '') + '"><i style="height:' + Math.max(4, Math.round(sh / mx * 70)) + 'px"></i><small>' + esc(shortSea(k)) + (k === d.season ? ' 진행' : '') + ' · ' + e.g + '골 · ' + (e.r ? num(e.r, 2) : '–') + '</small></div>'; }).join('') + '</div></div>'; }
    return h + '<div class="lgx-cols"><div>' + left + '</div><div>' + right + '</div></div>';
  }
  function detailOther(d, r) {
    var n = r.now || {}, h = '<div class="lgx-hd">' + face(r.id, r.n) + '<h4>' + esc(r.n) + '</h4>' + tag(r) + '<small>' + esc(sub(r)) + '</small>' + (r.gr && r.t !== 'out' && r.t !== 'miss' ? '<span class="lgx-g big ' + r.gr + '"' + (r.gr === 'W' ? ' title="아직 평가 전이에요 · 경기를 더 뛰면 등급이 나와요">평가 대기' : '>' + r.gr) + '</span>' : '') + shot(r) + '</div>';
    if (r.t === 'out') {
      var u = r.us || {};
      var vb = r.fun || r.why ? '<div class="lgx-box lgx-vd ' + (r.tone || '') + '">' + (r.fun ? '<b>' + esc(r.fun) + '</b>' : '') + (r.why ? '<p>' + esc(r.why) + '</p>' : '') + '<small>' + esc([r.cmp, r.line].filter(Boolean).join(' · ') || '평점 · 가치 정보가 쌓이면 근거가 나와요') + '</small></div>' : '';
      return h + vb + '<div class="lgx-cols"><div><div class="lgx-lab"><b>그때</b>떠나기 전 우리 팀 기록</div>' + cells([['우리 팀 출전', (u.apps || 0) + '경기 · ' + (u.goals || 0) + '골'], ['평점', u.rating && u.apps >= 1 ? num(u.rating, 2) : '–'], ['받은 돈', r.amt ? esc(M(d, r.amt)) : '0']]) + '</div>'
        + '<div><div class="lgx-lab"><b style="color:var(--uic9_13_2, #4f8dff)">지금</b>' + esc(r.to || '?') + '</div>' + cells([['출전', n.a + '경기'], ['골 · 도움', n.g + ' · ' + n.x], ['평점', n.r ? num(n.r, 2) : '–', u.rating && u.apps >= 5 && n.r && n.a >= 5 ? (n.r - u.rating >= 0.3 ? 'var(--bad, var(--uic1_13_2, #e5604f))' : n.r - u.rating <= -0.2 ? 'var(--ok)' : '') : '']]) + '<p class="lgx-note">평점은 양쪽 다 5경기 이상 뛰어야 비교해요. 거기서 0.3 이상 오르면 아쉽다 쪽, 0.2 이상 떨어지면 잘 팔았다 쪽으로 기울어요.</p></div></div>';
    }
    if (r.t === 'miss') {
      var a = r.a0, x = r.now;
      return h + '<div class="lgx-cols"><div><div class="lgx-lab"><b>그때</b>' + esc(H.ymd(r.date || '')) + ' 영입 명단</div>' + cells([['나이', String(a.ag || '?')], ['평점', a.r ? num(a.r, 2) : '–'], ['몸값', a.v ? esc(M(d, a.v)) : '–']]) + '<p class="lgx-note">이때 ' + esc(r.vs.n) + '(' + (r.vs.gr === 'W' ? '평가 대기' : r.vs.gr + ' 등급') + ')를 샀어요.</p></div>'
        + '<div><div class="lgx-lab"><b style="color:var(--uic9_13_2, #4f8dff)">지금</b>' + esc(x && x.c || '') + '</div>' + (x ? cells([['출전', x.a + '경기'], ['골 · 도움', x.g + ' · ' + x.x], ['평점', x.r ? num(x.r, 2) : '–']]) : '<p class="lgx-note">이 선수가 영입 명단 · 검색에 다시 보이면 지금 기록이 채워져요.</p>') + '<p class="lgx-note">' + (r.fol ? '★ 팔로우 중이에요. 큰 소식은 3줄 브리핑으로 와요.' : '팔로우 칸이 꽉 차서 자동 팔로우는 못 했어요.') + '</p></div></div>';
    }
    if (r.t === 'loan') return h + cells([['임대지 출전', n.a + '경기'], ['골 · 도움', n.g + ' · ' + n.x], ['평점', n.r ? num(n.r, 2) : '–']]) + '<p class="lgx-note">5경기 넘게 뛰면 임대 등급을 매겨요 (평점 7.20+ A · 6.90+ B · 6.60+ C).</p>';
    return h + cells([['우리 팀 출전', n.a + '경기'], ['골 · 도움', n.g + ' · ' + n.x], ['평점', n.r ? num(n.r, 2) : '–']]) + '<p class="lgx-note">📼 야고비 연결 전 이적이라 FM의 과거 기록(이적료 · 시즌 기록)으로만 채점해요. 업적 · Y코인에는 세지 않아요.</p>';
  }

  function page(d, f, stk) {
    css(); if (f && UI.f0 !== f) { UI.f = f; UI.f0 = f; UI.v = 'book'; }
    var R = rows(d), cnt = function (k) { var f0 = UI.f; UI.f = k; var n = R.filter(pass).length; UI.f = f0; return n; };
    var L = R.filter(pass); if (!UI.sel || !R.some(function (r) { return r.k === UI.sel; })) { var first = L.filter(function (r) { return r.t === 'in' && r.gr !== 'W'; })[0] || L[0]; UI.sel = first ? first.k : null; }
    var sel = R.filter(function (r) { return r.k === UI.sel; })[0];
    var FL = '<div class="lgx-f">' + FILT.map(function (x) { return '<button type="button" data-lgxf="' + x[0] + '" class="' + (UI.f === x[0] ? 'on' : '') + '">' + x[1] + ' ' + cnt(x[0]) + '</button>'; }).join('') + (/^sea:/.test(UI.f) ? '<button type="button" data-lgxf="all" class="on">' + esc(shortSea(UI.f.slice(4))) + ' ✕</button>' : '') + '</div>';
    if (stk != null) UI.stk = stk; stk = UI.stk || '';
    // lg-tidy-v1: the filters sit in the 장부 card they filter; 선수 주가 goes under the detail (no wide half-empty row); the data note is one ⓘ line
    // the 성적표 opens from the button in the top line; one that waits for '오늘 결과 고정' (.b2-due) shows by itself
    var sc = !(Y.matchOn() || document.body.classList.contains('hts-on'));
    return '<div class="lgx-page' + (UI.sc ? ' sc-on' : '') + '">' + strip(d, R, sc) + (sc ? Y.modPiece('slreview', 'scorecard', [d, R]) : '')
      + '<div class="lgx-f lgx-vw" role="group" aria-label="장부 보기">' + VIEWS.map(function (x) { return '<button type="button" data-lgxv="' + x[0] + '" aria-pressed="' + (UI.v === x[0]) + '" class="' + (UI.v === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</div>'
      + (UI.v !== 'book' ? Y.modPiece(UI.v === 'duel' || UI.v === 'index' ? 'tide' : 'fun4', UI.v, [d]) + '</div>' :
      ''
      + '<button type="button" class="linkbtn" style="font-size:14px;white-space:normal;margin-bottom:10px" data-nav="lab@decide">결정의 전과 후 보기 · 장부는 선수 기록을, 결정 화면은 이적 앞뒤 리그 최대 8경기씩 팀 기록을 비교해요.</button>'
      + '<div class="lgx-wrap"><div class="lgx-two"><div class="card lgx-lc"><h3>📒 장부<small>최근 순</small>' + (winList(d, R).length >= 2 ? '<button type="button" class="lgx-shot sm" data-lgxshotall="1" title="이번 시즌 영입을 한 장에">📸 이번 시즌 영입 ' + winList(d, R).length + '명</button>' : '') + '</h3>' + FL + '<div class="lgx-list">' + list(d, R) + '</div></div>'
      + '<div class="lgx-rc"><div class="card lgx-dt">' + (sel ? (sel.t === 'in' ? detailIn(d, sel, R) : detailOther(d, sel)) : '<p class="empty">' + (R.some(pass) ? '왼쪽에서 한 명을 고르면 그때와 지금을 나란히 보여 줘요.' : '다른 칸을 고르거나 거래가 생기면 그때와 지금을 여기서 나란히 봐요.') + '</p>') + '</div>' + (stocks(d, R) || stk) + '</div></div></div>'
      + '<p class="lgx-note" title="영입 날 스냅숏 (야고비) · 경기 기록 · 영입 성적표 등급 · 📼 FM 과거 기록. 놓친 후보 기록은 FM 영입 명단 · 검색에 남은 선수만 새로 바뀌어요 (팔로우와 같은 방식).">ⓘ 쓰는 데이터: 영입 날 스냅숏 · 경기 기록 · 영입 성적표 등급 · FM 과거 기록 <u>(올려 두면 자세히)</u></p></div>');
  }
  function swap() { var c = document.querySelector('.lgx-page'), d = Y.state && Y.state.data; if (!c || !d) return; var t = document.createElement('div'); t.innerHTML = page(d); c.replaceWith(t.firstChild); }
  document.addEventListener('click', function (e) {
    var sb = e.target.closest && e.target.closest('[data-lgxsc]'); if (sb) { var pg = sb.closest('.lgx-page'), se = pg.querySelector('.d10-score'); UI.sc = !(se && se.offsetHeight); pg.classList.toggle('sc-on', UI.sc); if (se && !UI.sc) se.classList.remove('b2-due'); sb.setAttribute('aria-expanded', UI.sc); sb.textContent = '추천 성적표 ' + (UI.sc ? '접기' : '›'); return; }
    var b; if (!e.target.closest) return;
    if ((b = e.target.closest('[data-lgxv]'))) { UI.v = b.getAttribute('data-lgxv'); swap(); }
    else if ((b = e.target.closest('[data-lgxf]'))) { UI.v = 'book'; UI.f = b.getAttribute('data-lgxf'); UI.sel = null; swap(); }
    else if ((b = e.target.closest('[data-lgxshot]'))) { var d1 = Y.state && Y.state.data, k1 = b.getAttribute('data-lgxshot'); if (!d1) return; var R1 = rows(d1, {}), r1 = R1.filter(function (r) { return r.k === k1; })[0]; if (r1) Y.loadMod('poster', function () { Y.mods.poster.open(d1, r1, R1); }); }
    else if ((b = e.target.closest('[data-lgxshotall]'))) { var d2 = Y.state && Y.state.data; if (!d2) return; var L2 = winList(d2, rows(d2, {})); Y.loadMod('poster', function () { Y.mods.poster.openGroup(d2, L2); }); }
    else if ((b = e.target.closest('[data-lgxsel]'))) { UI.sel = b.getAttribute('data-lgxsel'); swap(); }
  });
  // Resolve IDs before names. A name alone cannot disambiguate two transfers.
  function oneMatch(list, who) {
    var matches = list.filter(function (x) {
      if (who.date && String(x.date || '').slice(0, 10) !== String(who.date).slice(0, 10)) return false;
      return who.id != null && x.id != null ? String(x.id) === String(who.id) : cn(x.n || x.player || x.name) === cn(who.n || who.player);
    });
    if (who.id != null && matches.some(function (x) { return x.id != null; })) matches = matches.filter(function (x) { return x.id != null; });
    return matches.length === 1 ? matches[0] : null;
  }
  function marketMove(d, who) {
    var mk = d.market || {}, inbound = who.t === 'in';
    return oneMatch(((inbound ? mk.arrivals : mk.departures) || []).filter(function (x) {
      return x && !x.pending && (inbound || !!x.loan === (who.t === 'loan'));
    }), who);
  }
  // Only poster entry points read the extra stores. shirtsTick already keeps the last
  // valid number and position by career, club and player, including players with 0 apps.
  function posterFields(d, L) {
    var history = {}, players = {}, comp = {}, all = null, byId = Object.create(null), kits = Object.create(null);
    var ids = Object.create(null);
    function remember(n, id) {
      if (!n || id == null) return;
      n = cn(n);
      ids[n] = n in ids && String(ids[n]) !== String(id) ? null : id;
    }
    var year = H.seasonSortKey || function (s) { return +String(s || '').slice(0, 4) || 0; };
    try { var nl = window.YG_NL(); history = (nl.shirts(d).clubs || {})[d.club] || {}; players = nl.legend(d).p || {}; } catch (e) { }
    try { comp = H.compSet(d) || {}; } catch (e) { }
    (d.squad || []).forEach(function (p) { remember(p.name, p.id); });
    Object.keys(players).forEach(function (k) { var p = players[k]; remember(p.n, p.id); });
    (L.list || []).forEach(function (l) {
      if (l.club !== d.club || l.pid == null) return;
      remember(l.n, l.pid);
      (byId[l.pid] || (byId[l.pid] = [])).push(l);
    });
    Object.keys(history).forEach(function (num) {
      if (!(num >= 1 && num <= 99)) return;
      history[num].forEach(function (h) {
        if (h.id == null) return;
        remember(h.n, h.id);
        var years = Object.keys(h.seas || {}).map(year);
        (kits[h.id] || (kits[h.id] = [])).push({ number: +num, pos: h.pos, year: Math.max.apply(null, years.concat(year(h.from))), active: !h.left, moved: !!h.moved });
      });
    });
    return function (r, move) {
      var incoming = r.t === 'in', x = move || marketMove(d, r) || {};
      if (r.id == null && x.id != null) r.id = x.id;
      // A contract expiry can arrive with a name only. Reject ambiguous history.
      if (!incoming && r.id == null && ids[r.n] != null) r.id = ids[r.n];
      var shared = r.id == null && ids[r.n] === null;
      if (x.date) r.date = x.date;
      if (x.club) r[incoming ? 'from' : 'to'] = x.club;
      else if (!incoming && r.to0) r.to = r.to0;   // poster: the club he left FOR, not where he is now
      var co = !incoming && r.t !== 'loan' && Object.prototype.hasOwnProperty.call(comp, r.n) && comp[r.n];
      if (co && co.team && r.to && cn(co.team) !== cn(r.to)) co = null;
      var fee = x.fee || r.fee || '', paid = +x.amount > 0 ? +x.amount : r.amt || 0;
      r.loan = r.t === 'loan' || !!(x.loan || r.loan);
      r.compensation = !!(x.comp || co);
      r.free = !r.compensation && !!(x.free || x.expired || r.free || /^(자유 이적|자유 방출|계약 만료)$/.test(fee));
      r.feeWon = r.free ? 0 : feeWon(fee) || feeWon(co && co.amt);
      r.amt = r.free ? 0 : paid || FEE(d, fee) || (co && FEE(d, co.amt)) || 0;
      r.feeKnown = !!(r.free || r.amt > 0 || r.feeWon > 0);
      if (x.fee) r.fee = x.fee;
      var p = shared ? null : oneMatch(d.squad || [], { id: r.id, n: r.n });
      if (p && p.loanedOut) p = null;
      var id = r.id != null ? r.id : p && p.id, end = year(r.date) || year(d.season);
      // As in lfSeasonOf(), January–June belongs to the previous start year for split seasons.
      if (/^\d{4}[-/]/.test(d.season || '') && /^\d{4}-0[1-6]-/.test(r.date || '')) end--;
      var kit = (kits[id] || []).filter(function (m) { return !end || m.year <= end; }).sort(function (a, b) {
        return b.year - a.year || a.moved - b.moved || b.active - a.active;
      })[0] || {};
      var stored = players['i' + id] || {};
      if (id != null) r.id = id;
      r.number = p && p.number >= 1 && p.number <= 99 ? +p.number : kit.number || null;
      r.ag = p && p.age || r.ag || null;
      if (incoming) {
        r.pos = p && H.posName(p.pos) || r.pos || kit.pos || '';
        r.prev = null;   // byTick.cp and now describe the new club, not last season at the former club.
        return;
      }
      var seasons = new Set(), deals = (byId[id] || []).filter(function (l) {
        return !l.date || !r.date || String(l.date).slice(0, 10) <= String(r.date).slice(0, 10);
      });
      deals.forEach(function (l) { Object.keys(l.seas || {}).forEach(function (s) { if (s && (!end || year(s) <= end)) seasons.add(s); }); });
      var last = deals[deals.length - 1] || {};
      if (!r.ag && last.age) r.ag = last.age;
      r.pos = p && H.posName(p.pos) || kit.pos || (stored.pos && H.posName(stored.pos)) || last.pos || (last.snap && last.snap.pos) || r.pos || '';
      var u = shared ? null : r.us;
      if (u && u.id != null && id != null && String(u.id) !== String(id)) u = null;
      if (!u && !shared) {
        if (!all) { try { all = H.lgAll(d) || []; } catch (e) { all = []; } }
        u = oneMatch(all, { id: id, n: r.n });
      }
      u = u || {};
      var missing = Object.keys(u.rows || {}).some(function (s) { return u.rows[s] && u.rows[s][4] === 1; });
      r.us = { apps: u.apps, goals: u.goals, assists: missing ? null : u.assists, rating: u.apps > 0 && u.rating > 0 ? u.rating : null, seasons: Math.max(seasons.size, Object.keys(u.rows || {}).length) || null };
    };
  }
  // Home chips and the daily queue must never reuse a previous move in the other direction.
  function posterShot(d, n, t, list) {
    if (!d) return false;
    var context = {}, R = rows(d, context);
    function fresh(x, type, id) {
      var inbound = type === 'in', name = cn(x.player);
      var r = { t: type, k: [type, id != null ? id : name, x.date || ''].join('|'), n: name, id: id, ag: x.age, sea: d.season,
        from: inbound ? x.club : '', to: inbound ? '' : x.club, here: inbound, now: {} };
      context.fill(r, x);
      R.push(r); return r;
    }
    function find(who) {
      if (who.club && who.club !== d.club) return null;
      var x = marketMove(d, who);
      var key = x ? { n: x.player, id: x.id != null ? x.id : who.id, date: x.date || who.date } : who;
      var row = oneMatch(R.filter(function (r) { return r.t === who.t; }), key);
      return row || (x ? fresh(x, who.t, key.id) : null);
    }
    var q = (list || []).map(find).filter(function (r, i, a) { return r && a.indexOf(r) === i; });
    var r = n ? find({ n: n, t: t }) : q[0];
    if (!r) return false;
    Y.loadMod('poster', function () { Y.mods.poster.open(d, r, R, q.length ? q : null); }); return true;
  }
  Y.mods.ledger = { rows: rows, val: val, win: win, openReview:function(row){UI.v='book';UI.f='all';UI.sel=row.k;swap();}, page: page, habits: habits, shot: posterShot, trade: tradeRow };
})();
