/* Yagobi 이적시장 결산 window (win-report-v2, jacob 12-23 "이것도 새로만들자 · 보기좋게 · 가로 좀더 늘려도").
   He picked the ledger (A 장부): every move is one row (face, club, fee against the shown value, gain, verdict, own vote), then one row of board / fans / studio.
   A box with nothing in it is never drawn. Read only when a report is opened (app.js openWindowReport). */
(function () {
'use strict';
var Y = window.YG; if (!Y || !Y.wr) return;
var W = Y.wr, esc = Y.esc;
var CSS = '.tw-box.twx{width:min(1180px,100%);padding:0;overflow-x:hidden;word-break:keep-all;height:auto!important;max-height:calc(100vh - 40px)!important}'
  + '.twx-h{display:flex;align-items:center;gap:20px;padding:14px 62px 14px 22px;background:linear-gradient(90deg,rgba(var(--acc-rgb),.17),rgba(var(--acc-rgb),.03) 55%,transparent)}'
  + '.twx-s{flex:none;width:78px;height:78px;border-radius:50%;display:grid;place-content:center;text-align:center;line-height:1;background:var(--acc);color:var(--on-acc,#14100a)}.twx-s.good{background:#2f7d55;color:#fff}.twx-s.bad{background:#a8402f;color:#fff}.twx-s.none{background:#5b626c;color:#fff}.twx-s small{font-size:12px;font-weight:700}.twx-s b{font-size:42px;font-weight:900}'
  + '.twx-t{flex:1;min-width:0}.twx-t small{color:var(--acc-t,var(--acc));font-weight:700;font-size:13px}.twx .twx-t h2{font-size:24px;font-weight:800;letter-spacing:-.4px;line-height:1.3;margin:2px 0 3px}.twx-t p{margin:0;font-size:14px;color:var(--ink)}'
  + '.twx-k{display:flex;flex:none;margin-top:20px}.twx-k span{padding:0 16px;border-left:1px solid var(--line);text-align:right;white-space:nowrap}.twx-k small{display:block;font-size:13px;color:var(--muted)}.twx-k b{display:block;font-size:21px;font-weight:800;font-variant-numeric:tabular-nums}'
  + '.twx .up{color:var(--ok)}.twx .dn{color:var(--bad)}'
  + '.twx-b{padding:4px 22px 18px}.twx-d{display:flex;align-items:baseline;gap:8px;padding:10px 0 5px;border-bottom:1px solid var(--line)}.twx-d b{font-size:17px;font-weight:800}.twx-d span{color:var(--muted);font-size:14px}.twx-d i{font-style:normal;font-weight:700;font-size:14px;margin-left:auto}'
  + '.twx-w{display:grid;grid-template-columns:40px minmax(0,1.15fr) minmax(0,1.2fr) 80px minmax(110px,1.15fr) 104px 68px 92px 118px;gap:0 12px;align-items:center;padding:4px 0;border-bottom:1px solid var(--hair,var(--line));font-size:14px}.twx-w.th{padding:4px 0;font-size:13px;color:var(--muted)}.twx.many .twx-w:not(.th){padding:3px 0}'
  + '.twx .face,.twx .initials{width:40px;height:40px;border-radius:50%;object-fit:cover}.twx .initials{display:grid;place-items:center;overflow:hidden}.twx.many .face,.twx.many .initials{width:34px;height:34px}.twx [hidden]{display:none!important}'
  + '.twx-n b,.twx-n small,.twx-l small{display:block}.twx-n{min-width:0}.twx-n b{font-size:15px;font-weight:700;line-height:1.25;overflow-wrap:anywhere}.twx-w small{font-size:13px;color:var(--muted);line-height:1.3}.twx-l{display:flex;align-items:center;gap:8px;min-width:0}.twx-l>span{min-width:0}.twx-l img{width:20px;height:20px;object-fit:contain;flex:none}'
  + '.twx-w .r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.twx-w b.g{font-size:15px;font-weight:800}'
  + '.twx-r{position:relative;height:16px;background:linear-gradient(var(--line),var(--line)) center/100% 2px no-repeat}.twx-r i,.twx-r u,.twx-r s{position:absolute;text-decoration:none}.twx-r i{top:3px;height:10px;min-width:4px;background:#94a3b8;border-radius:2px}.twx-r u{top:0;width:4px;height:16px;margin-left:-2px;background:var(--acc)}.twx-r s{top:7px;height:2px;background:var(--ok)}.bad .twx-r s{background:var(--bad)}'
  + '.twx-e{justify-self:start;font-size:13px;font-weight:700;padding:3px 7px;border-radius:3px;border:1px solid var(--line);color:var(--ink);white-space:nowrap}.good .twx-e{border-color:var(--ok);color:var(--ok)}.bad .twx-e{border-color:var(--bad);color:var(--bad)}'
  + '.twx-v{display:flex;gap:4px}.twx-v button{font:inherit;font-size:13px;padding:3px 7px;min-height:28px;border:1px solid var(--line);border-radius:3px;background:var(--panel);color:var(--ink);cursor:pointer;white-space:nowrap}.twx-v button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc,#14100a);font-weight:700}'
  + '.twx-o{display:grid;grid-template-columns:1fr 1.5fr 1.5fr;gap:12px;margin-top:12px}.twx-o.n2{grid-template-columns:1fr 1fr}.twx-o>div{padding:10px 14px;background:var(--soft);border-radius:3px}.twx-o small{font-size:13px;color:var(--muted)}.twx-o p{margin:5px 0 0;font-size:14px;line-height:1.5}.twx-o p b{margin-right:6px;font-weight:800}'
  + '.twx-q{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin:9px 0 0;font-size:13px;color:var(--muted)}.twx-q u{width:4px;height:14px;background:var(--acc)}.twx-q i{width:20px;height:9px;background:#94a3b8;border-radius:2px;margin-left:6px}'
  + '.twx.live .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1.2fr) 80px minmax(110px,1.15fr) 104px 68px 92px}'
  + '.twx.nov .twx-r,.twx.nov .rh,.twx.nov .vl,.twx.nov .g{display:none}.twx.nov .twx-w,.twx.nov.live .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1fr) 104px 92px 118px}'
  + '.tw-box.twx.single{width:min(852px,100%)}.twx-ov.pf-on>.tw-box.twx.single.pf.pf-fix>.tw-x{margin:8px 8px 0 0}.tw-box.twx.single.nov{width:min(702px,100%)}'
  + '.twx.single .twx-h{gap:12px;padding:12px 50px 12px 16px}.twx.single .twx-s{width:68px;height:68px}.twx.single .twx-s b{font-size:27px}.twx.single .twx-t{min-width:0;overflow-wrap:anywhere}.twx.single .twx-t h2{font-size:20px}'
  + '.twx.single .twx-k{margin-top:0}.twx.single .twx-k span{padding:0 10px}.twx.single .twx-k b{font-size:18px}.twx.single .twx-b{padding:2px 16px 14px}.twx.single .twx-o{gap:8px}.twx.single .twx-o>div{padding:8px 10px;overflow-wrap:anywhere}'
  + '@media(min-width:821px){.twx.single .twx-w{column-gap:8px;grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 68px minmax(65px,.9fr) 94px 60px 80px 108px}.twx.single.live .twx-w{grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 68px minmax(65px,.9fr) 94px 60px 80px}'
  + '.twx.single.nov .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1fr) 76px 86px 108px}.twx.single.nov.live .twx-w{grid-template-columns:40px minmax(0,1.15fr) minmax(0,1fr) 76px 86px}.twx.single:not(.nov) .twx-r,.twx.single:not(.nov) .rh{display:block}}'
  + '@media(max-width:640px){.twx.single .twx-k{flex-basis:100%}.twx.single .twx-h{gap:8px 12px}.twx.single .twx-t h2{font-size:18px}.twx.single .twx-k span{display:flex;align-items:center;gap:6px}.twx.single .twx-k b{font-size:16px}}'
  + '@media(max-width:1060px){.twx .twx-r,.twx .rh{display:none}.twx .twx-w{grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 84px 104px 68px 92px 118px}.twx.live .twx-w{grid-template-columns:40px minmax(0,1.2fr) minmax(0,1fr) 84px 104px 68px 92px}.twx-h{flex-wrap:wrap}.twx-t{min-width:300px}.twx-k{margin-top:0}.twx-k span:first-child{border:0;padding-left:0}}'
  + '@media(max-width:820px){.twx.nov .twx-w,.twx.nov.live .twx-w{grid-template-columns:40px minmax(0,1fr) auto auto}.twx .twx-w.th,.twx .twx-w .vl{display:none}.twx .twx-w,.twx.live .twx-w{grid-template-columns:40px minmax(0,1fr) auto auto;gap:4px 10px}.twx .twx-w>:first-child{grid-row:1/3}.twx .twx-l{grid-area:2/2}.twx .twx-w>b.r:not(.g){grid-area:1/3}.twx .twx-w>b.g{grid-area:1/4}.twx .twx-e{grid-area:2/3/3/5;justify-self:end}.twx .twx-v{grid-area:3/2/4/5}.twx-o,.twx-o.n2{grid-template-columns:minmax(0,1fr)}}';

function css() { if (document.getElementById('twxCss')) return; var s = document.createElement('style'); s.id = 'twxCss'; s.textContent = CSS; document.head.appendChild(s); }
function day(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? +p[1] + '월 ' + +p[2] + '일' : ''; }
// Short amount in the shown money: 792억, 42.5 → 43억, 8.7억, 5,000만, £12M.
function amt(d, v) {
  v = Math.abs(+v || 0);
  if (!W.rate(d)) return v >= 1e6 ? '£' + (v >= 1e7 ? Math.round(v / 1e6) : Math.round(v / 1e5) / 10) + 'M' : '£' + Math.round(v / 1e3) + 'K';
  return v >= 1e8 ? (v >= 4e9 ? Math.round(v / 1e8) : Math.round(v / 1e7) / 10).toLocaleString('en-US') + '억' : Math.round(v / 1e4).toLocaleString('en-US') + '만';
}
var EUL = function (n) { return W.jos(n, '을', '를'); }, EUN = function (n) { return W.jos(n, '은', '는'); };
function feeOf(x) { return W.parse(x.fee) || 0; }
function sum(l, f) { return l.reduce(function (a, x) { return a + (f(x) || 0); }, 0); }

function talk(d, r, P) {
  // The title says what the money did; a value is named only when every paid signing has one.
  var paid = P.buys.filter(function (x) { return x.key !== 'loan' && feeOf(x); }), sold = P.sells.filter(function (x) { return x.key !== 'loan' && feeOf(x); });
  var sp = sum(paid, feeOf), got = sum(sold, feeOf), worth = paid.length && paid.every(function (x) { return x.mid; }) ? sum(paid, function (x) { return x.mid; }) : 0, n = r.buys.length, h;
  if (worth && worth >= sp * 1.05) h = amt(d, sp) + '으로 ' + amt(d, worth) + '어치를 ' + '샀어요';
  else if (worth && worth <= sp * .95) h = amt(d, worth) + '어치를 ' + amt(d, sp) + '에 샀어요';
  else if (paid.length) h = amt(d, sp) + '으로 ' + n + '명을 데려왔어요';
  else if (got) h = amt(d, got) + '을 벌었어요';
  else if (n) h = '이적료 없이 ' + n + '명을 데려왔어요';
  else h = r.sells.length + '명을 보냈어요';
  var L = [], cheap = paid.filter(function (x) { return W.gain(x, true) > 0 && x.ratio <= .88; }), B = P.eb.worst, S = P.es;
  if (cheap.length) L.push((cheap.length === 1 ? EUL(cheap[0].name) : (cheap.length === paid.length && cheap.length > 1 ? '이적료를 낸 ' : '') + cheap.length + '명을') + ' 몸값보다 싸게 데려왔어요.');
  if (B && B.x.ratio > 1.2) L.push(EUN(B.x.name) + ' 몸값보다 ' + amt(d, B.g) + ' 비싸게 샀어요.');
  if (S.worst && S.worst.x.ratio < .8) L.push(EUN(S.worst.x.name) + ' 몸값보다 ' + amt(d, S.worst.g) + ' 싸게 보냈어요.');
  else if (S.best && S.best.x.ratio >= 1.1) L.push(EUN(S.best.x.name) + ' 몸값보다 ' + amt(d, S.best.g) + ' 더 받았어요.');
  return { h: h, p: L.slice(0, 2).join(' ') || r.grade[2] || '', sp: sp, got: got };
}

function html(d, r) {
  var old = !r.live && r.closedAt && (Date.parse(d.gameDate || '') - Date.parse(r.closedAt)) / 864e5 >= 30, perf = {}, votes = r.votes || {};
  try { W.perf(d).forEach(function (x) { if (x.p && x.p.apps >= 4) perf[W.clean(x.t.player)] = x.key; }); } catch (e) { }
  var P = { buys: r.buys || [], sells: r.sells || [] }; P.eb = W.extremes(P.buys, true); P.es = W.extremes(P.sells, false);
  var T = talk(d, r, P), g = r.grade[0];
  var all = P.buys.map(function (x) { return { x: x, buy: true }; }).concat(P.sells.map(function (x) { return { x: x, buy: false }; }));
  all.forEach(function (z) { z.g = W.gain(z.x, z.buy); z.v = (z.buy ? W.BUY_V : W.SELL_V)[z.x.key] || W.BUY_V.unknown; z.fee = z.x.key === 'loan' ? 0 : feeOf(z.x); });
  var order = function (a, b) { return (b.buy ? 1 : 0) - (a.buy ? 1 : 0) || (b.g == null ? -1e15 : b.g) - (a.g == null ? -1e15 : a.g) || b.fee - a.fee; };
  all.sort(order);
  var top = Math.max.apply(null, all.map(function (z) { return Math.max(z.fee, z.x.hi || 0); }).concat([1])) * 1.03;
  var who = function (x) { return [x.pos ? (Y.fm642 ? Y.fm642(x.pos) : x.pos) : '', x.age ? x.age + '세' : ''].filter(Boolean); };
  var vote = function (z) { if (r.live) return ''; var v = votes[z.x.name]; return '<span class="twx-v" data-n="' + esc(z.x.name) + '">' + [['up', '잘했다'], ['down', '별로']].map(function (b) { return '<button type="button" data-v="' + b[0] + '" aria-pressed="' + (v === b[0]) + '" aria-label="' + b[1] + '" title="' + b[1] + '"' + (v === b[0] ? ' class="on"' : '') + '>' + b[1] + '</button>'; }).join('') + '</span>'; };
  var after = function (z) {
    var k = perf[z.x.name], I = z.buy && k && k !== 'wait' && k !== 'gone' && W.info[k]; if (!I) return '';
    var v = votes[z.x.name], good = /jackpot|hit|value|good|fine/.test(k), bad = /flop|bust|disaster|meh/.test(k), hit = old && v && (good || bad) ? ((v === 'up') === good ? ' · 내 예측 적중' : ' · 내 예측 빗나감') : '';
    return ' · 활약 ' + esc(I[1]) + (z.x.rev === 'up' ? ' · 평가 반전' : z.x.rev === 'down' ? ' · 먹튀 판정' : '') + hit;
  };
  var pc = function (v) { return Math.max(0, Math.min(100, v / top * 100)).toFixed(1) + '%'; };
  var row = function (z) {
    var x = z.x, logo = x.clubId != null && Y.logoSrc ? Y.logoSrc(x.clubId, x.club) : null, tone = z.g == null || z.v[3] === 'even' ? '' : z.g >= 0 ? 'good' : 'bad', a = Math.min(z.fee, x.mid || 0), lo = x.lo, hi = x.hi;
    return '<div class="twx-w ' + tone + '">' + '<span>' + W.face(x.id, x.name, 'face') + '</span><span class="twx-n"><b>' + esc(x.name) + '</b><small>' + esc(who(x).join(' · ')) + after(z) + '</small></span>'
      + '<span class="twx-l">' + (logo ? '<img src="' + logo + '" alt="" onerror="this.remove()">' : '') + '<span>' + esc(x.club || '소속 없음') + '<small>' + day(x.date) + '</small></span></span>'
      + '<b class="r">' + (z.fee ? amt(d, z.fee) : x.key === 'loan' ? '임대' : '없음') + '</b>'
      + '<span class="twx-r">' + (x.mid ? (z.fee && z.g != null ? '<s style="left:' + pc(a) + ';width:' + pc(Math.abs(z.fee - x.mid)) + '"></s>' : '') + '<i style="left:' + pc(lo) + ';width:' + pc(hi - lo) + '"></i>' : '') + (z.fee ? '<u style="left:' + pc(z.fee) + '"></u>' : '') + '</span>'
      + '<span class="r vl">' + (x.mid ? amt(d, lo) + (hi > lo ? '~' + amt(d, hi) : '') : '') + '</span><b class="r g ' + (z.g >= 0 ? 'up' : 'dn') + '">' + (z.g != null ? (z.g >= 0 ? '+' : '−') + amt(d, z.g) : '') + '</b>'
      + '<span class="twx-e">' + esc(x.key === 'unknown' ? '몸값 모름' : x.key === 'free' && z.buy ? '자유 계약' : z.v[1]) + '</span>' + vote(z) + '</div>';
  };
  var part = function (buy, name, money) {
    var L = all.filter(function (z) { return z.buy === buy; }); if (!L.length) return '';
    return '<div class="twx-d"><b>' + name + '</b><span>' + L.length + '명</span>' + (money ? '<i>' + (buy ? '쓴 돈 ' : '번 돈 ') + amt(d, money) + '</i>' : '') + '</div><div class="twx-w th"><span></span><span>선수</span><span>' + (buy ? '전 소속' : '새 소속') + '</span><span class="r">이적료</span><span class="rh">이적료와 몸값</span><span class="r vl">몸값</span><span class="r g">이득</span><span>평가</span>' + (r.live ? '' : '<span>내 생각</span>') + '</div>' + L.map(row).join('');
  };

  var seed = 0; (r.id + (r.club || '')).split('').forEach(function (c) { seed = (seed * 31 + c.charCodeAt(0)) % 9973; });
  var said = all.filter(function (z) { return z.g != null; }).sort(function (a, b) { return b.g - a.g; }), first = said[0] || all.filter(function (z) { return z.x.key === 'free' || z.x.key === 'loan'; })[0], last = said.length > 1 && said[said.length - 1].g < 0 ? said[said.length - 1] : said[1];
  var nick = ['북쪽스탠드', '시즌권17년차', '전술충', '유스덕후', '주말직관러', '이적시장중독'], fans = [first, last].filter(Boolean).map(function (z, i) {
    var k = z.buy ? z.x.key : z.x.key === 'fair' ? 'sfair' : z.x.key === 'free' ? 'sfree' : z.x.key; return '<p><b>' + nick[(seed + i) % 6] + '</b>' + esc(z.x.name) + ', ' + esc(W.line(k, z.x.name)) + '</p>'; }).join('');
  var good = said.filter(function (z) { return z.v[2] >= 4; }).length, bads = said.filter(function (z) { return z.v[2] <= 1.5; }).length, mood = good > bads + 1 ? '대만족' : bads > good + 1 ? '부글부글' : good || bads ? '반신반의' : '조용';
  var crane = g === 'S' || g === 'A' ? '인정할 건 인정하죠. 이번 이적시장은 잘했어요.' : bads > good ? '돈을 이렇게 쓰는 걸 보면 제가 단장실에 들어가고 싶어요.' : '무난했어요. 무난함으로 우승하는 팀은 없지만요.';
  var bell = P.buys.length >= 4 ? '영입이 많으면 조직력이 흔들려요. 첫 두 달이 고비예요.' : P.sells.length > P.buys.length ? '판 만큼 채웠는지가 관건이에요. 선수층을 확인해야 해요.' : '필요한 자리만 정확히 건드린 이적시장이었어요.';
  var O = [r.board ? '<div><small>이사회</small><p>' + esc(r.board) + '</p></div>' : '', fans ? '<div><small>팬 게시판 · ' + mood + '</small>' + fans + '</div>' : '', '<div><small>스튜디오 (가상 해설진)</small><p><b>마틴 크레인</b>' + crane + '</p><p><b>토마스 벨</b>' + bell + '</p></div>'].filter(Boolean);
  // The balance is the difference of the two amounts as shown (792억 − 373억 = 419억).
  var eok = function (v) { return W.rate(d) && v >= 4e9 ? Math.round(v / 1e8) * 1e8 : v; }, net = eok(T.sp) - eok(T.got), tone = g === 'S' || g === 'A' ? 'good' : g === 'D' || g === 'F' ? 'bad' : g === '?' ? 'none' : '';
  return '<button type="button" class="tw-x" aria-label="닫기">✕</button><div class="twx-h"><div class="twx-s ' + tone + '"><small>단장 평가</small><b>' + esc(g) + '</b></div><div class="twx-t"><small>' + esc([r.club, r.name + ' 이적시장', r.live ? '진행 중' : '', r.grade[1]].filter(Boolean).join(' · ')) + '</small><h2>' + esc(T.h) + '</h2><p>' + esc(T.p) + '</p></div>'
    + '<div class="twx-k">' + (P.buys.length ? '<span><small>영입 ' + P.buys.length + '명</small><b>' + (T.sp ? amt(d, T.sp) : '0') + '</b></span>' : '') + (P.sells.length ? '<span><small>방출 ' + P.sells.length + '명</small><b>' + (T.got ? amt(d, T.got) : '0') + '</b></span>' : '') + (net ? '<span><small>이적 수지</small><b class="' + (net > 0 ? 'dn' : 'up') + '">' + (net > 0 ? '−' : '+') + amt(d, net) + '</b></span>' : '') + '</div></div>'
    + '<div class="twx-b">' + part(true, '영입', T.sp) + part(false, '방출', T.got)
      + (all.some(function (z) { return z.x.mid; }) ? '<p class="twx-q"><u></u>이적료 <i></i>게임이 보여 주는 몸값 범위' + (r.live ? '' : ' · 내 생각을 눌러 두면 한 달 뒤 실제 활약과 맞춰 봐요') + '</p>' : '')
    + Y.modPiece('tide', 'duelBox', [d, r])   // tide-v1
    + (O.length ? '<div class="twx-o' + (O.length < 3 ? ' n2' : '') + '">' + O.join('') + '</div>' : '')
    + '</div>';
}

function open(d, r) {
  css();
  var was = document.querySelector('.tw-ov'); if (was) { if (typeof was._ygCloseAi === 'function') was._ygCloseAi(); else was.remove(); }
  var ov = document.createElement('div'); ov.className = 'tw-ov twx-ov';
  var count = (r.buys || []).length + (r.sells || []).length;
  ov.innerHTML = '<div class="tw-box twx' + (r.live ? ' live' : '') + (count === 1 ? ' single' : count > 12 ? ' many' : '') + ((r.buys || []).concat(r.sells || []).some(function (x) { return x.mid; }) ? '' : ' nov') + '" role="dialog" aria-label="이적시장 결산">' + html(d, r) + '</div>';
  document.body.appendChild(ov);
  var close = function () { ov.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', key);
  ov.onclick = function (e) {
    var b = e.target.closest('.twx-v button');
    if (b) {
      var box = b.parentNode, nm = box.getAttribute('data-n'), all = W.saved(d), rep = all[r.id]; if (!rep) return;
      rep.votes = rep.votes || {}; rep.votes[nm] = rep.votes[nm] === b.getAttribute('data-v') ? undefined : b.getAttribute('data-v'); r.votes = rep.votes; W.save(d, all);
      [].forEach.call(box.children, function (x) { var on = rep.votes[nm] === x.getAttribute('data-v'); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      return;
    }
    if (e.target === ov || e.target.closest('.tw-x')) close();
  };
}
Y.mods = Y.mods || {}; Y.mods.winreport = { open: open, html: html };
})();
