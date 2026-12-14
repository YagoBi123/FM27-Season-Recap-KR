/* Yagobi — 매치데이 팬 채팅. Dialogue is loaded on the first live match. */
(function () {
  'use strict';
  // Settings, identities and local state. No match dialogue is loaded at boot.
  var Y = window.YG;
  if (!Y) return;
  // Shared non-chat surfaces also run before kick-off (wallet, predictions, results).
  var club = { SHOP: [] }, styleRetry = 0, bookRetry = 0, voiceSource, voiceCache;
  function needStyles() {
    if (Y.fcStyles || !Y.loadMod || styleRetry > Date.now()) return;
    styleRetry = Date.now() + 4000;
    Y.loadMod('fcstyles');
  }
  function hasBook() { return !!(Y.fcLines && Y.fcLines.voices && Y.fcLines.pool); }
  function requestBook() {
    if (hasBook() || !Y.loadMod || bookRetry > Date.now()) return;
    waiting = waiting.filter(function (job) { return C && job.id === C.id && Date.now() - job.at < 4000; });
    bookRetry = Date.now() + 4000;
    Y.loadMod('fclines', flushBook);
  }
  // Optional voices can wait for a fast cache hit. Never replay stale scenes
  // if the request failed, the window changed fixtures or PK/FT took over.
  var waiting = [];
  function untilBook(fn, args) {
    if (hasBook()) return false;
    if (C && waiting.length < 24) waiting.push({ id: C.id, at: Date.now(), phase: phase(), fn: fn, args: Array.from(args) });
    return true;
  }
  function flushBook() {
    if (!hasBook()) return;
    var batch = waiting; waiting = [];
    if (!C || !cfg().on) return;
    batch.forEach(function (job) {
      if (job.id !== C.id || Date.now() - job.at >= 4000 || job.phase !== phase()) return;
      job.fn.apply(null, job.args);
    });
  }
  // Never assert a score, winner, or player while the line book is unavailable.
  var NEUTRAL = ['우리 팀 응원한다', '다 같이 보자', '다들 보고 있지?', '끝까지 함께하자'];
  function fallbackLine(sit) {
    if (/^pk|^so/i.test(sit)) return ['숨 참고 보는 중', '떨린다 진짜'];
    if (/^(ft|post)/i.test(sit)) return ['다들 고생했다'];
    return NEUTRAL;
  }
  var SAFE = {
    L: { mom: { loR: NEUTRAL } }, extra: {}, SH_TL: NEUTRAL,
    MODL: { join: ['채팅에 입장했어'], goal: ['우리 팀 득점!'], conc: ['상대 팀 득점'],
      slow: ['잠시 천천히 채팅해 줘'], redU: ['우리 팀 퇴장'], redT: ['상대 팀 퇴장'],
      half: ['전반 끝'], half2: ['후반 시작'], ftW: ['경기 끝'], ftD: ['경기 끝'], ftL: ['경기 끝'] },
    MEREACT: { first: NEUTRAL, any: NEUTRAL, q: NEUTRAL, sub: NEUTRAL, hype: NEUTRAL, troll: NEUTRAL },
    YR: { t1: NEUTRAL, t2: NEUTRAL, t3: NEUTRAL, t4: NEUTRAL, t5: NEUTRAL },
    DQ_THX: ['후원 고마워!'], DQ_THX_BIG: ['고마워!'], DQ_THX_LEG: ['고마워!'],
    DQ_PGADD: ['같이 응원할게'], DQ_PGHIT: ['공약 달성!'], DQ_PGCH: ['해냈다!', '좋았어!']
  };
  function books() {
    if (!hasBook()) return SAFE;
    if (voiceSource !== Y.fcLines) {
      voiceCache = Y.fcLines.voices(CUR);
      voiceSource = Y.fcLines;
    }
    return voiceCache;
  }
  function noPay() { try { var d = Y.state && Y.state.data; return !!(d && d.archive) || repOn(); } catch (e) { return false; } }
  function repOn() { try { if (C && C.rep) return true; var R = FC && FC.rep; if (!R || !R.id || Date.now() - (R.at || 0) > 2 * 3600000) return false; return !(C && C.id && C.id !== R.id); } catch (e) { return false; } }
  var esc = Y.esc;
  var QUIET = true, POT_K = 0.5, ECON_K = 1.35, QX = { mgr: 1 };
  var DQ_MAX = 7, DQ_BIG = 2, DQ_K = 0.5;
  var ACH_CUT = { sub: 1, club: 1, chat: 1, coin: 1, win: 1, streak: 1, cs: 1, goals: 1, final: 1 };
  var RETIRE = { chat: 1, flag: 1, mascot: 1, nick: 1, alert: 1, gear: 1, boost: 1, entry: 1, pitch: 1, sb: 1, mom: 1, cframe: 1 };
  var RET2_IT = { 'sbst.gloss': 'flat', 'sbst.slim': 'flat', 'sbst.split': 'flat', 'sbst.minimal': 'flat' };
  var RET_WAVES = [['ret1', Object.assign({}, RETIRE), null, '야고비 6 화면에 안 보이는 꾸미기'], ['ret2', { speech: 1 }, RET2_IT, 'FM에 전달되지 않거나 똑같은 모양이라 합친 꾸미기']];
  RET_WAVES.slice(1).forEach(function (w) { Object.keys(w[1]).forEach(function (c) { RETIRE[c] = 1; }); });
  var CFG_KEY = 'yagobi.fanchat';
  function cfg() { var c = Y.loadJson(CFG_KEY, null) || {}; return { on: c.on !== false, ov: c.ov !== false && (Y.loadJson('yagobi.overlay', {}) || {}).on !== false, me: c.me === true, nick: String(c.nick || '감독').slice(0, 14), ovn: +c.ovn >= 3 && +c.ovn <= 28 ? Math.round(+c.ovn) : 14, fold: c.fold === true,   /* fold-off-v1 (jacob 12-07 "기본값을 끄기로 해"): 조용할 땐 접기 is off unless picked */ speed: c.speed || 'mid', heat: c.heat === 'mild' || c.heat === 'hot' || c.heat === 'mid' ? c.heat : c.troll === false ? 'mild' : 'mid' /* heat-v1: 채팅 수위 순한맛 · 보통 · 매운맛 (an old '분탕 없음' = 순한맛) */, troll: c.heat ? c.heat !== 'mild' : c.troll !== false, rival: c.rival !== false, don: c.don !== false, pred: c.pred !== false, concept: /^(global|gall|away|tac)$/.test(c.concept) ? c.concept : '' /* cc-v1 채팅 컨셉 ('' = 스트리머 방) */ }; }
  function setCfg(k, v) { var c = Y.loadJson(CFG_KEY, null) || {}; c[k] = v; if (k === 'heat') HEAT = v; Y.saveJson(CFG_KEY, c);
    if (k === 'pred' && v === false) try { club.predOffRefund?.(); } catch (e) { Y.diag('fanchat', e); }   // off-v1 (jacob 12-11 "끌수있게하까"): switching 예측·프로토 off gives every open coin back

    if (k === 'ov') { var o = Y.loadJson('yagobi.overlay', {}) || {}; o.on = !!v; Y.saveJson('yagobi.overlay', o); }
  }
  function rnd(a) { return a[Math.floor(Math.random() * a.length)]; }
  function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function chance(p) { return Math.random() < p; }
  function shortName(n) {
    n = String(n || '').trim(); if (!n) return '';
    var w = n.split(/\s+/), drop = /^(FC|AFC|CF|SC|시티|유나이티드|타운|로버스|애슬레틱|원더러스|앨비언|호트스퍼|카운티|아가일|빌라|노스엔드|웬즈데이)$/;
    if (w.length > 1 && drop.test(w[w.length - 1])) w.pop();
    var s = w.join(' '); return s.length > 6 ? w[0] : s;
  }
  function last(n) { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').pop(); }
  function hue(s) { var h = 0; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function chips(word, cls) { return '<span class="fc-ch ' + (cls || '') + '">' + Array.prototype.map.call(String(word), function (c) { return c === ' ' ? '' : '<i>' + esc(c) + '</i>'; }).join('') + '</span>'; }
  function hasB(w) { w = String(w || ''); var c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? (c - 0xAC00) % 28 !== 0 : /([lmn]|ng|[013678])$/i.test(w); }
  var JOS = { '가': ['이', '가'], '이': ['이', '가'], '를': ['을', '를'], '을': ['을', '를'], '는': ['은', '는'], '은': ['은', '는'], '와': ['과', '와'], '과': ['과', '와'], '아': ['아', '야'], '이도': ['이도', '도'], '이랑': ['이랑', '랑'], '이었으면': ['이었으면', '였으면'] };
  var CUR = { name: 'Y코인', mark: 'Y', per: 1000 };
  function wonN(n) { return Math.round((+n || 0) / CUR.per).toLocaleString('ko-KR'); }
  function wonT(n) { return wonN(n) + ' ' + CUR.name; }
  function won(n) { return '<i class="ycn"></i>' + wonN(n); }
  var PER = {
    jjin: ['찐팬', '💚', 10, 9], troll: ['분탕', '😈', 3, 3], rival: ['상대 팬', '🆚', 3, 4], tac: ['훈수 전술가', '📋', 3, 2], doom: ['비관러', '🌧️', 2, 2],
    stat: ['스탯충', '📊', 2, 2], newb: ['뉴비', '🔰', 2, 2], old: ['올드팬', '👴', 2, 2], mom: ['선수 가족', '💞', 0.6, 1], joke: ['드립러', '🤡', 3, 3], prophet: ['예언가', '🔮', 1, 1],
    live: ['직관러', '🏟️', 2, 2], abroad: ['해외팬', '🌏', 1.5, 2], youth: ['유스덕후', '🌱', 1.2, 1], xfer: ['이적시장러', '💸', 1.5, 2], caster: ['해설충', '🎙️', 1.5, 1], capo: ['응원단장', '📣', 1.5, 1], press: ['찌라시 기자', '📰', 1, 1], fmer: ['FM러', '🎮', 1.5, 2],   // ch-scale-v1: 8 more kinds
    crowd: ['시청자', '👀', 9, 14]
  };
  var ADJ = ['새벽의', '야근하는', '배고픈', '졸린', '행복한', '반차쓴', '직관가는', '소심한', '월급날', '출근길', '퇴근한', '자취하는', '방구석', '주말의', '기숙사', '편의점', '동네', '전설의', '조용한', '눈물의', '수요일의', '비오는날', '잠못드는', '용감한'];
  var NOUN = ['수달', '감자', '두부', '펭귄', '너구리', '붕어빵', '호떡', '고양이', '라면', '김밥', '곰돌이', '다람쥐', '만두', '오리', '햄스터', '고구마', '떡볶이', '도토리', '부엉이', '계란말이', '식빵', '젤리', '해달', '참새'];
  var NICK = {
    troll: ['어차피짐', '팩트폭격기', '감독나가', '중립기어', '관종1호', '아무말대잔치', '반대로말함', '훈수의신', '심판편', '구경만함', '채팅창지배자', '노잼판독기'],
    tac: ['전술노트', '하프스페이스', '라인컨트롤', '게겐프레싱', '점유율신봉자', 'xG연구소', '포백장인', '전방압박러', '역습교과서'],
    stat: ['숫자는정직해', '기록실장', '데이터수집가', '평점계산기', '스탯마스터', '엑셀장인'],
    newb: ['축구입문3일차', '오프사이드뭐임', '룰공부중', '첫경기시청', '친구따라옴', '규칙모름'],
    joke: ['치킨시킴', '라면물올림', '회사몰래봄', '과제미루는중', '야식러', '방구석해설', '리모컨어디감', '이불밖은위험'],
    prophet: ['예언의신', '점쟁이문어', '적중률87퍼', '스코어예측러', '미래에서옴'],
    doom: ['어차피강등', '한숨장인', '기대안함', '불안감MAX', '현실주의자', '마음의준비']
  };
  var ROM = ['minjun', 'jiho', 'seojun', 'dohyun', 'hyunwoo', 'junho', 'taeyang', 'sungmin', 'yuna', 'jiwoo', 'kim', 'park', 'lee', 'choi', 'jung', 'ppang', 'gomdori', 'soccer', 'footy', 'goal', 'kick', 'striker', 'keeper', 'ultra', 'blue', 'red', 'night', 'mango', 'potato', 'tiger', 'wolf', 'zzang', 'hoho', 'qwer', 'asdf', 'dragon', 'king', 'lucky', 'sky', 'moon'];
  var COMM = ['축잘알지망생', '새벽축구러', '퇴근후축구', '방구석감독', '에펨30년차', '축알못', '공차는직장인', '풋살왕', '익명의팬', '조기축구에이스', '중계찾아삼만리', '눈팅만함', '반차내고봄', '야간자율축구', '주말리그MVP', '침대축구반대', '낭만축구', '딸깍골러', '도파민중독', '책없쾌', '알람끄고봄', '자취3년차', '쉬었음청년', '고구마싫어', '사이다주세요', '1일1경기', '하이라이트만봄', '공은둥글다'];
  var KEN = ['dkssud', 'cnrrn', 'gkgk', 'qkqh', 'rhdkddl', 'dmadkr', 'whgdk', 'dlrlwk', 'tkfkd', 'rmfjs', 'akwdk', 'ghkdlxld', 'wjdakf', 'dkdlrh', 'tjdrhd', 'zmfla'];
  var MASH = ['ㅇㅇ', 'ㅁㄴㅇㄹ', 'ㄱㄱ', 'ㅎㅇ', 'ㅋㅋ', 'ㄴㄴ', 'ㅂㅂ', 'ㄹㅇ', 'ㅈㅂ', 'qwer', 'asdf', 'zxcv', 'ㅁㅁ', '...', '._.', '-_-', 'o_o', 'ㅇ_ㅇ', 'zZz', '?', '!!', 'ㅠㅠ'];
  var SHORT = ['김', 'ㅁ', 'x', 'k', '닉넴', '1', 'zz', 'ㅎ', '나', '박', 'Q', '응', '곰', '콩', '밍', '뿡'];
  var MEME = ['오늘만산다', '내일출근', '월요병말기', '퇴사각', '응애', '킹갓', '방장바보', '닉변함', '닉네임뭐하지', '아이디없음', '유령회원', '축구는과학이다', '공은둥글다', '엄마나축구봐',
    '오늘이기면치킨시킨다진짜', '퇴근하자마자달려옴ㅠ', '과제는내일의나에게', '숙제다함', '시험기간인데', '군대에서봄', '말년병장', '전역D-30', '야식금지중', '다이어트3일차', '헬스끝',
    '배달기다리는중', '라면불어터짐', '자다깸', '알람3개', '불금', '주말출근', '눈팅족', '채팅처음침', '고인물', '뉴비아님', '에펨중독', '세이브날림', '저장안함', '한경기만더', '세시간째한경기만더',
    '감독님사랑해요', '버스기사', '역습충', '골키퍼출신', '벤치워머', '후보3번', '물주전자', '조기축구회장', '동네메시', '아파트리그득점왕', '조축레전드', '체육복', '반장', '총무', '막내'];
  var CLUBN = function (c) { return rnd([c + '뽕', c + '시즌권', c + '유스출신', '나는' + c, c + '못잃어', c + '없인못살아', c + '놈', c + '팬' + rint(1, 9) + rint(0, 9), c + '직관러', c + '홈석', c + '응원단장', c.slice(0, 1) + '갤러', c + 'ㅅㄹㅎ', 'only' + c, c + '10년차', c + '가자', c + '최고다ㅠ']); };
  function initials() { var L = 'abcdefghijklmnoprstuwyz'; var a = L[rint(0, L.length - 1)], b = L[rint(0, L.length - 1)]; return rnd([a + b + '_' + rnd(ROM), a + '.' + rnd(ROM), a + b + rint(0, 9) + rint(0, 9), rnd(ROM) + '.' + a, a + b + b, (a + b).toUpperCase() + rint(1, 99)]); }
  function defId() { return rnd(['user', 'guest_', 'player', 'fan_', 'id', 'new_user', 'ㅇㅇ']) + rint(1000, 999999); }
  function deco(n) { var r = Math.random(); return r < 0.5 ? n : r < 0.62 ? n + rint(1, 99) : r < 0.72 ? n + rnd(['_', '.', '__', '~']) : r < 0.8 ? n + rnd(['ㅋ', 'ㅋㅋ', 'ㅠ', '!']) : r < 0.9 ? n + rnd(['02', '97', '05', '88', '00', '12', '777', '0']) : rnd(['x', '_', 'the', 'real']) + n; }
  function romId() { var a = rnd(ROM), r = Math.random(); return r < 0.3 ? a + rint(10, 99) : r < 0.5 ? a + '_' + rnd(ROM) : r < 0.7 ? a + rint(1990, 2009) % 100 + rnd(['', 'kr', 'fc', '_']) : r < 0.85 ? rnd(ROM) + a + rint(1, 9) : a + '0' + rint(101, 1231); }
  var CCL = 0, CCC = { at: 0, v: '' };
  function ccx() { var now = Date.now(); if (now - CCC.at > 1000) { CCC.at = now; CCC.v = cfg().concept; } var cc = CCC.v; if (!cc) return ''; if (!Y.fcConcept) { if (!CCL && Y.loadMod) { CCL = 1; try { Y.loadMod('fcconcept', function () { try { CCC.at = 0; if (C && (C.ccNick || '') !== cfg().concept) ccRenick(); } catch (e) { } }); } catch (e) { } } return ''; } return cc; }
  function ccRenick() { if (!C || !C.roster || !C.ctx) return; var used = {}; C.roster.forEach(function (w) { if (!w.staff && w.per !== 'mom' && w.per !== 'rival') { w.nick = nickFor(w.per, C.ctx, used); w.ip = null; w.cc = cfg().concept ? 1 : undefined; } else used[w.nick] = 1; }); C.ccNick = cfg().concept; CCC.at = 0; }
  var CCP = { k: '', m: {} }, CC_AGE = 8;
  function ccPool(cc, sit) { var s = C.snap || {}, k = cc + '|' + (C.id || ''), sd = (s.us || 0) > (s.ts || 0) ? 'W' : (s.us || 0) < (s.ts || 0) ? 'L' : 'D'; if (CCP.k !== k) CCP = { k: k, m: {} }; var kk = sit + sd; if (!(kk in CCP.m)) { var p = null; try { p = Y.fcConcept.pool(cc, sit, C); } catch (e) { p = null; } CCP.m[kk] = p && p.length ? p : null; } return CCP.m[kk]; }
  function nickFor(per, ctx, used) {
    var cc0 = ccx(); if (cc0 && per !== 'mom' && per !== 'rival') { var cn = null; for (var ct = 0; ct < 8; ct++) { cn = Y.fcConcept.nick(cc0, per, ctx); if (cn && (cn === 'ㅇㅇ' || !used[cn])) break; } if (cn) { used[cn] = 1; return cn; } }
    var n, tries = 0;
    do {
      var c = ctx.cs, o = ctx.os, r = Math.random();
      if (per === 'rival' && r < 0.6) n = rnd([o + '찐팬', o + '원정대', o + '팬' + rint(1, 99), 'go_' + rnd(ROM), o + '최고', '원정석' + rint(1, 30) + '열', o + '만세']);
      else if (per === 'mom') n = ctx.momOf ? last(ctx.momOf) + rnd(['엄마', '누나', '맘', '이모']) + (chance(0.5) ? rint(1, 9) : '') : romId();
      else if (per === 'old' && r < 0.5) n = rnd([ctx.y0 + '부터' + c, c + '할배', '그시절' + c, c + '원년']) + (chance(0.3) ? rint(1, 9) : '');
      else if (per === 'jjin' && r < 0.3) n = rnd([c + '바라기', c + '평생', '오늘도' + c, c + '사랑', c + '의심장', c + '팬']) + rint(1, 99);
      else if (per === 'troll' && r < 0.4) n = rnd(['중립기어', '팩트폭격기', '감독나가', '아무말', 'ㅇㅇ', '노잼판독기', '경질요정']) + rint(1, 999);
      else if (r < 0.24) n = romId().toLowerCase();
      else if (r < 0.34) n = deco(rnd(KEN));
      else if (r < 0.42) n = rnd(MASH) + (chance(0.5) ? rint(1, 999) : '');
      else if (r < 0.47) n = rnd(SHORT) + (chance(0.3) ? rint(1, 9) : '');
      else if (r < 0.63) n = deco(rnd(MEME));
      else if (r < 0.73) n = per === 'troll' ? defId() : CLUBN(per === 'rival' ? o : c);
      else if (r < 0.81) n = initials();
      else if (r < 0.87) n = defId();
      else if (r < 0.95) n = deco(rnd(COMM));
      else n = rnd(ADJ) + rnd(NOUN) + (chance(0.45) ? rint(1, 99) : '');
      tries++;
    } while (used[n] && tries < 12);
    used[n] = 1; return n;
  }
  var BURST = { kick: [7, 10], goal: [12, 18], conc: [8, 12], yelU: [2, 4], yelT: [2, 3], redU: [5, 8], redT: [5, 8], sub: [2, 3], half: [6, 9], half2: [3, 5], late: [4, 6],
    bigU: [3, 6], bigT: [3, 5], domU: [2, 3], domT: [2, 3], hiR: [2, 4], loR: [3, 5], ftW: [12, 16], ftD: [7, 10], ftL: [9, 12] };
  function fanPulse(d, s) { var r = (d && d.recent || []).slice(0, 5), v = 50, w = [10, 8, 6, 5, 4]; r.forEach(function (g, i) { var x = g && g.res; v += x === 'W' ? w[i] : x === 'L' ? -w[i] : 0; }); if (s && s.min > 0) v += Math.max(-12, Math.min(12, ((+s.us || 0) - (+s.ts || 0)) * 5)); return Math.max(6, Math.min(97, Math.round(v))); }
  function awardNews(d) { try { var gd = Date.parse(String(d.gameDate || '').slice(0, 10)); if (!gd) return null; var cn = function (x) { x = String(x || ''); try { if (Y.cleanName) x = Y.cleanName(x); } catch (e) { } return x; }, sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[cn(p.name)] = 1; });
      var S = Y.loadJson('yagobi.fc.aws', null), first = !S; S = S || {}; var best = null;
      (d.awards || []).forEach(function (a) { if (!a || !a.name || !a.winner || !a.date) return; var ad = Date.parse(String(a.date).slice(0, 10)), k = String(a.name) + '|' + cn(a.winner) + '|' + String(a.date).slice(0, 10); if (!ad || S[k]) return; S[k] = 1; if (first || gd - ad < 0 || gd - ad > 40 * 864e5 || !sq[cn(a.winner)] || /감독/.test(a.name)) return; if (!best || ad > best.ad) best = { ad: ad, name: String(a.name), p: last(cn(a.winner)) }; });
      var ks = Object.keys(S); if (ks.length > 300) { var S2 = {}; ks.slice(-200).forEach(function (k) { S2[k] = 1; }); S = S2; } Y.saveJson('yagobi.fc.aws', S); return best; } catch (e) { return null; } }
  function capKind(d, name) { try { var cn = function (x) { x = String(x || ''); try { if (Y.cleanName) x = Y.cleanName(x); } catch (e) { } return x; }, sq = d && d.squad || [], mx = 0, me = null, nm = cn(name); sq.forEach(function (p) { if (!p) return; mx = Math.max(mx, +p.apps || 0); if (p.name === name || cn(p.name) === nm) me = p; }); if (!me) return null; var ag = +me.age || 0; if (mx >= 5 && me.apps != null && +me.apps === 0 && !(+me.starts > 0)) return { k: me.joinedMid === true || (ag >= 15 && ag <= 21) ? 'debut' : 'first' }; if (ag >= 15 && ag <= 19 && (+me.apps || 0) <= 5) return { k: 'kid', n: ag }; } catch (e) { } return null; }
  var WHO = {
    goal: { jjin: 10, troll: 1.5, rival: 1.5, tac: 1.5, stat: 1.2, newb: 1, old: 1, mom: 1, joke: 1.2, prophet: 0.8, doom: 0.8, crowd: 7, live: 2.5, abroad: 1.5, youth: 1, xfer: 1, caster: 2, capo: 2, press: 1, fmer: 1.2 },
    conc: { jjin: 4, troll: 3, rival: 4, tac: 2, doom: 2, stat: 1, newb: 1, old: 1, mom: 0.5, joke: 1, crowd: 5, live: 1.2, abroad: 0.8, xfer: 1.5, caster: 1, capo: 1.5, press: 0.8, fmer: 1.2 },
    ftW: { jjin: 9, troll: 1, rival: 1.5, tac: 1.5, stat: 1.2, newb: 1, old: 1.2, mom: 1, joke: 1, prophet: 0.6, doom: 0.8, crowd: 5, live: 1.5, abroad: 1, youth: 0.8, caster: 1, capo: 1.2, press: 1, fmer: 1 },
    ftL: { jjin: 3, troll: 3, rival: 4, tac: 2, doom: 2, stat: 1, old: 1.2, mom: 0.8, joke: 1, newb: 0.6, prophet: 0.5, crowd: 5, live: 1, abroad: 0.8, xfer: 1.2, press: 1, fmer: 1 }
  };
  var C = null, TIMER = null;
  var FC = null, FC_KEY = null, FC_DIRTY = 0;
  var SHOP_ALL = 'yagobi.shopall';
  function shopShared() { try { return localStorage.getItem('yagobi.shopmode') === 'all'; } catch (e) { return false; } }
  function shopMerge(list) {   // first time: every save's shop folded into one (bought items, coins, achievements, cards)
    var G = { earned: 0, spent: 0, own: {}, eq: {}, wish: {}, snd: true, gift: 0, v2: 1, log: [], sea: {}, cards: [], ach: { st: {}, got: {}, paid: 0, init: 1, hid: {}, hcnt: {} } };
    list.forEach(function (x) { if (!x) return; G.earned += x.earned || 0; G.spent += x.spent || 0; Object.keys(x.own || {}).forEach(function (k) { G.own[k] = 1; }); Object.keys(x.wish || {}).forEach(function (k) { G.wish[k] = 1; });
      Object.keys(x.sea || {}).forEach(function (k) { G.sea[k] = (G.sea[k] || 0) + x.sea[k]; }); G.log = G.log.concat(x.log || []); G.cards = G.cards.concat(x.cards || []); if (x.tried) { G.tried = G.tried || {}; Object.keys(x.tried).forEach(function (k) { G.tried[k] = x.tried[k]; }); }
      var a = x.ach; if (a) { Object.keys(a.st || {}).forEach(function (k) { G.ach.st[k] = (k === 'view' || k === 'streak') ? Math.max(G.ach.st[k] || 0, a.st[k]) : (G.ach.st[k] || 0) + a.st[k]; }); Object.keys(a.got || {}).forEach(function (k) { G.ach.got[k] = a.got[k]; }); Object.keys(a.hid || {}).forEach(function (k) { G.ach.hid[k] = a.hid[k]; }); Object.keys(a.hcnt || {}).forEach(function (k) { G.ach.hcnt[k] = (G.ach.hcnt[k] || 0) + a.hcnt[k]; }); G.ach.paid += a.paid || 0; } });
    G.log.sort(function (a, b) { return String(b.day).localeCompare(String(a.day)); }); G.log = G.log.slice(0, 60); G.cards.forEach(function (c, i) { c.no = G.cards.length - i; }); G.cardN = G.cards.length;
    return G;
  }
  function fcCanon(c) { var p = String(c).split('|'); p[0] = p[0].replace(/^"|"$/g, '').replace(/\s*(\(v?\d+\)|-\s*(copy|복사본))\s*$/i, '').replace(/\s+/g, ' ').trim(); return p.join('|'); }
  function fcKeyOf(d) { return d && d.career ? 'yagobi.fanclub.' + fcCanon(d.career) : d && d.club ? Y.careerKey(d, 'fanclub') : null; }
  function fcSync(d) { d = d || (Y.state && Y.state.data); var k = fcKeyOf(d); if (k && k !== FC_KEY) { if (FC && FC_KEY) { try { fcSave(true); } catch (e) { } } fcLoad(d); } return FC; }
  function fcAdopt(k, d) {   // first load under the new key: the richest fan club of this career (any save-file version) moves in
    var best = null, bv = -1, me = d && d.career ? fcCanon(d.career) : null; if (!me) return null;
    try { for (var i = 0; i < localStorage.length; i++) { var x = localStorage.key(i); if (!x || x.indexOf('yagobi.fanclub.') || x === k) continue;
      if (fcCanon(x.slice(15)) !== me) continue; var o = Y.loadJson(x, null); if (!o) continue;
      var v = (o.shop ? (o.shop.earned || 0) + (o.shop.spent || 0) : 0) + Object.keys(o.fans || {}).length; if (v > bv) { bv = v; best = o; best.from = x; } } } catch (e) { }
    if (best) { try { Y.saveJson(k, best); } catch (e) { } } return best;
  }
  function fcLoad(d) {
    var k0 = fcKeyOf(d); if (!k0) return FC;
    FC_KEY = k0; FC = Y.loadJson(FC_KEY, null) || fcAdopt(k0, d) || {}; FC.fans = FC.fans || {};
    if (shopShared()) { var G = shopAllLoad(); if (G) FC.shop = G; }
    try { fcClub(d); } catch (e) { }
    try { fcNickSweep(d); } catch (e) { }
    fcBase(); return FC;
  }
  function fcClub(d) { var c = d && d.club; if (!c || !FC || FC.club === c) return;
    var at = null, olds = []; try { var CJ = Y.loadJson(Y.careerKey(d, 'clubjoin'), null) || {}, J = CJ.J || {}; at = J[c] && J[c].at ? String(J[c].at).slice(0, 10) : null; olds = Object.keys(CJ.seen || {}).filter(function (x) { return x && x !== c; }).map(function (x) { return String(x).split(/\s+/)[0].slice(0, 3); }).filter(function (x) { return x.length >= 2; }); } catch (e) { at = null; }
    var old = FC.club || (at ? '_prev' : null); if (!old) { FC.club = c; return; }
    var B = FC.byClub || (FC.byClub = {}), gone = {}, keep = {}; Object.keys(FC.fans || {}).forEach(function (n) { var f = FC.fans[n]; if (FC.club || !f || !f.since || String(f.since).slice(0, 10) < at || olds.some(function (o) { return n.indexOf(o) >= 0; })) gone[n] = f; else keep[n] = f; });
    B[old] = { fans: gone, bj: FC.bj || null, bjPR: FC.bjPR || 0, mgr: FC.mgr || null }; var back = B[c]; if (back) delete B[c];
    FC.fans = back ? back.fans || {} : keep; FC.bj = back ? back.bj : null; FC.bjPR = back ? back.bjPR : 0; FC.mgr = back ? back.mgr : FC.mgr; FC.club = c;
    try { fcSave(true); } catch (e) { } }
  var NICK_CLUB = [/^(.{2,8}?)(뽕|시즌권|유스출신|못잃어|없인못살아|놈|직관러|홈석|응원단장|ㅅㄹㅎ|10년차|가자|최고다ㅠ|할배|원년|바라기\d*|평생\d*|사랑\d*|의심장\d*|팬\d*)$/, /^(?:나는|only|그시절|오늘도)(.{2,8}?)\d*$/, /^\d{4}부터(.{2,8}?)\d*$/];
  function nickClub(n) { n = String(n || ''); for (var i = 0; i < NICK_CLUB.length; i++) { var m = NICK_CLUB[i].exec(n); if (m && m[1]) return m[1]; } return ''; }
  function fcNickSweep(d) { if (!FC || !FC.fans || !d || !d.club) return; var cs = shortName(Y.myTeamName ? Y.myTeamName(d) : d.club); if (!cs || cs.length < 2) return;

    var known = {}, kn = function (x) { x = shortName(x); if (x && x.length >= 2) known[x] = 1; };
    try { var CJ = Y.loadJson(Y.careerKey(d, 'clubjoin'), null) || {}; Object.keys(CJ.seen || {}).forEach(kn); Object.keys(CJ.J || {}).forEach(kn); } catch (e) { }
    try { (d.table || []).forEach(function (r) { kn(r && (r.team || r.name || r.club)); }); (d.recent || []).forEach(function (r) { kn(r && r.opp); }); Object.keys(FC.byClub || {}).forEach(kn); } catch (e) { }
    var mine = function (x) { return !x || !known[x] || x === cs || cs.indexOf(x) >= 0 || x.indexOf(cs) >= 0; }, B = null, n = 0;
    Object.keys(FC.fans).forEach(function (k) { var x = nickClub(k); if (mine(x)) return; B = B || (FC.byClub = FC.byClub || {}); var O = B._old || (B._old = { fans: {} }); O.fans = O.fans || {}; O.fans[k] = FC.fans[k]; delete FC.fans[k]; n++; });
    if (FC.bj && typeof FC.bj === 'string') { var pr = /^(.{2,8}?)(?: 홍보팀|공식TV| 미디어팀)$/.exec(FC.bj) || /^홍보팀막내_(.{2,8})$/.exec(FC.bj); if (pr && !mine(pr[1])) { FC.bj = null; FC.bjPR = 0; n++; } }
    if (n) { try { fcSave(true); } catch (e) { } } }
  function shopAllLoad() { var G = Y.loadJson(SHOP_ALL, null);
      if (!G) { var L = [], B = {}, me = FC_KEY ? fcCanon(FC_KEY.slice(15)) : ''; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && !k.indexOf('yagobi.fanclub.') && k !== FC_KEY) { var o = Y.loadJson(k, null), c = fcCanon(k.slice(15)); if (!o || !o.shop || c === me) continue;   // wallet-v2: one shop per career, not one per save-file copy
          var v = (o.shop.earned || 0) + (o.shop.spent || 0); if (!B[c] || v > B[c].v) B[c] = { v: v, s: o.shop }; } } } catch (e) { } Object.keys(B).forEach(function (c) { L.push(B[c].s); }); L.unshift(FC.shop);
        var cur = FC.shop; G = L.filter(Boolean).length ? shopMerge(L) : null; if (G && cur) { G.eq = cur.eq || {}; G.snd = cur.snd !== false; } if (G) Y.saveJson(SHOP_ALL, G); }
      return G; }
  function shMerge(SH, SK) { if (!FC) return; if (SH == null) { SH = shopShared(); SK = SH ? SHOP_ALL : FC_KEY; }
    try { var O = Y.loadJson(SK, null), os = SH ? O : O && O.shop, ms = FC.shop;
      if (os && ms && fcAhead(os)) fcRebase(os, SH ? Y.loadJson(FC_KEY, null) : O);   // coin-2win-v1: the other window settled a match since this one read the store
      else if (os && ms && ((os.ret2 && !ms.ret2) || (os.v3 && !ms.v3))) FC.shop = os;   // shop-tidy-v2b: this copy predates the patch's refund / gift → take the store's shop as a whole
      else if (os && ms && (os.rev || 0) > (ms.rev || 0)) {

        var dE = FC_B ? (ms.earned || 0) - FC_B.e : null, dS = FC_B ? (ms.spent || 0) - FC_B.s : null;
        YB_MERGE.concat(['own', 'eq', 'wish', 'snd', 'bet', 'betLog', 'toto', 'ttW', 'ttLog', 'ttPin', 'ttFree', 'ttSt', 'ttSE', 'x3', 'rev']).forEach(function (k) { if (os[k] !== undefined) ms[k] = os[k]; else if (k === 'bet' || YB_MERGE.indexOf(k) >= 0) delete ms[k]; });
        if (dE != null) { ms.earned = (os.earned || 0) + dE; ms.spent = Math.max(0, (os.spent || 0) + dS); FC_B.e = os.earned || 0; FC_B.s = os.spent || 0; } else ms.spent = os.spent;
      } } catch (e) { } }
  var YB_MERGE = ['ybB', 'ybN', 'ybNL', 'ybNW', 'ybNH', 'ybX', 'ybS6', 'ybS6L', 'ybFx', 'ybFl', 'ybFlN', 'ybE', 'ybOd'];
  function fcSave(force) { if (!FC || !FC_KEY) return; if (!force && Date.now() - FC_DIRTY < 15000) return; FC_DIRTY = Date.now();
    var ks = Object.keys(FC.fans); if (ks.length > 160) ks.sort(function (a, b) { return (FC.fans[a].xp || 0) - (FC.fans[b].xp || 0); }).slice(0, ks.length - 160).forEach(function (k) { delete FC.fans[k]; });
    // the shop's own choices (bought, worn, wished) may have been saved by the other window: the newer ones win
    var SH = shopShared(), SK = SH ? SHOP_ALL : FC_KEY;
    shMerge(SH, SK);
    if (SH && FC.shop) { Y.saveJson(SHOP_ALL, FC.shop); var keep = FC.shop; delete FC.shop; Y.saveJson(FC_KEY, FC); FC.shop = keep; } else Y.saveJson(FC_KEY, FC); fcBase(); }
  var FC_B = null;
  function fcBase() { try { var s = FC && FC.shop; if (!s) { FC_B = null; return; } var A = s.ach || {}; FC_B = { la: s.last && s.last.at || 0, e: s.earned || 0, s: s.spent || 0, ap: A.paid || 0, pot: JSON.parse(JSON.stringify(s.pot || {})), got: Object.keys(A.got || {}).reduce(function (o, k) { o[k] = 1; return o; }, {}), hid: Object.keys(A.hid || {}).reduce(function (o, k) { o[k] = 1; return o; }, {}) }; } catch (e) { FC_B = null; } }
  function fcAhead(os) { var la = os.last && os.last.at || 0; return !!(FC_B && la && la !== FC_B.la && la > ((FC.shop.last && FC.shop.last.at) || 0)); }
  function fcRebase(os, Of) {
    var ms = FC.shop, B = FC_B, N = JSON.parse(JSON.stringify(os)), MA = ms.ach || {}, NA = N.ach = N.ach || { st: {}, got: {}, paid: 0 }, dup = 0;
    NA.got = NA.got || {}; NA.hid = NA.hid || {};
    Object.keys(MA.got || {}).forEach(function (k) { if (B.got[k]) return; if (NA.got[k]) { if (MA.got[k] > 0) dup += achPay(+k.split('.')[1] || 1); } else NA.got[k] = MA.got[k]; });   // a step both windows paid counts once
    Object.keys(MA.hid || {}).forEach(function (k) { if (!B.hid[k] && !NA.hid[k]) NA.hid[k] = MA.hid[k]; });
    var dAp = Math.max(0, (MA.paid || 0) - B.ap - dup), dE = (ms.earned || 0) - B.e - dup, dS = (ms.spent || 0) - B.s;
    N.earned = (N.earned || 0) + dE; N.spent = Math.max(0, (N.spent || 0) + dS); NA.paid = (NA.paid || 0) + dAp;
    Object.keys(ms.pot || {}).forEach(function (k) { var d = (ms.pot[k] || 0) - (B.pot[k] || 0); if (d > 0) { N.pot = N.pot || {}; N.pot[k] = (N.pot[k] || 0) + d; } });
    if ((ms.rev || 0) > (N.rev || 0)) YB_MERGE.concat(['own', 'eq', 'wish', 'snd', 'bet', 'toto', 'ttW', 'ttPin', 'ttFree', 'ttSt', 'ttSE', 'x3', 'rev']).forEach(function (k) { if (ms[k] !== undefined) N[k] = ms[k]; });
    if (ms.ttLog && ms.ttLog.length) { var TL = (N.ttLog || []).slice(), tk = {}; TL.forEach(function (q) { if (q) tk[q.id + '|' + (q.at || 0)] = 1; }); ms.ttLog.forEach(function (q) { if (q && !tk[q.id + '|' + (q.at || 0)]) TL.push(q); }); TL.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); N.ttLog = TL.slice(0, 100); }   // both windows' slips
    FC.shop = N;
    if (Of) { ['pl', 'plPast', 'plCard', 'pres', 'ch', 'rep', 'repSaid', 'part'].forEach(function (k) { if (Of[k] !== undefined) FC[k] = Of[k]; }); var P = FC.paid = FC.paid || {}; Object.keys(Of.paid || {}).forEach(function (k) { if (!P[k]) P[k] = Of.paid[k]; }); }
    try { fcLog('save: rebased on the other window\'s settle ' + (os.last && os.last.id)); } catch (e) { }
  }
  function shopMode(all) {   // the switch in the shop's footer
    var s = shop(); if (!s) return; try { localStorage.setItem('yagobi.shopmode', all ? 'all' : 'save'); } catch (e) { }
    if (all) { var G = shopAllLoad(); FC.shop = G ? G : s; } else { FC.shop = JSON.parse(JSON.stringify(s)); }
    FC.shop.rev = Date.now(); fcSave(true); club.shApply?.(); club.shDraw?.(); }
  function fanOf(w) { if (!FC || !w || w.staff || w.per === 'rival' || w.per === 'mom' || w.cc || (C && C.ccNick)) return null;   /* cc-v1: a concept's made-up chatters never join the fan club */ var f = FC.fans[w.nick]; if (!f) f = FC.fans[w.nick] = { per: w.per, don: 0, sub: w.sub || 0, n: 0, xp: 0 }; if (!f.since) { try { var d0 = Y.state.data; f.since = String(d0.gameDate || '').slice(0, 10); var sq = (d0.squad || []).filter(function (p) { return p.name; }); if (sq.length) f.fav = last(rnd(sq.slice(0, 18)).name); } catch (e) { } } return f; }
  function lvOf(f) { return f ? Math.min(99, 1 + Math.floor(Math.sqrt((f.xp || 0) / 3))) : 1; }
  function topDonor() { if (!FC) return null; var b = null, bv = 0; Object.keys(FC.fans).forEach(function (k) { var v = FC.fans[k].don || 0; if (v > bv) { bv = v; b = k; } }); return bv >= 30000 ? b : null; }
  function tierOf(w) { var f = FC && FC.fans[w.nick]; if (!f) return null; if (C && C.top === w.nick) return ['👑', '회장', 'king']; if (f.don >= 100000) return ['💜', '열혈팬', 'hot']; if (f.don >= 10000) return ['💚', '팬클럽', 'club']; return null; }
  var newBadges = new WeakSet();
  // Live room and roster.
  function newChat(d, m, mh, again) {
    var us = mh ? m.home : m.away, opp = mh ? m.away : m.home;
    var ctx = { cs: shortName(Y.myTeamName ? Y.myTeamName(d) : d.club) || shortName(us) || '우리', os: shortName(opp) || '상대', y0: 0, fk: fcKeyOf(d), club: d.club || '' };   // wallet-v3: the save this match belongs to
    var cs = (d.careerSeasons || []).map(function (s) { return parseInt(String(s.season || s.year || s.name || '').slice(0, 4), 10); }).filter(function (x) { return x > 1900; });
    var yNow = parseInt(String(d.gameDate || d.season || '2027').slice(0, 4), 10) || 2027;
    ctx.y0 = Math.min.apply(null, cs.length ? cs.concat([yNow - rint(8, 30)]) : [yNow - rint(8, 30)]); ctx.yy = yNow - ctx.y0;
    // the family's player: a young man of ours in today's eleven, or anyone in it
    var men = (mh ? m.hMen : m.aMen) || [], ages = {}; (d.squad || []).forEach(function (p) { ages[p.name] = p.age; });
    var young = men.slice(0, 11).filter(function (p) { return p.name && (ages[p.name] || 30) <= 23; });
    ctx.momOf = (young.length ? rnd(young) : men.length ? rnd(men.slice(0, 11)) : null); ctx.momOf = ctx.momOf && ctx.momOf.name;
    var used = {}, roster = [], F = fcLoad(d); try { shop(); club.shApply?.(); } catch (e) { }
    Object.keys(PER).forEach(function (k) {
      // most of the crowd are regulars who come back (the keenest first), the rest are new faces
      var regs = k === 'rival' || k === 'mom' ? [] : Object.keys(F.fans).filter(function (n) { return F.fans[n].per === k; }).sort(function (a, b) { return (F.fans[b].xp + F.fans[b].don / 500) - (F.fans[a].xp + F.fans[a].don / 500); });
      for (var i = 0; i < PER[k][3]; i++) {
        var reg = regs.length && chance(0.7) ? regs.splice(i < 2 ? 0 : rint(0, regs.length - 1), 1)[0] : null;
        if (reg && !used[reg]) { used[reg] = 1; var f = F.fans[reg], oldMonths = f.sub || 0;
          if (f.sub && chance(0.3)) f.sub++;
          var regular = { per: k, nick: reg, sub: f.sub || 0, w: f.xp > 60 || f.don > 20000 ? 3 : 1 };
          if (!again && regular.sub > oldMonths && !cfg().concept) newBadges.add(regular);
          roster.push(regular); }
        else roster.push({ per: k, nick: nickFor(k, ctx, used), sub: (k === 'jjin' || k === 'old') && chance(0.4) || chance(0.1) ? rint(1, 12) : 0, w: chance(0.25) ? 3 : 1 });
      }
    });
    if (!again && !cfg().concept) roster.forEach(function (w) {
      var prevMonths = (F.fans[w.nick] || {}).sub || 0, f = fanOf(w);
      if (f) {
        if (w.sub > prevMonths) newBadges.add(w);
        f.n++; f.xp += 5; f.sub = Math.max(f.sub || 0, w.sub || 0);
      }
    });
    if (!F.bjPR) { F.bjPR = 1; F.bj = rnd([ctx.cs + ' 홍보팀', ctx.cs + '공식TV', '홍보팀막내_' + ctx.cs, ctx.cs + ' 미디어팀']); } // the club's PR man (jacob)
    F.mgr = F.mgr || rnd(['매니저_' + rnd(ROM), '채팅지킴이', '방송매니저' + rint(1, 9), rnd(ROM) + '_mgr']);
    roster.push({ per: 'bj', nick: F.bj, sub: 0, w: 0, staff: 'bj' });
    roster.push({ per: 'mgr', nick: F.mgr, sub: 0, w: 0, staff: 'mgr' });
    fcSave(true);
    var vb = chViewers(d);   // ch-scale-v1
    return { id: Y.matchId ? Y.matchId(m) : [m.date, m.home, m.away].join('|'), ctx: ctx, roster: roster, msgs: [], q: [], dons: [], hl: [], banned: 0, total: 0,
      prev: null, seen: {}, top: topDonor(), mood: 55, hype: 0, vBase: vb, viewers: vb, nextIdle: Date.now() + 2500, tab: 'chat', aiId: null, recent: [] };
  }
  function pickChatter(per) { var now = Date.now(), r = C.roster.filter(function (x) { return x.per === per && !(x.mutedTill > now) && !(x.busy > now - 25000); }); if (!r.length) return null; var t = 0; r.forEach(function (x) { t += x.w || 1; }); var q = Math.random() * t; for (var i = 0; i < r.length; i++) { q -= r[i].w || 1; if (q <= 0) return r[i]; } return r[0]; }
  function pickPer(sit) {
    var c = cfg(), w = WHO[sit] || null, keys = Object.keys(PER), tot = 0, ws = keys.map(function (k) {
      var v = w ? (w[k] || 0) : PER[k][2]; HEAT = c.heat; if (k === 'troll' && !c.troll) v = 0; if (c.heat === 'hot' && (k === 'troll' || k === 'doom')) v *= k === 'troll' ? 2.2 : 1.5; if (c.heat === 'mild' && k === 'doom') v *= 0.5; if (k === 'rival' && !c.rival) v = 0; if (k === 'mom' && !C.ctx.momOf) v = 0;
      if (v && !poolFor(k, sit)) v = 0;
      tot += v; return v;
    });
    if (!tot) return 'jjin';
    var r = Math.random() * tot; for (var i = 0; i < keys.length; i++) { r -= ws[i]; if (r <= 0) return keys[i]; }
    return 'jjin';
  }
  function aiPool(per, sit) { var A = C && C.ai; if (!A || !A[per]) return null; var p = A[per][sit] || (/^idle/.test(sit) ? A[per].idle : null); return p && p.length ? p : null; }
  var HEAT = 'mid', FC_HARSH = /경질|감독 ?나가|은퇴 추천|은퇴해|나락|벤치 보내|팔아라|L 확정|방출|팀 해체|노답|접어라|빼주세요|왜 저럼|이적 각|기대 안 함|지겠지/;
  function mildPool(p) { if (!p || HEAT !== 'mild') return p; if (!p._m) { var f = p.filter(function (t) { return !FC_HARSH.test(String(t)); }); p._m = f; } return p._m.length ? p._m : null; }
  // Ordinary pools and the career history of lines already shown.
  function poolFor(per, sit) {
    if (!hasBook()) return fallbackLine(sit);
    if (PHASE_SIT.test(sit) || BF_SIT.test(sit) || M2_SIT.test(sit)) return Y.fcLines ? Y.fcLines.pool(per, sit, C) : null;
    var P = books().L[per] || {}, p = P[sit]; if (!p && /^idle/.test(sit)) p = P[sit] || P.idle || P.idleD;
    var a = aiPool(per, sit); if (a && (!p || chance(0.5))) return mildPool(a);
    return p && p.length ? mildPool(p) : null;
  }
  var FC_NEG = /존재감 0|왜 저럼|벤치 보내|은퇴 추천|빼주세요|팔아라|안 풀리네|컨디션 안 좋|무슨 일 있음|포지션이 안 맞|역할 바꿔|이적 각|넣는다고 달라짐|위치 좀 더/, FC_POS = /날아다님|미쳤다|잘한다|잘 뛰어서|팀 최고|MVP|MOM|최우수|국대 가자|빅클럽이 노림|잘하는 듯/;
  function goalMin(side, n) { try { var d = Y.data && Y.data(), S = Y.mcStore ? (Y.state.mcS || Y.mcStore(d)) : null, ev = S && S.live && S.live.ev || [], mh = !!(C.snap && C.snap.mh), L = ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === (side === 'us' ? mh : !mh); }), e = L[n - 1]; return e && e.t != null && e.t !== '' ? e.t : null; } catch (e2) { return null; } }
  function fill(tpl, x) {
    var s = C.snap || {}, cx = C.ctx;
    var V = { k: x.k || '', gk: x.keeper || '우리 키퍼', ps: x.ps || '', c: cx.cs, o: cx.os, s: x.sc || (s.us + '-' + s.ts), m: x.gk && goalMin(x.gk, x.gn) != null ? goalMin(x.gk, x.gn) : x.m != null ? x.m : s.min, g: x.g || s.g || cx.cs, a: x.a || s.a || '', p: x.p || (FC_NEG.test(tpl) ? s.pl : FC_POS.test(tpl) ? s.ph : s.p) || cx.cs, pos: s.pos || '?', f: s.f || '이 전술',
      xg: s.xg != null ? s.xg.toFixed(2) : '0.00', oxg: s.oxg != null ? s.oxg.toFixed(2) : '0.00', poss: s.poss != null ? Math.round(s.poss) : 50, sh: s.sh || 0, osh: s.osh || 0,
      r: !x.bf && x.r != null ? x.r.toFixed(1) : (s.pr != null ? s.pr.toFixed(1) : '-'), gs: x.gs || s.gs || 1, s1: s.us, us1: s.us, y0: cx.y0, yy: cx.yy, form: s.form || '-',
      mom: cx.momOf ? last(cx.momOf) : '', pa: C.pred ? C.pred[0] : 2, pb: C.pred ? C.pred[1] : 1, pp: C.predP || cx.cs, n: x.n || '', amt: x.amt || '', T: shTitle() ? shTitle().name : '감독' };
    if (x.bf) { V.r = x.r || ''; V.z = x.z || ''; V.pos = x.pos || ''; V.num = x.num || ''; }
    try { var dH = Y.data && Y.data(), mH = dH && dH.liveMatch && dH.liveMatch.match, usHome = mH ? (mH.mineHome != null ? !!mH.mineHome : mH.home === dH.club) : C.home !== false; V.RA = usHome ? '원정' : '홈'; V.RH = usHome ? '우리 홈' : '너네 홈'; V.HA = usHome ? '홈' : '원정'; } catch (e) { V.RA = '원정'; V.RH = '우리 홈'; }
    try { var sq = String(V.s).split('-'); V.S = sq.length === 2 ? hsc(sq[0], sq[1]) : V.s; } catch (e) { V.S = V.s; }   // fc-homefirst-v1
        var out = esc(String(tpl)).replace(/\{(GZ|CH|OCH)\}/g, function (_, k) { return '\u0001' + k + '\u0001'; });
    out = out.replace(/\{(\w+)\|([가-힣]+)\}/g, function (_, k, j) { var w = V[k] != null ? String(V[k]) : '', J = JOS[j] || [j, j]; return esc(w) + (hasB(w) ? J[0] : J[1]); });
    out = out.replace(/\{(\w+)\}/g, function (_, k) { return V[k] != null && V[k] !== '' ? esc(String(V[k])) : (k === 'a' ? esc(V.g) : ''); });
    return out.replace(/\u0001(GZ|CH|OCH)\u0001/g, function (_, k) { return k === 'GZ' ? chips('가즈아', 'gz') : k === 'CH' ? chips(cx.cs, 'cl') : chips(cx.os, 'op'); });
  }
  function syncF() { var g = C && C.gps; return g && g > 4 ? Math.max(0.25, Math.min(1, 4 / g)) : 1; }
  var UM = null, UM_T = 0, UMH = {}, UM_KEEP = 10;
  function umKey() { var k = C && C.ctx && C.ctx.fk; return 'yagobi.fcused.' + (k ? String(k).slice(15) : '_'); }
  function umH(t) { t = String(t); var v = UMH[t]; if (v) return v; var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; v = (h >>> 0).toString(36); if (t.length < 200) UMH[t] = v; return v; }
  function umRead(k) { var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { } return o && typeof o.n === 'number' && o.h && o.ids ? o : { n: 0, ids: {}, h: {} }; }
  function umSave() { if (UM_T) { clearTimeout(UM_T); UM_T = 0; } if (!UM) return; try { var S = umRead(UM.k), o = UM.o; Object.keys(S.h).forEach(function (x) { if (S.h[x] >= o.n - UM_KEEP && !(o.h[x] >= S.h[x])) o.h[x] = S.h[x]; }); localStorage.setItem(UM.k, JSON.stringify(o)); } catch (e) { } }
  function umOk() { if (!C || !C.id) return null; if (UM && UM.id === C.id && UM.k === umKey()) return UM; if (UM) umSave();   // the last match's lines are written before switching
    var k = umKey(), o = umRead(k);
    if (!o.ids[C.id]) { o.n++; o.ids[C.id] = o.n; Object.keys(o.ids).sort(function (a, b) { return o.ids[b] - o.ids[a]; }).slice(12).forEach(function (x) { delete o.ids[x]; }); Object.keys(o.h).forEach(function (x) { if (o.h[x] < o.n - UM_KEEP) delete o.h[x]; }); }
    UM = { k: k, o: o, n: o.ids[C.id], id: C.id }; umSave(); return UM; }
  function umAge(t) { var u = umOk(); if (!u) return 99; var v = u.o.h[umH(t)]; return v == null ? 99 : u.n - v; }
  function umMark(t) { var u = umOk(); if (!u || !t) return; u.o.h[umH(t)] = u.n; if (!UM_T) UM_T = setTimeout(umSave, 8000); }
  function pickFresh(pool, R) { R = R || []; var b = pool.filter(function (l) { return R.indexOf(l) < 0; }); if (!b.length) b = pool; var top = -1, a = []; b.forEach(function (l) { var g = Math.min(UM_KEEP + 1, umAge(l)); if (g > top) { top = g; a = [l]; } else if (g === top) a.push(l); }); var t = rnd(a.length ? a : pool); umMark(t); return t; }
  var FV_PER = /^(jjin|crowd|old|live|abroad|joke|doom|stat|tac|newb|prophet|youth|xfer|capo|fmer|caster|rival|troll|press)$/;
  var PP = { id: null, m: {}, ask: 0 };
  function poolPlus(pool, per, sit) { try { var X = Y.fcLines; if (!hasBook()) return pool; if (!FV_PER.test(per) || (C.ai && C.ai[per])) return pool;
    if (PP.id !== C.id) PP = { id: C.id, m: {}, ask: PP.ask }; var g = X ? X.pool(per, sit, C) : null, k = per + '|' + sit + '|' + HEAT, c = PP.m[k]; if (c && c.src === pool && c.g === g) return c.a;   // the book hands out a new list when the score or the men change
    var P = books().L[per] || {}, a = pool; if (/^idle./.test(sit) && P.idle && pool !== P.idle && pool !== P.idle._m) a = a.concat(mildPool(P.idle) || []);   // an idle moment also takes the voice's everyday lines
    if (g && g.length) a = a.concat(mildPool(g) || []); PP.m[k] = { src: pool, g: g, a: a }; return a; } catch (e) { return pool; } }
  var PL_TOK = /\{(g|p|a)(\|[^}]*)?\}/;
  function plKey(tpl, x) { tpl = String(tpl || ''); var s = C.snap || {}, m = tpl.match(PL_TOK); if (m) { var v = m[1] === 'g' ? (x && x.g) || s.g : m[1] === 'a' ? (x && x.a) || s.a : (x && x.p) || s.p; return v ? String(v) : ''; }
    var men = s.men || []; for (var i = 0; i < men.length; i++) { var n = men[i] && men[i].name ? last(men[i].name) : ''; if (n && n.length >= 3 && tpl.indexOf(n) >= 0) return n; } return ''; }
  var M2_SIT = /^(?:varNo|varYes|pkFor|pkAgainst|pkScoreU|pkScoreT|pkMissU|pkSaveU|injStar|injThem|og|quickResp|collapse|subBoo|subHit|turnaround|golazo|xiSurprise|boss|fanMvp|shutOut|milestone)$/;
  var BF_SIT = /^(?:bigLate|bigElseUp|bigElseDown|bigHold|bigWin|bigLose|bigWait|cupHope|cupHold|cupLevel|cupChase|cupWin|cupLose|exBoo|exCheer|youth|sackFear|sackRelief|runKeep|runBreak|boot|ten|stoppage|derby|derbyWin|derbyLose|downComfort|downDefy|newSign|back|apps|hatWatch|hat|comeback|giant|cleanSheet|opener|runEnd|newBoss|farewell)$/;
  var PHASE_SIT = /^(?:pk(?:U|T|Score[UT]|Miss[UT]|SaveU|SD)?|et|ft(?:Pk|Et)[WL]|post)$/;
  var CUP = /컵|cup|trophy|shield|플레이오프|play-?off|결승|final|트로피|vase|챔피언스|유로파|컨퍼런스|champions|europa|conference/i;
  var FULL = /full|종료|경기 끝|finished|^FT$/i;
  var BF_Z = { title: '우승', promo: '자동 승격', po: '플레이오프', europe: '대륙대회 진출', releg: '잔류' };
  function bfNum(v) { return v != null && v !== '' && isFinite(+v); }
  function bfName(n) { return String(Y.cleanName ? Y.cleanName(n || '') : n || '').trim(); }
  function bfFixture(d, m, s) {
    var day = String(m.date || '').slice(0, 10), opp = s.mh ? m.away : m.home;
    function same(g) { return g && day && String(g.date || g.d || '').slice(0, 10) === day && bfName(g.opp || g.o) === bfName(opp); }
    var g = (d.next || []).filter(same)[0] || {}, f = (d.fixtures || []).filter(same)[0] || {};
    var desc = [m.comp, m.stage, g.comp, g.stage, f.c, f.s].join(' ');
    var semi = /준결승|(?:^|[^0-9])4강|semi[ -]?final|\bsemi\b/i.test(desc);
    var final = !semi && !/준준결승|quarter|8강|16강|32강|round of|final (?:day|round|group|stage)|최종전/i.test(desc) &&
      /(^|[^가-힣])결승(전)?(?![가-힣])|\bfinal\b/i.test(desc);
    if (/준준결승|quarter[ -]?final/i.test(desc)) semi = false;
    var po = /플레이\s*오프|play[ -]?off/i.test(desc);
    var cup = semi ? 'semi' : final ? (po ? 'playoff' : 'final') : '';
    var two = g.leg2 || m.leg2 || /2차전|second leg|2nd leg/i.test(desc);
    if (/1차전|first leg|1st leg/i.test(desc) || (po && semi && !two && !bfNum(m.aggF))) cup = '';
    var league = !cup && !po && g.league !== false && f.l !== false && !!(m.comp || g.league || f.l) &&
      Y.mcLeagueMatch && Y.mcLeagueMatch(d, m);
    var offset = null;
    if (cup && two) {
      var prev = (d.recent || []).filter(function (x) {
        return x && x.date && x.date.slice(0, 10) < day && x.comp === (g.comp || m.comp) && bfName(x.opp) === bfName(opp) && bfNum(x.gf) && bfNum(x.ga);
      }).sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
      if (prev) offset = +prev.gf - prev.ga;
    }
    return { cup: cup, league: !!league, opp: opp, two: !!two, offset: offset, day: day };
  }
  function bfGap(B, d, m, s) {
    if (!B.cup) return s.us - s.ts;
    var g = (d.recent || []).filter(function (x) { return x && x.date && x.date.slice(0, 10) === B.day && bfName(x.opp) === bfName(B.opp); })[0];
    var agg = bfNum(m.aggF) && bfNum(m.aggA) ? m : g;
    if (agg && bfNum(agg.aggF) && bfNum(agg.aggA)) return +agg.aggF - agg.aggA;
    return B.two && B.offset == null ? null : s.us - s.ts + (B.offset || 0);
  }
  function bfDetect(d, m, s) {
    var info = bfFixture(d, m, s), st = d.status || {}, rows = d.table || [];
    if (!info.league) return info;
    var me = rows.filter(function (x) { return x && x.mine; })[0];
    var played = me && bfNum(me.played) ? +me.played : st.played;
    var total = st.games || (d.chart && d.chart.length), rem = bfNum(st.remaining) ? +st.remaining :
      bfNum(played) && total > played ? total - played : null;
    info.open = bfNum(played) && +played === 0;
    if (!me || info.open || !bfNum(rem) || rem < 1 || rem > 3 || !bfNum(me.points)) return info;
    info.left = rem - 1; info.games = bfNum(played) ? +played + rem : null;
    var at = {}, cuts = {}, n = 0, my;
    rows.forEach(function (x, i) {
      if (!x || !x.team || !bfNum(x.points)) return;
      var pos = +x.pos || i + 1, z = x.zone || '';
      at[pos] = x; n++; if (x === me) my = pos;
      if (z === 'down') cuts.releg = Math.min(cuts.releg || Infinity, pos - 1);
      if (z === 'up') cuts.promo = Math.max(cuts.promo || 0, pos);
      if (z === 'playoff') cuts.po = Math.max(cuts.po || 0, pos);
      if (/^europe[23]?$/.test(z)) cuts.europe = Math.max(cuts.europe || 0, pos);
    });
    if (n !== rows.length || n < 4 || !my || (st.size && n < st.size) || !at[1] || !at[n]) return info;
    for (var j = 1; j <= n; j++) if (!at[j]) return info;
    cuts.title = 1;
    var best = Infinity;
    Object.keys(cuts).forEach(function (kind) {
      var line = cuts[kind], up = at[line], dn = at[line + 1];
      if (!up || !dn || +up.points - dn.points > 3 || Math.abs(me.points - (my <= line ? dn : up).points) > 3) return;
      var dist = Math.abs(line + 0.5 - my); if (dist >= best) return;
      var rivals = rows.filter(function (x) { return x !== me && Math.abs(+x.points - me.points) <= 3; }).map(function (x) { return x.team; });
      if (!rivals.length) return;
      // A tie on points alone never guarantees a place. Others may still change GD.
      function safe(points) {
        if (info.games == null) return false;
        var ahead = 0;
        rows.forEach(function (x) {
          if (x === me) return;
          var left = bfNum(x.played) ? Math.max(0, info.games - x.played) : rem;
          var max = x.team === info.opp ? (points === 3 ? 0 : 1) + 3 * Math.max(0, left - 1) : 3 * left;
          if (+x.points + max >= +me.points + points) ahead++;
        });
        return ahead < line;
      }
      best = dist; info.stake = { kind: kind, line: line, rivals: rivals, need: safe(1) ? '비겨도 확정' : safe(3) ? '이기면 확정' : '다른 경기 결과 필요' };
      info.duel = kind === 'title' && my <= 2 && (my === 1 ? dn : up).team === info.opp;
    });
    return info;
  }
  function bfLabel(B) { return B.cup ? (B.cup === 'semi' ? '결승 진출' : B.cup === 'playoff' ? '승격' : '우승') : B.stake && BF_Z[B.stake.kind]; }
  function bfLive(B, d, m, s, final) {
    if (!B.stake || !Y.liveProj) return;
    var stake = B.stake, old = B.pos, now = Date.now(), changes = [], key = s.us + '-' + s.ts, live = d.liveMatch || {};
    var scores = (live.scores || []).slice();
    // Do not add a fixture twice if its result was already in the pre-match standings.
    if (final && B.left === 0 && B.games && (d.table || []).length === B.table.length &&
        d.table.every(function (x) { return x && B.teams[x.team] && +x.played === B.games && +x.pos > 0; })) {
      var actual = d.table.filter(function (x) { return x.mine && x.team === B.club; })[0];
      var start = B.teams[B.club].points, points = s.us > s.ts ? 3 : s.us === s.ts ? 1 : 0;
      if (actual && +actual.points === +start + points) {
        B.pos = +actual.pos; B.good = B.pos <= stake.line; B.valid = true; B.waitFor = '';
        B.decided = B.good ? 'bigWin' : 'bigLose'; return;
      }
    }
    if (final) (d.roundFx || []).forEach(function (f) {
      if (f && (f.r || f.lv) && f.d === B.day && f.h && f.a) scores.push({home:f.h, away:f.a, hs:f.hs, as:f.as, done:!!f.r, live:!f.r});
    });
    function team(n, logo) {
      if (n && B.teams[n]) return n;
      var matches = B.table.filter(function (r) {
        return logo != null && +logo > 0 && +r.logo === +logo;
      });
      return matches.length === 1 ? matches[0].team : '';
    }
    scores.forEach(function (x) {
      if (!x || x.mine || !(x.done || x.live) || !bfNum(x.hs) || !bfNum(x.as)) return;
      var home = team(x.home,x.homeLogo), away = team(x.away,x.awayLogo);
      if (home !== x.home || away !== x.away) x = Object.assign({},x,{home:home,away:away});
      if (!home || !away || home === away ||
          [x.home, x.away].some(function (n) { return n === B.opp || n === B.club; })) return;
      if (B.games && (B.teams[x.home].played >= B.games || B.teams[x.away].played >= B.games)) return;
      if (x.live && !x.done && (stake.rivals.indexOf(x.home) >= 0 || stake.rivals.indexOf(x.away) >= 0)) B.freshAt = now;
      var id = x.home + '|' + x.away, prev = B.grounds[id], h = +x.hs, a = +x.as;
      if (prev && prev.done && !x.done) return;
      B.grounds[id] = {home:x.home,away:x.away,hs:h,as:a,time:x.time,done:!!x.done,live:!x.done};
      if (!prev || final || h + a <= prev.hs + prev.as || (h > prev.hs && a > prev.as)) return;
      var goal = h > prev.hs ? x.home : x.away, other = h > prev.hs ? x.away : x.home;
      var down = stake.rivals.indexOf(goal) >= 0, up = stake.rivals.indexOf(other) >= 0;
      if (up || down) changes.push({x:x,goal:goal,other:other,down:down,both:up && down});
    });
    var all = Object.keys(B.grounds).map(function (id) { var x = B.grounds[id]; key += '|' + id + x.hs + '-' + x.as + x.done; return x; });
    if (B.key === key && !B.refresh && (!final || B.checkedFinal)) return;
    B.checkedFinal = final;
    B.refresh = false; B.key = key;
    var tab = !final && live.table && live.table.length === B.table.length ? live.table : null;
    var P = Y.liveProj({ club: d.club, table: B.table, liveMatch: { scores: all, match: m, table:tab } }, m, s.us, s.ts);
    if (!P || !P.me || !P.op) { B.valid = false; return; }
    if (P.T.length !== B.table.length || P.T.some(function (x) { return !B.teams[x.team]; })) { B.valid = false; return; }
    B.valid = true; B.pos = P.me.pos; B.good = B.pos <= stake.line;
    var seen = {}, playing = [], rivals = stake.rivals, missing = false;
    B.behind = '';
    all.forEach(function (x) {
      [x.home, x.away].forEach(function (team) {
        seen[team] = x;
        if (rivals.indexOf(team) < 0 || x.done) return;
        playing.push(team);
        if (team === x.home ? x.hs < x.as : x.as < x.hs) B.behind = shortName(team);
      });
    });
    rivals.forEach(function (n) { if (n !== P.op.team && !seen[n] && !(B.games && +B.teams[n].played >= B.games)) missing = true; });
    B.waitFor = playing[0] || '';
    if (final) {
      B.decided = '';
      if (playing.length) return;
      var a = 0, b = 0, myMax = +P.me.points + 3 * B.left;
      P.T.forEach(function (x) {
        if (x === P.me) return;
        var game = seen[x.team], base = B.teams[x.team], done = x === P.op || (game && game.done);
        var left = B.games && bfNum(base.played) ? Math.max(0, B.games - base.played - (done ? 1 : 0)) : B.left + (done ? 0 : 1);
        var pts = done ? +x.points : +base.points;
        if (pts + 3 * left >= P.me.points) a++;
        if (pts > myMax) b++;
      });
      if (a < stake.line) B.decided = 'bigWin';
      else if (b >= stake.line) B.decided = 'bigLose';
      else if (!B.left && !playing.length && !missing && !P.T.some(function (x) {
        return B.games && bfNum(x.played) && x.played < B.games && Math.abs(+x.points - P.me.points) <= 3 * (B.games - x.played);
      })) {
        var above = P.T[stake.line - 1], below = P.T[stake.line];
        // FM's remaining tiebreak (e.g. head-to-head) is not in liveProj.
        if (above && below && (above.points !== below.points || above.gf - above.ga !== below.gf - below.ga || above.gf !== below.gf))
          B.decided = B.good ? 'bigWin' : 'bigLose';
      }
      if (B.decided) B.waitFor = '';
      return;
    }
    if (s.min < 80 && (!old || old === B.pos || !changes.length)) return;
    changes.forEach(function (c) {
      var x = c.x, up = c.both ? B.pos < old : !c.down, minute = /^(\d+)(?:\s*\+\s*(\d+))?/.exec(x.time || '');
      var suffix = minute ? ' (' + minute[1] + (minute[2] ? '+' + minute[2] : '') + '′)' : '';
      sys('mod', '📡 다른 경기장 · ' + esc(x.home) + ' ' + (+x.hs) + '-' + (+x.as) + ' ' + esc(x.away) + suffix, {raw:1,bf:1}, 0);
      C.q = C.q.filter(function (j) { return !j.x || !j.x.idleBF; });
      burst(up ? 'bigElseUp' : 'bigElseDown', {bf:1,r:shortName(up ? c.other : c.goal), priority:1}, 3, 2400);
      C.hype = 1;
    });
    if (old && old !== B.pos && (s.min >= 80 || changes.length) && now - (B.placeAt || 0) >= 60000) {
      var label = B.good ? bfLabel(B) : stake.kind === 'releg' ? '강등권' : bfLabel(B) + ' 미달';
      sys('mod', '지금 이대로면 ' + B.pos + '위 · ' + label, {raw:1,bf:1}, 0); B.placeAt = now;
    }
  }
  function bfOnce(B, sit, x, count) {
    if (B.fired[sit]) return;
    B.fired[sit] = true;
    burst(sit, Object.assign({bf:1}, x), count || 2, 1900);
  }
  function bfFacts(B, d, m, s) {
    B.fired = {}; B.people = {}; B.oppMen = {}; B.scores = {}; B.grounds = {};
    var recent = (d.recent || []).filter(function (g) { return g && !g.friendly && (!g.date || g.date.slice(0,10) < B.day); });
    var fx = (d.fixtures || []).filter(function (x) { return x && x.d; });
    var today = fx.some(function (x) { return x.d === B.day && x.h === s.mh && bfName(x.o) === bfName(B.opp); });
    var joined = String(d.clubJoined || '').slice(0,10);
    B.newBoss = !!(today && joined && joined <= B.day && d.clubJoinSea && !recent.length &&
      !fx.some(function (x) { return x.d >= joined && x.d < B.day && x.r; }));
    var lastHome = today && s.mh && B.league && B.left === 0 && !(B.stake && B.stake.kind === 'po') &&
      !fx.some(function (x) { return x.h && x.d > B.day; }) && !(d.next || []).some(function (x) { return x.home && x.date > B.day; });
    var leaving = lastHome && Y.pendOutSet ? Y.pendOutSet(d) || {} : {};
    B.run = (B.league && ((d.status || {}).unbeatenRun >= 5 || (d.status || {}).winRun >= 5)) || recent.length >= 5 && recent.slice(0, 5).every(function (g) { return /^[WD]$/.test(g.res); });
    var tale = Y.mods.tale && Y.mods.tale._;
    if (B.run && tale && tale.chases) {
      try {
        var record = tale.chases(d).filter(function (x) { return x.id === 'unb' && x.rec >= 5 && x.now === x.rec; })[0];
        if (record) B.record = record.rec;
      } catch (e) { /* Optional career history may still be loading. */ }
    }
    B.loss = recent.length >= 4 && recent.slice(0, 4).every(function (g) { return g.res === 'L'; });
    var rv = Y.rivalOf && Y.rivalOf(d, B.opp);
    B.derby = !!((rv && /^(derby|fm|born)$/.test(rv.tier)) || (d.rivalsFierce || []).concat(d.rivals || []).indexOf(B.opp) >= 0);
    var row = (d.table || []).filter(function (x) { return x && x.team === B.opp; })[0];
    B.oppRun = !!(B.league && row && /^[WD]{5}$/.test(String(row.form || '').slice(-5)));
    var board = (d.board || {}).overall || '';
    B.risk = !!(board && (/경질 위기|해고 위기|감독 압박|자리가 위태|마지막 기회|job at risk/i.test(board) ||
      (Y.boardGist && Y.boardGist(board) === '매우 불만')));
    if (row && Y.winAt && Y.winRates) {
      var odds = Y.winAt(Y.winRates(d, m, s.mh), 0, 0, 0, 0, 0, null, null);
      B.giant = !!(odds && odds[0] <= 0.2 && odds[2] >= 0.6);
    }
    var sq = {}, youth = {}, med = {}, pre = Y.loadJson('yagobi.fj.pre', {}) || {}, mk = d.market || {};
    if (Y.careerKey) med = (Y.loadJson(Y.careerKey(d, 'medret'), {}) || {}).back || {};
    function person(n) { return B.people['#' + bfName(n)] || (B.people['#' + bfName(n)] = {}); }
    function track(p) { if (p && p.name) youth[bfName(p.name)] = p; }
    var y = d.youth || {}, windowNow = (mk.arrivals || []).length && Y.wrWindow && Y.wrWindow(d);
    (y.players || []).forEach(function (x) { if (x) track(x.track || x); });
    (y.cohorts || []).forEach(function (x) { if (x && !x.guess) (x.members || []).forEach(track); });
    (y.alumni || []).forEach(track);
    (d.squad || []).forEach(function (p) {
      if (!p || !p.name) return;
      var n = bfName(p.name), t = youth[n], o = person(n), ret = med[p.name] || med[n], a = pre.car && pre.car[n];
      sq[n] = p;
      if (t && !t.left && !t.onLoan && (t.cohort || t.joined || t.firstApp || t.homeGrown)) {
        o.debut = (!t.firstApp && t.apps === 0 && p.apps === 0) || String(t.firstApp || '').slice(0,10) === B.day;
        o.firstGoal = !t.firstGoal && t.goals === 0 && p.goals === 0;
      }
      var move = leaving[n];
      if (move && move.team && !move.loan && move.at && move.at <= B.day && /이적.{0,10}(확정|합의|완료|성사|발표)|계약에 합의|agreed terms|transfer confirmed/i.test(move.t || '')) o.bye = 1;
      if (a && d.season && pre.at === B.day && pre.club === d.club && pre.season === d.season && [99,199,299].indexOf(+a[0]) >= 0) o.apps = +a[0] + 1;
      var ago = ret && (Date.parse(B.day) - Date.parse(ret.d)) / 86400000;
      if (ret && !p.injured && ago >= 0 && ago <= 7 && Date.parse(ret.d) - Date.parse(ret.from) >= 28 * 86400000) o.back = 1;
    });
    (mk.arrivals || []).forEach(function (x) {
      if (!x || !x.player || x.loan) return;
      var n = bfName(x.player), p = sq[n]; if (!p) return;
      if (bfName(x.club) === bfName(B.opp)) person(n).ex = 1;
      var when = String(x.date || '').slice(0,10);
      if (p.apps === 0 && (x.apps == null || x.apps === 0) && windowNow && windowNow.open && windowNow.from && windowNow.to &&
          when >= windowNow.from && when <= B.day && B.day <= windowNow.to) person(n).signed = 1;
    });
    (mk.departures || []).forEach(function (x) { if (x && !x.loan && x.player && bfName(x.club) === bfName(B.opp)) B.oppMen['#' + bfName(x.player)] = 1; });
    if (B.league && B.left === 0) {
      var goals = ((d.stats || {}).league || []).filter(function (x) { return x && /득점|골|goals?/i.test(x.title) && !/평균|기대|90|당|xG|%|실점|도움|팀 |자책|페널티/i.test(x.title); })[0];
      var ls = (goals && goals.rows || []).filter(function (r) { return r && r.name && /^\d+$/.test(String(r.value)); });
      var top = Math.max.apply(null, ls.map(function (r) { return +r.value; }));
      ls.forEach(function (r) { if (top > 0 && top - r.value <= 1 && sq[bfName(r.name)] && (!r.team || bfName(r.team) === bfName(d.club))) person(r.name).boot = 1; });
    }
  }
  function bfMoments(B, s, first) {
    var kick = s.min <= 5, late = s.min >= 80, lead = s.us - s.ts, reds = 0;
    if (kick && B.newBoss) bfOnce(B,'newBoss');
    if (kick && B.derby) bfOnce(B, 'derby');
    if (kick && B.open) bfOnce(B, 'opener');
    (s.them || []).forEach(function (p) {
      if (!p || !p.name) return;
      var k = '#' + bfName(p.name), g = (+p.goals || 0) + (+p.assists || 0);
      if (B.oppMen[k] && ((kick && !p.on && !p.gone) || (!first && g > (B.scores['t'+k] || 0)))) bfOnce(B,'exBoo',{p:last(p.name)});
      B.scores['t'+k] = g;
    });
    (s.men || []).forEach(function (p) {
      if (!p || !p.name) return;
      if (p.red) reds++;
      var k = '#' + bfName(p.name), o = B.people[k] || (B.people[k] = {}), x = {p:last(p.name)}, g = +p.goals || 0, had = B.scores[k];
      var on = !p.gone && !p.red && p.off == null && !p._mtOff && !(p.on > s.min);
      var entered = on && had == null && (kick || (!first && (p.on > 0 || p._cameOn)));
      var scored = !first && g > (had || 0);
      if (o.ex && (entered || scored || (!first && p.assists > (o.assists || 0)))) bfOnce(B,'exCheer',x);
      if (o.bye && ((on && s.min >= 85) || (o.on && !on && !p.red))) bfOnce(B,'farewell',x,3);
      o.on = on; o.assists = +p.assists || 0;
      if (entered || scored) {
        if ((entered && o.debut) || (scored && o.firstGoal)) bfOnce(B,'youth',x,3);
        if (entered && o.signed) bfOnce(B,'newSign',x);
        if (entered && o.back) bfOnce(B,'back',x);
        if (entered && o.apps) bfOnce(B,'apps',{p:x.p,num:o.apps});
        if (scored && o.boot) bfOnce(B,'boot',x);
        if (scored && g === 3) bfOnce(B,'hat',x,3);
      }
      if (on && late && g === 2 && !first && (+p.shots > (+o.shots || 0) || s.sh > (C.prev.shBF || 0))) bfOnce(B,'hatWatch',x);
      o.shots = +p.shots || 0; B.scores[k] = g;
    });
    C.prev.shBF = s.sh;
    if ((C.redU || reds) && reds < 2 && lead >= 0) bfOnce(B,'ten',{},late ? 3 : 2);
    if (C.low <= -2 && lead >= 0) bfOnce(B,'comeback',{},3);
    if (!late) return;
    if (B.risk && lead < 0) bfOnce(B,'sackFear');
    if (B.run && lead >= 0) bfOnce(B,'runKeep');
    if (B.oppRun && lead >= 0) bfOnce(B,'runBreak');
    if (B.giant && lead >= 0) bfOnce(B,'giant');
    if (!s.ts) { var keeper = pkKeeper(s); bfOnce(B,'cleanSheet',{keeper:keeper ? last(keeper.name) : ''}); }
    if (s.min >= 88 && lead === 0 && B.gap === 0 && (B.stake || B.cup || B.derby || B.risk || B.run || B.giant)) bfOnce(B,'stoppage');
  }
  function bfTick(d, m, s) {
    if (C.so || s.so || C.over) return;
    var B = C.prev.bf, first = !B, bucket = Math.floor(s.min / 5);
    if (!s.done && !FULL.test(s.per) && !s.so && Y.spoilSc) {
      var hidden = Y.spoilSc(m,1);
      if (hidden && hidden.wait) return;
    }
    if (!B || (B.bucket !== bucket && !s.done)) {
      var info = bfDetect(d, m, s);
      if (!B) info.match = { home:m.home, away:m.away, mineHome:s.mh, date:m.date, homeLogo:m.homeLogo, awayLogo:m.awayLogo };
      if (!B) {
        B = C.prev.bf = info;
        try { bfFacts(B, d, m, s); } catch (e) { Y.diag('fanchat-facts',e); }
      }
      if (!B.cup && info.cup) { Object.assign(B, info); B.stake = null; B.valid = false; }
      if (info.stake && !B.table && !B.cup) {
        B.stake = info.stake; B.left = info.left; B.games = info.games; B.duel = info.duel;
        B.teams = {}; B.table = d.table.map(function (v) {
          var t = Object.assign({}, v);
          B.teams[t.team] = {played:t.played,points:t.points}; if (t.mine) B.club = t.team; return t;
        });
      }
      B.bucket = bucket; B.refresh = true;
    }
    C.stake = B.stake || null; B.gap = bfGap(B,d,m,s);
    if (B.stake && !s.done && !FULL.test(s.per)) bfLive(B,d,m,s,false);
    if (first) C.low = Math.min(0,s.us - s.ts);
    if (s.done || FULL.test(s.per)) return;
    var key = B.gap + '|' + B.pos + '|' + B.behind;
    if (key !== B.idleKey) {
      B.idleKey = key; B.turn = 0;
      C.q = C.q.filter(function (j) { return !(j.x && j.x.idleBF); });
    }
    B.hot = !!((B.cup || (B.stake && B.valid)) && B.gap != null && s.min >= (B.cup === 'semi' ? 85 : 80) && phase() === 'live');
    if (B.hot) {
      var intensity = s.min >= 90 ? 3 : s.min >= 85 ? 2 : 1;
      if (B.level !== intensity) {
        B.level = intensity; C.nextIdle = Date.now(); C.bigTo = 0;
      }
      C.hype = Math.max(C.hype || 0, intensity * 0.23 + (B.cup === 'final' || B.cup === 'playoff' || B.left === 0 ? 0.29 : 0.13));
    }
    bfMoments(B,s,first);
  }
  function bfIdle(B, s, now) {
    var gap = B.gap, sit = B.cup ? gap > 0 ? 'cupHope' : gap < 0 ? 'cupChase' : 'cupLevel' : 'bigLate';
    var turn = B.turn++ % 5;
    if (gap > 0 && (gap === 1 ? turn % 2 === 0 : turn === 2)) sit = B.cup ? 'cupHold' : 'bigHold';
    var x = {bf:1, idleBF:1, z:bfLabel(B), pos:B.pos, r:B.behind};
    burst(sit, x, 1, 0);
    if (B.level >= 2 && now >= (B.donAt || 0) && chance(B.level === 3 ? 0.2 : 0.13)) {
      B.donAt = now + 12000;
      var n = C.q.length; donate('idle', {}, 1100);
      if (C.q.length > n) {
        var j = C.q.filter(function (q) { return q.don && q.dsit === 'idle' && !q.x.idleBF; }).pop();
        if (j) { j.tpl = '끝까지 우리 편이다'; j.x = x; }
      }
    }
  }
  function bfClear(B) {
    C.q = C.q.filter(function (j) { return j.book && (j.x.kick || /^ft(?:Pk|Et)/.test(j.sit)); });
    B.hot = false; B.closed = true;
  }
  function bfResult(B, sit, delay) {
    if (B.reported) return;
    B.reported = sit; B.wait = false; bfClear(B);
    C.overAt = Date.now(); C.post = {at:C.overAt + delay + 13000, left:rint(2,3)};
    var z = bfLabel(B), x = {bf:1, finalBF:1, z:z, delay:delay};
    burst(sit, x, 7, 9000);
    if (sit === 'bigLose' && B.stake.kind === 'releg') {
      bfOnce(B,'downComfort',{finalBF:1,delay:8300}); bfOnce(B,'downDefy',{finalBF:1,delay:10200});
    }
  }
  function bfAfter(d, m) {
    var B = C && C.prev && C.prev.bf;
    if (!B || !B.wait || (TIMER && !LEAD)) return;
    if (m && m.home && [m.date,m.home,m.away].join('|') !== C.id) return;
    bfLive(B,d,B.match,C.snap,true);
    if (!TIMER && (B.decided || !B.waitFor || Date.now() - (B.freshAt || 0) < 30000)) ensureTimer();
    if (B.decided) { bfResult(B,B.decided,0); stSave(true); }
    else if (!B.waitFor || !B.valid) {
      B.wait = false; C.overAt = Date.now(); C.post = {at:C.overAt + 3000,left:2};
    }
  }
  function bfEnd(s, base, special) {
    var B = C.prev.bf, d = Y.state.data || {}, m = ((d.liveMatch || {}).match) || {};
    if (!B) return;
    if (B.cup) {
      var diff = C.so ? s.pso : B.gap;
      if (diff) bfResult(B, diff > 0 ? 'cupWin' : 'cupLose', special ? 11500 : 0);
    } else if (B.stake) {
      bfLive(B,d,B.match || m,s,true);
      if (B.decided) bfResult(B,B.decided,0);
      else if (B.waitFor && B.valid) {
        bfClear(B); B.wait = true; B.waitAt = Date.now(); C.post = null;
      }
    }
    if (!B.closed && !special) {
      if (base === 'ftW' && B.risk) bfOnce(B,'sackRelief');
      if (base === 'ftW' && B.loss) bfOnce(B,'runEnd');
      if (B.derby && base !== 'ftD') bfOnce(B,base === 'ftW' ? 'derbyWin' : 'derbyLose');
    }
  }
  function bfQueue(B, now) {
    if (!B) return;
    if (B.closed) {
      C.q = C.q.filter(function (j) { return j.book && (j.x.kick || j.x.finalBF || j.sit === 'post' || /^ft(?:Et|Pk)/.test(j.sit)); });
      if (B.wait && B.waitFor && now - (B.freshAt || 0) < 30000 && now >= B.waitAt && !C.q.length) {
        burst('bigWait',{bf:1,finalBF:1,r:shortName(B.waitFor)},1,0); B.waitAt = now + rint(5000,8500);
      }
    } else if (B.hot && !C.over && !C.so) {
      var reactions = 0;
      C.q = C.q.filter(function (j) {
        if (j.sit === 'cleanSheet' && C.snap.ts) return false;
        if (/^(bigHold|cupHope|cupHold|ten|runKeep|runBreak|giant)$/.test(j.sit) && B.gap < 0) return false;
        if (j.sit === 'stoppage' && B.gap !== 0) return false;
        if (/^(goal|conc|redU|redT)$/.test(j.sit)) return B.gap >= 0 && C.snap.us >= C.snap.ts && B.good !== false && ++reactions <= 2;
        return j.book || j.sys || (j.don && j.x && j.x.idleBF);
      });
    }
  }
  function m2Say(A, sit, x, delay) {
    if (A.fired[sit] || C.so || C.waitPk || phase() === 'pk') return;
    var endLine = sit === 'boss' || sit === 'fanMvp', B = C.prev.bf;
    if (!!C.over !== endLine) return;
    A.fired[sit] = 1;
    if ((B && (B.hot || B.closed)) || C.q.some(function (j) { return j.x && j.x.priority; })) return;
    burst(sit,Object.assign({m2:1,bf:1,delay:delay || 0},x),1,0);
  }
  function m2Kind(raw) {
    var t = String(raw || '').replace(/[\s_.-]/g,'').toLowerCase();
    if (/^\d+$/.test(t)) {
      if (t === '6') return 'inj';
      if (t === '1') return 'goal';
      if (/^(7|8|38)$/.test(t)) return '';
      var kind = Y.mcIncKind ? Y.mcIncKind(t) : '';
      return (Y.state.incTypes || {})[t] === 'pen' ? 'pkGoal' : kind;
    }
    if (/shootout|승부차기/.test(t)) return '';
    if (/(?:goal|득점|골)/.test(t) && /disallow|cancel|ruledout|offside|nogoal|오프사이드|무효|취소|노골/.test(t)) return 'var';
    if (/cancel|disallow|취소|무효|review|check|var/.test(t)) return '';
    if (/injur|^inj$|부상/.test(t)) return 'inj';
    if (/ownGoal|^og$|자책골/i.test(t)) return 'og';
    if (/goal/.test(t) && /outside(?:the)?penaltyarea/.test(t)) return 'long';
    if (/penalty|^pen$|^pk|페널티|패널티/.test(t)) {
      if (/saved|막힘|선방/.test(t)) return 'pkSave';
      if (/miss|fail|실축|실패/.test(t)) return 'pkMiss';
      if (/scored|converted|goal|성공|득점|골/.test(t)) return 'pkGoal';
      if (/awarded|won$|given|획득|얻어|선언|부여/.test(t)) return 'pkAward';
      return '';
    }
    if (/miss|fail|취소|실패/.test(t) || !/goal|득점|골/.test(t)) return '';
    if (/outside(?:the)?(?:box|area|penaltyarea)|longrange|longshot|중거리|박스밖/.test(t)) return 'long';
    if (/freekick|프리킥/.test(t)) return 'free';
    if (/header|headed|헤더|헤딩/.test(t)) return 'head';
    return /^(goal|득점|골|normalgoal)$/.test(t) ? 'goal' : '';
  }
  function m2Minute(t) {
    var x = /^(\d+)(?:\s*\+\s*(\d+))?/.exec(String(t == null ? '' : t).trim());
    return x ? +x[1] + (+x[2] || 0) : null;
  }
  function m2Top(rows, all) {
    var best = 0, who = '', n = 0;
    rows.forEach(function (p) {
      if (!p || !p.name || !(p.rating > 0) || (!all && (p.red || p.gone || p.off != null || p._mtOff))) return;
      n++; if (+p.rating === best) who = '';
      if (+p.rating > best) { best = +p.rating; who = bfName(p.name); }
    });
    return n >= 2 ? who : '';
  }
  function m2Facts(A, d, m, s) {
    var opp = s.mh ? m.away : m.home;
    A.captain = bfName((d.youth || {}).captain);
    A.pre = {}; A.key = {}; A.out = {}; A.tallies = {}; A.hurt = {};
    if (!s.us) (d.squad || []).forEach(function (p) {
      if (!p || !p.name || !bfNum(p.goals)) return;
      var k = '#' + bfName(p.name); A.pre[k] = A.pre[k] == null ? +p.goals : -1;
    });
    ((d.stats || {}).league || []).forEach(function (b) {
      if (!b || !/^(?:리그\s*)?(?:최다\s*)?(?:득점|골|도움|어시스트|goals?|assists?)(?:\s*순위)?$/i.test(String(b.title || '').trim())) return;
      var best = 0, pick = '';
      (b.rows || []).forEach(function (p) {
        if (!p || !p.name || !p.team || bfName(p.team) !== bfName(opp) || !bfNum(p.value)) return;
        if (+p.value === best) pick = '';
        if (+p.value > best) { best = +p.value; pick = bfName(p.name); }
      });
      if (pick) A.key['#'+pick] = 1;
    });
    var lastGame = d.lastMatch;
    if (lastGame && lastGame.done && lastGame.date && lastGame.date < m.date && lastGame.mineHome != null &&
        (!(lastGame.home && lastGame.away) || bfName(lastGame.mineHome ? lastGame.home : lastGame.away) === bfName(d.club))) {
      var lastXI = (lastGame.mineHome ? lastGame.hMen : lastGame.aMen) || [];
      if (lastXI.length >= 11) A.xi = lastXI.slice(0,11).map(function (p) { return bfName(p && p.name); });
    }
    A.kids = {};
    ((d.youth || {}).players || []).forEach(function (p) {
      var t = p && p.track;
      if (t && !p.onLoan && !t.left && t.cohort && bfNum(t.apps) && t.apps <= 3 && t.name) A.kids['#'+bfName(t.name)] = 1;
    });
  }
  function m2XI(A, m, s) {
    if (A.fired.xiSurprise || s.min > 1 || s.us || s.ts || !/^(0+(:00)?|0+′?)$/.test(String(m.time == null ? '' : m.time).trim()) &&
        !/pre.?match|before.?kick|경기 전/i.test(s.per)) return;
    var xi = s.men.slice(0,11), B = C.prev.bf || {}, names = xi.map(function (p) { return bfName(p && p.name); });
    if (xi.length !== 11 || names.indexOf('') !== -1 || new Set(names).size !== 11 || xi.some(function (p) { return p.on > 0 || p.gone || p.red; })) return;
    if (A.xi && A.xi.indexOf('') < 0 && new Set(A.xi).size === 11 && names.filter(function (n) { return A.xi.indexOf(n) < 0; }).length >= 4) A.surprise = 'rotation';
    else names.some(function (n) {
      var o = (B.people || {})['#'+n] || {};
      if (!o.back && !o.debut && !A.kids['#'+n]) return false;
      A.surprise = o.back ? 'return' : 'kid'; A.pick = last(n); return true;
    });
    if (A.surprise) m2Say(A,'xiSurprise',{p:A.pick});
  }
  function m2Cancel(A, mine) {
    var sit = mine ? 'varNo' : 'varYes', old = mine ? 'goal' : 'conc';
    delete A.pending[mine ? 0 : 1];
    if (C.bigSit === old) { C.bigTo = 0; C.bigSit = ''; }
    C.q = C.q.filter(function (j) {
      if (j.sys === old || j.sit === old || j.dsit === old || (j.x && j.x.gk === (mine ? 'us' : 'them'))) return false;
      return !(j.x && j.x.m2 && /^(quickResp|collapse|turnaround|og|golazo|milestone|subHit|pkScore[UT])$/.test(j.sit));
    });
    m2Say(A,sit,{},500);
  }
  function m2Tag(m, i) {
    if (!m.scorers || !i.p || i.t == null) return '';
    var row = String(m.scorers).split(/[;,\n|]/).filter(function (v) {
      return v.indexOf(i.p) >= 0 && m2Minute((v.match(/\d+(?:\s*\+\s*\d+)?/) || [])[0]) === i.t;
    })[0] || '';
    return /\b(?:pen|pk|penalty)\b|\(\s*p\s*\)|페널티/i.test(row) ? 'pkGoal' : /\(\s*o\.?g\.?\s*\)|자책골/i.test(row) ? 'og' : '';
  }
  function m2Inc(A, m, s, first) {
    var edge = Infinity, goals = [[],[]], events = [], newGoals = [[],[]], num = [s.us,s.ts];
    [m.cs,m.lcs].forEach(function (v) { if (bfNum(v) && +v >= 0) edge = Math.min(edge,+v); });
    [s.mh ? m.hInc : m.aInc,s.mh ? m.aInc : m.hInc].forEach(function (list,side) {
      (list || []).forEach(function (i) {
        if (!i || +i.slice > edge) return;
        var t = m2Minute(i.time); if (t != null && t > s.min) return;
        var k = m2Kind(i.type), name = bfName(i.p), n = side;
        var ev = {k:k,t:t,p:name,a:bfName(i.p2)};
        if (k === 'goal' || !k && /^\d+$/.test(i.type) && !/^(6|7|8|38)$/.test(i.type)) k = ev.k = m2Tag(m,ev) || k;
        if (!k) return;
        if (k === 'og' && name) {
          var u = s.men.some(function (p) { return p && bfName(p.name) === name; });
          var v = s.them.some(function (p) { return p && bfName(p.name) === name; });
          if (u !== v) n = u ? 1 : 0;
        }
        var id = [n,k,t,name].join('|'), fresh = !A.seen[id]; A.seen[id] = 1;
        if (k === 'inj' && name && fresh) A.hurt[n+'#'+name] = t != null ? t : s.min;
        if (/^(goal|og|pkGoal|long|head|free)$/.test(k)) {
          goals[n].push(ev);
          if (fresh && !first && (t == null || t >= s.min - 2)) newGoals[n].push(ev);
        } else if (fresh && !first && (t == null || t >= s.min - 2)) { ev.side = n; events.push(ev); }
      });
    });
    events.forEach(function (e) {
      var us = e.side === 0;
      if (e.k === 'var') m2Cancel(A,us);
      if (e.k === 'pkAward' && num[e.side] === A.score[e.side] && !events.some(function (x) { return x.side === e.side && /^pk(Miss|Save)$/.test(x.k); })) m2Say(A,us ? 'pkFor' : 'pkAgainst');
      if (e.k === 'pkMiss' || e.k === 'pkSave') {
        C.q = C.q.filter(function (j) { return j.sit !== (us ? 'pkFor' : 'pkAgainst'); });
        var gk = pkKeeper(s);
        if (us) m2Say(A,'pkMissU');
        else if (e.k === 'pkSave' || gk && e.a && e.a === bfName(gk.name)) m2Say(A,'pkSaveU',{keeper:gk && last(gk.name)});
      }
    });
    return {goals:goals, fresh:newGoals};
  }
  function m2Goals(A, m, s, I, first) {
    var num = [s.us,s.ts], fresh = [null,null], times = [], moved = [num[0]-A.score[0],num[1]-A.score[1]];
    num.forEach(function (goals,n) {
      var list = I.goals[n].sort(function (a,b) { return a.t - b.t; }), extra = I.fresh[n];
      var delta = moved[n], pending = A.pending[n], mine = !n;
      if (delta < 0) {
        A.last[n] = null; A.credit[n] = null;
        if (moved[1-n] <= 0 && m.replay !== 'True' && s.min >= A.min - 1) m2Cancel(A,mine);
      }
      // A raw goal often arrives before the scoreboard. Only an excess goal past two
      // clock minutes and two later samples can be treated as a no-score incident.
      if (pending && (delta || s.min < pending.at)) delete A.pending[n];
      if (A.pending[n] && !delta && ++pending.samples >= 2 && s.min >= pending.at+2 && s.min <= pending.at+4 &&
          (list.length > goals || (!list.some(function (x) { return x.t === pending.t; }) && list.length === goals))) m2Cancel(A,mine);
      if (A.pending[n] && s.min > A.pending[n].at+4) delete A.pending[n];
      if (!first && !delta && extra.length === 1 && extra[0].k === 'goal' && extra[0].t != null && list.length === goals+1 &&
          !A.fired[mine?'varNo':'varYes']) A.pending[n] = {at:s.min,t:extra[0].t,samples:0};
      if (delta > 0) {
        A.credit[n] = s.min;
        C.q = C.q.filter(function (j) { return j.sit !== (mine ? 'pkFor' : 'pkAgainst'); });
      }
      var near = A.credit[n] != null && s.min - A.credit[n] <= 2;
      var additions = delta > 0 && list.length === goals ? list.slice(-delta) : extra;
      if (near && additions.length && list.length <= goals) {
        var e = additions[additions.length-1];
        if (e.t == null || e.t >= A.min - 1 || delta > 0 && list.length === goals) {
          if (list.length === goals) e.nth = list.filter(function (g) { return g.k !== 'og' && g.p === e.p; }).length;
          fresh[n] = e;
          if (e.k === 'og') m2Say(A,'og');
          if (e.k === 'pkGoal') m2Say(A,mine ? 'pkScoreU':'pkScoreT');
          if (mine && /^(long|free|head)$/.test(e.k)) { A.style = e.k; m2Say(A,'golazo'); }
        }
      }
      if (delta > 0) {
        if (additions.length === delta && additions.every(function (e) { return e.t != null; })) {
          additions.forEach(function (e) { times.push({side:n,t:e.t}); });
        } else if (delta === 1 && !moved[1-n] && s.min - A.min <= 2) times.push({side:n,t:s.min});
        else A.last[n] = null;
      }
    });
    // Only use an ordered, complete sequence. A late join or a jump across unknown goals has no chronology.
    if (times.length && times.length === moved[0]+moved[1] && moved[0]>=0 && moved[1]>=0) {
      var run = A.score.slice();
      times.sort(function (a,b) { return a.t - b.t; }).forEach(function (v) {
        var gap = A.last[1] == null ? Infinity : v.t - A.last[1];
        run[v.side]++;
        if (gap >= 0 && gap <= 5 && v.side) m2Say(A,'collapse');
        if (gap >= 0 && gap <= 3 && !v.side && run[0] === run[1] && s.us === s.ts &&
            A.previous === 1 && (gap > 0 || !moved[1])) m2Say(A,'quickResp');
        A.previous = v.side; A.last[v.side] = v.t;
      });
    } else if (moved[0] || moved[1]) { A.previous = null; A.last = [null,null]; }
    var half = Y.mcHalf && Y.mcHalf(m);
    if (half === 'ht' || /^half[ -]?time$|^HT$|하프타임/i.test(s.per)) A.half = s.us - s.ts;
    if (!first && A.half < 0 && A.score[0] <= A.score[1] && s.us > s.ts && (half === '2h' || /second|^2h|후반/i.test(s.per))) m2Say(A,'turnaround');
    A.score = num; A.min = s.min;
    return fresh[0];
  }
  function m2Men(A, s, ourGoal, first) {
    var near = A.credit[0] != null && s.min - A.credit[0] <= 2;
    [s.men,s.them].forEach(function (men,n) {
      var top = m2Top(men,false), oldTop = A.top[n], sub = false;
      // Only re-run FM's substitution pairing when the XI or substitution flags change.
      var sig = men.map(function (p) { return p && [p.name,p.on,p.off,p.gone,p.red,p.yellow,p.x && p.x.MatchTime].join('/'); }).join('|');
      if (sig !== A.sig[n]) {
        A.sig[n] = sig; var marks = A.marks[n] = {};
        if (men.length > 11 && Y.mcMarkCopy) Y.mcMarkCopy(men).forEach(function (p) {
          if (p && p.name) marks['#'+bfName(p.name)] = {off:p._mtOff,on:p._cameOn};
        });
      }
      men.forEach(function (p) {
        if (!p || !p.name) return;
        var name = bfName(p.name), k = '#'+name, key = n+k, mark = A.marks[n][k] || {}, who = last(name);
        var entered = p.on > 0 && p.on <= s.min || p._cameOn || mark.on;
        var off = !!(p.gone || p._mtOff || mark.off || bfNum(p.off) && +p.off <= s.min);
        var hurt = A.hurt[key] != null && s.min >= A.hurt[key] && s.min-A.hurt[key] <= 12;
        var star = name === oldTop || name === top || (n ? A.key[k] : A.captain === name);
        if (hurt && star) A.stars[key] = true;
        if (!first && off && !p.red && A.out[key] === false) {
          if (hurt && (star || A.stars[key])) m2Say(A,n?'injThem':'injStar',{p:who});
          else if (!n && oldTop === name && !hurt && s.us <= s.ts && (bfNum(p.off) || p._mtOff || mark.off || men.some(function(q) { return q && q.on > 0 && Math.abs(q.on-s.min)<=1; }))) m2Say(A,'subBoo',{p:who});
        }
        A.out[key] = off;
        if (n) {
          if (!off && !p.red && s.min >= 75 && A.key[k] && p.rating > 0 && p.rating <= 6 && !p.goals && !p.assists) m2Say(A,'shutOut',{p:who});
          return;
        }
        var old = A.tallies[k], g = +p.goals || 0, a = +p.assists || 0, own = ourGoal && ourGoal.k === 'og';
        var goal = !own && ((ourGoal && ourGoal.p === name) || (near && g > (old ? old[0] : 0)));
        var assist = !own && ((ourGoal && ourGoal.a === name) || (near && a > (old ? old[1] : 0)));
        if (!first && entered && (goal || assist)) m2Say(A,'subHit',{p:who});
        if (entered && (g || goal)) sub = true;
        if (!first && goal && A.pre[k] >= 0) {
          var before = A.pre[k] + (old ? old[0] : 0), after = A.pre[k] + Math.max(g,ourGoal && ourGoal.p === name ? ourGoal.nth || 1 : 0);
          var hit = [10,15,20].filter(function (v) { return before < v && v <= after; })[0];
          if (hit) m2Say(A,'milestone',{num:hit,p:who});
        }
        if (!g && !a || near || first || old && g <= old[0] && a <= old[1]) A.tallies[k] = [g,a];
      });
      if (men.length) A.top[n] = top;
      if (!n && men.length) A.subGoal = sub || !!(A.subGoal && s.us >= A.subAt);
      if (!n && sub) A.subAt = s.us;
    });
  }
  function m2Tick(d,m,s) {
    if (C.so || s.so || C.over || s.done || FULL.test(s.per) || C.spW || m.replay === 'True' ||
        m._rawHs != null || m._rawAs != null || !bfNum(m.hs) || !bfNum(m['as'])) return;
    var A = C.prev.m2, first = !A;
    if (first && Y.spoilSc) { var hold = Y.spoilSc(m,1); if (hold && hold.wait) return; }
    if (!A) {
      A = C.prev.m2 = {seen:{},fired:{},score:[s.us,s.ts],min:s.min,last:[null,null],pending:{},credit:[null,null],top:[],sig:[],marks:[{},{}],stars:{}};
      m2Facts(A,d,m,s);
    }
    m2XI(A,m,s);
    var I = m2Inc(A,m,s,first);
    m2Men(A,s,m2Goals(A,m,s,I,first),first);
  }
  function m2End(s,base) {
    var A = C.prev.m2, B = C.prev.bf;
    if (!A || C.so || C.prev.et || (B && (B.closed || B.cup || B.stake)) || !s.men.length) return;
    var top = m2Top(s.men,true);
    var hit = s.men.some(function (p,i) { return p && p.goals > 0 && (p.on > 0 || p._cameOn || i >= 11); });
    A.boss = hit || A.subGoal && s.us >= A.score[0] ? 'bossSub' : base === 'ftL' ? 'bossLoss' : base === 'ftD' ? 'bossDraw' : 'boss';
    m2Say(A,'boss',{},18500);
    if (top) m2Say(A,'fanMvp',{p:last(top)},22100);
  }
  function phase() {
    var s = C.snap || {};
    if (C.over) return 'ft';
    if (C.so || s.so) return 'pk';
    var tie = C.prev && C.prev.bf;
    if (tie && tie.cup && tie.gap === 0 && s.min > 90 && !s.added && !FULL.test(s.per)) return 'et';
    if ((C.prev && C.prev.et) || /extra|연장|^ET\b/i.test(s.per)) return 'et';
    return s.cup && s.min > 90 && !s.added && (s.min >= 100 || (s.us === s.ts && !FULL.test(s.per))) ? 'et' : 'live';
  }
  // Phase and big-moment messages resolve their templates at display time.
  function phaseJobs(sit, x, n, spread) {
    var now = Date.now();
    for (var i = 0; i < n; i++) C.q.push({ at: now + ((x && x.delay) || 0) + Math.round(i * (spread || 0) / n), sit: sit, x: x || {}, book: 1, firstBF: !i && x && x.bf });
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function phaseLine(j) {
    var now = Date.now(), recent = C.msgs.slice(-3), fans = [], free = [], fresh = [];
    C.roster.forEach(function (w) {
      if ((w.staff && !(w.staff === 'bj' && j.sit === 'et')) || w.mutedTill > now || !poolFor(w.per, j.sit)) return;
      fans.push(w);
      if (recent.some(function (m) { return m.who === w; })) return;
      free.push(w); if (!(w.busy > now - 25000)) fresh.push(w);
    });
    var who = rnd(fresh.length ? fresh : free.length ? free : fans); if (!who) return null;
    var x = j.x, R = C.recent, pool = poolFor(who.per, j.sit);
    if (hasBook() && x.m2) {
      var A = C.prev.m2 || {};
      if (j.sit === 'golazo' && A.style && chance(0.65)) pool = [books().extra.shot[A.style]];
      if (j.sit === 'xiSurprise') {
        var tag = books().extra.xi;
        if (tag[A.surprise] && fill(tag[A.surprise],x).length <= 22 && chance(0.65)) pool = [tag[A.surprise]];
      }
    } else if (hasBook() && x.bf) pool = books().bfChoice(pool, j, C, phase, chance);
    var choices = pool.filter(function (t) {
      if (x.bf && t.indexOf('{') >= 0) {
        if (/\{(p|num|r|z|pos)\}/.test(t) && t.match(/\{(p|num|r|z|pos)\}/g).some(function (a) { return !x[a.slice(1,-1)]; })) return false;
        return fill(t,x).length <= 22;
      }
      if (t.indexOf('{') < 0) return true;
      if ((!x.k && t.indexOf('{k}') >= 0) || (!x.ps && t.indexOf('{ps}') >= 0)) return false;
      return t.replace(/\{(k|gk|o|ps)\}/g, function (_, k) { return k === 'o' ? C.ctx.os : k === 'gk' ? x.keeper || '우리 키퍼' : x[k]; }).length <= 22;
    });
    if (!choices.length) return null;
    if (x.m2 && /^(fanMvp|milestone|subHit|injStar|shutOut|subBoo)$/.test(j.sit)) {
      var personal = choices.filter(function (t) { return t.indexOf('{p}') >= 0; });
      if (personal.length) choices = personal;
    }
    if (j.firstBF && /^(bigWin|bigLose|cupWin|cupLose|bigElseUp|bigElseDown|apps|youth|hatWatch|farewell|exBoo|exCheer|back|newSign|boot)$/.test(j.sit)) {
      var named = choices.filter(function (t) { return /\{(z|r|p|num)\}/.test(t); });
      if (named.length) choices = named;
    }
    var tpl = pickFresh(choices, R); R.push(tpl); if (R.length > 14) R.shift();
    if (!x.m2 && /^pk/.test(j.sit)) C.nextIdle = Math.max(C.nextIdle, now + 3000);
    who.busy = now;
    return { who: who, html: fill(tpl, x) };
  }
  function pkKeeper(s) {
    return (s.men || []).filter(function (p) {
      return p && p.name && !p.gone && !p._mtOff && !p.red && p.off == null &&
        ((Y.mcBitPos && Y.mcBitPos(p) === 'GK') || /^(GK|골키퍼)$/i.test(p.pos || '') || (p.x && (+p.x.Position & 1)));
    })[0];
  }
  function pkRecent(d) {
    var id = C.id.split('|'), day = id[0].slice(0, 10), opp = id[C.snap.mh ? 2 : 1];
    var g = (d && d.recent || []).filter(function (r) {
      return r && day && String(r.date || '').slice(0, 10) === day && (!r.opp || !opp || r.opp === opp) && (r.penWin || r.penLoss);
    })[0];
    return g ? (g.penWin ? 1 : -1) : 0;
  }
  function pkDone(u, t, a, b) {
    if (a >= 5 && b >= 5) return a === b && u !== t;
    return u > t + Math.max(0, 5 - b) || t > u + Math.max(0, 5 - a);
  }
  function pkRead(d, m, s) {
    var P = C.prev, now = Date.now(), mh = s.mh, keeper = pkKeeper(s), pk = P.pk;
    var endMark = s.done || FULL.test(s.per), at = Infinity, future = false;
    if (!endMark) [m.cs, m.lcs].forEach(function (v) { if (v != null && v !== '' && +v >= 0) at = Math.min(at, +v); });
    function side(list) {
      return (list || []).filter(function (i) {
        if (!i || !/^[78]$/.test(i.type)) return false;
        if (+i.slice > at) { future = true; return false; }
        return true;
      }).map(function (i, n) {
        var seq = i.order != null ? i.order : i.slice, time = /^(\d+)(?::(\d+))?/.exec(i.time || '');
        return { i: i, index: n, seq: seq != null && seq !== '' && isFinite(seq) ? +seq : time ? +time[1] * 60 + (+time[2] || 0) : n };
      }).sort(function (a, b) { return a.seq - b.seq || a.index - b.index; });
    }
    var us = side(mh ? m.hInc : m.aInc), them = side(mh ? m.aInc : m.hInc);
    if (!pk) {
      pk = P.pk = { a: 0, b: 0, u: 0, t: 0, at: now, hit: String(Y.loadJson('yagobi.psomap', '7')) === '8' ? '8' : '7' };
      C.q = []; C.alq = []; C.bigTo = 0; C.gpin = null; C.nextIdle = now;
    }
    C.so = 1;
    // Side + ordinal is stable when names arrive late, both sides have the same clock, or one list disappears.
    if (us.length !== them.length && Math.abs(us.length - them.length) === 1) pk.first = us.length > them.length ? 'U' : 'T';
    if (!pk.first && us.length && them.length && us[0].seq !== them[0].seq) pk.first = us[0].seq < them[0].seq ? 'U' : 'T';
    var name = keeper ? last(keeper.name) : '', saves = keeper && keeper.saves, fresh = [], old = pk.a + pk.b;
    while (pk.a < us.length || pk.b < them.length) {
      var a = us[pk.a], b = them[pk.b];
      var mine = !b || (a && (a.seq !== b.seq ? a.seq < b.seq : pk.a !== pk.b ? pk.a < pk.b : pk.first !== 'T'));
      var i = (mine ? a : b).i, hit = String(i.type) === pk.hit;
      if (mine) { pk.a++; if (hit) pk.u++; } else { pk.b++; if (hit) pk.t++; }
      var save = !mine && !hit && (i.saved === true || (keeper && i.p2 && last(i.p2) === name) ||
        (us.length + them.length === old + 1 && name && name === pk.keeper && pk.saves != null && +saves > pk.saves));
      var sit = mine ? (hit ? 'pkScoreU' : 'pkMissU') : hit ? 'pkScoreT' : save ? 'pkSaveU' : 'pkMissT';
      fresh.push({ sit: sit, x: { k: i.p ? last(i.p) : '', keeper: name, ps: pk.u + '-' + pk.t, kick: 1 } });
    }
    pk.keeper = name; pk.saves = saves;
    if (fresh.length) {
      P.pkAt = pk.at = now; C.nextIdle = now + 3000;
      C.q = C.q.filter(function (j) { return j.book && j.x.kick; });
      fresh.forEach(function (k) { burst(k.sit, k.x, 1, 0); });
    }
    var decided = pkDone(pk.u, pk.t, pk.a, pk.b), official = pkRecent(d);
    // FM may publish a running bracketed score or cache a lead in psoOf; require a finish or a clinched series.
    s.pso = official || (!future && (endMark || decided) ? s.pso : 0);
    if (s.pso) C.pso = s.pso;
    pk.decided = decided;
  }
  function pkIdle(now) {
    var pk = C.prev && C.prev.pk, sit = 'pk';
    if (pk && pk.a >= 5 && pk.b >= 5 && pk.a === pk.b && pk.u === pk.t) sit = 'pkSD';
    else if (pk && pk.first) sit += pk.a === pk.b ? pk.first : pk.a < pk.b ? 'U' : 'T';
    if (pk && pk.a + pk.b >= 10 && now - pk.at > 40000) C.pkQuiet = true;
    if (!C.pkQuiet && !C.q.length) burst(sit, { keeper: pk && pk.keeper, ps: pk && pk.a + pk.b ? pk.u + '-' + pk.t : '' }, 1, 0);
    C.nextIdle = now + rint(3400, 5500);
  }
  function burst(sit, x, n, spread, rep) {
    if (x && x.m2) {
      if (C.so || phase() === 'pk' || (C.over && !/^(boss|fanMvp)$/.test(sit))) return;
      return phaseJobs(sit,x,n,spread);
    }
    if (BF_SIT.test(sit)) {
      if (phase() === 'pk' || (C.over && C.waitPk)) return;
      return phaseJobs(sit, x, n, spread);
    }
    if (PHASE_SIT.test(sit)) return phaseJobs(sit, x, n, spread);
    if (C.so || (C.over && !/^ft[WDL]$/.test(sit))) return;
    var plB = {}, plCap = sit === 'goal' ? 3 : 2, RK = C.plR || (C.plR = []);
    try { if (!C.over && Y.chatLive && !rep) Y.chatLive.note(sit, x, C); } catch (e) { }   // chatlive-v1 · mo-once-v1 (audit 12-09: big-quiet's repeats counted as new moments → '오늘 큰 찬스 23번째 놓침')
    if (/^(goal|conc|redU|redT|bigU|bigT)$/.test(sit) && n > 1) { C.bigTo = Date.now() + 20000; C.bigSit = sit; C.bigX = x || {}; }   // big-quiet-v1: 20 s after a big scene the chat stays on that scene
    var momOnce = 0, t = Date.now(), c = cfg(), sp = c.speed === 'slow' ? 1.6 : c.speed === 'fast' ? 0.6 : 1.0; if (c.speed === 'slow') n = Math.max(1, Math.round(n * 0.7)); if (n > 1) n = Math.max(1, Math.round(n * Math.max(0.85, Math.min(1.3, Math.pow(Math.max(40, C.viewers || 1000) / 5000, 0.1))))); if (C.bm && /^(goal|conc|redU|redT|bigU|bigT|late|ftW|ftD|ftL)$/.test(sit)) { n = Math.round(n * (1 + 0.5 * (C.bm.heat || 0.5))); sp *= 0.8; }   // chat-pace-v1: full bursts again (slow keeps fewer); a swing in a big match floods the chat
    for (var i = 0; i < n; i++) {
      var per = pickPer(sit), pool = poolFor(per, sit) || (!C.over && poolFor(per, 'idle')); if (!pool) continue;
      var who = pickChatter(per); if (!who) continue; who.busy = Date.now();
      if (per === 'mom') { if (momOnce) continue; momOnce = 1; }
      // the family only cheers or worries about their own boy
      if (per === 'mom' && /^(goal|hiR|loR|yelU|sub)$/.test(sit) && C.ctx.momOf) { var mine = last(C.ctx.momOf); if ((sit === 'goal' ? (x && x.g) || (C.snap && C.snap.g) : x && x.p) !== mine) continue; }
      var R = C.recent, tpl = null, ccL = 0, cc = C.over ? null : ccx(); var ccWant = CCC.v || ''; if (ccWant !== (C.ccNick || '') && (!ccWant || Y.fcConcept)) ccRenick(); if (cc && !/^(mom|rival|bj|mgr)$/.test(per) && Math.random() < Y.fcConcept.share(cc)) { var cp = ccPool(cc, sit); if (cp) { var cf = cp.filter(function (l) { return R.indexOf(l) < 0 && umAge(l) >= CC_AGE; }); if (cf.length) { tpl = rnd(cf); umMark(tpl); ccL = 1; } } }   /* cc-v1: a concept line only when not said in this career's last 10 matches, else the usual lines */
      if (!tpl) tpl = pickFresh(poolPlus(pool, per, sit), R);
      try { if (!C.over && !ccL && Y.chatLive && !/^(mom|rival|troll|bj|mgr)$/.test(per) && chance(/^idle/.test(sit) ? 0.3 : 0.4)) { var cl0 = Y.chatLive.line(sit, C); if (cl0 && umAge(cl0) > 3 && umAge(cl0) >= umAge(tpl)) { tpl = cl0; umMark(cl0); } } } catch (e) { }   /* chatlive-v1: what this match showed */ try { var pk = plKey(tpl, x); if (pk && ((plB[pk] || 0) >= plCap || RK.filter(function (k) { return k === pk; }).length >= 4)) { var alt = poolPlus(pool, per, sit).filter(function (l) { return !plKey(l, x) && R.indexOf(l) < 0; }); if (alt.length) { tpl = pickFresh(alt, R); pk = ''; } } if (pk) plB[pk] = (plB[pk] || 0) + 1; RK.push(pk); if (RK.length > 14) RK.shift(); } catch (e) { }   /* pl-spread-v1 */ R.push(tpl); if (R.length > 14) R.shift();
      var sf = syncF(); C.q.push({ at: t + (/^(goal|conc)$/.test(sit) ? Math.round(2300 * Math.max(0.5, sf)) : 0) + Math.round((spread ? (i / n) * spread * sp + Math.random() * 900 : i * 700) * sf), who: who, tpl: tpl, lateVoice: !hasBook() && NEUTRAL.includes(tpl) ? per : undefined, x: x || {}, sit: sit, gm: C.snap ? C.snap.min : null });   // chat-sync-v1   // fc-polish-v1: after the ⚽ line
    }
    try { var ccx2 = ccx(); if (!C.over && ccx2 && !rep && n >= 1) Y.fcConcept.extra(ccx2, sit, x || {}, C, sys); } catch (e) { }   // cc-v1: 응원단장 콜 · 분석 숫자 카드
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  var FB_PARTY = /신난|신나|기쁘|행복하|축제|럭키비키|폼 미쳤|레전드|이겼|승리!|이 맛에/, FB_SAD = /졌다|패배|망했|최악|멘탈 나감|끝났다/, FB_EASY = /쉽다|이긴다|여유|압살|찢었|폼 미쳤|레전드|몰아치자/, FB_TURN = /뒤집자|뒤집을|따라가자|끝났다|망했/;
  function factBad(tx, j) { try { if (!C || !j || !j.who || j.who.per === 'rival') return false; var s = C.snap || {}, g = (s.us || 0) - (s.ts || 0), fin = !!(C.over || s.done);
    if (FC_NEG.test(tx) && (s.scn || []).some(function (n) { return tx.indexOf(n) >= 0; })) return true;
    if (fin) return g < 0 ? FB_PARTY.test(tx) : g > 0 ? FB_SAD.test(tx) : false;
    return g <= -2 ? FB_EASY.test(tx) : g >= 2 ? FB_TURN.test(tx) : false; } catch (e) { return false; } }
  function redo(j) { try { if (j.ev || (j.retry || 0) >= 2 || !j.who || j.who.staff || j.subMsg) return; var pool = poolFor(j.who.per, j.sit || 'idle') || (!C.over && poolFor(j.who.per, 'idle')); if (!pool || !pool.length) return;
    var short = pool.filter(function (l) { return String(l).replace(/\{[^}]*\}/g, 'xxxx').length <= 20; }); C.q.unshift({ at: Date.now() + 250, who: j.who, tpl: rnd(short.length ? short : pool), x: j.x || {}, sit: j.sit, retry: (j.retry || 0) + 1 }); j.who.busy = 0; } catch (e) { } }
  function paceMul(s) { var m = 1, d = (s.us || 0) - (s.ts || 0), mn = s.min || 0;
    if (mn < 12 && !s.us && !s.ts) m *= 1.15; if (mn >= 80 && Math.abs(d) <= 1) m *= 0.55; if (mn >= 90) m *= 0.9; if (d >= 3) m *= 0.85;
    if (s.paused) m *= C.seen && C.seen.half && mn >= 44 && mn <= 47 ? 0.75 : 1.6;
    m *= Math.max(0.62, Math.min(1.2, Math.pow(Math.max(40, C.viewers || 1000) / 5000, -0.15)));   // ch-scale-v1: more viewers, faster chat (a small club's chat stays alive)
    var hb = C.bm ? (C.bm.heat || 0.5) : 0; m *= 1 - 0.35 * hb; m *= 1 - (C.hype || 0) * (0.6 + 0.2 * hb); var ccp = ccx(); if (ccp) m *= Y.fcConcept.pace(ccp); return Math.max(0.25, m); }
  function staffSay(who, key, x, delay) { if (untilBook(staffSay, arguments)) return; if (C.so) return; var w = C.roster.filter(function (r) { return r.staff === who; })[0], L0 = books().STAFF[who][key]; if (!w || !L0) return; var at = Date.now() + (delay || 0); C.q.push({ at: at, who: w, tpl: pickFresh(L0), x: x || {}, staff: 1 });   /* fv-mem-v1 */
    // fans answer the BJ: always after a joke or a plug, now and then after anything else
    if (who === 'bj') { var RE = books().STAFF.bjre, k = key === 'joke' || key === 'promo' ? key : null, n = k ? rint(2, 4) : chance(0.18) ? 1 : 0;
      for (var i = 0; i < n; i++) { var f = someone(); if (f) C.q.push({ at: at + rint(1100, 2200) + i * rint(500, 1200), who: f, tpl: rnd(k && chance(0.85) ? RE[k] : RE.any), x: {} }); } }
    C.q.sort(function (a, b) { return a.at - b.at; }); }
  function vBurst(sit, n, spread, delay) { if (untilBook(vBurst, arguments)) return; var t = Date.now() + (delay || 0), f = typeof syncF === 'function' ? syncF() : 1, P0 = books().VARL[sit], R = C.recent || [];
    for (var i = 0; i < n; i++) { var w = someone(); if (!w) continue; var fr = P0.filter(function (l) { return R.indexOf(l) < 0; }), tpl = rnd(fr.length ? fr : P0); R.push(tpl); if (R.length > 14) R.shift();
      C.q.push({ at: t + Math.round(((i / n) * spread + Math.random() * 700) * f), who: w, tpl: tpl, x: {}, sit: sit, gm: C.snap ? C.snap.min : null }); }
    C.q.sort(function (a, b) { return a.at - b.at; }); }
  function someone() { var r = C.roster.filter(function (x) { return !x.staff && x.per !== 'mom'; }); return r.length ? rnd(r) : null; }
  function sys(kind, tpl, x, delay) { C.q.push({ at: Date.now() + (delay || 0), sys: kind, tpl: tpl, x: x || {} }); C.q.sort(function (a, b) { return a.at - b.at; }); }
  function donate(sit, x, delay, big) { if (untilBook(donate, arguments)) return;
    if (C.so) return;
    if (!cfg().don) return; if (/^idle/.test(sit) && C.snap && C.econ) { var sp = C.snap; if (sp.paused && !(sp.min >= 45 && sp.min <= 50)) return; if ((C.donSum || 0) > C.econ.T * 0.6 * Math.min(1, (sp.min || 0) / 90)) return; }
    var pool = books().DON[sit] || books().DON.idle, who = pickChatter(chance(0.8) ? 'jjin' : rnd(['joke', 'old', 'stat', 'crowd'])); if (!who) return;
    if (FC && chance(0.5)) { var bigs = C.roster.filter(function (w) { return tierOf(w); }); if (bigs.length) who = rnd(bigs); }
    var tr = tierOf(who), amt = big || (tr && chance(0.35)) ? rnd([30000, 50000, 100000]) : rnd([1000, 1000, 2000, 3000, 5000, 5000, 10000, 10000, 20000]); amt = Math.max(1000, Math.round(amt * econScale() / 1000) * 1000);   // 🛍 bigger clubs, bigger nights
    C.q.push({ at: Date.now() + (delay || 0), don: amt, who: who, tpl: rnd(pool), x: x || {}, dsit: sit }); C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function hsc(us, ts) { var cx = C.ctx || {}, h = true; try { var dH = Y.data && Y.data(), mH = dH && dH.liveMatch && dH.liveMatch.match; h = mH ? (mH.mineHome != null ? !!mH.mineHome : mH.home === dH.club) : C.home !== false; } catch (e) { } return h ? (cx.cs || '') + ' ' + us + '-' + ts + ' ' + (cx.os || '') : (cx.os || '') + ' ' + ts + '-' + us + ' ' + (cx.cs || ''); }
  function highlight(icon, title) { C.hl.unshift({ m: C.snap ? C.snap.min : 0, icon: icon, title: title, best: '' }); if (C.hl.length > 20) C.hl.pop(); }
  function snapOf(d, m, mh) {
    var pk = null, per = String(m.period || '');
    try { if (Y.psoOf) pk = Y.psoOf(d, m); } catch (e) { }
    var inPlayPen = /^penalty[ _-]?(awarded|taken|saved|missed|scored|kick|goal)$/i.test(per);
    var pens = psoOf(m, mh), so = !!(!inPlayPen && (pk || /pen|shoot|승부|^PK$/i.test(per)) || pens ||
      (m.hInc || []).concat(m.aInc || []).some(function (i) { return i && /^[78]$/.test(i.type); }));
    var st = function (home, k) { var s = home ? m.hStats : m.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; };
    var men = (mh ? m.hMen : m.aMen) || [], them = (mh ? m.aMen : m.hMen) || [];
    var me = (d.table || []).filter(function (r) { return r.mine; })[0], live = (d.liveMatch && d.liveMatch.table || []).filter(function (r) { return r.mine; })[0];
    var rated = men.filter(function (p) { return p.rating != null && p.rating > 0; }), best = rated.slice().sort(function (a, b) { return b.rating - a.rating; })[0];
    var S = Y.mcStore ? (Y.state.mcS || Y.mcStore(d)) : null, ev = S && S.live && S.live.ev || [], lg = ev.filter(function (e) { return e.k === 'goal' && !!e.home === !!mh; }).pop();
    var gsq = lg && lg.who ? (d.squad || []).filter(function (p) { return p.name === lg.who; })[0] : null, gm = lg && lg.who ? men.filter(function (p) { return p.name === lg.who; })[0] : null;
    var rp = rated.length ? rnd(rated) : null;
    return { min: Y.mcMinute ? (Y.mcMinute(m) || 0) : 0, us: +(mh ? m.hs : m['as']) || 0, ts: +(mh ? m['as'] : m.hs) || 0,
      xg: st(mh, 'ExpectedGoals'), oxg: st(!mh, 'ExpectedGoals'), poss: st(mh, 'TotalPossession'), sh: st(mh, 'TotalShots') || 0, osh: st(!mh, 'TotalShots') || 0,
      pos: (live && live.pos) || (me && me.pos) || (d.status && d.status.position), f: (function () { try { return (Y.liveShape && Y.liveShape(d)) || ''; } catch (e) { return ''; } })(),   /* live-shape-v1: the shape on the pitch now, never d.formation (FM's most-used line-up) */ form: String((d.status || {}).form || '').slice(-5),
      off: st(mh, 'Offsides'), ooff: st(!mh, 'Offsides'), wd: st(mh, 'ShotHitWoodwork'), owd: st(!mh, 'ShotHitWoodwork'),   // fan-var-v1
      men: men, them: them, best: best, scn: (function () { var o = []; ev.forEach(function (e) { if (e.k === 'goal' && !!e.home === !!mh) { if (e.who) o.push(last(e.who)); if (e.ast) o.push(last(e.ast)); } }); men.forEach(function (p) { if (p && p.name && ((+p.goals) || (+p.assists))) o.push(last(p.name)); }); return o.filter(function (n) { return n && n.length > 1; }); })(),   /* qa522n-v1 */ g: lg && lg.who ? last(lg.who) : '', a: lg && lg.ast ? last(lg.ast) : '', gs: ((gsq && gsq.goals) || 0) + ((gm && gm.goals) || 1),
      pl: (function () { var lo = rated.filter(function (p) { return !(+p.goals) && !(+p.assists) && p.rating < 6.8 && last(p.name) !== (lg && lg.who ? last(lg.who) : ''); }); return lo.length ? last(rnd(lo).name) : ''; })(), ph: best ? last(best.name) : '',   // qa522b-v1
      p: rp ? last(rp.name) : '', pr: rp ? rp.rating : null, paused: m.overview === 'True' || m.playing === 'False', done: !!m.done, mh: !!mh,
      so: so, per: per, cup: CUP.test(String(m.comp || '') + ' ' + String(m.stage || '')),
      added: /[+]/.test(String(m.time || '')) || /second.?half|^2h$|^후반|added|stoppage|추가/i.test(per),
      pso: pens || (pk && pk.w ? (pk.w === 'W' ? 1 : -1) : 0),
      ps: pk && pk.u != null && pk.t != null ? pk.u + '-' + pk.t : '' };
  }
  function genFixPay(d) {
    try { var J = Y.loadJson('yagobi.genfixpay', null); if (!J || !J.ids || !J.fc) return; if (fcKeyOf(d) !== J.fc) return; if (!FC || FC_KEY !== J.fc) fcLoad(d); var sh = shop(); if (!FC || !sh) return;
      var L = (sh.log || []).filter(function (x) { return x && !x.fix && x.total > 0 && !/친선/.test(String(x.comp || '')); }).slice(0, 8), avg = L.length ? Math.round(L.reduce(function (t, x) { return t + x.total; }, 0) / L.length / 1000) * 1000 : 0, got = 0, nn = 0;
      FC.paid = FC.paid || {}; FC.pres = FC.pres || {};
      J.ids.forEach(function (x) { if (!x || !x.id || (FC.paid[x.id] && FC.paid[x.id] >= J.t0)) return; FC.paid[x.id] = Date.now(); FC.pres[x.id] = x.w === 'W' ? 'w' : x.w === 'L' ? 'l' : 'd'; nn++;
        if (avg > 0 && QUIET) { sh.earned += avg; sh.sea = sh.sea || {}; sh.sea[potCur()] = (sh.sea[potCur()] || 0) + avg; potAdd(sh, potCur(), avg * 0.5); got += avg; sh.log = sh.log || []; sh.log.unshift({ day: x.day, opp: x.opp, sc: x.sc, comp: '정산 보충', don: 0, settle: avg, total: avg, fix: 1 }); return; }   /* coin-bal-v1 */   /* yc-quiet-v1: the missed match goes into this season's record jar, like every match now */
        if (avg > 0) { sh.earned += avg; got += avg; sh.log = sh.log || []; sh.log.unshift({ day: x.day, opp: x.opp, sc: x.sc, comp: '정산 보충', don: 0, settle: avg, total: avg, fix: 1 }); } });
      if (sh.log && sh.log.length > 60) sh.log.length = 60; fcSave(true); try { localStorage.removeItem('yagobi.genfixpay'); } catch (e) { }
      if (nn && !QUIET) try { if (Y.onNote) Y.onNote('🪙', '빠진 경기 정산을 채웠어요', nn + '경기 · +' + Math.round(got / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name + ' (예전 커리어 기록에 막혀 정산이 안 됐던 경기예요. 최근 경기 평균으로 넣었어요)', ''); } catch (e) { }
    } catch (e) { }
  }
  Y.fcGenFixPay = genFixPay;
  // Match snapshots and incidents.
  function tick(d) {
    var c = cfg(), m = d && d.liveMatch && d.liveMatch.match;
    try { club.ttTick?.(d); } catch (e) { }   // 🎫 YagoBet: the other games' results, also after our match
    try { club.ybFloor?.(d); } catch (e) { }   // yb-nolimit-v1: a dry wallet is topped up once a game day
    try { var YX0 = Y.mods && Y.mods.ybx; if (YX0) YX0.tick(d); } catch (e) { Y.diag('ybx', e); }
    try { club.ybDoor?.(d); } catch (e) { Y.diag('ybdoor', e); }   // yb-door-v1   // yb-up-v1: 조합 · 다음 골 · 스코어 6 (mod-ybx.js)
    if (!m || !m.live) { genFixPay(d); aiPre(d); if (C && !C.over && C.prev) finish(d, m); if (C && C.waitPk && (!TIMER || LEAD)) resolvePk(d); if (C && C.qf) qfTry(d); if (C && C.over) bfAfter(d,m); return; }
    if (!c.on) return;
    requestBook(); needStyles();
    var mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, id = [m.date, m.home, m.away].join('|');

    var rpMin = parseInt(String(m.time || ''), 10) || 0, rpPaid = function () { try { if (Y.crOtherGen && Y.crOtherGen(d, id)) return false;   /* gen-mark-v1: the old career's same fixture */ if (FC && FC.paid && FC.paid[id]) return true; var s0 = shop(); return !!(s0 && s0.last && s0.last.id === id); } catch (e) { return false; } };   /* replay-v1 */
    if (!C || C.id !== id || (C.over && !m.done && !FULL.test(m.period) && (!C.so || rpMin < 80) && (rpMin > 0 || /^0+:/.test(m.time)) && ((rpPaid() && rpMin < 80) || (C.snap && rpMin < (C.snap.min || 0) - 5)))) { var rep = !m.done && rpPaid() && rpMin < 80, R = stLoad(id); if (R && R.over && !m.done && (rep || rpMin < 85)) R = null; C = newChat(d, m, mh, !!R); C.id = id; try { var aT = +(localStorage.getItem('yagobi.fcalt') || 0); if (!R && aT < 3 && cfg().ov) { localStorage.setItem('yagobi.fcalt', String(aT + 1)); sys('mod', '💡 게임 화면 위 채팅은 Alt를 누른 채로 끌면 옮겨져요', { raw: 1 }, 6000); } } catch (e) { }   /* qa522b-v1 */ try { if (FC) { if (rep) FC.rep = { id: id, at: Date.now() }; else if (FC.rep && FC.rep.id !== id) delete FC.rep; fcSave(true); } } catch (e) { }   /* replay-v2 */ if (rep) { C.rep = 1; try { var Yr = window.YG; if (Yr && Yr.onNote && !(FC && FC.repSaid === id)) { Yr.onNote('🔁', '다시 하는 경기예요', '세이브를 되돌리기 전에 이미 한 번 한 경기라, 팬 채팅 ' + CUR.name + '·구독자·업적은 처음 받은 그대로예요. 이번 경기로 더 쌓이지 않아요.', ''); if (FC) { FC.repSaid = id; fcSave(true); } } } catch (e) { } }   /* replay-v1; rep-say-v1 (jacob 12-08 '이건 무슨말이지': a cut-off line inside the live chat) → one plain line in 알림함 */ try { C.e0 = shop() ? shop().earned : 0; } catch (e) { } C.startAt = C.startAt || Date.now(); try { C.mem = memBuild(); C.memAt = Date.now() + rint(40000, 90000); } catch (e) { } try { if (!R && !C.rep) regKick(d, m, mh); } catch (e) { } try { if (!C.rep && FC && FC.part && FC.part.id === id && !(R && R.donSum >= FC.part.don)) C.donSum = FC.part.don; } catch (e) { }   /* edge-v1: gifts already paid for this match count once */ if (R) stApply(R); if (!C.econ) { try { C.econ = econCalc(d, m); } catch (e) { } } aiAsk(d, m, mh); try { club.predRefund?.(); var p0 = club.predInfo?.(); if (p0 && !p0.fr && !R && !C.rep && (C.prev ? 0 : 1) && club.predOpen?.()) sys('mod', QUIET ? '🎯 승부 예측이 열렸어요 · 10분까지 · <button type="button" class="fc-plink" data-fctab="don">매치센터 › 채팅 › 🎯 예측</button>' : '🎯 승부 예측이 열렸어요! 10분까지 · <button type="button" class="fc-plink" data-fctab="don">Y코인 탭에서 걸기</button>', { raw: 1 }, 2500); } catch (e) { } }
    if (C.restored && !TIMER && (!C.over || C.waitPk || (C.prev && C.prev.bf && C.prev.bf.wait) || (C.post && C.post.left && Date.now() - C.overAt < 60000))) ensureTimer();
    aiLoad(d); C.tickAt = Date.now(); C.lost = 0;   /* edge-v1: FM answers with a live match */
    if (TIMER && !LEAD) { C.snap = snapOf(d, m, mh); return; }   // another window runs the room right now
    var s = C.snap = snapOf(d, m, mh), P = C.prev;
    try { var ck = String(m.time || '').split(':'), gs = (+ck[0] || 0) * 60 + (+ck[1] || 0), nw = Date.now(); if (C.rt && gs > C.rt.g && !s.paused) { var r = (gs - C.rt.g) / Math.max(0.2, (nw - C.rt.at) / 1000); if (r < 400) C.gps = C.gps ? C.gps * 0.6 + r * 0.4 : r; } if (!C.rt || gs !== C.rt.g) C.rt = { g: gs, at: nw }; } catch (e) { }   // chat-sync-v1: how fast the match clock runs
    if (!P) {
      C.prev = { us: s.us, ts: s.ts, xg: s.xg || 0, oxg: s.oxg || 0, cards: cardSet(s), on: onSet(s), min: s.min, ck: m.time, ckAt: Date.now() };
      P = C.prev;
      var pr = predict(d, s); C.pred = pr; C.predP = s.men.length ? last(rnd(s.men.slice(0, 11)).name) : C.ctx.cs;
      if (s.min > 5) s.men.forEach(function (p) { if (p.rating >= 8) C.seen['hi' + p.name] = 1; if (p.rating <= 6.0) C.seen['lo' + p.name] = 1; });
      if (s.min >= 80) C.seen.late = 1; if (s.min >= 52) { C.seen.half = C.seen.half2 = 1; }
      if (!s.so && !C.so && !C.over) { bfTick(d,m,s); m2Tick(d,m,s); }
      // A late join must not queue a kick-off greeting or idleD before the first phase check.
      ensureTimer();
      if (phase() === 'live' && !s.done && !FULL.test(s.per)) {
      staffSay('mgr', 'kick', {}, 300); if (s.min <= 5) staffSay('bj', 'kick', {}, 2500);
      if (s.min <= 5) { burst('kick', {}, rint(BURST.kick[0], BURST.kick[1]), 9000); ttlSay(14000); donate('kick', {}, 4000); evGo('kick', s, d); pxGo('kick', s, d);
        try { var pl0 = fanPulse(d, null); if (pl0 >= 75) burst('appHi', {}, 3, 16000); else if (pl0 <= 30) burst('appLo', {}, 3, 16000);
          var aw0 = awardNews(d); if (aw0) { sys('mod', '🏅 ' + aw0.p + ' · ' + aw0.name + ' 수상!', {}, 500); burst('award', { p: aw0.p }, 3, 12000); }
          var fcK = null; s.men.forEach(function (p) { if (!p || !p.name || p.on != null && p.on > 0 || C.seen['cap' + p.name]) return; var ck = capKind(d, p.name); if (ck && (!fcK || (fcK.ck.k === 'kid' && ck.k !== 'kid'))) fcK = { ck: ck, name: p.name }; }); if (fcK) { C.seen['cap' + fcK.name] = 1; burst(fcK.ck.k, { p: last(fcK.name), n: fcK.ck.n }, 2, 14000); } } catch (e) { }
        C.bm = bigM(d); if (C.bm && C.bm.kind === 'final' && !(P.bf && P.bf.cup === 'final')) C.bm = null; if (C.bm) { var bl = C.bm.label; sys('mod', '🔥 오늘은 ' + bl + '! 채팅도 Y코인도 평소보다 뜨거워요', {}, 1500); C.hype = Math.min(1, (C.hype || 0) + 0.15 * C.bm.heat);
          var BL = { derby: (books().extra.derby || NEUTRAL), final: (books().extra.final || NEUTRAL), title: (books().extra.title || NEUTRAL), survival: (books().extra.survival || NEUTRAL) }, pool = BL[C.bm.kind] || (books().extra.bigMatch || NEUTRAL); if (C.bm.real && C.bm.label) pool = [bl + ' 날이다!!!!', bl + '는 그냥 경기가 아니다'].concat(pool.slice(0, 3));
          pool.forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 2500 + i * rint(500, 1000), who: w, tpl: tx, x: {}, echo: 1 }); }); C.q.sort(function (a, b) { return a.at - b.at; }); } }
      else { try { if (QUIET && club.plCan?.()) club.plKick?.(); } catch (e) { } sys('mod', books().MODL.join[0], {}, 400); burst(s.us > s.ts ? 'idleW' : s.us < s.ts ? 'idleL' : 'idleD', {}, 4, 5000); }
      return;
      }
    }
    var now = Date.now(), lead = s.us - s.ts; if (!C.over) { C.low = Math.min(C.low || 0, lead); C.high = Math.max(C.high || 0, lead); }
    // clock that stands still after 90' = the match is over (as the coach reads it)
    var ckK = m.time + '|' + s.us + '-' + s.ts + (m.replay === 'True' ? '|r' + now : ''); if (P.ck !== ckK) { P.ck = ckK; P.ckAt = now; }   // qa522b-v1: a goal or a replay holds the clock, that is not full time
    if (!C.over && !C.so && !s.so) bfTick(d,m,s);
    if (!C.over && !C.prev.bf && s.so) C.prev.bf = bfFixture(d,m,s);
    var ph = phase();
    if (ph === 'pk') pkRead(d, m, s);
    else if (ph === 'et' && !P.et) {
      P.et = 1; C.q = []; C.bigTo = 0; C.nextIdle = now;
    }
    // Keep the pk-chat-v1 stopped-clock guards. A level cup tie may briefly be marked FullTime before ET.
    var pkN = (m.hInc || []).concat(m.aInc || []).filter(function (i) { return i && (String(i.type) === '7' || String(i.type) === '8'); }).length; if (P.pkN !== pkN) { P.pkN = pkN; P.pkAt = now; }
    var cupLvl = s.us === s.ts && /컵|cup|trophy|shield|플레이오프|play-?off|결승|final|트로피|vase|챔피언스|유로파|컨퍼런스|champions|europa|conference/i.test(String(m.comp || '') + ' ' + String(m.stage || ''));   // Fable FIX-1: a level cup tie's 'FullTime' after 90' may still go to ET/pens
    var ftNow = (/full|종료|경기 끝|finished/i.test(s.per) && (!cupLvl || !!s.pso || !!C.so)) || (C.so && !!s.pso) || (s.min >= 120 && s.us !== s.ts && !C.so && now - P.ckAt > 15000);
    C.pkQuiet = !!(C.so && pkN >= 10 && now - (P.pkAt || now) > 40000);   // shoot-out over, FM's result not in yet: the room holds its breath (no lines) until it is
    var legs = P.bf && P.bf.cup && (P.bf.two || bfNum(m.aggF));
    var level = legs ? P.bf.gap === 0 : s.us === s.ts && s.cup;
    if (C.so && P.pk && P.pk.decided) C.pkQuiet = true;
    if (!C.over && (s.done || ((ftNow || FULL.test(s.per)) && (!level || C.so)) ||
      (ph === 'live' && s.min >= 90 && s.min < 100 && !level && now - P.ckAt > 12000))) end(s);
    if (C.over || C.so) {
      if (C.waitPk) resolvePk(d);
      if (C.over) bfAfter(d,m);
      P.us = s.us; P.ts = s.ts; P.min = s.min; return;
    }
    C.spW = 0; try { var hz = Y.spoilSc && Y.spoilSc(m, 1); if (hz && hz.wait) { C.spW = 1; s = Object.assign({}, s, { us: mh ? hz.hs : hz.as, ts: mh ? hz.as : hz.hs }); } } catch (e) { }   // spoil-v1: the reactions wait for FM's highlight (settling above used the real score)
    m2Tick(d,m,s);
    try { if (!C.over || !C.pulse) C.pulse = fanPulse(d, s); } catch (e) { }   /* fan-pulse-v1: after the hold, so the number never moves before the chat shows the goal */
    if (s.us > P.us) {
      for (var g = 0; g < s.us - P.us; g++) {
        C.mood = Math.min(100, C.mood + 22); C.hype = Math.min(1, C.hype + 0.6);
        var gx = { m: s.min, sc: (P.us + g + 1) + '-' + s.ts, gk: 'us', gn: P.us + g + 1 }; if (s.min >= 90 && P.us + g + 1 - s.ts === 1) C.late = 1; sys('goal', rnd(books().MODL.goal), gx, 1800); burst('goal', gx, rint(BURST.goal[0], BURST.goal[1]), 11000);
        if (chance(0.7)) donate('goal', {}, rint(3000, 8000), chance(0.15)); if (chance(0.35)) donate('goal', {}, rint(8000, 14000));
        if (chance(0.4)) sys('mod', rnd(books().MODL.slow), {}, 6000);
        if (chance(0.3)) { var gw = pickChatter('jjin'); if (gw) C.q.push({ at: Date.now() + rint(9000, 15000), subMsg: 1, gift: rnd([5, 10, 20]), who: gw, tpl: '', x: {} }); }
        staffSay('bj', 'goal', gx, 2600); try { club.shGoal?.(); } catch (e) { } if (chance(0.25)) staffSay('bj', 'joke', gx, 9000);
        highlight('⚽', '골! ' + hsc(s.us, s.ts)); evGo('goalUs', s); pxGo('goalUs', s, d);
      }
    }
    if (s.ts > P.ts) {
      C.mood = Math.max(0, C.mood - 22); C.hype = Math.min(1, C.hype + 0.35);
      var cx2 = { m: s.min, gk: 'them', gn: s.ts, sc: s.us + '-' + s.ts }; sys('conc', rnd(books().MODL.conc), cx2, 1500); evGo('goalThem', s); pxGo('goalThem', s, d); burst('conc', cx2, rint(BURST.conc[0], BURST.conc[1]), 9000); if (chance(0.3)) donate('conc', {}, 7000);
      if (chance(0.6)) staffSay('bj', 'conc', cx2, 3500);
      highlight('😣', '실점 ' + hsc(s.us, s.ts));
    }
    // fan-var-v1: the score went down = FM gave a goal and VAR took it back
    if (s.us < P.us && s.ts <= P.ts) { C.q = C.q.filter(function (j) { return j.sit !== 'goal'; }); C.mood = Math.max(0, C.mood - 15); C.hype = Math.min(1, C.hype + 0.4); sys('mod', '📺 VAR 판독 · 우리 골 취소 (' + s.us + '-' + s.ts + ')', { raw: 1 }, 400); highlight('📺', 'VAR · 골 취소'); }
    if (s.ts < P.ts && s.us <= P.us) { C.q = C.q.filter(function (j) { return j.sit !== 'conc'; }); C.mood = Math.min(100, C.mood + 18); C.hype = Math.min(1, C.hype + 0.4); sys('mod', '📺 VAR 판독 · 상대 골 취소! (' + s.us + '-' + s.ts + ')', { raw: 1 }, 400); highlight('📺', 'VAR · 상대 골 취소'); }
    if (P.off != null && s.off != null && s.off > P.off && s.min - (C.offAt == null ? -99 : C.offAt) >= 6) { C.offAt = s.min; vBurst('offU', rint(1, 3), 3000, 300); }
    if (P.ooff != null && s.ooff != null && s.ooff > P.ooff && s.min - (C.offAt == null ? -99 : C.offAt) >= 6) { C.offAt = s.min; vBurst('offT', rint(1, 3), 3000, 300); }
    if (P.wd != null && s.wd != null && s.wd > P.wd) vBurst('wood', rint(3, 5), 3500, 200);
    if (P.owd != null && s.owd != null && s.owd > P.owd) vBurst('woodT', rint(2, 4), 3500, 200);
    P.off = s.off; P.ooff = s.ooff; P.wd = s.wd; P.owd = s.owd;
    // cards and subs
    var cs = cardSet(s);
    Object.keys(cs).forEach(function (k) {
      if (P.cards[k]) return; var o = cs[k], key = (o.ours ? 'U' : 'T');
      if (o.red && o.ours) C.redU = 1;
      if (o.red) { sys('mod', rnd(o.ours ? books().MODL.redU : books().MODL.redT), { p: last(o.name) }, 600); burst('red' + key, { p: last(o.name) }, rint(5, 8), 6000); C.mood += o.ours ? -12 : 10; highlight('🟥', (o.ours ? '' : '상대 ') + last(o.name) + ' 퇴장'); }
      else burst('yel' + key, { p: last(o.name) }, rint(2, 3), 3000);
    });
    P.cards = cs;
    var on = onSet(s); Object.keys(on).forEach(function (k) { if (!P.on[k] && s.min > 1) { var ck = C.seen['cap' + k] ? null : capKind(d, k); if (ck) { C.seen['cap' + k] = 1; burst(ck.k, { p: last(k), n: ck.n }, 2, 5000); } else burst('sub', { p: last(k) }, rint(2, 3), 4000); } }); P.on = on;
    // big chances (expected goals jump without a goal)
    var dx = (s.xg || 0) - P.xg, dox = (s.oxg || 0) - P.oxg;
    if (dx >= 0.3 && s.us === P.us && !C.spW) { burst('bigU', {}, rint(3, 6), 5000); C.hype = Math.min(1, C.hype + 0.2); pxGo('big', s, d); }
    if (dox >= 0.3 && s.ts === P.ts && !C.spW) { burst('bigT', {}, rint(3, 5), 5000); C.mood = Math.max(0, C.mood - 4); }
    P.xg = s.xg || 0; P.oxg = s.oxg || 0;
    // half-time, second half, the last ten minutes
    var HV = Y.mcHalf ? Y.mcHalf(m) : (s.min >= 46 && !s.paused ? '2h' : s.min >= 45 && s.paused ? 'ht' : '1h');   // half-v1: FM's half-time, not any pause after 45'
    if (!C.seen.half && s.min >= 45 && s.min <= 55 && HV === 'ht') { try { aiHt(d, m, mh, s); } catch (eH) { } C.seen.half = 1; sys('mod', books().MODL.half[0], {}, 0); if (chance(0.6)) staffSay('bj', 'promo', {}, 17000); burst('half', {}, rint(6, 9), 14000); donate('half', {}, 6000); staffSay('bj', 'half', {}, 1500); if (!pxGo('poll', s)) poll(4000); }
    if (C.seen.half && !C.seen.half2 && HV === '2h' && !s.paused) { C.seen.half2 = 1; C.q = C.q.filter(function (j) { return j.sit !== 'half'; }); sys('mod', books().MODL.half2[0], {}, 0); burst('half2', {}, rint(3, 5), 5000); }

    try { if (!C.seen.sched && s.min >= 58 && s.min <= 72 && Y.coachNextGame) { var ngF = Y.coachNextGame(d, m); C.seen.sched = 1; if (ngF && ngF.opp && ngF.dd >= 1 && ngF.dd <= 4) burst('sched', { n: ngF.dd, p: Y.cleanName ? Y.cleanName(ngF.opp) : ngF.opp }, rint(2, 3), 6000); }
      if (!C.seen.nosub && s.min >= 70 && s.min <= 80 && !s.paused) { C.seen.nosub = 1; if (!s.men.some(function (p) { return p && (p.on > 0 || p._cameOn === true); }) && s.men.filter(function (p) { return p && p.name; }).length === 11) burst('nosub', {}, rint(2, 3), 6000); }
      if (!C.seen.rank && s.min >= 76 && s.min <= 88 && Y.flPlace && Y.mcLeagueMatch && Y.mcLeagueMatch(d, m)) { C.seen.rank = 1; var plF = Y.flPlace(d, m, mh, s.us, s.ts); if (plF && plF.pos) burst('rank', { n: plF.pos }, rint(2, 3), 6000); } } catch (eP) { }

    try { if (!C.stake && Y.mcLeagueMatch && Y.mcLeagueMatch(d, m) && s.min >= 1) { var TBo = {}, myo = null, OS = C.os || (C.os = {}), os0 = !C.osInit; C.osInit = 1;
      (d.table || []).forEach(function (r, i) { if (r && r.team) { TBo[r.team] = r.pos != null && r.pos !== '' ? +r.pos : i + 1; if (r.mine) myo = TBo[r.team]; } });
      ((d.liveMatch && d.liveMatch.scores) || []).forEach(function (x) { if (!x || x.mine || !x.home || !x.away || x.hs == null || x.hs === '') return; var k = x.home + '|' + x.away, h = +x.hs || 0, a = +x['as'] || 0, o = OS[k]; OS[k] = [h, a]; if (os0 || !o || h + a <= o[0] + o[1]) return;
        var hs = h > o[0], sc = hs ? x.home : x.away, cd = hs ? x.away : x.home, ps = TBo[sc], pc = TBo[cd], near = function (p) { return myo != null && p != null && p !== myo && (Math.abs(p - myo) <= 3 || p === 1); };
        if (!near(ps) && !near(pc)) return; if ((C.osN || 0) >= 5 || s.min - (C.osAt == null ? -99 : C.osAt) < 4) return; C.osN = (C.osN || 0) + 1; C.osAt = s.min;
        if (!pxGo('os', { home: shortName(x.home), away: shortName(x.away), h: h, a: a, time: x.time, d: d, m: m, mh: mh, us: s.us, ts: s.ts })) sys('mod', '📡 다른 경기장 · ' + shortName(x.home) + ' ' + h + '-' + a + ' ' + shortName(x.away), {}, 400);
        if (near(ps)) burst('osBad', { n: shortName(sc) }, rint(2, 3), 5000); else burst('osGood', { n: shortName(cd) }, rint(2, 3), 5000); }); } } catch (eO) { }
    pxGo('tick', s, d);
    if (!C.seen.late && s.min >= 80 && Math.abs(lead) <= 1) { C.seen.late = 1; burst('late', {}, rint(4, 6), 8000); if (chance(0.6)) staffSay('bj', 'late', {}, 3000); }
    if (s.poss != null && s.min >= 20) {
      var half = s.min > 45 ? 2 : 1;
      if (s.poss >= 62 && !C.seen['domU' + half]) { C.seen['domU' + half] = 1; burst('domU', {}, rint(2, 3), 4000); }
      if (s.poss <= 38 && !C.seen['domT' + half]) { C.seen['domT' + half] = 1; burst('domT', {}, rint(2, 3), 4000); }
    }
    // ratings: a big day and a bad day, once each per player
    s.men.forEach(function (p) {
      if (p.rating == null || !p.name || s.min < 25) return;
      if (p.rating >= 8 && !C.seen['hi' + p.name]) { C.seen['hi' + p.name] = 1; if (Date.now() - (C.rAt || 0) > 120000) { C.rAt = Date.now(); burst('hiR', { p: last(p.name), r: p.rating }, rint(1, 2), 5000); } }
      if (p.rating <= 6.0 && s.min >= 35 && !C.seen['lo' + p.name]) { C.seen['lo' + p.name] = 1; var x = { p: last(p.name), r: p.rating }; if (Date.now() - (C.rAt || 0) > 120000) { C.rAt = Date.now(); burst('loR', x, rint(2, 3), 6000); } if (C.ctx.momOf === p.name) { var mw = pickChatter('mom'); if (mw) C.q.push({ at: Date.now() + 5000, who: mw, tpl: rnd(books().L.mom.loR), x: x }); } }
    });
    // the crowd drifts back to what the score says
    var target = Math.max(5, Math.min(95, 55 + lead * 16 + ((s.xg || 0) - (s.oxg || 0)) * 6));
    C.mood += (target - C.mood) * 0.03; C.hype *= 0.985;
    P.us = s.us; P.ts = s.ts; P.min = s.min;
    ensureTimer();
  }
  function cardSet(s) { var o = {}; s.men.forEach(function (p) { if (p.yellow || p.red) o[p.name + (p.red ? '#r' : '')] = { name: p.name, red: !!p.red, ours: true }; }); s.them.forEach(function (p) { if (p.yellow || p.red) o['t:' + p.name + (p.red ? '#r' : '')] = { name: p.name, red: !!p.red, ours: false }; }); return o; }
  function onSet(s) { var o = {}; s.men.forEach(function (p) { if (p.on != null && p.on > 0 && p.name) o[p.name] = 1; }); return o; }
  function predict(d, s) { var a = rint(1, 3), b = rint(0, 2); if (b >= a && chance(0.6)) b = a - 1; return [a, Math.max(0, b)]; }
  function poll(delay) { if (untilBook(poll, arguments)) return;
    if (C.so || C.over) return;
    var pm0 = (C.snap || {}).min || 0; if (C.pollM != null && pm0 - C.pollM < 15) return; C.pollM = pm0;   // fc-polish-v1: one poll at a time
    var s = C.snap || {}, R = (s.men || []).filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; });
    var w = C.roster.filter(function (r) { return r.staff === 'mgr'; })[0], P0 = books().STAFF.mgr.poll.filter(function (t) { return R.length >= 2 || t.indexOf('MOM') < 0; });
    if (w) C.q.push({ at: Date.now() + delay, who: w, tpl: rnd(P0), x: { p: R[0] ? last(R[0].name) : '', a: R[1] ? last(R[1].name) : '' }, staff: 1 });
    for (var i = 0; i < rint(4, 7); i++) { var w = someone(); if (w) C.q.push({ at: Date.now() + delay + 1500 + i * rint(400, 1100), who: w, tpl: rnd((books().extra.poll || NEUTRAL)), x: {} }); }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function psoOf(m, mh) { try { var sc = String(m.mscore || ''), x = sc.match(/\(\s*(\d+)\s*[-:]\s*(\d+)\s*\)/) || sc.match(/(\d+)\s*[-:]\s*(\d+)\s*(?:p|pen|pens|pso|PK|승부)/i); if (!x) return 0;
    var h = +x[1], a = +x[2]; if (h === a) return 0; return (h > a) === !!mh ? 1 : -1; } catch (e) { return 0; } }
  function plSay(s, k) {
    var men = (s.men || []).filter(function (p) { return p && p.name; }), b = s.best && s.best.name ? s.best : null, who = [];
    if (b) who.push(b);
    var sc = men.filter(function (p) { return (+p.goals || 0) > 0 && (!b || p.name !== b.name); }).sort(function (x, y) { return (+y.goals || 0) - (+x.goals || 0); })[0];
    if (sc) who.push(sc);
    who.slice(0, 2).forEach(function (p, i) {
      var nick = last(p.name), w = C.roster.filter(function (r) { return r.staff === 'pl' && r.nick === nick; })[0];
      if (!w) { w = { per: 'pl', nick: nick, sub: 0, w: 0, staff: 'pl' }; C.roster.push(w); }
      var g = +p.goals || 0, a = +p.assists || 0, facts = [g ? g + '골' : '', a ? a + '도움' : '', p.rating ? '평점 ' + (+p.rating).toFixed(1) : ''].filter(Boolean).join(' · ');
      var tail = k === 'ftW' ? '응원 고마워요, 다음 경기도 가요!' : k === 'ftL' ? '응원 고마워요. 다음엔 꼭 갚을게요' : '응원 고마워요. 다음엔 이겨요';
      C.q.push({ at: Date.now() + 12000 + i * 4500, who: w, tpl: (facts ? facts + ' — ' : '') + tail, x: {}, staff: 1 });
    });
    C.q.sort(function (a2, b2) { return a2.at - b2.at; });
  }
  function RW(s) { return s.us !== s.ts ? s.us - s.ts : (s.pso || 0); }
  function resultTalk(s) {
    if (C.ftKind || (C.so && !s.pso)) return;
    var r = C.so ? s.pso : RW(s), base = r > 0 ? 'ftW' : r < 0 ? 'ftL' : 'ftD', pk = C.prev.pk;
    var etResult = C.prev.bf && C.prev.bf.cup ? C.prev.bf.gap : r;
    var k = C.so ? (r > 0 ? 'ftPkW' : 'ftPkL') : C.prev.et && etResult ? (etResult > 0 ? 'ftEtW' : 'ftEtL') : base;
    C.ftKind = k; C.overAt = Date.now(); C.waitPk = false;
    C.mood = r > 0 ? 96 : r < 0 ? 12 : 50;
    var x = { p: s.best ? last(s.best.name) : '' };
    if (C.so) {
      var sc = String(s.ps || '').split('-');
      x.ps = (sc[0] - sc[1]) * r > 0 ? s.ps : pk && pk.decided && (pk.u - pk.t) * r > 0 ? pk.u + '-' + pk.t : '';
    }
    var B = C.prev.bf;
    var dedicated = B && (B.stake || (B.cup && (C.so || B.gap)));
    if (k === base && !dedicated) {
      sys('mod', rnd(books().MODL[k]), {}, 0); burst(k, x, rint(BURST[k][0], BURST[k][1]), 16000);
      if (k === 'ftW') ttlSay(7000); donate(k, x, 5000, k === 'ftW' && chance(0.4)); if (k === 'ftW') donate(k, x, 4500);
      staffSay('bj', k, {}, 2000);
      var room = C;
      setTimeout(function () { try { if (room === C && Date.now() - C.overAt < 16000) momStart(C.snap || s); } catch (e) { } }, 9000);
      try { plSay(s, k); } catch (e) { }
    } else if (k !== base) burst(k, x, rint(7, 10), 11000);
    else sys('mod', rnd(books().MODL[base]), {}, 0);
    // Resolve existing predictions/pledges using the old result keys. Only the dedicated book may speak in a cup finish.
    evGo('end', s, base); pxGo('end', s, base);
    try { (s.men || []).forEach(function (p) { if ((p.goals || 0) >= 3 && p.name) cardAdd('hat', '🎩', last(p.name), '해트트릭 · ' + p.goals + '골'); }); if (base === 'ftW' && C.econ && C.econ.parts.some(function (p) { return p && p[2] === '결승'; })) cardAdd('fin', '🏆', C.ctx.cs + ' 우승', '결승 ' + s.us + '-' + s.ts + ' 승리'); } catch (e) { }
    C.post = { at: C.overAt + (k === base && !dedicated ? 39000 : 17000), left: rint(2, 3) };
    bfEnd(s,base,k !== base);
    if (k === base && !dedicated) m2End(s,base);
    if (dedicated && !B.closed && k === base) burst(base,x,6,10000);
    ensureTimer();
  }
  function resolvePk(d) {
    if (!C.waitPk) return;
    var s = C.snap, v = pkRecent(d) || s.pso || C.pso;
    if (!v) return;
    C.pso = s.pso = v;
    resultTalk(s);
    if (!C.settled) econSettle(s);   // also after a reload or after the final retry
    stSave(true);
  }
  function end(s) {
    if (C.over) return;
    if (C.pso && !s.pso) s.pso = C.pso;
    try { regSettle(s); } catch (e) { }
    // Drop even delayed staff/goal/donation/reply jobs, but keep kicks received with the whistle.
    C.q = C.q.filter(function (j) { return j.book && j.x.kick; });
    C.alq = []; C.gpin = null; C.over = true; C.overAt = Date.now(); C.waitPk = !!(C.so && !s.pso);
    resultTalk(s);
    var room = C;
    // Reuse the existing settlement retry. Do not bill a draw, or let an old callback settle the next fixture.
    (function settleWhenKnown(n) { setTimeout(function () { try {
      if (C !== room || C.settled) return;
      resolvePk(Y.state.data);
      if (C.waitPk) { if (n < 35) return settleWhenKnown(n + 1); return; }
      if (C.settled) return;
      if (C.pso) s.pso = C.pso;
      econSettle(s); } catch (e) { Y.diag('fanchat', e); } }, 5000); })(0);
    highlight('🏁', '경기 종료 ' + hsc(s.us, s.ts)); setTimeout(function () { fcSave(true); }, 30000);
  }
  function phaseQueue(now) {
    var ph = phase(), post = C.post, age = now - C.overAt, B = C.prev && C.prev.bf;
    if (C.prev && C.prev.m2 && C.q.length) {
      var hold = ph === 'pk' || B && (B.hot || B.closed) || C.q.some(function (j) { return j.x && j.x.priority; });
      C.q = C.q.filter(function (j) {
        if (!(j.x && j.x.m2)) return true;
        return !hold && (ph === 'ft' ? /^(boss|fanMvp)$/.test(j.sit) && age < 39000 : now - j.at < 4500);
      });
    }
    bfQueue(B,now);
    if (B && B.wait) return;
    if (ph === 'pk' && C.q.length) C.q = C.q.filter(function (j) { return j.book && /^pk/.test(j.sit) && (j.x.kick || !C.pkQuiet); });
    if (ph !== 'ft') return;
    if (age >= 60000) { C.q = []; return; }
    if (!C.ftKind && !C.waitPk) return;
    if (C.waitPk || /^ft(Pk|Et)/.test(C.ftKind) || age >= 39000) {
      C.q = C.q.filter(function (j) { return j.book && (j.x.kick || j.x.finalBF || j.sit === C.ftKind || j.sit === 'post'); });
    }
    if (post && post.left && now >= post.at && !C.q.length) {
      burst('post', {}, 1, 0); post.left--; post.at = now + rint(6100, 8800);
      stSave(true);
    }
  }
  function fcPin(k) { if (!k || k === FC_KEY) return; try { fcSave(true); } catch (e) { } FC_KEY = k; FC = Y.loadJson(k, null) || {}; FC.fans = FC.fans || {}; if (shopShared()) { var G = shopAllLoad(); if (G) FC.shop = G; } }
  function qfTry(d) {
    if (!C || C.settled || !C.qf || C.lost) { if (C) C.qf = 0; return; } if (TIMER && !LEAD) return;
    if (Date.now() - C.qf > 180000) { C.qf = 0; fcLog('quick: no result for ' + C.id); return; }
    var day = String(C.id || '').split('|')[0].slice(0, 10), g = (d && d.recent || []).filter(function (r) { return r && String(r.date || '').slice(0, 10) === day; })[0];
    if (!g || g.gf == null || g.ga == null) return;
    C.qf = 0; var s = {}; Object.keys(C.snap || {}).forEach(function (k) { s[k] = C.snap[k]; }); s.us = +g.gf || 0; s.ts = +g.ga || 0; s.pso = 0; s.min = 90; C.snap = s;
    var E = C.econ; if (!E || !E.T) { fcLog('quick: no econ'); return; }
    C.quick = 1; C.econ = { T: E.T * 0.3, parts: E.parts }; try { if (!noPay()) sys('mod', '⚡ 즉결로 끝난 경기 · ' + s.us + '-' + s.ts + ' · 즉결 정산(30%)', { raw: 1 }, 0); econSettle(s); } catch (e) { Y.diag('fanchat', e); } finally { C.econ = E; }
    fcLog('quick: settled ' + C.id + ' ' + s.us + '-' + s.ts + ' donSum ' + (C.donSum || 0)); fcSave(true); stSave(true);
  }
  function fcLog(t) { try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[fanchat] ' + t }).catch(function () { }); } catch (e) { } }
  function finish(d, m) {
    if (TIMER && !LEAD) { if (C) C.over = true; return; }
    if (C) {
      try { if (C.ctx && C.ctx.fk) fcPin(C.ctx.fk); } catch (e) { }
      if (C.snap && !C.lost && (C.snap.min >= 85 || C.so)) {
        // FM can drop live in the very same read as the final kick.
        if (m && [m.date, m.home, m.away].join('|') === C.id && m.hs != null && m['as'] != null) {
          var s = snapOf(d, m, C.snap.mh); C.snap = s;
          if (phase() === 'pk') pkRead(d, m, s);
          else if (C.prev.bf) C.prev.bf.gap = bfGap(C.prev.bf,d,m,s);
        }
        end(C.snap);
        if (!C.so && !C.prev.et) try { econSettle(C.snap); } catch (e) { }
      } else {
        C.over = true; C.q = [];
        if (C.snap && !C.lost && !C.settled && C.prev) C.qf = Date.now();
      }
    }
    fcSave(true); stSave(true);
  }
  var ST_KEY = 'yagobi.fcstate', ST_AT = 0;
  function stSave(force) {
    if (!C || !C.prev || (TIMER && !LEAD)) return; var now = Date.now(); if (!force && now - ST_AT < 2500) return; ST_AT = now;
    var R = C.roster.map(function (w) { return { per: w.per, nick: w.nick, sub: w.sub || 0, w: w.w || 1, staff: w.staff || undefined, mutedTill: w.mutedTill || undefined, ip: w.ip || undefined, cc: w.cc || undefined }; }), ix = {};
    C.roster.forEach(function (w, i) { ix[w.nick + '|' + (w.staff || '')] = i; });
    try { Y.saveJson(ST_KEY, { id: C.id, at: now, roster: R, msgs: C.msgs.slice(-60).map(function (x) { var o = { html: x.html, at: x.at, t: x.t, id: x.id }; if (x.sys) o.sys = x.sys; if (x.dq) { o.dq = x.dq; if (x.am) { o.am = x.am; o.yt = x.yt; } if (x.rg) o.rg = x.rg; } if (x.blk) o.blk = x.blk; if (x.px) o.px = x.px; if (x.re) o.re = x.re; if (x.who) { var wi = C.roster.indexOf(x.who); o.w = wi >= 0 ? wi : ix[x.who.nick + '|' + (x.who.staff || '')]; } return o; }), ccNick: C.ccNick || '',
      so: C.so || 0, pso: C.pso || 0, pkQuiet: !!C.pkQuiet, ftKind: C.ftKind, waitPk: !!C.waitPk, overAt: C.overAt, post: C.post,
      dons: C.dons, hl: C.hl, banned: C.banned, total: C.total, prev: C.prev, seen: C.seen, mood: C.mood, hype: C.hype, viewers: C.viewers, vBase: C.vBase, pred: C.pred, predP: C.predP, mid: C.mid || 0, over: !!C.over, econ: C.econ, donSum: C.donSum || 0, settled: C.settled || 0, entered: C.entered || {}, evd: C.evd || undefined, pxd: C.pxd || undefined, dqN: C.dqN || 0, dqSum: C.dqSum || 0, dqC: C.dqC || 0, dqPg: C.dqPg || undefined, dqBig: C.dqBig || 0, dqAt: C.dqAt || 0, dpSaid: C.dpSaid || 0, ctx: { momOf: C.ctx.momOf } }); } catch (e) { }
  }
  function stLoad(id) { var R = Y.loadJson(ST_KEY, null); return R && R.id === id && Date.now() - (R.at || 0) < 30 * 60000 && R.roster && R.roster.length ? R : null; }
  function stApply(R) {
    C.roster = R.roster; C.ccNick = R.ccNick || ''; C.msgs = (R.msgs || []).map(function (o) { var x = { html: o.html, at: o.at, t: o.t, id: o.id }; if (o.sys) x.sys = o.sys; if (o.dq) { x.dq = o.dq; if (o.am) { x.am = o.am; x.yt = o.yt; } if (o.rg) x.rg = o.rg; } if (o.blk) x.blk = o.blk; if (o.px) x.px = o.px; if (o.re) x.re = o.re; if (o.w != null && R.roster[o.w]) x.who = R.roster[o.w]; return x; }).filter(function (x) { return x.sys || x.who; });
    ['so', 'pso', 'pkQuiet', 'ftKind', 'waitPk', 'overAt', 'post', 'dons', 'hl', 'banned', 'total', 'prev', 'seen', 'mood', 'hype', 'viewers', 'vBase', 'pred', 'predP', 'mid', 'over', 'econ', 'donSum', 'settled', 'entered', 'evd', 'pxd', 'dqN', 'dqSum', 'dqC', 'dqPg', 'dqBig', 'dqAt', 'dpSaid'].forEach(function (k) { if (R[k] != null) C[k] = R[k]; });
    if (C.prev && C.prev.bf) C.stake = C.prev.bf.stake || null;
    if (C.prev) C.prev.ckAt = Date.now(); if (R.ctx && R.ctx.momOf) C.ctx.momOf = R.ctx.momOf; C.restored = 1;
  }
  function ensureTimer() {
    if (TIMER) return;
    var B = C && C.prev && C.prev.bf, beat = B && (B.cup || B.stake) ? 400 : 350;
    try { var src = 'setInterval(function(){postMessage(0)},' + beat + ')', wk = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); wk.onmessage = function () { try { pump(); } catch (e) { } }; TIMER = { w: wk }; }
    catch (e) { TIMER = { i: setInterval(pump, beat) }; }
  }
  function stopTimer() { if (!TIMER) return; try { if (TIMER.w) TIMER.w.terminate(); else clearInterval(TIMER.i); } catch (e) { } TIMER = null; }
  // Only one window leads the chat timer.
  var IS_OV = /[?&]overlay=1/.test(location.search), LEAD_K = 'yagobi.fclead', LEAD = false, LEAD_W = 0, BEATS = [];
  function leadOk() {
    var now = Date.now(), me = IS_OV ? 'ov' : 'main', L = Y.loadJson(LEAD_K, null), ok;
    if (!IS_OV) { BEATS.push(now); if (BEATS.length > 6) BEATS.shift(); }
    var steady = !IS_OV && BEATS.length >= 6 && BEATS.every(function (t, i) { return !i || t - BEATS[i - 1] < 1500; });
    if (!L || L.who === me || now - (L.at || 0) > 4000) ok = true; else ok = !IS_OV && steady;
    if (!ok && !IS_OV && C && !C.over && C.prev && C.snap && !C.snap.paused) { var Rs = Y.loadJson(ST_KEY, null); if (!Rs || Rs.id !== C.id || Rs.over || now - (Rs.at || 0) > 25000) { if (!C.stTk) { C.stTk = 1; try { fcLog('main takes the room: leader state ' + (Rs ? Math.round((now - (Rs.at || 0)) / 1000) + 's old' : 'missing')); } catch (e) { } } ok = true; } }   // pr122-f
    if (ok && now - LEAD_W > 900) { LEAD_W = now; try { localStorage.setItem(LEAD_K, JSON.stringify({ who: me, at: now })); } catch (e) { } }
    // taking over: give the window that ran the room a moment to save, then pick up its chat and fan club
    if (ok && !LEAD && C) C.syncAt = now + 1200;
    // handing over: save now, so the next window starts from everything said and donated here
    if (!ok && LEAD && now - LEAD_W < 2500) { try { fcSave(true); stSave(true); } catch (e) { } }   // (a window that was held back has nothing newer)
    LEAD = ok; return ok;
  }
  function leadNow() { var L = Y.loadJson(LEAD_K, null); return !L || L.who === (IS_OV ? 'ov' : 'main') || Date.now() - (L.at || 0) > 4000; }
  var FROZEN = 0;
  function pump() {
    if (!C || FROZEN) return;
    var now = Date.now(), c = cfg(), out = 0;
    if (!leadOk()) { if (!IS_OV && now - (C.flAt || 0) > 2000) { C.flAt = now; var R0 = stLoad(C.id); if (R0 && R0.mid !== C.mid && !(R0.over && !C.over)) { stApply(R0); paint(); }   /* pr122-f: never an earlier play's finished room */ } return; }
    if (C.syncAt) { if (now < C.syncAt) return; C.syncAt = 0; var R1 = stLoad(C.id); if (R1 && !(R1.over && !C.over)) { stApply(R1); C.q = []; }   /* pr122-f */ try { if (Y.state && Y.state.data) fcLoad(Y.state.data); } catch (e) { } C.nextIdle = now + 800; paint(); }
    if (!c.on) { C.q = []; return; }
    if (!C.over && Y.state && Y.state.fails >= 1) { if (Y.state.fails >= 3) C.lost = 1; return; }
    phaseQueue(now);
    var B = C.prev && C.prev.bf, hot = B && B.hot && !C.over && !C.so;
    var mx = syncF() < 1 ? 6 : 4;
    if (B && !C.over && !C.so && C.q.some(function (j) { return j.x && j.x.priority; })) {
      C.q.sort(function (a,b) {
        function order(j) { return j.at > now ? 4 : j.sys ? 0 : j.x && j.x.priority ? 1 : j.book ? 2 : 3; }
        return order(a) - order(b) || a.at - b.at;
      });
    }
    // qa522r-v1: ⚽/😣 cards never wait behind a backlog; a stale backlog is trimmed to the newest lines
    for (var qi = 0; qi < C.q.length; qi++) { var qj = C.q[qi]; if (qj.at <= now && (qj.sys === 'goal' || qj.sys === 'conc')) { C.q.splice(qi, 1); qi--; emit(qj); if (qj.sys === 'goal' && /ysk-flow-/.test(document.body.className)) { try { var sbG = document.getElementById('sbSlim'); if (sbG) { sbG.classList.add('ysk-goalnow'); setTimeout(function () { sbG.classList.remove('ysk-goalnow'); }, 6000); } } catch (e) { } } }   /* flow-v6: a goal lets the flow line move for 6 s */ }
    var due = 0; for (var qk = 0; qk < C.q.length && C.q[qk].at <= now; qk++) due++; if (due > 14) { var cut = due - 14; C.q = C.q.filter(function (j, i) { if (i < due && cut > 0 && !j.book && !j.sys && !j.don && !j.subMsg && !j.staff && !j.ev && !j.keep) { cut--; return false; } return true; }); }
    while (C.q.length && C.q[0].at <= now && out < mx) {
      if (C.q[0].book && !Y.fcLines && now - C.q[0].at < 4000) break;
      if (hot && !C.q[0].sys && now < (B.nextFan || 0)) break;
      var jq = C.q.shift(); if (jq.gm != null && C.snap && !C.over && (C.snap.min || 0) - jq.gm >= 3 && !/^(ft|half)/.test(jq.sit || '')) continue; emit(jq); if (hot && !jq.sys) B.nextFan = now + 800; out++; }   // chat-sync-v1: a reaction the match has left behind is dropped
    // quiet spells: someone always has something to say
    if (!C.over && now >= C.nextIdle && C.q.length < 3 && C.snap) {
      var s = C.snap, sit = s.min < 12 && s.us === 0 && s.ts === 0 ? 'idle0' : RW(s) > 0 ? 'idleW' : RW(s) < 0 ? 'idleL' : 'idleD';
      if (phase() === 'pk') pkIdle(now);
      else if (phase() === 'et') burst('et', {}, 1, 0);
      else if (hot) bfIdle(B,s,now);
      else if (now < (C.bigTo || 0) && C.bigSit) burst(C.bigSit, C.bigX || {}, 1, 0, true);   // big-quiet-v1: no small talk, jokes, donations or polls right after a goal / red card / woodwork
      else if (now - (C.staffAt || 0) > rint(40000, 80000)) { C.staffAt = now; var r0 = Math.random(), lastW = C.msgs.slice(-4).filter(function (m) { return m.who && !m.who.staff; }).pop();
        if (r0 < 0.4) staffSay('bj', chance(0.4) ? 'joke' : chance(0.45) ? 'promo' : 'idle', {}, 0); else if (r0 < 0.65 && lastW) staffSay('bj', 'read', { n: lastW.who.nick }, 600); else if (r0 < 0.85) { var nw = someone(); if (nw) staffSay('mgr', 'greet', { n: nw.nick }, 0); } else if (s.min > 10 && s.min < 80 && !C.seen.poll2) { C.seen.poll2 = 1; poll(0); } else staffSay('mgr', 'notice', {}, 0); }
      else if (chance(0.05) && cfg().don) donate('idle', {}, 0);
      else if (chance(0.04)) { var sw = pickChatter('jjin'); if (sw) C.q.push({ at: now, subMsg: chance(0.3) ? 1 : rint(2, 36), who: sw, tpl: '', x: {} }); }
      else if (shTitle() && chance(0.07)) { var tw = someone(); if (tw) C.q.push({ at: now, who: tw, tpl: rnd(books().SH_TL), x: {} }); }
      else if (Y.chatLive && chance(0.2) && (function () { try { var rp = Y.chatLive.talk(C); if (rp) { C.q.push(rp); return true; } } catch (e) { } return false; })()) { }   // chatlive-v1: @replies
      else burst(sit, {}, 1, 0);
      var base = c.speed === 'slow' ? [5500, 9500] : c.speed === 'fast' ? [900, 2000] : [2200, 4600];   // chat-pace-v1
      if (phase() !== 'pk') {
        var gapMs = rint(base[0],base[1]) * paceMul(s) / crowdF() * Math.max(0.5,syncF());
        C.nextIdle = now + (hot ? Math.max(800, gapMs / (B.level === 3 ? 1.95 : B.level === 2 ? 1.6 : 1)) : gapMs);
      }   // chat-sync-v1
    }
    if (C.over && !(B && B.wait && now - (B.freshAt || 0) < 60000) && !C.q.length && now - (C.overAt || (C.overAt = now)) > (C.waitPk ? 180000 : 60000)) { stopTimer(); }
    // viewers wander, jump with the excitement
    var bo = shEq('boost'), bi = bo && bo !== 'base' ? shItem('boost', bo) : null, bm = bi ? bi[3] * (C.econ && C.econ.parts && C.econ.parts[1] && C.econ.parts[1][1] >= 1.3 ? 1.2 : 1) : 1;   // 📈 bought boost (more in a big match)
    var tgt = C.vBase * bm * (1 + C.hype * 0.8 + (C.mood - 50) / 400) * (C.bm ? 1 + 0.35 * Math.min(1, C.bm.heat || 0.5) : 1);   /* ch-scale-v1: big matches draw a crowd */ C.viewers += (tgt - C.viewers) * 0.08 + (Math.random() - 0.5) * C.vBase * 0.01;
    try { var aS = achSt(); if (aS && C.viewers > (aS.view || 0)) aS.view = Math.round(C.viewers); if (now - (C.achAt || 0) > 5000) { C.achAt = now; achCheck(); if (!C.so && !C.over) { mgrTick(); memSay(); } } } catch (e) { }
    var al = alertNow(), alk = al ? al.at : 0; if (alk !== C.alShown) { C.alShown = alk; out = 1; feed(); }
    if (out) { paint(); stSave(); } else if (Math.random() < 0.1) paintHead();
  }
  var coinSeq = 0, coinSender = '';
  var coinWhyLast = '';
  function coinWhy(r) { try { if (localStorage.getItem('yagobi.infm') !== '1') return null; } catch (_) { return null; }   /* Fable C-1: lab testers only */
    if (r !== coinWhyLast) { coinWhyLast = r; try { localStorage.setItem('yagobi.infm.coin.why', r + '@' + Date.now()); } catch (_) {} } return null; }
  function coinLease(fixture) {
    try {
      if (!C || !fixture || C.id !== fixture || C.rep || noPay()) return coinWhy('chat');
      var raw = localStorage.getItem('yagobi.infm.coin.scope');
      if (!raw) return coinWhy('nolease');
      var sub = JSON.parse(raw), d = Y.state && Y.state.data;
      if (!d || d.archive || sub.mid !== fixture || sub.until < Date.now()) return coinWhy(!d ? 'nodata' : sub.mid !== fixture ? 'mid' : 'old');
      var owner = Y.careerKey ? Y.careerKey(d,'infmcoin') : String(d.career || d.careerId || d.saveId || d.club);
      return sub.scope === owner + '@' + fixture ? (coinWhy('ok'), sub) : coinWhy('scope');
    } catch (_) { return null; }
  }
  function coinEvent(fixture, make) {
    try {
      var sub = coinLease(fixture);
      if (!sub) return;
      var e = make();
      if (!e) return;
      if (e.mn == null) e.mn = C.over ? -1 : (C.snap && C.snap.min || 0);
      if (!coinSender) coinSender = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : String(performance.timeOrigin);
      var p = {scope:sub.scope,mid:fixture,at:Date.now(),key:e.key || coinSender + '/' + (++coinSeq),ev:e};
      window.dispatchEvent(new CustomEvent('yagobi:infmcoin',{detail:p}));
      localStorage.setItem('yagobi.infm.coin.event',JSON.stringify(p));
      localStorage.removeItem('yagobi.infm.coin.event');
    } catch (_) { /* Observation cannot interrupt shop settlement. */ }
  }
  function coinJoin(w, months) {
    if (!C || !w || w.staff || w.cc || C.ccNick || w.per === 'rival' || w.per === 'mom' ||
        !w.nick || !Number.isSafeInteger(months) || months < 1) return;
    coinEvent(C.id, function () {
      return { k:'join', who:w.nick, months:months, at:Date.now() };
    });
  }
  function coinDonation(who, amount, text) {
    if (!(amount > 0)) coinWhy('zero');   // coin-diag-v2 (PC 1e5: rcv 0, chat '-'): a donation reached us with no coins
    else if (!C) coinWhy('nochat');
    if (amount > 0 && C) coinEvent(C.id,function () {
      return {k:'don',who:who,line:'팬 후원',q:text,n:Math.round(amount/CUR.per)};
    });
  }
  function coinPick(kind, who, stake, amount, hit, key, minute) {
    if (C) coinEvent(C.id,function () { return {k:hit?'hit':'miss',who:who,
      line:kind+' · '+who+' · '+Math.round(stake/CUR.per)+' 코인 걸고',n:Math.round(amount/CUR.per),key:key,mn:minute}; });
  }
  window.addEventListener('yagobi:ybet',function (event) {
    if (!C || !event.detail) return;
    coinEvent(C.id,function () {
      var s = shop(), key = event.detail.id, t = s && (s.ttLog||[]).find(function (x) { return club.ttKey?.(x)===key; });
      if (!t || t.id !== C.id || !/^[wl]$/.test(t.res)) return;
      return {k:'ybet',who:'YagoBet',line:'경기 예측 정산',n:Math.round((t.res==='w'?t.win:t.free?0:t.amt)/CUR.per),
        mn:-1,hits:t.legs.filter(function (l) {return l.r==='w';}).length,of:t.legs.length,key:'slip/'+key};
    });
  });
  function emit(j) {
    var msg;
    // A normal cached load usually finishes before the first scheduled fan speaks.
    if (j.lateVoice && hasBook()) {
      var voice = j.lateVoice, candidates = poolFor(voice, j.sit) || (!C.over && poolFor(voice, 'idle'));
      if (candidates) {
        j.tpl = pickFresh(poolPlus(candidates, voice, j.sit), C.recent);
        C.recent.push(j.tpl); if (C.recent.length > 14) C.recent.shift();
      }
      delete j.lateVoice;
    }
    if (j.pga) { if (!C || !C.dqPg || C.dqPg.done || !cfg().don || !dqPgAdd(j.who, j.pga)) return; }   /* dqbd-v1: a fan joins the 골 공약 (counted when the line shows) */
    if (j.don && !j.sys && noPay()) j.don = 0; // v5.20: an archive visit gets no donations (the line stays a chat line)
    if (j.book) { msg = phaseLine(j); if (!msg) return; }
    else if (j.sys) { msg = { sys: j.sys, html: j.x && j.x.raw ? j.tpl : fill(j.tpl, j.x) }; if (j.x && j.x.px) msg.px = j.x.px; }   // fcp-v1: a 6.0.9 row keeps its state   // raw = our own markup (coins, a button), nothing from outside
    else if (j.don && QUIET) { if (!dqOk(j)) { if (j.chain || j.ev) return; j.don = 0; return emit(j); } return dqEmit(j); }
    else if (j.don || j.subMsg) {   // jacob: donations and subscriptions are not chat lines: a stream-style alert pops up instead
      var al = j.don ? { who: j.who, don: j.don, html: fill(j.tpl, j.x) } : { who: j.who, sub: j.subMsg, gift: j.gift || 0 };
      if (j.don && !j.demo) { var rm = donRoom(); if (rm < 1000) { j.don = 0; if (!j.subMsg) { j.tpl = j.tpl || 'ㅋㅋ'; return emit(j); } } else { j.don = Math.min(j.don, Math.floor(rm / 1000) * 1000); al.don = j.don; } }
      if (j.don) { var shp = shop(); if (shp) shp.earned += j.don; C.donSum = (C.donSum || 0) + j.don; try { FC.part = { id: C.id, don: C.donSum, at: Date.now() }; } catch (e) { } }   /* edge-v1 */ var fd = fanOf(j.who); if (fd && j.don) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; C.top = topDonor(); fcSave(true); } if (fd && j.subMsg) {
        var previous = fd.sub || 0;
        fd.sub = Math.max(previous, j.subMsg); fcSave(true);
        // A gift of subscriptions is not a membership for its sender.
        if (!j.demo && !j.gift && !j.don && (j.subMsg > previous || (j.subMsg === previous && newBadges.has(j.who)))) {
          newBadges.delete(j.who);
          coinJoin(j.who, j.subMsg);
        }
      }
      if (j.don) { C.dons.unshift({ who: j.who.nick, amt: j.don, html: al.html, m: C.snap ? C.snap.min : 0 }); if (C.dons.length > 40) C.dons.pop(); }
      if (j.don && !j.demo) coinDonation(j.who.nick,j.don,al.html);
      al.at = Date.now(); C.alq = C.alq || []; C.alq.push(al); feed();
      try { if (j.don) { var yt0 = yTier(j.don); achAdd('gift', 1); if (yt0 >= 3) achAdd('gold', 1); if (yt0 === 5) { achAdd('leg', 1); if (!j.chain) cardAdd('leg', '👑', j.who.nick, wonT(j.don) + ' 레전더리 후원', al.html); } } else achAdd('sub', 1); } catch (e) { }
      if (j.don) { try { yReact(j); } catch (e) { } }
      if (j.don && (j.don >= 10000 || chance(0.55))) staffSay('bj', 'thank', { n: j.who.nick, amt: wonT(j.don) }, 1500 + C.alq.length * AL_MS); else if (j.gift) staffSay('bj', 'gift', { n: j.who.nick }, 1500 + C.alq.length * AL_MS);
      return;
    }
    else {
      if (j.who.mutedTill && j.who.mutedTill > Date.now()) return;
      if (!j.staff && !j.ev) { var pm = C.msgs.slice(j.echo ? -2 : -3); for (var pi = 0; pi < pm.length; pi++) if (pm[pi].who === j.who) return; }   // never the same nick twice in a few lines

      // last 8 minutes is dropped (short agreements like 22, ㅇㅈ are fine).
      if (!j.staff) { var tx0 = fill(j.tpl, j.x).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(), SN = C.said || (C.said = {}), nw0 = Date.now(); if (j.ev ? tx0.length + String(j.who.nick || '').length * 0.85 + (j.re ? String(j.re).length * 0.7 + 2 : 0) > 40 : !j.mem && (tx0.length > 22 || tx0.length + String(j.who.nick || '').length * 0.85 > 31)) return j.ev ? undefined : redo(j); if (j.mem && tx0.length > 30) return; if (!j.ev && factBad(tx0, j)) return redo(j);   /* chatcalm-v1 (jacob): fan lines fit one line, only BJ/매니저 run long (2 lines) */ if (tx0.length > 4 && !j.ev) { if (SN[tx0] && nw0 - SN[tx0] < 480000) return redo(j); SN[tx0] = nw0; } }
      j.who.busy = Date.now();
      if (!j.staff) club.shEntry?.(j.who);
      msg = { who: j.who, re: j.re || undefined, html: j.staff ? fill(j.tpl, j.x) : j.mem ? fill(j.tpl, j.x) + '<i class="fc-mem">기억</i>' : typed(fill(j.tpl, j.x), j.who) };
      var EM = shEmotes(); if (EM.length && !j.staff && j.who.per !== 'rival' && chance(C.hype > 0.5 ? 0.3 : 0.1)) { var RE = C.emoR || (C.emoR = []), ef = EM.filter(function (e) { return RE.indexOf(e) < 0; }); if (ef.length) { var e1 = rnd(ef); RE.push(e1); if (RE.length > Math.min(4, EM.length - 1)) RE.shift(); C.emoAt = C.total; msg.html += shEmoHtml(e1); } }   // 🛍 the club emotes the manager bought
      // someone agrees: 2222, ㄹㅇ, ㅇㅈ
      if (chance(0.1) && !j.echo && !j.staff) { var e2 = pickChatter('crowd'); if (e2 && e2 !== j.who) C.q.push({ at: Date.now() + rint(700, 2200), who: e2, tpl: rnd((books().extra.echo || NEUTRAL)), x: {}, echo: 1 }); }
      // a troll may be muted by the manager a moment later, and the crowd enjoys it
      if (j.who.per === 'troll' && chance(0.22)) { var w = j.who; setTimeout(function () { if (!C) return; w.mutedTill = Date.now() + 30000; C.banned++; staffSay('mgr', 'ban', { n: w.nick }, 0); var f = pickChatter('jjin'); if (f && chance(0.7)) C.q.push({ at: Date.now() + 1200, who: f, tpl: rnd((books().extra.ban || NEUTRAL)), x: {} }); paint(); }, rint(1200, 2600)); }
      // the family stands up for their boy
      if (j.who.per === 'troll' && C.ctx.momOf && j.x && j.x.p === last(C.ctx.momOf)) { var mw = pickChatter('mom'); if (mw) C.q.push({ at: Date.now() + 2500, who: mw, tpl: rnd(books().L.mom.loR), x: j.x }); }
    }
    var fo = msg.who && fanOf(msg.who);
    if (fo && !j.demo && newBadges.delete(msg.who)) coinJoin(msg.who, msg.who.sub);
    if (fo) { fo.xp += 1; fcSave(); }
    msg.t = C.snap ? C.snap.min : 0; msg.at = Date.now(); msg.id = C.mid = (C.mid || 0) + 1; C.msgs.push(msg); if (msg.who && !j.book && !j.staff && Y.chatLive) try { Y.chatLive.heard(msg, C); } catch (e) { }   /* chatlive-v1 */ if (msg.sys === 'goal' || msg.sys === 'conc') C.gpin = msg;   /* qa522r-v1 */ feed(); C.total++; if (!j.staff) achAdd('chat', 1); if (C.msgs.length > 120) C.msgs.splice(0, C.msgs.length - 120);
    if (C.hl[0] && !C.hl[0].best && msg.who && msg.who.per === 'jjin' && msg.html) C.hl[0].best = msg.html;
  }
  var FEED_AT = 0;
  var AL_MS = 7000;
  var YT = [[2000, 2500], [5000, 4000], [15000, 6000], [40000, 8000], [1e15, 11000]];
  function yTier(don) { var n = (don || 0) / econScale(); for (var i = 0; i < YT.length; i++) if (n <= YT[i][0]) return i + 1; return 5; }
  function yReact(j) {
    var t = yTier(j.don), n = j.who.nick, cnt = [rint(0, 1), rint(1, 2), rint(2, 4), rint(4, 6), rint(7, 10)][t - 1], span = [3000, 4000, 6000, 8000, 10000][t - 1], pool = books().YR['t' + t];
    for (var k = 0; k < cnt; k++) { var w = pickChatter(chance(0.7) ? 'crowd' : 'jjin'); if (w && w !== j.who) C.q.push({ at: Date.now() + 600 + Math.round(span * k / Math.max(1, cnt)) + rint(0, 400), who: w, tpl: rnd(pool).replace(/\{n\}/g, esc(n)), x: {}, echo: 1 }); }
    if (t >= 4) { C.mood = Math.min(100, C.mood + (t === 5 ? 10 : 5)); C.hype = Math.min(1, C.hype + (t === 5 ? 0.5 : 0.3)); C.viewers *= t === 5 ? 1.15 : 1.06; }
    // others join in (not from a gift that was itself a follow-up)
    if (!j.chain && t >= 4) { var nj = t === 5 ? rint(1, 3) : chance(0.5) ? 1 : 0; for (var q = 0; q < nj; q++) { var fw = pickChatter('jjin'); if (fw && fw !== j.who) C.q.push({ at: Date.now() + 2500 + q * rint(1800, 3200), don: Math.max(1000, Math.round(rnd([1000, 2000, 3000, 5000]) * econScale() / 1000) * 1000), who: fw, tpl: rnd((books().extra.joinGift || NEUTRAL)).replace(/\{n\}/g, esc(n)), x: {}, chain: 1 }); } }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function alMs(a) { return a && a.ach ? 7000 : a && a.don ? YT[yTier(a.don) - 1][1] : AL_MS; }
  function alSound(a) { if (a && a.don && yTier(a.don) === 1) return; club.shSound?.(shEq('alert')); }
  function alertNow() {
    if (!C || !C.alq || !C.alq.length) return null; var now = Date.now(), a = C.alq[0];
    if (!a.shown) { a.shown = now; alSound(a); } if (now - a.shown > alMs(a)) { C.alq.shift(); if (C.alq[0]) { C.alq[0].shown = now; alSound(C.alq[0]); } return C.alq[0] || null; }
    return a;
  }
  function alertHtml(a) {
    if (!a) return '';
    if (a.ach) { var aa = a.ach; return '<div class="fc-al ach ac' + aa.t + '" style="--ald:7000ms;animation-delay:-' + Math.max(0, Date.now() - (a.shown || Date.now())) + 'ms"><u class="ysh"></u><i class="ach-md">' + aa.icon + '</i><div><small>' + (aa.lab ? esc(aa.lab) : aa.hid ? '🔒 숨겨진 업적 발견' : '🏅 업적 달성 · ' + ACH_T[aa.t][0]) + '</small><b>' + esc(aa.name) + (aa.multi ? ' 달성!' : aa.hid || aa.lab ? '' : ' ' + ACH_T[aa.t][1]) + '</b><em>+' + won(aa.pay) + '</em><span>' + esc(aa.txt) + '</span></div></div>'; }
    var dl = ' style="animation-delay:-' + Math.max(0, Date.now() - (a.shown || Date.now())) + 'ms"';
    if (a.don) { var t = yTier(a.don), ms = YT[t - 1][1], dl2 = ' style="--ald:' + ms + 'ms;animation-delay:-' + Math.max(0, Date.now() - (a.shown || Date.now())) + 'ms"';
      var rain = t >= 3 ? '<u class="yrn">' + [8, 22, 40, 63, 80, 92, 52, 30].slice(0, t === 3 ? 6 : 8).map(function (x, k) { return '<i class="ycn" style="left:' + x + '%;animation-delay:' + (k * 0.23).toFixed(2) + 's"></i>'; }).join('') + '</u>' : '';
      var lab = ['', '', '', '★ 골드 ' + CUR.name + ' ★', 'LEGENDARY'][t - 1];
      if (t === 1) return '<div class="fc-al don yt1"' + dl2 + '><i class="ycn"></i><b>' + esc(a.who.nick) + '</b><em>' + won(a.don) + '</em></div>';
      return '<div class="fc-al don yt' + t + '"' + dl2 + '>' + (t >= 4 ? '<u class="ysh"></u>' : '') + (t === 5 ? '<u class="yry"></u><u class="ycr">👑</u>' : '') + rain + '<i class="ycn ybig"></i><div>' + (lab ? '<small>' + lab + '</small>' : '') + '<b>' + esc(a.who.nick) + '</b><em>' + won(a.don) + '</em><span>' + a.html + '</span></div></div>'; }
    return '<div class="fc-al sub"' + dl + '><i>' + (a.gift ? '🎉' : '⭐') + '</i><div><b>' + esc(a.who.nick) + '</b><em>' + (a.gift ? '구독권 ' + a.gift + '개 선물!' : a.sub === 1 ? '구독 시작!' : a.sub + '개월째 구독!') + '</em><span>' + (a.gift ? '채팅창에 구독권을 뿌렸어요' : a.sub === 1 ? '새 구독자 환영해요' : '오래 함께해 줘서 고마워요') + '</span></div></div>';
  }
  function feed() {
    if (!C || !cfg().ov || !LEAD) return;   // only the window running the room writes it (a waiting window holds old lines)
    var now = Date.now(); if (now - FEED_AT < 600) { if (!feed.t) feed.t = setTimeout(function () { feed.t = null; feed(); }, 650); return; } FEED_AT = now;
    var ml = moodLabel(C.mood);
    try { Y.saveJson('yagobi.fcfeed', { id: C.id, at: now, viewers: Math.round(C.viewers).toLocaleString('ko-KR'), mood: ml[0] + ' ' + ml[1], hot: C.hotTo || 0, al: (function () { var a = alertNow(); return a ? { html: alertHtml(a), until: a.shown + alMs(a) } : null; })(), px: pxPinHtml(1), rows: C.msgs.filter(function (x) { return !(x.px && x.px.pin); }).slice(-30).map(function (x) { var h = msgHtml(x, 1).replace(/ data-mctip="[^"]*"/g, ''); return { at: x.at || now, html: now - (x.at || 0) > 600 ? h.replace('class="fc-m', 'class="fc-m fcs') : h }; }) }); } catch (e) { }
  }
  setInterval(function () { if (C && !C.over) feed(); }, 8000);
  function typed(h, who) {
    if (!h || h.indexOf('fc-ch') >= 0) return h;
    try { if (Y.chatLive) { var hh = Y.chatLive.hab(h, who, C ? C.mood : 50); if (hh != null) return hh; } } catch (e) { }   // chatlive-v1: a nick types one way
    var r = Math.random(), plain = !/[ㅋㅠ?!]$/.test(h);
    if (plain && r < 0.14) h += ' ' + rnd(['ㅋㅋ', 'ㅋㅋㅋ', 'ㅋㅋㅋㅋㅋ', 'ㅎㅎ']);
    else if (plain && r < 0.2) h += rnd(['!!', '!!!', ' ㅠ', ' ㅠㅠ']);
    else if (r < 0.26 && h.replace(/<[^>]*>/g, '').length > 4 && !/\?$/.test(h) && !(who && /^(rival|troll)$/.test(who.per))) { var md = C ? C.mood : 50; h += ' ' + rnd(md >= 62 ? ['🔥', '⚽', '👏', '😆'] : md < 42 ? ['😭', '🙏', '😩'] : ['👀', '😬']); }
    else if (r < 0.29 && /[가-힣]$/.test(h) && (h.slice(-1).charCodeAt(0) - 0xAC00) % 28 === 0) { var lc = h.slice(-1), vow = (lc.charCodeAt(0) - 0xAC00) % 588 / 28 | 0, V = '아애야얘어에여예오와왜외요우워웨위유으의이'.charAt(vow) || '아'; h += V + V; }
    return h;
  }
  function nickHtml(w) {
    var col = 'hsl(' + hue(w.nick) + ' 72% 66%)';
    if (w.staff) return '<i class="fc-bd ' + w.staff + '">' + (w.staff === 'pl' ? '⚽ 선수' : w.staff === 'bj' ? 'BJ' : w.staff === 'me' ? (shTitle() ? shTitle().icon + ' ' + esc(shTitle().name) : '감독') : '매니저') + '</i><b class="fc-n st-' + w.staff + '">' + esc(w.nick) + '</b>';
    var tr = tierOf(w), f = FC && FC.fans[w.nick], lv = f ? lvOf(f) : 0;
    var badge = (tr ? '<i class="fc-tier ' + tr[2] + '">' + tr[0] + '</i>' : '') + (w.sub ? '<i class="fc-bd sb">' + (w.sub >= 36 ? '💎' : '⭐') + '</i>' : '') + (w.sub ? '<i class="fc-mo' + (w.sub >= 12 ? ' y1' : '') + '">' + w.sub + '개월</i>' : '')   /* chat-b-v1: the month badge of the overlay chat (hidden elsewhere) */ + (lv >= 5 ? '<i class="fc-lv l' + (lv >= 40 ? 4 : lv >= 20 ? 3 : lv >= 10 ? 2 : 1) + '">' + lv + '</i>' : '');
    var tip = f && (tr || w.sub || lv >= 5) && Y.scTip ? ' data-mctip="' + Y.scTip((tr ? tr[0] + ' ' : '') + w.nick, [tr ? tr[1] : null, 'Lv.' + lv, f.don ? '보낸 ' + CUR.name + ' ' + wonT(f.don) : null, w.sub ? '구독 ' + w.sub + '개월' : null, '함께한 경기 ' + f.n, f.since ? '처음 온 날 ' + f.since : null, f.fav ? '최애 ' + f.fav : null].filter(Boolean).join(' · ')) + '"' : '';
    return badge + '<b class="fc-n' + (tr ? ' t-' + tr[2] : '') + '" style="--nc:' + col + '"' + tip + '>' + esc(w.nick) + '</b>';
  }
  function msgHtml(x, ov) {
    if (x.sys && x.px && x.px.pin) return '<div class="fc-m pxh" style="display:none"></div>';   // pin-v1: shown in the slot on top, not as a line
    if (x.sys && x.px) { try { if (Y.fcPlus) return Y.fcPlus.row(x, ov); } catch (e) { } return '<div class="fc-m sys px pxc-' + (x.px.c === 'hit' ? 'hit' : 'news') + '"><span class="fc-t">' + x.html + '</span></div>'; }   // fcp-v1 (mod-fcplus.js)
    if (x.sys) return '<div class="fc-m sys ' + x.sys + '"><span class="fc-t">' + x.html + '</span></div>';
    if (x.don) return '<div class="fc-m don' + (x.don >= 30000 ? ' big' : '') + '"><div class="fc-dh">🎁 ' + nickHtml(x.who) + ' <em>' + won(x.don) + '</em></div><span class="fc-t">' + x.html + '</span></div>';
    if (x.dq && x.blk) return '<div class="fc-m don dqb' + (x.yt ? ' dqr' + x.yt : '') + (x.sh && Date.now() - (x.at || 0) < 4000 ? ' dqsh' : '') + '"><div class="fc-dh">' + (x.yt === 5 ? '👑 ' : '🪙 ') + nickHtml(x.who) + ' <em>' + (x.am ? '🪙 ' + wonN(x.am) + ' · ' : '큰 후원 · ') + (x.t || 0) + '\'</em></div><span class="fc-t">' + x.html + '</span><span class="fc-dk">' + (x.yt === 5 ? '레전드 후원 · ' : '') + '오늘 ' + x.blk[0] + '번째 큰 후원' + (x.blk[1] > 1 ? ' · 이번 시즌 ' + x.blk[1] + '번째' : '') + '</span></div>';   // dqb-v1 (jacob 12-11 card C '채팅 속 큰 블록'): the old 후원 block look, which every 중계 세트 already dresses
    if (x.dq) return '<div class="fc-m dq' + (x.dq >= 3 ? ' big' : '') + (x.am ? ' dqr' + (x.yt || x.dq) : '') + '"><span class="fc-dc' + (x.am ? ' dqt' + (x.yt || x.dq) : '') + '">' + (x.am ? '🪙 ' + wonN(x.am) : '🪙🪙🪙'.slice(0, x.dq * 2)) + '</span>' + (x.rg ? '<span class="dq-rg">단골 ' + x.rg + '회</span>' : '') + nickHtml(x.who) + ' <span class="fc-t">' + x.html + '</span></div>';
    if (x.sub) return '<div class="fc-m subm">⭐ ' + nickHtml(x.who) + ' <span class="fc-t">님이 ' + x.sub + '개월째 구독 중!</span></div>';
    var mh0 = '<div class="fc-m' + (x.who.staff === 'bj' || x.who.staff === 'mgr' ? ' st-' + x.who.staff : '') + (x.who.mutedTill && x.who.mutedTill > Date.now() ? ' muted' : '') + (x.re ? ' re' : '') + '">' + (x.re ? '<i class="fc-re">↳@' + esc(x.re) + '</i>' : '') + nickHtml(x.who) + ' <span class="fc-t">' + x.html + '</span></div>', cc = ccx();
    return cc ? Y.fcConcept.deco(cc, x, mh0) : mh0;
  }
  function moodLabel(v) { return v >= 80 ? ['🔥', '열광'] : v >= 62 ? ['😆', '신남'] : v >= 42 ? ['😬', '긴장'] : v >= 22 ? ['😩', '한숨'] : ['🤬', '폭발 직전']; }
  // Chat panel.
  function bodyHtml() {
    if (C.tab === 'don' && QUIET) { var YX2 = Y.mods && Y.mods.ybx, xm = ''; try { xm = YX2 ? YX2.matchHtml() : ''; } catch (e) { } return '<div class="fc-don dpw">' + (club.predHtml?.() || '') + xm + (club.ttHtml?.() || '') + (club.plHtml?.() || '') + (club.ybRecHtml?.() || '') + (YX2 && YX2.recHtml ? YX2.recHtml() : '') + dqList() + '</div>'; }
    if (C.tab === 'don') {
      var tot = C.dons.reduce(function (t, x) { return t + x.amt; }, 0), top = {}; C.dons.forEach(function (x) { top[x.who] = (top[x.who] || 0) + x.amt; });
      var rank = Object.keys(top).sort(function (a, b) { return top[b] - top[a]; }).slice(0, 3);
      var all = FC ? Object.keys(FC.fans).filter(function (k) { return FC.fans[k].don > 0; }).sort(function (a, b) { return FC.fans[b].don - FC.fans[a].don; }).slice(0, 5) : [];
      var board = all.length ? '<div class="fc-club"><h5>🏆 우리 팬클럽 ' + CUR.name + ' 순위</h5>' + all.map(function (k, i) { var f = FC.fans[k], tr = tierOf({ nick: k }); return '<div class="fc-cl"><i>' + (i + 1) + '</i><span>' + (tr ? tr[0] + ' ' : '') + '<b>' + esc(k) + '</b> <small>Lv.' + lvOf(f) + ' · ' + f.n + '경기' + (f.fav ? ' · 최애 ' + esc(f.fav) : '') + (f.pn ? ' · 예측 ' + (f.ph || 0) + '/' + f.pn : '') + '</small></span><u>' + won(f.don) + '</u></div>'; }).join('') + '</div>' : '';
      return '<div class="fc-don">' + (club.predHtml?.() || '') + board + '<div class="fc-dsum"><span>오늘 받은 ' + CUR.name + '</span><b>' + won(tot) + '</b><small>' + C.dons.length + '건</small></div>'
        + (rank.length ? '<div class="fc-drank">' + rank.map(function (n, i) { return '<span><i>' + ['🥇', '🥈', '🥉'][i] + '</i>' + esc(n) + ' <b>' + won(top[n]) + '</b></span>'; }).join('') + '</div>' : '')
        + (C.dons.length ? C.dons.map(function (x) { return '<div class="fc-dl"><em>' + x.m + '\'</em><b>' + esc(x.who) + '</b><u>' + won(x.amt) + '</u><span>' + x.html + '</span></div>'; }).join('') : '<p class="fc-empty">아직 ' + CUR.name + '이 안 들어왔어요. 골이 터지면 쏟아져요</p>') + '</div>';
    }
    if (C.tab === 'hl') {
      return '<div class="fc-hl">' + cardsStrip() + (C.hl.length ? C.hl.map(function (h) { return '<div class="fc-hi"><em>' + h.m + '\'</em><i>' + h.icon + '</i><div><b>' + esc(h.title) + '</b>' + (h.best ? '<span>' + h.best + '</span>' : '') + '</div></div>'; }).join('') : '<p class="fc-empty">골 · 퇴장 같은 장면이 나오면 채팅 반응과 함께 여기 모여요.</p>') + '</div>';
    }
    // jacob ("채팅 올라가는 것도 이상해"): oldest first inside a bottom-pinned box; paint() only appends the new lines
    // and slides the stack up, so nothing already on screen is redrawn, moved or animated again.
    return '<div class="fc-alw">' + alertHtml(alertNow()) + gpinHtml() + '</div><div class="fc-list"><div class="fc-rows">' + C.msgs.slice(-60).map(rowHtml).join('') + '</div></div>';
  }
  function gpinHtml() { var g = C && C.gpin; return g && Date.now() - g.at < 75000 ? msgHtml(g).replace('class="fc-m', 'class="fc-m fc-gpin') : ''; }
  function pxPinHtml(ov) { if (C && (C.so || C.over)) return ''; var ng = ''; try { ng = (Y.mods.ybx && Y.mods.ybx.pin && Y.mods.ybx.pin(ov)) || ''; } catch (e) { }
    var px = ''; try { var x = Y.fcPlus && Y.fcPlus.pinNow(C); px = x ? Y.fcPlus.row(x, ov).replace('class="fc-m', 'class="fc-m pxpin') : ''; } catch (e) { px = ''; }   // pin-v1
    var rd = ''; try { var R0 = C && C.dqRead, n0 = Date.now(); if (R0 && n0 >= R0.at && n0 < R0.until) rd = '<div class="fc-m sys pxpin dqread' + (ov ? ' px pxone' : '') + '"><span class="fc-t">' + R0.html + '</span></div>'; } catch (e) { }   /* dqb2-v1: 비서 reads a big one ~12 s; an open ⚡ window keeps the slot */
    var bd = ''; try { bd = dqBoardHtml(ov); } catch (e) { }   /* dqbd-v1: 오늘 후원 합계 + 골 공약 게이지 (main: always under the pins; over the game: only when the slot is free) */
    return ov ? (ng ? px || ng : rd || px || bd) : ng + px + rd + bd; }
  function pxPinPaint() { if (!C) return; [].forEach.call(document.querySelectorAll('[data-fc] .fc-body > .fc-alw'), function (alw) { if (!alw.parentNode.querySelector('.fc-pxpin')) { var pw = document.createElement('div'); pw.className = 'fc-pxpin'; alw.parentNode.insertBefore(pw, alw.nextSibling); } }); var h = pxPinHtml(); [].forEach.call(document.querySelectorAll('[data-fc] .fc-pxpin'), function (el) { if (el.__h !== h) { el.__h = h; el.innerHTML = h; } }); }
  function rowHtml(x) { return msgHtml(x).replace('class="fc-m', 'data-mid="' + (x.id || 0) + '" class="fc-m fcs'); }
  function headHtml() {
    var ml = moodLabel(C.mood), v = Math.max(1, Math.round(C.viewers));
    return '<span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b><span class="fc-vw" data-mctip="' + (Y.scTip ? Y.scTip('👁 시청자', '골이나 큰 장면이 나오면 몰려와요') : '') + '">👁 ' + v.toLocaleString('ko-KR') + '</span>' + (C.pulse ? '<span class="fc-vw fc-pl' + (C.pulse >= 70 ? ' hi' : C.pulse <= 35 ? ' lo' : '') + '" title="감독 지지율 · 최근 5경기 결과와 지금 점수로 계산해요">🤝 ' + C.pulse + '%</span>' : '') + (FC && FC.ch ? '<span class="fc-vw fc-sbc" title="채널 구독자 · 이기면 늘고, 자이언트 킬링·더비·우승이면 크게 늘어요">🔔 ' + chFmt(FC.ch.subs) + '</span>' : '') + (function () { var bo = shEq('boost'), bi = bo && bo !== 'base' ? shItem('boost', bo) : null; return bi ? '<span class="fc-bo" title="' + esc(bi[1]) + '">' + esc(bi[1].split(' ')[0]) + '</span>' : ''; })()
      + '<span class="fc-md" data-mctip="' + (Y.scTip ? Y.scTip(ml[0] + ' 팬 분위기 ' + Math.round(C.mood), '스코어 · 경기 흐름 · 큰 장면에 따라 움직여요') : '') + '"><i style="width:' + Math.round(C.mood) + '%"></i><em>' + ml[0] + ' ' + ml[1] + '</em></span>';
  }
  function panel(d) { needStyles();
    var c = cfg();
    if (!c.on) return '<div class="card fc off"><div class="fc-hd"><b class="fc-ttl">💬 매치데이 채팅</b><button type="button" class="ghost fc-onb" data-fcset="on" data-fcval="1">켜기</button></div></div>';
    var m = d && d.liveMatch && d.liveMatch.match; if (!m || !m.live) return '';
    if (!C) { try { tick(d); } catch (e) { Y.diag('fanchat', e); } }
    if (!C) return '';
    var tabs = [['chat', '채팅'], ['don', QUIET ? '🎯 예측' : CUR.name], ['hl', '명장면']];
    return '<div class="card fc" data-fc="1"><div class="fc-hd">' + headHtml() + '<button type="button" class="fc-gear" data-fcgear="1" aria-label="채팅 설정">⚙</button></div>'
      + '<div class="fc-tabs">' + tabs.map(function (t) { return '<button type="button" data-fctab="' + t[0] + '" class="' + (C.tab === t[0] ? 'on' : '') + '">' + t[1] + (t[0] === 'don' && C.dons.length && !QUIET ? ' <small>' + C.dons.length + '</small>' : '') + '</button>'; }).join('') + '<button type="button" class="fc-shopb" data-fcshop="1" title="팬들이 보낸 ' + CUR.name + '(가상 화폐)으로 이 경기 화면 꾸미기">🛍 꾸미기 <b>' + won(shWallet()) + '</b></button></div>'
      + setHtml() + '<div class="fc-body">' + (function () { var lb = C.tab === 'chat' && document.querySelector('[data-fc] .fc-body .fc-rows') ? document.querySelector('[data-fc] .fc-body') : null; return lb ? lb.innerHTML : bodyHtml(); })() + '</div>'
      + (c.me ? '<form class="fc-in" data-fcform="1" autocomplete="off"><i class="fc-bd me">' + (shTitle() ? shTitle().icon + ' ' + esc(shTitle().name) : '감독') + '</i><input data-fcin="1" maxlength="80" placeholder="' + esc(c.nick) + '(으)로 채팅 · Enter"><button type="submit">전송</button></form>' : '')
      + '<div class="fc-ft"><span>내 팀 <b>' + esc(C.ctx.cs) + '</b>' + (shTitle() ? ' <i class="fc-ttl2" title="기록실 › 업적 › 칭호에서 단 감독 칭호">' + shTitle().icon + ' ' + esc(shTitle().name) + '</i>' : '') + '</span><span>💬 ' + C.total + '</span>' + (C.banned ? '<span>🔇 ' + C.banned + '</span>' : '') + (C.ai ? '<span class="fc-ai" data-mctip="' + (Y.scTip ? Y.scTip('🤖 AI 대사', '연결한 AI가 이번 경기용 대사를 더 써 줬어요') : '') + '">🤖 AI</span>' : '') + '</div></div>';
  }
  function setHtml() {
    if (!C.setOpen) return '';
    var c = cfg(), seg = function (k, opts) { return '<div class="fc-seg">' + opts.map(function (o) { return '<button type="button" data-fcset="' + k + '" data-fcval="' + o[0] + '" class="' + (String(c[k]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    return '<div class="fc-set"><label>채팅 컨셉</label>' + seg('concept', [['', '스트리머'], ['global', '글로벌'], ['gall', '갤러리'], ['away', '응원석'], ['tac', '분석실']]) + '<label>채팅 속도</label>' + seg('speed', [['slow', '느긋'], ['mid', '보통'], ['fast', '폭주']])
      + '<label>채팅 수위</label>' + seg('heat', [['mild', '순한맛'], ['mid', '보통'], ['hot', '매운맛']]) + '<label>상대 팬</label>' + seg('rival', [[true, '있음'], [false, '없음']])
      + '<label>' + (QUIET ? '후원' : CUR.name) + '</label>' + seg('don', [[true, '있음'], [false, '없음']]) + (QUIET ? '<label>승부 예측·YagoBet</label>' + seg('pred', [[true, '있음'], [false, '없음']]) : '') + '<label>경기 화면 위</label>' + seg('ov', [[true, '보기'], [false, '안 보기']]) + '<label>내 채팅</label>' + seg('me', [[true, '켜기'], [false, '끄기']]) + '<label>게임 화면 위 채팅</label>' + (function () { var o = Y.loadJson('yagobi.overlay', {}) || {}, a = o.top === 'any'; return '<div class="fc-seg"><button type="button" data-fctop="game" class="' + (a ? '' : 'on') + '">게임 볼 때만</button><button type="button" data-fctop="any" class="' + (a ? 'on' : '') + '">다른 창 쓸 때도</button></div>'; })() + '<label>위 화면 줄 수</label>' + seg('ovn', [[5, '5줄'], [8, '8줄'], [10, '10줄'], [14, '14줄'], [18, '18줄'], [22, '22줄'], [28, '28줄']]) + '<label>조용할 땐 접기</label>' + seg('fold', [[true, '켜기 · 3줄'], [false, '끄기']]) + '<button type="button" class="ghost fc-offb" data-fcset="on" data-fcval="0">채팅 끄기</button></div>';
  }
  function paint() {
    var boxes = document.querySelectorAll('[data-fc]'); if (!boxes.length || !C) return;
    [].forEach.call(boxes, function (b) {
      var body = b.querySelector('.fc-body'); if (body && !paintChat(body)) body.innerHTML = bodyHtml();
      var h = b.querySelector('.fc-hd'); if (h) { var g = h.querySelector('.fc-gear'); h.innerHTML = headHtml(); if (g) h.appendChild(g); }
      var ft = b.querySelector('.fc-ft span:nth-child(2)'); if (ft) ft.textContent = '💬 ' + C.total;
      var f1 = b.querySelector('.fc-ft span:first-child'), tt = shTitle(), th = '내 팀 <b>' + esc(C.ctx.cs) + '</b>' + (tt ? ' <i class="fc-ttl2" title="기록실 › 업적 › 칭호에서 단 감독 칭호">' + tt.icon + ' ' + esc(tt.name) + '</i>' : ''); if (f1 && f1.innerHTML !== th) f1.innerHTML = th;   // v522 audit: a new 칭호 shows at once
    });
  }
  function fitBody(body) { try { if (!body.offsetParent || body.closest('.view:not(.on)')) return; var b = body.closest('[data-fc]'); if (!b || b.closest('#ysk-stage,#ysk-shop')) return; var v = b.closest('[id^="view-"]'), key = innerHeight + '|' + (v ? v.id : ''), R = document.documentElement; if (R.getAttribute('data-fcfit') === key) return; R.setAttribute('data-fcfit', key);
    var fr = body.getBoundingClientRect(), cr = b.getBoundingClientRect(), room = innerHeight - fr.top - Math.max(0, cr.bottom - fr.bottom) - 10; if (fr.top > 0 && fr.top < innerHeight * 0.6 && room < 420) R.style.setProperty('--fcfit', Math.max(260, Math.round(room)) + 'px'); else R.style.removeProperty('--fcfit'); } catch (e) { } }
  function paintChat(body) {
    fitBody(body);
    if (C.tab !== 'chat') return false;
    var rows = body.querySelector('.fc-rows'), list = body.querySelector('.fc-list'), alw = body.querySelector('.fc-alw'); if (!rows || !list || !alw) return false;
    var a = alertNow(), gp = C.gpin && Date.now() - C.gpin.at < 75000 ? C.gpin.id : '', ak = (a ? String(a.at) : '') + '|' + gp; if (alw.getAttribute('data-alk') !== ak) { alw.setAttribute('data-alk', ak); alw.innerHTML = alertHtml(a) + gpinHtml(); try { var gs = document.getElementById('fc-gpdup'); if (!gs) { gs = document.createElement('style'); gs.id = 'fc-gpdup'; document.head.appendChild(gs); } gs.textContent = gp ? '.fc-rows>[data-mid="' + (+gp || 0) + '"]{display:none}' : ''; } catch (e) { } }
    pxPinPaint();   // pin-v1
    try { dqRelPaint(rows); } catch (e) { }

    var CAP = IS_OV ? Math.max(30, Math.min(60, Math.ceil((list.clientHeight || 0) / 16) + 10)) : 60;
    var lastEl = rows.lastElementChild, last = lastEl ? +lastEl.getAttribute('data-mid') || 0 : 0;
    var rk = String(C.id || '') + '|' + (C.startAt || ''), top = C.msgs.length ? (C.msgs[C.msgs.length - 1].id || 0) : 0;   // qa522i-v1: a new room (ids start again) repaints
    if (rows.getAttribute('data-room') !== rk || last > top) { rows.setAttribute('data-room', rk); rows.innerHTML = C.msgs.slice(-CAP).map(rowHtml).join(''); return true; }
    var add = C.msgs.filter(function (x) { return (x.id || 0) > last; }); if (!add.length) return true;
    if (add.length > 40 || (last && !C.msgs.some(function (x) { return x.id === last; }) && C.msgs.length && C.msgs[0].id > last + 60)) { rows.innerHTML = C.msgs.slice(-CAP).map(rowHtml).join(''); return true; }
    if (body.closest && body.closest('.view:not(.on)')) { rows.insertAdjacentHTML('beforeend', add.map(rowHtml).join('')); while (rows.children.length > CAP) rows.removeChild(rows.firstElementChild); return true; }   // sw-cv: no layout reads in a hidden room
    var h0 = rows.offsetHeight, up = list.scrollTop < -4;
    rows.insertAdjacentHTML('beforeend', add.map(function (x) { return rowHtml(x).replace('class="fc-m fcs', 'class="fc-m fcnew'); }).join(''));
    while (rows.children.length > CAP) rows.removeChild(rows.firstElementChild);
    var dh = rows.offsetHeight - h0;
    if (!up && dh > 0 && dh < 400) { rows.style.transition = 'none'; rows.style.transform = 'translateY(' + dh + 'px)'; void rows.offsetHeight; rows.style.transition = 'transform .24s cubic-bezier(.2,.7,.3,1)'; rows.style.transform = ''; clearTimeout(paintChat.t); paintChat.t = setTimeout(function () { rows.style.transition = ''; [].forEach.call(rows.querySelectorAll('.fcnew'), function (r) { r.className = r.className.replace('fcnew', 'fcs'); }); }, 400); }
    return true;
  }
  function paintHead() { [].forEach.call(document.querySelectorAll('[data-fc] .fc-hd'), function (h) { var g = h.querySelector('.fc-gear'); h.innerHTML = headHtml(); if (g) h.appendChild(g); }); }
  function setPaint() { if (!C) return; [].forEach.call(document.querySelectorAll('[data-fc]'), function (card) { var o = card.querySelector('.fc-set'); if (o) o.remove(); var bd = card.querySelector('.fc-body'); if (C.setOpen && bd) bd.insertAdjacentHTML('beforebegin', setHtml()); }); var f = document.querySelector('[data-fc] .fc-set'); if (f && f.scrollIntoView) try { f.scrollIntoView({ block: 'nearest' }); } catch (e) { } }
  function redraw() { if (Y.rerender) Y.rerender(); setTimeout(paint, 30); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-fctab],[data-fcset],[data-fcgear],[data-fctop],[data-fcpred],[data-fcamt],[data-fcbet],[data-fcbetx],[data-fcsc],[data-fctp],[data-fcta],[data-fctgo],[data-fctco],[data-fctrc],[data-fcybk]') : null; if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-fctop')) { var o = Y.loadJson('yagobi.overlay', {}) || {}; o.top = t.getAttribute('data-fctop'); Y.saveJson('yagobi.overlay', o); redraw(); return; }
    if (t.hasAttribute('data-fctab')) { if (C) C.tab = t.getAttribute('data-fctab'); [].forEach.call(document.querySelectorAll('[data-fctab]'), function (b) { b.classList.toggle('on', b.getAttribute('data-fctab') === (C && C.tab)); }); paint(); return; }
    if (t.hasAttribute('data-fcpred') || t.hasAttribute('data-fcamt')) { if (!C || t.disabled) return; C.pp = C.pp || { pick: '', amt: 0 }; if (t.hasAttribute('data-fcpred')) { C.pp.pick = t.getAttribute('data-fcpred'); if (C.pp.sc && club.dpRes?.(C.pp.sc) !== C.pp.pick) C.pp.sc = null; } else C.pp.amt = +t.getAttribute('data-fcamt'); paint(); return; }
    if (t.hasAttribute('data-fctp')) { if (!C || t.disabled) return; club.ttPick?.(t.getAttribute('data-fctp')); paint(); return; }
    if (t.hasAttribute('data-fcta')) { if (!C || t.disabled) return; C.tp = C.tp || { p: {}, amt: 0 }; var av = t.getAttribute('data-fcta'); C.tp.free = av === 'free' ? 1 : 0; C.tp.amt = av === 'free' ? club.TT_FREE : +av; paint(); return; }
    if (t.hasAttribute('data-fctco')) { if (!C) return; if (C.coArm && Date.now() - C.coArm < 6000) { C.coArm = 0; C.coChg = 0; club.ttCashOut?.(); } else { C.coArm = Date.now(); C.coSig = club.ttSig?.(club.ttMine?.()); setTimeout(paint, 6100); } paint(); return; }   // two presses: a slip that stops can't be undone
    if (t.hasAttribute('data-fctrc')) { club.ttReceipt?.(t.getAttribute('data-fctrc')); return; }
    if (t.hasAttribute('data-fcybk')) { C.ybAll = !C.ybAll; paint(); return; }
    if (t.hasAttribute('data-fctgo')) { if (!t.disabled) club.ttPlace?.(); paint(); return; }
    if (t.hasAttribute('data-fcsc')) { if (!C || t.disabled) return; club.dpScore?.(t.getAttribute('data-fcsc')); paint(); return; }
    if (t.hasAttribute('data-fcbet')) { if (!t.disabled) club.predPlace?.(); paint(); return; }
    if (t.hasAttribute('data-fcbetx')) { club.predCancel?.(); paint(); return; }
    if (t.hasAttribute('data-fcgear')) { if (C) C.setOpen = !C.setOpen; setPaint(); redraw(); return; }
    var k = t.getAttribute('data-fcset'), v = t.getAttribute('data-fcval'); if (k === 'heat') setCfg('troll', v !== 'mild'); setCfg(k, k === 'speed' || k === 'heat' || k === 'concept' ? v : k === 'ovn' ? +v : v === 'true' || v === '1'); if (k === 'me' && v === 'true') setTimeout(function () { var i = document.querySelector('[data-fcin]'); if (i) i.focus(); }, 80);
    if (k === 'on' && v === '1') { C = null; try { tick(Y.state.data); } catch (er) { } }
    setPaint();
    redraw();
  }, true);
  function userSay(text) {
    if (!C || !text) return; var c = cfg(), now = Date.now();
    var me = C.roster.filter(function (r) { return r.staff === 'me'; })[0]; if (!me) { me = { per: 'me', nick: c.nick, staff: 'me', w: 0 }; C.roster.push(me); } me.nick = c.nick;
    C.msgs.push({ who: me, html: esc(text), at: now, t: C.snap ? C.snap.min : 0, id: C.mid = (C.mid || 0) + 1 }); C.total++; feed(); paint();
    if (C.so || C.over) return;
    var first = !C.meSaid; C.meSaid = (C.meSaid || 0) + 1;
    var kind = /[?？]$/.test(text) ? 'q' : /교체|바꿔|빼|넣어/.test(text) ? 'sub' : /가즈아|화이팅|파이팅|이기|가자|할 수 있/.test(text) ? 'hype' : 'any';
    var men = (C.snap && C.snap.men) || [], said = men.filter(function (p) { return p.name && text.indexOf(last(p.name)) >= 0; })[0], xp = said ? { p: last(said.name) } : {};
    var n = first ? rint(5, 8) : rint(2, 4);
    for (var i = 0; i < n; i++) { var w = someone(); if (!w) continue; var pool = w.per === 'troll' && c.heat !== 'mild' && chance(0.6) ? books().MEREACT.troll : first && i < 4 ? books().MEREACT.first : chance(0.7) ? books().MEREACT[kind] : books().MEREACT.any; C.q.push({ at: now + rint(900, 1800) + i * rint(500, 1300), who: w, tpl: rnd(pool), x: xp }); }
    if (first) { C.q.push({ at: now + 1800, who: C.roster.filter(function (r) { return r.staff === 'bj'; })[0], tpl: rnd((books().extra.manager || NEUTRAL)), x: {}, staff: 1 }); }
    else if (chance(0.35)) staffSay('bj', 'read', { n: c.nick }, rint(2500, 4500));
    C.q.sort(function (a, b) { return a.at - b.at; }); C.hype = Math.min(1, C.hype + (first ? 0.4 : 0.1)); ensureTimer();
  }
  document.addEventListener('submit', function (e) {
    var f = e.target && e.target.closest ? e.target.closest('[data-fcform]') : null; if (!f) return; e.preventDefault();
    var i = f.querySelector('[data-fcin]'), t = i ? String(i.value || '').trim().slice(0, 80) : ''; if (!t) return; i.value = ''; userSay(t); i.focus();
  }, true);
  var SITS_AI = ['kick', 'goal', 'conc', 'half', 'late', 'ftW', 'ftL', 'idle'];
  function aiApi(d) { var A = Y.mods && Y.mods.ai; return A && A.on && A.on(d) ? A : null; }
  function aiKey(date, opp) { var h = 0, o = String(opp || '').replace(/\s+/g, '').toLowerCase(); for (var i = 0; i < o.length; i++) h = (h * 31 + o.charCodeAt(i)) | 0; return 'fanchat.' + String(date || '').slice(0, 10).replace(/[^0-9a-z-]/gi, '') + (o ? '.' + (h >>> 0).toString(36) : ''); }
  function aiTask(opp, home, cs) {
    return '축구 경기 생중계를 보는 팬 채팅창의 짧은 채팅 대사를 써. 오늘 우리 팀은 ' + cs + ', 상대는 ' + opp + ' (' + (home ? '홈' : '원정') + ').\n'
      + '채팅하는 사람 종류: jjin(찐팬, 무조건 응원), troll(분탕, 장난스럽게 반대로 말하고 놀림. 욕설·혐오·비하 절대 금지), rival(상대 팀 팬), tac(훈수 두는 전술가), doom(비관러), stat(숫자 좋아함), newb(축구 뉴비, 엉뚱한 질문), old(오래된 올드팬), joke(야식·회사 드립러).\n'
      + '상황: kick(경기 시작), goal(우리 골), conc(우리 실점), half(하프타임), late(막판 접전), ftW(승리 종료), ftL(패배 종료), idle(평소 잡담).\n'
      + '규칙: 한 줄은 2~25자, 실제 인터넷 생방송 채팅처럼 짧고 구어체로(ㅋㅋ, ㄷㄷ, ㅠ 같은 표현 OK). 실존 인물 이름·욕설·정치·혐오 표현 금지. {g}는 득점자, {s}는 점수, {o}는 상대 팀, {c}는 우리 팀 자리표시자로 쓸 수 있어.\n'
      + 'JSON만 답해: {"lines":{"jjin":{"kick":[..],"goal":[..],"conc":[..],"half":[..],"late":[..],"ftW":[..],"ftL":[..],"idle":[..]},"troll":{..},"rival":{..},"tac":{..},"doom":{..},"stat":{..},"newb":{..},"old":{..},"joke":{..}}} 각 칸 3~6줄.';
  }
  function aiAsk(d, m, mh) {
    var A = aiApi(d); if (!A || !d.gameDate) return; var id = aiKey(m.date || d.gameDate, mh ? m.away : m.home); C.aiId = id;
    if (A.get(d, id)) return; if (Y.aiFeat && !Y.aiFeat('chat', d)) return;   // v5.24 AI 강도
    var opp = mh ? m.away : m.home; A.ask(d, id, aiTask(opp, mh, C.ctx.cs), '[오늘 경기] ' + (m.home || '') + ' vs ' + (m.away || '') + ' · ' + (m.comp || '') + '\n[우리 순위] ' + ((d.status || {}).position || '?') + '위 · 최근 ' + ((d.status || {}).form || ''), '💬 팬 채팅 대사');
  }
  function aiPre(d) {
    var A = aiApi(d), nx = d && (d.next || [])[0]; if (!A || !nx || !nx.date || !d.gameDate || !cfg().on) return; if (Y.aiFeat && !Y.aiFeat('chat', d)) return;
    var dd = Math.round((Date.parse(nx.date) - Date.parse(d.gameDate)) / 864e5); if (!(dd >= 0 && dd <= 1)) return;
    var id = aiKey(nx.date, nx.opp); if (A.get(d, id)) return;
    A.ask(d, id, aiTask(nx.opp, !!nx.home, shortName(Y.myTeamName ? Y.myTeamName(d) : d.club)), '[다음 경기] ' + nx.date + ' vs ' + nx.opp + ' · ' + (nx.comp || ''), '💬 팬 채팅 대사');
  }
  var SITS_HT = ['half2', 'goal', 'conc', 'late', 'ftW', 'ftL', 'idle'];
  function aiHt(d, m, mh, s) {
    var A = aiApi(d); if (!A || !C || C.aiHtId || !d.gameDate) return; if (Y.aiFeat && !Y.aiFeat('chat', d)) return;
    var L = Y.aiLevel ? Y.aiLevel(d) : null; if (!L || L.lv !== 'rich') return;
    var id = aiKey(m.date || d.gameDate, mh ? m.away : m.home) + '.ht'; C.aiHtId = id; if (A.get(d, id)) return;
    var opp = mh ? m.away : m.home, inc = function (L0) { return (L0 || []).filter(function (x) { return String(x.type) === '1' && x.p; }).map(function (x) { return last(x.p) + ' ' + x.time + "'"; }).join(', '); };
    var ours = inc(mh ? m.hInc : m.aInc), theirs = inc(mh ? m.aInc : m.hInc), cards = (s.men || []).filter(function (p) { return p.yellow || p.red; }).map(function (p) { return last(p.name) + (p.red ? '(퇴장)' : '(경고)'); }).join(', ');
    var task = aiTask(opp, mh, C.ctx.cs).replace('상황: kick(경기 시작), goal(우리 골), conc(우리 실점), half(하프타임), late(막판 접전), ftW(승리 종료), ftL(패배 종료), idle(평소 잡담).',
      '지금은 하프타임이고, 아래 전반 내용을 보고 후반에 쓸 대사를 써. 전반 득점자·점수·흐름을 대사에 자연스럽게 녹여.\n상황: half2(후반 시작), goal(우리 골), conc(우리 실점), late(막판 접전), ftW(승리 종료), ftL(패배 종료), idle(평소 잡담).')
      .replace(/"kick":\[\.\.\],"goal":\[\.\.\],"conc":\[\.\.\],"half":\[\.\.\],/, '"half2":[..],"goal":[..],"conc":[..],');
    A.ask(d, id, task, '[전반 종료] ' + (m.home || '') + ' ' + (m.hs || 0) + ' - ' + (m['as'] || 0) + ' ' + (m.away || '') + ' · ' + (m.comp || '')
      + '\n[우리 골] ' + (ours || '없음') + '\n[상대 골] ' + (theirs || '없음') + '\n[xG] 우리 ' + (s.xg != null ? s.xg.toFixed(2) : '?') + ' · 상대 ' + (s.oxg != null ? s.oxg.toFixed(2) : '?') + ' · 슈팅 ' + (s.sh || 0) + ' : ' + (s.osh || 0) + (cards ? '\n[카드] ' + cards : ''), '💬 하프타임 팬 채팅');
  }
  function aiHtLoad(d) {
    if (!C.aiHtId || C.aiHtOk || Date.now() - (C.aiHtAt || 0) < 8000) return; C.aiHtAt = Date.now(); var A = aiApi(d); if (!A) return; var g = A.get(d, C.aiHtId); if (!g || !g.o || !g.o.lines) return;
    var n = 0, out = C.ai ? C.ai : {}; Object.keys(g.o.lines).forEach(function (per) { if (!PER[per]) return; var P = g.o.lines[per] || {}; out[per] = out[per] || {};
      SITS_HT.forEach(function (sit) { var a = (Array.isArray(P[sit]) ? P[sit] : []).map(function (t) { return String(t || '').trim(); }).filter(function (t) { return t.length >= 2 && t.length <= 60; }).slice(0, 8); if (a.length) { out[per][sit] = a; n += a.length; } }); });
    C.aiHtOk = 1; if (n >= 10) C.ai = out;
  }
  function aiLoad(d) {
    try { aiHtLoad(d); } catch (e) { }
    if (C.ai || !C.aiId) return; var A = aiApi(d); if (!A) return; var g = A.get(d, C.aiId); if (!g || !g.o || !g.o.lines) return;
    var out = {}, n = 0; Object.keys(g.o.lines).forEach(function (per) { if (!PER[per]) return; var P = g.o.lines[per] || {}; out[per] = {};
      SITS_AI.forEach(function (sit) { var a = (Array.isArray(P[sit]) ? P[sit] : []).map(function (t) { return String(t || '').trim(); }).filter(function (t) { return t.length >= 2 && t.length <= 60; }).slice(0, 8); if (a.length) { out[per][sit] = a; n += a.length; } }); });
    if (n >= 10) C.ai = out;
  }
  // Shared wallet, settlement and rewards.
  var TIERS = [[270000, '일반', 'c'], [1130000, '희귀', 'r'], [3600000, '영웅', 'e'], [11250000, '전설', 'l'], [1e15, '신화', 'm']];
  function tierFor(p) { if (!p) return ['기본', 'b']; for (var i = 0; i < TIERS.length; i++) if (p <= TIERS[i][0]) return [TIERS[i][1], TIERS[i][2]]; return ['신화', 'm']; }
  function econLeague(div) {
    var s = String(div || '');
    if (/챔피언십|championship/i.test(s)) return [0.6, '챔피언십']; if (/리그 ?원|league one/i.test(s)) return [0.45, '리그 원']; if (/리그 ?투|league two/i.test(s)) return [0.38, '리그 투'];
    if (/내셔널|national league|vanarama/i.test(s)) return [0.3, '내셔널 리그'];
    if (/(잉글랜드 )?프리미어 ?리그|^premier league|라 ?리가|la ?liga|세리에 ?a|serie a|분데스리가|bundesliga|리그 ?1\b|ligue 1/i.test(s) && !/스코티시|scottish|2|러시아|우크라|이집트|카자흐/i.test(s)) return [1, '1부 리그'];
    return [0.55, s ? s.slice(0, 12) : '리그'];
  }
  function econComp(comp, stage) {
    var c = String(comp || ''), st = String(stage || ''), f = 1, lab = '리그';
    if ((window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(c) : /친선|friendl/i.test(c))) { f = 0.3; lab = '친선'; }
    else if (/챔피언스 ?리그|champions league/i.test(c)) { f = 1.8; lab = '챔피언스리그'; }
    else if (/유로파|europa/i.test(c)) { f = 1.5; lab = '유로파리그'; } else if (/컨퍼런스|conference/i.test(c)) { f = 1.4; lab = '컨퍼런스리그'; }
    else if (/fa ?컵|fa cup|에프에이/i.test(c)) { f = 1.3; lab = 'FA컵'; } else if (/트로피|trophy/i.test(c)) { f = 0.8; lab = '트로피 대회'; }
    else if (/리그 ?컵|efl cup|카라바오|carabao/i.test(c)) { f = 1.1; lab = '리그컵'; } else if (/컵|cup|pokal|copa|coppa|coupe/i.test(c)) { f = 1.2; lab = '컵 대회'; }
    else if (/플레이오프|play-?off/i.test(c + st)) { f = 1.6; lab = '플레이오프'; }
    var r = /준결승|semi/i.test(st) ? [1.5, '준결승'] : /결승|final/i.test(st) && !/준|quarter|semi/i.test(st) ? [2.5, '결승'] : /8강|quarter/i.test(st) ? [1.2, '8강'] : [1, ''];
    return { f: f, lab: lab, r: r[0], rlab: r[1] };
  }
  function econGear() { var s = shop(), g = 0; if (s) (shCat('gear') || { items: [] }).items.forEach(function (it) { if (s.own['gear.' + it[0]]) g += it[3]; }); return g; }
  function crowdF() { try { var c = Y.mday && Y.mday.crowd ? Y.mday.crowd() : null; return c && c.f > 0 ? c.f : 1; } catch (e) { return 1; } }
  function bigM(d) { try { var b = typeof Y.bigMatch === 'function' ? Y.bigMatch(d || (Y.state && Y.state.data)) : null; return b && b.heat ? b : null; } catch (e) { return null; } }
  function bigPay(b) { if (!b) return 1; var own = /derby|title|survival/.test(b.kind); return own ? (b.heat >= 3 ? 1.5 : b.heat >= 2 ? 1.25 : 1.1) : (b.heat >= 3 ? 1.15 : 1.05); }
  function econCalc(d, m) {
    var st = (d && d.status) || {}, size = st.size || 24, pos = st.position || 0, played = st.played || 0;
    var L = econLeague(d && d.division), att = +(m && m.att) || 0;
    var crowd = att ? Math.max(0.45, Math.min(2, Math.sqrt(att / 15000))) : 1;
    var mood = d && d.fans && d.fans.mood != null ? +d.fans.mood : 55, pop = 0.75 + Math.max(0, Math.min(100, mood)) / 200;
    var place = !pos ? 1 : pos <= 3 ? 1.25 : pos <= size / 2 ? 1.1 : pos > size - 3 ? 0.85 : 1;
    var club0 = Math.pow(L[0] * crowd * pop * place, 0.2), club = club0 < 1.05 ? club0 + (1.05 - club0) * 0.8 : club0, K = econComp(m && m.comp, m && m.stage), kf = K.f < 1 ? K.f : Math.pow(K.f, 0.6), kr = Math.pow(K.r, 0.8);   // ⚖️ v3 economy: a small club is not 7× poorer
    var run = played >= (size * 2 - 2) * 0.75 && pos && (pos <= 3 || pos > size - 4) && K.f === 1 ? 1.3 : 1, gear = econGear();
    var fcN = 0; try { var FF = FC && FC.fans || {}; Object.keys(FF).forEach(function (k) { if ((FF[k].don || 0) >= 10000) fcN++; }); } catch (e) { } var fcF = 1 + Math.min(0.2, fcN * 0.008);   // 💚 a bigger fan club gives a little more (up to +20%)
    var BM = m && m.live === false ? null : bigM(d), bp = bigPay(BM);
    // ⚖️ shop v2 econ (2026-12-03, 20-season sim weak/mid/strong): a lower start (220000) that grows with the channel. Every subscriber
    // milestone (13, up to 1천만) adds +14% to the match pay, so the shop's later tiers come into reach later in a career:
    // mid club ≈ S1 31k · S5 198k · S10 457k (일반~전설 + 장비 ≈ 481k at ~10.4) · 신화 at ~18; strong club ~7 / ~12 seasons.
    var chM = 0, chN = 0; try { var CHs = FC && FC.ch; if (CHs) { chM = CHs.ms || 0; chN = CHs.subs || 0; } } catch (e) { } var chF = 1 + 0.14 * (CHs && CHs.v2 ? Math.min(CH_MS.length, (CHs.m0 || 0) + (CHs.k || 0)) : chM);   /* ch-scale-v1: same pay as before for this club */
    var T = 220000 * club * chF * kf * kr * run * fcF * (1 + gear / 100) * bp;
    return { T: Math.round(T / 1000) * 1000, parts: [['구단 크기', club0, L[1] + (att ? ' · 관중 ' + att.toLocaleString('ko-KR') : '') + ' · 팬 분위기 ' + Math.round(mood) + (pos ? ' · ' + pos + '위' : '')], ['대회', kf, K.lab], K.rlab ? ['라운드', kr, K.rlab] : null, run > 1 ? ['시즌 막판', run, pos <= 3 ? '위쪽 싸움' : '강등 싸움'] : null, gear ? ['방송 장비', 1 + gear / 100, '+' + gear + '%'] : null, club > club0 + 0.01 ? ['💪 약팀 응원', club / club0, '작은 구단일수록 팬들이 더 챙겨 줘요'] : null, bp > 1 ? ['🔥 ' + BM.label, bp, '빅 매치 날'] : null, chF > 1 ? ['🔔 채널 성장', chF, '구독자 ' + chFmt(chN) + ' · 기념 ' + chM + '번'] : null].filter(Boolean) };
  }
  function econScale() { return C && C.econ ? Math.max(0.3, Math.min(8, C.econ.T / 80000)) : 1; }
  function econPW() { try { if (C && C.pW == null) club.predInfo?.(); } catch (e) { } return C && C.pW != null ? C.pW : 0.45; }
  function xiRatio(s) { try { var m = Y.state.data.liveMatch.match, h = +m.hXIVal || 0, a = +m.aXIVal || 0, us = s && s.mh ? h : a, th = s && s.mh ? a : h; if (C) C.xrRep = 0; if (us > 0 && th > 0) return th / us;

    var hr = +m.hClubRep || 0, ar = +m.aClubRep || 0, ur = s && s.mh ? hr : ar, tr = s && s.mh ? ar : hr; if (ur > 0 && tr > 0) { var g = tr - ur; if (C) C.xrRep = 1; return g >= 4000 ? 5 : g >= 2500 ? 3 : g >= 1500 ? 2 : 0; } return 0; } catch (e) { return 0; } }
  function gkBonus(r) { return r >= 5 ? 0.35 : r >= 3 ? 0.2 : r >= 2 ? 0.1 : 0; }
  function big6() {
    var d = Y.state && Y.state.data; if (!d) return null; var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], div = String(d.division || ''), sea = String(d.season || '').slice(0, 9);
    var live = T.filter(function (r) { return !r.mine; }).sort(function (a, b) { return a.pos - b.pos; }).slice(0, 6).map(function (r) { return r.team; });
    if (me && (me.played || 0) >= 10 && live.length === 6) { try { localStorage.setItem('yagobi.big6', JSON.stringify({ div: div, sea: sea, teams: live })); } catch (e) { } return { teams: live, src: 'live' }; }
    try { var P = JSON.parse(localStorage.getItem('yagobi.big6') || 'null'); if (P && P.div === div && P.sea !== sea) { var here = {}; T.forEach(function (r) { here[r.team] = 1; }); var L = P.teams.filter(function (t) { return here[t]; }); if (L.length >= 4) return { teams: L, src: 'last' }; } } catch (e) { }
    return null;
  }
  function big6Opp() { var B = big6(), d = Y.state && Y.state.data; if (!B || !C || !d) return null; var op = (d.table || []).filter(function (r) { return !r.mine && (shortName(r.team) === C.ctx.os || r.team === C.ctx.os); })[0]; return op && B.teams.indexOf(op.team) >= 0 ? { team: op.team, pos: op.pos, src: B.src, all: B.teams } : null; }
  function econRB(s, pW) { return RW(s) > 0 ? 0.3 * (1 - pW) : RW(s) < 0 ? 0 : 0.15 * (1 - pW); }
  function donRoom() {
    if (QUIET) return 0;
    if (!C || !C.econ || !C.snap) return 1e12; var s = C.snap, T = C.econ.T, w = RW(s) > 0, l = RW(s) < 0;
    return T * (w ? 1.05 : l ? 0.85 : 1) * (1 + 0.05 * Math.min(6, s.us || 0)) * 1.05 + T * econRB(s, econPW()) - (C.donSum || 0);
  }
  var CH_MS = [[1000, 500], [2000, 800], [5000, 1500], [10000, 2500], [20000, 3500], [50000, 6000], [100000, 10000], [200000, 15000], [500000, 25000], [1000000, 40000], [2000000, 50000], [5000000, 60000], [10000000, 80000]];
  function chTier(div) { var s = String(div || '');
    if (/내셔널 ?리그 ?(노스|사우스|north|south)|national league (north|south)/i.test(s)) return [180, 900];
    var L = econLeague(s)[0]; return L >= 1 ? [45000, 38000] : L >= 0.6 ? [9000, 17000] : L >= 0.55 ? [4000, 12000] : L >= 0.45 ? [2600, 9000] : L >= 0.38 ? [1000, 4500] : [420, 2500]; }
  function chBaseV(d) { try { d = d || (Y.state && Y.state.data) || {}; var T = chTier(d.division), cr = +(d.crowd && d.crowd.average) || T[1], st = d.status || {}, pos = st.position || 0, size = st.size || 24;
    var sz = Math.max(0.35, Math.min(3.2, Math.pow(cr / T[1], 1.4))), pl = !pos ? 1 : pos <= 3 ? 1.2 : pos > size - 3 ? 0.9 : 1; return Math.max(60, T[0] * sz * pl); } catch (e) { return 1000; } }
  function chMsAt(n) { var k = 0; CH_MS.forEach(function (m) { if (n >= m[0]) k++; }); return k; }
  function chOld0(d) { var cr = +(d && d.crowd && d.crowd.average) || 0, vb = cr ? Math.max(180, Math.min(9000, Math.round(cr / 12))) : 900; return chMsAt(vb * 8); }
  function chSync(c) { c.subs = Math.max(500, Math.round(c.base * 12 * c.g)); }
  function chSt(vb) {
    if (!FC) return null; var c = FC.ch, d = (Y.state && Y.state.data) || null;
    if (!c) { c = FC.ch = { v2: 1, base: chBaseV(d), g: 1, k: 0, m0: chOld0(d), lr: 0, hist: [] }; chSync(c); c.ms = chMsAt(c.subs); fcSave(true); }
    else if (!c.v2) { c.v2 = 1; c.m0 = chMsAt((c.b0 || 900) * 8); c.k = Math.max(0, (c.ms || 0) - c.m0); c.g = Math.max(0.5, Math.min(30, (c.subs || 7200) / Math.max(1, (c.b0 || 900) * 8))); c.base = chBaseV(d); chSync(c); c.ms = Math.max(c.ms || 0, chMsAt(c.subs)); fcSave(true); }
    return c;
  }
  function chViewers(d) { var c = chSt(); if (!c) return Math.round(chBaseV(d)); return Math.max(40, Math.round(c.base * Math.sqrt(Math.max(0.3, c.g)))); }
  function chFmt(n) { n = Math.round(n || 0); return n >= 10000 ? (Math.round(n / 1000) / 10).toLocaleString('ko-KR') + '만' : n.toLocaleString('ko-KR'); }
  function chMiles(c) { var s = shop(); while (c.ms < CH_MS.length && c.subs >= CH_MS[c.ms][0]) { var M = CH_MS[c.ms]; c.ms++; c.k = (c.k || 0) + 1; var pay = CH_MS[Math.min(CH_MS.length - 1, (c.m0 || 0) + c.k - 1)][1] * 100;
      if (s && !noPay() && !QUIET) s.earned += pay; var nm = '구독자 ' + chFmt(M[0]) + ' 돌파';
      if (C && QUIET) { sys('mod', '🎉 ' + nm + '!', {}, 2500); burst('ftW', {}, rint(2, 4), 6000); }
      else if (C) { C.alq = C.alq || []; C.alq.push({ ach: { icon: '🔔', name: nm, t: c.ms >= 7 ? 5 : c.ms >= 4 ? 4 : 3, lab: '🎉 채널 기념', pay: pay, txt: '팬들이 계속 늘고 있어요!' }, at: Date.now() }); sys('mod', '🎉 ' + nm + '! 기념 ' + CUR.name + ' +' + won(pay), { raw: 1 }, 2500); burst('ftW', {}, rint(2, 4), 6000); } } }
  function chBump(pct, why, flat) {
    if (noPay()) return 0;
    var c = chSt(); if (!c) return 0; var s0 = c.subs; if (pct < 0) pct = Math.max(pct, -3);
    c.g = Math.max(0.3, c.g * (1 + pct / 100) + (flat || 0) / Math.max(1, c.base * 12));
    var tb = chBaseV(); c.base += (tb - c.base) * 0.15;   // a promotion, a bigger crowd: the channel grows with the club over ~10 matches
    chSync(c); var d = c.subs - s0; c.hist = c.hist || []; c.hist.unshift({ day: String(((Y.state && Y.state.data) || {}).gameDate || '').slice(0, 10), d: d, why: why || '' }); if (c.hist.length > 40) c.hist.length = 40;
    chMiles(c); fcSave(true);
    // chSync also runs on initialisation/migration. Only a committed, positive bump is news.
    if (C && d > 0) coinEvent(C.id, function () { return { k:'subs', delta:d, total:c.subs }; });
    return d;
  }
  window.yagobiChannel = { subs: function () { var c = chSt(); return c ? c.subs : 0; }, bump: function (pct, why) { return chBump(Math.max(-3, Math.min(20, +pct || 0)), why); } };
  function chSettle(s, fr, xr, b6) {
    if (fr) return 0; var c = chSt(); if (!c) return 0; var w = RW(s) > 0, l = RW(s) < 0, p = w ? 1.5 : l ? 0 : 0.3, why = w ? '승리' : l ? '패배' : '무승부';
    if (w) { if (gkBonus(xr) > 0) { p += xr >= 5 ? 8 : xr >= 3 ? 6 : 4; why = '자이언트 킬링'; } if (b6) { p += 3; why = '빅6 격파'; } if (C.bm) { p += C.bm.real ? 3 : 1.5; if (C.bm.real) why = '더비 승리'; }
      var A = achSt(); if (A && A.run >= 3) p += Math.min(3, (A.run - 2) * 0.5); if (C.econ && C.econ.parts.some(function (x) { return x && x[2] === '결승'; })) { p += 5; why = '결승 승리'; } }
    c.lr = l ? (c.lr || 0) + 1 : 0; if (l && c.lr >= 3) { p = -Math.min(2, 0.5 + (c.lr - 2) * 0.5); why = c.lr + '연패'; }
    return chBump(p, why, w ? rint(5, 30) : 0);
  }
  function repFix(s) { var P = FC && FC.pres, id = C && C.id; if (!P || !id || !P[id] || (C.econ && C.econ.parts[1] && C.econ.parts[1][2] === '친선')) return; var o = P[id], n = RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd'; if (o === n) return; var A = achSt(); if (!A) return;
    if (o === 'w') { A.win = Math.max(0, (A.win || 0) - 1); A.run = 0; } if (n === 'w') { A.win = (A.win || 0) + 1; A.run = (A.run || 0) + 1; if (A.run > (A.streak || 0)) A.streak = A.run; }
    P[id] = n; fcSave(true); }
  function econSettle(s) {
    if (C && C.waitPk) return;   // the 30 s settlement safety net must also wait for a winner
    try { var sh0 = shop(); if (C && !C.settled && sh0 && sh0.last && sh0.last.id === C.id) sh0.last.rp = 1; } catch (e) { }   // mr-coin-v1: a replayed match pays nothing, so its card shows no coin line

    if (C && !C.settled && shExt('qrPaid', C.id) === true) { C.settled = 1; C.rep = 1; try { sys('mod', '🔁 즉결로 이미 정산한 경기예요 · 이번엔 ' + CUR.name + '이 안 들어와요', {}, 0); } catch (e) { } return; }
    if (noPay()) { if (C) { C.settled = 1; try { if (C.rep) repFix(s); } catch (e) { } } return; }
    var sh = shop(); if (!sh || !C || !C.econ || C.settled) return;
    try { var SH0 = shopShared(), O0 = Y.loadJson(FC_KEY, null), os0 = SH0 ? Y.loadJson(SHOP_ALL, null) : O0 && O0.shop; if ((O0 && O0.paid && O0.paid[C.id]) || (os0 && os0.last && os0.last.id === C.id)) { C.settled = 1; fcLoad(Y.state && Y.state.data); fcLog('settle: the other window already paid ' + C.id); return; } } catch (e) { }   // coin-2win-v1: read the store, not this window's copy
    try { var pd = String(C.id || '').split('|')[0].slice(0, 10), l0 = (sh.log || [])[0];   // qa523h-v1: one match id is paid once per save
      if (!(Y.crOtherGen && Y.crOtherGen(Y.state && Y.state.data, C.id)) && ((FC.paid && FC.paid[C.id]) || (sh.last && sh.last.id === C.id)) || (l0 && sh.last && Date.now() - (sh.last.at || 0) < 6 * 3600000 && l0.day === pd && l0.opp === C.ctx.os && l0.sc === s.us + '-' + s.ts)) { C.settled = 1; try { fcLog('settle: already paid ' + C.id); } catch (e) { } return; } } catch (e) { }
    C.settled = 1;
    try { FC.paid = FC.paid || {}; FC.paid[C.id] = Date.now(); FC.pres = FC.pres || {}; FC.pres[C.id] = RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd'; if (Object.keys(FC.pres).length > 520) Object.keys(FC.pres).forEach(function (k) { if (!FC.paid[k]) delete FC.pres[k]; });   /* edge-v1 */ var pk = Object.keys(FC.paid); if (pk.length > 500) pk.sort(function (a, b) { return FC.paid[a] - FC.paid[b]; }).slice(0, pk.length - 500).forEach(function (k) { delete FC.paid[k]; }); } catch (e) { }   // replay-v1: remember settled matches per save
    var res = RW(s) > 0 ? 1.05 : RW(s) < 0 ? 0.85 : 1, gl = 1 + 0.05 * Math.min(6, s.us || 0), total = Math.round(C.econ.T * res * gl / 1000) * 1000, got = C.donSum || 0, add = Math.max(0, total - got);
    // 🏆 jacob: a result bonus on top (win 15%, draw 5%, loss nothing); the base above leans less on the result to keep the season total
    var pW = econPW(), xr = RW(s) > 0 ? xiRatio(s) : 0, b6 = RW(s) > 0 && !/친선/.test(String(C.econ.parts[1] && C.econ.parts[1][2])) ? big6Opp() : null, b6b = b6 ? Math.round(C.econ.T * 0.1 / 1000) * 1000 : 0, gkb = Math.round(C.econ.T * gkBonus(xr) / 1000) * 1000 + b6b, rb = Math.round(C.econ.T * econRB(s, pW) / 1000) * 1000 + gkb; total += rb; add = Math.max(0, total - got);
    // 🔁 the double (jacob): a league win home and away over the same big-6 club in one season, paid on the second win
    C.b6dbl = 0; if (b6 && typeof C.home === 'boolean' && /리그/.test(String(C.econ.parts[1] && C.econ.parts[1][2]))) { try { var sd = achSt(), sse = String((Y.state.data || {}).season || '').slice(0, 9); if (sd.b6ds !== sse) { sd.b6ds = sse; sd.b6d = {}; } var rec = sd.b6d[b6.team] = sd.b6d[b6.team] || {}, was = rec.h && rec.a; rec[C.home ? 'h' : 'a'] = 1; if (!was && rec.h && rec.a) { C.b6dbl = 1; var db = Math.round(C.econ.T * 0.1 / 1000) * 1000; b6b += db; gkb += db; rb += db; total += db; add = Math.max(0, total - got); } } catch (e) { } }
    var sea = String((Y.state && Y.state.data && Y.state.data.season) || '').slice(0, 9) || '시즌'; var mpay = 0; if (QUIET) { mpay = Math.max(Math.round(Math.max(total, got) * ECON_K / 1000) * 1000, C.dqSum || 0);   /* dq-num-v1: the bonus always covers the coins the chat showed */ sh.earned += mpay; sh.sea = sh.sea || {}; sh.sea[sea] = (sh.sea[sea] || 0) + mpay; potAdd(sh, sea, mpay * 0.5); } else {     sh.earned += add; sh.sea = sh.sea || {}; sh.sea[sea] = (sh.sea[sea] || 0) + total; }
    sh.last = { id: C.id, at: Date.now(), opp: C.ctx.os, cs: C.ctx.cs, club: C.ctx.club || '', sc: s.us + '-' + s.ts, res: RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd', home: typeof C.home === 'boolean' ? C.home : (function () { var q = String(C.id || '').split('|'); return q.length >= 3 ? stSide(q, C.ctx.club || '', C.ctx.os) : null; })(), base: Math.max(total, got) - rb, rb: rb - (typeof gkb === 'number' ? gkb : 0), gk: typeof gkb === 'number' ? gkb : 0, e0: C.e0 || 0, seen: QUIET ? 1 : 0 };
    try { if (C.dqPg && !C.dqPg.done) dqPgEnd(0); } catch (e) { }   /* dqbd-v1: a gauge left open (reload) closes unpaid */
    try { sh.last.dq = C.dqN || 0; sh.last.dqs = C.dqSum || 0; sh.last.dqc = C.dqC || 0; try { var tk = dqTop(); if (tk) sh.last.dqk = tk.n; if (C.dqPg && C.dqPg.hit) sh.last.dqp = 1; } catch (e) { } sh.last.pa = QUIET ? mpay : 0; sh.last.v = 2; } catch (e) { }   // mr-coin-v1: what the result card's coin line reads
    sh.log = sh.log || [], sh.log.unshift({ day: String(C.id || '').split('|')[0].slice(0, 10), opp: C.ctx.os, sc: s.us + '-' + s.ts, comp: C.econ.parts[1] ? C.econ.parts[1][2] : '', don: got, settle: QUIET ? mpay : add, total: QUIET ? mpay : Math.max(total, got) }); if (sh.log && sh.log.length > 60) sh.log.length = 60;   // coin-bal-v1: logged again (Y코인 부자 · 3시즌 칭호 · m50 · shPerMatch read it)
    C.lastSettle = { don: got, settle: add, res: res, gl: gl };
    var fr = !!(C.econ.parts[1] && C.econ.parts[1][2] === '친선');
    try { var aT = achSt(); if (!fr) aT.match = (aT.match || 0) + 1; /* fc-friendly-v1 */ if (!fr) resSync(Y.state && Y.state.data, String(C.id || '').split('|')[0].slice(0, 10)); /* fc-runs-v1 */ if (fr) { } else if (RW(s) > 0) { aT.win = (aT.win || 0) + 1; aT.run = (aT.run || 0) + 1; if (aT.run > (aT.streak || 0)) aT.streak = aT.run; var bigS = C.econ.parts.some(function (p) { return p && (p[2] === '결승' || /챔피언스|유로파|컨퍼런스|UEFA|유럽/.test(String(p[2] || ''))); }); if (bigS) aT.final = (aT.final || 0) + 1; } else aT.run = 0; if (!fr && !s.ts) aT.cs = (aT.cs || 0) + 1; if (!fr && (s.us || 0) >= 4) aT.goals = (aT.goals || 0) + 1; } catch (e) { }
    try { if (!fr) { var dU = s.us - s.ts; if (dU > 0 && (C.low || 0) <= -2) achHidden('comeback'); if (dU > 0 && C.late) achHidden('late'); if (dU > 0 && C.redU) achHidden('ten'); if (dU >= 5) achHidden('thrash'); if (!dU && s.us >= 3) achHidden('crazy'); if (!dU && !s.us && (s.min || 0) >= 85) achHidden('nil'); fhSave(s, featCheck(s)); } } catch (e) { }
    try { club.predSettle?.(s); } catch (e) { }
    try { if (!fr) club.lvSettled?.(s, { home: C.home, late: !!C.late, low: C.low || 0 }); } catch (e) { }   // shoplv: 스킨 미션 (lv-lazy-v2: loads the module first when it is not there yet)
    try { var chd = chSettle(s, fr, xr, b6); sh.last.chd = chd; sh.last.chn = FC.ch.subs; if (chd) sys('mod', (chd > 0 ? '📈 구독자 +' : '📉 구독자 ') + chd.toLocaleString('ko-KR') + ' · 지금 ' + FC.ch.subs.toLocaleString('ko-KR') + '명', {}, 9600); } catch (e) { }
    fcSave(true); setTimeout(achCheck, 6000);
    if (b6b) { if (C.b6dbl) sys('mod', '🔁 빅6 더블! ' + esc(shortName(b6.team)) + '를 홈·원정 모두 이겼어요', { raw: 1 }, 6200); sys('mod', '👑 빅6 격파! ' + esc(shortName(b6.team)) + (b6.src === 'live' ? ' (지금 ' + b6.pos + '위)' : ' (지난 시즌 상위 6팀)') + (QUIET ? '' : ' · +' + won(b6b)), { raw: 1 }, 6500); ['빅6 잡았다!!!', '강팀 상대로 이기는 맛 ㅋㅋ', esc(shortName(b6.team)) + ' 별거 없네', '이제 우리도 빅7 ㄱㄱ'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 6900 + i * rint(700, 1200), who: w, tpl: tx, x: {}, echo: 1 }); }); gkb -= b6b; }
    if (gkb) { sys('mod', '🗡️ 자이언트 킬링! ' + (C.xrRep ? '상대가 훨씬 이름난 구단' : '상대 선발 몸값이 우리의 ' + (Math.round(xr * 10) / 10) + '배') + (QUIET ? '' : ' · +' + won(gkb)), { raw: 1 }, 7000); ['몸값 ' + (Math.round(xr * 10) / 10) + '배 차이를 이겼다고??', '돈으로 축구 하는 거 아니다 ㅋㅋㅋ', '이게 축구지', '저쪽 선수 한 명 값이 우리 팀 전체 ㅋㅋ', '감독님 전술로 이겼다'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 7600 + i * rint(700, 1300), who: w, tpl: tx, x: {}, echo: 1 }); }); }
    if (QUIET) return;
    sys('mod', RW(s) > 0 ? (s.us === s.ts ? '🥅 승부차기 승리! ' : '') + '🏆 승리 보너스 +' + won(rb - gkb - b6b) + (pW <= 0.3 ? ' · 🔥 이변 보너스!' : pW >= 0.65 ? ' · 이길 만한 경기라 조금' : '') : RW(s) < 0 ? '😞 졌으니 결과 보너스는 없어요' : '🤝 무승부 보너스 +' + won(rb), { raw: 1 }, 8000);
    sys('mod', '💰 오늘 받은 ' + CUR.name + ' 정산 +' + won(add) + ' (경기 중 ' + won(got) + ' · 결과 보너스 ' + won(rb) + ' · 오늘 합계 ' + won(Math.max(total, got)) + ')', { raw: 1 }, 9000);
  }
  var SH_OPEN = false, SH_PRE = null, SH_PEEK = false;
  var SH_UI = { cat: 'all', fil: 'all', sort: 'cat', q: '', top: 'sea' };
  function shop() {
    if (!FC) return null; var s = FC.shop;
    if (!s) { var sum = 0; Object.keys(FC.fans || {}).forEach(function (n) { sum += FC.fans[n].don || 0; }); s = FC.shop = { earned: sum + 50000, spent: 0, own: {}, eq: {}, snd: true, gift: 50000, nw3: 1 }; }
    if (!s.v2) { s.v2 = 1; s.earned += 1000000; s.gift = (s.gift || 0) + 1000000; s.wish = s.wish || {}; s.log = s.log || []; s.sea = s.sea || {}; fcSave(true); }   // the bigger shop opens with a present
    if (!s.v3 && !IS_OV) { var nw3 = !!s.nw3; delete s.nw3; s.v3 = Date.now(); s.earned += 2000000; s.gift = (s.gift || 0) + 2000000; s.rev = Date.now(); fcSave(true); if (!nw3) try { if (Y.onNote) Y.onNote('🪙', '상점 새단장 선물 +2,000 ' + CUR.name, '이제 경기가 끝날 때마다 ' + CUR.name + '이 지갑에 바로 들어와요'); } catch (e) { } }   // coin-bal-v1: one gift per shop (main window only)
    if (!IS_OV) RET_WAVES.forEach(function (w) { if (!s[w[0]]) shRetire(s, w); });
    return s;
  }
  function shRetire(s, W) {
    W = W || RET_WAVES[0]; var R = W[1], RI = W[2] || {}, n = 0, v = 0, names = [], mg = 0, now = Date.now();
    var lvBack = function (c, id, k) {
      var L = s.lvx && s.lvx.sk && s.lvx.sk[k], it = shItem(c, id), b = 0; if (!L || !it) return 0; var r10 = 10 * CUR.per;
      [0, 0, 4, 5, 6].forEach(function (pc, l) { if (l >= 2 && (L.buy || 1) >= l) b += Math.max(r10, Math.round(it[2] * pc / 100 / r10) * r10); });
      var nb = Object.keys(L.brs || {}).length; if (nb > 1) b += (nb - 1) * Math.max(r10, Math.round(it[2] * 0.25 / r10) * r10);
      return b; };
    Object.keys(s.own || {}).forEach(function (k) { var c = k.split('.')[0], id = k.slice(c.length + 1); if (!s.own[k] || id === 'base' || !(R[c] || RI[k] != null)) return;
      var it = shItem(c, id), P = (s.paid || {})[k], pay = P ? +P[0] || 0 : it && it[2] > 0 && !(it[4] && /^(trk|dex|engr):/.test(it[4])) ? it[2] : 0;
      var keep = !R[c] && RI[k] ? RI[k] : '', kk = keep ? c + '.' + keep : '';   // a folded look-alike → the kept item, free (and not sellable back: paid 0)
      pay += lvBack(c, id, k);
      if (keep) { if (!s.own[kk]) { s.own[kk] = 1; s.paid = s.paid || {}; s.paid[kk] = [0, now]; } if (s.eq && s.eq[c] === id) s.eq[c] = keep; mg++;
        try { var LX = s.lvx && s.lvx.sk; if (LX && LX[k]) { if (!LX[kk]) { LX[kk] = LX[k]; LX[kk].buy = 1; LX[kk].brs = {}; LX[kk].br = ''; } delete LX[k]; } } catch (e) { } }
      else { if (s.eq && s.eq[c] === id) delete s.eq[c]; try { if (s.lvx && s.lvx.sk) delete s.lvx.sk[k]; } catch (e) { } }
      try { var LK = s.looks && s.looks.L; if (LK) Object.keys(LK).forEach(function (q) { var o = LK[q]; if (o && o.eq && o.eq[c] === id) { if (keep) o.eq[c] = keep; else delete o.eq[c]; } }); } catch (e) { }   // 내 룩 presets follow
      delete s.own[k]; if (s.paid) delete s.paid[k]; if (s.wish) delete s.wish[k]; n++; v += pay; if (it && names.length < 4) names.push(it[1]); });
    Object.keys(R).forEach(function (c) { if (s.eq && s.eq[c] != null) delete s.eq[c]; });
    v = Math.ceil(v / 1000) * 1000; var fromS = Math.min(Math.max(0, s.spent || 0), v); s.spent = (s.spent || 0) - fromS; if (v > fromS) s.earned = (s.earned || 0) + v - fromS;   // shop-tidy-v2b: always paid in full, even when 'spent' was reset
    s[W[0]] = { n: n, v: v, at: now, names: names, seen: n ? 0 : 1, why: W[3], mg: mg };
    if (n) { s.rlog = s.rlog || []; s.rlog.unshift({ k: 'retire', v: v, at: now, n: n, full: 1 }); if (s.rlog.length > 30) s.rlog.length = 30;
      try { if (Y.onNote) Y.onNote('🪙', '상점 정리 · 산 값 그대로 돌려받았어요', n + '개 · +' + Math.round(v / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name + ' (' + W[3] + '를 정리했어요)'); } catch (e) { } }
    s.rev = now; try { fcSave(true); } catch (e) { }   // shop-tidy-v2b: the other window must not save its older copy over the refund
  }
  function shWallet() { var s = shop(); return s ? Math.max(0, s.earned - s.spent) : 0; }
  function potAdd(sh, sea, v) { if (!sh || !(v > 0)) return; sh.pot = sh.pot || {}; sh.pot[sea] = (sh.pot[sea] || 0) + v; }
  function potCur() { var d = (Y.state && Y.state.data) || {}; return String(d.season || '').slice(0, 9) || '시즌'; }
  function potPay() {
    if (!QUIET || IS_OV || noPay()) return 0; var sh = shop(); if (!sh || !sh.pot) return 0; var d = (Y.state && Y.state.data) || {}, cur = potCur(), n = 0; sh.potPaid = sh.potPaid || {};
    Object.keys(sh.pot).forEach(function (k) { if (k === cur && !d.seasonComplete) return; var due = (sh.pot[k] || 0) - (sh.potPaid[k] || 0); if (!(due > 0)) return; sh.potPaid[k] = sh.pot[k];
      try { club.ttSeaEnd?.(sh, k); } catch (e) { }
      var pay = Math.round(due * POT_K / 1000) * 1000; if (!(pay > 0)) return; sh.earned += pay; n += pay;
      sh.log = sh.log || []; sh.log.unshift({ day: String(d.gameDate || '').slice(0, 10), opp: '', sc: '', comp: '🏁 ' + k + ' 시즌 끝 보너스', don: 0, settle: pay, total: pay, pot: 1 }); if (sh.log.length > 60) sh.log.length = 60;
      sh.ach = sh.ach || { st: {}, got: {}, paid: 0 }; sh.ach.fresh = (sh.ach.fresh || 0) + 1; });
    if (n) fcSave(true); return n;
  }
  function potDue() { var sh = shop(); if (!sh || !sh.pot) return 0; var k = potCur(); return Math.round(Math.max(0, (sh.pot[k] || 0) - ((sh.potPaid || {})[k] || 0)) * POT_K / 1000) * 1000; }
  function shCat(c) { return club.SHOP.filter(function (x) { return x.cat === c; })[0]; }
  function shItem(c, id) { var g = shCat(c); return g && g.items.filter(function (i) { return i[0] === id; })[0]; }
  function shOwn(c, id) { var s = shop(); return !!(s && (id === 'base' || s.own[c + '.' + id])); }
  function shEq(c) { var s = shop(), g = shCat(c); if (SH_PRE && SH_PRE[c] != null) return SH_PRE[c]; return s && s.eq[c] || (g && g.multi ? '' : 'base'); }
  function shTitle() { var t = shEq('title'); if (!t || t === 'base') return null; var it = shItem('title', t); return it ? { icon: it[3], name: it[1] } : null; }
  function shEmotes() { var s = shop(); if (!s) return []; var out = []; (shCat('emote') || { items: [] }).items.forEach(function (it) { if (s.own['emote.' + it[0]]) out = out.concat(it[3]); }); return out; }
  var EMO_T = null;
  function emoTier(e) { if (!EMO_T) { EMO_T = {}; var g = shCat('emote'); (g ? g.items : []).forEach(function (it) { var t = tierFor(it[2])[1]; [].concat(it[3] || []).forEach(function (x) { EMO_T[x] = t; }); }); } return EMO_T[e] || 'c'; }
  function shEmoHtml(e) { var p = String(e).split(' '); return '<i class="fc-emo emo-' + emoTier(e) + '"><u>' + p[0] + '</u>' + esc((C && C.ctx ? C.ctx.cs : '') + ' ' + (p.slice(1).join(' '))) + '</i>'; }
  function stSide(q, cl, op) { var n = function (x) { x = String(x || ''); try { if (Y.cleanName) x = Y.cleanName(x); } catch (e) { } return x.replace(/\s+/g, '').toLowerCase(); }, a = n(q[1]), b = n(q[2]), c = n(cl), o = n(op);
    if (c) { if (a === c) return true; if (b === c) return false; } if (c && c.length >= 2) { var ia = a && (a.indexOf(c) >= 0 || c.indexOf(a) >= 0), ib = b && (b.indexOf(c) >= 0 || c.indexOf(b) >= 0); if (ia && !ib) return true; if (ib && !ia) return false; }
    if (o && o.length >= 2) { var oa = a && (a.indexOf(o) >= 0 || o.indexOf(a) >= 0), ob = b && (b.indexOf(o) >= 0 || o.indexOf(b) >= 0); if (ob && !oa) return true; if (oa && !ob) return false; } return null; }
  function shPerMatch() {     var s = shop(), L = (s && s.log || []).filter(function (x) { return x && !x.qr && !x.pot; }).slice(0, 10), t = 0; L.forEach(function (x) { t += x.total || 0; }); if (L.length >= 3) return t / L.length; var e = C && C.econ ? C.econ.T : 0; if (!e && Y.state && Y.state.data) { try { e = econCalc(Y.state.data, null).T; } catch (er) { } } return e || 200000; }
  function dqOk(j) { if (!C || !cfg().don || (noPay() && !j.demo)) return false; if (j.ev || j.chain) return (C.dqN || 0) < DQ_MAX + 4;
    if ((C.dqN || 0) >= DQ_MAX) return false; var mo = /^(goal|conc|ft|kick|half)/.test(j.dsit || ''); return mo || Date.now() - (C.dqAt || 0) > 150000; }
  function dqEmit(j) { var now = Date.now(); if (!j.who || (j.who.mutedTill && j.who.mutedTill > now)) return;
    var t = yTier(j.don), q = t >= 4 ? 3 : t >= 3 ? 2 : 1, txt = fill(j.tpl, j.x), msg = { who: j.who, dq: q, html: txt, yt: t, am: Math.max(1000, Math.round(j.don * ECON_K * DQ_K / 1000) * 1000) };   /* dq-num-v1 (jacob 12-12 "채팅에 숫자나오게"): the coins this fan sent, already counted inside the match bonus */
    msg.am = C.settled ? 0 : Math.min(msg.am, dqRoom(), dqOne()); if (msg.am < 1000) msg.am = 0; else msg.am = Math.round(msg.am / 1000) * 1000;
    if (!msg.am) { if (q === 3) q = 2; if (t > 3) t = 3; msg.dq = q; msg.yt = t; }   /* Fable: no number once the bonus is paid · the chat's coins stay within half a match's pay */
    if (!j.demo) coinDonation(j.who.nick,msg.am,txt);
    C.dqSum = (C.dqSum || 0) + msg.am; C.dqC = (C.dqC || 0) + 1;
    if (j.chain && C.dqRel && now - C.dqRel.t0 < 16000) { dqRelAdd(j, msg, t, txt, now); return; }   /* dqb2-v1: the 따라 쏘기 after a big one is one growing line under it */
    if (!j.chain && !j.ev) C.dqRel = q === 3 && (C.dqBig || 0) < DQ_BIG ? { t0: now, id: 0, ns: [], s: 0, n: 0 } : C.dqRel && now - C.dqRel.t0 < 16000 ? C.dqRel : null;   /* only a new big block starts a fresh 묶음; small gifts in between don't cut it (16 s window) */
    msg.t = C.snap ? C.snap.min : 0; msg.at = now; msg.id = C.mid = (C.mid || 0) + 1; C.msgs.push(msg); if (C.msgs.length > 120) C.msgs.splice(0, C.msgs.length - 120); C.total++;
    C.dqN = (C.dqN || 0) + 1; if (!/^(goal|conc|ft|kick|half)/.test(j.dsit || '') && !j.ev && !j.chain) C.dqAt = now;
    var fd = fanOf(j.who); if (fd) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; fd.dn = (fd.dn || 0) + 1; if (fd.dn >= 5) msg.rg = fd.dn; fcSave(true); }   /* dqbd-v1: 단골 = 5th gift on */
    C.dons.unshift({ who: j.who.nick, amt: j.don, html: txt, m: msg.t, q: q, am: msg.am, yt: t }); if (C.dons.length > 40) C.dons.pop();
    try { var yt0 = t; achAdd('gift', 1); if (yt0 >= 3) achAdd('gold', 1); if (yt0 === 5) { achAdd('leg', 1); if (!j.chain) cardAdd('leg', '👑', j.who.nick, '레전더리 후원', txt); } } catch (e) { }
    if (/^오늘 이기면/.test(String(j.tpl || ''))) { C.evd = C.evd || {}; C.evd.prom = j.who.nick; }
    try { yReact(j); } catch (e) { }
    var bj = C.roster.filter(function (r) { return r.staff === 'bj'; })[0];
    if (q === 3 && !j.chain) { C.dqBig = (C.dqBig || 0) + 1; if (C.dqBig <= DQ_BIG) { var sea = potCur(), n0 = 0; if (FC && !C.rep) { FC.dqS = FC.dqS && FC.dqS.sea === sea ? FC.dqS : { sea: sea, n: 0 }; FC.dqS.n++; n0 = FC.dqS.n; } msg.blk = [C.dqBig, n0]; msg.sh = 1; var q0 = String(txt).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); q0 = q0.length > 24 ? q0.slice(0, 23) + '…' : q0; C.dqRead = { at: now + 900, until: now + 12900, html: '📌 비서 · <b>' + esc(j.who.nick) + '</b>님 ' + (t === 5 ? '레전드 후원' : '큰 후원') + (msg.am ? ' 🪙 ' + wonN(msg.am) : '') + ', "' + esc(q0) + '"' }; setTimeout(function () { try { feed(); pxPinPaint(); } catch (e) { } }, 1000); setTimeout(function () { try { feed(); pxPinPaint(); } catch (e) { } }, 13100); fcSave(true); } evGo('bigDon', j); }   // a big one (twice a match) is a gold block in the chat itself
    if (bj && (q >= 2 || chance(0.4)) && !j.chain) C.q.push({ at: now + 1500, who: bj, tpl: rnd(q === 3 ? (t === 5 ? books().DQ_THX_LEG : books().DQ_THX_BIG) : books().DQ_THX).replace(/\{n\}/g, esc(j.who.nick)).replace(/\{a\}/g, wonN(msg.am)), x: {}, staff: 1 });
    C.q.sort(function (a, b) { return a.at - b.at; }); feed();
  }
  function dqRelAdd(j, msg, t, txt, now) { var R = C.dqRel, fd = fanOf(j.who); if (!R.id) C.dqN = (C.dqN || 0) + 1; R.n++; R.s += msg.am; if (R.ns.indexOf(j.who.nick) < 0) R.ns.push(j.who.nick);
    if (fd) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; fcSave(true); } C.dons.unshift({ who: j.who.nick, amt: j.don, html: txt, m: C.snap ? C.snap.min : 0, q: 1, am: msg.am, yt: t }); if (C.dons.length > 40) C.dons.pop(); try { achAdd('gift', 1); } catch (e) { }
    var h = '<i class="dqr-n">×' + R.n + '</i>따라 쏘기 <b>' + R.ns.slice(0, 2).map(esc).join(' · ') + '</b>' + (R.ns.length > 2 ? ' 외 ' + (R.ns.length - 2) : '') + (R.s ? ' · 🪙 +' + wonN(R.s) : ''), m = R.id ? C.msgs.filter(function (x) { return x.id === R.id; })[0] : null;
    if (m) { m.html = h; R.v = (R.v || 0) + 1; } else { m = { sys: 'dqrel', html: h, t: C.snap ? C.snap.min : 0, at: now }; m.id = C.mid = (C.mid || 0) + 1; R.id = m.id; R.v = 1; C.msgs.push(m); if (C.msgs.length > 120) C.msgs.splice(0, C.msgs.length - 120); C.total++; }
    try { yReact(j); } catch (e) { } feed(); }
  function dqRelPaint(rows) { var R = C.dqRel; if (!R || !R.id) return; var el = rows.querySelector('[data-mid="' + R.id + '"]'), m = el && C.msgs.filter(function (x) { return x.id === R.id; })[0]; if (m && el.__v !== R.v) { var w = document.createElement('div'); w.innerHTML = rowHtml(m); var ne = w.firstElementChild; if (ne) { ne.__v = R.v; el.parentNode.replaceChild(ne, el); } } }
  function dqOne() { return C.econ && C.econ.T ? Math.round(C.econ.T * ECON_K * 0.5 / 3 / 1000) * 1000 : 1e12; }
  function dqRoom() { var G = C.dqPg && !C.dqPg.done ? C.dqPg.sum : 0; return C.econ && C.econ.T ? Math.round(C.econ.T * ECON_K * 0.5 / 1000) * 1000 - (C.dqSum || 0) - G : 1e12; }
  function dqTop() { var M = {}, best = null; (C.dons || []).forEach(function (x) { if (!x.q) return; M[x.who] = (M[x.who] || 0) + (x.am || 0); if (!best || M[x.who] > M[best]) best = x.who; }); return best ? { n: best, am: M[best] } : null; }
  function dqBoardHtml(ov) { if (!C || !QUIET || !cfg().don) return ''; var L = (C.dons || []).filter(function (x) { return x.q; }), G = C.dqPg, h = '', PX1 = ov ? ' px pxone' : '';
    if (L.length && C.dqSum) { var tp = dqTop(); h += '<div class="fc-m sys pxpin dqbd' + PX1 + '"><span class="fc-t">🪙 오늘 후원 <b>' + wonN(C.dqSum) + '</b>코인 · ' + (C.dqC || L.length) + '건' + (tp && !ov ? '<em>1위 ' + esc(tp.n) + '</em>' : '') + '</span></div>'; }
    if (G && (!G.done || Date.now() - G.done < 20000)) { var pc = Math.min(100, Math.round(G.sum / G.goal * 100));
      var st = G.hit ? '달성 · 🪙 ' + wonN(G.sum) + ' · ' + G.fans.length + '명' : G.done ? '불발 · 다음 경기에 다시' : '🪙 ' + wonN(G.sum) + ' / ' + wonN(G.goal) + ' · ' + G.fans.length + '명';
      h += ov ? '<div class="fc-m sys pxpin dqpg px pxone' + (G.hit ? ' hit' : G.done ? ' miss' : '') + '"><span class="fc-t">🎯 ' + esc(G.p) + ' 골 공약 · ' + st + '</span></div>'
        : '<div class="fc-m sys pxpin dqpg' + (G.hit ? ' hit' : G.done ? ' miss' : '') + '"><span class="fc-t"><span class="dqpg-h">🎯 ' + esc(G.p) + ' 골 공약<em>' + st + '</em></span><i class="dqpg-b"><u style="width:' + pc + '%"></u></i>' + (!G.done ? '<small>' + esc(G.p) + ' 골이 나오면 다 같이 쏴요' + (pc >= 100 ? ' · 게이지 가득, 골 나오면 응원가까지' : '') + '</small>' : '') + '</span></div>'; }
    return ov && h.indexOf('dqpg') >= 0 ? h.replace(/<div class="fc-m sys pxpin dqbd">[\s\S]*?<\/div>/, '') : h; }
  function dqPgAmt(k) { return Math.max(1000, Math.round(rnd(k ? [5000, 10000] : [2000, 3000, 5000]) * econScale() * ECON_K * DQ_K / 1000) * 1000); }
  function dqPgOpen(w, p) { if (!C || !QUIET || !cfg().don || C.rep || noPay() || C.settled || C.dqPg || !w || !p) return false; var a0 = Math.min(dqPgAmt(1), dqRoom()); if (a0 < 1000) return false;
    C.dqPg = { p: p, fans: [{ n: w.nick, am: a0 }], sum: a0, goal: a0 * 4, at: Date.now(), done: 0 }; var k = 1 + Math.floor(Math.random() * 3);
    for (var i = 0; i < k; i++) { var c = pickChatter(i % 2 ? 'jjin' : 'crowd'); if (!c || c.nick === w.nick) continue; (function (c, a, ms, G, id) { setTimeout(function () { if (!C || C.id !== id || C.dqPg !== G || G.done) return; C.q.push({ at: Date.now(), who: c, tpl: esc(rnd(books().DQ_PGADD).replace(/\{p\}/g, p).replace(/\{a\}/g, wonN(a))), x: {}, ev: 1, pga: a }); C.q.sort(function (x, y) { return x.at - y.at; }); }, ms); })(c, dqPgAmt(0), (window.__dqPgFast ? 300 + i * 400 : 25000 + i * 30000 + Math.random() * 20000), C.dqPg, C.id); C.dqPg.plan = (C.dqPg.plan || 0) + 1; }   /* fcp B4: never park far-future lines in C.q (a non-empty queue stops the room's small talk) */
    C.q.sort(function (a, b) { return a.at - b.at; }); feed(); return true; }
  function dqPgAdd(who, a) { var G = C.dqPg; if (!G || G.done || !who) return false; a = Math.min(a, dqRoom()); if (a < 1000) return false; var f = G.fans.filter(function (x) { return x.n === who.nick; })[0]; if (f) f.am += a; else G.fans.push({ n: who.nick, am: a }); G.sum += a; return true; }
  function dqPgEnd(hit) { var G = C && C.dqPg; if (!G || G.done) return false; if (hit && (!cfg().don || noPay() || C.rep || C.settled)) hit = 0; G.done = Date.now(); G.hit = hit ? 1 : 0;
    if (hit) { C.dqSum = (C.dqSum || 0) + G.sum; C.dqC = (C.dqC || 0) + G.fans.length; var t = C.snap ? C.snap.min : 0; G.fans.forEach(function (f) { coinDonation(f.n,f.am,G.p + " 골 공약"); var w = C.roster.filter(function (r) { return r.nick === f.n; })[0], fd = w ? fanOf(w) : null; if (fd) { fd.don += Math.round(f.am / ECON_K / DQ_K); fd.xp += Math.round(f.am / ECON_K / DQ_K / 1000) * 3; } C.dons.unshift({ who: f.n, amt: Math.round(f.am / ECON_K / DQ_K), html: esc(G.p) + ' 골 공약', m: t, q: 1, am: f.am, yt: 2, pg: 1 }); }); if (C.dons.length > 40) C.dons.length = 40; fcSave(true);
      var nm = G.fans.slice(0, 2).map(function (f) { return esc(f.n); }).join(' · ') + (G.fans.length > 2 ? ' 외 ' + (G.fans.length - 2) : '');
      sys('dqpgw', '🎉 공약 달성 · ' + esc(G.p) + ' 골! 팬 ' + G.fans.length + '명이 <b>🪙 ' + wonN(G.sum) + '</b> 쐈어요 (' + nm + ')', { raw: 1 }, 1200);
      var bj = C.roster.filter(function (r) { return r.staff === 'bj'; })[0]; if (bj) C.q.push({ at: Date.now() + 3200, who: bj, tpl: esc(rnd(books().DQ_PGHIT).replace(/\{p\}/g, G.p)), x: {}, staff: 1 });
      var nCh = G.sum >= G.goal ? 3 : 1; for (var i = 0; i < nCh; i++) { var c = pickChatter(i % 2 ? 'jjin' : 'crowd'); if (c) C.q.push({ at: Date.now() + 4800 + i * 1400, who: c, tpl: esc((i === 0 && nCh > 1 ? books().DQ_PGCH[0] : rnd(books().DQ_PGCH.slice(1))).replace(/\{p\}/g, G.p)), x: {}, ev: 1 }); }
      C.q.sort(function (a, b) { return a.at - b.at; }); }
    feed(); return true; }
  function dqList() { if (!cfg().don) return ''; var L = (C.dons || []).filter(function (x) { return x.q; }); if (!L.length) return '<p class="fc-empty">아직 오늘 후원이 없어요</p>';
    return '<div class="dq-list"><h5>오늘 후원 ' + L.length + '건</h5>' + L.slice(0, 12).map(function (x) { return '<div class="fc-dl"><em>' + x.m + '\'</em><u' + (x.am ? ' class="fc-dc dqt' + (x.yt || x.q) + '"' : '') + '>' + (x.am ? '🪙 ' + wonN(x.am) : '🪙🪙🪙'.slice(0, x.q * 2)) + '</u><b>' + esc(x.who) + '</b><span>' + x.html + '</span></div>'; }).join('') + '</div>'; }
  var EV_API = null;
  function evApi() { if (EV_API) return EV_API; EV_API = {
      C: function () { return C; }, pick: function (per, not) { var w = pickChatter(per); return w && not && w.nick === not ? pickChatter(per === 'crowd' ? 'jjin' : 'crowd') : w; },
      byNick: function (n) { return C && C.roster.filter(function (w) { return w.nick === n && !w.staff; })[0] || null; },
      say: function (who, tx, ms, re) { if (!who || !C) return; C.q.push({ at: Date.now() + (ms || 0), who: who, tpl: esc(tx), x: {}, echo: 1, ev: 1, re: re || undefined }); C.q.sort(function (a, b) { return a.at - b.at; }); },
      sys: function (tx, ms) { sys('mod', esc(tx), { raw: 1 }, ms || 0); },
      don: function (who, tx, ms, big) { if (!who || !C || !cfg().don) return; var amt = Math.max(1000, Math.round((big ? rnd([30000, 50000]) : rnd([3000, 5000, 10000])) * econScale() / 1000) * 1000); C.q.push({ at: Date.now() + (ms || 0), don: amt, who: who, tpl: esc(tx), x: {}, ev: 1, dsit: 'ev' }); C.q.sort(function (a, b) { return a.at - b.at; }); },
      chance: chance, rnd: rnd, last: last, cs: function () { return C.ctx.cs; }, os: function () { return C.ctx.os; }, poll: function () { try { var P = club.predInfo?.(); return P && !P.fr ? P.poll : null; } catch (e) { return null; } },
      league: function () { if (!club.plCan?.()) return null; var L = club.plKick?.(); return L ? { L: L, rank: club.plRank?.(L) } : null; }, don0: function () { return !!cfg().don; }, plgOpen: function (w, p) { return dqPgOpen(w, p); }, plgEnd: function (hit) { return dqPgEnd(hit); },
      pred: function () { try { return !!(cfg().pred && club.predOpen?.()); } catch (e) { return false; } }
    }; return EV_API; }
  function evGo(k, a, b) { if (!C || !QUIET || C.rep) return; if (k === 'kick') try { if (club.plCan?.()) club.plKick?.(); } catch (e) { } try { if (!Y.fcEvt) { if (Y.loadMod && !evGo.ask) { evGo.ask = 1; setTimeout(function () { if (!Y.fcEvt) evGo.ask = 0; }, 20000); Y.loadMod('fcevt', function () { if (C && C.snap && C.snap.min <= 8) evGo('kick', k === 'kick' ? a : C.snap, k === 'kick' ? b : (Y.state && Y.state.data)); if (C && C.plPend) { var pp = C.plPend; C.plPend = null; evGo('plEnd', pp); } }); } if (k !== 'plEnd') return; }
    if (k === 'plEnd') { if (Y.fcEvt) Y.fcEvt.run(k, evApi(), a, b); else C.plPend = a; return; }
    Y.fcEvt.run(k, evApi(), a, b); } catch (e) { Y.diag('fanchat', e); } }
  var PX_API = null;
  function pxApi() { if (PX_API) return PX_API; var A = evApi(); PX_API = { C: A.C, pick: A.pick, say: A.say, cs: A.cs, os: A.os,
      blk: function (px, plain, ms) { if (C) sys('px', esc(plain), { raw: 1, px: px }, ms || 0); }, feed: function () { feed(); },
      pin: function () { pxPinPaint(); }, viewers: function () { return C ? C.viewers || 0 : 0; }, mood: function () { return C ? C.mood : 50; }, nick: function () { return cfg().nick; } }; return PX_API; }
  function pxGo(k, a, b) { if (!C || C.rep || IS_OV) return false; try { if (!Y.fcPlus) { if (Y.loadMod && !pxGo.ask) { pxGo.ask = 1; setTimeout(function () { if (!Y.fcPlus) pxGo.ask = 0; }, 20000); Y.loadMod('fcplus', function () { if (C && C.snap && C.snap.min <= 8) pxGo('kick', C.snap, Y.state && Y.state.data); }); } return false; }
    return !!Y.fcPlus.run(k, pxApi(), a, b); } catch (e) { Y.diag('fanchat', e); return false; } }
  // Achievement thresholds and cards.
  var ACH_T = [null, ['브론즈', 'I', 300], ['실버', 'II', 800], ['골드', 'III', 2000], ['플래티넘', 'IV', 5000], ['레전드', 'V', 12000]];
  var ACH = [
    ['sub', '📣', '구독 행진', '구독 알림', [10, 40, 120, 300, 800], '번'],
    ['view', '👀', '시청자 신기록', '최고 동시 시청자', [15000, 22000, 32000, 45000, 70000], '명'],
    ['coin', '🪙', 'Y코인 부자', '모은 ' + CUR.name, [50000, 200000, 600000, 1500000, 4000000], 'Y'],
    ['gift', '🎁', '후원 러시', '받은 후원 알림', [20, 100, 300, 800, 2000], '번'],
    ['gold', '✨', '큰손 등장', '골드 이상 후원', [3, 15, 40, 100, 250], '번'],
    ['leg', '👑', '레전더리', '레전더리 후원', [1, 3, 8, 20, 50], '번'],
    ['club', '💚', '팬클럽', '💚 이상 팬', [5, 15, 30, 60, 100], '명'],
    ['match', '🤝', '동행', '함께한 경기', [10, 50, 100, 200, 400], '경기'],
    ['win', '🏆', '승리 요정', '승리', [5, 25, 60, 120, 250], '승'],
    ['streak', '🔥', '연승 행진', '최고 연승', [3, 5, 8, 12, 16], '연승'],
    ['cs', '🧤', '클린시트', '무실점 경기', [3, 10, 25, 50, 100], '경기'],
    ['goals', '⚽', '골 잔치', '4골 이상 넣은 경기', [1, 3, 8, 15, 30], '경기'],
    ['final', '🏟️', '큰 무대', '결승 · 유럽 대회 승리', [1, 3, 6, 10, 20], '승'],
    ['chat', '💬', '수다방', '팬 채팅', [1000, 4000, 12000, 30000, 80000], '줄'],
    ['shop', '🛍', '수집가', '가진 꾸미기 아이템', [5, 15, 40, 80, 150], '개'],
    ['mgr', '🧠', '명장의 한 수', '감독 보너스', [1, 5, 15, 40, 100], '번'],
    ['card', '🃏', '카드 수집가', '모은 팬 카드', [1, 5, 15, 30, 60], '장'],
    ['dex', '📖', '카드 도감', '선수 카드 도감', [10, 25, 45, 70, 90], '%'],   // v520menu: the card album pays through the same steps
    ['deck', '🃏', '덱 마스터', '시즌 덱 최고 등급 (D·C·B·A·S)', [1, 2, 3, 4, 5], '단계']
  ];
  var ACH_H = [
    ['comeback', '🔄', '대역전극', '2골 차로 지다가 뒤집고 이기기', 2500],
    ['late', '⏱️', '극장골', '90분 이후 결승골로 이기기', 2000],
    ['ten', '🛡️', '10명의 기적', '퇴장을 당하고도 이기기', 2000],
    ['thrash', '💥', '대학살', '5골 차 이상으로 이기기', 2000],
    ['crazy', '🎢', '롤러코스터', '3-3 이상으로 비기기', 1500],
    ['oracle', '🔮', '예언자', '승부 예측 3번 연속 맞히기', 2500],
    ['nil', '😴', '노잼 축구', '0-0으로 비기기', 300],
    ['trophy', '🏆', '트로피를 들다', '대회에서 우승하기', 3000],
    ['hall', '🏛️', '덱 기록실 입성', '시즌 덱이 덱 기록실에 오르기', 1500],
    // YagoBet 도장 (6.0.9): a stamp + card only, never coins (pay 0)
    ['ybFirst', '🎫', 'YagoBet 첫 적중', 'YagoBet 한 장을 처음 다 맞히기', 0],
    ['ybBig', '🎰', '고배당 적중', 'YagoBet ×8 이상 한 장 다 맞히기', 0],
    ['ybRun', '🔥', 'YagoBet 3연속', 'YagoBet 3장 연속 다 맞히기', 0],
    ['ybPlus', '📈', '흑자 시즌', '한 시즌 YagoBet 5장 이상 걸고 손익 플러스', 0],
    ['ybRec', '🏅', '내 최고 배당', 'YagoBet 역대 최고 배당 적중 다시 쓰기', 0]
  ];
  var XG = [['웃픈', 300], ['희귀', 1000], ['영웅', 2500], ['전설', 6000], ['신화', 15000]];
  var ACH_X = [
    ['hat', '⚽', '해트트릭', '한 선수가 한 경기 3골', 0, 1], ['ast3', '🅰️', '어시트릭', '한 선수가 한 경기 도움 3개', 0, 1],
    ['two5', '💥', '5분 2골', '5분 안에 우리가 2골', 0, 1], ['eq90', '😮', '추가시간 동점골', '90분 이후 동점골', 0, 1],
    ['comeht', '🌗', '후반 대반격', '전반에 지다가 이기기', 0, 1], ['top', '👑', '선두 격파', '리그 1위 팀 이기기', 0, 1],
    ['bus', '🚌', '버스 세우기', '점유율 30% 이하로 이기기', 0, 1], ['gk2', '🗡️', '자이언트 킬링', '선발 몸값이 2배 넘는 상대 이기기', 0, 2], ['gk3', '⚔️', '다윗과 골리앗', '선발 몸값이 3배 넘는 상대 이기기', 0, 3], ['gk5', '🪨', '기적의 돌팔매', '선발 몸값이 5배 넘는 상대 이기기', 0, 4], ['b6half', '🦁', '빅6 사냥꾼', '한 시즌에 빅6 중 3팀 이기기', 0, 2, 1], ['b6all', '👑', '빅6 그랜드슬램', '한 시즌에 빅6 6팀 모두 이기기', 0, 4, 1], ['b6dbl', '🔁', '빅6 더블', '한 시즌에 빅6 팀을 홈·원정 모두 이기기', 0, 2], ['b6dbl3', '💪', '빅6 트리플 더블', '한 시즌에 빅6 3팀을 더블', 0, 3, 1], ['b6dblall', '🌌', '완전 정복', '한 시즌에 빅6 6팀 모두 더블', 0, 4, 1],
    ['classic', '🎩', '클래식 해트트릭', '한 하프에 다른 골 없이 한 선수가 연속 3골', 0, 2], ['flash', '⚡', '번개 해트트릭', '한 선수가 15분 안에 3골', 0, 2],
    ['poker', '🃏', '포트트릭', '한 선수가 한 경기 4골', 0, 2], ['duo', '🤝', '환상의 듀오', '같은 선수 도움으로 같은 선수가 3골', 0, 2],
    ['cb2', '🧱', '센터백 멀티골', '센터백이 한 경기 2골', 0, 2], ['vet', '👴', '베테랑의 품격', '35살 이상이 한 경기 2골', 0, 2],
    ['scorers5', '🎉', '골 나눠 먹기', '한 경기에 5명이 넘게 골', 0, 2], ['kick1', '⏱️', '킥오프 골', '1분 안에 골', 0, 2],
    ['giant', '🗡️', '거인 사냥', '리그 아래쪽 반에서 1위 팀 이기기', 0, 2], ['away5', '✈️', '원정 대학살', '원정에서 5골 차 이상 이기기', 0, 2],
    ['tiki', '🎼', '티키타카', '점유율 75% 이상에 4골 이상', 0, 2], ['snipe', '🎯', '저격수', '슈팅 3개 이하로 이기기', 0, 2],
    ['xgthief', '🦹', 'xG 도둑', 'xG가 1.5 넘게 적은데 이기기', 0, 2], ['run8', '🔥', '8연승', '리그 8연승', 0, 2, 1],
    ['five', '✋', '파이브 스타', '한 선수가 한 경기 5골', 0, 3], ['ast4', '🎁', '도움 장인', '한 선수가 한 경기 도움 4개', 0, 3],
    ['hatast', '🌟', '혼자 다 했다', '한 선수가 3골 3도움', 0, 3], ['subhat', '🦸', '슈퍼 서브 해트트릭', '교체로 들어온 선수가 3골', 0, 3],
    ['gk', '🧤', '골키퍼 골', '골키퍼가 골', 0, 3], ['teen', '👶', '10대 해트트릭', '19살 이하가 3골', 0, 3],
    ['perf10', '💯', '평점 10', '평점 10.0 선수', 0, 3], ['pen3', '🥅', '페널티 해트트릭', '한 선수가 PK로만 3골', 0, 3],
    ['both90', '🎢', '추가시간의 기적', '90분 이후 동점골에 역전골까지', 0, 3], ['come3', '🔄', '3골 차 역전승', '3골 차로 지다가 이기기', 0, 3],
    ['nine', '🛡️', '9명의 벽', '2명 퇴장당하고 무실점', 0, 3], ['thr7', '🏹', '7골 차 대승', '7골 차 이상으로 이기기', 0, 3],
    ['unb20', '🧱', '20경기 무패', '리그 20경기 연속 무패', 0, 3, 1], ['gf100', '💣', '리그 100골', '한 시즌 리그 100골', 0, 3, 1], ['boot30', '🥾', '30골 스트라이커', '한 선수가 시즌 30골', 0, 3, 1],
    ['dhat', '👑', '더블 해트트릭', '한 선수가 한 경기 6골', 0, 4], ['ten10', '🔟', '두 자릿수', '한 경기 10골 이상', 0, 4],
    ['run15', '☄️', '15연승', '리그 15연승', 0, 4, 1], ['pts100', '💯', '승점 100', '한 시즌 승점 100', 0, 4, 1], ['invin', '🏰', '무패 우승', '리그 한 시즌 무패', 0, 4, 1],
    ['hammer', '😵', '참사', '5골 차 이상으로 지기', 0, 0], ['post', '🥅', '골대 저주', '슈팅 20개 넘게 쏘고 0골', 0, 0], ['xgcurse', '📉', 'xG의 배신', 'xG 3 넘는데 0골', 0, 0],
    ['engine', '🤖', '매치 엔진의 장난', 'xG 2 넘게 앞서고 지기', 0, 0], ['oneshot', '🎯', '한 방에 훅', '상대 슈팅 1개에 지기', 0, 0],
    ['red5', '🟥', '5분 퇴장', '5분 안에 우리 선수 퇴장', 0, 0], ['bottle', '🫠', '3골 리드 증발', '3골 앞서다가 못 이기기', 0, 0],
    ['posstrap', '🌀', '점유율의 함정', '점유율 70% 넘는데 지기', 0, 0], ['og', '🙃', '자책골', '우리 선수 자책골', 0, 0],
    ['ogboth', '🥁', '북 치고 장구 치고', '한 선수가 골도 넣고 자책골도', 0, 0], ['lategc', '⌛', '추가시간 단골손님', '한 시즌 90분 이후 실점 3번', 0, 0, 1],
    ['nil3', '😪', '노잼 3연속', '0-0 세 경기 연속', 0, 0], ['lose5', '🌧️', '바닥은 어디', '5연패 (위로금)', 0, 0], ['winless10', '🕳️', '10경기 무승', '10경기 연속 못 이기기 (위로금)', 0, 0]
  ];
  ACH_X.forEach(function (h) { h[4] = XG[h[5]][1]; });
  var FEAT_UP = { poker: 'hat', five: 'poker', dhat: 'five', ast4: 'ast3', hatast: 'hat', run15: 'run8', both90: 'eq90', come3: 'comeht', giant: 'top', ogboth: 'og', gk3: 'gk2', gk5: 'gk3', b6all: 'b6half', b6dbl3: 'b6dbl', b6dblall: 'b6dbl3' };
  function featCheck(s) {
    var d = Y.state && Y.state.data; if (!d || !s) return; var mh = !!s.mh, got = {}, who = {}, hit = function (k, w) { got[k] = 1; if (w && !who[k]) who[k] = w; };   // fh-card-v1: who did it
    var S = Y.mcStore ? (Y.state.mcS || Y.mcStore(d)) : null, ev = (S && S.live && S.live.ev || []).slice();
    var G = ev.filter(function (e) { return e.k === 'goal' && e.t != null; }).sort(function (a, b) { return a.t - b.t; });
    var men = s.men || [], sq = d.squad || [], sqOf = function (n) { return sq.filter(function (p) { return p.name === n; })[0] || {}; }, ourN = {}; men.forEach(function (p) { ourN[p.name] = 1; });
    var ours = G.filter(function (e) { return !!e.home === mh; }), theirs = G.filter(function (e) { return !!e.home !== mh; });
    var dU = s.us - s.ts, win = dU > 0, loss = dU < 0;
    men.forEach(function (p) { var g = p.goals || 0, a = p.assists || 0, q = sqOf(p.name), pos = String(q.pos || p.pos || ''), age = +q.age || 0, w = p.name;
      if (g >= 3) hit('hat', w); if (g >= 4) hit('poker', w); if (g >= 5) hit('five', w); if (g >= 6) hit('dhat', w);
      if (a >= 3) hit('ast3', w); if (a >= 4) hit('ast4', w); if (g >= 3 && a >= 3) hit('hatast', w);
      if (g >= 3 && p.on != null && p.on > 0) hit('subhat', w); if (g >= 1 && (/^GK/.test(pos) || q.keeper)) hit('gk', w);
      if (g >= 2 && /^(CB|DC|D\(C\))/.test(pos)) hit('cb2', w); if (g >= 3 && age && age <= 19) hit('teen', w); if (g >= 2 && age >= 35) hit('vet', w);
      if (p.rating != null && +p.rating >= 10) hit('perf10', w); });
    var by = {}; ours.forEach(function (e) { if (e.og || !e.who) return; (by[e.who] = by[e.who] || []).push(e); });
    Object.keys(by).forEach(function (n) { var L = by[n]; for (var i = 0; i + 2 < L.length; i++) if (L[i + 2].t - L[i].t <= 15) hit('flash', n);
      if (L.filter(function (e) { return e.pen; }).length >= 3) hit('pen3', n);
      var pr = {}; L.forEach(function (e) { if (e.ast) { pr[e.ast] = (pr[e.ast] || 0) + 1; if (pr[e.ast] >= 3) hit('duo', n); } }); });
    if (Object.keys(by).length >= 5) hit('scorers5');
    for (var i = 0; i + 2 < G.length; i++) { var a3 = G.slice(i, i + 3); if (a3.every(function (e) { return !!e.home === mh && !e.og && e.who && e.who === a3[0].who; }) && (a3[2].t <= 45 || a3[0].t > 45)) hit('classic', a3[0].who); }
    for (var j = 0; j + 1 < ours.length; j++) if (ours[j + 1].t - ours[j].t <= 5) hit('two5');
    if (ours.some(function (e) { return e.t <= 1; })) hit('kick1');
    // the score as it went
    var u = 0, t = 0, eq = 0, htU = 0, htT = 0; G.forEach(function (e) { var mine = !!e.home === mh; if (mine) u++; else t++; if (e.t <= 45) { if (mine) htU++; else htT++; }
      if (mine && e.t >= 90 && u === t) { hit('eq90'); eq = 1; } if (mine && e.t >= 90 && u === t + 1 && eq) hit('both90'); });
    if (win && htU < htT) hit('comeht'); if (win && (C.low || 0) <= -3) hit('come3');
    var ogs = theirs.filter(function (e) { return e.og && ourN[e.who]; }); if (ogs.length) hit('og'); if (ogs.some(function (e) { return by[e.who]; })) hit('ogboth');
    var reds = ev.filter(function (e) { return e.k === 'red' && !!e.home === mh; }); if ((reds.length || (C.redU ? 1 : 0)) >= 2 && !s.ts) hit('nine'); if (reds.some(function (e) { return e.t != null && e.t <= 5; })) hit('red5');
    if (dU >= 7) hit('thr7'); if (s.us >= 10) hit('ten10'); if (dU >= 5 && C.home === false) hit('away5');
    var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], op = T.filter(function (r) { return !r.mine && (shortName(r.team) === C.ctx.os || r.team === C.ctx.os); })[0];
    if (win && op && op.pos === 1) { hit('top'); if (me && me.pos > T.length / 2) hit('giant'); }
    var poss = s.poss, sh = s.sh, xg = s.xg, ox = s.oxg;
    var b6 = win ? big6Opp() : null; if (b6) { var st6 = achSt(), sea6 = String(d.season || '').slice(0, 9); if (st6.b6s !== sea6) { st6.b6s = sea6; st6.b6w = {}; } st6.b6w[b6.team] = 1; var n6 = b6.all.filter(function (t) { return st6.b6w[t]; }).length; if (n6 >= 3) hit('b6half'); if (n6 >= 6) hit('b6all'); if (C.b6dbl) { hit('b6dbl'); var dd = (st6.b6d || {}), nd = b6.all.filter(function (t) { return dd[t] && dd[t].h && dd[t].a; }).length; if (nd >= 3) hit('b6dbl3'); if (nd >= 6) hit('b6dblall'); } }
    var xr = win ? xiRatio(s) : 0; if (xr >= 2) hit('gk2'); if (xr >= 3) hit('gk3'); if (xr >= 5) hit('gk5'); if (got.gk5) delete got.gk2;
    if (win && poss != null && poss <= 30) hit('bus'); if (poss != null && poss >= 75 && s.us >= 4) hit('tiki'); if (win && sh && sh <= 3) hit('snipe');
    if (win && xg != null && ox != null && ox - xg > 1.5) hit('xgthief');
    if (dU <= -5) hit('hammer'); if (sh >= 20 && !s.us) hit('post'); if (xg != null && xg > 3 && !s.us) hit('xgcurse');
    if (loss && xg != null && ox != null && xg - ox > 2) hit('engine'); if (loss && s.osh != null && s.osh <= 1) hit('oneshot');
    if (!win && (C.high || 0) >= 3) hit('bottle'); if (loss && poss != null && poss > 70) hit('posstrap');
    // runs and the season
    var st = achSt(), sea = String(d.season || '').slice(0, 9) || '시즌'; if (st.xs !== sea) { st.xs = sea; st.lgc = 0; }
    st.lgc = (st.lgc || 0) + theirs.filter(function (e) { return e.t >= 90; }).length; if (st.lgc >= 3) hit('lategc');
    st.nilR = !s.us && !s.ts ? (st.nilR || 0) + 1 : 0; if (st.nilR >= 3) hit('nil3');
    st.lR = loss ? (st.lR || 0) + 1 : 0; if (st.lR >= 5) hit('lose5'); st.wlR = win ? 0 : (st.wlR || 0) + 1; if (st.wlR >= 10) hit('winless10');
    var ss = d.status || {}; if ((ss.winRun || 0) >= 8) hit('run8'); if ((ss.winRun || 0) >= 15) hit('run15'); if ((ss.unbeatenRun || 0) >= 20) hit('unb20');
    if ((ss.points || 0) >= 100) hit('pts100'); if ((ss.goalsFor || 0) >= 100) hit('gf100'); if (sq.some(function (p) { return (p.goals || 0) >= 30; })) hit('boot30');
    if ((ss.remaining === 0 || (ss.size && ss.played >= (ss.size - 1) * 2)) && ss.played >= 20 && !ss.lost) hit('invin');
    Object.keys(FEAT_UP).forEach(function (k) { if (got[k]) delete got[FEAT_UP[k]]; }); if (got.dhat || got.five || got.poker) delete got.hat; if (got.hatast) delete got.ast3; if (got.both90) delete got.eq90;
    var gr = function (k) { var h = ACH_X.filter(function (x) { return x[0] === k; })[0]; return h ? h[5] || 0.5 : 0; }, ks = Object.keys(got).sort(function (a, b) { return gr(b) - gr(a); }); ks.slice(0, 4).forEach(function (k, i) { setTimeout(function () { achHidden(k); }, 14000 + i * 7500); });
    ks.who = who; return ks;
  }
  function fhSave(s, ks) { try { var d = Y.state && Y.state.data; if (!d || !s || !ks || !ks.length || noPay()) return; var best = null;
    ks.forEach(function (k) { var h = ACH_X.filter(function (x) { return x[0] === k; })[0]; if (!h || (h[5] || 0) < 2 || h[6]) return; if (!best || h[5] > best[5]) best = h; }); if (!best) return;
    var key = 'yagobi.feathero.' + (d.career || d.club || ''), L = Y.loadJson(key, []), gd = String((C && C.id) || '').split('|')[0].slice(0, 10), id = gd + '|' + best[0]; if (!Array.isArray(L)) L = []; if (!gd || L.some(function (r) { return r && r.id === id; })) return;
    L.unshift({ id: id, gd: gd, sc: s.us + '-' + s.ts, opp: (C && C.ctx && C.ctx.os) || '', k: best[0], ico: best[1], nm: best[2], gr: best[5], who: (ks.who || {})[best[0]] || '', club: d.club || '' }); if (L.length > 30) L.length = 30; Y.saveJson(key, L); } catch (e) { } }
  function achHidden(k) {
    if (noPay()) return;
    var s = shop(); if (!s) return; achSt(); var A = s.ach; A.hid = A.hid || {}; A.hcnt = A.hcnt || {}; A.hsea = A.hsea || {}; var h = ACH_H.concat(ACH_X).filter(function (x) { return x[0] === k; })[0], isX = ACH_X.indexOf(h) >= 0; if (!h) return;
    // jacob: the first time pays in full; again later pays 25%, at most 5 times a season each
    var again = !!A.hid[k], sea = String((Y.state && Y.state.data && Y.state.data.season) || '').slice(0, 9) || '시즌', sk = sea + '|' + k;
    if (h[6]) { if (A.hsea[sk + '!']) return; A.hsea[sk + '!'] = 1; }
    A.hcnt[k] = (A.hcnt[k] || (again ? 1 : 0)) + 1; if (!again) A.hid[k] = Date.now();

    try { var dS = (Y.state && Y.state.data) || {}, g0 = (dS.recent || [])[0] || {}, lm = dS.liveMatch && dS.liveMatch.match, gdS = String((lm && lm.date) || g0.date || dS.gameDate || '').slice(0, 10);
      A.hm = A.hm || {}; var HM = A.hm[sea] = A.hm[sea] || []; HM.push({ k: k, ic: h[1], nm: h[2], x: isX ? (h[5] || 0) + 1 : 0, gd: gdS, opp: String((lm ? (lm.home === dS.club ? lm.away : lm.home) : g0.opp) || '').slice(0, 30), n: A.hcnt[k] }); if (HM.length > 40) HM.splice(0, HM.length - 40); } catch (eHm) { }
    var base = Math.max(1000, Math.round(h[4] * 100 * Math.max(0.4, Math.min(1, shPerMatch() / 300000)) / 1000) * 1000), pay = 0;
    if (h[4] === 0 && !isX) base = 0;   // YagoBet 도장: no coins
    if (!again) pay = base; else if (base && (A.hsea[sk] || 0) < 5) { A.hsea[sk] = (A.hsea[sk] || 0) + 1; pay = Math.max(1000, Math.round(base * 0.25 / 1000) * 1000); }
    if (!again && C) coinEvent(C.id,function () { return {k:isX && h[5]>=3?'bigach':'ach',who:h[2],line:'숨은 업적 달성',n:Math.round(pay/CUR.per),key:'hidden/'+k}; });
    A.paid = (A.paid || 0) + pay; s.earned += pay; if (!again) A.fresh = (A.fresh || 0) + 1; fcSave(true);
    try { cardAdd('hid', h[1], h[2], h[3] + (again ? ' · ' + A.hcnt[k] + '회째' : '')); } catch (e) { }
    if (C && !QUIET) { C.alq = C.alq || []; C.alq.push({ ach: { icon: h[1], name: h[2] + (again ? ' ×' + A.hcnt[k] : ''), t: isX ? Math.max(2, Math.min(5, h[5] + 1)) : 4, hid: isX ? 0 : 1, lab: (isX ? (h[5] ? '🏆 ' + XG[h[5]][0] + ' 도전 업적' : '😂 웃픈 업적') : '') + (again ? (isX ? ' · ' : '🔁 ') + A.hcnt[k] + '회 달성' : ''), pay: pay, txt: h[3] + (again && !pay ? ' · 이번 시즌 보상은 다 받았어요' : '') }, at: Date.now() });
      (isX && !h[5] ? ['ㅋㅋㅋㅋㅋ 이게 업적이냐', '웃프다 진짜', h[2] + ' ㅋㅋㅋㅋ', '코인이라도 받자 ㅠ', '눈물의 보상금 ㅋㅋ', '박제 ㅋㅋㅋ'] : isX ? ['ㄷㄷㄷ ' + h[2], '이걸 해내네', '도전 업적 깼다!!', '박제 가자', 'ㅊㅊㅊ', '레전드 경기'] : ['숨겨진 업적 ㄷㄷ', '이런 것도 있었어?', h[2] + ' ㅋㅋㅋ', '박제 가자', 'ㅊㅊㅊ']).forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w && chance(0.8)) C.q.push({ at: Date.now() + 1500 + i * rint(600, 1200), who: w, tpl: tx, x: {}, echo: 1 }); }); C.q.sort(function (x, y) { return x.at - y.at; }); }
  }
  function mgrPay(f, icon, name, txt, lines) {
    if (noPay() || QUIET) return;
    if (!C) return; C.mgrN = C.mgrN || 0; if (C.mgrN >= 3) return; C.mgrN++;
    var s = shop(), pay = Math.max(1000, Math.round(shPerMatch() * f / 1000) * 1000); s.earned += pay; achAdd('mgr', 1); fcSave(true);
    C.alq = C.alq || []; C.alq.push({ ach: { icon: icon, name: name, t: 3, lab: '🧠 감독 보너스', pay: pay, txt: txt }, at: Date.now() });
    lines.forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w && (i < 2 || chance(0.6))) C.q.push({ at: Date.now() + 2500 + i * rint(600, 1300), who: w, tpl: tx, x: {}, echo: 1 }); });
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function mgrTick() {
    if (!C || !C.snap) return; var sn = C.snap;
    // a goal of ours: was the scorer or the maker a man the manager sent on?
    var gk = sn.us + '|' + (sn.g || '') + '|' + (sn.a || '');
    if (!C.over && sn.us > 0 && sn.g && C.mgrG !== gk) { var first = C.mgrG === undefined; C.mgrG = gk; if (!first) {
      var on = {}; (sn.men || []).forEach(function (p) { if (p.on != null && p.on > 0 && p.name) on[last(p.name)] = 1; }); C.mgrDone = C.mgrDone || {};
      if (on[sn.g] && !C.mgrDone['g' + sn.g]) { C.mgrDone['g' + sn.g] = 1; mgrPay(0.08, '🎯', '교체 적중!', sn.g + ' 투입 → 골', ['감독님 교체 미쳤다', '용병술 ㄷㄷㄷ', '이게 감독이지', sn.g + ' 넣은 사람 누구냐 ㅋㅋ 감독님이요']); }
      else if (sn.a && on[sn.a] && !C.mgrDone['a' + sn.a]) { C.mgrDone['a' + sn.a] = 1; mgrPay(0.05, '🎯', '교체 적중!', sn.a + ' 투입 → 도움', ['교체 들어온 ' + sn.a + ' 도움 ㄷㄷ', '감독님 촉 좋다', '용병술 인정']); } } }
    // events from the half-time / team-talk screen (the subs work writes them)
    try { var EV = Y.loadJson('yagobi.mgrev', []) || [], s = shop(), since = s.mgrAt || C.startAt || 0;
      EV.forEach(function (e) { if (!e || !(e.at > since) || e.at < Date.now() - 600000) return; s.mgrAt = Math.max(s.mgrAt || 0, e.at);
        if (e.k === 'talk' && e.good) mgrPay(0.06, '🔥', '라커룸 버프!', e.txt || '선수들 사기가 올랐어요', (books().extra.talk || NEUTRAL));
        else if (e.k === 'halftime' && e.good) mgrPay(/대역전/.test(e.txt || '') ? 0.1 : 0.07, '🔁', '하프타임 용병술!', e.txt || '하프타임 뒤 경기를 뒤집었어요', (books().extra.half || NEUTRAL));
        else if (e.k === 'sub' && e.good) mgrPay(0.04, '🔄', '교체 성공!', e.txt || '바꿔 넣은 선수가 더 잘했어요', (books().extra.sub || NEUTRAL));
        else if (e.k === 'tweak' && e.good) mgrPay(0.05, '🧩', '전술 적중!', e.txt || '바꾼 전술이 통했어요', (books().extra.tactic || NEUTRAL)); }); } catch (e) { }
  }
  function cardAdd(kind, icon, title, sub, quote) {
    var s = shop(); if (!s || !C) return; s.cards = s.cards || []; var sn = C.snap || {};
    var lines = C.msgs.filter(function (x) { return x.who && !x.sys; }).slice(-5).map(function (x) { return { n: x.who.nick, t: String(x.html || '').replace(/<[^>]+>/g, '').slice(0, 60) }; });
    var c = { no: (s.cardN = (s.cardN || 0) + 1), kind: kind, icon: icon, title: title, sub: sub || '', quote: quote ? String(quote).replace(/<[^>]+>/g, '').slice(0, 50) : '', opp: C.ctx.os, sc: (sn.us || 0) + '-' + (sn.ts || 0), min: sn.min || 0, day: String(C.id || '').split('|')[0].slice(0, 10), lines: lines };
    s.cards.unshift(c); if (s.cards.length > 80) s.cards.length = 80; achAdd('card', 1); fcSave(true);
    sys('mod', '🃏 명장면 카드 #' + c.no + ' 「' + esc(title) + '」 저장! <button type="button" class="fc-plink" data-fctab="hl">명장면 탭에서 보기</button>', { raw: 1 }, 2500);
  }
  function cardHtml(c, big) {
    return '<div class="fcd k-' + c.kind + (big ? ' big' : '') + '" tabindex="0"><div class="fcd-in"><div class="fcd-f"><div class="fcd-tp"><span>' + ({ leg: 'LEGENDARY', hid: '숨겨진 업적', mom: '팬 선정 MOM', hat: '해트트릭', fin: '결승' }[c.kind] || '명장면') + '</span><span>#' + c.no + '</span></div><i class="fcd-ic">' + c.icon + '</i><b>' + esc(c.title) + '</b><small>' + esc(c.sub) + '</small>' + (c.quote ? '<q>' + esc(c.quote) + '</q>' : '') + '<div class="fcd-ft"><span>' + (c.opp ? 'vs ' + esc(c.opp) + ' · ' + esc(c.sc) : '🏆 트로피') + '</span><span>' + (c.min ? c.min + '\'' : esc(c.day)) + '</span></div></div>'
      + '<div class="fcd-b"><small>그때 채팅</small>' + (c.lines || []).map(function (l) { return '<p><b>' + esc(l.n) + '</b> ' + esc(l.t) + '</p>'; }).join('') + '<div class="fcd-ft"><span>' + esc(c.day) + '</span><span>뒤집기</span></div></div></div></div>';
  }
  function cardsStrip() {
    var s = shop(), L = (s && s.cards) || []; if (!L.length) return '<div class="fcd-empty">🃏 팬 카드 · 레전더리 후원, 숨겨진 업적, 해트트릭, 팬 선정 MOM 같은 순간이 카드로 남아요</div>';
    return '<div class="fcd-wrap"><div class="fcd-hd">🃏 팬 카드 <small>' + L.length + '장 · 카드에 올리면 뒷면(그때 채팅)</small></div><div class="fcd-row">' + L.slice(0, 12).map(function (c) { return cardHtml(c); }).join('') + '</div></div>';
  }
  function momVote(sn) {
    if (!C || C.voted || C.so || (C.post && Date.now() >= C.overAt + 39000)) return; C.voted = 1; var men = (sn.men || []).filter(function (p) { return p.name && p.rating; }); if (men.length < 3) return;
    var sc = men.map(function (p) { var v = (+p.rating || 6) + (p.goals || 0) * 1.1 + (p.assists || 0) * 0.6 + Math.random() * 0.7; return { p: p, v: v }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    var wsum = 0; sc.forEach(function (x) { x.w = Math.exp(x.v * 0.9); wsum += x.w; }); var pct = sc.map(function (x) { return Math.round(x.w / wsum * 100); }); pct[0] += 100 - pct.reduce(function (a, b) { return a + b; }, 0);
    var byR = men.slice().sort(function (a, b) { return b.rating - a.rating; }), rRank = function (p) { return byR.indexOf(p) + 1; };
    var votes = Math.round(C.viewers * (0.15 + Math.random() * 0.12)), top = sc[0].p, rTop = byR[0];
    var verdict = top === rTop ? '👍 팬과 평점이 같은 선수를 골랐어요.' : '🤔 팬과 평점이 엇갈렸어요. ' + esc(last(rTop.name)) + '은(는) 평점 1위인데 팬 투표는 ' + (sc.map(function (x) { return x.p; }).indexOf(rTop) + 1 || '5+') + '위예요.';
    var rc = function (r) { return r >= 7.5 ? 'g' : r >= 6.8 ? 'y' : 'r'; };
    var html = '<div class="fc-vote"><div class="fv-h">🗳️ 팬이 뽑은 오늘의 MOM <small>' + votes.toLocaleString('ko-KR') + '표</small></div><div class="fv-hh"><span></span><span>선수</span><span>팬</span><span>평점</span></div>' + sc.map(function (x, i) { var p = x.p, ic = (p.goals ? new Array(Math.min(3, p.goals) + 1).join('⚽') : '') + (p.assists ? '👟' : '');
      return '<div class="fv-r' + (i ? '' : ' top') + '"><i>' + (i + 1) + '</i><div class="fv-b"><u style="width:' + pct[i] + '%"></u><span>' + esc(last(p.name)) + ' ' + ic + '</span></div><em>' + pct[i] + '%</em><b class="fv-rt ' + rc(p.rating) + '">' + (+p.rating).toFixed(1) + '</b></div>'; }).join('') + '<div class="fv-v">' + verdict + '</div></div>';
    C.msgs.push({ sys: 'vote', html: html, at: Date.now(), t: sn.min || 90, id: C.mid = (C.mid || 0) + 1 }); feed(); paint();
    var s = shop(); if (s) { s.momLog = s.momLog || []; s.momLog.unshift({ day: String(C.id || '').split('|')[0].slice(0, 10), opp: C.ctx.os, name: last(top.name), pct: pct[0], rt: top.rating }); if (s.momLog.length > 60) s.momLog.length = 60; s.momCnt = s.momCnt || {}; s.momCnt[top.name] = (s.momCnt[top.name] || 0) + 1; fcSave(true); }
    var tn = last(top.name), L2 = top === rTop ? [tn + ' MOM 인정', '이견 없음 ㅋㅋ', tn + ' 오늘 미쳤다'] : [tn + ' 1등 ㅋㅋ 역시', last(rTop.name) + ' 평점 1위인데 ㅠ 숨은 MVP', '평점이랑 팬심은 다르지 ㅋㅋ'];
    L2.forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 1500 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); C.q.sort(function (a, b) { return a.at - b.at; });
    if (pct[0] >= 55) { try { cardAdd('mom', '🗳️', tn, '팬 투표 ' + pct[0] + '% · 평점 ' + (+top.rating).toFixed(1)); } catch (e) { } }
  }
  function momStart(sn) {
    if (!C || C.so) return; var men = (sn.men || []).filter(function (p) { return p.name && p.rating; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 4); if (men.length < 3) return;
    sys('mod', '🗳️ 오늘의 MOM 투표 시작! 채팅에 이름을 쳐 주세요 (20초)', {}, 0);
    for (var i = 0; i < 9; i++) { var p = men[Math.min(men.length - 1, Math.floor(Math.pow(Math.random(), 1.6) * men.length))], w = pickChatter(chance(0.5) ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 1200 + i * rint(1200, 2000), who: w, tpl: rnd(['MOM ' + last(p.name), last(p.name), last(p.name) + ' 1표', last(p.name) + ' 말고 누가 있냐', 'MOM은 ' + last(p.name) + '지']), x: {}, echo: 1 }); }
    C.q.sort(function (a, b) { return a.at - b.at; }); var room = C; setTimeout(function () { try { if (C === room) momVote(C.snap || sn); } catch (e) { Y.diag('fanchat', e); } }, 22000);
  }
  function memBuild() {
    if (!hasBook()) { C.waitMem = true; return []; }
    return books().memBuild(C, shop, last);
  }
  function regKick(d, m, mh) {
    if (!FC || !C) return; var men = ((mh ? m.hMen : m.aMen) || []).slice(0, 11).map(function (p) { return p.name; }), sq = {}; (d.squad || []).forEach(function (p) { if (p.name) sq[last(p.name)] = 1; });
    var regs = C.roster.filter(function (w) { var f = FC.fans[w.nick]; return !w.staff && w.per !== 'rival' && f && (f.n || 0) >= 5; }), out = [];
    regs.forEach(function (w) { var f = FC.fans[w.nick], fv = f.fav; if (!fv) return;
      if (!sq[fv] && (d.squad || []).length > 11) { f.sulk = (f.sulk || 0) + 1; if (f.sulk >= 3 && men.length) { var nf = last(rnd(men)); out.push({ who: w.nick, t: fv + ' 잊고 이제 ' + nf + ' 응원함' }); f.exFav = fv; f.fav = nf; f.sulk = 0; } else out.push({ who: w.nick, t: fv + ' 보낸 거 아직 용서 못 함' }); return; }
      if (men.some(function (n) { return last(n) === fv; })) { if (chance(0.45)) out.push({ who: w.nick, t: '내 최애 ' + fv + ' 선발이다 간다' }); }
      else if (men.length >= 11 && chance(0.5)) out.push({ who: w.nick, t: fv + ' 오늘도 벤치냐… 감독님 왜요' });
      if (f.plast && f.plast.id !== C.id) { var pl = f.plast; out.push({ who: w.nick, t: pl.hit === 2 ? '지난 경기 ' + pl.a + '-' + pl.b + ' 맞힌 사람 나임' : pl.hit ? '지난번 결과는 맞혔지 스코어는 아깝' : '지난번 예측 틀려서 오늘은 겸손하게 봄' }); delete f.plast; }
    });
    try { var P = Y.pressAll && Y.pressAll(d), pe = P && (P.list || []).filter(function (e) { return e.done && e.club === d.club && e.date && Math.abs(Y.daysBetween ? Y.daysBetween(e.date, d.gameDate) : 0) <= 10; }).pop();
      if (pe && regs.length) out.push({ who: rnd(regs).nick, t: { bold: '회견 때 그 자신감 오늘 보여주셈', provoke: '회견에서 도발했으면 이겨야지', humble: '감독님 회견 너무 겸손했음 ㅋㅋ', joke: '회견 농담 웃겼음 오늘도 웃자', dodge: '회견에서 말 아끼던데 뭐 있음?' }[pe.tone] || '회견 봤음 오늘 기대함' }); } catch (e) { }
    out.sort(function () { return Math.random() - 0.5; }); C.mem = out.slice(0, 2).concat(C.mem || []);
    // one regular calls the score; shown 20 s in, settled by regSettle
    var pr = regs.filter(function (w) { return w.per === 'prophet'; })[0] || regs[0]; if (!pr) return;
    var a = rint(0, 3), b = rint(0, 2); if (FC.fans[pr.nick].per === 'doom' && a > b) { var t0 = a; a = b; b = t0; }
    C.rpred = { nick: pr.nick, a: a, b: b }; C.q.push({ at: Date.now() + 20000, who: pr, tpl: '오늘 ' + a + '-' + b + ' 박제함 나중에 봐라', x: {}, mem: 1 });
  }
  function regSettle(s) {
    var P = C && C.rpred, f = P && FC && FC.fans[P.nick]; if (!f || C.over) return;
    var hit = P.a === s.us && P.b === s.ts ? 2 : (P.a > P.b) - (P.a < P.b) === (s.us > s.ts) - (s.us < s.ts) ? 1 : 0;
    f.pn = (f.pn || 0) + 1; if (hit === 2) f.ph = (f.ph || 0) + 1; f.plast = { id: C.id, a: P.a, b: P.b, hit: hit };
    if (hit === 2) { var w = C.roster.filter(function (x) { return x.nick === P.nick; })[0]; if (w) C.q.push({ at: Date.now() + 7000, who: w, tpl: P.a + '-' + P.b + ' 박제한 거 보셨죠 ㅋㅋ', x: {}, mem: 1 }); }
  }
  function memSay() {
    if (C && !C.over && C.waitMem && hasBook()) {
      C.waitMem = false;
      C.mem = (C.mem || []).concat(memBuild());
    }
    if (!C || C.over || !C.mem || !C.mem.length || (C.memN || 0) >= 4) return; var now = Date.now(); if (now < (C.memAt || 0)) return;
    var regs = C.roster.filter(function (w) { var f = FC && FC.fans[w.nick]; return !w.staff && f && (f.n || 0) >= 8; }); if (!regs.length) return;
    var line = C.mem.shift(), w = line && line.who ? C.roster.filter(function (x) { return x.nick === line.who; })[0] || rnd(regs) : rnd(regs), f = FC.fans[w.nick]; if (line && line.t) line = line.t;
    if ((f.n || 0) >= 30 && chance(0.35) && !C.memSelf) { C.memSelf = 1; C.mem.unshift(line); line = '나 이 채팅 ' + f.n + '경기째 개근 중' + (f.since ? ' (' + f.since + '부터)' : ''); }
    C.q.push({ at: now, who: w, tpl: line, x: {}, mem: 1 }); C.memN = (C.memN || 0) + 1; C.memAt = now + rint(150000, 300000);
  }
  var RS_AT = 0;
  function resSync(d, wDate) { try { var A = achSt(); if (!A || !d) return; A.resW = A.resW || {}; if (wDate) A.resW[wDate] = 1;
    var L = (d.recent || []).filter(function (r) { return r && r.date && r.res && !(window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(r.comp) : /친선|friendl/i.test(String(r.comp || ''))); }).map(function (r) { return { d: String(r.date).slice(0, 10), res: String(r.res).toUpperCase() }; }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
    if (!L.length) return; if (A.resD == null) { A.resD = L[L.length - 1].d; return; }
    var c = FC && FC.ch;
    L.forEach(function (r) { if (r.d <= A.resD) return; A.resD = r.d; if (A.resW[r.d]) return;
      if (r.res === 'W') { A.run = (A.run || 0) + 1; if (A.run > (A.streak || 0)) A.streak = A.run; if (c) c.lr = 0; } else { A.run = 0; if (c) c.lr = r.res === 'L' ? (c.lr || 0) + 1 : 0; } });
    var ks = Object.keys(A.resW).sort(); while (ks.length > 30) delete A.resW[ks.shift()]; } catch (e) { } }
  function achSt() { var s = shop(); if (!s) return null; s.ach = s.ach || { st: {}, got: {}, paid: 0 }; return s.ach.st; }
  function achAdd(k, n) { var st = achSt(); if (st) st[k] = (st[k] || 0) + (n || 1); }
  function achVal(k) {
    var s = shop(), st = achSt() || {};
    if (k === 'coin') { var t = 0; Object.keys(s.sea || {}).forEach(function (x) { t += s.sea[x] || 0; }); return t; }
    if (k === 'club') { var n = 0, FF = FC && FC.fans || {}; Object.keys(FF).forEach(function (x) { if ((FF[x].don || 0) >= 10000) n++; }); return n; }
    if (k === 'shop') return Object.keys(s.own || {}).length;
    if (k === 'dex' || k === 'deck') { try { var ci = Y.collect && Y.collect(); return ci ? ci[k] || 0 : 0; } catch (e) { return 0; } }
    return st[k] || 0;
  }
  function achPay(t) { var k = Math.max(0.4, Math.min(1, shPerMatch() / 300000)); return Math.max(1000, Math.round(ACH_T[t][2] * 100 * k / 1000) * 1000); }
  function achLevel(a) { var v = achVal(a[0]), t = 0; a[4].forEach(function (x, i) { if (v >= (a[0] === 'coin' ? x * 100 : x)) t = i + 1; }); return t; }
  function achFmt(a, x) { return a[0] === 'coin' ? won(x * 100) : (x >= 10000 ? (Math.round(x / 1000) / 10) + '만' : x.toLocaleString('ko-KR')) + a[5]; }
  function tyTro() { var d = Y.state && Y.state.data, n = 0; ((d && d.careerSeasons) || []).forEach(function (x) { var t = x && x.trophies; if (Array.isArray(t)) n += t.length; else if (t) n += String(t).split(/[,·/]/).filter(function (q) { return q.trim(); }).length; }); return n; }
  function tyOut(re) { var d = Y.state && Y.state.data; return ((d && d.careerSeasons) || []).filter(function (x) { return x && re.test(String(x.outcome || '')); }).length; }
  function tyH(k) { var s = shop(), A = s && s.ach || {}; return (A.hcnt || {})[k] || ((A.hid || {})[k] ? 1 : 0); }
  function tySt(k) { var st = achSt() || {}; return st[k] || 0; }
  var TITLE_REQ = {
    tactic: [function () { return tySt('win'); }, 25, '승리 25번'], wall: [function () { return tySt('cs'); }, 25, '무실점 25경기'], roman: [function () { return tySt('goals'); }, 8, '4골 이상 경기 8번'],
    iron: [function () { return tySt('streak'); }, 5, '5연승'], magic: [function () { return tySt('streak'); }, 8, '8연승'], prof: [function () { return tySt('match'); }, 100, '함께한 경기 100번'],
    hype: [function () { return achVal('view'); }, 32000, '시청자 3.2만 명'], giant: [function () { return tyH('gk2') + tyH('gk3') + tyH('gk5'); }, 3, '자이언트 킬링 3번'],
    promo: [function () { return tyOut(/승격/); }, 1, '승격 한 번'], escape: [function () { return tyOut(/잔류/); }, 1, '강등권에서 잔류 한 번'], youth: [function () { return tyH('teen'); }, 1, '10대 해트트릭'],
    king: [tyTro, 1, '트로피 1개'], legend: [tyTro, 5, '트로피 5개'], goat: [tyTro, 10, '트로피 10개'],
    final: [function () { return tySt('final'); }, 1, '결승 · 유럽 대회 승리'], euro: [function () { return tySt('final'); }, 3, '결승 · 유럽 대회 3승'],
    loyal: [function () { return tySt('match'); }, 50, '함께한 경기 50번'], veteran: [function () { var s = shop(); return Object.keys(s && s.sea || {}).length; }, 3, '3시즌 함께']
  };
  function titleList() { var g = shCat('title'); if (!g) return []; var s = shop() || {}, eq = (s.eq || {}).title || 'base';
    return g.items.filter(function (it) { return shOwn('title', it[0]) || !(/^dx_/.test(it[0]) && RETIRE[it[0].slice(3)]) && (TITLE_REQ[it[0]] || it[4]); }).map(function (it) { var id = it[0], R = TITLE_REQ[id], v = 0, own = shOwn('title', id); try { v = R ? +R[0]() || 0 : 0; } catch (e) { }
      return { id: id, icon: it[3], name: it[1], own: own, on: eq === id, need: R ? R[2] : it[4] ? club.shReqTxt?.(it[4]) : '', v: v, goal: R ? R[1] : 0, pct: R ? Math.min(100, Math.round(v / R[1] * 100)) : own ? 100 : 0, at: ((s.ach || {}).tu || {})[id] || 0 }; }); }
  function titleTick() { var s = shop(); if (!s || IS_OV) return; club.wtMirror?.(); achSt(); var A = s.ach, n = 0; A.tu = A.tu || {};
    Object.keys(TITLE_REQ).forEach(function (id) { if (shOwn('title', id)) return; var R = TITLE_REQ[id], v = 0; try { v = +R[0]() || 0; } catch (e) { } if (v < R[1]) return;
      s.own['title.' + id] = 1; A.tu[id] = Date.now(); n++; var it = shItem('title', id);
      if (A.tinit) try { if (Y.onNote) Y.onNote('🎖', '감독 칭호 열림 · ' + (it ? it[3] + ' ' + it[1] : id), R[2] + ' 달성 · 기록실 › 업적 › 🎖 칭호에서 달 수 있어요'); } catch (e) { } });
    (shCat('title') || { items: [] }).items.forEach(function (it) { if (!/^trk:/.test(it[4] || '') || shOwn('title', it[0]) || !club.shReqOk?.(it[4])) return; s.own['title.' + it[0]] = 1; A.tu[it[0]] = Date.now(); n++;   // 시즌 트랙 완주 칭호: free once that season ended
      if (A.tinit) try { if (Y.onNote) Y.onNote('🎖', '감독 칭호 열림 · ' + it[3] + ' ' + it[1], '시즌 트랙 완주 · 기록실 › 업적 › 🎖 칭호에서 달 수 있어요'); } catch (e) { } });
    if (!A.tinit) A.tinit = 1;   // first run on an old career: titles open quietly, no bell flood
    if (n) fcSave(true); }
  function achCheck() {
    if (noPay()) return;
    var s = shop(); if (!s) return; achSt(); var A = s.ach, n = 0, GOT = []; fcV520();
    try { titleTick(); } catch (e) { }
    ACH.forEach(function (a) { if (ACH_CUT[a[0]]) return; var lv = achLevel(a); for (var t = 1; t <= lv; t++) { var key = a[0] + '.' + t; if (A.got[key]) continue;
      // first run on an old career: steps already passed are marked without paying (no flood), only the next step pays
      if (!A.init) { A.got[key] = -1; continue; }
      var pay = achPay(t); A.got[key] = Date.now(); A.paid += pay; s.earned += pay; A.fresh = (A.fresh || 0) + 1; n++;
      if (C) coinEvent(C.id,function () { return {k:t>=4?'bigach':'ach',who:a[2],line:a[3]+' 달성',n:Math.round(pay/CUR.per),
        next:t<a[4].length?'다음 · '+a[3]+' '+achFmt(a,a[4][t]):'',key:'ach/'+key}; });
      GOT.push({ icon: a[1], name: a[2], t: t, pay: pay, txt: a[3] + ' ' + achFmt(a, a[4][t - 1]).replace(/<[^>]+>/g, '') + ' 달성' });
      if (C && !C.over) {
        var pool = t >= 4 ? ['ㄷㄷㄷ 업적 ' + ACH_T[t][0], '우리 채널 역사다', '{a} 실화냐', '이건 박제각', 'ㅊㅊㅊㅊㅊㅊ'] : (books().extra.achievement || NEUTRAL);
        for (var q = 0, cnt = t >= 4 ? rint(4, 7) : rint(1, 3); q < cnt; q++) { var w = pickChatter(chance(0.6) ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 1200 + q * rint(500, 1100), who: w, tpl: rnd(pool).replace(/\{a\}/g, esc(a[2])), x: {}, echo: 1 }); }
        C.q.sort(function (x, y) { return x.at - y.at; }); } } });
    // one card per step; several at once become one card (no 7-second queue)
    if (GOT.length && C && !C.over && !QUIET) { C.alq = C.alq || []; if (GOT.length <= 2) GOT.forEach(function (g) { C.alq.push({ ach: g, at: Date.now() }); });
      else { var mx = 1, sum = 0; GOT.forEach(function (g) { mx = Math.max(mx, g.t); sum += g.pay; }); C.alq.push({ ach: { icon: '🏅', name: '업적 ' + GOT.length + '개', multi: 1, t: mx, pay: sum, txt: GOT.slice(0, 4).map(function (g) { return g.name + ' ' + ACH_T[g.t][1]; }).join(' · ') + (GOT.length > 4 ? ' 외 ' + (GOT.length - 4) + '개' : '') }, at: Date.now() }); } }
    if (!A.init) A.init = 1;
    if (n || !A.saved) { A.saved = 1; fcSave(true); if (n && SH_OPEN) club.shDraw?.(); }
  }
  function achHtml() {
    var s = shop(), A = s.ach || { got: {}, paid: 0 }, done = 0, AL = ACH.filter(function (a) { return !ACH_CUT[a[0]] && !(QUIET && QX[a[0]] && !achLevel(a)); }), all = AL.length * 5;
    var rows = AL.map(function (a) { var lv = achLevel(a), v = achVal(a[0]), nx = lv < 5 ? a[4][lv] * (a[0] === 'coin' ? 100 : 1) : null, pv = lv ? a[4][lv - 1] * (a[0] === 'coin' ? 100 : 1) : 0; done += lv;
      var pct = nx ? Math.max(0, Math.min(100, (v - pv) / (nx - pv) * 100)) : 100;
      return '<div class="ach-r lv' + lv + '"><i class="ach-ic">' + a[1] + '</i><div class="ach-m"><b>' + esc(a[2]) + (lv ? ' <em class="ach-t at' + lv + '">' + ACH_T[lv][0] + '</em>' : '') + '</b><small>' + esc(a[3]) + ' ' + (a[0] === 'coin' ? won(v) : achFmt(a, v).replace(/[^\d.,만]+$/, '') ) + (nx ? ' / ' + achFmt(a, a[4][lv]) : ' · 모두 달성') + '</small><u><span style="width:' + pct.toFixed(1) + '%"></span></u></div>'
        + '<div class="ach-st">' + [1, 2, 3, 4, 5].map(function (t) { return '<i class="at' + t + (t <= lv ? ' on' : '') + '" title="' + ACH_T[t][0] + ' · ' + esc(a[3]) + ' ' + esc(String(a[0] === 'coin' ? wonT(a[4][t - 1] * 100) : a[4][t - 1].toLocaleString('ko-KR') + a[5])) + ' · 보상 ' + wonT(achPay(t)) + '"></i>'; }).join('') + '</div>'
        + '<div class="ach-pay">' + (nx ? '+' + won(achPay(lv + 1)) : '✓') + '</div></div>'; }).join('');
    A.fresh = 0; var HD = A.hid || {}, hn = ACH_H.filter(function (h) { return HD[h[0]]; }).length;
    rows += '<div class="ach-hh">🔒 숨겨진 업적 <small>' + hn + ' / ' + ACH_H.length + ' · 조건은 이뤄야 보여요 · 처음엔 전액, 다시 하면 25% (시즌마다 5번까지)</small></div>' + ACH_H.map(function (h) { var got = HD[h[0]];
      return '<div class="ach-r hid' + (got ? ' lv5' : '') + '"><i class="ach-ic">' + (got ? h[1] : '❔') + '</i><div class="ach-m"><b>' + (got ? esc(h[2]) + ' <em class="ach-t at4">' + ((A.hcnt || {})[h[0]] > 1 ? A.hcnt[h[0]] + '회 달성' : '발견') + '</em>' : '???') + '</b><small>' + (got ? esc(h[3]) : '아직 아무도 모르는 업적이에요') + '</small></div><div class="ach-st"></div><div class="ach-pay">' + (h[4] === 0 ? '도장' : got ? '다시 +' + won(Math.max(1000, Math.round(h[4] * 25 * Math.max(0.4, Math.min(1, shPerMatch() / 300000)) / 1000) * 1000)) : '+?') + '</div></div>'; }).join('');
    var xn = ACH_X.filter(function (h) { return HD[h[0]]; }).length, kk = Math.max(0.4, Math.min(1, shPerMatch() / 300000));
    rows += '<div class="ach-hh">🏆 도전 업적 <small>' + xn + ' / ' + ACH_X.length + ' · 처음엔 전액, 다시 하면 25% (시즌마다 5번까지) · 시즌 기록은 시즌마다 한 번</small></div>' + [4, 3, 2, 1, 0].map(function (g) {
      return '<div class="ach-xg xg' + g + '">' + (g ? '◆ ' + XG[g][0] : '😂 웃픈 업적') + '</div>' + ACH_X.filter(function (h) { return h[5] === g; }).map(function (h) { var got = HD[h[0]], n = (A.hcnt || {})[h[0]] || 0;
        return '<div class="ach-r xg' + g + (got ? ' lv5' : '') + '"><i class="ach-ic">' + h[1] + '</i><div class="ach-m"><b>' + esc(h[2]) + (got ? ' <em class="ach-t at' + Math.max(2, Math.min(5, g + 1)) + '">' + (n > 1 ? n + '회' : '달성') + '</em>' : '') + '</b><small>' + esc(h[3]) + '</small></div><div class="ach-st"></div><div class="ach-pay">' + (got ? '다시 +' + won(Math.max(1000, Math.round(h[4] * 25 * kk / 1000) * 1000)) : '+' + won(Math.max(1000, Math.round(h[4] * 100 * kk / 1000) * 1000))) + '</div></div>'; }).join(''); }).join('');
    return '<section class="sh-g ach"><div class="ach-hd"><div><b>🏅 꾸준히 쌓는 업적</b><small>' + (QUIET ? '단계마다 ' + CUR.name + '을 받아요. 경기가 끝날 때마다 지갑에 바로 들어오고, 시즌이 끝나면 🏁 보너스가 한 번 더 와요.' : '경기 수입에 얹어 주는 깜짝 보너스예요. 단계마다 한 번씩 받아요.') + '</small></div><div class="ach-sum"><span>' + done + ' / ' + all + '</span><small>받은 보너스 ' + won(A.paid || 0) + '</small></div></div>' + rows + '</section>';
  }
  function shExt(k, a, b) { try { var X = Y.shop && Y.shop.__ext; return X && typeof X[k] === 'function' ? X[k](a, b) || '' : ''; } catch (e) { return ''; } }
  function ttlSay(dl) { if (untilBook(ttlSay, arguments)) return; try { if (!C || !shTitle() || C.rep) return; var tw = someone(); if (tw) { C.q.push({ at: Date.now() + (dl || 0), who: tw, tpl: dl > 10000 ? rnd(books().SH_TL.slice(0, 2).concat(books().SH_TL[5])) : rnd(books().SH_TL), x: {}, keep: 1 }); C.q.sort(function (a, b) { return a.at - b.at; }); } } catch (e) { } }
  function fcV520() { var s = shop(); if (!s) return; achSt(); var A = s.ach; if (A.v520 || !A.init) return; A.v520 = 1;   // new steps already passed on an old career are marked, not paid (no flood)
    ACH.forEach(function (a) { if (a[0] !== 'dex' && a[0] !== 'deck') return; var lv = achLevel(a); for (var t = 1; t <= lv; t++) if (!A.got[a[0] + '.' + t]) A.got[a[0] + '.' + t] = -1; }); fcSave(true); }
  setInterval(function () { try { if (localStorage.getItem('yagobi.infm') !== '1') return; /* Fable FIX-1: lab testers only */ var fb = document.querySelector('[data-fc] .fc-body'); if (fb && fb.getClientRects().length) localStorage.setItem('yagobi.fc.seen', String(Date.now())); if (fb && fb.getClientRects().length && /[?&]overlay=1/.test(location.search)) fetch('/api/infm?chat=1', { cache: 'no-store' }).catch(function () { });   } catch (e) { } }, 2000);
  // State with replaceable identities is read through accessors, never copied.
  function attachClub() {
    if (club.ready || !Y.installFcClub) return;
    Y.installFcClub({
      Y, noPay, repOn, esc, QUIET, POT_K, ECON_K, QX, ACH_CUT,
      RETIRE, RET2_IT, RET_WAVES, cfg, rint, shortName, last, hasB, CUR,
      wonN, wonT, won, SHOP_ALL, shopShared, fcSync, fcLoad, shMerge, fcSave,
      shopMode, tierOf, pickChatter, sys, fcLog, IS_OV, leadNow, coinEvent, coinPick,
      feed, paint, tierFor, econComp, econCalc, econScale, econPW, CH_MS, chFmt,
      chBump, econSettle, SH_UI, shop, shWallet, potAdd, potCur, potPay, potDue,
      shCat, shItem, shOwn, shEq, shTitle, shEmoHtml, stSide, shPerMatch, evGo,
      ACH_T, ACH, ACH_H, ACH_X, achHidden, cardAdd, cardHtml, cardsStrip, resSync,
      achSt, achAdd, achVal, achLevel, achFmt, titleList, titleTick, achCheck, achHtml,
      shExt, fcV520, needStyles,
      get C() { return C; },
      get TIMER() { return TIMER; },
      get FC() { return FC; },
      get FC_KEY() { return FC_KEY; },
      get LEAD() { return LEAD; },
      get SH_OPEN() { return SH_OPEN; }, set SH_OPEN(value) { SH_OPEN = value; },
      get SH_PRE() { return SH_PRE; }, set SH_PRE(value) { SH_PRE = value; },
      get SH_PEEK() { return SH_PEEK; }, set SH_PEEK(value) { SH_PEEK = value; },
      get RS_AT() { return RS_AT; }, set RS_AT(value) { RS_AT = value; }
    }, club);
    club.ready = true;
  }
  attachClub();
  if (!club.ready && Y.loadMod) Y.loadMod('fcclub', attachClub);
  Y.mods.fanchat = { tick: function (d) { try { tick(d); } catch (e) { Y.diag('fanchat', e); } }, ybHome: function (d) { try { return (club.ybHome?.(d) || ''); } catch (e) { Y.diag('fanchat.ybHome', e); return ''; } }, ybLink: function (d) { try { return (club.ybLink?.(d) || ''); } catch (e) { return ''; } }, ybMine: function (d) { try { fcSync(d); var YX4 = Y.mods && Y.mods.ybx; if (!YX4) { if (cfg().pred && QUIET) try { Y.loadMod('ybx', function () { try { var el = document.querySelector('#md-prog'); if (el && Y.mods.matchday && Y.mods.matchday.program && !el.querySelector('.mp-ybs')) Y.mods.matchday.program(Y.state.data); } catch (e) { } }); } catch (e) { } return ''; } var h = YX4.mdHtml ? YX4.mdHtml(d) : ''; if (h) { needStyles(); club.ybSeen?.(d); } return h; } catch (e) { Y.diag('fanchat.ybMine', e); return ''; } }, ybPre: function (d) { try { fcSync(d); var YX3 = Y.mods && Y.mods.ybx; return (club.ybpHtml?.(d) || '') + (YX3 ? YX3.preHtml(d) : ''); } catch (e) { Y.diag('fanchat.ybPre', e); return ''; } }, panel: panel, cfg: cfg, _pulse: fanPulse, _award: awardNews, _cap: capKind, get _L() { return books().L; }, _pp: pickPer, _pf: poolFor, _fill: function (t, x) { return fill(t, x || {}); }, _simStart: function (id, os) { C.id = id; C.recent = []; C.ctx.os = os; C.ctx.y0 = 0; C.q = []; umOk(); }, _simEnd: function () { umSave(); }, _um: function () { return UM; }, _set: setCfg, _harsh: FC_HARSH,
    _debug: function () { return C; }, _dqPg: function (w, p, hit) { return hit == null ? dqPgOpen(w, p) : dqPgEnd(hit); }, _ev: function (k, a, b) { evGo(k, a, b); }, _ybCo: function () { return club.ttCoVal?.(club.ttMine?.()); }, _ybRec: function () { return (club.ybRecHtml?.() || ''); }, _sweep: function (fc, d) { var o = FC, k = FC_KEY; FC = fc; FC_KEY = null; try { fcNickSweep(d); } finally { FC = o; FC_KEY = k; } return fc; }, _burst: function (sit, x, n) { burst(sit, x, n, 0); return C; }, _ach: function () { achCheck(); return shop().ach; }, _pset: function (sn) { club.predSettle?.(sn); }, _hid: function (k) { achHidden(k); }, _mgr: function () { mgrTick(); }, _settle: function (sn) { C.settled = 0; econSettle(sn); }, _feat: function (sn) { return featCheck(sn); }, _room: function () { return donRoom(); }, _mom: function () { momStart(C.snap); }, _card: function () { cardAdd('leg', '👑', 'test_fan', '4,000 Y코인 레전더리 후원', '오늘 무조건 이긴다'); }, _mem: function () { C.mem = memBuild(); C.memAt = 0; C.memN = 0; memSay(); return C.mem; }, _shop: function () { return shop(); }, _apply: function () { club.shApply?.(); }, _stop: function () { FROZEN = 1; }, _start: function () { FROZEN = 0; BEATS = []; }, _lead: function () { return LEAD; }, _reset: function () { if (C) { fcSave(true); } C = null; } };
})();
