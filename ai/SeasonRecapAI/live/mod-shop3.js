// 코인샵 3차 (jacob 12-11 "생긴 코인을 어딘가 써야" → 화면 + 쓸 곳 세 갈래 전부, 6.0.9): the three new shop tabs.
// 🆕 이번 시즌 (시즌 에디션 6) · 🧪 한 번 쓰기 (6, gone when used) · 🏆 큰 목표 (4, kept for good) + ⬆️ 부품 다듬기 Lv2/Lv3.
// Looks only: nothing here changes odds, results or coin income. No pop-ups, no sounds. Loaded when the shop opens (mod-fanchat shOpen).
(function () {
  var Y = window.YG; if (!Y || !Y.shop || !Y.shop.__x || !Y.shop.__x3) return;
  var X = Y.shop.__x, Z = Y.shop.__x3, K = 1000;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var wonN = function (raw) { return X.wonN(raw); };
  var UI = { pick: '', val: '', name: '' };
  var WHERE = { ovchat: '경기 중 팬 채팅 틀', ovtop: '위쪽 정보창 카드', ovpred: '예측 · YagoBet 슬립 (배당 그대로)', cback: '팩 속 카드 뒷면', nplate: '트로피룸 아래 명패', ovgoal: '우리 골 1.5초 · 평소엔 그대로' };
  var EVT = [['plg', '⚽ 골 공약', '골 넣으면 팬들이 공약을 걸어요'], ['side', '⚖️ 예측 편 가르기', '팬들이 승·무·패로 편을 갈라요'], ['relay', '🎁 후원 릴레이', '후원이 줄줄이 이어져요'], ['bt', '🎯 감독 예측 내기', '내 예측에 팬들이 따라 걸어요']];
  function data() { return (Y.state && Y.state.data) || {}; }
  function coin(raw) { return '<i class="ycn"></i>' + wonN(raw); }
  function buyBtn(attr, raw, label) { var w = X.wallet(), ok = w >= raw; return '<button type="button" class="primary s3-buy" ' + attr + (ok ? '' : ' disabled') + '>' + (label || '') + coin(raw) + (ok ? '' : '<small>' + wonN(raw - w) + ' 모자라요</small>') + '</button>'; }

  // shop-top-v1 (moved here from mod-fanchat to keep it light): money row · goal bar · worn chips · six tabs
  var shop = X.shop, shWallet = X.wallet, potDue = Z.potDue, potCur = Z.potCur, CUR = X.CUR, shItem = X.item, shOwn = X.own, shCat = X.cat, shPrice = X.price, x3 = Z.x3, x3Tg = Z.tg, SH_UI = X.ui, SH_GRP = Z.grp, shHid = Z.hid, shWornHtml = Z.wornHtml, seaYY = Z.yy, SEA_ED = Z.SEA;
  function x3Rate() { var s = shop(), X = x3(), cur = potCur(); if (!X.inc[cur]) { X.inc[cur] = { e0: s.earned || 0 }; }
    var ks = Object.keys(X.inc).filter(function (k) { return k !== cur; }).sort(), p = ks[ks.length - 1], r = p ? (X.inc[cur].e0 - X.inc[p].e0) : 0;
    var lo = 4000 * CUR.per, hi = 150000 * CUR.per; return r >= lo && r <= hi ? r : 30000 * CUR.per;   /* coin-bal-v1 */ }
  function x3Eta(raw) { var w = shWallet(), need = raw - w; if (need <= 0) return '지금 살 수 있어요'; if (need <= potDue()) return '이번 시즌이 끝나면 (항아리)'; var n = Math.max(0.1, (need - potDue()) / x3Rate()); return '이 속도면 약 ' + (Math.round(n * 10) / 10) + '시즌 뒤'; }
  function shMoney() { var s = shop(), w = shWallet(), jd = potDue(), tw = (s.ttW || {})[potCur()] || 0;
    return '<div class="sh-money"><span class="sh-m mw"><small>내 ' + CUR.name + '</small><b><i class="ycn"></i>' + wonN(w) + '</b></span>'
      + '<span class="sh-m mj" title="경기 수입의 25%가 쌓이는 보너스 항아리 · 시즌이 끝나면 들어와요"><small>🏺 시즌 항아리</small><b>' + (jd ? '약 ' + wonN(jd) : '아직 0') + '</b></span>'
      + '<span class="sh-m mb" title="YagoBet에서 이번 시즌 맞혀서 항아리에 넣은 코인"><small><b class="ybet">Yago<span>Bet</span></b> 이번 시즌</small><b>' + (tw ? '+' + wonN(tw) : '아직 0') + '</b></span></div>'; }
  function shGoal3() { var s = shop(), X = x3(), w = shWallet(), g = null;
    var pick = function (k) { var p = String(k || '').split('.'), it = shItem(p[0], p[1]); return it && !shOwn(p[0], p[1]) ? [p[0], it] : null; };
    g = pick(X.goal); if (!g) Object.keys(s.wish || {}).forEach(function (k) { var x = pick(k); if (x && (!g || x[1][2] < g[1][2])) g = x; });
    if (!g) shCat('big').items.forEach(function (it) { if (it[2] && !shOwn('big', it[0]) && (!g || it[2] < g[1][2])) g = ['big', it]; });
    if (!g) return ''; var pr = shPrice(g[0], g[1][0]), pc = Math.min(100, Math.round(w / Math.max(1, pr) * 100)), T = x3Tg();
    var nm = g[1][1] + (g[0] === 'big' && g[1][0] === 'statue' && T.statue ? ' · ' + T.statue.n : g[0] === 'big' && g[1][0] === 'stand' && T.stand ? ' · ' + T.stand : '');
    return '<div class="sh-goal3"><span class="g3t">🎯 목표 <b>' + esc(nm) + '</b></span><u><i style="width:' + pc + '%"></i></u><span class="g3n"><b>' + wonN(w) + '</b> / ' + wonN(pr) + ' · ' + x3Eta(pr) + '</span><button type="button" class="ghost" data-shtop="big">바꾸기</button></div>'; }
  function shWorn3() { var s = shop(), U = SH_UI, L = [], n = 0;
    SH_GRP.forEach(function (x) { (x[2] || []).forEach(function (c) { var g = shCat(c); if (!g || g.multi || shHid(c) || c === 'title') return; n++; var id = (s.eq || {})[c] || 'base', it = shOwn(c, id) ? shItem(c, id) : null;
      if (it && id !== 'base') L.push('<button type="button" class="sh-chip" data-shcat="' + c + '"><small>' + esc(g.name.split(' ')[0]) + '</small>' + esc(it[1]) + '</button>'); }); });
    return '<div class="sh-worn3"><b>👕 입은 것</b><div class="sh-chips">' + (L.length ? L.join('') : '<span class="sh-chip0">아직 모두 기본 차림</span>') + '</div><button type="button" class="ghost sh-wall" data-shwall="1">' + n + '칸 전부 ' + (U.wornAll ? '접기 ▴' : '보기 ▾') + '</button></div>' + (U.wornAll ? shWornHtml() : ''); }
  function shTabs3() { var U = SH_UI, yy = seaYY(), left = yy ? SEA_ED.filter(function (e) { return !shOwn(e[0], 's' + yy); }).length : 0;
    var T = [['sea', '🆕 이번 시즌', left ? left + '' : ''], ['use', '🧪 한 번 쓰기', ''], ['big', '🏆 큰 목표', ''], ['look', '🎨 꾸미기', ''], ['mine', '👕 내 옷장', ''], ['book', '📒 가계부', '']];
    var sv = shop(), wn = 0; SH_GRP.forEach(function (x) { (x[2] || []).forEach(function (c) { var g = shCat(c), id = (sv.eq || {})[c]; if (g && !g.multi && c !== 'title' && id && id !== 'base' && shOwn(c, id)) wn++; }); });
    var wbtn = '<button type="button" class="sh-wt' + (U.wornAll ? ' on' : '') + '" data-shwall="1">👕 입은 것 ' + wn + (U.wornAll ? ' ▴' : ' ▾') + '</button>';
    return '<div class="sh-tabs3">' + T.map(function (t) { var on = t[0] === 'mine' ? U.top === 'look' && U.cat === 'mine' : t[0] === 'look' ? U.top === 'look' && U.cat !== 'mine' : U.top === t[0];
      if (t[0] === 'book') return wbtn + '<button type="button" data-yclog="1">' + t[1] + '</button>';
      return '<button type="button" class="' + (on ? 'on' : '') + '" ' + (t[0] === 'book' ? 'data-yclog="1"' : 'data-shtop="' + t[0] + '"') + '>' + t[1] + (t[2] ? '<em>' + t[2] + '</em>' : '') + '</button>'; }).join('') + '</div>'; }

  // ── 🆕 이번 시즌: 시즌 에디션 ──
  function seaTab() {
    var yy = Z.yy(); if (!yy) return '<p class="sh-none">시즌 정보를 읽는 중이에요.</p>';
    var lab = Z.lab(yy), n = 0, tot = 0, s = X.shop(), eq = s.eq || {};
    var cards = Z.SEA.map(function (e) { var c = e[0], id = 's' + yy, it = X.item(c, id); if (!it) return ''; var own = X.own(c, id), on = own && eq[c] === id; if (own) n++; else tot += it[2];
      return '<div class="s3-it' + (on ? ' wear' : own ? ' mine' : '') + '" data-shit="' + c + '.' + id + '">' + (on ? '<i class="s3-band">입는 중</i>' : '') + '<div class="s3-pv">' + X.sample(c, id, it) + '</div><b>' + esc(e[1]) + '</b><small>' + esc(WHERE[c] || '') + '</small>'
        + (own ? (on ? '<em class="s3-st wr">✓ 입는 중</em>' : '<em class="s3-st">✓ 보유 · 입기</em>') : buyBtn('data-shbuy="' + c + '.' + id + '"', it[2], '사기 · ')) + '</div>'; }).join('');
    var past = []; for (var y = yy - 1; y >= yy - 12; y--) { var m = Z.SEA.filter(function (e) { return X.own(e[0], 's' + y); }).length; if (m) past.push('<span class="s3-past' + (m === Z.SEA.length ? ' full' : '') + '">' + Z.lab(y) + ' · ' + m + '/' + Z.SEA.length + (m === Z.SEA.length ? ' 🏅' : '') + '</span>'); }
    return '<section class="s3-sec"><div class="s3-h"><h5>🆕 ' + lab + ' 에디션 <small>이번 시즌에만 파는 ' + Z.SEA.length + '개</small></h5><span class="s3-cnt">' + n + ' / ' + Z.SEA.length + ' 모음' + (tot ? ' · 남은 것 ' + coin(tot) : '') + '</span></div>'
      + '<p class="s3-note">시즌 색과 <b>' + lab + '</b> 도장이 들어간 모양이에요. 시즌이 바뀌면 상점에서 내려가고 다시 팔지 않아요. 산 건 계속 입을 수 있어요. ' + (n === Z.SEA.length ? '<b>6개를 다 모아서 트로피룸에 ' + lab + ' 시즌 패가 걸렸어요.</b>' : '6개를 다 모으면 <b>트로피룸에 ' + lab + ' 시즌 패</b>가 걸려요.') + '</p>'
      + '<div class="s3-grid">' + cards + '</div>' + (past.length ? '<div class="s3-pasts"><small>지나간 시즌</small>' + past.join('') + '</div>' : '') + '</section>';
  }

  // ── 🧪 한 번 쓰기 ──
  function cardList() { try { var S = Y.cardsAll ? Y.cardsAll(data()) : null, L = (S && S.list) || [], T = Z.tg(), had = {}; (T.rem || []).forEach(function (k) { had[k] = 1; });
      var seen = {}; return L.filter(function (c) { if (!c || !c.k || had[c.k] || seen[c.k]) return false; seen[c.k] = 1; return true; }).sort(function (a, b) { var ra = (Y.CARD_T && Y.CARD_T[a.t] || {}).rar || 0, rb = (Y.CARD_T && Y.CARD_T[b.t] || {}).rar || 0; return rb - ra || (b.ovr || 0) - (a.ovr || 0); }).slice(0, 24)
        .map(function (c) { var T2 = Y.CARD_T && Y.CARD_T[c.t]; return [c.k, (c.n ? String(c.n).split(' ').slice(-1)[0] : '카드') + ' · ' + (T2 ? T2.ko : c.t) + (c.sea ? ' ' + String(c.sea).replace(/^20(\d\d)\/(\d\d)$/, '$1/$2') : '')]; }); } catch (e) { return []; } }
  function achList() { try { var L = Y.yAchGot ? Y.yAchGot(data()) : [], T = Z.tg(), had = {}; (T.gold || []).forEach(function (k) { had[k] = 1; }); return L.filter(function (a) { return !had[a.id]; }).map(function (a) { return [a.id, a.name + ' · ' + a.cat]; }); } catch (e) { return []; } }
  function slipList() { var s = X.shop(), L = [], T = Z.tg(), had = {}; (T.frame || []).forEach(function (f) { had[f.id] = 1; });
    (s.ttLog || []).forEach(function (t) { if (t && t.res === 'w') L.push(t); }); if (s.toto && s.toto.done && s.toto.res === 'w') L.push(s.toto);
    var seen = {}; return L.filter(function (t) { var id = String(t.id || '') + '|' + (t.at || ''); if (had[id] || seen[id]) return false; seen[id] = 1; return true; }).slice(0, 12)
      .map(function (t) { var id = String(t.id || '') + '|' + (t.at || ''); return [id, String(t.id || '').split('|')[0].slice(0, 10) + ' · ' + (t.legs || []).length + '경기 ×' + (+t.odds || 0).toFixed(2) + ' · +' + wonN(t.win || 0), t]; }); }
  function pickOpts(k) { if (k === 'evt') return EVT.map(function (e) { return [e[0], e[1] + ' · ' + e[2]]; }); if (k === 'rem') return cardList(); if (k === 'gold') return achList(); if (k === 'frame') return slipList(); return []; }
  function picker(k, empty) { var L = pickOpts(k); if (!L.length) return '<div class="s3-pick"><p class="s3-none">' + empty + '</p></div>';
    return '<div class="s3-pick"><div class="s3-opts">' + L.map(function (o) { return '<button type="button" class="' + (UI.val === o[0] ? 'on' : '') + '" data-s3pick="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'
      + '<div class="s3-pk-go">' + buyBtn('data-s3go="' + k + '"' + (UI.val ? '' : ' data-s3need="1"'), Z.USE[k][0] * K, UI.val ? '이걸로 · ' : '하나 고르고 · ') + '<button type="button" class="ghost" data-s3pick="">취소</button></div></div>'; }
  function useTab() {
    var x = Z.x3(), T = Z.tg(), U = Z.USE;
    var row = function (k, state, extra) { var u = U[k]; return '<div class="s3-row' + (UI.pick === k ? ' open' : '') + '"><span class="s3-ic">' + u[1] + '</span><div class="s3-tx"><b>' + esc(u[2]) + '</b><small>' + esc(u[3]) + '</small></div><div class="s3-ac">' + state + '</div>' + (extra || '') + '</div>'; };
    var queued = function (k, nm) { var q = x.q[k]; return q ? '<em class="s3-st wr">✓ 다음 경기에 써요' + (nm ? ' · ' + esc(nm) : '') + '</em>' : ''; };
    var evtNm = x.q.evt ? (EVT.filter(function (e) { return e[0] === x.q.evt.v; })[0] || ['', ''])[1] : '';
    var H = '';
    H += row('paper', queued('paper') || buyBtn('data-s3use="paper"', U.paper[0] * K, '다음 경기에 쓰기 · '));
    var RD = Z.ready || {};
    if (RD.evt !== 0 || x.q.evt) H += row('evt', queued('evt', evtNm) || (UI.pick === 'evt' ? '' : '<button type="button" class="ghost" data-s3use="evt">고르기 · ' + coin(U.evt[0] * K) + '</button>'), UI.pick === 'evt' ? picker('evt', '') : '');
    if (RD.chant !== 0 || x.q.chant) H += row('chant', queued('chant') || buyBtn('data-s3use="chant"', U.chant[0] * K, '다음 경기에 쓰기 · '));
    H += row('rem', (T.rem && T.rem.length ? '<small class="s3-had">리마스터 ' + T.rem.length + '장</small>' : '') + (UI.pick === 'rem' ? '' : '<button type="button" class="ghost" data-s3use="rem">카드 고르기 · ' + coin(U.rem[0] * K) + '</button>'), UI.pick === 'rem' ? picker('rem', '아직 카드가 없어요. 경기에서 카드가 생기면 고를 수 있어요.') : '');
    H += row('gold', (T.gold && T.gold.length ? '<small class="s3-had">금박 ' + T.gold.length + '개</small>' : '') + (UI.pick === 'gold' ? '' : '<button type="button" class="ghost" data-s3use="gold">업적 고르기 · ' + coin(U.gold[0] * K) + '</button>'), UI.pick === 'gold' ? picker('gold', '아직 이룬 커리어 업적이 없어요.') : '');
    H += row('frame', (T.frame && T.frame.length ? '<small class="s3-had">액자 ' + T.frame.length + '개</small>' : '') + (UI.pick === 'frame' ? '' : '<button type="button" class="ghost" data-s3use="frame">슬립 고르기 · ' + coin(U.frame[0] * K) + '</button>'), UI.pick === 'frame' ? picker('frame', 'YagoBet에서 맞힌 슬립이 아직 없어요.') : '');
    return '<section class="s3-sec"><div class="s3-h"><h5>🧪 한 번 쓰기 <small>쓰면 사라져요</small></h5></div><p class="s3-note">다음 경기에 쓰는 건 종류마다 한 번에 하나씩 기다려요. 써도 알림은 안 떠요. 쓴 기록은 📒 가계부에 남아요.</p><div class="s3-rows">' + H + '</div></section>';
  }

  // ── 🏆 큰 목표 + ⬆️ 부품 다듬기 ──
  var BIG_TX = { stand: '팬 채팅 머리 · 신문 특별판 · 극장판 표지에 "○○ 스탠드"', poster: '시즌 결산 표지가 극장판 포스터 모양으로', statue: '트로피룸에 선수 1명 동상 (은퇴한 선수도)', museum: '트로피룸에 역대 시즌 유니폼 벽' };
  function squadList() { var d = data(), L = (d.squad || []).filter(function (p) { return p && p.name; }).slice().sort(function (a, b) { return ((b.goals || 0) + (b.assists || 0) + (b.apps || 0) / 3) - ((a.goals || 0) + (a.assists || 0) + (a.apps || 0) / 3); }).slice(0, 18).map(function (p) { return [String(p.id || 0) + '|' + p.name, p.name + (p.apps ? ' · ' + p.apps + '경기 ' + (p.goals || 0) + '골' : '')]; });
    try { var S = Y.cardsAll ? Y.cardsAll(d) : null; ((S && S.list) || []).forEach(function (c) { if (c && c.t === 'bye' && c.n && !L.some(function (x) { return x[1].indexOf(c.n) === 0; })) L.push([String(c.id || 0) + '|' + c.n, c.n + ' · 은퇴']); }); } catch (e) { } return L; }
  function bigTab() {
    var x = Z.x3(), T = Z.tg(), g = X.cat('big'), d = data(), H = '';
    g.items.forEach(function (it) { if (!it[2]) return; var id = it[0], own = X.own('big', id), pr = it[2], w = X.wallet(), pc = Math.min(100, Math.round(w / pr * 100)), goal = x.goal === 'big.' + id;
      var cur = id === 'stand' && T.stand ? T.stand : id === 'statue' && T.statue ? T.statue.n : '';
      var act = own ? (id === 'stand' || id === 'statue' ? '<em class="s3-st">✓ 가짐' + (cur ? ' · ' + esc(cur) : '') + '</em><button type="button" class="ghost" data-s3set="' + id + '">' + (cur ? '바꾸기' : id === 'stand' ? '이름 짓기' : '선수 고르기') + '</button>' : '<em class="s3-st">✓ 가짐 · 켜져 있어요</em>')
        : (goal ? '<em class="s3-st wr">🎯 목표</em>' : '<button type="button" class="ghost" data-s3goal="big.' + id + '">🎯 목표로</button>') + buyBtn('data-s3big="' + id + '"', pr, '사기 · ');
      var set = UI.pick === 'set.' + id ? (id === 'stand' ? '<div class="s3-pick"><input type="text" class="s3-name" data-s3name="1" maxlength="12" placeholder="예: 스완 스탠드" value="' + esc(UI.name) + '"><small>12자까지 · 팬 채팅 머리 · 신문 · 표지에 그대로 나와요</small><div class="s3-pk-go"><button type="button" class="primary" data-s3save="stand">저장</button><button type="button" class="ghost" data-s3pick="">취소</button></div></div>'
        : '<div class="s3-pick"><div class="s3-opts">' + squadList().map(function (o) { return '<button type="button" class="' + (UI.val === o[0] ? 'on' : '') + '" data-s3pick="' + esc(o[0]) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div><div class="s3-pk-go"><button type="button" class="primary" data-s3save="statue"' + (UI.val ? '' : ' disabled') + '>이 선수로</button><button type="button" class="ghost" data-s3pick="">취소</button></div></div>') : '';
      H += '<div class="s3-big' + (own ? ' mine' : '') + (goal ? ' goal' : '') + '"><span class="s3-ic">' + it[3] + '</span><div class="s3-tx"><b>' + esc(it[1]) + '</b><small>' + esc(BIG_TX[id] || '') + '</small>' + (own ? '' : '<div class="s3-bar"><u><i style="width:' + pc + '%"></i></u><span>' + wonN(w) + ' / ' + wonN(pr) + ' · ' + esc(x3Eta(pr)) + '</span></div>') + '</div><div class="s3-ac">' + act + '</div>' + set + '</div>'; });
    // ⬆️ 부품 다듬기: Lv2 = 40% · Lv3 = 80% of the part's price, outline only
    var s = X.shop(), lv = x.lv, P = [];
    Z.LV.forEach(function (c) { var cg = X.cat(c); if (!cg) return; cg.items.forEach(function (it) { if (!it[2] || !X.own(c, it[0])) return; var k = c + '.' + it[0], n = +lv[k] || 1, nx = n < 3 ? Math.round(it[2] * (n === 1 ? 0.4 : 0.8) / K) * K : 0, worn = (s.eq || {})[c] === it[0];
      P.push('<div class="s3-lv"><span><b>' + esc(it[1]) + '</b><small>' + esc(cg.name.replace(/^\S+\s/, '')) + (worn ? ' · 입는 중' : '') + '</small></span><em class="lv' + n + '">Lv' + n + '</em>' + (nx ? buyBtn('data-s3lv="' + k + '"', nx, 'Lv' + (n + 1) + ' · ') : '<em class="s3-st">✓ 끝까지 다듬음</em>') + '</div>'); }); });
    return '<section class="s3-sec"><div class="s3-h"><h5>🏆 큰 목표 <small>몇 시즌 모아서 · 한 번 사면 영구</small></h5></div><p class="s3-note">🎯 목표로 걸면 상점 맨 위 막대에 “이 속도면 언제”가 나와요 (지난 시즌 들어온 코인 기준, 처음엔 시즌 13,000 Y로 계산).</p><div class="s3-bigs">' + H + '</div></section>'
      + '<section class="s3-sec"><div class="s3-h"><h5>⬆️ 부품 다듬기 <small>가진 부품 마감 · Lv2 금테 40% · Lv3 이중 금테 80%</small></h5></div>' + (P.length ? '<div class="s3-lvs">' + P.join('') + '</div>' : '<p class="s3-none">다듬을 수 있는 부품이 아직 없어요. 📺 중계 · 팬 채팅의 채팅 창 틀 · 내 닉 · 상단 카드 · 예측 티켓, 🏟 감독 명패, 🎴 카드 뒷면을 사면 여기서 다듬을 수 있어요.</p>') + '</section>';
  }

  // ── actions ──
  function done() { X.save(); Z.mirror(); X.apply(); X.draw(); }
  function useBuy(k, v) { var x = Z.x3(), u = Z.USE[k], raw = u[0] * K, T = Z.tg(); if (!u) return false;
    if (k === 'paper' || k === 'evt' || k === 'chant') { if (x.q[k]) return false; if (k === 'evt' && !v) return false; if (!Z.spend('use.' + k, raw, u[2] + (k === 'evt' ? ' · ' + ((EVT.filter(function (e) { return e[0] === v; })[0] || [0, v])[1]) : ''))) return false; Z.x3().q[k] = { at: Date.now(), v: v || '' }; return true; }
    if (!v) return false; var o = pickOpts(k).filter(function (p) { return p[0] === v; })[0]; if (!o) return false;
    if (!Z.spend('use.' + k, raw, u[2] + ' · ' + o[1])) return false; T = Z.tg();   // spend may have taken the other window's store
    if (k === 'rem') (T.rem = T.rem || []).unshift(v);
    else if (k === 'gold') (T.gold = T.gold || []).unshift(v);
    else if (k === 'frame') { var t = o[2] || {}; (T.frame = T.frame || []).unshift({ id: v, day: String(t.id || '').split('|')[0].slice(0, 10), n: (t.legs || []).length, o: (+t.odds || 0).toFixed(2), w: Math.round((t.win || 0) / K) }); if (T.frame.length > 12) T.frame.length = 12; try { if (window.YG && YG.ybet && YG.ybet.pin) YG.ybet.pin(v); } catch (e) { } }   // keep the framed slip past the 100 log
    return true; }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-s3use],[data-s3pick],[data-s3go],[data-s3goal],[data-s3big],[data-s3set],[data-s3save],[data-s3lv]') : null; if (!t || !t.closest('#ysk-shop')) return;
    e.preventDefault(); e.stopPropagation(); try { if (Z.sync) Z.sync(); } catch (er) { } var s = X.shop(); if (!s) return; var x = Z.x3();
    if (t.hasAttribute('data-s3use')) { var k = t.getAttribute('data-s3use'); if (k === 'paper' || k === 'chant') { useBuy(k); done(); return; } UI.pick = k; UI.val = ''; X.draw(); return; }
    if (t.hasAttribute('data-s3pick')) { var v = t.getAttribute('data-s3pick'); if (!v) { UI.pick = ''; UI.val = ''; } else UI.val = v; X.draw(); return; }
    if (t.hasAttribute('data-s3go')) { if (useBuy(t.getAttribute('data-s3go'), UI.val)) { UI.pick = ''; UI.val = ''; } done(); return; }
    if (t.hasAttribute('data-s3goal')) { x.goal = t.getAttribute('data-s3goal'); s.rev = Date.now(); done(); return; }
    if (t.hasAttribute('data-s3big')) { var id = t.getAttribute('data-s3big'); if (X.own('big', id) || !Z.buy('big', id)) return; s.rev = Date.now(); if (x.goal === 'big.' + id) delete x.goal; if (id === 'stand' || id === 'statue') { UI.pick = 'set.' + id; UI.val = ''; UI.name = ''; } done(); return; }
    if (t.hasAttribute('data-s3set')) { var id2 = t.getAttribute('data-s3set'), T0 = Z.tg(); UI.pick = 'set.' + id2; UI.val = ''; UI.name = id2 === 'stand' ? T0.stand || '' : ''; X.draw(); return; }
    if (t.hasAttribute('data-s3save')) { var w = t.getAttribute('data-s3save'), T = Z.tg(), d = data();
      if (w === 'stand') { var nm = String(UI.name || '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); if (!nm) return; T.stand = nm; }
      else { var q = String(UI.val || '').split('|'); if (!q[1]) return; T.statue = { id: +q[0] || 0, n: q.slice(1).join('|'), c: d.club || '', s: String(d.season || '') }; }
      s.rev = Date.now(); Z.log('big.' + w, 0, (w === 'stand' ? '응원석 이름 · ' + T.stand : '레전드 동상 · ' + T.statue.n)); UI.pick = ''; UI.val = ''; done(); return; }
    if (t.hasAttribute('data-s3lv')) { var lk = t.getAttribute('data-s3lv'), p = lk.split('.'), it = X.item(p[0], p[1]); if (!it || !X.own(p[0], p[1])) return; var n = +x.lv[lk] || 1; if (n >= 3) return; var raw = Math.round(it[2] * (n === 1 ? 0.4 : 0.8) / K) * K;
      if (!Z.spend('lv.' + lk, raw, '부품 다듬기 · ' + it[1] + ' Lv' + (n + 1))) return; Z.x3().lv[lk] = n + 1; done(); return; }
  }, true);
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute('data-s3name')) UI.name = t.value; }, true);

  var CSS = '#ysk-shop .s3-sec{margin:0 0 16px}#ysk-shop .s3-h{display:flex;align-items:baseline;gap:10px;margin:2px 0 4px}#ysk-shop .s3-h h5{margin:0;font-size:15px;font-weight:900}#ysk-shop .s3-h h5 small{font-size:11.5px;font-weight:600;color:var(--muted);margin-left:6px}'
    + '#ysk-shop .s3-cnt{margin-left:auto;font-size:12px;font-weight:800;color:var(--uic3_18_1, #f5d27a);white-space:nowrap}#ysk-shop .s3-note{margin:0 0 10px;font-size:12px;line-height:1.5;color:var(--muted)}#ysk-shop .s3-note b{color:var(--ink)}'
    + '#ysk-shop .s3-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:10px}'
    + '#ysk-shop .s3-it{position:relative;display:grid;gap:3px;justify-items:start;padding:10px;border-radius:12px;border:1px solid var(--uin13,#2a3346);background:var(--uin9,#161c27);cursor:pointer;overflow:hidden;min-width:0}#ysk-shop .s3-it:hover{border-color:var(--uin18, #4a5874)}'
    + '#ysk-shop button.ghost:not(.yst-o){background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.16);color:var(--uin38, #e8edf5)}'   /* fab609-s1: light theme ghost buttons leaked white on the dark shop */
    + '#ysk-shop .s3-it .s3-buy{max-width:100%;white-space:normal;display:inline-flex;flex-wrap:wrap;align-items:center;justify-content:center;column-gap:4px;line-height:1.25}#ysk-shop .s3-it .s3-buy small{flex-basis:100%;text-align:center}#ysk-shop .s3-it .s3-pv{max-width:100%;overflow:hidden}#ysk-shop .s3-it .ovpv{max-width:100%}'   /* fab609-s2: 모자라요 + preview inside the card */
    + '#ysk-shop .s3-it.wear{border:2px solid var(--uic3_16_1, #f4b223);padding-top:26px}#ysk-shop .s3-it.mine{border-color:var(--uic5_11_1, #2f8a5a);box-shadow:inset 0 -3px 0 var(--uic5_13_1, #1fa463)}'
    + '#ysk-shop .s3-band{position:absolute;left:0;right:0;top:0;height:18px;background:var(--uic3_16_1, #f4b223);color:var(--uin7, #14110a);font-style:normal;font-size:11px;font-weight:900;text-align:center;line-height:18px}'
    + '#ysk-shop .s3-pv{width:100%;height:58px;display:grid;place-items:center;overflow:hidden;border-radius:8px;background:rgba(0,0,0,.25)}#ysk-shop .s3-it>b{font-size:13px;font-weight:900}#ysk-shop .s3-it>small{font-size:11px;color:var(--muted)}'
    + '#ysk-shop .s3-st{font-style:normal;font-size:11.5px;font-weight:900;padding:2px 9px;border-radius:7px;border:1px solid var(--uic5_11_1, #2f8a5a);color:var(--uic5_17_1, #5ee59a);background:rgba(var(--uic5_13_1r, 31, 164, 99), .12);white-space:nowrap}#ysk-shop .s3-st.wr{border-color:var(--uic3_11_1, #8a6a12);color:var(--uic3_16_1, #f4b223);background:rgba(var(--uic3_16_1r, 244, 178, 35), .12)}'
    + '#ysk-shop .s3-buy{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;padding:5px 12px;font-size:13px}#ysk-shop .s3-buy:disabled{background:transparent!important;border:1px dashed var(--uic3_9_0, #6b5a2a)!important;color:var(--uic3_15_0, #c9b27a)!important;box-shadow:none!important;cursor:default;opacity:1}#ysk-shop .s3-it .s3-buy{padding:4px 12px;font-size:13px;margin-top:3px}#ysk-shop .s3-buy small{font-size:10.5px;font-weight:700;opacity:.85;margin-left:4px}'
    + '#ysk-shop .s3-pasts{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:10px}#ysk-shop .s3-pasts small{font-size:11px;color:var(--muted)}#ysk-shop .s3-past{font-size:11.5px;font-weight:800;padding:2px 8px;border-radius:6px;border:1px solid var(--uin13,#2a3346)}#ysk-shop .s3-past.full{border-color:var(--uic3_15_1, #d4af37);color:var(--uic3_18_1, #f5d27a)}'
    + '#ysk-shop .s3-rows,#ysk-shop .s3-bigs,#ysk-shop .s3-lvs{display:grid;gap:8px}'
    + '#ysk-shop .s3-row,#ysk-shop .s3-big{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:4px 12px;align-items:center;padding:10px 12px;border-radius:12px;border:1px solid var(--uin13,#2a3346);background:var(--uin9,#161c27)}'
    + '#ysk-shop .s3-big.mine{border-color:var(--uic5_11_1, #2f8a5a)}#ysk-shop .s3-big.goal{border-color:var(--uic3_16_1, #f4b223)}#ysk-shop .s3-ic{font-size:22px;text-align:center}#ysk-shop .s3-tx{min-width:0}#ysk-shop .s3-tx b{display:block;font-size:13.5px;font-weight:900}#ysk-shop .s3-tx small{display:block;font-size:11.5px;color:var(--muted);line-height:1.4}'
    + '#ysk-shop .s3-ac{display:flex;gap:6px;align-items:center;justify-content:flex-end;flex-wrap:wrap}#ysk-shop .s3-had{font-size:11px;color:var(--muted);white-space:nowrap}'
    + '#ysk-shop .s3-bar{display:grid;gap:3px;margin-top:5px}#ysk-shop .s3-bar u{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}#ysk-shop .s3-bar u i{display:block;height:100%;background:linear-gradient(90deg,var(--uic3_16_1, #f4b223),var(--uic3_18_1, #ffd166))}#ysk-shop .s3-bar span{font-size:11px;color:var(--muted)}'
    + '#ysk-shop .s3-pick{grid-column:1/-1;display:grid;gap:8px;padding:8px 0 2px}#ysk-shop .s3-opts{display:flex;flex-wrap:wrap;gap:6px;max-height:150px;overflow:auto}#ysk-shop .s3-opts button{font:inherit;font-size:12px;padding:4px 10px;border-radius:8px;border:1px solid var(--uin13,#2a3346);background:rgba(255,255,255,.03);color:inherit;cursor:pointer;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#ysk-shop .s3-opts button.on{border-color:var(--uic3_16_1, #f4b223);background:rgba(var(--uic3_16_1r, 244, 178, 35), .14);color:var(--uic3_18_1, #ffd166)}'
    + '#ysk-shop .s3-pk-go{display:flex;gap:6px;align-items:center}#ysk-shop .s3-none{font-size:12px;color:var(--muted);margin:0}#ysk-shop .s3-name{font:inherit;font-size:13px;padding:6px 10px;border-radius:8px;border:1px solid var(--uin13,#2a3346);background:rgba(0,0,0,.25);color:inherit;max-width:260px}#ysk-shop .s3-pick>small{font-size:11px;color:var(--muted)}'
    + '#ysk-shop .s3-lv{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:10px;align-items:center;padding:7px 12px;border-radius:10px;border:1px solid var(--uin13,#2a3346)}#ysk-shop .s3-lv b{display:block;font-size:12.5px}#ysk-shop .s3-lv small{display:block;font-size:11px;color:var(--muted)}#ysk-shop .s3-lv em.lv1,#ysk-shop .s3-lv em.lv2,#ysk-shop .s3-lv em.lv3{font-style:normal;font-weight:900;font-size:12px;padding:1px 7px;border-radius:5px;border:1px solid var(--uin18, #4a5874)}#ysk-shop .s3-lv em.lv2{border-color:var(--uic3_15_1, #d4af37);color:var(--uic3_18_1, #f5d27a)}#ysk-shop .s3-lv em.lv3{border:3px double var(--uic3_15_1, #d4af37);color:var(--uic3_18_1, #f5d27a)}';
  CSS += ''
      // shop-top-v1 (코인샵 3차): money row · goal bar · worn chips · six tabs
      + '#ysk-shop .sh-hd3>b{flex:none}#ysk-shop .sh-money{margin-left:auto;display:flex;gap:8px;align-items:stretch;min-width:0}'
      + '#ysk-shop .sh-m{display:grid;gap:0;padding:4px 12px;border-radius:10px;border:1px solid var(--uin13,#2a3346);background:rgba(255,255,255,.03);min-width:0}#ysk-shop .sh-m small{font-size:10.5px;font-weight:700;color:var(--muted);white-space:nowrap}#ysk-shop .sh-m>b{font-size:16px;font-weight:900;white-space:nowrap;display:flex;align-items:center;gap:4px}'
      + '#ysk-shop .sh-m.mw{border-color:rgba(var(--uic3_16_1r, 244, 178, 35), .55);background:linear-gradient(90deg,rgba(var(--uic3_16_1r, 244, 178, 35), .14),rgba(var(--uic3_16_1r, 244, 178, 35), .04))}#ysk-shop .sh-m.mw>b{color:var(--uic3_18_1, #ffd166);font-size:18px}#ysk-shop .sh-m.mb>b{color:var(--uic5_17_1, #5ee59a)}'
      + '#ysk-shop .ybet{font-weight:900;color:inherit}#ysk-shop .ybet span{color:var(--uic5_14_2, #22c55e)}'
      + '#ysk-shop .sh-goal3{display:grid;grid-template-columns:auto minmax(80px,1fr) auto auto;gap:12px;align-items:center;padding:8px 18px;border-bottom:1px solid rgba(255,255,255,.06)}#ysk-shop .sh-goal3 .g3t{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:360px}#ysk-shop .sh-goal3 .g3t b{color:var(--uic3_18_1, #ffd166)}'
      + '#ysk-shop .sh-goal3 u{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.08);overflow:hidden}#ysk-shop .sh-goal3 u i{display:block;height:100%;background:linear-gradient(90deg,var(--uic3_16_1, #f4b223),var(--uic3_18_1, #ffd166))}#ysk-shop .sh-goal3 .g3n{font-size:12px;color:var(--muted);white-space:nowrap}#ysk-shop .sh-goal3 .g3n b{color:var(--ink)}'
      + '#ysk-shop .sh-worn3{display:flex;gap:10px;align-items:center;padding:7px 18px;border-bottom:1px solid rgba(255,255,255,.06);min-width:0}#ysk-shop .sh-worn3>b{font-size:12.5px;white-space:nowrap}'
      + '#ysk-shop .sh-chips{display:flex;gap:6px;flex:1;min-width:0;overflow:hidden;flex-wrap:nowrap;mask-image:linear-gradient(90deg,#000 92%,transparent)}#ysk-shop .sh-chip{flex:none;font:inherit;font-size:12px;font-weight:800;padding:3px 10px;border-radius:999px;border:1px solid var(--uic3_12_1, #a67c12);background:rgba(var(--uic3_16_1r, 244, 178, 35), .12);color:var(--uic3_18_1, #ffd166);cursor:pointer;white-space:nowrap}#ysk-shop .sh-chip small{font-size:11px;margin-right:4px}#ysk-shop .sh-chip0{font-size:12px;color:var(--muted)}#ysk-shop .sh-wall{flex:none;font-size:12px;white-space:nowrap}'
      + '#ysk-shop .sh-worn3+.sh-worn{max-height:220px;overflow:auto}'
      + '#ysk-shop .sh-tabs3{display:flex;gap:6px;padding:8px 18px;border-bottom:1px solid rgba(255,255,255,.06);overflow-x:auto}#ysk-shop .sh-tabs3 button{flex:none;font:inherit;font-size:13px;font-weight:800;padding:6px 14px;border-radius:10px;border:1px solid var(--uin13,#2a3346);background:rgba(255,255,255,.03);color:inherit;cursor:pointer;white-space:nowrap}'
      + '#ysk-shop .sh-tabs3 .sh-wt{display:none;margin-left:auto}#ysk-shop .sh-tabs3 .sh-wt+[data-yclog]{margin-left:0}@media (max-height:860px){#ysk-shop .sh-worn3{display:none}#ysk-shop .sh-tabs3 .sh-wt{display:inline-block}}@media (max-height:760px){#ysk-shop.s3look .sh-goal3{display:none}}'
      + '#ysk-shop.s3look .sh-grps{gap:6px}#ysk-shop.s3look .sh-grps .mine-b{display:none!important}#ysk-shop.s3look .sh-grps button{flex-direction:row!important;align-items:center!important;gap:8px!important;padding:6px 12px!important;min-height:0!important}#ysk-shop.s3look .sh-grps button small{font-size:11px!important}'
      + '#ysk-shop .sh-tabs3 button.on{border-color:var(--uic3_16_1, #f4b223);background:rgba(var(--uic3_16_1r, 244, 178, 35), .16);color:var(--uic3_18_1, #ffd166)}#ysk-shop .sh-tabs3 button em{font-style:normal;font-size:11px;font-weight:900;margin-left:6px;padding:0 6px;border-radius:999px;background:var(--uic1_8_1, #7a1f2b);color:var(--uic3_18_1, #fde68a)}#ysk-shop .sh-tabs3 [data-yclog]{margin-left:auto}';
  if (!document.getElementById('s3Css')) { var st = document.createElement('style'); st.id = 's3Css'; st.textContent = CSS; document.head.appendChild(st); }
  Y.shop.__ext = Object.assign(Y.shop.__ext || {}, { money: function () { return shMoney(); }, goal3: function () { return shGoal3(); }, worn3: function () { return shWorn3(); }, tabs3: function () { return shTabs3(); }, tab: function (t) { try { return t === 'sea' ? seaTab() : t === 'use' ? useTab() : t === 'big' ? bigTab() : ''; } catch (e) { try { Y.diag && Y.diag('shop3', e); } catch (er) { } return '<p class="sh-none">이 탭을 그리다 문제가 생겼어요.</p>'; } } });
})();
