/* Yagobi v5.18 · simulated match chat and donations. Settings: yagobi.fanchat. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  function noPay() { try { var d = Y.state && Y.state.data; return !!(d && d.archive) || repOn(); } catch (e) { return false; } }
  function repOn() { try { if (C && C.rep) return true; var R = FC && FC.rep; if (!R || !R.id || Date.now() - (R.at || 0) > 2 * 3600000) return false; return !(C && C.id && C.id !== R.id); } catch (e) { return false; } }   // replay-v1: a replayed (already settled) match pays nothing
  var esc = Y.esc;
  var QUIET = true, POT_K = 0.5, ECON_K = 1.35, QX = { mgr: 1 };
  // gift · gold · leg achievements count these lines again.
  var DQ_MAX = 7, DQ_BIG = 2, DQ_K = 0.5;   /* dq-num-v1: shown coins = half the gift × ECON_K, so a match's chat stays inside its bonus (Fable) */
  var ACH_CUT = { sub: 1, club: 1, chat: 1, coin: 1, win: 1, streak: 1, cs: 1, goals: 1, final: 1 };   // ach-one-v1: dead under QUIET or the same as 기록실 업적 → gone (coins already paid stay)   // QX: achievements fed only by the old coin flows
  // shop-retire-v1 (jacob 12-11 01:41 KST "전부 이대로 만들기"): categories that show nowhere in 야고비 6 are retired. v6 has no fan chat in
  // the main window and the overlay chat never wears shop skins (chat · flag · mascot · nick), coin alerts · match pay · donations are gone
  // under QUIET (alert · gear · boost · entry), 2D pitch was removed (pitch), and sb (1px frame) · mom (a tint) · cframe were hidden already.
  // Owners get what they paid back in full (not the 50% refund), worn ones go back to base, once per shop (shRetire).
  var RETIRE = { chat: 1, flag: 1, mascot: 1, nick: 1, alert: 1, gear: 1, boost: 1, entry: 1, pitch: 1, sb: 1, mom: 1, cframe: 1 };
  // shop-tidy-v2 (jacob 12-12 "다 한개한개 전수조사" · "전환이랑 관련있는애들 지우고" · "패치하면서 없어지면 산 사람들 코인 돌려줘"):
  // wave 2 = only what is certain after wearing every item one window at a time (shop-cards-ach/audit608 v2): 📣 연설 팩 (team talk is
  // never sent to FM; the half-time pop-up's pack row was a side door into the shop) and the scoreboard styles that look exactly like
  // 플랫 미니멀, same goal chime too (value = the item kept: owners get it free, worn → the kept one). Paid back in full, once per shop (s.ret2).
  var RET2_IT = { 'sbst.gloss': 'flat', 'sbst.slim': 'flat', 'sbst.split': 'flat', 'sbst.minimal': 'flat' };
  // shop-back-v1 (jacob 12-27 19:50 KST "다시원복시켜줘", after #361): 18 of the 20 goods that 7.4.0 took out are back as they were in 7.3.2 (BACK6).
  //   Only the two the shop already hid before 7.4.0 stay out. Whoever was paid back keeps the coins and buys again; nothing is handed out twice.
  var BACK6 = ['q15.paper', 'q15.neon', 'q15.film', 'scb.cork', 'scb.file', 'engr.lg', 'engr.cup', 'engr.unb', 'cap.press', 'cap.l3', 'mcsea.podium', 'mcsea.wall', 'mcsea.tcard', 'bg.snow', 'bg.galaxy', 'bg.tifo', 'bg.nebula', 'bg.myst'];
  var OUT6 = {}; ['q15.card', 'q15.glass'].forEach(function (k) { OUT6[k] = 1; });
  var RET_WAVES = [['ret1', Object.assign({}, RETIRE), null, '야고비 6 화면에 안 보이는 꾸미기'], ['ret2', { speech: 1 }, RET2_IT, 'FM에 전달되지 않거나 똑같은 모양이라 합친 꾸미기'],
    // crest-free-v1 (jacob 12-17 '사람들꺼도 채팅화면 디폴트를 팀 로고배경으루' + card '기본 무료 + 산 사람 환불'): the faint team crest behind the
    //   overlay chat is everyone's default now, so the 1,100 shop item leaves the shop and owners get what they paid back in full
    ['ret3', {}, null, '기본으로 바뀐 팀 로고 채팅 꾸미기', { 'ovchat.crest': 1 }],
    ['ret4', {}, null, '이전 창에 남은 팀 로고 채팅 꾸미기', { 'ovchat.crest': 1 }],
    // shop-tidy-7 (jacob 12-22 15:25 KST card "웹 창에 다시 입히기": 37 looks dress the new web pieces again (mod-stwear.js), the ones with no
    //   window left go with a full refund): 7 has no web moment for 순위 · 킥오프 · 카드 · 교체 · 경기 끝 (카드 · 휘슬): 19 items.
    //   Kept on purpose: frame (coachFrame() still rings the 비서 사진) and mcsea (the match room is being rebuilt today).
    ['ret5', { ovrank: 1, ovko: 1, ovcard: 1, ovsub: 1, ovft: 1, ovwh: 1 }, null, '야고비 7에서 보일 창이 없어진 꾸미기'],
    // shop-easy-v1 (jacob 12-26 15:05 KST card "전부 이대로 만들기"): goods nobody could buy any more, the ones no window shows, and the backgrounds that
    //   change next to nothing. Paid ones come back in full; one that was a gift or a reward is left with its owner ('paid' in the sixth place).
    ['ret6', {}, null, '보일 곳이 없거나 입어도 거의 같던 꾸미기', OUT6, 'paid'],
    // shop-tidy-9 (jacob 12-26 18:13 KST card "둘 다 하기"): GOAL 연출 19 played only on the old scoreboard, which no layout shows any more (127 times in one
    //   goal, never seen), 시즌 저금통 4 dressed a box of the old shop, 경기 끝 결과 카드 3 a card the big pitch replaced. All 26 leave, full refund.
    ['ret7', { goal: 1, jar: 1, mcft: 1 }, null, '지금 화면에 나올 곳이 없던 꾸미기'],
    // save-pen-v1 (jacob 12-27 13:17 KST "페널트킥만남기자"): the save scene now plays for a penalty only. Whoever bought one gets the coins back and keeps it
    //   (the item kept is the item itself, paid 0 from then on, so it is never paid back twice).
    ['ret8', {}, { 'fxsave.glove': 'glove', 'fxsave.shut': 'shut', 'fxsave.octo': 'octo' }, '페널티킥을 막았을 때만 나오게 바뀐 선방 장면', null, 'paid']];
  RET_WAVES.slice(1).forEach(function (w) { Object.keys(w[1]).forEach(function (c) { RETIRE[c] = 1; }); });

  // ── settings ──
  var CFG_KEY = 'yagobi.fanchat';
  function cfg() { var c = Y.loadJson(CFG_KEY, null) || {}; return { on: c.on !== false, ov: c.ov !== false && (Y.loadJson('yagobi.overlay', {}) || {}).on !== false, me: c.me === true, nick: String(c.nick || '감독').slice(0, 14), ovn: Y.ovck && Y.ovck.lines ? Y.ovck.lines(c) : c.ovn || 24, fold: c.fold === true,   /* fold-off-v1 (jacob 12-07 "기본값을 끄기로 해"): 조용할 땐 접기 is off unless picked */ speed: c.speed || 'mid', heat: c.heat === 'mild' || c.heat === 'hot' || c.heat === 'mid' ? c.heat : c.troll === false ? 'mild' : 'mid' /* heat-v1: 채팅 수위 순한맛 · 보통 · 매운맛 (an old '분탕 없음' = 순한맛) */, troll: c.heat ? c.heat !== 'mild' : c.troll !== false, rival: c.rival !== false, peek: c.peek !== false /* chat-peek-v1 */, don: c.don !== false, pred: c.pred !== false, story: c.story !== false /* story-v1 */, cast: c.cast !== false /* cast-v1 */, regs: c.regs !== false /* regs-v1 */, sys: c.sys !== false /* sys-v1 */, rec: c.rec !== false, pp: c.pp !== false /* match mod-chatpp and the stage */, play: c.play !== false /* chat-play-v1 */, real: c.real !== false /* chat-real-v1 */, ball: c.ball !== false /* ball-chat-v1 */, fs: c.fs === 'l' || c.fs === 'xl' ? c.fs : 'm' /* chat-read-a-v1b */, concept: /^(global|gall|away|tac)$/.test(c.concept) ? c.concept : '' /* cc-v1 채팅 컨셉 ('' = 스트리머 방) */ }; }
  function setCfg(k, v) { var c = Y.loadJson(CFG_KEY, null) || {}; c[k] = v; if (k === 'heat') HEAT = v; Y.saveJson(CFG_KEY, c);
    if (k === 'pred' && v === false) try { predOffRefund(); } catch (e) { Y.diag('fanchat', e); }   // off-v1 (jacob 12-11 "끌수있게하까"): switching 예측·프로토 off gives every open coin back
    if (k === 'ov') { var o = Y.loadJson('yagobi.overlay', {}) || {}; o.on = !!v; Y.saveJson('yagobi.overlay', o); }
  }

  // ── helpers ──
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
  // {o|가} → 밀월이 / 찰턴이…: the particle that fits the word's last sound
  var JOS = { '가': ['이', '가'], '이': ['이', '가'], '를': ['을', '를'], '을': ['을', '를'], '는': ['은', '는'], '은': ['은', '는'], '와': ['과', '와'], '과': ['과', '와'], '아': ['아', '야'], '이도': ['이도', '도'], '이랑': ['이랑', '랑'], '이었으면': ['이었으면', '였으면'] };
  // 🪙 the made-up currency of the fan chat (not real money). One place to rename it: name, icon, and how many 원 one unit was.
  var CUR = { name: 'Y코인', mark: 'Y', per: 1000 };   // jacob 2026-12-03 "0 하나씩 빼자": shown ÷1000 (was ÷100); stored amounts unchanged, so wallets and balance stay
  function wonN(n) { return Math.round((+n || 0) / CUR.per).toLocaleString('ko-KR'); }
  function wonT(n) { return wonN(n) + ' ' + CUR.name; }   // plain text (tooltips)
  function won(n) { return '<i class="ycn"></i>' + wonN(n); }   // with the gold coin (Y on a football-panel gold piece)

  // ── who is watching ──
  // [key, label, emoji, how often they speak (weight), roster size]
  var PER = {
    jjin: ['찐팬', '💚', 10, 9], troll: ['분탕', '😈', 3, 3], rival: ['상대 팬', '🆚', 3, 4], tac: ['훈수 전술가', '📋', 3, 2], doom: ['비관러', '🌧️', 2, 2],
    stat: ['스탯충', '📊', 2, 2], newb: ['뉴비', '🔰', 2, 2], old: ['올드팬', '👴', 2, 2], mom: ['선수 가족', '💞', 0.6, 1], joke: ['드립러', '🤡', 3, 3], prophet: ['예언가', '🔮', 1, 1],
    live: ['직관러', '🏟️', 2, 2], abroad: ['해외팬', '🌏', 1.5, 2], youth: ['유스덕후', '🌱', 1.2, 1], xfer: ['이적시장러', '💸', 1.5, 2], caster: ['해설충', '🎙️', 1.5, 1], capo: ['응원단장', '📣', 1.5, 1], press: ['찌라시 기자', '📰', 1, 1], fmer: ['FM러', '🎮', 1.5, 2],   // ch-scale-v1: 8 more kinds
    crowd: ['시청자', '👀', 9, 14]
  };
  var ADJ = ['새벽의', '야근하는', '배고픈', '졸린', '행복한', '반차쓴', '직관가는', '소심한', '월급날', '출근길', '퇴근한', '자취하는', '방구석', '주말의', '기숙사', '편의점', '동네', '전설의', '조용한', '눈물의', '수요일의', '비오는날', '잠못드는', '용감한'];
  var NOUN = ['수달', '감자', '두부', '펭귄', '너구리', '붕어빵', '호떡', '고양이', '라면', '김밥', '곰돌이', '다람쥐', '만두', '오리', '햄스터', '고구마', '떡볶이', '도토리', '부엉이', '계란말이', '식빵', '젤리', '해달', '참새'];
  var NICK = {
    troll: ['어차피짐', '팩트폭격기', '중립석', '중립기어', '관종1호', '아무말대잔치', '반대로말함', '훈수의신', '심판편', '구경만함', '채팅창지배자', '노잼판독기'],
    tac: ['전술노트', '하프스페이스', '라인컨트롤', '게겐프레싱', '점유율신봉자', 'xG연구소', '포백장인', '전방압박러', '역습교과서'],
    stat: ['숫자는정직해', '기록실장', '데이터수집가', '평점계산기', '스탯마스터', '엑셀장인'],
    newb: ['축구입문3일차', '오프사이드뭐임', '룰공부중', '첫경기시청', '친구따라옴', '규칙모름'],
    joke: ['치킨시킴', '라면물올림', '회사몰래봄', '과제미루는중', '야식러', '방구석해설', '리모컨어디감', '이불밖은위험'],
    prophet: ['예언의신', '점쟁이문어', '적중률87퍼', '스코어예측러', '미래에서옴'],
    doom: ['어차피강등', '한숨장인', '기대안함', '불안감MAX', '현실주의자', '마음의준비']
  };
  // Handles as people really pick them: romanised ids with numbers, Korean nicknames, gallery-style names.
  var ROM = ['minjun', 'jiho', 'seojun', 'dohyun', 'hyunwoo', 'junho', 'taeyang', 'sungmin', 'yuna', 'jiwoo', 'kim', 'park', 'lee', 'choi', 'jung', 'ppang', 'gomdori', 'soccer', 'footy', 'goal', 'kick', 'striker', 'keeper', 'ultra', 'blue', 'red', 'night', 'mango', 'potato', 'tiger', 'wolf', 'zzang', 'hoho', 'qwer', 'asdf', 'dragon', 'king', 'lucky', 'sky', 'moon'];
  var COMM = ['축잘알지망생', '새벽축구러', '퇴근후축구', '방구석감독', '에펨30년차', '축알못', '공차는직장인', '풋살왕', '익명의팬', '조기축구에이스', '중계찾아삼만리', '눈팅만함', '반차내고봄', '야간자율축구', '주말리그MVP', '침대축구반대', '낭만축구', '딸깍골러', '도파민중독', '책없쾌', '알람끄고봄', '자취3년차', '쉬었음청년', '고구마싫어', '사이다주세요', '1일1경기', '하이라이트만봄', '공은둥글다'];
  // jacob 2026-12-02 "닉네임들도 더 손봐줘 너무 다 ai닉네임 같아": messier, like a real stream chat. Korean typed with the
  // keyboard left in English (dkssud = 안녕), default ids nobody changed, initials, consonant mashes, one-letter names,
  // memes, long whiny names; the tidy "adjective + animal" names only now and then.
  var KEN = ['dkssud', 'cnrrn', 'gkgk', 'qkqh', 'rhdkddl', 'dmadkr', 'whgdk', 'dlrlwk', 'tkfkd', 'rmfjs', 'akwdk', 'ghkdlxld', 'wjdakf', 'dkdlrh', 'tjdrhd', 'zmfla'];
  var MASH = ['ㅇㅇ', 'ㅁㄴㅇㄹ', 'ㄱㄱ', 'ㅎㅇ', 'ㅋㅋ', 'ㄴㄴ', 'ㅂㅂ', 'ㄹㅇ', 'ㅈㅂ', 'qwer', 'asdf', 'zxcv', 'ㅁㅁ', '...', '._.', '-_-', 'o_o', 'ㅇ_ㅇ', 'zZz', '?', '!!', 'ㅠㅠ'];
  var SHORT = ['김', 'ㅁ', 'x', 'k', '닉넴', '1', 'zz', 'ㅎ', '나', '박', 'Q', '응', '곰', '콩', '밍', '뿡'];
  var MEME = ['오늘만산다', '내일출근', '월요병말기', '퇴사각', '응애', '킹갓', '방장어디', '닉변함', '닉네임뭐하지', '아이디없음', '유령회원', '축구는과학이다', '공은둥글다', '엄마나축구봐',
    '오늘이기면치킨시킨다진짜', '퇴근하자마자달려옴ㅠ', '과제는내일의나에게', '숙제다함', '시험기간인데', '군대에서봄', '말년병장', '전역D-30', '야식금지중', '다이어트3일차', '헬스끝',
    '배달기다리는중', '라면불어터짐', '자다깸', '알람3개', '불금', '주말출근', '눈팅족', '채팅처음침', '고인물', '뉴비아님', '에펨중독', '세이브날림', '저장안함', '한경기만더', '세시간째한경기만더',
    '감독님사랑해요', '버스기사', '역습충', '골키퍼출신', '벤치워머', '후보3번', '물주전자', '조기축구회장', '동네메시', '아파트리그득점왕', '조축레전드', '체육복', '반장', '총무', '막내'];
  var CLUBN = function (c) { return rnd([c + '뽕', c + '시즌권', c + '유스출신', '나는' + c, c + '못잃어', c + '없인못살아', c + '놈', c + '팬' + rint(1, 9) + rint(0, 9), c + '직관러', c + '홈석', c + '응원단장', c.slice(0, 1) + '갤러', c + 'ㅅㄹㅎ', 'only' + c, c + '10년차', c + '가자', c + '최고다ㅠ']); };
  function initials() { var L = 'abcdefghijklmnoprstuwyz'; var a = L[rint(0, L.length - 1)], b = L[rint(0, L.length - 1)]; return rnd([a + b + '_' + rnd(ROM), a + '.' + rnd(ROM), a + b + rint(0, 9) + rint(0, 9), rnd(ROM) + '.' + a, a + b + b, (a + b).toUpperCase() + rint(1, 99)]); }
  function defId() { return rnd(['user', 'guest_', 'player', 'fan_', 'id', 'new_user', 'ㅇㅇ']) + rint(1000, 999999); }
  function deco(n) { var r = Math.random(); return r < 0.5 ? n : r < 0.62 ? n + rint(1, 99) : r < 0.72 ? n + rnd(['_', '.', '__', '~']) : r < 0.8 ? n + rnd(['ㅋ', 'ㅋㅋ', 'ㅠ', '!']) : r < 0.9 ? n + rnd(['02', '97', '05', '88', '00', '12', '777', '0']) : rnd(['x', '_', 'the', 'real']) + n; }
  function romId() { var a = rnd(ROM), r = Math.random(); return r < 0.3 ? a + rint(10, 99) : r < 0.5 ? a + '_' + rnd(ROM) : r < 0.7 ? a + rint(1990, 2009) % 100 + rnd(['', 'kr', 'fc', '_']) : r < 0.85 ? rnd(ROM) + a + rint(1, 9) : a + '0' + rint(101, 1231); }
  // cc-v1 (jacob 12-11 "다섯 가지 전부" · "이번에 들어가는 거"): 채팅 컨셉. '' = 스트리머 방 (this file as it was); the other four come
  //   from mod-fcconcept.js, loaded only when one is picked: nicknames, lines per moment, the look of a line, pace, banners
  var CCL = 0, CCC = { at: 0, v: '' };
  function ccx() { var now = Date.now(); if (now - CCC.at > 1000) { CCC.at = now; CCC.v = cfg().concept; } var cc = CCC.v; if (!cc) return ''; if (!Y.fcConcept) { if (!CCL && Y.loadMod) { CCL = 1; try { Y.loadMod('fcconcept', function () { try { CCC.at = 0; if (C && (C.ccNick || '') !== cfg().concept) ccRenick(); } catch (e) { } }); } catch (e) { } } return ''; } return cc; }
  function ccRenick() { if (!C || !C.roster || !C.ctx) return; var used = {}; C.roster.forEach(function (w) { if (!w.staff && w.per !== 'mom' && w.per !== 'rival') { w.nick = nickFor(w.per, C.ctx, used); w.ip = null; w.cc = cfg().concept ? 1 : undefined; } else used[w.nick] = 1; }); C.ccNick = cfg().concept; CCC.at = 0; }
  var CCP = { k: '', m: {} }, CC_AGE = 8;   // a concept line waits 8 matches (Fable 5: with 10 they ran out by the third match)
  function ccPool(cc, sit) { var s = C.snap || {}, k = cc + '|' + (C.id || ''), sd = (s.us || 0) > (s.ts || 0) ? 'W' : (s.us || 0) < (s.ts || 0) ? 'L' : 'D'; if (CCP.k !== k) CCP = { k: k, m: {} }; var kk = sit + sd; if (!(kk in CCP.m)) { var p = null; try { p = Y.fcConcept.pool(cc, sit, C); } catch (e) { p = null; } CCP.m[kk] = p && p.length ? p : null; } return CCP.m[kk]; }
  function nickFor(per, ctx, used) {
    var cc0 = ccx(); if (cc0 && per !== 'mom' && per !== 'rival') { var cn = null; for (var ct = 0; ct < 8; ct++) { cn = Y.fcConcept.nick(cc0, per, ctx); if (cn && (cn === 'ㅇㅇ' || !used[cn])) break; } if (cn) { used[cn] = 1; return cn; } }
    var n, tries = 0;
    // First roster is built before the match book arrives. Use the fan's own side.
    if (per !== 'mom' && chance(.32)) {
      var team = per === 'rival' ? ctx.os : ctx.cs;
      var nick = (/^(stat|tac|fmer)$/.test(per) ? rnd(['패스노트','슈팅일지','전술수첩','기록석']) :
        team && (per === 'rival' || team.length <= 6 && chance(.6)) ? team + rnd(['머플러','시즌권','응원석','원정길']) :
        rnd(['코너플래그','터치라인옆','하프타임산책','낡은유니폼','골대뒤편','주말원정','축구보는밤','막차타는팬']));
      if (!used[nick]) { used[nick] = 1; return nick; }
    }
    do {
      var c = ctx.cs, o = ctx.os, r = Math.random();
      if (per === 'rival') n = rnd([o + '찐팬', o + '원정대', o + '팬' + rint(1, 99), 'go_' + rnd(ROM), o + '최고', '원정석' + rint(1, 30) + '열', o + '만세']);
      else if (per === 'mom') n = ctx.momOf ? last(ctx.momOf) + rnd(['엄마', '누나', '맘', '이모']) + (chance(0.5) ? rint(1, 9) : '') : romId();
      else if (per === 'old' && r < 0.5) n = rnd([ctx.y0 + '부터' + c, c + '할배', '그시절' + c, c + '원년']) + (chance(0.3) ? rint(1, 9) : '');
      else if (per === 'jjin' && r < 0.3) n = rnd([c + '바라기', c + '평생', '오늘도' + c, c + '사랑', c + '의심장', c + '팬']) + rint(1, 99);
      else if (per === 'troll' && r < 0.4) n = rnd(['중립기어', '팩트폭격기', '중립석', '아무말', 'ㅇㅇ', '노잼판독기', '반대의견']) + rint(1, 999);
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

  // ── lines ──
  // Tokens: {c} our club, {o} the opponent, {s} our score (us-them), {m} minute, {g} scorer, {a} assist,
  // {p} the player this moment is about, {pos} league place, {f} formation, {xg} {oxg} expected goals,
  // {CH} our club in chant blocks, {GZ} 가즈아 blocks, {OCH} the opponent in chant blocks, {mom} the family's player.
  var L = {
    // ch-scale-v1 (jacob: "채팅하는 사람들 종류도 늘리고"): 8 more kinds of viewers
    live: { kick: ['직관파 출석!', '응원가 들을 준비 됐다'], goal: ['골 들어가자마자 벌떡 일어났다','손바닥 아프도록 박수 친다'], conc: ['나도 모르게 탄식이…'], half: ['전반이 벌써 끝이라니','잠깐 목 좀 축이고 올게'], late: ['앉아서 못 보겠다'], ftW: ['집에 가는 길 행복','오늘도 보길 잘했다'], ftL: ['집 가는 길 멀다'], idle: ['현장 가신 분들 어때요?', '응원가 따라 부르는 중','관중석에서 보고 싶다'] },
    abroad: { kick: ['멀리서도 응원합니다','해외 팬도 모였어요'], goal: ['WHAT A GOAL','여기까지 닿는 기분이다'], conc: ['멀리서 보니 더 아쉽다'], half: ['커피 한 잔 더 내림'], ftW: ['행복한 밤이 될 듯'], ftL: ['다음 경기까지 기다려볼게요'], idle: ['해외에서 같이 보는 분?', '중계 보며 응원합니다','해외 팬 출석'] },
    youth: { kick: ['오늘 유스 몇 명 나올까?', '아카데미 출신 응원해요'], goal: ['유스팀도 보고 있으면 좋겠다'], sub: ['{p} 응원합니다'], ftW: ['다음 세대도 이런 경기 보여주길'], idle: ['유스팀도 챙겨 보는 분?'] },
    xfer: { kick: ['새 얼굴이 기대된다'], goal: ['{g} 이름 기억할게'], conc: ['이 실점은 아쉽다'], loR: ['{p} 힘내자'], idle: ['다음 이적시장 궁금하다'] },
    caster: { goal: ['{g}! 골입니다!','자 {g} 해결합니다!'], conc: ['아 실점입니다'], bigU: ['아 기회가 지나갑니다'], bigT: ['위험한 순간입니다'], half2: ['후반전 시작합니다'], late: ['경기 막바지입니다!'], redT: ['상대 퇴장입니다'], ftW: ['경기 끝! {c} 승리!'], ftD: ['무승부로 끝납니다'], idle: ['현재 스코어는 {S}입니다','다음 기회가 기대됩니다'] },
    capo: { kick: ['다 같이 {CH}', '목소리 크게!!'], goal: ['{CH} {CH} {CH}', '박수 짝짝짝!!'], conc: ['응원 더 크게!!', '다시 {CH}'], late: ['마지막까지 {CH}', '일어나라 {c}!!'], ftW: ['오늘 응원 최고!'], idle: ['응원가 2절 갑니다', '박수 세 번 짝짝짝', '{c} 오 {c}!', '다들 따라 불러요'] },
    press: { kick: ['오늘 경기 시작합니다'], goal: ['[속보] {g} 득점'], conc: ['[속보] {o} 득점'], redU: ['[속보] {p} 퇴장'], ftW: ['[속보] {c} 승리'], ftL: ['[속보] {c} 패배'], idle: ['현재 슈팅 {sh} 대 {osh}', '우리 점유율 {poss}%입니다'] },
    fmer: { kick: ['FM에서 이 팀 해 본 분?', '오늘 대형 궁금해'], goal: ['이 장면은 다시 봐야지','저런 골 기다렸다'], conc: ['실점은 볼 때마다 아쉽다'], half: ['하프타임 팀 토크 궁금하다'], ftW: ['오늘 경기 또 보고 싶네'], ftL: ['아쉽지만 다음에'], idle: ['이번엔 {f} 쓰는구나','기록도 같이 보는 중','다들 선수 평점도 챙겨 봐?'] },
    jjin: {
      kick: ['오늘도 {c}', '다들 목 풀었지?', '선발 보니까 오늘 느낌 좋다', '시작한다!', '심장 터질 것 같아', '{c} 사랑한다!'],
      goal: ['{g}!', '{CH} {CH}', '들어갔다!', '{s}!!!', '와 {g} 내 최애', '이 맛에 {c} 응원한다', '{a} 패스 기억해 둬야지', '오늘 {g} 날이다'],
      conc: ['괜찮아 괜찮아', '아직 시간 많다', '{c} 할 수 있다', '고개 들어!!', '한 골 먹었다고 안 죽어', '따라가자 {GZ}', '이제부터 진짜다', '응원 더 크게!!'],
      yelU: ['아 저건 좀 아깝다','{p} 경고가 걱정이다'], yelT: ['상대 경고네'], redT: ['상대에게 레드가 나오네'], redU: ['아 퇴장이라니','그래도 우리 팀 믿는다'],
      sched: ['{n}일 뒤에 또 경기라니', '{p}전도 벌써 다가왔네'], nosub: ['아직 교체는 없네','벤치도 궁금하다'], rank: ['이대로 끝나면 {n}위다','지금 순위표 보면 {n}위네'],
      sub: ['{p} 들어왔다!', '{p} 기다렸다'], half: ['전반 수고했다','잠깐 쉬었다 오자'], half2: ['후반 시작!', '다시 모여 봅시다'],
      late: ['끝까지 본다','심장 아프다'], bigU: ['아아 저걸','아깝다 진짜'], bigT: ['살았다','마음 졸였네'],
      domU: ['오늘 공 우리가 다 갖고 논다', '패스 돌리는 거 봐라 ㄷㄷ'], domT: ['공 좀 잡자 ㅠ', '너무 내려앉았다'],
      hiR: ['{p} 오늘 미쳤다 평점 봐', '{p} 경기 최우수 각', 'MOM {p}'], loR: ['{p} 힘내라!!', '{p} 오늘 좀 안 풀리네 그래도 믿는다'],
      ftW: ['이겼다!', '오늘 잠 못 잔다', '하이라이트 다시 보러 감', '이게 {c}다'], ftD: ['조금 아쉬운 무승부','승부를 못 냈네'], ftL: ['졌다…', '다음엔 웃고 싶다', '그래도 {c}'],
      idleW: ['이대로만 가자', '오늘 경기 너무 재밌다', '{c} 폼 미쳤다', '{p} 오늘 잘한다', '추가골 가자 {GZ}', '이기는 맛에 산다'],
      idleD: ['한 골만 넣자', '{CH} 힘내라', '조금만 더 올라가자', '찬스 온다 온다', '{p} 해결해줘'],
      idleL: ['아직 안 끝났다', '역전 가자 {GZ}', '포기 안 한다', '한 골만 들어가면 분위기 바뀐다'],
      idle0: ['오늘 분위기 좋다', '시작한다!! {GZ}', '{CH}', '긴장된다', '첫 호흡 궁금하다']
    },
    troll: {
      kick: ['난 오늘도 반대로 걸어볼래','기대는 살짝 내려놓고 본다'],
      goal: ['좋긴 한데 난 아직 못 웃겠다','벌써 다들 신났네'],
      conc: ['아 이건 아쉽네','분위기가 달라지겠는데'],
      yelU: ['저 경고 뒤끝 없으면 좋겠다'], redU: ['이제 진짜 쉽지 않네'], sched: ['일정이 너무 빡빡한데'], nosub: ['벤치는 조용하네'], sub: ['이 교체는 좀 의외네'],
      late: ['남은 시간이 벌써 신경 쓰이네'], bigU: ['그게 안 들어가네'],
      loR: ['아쉽긴 하네'], ftW: ['오늘은 내가 틀렸네'], ftL: ['다음 경기 보자고'], ftD: ['무승부라니 좀 허탈하다'],
      idle: ['다들 너무 낙관적인 거 아님?', '난 아직 반신반의','진짜 그렇게 생각해?','끝까지 봐야 알지']
    },
    rival: {
      kick: ['{OCH} 응원하러 왔다','{RA}석 출석'],
      goal: ['우리 입장에선 아쉽네요','난 반대쪽인데 조용히 있을게'],
      conc: ['{OCH} 골!','이건 우리 쪽이 웃는다'],
      yelT: ['우리 경고가 걸리네'], yelU: ['상대가 경고를 받네'], redT: ['우리 쪽 퇴장이네…'], redU: ['상대 퇴장이라 복잡하네'],
      bigT: ['우리도 아깝네'], bigU: ['우리 쪽은 한숨 돌렸다'], domT: ['우리 점유율이 높긴 하네'], sub: ['상대 교체가 신경 쓰인다'], rank: ['우리 순위도 봐야겠다'],
      ftW: ['오늘은 인정할게요','다들 수고했습니다'], ftL: ['{OCH} 승리!', '기분 좋게 갑니다'], ftD: ['우리도 비긴 건 아쉽네요'],
      idle: ['{o|가} 오늘 더 잘함', '{c} 팬들 오늘 왜 이렇게 조용해', '여기가 {c} 방송이야? ㅋㅋ', '{OCH} 가즈아', '오늘 우리 키퍼 폼 미쳤음', '{RA}석 분위기 좋다']
    },
    tac: {
      kick: ['오늘 {f} 들고 나왔네','첫 압박이 궁금하다'],
      goal: ['득점 전 움직임 다시 보고 싶다', '{a} 패스부터 다시 볼래'],
      conc: ['실점 직전 위치부터 보고 싶다'],
      sched: ['{n}일 뒤 또 경기네'], nosub: ['아직 선발 그대로인가'], rank: ['이대로 끝나면 {n}위 맞네'],
      sub: ['{p} 위치가 궁금하네', '교체 뒤 대형은 어때?'], half: ['전반 xG {xg} 대 {oxg}', '후반 첫 배치가 궁금하다'],
      late: ['이젠 경합마다 긴장된다'], bigU: ['기회 자체는 좋았는데'], bigT: ['위험한 순간이었네'],
      domU: ['점유율 {poss}%네'], domT: ['상대 점유 시간이 길구나'],
      loR: ['{p} 다음 터치 응원한다'], ftW: ['복기할 맛 나겠다'], ftL: ['어디서 갈렸는지 궁금하다'], ftD: ['나중에 다시 봐야겠다'],
      idle: ['지금 xG {xg} 대 {oxg}', '공 없을 때 위치가 궁금하네', '다들 대형 어떻게 보고 있어?', '오늘은 {f}네']
    },
    doom: {
      kick: ['오늘도 지겠지 뭐', '기대 안 함', '불안하다 불안해'], goal: ['좋긴 한데 곧 먹힐 듯', '이러다 역전당하는 게 우리 팀', '아직 기뻐하기 이르다'],
      conc: ['그럼 그렇지', '내 예상 적중', '오늘 몇 골 먹을까', '이번 시즌 힘들다'], redU: ['끝났다'], late: ['이제 먹힐 시간', '심장 약한 사람은 끄세요'],
      bigT: ['다음엔 들어간다 진짜'], ftW: ['이겼네…? 믿기지 않는다', '다음 경기는 지겠지'], ftL: ['그럼 그렇지', '{pos}위면 아직 괜찮… 아니다'], ftD: ['비긴 게 어디야'],
      idle: ['불안하다', '한 골이면 무너진다', '왜 이렇게 불안하지', '시계가 안 가', '이러다 먹히는 게 국룰', '이제 순위 보기도 떨려']
    },
    stat: {
      kick: ['최근 폼 {form}', '현재 {pos}위. 순위표도 궁금하네', '{o} 상대 기대 득점 비교 들어갑니다'],
      goal: ['{s}까지 왔다', '{a} 도움도 기록됐어'], conc: ['상대 xG {oxg}'],
      half: ['전반 슈팅 {sh} 대 {osh}', 'xG {xg} 대 {oxg}'], hiR: ['{p} 평점 {r} 찍었다'], loR: ['{p} 평점 {r}… 힘내'],
      ftW: ['오늘 xG {xg} 대 {oxg}'], ftL: ['슈팅 수는 {sh} 대 {osh}'], ftD: ['xG는 {xg} 대 {oxg}였네'],
      idle: ['현재 점유율 {poss}%', '슈팅 {sh} 대 {osh}', 'xG {xg} 대 {oxg}', '{p} 평점 {r}', '지금 순위 {pos}위']
    },
    newb: {
      kick: ['오늘 처음 왔어요','친구 따라 보러 왔어요'], goal: ['다들 무슨 응원가 불러요?', '이 장면 다시 볼 수 있나요?'],
      conc: ['어 우리가 먹은 거예요?', '저건 왜 골이에요?'], yelU: ['노란 카드 2번이면 어떻게 돼요?'], redT: ['빨간 카드는 퇴장이죠?'], half: ['이제 끝난 거예요?', '전반이 몇 분이에요?'],
      sched: ['{n}일 뒤에 또 해요? 안 힘들어요?'], nosub: ['교체는 안 해요?'], rank: ['이대로 끝나면 {n}위예요?'],
      sub: ['교체는 몇 번까지 돼요?'], ftW: ['이긴 거죠?? 축구 재밌다', '다음 경기도 볼래요'], ftL: ['진 거예요…? ㅠ'], ftD: ['비기면 승점 몇 점이에요?'],
      idle: ['오프사이드가 뭐에요?', '저 노란 옷은 심판이에요?', '우리 팀 몇 등이에요?', '{p} 이 선수 이름 멋있다', '점유율은 높으면 좋은 거죠?', 'xG가 뭐에요?', '축구 한 경기 몇 분이에요?']
    },
    old: {
      kick: ['킥오프 전엔 늘 긴장되지', '경기장 공기 냄새가 그립다'], goal: ['이런 골이 오래 남지', '옛날 우리 에이스 생각나네','{g}, 저 친구 물건이다'],
      conc: ['응원할 때가 왔네'], half: ['전반은 여기까지구나'], ftW: ['이럴 때 기분 참 좋지'], ftL: ['오래 보다 보면 이런 날도 있다'],
      idle: ['처음 경기장 갔을 때가 생각난다', '요즘 축구는 참 빠르다', '옛날 유니폼 아직 입는 사람?']
    },
    mom: {
      kick: ['우리 {mom} 화이팅 ❤', '{mom|아} 밥은 먹고 뛰니', '{mom} 오늘 다치지 마 ㅠㅠ'], goal: ['어머 어머 {mom}!!!', '우리 {mom} 최고야 ❤❤', '다들 {mom} 칭찬해주세요'],
      conc: ['{mom|아} 괜찮아 ❤'], yelU: ['심판님 우리 {mom} 착한 애예요'], loR: ['우리 {mom} 욕하지 마세요 ㅠㅠ', '{mom|이도} 열심히 하고 있어요'], hiR: ['봤죠? 우리 {mom} ❤'],
      sub: ['{mom|아} 응원한다 ❤'], ftW: ['{mom|아} 오늘 맛있는 거 해줄게', '다들 우리 {mom} 응원해줘서 고마워요'], ftL: ['{mom|아} 집에 와서 푹 자'], ftD: ['{mom|가} 다치지만 않으면 돼요'],
      idle: ['우리 {mom} 몇 번이에요? 화면에 잘 안 보여', '{mom} 오늘 머리 자른 거 보셨어요?', '{mom|아} 물 마셔', '다들 {mom} 예쁘게 봐주세요']
    },
    joke: {
      kick: ['치킨 시켰다', '라면 물 올렸다 1분만', '회사인데 몰래 보는 중 ㅋㅋ', '과제 미루고 왔다'], goal: ['치킨 오기 전에 골 ㅋㅋ', '방금 라면 국물 엎음', '부장님 지나가는데 소리 지를 뻔', '골 기념 야식 하나 더'],
      conc: ['라면 불었다', '실점 보고 체함', '이거 보고 과제 해야겠다'], half: ['화장실 런', '야식 2차 주문', '하프타임 = 냉장고 타임'], late: ['손톱 다 깨물었다', '심장아 버텨'],
      ftW: ['오늘 꿀잠 확정', '치킨이 더 맛있어짐'], ftL: ['치킨이 맛이 없어졌다', '내일 출근하기 싫다'], ftD: ['라면이나 하나 더'],
      idle: ['배고프다', '내일 월요일인 거 실화냐', '고양이가 키보드 밟음 ㄴㅇㄹ', '엄마가 그만 보래', '이 경기 끝나면 잔다 진짜', '리모컨 어디 갔지', '편의점 다녀옴', '라면 vs 치킨']
    },
    prophet: {
      kick: ['오늘 첫 골 누가 넣을까','예상 스코어 다들 어떻게 봐?'], goal: ['내 예상하고 비교해 봐야지','다음 골도 궁금한데'],
      conc: ['예상 다시 해야겠네'], ftW: ['예상보다 기분이 좋다'], ftL: ['다음 경기는 어찌 될까'], ftD: ['무승부였네 결국'],
      idle: ['다음 골은 누구 몫일까', '골 나올 것 같지 않아?', '느낌이 온다']
    }
  };

  // More voices in today's chat style (community and streaming habits: ㅋㅋ, 초성, 2222, 밈). Merged into L.
  var L2 = {
    crowd: {
      kick: ['ㅎㅇㅎㅇ', '시작했다', '오늘 몇 대 몇 봄?', '방금 들어옴 뭐임', '1빠', '자리 잡았다', '선발 ㄱㅊ?', '킥오프 ㄱㄱ', '오늘 도파민 터지는 경기 원함'],
      goal: ['와','가자!','골이다!','이게 들어가네','와 소름','이 맛에 축구 봄','방금 거 다시 보자','{g} 오늘 좋네'],
      conc: ['아','하…','방금 뭐였지','그럴 수 있어'],
      yelU: ['우리 경고네'], yelT: ['상대 옐로네'], redU: ['아 퇴장…'], redT: ['저쪽에 레드네'],
      sub: ['교체 ㅇㅋ', '이제 바꾸네', '드디어'], half: ['ㅎㅌ', '화장실 ㄱ', '후반 기대', '전반 총평: ㅋㅋ', '하프타임 광고 스킵하고 싶다'], half2: ['후반도 기대된다', '자 이제 진짜'],
      late: ['손에 땀남','제발','추가시간 얼마나 될까?'], bigU: ['아깝다','이거 진짜 아쉽다'], bigT: ['살았다','휴','심장 철렁'],
      domU: ['공은 우리가 더 잡네'], domT: ['상대가 더 오래 잡네'], hiR: ['{p} 오늘 눈에 띈다'], loR: ['{p} 아직 응원한다'],
      ftW: ['이겼다','꿀잠 확정','수고하셨습니다','하이라이트 보러 감'], ftD: ['비겼네','애매하다'], ftL: ['졌네','오늘은 여기까지','아쉽다'],
      idle: ['오늘 채팅 재밌네', '나만 긴장되나?', '방금 들어왔는데 어때?', '끝까지 봐야지', '다들 집중하고 있네','퇴근하고 바로 켬','같이 보니 좋다','오늘도 여기서 응원 중']
    },
    jjin: { goal: ['이게 {c} 축구다'], idleW: ['오늘 낭만 있다'], ftW: ['오늘은 웃으며 돌아간다'] },
    troll: { goal: ['일단 좀 더 보자'], conc: ['아쉽네 이건'], idle: ['그건 좀 다르게 봤어','다들 의견이 갈리네'] },
    tac: { idle: ['공 받기 전 움직임이 궁금해'], conc: ['저 장면 다시 보고 싶다'] },
    doom: { idle: ['나락 감지 센서 울림', '불안 불안', '이러다 멸망전 간다'], goal: ['좋은데 불안함 ㅋㅋ'] },
    newb: { idle: ['침대축구가 뭐예요?', '딸깍골이 뭐예요?', '2222가 무슨 뜻이에요?'] },
    joke: { idle: ['커피가 다 식었네','잠깐 일어나면 꼭 골 나오더라','간식 챙겨 온 사람?'], goal: ['소리 지를 뻔했다'] }
  };
  Object.keys(L2).forEach(function (per) { L[per] = L[per] || {}; Object.keys(L2[per]).forEach(function (sit) { L[per][sit] = (L[per][sit] || []).concat(L2[per][sit]); }); });
  // The chat manager (always there) and donation lines.
  // The stream's own people (jacob: the manager and the BJ chat now and then). They carry badges, like on a real stream.
  var STAFF = {
    // jacob: the BJ is a member of our club's PR team streaming the match: on our side, plugs the club, and cracks bad jokes.
    bj: {
      kick: ['안녕하세요. {c} 경기 함께 봐요!', '킥오프부터 같이해 주셔서 고맙습니다.', '오늘 {o}전, 어느 장면이 제일 기대되세요?'],
      goal: ['들어갔습니다! {c} 득점이에요!', '여러분 방금 골 보셨나요?', '우리 골입니다! 지금 {s}예요.'],
      conc: ['아쉬운 실점이네요.','실점해도 힘찬 응원 부탁드려요.'],
      half: ['전반 끝! 그 사이에 구단 스토어 한 번 들러주세요 ㅋㅋ (진심)', '전반 어떻게 보셨어요? 채팅으로 평점 ㄱㄱ', '하프타임이니까 홍보팀도 물 한 잔 마실게요', '후반엔 무조건 넣는다 저는 믿습니다 (홍보팀 공식 입장)'],
      late: ['마지막까지 눈을 떼기가 어렵네요.', '끝까지 같이 지켜봐요!'],
      ftW: ['이겼습니다! 여러분도 수고하셨어요.', '승리로 마무리하네요. 오늘의 주인공은 누구였나요?'],
      ftD: ['무승부로 마쳤네요. 끝까지 함께해 주셔서 감사합니다', '아쉽지만 다음 경기 기대해봅시다'],
      ftL: ['아쉽게 졌네요. 끝까지 봐주셔서 감사해요.', '다음 경기에도 함께 응원해요.'],
      idle: ['채팅 다 보고 있어요 ㅋㅋ', '오늘 시청자분들 많네요 팀장님 보고 계세요?', '{p} 오늘 어때요 여러분?', '구독 안 하신 분들 구독 부탁드려요 ㅎㅎ', '여러분 오늘 스코어 예상 한번 해보세요'],
      joke: ['채팅 읽다가 골 놓치면 제가 제일 아쉬워요','오늘 응원 소리로 목 풀고 왔어요','우리 팀 응원가는 어디서 들어도 반갑죠?'],
      promo: ['📢 응원하는 선수 이름도 채팅에 남겨 주세요','📢 오늘 경기 함께 봐 주셔서 고맙습니다','📢 경기 후 가장 기억에 남는 장면도 알려 주세요'],
      thank: ['{n}님 {amt} 감사합니다!!', '{n}님 ' + CUR.name + ' 감사해요 ㅠㅠ 구단에서 사인볼 드려야 하는데', '와 {n}님 {amt}!! 감사합니다!!', '{n}님 감사합니다~ 메시지 잘 읽었어요'],
      gift: ['{n}님 구독권 선물 감사합니다!!', '와 {n}님 통 크시다 ㅋㅋ 홍보팀 스카우트하고 싶네'],
      read: ['ㅋㅋㅋ {n}님 말 맞아요', '{n}님 ㅋㅋㅋ 그건 공식 채널에서 대답 못 해요', 'ㅇㅈ합니다 {n}님', '{n}님 반가워요~']
    },
    // jacob ("사람들 반응하게"): the chat answers the PR guy's jokes and plugs.
    bjre: {
      joke: ['홍보팀도 축구 보느라 바쁘겠네', '다들 같은 마음이네요', '저도 응원가 좋아해요'],
      promo: ['홍보팀 반가워요','함께 보니 더 좋네','나도 한마디 남겨야지'],
      any: ['홍보팀 ㅋㅋㅋ', 'ㅋㅋㅋ 공식 채널 맞음?', 'BJ 텐션 좋다', 'ㅋㅋ 오늘 컨디션 좋네']
    },
    mgr: {
      kick: ['📌 욕설·도배·분탕은 바로 채금입니다', '📌 상대 팬분들도 환영해요. 매너 채팅 부탁드려요'],
      greet: ['{n}님 어서오세요~', '{n}님 반가워요 ㅎㅎ', '{n}님 오랜만이에요!'],
      ban: ['{n}님 30초 채금입니다 ㅋㅋ', '{n}님 경고 1회입니다', '{n}님 도배 그만요~ 채금'],
      poll: ['📊 투표! 후반 첫 골 누가? 1번 우리 2번 {o}', '📊 투표! 오늘 MOM은? 1번 {p} 2번 {a}', '📊 투표! 최종 스코어 1번 이긴다 2번 비긴다'],
      notice: ['📌 하이라이트는 경기 끝나고 올라갑니다', '📌 채팅 속도 빠르면 슬로우 걸려요', '📌 스포 금지! 다른 경기 결과 얘기는 자제요']
    }
  };
  var MODL = {
    goal: ['⚽ {m}\' {g} 골! {S}'], conc: ['😣 {m}\' 실점… {S}', '{o} 득점 · {S}'], redU: ['🟥 {p} 퇴장'], redT: ['🟥 상대 {p} 퇴장!'],
    half: ['⏸ 전반 종료 · {S}'], half2: ['▶ 후반 시작!'], ftW: ['🏁 경기 종료 · {S} 승리!'], ftD: ['🏁 경기 종료 · {S} 무승부'], ftL: ['🏁 경기 종료 · {S} 패배'],
    slow: ['🐢 채팅 폭주! 슬로우 모드 10초', '🐢 채팅이 너무 빨라요. 잠깐 천천히!'], ban: ['🔇 {n}님 30초 채팅 금지 (분탕)', '🔇 {n}님 퇴장 조치 (도배)', '🔇 {n}님 경고 1회 (선 넘음)'],
    rule: ['📌 상대 팬도 환영해요. 욕설·도배는 채팅 금지!', '📌 오늘의 매치데이 채팅에 오신 걸 환영합니다'], join: ['📺 {m}분부터 채팅에 들어왔어요']
  };
  var DON = {
    kick: ['오늘 이기면 한 번 더 쏩니다', '응원 화력 지원!', '{c} 승리 기원', '선수들 화이팅!!'],
    goal: ['{g} 골 기념!!!', '골 넣으면 쏜다고 했지 ㅋㅋ', '치킨값 보탭니다', '{g} 사랑해요', '이 골은 못 참지'],
    conc: ['이거 먹고 힘내라', '아직 안 끝났다 화이팅', '끝까지 응원한다'], half: ['후반 화이팅 기원', '하프타임 간식비'],
    ftW: ['승리 축하합니다!!', '오늘 MVP {p}에게', '역시 {c}'], ftL: ['다음 경기 응원합니다', '수고했다 선수들아'], ftD: ['비겼지만 끝까지 응원했어요'],
    idle: ['그냥 쏘고 싶었음', '채팅창 분위기 좋네요', '{p} 응원합니다', '채팅창 분위기 최고라 쏨']
  };
  // How many lines each moment pulls out, and who is in the crowd for it.
  var BURST = { kick: [7, 10], goal: [12, 18], conc: [8, 12], yelU: [2, 4], yelT: [2, 3], redU: [5, 8], redT: [5, 8], sub: [2, 3], half: [6, 9], half2: [3, 5], late: [4, 6],
    bigU: [3, 6], bigT: [3, 5], domU: [2, 3], domT: [2, 3], hiR: [2, 4], loR: [3, 5], ftW: [12, 16], ftD: [7, 10], ftL: [9, 12] };
  // fan-pulse-v1 · award-talk-v1 · first-cap-v1 (jacob 12-09 23:48 KST "1,2,3,4 다 좋은데 … 너무 베끼는 느낌 안 나게"): our own takes.
  //   pulse = 감독 지지율, a number from the last five results and today's score, shown in the chat head; the room talks about it at kick-off
  //   award = a prize FM has already announced for one of our players (d.awards), cheered once at the next kick-off
  //   debut / kid = a man with no appearance this season, or a teenager, gets his own welcome
  (function () { var add = function (per, o) { var P = L[per] || (L[per] = {}); Object.keys(o).forEach(function (k) { if (!P[k]) P[k] = o[k]; }); };
    add('jjin', { appHi: ['감독님 오래오래 계세요', '감독님 믿고 갑니다', '요즘 축구 볼 맛 난다'], appLo: ['그래도 오늘은 믿어본다', '오늘은 달라야 한다'], award: ['{p} 수상 축하!!', '{p} 받을 만했지'], debut: ['{p} 첫 출전 응원!', '{p} 떨지 마라'], first: ['{p} 시즌 첫 출전이네', '{p} 기다렸다'], kid: ['{p} 미래다', '{p} 잘 키우자'] });
    add('crowd', { appHi: ['요즘 분위기 미쳤음', '지지율 실화냐 ㅋㅋ'], appLo: ['요즘 분위기 싸늘함', '오늘 반등 좀 하자'], award: ['{p} 한턱 쏴라 ㅋㅋ', '{p} 상 탔다며 ㄷㄷ'], debut: ['{p} 누구임? 기대됨', '{p} 첫 경기 화이팅'], first: ['{p} 오랜만이다', '{p} 드디어 나오네'], kid: ['{n}살이 벌써 1군 ㄷㄷ', '{p} 아직 {n}살 ㄷㄷ'] });
    add('old', { appHi: ['이런 시절이 다시 오다니'], appLo: ['이럴 때일수록 응원이다'], award: ['{p} 우리 자랑이다'], kid: ['{p} 나이에 난 뭐 했나'] });
    add('joke', { appHi: ['감독 동상 모금 시작함'], award: ['{p} 소감 한마디 해'] });
    add('doom', { appLo: ['요즘 볼 때마다 한숨', '오늘도 지면 진짜 위기'] });
    add('tac', { appLo: ['전술 변화가 필요함'] });
    add('troll', { appLo: ['지지율 바닥 뚫겠네 ㅋㅋ'] });
    add('stat', { award: ['{p} 기록이 증명함'] });
    add('youth', { debut: ['{p} 드디어 나온다 ㅠ', '{p} 데뷔전 화이팅'], kid: ['{p} {n}살 실화냐', '{p} 쑥쑥 커라'] });
    /* fc-around-v1 (ov-up6): a goal at another ground that matters to us (a team within three places, or the leader). {n} = that club */
    add('jjin', { osGood: ['{n} 실점 ㅋㅋㅋ', '{n} 먹혔다!!', '다른 구장 소식 좋다', '순위표 보는 맛 ㅋㅋ'], osBad: ['{n} 골 넣었네 ㅡㅡ', '{n} 넣었다고? ㅠ', '우리만 이기면 됨', '남 신경 쓰지 말자'] });
    add('crowd', { osGood: ['{n} 먹혔대 ㅋㅋ', '오 {n} 실점', '다른 경기장 굿굿'], osBad: ['{n} 득점 ㄷㄷ', '{n} 따라온다', '저쪽도 한 골 넣음'] });
    add('stat', { osGood: ['{n} 실점, 순위 계산 다시', '순위표 다시 봐야 함'], osBad: ['{n} 득점, 순위 변동 각'] });
    add('old', { osGood: ['라디오로 들었는데 {n} 실점'], osBad: ['{n} 득점이란다 ㅠ'] });
    add('joke', { osGood: ['{n} 키퍼 고맙다 ㅋㅋ'], osBad: ['{n} 오늘따라 잘 넣네'] });
    add('rival', { osGood: ['남의 경기 보고 웃냐 ㅋㅋ'] });
  })();
  function fanPulse(d, s) { var r = (d && d.recent || []).slice(0, 5), v = 50, w = [10, 8, 6, 5, 4]; r.forEach(function (g, i) { var x = g && g.res; v += x === 'W' ? w[i] : x === 'L' ? -w[i] : 0; }); if (s && s.min > 0) v += Math.max(-12, Math.min(12, ((+s.us || 0) - (+s.ts || 0)) * 5)); return Math.max(6, Math.min(97, Math.round(v))); }
  function awardNews(d) { try { var gd = Date.parse(String(d.gameDate || '').slice(0, 10)); if (!gd) return null; var cn = function (x) { x = String(x || ''); try { if (Y.cleanName) x = Y.cleanName(x); } catch (e) { } return x; }, sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name) sq[cn(p.name)] = 1; });
      var S = Y.loadJson('yagobi.fc.aws', null), first = !S; S = S || {}; var best = null;
      (d.awards || []).forEach(function (a) { if (!a || !a.name || !a.winner || !a.date) return; var ad = Date.parse(String(a.date).slice(0, 10)), k = String(a.name) + '|' + cn(a.winner) + '|' + String(a.date).slice(0, 10); if (!ad || S[k]) return; S[k] = 1; if (first || gd - ad < 0 || gd - ad > 40 * 864e5 || !sq[cn(a.winner)] || /감독/.test(a.name)) return; if (!best || ad > best.ad) best = { ad: ad, name: String(a.name), p: last(cn(a.winner)) }; });
      var ks = Object.keys(S); if (ks.length > 300) { var S2 = {}; ks.slice(-200).forEach(function (k) { S2[k] = 1; }); S = S2; } Y.saveJson('yagobi.fc.aws', S); return best; } catch (e) { return null; } }
  // who steps on for the first time this season / as a teenager (only once the season is under way, so the opening day is not all 'debuts')
  function capKind(d, name) { try { var cn = function (x) { x = String(x || ''); try { if (Y.cleanName) x = Y.cleanName(x); } catch (e) { } return x; }, sq = d && d.squad || [], mx = 0, me = null, nm = cn(name); sq.forEach(function (p) { if (!p) return; mx = Math.max(mx, +p.apps || 0); if (p.name === name || cn(p.name) === nm) me = p; }); if (!me) return null; var ag = +me.age || 0; if (mx >= 5 && me.apps != null && +me.apps === 0 && !(+me.starts > 0)) return { k: me.joinedMid === true || (ag >= 15 && ag <= 21) ? 'debut' : 'first' }; if (ag >= 15 && ag <= 19 && (+me.apps || 0) <= 5) return { k: 'kid', n: ag }; } catch (e) { } return null; }
  var WHO = {
    goal: { jjin: 10, troll: 1.5, rival: 1.5, tac: 1.5, stat: 1.2, newb: 1, old: 1, mom: 1, joke: 1.2, prophet: 0.8, doom: 0.8, crowd: 7, live: 2.5, abroad: 1.5, youth: 1, xfer: 1, caster: 2, capo: 2, press: 1, fmer: 1.2 },
    conc: { jjin: 4, troll: 3, rival: 4, tac: 2, doom: 2, stat: 1, newb: 1, old: 1, mom: 0.5, joke: 1, crowd: 5, live: 1.2, abroad: 0.8, xfer: 1.5, caster: 1, capo: 1.5, press: 0.8, fmer: 1.2 },
    ftW: { jjin: 9, troll: 1, rival: 1.5, tac: 1.5, stat: 1.2, newb: 1, old: 1.2, mom: 1, joke: 1, prophet: 0.6, doom: 0.8, crowd: 5, live: 1.5, abroad: 1, youth: 0.8, caster: 1, capo: 1.2, press: 1, fmer: 1 },
    ftL: { jjin: 3, troll: 3, rival: 4, tac: 2, doom: 2, stat: 1, old: 1.2, mom: 0.8, joke: 1, newb: 0.6, prophet: 0.5, crowd: 5, live: 1, abroad: 0.8, xfer: 1.2, press: 1, fmer: 1 }
  };

  // ── one match's chat ──
  var C = null, TIMER = null;
  // ── regulars across matches (jacob: heavy fans stand out): a fan club kept per career in this browser ──
  // careerKey 'fanclub' = { fans: { nick: { per, don, sub, n, xp } }, bj, mgr }. Levels from activity + donations;
  // badges: 👑 회장 (the top donor), 💜 열혈팬 (10만원+), 💚 팬클럽 (1만원+), ⭐/💎 subscription months, Lv chip.
  var FC = null, FC_KEY = null, FC_DIRTY = 0, FC_SHARED = false;
  // 🔗 jacob: what is bought stays bought in every save (new saves too). Default: one shop for all saves ('yagobi.shopall').
  // Default (jacob): one shop per save; 'yagobi.shopmode' = 'all' shares it. The fan club itself always belongs to its save.
  var SHOP_ALL = 'yagobi.shopall';
  function shopShared() { try { return localStorage.getItem('yagobi.shopmode') === 'all'; } catch (e) { return false; } }
  function shopMerge(list) {   // first time: every save's shop folded into one (bought items, coins, achievements, cards)
    var G = Object.assign({}, list[0] || {}, { earned: 0, spent: 0, own: {}, eq: {}, wish: {}, paid: {}, snd: true, gift: 0, v2: 1, log: [], sea: {}, cards: [], ach: { st: {}, got: {}, paid: 0, init: 1, hid: {}, hcnt: {} } });
    list.forEach(function (x) { if (!x) return; G.earned += x.earned || 0; G.spent += x.spent || 0; Object.keys(x.own || {}).forEach(function (k) { G.own[k] = 1; }); Object.keys(x.wish || {}).forEach(function (k) { G.wish[k] = 1; });
      Object.keys(x.paid || {}).forEach(function (k) { if (x.own && x.own[k] && !G.paid[k]) G.paid[k] = x.paid[k]; });
      Object.keys(x.sea || {}).forEach(function (k) { G.sea[k] = (G.sea[k] || 0) + x.sea[k]; }); G.log = G.log.concat(x.log || []); if (x.goods) G.goods = gdJoin(G.goods, x.goods); G.cards = G.cards.concat(x.cards || []); if (x.tried) { G.tried = G.tried || {}; Object.keys(x.tried).forEach(function (k) { G.tried[k] = x.tried[k]; }); }
      var a = x.ach; if (a) { Object.keys(a.st || {}).forEach(function (k) { G.ach.st[k] = (k === 'view' || k === 'streak') ? Math.max(G.ach.st[k] || 0, a.st[k]) : (G.ach.st[k] || 0) + a.st[k]; }); Object.keys(a.got || {}).forEach(function (k) { G.ach.got[k] = a.got[k]; }); Object.keys(a.hid || {}).forEach(function (k) { G.ach.hid[k] = a.hid[k]; }); Object.keys(a.hcnt || {}).forEach(function (k) { G.ach.hcnt[k] = (G.ach.hcnt[k] || 0) + a.hcnt[k]; }); G.ach.paid += a.paid || 0; } });
    Object.keys(YS_PRICES).forEach(function (id) { ysFold(G, id); });
    G.log.sort(function (a, b) { return String(b.day).localeCompare(String(a.day)); }); G.log = G.log.slice(0, 60); G.cards.forEach(function (c, i) { c.no = G.cards.length - i; }); G.cardN = G.cards.length;
    return G;
  }
  // wallet-v2: FM's "save as" names the save "<name> (v03)", which used to start a brand-new fan club (1,050 Y) and hid the real one.
  // The fan club now lives under the save's name without that suffix, so every file of the same career shares it; the old keys stay as backups.
  function fcCanon(c) { var p = String(c).split('|'); p[0] = p[0].replace(/^"|"$/g, '').replace(/\s*(\(v?\d+\)|-\s*(copy|복사본))\s*$/i, '').replace(/\s+/g, ' ').trim(); return p.join('|'); }
  function fcKeyOf(d) { return d && d.career ? 'yagobi.fanclub.' + fcCanon(d.career) : d && d.club ? Y.careerKey(d, 'fanclub') : null; }
  function fcSync(d) { d = d || (Y.state && Y.state.data); var k = fcKeyOf(d); if (k && (k !== FC_KEY || FC_SHARED !== shopShared())) { if (FC && FC_KEY && FC_SHARED === shopShared()) { try { fcSave(true); } catch (e) { } } return fcLoad(d); } return FC; }
  var walletBusy = false;
  function walletReady(k, toggle) {
    var R = Y.records, raw = R.get(k), shared = toggle || shopShared();
    if (raw === undefined || walletBusy) return false;
    if (shared && R.get(SHOP_ALL) === undefined) return false;
    var all = shared && R.get(SHOP_ALL) === null;
    if (raw != null && !all) return true;
    if (!R.keys) return false; // only main can establish a new wallet
    var me = fcCanon(k.slice(15));
    var keys = R.names().concat(Y.store.sjKeys()).filter(function (x) {
      return x.startsWith('yagobi.fanclub.') && x !== k && (all || fcCanon(x.slice(15)) === me);
    });
    if (!keys.length) return true;
    walletBusy = true;
    (async function () {
      var shops = new Map(), best, score = -1;
      for (var x of new Set(keys)) {
        var c = fcCanon(x.slice(15));
        if (c === me && raw != null) continue;
        var o = JSON.parse(await R.read(x,true));
        if (!o) throw Error('wallet unavailable');
        var t = o.shop, v = t ? (t.earned || 0) + (t.spent || 0) : 0;
        if (c === me) {
          v += Object.keys(o.fans || {}).length;
          if (v > score) { score = v; best = o; best.from = x; }
        } else if (t && (!shops.has(c) || v > shops.get(c).v)) shops.set(c,{v:v,s:t});
      }
      if (best && await R.read(k,true) === null) {
        if (!Y.saveJson(k,best)) throw Error('adoption failed');
        await R.flush();
      }
      if (all && await R.read(SHOP_ALL,true) === null) {
        var cur = FC_KEY === k && FC ? FC.shop : (JSON.parse(await R.read(k,true)) || {}).shop;
        var L = Array.from(shops.values(), function (z) { return z.s; });
        if (cur) L.unshift(cur);
        var G = shopMerge(L);
        if (cur) { G.eq = cur.eq || {}; G.snd = cur.snd !== false; }
        if (R.get(SHOP_ALL) === null && !Y.saveJson(SHOP_ALL,G)) throw Error('merge failed');
        await R.flush();
      }
      walletBusy = false;
      if (toggle && FC_KEY === k) shopMode(true);
      else if (fcKeyOf(Y.state.data) === k) fcSync();
    })().catch(function (e) { walletBusy = false; Y.diag('wallet',e); });
    return false;
  }
  function fcLoad(d) {
    var k0 = fcKeyOf(d); if (!k0) return FC;
    if (!walletReady(k0)) return null;
    FC_SHARED = shopShared(); FC_KEY = k0; FC = Y.loadJson(FC_KEY, null) || {}; FC.fans = FC.fans || {};
    if (shopShared()) { var G = shopAllLoad(); if (G) FC.shop = G; }
    try { fcClub(d); } catch (e) { }
    try { fcNickSweep(d); } catch (e) { }
    fcBase(); return FC;
  }
  // fc-club-v1 (블랙번 8/7 ㊶: after the move the chat still had '버밍엄공식TV' · '버밍엄사랑53' · '1998부터버밍엄2'): the regulars and the club's PR
  // man belong to a club. A move puts them away under FC.byClub[old club] (back if he returns); the wallet · cards · 업적 stay with the career.
  // Fan clubs from before this fix have no FC.club: fans first seen before the day he joined (clubjoin J[club].at) were the old club's.
  function fcClub(d) { var c = d && d.club; if (!c || !FC || FC.club === c) return;
    var at = null, olds = []; try { var CJ = Y.loadJson(Y.careerKey(d, 'clubjoin'), null) || {}, J = CJ.J || {}; at = J[c] && J[c].at ? String(J[c].at).slice(0, 10) : null; olds = Object.keys(CJ.seen || {}).filter(function (x) { return x && x !== c; }).map(function (x) { return String(x).split(/\s+/)[0].slice(0, 3); }).filter(function (x) { return x.length >= 2; }); } catch (e) { at = null; }
    var old = FC.club || (at ? '_prev' : null); if (!old) { FC.club = c; return; }
    var B = FC.byClub || (FC.byClub = {}), gone = {}, keep = {}; Object.keys(FC.fans || {}).forEach(function (n) { var f = FC.fans[n]; if (FC.club || !f || !f.since || String(f.since).slice(0, 10) < at || olds.some(function (o) { return n.indexOf(o) >= 0; })) gone[n] = f; else keep[n] = f; });
    B[old] = { fans: gone, bj: FC.bj || null, bjPR: FC.bjPR || 0, mgr: FC.mgr || null }; var back = B[c]; if (back) delete B[c];
    FC.fans = back ? back.fans || {} : keep; FC.bj = back ? back.bj : null; FC.bjPR = back ? back.bjPR : 0; FC.mgr = back ? back.mgr : FC.mgr; FC.club = c;
    try { fcSave(true); } catch (e) { } }
  // fc-club-v2 (PC 12-07 브롬리전: 블랙번 채팅에 '버밍엄팬18' · '오늘도버밍엄13' · '버밍엄사랑53'): fc-club-v1 stamps FC.club without a clean-up when the
  // join day was not known yet, and then never looks again. So on every load the regulars whose nick carries ANOTHER club's name (the name templates of
  // CLUBN / nickFor) are put away under FC.byClub._old, and the PR man too. Nicks without a club name stay.
  var NICK_CLUB = [/^(.{2,8}?)(뽕|시즌권|유스출신|못잃어|없인못살아|놈|직관러|홈석|응원단장|ㅅㄹㅎ|10년차|가자|최고다ㅠ|할배|원년|바라기\d*|평생\d*|사랑\d*|의심장\d*|팬\d*)$/, /^(?:나는|only|그시절|오늘도)(.{2,8}?)\d*$/, /^\d{4}부터(.{2,8}?)\d*$/];
  function nickClub(n) { n = String(n || ''); for (var i = 0; i < NICK_CLUB.length; i++) { var m = NICK_CLUB[i].exec(n); if (m && m[1]) return m[1]; } return ''; }
  function fcNickSweep(d) { if (!FC || !FC.fans || !d || !d.club) return; var cs = shortName(Y.myTeamName ? Y.myTeamName(d) : d.club); if (!cs || cs.length < 2) return;
    // only names that really are clubs count (so '치킨사랑' · '조용한팬' stay): clubs this career has seen, the league table, recent opponents, clubs already put away
    var known = {}, kn = function (x) { x = shortName(x); if (x && x.length >= 2) known[x] = 1; };
    try { var CJ = Y.loadJson(Y.careerKey(d, 'clubjoin'), null) || {}; Object.keys(CJ.seen || {}).forEach(kn); Object.keys(CJ.J || {}).forEach(kn); } catch (e) { }
    try { (d.table || []).forEach(function (r) { kn(r && (r.team || r.name || r.club)); }); (d.recent || []).forEach(function (r) { kn(r && r.opp); }); Object.keys(FC.byClub || {}).forEach(kn); } catch (e) { }
    var mine = function (x) { return !x || !known[x] || x === cs || cs.indexOf(x) >= 0 || x.indexOf(cs) >= 0; }, B = null, n = 0;
    Object.keys(FC.fans).forEach(function (k) { var x = nickClub(k); if (mine(x)) return; B = B || (FC.byClub = FC.byClub || {}); var O = B._old || (B._old = { fans: {} }); O.fans = O.fans || {}; O.fans[k] = FC.fans[k]; delete FC.fans[k]; n++; });
    if (FC.bj && typeof FC.bj === 'string') { var pr = /^(.{2,8}?)(?: 홍보팀|공식TV| 미디어팀)$/.exec(FC.bj) || /^홍보팀막내_(.{2,8})$/.exec(FC.bj); if (pr && !mine(pr[1])) { FC.bj = null; FC.bjPR = 0; n++; } }
    if (n) { try { fcSave(true); } catch (e) { } } }
  function shopAllLoad() { return Y.loadJson(SHOP_ALL,null); }
  // club-goods-v1: a 기념 상품 is never dropped by a merge, and of two copies the one that sold at more matches is the newer one
  function gdJoin(a, b) { if (!a || !b) return a || b; var by = {}, L = []; a.concat(b).forEach(function (g) { if (!g) return; var k = g.c + '|' + g.id, w = by[k]; if (w == null) { by[k] = L.length; L.push(g); } else if (g.r.length > L[w].r.length) L[w] = g; }); return L; }
  // One match of sales, booked with the match pay, so it is paid as rarely as the match itself: never for a replay, a reload or the other window.
  var GD_Y = { w: 130, d: 100, l: 80 };
  function gdSell(sh, s, sea) {
    if (C.econ.parts[1] && C.econ.parts[1][2] === '친선') return;
    var g = (sh.goods || []).filter(function (x) { return x.c === FC_KEY && x.r.length < 5; })[0]; if (!g || g.r.some(function (x) { return x.id === C.id; })) return;
    var res = RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd', v = GD_Y[res] * CUR.per;
    g.r.push({ id: C.id, o: C.ctx.os, w: res, v: GD_Y[res] }); sh.earned += v; sh.sea = sh.sea || {}; sh.sea[sea] = (sh.sea[sea] || 0) + v; sh.last.gd = { n: g.who, k: g.k, v: GD_Y[res], end: g.r.length === 5 ? 1 : 0 };
  }
  function shMerge(SH, SK) { if (!FC || FC_SHARED !== shopShared()) return; if (SH == null) { SH = shopShared(); SK = SH ? SHOP_ALL : FC_KEY; }
    try { var O = Y.loadJson(SK, null), os = SH ? O : O && O.shop, ms = FC.shop, mg = ms && ms.goods;
      if (os && ms && fcAhead(os)) fcRebase(os, SH ? Y.loadJson(FC_KEY, null) : O);   // coin-2win-v1: the other window settled a match since this one read the store
      else if (os && ms && ((os.ret2 && !ms.ret2) || (os.ret3 && !ms.ret3) || (os.ret4 && !ms.ret4) || (os.ret8 && !ms.ret8) || (os.v3 && !ms.v3))) { FC.shop = os; fcBase(); }   // shop-tidy-v2b: this copy predates the patch's refund / gift → take the store's shop as a whole
      else if (os && ms && (os.rev || 0) > (ms.rev || 0)) {
        // yb-2win-v1: YagoBet now pays the wallet mid-match (not only at the settle), so earned/spent move by this window's own change
        // on top of the newer copy (before: spent was copied and earned kept → a win paid by the other window could be saved over)
        var dE = FC_B ? (ms.earned || 0) - FC_B.e : null, dS = FC_B ? (ms.spent || 0) - FC_B.s : null;
        YB_MERGE.concat(['own', 'eq', 'paid', 'wish', 'snd', 'bet', 'betLog', 'toto', 'ttW', 'ttLog', 'ttPin', 'ttFree', 'ttSt', 'ttSE', 'x3', 'ret3', 'ret4', 'ret8', 'rfd', 'rlog', 'lvx', 'looks', 'tried', 'shop2Deal', 'shop2Off', 'shop2Links', 'shop2ToneBefore', 'wtMirror', 'shop2Trim', 'shop2Detached', 'dex', 'rev']).forEach(function (k) { if (os[k] !== undefined) ms[k] = os[k]; else if (k === 'paid' || k === 'bet' || /^shop2/.test(k) || k === 'wtMirror' || YB_MERGE.indexOf(k) >= 0) delete ms[k]; });
        if (dE != null) { ms.earned = (os.earned || 0) + dE; ms.spent = Math.max(0, (os.spent || 0) + dS); FC_B.e = os.earned || 0; FC_B.s = os.spent || 0; } else ms.spent = os.spent;
      }
      if (os && os.goods && FC.shop) FC.shop.goods = gdJoin(mg, os.goods); } catch (e) { } }
  var YB_MERGE = ['ybB', 'ybN', 'ybNL', 'ybNW', 'ybNH', 'ybX', 'ybS6', 'ybS6L', 'ybFx', 'ybFl', 'ybFlN', 'ybE', 'ybOd'];   // yb-up-v1 keys: the newer window's copy wins
  function fcSave(force) { if (!FC || !FC_KEY) return; if (!force && Date.now() - FC_DIRTY < 15000) return; FC_DIRTY = Date.now();
    var ks = Object.keys(FC.fans); if (ks.length > 160) ks.sort(function (a, b) { return (FC.fans[a].xp || 0) - (FC.fans[b].xp || 0); }).slice(0, ks.length - 160).forEach(function (k) { delete FC.fans[k]; });
    // the shop's own choices (bought, worn, wished) may have been saved by the other window: the newer ones win
    var SH = shopShared(), SK = SH ? SHOP_ALL : FC_KEY;
    if (SH !== FC_SHARED) return false;
    shMerge(SH, SK);
    if (SH && FC.shop) {
      if (Y.saveJson(SHOP_ALL, FC.shop) === false) return false;
      var keep = FC.shop; delete FC.shop;
      try { Y.saveJson(FC_KEY, FC); } finally { FC.shop = keep; }
    } else if (Y.saveJson(FC_KEY, FC) === false) return false;
    fcBase();
    return true;
  }
  // coin-2win-v1 (coin audit 12-11): the main window and the in-game overlay each hold a copy of the fan club. When one settles a match
  // (jar, bet, league, paid list) and the other then saves its older copy (a card coin, an achievement page, a title), the match was lost
  // from the jar and the settled bet came back (its stake refunded again at the next match), or the match was settled a second time.
  // FC_B = what this window last read or wrote; a save over a newer settlement starts from the stored copy and adds only this window's own changes.
  var FC_B = null;
  function fcBase(o) { try { var s = o || FC && FC.shop; if (!s) { FC_B = null; return; } var A = s.ach || {}; FC_B = { la: s.last && s.last.at || 0, e: s.earned || 0, s: s.spent || 0, ap: A.paid || 0, pot: JSON.parse(JSON.stringify(s.pot || {})), got: Object.keys(A.got || {}).reduce(function (o, k) { o[k] = 1; return o; }, {}), hid: Object.keys(A.hid || {}).reduce(function (o, k) { o[k] = 1; return o; }, {}) }; } catch (e) { FC_B = null; } }
  function fcAhead(os) { var la = os.last && os.last.at || 0; return !!(FC_B && la && la !== FC_B.la && la > ((FC.shop.last && FC.shop.last.at) || 0)); }
  function fcRebase(os, Of) {
    var ms = FC.shop, B = FC_B, N = JSON.parse(JSON.stringify(os)), MA = ms.ach || {}, NA = N.ach = N.ach || { st: {}, got: {}, paid: 0 }, dup = 0;
    NA.got = NA.got || {}; NA.hid = NA.hid || {};
    Object.keys(MA.got || {}).forEach(function (k) { if (B.got[k]) return; if (NA.got[k]) { if (MA.got[k] > 0) dup += achPay(+k.split('.')[1] || 1); } else NA.got[k] = MA.got[k]; });   // a step both windows paid counts once
    Object.keys(MA.hid || {}).forEach(function (k) { if (!B.hid[k] && !NA.hid[k]) NA.hid[k] = MA.hid[k]; });
    var dAp = Math.max(0, (MA.paid || 0) - B.ap - dup), dE = (ms.earned || 0) - B.e - dup, dS = (ms.spent || 0) - B.s;
    N.earned = (N.earned || 0) + dE; N.spent = Math.max(0, (N.spent || 0) + dS); NA.paid = (NA.paid || 0) + dAp;
    Object.keys(ms.pot || {}).forEach(function (k) { var d = (ms.pot[k] || 0) - (B.pot[k] || 0); if (d > 0) { N.pot = N.pot || {}; N.pot[k] = (N.pot[k] || 0) + d; } });
    if ((!N.ret4 || ms.ret4) && (ms.rev || 0) > (N.rev || 0)) YB_MERGE.concat(['own', 'eq', 'paid', 'wish', 'snd', 'bet', 'toto', 'ttW', 'ttPin', 'ttFree', 'ttSt', 'ttSE', 'x3', 'ret3', 'ret4', 'ret8', 'rfd', 'rlog', 'lvx', 'looks', 'tried', 'shop2Deal', 'shop2Off', 'shop2Links', 'shop2ToneBefore', 'wtMirror', 'shop2Trim', 'shop2Detached', 'dex', 'rev']).forEach(function (k) { if (ms[k] !== undefined) N[k] = ms[k]; });
    if (ms.ttLog && ms.ttLog.length) { var TL = (N.ttLog || []).slice(), tk = {}; TL.forEach(function (q) { if (q) tk[q.id + '|' + (q.at || 0)] = 1; }); ms.ttLog.forEach(function (q) { if (q && !tk[q.id + '|' + (q.at || 0)]) TL.push(q); }); TL.sort(function (a, b) { return (b.at || 0) - (a.at || 0); }); N.ttLog = TL.slice(0, 100); }   // both windows' slips
    FC.shop = N; fcBase(os);   // coin-2win-v2: a merge that is not saved at once (the shop only opened) must not count the other window's pay as this window's own the next time
    if (Of) { ['pl', 'plPast', 'plCard', 'pres', 'ch', 'rep', 'repSaid', 'part'].forEach(function (k) { if (Of[k] !== undefined) FC[k] = Of[k]; }); var P = FC.paid = FC.paid || {}; Object.keys(Of.paid || {}).forEach(function (k) { if (!P[k]) P[k] = Of.paid[k]; }); }
    try { fcLog('save: rebased on the other window\'s settle ' + (os.last && os.last.id)); } catch (e) { }
  }
  function shopMode(all) {   // the switch in the shop's footer
    var s = shop(); if (!s || (all && !walletReady(FC_KEY,true))) return; try { localStorage.setItem('yagobi.shopmode', all ? 'all' : 'save'); } catch (e) { }
    if (shopShared() !== !!all) return false; FC_SHARED = !!all;
    if (all) { var G = shopAllLoad(); FC.shop = G ? G : s; } else { FC.shop = JSON.parse(JSON.stringify(s)); }
    FC.shop.rev = Date.now(); fcSave(true); shApply(); shDraw(); }
  function fanOf(w) { if (!FC || !w || w.staff || w.per === 'rival' || w.per === 'mom' || w.cc || (C && C.ccNick)) return null;   /* cc-v1: a concept's made-up chatters never join the fan club */ var f = FC.fans[w.nick]; if (!f) f = FC.fans[w.nick] = { per: w.per, don: 0, sub: w.sub || 0, n: 0, xp: 0 }; if (!f.since) { try { var d0 = Y.state.data; f.since = String(d0.gameDate || '').slice(0, 10); var sq = (d0.squad || []).filter(function (p) { return p.name; }); if (sq.length) f.fav = last(rnd(sq.slice(0, 18)).name); } catch (e) { } } return f; }
  function lvOf(f) { return f ? Math.min(99, 1 + Math.floor(Math.sqrt((f.xp || 0) / 3))) : 1; }
  function topDonor() { if (!FC) return null; var b = null, bv = 0; Object.keys(FC.fans).forEach(function (k) { var v = FC.fans[k].don || 0; if (v > bv) { bv = v; b = k; } }); return bv >= 30000 ? b : null; }
  function tierOf(w) { var f = FC && FC.fans[w.nick]; if (!f) return null; if (C && C.top === w.nick) return ['👑', '회장', 'king']; if (f.don >= 100000) return ['💜', '열혈팬', 'hot']; if (f.don >= 10000) return ['💚', '팬클럽', 'club']; return null; }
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
    var used = {}, roster = [], F = fcLoad(d); try { shop(); shApply(); } catch (e) { }
    Object.keys(PER).forEach(function (k) {
      // most of the crowd are regulars who come back (the keenest first), the rest are new faces
      var regs = k === 'rival' || k === 'mom' ? [] : Object.keys(F.fans).filter(function (n) { return F.fans[n].per === k; }).sort(function (a, b) { return ((F.fans[b].reg ? 1 : 0) - (F.fans[a].reg ? 1 : 0)) || (F.fans[b].xp + F.fans[b].don / 500) - (F.fans[a].xp + F.fans[a].don / 500); });   /* regs-v1: the twelve regulars first, and they always come */
      for (var i = 0; i < PER[k][3]; i++) {
        var rg0 = regs.length && F.fans[regs[0]].reg, reg = regs.length && (rg0 || chance(0.7)) ? regs.splice(rg0 || i < 2 ? 0 : rint(0, regs.length - 1), 1)[0] : null;
        if (reg && !used[reg]) { used[reg] = 1; var f = F.fans[reg];
          if (f.sub && chance(0.3)) f.sub++;
          var regular = { per: k, nick: reg, sub: f.sub || 0, w: f.xp > 60 || f.don > 20000 ? 3 : 1 }; if (f.reg) { regular.reg = 1; regular.w = 3; }
          roster.push(regular); }
        else roster.push({ per: k, nick: nickFor(k, ctx, used), sub: (k === 'jjin' || k === 'old') && chance(0.4) || chance(0.1) ? rint(1, 12) : 0, w: chance(0.25) ? 3 : 1 });
      }
    });
    if (!again && !cfg().concept) roster.forEach(function (w) {
      var f = fanOf(w);
      if (f) {
        f.n++; f.xp += 5; f.sub = Math.max(f.sub || 0, w.sub || 0);
      }
    });
    if (!F.bjPR) { F.bjPR = 1; F.bj = rnd([ctx.cs + ' 홍보팀', ctx.cs + '공식TV', '홍보팀막내_' + ctx.cs, ctx.cs + ' 미디어팀']); } // the club's PR man (jacob)
    F.mgr = F.mgr || rnd(['매니저_' + rnd(ROM), '채팅지킴이', '방송매니저' + rint(1, 9), rnd(ROM) + '_mgr']);
    roster.push({ per: 'bj', nick: F.bj, sub: 0, w: 0, staff: 'bj' });
    roster.push({ per: 'mgr', nick: F.mgr, sub: 0, w: 0, staff: 'mgr' });
    fcSave(true);
    var vb = chViewers(d);   // ch-scale-v1
    return { id: Y.matchId ? Y.matchId(m) : [m.date, m.home, m.away].join('|'), ctx: ctx, roster: roster, msgs: [], tick: [], q: [], dons: [], hl: [], banned: 0, total: 0,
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
  // ai-now-v1 (PC 12-28 '0대1 일단 방심 유도 성공' at 2-2, '우리 슛당 0.056골꼴'): the AI writes its lines before they are said. A score written out in one
  // of them is said only while it stands, words about who leads only at the score they were written at, and nobody counts goals per shot in a chat.
  var AI_ODD = /\d\.\d{3}|\d\.\d+\s*골|(?:슛|슈팅)\s*(?:하나)?당|골꼴/, AI_LEAD = /뒤지|뒤진|지고 있|지는 중|끌려가|앞서|앞선|이기고 있|이기는 중|리드|동점|비기고|(?:한|두|세|네|\d) ?골 ?(?:차|만 더|뒤|앞)/;
  function aiClean(L0) { return L0.map(function (t) { return String(t || '').trim(); }).filter(function (t) { return t.length >= 2 && t.length <= 60 && !AI_ODD.test(t); }).slice(0, 8); }
  function aiStale(tx, j) { var A = C && C.ai && j.who && C.ai[j.who.per], s = C && C.snap; if (!A || !s || j.ev || j.staff) return false; var L0 = A[j.sit] || (/^idle/.test(j.sit) ? A.idle : null); if (!L0 || L0.indexOf(j.tpl) < 0) return false;
    var re = /(^|[^\d.-])(\d{1,2})\s?(?:대|:|-)\s?(\d{1,2})(?!\s?[-.\d])(?!\s?(?:찬스|상황|돌파|기회|마크))/g, m, sc = (s.us || 0) + '-' + (s.ts || 0), cs = (s.ts || 0) + '-' + (s.us || 0); while ((m = re.exec(j.tpl))) { var v = +m[2] + '-' + +m[3]; if (v !== sc && v !== cs) return true; }
    return !!(/^idle|^half2$/.test(j.sit) && AI_LEAD.test(j.tpl) && C.aiHtOk && C.aiHtGoals && (C.aiHtGoals[0] !== s.us || C.aiHtGoals[1] !== s.ts)); }
  // heat-v1 (jacob 12-09 "학습해서 우리 채팅시스템에 업그레이드"): 순한맛 drops the lines that call for a sacking or mock a player
  var HEAT = 'mid', FC_HARSH = /경질|감독 ?나가|은퇴 추천|은퇴해|나락|벤치 보내|팔아라|L 확정|방출|팀 해체|노답|접어라|빼주세요|왜 저럼|이적 각|기대 안 함|지겠지/;
  function mildPool(p) { if (!p || HEAT !== 'mild') return p; if (!p._m) { var f = p.filter(function (t) { return !FC_HARSH.test(String(t)); }); p._m = f; } return p._m.length ? p._m : null; }
  function poolFor(per, sit) {
    if (/^derby(?:Win|Lose)?$/.test(sit) && Y.talk2 && /^(jjin|crowd|old|live|abroad|capo)$/.test(per)) return Y.talk2[sit];
    if (sit === 'conc') return /^(jjin|crowd|live|abroad|old|capo|youth)$/.test(per) ? CONC_FANS : null;
    if (PHASE_SIT.test(sit) || BF_SIT.test(sit) || M2_SIT.test(sit)) return Y.fcPhase ? Y.fcPhase.pool(per, sit, C) : null;
    var P = L[per] || {}, p = P[sit]; if (!p && /^idle/.test(sit)) p = P[sit] || P.idle || P.idleD;
    var a = aiPool(per, sit); if (a && (!p || chance(0.5))) return mildPool(a);
    return p && p.length ? mildPool(p) : null;
  }
  // Fill a line's tokens with what the game says right now (looked up when the line is shown, so a scorer
  // the game names a few seconds after the goal still makes it in).
  // qa522b-v1: which man a {p} line is about, by what it says (a mocking line never lands on today's scorer)
  var FC_NEG = /존재감 0|왜 저럼|벤치 보내|은퇴 추천|빼주세요|팔아라|안 풀리네|컨디션 안 좋|무슨 일 있음|포지션이 안 맞|역할 바꿔|이적 각|넣는다고 달라짐|위치 좀 더/, FC_POS = /날아다님|미쳤다|잘한다|잘 뛰어서|팀 최고|MVP|MOM|최우수|국대 가자|빅클럽이 노림|잘하는 듯/;
  // qa522p-v1: the minute of our / their n-th goal from Yagobi's timeline (null until the game names it)
  function goalMin(side, n) {
    try {
      var d = Y.data && Y.data(), m = d && d.liveMatch && d.liveMatch.match;
      if (!C || !C.snap || !m || C.id !== [m.date,m.home,m.away].join('|')) return null;
      var home = side === 'us' ? !!C.snap.mh : !C.snap.mh;
      var score = +(home ? m.hs : m.as), list = (home ? m.hInc : m.aInc) || [];
      if (!(n > 0 && n <= score && n <= (side === 'us' ? C.snap.us : C.snap.ts))) return null;
      var goals = list.filter(function (i) {
        return i && /^(goal|pkGoal|long|head|free|og)$/.test(m2Kind(i.type)) && m2Minute(i.time) != null;
      }).sort(function (a,b) { return m2Minute(a.time) - m2Minute(b.time); });
      if (goals.length === score) return String(goals[n-1].time).trim().match(/^\d+(?:\s*\+\s*\d+)?/)[0].replace(/\s/g,'');
      var S = Y.mcStore && (Y.state.mcS || Y.mcStore(d)), L = S && S.live;
      if (!L || L.id && L.id !== C.id) return null;
      var e = (L.ev || []).filter(function (e) { return e && e.k === 'goal' && !!e.home === home; })[n-1];
      if (e && e.inc && /^\d+(?:\+\d+)?$/.test(e.tx || e.t)) return e.tx || e.t;
    } catch (_) {}
    return null;
  }
  // esc-once-v1 (jacob's photo 12-22: O&#39;Neill in the chat): fill() is the one place a line's words become markup. A job's tpl is
  // plain text; escaping it before it gets here showed the code of the apostrophe. dev/checks/cases/fc_esc_test.js keeps it so.
  function fill(tpl, x) {
    var s = C.snap || {}, cx = C.ctx;
    var V = { k: x.k || '', gk: x.keeper || '우리 키퍼', ps: x.ps || '', c: cx.cs, o: cx.os, s: x.sc || (s.us + '-' + s.ts), m: x.gk && goalMin(x.gk, x.gn) != null ? goalMin(x.gk, x.gn) : x.m != null ? x.m : s.min, g: x.g || (s.scorerOK && s.g) || cx.cs, a: x.a || (s.scorerOK && s.a) || '', p: x.p || (FC_NEG.test(tpl) ? s.pl : FC_POS.test(tpl) ? s.ph : s.p) || cx.cs, pos: s.pos || '?', f: s.f || '',
      xg: s.xg != null ? s.xg.toFixed(2) : '', oxg: s.oxg != null ? s.oxg.toFixed(2) : '', poss: s.poss != null ? Math.round(s.poss) : '', sh: s.shOK ? s.sh : '', osh: s.oshOK ? s.osh : '',
      r: !x.bf && x.r != null ? (+x.r).toFixed(1) : (s.pr != null ? (+s.pr).toFixed(1) : '-'), gs: x.gs || (s.gsOK ? s.gs : ''), s1: s.us, us1: s.us, y0: cx.y0, yy: cx.yy, form: s.form || '-',
      mom: cx.momOf ? last(cx.momOf) : '', pa: C.pred ? C.pred[0] : '', pb: C.pred ? C.pred[1] : '', pp: C.predP || cx.cs, n: x.n || '', amt: x.amt || '', T: shTitle() ? shTitle().name : '감독' };
    if (x.bf) { V.r = x.r || ''; V.z = x.z || ''; V.pos = x.pos || ''; V.num = x.num || ''; }
    try { var dH = Y.data && Y.data(), mH = dH && dH.liveMatch && dH.liveMatch.match, usHome = mH ? (mH.mineHome != null ? !!mH.mineHome : mH.home === dH.club) : C.home !== false; V.RA = usHome ? '원정' : '홈'; V.RH = usHome ? '우리 홈' : '너네 홈'; V.HA = usHome ? '홈' : '원정'; } catch (e) { V.RA = '원정'; V.RH = '우리 홈'; }
    try { var sq = String(V.s).split('-'); V.S = sq.length === 2 ? hsc(sq[0], sq[1]) : V.s; } catch (e) { V.S = V.s; }   // fc-homefirst-v1
        var out = esc(String(tpl)).replace(/\{(GZ|CH|OCH)\}/g, function (_, k) { return '\u0001' + k + '\u0001'; });
    out = out.replace(/\{(\w+)\|([가-힣]+)\}/g, function (_, k, j) { var w = V[k] != null ? String(V[k]) : '', J = JOS[j] || [j, j]; return esc(w) + (hasB(w) ? J[0] : J[1]); });
    out = out.replace(/\{(\w+)\}/g, function (_, k) { return V[k] != null && V[k] !== '' ? esc(String(V[k])) : (k === 'a' ? esc(V.g) : ''); });
    return out.replace(/\u0001(GZ|CH|OCH)\u0001/g, function (_, k) { return k === 'GZ' ? chips('가즈아', 'gz') : k === 'CH' ? chips(cx.cs, 'cl') : chips(cx.os, 'op'); });
  }
  // Put lines in the queue: n chatters for one moment, spread over a few seconds.
  function syncF() { var g = C && C.gps; return g && g > 4 ? Math.max(0.25, Math.min(1, 4 / g)) : 1; }   // chat-sync-v1: 1 = real time, smaller = the match runs faster
  // fv-mem-v1 (FM코리아 '똑같은 내용들이 매경기마다 반복' · jacob 12-11 "2~3경기는 겹치는 게 50% 넘지 않게, 정말 최소 기준", "5경기·10경기 기준도"):
  // lines take turns (least recently said first) over this career's last 10 matches. 'yagobi.fcused.<career>' = { n: match no., ids: {matchId: n}, h: {line hash: n} }
  var UM = null, UM_T = 0, UMH = {}, UM_KEEP = 10;
  function umKey() { var k = C && C.ctx && C.ctx.fk; return 'yagobi.fcused.' + (k ? String(k).slice(15) : '_'); }
  function umH(t) { t = String(t); var v = UMH[t]; if (v) return v; var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; v = (h >>> 0).toString(36); if (t.length < 200 && t.slice(0, 3) !== 't2/') UMH[t] = v; return v; }
  function umRead(k) { var o = null; try { o = JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { } return o && typeof o.n === 'number' && o.h && o.ids ? o : { n: 0, ids: {}, h: {} }; }
  // merged with what is stored (another window may have written since): the newer match number of each line wins
  function umSave() { if (UM_T) { clearTimeout(UM_T); UM_T = 0; } if (!UM) return; try { var S = umRead(UM.k), o = UM.o; Object.keys(S.h).forEach(function (x) { if (S.h[x] >= o.n - UM_KEEP && !(o.h[x] >= S.h[x])) o.h[x] = S.h[x]; }); Y.saveJson(UM.k, Y.records.recent(o)); } catch (e) { } }
  function umOk() { if (!C || !C.id) return null; if (UM && UM.id === C.id && UM.k === umKey()) return UM; if (UM) umSave();   // the last match's lines are written before switching
    var k = umKey(), o = umRead(k);
    if (!o.ids[C.id]) { o.n++; o.ids[C.id] = o.n; Object.keys(o.ids).sort(function (a, b) { return o.ids[b] - o.ids[a]; }).slice(12).forEach(function (x) { delete o.ids[x]; }); Object.keys(o.h).forEach(function (x) { if (o.h[x] < o.n - UM_KEEP) delete o.h[x]; }); }
    UM = { k: k, o: o, n: o.ids[C.id], id: C.id }; umSave(); return UM; }
  function umAge(t) { var u = umOk(); if (!u) return 99; var v = u.o.h[umH(t)]; return v == null ? 99 : u.n - v; }   // 0 = this match, 1 = the match before …
  function umMark(t) { var u = umOk(); if (!u || !t) return; u.o.h[umH(t)] = u.n; if (!UM_T) UM_T = setTimeout(umSave, 8000); }
  // the line said longest ago (never said = oldest), not one of the last 14 of this match
  function pickFresh(pool, R) { R = R || []; var b = pool.filter(function (l) { return R.indexOf(l) < 0; }); if (!b.length) b = pool; var top = -1, a = []; b.forEach(function (l) { var g = Math.min(UM_KEEP + 1, umAge(l)); if (g > top) { top = g; a = [l]; } else if (g === top) a.push(l); }); var t = rnd(a.length ? a : pool); umMark(t); return t; }
  // fv-gen-v1: the big line book (mod-fclines.js, loaded when a match starts) adds lines for the everyday voices, some built from this match and season
  var FV_PER = /^(jjin|crowd|old|live|abroad|joke|doom|stat|tac|newb|prophet|youth|xfer|capo|fmer|caster|rival|troll|press)$/;
  // W-4 · Chat also runs the shop before matches. Fetch both books on the first
  // live tick, even if an AI voice or another window owns the current line.
  // Keep fixture detection synchronous so joining late never loses the first event.
  var PP = { id: null, m: {} }, bookRetry = 0;
  function matchBooks(m) {
    if ((Y.fcLines && Y.fcPhase && Y.talk2 && Y.mods && Y.mods.talk3 && (Y.fcStory || !storyOn())) || !Y.loadMod || Date.now() < bookRetry) return;
    bookRetry = Date.now() + 4000;
    if (!(Y.mods && Y.mods.talk3) && (!m || Y.mcMinute && Y.mcMinute(m)>0)) try { Y.loadMod('talk3'); } catch (e) { }
    if (!Y.talk2) try { Y.loadMod('talk2'); } catch (e) { }
    if (!Y.fcLines) try { Y.loadMod('fclines'); } catch (e) { }
    if (!Y.fcPhase) try { Y.loadMod('fcphase'); } catch (e) { }
    if (!Y.fcStory && storyOn()) try { Y.loadMod('fcstory'); } catch (e) { }
    if (!Y.chatCast && castOn()) try { Y.loadMod('chatcast'); } catch (e) { }
    if (!Y.fcRegs && regsOn()) try { Y.loadMod('fcregs'); } catch (e) { }
    if (!Y.fcSys && sysOn()) try { Y.loadMod('fcsys'); } catch (e) { }
    if (!Y.fcPlay && playOn()) try { Y.loadMod('fcplay'); } catch (e) { }
    if (!Y.fcMen && storyOn()) try { Y.loadMod('fcmen'); } catch (e) { }   // chat-men-v1
    if (!Y.fcNow && storyOn()) try { Y.loadMod('fcnow'); } catch (e) { }   // chat-now-v1
    if (!Y.fcReal && realOn()) try { Y.loadMod('fcreal'); } catch (e) { }   // chat-real-v1   // chat-play-v1   // sys-v1: 팬과 감독 사이   // regs-v1: 단골 팬 12명   // cast-v1: the GOAL banner and sticker styles of the chat tab   // story-v1
  }
  // story-v1 (jacob 12-22 '경기를 아는 채팅'): 채팅 설정 › 이 경기 이야기 (기본 켜짐)
  function storyOn() { return cfg().story !== false; }
  // cast-v1 (jacob 12-22 card 'B 방송 채팅'): 채팅 설정 › 방송 꾸밈 (기본 있음). Rows and pace stay; a GOAL banner, the cheers in one row, sticker words.
  function castOn() { return cfg().cast !== false && !ccx(); }
  // sys-v1 (jacob 12-22 '채팅도 시스템 더 업글' + '구독이나 후원 시스템도' + '추천하는대로'): mod-fcsys.js, 채팅 설정 › 팬과 감독
  function sysOn() { return cfg().sys !== false && regsOn(); }
  var SYS_API = null;
  function sysApi() { if (SYS_API) return SYS_API; var E0 = evApi(); SYS_API = { C: E0.C, pick: E0.pick, byNick: E0.byNick, say: E0.say, sys: E0.sys, won: wonN,
    don: function (who, amt, tx, ms) { if (!who || !C || !cfg().don) return; C.q.push({ at: Date.now() + (ms || 0), don: amt, who: who, tpl: String(tx), x: {}, dsit: 'idle' }); C.q.sort(function (a, b) { return a.at - b.at; }); },
    amt: function (big) { return Math.max(1000, Math.round((big ? rnd([10000, 20000]) : rnd([3000, 5000, 10000])) * econScale() / 1000) * 1000); },
    donOn: function () { return !!cfg().don && tickMode(); },
    chip: function (o) { if (!C || !tickMode()) return 0; var now = Date.now(), it = { id: C.mid = (C.mid || 0) + 1, at: now, until: now + o.ms, nick: o.nick, sub: o.sub, wait: o.wait, text: '' }; tickReset([it].concat(C.tick || []), C.tkOpen); tickRefresh(); return it.id; },
    unchip: function (id) { if (!C || !C.tick || !id) return; C.tick.forEach(function (x) { if (x.id === id) x.until = 0; }); tickReset(C.tick, C.tkOpen); tickRefresh(); },
    join: function (d, ms) { setTimeout(function () { if (C && !C.over) pxGo('join', C.snap, d); }, ms || 0); },
    joinHit: function (g) { pxGo('joinHit', g); } }; return SYS_API; }
  function sysReact(k) { try { if (C && LEAD && !C.rep && FC && sysOn() && Y.fcSys) Y.fcSys.react(C, k, sysApi()); } catch (e) { } }
  window.addEventListener('storage', function (e) { if (!e || e.key !== 'yagobi.ovreact' || !e.newValue) return; try { var o = JSON.parse(e.newValue); if (o && o.k && Date.now() - (o.at || 0) < 8000) sysReact(o.k); } catch (er) { } });
  // chat-play-v1 (jacob 12-23 card 'A와 C 먼저'): 감독 한마디 단추 · 감독이 여는 투표 · 공약 (mod-fcplay.js; the row itself is mod-chatsay.js in the chat over the game)
  function playOn() { return cfg().play !== false && !ccx(); }
  // chat-real-v1 (jacob 12-24 card '여덟 가지 전부'): fans answer each other, late comers, habits, small talk, signings, the last meeting, the next fixture (mod-fcreal.js)
  function realOn() { return cfg().real !== false && !ccx(); }
  // poll-keep-v1: the newest 120 rows stay, and a poll without its result stays with them (after 120 more lines its answer never came)
  function trimMsgs() { var M = C.msgs; for (var i = 0; M.length > 120 && i < M.length;) { var p = M[i].px; if (p && p.c === 'poll' && p.res == null) i++; else M.splice(i, 1); } }
  // chat-now-v1 (jacob 12-28 card '여섯 가지 전부'): the margin, the two legs, the other fans, our goal in the season (mod-fcnow.js; with 이 경기 이야기 on)
  var NOW_API = null;
  function nowApi() { if (NOW_API) return NOW_API; var P0 = playApi(); NOW_API = { C: P0.C, pick: P0.pick, say: P0.say, rival: function () { return !!cfg().rival; } }; return NOW_API; }
  // chat-men-v1 (jacob 12-28 '과거에있던 선수들이야기 · 우리팀에 누가있어서 다행이다 · 모든버전'): talks about our players, the ones who left and the ones we have (mod-fcmen.js)
  var MEN_API = null;
  function menApi() { if (MEN_API) return MEN_API; var P0 = playApi(); MEN_API = { C: P0.C, pick: P0.pick, os: P0.os, say: function (who, tx, ms, re) { if (!who || !C) return; C.q.push({ at: Date.now() + (ms || 0), who: who, tpl: String(tx), x: {}, echo: 1, ev: 1, men: 1, re: re || undefined }); C.q.sort(function (a, b) { return a.at - b.at; }); } }; return MEN_API; }
  function menGoal(slot) { var g = C && C.prev && C.prev.fanGoals && C.prev.fanGoals[slot]; return g && g.rid ? goalApi(menApi(), g.rid) : null; }
  function menEnd(k, cup) { try { if (Y.fcMen && FC && LEAD && !C.rep && storyOn() && !ccx() && !C.spW) Y.fcMen.end(C, menApi(), k, cup); } catch (e) { Y.diag('fanchat', e); } }
  function nowGoal(slot) { var g = C && C.prev && C.prev.fanGoals && C.prev.fanGoals[slot]; return g && g.rid ? goalApi(nowApi(), g.rid) : null; }   // no such goal any more = nothing is said
  function nowLine(sit, per, R) { try { if (!Y.fcNow || !storyOn() || C.spW || ccx() || C.so || /^(mom|troll|bj|mgr|press|caster)$/.test(per)) return null; var P = Y.fcNow.pool(sit, C, per === 'rival'); return P ? pickFresh(P, R) : null; } catch (e) { Y.diag('fanchat', e); return null; } }
  function nowFits(tx, rival) { try { return !Y.fcNow || Y.fcNow.fits(tx, C, rival); } catch (e) { return true; } }
  var PLAY_API = null;
  function playApi() { if (PLAY_API) return PLAY_API; var S0 = sysApi(); PLAY_API = { C: S0.C, pick: S0.pick, byNick: S0.byNick, say: S0.say, sys: S0.sys, me: meLine, canPoll: !IS_OV, os: function () { return C && C.ctx ? C.ctx.os : ''; },
    wave: function (tx, ms) { sys(castOn() ? 'wave' : 'mod', '<span class="fc-t">' + esc(tx) + '</span>', { raw: 1 }, ms || 0); },
    poll: function () { return pxGo('mpoll', C.snap, Y.state && Y.state.data); }, chant: function (p) { return pxGo('mchant', C.snap, p); },
    hype: function (v) { if (C) { C.hype = Math.min(1, (C.hype || 0) + v); ensureTimer(); } } }; return PLAY_API; }
  function playAct(k) { try { if (C && LEAD && !C.rep && FC && playOn() && Y.fcPlay) Y.fcPlay.act(C, FC, k, playApi()); } catch (e) { Y.diag('fanchat', e); } }
  window.addEventListener('storage', function (e) { if (!e || e.key !== 'yagobi.ovplay' || !e.newValue) return; try { var o = JSON.parse(e.newValue); if (o && o.k && Date.now() - (o.at || 0) < 8000) playAct(o.k); } catch (er) { } });
  // chat-peek-v1 (jacob 12-24 card '상대 팬 채팅방 엿보기'): after our goal the chat looks into the other fans' room for ~20 s (mod-fcpeek.js, loaded at the first goal)
  function peekOn() { var c = cfg(); return c.peek && c.rival && !ccx(); }
  function peekNow() { var P = C && C.peek; return P && P.on && Date.now() < P.end + 1500 ? P : null; }   // a window that lost the lead mid-look falls back by itself
  function roomRows() { var P = peekNow(); return P ? P.rows : C.msgs; }
  function peekHead(ov) { var P = peekNow(); return P ? '<div class="fc-m sys fc-pkh' + (ov ? '' : ' fc-gpin') + '" style="text-align:center;color:#fff;background:#5a1a2b;border:1px solid #a8425c;border-radius:7px"><span class="fc-t">👀 ' + esc(P.o) + ' 팬 채팅방 엿보는 중</span></div>' : ''; }
  // peek-card-v1 (jacob 12-26 card 'B 옆 방 화면이 끼어들기'): over the game our room stays, dimmed (its last three lines, the coin row, the frame),
  //   and the other room lies on it as a bright card with its own head and a bar that runs out in the 20 s. Nothing else moves.
  function peekFeedRows() { var P = peekNow(), ours = C.msgs.filter(function (x) { return !(x.px && x.px.pin); }); if (!P) return ours.slice(-30);
    var out = ours.slice(-3).map(function (x) { var o = Object.create(x); o.pk = 'fc-pkb'; return o; });
    out.push({ pkt: 1, at: P.end - 20000, html: '<div class="fc-m sys fc-pkh fc-pkt"><span class="fc-t">👀 ' + esc(P.o) + ' 팬 채팅방 엿보는 중</span><i class="fc-pkbar"></i></div>' });
    P.rows.slice(-7).forEach(function (x) { var o = Object.create(x); o.pk = 'fc-pkr'; out.push(o); }); return out; }
  var PEEK_API = null;
  function peekApi() { if (PEEK_API) return PEEK_API; PEEK_API = { on: peekOn, live: goalLive, esc: esc, nick: function (used) { return nickFor('rival', C.ctx, used); }, show: function () { FEED_AT = 0; feed(); paint(); },
    back: function (a, rid) { goalJobs(rid, function () { var S0 = sysApi(), not = ''; a.forEach(function (t, i) { var w = S0.pick(i ? 'crowd' : 'jjin', not); if (w) { not = w.nick; S0.say(w, esc(t), 500 + i * 1900); } }); }); } }; return PEEK_API; }
  function peekGoal(gx) { if (!LEAD || !peekOn()) return; var room = C, go = function () { try { if (C === room && C && goalLive(gx.rid)) Y.fcPeek.goal(C, gx, peekApi()); } catch (e) { Y.diag('fanchat', e); } }; if (Y.fcPeek) go(); else if (Y.loadMod) Y.loadMod('fcpeek', go); }
  function regsOn() { return cfg().regs !== false && !ccx(); }   // regs-v1 (jacob 12-22 'C 단골' + '다 가능한거 넣어줘')
  var CC_EM = { goal: ['골', '최고', '미쳤다', '가자'], bigU: ['아깝', '헉'], bigT: ['휴', '헉'], conc: ['괜찮아'], ftW: ['승리', '최고'], redT: ['가자'], late: ['제발'], half2: ['가자'] };
  function castEm(sit) { var a = CC_EM[sit]; if (!a || !chance(sit === 'goal' ? 0.3 : 0.16)) return ''; var k = Math.floor(Math.random() * a.length); return ' <i class="cc-em' + (k % 2 ? ' y' : '') + '">' + a[k] + '</i>'; }
  // cast-v1b (jacob 12-22 '다 가능한거 넣어줘'): ③ a banner for every big moment · ④ the assist on the GOAL banner · ⑥ fans' man of the match · ⑦ the first half in three moments
  function castAst(gn) { try { if (!gn || !C) return ''; var d = Y.state.data || {}, S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), ev = (S && S.live && S.live.id === C.id && S.live.ev) || [], mh = !!(C.snap && C.snap.mh), ours = ev.filter(function (e) { return e && e.k === 'goal' && !!e.home === mh; }); if (!C.snap || ours.length !== (C.snap.us || 0)) return ''; var e = ours[gn - 1]; return e && e.ast && e.ast !== e.who ? last(e.ast) : ''; } catch (e2) { return ''; } }
  // cast-plate-v1 (jacob 12-28 01:20 KST): a goal is said once, in its own place in the chat, as a small plate like the GOAL screen: the competition's colours,
  // who scored, the minute, crest 6 - 0 crest. The names and the minute are read when the row is drawn, as FM often gives them a little later.
  function castPlate(x, k) {
    try {
      var P = Y.chatCast && Y.chatCast.plate, sc = /^(\d+)-(\d+)$/.exec(x.sc || ''), d = Y.state.data || {}, m = (d.liveMatch || {}).match; if (!P || !sc || !m || !C.snap || C.id !== [m.date, m.home, m.away].join('|')) return '';
      var mh = !!C.snap.mh, own = k === 'goal', n = own ? x.gn : x.against, S = Y.state.mcS || (Y.mcStore && Y.mcStore(d)), L = S && S.live && S.live.id === C.id ? S.live : null;
      var ev = ((L && L.ev) || []).filter(function (e) { return e && e.k === 'goal' && !!e.home === (own ? mh : !mh); }), e = ev.length === (own ? C.snap.us : C.snap.ts) ? ev[n - 1] : null;
      if (e && e.og) { x.who1 = own ? '상대 자책골' : '자책골'; x.ast1 = ''; } else if (e && e.who) { x.who1 = last(e.who); x.ast1 = own && e.ast && e.ast !== e.who ? last(e.ast) : ''; }   // a later goal or a new read never takes the name away again
      var min = goalMin(own ? 'us' : 'them', n) || x.min1 || x.gm; x.min1 = min; var CD = Y.mods && Y.mods.compday; if (!CD && !castPlate.ask) { castPlate.ask = 1; Y.loadMod('compday'); }
      return P({ kind: k, who: x.who1 || (own ? C.ctx.cs : C.ctx.os) || '', ast: x.ast1 || '', min: min, h: mh ? sc[1] : sc[2], a: mh ? sc[2] : sc[1], hl: Y.logoSrc && Y.logoSrc(m.homeLogo, m.home), al: Y.logoSrc && Y.logoSrc(m.awayLogo, m.away), roll: own === mh ? 'h' : 'a', comp: CD ? CD._t.idOf(m.comp, d) : '', at: x.at });
    } catch (e2) { return ''; }
  }
  function castBan(x) {   // [kind, big word] for a system line that deserves a banner, or null
    var h = String(x.html || ''); if (x.sys === 'goal') return ['goal', 'GOAL!']; if (x.sys === 'conc') return ['conc', '실점'];
    if (x.sys !== 'mod') return null; if (/^🟥 상대/.test(h)) return ['redt', '상대 퇴장']; if (/^🟥/.test(h)) return ['redu', '퇴장']; if (/^⏸ 전반 종료/.test(h)) return ['half', '하프타임'];
    if (/^🏁 경기 종료/.test(h)) return [/승리!$/.test(h) ? 'ftw' : /패배$/.test(h) ? 'ftl' : 'ftd', /승리!$/.test(h) ? '승리' : /패배$/.test(h) ? '경기 종료' : '무승부']; return null; }
  function castMom() { try { var men = ((C.snap && C.snap.men) || []).filter(function (p) { return p && p.name && p.rating > 0; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3); if (men.length < 3 || men[0].rating < 6.8) return null;
      var w = men.map(function (p, i) { return Math.pow(Math.max(0.2, p.rating - 5.6), 2.2) * (0.8 + Math.random() * 0.5) * (i ? 1 : 1.15); }), tot = w[0] + w[1] + w[2], pc = w.map(function (v) { return Math.round(v / tot * 100); }); pc[0] += 100 - pc[0] - pc[1] - pc[2];
      var ord = [0, 1, 2].sort(function (a, b) { return pc[b] - pc[a]; }), votes = Math.max(300, Math.round((C.viewers || 3000) * (0.12 + Math.random() * 0.1)));
      return { html: '<div class="cc-mom"><div class="cc-mh">📊 팬이 뽑은 MOM <small>' + votes.toLocaleString('ko-KR') + '표</small></div>' + ord.map(function (k, i) { return '<div class="cc-mr' + (i ? '' : ' top') + '"><span>' + esc(last(men[k].name)) + '</span><i><u style="width:' + Math.max(6, Math.round(pc[k] / pc[ord[0]] * 100)) + '%"></u></i><b>' + pc[k] + '%</b></div>'; }).join('') + '</div>', first: last(men[ord[0]].name), second: last(men[ord[1]].name), close: pc[ord[0]] - pc[ord[1]] <= 12 }; } catch (e) { return null; } }
  function castRecap() { try { var L = Y.fcStory && Y.fcStory.recap ? Y.fcStory.recap(C) : []; if (L.length < 2) return ''; return '<div class="cc-rec"><div class="cc-mh">📼 전반 다시 보기</div>' + L.map(function (e) { return '<div class="cc-rr"><i class="k-' + e[1] + '">' + e[0] + '\'</i><span>' + esc(e[2]) + '</span></div>'; }).join('') + '</div>'; } catch (e) { return ''; } }
  function castWave(x) { var v = C ? Math.round(C.viewers || 0) : 0, n = Math.max(15, Math.min(99, Math.round(v / 2500) + rint(8, 24))); try { if (Y.fcSys) Y.fcSys.hot(C, n, '골'); } catch (eH) { } return '<span class="fc-t">골' + 'ㄹ'.repeat(rint(6, 10)) + ' <i class="cc-em">골</i><i class="cc-em y">골</i><i class="cc-em">골</i><b>× ' + n + '</b></span>'; }
  function poolPlus(pool, per, sit) { try { var X = Y.fcLines; if (!FV_PER.test(per) || (C.ai && C.ai[per])) return pool;
    if (PP.id !== C.id) PP = { id: C.id, m: {} }; var g = X ? X.pool(per, sit, C) : null, k = per + '|' + sit + '|' + HEAT, c = PP.m[k]; if (c && c.src === pool && c.g === g) return c.a;   // the book hands out a new list when the score or the men change
    var P = L[per] || {}, a = pool; if (/^idle./.test(sit) && P.idle && pool !== P.idle && pool !== P.idle._m) a = a.concat(mildPool(P.idle) || []);   // an idle moment also takes the voice's everyday lines
    if (g && g.length) a = a.concat(mildPool(g) || []); PP.m[k] = { src: pool, g: g, a: a }; return a; } catch (e) { return pool; } }
  // pl-spread-v1 (PC 6.0.5 real match: "talk sometimes piled onto one player"): the player a line is about ({g} {p} {a}, or a name of
  //   today's men written into the line). A moment's lines name the same man at most 2 times (a goal: 3), and the last 14 lines at most 4
  //   times; the rest of the moment is said without a name.
  var PL_TOK = /\{(g|p|a)(\|[^}]*)?\}/;
  function plKey(tpl, x) { tpl = String(tpl || ''); var s = C.snap || {}, m = tpl.match(PL_TOK); if (m) { var v = m[1] === 'g' ? (x && x.g) || s.g : m[1] === 'a' ? (x && x.a) || s.a : (x && x.p) || s.p; return v ? String(v) : ''; }
    var men = s.men || []; for (var i = 0; i < men.length; i++) { var n = men[i] && men[i].name ? last(men[i].name) : ''; if (n && n.length >= 3 && tpl.indexOf(n) >= 0) return n; } return ''; }
  // phasechat-v1. Phase jobs cannot be replaced by live stats, AI, concepts, or typed()'s random tails.
  var M2_SIT = /^(?:pkFor|pkAgainst|pkScoreU|pkScoreT|pkMissU|pkSaveU|injStar|injThem|og|quickResp|collapse|subBoo|subHit|turnaround|golazo|xiSurprise|boss|fanMvp|shutOut|milestone)$/;
  var BF_SIT = /^(?:bigLate|bigElseUp|bigElseDown|bigHold|bigWin|bigLose|bigWait|cupHope|cupHold|cupLevel|cupChase|cupWin|cupLose|exBoo|exCheer|youth|sackFear|sackRelief|runKeep|runBreak|boot|ten|stoppage|derby|derbyWin|derbyLose|downComfort|downDefy|newSign|back|apps|hatWatch|hat|comeback|giant|cleanSheet|opener|runEnd|newBoss|farewell)$/;
  var PHASE_SIT = /^(?:pk(?:U|T|Score[UT]|Miss[UT]|SaveU|SD)?|et|ft(?:Pk|Et)[WL]|post)$/;
  var CUP = /컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|shield|플레이오프|play-?off|결승|final|트로피|vase|챔피언스|유로파|컨퍼런스|champions|europa|conference/i;
  var FULL = /full|종료|경기 끝|finished|^FT$/i;
  // bigfinish-v1. Keep a pre-match baseline: FM may replace the table while the other grounds are still live.
  var BF_Z = { title: '우승', promo: '자동 승격', po: '플레이오프', europe: '대륙대회 진출', releg: '잔류' };
  function bfNum(v) { return v != null && v !== '' && isFinite(+v); }
  function bfName(n) { return String(Y.cleanName ? Y.cleanName(n || '') : n || '').trim(); }
  // cup-day-v1: mod-cupday.js knows what a cup match is and how it ended. It is read only in a match that is not our league's.
  function cupReady(d, m) {
    if (Y.cup || !Y.loadMod || !Y.mcLeagueMatch || Y.mcLeagueMatch(d, m)) return true;
    if (!C.cupAt) C.cupAt = Date.now();
    Y.loadMod('cupday'); return Date.now() - C.cupAt > 3000;   // never holds the room up for long
  }
  function cupFact(d, m) { try { return Y.cup ? Y.cup.fact(d, m) : null; } catch (e) { Y.diag('fanchat-cup', e); return null; } }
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
    var CF = cupFact(d, m); if (CF && CF.final && CF.leg !== 1 && !cup) cup = CF.playoff ? 'playoff' : 'final';   // a final FM gave no stage name for
    var league = !cup && !po && g.league !== false && f.l !== false && !!(m.comp || g.league || f.l) &&
      Y.mcLeagueMatch && Y.mcLeagueMatch(d, m);
    var offset = null;
    if (cup && two) {
      var prev = (d.recent || []).filter(function (x) {
        return x && x.date && x.date.slice(0, 10) < day && x.comp === (g.comp || m.comp) && bfName(x.opp) === bfName(opp) && bfNum(x.gf) && bfNum(x.ga);
      }).sort(function (a, b) { return b.date.localeCompare(a.date); })[0];
      if (prev) offset = +prev.gf - prev.ga;
    }
    return { cup: cup, neutral: CF ? CF.neutral : (cup === 'final' || cup === 'playoff') && !two, league: !!league, opp: opp, two: !!two, offset: offset, day: day };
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
  // Only the chat leader queues this fact. C.seen survives a leader change.
  function raceChat(d) {
    if (!C || C.over || C.so || !Y.raceLive) return;
    var ev = Y.raceLive(C, d, Date.now()); if (!ev) return;
    var k = 'othergoal:' + ev.key; if (C.seen[k]) return; C.seen[k] = 1;
    if (Y.ovAllows && !Y.ovAllows('chat')) return;
    if (ev.minute >= 75) C.seen.rank = 1;
    C.q = C.q.filter(function (j) { return j.sit !== 'rank' && (!j.x || !j.x.idleBF); });
    sys('mod', '⚡ 다른 경기 · ' + esc(ev.title) + ' ' + esc(ev.rank), {raw:1, bf:1, race87:1}, 0);
    C.hype = 1;
  }
  function bfLive(B, d, m, s, final) {
    if (!B.stake || !Y.liveProj) return;
    var stake = B.stake, old = B.pos, now = Date.now(), elsewhere = false, key = s.us + '-' + s.ts, live = d.liveMatch || {};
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
      if (prev && (prev.hs !== h || prev.as !== a)) elsewhere = true;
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
    // raceChat owns outside goals, including the last ten minutes.
    if (!elsewhere && old && old !== B.pos && s.min >= 80 && now - (B.placeAt || 0) >= 60000) {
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
      var scoreX = scored && s.us ? {p:x.p,goalSlot:'us' + s.us} : x;
      if (o.ex && (entered || scored || (!first && p.assists > (o.assists || 0)))) bfOnce(B,'exCheer',scoreX);
      if (o.bye && ((on && s.min >= 85) || (o.on && !on && !p.red))) bfOnce(B,'farewell',x,3);
      o.on = on; o.assists = +p.assists || 0;
      if (entered || scored) {
        if ((entered && o.debut) || (scored && o.firstGoal)) bfOnce(B,'youth',scoreX,3);
        if (entered && o.signed) bfOnce(B,'newSign',x);
        if (entered && o.back) bfOnce(B,'back',x);
        if (entered && o.apps) bfOnce(B,'apps',{p:x.p,num:o.apps});
        if (scored && o.boot) bfOnce(B,'boot',scoreX);
        if (scored && g === 3) bfOnce(B,'hat',scoreX,3);
      }
      if (on && late && g === 2 && !first && (+p.shots > (+o.shots || 0) || s.sh > (C.prev.shBF || 0))) bfOnce(B,'hatWatch',x);
      o.shots = +p.shots || 0; B.scores[k] = g;
    });
    C.prev.shBF = s.sh;
    if ((C.redU || reds) && reds < 2 && lead >= 0) bfOnce(B,'ten',{},late ? 3 : 2);
    if (C.low <= -2 && lead >= 0) bfOnce(B,'comeback',{goalSlot:'us' + s.us},3);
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
      if (info.neutral) B.neutral = true;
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
    if (sit === 'cupWin' && B.cup === 'final' || sit === 'bigWin' && B.stake && B.stake.kind === 'title') menEnd('ftW', 1);   // chat-men-v1: 'xx도 있었으면 좋았을 텐데'
  }
  // cup-day-v1 (jacob 12-24 "저거나올때 채팅도 나오게하고 그 우승에대해 이야기하는거어떄" · "어려웠던경기나 기록들이야기도하고"): a cup is won and FM shows the
  // trophy being lifted. The room goes on for up to 150 s about the final, the scorers, the hard matches on the way and the records
  // on file (Y.cup.talk: certain facts only), a little faster than usual, one line at a time.
  var CEL_MS = 150000;
  function celOn(now) { var B = C && C.prev && C.prev.bf; return !!(B && B.cel && B.cel.to > now); }
  function celTick(now) {
    var B = C.prev && C.prev.bf; if (!B || C.spW || C.waitPk) return;
    if (!B.cel) {
      if (now - C.overAt > 60000 || now - (B.celTry || 0) < 1500) return; B.celTry = now;
      var d = Y.state.data || {}, m = B.lastM || ((d.liveMatch || {}).match), R = null, L = [];
      if (!Y.cup || !m) return;
      try { R = Y.cup.result(d, m); if (R && (R.kind === 'title' || R.kind === 'up')) L = Y.cup.talk(d, m, R); } catch (e) { Y.diag('fanchat-cup', e); }
      if (!L.length) return;
      if (!B.closed) bfClear(B);
      if (!B.cup) { B.cup = R.kind === 'up' ? 'playoff' : 'final'; burst('cupWin', { bf: 1, finalBF: 1, z: bfLabel(B) }, 5, 6000); if (R.kind === 'title') menEnd('ftW', 1); }   // FM confirmed the title a little later
      B.cel = { to: C.overAt + CEL_MS, at: now + 2500, L: L, n: 0 }; C.post = null; C.hype = 1; C.mood = 98;
      emit({ at: now, sys: 'mod', x: { raw: 1 }, tpl: '🏆 ' + esc(R.name || '컵') + ' 우승! ' + (R.pens && R.pens !== '?' ? '승부차기 ' + R.pens : R.us + '-' + R.th) });
      stSave(true); feed(); return;
    }
    if (B.cel.to <= now || now < B.cel.at || C.q.filter(function (j) { return j.at <= now + 600; }).length > 2) return;
    var t = B.cel.L.shift(), x = { bf: 1, finalBF: 1, z: bfLabel(B) };
    if (t) x.line = t;
    C.q.push({ at: now, sit: 'cupWin', x: x, book: 1 }); C.q.sort(function (a, b) { return a.at - b.at; });
    B.cel.n++; B.cel.at = now + (t ? B.cel.n < 12 ? rint(1500, 2700) : rint(2400, 4200) : rint(4500, 7500));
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
      C.q = C.q.filter(function (j) { return j.men || j.book && (j.x.kick || j.x.finalBF || j.sit === 'post' || /^ft(?:Et|Pk)/.test(j.sit)); });
      if (B.wait && B.waitFor && now - (B.freshAt || 0) < 30000 && now >= B.waitAt && !C.q.length) {
        burst('bigWait',{bf:1,finalBF:1,r:shortName(B.waitFor)},1,0); B.waitAt = now + rint(5000,8500);
      }
    } else if (B.hot && !C.over && !C.so) {
      var reactions = 0;
      C.q = C.q.filter(function (j) {
        if (j.sit === 'cleanSheet' && C.snap.ts) return false;
        if (/^(bigHold|cupHope|cupHold|ten|runKeep|runBreak|giant)$/.test(j.sit) && B.gap < 0) return false;
        if (j.sit === 'stoppage' && B.gap !== 0) return false;
        if (j.book && j.sit === 'conc') return true;
        if (/^(goal|conc|redU|redT)$/.test(j.sit)) return B.gap >= 0 && C.snap.us >= C.snap.ts && B.good !== false && ++reactions <= 2;
        return j.book || j.sys || (j.don && j.x && j.x.idleBF);
      });
    }
  }
  // moments2-v1. C.prev travels with the room between the main and overlay windows.
  function m2Say(A, sit, x, delay) {
    if (A.fired[sit] || C.so || C.waitPk || phase() === 'pk') return;
    var endLine = sit === 'boss' || sit === 'fanMvp', B = C.prev.bf;
    if (!!C.over !== endLine) return;
    A.fired[sit] = 1;
    if ((B && (B.hot || B.closed)) || C.q.some(function (j) { return j.x && j.x.priority; })) return;
    var side = /^(collapse|pkScoreT)$/.test(sit) || (sit === 'og' && C.snap.ts > C.prev.ts) ? 'them' : 'us';
    var g = C.prev.fanGoals && C.prev.fanGoals[side + (side === 'them' ? C.snap.ts : C.snap.us)];
    if (g && !g.cut && /^(quickResp|collapse|turnaround|og|golazo|milestone|subHit|pkScore[UT])$/.test(sit)) x = Object.assign({rid:g.rid},x);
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
    if (/(?:goal|득점|골)/.test(t) && /disallow|cancel|ruledout|offside|nogoal|오프사이드|무효|취소|노골/.test(t)) return '';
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
  // Match scorer tags to the player AND minute. An unrelated "(P)" cannot label a different goal.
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
        if (/^(goal|og)$/.test(k) && name) {
          var u = s.men.some(function (p) { return p && bfName(p.name) === name; });
          var v = s.them.some(function (p) { return p && bfName(p.name) === name; });
          if (u !== v && (k === 'og' || n === (u ? 1 : 0))) { n = u ? 1 : 0; k = ev.k = 'og'; }   // og-side-v1: a plain goal by a man of the other side is his own goal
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
      var delta = moved[n], mine = !n;
      if (delta < 0) {
        A.last[n] = null; A.credit[n] = null;
      }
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
      A = C.prev.m2 = {seen:{},fired:{},score:[s.us,s.ts],min:s.min,last:[null,null],credit:[null,null],top:[],sig:[],marks:[{},{}],stars:{}};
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
  function phaseJobs(sit, x, n, spread) {
    var now = Date.now();
    if (C.snap && C.snap.min > 0) matchBooks();
    for (var i = 0; i < n; i++) C.q.push({ at: now + ((x && x.delay) || 0) + Math.round(i * (spread || 0) / n), sit: sit, x: x || {}, book: 1, firstBF: !i && x && x.bf });
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // Three short, book-only fan lines. Keep the existing score pin, spoiler gate, queue, pace and VAR cancellation.
  var CONC_FANS = ['아… 아쉽다', '괜찮아, 고개 들자', '끝까지 같이 뛰자'];
  function concedeLines(beat, gap, minute, et) {
    var left = minute > 0 ? Math.max(0, (et ? 120 : 90) - minute) : null;
    if (Y.fcLines && Y.fcLines.concede) return Y.fcLines.concede(beat, gap, left);
    return [beat === 1 && left > 0 ? '아직 ' + left + '분 남았어' : CONC_FANS[beat]];
  }
  function concedeBurst(x, gap) {
    if (Y.loadJson && (Y.loadJson('yagobi.overlay', {}) || {}).concede === false) return;
    try { if (Y.chatLive) Y.chatLive.note('conc', x, C); } catch (e) { }
    var now = Date.now(), speed = cfg().speed, step = Math.round((speed === 'slow' ? 1400 : speed === 'fast' ? 650 : 950) * Math.max(0.6, syncF()));
    C.bigSit = ''; C.bigTo = 0;
    C.nextIdle = Math.max(C.nextIdle || 0, now + 2000 + step * 3);
    for (var i = 0; i < 3; ++i) {
      C.q.push({ at: now + 1850 + i * step, sit: 'conc', gm: x.m, book: 1, x: { beat: i, gap: gap, gk: 'them' } });
    }
    try { if (Y.fcStory && storyOn() && !C.spW) { Y.fcStory.note('conc', x, C, m2Kind);   // story-v1: what the goal cost, said calmly after the three beats (no blame)
      for (var si = 0; si < 2; ++si) { var sw = pickChatter(si ? 'crowd' : 'jjin'), sl = sw && Y.fcStory.line('conc', C, x, 3 + si, false); if (sl) { sw.busy = Date.now(); C.q.push({ at: now + 1850 + (3 + si) * step + 500, who: sw, tpl: sl, x: { gk: 'them', gn: x.gn }, sit: 'conc', gm: x.m, st: 1 }); } } } } catch (e) { }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // Pick at display time: the book may still be loading when joining a match directly in PK.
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
    if (j.sit === 'conc') {
      if (C.over || C.so || !C.snap || C.snap.done || C.snap.so || FULL.test(C.snap.per)) return null;
      if (Y.loadJson && (Y.loadJson('yagobi.overlay', {}) || {}).concede === false) return null;
      if (x.gap != null && x.gap !== C.snap.us - C.snap.ts) return null;
      pool = concedeLines(x.beat, x.gap, C.snap.min, phase() === 'et');
    }
    if (x.line) pool = [x.line];   // cup-day-v1: a line made of this match's facts
    else if ((x.m2 || x.bf) && Y.fcPhase && !(/^derby(?:Win|Lose)?$/.test(j.sit) && Y.talk2)) pool = Y.fcPhase.choice(pool, j, C, phase, chance, fill);
    if ((Y.talk2 || Y.mods && Y.mods.talk3) && /^(conc|derby|derbyWin|derbyLose|back|bigLate|bigHold)$/.test(j.sit)) {
      var choice = t2Pick(j,who);
      if (choice) pool = [choice];
    }
    var choices = pool.filter(function (t) {
      if (!t2Ready(t,x,C.snap) || !t2Free(t2Key(fill(t,x)))) return false;
      if (x.bf && t.indexOf('{') >= 0) {
        if (/\{(p|num|r|z|pos)\}/.test(t) && t.match(/\{(p|num|r|z|pos)\}/g).some(function (a) { return !x[a.slice(1,-1)]; })) return false;
        return fill(t,x).length <= 22;
      }
      if (t.indexOf('{') < 0) return true;
    if (/\{(?:p|g|a)[|}]/.test(t) && x.gk === 'us' && x.gn && x.gn !== s.us) return false;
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
  // The app's psoOf().w may be the leader after just ONE kick. Never settle on that alone.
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
    try { if (!C.over && Y.chatLive && !rep) Y.chatLive.note(sit, x, C); } catch (e) { }
    try { if (!C.over && Y.fcStory && !rep && storyOn()) Y.fcStory.note(sit, x, C, m2Kind); } catch (e) { }   // story-v1: the day's events   // chatlive-v1 · mo-once-v1 (audit 12-09: big-quiet's repeats counted as new moments → '오늘 큰 찬스 23번째 놓침')
    if (/^(goal|conc|redU|redT|bigU|bigT)$/.test(sit) && n > 1) { C.bigTo = Date.now() + 20000; C.bigSit = sit; C.bigX = x || {}; }   // big-quiet-v1: 20 s after a big scene the chat stays on that scene
    var momOnce = 0, t = Date.now(), c = cfg(), sp = c.speed === 'slow' ? 1.6 : c.speed === 'fast' ? 0.6 : 1.0; if (c.speed === 'slow') n = Math.max(1, Math.round(n * 0.7)); if (n > 1) n = Math.max(1, Math.round(n * Math.max(0.85, Math.min(1.3, Math.pow(Math.max(40, C.viewers || 1000) / 5000, 0.1))))); if (C.bm && /^(goal|conc|redU|redT|bigU|bigT|late|ftW|ftD|ftL)$/.test(sit)) { n = Math.round(n * (1 + 0.5 * (C.bm.heat || 0.5))); sp *= 0.8; }   // chat-pace-v1: full bursts again (slow keeps fewer); a swing in a big match floods the chat
    if (!C.over && Y.state && Y.state.lightGuard) { sp *= 1.6; n = Math.ceil(n * .65); }
    for (var i = 0; i < n; i++) {
      var per = pickPer(sit), pool = poolFor(per, sit) || (!C.over && poolFor(per, 'idle')); if (!pool) continue;
      var who = pickChatter(per); if (!who) continue; who.busy = Date.now();
      if (per === 'mom') { if (momOnce) continue; momOnce = 1; }
      // the family only cheers or worries about their own boy
      if (per === 'mom' && /^(goal|hiR|loR|yelU|sub)$/.test(sit) && C.ctx.momOf) { var mine = last(C.ctx.momOf); if ((sit === 'goal' ? (x && x.g) || (C.snap && C.snap.g) : x && x.p) !== mine) continue; }
      var R = C.recent, tpl = null, ccL = 0, cc = C.over ? null : ccx(); var ccWant = CCC.v || ''; if (ccWant !== (C.ccNick || '') && (!ccWant || Y.fcConcept)) ccRenick(); if (cc && !/^(mom|rival|bj|mgr)$/.test(per) && Math.random() < Y.fcConcept.share(cc)) { var cp = ccPool(cc, sit); if (cp) { var cf = cp.filter(function (l) { return R.indexOf(l) < 0 && umAge(l) >= CC_AGE; }); if (cf.length) { tpl = rnd(cf); umMark(tpl); ccL = 1; } } }   /* cc-v1: a concept line only when not said in this career's last 10 matches, else the usual lines */
      if (!tpl) tpl = pickFresh(poolPlus(pool, per, sit), R);
      try { if (!C.spW && !C.over && !ccL && Y.chatLive && !/^(mom|rival|troll|bj|mgr)$/.test(per) && chance(/^idle/.test(sit) ? 0.3 : 0.4)) { var cl0 = Y.chatLive.line(sit, C); if (cl0 && umAge(cl0) > 3 && umAge(cl0) >= umAge(tpl)) { tpl = cl0; umMark(cl0); } } } catch (e) { }   /* chatlive-v1: what this match showed */ try { var pk = plKey(tpl, x); if (pk && ((plB[pk] || 0) >= plCap || RK.filter(function (k) { return k === pk; }).length >= 4)) { var alt = poolPlus(pool, per, sit).filter(function (l) { return !plKey(l, x) && R.indexOf(l) < 0; }); if (alt.length) { tpl = pickFresh(alt, R); pk = ''; } } if (pk) plB[pk] = (plB[pk] || 0) + 1; RK.push(pk); if (RK.length > 14) RK.shift(); } catch (e) { }   /* pl-spread-v1 */ var stL = null; try { if (Y.fcStory && storyOn() && !ccL && !C.spW && (!C.over || /^ft[WDL]$/.test(sit)) && !/^(mom|rival|troll|bj|mgr|press|caster)$/.test(per)) stL = Y.fcStory.line(sit, C, x || {}, i, !!rep); } catch (e) { stL = null; } var rgL = null; try { if (Y.fcRegs && FC && regsOn() && !ccL && !C.spW && !rep) { if (C.regsAt !== C.id) { C.regsAt = C.id; Y.fcRegs.pick(C, FC.fans); fcSave(); }
        if (!C.regsKick && !C.over && (sit === 'kick' || ((C.snap && C.snap.min) || 0) < 15)) { C.regsKick = 1; C.roster.filter(function (r) { return r.reg && r !== who; }).sort(function () { return Math.random() - 0.5; }).slice(0, 4).forEach(function (rk, ki) { var kl = Y.fcRegs.line('kick', C, {}, rk, FC.fans[rk.nick], false); if (kl) C.q.push({ at: t + 3500 + ki * 2600, who: rk, tpl: kl.t, x: {}, sit: 'kick', st: 1 }); }); }   // before kick-off a few regulars say who scores today
        if (who.reg) rgL = Y.fcRegs.line(sit, C, x || {}, who, FC.fans[who.nick], !!rep); } } catch (e) { rgL = null; }
      if (rgL) { stL = rgL.t; if (rgL.re) { var rw = rgL.by ? C.roster.filter(function (r) { return r.nick === rgL.by; })[0] : pickChatter('crowd'); if (rw && rw !== who) C.q.push({ at: t + i * 420 + rint(2200, 3400), who: rw, tpl: rgL.re[0] + rgL.re[1], x: {}, sit: sit, st: 1 }); } }   /* regs-v1: a regular's own line (favourite player, today's claim, a greeting) comes before the story line */
      try { if (Y.fcSys && FC && !rep && !C.rep && LEAD && sysOn()) Y.fcSys.tick(C, FC, sysApi()); } catch (eS) { }
      try { if (Y.fcPlay && FC && !rep && !C.rep && LEAD && playOn()) Y.fcPlay.tick(C, FC, playApi()); } catch (eP) { }
      try { if (Y.fcNow && FC && !rep && !C.rep && LEAD && storyOn() && !ccx()) Y.fcNow.tick(C, nowApi(), nowGoal); if (Y.fcMen && FC && !rep && !C.rep && LEAD && storyOn() && !ccx()) Y.fcMen.tick(C, menApi(), menGoal); } catch (eN) { Y.diag('fanchat', eN); }
      try { if (Y.fcReal && FC && !rep && !C.rep && LEAD && realOn()) Y.fcReal.tick(C, FC, playApi()); } catch (eR) { Y.diag('fanchat', eR); }   // chat-real-v1   // chat-play-v1   // sys-v1: kick-off memories and promises, a newly named scorer
      var nwT = !rgL && !ccL && !rep && !(i < 2 && sit === 'goal') ? nowLine(sit, per, R) : null; if (nwT) stL = nwT;   /* chat-now-v1: what this margin, these two legs say */
      if (stL) tpl = stL;   /* story-v1: ② 이야기 · ③ 여운 (the first shouts of a moment stay as they are) */
      R.push(tpl); if (R.length > 14) R.shift();
      var sf = syncF(); C.q.push({ st: stL ? 1 : undefined, nw: nwT ? 1 : undefined, at: t + (/^(goal|conc)$/.test(sit) ? Math.round(2300 * Math.max(0.5, sf)) : 0) + Math.round((spread ? (i / n) * spread * sp + Math.random() * 900 : i * 700) * sf), who: who, tpl: tpl, x: x || {}, sit: sit, t2: !stL && !ccL && !aiPool(per,sit), gm: C.snap ? C.snap.min : null });   // chat-sync-v1   // fc-polish-v1: after the ⚽ line
    }
    try { var ccx2 = ccx(); if (!C.over && ccx2 && !rep && n >= 1) Y.fcConcept.extra(ccx2, sit, x || {}, C, sys); } catch (e) { }   // cc-v1: 응원단장 콜 · 분석 숫자 카드
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // chat-pace-v1: a fan line that cannot be used (too long for one line, said lately) gives way to another line of the same moment
  // qa522n-v1: a line the match has just proved wrong (mocks today's scorer, parties after a loss, wrong mood for the score)
  var FB_PARTY = /신난|신나|기쁘|행복하|축제|럭키비키|폼 미쳤|레전드|이겼|승리!|이 맛에/, FB_SAD = /졌다|패배|망했|최악|멘탈 나감|끝났다/, FB_EASY = /쉽다|이긴다|여유|압살|찢었|폼 미쳤|레전드|몰아치자/, FB_TURN = /뒤집자|뒤집을|따라가자|끝났다|망했/;
  function factBad(tx, j) { try { if (!C || !j || !j.who) return false; if (!j.nw && !nowFits(tx, j.who.per === 'rival')) return true; if (j.who.per === 'rival') return false; var s = C.snap || {}, g = (s.us || 0) - (s.ts || 0), fin = !!(C.over || s.done);
    if (FC_NEG.test(tx) && (s.scn || []).some(function (n) { return tx.indexOf(n) >= 0; })) return true;
    if (fin) return g < 0 ? FB_PARTY.test(tx) : g > 0 ? FB_SAD.test(tx) : false;
    return g <= -2 ? FB_EASY.test(tx) : g >= 2 ? FB_TURN.test(tx) : false; } catch (e) { return false; } }
  function redo(j) { try { if (!j.sit || j.echo || j.qa || j.ask || j.mem || j.ev || (j.retry || 0) >= 2 || !j.who || j.who.staff || j.subMsg) return; var pool = poolFor(j.who.per, j.sit || 'idle') || (!C.over && poolFor(j.who.per, 'idle')); if (!pool || !pool.length) return;
    var short = pool.filter(function (l) { return String(l).replace(/\{[^}]*\}/g, 'xxxx').length <= 20; }); C.q.unshift({ at: Date.now() + 250, who: j.who, tpl: pickFresh(short.length ? short : pool, C.recent), x: j.x || {}, sit: j.sit, rid: j.rid, gm: j.gm, retry: (j.retry || 0) + 1 }); j.who.busy = 0; } catch (e) { } }
  function paceMul(s) { var m = 1, d = (s.us || 0) - (s.ts || 0), mn = s.min || 0;
    if (mn < 12 && !s.us && !s.ts) m *= 1.15; if (mn >= 80 && Math.abs(d) <= 1) m *= 0.55; if (mn >= 90) m *= 0.9; if (d >= 3) m *= 0.85;
    if (s.paused) m *= C.seen && C.seen.half && mn >= 44 && mn <= 47 ? 0.75 : 1.6;
    m *= Math.max(0.62, Math.min(1.2, Math.pow(Math.max(40, C.viewers || 1000) / 5000, -0.15)));   // ch-scale-v1: more viewers, faster chat (a small club's chat stays alive)
    var hb = C.bm ? (C.bm.heat || 0.5) : 0; m *= 1 - 0.35 * hb; m *= 1 - (C.hype || 0) * (0.6 + 0.2 * hb); var ccp = ccx(); if (ccp) m *= Y.fcConcept.pace(ccp); return Math.max(0.25, m); }   /* big match: faster all match, swings faster still */
  function staffSay(who, key, x, delay) { if (C.so) return; var w = C.roster.filter(function (r) { return r.staff === who; })[0], L0 = STAFF[who][key]; if (!w || !L0) return; var at = Date.now() + (delay || 0); C.q.push({ at: at, who: w, tpl: pickFresh(L0), x: x || {}, staff: 1 });   /* fv-mem-v1 */
    // fans answer the BJ: always after a joke or a plug, now and then after anything else
    if (who === 'bj') { var RE = STAFF.bjre, k = key === 'joke' || key === 'promo' ? key : null, n = k ? rint(2, 4) : chance(0.18) ? 1 : 0;
      for (var i = 0; i < n; i++) { var f = someone(); if (f) C.q.push({ at: at + rint(1100, 2200) + i * rint(500, 1200), who: f, tpl: rnd(k && chance(0.85) ? RE[k] : RE.any), x: {} }); } }
    C.q.sort(function (a, b) { return a.at - b.at; }); }

  // fan-var-v1: VAR (a goal taken back), offside and woodwork reactions
  var VARL = {
    offU: ['오프사이드였구나','깃발이 아쉽네','그 타이밍 다시 보고 싶다','아… 오프사이드라니'],
    offT: ['상대 오프사이드네','저쪽에 깃발 올라왔다','판정 보고 한숨 돌렸다'],
    wood: ['골대!!!!', '아 골대 맞았어', '골대 저주냐고', '한 뼘만 안쪽이었으면…', '땡~ 소리 여기까지 들림', '골대 오늘 상대 편임?'],
    woodT: ['골대 고맙다', '살았다 골대 형님', '골대가 오늘 MOM', '휴 골대 맞고 나감', '골대 형님 감사합니다']
  };
  function vBurst(sit, n, spread, delay) { var t = Date.now() + (delay || 0), f = typeof syncF === 'function' ? syncF() : 1, P0 = VARL[sit], R = C.recent || [];
    for (var i = 0; i < n; i++) { var w = someone(); if (!w) continue; var fr = P0.filter(function (l) { return R.indexOf(l) < 0; }), tpl = rnd(fr.length ? fr : P0); R.push(tpl); if (R.length > 14) R.shift();
      C.q.push({ at: t + Math.round(((i / n) * spread + Math.random() * 700) * f), who: w, tpl: tpl, x: {}, sit: sit, t2: true, gm: C.snap ? C.snap.min : null }); }
    C.q.sort(function (a, b) { return a.at - b.at; }); }
  function someone() { var r = C.roster.filter(function (x) { return !x.staff && x.per !== 'mom'; }); return r.length ? rnd(r) : null; }
  function sys(kind, tpl, x, delay) { C.q.push({ at: Date.now() + (delay || 0), sys: kind, tpl: tpl, x: x || {} }); C.q.sort(function (a, b) { return a.at - b.at; }); }
  // don-why-v1 (jacob 12-15 '후원 안나오는거같아'): lab testers get one '[don]' log line per reason a minute
  var DON_WHY = {};
  function donWhy(r) { try { if (localStorage.getItem('yagobi.infm') !== '1') return; var now = Date.now(), k = r.split(' ').slice(0, 2).join(' '); if (now - (DON_WHY[k] || 0) < 60000) return; DON_WHY[k] = now;
    fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[don] ' + r + ' · ' + (IS_OV ? 'ov' : 'main') + ' lead=' + (LEAD ? 1 : 0) + ' dqN=' + ((C && C.dqN) || 0) + ' sum=' + ((C && C.donSum) || 0) + ' T=' + ((C && C.econ && C.econ.T) || 0) + ' noPay=' + (noPay() ? 1 : 0) + ' rep=' + (repOn() ? 1 : 0) }).catch(function () { }); } catch (e) { } }
  function donate(sit, x, delay, big) {
    if (C.so) return donWhy('skip shootout ' + sit);
    if (!cfg().don) return donWhy('skip setting-off ' + sit); if (/^idle/.test(sit) && C.snap && C.econ) { var sp = C.snap; if (sp.paused && !(sp.min >= 45 && sp.min <= 50)) return donWhy('skip paused ' + sit); if ((C.donSum || 0) > C.econ.T * 0.6 * Math.min(1, (sp.min || 0) / 90)) return donWhy('skip econ-cap ' + sit); }
    var pool = DON[sit] || DON.idle, who = pickChatter(chance(0.8) ? 'jjin' : rnd(['joke', 'old', 'stat', 'crowd'])); if (!who) return donWhy('skip no-chatter ' + sit); donWhy('queued ' + sit);
    if (FC && chance(0.5)) { var bigs = C.roster.filter(function (w) { return tierOf(w); }); if (bigs.length) who = rnd(bigs); }
    var tr = tierOf(who), amt = big || (tr && chance(0.35)) ? rnd([30000, 50000, 100000]) : rnd([1000, 1000, 2000, 3000, 5000, 5000, 10000, 10000, 20000]); amt = Math.max(1000, Math.round(amt * econScale() / 1000) * 1000);   // 🛍 bigger clubs, bigger nights
    var dT = null; try { if (Y.fcSys && sysOn()) dT = Y.fcSys.donText(sit, C); } catch (eD) { }   /* sys-v1 ⑧: a gift word about today */
    C.q.push({ at: Date.now() + (delay || 0), don: amt, who: who, tpl: dT || rnd(pool), x: x || {}, dsit: sit }); C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // fc-homefirst-v1: a score the way FM's scoreboard writes it (home side first, both names)
  function hsc(us, ts) { var cx = C.ctx || {}, h = true; try { var dH = Y.data && Y.data(), mH = dH && dH.liveMatch && dH.liveMatch.match; h = mH ? (mH.mineHome != null ? !!mH.mineHome : mH.home === dH.club) : C.home !== false; } catch (e) { } return h ? (cx.cs || '') + ' ' + us + '-' + ts + ' ' + (cx.os || '') : (cx.os || '') + ' ' + ts + '-' + us + ' ' + (cx.cs || ''); }
  function highlight(icon, title) { C.hl.unshift({ m: C.snap ? C.snap.min : 0, icon: icon, title: title, best: '' }); if (C.hl.length > 20) C.hl.pop(); }

  // ── reading the match ──
  function snapOf(d, m, mh) {
    var pk = null, per = String(m.period || '');
    try { if (Y.psoOf) pk = Y.psoOf(d, m); } catch (e) { }
    var inPlayPen = /^penalty[ _-]?(awarded|taken|saved|missed|scored|kick|goal)$/i.test(per);
    var pens = psoOf(m, mh), so = !!(!inPlayPen && (pk || /pen|shoot|승부|^PK$/i.test(per)) || pens ||
      (m.hInc || []).concat(m.aInc || []).some(function (i) { return i && /^[78]$/.test(i.type); }));
    var st = function (home, k) { var s = home ? m.hStats : m.aStats; return s && t2Num(s[k]) ? +s[k] : null; };
    var men = (mh ? m.hMen : m.aMen) || [], them = (mh ? m.aMen : m.hMen) || [];
    var me = (d.table || []).filter(function (r) { return r.mine; })[0], live = (d.liveMatch && d.liveMatch.table || []).filter(function (r) { return r.mine; })[0];
    var rated = men.filter(function (p) { return p.rating != null && p.rating > 0; }), best = rated.slice().sort(function (a, b) { return b.rating - a.rating; })[0];
    var S = Y.mcStore ? (Y.state.mcS || Y.mcStore(d)) : null, ev = S && S.live && S.live.ev || [], ours = ev.filter(function (e) { return e.k === 'goal' && !!e.home === !!mh; }), lg = ours[ours.length - 1], lgOg = !!(lg && lg.og);
    if (lgOg) lg = Object.assign({}, lg, { who: '', ast: '' });   // og-side-v1: their own goal has no scorer of ours, so nobody is cheered by name
    var gsq = lg && lg.who ? (d.squad || []).filter(function (p) { return p.name === lg.who; })[0] : null, gm = lg && lg.who ? men.filter(function (p) { return p.name === lg.who; })[0] : null;
    var rp = rated.length ? rnd(rated) : null;
    var ng = mh ? m.hs : m['as'];
    var scorerOK = !!lg && !lgOg && !!S.live && !!C && S.live.id === C.id && +ng > 0 && ours.length === +ng;
    return { min: Y.mcMinute ? (Y.mcMinute(m) || 0) : 0, us: +(mh ? m.hs : m['as']) || 0, ts: +(mh ? m['as'] : m.hs) || 0,
      scoreOK: t2Score(m.hs) && t2Score(m['as']), scorerOK: scorerOK, t3Scorer: scorerOK && lg.who,
      gsOK: !!(scorerOK && gsq && gm && t2Score(gsq.goals) && t2Score(gm.goals) && +gm.goals > 0),
      shOK: t2Score(st(mh,'TotalShots')), oshOK: t2Score(st(!mh,'TotalShots')),
      livePos: live && t2Score(live.pos) && +live.pos > 0 ? +live.pos : null,
      xg: st(mh, 'ExpectedGoals'), oxg: st(!mh, 'ExpectedGoals'), poss: st(mh, 'TotalPossession'), sh: st(mh, 'TotalShots') || 0, osh: st(!mh, 'TotalShots') || 0,
      pos: (live && live.pos) || (me && me.pos) || (d.status && d.status.position), f: (function () { try { return (Y.liveShape && Y.liveShape(d)) || ''; } catch (e) { return ''; } })(),   /* live-shape-v1: the shape on the pitch now, never d.formation (FM's most-used line-up) */ form: String((d.status || {}).form || '').slice(-5),
      off: st(mh, 'Offsides'), ooff: st(!mh, 'Offsides'), wd: st(mh, 'ShotHitWoodwork'), owd: st(!mh, 'ShotHitWoodwork'),   // fan-var-v1
      men: men, them: them, best: best, scn: (function () { var o = []; ev.forEach(function (e) { if (e.k === 'goal' && !!e.home === !!mh && !e.og) { if (e.who) o.push(last(e.who)); if (e.ast) o.push(last(e.ast)); } }); men.forEach(function (p) { if (p && p.name && ((+p.goals) || (+p.assists))) o.push(last(p.name)); }); return o.filter(function (n) { return n && n.length > 1; }); })(),   /* qa522n-v1 */ g: lg && lg.who ? last(lg.who) : '', a: lg && lg.ast ? last(lg.ast) : '', gs: +(gsq && gsq.goals) + +(gm && gm.goals),
      pl: (function () { var lo = rated.filter(function (p) { return !(+p.goals) && !(+p.assists) && p.rating < 6.8 && last(p.name) !== (lg && lg.who ? last(lg.who) : ''); }); return lo.length ? last(rnd(lo).name) : ''; })(), ph: best ? last(best.name) : '',   // qa522b-v1
      p: rp ? last(rp.name) : '', pr: rp ? rp.rating : null, paused: m.overview === 'True' || m.playing === 'False', done: !!m.done, mh: !!mh,
      so: so, per: per, cup: CUP.test(String(m.comp || '') + ' ' + String(m.stage || '')),
      added: /[+]/.test(String(m.time || '')) || /second.?half|^2h$|^후반|added|stoppage|추가/i.test(per),
      pso: pens || (pk && pk.w ? (pk.w === 'W' ? 1 : -1) : 0),
      ps: pk && pk.u != null && pk.t != null ? pk.u + '-' + pk.t : '' };
  }
  // gen-fix-v1 (app.js genFix): fixtures the old same-name career had settled → this career's skipped 정산, paid once at the average of
  //   the latest settled matches (the live chat that sets the real amount is gone), each with a '정산 보충' line in the shop log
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
  // bet-man-v1 (PC 12-28: 'Donnarumma 골이면 🪙'): whose goal a fan may promise. 0 the keeper, 1 a defender, 2 a midfielder or forward (or a place nobody knows)
  Y.fcGoalMan = function (S, name) {
    var men = (S && S.men) || [], ix = -1; men.some(function (m, i) { return m && m.name && last(m.name) === name && !m._gone && (ix = i, true); }); if (ix < 0) return 2;
    var p = men[ix], ps = ''; try { ps = (Y.mcBitPos && Y.mcBitPos(p)) || ''; } catch (e) { }
    if (!ps) { ps = String(p._ps || p.pos || ''); if (!ps) { var q = ((Y.state.data || {}).squad || []).filter(function (x) { return x && x.name === p.name; })[0]; ps = String((q && q.pos) || ''); } }
    if (!ps) return ix ? 2 : 0;   // the first name on the sheet is the keeper
    return /GK|골키퍼/i.test(ps) ? 0 : /^(SW|CB|[LR]W?B|D ?\(|D[CLR]?$|D\/|WB)|수비수|풀백|센터백/i.test(ps) ? 1 : 2;
  };
  function goalMan(s) { var xi = s.men.slice(0, 11), ok = xi.filter(function (p) { return p && p.name && Y.fcGoalMan(s, last(p.name)) === 2; }); return last(rnd(ok.length ? ok : xi).name); }
  // The GOAL band owns cancellations. A later goal may have the very same score.
  // Persist a separate generation per side + ordinal with the room, not the queue.
  function startGoal(ours, n) {
    var P = C.prev, goals = P.fanGoals || (P.fanGoals = {});
    P.fanSerial = (P.fanSerial || 0) + 1;
    var slot = (ours ? 'us' : 'them') + n;
    goals[slot] = { meta:{id:C.id,ours:ours,n:n,at:Date.now()}, rid: slot + ':' + P.fanSerial,
      mood:C.mood, hype:C.hype, late:C.late || 0 };
  }
  function goalRecord(rid) {
    var gs = C && C.prev && C.prev.fanGoals, g = rid && gs && gs[rid.split(':')[0]];
    return g && g.rid === rid ? g : null;
  }
  function goalMeta(rid) { var g = goalRecord(rid); return g ? g.meta : undefined; }
  function goalLive(rid) {
    if (!rid) return true;
    var g = goalRecord(rid);
    return !!g && !g.cut && !(Y.cancelledGoal && Y.cancelledGoal(g.meta));
  }
  function reactionId(j) {
    var x = j && j.x;
    // Fixture milestone jobs can be queued just before startGoal on this same tick.
    var g = x && x.goalSlot && C.prev && C.prev.fanGoals && C.prev.fanGoals[x.goalSlot];
    return j && (j.rid || (x && x.rid) || (g && g.rid));
  }

  // Jobs are re-sorted by several producers. Tag by identity, including anonymous
  // BJ replies, gifts, retries, concept lines and event-module jobs. No scan on idle ticks.
  function goalJobs(rid, fn) {
    if (!rid) return fn();
    if (!goalLive(rid)) return;
    var queued = new Set(C.q), mid = C.mid || 0, read = C.dqRead, alerts = (C.alq || []).length;
    var pledge = C.dqPg && C.dqPg.hit;
    try { return fn(); }
    finally {
      C.q.forEach(function (j) { if (!queued.has(j) && !j.rid) j.rid = rid; });
      for (var i = C.msgs.length - 1; i >= 0 && C.msgs[i].id > mid; --i) C.msgs[i].rid = rid;
      for (var a = alerts; C.alq && a < C.alq.length; ++a) C.alq[a].rid = rid;
      if (C.dqRead && C.dqRead !== read) C.dqRead.rid = rid;
      if (!pledge && C.dqPg && C.dqPg.hit) C.dqPg.rid = rid;
    }
  }
  // Event plug-ins can retain their API to post a reply later.
  function goalApi(api, rid) {
    if (!rid) return api;
    var room = C, scoped = Object.create(api);
    ['say','sys','don','blk','plgEnd'].forEach(function (k) {
      if (api[k]) scoped[k] = function () {
        var args = arguments;
        if (room === C) return goalJobs(rid, function () { return api[k].apply(api,args); });
      };
    });
    return scoped;
  }
  // goal-first-v1 (PC 로마전 12-28, 60′ and 73′: '이야 진짜 세 골 넣었어' stood above the goal's own row): what fans say about a goal waits for its row (8 s at most).
  function goalFirst(now) {
    var gs = C.prev && C.prev.fanGoals, moved = 0; if (!gs) return;
    C.q.forEach(function (j) {
      if (j.at > now || j.sys) return;
      var g = goalRecord(reactionId(j));
      if (g && !g.row && !g.cut && g.meta && now - g.meta.at < 8000) { j.at = now + 600; moved = 1; }
    });
    if (moved) C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function chatReply(j) {
    if (j.re) {
      var parent = C.msgs.slice().reverse().find(function (x) { return x.who && x.who.nick === j.re; });
      if (parent && parent.rid) j.rid = parent.rid;
      if (!parent && C.varReplies && C.varReplies[j.re] > Date.now()) return;
    }
    if (goalLive(reactionId(j))) C.q.push(j);
  }
  function fcSus(m, mh, u) { try { var n = 0; ((mh ? m.hMen : m.aMen) || []).forEach(function (p) { if (p && p.goals != null) n += (+p.goals || 0); }); return n > u; } catch (e) { return false; } }
  function cancelGoal(m, ours, us, ts) {
    if (!C || !C.prev || !m || C.id !== [m.date,m.home,m.away].join('|') || C.so || C.over || !cfg().on) return;
    var old = ours ? 'goal' : 'conc', side = ours ? 'us' : 'them', gn = (ours ? +us : +ts) + 1;
    var slot = side + gn;
    var P = C.prev, goals = P.fanGoals || (P.fanGoals = {}), g = goals[slot];
    if (TIMER && (!LEAD || C.syncAt)) C.varSync = { at:Date.now(), slot:slot,
      m:{date:m.date,home:m.home,away:m.away}, ours:ours, us:us, ts:ts };
    if (g ? g.cut : (ours ? P.us <= us : P.ts <= ts)) { if (!g || !g.cut || !C.varHold) C.varHold = { side: side, n: gn, at: Date.now() }; return; } // no spoiler if the room never saw this goal (var-hold-v1: and it must not see it late)
    if (!g) g = goals[slot] = {}; // joined after the original goal
    g.cut = 1;
    try { if (Y.fcStory) Y.fcStory.cancel(ours, gn, C); } catch (e) { }   // story-v1
    function keep(j) {
      var rid = reactionId(j);
      if (rid) return rid !== g.rid;
      // Older saved rooms have no generation on a pinned score row.
      return !((j.sys === old || j.sit === old || j.dsit === old || (j.x && j.x.gk === side)) &&
        (j.x && j.x.gn != null ? +j.x.gn === gn : j === C.gpin || C.q.indexOf(j) >= 0));
    }
    C.q = C.q.filter(keep);
    C.varReplies = Object.create(null);
    C.msgs = C.msgs.filter(function (x) {
      if (keep(x)) return true;
      if (x.who) C.varReplies[x.who.nick] = Date.now() + 30000;
      return false;
    });
    C.hl = C.hl.filter(keep); if (C.fl) C.fl = C.fl.filter(keep);
    if (C.tick && C.tick.length) tickReset(C.tick.filter(keep), C.tkOpen);
    if (C.alq) C.alq = C.alq.filter(keep);
    if (C.dqRead && !keep(C.dqRead)) C.dqRead = null;
    if (C.dqPg && !keep(C.dqPg)) C.dqPg.hidden = true;
    if (C.gpin && !keep(C.gpin)) C.gpin = null;
    // var-hold-v1: the news strip written with the old score ('0-2 이대로면 16위') goes with the goal, and the goal is not announced again at once
    var gAt = g.meta && g.meta.at ? g.meta.at - 2000 : Date.now() - 20 * 60000;
    C.msgs = C.msgs.filter(function (x) { return !(x.px && x.px.c === 'news' && (x.at || 0) >= gAt); });
    C.varHold = { side: side, n: gn, at: Date.now(), seen: 1 };
    if (C.bigSit === old && (!C.bigX || +C.bigX.gn === gn)) {
      C.bigTo = 0; C.bigSit = ''; C.bigX = null;
    }
    if (g.mood != null) { C.mood = g.mood; C.hype = g.hype; C.late = g.late; }
    if (C.aiHtGoals && C.aiHtGoals[ours ? 0 : 1] >= gn) { C.aiHtOk = 1; C.ai = null; C.aiHtGoals = null; }
    if (P.m2) { P.m2.credit[ours ? 0 : 1] = null; P.m2.last[ours ? 0 : 1] = null; }
    if (ours) P.us = +us; else P.ts = +ts;   // the other end may have scored since (dip-next-v1)
    P.varRev = (P.varRev || 0) + 1; // invalidate append-only views, including followers
    highlight('📺', ours ? 'VAR · 골 취소' : 'VAR · 상대 골 취소');
    FEED_AT = 0;
    emit({sys:'mod', tpl:'🚫 득점 취소 · ' + (ours ? '우리 골' : '상대 골!') + ' (' + us + '-' + ts + ')', x:{raw:1}});
    stSave(true); paint(); try { pxPinPaint(); } catch (eP) { }
  }

  function t2View(m,s,mh) {
    if (!s.scoreOK) { C.spW = 1; return false; }
    C.spW = 0;
    try {
      var hz = Y.spoilSc && Y.spoilSc(m, 1);
      if (hz && hz.wait) {
        C.spW = 1;
        s.us = mh ? hz.hs : hz.as; s.ts = mh ? hz.as : hz.hs;
      }
    } catch (e) { C.spW = 1; return false; }
    return true;
  }
  function tick(d) {
    if (!IS_OV && d && !document.hidden && Y.mods && Y.mods.shopx && Y.mods.shopx.pulse) Y.mods.shopx.pulse(d);
    if (!IS_OV && Y.mods) {
      if (Y.mods.shop10 && Y.mods.shop10.pulse) Y.mods.shop10.pulse();
      if (Y.mods.shoplv && Y.mods.shoplv.pulse) Y.mods.shoplv.pulse();
    }
    try { turnTick(d); } catch (e) { }   // goal-turn-v1
    var c = cfg(), m = d && d.liveMatch && d.liveMatch.match;
    if (shPaperDay !== null) shPaperDate(d);
    try { ttTick(d); } catch (e) { }   // 🎫 YagoBet: the other games' results, also after our match
    try { ybFloor(d); } catch (e) { }   // yb-nolimit-v1: a dry wallet is topped up once a game day
    try { var YX0 = Y.mods && Y.mods.ybx; if (YX0) YX0.tick(d); } catch (e) { Y.diag('ybx', e); }
    try { ybDoor(d); } catch (e) { Y.diag('ybdoor', e); }   // yb-door-v1   // yb-up-v1: 조합 · 다음 골 · 스코어 6 (mod-ybx.js)
    if (!m || !m.live) { genFixPay(d); aiPre(d); if (C && !C.over && C.prev) finish(d, m); if (C && C.waitPk && (!TIMER || LEAD)) resolvePk(d); if (C && C.qf) qfTry(d); if (C && C.over) bfAfter(d,m); return; }
    if (!c.on) return;
    matchBooks(m);
    var mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, id = [m.date, m.home, m.away].join('|');
    // rep-ft-v1 (PC log 12-04 17:33-17:35, 카디프): after our settle FM keeps the match 'live' on its post-match screen (clock 90:00) for
    // up to 2 min. That read was taken for a replay of a paid match: the chat restarted with '이미 정산한 경기' and every coin (card
    // levels, achievements, track) was held until the next match. A replay starts from the kick-off, so only a clock under 80' counts.
    var rpMin = parseInt(String(m.time || ''), 10) || 0, rpPaid = function () { try { if (Y.crOtherGen && Y.crOtherGen(d, id)) return false;   /* gen-mark-v1: the old career's same fixture */ if (FC && FC.paid && FC.paid[id]) return true; var s0 = shop(); return !!(s0 && s0.last && s0.last.id === id); } catch (e) { return false; } };   /* replay-v1 */
    /* room-stale-v1 (PC kc11, cup vs QPR replayed from the same save: the main window kept the earlier play's room — shoot-out phase, clock 46′,
       last line 99 min old — so the new play's chat never spoke): a room that is in its shoot-out while this match is in open play, or that
       no tick touched for 10 min, belongs to an earlier play of the same fixture → a fresh room (a saved one only if it is recent and not a shoot-out) */
    var liveSo = /pen|shoot|승부|^PK$/i.test(String(m.period || '')) && !/^penalty[ _-]?(awarded|taken|saved|missed|scored|kick|goal)$/i.test(String(m.period || '')) || (m.hInc || []).concat(m.aInc || []).some(function (i) { return i && /^[78]$/.test(i.type); });
    var oldPlay = !!(C && C.id === id && !m.done && ((C.so && !liveSo && rpMin < 120) || (C.tickAt && Date.now() - C.tickAt > 600000)));
    if (oldPlay) { try { fcLog('room-stale-v1: earlier play of ' + id + ' (so ' + !!C.so + ', idle ' + Math.round((Date.now() - (C.tickAt || 0)) / 1000) + ' s) → new room'); } catch (e) { } C = null; }
    if (!C || C.id !== id || (C.over && !m.done && !FULL.test(m.period) && (!C.so || rpMin < 80) && (rpMin > 0 || /^0+:/.test(m.time)) && ((rpPaid() && rpMin < 80) || (C.snap && rpMin < (C.snap.min || 0) - 5)))) { var rep = !m.done && rpPaid() && rpMin < 80, R = stLoad(id); if (R && R.over && !m.done && (rep || rpMin < 85)) R = null; if (R && !m.done && ((R.so && !liveSo) || (oldPlay && Date.now() - (R.at || 0) > 600000))) R = null;   /* room-stale-v1 */ C = newChat(d, m, mh, !!R); C.id = id; try { var aT = +(localStorage.getItem('yagobi.fcalt') || 0); if (!R && aT < 3 && cfg().ov) { localStorage.setItem('yagobi.fcalt', String(aT + 1)); sys('mod', '💡 게임 화면 위 채팅은 맨 윗줄을 잡고 끌면 옮겨져요', { raw: 1 }, 6000); } } catch (e) { }   /* qa522b-v1 */ try { if (FC) { if (rep) FC.rep = { id: id, at: Date.now() }; else if (FC.rep && FC.rep.id !== id) delete FC.rep; fcSave(true); } } catch (e) { }   /* replay-v2 */ if (rep) { C.rep = 1; try { var Yr = window.YG; if (Yr && Yr.onNote && !(FC && FC.repSaid === id)) { Yr.onNote('🔁', '다시 하는 경기예요', '세이브를 되돌리기 전에 이미 한 번 한 경기라, 팬 채팅 ' + CUR.name + '·구독자·업적은 처음 받은 그대로예요. 이번 경기로 더 쌓이지 않아요.', ''); if (FC) { FC.repSaid = id; fcSave(true); } } } catch (e) { } }   /* replay-v1; rep-say-v1 (jacob 12-08 '이건 무슨말이지': a cut-off line inside the live chat) → one plain line in 알림함 */ try { C.e0 = shop() ? shop().earned : 0; } catch (e) { } C.startAt = C.startAt || Date.now(); try { C.mem = memBuild(); C.memAt = Date.now() + rint(40000, 90000); } catch (e) { } try { if (!R && !C.rep) regKick(d, m, mh); } catch (e) { } try { if (!C.rep && FC && FC.part && FC.part.id === id && !(R && R.donSum >= FC.part.don)) C.donSum = FC.part.don; } catch (e) { }   /* edge-v1: gifts already paid for this match count once */ if (R) stApply(R); if (!C.econ) { try { C.econ = econCalc(d, m); } catch (e) { } } aiAsk(d, m, mh); try { predRefund(); var p0 = predInfo(); if (p0 && !p0.fr && !R && !C.rep && (C.prev ? 0 : 1) && predOpen()) sys('mod', QUIET ? '🎯 승부 예측이 열렸어요 · 10분까지 · <button type="button" class="fc-plink" data-fctab="don">매치센터 › 채팅 › 🎯 예측</button>' : '🎯 승부 예측이 열렸어요! 10분까지 · <button type="button" class="fc-plink" data-fctab="don">Y코인 탭에서 걸기</button>', { raw: 1 }, 2500); } catch (e) { } }
    if (C.restored && !TIMER && (!C.over || C.waitPk || (C.prev && C.prev.bf && C.prev.bf.wait) || (C.post && C.post.left && Date.now() - C.overAt < 60000) || celOn(Date.now()))) ensureTimer();
    aiLoad(d); C.tickAt = Date.now(); C.lost = 0;   /* edge-v1: FM answers with a live match */
    var s = C.snap = snapOf(d, m, mh), P = C.prev;
    if (!t2View(m,s,mh)) { if (P) { s.us = P.us; s.ts = P.ts; } return; }
    if (C.spW) {
      // Only the original end-of-match path may need the last poll if the live object disappears.
      C.t2FinishU = +(mh ? m.hs : m.as); C.t2FinishT = +(mh ? m.as : m.hs);
      return;
    }
    C.t2FinishU = C.t2FinishT = null;
    if (P && P.coAsk) {
      var coClock = [m.time, s.us, s.ts, s.done, s.so].join('|');
      if (P.coClock !== coClock) { P.coClock = coClock; currentAsk(); }
    }
    if (TIMER && !LEAD) return;   // another window runs the room right now
    if (!P && !cupReady(d, m)) return;   // cup-day-v1
    if (C.evWarm && s.min > C.evWarm) { C.evWarm = 0; if (!Y.fcEvt) evGo(); }
    if (!s.so && !s.done) try { raceChat(d); } catch (e87) { C.race87 = null; }
    try { var ck = String(m.time || '').split(':'), gs = (+ck[0] || 0) * 60 + (+ck[1] || 0), nw = Date.now(); if (C.rt && gs > C.rt.g && !s.paused) { var r = (gs - C.rt.g) / Math.max(0.2, (nw - C.rt.at) / 1000); if (r < 400) C.gps = C.gps ? C.gps * 0.6 + r * 0.4 : r; } if (!C.rt || gs !== C.rt.g) C.rt = { g: gs, at: nw }; } catch (e) { }   // chat-sync-v1: how fast the match clock runs
    if (!P) {
      C.prev = { us: s.us, ts: s.ts, xg: s.xg, oxg: s.oxg, cards: cardSet(s), on: onSet(s), min: s.min, ck: m.time, ckAt: Date.now() };
      P = C.prev;
      var pr = predict(d, s); C.pred = pr; C.predP = s.men.length ? goalMan(s) : C.ctx.cs;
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
          var BL = { derby: ['라이벌전이다!', '오늘 지면 일주일 잠 못 잠', '친구랑 같이 안 보길 잘함', '이럴 땐 순위 상관없다', '이 경기만은 무조건'], final: ['결승이다 ㄷㄷㄷ', '트로피 보인다', '역사 쓰자 오늘', '손 떨려서 못 보겠음', '우승하면 퍼레이드 간다'], title: ['선두 싸움 떨린다', '여기서 한 발 앞서자', '심장 아파', '맨 위가 욕심난다'], survival: ['잔류 걸린 경기다', '제발 제발 살자', '오늘 진짜 중요해', '마지막까지 싸우자'] }, pool = BL[C.bm.kind] || ['빅 매치다!!', '오늘은 다르다', '분위기 미쳤다', '이 경기는 못 거르겠다']; if (C.bm.real && C.bm.label) pool = [bl + ' 날이다!!!!', bl + '는 그냥 경기가 아니다'].concat(pool.slice(0, 3));
          pool.forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 2500 + i * rint(500, 1000), who: w, tpl: tx, x: {}, echo: 1, t2: C.bm.kind === 'derby', sit: C.bm.kind === 'derby' ? 'derby' : '' }); }); C.q.sort(function (a, b) { return a.at - b.at; }); } }
      else { try { if (QUIET && plCan()) plKick(); } catch (e) { } sys('mod', MODL.join[0], {}, 400); burst(s.us > s.ts ? 'idleW' : s.us < s.ts ? 'idleL' : 'idleD', {}, 4, 5000); }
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
    var cupLvl = s.us === s.ts && /컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|shield|플레이오프|play-?off|결승|final|트로피|vase|챔피언스|유로파|컨퍼런스|champions|europa|conference/i.test(String(m.comp || '') + ' ' + String(m.stage || ''));   // Fable FIX-1: a level cup tie's 'FullTime' after 90' may still go to ET/pens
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
    // talk2: the shared snapshot already carries the released score.
    if (s.us < P.us || s.ts < P.ts) P.t2Lead = 0;
    if (P.us !== P.ts && s.us >= P.us && s.ts >= P.ts) P.t2Lead = P.us - P.ts;
    // var-hold-v1 (PC 12808cd6, 번리전 28′: the board dropped the cancelled goal at once, the chat kept '28′ 실점… 0-2' and the '0-2 이대로면 16위'
    //   strip for 12 minutes): app.js tells the chat about a goal taken back, but the chat reads the score a little later (spoiler hold), so that
    //   word can come before the chat has shown the goal, or while its own read still shows it. The chat then announced the goal and nothing
    //   took it back. A goal that was just taken back is now not announced until the chat's own read has shown and dropped it (45 s at most).
    var vh = C.varHold;
    if (vh && !C.spW) {
      var vn = vh.side === 'us' ? s.us : s.ts, vp = vh.side === 'us' ? P.us : P.ts;
      if (now - vh.at > 45000 || (vh.seen && vn < vh.n)) C.varHold = null;
      else if (vn === vh.n && vp === vh.n - 1) { vh.seen = 1; if (vh.side === 'us') s.us = P.us; else s.ts = P.ts; C.spW = 1; }
    }
    // goal-lost-v1 (PC 로마전 12-28, 55′: they scored while our cancelled goal was still being settled; the row never came and the chat went 5-0 → 6-1):
    //   app.js settles the cancelled goal first and counts the new one a read later. Asked in between, cancelledGoal() took the new goal for a
    //   cancelled one and every line of it was dropped for good. The chat now waits until app.js has counted it (10 s at most).
    var GS = Y.state && Y.state.gs;
    if (!C.spW && GS && GS.id === C.id && ((s.us > P.us && s.us > GS.u) || (s.ts > P.ts && s.ts > GS.t))) {
      if (!C.gsWait) C.gsWait = now;
      if (now - C.gsWait < 10000) { s.us = Math.min(s.us, P.us); s.ts = Math.min(s.ts, P.ts); C.spW = 1; }
    } else if (!C.spW) C.gsWait = 0;
    // dip-hush-v1 (same match, 49′): FM took our goal off at once, app.js waits up to 40 s before it says so, and the room went on shouting '6-0'.
    //   The cheers still waiting go the moment the score drops; whether the goal is really off is still said only by app.js.
    if (!C.spW && s.us <= P.us && s.ts <= P.ts && s.us + s.ts === P.us + P.ts - 1) {
      var dipG = P.fanGoals && P.fanGoals[s.us < P.us ? 'us' + P.us : 'them' + P.ts];
      if (dipG && !dipG.cut && !dipG.dip) {
        dipG.dip = 1; C.q = C.q.filter(function (j) { return j.sys || reactionId(j) !== dipG.rid; });
        if (C.bigX && C.bigX.rid === dipG.rid) { C.bigTo = 0; C.bigSit = ''; C.bigX = null; }
        if (C.peek && C.peek.rid === dipG.rid) C.peek.dip = 1;
      }
    }
    if (s.us > P.us) for (var nGoal = P.us + 1; nGoal <= s.us; nGoal++) startGoal(true,nGoal);
    // gs-sus-v1 (PC 6.0.28 볼턴전: '볼턴 0-1' posted for our offside goal FM read on the wrong side): same hold as app.js gsTrack.
    if (s.ts === P.ts + 1 && s.us === P.us && fcSus(m, mh, s.us)) {
      var sk = s.us + '-' + s.ts;
      if (!C.sus || C.sus.k !== sk) C.sus = { k: sk, at: now };
      if (now - C.sus.at < 6000) { s.ts = P.ts; C.spW = 1; }
    } else if (C.sus && s.ts !== P.ts + 1) C.sus = null;
    if (s.ts > P.ts) startGoal(false,s.ts);
    if (!C.spW) m2Tick(d,m,s);
    try { if (!C.over || !C.pulse) C.pulse = fanPulse(d, s); } catch (e) { }   /* fan-pulse-v1: after the hold, so the number never moves before the chat shows the goal */
    if (s.us !== P.us || s.ts !== P.ts) C.q = C.q.filter(function (j) { return j.sit !== 'conc' && j.sys !== 'conc'; });
    if (s.us > P.us) {
      for (var g = 0; g < s.us - P.us; g++) {
        var turn = P.fanGoals['us' + (P.us + g + 1)];
        turn.mood = C.mood; turn.hype = C.hype;
        goalJobs(turn.rid, function () {
          C.mood = Math.min(100, C.mood + 22); C.hype = Math.min(1, C.hype + 0.6);
          var gx = { m: s.min, last: P.t2Lead, multi: s.us - P.us !== 1 || s.ts !== P.ts, sc: (P.us + g + 1) + '-' + s.ts, gk: 'us', gn: P.us + g + 1, rid: turn.rid }; if (s.min >= 90 && P.us + g + 1 - s.ts === 1) C.late = 1; sys('goal', rnd(MODL.goal), gx, 1800); if (castOn()) { sys('wave', castWave(gx), { raw: 1, rid: turn.rid, gk: 'us' }, 2700); try { if (Y.chatCast && Y.logoSrc) Y.chatCast.color(Y.logoSrc(mh ? m.homeLogo : m.awayLogo, mh ? m.home : m.away)); } catch (eC) { } } burst('goal', gx, rint(BURST.goal[0], BURST.goal[1]), 11000);
          if (chance(0.7)) donate('goal', {}, rint(3000, 8000), chance(0.15)); if (chance(0.35)) donate('goal', {}, rint(8000, 14000));
          if (chance(0.4)) sys('mod', rnd(MODL.slow), {}, 6000);
          if (chance(0.3)) { var gw = pickChatter('jjin'); if (gw) C.q.push({ at: Date.now() + rint(9000, 15000), subMsg: 1, gift: rnd([5, 10, 20]), who: gw, tpl: '', x: {} }); }
          staffSay('bj', 'goal', gx, 2600); try { shGoal(); } catch (e) { } if (chance(0.25)) staffSay('bj', 'joke', gx, 9000);
          if (!gx.multi) peekGoal(gx); highlight('⚽', '골! ' + hsc(s.us, s.ts)); C.hl[0].rid = turn.rid; evGo('goalUs', s, undefined, turn.rid); pxGo('goalUs', s, d, turn.rid);
        });
      }
    }
    if (s.ts > P.ts) {
      var theirTurn = P.fanGoals['them' + s.ts];
      goalJobs(theirTurn.rid, function () {
        C.mood = Math.max(0, C.mood - 22); C.hype = Math.min(1, C.hype + 0.35);
        var cx2 = { m: s.min, gk: 'them', gn: s.ts, rid: theirTurn.rid, sc: s.us + '-' + s.ts }; sys('conc', MODL.conc[0], cx2, 1500); evGo('goalThem', s, undefined, theirTurn.rid); pxGo('goalThem', s, d, theirTurn.rid); concedeBurst(cx2, s.us - s.ts); if (chance(0.3)) donate('conc', {}, 7000);
        highlight('😣', '실점 ' + hsc(s.us, s.ts)); C.hl[0].rid = theirTurn.rid;
      });
    }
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
      if (o.red) { sys('mod', rnd(o.ours ? MODL.redU : MODL.redT), { p: last(o.name) }, 600); burst('red' + key, { p: last(o.name) }, rint(5, 8), 6000); C.mood += o.ours ? -12 : 10; highlight('🟥', (o.ours ? '' : '상대 ') + last(o.name) + ' 퇴장'); }
      else burst('yel' + key, { p: last(o.name) }, rint(2, 3), 3000);
    });
    P.cards = cs;
    var on = onSet(s); Object.keys(on).forEach(function (k) { if (!P.on[k] && s.min > 1) { var ck = C.seen['cap' + k] ? null : capKind(d, k); if (ck) { C.seen['cap' + k] = 1; burst(ck.k, { p: last(k), n: ck.n }, 2, 5000); } else { burst('sub', { p: last(k) }, rint(2, 3), 4000); subName(last(k)); } } }); P.on = on;
    // big chances (expected goals jump without a goal)
    var dx = (s.xg || 0) - P.xg, dox = (s.oxg || 0) - P.oxg;
    // big-goal-v1 (PC 12-24 웨스트햄전 78′: right after our goal the fans wrote '79분 이게 안 들어가네', '와 이걸 놓치네'): FM adds the goal's own
    // expected goals to the team figure a few reads after the score, so a jump within 60 s of a goal is that goal, not a missed chance.
    var fg = P.fanGoals || {}, justG = function (k) { var g0 = fg[k]; return !!(g0 && g0.meta && now - g0.meta.at < 60000); };
    if (justG('us' + s.us)) dx = 0; if (justG('them' + s.ts)) dox = 0;
    if (s.xg != null && P.xg != null && dx >= 0.3 && s.us === P.us && !C.spW) { burst('bigU', {}, rint(3, 6), 5000); C.hype = Math.min(1, C.hype + 0.2); pxGo('big', s, d); }
    if (s.oxg != null && P.oxg != null && dox >= 0.3 && s.ts === P.ts && !C.spW) { burst('bigT', {}, rint(3, 5), 5000); C.mood = Math.max(0, C.mood - 4); }
    P.xg = s.xg; P.oxg = s.oxg;
    // half-time, second half, the last ten minutes
    var HV = Y.mcHalf ? Y.mcHalf(m) : (s.min >= 46 && !s.paused ? '2h' : s.min >= 45 && s.paused ? 'ht' : '1h');   // half-v1: FM's half-time, not any pause after 45'
    if (!C.seen.half && s.min >= 45 && s.min <= 55 && HV === 'ht') { try { aiHt(d, m, mh, s); } catch (eH) { } C.seen.half = 1; sys('mod', MODL.half[0], {}, 0); if (chance(0.6)) staffSay('bj', 'promo', {}, 17000); burst('half', {}, rint(6, 9), 14000); if (castOn()) { var hr = castRecap(); if (hr) sys('htrec', hr, { raw: 1 }, 7000); } donate('half', {}, 6000); staffSay('bj', 'half', {}, 1500); if (!pxGo('poll', s)) poll(4000); }
    if (C.seen.half && !C.seen.half2 && HV === '2h' && !s.paused) { C.seen.half2 = 1; C.q = C.q.filter(function (j) { return j.sit !== 'half'; }); sys('mod', MODL.half2[0], {}, 0); burst('half2', {}, rint(3, 5), 5000); }
    /* chat-plan-v1 (audit 12-09, jacob '6개 전부'): the fans talk about the fixture list, a manager who has not used a sub, and the place this score gives */
    try { if (!C.seen.sched && s.min >= 58 && s.min <= 72 && Y.coachNextGame) { var ngF = Y.coachNextGame(d, m); C.seen.sched = 1; if (ngF && ngF.opp && ngF.dd >= 1 && ngF.dd <= 4) burst('sched', { n: ngF.dd, p: Y.cleanName ? Y.cleanName(ngF.opp) : ngF.opp }, rint(2, 3), 6000); }
      if (!C.seen.nosub && s.min >= 70 && s.min <= 80 && !s.paused) { C.seen.nosub = 1; if (!s.men.some(function (p) { return p && (p.on > 0 || p._cameOn === true); }) && s.men.filter(function (p) { return p && p.name; }).length === 11) burst('nosub', {}, rint(2, 3), 6000); }
      if (!C.spW && s.scoreOK && !C.seen.rank && s.min >= 76 && s.min <= 88 && Y.flPlace && Y.mcLeagueMatch && Y.mcLeagueMatch(d, m)) { C.seen.rank = 1; var plF = Y.flPlace(d, m, mh, s.us, s.ts); if (plF && t2Score(plF.pos) && +plF.pos > 0) burst('rank', { n: +plF.pos, sc: s.us + '-' + s.ts }, rint(2, 3), 6000); } } catch (eP) { }
    pxGo('tick', s, d);
    if (!C.seen.late && s.min >= 80 && Math.abs(lead) <= 1) { C.seen.late = 1; burst('late', {}, rint(4, 6), 8000); if (chance(0.6)) staffSay('bj', 'late', {}, 3000); }
    if (s.poss != null && s.poss <= 100 && s.min >= 20) {
      var half = s.min > 45 ? 2 : 1;
      if (s.poss >= 62 && !C.seen['domU' + half]) { C.seen['domU' + half] = 1; burst('domU', {}, rint(2, 3), 4000); }
      if (s.poss <= 38 && !C.seen['domT' + half]) { C.seen['domT' + half] = 1; burst('domT', {}, rint(2, 3), 4000); }
    }
    // ratings: a big day and a bad day, once each per player
    s.men.forEach(function (p) {
      if (p.rating == null || !p.name || s.min < 25) return;
      if (p.rating >= 8 && !C.seen['hi' + p.name]) { C.seen['hi' + p.name] = 1; if (Date.now() - (C.rAt || 0) > 120000) { C.rAt = Date.now(); burst('hiR', { p: last(p.name), r: p.rating }, rint(1, 2), 5000); } }
      if (p.rating <= 6.0 && s.min >= 35 && !C.seen['lo' + p.name]) { C.seen['lo' + p.name] = 1; var x = { p: last(p.name), r: p.rating }; if (Date.now() - (C.rAt || 0) > 120000) { C.rAt = Date.now(); burst('loR', x, rint(2, 3), 6000); } if (C.ctx.momOf === p.name) { var mw = pickChatter('mom'); if (mw) C.q.push({ at: Date.now() + 5000, who: mw, tpl: rnd(L.mom.loR), x: x }); } }
    });
    // the crowd drifts back to what the score says
    var target = Math.max(5, Math.min(95, 55 + lead * 16 + ((s.xg || 0) - (s.oxg || 0)) * 6));
    C.mood += (target - C.mood) * 0.03; C.hype *= 0.985;
    P.us = s.us; P.ts = s.ts; P.min = s.min;
    ensureTimer();
  }
  function cardSet(s) { var o = {}; s.men.forEach(function (p) { if (p.yellow || p.red) o[p.name + (p.red ? '#r' : '')] = { name: p.name, red: !!p.red, ours: true }; }); s.them.forEach(function (p) { if (p.yellow || p.red) o['t:' + p.name + (p.red ? '#r' : '')] = { name: p.name, red: !!p.red, ours: false }; }); return o; }
  // sub-name-v1: the crowd's lines about a sub are often general ('교체 카드 나왔다'), so one fan always says who came on (two at most in the same minute)
  var SUB_NAME = ['{p} 들어왔다!', '{p} 나온다 가자', '{p} 기다렸다', '오 {p} 들어온다', '{p} 투입이다', '{p} 보여 줘라', '{p} 파이팅!!', '이제 {p} 차례다', '{p} 몸 풀더니 나오네', '{p} 한 건 해 줘', '{p} 들어가니 든든하다', '{p} 오늘 뭔가 할 것 같다', '교체는 {p}네', '{p} 뛰는 거 보고 싶었다', '{p} 나왔다 박수', '{p} 신나게 뛰어라'];
  function subName(n) { var mn = (C.snap || {}).min || 0; if (C.subN && C.subN.m === mn && C.subN.n >= 2 || C.rep || C.so) return; var w = pickChatter(chance(0.5) ? 'jjin' : 'crowd'); if (!w) return; C.subN = { m: mn, n: C.subN && C.subN.m === mn ? C.subN.n + 1 : 1 };
    C.q.push({ at: Date.now() + rint(1200, 2600), who: w, tpl: pickFresh(SUB_NAME, C.recent), x: { p: n }, sit: 'sub', st: 1 }); C.q.sort(function (a, b) { return a.at - b.at; }); }
  // sub-seen-v2 (PC 12-28, a match with subs and not one word about them): in a live match FM often gives no 'came on' minute. A name that was not in
  // the first full list has come on; a starter with an old minute has not (the same rule as SubWatch.cs).
  function onSet(s) {
    var o = {}, L = s.men.filter(function (p) { return p && p.name; }); if (C && (!C.xi0 || C.xi0.id !== C.id) && L.length >= 11) { C.xi0 = { id: C.id, n: {} }; L.forEach(function (p) { C.xi0.n[p.name] = 1; }); }
    var X = C && C.xi0 && C.xi0.id === C.id ? C.xi0.n : null; L.forEach(function (p) { if (X ? !X[p.name] : p.on != null && p.on > 0) o[p.name] = 1; }); return o;
  }
  function predict(d, s) { var a = rint(1, 3), b = rint(0, 2); if (b >= a && chance(0.6)) b = a - 1; return [a, Math.max(0, b)]; }
  // a manager's poll, and the chat votes
  function poll(delay) {
    if (C.so || C.over) return;
    var pm0 = (C.snap || {}).min || 0; if (C.pollM != null && pm0 - C.pollM < 15) return; C.pollM = pm0;   // fc-polish-v1: one poll at a time
    var s = C.snap || {}, R = (s.men || []).filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; });
    var w = C.roster.filter(function (r) { return r.staff === 'mgr'; })[0], P0 = STAFF.mgr.poll.filter(function (t) { return (R.length >= 2 || t.indexOf('MOM') < 0) && !(t.indexOf('최종 스코어') >= 0 && Math.abs((s.us || 0) - (s.ts || 0)) >= 3) && !(t.indexOf('후반 첫 골') >= 0 && pm0 > 47); }); if (!P0.length) return;
    if (w) C.q.push({ at: Date.now() + delay, who: w, tpl: rnd(P0), x: { p: R[0] ? last(R[0].name) : '', a: R[1] ? last(R[1].name) : '' }, staff: 1 });
    for (var i = 0; i < rint(4, 7); i++) { var w = someone(); if (w) C.q.push({ at: Date.now() + delay + 1500 + i * rint(400, 1100), who: w, tpl: rnd(['1', '2', '1번', '2번 ㄱ', '1111', '2222', '무조건 1', '2 ㅋㅋ']), x: {} }); }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // cup-result-v1: the shootout winner, from FM's own score text ("1-1 (4-3)") — +1 we won it, -1 we lost it, 0 none
  function psoOf(m, mh) { try { var sc = String(m.mscore || ''), x = sc.match(/\(\s*(\d+)\s*[-:]\s*(\d+)\s*\)/) || sc.match(/(\d+)\s*[-:]\s*(\d+)\s*(?:p|pen|pens|pso|PK|승부)/i); if (!x) return 0;
    var h = +x[1], a = +x[2]; if (h === a) return 0; return (h > a) === !!mh ? 1 : -1; } catch (e) { return 0; } }
  // heffem-d2 (12-07, MOTTA 단톡방 비교 D2 · Fable 검수): at full time only, up to two of our players post one line each —
  // the top-rated player and a different scorer — built from FM's own numbers (goals, assists, rating); the rest is a plain
  // thank-you, no invented story. Uses the chat queue (no new timer) and whatever the chat settings already do.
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
  function celMan(p) { return p && { name: p.name, goals: p.goals }; }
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
    if (B && Y.cup) try { var dC = Y.state.data || {}, mC = (dC.liveMatch || {}).match, iC = mC && mC.home && !B.cup ? bfFixture(dC, mC, s) : null; if (mC && mC.home) B.lastM = { date: mC.date, home: mC.home, away: mC.away, hs: mC.hs, as: mC.as, comp: mC.comp, stage: mC.stage, period: mC.period, done: mC.done, mineHome: s.mh, homeWon: mC.homeWon, awayWon: mC.awayWon, mscore: mC.mscore, potm: mC.potm, leg2: mC.leg2, hInc: mC.hInc, aInc: mC.aInc, hMen: (mC.hMen || []).map(celMan), aMen: (mC.aMen || []).map(celMan) }; if (iC && iC.cup) { Object.assign(B, iC); B.stake = null; B.gap = bfGap(B, dC, mC, s); } } catch (eF) { Y.diag('fanchat-cup', eF); }   // cup-day-v1
    var dedicated = B && (B.stake || (B.cup && (C.so || B.gap)));
    if (k === base && !dedicated) {
      try { if (Y.fcRegs && FC && regsOn()) { Y.fcRegs.settle(C, FC.fans); fcSave(true); } } catch (eR) { }   // regs-v1
      try { if (Y.fcSys && FC && sysOn() && !C.so) { var sm = Y.fcSys.end(C, FC, k, sysApi()); fcSave(true); if (sm) sys('chatsum', sm, { raw: 1 }, 17000); } } catch (eS) { }
      try { if (Y.fcPlay && FC && playOn() && !C.so) Y.fcPlay.end(C, FC, k, playApi()); } catch (eP) { }
      if (!C.so) menEnd(k);
      try { if (Y.fcReal && FC && LEAD && !C.rep && realOn() && !C.so) Y.fcReal.end(C, FC, k, playApi()); } catch (eR) { Y.diag('fanchat', eR); }   // chat-real-v1   // chat-play-v1: the pledge is settled and kept for the next match   // sys-v1 ⑥
      sys('mod', rnd(MODL[k]), {}, 0); burst(k, x, rint(BURST[k][0], BURST[k][1]), 16000);
      if (castOn() && !C.so && !C.msgs.some(function (q) { return q.px && q.px.c === 'poll' && /MOM/.test(q.px.q || ''); })) { var mv = castMom();   /* not when the 감독 투표 already asked for the MOM */ if (mv) { sys('momv', mv.html, { raw: 1 }, 9000); var m1 = pickChatter('jjin'), m2 = pickChatter('crowd'); if (m1) C.q.push({ at: Date.now() + 11500, who: m1, tpl: rnd([mv.first + ' 1등 인정', '오늘은 ' + mv.first + '지 당연히', mv.first + ' 뽑았다 나도']), x: {}, sit: k, st: 1 }); if (m2 && mv.close) C.q.push({ at: Date.now() + 13500, who: m2, tpl: rnd([mv.second + ' 뽑은 사람 손', '나는 ' + mv.second + ' 뽑았는데', mv.second + '도 MOM급이었다']), x: {}, sit: k, st: 1 }); } }   // cast-v1b ⑥
      if (k === 'ftW') ttlSay(7000); donate(k, x, 5000, k === 'ftW' && chance(0.4)); if (k === 'ftW') donate(k, x, 4500);
      staffSay('bj', k, {}, 2000);
      var room = C;
      setTimeout(function () { try { if (room === C && Date.now() - C.overAt < 16000) momStart(C.snap || s); } catch (e) { } }, 9000);
      try { plSay(s, k); } catch (e) { }
    } else if (k !== base) burst(k, x, rint(7, 10), 11000);
    else sys('mod', rnd(MODL[base]), {}, 0);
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
    linesSave(); setTimeout(function () { if (C === room) linesSave(); }, 45000);   // the second time with what was said after the whistle
  }
  // Last gate before pump's priority goal path. Timers from an earlier phase may still enqueue work.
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
    try { celTick(now); } catch (eC) { Y.diag('fanchat-cup', eC); }   // cup-day-v1
    if (age >= 60000 && !celOn(now)) { C.q = []; return; }
    if (!C.ftKind && !C.waitPk) return;
    if (C.waitPk || /^ft(Pk|Et)/.test(C.ftKind) || age >= 39000) {
      C.q = C.q.filter(function (j) { return j.men || j.book && (j.x.kick || j.x.finalBF || j.sit === C.ftKind || j.sit === 'post'); });
    }
    if (post && post.left && now >= post.at && !C.q.length && !celOn(now)) {
      burst('post', {}, 1, 0); post.left--; post.at = now + rint(6100, 8800);
      stSave(true);
    }
  }
  function fcPin(k) { if (!k || k === FC_KEY || !walletReady(k)) return; try { fcSave(true); } catch (e) { } FC_SHARED = shopShared(); FC_KEY = k; FC = Y.loadJson(k, null) || {}; FC.fans = FC.fans || {}; if (shopShared()) { var G = shopAllLoad(); if (G) FC.shop = G; } }
  // pr122-c: kicked off live, then 즉결 (instant result) before 85': FM's own result settles it at the 즉결 rate (30%).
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
        if (C.spW && C.t2FinishU != null) { C.snap.us = C.t2FinishU; C.snap.ts = C.t2FinishT; }
        C.spW = 0;
        // FM can drop live in the very same read as the final kick.
        if (m && [m.date, m.home, m.away].join('|') === C.id && t2Score(m.hs) && t2Score(m.as)) {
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
  // jacob ("채팅이 리셋하는 경우들이 있다"): Yagobi reloads its page now and then (F5, an update). The match's chat is
  // kept in the browser and picked up again, so the same people carry on instead of a fresh room "joining at 70'".
  var ST_KEY = 'yagobi.fcstate', ST_AT = 0;
  function stSave(force) {
    if (!C || !C.prev || (TIMER && !LEAD)) return; var now = Date.now(); if (!force && now - ST_AT < 2500) return; ST_AT = now;
    var R = C.roster.map(function (w) { return { per: w.per, nick: w.nick, sub: w.sub || 0, w: w.w || 1, staff: w.staff || undefined, mutedTill: w.mutedTill || undefined, ip: w.ip || undefined, cc: w.cc || undefined }; }), ix = {};
    C.roster.forEach(function (w, i) { ix[w.nick + '|' + (w.staff || '')] = i; });
    try { Y.saveJson(ST_KEY, { id: C.id, at: now, roster: R, msgs: C.msgs.slice(-60).map(function (x) { var o = { html: x.html, at: x.at, t: x.t, id: x.id }; if (x.qa) o.qa = x.qa; if (x.rid) o.rid = x.rid; if (x.sys) o.sys = x.sys; if (x.dq) { o.dq = x.dq; if (x.am) { o.am = x.am; o.yt = x.yt; } if (x.rg) o.rg = x.rg; } if (x.blk) o.blk = x.blk; if (x.sub) o.sub = x.sub; if (x.px) o.px = x.px; if (x.re) o.re = x.re; if (x.who) { var wi = C.roster.indexOf(x.who); o.w = wi >= 0 ? wi : ix[x.who.nick + '|' + (x.who.staff || '')]; } return o; }), ccNick: C.ccNick || '',
      tick: C.tick, tkOpen: C.tkOpen,
      so: C.so || 0, pso: C.pso || 0, pkQuiet: !!C.pkQuiet, ftKind: C.ftKind, waitPk: !!C.waitPk, overAt: C.overAt, post: C.post,
      dons: C.dons, hl: C.hl, fl: C.fl, banned: C.banned, total: C.total, prev: C.prev, seen: C.seen, mood: C.mood, hype: C.hype, viewers: C.viewers, vBase: C.vBase, pred: C.pred, predP: C.predP, mid: C.mid || 0, over: !!C.over, econ: C.econ, donSum: C.donSum || 0, settled: C.settled || 0, entered: C.entered || {}, evd: C.evd || undefined, pxd: C.pxd || undefined, dqN: C.dqN || 0, dqSum: C.dqSum || 0, dqC: C.dqC || 0, dqPg: C.dqPg || undefined, dqBig: C.dqBig || 0, dqAt: C.dqAt || 0, dpSaid: C.dpSaid || 0, ctx: { momOf: C.ctx.momOf } }); } catch (e) { }
  }
  function stLoad(id) { var R = Y.loadJson(ST_KEY, null); return R && R.id === id && Date.now() - (R.at || 0) < 30 * 60000 && R.roster && R.roster.length ? R : null; }
  function stApply(R) {
    var beforeAsk = C.prev && C.prev.coAsk;
    if (beforeAsk && !sameAsk(beforeAsk, R.prev && R.prev.coAsk)) unlinkAsk(beforeAsk);
    C.roster = R.roster; C.ccNick = R.ccNick || ''; C.msgs = (R.msgs || []).map(function (o) { var x = { html: o.html, at: o.at, t: o.t, id: o.id }; if (o.qa) x.qa = o.qa; if (o.rid) x.rid = o.rid; if (o.sys) x.sys = o.sys; if (o.dq) { x.dq = o.dq; if (o.am) { x.am = o.am; x.yt = o.yt; } if (o.rg) x.rg = o.rg; } if (o.blk) x.blk = o.blk; if (o.sub) x.sub = o.sub; if (o.px) x.px = o.px; if (o.re) x.re = o.re; if (o.w != null && R.roster[o.w]) x.who = R.roster[o.w]; return x; }).filter(function (x) { return x.sys || x.who; });
    ['so', 'pso', 'pkQuiet', 'ftKind', 'waitPk', 'overAt', 'post', 'dons', 'hl', 'fl', 'banned', 'total', 'prev', 'seen', 'mood', 'hype', 'viewers', 'vBase', 'pred', 'predP', 'mid', 'over', 'econ', 'donSum', 'settled', 'entered', 'evd', 'pxd', 'dqN', 'dqSum', 'dqC', 'dqPg', 'dqBig', 'dqAt', 'dpSaid'].forEach(function (k) { if (R[k] != null) C[k] = R[k]; });
    if (tickMode()) C.msgs = C.msgs.filter(tickKeepRow);
    tickReset(tickMode() && Array.isArray(R.tick) ? R.tick : [], R.tkOpen);
    if (C.prev && C.prev.bf) C.stake = C.prev.bf.stake || null;
    if (C.gpin && !goalLive(C.gpin.rid)) C.gpin = null;
    if (C.bigX && !goalLive(C.bigX.rid)) { C.bigX = null; C.bigSit = ''; C.bigTo = 0; }
    // A hand-off may restore a snapshot taken just before the call in app.js.
    var sync = C.varSync; C.varSync = null;
    if (sync && Date.now() - sync.at < 30000) {
      var goal = C.prev && C.prev.fanGoals && C.prev.fanGoals[sync.slot];
      if (sync.at >= R.at || (goal && !goal.cut && goal.meta && goal.meta.at <= sync.at)) cancelGoal(sync.m,sync.ours,sync.us,sync.ts);
    }
    if (C.prev) C.prev.ckAt = Date.now(); if (R.ctx && R.ctx.momOf) C.ctx.momOf = R.ctx.momOf; C.restored = 1;
  }

  // ── the clock that lets lines out one by one ──
  // jacob ("FM 틀어놓고 작은 화면으로 다른 거 하니까 없어진다"): a hidden or minimised Yagobi window has its timers slowed to
  // once a minute by the browser, and the chat on the game screen dried up. The beat comes from a worker, which is not slowed.
  function ensureTimer() {
    if (TIMER) return;
    var B = C && C.prev && C.prev.bf, beat = B && (B.cup || B.stake) ? 400 : 350;
    // Keep the worker's script URL alive through startup. Pair its lifetime with this worker,
    // including a failed constructor (the timer fallback has no use for a script URL).
    var url, wk;
    try {
      var src = 'setInterval(function(){postMessage(0)},' + beat + ')';
      url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
      wk = new Worker(url);
      wk.onmessage = function () { try { pump(); } catch (e) { pumpErr(e); } };
      TIMER = { w: wk, url: url };
    } catch (e) {
      try { if (wk) wk.terminate(); } catch (ignored) { }
      try { if (url) URL.revokeObjectURL(url); } catch (ignored) { }
      TIMER = { i: setInterval(function () { try { pump(); } catch (e2) { pumpErr(e2); } }, beat) };
    }
  }
  /* chat-diag-v1 (PC kc9: overlay got 30 lines, all > 4 min old, room lead alive): a room that throws every beat said nothing → log it once a minute, and the feed says how the room is */
  var PUMP_E = { at: 0, n: 0, msg: '' };
  function pumpErr(e) { PUMP_E.n++; PUMP_E.msg = String(e && e.message || e).slice(0, 160); var now = Date.now(); if (now - PUMP_E.at < 60000) return; PUMP_E.at = now; try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[fanchat] pump error x' + PUMP_E.n + ': ' + PUMP_E.msg + ' @ ' + String(e && e.stack || '').split('\n').slice(1, 4).join(' | ').replace(/https?:\/\/[^/]+\//g, '').slice(0, 400) }).catch(function () { }); } catch (e2) { } }
  function roomDbg() { try { var last = C.msgs.length ? C.msgs[C.msgs.length - 1].at : 0, now = Date.now(); return { over: !!C.over, q: C.q.length, due: C.q.filter(function (j) { return j.at <= now; }).length, last: last ? Math.round((now - last) / 1000) : -1, min: C.snap ? C.snap.min : null, ps: C.snap ? !!C.snap.paused : null, ph: phase(), fails: Y.state ? Y.state.fails : null, on: cfg().on, tm: !!TIMER, err: PUMP_E.n ? PUMP_E.n + ' ' + PUMP_E.msg : '', ni: C.nextIdle ? Math.round((C.nextIdle - now) / 1000) : null }; } catch (e) { return { e: String(e) }; } }
  function stopTimer() {
    if (!TIMER) return;
    try { if (TIMER.w) TIMER.w.terminate(); else clearInterval(TIMER.i); } catch (e) { }
    try { if (TIMER.url) URL.revokeObjectURL(TIMER.url); } catch (e) { }
    TIMER = null;
  }
  // jacob ("다른 거 누르면 없어진다"): while the game is in front, the Yagobi window can be held back by the system and the
  // chat over the game went quiet. Both windows can run the chat; one leads at a time and hands the room over through the
  // saved state: the main window leads while it keeps a steady beat, the game-screen panel takes over when it does not.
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
  var FROZEN = 0;   // tests: a main window held back by the system
  // coach-fan-v1 · Only the room leader can spend an idle slot. We keep the real
  // message ID and the one reaction flag in prev, already carried by stSave/stApply.
  function sameAsk(a, b) {
    return a && b && a.id === b.id && a.row === b.row && a.turn === b.turn && a.topic === b.topic && a.sec === b.sec;
  }
  function unlinkAsk(q) {
    // Main chat appends rows, so only remove the existing link; do not repaint the list.
    if (typeof document !== 'undefined' && document.querySelectorAll)
      document.querySelectorAll('[data-fc] .fc-ask[data-co-row]').forEach(function (el) {
        if (el.getAttribute('data-co-row') === String(q.row)) el.remove();
      });
  }
  function dropCoach(q) {
    if (!C || !C.prev || !sameAsk(C.prev.coAsk, q)) return;
    C.prev.coAsk = null; unlinkAsk(q);
    if (LEAD && !C.syncAt && leadNow()) { FEED_AT = 0; feed(); stSave(true); }
  }
  function currentAsk() {
    var saved = C.prev.coAsk, q = Y.coQuestion && Y.coQuestion();
    if (sameAsk(saved, q)) return q;
    dropCoach(saved); return null;
  }
  function askCoach(offer) {
    var c = cfg(), now = Date.now();
    if (!offer || !C || C.id !== offer.id || !C.prev || !C.snap || !c.on || !c.ov ||
        (Y.ovAllows && !Y.ovAllows('chat')) || phase() !== 'live' || C.snap.done) return false;
    if (!LEAD || C.syncAt || !leadNow()) return 'peer';
    if (!Y.chatLive || !Y.chatLive.question || !Y.coQuestion || FROZEN || (Y.state && Y.state.fails) ||
        C.snap.paused || now < C.bigTo || (C.prev.bf && C.prev.bf.hot) || C.q.length >= 3 ||
        (C.prev.coAsk && currentAsk())) return false;
    var last = C.msgs.slice(-3), fans = C.roster.filter(function (w) {
      return !w.staff && /^(stat|tac|jjin|crowd|fmer|old)$/.test(w.per) && w.nick && w.nick.length <= 9 &&
        !(w.mutedTill > now || w.busy > now - 25000) && !last.some(function (m) { return m.who === w; });
    });
    if (!fans.length) return false;
    var who = rnd(fans), text = Y.chatLive.question(offer.topic, pickFresh);
    if (!text) return false;
    var q = Object.assign({}, offer, { question: text, nick: who.nick });
    emit({ at: now, who: who, tpl: text, x: {}, sit: 'idle', echo: 1, qa: 1, ask: q });
    if (!q.row) return false;
    // Bring the next ordinary line forward, then leave its original place empty.
    scheduleIdle(Math.max(now, C.nextIdle || 0), c, C.snap, false, Y.state && Y.state.lightGuard);
    stSave(true); paint();
    return C.prev.coAsk === q ? Object.assign({}, q) : false;
  }
  function reactCoach(c) {
    var saved = C.prev && C.prev.coAsk;
    if (!saved || saved.reacted || !c.on || !c.ov || !Y.chatLive || C.snap.paused || !LEAD || C.syncAt ||
        C.snap.done || phase() !== 'live' || Date.now() < C.bigTo ||
        (Y.ovAllows && !Y.ovAllows('chat')) || !leadNow()) return false;
    var q = currentAsk();
    if (!q || !q.seq) return false;
    var line = Y.chatLive.talk(C, q, pickFresh);
    if (!line) return false;
    var before = C.mid;
    emit(line);   // No queued reaction to outlive a goal, a reversal or a hand-off.
    if (before === C.mid) return false;
    saved.reacted = true; stSave(true); return true;
  }
  // ball-chat-v1 (jacob 12-26 "5,9 그리고 더 찾아바"): short shouts that follow the ball. The plugin says where it is (GET /api/cast/ball); each shout takes the place of the next
  // small talk, so the room is as busy as before. Every line is said once a match at most, so the books also set the limit.
  var FB_BALL = {
    nearU: ['간다 간다', '오 올라간다', '여기서 한 방!', '때려!!', '박스 근처다', '지금이야', '슛 각 나온다', '올려올려', '한 명만 더 제쳐', '들어가라 제발', '골 냄새 난다', '침착하게 하나만', '반대쪽 비었어!', '안으로 넣어줘', '두근두근', '이거 느낌 온다', '크로스 올려!', '숨 참는 중', '여기서 만들자', '앞에 봐 앞에!'],
    nearT: ['어 위험해', '막아!!', '걷어내 걷어내', '붙어 붙어', '뒤 조심해', '아 불안하다', '슛 주지 마', '몸으로 막아', '집중 집중!', '여기 뚫리면 안 돼', '각 좁혀!', '파울만 하지 마', '키퍼 준비해', '내려와 빨리', '사람 놓치지 마', '아 심장아', '한 발 더 붙자', '일단 멀리 차!', '눈 감고 싶다', '박스 안 조심'],
    offU: ['아아아 아깝다', '아 이게 안 들어가', '와 거의 골', '머리 감싸쥠', '아 조금만 더', '방금 일어났잖아', '골인 줄 알았네', '아 탄식 나온다', '슛은 좋았다', '계속 때리자', '한 번 더!!', '아 진짜 아까워', '들어간 줄…', '다음 건 들어간다', '으아아아'],
    offT: ['휴…', '살았다', '십년감수', '와 심장 떨어질 뻔', '한숨 돌리자', '아 식은땀', '방금 진짜 위험했다', '휴 안 들어갔다', '정신 차리자 얘들아', '저거 들어갔으면…', '후 다행이다', '이제 걷어내자', '다리 풀렸다', '골인 줄 알고 눈 감음', '아 놀래라'],
    penU: ['PK다 PK!!', '제발 넣어줘', '구석으로 가자', '다들 숨 참아', '키커 믿는다', '손 모으는 중'],
    penT: ['아 PK 주네', '키퍼 믿는다', '막아줘 제발', '못 보겠다', '읽어라 읽어', '이거 막으면 영웅']
  };
  var BL = { n: -1, at: 0, busy: 0, miss: 0 };
  function ballTick(now, c, reduced) {
    if (c.ball === false || /^(global|tac)$/.test(c.concept) || reduced || C.over || C.so || C.spW || C.rep || now < BL.at || BL.busy || !C.snap || C.snap.paused || C.snap.done || phase() === 'pk') return;
    BL.at = now + (BL.miss > 3 ? 60000 : 700); BL.busy = 1;   // an older plugin has no such answer: hardly ask it
    var room = C;
    fetch('/api/cast/ball', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (b) {
      BL.busy = 0; if (!b || typeof b.n !== 'number') { BL.miss++; return; } BL.miss = 0;
      if (b.n === BL.n) return; var first = BL.n < 0; BL.n = b.n;
      if (first || C !== room || !(b.age < 2500) || !leadOk()) return;
      ballShout(b.k, Date.now());
    }).catch(function () { BL.busy = 0; BL.miss++; });
  }
  function ballShout(kind, now) {
    var book = FB_BALL[kind]; if (!book || C.over || now < (C.bigTo || 0) || C.q.some(function (j) { return j.at < now + 2500 && (j.sys || j.don || /^(goal|conc|red|big|late)/.test(j.sit || '')); })) return;
    var said = 0, most = /^(off|pen)/.test(kind) ? 2 : 1;
    ['crowd', 'live', 'jjin', 'youth', 'crowd'].some(function (per) {
      var who = said < most && pickChatter(per), free = who && book.filter(function (l) { return !C.seen['t2.' + umH(t2Key(l))]; });
      if (!free || !free.length) return said >= most;
      who.busy = now;
      C.q.push({ at: now + said * 650, who: who, tpl: pickFresh(free, C.recent), x: {}, sit: kind, ball: 1, echo: 1, keep: 1, gm: C.snap.min }); said++;
      scheduleIdle(Math.max(now, C.nextIdle || 0), cfg(), C.snap, false, false);   // the small talk that would have come is left out
      return said >= most;
    });
    if (!said) return;
    C.q.sort(function (a, b) { return a.at - b.at; }); PACE.ball = (PACE.ball || 0) + said; pump();
  }
  function scheduleIdle(now, c, s, hot, reduced) {
    var base = c.speed === 'slow' ? [5500, 9500] : c.speed === 'fast' ? [900, 2000] : [2200, 4600];
    var gapMs = rint(base[0],base[1]) * paceMul(s) / crowdF() * Math.max(0.5,syncF());
    if (reduced) gapMs *= 2;
    var level = hot && C.prev.bf.level;
    C.nextIdle = now + (hot ? Math.max(800, gapMs / (level === 3 ? 1.95 : level === 2 ? 1.6 : 1)) : gapMs);
  }
  // fc-pace-v1: one '[fanchat] pace' line a minute so a PC log shows why the room went quiet
  var PACE = { at: Date.now(), e: 0, idle: 0, st: 0, nl: 0, fail: 0, off: 0, spw: 0, qf: 0, big: 0 };
  function pacePing(now) { if (now - PACE.at < 60000) return; var P = PACE, sf = 1; try { sf = syncF(); } catch (e) { } var line = '[fanchat] pace ' + (IS_OV ? 'ov' : 'main') + ' lines=' + P.e + ' idle=' + P.idle + ' stale=' + P.st + ' notLead=' + P.nl + ' fail=' + P.fail + ' off=' + P.off + ' spW=' + P.spw + ' qFull=' + P.qf + ' big=' + P.big + ' q=' + (C && C.q ? C.q.length : 0) + ' sync=' + (Math.round(sf * 100) / 100) + ' min=' + (C && C.snap ? C.snap.min : '-') + (Y.state && Y.state.lightGuard ? ' reduced' : ''); PACE = { at: now, e: 0, idle: 0, st: 0, nl: 0, fail: 0, off: 0, spw: 0, qf: 0, big: 0 }; if (!P.e && !P.idle && !P.nl && !P.st) return; try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: line }).catch(function () { }); } catch (e) { } }
  function pump() {
    if (!C || FROZEN) return;
    var now = Date.now(), c = cfg(), out = 0;
    if (!C.over) pacePing(now);
    if (!leadOk()) { PACE.nl++; if (!IS_OV && now - (C.flAt || 0) > 2000) { C.flAt = now; var R0 = stLoad(C.id); if (R0 && (R0.mid !== C.mid || (R0.prev && R0.prev.varRev) !== (C.prev && C.prev.varRev)) && !(R0.over && !C.over)) { stApply(R0); paint(); }   /* pr122-f: never an earlier play's finished room */ } return; }
    if (C.syncAt) { if (now < C.syncAt) return; C.syncAt = 0; var R1 = stLoad(C.id); if (R1 && !(R1.over && !C.over)) { stApply(R1); C.q = []; }   /* pr122-f */ try { if (Y.state && Y.state.data) fcLoad(Y.state.data); } catch (e) { } C.nextIdle = now + 800; paint(); }
    if (!c.on) { PACE.off++; C.q = []; return; }
    if (C.peek && C.peek.on && now >= C.peek.end && Y.fcPeek) { try { Y.fcPeek.step(C, peekApi(), now); FEED_AT = 0; feed(); paint(); } catch (ePk) { } }   // peek-end-v1 (jacob 12-26 '한번씩 이렇게나와'): a look into the other room ends on time also while FM does not answer; the hold below returned before the step, so the other room stayed on screen until FM answered again
    if (!C.over && Y.state && Y.state.fails >= 1) { PACE.fail++; if (Y.state.fails >= 3) C.lost = 1; return; }   // pr122-d: hold from the first failed poll   // edge-v1: FM stopped answering (crash, quit, sleep): the room holds still, no lines or gifts
    if (C.peek && Y.fcPeek && Y.fcPeek.step(C, peekApi(), now)) { stSave(); return; }   // chat-peek-v1: our room waits while the other one shows
    phaseQueue(now);
    var B = C.prev && C.prev.bf, hot = B && B.hot && !C.over && !C.so;
    var mx = syncF() < 1 ? 6 : 4;
    var reduced = !C.over && Y.state && Y.state.lightGuard;
    if (reduced) mx = 2;
    ballTick(now, c, reduced);
    if (B && !C.over && !C.so && C.q.some(function (j) { return j.x && j.x.priority; })) {
      C.q.sort(function (a,b) {
        function order(j) { return j.at > now ? 4 : j.sys ? 0 : j.x && j.x.priority ? 1 : j.book ? 2 : 3; }
        return order(a) - order(b) || a.at - b.at;
      });
    }
    goalFirst(now);
    // qa522r-v1: ⚽/😣 cards never wait behind a backlog; a stale backlog is trimmed to the newest lines
    for (var qi = 0; qi < C.q.length; qi++) { var qj = C.q[qi]; if (qj.at <= now && (qj.sys === 'goal' || qj.sys === 'conc')) { C.q.splice(qi, 1); qi--; emit(qj); if (qj.sys === 'goal' && /ysk-(flow|sbst|ntag|ln)-/.test(document.body.className)) { try { var sbG = document.getElementById('sbSlim'); if (sbG) { sbG.classList.add('ysk-goalnow'); setTimeout(function () { sbG.classList.remove('ysk-goalnow'); }, 6000);   /* shop9-v1: 점수판 · N호 태그 moments too */
      if (/ysk-ntag-/.test(document.body.className)) setTimeout(function () { try { [].slice.call(sbG.querySelectorAll('.sbh-sl em'), -1).forEach(function (em) { var n = +((/(\d+)\s*호/.exec(em.textContent) || [])[1] || 0); if (n && (n % 10 === 0 || n === 25 || n === 15)) em.classList.add('ys-ms'); }); } catch (e) { } }, 1500); } } catch (e) { } } }   /* flow-v6: a goal lets the flow line move for 6 s */ }
    var due = 0; for (var qk = 0; qk < C.q.length && C.q[qk].at <= now; qk++) due++; if (due > 14) { var cut = due - 14; C.q = C.q.filter(function (j, i) { if (i < due && cut > 0 && !j.book && !j.sys && !j.don && !j.subMsg && !j.staff && !j.ev && !j.keep) { cut--; return false; } return true; }); }
    while (C.q.length && C.q[0].at <= now && out < mx) {
      if (C.q[0].book && !(C.q[0].sit === 'conc' ? Y.fcLines : Y.fcPhase) && now - C.q[0].at < 4000) break;
      if (hot && !C.q[0].sys && now < (B.nextFan || 0)) break;
      var jq = C.q.shift(); if (jq.gm != null && C.snap && !C.over && (C.snap.min || 0) - jq.gm >= 3 && ((C.snap.min || 0) - jq.gm >= 8 || now - jq.at > 6000) && !/^(ft|half)/.test(jq.sit || '')) { PACE.st++; continue; } emit(jq); PACE.e++; if (hot && !jq.sys) B.nextFan = now + 800; out++; }   // chat-sync-v1: a reaction the match has left behind is dropped
    // quiet spells: someone always has something to say
    var dueN = 0; for (var qd = 0; qd < C.q.length; qd++) if (C.q[qd].at <= now) dueN++;   // fc-pace-v1: lines queued for later (phase/book) don't block small talk
    if (!C.over && now >= C.nextIdle && C.snap) { if (C.spW) PACE.spw++; else if (dueN >= 3) PACE.qf++; }
    if (!C.over && !C.spW && now >= C.nextIdle && dueN < 3 && C.snap) { PACE.idle++; if (now < (C.bigTo || 0)) PACE.big++;
      var s = C.snap, sit = s.min < 12 && s.us === 0 && s.ts === 0 ? 'idle0' : RW(s) > 0 ? 'idleW' : RW(s) < 0 ? 'idleL' : 'idleD';
      if (phase() === 'pk') pkIdle(now);
      else if (phase() === 'et') burst('et', {}, 1, 0);
      else if (hot) bfIdle(B,s,now);
      else if (now < (C.bigTo || 0) && C.bigSit) burst(C.bigSit, C.bigX || {}, 1, 0, true);   // big-quiet-v1: no small talk, jokes, donations or polls right after a goal / red card / woodwork
      else if (now - (C.staffAt || 0) > rint(40000, 80000)) { C.staffAt = now; var r0 = Math.random(), lastW = C.msgs.slice(-4).filter(function (m) { return m.who && !m.who.staff; }).pop();
        if (r0 < 0.4) staffSay('bj', chance(0.4) ? 'joke' : chance(0.45) ? 'promo' : 'idle', {}, 0); else if (r0 < 0.65 && lastW) staffSay('bj', 'read', { n: lastW.who.nick }, 600); else if (r0 < 0.85) { var nw = someone(); if (nw) staffSay('mgr', 'greet', { n: nw.nick }, 0); } else if (s.min > 10 && s.min < 80 && !C.seen.poll2) { C.seen.poll2 = 1; poll(0); } else staffSay('mgr', 'notice', {}, 0); }
      else if (chance(0.05) && cfg().don) donate('idle', {}, 0);
      else if (chance(0.04)) { var sw = pickChatter('jjin'); if (sw && !(C.subSaid || (C.subSaid = {}))[sw.nick]) { C.subSaid[sw.nick] = 1; C.q.push({ at: now, subMsg: sw.sub > 0 ? sw.sub : 1, who: sw, tpl: '', x: {} }); if (!(sw.sub > 0)) sw.sub = 1; } }   /* sub-same-v1 (PC 로마전 12-28: '101개월' badge next to '첫 구독'): the notice says the badge's own months, once a match */
      else if (shTitle() && chance(0.07)) { var tw = someone(); if (tw) C.q.push({ at: now, who: tw, tpl: rnd(SH_TL), x: {} }); }
      else if (C.prev && C.prev.coAsk && reactCoach(c)) { out++; }
      else if (Y.chatLive && chance(0.2) && (function () { try { var rp = Y.chatLive.talk(C); if (rp) { chatReply(rp); return true; } } catch (e) { } return false; })()) { }   // chatlive-v1: @replies
      else burst(sit, {}, 1, 0);
      if (phase() !== 'pk') scheduleIdle(now, c, s, hot, reduced);   // chat-sync-v1
    }
    if (C.over && !celOn(now) && !(B && B.wait && now - (B.freshAt || 0) < 60000) && !C.q.length && now - (C.overAt || (C.overAt = now)) > (C.waitPk ? 180000 : 60000)) { stopTimer(); }
    // viewers wander, jump with the excitement
    var bo = shEq('boost'), bi = bo && bo !== 'base' ? shItem('boost', bo) : null, bm = bi ? bi[3] * (C.econ && C.econ.parts && C.econ.parts[1] && C.econ.parts[1][1] >= 1.3 ? 1.2 : 1) : 1;   // 📈 bought boost (more in a big match)
    var tgt = C.vBase * bm * (1 + C.hype * 0.8 + (C.mood - 50) / 400) * (C.bm ? 1 + 0.35 * Math.min(1, C.bm.heat || 0.5) : 1);   /* ch-scale-v1: big matches draw a crowd */ C.viewers += (tgt - C.viewers) * 0.08 + (Math.random() - 0.5) * C.vBase * 0.01;
    try { var aS = achSt(); if (aS && C.viewers > (aS.view || 0)) aS.view = Math.round(C.viewers); if (now - (C.achAt || 0) > 5000) { C.achAt = now; achCheck(); if (!C.so && !C.over) { mgrTick(); memSay(); } } } catch (e) { }
    var al = alertNow(), alk = al ? al.at : 0; if (alk !== C.alShown) { C.alShown = alk; out = 1; feed(); }
    if (out) { paint(); stSave(); } else if (Math.random() < 0.1) paintHead();
  }
  function emit(j) {
    var rid = reactionId(j);
    if (!rid) return emitLine(j);
    if (j.sys === 'goal' || j.sys === 'conc') { var gr = goalRecord(rid); if (gr) gr.row = 1; }   // goal-first-v1
    return goalJobs(rid,function () { return emitLine(j); });
  }
  // talk2: the real words, after token expansion. Keep the room's seen map on hand-off.
  // Namespace the existing career hashes so pickFresh's reservations don't spend an actual line.
  function t2Key(h) {
    var t = String(h || '').replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|#39);/g,'').toLowerCase();
    if (/슈팅|점유율|기대\s*득점|xg/.test(t)) t=t.replace(/\d+(?:[.,]\d+)?/g,'');
    t = t.replace(/[\s\p{P}\p{S}\uFE0F]/gu,'');
    return 't2/' + (t.replace(/^(?:ㄹㅇ|ㅇㅇ)[ㅋㅎ]*/,'').replace(/[ㅋㅎㅠㅜㄷ]+$/,'') || t);
  }
  function t2Free(k) {
    return k.length > 3 && !C.seen['t2.' + umH(k)] && umAge(k) > 2;
  }
  function t2Record(k) { C.seen['t2.' + umH(k)] = 1; umMark(k); }
  function t2Num(n) { return (typeof n === 'number' || typeof n === 'string' && n.trim() !== '') && isFinite(+n) && +n >= 0; }
  function t2Score(n) { return t2Num(n) && Number.isInteger(+n); }
  function t2Ready(t, x, s) {
    if (!t || !s || (x.t3Rival && /더비/.test(t)) || /무관중|만원 관중|관중석이 꽉|눈이 내리|비가 내리|폭우|빗속|오늘 지면 끝|이기면 끝|무조건 승격|강등 확정|은퇴해|바보|못하네|방출|팀 해체|노답|경질|은퇴 추천|심판 매수|팔아라|벤치 보내|왜 저럼|나가라|할머니가|감독 나가|전술 바꿔|빼주세요|역할 바꿔/.test(t)) return false;
    if (t.indexOf('{') < 0) return true;
    if (/\{(?:p|g|a)[|}]/.test(t) && x.gk === 'us' && x.gn && x.gn !== s.us) return false;
    return !(/\{(?:s|S|s1|us1)[|}]/.test(t) && !s.scoreOK ||
      /\{m[|}]/.test(t) && !s.min && !x.m ||
      /\{sh[|}]/.test(t) && !s.shOK || /\{osh[|}]/.test(t) && !s.oshOK ||
      /\{xg[|}]/.test(t) && !t2Num(s.xg) || /\{oxg[|}]/.test(t) && !t2Num(s.oxg) ||
      /\{poss[|}]/.test(t) && !(t2Num(s.poss) && s.poss <= 100) ||
      /\{pos[|}]/.test(t) && !(x.bf ? x.pos : s.livePos) ||
      /\{g[|}]/.test(t) && !(x.g || s.g && s.scorerOK) ||
      /\{a[|}]/.test(t) && !(x.a || s.a && s.scorerOK) ||
      /\{gs[|}]/.test(t) && !(x.gs > 0 || s.gsOK) ||
      /\{p[|}]/.test(t) && !x.p && !(FC_NEG.test(t) ? s.pl : FC_POS.test(t) ? s.ph : s.p) ||
      /\{r[|}]/.test(t) && !(x.bf ? x.r : t2Num(x.r != null ? x.r : s.pr)) ||
      /\{f[|}]/.test(t) && !s.f || /\{form[|}]/.test(t) && !s.form ||
      /\{n[|}]/.test(t) && !x.n || /\{(?:pa|pb|pp)[|}]/.test(t) && !C.pred ||
      /\{(?:y0|yy)[|}]/.test(t) || /\{mom[|}]/.test(t) && !C.ctx.momOf);
  }
  function t2Pick(j,who) {
    var s = C.snap, x = j.x;
    if (!s || !x || C.spW || s.so || !s.scoreOK && /^(idle|goal|conc|late|rank)/.test(j.sit)) return '';
    function allowed(t) {
      if (!t2Ready(t,x,s) || (!/^idle/.test(j.sit) && !x.p && /\{p[|}]/.test(t)) || (PL_TOK.test(t) && x.t2Names >= 2)) return false;
      if (j.sit === 'rank' && /\{n\}/.test(t) && (!t2Score(x.n) || !+x.n)) return false;
      var h = fill(t,x), n = h.replace(/<[^>]*>/g,'').length;
      return n <= 22 && n + String(who.nick || '').length * .85 <= 31 && t2Free(t2Key(h));
    }
    var a=Y.mods && Y.mods.talk3, next;
    if (a && a.fan) {
      try { next=a.fan(j.sit,who,C,x,allowed); } catch (e) { }
      if (next) { j.t3=1; return next; }
    }
    j.t3=0;
    return Y.talk2 ? Y.talk2.choose(j.sit,who,s,x,allowed) : '';
  }
  function emitLine(j) {
    if (C.prev && C.prev.bf && C.prev.bf.neutral && Y.cup && !j.sys && j.tpl && /원정|홈|안방|\{(HA|RA|RH)\}/.test(j.tpl) && Y.cup.venueWord(fill(j.tpl, j.x || {}))) { if (!j.don && !j.subMsg) return; j.tpl = '오늘 무조건 이기자'; }   // cup-day-v1: a final is on neutral ground, nobody is at home or away
    if (C.spW && !j.don && !j.subMsg && (!j.sys || !j.x || !j.x.raw)) return;
    if (j.x && j.x.race87 && ((Y.raceOn && !Y.raceOn()) || (Y.ovAllows && (!Y.ovAllows('extra') || !Y.ovAllows('chat'))))) return;
    var msg;
    if (j.pga) { if (!C || !C.dqPg || C.dqPg.done || !cfg().don || !dqPgAdd(j.who, j.pga)) return; }   /* dqbd-v1: a fan joins the 골 공약 (counted when the line shows) */
    if (j.book) { msg = phaseLine(j); if (!msg || !msg.sys && msg.who && !msg.who.staff && !nowFits(msg.html.replace(/<[^>]*>/g, ''), msg.who.per === 'rival')) return; var key = t2Key(msg.html); if (!t2Free(key)) return; t2Record(key); }
    else if (j.sys) { msg = { sys: j.sys, html: j.x && j.x.raw ? j.tpl : fill(j.tpl, j.x) }; if (j.x && j.x.px) msg.px = j.x.px; }   // fcp-v1: a 6.0.9 row keeps its state   // raw = our own markup (coins, a button), nothing from outside
    else if (j.don && QUIET) { if (!dqOk(j)) { donWhy('dropped dqOk ' + (j.dsit || '')); if (j.chain || j.ev) return; j.don = 0; return emit(j); } donWhy('shown ' + (j.dsit || '')); return dqEmit(j); }
    else if (j.don || j.subMsg) {   // jacob: donations and subscriptions are not chat lines: a stream-style alert pops up instead
      var al = j.don ? { who: j.who, don: j.don, html: fill(j.tpl, j.x) } : { who: j.who, sub: j.subMsg, gift: j.gift || 0 };
      if (j.don && !j.demo) { var rm = donRoom(); if (rm < 1000) { j.don = 0; if (!j.subMsg) { j.tpl = j.tpl || 'ㅋㅋ'; return emit(j); } } else { j.don = Math.min(j.don, Math.floor(rm / 1000) * 1000); al.don = j.don; } }
      if (j.don) { var shp = shop(); if (shp) shp.earned += j.don; C.donSum = (C.donSum || 0) + j.don; try { FC.part = { id: C.id, don: C.donSum, at: Date.now() }; } catch (e) { } }   /* edge-v1 */ var fd = fanOf(j.who); if (fd && j.don) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; C.top = topDonor(); fcSave(true); } if (fd && j.subMsg) {
        var previous = fd.sub || 0;
        fd.sub = Math.max(previous, j.subMsg); fcSave(true);
      }
      if (j.don) { C.dons.unshift({ who: j.who.nick, amt: j.don, html: al.html, m: C.snap ? C.snap.min : 0 }); if (C.dons.length > 40) C.dons.pop(); }
      if (!j.don && tickMode()) { tickAdd(al, j); feed(); }
      else if (QUIET && !j.don && !j.gift && j.subMsg < 12) { var sm = { who: j.who, sub: j.subMsg, t: C.snap ? C.snap.min : 0, at: Date.now() }; sm.id = C.mid = (C.mid || 0) + 1; C.msgs.push(sm); trimMsgs(); C.total++; feed(); }   /* chat-don-v1 (jacob 12-16 '채팅창에나오게'): a sub is a chat row; only 12+ months or a gift keeps the top slot */
      else { al.at = Date.now(); C.alq = C.alq || []; C.alq.push(al); feed(); }
      try { if (j.don) { var yt0 = yTier(j.don); achAdd('gift', 1); if (yt0 >= 3) achAdd('gold', 1); if (yt0 === 5) { achAdd('leg', 1); if (!j.chain) cardAdd('leg', '👑', j.who.nick, wonT(j.don) + ' 레전더리 후원', al.html); } } else achAdd('sub', 1); } catch (e) { }
      if (j.don) { try { yReact(j); } catch (e) { } }
      if (j.don && (j.don >= 10000 || chance(0.55))) staffSay('bj', 'thank', { n: j.who.nick, amt: wonT(j.don) }, 1500 + C.alq.length * AL_MS); else if (j.gift && !tickMode()) staffSay('bj', 'gift', { n: j.who.nick }, 1500 + C.alq.length * AL_MS);
      return;
    }
    else {
      if (j.who.mutedTill && j.who.mutedTill > Date.now()) return;
      if (!j.staff && !j.ev) { var pm = C.msgs.slice(j.echo ? -2 : -3); for (var pi = 0; pi < pm.length; pi++) if (pm[pi].who === j.who) return; }   // never the same nick twice in a few lines
      var x = j.x || {}, s = C.snap;
      if (x.sc && /^(goal|rank)$/.test(j.sit) && (!s.scoreOK || x.sc !== s.us + '-' + s.ts)) return;
      if (j.sit === 'rank' && (!t2Score(x.n) || !+x.n || (s.livePos && s.livePos !== +x.n))) return;
      if (/^(sub|yelU|yelT|redU|redT)$/.test(j.sit) && !x.p && /\{p[|}]/.test(j.tpl)) return;
      if (/^idle[WLD0]$/.test(j.sit) && j.sit !== (s.us > s.ts ? 'idleW' : s.us < s.ts ? 'idleL' : !s.us && s.min < 12 ? 'idle0' : 'idleD')) return;
      if (j.who.per === 'rival' && !cfg().rival) return;
      if (j.sit === 'domU' && !(s.poss >= 62 && s.poss <= 100) || j.sit === 'domT' && !(s.poss != null && s.poss <= 38)) return;
      var alt = '';
      if (j.t2 && (j.who.per === 'rival' || /^(goal|sub|derby|rank|yel|red|big|late)/.test(j.sit) || chance(Y.mods && Y.mods.talk3 && /^(idle|kick|half2|dom)/.test(j.sit) ? .82 : .52))) alt = t2Pick(j,j.who);
      if (!alt && !t2Ready(j.tpl,x,s)) { if (!j.t2 || !(alt = t2Pick(j,j.who))) return redo(j); }
      if (alt) j.tpl = alt;
      if (!alt && aiStale(j.tpl, j)) return redo(j);   // ai-now-v1
      if (j.nw && !(j.tpl = Y.fcNow.say(C, j.tpl))) return;   // chat-now-v1: the numbers as they stand when it is said
      var body = fill(j.tpl,x), tx0 = body.replace(/<[^>]*>/g,'').trim(), base = t2Key(body);
      if (!j.ball && !t2Free(base) || (j.t2 && x.t2Names >= 2 && PL_TOK.test(j.tpl))) {
        if (!j.t2 || !(alt = t2Pick(j,j.who))) return redo(j);
        j.tpl = alt; body = fill(alt,x); tx0 = body; base = t2Key(body);
      }
      if (j.staff && !nowFits(tx0)) return;
      if (!j.staff) {
        var w = tx0.length + String(j.who.nick || '').length * 0.85;
        if (j.ev ? w + (j.re ? String(j.re).length * 0.7 + 2 : 0) > 40 : !j.mem && (j.st ? tx0.length > 26 || w > 36 : tx0.length > 22 || w > 31)) return redo(j);
        if (j.mem && tx0.length > 30) return;
        if (!j.ev && factBad(tx0,j)) return redo(j);
      }
      var rendered = j.qa || j.staff || j.mem || alt ? body : typed(body,j.who), finalKey = t2Key(rendered);
      if (base !== finalKey) { if (!t2Free(finalKey)) return; t2Record(finalKey); }
      t2Record(base);
      if (j.t2 && PL_TOK.test(j.tpl)) x.t2Names = (x.t2Names || 0) + 1;
      if (alt && C.prev && C.prev.bf && C.prev.bf.neutral && Y.cup && Y.cup.venueWord(tx0)) return;   // cup-day-v1
      j.who.busy = Date.now();
      if (!j.staff) shEntry(j.who);
      msg = { who: j.who, re: j.re || undefined, html: j.mem ? body + '<i class="fc-mem">기억</i>' : rendered + (!j.staff && !j.qa && !j.re && j.sit && castOn() && (j.who.per !== 'rival') ? castEm(j.sit) : '') };   /* cast-v1: a sticker word on some lines of a big moment */
      var EM = !j.qa && !j.staff && !j.re && j.who.per !== 'rival' && msg.html.indexOf('cc-em') < 0 ? emoFor(j.sit, tx0, j.who, msg.html) : []; if (EM.length) { var RE = C.emoR || (C.emoR = []), ef = EM.filter(function (e) { return RE.indexOf(e) < 0; }); if (ef.length) { var e1 = rnd(ef); RE.push(e1); if (RE.length > 4) RE.shift(); C.emoAt = C.total; msg.html += shEmoSay(e1); } }   // 🛍 the club emotes the manager bought
      // someone agrees: 2222, ㄹㅇ, ㅇㅈ
      if (chance(0.1) && !j.echo && !j.staff && !j.qa && !j.ev) { var e2 = pickChatter('crowd'); if (e2 && e2 !== j.who) C.q.push({ at: Date.now() + rint(700, 2200), who: e2, tpl: pickFresh(['그러게 말이야','나도 그렇게 봤어','이건 인정','내 말이 그 말','다들 같은 생각이네','그 마음 알지'],C.recent), x: {}, echo: 1 }); }
      // a troll may be muted by the manager a moment later, and the crowd enjoys it
      if (j.who.per === 'troll' && chance(0.22)) { var w = j.who, room = C; setTimeout(function () { if (C !== room) return; goalJobs(reactionId(j), function () { w.mutedTill = Date.now() + 30000; C.banned++; staffSay('mgr', 'ban', { n: w.nick }, 0); var f = pickChatter('jjin'); if (f && chance(0.7)) C.q.push({ at: Date.now() + 1200, who: f, tpl: rnd(['ㅋㅋㅋㅋ 분탕 컷', '매니저님 일 잘하신다', '잘 가라 ㅋㅋ', '속이 다 시원']), x: {} }); paint(); }); }, rint(1200, 2600)); }
      // the family stands up for their boy
      if (j.who.per === 'troll' && C.ctx.momOf && j.x && j.x.p === last(C.ctx.momOf)) { var mw = pickChatter('mom'); if (mw) C.q.push({ at: Date.now() + 2500, who: mw, tpl: rnd(L.mom.loR), x: j.x }); }
    }
    if (reactionId(j)) msg.rid = reactionId(j);
    if (j.sys === 'conc' && j.x && j.x.gn) { msg.against = j.x.gn; msg.sc = j.x.sc; msg.gm = j.x.m; }
    if (j.sys === 'goal' && j.x && j.x.gn) { msg.gn = j.x.gn; msg.sc = j.x.sc; msg.gm = j.x.m; }   // cast-v1b ④: the assist is read when the row is drawn
    var fo = msg.who && fanOf(msg.who);
    if (fo) { fo.xp += 1; fcSave(); }
    msg.t = C.snap ? C.snap.min : 0; msg.at = Date.now(); msg.id = C.mid = (C.mid || 0) + 1;
    if (j.qa) msg.qa = j.qa;
    if (j.ask) { msg.t = j.ask.min; j.ask.row = msg.id; C.prev.coAsk = j.ask; FEED_AT = 0; }
    C.msgs.push(msg); if (msg.who && !j.qa && !j.book && !j.staff && Y.chatLive) try { Y.chatLive.heard(msg, C); } catch (e) { }   /* chatlive-v1 */
    lineKeep(msg, j);
    if (msg.sys === 'goal' || msg.sys === 'conc') C.gpin = msg;   /* qa522r-v1 */
    if (!feed() && j.ask) C.prev.coAsk = null;   // Never link a line the overlay could not receive.
    C.total++; if (!j.staff) achAdd('chat', 1); trimMsgs();
    if (C.hl[0] && !C.hl[0].best && msg.who && msg.who.per === 'jjin' && msg.html) C.hl[0].best = msg.html;
  }

  // year-line-v1 (jacob 12-28 '올해의 한마디'): up to three chat lines of every match stay with the save, for the season recap (mod-seasonturn.js, mod-seasonstory.js).
  // Fans' own words at a goal, a red card or the final whistle; a goal that is taken back takes its lines with it. careerKey 'fanlines' = { list: [match], pick: { 'season|club': key } }
  var LINE_SIT = /^(goal|conc|late|redU|redT|cupWin|ft[WDL])$/, LINE_MAX = 200;
  function lineKeep(m, j) {
    try {
      if (C.rep || !m.who || m.who.staff || m.sys || j.qa || j.re || j.mem || j.echo || j.demo || /^(rival|mom|troll|bj|mgr)$/.test(m.who.per) || !LINE_SIT.test(j.sit || '')) return;
      var x = String(m.html || '').replace(/<i class="fc-mem">[^]*?<\/i>/g, '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(), L = C.fl || (C.fl = []);
      if (x.length < 7 || x.length > 30 || (x.match(/[가-힣]/g) || []).length < 5 || /(.)\1{4}/.test(x) || L.some(function (o) { return o.x === x; })) return;
      L.push({ n: m.who.nick, x: x, m: m.t || 0, sit: j.sit, rid: m.rid });
      if (L.length > 30) { var i = L.findIndex(function (o) { return o.m < 75 && !/^ft/.test(o.sit); }); L.splice(i < 0 ? 0 : i, 1); }
    } catch (e) { }
  }
  // the three of a match: said late, about what decided it, in a readable length; one per fan and no more than two of one moment
  function linePick(L, us, ts) {
    var way = us > ts ? /^(goal|late|cupWin|ftW)$/ : us < ts ? /^(conc|redU|ftL)$/ : /^(goal|conc|late|ftD)$/, out = [];
    L.map(function (o, i) { return { o: o, v: (way.test(o.sit) ? 40 : 0) + (/^(ft|cupWin)/.test(o.sit) ? 14 : Math.min(30, o.m / 3)) + (o.x.length > 9 && o.x.length < 22 ? 12 : 0) + i / 100 }; }).sort(function (a, b) { return b.v - a.v; })
      .forEach(function (q) { if (out.length < 3 && !out.some(function (p) { return p.n === q.o.n; }) && out.filter(function (p) { return p.sit === q.o.sit && Math.abs(p.m - q.o.m) < 4; }).length < 2) out.push(q.o); });
    return out;
  }
  function linesSave() {
    try {
      var d = Y.state && Y.state.data, s = C && C.snap, id = String(C && C.id || '').split('|'), lm = d && d.liveMatch && d.liveMatch.match;
      if (!d || !s || C.lost || !C.fl || !C.fl.length || C.rep || noPay() || (TIMER && !LEAD) || id.length < 3 || /친선/.test(lm && [lm.date, lm.home, lm.away].join('|') === C.id && lm.comp || '')) return;
      var P = linePick(C.fl, +s.us || 0, +s.ts || 0); if (!P.length) return;
      var k = Y.careerKey(d, 'fanlines'), F = Y.loadJson(k, null) || {}, day = id[0].slice(0, 10), o = s.mh ? id[2] : id[1]; F.list = (F.list || []).filter(function (g) { return g && !(g.d === day && g.o === o); });
      F.list.push({ d: day, o: o, h: s.mh ? 1 : 0, gf: +s.us || 0, ga: +s.ts || 0, sea: d.season || '', c: d.club || '', L: P.map(function (q) { return [q.n, q.x, q.m, q.sit]; }) });
      if (F.list.length > LINE_MAX) F.list = F.list.slice(-LINE_MAX); Y.saveJson(k, F);
    } catch (e) { Y.diag('fanchat-lines', e); }
  }

  // The panel over the game (another window) shows the newest lines: written here, read there.
  var FEED_AT = 0;
  var AL_MS = 7000;
  // 🪙 five steps by how big a gift is for this club (a small club's 100 Y feels like a big club's 400 Y)
  var YT = [[2000, 2500], [5000, 4000], [15000, 6000], [40000, 8000], [1e15, 11000]];
  function yTier(don) { var n = (don || 0) / econScale(); for (var i = 0; i < YT.length; i++) if (n <= YT[i][0]) return i + 1; return 5; }
  // 💬 the room answers the size of the gift: a few ㄳ for a coin, a storm (chants, ㄷㄷㄷ, others joining in) for a legend
  var YR = {
    t1: ['ㄳㄳ', '감사감사', 'ㄳ', '{n} ㄳ'],
    t2: ['{n}님 감사합니다', 'ㄳㄳ {n}', '오 {n}님', '감사해요 {n}님 ㅎㅎ', '{n} 센스 ㅋㅋ'],
    t3: ['{n}님 ㄷㄷ', '와 {n}', '{n} 형님 감사합니다!!', '오오오 {n}', 'ㄷㄷ 큰손', '{n}님 멋져요', '코인 비 내린다 ㅋㅋㅋ'],
    t4: ['{n}!! {n}!!', 'ㄷㄷㄷㄷ', '형님 돈 많다 ㅋㅋㅋㅋ', '{n} 회장님 ㄷㄷ', '와 이게 되네', '큰손 등장', '{n}님 사랑합니다', '골드 떴다 ㄷㄷ', '{n} 형 나도 좀 ㅋㅋ'],
    t5: ['{n}!!! {n}!!!', 'ㄷㄷㄷㄷㄷㄷㄷ', '역대급이다', '레전드 떴다', '형님 건물주세요??', '{n} {n} {n}', '이 채팅방 오늘 역사 쓴다', '와 손 떨려', '스크린샷 찍었다', '{n} 님 평생 따라갑니다', '이게 진짜 팬이지', '미쳤다 진짜 ㅋㅋㅋㅋㅋ']
  };
  function yReact(j) {
    var t = yTier(j.don), n = j.who.nick, cnt = [rint(0, 1), rint(1, 2), rint(2, 4), rint(4, 6), rint(7, 10)][t - 1], span = [3000, 4000, 6000, 8000, 10000][t - 1], pool = YR['t' + t];
    for (var k = 0; k < cnt; k++) { var w = pickChatter(chance(0.7) ? 'crowd' : 'jjin'); if (w && w !== j.who) C.q.push({ at: Date.now() + 600 + Math.round(span * k / Math.max(1, cnt)) + rint(0, 400), who: w, tpl: rnd(pool).replace(/\{n\}/g, esc(n)), x: {}, echo: 1 }); }
    if (t >= 4) { C.mood = Math.min(100, C.mood + (t === 5 ? 10 : 5)); C.hype = Math.min(1, C.hype + (t === 5 ? 0.5 : 0.3)); C.viewers *= t === 5 ? 1.15 : 1.06; }
    // others join in (not from a gift that was itself a follow-up)
    if (!j.chain && t >= 4) { var nj = t === 5 ? rint(1, 3) : chance(0.5) ? 1 : 0; for (var q = 0; q < nj; q++) { var fw = pickChatter('jjin'); if (fw && fw !== j.who) C.q.push({ at: Date.now() + 2500 + q * rint(1800, 3200), don: Math.max(1000, Math.round(rnd([1000, 2000, 3000, 5000]) * econScale() / 1000) * 1000), who: fw, tpl: rnd(['나도 보탭니다 ㅋㅋ', '{n}님 따라 갑니다', '분위기 탔다', '이 흐름 못 참지']).replace(/\{n\}/g, esc(n)), x: {}, chain: 1 }); } }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function alMs(a) { return a && a.ach ? 7000 : a && a.don ? YT[yTier(a.don) - 1][1] : AL_MS; }
  function alSound(a) { if (a && a.don && yTier(a.don) === 1) return; shSound(shEq('alert')); }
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
    return '<div class="fc-al sub"' + dl + '><i class="fc-tg">' + (a.gift ? '구독 선물' : a.sub >= 12 ? '장기 구독' : '구독') + '</i><div><b>' + esc(a.who.nick) + '</b><em>' + (a.gift ? '구독권 ' + a.gift + '개 선물!' : a.sub === 1 ? '구독 시작!' : a.sub + '개월째 구독!') + '</em><span>' + (a.gift ? '채팅창에 구독권을 뿌렸어요' : a.sub === 1 ? '새 구독자 환영해요' : '오래 함께해 줘서 고마워요') + '</span></div></div>';
  }
  function feed() {
    if (!C || !cfg().ov || !LEAD) return;   // only the window running the room writes it (a waiting window holds old lines)
    var now = Date.now(); if (now - FEED_AT < 600) { if (!feed.t) feed.t = setTimeout(function () { feed.t = null; feed(); }, 650); return; } FEED_AT = now;
    var ml = moodLabel(C.mood);
    var ask = C.prev && C.prev.coAsk || undefined;
    try { return Y.saveJson('yagobi.fcfeed', { id: C.id, at: now, ask: ask, dbg: roomDbg(), viewers: Math.round(C.viewers).toLocaleString('ko-KR'), mood: ml[0] + ' ' + ml[1], hot: C.hotTo || 0, cup: celOn(now) ? C.prev.bf.cel.to : undefined, al: (function () { var a = alertNow(); return a ? { html: alertHtml(a), until: a.shown + alMs(a) } : null; })(), px: tickHtml(true) + pxPinHtml(1), rows: peekFeedRows().map(function (x) { if (x.pkt) return { at: x.at, html: x.html }; var h = msgHtml(x, 1).replace(/ data-mctip="[^"]*"/g, ''); if (x.pk) h = h.replace('class="fc-m', 'class="fc-m ' + x.pk); return { at: x.at || now, ask: ask && ask.row === x.id ? ask : undefined, goal:goalMeta(x.rid), html: now - (x.at || 0) > 600 ? h.replace('class="fc-m', 'class="fc-m fcs') : h }; }) }) !== false; } catch (e) { return false; }
  }
  // keep the panel alive in quiet spells (it hides a feed older than 20 s)
  setInterval(function () { if (C && !C.over) feed(); }, 8000);
  // How people really type: a ㅋㅋ tail, a stretched end, an emoji, sometimes no space or a lone reaction.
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
  // ── drawing ──
  function nickHtml(w) {
    var col = 'hsl(' + hue(w.nick) + ' 72% 66%)';
    if (w.staff) return '<i class="fc-bd ' + w.staff + '">' + (w.staff === 'pl' ? '⚽ 선수' : w.staff === 'bj' ? 'BJ' : w.staff === 'me' ? (shTitle() ? shTitle().icon + ' ' + esc(shTitle().name) : '감독') : '매니저') + '</i><b class="fc-n st-' + w.staff + '">' + esc(w.nick) + '</b>';
    var tr = tierOf(w), f = FC && FC.fans[w.nick], lv = f ? lvOf(f) : 0;
    var badge = (tr ? '<i class="fc-tier ' + tr[2] + '">' + tr[0] + '</i>' : '') + (w.sub ? '<i class="fc-bd sb">' + (w.sub >= 36 ? '💎' : '⭐') + '</i>' : '') + (w.sub ? '<i class="fc-mo' + (w.sub >= 12 ? ' y1' : '') + (w.sub >= 24 ? ' y2' : w.sub >= 12 ? '' : w.sub >= 6 ? ' m6' : w.sub >= 3 ? ' m3' : ' m1') + '">' + (w.sub >= 24 ? '◆ ' : w.sub >= 12 ? '★ ' : '') + w.sub + '개월</i>' : '')   /* chat-b-v1: the month badge of the overlay chat (hidden elsewhere) */ + (lv >= 5 ? '<i class="fc-lv l' + (lv >= 40 ? 4 : lv >= 20 ? 3 : lv >= 10 ? 2 : 1) + '">' + lv + '</i>' : '');
    if (f && !tr && !w.sub && castOn()) {   // cast-v1b ②: one more badge for a fan without any (matches watched together · the favourite's shirt number · predictions that came true)
      var h3 = hue(w.nick) % 3, fn = 0; if (h3 === 1 && f.fav && C && C.snap) { var fm = (C.snap.men || []).filter(function (p) { return p && last(p.name) === f.fav; })[0]; fn = fm && fm._sq && +fm._sq.number || 0; }
      badge += (f.ch || 0) >= 2 ? '<i class="cc-bd h">적중 ' + f.ch + '</i>' : fn ? '<i class="cc-bd n">#' + fn + '</i>' : (f.n || 0) >= 8 && h3 !== 2 ? '<i class="cc-bd g">' + f.n + '경기</i>' : '';
    }
    var tip = f && (tr || w.sub || lv >= 5) && Y.scTip ? ' data-mctip="' + Y.scTip((tr ? tr[0] + ' ' : '') + w.nick, [tr ? tr[1] : null, 'Lv.' + lv, f.don ? '보낸 ' + CUR.name + ' ' + wonT(f.don) : null, w.sub ? '구독 ' + w.sub + '개월' : null, '함께한 경기 ' + f.n, f.since ? '처음 온 날 ' + f.since : null, f.fav ? '최애 ' + f.fav : null].filter(Boolean).join(' · ')) + '"' : '';
    return badge + '<b class="fc-n' + (tr ? ' t-' + tr[2] : '') + '" style="--nc:' + col + '"' + tip + '>' + esc(w.nick) + '</b>';
  }
  function msgHtml(x, ov) {
    if (x.qa && x.who) {
      var linked = x.qa === 1 && C.prev && C.prev.coAsk && C.prev.coAsk.row === x.id;
      var qaMinute = ov && /^[1-9][0-9]{0,2}$/.test(x.t) ? ' data-yg-clock="' + x.t + '′"' : '';
      return '<div class="fc-m fc-coq"' + qaMinute + '><b class="fc-n" style="--nc:hsl(' + hue(x.who.nick) + ' 72% 66%)">' + esc(x.who.nick) +
        '</b> <span class="fc-t">' + x.html + '</span>' + (linked ? '<span class="fc-ask" data-co-row="' + esc(String(x.id)) + '">↳ 답장</span>' : '') + '</div>';
    }
    if (x.sys && x.px && x.px.pin) return '<div class="fc-m pxh" style="display:none"></div>';   // pin-v1: shown in the slot on top, not as a line
    if (x.sys && x.px) { try { if (Y.fcPlus) return Y.fcPlus.row(x, ov); } catch (e) { } return '<div class="fc-m sys px pxc-' + (x.px.c === 'hit' ? 'hit' : 'news') + '"><span class="fc-t">' + x.html + '</span></div>'; }   // fcp-v1 (mod-fcplus.js)
    if (x.sys === 'conc' && x.against) {
      // FM can publish the incident after the score. Correct the existing line, including added time.
      var minute = goalMin('them', x.against);
      if (minute != null) x.html = x.html.replace(/\d+(?:\+\d+)?(?=['′]\s*실점)/, minute);
    }
    if (x.sys === 'wave') return '<div class="fc-m sys wave">' + x.html + '</div>';   // cast-v1
    if (x.sys === 'momv' || x.sys === 'htrec' || x.sys === 'chatsum') return '<div class="fc-m sys ' + x.sys + '">' + x.html + '</div>';   // cast-v1b ⑥⑦: our own markup
    var cb = (x.sys === 'goal' || x.sys === 'conc' || x.sys === 'mod') && castOn() ? castBan(x) : null;
    if (cb && x.sc) { var pl = castPlate(x, cb[0]); if (pl) return pl; }   // cast-plate-v1
    if (cb) { var ast = cb[0] === 'goal' ? castAst(x.gn) : ''; return '<div class="fc-m sys ' + x.sys + ' cc-g cc-k-' + cb[0] + (Date.now() - (x.at || 0) > 7000 ? ' cc-gd' : '') + '"><b class="cc-gb">' + cb[1] + '</b><span class="fc-t">' + String(x.html).replace(/^(⚽|😣|🟥|⏸|🏁)\s*/, '') + (ast ? ' · 도움 ' + esc(ast) : '') + '</span></div>'; }   // cast-v1: a banner while pinned and fresh (~7 s), one coloured row in the list
    if (x.sys) return '<div class="fc-m sys ' + x.sys + '"><span class="fc-t">' + x.html + '</span></div>';
    if (x.don) return '<div class="fc-m don' + (x.don >= 30000 ? ' big' : '') + '"><div class="fc-dh">🎁 ' + nickHtml(x.who) + ' <em>' + won(x.don) + '</em></div><span class="fc-t">' + x.html + '</span></div>';
    if (x.dq && x.blk) return '<div class="fc-m don dqb' + (x.yt ? ' dqr' + x.yt : '') + (x.sh && Date.now() - (x.at || 0) < 4000 ? ' dqsh' : '') + '"><div class="fc-dh"><i class="fc-tg">' + (x.yt === 5 ? '레전드 후원' : '대박 후원') + '</i>' + nickHtml(x.who) + ' <em>' + (x.t || 0) + '\'</em></div><div class="fc-db"><span class="fc-t">' + x.html + '</span>' + (x.am ? '<b class="fc-da">' + wonN(x.am) + '<small>' + CUR.mark + '</small></b>' : '') + '</div><span class="fc-dk">오늘 ' + x.blk[0] + '번째 큰 후원' + (x.blk[1] > 1 ? ' · 이번 시즌 ' + x.blk[1] + '번째' : '') + '</span></div>';   // dqb-v1 + chat-don-v1 (jacob 12-16 '코인후원 너무 안이뻐'): broadcast-caption look, tag + name, words + number
    if (x.dq) return '<div class="fc-m dq' + (x.dq >= 3 ? ' big' : '') + (x.am ? ' dqr' + (x.yt || x.dq) : '') + '"><i class="fc-tg">후원</i>' + (x.rg ? '<span class="dq-rg">단골 ' + x.rg + '회</span>' : '') + nickHtml(x.who) + ' <span class="fc-t">' + x.html + '</span>' + (x.am ? '<span class="fc-dc dqt' + (x.yt || x.dq) + '">' + wonN(x.am) + ' ' + CUR.mark + '</span>' : '') + '</div>';   // chat-don-v1
    if (x.sub) return '<div class="fc-m subm"><i class="fc-tg">구독</i>' + nickHtml(x.who) + ' <span class="fc-t">' + (x.sub === 1 ? '새로 구독했어요' : '계속 응원 중') + '</span><span class="fc-dc">' + (x.sub === 1 ? '첫 달' : x.sub + '개월') + '</span></div>';   // chat-don-v1
    var mh0 = '<div class="fc-m' + (x.who.staff === 'bj' || x.who.staff === 'mgr' ? ' st-' + x.who.staff : '') + (x.who.mutedTill && x.who.mutedTill > Date.now() ? ' muted' : '') + (x.re ? ' re' : '') + '">' + (x.re ? '<i class="fc-re">↳@' + esc(x.re) + '</i>' : '') + nickHtml(x.who) + ' <span class="fc-t">' + x.html + '</span></div>', cc = ccx();
    // Stable per fan, even when earlier lines leave. Only show the recorded match minute.
    if (ov && !cc && x.re && !x.who.staff && /^[1-9][0-9]{0,2}$/.test(x.t))
      mh0 = mh0.replace('">', '" data-yg-clock="' + x.t + '′">');
    if (ov && !cc && !x.re && !x.who.staff) {
      var mark = ' data-yg-f="' + Math.floor(hue(x.who.nick) / 120) + '"';
      // A colour bucket isn't a team. Leave staff, mixed personas and guests unlabelled.
      if (x.who.per === 'rival') mark += ' data-yg-side="them"';
      else if (/^(jjin|capo|old|abroad)$/.test(x.who.per)) mark += ' data-yg-side="us"';
      if (/^[1-9][0-9]{0,2}$/.test(x.t)) mark += ' data-yg-m="' + x.t + '′"';
      mh0 = mh0.replace('">', '"' + mark + '>');
    }
    return cc ? Y.fcConcept.deco(cc, x, mh0) : mh0;
  }
  function moodLabel(v) { return v >= 80 ? ['🔥', '열광'] : v >= 62 ? ['😆', '신남'] : v >= 42 ? ['😬', '긴장'] : v >= 22 ? ['😩', '한숨'] : ['🤬', '폭발 직전']; }
  function bodyHtml() {
    if (C.tab === 'don' && QUIET) { var YX2 = Y.mods && Y.mods.ybx, xm = ''; try { xm = YX2 ? YX2.matchHtml() : ''; } catch (e) { } return '<div class="fc-don dpw">' + predHtml() + xm + ttHtml() + plHtml() + ybRecHtml() + (YX2 && YX2.recHtml ? YX2.recHtml() : '') + dqList() + '</div>'; }
    if (C.tab === 'don') {
      var tot = C.dons.reduce(function (t, x) { return t + x.amt; }, 0), top = {}; C.dons.forEach(function (x) { top[x.who] = (top[x.who] || 0) + x.amt; });
      var rank = Object.keys(top).sort(function (a, b) { return top[b] - top[a]; }).slice(0, 3);
      var all = FC ? Object.keys(FC.fans).filter(function (k) { return FC.fans[k].don > 0; }).sort(function (a, b) { return FC.fans[b].don - FC.fans[a].don; }).slice(0, 5) : [];
      var board = all.length ? '<div class="fc-club"><h5>🏆 우리 팬클럽 ' + CUR.name + ' 순위</h5>' + all.map(function (k, i) { var f = FC.fans[k], tr = tierOf({ nick: k }); return '<div class="fc-cl"><i>' + (i + 1) + '</i><span>' + (tr ? tr[0] + ' ' : '') + '<b>' + esc(k) + '</b> <small>Lv.' + lvOf(f) + ' · ' + f.n + '경기' + (f.fav ? ' · 최애 ' + esc(f.fav) : '') + (f.pn ? ' · 예측 ' + (f.ph || 0) + '/' + f.pn : '') + '</small></span><u>' + won(f.don) + '</u></div>'; }).join('') + '</div>' : '';
      return '<div class="fc-don">' + predHtml() + board + '<div class="fc-dsum"><span>오늘 받은 ' + CUR.name + '</span><b>' + won(tot) + '</b><small>' + C.dons.length + '건</small></div>'
        + (rank.length ? '<div class="fc-drank">' + rank.map(function (n, i) { return '<span><i>' + ['🥇', '🥈', '🥉'][i] + '</i>' + esc(n) + ' <b>' + won(top[n]) + '</b></span>'; }).join('') + '</div>' : '')
        + (C.dons.length ? C.dons.map(function (x) { return '<div class="fc-dl"><em>' + x.m + '\'</em><b>' + esc(x.who) + '</b><u>' + won(x.amt) + '</u><span>' + x.html + '</span></div>'; }).join('') : '<p class="fc-empty">아직 ' + CUR.name + '이 안 들어왔어요. 골이 터지면 쏟아져요</p>') + '</div>';
    }
    if (C.tab === 'reg') { if (!Y.fcSys) { try { Y.loadMod('fcsys', function () { redraw(); }); } catch (eT) { } return '<div class="fc-hl"><p class="fc-empty">불러오는 중…</p></div>'; } return '<div class="fc-hl">' + Y.fcSys.table(C, FC) + '</div>'; }   // sys-v1 ④
    if (C.tab === 'hl') {
      return '<div class="fc-hl">' + cardsStrip() + (C.hl.length ? C.hl.map(function (h) { return '<div class="fc-hi"><em>' + h.m + '\'</em><i>' + h.icon + '</i><div><b>' + esc(h.title) + '</b>' + (h.best ? '<span>' + h.best + '</span>' : '') + '</div></div>'; }).join('') : '<p class="fc-empty">골 · 퇴장 같은 장면이 나오면 채팅 반응과 함께 여기 모여요.</p>') + '</div>';
    }
    // jacob ("채팅 올라가는 것도 이상해"): oldest first inside a bottom-pinned box; paint() only appends the new lines
    // and slides the stack up, so nothing already on screen is redrawn, moved or animated again.
    return '<div class="fc-alw">' + tickHtml() + alertHtml(alertNow()) + gpinHtml() + '</div><div class="fc-list"><div class="fc-rows">' + roomRows().slice(-60).map(rowHtml).join('') + '</div></div>';
  }
  function gpinHtml() { if (peekNow()) return peekHead(); var g = C && C.gpin; return g && Date.now() - g.at < 75000 ? msgHtml(g).replace('class="fc-m', 'class="fc-m fc-gpin') : ''; }   // qa522r-v1
  function pxPinHtml(ov) { if (C && (C.so || C.over)) return ''; var ng = ''; try { ng = (Y.mods.ybx && Y.mods.ybx.pin && Y.mods.ybx.pin(ov)) || ''; } catch (e) { }   // ng-pin-v1: an open ⚡ 다음 골 window sits on top of the slot (main window: with the 투표/속보 row under it; over the game: one line, theirs first)
    if (peekNow()) return ng;   // chat-peek-v1: our own poll waits in our room; an open ⚡ window stays, it closes by itself
    var px = ''; try { var x = Y.fcPlus && Y.fcPlus.pinNow(C); px = x ? Y.fcPlus.row(x, ov).replace('class="fc-m', 'class="fc-m pxpin') : ''; } catch (e) { px = ''; }   // pin-v1
    var rd = ''; try { var R0 = C && !tickMode() && C.dqRead, n0 = Date.now(); if (R0 && n0 >= R0.at && n0 < R0.until) rd = '<div class="fc-m sys pxpin dqread' + (ov ? ' px pxone' : '') + '"><span class="fc-t">' + R0.html + '</span></div>'; } catch (e) { }   /* dqb2-v1: 비서 reads a big one ~12 s; an open ⚡ window keeps the slot */
    var bd = ''; try { bd = dqBoardHtml(ov); } catch (e) { }   /* dqbd-v1: 오늘 후원 합계 + 골 공약 게이지 (main: always under the pins; over the game: only when the slot is free) */
    return ov ? (ng ? px || ng : rd || px || bd) : ng + px + rd + bd; }   /* fcp B4: in the window the 투표/속보 block stays and the 비서 read sits under it for its 12 s; over the game one line, read first */
  function pxPinPaint() { if (!C) return; [].forEach.call(document.querySelectorAll('[data-fc] .fc-body > .fc-alw'), function (alw) { if (!alw.parentNode.querySelector('.fc-pxpin')) { var pw = document.createElement('div'); pw.className = 'fc-pxpin'; alw.parentNode.insertBefore(pw, alw.nextSibling); } }); var h = pxPinHtml(); [].forEach.call(document.querySelectorAll('[data-fc] .fc-pxpin'), function (el) { if (el.__h !== h) { el.__h = h; el.innerHTML = h; } }); }
  function rowHtml(x) { return msgHtml(x).replace('class="fc-m', 'data-mid="' + (x.id || 0) + '" class="fc-m fcs'); }
  function headHtml() {
    var ml = moodLabel(C.mood), v = Math.max(1, Math.round(C.viewers));
    return '<span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b><span class="fc-vw" data-mctip="' + (Y.scTip ? Y.scTip('👁 시청자', '골이나 큰 장면이 나오면 몰려와요') : '') + '">👁 ' + v.toLocaleString('ko-KR') + '</span>' + (C.pulse ? '<span class="fc-vw fc-pl' + (C.pulse >= 70 ? ' hi' : C.pulse <= 35 ? ' lo' : '') + '" title="감독 지지율 · 최근 5경기 결과와 지금 점수로 계산해요">🤝 ' + C.pulse + '%</span>' : '') + (FC && FC.ch ? '<span class="fc-vw fc-sbc" title="채널 구독자 · 이기면 늘고, 자이언트 킬링·더비·우승이면 크게 늘어요">🔔 ' + chFmt(FC.ch.subs) + '</span>' : '') + (function () { var bo = shEq('boost'), bi = bo && bo !== 'base' ? shItem('boost', bo) : null; return bi ? '<span class="fc-bo" title="' + esc(bi[1]) + '">' + esc(bi[1].split(' ')[0]) + '</span>' : ''; })()
      + '<span class="fc-md" data-mctip="' + (Y.scTip ? Y.scTip(ml[0] + ' 팬 분위기 ' + Math.round(C.mood), '스코어 · 경기 흐름 · 큰 장면에 따라 움직여요') : '') + '"><i style="width:' + Math.round(C.mood) + '%"></i><em>' + ml[0] + ' ' + ml[1] + '</em></span>';
  }
  function panel(d) {
    var c = cfg();
    if (!c.on) return '<div class="card fc off"><div class="fc-hd"><b class="fc-ttl">💬 매치데이 채팅</b><button type="button" class="ghost fc-onb" data-fcset="on" data-fcval="1">켜기</button></div></div>';
    var m = d && d.liveMatch && d.liveMatch.match; if (!m || !m.live) return '';
    if (!C) { try { tick(d); } catch (e) { Y.diag('fanchat', e); } }
    if (!C) return '';
    var tabs = [['chat', '채팅'], ['don', QUIET ? '🎯 예측' : CUR.name], ['hl', '명장면']]; if (FC && sysOn()) tabs.push(['reg', '단골']);   // sys-v1 ④
    return '<div class="card fc" data-fc="1"><div class="fc-hd">' + headHtml() + '<button type="button" class="fc-gear" data-fcgear="1" aria-label="채팅 설정">⚙</button></div>'
      + '<div class="fc-tabs">' + tabs.map(function (t) { return '<button type="button" data-fctab="' + t[0] + '" class="' + (C.tab === t[0] ? 'on' : '') + '">' + t[1] + (t[0] === 'don' && C.dons.length && !QUIET ? ' <small>' + C.dons.length + '</small>' : '') + '</button>'; }).join('') + '<button type="button" class="fc-shopb" data-fcshop="1" title="팬들이 보낸 ' + CUR.name + '(가상 화폐)으로 이 경기 화면 꾸미기">🛍 꾸미기 <b>' + won(shWallet()) + '</b></button></div>'
      + setHtml() + '<div class="fc-body">' + (function () { var lb = C.tab === 'chat' && document.querySelector('[data-fc] .fc-body .fc-rows') ? document.querySelector('[data-fc] .fc-body') : null; return lb ? lb.innerHTML : bodyHtml(); })() + '</div>'
      + (c.me ? '<form class="fc-in" data-fcform="1" autocomplete="off"><i class="fc-bd me">' + (shTitle() ? shTitle().icon + ' ' + esc(shTitle().name) : '감독') + '</i><input data-fcin="1" maxlength="80" placeholder="' + esc(c.nick) + ' 이름으로 채팅 · Enter"><button type="submit">전송</button></form>' : '')
      + '<div class="fc-ft"><span>내 팀 <b>' + esc(C.ctx.cs) + '</b>' + (shTitle() ? ' <i class="fc-ttl2" title="기록실 › 업적 › 칭호에서 단 감독 칭호">' + shTitle().icon + ' ' + esc(shTitle().name) + '</i>' : '') + '</span><span>💬 ' + C.total + '</span>' + (C.banned ? '<span>🔇 ' + C.banned + '</span>' : '') + (C.ai ? '<span class="fc-ai" data-mctip="' + (Y.scTip ? Y.scTip('🤖 AI 대사', '연결한 AI가 이번 경기용 대사를 더 써 줬어요') : '') + '">🤖 AI</span>' : '') + '</div></div>';
  }
  function setHtml() {
    if (!C.setOpen) return '';
    var c = cfg(), seg = function (k, opts) { return '<div class="fc-seg">' + opts.map(function (o) { return '<button type="button" data-fcset="' + k + '" data-fcval="' + o[0] + '" class="' + (String(c[k]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; };
    var overlay = Y.loadJson('yagobi.overlay', {}) || {};
    c.donlook = tickMode() ? 'tick' : 'row';
    return '<div class="fc-set"><label>채팅 컨셉</label>' + seg('concept', [['', '스트리머'], ['global', '글로벌'], ['gall', '갤러리'], ['away', '응원석'], ['tac', '분석실']]) + '<label>채팅 속도</label>' + seg('speed', [['slow', '느긋'], ['mid', '보통'], ['fast', '폭주']])
      + '<label>채팅 수위</label>' + seg('heat', [['mild', '순한맛'], ['mid', '보통'], ['hot', '매운맛']]) + '<label>상대 팬</label>' + seg('rival', [[true, '있음'], [false, '없음']]) + '<label>상대 팬 방 엿보기 (우리 골 뒤 20초쯤, 상대 팬이 있음일 때)</label>' + seg('peek', [[true, '있음'], [false, '없음']]) + '<label>이 경기 이야기</label>' + seg('story', [[true, '있음'], [false, '없음']]) + '<label>방송 꾸밈</label>' + seg('cast', [[true, '있음'], [false, '없음']]) + '<label>단골 팬</label>' + seg('regs', [[true, '있음'], [false, '없음']]) + '<label>팬끼리 수다 (서로 대답·늦게 온 사람·지난 맞대결·다음 경기)</label>' + seg('real', [[true, '있음'], [false, '없음']]) + '<label>공 따라 외치기</label>' + seg('ball', [[true, '있음'], [false, '없음']]) + '<label>팬과 감독 (예언 같이 걸기·약속 후원·반응)</label>' + seg('sys', [[true, '있음'], [false, '없음']]) + '<label>채팅 위 경기 기록</label>' + seg('rec', [[true, '있음'], [false, '없음']]) + '<label>채팅 위 선수 기록</label>' + seg('pp', [[true, '있음'], [false, '없음']]) + '<label>감독 한마디 단추 (FM 위 채팅 창 아래 · 한 번 눌러 말하기, 투표 열기, 공약)</label>' + seg('play', [[true, '있음'], [false, '없음']])
      + '<label>' + (QUIET ? '후원' : CUR.name) + '</label>' + seg('don', [[true, '있음'], [false, '없음']])
      + '<label>후원·구독 알림</label>' + seg('donlook', [['tick', '위쪽 띠(기본)'], ['row', '예전처럼 채팅 안에']])
      + (QUIET ? '<label>승부 예측·YagoBet</label>' + seg('pred', [[true, '있음'], [false, '없음']]) : '') + '<label>경기 화면 위</label>' + seg('ov', [[true, '보기'], [false, '안 보기']])
      + '<label>내 채팅</label>' + seg('me', [[true, '켜기'], [false, '끄기']]) + '<label>FM 위 채팅 글씨</label>' + seg('fs', [['m', '보통'], ['l', '크게'], ['xl', '아주 크게']]) + '<label>게임 화면 위 채팅</label>' + (function () { var a = overlay.top === 'any'; return '<div class="fc-seg"><button type="button" data-fctop="game" class="' + (a ? '' : 'on') + '">게임 볼 때만</button><button type="button" data-fctop="any" class="' + (a ? 'on' : '') + '">다른 창 쓸 때도</button></div>'; })() + '<label>위 화면 줄 수</label>' + (overlay.look === 'c' ? '<span>최근 2줄</span>' : seg('ovn', [[5, '5줄'], [8, '8줄'], [10, '10줄'], [14, '14줄'], [18, '18줄'], [22, '22줄'], [24, '24줄'], [28, '28줄']])) + '<label>조용할 땐 접기</label>' + seg('fold', [[true, '켜기 · 3줄'], [false, '끄기']]) + '<button type="button" class="ghost fc-offb" data-fcset="on" data-fcval="0">채팅 끄기</button></div>';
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
  // Recheck on view, size or tab changes and when settings move the controls.
  function fitBody(body) { try {
    var v = body.closest('[id^="view-"]'), key = innerWidth + '|' + innerHeight + '|' + (v ? v.id : '') + '|' + C.tab + '|' + body.offsetTop, R = document.documentElement;   // fit-tk-v1: the 후원·구독 strip moves the list down → fit again (jacob 12-20 gap at the top)
    if (R.getAttribute('data-fcfit') === key || !body.offsetParent || body.closest('.view:not(.on)')) return;
    var b = body.closest('[data-fc]'); if (!b || b.closest('#ysk-stage,#ysk-shop')) return;
    var fr = body.getBoundingClientRect(), cr = b.getBoundingClientRect(), room = innerHeight - fr.top - Math.max(0, cr.bottom - fr.bottom) - 10;
    R.setAttribute('data-fcfit', key);
    if (cr.top > 0 && cr.top < innerHeight) R.style.setProperty('--fcroom', Math.max(330, Math.floor(innerHeight - cr.top - 10)) + 'px');
    else R.style.removeProperty('--fcroom');
    if (fr.top > 0 && fr.top < innerHeight * .6 && room < 420) R.style.setProperty('--fcfit', Math.max(260, Math.round(room)) + 'px');
    else R.style.removeProperty('--fcfit');
  } catch (e) { } }
  function paintChat(body) {
    fitBody(body);
    if (C.tab !== 'chat') return false;
    var rows = body.querySelector('.fc-rows'), list = body.querySelector('.fc-list'), alw = body.querySelector('.fc-alw'); if (!rows || !list || !alw) return false;
    var pk = peekNow(), M = roomRows(), a = alertNow(), gp = !pk && C.gpin && Date.now() - C.gpin.at < 75000 ? C.gpin.id : '', ak = (a ? String(a.at) : '') + '|' + gp + (pk ? '|pk' + pk.id : ''); if (alw.getAttribute('data-alk') !== ak) { alw.setAttribute('data-alk', ak); alw.querySelectorAll('.fc-al,.fc-gpin').forEach(function (x) { x.remove(); }); alw.insertAdjacentHTML('beforeend', alertHtml(a) + gpinHtml()); try { var gs = document.getElementById('fc-gpdup'); if (!gs) { gs = document.createElement('style'); gs.id = 'fc-gpdup'; document.head.appendChild(gs); } gs.textContent = gp ? '.fc-rows>[data-mid="' + (+gp || 0) + '"]{display:none}' : ''; } catch (e) { } }   /* gpin-dup-v1 (PC 12-06: the pinned 실점 line and the same line right under it): while pinned, its row in the list hides */
    tickPaint(alw);
    pxPinPaint();   // pin-v1
    try { if (!tickMode()) dqRelPaint(rows); } catch (e) { }
    // ov-rows-v1 (오버레이 업그레이드 12-13): the window over FM keeps only the rows it can show plus a few to scroll back (at least 30) instead of 60
    var CAP = IS_OV ? Math.max(30, Math.min(60, Math.ceil((list.clientHeight || 0) / 16) + 10)) : 60;
    var lastEl = rows.lastElementChild, last = lastEl ? +lastEl.getAttribute('data-mid') || 0 : 0;
    var rk = String(C.id || '') + '|' + (C.startAt || '') + '|' + ((C.prev && C.prev.varRev) || 0) + (pk ? '|pk' + pk.id : ''), top = M.length ? (M[M.length - 1].id || 0) : 0;   // qa522i-v1: a new room (ids start again) repaints
    if (rows.getAttribute('data-room') !== rk || last > top) { rows.setAttribute('data-room', rk); rows.innerHTML = M.slice(-CAP).map(rowHtml).join(''); return true; }
    var add = M.filter(function (x) { return (x.id || 0) > last; }); if (!add.length) return true;
    if (add.length > 40 || (last && !M.some(function (x) { return x.id === last; }) && M.length && M[0].id > last + 60)) { rows.innerHTML = M.slice(-CAP).map(rowHtml).join(''); return true; }
    if (body.closest && body.closest('.view:not(.on)')) { rows.insertAdjacentHTML('beforeend', add.map(rowHtml).join('')); while (rows.children.length > CAP) rows.removeChild(rows.firstElementChild); return true; }   // sw-cv: no layout reads in a hidden room
    var h0 = rows.offsetHeight, up = list.scrollTop < -4;
    rows.insertAdjacentHTML('beforeend', add.map(function (x) { return rowHtml(x).replace('class="fc-m fcs', 'class="fc-m fcnew'); }).join(''));
    while (rows.children.length > CAP) rows.removeChild(rows.firstElementChild);
    var dh = rows.offsetHeight - h0;
    if (!up && dh > 0 && dh < 400) { rows.style.transition = 'none'; rows.style.transform = 'translateY(' + dh + 'px)'; void rows.offsetHeight; rows.style.transition = 'transform .24s cubic-bezier(.2,.7,.3,1)'; rows.style.transform = ''; clearTimeout(paintChat.t); paintChat.t = setTimeout(function () { rows.style.transition = ''; [].forEach.call(rows.querySelectorAll('.fcnew'), function (r) { r.className = r.className.replace('fcnew', 'fcs'); }); }, 400); }
    return true;
  }
  function paintHead() { [].forEach.call(document.querySelectorAll('[data-fc] .fc-hd'), function (h) { var g = h.querySelector('.fc-gear'); h.innerHTML = headHtml(); if (g) h.appendChild(g); }); }
  function setPaint() {
    if (!C) return;
    document.documentElement.removeAttribute('data-fcfit');
    document.querySelectorAll('[data-fc]').forEach(function (card) {
      var old = card.querySelector('.fc-set'), body = card.querySelector('.fc-body');
      if (old) old.remove();
      if (!body) return;
      if (C.setOpen) body.insertAdjacentHTML('beforebegin', setHtml());
      fitBody(body);
      if (C.setOpen && card.offsetParent) card.scrollIntoView({ block: 'nearest' });
    });
  }
  function redraw() { if (Y.rerender) Y.rerender(); setTimeout(paint, 30); }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-fctab],[data-fcset],[data-fcgear],[data-fctop],[data-fcpred],[data-fcamt],[data-fcbet],[data-fcbetx],[data-fcsc],[data-fctp],[data-fcta],[data-fctgo],[data-fctco],[data-fctrc],[data-fcybk]') : null; if (!t) return;
    e.preventDefault();
    if (t.hasAttribute('data-fctop')) { var o = Y.loadJson('yagobi.overlay', {}) || {}; o.top = t.getAttribute('data-fctop'); Y.saveJson('yagobi.overlay', o); redraw(); return; }
    if (t.hasAttribute('data-fctab')) { if (C) C.tab = t.getAttribute('data-fctab'); [].forEach.call(document.querySelectorAll('[data-fctab]'), function (b) { b.classList.toggle('on', b.getAttribute('data-fctab') === (C && C.tab)); }); paint(); return; }
    if (t.hasAttribute('data-fcpred') || t.hasAttribute('data-fcamt')) { if (!C || t.disabled) return; C.pp = C.pp || { pick: '', amt: 0 }; if (t.hasAttribute('data-fcpred')) { C.pp.pick = t.getAttribute('data-fcpred'); if (C.pp.sc && dpRes(C.pp.sc) !== C.pp.pick) C.pp.sc = null; } else C.pp.amt = +t.getAttribute('data-fcamt'); paint(); return; }
    if (t.hasAttribute('data-fctp')) { if (!C || t.disabled) return; ttPick(t.getAttribute('data-fctp')); paint(); return; }
    if (t.hasAttribute('data-fcta')) { if (!C || t.disabled) return; C.tp = C.tp || { p: {}, amt: 0 }; var av = t.getAttribute('data-fcta'); C.tp.free = av === 'free' ? 1 : 0; C.tp.amt = av === 'free' ? TT_FREE : +av; paint(); return; }
    if (t.hasAttribute('data-fctco')) { if (!C) return; if (C.coArm && Date.now() - C.coArm < 6000) { C.coArm = 0; C.coChg = 0; ttCashOut(); } else { C.coArm = Date.now(); C.coSig = ttSig(ttMine()); setTimeout(paint, 6100); } paint(); return; }   // two presses: a slip that stops can't be undone
    if (t.hasAttribute('data-fctrc')) { ttReceipt(t.getAttribute('data-fctrc')); return; }
    if (t.hasAttribute('data-fcybk')) { C.ybAll = !C.ybAll; paint(); return; }
    if (t.hasAttribute('data-fctgo')) { if (!t.disabled) ttPlace(); paint(); return; }
    if (t.hasAttribute('data-fcsc')) { if (!C || t.disabled) return; dpScore(t.getAttribute('data-fcsc')); paint(); return; }
    if (t.hasAttribute('data-fcbet')) { if (!t.disabled) predPlace(); paint(); return; }
    if (t.hasAttribute('data-fcbetx')) { predCancel(); paint(); return; }
    if (t.hasAttribute('data-fcgear')) { if (C) C.setOpen = !C.setOpen; setPaint(); redraw(); return; }
    var k = t.getAttribute('data-fcset'), v = t.getAttribute('data-fcval');
    if (k === 'donlook') { if ((v === 'tick') !== tickMode()) { localStorage.setItem(TICK_KEY, v); tickSwitch(); } return; }
    if (k === 'heat') setCfg('troll', v !== 'mild'); setCfg(k, k === 'speed' || k === 'heat' || k === 'concept' || k === 'fs' ? v : k === 'ovn' ? +v : v === 'true' || v === '1'); if (k === 'me' && v === 'true') setTimeout(function () { var i = document.querySelector('[data-fcin]'); if (i) i.focus(); }, 80);
    if (k === 'on' && v === '1') { C = null; try { tick(Y.state.data); } catch (er) { } }
    setPaint();
    redraw();
  }, true);

  // Manager chat is opt-in.
  var MEREACT = {
    first: ['헐 감독님 등판 ㄷㄷㄷ', '감독님이다!!!', '실화냐 감독님 채팅 치심 ㅋㅋㅋ', '캡처했다 ㅋㅋㅋ', '감독님 사랑해요', '와 진짜 감독님?', '감독님 오늘 전술 좋아요 👍'],
    q: ['ㅇㅇ 맞아요', '그쵸 감독님', '감독님 질문 ㄷㄷ', '{p} 믿어보죠', '저는 찬성'],
    sub: ['교체 ㄱㄱ', '감독님 결단 ㄷㄷ', '{p} 빼주세요 ㅋㅋ', '교체 타이밍 지금이죠'],
    hype: ['{GZ}', '{CH}', '감독님 믿습니다!!', '가자!!!!', '감독님이 하라면 한다'],
    any: ['감독님 말씀 ㅇㅈ', 'ㅋㅋㅋㅋ 감독님', '감독님 오늘 텐션 좋으시네', '감독님 채팅 칠 시간에 작전 ㅋㅋㅋ', '2222', '감독님 화이팅', 'ㄹㅇ', '명언 나왔다'],
    troll: ['감독 사칭 아님? ㅋㅋ', '채팅 칠 시간에 전술이나 짜셈 ㅋㅋ', '감독님 경질 전에 한마디 ㅋㅋ']
  };
  // chat-play-v1: the manager's own line alone (the say buttons of the chat over the game bring their own answers, mod-fcplay.js)
  function meLine(text) {
    if (!C || !text) return false; var c = cfg(), now = Date.now();
    var me = C.roster.filter(function (r) { return r.staff === 'me'; })[0]; if (!me) { me = { per: 'me', nick: c.nick, staff: 'me', w: 0 }; C.roster.push(me); } me.nick = c.nick;
    C.msgs.push({ who: me, html: esc(text), at: now, t: C.snap ? C.snap.min : 0, id: C.mid = (C.mid || 0) + 1 }); C.total++; feed(); paint(); return true;
  }
  function userSay(text) {
    if (!meLine(text)) return; var c = cfg(), now = Date.now();
    if (C.so || C.over) return;
    var first = !C.meSaid; C.meSaid = (C.meSaid || 0) + 1;
    var kind = /[?？]$/.test(text) ? 'q' : /교체|바꿔|빼|넣어/.test(text) ? 'sub' : /가즈아|화이팅|파이팅|이기|가자|할 수 있/.test(text) ? 'hype' : 'any';
    var men = (C.snap && C.snap.men) || [], said = men.filter(function (p) { return p.name && text.indexOf(last(p.name)) >= 0; })[0], xp = said ? { p: last(said.name) } : {};
    var n = first ? rint(5, 8) : rint(2, 4);
    for (var i = 0; i < n; i++) { var w = someone(); if (!w) continue; var pool = w.per === 'troll' && c.heat !== 'mild' && chance(0.6) ? MEREACT.troll : first && i < 4 ? MEREACT.first : chance(0.7) ? MEREACT[kind] : MEREACT.any; C.q.push({ at: now + rint(900, 1800) + i * rint(500, 1300), who: w, tpl: rnd(pool), x: xp }); }
    if (first) { C.q.push({ at: now + 1800, who: C.roster.filter(function (r) { return r.staff === 'bj'; })[0], tpl: rnd(['와 감독님 오셨어요?? 여러분 인사 ㄱㄱ', '감독님 반갑습니다!! ㅋㅋㅋ 오늘 꼭 이겨주세요', '감독님 등판!! 채팅창 난리 났다 ㅋㅋ']), x: {}, staff: 1 }); }
    else if (chance(0.35)) staffSay('bj', 'read', { n: c.nick }, rint(2500, 4500));
    C.q.sort(function (a, b) { return a.at - b.at; }); C.hype = Math.min(1, C.hype + (first ? 0.4 : 0.1)); ensureTimer();
  }
  document.addEventListener('submit', function (e) {
    var f = e.target && e.target.closest ? e.target.closest('[data-fcform]') : null; if (!f) return; e.preventDefault();
    var i = f.querySelector('[data-fcin]'), t = i ? String(i.value || '').trim().slice(0, 80) : ''; if (!t) return; i.value = ''; userSay(t); i.focus();
  }, true);

  // ── the person's own AI: fresh lines for this match (asked once, before or at kick-off) ──
  var SITS_AI = ['kick', 'goal', 'conc', 'half', 'late', 'ftW', 'ftL', 'idle'];
  function aiApi(d) { var A = Y.mods && Y.mods.ai; return A && A.on && A.on(d) ? A : null; }
  function aiKey(date, opp) { var h = 0, o = String(opp || '').replace(/\s+/g, '').toLowerCase(); for (var i = 0; i < o.length; i++) h = (h * 31 + o.charCodeAt(i)) | 0; return 'fanchat.' + String(date || '').slice(0, 10).replace(/[^0-9a-z-]/gi, '') + (o ? '.' + (h >>> 0).toString(36) : ''); }   // qa522c-v1: by match date + opponent
  function aiTask(opp, home, cs) {
    return '축구 경기 생중계를 보는 팬 채팅창의 짧은 채팅 대사를 써. 오늘 우리 팀은 ' + cs + ', 상대는 ' + opp + ' (' + (home ? '홈' : '원정') + ').\n'
      + '채팅하는 사람 종류: jjin(찐팬, 무조건 응원), troll(분탕, 장난스럽게 반대로 말하고 놀림. 욕설·혐오·비하 절대 금지), rival(상대 팀 팬), tac(훈수 두는 전술가), doom(비관러), stat(숫자 좋아함), newb(축구 뉴비, 엉뚱한 질문), old(오래된 올드팬), joke(야식·회사 드립러).\n'
      + '상황: kick(경기 시작), goal(우리 골), conc(우리 실점), half(하프타임), late(막판 접전), ftW(승리 종료), ftL(패배 종료), idle(평소 잡담).\n'
      + '규칙: 한 줄은 2~25자, 실제 인터넷 생방송 채팅처럼 짧고 구어체로(ㅋㅋ, ㄷㄷ, ㅠ 같은 표현 OK). 실존 인물 이름·욕설·정치·혐오 표현 금지. {g}는 득점자, {s}는 점수, {o}는 상대 팀, {c}는 우리 팀 자리표시자로 쓸 수 있어. 대사는 나중에 나가니까 점수는 꼭 {s}로만 쓰고 "1대0"처럼 숫자로 적지 마. 0.05 같은 소수나 "슛당 몇 골" 같은 계산은 쓰지 마.\n'
      + 'JSON만 답해: {"lines":{"jjin":{"kick":[..],"goal":[..],"conc":[..],"half":[..],"late":[..],"ftW":[..],"ftL":[..],"idle":[..]},"troll":{..},"rival":{..},"tac":{..},"doom":{..},"stat":{..},"newb":{..},"old":{..},"joke":{..}}} 각 칸 3~6줄.';
  }
  // memo-v1: the regulars remember the season (시즌 수첩). Two or three lines may look back; the rest stay about today.
  var memoTry = 0;
  function memoText(A, d) { var t = A.memo ? A.memo(d, 8) : ''; return t ? '\n' + t + '\n(팬들도 이 일을 기억해. idle, half, ftW, ftL 가운데 두세 줄만 이 일을 짧게 떠올리고, 나머지는 평소처럼 써.)' : ''; }
  function aiAsk(d, m, mh) {
    var A = aiApi(d); if (!A || !d.gameDate) return; var id = aiKey(m.date || d.gameDate, mh ? m.away : m.home); C.aiId = id;
    if (A.get(d, id)) return; if (Y.aiFeat && !Y.aiFeat('chat', d)) return;   // v5.24 AI 강도
    var opp = mh ? m.away : m.home; A.ask(d, id, aiTask(opp, mh, C.ctx.cs), '[오늘 경기] ' + (m.home || '') + ' vs ' + (m.away || '') + ' · ' + (m.comp || '') + '\n[우리 순위] ' + ((d.status || {}).position || '?') + '위 · 최근 ' + ((d.status || {}).form || '') + memoText(A, d), '💬 팬 채팅 대사');
  }
  // The day before (or the day of) a match, ask early so the lines are ready at kick-off.
  function aiPre(d) {
    var A = aiApi(d), nx = d && (d.next || [])[0]; if (!A || !nx || !nx.date || !d.gameDate || !cfg().on) return; if (Y.aiFeat && !Y.aiFeat('chat', d)) return;
    var dd = Math.round((Date.parse(nx.date) - Date.parse(d.gameDate)) / 864e5); if (!(dd >= 0 && dd <= 1)) return;
    var id = aiKey(nx.date, nx.opp); if (A.get(d, id)) return;
    if (!Y.mods.memo && !memoTry) { memoTry = 1; Y.loadMod('recq', function () { Y.loadMod('memo'); }); return; }   // the next tick asks, with the notebook
    A.ask(d, id, aiTask(nx.opp, !!nx.home, shortName(Y.myTeamName ? Y.myTeamName(d) : d.club)), '[다음 경기] ' + nx.date + ' vs ' + nx.opp + ' · ' + (nx.comp || '') + memoText(A, d), '💬 팬 채팅 대사');
  }
  // ht-ai-v1 (패치 ③ C5): AI 강도 '풍부' only. At half-time ask the person's AI once more, with the first half in it
  // (score, scorers, xG, shots, cards), for the second half's lines. One request a match; the answer replaces those
  // moments' lines when it arrives (before it, the pre-match lines or the built-in ones keep running). No frame work.
  var SITS_HT = ['half2', 'goal', 'conc', 'late', 'ftW', 'ftL', 'idle'];
  function aiHt(d, m, mh, s) {
    var A = aiApi(d); if (!A || !C || C.aiHtId || !d.gameDate) return; if (Y.aiFeat && !Y.aiFeat('chat', d)) return;
    var L = Y.aiLevel ? Y.aiLevel(d) : null; if (!L || L.lv !== 'rich') return;
    var id = aiKey(m.date || d.gameDate, mh ? m.away : m.home) + '.ht'; C.aiHtId = id; C.aiHtGoals = [s.us,s.ts]; if (A.get(d, id)) return;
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
      SITS_HT.forEach(function (sit) { var a = aiClean(Array.isArray(P[sit]) ? P[sit] : []); if (a.length) { out[per][sit] = a; n += a.length; } }); });
    C.aiHtOk = 1; if (n >= 10) C.ai = out;
  }
  function aiLoad(d) {
    try { aiHtLoad(d); } catch (e) { }
    if (C.ai || !C.aiId) return; var A = aiApi(d); if (!A) return; var g = A.get(d, C.aiId); if (!g || !g.o || !g.o.lines) return;
    var out = {}, n = 0; Object.keys(g.o.lines).forEach(function (per) { if (!PER[per]) return; var P = g.o.lines[per] || {}; out[per] = {};
      SITS_AI.forEach(function (sit) { var a = aiClean(Array.isArray(P[sit]) ? P[sit] : []); if (a.length) { out[per][sit] = a; n += a.length; } }); });
    if (n >= 10) C.ai = out;
  }

  // ── look ──
  // V2 is drawn by the overlay alone. Feed HTML is shared with the desktop,
  // so a settings change recolours the strip in place, including older rows.
  function fanSetCss() {
    // Fable c60 FIX-2: V2 paper must beat the match-art terrace ground (v6-art.css body.mgart … .ov-fan{background:…!important}), else light sets (B/E) put dark ink on a dark photo.
    var host = 'html[data-yg-setchat="1"][data-yg-set] body:not(.ysw-ovset):not([class*="ysk-ovset-"]):not([class*="-ovchat"]):not([data-ys-other])';
    var box = ' #ovFan>.ov-fan:not(.ovf-chip)', panel = host + box, head = panel + '>.ovf-h';
    var plain = host + ':not([class*="-ovnick"]):not([class*="ysk-nick-"])' + box;
    var row = panel + ' .ovf-rl>.fc-m', gift = row + ':is(.dq,.don,.subm)';
    function set(k) { return panel.replace('[data-yg-set]', '[data-yg-set="' + k + '"]'); }
    function mark(d) {
      return 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath fill=%27none%27 stroke=%27black%27 stroke-width=%271.9%27 stroke-linejoin=%27round%27 stroke-linecap=%27round%27 d=%27' + d + '%27/%3E%3C/svg%3E")';
    }
    var ground = set('g'), rail = ground + ' .ovf-rl>.fc-m[data-yg-f]';
    var frame = host.replace('html', 'html.chatwin') + ' #ovRoot:not(.cap):not(.gsroot):has(>#ovFan>.ov-fan:not(.ovf-chip))';
    return frame + '{border-color:var(--yg-rim);border-radius:var(--yg-r)}' + frame + '::before{display:none}'
      + panel + '{--fan-dot:var(--yg-lead);--fan-fg:var(--yg-headink);--fan-bg:var(--yg-head);--fan-3:var(--yg-ink);--fan-avatar:var(--yg-inset);--fan-curve:50%;--fan-rule:1px solid var(--yg-rule);--fan-edge:inset 0 0 0 var(--yg-border) var(--yg-rim);background:var(--yg-paper)!important;color:var(--yg-ink);border-radius:var(--yg-r);border-top-color:var(--yg-rim);box-shadow:var(--fan-edge);font-variant-numeric:tabular-nums}'
      + head + '{margin:-5px -10px 3px;padding:5px 10px;gap:5px;color:var(--fan-fg);background:var(--fan-bg);border-radius:var(--yg-r) var(--yg-r) 0 0;border-bottom:var(--fan-rule);white-space:nowrap}'
      + head + '>i{flex:none;background:var(--fan-dot)}'
      + head + '>b{font-family:var(--yg-font);font-size:1.1em;color:inherit}'
      + head + '>:is(em,.ovf-std,.ovf-race){flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}'
      + head + '>.ovf-std{color:inherit;border-color:currentColor}'
      + head + ' :is(.ovf-grip,.co-tools>*){background:transparent!important;border-color:transparent;color:var(--fan-fg)!important}'
      + head + ' :is(.ovf-grip,.co-tools>*):hover{border-color:currentColor}'
      + set('a') + ',' + set('c') + '{border-top-color:var(--yg-key);box-shadow:inset 0 2px var(--yg-key),var(--fan-edge)}'
      + set('a') + '>.ovf-h{box-shadow:inset 7px 0 var(--yg-stripe1)}'
      + set('c') + '{--fan-avatar:#40377a}'
      + set('d') + '{--fan-bg:var(--yg-key);--fan-fg:var(--yg-inv);--fan-dot:var(--yg-inv)}'
      + set('e') + '{--fan-fg:var(--yg-sub);--fan-3:#5b422d;--fan-rule:3px double var(--yg-ink);--fan-curve:2px}'
      + set('e') + '>.ovf-h{margin-inline:0;padding-inline:0}'
      // Fable c60b S-1: on the light papers (B/E) the next-goal pick line and the header tip kept white/yellow text
      + set('b') + ' .ovf-rl>.fc-m.sys.px,' + set('b') + ' .ovf-rl>.fc-m.sys.px *,' + set('e') + ' .ovf-rl>.fc-m.sys.px,' + set('e') + ' .ovf-rl>.fc-m.sys.px *{color:var(--yg-ink)!important;text-shadow:none!important}'
      + set('b') + ' .ovf-tip,' + set('e') + ' .ovf-tip{color:var(--yg-key)!important;text-shadow:none!important}'
      + set('f') + '{--fan-rule:2px dotted var(--yg-key);--fan-bg:radial-gradient(circle at 5px 5px,#797f73 2px,transparent 2.5px),radial-gradient(circle at calc(100% - 5px) 5px,#797f73 2px,transparent 2.5px),var(--yg-head);outline:1px solid #5b635d;outline-offset:-3px}'
      + ground + '{--fan-avatar:#193d3c;--fan-curve:5px;font-size:max(13px,1em)}'
      + ground + '>.ovf-h>i{width:28px!important;height:10px!important;border-radius:0!important;box-shadow:none!important;animation:none!important;background:var(--yg-lamps)!important}'
      + ground + '>.ovf-h>b{color:var(--yg-key)}'
      + ground + '>.ovf-h :is(em,.ovf-tip,.ovf-std){font-size:12px}'
      + rail + '{--fan-handle:var(--yg-sub);font-size:max(13px,1em)}'
      + rail + '[data-yg-side=us]{--fan-handle:var(--yg-key)}'
      + rail + '[data-yg-side=them]{--fan-handle:var(--yg-away)}'
      + rail + '>.fc-n{font-size:max(12px,.94em)}'
      + rail + '>.fc-t{font-size:max(13px,1em);line-height:1.42;overflow-wrap:anywhere}'
      + rail + '[data-yg-m]::after{font-size:12px}'
      // chat-real-v1 (jacob 12-17 20:43 KST '진짜 채팅창처럼'): G reads like a live-stream chat, one line per message:
      //   side-coloured nick then the text inline, no 우리/상대 tags, no minute column, no row rules or avatar tiles.
      + rail + '{display:block!important;position:relative;padding:3px 2px 3px 8px!important;margin:0!important;box-shadow:none!important;background:none!important;line-height:1.45!important;border-radius:4px}'
      + rail + '::before,' + rail + '::after,' + rail + '>.fc-n::before{content:none!important;display:none!important}'
      + rail + '>.fc-n{display:inline!important;padding:0!important;margin:0 .45em 0 0!important;color:var(--fan-handle)!important;font-weight:800;font-size:max(13px,.94em)!important}'
      + rail + '>.fc-t{display:inline!important;-webkit-line-clamp:unset!important;overflow:visible!important;white-space:normal!important;font-weight:500;color:var(--yg-ink)}'
      + rail + ':last-child{background:color-mix(in srgb,var(--yg-key) 10%,transparent)!important}'
      + row + '{--fan-handle:var(--yg-key)}'
      + row + ':is([data-yg-f="1"],.subm,.st-mgr){--fan-handle:var(--yg-assist)}'
      + row + '[data-yg-f="2"]{--fan-handle:var(--fan-3)}'
      + plain + ' .ovf-rl>.fc-m .fc-n{color:var(--fan-handle)!important;filter:none;text-shadow:none!important}'
      + row + ':not(.sys) .fc-t{color:var(--yg-ink)!important;text-shadow:none!important}'
      + row + ' :is(.fc-mo,.fc-bd.bj,.fc-bd.me,.fc-bd.mgr,.fc-emo,.fc-mem){background:var(--yg-inset)!important;color:var(--yg-key)!important;border-color:var(--yg-rule)!important}'
      + row + '.sys:not(.goal,.px,.ent){background:var(--yg-inset);color:var(--yg-ink)}'
      + row + '.sys:not(.goal,.px,.ent) .fc-t{color:inherit;text-shadow:none}'
      + row + '.fc-coq .fc-ask,' + gift + ' .fc-tg{background:var(--fan-handle);color:var(--yg-inv);border-radius:min(4px,var(--yg-r))}'
      + gift + '{color:var(--yg-ink)!important;background:var(--yg-inset)!important;border-color:var(--fan-handle)!important;border-radius:min(5px,var(--yg-r))!important}'
      + gift + ' :is(.fc-da,.fc-dc){color:var(--fan-handle)!important;font-family:var(--yg-num)}'
      + gift + ' :is(.dq-rg,.fc-dh em,.fc-da small){color:var(--yg-sub)!important;background:none}'
      + gift + ' .fc-dk{border-color:var(--yg-rule)}'
      + row + ':is(.dq,.subm){flex-wrap:wrap;line-height:1.4}'
      + row + ':is(.dq,.subm)>.fc-n{flex:0 1 auto;min-width:0;margin-right:3px;max-width:100%}'
      + row + ':is(.dq,.subm)>.fc-dc{margin-left:auto}'
      + row + ':is(.dq,.subm)>.fc-t{order:1;flex:0 0 100%;margin:0;white-space:normal!important;overflow-wrap:anywhere}'
      + panel + ' .ovf-al>.fc-al{background:var(--yg-inset)!important;border-color:var(--yg-rule)!important}'
      + panel + ' .ovf-al>.fc-al :is(b,em){color:var(--yg-ink)!important;text-shadow:none!important}'
      // The rail shrinks around the pin/alert. Keep the inline form in short
      // and narrow windows. No JS measuring and no extra animated row nodes.
      + plain + ' .ovf-rows{container:yg-chat / size}'
      + '@container yg-chat (min-width:260px) and (min-height:186px){'
      + '#ovFan .ov-fan .ovf-rl>.fc-m[data-yg-f]{position:relative;display:block!important;padding:6px 0 6px 39px;line-height:1.4;box-shadow:inset 0 1px var(--yg-rule)}'
      + '.ovf-rl>.fc-m[data-yg-f]>.fc-t{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-weight:600}'
      + '.ovf-rl>.fc-m[data-yg-f]>.fc-n{font-size:.91em;overflow-wrap:anywhere}'
      + '.ovf-rl>.fc-m[data-yg-m]>.fc-n{padding-right:2.6em}'
      + '.ovf-rl>.fc-m[data-yg-m]::after{content:attr(data-yg-m);position:absolute;right:0;top:7px;color:var(--yg-sub);font:700 .9em/1.4 var(--yg-num)}'
      + '.ovf-rl>.fc-m[data-yg-f]::before{content:"";position:absolute;left:0;top:8px;width:31px;height:31px;background:var(--fan-avatar);border-radius:var(--fan-curve)}'
      + '.ovf-rl>.fc-m[data-yg-f]>.fc-n::before{content:"";position:absolute;left:7px;top:15px;width:17px;height:17px;background:var(--fan-handle);mask:var(--fan-icon) center/contain no-repeat}'
      + '.ovf-rl>.fc-m[data-yg-f="0"]{--fan-icon:' + mark('M5 21V3m0 2c6-5 8 5 15-1v11c-7 5-10-5-15 0') + '}'
      + '.ovf-rl>.fc-m[data-yg-f="1"]{--fan-icon:' + mark('M5 20v-5m6 5V9m6 11V3') + '}'
      + '.ovf-rl>.fc-m[data-yg-f="2"]{--fan-icon:' + mark('M8 3 2 6l2 6 3-1v10h10V11l3 1 2-6-6-3c-1 4-7 4-8 0Z') + '}}';
  }
  var CSS = '.fc{display:flex;flex-direction:column;padding:0;overflow:hidden;margin:0 0 12px}'
    + '.fc[data-fc]{--fc-max:min(var(--fcroom,100vh),100vh - 76px);max-height:var(--fc-max)}.dk-d>.card.fc[data-fc]{min-height:min(620px,var(--fc-max));max-height:var(--fc-max)}'
    + '.dk-d>.card.fc[data-fc]>.fc-body{min-height:0}.fc-in,.fc-ft{flex:none}.fc[data-fc]>.fc-set{max-height:min(34vh,calc(var(--fc-max) - 260px));overflow:auto}'
    + '.fc-hd{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:9px 12px;border-bottom:1px solid var(--line);background:linear-gradient(90deg,rgba(var(--acc-rgb),.14),transparent)}'
    + '.fc-live{display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:900;color:#fff;background:var(--uic1_13_2, #e5484d);border-radius:5px;padding:1px 7px;letter-spacing:.04em}.fc-live u{width:6px;height:6px;border-radius:50%;background:#fff;animation:pulse 1.2s infinite}'
    + '.fc-ttl{font-size:13.5px;font-weight:800;white-space:nowrap}.fc-vw{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums;white-space:nowrap}.fc-pl.hi{color:var(--uic5_15_1, #58c98b)}.fc-pl.lo{color:var(--uic1_15_1, #ff8a7a)}'
    + '.fc-md{flex:1;min-width:70px;position:relative;height:18px;border-radius:9px;background:var(--soft);overflow:hidden}.fc-md i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,var(--uic1_13_2, #e5604f),var(--uic3_16_1, #f0b23c) 45%,var(--uic5_14_1, #3fbf7f));opacity:.55;transition:width .8s}.fc-md em{position:relative;display:block;text-align:center;font-style:normal;font-size:11px;font-weight:800;line-height:18px}'
    + '.fc-gear{border:0;background:none;color:var(--muted);font-size:15px;padding:0 2px}.fc-gear:hover{color:var(--ink)}.card.fc .fc-hd{position:relative;padding-right:36px}.card.fc .fc-hd>.fc-gear{position:absolute;right:10px;top:8px}.card.fc .fc-md{min-width:104px}'
    + '.fc-tabs{display:flex;gap:2px;padding:6px 10px 0;border-bottom:1px solid var(--hair)}.fc-tabs button{border:0;background:none;color:var(--muted);font-size:12.5px;font-weight:700;padding:5px 10px 6px;border-bottom:2px solid transparent}.fc-tabs button.on{color:var(--ink);border-color:var(--acc)}.fc-tabs small{font-size:10.5px;background:rgba(var(--acc-rgb),.25);border-radius:8px;padding:0 5px;margin-left:2px}'
    + '.fc-body{height:var(--fcfit,420px);overflow:hidden;position:relative}.fc-rows{display:flex;flex-direction:column;gap:3px;will-change:transform}.fc-m.fcnew{animation:fcFade .3s ease-out}@keyframes fcFade{from{opacity:0}to{opacity:1}}.fc-list{height:100%;display:flex;flex-direction:column-reverse;padding:8px 12px;overflow-y:auto;scrollbar-width:thin;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 40px)}'
    + '.fc-m{font-size:13px;line-height:1.45;word-break:break-word;animation:fcIn .25s ease-out}.fc-m.fcs{animation:none}.fc-m .fc-n{color:var(--nc);font-weight:800;margin-right:2px;cursor:default}.fc-m.muted .fc-t{text-decoration:line-through;opacity:.45}'
    + '.fc-bd{font-style:normal;font-size:10.5px;margin-right:3px}.fc-bd.rv{background:rgba(var(--uic8_14_1r, 96, 165, 250), .18);color:var(--uic8_16_1, #93c5fd);border-radius:4px;padding:0 4px;font-weight:800}'
    + '.fc-m.sys{font-size:12px;font-weight:700;color:var(--muted);background:var(--soft);border-radius:7px;padding:3px 8px}.fc-m.sys.goal{color:#fff;background:linear-gradient(90deg,rgba(var(--acc-rgb),.85),rgba(var(--acc-rgb),.35));font-size:13px}.fc-m.sys.conc{background:rgba(var(--uic1_13_2r, 229, 96, 79), .18);color:var(--uic1_17_1, #ffb4a8)}.fc-alw>.fc-gpin{margin:0 0 4px;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
    + '.fc-m.don{border:1px solid rgba(var(--uic3_16_1r, 240, 178, 60), .45);background:linear-gradient(90deg,rgba(var(--uic3_16_1r, 240, 178, 60), .16),rgba(var(--uic3_16_1r, 240, 178, 60), .04));border-radius:8px;padding:5px 9px}.fc-m.don.big{border-color:var(--uic10_14_2, #c084fc);background:linear-gradient(90deg,rgba(var(--uic10_14_2r, 192, 132, 252), .25),rgba(var(--uic3_16_1r, 240, 178, 60), .12));box-shadow:0 0 12px rgba(var(--uic10_14_2r, 192, 132, 252), .25)}.fc-dh em{font-style:normal;font-weight:900;color:var(--uic3_17_2, #fbbf24)}.fc-m.don .fc-t{display:block;font-weight:600}'
    + '.fc-m.subm{font-size:12px;color:var(--muted)}'
    + '.fc-ch{display:inline-flex;gap:2px;vertical-align:-2px}.fc-ch i{font-style:normal;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 2px;border-radius:5px;font-weight:900;font-size:12.5px;border:2px solid currentColor;background:rgba(255,255,255,.06)}.fc-ch.gz{color:var(--uic1_14_2, #ff5a6a)}.fc-ch.cl{color:var(--acc)}.fc-ch.op{color:var(--uic8_14_1, #60a5fa)}'
    + '.fc-ft{display:flex;gap:12px;align-items:center;padding:6px 12px;border-top:1px solid var(--hair);font-size:11.5px;color:var(--muted)}.fc-ft b{color:var(--ink)}.fc-ai{margin-left:auto;color:var(--acc)}'
    + '.fc-don,.fc-hl{height:100%;overflow-y:auto;padding:10px 12px;display:grid;align-content:start;gap:6px}.fc-dsum{display:flex;align-items:baseline;gap:8px;padding:8px 10px;border-radius:9px;background:rgba(var(--uic3_16_1r, 240, 178, 60), .12)}.fc-dsum b{font-size:20px;color:var(--uic3_17_2, #fbbf24)}.fc-dsum small{color:var(--muted)}'
    + '.fc-drank{display:flex;flex-wrap:wrap;gap:6px}.fc-drank span{font-size:12px;background:var(--soft);border-radius:7px;padding:2px 8px}.fc-drank b{color:var(--uic3_17_2, #fbbf24)}'
    + '.fc-dl{display:grid;grid-template-columns:30px auto auto 1fr;gap:6px;align-items:baseline;font-size:12.5px}.fc-dl em,.fc-hi em{font-style:normal;color:var(--faint);font-variant-numeric:tabular-nums}.fc-dl u{text-decoration:none;color:var(--uic3_17_2, #fbbf24);font-weight:800}.fc-dl span{color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.fc-hi{display:grid;grid-template-columns:30px 22px 1fr;gap:6px;padding:7px 8px;border-radius:9px;background:var(--soft)}.fc-hi b{display:block;font-size:13px}.fc-hi span{display:block;font-size:12px;color:var(--muted)}'
    + '.fc-empty{color:var(--muted);font-size:12.5px;text-align:center;margin:30px 10px}'
    + '.fc-set{border-bottom:1px solid var(--hair);display:grid;grid-template-columns:78px minmax(0,1fr);gap:6px 10px;align-items:center;padding:10px 12px;border-top:1px solid var(--hair);background:var(--soft);font-size:12px}.fc-set label{line-height:1.25;color:var(--muted);font-weight:700}.fc-seg{display:flex;flex-wrap:wrap;gap:4px;min-width:0}.fc-seg button{flex:1 1 auto;min-width:min(54px,100%);max-width:100%;white-space:normal;overflow-wrap:anywhere;border:1px solid var(--line);background:var(--panel);border-radius:7px;padding:3px 4px;font-size:12px}.fc-seg button.on{background:rgba(var(--acc-rgb),.22);border-color:var(--acc);font-weight:800}.fc-offb{grid-column:1/-1}'
    + '.fc.off .fc-hd{border:0}.fc-onb{margin-left:auto}'
    + '.fc-body:has(>.fc-alw){display:flex;flex-direction:column}.fc-body>.fc-alw{flex:none;position:relative;z-index:2}.fc[data-fc] .fc-alw,.fc[data-fc] .fc-pxpin{max-height:38%;overflow:auto}.fc-body>.fc-alw:empty{display:none}.fc-body>.fc-alw>.fc-al{position:relative!important;top:auto!important;left:auto!important;right:auto!important;margin:6px 10px 2px}.fc-body:has(>.fc-alw)>.fc-list{flex:1 1 0;min-height:0;height:auto}'   /* al-flow-v1 */
    + '.fc-body{position:relative}.fc-al{position:absolute;z-index:2;top:8px;left:10px;right:10px;display:flex;gap:10px;align-items:center;padding:9px 12px;border-radius:11px;background:linear-gradient(135deg,var(--uin10, #2a1f08),var(--uin8, #1b1406));border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .6);box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 18px rgba(var(--uic3_17_2r, 251, 191, 36), .18);animation:fcAl 7s ease both}.fc-al>i{font-style:normal;font-size:26px}.fc-al b{display:block;font-size:13px;color:var(--uic3_18_1, #fde68a)}.fc-al em{display:block;font-style:normal;font-weight:900;font-size:16px;color:var(--uic3_17_2, #fbbf24)}.fc-al span{display:block;font-size:12.5px;color:var(--uin39, #f3f4f6)}'
    + '.fc-al.big{border-color:var(--uic10_14_2, #c084fc);background:linear-gradient(135deg,var(--uic10_5_0, #2b1640),var(--uin8, #1a1206));box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 24px rgba(var(--uic10_14_2r, 192, 132, 252), .35)}.fc-al.sub{border-color:rgba(var(--uic8_14_1r, 96, 165, 250), .6);background:linear-gradient(135deg,var(--uin9, #0f1d33),var(--uin7, #0b1220))}.fc-al.sub em{color:var(--uic8_16_1, #93c5fd)}.fc-al.sub b{color:var(--uin37, #dbeafe)}'
    + '@keyframes fcAl{0%{opacity:0;transform:translateX(40px)}6%{opacity:1;transform:none}90%{opacity:1;transform:none}100%{opacity:0;transform:translateX(40px)}}'
    + '.fc-m{font-size:14.5px;line-height:1.5}.fc-m.sys{font-size:13px}'   // chatcalm-v1 (jacob 12-03: bigger, calmer, staff lines stand out)
    + '.fc-m.st-bj,.fc-m.st-mgr{border-left:3px solid;border-radius:6px;padding:2px 8px 2px 7px;margin:1px 0}.fc-m.st-bj{background:rgba(var(--uic1_13_2r, 229, 72, 77), .15);border-color:var(--uic1_13_2, #e5484d)}.fc-m.st-mgr{background:rgba(var(--uic5_12_1r, 47, 158, 110), .15);border-color:var(--uic5_12_1, #2f9e6e)}.fc-m.st-bj .fc-t,.fc-m.st-mgr .fc-t{font-weight:800}'
    + '.fc-m.sys{text-align:center;font-size:14px;font-weight:900;letter-spacing:.3px;padding:6px 10px;margin:5px 0;border-radius:8px;color:#fff;background:linear-gradient(90deg,transparent,rgba(255,255,255,.13) 18%,rgba(255,255,255,.13) 82%,transparent);border-top:1px solid rgba(255,255,255,.16);border-bottom:1px solid rgba(255,255,255,.16)}'   // jacob: event lines (후반 시작 …) centred, bold, unlike chat
    + 'html[data-theme=light] .fc-m.sys{color:var(--uin11, #1f2937);background:linear-gradient(90deg,transparent,rgba(0,0,0,.07) 18%,rgba(0,0,0,.07) 82%,transparent);border-color:rgba(0,0,0,.14)}'
    + '.fc-m.sys.goal{text-align:center;font-size:14.5px;font-weight:900;letter-spacing:.2px;padding:5px 8px;color:#fff;background:linear-gradient(90deg,var(--uic5_8_1, #0b5e2c),var(--uic5_11_1, #13893f) 50%,var(--uic5_8_1, #0b5e2c))}.fc-m.sys.goal .fc-t{color:#fff!important}'
    + '.fc-bd.bj,.fc-bd.mgr,.fc-bd.pl{display:inline-block;font-size:10px;font-weight:900;border-radius:4px;padding:0 5px;margin-right:4px;line-height:16px;vertical-align:1px}.fc-bd.bj{background:var(--uic1_13_2, #e5484d);color:#fff}.fc-bd.mgr{background:var(--uic5_12_1, #2f9e6e);color:#fff}.fc-bd.pl{background:var(--uic9_11_2, #2563eb);color:#fff}.fc-n.st-pl{color:var(--uic9_15_1, #8ab4ff)!important}.ov-fan .fc-bd.pl{display:inline-block;font-size:10.5px;font-weight:900;border-radius:4px;padding:0 5px;line-height:16px;color:#fff;background:var(--uic9_11_2, #2563eb)}.fc-n.st-bj{color:var(--uic1_15_1, #ff8a8f)!important}.fc-n.st-mgr{color:var(--uic5_16_1, #5fd4a0)!important}'
    + '.fc-bd.me{display:inline-block;font-size:10px;font-weight:900;border-radius:4px;padding:0 5px;margin-right:4px;line-height:16px;vertical-align:1px;background:linear-gradient(90deg,var(--uic3_16_1, #f2ad3d),var(--uic3_18_1, #ffd479));color:var(--uin8, #1a1407)}.fc-n.st-me{color:var(--uic3_18_1, #ffd479)!important}'
    + '.fc-in{display:flex;align-items:center;gap:6px;padding:7px 10px;border-top:1px solid var(--hair);background:var(--soft)}.fc-in input{flex:1;min-width:0;border:1px solid var(--line);background:var(--panel);color:var(--ink);border-radius:8px;padding:6px 10px;font:inherit;font-size:13px}.fc-in input:focus{outline:none;border-color:var(--acc)}.fc-in button{border:0;border-radius:8px;padding:6px 12px;font-weight:800;font-size:12.5px;background:var(--acc);color:var(--on-acc)}.fc-in .fc-bd.me{flex:none}'
    + '.fc-tier{font-style:normal;font-size:12px;margin-right:2px}.fc-n.t-king{text-shadow:0 0 8px rgba(var(--uic3_17_2r, 251, 191, 36), .7)}.fc-n.t-hot{text-shadow:0 0 6px rgba(var(--uic10_14_2r, 192, 132, 252), .6)}'
    + '.fc-lv{display:inline-block;font-style:normal;font-size:9.5px;font-weight:900;min-width:17px;text-align:center;line-height:14px;border-radius:7px;padding:0 4px;margin-right:4px;vertical-align:1px;color:var(--uin7, #0b101a);background:var(--uin29, #9aa8bc)}.fc-lv.l2{background:var(--uic5_16_2, #4ade80)}.fc-lv.l3{background:var(--uic8_14_1, #60a5fa)}.fc-lv.l4{background:linear-gradient(90deg,var(--uic10_14_2, #c084fc),var(--uic3_17_2, #fbbf24))}'
    + '.fc-club{padding:0 0 4px;border-bottom:1px solid var(--hair);margin-bottom:4px}.fc-club h5{margin:0 0 6px;font-size:12px;color:var(--muted)}.fc-cl{display:grid;grid-template-columns:18px 1fr auto;gap:6px;align-items:center;font-size:12.5px;padding:3px 0}.fc-cl i{font-style:normal;color:var(--faint);font-weight:800}.fc-cl small{color:var(--faint)}.fc-cl u{text-decoration:none;color:var(--uic3_17_2, #fbbf24);font-weight:800}'
    + '@keyframes fcIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'
    + 'html[data-theme="light"] .fc-m.sys.conc{color:var(--uic1_9_2, #a81600)}html[data-theme="light"] .fc-bd.rv{color:var(--uic9_10_2, #1d4ed8)}html[data-theme="light"] .fc-m .fc-n{filter:brightness(.62) saturate(1.3)}';
  (function () { if (document.getElementById('fc-css')) return; var st = document.createElement('style'); st.id = 'fc-css'; st.textContent = CSS + (IS_OV ? fanSetCss() : ''); document.head.appendChild(st); })();

  // ══ 🛍 꾸미기 상점 (jacob 2026-12-02): the fans' made-up donations become points that dress up the 경기 중 screen,
  // and only that screen (every rule is scoped to .mtc-live.full, so the rest of Yagobi and the overlay stay as they are).
  // Kept per career in the fan club store: FC.shop = { earned, spent, own: { 'cat.id': 1 }, eq: { cat: id }, snd, log, sea }.
  // Nothing here is real money. v2 (jacob: "팀 규모, 인기도, 순위, 대회 위상 다 고려해서 경기마다 들어오는 돈 달라야"):
  // each match pays by the club's size and the match's size, and the prices are set so most things take a few seasons,
  // the 전설 ones about five and the 신화 ones about ten seasons of a mid-table Championship side (bought along the way).
  //   per match = 250,000 × (league × crowd × fan mood × table place)^0.6 × competition × round × run-in × result × gear
  //   a season of ~50 matches: League Two minnow ≈ 4.5M · Championship mid-table ≈ 10M · Premier League giant ≈ 22M
  var SHOP = [
    { cat: 'chat', name: '💬 채팅창 테마', items: [['base', '기본', 0], ['glass', '다크 글래스', 300000], ['neon', '네온 사인', 600000], ['crt', '레트로 CRT', 600000], ['club', '클럽 컬러', 1500000], ['gold', '골드 VIP', 2800000], ['aurora', '오로라', 6000000], ['holo', '홀로그램', 14000000], ['diamond', '다이아몬드', 110000000], ['paper', '신문지', 400000], ['mint', '민트 소다', 450000], ['sunset', '노을', 1000000], ['pixel', '픽셀 아케이드', 1200000], ['ice', '아이스', 1800000], ['stadium', '전광판', 3000000], ['royal', '로열 퍼플', 5000000], ['matrix', '매트릭스', 11000000]] },
    { cat: 'title', name: '🎖 감독 칭호', note: '채팅 아래에 붙고, 팬들이 이 칭호로 불러요 · 🎟 한정은 조건을 채운 날에만 살 수 있어요', items: [['base', '감독', 0, '🧢'], ['tactic', '전술 장인', 300000, '🧠'], ['escape', '강등 탈출 장인', 300000, '🧯'], ['youth', '유스 아버지', 300000, '🌱'], ['wall', '짠물 수비 장인', 400000, '🧱'], ['promo', '승격 청부사', 600000, '🚀'], ['roman', '낭만 축구', 900000, '🎻'], ['prof', '교수님', 1800000, '🎓'], ['iron', '강철 멘탈', 2200000, '🛡'], ['magic', '마법사', 2800000, '🪄'], ['giant', '거인 사냥꾼', 4000000, '🗡'], ['king', '우승 청부사', 9000000, '🏆'], ['legend', '명장', 55000000, '🌟'], ['goat', '살아있는 전설', 120000000, '🐐'], ['final', '결승의 승부사', 2500000, '🏆', 'final'], ['euro', '유럽의 밤', 1800000, '🌍', 'euro'], ['loyal', '50경기 동행', 1200000, '🤝', 'm50'], ['hype', '흥행 보증수표', 3000000, '💸', 'bigday'], ['veteran', '3시즌 베테랑', 6000000, '🎖️', 's3']] },
    { cat: 'goal', name: '⚽ GOAL 연출', items: [['base', '기본', 0], ['fire', '불꽃', 500000], ['slash', '사선 슬래시', 700000], ['neon', '사이버 네온', 900000], ['pixel', '8비트', 900000], ['flash', '카메라 플래시', 1000000], ['bolt', '번개', 2200000], ['scarf', '머플러 웨이브', 3000000], ['sakura', '벚꽃', 3500000], ['fwork', '불꽃놀이', 4000000], ['cards', '카드섹션', 5000000], ['space', '우주', 13000000], ['gold', '황금 트로피', 14000000], ['dragon', '드래곤', 60000000], ['phoenix', '황금 불사조', 130000000]] },
    { cat: 'horn', name: '📯 골 사운드', note: '우리 골이 들어가면 울려요 (소리 설정을 따라요)', items: [['base', '없음', 0], ['horn', '경적', 350000], ['crowd', '함성', 900000], ['fanfare', '8비트 팡파르', 1200000], ['bells', '승리의 종', 3500000], ['orch', '오케스트라', 15000000]] },
    { cat: 'emote', name: '😆 응원 이모티콘', note: '산 팩은 팬들이 채팅에서 써요', multi: true, items: [['cheer', '응원 팩', 300000, ['🔥 가즈아', '📣 함성', '🧣 머플러']], ['boss', '감독 팩', 400000, ['🧠 수읽기', '🎯 교체 적중', '🧯 강등 탈출']], ['meme', '밈 팩', 600000, ['🍿 팝콘각', '🛌 침대축구', '🚌 버스 주차']], ['local', '동네 사랑 팩', 1500000, ['🏟 우리 동네', '🍺 펍 응원', '🚂 원정 열차']], ['record', '기록 팩', 3500000, ['📈 연승', '🧤 클린시트', '🎩 해트트릭']], ['legend', '레전드 팩', 50000000, ['🐐 GOAT', '👑 왕조', '🌟 전설']]] },
    { cat: 'mascot', name: '🧸 마스코트 스티커', note: '채팅창 모서리에 앉아 있어요', items: [['base', '없음', 0], ['lion', '사자', 300000, '🦁'], ['wolf', '늑대', 300000, '🐺'], ['eagle', '독수리', 400000, '🦅'], ['bear', '곰', 400000, '🐻'], ['fox', '여우', 600000, '🦊'], ['tiger', '호랑이', 1500000, '🐯'], ['shark', '상어', 2200000, '🦈'], ['unicorn', '유니콘', 12000000, '🦄'], ['dragon', '용', 85000000, '🐉']] },
    { cat: 'entry', name: '🚪 팬 입장 효과', note: '💚💜👑 팬이 경기에서 처음 채팅할 때', items: [['base', '없음', 0], ['spark', '반짝 입장', 900000], ['vip', 'VIP 레드카펫', 4000000], ['royal', '로열 팡파르', 20000000]] },
    { cat: 'sb', name: '📺 스코어보드 프레임', items: [['base', '기본', 0], ['carbon', '카본', 400000], ['gold', '골드 프레임', 900000], ['neon', '네온 테두리', 900000], ['ruby', '루비', 2800000], ['sapphire', '사파이어', 2800000], ['holo', '홀로그램', 9000000], ['diamond', '레전드 다이아', 115000000]] },
    { cat: 'bg', name: '🌌 경기 화면 배경', items: [['base', '기본', 0], ['night', '경기장 야경', 900000], ['rain', '비 오는 날', 1500000], ['snow', '눈 오는 날', 1500000], ['aurora', '오로라', 7000000], ['home', '홈 구장 불빛', 16000000], ['galaxy', '은하수', 95000000]] },
    { cat: 'pitch', name: '🏟 2D 피치', items: [['base', '기본', 0], ['check', '체크 잔디', 400000], ['night', '야간 조명', 1000000], ['chalk', '레트로 칠판', 1500000], ['rain', '빗속 경기', 2200000], ['snow', '설원', 2200000], ['sunset', '석양', 4000000], ['gold', '금빛 잔디', 75000000]] },
    { cat: 'rt', name: '⭐ 평점 배지 색', items: [['base', '기본', 0], ['pastel', '파스텔', 350000], ['neon', '네온', 500000], ['mono', '블랙 & 골드', 900000], ['heat', '열화상', 900000], ['metal', '메탈', 2200000], ['aurora', '오로라', 5500000]] },
    { cat: 'crown', name: '👑 MVP 왕관', note: '지금 평점 1등 선수에게', items: [['base', '없음', 0], ['on', '왕관', 1200000, '👑'], ['fire', '불꽃 왕관', 4000000, '🔥'], ['diamond', '다이아 왕관', 18000000, '💎']] },
    { cat: 'flow', name: '📈 경기 흐름 그래프', items: [['base', '기본', 0], ['mono', '모노', 300000], ['neon', '네온 라인', 500000], ['sunset', '선셋', 500000], ['ice', '아이스', 500000], ['rainbow', '무지개', 2800000], ['laser', '레이저', 11000000]] },
    { cat: 'alert', name: '🪙 Y코인 알림 효과', note: '소리는 아래에서 끌 수 있어요', items: [['base', '기본 (소리 없음)', 0], ['pop', '폭죽 팡', 400000], ['retro', '8비트 띠링', 600000], ['super', '슈퍼챗 골드', 1200000], ['fireworks', '불꽃놀이', 3500000], ['rocket', '우주선', 9000000], ['goldrain', '황금 비', 65000000]] },
    { cat: 'cap', name: '🗨️ 비서 자막', note: '경기 중 FM 화면 위 비서 말풍선', items: [['base', '말풍선', 0], ['dark', '다크 말풍선', 300000], ['chat', '메신저', 600000], ['comic', '만화', 1000000], ['cast', '방송 패널', 2200000], ['neon', '네온', 4000000], ['gold', '골드 VIP', 12000000], ['holo', '홀로그램', 50000000],
      ['mint', '민트', 300000], ['pink', '핑크', 300000], ['lav', '라벤더', 300000], ['sky', '하늘', 300000], ['paper', '신문', 400000], ['sticky', '포스트잇', 400000], ['hand', '손글씨 노트', 500000], ['chalk', '칠판', 500000],
      ['glass', '글래스', 600000], ['wood', '나무', 600000], ['carbon', '카본', 900000], ['marble', '대리석', 1200000], ['team', '팀 컬러', 800000], ['team2', '팀 컬러 라인', 1200000],
      ['pixel', '8비트 픽셀', 900000], ['retro', '레트로', 900000], ['lcd', '계산기 LCD', 1000000], ['crt', 'CRT 모니터', 1200000], ['term', '해커 터미널', 1500000],
      ['ticker', '중계 자막', 1000000], ['card', '옐로카드', 1000000], ['pitch', '잔디', 1200000], ['var', 'VAR', 2000000],
      ['sakura', '벚꽃 봄', 1500000], ['summer', '여름 바다', 1500000], ['autumn', '가을 단풍', 1500000], ['winter', '겨울 눈', 1500000], ['spooky', '할로윈', 1800000], ['xmas', '크리스마스', 2000000, '', 'dec'], ['boxing', '박싱데이', 2500000, '', 'boxing'],
      ['ruby', '루비', 4000000], ['sapph', '사파이어', 4000000], ['emer', '에메랄드', 4000000], ['fire', '불꽃', 5500000], ['ice', '얼음', 5500000], ['galaxy', '은하수', 7500000], ['rainbow', '무지개', 14000000], ['diamond', '다이아몬드', 70000000]] },
    { cat: 'frame', name: '🖼️ 비서 사진 액자', note: '비서 자막과 비서 설정에 보이는 사진 테두리', items: [['base', '없음', 0, '⬜'], ['scarf', '응원 머플러', 400000, '🧣'], ['neon', '네온', 600000, '💡'], ['laurel', '월계관', 1200000, '🌿'], ['trophy', '우승 트로피', 3000000, '🏆', 'trophy']] },
    { cat: 'gpack', name: '⚽ 골 특수 대사', note: '골이 터지면 비서가 특별한 대사로 외쳐요', multi: true, items: [['gpack', '골 특수 대사 팩', 500000, '⚽']] },
    { cat: 'speech', name: '📣 라커룸 연설 팩', note: '하프타임 팝업의 팀 토크 대사 묶음이에요. 사면 그 말투로 연설할 수 있어요 (효과는 FM 팀 토크와 같아요)', multi: true, items: [['thunder', '헤어드라이어', 900000, '⚡'], ['eyebrow', '눈썹 하나', 1200000, '🤨'], ['metal', '헤비메탈', 1200000, '🤘'], ['special', '스페셜 원', 2000000, '😏'], ['professor', '교수님', 1100000, '🎓'], ['genius', '15번 패스', 2000000, '🧠'], ['warrior', '한 경기씩', 1100000, '⚔️'], ['loco', '엘 로코', 1200000, '📓'], ['warhorse', '승격 장인', 900000, '🐴'], ['mentor', '다정한 멘토', 600000, '🧑‍🏫'], ['bigbro', '동네 큰형', 700000, '🤜'], ['mz', 'MZ 감독', 800000, '😎'], ['sage', '노장의 한마디', 1000000, '🧙']] },
    { cat: 'voice', name: '🗣️ 비서 말투 팩', note: '사면 비서 설정의 말투에서 고를 수 있고, 장착하면 바로 그 말투로 말해요', items: [['base', '지금 말투 그대로', 0], ['caster', '🎙️ 해설위원', 1500000, '🎙️'], ['busan', '🌊 부산 사투리', 1800000, '🌊'], ['butler', '🎩 집사', 2200000, '🎩'], ['idol', '🎤 아이돌 매니저', 2500000, '🎤'], ['cold', '🧊 냉철한 분석가', 3500000, '🧊'], ['sage', '🧙 축구 도사', 6000000, '🧙']] },
    { cat: 'nick', name: '✨ 팬 닉네임 효과', note: '팬클럽 이상(💚 💜 👑) 팬들의 닉네임이 빛나요', items: [['base', '기본', 0], ['glow', '은은한 빛', 450000], ['gold', '황금 글씨', 1200000], ['fire', '불꽃', 2000000], ['ice', '얼음', 2000000], ['rainbow', '무지개', 5000000], ['galaxy', '은하수', 13000000]] },
    { cat: 'flag', name: '🚩 응원 걸개', note: '채팅창 맨 위에 걸리는 우리 팬들의 걸개', items: [['base', '없음', 0], ['love', '천 걸개 · 우리 팀 사랑해', 300000, '{c} 사랑해'], ['never', '천 걸개 · 끝까지 함께', 500000, '끝까지 함께'], ['twelve', 'LED · 우리가 12번째 선수', 1000000, '우리가 12번째 선수'], ['home', 'LED · 여기는 우리 팀의 홈', 1600000, '여기는 {c}의 홈'], ['forever', '불꽃 · 우리 팀 FOREVER', 4000000, '{c} FOREVER'], ['legend', '황금 · 전설은 계속된다', 12000000, '전설은 계속된다']] },
    { cat: 'boost', name: '📈 시청자 부스트', note: '시청자 수가 늘어나요 (빅매치면 더). 화면 연출만, 수입은 그대로', items: [['base', '없음', 0], ['hot', '🔥 화제의 경기', 900000, 1.15], ['trend', '📈 실시간 인기', 3500000, 1.35], ['mega', '🚀 역대급 동접', 16000000, 1.7]] },
    { cat: 'gear', name: '🎥 방송 장비', note: '살수록 경기마다 들어오는 돈이 늘어요 (모두 모으면 +32%)', multi: true, items: [['mic', '방송 마이크 +3%', 900000, 3], ['cam', '4K 카메라 +5%', 2800000, 5], ['light', '조명 세트 +6%', 5500000, 6], ['studio', '전용 스튜디오 +8%', 16000000, 8], ['drone', '드론 중계 +10%', 75000000, 10]] }
  ];
  // ⚖️ jacob's curve (2026-12-02): favourites in season 1, core look by ~3, 60–70% of 일반~영웅 + a 전설 by ~5,
  // everything but 신화 by ~10, 신화 too by ~17 seasons (seasons counted over all saves when the shop is shared).
  // The list above keeps its old numbers; this maps them once: ×0.45, and 신화 grows slower above the 전설 line.
  function priceCurve(p) { if (!p) return 0; var v = p <= 25000000 ? p * 0.45 : 25000000 * 0.45 + (p - 25000000) * 0.08; return v < 1000000 ? Math.round(v / 10000) * 10000 : Math.round(v / 100000) * 100000; }
  SHOP.forEach(function (g) { g.items.forEach(function (it) { if (it[2]) it[2] = priceCurve(it[2]); }); });
  // 🖥️ live-screen widget skins (jacob 2026-12-02): drawn by the scoreboard / legends side from body classes ysk-<cat>-<id>;
  // prices are final (Y × 100, no curve) and sit on the tier lines: 일반 ≤2,700 · 희귀 ≤11,300 · 영웅 ≤36,000 · 전설 ≤112,500 · 신화 above
  var WIDGET_CATS = ['sbst', 'mom', 'q15', 'bmi'];
  var SH10 = ['htb', 'opn', 'cer', 'nxc', 'scb', 'pfin'];   // shop10-v1: categories mod-shop10.js adds (lazy)
  [{ cat: 'sbst', name: '🖥️ 스코어보드 스타일', note: '경기 화면 스코어보드 모양 · 희귀 이상은 움직이고, 골이 들어가면 그 모양만의 골 연출이 나와요 (3D 경기 화면 위 골 팝업도 같은 모양)', items: [['base', '프리미엄 글래스 (기본)', 0, '🪟'], ['minimal', '미니멀 라이트', 900, '⚪'], ['gloss', '글로시 밴드', 1200, '📺'], ['slim', '슬림 바', 1200, '➖'], ['split', '스플릿 듀얼', 1500, '🌗'], ['flat', '플랫 미니멀', 2000, '🟦'], ['bcast', '방송국 B', 6000, '📡'], ['arcade', '레트로 아케이드', 7000, '👾'], ['neon', '네온 사인', 8000, '🌃'], ['led', '전광판 LED', 9000, '💡'], ['glitch', '네온 글리치', 9000, '📺'], ['sakura', '벚꽃', 9500, '🌸'], ['synth', '신스웨이브 선셋', 10500, '🌅'], ['chrome', '크롬 메탈', 18000, '🪩'], ['ice', '아이스', 20000, '🧊'], ['flame', '불꽃', 22000, '🔥'], ['scarf', '머플러 웨이브', 24000, '🧣'], ['storm', '번개 폭풍', 26000, '⚡'], ['holo', '홀로그램', 30000, '🔮'], ['night', '나이트 스타디움', 34000, '🏟️'], ['aurora', '오로라', 60000, '🌌'], ['gold', '순금 트로피', 80000, '🏆'], ['galaxy', '은하 소용돌이', 90000, '🌀'], ['champ', '챔피언 퍼레이드', 105000, '🎊'], ['cosmic', '우주', 200000, '🪐'], ['phoenix', '황금 불사조', 280000, '🕊️'], ['dragon', '드래곤', 350000, '🐉']] },
   { cat: 'mom', name: '🌊 모멘텀 게이지', note: '경기 흐름 게이지 모양', items: [['base', '기본', 0, '〰️'], ['wave', '파도', 1500, '🌊'], ['fire', '불길', 4000, '🔥'], ['pulse', '심전도', 6000, '💓'], ['lava', '용암', 15000, '🌋'], ['aurora', '오로라', 28000, '🌌'], ['thunder', '천둥 번개', 70000, '⚡']] },
   { cat: 'q15', name: '⏱️ 15분 패널', note: '15분마다 나오는 구간 정리 패널', items: [['base', '기본', 0, '⏱️'], ['card', '카드형', 1500, '🃏'], ['glass', '유리', 3500, '🧊'], ['paper', '스포츠 신문', 6000, '📰'], ['neon', '네온', 12000, '🌃'], ['film', '필름 릴', 25000, '🎞️']] },
   { cat: 'bmi', name: '🔥 빅매치 인트로', note: '더비 · 결승 같은 빅 매치 날 시작 연출', items: [['base', '기본', 0, '🎬'], ['smoke', '홍염 연기', 5000, '💨'], ['tifo', '대형 티포', 12000, '🚩'], ['fireworks', '불꽃놀이', 30000, '🎆'], ['drone', '드론 라이트쇼', 90000, '🛸'], ['stadium', '스타디움 레이저쇼', 220000, '🏟️']] }
  ].forEach(function (g) { g.items.forEach(function (it) { it[2] = it[2] * 100; }); var at = -1; SHOP.forEach(function (x, k) { if (x.cat === 'flow') at = k; }); SHOP.splice(at >= 0 ? at + 1 : SHOP.length, 0, g); });
  // v520menu: 카드 테두리 (a glow around every player card) and 덱 배경 (behind the season deck)
  [{ cat: 'cframe', name: '🎴 카드 테두리', note: '카드 앨범 · 시즌 덱의 선수 카드 둘레 빛 (카드 등급 색은 그대로)', items: [['base', '없음', 0, '🎴'], ['silver', '실버 라인', 2000, '🥈'], ['holo', '홀로그램', 6000, '🌈'], ['neon', '네온', 6000, '💡'], ['gold', '24K 골드', 18000, '🥇'], ['galaxy', '은하수', 45000, '🌌']] },
   { cat: 'dbg', name: '🃏 덱 배경', note: '시즌 덱 화면 뒤 배경', items: [['base', '기본', 0, '🃏'], ['grass', '잔디', 1800, '🌱'], ['tunnel', '선수 입장 터널', 5000, '🚇'], ['night', '경기장 야경', 8000, '🏟️'], ['tifo', '대형 티포', 20000, '🚩'], ['gold', '황금 전당', 60000, '🏛️']] }
  ].forEach(function (g) { g.items.forEach(function (it) { it[2] = it[2] * 100; }); WIDGET_CATS.push(g.cat); SHOP.push(g); });
  // 🛍 shop v2 (jacob 2026-12-03 "다른 애들도 종류 더 많이"): more looks in every category. Prices are final (Y × 100, no curve) on the tier lines.
  // The tiers look clearly different: 일반 = flat colours · 희귀 = texture/gradient · 영웅 = one motion · 전설 = layered motion + glow · 신화 = a whole show.
  var SHOP_MORE = {
    chat: [['chalk', '전술 칠판', 1500], ['cotton', '솜사탕', 1800], ['night', '한밤 블루', 2200], ['carbon', '카본 파이버', 5500], ['retro', '80s 레트로', 8000], ['lava', '용암', 22000], ['storm', '번개 폭풍', 30000], ['champ', '챔피언 골드', 85000], ['cosmos', '코스믹', 260000]],
    nick: [['mint', '민트', 1200], ['pink', '핑크', 1200], ['neon', '네온 사인', 6000], ['glitch', '글리치', 20000], ['crown', '금관', 75000], ['plasma', '플라즈마', 180000]],
    alert: [['bubble', '말풍선', 1500], ['ticket', '경기 티켓', 2400], ['neon', '네온', 7000], ['confetti', '꽃가루 폭탄', 24000], ['trophy', '우승 퍼레이드', 90000], ['meteor', '유성우', 240000]],
    rt: [['mint', '민트', 1200], ['street', '흑백 스트리트', 1600], ['candy', '캔디', 6000], ['pulse', '펄스', 18000], ['gem', '보석', 60000]],
    flow: [['forest', '숲', 1200], ['royal', '로열', 2000], ['candy', '캔디', 4500], ['plasma', '플라즈마 흐름', 20000]],
    pitch: [['stripe', '넓은 줄무늬', 1500], ['dry', '한여름 잔디', 2000], ['retro', '픽셀 잔디', 6000], ['neon', '네온 그리드', 25000], ['aurora', '오로라 필드', 95000]],
    bg: [['dusk', '해질녘', 2000], ['fog', '안개 낀 밤', 7000], ['flares', '홍염 응원', 28000], ['tifo', '대형 카드섹션', 80000], ['nebula', '성운 폭풍', 220000]],
    crown: [['laurel', '월계관', 5000, '🌿'], ['star', '별 왕관', 16000, '⭐'], ['thunder', '번개 왕관', 55000, '⚡'], ['cosmic', '은하 왕관', 150000, '🪐']],
    mascot: [['penguin', '펭귄', 1400, '🐧'], ['frog', '개구리', 1400, '🐸'], ['hamster', '햄스터', 1600, '🐹'], ['panda', '판다', 2000, '🐼'], ['owl', '부엉이', 2400, '🦉'], ['octopus', '문어', 5500, '🐙'], ['dino', '공룡', 8000, '🦖'], ['robot', '로봇', 22000, '🤖'], ['alien', '외계인', 60000, '👽'], ['tbird', '썬더버드', 200000, '🦅']],
    emote: [['weather', '날씨 팩', 1800, ['☔ 비가 와도 응원', '❄️ 침착하게', '☀️ 오늘도 빛나자']], ['derby', '더비 팩', 4000, ['⚔️ 투지', '📢 목소리 모아', '🔥 힘내자']], ['tactic', '전술 팩', 6000, ['🧩 압박 성공', '🎯 역습 한 방', '🧱 두 줄 수비']], ['drama', '드라마 팩', 20000, ['😱 극장골', '🫣 VAR 확인 중', '🥹 눈물의 세리머니']]],
    horn: [['airhorn', '에어혼', 1800], ['drum', '응원 북', 6000], ['choir', '관중 합창', 24000], ['anthem', '승리의 행진', 160000]],
    entry: [['wave', '손 흔들며 입장', 1500], ['confetti', '꽃가루 입장', 7000], ['neon', '네온 사인 입장', 24000], ['legend', '레전드 입장', 150000]],
    flag: [['scarf', '머플러 걸개 · 우린 {c}', 2000, '우린 {c}'], ['neon', '네온 · 오늘도 이긴다', 6000, '오늘도 이긴다'], ['holo', '홀로그램 · {c} 가즈아', 26000, '{c} 가즈아'], ['tifo', '초대형 티포 · 우리는 {c}', 130000, '우리는 {c}']],
    cframe: [['ruby', '루비', 4500, '❤️'], ['fire', '불꽃', 22000, '🔥'], ['prism', '프리즘', 140000, '💠']],
    dbg: [['chalk', '전술 칠판', 2200, '📋'], ['rain', '빗속 경기장', 7500, '🌧️'], ['aurora', '오로라 밤하늘', 32000, '🌌']]
  };
  var FLAG_ST = { base: 'none', love: 'cloth', never: 'cloth', twelve: 'led', home: 'led', forever: 'fire', legend: 'gold', scarf: 'scarf', neon: 'neon', holo: 'holo', tifo: 'tifo' };
  Object.keys(SHOP_MORE).forEach(function (c) { var g = null; SHOP.forEach(function (x) { if (x.cat === c) g = x; }); if (!g) return; SHOP_MORE[c].forEach(function (it) { if (g.items.some(function (o) { return o[0] === it[0]; })) return; var x = it.slice(); x[2] = x[2] * 100; g.items.push(x); }); });
  // 🚪 entrance lines, one place for the chat and the preview
  function entTxt(e, badge, nick) {
    var b = '<b>' + esc(nick) + '</b>';
    return e === 'myst' ? '🌌 하늘이 열립니다… ' + badge + ' ' + b + '님 강림!! 🌠' : e === 'legend' ? '🌟 전설이 왔다 ' + badge + ' ' + b + '님 입장! 관중석 전체 기립 👏👏' : e === 'royal' ? '🎺 ' + badge + ' ' + b + '님 입장! 모두 기립!' : e === 'neon' ? '💡 ' + badge + ' ' + b + ' 님 입장' : e === 'vip' ? '🟥 VIP ' + badge + ' ' + b + '님이 레드카펫을 밟고 입장'
      : e === 'confetti' ? '🎊 ' + badge + ' ' + b + '님 입장! 꽃가루 뿌려요' : e === 'wave' ? '👋 ' + badge + ' ' + b + '님이 손 흔들며 입장' : '✨ ' + badge + ' ' + b + '님 입장';
  }
  // 🛍 shop v2 looks (live screen + the shop card samples share the classes)
  (function () {
    if (document.getElementById('ysk-more')) return;
    var L = '.mtc-live.full', r = '', B = function (k) { return 'body.ysk-' + k + ' ' + L; };
    var CH = function (k, card, ttl, line, smp, si) { r += B('chat-' + k) + ' .card.fc{' + card + '}' + (ttl ? B('chat-' + k) + ' .card.fc .fc-ttl{' + ttl + '}' + B('chat-' + k) + ' .card.fc .fc-tabs button.on{color:inherit;box-shadow:inset 0 -2px 0 currentColor}' : '') + (line ? B('chat-' + k) + ' .card.fc .fc-t{' + line + '}' : '') + '.sh-chat.ysk-chat-' + k + '{' + smp + '}.sh-chat.ysk-chat-' + k + ' i{' + si + '}'; };
    // ── chat window ── 일반: flat
    CH('chalk', 'background:#1f2d27;border:3px solid #6b4a2b;box-shadow:inset 0 0 30px rgba(0,0,0,.35)', 'color:#f1f5e8;font-family:"Comic Sans MS","Segoe Print",cursive', 'color:#eef0e6', 'background:#263a32;border:2px solid #6b4a2b', 'background:#e8e8dc');
    CH('cotton', 'background:linear-gradient(180deg,#2c1c34,#1c2238);border:1px solid #f9a8d4', 'color:#f9a8d4', 'color:#fdf2f8', 'background:linear-gradient(135deg,#3b2240,#1e2b4a);border-color:#f9a8d4', 'background:#fbcfe8');
    CH('night', 'background:#0a1534;border:1px solid #3b82f6', 'color:#93c5fd', '', 'background:#0a1534;border-color:#3b82f6', 'background:#93c5fd');
    // 희귀: texture / gradient
    CH('carbon', 'background:repeating-linear-gradient(45deg,#14161b 0 4px,#1d2027 4px 8px);border:1px solid #4b5563;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 8px 22px rgba(0,0,0,.45)', 'color:#e5e7eb;letter-spacing:.06em', '', 'background:repeating-linear-gradient(45deg,#14161b 0 3px,#22252d 3px 6px);border-color:#6b7280', 'background:#d1d5db');
    CH('retro', 'background:linear-gradient(0deg,rgba(244,114,182,.22) 1px,transparent 1px) 0 100%/100% 18px,linear-gradient(90deg,rgba(244,114,182,.18) 1px,transparent 1px) 0 0/26px 100%,linear-gradient(180deg,#2b0f3a,#120a24 70%);border:1px solid #f472b6;box-shadow:0 0 18px rgba(244,114,182,.25)', 'background:linear-gradient(90deg,#f472b6,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent', 'color:#fde7f3', 'background:linear-gradient(180deg,#3b1050,#1a0d33);border-color:#f472b6', 'background:linear-gradient(90deg,#f472b6,#fbbf24)');
    // 영웅: one motion
    CH('lava', 'position:relative;border:1.5px solid transparent;background:linear-gradient(180deg,#1f0a05,#120604) padding-box,linear-gradient(90deg,#7f1d1d,#ff4500,#ffb000,#ff4500,#7f1d1d) border-box;background-size:auto,300% 100%;animation:ymLava 3s linear infinite;box-shadow:0 0 24px rgba(255,69,0,.35)', 'color:#ffb000;text-shadow:0 0 10px #ff4500', 'color:#ffe4d0', 'border:1.5px solid transparent;background:linear-gradient(#1f0a05,#1f0a05) padding-box,linear-gradient(90deg,#7f1d1d,#ff4500,#ffb000,#ff4500,#7f1d1d) border-box;background-size:auto,300% 100%;animation:ymLava 3s linear infinite', 'background:#ff8a3d');
    CH('storm', 'position:relative;background:linear-gradient(180deg,#0b1226,#0a0f1e);border:1px solid #60a5fa;animation:ymStorm 9s infinite', 'color:#bfdbfe;text-shadow:0 0 8px #60a5fa', 'color:#e0ecff', 'background:#0b1226;border-color:#60a5fa;animation:ymStorm 9s infinite', 'background:#93c5fd');
    // 전설: layered motion + glow
    CH('champ', 'border:2px solid transparent;background:linear-gradient(115deg,transparent 38%,rgba(255,240,180,.16) 48%,transparent 58%) padding-box,radial-gradient(circle,rgba(253,230,138,.5) 0 1.2px,transparent 2px) padding-box,linear-gradient(160deg,#241906,#0f0b04 65%) padding-box,linear-gradient(110deg,#7a5205,#f5c542 30%,#fff3b0 45%,#f5c542 60%,#7a5205) border-box;background-size:200% 100%,40px 34px,auto,250% 100%;background-repeat:no-repeat,repeat,no-repeat,no-repeat;animation:ymChamp 4s linear infinite;box-shadow:0 0 30px rgba(245,197,66,.35),inset 0 0 26px rgba(245,197,66,.12)', 'background:linear-gradient(110deg,#fde68a,#fff,#f59e0b,#fde68a);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ymShim 3s linear infinite;font-weight:900', 'color:#fff7e0', 'border:2px solid transparent;background:linear-gradient(#241906,#241906) padding-box,linear-gradient(110deg,#7a5205,#f5c542 30%,#fff3b0 45%,#f5c542 60%,#7a5205) border-box;background-size:auto,250% 100%;animation:ymLava 4s linear infinite;box-shadow:0 0 14px rgba(245,197,66,.5)', 'background:#fbbf24');
    // 신화: a whole show
    CH('cosmos', 'border:2px solid transparent;background:radial-gradient(circle,#fff 0 1px,transparent 1.6px) padding-box,radial-gradient(circle,rgba(196,181,253,.9) 0 1px,transparent 1.6px) padding-box,radial-gradient(circle,rgba(103,232,249,.8) 0 1.4px,transparent 2px) padding-box,radial-gradient(ellipse at 80% 0,rgba(168,85,247,.3),transparent 55%) padding-box,radial-gradient(ellipse at 0 100%,rgba(34,211,238,.22),transparent 55%) padding-box,linear-gradient(#070514,#070514) padding-box,linear-gradient(90deg,#a855f7,#22d3ee,#f472b6,#fbbf24,#a855f7) border-box;background-size:54px 54px,80px 80px,110px 110px,auto,auto,auto,300% 100%;animation:ymCos 6s linear infinite;box-shadow:0 0 34px rgba(168,85,247,.4),0 0 70px rgba(34,211,238,.15)', 'background:linear-gradient(90deg,#c4b5fd,#67e8f9,#f9a8d4,#fde68a,#c4b5fd);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ymShim 3s linear infinite;font-weight:900;filter:drop-shadow(0 0 6px rgba(168,85,247,.8))', 'color:#ede9fe;text-shadow:0 0 6px rgba(167,139,250,.35)', 'border:2px solid transparent;background:radial-gradient(circle,#fff 0 1px,transparent 1.6px) padding-box,linear-gradient(#070514,#070514) padding-box,linear-gradient(90deg,#a855f7,#22d3ee,#f472b6,#fbbf24,#a855f7) border-box;background-size:18px 18px,auto,300% 100%;animation:ymCosS 4s linear infinite;box-shadow:0 0 12px rgba(168,85,247,.6)', 'background:linear-gradient(90deg,#c4b5fd,#67e8f9,#f9a8d4)');

    // ── fan nicknames ──
    var NK = function (k, css, extra) { r += 'body.ysk-nick-' + k + ' .fc-n[class*="t-"],.ysk-nick-' + k + '.sh-nk .fc-n{' + css + '}' + (extra || ''); };
    NK('mint', 'color:#5eead4!important');
    NK('pink', 'color:#f9a8d4!important');
    NK('neon', 'color:#f0fdff!important;text-shadow:0 0 3px #fff,0 0 9px #22d3ee,0 0 18px #22d3ee');
    NK('glitch', 'color:#fff!important;animation:ymGlitch 1.1s steps(2) infinite');
    NK('crown', 'background:linear-gradient(110deg,#b8860b,#fde68a 35%,#fff 50%,#fde68a 65%,#b8860b);background-size:250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:ymShim 3s linear infinite;filter:drop-shadow(0 0 4px rgba(245,197,66,.6))',
      'body.ysk-nick-crown .fc-n[class*="t-"]::before,.ysk-nick-crown.sh-nk .fc-n::before{content:"👑";-webkit-text-fill-color:initial;margin-right:2px}');
    NK('plasma', 'background:linear-gradient(90deg,#f0abfc,#67e8f9,#fde68a,#f472b6,#f0abfc);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:ymShim 3s linear infinite,ymPls 1.6s ease-in-out infinite',
      'body.ysk-nick-plasma .fc-n[class*="t-"]::after,.ysk-nick-plasma.sh-nk .fc-n::after{content:"✨";-webkit-text-fill-color:initial;display:inline-block;margin-left:2px;animation:ymTw 2.5s ease-in-out infinite alternate}');

    // ── Y코인 alerts (in the chat card) ── the effects sit behind the text (isolation + z-index -1)
    var AL = function (k, card, txt, pre, smp) { r += B('alert-' + k) + ' .fc-al{' + card + '}' + (txt ? B('alert-' + k) + ' .fc-al b,' + B('alert-' + k) + ' .fc-al em,' + B('alert-' + k) + ' .fc-al span{' + txt + '}' : '') + (pre || '') + '.sh-al.ysk-alert-' + k + '{' + smp + '}'; };
    AL('bubble', 'background:#fdf2f8!important;border:1px solid #f9a8d4!important;border-radius:16px 16px 16px 4px!important', 'color:#831843!important', '', 'background:#fdf2f8;border-color:#f9a8d4;color:#831843;border-radius:12px 12px 12px 3px');
    AL('ticket', 'background:#fef3c7!important;border:2px dashed #b45309!important;border-radius:6px!important', 'color:#451a03!important', '', 'background:#fef3c7;border:2px dashed #b45309;color:#451a03;border-radius:5px');
    AL('neon', 'background:#0b0a1a!important;border:1px solid #22d3ee!important;box-shadow:0 0 12px #22d3ee,0 0 30px rgba(240,171,252,.35),inset 0 0 12px rgba(34,211,238,.25)!important', 'color:#cffafe!important;text-shadow:0 0 6px #22d3ee', '', 'background:#0b0a1a;border-color:#22d3ee;color:#cffafe;box-shadow:0 0 10px #22d3ee');
    AL('confetti', 'background:linear-gradient(135deg,#4c1d95,#be185d)!important;border-color:#f9a8d4!important;isolation:isolate;overflow:visible', 'color:#fff!important', B('alert-confetti') + ' .fc-al::before{content:"";position:absolute;left:-8px;right:-8px;top:-30px;height:120px;z-index:-1;pointer-events:none;background:linear-gradient(45deg,var(--uic3_18_2, #fde047) 0 50%,transparent 0) 0 0/16px 20px,linear-gradient(-45deg,var(--uic7_16_1, #22d3ee) 0 50%,transparent 0) 8px 6px/22px 26px,linear-gradient(45deg,var(--uic0_15_2, #f472b6) 0 50%,transparent 0) 4px 14px/18px 30px,linear-gradient(-45deg,var(--uic4_17_2, #a3e635) 0 50%,transparent 0) 12px 2px/26px 22px;-webkit-mask:linear-gradient(transparent,#000 20%,#000 70%,transparent);animation:ymConf 1.2s linear 4,ymConfOut2 4.8s ease-in forwards}@keyframes ymConfOut2{0%,70%{opacity:1}100%{opacity:0}}', 'background:linear-gradient(135deg,#4c1d95,#be185d);border-color:#f9a8d4;color:#fff');
    AL('trophy', 'background:radial-gradient(ellipse at 50% 30%,#6b4a08,#1f1503 70%)!important;border:2px solid #fde68a!important;box-shadow:0 0 30px rgba(251,191,36,.6)!important;isolation:isolate;overflow:hidden', 'color:#fff7d6!important', B('alert-trophy') + ' .fc-al::before{content:"";position:absolute;inset:-80%;z-index:-1;pointer-events:none;background:repeating-conic-gradient(from 0deg,rgba(var(--uic3_18_1r, 253, 230, 138), .22) 0 9deg,transparent 9deg 24deg);animation:ymSpin 9s linear infinite}' + B('alert-trophy') + ' .fc-al::after{content:"🏆";position:absolute;right:10px;top:50%;font-size:30px;transform:translateY(-50%);animation:ymBounce 1.2s ease-in-out infinite;filter:drop-shadow(0 0 8px var(--uic3_17_2, #fbbf24))}', 'background:radial-gradient(ellipse at 50% 30%,#6b4a08,#1f1503);border:2px solid #fde68a;color:#fff7d6;box-shadow:0 0 12px rgba(251,191,36,.6)');
    AL('meteor', 'background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/34px 30px,radial-gradient(ellipse at 80% 0,rgba(139,92,246,.45),transparent 60%),#050816!important;border:1.5px solid #a78bfa!important;box-shadow:0 0 34px rgba(139,92,246,.55),0 0 70px rgba(34,211,238,.25)!important;isolation:isolate;overflow:hidden', 'color:#ede9fe!important', B('alert-meteor') + ' .fc-al::before{content:"";position:absolute;inset:-40% -20%;z-index:-1;pointer-events:none;background:linear-gradient(225deg,transparent 46%,rgba(255,255,255,.9) 49%,rgba(var(--uic7_17_1r, 103, 232, 249), .4) 51%,transparent 56%) 0 0/120px 90px;animation:ymMeteor .9s linear infinite}' + B('alert-meteor') + ' .fc-al::after{content:"☄️";position:absolute;right:-30px;top:-20px;font-size:28px;animation:ymComet 1.8s ease-in infinite}', 'background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/16px 14px,#050816;border:1.5px solid #a78bfa;color:#ede9fe;box-shadow:0 0 14px rgba(139,92,246,.7)');

    // ── rating badges ──
    var RT = { mint: ['#34d399', '#a7f3d0', '#fde68a', '#fca5a5', '#06231a', '#3b0a0a'], street: ['#fff', '#d4d4d8', '#71717a', '#18181b', '#000', '#fff'],
      candy: ['linear-gradient(135deg,#f472b6,#a78bfa)', 'linear-gradient(135deg,#67e8f9,#a78bfa)', 'linear-gradient(135deg,#fde68a,#fb923c)', 'linear-gradient(135deg,#94a3b8,#475569)', '#fff', '#fff'],
      pulse: ['#00f5a0', '#7cff4f', '#ffb020', '#ff3d6e', '#03140c', '#fff'],
      gem: ['linear-gradient(110deg,#047857,#34d399 40%,#d1fae5 50%,#34d399 60%,#047857)', 'linear-gradient(110deg,#1d4ed8,#60a5fa 40%,#dbeafe 50%,#60a5fa 60%,#1d4ed8)', 'linear-gradient(110deg,#b45309,#fbbf24 40%,#fef3c7 50%,#fbbf24 60%,#b45309)', 'linear-gradient(110deg,#9f1239,#fb7185 40%,#ffe4e6 50%,#fb7185 60%,#9f1239)', '#03140c', '#fff'] };
    Object.keys(RT).forEach(function (k) { var c = RT[k], sel = function (cls) { return 'body.ysk-rt-' + k + ' ' + L + ' .mtc-man .rt.' + cls + ',.sh-rts.ysk-rt-' + k + ' b.' + cls; };
      r += sel('hi') + '{background:' + c[0] + ';color:' + c[4] + '}' + sel('mid') + '{background:' + c[1] + ';color:' + c[4] + '}' + sel('lo') + '{background:' + c[2] + ';color:' + (k === 'candy' ? '#3b1405' : c[4]) + '}' + sel('bad') + '{background:' + c[3] + ';color:' + c[5] + '}'; });
    r += 'body.ysk-rt-street ' + L + ' .mtc-man .rt,.sh-rts.ysk-rt-street b{border-radius:0!important;font-style:italic}body.ysk-rt-street ' + L + ' .mtc-man .rt.hi,.sh-rts.ysk-rt-street b.hi{box-shadow:inset 0 0 0 1px #000}';
    r += 'body.ysk-rt-pulse ' + L + ' .mtc-man .rt.hi,.sh-rts.ysk-rt-pulse b.hi{animation:ymRtP 3s ease-in-out infinite}body.ysk-rt-pulse ' + L + ' .mtc-man .rt.bad,.sh-rts.ysk-rt-pulse b.bad{animation:ymRtB 3s ease-in-out infinite}';
    r += 'body.ysk-rt-gem ' + L + ' .mtc-man .rt,.sh-rts.ysk-rt-gem b{background-size:250% 100%!important;animation:ymShim 3s linear infinite;box-shadow:inset 0 0 0 1px rgba(255,255,255,.45),0 0 8px rgba(255,255,255,.25)}';

    // ── match-flow charts ──
    var FL = { forest: ['#22c55e', '#a3a3a3', 0], royal: ['#a78bfa', '#fbbf24', 0], candy: ['#f472b6', '#60a5fa', 1], plasma: ['#e879f9', '#22d3ee', 1] };
    Object.keys(FL).forEach(function (k) { var c = FL[k], P = function (s) { return 'body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) ' + s + ',.sh-flow.ysk-flow-' + k + ' ' + s; };
      r += P('.ln.us') + '{stroke:' + c[0] + (c[2] ? ';filter:drop-shadow(0 0 3px ' + c[0] + ')' : '') + '}' + P('.ln.them') + '{stroke:' + c[1] + (c[2] ? ';filter:drop-shadow(0 0 3px ' + c[1] + ')' : '') + '}'
        + 'body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .su0,body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .su1{stop-color:' + c[0] + '}body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .st0,body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .st1{stop-color:' + c[1] + '}'
        + 'body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mpc-c .up i{background:' + c[0] + '}body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mpc-c .dn i{background:' + c[1] + '}body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mxg-h .us,body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mfl-side .us{color:' + c[0] + '}'; });
    r += 'body.ysk-flow-plasma :is(.mtc-live.full,#sbSlim) .ln.us,.sh-flow.ysk-flow-plasma .ln.us,body.ysk-flow-plasma :is(.mtc-live.full,#sbSlim) .ln.them,.sh-flow.ysk-flow-plasma .ln.them{stroke-dasharray:10 5;animation:ymDash 1s linear infinite}body.ysk-flow-plasma :is(.mtc-live.full,#sbSlim) .mpc-c .up i{box-shadow:0 0 8px var(--uic11_15_2, #e879f9)}';

    // ── 2D pitch ──
    var PT = function (k, a, b, ln, field, smp, si) { r += B('pitch-' + k) + ' .ypt-stripe{fill:' + a + '}' + B('pitch-' + k) + ' .ypt-stripe.o{fill:' + b + '}' + (ln ? B('pitch-' + k) + ' .ypt-ln{' + ln + '}' : '') + (field ? B('pitch-' + k) + ' .ypt-field{position:relative}' + B('pitch-' + k) + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;' + field + '}' : '') + '.sh-pitch.ysk-pitch-' + k + '{' + smp + '}.sh-pitch.ysk-pitch-' + k + ' i{' + si + '}'; };
    PT('stripe', '#3c9150', '#2a6b37', '', '', 'background:#3c9150', 'background:#2a6b37');
    PT('dry', '#8c9b4b', '#7e8c43', 'stroke:rgba(255,255,240,.8)', '', 'background:#8c9b4b', 'background:#7e8c43');
    PT('retro', '#3fae4a', '#349a3e', 'stroke:#fff;stroke-width:2.5', 'background:repeating-linear-gradient(0deg,rgba(0,0,0,.12) 0 2px,transparent 2px 6px),repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 2px,transparent 2px 6px)', 'background:#3fae4a;image-rendering:pixelated', 'background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 2px,transparent 2px 5px)!important');
    PT('neon', '#070b14', '#0a0f1c', 'stroke:#22d3ee;filter:drop-shadow(0 0 3px #22d3ee);animation:ymNln 4s ease-in-out infinite', 'background:linear-gradient(rgba(34,211,238,.06) 1px,transparent 1px) 0 0/100% 10%', 'background:#070b14;box-shadow:inset 0 0 0 1px #22d3ee', 'background:transparent!important');
    r += '.sh-pitch.ysk-pitch-neon u,.sh-pitch.ysk-pitch-neon u::after{border-color:#22d3ee;box-shadow:0 0 6px #22d3ee;animation:ymNlnB 4s ease-in-out infinite}';
    PT('aurora', '#0d3b33', '#0b332c', 'stroke:#e0fffa', 'background:radial-gradient(ellipse at 20% 0,rgba(45,212,191,.45),transparent 55%),radial-gradient(ellipse at 80% 10%,rgba(168,85,247,.42),transparent 55%);background-size:200% 100%;mix-blend-mode:screen;animation:ymAur 7s ease-in-out infinite alternate', 'background:linear-gradient(160deg,#0d3b33,#2a1650);box-shadow:inset 0 0 12px rgba(45,212,191,.6)', 'background:transparent!important');
    r += '.sh-pitch.ysk-pitch-aurora{background-size:200% 200%;animation:ymAur 5s ease-in-out infinite alternate}';

    // ── 경기 화면 배경 ──
    var BG = function (k, css, smp) { r += B('bg-' + k) + '{' + css + '}.sh-bg.ysk-bg-' + k + ' i{' + smp + '}'; };
    BG('dusk', 'background:linear-gradient(180deg,#2a1838,#1a1424 40%,#0d0f1a)!important', 'background:linear-gradient(180deg,#5b2a4a,#2a1838 50%,#0d0f1a)');
    BG('fog', 'background:radial-gradient(ellipse at 20% 30%,rgba(203,213,225,.10),transparent 50%),radial-gradient(ellipse at 80% 70%,rgba(203,213,225,.08),transparent 50%),linear-gradient(180deg,#121826,#0d121c)!important', 'background:radial-gradient(ellipse at 30% 40%,rgba(203,213,225,.45),transparent 60%),radial-gradient(ellipse at 75% 70%,rgba(203,213,225,.3),transparent 60%),#121826');
    BG('flares', 'background:radial-gradient(ellipse at 15% 110%,rgba(255,60,20,.42),transparent 45%),radial-gradient(ellipse at 85% 110%,rgba(255,90,20,.38),transparent 45%),radial-gradient(ellipse at 50% 120%,rgba(255,40,0,.25),transparent 50%),linear-gradient(180deg,#120b0d,#1a0d0a)!important;background-size:100% 100%!important;animation:ymFlare 3.5s ease-in-out infinite alternate', 'background:radial-gradient(ellipse at 20% 110%,rgba(255,60,20,.9),transparent 60%),radial-gradient(ellipse at 80% 110%,rgba(255,90,20,.8),transparent 60%),#1a0d0a;animation:ymFlare 3.5s ease-in-out infinite alternate');
    BG('tifo', 'background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.08) 50%,transparent 60%) -200% 0/200% 100% no-repeat,repeating-linear-gradient(90deg,color-mix(in srgb,var(--acc,#e5484d) 7%,#0c1018) 0 60px,#0c1018 60px 120px)!important;animation:ymSweep 5s ease-in-out infinite', 'background:linear-gradient(115deg,transparent 40%,rgba(255,255,255,.3) 50%,transparent 60%) -200% 0/200% 100% no-repeat,repeating-linear-gradient(90deg,#7a1f2a 0 14px,#121826 14px 28px);animation:ymSweep 3s ease-in-out infinite');
    BG('nebula', 'background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/70px 70px,radial-gradient(circle,rgba(196,181,253,.9) 0 1px,transparent 1.6px) 35px 20px/110px 110px,radial-gradient(ellipse at 30% 20%,rgba(236,72,153,.28),transparent 45%),radial-gradient(ellipse at 70% 60%,rgba(99,102,241,.32),transparent 50%),radial-gradient(ellipse at 40% 90%,rgba(34,211,238,.18),transparent 45%),#04050d!important;animation:ymNeb 30s linear infinite', 'background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/14px 14px,radial-gradient(ellipse at 30% 20%,rgba(236,72,153,.7),transparent 60%),radial-gradient(ellipse at 70% 70%,rgba(99,102,241,.8),transparent 60%),#04050d;background-size:14px 14px,200% 200%,200% 200%,auto;animation:ymNebS 6s ease-in-out infinite alternate');

    // ── MVP crowns ──
    var CR = function (k, icon, row, rt, anim) { var sel = 'body.ysk-crown.ysk-crown-' + k + ' ' + L + ' .mtc-man.ysk-mvp';   /* crown-v2 (shop audit): one class more than the generic 👑 rule in #ysk-css, which is appended later and won */ r += sel + ' .rt::after,.sh-crs.ysk-crown-' + k + ' b::after{content:"' + icon + '"' + (anim ? ';animation:' + anim : '') + '}' + sel + '{' + row + '}' + sel + ' .rt,.sh-crs.ysk-crown-' + k + ' b{' + rt + '}'; };
    CR('laurel', '🌿', 'background:linear-gradient(90deg,rgba(74,222,128,.16),transparent 70%);box-shadow:inset 3px 0 0 #4ade80', 'box-shadow:0 0 0 2px #4ade80,0 0 10px rgba(74,222,128,.6)');
    CR('star', '⭐', 'background:linear-gradient(90deg,rgba(250,204,21,.2),transparent 70%);box-shadow:inset 3px 0 0 #facc15', 'box-shadow:0 0 0 2px #facc15,0 0 14px rgba(250,204,21,.8)', 'ymCrSpin 2.4s linear infinite');
    CR('thunder', '⚡👑', 'background:linear-gradient(90deg,rgba(96,165,250,.25),transparent 70%);box-shadow:inset 3px 0 0 #60a5fa', 'box-shadow:0 0 0 2px #93c5fd,0 0 18px #3b82f6;animation:ymThun 8s infinite');
    CR('cosmic', '🪐', 'background:linear-gradient(90deg,rgba(168,85,247,.3),rgba(34,211,238,.12) 50%,transparent 80%);box-shadow:inset 3px 0 0 #c084fc;animation:ymRowCos 3s ease-in-out infinite alternate', 'box-shadow:0 0 0 2px #f0abfc,0 0 14px #a855f7,0 0 26px #22d3ee;animation:ymHueB 3s linear infinite', 'ymOrbit 2.6s ease-in-out infinite');

    // ── mascot stickers: the dearer, the livelier ──
    r += 'body.ysk-mascot-robot ' + L + ' .card.fc::after{animation:ymRobot 2.4s steps(3) infinite!important}';
    r += 'body.ysk-mascot-alien ' + L + ' .card.fc::after{animation:ymFloat 2.4s ease-in-out infinite!important;filter:drop-shadow(0 0 10px var(--uic5_16_2, #4ade80)) drop-shadow(0 6px 6px rgba(0,0,0,.4))!important}';
    r += 'body.ysk-mascot-tbird ' + L + ' .card.fc::after{font-size:44px!important;top:auto!important;bottom:4px!important;animation:ymFloat 2s ease-in-out infinite,ymZap 2.6s infinite!important}';
    r += 'body.ysk-mascot-octopus ' + L + ' .card.fc::after,body.ysk-mascot-dino ' + L + ' .card.fc::after{font-size:38px!important}';

    // ── entrances ──
    r += '.fc-m.sys.ent-wave{background:linear-gradient(90deg,rgba(var(--uic8_14_1r, 96, 165, 250), .18),transparent);border-left-color:var(--uic8_14_1, #60a5fa);color:var(--uin37, #dbeafe)}';
    r += '.fc-m.sys.ent-confetti{position:relative;overflow:hidden;background:linear-gradient(90deg,rgba(var(--uic0_13_2r, 236, 72, 153), .3),rgba(var(--uic3_17_2r, 250, 204, 21), .12));border-left-color:var(--uic0_15_2, #f472b6);color:#fff}.fc-m.sys.ent-confetti::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(45deg,var(--uic3_18_2, #fde047) 0 50%,transparent 0) 0 0/14px 16px,linear-gradient(-45deg,var(--uic7_16_1, #22d3ee) 0 50%,transparent 0) 7px 5px/18px 20px;opacity:.55;animation:ymConf 1.2s linear 3,ymConfOut 3.6s ease-in forwards}@keyframes ymConfOut{0%,75%{opacity:.55}100%{opacity:0}}';
    r += '.fc-m.sys.ent-neon{background:var(--uin6, #0b0a1a);border:1px solid var(--uic11_17_1, #f0abfc);border-left:3px solid var(--uic7_16_1, #22d3ee);color:var(--uic11_18_0, #f5d0fe);text-shadow:0 0 6px var(--uic11_15_2, #e879f9);box-shadow:0 0 12px rgba(var(--uic11_15_2r, 232, 121, 249), .35);animation:ymFlick 2.4s 2}';
    r += '.fc-m.sys.ent-legend{position:relative;overflow:hidden;padding:7px 10px!important;font-size:1.08em;background:radial-gradient(ellipse at 50% 0,rgba(var(--uic3_18_1r, 253, 230, 138), .45),transparent 70%),linear-gradient(90deg,var(--uin12, #3b2606),var(--uic3_9_1, #7a5205) 50%,var(--uin12, #3b2606));border:1px solid var(--uic3_18_1, #fde68a);border-left:4px solid var(--uin39, #fff7d1);color:var(--uin39, #fffbeb);text-shadow:0 0 10px rgba(var(--uic3_18_1r, 253, 230, 138), .9);box-shadow:0 0 24px rgba(var(--uic3_17_2r, 251, 191, 36), .45)}.fc-m.sys.ent-legend::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.45) 48%,transparent 60%) -200% 0/200% 100% no-repeat;animation:ymSweep 1.6s ease-in-out 3}';
    r += '.sh-ent.ent-wave{background:var(--uic9_7_0, #1e3a5f);color:var(--uin37, #dbeafe)}.sh-ent.ent-confetti{background:linear-gradient(90deg,var(--uic0_10_2, #be185d),var(--uic2_11_1, #a16207));color:#fff}.sh-ent.ent-neon{background:var(--uin6, #0b0a1a);color:var(--uic11_18_0, #f5d0fe);box-shadow:0 0 8px var(--uic11_15_2, #e879f9);text-shadow:0 0 5px var(--uic11_15_2, #e879f9)}.sh-ent.ent-legend{background:linear-gradient(90deg,var(--uin12, #3b2606),var(--uic2_11_1, #b45309),var(--uin12, #3b2606));color:var(--uin39, #fffbeb);box-shadow:0 0 10px rgba(var(--uic3_17_2r, 251, 191, 36), .7)}';

    // ── 응원 걸개 styles ──
    var FLG = function (st, css) { r += 'body.ysk-flag-' + st + ' ' + L + ' .card.fc .fc-body::before,.sh-fl.ysk-flag-' + st + ' b{' + css + '}'; };
    FLG('scarf', 'background:repeating-linear-gradient(90deg,var(--acc,#e5484d) 0 22px,#f8fafc 22px 30px,var(--acc,#e5484d) 30px 52px,#0f172a 52px 60px);color:#fff;text-shadow:0 1px 2px #000,0 0 4px #000;border-radius:3px;box-shadow:0 3px 0 rgba(0,0,0,.35)');
    FLG('neon', 'background:#07060f;color:#fdf4ff;border:1.5px solid #e879f9;text-shadow:0 0 6px #e879f9,0 0 14px #e879f9;box-shadow:0 0 12px rgba(232,121,249,.5),inset 0 0 10px rgba(34,211,238,.3)');
    FLG('holo', 'background:linear-gradient(115deg,#3b0d36,#0c3a4a 35%,#3a3510 65%,#3b0d36);background-size:300% 100%;color:#fff;text-shadow:0 0 8px rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.6);animation:ymShim 3s linear infinite');
    FLG('tifo', 'padding:9px 10px!important;font-size:15px!important;background:linear-gradient(115deg,transparent 38%,rgba(255,255,255,.35) 48%,transparent 58%) -200% 0/200% 100% no-repeat,linear-gradient(180deg,color-mix(in srgb,var(--acc,#e5484d) 85%,#fff),var(--acc,#e5484d) 50%,color-mix(in srgb,var(--acc,#e5484d) 70%,#000));color:#fff;letter-spacing:.12em;text-shadow:0 2px 0 rgba(0,0,0,.45),0 0 12px rgba(255,255,255,.5);border:2px solid #fde68a;box-shadow:0 0 22px rgba(253,230,138,.5);transform-origin:top;animation:ymSweep 3s ease-in-out infinite,ymWave 2.4s ease-in-out infinite');

    // ── card frames (album / deck) and deck backgrounds ──
    r += 'body.ysk-cframe-ruby :is(.ycard,.yfc){box-shadow:0 0 0 2px #e11d48,0 0 12px rgba(225,29,72,.5)}';
    r += 'body.ysk-cframe-fire :is(.ycard,.yfc){box-shadow:0 0 0 2px #f97316,0 -4px 14px #ff4500,0 0 26px rgba(255,140,0,.5);animation:ymFireB 1s ease-in-out infinite alternate}';
    r += 'body.ysk-cframe-prism :is(.ycard,.yfc){animation:ymPrism 3s linear infinite}';
    r += 'body.ysk-dbg-chalk #view-deck.on{background:radial-gradient(ellipse at 50% 50%,rgba(255,255,255,.05),transparent 70%),#1f2d27;box-shadow:inset 0 0 0 8px #6b4a2b}';
    r += 'body.ysk-dbg-rain #view-deck.on{background:repeating-linear-gradient(105deg,rgba(148,163,184,.08) 0 1px,transparent 1px 14px),linear-gradient(180deg,#111827,#0b1220);animation:ymRainBg .6s linear infinite}';
    r += 'body.ysk-dbg-aurora #view-deck.on{background:radial-gradient(ellipse at 20% 0,rgba(45,212,191,.3),transparent 50%),radial-gradient(ellipse at 80% 5%,rgba(168,85,247,.28),transparent 50%),linear-gradient(180deg,#081620,#0b0f1d);background-size:200% 100%,200% 100%,auto;animation:ymAur 8s ease-in-out infinite alternate}';

    var K = '@keyframes ';
    r += K + 'ymLava{to{background-position:0 0,300% 0}}' + K + 'ymCos{to{background-position:-540px 0,-560px 18px,-440px 40px,0 0,0 0,0 0,300% 0}}' + K + 'ymCosS{to{background-position:-36px 0,0 0,300% 0}}' + K + 'ymChamp{0%{background-position:-200% 0,0 0,0 0,0 0}60%{background-position:200% 0,0 -200px,0 0,-150% 0}100%{background-position:200% 0,0 -340px,0 0,-250% 0}}' + K + 'ymShim{to{background-position:-250% 0}}'
      + K + 'ymStorm{0%,88%,94%,100%{box-shadow:0 0 14px rgba(var(--uic8_14_1r, 96, 165, 250), .3)}90%,96%{box-shadow:0 0 40px rgba(var(--uin35r, 191, 219, 254), .95),inset 0 0 60px rgba(var(--uin35r, 191, 219, 254), .25)}}'
      + K + 'ymSweep{0%{background-position:-200% 0}60%,100%{background-position:200% 0}}' + K + 'ymSpark{to{background-position:0 0,0 -340px}}'
      + K + 'ymStars{to{background-position:-540px 0,-560px 18px,-440px 40px}}' + K + 'ymTw{from{opacity:.55}to{opacity:1}}'
      + K + 'ymGlitch{0%{text-shadow:-2px 0 var(--uic11_13_2, #ff00c8),2px 0 var(--uic6_18_1, #00fff9);transform:translateX(0)}50%{text-shadow:2px 0 var(--uic11_13_2, #ff00c8),-2px 0 var(--uic6_18_1, #00fff9);transform:translateX(1px)}100%{text-shadow:-1px 0 var(--uic11_13_2, #ff00c8),1px 0 var(--uic6_18_1, #00fff9);transform:translateX(-1px)}}'
      + K + 'ymPls{50%{filter:drop-shadow(0 0 7px rgba(var(--uic11_17_1r, 240, 171, 252), .95))}}' + K + 'ymConf{from{background-position:0 -40px,8px -30px,4px -26px,12px -36px}to{background-position:6px 80px,2px 100px,10px 90px,6px 86px}}'
      + K + 'ymSpin{to{transform:rotate(360deg)}}' + K + 'ymBounce{50%{transform:translateY(-62%) scale(1.12)}}'
      + K + 'ymMeteor{to{background-position:-120px 90px}}' + K + 'ymComet{0%{transform:translate(0,0);opacity:0}15%{opacity:1}100%{transform:translate(-420px,90px);opacity:0}}'
      + K + 'ymRtP{50%{box-shadow:0 0 0 2px var(--uic5_17_2, #00f5a0),0 0 14px var(--uic5_17_2, #00f5a0)}}' + K + 'ymRtB{50%{box-shadow:0 0 12px var(--uic0_13_2, #ff3d6e)}}' + K + 'ymDash{to{stroke-dashoffset:-30}}'
      + K + 'ymNln{50%{stroke:var(--uic11_17_1, #f0abfc);filter:drop-shadow(0 0 4px var(--uic11_15_2, #e879f9))}}' + K + 'ymNlnB{50%{border-color:var(--uic11_17_1, #f0abfc);box-shadow:0 0 6px var(--uic11_15_2, #e879f9)}}' + K + 'ymAur{to{background-position:100% 0,0 0,0 0}}'
      + K + 'ymFlare{to{filter:brightness(1.25) saturate(1.2)}}' + K + 'ymNeb{to{background-position:-700px 0,-550px 20px,0 0,0 0,0 0}}' + K + 'ymNebS{to{background-position:-14px 0,100% 0,0 100%,0 0}}'
      + K + 'ymCrSpin{from{transform:translateX(-50%) rotate(0)}to{transform:translateX(-50%) rotate(360deg)}}' + K + 'ymThun{0%,80%,86%,100%{filter:none}83%,90%{filter:brightness(1.8)}}'
      + K + 'ymRowCos{to{background-position:60px 0}}' + K + 'ymHueB{to{filter:hue-rotate(360deg)}}' + K + 'ymOrbit{0%,100%{transform:translateX(-50%) translateY(0) rotate(-10deg)}50%{transform:translateX(-50%) translateY(-4px) rotate(10deg) scale(1.15)}}'
      + K + 'ymRobot{0%{transform:rotate(10deg) translateY(0)}33%{transform:rotate(0) translateY(-3px)}66%{transform:rotate(18deg) translateY(0)}}' + K + 'ymFloat{50%{transform:rotate(4deg) translateY(-7px)}}'
      + K + 'ymZap{0%,86%,92%,100%{filter:drop-shadow(0 0 4px var(--uic8_14_1, #60a5fa))}89%,95%{filter:drop-shadow(0 0 16px #fff) drop-shadow(0 0 28px var(--uic9_12_2, #3b82f6)) brightness(1.6)}}'
      + K + 'ymFlick{0%,100%{opacity:1}45%{opacity:.6}50%{opacity:1}55%{opacity:.75}}' + K + 'ymWave{50%{transform:perspective(300px) rotateX(10deg)}}'
      + K + 'ymFireB{to{box-shadow:0 0 0 2px var(--uic3_17_2, #fbbf24),0 -6px 18px var(--uic1_14_2, #ff6a00),0 0 32px rgba(var(--uic2_16_2r, 255, 160, 0), .6)}}'
      + K + 'ymPrism{0%{box-shadow:0 0 0 2px var(--uic0_15_2, #f472b6),0 0 18px var(--uic0_15_2, #f472b6)}25%{box-shadow:0 0 0 2px var(--uic3_17_2, #fbbf24),0 0 18px var(--uic3_17_2, #fbbf24)}50%{box-shadow:0 0 0 2px var(--uic5_15_1, #34d399),0 0 18px var(--uic5_15_1, #34d399)}75%{box-shadow:0 0 0 2px var(--uic8_14_1, #60a5fa),0 0 18px var(--uic8_14_1, #60a5fa)}100%{box-shadow:0 0 0 2px var(--uic0_15_2, #f472b6),0 0 18px var(--uic0_15_2, #f472b6)}}'
      + K + 'ymRainBg{to{background-position:-14px 28px,0 0}}';
    var st = document.createElement('style'); st.id = 'ysk-more'; st.textContent = r; document.head.appendChild(st);
  })();
  // ❔ 비밀 등급 (jacob 2026-12-03 "종류마다 하나씩 ???로 제일 높은 등급"): one item a category above 신화. It shows as ??? until you own that
  // category's dearest normal item; then its name, look and price open up. Price = 1.6 × that top item. Not in sets or the daily deal.
  var SECRET = {
    chat: ['myst', '영원의 밤'], nick: ['myst', '신의 이름'], alert: ['myst', '초신성'], rt: ['myst', '크리스탈 프리즘'], flow: ['myst', '블랙홀'],
    pitch: ['myst', '천상의 구장'], bg: ['myst', '별이 쏟아지는 밤'], crown: ['myst', '창조주의 왕관', '🌌'], mascot: ['myst', '황금 용', '🐲'],
    emote: ['myst', '전설의 순간 팩', ['🌌 신의 한 수', '🏟️ 기적의 밤', '👑 왕조 개막']], horn: ['myst', '스타디움 대합창'], entry: ['myst', '신의 강림'],
    flag: ['myst', '은하 티포 · {c}는 영원하다', '{c}는 영원하다'], cframe: ['myst', '오라', '✴️'], dbg: ['myst', '명예의 전당', '🌟'], title: ['myst', '초월자', '🌠'],
    sbst: ['eclipse', '개기일식', '🌑'], goal: ['eclipse', '개기일식', '🌑']
  };
  FLAG_ST.myst = 'cosmic';
  Object.keys(SECRET).forEach(function (c) { var g = null; SHOP.forEach(function (x) { if (x.cat === c) g = x; }); if (!g || g.items.some(function (o) { return o[0] === SECRET[c][0]; })) return;
    var top = 0; g.items.forEach(function (o) { if (+o[2] > top) top = +o[2]; }); var x = SECRET[c].slice(); x.splice(2, 0, Math.max(25000000, Math.round(top * 1.6 / 1000000) * 1000000)); g.items.push(x); });
  function shSecret(c, id) { return !!(SECRET[c] && SECRET[c][0] === id); }
  function shSecTop(c) { var g = null, top = null; SHOP.forEach(function (x) { if (x.cat === c) g = x; }); if (g) g.items.forEach(function (o) { if (!shSecret(c, o[0]) && (!top || +o[2] > +top[2])) top = o; }); return top; }
  function shSecOpen(c) { var t = shSecTop(c); return shOwn(c, SECRET[c][0]) || !!(t && shOwn(c, t[0])); }
  // ❔ 비밀 등급 looks: the locked card in the shop, the reveal, and each secret skin
  (function () {
    if (document.getElementById('ysk-myst')) return;
    var L = '.mtc-live.full', r = '', B = function (k) { return 'body.ysk-' + k + ' ' + L; }, K = '@keyframes ';
    // shop card: locked ??? and revealed 비밀
    r += '#ysk-shop .sh-it.t-x{position:relative;overflow:hidden;border:1.5px solid transparent;background:linear-gradient(var(--uin6, #0b0816),var(--uin6, #0b0816)) padding-box,conic-gradient(from var(--ya,0deg),var(--uic0_14_2, #ff3dbd),var(--uic3_17_2, #fbbf24),var(--uic7_16_1, #22d3ee),var(--uic10_14_1, #a78bfa),var(--uic0_14_2, #ff3dbd)) border-box;animation:yxRot 4s linear infinite;box-shadow:0 0 18px rgba(var(--uic10_14_1r, 167, 139, 250), .35)}';
    r += '#ysk-shop .t-x .sh-tier{background:linear-gradient(90deg,var(--uin6, #0b0816),var(--uic10_6_1, #3b0764),var(--uin6, #0b0816));color:var(--uic11_18_0, #f5d0fe);border:1px solid var(--uic10_14_2, #c084fc);text-shadow:0 0 6px var(--uic11_15_2, #e879f9);letter-spacing:.08em}';
    r += '#ysk-shop .sh-lock{cursor:default}#ysk-shop .sh-lock>b{letter-spacing:.3em;color:var(--uic10_16_1, #c4b5fd)}#ysk-shop .sh-lock .wt.lk{color:var(--uic10_14_1, #a78bfa)}';
    r += '.sh-qm{display:grid;place-items:center;height:52px;border-radius:10px;background:radial-gradient(circle at 50% 60%,rgba(167,139,250,.35),transparent 60%),repeating-linear-gradient(45deg,#120c22 0 6px,#0d0919 6px 12px);position:relative;overflow:hidden}';
    r += '.sh-qm b{font-size:30px;font-weight:900;background:linear-gradient(180deg,#fff,#c4b5fd 50%,#7c3aed);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 8px #a78bfa);animation:yxQ 2.4s ease-in-out infinite}';
    r += '.sh-qm::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.25) 48%,transparent 60%) -200% 0/200% 100% no-repeat;animation:ymSweep 3s ease-in-out infinite}';
    r += '#ysk-shop .sh-it.sh-reveal{animation:yxRot 4s linear infinite,yxReveal 1.6s ease-out}#ysk-shop .sh-it.sh-reveal::after{content:"";position:absolute;inset:-30%;background:radial-gradient(circle,rgba(255,255,255,.95),rgba(var(--uic11_15_2r, 232, 121, 249), .5) 30%,transparent 60%);animation:yxBurst 1.4s ease-out forwards;pointer-events:none}';
    r += '@property --ya{syntax:"<angle>";inherits:false;initial-value:0deg}' + K + 'yxRot{to{--ya:360deg}}' + K + 'yxQ{0%,100%{transform:scale(1) rotate(-6deg)}50%{transform:scale(1.18) rotate(6deg)}}' + K + 'yxReveal{0%{transform:scale(.9);filter:brightness(3)}40%{transform:scale(1.06)}100%{transform:none;filter:none}}' + K + 'yxBurst{from{opacity:1;transform:scale(.2)}to{opacity:0;transform:scale(1.6)}}';
    // chat · 영원의 밤: light beams + fireworks + a turning rainbow rim
    r += B('chat-myst') + ' .card.fc{border:2px solid transparent;background:repeating-linear-gradient(100deg,transparent 0 60px,rgba(var(--uic3_18_1r, 253, 230, 138), .07) 60px 90px,transparent 90px 150px) padding-box,radial-gradient(circle,var(--uic3_18_1, #fde68a) 0 1.5px,transparent 2.2px) padding-box,radial-gradient(circle,var(--uic11_17_1, #f0abfc) 0 1.2px,transparent 2px) padding-box,radial-gradient(ellipse at 50% 0,rgba(var(--uic3_18_1r, 253, 230, 138), .25),transparent 60%) padding-box,linear-gradient(var(--uin5, #06040f),var(--uin5, #06040f)) padding-box,conic-gradient(from var(--ya,0deg),var(--uic3_18_1, #fde68a),var(--uic0_14_2, #ff3dbd),var(--uic7_16_1, #22d3ee),var(--uic10_14_1, #a78bfa),var(--uic3_18_1, #fde68a)) border-box;background-size:300px 100%,46px 46px,72px 72px,auto,auto,auto;animation:yxRot 3s linear infinite,yxBeam 7s linear infinite;box-shadow:0 0 40px rgba(var(--uic3_18_1r, 253, 230, 138), .35),0 0 90px rgba(var(--uic10_13_2r, 168, 85, 247), .25)}' + B('chat-myst') + ' .card.fc .fc-ttl{background:linear-gradient(90deg,var(--uic3_18_1, #fde68a),#fff,var(--uic11_17_1, #f0abfc),var(--uic7_17_1, #67e8f9),var(--uic3_18_1, #fde68a));background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:ymShim 3s linear infinite;font-weight:900;filter:drop-shadow(0 0 8px rgba(var(--uic3_18_1r, 253, 230, 138), .9))}' + B('chat-myst') + ' .card.fc .fc-t{color:var(--uin39, #fffbeb)}';
    r += '.sh-chat.ysk-chat-myst{border:2px solid transparent;background:radial-gradient(circle,#fde68a 0 1px,transparent 1.6px) padding-box,linear-gradient(#06040f,#06040f) padding-box,conic-gradient(from var(--ya,0deg),#fde68a,#ff3dbd,#22d3ee,#a78bfa,#fde68a) border-box;background-size:12px 12px,auto,auto;animation:yxRot 3s linear infinite;box-shadow:0 0 14px rgba(253,230,138,.6)}.sh-chat.ysk-chat-myst i{background:linear-gradient(90deg,#fde68a,#f0abfc,#67e8f9)}';
    r += K + 'yxBeam{to{background-position:300px 0,0 -460px,0 -720px,0 0,0 0,0 0}}';
    // nick · 신의 이름
    r += 'body.ysk-nick-myst .fc-n[class*="t-"],.ysk-nick-myst.sh-nk .fc-n{background:linear-gradient(90deg,#fff,#fde68a,#fff,#c4b5fd,#fff);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:ymShim 3s linear infinite;filter:drop-shadow(0 0 4px #fff) drop-shadow(0 0 10px #fbbf24) drop-shadow(0 0 18px #a855f7)}';
    r += 'body.ysk-nick-myst .fc-n[class*="t-"]::before,.ysk-nick-myst.sh-nk .fc-n::before{content:"🔱";-webkit-text-fill-color:initial;margin-right:2px;display:inline-block;animation:ymFloat 2s ease-in-out infinite}';
    // alert · 초신성
    r += B('alert-myst') + ' .fc-al{background:radial-gradient(circle at 50% 50%,#fff 0,var(--uic3_18_1, #fde68a) 8%,var(--uic11_17_1, #f0abfc) 22%,var(--uic10_8_2, #4c1d95) 48%,var(--uin4, #05030d) 75%)!important;background-size:240% 240%!important;background-position:50% 50%!important;border:2px solid #fff!important;box-shadow:0 0 40px #fff,0 0 90px rgba(var(--uic11_17_1r, 240, 171, 252), .8),0 0 160px rgba(var(--uic7_16_1r, 34, 211, 238), .4)!important;isolation:isolate;overflow:hidden;animation:yxNova 2.2s ease-out both}' + B('alert-myst') + ' .fc-al b,' + B('alert-myst') + ' .fc-al em,' + B('alert-myst') + ' .fc-al span{color:#fff!important;text-shadow:0 0 2px #000,0 0 4px #000,0 1px 8px #000,0 0 14px var(--uic10_11_2, #7c3aed)}';
    r += B('alert-myst') + ' .fc-al::before{content:"";position:absolute;inset:-60%;z-index:-1;background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.3) 0 4deg,transparent 4deg 15deg);animation:ymSpin 4s linear infinite}' + B('alert-myst') + ' .fc-al::after{content:"";position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px;border-radius:50%;border:3px solid #fff;animation:yxRing 3s ease-out infinite;pointer-events:none}';
    r += '.sh-al.ysk-alert-myst{background:radial-gradient(circle,#fff,#f0abfc 25%,#4c1d95 60%,#05030d);border:1.5px solid #fff;color:#fff;text-shadow:0 0 4px #000;box-shadow:0 0 16px #f0abfc;animation:yxNovaS 2s ease-in-out infinite}';
    r += K + 'yxNova{0%{background-size:20% 20%;filter:brightness(3)}30%{background-size:300% 300%}100%{background-size:240% 240%;filter:none}}' + K + 'yxRing{from{transform:scale(.3);opacity:1}to{transform:scale(18);opacity:0}}' + K + 'yxNovaS{50%{box-shadow:0 0 28px #fff,0 0 40px var(--uic11_17_1, #f0abfc)}}';
    // ratings · 크리스탈 프리즘
    r += 'body.ysk-rt-myst ' + L + ' .mtc-man .rt,.sh-rts.ysk-rt-myst b{background:linear-gradient(120deg,#fbcfe8,#c4b5fd,#a5f3fc,#bbf7d0,#fde68a,#fbcfe8)!important;background-size:300% 100%!important;color:#1e1036!important;box-shadow:inset 0 0 0 1px #fff,0 0 10px rgba(196,181,253,.8);animation:ymShim 3s linear infinite}body.ysk-rt-myst ' + L + ' .mtc-man .rt.bad,.sh-rts.ysk-rt-myst b.bad{filter:saturate(.5) brightness(.8)}';
    // flow · 블랙홀
    r += 'body.ysk-flow-myst :is(.mtc-live.full,#sbSlim) .ln.us,.sh-flow.ysk-flow-myst .ln.us{stroke:#f0abfc;stroke-dasharray:2 4;filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 8px #a855f7);animation:ymDash .6s linear infinite}body.ysk-flow-myst :is(.mtc-live.full,#sbSlim) .ln.them,.sh-flow.ysk-flow-myst .ln.them{stroke:#67e8f9;filter:drop-shadow(0 0 6px #22d3ee)}body.ysk-flow-myst :is(.mtc-live.full,#sbSlim) .mfl-plot,.sh-flow.ysk-flow-myst{background:radial-gradient(circle at 50% 50%,#000 0 8%,rgba(168,85,247,.35) 12%,transparent 40%),#05030d!important;background-size:200% 200%!important;animation:yxHole 6s linear infinite}';
    r += K + 'yxHole{0%{background-position:0 50%}50%{background-position:100% 50%}100%{background-position:0 50%}}';
    // pitch · 천상의 구장
    r += B('pitch-myst') + ' .ypt-stripe{fill:var(--uic5_10_1, #2f6b4a)}' + B('pitch-myst') + ' .ypt-stripe.o{fill:var(--uic5_9_0, #2a6243)}' + B('pitch-myst') + ' .ypt-ln{stroke:var(--uin39, #fff7d1);filter:drop-shadow(0 0 4px var(--uic3_18_1, #fde68a))}' + B('pitch-myst') + ' .ypt-field{position:relative;box-shadow:0 0 0 2px var(--uic3_18_1, #fde68a),0 0 30px rgba(var(--uic3_18_1r, 253, 230, 138), .5),0 0 60px rgba(var(--uic10_16_1r, 196, 181, 253), .35)!important}' + B('pitch-myst') + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.28) 45%,transparent 60%) -200% 0/200% 100% no-repeat,radial-gradient(ellipse at 50% -20%,rgba(255,255,255,.45),transparent 55%),radial-gradient(circle,rgba(var(--uic3_18_1r, 253, 230, 138), .8) 0 1px,transparent 1.8px) 0 0/30px 30px;animation:ymSweep 3.5s ease-in-out infinite;mix-blend-mode:screen}';
    r += '.sh-pitch.ysk-pitch-myst{background:#2f6b4a;box-shadow:inset 0 0 0 2px #fde68a,inset 0 0 18px rgba(255,255,255,.5)}.sh-pitch.ysk-pitch-myst i{background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.35) 45%,transparent 60%) -200% 0/200% 100% no-repeat!important;animation:ymSweep 2.6s ease-in-out infinite}.sh-pitch.ysk-pitch-myst u,.sh-pitch.ysk-pitch-myst u::after{border-color:#fff7d1}';
    // background · 별이 쏟아지는 밤
    r += B('bg-myst') + '{background:radial-gradient(circle,#fff 0 1.3px,transparent 2px) 0 0/90px 90px,radial-gradient(circle,rgba(var(--uic3_18_1r, 253, 230, 138), .9) 0 1.1px,transparent 1.8px) 30px 50px/130px 130px,radial-gradient(circle,rgba(var(--uic10_16_1r, 196, 181, 253), .85) 0 1px,transparent 1.6px) 60px 20px/60px 60px,radial-gradient(ellipse at 50% 0,rgba(var(--uic10_13_2r, 168, 85, 247), .35),transparent 55%),radial-gradient(ellipse at 50% 110%,rgba(var(--uic7_16_1r, 34, 211, 238), .22),transparent 50%),var(--uin4, #03030a)!important;animation:yxFall 3s linear 2}';
    r += '.sh-bg.ysk-bg-myst i{background:radial-gradient(circle,#fff 0 1px,transparent 1.6px) 0 0/16px 16px,radial-gradient(circle,#fde68a 0 1px,transparent 1.6px) 6px 9px/22px 22px,radial-gradient(ellipse at 50% 0,rgba(168,85,247,.7),transparent 60%),#03030a;animation:yxFallS 1.4s linear 3}';
    r += K + 'yxFall{to{background-position:-90px 180px,-100px 310px,40px 140px,0 0,0 0,0 0}}' + K + 'yxFallS{to{background-position:-16px 32px,-16px 53px,0 0,0 0}}';
    // crown · 창조주의 왕관
    r += 'body.ysk-crown-myst ' + L + ' .mtc-man.ysk-mvp .rt::after,.sh-crs.ysk-crown-myst b::after{content:"👑";font-size:18px;filter:drop-shadow(0 0 6px #fff) drop-shadow(0 0 12px #a855f7);animation:ymOrbit 2s ease-in-out infinite}body.ysk-crown-myst ' + L + ' .mtc-man.ysk-mvp{background:linear-gradient(90deg,rgba(253,230,138,.25),rgba(168,85,247,.2) 40%,transparent 80%);box-shadow:inset 3px 0 0 #fff}body.ysk-crown-myst ' + L + ' .mtc-man.ysk-mvp .rt,.sh-crs.ysk-crown-myst b{background:conic-gradient(from var(--ya,0deg),#fde68a,#f0abfc,#67e8f9,#fde68a)!important;color:#1e1036!important;box-shadow:0 0 0 2px #fff,0 0 16px #fde68a,0 0 30px #a855f7;animation:yxRot 3s linear infinite}';
    // mascot · 황금 용
    r += 'body.ysk-mascot-myst ' + L + ' .card.fc::after{font-size:52px!important;top:auto!important;bottom:4px!important;right:8px!important;filter:sepia(1) saturate(4) hue-rotate(-12deg) brightness(1.15) drop-shadow(0 0 10px var(--uic3_17_2, #fbbf24)) drop-shadow(0 0 24px var(--uic2_15_2, #f59e0b))!important;animation:ymFloat 2.2s ease-in-out infinite!important}';
    // entrance · 신의 강림
    r += '.fc-m.sys.ent-myst{position:relative;overflow:hidden;padding:9px 12px!important;font-size:1.12em;font-weight:900;text-align:center;background:radial-gradient(ellipse at 50% -40%,rgba(255,255,255,.75),transparent 60%),linear-gradient(90deg,var(--uic10_4_0, #1e1036),var(--uic10_8_2, #4c1d95) 50%,var(--uic10_4_0, #1e1036));border:1px solid #fff;color:#fff;text-shadow:0 0 8px var(--uic3_18_1, #fde68a),0 0 18px var(--uic10_13_2, #a855f7);box-shadow:0 0 30px rgba(var(--uic10_16_1r, 196, 181, 253), .6)}.fc-m.sys.ent-myst::after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 30px,rgba(255,255,255,.12) 30px 40px);animation:yxBeamE 4s linear infinite;pointer-events:none}';
    r += '.sh-ent.ent-myst{background:linear-gradient(90deg,var(--uic10_4_0, #1e1036),var(--uic10_11_2, #7c3aed),var(--uic10_4_0, #1e1036));color:#fff;text-shadow:0 0 6px var(--uic3_18_1, #fde68a);box-shadow:0 0 12px var(--uic10_13_2, #a855f7)}' + K + 'yxBeamE{to{background-position:40px 0}}';
    // banner · 은하 티포
    r += 'body.ysk-flag-cosmic ' + L + ' .card.fc .fc-body::before,.sh-fl.ysk-flag-cosmic b{padding:10px!important;font-size:15px!important;background:radial-gradient(circle,#fff 0 1px,transparent 1.6px) 0 0/16px 16px,radial-gradient(ellipse at 50% 0,rgba(240,171,252,.6),transparent 70%),linear-gradient(90deg,#1e1036,#312e81,#1e1036);color:#fff;letter-spacing:.14em;text-shadow:0 0 10px #fde68a,0 0 20px #a855f7;border:2px solid transparent;border-image:linear-gradient(90deg,#fde68a,#f0abfc,#67e8f9,#fde68a) 1;animation:ymWave 2.4s ease-in-out infinite,yxStar 8s linear infinite}' + K + 'yxStar{to{background-position:-160px 0,0 0,0 0}}';
    // card frame · 오라, deck · 명예의 전당
    r += 'body.ysk-cframe-myst :is(.ycard,.yfc){animation:ymPrism 1.4s linear infinite,yxAura 2s ease-in-out infinite}' + K + 'yxAura{50%{filter:drop-shadow(0 0 14px rgba(255,255,255,.7))}}';
    r += 'body.ysk-dbg-myst #view-deck.on{background:radial-gradient(ellipse at 50% -10%,rgba(253,230,138,.4),transparent 50%),repeating-linear-gradient(90deg,rgba(253,230,138,.06) 0 2px,transparent 2px 120px),radial-gradient(circle,rgba(253,230,138,.7) 0 1px,transparent 1.6px) 0 0/40px 40px,linear-gradient(180deg,#1a1205,#06040f);animation:yxStarD 20s linear 1}' + K + 'yxStarD{to{background-position:0 0,0 0,0 -400px,0 0}}';
    var st = document.createElement('style'); st.id = 'ysk-myst'; st.textContent = r; document.head.appendChild(st);
  })();
  var SETS = [['neon', '🌃 네온 세트', { chat: 'neon', goal: 'neon', sb: 'neon', pitch: 'night', rt: 'neon', flow: 'neon', alert: 'super', bg: 'night', sbst: 'neon' }], ['retro', '📼 레트로 세트', { chat: 'crt', goal: 'pixel', sb: 'carbon', pitch: 'chalk', rt: 'mono', flow: 'mono', alert: 'retro', horn: 'fanfare', sbst: 'arcade' }],
    ['winter', '❄️ 겨울 세트', { chat: 'glass', pitch: 'snow', bg: 'snow', flow: 'ice', rt: 'pastel', sb: 'sapphire', sbst: 'ice', cap: 'winter' }], ['legend', '🐐 레전드 세트', { chat: 'diamond', goal: 'phoenix', sb: 'diamond', pitch: 'gold', rt: 'aurora', flow: 'laser', alert: 'goldrain', bg: 'galaxy', crown: 'diamond', horn: 'orch', sbst: 'phoenix' }]];
  var TIERS = [[270000, '일반', 'c'], [1130000, '희귀', 'r'], [3600000, '영웅', 'e'], [11250000, '전설', 'l'], [1e15, '신화', 'm']];   // 1–2 경기 · 몇 경기 · 반 시즌 · 한 시즌 · 여러 시즌
  function tierFor(p) { if (!p) return ['기본', 'b']; for (var i = 0; i < TIERS.length; i++) if (p <= TIERS[i][0]) return [TIERS[i][1], TIERS[i][2]]; return ['신화', 'm']; }
  // ── the match's pay ──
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
    else if (/리그 ?컵|efl cup|카라바오|carabao/i.test(c)) { f = 1.1; lab = '리그컵'; } else if (/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|pokal|copa|coppa|coupe/i.test(c)) { f = 1.2; lab = '컵 대회'; }
    else if (/플레이오프|play-?off/i.test(c + st)) { f = 1.6; lab = '플레이오프'; }
    var r = /준결승|semi/i.test(st) ? [1.5, '준결승'] : /결승|final/i.test(st) && !/준|quarter|semi/i.test(st) ? [2.5, '결승'] : /8강|quarter/i.test(st) ? [1.2, '8강'] : [1, ''];
    return { f: f, lab: lab, r: r[0], rlab: r[1] };
  }
  function econGear() { var s = shop(), g = 0; if (s) shCat('gear').items.forEach(function (it) { if (s.own['gear.' + it[0]]) g += it[3]; }); return g; }
  // v5.22 📢 관중 분위기 (mod-matchday): 조용 ×0.6 … 폭발 ×1.8 chat speed
  function crowdF() { try { var c = Y.mday && Y.mday.crowd ? Y.mday.crowd() : null; return c && c.f > 0 ? c.f : 1; } catch (e) { return 1; } }
  function bigM(d) { try { var b = typeof Y.bigMatch === 'function' ? Y.bigMatch(d || (Y.state && Y.state.data)) : null; return b && b.heat ? b : null; } catch (e) { return null; } }
  // derby / title race / survival get a pay boost; finals, semis, play-offs and Europe already pay more through the cup factors, so only a little on top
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
    // econ-up-1214 (jacob 12-14 "수급을 올리자"): start 220000 → 300000 so the bigger 12-13 catalog takes as long as before (mid club, every non-mythic item ~11.7 seasons; sim8 cat_10). Below: the 12-03 notes.
    // ⚖️ shop v2 econ (2026-12-03, 20-season sim weak/mid/strong): a lower start (220000) that grows with the channel. Every subscriber
    // milestone (13, up to 1천만) adds +14% to the match pay, so the shop's later tiers come into reach later in a career:
    // mid club ≈ S1 31k · S5 198k · S10 457k (일반~전설 + 장비 ≈ 481k at ~10.4) · 신화 at ~18; strong club ~7 / ~12 seasons.
    var chM = 0, chN = 0; try { var CHs = FC && FC.ch; if (CHs) { chM = CHs.ms || 0; chN = CHs.subs || 0; } } catch (e) { } var chF = 1 + 0.14 * (CHs && CHs.v2 ? Math.min(CH_MS.length, (CHs.m0 || 0) + (CHs.k || 0)) : chM);   /* ch-scale-v1: same pay as before for this club */
    var T = 300000 * club * chF * kf * kr * run * fcF * (1 + gear / 100) * bp;
    return { T: Math.round(T / 1000) * 1000, parts: [['구단 크기', club0, L[1] + (att ? ' · 관중 ' + att.toLocaleString('ko-KR') : '') + ' · 팬 분위기 ' + Math.round(mood) + (pos ? ' · ' + pos + '위' : '')], ['대회', kf, K.lab], K.rlab ? ['라운드', kr, K.rlab] : null, run > 1 ? ['시즌 막판', run, pos <= 3 ? '위쪽 싸움' : '강등 싸움'] : null, gear ? ['방송 장비', 1 + gear / 100, '+' + gear + '%'] : null, club > club0 + 0.01 ? ['💪 약팀 응원', club / club0, '작은 구단일수록 팬들이 더 챙겨 줘요'] : null, bp > 1 ? ['🔥 ' + BM.label, bp, '빅 매치 날'] : null, chF > 1 ? ['🔔 채널 성장', chF, '구독자 ' + chFmt(chN) + ' · 기념 ' + chM + '번'] : null].filter(Boolean) };
  }
  function econScale() { return C && C.econ ? Math.max(0.3, Math.min(8, C.econ.T / 80000)) : 1; }
  // the final whistle: whatever the chat did not give in alerts comes as the match-day settlement
  // the chance we had to win (from the table, home or away), kept from the 승부 예측 maths
  function econPW() { try { if (C && C.pW == null) predInfo(); } catch (e) { } return C && C.pW != null ? C.pW : 0.45; }
  // 🗡️ jacob: a win over a starting XI worth far more than ours pays extra (2× / 3× / 5×). Needs the reader's XI values.
  function xiRatio(s) { try { var m = Y.state.data.liveMatch.match, h = +m.hXIVal || 0, a = +m.aXIVal || 0, us = s && s.mh ? h : a, th = s && s.mh ? a : h; if (C) C.xrRep = 0; if (us > 0 && th > 0) return th / us;
    // fallback when the XI values are unknown: club reputation (FM's 0–10,000 scale), a gap of 1,500 / 2,500 / 4,000 counts like 2× / 3× / 5×
    var hr = +m.hClubRep || 0, ar = +m.aClubRep || 0, ur = s && s.mh ? hr : ar, tr = s && s.mh ? ar : hr; if (ur > 0 && tr > 0) { var g = tr - ur; if (C) C.xrRep = 1; return g >= 4000 ? 5 : g >= 2500 ? 3 : g >= 1500 ? 2 : 0; } return 0; } catch (e) { return 0; } }
  function gkBonus(r) { return r >= 5 ? 0.35 : r >= 3 ? 0.2 : r >= 2 ? 0.1 : 0; }
  // 👑 빅6 (jacob): the six best other clubs in our league. The live table counts once we have played 10 league games;
  // before that, last season's final six (kept from our own table, same league only). Works in any league.
  function big6() {
    var d = Y.state && Y.state.data; if (!d) return null; var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], div = String(d.division || ''), sea = String(d.season || '').slice(0, 9);
    var live = T.filter(function (r) { return !r.mine; }).sort(function (a, b) { return a.pos - b.pos; }).slice(0, 6).map(function (r) { return r.team; });
    if (me && (me.played || 0) >= 10 && live.length === 6) { try { localStorage.setItem('yagobi.big6', JSON.stringify({ div: div, sea: sea, teams: live })); } catch (e) { } return { teams: live, src: 'live' }; }
    try { var P = JSON.parse(localStorage.getItem('yagobi.big6') || 'null'); if (P && P.div === div && P.sea !== sea) { var here = {}; T.forEach(function (r) { here[r.team] = 1; }); var L = P.teams.filter(function (t) { return here[t]; }); if (L.length >= 4) return { teams: L, src: 'last' }; } } catch (e) { }
    return null;
  }
  function big6Opp() { var B = big6(), d = Y.state && Y.state.data; if (!B || !C || !d) return null; var op = (d.table || []).filter(function (r) { return !r.mine && (shortName(r.team) === C.ctx.os || r.team === C.ctx.os); })[0]; return op && B.teams.indexOf(op.team) >= 0 ? { team: op.team, pos: op.pos, src: B.src, all: B.teams } : null; }
  // club-stall-v1 (jacob 12-26): a win and a loss are 60 points of the match pay further apart. What a win adds and a loss takes is
  // weighed by the chance of each (the same table odds as econPW), so over a season the total stays where it was.
  function econSwing(s, pW) { var w = RW(s); if (!w) return 0; var pD = Math.max(0.16, 0.28 - Math.abs(pW - 0.42) * 0.2), pL = Math.max(0.08, 1 - pW - pD); return w > 0 ? 0.6 * pL / (pW + pL) : -0.6 * pW / (pW + pL); }
  function econRB(s, pW) { return RW(s) > 0 ? 0.3 * (1 - pW) : RW(s) < 0 ? 0 : 0.15 * (1 - pW); }   // a draw an underdog fought for is worth more
  // 🧮 gifts during the match are an advance on the match money: never more than the score right now would pay
  function donRoom() {
    if (QUIET) return 0;
    if (!C || !C.econ || !C.snap) return 1e12; var s = C.snap, T = C.econ.T, w = RW(s) > 0, l = RW(s) < 0;
    return T * (w ? 1.05 : l ? 0.85 : 1) * (1 + 0.05 * Math.min(6, s.us || 0)) * 1.05 + T * econRB(s, econPW()) - (C.donSum || 0);
  }
  // 🔔 채널 구독자 (jacob 2026-12-02 "구독자수 느는 시스템도 있지??"): one number per save that grows with results
  // (win, giant killing, big-6, big match, streaks, finals, trophies) and slips a little on losing runs; the live viewers
  // lean on it, and round numbers pay a Y코인 bonus with an alert.
  var CH_MS = [[1000, 500], [2000, 800], [5000, 1500], [10000, 2500], [20000, 3500], [50000, 6000], [100000, 10000], [200000, 15000], [500000, 25000], [1000000, 40000], [2000000, 50000], [5000000, 60000], [10000000, 80000]];
  // ch-scale-v1: the channel follows the club's real size (league, crowd, place) and grows with results
  function chTier(div) { var s = String(div || '');
    if (/내셔널 ?리그 ?(노스|사우스|north|south)|national league (north|south)/i.test(s)) return [180, 900];
    var L = econLeague(s)[0]; return L >= 1 ? [45000, 38000] : L >= 0.6 ? [9000, 17000] : L >= 0.55 ? [4000, 12000] : L >= 0.45 ? [2600, 9000] : L >= 0.38 ? [1000, 4500] : [420, 2500]; }
  function chBaseV(d) { try { d = d || (Y.state && Y.state.data) || {}; var T = chTier(d.division), cr = +(d.crowd && d.crowd.average) || T[1], st = d.status || {}, pos = st.position || 0, size = st.size || 24;
    var sz = Math.max(0.35, Math.min(3.2, Math.pow(cr / T[1], 1.4))), pl = !pos ? 1 : pos <= 3 ? 1.2 : pos > size - 3 ? 0.9 : 1; return Math.max(60, T[0] * sz * pl); } catch (e) { return 1000; } }
  function chMsAt(n) { var k = 0; CH_MS.forEach(function (m) { if (n >= m[0]) k++; }); return k; }
  function chOld0(d) { var cr = +(d && d.crowd && d.crowd.average) || 0, vb = cr ? Math.max(180, Math.min(9000, Math.round(cr / 12))) : 900; return chMsAt(vb * 8); }   // where the old system started this club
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
  // edge-v1: a replayed match pays nothing, but its result replaces the first play's in the counters
  function repFix(s) { var P = FC && FC.pres, id = C && C.id; if (!P || !id || !P[id] || (C.econ && C.econ.parts[1] && C.econ.parts[1][2] === '친선')) return; var o = P[id], n = RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd'; if (o === n) return; var A = achSt(); if (!A) return;
    if (o === 'w') { A.win = Math.max(0, (A.win || 0) - 1); A.run = 0; } if (n === 'w') { A.win = (A.win || 0) + 1; A.run = (A.run || 0) + 1; if (A.run > (A.streak || 0)) A.streak = A.run; }
    P[id] = n; fcSave(true); }
  function econSettle(s) {
    if (C && C.waitPk) return;   // the 30 s settlement safety net must also wait for a winner
    try { var sh0 = shop(); if (C && !C.settled && sh0 && sh0.last && sh0.last.id === C.id) sh0.last.rp = 1; } catch (e) { }   // mr-coin-v1: a replayed match pays nothing, so its card shows no coin line
    // replay-v1 (v5.22 즉결): a match already paid its 즉결 30% (then the save was loaded and it was played again) settles nothing more
    if (C && !C.settled && shExt('qrPaid', C.id) === true) { C.settled = 1; C.rep = 1; try { sys('mod', '🔁 즉결로 이미 정산한 경기예요 · 이번엔 ' + CUR.name + '이 안 들어와요', {}, 0); } catch (e) { } return; }
    if (noPay()) { if (C) { C.settled = 1; try { if (C.rep) repFix(s); } catch (e) { } } return; }
    var sh = shop(); if (!sh || !C || !C.econ || C.settled) return;
    try { var SH0 = shopShared(), O0 = Y.loadJson(FC_KEY, null), os0 = SH0 ? Y.loadJson(SHOP_ALL, null) : O0 && O0.shop; if ((O0 && O0.paid && O0.paid[C.id]) || (os0 && os0.last && os0.last.id === C.id)) { C.settled = 1; fcLoad(Y.state && Y.state.data); fcLog('settle: the other window already paid ' + C.id); return; } } catch (e) { }   // coin-2win-v1: read the store, not this window's copy
    try { var pd = String(C.id || '').split('|')[0].slice(0, 10), l0 = (sh.log || [])[0];   // qa523h-v1: one match id is paid once per save
      if (!(Y.crOtherGen && Y.crOtherGen(Y.state && Y.state.data, C.id)) && ((FC.paid && FC.paid[C.id]) || (sh.last && sh.last.id === C.id)) || (l0 && sh.last && Date.now() - (sh.last.at || 0) < 6 * 3600000 && l0.day === pd && l0.opp === C.ctx.os && l0.sc === s.us + '-' + s.ts)) { C.settled = 1; try { fcLog('settle: already paid ' + C.id); } catch (e) { } return; } } catch (e) { }
    C.settled = 1;
    try { FC.paid = FC.paid || {}; FC.paid[C.id] = Date.now(); FC.pres = FC.pres || {}; FC.pres[C.id] = RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd'; if (Object.keys(FC.pres).length > 520) Object.keys(FC.pres).forEach(function (k) { if (!FC.paid[k]) delete FC.pres[k]; });   /* edge-v1 */ var pk = Object.keys(FC.paid); if (pk.length > 500) pk.sort(function (a, b) { return FC.paid[a] - FC.paid[b]; }).slice(0, pk.length - 500).forEach(function (k) { delete FC.paid[k]; }); } catch (e) { }   // replay-v1: remember settled matches per save
    var res = RW(s) > 0 ? 1.05 : RW(s) < 0 ? 0.85 : 1, gl = 1 + 0.05 * Math.min(6, s.us || 0), total = Math.round(C.econ.T * (res * gl + econSwing(s, econPW())) / 1000) * 1000, got = C.donSum || 0, add = Math.max(0, total - got);
    // 🏆 jacob: a result bonus on top (win 15%, draw 5%, loss nothing); the base above leans less on the result to keep the season total
    var pW = econPW(), xr = RW(s) > 0 ? xiRatio(s) : 0, b6 = RW(s) > 0 && !/친선/.test(String(C.econ.parts[1] && C.econ.parts[1][2])) ? big6Opp() : null, b6b = b6 ? Math.round(C.econ.T * 0.1 / 1000) * 1000 : 0, gkb = Math.round(C.econ.T * gkBonus(xr) / 1000) * 1000 + b6b, rb = Math.round(C.econ.T * econRB(s, pW) / 1000) * 1000 + gkb; total += rb; add = Math.max(0, total - got);
    // 🔁 the double (jacob): a league win home and away over the same big-6 club in one season, paid on the second win
    C.b6dbl = 0; if (b6 && typeof C.home === 'boolean' && /리그/.test(String(C.econ.parts[1] && C.econ.parts[1][2]))) { try { var sd = achSt(), sse = String((Y.state.data || {}).season || '').slice(0, 9); if (sd.b6ds !== sse) { sd.b6ds = sse; sd.b6d = {}; } var rec = sd.b6d[b6.team] = sd.b6d[b6.team] || {}, was = rec.h && rec.a; rec[C.home ? 'h' : 'a'] = 1; if (!was && rec.h && rec.a) { C.b6dbl = 1; var db = Math.round(C.econ.T * 0.1 / 1000) * 1000; b6b += db; gkb += db; rb += db; total += db; add = Math.max(0, total - got); } } catch (e) { } }
    var sea = String((Y.state && Y.state.data && Y.state.data.season) || '').slice(0, 9) || '시즌'; var mpay = 0; if (QUIET) { mpay = Math.max(Math.round(Math.max(total, got) * ECON_K / 1000) * 1000, C.dqSum || 0);   /* dq-num-v1: the bonus always covers the coins the chat showed */ sh.earned += mpay; sh.sea = sh.sea || {}; sh.sea[sea] = (sh.sea[sea] || 0) + mpay; potAdd(sh, sea, mpay * 0.5); } else {   /* coin-bal-v1 (jacob 12-12 "너무 타이트하게는 만들지 말고", Fable): match pay goes to the wallet now; the jar keeps a 25% season bonus (×POT_K) */ sh.earned += add; sh.sea = sh.sea || {}; sh.sea[sea] = (sh.sea[sea] || 0) + total; }
    sh.last = { id: C.id, at: Date.now(), opp: C.ctx.os, cs: C.ctx.cs, club: C.ctx.club || '', sc: s.us + '-' + s.ts, res: RW(s) > 0 ? 'w' : RW(s) < 0 ? 'l' : 'd', home: typeof C.home === 'boolean' ? C.home : (function () { var q = String(C.id || '').split('|'); return q.length >= 3 ? stSide(q, C.ctx.club || '', C.ctx.os) : null; })(), base: Math.max(total, got) - rb, rb: rb - (typeof gkb === 'number' ? gkb : 0), gk: typeof gkb === 'number' ? gkb : 0, e0: C.e0 || 0, seen: QUIET ? 1 : 0 };
    try { if (C.dqPg && !C.dqPg.done) dqPgEnd(0); } catch (e) { }   /* dqbd-v1: a gauge left open (reload) closes unpaid */
    try { sh.last.dq = C.dqN || 0; sh.last.dqs = C.dqSum || 0; sh.last.dqc = C.dqC || 0; try { var tk = dqTop(); if (tk) sh.last.dqk = tk.n; if (C.dqPg && C.dqPg.hit) sh.last.dqp = 1; } catch (e) { } sh.last.pa = QUIET ? mpay : 0; sh.last.v = 2; } catch (e) { }   // mr-coin-v1: what the result card's coin line reads
    gdSell(sh, s, sea);   // club-goods-v1
    sh.log = sh.log || [], sh.log.unshift({ day: String(C.id || '').split('|')[0].slice(0, 10), opp: C.ctx.os, sc: s.us + '-' + s.ts, comp: C.econ.parts[1] ? C.econ.parts[1][2] : '', don: got, settle: QUIET ? mpay : add, total: QUIET ? mpay : Math.max(total, got), gd: sh.last.gd ? sh.last.gd.v : undefined }); if (sh.log && sh.log.length > 60) sh.log.length = 60;   // coin-bal-v1: logged again (Y코인 부자 · 3시즌 칭호 · m50 · shPerMatch read it)
    C.lastSettle = { don: got, settle: add, res: res, gl: gl };
    var fr = !!(C.econ.parts[1] && C.econ.parts[1][2] === '친선');
    try { var aT = achSt(); if (!fr) aT.match = (aT.match || 0) + 1; /* fc-friendly-v1 */ if (!fr) resSync(Y.state && Y.state.data, String(C.id || '').split('|')[0].slice(0, 10)); /* fc-runs-v1 */ if (fr) { } else if (RW(s) > 0) { aT.win = (aT.win || 0) + 1; aT.run = (aT.run || 0) + 1; if (aT.run > (aT.streak || 0)) aT.streak = aT.run; var bigS = C.econ.parts.some(function (p) { return p && (p[2] === '결승' || /챔피언스|유로파|컨퍼런스|UEFA|유럽/.test(String(p[2] || ''))); }); if (bigS) aT.final = (aT.final || 0) + 1; } else aT.run = 0; if (!fr && !s.ts) aT.cs = (aT.cs || 0) + 1; if (!fr && (s.us || 0) >= 4) aT.goals = (aT.goals || 0) + 1; } catch (e) { }
    try { if (!fr) { var dU = s.us - s.ts; if (dU > 0 && (C.low || 0) <= -2) achHidden('comeback'); if (dU > 0 && C.late) achHidden('late'); if (dU > 0 && C.redU) achHidden('ten'); if (dU >= 5) achHidden('thrash'); if (!dU && s.us >= 3) achHidden('crazy'); if (!dU && !s.us && (s.min || 0) >= 85) achHidden('nil'); fhSave(s, featCheck(s)); } } catch (e) { }
    try { predSettle(s); } catch (e) { }
    try { if (!fr) lvSettled(s, { home: C.home, late: !!C.late, low: C.low || 0 }); } catch (e) { }   // shoplv: 스킨 미션 (lv-lazy-v2: loads the module first when it is not there yet)
    try { var chd = chSettle(s, fr, xr, b6); sh.last.chd = chd; sh.last.chn = FC.ch.subs; if (chd) sys('mod', (chd > 0 ? '📈 구독자 +' : '📉 구독자 ') + chd.toLocaleString('ko-KR') + ' · 지금 ' + FC.ch.subs.toLocaleString('ko-KR') + '명', {}, 9600); } catch (e) { }
    fcSave(true); setTimeout(achCheck, 6000);
    if (b6b) { if (C.b6dbl) sys('mod', '🔁 빅6 더블! ' + esc(shortName(b6.team)) + '를 홈·원정 모두 이겼어요', { raw: 1 }, 6200); sys('mod', '👑 빅6 격파! ' + esc(shortName(b6.team)) + (b6.src === 'live' ? ' (지금 ' + b6.pos + '위)' : ' (지난 시즌 상위 6팀)') + (QUIET ? '' : ' · +' + won(b6b)), { raw: 1 }, 6500); ['빅6 잡았다!!!', '강팀 상대로 이기는 맛 ㅋㅋ', esc(shortName(b6.team)) + ' 별거 없네', '이제 우리도 빅7 ㄱㄱ'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 6900 + i * rint(700, 1200), who: w, tpl: tx, x: {}, echo: 1 }); }); gkb -= b6b; }
    if (gkb) { sys('mod', '🗡️ 자이언트 킬링! ' + (C.xrRep ? '상대가 훨씬 이름난 구단' : '상대 선발 몸값이 우리의 ' + (Math.round(xr * 10) / 10) + '배') + (QUIET ? '' : ' · +' + won(gkb)), { raw: 1 }, 7000); ['몸값 ' + (Math.round(xr * 10) / 10) + '배 차이를 이겼다고??', '돈으로 축구 하는 거 아니다 ㅋㅋㅋ', '이게 축구지', '저쪽 선수 한 명 값이 우리 팀 전체 ㅋㅋ', '감독님 전술로 이겼다'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 7600 + i * rint(700, 1300), who: w, tpl: tx, x: {}, echo: 1 }); }); }
    if (QUIET) return;
    sys('mod', RW(s) > 0 ? (s.us === s.ts ? '🥅 승부차기 승리! ' : '') + '🏆 승리 보너스 +' + won(rb - gkb - b6b) + (pW <= 0.3 ? ' · 🔥 이변 보너스!' : pW >= 0.65 ? ' · 이길 만한 경기라 조금' : '') : RW(s) < 0 ? '😞 졌으니 결과 보너스는 없어요' : '🤝 무승부 보너스 +' + won(rb), { raw: 1 }, 8000);
    sys('mod', '💰 오늘 받은 ' + CUR.name + ' 정산 +' + won(add) + ' (경기 중 ' + won(got) + ' · 결과 보너스 ' + won(rb) + ' · 오늘 합계 ' + won(Math.max(total, got)) + ')', { raw: 1 }, 9000);
  }
  var SH_OPEN = false, SH_PRE = null, SH_PEEK = false;   // the drawer, what is being tried on (not bought), drawer tucked away to look
  var SH_UI = { cat: 'all', fil: 'all', sort: 'cat', q: '', top: 'sea' };
  function shop() {
    if (!FC) return null; var s = FC.shop;
    if (!s) { var sum = 0; Object.keys(FC.fans || {}).forEach(function (n) { sum += FC.fans[n].don || 0; }); s = FC.shop = { earned: sum + 50000, spent: 0, own: {}, eq: {}, snd: true, gift: 50000, nw3: 1 }; }
    if (!s.v2) { s.v2 = 1; s.earned += 1000000; s.gift = (s.gift || 0) + 1000000; s.wish = s.wish || {}; s.log = s.log || []; s.sea = s.sea || {}; fcSave(true); }   // the bigger shop opens with a present
    if (!s.v3 && !IS_OV) { var nw3 = !!s.nw3; delete s.nw3; s.v3 = Date.now(); s.earned += 2000000; s.gift = (s.gift || 0) + 2000000; s.rev = Date.now(); fcSave(true); if (!nw3) try { if (Y.onNote) Y.onNote('🪙', '상점 새단장 선물 +2,000 ' + CUR.name, '이제 경기가 끝날 때마다 ' + CUR.name + '이 지갑에 바로 들어와요'); } catch (e) { } }   // coin-bal-v1: one gift per shop (main window only)
    if (!IS_OV && !(Y.state && Y.state.data && Y.state.data.archive)) RET_WAVES.forEach(function (w) { if (w[0] !== 'ret4' && !s[w[0]]) shRetire(s, w); });
    // shop-back-v1: a shop that 7.4.0 tidied hears once that the goods are back
    if (!IS_OV && s.ret6 && s.ret6.n && !s.ret6.back && !(Y.state && Y.state.data && Y.state.data.archive)) { s.ret6.back = 1; s.rev = Date.now(); fcSave(true); try { if (Y.onNote) Y.onNote('🪙', '정리했던 꾸미기가 상점에 돌아왔어요', '돌려받은 ' + CUR.name + '으로 다시 살 수 있어요'); } catch (e) { } }
    return s;
  }
  // shop-retire-v1: full refund of every retired item this shop owns (paid price when known, else the list price; free · reward items 0)
  function shRetire(s, W) {
    W = W || RET_WAVES[0]; if (s[W[0]]) return; var renew = W[0] === 'ret4', R = W[1], RI = W[2] || {}, RX = W[4] || {}, n = 0, v = 0, names = [], mg = 0, now = Date.now();
    var lvBack = function (c, id, k) {   // shop-tidy-v2b: 스킨 레벨 · 갈래 paid on a removed sbst come back too; a merged one's mission counters move to the kept key
      var L = s.lvx && s.lvx.sk && s.lvx.sk[k], it = shItem(c, id), b = 0; if (!L || !it) return 0; var r10 = 10 * CUR.per;
      [0, 0, 4, 5, 6].forEach(function (pc, l) { if (l >= 2 && (L.buy || 1) >= l) b += Math.max(r10, Math.round((it[6] || it[2]) * pc / 100 / r10) * r10); });
      var nb = Object.keys(L.brs || {}).length; if (nb > 1) b += (nb - 1) * Math.max(r10, Math.round((it[6] || it[2]) * 0.25 / r10) * r10);
      return b; };
    Object.keys(s.own || {}).forEach(function (k) { var c = k.split('.')[0], id = k.slice(c.length + 1); if (!s.own[k] || id === 'base' || !(R[c] || RI[k] != null || RX[k])) return;
      var it = shItem(c, id), P = (s.paid || {})[k], pay = P ? +P[0] || 0 : it && it[2] > 0 && !(it[4] && /^(trk|dex|engr):/.test(it[4])) ? (it[6] || it[2]) : 0;
      // ret4 only repairs a paid remnant from a stale window when ret3 recorded zero returns.
      if (renew && (!(s.ret3 && s.ret3.n === 0) || !P || !Number.isSafeInteger(pay) || pay <= 0)) return;
      if (W[5] === 'paid' && !(pay > 0 && P)) return;
      if (renew && !it) names.push('팀 로고 채팅 꾸미기');
      var keep = !R[c] && RI[k] ? RI[k] : '', kk = keep ? c + '.' + keep : '';   // a folded look-alike → the kept item, free (and not sellable back: paid 0)
      if (keep === id) { s.paid[k] = [0, now]; n++; v += pay; if (it && names.length < 4) names.push(it[1]); return; }   // save-pen-v1: stays owned and worn
      pay += lvBack(c, id, k);
      if (keep) { if (!s.own[kk]) { s.own[kk] = 1; s.paid = s.paid || {}; s.paid[kk] = [0, now]; } if (s.eq && s.eq[c] === id) s.eq[c] = keep; mg++;
        try { var LX = s.lvx && s.lvx.sk; if (LX && LX[k]) { if (!LX[kk]) { LX[kk] = LX[k]; LX[kk].buy = 1; LX[kk].brs = {}; LX[kk].br = ''; } delete LX[k]; } } catch (e) { } }
      else { if (s.eq && s.eq[c] === id) delete s.eq[c]; try { if (s.lvx && s.lvx.sk) delete s.lvx.sk[k]; } catch (e) { } }
      try { var LK = s.looks && s.looks.L; if (LK) Object.keys(LK).forEach(function (q) { var o = LK[q]; if (o && o.eq && o.eq[c] === id) { if (keep) o.eq[c] = keep; else delete o.eq[c]; } }); } catch (e) { }   // 내 룩 presets follow
      delete s.own[k]; if (s.paid) delete s.paid[k]; if (s.wish) delete s.wish[k]; n++; v += pay; if (it && names.length < 4) names.push(it[1]); });
    Object.keys(R).forEach(function (c) { if (s.eq && s.eq[c] != null) delete s.eq[c]; });
    if (!renew) v = Math.ceil(v / 1000) * 1000; var fromS = Math.min(Math.max(0, s.spent || 0), v); s.spent = (s.spent || 0) - fromS; if (v > fromS) s.earned = (s.earned || 0) + v - fromS;   // shop-tidy-v2b: always paid in full, even when 'spent' was reset
    s[W[0]] = { n: n, v: v, at: now, names: names, seen: n ? 0 : 1, why: W[3], mg: mg };
    if (n) { s.rlog = s.rlog || []; s.rlog.unshift({ k: 'retire', v: v, at: now, n: n, full: 1, why: W[3] });   /* ret-why-v1: the new shop's 정리 내역 prints why, not the key 'retire' */ if (s.rlog.length > 30) s.rlog.length = 30;
      if (renew) { Object.assign(s.rlog[0], { wave: W[0], key: 'ovchat.crest', why: W[3], names: names }); return; }
      try { if (Y.onNote) Y.onNote('🪙', '상점 정리 · 산 값 그대로 돌려받았어요', n + '개 · +' + Math.round(v / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name + ' (' + W[3] + (W[0] === 'ret8' ? ', 그대로 쓸 수 있어요)' : '를 정리했어요)')); } catch (e) { } }
    if (renew) return;   // caller commits the wave and the wallet together
    s.rev = now; try { fcSave(true); } catch (e) { }   // shop-tidy-v2b: the other window must not save its older copy over the refund
  }
  function shWallet() { var s = shop(); return s ? Math.max(0, s.earned - s.spent) : 0; }
  // yc-quiet-v1: the season jar. potPaid[season] = how much of that jar was already settled (late cup games after the end still count)
  function potAdd(sh, sea, v) { if (!sh || !(v > 0)) return; sh.pot = sh.pot || {}; sh.pot[sea] = (sh.pot[sea] || 0) + v; }
  function potCur() { var d = (Y.state && Y.state.data) || {}; return String(d.season || '').slice(0, 9) || '시즌'; }
  function potPay() {
    if (!QUIET || IS_OV || noPay()) return 0; var sh = shop(); if (!sh || !sh.pot) return 0; var d = (Y.state && Y.state.data) || {}, cur = potCur(), n = 0; sh.potPaid = sh.potPaid || {};
    Object.keys(sh.pot).forEach(function (k) { if (k === cur && !d.seasonComplete) return; var due = (sh.pot[k] || 0) - (sh.potPaid[k] || 0); if (!(due > 0)) return; sh.potPaid[k] = sh.pot[k];
      try { ttSeaEnd(sh, k); } catch (e) { }
      var pay = Math.round(due * POT_K / 1000) * 1000; if (!(pay > 0)) return; sh.earned += pay; n += pay;
      sh.log = sh.log || []; sh.log.unshift({ day: String(d.gameDate || '').slice(0, 10), opp: '', sc: '', comp: '🏁 ' + k + ' 시즌 끝 보너스', don: 0, settle: pay, total: pay, pot: 1 }); if (sh.log.length > 60) sh.log.length = 60;
      sh.ach = sh.ach || { st: {}, got: {}, paid: 0 }; sh.ach.fresh = (sh.ach.fresh || 0) + 1; });
    if (n) fcSave(true); return n;
  }
  function potDue() { var sh = shop(); if (!sh || !sh.pot) return 0; var k = potCur(); return Math.round(Math.max(0, (sh.pot[k] || 0) - ((sh.potPaid || {})[k] || 0)) * POT_K / 1000) * 1000; }
  function shCat(c) { return SHOP.filter(function (x) { return x.cat === c; })[0]; }
  function shItem(c, id) { var g = shCat(c); return g && g.items.filter(function (i) { return i[0] === id; })[0]; }
  // style-sets: a purchased bundle is one receipt. Its six wearable rights are derived, never
  // six extra receipts. Six separate purchases also unlock the bundle without a seventh charge.
  var YS_PARTS = ['ovfjc', 'ovpp', 'ovtop', 'ovgoal', 'cap', 'ovother'];
  var YS_PRICES = { bcast: [9000, 2000], sprint: [3400, 750], folio: [3400, 750], orbit: [9000, 2000],
    // ovt-v1 (jacob 12-22 23:22 KST: all five, set 9,000 Y): [set, piece, GOAL plate where it has a price of its own]
    manga: [9000, 2000], arcade: [9000, 2000], depart: [9000, 2000, 2500], najeon: [9000, 2000, 4900], jersey: [9000, 2000, 2500],
    // ovt-v2 (jacob 12-23 10:08 KST, picked four more of eight)
    alley: [9000, 2000], snack: [9000, 2000], bill: [9000, 2000], groovy: [9000, 2000],
    // ovt-v3 (jacob 12-24 15:15 and 15:49 KST, picked five of thirteen; the fan chat keeps its usual look)
    crst: [15000, 3400], hanji: [15000, 3400], pure: [15000, 3400], dlab: [15000, 3400], metro: [15000, 3400],
    // ovt-v4 (jacob 12-24 18:53 KST "셋다 좋다")
    isle: [15000, 3400], nova: [15000, 3400], fcut: [15000, 3400],
    // term-set-v1 (jacob 12-26 13:26 KST "중계 세트도 만들기"): goes with the theme claude-term
    term: [15000, 3400],
    // occasion-sets-v1 (jacob 12-26 15:05 KST "전부 이대로 만들기"): a rival match and a winter match; mod-compday.js puts them on by itself on those days
    duel: [9000, 2000], frost: [9000, 2000],
    // occasion-sets-v2 (jacob 12-26 18:13 KST "둘 다 하기"): a cup final and the first league match of a season
    medal: [9000, 2000], debut: [9000, 2000],
    // comp-lux-v1 (jacob 12-26 23:24 KST "전부 이대로 만들기"): go with the themes claude-note and pixel-town
    note: [15000, 3400], pixel: [15000, 3400],
    // knit-set-v1 (jacob 12-27 13:30 KST "머플러 한 벌만 먼저"): one knitted scarf in the club's colour
    knit: [15000, 3400],
    // docu-set-v1 (jacob 12-27 13:33 KST "이대로 만들기"), card-ticket-v1 (13:47 KST "카드 섹션과 입장권")
    docu: [15000, 3400], tifo: [15000, 3400], tick: [15000, 3400] };
  function ysItem(c, id) { return /^(bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(id) && (c === 'ovset' || YS_PARTS.indexOf(c) >= 0); }
  function ysComplete(s, id) { return YS_PARTS.every(function (c) { return !!s.own[c + '.' + id]; }); }
  function ysPaid(s, k) {
    var p = s.own[k] && s.paid && s.paid[k];
    return p && Number.isFinite(+p[0]) && +p[0] > 0 ? +p[0] : 0;
  }
  // A purchased piece remains a direct right. Only its original unbundled receipt counts.
  function ysReceipts(s, id) {
    return YS_PARTS.map(function (cat) { return cat + '.' + id; }).filter(function (k) {
      return ysPaid(s, k) > 0 && !s.paid[k][2];
    });
  }
  function ysCredit(s, id) {
    return s.own['ovset.' + id] ? 0 : ysReceipts(s, id).reduce(function (sum, k) { return sum + ysPaid(s, k); }, 0);
  }
  function ysFold(s, id) {
    var k = 'ovset.' + id;
    if (!s.own[k] && !ysComplete(s, id)) return;
    // Preserve old folded totals, direct keys and gifts. Six separate rights need no seventh payment.
    if (!s.own[k]) {
      s.own[k] = 1;
      s.paid = s.paid || {};
      if (!s.paid[k]) s.paid[k] = [0, Date.now()];
    }
    s.shop2Links = s.shop2Links || {};
    if (!s.shop2Links[k]) s.shop2Links[k] = ysReceipts(s, id);
    if (s.wish) {
      delete s.wish[k];
      YS_PARTS.forEach(function (cat) { delete s.wish[cat + '.' + id]; });
    }
  }
  function shOwn(c, id) {
    var s = shop();
    if (!s) return false;
    if (id === 'base' || s.own[c + '.' + id]) return true;
    return ysItem(c, id) && (c === 'ovset' ? ysComplete(s, id) : !!s.own['ovset.' + id]);
  }
  function ysRefund(s, c, id) {
    if (!ysItem(c, id)) return true;
    // No refund action on a derived entitlement, or a gift with no paid receipt.
    if (c === 'ovset') return ysPaid(s, c + '.' + id) > 0 || !!(s.shop2Links && (s.shop2Links['ovset.' + id] || []).length);
    return ysPaid(s, c + '.' + id) > 0 && !s.own['ovset.' + id] && !ysComplete(s, id);
  }
  // set-takes-all-v1 (jacob 12-26 18:18 KST "글구 계별쓰다가 모음쓰면 다 그걸로 바뀌게해줘"): what a set draws. Putting a set on takes off the single pieces
  // in these places, so nothing of another look stays mixed in. mod-shop2.js uses the same list, mod-compday.js follows it for the day looks.
  var SCENE_SET = /^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/;
  function ysCovers(id) {
    if (!id || id === 'base' || id === 'muk') return [];
    var c = YS_PARTS.slice();
    if (SCENE_SET.test(id)) { c.push('fxwin', 'fxcup', 'fxsave'); if (MOM_SET.test(id)) c.push('fxmom'); }
    else if (!/^(bcast|sprint|folio|orbit)$/.test(id)) c.push('ovchat');   // these dress the fan chat window too
    return c;
  }
  var MOM_SET = /^(isle|nova|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|pure|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/;   // sets with a MOM scene of their own
  function ysSolo(eq, id) { return ysCovers(id).filter(function (c) { if (!eq[c] || eq[c] === 'base') return false; eq[c] = 'base'; return true; }); }
  function ysWear(c, id) {
    if (IS_OV || (c !== 'ovset' && YS_PARTS.indexOf(c) < 0) || !fcEnsure()) return false;
    shMerge();
    var s = shop();
    if (c === 'ovset' && id === 'muk') id = 'base';
    if (!s || !shItem(c, id) || !shOwn(c, id)) return false;
    SH_PRE = STG_KEEP = null;
    var oldEq = s.eq, oldRev = s.rev;
    s.eq = Object.assign({}, oldEq);
    s.eq[c] = id;
    if (c === 'ovset') ysSolo(s.eq, id);
    s.rev = Math.max(Date.now(), (+s.rev || 0) + 1);
    if (fcSave(true) === false) { s.eq = oldEq; s.rev = oldRev; return false; }
    shApply();
    if (SH_OPEN) shDraw();
    return true;
  }
  // alloff-v1: one click takes off the worn 중계 세트 and every single piece (득점 카드 케이스 … 타 구장) → 먹빛 기본
  function shWornAny() { var s = shop(); return !!(s && s.eq && ['ovset'].concat(YS_PARTS).some(function (c) { return s.eq[c] && s.eq[c] !== 'base'; })); }
  function shAllOff() {
    if (SH_OPEN && Y.shop.shop2 && !IS_OV) return Y.shop.shop2.off('sets');
    if (IS_OV || !fcEnsure()) return false;
    var s = shop(); if (!s) return false;
    SH_PRE = STG_KEEP = null;
    var oldEq = s.eq, oldRev = s.rev;
    s.eq = Object.assign({}, oldEq);
    ['ovset'].concat(YS_PARTS).forEach(function (c) { if (s.eq[c] && s.eq[c] !== 'base') s.eq[c] = 'base'; });
    if (!s.eq.ovset) s.eq.ovset = 'base';
    s.rev = Math.max(Date.now(), (+s.rev || 0) + 1);
    if (fcSave(true) === false) { s.eq = oldEq; s.rev = oldRev; return false; }
    shApply(); if (SH_OPEN) shDraw();
    return true;
  }
  function shEq(c) { var s = shop(), g = shCat(c); return s && s.eq[c] || (g && g.multi ? '' : 'base'); }
  // 🎟 limited items: bought only on the day (or after) the condition is met
  var REQ = { dec: '12월에만 (게임 날짜나 실제 날짜)', boxing: '12월 20일 ~ 1월 3일에만', trophy: '우승 트로피를 든 뒤', final: '결승전 날에만', euro: '유럽 대회 경기 날에만', m50: '정산 50경기를 채우면', bigday: '한 경기 수입 1,000 Y코인 이상을 찍은 뒤', s3: '3시즌 동안 함께하면' };
  function shReqOk(r) {
    if (/^pt127:/.test(r)) {
      var row127 = shItem('ptdeco', r.slice(6));
      return !!(row127 && row127[4] === r && typeof row127.allow127 === 'function' && row127.allow127());
    }
    if (!r) return true; var s = shop() || {}, d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, lg = s.log || [];
    if (/^trk:/.test(r)) { try { return !!(Y.track && Y.track.sellable(r)); } catch (e) { return false; } } // ideasTrack
    if (/^sea:/.test(r)) return +r.slice(4) === seaYY();   // sea-ed-v1: that season only
    if (/^(dex|engr):/.test(r)) return shExt('reqOk', r) === true;   // v522x: 도감 칭호 · 각인 (unlocked by mod-shopx.js)
    if (r === 'final') return !!(m && m.live && /결승/.test(String(m.stage || '')) && !/준결승/.test(String(m.stage || '')));
    if (r === 'euro') return !!(m && m.live && /챔피언스|유로파|컨퍼런스|Champions|Europa|Conference/i.test(String(m.comp || '')));
    if (r === 'm50') return lg.length >= 50 || Object.keys(s.sea || {}).length > 1 && lg.length >= 40;
    if (r === 'bigday') return lg.some(function (x) { return !x.pot && (x.total || 0) >= 1000000; });
    if (r === 's3') return Object.keys(s.sea || {}).length >= 3;
    var gd = String((d && d.gameDate) || ''), gm = +gd.slice(5, 7), gdd = +gd.slice(8, 10), rn = new Date(), rm = rn.getMonth() + 1, rd = rn.getDate();
    var inWin = function (m, dd, m1, d1, m2, d2) { var v = m * 100 + dd, a = m1 * 100 + d1, b = m2 * 100 + d2; return a <= b ? v >= a && v <= b : v >= a || v <= b; };
    if (r === 'dec') return gm === 12 || rm === 12;   // game date or real date in December
    if (r === 'boxing') return inWin(gm, gdd, 12, 20, 1, 3) || inWin(rm, rd, 12, 20, 1, 3);
    if (r === 'trophy') return (s.cards || []).some(function (c) { return c.kind === 'fin'; }) || ((d && d.careerSeasons) || []).some(function (x) { return x && (x.trophies && x.trophies.length || x.trophy || x.won); });
    return false;
  }
  function shReqTxt(r) {
    if (/^pt127:/.test(r)) return '픽셀 타운의 마을 상점에서만';
    if (/^sea:/.test(r)) return seaLab(r.slice(4)) + ' 시즌에만'; if (/^(dex|engr):/.test(r)) return shExt('reqTxt', r) || '조건을 채운 뒤'; /* v522x */ if (/^trk:/.test(r)) { try { return Y.track.reqTxt(r); } catch (e) { return '시즌 트랙 보상 · 그 시즌이 끝난 뒤'; } } /* ideasTrack */ return r === 'bigday' ? '한 경기 수입 ' + won(600000) + ' 이상을 찍은 뒤' : REQ[r] || ''; }
  function shTitle() { var t = shEq('title'); if (!t || t === 'base') return null; var it = shItem('title', t); return it ? { icon: it[3], name: it[1] } : null; }
  function shEmotes() { var s = shop(); if (!s) return []; var out = []; shCat('emote').items.forEach(function (it) { if (s.own['emote.' + it[0]] && !(s.shop2Off || {})['emote.' + it[0]]) out = out.concat(it[3]); }); return out; }
  // v522 audit (jacob "별 차이가 없어"): a pack's chips look like its tier, so a 전설 pack is not the same orange pill as a 일반 one
  var EMO_T = null; function emoTier(e) { if (!EMO_T) { EMO_T = {}; var g = shCat('emote'); (g ? g.items : []).forEach(function (it) { var t = tierFor(it[6] || it[2])[1]; [].concat(it[3] || []).forEach(function (x) { EMO_T[x] = t; }); }); } return EMO_T[e] || 'c'; }
  function shEmoHtml(e) { var p = String(e).split(' '); return '<i class="fc-emo emo-' + emoTier(e) + '"><u>' + p[0] + '</u>' + esc((C && C.ctx ? C.ctx.cs : '') + ' ' + (p.slice(1).join(' '))) + '</i>'; }
  // emo-fit-v1 (jacob 12-28 card '여섯 가지 전부'): a bought emote only on a cheer it goes with (our goal, a chance, a win), never on a bare '1111', a question or a sigh,
  //   small and without the pill or the club's name, and only where the row has room for it
  var EMO_OK = { goal: /골|득점|해트|가즈아|함성|반짝|폭풍|번개|불꽃|폭죽|GOAT|전설|팝콘|머플러|응원|우리 동네/i, bigU: /가즈아|함성|압박|역습|번개|폭풍|응원|들린다|끝까지/, ftW: /승|축배|왕조|GOAT|전설|메달|트로피|우승|머플러|응원|우리 동네/i }, EMO_NO = /탈출|침대|버스|교체|수읽기|클린|해트|연승/, EMO_P = { goal: 0.3, bigU: 0.14, ftW: 0.28 };
  function emoFor(sit, tx, who, html) {
    var re = EMO_OK[sit]; if (!re || !C || !(tx.match(/[가-힣]/g) || []).length || tx.replace(/[^가-힣]/g, '').length < 4 || /[?…ㅠㅜ]|아깝|아까|아쉽|하필|\p{Extended_Pictographic}/u.test(tx + who.nick) || /\p{Extended_Pictographic}\s*$/u.test(html || '') || !chance(EMO_P[sit])) return [];
    var all = shEmotes(); if (!all.length) return []; var room = 33 - tx.length - String(who.nick || '').length * 0.85, wide = function (e) { return String(e).length * 0.75 + 1 <= room; }, hat = sit === 'goal' && C.snap && C.snap.scorerOK && (C.snap.men || []).some(function (p) { return p && last(p.name) === C.snap.g && +p.goals >= 3; });
    var ok = all.filter(function (e) { return wide(e) && (/해트/.test(e) ? hat : re.test(e)); }); return ok.length ? ok : sit === 'bigU' ? [] : all.filter(function (e) { return wide(e) && !EMO_NO.test(e); });
  }
  function shEmoSay(e) { var p = String(e).split(' '); return ' <i class="fc-emo fc-ems emo-' + emoTier(e) + '"><u>' + p[0] + '</u>' + esc(p.slice(1).join(' ')) + '</i>'; }
  // the skins are classes on <body>; the rules only match inside the 경기 중 screen
  var VOICE_LAST = null;
  // the app may rewrite body.className when it renders; put our skin classes back if they go missing
  var SK_CLS = [], SK_OBS = null;
  function skWatch() { if (SK_OBS || typeof MutationObserver !== 'function' || !document.body) return; SK_OBS = new MutationObserver(function () { var b = document.body, miss = SK_CLS.filter(function (k) { return !b.classList.contains(k); }); if (miss.length) miss.forEach(function (k) { b.classList.add(k); }); }); SK_OBS.observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
  // 지난 경기 정산 · shown after the match and from the shop.
  function lastSet() { var s = shop(); var L = s && s.last; if (!L) return null; if (L.extra == null && Date.now() - L.at > 60000) { L.extra = Math.max(0, Math.round((s.earned - L.e0 - L.base - L.rb - L.gk) / 1000) * 1000); fcSave(true); } return L; }
  function settleHtml(L) { var s = shop(), ex = L.extra != null ? L.extra : Math.max(0, s.earned - L.e0 - L.base - L.rb - L.gk), tot = L.base + L.rb + L.gk + ex, R = { w: ['🏆', '승리'], d: ['🤝', '무승부'], l: ['😞', '패배'] }[L.res];
    var row = function (a, b, c) { return '<div class="yst-r"><span>' + a + '</span><b>' + (b ? '+' + won(b) : '<small>' + (c || '없음') + '</small>') + '</b></div>'; };
    return '<div class="yst-c"><div class="yst-lines"><div class="yst-h"><small>지난 경기 정산</small><b>' + R[0] + ' ' + stLine(L) + '</b></div>'
      + row('💰 경기 수입 (후원 포함)', L.base) + row(L.res === 'l' ? '결과 보너스' : R[0] + ' ' + R[1] + ' 보너스', L.rb, '졌으니 없어요') + (L.gk ? row('🗡️ 자이언트 킬링 · 👑 빅6', L.gk) : '') + row('🏅 업적 · 감독 · 예측 · 비서', ex, '이번엔 없어요') + (function () { try { var day = String(L.id || '').split('|')[0].slice(0, 10), b = (s.betLog || []).filter(function (x) { return x.day === day && x.opp === L.opp; })[0]; return b && b.pick !== b.res ? '<div class="yst-r"><span>🎯 예측 실패 <small>(걸 때 지갑에서 빠졌어요)</small></span><b style="color:#f87171">−' + won(b.amt) + '</b></div>' : ''; } catch (e) { return ''; } })() /* ycl-v1 */
      + setColl(L) + shExt('piggy', L, tot)   // v522x 🐷 골 저금통
      + '</div><div class="yst-t"><span>이번 경기 합계</span><b>+' + won(tot) + '</b></div><div class="yst-w">지갑 ' + won(shWallet()) + (L.chn ? ' · 🔔 구독자 ' + L.chn.toLocaleString('ko-KR') + (L.chd ? ' <b class="' + (L.chd > 0 ? 'up' : 'dn') + '">(' + (L.chd > 0 ? '+' : '') + L.chd.toLocaleString('ko-KR') + ')</b>' : '') : '') + '</div>'
      + '<div class="yst-b"><button type="button" class="primary" data-ystshop="1"><i class="ycn"></i> Y코인 상점 열기</button><button type="button" class="ghost" data-ystx="1">닫기</button></div></div>'; }
  function setColl(L) {
    try {
      var s = shop(), A = s.ach || {}, day = String(L.id || '').split('|')[0].slice(0, 10), t0 = L.at - 4 * 3600000, t1 = L.at + 20 * 60000, inW = function (t) { return t > 0 && t >= t0 && t <= t1; }, ach = [];
      ACH.forEach(function (a) { for (var t = 1; t <= 5; t++) if (inW((A.got || {})[a[0] + '.' + t])) ach.push(a[1] + ' ' + a[2] + ' ' + ACH_T[t][1]); });
      ACH_H.concat(ACH_X).forEach(function (h) { if (inW((A.hid || {})[h[0]])) ach.push(h[1] + ' ' + h[2]); });
      var fc = (s.cards || []).filter(function (c) { return c.day === day; }).map(function (c) { return c.icon + ' ' + c.title; });
      var pc = []; try { var ci = Y.collect && Y.collect(day); pc = ((ci && ci.cards) || []).map(function (c) { return c.icon + ' ' + c.who + ' · ' + c.name; }); } catch (e) { }
      var cards = fc.concat(pc); if (!ach.length && !cards.length) return '';
      var chips = function (L2) { return L2.slice(0, 4).map(function (x) { return '<i>' + esc(x) + '</i>'; }).join('') + (L2.length > 4 ? '<i>+' + (L2.length - 4) + '</i>' : ''); };
      return '<div class="yst-col">' + (ach.length ? '<div><span>🏅 새 업적 <b>' + ach.length + '</b></span>' + chips(ach) + '</div>' : '') + (cards.length ? '<div><span>🎴 새 카드 <b>' + cards.length + '</b></span>' + chips(cards) + '</div>' : '')
        + '<button type="button" class="yst-go" data-ystx="1" data-hub="' + (cards.length ? 'cards' : 'yach') + '">🎁 컬렉션에서 보기 ›</button></div>';
    } catch (e) { return ''; }
  }
  // Separate seen state survives fan club sync. Scores always show the home side first.
  function stLine(L) { var q = String(L.sc || '').split('-'); return stHome(L) === false && q.length === 2 ? esc(L.opp || '') + ' ' + esc(q[1] + '-' + q[0]) + ' ' + esc(L.cs || '') : esc(L.cs || '') + ' ' + esc(L.sc || '') + ' ' + esc(L.opp || ''); }
  // st-club-v2 (PC 12-05: Birmingham's 블랙번 정산 came up only after a new Brighton career was loaded, read '버밍엄 1-0 블랙번' for an away
  // game): a 정산 belongs to the club in its match id (date|home|away) when it kept no club name; another club's save never shows it,
  // and the line takes home/away from that id.
  function stOther(L, d) { if (!L || !d || !d.club) return false; if (L.club) return L.club !== d.club; var q = String(L.id || '').split('|'); return q.length >= 3 && q[1] !== d.club && q[2] !== d.club; }
  // st-home-v2 (버밍엄 링컨 원정: '버밍엄 1-0 링컨'): when the save's club name and FM's match name differ ('버밍엄' / '버밍엄 시티'),
  // the side is found by a loose name match, then by the opponent's name
  function stSide(q, cl, op) { var n = function (x) { x = String(x || ''); try { if (Y.cleanName) x = Y.cleanName(x); } catch (e) { } return x.replace(/\s+/g, '').toLowerCase(); }, a = n(q[1]), b = n(q[2]), c = n(cl), o = n(op);
    if (c) { if (a === c) return true; if (b === c) return false; } if (c && c.length >= 2) { var ia = a && (a.indexOf(c) >= 0 || c.indexOf(a) >= 0), ib = b && (b.indexOf(c) >= 0 || c.indexOf(b) >= 0); if (ia && !ib) return true; if (ib && !ia) return false; }
    if (o && o.length >= 2) { var oa = a && (a.indexOf(o) >= 0 || o.indexOf(a) >= 0), ob = b && (b.indexOf(o) >= 0 || o.indexOf(b) >= 0); if (ob && !oa) return true; if (oa && !ob) return false; } return null; }
  function stHome(L) { if (typeof L.home === 'boolean') return L.home; try { var q = String(L.id || '').split('|'), cl = L.club || (Y.state.data || {}).club || ''; return q.length >= 3 ? stSide(q, cl, L.opp) : null; } catch (e) { return null; } }
  var SEEN_K = 'yagobi.settleseen'; function stKey(L) { return L ? String(L.id || '') + '@' + (L.at || 0) : ''; }
  // st-once-v1 (PC 6단계 24: after an FM restart + save load the 정산 card of the Hull 3-0, settled and seen before, came again): a match
  // whose card was seen once is never shown again, whatever its settle time says (ids of the last 30 kept); paying stays guarded as before
  function stIds(o) { return o && Array.isArray(o.ids) ? o.ids : []; }
  function stSeen(L) { try { var o = Y.loadJson(SEEN_K, null); return !!(o && (o.k === stKey(L) || (L && L.id && stIds(o).indexOf(String(L.id)) >= 0))); } catch (e) { return false; } }
  function stMark(L, closed) { try { var o = Y.loadJson(SEEN_K, null) || {}, ids = stIds(o); if (o.k !== stKey(L)) o = { k: stKey(L) }; o.shown = 1; if (closed) o.closed = 1; if (L && L.id && ids.indexOf(String(L.id)) < 0) ids.push(String(L.id)); o.ids = ids.slice(-30); Y.saveJson(SEEN_K, o); } catch (e) { } }
  function stClosed(L) { try { var o = Y.loadJson(SEEN_K, null); return !!(o && ((o.k === stKey(L) && o.closed) || (o.k !== stKey(L) && L && L.id && stIds(o).indexOf(String(L.id)) >= 0))); } catch (e) { return false; } }
  var ST_WAIT = 0, HOLD0 = 0, HOLD_ID = '';
  Y.pmSettleWaiting = function () { try { if (QUIET || repOn()) return false; /* tf-old-v1: no 정산 card is coming, so nothing waits for it (it held the transfer posters shut for 6 hours after every match) */ /* replay-v2 */ var L = lastSet(); return !!(L && !stOther(L, Y.state && Y.state.data) && (!stSeen(L) || (ST_WAIT && !stClosed(L))) && Date.now() - L.at < 6 * 3600000 && !document.getElementById('ysk-settle')); } catch (e) { return false; } };
  Y.pmSettleHold = function () { try {   // true while this match's settlement is on its way or waiting to be shown
    if (QUIET || !cfg().on) return false;   /* yc-quiet-v1: no 정산 card is coming, so the result card must not wait for it */ if (document.getElementById('ysk-settle') || Y.pmSettleWaiting()) return true;
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m || !(m.done || (m.live && (Y.mcMinute ? Y.mcMinute(m) || 0 : 0) >= 90))) { HOLD0 = 0; return false; }
    var id = [m.date, m.home, m.away].join('|'); fcFresh(); var L = lastSet(); if (L && L.id === id) return false;
    if (HOLD_ID !== id) { HOLD_ID = id; HOLD0 = Date.now(); } return Date.now() - HOLD0 < 40000; } catch (e) { return false; } };
  Y.pmSettleDrop = function (gd, late) { try {   // rb-q-v1: the 정산 of a match after FM's date (dropped by loading an older save) is not shown
    var sh = shop(), L = sh && sh.last; if (!L || !L.id || !(late ? late(String(L.id).slice(0, 10)) : String(L.id).slice(0, 10) > gd)) return; ST_WAIT = 0; L.pend = 0; L.wait = 0; if (!stClosed(L)) stMark(L, 1); var el = document.getElementById('ysk-settle'); if (el) el.remove(); } catch (e) { } };
  Y.pmSettleGo = function () { try { if (Y.pmSettleWaiting()) setShow(true); } catch (e) { } };
  function settleBar(el) { el = el || document.getElementById('ysk-settle'); if (!el) return; var q = Y.pmWaiting ? Y.pmWaiting() : 0, b = el.querySelector('.pm-bar'); if (!q && !b) return;   // pm-count-v1: live count
    if (!b) { var c0 = el.querySelector('.yst-c') || el.firstElementChild || el; b = document.createElement('div'); b.className = 'pm-bar'; c0.insertBefore(b, c0.firstChild);
      b.onclick = function (e) { var a = e.target.closest('.pm-all'), n = e.target.closest('.pm-next'); if (!a && !n) return; e.stopPropagation(); if (a && Y.pmClear) Y.pmClear(); Y.pmBase = a ? 0 : (Y.pmN ? Y.pmN() : 0) + 1; setShow(false); }; }
    var n0 = (Y.pmN ? Y.pmN() : 0) + 1, h = '<span>경기 뒤 소식 <b>' + n0 + '</b> / ' + (q + n0) + '</span>'   /* pm-sum-v1: after the card pack */ + (q ? '<button type="button" class="pm-next">다음 ›</button><button type="button" class="pm-all">모두 닫기</button>' : '<button type="button" class="pm-next">닫기</button>');
    if (b.__h !== h) { b.innerHTML = h; b.__h = h; } }
  // 한눈 요약 embeds this card in the summary.
  function setPush(L) { var s = shop(), ex = L.extra != null ? L.extra : Math.max(0, s.earned - L.e0 - L.base - L.rb - L.gk), tot = L.base + L.rb + L.gk + ex, R = { w: '🏆 승리', d: '🤝 무승부', l: '😞 패배' }[L.res] || '';
    var ch = []; if (L.base) ch.push('💰 수입 <b>+' + won(L.base) + '</b>'); if (L.rb) ch.push(R.split(' ')[0] + ' 보너스 <b>+' + won(L.rb) + '</b>'); if (L.gk) ch.push('🗡️ <b>+' + won(L.gk) + '</b>'); if (ex) ch.push('🏅 업적·예측 <b>+' + won(ex) + '</b>');
    var sk = stKey(L); if (setPush.k === sk) return; setPush.k = sk;   // settle-one-v1: the same 정산 never queued twice (FM's talk screen after FT)
    stMark(L, false); L.seen = 1; fcSave(true);
    Y.pmPush({ kind: 'settle', opp: String(L.opp || ''), tot: won(tot), chips: ch, line: R + ' ' + stLine(L) + ' · 지갑 ' + won(shWallet()), html: settleHtml(L), done: function () { stMark(L, true); } }); }
  function setShow(on) { var el = document.getElementById('ysk-settle'), L = lastSet(); if (on && L && repOn() && FC && FC.rep && L.id === FC.rep.id) on = false;   /* replay-v2: not the first play's card again */
    if (!on || !L) { if (el) { el.remove(); if (L) stMark(L, true); if (Y.pmWaiting && Y.pmWaiting() && !Y.pmBase) Y.pmBase = (Y.pmN ? Y.pmN() : 0) + 1; } return; } stMark(L, false); /* pm-flow-v2 */ if (!el) { el = document.createElement('div'); el.id = 'ysk-settle'; document.body.appendChild(el); } el.innerHTML = settleHtml(L);
    settleBar(el); L.seen = 1; fcSave(true); }
  // Read settlements from the other window.
  var FRESH_AT = 0; function fcFresh() { var now = Date.now(); if (now - FRESH_AT < 3000 || !FC || !FC_KEY) return; FRESH_AT = now;
    try { var sh = shopShared(), o = Y.loadJson(sh ? SHOP_ALL : FC_KEY, null), sl = o && (sh ? o : o.shop) && (sh ? o : o.shop).last, cl = FC.shop && FC.shop.last;
      if (sl && sl.at && (!cl || sl.at > (cl.at || 0))) fcLoad(Y.state && Y.state.data); } catch (e) { } }
  // Show after full time or on reopening the app. Defer during team talks.
  if (!IS_OV) setInterval(function () { try {
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, ft = !!(m && (m.done || (C && C.over && C.settled))), el = document.getElementById('ysk-settle');
    if (m && m.live && !ft) return; fcSync(d); if (QUIET) potPay(); if (Date.now() - RS_AT > 30000) { RS_AT = Date.now(); resSync(d); }   /* fc-runs-v1 */ fcFresh(); try { if (C && C.over && !C.settled && !C.lost && C.snap && C.snap.min >= 85) { if (!C.netAt) C.netAt = Date.now(); else if (!C.netDone && Date.now() - C.netAt > 30000) { C.netDone = 1; FRESH_AT = 0; fcFresh(); if (C && !C.settled) { fcLog('settle: safety net ' + C.id + ' (lead ' + (LEAD ? 'here' : 'other') + ')'); if (C.pso && C.snap && !C.snap.pso) C.snap.pso = C.pso; econSettle(C.snap); fcSave(true); } } } } catch (e) { Y.diag('fanchat', e); }   /* settle-net-v1 (PC 12-06 스토크전: full time came and went with no 정산 in this window): 30 s after the end, a match this window saw finish and nobody settled is settled here; the other window's settle is read in first and econSettle skips a paid match */ try { settleBar(); } catch (e) { } var L = lastSet(); if (!L) return; if (stOther(L, d)) { if (el) el.remove(); return; }   // wallet-v3: never another club (st-club-v2: also when the 정산 kept no club name)'s result
    var talk = !!(m && m.live && m.overview === 'False' && m.highlight === 'False' && m.playing === 'False');
    if (talk) { if (el) { el.remove(); ST_WAIT = 1; } return; }
    if (QUIET) return;   // yc-quiet-v1: no 정산 pop-up (🧾 in the shop still opens the last one)
    if ((!stSeen(L) || (ST_WAIT && !stClosed(L))) && Date.now() - L.at < 6 * 3600000 && !el && !SH_OPEN && !document.hidden && !document.querySelector('.celebrate,.tw-ov:not(.mon-ov)')) { if (Y.pmHome && !Y.pmHome()) { L.pend = 1; return; } ST_WAIT = 0; L.wait = 0; L.pend = 0; if (Y.pmStyle && Y.pmPush && Y.pmStyle() === 'sum') setPush(L); else setShow(true); }   // pm-flow-v1: only over the first page; a pill waits elsewhere   // never on top of another pop-up (legends QA 12-03)
  } catch (e) { } }, 1500);
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-yclog]'); if (!b) return; e.preventDefault(); Y.loadMod('ycoinlog', function () { try { Y.mods.ycoinlog.open(); } catch (er) { } }); });   // ycl-v1
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-ystshop],[data-ystx],[data-ystopen]') : null; if (!t) return; if (t.hasAttribute('data-ystopen')) { setShow(true); return; } setShow(false); if (t.hasAttribute('data-ystshop')) { SH_UI.cat = 'all'; shOpen(true); } });
  // comp-day-v1: while a match-day look is on (mod-compday.js) the shop's choice goes to the values that wait, not to what the overlays read.
  // A choice changed on such a day is the user's word: the day look ends.
  var DAY_UNDO = 0;
  function ovDay() { try { return localStorage.getItem('yagobi.comp.now') ? JSON.parse(localStorage.getItem('yagobi.comp.base') || '{}') || {} : null; } catch (e) { return null; } }
  function ovGet(k) { var b = ovDay(); return b ? b[k] == null ? null : b[k] : localStorage.getItem(k); }
  function ovPut(k, v) { var b = ovDay(); if (b) { b[k] = v; localStorage.setItem('yagobi.comp.base', JSON.stringify(b)); DAY_UNDO = 1; } else if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); }
  // the 대회 큰 세트 (comp.all), single competitions (comp.epl …) and 라이벌전, 겨울 경기 as mod-compday.js reads it, per book
  function compOwn() { try { var d = Y.state && Y.state.data, s = shop(); if (IS_OV || !d || !s || d.archive) return; var was = localStorage.getItem('yagobi.comp.own'), W = s.own || {}, has = !!W['comp.all'], one = Object.keys(W).map(function (k) { var m = /^comp\.(?!all$)([a-z]+)$|^ovset\.(duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick|isle|nova)$/.exec(k), i = m && (m[1] || m[2]); return W[k] && i ? i === 'isle' ? 'epl' : i === 'nova' ? 'ucl' : i : ''; }).filter(Boolean).sort().join(' '); if (!was && !has && !one) return;
    var o = JSON.parse(was || '{}') || {}, k = shopShared() ? '*' : String(d.career || ''); o.sh = shopShared() ? 1 : 0; o.k = o.k || {}; if (has) o.k[k] = 1; else delete o.k[k]; if (one) (o.o = o.o || {})[k] = one; else if (o.o) delete o.o[k]; var t = JSON.stringify(o); if (t !== was) localStorage.setItem('yagobi.comp.own', t); } catch (e) { } }
  // goal-turn-v1 (jacob 12-26 15:05 KST "전부 이대로 만들기"): the owned goal scenes the user picked (shop().turn) take turns, one step after each goal of ours.
  // The step waits until the scene of this goal is over. Wearing a scene that is not in the list, or none, stops it. Free.
  var TURN = { key: '', n: 0, at: 0 }, TURN_WAIT = 15000;
  function turnList(s) { return (s && Array.isArray(s.turn) ? s.turn : []).filter(function (id) { return shItem('ovgoal', id) && shOwn('ovgoal', id); }); }
  function turnOn(s) { s = s || shop(); var L = turnList(s); return L.length > 1 && L.indexOf(s.eq && s.eq.ovgoal) >= 0; }
  function turnTick(d) {
    var m = d && d.liveMatch && d.liveMatch.match; if (IS_OV || !m || !FC || d.archive) return;
    var key = [m.date, m.home, m.away].join('|'), us = m.mineHome != null ? !!m.mineHome : m.home === d.club, n = +(us ? m.hs : m.as) || 0;
    if (TURN.key !== key) { TURN = { key: key, n: n, at: 0 }; return; }
    if (n > TURN.n && m.live && !m.done) TURN.at = Date.now() + TURN_WAIT;
    TURN.n = n; if (!TURN.at || Date.now() < TURN.at) return; TURN.at = 0;
    var s = shop(); if (!turnOn(s)) return;
    var L = turnList(s); s.eq.ovgoal = L[(L.indexOf(s.eq.ovgoal) + 1) % L.length]; fcSave(true); shApply();
    try { if (Y.mods.infmset && Y.mods.infmset.wornChanged) Y.mods.infmset.wornChanged(); } catch (e) { }
  }
  function shApply() {
    var b = document.body; if (!b || !FC) return; compOwn();
    var ovChanged = false, worn = shop(), eq = worn && worn.eq || {};
    // A refunded bundle can leave references to its pieces in older presets. Never mirror them.
    if (!IS_OV) Object.keys(eq).forEach(function (c) {
      if (ysItem(c, eq[c]) && !shOwn(c, eq[c])) eq[c] = 'base';
    });
    var keep = (b.className || '').split(/\s+/).filter(function (k) { return k && (k.indexOf('ysk-') !== 0 || k.indexOf('ysk-ovset-') === 0 || IS_OV && /^ysk-(ovchat|ovnick|ovtop|ovgoal|ovpred|ovbadge|cap|ovfjc|ovft|ovrank|ovsub|ovcard|ovko|ovwh|ovng|ovhts|ovpp|ovother|lv[23])-/.test(k)); });   // ov-parts-v1: on an overlay page its own sync owns the part classes too   // ovset: the overlay's own sync owns that class (no base flash)
    ['chat', 'goal', 'sb', 'pitch', 'rt', 'flow', 'alert', 'bg', 'mascot', 'nick', 'boost', 'dth', 'ltb', 'engr', 'album', 'ccase', 'paper', 'troom'].concat(SH10, WIDGET_CATS).forEach(function (c) { var v = shEq(c); if (v && v !== 'base') { keep.push('ysk-' + c + '-' + v); if (SH_NEW[c]) shNewCss(); } });
    seaSync(); var ovp = [], LVX = (shop() || {}).x3 && shop().x3.lv || {}; OVP_CATS.concat(OVP_X).forEach(function (c) { if (IS_OV && OVP_CATS.indexOf(c) >= 0) return; var v = shEq(c); if (v && v !== 'base') { var ov = OVP_CATS.indexOf(c) >= 0; keep.push('ysk-' + c + '-' + v); if (ov) ovp.push(c + '-' + v);
      if (seaId(v)) { keep.push('ysk-' + c + '-sea'); if (ov) ovp.push(c + '-sea'); }   // sea-ed-v1
      var lv = !SH_PRE && LV_CATS.indexOf(c) >= 0 && shOwn(c, v) ? +((worn.shop2Trim || {})[c + '.' + v] || LVX[c + '.' + v]) || 0 : 0; if (lv >= 2) { keep.push('ysk-lv' + lv + '-' + c); if (ov) ovp.push('lv' + lv + '-' + c); } } });   // ovlv-v1 부품 다듬기
    var capLook = shEq('cap');
    if (capLook && capLook !== 'base' && shItem('cap', capLook)) ovp.push('cap-' + capLook);   // legacy caption also overrides its set
    if (!IS_OV) {
      if (keep.indexOf('ysk-paper-margin') >= 0) shPaperDate(Y.state && Y.state.data);
      else if (shPaperDay !== null) { shPaperDay = null; b.style.removeProperty('--ys-paper-day'); }
      if ((capLook === 'rule' || keep.some(function (k) { return /^ysk-(album-(index|cloth|passport)|paper-(margin|ink|green)|flg-stitch|ovchat-sidelight|ovfjc-margin|cback-(dan|knit|star)|cpack-(chest|milk)|ccase-(acryl|lamp)|troom-(books|bank)|nplate-(china|neon)|htb-note|nxc-board)$/.test(k); })) && !document.getElementById('ysWearCss')) {
        var sw = document.createElement('link'); sw.id = 'ysWearCss'; sw.rel = 'stylesheet';
        sw.href = '/v6-shop2-wear.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(sw);
      }
    }
    if (keep.some(function (k) { return SH4[k.slice(4)]; })) sh4Css();
    if (keep.some(function (k) { return SH9[k.slice(4)]; })) sh9Css();   // shop9-v1
    ['nmatch', 'poster', 'emblem'].forEach(function (l) { if (['sbst', 'flow', 'mxp', 'ntag'].every(function (c) { return shEq(c) === l; })) keep.push('ysk-ln-' + l); });   // shop9-v1: a whole line worn = one extra goal moment   // shop-new-20: lazy v6-shop4.css, only while a round-4 look is worn
    if (ovp.some(function (word) { var p = word.split('-'); return !ysItem(p[0], p[1]); }) || OVP_X.some(function (c) { var v = shEq(c); return v && v !== 'base'; })) { ovpCss(); try { if (YG.ovClubVars) YG.ovClubVars(1); } catch (e) { } }
    if (keep.some(function (k) { return /^ysk-q15-(?!base$)/.test(k); }) && !document.getElementById('q15Css')) { try { var lq = document.createElement('link'); lq.id = 'q15Css'; lq.rel = 'stylesheet'; lq.href = '/v6-q15.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(lq); } catch (e) { } }   // q15-v2: lazy, only while a 15분 패널 look is worn
    if (!IS_OV) {
      try {
        ovp = ovp.filter(function (w) { var p = w.split('-'); return !ysItem(p[0], p[1]) || shOwn(p[0], p[1]); });   // Fable c22: a refunded set/piece never stays worn
        var ovs = ovp.join(' '), prevOv = ovGet('yagobi.ovparts');
        if (prevOv !== ovs && (ovs || prevOv != null || YS_PARTS.some(function (cat) { return eq[cat] === 'base'; }))) {
          ovPut('yagobi.ovparts', ovs); ovChanged = true;
        }
      } catch (e) { }
      try {   // momentfx-v1: what app.js reads. Only owned scenes, never one that is only tried on.
        var fxw = [['fxwin', 'win'], ['fxcup', 'cup'], ['fxmom', 'mom'], ['fxsave', 'save']].filter(function (x) { var v = eq[x[0]]; return v && v !== 'base' && shItem(x[0], v) && shOwn(x[0], v); }).map(function (x) { return x[1] + '-' + eq[x[0]]; });
        // moment-more-v1: a worn set brings its own win, title and save scene where none is picked, and the single moments are worn side by side
        var fxs = eq.ovset; if (/^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(fxs || '') && shOwn('ovset', fxs)) [['win', 'w'], ['cup', 'c'], ['save', 's']].concat(MOM_SET.test(fxs) ? [['mom', 'm']] : []).forEach(function (x) { if (!fxw.some(function (w) { return w.indexOf(x[0] + '-') === 0; })) fxw.push(x[0] + '-' + fxs + x[1]); });
        shCat('fxone').items.forEach(function (it) { if (it[2] && shOwn('fxone', it[0]) && !((shop() || {}).shop2Off || {})['fxone.' + it[0]]) fxw.push('one-' + it[0]); });
        fxw = fxw.join(' ');
        if ((ovGet('yagobi.moments') || '') !== fxw) ovPut('yagobi.moments', fxw || null);
      } catch (e) { }
      x3Mirror();
    }
    var cr = shEq('crown'); if (cr && cr !== 'base') { keep.push('ysk-crown'); keep.push('ysk-crown-' + cr); }
    var fl = shEq('flag'), fit = fl && fl !== 'base' ? shItem('flag', fl) : null, FS = FLAG_ST;
    if (fit) keep.push('ysk-flag-' + (FS[fl] || 'cloth'));
    try { var cs0 = (C && C.ctx && C.ctx.cs) || (Y.myTeamName && Y.state && Y.state.data ? Y.myTeamName(Y.state.data) : '') || '우리 팀'; document.documentElement.style.setProperty('--ysk-flag', fit ? JSON.stringify(String(fit[3]).replace(/\{c\}/g, cs0)) : '""'); } catch (e) { }
    keep = keep.filter(function (k, i) { return keep.indexOf(k) === i; });   // ov-parts-v1: an overlay page keeps its synced part classes and the loop adds them again
    var nc = keep.join(' '); if (b.className !== nc) { b.className = nc; try { window.dispatchEvent(new CustomEvent('yagobi:skins')); } catch (e) { } } shCrown(); shMascot();
    SK_CLS = keep.filter(function (k) { return k.indexOf('ysk-') === 0 && k.indexOf('ysk-ovset-') !== 0 && !(IS_OV && /^ysk-(ov|cap-|lv[23]-ov)/.test(k)); }); skWatch();
    // 🗣️ 말투 팩: the 비서 settings unlock what was bought; wearing one sets the 비서's tone once
    if (!IS_OV) { try { var sv = shop() || {}, tones = Object.keys(sv.own || {}).filter(function (k) { return k.indexOf('voice.') === 0; }).map(function (k) { return k.slice(6); }), tj = JSON.stringify(tones); if (localStorage.getItem('yagobi.tones') !== tj) localStorage.setItem('yagobi.tones', tj);
      var ve = (sv.eq && sv.eq.voice) || 'base', prior = VOICE_LAST;
      VOICE_LAST = ve;
      if (prior != null && ve !== prior) {
        var cc = JSON.parse(localStorage.getItem('yagobi.coach') || '{}');
        if (ve !== 'base' || (cc.tone === prior && sv.shop2ToneBefore != null)) {
          if (ve === 'base' && !sv.shop2ToneBefore) delete cc.tone;
          else cc.tone = ve === 'base' ? sv.shop2ToneBefore : ve;
          localStorage.setItem('yagobi.coach', JSON.stringify(cc));
        }
      }
    } catch (e) { } }
    // Explicit free selection is muk. A never-selected shop leaves the legacy fallback available.
    if (!IS_OV) {
      try {
        var ov0 = shEq('ovset');
        if (!ov0 || ov0 === 'base') ov0 = eq.ovset === 'base' ? 'muk' : '';
        if (ysItem('ovset', ov0) && !shOwn('ovset', ov0)) ov0 = 'muk';   // Fable c22: refunded set → back to 먹빛
        if ((ovGet('yagobi.ovset') || '') !== ov0) {
          ovPut('yagobi.ovset', ov0); ovChanged = true;
        }
      } catch (e) { }
      if (DAY_UNDO) { DAY_UNDO = 0; Y.loadMod('compday', function () { Y.mods.compday.undo(); }); }
      try { if (ovChanged && Y.mods.infmset && Y.mods.infmset.wornChanged) Y.mods.infmset.wornChanged(); } catch (e) { }
    }
    // 🖼️ 비서 액자 and ⚽ 골 대사 (read by the 비서 side; committed values only)
    if (!IS_OV) { try { var fr0 = shEq('frame') || 'base'; if (localStorage.getItem('yagobi.coframe') !== fr0) localStorage.setItem('yagobi.coframe', fr0);
      var gp = shOwn('gpack', 'gpack') && !((worn || {}).shop2Off || {})['gpack.gpack'] ? '1' : '0'; if (localStorage.getItem('yagobi.gpack') !== gp) localStorage.setItem('yagobi.gpack', gp);
    } catch (e) { } }
  }
  // 🧸 the sticker sits on the chat card (drawn by CSS from the class; the emoji is set here)
  function shMascot() { var v = shEq('mascot'), it = v && v !== 'base' ? shItem('mascot', v) : null; document.documentElement.style.setProperty('--ysk-masc', it ? '"' + it[3] + '"' : '""'); }
  // 👑 the top live rating among our men (the list is redrawn by the app, so the mark is put back after each redraw)
  var CROWN_OBS = null;
  function shCrown() {
    var on = document.body.classList.contains('ysk-crown');
    var rows = document.querySelectorAll('.mtc-live.full .mtc-c-men .mtc-man'), best = null, bv = -1;
    [].forEach.call(rows, function (r) { var t = r.querySelector('.rt'), v = t ? parseFloat(t.textContent) : NaN; if (!isNaN(v) && v > bv && !r.classList.contains('off')) { bv = v; best = r; } });
    [].forEach.call(rows, function (r) { var want = on && r === best; if (r.classList.contains('ysk-mvp') !== want) r.classList.toggle('ysk-mvp', want); });
    if (on && !CROWN_OBS && window.MutationObserver) { var q = 0; CROWN_OBS = new MutationObserver(function () { if (q) return; q = 1; Promise.resolve().then(function () { q = 0; shCrown(); }); }); CROWN_OBS.observe(document.body, { childList: true, subtree: true, characterData: true }); }
    if (!on && CROWN_OBS) { CROWN_OBS.disconnect(); CROWN_OBS = null; }
  }
  // 🔊 the alert and goal sounds are made on the spot (no sound files)
  var ACX = null;
  function shSound(kind) {
    var s = shop(); if (!s || !s.snd || !kind || kind === 'base') return; if (Y.muted && Y.muted(/^h-/.test(kind) ? 'goal' : 'alert')) return;   // mute-all-v1
    try {
      ACX = ACX || new (window.AudioContext || window.webkitAudioContext)(); if (ACX.state === 'suspended') ACX.resume();
      var t0 = ACX.currentTime + 0.02, out = ACX.createGain(); out.gain.value = 0.13; out.connect(ACX.destination);
      var tone = function (f, at, dur, type, f2, vol) { var o = ACX.createOscillator(), g = ACX.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, at); if (f2) o.frequency.exponentialRampToValueAtTime(f2, at + dur); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol || 1, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + 0.05); };
      var noise = function (at, dur, vol, hp) { var n = ACX.createBufferSource(), buf = ACX.createBuffer(1, Math.floor(ACX.sampleRate * dur), ACX.sampleRate), dt = buf.getChannelData(0); for (var i = 0; i < dt.length; i++) dt[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / dt.length); var g = ACX.createGain(); g.gain.value = vol || 0.6; var f = ACX.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp || 900; f.Q.value = 0.6; n.buffer = buf; n.connect(f); f.connect(g); g.connect(out); n.start(at); };
      if (kind === 'pop') { noise(t0, 0.15, 0.8, 2500); tone(500, t0 + 0.05, 0.25, 'triangle', 1400); tone(1200, t0 + 0.18, 0.2, 'sine', 1800); }
      else if (kind === 'super') { tone(1318, t0, 0.35); tone(1760, t0 + 0.12, 0.45); tone(2637, t0 + 0.24, 0.6); }
      else if (kind === 'retro') { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, t0 + i * 0.075, 0.12, 'square'); }); }
      else if (kind === 'fireworks') { [0, 0.25, 0.45].forEach(function (d0) { tone(300, t0 + d0, 0.22, 'sine', 1500, 0.5); noise(t0 + d0 + 0.22, 0.35, 0.9, 1800); }); }
      else if (kind === 'rocket') { tone(120, t0, 0.9, 'sawtooth', 900, 0.35); noise(t0, 0.9, 0.4, 600); tone(1568, t0 + 0.85, 0.5, 'sine'); }
      else if (kind === 'goldrain') { for (var k = 0; k < 9; k++) tone(1800 + Math.random() * 1600, t0 + k * 0.07, 0.25, 'sine', null, 0.5); tone(784, t0 + 0.7, 0.6, 'triangle'); tone(1175, t0 + 0.7, 0.6, 'triangle'); }
      else if (kind === 'h-tap') {
        // Two hand claps within 0.35 s. Both go through the same muted master as the match.
        noise(t0, 0.09, 0.72, 1350); tone(480, t0, 0.055, 'triangle', 220, 0.19);
        noise(t0 + 0.21, 0.11, 0.64, 1580); tone(420, t0 + 0.21, 0.06, 'triangle', 200, 0.16);
      }
      else if (kind === 'h-train') { [[311, 0], [370, 0], [466, 0]].forEach(function (n) { tone(n[0], t0, 0.45, 'sawtooth', null, 0.32); tone(n[0], t0 + 0.6, 1.3, 'sawtooth', n[0] * 0.97, 0.32); }); for (var tr = 0; tr < 8; tr++) noise(t0 + 0.1 + tr * 0.22, 0.12, 0.35, 900); }
      else if (kind === 'h-samul') { [0, 0.2, 0.4, 0.5, 0.8, 1, 1.2, 1.3].forEach(function (d0, i) { tone(i % 4 === 0 ? 82 : 120, t0 + d0, 0.24, 'sine', 48, 1); noise(t0 + d0, 0.05, 0.45, 300); tone(1180, t0 + d0, 0.16, 'square', 1120, 0.16); noise(t0 + d0, 0.09, 0.3, 5200); }); tone(196, t0 + 1.6, 1.5, 'sine', 185, 0.7); tone(392, t0 + 1.6, 1.1, 'triangle', 380, 0.25); noise(t0 + 1.6, 0.3, 0.4, 4200); }
      else if (kind === 'h-heart') { [0, 0.55, 1.0].forEach(function (d0) { tone(72, t0 + d0, 0.16, 'sine', 45, 1); tone(60, t0 + d0 + 0.17, 0.18, 'sine', 40, 0.8); }); noise(t0 + 1.35, 1.9, 1, 700); noise(t0 + 1.45, 1.7, 0.7, 1500); }
      else if (kind === 'h-ding') { [[1319, 0], [1047, 0.28], [1319, 0.7], [1047, 0.98]].forEach(function (n) { tone(n[0], t0 + n[1], 0.7, 'sine', null, 0.75); tone(n[0] * 2, t0 + n[1], 0.4, 'sine', null, 0.18); }); }
      else if (kind === 'h-horn') { tone(233, t0, 0.9, 'sawtooth', null, 0.5); tone(294, t0, 0.9, 'sawtooth', null, 0.4); }
      else if (kind === 'h-crowd') { noise(t0, 2.2, 1, 700); noise(t0 + 0.1, 2.0, 0.7, 1500); }
      else if (kind === 'h-fanfare') { [[523, 0], [523, 0.12], [523, 0.24], [784, 0.36], [659, 0.6], [784, 0.72], [1047, 0.9]].forEach(function (n) { tone(n[0], t0 + n[1], 0.18, 'square', null, 0.6); }); }
      else if (kind === 'h-bells') { [1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, t0 + i * 0.18, 1.2, 'sine', null, 0.7); tone(f * 2.01, t0 + i * 0.18, 0.6, 'sine', null, 0.2); }); }
      else if (kind === 'h-orch') { [[262, 330, 392], [349, 440, 523], [392, 494, 587], [523, 659, 784]].forEach(function (ch, i) { ch.forEach(function (f) { tone(f, t0 + i * 0.32, i === 3 ? 1.4 : 0.34, 'triangle', null, 0.45); tone(f / 2, t0 + i * 0.32, i === 3 ? 1.4 : 0.34, 'sawtooth', null, 0.12); }); }); }
      else if (kind === 'myst') { tone(60, t0, 1.2, 'sine', 30, 1); noise(t0, 0.3, 1, 4000); for (var z = 0; z < 16; z++) tone(800 + z * 220, t0 + 0.15 + z * 0.045, 0.5, 'sine', null, 0.3); [523, 659, 784, 1047, 1319].forEach(function (f) { tone(f, t0 + 0.9, 2.0, 'triangle', null, 0.3); tone(f * 1.005, t0 + 0.9, 2.0, 'sine', null, 0.2); }); }
      else if (kind === 'h-myst') { noise(t0, 3.2, 1, 700); noise(t0 + 0.2, 3.0, 0.7, 1600); [[392, 494, 587, 784], [440, 554, 659, 880], [523, 659, 784, 1047]].forEach(function (ch, i) { ch.forEach(function (f) { tone(f, t0 + i * 0.7, i === 2 ? 2.2 : 0.75, 'triangle', null, 0.3); tone(f / 2, t0 + i * 0.7, i === 2 ? 2.2 : 0.75, 'sawtooth', null, 0.1); }); }); [0, 0.35, 0.7, 1.05, 1.4].forEach(function (d0) { tone(75, t0 + d0, 0.3, 'sine', 38, 1); }); for (var z2 = 0; z2 < 3; z2++) { tone(300, t0 + 1.6 + z2 * 0.35, 0.22, 'sine', 1500, 0.4); noise(t0 + 1.82 + z2 * 0.35, 0.4, 0.8, 1800); } }
      else if (kind === 'bubble') { tone(880, t0, 0.12, 'sine', 1320, 0.7); tone(1320, t0 + 0.1, 0.18, 'sine', null, 0.5); }
      else if (kind === 'ticket') { tone(1046, t0, 0.15, 'triangle'); tone(1568, t0 + 0.13, 0.3, 'triangle'); }
      else if (kind === 'neon') { [659, 880, 1175, 1760].forEach(function (f, i) { tone(f, t0 + i * 0.06, 0.18, 'sawtooth', null, 0.35); }); }
      else if (kind === 'confetti') { noise(t0, 0.18, 0.9, 3000); [784, 988, 1175, 1568].forEach(function (f, i) { tone(f, t0 + 0.1 + i * 0.05, 0.25, 'triangle', null, 0.5); }); noise(t0 + 0.3, 0.6, 0.4, 5000); }
      else if (kind === 'trophy') { [[523, 0], [659, 0.15], [784, 0.3], [1047, 0.45]].forEach(function (n) { tone(n[0], t0 + n[1], 0.3, 'square', null, 0.4); tone(n[0] / 2, t0 + n[1], 0.3, 'triangle', null, 0.4); }); [1047, 1319, 1568].forEach(function (f) { tone(f, t0 + 0.65, 1.1, 'triangle', null, 0.4); }); noise(t0 + 0.6, 1.4, 0.5, 900); }
      else if (kind === 'meteor') { noise(t0, 1.1, 0.7, 400); tone(2400, t0, 1.0, 'sine', 300, 0.35); for (var q = 0; q < 12; q++) tone(1400 + q * 160, t0 + 0.9 + q * 0.06, 0.4, 'sine', null, 0.35); tone(523, t0 + 1.0, 1.4, 'triangle', null, 0.5); tone(784, t0 + 1.0, 1.4, 'triangle', null, 0.4); }
      else if (kind === 'h-airhorn') { tone(415, t0, 0.35, 'sawtooth', null, 0.6); tone(415, t0 + 0.45, 0.35, 'sawtooth', null, 0.6); tone(415, t0 + 0.9, 0.8, 'sawtooth', null, 0.6); }
      else if (kind === 'h-drum') { [0, 0.22, 0.44, 0.88, 1.1, 1.32].forEach(function (d0, i) { tone(i % 3 === 2 ? 70 : 95, t0 + d0, 0.22, 'sine', 45, 1); noise(t0 + d0, 0.08, 0.5, 200); }); noise(t0 + 1.5, 1.2, 0.8, 800); }
      else if (kind === 'h-choir') { [[392, 494, 587], [440, 523, 659], [494, 587, 740], [587, 740, 880]].forEach(function (ch, i) { ch.forEach(function (f) { tone(f, t0 + i * 0.45, 0.5, 'triangle', null, 0.3); tone(f * 1.003, t0 + i * 0.45, 0.5, 'sine', null, 0.25); }); }); noise(t0, 2.0, 0.55, 700); }
      else if (kind === 'h-anthem') { [[392, 0], [392, 0.2], [523, 0.4], [659, 0.8], [523, 1.0], [784, 1.2], [1047, 1.6]].forEach(function (n) { tone(n[0], t0 + n[1], 0.36, 'square', null, 0.35); tone(n[0] / 2, t0 + n[1], 0.36, 'sawtooth', null, 0.15); }); [[523, 659, 784, 1047]].forEach(function (ch) { ch.forEach(function (f) { tone(f, t0 + 2.0, 1.6, 'triangle', null, 0.35); }); }); noise(t0 + 1.9, 2.4, 0.9, 700); noise(t0 + 2.0, 2.2, 0.6, 1500); [0, 0.3].forEach(function (d0) { tone(80, t0 + 2.0 + d0, 0.3, 'sine', 40, 1); }); }
      return function () { out.disconnect(); };   // Stop this audition without silencing a live match.
    } catch (e) { }
  }
  function shGoal() { var h = shEq('horn'); if (h && h !== 'base') shSound('h-' + h); }
  // ▶ try it for real before buying (jacob: see what it looks like): a test alert, a test goal, a test entrance; nothing is paid or counted
  var VOICE_SAMPLE = { caster: '자, 전반 끝났습니다! 점유율 57%, 경기를 쥐고 있어요. 이대로 밀어붙이면 됩니다.', busan: '감독님, 전반 괜찮았다 아이가. 쫌만 더 밀어보이소.', butler: '감독님, 전반은 무난히 마무리되었습니다. 후반 준비를 도와드리겠습니다.', idol: '감독님 전반 너무 잘했어요! 팬들 반응 대박이에요 ✨', cold: '전반 xG 1.16 대 0.60. 경기 내용은 우리 쪽이 확실히 앞섭니다.', sage: '공은 둥글고 흐름은 돌아온다. 서두르지 마라, 후반은 우리 것이다.' };
  var SH_DEMO = { alert: '▶ 알림 띄워 보기', goal: '▶ 골 장면 보기', entry: '▶ 입장 보기', emote: '▶ 채팅에 써 보기', horn: '▶ 다시 듣기', sbst: '🔊 골 소리 듣기' };
  function shDemo(c, id) {
    var now = Date.now(), it = shItem(c, id);
    if (c === 'horn') return shSound('h-' + id);
    if (c === 'goal') {
      var m = Y.state && Y.state.data && Y.state.data.liveMatch && Y.state.data.liveMatch.match; if (!m || !m.live) return false;
      var G = Y.state.sbxG || (Y.state.sbxG = {}), gk = String(m.home) + '|' + String(m.away) + '|' + String(m.date || ''), o = G[gk] || (G[gk] = { h: +m.hs || 0, a: +m['as'] || 0 });
      o.side = 'h'; o.until = now + 6000; shGoal(); if (Y.rerender) Y.rerender(); setTimeout(function () { if (Y.rerender) Y.rerender(); }, 6200); return true;
    }
    if (!C) return false;
    var w = pickChatter('jjin') || pickChatter('crowd'); if (!w) return false;
    if (c === 'alert') { var don = Math.max(1000, Math.round(30000 * econScale() / 1000) * 1000); C.alq = C.alq || []; C.alq.unshift({ who: w, don: don, html: '미리보기 알림이에요 (진짜로 들어온 코인 아님)', at: now, demo: 1 }); C.alShown = -1; }
    else if (c === 'entry') { var t = entTxt(id, '💜 열혈팬', w.nick); C.msgs.push({ sys: 'ent ent-' + id, html: t, at: now, t: C.snap ? C.snap.min : 0, id: C.mid = (C.mid || 0) + 1 }); }
    else if (c === 'emote' && it) { [].concat(it[3]).slice(0, 2).forEach(function (e, k) { var ww = k ? (pickChatter('crowd') || w) : w; C.msgs.push({ who: ww, html: (k ? 'ㅋㅋㅋ' : '가자') + shEmoHtml(e), at: now, t: C.snap ? C.snap.min : 0, id: C.mid = (C.mid || 0) + 1 }); }); }
    else return false;
    feed(); paint(); return true;
  }
  // 🚪 a 💚💜👑 fan's first line of the match comes with an entrance
  function shEntry(w) {
    var e = shEq('entry'); if (!e || e === 'base' || !w || w.staff || !C) return; var tr = tierOf(w); if (!tr) return;
    C.entered = C.entered || {}; if (C.entered[w.nick]) return; C.entered[w.nick] = 1;
    var t = entTxt(e, tr[0] + (e === 'royal' || e === 'legend' || e === 'myst' ? ' ' + tr[1] : ''), w.nick);
    C.msgs.push({ sys: 'ent ent-' + e, html: t, at: Date.now(), t: C.snap ? C.snap.min : 0, id: C.mid = (C.mid || 0) + 1 });
  }
  function shBuy(c, id) {
    // deco10 · shared shelf and the public town purchase route share this last read-only check.
    if (/^(ptdeco|ptknit|pfin)$/.test(c) && (IS_OV || Y.state?.data?.archive || Y.state?.data?.preview)) return false;
    var ui = Y.shop && Y.shop.shop2;
    if (ui && ui.buy && !/^(ptdeco|ptknit|pfin|use)$/.test(c)) return ui.buy(c, id);
    var limited127 = c === 'ptdeco' && shItem(c, id)?.[4] === 'pt127:' + id;
    if (limited127 || ysItem(c, id)) shMerge();   // also covers callers outside the drawer
    var s = shop(), it = shItem(c, id), pr = shPrice(c, id); if (!s || !it || shOwn(c, id)) return false; if (shSecret(c, id) && !shSecOpen(c)) return false; if (shWallet() < pr) return false; if (it[4] && !shReqOk(it[4])) return false;
    // Sets and seasonal Pixel Town purchases stage these small maps. Keep the previous wallet on a confirmed storage failure.
    var prev = null, key = c + '.' + id;
    if (limited127 || ysItem(c, id)) {
      prev = { spent: s.spent, own: s.own, shop2Links: s.shop2Links, eq: s.eq, paid: s.paid, wish: s.wish, rev: s.rev };
      s.shop2Links = Object.assign({}, s.shop2Links);
      s.own = Object.assign({}, s.own);
      s.eq = Object.assign({}, s.eq);
      s.paid = Object.assign({}, s.paid);
      s.wish = Object.assign({}, s.wish);
    }
    s.spent += pr;
    s.own[key] = 1;
    s.paid = s.paid || {};
    s.paid[key] = [pr, Date.now()];
    if (!shCat(c).multi) s.eq[c] = id;
    if (s.wish) delete s.wish[key];
    if (prev && !limited127) ysFold(s, id);
    s.rev = Math.max(Date.now(), (+s.rev || 0) + 1);
    var stored127;
    try { stored127 = fcSave(true); } catch (e) { if (!limited127) throw e; stored127 = false; }
    if (prev && (stored127 === false || limited127 && stored127 !== true)) {
      Object.assign(s, prev);
      if (Y.onNote) Y.onNote('🪙', '구매를 저장하지 못했어요', '저장 공간을 확인해 주세요.');
      return false;
    }
    return true;
  }
  function shSetPrice(st) { var p = 0; Object.keys(st[2]).forEach(function (c) { if (!shOwn(c, st[2][c])) p += shItem(c, st[2][c])[2]; }); return Math.round(p * 0.8 / 1000) * 1000; }
  // money per match for the "N경기 뒤" estimate: the last ten paydays, or what this match is worth
  function shPerMatch() {   /* coin-pm-v1: a 🏁 season reward line (half a season's jar) is not a match; it made the 🎯 bet cap and the achievement pay scale a whole season's pay */ var s = shop(), L = (s && s.log || []).filter(function (x) { return x && !x.qr && !x.pot; }).slice(0, 10), t = 0; L.forEach(function (x) { t += x.total || 0; }); if (L.length >= 3) return t / L.length; var e = C && C.econ ? C.econ.T : 0; if (!e && Y.state && Y.state.data) { try { e = econCalc(Y.state.data, null).T; } catch (er) { } } return e || 200000; }
  function shWait(price) { var need = price - shWallet(); if (need <= 0) return ''; var n = Math.ceil(need / shPerMatch()); return n <= 1 ? '다음 경기면 살 수 있어요' : n < 50 ? '약 ' + n + '경기 뒤' : '약 ' + (Math.round(n / 50 * 10) / 10) + '시즌 뒤'; }
  // 🎯 승부 예측: the manager puts Y코인 on the result before 10'. A cap keeps it small (half a match's money; a whole one for a big match).
  var PRED_L = { w: '승', d: '무', l: '패' };
  function predInfo() {
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!d || !m || !C) return null;
    var K = econComp(m.comp, m.stage); if (K.f <= 0.3) return { fr: 1 };
    var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0], oppN = String(C.ctx.os || ''), op = T.filter(function (r) { return !r.mine && (r.team === m.home || r.team === m.away || shortName(r.team) === oppN); })[0];
    var size = T.length || 20, diff = me && op ? op.pos - me.pos : 0, home = me ? (m.home === me.team || shortName(m.home) === C.ctx.cs) : true;
    var pW = Math.max(0.12, Math.min(0.78, 0.40 + (home ? 0.06 : -0.04) + diff / size * 0.4)), pD = Math.max(0.16, 0.28 - Math.abs(pW - 0.42) * 0.2), pL = Math.max(0.08, 1 - pW - pD);
    var od = function (p) { return Math.max(1.15, Math.round(0.97 / p * 20) / 20); }; C.pW = pW; C.home = home;
    var big = K.rlab ? K.rlab : K.f >= 1.4 ? K.lab : me && op && Math.abs(op.pos - me.pos) <= 3 && K.f === 1 ? '순위 라이벌 (' + op.pos + '위)' : C.econ && C.econ.parts && C.econ.parts.some(function (p) { return p && p[0] === '시즌 막판'; }) ? '시즌 막판' : '';
    var cap = QUIET ? ybCap() : Math.max(20000, Math.round(shPerMatch() * (big ? 1 : 0.5) / 1000) * 1000);   // yb-nolimit-v1: half the wallet
    if (!C.poll) { var a = pW * 100 + 14 + rint(-5, 5), b = pD * 100 + rint(-3, 3), c = Math.max(3, pL * 100 - 10 + rint(-4, 4)), t = a + b + c; C.poll = { w: Math.round(a / t * 100), d: Math.round(b / t * 100) }; C.poll.l = 100 - C.poll.w - C.poll.d; }
    return { o: { w: od(pW), d: od(pD), l: Math.min(1.6, od(pL)) }, big: big, cap: cap, capL: QUIET ? Math.max(Math.min(10000, cap), Math.round(cap * 0.25 / 1000) * 1000) : Math.max(10000, Math.round(cap * 0.25 / 1000) * 1000), poll: C.poll };
  }
  function predOpen() { if (!cfg().pred || noPay() || (C && C.rep)) return false;   /* coin-pm-v1: noPay = a replay or an archived (read-only) save, where a stake would only sit there until the next match refunds it */ return !!(C && !C.over && C.snap && (C.snap.min || 0) <= 10 && !C.snap.us && !C.snap.ts); }   // closes at the first goal too
  function predBet() { var s = shop(); return s && s.bet && C && s.bet.id === C.id ? s.bet : null; }
  function predHtml() { if (QUIET) return dpHtml();
    var P = predInfo(); if (!P) return ''; if (P.fr) return '<div class="fc-pred off">🎯 친선 경기는 승부 예측이 없어요</div>';
    var b = predBet(), open = predOpen(), U = C.pp || (C.pp = { pick: '', amt: 0 }), cap = Math.min(U.pick === 'l' ? P.capL : P.cap, shWallet());
    var hd = '<div class="fp-hd"><b>🎯 승부 예측</b>' + (P.big ? '<em class="fp-big">🔥 ' + esc(P.big) + ' · 한도 2배</em>' : '') + '<small>' + (open ? '10분까지 (골 나면 마감)' : '마감') + '</small></div>';
    var opts = '<div class="fp-opts">' + ['w', 'd', 'l'].map(function (k) { var on = b ? b.pick === k : U.pick === k; return '<button type="button" class="fp-o' + (on ? ' on' : '') + '" data-fcpred="' + k + '"' + (b || !open ? ' disabled' : '') + '><b>' + esc(k === 'w' ? C.ctx.cs + ' 승' : k === 'd' ? '무승부' : C.ctx.os + ' 승') + '</b><em>×' + P.o[k].toFixed(2) + '</em><small>팬 ' + P.poll[k] + '%</small><u style="width:' + P.poll[k] + '%"></u></button>'; }).join('') + '</div>';
    if (b) return '<div class="fc-pred">' + hd + opts + '<div class="fp-my">내 예측 <b>' + PRED_L[b.pick] + '</b> · ' + won(b.amt) + ' → 맞히면 <em>' + won(Math.round(b.amt * b.odds / 1000) * 1000) + '</em>' + (open ? '<button type="button" class="ghost" data-fcbetx="1">취소</button>' : '') + '</div></div>';
    if (!open) return '<div class="fc-pred">' + hd + opts + '</div>';
    var chips = [0.25, 0.5, 1].map(function (f) { var v = Math.max(1000, Math.floor(cap * f / 1000) * 1000); return '<button type="button" class="fp-a' + (U.amt === v ? ' on' : '') + '" data-fcamt="' + v + '"' + (cap < 100 ? ' disabled' : '') + '>' + won(v) + '</button>'; }).join('');
    var ok = U.pick && U.amt > 0 && U.amt <= cap;
    return '<div class="fc-pred">' + hd + opts + '<div class="fp-am"><span>걸 금액 <small>한도 ' + won(U.pick === 'l' ? P.capL : P.cap) + (U.pick === 'l' ? ' · 상대 승은 1/4, 배당 최대 ×1.6' : '') + '</small></span><div>' + chips + '</div></div><button type="button" class="primary fp-go" data-fcbet="1"' + (ok ? '' : ' disabled') + '>' + (ok ? PRED_L[U.pick] + '에 ' + won(U.amt) + ' 걸기' : '결과와 금액을 골라 주세요') + '</button></div>';
  }
  function predPlace() {
    var s = shop(), P = predInfo(), U = C && C.pp; if (!s || !P || P.fr || !U || !U.pick || !predOpen() || predBet()) return;
    var amt = Math.min(U.amt, U.pick === 'l' ? P.capL : P.cap, shWallet()); if (amt < 100 && !(QUIET && U.sc)) return; if (amt < 100) amt = 0;
    s.spent += amt; s.bet = { id: C.id, pick: U.pick, amt: amt, odds: P.o[U.pick], at: Date.now(), sc: QUIET && U.sc ? U.sc.slice() : undefined }; s.rev = Date.now(); fcSave(true);
    if (QUIET) { dpPlaced(U, amt, P); return; }
    var n = C.ctx.cs, big = amt >= P.cap * 0.9;
    var lines = U.pick === 'w' ? ['감독님 ' + n + ' 승에 걸었다 ㅋㅋ', '감독이 자기 팀에 거는 거 국룰', '믿습니다 감독님', big ? '한도 꽉 채웠네 ㄷㄷ' : '소신 배팅 ㅋㅋ'] : U.pick === 'd' ? ['무승부?? 감독님 현실주의자네', 'ㅋㅋㅋ 무에 거는 감독', '실리 축구 가나'] : ['감독님 상대 승에 걸었어 ㅋㅋㅋㅋ', '이거 승부조작 아님? ㅋㅋ', '보험 들었네 ㅋㅋㅋ', '감독이 지는 데 건다고??'];
    lines.forEach(function (tx, i) { var w = pickChatter(i === 1 && U.pick === 'l' ? 'troll' : i % 2 ? 'crowd' : 'jjin') || pickChatter('crowd'); if (w) C.q.push({ at: Date.now() + 600 + i * rint(500, 1100), who: w, tpl: tx, x: {}, echo: 1 }); });
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function predCancel() { var s = shop(), b = predBet(); if (!b || !predOpen()) return; s.spent = Math.max(0, s.spent - b.amt); delete s.bet; s.rev = Date.now(); fcSave(true); }
  // a bet left from a match that never got its settlement (Yagobi closed early) comes back
  function predRefund() { var s = shop(); if (s && s.bet && C && s.bet.id !== C.id) { s.spent = Math.max(0, s.spent - s.bet.amt); delete s.bet; s.rev = Date.now(); fcSave(true); } }
  function predSettle(sn) {
    if (noPay()) return;
    if (QUIET) { dpSettle(sn); return; }
    var s = shop(), b = predBet(); if (!b) return; var res = sn.us > sn.ts ? 'w' : sn.us < sn.ts ? 'l' : 'd', st = achSt();
    s.betLog = s.betLog || []; s.betLog.unshift({ day: String(C.id || '').split('|')[0].slice(0, 10), opp: C.ctx.os, pick: b.pick, amt: b.amt, odds: b.odds, res: res }); if (s.betLog.length > 20) s.betLog.length = 20; delete s.bet; s.rev = Date.now();
    if (res === b.pick) { var pay = Math.round(b.amt * b.odds / 1000) * 1000; s.earned += pay; st.predRun = (st.predRun || 0) + 1; achAdd('predw', 1); if (st.predRun >= 3) achHidden('oracle');
      sys('mod', '🎯 예측 적중! ' + PRED_L[b.pick] + ' ×' + b.odds.toFixed(2) + ' · +' + won(pay), { raw: 1 }, 3000);
      ['예측 적중 ㄷㄷ', '감독님 촉 미쳤다', '돗자리 까세요 ㅋㅋ', '역시 감독님'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 4000 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    else { st.predRun = 0; sys('mod', '🎯 예측 실패 · ' + PRED_L[b.pick] + '에 건 ' + won(b.amt) + '은 날아갔어요', { raw: 1 }, 3000);
      ['ㅋㅋㅋ 예측 실패', '감독님 코인 증발 ㅋㅋㅋ', '다음엔 맞히실 거예요', '베팅은 하는 거 아님 ㅋㅋ'].forEach(function (tx, i) { var w = pickChatter(i === 1 ? 'troll' : 'crowd') || pickChatter('crowd'); if (w) C.q.push({ at: Date.now() + 4000 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    C.q.sort(function (a, c) { return a.at - c.at; });
  }

  function dpRes(sc) { return sc[0] > sc[1] ? 'w' : sc[0] < sc[1] ? 'l' : 'd'; }
  function dpScore(k) { var U = C.pp || (C.pp = { pick: '', amt: 0 }), sc = U.sc ? U.sc.slice() : [0, 0];
    var i = k.charAt(0) === 'u' ? 0 : 1; if (k !== 'set') sc[i] = Math.max(0, Math.min(9, sc[i] + (k.charAt(1) === '+' ? 1 : -1))); U.sc = sc; U.pick = dpRes(sc); }
  function dpHtml() {
    var P = predInfo(); if (!P) return ''; if (P.fr) return '<div class="fc-pred off">🎯 친선 경기는 승부 예측이 없어요</div>';
    if (!cfg().pred) return '<div class="fc-pred off">🎯 승부 예측·YagoBet은 꺼져 있어요 (⚙ 설정에서 켜요)</div>';
    if (C.rep || noPay()) return '<div class="fc-pred off">🎯 ' + (C.rep || repOn() ? '다시 하는 경기는' : '지난 세이브 보기에서는') + ' 승부 예측이 없어요</div>';
    var b = predBet(), open = predOpen(), U = C.pp || (C.pp = { pick: '', amt: 0 }), cap = Math.min(U.pick === 'l' ? P.capL : P.cap, shWallet()), L = plGet(), rk = L ? plRank(L) : null, me = rk ? rk.filter(function (r) { return r.me; })[0] : null;
    var hd = '<div class="fp-hd"><b>🎯 승부 예측</b>' + (P.big ? '<em class="fp-big">🔥 ' + esc(P.big) + '</em>' : '') + (me && L.n ? '<em class="fp-big pl">🏆 리그 ' + me.rank + '위</em>' : '') + '<small>' + (open ? '10분까지 (골 나면 마감)' : '마감') + '</small></div>';
    var opts = '<div class="fp-opts">' + ['w', 'd', 'l'].map(function (k) { var on = b ? b.pick === k : U.pick === k; return '<button type="button" class="fp-o' + (on ? ' on' : '') + '" data-fcpred="' + k + '"' + (b || !open ? ' disabled' : '') + '><b>' + esc(k === 'w' ? C.ctx.cs + ' 승' : k === 'd' ? '무승부' : C.ctx.os + ' 승') + '</b><em>×' + P.o[k].toFixed(2) + '</em><small>팬 ' + P.poll[k] + '%</small><u style="width:' + P.poll[k] + '%"></u></button>'; }).join('') + '</div>';
    var scv = b ? b.sc : U.sc, dis = b || !open ? ' disabled' : '';
    var scr = '<div class="fp-sc"><span>스코어 <small>맞히면 리그 3점 · 승부차기는 무승부</small></span><div><button type="button" data-fcsc="u-"' + dis + '>−</button><b>' + (scv ? scv[0] : '–') + '</b><button type="button" data-fcsc="u+"' + dis + '>+</button><i>:</i><button type="button" data-fcsc="t-"' + dis + '>−</button><b>' + (scv ? scv[1] : '–') + '</b><button type="button" data-fcsc="t+"' + dis + '>+</button></div></div>';
    if (b) return '<div class="fc-pred">' + hd + opts + scr + '<div class="fp-my">내 예측 <b>' + PRED_L[b.pick] + (b.sc ? ' ' + b.sc[0] + '-' + b.sc[1] : '') + '</b> · ' + (b.amt ? won(b.amt) + ' → 맞히면 <em>+' + won(Math.round(b.amt * (b.odds - 1) / 1000) * 1000) + '</em>' : '코인 없이') + (open ? '<button type="button" class="ghost" data-fcbetx="1">취소</button>' : '') + '</div></div>';
    if (!open) return '<div class="fc-pred">' + hd + opts + scr + '</div>';
    var chips = '<button type="button" class="fp-a' + (!U.amt ? ' on' : '') + '" data-fcamt="0">안 걸기</button>' + [0.25, 0.5, 1].map(function (f) { return Math.max(1000, Math.floor(cap * f / 1000) * 1000); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).map(function (v) { return '<button type="button" class="fp-a' + (U.amt === v ? ' on' : '') + '" data-fcamt="' + v + '"' + (cap < 1000 ? ' disabled' : '') + '>' + won(v) + '</button>'; }).join('');
    var ok = U.pick && (U.amt > 0 ? U.amt <= cap : !!U.sc);
    return '<div class="fc-pred">' + hd + opts + scr + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(shWallet()) + ' · 딴 코인은 바로 지갑으로</small></span><div>' + chips + '</div></div><button type="button" class="primary fp-go" data-fcbet="1"' + (ok ? '' : ' disabled') + '>' + (ok ? (U.amt > 0 ? PRED_L[U.pick] + (U.sc ? ' ' + U.sc[0] + '-' + U.sc[1] : '') + '에 ' + won(U.amt) + ' 걸기' : PRED_L[U.pick] + ' ' + U.sc[0] + '-' + U.sc[1] + ' 예측하기 (코인 없이)') : U.pick && !U.amt ? '코인 없이 하려면 스코어를 골라 주세요' : '결과와 금액을 골라 주세요') + '</button></div>';
  }
  function dpPlaced(U, amt, P) {
    var n = C.ctx.cs, big = amt >= P.cap * 0.9, sc = U.sc ? ' ' + U.sc[0] + '-' + U.sc[1] : ''; var said = U.pick + sc; if (C.dpSaid === said) return; var chg = !!C.dpSaid; C.dpSaid = said;
    sys('mod', (chg ? '🎯 예측 변경: ' : '🎯 감독님 예측: ') + esc(PRED_L[U.pick] === '승' ? n + sc + ' 승' : PRED_L[U.pick] === '무' ? '무승부' + sc : C.ctx.os + sc + ' 승'), { raw: 1 }, 400);
    if (chg) return;   /* a changed bet gets one corrected line; the fans already reacted once */
    var lines = U.pick === 'w' ? ['감독님 ' + n + ' 승 골랐다 ㅋㅋ', '감독이 자기 팀 고르는 거 국룰', big ? '오늘 크게 걸었네 ㄷㄷ' : '믿습니다 감독님'] : U.pick === 'd' ? ['무승부?? 현실주의자네', 'ㅋㅋㅋ 무 고르는 감독', '실리 축구 가나'] : ['감독님 상대 승 골랐어 ㅋㅋㅋ', '보험 들었네 ㅋㅋㅋ', '감독이 진다고 본다고??'];
    lines.forEach(function (tx, i) { var w = pickChatter(i === 1 && U.pick === 'l' ? 'troll' : i % 2 ? 'crowd' : 'jjin') || pickChatter('crowd'); if (w) C.q.push({ at: Date.now() + 1400 + i * rint(600, 1200), who: w, tpl: tx, x: {}, echo: 1 }); });
    evGo('bet', U.pick); C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function dpSettle(sn) {
    try { var YX1 = Y.mods && Y.mods.ybx; if (YX1 && C && !C.rep) YX1.settle(sn); } catch (e) { Y.diag('ybx', e); }   // yb-up-v1: 한 경기 조합 · 다음 골 · 스코어 6 (our game)
    var s = shop(), b = predBet(), res = dpRes([sn.us, sn.ts]), st = achSt();   /* one rule for the bet and the league: the score (90분 + 연장), a shoot-out is a draw */
    if (!cfg().pred && !b) { fcSave(true); return; }   // off-v1b/c: switched off → no league point; a bet kept after its window still settles
    if (cfg().pred) try { plSettle(sn, b); } catch (e) { Y.diag('fanchat', e); }
    if (!s || !b) { fcSave(true); return; }
    var hit = res === b.pick, exact = !!(b.sc && b.sc[0] === sn.us && b.sc[1] === sn.ts);
    s.betLog = s.betLog || []; s.betLog.unshift({ day: String(C.id || '').split('|')[0].slice(0, 10), opp: C.ctx.os, pick: b.pick, amt: b.amt, odds: b.odds, res: res, sc: b.sc, fs: [sn.us, sn.ts], q: 1 }); if (s.betLog.length > 20) s.betLog.length = 20; delete s.bet; s.rev = Date.now();
    var pw = hit && b.amt ? Math.round(Math.round(b.amt * (b.odds - 1) / 1000) * 1000 / POT_K) : 0; try { if (s.last && s.last.id === C.id) s.last.pr = { h: hit ? 1 : 0, x: exact ? 1 : 0, w: pw }; } catch (e) { }   // mr-coin-v1
    if (hit && b.amt) { s.spent = Math.max(0, s.spent - b.amt); ybPay(s, Math.round(pw * POT_K)); }   // yb-nolimit-v1: to the wallet (pr.w keeps the old jar unit for the result line)
    if (!cfg().pred) { fcSave(true); return; }   // off-v1c (Fable r2): a kept bet settles its coins quietly when switched off
    if (hit) {   /* the stake comes back; the winnings wait in the jar (half of it is paid, so it holds twice the winnings) */
      if (st) { st.predRun = (st.predRun || 0) + 1; achAdd('predw', 1); if (st.predRun >= 3) achHidden('oracle'); }
      sys('mod', '🎯 예측 적중' + (exact ? '! 스코어까지 맞혔어요' : '') + (b.amt ? ' · 딴 코인은 지갑으로' : ''), { raw: 1 }, 3000);
      (exact ? ['스코어까지?? 돗자리 까세요', '감독님 촉 미쳤다', '이건 진짜 예언이다 ㄷㄷ'] : ['예측 적중 ㄷㄷ', '역시 감독님', '감독님 보는 눈 있네']).forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 4200 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    else { if (st) st.predRun = 0; sys('mod', '🎯 예측 빗나감' + (b.amt ? ' · 건 코인은 날아갔어요' : ''), { raw: 1 }, 3000);
      ['ㅋㅋㅋ 예측 빗나감', '다음엔 맞히실 거예요', '축구는 모르는 거지'].forEach(function (tx, i) { var w = pickChatter(i === 0 ? 'troll' : 'crowd') || pickChatter('crowd'); if (w) C.q.push({ at: Date.now() + 4200 + i * 900, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    evGo('betDone', hit); C.q.sort(function (a, c) { return a.at - c.at; }); fcSave(true);
  }
  // 🎫 YagoBet 골라 담기 (jacob 12-11 card B "토토처럼 코인으로 베팅"): the same-day league games FM lists in its live scores (Division.LatestScoresFixtures,
  // read only with 설정 › 경기 중 성능 › 실시간 순위표·다른 경기 on). Pick 2–4 games, 승·무·패 each; the odds multiply (at most ×20), a stake of at
  // most 50, open until our 10'. All picks right → the stake back + the winnings into the 🏺 season jar; toto pays at most 3,000 a season.
  // A game whose result is never read (the list moved on) counts ×1. shop().toto = the one open slip (merged across windows like the bet); no pop-up, no sound.
  // yb-nolimit-v1 (jacob 12-12 "리밋을 두지마" → "한도는 보유 금액에 50퍼정도"): no odds cap, no season prize cap; one slip/bet = at most half
  // the wallet. Wins go straight to the wallet (not the 🏺 jar). A wallet that runs dry gets a small floor each game day (ybFloor).
  var TT_MAX = 4, TT_ODD = 1e9, TT_SEA = 1e15, TT_K = '|';
  function ybCap() { var w = shWallet(); return Math.min(w, Math.max(300000, Math.floor(w * 0.5 / 1000) * 1000)); }   // max(300 Y, half the wallet), never more than it (shop thread + Fable)
  function ybNice(v) { var u = v < 100000 ? 10000 : v < 1000000 ? 50000 : 100000; return Math.floor(v / u) * u; }   // Fable: 100 · 250 instead of 105 · 262
  function ybCapTx() { var w = shWallet(); return w < 1000 ? '코인이 없어요' : w < 600000 ? '한 장은 ' + won(ybCap()) + '까지' : '한 장은 보유의 절반까지'; }
  function ybChips() { var c = ybCap(), w = shWallet(), L = [10000, ybNice(w * 0.1), ybNice(w * 0.25), c].filter(function (v, i, a) { return v >= 1000 && v <= c && a.indexOf(v) === i; }); return L.sort(function (a, b) { return a - b; }); }
  // 바닥 안전판 (shop thread rule): a wallet under 300 Y is topped up to 300 Y, once a game day, main window only, when nothing is still open
  // (an open slip may still pay). Shop items, achievements and the jar are never touched.
  var YB_FL = 300000, YB_LOW = 300000;   // 300 Y (shop thread: one small item every few days)
  function ybAnyOpen(s) { var B = s.ybB, N = s.ybN, any = function (m, f) { return !!(m && typeof m === 'object' && Object.keys(m).some(function (k) { return m[k] && f(m[k]); })); };   // Fable: every career's slip, also before mod-ybx loads
    return any(B, function (x) { return !x.done; }) || any(N, function () { return true; }); }
  function ybFloor(d) { if (!FC || (TIMER && !LEAD) || IS_OV && !LEAD || noPay() || !QUIET) return; var s = shop(); if (!s) return;
    if ((s.toto && !s.toto.done) || s.bet || ybAnyOpen(s)) return;   // an open slip may still pay
    var day = ttDay(), w = shWallet(); if (!day || s.ybFl === day || w >= YB_LOW) return;
    var add = YB_FL - w; s.earned += add; s.ybFl = day; s.ybFlN = (s.ybFlN || 0) + 1; s.rev = Date.now(); fcSave(true);
    try { if (Y.onNote) Y.onNote('🎁', 'YagoBet 기본 코인', '지갑이 거의 비어서 ' + wonN(YB_FL) + ' ' + CUR.name + '까지 채웠어요 · 게임 속 하루에 한 번, 비어 있을 때만 와요', ''); } catch (e) { } }
  Y.fcFloor = function () { try { ybFloor(Y.state && Y.state.data); } catch (e) { } return Math.round(shWallet() / CUR.per); };   // shared with the coin shop (one floor)
  function ybPay(s, v) { if (!s || !(v > 0)) return; s.earned += v; s.ybE = (s.ybE || 0) + v; }   // winnings to the wallet (s.ybE = all YagoBet/예측 wins, for the 기록장)
  function ttGames(d) {
    var T = (d && d.table) || [], R = {}; T.forEach(function (r) { if (r && r.team) R[r.team] = r; });
    var G = ((d && d.liveMatch && d.liveMatch.scores) || []).filter(function (x) { return x && !x.mine && x.home && x.away && x.live && !x.done && R[x.home] && R[x.away]; }).slice(0, 6).map(function (x) {
      var h = R[x.home], a = R[x.away], gl = (+x.hs || 0) + (+x['as'] || 0);
      var tm = String(x.time || '').trim(), mn = /^\d{1,3}(\+\d+)?['′]?$/.test(tm) ? parseInt(tm, 10) : 0; if (!ttGames.lg) { ttGames.lg = 1; try { fcLog('toto: time format ' + JSON.stringify(tm)); } catch (e) { } }   /* only a game clock like 12' counts; a kick-off time ('15:00') is unknown → our own 10' gate */   /* a game that has run past 12' or has a goal can't be picked */
      return { key: x.home + TT_K + x.away, h: x.home, a: x.away, hp: h.pos, ap: a.pos, o: ttOdd3(h, a), gl: gl, mn: mn, shut: gl > 0 || mn > 12, sc: (x.hs == null || x.hs === '' ? '' : (+x.hs || 0) + '-' + (+x['as'] || 0)) };
    });
    return ybDeco(G, String(d && d.liveMatch && d.liveMatch.match && d.liveMatch.match.date || ttDay()).slice(0, 10));
  }
  // the 승·무·패 odds from the table (points a game + places), one formula for the live slip and the pre-round slip
  function ttOdd3(h, a) { var pg = function (r) { return r.played ? r.points / r.played : 0; }, g = (pg(h) - pg(a)) * 0.9 + 0.25 + ((a.pos || 0) - (h.pos || 0)) * 0.01;
    var ph = 1 / (1 + Math.exp(-1.5 * g)) * 0.76, pd = 0.28 - 0.04 * Math.min(1, Math.abs(g)), pa = Math.max(0.08, 1 - ph - pd); ph = 1 - pd - pa;
    var od = function (p) { return Math.max(1.1, Math.round(0.92 / p * 100) / 100); }; return [od(ph), od(pd), od(pa)]; }
  function predOffRefund() {
    if (typeof shMerge === 'function') shMerge(); var s = shop(); if (!s) return; var back = 0, kept = 0;
    // off-v1c (Fable): money back only while betting is still open (our ≤10', no goal; a slip's games no goal yet) — later, what was placed just settles as usual
    var win = !!(C && !C.over && C.snap && (C.snap.min || 0) <= 10 && !C.snap.us && !C.snap.ts);
    if (s.bet) { if (win) { back += s.bet.amt || 0; s.spent = Math.max(0, s.spent - (s.bet.amt || 0)); delete s.bet; } else kept = 1; }
    var T = s.toto; if (T && !T.done) { if ((win || ybpCanX(Y.state && Y.state.data, T)) && !T.legs.some(function (l) { return l.r || /[1-9]/.test(l.sc || ''); })) { if (!T.free) { back += T.amt || 0; s.spent = Math.max(0, s.spent - (T.amt || 0)); } T.done = 1; T.res = 'x'; T.win = 0; if (T.free) ttFreeBack(s, T); ttLogPut(s, T); } else kept = 1; }   // a free slip gives its week back
    try { var YX4 = Y.mods && Y.mods.ybx; if (YX4) { var xb = YX4.off(win); back += xb.back || 0; if (xb.kept) kept = 1; } } catch (e) { }   // yb-up-v1: 조합 · 다음 골
    if (C) { C.pp = null; C.tp = null; }
    s.rev = Date.now(); fcSave(true); ybpFlag();
    if (C && !C.over && (back || !C.offSaid)) { C.offSaid = 1; sys('mod', '🎯 승부 예측·YagoBet을 껐어요' + (back ? ' · 건 ' + won(back) + ' 다 돌려받았어요' : '') + (kept ? ' · 이미 마감된 건 끝까지 그대로 정산돼요' : ''), { raw: 1 }, 0); }   // off-v1b: flipping it again says nothing new
  }
  function ttCur() { var s = shop(); return s && s.toto || null; }
  Y.fcToto = function () { return ttCur(); };   // tests + 기록실 later
  function ttMine() { var T = ttCur(); return T && C && T.id === C.id && T.res !== 'x' ? T : null; }   // off-v1b: a slip refunded by the switch doesn't block a new one after switching back on
  function ttOpen() { var T = ttCur(); return !!(QUIET && cfg().pred && C && !C.over && !C.rep && !repOn() && C.snap && (C.snap.min || 0) <= 10 && !ttMine() && !(T && !T.done)); }   // 🗓 a pre-round slip still waiting keeps the one-slip rule
  function ttOdds(legs) { var o = 1; legs.forEach(function (l) { if (l.r !== 'v') o *= l.o; }); return Math.min(TT_ODD, Math.round(o * 100) / 100); }
  function ttSeaLeft() { return TT_SEA; }   // yb-nolimit-v1: no season cap (kept as a name so old callers stay simple)
  function ttHtml() {
    var d = Y.state && Y.state.data, T = ttMine(); if (!QUIET || !C || !d || !cfg().pred) return '';
    var hd = function (t) { return '<div class="fpt-hd"><b class="ybet" title="YagoBet · Y코인으로 다른 경기 결과 맞히기 (진짜 돈 아님)">Yago<span>Bet</span></b><small>다른 경기 맞히기 · ' + t + '</small></div>'; }, LB = ['홈승', '무', '원정승'];
    if (T) {
      var nmT = ttNm(T.legs.reduce(function (o, l) { return o.concat([l.h, l.a]); }, []));
      var rows = T.legs.map(function (l) { var st = l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : l.r === 'v' ? '➖' : T.done ? '⏹' : '⏳'; return '<div class="fpt-sl"><span>' + st + ' ' + nmT(l.h) + ' <i>' + (l.sc || 'vs') + '</i> ' + nmT(l.a) + ' · <b>' + LB[l.k] + '</b></span><em>×' + l.o.toFixed(2) + '</em></div>'; }).join('');
      var res = T.done ? (T.res === 'w' ? '적중! +' + won(T.win) : T.res === 'c' ? '💸 조기 정산 · ' + won(T.co) + ' 받음 (건 ' + won(T.amt) + ')' + (T.win ? ' · +' + won(T.win) : '') : T.res === 'v' ? (T.free ? '결과를 못 읽었어요' : '결과를 못 읽어 돌려받았어요') : '빗나감') : '진행 중 · 맞히면 +' + won(Math.min(Math.round(T.amt * (T.odds - 1) / 1000) * 1000, ttSeaLeft(shop(), T.sea)));
      var cv = T.done ? 0 : ttCoVal(T), arm = C.coArm && Date.now() - C.coArm < 6000, nl = !T.done && !T.free && ((TIMER && !LEAD) || IS_OV && !LEAD);
      var co = cv ? '<button type="button" class="fpt-co' + (arm ? ' arm' : '') + '" data-fctco="1" title="조기 정산 · 지금 배당만큼 받고 끝내요 · 남은 경기는 더 안 봐요">' + (arm ? (C.coChg ? '점수가 바뀌어 값이 달라졌어요 · ' : '한 번 더 누르면 조기 정산 · ') + won(cv) + ' 받기' : '💸 조기 정산 · 지금 ' + won(cv) + ' 받기 <small>(건 ' + won(T.amt) + (cv > T.amt ? ' · +' + won(cv - T.amt) : '') + ')</small>') + '</button>' : '';
      return '<div class="fpt-box">' + hd((T.pre ? '🗓 미리 건 장 · ' : '') + T.legs.length + '경기 · ×' + T.odds.toFixed(2) + ' · ' + (T.free ? '🎁 무료 ' : '') + won(T.amt)) + rows + '<div class="fpt-res' + (T.done && T.res === 'w' ? ' hit' : '') + '">' + res + '</div>' + co + (nl ? '<div class="fpt-nl">💸 조기 정산은 야고비 창의 팬 채팅에서 할 수 있어요</div>' : '') + (T.done && T.res === 'w' ? '<button type="button" class="fpt-rc" data-fctrc="' + esc(ttKey(T)) + '">🧾 영수증 이미지로 저장</button>' : '') + '</div>';
    }
    var G = ttGames(d), open = ttOpen(), T1 = ttCur();
    if (T1 && !T1.done && G.length) return '<div class="fpt-box">' + hd('미리 건 장이 아직 진행 중이에요 · 매치센터에서 볼 수 있어요') + '</div>';
    if (!G.length) return C.snap && (C.snap.min || 0) <= 10 && !((d.liveMatch && d.liveMatch.scores) || []).length && Y.mcLeagueMatch && Y.mcLeagueMatch(d, d.liveMatch && d.liveMatch.match) ? '<div class="fpt-box">' + hd('같은 날 다른 경기를 못 읽었어요 · 설정 › 경기 중 성능 › 실시간 순위표·다른 경기를 켜 주세요') + '</div>' : '';
    if (!open) return '';   // Fable: nothing to show once it's shut
    var U = C.tp || (C.tp = { p: {}, amt: 0 }); Object.keys(U.p).forEach(function (k) { if (!G.some(function (g) { return g.key === k && !g.shut; })) delete U.p[k]; }); var keys = Object.keys(U.p), legs = [];
    G.forEach(function (g) { if (keys.indexOf(g.key) >= 0) legs.push({ o: g.o[U.p[g.key]] }); });
    var list = G.map(function (g) { var pk = U.p[g.key], full = keys.length >= TT_MAX && pk == null, dis = g.shut || full;
      return '<div class="fpt-fx' + (dis ? ' dim' : '') + '"><span class="fpt-t">' + ybTagH(g) + esc(shortName(g.h)) + '<em>' + (g.hp ? g.hp + '위' : '') + '</em> <i>vs</i> ' + esc(shortName(g.a)) + '<em>' + (g.ap ? g.ap + '위' : '') + '</em>' + (g.gl ? ' <i>' + g.sc + ' 골 나서 마감</i>' : g.shut ? ' <i>' + g.mn + '분 지나 마감</i>' : ybPopH(g)) + '</span><span class="fpt-oc">' + g.o.map(function (o, k) { return '<button type="button" class="' + (pk === k ? 'on' : '') + '" data-fctp="' + esc(g.key) + '#' + k + '"' + (dis && pk !== k ? ' disabled' : '') + '>' + LB[k] + ybMark(g, k) + '</button>'; }).join('') + '</span></div>'; }).join('');
    var s = shop(), cap = ybCap(), od = ttOdds(legs), left = s ? ttSeaLeft(s) : 0, fok = s && ttFreeOk(s); if (U.free && !fok) { U.free = 0; U.amt = 0; } var ok = legs.length >= 2 && U.amt > 0 && (U.free || U.amt <= cap) && s && ttSeaLeft(s) > 0;
    var chips = (fok ? '<button type="button" class="fp-a fpt-fr' + (U.free ? ' on' : '') + '" data-fcta="free" title="' + (ttFreeWk(s) ? '일주일(게임 날짜)에 한 장' : '🛟 하나 빗나가도 · 4경기 중 하나만 틀려서 받은 장') + ' · 코인을 안 써요">' + (ttFreeWk(s) ? '🎁' : '🛟') + ' 무료 ' + won(TT_FREE) + (ybFxN(s) > (ttFreeWk(s) ? 0 : 1) ? ' <small>+' + (ybFxN(s) - (ttFreeWk(s) ? 0 : 1)) + '</small>' : '') + '</button>' : '') + ybChips().map(function (v) { return '<button type="button" class="fp-a' + (U.amt === v && !U.free ? ' on' : '') + '" data-fcta="' + v + '">' + (v === cap ? '최대 ' : '') + won(v) + '</button>'; }).join('');
    return '<div class="fpt-box">' + hd('같은 날 ' + G.length + '경기 중 2~' + Math.min(TT_MAX, G.length) + '개 · 전부 맞혀야 당첨 · 10분까지') + list
      + '<div class="fpt-tot"><span>' + legs.length + '경기 합친 배당' + (od >= TT_ODD ? ' <small>(최대 · 더 담아도 같아요)</small>' : '') + '</span><b>×' + od.toFixed(2) + '</b></div>'
      + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(shWallet()) + ' · ' + ybCapTx() + '</small></span><div>' + chips + '</div></div>'
      + '<button type="button" class="primary fp-go" data-fctgo="1"' + (ok ? '' : ' disabled') + '>' + (ok ? '🎫 ' + (U.free ? '🎁 무료 한 장 ' : won(U.amt) + ' ') + '걸기 · 맞히면 +' + won(Math.min(Math.round(U.amt * (od - 1) / 1000) * 1000, left)) : legs.length < 2 ? '2경기 이상 골라 주세요' : s && !ttSeaLeft(s) ? '이번 시즌 YagoBet 상금을 다 받았어요' : '금액을 골라 주세요') + '</button></div>';
  }
  function ttPick(v) { if (!ttOpen()) return; var i = v.lastIndexOf('#'), key = v.slice(0, i), k = +v.slice(i + 1), U = C.tp || (C.tp = { p: {}, amt: 0 }), G = ttGames(Y.state && Y.state.data); Object.keys(U.p).forEach(function (q) { if (!G.some(function (g) { return g.key === q && !g.shut; })) delete U.p[q]; }); if (!G.some(function (g) { return g.key === key && !g.shut; })) return; if (U.p[key] === k) delete U.p[key]; else if (U.p[key] != null || Object.keys(U.p).length < TT_MAX) U.p[key] = k; }
  function ttPlace() {
    shMerge(); var d = Y.state && Y.state.data, s = shop(), U = C && C.tp; if (!s || !U || !ttOpen() || !ttSeaLeft(s)) return;
    var G = ttGames(d), legs = []; G.forEach(function (g) { var k = U.p[g.key]; if (k != null && !g.shut) { var l = { h: g.h, a: g.a, k: k, o: g.o[k], r: null, sc: '' }; if (g.bo === k) l.b = 1; legs.push(l); } });
    var fr = !!(U.free && ttFreeOk(s)), amt = fr ? TT_FREE : Math.min(U.amt, ybCap()); if (legs.length < 2 || legs.length > TT_MAX || amt < 1000) return;
    if (!fr) s.spent += amt; s.rev = Date.now(); s.toto = { id: C.id, sea: potCur(), legs: legs, amt: amt, odds: ttOdds(legs), at: Date.now(), done: 0 }; if (fr) ttFreeTake(s, s.toto); C.tp = null; fcSave(true); ybpFlag();
    sys('mod', '🎫 감독님 YagoBet ' + (fr ? '🎁 무료 한 장 · ' : '') + legs.length + '경기 · ×' + s.toto.odds.toFixed(2), { raw: 1 }, 300);
    var f = pickChatter('jjin'), n = 2 + rint(0, 2), fo = Math.round(Math.pow(2.1, n) * 10) / 10, t = f ? pickChatter('troll') || pickChatter('crowd', f.nick) : null;
    if (f) C.q.push({ at: Date.now() + 1800, who: f, tpl: ['나도 ' + n + '경기 ×' + fo + ' 간다 ㅋㅋ', n + '폴더 박았다 ×' + fo, '감독님 따라 ' + n + '경기 담음'][rint(0, 2)], x: {}, echo: 1 });
    if (t && f && t.nick !== f.nick) C.q.push({ at: Date.now() + 4200, who: t, tpl: ['YagoBet은 원래 하나씩 꼭 터짐 ㅋㅋ', '그거 다 맞으면 내가 닉 바꿈', '배당 보니까 욕심이네 ㅋㅋ'][rint(0, 2)], x: {}, echo: 1, re: f.nick });
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  function ttTick(d) {
    if (!FC) { var pf = null; try { pf = localStorage.getItem(ybpFk()); } catch (e) { } if (!pf) return; try { fcSync(d); } catch (e) { } if (!FC) return; }   // 🗓 a slip still open after our match: settle it from the round list outside a match too
    if ((TIMER && !LEAD) || IS_OV && !LEAD) return; var T0 = ttCur(); if (!T0 || T0.done) { ybpFlag(); return; } shMerge(); var T = ttCur(); if (!T || T.done) { ybpFlag(); return; }
    var adopt = ybpAdopt(T);   // 🗓 a pre-round slip: our match has started → it is this match's slip now
    if (C && C.id === T.id && C.rep) return;   // a replay of the slip's own match: its scores don't count
    var S = (d && d.liveMatch && d.liveMatch.scores) || [], here = C && C.id === T.id && !C.rep, ch = 0;
    T.legs.forEach(function (l) { if (l.r) return; var x = S.filter(function (y) { return y && y.home === l.h && y.away === l.a; })[0]; if (!x) return;
      l.mn = ttMin(x.time);
      if (x.hs != null && x.hs !== '') { var sc = (+x.hs || 0) + '-' + (+x['as'] || 0); if (sc !== l.sc) { l.sc = sc; ch = 1; if (here && !x.done) ttUpset(T, l); } }
      if (x.done) { var h = +x.hs || 0, a = +x['as'] || 0, rk = h > a ? 0 : h === a ? 1 : 2; l.r = rk === l.k ? 'w' : 'l'; ch = 1;
        if (here) { var live = T.legs.filter(function (q) { return q.r !== 'l'; }).length; sys('mod', '📡 ' + esc(shortName(l.h)) + ' ' + l.sc + ' ' + esc(shortName(l.a)) + ' 끝 · 🎫 ' + (l.r === 'w' ? '✅ ' + T.legs.filter(function (q) { return q.r === 'w'; }).length + '/' + T.legs.length : '❌ 빗나감'), { raw: 1 }, 600); } } });
    try { if (ybpSettle(d, T)) ch = 1; } catch (e) { }   // 🗓 results from FM's round list (also the games FM drops from the live list after our whistle)
    var lost = T.legs.some(function (l) { return l.r === 'l'; }), open = T.legs.some(function (l) { return !l.r; });
    if (open && !lost && C && C.id !== T.id && !ybpPend(T)) { T.legs.forEach(function (l) { if (!l.r) l.r = 'v'; }); open = false; }   // a new match: what was never read counts ×1
    if (lost || !open) { ttFinish(T, lost, here); if (!here) ybpNote(T); ybpFlag(); } else if (ch || adopt) { shop().rev = Date.now(); fcSave(true); }
  }
  function ttFinish(T, lost, here) {
    var s = shop(); if (!s || T.done) return; T.done = 1; T.odds = ttOdds(T.legs); T.hits = T.legs.filter(function (l) { return l.r === 'w'; }).length;
    if (lost) { T.res = 'l'; T.win = 0; if (!T.free && T.legs.length >= 4 && T.hits === T.legs.length - 1) { T.fx = 1; ybFxAdd(s, 1); } }   // 🛟 하나 빗나가도
    else if (!T.hits) { T.res = 'v'; T.win = 0; if (!T.free) s.spent = Math.max(0, s.spent - T.amt); }
    else { T.res = 'w'; var od = T.odds, w = Math.round(T.amt * (od - 1) / 1000) * 1000; T.win = w; if (!T.free) s.spent = Math.max(0, s.spent - T.amt); s.ttW = s.ttW || {}; s.ttW[T.sea] = (s.ttW[T.sea] || 0) + w; ybPay(s, w); try { achAdd('predw', 1); } catch (e) { } }
    ttLogPut(s, T);   // tt-log-v1: newest first, ≤100 (the 액자 picker reads the wins)
    s.rev = Date.now(); ttAfter(s, T); fcSave(true);
    if (!here || !cfg().pred) return;
    if (T.res === 'w') { sys('mod', '🎫 YagoBet 적중! ' + T.legs.length + '경기 다 맞혔어요 · 지갑에 들어왔어요', { raw: 1 }, 1500); var LB0 = ['홈승', '무', '원정승'], shown = false;
      try { shown = !!(Y.fcBet && Y.fcBet('hit', { legs: T.legs.length, odds: T.odds, coins: Math.round(T.win / CUR.per), picks: T.legs.map(function (l) { return shortName(l.h) + '–' + shortName(l.a) + ' ' + LB0[l.k]; }) })); } catch (e) { }   // fcp-v1 draws the 적중 인증 block + the room's answers
      if (!shown) ['YagoBet 적중 ㄷㄷㄷ', '감독님 이거 실화?', '나는 하나 터졌는데 ㅠ'].forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 3200 + i * 1000, who: w, tpl: tx, x: {}, echo: 1 }); }); }
    else if (T.res === 'l') { var bad = T.legs.filter(function (l) { return l.r === 'l'; })[0]; sys('mod', '🎫 YagoBet 빗나감 · ' + esc(shortName(bad.h)) + '–' + esc(shortName(bad.a)) + ' ' + bad.sc, { raw: 1 }, 1500); var tr = pickChatter('troll') || pickChatter('crowd'); if (tr) C.q.push({ at: Date.now() + 3600, who: tr, tpl: ['YagoBet은 원래 하나씩 터짐 ㅋㅋ', '그럴 줄 알았다 ㅋㅋ', '하나 빗나갔네 ㅋㅋ'][rint(0, 2)], x: {}, echo: 1 }); }
    C.q.sort(function (a, b) { return a.at - b.at; });
  }
  // 🗓 YagoBet 미리 걸기 (jacob 12-12 card A "라운드 시작 전 매치센터"): the next league round's other games, as the DLL reads them from every
  // team's fixture list when the table moves on (d.roundFx {d,h,a,hs,as,r}). Pick 2–4 in 매치센터 before our kick-off — the same rules as the
  // in-match slip (×20, 50 a slip, the season cap, 🏺 jar). Before kick-off it can be cancelled (all back). At kick-off our match takes it over
  // (조기 정산 · 이변 · scores in the chat); the results also come from roundFx after the round, so it settles even when FM drops a game from
  // its live list. Virtual Y코인 only, never real money. No pop-up: one card under the next-match card, a 🔔 line when it settles off-match.
  var YBP = { p: {}, amt: 0, free: 0 }, YBP_K = 'yagobi.ybpend';
  function ybpDay(x) { var t = Date.parse(String(x || '').slice(0, 10)); return t > 0 ? t : 0; }
  function rfAll(d) {   // FM lists a round only around now: a small cache keeps the results the slip still needs (±40 days)
    if (!d) return {}; var k = 'yagobi.roundfx.' + ((Y.careerKey && Y.careerKey(d, 'roundfx')) || '_');
    if (rfAll.k === k && rfAll.src === d.roundFx && rfAll.m) return rfAll.m;
    var M = rfAll.k === k && rfAll.m ? rfAll.m : ((Y.loadJson(k, null) || {}).m || {}), ch = 0, now = ybpDay(ttDay());   // Fable: the parsed cache stays in memory, only the new list is merged
    if (d.roundFx && d.roundFx.length && now) { var inL = {}; d.roundFx.forEach(function (x) { if (x && x.d) inL[String(x.d).slice(0, 10) + TT_K + x.h + TT_K + x.a] = 1; });
      Object.keys(M).forEach(function (q) { if (!M[q].r && ybpDay(M[q].d) >= now && !inL[q]) { delete M[q]; ch = 1; } }); }   // Fable: a game FM moved to another day leaves no old row behind
    (d.roundFx || []).forEach(function (x) { if (!x || !x.h || !x.a || !x.d) return; var key = String(x.d).slice(0, 10) + TT_K + x.h + TT_K + x.a, p = M[key];
      if (!p || !!p.lv !== !!x.lv || (x.r && (!p.r || p.hs !== x.hs || p['as'] !== x['as']))) { M[key] = { d: String(x.d).slice(0, 10), h: x.h, a: x.a, r: !!x.r }; if (x.lv && !x.r) M[key].lv = 1; if (x.r) { M[key].hs = +x.hs || 0; M[key]['as'] = +x['as'] || 0; } ch = 1; } });
    if (ch) { if (now) Object.keys(M).forEach(function (q) { if (Math.abs(ybpDay(M[q].d) - now) > 40 * 864e5) { delete M[q]; } }); try { Y.saveJson(k, { m: M }); } catch (e) { } }
    rfAll.k = k; rfAll.src = d.roundFx; rfAll.m = M; return M; }
  function ybpNext(d) { var t = ybpDay(ttDay()); if (!t) return null; var nx = ((d && d.next) || []).filter(function (n) { return n && n.date; })[0]; if (!nx || !nx.league) return null;
    var nd = ybpDay(nx.date); return nd >= t && nd - t <= 7 * 864e5 ? nx : null; }
  function ybpLive(d) { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live); }
  // the games of our round: league teams of our table, not us, not played yet, within a day and a half of our date, not before today
  function ybpGames(d) { var nx = ybpNext(d); if (!nx) return []; var T = d.table || [], R = {}; T.forEach(function (r) { if (r && r.team) R[r.team] = r; });
    var me = function (n) { return n === d.club || (R[n] && R[n].mine); }, nd = ybpDay(nx.date), td = ybpDay(ttDay()), M = rfAll(d), on = {};
    (((d.liveMatch && d.liveMatch.scores) || [])).forEach(function (x) { if (x && x.home) on[x.home + TT_K + x.away] = 1; });   // Fable: anything FM lists as playing is shut
    // Fable: a later day, or today only when our match is today too (games already played today drop out once FM gives their result)
    return Object.keys(M).map(function (k) { return M[k]; }).filter(function (x) { var xd = ybpDay(x.d); return !x.r && !x.lv && !on[x.h + TT_K + x.a] && R[x.h] && R[x.a] && !me(x.h) && !me(x.a) && (xd > td || (xd === td && nd === td)) && Math.abs(xd - nd) <= 1.5 * 864e5; })
      .sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : (R[a.h].pos || 0) - (R[b.h].pos || 0); }).slice(0, 8)
      .map(function (x) { var h = R[x.h], a = R[x.a]; return { key: x.h + TT_K + x.a, d: x.d, h: x.h, a: x.a, hp: h.pos, ap: a.pos, o: ttOdd3(h, a) }; }); }
  function ybpGamesD(d) { var nx = ybpNext(d); return ybDeco(ybpGames(d), nx ? nx.date : ''); }
  // yb-up-v1: 🚀 one boosted pick a round · ▲▼ odds moved since first seen · 팬 % (mod-ybx); without the module the list is as before
  function ybDeco(G, rk) { try { var X = Y.mods && Y.mods.ybx; return X && X.deco ? X.deco(G, rk) : G; } catch (e) { return G; } }
  function ybMark(g, k) { var b = g.bo === k ? '<s>' + g.o0.toFixed(2) + '</s>' : '', a = g.ar && g.ar[k] ? (g.ar[k] > 0 ? '<i class="yb-up">▲</i>' : '<i class="yb-dn">▼</i>') : ''; return b + '<b>' + g.o[k].toFixed(2) + '</b>' + a; }
  function ybTagH(g) { return (g.bo != null ? '<span class="yb-boost" title="이번 라운드 부스트 · 배당 ×1.2">🚀 <small>×1.2</small></span>' : ''); }
  function ybPopH(g) { if (!g.pop) return ''; var k = g.pop.indexOf(Math.max.apply(null, g.pop)); return '<em class="yb-pop">팬 ' + g.pop[k] + '% ' + LBY[k] + '</em>'; }
  function ybpOpen(d) { var nx = ybpNext(d); return !!(QUIET && cfg().pred && nx && !ybpLive(d) && !noPay()); }
  function ybpPend(T) { return !!(T && !T.done && /^pre\|/.test(String(T.id))); }   // placed, our match not started yet
  function ybpFk() { return YBP_K + '.' + ttCk(); }   // per career (Fable): another career's flag never keeps this one loading
  function ybpFlag() { try { var T = ttCur(); if (T && !T.done) localStorage.setItem(ybpFk(), String(T.id)); else localStorage.removeItem(ybpFk()); } catch (e) { } }
  function ybpPlace() {
    var d = Y.state && Y.state.data; fcSync(d); shMerge(); var s = shop(), nx = ybpNext(d); if (!s || !nx || !ybpOpen(d) || !ttSeaLeft(s)) return;
    var T0 = ttCur(); if (T0 && !T0.done) return;   // one open slip at a time
    var legs = []; ybpGamesD(d).forEach(function (g) { var k = YBP.p[g.key]; if (k != null) { var l = { h: g.h, a: g.a, k: k, o: g.o[k], r: null, sc: '', d: g.d }; if (g.bo === k) l.b = 1; legs.push(l); } });
    if (YBP.free && !ttFreeOk(s)) { YBP.free = 0; YBP.amt = 0; return; }   // Fable: never turn a free pick into a paid one
    var fr = !!YBP.free, amt = fr ? TT_FREE : Math.min(YBP.amt, ybCap()); if (legs.length < 2 || legs.length > TT_MAX || amt < 1000) return;
    if (!fr) s.spent += amt; s.toto = { id: 'pre|' + nx.date, pre: nx.date, sea: potCur(), legs: legs, amt: amt, odds: ttOdds(legs), at: Date.now(), done: 0 };
    if (fr) ttFreeTake(s, s.toto);
    YBP = { p: {}, amt: 0, free: 0 }; s.rev = Date.now(); fcSave(true); ybpFlag(); }
  // Fable: cancel only while this is still the next match and none of its games' days has come (else the scores could be known)
  function ybpCanX(d, T) { var nx = ybpNext(d), td = ybpDay(ttDay()), M = rfAll(d), hot = function (l) { var y = M[String(l.d || T.pre).slice(0, 10) + TT_K + l.h + TT_K + l.a]; return !!(y && (y.r || y.lv)); }; return !!(ybpPend(T) && !T.legs.some(hot) && !ybpLive(d) && nx && nx.date === T.pre && td && T.legs.every(function (l) { var ld = ybpDay(l.d || T.pre); return !l.r && !l.sc && (ld > td || (ld === td && ybpDay(T.pre) === td)); })); }
  function ybpCancel() { var d = Y.state && Y.state.data; fcSync(d); shMerge(); var s = shop(), T = ttCur(); if (!s || !ybpCanX(d, T)) return;
    if (T.free) ttFreeBack(s, T); else s.spent = Math.max(0, s.spent - (T.amt || 0)); T.done = 1; T.res = 'x'; T.win = 0; s.rev = Date.now(); fcSave(true); ybpFlag(); }
  // our match starts: the slip becomes this match's slip (the live list fills its scores, 조기 정산 opens)
  function ybpAdopt(T) { if (!ybpPend(T) || !C || C.rep || C.over || !C.id) return false; if (Math.abs(ybpDay(C.id.slice(0, 10)) - ybpDay(T.pre)) > 864e5 / 2) return false; T.id = C.id; return true; }
  // results from the round list: our match's day ±3 (a pairing meets once or twice a season); a game 5 days past its date with no result counts ×1
  function ybpSettle(d, T) { var M = rfAll(d), ch = 0, td = ybpDay(ttDay()), base = T.pre || String(T.id).slice(0, 10);
    T.legs.forEach(function (l) { if (l.r) return; var ld = ybpDay(l.d || base); if (!ld) return; var x = null;
      Object.keys(M).forEach(function (k) { var y = M[k]; if (y.r && y.h === l.h && y.a === l.a && Math.abs(ybpDay(y.d) - ld) <= 3 * 864e5) x = y; });
      if (x) { l.sc = x.hs + '-' + x['as']; var rk = x.hs > x['as'] ? 0 : x.hs === x['as'] ? 1 : 2; l.r = rk === l.k ? 'w' : 'l'; ch = 1; }
      else if (l.d && td && td - ld > 5 * 864e5) { l.r = 'v'; ch = 1; } });
    return ch; }
  function ybpNote(T) { if (!T || !T.done || !/^[wlv]$/.test(T.res)) return; try { if (!Y.onNote) return;
    var L = T.legs.map(function (l) { return (l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : '➖') + ' ' + l.h + ' ' + (l.sc || 'vs') + ' ' + l.a; }).join(' · ');   // full names: two '맨체스터' would read the same
    Y.onNote('🎫', T.res === 'w' ? 'YagoBet 적중! +' + Math.round(T.win / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name : T.res === 'l' ? 'YagoBet 빗나감' + (T.fx ? ' · 🛟 무료 한 장 받았어요' : '') : 'YagoBet 결과를 못 읽었어요' + (T.free ? '' : ' · 건 코인은 돌려받았어요'), L, ''); } catch (e) { } }
  // Fable: '맨체스터' twice (시티 · 유나이티드) → when two names shorten alike in one list, the full names stay
  function ttNm(names) { var by = {}; names.forEach(function (n) { var k = shortName(n); (by[k] = by[k] || {})[n] = 1; }); return function (n) { var k = shortName(n); return esc(Object.keys(by[k] || {}).length > 1 ? n : k); }; }
  function ybpHtml(d) {
    if (!QUIET || !d || noPay()) return ''; var s = shop(), T = s && s.toto, LB = LBY, nx = ybpNext(d); if (!cfg().pred && !(T && T.pre && !T.done)) return '';   // Fable: an open slip stays visible with 예측 off
    var hd = function (t) { return '<div class="fpt-hd"><b class="ybet" title="YagoBet · Y코인으로 다른 경기 결과 맞히기 (진짜 돈 아님)">Yago<span>Bet</span></b><small>' + t + '</small></div>'; };
    var nm = ttNm(((T && T.legs) || []).reduce(function (o, l) { return o.concat([l.h, l.a]); }, []));
    var row = function (l, done) { var st = l.r === 'w' ? '✅' : l.r === 'l' ? '❌' : l.r === 'v' ? '➖' : done ? '⏹' : '⏳'; return '<div class="fpt-sl"><span>' + st + ' ' + nm(l.h) + ' <i>' + (l.sc || 'vs') + '</i> ' + nm(l.a) + ' · <b>' + LB[l.k] + '</b></span><em>×' + l.o.toFixed(2) + '</em></div>'; };
    var G0 = nx && ybpOpen(d) ? ybpGamesD(d) : [], many0 = {}; G0.forEach(function (g) { many0[g.d] = 1; }); many0 = Object.keys(many0).length > 1;
    if (T && T.pre && (!T.done || (T.res !== 'x' && ybpDay(ttDay()) - ybpDay(T.pre) <= 3 * 864e5 && (G0.length < 2 || T.pre === nx.date)))) {   // the slip I placed (its result stays a few days, until the next round can be picked)
      var pend = ybpPend(T), cx = ybpCanX(d, T);
      var res = T.done ? (T.res === 'w' ? '적중! +' + won(T.win) : T.res === 'c' ? '💸 조기 정산 · ' + won(T.co) + ' 받음' : T.res === 'v' ? '결과를 못 읽었어요' + (T.free ? '' : ' · 건 코인은 돌려받았어요') : '빗나감')
        : pend && nx && nx.date === T.pre ? '우리 경기가 시작되면 팬 채팅에서 점수가 같이 나와요' + (cx ? '' : ' · 경기 날이 시작돼 취소는 끝났어요') : '진행 중 · 다른 경기 결과를 기다려요';
      return '<div class="card gmd-c ybp"><div class="fpt-box">' + hd('미리 건 장 · ' + T.legs.length + '경기 · ×' + T.odds.toFixed(2) + ' · ' + (T.free ? '🎁 무료 ' : '') + won(T.amt) + (T.done ? '' : ' · 맞히면 +' + won(Math.min(Math.round(T.amt * (T.odds - 1) / 1000) * 1000, ttSeaLeft(s, T.sea))))) + T.legs.map(function (l) { return row(l, T.done); }).join('')
        + '<div class="fpt-res' + (T.done && T.res === 'w' ? ' hit' : '') + '">' + res + '</div>' + (cx ? '<button type="button" class="fpt-x" data-ybpx="1">취소 · 킥오프 전이라 ' + (T.free ? '무료 한 장도 돌아와요' : won(T.amt) + ' 다 돌려받아요') + '</button>' : '') + '</div></div>';
    }
    if (!nx || !ybpOpen(d)) return ''; var G = G0; if (G.length < 2) return '';
    if (T && !T.done) return '<div class="card gmd-c ybp"><div class="fpt-box">' + hd('이번 라운드 미리 걸기 · 지금 진행 중인 장이 끝나면 걸 수 있어요') + '</div></div>';
    Object.keys(YBP.p).forEach(function (k) { if (!G.some(function (g) { return g.key === k; })) delete YBP.p[k]; }); var keys = Object.keys(YBP.p), legs = [];
    G.forEach(function (g) { if (YBP.p[g.key] != null) legs.push({ o: g.o[YBP.p[g.key]] }); });
    var days = {}; G.forEach(function (g) { days[g.d] = 1; }); var many = Object.keys(days).length > 1, WD = '일월화수목금토', dd = function (x) { var p = String(x).split('-'), w = new Date(+p[0], +p[1] - 1, +p[2]).getDay(); return +p[1] + '/' + +p[2] + ' (' + WD[w] + ')'; }, nm2 = ttNm(G.reduce(function (o, g) { return o.concat([g.h, g.a]); }, [])), lastD = '';
    var list = G.map(function (g) { var pk = YBP.p[g.key], full = keys.length >= TT_MAX && pk == null, dh = many && g.d !== lastD ? '<div class="ybp-day">' + dd(g.d) + '</div>' : ''; lastD = g.d;   // Fable: one date line a day
      return dh + '<div class="fpt-fx' + (full ? ' dim' : '') + '"><span class="fpt-t">' + ybTagH(g) + nm2(g.h) + '<em>' + (g.hp ? g.hp + '위' : '') + '</em> <i>vs</i> ' + nm2(g.a) + '<em>' + (g.ap ? g.ap + '위' : '') + '</em>' + ybPopH(g) + '</span><span class="fpt-oc">' + g.o.map(function (o, k) { return '<button type="button" class="' + (pk === k ? 'on' : '') + '" data-ybpp="' + esc(g.key) + '#' + k + '"' + (full ? ' disabled' : '') + '>' + LB[k] + ybMark(g, k) + '</button>'; }).join('') + '</span></div>'; }).join('');
    var cap = ybCap(), od = ttOdds(legs), left = s ? ttSeaLeft(s) : 0, fok = s && ttFreeOk(s); if (YBP.free && !fok) { YBP.free = 0; YBP.amt = 0; }
    var ok = legs.length >= 2 && YBP.amt > 0 && (YBP.free || YBP.amt <= cap) && left > 0;
    var chips = (fok ? '<button type="button" class="fp-a fpt-fr' + (YBP.free ? ' on' : '') + '" data-ybpa="free" title="' + (ttFreeWk(s) ? '일주일(게임 날짜)에 한 장' : '🛟 하나 빗나가도 · 4경기 중 하나만 틀려서 받은 장') + ' · 코인을 안 써요">' + (ttFreeWk(s) ? '🎁' : '🛟') + ' 무료 ' + won(TT_FREE) + (ybFxN(s) > (ttFreeWk(s) ? 0 : 1) ? ' <small>+' + (ybFxN(s) - (ttFreeWk(s) ? 0 : 1)) + '</small>' : '') + '</button>' : '') + ybChips().map(function (v) { return '<button type="button" class="fp-a' + (YBP.amt === v && !YBP.free ? ' on' : '') + '" data-ybpa="' + v + '">' + (v === cap ? '최대 ' : '') + won(v) + '</button>'; }).join('');
    return '<div class="card gmd-c ybp"><div class="fpt-box">' + hd('이번 라운드 미리 걸기 · ' + G.length + '경기 중 2~' + Math.min(TT_MAX, G.length) + '개 · 우리 경기 킥오프 전까지') + '<div class="fpt-ls">' + list + '</div>'
      + (legs.length >= 2 ? '<div class="fpt-tot"><span>' + legs.length + '경기 합친 배당' + (od >= TT_ODD ? ' <small>(최대 · 더 담아도 같아요)</small>' : '') + '</span><b>×' + od.toFixed(2) + '</b></div>' : '<div class="fpt-tot"><span>2경기 이상 고르면 배당이 곱해져요</span></div>')
      + '<div class="fp-am"><span>걸 금액 <small>보유 ' + won(shWallet()) + ' · ' + ybCapTx() + ' · ' + (many0 ? '고른 경기 날이 되기 전까지' : '킥오프 전까지') + ' 취소할 수 있어요</small></span><div>' + chips + '</div></div>'
      + '<button type="button" class="primary fp-go" data-ybpgo="1"' + (ok ? '' : ' disabled') + '>' + (ok ? '🎫 ' + (YBP.free ? '🎁 무료 한 장 ' : won(YBP.amt) + ' ') + '미리 걸기 · 맞히면 +' + won(Math.min(Math.round(YBP.amt * (od - 1) / 1000) * 1000, left)) : legs.length < 2 ? '경기를 골라 주세요' : !left ? '이번 시즌 YagoBet 상금을 다 받았어요' : '금액을 골라 주세요') + '</button></div></div>';
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-ybpp],[data-ybpa],[data-ybpgo],[data-ybpx]') : null; if (!t || t.disabled) return; e.preventDefault();
    try { fcSync(Y.state && Y.state.data); } catch (er) { }
    if (t.hasAttribute('data-ybpp')) { var v = t.getAttribute('data-ybpp'), i = v.lastIndexOf('#'), key = v.slice(0, i), k = +v.slice(i + 1); if (YBP.p[key] === k) delete YBP.p[key]; else if (YBP.p[key] != null || Object.keys(YBP.p).length < TT_MAX) YBP.p[key] = k; }
    else if (t.hasAttribute('data-ybpa')) { var av = t.getAttribute('data-ybpa'); YBP.free = av === 'free' ? 1 : 0; YBP.amt = av === 'free' ? TT_FREE : +av; }
    else if (t.hasAttribute('data-ybpgo')) ybpPlace();
    else if (t.hasAttribute('data-ybpx')) ybpCancel();
    var box = t.closest('.ybp'); if (box) { var h = ''; try { h = ybpHtml(Y.state && Y.state.data); } catch (er) { } var w = document.createElement('div'); w.innerHTML = h; if (w.firstChild) box.replaceWith(w.firstChild); else box.remove(); }
  }, true);
  // ══ YagoBet 6.0.9 (6 thread ask, jacob OK 12-11 20:59 KST): 내 기록 · 읽기 통로 (코인샵 액자·손익) · 조기 정산 · 이변 경보 · 주간 무료 한 장 ·
  // 도장 (no coins) · 적중 영수증 PNG. Virtual Y코인 only, never real money. The match-side voices are mod-fcplus (YG.fcBet), this keeps the numbers.
  var TT_FREE = 10000, TT_CO = 0.85, LBY = ['홈승', '무', '원정승'];
  function ttKey(q) { return String(q.id) + '|' + (q.at || 0); }
  function ttLogPut(s, T) { try { var LG = s.ttLog = s.ttLog || [], lid = ttKey(T); if (LG.some(function (q) { return q && ttKey(q) === lid; })) return;
      var e = { id: T.id, sea: T.sea, at: T.at || 0, n: T.legs.length, legs: T.legs.map(function (l) { return { h: l.h, a: l.a, k: l.k, o: l.o, r: l.r, sc: l.sc }; }), odds: T.odds, amt: T.amt, win: T.win || 0, res: T.res };
      if (T.free) e.free = 1; if (T.co) e.co = T.co; LG.unshift(e); if (LG.length > 100) LG.length = 100; } catch (e2) { } }
  function ttLost(q) { return q.free ? 0 : q.res === 'l' ? q.amt || 0 : q.res === 'c' ? Math.max(0, (q.amt || 0) - (q.co || 0)) : 0; }
  function ttSea(s, sea) { var o = { sea: sea, slips: 0, hits: 0, staked: 0, won: 0, net: 0, best: 0 }; ((s && s.ttLog) || []).forEach(function (q) { if (!q || q.sea !== sea || !/^[wlc]$/.test(q.res)) return;
      o.slips++; if (q.res === 'w') { o.hits++; o.best = Math.max(o.best, q.odds || 0); } if (!q.free) o.staked += q.amt || 0; o.won += q.win || 0; o.net += (q.win || 0) - ttLost(q); });
    ['staked', 'won', 'net'].forEach(function (k) { o[k] = Math.round(o[k] / CUR.per); }); return o; }
  function ttDay() { var d = (Y.state && Y.state.data) || {}; return String(d.gameDate || d.date || '').slice(0, 10); }
  // one a game week, per career (Fable: a shop shared by two careers must not hand one out at every switch)
  function ttCk() { try { var d = Y.state && Y.state.data; return d && Y.careerKey ? String(Y.careerKey(d, 'ttfree') || '_') : '_'; } catch (e) { return '_'; } }
  function ttFreeGet(s) { var F = s.ttFree; return F && typeof F === 'object' ? F[ttCk()] || '' : ''; }   // an old string (yb-v1 dev) is simply dropped
  function ttFreeSet(s, v) { if (!s.ttFree || typeof s.ttFree !== 'object') s.ttFree = {}; if (v) s.ttFree[ttCk()] = v; else delete s.ttFree[ttCk()]; }
  // 🛟 하나 빗나가도 (yb-up-v1 C1): a paid slip of 4 games with exactly one miss gives a free slip (≤3 kept, per career). Used after the weekly one.
  function ybFxN(s) { var F = s && s.ybFx; return F && typeof F === 'object' ? +F[ttCk()] || 0 : 0; }
  function ybFxAdd(s, n) { if (!s.ybFx || typeof s.ybFx !== 'object') s.ybFx = {}; var k = ttCk(), v = (+s.ybFx[k] || 0) + n; if (v > 0) s.ybFx[k] = Math.min(3, v); else delete s.ybFx[k]; }
  function ttFreeOk(s) { return ttFreeWk(s) || ybFxN(s) > 0; }
  function ttFreeTake(s, T) { T.free = 1; if (ttFreeWk(s)) { T.fdo = ttFreeGet(s); ttFreeSet(s, T.fd = ttDay()); } else { T.fv = 1; ybFxAdd(s, -1); } }
  function ttFreeBack(s, T) { if (T.fv) ybFxAdd(s, 1); else ttFreeSet(s, T.fdo || ''); }
  function ttFreeWk(s) { var t = ttDay(); if (!t) return false; var f = ttFreeGet(s); if (!f) return true; var a = Date.parse(f), b = Date.parse(t); return !(a > 0 && b > 0) || b - a >= 7 * 864e5 || b < a - 30 * 864e5; }   // a month earlier = a new career on the same key
  function ttMin(t) { var m = /^(\d{1,3})(\+\d+)?['′]?$/.exec(String(t == null ? '' : t).trim()); return m ? +m[1] : 0; }
  // the chance a leg still comes in, from its score and minute (its own minute when FM gives one, else ours: same-day games kick off together)
  function ttLegP(l, mn) { var p0 = Math.min(0.95, 0.92 / l.o), t = Math.max(0, Math.min(1, (mn || 0) / 90)); if (!l.sc) return p0;
    var q = l.sc.split('-'), h = +q[0] || 0, a = +q[1] || 0, rk = h > a ? 0 : h === a ? 1 : 2, df = Math.abs(h - a);
    if (rk === l.k) return Math.min(0.97, p0 + (1 - p0) * t * (l.k === 1 ? 0.7 : df >= 2 ? 0.95 : 0.8));   // it is happening now
    if (!df) return p0 * Math.pow(1 - t, 1.5);   // level, I picked a winner: time running out (Fable: 0-0 at 88' is near 0)
    return Math.max(0.02, p0 * (1 - t) * (l.k === 1 ? (df >= 2 ? 0.3 : 0.75) : df >= 2 ? 0.35 : 0.6)); }   // the wrong side leads
  function ttCoVal(T) { if (!T || T.done || T.free || !C || C.id !== T.id || C.rep || noPay()) return 0; if (T.legs.some(function (l) { return l.r === 'l'; })) return 0;
    if ((TIMER && !LEAD) || IS_OV && !LEAD) return 0;   // Fable: only the window that keeps the jar pays into it
    var our = (C.snap && C.snap.min) || 0; if (our < 15 || our > 80 || C.over) return 0; if (!T.legs.some(function (l) { return l.r || l.sc; })) return 0;
    var v = T.amt; T.legs.forEach(function (l) { if (l.r === 'w') v *= l.o; else if (!l.r) v *= ttLegP(l, l.mn || our) * l.o; });
    var s = shop(); v = Math.min(v * TT_CO, T.amt * T.odds * 0.95); v = Math.round(v / 1000) * 1000; return v >= 1000 ? v : 0; }
  function ttSig(T) { return T ? T.legs.map(function (l) { return (l.r || '') + l.sc; }).join(',') : ''; }
  function ttCashOut() { shMerge(); try { ttTick(Y.state && Y.state.data); } catch (e) { } var s = shop(), T = ttMine(), v = ttCoVal(T); if (!s || !T || !v) return;
    if (C.coSig !== ttSig(T)) { C.coArm = Date.now(); C.coSig = ttSig(T); C.coChg = 1; setTimeout(paint, 6100); return; }   // Fable: a goal since the first press → show the new value, press again
    T.done = 1; T.res = 'c'; T.co = v; T.odds = ttOdds(T.legs); T.hits = T.legs.filter(function (l) { return l.r === 'w'; }).length;
    var back = Math.min(v, T.amt), w = Math.max(0, v - T.amt); s.spent = Math.max(0, s.spent - back); T.win = w;
    if (w) { s.ttW = s.ttW || {}; s.ttW[T.sea] = (s.ttW[T.sea] || 0) + w; ybPay(s, w); }
    ttLogPut(s, T); s.rev = Date.now(); ttAfter(s, T); fcSave(true); ybpFlag();
    var shown = false; try { shown = !!(Y.fcBet && Y.fcBet('cashout', { odds: Math.round(v / T.amt * 100) / 100, coins: Math.round(v / CUR.per) })); } catch (e) { }
    if (!shown) sys('mod', '💸 YagoBet 조기 정산 · ' + won(v) + (w ? ' · +' + won(w) : ''), { raw: 1 }, 300); }
  // 📢 이변 경보: a favourite I picked (×2.2 or less) falls behind — once a leg
  function ttUpset(T, l) { if (l.up || l.k === 1 || !(l.o <= 2.2) || !l.sc) return; var q = l.sc.split('-'), h = +q[0] || 0, a = +q[1] || 0; if (!(l.k === 0 ? a > h : h > a)) return; l.up = 1;
    var shown = false; try { shown = !!(Y.fcBet && Y.fcBet('upset', { home: shortName(l.h), away: shortName(l.a), hs: h, as: a, min: l.mn || 0, legNo: T.legs.indexOf(l) + 1 })); } catch (e) { }
    if (!shown) sys('mod', '📢 이변 · ' + esc(shortName(l.h)) + ' ' + l.sc + ' ' + esc(shortName(l.a)) + ' · 내 YagoBet ' + (T.legs.indexOf(l) + 1) + '번째 경기', { raw: 1 }, 400); }
  // 도장 + the 'yagobi:ybet' event (the coin shop header listens)
  function ttAfter(s, T) { try { window.dispatchEvent(new CustomEvent('yagobi:ybet', { detail: { id: ttKey(T), res: T.res } })); } catch (e) { }
    if (noPay() || T.res === 'x' || T.res === 'v') return; var st = s.ttSt = s.ttSt || { run: 0, hits: 0, best: 0 };
    if (T.res !== 'w') { st.run = 0; return; } st.run++; st.hits++;
    try { if (st.hits === 1) achHidden('ybFirst'); if (T.odds >= 8) achHidden('ybBig'); if (st.run === 3) achHidden('ybRun'); if (st.hits > 1 && T.odds > st.best) achHidden('ybRec'); } catch (e) { }
    st.best = Math.max(st.best || 0, T.odds || 0); }
  function ttSeaEnd(sh, k) { var o = ttSea(sh, k); if (!o.slips) return; sh.ttSE = sh.ttSE || {}; if (sh.ttSE[k]) return; sh.ttSE[k] = 1;
    if (o.slips >= 5 && o.net > 0) try { achHidden('ybPlus'); } catch (e) { }
    try { if (Y.onNote) Y.onNote('🎫', 'YagoBet ' + k + ' 시즌', o.slips + '장 중 ' + o.hits + '장 적중 · 손익 ' + (o.net > 0 ? '+' : '') + o.net.toLocaleString('ko-KR') + ' ' + CUR.name + (o.best ? ' · 최고 ×' + o.best.toFixed(2) : '')); } catch (e) { } }
  // 📒 YagoBet 내 기록 (under 🏆 예측 리그): this season + the whole career, last 10, the teams that paid / hurt
  // ── yb-door-v1 (jacob 12-12 picked the rec: one home + one door + two lines): 매치센터 › 🎫 YagoBet tab holds everything; the top-bar 🎫 jumps there
  //    (during a match: the fan chat 🎯 tab). Dot = something can be bet and not looked at yet (clears once seen), number = open slips. No pop-up, no sound.
  function ybKey(d) { var g = d && (d.next || [])[0]; return g && g.date ? String(g.date).slice(0, 10) : ''; }
  function ybSeen(d) { var k = ybKey(d); if (k) try { localStorage.setItem('yagobi.ybseen', k); } catch (e) { } ybDoor(d); }
  function ybOpenN() { var s = shop(), k = ttCk(), n = 0; if (!s) return 0; if (s.toto && !s.toto.done && s.toto.res !== 'x' && s.toto.res !== 'v') n++; var B = s.ybB && s.ybB[k]; if (B && !B.done) n++; if (s.ybN && s.ybN[k]) n++; return n; }
  function ybDoor(d) {
    var st = document.querySelector('.top .state'), b = document.getElementById('ybDoor'); if (!st) return;
    if (!QUIET || !cfg().pred || noPay()) { if (b && !b.hidden) b.hidden = true; return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'ybDoor'; b.className = 'ghost yb-door'; b.setAttribute('data-ybgo', '1'); b.innerHTML = '🎫<span>YagoBet</span><i class="ybd-dot" hidden></i><b class="ybd-n" hidden></b>';
      var at = document.getElementById('yqBell'); if (!at || at.parentNode !== st) { at = null; ['coachOn', 'pinBtn', 'miniOn', 'refresh', 'winBtns'].some(function (id) { var x = document.getElementById(id); if (x && x.parentNode === st) { at = x; return true; } return false; }); } st.insertBefore(b, at); }   // never right of ─ ☐ ✕ (bell-ins-v2)
    if (b.hidden) b.hidden = false; var n = ybOpenN(), k = ybKey(d), seen = ''; try { seen = localStorage.getItem('yagobi.ybseen') || ''; } catch (e) { }
    var nx = d && (d.next || [])[0], dot = !!(k && seen !== k && nx && nx.league && !n);
    var ne = b.querySelector('.ybd-n'), de = b.querySelector('.ybd-dot'); if (ne.hidden !== !n) ne.hidden = !n; if (ne.textContent !== '' + n) ne.textContent = n; if (de.hidden === dot) de.hidden = !dot;   // written only when changed: a change in the top line makes it measured again
    b.title = 'YagoBet · 우리 경기 · 다른 경기 · 스코어 6 · 기록' + (n ? ' · 진행 중 ' + n + '장' : '') + (dot ? ' · 새로 걸 수 있는 경기가 있어요' : ''); }
  Y.ybGo = function () { var d = Y.state && Y.state.data, lm = d && d.liveMatch && d.liveMatch.match; ybSeen(d); var live = !!(lm && lm.live && !lm.done && C && !C.over && !C.rep);   // Fable: the full-time screen is not 'live'
    if (!live) { try { Y.state.gxView = 'yb'; Y.state.gxFor = '*'; } catch (e) { } }
    var g = document.querySelector('[data-go="game"]'); if (g) g.click(); try { if (Y.rerender) Y.rerender(); } catch (e) { }
    if (live) { setTimeout(function () { var t = document.querySelector('.dk-ltab [data-lcol2="chat"]:not(.on)'); if (t) t.click(); setTimeout(function () { var f = document.querySelector('.card.fc [data-fctab="don"]'); if (f) f.click(); }, 200); }, 200); return; }
    setTimeout(function () { var v = document.getElementById('view-game'); if (!v) return; try { if (Y.state.gxFor === '*') { Y.state.gxView = ''; Y.state.gxFor = ''; } } catch (e) { }
      if (!v.querySelector('[data-gx="yb"]')) {   // Fable: layouts without the tab (just after full time, the pre-hub layouts, a friendly first) get YagoBet on top of the room, closable
        var w = v.querySelector(':scope > .ybfb'); if (!w) { w = document.createElement('div'); w.className = 'ybfb'; v.insertBefore(w, v.firstChild); }
        w.innerHTML = '<div class="ybfb-h"><span class="wm-yb">Yago<i>Bet</i></span><b>우리 경기 · 다른 경기 · 스코어 6 · 기록</b><button type="button" class="ghost" data-ybfbx="1">닫기 ✕</button></div><div class="gx-v gx-yb">' + ybHome(d) + '</div>'; }
      var to = v.querySelector('.ybfb') || v.querySelector('.gx-seg'); if (to && to.scrollIntoView) to.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 150); };
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-ybfbx]') : null; if (!t) return; var w = t.closest('.ybfb'); if (w) w.remove(); });
  document.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-ybgo]') : null; if (!t) return; e.preventDefault(); Y.ybGo(); });
  function ybCardW(h) { return h ? '<div class="card gmd-c ybq ybr">' + h + '</div>' : ''; }
  function ybHome(d) {
    fcSync(d); ybSeen(d);
    if (!cfg().pred) return '<div class="gx-col"><div class="card gmd-c ybq"><h4>🎫 YagoBet이 꺼져 있어요</h4><p class="note">팬 채팅 ⚙ › 승부 예측·YagoBet에서 켤 수 있어요.</p></div></div>';
    var X = Y.mods && Y.mods.ybx; if (!X) { try { Y.loadMod('ybx', function () { try { if (Y.rerender) Y.rerender(); } catch (e) { } }); } catch (e) { } return '<div class="gx-col"><div class="card gmd-c ybq"><p class="note">YagoBet 불러오는 중…</p></div></div>'; }
    var c1 = X.bCard(d) || '<div class="card gmd-c ybq"><h4>🧩 우리 경기</h4><p class="note">다음 리그 경기가 잡히면 여기서 걸어요 (컵 · 친선은 빼요).</p></div>';
    var c2 = ybpHtml(d) + X.s6Card(d), c3 = ybCardW(ybRecHtml()) + ybCardW(X.recHtml ? X.recHtml() : '');
    return '<div class="gx-col">' + c1 + '</div><div class="gx-col">' + (c2 || '<div class="card gmd-c ybq"><p class="note">이번 라운드 다른 경기가 아직 안 보여요.</p></div>') + '</div><div class="gx-col">' + (c3 || '<div class="card gmd-c ybq"><h4>📒 내 기록</h4><p class="note">한 장이라도 끝나면 적중 · 손익이 여기 모여요.</p></div>') + '</div>'; }
  function ybLink(d) { if (!QUIET || !cfg().pred || noPay()) return ''; var n = ybOpenN();
    return '<div class="card gmd-c ybq ybl"><button type="button" class="ybl-b" data-ybgo="1"><span class="wm-yb">Yago<i>Bet</i></span><span>우리 경기 · 다른 경기 · 스코어 6' + (n ? ' · <b>진행 중 ' + n + '장</b>' : '') + '</span><em>열기 →</em></button></div>'; }
  Y.fcYbNext = function (g) {   // yb-res-v1 + yb-door-v1: one YagoBet line on the result card: this match's slips (hit / miss / coins) + the next round's door (same words after a win or a loss)
    try { var d = Y.state && Y.state.data; if (!QUIET || !cfg().pred || !g || !g.date) return ''; var day = String(g.date).slice(0, 10), s = shop(), bits = [], X = Y.mods && Y.mods.ybx;
      var sb = function (ic, t, res, win, o) { return '<span class="yr-' + res + '">' + ic + ' ' + esc(t) + (o ? ' <small>×' + (+o).toFixed(2) + '</small>' : '') + ' · ' + (res === 'w' ? '<b>적중 +' + won(win) + '</b>' : res === 'v' ? '돌려받음' : res === 'o' ? '정산 중' : '빗나감') + '</span>'; };
      if (X && X.resFor) X.resFor(g).forEach(function (r) { bits.push(sb(r.ic, r.t, r.res, r.win, r.o)); });
      var T = s && s.toto; if (T && T.res !== 'x' && String(T.id || '').replace(/^pre\|/, '').slice(0, 10) === day) bits.push(sb('🗓', '다른 경기 ' + (T.legs || []).length + '개' + (T.done && T.res === 'l' ? ' · ' + (T.hits || 0) + '/' + (T.legs || []).length : ''), T.done ? T.res : 'o', T.win || 0, T.odds));
      var nx = d && (d.next || [])[0], door = !noPay() && nx && nx.league ? '<button type="button" class="ghost" data-ybgo="1">' + (bits.length ? '다음 라운드 배당 열렸어요 →' : '다음 경기 YagoBet 보기 →') + '</button>' : '';
      if (!bits.length && !door) return '';
      return '<div class="mr-ybn' + (bits.length ? '' : ' ybn0') + '"><span class="wm-yb">Yago<i>Bet</i></span>' + (bits.length ? '<span class="ybr-l">' + bits.join('') + '</span>' : '') + door + '</div>'; } catch (e) { return ''; } };
  function ybRecHtml() { if (!cfg().pred) return ''; var s = shop(), L = (s && s.ttLog || []).filter(function (q) { return q && /^[wlc]$/.test(q.res); }); if (!L.length) return '';
    if (L.length < 3) return '';   // Fable: an almost empty card after one slip only crowds the tab
    var S = ttSea(s, potCur()), lw = 0, ll = 0, run = 0, best = 0, tm = {}, net = 0;
    for (var i = 0; i < L.length && (L[i].res === 'w'); i++) run++;
    L.forEach(function (q) { net += (q.win || 0) - ttLost(q); if (q.res === 'w') best = Math.max(best, q.odds || 0); (q.legs || []).forEach(function (l) { if (l.r === 'w') lw++; else if (l.r === 'l') ll++; if (l.k === 1 || (l.r !== 'w' && l.r !== 'l')) return; var n = l.k === 0 ? l.h : l.a, x = tm[n] = tm[n] || [0, 0]; x[l.r === 'w' ? 0 : 1]++; }); });
    var tk = Object.keys(tm), bt = tk.filter(function (n) { return tm[n][0] >= 2; }).sort(function (a, b) { return tm[b][0] - tm[a][0] || tm[a][1] - tm[b][1]; })[0], wt = tk.filter(function (n) { return tm[n][1] >= 2; }).sort(function (a, b) { return tm[b][1] - tm[a][1] || tm[a][0] - tm[b][0]; })[0];
    var hits = L.filter(function (q) { return q.res === 'w'; }).length, sg = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString('ko-KR'); }, nc = Math.round(net / CUR.per);
    var dots = L.slice(0, 10).map(function (q) { return '<i class="yb-d ' + q.res + '" title="' + esc(q.n + '경기 ×' + (q.odds || 1).toFixed(2) + ' · ' + (q.res === 'w' ? '적중' : q.res === 'c' ? '조기 정산' : '빗나감')) + '"></i>'; }).join('');
    var past = C && C.ybAll ? Object.keys(L.reduce(function (o, q) { o[q.sea] = 1; return o; }, {})).filter(function (k) { return k !== S.sea; }).slice(0, 6).map(function (k) { var o = ttSea(s, k); return '<div class="yb-r"><span>' + esc(k) + '</span><b>' + o.hits + '/' + o.slips + ' · ' + sg(o.net) + '</b></div>'; }).join('') : '';
    return '<div class="yb-box"><div class="fpl-hd"><b>📒 YagoBet 내 기록</b><small>' + esc(S.sea) + ' · ' + S.hits + '/' + S.slips + '장 적중 · 손익 ' + sg(S.net) + '</small></div>'
      + '<div class="yb-k"><span>커리어 적중<b>' + hits + '/' + L.length + '</b></span><span>경기 적중률<b>' + (lw + ll ? Math.round(lw / (lw + ll) * 100) : 0) + '%</b></span><span>커리어 손익<b class="' + (nc >= 0 ? 'p' : 'm') + '">' + sg(nc) + '</b></span><span>최고<b>' + (best ? '×' + best.toFixed(2) : '–') + '</b></span>' + (run >= 2 ? '<span>연속<b>' + run + '</b></span>' : '') + '</div>'
      + '<div class="yb-l"><small>최근 ' + Math.min(10, L.length) + '장</small>' + dots + '<small class="yb-lg"><i class="yb-d w"></i>적중 <i class="yb-d c"></i>조기 정산 <i class="yb-d"></i>빗나감</small></div>'
      + (bt || wt ? '<div class="yb-t">' + (bt ? '<span>믿을 팀 <b>' + esc(shortName(bt)) + '</b> ' + tm[bt][0] + '승</span>' : '') + (wt ? '<span>발등 찍은 팀 <b>' + esc(shortName(wt)) + '</b> ' + tm[wt][1] + '번</span>' : '') + '</div>' : '')
      + (L.some(function (q) { return q.sea !== S.sea; }) ? '<button type="button" class="yb-more" data-fcybk="1">' + (C && C.ybAll ? '지난 시즌 접기' : '지난 시즌 보기') + '</button>' + past : '') + '</div>'; }
  // 🧾 적중 영수증: one PNG of a hit slip (canvas, no library), saved with the browser's download — nothing is sent anywhere
  function ttReceipt(key) { try { var s = shop(), q = ((s && s.ttLog) || []).filter(function (x) { return x && ttKey(x) === key; })[0] || ((s && s.ttPin) || {})[key]; if (!q) return;
      var W = 640, rows = q.legs || [], H = 266 + rows.length * 58, cv = document.createElement('canvas'), k = 2; cv.width = W * k; cv.height = H * k; var g = cv.getContext('2d'); g.scale(k, k);
      g.fillStyle = '#f7f3e8'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9c2b0'; var F = 'YgLatin,"Malgun Gothic","Apple SD Gothic Neo","Noto Sans KR",sans-serif';
      for (var z = 0; z < W; z += 16) { g.beginPath(); g.moveTo(z, H); g.lineTo(z + 8, H - 8); g.lineTo(z + 16, H); g.fill(); }
      g.fillStyle = '#1b1b1b'; g.font = 'italic 900 34px ' + F; g.fillText('Yago', 32, 58); var wd = g.measureText('Yago').width; g.fillStyle = '#1f9d55'; g.fillText('Bet', 32 + wd, 58);
      g.fillStyle = '#555'; g.font = '600 15px ' + F; g.fillText('적중 영수증 · ' + String(q.id || '').split('|')[0].slice(0, 10) + ' · ' + (q.sea || ''), 32, 86);
      g.strokeStyle = '#999'; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(32, 104); g.lineTo(W - 32, 104); g.stroke();
      rows.forEach(function (l, i) { var y = 140 + i * 58; g.fillStyle = '#1b1b1b'; g.font = '700 19px ' + F; g.fillText((l.r === 'w' ? '✓ ' : l.r === 'v' ? '– ' : '✗ ') + shortName(l.h) + '  ' + (l.sc || '') + '  ' + shortName(l.a), 32, y);
        g.fillStyle = '#555'; g.font = '600 15px ' + F; g.fillText(LBY[l.k] + ' 맞히기', 52, y + 22); g.textAlign = 'right'; g.fillStyle = '#1b1b1b'; g.font = '800 19px ' + F; g.fillText('×' + (+l.o || 1).toFixed(2), W - 32, y); g.textAlign = 'left'; });
      var y0 = 140 + rows.length * 58; g.beginPath(); g.moveTo(32, y0 - 10); g.lineTo(W - 32, y0 - 10); g.stroke(); g.setLineDash([]);
      g.font = '800 22px ' + F; g.fillText(rows.length + '경기 합친 배당' + ((+q.odds || 0) >= TT_ODD ? ' (최대)' : ''), 32, y0 + 24); g.textAlign = 'right'; g.fillText('×' + (+q.odds || 1).toFixed(2), W - 32, y0 + 24);
      g.fillStyle = '#1f9d55'; g.font = '900 28px ' + F; g.fillText('🏺 +' + Math.round((q.win || 0) / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name, W - 32, y0 + 66); g.textAlign = 'left';
      g.fillStyle = '#777'; g.font = '600 13px ' + F; g.fillText((q.free ? '무료 한 장 · ' : '건 ' + Math.round((q.amt || 0) / CUR.per).toLocaleString('ko-KR') + ' ' + CUR.name + ' · ') + '야고비 가상 코인 (진짜 돈 아님)', 32, y0 + 100);
      var a = document.createElement('a'); a.download = 'YagoBet-' + String(q.id || '').split('|')[0].slice(0, 10) + '.png'; a.href = cv.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); } catch (e) { Y.diag('fanchat', e); } }
  // read API for the coin shop (header 손익, 🧾 적중 슬립 액자): keys are 'id|at'
  Y.ybet = {
    season: function (d, sea) { var s = fcEnsure() && shop(); return ttSea(s, sea || potCur()); },
    log: function () { var s = fcEnsure() && shop(); return ((s && s.ttLog) || []).map(function (q) { return JSON.parse(JSON.stringify(q)); }); },
    slip: function (d, id) { var s = fcEnsure() && shop(); if (!s || !id) return null; id = String(id); var q = (s.ttLog || []).filter(function (x) { return x && (ttKey(x) === id || String(x.id) === id); })[0] || (s.ttPin || {})[id]; return q ? JSON.parse(JSON.stringify(q)) : null; },
    pin: function (id) { var s = fcEnsure() && shop(); if (!s || noPay()) return false; var q = Y.ybet.slip(null, id); if (!q) return false; var P = s.ttPin = s.ttPin || {}, k = ttKey(q); P[k] = q; var ks = Object.keys(P); if (ks.length > 12) ks.sort(function (a, b) { return (P[a].at || 0) - (P[b].at || 0); }).slice(0, ks.length - 12).forEach(function (x) { delete P[x]; }); s.rev = Date.now(); fcSave(true); return true; }
  };
  // 🏆 예측 리그 (E): this season, the manager against eight regulars of the chat; a right score 3, a right result 1. FC.pl per career.
  var PL_N = 8, PL_KIND = ['낙관파', '현실파', '비관파'];
  function plSea() { return potCur(); }
  function plGet() { if (!FC) return null; var sea = plSea(); if (sea === '시즌' && FC.pl) return FC.pl;   /* no season name yet: keep the league as it is */ if (!FC.pl || FC.pl.sea !== sea) { var O = FC.pl; if (O && O.n > 0) { try { var rk = plRank(O), me = rk.filter(function (r) { return r.me; })[0]; FC.plPast = (FC.plPast || []).concat([{ sea: O.sea, rank: me.rank, of: rk.length, p: me.p, n: O.n, top: rk[0].n }]).slice(-10); if (me.rank === 1 && me.g > 0) FC.plCard = { t: O.sea + ' 예측 리그 1위 · ' + me.p + '점', q: '팬 ' + (rk.length - 1) + '명을 이겼어요' }; } catch (e) { } }   /* season over: first place gets the 올해의 예언자 card */
      FC.pl = { sea: sea, m: {}, me: { g: 0, sc: 0, rs: 0, p: 0 }, ids: [], n: 0 }; fcSave(true); } return FC.pl; }
  function plHash(n) { var h = 0; n = String(n); for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0; return Math.abs(h); }
  function plFill(L) { var ks = Object.keys(L.m); if (ks.length >= PL_N || !C) return; var have = {}; ks.forEach(function (k) { have[k] = 1; });
    var cand = Object.keys((FC && FC.fans) || {}).filter(function (k) { var f = FC.fans[k]; return f && !have[k] && C.roster.some(function (w) { return w.nick === k && !w.staff && w.per !== 'rival' && w.per !== 'troll'; }); }).sort(function (a, b) { return (FC.fans[b].xp || 0) - (FC.fans[a].xp || 0); });
    C.roster.forEach(function (w) { if (!w.staff && !w.cc && /^(jjin|stat|old|crowd|prophet|tac|capo)$/.test(w.per) && !have[w.nick] && cand.indexOf(w.nick) < 0) cand.push(w.nick); });
    for (var i = 0; i < cand.length && Object.keys(L.m).length < PL_N; i++) L.m[cand[i]] = { g: 0, sc: 0, rs: 0, p: 0, k: plHash(cand[i]) % 3 }; }
  function plGuess(k, pW) { var r = function () { return (Math.random() - 0.5) * 1.3; }, cl = function (v) { return Math.max(0, Math.min(4, Math.round(v))); };
    return [cl(1.25 + (pW - 0.42) * 2.4 + [0.6, 0, -0.5][k] + r()), cl(1.0 - (pW - 0.42) * 1.8 + [-0.4, 0, 0.5][k] + r())]; }
  function plRank(L) { var rows = [{ n: '감독 (나)', me: 1, g: L.me.g, sc: L.me.sc, rs: L.me.rs, p: L.me.p }].concat(Object.keys(L.m).map(function (k) { var x = L.m[k]; return { n: k, g: x.g, sc: x.sc, rs: x.rs, p: x.p, k: x.k }; }));
    rows.sort(function (a, b) { return b.p - a.p || b.sc - a.sc || b.rs - a.rs || (b.me ? 1 : 0) - (a.me ? 1 : 0); }); rows.forEach(function (r, i) { r.rank = i ? (r.p === rows[i - 1].p && r.sc === rows[i - 1].sc && r.rs === rows[i - 1].rs ? rows[i - 1].rank : i + 1) : 1; }); return rows; }
  function plKick() { var L = plGet(); if (!L || !C || C.rep) return null; plFill(L); if (FC.plCard) { var pc = FC.plCard; FC.plCard = null; try { cardAdd('oracle', '🏆', '올해의 예언자', pc.t, pc.q); } catch (e) { } }   /* the season-end card waits for the next match (cardAdd needs one) */ if (!L.cur || L.cur.id !== C.id) { var pW = econPW(), g = {}; Object.keys(L.m).forEach(function (k) { g[k] = plGuess(L.m[k].k, pW); }); L.cur = { id: C.id, g: g }; fcSave(true); } return L; }
  function plCan() { if (!cfg().pred || !C || C.rep || noPay()) return false; try { var P = predInfo(); return !!(P && !P.fr); } catch (e) { return false; } }
  function plSettle(sn, b) { var L = plGet(); if (!L || !plCan() || !L.cur || L.cur.id !== C.id || L.ids.indexOf(C.id) >= 0 || C.rep) return; L.ids.push(C.id); if (L.ids.length > 80) L.ids.shift();
    var before = plRank(L), res = dpRes([sn.us, sn.ts]), pts = function (g) { return !g ? 0 : g[0] === sn.us && g[1] === sn.ts ? 3 : dpRes(g) === res ? 1 : 0; };
    Object.keys(L.cur.g).forEach(function (k) { var x = L.m[k]; if (!x) return; var p = pts(L.cur.g[k]); x.g++; x.p += p; if (p === 3) x.sc++; else if (p === 1) x.rs++; });
    var mp = 0; if (b) { mp = b.sc ? pts(b.sc) : b.pick === res ? 1 : 0; L.me.g++; L.me.p += mp; if (mp === 3) L.me.sc++; else if (mp === 1) L.me.rs++; }
    L.n = (L.n || 0) + 1; var after = plRank(L), r0 = before.filter(function (r) { return r.me; })[0], r1 = after.filter(function (r) { return r.me; })[0];
    C.plRes = { mp: mp, bet: !!b, r0: r0.rank, r1: r1.rank, top: after[0].me ? (after[1] || {}).n : after[0].n, topMe: after[0].me ? 1 : 0, gap: after[0].p - r1.p }; evGo('plEnd', C.plRes); }
  function plHtml() { if (!cfg().pred) return ''; var L = plGet(); if (!L) return ''; plFill(L); var rk = plRank(L); if (!rk.length) return '';
    var gs = L.cur && C && L.cur.id === C.id ? L.cur.g : null, today = gs ? Object.keys(gs).slice(0, 3).map(function (k) { return '<span>' + esc(k) + ' <b>' + gs[k][0] + '-' + gs[k][1] + '</b></span>'; }).join('') : '';
    var show = rk.slice(0, 6), mine = rk.filter(function (r) { return r.me; })[0]; if (mine && show.indexOf(mine) < 0) show.push(mine); if (!(L.n > 0)) return '<div class="fpl-box"><div class="fpl-hd"><b>🏆 예측 리그</b><small>' + esc(L.sea) + ' · 스코어 3점 · 결과 1점</small></div>' + (today ? '<div class="fpl-today"><i>오늘 팬 예측</i>' + today + '</div>' : '') + '<p class="fpl-empty">첫 경기가 끝나면 순위가 생겨요. 감독님과 단골 팬 ' + Object.keys(L.m).length + '명이 시즌 내내 겨뤄요.</p></div>';
    return '<div class="fpl-box"><div class="fpl-hd"><b>🏆 예측 리그</b><small>' + esc(L.sea) + ' · 스코어 3점 · 결과 1점 · ' + (L.n || 0) + '경기</small></div>'
      + (today ? '<div class="fpl-today"><i>오늘 팬 예측</i>' + today + '</div>' : '')
      + '<table class="fpl-tbl"><tr><th>#</th><th>이름</th><th>경기</th><th>스코어</th><th>결과</th><th>점수</th></tr>' + show.map(function (r) { return '<tr' + (r.me ? ' class="fpl-me"' : '') + '><td>' + r.rank + '</td><td class="fpl-nm">' + esc(r.n) + (r.k != null ? ' <small>' + PL_KIND[r.k] + '</small>' : '') + '</td><td>' + r.g + '</td><td>' + r.sc + '</td><td>' + r.rs + '</td><td class="fpl-pts">' + r.p + '</td></tr>'; }).join('') + '</table></div>'; }
  // mr-coin-v1 (jacob 12-11 "경기끝나고 나오는곳에 코인들어오는것도"): one quiet line on the result card: 후원 count, the prediction, and what went into
  // the 🏺 season jar (shown as what will be paid, the same half as potDue). Nothing when the match left nothing; no pop-up, no wallet change.
  Y.fcCoinLine = function (g) {
    try { if (!QUIET || !g || !g.date) return ''; var s = shop(), L = s && s.last; if (!L || !L.id || L.rp || String(L.id).split('|')[0].slice(0, 10) !== String(g.date).slice(0, 10) || (g.gf != null && L.sc && L.sc !== g.gf + '-' + g.ga)) return '';
      var TW = s.toto && s.toto.id === L.id && s.toto.res === 'w' ? s.toto.win || 0 : 0, v2 = L.v === 2, add = Math.round(((v2 ? (L.pa || 0) : 0) + (L.pr && L.pr.w || 0) * POT_K + TW) / 1000) * 1000, jar = Math.round((L.pa || 0) * (v2 ? 0.5 : 1) * POT_K / 1000) * 1000, bits = [];   // coin-bal-v1: match pay now + the jar's season bonus · yb-nolimit-v1: 예측 · YagoBet wins went to the wallet too
      var CF = cfg();
      if (L.dq && CF.don) bits.push('<span' + (L.dqs ? ' title="경기 보너스 안에 들어 있어요"' : '') + '>🪙 후원 <b>' + (L.dqc || L.dq) + '번</b>' + (L.dqs ? ' · 🪙 ' + wonN(L.dqs) : '') + '</span>'); if (L.dqk && CF.don) bits.push('<span class="mrc-k">👑 후원왕 <b>' + esc(L.dqk) + '</b></span>'); if (L.dqp && CF.don) bits.push('<span>🎯 공약 달성</span>');
      // yb-res-v1: the YagoBet slip moved into its own line above (Y.fcYbNext)
      if (L.pr && CF.pred) bits.push('<span>🎯 ' + (L.pr.h ? '<b>' + (L.pr.x ? '스코어 적중' : '예측 적중') + '</b>' : '예측 빗나감') + '</span>');
      if (add > 0) bits.push('<span class="mrc-pay" title="지갑에 바로 들어왔어요">💰 <b>+' + won(add) + '</b></span>'); if (L.gd) bits.push('<span>' + esc(L.gd.n + ' ' + L.gd.k) + (L.gd.end ? ' 다 팔았어요' : '') + ' <b>+' + won(L.gd.v * CUR.per) + '</b></span>'); if (jar > 0) bits.push('<span class="mrc-jar" title="시즌이 끝나면 보너스로 지갑에 들어와요">🏺 +' + won(jar) + '<i class="mrc-s">시즌 끝에 받아요 · 모인 ' + wonN(potDue()) + '</i></span>');
      return bits.length ? '<div class="mr-coin">' + bits.join('') + '</div>' : '';
    } catch (e) { return ''; }
  };
  Y.fcPredLeague = function () { try { var L = plGet(); if (!L || !(L.n > 0)) return null; var rk = plRank(L), me = rk.filter(function (r) { return r.me; })[0], s = shop(), bl = (s && s.betLog || []).filter(function (x) { return x && x.q; }); return { sea: L.sea, n: L.n, rank: me.rank, of: rk.length, p: me.p, sc: me.sc, rs: me.rs, g: me.g, top: rk[0].n, bets: bl.length, hits: bl.filter(function (x) { return x.pick === x.res; }).length }; } catch (e) { return null; } };   // for 기록실 · 결산
  // 후원 한 줄 (D + jacob card ③): a gold line in the chat, no pop-up / sound / coins; a big one also goes to the top window (twice a match at most)
  // don-tick-v1. Absolute deadlines survive a reload and a hand-off between the two windows.
  var TICK_KEY = 'yagobi.fcdonlook', TICK_CLICK = 'yagobi.fctkclick', tickTimer;
  function tickMode() { try { return localStorage.getItem(TICK_KEY) !== 'row'; } catch (e) { return true; } }
  function tickKeepRow(m) { return !m.dq && !m.don && !m.sub && m.sys !== 'dqrel'; }
  function tickText(html) {
    return String(html || '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  }
  function tickAdd(m, job) {
    var now = Date.now(), ms = m.gift ? 45000 : m.sub ? (m.sub === 1 ? 45000 : 30000) : m.yt === 5 ? 180000 : m.dq === 3 ? 90000 : m.dq === 2 ? 60000 : 30000;
    var item = { id: C.mid = (C.mid || 0) + 1, at: now, until: now + ms, nick: m.who.nick, rid: reactionId(job),
      dq: m.dq, yt: m.yt, am: m.am, sub: m.sub, gift: m.gift, text: tickText(m.html) };
    if (m.dq === 3) ST_AT = 0; // Fable 1: only a big one forces the room snapshot; the 2.5 s throttle carries the rest
    tickReset([item].concat(C.tick || []), m.dq === 3 ? { id: item.id, until: now + 6000 } : C.tkOpen);
  }
  function tickReset(items, open) {
    var now = Date.now();
    var live = items.filter(function (x) { return x && x.until > now; }).slice(0, 12);
    if (!C.tick || live.length !== C.tick.length || live.some(function (x, i) { return x.id !== C.tick[i].id || x.at !== C.tick[i].at; })) {
      C.tick = live; C.tkStrip = null;
    }
    tickSelect(open);
  }
  function tickSelect(open) {
    clearTimeout(tickTimer);
    var room = C, next = Infinity, now = Date.now();
    C.tkOpen = null;
    C.tick.forEach(function (x) {
      next = Math.min(next, x.until);
      if (open && x.id === open.id && open.until > now) { C.tkOpen = open; next = Math.min(next, open.until); }
    });
    C.tkDetail = tickDetail();
    C.tkNext = next;
    function wake() {
      if (C !== room) return;
      var left = next - Date.now();
      if (left > 0) { tickTimer = setTimeout(wake, left); return; }
      tickExpire();
      tickRefresh();
    }
    if (next < Infinity) tickTimer = setTimeout(wake, Math.max(0, next - now));
  }
  function tickExpire() {
    var now = Date.now();
    if (!C.tkNext || C.tkNext > now) return;
    if (C.tick.some(function (x) { return x.until <= now; })) tickReset(C.tick, C.tkOpen);
    else tickSelect(null);
  }
  function tickLabel(x) {
    if (x.wait) return x.wait;   // sys-v1 ⑦⑨: a promise that waits, an anniversary
    if (x.gift) return '구독권 ' + x.gift + '개';
    if (x.sub) return x.sub === 1 ? '첫 구독' : '구독 ' + x.sub + '개월';
    return x.am ? wonN(x.am) : '후원';   /* Fable 3: coin icon on the chip already says the unit */
  }
  function tickChip(x) {
    var big = x.dq === 3, label = esc(tickLabel(x)), nick = esc(x.nick);
    return '<button type="button" class="fc-tk' + (x.sub ? ' sub' : big ? ' big' : '') + (x.wait && !x.sub ? ' wait' : '') + '" data-fctk="' + (+x.id) + '" data-at="' + (+x.at) + '" title="' + nick + ' · ' + label + '">'
      + '<i aria-hidden="true">' + (x.sub ? '★' : x.wait ? '⏳' : 'Y') + '</i><span>' + nick + '</span>' + label + (x.hrt ? '<em class="fc-tkh" style="font-style:normal;color:#ff6b81;margin-left:4px">♥</em>' : '')
      + (big ? '<b class="fc-tkbar"><u style="animation-duration:' + (+x.until - x.at) + 'ms"></u></b>' : '') + '</button>';
  }
  // A tab or overlay can mount an existing chip well after its arrival. Resume its bar once.
  document.addEventListener('animationstart', function (e) {
    if (e.animationName !== 'fcTkLeft' || !e.target.getAnimations) return;
    var b = e.target.closest('[data-fctk]');
    if (b) e.target.getAnimations().forEach(function (a) {
      if (a.animationName === 'fcTkLeft') a.currentTime = Math.max(0, Date.now() - +b.getAttribute('data-at'));
    });
  });
  function tickDetail() {
    if (!C.tkOpen) return '';
    var x = C.tick.find(function (t) { return t.id === C.tkOpen.id; });
    if (!x) return '';
    var text = x.wait && !x.sub ? '약속을 걸어 뒀어요' : x.sub ? (x.gift ? '구독 선물 고마워요!' : x.sub === 1 ? '새 구독자님, 환영해요!' : '오래 함께해 줘서 고마워요!') : '“' + x.text + '”';
    return '<div class="fc-tkopen' + (x.sub ? ' sub' : '') + '" data-tkopen="' + (+x.id) + '"><b>' + esc(x.nick) + ' · ' + esc(tickLabel(x) + (x.am && !x.sub && !x.gift ? ' ' + CUR.mark : '')) + '</b> · ' + esc(text) + (x.hrt ? ' · <span style="color:#ff6b81">♥ 감독이 고마워했어요</span>' : !x.wait && !x.sub && sysOn() ? ' · <small>한 번 더 누르면 ♥</small>' : '') + '</div>';
  }
  function tickHtml(ov) {
    if (!C || !C.tick || !C.tick.length) return '';
    tickExpire();
    if (!C.tick.length) return '';
    // Stable siblings let ovFanKids change just the detail without resetting horizontal scroll.
    if (!C.tkStrip || C.tkSum !== C.dqSum) {
      C.tkSum = C.dqSum;
      C.tkStrip = '<div class="fc-tks" role="group" aria-label="후원·구독 알림">' + C.tick.map(tickChip).join('') + '</div>'
        + (C.dqSum ? '<strong class="fc-tksum" title="오늘 후원">오늘 🪙 ' + wonN(C.dqSum) + '</strong>' : '');
    }
    // The host hit-tests header controls only. Give it the strip bounds, leaving the list click-through.
    var zone = ov ? '<span class="fc-tkzone ovf-h" aria-hidden="true"><i class="co-tools"></i></span>' : '';
    return '<div class="fc-tick">' + zone + C.tkStrip + '</div><div class="fc-tkdetail" aria-live="polite">' + C.tkDetail + '</div>';
  }
  function tickPaint(alw) {
    tickExpire();
    var open = C.tkOpen && C.tkOpen.id;
    if (alw.tkRows !== C.tick || alw.tkSum !== C.dqSum) {
      var old = alw.querySelector('.fc-tick'), detail = alw.querySelector('.fc-tkdetail');
      if (old) old.remove();
      if (detail) detail.remove();
      var html = tickHtml();
      if (html) alw.insertAdjacentHTML('afterbegin', html);
      alw.tkRows = C.tick; alw.tkSum = C.dqSum;
    } else if (alw.tkOpen !== open) {
      var slot = alw.querySelector('.fc-tkdetail');
      if (slot) slot.innerHTML = C.tkDetail;
    }
    alw.tkOpen = open;
  }
  function tickRefresh() {
    [].forEach.call(document.querySelectorAll('[data-fc] .fc-alw'), tickPaint);
    FEED_AT = 0; feed();
  }
  function tickSwitch() {
    if (!C) return;
    tickReset([], null);
    if (tickMode()) {
      C.msgs = C.msgs.filter(tickKeepRow);
      C.dqRead = null;
      C.alq = (C.alq || []).filter(function (a) { return !a.sub; });
      C.q = C.q.filter(function (j) {
        if (j.dqThanks === 3) j.tpl = j.tpl.replace(/^🪙 [\d,]+!! | 🪙 [\d,]+/, '');
        return !j.dqThanks || j.dqThanks === 3;
      });
      [].forEach.call(document.querySelectorAll('[data-fc] .fc-rows'), function (r) { r.removeAttribute('data-room'); });
    }
    tickRefresh(); if (LEAD) stSave(true); paint(); setPaint();
  }
  // A passive overlay reads the leader's feed, not its own (possibly stale) room.
  function tickClick(v) {
    if (!C || !v || !C.tick || !C.tick.some(function (x) { return x.id === v.id && x.at === v.at; })) return;
    try { if (LEAD && !v.until && C.tkOpen && C.tkOpen.id === v.id && FC && Y.fcSys && sysOn()) { var hi = C.tick.filter(function (x) { return x.id === v.id; })[0]; if (hi && Y.fcSys.heart(C, FC, hi, sysApi())) { C.tkStrip = null; fcSave(); v = { id: v.id, at: v.at, until: Date.now() + 6000 }; } } } catch (eH) { }   // sys-v1 ⑩: a second press on an open gift = the manager's heart
    tickSelect(v); tickRefresh(); if (LEAD) stSave(true);
  }
  window.addEventListener('storage', function (e) {
    if (e.key === CFG_KEY && C && C.setOpen) setPaint();
    if (e.key === TICK_KEY) tickSwitch();
    if (e.key === TICK_CLICK && e.newValue) try { tickClick(JSON.parse(e.newValue)); } catch (err) { }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fctk]');
    if (!b) return;
    e.preventDefault();
    var id = +b.getAttribute('data-fctk'), slot = b.closest('.fc-tick').nextElementSibling;
    var close = slot && slot.querySelector('[data-tkopen="' + id + '"]');
    var v = { id: id, at: +b.getAttribute('data-at'), until: close ? 0 : Date.now() + 6000 };
    tickClick(v);
    try { localStorage.setItem(TICK_CLICK, JSON.stringify(v)); localStorage.removeItem(TICK_CLICK); } catch (err) { }
  });
  document.addEventListener('wheel', function (e) {
    var list = e.target.closest && e.target.closest('.fc-tks');
    if (!list || e.ctrlKey || e.altKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || list.scrollWidth <= list.clientWidth) return;
    e.preventDefault();
    list.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? list.clientWidth : 1);
  }, { passive: false });

  var DQ_THX_BIG = ['{n}님 🪙 {a} 감사합니다!!', '와 {n}님 🪙 {a}!! 오늘 힘 제대로 받네요', '{n}님 🪙 {a} 진짜 감사해요 ㅠㅠ', '{n}님 🪙 {a}!! 메시지까지 감동이에요', '🪙 {a}!! {n}님 오늘 MVP예요'], DQ_THX_LEG = ['👑 {n}님 레전드 후원 🪙 {a}!! 말이 안 나와요', '{n}님 🪙 {a}... 이 방 역사에 남습니다', '레전드 {n}님!! 🪙 {a} 평생 기억할게요', '👑 {n}님 🪙 {a}!! 다들 박수!!'];   /* dqb2-v1: a big one is thanked with its number */
  var DQ_THX = ['{n}님 감사합니다!!', '{n}님 후원 감사해요 ㅠㅠ', '와 {n}님!! 감사합니다', '{n}님 메시지 잘 읽었어요~', '{n}님 덕분에 힘 나요!!'];
  function dqOk(j) { if (!C || !cfg().don) return false;   /* don-replay-v1 (c18 PC: test-save replays never showed 후원): a replay still shows the gold line, it just pays nothing (dqEmit) */ if (j.ev || j.chain) return (C.dqN || 0) < DQ_MAX + 4;
    if ((C.dqN || 0) >= DQ_MAX) return false; var mo = /^(goal|conc|ft|kick|half)/.test(j.dsit || ''); return mo || Date.now() - (C.dqAt || 0) > 150000; }
  function dqEmit(j) { var now = Date.now(); if (!j.who || (j.who.mutedTill && j.who.mutedTill > now)) return;
    var t = yTier(j.don), q = t >= 4 ? 3 : t >= 3 ? 2 : 1, txt = fill(j.tpl, j.x), msg = { who: j.who, dq: q, html: txt, yt: t, am: Math.max(1000, Math.round(j.don * ECON_K * DQ_K / 1000) * 1000) };   /* dq-num-v1 (jacob 12-12 "채팅에 숫자나오게"): the coins this fan sent, already counted inside the match bonus */
    msg.am = C.settled ? 0 : Math.min(msg.am, dqRoom(), dqOne()); if (msg.am < 1000) msg.am = 0; else msg.am = Math.round(msg.am / 1000) * 1000;   /* Fable r2 D1/D2: after settlement or once half the pay is shown → no number, no big/legend block, plain thanks; one gift ≤ a third of that half */
    var np = noPay() && !j.demo; if (np) msg.am = 0;   // no coins or records on a replay
    if (!msg.am) { if (q === 3) q = 2; if (t > 3) t = 3; msg.dq = q; msg.yt = t; }   /* Fable: no number once the bonus is paid · the chat's coins stay within half a match's pay */
    C.dqSum = (C.dqSum || 0) + msg.am; C.dqC = (C.dqC || 0) + 1;
    if (j.chain && C.dqRel && now - C.dqRel.t0 < 16000) { dqRelAdd(j, msg, t, txt, now); return; }   /* dqb2-v1: the 따라 쏘기 after a big one is one growing line under it */
    if (!j.chain && !j.ev) C.dqRel = q === 3 && (C.dqBig || 0) < DQ_BIG ? { t0: now, id: 0, ns: [], s: 0, n: 0 } : C.dqRel && now - C.dqRel.t0 < 16000 ? C.dqRel : null;   /* only a new big block starts a fresh 묶음; small gifts in between don't cut it (16 s window) */
    if (reactionId(j)) msg.rid = reactionId(j);
    msg.t = C.snap ? C.snap.min : 0; msg.at = now;
    if (tickMode()) tickAdd(msg, j);
    else { msg.id = C.mid = (C.mid || 0) + 1; C.msgs.push(msg); trimMsgs(); C.total++; }
    C.dqN = (C.dqN || 0) + 1; if (!/^(goal|conc|ft|kick|half)/.test(j.dsit || '') && !j.ev && !j.chain) C.dqAt = now;
    var fd = np ? null : fanOf(j.who); if (fd) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; fd.dn = (fd.dn || 0) + 1; if (fd.dn >= 5) msg.rg = fd.dn; fcSave(true); }   /* dqbd-v1: 단골 = 5th gift on */
    C.dons.unshift({ who: j.who.nick, amt: j.don, html: txt, m: msg.t, q: q, am: msg.am, yt: t }); if (C.dons.length > 40) C.dons.pop();
    if (!np) try { var yt0 = t; achAdd('gift', 1); if (yt0 >= 3) achAdd('gold', 1); if (yt0 === 5) { achAdd('leg', 1); if (!j.chain) cardAdd('leg', '👑', j.who.nick, '레전더리 후원', txt); } } catch (e) { }
    if (/^오늘 이기면/.test(String(j.tpl || ''))) { C.evd = C.evd || {}; C.evd.prom = j.who.nick; }
    try { yReact(j); } catch (e) { }
    var bj = C.roster.filter(function (r) { return r.staff === 'bj'; })[0];
    if (q === 3 && !j.chain) {
      C.dqBig = (C.dqBig || 0) + 1;
      if (C.dqBig <= DQ_BIG) {
        var sea = potCur(), n0 = 0; if (FC && !C.rep) { FC.dqS = FC.dqS && FC.dqS.sea === sea ? FC.dqS : { sea: sea, n: 0 }; FC.dqS.n++; n0 = FC.dqS.n; }
        if (!tickMode()) {
          msg.blk = [C.dqBig, n0]; msg.sh = 1;
          var q0 = String(txt).replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); q0 = q0.length > 24 ? q0.slice(0, 23) + '…' : q0;
          C.dqRead = { at: now + 900, until: now + 12900, html: '📌 비서 · <b>' + esc(j.who.nick) + '</b>님 ' + (t === 5 ? '레전드 후원' : '큰 후원') + (msg.am ? ' 🪙 ' + wonN(msg.am) : '') + ', "' + esc(q0) + '"' };
          setTimeout(function () { try { feed(); pxPinPaint(); } catch (e) { } }, 1000); setTimeout(function () { try { feed(); pxPinPaint(); } catch (e) { } }, 13100);
        }
        fcSave(true);
      }
      // A late join's first donation only preloads events. Wait for play to resume.
      if (!Y.fcEvt && C.snap && C.snap.min > 8) C.evWarm = C.snap.min;
      else evGo('bigDon', j);
    }
    if (bj && !j.chain && (tickMode() ? q === 3 : q >= 2 || chance(0.4))) {
      var pool = q === 3 ? (t === 5 ? DQ_THX_LEG : DQ_THX_BIG) : DQ_THX;
      if (tickMode()) {
        pool = pool.map(function (tpl) { return tpl.replace(/^🪙 \{a\}!! | 🪙 \{a\}/, ''); });
        var fresh = pool.filter(function (tpl) {
          var line = tpl.replace(/\{n\}/g, esc(j.who.nick));
          return t2Free(t2Key(fill(line, {}))) && !C.q.some(function (job) { return job.dqThanks && job.tpl === line; });
        });
        if (fresh.length) pool = fresh;
      }
      var thanks = rnd(pool);
      C.q.push({ at: now + 1500, who: bj, tpl: thanks.replace(/\{n\}/g, esc(j.who.nick)).replace(/\{a\}/g, wonN(msg.am)), x: {}, staff: 1, dqThanks: q });
    }
    C.q.sort(function (a, b) { return a.at - b.at; }); feed();
  }
  function dqRelAdd(j, msg, t, txt, now) { var R = C.dqRel, fd = fanOf(j.who); if (!R.id) C.dqN = (C.dqN || 0) + 1; R.n++; R.s += msg.am; if (R.ns.indexOf(j.who.nick) < 0) R.ns.push(j.who.nick);
    if (fd) { fd.don += j.don; fd.xp += Math.round(j.don / 1000) * 3; fcSave(true); } C.dons.unshift({ who: j.who.nick, amt: j.don, html: txt, m: C.snap ? C.snap.min : 0, q: 1, am: msg.am, yt: t }); if (C.dons.length > 40) C.dons.pop(); try { achAdd('gift', 1); } catch (e) { }
    // One quota slot per relay, even when every follower has their own chip.
    if (tickMode()) { tickAdd(msg, j); R.id = R.id || C.mid; try { yReact(j); } catch (e) { } feed(); return; }
    var h = '<i class="dqr-n">×' + R.n + '</i>따라 쏘기 <b>' + R.ns.slice(0, 2).map(esc).join(' · ') + '</b>' + (R.ns.length > 2 ? ' 외 ' + (R.ns.length - 2) : '') + (R.s ? ' · 🪙 +' + wonN(R.s) : ''), m = R.id ? C.msgs.filter(function (x) { return x.id === R.id; })[0] : null;
    if (m) { m.html = h; R.v = (R.v || 0) + 1; } else { m = { sys: 'dqrel', html: h, t: C.snap ? C.snap.min : 0, at: now }; m.id = C.mid = (C.mid || 0) + 1; R.id = m.id; R.v = 1; C.msgs.push(m); trimMsgs(); C.total++; }
    try { yReact(j); } catch (e) { } feed(); }
  function dqRelPaint(rows) { var R = C.dqRel; if (!R || !R.id) return; var el = rows.querySelector('[data-mid="' + R.id + '"]'), m = el && C.msgs.filter(function (x) { return x.id === R.id; })[0]; if (m && el.__v !== R.v) { var w = document.createElement('div'); w.innerHTML = rowHtml(m); var ne = w.firstElementChild; if (ne) { ne.__v = R.v; el.parentNode.replaceChild(ne, el); } } }   /* dqb2-v1: the relay line grows in place */
  /* dqbd-v1 (jacob 12-12 'Abc조합 잘해서 넣어바 다', C 오늘의 후원 판): today's total · top fan, and the fans' 골 공약 pot (mod-fcevt 'plg' opens it; paid only if he scores) */
  var DQ_PGADD = ['나도 {p} 골에 🪙 {a} 보탭니다', '{p} 공약 합류 🪙 {a}', '{p} 넣으면 나도 🪙 {a} 쏜다', '공약 같이 겁니다 🪙 {a}', '{p} 골이면 나도 🪙 {a}', '나도 껴요 🪙 {a} ㅋㅋ'];
  var DQ_PGHIT = ['{p} 공약 터졌다!! 다들 감사합니다!!', '공약 달성!! {p} 최고!!', '{p} 골에 공약 다 같이 터졌어요!!'];
  var DQ_PGCH = ['⚽ {p}! {p}! {p}!', '{p} 공약 성공 ㅋㅋㅋ', '오늘의 주인공 {p}', '공약 걸길 잘했다'];
  function dqOne() { return C.econ && C.econ.T ? Math.round(C.econ.T * ECON_K * 0.5 / 3 / 1000) * 1000 : 1e12; }
  function dqRoom() { var G = C.dqPg && !C.dqPg.done ? C.dqPg.sum : 0; return C.econ && C.econ.T ? Math.round(C.econ.T * ECON_K * 0.5 / 1000) * 1000 - (C.dqSum || 0) - G : 1e12; }
  function dqTop() { var M = {}, best = null; (C.dons || []).forEach(function (x) { if (!x.q) return; M[x.who] = (M[x.who] || 0) + (x.am || 0); if (!best || M[x.who] > M[best]) best = x.who; }); return best ? { n: best, am: M[best] } : null; }
  function dqBoardHtml(ov) { if (!C || !QUIET || !cfg().don) return ''; var L = tickMode() ? [] : (C.dons || []).filter(function (x) { return x.q; }), G = C.dqPg, h = '', PX1 = ov ? ' px pxone' : '';
    if (L.length && C.dqSum) { var tp = dqTop(); h += '<div class="fc-m sys pxpin dqbd' + PX1 + '"><span class="fc-t">🪙 오늘 후원 <b>' + wonN(C.dqSum) + '</b>코인 · ' + (C.dqC || L.length) + '건' + (tp && !ov ? '<em>1위 ' + esc(tp.n) + '</em>' : '') + '</span></div>'; }
    if (G && !G.hidden && (!G.done || Date.now() - G.done < 20000)) { var pc = Math.min(100, Math.round(G.sum / G.goal * 100));
      var st = G.hit ? '달성 · 🪙 ' + wonN(G.sum) + ' · ' + G.fans.length + '명' : G.done ? '불발 · 다음 경기에 다시' : '🪙 ' + wonN(G.sum) + ' / ' + wonN(G.goal) + ' · ' + G.fans.length + '명';
      h += ov ? '<div class="fc-m sys pxpin dqpg px pxone' + (G.hit ? ' hit' : G.done ? ' miss' : '') + '"><span class="fc-t">🎯 ' + esc(G.p) + ' 골 공약 · ' + st + '</span></div>'
        : '<div class="fc-m sys pxpin dqpg' + (G.hit ? ' hit' : G.done ? ' miss' : '') + '"><span class="fc-t"><span class="dqpg-h">🎯 ' + esc(G.p) + ' 골 공약<em>' + st + '</em></span><i class="dqpg-b"><u style="width:' + pc + '%"></u></i>' + (!G.done ? '<small>' + esc(G.p) + ' 골이 나오면 다 같이 쏴요' + (pc >= 100 ? ' · 게이지 가득, 골 나오면 응원가까지' : '') + '</small>' : '') + '</span></div>'; }
    return ov && h.indexOf('dqpg') >= 0 ? h.replace(/<div class="fc-m sys pxpin dqbd">[\s\S]*?<\/div>/, '') : h; }
  function dqPgAmt(k) { return Math.max(1000, Math.round(rnd(k ? [5000, 10000] : [2000, 3000, 5000]) * econScale() * ECON_K * DQ_K / 1000) * 1000); }
  function dqPgOpen(w, p) { if (!C || !QUIET || !cfg().don || C.rep || noPay() || C.settled || C.dqPg || !w || !p) return false; var a0 = Math.min(dqPgAmt(1), dqRoom()); if (a0 < 1000) return false;
    C.dqPg = { p: p, fans: [{ n: w.nick, am: a0 }], sum: a0, goal: a0 * 4, at: Date.now(), done: 0 }; var k = 1 + Math.floor(Math.random() * 3);
    for (var i = 0; i < k; i++) { var c = pickChatter(i % 2 ? 'jjin' : 'crowd'); if (!c || c.nick === w.nick) continue; (function (c, a, ms, G, id) { setTimeout(function () { if (!C || C.id !== id || C.dqPg !== G || G.done) return; C.q.push({ at: Date.now(), who: c, tpl: String(rnd(DQ_PGADD).replace(/\{p\}/g, p).replace(/\{a\}/g, wonN(a))), x: {}, ev: 1, pga: a }); C.q.sort(function (x, y) { return x.at - y.at; }); }, ms); })(c, dqPgAmt(0), (window.__dqPgFast ? 300 + i * 400 : 25000 + i * 30000 + Math.random() * 20000), C.dqPg, C.id); C.dqPg.plan = (C.dqPg.plan || 0) + 1; }   /* fcp B4: never park far-future lines in C.q (a non-empty queue stops the room's small talk) */
    C.q.sort(function (a, b) { return a.at - b.at; }); feed(); return true; }
  function dqPgAdd(who, a) { var G = C.dqPg; if (!G || G.done || !who) return false; a = Math.min(a, dqRoom()); if (a < 1000) return false; var f = G.fans.filter(function (x) { return x.n === who.nick; })[0]; if (f) f.am += a; else G.fans.push({ n: who.nick, am: a }); G.sum += a; return true; }
  function dqPgEnd(hit) { var G = C && C.dqPg; if (!G || G.done) return false; if (hit && (!cfg().don || noPay() || C.rep || C.settled)) hit = 0; G.done = Date.now(); G.hit = hit ? 1 : 0;
    if (hit) { C.dqSum = (C.dqSum || 0) + G.sum; C.dqC = (C.dqC || 0) + G.fans.length; var t = C.snap ? C.snap.min : 0; G.fans.forEach(function (f) { var w = C.roster.filter(function (r) { return r.nick === f.n; })[0], fd = w ? fanOf(w) : null; if (fd) { fd.don += Math.round(f.am / ECON_K / DQ_K); fd.xp += Math.round(f.am / ECON_K / DQ_K / 1000) * 3; } C.dons.unshift({ who: f.n, amt: Math.round(f.am / ECON_K / DQ_K), html: esc(G.p) + ' 골 공약', m: t, q: 1, am: f.am, yt: 2, pg: 1 }); }); if (C.dons.length > 40) C.dons.length = 40; fcSave(true);
      var nm = G.fans.slice(0, 2).map(function (f) { return esc(f.n); }).join(' · ') + (G.fans.length > 2 ? ' 외 ' + (G.fans.length - 2) : '');
      sys('dqpgw', '🎉 공약 달성 · ' + esc(G.p) + ' 골! 팬 ' + G.fans.length + '명이 <b>🪙 ' + wonN(G.sum) + '</b> 쐈어요 (' + nm + ')', { raw: 1 }, 1200);
      var bj = C.roster.filter(function (r) { return r.staff === 'bj'; })[0]; if (bj) C.q.push({ at: Date.now() + 3200, who: bj, tpl: String(rnd(DQ_PGHIT).replace(/\{p\}/g, G.p)), x: {}, staff: 1 });
      var nCh = G.sum >= G.goal ? 3 : 1; for (var i = 0; i < nCh; i++) { var c = pickChatter(i % 2 ? 'jjin' : 'crowd'); if (c) C.q.push({ at: Date.now() + 4800 + i * 1400, who: c, tpl: String((i === 0 && nCh > 1 ? DQ_PGCH[0] : rnd(DQ_PGCH.slice(1))).replace(/\{p\}/g, G.p)), x: {}, ev: 1 }); }
      C.q.sort(function (a, b) { return a.at - b.at; }); }
    feed(); return true; }
  function dqList() { if (!cfg().don) return ''; var L = (C.dons || []).filter(function (x) { return x.q; }); if (!L.length) return '<p class="fc-empty">아직 오늘 후원이 없어요</p>';
    return '<div class="dq-list"><h5>오늘 후원 ' + L.length + '건</h5>' + L.slice(0, 12).map(function (x) { return '<div class="fc-dl"><em>' + x.m + '\'</em><u' + (x.am ? ' class="fc-dc dqt' + (x.yt || x.q) + '"' : '') + '>' + (x.am ? '🪙 ' + wonN(x.am) : '🪙🪙🪙'.slice(0, x.q * 2)) + '</u><b>' + esc(x.who) + '</b><span>' + x.html + '</span></div>'; }).join('') + '</div>'; }
  (function () { if (document.getElementById('fc-dp-css')) return; var st = document.createElement('style'); st.id = 'fc-dp-css'; st.textContent =   // dp-v1
    '.fc-tick,.fc-tkdetail{--tk-bg:#10141a;--tk-face:#302412;--tk-edge:#78572a;--tk-fg:#ffdc92;--tk-big:#412e0f;--tk-gold:#efb14d;--tk-blue:#112942;--tk-line:#396992;--tk-sky:#aedaff;--tk-text:#f1f4f8;min-width:0;max-width:100%;box-sizing:border-box}'
    + '[data-theme="light"] :is(.fc-tick,.fc-tkdetail),body:is(.ysk-ovset-day,.ysk-ovset-paper) #ovFan :is(.fc-tick,.fc-tkdetail){--tk-bg:#f8f7f4;--tk-face:#fff5dd;--tk-edge:#d9b26e;--tk-fg:#704000;--tk-big:#ffebba;--tk-gold:#aa6000;--tk-blue:#e8f4ff;--tk-line:#87b4de;--tk-sky:#144977;--tk-text:#23272d}'
    + '#ovRoot #ovFan .ov-fan.ygcf-skin :is(.fc-tick,.fc-tkdetail){--tk-bg:var(--cf-panel);--tk-face:var(--cf-head);--tk-blue:var(--cf-head);--tk-big:var(--cf-head);--tk-fg:var(--cf-ink);--tk-sky:var(--cf-ink);--tk-text:var(--cf-ink)}'
    + '.fc-tick{display:flex;align-items:center;gap:6px;padding:4px 8px;background:var(--tk-bg);border-bottom:1px solid var(--hair,rgba(128,138,156,.25));font-variant-numeric:tabular-nums}'
    + '.fc-tks{display:flex;align-items:center;gap:5px;padding:2px;flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain}.fc-tks::-webkit-scrollbar{display:none}'
    + '.fc-tick .fc-tks button.fc-tk{appearance:none;display:inline-flex;flex:none;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;margin:0;min-height:24px;max-width:100%;padding:2px 9px 2px 3px;border-radius:999px;background:var(--tk-face);border:1px solid var(--tk-edge);color:var(--tk-fg);font-family:inherit;font-size:12px;font-weight:700;line-height:1.3;letter-spacing:0;white-space:nowrap;text-shadow:none;box-shadow:none;cursor:pointer}'
    + '.fc-tk>span{overflow:hidden;min-width:0;max-width:8em;text-overflow:ellipsis;color:inherit}.fc-tk>i{flex:none;width:18px;height:18px;display:grid;place-items:center;border-radius:50%;background:#efad46;color:#2b1902;font:900 11px/1 Arial,sans-serif}'
    + '.fc-tick .fc-tks button.fc-tk.big{background:var(--tk-big);border-color:var(--tk-gold);box-shadow:0 0 0 1px color-mix(in srgb,var(--tk-gold) 35%,transparent)}'
    + '.fc-tick .fc-tks button.fc-tk.sub{background:var(--tk-blue);border-color:var(--tk-line);color:var(--tk-sky)}.fc-tk.sub>i{background:#65b7fa;color:#092540}'
    + '.fc-tick .fc-tks button.fc-tk:is(:hover,:focus-visible){outline:2px solid currentColor;outline-offset:0}'
    + '.fc-tkbar{display:block;width:30px;flex:0 1 auto;min-width:12px;height:3px;border-radius:3px;overflow:hidden;background:rgba(147,135,107,.45)}.fc-tkbar>u{display:block;height:100%;background:var(--tk-gold);transform-origin:left;animation:fcTkLeft steps(12,end) forwards}@keyframes fcTkLeft{to{transform:scaleX(0)}}#ovFan .fc-tkbar,.ov-rest .fc-tkbar{display:none}@media (prefers-reduced-motion: reduce){.fc-tkbar>u{animation:none}}html.yl-lite .fc-tkbar>u{animation:none}'   /* Fable 1: 12 steps, none over FM */
    + '.fc-tick .fc-tksum{flex:none;margin-left:auto;font-size:12px;line-height:1.4;color:var(--tk-fg);white-space:nowrap}'
    + '.fc-tkopen{margin:5px 8px 0;padding:5px 9px;border:1px solid var(--tk-edge);border-radius:7px;background:var(--tk-face);color:var(--tk-text);font-size:12.5px;line-height:1.45;overflow-wrap:anywhere}.fc-tkopen b{color:var(--tk-fg)}.fc-tkopen.sub{background:var(--tk-blue);border-color:var(--tk-line)}.fc-tkopen.sub b{color:var(--tk-sky)}'
    + '#ovFan .ov-fan .fc-tick{position:relative}#ovRoot #ovFan .fc-tick .fc-tkzone{display:contents!important}#ovRoot #ovFan .fc-tick .fc-tkzone>.co-tools{display:block!important;position:absolute!important;inset:0!important;margin:0!important;width:auto!important;height:auto!important;opacity:0;pointer-events:none}'
    + '#ovFan .ov-fan .ovf-px{min-width:0;flex:none}#ovFan .ov-fan .fc-tick{padding:2px 3px;gap:4px}#ovFan .ov-fan .fc-tks button.fc-tk{min-width:calc((100% - 15px)/4);padding-right:6px;gap:4px;font-size:12px}#ovFan .ov-fan .fc-tkbar{width:20px}'
    + '#ovFan .ov-fan .fc-tkopen{margin:2px 0 3px;padding:2px 6px;white-space:normal;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow-wrap:anywhere}'   /* Fable 5: the message gets two lines */
    + '.fc-set .fc-seg button[data-fcset="donlook"]{flex:1 1 auto;white-space:normal;word-break:keep-all}'
    + '.fc-m.dq{border-radius:6px;padding-left:4px;background:linear-gradient(90deg,rgba(var(--uic3_16_1r, 240, 178, 51), .24),rgba(var(--uic3_16_1r, 240, 178, 51), 0) 85%)}.fc-m.dq.big{box-shadow:inset 0 0 0 1px rgba(var(--uic3_16_1r, 240, 178, 51), .7)}'
    + '.fc-dc{display:inline-block;font-size:.78em;font-weight:800;letter-spacing:-1px;margin-right:5px;padding:0 4px;border-radius:5px;background:var(--uin10, #2b2108);border:1px solid rgba(var(--uic3_16_1r, 242, 178, 51), .75);vertical-align:1px}.fc-dc[class*=dqt]{letter-spacing:0;font-variant-numeric:tabular-nums}.fc-dc.dqt1{background:#2a2216;border-color:#8a6a3a;color:#e0b981}.fc-dc.dqt2{background:#222833;border-color:#a9b6c8;color:#e3ebf6}.fc-dc.dqt3{color:#ffd36b}.fc-dc.dqt4{background:#06261f;border-color:#3fd6a8;color:#8ff0cf}.fc-dc.dqt5{background:#4a1220;border-color:#ffcf5a;color:#ffe08a}.fc-m.dq.dqr1{background:linear-gradient(90deg,rgba(138,106,58,.18),rgba(138,106,58,0) 80%)}.fc-m.dq.dqr2{background:linear-gradient(90deg,rgba(169,182,200,.2),rgba(169,182,200,0) 80%)}.fc-m.dq.dqr4{background:linear-gradient(90deg,rgba(63,214,168,.2),rgba(63,214,168,0) 85%)}.fc-m.dq.dqr5{background:linear-gradient(90deg,rgba(255,207,90,.28),rgba(74,18,32,0) 90%)}.fc-m.dqb.dqr5{border-color:#ffcf5a;box-shadow:0 0 0 2px rgba(255,207,90,.25)}.dq-list .fc-dl u.fc-dc{text-decoration:none;margin-right:6px}.fc-m.sys.dqbd,.fc-m.sys.dqpg{text-align:left;margin:0 0 3px;padding:3px 9px;border-radius:8px;font-size:12px;line-height:1.45}.fc-m.sys.dqbd{background:rgba(242,178,51,.10);border:1px solid rgba(242,178,51,.45)}.fc-m.sys.dqbd b{color:#ffd36b}.fc-m.sys.dqbd .fc-t{display:flex;align-items:center;gap:4px}.fc-m.sys.dqbd em{margin-left:auto;padding-left:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%;font-style:normal;opacity:.75}.fc-m.sys.dqpg{background:rgba(90,160,255,.10);border:1px solid rgba(120,170,255,.45)}.dqpg-h{display:flex;gap:8px;font-weight:700}.dqpg-h em{margin-left:auto;font-style:normal;font-weight:700;opacity:.85;font-variant-numeric:tabular-nums}.dqpg-b{display:block;height:5px;border-radius:9px;background:rgba(120,170,255,.22);margin:3px 0 1px;overflow:hidden}.dqpg-b u{display:block;height:100%;background:linear-gradient(90deg,#5aa0ff,#9fd0ff);transition:width .6s}.fc-m.sys.dqpg small{display:block;font-size:11px;opacity:.7}.fc-m.sys.dqpg.hit{border-color:#ffcf5a;background:rgba(255,207,90,.12)}.fc-m.sys.dqpg.hit .dqpg-b u{background:linear-gradient(90deg,#f2b233,#ffe08a)}.fc-m.sys.dqpg.miss{opacity:.6}.dq-rg{display:inline-block;font-size:10px;font-weight:800;padding:0 5px;border-radius:5px;background:#3b2a07;color:#ffd36b;border:1px solid #a87d22;margin-right:5px;vertical-align:1px;line-height:16px}[data-theme="light"] .fc-m.sys.dqbd b{color:#8a5a00}[data-theme="light"] .fc-m.sys.dqread .fc-t b{color:#8a5a00}[data-theme="light"] .fc-m.dq.dqr1{background:linear-gradient(90deg,rgba(138,106,58,.3),rgba(138,106,58,0) 80%)}[data-theme="light"] .fc-m.dq.dqr2{background:linear-gradient(90deg,rgba(110,125,150,.28),rgba(110,125,150,0) 80%)}.fc-m.sys.dqpgw{color:#ffe08a;font-weight:700}.fc-m.sys.dqpgw b{color:#ffd36b}[data-theme="light"] .fc-m.sys.dqpgw,[data-theme="light"] .fc-m.sys.dqpgw b{color:#8a5a00}.mr-coin .mrc-k b{color:#ffd36b}[data-theme="light"] .mr-coin .mrc-k b{color:#8a5a00}.fc-m.dqb.dqsh{position:relative;overflow:hidden}.fc-m.dqb.dqsh::after{content:"";position:absolute;top:0;bottom:0;left:-60%;width:50%;pointer-events:none;background:linear-gradient(105deg,rgba(255,255,255,0),rgba(255,255,255,.32),rgba(255,255,255,0));animation:dqsh .9s ease-out 1 forwards}@keyframes dqsh{to{left:120%}}@media (prefers-reduced-motion: reduce){.fc-m.dqb.dqsh::after{animation:none!important;display:none}}html.yl-lite .fc-m.dqb.dqsh::after{animation:none!important;display:none}.fc-m.sys.dqrel{margin:-1px 0 5px;padding:2px 8px;border-radius:7px;background:rgba(255,207,90,.08);border:1px dashed rgba(255,207,90,.5);font-size:.92em;color:#f3e3b8}.fc-m.sys.dqrel b{color:#ffe08a}.fc-m.sys.dqrel .dqr-n{font-style:normal;display:inline-block;padding:0 5px;margin-right:5px;border-radius:5px;background:#ffcf5a;color:#2a0a10;font-weight:800}[data-theme="light"] .fc-m.sys.dqrel{color:#6b4a00}[data-theme="light"] .fc-m.sys.dqrel b{color:#8a5a00}.fc-m.sys.dqread .fc-t b{color:#ffd36b}.fpl-empty{margin:4px 0 0;font-size:11.5px;color:var(--uin29, #9aa6ba)}'
    + '/* coin-bal-v1 */.mr-coin .mrc-pay b{color:var(--ink)}.mr-coin{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;margin:10px 0 0;padding:6px 10px;border-radius:8px;background:rgba(var(--uic3_16_1r, 240, 178, 51), .07);font-size:12.5px;color:var(--uin36, #d9e0ef)}.mr-coin b{font-weight:800;font-variant-numeric:tabular-nums}.mr-coin>span{white-space:nowrap}.mr-coin .mrc-s{display:inline;font-style:normal;font-size:11.5px;color:var(--uin29, #9aa6ba);margin-left:5px}.mr-coin .ycn{width:13px;height:13px;vertical-align:-2px}'
    + '.fpt-box{margin:0 0 10px;padding:9px 10px;border-radius:11px;border:1px solid rgba(var(--uic5_15_2r, 46, 204, 113), .38);background:linear-gradient(180deg,rgba(var(--uic5_15_2r, 46, 204, 113), .08),rgba(var(--uic5_15_2r, 46, 204, 113), .02))}.fpt-hd .ybet{font:italic 900 15px/1 "Segoe UI",system-ui,sans-serif;letter-spacing:-.4px;color:inherit;text-transform:none;white-space:nowrap;flex:none}.fpt-hd .ybet span{color:var(--uic5_15_2, #2ecc71)}.fpt-hd{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.fpt-hd b{font-size:13px}.fpt-hd small{font-size:10.5px;color:var(--uin29, #9aa6ba)}'
    + '.fpt-fx{display:flex;align-items:center;gap:8px;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.06)}.fpt-fx.dim .fpt-t{opacity:.5}.fpt-t{flex:1;min-width:0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fpt-t em{font-style:normal;font-size:10px;color:var(--uin29, #9aa6ba);margin-left:2px}.fpt-t i{font-style:normal;font-size:10.5px;color:var(--uin29, #9aa6ba)}'
    + '.fpt-oc{display:flex;gap:3px;flex:none}.fpt-oc button{display:flex;gap:4px;align-items:baseline;padding:3px 6px;border-radius:6px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--uin29, #9aa6ba);font:inherit;font-size:10.5px;cursor:pointer}.fpt-oc button b{color:var(--uin36, #e3e8f0);font-size:11.5px;font-variant-numeric:tabular-nums}.fpt-oc button.on{border-color:var(--uic3_16_1, #f2b233);background:rgba(var(--uic3_16_1r, 240, 178, 51), .16)}.fpt-oc button.on b{color:var(--uic3_18_1, #ffd36b)}.fpt-oc button[disabled]{opacity:.35;cursor:default}'
    + '.fpt-tot{display:flex;justify-content:space-between;align-items:baseline;margin:8px 0 2px;font-size:12px}.fpt-tot b{font-size:17px;color:var(--uic3_18_1, #ffd36b);font-variant-numeric:tabular-nums}.fpt-tot small{color:var(--uin29, #9aa6ba);font-size:10.5px}'
    + '.fpt-sl{display:flex;justify-content:space-between;gap:8px;font-size:12px;padding:3px 0;border-bottom:1px dashed rgba(var(--uic3_16_1r, 240, 178, 51), .22)}.fpt-sl i{font-style:normal;color:var(--uin29, #9aa6ba)}.fpt-sl em{font-style:normal;color:var(--uic3_18_1, #ffd36b);font-variant-numeric:tabular-nums}.fpt-res{margin-top:6px;font-size:12px;font-weight:700;color:var(--uin36, #d9e0ef)}.fpt-res.hit{color:var(--uic3_18_1, #ffd36b)}'
    + '.fc-m.dqb{display:block;margin:5px 0;padding:6px 10px 7px;border-radius:9px;background:linear-gradient(135deg,rgba(var(--uic3_16_1r, 240, 178, 51), .24),rgba(var(--uic3_16_1r, 240, 178, 51), .06));border:1px solid rgba(var(--uic3_16_1r, 242, 178, 51), .7)}.fc-m.dqb .fc-dh{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;color:var(--uic3_18_1, #ffd36b)}.fc-m.dqb .fc-dh em{margin-left:auto;flex:none;font-style:normal;font-size:11px;font-weight:800;color:var(--uin7, #1a1200);background:var(--uic3_16_1, #f2b233);border-radius:999px;padding:0 8px;line-height:18px}.fc-m.dqb .fc-t{display:block;margin-top:2px;font-size:14px;font-weight:700}[data-theme="light"] .fc-m.dqb .fc-dh{color:var(--uic2_10_1, #8a5a00)}[data-theme="light"] .fc-m.dqb{background:linear-gradient(135deg,rgba(var(--uic3_16_1r, 240, 178, 51), .28),rgba(var(--uic3_16_1r, 240, 178, 51), .1))}'
    + '.fc-m.dqb .fc-dk{display:block;font-size:11px;opacity:.72;margin-top:1px}#ovFan .ov-fan .ovf-rl .fc-m.dqb .fc-dk{display:block!important;font-size:11.5px!important;opacity:.72;margin-top:1px!important;white-space:nowrap;overflow:hidden}#ovFan .ov-fan .ovf-rl .fc-m.dqb .fc-dh em{font-size:11.5px!important}'
    + '.fc-re{font-style:normal;font-size:.82em;opacity:.62;margin-right:5px;white-space:nowrap}'
    + '/* chat-don-v1 */.fc-tg{display:inline-block;flex:none;font-style:normal;font-size:12px;font-weight:800;line-height:17px;padding:0 5px;border-radius:2px;margin-right:6px;vertical-align:1px;background:#e8a33d;color:#16110a;letter-spacing:0}'
    + '.fc-m.dq,#ovFan .ov-fan .ovf-rl .fc-m.dq{display:flex!important;align-items:center;gap:0;margin:3px 0!important;padding:4px 8px 4px 7px!important;border-radius:0 3px 3px 0!important;border-left:3px solid #e8a33d!important;background:rgba(232,163,61,.09)!important;box-shadow:none!important;white-space:nowrap}'
    + '.fc-m.dq .fc-t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--uin36, #cfd5dc)!important;margin-left:6px}#ovFan .ov-fan .ovf-rl .fc-m.dq .fc-t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;margin-left:6px}'
    + '.fc-m.dq .fc-dc,.fc-m.subm .fc-dc{flex:none;margin:0 0 0 8px;padding:0;border:0!important;background:none!important;font-size:1em;font-weight:800;letter-spacing:0;color:#f1b54a!important;font-variant-numeric:tabular-nums}'
    + '.fc-m.dq .fc-mo,.fc-m.subm .fc-mo,.fc-m.dqb .fc-mo,.fc-m.dq .fc-tier,.fc-m.dqb .fc-tier{display:none!important}'
    + '.fc-m.subm,#ovFan .ov-fan .ovf-rl .fc-m.subm{display:flex!important;align-items:center;margin:3px 0!important;padding:4px 8px 4px 7px!important;border-radius:0 3px 3px 0!important;border-left:3px solid #3d8fd6!important;background:rgba(61,143,214,.1)!important;white-space:nowrap;font-size:inherit!important;color:inherit}'
    + '.fc-m.subm .fc-tg,.fc-al.sub .fc-tg{background:#3d8fd6;color:#07121d}.fc-m.subm .fc-t,#ovFan .ov-fan .ovf-rl .fc-m.subm .fc-t{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--uin36, #cfd5dc)!important;margin-left:6px}.fc-m.subm .fc-dc{color:#7cb8ee!important}'
    + '.fc-m.dqb,#ovFan .ov-fan .ovf-rl .fc-m.dqb{display:block!important;margin:5px 0!important;padding:6px 10px 6px 9px!important;border-radius:0 3px 3px 0!important;border:0!important;border-left:3px solid #e8a33d!important;border-top:1px solid rgba(232,163,61,.55)!important;background:linear-gradient(90deg,rgba(232,163,61,.16),rgba(18,21,26,.6))!important;box-shadow:none!important}'
    + '.fc-m.dqb .fc-dh,#ovFan .ov-fan .ovf-rl .fc-m.dqb .fc-dh{display:flex!important;align-items:center;gap:0;font-size:12.5px;color:inherit!important}.fc-m.dqb .fc-dh .fc-n{color:inherit!important}'
    + '.fc-m.dqb .fc-dh em,#ovFan .ov-fan .ovf-rl .fc-m.dqb .fc-dh em{margin-left:auto;background:none!important;color:var(--uin29, #8b939d)!important;font-weight:600!important;font-size:12px!important;padding:0!important}'
    + '.fc-m.dqb .fc-db{display:flex;align-items:flex-end;gap:10px;margin-top:3px}.fc-m.dqb .fc-db .fc-t,#ovFan .ov-fan .ovf-rl .fc-m.dqb .fc-db .fc-t{flex:1 1 auto;min-width:0;margin:0!important;font-size:13px!important;font-weight:600;color:inherit!important}'
    + '.fc-da{flex:none;font-size:22px;font-weight:800;line-height:1;color:#f1b54a;font-variant-numeric:tabular-nums}.fc-da small{font-size:12px;margin-left:2px;color:var(--uin29, #8b939d)}'
    + '.fc-m.dqb .fc-dk,#ovFan .ov-fan .ovf-rl .fc-m.dqb .fc-dk{margin-top:4px!important;padding-top:3px;border-top:1px solid rgba(255,255,255,.07);font-size:12px!important}'
    + '.fc-m.dqb.dqr5,#ovFan .ov-fan .ovf-rl .fc-m.dqb.dqr5{border-left-color:#ffcf5a!important;border-top-color:#ffcf5a!important;box-shadow:none!important}.fc-m.dqb.dqr5 .fc-tg{background:#ffcf5a}'
    + '.fc-al.sub{border-color:rgba(61,143,214,.6)!important;border-radius:3px!important;background:linear-gradient(90deg,rgba(61,143,214,.18),rgba(18,21,26,.92))!important;box-shadow:0 6px 18px rgba(0,0,0,.4)!important}.fc-al.sub>i.fc-tg{font-size:12px!important}#ovFan .ov-fan .ovf-alrow>.ovf-al .fc-al.sub>i.fc-tg{font-size:12px!important;height:auto!important;line-height:17px!important;width:auto!important}.fc-al.sub em{color:#7cb8ee!important;font-variant-numeric:tabular-nums}'
    + '#ovFan .ov-fan .ovf-rl .fc-m.dq>*,#ovFan .ov-fan .ovf-rl .fc-m.subm>*{white-space:nowrap!important;-webkit-line-clamp:none!important}#ovFan .ov-fan .ovf-rl .fc-m.dq .fc-n,#ovFan .ov-fan .ovf-rl .fc-m.subm .fc-n{flex:none;max-width:45%;overflow:hidden;text-overflow:ellipsis}body:not(.ysk-ovset-paper):not(.ysk-ovset-day) #ovFan .ov-fan .ovf-rl .fc-m.subm .fc-n{color:var(--uin38, #e8ecf2)!important}#ovFan .ov-fan .ovf-rl .fc-m.dq .fc-t,#ovFan .ov-fan .ovf-rl .fc-m.subm .fc-t{display:block!important}'
    + '[data-theme="light"] .fc-m.dq .fc-t,[data-theme="light"] .fc-m.subm .fc-t{color:var(--ink)!important}[data-theme="light"] .fc-m.dqb{background:linear-gradient(90deg,rgba(232,163,61,.2),rgba(232,163,61,.05))!important}[data-fc] .fc-m.dq .fc-n{max-width:40%;overflow:hidden;text-overflow:ellipsis;flex:none}'
    + '[data-theme="light"] .fc-m.dq .fc-dc{color:#a5670a!important}[data-theme="light"] .fc-m.subm .fc-dc{color:#1f6fb4!important}[data-theme="light"] .fc-da{color:#a5670a}'
    + '.fp-sc{display:flex;align-items:center;gap:6px;margin-top:8px}.fp-sc span{font-size:11.5px;font-weight:700}.fp-sc span small{display:block;font-weight:500;color:var(--uin29, #9aa6ba);font-size:10px}.fp-sc>div{margin-left:auto;display:flex;align-items:center;gap:4px}'
    + '.fp-sc button{width:24px;height:24px;border-radius:7px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.05);color:inherit;font:inherit;font-weight:800;cursor:pointer}.fp-sc button[disabled]{opacity:.35;cursor:default}.fp-sc b{min-width:16px;text-align:center;font-size:15px}.fp-sc i{font-style:normal;opacity:.6;margin:0 2px}'
    + '.fp-big.pl{background:rgba(var(--uic10_14_2r, 180, 140, 255), .18);color:var(--uic10_17_1, #d9c6ff)}'
    + '.fpl-box{margin:0 0 10px;padding:9px 10px;border-radius:11px;border:1px solid rgba(var(--uic10_14_2r, 180, 140, 255), .3);background:rgba(var(--uic10_14_2r, 180, 140, 255), .06)}.fpl-hd{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.fpl-hd b{font-size:13px}.fpl-hd small{font-size:10.5px;color:var(--uin29, #9aa6ba)}'
    + '.fpl-today{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;margin-bottom:6px;color:var(--uin36, #d9e0ef)}.fpl-today i{font-style:normal;color:var(--uin29, #9aa6ba)}.fpl-today b{font-variant-numeric:tabular-nums}'
    + '.fpl-tbl{width:100%;border-collapse:collapse;font-size:11.5px}.fpl-tbl th{font-size:10px;font-weight:700;color:var(--uin29, #9aa6ba);text-align:right;padding:2px 4px;border-bottom:1px solid rgba(255,255,255,.1)}.fpl-tbl th:nth-child(2),.fpl-tbl td:nth-child(2){text-align:left}'
    + '.fpl-tbl td{text-align:right;padding:3px 4px;border-bottom:1px solid rgba(255,255,255,.05);font-variant-numeric:tabular-nums}.fpl-tbl td.fpl-nm{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fpl-tbl td.fpl-nm small{font-size:9.5px;color:var(--uin29, #9aa6ba)}.fpl-tbl td.fpl-pts{font-weight:800}.fpl-tbl tr.fpl-me td{color:var(--uic3_18_1, #ffd36b);font-weight:800;background:rgba(var(--uic3_16_1r, 242, 178, 51), .1)}'
    + '.fc-don.dpw{display:block}.fc-don.dpw>.fc-pred,.fc-don.dpw>.fpl-box{margin:0 0 10px}.dq-list .fc-dl{margin-bottom:4px}'
    + '.yb-box{margin:0 0 10px;padding:9px 10px;border-radius:11px;border:1px solid rgba(var(--uic5_15_2r, 46, 204, 113), .28);background:rgba(var(--uic5_15_2r, 46, 204, 113), .04)}.yb-k{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11px;color:var(--uin29, #9aa6ba);margin:2px 0 6px}.yb-k b{display:block;font-size:14px;color:var(--uin38, #e8ecf6);font-variant-numeric:tabular-nums}.yb-k b.p{color:var(--uic5_15_2, #2ecc71)}.yb-k b.m{color:var(--uic1_14_2, #f87171)}'
    + '.yb-l{display:flex;align-items:center;gap:4px;margin-bottom:4px}.yb-l small{font-size:10.5px;color:var(--uin29, #9aa6ba);margin-right:4px}.yb-d{width:10px;height:10px;border-radius:50%;background:var(--uic1_14_2, #f87171)}.yb-d.w{background:var(--uic5_15_2, #2ecc71)}.yb-d.c{background:var(--uic8_15_1, #61b7fb)}.yb-lg{margin-left:auto;display:flex;align-items:center;gap:3px}.yb-lg .yb-d{width:7px;height:7px;margin-left:5px}'
    + '.yb-t{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:11.5px;color:var(--uin29, #9aa6ba)}.yb-t b{color:var(--uin38, #e8ecf6)}.yb-more{margin-top:6px;background:none;border:0;padding:0;font-size:11px;color:var(--uin29, #9aa6ba);text-decoration:underline;cursor:pointer}.yb-r{display:flex;justify-content:space-between;font-size:11.5px;padding:2px 0}'
    + '.fpt-co,.fpt-rc{display:block;width:100%;margin-top:7px;padding:6px 8px;border-radius:8px;border:1px solid rgba(var(--uic8_15_1r, 97, 183, 251), .5);background:rgba(var(--uic8_15_1r, 97, 183, 251), .1);color:inherit;font-weight:700;font-size:12px;cursor:pointer}.fpt-co small{font-weight:500;opacity:.8}.fpt-co.arm{background:rgba(var(--uic8_15_1r, 97, 183, 251), .3)}.fpt-rc{border-color:rgba(var(--uic5_15_2r, 46, 204, 113), .45);background:rgba(var(--uic5_15_2r, 46, 204, 113), .08)}.fp-a.fpt-fr{border-color:rgba(var(--uic5_15_2r, 46, 204, 113), .55)}.fpt-nl{margin-top:6px;font-size:11px;color:var(--uin29, #9aa6ba)}:is(.ybp,.ybq){padding:0;overflow:hidden;background:var(--uin7, #0f131a)!important;color:var(--uin38, #e6ebf2)}:is(.ybp,.ybq) .fpt-fx{flex-wrap:wrap;gap:3px 8px;padding:5px 0}:is(.ybp,.ybq) .fpt-t{flex:1 1 100%;font-size:12.5px}:is(.ybp,.ybq) .fpt-oc{flex:1 1 100%}:is(.ybp,.ybq) .fpt-oc button{flex:1;justify-content:center;padding:4px 6px}.mp-ybp :is(.ybp,.ybq) .fpt-fx{flex-wrap:nowrap}.mp-ybp :is(.ybp,.ybq) .fpt-t{flex:1 1 auto}.mp-ybp :is(.ybp,.ybq) .fpt-oc{flex:none}:is(.ybp,.ybq) .fpt-box{margin:0;border:0;border-radius:0;background:linear-gradient(180deg,rgba(46,204,113,.08),rgba(46,204,113,.02)),var(--uin7, #0f131a)!important;color:var(--uin38, #e6ebf2)!important}:is(.ybp,.ybq) .fpt-oc button{white-space:nowrap}:is(.ybp,.ybq) .fp-am>div{margin-left:0;flex-wrap:wrap}:is(.ybp,.ybq) .fp-a{white-space:nowrap}:is(.ybp,.ybq) .fp-am>span{flex:1 1 100%}:is(.ybp,.ybq) .fp-a{color:inherit}:is(.ybp,.ybq) .fpt-hd small{white-space:normal}.fpt-x{display:block;width:100%;margin-top:7px;padding:5px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.16);background:transparent;color:inherit;font-size:11.5px;cursor:pointer}.fpt-x:hover{background:rgba(255,255,255,.06)}.yb-boost{margin-right:3px}.fpt-oc button s{color:var(--uin29, #9aa6ba);font-size:10px;margin-right:2px}.yb-up{font-style:normal;color:#2ecc71;font-size:9px;margin-left:1px}.yb-dn{font-style:normal;color:#ff7b7b;font-size:9px;margin-left:1px}.yb-pop{display:inline-block;margin-left:8px;padding:0 5px;border-radius:5px;font-style:normal;font-size:10px;color:#8fd3a8;background:rgba(46,204,113,.1)}.yb-boost small{font-size:9.5px;color:#ffd36b;font-weight:800}:is(.ybp,.ybq) .fpt-oc button{font-size:11.5px}:is(.ybp,.ybq) .fpt-oc button b{font-size:12.5px}:is(.ybp,.ybq) .fp-go[disabled]{background:rgba(255,255,255,.06)!important;color:var(--uin29, #9aa6ba)!important;border-color:transparent!important;box-shadow:none!important;opacity:1}.ybp-day{grid-column:1/-1;margin:6px 0 1px;font-size:11px;font-weight:700;color:var(--uin29, #9aa6ba)}.ybp-day:first-child{margin-top:0}.mp-ybp{margin:10px 0 0}.mp-ybp :is(.ybp,.ybq){border:0!important;box-shadow:none!important;border-radius:12px}.mp-ybp .fpt-ls{display:grid;grid-template-columns:1fr 1fr;gap:0 22px}.mp-ybp :is(.ybp,.ybq) .fpt-oc button{min-width:78px}.mp-ybp .fp-go{width:auto;min-width:300px;margin-left:auto;display:block}@media (max-width:900px){.mp-ybp .fpt-ls{grid-template-columns:1fr}}'
    + '.dq-list h5{margin:0 0 6px;font-size:12px}.dq-list .fc-dl u{text-decoration:none;font-size:10px;letter-spacing:-1px}';
    document.head.appendChild(st); })();
  // 팬 이벤트 (D): mod-fcevt.js (loaded when a match starts) writes the lines; this is its door into the room
  var EV_API = null;
  function evApi() { if (EV_API) return EV_API; EV_API = {
      C: function () { return C; }, pick: function (per, not) { var w = pickChatter(per); return w && not && w.nick === not ? pickChatter(per === 'crowd' ? 'jjin' : 'crowd') : w; },
      byNick: function (n) { return C && C.roster.filter(function (w) { return w.nick === n && !w.staff; })[0] || null; },
      say: function (who, tx, ms, re) { if (!who || !C) return; C.q.push({ at: Date.now() + (ms || 0), who: who, tpl: String(tx), x: {}, echo: 1, ev: 1, re: re || undefined }); C.q.sort(function (a, b) { return a.at - b.at; }); },
      sys: function (tx, ms) { sys('mod', esc(tx), { raw: 1 }, ms || 0); },
      don: function (who, tx, ms, big) { if (!who || !C || !cfg().don) return; var amt = Math.max(1000, Math.round((big ? rnd([30000, 50000]) : rnd([3000, 5000, 10000])) * econScale() / 1000) * 1000); C.q.push({ at: Date.now() + (ms || 0), don: amt, who: who, tpl: String(tx), x: {}, ev: 1, dsit: 'ev' }); C.q.sort(function (a, b) { return a.at - b.at; }); },
      chance: chance, rnd: rnd, last: last, cs: function () { return C.ctx.cs; }, os: function () { return C.ctx.os; }, poll: function () { try { var P = predInfo(); return P && !P.fr ? P.poll : null; } catch (e) { return null; } },
      league: function () { if (!plCan()) return null; var L = plKick(); return L ? { L: L, rank: plRank(L) } : null; }, don0: function () { return !!cfg().don; }, plgOpen: function (w, p) { return dqPgOpen(w, p); }, plgEnd: function (hit) { return dqPgEnd(hit); },
      pred: function () { try { return !!(cfg().pred && predOpen()); } catch (e) { return false; } }
    }; return EV_API; }
  // laliga-cast-v1: two fans on the broadcast graphic that was just on the screen
  Y.fcCast = function (L) { if (!C || !QUIET || C.rep) return; (L || []).slice(0, 2).forEach(function (t, i) { evApi().say(evApi().pick(i ? 'crowd' : 'jjin'), t, 700 + i * 1900); }); };
  function evGo(k, a, b, rid) { if (!C || !QUIET || C.rep) return; if (k === 'kick') try { if (plCan()) plKick(); } catch (e) { } try { if (!Y.fcEvt) { if (Y.loadMod && !evGo.ask) { evGo.ask = 1; setTimeout(function () { if (!Y.fcEvt) evGo.ask = 0; }, 20000); Y.loadMod('fcevt', function () { if (C && C.snap && C.snap.min <= 8) evGo('kick', k === 'kick' ? a : C.snap, k === 'kick' ? b : (Y.state && Y.state.data)); if (C && C.plPend) { var pp = C.plPend; C.plPend = null; evGo('plEnd', pp); } }); } if (k !== 'plEnd') return; }
    if (k === 'plEnd') { if (Y.fcEvt) Y.fcEvt.run(k, evApi(), a, b); else C.plPend = a; return; }
    Y.fcEvt.run(k, goalApi(evApi(),rid), a, b); } catch (e) { Y.diag('fanchat', e); } }
  (function () { if (document.getElementById('fc-px-css')) return; var st = document.createElement('style'); st.id = 'fc-px-css'; st.textContent =   // fcp-v1 rows (here, so the overlay window has them too)
    '.fc-m.px{display:block;text-align:left;white-space:normal;margin:4px 0;padding:5px 9px;border-radius:7px;font-size:12.8px;font-weight:700;line-height:1.45}'
    + '.fc-m.px.pxc-warn{background:rgba(var(--uic2_15_2r, 255, 140, 40), .16);border-left:3px solid var(--uic2_15_2, #ff8c28);color:var(--uic2_18_0, #ffd2a8)}.fc-m.px.pxc-cash{background:rgba(var(--uic8_15_1r, 97, 183, 251), .13);border-left:3px solid var(--uic8_15_1, #61b7fb);color:var(--uin37, #cfe8ff)}.fc-m.px.pxc-news{background:rgba(var(--uic5_15_2r, 60, 208, 125), .12);border-left:3px solid var(--uic5_15_2, #3cd07d);color:var(--uic5_19_0, #c9ffe0)}'
    + '.fc-m.px.pxc-hit{padding:7px 10px;border-radius:9px;background:linear-gradient(90deg,rgba(var(--uic3_17_1r, 242, 201, 76), .22),rgba(var(--uic3_17_1r, 242, 201, 76), .06));border:1px solid rgba(var(--uic3_17_1r, 242, 201, 76), .5)}.pxh-t{display:block;font-size:11.5px;font-weight:800;color:var(--uic3_17_1, #f2c94c)}.pxh-v{display:block;font-size:14.5px;font-weight:900;color:#fff}.pxh-s{display:block;font-size:11.5px;font-weight:600;color:var(--uin32, #c9c2a3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.fc-m.px.pxc-ch{background:rgba(var(--uic0_8_1r, 138, 21, 56), .32);border-left:3px solid var(--uic0_11_2, #c23a5e);color:var(--uin37, #ffd7e2);font-weight:900;display:flex;gap:8px;align-items:baseline}.fc-m.px.pxc-ch .fc-t{flex:1;min-width:0}.pxn{flex:none;font-size:11.5px;font-weight:800;color:var(--uic0_17_1, #ffb3c6);font-variant-numeric:tabular-nums}'
    + '.fc-m.px.pxc-poll{padding:7px 9px 6px;border-radius:9px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.15);color:inherit}.pxq{font-size:13px;font-weight:800;margin-bottom:5px}'
    + '.pxo{position:relative;display:flex;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;margin:3px 0;padding:4px 9px;border-radius:7px;border:1px solid transparent;background:rgba(255,255,255,.05);color:inherit;font:inherit;font-size:12.5px;font-weight:700;text-align:left;overflow:hidden}'
    + 'button.pxo{cursor:pointer}button.pxo:hover{border-color:rgba(var(--uic8_15_1r, 97, 183, 251), .6)}.pxo i{position:absolute;left:0;top:0;bottom:0;background:rgba(var(--uic8_15_1r, 97, 183, 251), .26);transition:width .6s ease}.pxo span,.pxo em{position:relative;font-style:normal;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pxo em{flex:none;font-variant-numeric:tabular-nums}'
    + '.fc-m.px.pxc-ch.pxmine{border-left-color:var(--uic3_17_1, #f2c94c);box-shadow:inset 0 0 0 1px rgba(var(--uic3_17_1r, 242, 201, 76), .5)}.pxmine u{text-decoration:none;font-size:11px;padding:0 6px;margin-right:4px;border-radius:99px;background:var(--uic3_17_1, #f2c94c);color:var(--uin10, #2a1d00);vertical-align:1px}'
    + '.yb-door{position:relative}.yb-door span{margin-left:4px}.yb-door .ybd-dot{position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;background:#2ecc71}.yb-door .ybd-n{position:absolute;top:-6px;right:-6px;min-width:17px;padding:0 5px;border-radius:9px;background:#2ecc71;color:#0d0f13;font-size:11px;line-height:17px;text-align:center}@media (max-width:1760px){.yb-door span{display:none}}body.v6 .gx.gx-yb>.gx-v.gx-yb{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:14px;align-items:start}body.v6 .gx.gx-yb>.gx-next,body.v6 .gx.gx-yb>.gx-last,body.v6 .gx.gx-yb>.gxp{display:none!important}body.v6 .gx-v.gx-yb .gx-col{display:flex;flex-direction:column;gap:14px}.ybfb{margin:0 0 14px}.ybfb>.gx-v.gx-yb{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}.ybfb .gx-col{display:flex;flex-direction:column;gap:14px}.ybfb-h{display:flex;align-items:center;gap:10px;margin:0 0 10px}.ybfb-h button{margin-left:auto}@media (max-width:1499px){.ybfb>.gx-v.gx-yb{grid-template-columns:repeat(2,minmax(0,1fr))}}.mr-ybn.ybn0{background:none;border-color:rgba(255,255,255,.08)}@media (max-width:1499px){body.v6 .gx.gx-yb>.gx-v.gx-yb{grid-template-columns:repeat(2,minmax(0,1fr))}}.ybl-b{display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;border:1px solid rgba(46,204,113,.45);border-radius:10px;background:rgba(46,204,113,.06);color:inherit;cursor:pointer;font-size:13px;text-align:left}.ybl-b em{margin-left:auto;font-style:normal;color:#2ecc71;font-weight:800}.wm-yb{font:italic 900 15px "Segoe UI",sans-serif}.wm-yb i{color:#2ecc71}.mr-ybn{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;margin:8px 0 0;padding:7px 10px;border-radius:9px;background:rgba(46,204,113,.06);border:1px solid rgba(46,204,113,.3);font-size:13px}.mr-ybn button{margin-left:auto;padding:4px 10px;font-size:12px}.ybr-l{display:flex;flex-wrap:wrap;gap:4px 12px}.ybr-l small{opacity:.7}.yr-w b{color:#2ecc71}.yr-l,.yr-v,.ybr-0{color:var(--uin27, #8b95a3)}.fc-pxpin:empty{display:none}.fc-pxpin{margin:0 0 4px}.fc-pxpin .fc-m.px{margin:0;box-shadow:0 2px 10px rgba(0,0,0,.25)}.pxf.pxr{color:var(--uic5_18_1, #9ff0c2);font-weight:700}#ovFan .ov-fan .ovf-px .fc-m.px.pxone{white-space:normal!important;overflow:hidden!important;display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;word-break:keep-all}#ovFan .ov-fan .ovf-px .fc-m.px{display:block!important;white-space:normal!important;text-align:left!important;font-size:14px!important;line-height:1.45!important;padding:5px 10px!important;margin:0 0 5px!important;border-radius:7px!important}'
    + '.pxo.me{border-color:var(--uic8_15_1, #61b7fb)}.pxo.win{border-color:var(--uic5_15_2, #3cd07d)}.pxo.win i{background:rgba(var(--uic5_15_2r, 60, 208, 125), .3)}.pxf{font-size:11px;font-weight:500;color:var(--uin29, #9aa6ba);margin-top:3px}'
    + '[data-theme="light"] .fc-m.px.pxc-warn{color:var(--uic2_9_1, #8a3d00)}[data-theme="light"] .fc-m.px.pxc-cash{color:var(--uic8_8_1, #0b4a7a)}[data-theme="light"] .fc-m.px.pxc-news{color:var(--uic5_8_1, #0d5a2e)}[data-theme="light"] .fc-m.px.pxc-ch{color:var(--uic0_8_1, #7a1230);background:rgba(var(--uic0_11_2r, 194, 58, 94), .12)}[data-theme="light"] .pxh-v{color:var(--uic3_6_0, #3a2a00)}[data-theme="light"] .pxh-t{color:var(--uic2_10_1, #8a5a00)}[data-theme="light"] .pxh-s{color:var(--uic3_9_0, #6b5a2a)}[data-theme="light"] .fc-m.px.pxc-poll{background:rgba(0,0,0,.035);border-color:rgba(0,0,0,.12)}[data-theme="light"] .pxo{background:rgba(0,0,0,.04)}'
    + '#ovFan .ov-fan .ovf-rl .fc-m.px{display:block!important;white-space:normal!important;text-align:left!important;-webkit-line-clamp:none!important;font-size:14px!important;line-height:1.45!important;padding:5px 10px!important;margin:4px 0!important;border-radius:7px!important}'
    + '#ovFan .ov-fan .fc-m.px.pxc-warn{background:rgba(var(--uic2_15_2r, 255, 140, 40), .2)!important;color:var(--uic2_18_0, #ffd2a8)!important}#ovFan .ov-fan .fc-m.px.pxc-cash{background:rgba(var(--uic8_15_1r, 97, 183, 251), .18)!important;color:var(--uin37, #cfe8ff)!important}#ovFan .ov-fan .fc-m.px.pxc-news{background:rgba(var(--uic5_15_2r, 60, 208, 125), .16)!important;color:var(--uic5_19_0, #c9ffe0)!important}#ovFan .ov-fan .fc-m.px.pxc-ch{display:flex!important;background:rgba(var(--uic0_8_1r, 138, 21, 56), .4)!important;color:var(--uin37, #ffd7e2)!important}'
    + '#ovFan .ov-fan .fc-m.px.pxc-hit{background:linear-gradient(90deg,rgba(var(--uic3_17_1r, 242, 201, 76), .26),rgba(var(--uic3_17_1r, 242, 201, 76), .08))!important;border:1px solid rgba(var(--uic3_17_1r, 242, 201, 76), .55)!important}#ovFan .ov-fan .fc-m.px.pxc-poll{background:rgba(255,255,255,.08)!important;color:#fff!important}#ovFan .ov-fan .fc-m.px .pxo{font-size:13px}#ovFan .ov-fan .fc-m.px .pxo span,#ovFan .ov-fan .fc-m.px .pxo em{display:inline!important}';
    document.head.appendChild(st); })();
  // fcp-v1 (6.0.9 · jacob 12-11 card '①②③ + ④'): mod-fcplus.js (loaded once a match is on, never in the overlay window) adds YagoBet 반응 ·
  // 누르는 투표 · 다른 경기 속보 · 응원가 떼창. Its rows are chat rows (sys 'px' + msg.px state); without it the old lines stay as they were.
  var PX_API = null;
  function pxApi() { if (PX_API) return PX_API; var A = evApi(); PX_API = { C: A.C, pick: A.pick, say: A.say, cs: A.cs, os: A.os,
      blk: function (px, plain, ms) { if (C) sys('px', esc(plain), { raw: 1, px: px }, ms || 0); }, feed: function () { feed(); },
      pin: function () { pxPinPaint(); }, viewers: function () { return C ? C.viewers || 0 : 0; }, mood: function () { return C ? C.mood : 50; }, nick: function () { return cfg().nick; } }; return PX_API; }
  function pxGo(k, a, b, rid) { if (!C || C.rep || IS_OV) return false; try { if (!Y.fcPlus) { if (Y.loadMod && !pxGo.ask) { pxGo.ask = 1; setTimeout(function () { if (!Y.fcPlus) pxGo.ask = 0; }, 20000); Y.loadMod('fcplus', function () { if (C && C.snap && C.snap.min <= 8) pxGo('kick', C.snap, Y.state && Y.state.data); }); } return false; }
    return !!Y.fcPlus.run(k, goalApi(pxApi(),rid), a, b); } catch (e) { Y.diag('fanchat', e); return false; } }
  // 🏅 업적: a small surprise bonus on top of the match money (jacob: "보너스 느낌"). Five steps per line, paid once each.
  var ACH_T = [null, ['브론즈', 'I', 300], ['실버', 'II', 800], ['골드', 'III', 2000], ['플래티넘', 'IV', 5000], ['레전드', 'V', 12000]];   // reward in Y코인 for a big club; smaller clubs get less, at least 40%
  var ACH = [
    ['capsule3', '🔮', '시즌 예언가', '시즌 전 예상 세 가지 이상 적중', [3], '개', 'stamp'],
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
    ['deck', '🃏', '덱 마스터', '시즌 덱 최고 등급 (D·C·B·A·S)', [1, 2, 3, 4, 5], '단계'],
    ['dkpts', '🎯', '덱 점수 수집가', '경기마다 딴 덱 점수 합계', [100, 300, 600, 1200, 2500], '점']   // coin-d-v1 (jacob 12-22 "코인도 추천하는거 넣어"): 시즌 덱이 실제 경기 기록으로 딴 점수 (mod-deckpts.js) pays through the same steps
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
  // 🏆 도전 업적 (jacob 2026-12-02): hard feats, funny/bittersweet ones, all read from the match's own record.
  // Shown with their conditions so there is something to chase. Pay by rarity (× club size like the rest); again later 25%, 5 a season.
  // [key, icon, name, how, pay (set below), grade 0 웃픈 · 1 희귀 · 2 영웅 · 3 전설 · 4 신화, 1 = once a season]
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
  var FEAT_UP = { poker: 'hat', five: 'poker', dhat: 'five', ast4: 'ast3', hatast: 'hat', run15: 'run8', both90: 'eq90', come3: 'comeht', giant: 'top', ogboth: 'og', gk3: 'gk2', gk5: 'gk3', b6all: 'b6half', b6dbl3: 'b6dbl', b6dblall: 'b6dbl3' };   // a bigger feat replaces the smaller one in the same match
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
  // fh-card-v1 (jacob 12-11 트리니티 pick ①): the top 경기 도전 of 영웅 grade or above (not the season-long ones) is written down here;
  // app.js cardsTick turns it into one '⚔️ 그날의 주역' card for the man who did it (team feats: our best-rated player). No coins.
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
    // album-v2 (jacob 12-08 '카드랑 업적 연결'): each stamp remembers the match it came from, so the card album can show it (per season, 40 max)
    try { var dS = (Y.state && Y.state.data) || {}, g0 = (dS.recent || [])[0] || {}, lm = dS.liveMatch && dS.liveMatch.match, gdS = String((lm && lm.date) || g0.date || dS.gameDate || '').slice(0, 10);
      A.hm = A.hm || {}; var HM = A.hm[sea] = A.hm[sea] || []; HM.push({ k: k, ic: h[1], nm: h[2], x: isX ? (h[5] || 0) + 1 : 0, gd: gdS, opp: String((lm ? (lm.home === dS.club ? lm.away : lm.home) : g0.opp) || '').slice(0, 30), n: A.hcnt[k] }); if (HM.length > 40) HM.splice(0, HM.length - 40); } catch (eHm) { }
    var base = Math.max(1000, Math.round(h[4] * 100 * Math.max(0.4, Math.min(1, shPerMatch() / 300000)) / 1000) * 1000), pay = 0;
    if (h[4] === 0 && !isX) base = 0;   // YagoBet 도장: no coins
    if (!again) pay = base; else if (base && (A.hsea[sk] || 0) < 5) { A.hsea[sk] = (A.hsea[sk] || 0) + 1; pay = Math.max(1000, Math.round(base * 0.25 / 1000) * 1000); }
    A.paid = (A.paid || 0) + pay; s.earned += pay; if (!again) A.fresh = (A.fresh || 0) + 1; fcSave(true);
    try { cardAdd('hid', h[1], h[2], h[3] + (again ? ' · ' + A.hcnt[k] + '회째' : '')); } catch (e) { }
    if (C && !QUIET) { C.alq = C.alq || []; C.alq.push({ ach: { icon: h[1], name: h[2] + (again ? ' ×' + A.hcnt[k] : ''), t: isX ? Math.max(2, Math.min(5, h[5] + 1)) : 4, hid: isX ? 0 : 1, lab: (isX ? (h[5] ? '🏆 ' + XG[h[5]][0] + ' 도전 업적' : '😂 웃픈 업적') : '') + (again ? (isX ? ' · ' : '🔁 ') + A.hcnt[k] + '회 달성' : ''), pay: pay, txt: h[3] + (again && !pay ? ' · 이번 시즌 보상은 다 받았어요' : '') }, at: Date.now() });
      (isX && !h[5] ? ['ㅋㅋㅋㅋㅋ 이게 업적이냐', '웃프다 진짜', h[2] + ' ㅋㅋㅋㅋ', '코인이라도 받자 ㅠ', '눈물의 보상금 ㅋㅋ', '박제 ㅋㅋㅋ'] : isX ? ['ㄷㄷㄷ ' + h[2], '이걸 해내네', '도전 업적 깼다!!', '박제 가자', 'ㅊㅊㅊ', '레전드 경기'] : ['숨겨진 업적 ㄷㄷ', '이런 것도 있었어?', h[2] + ' ㅋㅋㅋ', '박제 가자', 'ㅊㅊㅊ']).forEach(function (tx, i) { var w = pickChatter(i % 2 ? 'crowd' : 'jjin'); if (w && chance(0.8)) C.q.push({ at: Date.now() + 1500 + i * rint(600, 1200), who: w, tpl: tx, x: {}, echo: 1 }); }); C.q.sort(function (x, y) { return x.at - y.at; }); }
  }
  // 🧠 감독 보너스 (jacob: "감독이 잘한 것들은 추가 코인"): a sub of ours scores or sets one up, a team talk lands well.
  // A small extra on top of the match money: 8% / 5% / 6% of a match, at most 3 a match.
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
        if (e.k === 'talk' && e.good) mgrPay(0.06, '🔥', '라커룸 버프!', e.txt || '선수들 사기가 올랐어요', ['라커룸 토크 먹혔다', '눈빛이 달라졌어 ㄷㄷ', '감독님 연설 뭐라 했길래', '후반 기대된다']);
        else if (e.k === 'halftime' && e.good) mgrPay(/대역전/.test(e.txt || '') ? 0.1 : 0.07, '🔁', '하프타임 용병술!', e.txt || '하프타임 뒤 경기를 뒤집었어요', ['하프타임에 뭐 한 거야 ㄷㄷ', '후반 완전 다른 팀', '감독님 라커룸 명연설', '이게 용병술이다']);
        else if (e.k === 'sub' && e.good) mgrPay(0.04, '🔄', '교체 성공!', e.txt || '바꿔 넣은 선수가 더 잘했어요', ['교체 잘했다', '들어온 애가 훨 낫네', '감독님 눈 정확']);
        else if (e.k === 'tweak' && e.good) mgrPay(0.05, '🧩', '전술 적중!', e.txt || '바꾼 전술이 통했어요', ['전술 바꾸니까 바로 되네', '감독님 수 읽었다', 'ㄹㅇ 전술가']); }); } catch (e) { }
  }
  // 🃏 팬 카드: a big moment kept as a card, with the five chat lines around it on the back
  function cardAdd(kind, icon, title, sub, quote) {
    var s = shop(); if (!s || !C) return; s.cards = s.cards || []; var sn = C.snap || {};
    var lines = C.msgs.filter(function (x) { return x.who && !x.sys && x.html; }).slice(-5).map(function (x) { return { n: x.who.nick, t: String(x.html || '').replace(/<[^>]+>/g, '').slice(0, 60) }; });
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
  // 🗳️ 팬 투표 MOM: after the final whistle the room votes; set beside the real ratings
  function momVote(sn) {
    if (!C || C.voted || C.so || (C.post && Date.now() >= C.overAt + 39000)) return; C.voted = 1; var men = (sn.men || []).filter(function (p) { return p.name && p.rating; }); if (men.length < 3) return;
    var sc = men.map(function (p) { var v = (+p.rating || 6) + (p.goals || 0) * 1.1 + (p.assists || 0) * 0.6 + Math.random() * 0.7; return { p: p, v: v }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4);
    var wsum = 0; sc.forEach(function (x) { x.w = Math.exp(x.v * 0.9); wsum += x.w; }); var pct = sc.map(function (x) { return Math.round(x.w / wsum * 100); }); pct[0] += 100 - pct.reduce(function (a, b) { return a + b; }, 0);
    var byR = men.slice().sort(function (a, b) { return b.rating - a.rating; }), rRank = function (p) { return byR.indexOf(p) + 1; };
    var votes = Math.round(C.viewers * (0.15 + Math.random() * 0.12)), top = sc[0].p, rTop = byR[0];
    var verdict = top === rTop ? '👍 팬과 평점이 같은 선수를 골랐어요.' : '🤔 팬과 평점이 엇갈렸어요. ' + esc(window.YG.jos(last(rTop.name), '은', '는')) + ' 평점 1위인데 팬 투표는 ' + (sc.map(function (x) { return x.p; }).indexOf(rTop) + 1 || '5+') + '위예요.';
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
  // 🧠 단골 팬 기억: lines built only from what this chat really saw (past matches, MOM votes, bets)
  function memBuild() {
    var s = shop(); if (!s || !C) return []; var o = C.ctx.os, L = [], lg = s.log || [], ml = s.momLog || [], bl = s.betLog || [];
    var gd0 = String(((Y.state && Y.state.data) || {}).gameDate || '').slice(0, 10), past = function (x) { return !(/^\d{4}-\d\d-\d\d$/.test(gd0) && /^\d{4}-\d\d-\d\d/.test(String(x && x.day || '')) && String(x.day).slice(0, 10) >= gd0); };   // past-only-v1: a chat log line dated today or later (an old save loaded again) is not remembered aloud; the log stays
    lg = lg.filter(past); ml = ml.filter(past); bl = bl.filter(past);
    // mem-real-v1 (PC 12-23 '지난번 웨스트햄전 0-1 기억하는 사람', 실제 지난 맞대결은 3-2 승): the chat's own log also holds matches that were
    //   played and never saved. A past match is remembered aloud only when the game's own fixture list has that day with that score.
    try { var FX = (((Y.state && Y.state.data) || {}).fixtures || []).filter(function (g) { return g && /^\d{4}-\d\d-\d\d/.test(String(g.d || '')) && /^[WDL]$/.test(g.r || ''); }), fxD = FX.map(function (g) { return String(g.d).slice(0, 10); }).sort(),
        fxOk = function (x) { var day = String(x && x.day || '').slice(0, 10); if (!FX.length || !/^\d{4}-\d\d-\d\d$/.test(day) || day < fxD[0] || day > fxD[fxD.length - 1]) return true;   // outside the list the game gave (an earlier season): nothing to check against
          var f = FX.filter(function (g) { return String(g.d).slice(0, 10) === day; })[0]; if (!f) return false; return f.gf == null || f.ga == null || String(x.sc) === f.gf + '-' + f.ga; }; lg = lg.filter(fxOk); } catch (e) { }
    var vs = lg.filter(function (x) { return x.opp === o; }); if (vs.length) { var v = vs[0], p = String(v.sc).split('-').map(Number), r = p[0] > p[1] ? 'W' : p[0] < p[1] ? 'L' : 'D';
      L.push(r === 'W' ? '지난번 ' + o + '전 ' + v.sc + ' 기억함? 오늘도 그대로 가자' : r === 'L' ? '지난번 ' + o + '전 ' + v.sc + ' 기억하는 사람… 오늘은 갚자' : '지난번 ' + o + '전 ' + v.sc + ' 무승부였지 오늘은 끝내자');
      if (vs.length >= 3) { var w = vs.filter(function (x) { var q = String(x.sc).split('-').map(Number); return q[0] > q[1]; }).length; L.push('우리 채팅 생기고 ' + o + '랑 ' + vs.length + '번 했는데 ' + w + '번 이김'); } }
    var mv = ml.filter(function (x) { return x.opp === o; })[0]; if (mv) L.push('지난 ' + o + '전 팬 MOM ' + mv.name + '였다 ' + mv.pct + '%');
    var run = 0, kind = ''; for (var i = 0; i < Math.min(8, lg.length); i++) { var q = String(lg[i].sc).split('-').map(Number), r2 = q[0] > q[1] ? 'W' : q[0] < q[1] ? 'L' : 'D'; if (!i) kind = r2; if (r2 !== kind) break; run++; }
    if (run >= 3 && kind === 'W') L.push('요즘 ' + run + '연승 중임 이거 깨지면 안 됨'); else if (run >= 3 && kind === 'L') L.push(run + '연패째… 오늘은 끊자'); else if (run >= 3 && kind === 'D') L.push(run + '경기 연속 무승부 ㅋㅋ 오늘은 결판');
    if (bl.length >= 4) { var hit = bl.filter(function (b) { return b.pick === b.res; }).length; L.push('감독님 승부 예측 ' + bl.length + '번 중 ' + hit + '번 맞힘 ㅋㅋ'); }
    var mc = s.momCnt || {}, best = Object.keys(mc).sort(function (a, b) { return mc[b] - mc[a]; })[0]; if (best && mc[best] >= 3) L.push(last(best) + ' 팬 MOM만 ' + mc[best] + '번째 ㄷㄷ');
    return L;
  }
  // fun-A 단골 팬 v2: each regular remembers their own things — the favourite player (picked, sulks when sold, cheers
  // when he starts), the manager's last press conference, and their own score call (settled at full time, recalled next match).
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
    if (!C || C.over || !C.mem || !C.mem.length || (C.memN || 0) >= 4) return; var now = Date.now(); if (now < (C.memAt || 0)) return;
    var regs = C.roster.filter(function (w) { var f = FC && FC.fans[w.nick]; return !w.staff && f && (f.n || 0) >= 8; }); if (!regs.length) return;
    var line = C.mem.shift(), w = line && line.who ? C.roster.filter(function (x) { return x.nick === line.who; })[0] || rnd(regs) : rnd(regs), f = FC.fans[w.nick]; if (line && line.t) line = line.t;
    if ((f.n || 0) >= 30 && chance(0.35) && !C.memSelf) { C.memSelf = 1; C.mem.unshift(line); line = '나 이 채팅 ' + f.n + '경기째 개근 중' + (f.since ? ' (' + f.since + '부터)' : ''); }
    C.q.push({ at: now, who: w, tpl: line, x: {}, mem: 1 }); C.memN = (C.memN || 0) + 1; C.memAt = now + rint(150000, 300000);
  }
  // fc-runs-v1: results not watched in Yagobi (instant result) still count for the win run and the losing run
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
    if (k === 'dkpts') { try { var dd = Y.state && Y.state.data, DP = dd && Y.loadJson(Y.careerKey(dd, 'deckpts'), null); return DP ? +DP.total || 0 : 0; } catch (e) { return 0; } }
    if (k === 'dex' || k === 'deck') { try { var ci = Y.collect && Y.collect(); return ci ? ci[k] || 0 : 0; } catch (e) { return 0; } }
    return st[k] || 0;
  }
  function achPay(t) { var k = Math.max(0.4, Math.min(1, shPerMatch() / 300000)); return Math.max(1000, Math.round(ACH_T[t][2] * 100 * k / 1000) * 1000); }
  function achLevel(a) { var v = achVal(a[0]), t = 0; a[4].forEach(function (x, i) { if (v >= (a[0] === 'coin' ? x * 100 : x)) t = i + 1; }); return t; }
  function achFmt(a, x) { return a[0] === 'coin' ? won(x * 100) : (x >= 10000 ? (Math.round(x / 1000) / 10) + '만' : x.toLocaleString('ko-KR')) + a[5]; }
  // title-ach-v1 (jacob 12-11 "전부 이대로"): 감독 칭호 are no longer bought. Each one opens by a career record; owned ones stay.
  function tyTro() { var d = Y.state && Y.state.data, n = 0; ((d && d.careerSeasons) || []).forEach(function (x) { var t = x && x.trophies; if (Array.isArray(t)) n += t.length; else if (t) n += String(t).split(/[,·/]/).filter(function (q) { return q.trim(); }).length; }); return n; }
  function tyOut(re) { var d = Y.state && Y.state.data; return ((d && d.careerSeasons) || []).filter(function (x) { return x && re.test(String(x.outcome || '')); }).length; }
  function tyH(k) { var s = shop(), A = s && s.ach || {}; return (A.hcnt || {})[k] || ((A.hid || {})[k] ? 1 : 0); }
  function tySt(k) { var st = ((shop() || {}).ach || {}).st || {}; return st[k] || 0; }
  var TITLE_REQ = {
    tactic: [function () { return tySt('win'); }, 25, '승리 25번'], wall: [function () { return tySt('cs'); }, 25, '무실점 25경기'], roman: [function () { return tySt('goals'); }, 8, '4골 이상 경기 8번'],
    iron: [function () { return tySt('streak'); }, 5, '5연승'], magic: [function () { return tySt('streak'); }, 8, '8연승'], prof: [function () { return tySt('match'); }, 100, '함께한 경기 100번'],
    hype: [function () { return tySt('view'); }, 32000, '시청자 3.2만 명'], giant: [function () { return tyH('gk2') + tyH('gk3') + tyH('gk5'); }, 3, '자이언트 킬링 3번'],
    promo: [function () { return tyOut(/승격/); }, 1, '승격 한 번'], escape: [function () { return tyOut(/잔류/); }, 1, '강등권에서 잔류 한 번'], youth: [function () { return tyH('teen'); }, 1, '10대 해트트릭'],
    king: [tyTro, 1, '트로피 1개'], legend: [tyTro, 5, '트로피 5개'], goat: [tyTro, 10, '트로피 10개'],
    final: [function () { return tySt('final'); }, 1, '결승 · 유럽 대회 승리'], euro: [function () { return tySt('final'); }, 3, '결승 · 유럽 대회 3승'],
    loyal: [function () { return tySt('match'); }, 50, '함께한 경기 50번'], veteran: [function () { var s = shop(); return Object.keys(s && s.sea || {}).length; }, 3, '3시즌 함께']
  };
  function titleList() { var g = shCat('title'); if (!g) return []; var s = shop() || {}, eq = (s.eq || {}).title || 'base';
    return g.items.filter(function (it) { return shOwn('title', it[0]) || !(/^dx_/.test(it[0]) && RETIRE[it[0].slice(3)]) && (TITLE_REQ[it[0]] || it[4]); }).map(function (it) { var id = it[0], R = TITLE_REQ[id], v = 0, own = shOwn('title', id); try { v = R ? +R[0]() || 0 : 0; } catch (e) { }
      return { id: id, icon: it[3], name: it[1], own: own, on: eq === id, need: R ? R[2] : it[4] ? shReqTxt(it[4]) : '', v: v, goal: R ? R[1] : 0, pct: R ? Math.min(100, Math.round(v / R[1] * 100)) : own ? 100 : 0, at: ((s.ach || {}).tu || {})[id] || 0 }; }); }
  function titleTick() { var s = shop(); if (!s || IS_OV) return; wtMirror(); achSt(); var A = s.ach, n = 0; A.tu = A.tu || {};
    Object.keys(TITLE_REQ).forEach(function (id) { if (shOwn('title', id)) return; var R = TITLE_REQ[id], v = 0; try { v = +R[0]() || 0; } catch (e) { } if (v < R[1]) return;
      s.own['title.' + id] = 1; A.tu[id] = Date.now(); n++; var it = shItem('title', id);
      if (A.tinit) try { if (Y.onNote) Y.onNote('🎖', '감독 칭호 열림 · ' + (it ? it[3] + ' ' + it[1] : id), R[2] + ' 달성 · 기록실 › 업적 › 🎖 칭호에서 달 수 있어요'); } catch (e) { } });
    (shCat('title') || { items: [] }).items.forEach(function (it) { if (!/^trk:/.test(it[4] || '') || shOwn('title', it[0]) || !shReqOk(it[4])) return; s.own['title.' + it[0]] = 1; A.tu[it[0]] = Date.now(); n++;   // 시즌 트랙 완주 칭호: free once that season ended
      if (A.tinit) try { if (Y.onNote) Y.onNote('🎖', '감독 칭호 열림 · ' + it[3] + ' ' + it[1], '시즌 트랙 완주 · 기록실 › 업적 › 🎖 칭호에서 달 수 있어요'); } catch (e) { } });
    if (!A.tinit) A.tinit = 1;   // first run on an old career: titles open quietly, no bell flood
    if (n) fcSave(true); }
  function achCheck() {
    if (noPay()) return;
    var s = shop(); if (!s) return; achSt(); var A = s.ach, n = 0, GOT = []; fcV520();
    try { titleTick(); } catch (e) { }
    ACH.forEach(function (a) { if (a[6] === 'stamp' || ACH_CUT[a[0]]) return; var lv = achLevel(a); for (var t = 1; t <= lv; t++) { var key = a[0] + '.' + t; if (A.got[key]) continue;
      // first run on an old career: steps already passed are marked without paying (no flood), only the next step pays
      if (!A.init) { A.got[key] = -1; continue; }
      var pay = achPay(t); A.got[key] = Date.now(); A.paid += pay; s.earned += pay; A.fresh = (A.fresh || 0) + 1; n++;
      GOT.push({ icon: a[1], name: a[2], t: t, pay: pay, txt: a[3] + ' ' + achFmt(a, a[4][t - 1]).replace(/<[^>]+>/g, '') + ' 달성' });
      if (C && !C.over) {
        var pool = t >= 4 ? ['ㄷㄷㄷ 업적 ' + ACH_T[t][0], '우리 채널 역사다', '{a} 실화냐', '이건 박제각', 'ㅊㅊㅊㅊㅊㅊ'] : ['ㅊㅋㅊㅋ', '오 업적 ㅋㅋ', '{a} 축하', 'ㄱㄱ 다음 단계', 'ㅊㅋ'];
        for (var q = 0, cnt = t >= 4 ? rint(4, 7) : rint(1, 3); q < cnt; q++) { var w = pickChatter(chance(0.6) ? 'crowd' : 'jjin'); if (w) C.q.push({ at: Date.now() + 1200 + q * rint(500, 1100), who: w, tpl: rnd(pool).replace(/\{a\}/g, esc(a[2])), x: {}, echo: 1 }); }
        C.q.sort(function (x, y) { return x.at - y.at; }); } } });
    // one card per step; several at once become one card (no 7-second queue)
    if (GOT.length && C && !C.over && !QUIET) { C.alq = C.alq || []; if (GOT.length <= 2) GOT.forEach(function (g) { C.alq.push({ ach: g, at: Date.now() }); });
      else { var mx = 1, sum = 0; GOT.forEach(function (g) { mx = Math.max(mx, g.t); sum += g.pay; }); C.alq.push({ ach: { icon: '🏅', name: '업적 ' + GOT.length + '개', multi: 1, t: mx, pay: sum, txt: GOT.slice(0, 4).map(function (g) { return g.name + ' ' + ACH_T[g.t][1]; }).join(' · ') + (GOT.length > 4 ? ' 외 ' + (GOT.length - 4) + '개' : '') }, at: Date.now() }); } }
    if (!A.init) A.init = 1;
    if (n || !A.saved) { A.saved = 1; fcSave(true); if (n && SH_OPEN) shDraw(); }
  }
  function achHtml() {
    var s = shop(), A = s.ach || { got: {}, paid: 0 }, done = 0, AL = ACH.filter(function (a) { return a[6] !== 'stamp' && !ACH_CUT[a[0]] && !(QUIET && QX[a[0]] && !achLevel(a)); }), all = AL.length * 5;
    var rows = AL.map(function (a) { var lv = achLevel(a), v = achVal(a[0]), nx = lv < 5 ? a[4][lv] * (a[0] === 'coin' ? 100 : 1) : null, pv = lv ? a[4][lv - 1] * (a[0] === 'coin' ? 100 : 1) : 0; done += lv;
      var pct = nx ? Math.max(0, Math.min(100, (v - pv) / (nx - pv) * 100)) : 100;
      return '<div class="ach-r lv' + lv + '"><i class="ach-ic">' + a[1] + '</i><div class="ach-m"><b>' + esc(a[2]) + (lv ? ' <em class="ach-t at' + lv + '">' + ACH_T[lv][0] + '</em>' : '') + '</b><small>' + esc(a[3]) + ' ' + (a[0] === 'coin' ? won(v) : achFmt(a, v).replace(/[^\d.,만]+$/, '') ) + (nx ? ' / ' + achFmt(a, a[4][lv]) : ' · 모두 달성') + '</small><u><span style="width:' + pct.toFixed(1) + '%"></span></u></div>'
        + '<div class="ach-st">' + [1, 2, 3, 4, 5].map(function (t) { return '<i class="at' + t + (t <= lv ? ' on' : '') + '" title="' + ACH_T[t][0] + ' · ' + esc(a[3]) + ' ' + esc(String(a[0] === 'coin' ? wonT(a[4][t - 1] * 100) : a[4][t - 1].toLocaleString('ko-KR') + a[5])) + ' · 보상 ' + wonT(achPay(t)) + '"></i>'; }).join('') + '</div>'
        + '<div class="ach-pay">' + (nx ? '+' + won(achPay(lv + 1)) : '✓') + '</div></div>'; }).join('');
    // Career stamp, independent of the five paid levels and their notification feed.
    if (Y.state.data && Y.capsuleBadge && Y.capsuleBadge(Y.state.data)) {
      var badge = ACH.filter(function (a) { return a[0] === 'capsule3'; })[0];
      rows += '<div class="ach-r lv5"><i class="ach-ic">' + badge[1] + '</i><div class="ach-m"><b>' + badge[2] + '</b><small>' + badge[3] + '</small></div><div class="ach-st"></div><div class="ach-pay">달성</div></div>';
      all++; done++;
    }
    A.fresh = 0; var HD = A.hid || {}, hn = ACH_H.filter(function (h) { return HD[h[0]]; }).length;
    rows += '<div class="ach-hh">🔒 숨겨진 업적 <small>' + hn + ' / ' + ACH_H.length + ' · 조건은 이뤄야 보여요 · 처음엔 전액, 다시 하면 25% (시즌마다 5번까지)</small></div>' + ACH_H.map(function (h) { var got = HD[h[0]];
      return '<div class="ach-r hid' + (got ? ' lv5' : '') + '"><i class="ach-ic">' + (got ? h[1] : '❔') + '</i><div class="ach-m"><b>' + (got ? esc(h[2]) + ' <em class="ach-t at4">' + ((A.hcnt || {})[h[0]] > 1 ? A.hcnt[h[0]] + '회 달성' : '발견') + '</em>' : '???') + '</b><small>' + (got ? esc(h[3]) : '아직 아무도 모르는 업적이에요') + '</small></div><div class="ach-st"></div><div class="ach-pay">' + (h[4] === 0 ? '도장' : got ? '다시 +' + won(Math.max(1000, Math.round(h[4] * 25 * Math.max(0.4, Math.min(1, shPerMatch() / 300000)) / 1000) * 1000)) : '+?') + '</div></div>'; }).join('');
    var xn = ACH_X.filter(function (h) { return HD[h[0]]; }).length, kk = Math.max(0.4, Math.min(1, shPerMatch() / 300000));
    rows += '<div class="ach-hh">🏆 도전 업적 <small>' + xn + ' / ' + ACH_X.length + ' · 처음엔 전액, 다시 하면 25% (시즌마다 5번까지) · 시즌 기록은 시즌마다 한 번</small></div>' + [4, 3, 2, 1, 0].map(function (g) {
      return '<div class="ach-xg xg' + g + '">' + (g ? '◆ ' + XG[g][0] : '😂 웃픈 업적') + '</div>' + ACH_X.filter(function (h) { return h[5] === g; }).map(function (h) { var got = HD[h[0]], n = (A.hcnt || {})[h[0]] || 0;
        return '<div class="ach-r xg' + g + (got ? ' lv5' : '') + '"><i class="ach-ic">' + h[1] + '</i><div class="ach-m"><b>' + esc(h[2]) + (got ? ' <em class="ach-t at' + Math.max(2, Math.min(5, g + 1)) + '">' + (n > 1 ? n + '회' : '달성') + '</em>' : '') + '</b><small>' + esc(h[3]) + '</small></div><div class="ach-st"></div><div class="ach-pay">' + (got ? '다시 +' + won(Math.max(1000, Math.round(h[4] * 25 * kk / 1000) * 1000)) : '+' + won(Math.max(1000, Math.round(h[4] * 100 * kk / 1000) * 1000))) + '</div></div>'; }).join(''); }).join('');
    return '<section class="sh-g ach"><div class="ach-hd"><div><b>🏅 꾸준히 쌓는 업적</b><small>' + (QUIET ? '단계마다 ' + CUR.name + '을 받아요. 경기가 끝날 때마다 지갑에 바로 들어오고, 시즌이 끝나면 🏁 보너스가 한 번 더 와요.' : '경기 수입에 얹어 주는 깜짝 보너스예요. 단계마다 한 번씩 받아요.') + '</small></div><div class="ach-sum"><span>' + done + ' / ' + all + '</span><small>받은 보너스 ' + won(A.paid || 0) + '</small></div></div>' + rows + '</section>';
  }
  // small samples on each card
  // 🖥️ shop card sample for scoreboard skins (scoreboards thread): a ~150×44 mini board drawn by CSS (.sh-sbst.k-<id>)
  function shSbst(id) { return '<span class="sh-sbst k-' + String(id || 'base').replace(/[^a-z0-9]/g, '') + '"><i class="t h">HOM</i><b class="d h">2</b><em></em><b class="d a">1</b><i class="t a">AWY</i><u></u></span>'; }
  (function () { if (document.getElementById('ysk-sbs')) return; var st = document.createElement('style'); st.id = 'ysk-sbs'; st.textContent = "/* shop card sample: scoreboard skins (scoreboards thread). Team colours are fixed sample colours. */\n.sh-sbst { --hc: #d71920; --ac: #1d4ed8; --bg: #1a1030; --tb: #0e1422; --pl: rgba(14,20,34,.92); --dg: #fff; --tk: #fff;\n  position: relative; display: inline-flex; align-items: center; width: 150px; height: 44px; padding: 0 6px; border-radius: 8px; overflow: hidden; background: var(--bg); font-weight: 900; isolation: isolate; }\n.sh-sbst .t { --c: var(--hc); flex: 1; height: 24px; display: grid; place-items: center; font-style: normal; font-size: 10px; letter-spacing: .04em; color: var(--tk); background: var(--tb); border-radius: 4px 0 0 4px; }\n.sh-sbst .t.a { --c: var(--ac); border-radius: 0 4px 4px 0; }\n.sh-sbst .d { width: 20px; height: 30px; display: grid; place-items: center; font-size: 19px; color: var(--dg); background: var(--pl); }\n.sh-sbst em { width: 12px; height: 30px; background: var(--pl); position: relative; } .sh-sbst em::after { content: \"\"; position: absolute; left: 3px; top: 11px; width: 6px; height: 6px; border-radius: 50%; background: #e5e7eb; }\n.sh-sbst u { position: absolute; inset: 0; z-index: -1; pointer-events: none; }\n/* basic looks */\n.sh-sbst.k-base { --bg: linear-gradient(135deg, #2a1748, #120a24);  }\n.sh-sbst.k-base .t.a { background: radial-gradient(ellipse 60% 90% at 20% 50%, color-mix(in srgb, var(--c) 50%, transparent), transparent); }\n.sh-sbst.k-minimal { --bg: #f4f6fb; --tb: transparent; --tk: #0b1020; --pl: transparent; --dg: #0b1020; box-shadow: inset 0 0 0 1px #d5dbe6; }\n.sh-sbst.k-gloss {  --pl: linear-gradient(180deg, #3b2a6e, #1a1036); }\n.sh-sbst.k-slim .t, .sh-sbst.k-slim .d, .sh-sbst.k-slim em { height: 18px; } .sh-sbst.k-slim { --tb: #111827; --pl: #f4f6fb; --dg: #0b1020; } .sh-sbst.k-slim .t { box-shadow: inset 3px 0 0 var(--c); }\n.sh-sbst.k-split .t { height: 32px; background: var(--c); font-style: italic; } .sh-sbst.k-split { --pl: transparent; }\n.sh-sbst.k-flat {  --pl: #14161c; }\n.sh-sbst.k-bcast { --tb: linear-gradient(180deg, #1b2438, #0c1222); --pl: #fff; --dg: #0b1020; } .sh-sbst.k-bcast .t { box-shadow: inset 4px 0 0 var(--c); } .sh-sbst.k-bcast .t.a { box-shadow: inset -4px 0 0 var(--c); }\n/* animated */\n@keyframes shSk { from { transform: translateY(0); } to { transform: translateY(var(--sy, 20px)); } }\n@keyframes shBl { 50% { opacity: .3; } }\n.sh-sbst.k-arcade { --bg: #0d0b24;  --pl: #000; --dg: #ffe066; font-family: ui-monospace, Consolas, monospace; } .sh-sbst.k-arcade .d { text-shadow: 2px 2px 0 #e0306a; } .sh-sbst.k-arcade u { background: radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1.5px 1.5px at 70% 70%, #81e6ff, transparent); animation: shBl 1s steps(1) infinite; }\n.sh-sbst.k-neon { --bg: #0a0414; --tb: transparent; --pl: transparent; --dg: #fff; } .sh-sbst.k-neon .t { box-shadow: inset 0 0 0 1.5px var(--c), 0 0 6px var(--c); border-radius: 5px; } .sh-sbst.k-neon .d { text-shadow: 0 0 6px #ff3df2, 0 0 12px #ff3df2; animation: shBl 2.4s infinite; } .sh-sbst.k-neon .d.a { text-shadow: 0 0 6px #2bf0ff, 0 0 12px #2bf0ff; }\n.sh-sbst.k-led { --bg: #07080a; --tb: #050505; --pl: #050505; --dg: #ffb21e; --tk: #ffcf5a; font-family: ui-monospace, Consolas, monospace; } .sh-sbst.k-led .d { text-shadow: 0 0 6px #ff9500; }\n.sh-sbst.k-synth { --bg: linear-gradient(180deg, #1a0638, #b8236b 70%, #ff8a3d); --tb: rgba(20,4,40,.8); --pl: rgba(14,2,30,.85); --dg: #8fc7ff; } .sh-sbst.k-synth u { top: 60%; background: linear-gradient(90deg, rgba(255,80,220,.8) 1px, transparent 1px) 0 0 / 12px 100%, linear-gradient(0deg, rgba(255,80,220,.8) 1px, transparent 1px) 0 0 / 100% 6px; --sy: 6px; animation: shSk .6s linear infinite; }\n.sh-sbst.k-chrome { --tb: linear-gradient(180deg, #f6f8fb, #8b939e 50%, #d5dae1); --tk: #1b2230; --pl: linear-gradient(180deg, #4b525d, #14171c 50%, #3a404a); }\n.sh-sbst.k-flame { --bg: radial-gradient(120% 90% at 50% 130%, #c42204, #2a0703 70%); --tb: #2a0a05; --pl: #3a0c04; --dg: #ffb21e; } .sh-sbst.k-flame u { top: auto; height: 16px; background: radial-gradient(6px 14px at 15% 100%, #ffb21e, transparent), radial-gradient(7px 16px at 45% 100%, #ff5a1f, transparent), radial-gradient(6px 13px at 75% 100%, #ffd23e, transparent); animation: shBl .7s infinite; }\n.sh-sbst.k-storm { --bg: linear-gradient(180deg, #2a3348, #0a0d16); --tb: #151a28; --pl: #0f1420; --dg: #f4f8ff; } .sh-sbst.k-storm u { top: -20px; background: repeating-linear-gradient(105deg, transparent 0 8px, rgba(170,200,255,.3) 8px 9px, transparent 9px 18px); animation: shSk .5s linear infinite; }\n.sh-sbst.k-holo { --bg: #06182e; --tb: rgba(10,30,60,.6); --pl: rgba(4,14,32,.6); --dg: #f2feff; } .sh-sbst.k-holo u { background: linear-gradient(100deg, rgba(255,0,200,.25), rgba(0,255,240,.25), rgba(255,240,0,.2)) 0 0 / 300% 100%; animation: shBl 3s infinite; }\n.sh-sbst.k-night { --bg: radial-gradient(90% 70% at 50% 130%, #14532d, #050914 70%);  --pl: #0f1b33; } .sh-sbst.k-night u { background: linear-gradient(160deg, rgba(255,252,230,.35), transparent 40%), linear-gradient(200deg, rgba(255,252,230,.35), transparent 40%); animation: shBl 3s infinite; }\n.sh-sbst.k-aurora { --bg: linear-gradient(180deg, #030a1a, #0b2433); --tb: rgba(4,16,32,.7); --pl: rgba(3,12,26,.7); --dg: #f2fffb; } .sh-sbst.k-aurora u { background: linear-gradient(180deg, transparent, rgba(52,255,170,.45) 40%, rgba(120,140,255,.35) 60%, transparent); animation: shBl 4s infinite; }\n.sh-sbst.k-gold { --bg: #120c02; --tb: #2a1d06; --tk: #ffe7a3; --pl: linear-gradient(180deg, #fff1b8, #f2c94c 30%, #b8841c 62%, #e7b84a); --dg: #4a3104; }\n.sh-sbst.k-champ { --bg: radial-gradient(80% 120% at 50% 0%, #1e3a8a, #050d26);  --pl: linear-gradient(180deg, #fff6d0, #f2c94c 35%, #b8841c); --dg: #1e2a5a; } .sh-sbst.k-champ u { top: -20px; background: linear-gradient(#f2c94c, #f2c94c) 15% 20% / 3px 5px no-repeat, linear-gradient(#e11d48, #e11d48) 55% 60% / 3px 5px no-repeat, linear-gradient(#38bdf8, #38bdf8) 85% 30% / 3px 5px no-repeat, linear-gradient(#fff, #fff) 35% 80% / 3px 5px no-repeat; animation: shSk 1.6s linear infinite; }\n.sh-sbst.k-cosmic { --bg: radial-gradient(1px 1px at 20% 30%, #fff, transparent), radial-gradient(1px 1px at 80% 60%, #c7d2fe, transparent), #05030f; --tb: #1e0b46; --pl: radial-gradient(#7c3aed, #0b0620); }\n.sh-sbst.k-dragon { --bg: linear-gradient(180deg, #0b0b10, #14080a); --tb: #160606; --pl: #2a0a05; --dg: #ffb21e; --tk: #ffe3c4; } .sh-sbst.k-dragon u { top: auto; height: 14px; background: radial-gradient(70% 100% at 50% 100%, rgba(255,80,0,.6), transparent); animation: shBl 1.2s infinite; }\n.sh-sbst.k-base .t { --tb: radial-gradient(ellipse 60% 90% at 80% 50%, color-mix(in srgb, var(--c) 50%, transparent), transparent); }\n.sh-sbst.k-gloss .t { --tb: linear-gradient(180deg, color-mix(in srgb, var(--c) 80%, #fff), var(--c) 50%, color-mix(in srgb, var(--c) 70%, #000)); }\n.sh-sbst.k-flat .t { --tb: var(--c); }\n.sh-sbst.k-arcade .t { --tb: var(--c); }\n.sh-sbst.k-night .t { --tb: var(--c); }\n.sh-sbst.k-champ .t { --tb: var(--c); }\n@media (prefers-reduced-motion: reduce) { .sh-sbst u, .sh-sbst .d { animation: none !important; } }\n/* round 3 + rarity runners (전설 gold, 신화 prism) */\n.sh-sbst.k-glitch { --bg: #07040f; --tb: #120a22; --pl: #000; } .sh-sbst.k-glitch .d { text-shadow: 2px 0 0 #ff00c8, -2px 0 0 #00fff0; animation: shBl 1.3s steps(1) infinite; }\n.sh-sbst.k-sakura { --bg: linear-gradient(180deg, #3a1530, #c05a86); --tb: #ffe3ef; --tk: #5a1a3a; --pl: #5a1a3a; } .sh-sbst.k-sakura u { top: -20px; background: radial-gradient(3px 2px at 20% 30%, #ffc4dd 98%, transparent), radial-gradient(3px 2px at 70% 60%, #fff 98%, transparent), radial-gradient(3px 2px at 45% 85%, #ff9cc6 98%, transparent); animation: shSk 2s linear infinite; }\n.sh-sbst.k-ice { --bg: radial-gradient(120% 80% at 50% 0%, #1e5a86, #0a1f33); --tb: rgba(220,245,255,.2); --pl: linear-gradient(180deg, #e6f8ff, #aadcf5); --dg: #0a2d4a; } .sh-sbst.k-ice u { top: -20px; background: radial-gradient(1.5px 1.5px at 20% 30%, #fff, transparent), radial-gradient(1.5px 1.5px at 75% 70%, #fff, transparent); animation: shSk 2.4s linear infinite; }\n.sh-sbst.k-scarf { --bg: #0b1426; --pl: #fff; --dg: #0b1020; } .sh-sbst.k-scarf .t { border-radius: 4px; } .sh-sbst.k-scarf u { top: auto; height: 8px; background: repeating-linear-gradient(90deg, #d71920 0 8px, #fff 8px 11px, #1d4ed8 11px 19px, #fff 19px 22px); }\n.sh-sbst.k-galaxy { --bg: radial-gradient(60% 120% at 50% 50%, #1e1145, #05030f 70%); --tb: rgba(20,10,50,.75); --pl: radial-gradient(#3b1d7a, #0b0620); --dg: #fde68a; } .sh-sbst.k-galaxy u { background: conic-gradient(from 0deg, transparent, rgba(167,139,250,.5), transparent 30%, rgba(244,114,182,.4) 55%, transparent 70%); animation: shSpin 4s linear infinite; scale: 3; }\n.sh-sbst.k-phoenix { --bg: radial-gradient(60% 130% at 50% 40%, #7a1a04, #0b0202); --tb: #2a0a05; --tk: #fff1b8; --pl: #3a0c04; --dg: #ffd23e; } .sh-sbst.k-phoenix u { background: repeating-conic-gradient(rgba(255,178,30,.25) 0 8deg, transparent 8deg 18deg); animation: shSpin 8s linear infinite; scale: 3; }\n@keyframes shSpin { to { rotate: 360deg; } }\n.sh-sbst:is(.k-aurora, .k-gold, .k-champ, .k-galaxy) { box-shadow: 0 0 0 2px #f2c94c, 0 0 10px rgba(242,201,76,.5); }\n.sh-sbst:is(.k-cosmic, .k-dragon, .k-phoenix) { box-shadow: 0 0 0 2px #fff, 0 0 0 4px #ff3df2, 0 0 14px rgba(167,139,250,.7); }\n.sh-sbst.k-eclipse { --bg: radial-gradient(circle at 50% 50%, #020205 0 12px, #fffbe8 13px 15px, rgba(255,248,220,.35) 16px 30px, #020205 31px); --tb: #0a0a12; --tk: #fffbe8; --pl: rgba(2,2,5,.75); box-shadow: 0 0 0 2px #fffbe8, 0 0 16px rgba(255,255,255,.7); }\n.sh-sbst.k-eclipse u { background: repeating-conic-gradient(rgba(255,248,220,.5) 0 2deg, transparent 2deg 9deg); -webkit-mask: radial-gradient(circle, transparent 0 14px, #000 16px, transparent 40px); mask: radial-gradient(circle, transparent 0 14px, #000 16px, transparent 40px); animation: shSpin 10s linear infinite; }\n"; document.head.appendChild(st); })();
  // 2026-12-03 (jacob "미리보기에 이미지가 없어"): the caption preview shows the real 비서 photo (or the default face) in the
  // frame being tried on, instead of an empty grey circle. The wrapper's class beats the equipped frame on <html>.
  function shCapAv(fr) { var av = ''; try { av = Y.coachAv('') || ''; } catch (e) { } if (!av) return '<i></i>'; return '<span class="shfr cofr-' + (/^[a-z0-9]{2,12}$/.test(fr || '') ? fr : 'base') + '">' + av + '</span>'; }
  function ysMini(c, id) {
    // Generated from tests/palette.json alongside CSS and InFmLook. No image or overlay stylesheet on shop open.
    var ysPalette = /* YS_PALETTE */ {
      "muk":{"bg":"#161616","head":"#1B1B1B","cell":"#222222","line":"#2E2E2E","text":"#EDEDED","dim":"#BDBDBD","muted":"#8A8A8A","accent":"#F2B134","assist":"#EDEDED","warn":"#FF927F","radius":"3px"},
      "bcast":{"bg":"#0A0A0C","head":"#111114","cell":"#18181D","line":"#24242A","text":"#F4F5F7","dim":"#C9CCD3","muted":"#8B8F99","accent":"#F2B134","assist":"#9ACDFF","warn":"#FF8069","radius":"0px"},
      "sprint":{"bg":"#101419","head":"#171F27","cell":"#1E2831","line":"#34404B","text":"#F6F9FA","dim":"#C0CBD4","muted":"#94A6B4","accent":"#DEFF48","assist":"#75CCFF","warn":"#FF8069","radius":"2px"},
      "folio":{"bg":"#F8FBFF","head":"#EFF4FB","cell":"#E6EEF7","line":"#BDCDDF","text":"#111E33","dim":"#354963","muted":"#50627A","accent":"#143F87","assist":"#006A65","warn":"#AA2331","radius":"4px"},
      "manga":{"bg":"#FFFFFF","head":"#FFD400","cell":"#FFD400","line":"#111111","text":"#111111","dim":"#444444","muted":"#444444","accent":"#111111","assist":"#111111","warn":"#111111","radius":"0px"},
      "arcade":{"bg":"#0C0B2E","head":"#2A2890","cell":"#2A2890","line":"#5A59D8","text":"#FFFFFF","dim":"#C9CBFF","muted":"#C9CBFF","accent":"#FFE24A","assist":"#2EE6FF","warn":"#FF8DBB","radius":"0px"},
      "depart":{"bg":"#15171A","head":"#FFC61A","cell":"#34383F","line":"#5A6069","text":"#FFFFFF","dim":"#C9CED6","muted":"#C9CED6","accent":"#FFC61A","assist":"#FFFFFF","warn":"#FFC61A","radius":"4px"},
      "najeon":{"bg":"#1A0B0C","head":"#0F3A3D","cell":"#24100E","line":"#B88F45","text":"#F8EFDC","dim":"#E6D8BD","muted":"#E6D8BD","accent":"#E9CF8C","assist":"#8FE8D4","warn":"#E9CF8C","radius":"3px"},
      "jersey":{"bg":"#FFF6E4","head":"#FFF6E4","cell":"#ECDFC4","line":"#B08A4A","text":"#2C1015","dim":"#5C4334","muted":"#5C4334","accent":"#2C1015","assist":"#2C1015","warn":"#2C1015","radius":"8px"},
      "alley":{"bg":"#15101C","head":"#241A33","cell":"#241A33","line":"#FF5FAB","text":"#F3ECFF","dim":"#D5C9E6","muted":"#D5C9E6","accent":"#FFD95E","assist":"#4FDCFF","warn":"#FF8FA6","radius":"12px"},
      "snack":{"bg":"#FBFAF4","head":"#C3170F","cell":"#FFE75E","line":"#1B1B1B","text":"#1B1B1B","dim":"#4A4640","muted":"#4A4640","accent":"#B1140D","assist":"#1D4FA8","warn":"#B1140D","radius":"3px"},
      "bill":{"bg":"#F4F1E8","head":"#F4F1E8","cell":"#E4DFD0","line":"#161616","text":"#161616","dim":"#4A463D","muted":"#4A463D","accent":"#161616","assist":"#161616","warn":"#A3121A","radius":"0px"},
      "groovy":{"bg":"#FFF1CF","head":"#A3350C","cell":"#F7DC9F","line":"#4A1D0C","text":"#4A1D0C","dim":"#6B3A20","muted":"#6B3A20","accent":"#A3350C","assist":"#17605C","warn":"#A3350C","radius":"14px"},
      "crst":{"bg":"#173FA6","head":"#0F2E80","cell":"#12358F","line":"#3560CF","text":"#FFFFFF","dim":"#D3DEFF","muted":"#D3DEFF","accent":"#FFE08A","assist":"#FFFFFF","warn":"#FFC9B8","radius":"4px"},
      "hanji":{"bg":"#EFE6D2","head":"#EFE6D2","cell":"#E4D9C0","line":"#17130F","text":"#17130F","dim":"#554B3E","muted":"#554B3E","accent":"#A3201A","assist":"#17130F","warn":"#A3201A","radius":"2px"},
      "pure":{"bg":"#FFFFFF","head":"#F2F2F4","cell":"#F6F6F7","line":"#DCDCE0","text":"#1D1D1F","dim":"#5F5F65","muted":"#5F5F65","accent":"#0066CC","assist":"#0066CC","warn":"#C4261C","radius":"8px"},
      "dlab":{"bg":"#1C0E2F","head":"#2C1847","cell":"#341D52","line":"#5A3A80","text":"#FFFFFF","dim":"#D6C8EA","muted":"#D6C8EA","accent":"#FF6FA8","assist":"#D6C8EA","warn":"#FFB07A","radius":"0px"},
      "metro":{"bg":"#FFFFFF","head":"#1F4FD8","cell":"#EEF1F6","line":"#C4CAD4","text":"#14161A","dim":"#4B515A","muted":"#4B515A","accent":"#1F4FD8","assist":"#00794A","warn":"#B5300F","radius":"4px"},
      "isle":{"bg":"#37003C","head":"#37003C","cell":"#4A1750","line":"#7D5183","text":"#FFFFFF","dim":"#DCC8DF","muted":"#DCC8DF","accent":"#00FF85","assist":"#E4FF1A","warn":"#FF7AA8","radius":"10px"},
      "nova":{"bg":"#0B1354","head":"#070C33","cell":"#141D66","line":"#4F5AA0","text":"#FFFFFF","dim":"#C3CCF5","muted":"#C3CCF5","accent":"#9FD8FF","assist":"#9FD8FF","warn":"#FF9AC4","radius":"0px"},
      "fcut":{"bg":"#14181B","head":"#0D1113","cell":"#1D2327","line":"#323B42","text":"#FFFFFF","dim":"#B6C0C7","muted":"#B6C0C7","accent":"#0FE06A","assist":"#0FE06A","warn":"#FF7A7A","radius":"4px"},
      "medal":{"bg":"#0D1F17","head":"#0A2419","cell":"#1C2C22","line":"#3D493C","text":"#FFF3CF","dim":"#C8C0A0","muted":"#C8C0A0","accent":"#E2B85A","assist":"#8FE0B4","warn":"#FF947F","radius":"0px"},
      "debut":{"bg":"#FFFAF0","head":"#F2BF55","cell":"#F5F0E8","line":"#DAD8D4","text":"#16233F","dim":"#5E636D","muted":"#5E636D","accent":"#B93515","assist":"#1C5FB4","warn":"#A3240F","radius":"8px"},
      "duel":{"bg":"#FFFFFF","head":"#6F1020","cell":"#F4F5F5","line":"#DADADB","text":"#15161B","dim":"#5F6169","muted":"#5F6169","accent":"#A3142A","assist":"#1F4FA0","warn":"#9C0C20","radius":"0px"},
      "frost":{"bg":"#FFFFFF","head":"#0C2444","cell":"#F4F5F6","line":"#D8DCDF","text":"#0D2238","dim":"#52667C","muted":"#52667C","accent":"#0A5FA8","assist":"#0A6A4E","warn":"#B3261E","radius":"10px"},
      "term":{"bg":"#0A0A0A","head":"#241A09","cell":"#1D170C","line":"#4A391B","text":"#F1E6D3","dim":"#D9C7A4","muted":"#D9C7A4","accent":"#FFA726","assist":"#4DDB8A","warn":"#FF6A5C","radius":"0px"},
      "note":{"bg":"#FFFCF0","head":"#33271F","cell":"#F7F1DF","line":"#DDD3B8","text":"#23252B","dim":"#5F5948","muted":"#5F5948","accent":"#A3272B","assist":"#1F5F8A","warn":"#A3272B","radius":"3px"},
      "docu":{"bg":"#0D0C0F","head":"#0D0C0F","cell":"#1F1B21","line":"#322D35","text":"#F5F2EE","dim":"#C6C0BB","muted":"#B9B3AE","accent":"#FF8D84","assist":"#7EE2A4","warn":"#FF9B92","radius":"8px"},
      "tifo":{"bg":"#15171D","head":"#15171D","cell":"#242830","line":"#3A3F4A","text":"#F6F4EE","dim":"#C9CCD4","muted":"#B4B8C2","accent":"#F2C230","assist":"#8FD6A0","warn":"#FF9A86","radius":"6px"},
      "tick":{"bg":"#F6F0E4","head":"#A80E24","cell":"#FFFDF8","line":"#CFC5B0","text":"#1A1917","dim":"#5B554C","muted":"#5B554C","accent":"#A80E24","assist":"#1F6A48","warn":"#9C1F18","radius":"4px"},
      "knit":{"bg":"#FBF6EC","head":"#A80E24","cell":"#F0E6D3","line":"#DCCFB6","text":"#2A1A17","dim":"#5C4D46","muted":"#5C4D46","accent":"#A80E24","assist":"#1F5F8A","warn":"#A3240F","radius":"4px"},
      "pixel":{"bg":"#14253A","head":"#101D2C","cell":"#1B2F48","line":"#3A4D62","text":"#F3EAD6","dim":"#C6C0A9","muted":"#C6C0A9","accent":"#FFC94D","assist":"#8FD6A0","warn":"#FF9A86","radius":"0px"},
      "orbit":{"bg":"#1B162C","head":"#271F3E","cell":"#31264B","line":"#493A67","text":"#FAF8FF","dim":"#D8D0E7","muted":"#ADA0C9","accent":"#66F0CD","assist":"#C5A7FF","warn":"#FF907C","radius":"14px"}
    };
    var p = ysPalette[id], club = String((Y.state && Y.state.data && Y.state.data.color) || '');
    if (!/^#?[a-f0-9]{6}$/i.test(club)) club = '#0039A6';
    club = '#' + club.slice(-6);
    var n = parseInt(club.slice(1), 16), ink = (n >> 16) * .299 + (n >> 8 & 255) * .587 + (n & 255) * .114 > 148 ? '#111' : '#fff';
    function box(content, rules) { return '<span style="' + rules + '">' + content + '</span>'; }
    function chip(text, tone) {
      return box(text, 'display:inline-block;font-size:12px;line-height:18px;font-weight:900;padding:0 5px;background:' + p.cell + ';color:' + tone + ';border-radius:' + p.radius);
    }
    function row(left, right) {
      return box(left + right, 'display:flex;align-items:center;gap:4px;justify-content:space-between;padding:0 5px;min-width:0');
    }
    var h;
    if (c === 'ovset') {
      var broadcast = id === 'bcast', onHead = id === 'depart' ? '#15171A' : p.accent;
      h = box('54′　GOAL', 'display:block;letter-spacing:1px;padding:3px 6px;font-weight:900;background:' + (broadcast ? club : p.head) + ';color:' + (broadcast ? ink : onHead))
        + row('비센테', chip('7.8', p.accent));
    } else if (c === 'ovfjc') {
      var badge = box('9', 'font:900 19px/32px system-ui;text-align:center;width:32px;background:' + club + ';color:' + ink + ';border-radius:' + (id === 'orbit' ? '50%' : p.radius));
      var detail = box('비센테<br>' + chip('시즌 7골', p.accent), 'font-size:13px;font-weight:900;line-height:21px');
      h = row(id === 'folio' ? detail : badge, id === 'folio' ? badge : detail);
    } else if (c === 'ovpp') {
      h = row('비센테', chip('7.8', p.accent)) + row('스탠스필드', chip('7.4', p.assist));
    } else if (c === 'ovtop') {
      h = row('점유율', chip('64%', p.accent)) + box(box('', 'display:block;width:64%;height:6px;background:' + p.accent), 'display:block;margin:0 6px 3px;background:' + p.line);
    } else if (c === 'ovgoal') {
      h = box('GOAL', 'font:900 20px/22px system-ui;letter-spacing:2px;text-align:center;color:' + p.accent) + box('54′　비센테', 'text-align:center');
    } else if (c === 'cap') {
      h = row(chip('비서', p.warn), '72′') + box('교체를 추천해요', 'padding:0 5px');
    } else {
      h = row(chip('68′', p.accent), '타 구장') + row('리즈 득점', box('2–1', 'color:' + p.accent));
    }
    return '<span class="ys-mini" style="box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr);justify-items:stretch;align-items:center;width:100%;max-width:146px;height:58px;overflow:hidden;text-align:left;white-space:nowrap;font-size:12px;line-height:1.2;font-weight:700;padding:3px 1px;background:' + p.bg + ';color:' + p.text + ';border:1px solid ' + p.line + ';border-left:4px solid ' + club + ';border-radius:' + p.radius + (id === 'bcast' ? ';border-top:3px solid ' + p.accent : '') + '">' + h + '</span>';
  }
  function shSample(c, id, it) {
    if (ysItem(c, id)) return ysMini(c, id);
    if (id === 'base' && (c === 'ovset' || c === 'ovpp' || c === 'ovother')) return ysMini(c, 'muk');
    if (SH4[c + '-' + id] || c === 'tl') sh4Css();   // shop-new-20
    if (c === 'engr') return shExt('sample', id) || '<span class="sh-big">🏆</span>';   // v522x
    if (c === 'sbst') return shSbst(id);
    if (c === 'dth' || c === 'ltb') { var im = shImg(c, id); return '<span class="sh-dthp"' + (im ? ' style="background-image:url(' + im + ')"' : '') + '></span>'; }   // shop-img-v1
    if (SH9[c + '-' + id] || SH9_CATS[c]) { sh9Css(); var h9 = sh9Sample(c, id); if (h9) return h9; }   // shop9-v1
    if (SH10.indexOf(c) >= 0) { var t10 = shExt('sample10', c, id); if (t10) return t10; }   // shop10-v1
    if (c === 'title' || c === 'mascot' || WIDGET_CATS.indexOf(c) >= 0) return '<span class="sh-big">' + (it[3] || '·') + '</span>';
    if (c === 'emote') return '<span class="sh-emos">' + [].concat(it[3]).slice(0, 2).map(shEmoHtml).join('') + '</span>';   // prevfix-v1: two chips fit the tile (three were cut top and bottom)
    if (c === 'gear') return '<span class="sh-big">' + { mic: '🎙', cam: '📹', light: '💡', studio: '🏢', drone: '🚁' }[id] + '</span>';
    if (c === 'horn') return '<span class="sh-big">' + ({ base: '🔇', horn: '📯', crowd: '🙌', fanfare: '🎺', bells: '🔔', orch: '🎻', airhorn: '📢', drum: '🥁', choir: '🎶', anthem: '🎖️', myst: '🌌', train: '🚂', samul: '🥁', heart: '💓', ding: '🔔' }[id] || '🔊') + '</span>';
    if (c === 'entry') return '<span class="sh-ent ent-' + id + '">' + (id === 'base' ? '—' : { royal: '🎺 회장님 입장!', vip: '🟥 VIP 입장', wave: '👋 손 흔들며 입장', confetti: '🎊 꽃가루 입장', neon: '💡 네온 입장', legend: '🌟 전설이 왔다', myst: '🌌 신의 강림' }[id] || '✨ 입장') + '</span>';
    if (c === 'crown') return '<span class="sh-crs ysk-crown-' + id + '"><b>9.1</b></span>';
    if (c === 'rt') return '<span class="sh-rts ysk-rt-' + id + '"><b class="hi">8.2</b><b class="mid">7.1</b><b class="lo">6.5</b><b class="bad">5.8</b></span>';
    if (c === 'flow') return '<span class="sh-flow ysk-flow-' + id + '"><svg viewBox="0 0 100 36" preserveAspectRatio="none"><path class="ln us" d="M0 26 C 15 22, 22 6, 35 12 S 55 30, 68 14 S 88 4, 100 10"/><path class="ln them" d="M0 30 C 20 32, 40 26, 60 31 S 85 28, 100 30"/></svg></span>';
    if (c === 'pitch') return '<span class="sh-pitch ysk-pitch-' + id + '"><i></i><i></i><i></i><i></i><u></u></span>';
    if (c === 'goal') return '<span class="sh-goal ysk-goal-' + id + '"><b>GOAL</b></span>';
    if (c === 'sb') return '<span class="sh-sb ysk-sb-' + id + '"><b>2</b><i>:</i><b>1</b></span>';
    if (c === 'alert') return '<span class="sh-al ysk-alert-' + id + '"><i>🎁</i><b>' + won(1000000) + '</b></span>';
    if (c === 'nick') return '<span class="sh-nk ysk-nick-' + id + '"><b class="fc-n t-club">💚 찐팬37</b></span>';
    if (c === 'flag') { var FS2 = FLAG_ST; return '<span class="sh-fl ysk-flag-' + FS2[id] + '"><b>' + (it[3] ? esc(String(it[3]).replace(/\{c\}/g, '우리 팀')) : '—') + '</b></span>'; }
    if (c === 'voice' || c === 'speech' || c === 'frame' || c === 'gpack') return '<span class="sh-big">' + (it[3] || '🗣️') + '</span>';
    if (c === 'boost') return '<span class="sh-big">' + { base: '👁', hot: '🔥', trend: '📈', mega: '🚀' }[id] + '</span>';
    if (c === 'cap') return '<span class="sh-cap sk-' + id + '"><i></i><span><b>비서</b><em>앞서가요!</em></span></span>';
    if (c === 'bg') return '<span class="sh-bg ysk-bg-' + id + '"><i></i></span>';
    if (c === 'album') return '<span class="sh-alb ysk-album-' + id + '"><span class="ap"></span><span class="ap"></span><span class="ap"></span><span class="ap"></span></span>';   // shop-new-v1
    if (c === 'ccase') return '<span class="sh-ccs ysk-ccase-' + id + '"><i class="cc"><b class="cd">8.1</b></i></span>';
    if (c === 'paper') return '<span class="sh-ppr ysk-paper-' + id + '"><span class="mp-tz"><span class="mp-th"><i class="mh"></i><i class="ln"></i><i class="ln"></i></span><b>1면</b></span></span>';
    if (c === 'troom') return '<span class="sh-trm ysk-troom-' + id + '"><span class="cabinet"><i>🏆</i><u class="cab-board"></u></span></span>';
    if (OVP_CATS.indexOf(c) >= 0 || OVP_X.indexOf(c) >= 0) { ovpCss(); var US = esc(Y.state && Y.state.data && Y.state.data.club || '우리 팀'), K = ' class="ysk-' + c + '-' + id + (seaId(id) ? ' ysk-' + c + '-sea' : '') + '"', W = function (h) { return '<span class="ovpv"><span' + K + '>' + h + '</span></span>'; };   // ov-parts-v1 previews (with the name of his own club)
      if (c === 'ovchat') return W('<span class="ov-fan"' + (id === 'crest' && Y.state && Y.state.data && Y.state.data.hasCrest ? ' style="--ovp-crest:url(/img/crest?v=' + encodeURIComponent(Y.state.data.club || '').replace(/[()']/g, escape) + ')"' : '') + '><span class="ovf-h"><b>팬 채팅</b></span><span class="fc-m"><b class="fc-n">원정버스</b><span class="fc-t">스완 오늘 날았다</span></span><span class="fc-m"><b class="fc-n">홈석지기</b><span class="fc-t">1-0 지키자</span></span></span>');
      if (c === 'ovnick') return W('<span class="ov-fan"><span class="fc-m"><b class="fc-n">원정버스</b><span class="fc-t">가자!</span></span><span class="fc-m"><i class="fc-bd me">감독</i><b class="fc-n st-me">감독님</b> <span class="fc-t">교체 준비해</span></span></span>');
      if (c === 'ovtop') return W('<span class="gs gt gbc"><span class="gt-tab"><s>TABLE</s><b>순위</b></span><span class="gt-mid"><span class="gt-k">리그</span><span class="gt-v">4위 ▲2</span></span></span>');
      if (c === 'ovgoal') return W('<span class="gs gl tc" style="--gc:#7a1f2b"><span class="min">34\'</span><span class="tx">⚽ 스완 1–0</span></span>');
      if (c === 'ovpred') return W('<span class="fc-pred"><span class="fp-hd"><b>🎯 승부 예측</b><small>10분까지</small></span><span class="fp-opts"><span class="fp-o on"><b>우리 승</b><em>×1.80</em></span><span class="fp-o"><b>무</b><em>×3.40</em></span><span class="fp-o"><b>상대 승</b><em>×4.10</em></span></span></span>');
      if (c === 'ovbadge') return W('<span class="fpl-tbl"><span class="tr"><span class="fpl-nm">1 원정버스</span><span class="fpl-pts">41</span></span><span class="tr fpl-me"><span class="fpl-nm">2 감독님</span><span class="fpl-pts">38</span></span></span>');
      if (c === 'ovfjc') return W('<span class="fjc" style="display:block;width:132px;height:56px;padding:7px 9px;margin:0 auto;background:#161616;color:#ededed;border-radius:3px;text-align:left;font-size:11px;line-height:1.35"><b style="font-size:14px">쿡 <em style="color:#f2b134;font-style:normal">71′</em></b><br>시즌 9호 · 도움 스미스</span>');   // shop9-ov-v1 previews
      if (c === 'ovft') return W('<span class="gs gt gbc gt-ft wide"><span class="gt-tab"><s>FULL TIME</s><b>종료</b></span><span class="gt-mid"><span class="gt-bx"><span class="gt-k">' + US + ' 2–1 상대 팀</span><span class="gt-v"><em>3위 유지</em></span></span></span></span>');
      if (c === 'ovrank') return W('<span class="gs gt gbc"><span class="gt-tab"><s>LIVE TABLE</s><b>순위</b></span><span class="gt-mid"><span class="gt-bx"><span class="gt-k">이대로 끝나면</span><span class="gt-v"><em>3위</em> ▲2</span></span></span></span>');
      var GT = function (glb, en, lb, k, v, x) { return W('<span class="gs gt gbc"' + (glb ? ' data-glb="' + glb + '"' : '') + (x || '') + '><span class="gt-tab"><s>' + en + '</s><b>' + lb + '</b></span><span class="gt-mid"><span class="gt-bx"><span class="gt-k">' + k + '</span><span class="gt-v">' + v + '</span></span></span></span>'); };   // shop9-ov2-v1 previews
      if (c === 'ovsub') return GT('교체', 'SUBS', '교체', '63′ 교체', '<em>9</em> → 14');
      if (c === 'ovcard') return GT('경고', 'CARDS', '경고', '한 장 더면 퇴장', '스미스 38′');
      if (c === 'ovko') return GT('오늘', 'TODAY', '오늘', '킥오프', '' + US + ' vs 상대 팀', ' data-gko="1"');
      if (c === 'ovwh') return W('<span class="gs gt gbc gt-ft wide"><span class="gt-tab"><s>FULL TIME</s><b>종료</b></span><span class="gt-mid"><span class="gt-bx"><span class="gt-k">' + US + ' 2–1 상대 팀</span><span class="gt-v"><em>3위 유지</em></span></span></span></span>');
      if (c === 'ovng') return W('<span class="fc-m sys ybng-pin" style="display:block;padding:5px 7px;font-size:10px;text-align:left"><span class="ybng-t">⚡ 다음 골은?</span><br><span class="fc-plink" style="display:inline-block;font-size:9px;padding:1px 4px;margin:2px 2px 0 0;border:1px solid #475569;border-radius:3px">' + US + ' <b>2.1</b></span><span class="fc-plink" style="display:inline-block;font-size:9px;padding:1px 4px;border:1px solid #475569;border-radius:3px">없음 <b>3.4</b></span></span>');
      if (c === 'cback') return W('<span class="yflip-back">YAGOBI</span>');
      if (c === 'cpack') return W('<span class="packpop"><span class="pack-box"><span class="cb-kicker">🎴 새 카드 팩 · 3장</span></span></span>');
      if (c === 'nplate') return id === 'base' ? '<span class="sh-big">🏷</span>' : W('<span class="ynp-plate"><b>' + US + ' 감독</b><small>2번째 시즌</small></span>');
      if (c === 'jar') return W('<span class="sh-inc-a"><small>🏁 시즌 끝 보너스</small><b>약 1,240 Y</b></span>'); }
    if (c === 'ovset' && id !== 'base') { var oi = shImg('ovset', id); if (oi) return '<span class="sh-dthp sh-ovp" style="background-image:url(' + oi + ')"></span>'; }
    if (c === 'ovset') return '<span class="sh-ovs ovs-' + id + '"><u>LIVE</u><b>팬 채팅</b><i></i><i></i><em>71\' GOAL</em></span>';   // ovset-v1 small static preview
    return '<span class="sh-chat ysk-chat-' + id + '"><i></i><i></i><i></i></span>';
  }
  function shIncome() {
    if (QUIET) { var qs = shop(), qw = shWallet(), qd = potDue(), ql = ((qs && qs.log) || []).filter(function (x) { return x && (x.pot || x.total); })[0];
      return '<div class="sh-inc"><div class="sh-inc-w"><small>내 ' + CUR.name + '</small><b><i class="ycn"></i>' + wonN(qw) + '</b><em>경기마다 지갑에 바로 들어와요</em></div><div class="sh-inc-a"><small>🏁 시즌 끝 보너스</small><b>' + (qd ? '약 ' + won(qd) : '–') + '</b><em>경기 수입의 25%가 쌓여 시즌이 끝나면 들어와요</em></div>'
        + '<div class="sh-inc-c"><span>' + (ql ? '최근 <b>' + won(ql.total) + '</b><small>' + esc(ql.comp || '') + '</small>' : '아직 받은 보상이 없어요') + ' <button type="button" class="ghost yst-o" data-yclog="1">📒 기록</button></span></div></div>'; }
    var s = shop(), d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match, E = C && C.econ;
    if (!E && d) { try { var nx = (d.next || [])[0]; E = econCalc(d, nx ? { comp: nx.comp, stage: nx.stage } : null); } catch (e) { } }
    var last = (s.log || [])[0], sea = String((d && d.season) || '').slice(0, 9), seaT = s.sea && s.sea[sea] || 0;
    var parts = E ? E.parts.map(function (p) { return '<span title="' + esc(p[2]) + '">' + esc(p[0]) + ' <b>×' + (Math.round(p[1] * 100) / 100) + '</b></span>'; }).join('') : '';
    var wl = shWallet();
    return '<div class="sh-inc"><div class="sh-inc-w"><small>내 ' + CUR.name + '</small><b><i class="ycn"></i>' + wonN(wl) + '</b><em>' + (wl < shPerMatch() ? '한 경기면 ' + won(Math.round(shPerMatch() / 1000) * 1000) + ' 더 들어와요' : '쓸 수 있어요') + '</em></div><div class="sh-inc-a"><small>' + (m && m.live ? '오늘 경기 기본 수입' : '다음 경기 기본 수입') + '</small><b>' + (E ? won(E.T) : '–') + '</b><em title="승리 보너스: 어려운 경기일수록 많이 (최대 +27%) · 자이언트 킬링: 선발 몸값 2·3·5배 차이면 +10·20·35% · 빅6 격파 +10% (더블이면 +10% 더) · 무승부: 약할수록 많이 (최대 +13%) · 패배: 보너스 없음">승 ×1.05 + 보너스 · 무 + 보너스 · 패 ×0.85 · 골마다 +5% ⓘ</em></div>'
      + '<div class="sh-inc-b">' + parts + '</div>'
      + '<div class="sh-inc-c"><span>지난 경기 <b>' + (last ? won(last.total) : '–') + '</b>' + (last ? '<small>' + esc(last.opp || '') + ' ' + esc(last.sc || '') + (last.qr ? ' · ⚡ 즉결이라 30%' : '') + '</small>' : '') + (s.last ? ' <button type="button" class="ghost yst-o" data-ystopen="1">🧾 정산 보기</button>' : '') + ' <button type="button" class="ghost yst-o" data-yclog="1">📒 기록</button>' /* ycl-v1 */ + '</span><span>이번 시즌 <b>' + won(seaT) + '</b></span><span>경기당 평균 <b>' + won(Math.round(shPerMatch() / 1000) * 1000) + '</b></span></div></div>';
  }
  // 🏷 오늘의 할인: one item a game day, 20% off (the same all day, a new one when the game date moves)
  function shDeal() {
    var d = Y.state && Y.state.data, day = String((d && (d.gameDate || d.date)) || new Date().toISOString().slice(0, 10)), ck = ''; try { ck = Y.careerKey ? String(Y.careerKey(d) || '') : ''; } catch (e) { }
    if (shDeal.k === day + ck && shDeal.v !== undefined && !(shDeal.v && shOwn(shDeal.v.c, shDeal.v.id) && !shDeal.v.kept)) return shDeal.v;
    if (shDeal.k === day + ck && shDeal.v) { shDeal.v.kept = 1; return shDeal.v; }   // bought today: it stays today's deal (shown as owned)
    var L = []; SHOP.forEach(function (g) { if (g.cat === 'boost' || g.cat === 'gear' || g.cat === 'big' || SH_HIDE[g.cat]) return; g.items.forEach(function (it) { if (!it.shop2New && !ysItem(g.cat, it[0]) && it[2] && it[2] <= 25000000 && !it[4] && !shSecret(g.cat, it[0]) && !SH_HIDE_IT[g.cat + '.' + it[0]]) L.push([g.cat, it[0]]); }); });
    var h = 0, str = day + '|' + ck; for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
    var v = null; for (var j = 0; j < L.length; j++) { var x = L[(h + j * 7) % L.length]; if (!shOwn(x[0], x[1])) { v = { c: x[0], id: x[1], day: day }; break; } }
    shDeal.k = day + ck; shDeal.v = v; return v;
  }
  function shPrice(c, id) {
    var ui = Y.shop && Y.shop.shop2, state = shop();
    if (ui && state && state.ret4 && !/^(ptdeco|ptknit|pfin)$/.test(c)) {
      var q = ui.quote(c + '.' + id);
      return Math.round((q.owned ? q.list : q.due) * CUR.per);
    }
    var it = shItem(c, id);
    if (!it) return 0;
    if (ysItem(c, id)) {
      var s = shop();
      if (c === 'ovset' && s && !s.own['ovset.' + id]) return Math.max(0, it[2] - ysCredit(s, id));
      return it[2];
    }
    var dl = shDeal(); return dl && dl.c === c && dl.id === id ? Math.round(it[2] * 0.8 / 1000) * 1000 : it[2]; }
  function shCard(g, it) {
    if (shSecret(g.cat, it[0]) && !shSecOpen(g.cat)) { var tp = shSecTop(g.cat); return '<div class="sh-it t-x sh-lock" title="이 카테고리 최고 등급을 가지면 정체가 드러나요"><i class="sh-tier">✦ 비밀</i><span class="sh-qm"><b>?</b></span><b>???</b><em class="shp no">??? Y</em><small class="wt lk">🔒 ' + (tp ? esc(tp[1]) + (hasB(tp[1]) ? '을' : '를') : '최고 등급을') + ' 사면 열려요</small></div>'; }
    var rv = shSecret(g.cat, it[0]) && shop() && !(shop().secSeen || {})[g.cat] && !shOwn(g.cat, it[0]); if (rv) { shop().secSeen = shop().secSeen || {}; shop().secSeen[g.cat] = 1; try { fcSave(true); } catch (e) { } }
    var s = shop(), c = g.cat, id = it[0], k = c + '.' + id, own = shOwn(c, id), w = shWallet(), tr = shSecret(g.cat, it[0]) ? ['✦ 비밀', 'x'] : tierFor(it[6] || it[2]), dp = shPrice(c, id), deal = dp !== it[2] && !ysItem(c, id);
    it = it.slice(); it[2] = dp;
    var eqReal = g.multi ? own : (s.eq[c] || 'base') === id, pre = SH_PRE && SH_PRE[c] === id, wish = s.wish && s.wish[k];
    // shop-mark-v1 (jacob 12-11 "내가 장착중인거랑 산거는 좀더 확실히"): worn = amber band on top + "벗기", owned = green 보유 ribbon + "입기",
    // not owned = price (and how much is missing, short, so it never clips)
    var wearing = !g.multi && eqReal;
    var st = g.multi ? (own ? '<em class="ok">✓ 가짐</em>' : '<em class="shp' + (w < it[2] ? ' no' : '') + '">' + won(it[2]) + '</em>')
      : wearing ? '<em class="sh-act wr">' + (id === 'base' ? '기본' : '벗기') + '</em>' : own ? '<em class="sh-act">입기</em>' : '<em class="shp' + (w < it[2] ? ' no' : '') + '">' + (ysItem(c, id) && it[2] === 0 ? '추가 결제 없음' : won(it[2])) + '</em>';
    var lim = !!it[4], lock = lim && !own && !shReqOk(it[4]);
    var wait = lock ? '<small class="wt lk">🔒 ' + shReqTxt(it[4]) + '</small>' : !own && w < it[2] ? '<small class="wt">' + (QUIET ? wonN(it[2] - w) + ' 더' : shWait(it[2])) + '</small>' : '';
    return '<button type="button" class="sh-it t-' + tr[1] + (rv ? ' sh-reveal' : '') + (wearing ? ' on wear' : '') + (pre ? ' pre' : '') + (own ? ' own' : '') + (own && !wearing && id !== 'base' && it[2] ? ' mine' : '') + '" data-shit="' + k + '">'
      + (wearing ? '<i class="sh-band">✓ 입는 중</i>' : own && id !== 'base' && it[2] ? '<i class="sh-rib">보유</i>' : '')
      + (it[2] ? '<i class="sh-tier">' + (lim ? '🎟 한정 · ' : '') + tr[0] + '</i>' : '') + (!own && it[2] ? '<i class="sh-wish' + (wish ? ' on' : '') + '" data-shwish="' + k + '" title="찜하기">' + (wish ? '♥' : '♡') + '</i>' : '')
      + (deal && !own ? '<i class="sh-deal">🏷 오늘 -20%</i>' : '') + shSample(c, id, it) + '<b>' + esc(it[1]) + '</b>' + ((deal || ysItem(c, id) && dp < shItem(c, id)[2]) && !own ? '<s class="sh-was">' + won(shItem(c, id)[2]) + '</s>' : '') + st + wait + shExt('badge', c, id) + '</button>';   // shoplv: 무게 칸 · Lv
  }
  // v5.22 (jacob 2026-12-03 "락커룸 연설팩 우선 안보이게 · 전환이랑 연관있는애들은 다 가려"): categories that only work with the
  // in-match back-and-forth (half-time team talk from 야고비, an 실험 기능 that is off) stay in the code and in what was bought, just not on show
  // v522 shop audit (jacob 2026-12-04 "모든 상점에 있는 거 전수조사해서 숫자 줄어도 괜찮으니까 확실히"): every item was worn on the real
  // 경기 중 screen and compared. Off features (연설 팩 · 2D 피치), looks you can hardly see (스코어보드 프레임 = a 1px edge, 모멘텀 게이지 =
  // a tint on a small dial, 닉네임 효과 = only on a few fan names, 시청자 부스트 = a number) and near twins are hidden. Hidden, never
  // deleted: an owned item keeps working, stays in 내 아이템 and can still be worn or taken off.
  var SH_HIDE = { speech: 1, pitch: 1, sb: 1, nick: 1, boost: 1, mom: 1, cframe: 1 };   // cframe = a thin line on square cards only
  Object.keys(RETIRE).forEach(function (c) { SH_HIDE[c] = 1; });   // shop-retire-v1
  // 📺 중계 세트 (ovset-v1, jacob 12-11): one slot that dresses the whole overlay at once — fan chat, top info window / goal strip and the
  // 비서 pin card — calm at rest, one short move at a goal. The look itself is the overlay thread's ov-sets.css (body.ysk-ovset-<id>).
  if (!shCat('ovset')) { var gOv = { cat: 'ovset', name: '📺 중계 세트', note: '먹빛 기본 · 만화 한 컷, 오락실 대전, 출발 안내판, 나전칠기, 유니폼, 네온 골목, 분식집 메뉴판, 영수증, 70년대 포스터와 방송, 스프린트, 폴리오, 오비트는 6종 세트 또는 단품으로 구매해요. 단품 구매액은 세트 가격에서 빼 드려요.',
      items: [['base', '먹빛', 0, '📺'], ['terrace', '🧣 테라스', 11000, '🧣'], ['paper', '📰 1면 헤드라인', 11000, '📰'], ['day', '⛅ 토요일 3시', 11000, '⛅'], ['night', '🌙 심야 중계석', 34000, '🌙'], ['chalk', '📋 작전판', 34000, '📋'], ['hall', '🏛 명예의 전당', 90000, '🏛'], ['led', '📟 전광판', 90000, '📟']] };
    gOv.items.forEach(function (it) { it[2] = it[2] * 100; }); var iEm = SHOP.indexOf(shCat('emote')); if (iEm >= 0) SHOP.splice(iEm, 0, gOv); else SHOP.push(gOv); }   // 중계 세트 listed first in its group
  // shop-new-v1 (jacob 12-11 "추가 상품들 넣고"): four new kinds, each changes a screen you look at every week. Prices in Y코인 as shown (×1000 raw).
  [{ cat: 'album', name: '📒 앨범 표지', note: '카드 › 이번 시즌 앨범의 바탕과 테두리가 바뀌어요', items: [['base', '기본', 0, '📒'], ['cream', '빈티지 스티커북', 250, '📜'], ['leather', '가죽 바인더', 600, '🟫'], ['carbon', '카본 바인더', 2400, '⬛'], ['gold', '골드 에디션', 8000, '🟨']] },
   { cat: 'ccase', name: '🗃 카드 케이스', note: '앨범 · 스페셜 카드가 케이스에 담겨 보여요 · 카드 자체는 그대로', items: [['base', '기본', 0, '🃏'], ['toploader', '탑로더', 200, '▫️'], ['slab', '그레이딩 슬랩', 900, '🔲'], ['wood', '원목 액자', 2200, '🪵'], ['onyx', '블랙 오닉스', 7500, '◼️']] },
   { cat: 'paper', name: '📰 신문 지면', note: '매치센터의 오늘 신문 1면 미리보기 지면이 바뀌어요', items: [['base', '크림 조간', 0, '📰'], ['tab', '타블로이드', 220, '🗞'], ['pink', '연어빛 경제면', 800, '📈'], ['eve', '흑백 석간', 1800, '🌆'], ['sport', '스포츠 특보', 3000, '⚡']] },
   { cat: 'troom', name: '🏆 트로피룸 진열대', note: '기록실 › 트로피룸 진열장의 벽 · 선반 · 조명이 바뀌어요', items: [['base', '원목 진열장', 0, '🪵'], ['marble', '대리석 홀', 900, '🏛'], ['glass', '유리 진열장', 2000, '🔷'], ['navy', '클럽 박물관', 3200, '🎖'], ['night', '심야 스포트라이트', 9000, '🔦']] }
  ].forEach(function (g) { if (shCat(g.cat)) return; g.items.forEach(function (it) { it[2] = it[2] * 1000; }); SHOP.push(g); });
  // ov-parts-v1 (jacob 12-11 "코인시스템은 오버레이들 꾸미는걸 메인으로" → picked 오버레이 28 + 곁가지 16): PARTS for the FM-over windows that sit on top of
  // a 📺 중계 세트 (a worn part replaces that one piece of the set) + 4 클럽하우스 extras. The look is v6-ovparts.css (lazy: loaded only while one is
  // worn or the shop is open). Nothing moves at rest; ⚽ 골 순간 plays once (≤1.5 s) on our goal only. Prices in Y코인 as shown (×1000 raw).
  // The 🗨️ 비서 자막 slot gets only 2 new looks: its other two ideas (하단 자막 바 · 손글씨 메모) already sell there as 중계 자막 · 손글씨 노트.
  var OVP_CATS = ['ovchat', 'ovnick', 'ovtop', 'ovgoal', 'ovpred', 'ovbadge'], OVP_X = ['cback', 'cpack', 'nplate', 'jar'];
  [{ cat: 'ovchat', name: '💬 채팅 창 틀', note: '경기 화면 위 팬 채팅의 틀과 바탕 · ● 0 (늘 정지) · 글자 크기와 줄 수는 그대로', items: [['base', '기본', 0, '💬'], ['glass', '유리 패널', 220, '🔲'], ['led', 'LED 광고판', 900, '📟'], ['booth', '중계석 나무', 2400, '🪵'], ['prog', '매치데이 프로그램', 7000, '📜'], ['crest', '우리 팀 로고 워터마크', 1100, '🛡']] },   // ov-crest-v1 (jacob 12-11 '여기 뒤에 팀 로고'): FM's own crest, very faint, behind the chat; any 중계 세트 keeps its look
   { cat: 'ovnick', name: '🏷 내 닉 스타일', note: '팬 채팅에 내가 직접 쓴 줄의 배지와 닉 · ● 0 · 팬 닉은 그대로 (팬 채팅 설정 › 나도 채팅 쓰기)', items: [['base', '기본', 0, '🏷'], ['init', '이니셜 배지', 180, '🔴'], ['arm', '주장 완장', 700, '🟨'], ['ink', '서명 잉크', 1800, '✒️'], ['gold', '금 각인', 5500, '🟡']] },
   { cat: 'ovtop', name: '📊 상단 창 카드', note: '경기 화면 위쪽 정보창 카드(숫자 · 순위 · 기억)의 모양 · ● 0 · 점수판 스킨과는 따로', items: [['base', '기본', 0, '📊'], ['bug', '스코어 버그', 300, '⬛'], ['ticket', '입장권', 900, '🎟'], ['board', '전술 칠판', 2200, '📋'], ['dot', '도트 전광판', 6000, '🟧']] },
   { cat: 'ovgoal', name: '⚽ 오버레이 골 순간', note: '우리 골 때만 가운데 GOAL 상자와 채팅 골 줄에 한 번 · ● 골 순간 1.5초만, 그 외엔 0 · 가볍게 모드면 꺼짐', items: [['base', '기본', 0, '⚽'], ['net', '골망 출렁', 400, '🥅'], ['flood', '조명 번쩍', 1200, '💡'], ['mosaic', '관중 카드섹션', 3000, '🟥'], ['smoke', '연막 기둥', 9000, '🟠']] },
   { cat: 'ovpred', name: '🔮 예측 티켓', note: '승부 예측 카드의 모양 · ● 0 · 거는 방법과 코인은 그대로', items: [['base', '기본', 0, '🔮'], ['ticket', '경기표', 220, '🎫'], ['note', '손글씨 노트', 700, '📝'], ['dot', '도트 전광판', 2200, '🟧'], ['vip', '금박 VIP석', 7000, '🎖']] },
   { cat: 'ovbadge', name: '🏅 예측 리그 배지', note: '팬 예측 리그 표에서 내 이름 옆 배지 · ● 0', items: [['base', '없음', 0, '🏅'], ['tag', '예측러 태그', 150, '🏷'], ['shield', '방패 휘장', 600, '🛡'], ['medal', '은메달', 1700, '🥈'], ['crown', '예언자 왕관', 5500, '👑']] },
   { cat: 'cback', name: '🎴 카드 뒷면', note: '팩에서 뒤집기 전 카드 뒷면 + 카드 뒷면 기록 칸 · ● 0', items: [['base', '기본', 0, '🎴'], ['wine', '와인 줄무늬', 200, '🟥'], ['ledger', '빈티지 기록지', 650, '📜'], ['carbon', '카본', 2400, '⬛'], ['foil', '홀로 포일', 7500, '🌈']] },
   { cat: 'cpack', name: '📦 카드 팩 포장', note: '새 카드가 담겨 오는 상자 · ● 0', items: [['base', '기본', 0, '📦'], ['kraft', '크라프트 봉투', 250, '🟫'], ['foilp', '은박 팩', 800, '⬜'], ['tin', '틴 케이스', 1800, '🥫'], ['vault', '금고 상자', 6500, '🔐']] },
   { cat: 'nplate', name: '🏷 감독 명패', note: '기록실 › 트로피룸 진열장 아래 내 명패 (칭호 · 몇 번째 시즌) · ● 0', items: [['base', '없음', 0, '🏷'], ['brass', '황동 명패', 180, '🟨'], ['wood', '원목 명패', 900, '🪵'], ['marble', '대리석 명패', 1600, '🏛'], ['gold', '금장 명패', 5000, '🟡']] },
   { cat: 'jar', name: '🫙 시즌 저금통', note: '상점 위 "시즌 항아리" 칸의 모양 (시즌 끝 보너스가 모여요) · ● 0', items: [['base', '기본', 0, '🫙'], ['glass', '유리병', 150, '🫙'], ['tin', '깡통', 500, '🥫'], ['ceramic', '도자기 항아리', 1500, '🏺'], ['gold', '황금 항아리', 5500, '🟡']] }
  ].forEach(function (g) { if (shCat(g.cat)) return; g.items.forEach(function (it) { it[2] = it[2] * 1000; }); SHOP.push(g); });
  (function () { var g = shCat('cap'); if (!g) return; [['press', '기자회견 백보드', 900000, '🎤'], ['l3', '방송 하단 자막 2단', 7500000, '📺']].forEach(function (it) { if (!g.items.some(function (x) { return x[0] === it[0]; })) g.items.push(it); }); })();   // ov-parts-v1
  // ══ 코인샵 3차 (jacob 12-11 "생긴 코인을 어딘가 써야" → picked 화면 + 쓸 곳 세 갈래 전부, 6.0.9): looks only, never odds or coin income.
  // 🆕 시즌 에디션 (sea-ed-v1): six looks a season, id s<yy> (s27 = 2027/28), sold only in that season (req 'sea:<yy>'); a bought one stays
  // and can be worn in any later season. The season's colours and "27/28" stamp come from v6-ovparts.css (.ysk-<cat>-s<yy> + .ysk-<cat>-sea).
  var SEA_ED = [['ovchat', '채팅 창 틀', 900, '💬'], ['ovtop', '상단 창 카드', 900, '📊'], ['ovpred', 'YagoBet 슬립', 800, '🎰'], ['cback', '카드 뒷면', 600, '🎴'], ['nplate', '감독 명패', 1400, '🏷'], ['ovgoal', '골 순간', 2000, '⚽']];
  function seaYY() { var m = /^(?:19|20)(\d\d)/.exec(String(((Y.state && Y.state.data) || {}).season || '')); return m ? +m[1] : 0; }
  function seaLab(yy) { var n = (+yy + 1) % 100; return yy + '/' + (n < 10 ? '0' : '') + n; }
  function seaId(id) { return /^s\d\d$/.test(id || ''); }
  function seaSync() { var yy = seaYY(), s = FC && FC.shop, want = {}; if (yy) want[yy] = 1; if (s && s.own) Object.keys(s.own).forEach(function (k) { var m = /^[a-z]+\.s(\d\d)$/.exec(k); if (m && s.own[k]) want[m[1]] = 1; });
    Object.keys(want).forEach(function (y) { SEA_ED.forEach(function (e) { var g = shCat(e[0]), id = 's' + y; if (g && !g.items.some(function (x) { return x[0] === id; })) g.items.push([id, seaLab(y) + ' ' + e[1], e[2] * 1000, e[3], 'sea:' + y]); }); }); }
  function seaOwnN(yy) { return SEA_ED.filter(function (e) { return shOwn(e[0], 's' + yy); }).length; }
  // 🏆 큰 목표 (big-v1): bought once, kept for good; what they show is picked per career (s.x3.tg[career]) and drawn by app.js from 'yagobi.sh3'
  [{ cat: 'big', name: '🏆 큰 목표', multi: true, note: '몇 시즌 모아서 사는 것 · 한 번 사면 영구', items: [['base', '없음', 0, '🏆'], ['stand', '우리 응원석 이름', 12000, '🧣'], ['poster', '시즌 결산 극장판 표지', 15000, '🎞'], ['statue', '레전드 동상', 18000, '🗿'], ['museum', '클럽 박물관 한 칸', 30000, '🏛']] }]
    .forEach(function (g) { if (shCat(g.cat)) return; g.items.forEach(function (it) { it[2] = it[2] * 1000; }); SHOP.push(g); });
  // 🧪 한 번 쓰기 (use-v1): paid each time, gone when used. Queued ones (paper/evt/chant) wait for the next match, one of each kind at a time;
  // targeted ones (rem/gold/frame) mark one card / achievement / YagoBet slip right away. Nothing pops up when one is used; a line goes in 📒 가계부.
  var USE = { paper: [300, '📰', '신문 1면 특별판', '다음 경기 매치센터 오늘 신문 1면 띠가 금테 특별판으로'], evt: [250, '🎙', '팬 이벤트 정하기', '다음 경기 팬 채팅 이벤트 하나를 내가 골라요 · 다음 경기에 못 열리면 그다음 경기로 넘어가요'], chant: [200, '🎵', '응원가 한 곡', '다음 경기 팬 채팅에서 처음 다 같이 부르는 응원가가 금색 "우리 응원가" 줄로'],
    rem: [1500, '🎴', '카드 리마스터', '카드 1장을 /25 크롬 판으로 (기록은 그대로)'], gold: [800, '🏅', '업적 금박 각인', '이룬 업적 하나를 금색 메달로'], frame: [500, '🧾', '적중 슬립 액자', 'YagoBet 맞힌 슬립 1장을 기록실 트로피룸에 걸기'] };
  var USE_READY = { chant: 1, evt: 1 };   // evt: mod-fcevt kick reads it (6.0.9)   // use-ready-v1: 0 = the match side doesn't read it yet (fcplus chant / fcevt kick) → the row stays hidden; flip to 1 when those land
  var LV_CATS = ['ovchat', 'ovtop', 'ovpred', 'ovnick', 'nplate', 'cback'];
  function x3() { var s = shop(); if (!s) return null; var X = s.x3 = s.x3 || {}; X.q = X.q || {}; X.done = X.done || {}; X.tg = X.tg || {}; X.lv = X.lv || {}; X.log = X.log || []; X.inc = X.inc || {}; return X; }
  function x3Ck() { try { var d = Y.state && Y.state.data; return d ? String(Y.careerKey(d, 'sh3') || '') : ''; } catch (e) { return ''; } }
  function x3Tg() { var X = x3(); if (!X) return {}; var k = x3Ck() || '_'; return X.tg[k] = X.tg[k] || {}; }
  function x3Log(k, pr, nm) { var X = x3(); X.log.unshift({ k: k, pr: pr, at: Date.now(), nm: nm }); if (X.log.length > 40) X.log.length = 40; }
  function x3Spend(k, raw, nm) { try { shMerge(); } catch (e) { } var s = shop(); if (!s || !(raw > 0) || shWallet() < raw) return false; s.spent += raw; x3Log(k, raw, nm); s.rev = Date.now(); return true; }
  // the match a queued one belongs to: the chat's own match id, else the next fixture of the day
  function x3Mk(mk) { if (mk) return String(mk); if (C && C.id) return String(C.id); return ''; }
  function fcHas(kind, mk) { try { if (!fcEnsure()) return kind === 'evt' ? '' : false; var X = x3(), q = X.q[kind], dn = X.done[kind], k = x3Mk(mk);
      if (dn && k && dn.mk === k) return kind === 'evt' ? dn.v || '' : true; if (q) return kind === 'evt' ? q.v || '' : true; return kind === 'evt' ? '' : false; } catch (e) { return kind === 'evt' ? '' : false; } }
  function fcUse(kind, mk) { try { if (!fcEnsure() || noPay()) return kind === 'evt' ? '' : false; try { shMerge(); } catch (e) { } var X = x3(), q = X.q[kind], dn = X.done[kind], k = x3Mk(mk);
      if (dn && k && dn.mk === k) return kind === 'evt' ? dn.v || '' : true; if (!q || !k) return kind === 'evt' ? '' : false;
      X.done[kind] = { mk: k, at: Date.now(), v: q.v || '' }; delete X.q[kind]; x3Log('use.' + kind, 0, USE[kind] ? USE[kind][2] + ' 사용' : kind); shop().rev = Date.now(); fcSave(true); x3Mirror(); return kind === 'evt' ? q.v || '' : true; } catch (e) { return kind === 'evt' ? '' : false; } }
  window.YG = window.YG || {}; YG.fcHas = fcHas; YG.fcUse = fcUse;
  // what app.js draws (trophy room, cards, achievements, newspaper, recap cover, chat head) reads this one key; written by the main window
  function x3Mirror() { if (IS_OV) return; try { var X = x3(); if (!X) return; var T = x3Tg(), yy = seaYY(), o = {};
      var off = shop().shop2Off || {};
      if (!off['big.stand'] && shOwn('big', 'stand') && T.stand) o.stand = T.stand; if (!off['big.poster'] && shOwn('big', 'poster')) o.poster = 1; if (!off['big.statue'] && shOwn('big', 'statue') && T.statue) o.statue = T.statue; if (!off['big.museum'] && shOwn('big', 'museum')) o.museum = 1;
      if (T.rem && T.rem.length) o.rem = T.rem.slice(0, 60); if (T.gold && T.gold.length) o.gold = T.gold.slice(0, 60); if (T.frame && T.frame.length) o.frame = T.frame.slice(0, 12);
      var pl = []; for (var y = 20; y <= 60; y++) if (seaOwnN(y) === SEA_ED.length) pl.push(seaLab(y)); if (pl.length) o.pl = pl;
      if (X.q.paper) o.paperQ = 1; if (X.done.paper) o.paperMk = X.done.paper.mk;
      var v = JSON.stringify(o); if ((localStorage.getItem('yagobi.sh3') || '{}') !== v) { if (v === '{}') localStorage.removeItem('yagobi.sh3'); else localStorage.setItem('yagobi.sh3', v); } } catch (e) { } }
  function ovpCss() { if (document.getElementById('ovpCss')) return; var l = document.createElement('link'); l.id = 'ovpCss'; l.rel = 'stylesheet'; l.href = '/v6-ovparts.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }   // LiveServer serves only /app.css + /v6-*.css
  var SH_HIDE_IT = {};
  (function (o) { Object.keys(o).forEach(function (c) { o[c].split(' ').forEach(function (id) { SH_HIDE_IT[c + '.' + id] = 1; }); }); })({ chat: 'glass club aurora holo diamond mint sunset ice royal cotton night storm lava', bg: 'night rain dusk fog', flow: 'candy royal', q15: 'card glass',
    rt: 'pastel mint neon pulse', sbst: 'slim flat bcast holo', alert: 'pop', mascot: 'bear fox penguin frog hamster owl octopus dino robot alien tbird',
    cap: 'mint pink lav sky wood marble team2 retro sapph emer carbon glass paper dark chat var ice', dbg: 'grass night chalk rain tunnel' });
  Object.keys(RET2_IT).forEach(function (k) { SH_HIDE_IT[k] = 1; });   // shop-tidy-v2
  Object.keys(OUT6).forEach(function (k) { SH_HIDE_IT[k] = 1; });   // shop-easy-v1
  SH_HIDE_IT['ovchat.crest'] = 1;   // crest-free-v1: free default now
  SETS.forEach(function (st) { Object.keys(st[2]).forEach(function (c) { if (SH_HIDE[c] || SH_HIDE_IT[c + '.' + st[2][c]]) delete st[2][c]; }); });   // a set sells only what the shop still shows
  function shOwnAny(c) { var s = shop(); return !!(s && s.own && Object.keys(s.own).some(function (k) { return k.indexOf(c + '.') === 0 && s.own[k] && k !== c + '.base'; })); }
  function shHid(c) { return c === 'title' || c === 'big' || !!SH_HIDE[c] && !shOwnAny(c); }   // title-ach-v1: 칭호 live in 기록실 › 업적 now
  function shHidIt(c, id) { return !!SH_HIDE_IT[c + '.' + id] && !shOwn(c, id); }
  // shop-mark-v1: groups follow where things show in 야고비 6 (경기 화면 · 오버레이 중계 · 비서 · 홈/기록 · 클럽하우스) + 👕 내 옷장 (owned only + 도감)
  var FJC_OFF = '득점자 카드 · 👁 오버레이 설정에서 켜세요.';
  function fjcOff() { try { return (localStorage.getItem('yagobi.infm.pcs') || '').indexOf(',scorer,') < 0; } catch (e) { return true; } }
  var SH_SUBR = {   // sub-rows-v1: rows inside a long group (the shop's sub chips)
    match: [['점수판 · 골', ['sbst', 'sb', 'goal', 'horn', 'engr', 'ntag', 'mcsay', 'bmi']], ['그래프 · 기록', ['flow', 'flg', 'xgs', 'mom', 'q15', 'mcst', 'mctl', 'tl', 'mcsea', 'mclt']], ['피치 · 선수', ['pitch', 'mxp', 'mxf', 'rt', 'crown']], ['교체 · 경기 끝', ['mcsub', 'htb', 'mcft', 'bg']]],
    ov: [['중계 세트 · 창', ['ovset', 'ovfjc', 'ovpp', 'ovtop', 'ovgoal', 'ovother']], ['승리 · 우승 · 선방', ['fxwin', 'fxcup', 'fxmom', 'fxsave']], ['경기 순간', ['fxone']], ['채팅 · 예측', ['ovchat', 'ovnick', 'ovng', 'ovpred', 'ovbadge']], ['그 순간에만', ['ovrank', 'ovko', 'ovcard', 'ovsub', 'ovft', 'ovwh']], ['팬 채팅', ['emote', 'chat', 'flag', 'mascot', 'entry', 'nick', 'alert', 'boost', 'title']]]
  };
  var SH_GRP = [['all', '✨ 전체'], ['match', '⚽ 경기 화면', ['sbst', 'engr', 'goal', 'horn', 'rt', 'crown', 'flow', 'q15', 'tl', 'bmi', 'bg', 'sb', 'pitch', 'mom']], ['ov', '📺 중계 · 팬 채팅', ['ovset', 'ovpp', 'ovother', 'ovchat', 'ovnick', 'ovtop', 'ovgoal', 'fxwin', 'fxcup', 'fxmom', 'fxsave', 'fxone', 'ovpred', 'ovbadge', 'emote', 'chat', 'flag', 'mascot', 'entry', 'nick', 'alert', 'boost', 'title']],
    ['coach', '🗣️ 비서', ['cap', 'frame', 'voice', 'gpack', 'speech']], ['dash', '🏟️ 홈 · 기록', ['dth', 'ltb', 'paper', 'troom', 'nplate']], ['col', '🎴 클럽하우스', ['album', 'ccase', 'cback', 'cpack', 'jar', 'dbg', 'cframe']], ['gear', '🎥 방송 장비', ['gear']], ['mine', '👕 내 옷장']];
  function shGroups() { var used = {}; SH_GRP.forEach(function (x) { (x[2] || []).forEach(function (c) { used[c] = 1; }); });
    var G = SH_GRP.map(function (x) { return x[2] ? [x[0], x[1], x[2].filter(function (c) { return shCat(c) && !shHid(c); })] : x; }).filter(function (x) { return !x[2] || x[2].length; });
    var rest = SHOP.map(function (g) { return g.cat; }).filter(function (c) { return !used[c] && !shHid(c); }); if (rest.length) G.splice(G.length - 1, 0, ['etc', '🧩 더 보기', rest]); return G; }
  // 🏟️ 대시보드 테마 (jacob 2026-12-03 "색만 바뀌는 게 아니라 컨셉에 맞게 모양이 바뀌게"): the first page's season-goal card and TOP3
  // change form: the rank bar becomes floodlights / a constellation / a knitted scarf, the trophy and the TOP3 cards follow.
  (function () {
    if (!shCat('dth')) { var g = { cat: 'dth', name: '🏟️ 대시보드 테마', note: '첫 화면 순위판 · 트로피 · TOP3 카드가 컨셉에 맞게 모양이 바뀌어요', items: [['base', '기본', 0], ['derby', '더비 데이', 30000, '🧣'], ['stadium', '스타디움 나이트', 85000, '🏟️'], ['galaxy', '은하 원정', 220000, '🌌']] };
      g.items.forEach(function (it) { it[2] = it[2] * 100; }); SHOP.push(g); }
    if (IS_OV || document.getElementById('ysk-dth')) return; var c = "body.ysw-dth .card.today{position:relative;isolation:isolate} body.ysw-dth .card.today .td-goal{position:relative;overflow:hidden} body.ysw-dth .card.today .td-goal>*{position:relative;z-index:1} body.ysk-dth-stadium .card.today{background:linear-gradient(180deg,#071226 0%,#0b1a33 55%,#0d2a1a 100%)!important;border-color:rgba(147,197,253,.35)!important} body.ysk-dth-stadium .card.today .td-goal::before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none; background:radial-gradient(ellipse 30% 60% at 12% -10%,rgba(255,255,240,.28),transparent 70%),radial-gradient(ellipse 30% 60% at 88% -10%,rgba(255,255,240,.22),transparent 70%), linear-gradient(180deg,transparent 72%,rgba(34,120,60,.35) 72%,rgba(20,80,40,.5)),repeating-linear-gradient(90deg,rgba(255,255,255,.04) 0 2px,transparent 2px 9px) 0 70%/100% 22% no-repeat} body.ysk-dth-stadium .card.today .tg-bar{height:46px!important;gap:5px!important;align-items:flex-end;margin:8px 0 6px!important;border-bottom:2px solid rgba(147,197,253,.25)} body.ysk-dth-stadium .card.today .tg-bar i{flex:1;height:100%;background:none!important;border-radius:0;overflow:visible} body.ysk-dth-stadium .card.today .tg-bar i::before{content:\"\";position:absolute;left:50%;bottom:0;width:2px;height:62%;margin-left:-1px;background:linear-gradient(180deg,#64748b,#334155)} body.ysk-dth-stadium .card.today .tg-bar i::after{content:\"\";position:absolute;left:50%;top:4px;width:10px;height:7px;margin-left:-5px;border-radius:2px;background:#1e293b;border:1px solid #475569;transition:.3s} body.ysk-dth-stadium .card.today .tg-bar i.z-champion::after{background:#fde68a;box-shadow:0 0 8px #fbbf24,0 0 16px rgba(251,191,36,.6);border-color:#fde68a} body.ysk-dth-stadium .card.today .tg-bar i.z-europe::after,body.ysk-dth-stadium .card.today .tg-bar i.z-up::after{background:#bfdbfe;box-shadow:0 0 7px #60a5fa;border-color:#bfdbfe} body.ysk-dth-stadium .card.today .tg-bar i.z-europe2::after,body.ysk-dth-stadium .card.today .tg-bar i.z-europe3::after,body.ysk-dth-stadium .card.today .tg-bar i.z-playoff::after{background:#bbf7d0;box-shadow:0 0 7px #22c55e;border-color:#bbf7d0} body.ysk-dth-stadium .card.today .tg-bar i.z-down::after{background:#fecaca;box-shadow:0 0 7px #ef4444;border-color:#fecaca} body.ysk-dth-stadium .card.today .tg-bar i.me{transform:none!important;outline:0!important;z-index:2} body.ysk-dth-stadium .card.today .tg-bar i.me::after{width:16px;height:10px;margin-left:-8px;top:0;background:#fff;box-shadow:0 0 10px #fff,0 0 24px #fde68a,0 0 40px rgba(253,230,138,.8);border-color:#fff} body.ysk-dth-stadium .card.today .tg-bar i.me::before{width:3px;height:70%;background:linear-gradient(180deg,#e2e8f0,#64748b)} body.ysk-dth-stadium .card.today .tg-bar i.me{background:linear-gradient(180deg,transparent 10px,rgba(255,250,220,.0) 10px)!important} body.ysk-dth-stadium .card.today .tg-bar i.me>*{display:none} body.ysk-dth-stadium .card.today .tg-bar::after{content:\"\";position:absolute} body.ysk-dth-stadium .card.today .tg-main{position:relative} body.ysk-dth-stadium .card.today .tg-bar i.me{filter:drop-shadow(0 0 0 transparent)} body.ysk-dth-stadium .card.today .tg-bar i.me{--beam:1} body.ysk-dth-stadium .card.today .tg-bar i.me span{display:none} body.ysk-dth-stadium .card.today .tg-bar i.me{background:conic-gradient(from 160deg at 50% 8px,transparent 0deg,rgba(255,250,220,.55) 14deg,rgba(255,250,220,.55) 26deg,transparent 40deg) 50% 0/600% 100% no-repeat!important;animation:stBeam 2.6s ease-in-out infinite alternate} @keyframes stBeam{from{opacity:.75}to{opacity:1}} @keyframes dsBlink{50%{opacity:.35}} body.ysk-dth-stadium .card.today .tg-pic{position:relative;border-radius:50%;background:radial-gradient(circle at 50% 90%,rgba(253,230,138,.35),transparent 60%)} body.ysk-dth-stadium .card.today .tg-pic::after{content:\"\";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.85) 50%,transparent 65%);background-size:300% 100%;mix-blend-mode:overlay;animation:stGlint 3s ease-in-out infinite;-webkit-mask:radial-gradient(circle,#000 55%,transparent 70%)} @keyframes stGlint{0%,60%{background-position:120% 0}100%{background-position:-120% 0}} body.ysk-dth-stadium .card.today .tg-form b{border-radius:3px!important;font-family:ui-monospace,Menlo,monospace!important;background:#0a0f0a!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)} body.ysk-dth-stadium .card.today .tg-form b.W{color:#4ade80!important;text-shadow:0 0 6px #22c55e} body.ysk-dth-stadium .card.today .tg-form b.L{color:#f87171!important;text-shadow:0 0 6px #ef4444} body.ysk-dth-stadium .card.today .tg-form b.D{color:#fde68a!important;text-shadow:0 0 6px #eab308} body.ysk-dth-stadium .card.today .tg-top>b{color:#fff;text-shadow:0 0 14px rgba(255,255,255,.55)} body.ysk-dth-stadium .card.today .t3-lead{background:linear-gradient(180deg,#0d1b33,#08111f)!important;border:1px solid rgba(147,197,253,.4)!important;box-shadow:inset 0 0 18px rgba(59,130,246,.25)} body.ysk-dth-stadium .card.today .t3-big{font-family:ui-monospace,Menlo,monospace;color:#fde68a!important;text-shadow:0 0 10px #f59e0b} body.ysk-dth-galaxy .card.today{background:radial-gradient(ellipse at 20% 120%,rgba(124,58,237,.35),transparent 55%),radial-gradient(ellipse at 90% -20%,rgba(37,99,235,.3),transparent 50%),#05040d!important;border-color:rgba(167,139,250,.45)!important} body.ysk-dth-galaxy .card.today::before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none;opacity:.22;background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/31px 31px,radial-gradient(circle,#c4b5fd 0 1px,transparent 1.6px) 13px 17px/47px 47px,radial-gradient(circle,#fde68a 0 .8px,transparent 1.4px) 7px 3px/67px 59px} body.ysk-dth-galaxy .card.today>*{position:relative;z-index:1} @keyframes gxDrift{to{background-position:310px 0,-470px 0,230px 0}} body.ysk-dth-galaxy .card.today .tg-bar{height:40px!important;gap:0!important;align-items:center;margin:6px 0 4px!important;background:linear-gradient(90deg,rgba(196,181,253,.0),rgba(196,181,253,.35) 8%,rgba(196,181,253,.35) 92%,transparent) 0 50%/100% 1px no-repeat} body.ysk-dth-galaxy .card.today .tg-bar i{flex:1;height:100%;background:none!important;overflow:visible} body.ysk-dth-galaxy .card.today .tg-bar i::after{content:\"\";position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px;border-radius:50%;background:#94a3b8;box-shadow:0 0 4px rgba(255,255,255,.5);transform:translateY(var(--gy,0))} body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n+1){--gy:-9px}body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n+2){--gy:-3px}body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n+3){--gy:8px}body.ysk-dth-galaxy .card.today .tg-bar i:nth-child(4n){--gy:3px} body.ysk-dth-galaxy .card.today .tg-bar i.z-champion::after{width:11px;height:11px;margin:-5.5px;background:#fde68a;box-shadow:0 0 10px #fbbf24,0 0 22px rgba(251,191,36,.7);clip-path:polygon(50% 0,61% 38%,100% 50%,61% 62%,50% 100%,39% 62%,0 50%,39% 38%)} body.ysk-dth-galaxy .card.today .tg-bar i.z-europe::after,body.ysk-dth-galaxy .card.today .tg-bar i.z-up::after{background:#93c5fd;box-shadow:0 0 8px #3b82f6} body.ysk-dth-galaxy .card.today .tg-bar i.z-europe2::after,body.ysk-dth-galaxy .card.today .tg-bar i.z-europe3::after{background:#99f6e4;box-shadow:0 0 8px #14b8a6} body.ysk-dth-galaxy .card.today .tg-bar i.z-down::after{background:#fda4af;box-shadow:0 0 10px #e11d48} @keyframes gxPulse{50%{transform:translateY(var(--gy,0)) scale(1.6);opacity:.6}} body.ysk-dth-galaxy .card.today .tg-bar i.me{transform:none!important;outline:0!important;z-index:3} body.ysk-dth-galaxy .card.today .tg-bar i.me::after{width:15px;height:15px;margin:-7.5px;background:radial-gradient(circle at 35% 35%,#fff,#a78bfa 45%,#4c1d95);box-shadow:0 0 12px #a78bfa,0 0 26px rgba(167,139,250,.8)} body.ysk-dth-galaxy .card.today .tg-bar i.me::before{content:\"\";position:absolute;left:50%;top:50%;width:30px;height:11px;margin:-5.5px -15px;border-radius:50%;border:1.5px solid rgba(253,230,138,.85);transform:translateY(var(--gy,0)) rotate(-18deg);box-shadow:0 0 8px rgba(253,230,138,.6)} @keyframes gxRing{from{transform:translateY(var(--gy,0)) rotate(-18deg) rotateX(0)}to{transform:translateY(var(--gy,0)) rotate(342deg)}} body.ysk-dth-galaxy .card.today .tg-pic{position:relative} body.ysk-dth-galaxy .card.today .tg-pic img{filter:grayscale(1) brightness(1.8) drop-shadow(0 0 6px #a78bfa) drop-shadow(0 0 14px #7c3aed)!important} body.ysk-dth-galaxy .card.today .tg-pic::before{content:\"✦\";position:absolute;left:50%;top:50%;margin:-7px;font-size:14px;color:#fde68a;text-shadow:0 0 8px #fbbf24;transform:translate(26px,-22px);animation:gxTw 8s ease-in-out infinite} body.ysk-dth-galaxy .card.today .tg-pic::after{content:\"✧\";position:absolute;left:50%;top:50%;margin:-6px;font-size:11px;color:#c4b5fd;text-shadow:0 0 8px #a78bfa;transform:translate(-28px,18px);opacity:.7} @keyframes gxTw{50%{opacity:.45}} body.ysk-dth-galaxy .card.today .tg-top>b{background:linear-gradient(180deg,#fff,#c4b5fd);-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 0 8px rgba(167,139,250,.7))} body.ysk-dth-galaxy .card.today .tg-form b{border-radius:50%!important;background:transparent!important;border:1.5px solid currentColor!important} body.ysk-dth-galaxy .card.today .tg-form b.W{color:#86efac!important}body.ysk-dth-galaxy .card.today .tg-form b.L{color:#fda4af!important} body.ysk-dth-galaxy .card.today .t3-lead{background:radial-gradient(ellipse at 0 50%,rgba(124,58,237,.35),transparent 70%),#0b0820!important;border:1px solid rgba(167,139,250,.45)!important} body.ysk-dth-galaxy .card.today .t3-lead .face{box-shadow:0 0 0 2px #a78bfa,0 0 14px #7c3aed;border-radius:50%} body.ysk-dth-derby .card.today{background:repeating-linear-gradient(135deg,rgba(220,38,38,.07) 0 26px,transparent 26px 52px),linear-gradient(180deg,#1a0709,#120608)!important;border-color:rgba(248,113,113,.5)!important} body.ysk-dth-derby .card.today .tg-bar{height:24px!important;gap:0!important;margin:10px 18px 8px!important;border-radius:3px;position:relative;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))} body.ysk-dth-derby .card.today .tg-bar::before,body.ysk-dth-derby .card.today .tg-bar::after{content:\"\";position:absolute;top:0;bottom:0;width:16px;background:repeating-linear-gradient(180deg,#f8fafc 0 2px,transparent 2px 4px);-webkit-mask:linear-gradient(90deg,#000,transparent)} body.ysk-dth-derby .card.today .tg-bar::before{left:-16px;transform:scaleX(-1)}body.ysk-dth-derby .card.today .tg-bar::after{right:-16px} body.ysk-dth-derby .card.today .tg-bar i{border-radius:0!important;background:repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,transparent 2px 4px),linear-gradient(180deg,#7f1d1d,#b91c1c 30%,#fff 30% 42%,#b91c1c 42% 58%,#fff 58% 70%,#b91c1c 70%,#7f1d1d)!important} body.ysk-dth-derby .card.today .tg-bar i:nth-child(odd){background:repeating-linear-gradient(90deg,rgba(0,0,0,.18) 0 2px,transparent 2px 4px),linear-gradient(180deg,#111827,#1f2937 30%,#fff 30% 42%,#1f2937 42% 58%,#fff 58% 70%,#1f2937 70%,#111827)!important} body.ysk-dth-derby .card.today .tg-bar i.z-down{filter:saturate(.4) brightness(.7)} body.ysk-dth-derby .card.today .tg-bar i.z-champion{box-shadow:inset 0 0 0 2px #fbbf24} body.ysk-dth-derby .card.today .tg-bar i.me{transform:none!important;outline:0!important;z-index:3;overflow:visible} body.ysk-dth-derby .card.today .tg-bar i.me::after{content:\"★\";position:absolute;left:50%;top:-16px;width:22px;height:22px;margin-left:-11px;border-radius:50%;display:grid;place-items:center;font-size:12px;color:#7f1d1d;background:radial-gradient(circle at 35% 30%,#fff7d6,#fbbf24 55%,#b45309);box-shadow:0 2px 6px rgba(0,0,0,.6),0 0 0 2px #7f1d1d} @keyframes dbBounce{from{transform:translateY(0)}to{transform:translateY(-6px)}} body.ysk-dth-derby .card.today .tg-pic{position:relative} body.ysk-dth-derby .card.today .tg-pic::after{content:\"\";position:absolute;left:4px;right:4px;top:52%;height:9px;border-radius:2px;background:repeating-linear-gradient(90deg,#b91c1c 0 6px,#fff 6px 9px);transform:rotate(-8deg);box-shadow:0 2px 4px rgba(0,0,0,.5)} body.ysk-dth-derby .card.today .td-goal::before{content:\"\";position:absolute;inset:0;z-index:0;pointer-events:none;background:radial-gradient(circle,#ef4444 0 2px,transparent 2.5px) 0 0/37px 41px,radial-gradient(circle,#fff 0 1.6px,transparent 2px) 11px 7px/29px 33px,radial-gradient(circle,#fbbf24 0 1.6px,transparent 2px) 21px 15px/43px 31px;opacity:0;animation:dbConf 2.6s ease-out 1} @keyframes dbConf{0%{opacity:.55;background-position:0 -60px,11px -40px,21px -80px}70%{opacity:.4}100%{opacity:0;background-position:0 260px,11px 280px,21px 220px}} body.ysk-dth-derby .card.today .tg-top>b{color:#fff;text-shadow:3px 3px 0 #b91c1c} body.ysk-dth-derby .card.today .tg-form b{border-radius:2px!important;transform:skewX(-10deg)} body.ysk-dth-derby .card.today .t3-lead{position:relative;background:linear-gradient(90deg,#fff7ed,#fde68a)!important;color:#3b0a0a!important;border:0!important;border-radius:8px!important;-webkit-mask:radial-gradient(circle 7px at 0 50%,transparent 6.5px,#000 7px) left/51% 100% no-repeat,radial-gradient(circle 7px at 100% 50%,transparent 6.5px,#000 7px) right/51% 100% no-repeat} body.ysk-dth-derby .card.today .t3-lead::after{content:\"\";position:absolute;top:6px;bottom:6px;right:62px;border-left:2px dashed rgba(127,29,29,.45)} body.ysk-dth-derby .card.today .t3-lead .t3-nm,body.ysk-dth-derby .card.today .t3-lead .t3-sb,body.ysk-dth-derby .card.today .t3-lead .t3-big{color:#7f1d1d!important} body.ysk-dth-derby .card.today .t3-lead .t3-big{font-family:ui-monospace,Menlo,monospace;font-weight:900;min-width:50px;margin-right:6px;text-align:center}";
    var smp = c.replace(/body\.ysk-dth-(\w+) \.card\.today/g, '.sh-dth.dth-$1').replace(/body\.ysw-dth \.card\.today/g, '.sh-dth');
    var st = document.createElement('style'); st.id = 'ysk-dth'; st.textContent = c + smp + '.sh-dth{display:block!important;position:relative;isolation:isolate;width:330px;height:118px;padding:10px 14px;border-radius:12px;background:var(--uin9, #121a26);overflow:hidden;text-align:left;border:1px solid rgba(255,255,255,.08)}.sh-dth .td-goal{display:block;height:100%;padding:0!important;border:0!important}.sh-dth .tg-body{display:flex;gap:12px;align-items:center}.sh-dth .tg-main{flex:1;min-width:0}.sh-dth .tg-top{display:flex;align-items:baseline;gap:8px}.sh-dth .tg-top>b{font-size:26px;font-weight:900;color:#fff}.sh-dth .tg-top>b i{font-style:normal;font-size:13px}.sh-dth .tg-top>span{font-size:12px;font-weight:800;color:var(--uin35, #cbd5e1)}.sh-dth .tg-pic i{display:block!important}.sh-dth .tg-form{margin-left:auto;display:flex;gap:2px}.sh-dth .tg-form b{font-size:9px;padding:1px 3px;border-radius:3px;color:#fff}.sh-dth .tg-form b.W{background:var(--uic5_13_2, #16a34a)}.sh-dth .tg-form b.L{background:var(--uic1_12_2, #dc2626)}'
      + '.sh-dthp{display:block!important;width:100%;aspect-ratio:440/157;border-radius:8px;background-size:cover;background-position:left top;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}#ysk-shop .sd-big>.sd-fake:has(.sh-dthp){width:330px;transform:none}#ysk-shop .sd-big>.sd-fake .sh-dthp{width:330px;height:118px;border-radius:10px}';
    document.head.appendChild(st);
    // 🎉 2026-12-03 (jacob "은하/더비 어지러워"): at rest the themes stay still; the big moment plays only when the rank changes
    var ev = document.createElement('style'); ev.id = 'ysk-dthev'; ev.textContent = 'body.ysk-dth-derby .card.today.dth-ev .td-goal::before{animation:dbConfE 2.6s ease-out 1}@keyframes dbConfE{0%{opacity:.6;background-position:0 -60px,11px -40px,21px -80px}70%{opacity:.45}100%{opacity:0;background-position:0 260px,11px 280px,21px 220px}}'
      + 'body.ysk-dth-derby .card.today.dth-ev .tg-bar i.me::after{animation:dbHop .5s cubic-bezier(.3,1.6,.5,1) 3 alternate}@keyframes dbHop{to{transform:translateY(-7px)}}'
      + 'body.ysk-dth-galaxy .card.today.dth-ev .tg-bar i.me::before{animation:gxSpinE 1.6s cubic-bezier(.2,.8,.3,1) 1}@keyframes gxSpinE{from{transform:translateY(var(--gy,0)) rotate(-378deg) scale(1.6)}to{transform:translateY(var(--gy,0)) rotate(-18deg)}}'
      + 'body.ysk-dth-galaxy .card.today.dth-ev::after{content:"";position:absolute;z-index:2;pointer-events:none;left:-10%;top:18%;width:160px;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,#fff);box-shadow:0 0 10px #c4b5fd;animation:gxShoot 1.4s ease-out 1 both}@keyframes gxShoot{from{transform:translateX(0) rotate(8deg);opacity:1}to{transform:translateX(560px) rotate(8deg);opacity:0}}'
      + 'body.ysk-dth-stadium .card.today.dth-ev .tg-bar i.me,body.ysk-dth-stadium .card.today.dth-ev .tg-pic{animation:stFlash 1.4s ease-out 1}@keyframes stFlash{0%{filter:brightness(2.4)}100%{filter:none}}';
    ev.textContent += 'body.ysk-dth-stadium .card.today.dth-ev .td-flow,body.ysk-dth-stadium .card.today.dth-ev .td-wxr .cur{animation:stFlash 1.4s ease-out 1}body.ysk-dth-galaxy .card.today.dth-ev .tf-svg circle:last-of-type{animation:gxSpinE 1.6s ease-out 1;transform-box:fill-box;transform-origin:center}body.ysk-dth-derby .card.today.dth-ev .tf-svg path{animation:dbHop .5s ease-out 2 alternate}';
    ev.textContent += ev.textContent.replace(/dth-ev/g, 'dth-ev2').replace(/(dbConfE|dbHop|gxSpinE|gxShoot|stFlash)/g, '$1B');   // two names so a class swap restarts it and nothing replays when it ends
    document.head.appendChild(ev);
    var rp = document.createElement('style'); rp.id = 'ysk-dthr'; rp.textContent = "body.ysk-dth-stadium .card.today .ts-c{position:relative;overflow:hidden;background:radial-gradient(ellipse 60% 70% at 8% -10%,rgba(255,250,220,.16),transparent 60%),radial-gradient(ellipse 60% 70% at 92% -10%,rgba(255,250,220,.16),transparent 60%),linear-gradient(180deg,#0b1630,#0a1222 62%,#0c3b23 62%,#0f4a2b 100%)!important;border:1px solid rgba(148,163,184,.18)!important}body.ysk-dth-stadium .card.today .ts-c::before{content:\"\";position:absolute;left:0;right:0;top:62%;bottom:0;pointer-events:none;background:repeating-linear-gradient(90deg,rgba(255,255,255,.05) 0 24px,transparent 24px 48px)}body.ysk-dth-stadium .card.today .ts-c>*{position:relative}body.ysk-dth-stadium .card.today .ts-c>b{font-family:ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#fef3c7!important;text-shadow:0 0 8px rgba(251,191,36,.45)}body.ysk-dth-stadium .card.today .tsb.last svg{filter:drop-shadow(0 0 5px rgba(255,250,220,.55))}body.ysk-dth-stadium .card.today .ts-l{color:#cbd5e1!important}body.ysk-dth-stadium .card.today .td-wxr .km,body.ysk-dth-stadium .card.today .td-wxr .kg{background:radial-gradient(circle,rgba(251,191,36,.10) 0 .8px,transparent 1.2px) 0 0/4px 4px,#05070c!important;border:1px solid #1f2937!important;border-radius:6px!important;box-shadow:inset 0 0 0 2px #0b0f17}body.ysk-dth-stadium .card.today .td-wxr em,body.ysk-dth-stadium .card.today .td-wxr b{font-family:ui-monospace,Menlo,monospace!important;color:#fbbf24!important;text-shadow:0 0 6px rgba(251,191,36,.7)}body.ysk-dth-stadium .card.today .td-wxr .cur{border-color:#fbbf24!important;box-shadow:0 0 0 1px #fbbf24,0 0 14px rgba(251,191,36,.35)}body.ysk-dth-stadium .card.today .td-flow{background:radial-gradient(circle,rgba(251,191,36,.08) 0 .8px,transparent 1.2px) 0 0/4px 4px,#05070c!important;border-radius:10px;box-shadow:inset 0 0 0 1px #1f2937,inset 0 0 0 4px #0b0f17}body.ysk-dth-stadium .card.today .tf-svg path{stroke:#fbbf24!important;filter:drop-shadow(0 0 3px rgba(251,191,36,.8))}body.ysk-dth-stadium .card.today .tf-svg circle{stroke:#05070c;stroke-width:1}body.ysk-dth-stadium .card.today .tf-svg rect{fill:rgba(34,197,94,.10)!important}body.ysk-dth-stadium .card.today .tf-ax,body.ysk-dth-stadium .card.today .tf-k b{font-family:ui-monospace,Menlo,monospace;fill:#fbbf24!important;color:#fbbf24!important}body.ysk-dth-galaxy .card.today .ts-c{position:relative;overflow:hidden;background:radial-gradient(ellipse 140% 60% at 50% 150%,rgba(167,139,250,.55) 0 40%,rgba(76,29,149,.35) 48%,transparent 62%),radial-gradient(circle,rgba(255,255,255,.5) 0 .7px,transparent 1.2px) 0 0/37px 29px,#070616!important;border:1px solid rgba(167,139,250,.22)!important;border-radius:14px!important}body.ysk-dth-galaxy .card.today .ts-c>b{color:#ede9fe!important}body.ysk-dth-galaxy .card.today .tsb svg line{stroke:#c4b5fd!important}body.ysk-dth-galaxy .card.today .tsb.last svg{filter:drop-shadow(0 0 6px rgba(196,181,253,.8))}body.ysk-dth-galaxy .card.today .td-wxr .km,body.ysk-dth-galaxy .card.today .td-wxr .kg{background:transparent!important;border:0!important}body.ysk-dth-galaxy .card.today .td-wxr i{position:relative;display:grid!important;place-items:center;width:34px;height:34px;margin:0 auto 2px;border-radius:50%;background:radial-gradient(circle at 32% 30%,#c4b5fd,#4c1d95 70%,#1e1036);box-shadow:inset -4px -4px 8px rgba(0,0,0,.5),0 0 10px rgba(167,139,250,.35)}body.ysk-dth-galaxy .card.today .td-wxr .kg i{background:radial-gradient(circle at 32% 30%,#fde68a,#d97706 70%,#451a03);box-shadow:inset -4px -4px 8px rgba(0,0,0,.5),0 0 12px rgba(251,191,36,.45)}body.ysk-dth-galaxy .card.today .td-wxr i::after{content:\"\";position:absolute;left:-7px;right:-7px;top:50%;height:8px;margin-top:-4px;border-radius:50%;border:1.5px solid rgba(237,233,254,.55);transform:rotate(-16deg);pointer-events:none}body.ysk-dth-galaxy .card.today .td-wxr .cur i{outline:2px solid #fde68a;outline-offset:3px}body.ysk-dth-galaxy .card.today .td-flow{background:radial-gradient(circle,rgba(255,255,255,.35) 0 .6px,transparent 1px) 0 0/23px 19px,#070616!important;border-radius:12px}body.ysk-dth-galaxy .card.today .tf-svg path{stroke:rgba(237,233,254,.7)!important;stroke-width:1.2!important;stroke-dasharray:3 3}body.ysk-dth-galaxy .card.today .tf-svg circle{r:3.2px;fill:#fff!important;filter:drop-shadow(0 0 3px #c4b5fd)}body.ysk-dth-galaxy .card.today .tf-svg rect{fill:rgba(167,139,250,.10)!important}body.ysk-dth-derby .card.today .ts-c{position:relative;overflow:hidden;background:repeating-linear-gradient(180deg,transparent 0 13px,rgba(0,0,0,.25) 13px 15px),linear-gradient(180deg,#3b0a0a,#1c0606)!important;border:1px solid rgba(239,68,68,.25)!important}body.ysk-dth-derby .card.today .ts-c>b{display:inline-block!important;width:auto!important;align-self:flex-start;padding:1px 10px;border-radius:2px;color:#fff!important;background:repeating-linear-gradient(90deg,#b91c1c 0 14px,#991b1b 14px 28px);box-shadow:0 2px 0 #fff,0 -2px 0 #fff,0 3px 6px rgba(0,0,0,.5);transform:rotate(-1.2deg)}body.ysk-dth-derby .card.today .ts-l{color:#fecaca!important}body.ysk-dth-derby .card.today .td-wxr .km,body.ysk-dth-derby .card.today .td-wxr .kg{background:linear-gradient(180deg,#fff7ed,#fde68a)!important;border:0!important;border-radius:6px!important;-webkit-mask:radial-gradient(circle 5px at 50% 0,transparent 4.5px,#000 5px) top/100% 51% no-repeat,radial-gradient(circle 5px at 50% 100%,transparent 4.5px,#000 5px) bottom/100% 51% no-repeat}body.ysk-dth-derby .card.today .td-wxr em,body.ysk-dth-derby .card.today .td-wxr b{color:#7f1d1d!important;font-family:ui-monospace,Menlo,monospace!important}body.ysk-dth-derby .card.today .td-wxr .cur{box-shadow:inset 0 0 0 2px #b91c1c!important}body.ysk-dth-derby .card.today .td-flow{background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.06),transparent 60%),#16261c!important;border-radius:8px;box-shadow:inset 0 0 0 5px #5b3a1e,inset 0 0 0 6px #3b2513}body.ysk-dth-derby .card.today .tf-svg path{stroke:#f1f5f9!important;stroke-width:1.8!important;opacity:.85;stroke-dasharray:6 2.5}body.ysk-dth-derby .card.today .tf-svg circle{fill:none!important;stroke:#f1f5f9;stroke-width:1.4}body.ysk-dth-derby .card.today .tf-svg rect{fill:rgba(255,255,255,.05)!important}body.ysk-dth-derby .card.today .tf-ax{fill:#e2e8f0!important}"; document.head.appendChild(rp);   // 🎨 오른쪽 판도 테마 장면으로 (jacob "오른쪽에 있는 애들도?")
    var rk = null; setInterval(function () {
      if (!/ysk-dth-/.test(document.body.className)) return; var b = document.querySelector('.card.today .tg-top b'), t = b ? b.textContent : null;
      if (t && rk && t !== rk) { var c2 = b.closest('.card.today'), k2 = c2.classList.contains('dth-ev') ? 'dth-ev2' : 'dth-ev'; c2.classList.remove('dth-ev', 'dth-ev2'); c2.classList.add(k2); }
      if (t) rk = t;
    }, 2500);
  })();
  var SH_SEL = null;   // the card picked last (bought or not): the right panel shows it
  // 📊 리그 순위표 꾸미기 (jacob 2026-12-03 "첫 페이지 팀 순위판도 코인으로, 여러 컨셉"): the dashboard league table changes form
  // (newspaper · TV graphics · LED board · castle steps · Olympus · ??? marble tablet). Still at rest; when our rank changes our row lifts once.
  (function () {
    if (!shCat('ltb')) { var g = { cat: 'ltb', name: '📊 리그 순위표', note: '첫 화면 리그 순위표가 컨셉에 맞게 모양이 바뀌어요 · 순위가 바뀌면 우리 팀 줄에 연출', items: [['base', '기본', 0], ['paper', '조간 스포츠면', 2500, '📰'], ['tv', '중계 그래픽', 9000, '📺'], ['led', '전광판 LED', 30000, '🟨'], ['castle', '계단 성채', 85000, '🏰'], ['olymp', '올림푸스', 200000, '⚡'], ['myst', '왕조의 연대기', 320000, '📜']] };
      g.items.forEach(function (it) { it[2] = it[2] * 100; }); SHOP.push(g); SECRET.ltb = ['myst', '왕조의 연대기', '📜']; }
    if (IS_OV || document.getElementById('ysk-ltb')) return; var st = document.createElement('style'); st.id = 'ysk-ltb'; st.textContent = "body.ysk-ltb-paper .card.ltable{background:linear-gradient(180deg,#f4ecd8,#ebe1c6)!important;color:#1f1a10!important;border:0!important;box-shadow:0 10px 30px rgba(0,0,0,.45),inset 0 0 60px rgba(120,90,30,.18)!important}body.ysk-ltb-paper .card.ltable .lg-head{border-bottom:3px double #1f1a10;padding-bottom:6px}body.ysk-ltb-paper .card.ltable .lg-head b,body.ysk-ltb-paper .card.ltable .lg-head span,body.ysk-ltb-paper .card.ltable .lg-me b,body.ysk-ltb-paper .card.ltable td,body.ysk-ltb-paper .card.ltable th{color:#1f1a10!important;font-family:\"Nanum Myeongjo\",\"Noto Serif KR\",Georgia,serif}body.ysk-ltb-paper .card.ltable .lg-head b{font-size:20px;letter-spacing:.02em}body.ysk-ltb-paper .card.ltable .lg-logo{filter:grayscale(1) contrast(1.3)}body.ysk-ltb-paper .card.ltable .team img{filter:grayscale(1) contrast(1.2)}body.ysk-ltb-paper .card.ltable th{border-bottom:1.5px solid #1f1a10!important;font-weight:800}body.ysk-ltb-paper .card.ltable td{border-bottom:1px dotted rgba(31,26,16,.35)!important;background:none!important}body.ysk-ltb-paper .card.ltable td.dim{color:#6b5d3e!important}body.ysk-ltb-paper .card.ltable tr.mine td{background:linear-gradient(transparent 18%,rgba(250,204,21,.65) 18% 82%,transparent 82%)!important;color:#000!important}body.ysk-ltb-paper .card.ltable td.zone[class*=\"z-\"]{box-shadow:inset 3px 0 0 #1f1a10!important;opacity:.7}body.ysk-ltb-paper .card.ltable td.zone.z-down{box-shadow:inset 3px 0 0 #b91c1c!important;opacity:1}body.ysk-ltb-paper .card.ltable .lg-me b{color:#b91c1c!important;font-weight:900}body.ysk-ltb-paper .card.ltable p,body.ysk-ltb-paper .card.ltable .lg-leg,body.ysk-ltb-paper .card.ltable small{color:#4a3f28!important}body.ysk-ltb-tv .card.ltable{background:linear-gradient(180deg,#0b1430,#0a0f1f)!important;border:0!important;border-radius:4px!important;overflow:hidden}body.ysk-ltb-tv .card.ltable .lg-head{margin:-14px -14px 8px;padding:12px 18px 12px 22px;background:linear-gradient(100deg,var(--acc,#e5484d) 0 62%,#fff 62% 63%,#13204a 63%);clip-path:polygon(0 0,100% 0,100% 100%,3% 100%)}body.ysk-ltb-tv .card.ltable .lg-head b,body.ysk-ltb-tv .card.ltable .lg-head span{color:#fff!important;text-transform:uppercase;letter-spacing:.04em}body.ysk-ltb-tv .card.ltable .lg-me b{color:#fde68a!important}body.ysk-ltb-tv .card.ltable th{color:#93c5fd!important;font-size:10.5px;letter-spacing:.08em}body.ysk-ltb-tv .card.ltable tbody tr:nth-child(odd) td{background:rgba(255,255,255,.035)}body.ysk-ltb-tv .card.ltable td.pos{color:#fff;background:#13204a!important;clip-path:polygon(0 0,100% 0,80% 100%,0 100%)}body.ysk-ltb-tv .card.ltable td.pts{background:#fff!important;color:#0b1430!important;clip-path:polygon(15% 0,100% 0,100% 100%,0 100%);text-align:center}body.ysk-ltb-tv .card.ltable tr.mine td{background:linear-gradient(90deg,rgba(var(--acc-rgb,229,72,77),.85),rgba(var(--acc-rgb,229,72,77),.55))!important;color:#fff!important}body.ysk-ltb-tv .card.ltable tr.mine td.pts{background:#fde68a!important;color:#1b1406!important}body.ysk-ltb-tv .card.ltable tr.mine td:first-child{box-shadow:inset 6px 0 0 #fde68a!important}body.ysk-ltb-led .card.ltable{background:radial-gradient(circle,rgba(251,191,36,.07) 0 .8px,transparent 1.2px) 0 0/4px 4px,#04060a!important;border:2px solid #1f2937!important;box-shadow:inset 0 0 0 4px #0b0f17,0 10px 30px rgba(0,0,0,.6)!important}body.ysk-ltb-led .card.ltable td,body.ysk-ltb-led .card.ltable th,body.ysk-ltb-led .card.ltable .lg-head b,body.ysk-ltb-led .card.ltable .lg-me b{font-family:ui-monospace,\"D2Coding\",Menlo,monospace!important;color:#fbbf24!important;text-shadow:0 0 5px rgba(251,191,36,.65)}body.ysk-ltb-led .card.ltable .team .tn{color:#fde68a!important}body.ysk-ltb-led .card.ltable td.dim{color:#a16207!important;text-shadow:none}body.ysk-ltb-led .card.ltable th{color:#92400e!important;text-shadow:none}body.ysk-ltb-led .card.ltable td{border-bottom:1px solid rgba(251,191,36,.08)!important;background:none!important}body.ysk-ltb-led .card.ltable td.zone[class*=\"z-\"]{box-shadow:none!important;position:relative}body.ysk-ltb-led .card.ltable td.zone[class*=\"z-\"]::after{content:\"\";position:absolute;left:0;top:50%;width:6px;height:6px;margin-top:-3px;border-radius:50%;background:currentColor;box-shadow:0 0 6px currentColor}body.ysk-ltb-led .card.ltable tr.mine td{background:#fbbf24!important;color:#04060a!important;text-shadow:none!important}body.ysk-ltb-led .card.ltable tr.mine td *,body.ysk-ltb-led .card.ltable tr.mine .team .tn{color:#04060a!important;text-shadow:none!important}body.ysk-ltb-led .card.ltable .lg-logo,body.ysk-ltb-led .card.ltable .team img{filter:sepia(1) saturate(3) hue-rotate(-15deg) brightness(.95)}body.ysk-ltb-castle .card.ltable{background:linear-gradient(180deg,#1d1a24,#120f18)!important;border:1px solid rgba(214,180,106,.3)!important}body.ysk-ltb-castle .card.ltable .lg-head{border-bottom:0;padding-bottom:14px;background:linear-gradient(#2a2531,#2a2531) 0 100%/100% 8px no-repeat;-webkit-mask:linear-gradient(#000 0 0) top/100% calc(100% - 8px) no-repeat,repeating-linear-gradient(90deg,#000 0 18px,transparent 18px 28px) bottom/100% 8px no-repeat}body.ysk-ltb-castle .card.ltable .lg-head b{color:#f3e2b3!important;font-family:\"Nanum Myeongjo\",Georgia,serif;letter-spacing:.06em}body.ysk-ltb-castle .card.ltable tbody tr td{background:repeating-linear-gradient(90deg,transparent 0 46px,rgba(0,0,0,.35) 46px 48px),linear-gradient(180deg,#3a3442,#2a2531)!important;border-bottom:3px solid #17141c!important;color:#ece4d2}body.ysk-ltb-castle .card.ltable tbody tr td:nth-child(2){box-shadow:inset 3px 0 0 rgba(255,255,255,.06)}body.ysk-ltb-castle .card.ltable tbody tr:first-child td{background:linear-gradient(180deg,#d6b46a,#8a6a2a)!important;color:#1b1406!important}body.ysk-ltb-castle .card.ltable tbody tr:first-child td.pos::before{content:\"👑\";position:absolute;margin:-14px 0 0 -6px;font-size:12px}body.ysk-ltb-castle .card.ltable tbody tr:first-child td.pos{position:relative}body.ysk-ltb-castle .card.ltable tbody tr:has(td.z-down) td{background:linear-gradient(180deg,#3a2224,#1f1214)!important;color:#fca5a5}body.ysk-ltb-castle .card.ltable tbody tr:has(td.z-down) td:nth-child(3){background:linear-gradient(100deg,#3a2224 0 70%,#0a0607 70.5% 71.5%,#3a2224 72%)!important}body.ysk-ltb-castle .card.ltable tr.mine td{background:linear-gradient(180deg,rgba(var(--acc-rgb,229,72,77),.9),rgba(var(--acc-rgb,229,72,77),.6))!important;color:#fff!important}body.ysk-ltb-castle .card.ltable tr.mine .team .tn::after{content:\"🚩\";margin-left:4px}body.ysk-ltb-castle .card.ltable td.zone[class*=\"z-\"]{box-shadow:inset 4px 0 0 currentColor!important}body.ysk-ltb-olymp .card.ltable{position:relative;overflow:hidden;background:linear-gradient(180deg,#dbeafe 0,#93c5fd 9%,#1e293b 30%,#111827 70%,#3b0d06 92%,#7c1d06)!important;border:1px solid rgba(253,230,138,.45)!important}body.ysk-ltb-olymp .card.ltable::before{content:\"\";position:absolute;left:0;right:0;top:0;height:120px;pointer-events:none;background:radial-gradient(ellipse 30% 40% at 15% 100%,#fff,transparent 70%),radial-gradient(ellipse 35% 45% at 50% 110%,#f8fafc,transparent 70%),radial-gradient(ellipse 30% 40% at 85% 100%,#fff,transparent 70%);opacity:.55}body.ysk-ltb-olymp .card.ltable::after{content:\"\";position:absolute;left:0;right:0;bottom:0;height:90px;pointer-events:none;background:radial-gradient(ellipse 20% 50% at 20% 120%,#f97316,transparent 70%),radial-gradient(ellipse 25% 60% at 65% 130%,#ef4444,transparent 70%);opacity:.55}body.ysk-ltb-olymp .card.ltable>*{position:relative;z-index:1}body.ysk-ltb-olymp .card.ltable .lg-head b,body.ysk-ltb-olymp .card.ltable .lg-head span{color:#0f172a!important;text-shadow:0 1px 0 rgba(255,255,255,.6)}body.ysk-ltb-olymp .card.ltable .lg-me b{color:#b45309!important}body.ysk-ltb-olymp .card.ltable th{color:#1e293b!important}body.ysk-ltb-olymp .card.ltable td{background:rgba(15,23,42,.55)!important;color:#f1f5f9!important;border-bottom:1px solid rgba(255,255,255,.06)!important}body.ysk-ltb-olymp .card.ltable tbody tr:has(td.z-champion) td{background:linear-gradient(90deg,rgba(253,230,138,.95),rgba(253,230,138,.55))!important;color:#422006!important}body.ysk-ltb-olymp .card.ltable tbody tr:has(td.z-champion) td:nth-child(3)::after{content:\" ⚡\";color:#b45309}body.ysk-ltb-olymp .card.ltable tbody tr:has(td.z-down) td{background:rgba(69,10,10,.72)!important;color:#fecaca!important}body.ysk-ltb-olymp .card.ltable tr.mine td{background:rgba(var(--acc-rgb,229,72,77),.8)!important;color:#fff!important;box-shadow:0 0 0 1px rgba(253,230,138,.7)}body.ysk-ltb-olymp .card.ltable.ltb-ev::before{animation:ltbBolt .9s ease-out 1}@keyframes ltbBolt{0%,20%,40%{opacity:1;filter:brightness(3)}10%,30%{opacity:.2}100%{opacity:.55;filter:none}}body.ysk-ltb-myst .card.ltable{background:radial-gradient(ellipse at 30% 20%,rgba(255,255,255,.12),transparent 50%),repeating-linear-gradient(115deg,rgba(255,255,255,.03) 0 3px,transparent 3px 19px),linear-gradient(160deg,#eeecea,#d6d3d1 50%,#b5aea8)!important;border:3px solid #b8860b!important;box-shadow:inset 0 0 0 2px #fde68a,0 14px 40px rgba(0,0,0,.6)!important}body.ysk-ltb-myst .card.ltable td,body.ysk-ltb-myst .card.ltable th,body.ysk-ltb-myst .card.ltable .lg-head b,body.ysk-ltb-myst .card.ltable .lg-head span{color:#292524!important;font-family:\"Nanum Myeongjo\",Georgia,serif!important;text-shadow:0 1px 0 rgba(255,255,255,.55),0 -1px 0 rgba(0,0,0,.25)}body.ysk-ltb-myst .card.ltable td{background:none!important;border-bottom:1px solid rgba(41,37,36,.18)!important}body.ysk-ltb-myst .card.ltable td.pos{color:#7c5a10!important}body.ysk-ltb-myst .card.ltable tr.mine td{background:linear-gradient(90deg,#292524,#44403c,#292524)!important;color:#fde68a!important;text-shadow:none!important}body.ysk-ltb-myst .card.ltable tr.mine .tn{background:linear-gradient(90deg,#fde68a,#fff7d6,#f5c542);-webkit-background-clip:text;background-clip:text;color:transparent!important;text-shadow:none!important;font-weight:900}body.ysk-ltb-myst .card.ltable .lg-me b{color:#7c5a10!important}body.ysk-ltb-myst .card.ltable.ltb-ev tr.mine td{animation:ltbGild 1.4s ease-out 1}@keyframes ltbGild{0%{filter:brightness(1.8)}100%{filter:none}}body.ysw-ltb .card.ltable.ltb-ev tr.mine td{animation:ltbLift .9s cubic-bezier(.2,1.4,.4,1) 1}@keyframes ltbLift{0%{transform:translateY(6px);filter:brightness(1.6)}100%{transform:none;filter:none}}body.ysw-ltb .card.ltable td:nth-child(3){white-space:nowrap}"; document.head.appendChild(st);
    var rk = null; setInterval(function () { if (!/ysk-ltb-/.test(document.body.className)) return; var t = document.querySelector('.card.ltable tr.mine td.pos'), v = t ? t.textContent : null;
      if (v && rk && v !== rk) { var c = t.closest('.card.ltable'); c.classList.remove('ltb-ev'); void c.offsetWidth; c.classList.add('ltb-ev'); setTimeout(function () { c.classList.remove('ltb-ev'); }, 1600); } if (v) rk = v; }, 2500);
  })();
  // ⚽ GOAL 연출 · 💬 채팅 창 틀 · 📊 상단 창 카드. Looks only (no odds, no coin income). The look of every new item is in lazy v6-shop4.css (main window)
  // or v6-ovparts.css (the FM-over windows), loaded only while one is worn or the shop is open. Row: cat id|name|Y|icon|look|motion
  var SH4 = {}, SH4_TXT = {}, SH4_CATS = { tl: ['⏱ 타임라인 아이콘', '경기 타임라인 · 경기 기록의 골 · 카드 · 교체 아이콘 모양 · ● 0'] };
  'sbst flip|플립 숫자판|2600|🔢|점수가 반으로 나뉜 넘김판 숫자로 · 점수가 바뀌면 그 숫자만 한 번 넘어가요|0;sbst wood|옛 구장 나무판|2200|🪵|나무판에 흰 페인트 숫자|0;sbst dial|시계판|3400|🕰|점수가 둥근 시계판 안에, 금빛 테두리|0;sbst tape|테이프 수기판|900|📼|테이프 위에 마커 글씨|0;tl stamp|도장|900|🔴|골 · 카드 · 교체가 도장 아이콘|0;tl line|선 아이콘|700|〰️|얇은 선 아이콘|0;tl pixel|픽셀|800|👾|8비트 아이콘|0;tl gold|금박|1600|🥇|금박 아이콘|0;goal kop|관중 카드섹션|2400|🟥|관중석 색판이 한 줄씩 뒤집혀요|골 1.2초;goal extra|호외 도장|1800|🗞|골 띠가 신문 호외로, 분 칸에 호외 도장 (FM 위 GOAL 창은 카드섹션 모양)|골 0.8초;goal chalk|분필 낙서|1200|✏️|매치센터 골 띠가 칠판이 되고 분필로 밑줄 (FM 위 GOAL 창은 기본 모양)|골 1초;goal tunnel|조명 터널|3200|💡|골 띠에 조명이 터널처럼 지나가요 (FM 위 GOAL 창은 사선 모양)|골 1.2초;ovchat scarf|머플러|1400|🧣|머플러 줄무늬 테두리|0;ovchat slate2|칠판|1100|🟩|칠판 바탕에 분필 닉|0;ovchat radio|라디오|1600|📻|라디오 패널|0;ovchat kit|홈 줄무늬|1200|👕|우리 팀 색 줄무늬|0;ovtop flip2|플립|1800|🔢|숫자 넘김판|0;ovtop pennant|페넌트|1400|🚩|삼각기 모양|0;ovtop slate3|슬레이트|1100|🪨|석판|0;ovtop scarf2|머플러|1300|🧣|머플러 줄|0'.split(';').forEach(function (row) { var a = row.split('|'), ci = a[0].split(' '), c = ci[0], id = ci[1];
    var g = shCat(c); if (!g && SH4_CATS[c]) { g = { cat: c, name: SH4_CATS[c][0], note: SH4_CATS[c][1], items: [['base', '기본', 0, '⏱']] }; var iq = SHOP.indexOf(shCat('q15')); if (iq >= 0) SHOP.splice(iq + 1, 0, g); else SHOP.push(g); WIDGET_CATS.push(c); }
    if (!g || g.items.some(function (x) { return x[0] === id; })) return;
    var it = [id, a[1], (+a[2] || 0) * 1000, a[3]]; if (c === 'emote') it[3] = a[4].split(' · '); if (c === 'title') it.push('ach'); g.items.push(it); SH4[c + '-' + id] = 1; SH4_TXT[c + '.' + id] = a[4] + (a[5] && a[5] !== '0' ? ' · 움직임: ' + a[5] + '만 한 번' : ' · 움직임 없음 (fps 0)'); });
  // ══ 코인샵 9차 · shop9-v1 (jacob 12-13 "코인샵 다 다시 검수하고 오버레이 꾸미기랑 이 화면(매치센터) 꾸미기 좋다 더 발전시켜바" → 1차 시안 '추천 전부'):
  //   three 매치센터 skin lines (🌙 나이트 매치 · 📰 1면 포스터 · 🛡 엠블럼 메탈) over 점수판 · 흐름 그래프 · 포메이션 판 · 시즌 N호 태그 (all four worn = one extra
  //   goal moment), singles (홈 유니폼 줄무늬 점수판, 누적 xG 계단, 공 카운터) and FM-over parts (GOAL 상자 · 득점 카드 케이스 · 순위 바뀌는 순간 · 경기 끝 카드).
  //   Looks: lazy v6-shop9.css (main) / v6-ovparts.css (FM-over windows). Calm at rest, one moment on the event only. Row: cat id|name|Y|icon|look|motion
  var SH9 = {}, SH9_CATS = { ntag: ['🏷 시즌 N호 태그', '점수판 득점자 줄의 \'시즌 N호\' 태그 · 이정표 골(10·20·25호…)에만 한 번 빛나요', 'sbst', 'match'], mxp: ['🟩 포메이션 판', '매치센터 우리 포메이션 · 지금 평점 판 · ● 0', 'flow', 'match'],
    xgs: ['📈 누적 xG 계단', '매치센터 누적 xG 계단 그래프 · ● 0', 'flow', 'match'], ovfjc: ['🃏 득점 카드 케이스', '골 때 FM 위에 뜨는 득점 카드 모양 · ● 0', 'ovgoal', 'ov'],
    ovft: ['⏱ 경기 끝 카드', 'FM 위 경기 끝 카드 모양 · ● 0', 'ovgoal', 'ov'], ovrank: ['📊 순위 바뀌는 순간', '위쪽 정보창의 실시간 순위가 바뀐 뒤 처음 보일 때 한 번 · 가볍게 모드면 꺼짐', 'ovtop', 'ov'],
    /* round 2 (jacob 12-13 "종류 더 많이" → '14가지 전부') */
    mcst: ['📊 경기 기록 막대', '매치센터 경기 기록 막대 (점유율 · 슈팅 …) 모양 · ● 0', 'flow', 'match'], mctl: ['🕘 타임라인 골 줄', '매치센터 경기 타임라인의 우리 골 줄 · ● 0', 'flow', 'match'],
    mclt: ['📋 순위표 우리 줄', '매치센터 순위표에서 우리 팀 줄 · ● 0', 'flow', 'match'], mxf: ['🧑 피치 얼굴 테두리', '포메이션 판 얼굴 테두리 · 오늘 최고 평점만 금빛 · ● 0', 'flow', 'match'],
    mcsay: ['🗨 비서 한마디 띠', '점수판 아래 비서 한 줄 (FM 위 비서 자막과 따로) · ● 0', 'sbst', 'match'], mcsea: ['🏅 시즌 득점·도움 칸', '매치센터 시즌 득점 · 도움 순위 줄 · ● 0', 'flow', 'match'],
    flg: ['⚽ 흐름 그래프 골 표시', '흐름 그래프 위 우리 골 표시 · ● 0', 'flow', 'match'], mcft: ['🧾 경기 끝 결과 카드', '경기가 끝나면 매치센터에 뜨는 결과 카드 · ● 0', 'flow', 'match'],
    mcsub: ['📢 교체 알림 줄', '매치센터 교체 체크의 \'고려 · 교체\' 줄 (하프타임에 가장 많이 봐요) · ● 0', 'flow', 'match'],
    ovsub: ['🔁 교체 보드 순간', 'FM 위 정보창에 교체 소식이 뜰 때 한 번 · 가볍게 모드면 꺼짐', 'ovtop', 'ov'], ovcard: ['🟨 카드 순간', 'FM 위 경고 · 퇴장 띠에 한 번 · 가볍게 모드면 꺼짐', 'ovtop', 'ov'],
    ovko: ['🎬 킥오프 순간', '경기 시작 첫 정보창에 한 번 · 가볍게 모드면 꺼짐', 'ovtop', 'ov'], ovwh: ['🏁 경기 끝 휘슬', 'FM 위 경기 끝 카드가 뜰 때 한 번 · 가볍게 모드면 꺼짐', 'ovgoal', 'ov'],
    ovng: ['⚡ 다음 골 예측 칸', '⚡ 다음 골 고르기 칸 모양 (배당 · 코인은 그대로) · 매치센터와 FM 위 채팅 둘 다 · ● 0', 'ovtop', 'ov'] };
  var SH9_OV = ['ovfjc', 'ovft', 'ovrank', 'ovsub', 'ovcard', 'ovko', 'ovwh', 'ovng'];
  ('sbst nmatch|나이트 매치|2400|🌙|조명 켜진 밤 경기: 양쪽 팀 색 위로 조명이 번지고 점수 칸 위에 조명등이 켜져요|골 때 조명 한 번 깜빡;sbst poster|1면 포스터|1500|📰|스포츠 신문 1면 인쇄: 팀 색에 인쇄 점, 점수는 종이 위에|골 때 GOAL 도장 한 번;'
   + 'sbst emblem|엠블럼 메탈|4200|🛡|금속판에 새긴 점수, 팀 색이 비치는 금속 판|골 때 금빛 한 줄;sbst kit|홈 유니폼 줄무늬|1700|🎽|양쪽 팀이 자기 유니폼 색 줄무늬로. 어느 팀이든 자동|0;'
   + 'flow nmatch|나이트 매치|1300|🌙|어두운 판 위 밤 네온 선|0;flow poster|1면 데이터|600|📰|신문 그래프처럼 종이 위 검은 선과 빨간 점선|0;flow emblem|오실로스코프|1800|🛡|녹색 측정기 화면과 격자|0;'
   + 'mxp nmatch|나이트 잔디|1500|🌙|줄무늬 잔디에 양쪽 위 조명, 검은 평점 칩|0;mxp poster|자석 전술판|1000|📰|화이트보드 격자 위에 팀 색 자석|0;mxp emblem|홀로 테이블|2400|🛡|파란 홀로그램 전술 테이블|0;'
   + 'ntag nmatch|이정표 빛|600|🌙|보라에서 금빛으로 번지는 태그|이정표 골에 한 번 빛;ntag poster|스티커|400|📰|살짝 기운 노란 스티커|이정표 골에 한 번 빛;ntag emblem|금박 넘버|1100|🛡|금박 태그|이정표 골에 한 번 빛;ntag ball|공 카운터|200|⚽|흰 공 모양 태그|이정표 골에 한 번 빛;'
   + 'xgs chalk|분필 칠판|400|🧑‍🏫|칠판 위 분필 계단, 상대는 노란 점선|0;xgs neon|네온|1000|💜|밤 네온 계단|0;xgs osc|오실로스코프|1800|📟|측정기 화면 위 계단|0;'
   + 'mcst tv|방송 사선|1300|📺|막대가 중계 화면처럼 기울어진 칸으로|0;mcst chalk|분필|200|🧑‍🏫|칠판에 분필로 칠한 막대|0;mcst led|LED 칸|600|🟧|전광판 LED 칸 막대|0;mctl tick|방송 티커|1100|📺|골 줄이 검은 중계 티커로, 팀 색 줄|0;mctl type|신문 활자|600|📰|골 줄이 신문 활자로|0;mctl note|경기 일지|200|📝|노란 메모지 손글씨 일지|0;mclt sheet|스프레드시트|150|📗|엑셀처럼 초록 칸으로 우리 줄 표시|0;mclt tv|방송 그래픽|1000|📺|팀 색이 번지는 중계 그래픽 줄|0;mclt scout|스카우트 메모|500|🖊|종이 메모에 승점을 빨간 동그라미|0;mxf ring|팀 색 링|200|⭕|얼굴 사진에 팀 색 링|0;mxf shield|주장 방패|1100|🛡|얼굴이 방패 모양, 금 테두리|0;mxf hex|육각 카드|600|⬡|얼굴이 육각 카드|0;mxf laurel|월계관|2100|🏅|최고 평점 선수 얼굴에 금빛 월계 링|0;mcsay radio|라디오|400|📻|FM 라디오 주파수 줄처럼|0;mcsay tele|방송 자막|1300|📺|팀 색 방송 자막 띠|0;mcsay chat|말풍선|150|💬|하얀 말풍선|0;mcsea podium|시상대|2400|🥇|1·2·3위 줄에 금 · 은 · 동|0;mcsea wall|명예의 벽|1100|🪵|나무 명판에 금 글씨|0;mcsea tcard|트레이딩 카드 줄|300|🃏|줄마다 카드 테두리|0;flg ball|공|100|⚽|우리 골 표시가 큰 공|0;flg star|별|300|⭐|우리 골 표시가 금별|0;flg fire|불꽃|500|🔥|우리 골 표시가 불꽃|0;flg flag|분 깃발|800|🚩|팀 색 깃발에 골 분|0;mcft whistle|휘슬|350|📣|흰 휘슬 줄이 위에 그어진 결과 카드|0;mcft paper|신문|1000|📰|신문 지면 결과 카드|0;mcft board|전광판|1700|🟨|전광판 마감 결과 카드|0;mcsub tele|방송 띠|800|📺|교체 고려 줄이 방송 띠로|0;mcsub memo|전술 메모|200|📝|노란 전술 메모 줄|0;ovsub led|LED 보드|2100|🔢|대기심 LED 보드처럼 빨강 · 초록으로 켜져요|교체 때 2초;ovsub sign|손팻말|200|🪧|하얀 손팻말 모양|교체 때 1초;ovsub board|전광판|1000|🟨|경기장 전광판 줄|교체 때 1초;ovsub band|방송 띠|500|📺|팀 색 방송 띠가 한 번 지나가요|교체 때 1초;ovcard ref|심판 카드|1000|🟨|심판이 카드를 들어 올리는 모양 (퇴장은 더 크게)|카드 때 1초;ovcard flash|번쩍|150|⚡|띠가 카드 색으로 한 번 번쩍|카드 때 0.6초;ovcard stamp|도장|500|🔴|카드 색 도장이 찍혀요|카드 때 0.5초;ovko tunnel|터널 입장|1700|🚪|터널 밖으로 나오듯 어둠에서 밝아져요|킥오프 2초;ovko coin|코인 토스|300|🪙|동전이 한 번 떨어져요|킥오프 1초;ovko chant|응원가 첫 줄|800|🎵|팀 색 응원 띠가 지나가요|킥오프 1.5초;ovwh whistle|휘슬|300|📣|흰 휘슬 줄이 한 번 그어져요|경기 끝 1초;ovwh paper|호외 마감|1000|📰|FULL TIME 호외 도장|경기 끝 0.6초;ovwh board|전광판 마감|1700|🟨|전광판이 FT로 깜빡 꺼졌다 켜져요|경기 끝 1.2초;ovng slip|경기표|100|🎫|점선 경기표 칸|0;ovng neon|네온|1100|💜|보라 네온 버튼|0;ovng hand|손글씨|400|✍|노트 위 손글씨 칸|0;'
   + 'ovgoal shutter|LED 셔터|1700|📟|LED 셔터가 내려오고 전구가 켜지며 GOAL!이 나와요|골 1.5초;ovgoal chant|응원 띠|1100|📣|우리 팀 색 응원 머플러를 펼치고 박수에 맞춰 글자가 뛰어요|골 1.5초;'
   + 'ovfjc chrome|크롬 /10|1300|💿|득점 카드가 크롬 트레이딩 카드로, 판 번호 /10|0;ovfjc plate|금속 명판 1/1|4900|🏅|검은 판에 금 테두리, 1/1 각인|0;ovfjc extra|호외|400|🗞|종이 카드에 빨간 호외 도장|0;'
   + 'ovrank odo|주행거리계|800|🔢|바뀐 순위 숫자가 굴러가며 바뀌어요|순위 바뀐 뒤 1번;ovrank flip|플립|1700|🗂|순위 숫자가 넘김판처럼 넘어가요|순위 바뀐 뒤 1번;ovrank chalk|칠판|350|🧑‍🏫|칠판에 지우고 다시 쓰듯 바뀌어요|순위 바뀐 뒤 1번;'
   + 'ovft chalk|분필 칠판|200|🧑‍🏫|경기 끝 카드가 칠판으로|0;ovft wboard|화이트보드|600|📋|화이트보드에 마커 글씨|0;ovft tablet|분석 태블릿|1500|📱|분석 태블릿 화면|0').split(';').forEach(function (row) {
    var a = row.split('|'), ci = a[0].split(' '), c = ci[0], id = ci[1], g = shCat(c), N = SH9_CATS[c];
    if (!g && N) { g = { cat: c, name: N[0], note: N[1], items: [['base', '기본', 0, N[0].split(' ')[0]]] }; var iq = SHOP.indexOf(shCat(N[2])); if (iq >= 0) SHOP.splice(iq + 1, 0, g); else SHOP.push(g); if (SH9_OV.indexOf(c) < 0) WIDGET_CATS.push(c);   /* overlay parts: their classes go through OVP_CATS and the tile shows the part */
      SH_GRP.forEach(function (x) { if (x[0] === N[3] && x[2] && x[2].indexOf(c) < 0) { var j = x[2].indexOf(N[2]); x[2].splice(j >= 0 ? j + 1 : x[2].length, 0, c); } }); if (SH9_OV.indexOf(c) >= 0 && OVP_CATS.indexOf(c) < 0) OVP_CATS.push(c); }
    if (!g || g.items.some(function (x) { return x[0] === id; })) return;
    g.items.push([id, a[1], (+a[2] || 0) * 1000, a[3]]); SH9[c + '-' + id] = 1; SH4_TXT[c + '.' + id] = a[4] + (a[5] && a[5] !== '0' ? ' · 움직임: ' + a[5] + '만' : ' · 움직임 없음 (fps 0)'); });
  [['nmatch', '🌙 나이트 매치 세트'], ['poster', '📰 1면 포스터 세트'], ['emblem', '🛡 엠블럼 메탈 세트']].forEach(function (l) { if (!SETS.some(function (x) { return x[0] === 'ln' + l[0]; })) SETS.push(['ln' + l[0], l[1], { sbst: l[0], flow: l[0], mxp: l[0], ntag: l[0] }]); });
  // style-sets. Install after shop9 creates ovfjc. ovng remains the next-goal prediction.
  (function () {
    var sets = { bcast: '방송', sprint: '스프린트', folio: '폴리오', orbit: '오비트', manga: '만화 한 컷', arcade: '오락실 대전', depart: '출발 안내판', najeon: '나전칠기', jersey: '유니폼', alley: '네온 골목', snack: '분식집 메뉴판', bill: '영수증', groovy: '70년대 포스터',
      crst: '엠블럼', hanji: '먹과 한지', pure: '깔끔 화이트', dlab: '데이터 분석실', metro: '노선도',
      isle: '잉글랜드 중계', nova: '유럽 대항전 중계', fcut: '축구 게임 카드', term: '데이터 터미널', duel: '라이벌전', frost: '겨울 경기', medal: '결승 무대', debut: '개막전', note: '감독 수첩', pixel: '픽셀 타운', knit: '응원 머플러', docu: '구단 다큐', tifo: '카드 섹션', tick: '입장권' };
    var about = { manga: '굵은 먹선과 망점, 말풍선이에요. ', arcade: '도트 글씨와 체력 막대가 있는 격투 게임 화면이에요. ', depart: '공항 출발 안내판처럼 숫자판이 넘어가요. ', najeon: '옻칠 바탕에 자개 조각과 금선을 둘렀어요. ', jersey: '우리 팀 유니폼 천에 박음질한 모양이에요. 팀 색을 그대로 따라가요. ', alley: '밤 벽돌 골목에 켜진 네온 간판이에요. 그래프도 빛나는 관이에요. ', snack: '흰 아크릴판에 빨간 시트 글씨를 붙인 메뉴판이에요. ', bill: '감열지에 까만 글씨와 바코드가 찍힌 영수증이에요. ', groovy: '크림색 종이에 주황, 갈색 둥근 줄무늬를 두른 옛날 포스터예요. ',
      crst: '판 전체가 우리 팀 색이고 큰 엠블럼 무늬가 깔려요. 팀을 옮기면 같이 바뀌어요. ', hanji: '한지에 먹으로 긋고 붉은 도장을 찍어요. ', pure: '하얀 판에 글자는 크게, 색은 파랑 하나예요. 깔끔 화이트 테마와 한 벌이에요. ', dlab: '짙은 보라에 분홍, 진한 칸으로 읽는 분석 방송이에요. ', metro: '경기 기록이 지하철 노선이 돼요. 골은 역 하나, 승리는 종착역이에요. ',
      isle: '짙은 보라 판에 형광 초록 번개가 지나가고, 번개 너머는 우리 팀 색이에요. 골은 초록 띠에 크게 나와요. ', nova: '한밤의 짙은 파랑 판에 가는 선으로 그린 별 하나가 떠 있어요. 숫자는 희고 크게 나와요. ', fcut: '거의 검은 판에 형광 초록 하나만 써요. 숫자는 크고 굵게, 나머지는 차분하게 나와요. 축구 게임 카드 테마와 한 벌이에요. ', term: '검은 판에 호박색 숫자가 큼직하게 서는 데이터 화면이에요. 데이터 터미널 테마와 한 벌이에요. ',
      duel: '짙은 빨강과 남색이 번개 금 하나를 사이에 두고 만나요. 사 두면 라이벌과 만나는 날에만 저절로 바뀌고 다음 날 돌아와요. ', frost: '겨울밤 남색 판에 가는 선으로 그린 눈꽃이 있어요. 사 두면 12월과 1월 경기 날에 저절로 바뀌고 다음 날 돌아와요. ',
      medal: '짙은 초록 판에 조명 줄기가 은은하게 비치고, 숫자는 금색이에요. 사 두면 컵 결승 날에만 저절로 바뀌고 다음 날 돌아와요. ', debut: '해가 뜨는 노란 판에 남색 글자예요. 사 두면 시즌 첫 리그 경기 날에만 저절로 바뀌고 다음 날 돌아와요. ',
      note: '크림색 종이에 짙은 갈색 표지, 붉은 펜 하나로 쓴 수첩이에요. 감독 수첩 테마와 한 벌이에요. ', pixel: '짙은 남색 판에 가는 금테를 두르고 숫자는 금색이에요. 픽셀 타운 테마와 한 벌이에요. ',
      knit: '우리 팀 색 실로 짠 머플러예요. 글자와 점수도 뜨개 무늬로 나와요. 팀을 옮기면 같이 바뀌어요. ',
      docu: '밤 경기장 위에 이번 시즌이 다큐 한 편처럼 흘러요. 경기마다 몇 화인지 나와요. 구단 다큐 테마와 한 벌이에요. ', tifo: '관중이 종이를 한 장씩 들어 글자를 만들어요. 종이 색은 우리 팀 색을 따라가요. ', tick: '경기 한 판이 종이 표 한 장이에요. 뜯는 자리에 점수가 찍히고, 이기면 도장이 찍혀요. ' };
    var labels = ['득점 카드', '선수 기록 판', '정보창', 'GOAL 띠', '비서 자막', '타 구장 득점'];
    var icons = ['🃏', '📋', '📊', '⚽', '🗨️', '🏟️'], old = labels;
    Object.keys(sets).forEach(function (id) {
      var name = sets[id], ovt = !!about[id];
      var chatty = ovt && !/^(crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(id);
      labels = ovt ? old.slice(0, 5).concat(chatty ? '팬 채팅' : '경기 종료 창') : old;   // the first nine concept themes dress the whole fan chat in the last slot, those of ovt-v3 and ovt-v4 only the full-time window
      shCat('ovset').items.push([id, name + ' 세트', YS_PRICES[id][0] * CUR.per, '📺']);
      SH4_TXT['ovset.' + id] = (about[id] || '') + labels.join(' · ') + '까지 6종이에요. ' + (chatty || !ovt ? '' : '승리 · 우승 · 페널티킥 선방 장면도 세트에 맞춰 같이 나와요. ') + '앞서 단품에 쓴 코인은 세트 가격에서 빼 드려요. 단품 6종을 모아도 세트가 돼요. 세트를 입으면 그 자리에 입던 단품은 벗고 모두 세트 모습이 돼요. 환불은 세트 전체에 적용돼요.';
      YS_PARTS.forEach(function (c, i) {
        var g = shCat(c);
        if (!g) {
          g = { cat: c, name: icons[i] + ' ' + old[i], note: '단품을 벗으면 입은 세트로 돌아가요.', items: [['base', '세트 따르기', 0, icons[i]]] };
          SHOP.push(g);
          OVP_CATS.push(c);
        }
        g.items.push([id, name + ' ' + labels[i], (c === 'ovgoal' && YS_PRICES[id][2] || YS_PRICES[id][1]) * CUR.per, icons[i]]);
        SH4_TXT[c + '.' + id] = name + ' ' + labels[i] + (ovt && i === 5 ? chatty ? '과 선수 기록 띠, 타 구장 득점' : '과 하프타임 창' : '') + '만 따로 입어요. 단품을 벗으면 세트로 돌아가요. 세트에 포함된 단품은 세트와 함께 환불돼요.';
      });
    });
  })();
  // momentfx-v1 (jacob 12-22 "ㅇㅇ 다만들어바"): win, title/promotion, MOM and save scenes, drawn inside FM (ReportPanel.InFmMoment.cs).
  // WHEN they play is decided in mod-moment.js. One of each kind is worn at a time, and nothing worn costs nothing.
  [['fxwin', '🏁 승리 장면', '이긴 경기가 끝나면 경기 결과 창에 한 번 나와요. 연장과 승부차기는 다 끝난 뒤, 2차전은 합계로 판단해요.', [
      ['scarf', '머플러', 2500, '🧣', '팬들이 우리 팀 색 머플러를 활짝 펼쳐 올려요.'], ['stamp', '결과지 도장', 2500, '📜', '경기 결과지에 승리 도장이 쾅 찍혀요.'],
      ['fire', '불꽃놀이', 3000, '🎆', '밤하늘 불꽃이 승리 글자로 모여요.'], ['bus', '승리 버스', 3000, '🚌', '점수를 붙인 우리 팀 버스가 달려와 멈춰요.'],
      ['flag', '큰 깃발', 2500, '🚩', '커다란 우리 팀 깃발이 펄럭여요.'], ['magnet', '작전판 자석', 2500, '🧲', '작전판 자석들이 달려와 승리 글자를 만들어요.'], ['drum', '응원 북', 2500, '🥁', '북소리에 맞춰 승리 글자가 쿵쿵 박혀요.'],
      ['phones', '휴대폰 불빛', 2500, '📱', '불 꺼진 관중석에서 휴대폰 불빛이 하나씩 켜져요.'], ['cannon', '꽃가루 대포', 2500, '🎉', '양쪽 대포가 한꺼번에 꽃가루를 쏘아 올려요.'], ['deliver', '승점 배달', 2500, '🛵', '배달 기사님이 승점 3점을 싣고 달려와요. 컵 경기에서는 상자에 우리 엠블럼이 붙어요.'], ['bell', '종 울리기', 2500, '🔔', '커다란 종이 흔들리며 승리를 알려요.']]],
    ['fxcup', '🏆 우승·승격 장면', '우승이나 승격이 확정되는 순간 FM 아래쪽 띠로 한 번 나와요. 하나로 우승과 승격에 모두 쓰고, 그날은 승리 장면 대신 나와요.', [
      ['lift', '트로피 들기', 6000, '🙌', '선수들 손이 트로피를 하늘로 밀어 올려요.'], ['grave', '이름 새기기', 7900, '🖋️', '명판에 우리 팀 이름이 한 글자씩 새겨져요.'],
      ['table', '순위표 돌파', 6000, '📈', '우리 팀이 순위표를 뚫고 맨 위로 올라가요.'], ['star', '별 하나 더', 7900, '⭐', '로고 위에 새 별 하나가 내려와 박혀요.'],
      ['cast', '황금 주조', 6000, '🪙', '녹인 금을 부어 우승 글자를 떠내요.'], ['parade', '퍼레이드', 7900, '🎉', '지붕 없는 버스가 꽃가루 거리를 지나가요.'], ['peak', '정상에 깃발', 6000, '⛰️', '산 정상에 우리 팀 깃발을 꽂아요.'],
      ['balcony', '시청 발코니', 6000, '🏛️', '선수들이 시청 발코니에서 광장을 가득 메운 팬들에게 트로피를 보여 줘요.'], ['mural', '거리 벽화', 7900, '🎨', '벽돌담에 롤러가 지나가면 우승 벽화가 남아요.'], ['ring', '우승 반지', 7900, '💍', '상자가 열리고 시즌이 새겨진 반지가 떠올라요.'], ['plane', '비행기 현수막', 6000, '🛩️', '작은 비행기가 하늘에 우승 현수막을 끌고 가요.']]],
    ['fxmom', '🌟 MOM 장면', '우리 선수가 MOM으로 뽑히면 한 번 나와요. 이긴 날에는 승리 장면 옆에 나란히 나오고, 우승 장면이 나온 경기에는 쉬어요. 사진이 없는 선수는 유니폼으로 보여요.', [
      ['card', '카드 뒤집기', 2500, '🃏', '카드가 빙글 돌아 오늘의 주인공을 보여 줘요.'], ['stage', '무대 주인공', 2500, '🎭', '막이 열리고 조명이 한 선수를 비춰요.'], ['mag', '잡지 표지', 2500, '📰', '카메라가 터지고 잡지 표지가 완성돼요.'],
      ['frame', '유니폼 액자', 2500, '🖼️', '그 선수의 유니폼이 액자에 담겨 벽에 걸려요.'], ['throne', '왕좌', 2500, '👑', '왕좌에 앉은 유니폼 위로 왕관이 내려와요.'], ['astro', '별자리', 2500, '✨', '별이 하나씩 이어져 공을 차는 선수가 돼요.'], ['jumbo', '대형 전광판', 2500, '📺', '경기장 큰 전광판에 오늘의 선수가 켜져요.']]],
    ['fxsave', '🧤 페널티킥 선방 장면', '우리 골키퍼가 페널티킥을 막으면 바로 나와요. 승부차기에서도 나와요.', [
      ['glove', '철벽 장갑', 500, '🧤', '커다란 장갑이 공을 덥석 잡아요.'], ['shut', '골문 셔터', 500, '🚪', '골문 셔터가 쾅 내려와요.'], ['octo', '문어 골키퍼', 500, '🐙', '문어 골키퍼가 다리를 뻗어 막아요.']]]
  ].forEach(function (g) {
    SHOP.push({ cat: g[0], name: g[1], note: g[2], items: [['base', '없음', 0, '⚽']].concat(g[3].map(function (r) { SH4_TXT[g[0] + '.' + r[0]] = r[4] + ' ' + g[2]; var it = [r[0], r[1], r[2] * CUR.per, r[3]]; it.shop2New = true; return it; })) });
  });
  // moment-pack-v1 (jacob 12-26 15:05 KST): one goal, win, MOM and save scene that go together, bought at once for 20 % less (the same rule as the other bundles).
  [['mbbrush', '🖌 붓글씨 묶음', 'brush', 'stamp', 'mag', 'glove'], ['mbfan', '🧣 관중석 묶음', 'chant', 'scarf', 'stage', 'glove'], ['mbnews', '📰 속보 묶음', 'news', 'stamp', 'mag', 'shut'],
    ['mbshow', '💬 예능 묶음', 'variety', 'drum', 'card', 'octo'], ['mbnight', '🎆 밤 경기 묶음', 'shutter', 'fire', 'stage', 'shut'], ['mbheart', '💓 두근두근 묶음', 'pulse', 'flag', 'card', 'glove']
  ].forEach(function (r) { SETS.push([r[0], r[1], { ovgoal: r[2], fxwin: r[3], fxmom: r[4], fxsave: r[5] }]); });
  // moment-more-v1 (jacob 12-24 "새경기순서들좋다 더 찾아보고"): sixteen moments, each bought by itself and all worn at once if wanted. mod-moment.js decides when.
  (function () {
    var once = '특별한 승리는 그날 승리 장면 대신 한 번 나와요.', live = '경기 중에 작게 나왔다가 바로 사라져요.', note = 'FM 안에서만 나와요. 여러 개를 함께 켤 수 있어요.';
    var items = [['turn', '역전승', 2500, '🔄', '지고 있던 경기를 뒤집으면 우리 줄이 상대 위로 올라가요.', once], ['derby', '더비 승리', 2500, '🏙️', '라이벌을 이기면 도시가 우리 팀 색으로 물들어요.', once],
      ['late', '극장골', 2500, '⏰', '88분 뒤에 동점골이나 앞서는 골이 터지면 시계가 멈춰요.', live], ['rank', '순위 변동', 2000, '↕️', '리그 경기 중에 우리 순위가 바뀌면 그 리그 색과 로고, 우리 엠블럼이 있는 중계 카드가 떠요.', live],
      ['stay', '잔류 확정', 6000, '🛟', '아래쪽에서 버티던 팀이 잔류를 확정하면 물 위로 떠올라요. 승리 장면 대신 화면 아래에 나와요.', ''], ['top', '1위 등극', 2500, '🥇', '이기고 리그 1위로 올라서면 계단 맨 위로 뛰어올라요. 승리 장면 대신 화면 아래에 나와요.', ''],
      ['pens', '승부차기 승리', 2500, '🥅', '승부차기로 이기면 골망이 출렁여요.', once], ['giant', '상위 팀 격파', 2500, '🧱', '우리보다 여섯 계단 이상 높은 팀을 이기면 큰 벽이 넘어가요.', once],
      ['round', '다음 라운드 진출', 2000, '🎟️', '컵 대회에서 올라가면 대진표에 우리 길이 이어져요.', once], ['hundred', '감독 통산 100승', 2500, '🌿', '리그 100승, 200승을 채우는 날 월계수가 감싸요.', once],
      ['streak', '연승', 2000, '🧱', '3연승, 5연승, 10연승처럼 이어지면 승리 블록이 쌓여요.', once], ['big', '대승', 2000, '💥', '네 골 이상 앞서 이기면 큰 점수판이 떨어져요.', once],
      ['clean', '무실점 승리', 1500, '🧤', '한 골도 안 내주고 이기면 골망으로 만든 0이 나와요.', once], ['sub', '교체 투입 골', 1500, '🔁', '교체로 들어간 선수가 골을 넣으면 교체판에 등번호가 켜져요.', live],
      ['kick', '킥오프', 1500, '🏁', '경기가 시작될 때 두 팀 로고가 부딪쳐요.', live], ['red', '퇴장', 1500, '🟥', '빨간 카드가 나오면 누가 나갔는지 보여 줘요.', live],
      ['hat', '해트트릭 공', 2500, '⚽', '우리 선수가 세 골 넘게 넣고 이기면 사인이 가득한 경기 공이 나와요.', once], ['fort', '홈 무패 요새', 2000, '🏰', '홈에서 5경기, 10경기, 15경기째 지지 않으면 성문이 닫혀요.', once],
      ['jinx', '징크스 탈출', 2000, '⛓️', '세 번 넘게 못 이기던 팀을 이기면 쇠사슬이 끊어져요.', once], ['train', '원정 승리 열차', 2000, '🚆', '원정에서 이기면 응원단을 태운 열차가 집으로 달려요.', once]];
    SHOP.push({ cat: 'fxone', name: '✨ 경기 순간', multi: true, note: note, items: items.map(function (r) { SH4_TXT['fxone.' + r[0]] = (r[4] + ' ' + r[5]).trim(); var it = [r[0], r[1], r[2] * CUR.per, r[3]]; it.shop2New = true; return it; }) });
  })();
  // myth35-v1 (v8 leftover, jacob 12-05 "ㅇ 다 고쳐줘": 신화 −35%, so a mid club reaches 신화 inside 20 seasons). The tier stays 신화: it[6] keeps the
  SHOP.forEach(function (g) { if (g.cat === 'gear' || g.cat === 'big') return; g.items.forEach(function (it) { if (it[6] || !(it[2] > 11250000) || ysItem(g.cat, it[0]) || shSecret(g.cat, it[0])) return; it[6] = it[2]; it[2] = Math.round(it[2] * 0.65 / 10000) * 10000; }); });
  // The new designs use the same equipment, chat-pack and match sound paths.
  // Keep the old daily deal pool stable for existing saves.
  [
    ['album', 'index', '포지션 색인', 800, '▤', '청록색 시즌 앨범이에요. 오른쪽 색인은 인쇄 장식이에요.'],
    ['ovfjc', 'margin', '여백 명판', 800, '◫', '골 선수 카드가 재생지에 찍은 명판으로 바뀌어요.'],
    ['ovchat', 'group', '단체 대화방', 800, '💬', '연한 하늘색 바탕에 말풍선으로 대화를 나눠요.'],
    ['ovchat', 'bus', '원정 버스', 800, '🚌', '경기 분을 따라 정류장처럼 이어지는 팬 채팅이에요.'],
    ['ovchat', 'forum', '팬 포럼 답글', 800, '📑', '게시판 가로줄과 실제 답글의 들여쓰기로 흐름을 이어요.'],
    ['ovchat', 'sidelight', '옆줄 조명', 800, '▏', '웹 팬 채팅 왼쪽에 따뜻한 빛을 둘러요.'],
    ['cap', 'rule', '원정 수첩', 300, '▥', '비서 자막이 줄 친 수첩으로 바뀌어요.'],
    ['flg', 'stitch', '바늘땀', 300, '○', '경기 흐름에 짧은 선과 빈 원으로 우리 골을 표시해요.'],
    ['paper', 'margin', '여백 조간', 800, '▧', '오늘 신문 제호 옆에 날짜를 세로로 적어요.'],
    ['emote', 'away', '원정석 한 줄', 300, ['⚐ 멀리서도 들린다', '⚐ 오늘도 같이 뛴다', '⚐ 끝까지 간다'], '원정석 응원 세 문구를 팬 채팅에 더해요.'],
    // goalfx-v1 (jacob 12-22 "goal 애니메이션 … 코인샵에서 팔게"): whole centre goal scenes, drawn inside FM (ReportPanel.InFmGoalFx.cs)
    // goal-air-v1 (jacob 12-25 00:36 picked six of ten): scenes that look like television and streams
    // shop-shelf-v1 (jacob 12-27 "제품들 더 많이만들어바")
    ['ovgoal', 'marquee', '극장 전구 간판', 2500, '🎬', 'FM 가운데 골 장면이 바뀌어요. 극장 간판에 전구가 차례로 켜지고 GOAL!이 걸려요.'],
    ['ovgoal', 'dancheong', '단청', 2500, '🏯', 'FM 가운데 골 장면이 바뀌어요. 처마 아래 단청 무늬가 펼쳐지고 글자가 자리를 잡아요.'],
    ['ovgoal', 'wave', '파도 그림', 2500, '🌊', 'FM 가운데 골 장면이 바뀌어요. 목판화 같은 파도가 밀려와 글자를 내려놓아요.'],
    ['ovgoal', 'stained', '스테인드글라스', 2500, '⛪', 'FM 가운데 골 장면이 바뀌어요. 색유리 조각이 하나씩 맞춰지고 빛이 들어와요.'],
    ['ovgoal', 'origami', '종이접기', 2500, '🦢', 'FM 가운데 골 장면이 바뀌어요. 색종이가 접히며 글자와 학이 돼요.'],
    ['ovgoal', 'scratch', '스크래치 복권', 2500, '🪙', 'FM 가운데 골 장면이 바뀌어요. 동전이 은박을 긁으면 GOAL!이 나와요.'],
    ['ovgoal', 'thunder', '번개', 2500, '⚡', 'FM 가운데 골 장면이 바뀌어요. 먹구름에서 번개가 내리꽂히고 글자가 번쩍여요.'],
    ['ovgoal', 'blossom', '벚꽃', 2500, '🌸', 'FM 가운데 골 장면이 바뀌어요. 벚나무 가지에 꽃이 피고 꽃잎이 흩날려요.'],
    ['ovgoal', 'cake', '축하 케이크', 2500, '🎂', 'FM 가운데 골 장면이 바뀌어요. 케이크가 올라오고 초에 불이 켜져요.'],
    ['ovgoal', 'wcup', '세계 대회 중계', 2500, '🏆', 'FM 가운데 골 장면이 바뀌어요. 검은 알약 뒤에서 여러 색 조각이 삐져나오고 점수 칸이 켜져요.'],
    ['ovgoal', 'kleague', '한국 리그 중계', 2500, '🎏', 'FM 가운데 골 장면이 바뀌어요. 우리 팀 색 줄무늬 깃발이 내려오고 점수가 금색 카드로 뒤집혀요.'],
    ['ovgoal', 'news', '뉴스 속보', 2500, '📰', 'FM 가운데 골 장면이 바뀌어요. 빨간 속보 딱지와 노란 자막 줄로 골 소식을 전해요.'],
    ['ovgoal', 'arena', 'e스포츠 중계', 2500, '🎮', 'FM 가운데 골 장면이 바뀌어요. 금테를 두른 우리 엠블럼이 처치 알림처럼 쾅 찍혀요.'],
    ['ovgoal', 'gift', '인터넷 방송 알림', 2500, '💚', 'FM 가운데 골 장면이 바뀌어요. 방송 후원 알림처럼 초록 테두리 판이 튀어나와요.'],
    ['ovgoal', 'variety', '예능 자막', 2500, '💬', 'FM 가운데 골 장면이 바뀌어요. 판 없이 커다란 예능 자막이 한 글자씩 튀어나와요.'],
    ['ovgoal', 'dragon', '드래곤', 2500, '🐉', 'FM 가운데 골 장면이 바뀌어요. 용이 판을 감고 올라와 GOAL! 옆에서 불을 뿜어요.'],
    ['ovgoal', 'space', '우주', 2500, '🪐', 'FM 가운데 골 장면이 바뀌어요. 공이 꼬리를 끌며 별 사이를 날아가요.'],
    ['ovgoal', 'trophy', '황금 트로피', 3000, '🏆', 'FM 가운데 골 장면이 바뀌어요. 빛줄기 속에서 금빛 트로피와 글자가 올라와요.'],
    ['ovgoal', 'glass', '유리 와장창', 1500, '🪟', 'FM 가운데 골 장면이 바뀌어요. 공이 유리를 깨고 들어오고 우리 팀 색 판이 드러나요.'],
    ['ovgoal', 'pulse', '심장박동', 1500, '💓', 'FM 가운데 골 장면이 바뀌어요. 심장박동 선이 치솟다가 GOAL!이 켜져요.'],
    ['ovgoal', 'grass', '잔디 페인트', 2000, '🌱', 'FM 가운데 골 장면이 바뀌어요. 잔디 위에 흰 페인트로 GOAL!을 뿌려 써요.'],
    ['ovgoal', 'block', '입체 글자', 2000, '🧊', 'FM 가운데 골 장면이 바뀌어요. 커다란 입체 글자가 하나씩 쿵쿵 떨어져요.'],
    ['ovgoal', 'brush', '붓글씨', 2000, '🖌️', 'FM 가운데 골 장면이 바뀌어요. 우리 팀 색 붓질 위에 GOAL!을 써 내려가요.'],
    // shop-shelf-v1 (jacob 12-27): small goods for the club rooms, the cards and the secretary, and four goal sounds. Their tile pictures are in mod-shelfart.js.
    ['frame', 'pola', '즉석 사진', 300, '📷', '비서 사진이 흰 테두리 즉석 사진으로 바뀌어요.'],
    ['frame', 'monitor', '방송 모니터', 600, '🖥️', '비서 사진이 생방송 모니터 안에 나와요.'],
    ['frame', 'branch', '벚꽃 가지', 900, '🌸', '비서 사진 둘레에 벚꽃 가지가 둘러져요.'],
    ['cback', 'dan', '단청', 800, '🏯', '선수 카드 뒷면이 단청 무늬로 바뀌어요.'],
    ['cback', 'knit', '머플러 뜨개', 800, '🧶', '선수 카드 뒷면이 뜨개 머플러 무늬로 바뀌어요.'],
    ['cback', 'star', '별자리 지도', 1200, '✨', '선수 카드 뒷면이 밤하늘 별자리 지도로 바뀌어요.'],
    ['cpack', 'milk', '우유갑', 500, '🥛', '새 카드 팩이 우유갑 포장으로 나와요. 들어 있는 카드는 같아요.'],
    ['cpack', 'chest', '보물 상자', 1800, '🧰', '새 카드 팩이 나무 보물 상자로 나와요. 들어 있는 카드는 같아요.'],
    ['album', 'cloth', '천 앨범', 600, '📗', '시즌 앨범이 초록 천 표지와 가름끈으로 바뀌어요.'],
    ['album', 'passport', '구단 여권', 1200, '🛂', '시즌 앨범이 금박을 찍은 남색 여권으로 바뀌어요.'],
    ['ccase', 'acryl', '아크릴 스탠드', 900, '🧊', '앨범 카드가 투명한 아크릴 받침에 서요.'],
    ['ccase', 'lamp', '전시 조명', 1800, '💡', '앨범 카드 위에 전시장 조명이 하나씩 켜져요.'],
    ['troom', 'books', '오래된 서재', 2000, '📚', '트로피룸이 책이 꽂힌 나무 서재로 바뀌어요.'],
    ['troom', 'bank', '은행 금고', 3200, '🏦', '트로피룸이 두꺼운 강철 금고로 바뀌어요.'],
    ['paper', 'ink', '파란 잉크', 800, '🖋️', '오늘 신문을 파란 잉크 한 가지로 찍어요. 기사는 그대로예요.'],
    ['paper', 'green', '초록 스포츠판', 800, '🟩', '오늘 신문이 주말 초록 스포츠판으로 바뀌어요. 기사는 그대로예요.'],
    ['nplate', 'china', '청화 도자기', 1600, '🏺', '감독 명패가 푸른 그림을 그린 흰 도자기로 바뀌어요.'],
    ['nplate', 'neon', '네온', 1600, '💗', '감독 명패가 분홍 네온 간판으로 바뀌어요.'],
    ['horn', 'ding', '전광판 딩동', 300, '🔔', '우리 팀이 골을 넣으면 전광판 알림음이 두 번 울려요.'],
    ['horn', 'train', '기차 경적', 600, '🚂', '우리 팀이 골을 넣으면 기차 경적이 길게 울려요.'],
    ['horn', 'heart', '두근두근 함성', 600, '💓', '우리 팀이 골을 넣으면 심장 소리 다음에 함성이 터져요.'],
    ['horn', 'samul', '사물놀이', 1200, '🥁', '우리 팀이 골을 넣으면 꽹과리와 북 장단이 들려요.'],
    // singles-v1 (jacob 12-27 "전부 만들기"): single pieces, drawn in mod-singles.js and inside FM from the same drawings
    ['cap', 'call', '전화 통화', 800, '📞', '비서 자막이 통화 화면으로 바뀌어요.'],
    ['cap', 'radio', '무전기', 800, '📻', '비서 자막이 무전기로 바뀌어요.'],
    ['cap', 'tape', '카세트테이프', 800, '📼', '비서 자막이 카세트테이프로 바뀌어요.'],
    ['cap', 'clip', '작전 클립보드', 800, '📋', '비서 자막이 클립보드에 끼운 작전 종이로 바뀌어요.'],
    ['cap', 'postcard', '원정 엽서', 800, '✉️', '비서 자막이 우표를 붙인 엽서로 바뀌어요.'],
    ['cap', 'typer', '타자기', 800, '⌨️', '비서 자막이 타자기에 끼운 종이로 바뀌어요.'],
    ['cap', 'armband', '주장 완장', 800, '🎗️', '비서 자막이 주장 완장으로 바뀌어요.'],
    ['cap', 'fishbread', '붕어빵 봉투', 800, '🐟', '비서 자막이 붕어빵이 담긴 종이봉투로 바뀌어요.'],
    ['cap', 'subboard', '교체 번호판', 1200, '🔁', '비서 자막이 대기심이 드는 교체 번호판으로 바뀌어요.'],
    ['cap', 'rain', '비 오는 창', 800, '🌧️', '비서 자막이 빗방울 맺힌 창으로 바뀌어요.'],
    ['cap', 'cat', '고양이', 1200, '🐈', '비서 자막 위에 고양이가 올라앉아요.'],
    ['cap', 'vinyl', '레코드판', 1200, '💿', '비서 자막이 레코드판으로 바뀌어요.'],
    ['ovpp', 'locker', '라커룸 옷걸이', 1200, '🧥', '선수 기록 판이 유니폼이 걸린 라커룸으로 바뀌어요.'],
    ['ovpp', 'lineup', '선발 명단지', 800, '📝', '선수 기록 판이 경기 전에 내는 선발 명단지로 바뀌어요.'],
    ['ovpp', 'gps', 'GPS 조끼 데이터', 1200, '🛰️', '선수 기록 판이 훈련 데이터 화면으로 바뀌어요.'],
    ['ovpp', 'board', '분필 칠판', 800, '🧑‍🏫', '선수 기록 판이 분필로 쓴 칠판으로 바뀌어요.'],
    ['ovpp', 'album', '스티커 앨범', 1200, '📒', '선수 기록 판이 스티커 앨범으로 바뀌어요.'],
    ['ovpp', 'jumbo', '경기장 전광판', 1200, '🏟️', '선수 기록 판이 경기장 전광판으로 바뀌어요.'],
    ['ovother', 'wireless', '라디오 속보', 800, '📻', '다른 경기장 소식이 라디오로 들어와요.'],
    ['ovother', 'sms', '문자 메시지', 800, '📱', '다른 경기장 소식이 문자 메시지로 와요.'],
    ['ovother', 'plane', '종이비행기', 800, '✈️', '다른 경기장 소식이 종이비행기를 타고 와요.'],
    ['ovother', 'flip', '점수 넘김판', 1200, '🔢', '다른 경기장 소식이 손으로 넘기는 점수판에 나와요.'],
    ['ovtop', 'dash', '자동차 계기판', 1200, '🚗', '정보판이 자동차 계기판으로 바뀌어요.'],
    ['ovtop', 'weather', '날씨 예보', 800, '⛅', '정보판이 날씨 예보 화면으로 바뀌어요.'],
    ['ovtop', 'boardgame', '보드게임 판', 1200, '🎲', '정보판이 보드게임 판으로 바뀌어요.'],
    ['ovtop', 'score', '악보', 800, '🎼', '정보판이 악보로 바뀌어요.'],
    ['ovfjc', 'stamp', '기념 우표', 1200, '📮', '골 선수 카드가 기념 우표로 바뀌어요.'],
    ['ovfjc', 'wanted', '현상 수배', 1200, '🤠', '골 선수 카드가 현상 수배 전단으로 바뀌어요.'],
    ['ovfjc', 'badge', '선수 출입증', 800, '🪪', '골 선수 카드가 목걸이 출입증으로 바뀌어요.'],
    ['ovfjc', 'film', '필름 한 컷', 800, '🎞️', '골 선수 카드가 필름 한 컷으로 바뀌어요.'],
    ['ovchat', 'phone', '휴대폰 화면', 800, '📱', '팬 채팅이 휴대폰 단체 대화방으로 바뀌어요.'],
    ['ovchat', 'karaoke', '노래방 화면', 1200, '🎤', '팬 채팅이 노래방 가사 화면으로 바뀌어요.'],
    ['ovchat', 'stands', '관중석', 1200, '🙌', '팬 채팅이 관중석 위 말풍선으로 바뀌어요.'],
    ['ovchat', 'washline', '유니폼 빨랫줄', 800, '👕', '팬 채팅 한 줄 한 줄이 빨랫줄에 걸려요.'],
    ['frame', 'mirror', '분장실 거울', 600, '🪞', '비서 사진 둘레에 분장실 거울 전구가 켜져요.'],
    ['frame', 'helmet', '우주 헬멧', 900, '🧑‍🚀', '비서가 우주 헬멧을 써요.'],
    ['frame', 'bunny', '토끼 귀', 600, '🐰', '비서 사진 위에 토끼 귀가 붙어요.'],
    ['frame', 'sun', '해바라기', 600, '🌻', '비서 사진 둘레가 해바라기 꽃잎으로 바뀌어요.'],
    ['horn', 'tap', '두 번의 박수', 300, '♪', '우리 팀이 골을 넣으면 짧은 박수 두 번이 들려요.']
  ].forEach(function (row) {
    var it = [row[1], row[2], row[3] * CUR.per, row[4]];
    it.shop2New = true;
    var list = shCat(row[0]).items;
    if (row[0] === 'ovgoal') { var at = 1; while (list[at] && list[at].shop2New) at++; list.splice(at, 0, it); }   // the whole scenes stand before the small effects
    else list.push(it);
    SH4_TXT[row[0] + '.' + row[1]] = row[5];
  });

  // their goods are listed by mod-shop10.js, the words stand with the others
  SH4_TXT['htb.note'] = '하프타임 창 머리가 감독이 적은 공책으로 바뀌어요.';
  SH4_TXT['nxc.board'] = '홈의 다음 경기 카드가 원정 탑승권으로 바뀌어요.';

  // shop-real-v1: the seven older goal items are whole scenes in FM as well
  var OLD_GOAL = { net:'공이 골망에 꽂히고 그물과 글자가 함께 출렁여요.',flood:'경기장 조명탑이 하나씩 켜지다가 GOAL!이 환하게 빛나요.',mosaic:'관중석 카드가 줄줄이 뒤집혀 GOAL!을 만들고 파도가 지나가요.', smoke:'불꽃 막대에서 우리 팀 색 연막이 피어오르고 글자가 걸어 나와요.',shutter:'LED 셔터가 내려오고 전구가 켜지며 GOAL!이 나와요.',chant:'우리 팀 색 응원 머플러를 펼치고 박수에 맞춰 글자가 뛰어요.',sea:'그 시즌 이름표가 달린 기념 골 장면이에요. 다음 시즌에도 쓸 수 있어요.' };
  Object.keys(OLD_GOAL).forEach(function (id) { SH4_TXT['ovgoal.' + id] = 'FM 가운데 골 장면이 바뀌어요. ' + OLD_GOAL[id]; });

  // The masthead follows the career day, including days without a fixture.
  var shPaperDay = null;
  function shPaperDate(d) {
    var date = String(d && (d.gameDate || d.date) || '').slice(0, 10);
    if (shPaperDay === date) return;
    shPaperDay = date;
    var md = /^\d{4}-(\d\d)-(\d\d)/.exec(date);
    document.body.style.setProperty('--ys-paper-day', JSON.stringify(md ? md[1] + '·' + md[2] : '조간'));
  }
  function sh9Css() { if (document.getElementById('sh9Css')) return; var l = document.createElement('link'); l.id = 'sh9Css'; l.rel = 'stylesheet'; l.href = '/v6-shop9.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }
  function sh9Sample(c, id) {
    if (c === 'xgs') return '<span class="sh9 ysk-xgs-' + id + '"><span class="mxg"><span class="mfl-plot xg"><svg viewBox="0 0 100 36" preserveAspectRatio="none"><path class="ln them" d="M0 33H34V27H70V23H100"/><path class="ln us" d="M0 33H18V26H44V15H76V7H100"/></svg></span></span></span>';
    if (c === 'mxp') { var P = [[50, 18, 7.3], [22, 50, 6.6], [50, 46, 7.1, 1], [78, 50, 6.8], [35, 80, 7.0], [65, 80, 5.8]]; return '<span class="sh9 ysk-mxp-' + id + '"><span class="mx-pitch xi6 sh9-pt"><svg class="mx-lines" viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="2" y="3" width="96" height="94"/><line x1="2" y1="50" x2="98" y2="50"/><rect x="30" y="3" width="40" height="16"/><rect x="30" y="81" width="40" height="16"/></svg>'
      + P.map(function (p) { return '<span class="mx-p' + (p[3] ? ' star' : '') + '" style="left:' + p[0] + '%;top:' + p[1] + '%"><span class="mx-f"></span><i class="mx-r t-' + (p[3] ? 'star' : p[2] >= 7 ? 'g' : p[2] >= 6 ? 'o' : 'r') + '">' + p[2].toFixed(1) + '</i></span>'; }).join('') + '</span></span>'; }
    if (c === 'ntag') return '<span class="sh9 sh9-tg ysk-ntag-' + id + '"><span class="sbh sbbc"><span class="sbh-sl"><b>Laird</b> 71\' <em>시즌 25호</em></span></span></span>';
    var W9 = function (h, x) { return '<span class="sh9 sh9-r2 ysk-' + c + '-' + id + (x || '') + '">' + h + '</span>'; };   // shop9-r2-v1 previews (Bradford sample)
    if (c === 'mcst') return W9('<span class="mtc-bars">' + [['57%', '점유율', '43%', 57]].map(function (r) { return '<span class="mtc-bar sp"><b class="h">' + r[0] + '</b><em>' + r[1] + '</em><b class="a">' + r[2] + '</b><span class="spb"><i class="h" style="width:' + r[3] + '%"></i><i class="a" style="width:' + (100 - r[3]) + '%"></i></span></span>'; }).join('') + '</span>');
    if (c === 'mctl') return W9('<span class="mtc-tl"><span class="mtc-ev us"><b>71\'</b><i><y-i class="yic yic-goal">⚽</y-i></i><span><b>쿡</b> <small>👟 스미스</small> <em>2-1</em></span></span><span class="mtc-ev"><b>58\'</b><i><y-i class="yic yic-yellow">🟨</y-i></i><span>상대 경고</span></span></span>');
    if (c === 'mclt') return W9('<span class="ltable"><table><tbody><tr><td>5</td><td>상대 팀</td><td>34</td></tr><tr class="mine"><td>6</td><td>' + esc(Y.state && Y.state.data && Y.state.data.club || '우리 팀') + '</td><td>33</td></tr><tr><td>7</td><td>노츠 카운티</td><td>32</td></tr></tbody></table></span>');
    if (c === 'mxf') return sh9Sample('mxp', 'x').replace('ysk-mxp-x', 'ysk-mxf-' + id).replace(/<span class="mx-f">/g, '<span class="mx-f"><span class="initials face" style="display:block;width:100%;height:100%;background:linear-gradient(#94a3b8,#334155)"></span>');
    if (c === 'mcsay') return W9('<span class="sbh sbbc sbbar"><span class="sbh-co"><span>비서</span> 쿡이 오늘 정말 좋아요. 평점 8.1</span></span>');
    if (c === 'mcsea') return W9('<span class="msr2"><span class="msr2-l"><h5>득점</h5>' + [['1', '쿡', 14], ['2', '스미스', 9], ['3', '페이지', 6]].map(function (r) { return '<span class="msr2-r lb"><i>' + r[0] + '</i><span>' + r[1] + '</span><b>' + r[2] + '<u>골</u></b></span>'; }).join('') + '</span></span>');
    if (c === 'flg') return W9('<span class="mfl"><span class="mfl-plot"><svg viewBox="0 0 100 30" preserveAspectRatio="none"><path class="ln us" d="M0 15C20 8 35 18 50 10S80 6 100 12"/></svg><b class="mk goal us" style="left:30%" data-t="34">⚽</b><b class="mk goal us" style="left:72%" data-t="71">⚽</b></span></span>');
    if (c === 'mcft') return W9('<span class="ftc-w"><span class="mxg-h"><b>🏁 경기 종료</b><small>리그 투</small></span><span class="ftc w"><span class="r1"><b>2-1 승</b><span>승점 +3 · <b class="up">6위 ▲2</b></span></span></span></span>');
    if (c === 'mcsub') return W9('<span class="mtc-subl"><span class="msl warn"><b>쿡</b><span class="why">컨디션 61%</span><span class="tg">고려</span></span></span>');
    return '';
  }
  function sh4Css() { if (document.getElementById('sh4Css')) return; var l = document.createElement('link'); l.id = 'sh4Css'; l.rel = 'stylesheet'; l.href = '/v6-shop4.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l); }   // LiveServer serves only /app.css + /v6-*.css
  var LTB_IMG = {}, DTH_IMG = {};   // shop-img-v1: pictures live in mod-shopimg.js (loaded with the first dth/ltb preview)
  function shImg(c, id) { var I = window.YG && YG.shopImg; if (!I) { if (!shImg.asked && Y.loadMod) { shImg.asked = 1; Y.loadMod('shopimg', function () { try { if (SH_OPEN) shDraw(); } catch (e) { } }); } return ''; } var T = I[c] || {}; return T[id] || T.base || ''; }
  var DTH_TXT = { 'dth.derby': '순위 막대가 니트 응원 머플러가 되고, 우리 순위에 배지가 꽂혀 통통 튀어요. 트로피엔 머플러가 감기고 꽃가루가 내려요. TOP3는 경기 티켓이 돼요.', 'dth.stadium': '순위 막대가 투광 조명탑 줄이 돼요. 우리 순위 조명에서 빛줄기가 쏟아지고, 강등권 조명은 깜빡여요. 트로피에 금빛이 스치고, 최근 폼은 전광판 숫자, TOP3는 전광판 소개 패널이 돼요.', 'dth.galaxy': '순위 막대가 굽이치는 별자리 길이 돼요. 1위는 금빛 별, 우리 팀은 고리가 도는 행성이에요. 트로피는 별빛 컵이 되고 위성 별이 그 둘레를 돌아요. 화면 전체에 별이 흘러요.' };
  var TIER_TXT = { c: '깔끔한 단색 디자인이에요.', r: '질감과 그라데이션이 들어간 디자인이에요.', e: '한 가지 움직임이 들어가요.', l: '여러 겹으로 움직이고 빛이 나요.', m: '화면 하나가 통째로 쇼가 돼요.', x: '이 종류에서 하나뿐인 비밀 등급이에요.', b: '처음부터 쓰는 기본 디자인이에요.' };
  function shExt(k, a, b) { try { var X = Y.shop && Y.shop.__ext; return X && typeof X[k] === 'function' ? X[k](a, b) || '' : ''; } catch (e) { return ''; } }   // v522x: mod-shopx.js pieces
  function shTags(c, id, it, tr) {
    var t = [shCat(c).name.replace(/^(\S+)\s.*$/, '$1') + ' ' + shCat(c).name.replace(/^\S+\s/, '')];
    if (/[elmx]/.test(tr[1])) t.push('✨ 애니메이션'); if (/^(goal|sb|sbst|alert|horn|entry)$/.test(c)) t.push('⚽ 경기 장면에 반응'); if (c === 'chat' || c === 'nick' || c === 'mascot' || c === 'emote' || c === 'flag') t.push('💬 팬 채팅에 보여요');
    if (it[4]) t.push('🎟 한정'); if (SETS.some(function (st) { return st[2][c] === id; })) t.push('🎁 세트 포함'); return t;
  }
  function sdChat() {   // the chat skin on a small real chat card (the skin rules aim at .mtc-live.full .card.fc)
    var r = function (t, n, x) { return '<div class="fc-m"><b class="fc-n t-' + t + '">' + n + '</b> <span class="fc-t">' + x + '</span></div>'; };
    return '<div class="mtc-live full ysk-stg sd-live"><div class="card fc"><div class="fc-hd"><span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b></div><div class="fc-body"><div class="fc-list"><div class="fc-rows">' + r('club', '💚 찐팬37', '가즈아!!') + r('fan', '전술오타쿠', '압박 미쳤다') + r('vip', '💜 하이라인', '이대로 끝내자') + '</div></div></div></div></div>';
  }
  function ysQuote(c, id, price) {
    return ysItem(c, id) ? ' data-ys-quote="' + price + '"' : '';
  }
  function ysUpgrade(c, id, price, wallet) {
    if (c === 'ovset' || !ysItem(c, id) || shOwn(c, id)) return '';
    var due = shPrice('ovset', id);
    if (due >= price) return '';
    // Explicit choice: completing the bundle can cost less than this single item.
    return '<div class="sd-set2"><h6>' + esc(shItem('ovset', id)[1]) + '가 더 저렴해요</h6>'
      + '<p class="sd-ds">단품 구매액을 뺀 가격이에요. 세트로 구매하면 환불도 6종을 함께 처리해요.</p>'
      + '<button type="button" class="ghost" data-shbuy="ovset.' + id + '" data-ys-quote="' + due + '"'
      + (due > wallet ? ' disabled' : '') + '>' + (due ? won(due) + ' 세트 사기' : '추가 결제 없이 세트 받기') + '</button></div>';
  }
  function shSideHtml() {
    var s = shop(), w = shWallet(), sel = SH_PRE && !SH_PRE.__set && Object.keys(SH_PRE).length === 1 ? [Object.keys(SH_PRE)[0], SH_PRE[Object.keys(SH_PRE)[0]]] : SH_SEL;
    var road = (function () { var c = FC && FC.ch; if (!c) return ''; var n = c.ms || 0, nx = CH_MS[n], pv = n ? CH_MS[n - 1][0] : 0, pc = nx ? Math.max(3, Math.min(100, Math.round((c.subs - pv) / (nx[0] - pv) * 100))) : 100;
      return '<div class="sd-road"><h6>🔔 구독자 로드맵 <small>지금 ' + chFmt(c.subs) + '명 · 경기 수입 ×' + (Math.round((1 + 0.14 * n) * 100) / 100) + '</small></h6><u><i style="width:' + pc + '%"></i></u><div>'
        + CH_MS.slice(Math.max(0, n - 1), Math.max(0, n - 1) + 4).map(function (m, k) { var i = Math.max(0, n - 1) + k, done = i < n; return '<span class="' + (done ? 'ok' : '') + '">' + (done ? '✓ ' : '🔒 ') + chFmt(m[0]) + '명<small>+' + won(m[1] * 100) + ' · 수입 +14%</small></span>'; }).join('') + '</div></div>'; })();
    if (SH_PRE && SH_PRE.__set) sel = null;
    if (!sel || !shItem(sel[0], sel[1])) {
      var setH = SH_PRE && SH_PRE.__set ? (function () { var st = SETS.filter(function (x) { return x[0] === SH_PRE.__set; })[0], p = shSetPrice(st); return '<div class="sd-pv"><h6>▶ 세트 입어보기</h6><div class="sd-big sd-set">' + Object.keys(st[2]).map(function (c) { var it = shItem(c, st[2][c]); return it ? '<span>' + shSample(c, st[2][c], it) + '<small>' + esc(it[1]) + '</small></span>' : ''; }).join('') + '</div><div class="sd-act"><button type="button" class="ghost" data-shpeek="1">🖥 경기 화면에서 보기</button></div></div><div class="sd-nm"><b>' + st[1] + '</b><i class="sd-t t-l">세트</i></div><p class="sd-ds">' + Object.keys(st[2]).length + '개를 한 번에, 따로 사는 것보다 20% 싸요.</p><div class="sd-buy"><button type="button" class="ghost" data-shundo="1">되돌리기</button><button type="button" class="primary" data-shbuy="set.' + st[0] + '"' + (p && p <= w ? '' : ' disabled') + '>' + (!p ? '모두 가짐' : p <= w ? won(p) + ' 사기' : won(p) + ' 사기 (' + won(p - w).replace(/^.*?<\/i>/, '') + ' 부족)') + '</button></div>'; })() : '';
      return setH || ('<div class="sd-home sd-hint"><h6>👆 아이템을 눌러 보세요</h6><p>여기서 크게 보고, 입어 보고, 살 수 있어요. 잔액은 위쪽 <b><i class="ycn"></i>' + wonN(w) + '</b></p></div>' + shIncome() + (function () { var eqs = []; try { SHOP.forEach(function (g) { if (g.multi) return; var id = (s.eq || {})[g.cat]; if (!id || id === 'base') return; var it = shItem(g.cat, id); if (it) eqs.push('<span class="sd-eqc">' + esc(g.name.split(' ')[0]) + ' ' + esc(it[1]) + '</span>'); }); } catch (e) { eqs = []; } return '<div class="sd-eq"><h6>👕 지금 입은 것 <small>' + eqs.length + '</small></h6>' + shExt('meter') + (eqs.length ? '<div class="sd-eqs">' + eqs.join('') + '</div>' : '<p>아직 모두 기본 차림이에요. 마음에 드는 걸 눌러 입어 보세요.</p>') + '</div>'; })()) + road;
    }
    var c = sel[0], id = sel[1], g = shCat(c), it = shItem(c, id), own = shOwn(c, id), lockS = shSecret(c, id) && !shSecOpen(c), tr = !it[2] ? ['기본', 'b'] : shSecret(c, id) ? ['✦ 비밀', 'x'] : tierFor(it[6] || it[2]), pr = shPrice(c, id), wish = s.wish && s.wish[c + '.' + id], eq = g.multi ? own : (s.eq[c] || 'base') === id;
    if (lockS) return '<div class="sd-home"><h6>✦ 비밀 아이템</h6><p>이 종류에서 가장 비싼 아이템을 가지면 정체가 드러나요.</p></div>' + road;
    var st = SETS.filter(function (x) { return x[2][c] === id; })[0], dm = SH_DEMO[c] ? '<button type="button" class="ghost" data-shdemo="' + c + '.' + id + '">' + SH_DEMO[c] + '</button>' : '';
    var lock = it[4] && !own && !shReqOk(it[4]);
    var buy = own ? (g.multi ? '<button type="button" class="primary" disabled>✓ 가지고 있어요</button>' : eq ? '<button type="button" class="primary" disabled>✓ 입는 중</button>' + (id !== 'base' ? '<button type="button" class="ghost sd-off" data-shit="' + c + '.base">벗기</button>' : '') : '<button type="button" class="primary" data-shit="' + c + '.' + id + '">입기</button>')
      : lock ? '<button type="button" class="primary" disabled>🔒 ' + shReqTxt(it[4]) + ' 살 수 있어요</button>' : '<button type="button" class="primary" data-shbuy="' + c + '.' + id + '"' + ysQuote(c, id, pr) + (pr <= w ? '' : ' disabled') + '>' + (ysItem(c, id) && pr === 0 ? '추가 결제 없이 세트 받기' : won(pr) + ' 사기') + (pr > w ? ' <small>(' + wonN(pr - w) + ' 부족)</small>' : '') + '</button>';
    return '<div class="sd-pv"><h6>▶ 입어보기 · ' + esc(g.name.replace(/^\S+\s/, '')) + '</h6><div class="sd-big t-' + tr[1] + '">' + (c === 'chat' ? sdChat() : '<div class="sh-it sd-fake t-' + tr[1] + '">' + shSample(c, id, it) + '</div>') + '</div><div class="sd-act">' + dm + (ysItem(c, id) ? '' : '<button type="button" class="ghost" data-shpeek="1"' + (SH_PRE && SH_PRE[c] === id ? '' : ' data-shtry="' + c + '.' + id + '"') + '>' + (c === 'dth' || c === 'ltb' ? '🖥 대시보드에서 보기' : '🖥 경기 화면에서 보기') + '</button>') + '</div></div>'
      + '<div class="sd-nm"><b>' + esc(it[1]) + '</b><i class="sd-t t-' + tr[1] + '">' + tr[0] + '</i></div>'
      + '<p class="sd-ds">' + (c === 'voice' && VOICE_SAMPLE[id] ? '🗨️ ' + esc(VOICE_SAMPLE[id]) : (c === 'ovfjc' && fjcOff() ? FJC_OFF + ' · ' : '') + (DTH_TXT[c + '.' + id] || SH4_TXT[c + '.' + id] || (g.note ? esc(g.note) + ' · ' : '') + TIER_TXT[tr[1]])) + '</p>'
      + '<div class="sd-tags">' + shTags(c, id, it, tr).map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</div>' + shExt('detail', c, id)   // shoplv: 무게 · 내 PC · 레벨
      + '<div class="sd-buy">' + (own ? '' : '<button type="button" class="ghost' + (wish ? ' on' : '') + '" data-shwish="' + c + '.' + id + '">' + (wish ? '💗 찜함' : '🤍 찜하기') + '</button>') + buy + '</div>'
      + ysUpgrade(c, id, pr, w)
      + (own && ysRefund(s, c, id) ? shExt('refund', c, id) : '')   // v522x ↩ 50% 환불
      + shExt('lvp', c, id)   // shoplv: 🎚 스킨 레벨
      + (!own && pr > w ? '<p class="sd-wt">' + shWait(pr) + '</p>' : '')
      + (st ? (function () { var sp = shSetPrice(st), full = Object.keys(st[2]).reduce(function (a, cc) { var x = shItem(cc, st[2][cc]); return a + (x && !shOwn(cc, st[2][cc]) ? x[2] : 0); }, 0); return '<div class="sd-set2"><h6>🎁 ' + st[1] + (sp ? ' <s>' + wonN(full) + '</s> ' + won(sp) + ' (-20%)' : ' · 모두 가짐') + '</h6><div>' + Object.keys(st[2]).slice(0, 8).map(function (cc) { var x = shItem(cc, st[2][cc]); return x ? '<span' + (shOwn(cc, st[2][cc]) ? ' class="ok"' : '') + '>' + esc(x[1]) + '</span>' : ''; }).join('') + '</div><button type="button" class="ghost" data-shset="' + st[0] + '">세트로 입어 보기</button></div>'; })() : '')
      + road;
  }
  // shop-mark-v1: 👕 지금 입은 것 — one slot per kind that can be worn, in group order; a worn slot is amber with ✓, a base slot grey.
  // Clicking a slot opens that kind.
  function shWornHtml() {
    var s = shop(); if (!s) return ''; var L = [];
    SH_GRP.forEach(function (x) { (x[2] || []).forEach(function (c) { var g = shCat(c); if (!g || g.multi || shHid(c) || c === 'title') return; var id = (s.eq || {})[c] || 'base', it = shOwn(c, id) ? shItem(c, id) : null, on = it && id !== 'base';
      L.push('<button type="button" class="sh-slot' + (on ? ' on' : '') + (SH_UI.cat === c ? ' sel' : '') + '" data-shcat="' + c + '" title="' + esc(g.name) + '"><small>' + esc(g.name.replace(/^\S+\s/, '')) + '</small><b>' + (on ? esc(it[1]) : (it && it[1]) || '기본') + '</b></button>'); }); });
    var n = L.filter(function (h) { return h.indexOf('sh-slot on') >= 0; }).length;
    return '<div class="sh-worn"><div class="sh-wh"><b>👕 지금 입은 것</b><small>' + n + ' / ' + L.length + '칸 · 칸을 누르면 그 종류만 보여요</small></div><div class="sh-slots">' + L.join('') + '</div></div>';
  }
  // ══ 코인샵 3차 화면 (shop-top-v1): money row · goal bar · worn chips · six tabs are drawn by mod-shop3.js (shExt money/goal3/worn3/tabs3), loaded when the shop opens
  var SH_NEW = { album: 1, ccase: 1, paper: 1, troom: 1 };
  // shop-new-v1: one style block for the four new kinds (screens + shop samples), added only when one is worn or the shop opens
  function shNewCss() { if (IS_OV || document.getElementById('ysk-new1')) return; var st = document.createElement('style'); st.id = 'ysk-new1'; st.textContent = [
    '.sh-ppr .mp-tz{display:flex;align-items:center;gap:8px;width:118px;height:52px;padding:6px 8px;border-radius:7px;background:var(--uin38, #f3eee2);color:var(--uin9, #1f1a14);font-size:10.5px}.sh-ppr .mp-th{display:block;width:34px;height:38px;background:var(--uin39, #fffaf0);border:1px solid var(--uin32, #c9bfa8);padding:3px;transform:rotate(-2deg)}.sh-ppr .mp-th i{display:block;font-style:normal}.sh-ppr .mh{height:5px;background:var(--uin9, #1f1a14)}.sh-ppr .mp-tz b{font-size:10.5px;font-weight:800;white-space:nowrap}.sh-ppr .ln{height:2px;background:var(--uin34, #d7cfbd);margin-top:4px}',
    '.sh-trm .cabinet{position:relative;display:grid;place-items:center;width:96px;height:56px;margin:0;padding:0 0 8px;border:3px solid var(--uin9, #2a1a0e);border-radius:8px;background:linear-gradient(180deg,var(--uin13, #4a2d17),var(--uin9, #24150a))!important;box-shadow:none!important;overflow:hidden}.sh-trm i{font-style:normal;font-size:22px}.sh-trm .cab-board{position:absolute;left:0;right:0;bottom:6px;height:5px;margin:0;display:block;background:linear-gradient(180deg,var(--uic2_10_1, #8a5a2b),var(--uin11, #3b230d));text-decoration:none}',
    'body.ysk-album-cream #view-cards .cd-stk,.sh-alb.ysk-album-cream{background:#efe6cf;border-radius:12px;box-shadow:inset 0 0 0 1px #cbbd98,inset 0 0 40px rgba(120,90,40,.18)}',
    'body.ysk-album-leather #view-cards .cd-stk,.sh-alb.ysk-album-leather{background:radial-gradient(ellipse at 30% 0%,rgba(255,220,170,.12),transparent 60%),linear-gradient(180deg,#5a3520,#3b2214);border-radius:12px;box-shadow:inset 0 0 0 2px #2a170c,inset 0 0 0 5px rgba(214,170,110,.35)}',
    'body.ysk-album-carbon #view-cards .cd-stk,.sh-alb.ysk-album-carbon{background:repeating-linear-gradient(45deg,#16181c 0 4px,#1e2126 4px 8px);border-radius:12px;box-shadow:inset 0 0 0 1px #3a3f47,inset 0 1px 0 rgba(255,255,255,.08)}',
    'body.ysk-album-gold #view-cards .cd-stk,.sh-alb.ysk-album-gold{background:linear-gradient(180deg,#1a1408,#0f0b04);border-radius:12px;box-shadow:inset 0 0 0 1px #8a6a1f,inset 0 0 0 4px #0f0b04,inset 0 0 0 5px #d4af37}',
    'body.ysw-album #view-cards .cd-stk{padding:16px 14px}body.ysk-album-cream #view-cards .cd-stk .cd-slot > i{color:#6b5a3a}',
    '.sh-alb{display:grid;grid-template-columns:repeat(4,22px);gap:6px;padding:10px 12px;border-radius:8px;background:var(--uin9,#161b24)}.sh-alb .ap{display:block;height:30px;border-radius:3px;background:linear-gradient(160deg,var(--uin28, #94a3b8),var(--uin18, #475569));box-shadow:0 0 0 2px var(--uin39, #f8fafc)}',
    'body.ysk-ccase-toploader #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-toploader .cc{background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),0 6px 14px rgba(0,0,0,.35)}',
    'body.ysk-ccase-slab #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-slab .cc{background:linear-gradient(180deg,rgba(226,232,240,.22) 0 22px,rgba(226,232,240,.07) 22px);box-shadow:inset 0 0 0 2px rgba(226,232,240,.45),0 8px 16px rgba(0,0,0,.45)}',
    'body.ysk-ccase-wood #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-wood .cc{background:linear-gradient(180deg,#8a5a30,#5b3a1c);box-shadow:inset 0 0 0 2px #3a2412,inset 0 0 0 7px #7a4f2a,0 8px 16px rgba(0,0,0,.5)}',
    'body.ysk-ccase-onyx #view-cards .cd-album .cd-slot,.sh-ccs.ysk-ccase-onyx .cc{background:#07080a;box-shadow:inset 0 0 0 1px #c9a227,0 8px 18px rgba(0,0,0,.6)}',
    'body.ysw-ccase #view-cards .cd-album .cd-slot{padding:4px 7px 9px;border-radius:10px}body.ysw-ccase #view-cards .cd-stk .cd-slot > .ycard:not(.empty){transform:none}body.ysk-ccase-wood #view-cards .cd-album .cd-slot > i,body.ysk-ccase-onyx #view-cards .cd-album .cd-slot > i{color:#f1e7d0}',
    '.sh-ccs{display:grid;place-items:center;width:64px;height:60px}.sh-ccs .cc{display:grid;place-items:center;width:42px;height:56px;border-radius:6px;font-style:normal}.sh-ccs .cd{display:grid;place-items:end center;width:30px;height:42px;padding-bottom:3px;border-radius:4px;background:linear-gradient(160deg,var(--uic3_17_2, #facc15),var(--uic2_11_1, #b45309));font-size:9px;color:var(--uin9, #1c1917)}',
    'body.ysk-paper-tab .mp-tz,.ysk-paper-tab .mp-tz{background:#fbfbf8;color:#111}body.ysk-paper-tab .mp-tz .mp-th .mh,.ysk-paper-tab .mp-tz .mp-th .mh{background:#d71920;color:#fff;border:0;padding:2px 0}',
    'body.ysk-paper-pink .mp-tz,.ysk-paper-pink .mp-tz{background:#f6dcc8;color:#2b1a12}body.ysk-paper-pink .mp-tz .mp-th,.ysk-paper-pink .mp-tz .mp-th{background:#fbe6d6;border-color:#d9b7a0}',
    'body.ysk-paper-eve .mp-tz,.ysk-paper-eve .mp-tz{background:#e9e9e6;color:#0b0b0b;filter:grayscale(1)}body.ysk-paper-eve .mp-tz .mp-th .mh,.ysk-paper-eve .mp-tz .mp-th .mh{font-style:italic;letter-spacing:.14em}',
    'body.ysk-paper-sport .mp-tz,.ysk-paper-sport .mp-tz{background:#ffd60a;color:#0b0b0b}body.ysk-paper-sport .mp-tz .mp-th .mh,.ysk-paper-sport .mp-tz .mp-th .mh{background:#0b0b0b;color:#ffd60a;border:0;padding:2px 0}body.ysk-paper-sport .mp-tz b{font-weight:900}',
    'body.ysk-troom-marble .cabinet,.ysk-troom-marble .cabinet{border-color:#d9d4cc;background:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(255,255,255,.35),transparent 70%),linear-gradient(115deg,rgba(255,255,255,.0) 40%,rgba(160,150,140,.18) 42%,rgba(255,255,255,0) 46%),linear-gradient(180deg,#e9e5df,#bdb6ac)!important}body.ysk-troom-marble .cab-board,.ysk-troom-marble .cab-board{background:linear-gradient(180deg,#f4f1ec,#a39b90)!important}body.ysk-troom-marble .cab-slot.vacant .cab-tro img{filter:brightness(.5)!important;opacity:.55}body.ysk-troom-marble .cab-sign{background:#2b2b2b!important;color:#f4f1ec}',
    'body.ysk-troom-glass .cabinet,.ysk-troom-glass .cabinet{border-color:#64748b;background:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(186,230,253,.25),transparent 70%),linear-gradient(180deg,#1e293b,#0f172a)!important}body.ysk-troom-glass .cab-board,.ysk-troom-glass .cab-board{background:linear-gradient(180deg,rgba(186,230,253,.55),rgba(148,163,184,.25))!important;box-shadow:0 6px 14px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.6)}body.ysk-troom-glass .cab-sign{background:#e2e8f0!important;color:#0f172a}',
    'body.ysk-troom-navy .cabinet,.ysk-troom-navy .cabinet{border-color:#1e1b4b;background:radial-gradient(ellipse 60% 40% at 50% 0%,rgba(250,204,21,.16),transparent 70%),repeating-linear-gradient(90deg,rgba(255,255,255,.025) 0 2px,transparent 2px 6px),linear-gradient(180deg,#1e2a5a,#0d1430)!important}body.ysk-troom-navy .cab-board,.ysk-troom-navy .cab-board{background:linear-gradient(180deg,#d4af37,#7a5c12)!important}',
    'body.ysk-troom-night .cabinet,.ysk-troom-night .cabinet{border-color:#000;background:linear-gradient(180deg,#07080b,#020203)!important}body.ysk-troom-night .cab-lights i::after{width:150px;height:200px;background:radial-gradient(ellipse 40% 70% at 50% 0%,rgba(255,250,235,.38),rgba(255,250,235,.06) 60%,transparent 75%)!important}body.ysk-troom-night .cab-board,.ysk-troom-night .cab-board{background:linear-gradient(180deg,#2a2a2e,#0b0b0d)!important}'
  ].join(''); (document.head || document.documentElement).appendChild(st); }
  function shMarkCss() {
    if (document.getElementById('sh-mark-css')) return; var st = document.createElement('style'); st.id = 'sh-mark-css';
    st.textContent = '.sh-worn{padding:8px 14px 10px;border-bottom:1px solid var(--uin13,#2a3346)}.sh-wh{display:flex;align-items:baseline;gap:8px;margin-bottom:6px}.sh-wh b{font-size:13px;font-weight:900}.sh-wh small{font-size:11.5px;color:var(--muted,var(--uin27, #8b94a7))}'
      + '.sh-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}'
      + '.sh-slot{position:relative;text-align:left;min-width:0;padding:5px 22px 6px 8px;border-radius:8px;border:1px solid var(--uin13,#2a3346);background:var(--uin9,#161c27);color:inherit;font:inherit;cursor:pointer}'
      + '.sh-slot small{display:block;font-size:10.5px;font-weight:700;color:var(--muted,var(--uin25, #7f899c));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sh-slot b{display:block;font-size:12px;font-weight:800;color:var(--muted,var(--uin27, #8b94a7));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.sh-slot.on{border-color:var(--uic3_12_1, #a67c12);background:linear-gradient(180deg,rgba(var(--uic3_16_1r, 244, 178, 35), .16),rgba(var(--uic3_16_1r, 244, 178, 35), .03))}.sh-slot.on b{color:var(--uic3_18_1, #ffd166)}.sh-slot.on::after{content:"✓";position:absolute;right:6px;top:6px;width:14px;height:14px;border-radius:50%;background:var(--uic3_16_1, #f4b223);color:var(--uin7, #14110a);font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center}'
      + '.sh-slot.sel{box-shadow:0 0 0 2px var(--uic8_15_1, #6cb6ff)}.sh-slot:hover{border-color:var(--uin18, #4a5874)}'
      + '.sh-grps button{display:inline-flex;flex-direction:column;align-items:flex-start;gap:1px;line-height:1.2}.sh-grps button small{display:block;margin:0;font-size:10.5px}'
      + '.sh-grps button small em{font-style:normal;color:var(--uic5_17_1, #5ee59a)}.sh-grps button small u{text-decoration:none;color:var(--uic3_16_1, #f4b223)}'
      + '.sh-it.wear{border:2px solid var(--uic3_16_1, #f4b223)!important;box-shadow:0 0 0 3px rgba(var(--uic3_16_1r, 244, 178, 35), .18)!important;padding-top:28px}.sh-it .sh-band{position:absolute;left:0;right:0;top:0;height:20px;border-radius:10px 10px 0 0;background:var(--uic3_16_1, #f4b223);color:var(--uin7, #14110a);font-style:normal;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;z-index:2}'
      + '.sh-it.wear .sh-tier{top:24px}.sh-it.mine{border-color:var(--uic5_11_1, #2f8a5a)}.sh-it{overflow:hidden}.sh-it .sh-rib{position:absolute;right:-28px;top:10px;transform:rotate(38deg);background:var(--uic5_13_1, #1fa463);color:#fff;font-style:normal;font-size:10px;font-weight:900;padding:1px 30px;z-index:2;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:none}'
      + '.sh-it em.sh-act{font-style:normal;font-size:11.5px;font-weight:900;padding:2px 10px;border-radius:7px;border:1px solid var(--uic5_11_1, #2f8a5a);color:var(--uic5_17_1, #5ee59a);background:rgba(var(--uic5_13_1r, 31, 164, 99), .12)}.sh-it em.sh-act.wr{border-color:var(--uic3_11_1, #8a6a12);color:var(--uic3_16_1, #f4b223);background:rgba(var(--uic3_16_1r, 244, 178, 35), .1)}'
      + '.sh-it small.wt{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.sh-ret{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.sh-ret button{margin-left:auto}'
      + '.sd-buy .sd-off{margin-left:6px}.sh-mydex{margin-top:14px}'
      // ovset-v1 previews (static, colour cues of each set)
      + '.sh-ovs{display:grid;grid-template-columns:auto 1fr;gap:3px 6px;align-items:center;width:100%;max-width:170px;height:62px;padding:6px 8px;border-radius:7px;text-align:left;background:var(--uin10, #14202c);border:1px solid var(--uin16, #3a4a5e);color:var(--uin37, #dfe6f2);font-size:10px;box-sizing:border-box}'
      + '.sh-ovs u{text-decoration:none;font-size:8.5px;font-weight:900;padding:0 4px;border-radius:3px;background:var(--uic1_12_2, #d33);color:#fff}.sh-ovs b{font-size:10px;font-weight:900}.sh-ovs i{grid-column:1/3;height:4px;border-radius:2px;background:currentColor;opacity:.35}.sh-ovs i+i{width:70%}.sh-ovs em{grid-column:1/3;font-style:normal;font-size:9.5px;font-weight:900;padding:1px 5px;border-radius:3px;background:rgba(255,255,255,.1)}'
      + '.ovs-night{background:linear-gradient(180deg,var(--uin9, #0c1a33),var(--uin8, #09142a));border-color:var(--uic9_11_1, #3f74c9);color:var(--uin37, #dfeaff)}.ovs-night em{background:var(--uic9_7_1, #1c3a6e);color:var(--uic8_16_1, #7fd0ff)}'
      + '.ovs-hall{background:var(--uin8, #1a120a);border-color:var(--uic3_13_1, #b8892c);color:var(--uin37, #f3e3c2)}.ovs-hall u{background:none;border:1px solid var(--uic3_13_1, #b8892c);color:var(--uic3_16_1, #e6c06a)}.ovs-hall em{background:var(--uin12, #3a2a10);color:var(--uic3_16_1, #e6c06a)}'
      + '.ovs-terrace{background:var(--uic0_5_0, #3a0f22) repeating-linear-gradient(135deg,transparent 0 8px,rgba(var(--uic3_16_1r, 244, 178, 35), .1) 8px 16px);border-color:var(--uic3_16_1, #f4b223);color:#fff}.ovs-terrace u{background:var(--uic3_16_1, #f4b223);color:var(--uic0_5_0, #3a0f22)}.ovs-terrace em{background:var(--uic3_16_1, #f4b223);color:var(--uic0_5_0, #3a0f22)}'
      + '.ovs-paper{background:var(--uin38, #f1ead8);border-color:var(--uin22, #7d6c4e);color:var(--uin9, #1d1a14)}.ovs-paper u{background:var(--uin9, #1d1a14)}.ovs-paper em{background:var(--uin9, #1d1a14);color:var(--uin38, #f1ead8);font-family:Georgia,serif}'
      + '.ovs-chalk{background:var(--uin12, #173226);border-color:var(--uic5_15_0, #9fbf9a);color:var(--uin38, #e8f2e4)}.ovs-chalk em{background:none;border:1px dashed var(--uin38, #e8f2e4)}'
      + '.ovs-led{background:var(--uin5, #050505);border-color:var(--uic3_16_2, #ffb000);color:var(--uic3_16_2, #ffb000);font-family:monospace}.ovs-led u{background:var(--uic3_16_2, #ffb000);color:#000}.ovs-led em{background:var(--uin10, #2a1c00);letter-spacing:.08em}'
      + '.ovs-day{background:var(--uin38, #eef3f8);border-color:var(--uin30, #9fb3c8);color:var(--uin11, #1d2a38)}.ovs-day em{background:var(--uic3_18_1, #ffd166);color:var(--uin11, #1d2a38)}';
    document.head.appendChild(st);
  }
  function shopHtml() {
    var s = shop(); if (!s) return ''; seaSync();
    var w = shWallet(), U = SH_UI, q = U.q.trim().toLowerCase(), look = U.top === 'look' || !(Y.shop.__ext && Y.shop.__ext.tab);   // shop3 not loaded (yet / failed): the plain shelves still work
    if (U.cat === 'dex') U.cat = 'mine';   // shop-mark-v1: 도감 lives inside 👕 내 옷장
    if (U.cat === 'ach' && s.ach) s.ach.fresh = 0; var achN = (s.ach && s.ach.fresh) || 0; shMarkCss(); shNewCss();
    // 🗂 v3 (jacob 2026-12-03 "팝업 가운데 · 가로 메뉴 위에"): groups on one row, that group's kinds on a second row
    var GR = shGroups(), cg = U.cat === 'all' || U.cat === 'ach' || U.cat === 'mine' ? U.cat : U.cat.indexOf('g:') === 0 ? U.cat.slice(2) : (GR.filter(function (x) { return x[2] && x[2].indexOf(U.cat) >= 0; })[0] || ['all'])[0];
    var cnt = function (c) { var g = shCat(c); return g ? [g.items.filter(function (it) { return it[2] && shOwn(c, it[0]); }).length, g.items.filter(function (it) { return it[2] && !shHidIt(c, it[0]); }).length, !g.multi && (s.eq[c] || 'base') !== 'base' && shOwn(c, s.eq[c]) ? 1 : 0] : [0, 0, 0]; };
    var allC = SHOP.filter(function (g) { return !shHid(g.cat); }).reduce(function (a, g) { var k = cnt(g.cat); return [a[0] + k[0], a[1] + k[1], a[2] + k[2]]; }, [0, 0, 0]);
    var tl = function (t) { return '<small><em>보유 ' + t[0] + '</em> · <u>입음 ' + t[2] + '</u>' + (t[1] ? ' / ' + t[1] : '') + '</small>'; };
    var cats = '<div class="sh-cats"><div class="sh-grps">' + GR.map(function (x) { var t = x[2] ? x[2].reduce(function (a, c) { var k = cnt(c); return [a[0] + k[0], a[1] + k[1], a[2] + k[2]]; }, [0, 0, 0]) : x[0] === 'all' ? allC : null;
        return '<button type="button" data-shcat="' + (x[0] === 'all' || x[0] === 'ach' || x[0] === 'mine' ? x[0] : 'g:' + x[0]) + '" class="' + (cg === x[0] ? 'on' : '') + (x[0] === 'mine' ? ' mine-b' : '') + '">' + x[1] + (x[0] === 'mine' ? '<small>가진 것만 ' + allC[0] + '</small>' : t ? tl(t) : '') + '</button>'; }).join('') + '</div></div>';
    var jump = (function () { var G = GR.filter(function (x) { return x[0] === cg; })[0]; if (!G || !G[2] || G[2].length < 2) return ''; var chip = function (c) { var k = cnt(c); return '<button type="button" data-shcat="' + c + '" class="' + (U.cat === c ? 'on' : '') + '">' + shCat(c).name + '<small>' + k[0] + '/' + k[1] + '</small></button>'; }, all = U.cat.indexOf('g:') !== 0 ? '<button type="button" data-shcat="g:' + G[0] + '">모두 보기</button>' : '';
      // sub-rows-v1 (Fable 12-14: '경기 화면' had 27 chips in one heap): a long group is split into short labelled rows; a category not listed goes to the last row
      var SR = SH_SUBR[G[0]]; if (!SR || G[2].length < 12) return '<div class="sh-subs">' + G[2].map(chip).join('') + all + '</div>';
      var seen = {}, rows = SR.map(function (r) { var cs = r[1].filter(function (c) { return G[2].indexOf(c) >= 0 && !seen[c] && (seen[c] = 1); }); return [r[0], cs]; });
      var rest = G[2].filter(function (c) { return !seen[c]; }); if (rest.length) rows[rows.length - 1][1] = rows[rows.length - 1][1].concat(rest);
      // sub-fold-v1 (Fable FIX-S2: 4 open rows pushed the tiles below a 720 px window): once a kind is picked, or on a window under 960 px,
      // only the row holding it stays open; the other rows fold to one line of their labels (a label opens its first kind)
      rows = rows.filter(function (r) { return r[1].length; }); var fold = U.cat.indexOf('g:') !== 0 || innerHeight < 960, open = rows.filter(function (r) { return r[1].indexOf(U.cat) >= 0; })[0];
      if (fold) return '<div class="sh-subs sh-subg">' + (open ? '<div class="sh-subr"><span class="sh-subh">' + open[0] + '</span><div class="sh-subc">' + open[1].map(chip).join('') + '</div></div>' : '')
        + '<div class="sh-subr sh-subfr"><span class="sh-subh">' + (open ? '다른 종류' : '종류') + '</span><div class="sh-subc">' + rows.filter(function (r) { return r !== open; }).map(function (r) { return '<button type="button" class="sh-subf" data-shcat="' + r[1][0] + '">' + r[0] + '<small>' + r[1].length + '종 ▸</small></button>'; }).join('') + all + '</div></div></div>';
      return '<div class="sh-subs sh-subg">' + rows.map(function (r) { return '<div class="sh-subr"><span class="sh-subh">' + r[0] + '</span><div class="sh-subc">' + r[1].map(chip).join('') + '</div></div>'; }).join('') + (all ? '<div class="sh-subr">' + all + '</div>' : '') + '</div>'; })();
    if (U.cat === 'mine') { if (U.prevCat !== 'mine') { U.fil = 'own'; U.mineF = 1; } } else if (U.mineF || U.prevCat === 'mine') { U.mineF = 0; if (U.fil === 'own') U.fil = 'all'; }
    U.prevCat = U.cat;
    var fil = '<div class="sh-tools"><div class="sh-seg">' + [['all', '전체'], ['not', '안 가진 것'], ['can', '살 수 있음'], ['wish', '♥ 찜'], ['anim', '✨ 움직이는 것만'], ['lite', '⚡ 가벼운 것만'], ['own', '가진 것']].map(function (f) { return '<button type="button" data-shfil="' + f[0] + '" class="' + (U.fil === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<div class="sh-seg">' + [['cat', '종류별'], ['price', '싼 순'], ['tier', '비싼 순']].map(function (f) { return '<button type="button" data-shsort="' + f[0] + '" class="' + (U.sort === f[0] ? 'on' : '') + '">' + f[1] + '</button>'; }).join('') + '</div>'
      + '<input type="search" class="sh-q" data-shq="1" placeholder="🔍 이름 찾기" value="' + esc(U.q) + '"></div>';
    var ok = function (g, it) { var own = shOwn(g.cat, it[0]); if (!own && SH_HIDE_IT[g.cat + '.' + it[0]]) return false; if (U.fil === 'own' && !own) return false; if (U.fil === 'not' && own) return false; if (U.fil === 'anim' && (it[2] || 0) <= 1130000) return false; if (U.fil === 'lite' && +shExt('wt', g.cat, it[0]) >= 3) return false; if (U.fil === 'can' && (own || (ysItem(g.cat, it[0]) ? shPrice(g.cat, it[0]) : it[2]) > w)) return false; if (U.fil === 'wish' && !(s.wish && s.wish[g.cat + '.' + it[0]])) return false; if (shSecret(g.cat, it[0]) && !shSecOpen(g.cat) && (q || U.fil === 'can')) return false; if (q && String(it[1]).toLowerCase().indexOf(q) < 0 && g.name.toLowerCase().indexOf(q) < 0) return false; if (U.fil !== 'all' && !it[2]) return false; return true; };
    var inG = U.cat.indexOf('g:') === 0 ? (GR.filter(function (x) { return x[0] === U.cat.slice(2); })[0] || [0, 0, []])[2] : null;
    var groups = SHOP.filter(function (g) { return !shHid(g.cat) && (U.cat === 'all' || U.cat === 'mine' || U.cat === g.cat || (inG && inG.indexOf(g.cat) >= 0)); }), body;
    // The set shelf shows all six kinds together. Preserve the original standalone caption tab.
    if (U.cat === 'ovset' || U.cat === 'g:ov') {
      var extras = U.cat === 'ovset' ? YS_PARTS : ['cap'];
      extras.forEach(function (c) {
        var g = shCat(c);
        if (g && groups.indexOf(g) < 0) groups.push({
          cat: c, name: g.name, note: '단품 우선 · 벗으면 세트로 돌아가요.',
          items: g.items.filter(function (it) { return ysItem(c, it[0]); })
        });
      });
    }
    if (U.sort === 'cat') body = groups.map(function (g) { var its = g.items.filter(function (it) { return ok(g, it); }); if (!its.length) return '';
      return '<section class="sh-g" data-shsec="' + g.cat + '"><h5>' + g.name + (g.note ? '<small>' + g.note + '</small>' : '') + (g.cat === 'ovset' && shWornAny() ? '<button type="button" class="sh-alloff" data-shalloff="1" title="중계 세트와 단품을 모두 벗고 먹빛 기본으로 돌아가요">전부 벗기</button>' : '') + (g.cat === 'ovfjc' && fjcOff() ? '<small class="sh-off">' + FJC_OFF + '</small>' : '') + '</h5><div class="sh-items">' + its.map(function (it) { return shCard(g, it); }).join('') + '</div></section>'; }).join('');
    else { var all = []; groups.forEach(function (g) { g.items.forEach(function (it) { if (it[2] && ok(g, it)) all.push([g, it]); }); }); all.sort(function (a, b) { return U.sort === 'price' ? a[1][2] - b[1][2] : b[1][2] - a[1][2]; });
      body = all.length ? '<section class="sh-g"><div class="sh-items">' + all.map(function (x) { return shCard(x[0], x[1]); }).join('') + '</div></section>' : ''; }
    var dealH = '';
    if (U.cat === 'ach') body = achHtml();
    else if (U.cat === 'mine') body = (body || '<p class="sh-none">아직 산 게 없어요. 기본 차림으로 입고 있어요.</p>') + '<section class="sh-g sh-mydex"><h5>📖 상점 도감 <small>모은 종류 · 칭호</small></h5>' + (shExt('dex') || '<p class="sh-none">도감을 불러오는 중이에요.</p>') + '</section>';   // v522x 도감 → 내 옷장
    else if (U.cat === 'all' && !q && U.fil === 'all' && U.sort === 'cat') { var dl = shDeal(), dg = dl && shCat(dl.c), di = dl && shItem(dl.c, dl.id);
      if (di) dealH = '<section class="sh-g sh-dealbox"><h5>🏷 오늘의 할인 <small>게임 날짜가 바뀌면 다른 아이템으로 바뀌어요</small></h5><div class="sh-dealrow">' + shCard(dg, di) + '<div class="sh-dealtx"><b>' + esc(dg.name) + ' · ' + esc(di[1]) + '</b><span><s>' + won(di[2]) + '</s> → <em>' + won(shPrice(dl.c, dl.id)) + '</em></span><small>' + (shOwn(dl.c, dl.id) ? '✓ 오늘 할인으로 샀어요' : '오늘만 20% 싸게 살 수 있어요') + '</small></div></div></section>'; }
    if (!body) body = '<p class="sh-none">' + (U.fil === 'wish' ? '찜한 게 없어요. 카드 오른쪽 위 ♡를 눌러 보세요.' : U.fil === 'own' ? '아직 산 게 없어요.' : '조건에 맞는 게 없어요.') + '</p>';
    var sets = U.cat === 'all' && U.fil === 'all' && !q ? '<div class="sh-sets">' + SETS.map(function (st) { var p = shSetPrice(st), all = Object.keys(st[2]).every(function (c) { return (s.eq[c] || 'base') === st[2][c]; });
      return '<button type="button" class="sh-set st-' + st[0] + (all ? ' on' : '') + '" data-shset="' + st[0] + '"><b>' + st[1] + '</b><small>' + (all ? '✓ 장착 중' : p ? won(p) + '</small><small>' + Object.keys(st[2]).length + '개 · -20%' + (p > w ? ' · ' + shWait(p).replace(' 뒤', '') : '') : '모두 가짐 · 한 번에 장착') + '</small></button>'; }).join('') + '</div>' : '';
    var pre = SH_PRE && Object.keys(SH_PRE).length ? (function () {
      var ks = Object.keys(SH_PRE), one = ks.length === 1 ? shItem(ks[0], SH_PRE[ks[0]]) : null, price = one ? shPrice(ks[0], SH_PRE[ks[0]]) : SH_PRE.__set ? shSetPrice(SETS.filter(function (x) { return x[0] === SH_PRE.__set; })[0]) : 0, ok2 = w >= price;
      var nm = one ? shCat(ks[0]).name.replace(/^\S+\s/, '') + ' · ' + one[1] : SH_PRE.__set ? SETS.filter(function (x) { return x[0] === SH_PRE.__set; })[0][1] : '';
      var dm = one && SH_DEMO[ks[0]] ? '<button type="button" class="ghost" data-shdemo="' + ks[0] + '.' + SH_PRE[ks[0]] + '">' + SH_DEMO[ks[0]] + '</button>' : '', vs = one && ks[0] === 'voice' && VOICE_SAMPLE[SH_PRE.voice] ? '<em class="sh-vs">🗨️ ' + esc(VOICE_SAMPLE[SH_PRE.voice]) + (shop().tried && shop().tried[SH_PRE.voice] ? '' : '') + '<br>🎧 처음 입어 보면 3경기 동안 무료로 써 볼 수 있어요</em>' : '';
      return '<div class="sh-buy"><span>👀 미리 보는 중 <b>' + esc(nm) + '</b>' + vs + '</span><div><button type="button" class="primary" data-shbuy="' + (one ? ks[0] + '.' + SH_PRE[ks[0]] : 'set.' + SH_PRE.__set) + '"' + (one ? ysQuote(ks[0], SH_PRE[ks[0]], price) : '') + (ok2 && !(one && one[4] && !shReqOk(one[4])) ? '' : ' disabled') + '>' + (one && one[4] && !shReqOk(one[4]) ? '🔒 ' + shReqTxt(one[4]) + ' 살 수 있어요' : ok2 ? (one && ysItem(ks[0], SH_PRE[ks[0]]) && price === 0 ? '추가 결제 없이 세트 받기' : won(price) + ' 사기') : won(price - w) + ' 모자라요 · ' + shWait(price)) + '</button>' + dm + (one && ysItem(ks[0], SH_PRE[ks[0]]) ? '' : '<button type="button" class="ghost" data-shpeek="1">🖥 경기 화면에서 보기</button>') + '<button type="button" class="ghost" data-shundo="1">되돌리기</button></div></div>'; })() : '';
    var x3b = look ? '' : (shExt('tab', U.top) || '<p class="sh-none">불러오는 중이에요…</p>');
    return '<div class="sh-hd sh-hd3"><b><i class="ycn"></i> 상점</b>' + (shExt('money') || '<span class="sh-money"><b>' + wonN(w) + ' Y</b></span>') + '<button type="button" class="sh-x" data-shside="1" title="상점을 반대쪽으로 옮기기">⇄</button><button type="button" class="sh-x" data-shclose="1" aria-label="닫기">✕</button></div>'
      + (s.gift && !s.ret1 ? '<p class="sh-gift">🎉 상점이 커졌어요! 선물로 <b>' + won(s.gift) + '</b>을 넣어 뒀어요.</p>' : '')
      + RET_WAVES.map(function (w) { var r = s[w[0]]; return r && r.n && !r.seen ? '<p class="sh-gift sh-ret">🧹 ' + esc(r.why || w[3]) + ' <b>' + r.n + '개</b>를 정리' + (r.v > 0 ? '하고 산 값 그대로 <b>' + won(r.v) + '</b>을 돌려드렸어요' : '했어요 · 같은 모양은 그대로 쓸 수 있어요') + (r.names && r.names.length ? ' <small>(' + r.names.map(esc).join(' · ') + (r.n > r.names.length ? ' 외' : '') + ')</small>' : '') + (r.mg ? ' <small>· 똑같은 모양은 남은 하나로 그대로 입혀 뒀어요</small>' : '') + ' <button type="button" class="ghost" data-shretok="' + w[0] + '">확인</button></p>' : ''; }).join('')
      + '<div class="sh-main">' + shExt('goal3') + shExt('worn3') + shExt('tabs3') + (look ? cats + shExt('looks') : '') + '<div class="sh-split"><div class="sh-right">' + (look ? fil + jump : '') + '<div class="sh-body">' + (!look ? x3b : (dealH || sets ? '<div class="sh-top' + (dealH ? ' hasd' : '') + '">' + dealH + sets + '</div>' : '') + body) + '</div></div><aside class="sh-side">' + shSideHtml() + '</aside></div></div>'
      + '<div class="sh-ft"><label><input type="checkbox" data-shsnd="1"' + (s.snd ? ' checked' : '') + '> 🔊 골 사운드 · 효과음</label><label title="켜면 산 것과 Y코인이 모든 세이브(새 세이브 포함)에서 같이 쓰여요. 끄면 이 세이브만의 상점이 돼요."><input type="checkbox" data-shall="1"' + (shopShared() ? ' checked' : '') + '> 🔗 모든 세이브에서 같이 쓰기</label>'
      + (!IS_OV && Y.modPiece ? Y.modPiece('ideas3', 'shopTotals', [s.earned, s.spent, w, CUR.per, false])
        : '<span>모은 ' + CUR.name + ' ' + won(s.earned) + ' · 쓴 것 ' + won(s.spent) + ' · 가상 화폐, 진짜 돈 아님</span>') + '</div>';
  }
  // 🎬 미리보기 무대 (jacob 2026-12-03 "미리보는거 안나와"): trying something on away from the live match showed nothing,
  // because the chat, pitch and scoreboard only exist during a match. The stage is a mock 경기 중 screen built from the same
  // classes the skins aim at (.mtc-live.full .card.fc, .fc-al, .fc-n, .mtc-man .rt …), so every look shows exactly as it will.
  var STG_ZONE = { chat: 'chat', nick: 'chat', mascot: 'chat', flag: 'chat', emote: 'chat', entry: 'chat', alert: 'chat', title: 'chat', boost: 'chat', horn: 'chat',
    sb: 'sb', sbst: 'sb', engr: 'sb', goal: 'pitch', pitch: 'pitch', bg: 'bg', rt: 'men', crown: 'men', flow: 'flow', mom: 'wid', q15: 'wid', bmi: 'wid', cframe: 'wid', dbg: 'wid',
    cap: 'cap', voice: 'cap', speech: 'cap', frame: 'cap', gpack: 'cap', gear: 'wid' };
  var STG_KEEP = null, STG_REAL = null;
  var STG_SEL = { chat: '.card.fc', sb: '.mtc-sb', flow: '.mtc-flowrow', men: '.mtc-c-men', wid: '.mtc-flowrow', pitch: '.mtc-sb', bg: '' };
  function stgPost(sg) {
    var R = STG_REAL, box = sg && sg.querySelector('.stg-real'); if (!R || !box) return;
    var fc = box.querySelector('.card.fc'); if (fc) { var t = document.createElement('div'); t.innerHTML = R.chat; var nc = t.firstChild; nc.classList.remove('stg-on'); var tg = nc.querySelector('.stg-tag'); if (tg) tg.remove(); fc.parentNode.replaceChild(nc, fc); }
    var sb = box.querySelector('.mtc-sb'); if (sb) sb.insertAdjacentHTML('beforeend', R.goal);
    var q = R.zone && STG_SEL[R.zone], el = q ? box.querySelector(q) : null;
    if (el) { el.classList.add('stg-on'); el.style.position = el.style.position || 'relative'; el.insertAdjacentHTML('afterbegin', '<em class="stg-tag">👀 ' + esc(R.tag) + '</em>'); setTimeout(function () { try { el.scrollIntoView({ block: 'center' }); } catch (e) { } }, 30); }
  }
  function stgBA() { if (STG_KEEP) { SH_PRE = STG_KEEP; STG_KEEP = null; } else if (SH_PRE) { STG_KEEP = SH_PRE; SH_PRE = null; } shApply(); var sg = document.getElementById('ysk-stage'); if (sg) { sg.innerHTML = '<div class="stg-box">' + stgHtml() + '</div>'; stgPost(sg); } }
  function stgLive() { var e = document.querySelector('.mtc-live.full:not(.ysk-stg) .card.fc'); if (!e || !e.offsetWidth || e.closest('.view:not(.on)')) return false; var r = e.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function stgHtml() {
    var SP = SH_PRE || STG_KEEP;
    var ks = SP ? Object.keys(SP).filter(function (k) { return k !== '__set'; }) : [], one = ks.length === 1 ? ks[0] : '', set = SP && SP.__set;
    var it = one ? shItem(one, SP[one]) : null, nm = set ? SETS.filter(function (x) { return x[0] === set; })[0][1] : it ? it[1] : '';
    var zone = one ? STG_ZONE[one] || 'chat' : '', on = function (z) { return set ? ' stg-on' : zone === z ? ' stg-on' : ''; };
    var tag = function (z) { return !set && zone === z ? '<em class="stg-tag">👀 ' + esc(shCat(one).name.replace(/^\S+\s/, '')) + '</em>' : ''; };
    var cs = (C && C.ctx && C.ctx.cs) || (Y.myTeamName && Y.state && Y.state.data ? Y.myTeamName(Y.state.data) : '') || '우리 팀', os = '상대 팀';
    var n = function (tier, nick) { return '<b class="fc-n t-' + tier + '" style="color:hsl(' + (nick.length * 47 % 360) + ' 72% 66%)">' + ({ club: '💚 ', vip: '💜 ', king: '👑 ' }[tier] || '') + esc(nick) + '</b>'; };
    var row = function (tier, nick, t) { return '<div class="fc-m">' + n(tier, nick) + ' <span class="fc-t">' + t + '</span></div>'; };
    var em = shEq('emote'), emI = em && em !== 'base' ? shItem('emote', em) : null, en = shEq('entry'), ttl = shTitle();
    var rows = [row('fan', '킥오프알림', '시작부터 분위기 좋네'), row('vip', '홈석시즌권', '오늘 이기면 3연승'), row('fan', '축구는과학', '오늘 경기력 좋다'), row('club', '북쪽스탠드37', '가즈아!!! ' + esc(cs) + ' 최고'),
      en && en !== 'base' ? '<div class="fc-m sys ent ent-' + en + '"><span class="fc-t">' + entTxt(en, '💜 열혈팬', '푸른물결') + '</span></div>' : row('vip', '푸른물결', '입장 완료 ㅋㅋ'),
      row('fan', '전술오타쿠', '압박 타이밍 미쳤다'), emI ? '<div class="fc-m">' + n('club', '응원단장') + ' <span class="fc-t">가자' + shEmoHtml([].concat(emI[3])[0]) + '</span></div>' : row('club', '응원단장', '한 골 더!'),
      '<div class="fc-m don"><div class="fc-dh">🎁 ' + n('king', '골든부츠') + ' <em>' + won(30000) + '</em></div><span class="fc-t">감독님 오늘 전술 최고예요</span></div>',
      row('vip', '하이라인', '이대로 끝내자'), row('fan', '원정석직관러', '여기 목 터지게 응원 중'), row('club', '수비형미드', '수비 라인 좋다'), row('fan', '오늘도출근', 'ㅋㅋㅋ 몰래 보는 중'), '<div class="fc-m">' + '<i class="fc-bd me">' + (ttl ? ttl.icon + ' ' + esc(ttl.name) : '감독') + '</i><b class="fc-n st-me">감독</b> <span class="fc-t">집중하자, 아직 안 끝났어</span></div>'];
    var al = shEq('alert'), alH = '<div class="fc-al don yt3 stg-al"><i class="ycn ybig"></i><div><small>💛 골드 후원</small><b>골든부츠</b><em>' + won(30000) + '</em><span>' + (al && al !== 'base' ? '알림 효과 미리보기' : '후원 알림은 이렇게 떠요') + '</span></div></div>';
    var bo = shEq('boost'), bi = bo && bo !== 'base' ? shItem('boost', bo) : null;
    var chat = '<div class="card fc stg-chat' + on('chat') + '">' + tag('chat') + '<div class="fc-hd"><span class="fc-live"><u></u>LIVE</span><b class="fc-ttl">매치데이 채팅</b><span class="fc-vw">👁 ' + (bi ? Math.round(12400 * (+bi[3] || 1)).toLocaleString('ko-KR') : '12,400') + '</span>' + (bi ? '<span class="fc-bo">' + esc(bi[1].split(' ')[0]) + '</span>' : '') + '</div>'
      + '<div class="fc-tabs"><button type="button" class="on">채팅</button><button type="button">' + CUR.name + '</button><button type="button">명장면</button></div>'
      + '<div class="fc-body">' + alH + '<div class="fc-list"><div class="fc-rows">' + rows.join('') + '</div></div></div></div>';
    var sbs = shEq('sbst'), sb = (shCat('sbst') && sbs && sbs !== 'base') ? shSample('sbst', sbs, shItem('sbst', sbs) || []) : shSample('sb', shEq('sb') || 'base', []);
    var men = [['9', '스트라이커', '8.6', 'hi', 1], ['10', '플레이메이커', '7.9', 'hi'], ['8', '미드필더', '7.1', 'mid'], ['4', '센터백', '6.6', 'lo'], ['2', '풀백', '5.9', 'bad']].map(function (p) {
      return '<div class="mtc-man stg-man' + (p[4] ? ' ysk-mvp' : '') + '"><i>' + p[0] + '</i><b>' + p[1] + '</b><span class="rt ' + p[3] + '">' + p[2] + '</span></div>'; }).join('');
    var wid = ['mom', 'q15', 'bmi', 'cframe', 'dbg'].filter(function (c) { return shCat(c); }).map(function (c) { var v = shEq(c), w2 = v && v !== 'base' ? shItem(c, v) : null;
      return '<span class="stg-w' + (one === c ? ' stg-on' : '') + '"><u>' + (w2 ? w2[3] || '✨' : '·') + '</u><small>' + esc(shCat(c).name.replace(/^\S+\s/, '')) + '</small><b>' + (w2 ? esc(w2[1]) : '기본') + '</b></span>'; }).join('');
    var vs = one === 'voice' && VOICE_SAMPLE[SP.voice] ? VOICE_SAMPLE[SP.voice] : one && it && (one === 'speech' || one === 'gpack' || one === 'frame') ? it[1] + ' · 비서가 이 경기에서 이렇게 말해요' : '앞서가요! 이대로 끝까지 밀어붙여요';
    var cap = '<div class="stg-cap' + on('cap') + '">' + tag('cap') + shSample('cap', shEq('cap') || 'base', []).replace('<i></i>', shCapAv(one === 'frame' ? SP.frame : shEq('frame'))).replace('<em>앞서가요!</em>', '<em>' + esc(vs) + '</em>') + '</div>';
    var dk = one && SH_DEMO[one] ? one + '.' + SP[one] : '', price = one ? shPrice(one, SP[one]) : set ? shSetPrice(SETS.filter(function (x) { return x[0] === set; })[0]) : 0, w = shWallet(), own = one && shOwn(one, SP[one]);
    // 2026-12-03 (jacob "이 화면은 뭐야? 우리 경기 중 화면엔 저런 거 없어"): the stage now copies the real screens.
    // ① 야고비 경기 중 화면 (view-game): scoreboard band with the 비서 card, 경기 흐름, then chat | 2D 피치 + 전술 조정 | 지금 평점.
    // ② FM 경기 화면 위: what floats over FM's 3D match (비서 자막 + 숫자 줄 + 팬 채팅 at top left, the goal pop-up in the middle).
    var fmv = !set && (zone === 'cap' || one === 'goal'), mode = fmv ? 'fm' : 'yg';
    var bar = '<div class="stg-bar"><span>👀 미리보기 · <b>' + esc(nm) + '</b><small>' + (fmv ? '🎮 FM 경기 화면 위에 이렇게 떠요 (예시)' : '🖥 야고비 「경기 중」 화면에서 이렇게 보여요 (예시)') + '</small></span><div>'
      + (dk ? '<button type="button" class="ghost" data-shdemo="' + dk + '">' + SH_DEMO[one] + '</button>' : '')
      + (own ? '' : '<button type="button" class="primary" data-shbuy="' + (one ? one + '.' + SP[one] : 'set.' + set) + '"' + (one ? ysQuote(one, SP[one], price) : '') + (w >= price ? '' : ' disabled') + '>' + (w >= price ? won(price) + ' 사기' : won(price - w) + ' 모자라요') + '</button>')
      + (Y.mcPreview && !fmv ? '<button type="button" class="ghost stg-ba' + (STG_KEEP ? ' on' : '') + '" data-shba="1" title="지금 모습과 입은 모습을 번갈아 봐요">' + (STG_KEEP ? '◀ 지금 모습 (눌러서 입은 모습)' : '▶ 입은 모습 (눌러서 지금 모습)') + '</button>' : '')
      + (!fmv ? shExt('stgbar', one, one ? SP[one] : '') : '') + '<button type="button" class="ghost" data-shback="1">🛍 상점으로</button><button type="button" class="ghost" data-shundo="1">되돌리기</button></div></div>';
    var goal = '<div class="stg-goal">' + shSample('goal', shEq('goal') || 'base', []) + '</div>';
    if (mode === 'fm') {
      var ovFan = ['<b style="color:#f59e0b">킥오프알림</b> 시작부터 분위기 좋네', '<b style="color:#a78bfa">홈석시즌권</b> 오늘 이기면 3연승', '<b style="color:#34d399">북쪽스탠드37</b> 가즈아!!!', '<b style="color:#60a5fa">전술오타쿠</b> 압박 타이밍 미쳤다', '<b style="color:#f472b6">하이라인</b> 이대로 끝내자'].map(function (t) { return '<p>' + t + '</p>'; }).join('');
      return bar + '<div class="ysk-stg stg-fm">' + '<div class="stg-3d"><i></i></div>'
        + '<div class="stg-ovp"><div class="stg-cap' + on('cap') + '">' + tag('cap') + shSample('cap', shEq('cap') || 'base', []).replace('<i></i>', shCapAv(one === 'frame' ? SP.frame : shEq('frame'))).replace('<em>앞서가요!</em>', '<em>' + esc(vs) + '</em>') + '</div>'
        + '<div class="stg-ovs"><span>● 71\'</span><span>점유율 <b>57</b> · 43</span><span>슈팅 <b>12</b> · 7</span><span>xG <b>1.84</b> · 0.92</span></div>'
        + '<div class="stg-ovf"><h6>● 팬 채팅 <small>👁 12,400</small></h6>' + ovFan + '</div></div>'
        + '<div class="stg-fmsb"><span class="stg-tm">' + esc(cs) + '</span>' + sb + '<span class="stg-tm">' + os + '</span></div>'
        + '<div class="stg-fmgoal' + on('pitch') + '">' + (one === 'goal' ? tag('pitch') : '') + goal + '</div>'
        + '<p class="stg-note">FM 3D 경기 화면 위에 야고비가 띄우는 것들이에요. 채팅창 · 평점 같은 다른 꾸미기는 야고비 「경기 중」 화면에서 보여요.</p></div>';
    }
    // v522: the real 경기 중 screen (our latest match), not a made-up one; the sample chat goes in place of its chat box after drawing
    var real = ''; try { real = Y.mcPreview && Y.state && Y.state.data ? Y.mcPreview(Y.state.data) : ''; } catch (e) { real = ''; }
    if (real) { STG_REAL = { chat: chat, goal: goal, zone: set ? '' : zone, tag: one ? shCat(one).name.replace(/^\S+\s/, '') : '' }; return bar.replace('(예시)', '(최근 경기로 보여 줘요)') + '<div class="ysk-stg stg-real">' + real + '</div>'; }
    STG_REAL = null;
    var chips = ['🔒 수비를 잠가라', '⚡ 더 급하게', '🔥 강하게 압박', '🎯 길게 차', '🧱 뒤에서부터 빌드업', '🔁 윙 위치 바꾸기'].map(function (t) { return '<span>' + t + '</span>'; }).join('');
    return bar + '<div class="mtc-live full ysk-stg stg-yg">' + '<div class="stg-bgw' + on('bg') + '">' + shSample('bg', shEq('bg') || 'base', []) + '</div>' + tag('bg')
      + '<div class="stg-band"><div class="stg-sb' + on('sb') + '">' + tag('sb') + '<span class="stg-tm">' + esc(cs) + '</span>' + sb + '<span class="stg-tm">' + os + '</span></div>'
      + '<div class="stg-co"><b>🧢 비서 <small>71\'</small></b><p>' + esc(vs) + '</p></div></div>'
      + '<div class="stg-flow' + on('flow') + '">' + tag('flow') + '<h6>📈 경기 흐름</h6>' + shSample('flow', shEq('flow') || 'base', []) + '</div>'
      + '<div class="stg-cols">' + chat
      + '<div class="stg-mid"><div class="stg-pitch stg-nopitch' + on('pitch') + '">' + tag('pitch') + goal + '</div></div>'
      + '<div class="stg-side"><div class="stg-men' + on('men') + '">' + tag('men') + '<h6>⭐ 지금 평점 <i>● LIVE 71\'</i></h6>' + men + '</div>'
      + (wid ? '<div class="stg-wid' + on('wid') + '">' + tag('wid') + wid + '</div>' : '') + '</div></div></div>';
  }
  function stgPitch() {   // the same field the 2D pitch draws (mod-pitch.js linesSvg), so the pitch skins land on it
    var l = ''; for (var i = 0; i < 10; i++) l += '<rect x="' + (i * 105) + '" y="0" width="105" height="680" class="ypt-stripe' + (i % 2 ? ' o' : '') + '"/>';
    l += '<g class="ypt-ln"><rect x="2" y="2" width="1046" height="676"/><line x1="525" y1="2" x2="525" y2="678"/><circle cx="525" cy="340" r="91.5"/><circle cx="525" cy="340" r="4" class="dot"/><rect x="2" y="138.4" width="165" height="403.2"/><rect x="2" y="248.4" width="55" height="183.2"/><path d="M165,266.9 A91.5,91.5 0 0 1 165,413.1"/><rect x="883" y="138.4" width="165" height="403.2"/><rect x="993" y="248.4" width="55" height="183.2"/><path d="M885,266.9 A91.5,91.5 0 0 0 885,413.1"/></g>';
    var dots = [[6, 50, 1], [22, 22, 1], [20, 42, 1], [20, 60, 1], [22, 80, 1], [40, 35, 1], [42, 62, 1], [55, 50, 1], [66, 25, 1], [70, 72, 1], [78, 48, 1], [94, 50, 0], [80, 30, 0], [76, 58, 0], [84, 68, 0], [64, 40, 0], [62, 60, 0], [58, 78, 0], [50, 22, 0], [46, 48, 0], [36, 70, 0], [30, 50, 0]];
    return '<div class="ypt-field stg-field"><svg class="ypt-lines" viewBox="0 0 1050 680" preserveAspectRatio="none" aria-hidden="true">' + l + '</svg>' + dots.map(function (d) { return '<i class="stg-dot' + (d[2] ? ' us' : '') + '" style="left:' + d[0] + '%;top:' + d[1] + '%"></i>'; }).join('') + '<i class="stg-ball" style="left:73%;top:45%"></i></div>';
  }
  function stgDemo(c, id) {
    var st = document.getElementById('ysk-stage'); if (!st) return false;
    if (c === 'horn') { shSound('h-' + id); return true; }
    if (c === 'alert') { var a = st.querySelector('.stg-al'); if (a) { a.classList.remove('stg-al'); void a.offsetWidth; a.style.animation = 'none'; void a.offsetWidth; a.style.animation = ''; } try { shSound(id); } catch (e) { } setTimeout(function () { var a2 = st.querySelector('.fc-al'); if (a2) a2.classList.add('stg-al'); }, 6500); return true; }
    if (c === 'goal') { var g = st.querySelector('.stg-goal'); if (g) { g.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); var mc = g.closest('.mtc-live.full'); if (mc) { mc.classList.add('ysk-goalnow'); clearTimeout(mc._ygn); mc._ygn = setTimeout(function () { mc.classList.remove('ysk-goalnow'); }, 2600); } } return true; }   // has-off-v1: the goal-moment skin rules key on .ysk-goalnow, not :has(.stg-goal.go) (that :has re-checked the whole 매치센터 on every change)
    var rows = st.querySelector('.fc-rows'); if (!rows) return false;
    if (c === 'entry') rows.insertAdjacentHTML('beforeend', '<div class="fc-m sys ent ent-' + id + ' fcnew"><span class="fc-t">' + entTxt(id, '👑 VIP', '골든부츠') + '</span></div>');
    else if (c === 'emote') { var it = shItem(c, id); if (!it) return false; [].concat(it[3]).forEach(function (e, k) { rows.insertAdjacentHTML('beforeend', '<div class="fc-m fcnew"><b class="fc-n t-club">💚 ' + ['응원단장', '북쪽스탠드37', '하이라인'][k % 3] + '</b> <span class="fc-t">' + (k ? 'ㅋㅋㅋ' : '가자') + shEmoHtml(e) + '</span></div>'); }); }
    else return false;
    while (rows.children.length > 9) rows.removeChild(rows.firstChild); return true;
  }
  var shRequest = 0;
  function shDraw() {
    if (!IS_OV && SH_OPEN && Y.shop.shop2) Y.shop.shop2.refresh();
  }
  function shOpen(on, key) {
    if (IS_OV || /[?&]overlay=1(?:&|$)/.test(location.search)) return;
    var seq = ++shRequest;
    SH_OPEN = !!on; SH_PEEK = false; SH_PRE = STG_KEEP = null;
    if (!on) { if (Y.shop.shop2) Y.shop.shop2.close(); return; }
    if (!document.getElementById('ysShopStyle')) {
      var css = document.createElement('link'); css.id = 'ysShopStyle'; css.rel = 'stylesheet';
      css.href = '/v6-shop2.css?b=' + encodeURIComponent(window.BUILD_TAG || '');
      css.onerror = function(){ css.remove(); };
      document.head.appendChild(css);
    }
    function failed() {
      if (seq !== shRequest || !SH_OPEN) return;
      shOpen(false);
      if (Y.onNote) Y.onNote('Y', '상점을 열지 못했어요', '잠시 뒤 다시 시도해 주세요.');
    }
    Y.loadMod('shop10');
    Y.loadMod('shoplv');
    Y.loadMod('shop2', function(){
      if (seq !== shRequest || !SH_OPEN || IS_OV) return;
      if (!Y.shop.shop2) return failed();
      Y.shop.shop2.open(key, function(){ shOpen(false); });
    }, failed);
  }
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-shtop],[data-shwall],[data-fcshop],[data-shretok],[data-shwish],[data-shit],[data-shbuy],[data-shundo],[data-shclose],[data-shset],[data-shside],[data-shcat],[data-shfil],[data-shsort],[data-shpeek],[data-shback],[data-shdemo],[data-shba],[data-shalloff]') : null; if (!t) return;
    e.preventDefault();
    // another window may be running the room (and saving the fan club): start from what is stored
    if (C && TIMER && (!leadNow() || C.syncAt)) { try { if (Y.state && Y.state.data) fcLoad(Y.state.data); } catch (er) { } }
    var action = t.matches('[data-shwish],[data-shbuy],[data-shit]');
    if (t.hasAttribute('data-shalloff')) { shAllOff(); return; }   // alloff-v1 (jacob 12-17 '전부 벗기도 추가해줘')
    if (action) shMerge();
    var s = shop(); if (!s) return;
    if (t.hasAttribute('data-shwish')) s.rev = Math.max(Date.now(), (+s.rev || 0) + 1);
    if (t.hasAttribute('data-fcshop')) { shOpen(!SH_OPEN); return; }
    if (t.hasAttribute('data-shclose')) { shOpen(false); return; }
    if (t.hasAttribute('data-shside')) { shDraw.left = !shDraw.left; shDraw(); return; }
    if (t.hasAttribute('data-shpeek')) { var tk = t.getAttribute('data-shtry'); if (tk) { var tp2 = tk.split('.'); SH_PRE = {}; SH_PRE[tp2[0]] = tp2[1]; shApply(); } SH_PEEK = true; shDraw(); return; }
    if (t.hasAttribute('data-shback')) { SH_PEEK = false; shDraw(); return; }
    if (t.hasAttribute('data-shba')) { stgBA(); return; }
    if (STG_KEEP && (t.hasAttribute('data-shback') || t.hasAttribute('data-shundo') || t.hasAttribute('data-shbuy') || t.hasAttribute('data-shdemo'))) { SH_PRE = STG_KEEP; STG_KEEP = null; shApply(); }
    if (t.hasAttribute('data-shdemo')) { var dk2 = t.getAttribute('data-shdemo').split('.'); if (dk2[0] === 'sbst') { try { if (Y.goalSound) Y.goalSound(dk2[1]); } catch (e) { } return; } if (document.getElementById('ysk-stage') && stgDemo(dk2[0], dk2[1])) return; if (!SH_PEEK && SH_PRE && !stgLive() && dk2[0] !== 'horn') { SH_PEEK = true; shDraw(); setTimeout(function () { stgDemo(dk2[0], dk2[1]); }, 120); return; } if (shDemo(dk2[0], dk2[1]) && dk2[0] !== 'horn' && !SH_PEEK) { SH_PEEK = true; shDraw(); } return; }
    if (t.hasAttribute('data-shtop')) { var tp = t.getAttribute('data-shtop'); if (tp === 'mine') { SH_UI.top = 'look'; SH_UI.cat = 'mine'; } else { SH_UI.top = tp; if (tp === 'look' && SH_UI.cat === 'mine') SH_UI.cat = 'all'; } var b1 = document.querySelector('#ysk-shop .sh-body'); if (b1) b1.scrollTop = 0; shDraw(); return; }   // shop-top-v1
    if (t.hasAttribute('data-shwall')) { SH_UI.wornAll = !SH_UI.wornAll; shDraw(); return; }
    if (t.hasAttribute('data-shcat')) { SH_UI.top = 'look'; SH_UI.cat = t.getAttribute('data-shcat'); var b0 = document.querySelector('#ysk-shop .sh-body'); if (b0) b0.scrollTop = 0; shDraw(); return; }
    if (t.hasAttribute('data-shfil')) { SH_UI.fil = t.getAttribute('data-shfil'); shDraw(); return; }
    if (t.hasAttribute('data-shsort')) { SH_UI.sort = t.getAttribute('data-shsort'); shDraw(); return; }
    if (t.hasAttribute('data-shwish')) { var wk = t.getAttribute('data-shwish'); s.wish = s.wish || {}; if (s.wish[wk]) delete s.wish[wk]; else s.wish[wk] = 1; fcSave(true); shDraw(); return; }
    if (t.hasAttribute('data-shretok')) { var rk = t.getAttribute('data-shretok'); rk = /^ret\d$/.test(rk) ? rk : 'ret1'; if (s[rk]) s[rk].seen = 1; fcSave(true); shDraw(); return; }
    if (t.hasAttribute('data-shundo')) { SH_PRE = null; SH_PEEK = false; shApply(); shDraw(); return; }
    if (t.hasAttribute('data-shset')) {
      var st = SETS.filter(function (x) { return x[0] === t.getAttribute('data-shset'); })[0]; if (!st) return; var p = shSetPrice(st);
      if (!p) { Object.keys(st[2]).forEach(function (c) { s.eq[c] = st[2][c]; }); fcSave(true); SH_PRE = null; shApply(); shDraw(); return; }
      SH_PRE = { __set: st[0] }; Object.keys(st[2]).forEach(function (c) { SH_PRE[c] = st[2][c]; }); shApply(); shDraw(); return;
    }
    var k = (t.getAttribute('data-shit') || t.getAttribute('data-shbuy') || '').split('.'), c = k[0], id = k[1];
    if (t.hasAttribute('data-shit') && c !== 'set') SH_SEL = [c, id];
    if (t.hasAttribute('data-shbuy') && c === 'set') { shBuy(c,id); return; }
    var g = shCat(c); if (!g) return;
    if (t.hasAttribute('data-ys-quote') && +t.getAttribute('data-ys-quote') !== shPrice(c, id)) { shDraw(); return; }
    if (t.hasAttribute('data-shbuy')) { if (shBuy(c, id)) { SH_PRE = null; try { achCheck(); } catch (e) { } if (c === 'alert') shSound(id); if (c === 'horn') shSound('h-' + id); } shApply(); shDraw(); return; }
    if (g.multi) { SH_PRE = shOwn(c, id) ? null : (function () { var o = {}; o[c] = id; return o; })(); shDraw(); return; }
    if (shOwn(c, id) && (ysItem(c, id) || c === 'ovset' || id === 'base' && YS_PARTS.indexOf(c) >= 0)) {   // ovset-off-v1 (jacob 12-17 '벗기도 안눌려'): the 7 newer sets (테라스 … 전광판) take off like the first four
      ysWear(c, s.eq[c] === id ? 'base' : id);
      return;
    }
    if (shOwn(c, id)) { s.rev = Math.max(Date.now(), (+s.rev || 0) + 1); s.eq[c] = id; fcSave(true); SH_PRE = null; if (c === 'alert') shSound(id); if (c === 'horn') shSound('h-' + id); }
    else { SH_PRE = {}; SH_PRE[c] = id; if (c === 'alert') shSound(id); if (c === 'horn') shSound('h-' + id); }
    shApply(); shDraw();
  });
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.hasAttribute || !t.hasAttribute('data-shq')) return; SH_UI.q = t.value; clearTimeout(shDraw.qt); shDraw.qt = setTimeout(shDraw, 160); });
  document.addEventListener('change', function (e) { var t = e.target; if (t && t.hasAttribute && t.hasAttribute('data-shall')) { shopMode(!!t.checked); return; } if (!t || !t.hasAttribute || !t.hasAttribute('data-shsnd')) return; var s = shop(); if (s) { s.rev = Date.now(); s.snd = !!t.checked; fcSave(true); if (s.snd) shSound(s.eq.alert || 'super'); } });
  document.addEventListener('keydown', function (e) { if (!e.defaultPrevented && SH_OPEN && e.key === 'Escape') { if (SH_PEEK) { SH_PEEK = false; shDraw(); } else shOpen(false); } });
  function ttlSay(dl) { try { if (!C || !shTitle() || C.rep) return; var tw = someone(); if (tw) { C.q.push({ at: Date.now() + (dl || 0), who: tw, tpl: dl > 10000 ? rnd(SH_TL.slice(0, 2).concat(SH_TL[5])) : rnd(SH_TL), x: {}, keep: 1 }); C.q.sort(function (a, b) { return a.at - b.at; }); } } catch (e) { } }   // title-show-v1 (Fable): a worn 감독 칭호 is said at kick-off and after a win, not only by chance
  var SH_TL = ['{T}님 오늘도 믿습니다', '역시 {T} ㅋㅋ', '{T} 별명 찰떡이네 ㅋㅋㅋ', '{T} 감독님 교체 타이밍 미쳤다', '오늘 {T} 모드 들어갔다', '{T}님 사랑해요'];

  var SH_CSS = ''
    + '.sh-g>h5 .sh-alloff,#ysk-shop .sh-g>h5 .sh-alloff{margin-left:auto;flex:none;font-size:12px!important;font-weight:700;line-height:1;padding:6px 11px!important;min-height:0!important;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(255,255,255,.08);color:inherit;cursor:pointer;white-space:nowrap}.sh-g>h5 .sh-alloff:hover{background:rgba(255,255,255,.16)}.sh-g>h5 .sh-alloff:focus-visible{outline:2px solid currentColor;outline-offset:2px}'
    // the drawer
    + '#ysk-shop{position:fixed;top:0;right:0;bottom:0;width:min(460px,100vw);z-index:9000;display:flex;flex-direction:column;background:var(--panel,var(--uin8, #121826));color:var(--ink,var(--uin38, #e8edf5));border-left:1px solid var(--line,var(--uin13, #2a3346));box-shadow:-18px 0 48px rgba(0,0,0,.45);animation:shIn .22s ease-out}'
    + '#ysk-shop.left{right:auto;left:0;border-left:0;border-right:1px solid var(--line,var(--uin13, #2a3346));box-shadow:18px 0 48px rgba(0,0,0,.45)}@keyframes shIn{from{transform:translateX(30px);opacity:0}to{transform:none;opacity:1}}'
    + '.sh-hd{display:flex;align-items:center;gap:10px;padding:14px 16px 8px}.sh-hd>b{font-size:17px;font-weight:900}.sh-w{margin-left:auto;font-weight:900;font-size:14px;padding:4px 10px;border-radius:999px;background:linear-gradient(90deg,var(--uin10, #2a1f08),var(--uin12, #3a2a0a));color:var(--uic3_18_1, #fde68a);border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .5)}'
    + '.sh-x{border:0;background:transparent;color:var(--muted,var(--uin27, #8a94a8));font-size:16px;cursor:pointer;padding:4px 6px}.sh-sub{margin:0 16px 8px;font-size:12px;color:var(--muted,var(--uin27, #8a94a8));line-height:1.45}.sh-sub b{color:var(--uic3_18_1, #fde68a)}'
    + '.sh-sets{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 16px 10px}.sh-set{display:grid;gap:2px;text-align:left;padding:9px 12px;border-radius:11px;border:1px solid var(--line,var(--uin13, #2a3346));background:var(--soft,var(--uin10, #1a2233));color:inherit;cursor:pointer}.sh-set b{font-size:13.5px}.sh-set small{font-size:11px;color:var(--muted,var(--uin27, #8a94a8))}.sh-set.on{border-color:var(--uic3_17_2, #fbbf24);box-shadow:0 0 0 1px var(--uic3_17_2, #fbbf24) inset}'
    + '.sh-set[data-shset=neon]{background:linear-gradient(135deg,var(--uin8, #1a0f2e),var(--uin9, #0b1d2e))}.sh-set[data-shset=retro]{background:linear-gradient(135deg,var(--uin9, #1c1a12),var(--uin8, #0f1a12))}'
    + '.sh-buy{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 16px 10px;padding:9px 12px;border-radius:11px;background:rgba(var(--uic8_14_1r, 96, 165, 250), .1);border:1px solid rgba(var(--uic8_14_1r, 96, 165, 250), .35);font-size:12.5px}.sh-buy span{flex:1 1 100%}.sh-buy button{font-size:12.5px;padding:5px 12px;border-radius:8px;cursor:pointer}.sh-buy button[disabled]{opacity:.6;cursor:default}'
    + '.sh-warn{margin:-4px 16px 10px;font-size:12px;color:var(--uic1_16_1, #fca5a5)}'
    + '.sh-body{flex:1;overflow-y:auto;padding:0 16px 10px;scrollbar-width:thin}.sh-g{margin:0 0 12px}.sh-g h5{display:flex;align-items:baseline;gap:8px;margin:6px 0 7px;font-size:13px}.sh-g h5 small{font-size:11px;font-weight:500;color:var(--muted,var(--uin27, #8a94a8))}'
    + '.sh-items{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}'
    + '.sh-it{display:grid;justify-items:center;gap:4px;padding:8px 6px 7px;border-radius:10px;border:1px solid var(--line,var(--uin13, #2a3346));background:var(--soft,var(--uin10, #1a2233));color:inherit;cursor:pointer;min-width:0;font:inherit}.sh-it:hover{border-color:var(--uic8_14_1, #60a5fa)}.sh-it.on{border-color:var(--uic3_17_2, #fbbf24);box-shadow:0 0 0 1px var(--uic3_17_2, #fbbf24) inset}'
    + '.sh-it>b{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.sh-it em{font-style:normal;font-size:11px;font-weight:800;color:var(--uic3_18_1, #fde68a)}.sh-it em.ok{color:var(--uic5_16_2, #4ade80)}.sh-it em.no{color:var(--muted,var(--uin27, #8a94a8))}.sh-it.own em:not(.ok){color:var(--uic8_16_1, #93c5fd)}'
    + '.sh-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 16px;border-top:1px solid var(--hair,var(--uin11, #222a3a));font-size:12px;color:var(--muted,var(--uin27, #8a94a8))}.sh-ft label{display:flex;align-items:center;gap:6px;color:var(--ink,var(--uin38, #e8edf5));cursor:pointer}'
    // samples
    + '.sh-it>span{display:flex;align-items:center;justify-content:center;width:100%;height:38px;border-radius:7px;overflow:hidden}'
    + '.sh-chat{flex-direction:column;align-items:stretch!important;gap:3px;padding:5px 7px;background:var(--uin8, #0f1522);border:1px solid var(--uin13, #2a3346)}.sh-chat i{display:block;height:4px;border-radius:2px;background:var(--uin16, #3a4660)}.sh-chat i:nth-child(2){width:70%}.sh-chat i:nth-child(3){width:85%}'
    + '.sh-chat.ysk-chat-glass{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.22);backdrop-filter:blur(4px)}.sh-chat.ysk-chat-neon{background:#0d0a1c;border-color:#ff3dbd;box-shadow:0 0 8px #ff3dbd,inset 0 0 8px rgba(0,229,255,.4)}.sh-chat.ysk-chat-neon i{background:#00e5ff}'
    + '.sh-chat.ysk-chat-crt{background:#041208 repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 1px,transparent 1px 3px);border-color:#1f7a3a}.sh-chat.ysk-chat-crt i{background:#39ff7a}.sh-chat.ysk-chat-gold{background:linear-gradient(135deg,#2a1f08,#120d04);border-color:#fbbf24;box-shadow:inset 0 0 10px rgba(251,191,36,.35)}.sh-chat.ysk-chat-gold i{background:#fbbf24}'
    + '.sh-ttl{font-size:22px;padding:0 4px;background:rgba(var(--uic3_17_2r, 251, 191, 36), .12);color:var(--uic3_18_1, #fde68a)}.sh-emos{flex-direction:column;gap:1px;font-size:10px}.sh-emos .fc-emo{font-size:9.5px;padding:0 4px;margin:0}'
    + '.sh-crs b{position:relative;padding:2px 9px;border-radius:7px;background:var(--uic5_12_1, #1d9152);color:#fff;font-weight:900;font-size:13px;box-shadow:0 0 0 2px var(--uic3_17_2, #fbbf24),0 0 12px rgba(var(--uic3_17_2r, 251, 191, 36), .7)}.sh-crs b::after{content:"👑";position:absolute;top:-12px;left:50%;transform:translateX(-50%) rotate(-8deg);font-size:12px}'
    + '.sh-rts{gap:3px}.sh-rts b{font-size:10.5px;font-weight:900;padding:2px 4px;border-radius:5px;color:#fff}.sh-rts b.hi{background:var(--uic5_12_1, #1d9152)}.sh-rts b.mid{background:var(--uic4_12_1, #5c8f2e)}.sh-rts b.lo{background:var(--uic2_13_1, #b7791f)}.sh-rts b.bad{background:var(--uic1_11_2, #c0392b)}'
    + '.sh-flow{background:var(--uin8, #0f1522)}.sh-flow svg{width:100%;height:100%}.sh-flow .ln{fill:none;stroke-width:2.2;vector-effect:non-scaling-stroke}.sh-flow .ln.us{stroke:var(--acc,var(--uic1_13_2, #e5484d))}.sh-flow .ln.them{stroke:var(--uin28, #94a3b8)}'
    + '.sh-pitch{position:relative;display:grid!important;grid-template-columns:repeat(4,1fr);background:var(--uic5_10_1, #2f7a3e)}.sh-pitch i:nth-child(odd){background:var(--uic5_10_1, #2b7139)}.sh-pitch u{position:absolute;inset:4px;border:1.5px solid rgba(255,255,255,.75);border-radius:2px}.sh-pitch u::after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:1.5px solid rgba(255,255,255,.75)}'
    + '.sh-goal b{font-size:17px;font-weight:900;font-style:italic;letter-spacing:.05em}.sh-goal{background:linear-gradient(105deg,var(--uic1_11_2, #c0262d),var(--uic1_6_1, #5a0f13));color:#fff}'
    + '.sh-sb{gap:4px;background:var(--uin9, #141b2b);border:1px solid var(--uin13, #2a3346);font-weight:900;font-size:16px;color:#fff}.sh-sb i{font-style:normal;opacity:.6}'
    + '.sh-al{gap:5px;background:linear-gradient(135deg,var(--uin10, #2a1f08),var(--uin8, #1b1406));border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .6);font-size:11.5px;color:var(--uic3_18_1, #fde68a)}.sh-al i{font-style:normal}'
    // chat emotes and the manager title
    + 'i.fc-emo.fc-ems.fc-ems,.ov-fan i.fc-emo.fc-ems.fc-ems{display:inline;background:none!important;border:0!important;box-shadow:none!important;padding:0;margin-left:3px;font-size:.84em;font-weight:700;white-space:nowrap}.fc-ems u{text-decoration:none;margin-right:1px}'   // emo-fit-v1
    + '.fc-emo{display:inline-flex;align-items:center;gap:3px;font-style:normal;font-size:11.5px;font-weight:800;padding:1px 7px 1px 4px;margin-left:4px;border-radius:999px;background:linear-gradient(90deg,rgba(var(--uic3_17_2r, 251, 191, 36), .2),rgba(var(--uic1_13_2r, 229, 72, 77), .2));border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .45);color:var(--uic3_18_1, #fde68a);vertical-align:1px;white-space:nowrap}.fc-emo u{text-decoration:none;font-size:13px}.fc-emo.emo-r{background:linear-gradient(90deg,rgba(var(--uic8_15_1r, 56, 189, 248), .28),rgba(var(--uic9_11_2r, 37, 99, 235), .28));border-color:rgba(var(--uic8_14_1r, 96, 165, 250), .7);color:var(--uin37, #dbeafe)}.fc-emo.emo-e{background:linear-gradient(90deg,var(--uic10_10_2, #6d28d9),var(--uic11_10_2, #a21caf));border-color:var(--uic11_15_2, #e879f9);color:#fff;box-shadow:0 0 10px rgba(var(--uic11_13_2r, 217, 70, 239), .45)}.fc-emo.emo-l{background:linear-gradient(100deg,var(--uic2_11_1, #b45309),var(--uic3_17_2, #fbbf24) 45%,var(--uin39, #fff7cc) 50%,var(--uic3_17_2, #fbbf24) 55%,var(--uic2_11_1, #b45309)) 0 0/220% 100%;border-color:var(--uic3_18_1, #fde68a);color:var(--uin8, #1b1406);box-shadow:0 0 12px rgba(var(--uic3_17_2r, 251, 191, 36), .55);animation:emoShine 2.4s linear infinite}.fc-emo.emo-l u,.fc-emo.emo-m u{font-size:15px}.fc-emo.emo-m{background:linear-gradient(90deg,var(--uic7_16_1, #22d3ee),var(--uic10_14_1, #a78bfa),var(--uic0_15_2, #f472b6),var(--uic3_18_2, #fde047),var(--uic7_16_1, #22d3ee)) 0 0/300% 100%;border-color:#fff;color:var(--uin6, #0b0820);box-shadow:0 0 14px rgba(var(--uic10_14_1r, 167, 139, 250), .7);animation:emoShine 3s linear infinite;padding:2px 9px 2px 5px}@keyframes emoShine{to{background-position:-220% 0}}body.ysk-sbst-synth .ysk-fx i:nth-child(1){left:15%!important;opacity:.35!important}body.ysk-sbst-scarf .ysk-fx i:nth-child(-n+4){height:30px!important;bottom:-16px!important}.mtc-sb .md-strip{z-index:7}body.ysk-chat-paper .card.fc .fc-ttl,body.ysk-chat-paper .card.fc .fc-hd span:not(.fc-live),body.ysk-chat-paper .card.fc .fc-ft,body.ysk-chat-paper .card.fc .fc-ft b,body.ysk-chat-paper .card.fc .fc-tabs button{color:#3b2f1e!important;opacity:1!important}body.ysk-chat-paper .card.fc .fc-tabs button.on{color:#b91c1c!important}body.ysw-chat .card.fc .fc-tabs{flex-wrap:nowrap}body.ysw-chat .card.fc .fc-tabs button{white-space:nowrap;letter-spacing:0!important;flex:none;min-width:0;padding-left:8px!important;padding-right:8px!important;writing-mode:horizontal-tb}'
    + '.ycn{display:inline-block;width:1.2em;height:1.2em;margin:0 .22em 0 0;vertical-align:-.22em;background:url(data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgMTAwIDEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImcxIiBjeD0iMzUlIiBjeT0iMjglIiByPSI4MCUiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iI2ZmZmJlMCIvPjxzdG9wIG9mZnNldD0iLjI1IiBzdG9wLWNvbG9yPSIjZmZlMTdhIi8+PHN0b3Agb2Zmc2V0PSIuNTUiIHN0b3AtY29sb3I9IiNmMGI0MjkiLz48c3RvcCBvZmZzZXQ9Ii44NSIgc3RvcC1jb2xvcj0iI2E4NmYwYyIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzZlNDcwNCIvPjwvcmFkaWFsR3JhZGllbnQ+PGxpbmVhckdyYWRpZW50IGlkPSJyaW0iIHgxPSIwIiB5MT0iMCIgeDI9IjEiIHkyPSIxIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNmZmYzYjgiLz48c3RvcCBvZmZzZXQ9Ii41IiBzdG9wLWNvbG9yPSIjYzg4YTEyIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNWUzYzAzIi8+PC9saW5lYXJHcmFkaWVudD48bGluZWFyR3JhZGllbnQgaWQ9InlzIiB4MT0iMCIgeTE9IjAiIHgyPSIwIiB5Mj0iMSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZmZGYwIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjZjZkMzZiIi8+PC9saW5lYXJHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9ImJhbGwiIGN4PSIzOCUiIGN5PSIzMCUiIHI9Ijc1JSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZmZmOGQ4Ii8+PHN0b3Agb2Zmc2V0PSIuMyIgc3RvcC1jb2xvcj0iI2ZmZDk3MCIvPjxzdG9wIG9mZnNldD0iLjciIHN0b3AtY29sb3I9IiNkNDk2MWMiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM3YTUyMDUiLz48L3JhZGlhbEdyYWRpZW50PjwvZGVmcz48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI0OSIgZmlsbD0idXJsKCNyaW0pIi8+PGcgc3Ryb2tlPSIjN2E1MjA1IiBzdHJva2Utd2lkdGg9IjEuMSIgb3BhY2l0eT0iLjU1Ij48bGluZSB4MT0iOTUuMCIgeTE9IjUwLjAiIHgyPSI5OC41IiB5Mj0iNTAuMCIvPjxsaW5lIHgxPSI5NC44IiB5MT0iNTQuNyIgeDI9Ijk4LjIiIHkyPSI1NS4xIi8+PGxpbmUgeDE9Ijk0LjAiIHkxPSI1OS40IiB4Mj0iOTcuNCIgeTI9IjYwLjEiLz48bGluZSB4MT0iOTIuOCIgeTE9IjYzLjkiIHgyPSI5Ni4xIiB5Mj0iNjUuMCIvPjxsaW5lIHgxPSI5MS4xIiB5MT0iNjguMyIgeDI9Ijk0LjMiIHkyPSI2OS43Ii8+PGxpbmUgeDE9Ijg5LjAiIHkxPSI3Mi41IiB4Mj0iOTIuMCIgeTI9Ijc0LjIiLz48bGluZSB4MT0iODYuNCIgeTE9Ijc2LjUiIHgyPSI4OS4yIiB5Mj0iNzguNSIvPjxsaW5lIHgxPSI4My40IiB5MT0iODAuMSIgeDI9Ijg2LjAiIHkyPSI4Mi41Ii8+PGxpbmUgeDE9IjgwLjEiIHkxPSI4My40IiB4Mj0iODIuNSIgeTI9Ijg2LjAiLz48bGluZSB4MT0iNzYuNSIgeTE9Ijg2LjQiIHgyPSI3OC41IiB5Mj0iODkuMiIvPjxsaW5lIHgxPSI3Mi41IiB5MT0iODkuMCIgeDI9Ijc0LjIiIHkyPSI5Mi4wIi8+PGxpbmUgeDE9IjY4LjMiIHkxPSI5MS4xIiB4Mj0iNjkuNyIgeTI9Ijk0LjMiLz48bGluZSB4MT0iNjMuOSIgeTE9IjkyLjgiIHgyPSI2NS4wIiB5Mj0iOTYuMSIvPjxsaW5lIHgxPSI1OS40IiB5MT0iOTQuMCIgeDI9IjYwLjEiIHkyPSI5Ny40Ii8+PGxpbmUgeDE9IjU0LjciIHkxPSI5NC44IiB4Mj0iNTUuMSIgeTI9Ijk4LjIiLz48bGluZSB4MT0iNTAuMCIgeTE9Ijk1LjAiIHgyPSI1MC4wIiB5Mj0iOTguNSIvPjxsaW5lIHgxPSI0NS4zIiB5MT0iOTQuOCIgeDI9IjQ0LjkiIHkyPSI5OC4yIi8+PGxpbmUgeDE9IjQwLjYiIHkxPSI5NC4wIiB4Mj0iMzkuOSIgeTI9Ijk3LjQiLz48bGluZSB4MT0iMzYuMSIgeTE9IjkyLjgiIHgyPSIzNS4wIiB5Mj0iOTYuMSIvPjxsaW5lIHgxPSIzMS43IiB5MT0iOTEuMSIgeDI9IjMwLjMiIHkyPSI5NC4zIi8+PGxpbmUgeDE9IjI3LjUiIHkxPSI4OS4wIiB4Mj0iMjUuOCIgeTI9IjkyLjAiLz48bGluZSB4MT0iMjMuNSIgeTE9Ijg2LjQiIHgyPSIyMS41IiB5Mj0iODkuMiIvPjxsaW5lIHgxPSIxOS45IiB5MT0iODMuNCIgeDI9IjE3LjUiIHkyPSI4Ni4wIi8+PGxpbmUgeDE9IjE2LjYiIHkxPSI4MC4xIiB4Mj0iMTQuMCIgeTI9IjgyLjUiLz48bGluZSB4MT0iMTMuNiIgeTE9Ijc2LjUiIHgyPSIxMC44IiB5Mj0iNzguNSIvPjxsaW5lIHgxPSIxMS4wIiB5MT0iNzIuNSIgeDI9IjguMCIgeTI9Ijc0LjIiLz48bGluZSB4MT0iOC45IiB5MT0iNjguMyIgeDI9IjUuNyIgeTI9IjY5LjciLz48bGluZSB4MT0iNy4yIiB5MT0iNjMuOSIgeDI9IjMuOSIgeTI9IjY1LjAiLz48bGluZSB4MT0iNi4wIiB5MT0iNTkuNCIgeDI9IjIuNiIgeTI9IjYwLjEiLz48bGluZSB4MT0iNS4yIiB5MT0iNTQuNyIgeDI9IjEuOCIgeTI9IjU1LjEiLz48bGluZSB4MT0iNS4wIiB5MT0iNTAuMCIgeDI9IjEuNSIgeTI9IjUwLjAiLz48bGluZSB4MT0iNS4yIiB5MT0iNDUuMyIgeDI9IjEuOCIgeTI9IjQ0LjkiLz48bGluZSB4MT0iNi4wIiB5MT0iNDAuNiIgeDI9IjIuNiIgeTI9IjM5LjkiLz48bGluZSB4MT0iNy4yIiB5MT0iMzYuMSIgeDI9IjMuOSIgeTI9IjM1LjAiLz48bGluZSB4MT0iOC45IiB5MT0iMzEuNyIgeDI9IjUuNyIgeTI9IjMwLjMiLz48bGluZSB4MT0iMTEuMCIgeTE9IjI3LjUiIHgyPSI4LjAiIHkyPSIyNS43Ii8+PGxpbmUgeDE9IjEzLjYiIHkxPSIyMy41IiB4Mj0iMTAuOCIgeTI9IjIxLjUiLz48bGluZSB4MT0iMTYuNiIgeTE9IjE5LjkiIHgyPSIxNC4wIiB5Mj0iMTcuNSIvPjxsaW5lIHgxPSIxOS45IiB5MT0iMTYuNiIgeDI9IjE3LjUiIHkyPSIxNC4wIi8+PGxpbmUgeDE9IjIzLjUiIHkxPSIxMy42IiB4Mj0iMjEuNSIgeTI9IjEwLjgiLz48bGluZSB4MT0iMjcuNSIgeTE9IjExLjAiIHgyPSIyNS43IiB5Mj0iOC4wIi8+PGxpbmUgeDE9IjMxLjciIHkxPSI4LjkiIHgyPSIzMC4zIiB5Mj0iNS43Ii8+PGxpbmUgeDE9IjM2LjEiIHkxPSI3LjIiIHgyPSIzNS4wIiB5Mj0iMy45Ii8+PGxpbmUgeDE9IjQwLjYiIHkxPSI2LjAiIHgyPSIzOS45IiB5Mj0iMi42Ii8+PGxpbmUgeDE9IjQ1LjMiIHkxPSI1LjIiIHgyPSI0NC45IiB5Mj0iMS44Ii8+PGxpbmUgeDE9IjUwLjAiIHkxPSI1LjAiIHgyPSI1MC4wIiB5Mj0iMS41Ii8+PGxpbmUgeDE9IjU0LjciIHkxPSI1LjIiIHgyPSI1NS4xIiB5Mj0iMS44Ii8+PGxpbmUgeDE9IjU5LjQiIHkxPSI2LjAiIHgyPSI2MC4xIiB5Mj0iMi42Ii8+PGxpbmUgeDE9IjYzLjkiIHkxPSI3LjIiIHgyPSI2NS4wIiB5Mj0iMy45Ii8+PGxpbmUgeDE9IjY4LjMiIHkxPSI4LjkiIHgyPSI2OS43IiB5Mj0iNS43Ii8+PGxpbmUgeDE9IjcyLjUiIHkxPSIxMS4wIiB4Mj0iNzQuMiIgeTI9IjguMCIvPjxsaW5lIHgxPSI3Ni41IiB5MT0iMTMuNiIgeDI9Ijc4LjUiIHkyPSIxMC44Ii8+PGxpbmUgeDE9IjgwLjEiIHkxPSIxNi42IiB4Mj0iODIuNSIgeTI9IjE0LjAiLz48bGluZSB4MT0iODMuNCIgeTE9IjE5LjkiIHgyPSI4Ni4wIiB5Mj0iMTcuNSIvPjxsaW5lIHgxPSI4Ni40IiB5MT0iMjMuNSIgeDI9Ijg5LjIiIHkyPSIyMS41Ii8+PGxpbmUgeDE9Ijg5LjAiIHkxPSIyNy41IiB4Mj0iOTIuMCIgeTI9IjI1LjciLz48bGluZSB4MT0iOTEuMSIgeTE9IjMxLjciIHgyPSI5NC4zIiB5Mj0iMzAuMyIvPjxsaW5lIHgxPSI5Mi44IiB5MT0iMzYuMSIgeDI9Ijk2LjEiIHkyPSIzNS4wIi8+PGxpbmUgeDE9Ijk0LjAiIHkxPSI0MC42IiB4Mj0iOTcuNCIgeTI9IjM5LjkiLz48bGluZSB4MT0iOTQuOCIgeTE9IjQ1LjMiIHgyPSI5OC4yIiB5Mj0iNDQuOSIvPjwvZz48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI0MyIgZmlsbD0idXJsKCNnMSkiIHN0cm9rZT0iIzhhNWQwOCIgc3Ryb2tlLXdpZHRoPSIxLjIiLz48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSIzOSIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjZmZmMGIwIiBzdHJva2Utd2lkdGg9Ii44IiBvcGFjaXR5PSIuNyIvPjxnIGZpbGw9Im5vbmUiIHN0cm9rZT0iIzlhNmEwYSIgc3Ryb2tlLXdpZHRoPSIxLjYiIG9wYWNpdHk9Ii40NSI+PGxpbmUgeDE9IjUwLjAiIHkxPSIzNC4wIiB4Mj0iNTAuMCIgeTI9IjE2LjAiLz48bGluZSB4MT0iNjUuMiIgeTE9IjQ1LjEiIHgyPSI4Mi4zIiB5Mj0iMzkuNSIvPjxsaW5lIHgxPSI1OS40IiB5MT0iNjIuOSIgeDI9IjcwLjAiIHkyPSI3Ny41Ii8+PGxpbmUgeDE9IjQwLjYiIHkxPSI2Mi45IiB4Mj0iMzAuMCIgeTI9Ijc3LjUiLz48bGluZSB4MT0iMzQuOCIgeTE9IjQ1LjEiIHgyPSIxNy43IiB5Mj0iMzkuNSIvPjwvZz48ZyBmaWxsPSIjYzQ4YTEyIiBvcGFjaXR5PSIuMzUiPjxwb2x5Z29uIHBvaW50cz0iNjcuMDUsMjYuNTQgNjMuNzgsMTYuNDggNzIuMzQsMTAuMjYgODAuOTAsMTYuNDggNzcuNjMsMjYuNTQiLz48cG9seWdvbiBwb2ludHM9Ijc3LjU4LDU4Ljk2IDg2LjE0LDUyLjc0IDk0LjcwLDU4Ljk2IDkxLjQzLDY5LjAyIDgwLjg1LDY5LjAyIi8+PHBvbHlnb24gcG9pbnRzPSI1MC4wMCw3OS4wMCA1OC41Niw4NS4yMiA1NS4yOSw5NS4yOCA0NC43MSw5NS4yOCA0MS40NCw4NS4yMiIvPjxwb2x5Z29uIHBvaW50cz0iMjIuNDIsNTguOTYgMTkuMTUsNjkuMDIgOC41Nyw2OS4wMiA1LjMwLDU4Ljk2IDEzLjg2LDUyLjc0Ii8+PHBvbHlnb24gcG9pbnRzPSIzMi45NSwyNi41NCAyMi4zNywyNi41NCAxOS4xMCwxNi40OCAyNy42NiwxMC4yNiAzNi4yMiwxNi40OCIvPjwvZz48cG9seWdvbiBwb2ludHM9IjUwLjAwLDMzLjAwIDY2LjE3LDQ0Ljc1IDU5Ljk5LDYzLjc1IDQwLjAxLDYzLjc1IDMzLjgzLDQ0Ljc1IiBmaWxsPSIjZTVhOTIwIiBzdHJva2U9IiM4YTVkMDgiIHN0cm9rZS13aWR0aD0iMS4yIi8+PHRleHQgeD0iNTAiIHk9IjU4LjUiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtZmFtaWx5PSJHZW9yZ2lhLHNlcmlmIiBmb250LXdlaWdodD0iOTAwIiBmb250LXNpemU9IjI0IiBmaWxsPSIjNWEzYTAwIiBvcGFjaXR5PSIuNTUiPlk8L3RleHQ+PHRleHQgeD0iNDkuMiIgeT0iNTcuNSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9Ikdlb3JnaWEsc2VyaWYiIGZvbnQtd2VpZ2h0PSI5MDAiIGZvbnQtc2l6ZT0iMjQiIGZpbGw9InVybCgjeXMpIiBzdHJva2U9IiM3YTUyMDUiIHN0cm9rZS13aWR0aD0iLjYiPlk8L3RleHQ+PGVsbGlwc2UgY3g9IjM2IiBjeT0iMjciIHJ4PSIxNCIgcnk9IjYiIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii4yMiIgdHJhbnNmb3JtPSJyb3RhdGUoLTMwIDM2IDI3KSIvPjwvc3ZnPg==) center/contain no-repeat;filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))}'
    + '.sh-cap.sk-mint em{background:#ccfbf1;color:#134e4a}.sh-cap.sk-pink em{background:#fce7f3;color:#831843}.sh-cap.sk-lav em{background:#ede9fe;color:#4c1d95}.sh-cap.sk-sky em{background:#e0f2fe;color:#0c4a6e}.sh-cap.sk-paper em{background:#efe7d6;color:#2a2218}.sh-cap.sk-sticky em{background:#fef08a;color:#3f3a0a}.sh-cap.sk-hand em{background:#fffdf5;color:#1e3a8a}.sh-cap.sk-chalk em{background:#1f3b2c;color:#f0fdf4}.sh-cap.sk-glass em{background:rgba(255,255,255,.18);color:#fff}.sh-cap.sk-wood em{background:#7c4a21;color:#fff3e0}.sh-cap.sk-carbon em{background:#1c1c1c;color:#e5e5e5}.sh-cap.sk-marble em{background:#f5f5f4;color:#292524}.sh-cap.sk-team em{background:#e5484d;color:#fff}.sh-cap.sk-team2 em{background:#0f1522;color:#fff}.sh-cap.sk-pixel em{background:#10142a;color:#a5b4fc}.sh-cap.sk-retro em{background:#f59e0b;color:#1c1100}.sh-cap.sk-lcd em{background:#9ca86b;color:#1a2010}.sh-cap.sk-crt em{background:#041208;color:#86efac}.sh-cap.sk-term em{background:#020a04;color:#22c55e}.sh-cap.sk-ticker em{background:#0b3a8c;color:#fff}.sh-cap.sk-card em{background:#facc15;color:#1a1400}.sh-cap.sk-pitch em{background:#15803d;color:#fff}.sh-cap.sk-var em{background:#111827;color:#fff}.sh-cap.sk-sakura em{background:#fbcfe8;color:#831843}.sh-cap.sk-summer em{background:#22d3ee;color:#083344}.sh-cap.sk-autumn em{background:#c2410c;color:#fff7ed}.sh-cap.sk-winter em{background:#e0f2fe;color:#0c4a6e}.sh-cap.sk-spooky em{background:#1c0f2e;color:#fb923c}.sh-cap.sk-xmas em{background:#b91c1c;color:#fff}.sh-cap.sk-ruby em{background:#9f1239;color:#ffe4e6}.sh-cap.sk-sapph em{background:#1e3a8a;color:#dbeafe}.sh-cap.sk-emer em{background:#065f46;color:#d1fae5}.sh-cap.sk-fire em{background:#c2410c;color:#fff5cc}.sh-cap.sk-ice em{background:#bae6fd;color:#0c4a6e}.sh-cap.sk-galaxy em{background:#1e1b4b;color:#f0abfc}.sh-cap.sk-rainbow em{background:linear-gradient(90deg,#fca5a5,#fde68a,#86efac,#93c5fd,#d8b4fe);color:#1f2937}.sh-cap.sk-diamond em{background:linear-gradient(135deg,#e0f2fe,#fff,#c7d2fe);color:#1e293b}.sh-cap.sk-team2 em{border-left:3px solid #e5484d}.sh-cap.sk-term em,.sh-cap.sk-lcd em,.sh-cap.sk-pixel em,.sh-cap.sk-crt em{font-family:ui-monospace,Consolas,monospace}.sh-cap.sk-hand em{font-style:italic}.sh-cap.sk-ruby em,.sh-cap.sk-sapph em,.sh-cap.sk-emer em,.sh-cap.sk-diamond em,.sh-cap.sk-galaxy em{box-shadow:0 0 10px rgba(255,255,255,.25)}'
    + 'body.ysk-chat-paper .mtc-live.full .card.fc{background:#efe7d6;border-color:#c9bba0;box-shadow:inset 0 0 30px rgba(120,90,40,.15)}body.ysk-chat-paper .mtc-live.full .card.fc .fc-t{color:#2a2218}body.ysk-chat-paper .mtc-live.full .card.fc .fc-ttl{color:#a8987a}body.ysk-chat-paper .mtc-live.full .card.fc .fc-tabs button.on{color:#a8987a;box-shadow:inset 0 -2px 0 #a8987a}.sh-chat.ysk-chat-paper{background:#efe7d6;border-color:#a8987a}.sh-chat.ysk-chat-paper i{background:#a8987a}body.ysk-chat-mint .mtc-live.full .card.fc{background:linear-gradient(180deg,#0d2a26,#0a1c1a);border-color:#2dd4bf;box-shadow:0 0 16px rgba(45,212,191,.25)}body.ysk-chat-mint .mtc-live.full .card.fc .fc-t{color:#d1fae5}body.ysk-chat-mint .mtc-live.full .card.fc .fc-ttl{color:#2dd4bf}body.ysk-chat-mint .mtc-live.full .card.fc .fc-tabs button.on{color:#2dd4bf;box-shadow:inset 0 -2px 0 #2dd4bf}.sh-chat.ysk-chat-mint{background:#0d2a26;border-color:#2dd4bf}.sh-chat.ysk-chat-mint i{background:#2dd4bf}body.ysk-chat-sunset .mtc-live.full .card.fc{background:linear-gradient(180deg,#3a1630,#2a0f1f 40%,#1a0b14);border-color:#fb7185;box-shadow:0 0 18px rgba(251,113,133,.25)}body.ysk-chat-sunset .mtc-live.full .card.fc .fc-t{color:#ffe4e6}body.ysk-chat-sunset .mtc-live.full .card.fc .fc-ttl{color:#fb7185}body.ysk-chat-sunset .mtc-live.full .card.fc .fc-tabs button.on{color:#fb7185;box-shadow:inset 0 -2px 0 #fb7185}.sh-chat.ysk-chat-sunset{background:#3a1630;border-color:#fb7185}.sh-chat.ysk-chat-sunset i{background:#fb7185}body.ysk-chat-pixel .mtc-live.full .card.fc{background:#10142a;border:3px solid #6366f1;border-radius:0;box-shadow:4px 4px 0 #312e81}body.ysk-chat-pixel .mtc-live.full .card.fc .fc-t{color:#e0e7ff;font-family:ui-monospace,Consolas,monospace}body.ysk-chat-pixel .mtc-live.full .card.fc .fc-ttl{color:#6366f1}body.ysk-chat-pixel .mtc-live.full .card.fc .fc-tabs button.on{color:#6366f1;box-shadow:inset 0 -2px 0 #6366f1}.sh-chat.ysk-chat-pixel{background:#10142a;border-color:#6366f1}.sh-chat.ysk-chat-pixel i{background:#6366f1}body.ysk-chat-ice .mtc-live.full .card.fc{background:linear-gradient(180deg,rgba(186,230,253,.12),rgba(14,30,48,.9));border-color:#7dd3fc;box-shadow:inset 0 0 24px rgba(125,211,252,.18),0 0 14px rgba(125,211,252,.25)}body.ysk-chat-ice .mtc-live.full .card.fc .fc-t{color:#e0f2fe}body.ysk-chat-ice .mtc-live.full .card.fc .fc-ttl{color:#7dd3fc}body.ysk-chat-ice .mtc-live.full .card.fc .fc-tabs button.on{color:#7dd3fc;box-shadow:inset 0 -2px 0 #7dd3fc}.sh-chat.ysk-chat-ice{background:#13283c;border-color:#7dd3fc}.sh-chat.ysk-chat-ice i{background:#7dd3fc}body.ysk-chat-stadium .mtc-live.full .card.fc{background:#050805;border:2px solid #3f3f12;background-image:radial-gradient(rgba(255,207,63,.07) 1px,transparent 1.5px);background-size:4px 4px}body.ysk-chat-stadium .mtc-live.full .card.fc .fc-t{color:#ffe08a;font-family:ui-monospace,Consolas,monospace;text-shadow:0 0 4px rgba(255,180,0,.5)}body.ysk-chat-stadium .mtc-live.full .card.fc .fc-ttl{color:#ffcf3f}body.ysk-chat-stadium .mtc-live.full .card.fc .fc-tabs button.on{color:#ffcf3f;box-shadow:inset 0 -2px 0 #ffcf3f}.sh-chat.ysk-chat-stadium{background:#050805;border-color:#ffcf3f}.sh-chat.ysk-chat-stadium i{background:#ffcf3f}body.ysk-chat-royal .mtc-live.full .card.fc{background:linear-gradient(160deg,#2a1240,#150a24 60%);border:1px solid #c084fc;box-shadow:0 0 0 1px rgba(192,132,252,.25) inset,0 0 24px rgba(192,132,252,.25)}body.ysk-chat-royal .mtc-live.full .card.fc .fc-t{color:#f3e8ff}body.ysk-chat-royal .mtc-live.full .card.fc .fc-ttl{color:#c084fc}body.ysk-chat-royal .mtc-live.full .card.fc .fc-tabs button.on{color:#c084fc;box-shadow:inset 0 -2px 0 #c084fc}.sh-chat.ysk-chat-royal{background:#2a1240;border-color:#c084fc}.sh-chat.ysk-chat-royal i{background:#c084fc}body.ysk-chat-matrix .mtc-live.full .card.fc{background:#020a04;border-color:#16a34a;background-image:linear-gradient(rgba(34,197,94,.06) 50%,transparent 50%);background-size:100% 4px;box-shadow:0 0 18px rgba(34,197,94,.3)}body.ysk-chat-matrix .mtc-live.full .card.fc .fc-t{color:#86efac;font-family:ui-monospace,Consolas,monospace;text-shadow:0 0 5px rgba(34,197,94,.6)}body.ysk-chat-matrix .mtc-live.full .card.fc .fc-ttl{color:#22c55e}body.ysk-chat-matrix .mtc-live.full .card.fc .fc-tabs button.on{color:#22c55e;box-shadow:inset 0 -2px 0 #22c55e}.sh-chat.ysk-chat-matrix{background:#020a04;border-color:#22c55e}.sh-chat.ysk-chat-matrix i{background:#22c55e}body.ysk-chat-paper .mtc-live.full .card.fc .fc-n{filter:brightness(.55) saturate(1.4)}'
    + '.fc-hd .fc-live{flex:none}.fc-bo{flex:none;font-size:10px;font-weight:900;padding:1px 7px;border-radius:999px;background:linear-gradient(90deg,var(--uic1_14_2, #ff5a4d),var(--uic2_15_2, #f59e0b));color:#fff;white-space:nowrap;animation:yskPop .6s ease-out both}'
    + 'body.ysk-nick-glow .fc-n[class*="t-"],.ysk-nick-glow.sh-nk .fc-n{text-shadow:0 0 8px currentColor}'
    + 'body.ysk-nick-gold .fc-n[class*="t-"],.ysk-nick-gold.sh-nk .fc-n{background:linear-gradient(90deg,#fff3b0,#f5c542 45%,#b8860b);-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 0 3px rgba(245,197,66,.5))}'
    + 'body.ysk-nick-fire .fc-n[class*="t-"],.ysk-nick-fire.sh-nk .fc-n{color:#ffd166!important;text-shadow:0 0 4px #ff7a00,0 -2px 8px #ff3b00}'
    + 'body.ysk-nick-ice .fc-n[class*="t-"],.ysk-nick-ice.sh-nk .fc-n{color:#e0f7ff!important;text-shadow:0 0 6px #7dd3fc,0 0 12px #38bdf8}'
    + 'body.ysk-nick-rainbow .fc-n[class*="t-"],.ysk-nick-rainbow.sh-nk .fc-n{background:linear-gradient(90deg,#ff5a6a,#fbbf24,#4ade80,#60a5fa,#c084fc,#ff5a6a);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;animation:yskDia 3s linear infinite}'
    + 'body.ysk-nick-galaxy .fc-n[class*="t-"],.ysk-nick-galaxy.sh-nk .fc-n{background:linear-gradient(90deg,#a78bfa,#f0abfc,#67e8f9,#a78bfa);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent!important;filter:drop-shadow(0 0 5px rgba(167,139,250,.8));animation:yskDia 4s linear infinite}'
    + '.sh-nk{display:grid;place-items:center;height:52px;border-radius:10px;background:var(--uin8, #0f1522);font-size:12.5px}.sh-nk .fc-n{color:hsl(150 72% 66%);font-weight:800}'
    + 'body.ysw-flag .mtc-live.full .card.fc .fc-body::before{content:var(--ysk-flag);display:block;margin:6px 10px 2px;padding:5px 10px;text-align:center;font-weight:900;font-size:13px;letter-spacing:.04em;border-radius:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + 'body.ysk-flag-cloth .mtc-live.full .card.fc .fc-body::before,.sh-fl.ysk-flag-cloth b{background:repeating-linear-gradient(90deg,#b91c1c 0 18px,#991b1b 18px 36px);color:#fff;box-shadow:0 3px 0 rgba(0,0,0,.35);border:1px dashed rgba(255,255,255,.35)}'
    + 'body.ysk-flag-led .mtc-live.full .card.fc .fc-body::before,.sh-fl.ysk-flag-led b{background:#050805;color:#ffcf3f;font-family:ui-monospace,Consolas,monospace;text-shadow:0 0 6px #ffb400;background-image:radial-gradient(rgba(255,207,63,.12) 1px,transparent 1.5px);background-size:4px 4px;border:1px solid #2a2a10}'
    + 'body.ysk-flag-fire .mtc-live.full .card.fc .fc-body::before,.sh-fl.ysk-flag-fire b{background:linear-gradient(0deg,#7a1500,#c21500 40%,#ff7a00);color:#fff5cc;text-shadow:0 0 8px #ff9a00;box-shadow:0 0 14px rgba(255,90,0,.45)}'
    + 'body.ysk-flag-gold .mtc-live.full .card.fc .fc-body::before,.sh-fl.ysk-flag-gold b{background:linear-gradient(110deg,#7a5205,#f5c542 30%,#fff3b0 45%,#f5c542 60%,#7a5205);background-size:200% 100%;color:#3a2600;animation:yskDia 4s linear infinite;box-shadow:0 0 16px rgba(245,197,66,.45)}'
    + '.sh-fl{display:grid;place-items:center;height:52px;border-radius:10px;background:var(--uin8, #0f1522);padding:0 6px}.sh-fl b{display:block;max-width:100%;padding:4px 8px;border-radius:5px;font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sh-fl.ysk-flag-none b{color:#64748b}'
    + '.fc-al.don{animation-duration:var(--ald,7s)}.fc-al .ybig{width:38px;height:38px;flex:none;margin:0;filter:drop-shadow(0 4px 8px rgba(0,0,0,.55));animation:ySpin 2.4s ease-in-out infinite}.fc-al small{display:block;font-size:9.5px;font-weight:900;letter-spacing:.14em;color:var(--uic3_19_1, #ffe9a8)}.fc-al>u{text-decoration:none;position:absolute;pointer-events:none}.fc-al>div{position:relative;z-index:1}'
    + '.fc-al.yt1{padding:5px 10px;gap:6px;background:linear-gradient(90deg,rgba(var(--uic3_17_2r, 251, 191, 36), .16),rgba(var(--uic3_17_2r, 251, 191, 36), .05));border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .35);box-shadow:none;align-items:center}.fc-al.yt1::before,.fc-al.yt1::after{display:none}.fc-al.yt1 b{display:inline;font-size:12px}.fc-al.yt1 em{display:inline;margin-left:auto;font-size:13px}'
    + '.fc-al.yt2{background:linear-gradient(135deg,var(--uin9, #1f1a0c),var(--uin7, #141008));border-color:var(--uic3_12_1, #a7801f)}.fc-al.yt2::before{display:none}'
    + '.fc-al.yt3{background:linear-gradient(135deg,var(--uin10, #2a1f06),var(--uin6, #110c03));border-color:var(--uic3_15_1, #e0a82e);box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 20px rgba(var(--uic3_16_1r, 240, 180, 41), .3);min-height:74px}.fc-al.yt3 .ybig{width:46px;height:46px}.fc-al.yt3 em{font-size:19px}'
    + '.fc-al .yrn{inset:0;overflow:hidden;border-radius:inherit}.fc-al .yrn .ycn{position:absolute;top:-24px;width:16px;height:16px;animation:yRain 1.6s linear infinite}'
    + '.fc-al.yt4{background:linear-gradient(135deg,var(--uin12, #3b2a06),var(--uin8, #1a1203) 55%,var(--uin12, #3b2a06));border:2px solid var(--uic3_17_1, #f5c542);box-shadow:0 0 28px rgba(var(--uic3_17_1r, 245, 197, 66), .5),inset 0 0 22px rgba(var(--uic3_17_1r, 245, 197, 66), .15);min-height:92px;overflow:hidden}.fc-al.yt4 .ybig{width:56px;height:56px}.fc-al.yt4 em{font-size:23px;text-shadow:0 0 12px rgba(var(--uic3_17_2r, 251, 191, 36), .7)}.fc-al.yt4 b{color:var(--uin39, #fff6d6)}'
    + '.fc-al .ysh{inset:0;background:linear-gradient(110deg,transparent 30%,rgba(var(--uic3_19_0r, 255, 240, 180), .4) 45%,transparent 60%) -200% 0/200% 100% no-repeat;animation:yShine 2.2s ease-in-out infinite}'
    + '.fc-al.yt5{bottom:8px;flex-direction:column;justify-content:center;text-align:center;gap:4px;background:radial-gradient(ellipse at 50% 35%,var(--uic3_9_1, #6b4a08),var(--uin10, #2a1c03) 60%,var(--uin6, #120c02));border:2px solid var(--uic3_18_1, #ffd76a);box-shadow:0 0 40px rgba(var(--uic3_18_1r, 255, 215, 106), .6),inset 0 0 30px rgba(var(--uic3_18_1r, 255, 215, 106), .25);overflow:hidden}.fc-al.yt5 .ybig{width:84px;height:84px}.fc-al.yt5 small{letter-spacing:.32em;font-size:11px}.fc-al.yt5 b{font-size:15px;color:var(--uin39, #fff6d6)}.fc-al.yt5 em{font-size:30px;text-shadow:0 0 16px rgba(var(--uic3_17_1r, 255, 200, 60), .9)}.fc-al.yt5 .yrn .ycn{width:20px;height:20px}'
    + '.fc-al .yry{inset:-60%;background:repeating-conic-gradient(from 0deg,rgba(var(--uic3_19_1r, 255, 230, 150), .16) 0 8deg,transparent 8deg 22deg);animation:yRays 14s linear infinite}.fc-al .ycr{position:relative!important;z-index:1;font-size:26px;margin-bottom:-12px;animation:yskPop .7s ease-out both}'
    + '.ovf-al .fc-al.yt5{min-height:190px}.ovf-al .fc-al .ybig{margin:0 auto}'
    + '@keyframes ySpin{0%,100%{transform:rotateY(0)}50%{transform:rotateY(180deg)}}@keyframes yRain{to{transform:translateY(240px) rotate(260deg)}}@keyframes yShine{to{background-position:200% 0}}@keyframes yRays{to{transform:rotate(360deg)}}'
    + '.fc-ttl2{display:inline-flex;align-items:center;gap:3px;font-size:11px;font-weight:900;padding:1px 8px;border-radius:999px;background:rgba(var(--uic3_17_2r, 251, 191, 36), .14);color:var(--uic3_18_1, #fde68a);border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .4);white-space:nowrap}'
    + '.fc-shopb{margin-left:auto;display:inline-flex;align-items:center;gap:5px;border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .45);background:rgba(var(--uic3_17_2r, 251, 191, 36), .1);color:var(--uic3_18_1, #fde68a);border-radius:999px;padding:2px 10px;font:inherit;font-size:11.5px;font-weight:800;cursor:pointer;white-space:nowrap}.fc-shopb:hover{background:rgba(var(--uic3_17_2r, 251, 191, 36), .2)}'
    // ── skins, only on the 경기 중 screen (L = .mtc-live.full) ──
    + (function () { var L = '.mtc-live.full', r = '';
      // chat window
      r += 'body.ysk-chat-glass ' + L + ' .card.fc{background:rgba(255,255,255,.045);border-color:rgba(255,255,255,.18);backdrop-filter:blur(8px);box-shadow:0 10px 30px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.08)}';
      r += 'body.ysk-chat-neon ' + L + ' .card.fc{background:linear-gradient(180deg,var(--uin6, #0d0a1c),var(--uin7, #0a0f1c));border:1px solid var(--uic0_14_2, #ff3dbd);box-shadow:0 0 14px rgba(var(--uic0_14_2r, 255, 61, 189), .55),0 0 34px rgba(var(--uic7_17_1r, 0, 229, 255), .18),inset 0 0 18px rgba(var(--uic7_17_1r, 0, 229, 255), .08)}body.ysk-chat-neon ' + L + ' .card.fc .fc-ttl{color:var(--uic11_15_2, #ff7ad9);text-shadow:0 0 8px var(--uic0_14_2, #ff3dbd)}body.ysk-chat-neon ' + L + ' .card.fc .fc-tabs button.on{color:var(--uic7_17_1, #00e5ff);box-shadow:inset 0 -2px 0 var(--uic7_17_1, #00e5ff)}';
      r += 'body.ysk-chat-crt ' + L + ' .card.fc{background:var(--uin7, #041208);border-color:var(--uic5_10_1, #1f7a3a);box-shadow:inset 0 0 40px rgba(var(--uic5_18_2r, 57, 255, 122), .08)}body.ysk-chat-crt ' + L + ' .card.fc .fc-body{background:repeating-linear-gradient(0deg,rgba(0,0,0,.28) 0 1px,transparent 1px 3px)}body.ysk-chat-crt ' + L + ' .card.fc .fc-t{color:var(--uic5_19_1, #b9ffcf);font-family:ui-monospace,Consolas,monospace;text-shadow:0 0 4px rgba(var(--uic5_18_2r, 57, 255, 122), .45)}body.ysk-chat-crt ' + L + ' .card.fc .fc-ttl{color:var(--uic5_18_2, #39ff7a);font-family:ui-monospace,Consolas,monospace}';
      r += 'body.ysk-chat-gold ' + L + ' .card.fc{background:linear-gradient(160deg,var(--uin9, #21180a),var(--uin6, #0f0c06) 60%);border:1px solid var(--uic3_17_2, #fbbf24);box-shadow:0 0 0 1px rgba(var(--uic3_17_2r, 251, 191, 36), .25) inset,0 0 24px rgba(var(--uic3_17_2r, 251, 191, 36), .18)}body.ysk-chat-gold ' + L + ' .card.fc .fc-ttl{background:linear-gradient(90deg,var(--uic3_18_1, #fde68a),var(--uic2_15_2, #f59e0b));-webkit-background-clip:text;background-clip:text;color:transparent}';
      // scoreboard frame
      r += 'body.ysk-sb-gold ' + L + ' .mtc-sb{box-shadow:0 0 0 2px var(--uic3_17_2, #fbbf24),0 0 0 5px rgba(var(--uic3_17_2r, 251, 191, 36), .25),0 0 26px rgba(var(--uic3_17_2r, 251, 191, 36), .35)!important}';
      r += 'body.ysk-sb-neon ' + L + ' .mtc-sb{box-shadow:0 0 0 2px var(--uic7_17_1, #00e5ff),0 0 16px rgba(var(--uic7_17_1r, 0, 229, 255), .7),0 0 38px rgba(var(--uic0_14_2r, 255, 61, 189), .45)!important;animation:yskNeon 2.4s ease-in-out infinite}';
      r += 'body.ysk-sb-carbon ' + L + ' .mtc-sb{box-shadow:0 0 0 3px var(--uin9, #1b1d22),0 0 0 4px var(--uin15, #3a3e48),0 10px 26px rgba(0,0,0,.5)!important}body.ysk-sb-carbon ' + L + ' .mtc-sb::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:0;opacity:.22;background:repeating-linear-gradient(45deg,#000 0 3px,var(--uin12, #2a2d35) 3px 6px)}';
      r += 'body.ysk-sb-holo ' + L + ' .mtc-sb{box-shadow:0 0 0 2px rgba(255,255,255,.55),0 0 24px rgba(var(--uic10_13_2r, 160, 120, 255), .45)!important}body.ysk-sb-holo ' + L + ' .mtc-sb::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:6;mix-blend-mode:overlay;background:linear-gradient(115deg,transparent 20%,rgba(var(--uic0_13_2r, 255, 0, 170), .35) 35%,rgba(var(--uic7_17_1r, 0, 229, 255), .35) 50%,rgba(var(--uic4_19_2r, 255, 240, 0), .3) 65%,transparent 80%) 0 0/250% 100%;animation:yskHolo 4s linear infinite}';
      // 2D pitch
      r += 'body.ysk-pitch-check ' + L + ' .ypt-stripe{fill:var(--uic5_10_1, #2f7a3e)}body.ysk-pitch-check ' + L + ' .ypt-stripe.o{fill:var(--uic5_10_1, #2f7a3e)}body.ysk-pitch-check ' + L + ' .ypt-field{background:repeating-conic-gradient(var(--uic5_10_1, #2c733a) 0 25%,var(--uic5_11_1, #33844a) 0 50%) 0 0/12.5% 20%}body.ysk-pitch-check ' + L + ' .ypt-stripe{fill-opacity:0}';
      r += 'body.ysk-pitch-night ' + L + ' .ypt-stripe{fill:var(--uic5_6_0, #163d22)}body.ysk-pitch-night ' + L + ' .ypt-stripe.o{fill:var(--uic5_6_0, #123519)}body.ysk-pitch-night ' + L + ' .ypt-ln{stroke:rgba(var(--uin39r, 230, 255, 240), .85)}body.ysk-pitch-night ' + L + ' .ypt-field{position:relative}body.ysk-pitch-night ' + L + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:radial-gradient(circle at 0 0,rgba(var(--uin40r, 255, 255, 220), .35),transparent 38%),radial-gradient(circle at 100% 0,rgba(var(--uin40r, 255, 255, 220), .35),transparent 38%),radial-gradient(circle at 0 100%,rgba(var(--uin40r, 255, 255, 220), .22),transparent 34%),radial-gradient(circle at 100% 100%,rgba(var(--uin40r, 255, 255, 220), .22),transparent 34%);mix-blend-mode:screen}';
      r += 'body.ysk-pitch-chalk ' + L + ' .ypt-stripe,body.ysk-pitch-chalk ' + L + ' .ypt-stripe.o{fill:var(--uin13, #263a32)}body.ysk-pitch-chalk ' + L + ' .ypt-ln{stroke:rgba(var(--uin38r, 240, 240, 230), .8);stroke-dasharray:7 3}body.ysk-pitch-chalk ' + L + ' .ypt-field{filter:saturate(.7) contrast(1.05);box-shadow:inset 0 0 0 6px var(--uic2_9_0, #6b4a2b),0 6px 18px rgba(0,0,0,.3)!important}';
      // ratings
      var RT = { neon: ['#00d68f', '#7cff4f', '#ffb020', '#ff3d6e', '#06120c'], pastel: ['#7dd3a8', '#b8d98a', '#f5c98a', '#f2a1a1', '#1d2430'], mono: ['#fbbf24', '#e5e7eb', '#6b7280', '#1f2937', null], heat: ['#ff2d00', '#ff8a00', '#ffd000', '#3b82f6', '#160b05'] };
      Object.keys(RT).forEach(function (k) { var c = RT[k], ink = c[4] || '#111', sel = function (cls) { return 'body.ysk-rt-' + k + ' ' + L + ' .mtc-man .rt.' + cls + ',.sh-rts.ysk-rt-' + k + ' b.' + cls; };
        r += sel('hi') + '{background:' + c[0] + ';color:' + ink + (k === 'neon' ? ';box-shadow:0 0 8px ' + c[0] : '') + '}' + sel('mid') + '{background:' + c[1] + ';color:' + ink + '}' + sel('lo') + '{background:' + c[2] + ';color:' + (k === 'mono' ? '#fff' : ink) + '}' + sel('bad') + '{background:' + c[3] + ';color:' + (k === 'heat' || k === 'mono' ? '#fff' : ink) + '}'; });
      r += 'body.ysk-rt-mono ' + L + ' .mtc-man .rt.hi,.sh-rts.ysk-rt-mono b.hi{color:#1a1205;box-shadow:inset 0 0 0 1px #fff3}';
      // MVP crown
      r += 'body.ysk-crown ' + L + ' .mtc-man.ysk-mvp{background:linear-gradient(90deg,rgba(251,191,36,.16),transparent 70%);box-shadow:inset 3px 0 0 #fbbf24}body.ysk-crown ' + L + ' .mtc-man.ysk-mvp .rt{position:relative;overflow:visible;box-shadow:0 0 0 2px #fbbf24,0 0 12px rgba(251,191,36,.7)}body.ysk-crown ' + L + ' .mtc-man.ysk-mvp .rt::after{content:"👑";position:absolute;top:-14px;left:50%;transform:translateX(-50%) rotate(-8deg);font-size:15px;line-height:1;z-index:2;animation:yskBob 3s ease-in-out infinite}';
      // match-flow charts
      var FL = { neon: ['#ff3dbd', '#00e5ff', 1], sunset: ['#ff7a18', '#7c3aed', 0], ice: ['#38bdf8', '#e0f2fe', 0], mono: ['#f3f4f6', '#6b7280', 0] };
      Object.keys(FL).forEach(function (k) { var c = FL[k], P = function (s) { return 'body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) ' + s + ',.sh-flow.ysk-flow-' + k + ' ' + s; };
        r += P('.ln.us') + '{stroke:' + c[0] + (c[2] ? ';filter:drop-shadow(0 0 3px ' + c[0] + ')' : '') + '}' + P('.ln.them') + '{stroke:' + c[1] + (c[2] ? ';filter:drop-shadow(0 0 3px ' + c[1] + ')' : '') + '}'
          + 'body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .su0,body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .su1{stop-color:' + c[0] + '}body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .st0,body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .st1{stop-color:' + c[1] + '}'
          + 'body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mpc-c .up i{background:' + c[0] + '}body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mpc-c .dn i{background:' + c[1] + '}body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mxg-h .us,body.ysk-flow-' + k + ' :is(.mtc-live.full,#sbSlim) .mfl-side .us{color:' + c[0] + '}'; });
      r += 'body.ysk-flow-sunset :is(.mtc-live.full,#sbSlim) .mpc-c .up i{background:linear-gradient(0deg,var(--uic2_14_2, #ff7a18),var(--uic3_18_2, #ffd23f))}body.ysk-flow-neon :is(.mtc-live.full,#sbSlim) .mfl-plot{background-image:linear-gradient(rgba(var(--uic7_17_1r, 0, 229, 255), .05) 1px,transparent 1px);background-size:100% 20%}';
      // donation alert in the chat card
      r += 'body.ysk-alert-pop ' + L + ' .fc-al{overflow:visible}body.ysk-alert-pop ' + L + ' .fc-al::after,.sh-al.ysk-alert-pop::after{content:"🎉";position:absolute;right:10px;top:-14px;font-size:22px;animation:yskPop .7s ease-out both}body.ysk-alert-pop ' + L + ' .fc-al::before{content:"";position:absolute;inset:-6px;pointer-events:none;background:radial-gradient(circle,var(--uic3_17_2, #fbbf24) 0 2px,transparent 3px) 0 0/22px 22px,radial-gradient(circle,var(--uic1_13_2, #e5484d) 0 2px,transparent 3px) 11px 11px/22px 22px;animation:yskConf 1.4s ease-out both}';
      r += 'body.ysk-alert-super ' + L + ' .fc-al{background:linear-gradient(135deg,var(--uic2_15_2, #f59e0b),var(--uic2_11_1, #b45309))!important;border-color:var(--uic3_18_1, #fde68a)!important;color:var(--uin8, #1a1205);box-shadow:0 8px 24px rgba(0,0,0,.45),0 0 28px rgba(var(--uic3_17_2r, 251, 191, 36), .55)!important}body.ysk-alert-super ' + L + ' .fc-al b,body.ysk-alert-super ' + L + ' .fc-al em,body.ysk-alert-super ' + L + ' .fc-al span{color:var(--uin8, #1a1205)!important}.sh-al.ysk-alert-super{background:linear-gradient(135deg,#f59e0b,#b45309);color:#1a1205}';
      r += 'body.ysk-alert-retro ' + L + ' .fc-al{background:var(--uic9_6_0, #1d2b53)!important;border:2px solid var(--uic3_19_2, #ffec27)!important;border-radius:0!important;box-shadow:4px 4px 0 var(--uic1_13_2, #ff004d)!important;font-family:ui-monospace,Consolas,monospace}body.ysk-alert-retro ' + L + ' .fc-al em{color:var(--uic3_19_2, #ffec27)!important}.sh-al.ysk-alert-retro{background:#1d2b53;border:2px solid #ffec27;border-radius:0;color:#ffec27;font-family:ui-monospace,Consolas,monospace}';
      // samples share the classes: pitch / goal / sb previews
      r += '.sh-pitch.ysk-pitch-check{background:repeating-conic-gradient(#2c733a 0 25%,#33844a 0 50%) 0 0/25% 50%}.sh-pitch.ysk-pitch-check i{background:transparent!important}.sh-pitch.ysk-pitch-night{background:#163d22;box-shadow:inset 8px 6px 14px rgba(255,255,220,.35),inset -8px 6px 14px rgba(255,255,220,.35)}.sh-pitch.ysk-pitch-night i:nth-child(odd){background:#123519}.sh-pitch.ysk-pitch-chalk{background:#263a32;box-shadow:inset 0 0 0 3px #6b4a2b}.sh-pitch.ysk-pitch-chalk i{background:transparent!important}.sh-pitch.ysk-pitch-chalk u,.sh-pitch.ysk-pitch-chalk u::after{border-style:dashed}';
      r += '.sh-sb.ysk-sb-gold{box-shadow:inset 0 0 0 2px #fbbf24}.sh-sb.ysk-sb-neon{box-shadow:inset 0 0 0 2px #00e5ff,inset 0 0 10px #ff3dbd}.sh-sb.ysk-sb-carbon{background:repeating-linear-gradient(45deg,#111 0 3px,#24272e 3px 6px);border-color:#3a3e48}.sh-sb.ysk-sb-holo{background:linear-gradient(115deg,#1a1630,#3b1d4a 35%,#0f3a4a 60%,#3a3510)}';
      return r; })()
    + '@keyframes yskEmb{from{background-position:0 34px}to{background-position:0 -34px}}@keyframes yskSpin{to{transform:rotate(360deg)}}@keyframes yskBlink{50%{opacity:.35}}@keyframes yskNeon{50%{box-shadow:0 0 0 2px var(--uic0_14_2, #ff3dbd),0 0 20px rgba(var(--uic0_14_2r, 255, 61, 189), .7),0 0 40px rgba(var(--uic7_17_1r, 0, 229, 255), .45)}}'
    + '@keyframes yskHolo{to{background-position:-250% 0}}@keyframes yskBob{50%{transform:translateX(-50%) translateY(-2px) rotate(6deg)}}@keyframes yskPop{0%{transform:scale(.2) rotate(-30deg);opacity:0}60%{transform:scale(1.3) rotate(10deg);opacity:1}100%{transform:scale(1)}}@keyframes yskConf{0%{opacity:0;transform:scale(.6)}30%{opacity:1}100%{opacity:0;transform:scale(1.25) translateY(-10px)}}';

  (function () { if (document.getElementById('ysk-css')) return; var st = document.createElement('style'); st.id = 'ysk-css'; st.textContent = SH_CSS; document.head.appendChild(st); })();
  // v2: the bigger shop (wide drawer with a category rail, rarity colours, filters, wish list) and the new skins
  // the 경기 중 screen: a gift is a band over the top of the chat, never a cover over all of it (the panel over FM keeps the big show)
  var AL_MAIN_CSS = '[data-fc] .fc-al{top:6px;left:8px;right:8px;padding:6px 10px;gap:8px}'
    + '[data-fc] .fc-al.yt3,[data-fc] .fc-al.yt4,[data-fc] .fc-al.yt5,[data-fc] .fc-al.ach{bottom:auto;min-height:0;max-height:78px;flex-direction:row;justify-content:flex-start;text-align:left;gap:10px;padding:8px 12px}'
    + '[data-fc] .fc-al .ybig,[data-fc] .fc-al.yt3 .ybig,[data-fc] .fc-al.yt4 .ybig,[data-fc] .fc-al.yt5 .ybig{width:40px;height:40px}'
    + '[data-fc] .fc-al.yt3 em,[data-fc] .fc-al.yt4 em,[data-fc] .fc-al.yt5 em{font-size:18px;display:inline;margin-left:6px}[data-fc] .fc-al.yt5 small{letter-spacing:.16em;font-size:9.5px}[data-fc] .fc-al.yt5 b,[data-fc] .fc-al.yt4 b{display:inline;font-size:13px}'
    + '[data-fc] .fc-al span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}[data-fc] .fc-al>div{min-width:0}[data-fc] .fc-al.yt5 .ycr{display:none}[data-fc] .fc-al .yrn .ycn{width:12px;height:12px}'
    + '[data-fc] .fc-al.ach .ach-md{width:40px;height:40px;font-size:21px}[data-fc] .fc-al.ach b{display:inline;font-size:13.5px}[data-fc] .fc-al.ach em{display:inline;margin-left:6px;font-size:13px}';
  var SH_CSS3 = '.yst-col{margin:8px 0 2px;padding:9px 10px;border-radius:11px;background:rgba(var(--uic3_18_1r, 255, 215, 106), .07);border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .22)}.yst-col>div{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:5px}.yst-col span{font-size:12px;font-weight:800;margin-right:2px}.yst-col span b{color:var(--uic3_18_1, #ffd76a)}'
    + '.yst-col i{font-style:normal;font-size:11px;font-weight:700;padding:2px 7px;border-radius:8px;background:rgba(255,255,255,.07);white-space:nowrap;max-width:190px;overflow:hidden;text-overflow:ellipsis}.yst-go{width:100%;margin-top:2px;padding:6px;border-radius:8px;border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .45);background:transparent;color:var(--uic3_18_1, #ffd76a);font:inherit;font-size:12px;font-weight:800;cursor:pointer}'
    + '.fcd-grid{display:flex;flex-wrap:wrap;gap:10px}.yach-card .sh-g.ach{margin:0}'
    + 'body.ysk-cframe-silver :is(.ycard,.yfc){box-shadow:0 0 0 2px #cfd6e2,0 0 10px rgba(207,214,226,.35)}body.ysk-cframe-holo :is(.ycard,.yfc){box-shadow:0 0 0 2px transparent,0 0 0 3px #a78bfa,0 0 14px rgba(56,189,248,.5),0 0 22px rgba(244,114,182,.3)}'
    + 'body.ysk-cframe-neon :is(.ycard,.yfc){box-shadow:0 0 0 2px #22d3ee,0 0 12px #22d3ee,0 0 24px rgba(34,211,238,.35)}body.ysk-cframe-gold :is(.ycard,.yfc){box-shadow:0 0 0 2px #f5c84b,0 0 0 4px rgba(120,80,10,.8),0 0 18px rgba(245,200,75,.5)}'
    + 'body.ysk-cframe-galaxy :is(.ycard,.yfc){box-shadow:0 0 0 2px #c4b5fd,0 0 16px rgba(139,92,246,.6),0 0 30px rgba(59,130,246,.35)}'
    + 'body.ysw-dbg:not(.ysk-dbg-base) #view-deck.on{border-radius:16px;padding:12px;background-size:cover}body.ysk-dbg-grass #view-deck.on{background:repeating-linear-gradient(90deg,rgba(34,120,60,.28) 0 60px,rgba(30,100,50,.18) 60px 120px)}'
    + 'body.ysk-dbg-tunnel #view-deck.on{background:radial-gradient(ellipse at 50% 0%,rgba(255,255,255,.14),transparent 55%),linear-gradient(180deg,#1b2333,#0b0f18)}body.ysk-dbg-night #view-deck.on{background:radial-gradient(circle at 15% 0%,rgba(255,240,200,.22),transparent 30%),radial-gradient(circle at 85% 0%,rgba(255,240,200,.22),transparent 30%),linear-gradient(180deg,#0b1a2e,#07210f)}'
    + 'body.ysk-dbg-tifo #view-deck.on{background:linear-gradient(135deg,rgba(var(--acc-rgb,37,99,235),.35),transparent 40%),repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 14px,transparent 14px 28px),#0d1222}body.ysk-dbg-gold #view-deck.on{background:radial-gradient(ellipse at 50% -10%,rgba(255,215,106,.35),transparent 60%),linear-gradient(180deg,#2a1d06,#0f0b04)}';
  var SH_CSS2 = '#ysk-settle{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;background:rgba(var(--uin5r, 5, 8, 16), .55);backdrop-filter:blur(3px)}'
    + '.yst-c{display:flex;flex-direction:column;max-height:94vh;width:min(420px,92vw);background:linear-gradient(160deg,var(--uin10, #1a2238),var(--uin8, #0e1322));border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .45);border-radius:18px;padding:18px 20px;color:var(--uin38, #e8ecf6);box-shadow:0 24px 60px rgba(0,0,0,.6);animation:ovIn .35s ease-out}'
    + '.yst-lines{flex:1 1 auto;min-height:0;overflow:auto}.yst-c>:is(.yst-t,.yst-w,.yst-b){flex:none}.pms-stw{height:100%}.pms-stw .yst-c{max-height:100%}'
    + '.yst-h small{display:block;color:var(--uic3_18_1, #ffd76a);font-weight:800;font-size:12px;letter-spacing:.04em}.yst-h b{display:block;font-size:19px;font-weight:900;margin:3px 0 12px}'
    + '.yst-r,.yst-t{display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:13.5px}.yst-r small{color:var(--uin27, #8b96b3);font-weight:600}'
    + '.yst-t{border:0;margin-top:4px;font-size:15px}.yst-t b{color:var(--uic3_18_1, #ffd76a);font-size:20px}.yst-w{text-align:right;color:var(--uin29, #9aa6c4);font-size:12px}.yst-w b.up{color:var(--uic5_16_2, #4ade80)}.yst-w b.dn{color:var(--uic1_14_2, #f87171)}'
    + '.yst-b{display:flex;gap:8px;margin-top:14px}.yst-b button{flex:1;padding:10px;border-radius:10px;font-weight:800;cursor:pointer;border:1px solid rgba(255,255,255,.15);background:var(--uin12, #1f2a44);color:var(--uin38, #e8ecf6)}.yst-b .primary{background:linear-gradient(90deg,var(--uic3_16_1, #f0b429),var(--uic2_13_1, #d97706));color:var(--uin9, #2a1a00);border:0}.yst-o{margin-left:6px;padding:1px 8px;border-radius:7px;font-size:11px;font-weight:800;cursor:pointer;border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .4);background:rgba(var(--uic3_18_1r, 255, 215, 106), .08);color:var(--uic3_18_1, #ffd76a)}'
    + ''
    + '.fc-mem{font-style:normal;display:inline-block;margin-left:5px;font-size:10px;font-weight:800;color:var(--uic3_18_1, #ffd76a);border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .5);border-radius:5px;padding:0 5px;vertical-align:1px}'
    + '.fc-m.sys.vote .fc-t{display:block;width:100%}.fc-vote{margin:4px 0;padding:10px;border-radius:11px;background:var(--uin7, #0d1222);border:1px solid var(--uic9_7_0, #2a3556)}.fv-h{display:flex;justify-content:space-between;font-weight:800;font-size:12.5px;margin-bottom:6px}.fv-h small{font-weight:500;color:var(--uin29, #9aa6ba)}'
    + '.fv-hh,.fv-r{display:grid;grid-template-columns:16px minmax(0,1fr) 38px 36px;gap:7px;align-items:center}.fv-hh{font-size:10px;color:var(--uin27, #8a94a8);margin-bottom:2px}.fv-r{margin-top:5px;font-size:12px}.fv-r i{font-style:normal;font-weight:900;color:var(--uin27, #8a94a8);text-align:center}.fv-r.top i{color:var(--uic3_18_1, #ffd76a)}'
    + '.fv-b{position:relative;height:22px;border-radius:6px;background:var(--uin9, #161d34);overflow:hidden}.fv-b u{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,var(--uic9_11_2, #2563eb),var(--uic8_14_1, #60a5fa))}.fv-r.top .fv-b u{background:linear-gradient(90deg,var(--uic2_11_1, #b45309),var(--uic3_16_1, #f0b429))}.fv-b span{position:relative;line-height:22px;padding-left:7px;font-weight:700;white-space:nowrap}'
    + '.fv-r em{font-style:normal;font-weight:900;text-align:right}.fv-rt{text-align:center;border-radius:5px;padding:1px 0;font-size:11.5px;color:#fff}.fv-rt.g{background:var(--uic5_11_1, #15803d)}.fv-rt.y{background:var(--uic3_14_1, #ca8a04)}.fv-rt.r{background:var(--uic1_10_2, #b91c1c)}html[data-theme="light"] #main .fc-vote{background:#fff;border-color:var(--line);color:var(--ink)}html[data-theme="light"] #main .fc-vote :is(.fv-h small,.fv-hh,.fv-r i){color:var(--muted)}html[data-theme="light"] #main .fv-b{background:color-mix(in srgb,var(--ink) 8%,#fff)}html[data-theme="light"] #main .fv-b u{opacity:.38}html[data-theme="light"] #main .fv-r.top i{color:var(--warn)}.fv-v{margin-top:8px;padding:7px 9px;border-radius:8px;background:rgba(var(--uic3_16_1r, 240, 180, 41), .1);border:1px solid rgba(var(--uic3_16_1r, 240, 180, 41), .35);font-size:11.5px;line-height:1.5}'
    + '.fcd-wrap{margin:0 0 10px}.fcd-hd{font-weight:800;font-size:12.5px;margin-bottom:6px}.fcd-hd small{font-weight:500;color:var(--uin29, #9aa6ba);font-size:10.5px;margin-left:4px}.fcd-row{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;scrollbar-width:thin}.fcd-empty{font-size:11.5px;color:var(--uin29, #9aa6ba);padding:8px 10px;border:1px dashed rgba(255,255,255,.12);border-radius:9px;margin-bottom:10px}'
    + '.fcd{flex:none;width:118px;height:170px;perspective:600px;outline:none}.fcd-in{position:relative;width:100%;height:100%;transition:transform .5s;transform-style:preserve-3d}.fcd:hover .fcd-in,.fcd:focus .fcd-in{transform:rotateY(180deg)}'
    + '.fcd-f,.fcd-b{position:absolute;inset:0;backface-visibility:hidden;border-radius:10px;padding:8px;display:flex;flex-direction:column;overflow:hidden;border:2px solid var(--uic8_15_1, #7fb6e0);background:linear-gradient(160deg,var(--uic9_6_0, #13284a),var(--uin7, #0a1224) 65%)}.fcd-b{transform:rotateY(180deg);background:var(--uin7, #0d1222)}'
    + '.fcd.k-leg .fcd-f,.fcd.k-fin .fcd-f{border-color:var(--uic3_18_1, #ffd76a);background:linear-gradient(160deg,var(--uin11, #3a2606),var(--uin6, #140c02) 65%)}.fcd.k-mom .fcd-f{border-color:var(--uic10_14_2, #c084fc);background:linear-gradient(160deg,var(--uic10_5_0, #2b1640),var(--uin7, #120a1e) 65%)}.fcd.k-hat .fcd-f{border-color:var(--uic1_14_2, #f87171);background:linear-gradient(160deg,var(--uic1_5_0, #3b0a0a),var(--uin6, #140404) 65%)}'
    + '.fcd-tp{display:flex;justify-content:space-between;font-size:8.5px;font-weight:900;letter-spacing:.05em;color:var(--uic3_18_1, #ffd76a)}.fcd-ic{font-style:normal;font-size:30px;text-align:center;margin:8px 0 4px;filter:drop-shadow(0 0 10px rgba(var(--uic3_18_1r, 255, 215, 106), .45))}.fcd-f b{text-align:center;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fcd-f small{text-align:center;font-size:9.5px;color:var(--uin34, #c9d1e6);margin-top:2px}'
    + '.fcd-f q{display:block;text-align:center;font-size:9.5px;color:var(--uic3_18_1, #fde68a);margin-top:3px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.fcd-ft{margin-top:auto;display:flex;justify-content:space-between;font-size:8.5px;color:var(--uin29, #9aa6ba);border-top:1px solid rgba(255,255,255,.12);padding-top:4px}'
    + '.fcd-b small{font-size:9px;font-weight:800;color:var(--uic8_17_1, #9fd0ff);margin-bottom:3px}.fcd-b p{font-size:9.5px;line-height:1.35;margin:0 0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--uin36, #d9e0ef)}.fcd-b p b{color:var(--uic8_14_1, #60a5fa)}'
    + '.fc-pred{margin:0 0 10px;padding:10px;border-radius:11px;background:linear-gradient(135deg,rgba(var(--uic3_16_1r, 240, 180, 41), .1),rgba(var(--uic8_14_1r, 96, 165, 250), .06));border:1px solid rgba(var(--uic3_16_1r, 240, 180, 41), .35)}.fc-pred.off{font-size:12px;color:var(--uin29, #9aa6ba);background:rgba(255,255,255,.03);border-color:rgba(255,255,255,.08)}'
    + '.fp-hd{display:flex;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap}.fp-hd b{font-size:13px}.fp-hd small{margin-left:auto;font-size:11px;color:var(--uin29, #9aa6ba)}.fp-big{font-style:normal;font-size:10.5px;font-weight:800;padding:2px 7px;border-radius:9px;background:linear-gradient(90deg,var(--uic1_15_2, #ff7a3d),var(--uic3_16_1, #f0b429));color:var(--uin8, #2a1000)}'
    + '.fp-opts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.fp-o{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;gap:1px;padding:7px 4px 9px;border-radius:9px;border:1px solid rgba(255,255,255,.1);background:rgba(var(--uin7r, 10, 14, 26), .6);color:inherit;cursor:pointer;font:inherit}.fp-o b{font-size:11.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}.fp-o em{font-style:normal;font-weight:900;font-size:15px;color:var(--uic3_18_1, #ffd76a)}.fp-o small{font-size:10px;color:var(--uin29, #9aa6ba)}.fp-o u{position:absolute;left:0;bottom:0;height:3px;background:var(--uic8_14_1, #60a5fa);opacity:.7}'
    + '.fp-o.on{border-color:var(--uic3_16_1, #f0b429);box-shadow:0 0 0 1px var(--uic3_16_1, #f0b429) inset;background:rgba(var(--uic3_16_1r, 240, 180, 41), .14)}.fp-o[disabled]{cursor:default}.fp-o[disabled]:not(.on){opacity:.55}'
    + '.fp-am{display:flex;align-items:center;gap:6px;margin-top:8px;flex-wrap:wrap}.fp-am span{font-size:11.5px;font-weight:700}.fp-am span small{display:block;font-weight:500;color:var(--uin29, #9aa6ba);font-size:10px}.fp-am>div{display:flex;gap:5px;margin-left:auto}.fp-a{padding:4px 8px;border-radius:8px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.04);color:inherit;font:inherit;font-size:11.5px;cursor:pointer}.fp-a.on{border-color:var(--uic3_16_1, #f0b429);background:rgba(var(--uic3_16_1r, 240, 180, 41), .18)}'
    + '.fp-go{width:100%;margin-top:8px;padding:7px;border-radius:9px;font-weight:800;cursor:pointer}.fp-go[disabled]{opacity:.5;cursor:default}.fp-my{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;flex-wrap:wrap}.fp-my em{font-style:normal;font-weight:800;color:var(--uic3_18_1, #ffd76a)}.fp-my button{margin-left:auto;font-size:11px;padding:3px 8px;border-radius:7px;cursor:pointer}'
    + '.fc-plink{margin-left:4px;padding:1px 7px;border-radius:8px;border:1px solid rgba(var(--uic3_16_1r, 240, 180, 41), .6);background:rgba(var(--uic3_16_1r, 240, 180, 41), .15);color:var(--uic3_18_1, #ffd76a);font:inherit;font-size:11px;font-weight:700;cursor:pointer}'
    + '.sh-deal{position:absolute;top:24px;left:6px;font-style:normal;font-size:9.5px;font-weight:800;padding:1px 6px;border-radius:7px;background:var(--uic1_13_2, #ef4444);color:#fff;z-index:1}.sh-was{display:block;font-size:10.5px;color:var(--uin27, #8a94a8)}'
    + '.sh-dealbox h5{color:var(--uic1_16_1, #fca5a5)}.sh-dealrow{display:grid;grid-template-columns:150px minmax(0,1fr);gap:12px;align-items:center;padding:10px;border-radius:12px;background:linear-gradient(135deg,rgba(var(--uic1_13_2r, 239, 68, 68), .12),rgba(var(--uic3_16_1r, 240, 180, 41), .08));border:1px solid rgba(var(--uic1_13_2r, 239, 68, 68), .35)}.sh-dealtx b{display:block;font-size:13.5px}.sh-dealtx span{display:block;margin:4px 0;font-size:14px}.sh-dealtx s{color:var(--uin27, #8a94a8)}.sh-dealtx em{font-style:normal;font-weight:900;color:var(--uic3_18_1, #ffd76a);font-size:17px}.sh-dealtx small{color:var(--uic1_16_1, #fca5a5);font-size:11.5px}'
    + '.ach-hh{margin:14px 0 8px;font-weight:800;font-size:13px}.ach-hh small{font-weight:500;color:var(--uin29, #9aa6ba);font-size:11px;margin-left:6px}.ach-r.hid:not(.lv5){opacity:.75;border-style:dashed}'
    + '.ach-xg{margin:10px 0 5px;font-size:11px;font-weight:900;letter-spacing:.04em;color:var(--uin29, #9aa6ba)}.ach-xg.xg4{color:var(--uic0_15_2, #f472b6)}.ach-xg.xg3{color:var(--uic3_18_1, #ffd76a)}.ach-xg.xg2{color:var(--uic10_16_1, #c4a1ff)}.ach-xg.xg1{color:var(--uic8_15_1, #7fb6e0)}.ach-xg.xg0{color:var(--uic5_17_1, #9be38a)}'
    + '.ach-r.xg4{border-left:3px solid var(--uic0_15_2, #f472b6)}.ach-r.xg3{border-left:3px solid var(--uic3_18_1, #ffd76a)}.ach-r.xg2{border-left:3px solid var(--uic10_16_1, #c4a1ff)}.ach-r.xg1{border-left:3px solid var(--uic8_15_1, #7fb6e0)}.ach-r.xg0{border-left:3px solid var(--uic5_17_1, #9be38a)}.ach-r:is(.xg0,.xg1,.xg2,.xg3,.xg4):not(.lv5) .ach-ic{filter:grayscale(.7);opacity:.7}'
    + '.ach-hd{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin:8px 0 10px}.ach-hd b{font-size:14px}.ach-hd small{display:block;color:var(--uin29, #9aa6ba);font-size:11.5px;margin-top:2px}.ach-sum{text-align:right}.ach-sum span{font-weight:900;font-size:16px;color:var(--uic3_18_1, #ffd76a)}.ach-sum small{display:block;font-size:11px;color:var(--uin29, #9aa6ba)}'
    + '.ach-r{display:grid;grid-template-columns:34px minmax(0,1fr) auto 74px;align-items:center;gap:10px;padding:8px 10px;margin-bottom:6px;border-radius:10px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06)}.ach-r.lv5{border-color:rgba(var(--uic3_18_1r, 255, 215, 106), .45);background:linear-gradient(90deg,rgba(var(--uic3_18_1r, 255, 215, 106), .12),rgba(255,255,255,.03))}'
    + '.ach-ic{font-style:normal;font-size:20px;text-align:center}.ach-m{min-width:0}.ach-m b{font-size:12.5px;display:flex;align-items:center;gap:6px}.ach-m small{display:block;font-size:11px;color:var(--uin29, #9aa6ba);margin:1px 0 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ach-m u{display:block;height:4px;border-radius:3px;background:rgba(255,255,255,.08);overflow:hidden}.ach-m u span{display:block;height:100%;background:linear-gradient(90deg,var(--uic3_16_1, #f0b429),var(--uic3_18_1, #ffe28a))}'
    + '.ach-t{font-style:normal;font-size:10px;font-weight:800;padding:1px 6px;border-radius:9px}.ach-st{display:flex;gap:3px}.ach-st i{width:11px;height:11px;border-radius:50%;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.12)}'
    + '.at1.on,.ach-t.at1{background:var(--uic2_11_1, #9a6234);color:var(--uin38, #ffe6cf)}.at2.on,.ach-t.at2{background:var(--uin27, #8a96aa);color:var(--uin8, #10151f)}.at3.on,.ach-t.at3{background:var(--uic3_15_1, #e0a92a);color:var(--uin9, #2a1a00)}.at4.on,.ach-t.at4{background:var(--uic8_14_1, #6fa8d8);color:var(--uin8, #071624)}.at5.on,.ach-t.at5{background:linear-gradient(135deg,var(--uic3_18_1, #ffe28a),var(--uic3_16_1, #f0b429) 50%,var(--uic1_15_2, #ff7a3d));color:var(--uin8, #2a1000)}.ach-st i.on{border-color:transparent;box-shadow:0 0 6px rgba(var(--uic3_18_1r, 255, 215, 106), .35)}'
    + '.ach-pay{text-align:right;font-weight:800;font-size:12px;color:var(--uic3_18_1, #ffd76a);white-space:nowrap}.ach-b{color:var(--uic3_18_1, #ffd76a)!important}.ach-new{background:var(--uic1_13_2, #ef4444);color:#fff!important;border-radius:9px;padding:0 6px;font-weight:800}'
    + '.fc-al.ach{display:flex;align-items:center;gap:12px;position:relative;overflow:hidden;padding:12px 14px;border-radius:12px;background:linear-gradient(135deg,var(--uin11, #1b2440),var(--uin8, #0f1528));border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .55);box-shadow:0 8px 28px rgba(0,0,0,.45),0 0 0 1px rgba(var(--uic3_18_1r, 255, 215, 106), .15) inset}.fc-al.ach .ach-md{font-style:normal;font-size:28px;width:48px;height:48px;flex:none;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--uic3_19_0, #fff3c4),var(--uic3_16_1, #f0b429) 55%,var(--uic2_11_1, #9a6212));box-shadow:0 0 0 3px rgba(var(--uic3_18_1r, 255, 215, 106), .25),0 4px 14px rgba(var(--uic3_16_1r, 240, 180, 41), .45)}'
    + '.fc-al.ach>div{min-width:0}.fc-al.ach small{display:block;font-size:10.5px;font-weight:800;letter-spacing:.04em;color:var(--uic3_18_1, #ffd76a)}.fc-al.ach b{display:block;font-size:15px;color:#fff}.fc-al.ach em{font-style:normal;font-weight:900;color:var(--uic3_18_1, #ffe28a);font-size:14px}.fc-al.ach span{display:block;font-size:11.5px;color:var(--uin34, #c9d1e6);margin-top:1px}'
    + '.fc-al.ach.ac1 .ach-md{background:radial-gradient(circle at 35% 30%,var(--uin37, #ffe2c4),var(--uic2_13_1, #b8773e) 55%,var(--uic2_7_0, #5e3415))}.fc-al.ach.ac2 .ach-md{background:radial-gradient(circle at 35% 30%,#fff,var(--uin31, #aab4c4) 55%,var(--uin19, #4f5a6c))}.fc-al.ach.ac4 .ach-md{background:radial-gradient(circle at 35% 30%,var(--uin39, #e8f6ff),var(--uic8_15_1, #7fb6e0) 55%,var(--uic8_8_0, #244b6e))}.fc-al.ach.ac5{background:linear-gradient(135deg,var(--uin11, #3a2606),var(--uin8, #1a1204));border-color:var(--uic3_18_1, #ffd76a)}'
    + '#ysk-shop{--ink:var(--uin38, #e8edf5);--muted:var(--uin31, #aab4c5);--faint:var(--uin26, #8591a5);width:min(760px,100vw);background:linear-gradient(180deg,var(--uin9, #141b2b),var(--uin8, #0e131f));color:var(--uin38, #e8edf5)}#ysk-shop .sh-hd{padding:14px 18px 10px;border-bottom:1px solid rgba(255,255,255,.06)}#ysk-shop .sh-hd>b{font-size:18px;letter-spacing:-.01em}'
    + '#ysk-shop .sh-w{font-size:15px;padding:5px 14px;box-shadow:0 0 18px rgba(var(--uic3_17_2r, 251, 191, 36), .18)}#ysk-shop .sh-gift{margin:10px 18px 0;padding:8px 12px;border-radius:10px;background:rgba(var(--uic5_16_2r, 74, 222, 128), .1);border:1px solid rgba(var(--uic5_16_2r, 74, 222, 128), .35);font-size:12.5px}#ysk-shop .sh-gift b{color:var(--uic5_17_1, #86efac)}'
    + '#ysk-shop .sh-inc{margin:10px 18px 8px;display:grid;grid-template-columns:auto 1fr;gap:6px 14px;align-items:center;padding:10px 14px;border-radius:12px;background:linear-gradient(135deg,rgba(var(--uic3_17_2r, 251, 191, 36), .1),rgba(var(--uic8_14_1r, 96, 165, 250), .06));border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .25)}'
    + '#ysk-shop .sh-inc-a{display:grid;gap:1px}#ysk-shop .sh-inc-a small{font-size:11px;color:var(--uin29, #9aa6ba)}#ysk-shop .sh-inc-a b{font-size:20px;font-weight:900;color:var(--uic3_18_1, #fde68a);font-variant-numeric:tabular-nums}#ysk-shop .sh-inc-a em{font-style:normal;font-size:10.5px;color:var(--uin29, #9aa6ba)}'
    + '#ysk-shop .sh-inc-b{display:flex;flex-wrap:wrap;gap:5px;justify-content:flex-end}#ysk-shop .sh-inc-b span{font-size:11px;padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.07);color:var(--uin35, #cbd5e1);cursor:help}#ysk-shop .sh-inc-b b{color:var(--uic3_18_1, #fde68a)}'
    + '#ysk-shop .sh-inc-c{grid-column:1/-1;display:flex;gap:16px;flex-wrap:wrap;font-size:11.5px;color:var(--uin29, #9aa6ba);border-top:1px dashed rgba(255,255,255,.1);padding-top:6px}#ysk-shop .sh-inc-c b{color:var(--uin38, #e8edf5);margin-left:4px}#ysk-shop .sh-inc-c small{margin-left:5px}'
    + '#ysk-shop .sh-main{flex:1;min-height:0;display:grid;grid-template-columns:150px minmax(0,1fr);grid-template-rows:minmax(0,1fr)}#ysk-shop .sh-cats{overflow-y:auto;padding:4px 8px 10px 12px;display:flex;flex-direction:column;gap:2px;border-right:1px solid rgba(255,255,255,.06);scrollbar-width:none}'
    + '#ysk-shop .sh-cats button{display:flex;align-items:center;justify-content:space-between;gap:4px;text-align:left;border:0;background:transparent;color:var(--uin35, #cbd5e1);font:inherit;font-size:12.5px;font-weight:700;padding:7px 8px;border-radius:8px;cursor:pointer;white-space:nowrap}#ysk-shop .sh-cats button small{font-size:10px;color:var(--uin23, #6b7891);font-weight:600}'
    + '#ysk-shop .sh-cats button:hover{background:rgba(255,255,255,.05)}#ysk-shop .sh-cats button.on{background:rgba(var(--uic3_17_2r, 251, 191, 36), .14);color:var(--uic3_18_1, #fde68a);box-shadow:inset 3px 0 0 var(--uic3_17_2, #fbbf24)}'
    + '#ysk-shop .sh-right{min-width:0;min-height:0;display:flex;flex-direction:column}#ysk-shop .sh-body{flex:1;min-height:0;overflow-y:auto}#ysk-shop .sh-tools{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:4px 16px 8px}#ysk-shop .sh-seg{display:inline-flex;background:rgba(255,255,255,.05);border-radius:9px;padding:2px}'
    + '#ysk-shop .sh-seg button{border:0;background:transparent;color:var(--uin29, #9aa6ba);font:inherit;font-size:11.5px;font-weight:700;padding:4px 9px;border-radius:7px;cursor:pointer}#ysk-shop .sh-seg button.on{background:var(--uin13, #273149);color:#fff}'
    + '#ysk-shop .sh-q{flex:1;min-width:110px;border:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.25);color:#fff;border-radius:9px;padding:5px 10px;font:inherit;font-size:12px}'
    + '#ysk-shop .sh-body{padding:0 16px 12px}#ysk-shop .sh-g h5{font-size:13.5px;margin:10px 0 8px}#ysk-shop .sh-items{grid-template-columns:repeat(auto-fill,minmax(126px,1fr));gap:9px}#ysk-shop .sh-none{color:var(--uin29, #9aa6ba);font-size:12.5px;padding:30px 0;text-align:center}'
    + '#ysk-shop .sh-sets{grid-template-columns:repeat(4,1fr);padding:6px 0 4px}#ysk-shop .sh-set.st-winter{background:linear-gradient(135deg,var(--uin9, #0f1d33),var(--uin12, #1d2d44))}#ysk-shop .sh-set.st-legend{background:linear-gradient(135deg,var(--uin12, #3a2a0a),var(--uic10_5_1, #2a1240));border-color:rgba(var(--uic3_17_2r, 251, 191, 36), .5)}'
    // cards by rarity
    + '#ysk-shop .sh-it{grid-template-columns:minmax(0,1fr);text-align:center;position:relative;padding:18px 8px 9px;border-radius:12px;background:linear-gradient(180deg,var(--uin10, #1a2234),var(--uin9, #151c2b));border:1px solid var(--uin13, #2a3346);transition:transform .12s,box-shadow .12s}#ysk-shop .sh-it:hover{transform:translateY(-2px);box-shadow:0 6px 18px rgba(0,0,0,.35)}'
    + '#ysk-shop .sh-it>span{height:46px}#ysk-shop .sh-it .sh-tier{position:absolute;top:5px;left:7px;font-style:normal;font-size:9.5px;font-weight:900;letter-spacing:.02em;padding:0 6px;border-radius:999px;line-height:15px}'
    + '#ysk-shop .t-c .sh-tier{background:var(--uin15, #334155);color:var(--uin35, #cbd5e1)}#ysk-shop .t-r{border-color:rgba(var(--uic8_14_1r, 96, 165, 250), .45)}#ysk-shop .t-r .sh-tier{background:var(--uic9_10_2, #1d4ed8);color:var(--uin37, #dbeafe)}#ysk-shop .t-e{border-color:rgba(var(--uic10_14_2r, 192, 132, 252), .5);background:linear-gradient(180deg,var(--uin10, #221a36),var(--uin9, #161a2b))}#ysk-shop .t-e .sh-tier{background:var(--uic10_11_2, #7c3aed);color:var(--uin38, #f3e8ff)}'
    + '#ysk-shop .t-l{border-color:rgba(var(--uic3_17_2r, 251, 191, 36), .6);background:linear-gradient(180deg,var(--uin10, #2c2210),var(--uin9, #171a24));box-shadow:inset 0 0 18px rgba(var(--uic3_17_2r, 251, 191, 36), .08)}#ysk-shop .t-l .sh-tier{background:linear-gradient(90deg,var(--uic2_15_2, #f59e0b),var(--uic3_18_1, #fde68a));color:var(--uin8, #1a1205)}'
    + '#ysk-shop .t-m{border-color:transparent;background:linear-gradient(var(--uin9, #1b1628),var(--uin9, #1b1628)) padding-box,linear-gradient(120deg,var(--uic0_14_2, #ff3dbd),var(--uic3_17_2, #fbbf24),var(--uic7_17_1, #00e5ff),var(--uic10_14_1, #a78bfa)) border-box;border:1.5px solid transparent}#ysk-shop .t-m .sh-tier{background:linear-gradient(90deg,var(--uic0_14_2, #ff3dbd),var(--uic3_17_2, #fbbf24),var(--uic7_17_1, #00e5ff));color:var(--uin7, #120a1c)}'
    + '#ysk-shop .sh-it.on{box-shadow:0 0 0 2px var(--uic3_17_2, #fbbf24),0 0 16px rgba(var(--uic3_17_2r, 251, 191, 36), .3)}#ysk-shop .sh-it.pre{box-shadow:0 0 0 2px var(--uic8_14_1, #60a5fa),0 0 16px rgba(var(--uic8_14_1r, 96, 165, 250), .35)}'
    + '#ysk-shop .sh-wish{position:absolute;top:3px;right:7px;font-style:normal;font-size:14px;color:var(--uin23, #6b7891);cursor:pointer;line-height:1}#ysk-shop .sh-wish.on{color:var(--uic0_14_2, #fb7185)}#ysk-shop .sh-wish:hover{color:var(--uic0_16_1, #fda4af)}'
    + '#ysk-shop .sh-it em.shp{color:var(--uic3_18_1, #fde68a)}#ysk-shop .sh-it em.shp.no{color:var(--uin27, #8a94a8)}#ysk-shop .sh-it em.eqb{color:var(--uic8_16_1, #93c5fd)}#ysk-shop .sh-it .wt{font-size:10px;color:var(--uin23, #6b7891);line-height:1.2}'
    + '#ysk-shop .sh-buy{position:sticky;bottom:0;margin:0;border-radius:0;border-width:1px 0 0;background:var(--uin10, #13213a);flex-wrap:nowrap}#ysk-shop .sh-buy span{flex:1 1 auto}#ysk-shop .sh-buy .sh-vs,.sh-vs{display:block;margin-top:4px;font-style:normal;font-weight:500;color:var(--uin36, #cfe0ff);font-size:12px;line-height:1.45}#ysk-shop .sh-buy>div{display:flex;gap:6px;flex:none}'
    + '#ysk-peek{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9001;display:flex;align-items:center;gap:10px;padding:9px 12px 9px 16px;border-radius:999px;background:rgba(var(--uin8r, 15, 21, 34), .95);border:1px solid rgba(var(--uic8_14_1r, 96, 165, 250), .5);box-shadow:0 10px 30px rgba(0,0,0,.5);color:var(--uin38, #e8edf5);font-size:13px}#ysk-peek button{border-radius:999px;padding:5px 12px;font:inherit;font-size:12.5px;cursor:pointer}'
    + '.sh-big{font-size:28px}.sh-ent{font-size:10.5px;font-weight:800;padding:0 6px;color:var(--uic3_18_1, #fde68a)}.sh-ent.ent-vip{background:linear-gradient(90deg,var(--uic1_8_1, #7f1d1d),var(--uic1_10_2, #b91c1c));color:#fff}.sh-ent.ent-royal{background:linear-gradient(90deg,var(--uic2_8_1, #78350f),var(--uic2_15_2, #f59e0b),var(--uic2_8_1, #78350f));color:var(--uin8, #1a1205)}'
    + '.sh-bg{background:var(--uin8, #0f1522)}.sh-bg i{display:block;width:100%;height:100%}'
    // ── new skins (L = the 경기 중 screen) ──
    + (function () { var L = '.mtc-live.full', r = '', B = function (k) { return 'body.ysk-' + k + ' ' + L; };
      // chat
      r += B('chat-club') + ' .card.fc{background:linear-gradient(180deg,color-mix(in srgb,var(--acc,var(--uic1_13_2, #e5484d)) 16%,var(--uin8, #0f1522)),var(--uin8, #0f1522) 60%);border:1px solid color-mix(in srgb,var(--acc,var(--uic1_13_2, #e5484d)) 60%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--acc,var(--uic1_13_2, #e5484d)) 25%,transparent) inset}' + B('chat-club') + ' .card.fc .fc-ttl{color:var(--acc,var(--uic1_13_2, #e5484d))}';
      r += B('chat-aurora') + ' .card.fc{background:linear-gradient(160deg,var(--uin8, #071a1f),var(--uic9_4_0, #0e1030) 55%,var(--uin8, #1b0c2a));border:1px solid rgba(var(--uic6_17_1r, 94, 234, 212), .45);position:relative;overflow:hidden}' + B('chat-aurora') + ' .card.fc::before{content:"";position:absolute;inset:-40% -20% auto;height:70%;background:radial-gradient(ellipse at 30% 50%,rgba(var(--uic6_16_1r, 45, 212, 191), .28),transparent 60%),radial-gradient(ellipse at 70% 40%,rgba(var(--uic10_13_2r, 168, 85, 247), .25),transparent 60%);filter:blur(16px);animation:yskAur 9s ease-in-out infinite alternate;pointer-events:none}';
      r += B('chat-holo') + ' .card.fc{border:1px solid rgba(255,255,255,.4);background:linear-gradient(135deg,rgba(var(--uic0_13_2r, 255, 0, 170), .08),rgba(var(--uic7_17_1r, 0, 229, 255), .08) 50%,rgba(var(--uic4_19_2r, 255, 240, 0), .06)),var(--uin8, #0f1424);box-shadow:0 0 22px rgba(var(--uic10_13_2r, 160, 120, 255), .3)}' + B('chat-holo') + ' .card.fc .fc-ttl{background:linear-gradient(90deg,var(--uic11_15_2, #ff7ad9),var(--uic8_17_1, #7dd3fc),var(--uic3_18_1, #fde68a));-webkit-background-clip:text;background-clip:text;color:transparent}';
      r += B('chat-diamond') + ' .card.fc{border:1.5px solid transparent;background:linear-gradient(var(--uin8, #0e1424),var(--uin8, #0e1424)) padding-box,linear-gradient(120deg,var(--uin38, #e0f2fe),var(--uic7_18_0, #a5f3fc),var(--uic11_17_1, #f0abfc),var(--uic3_18_1, #fde68a),var(--uin38, #e0f2fe)) border-box;background-size:auto,300% 300%;animation:yskDia 6s linear infinite;box-shadow:0 0 30px rgba(var(--uic7_18_0r, 165, 243, 252), .25)}' + B('chat-diamond') + ' .card.fc .fc-ttl{color:var(--uin38, #e0f2fe);text-shadow:0 0 10px var(--uic7_18_0, #a5f3fc)}';
      // mascot sticker
      r += 'body.ysw-mascot ' + L + ' .card.fc{position:relative;overflow:visible}body.ysw-mascot ' + L + ' .card.fc::after{content:var(--ysk-masc,"");position:absolute;right:12px;bottom:6px;font-size:34px;line-height:1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.45));transform:rotate(10deg);animation:yskBob2 3s ease-in-out infinite;pointer-events:none;z-index:3}';
      // v522 audit: 개기일식 had only a shop sample, so on the real screen it was the plain blue band. Its own band now: a black sun and a white corona.
      // scoreboard
      r += B('sb-ruby') + ' .mtc-sb{box-shadow:0 0 0 2px var(--uic1_12_2, #e11d48),0 0 0 5px rgba(var(--uic1_12_2r, 225, 29, 72), .25),0 0 26px rgba(var(--uic1_12_2r, 225, 29, 72), .4)!important}' + B('sb-sapphire') + ' .mtc-sb{box-shadow:0 0 0 2px var(--uic9_11_2, #2563eb),0 0 0 5px rgba(var(--uic9_11_2r, 37, 99, 235), .25),0 0 26px rgba(var(--uic9_11_2r, 37, 99, 235), .45)!important}';
      r += B('sb-diamond') + ' .mtc-sb{box-shadow:0 0 0 2px var(--uin38, #e0f2fe),0 0 0 6px rgba(var(--uic7_18_0r, 165, 243, 252), .25),0 0 40px rgba(var(--uic11_17_1r, 240, 171, 252), .35)!important}' + B('sb-diamond') + ' .mtc-sb::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:6;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.35) 48%,transparent 60%) 0 0/300% 100%;animation:yskHolo 3.5s linear infinite}';
      // whole-screen background (the card of the 경기 중 screen)
      r += B('bg-night') + '{background:radial-gradient(ellipse at 15% -10%,rgba(var(--uin40r, 255, 255, 220), .14),transparent 40%),radial-gradient(ellipse at 85% -10%,rgba(var(--uin40r, 255, 255, 220), .14),transparent 40%),linear-gradient(180deg,var(--uin7, #0b1120),var(--uin7, #0a0f1a))!important}';
      r += B('bg-rain') + '{background:repeating-linear-gradient(105deg,rgba(var(--uin28r, 148, 163, 184), .06) 0 1px,transparent 1px 14px),linear-gradient(180deg,var(--uin8, #111827),var(--uin7, #0b1220))!important;background-size:auto,auto;animation:yskRain .6s linear 4}';
      r += B('bg-snow') + '{background:radial-gradient(circle,rgba(255,255,255,.5) 0 1.5px,transparent 2px) 0 0/48px 48px,radial-gradient(circle,rgba(255,255,255,.35) 0 1px,transparent 1.5px) 24px 12px/36px 36px,linear-gradient(180deg,var(--uin10, #14213a),var(--uin8, #0c1424))!important;animation:yskSnow 9s linear 2}';
      r += B('bg-aurora') + '{background:radial-gradient(ellipse at 20% 0,rgba(var(--uic6_16_1r, 45, 212, 191), .22),transparent 45%),radial-gradient(ellipse at 75% 5%,rgba(var(--uic10_13_2r, 168, 85, 247), .2),transparent 45%),linear-gradient(180deg,var(--uin8, #081620),var(--uin7, #0b0f1d))!important}';
      r += B('bg-home') + '{background:radial-gradient(ellipse at 50% -20%,color-mix(in srgb,var(--acc,var(--uic1_13_2, #e5484d)) 35%,transparent),transparent 55%),radial-gradient(ellipse at 0 0,rgba(var(--uin40r, 255, 255, 220), .12),transparent 35%),radial-gradient(ellipse at 100% 0,rgba(var(--uin40r, 255, 255, 220), .12),transparent 35%),linear-gradient(180deg,var(--uin7, #0d1220),var(--uin7, #0a0e18))!important}';
      r += B('bg-galaxy') + '{background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/60px 60px,radial-gradient(circle,rgba(var(--uic9_17_0r, 199, 210, 254), .8) 0 1px,transparent 1.5px) 30px 20px/90px 90px,radial-gradient(ellipse at 70% 20%,rgba(var(--uic9_14_1r, 129, 140, 248), .25),transparent 50%),radial-gradient(ellipse at 20% 80%,rgba(var(--uic0_13_2r, 236, 72, 153), .15),transparent 50%),var(--uin5, #05060f)!important}';
      // 2D pitch
      r += B('pitch-rain') + ' .ypt-stripe{fill:var(--uic5_9_1, #285e33)}' + B('pitch-rain') + ' .ypt-stripe.o{fill:var(--uic5_8_1, #24562f)}' + B('pitch-rain') + ' .ypt-field{position:relative}' + B('pitch-rain') + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:repeating-linear-gradient(100deg,rgba(var(--uin37r, 220, 235, 255), .18) 0 1px,transparent 1px 9px);animation:yskRain .5s linear 4}';
      r += B('pitch-snow') + ' .ypt-stripe{fill:var(--uin37, #dfe9f2)}' + B('pitch-snow') + ' .ypt-stripe.o{fill:var(--uin36, #d3dfea)}' + B('pitch-snow') + ' .ypt-ln{stroke:rgba(var(--uic1_12_2r, 220, 38, 38), .75)}' + B('pitch-snow') + ' .ypt-field{position:relative}' + B('pitch-snow') + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:radial-gradient(circle,#fff 0 1.5px,transparent 2px) 0 0/26px 26px;animation:yskSnow 6s linear 2;opacity:.9}';
      r += B('pitch-sunset') + ' .ypt-stripe{fill:var(--uic4_10_1, #4d6b2a)}' + B('pitch-sunset') + ' .ypt-stripe.o{fill:var(--uic4_9_1, #466226)}' + B('pitch-sunset') + ' .ypt-field{position:relative}' + B('pitch-sunset') + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(180deg,rgba(var(--uic2_15_1r, 251, 146, 60), .35),transparent 55%,rgba(var(--uic10_11_2r, 124, 58, 237), .18));mix-blend-mode:soft-light}';
      r += B('pitch-gold') + ' .ypt-stripe{fill:var(--uic3_12_1, #a07a1c)}' + B('pitch-gold') + ' .ypt-stripe.o{fill:var(--uic3_11_1, #8f6c16)}' + B('pitch-gold') + ' .ypt-ln{stroke:var(--uin39, #fff7d1)}' + B('pitch-gold') + ' .ypt-field{position:relative;box-shadow:0 0 0 2px var(--uic3_17_2, #fbbf24),0 0 24px rgba(var(--uic3_17_2r, 251, 191, 36), .45)!important}' + B('pitch-gold') + ' .ypt-field::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:3;background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.3) 48%,transparent 60%) 0 0/300% 100%;animation:yskHolo 4s linear infinite}';
      // ratings
      var RT = { metal: ['linear-gradient(180deg,#e5e7eb,#9ca3af)', 'linear-gradient(180deg,#d1d5db,#6b7280)', 'linear-gradient(180deg,#d6a46b,#8a5a2b)', 'linear-gradient(180deg,#7f1d1d,#3f0d0d)', '#111', '#fff'], aurora: ['linear-gradient(135deg,#2dd4bf,#a78bfa)', 'linear-gradient(135deg,#86efac,#22d3ee)', 'linear-gradient(135deg,#fcd34d,#fb7185)', 'linear-gradient(135deg,#f43f5e,#7c3aed)', '#0b1020', '#fff'] };
      Object.keys(RT).forEach(function (k) { var c = RT[k], sel = function (cls) { return 'body.ysk-rt-' + k + ' ' + L + ' .mtc-man .rt.' + cls + ',.sh-rts.ysk-rt-' + k + ' b.' + cls; };
        r += sel('hi') + '{background:' + c[0] + ';color:' + c[4] + '}' + sel('mid') + '{background:' + c[1] + ';color:' + c[4] + '}' + sel('lo') + '{background:' + c[2] + ';color:' + c[5] + '}' + sel('bad') + '{background:' + c[3] + ';color:' + c[5] + '}'; });
      // crowns
      r += 'body.ysk-crown-fire ' + L + ' .mtc-man.ysk-mvp .rt::after,.sh-crs.ysk-crown-fire b::after{content:"👑🔥"}body.ysk-crown-fire ' + L + ' .mtc-man.ysk-mvp{background:linear-gradient(90deg,rgba(249,115,22,.22),transparent 70%);box-shadow:inset 3px 0 0 #f97316}body.ysk-crown-fire ' + L + ' .mtc-man.ysk-mvp .rt{box-shadow:0 0 0 2px #f97316,0 0 16px rgba(249,115,22,.8)}';
      r += 'body.ysk-crown-diamond ' + L + ' .mtc-man.ysk-mvp .rt::after,.sh-crs.ysk-crown-diamond b::after{content:"💎"}body.ysk-crown-diamond ' + L + ' .mtc-man.ysk-mvp{background:linear-gradient(90deg,rgba(165,243,252,.18),transparent 70%);box-shadow:inset 3px 0 0 #a5f3fc}body.ysk-crown-diamond ' + L + ' .mtc-man.ysk-mvp .rt{box-shadow:0 0 0 2px #e0f2fe,0 0 18px rgba(165,243,252,.9)}.sh-crs.ysk-crown-base b{box-shadow:none}.sh-crs.ysk-crown-base b::after{content:""}';
      // flow charts
      var FL = { rainbow: ['url(#yskRb)', '#94a3b8'], laser: ['#ff1744', '#00e5ff'] };
      r += 'body.ysk-flow-rainbow :is(.mtc-live.full,#sbSlim) .ln.us,.sh-flow.ysk-flow-rainbow .ln.us{stroke:#f472b6;filter:hue-rotate(0deg);animation:yskHue 12s linear infinite}body.ysk-flow-rainbow :is(.mtc-live.full,#sbSlim) .su0,body.ysk-flow-rainbow :is(.mtc-live.full,#sbSlim) .su1{stop-color:var(--uic10_14_1, #a78bfa)}body.ysk-flow-rainbow :is(.mtc-live.full,#sbSlim) .mpc-c .up i{background:linear-gradient(0deg,var(--uic1_13_2, #f43f5e),var(--uic2_15_2, #f59e0b),var(--uic4_15_2, #84cc16),var(--uic7_14_1, #06b6d4),var(--uic10_12_2, #8b5cf6))}';
      r += 'body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .ln.us,.sh-flow.ysk-flow-laser .ln.us{stroke:#ff1744;stroke-width:2.6;filter:drop-shadow(0 0 2px #ff1744) drop-shadow(0 0 6px #ff1744)}body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .ln.them,.sh-flow.ysk-flow-laser .ln.them{stroke:#00e5ff;filter:drop-shadow(0 0 2px #00e5ff) drop-shadow(0 0 6px #00e5ff)}body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .su0,body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .su1{stop-color:var(--uic1_13_2, #ff1744)}body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .st0,body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .st1{stop-color:var(--uic7_17_1, #00e5ff)}body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .mpc-c .up i{background:var(--uic1_13_2, #ff1744);box-shadow:0 0 10px var(--uic1_13_2, #ff1744)}body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .mpc-c .dn i{background:var(--uic7_17_1, #00e5ff);box-shadow:0 0 10px var(--uic7_17_1, #00e5ff)}body.ysk-flow-laser :is(.mtc-live.full,#sbSlim) .mfl-plot{background:var(--uin5, #05070d)}';
      // alerts
      r += B('alert-fireworks') + ' .fc-al{overflow:visible;background:linear-gradient(135deg,var(--uic9_5_1, #1e1b4b),var(--uin8, #0f172a))!important;border-color:var(--uic10_14_1, #a78bfa)!important}' + B('alert-fireworks') + ' .fc-al::after{content:"🎆";position:absolute;right:8px;top:-20px;font-size:30px;animation:yskPop .8s ease-out both}' + B('alert-fireworks') + ' .fc-al::before{content:"";position:absolute;inset:-14px;pointer-events:none;background:radial-gradient(circle,var(--uic0_15_2, #f472b6) 0 2px,transparent 3px) 0 0/18px 18px,radial-gradient(circle,var(--uic3_18_1, #fde68a) 0 2px,transparent 3px) 9px 9px/18px 18px,radial-gradient(circle,var(--uic7_17_1, #67e8f9) 0 1.5px,transparent 2.5px) 4px 13px/18px 18px;animation:yskConf 1.6s ease-out 2 both}';
      r += B('alert-rocket') + ' .fc-al{background:linear-gradient(135deg,var(--uic8_8_1, #0c4a6e),var(--uin7, #0b1020))!important;border-color:var(--uic8_15_1, #38bdf8)!important;overflow:visible}' + B('alert-rocket') + ' .fc-al::after{content:"🚀";position:absolute;left:-30px;top:50%;font-size:26px;animation:yskFly 1.4s ease-in-out both}';
      r += B('alert-goldrain') + ' .fc-al{background:linear-gradient(135deg,var(--uic3_17_2, #fbbf24),var(--uic2_11_1, #b45309))!important;border:1.5px solid var(--uin39, #fff7d1)!important;box-shadow:0 0 34px rgba(var(--uic3_17_2r, 251, 191, 36), .7)!important;overflow:visible}' + B('alert-goldrain') + ' .fc-al b,' + B('alert-goldrain') + ' .fc-al em,' + B('alert-goldrain') + ' .fc-al span{color:var(--uin8, #1a1205)!important}' + B('alert-goldrain') + ' .fc-al::before{content:"";position:absolute;left:-10px;right:-10px;top:-40px;height:140px;pointer-events:none;background:radial-gradient(circle,var(--uic3_18_1, #fde68a) 0 2.5px,transparent 3.5px) 0 0/16px 22px,radial-gradient(circle,var(--uin39, #fff7d1) 0 1.5px,transparent 2.5px) 8px 11px/16px 22px;animation:yskCoin 1.2s linear 4}';
      // entrances in the chat
      r += '.fc-m.sys.ent{background:linear-gradient(90deg,rgba(var(--uic3_17_2r, 251, 191, 36), .18),transparent);border-left:3px solid var(--uic3_17_2, #fbbf24);padding:3px 8px;border-radius:6px;font-weight:700;color:var(--uic3_18_1, #fde68a)}.fc-m.sys.ent-vip{background:linear-gradient(90deg,rgba(var(--uic1_10_2r, 185, 28, 28), .45),rgba(var(--uic1_10_2r, 185, 28, 28), .08));border-left-color:var(--uic1_13_2, #ef4444);color:#fff}.fc-m.sys.ent-royal{background:linear-gradient(90deg,var(--uic2_8_1, #78350f),var(--uic2_11_1, #b45309) 40%,rgba(var(--uic2_11_1r, 180, 83, 9), .15));border-left-color:var(--uic3_18_1, #fde68a);color:var(--uin39, #fffbeb);text-shadow:0 0 8px rgba(var(--uic3_18_1r, 253, 230, 138), .6)}';
      // samples for the new things
      r += '.sh-chat.ysk-chat-club{background:#2a1214;border-color:#e5484d}.sh-chat.ysk-chat-club i{background:#e5484d}.sh-chat.ysk-chat-aurora{background:linear-gradient(135deg,#0d3b3b,#2a1650);border-color:#5eead4}.sh-chat.ysk-chat-aurora i{background:#a7f3d0}.sh-chat.ysk-chat-holo{background:linear-gradient(135deg,#3b0d36,#0c3a4a,#3a3510);border-color:#fff}.sh-chat.ysk-chat-diamond{background:#0e1424;border:1.5px solid #a5f3fc;box-shadow:0 0 10px rgba(165,243,252,.6)}.sh-chat.ysk-chat-diamond i{background:#e0f2fe}';
      r += '.sh-sb.ysk-sb-ruby{box-shadow:inset 0 0 0 2px #e11d48,inset 0 0 12px rgba(225,29,72,.6)}.sh-sb.ysk-sb-sapphire{box-shadow:inset 0 0 0 2px #2563eb,inset 0 0 12px rgba(37,99,235,.6)}.sh-sb.ysk-sb-diamond{box-shadow:inset 0 0 0 2px #e0f2fe,inset 0 0 14px rgba(240,171,252,.6)}';
      r += '.sh-pitch.ysk-pitch-rain{background:#285e33}.sh-pitch.ysk-pitch-rain i{background:repeating-linear-gradient(100deg,rgba(220,235,255,.3) 0 1px,transparent 1px 6px)!important}.sh-pitch.ysk-pitch-snow{background:#dfe9f2}.sh-pitch.ysk-pitch-snow i{background:transparent!important}.sh-pitch.ysk-pitch-snow u,.sh-pitch.ysk-pitch-snow u::after{border-color:#dc2626}.sh-pitch.ysk-pitch-sunset{background:linear-gradient(180deg,#b45309,#4d6b2a)}.sh-pitch.ysk-pitch-sunset i{background:transparent!important}.sh-pitch.ysk-pitch-gold{background:#a07a1c;box-shadow:inset 0 0 10px #fde68a}.sh-pitch.ysk-pitch-gold i:nth-child(odd){background:#8f6c16}';
      r += '.sh-al.ysk-alert-fireworks{background:linear-gradient(135deg,#1e1b4b,#0f172a);border-color:#a78bfa}.sh-al.ysk-alert-rocket{background:linear-gradient(135deg,#0c4a6e,#0b1020);border-color:#38bdf8;color:#e0f2fe}.sh-al.ysk-alert-goldrain{background:linear-gradient(135deg,#fbbf24,#b45309);color:#1a1205;border-color:#fff7d1}';
      r += '.sh-bg.ysk-bg-night i{background:radial-gradient(ellipse at 15% 0,rgba(255,255,220,.35),transparent 50%),radial-gradient(ellipse at 85% 0,rgba(255,255,220,.35),transparent 50%),#0b1120}.sh-bg.ysk-bg-rain i{background:repeating-linear-gradient(105deg,rgba(148,163,184,.35) 0 1px,transparent 1px 6px),#111827}.sh-bg.ysk-bg-snow i{background:radial-gradient(circle,#fff 0 1.5px,transparent 2px) 0 0/12px 12px,#14213a}.sh-bg.ysk-bg-aurora i{background:radial-gradient(ellipse at 20% 0,rgba(45,212,191,.6),transparent 60%),radial-gradient(ellipse at 80% 10%,rgba(168,85,247,.55),transparent 60%),#081620}.sh-bg.ysk-bg-home i{background:radial-gradient(ellipse at 50% -20%,rgba(229,72,77,.7),transparent 70%),#0d1220}.sh-bg.ysk-bg-galaxy i{background:radial-gradient(circle,#fff 0 1px,transparent 1.5px) 0 0/14px 14px,radial-gradient(ellipse at 70% 20%,rgba(129,140,248,.6),transparent 60%),#05060f}';
      r += '.sh-cap{display:flex;gap:7px;align-items:center;height:52px;padding:6px 8px;border-radius:10px;background:var(--uin10, #1b2333);text-align:left;overflow:hidden}.sh-cap>span{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0}.sh-cap i{flex:none;width:22px;height:22px;border-radius:50%;background:linear-gradient(var(--uin35, #cbd5e1),var(--uin28, #94a3b8));box-shadow:0 0 0 2px #fff}.sh-cap .shfr{flex:none;display:inline-flex;width:36px;height:36px;margin:0 4px}.sh-cap .shfr .co-av{width:36px!important;height:36px!important;border:0;cursor:default;position:relative;overflow:visible}.shfr.cofr-base .co-av{box-shadow:0 0 0 2px #fff!important}.shfr.cofr-base .co-av:after,.shfr.cofr-neon .co-av:after,.shfr.cofr-scarf .co-av:after{content:none!important}.shfr.cofr-laurel .co-av{box-shadow:0 0 0 2px var(--uin12, #3a2a06),0 0 0 4px var(--uic3_16_1, #e6b93c),0 0 10px rgba(var(--uic3_16_1r, 230, 185, 60), .6)!important}.shfr.cofr-neon .co-av{box-shadow:0 0 0 2px var(--uin7, #0b101a),0 0 0 4px var(--uic7_16_1, #22d3ee),0 0 12px var(--uic7_16_1, #22d3ee)!important}.shfr.cofr-scarf .co-av{box-shadow:0 0 0 2px #fff,0 0 0 5px var(--acc,var(--uic1_11_2, #d4001f)),0 0 0 7px #fff!important}.shfr.cofr-trophy .co-av{box-shadow:0 0 0 2px var(--uin7, #0b101a),0 0 0 4px var(--uin33, #c0c7d4)!important}.shfr.cofr-laurel .co-av:after,.shfr.cofr-trophy .co-av:after{position:absolute;left:50%;transform:translateX(-50%);line-height:1;font-size:14px;pointer-events:none}.shfr.cofr-laurel .co-av:after{content:"👑";top:-.6em}.shfr.cofr-trophy .co-av:after{content:"🏆";bottom:-.5em}.sh-cap b{font-size:10px;font-weight:900;color:var(--uic1_15_2, #ff7a6e);line-height:1.1}.sh-cap em{font-style:normal;font-size:11px;font-weight:700;padding:3px 7px;border-radius:9px 9px 9px 2px;background:#fff;color:var(--uin9, #141a26);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sh-cap.sk-dark em{background:#101622;color:#eef2f8;box-shadow:0 0 0 1px rgba(255,255,255,.15)}.sh-cap.sk-chat em{background:#f7f8fb;border-radius:12px;padding:3px 9px}.sh-cap.sk-chat i{box-shadow:none}.sh-cap.sk-comic em{background:#fff;color:#111;font-weight:900;box-shadow:0 0 0 2px #111,2px 3px 0 2px #111;border-radius:3px 12px 12px 12px}.sh-cap.sk-comic i{box-shadow:0 0 0 2px #111,0 0 0 4px #fff,0 0 0 6px #111}.sh-cap.sk-cast{background:#0d121c;border-left:3px solid #ff5a4d;border-radius:4px}.sh-cap.sk-cast i{border-radius:3px;box-shadow:none}.sh-cap.sk-cast em{background:transparent;color:#f4f6fa;padding:0}.sh-cap.sk-neon{background:#080a16}.sh-cap.sk-neon em{background:#080a16;color:#f0f6ff;box-shadow:0 0 0 1.5px #22d3ee,0 0 9px rgba(34,211,238,.7)}.sh-cap.sk-neon i{box-shadow:0 0 0 2px #22d3ee,0 0 8px #22d3ee}.sh-cap.sk-gold{background:linear-gradient(135deg,#2a1d05,#120c02)}.sh-cap.sk-gold em{background:linear-gradient(135deg,#fde68a,#f59e0b);color:#2a1a00;font-weight:900;box-shadow:0 0 10px rgba(251,191,36,.5)}.sh-cap.sk-gold i{box-shadow:0 0 0 2px #fbbf24}.sh-cap.sk-gold b{color:#fbbf24}.sh-cap.sk-holo{background:linear-gradient(135deg,#0b1026,#1a0b2e)}.sh-cap.sk-holo em{background:linear-gradient(110deg,rgba(125,211,252,.35),rgba(240,171,252,.35),rgba(134,239,172,.35));background-size:300% 100%;animation:yskDia 3s linear infinite alternate;color:#fff;box-shadow:0 0 0 1px rgba(255,255,255,.5),0 0 12px rgba(167,139,250,.6)}.sh-cap.sk-holo i{box-shadow:0 0 0 2px #a78bfa,0 0 10px #67e8f9}';
      return r; })()
    + '@keyframes yskAur{to{transform:translateX(12%) translateY(6%)}}@keyframes yskDia{to{background-position:0 0,300% 0}}@keyframes yskBob2{50%{transform:rotate(-4deg) translateY(-3px)}}@keyframes yskFlash{50%{opacity:.2}}@keyframes yskFall{from{background-position:0 -40px,20px -20px}to{background-position:0 40px,20px 60px}}'
    + '@keyframes yskStar{to{background-position:-30px 0,-57px 12px}}@keyframes yskDrag{to{transform:translateY(-58%) scaleX(-1) rotate(-6deg)}}@keyframes yskRise{0%{transform:translateX(-50%) translateY(10px);opacity:0}40%{opacity:1}100%{transform:translateX(-50%) translateY(-6px);opacity:0}}'
    + '@keyframes yskRain{to{background-position:-14px 28px}}@keyframes yskSnow{from{background-position:0 -48px,24px -24px,0 0}to{background-position:12px 48px,4px 60px,0 0}}@keyframes yskHue{to{filter:hue-rotate(360deg)}}@keyframes yskFly{0%{transform:translate(0,-50%);opacity:0}20%{opacity:1}100%{transform:translate(360px,-90%);opacity:0}}@keyframes yskCoin{from{background-position:0 -22px,8px -11px}to{background-position:0 22px,8px 33px}}';
  // 🪙 sidebar Y코인 상점 banner (jacob 2026-12-02 "세로도 더 키워서 화려하게"): tall gold banner, our coin turning, wallet on it, a shine passing
  if (!IS_OV) (function () {
    var K = 'aside .side-tools #shopBtn.ysb';
    var css = K + '{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:flex-start;gap:11px;height:66px;padding:8px 14px;border-radius:12px;border:1px solid var(--uic3_18_1, #ffd76a);color:var(--uic3_19_0, #fff3c4);text-align:left;'
      + 'background:radial-gradient(ellipse at 18% 50%,rgba(255,215,106,.35),transparent 55%),linear-gradient(135deg,#4a3508 0%,#1d1503 52%,#3d2c06 100%);box-shadow:inset 0 0 0 1px rgba(255,240,190,.18),inset 0 -10px 18px rgba(0,0,0,.35),0 4px 16px rgba(255,190,40,.22);transition:filter .15s,transform .15s}'
      + K + ':hover{filter:brightness(1.15);transform:translateY(-1px)}'
      + K + ' .ysb-c{flex:none;width:42px;height:42px;margin:0;filter:drop-shadow(0 0 8px rgba(var(--uic3_17_1r, 255, 200, 60), .7)) drop-shadow(0 2px 2px rgba(0,0,0,.5));animation:ysbSpin 5s ease-in-out infinite}'
      + K + ' .ysb-t{display:flex;flex-direction:column;gap:3px;min-width:0;position:relative;z-index:1}'
      + K + ' .ysb-t b{font-size:15px;font-weight:900;letter-spacing:.02em;white-space:nowrap;background:linear-gradient(180deg,var(--uin39, #fffbe6),var(--uic3_18_1, #ffd76a) 60%,var(--uic3_15_1, #e0a52a));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1px 0 rgba(0,0,0,.5))}'
      + K + ' .ysb-t em{font-style:normal;font-size:12px;font-weight:700;color:var(--uic3_19_1, #ffe9a8);font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + K + ' .ysb-t em small{font-size:10px;color:var(--uic3_15_1, #c9a54a);margin-left:4px;font-weight:600}'
      + K + ' .ysb-sh{position:absolute;inset:0;pointer-events:none;background:linear-gradient(110deg,transparent 40%,rgba(var(--uin39r, 255, 250, 220), .38) 50%,transparent 60%);background-size:260% 100%;animation:ysbShine 3.6s ease-in-out infinite}'
      + K + ' .ysb-sp{position:absolute;right:12px;top:50%;width:46px;height:46px;margin-top:-23px;pointer-events:none;opacity:.9;background:radial-gradient(circle,#fff 0 1.4px,transparent 2px) 6px 8px/22px 18px,radial-gradient(circle,var(--uic3_19_1, #ffe9a8) 0 1px,transparent 1.6px) 0 0/15px 13px;animation:ysbTw 2.4s ease-in-out infinite alternate}'
      + '@keyframes ysbSpin{0%,70%,100%{transform:rotateY(0)}85%{transform:rotateY(180deg)}}@keyframes ysbShine{0%{background-position:130% 0}60%,100%{background-position:-30% 0}}@keyframes ysbTw{to{opacity:.25;transform:scale(1.15)}}'
      + '@media (max-width:1150px){' + K + '{height:48px;width:44px;padding:0;justify-content:center}' + K + ' .ysb-t,' + K + ' .ysb-sp{display:none}' + K + ' .ysb-c{width:30px;height:30px}}'
      + '@media (prefers-reduced-motion:reduce){' + K + ' .ysb-c,' + K + ' .ysb-sh,' + K + ' .ysb-sp{animation:none}}';
    var st = document.createElement('style'); st.id = 'ysk-sbtn'; st.textContent = css; document.head.appendChild(st);
    function draw() {
      var b = document.getElementById('shopBtn'); if (!b) return;
      if (!b.querySelector('.ysb-c')) { b.classList.add('ysb'); b.innerHTML = '<i class="ycn ysb-c"></i><span class="ysb-t"><b>Y코인 상점</b><em class="ysb-w"></em></span><u class="ysb-sp"></u><u class="ysb-sh"></u>'; }
      var h = '꾸미기 · 자막 · 스코어보드';
      try { fcSync(); if (FC) h = wonN(shWallet()) + '<small>Y 보유</small>'; } catch (e) { }
      var e = b.querySelector('.ysb-w'); if (e && e.innerHTML !== h) e.innerHTML = h;
    }
    draw(); setInterval(draw, 2500);
  })();
  (function () { if (document.getElementById('ysk-css2')) return; var st = document.createElement('style'); st.id = 'ysk-css2'; st.textContent = SH_CSS2 + SH_CSS3 + (IS_OV ? '' : AL_MAIN_CSS); document.head.appendChild(st); })();

  // 🛍 for other parts of 야고비 (the half-time pop-up's 연설 팩): owns('speech:thunder'), open('speech:thunder'), add('speech', [[id, name, priceY, icon]])
  // 📋 other parts of 야고비 pay small bonuses here (the 비서's advice that came true): add(y, why) in Y코인
  window.yagobiCoins = {
    add: function (y, why) { if (noPay() || QUIET) return false; var s = shop(); var amt = Math.max(0, Math.min(200000, Math.round(shPerMatch() * 0.05), Math.round(+y || 0) * 100)); amt = Math.round(amt / CUR.per) * CUR.per; y = amt / CUR.per; if (!s || !y) return false; if (C) { C.advN = (C.advN || 0) + 1; if (C.advN > 2) return false; }   // y comes in the old 1/100 unit; answers in what the screen shows s.earned += amt; s.extra = s.extra || []; s.extra.unshift({ at: Date.now(), y: y, why: String(why || '보너스').slice(0, 40) }); if (s.extra.length > 60) s.extra.length = 60; fcSave(true);
      if (C) { C.alq = C.alq || []; C.alq.push({ ach: { icon: '📋', name: String(why || '비서 조언 적중'), t: 2, lab: '📋 비서 보너스', pay: amt, txt: '비서 말을 따라서 잘 풀렸어요' }, at: Date.now() }); feed(); } return y; },
    wallet: function () { return Math.round(shWallet() / CUR.per); }
  };
  Y.shop = {
    owns: function (key, id) { if (id != null) key += ':' + id; try { fcSync(); } catch (e) { } var p = String(key || '').split(':'); return shOwn(p[0], p[1]); },
    open: function (key) { shOpen(true,key); },
    add: function (cat, list) { var g = shCat(cat); if (!g || !list) return; (list || []).forEach(function (x) { if (!x || !x[0] || shItem(cat, x[0])) return; g.items.push([String(x[0]), String(x[1] || x[0]), priceCurve(Math.max(300000, Math.round((+x[2] || 5000) * 100))), x[3] || '📣']); }); if (SH_OPEN) shDraw(); },
    wallet: function () { try { fcSync(); } catch (e) { } return Math.round(shWallet() / CUR.per); },   // wallet-v4
    settle: function () { try { fcSync(); } catch (e) { } setShow(true); },
    eq: function (cat) { var v = shEq(cat); return v && v !== 'base' ? v : ''; }   // actually worn; body also gets ysk-<cat>-<id> and a 'yagobi:skins' event
  };
  // v520menu: the coin achievements and 명장면 cards on 야고비's own screens (업적 · 카드 앨범 · 대시보드)
  function fcEnsure() { try { fcSync(); } catch (e) { } try { return !!shop(); } catch (e) { return false; } }
  function fcV520() { var s = shop(); if (!s) return; achSt(); var A = s.ach; if (A.v520 || !A.init) return; A.v520 = 1;   // new steps already passed on an old career are marked, not paid (no flood)
    ACH.forEach(function (a) { if (a[0] !== 'dex' && a[0] !== 'deck') return; var lv = achLevel(a); for (var t = 1; t <= lv; t++) if (!A.got[a[0] + '.' + t]) A.got[a[0] + '.' + t] = -1; }); fcSave(true); }
  function cardPut(kind, icon, title, sub) { var s = shop(); if (!s) return; if (C) return cardAdd(kind, icon, title, sub); s.cards = s.cards || [];
    var c = { no: (s.cardN = (s.cardN || 0) + 1), kind: kind, icon: icon, title: title, sub: sub || '', quote: '', opp: '', sc: '', min: 0, day: String((Y.state && Y.state.data && Y.state.data.gameDate) || '').slice(0, 10), lines: [] };
    s.cards.unshift(c); if (s.cards.length > 80) s.cards.length = 80; achAdd('card', 1); fcSave(true); }
  // v522x: 👕 룩 · 🐷 저금통 · 📖 도감 · 🏆 각인 · ↩ 환불 live in mod-shopx.js; it reads the shop through this handle
  // The shop edits a detached copy. Publishing a shared purchase needs only the shared key.
  function shLedgerKey() { return shopShared() ? SHOP_ALL : FC_KEY; }
  function shWritable() {
    var d = Y.state && Y.state.data;
    return !IS_OV && d && !d.archive && FC && FC_KEY && FC_KEY === fcKeyOf(d) && FC_SHARED === shopShared();
  }
  function shStore(edit) {
    if (!shWritable() || shStore.busy) return false;
    shStore.busy = true;
    try {
      var key = shLedgerKey(), before = Y.records.get(key);
      shMerge();
      var live = FC.shop, copy = JSON.parse(JSON.stringify(live));
      if (edit(copy) === false || live !== FC.shop || !shWritable() || key !== shLedgerKey() || Y.records.get(key) !== before) return false;
      copy.rev = Math.max(Date.now(), (+live.rev || 0) + 1);
      if (Y.saveJson(key, FC_SHARED ? copy : Object.assign({}, FC, { shop: copy })) === false) return false;
      Object.keys(live).forEach(function (k) { if (!(k in copy)) delete live[k]; });
      Object.assign(live, copy);
      fcBase();
      return true;
    } catch (e) { return false; }
    finally { shStore.busy = false; }
  }
  function shLedgerSync() {
    if (IS_OV || !fcEnsure()) return null;
    shMerge();
    seaSync();
    if (shWritable() && !FC.shop.ret4) {
      var ok = shStore(function (s) {
        if (s.ret4) return false;
        var d = Y.state.data, day = d.gameDate || d.date, a = day && shDeal();
        if (a && a.day === String(day)) s.shop2Deal = { key: a.c + '.' + a.id, day: a.day, price: shPrice(a.c, a.id) / CUR.per };
        shRetire(s, RET_WAVES.filter(function (w) { return w[0] === 'ret4'; })[0]);
      });
      var r = FC.shop.ret4;
      if (ok && r && r.n) {
        try { shApply(); if (Y.onNote) Y.onNote('🪙', '상점 정리 · 산 값 그대로 돌려받았어요', r.why + ' · +' + (r.v / CUR.per).toLocaleString('ko-KR') + ' Y'); } catch (e) { }
      }
    }
    return FC.shop;
  }
  Y.shop.__x = { titleRows: titleList, sample: shSample, bridge: { family: ysItem, slots: YS_PARTS.slice(), covers: ysCovers, solo: ysSolo, fold: ysFold, receipts: ysReceipts, key: shLedgerKey, sync: shLedgerSync, store: shStore, shared: shopShared, mode: shopMode, season: seaSync, shAllOff: shAllOff, audio: function (id) { if (shItem('horn', id)) shSound('h-' + id); } }, sh4: SH4, txt: SH4_TXT, quiet: QUIET, econK: ECON_K, retire: RETIRE, potAdd: potAdd, potPay: potPay, demo: shDemo, shop: shop, cat: shCat, item: shItem, own: shOwn, eq: shEq, apply: shApply, draw: shDraw, save: function () { fcSave(true); }, ensure: fcEnsure, won: won, wonN: wonN, wallet: shWallet, perMatch: shPerMatch, price: shPrice, tier: tierFor, secret: shSecret, secOpen: shSecOpen, sets: SETS, SHOP: SHOP, SECRET: SECRET, CUR: CUR, ui: SH_UI, sample: shSample, isOpen: function () { return SH_OPEN; }, ov: IS_OV, reqOk: shReqOk, wait: shWait, econ: econCalc, noPay: noPay, career: function () { return FC_KEY; }, hide: SH_HIDE, hideIt: SH_HIDE_IT, paid: function () { return (FC && FC.paid) || {}; }, ba: function () { stgBA(); }, kept: function () { return !!STG_KEEP; }, pre: function (o) { if (SH_OPEN && Y.shop.shop2) Y.shop.shop2.preview(o); }, peek: function (on) { SH_PEEK = !!on; shDraw(); } };
  try { if (window.YG && YG.loadMod) YG.loadMod('shopx'); } catch (e) { }
  Y.ybx_ = { shop: shop, wallet: shWallet, cap: ybCap, chips: ybChips, pay: ybPay, save: function () { fcSave(true); }, merge: function () { try { shMerge(); } catch (e) { } }, C: function () { return C; }, sys: function (t, dl) { if (C) sys('mod', t, { raw: 1 }, dl || 0); }, won: won, wonN: wonN, cfg: cfg, noPay: noPay, lead: function () { return !((TIMER && !LEAD) || (IS_OV && !LEAD)); }, short: shortName, last: last, nm: ttNm, odd3: ttOdd3, next: ybpNext, nextAny: function (d) { return ((d && d.next) || [])[0] || null; }, games: ybpGames, live: ybpLive, rf: rfAll, dayN: ybpDay, day: ttDay, sea: potCur, cur: CUR, plFans: function () { var L = plGet(); return L && L.m ? Object.keys(L.m) : []; }, bet: function (k, x) { try { return Y.fcBet && Y.fcBet(k, x); } catch (e) { } }, paint: function () { try { paint(); } catch (e) { } }, sync: function () { try { fcSync(); } catch (e) { } }, ck: ttCk, capTx: ybCapTx };   // yb-up-v1 handle for mod-ybx
  try { if (QUIET && window.YG && YG.loadMod) YG.loadMod('ybx'); } catch (e) { }   // yb-up-v1: YagoBet 조합 · 다음 골 · 스코어 6 · 부스트 (lazy, after this module)
  // 코인샵 3차 pieces for mod-shop3.js (the three new tabs + their pickers)
  Y.shop.__x3 = { x3: x3, tg: x3Tg, ck: x3Ck, spend: x3Spend, log: x3Log, USE: USE, SEA: SEA_ED, yy: seaYY, lab: seaLab, mirror: x3Mirror, LV: LV_CATS, buy: shBuy, potDue: potDue, potCur: potCur, has: fcHas, ovp: function () { return OVP_CATS.slice(); }, grp: SH_GRP, hid: shHid, wornHtml: function () { return shWornHtml(); }, potK: POT_K, ready: USE_READY, sync: function () { if (C && TIMER && (!leadNow() || C.syncAt)) { try { if (Y.state && Y.state.data) fcLoad(Y.state.data); } catch (er) { } } try { shMerge(); } catch (e) { } } };
  Y.shop.hist = function () { var s = fcEnsure() && shop(); if (!s) return null; var P = s.paid || {}, buys = Object.keys(P).filter(function (k) { return P[k] && P[k][0] > 0 && P[k][1]; }).sort(function (a, b) { return P[b][1] - P[a][1]; }).slice(0, 10).map(function (k) { var q = k.split('.'), it = shItem(q[0], q.slice(1).join('.')), g = shCat(q[0]); return { at: P[k][1], pr: P[k][0], nm: (g ? String(g.name || '').replace(/^\S+\s+/, '') + ' · ' : '') + (it ? it[1] : q.slice(1).join('.')) }; });   // ycl-v1
    if (s.x3 && s.x3.log) { buys = buys.concat(s.x3.log.filter(function (x) { return x && x.pr > 0; }).map(function (x) { return { at: x.at, pr: x.pr, nm: x.nm }; })).sort(function (a, b) { return b.at - a.at; }).slice(0, 10); }   // 코인샵 3차: 한 번 쓰기 · 다듬기 · 큰 목표 고르기
    return { log: (s.log || []).slice(0, 10), bets: (s.betLog || []).slice(0, 20), ybet: (s.ttLog || []).slice(0, 10), ybS: ttSea(s, potCur()), buys: buys, earned: s.earned || 0, spent: s.spent || 0, wallet: shWallet(), per: CUR.per }; };
  // ⚡ 무게 · 🎚 스킨 레벨 (mod-shoplv.js): not needed at kick-off, so it loads when the shop opens or on the first idle moment after 20 s
  // (well before full time, where it counts skin missions); keeps the match start as light as before
  function lvLoad() { try { if (window.YG && YG.loadMod) YG.loadMod('shoplv'); } catch (e) { } }
  // lv-lazy-v2 (야고비 6): only someone wearing a shop look needs it before the shop opens (auto-lite, Lv counter). Everyone else
  // never loads it until they open the shop; a skin mission at full time loads it then and counts the match.
  function lvNeed() { try { var s = shop(), E = s && s.eq; return !!E && Object.keys(E).some(function (k) { return E[k] && E[k] !== 'base'; }); } catch (e) { return false; } }
  function lvSettled(sc, info) { var X = Y.shop && Y.shop.__ext; if (X && X.settled) { shExt('settled', sc, info); return; } if (IS_OV || !lvNeed() || !(window.YG && YG.loadMod)) return; try { YG.loadMod('shoplv', function () { shExt('settled', sc, info); }); } catch (e) { } }
  if (!IS_OV) setTimeout(function () { if (!lvNeed()) return; if (window.requestIdleCallback) requestIdleCallback(lvLoad, { timeout: 10000 }); else lvLoad(); }, 20000);
  // shop10-v1 (v8 남은 새 상품: HT 보드 · 개막 · 세리머니 · 다음 경기 카드 · 스카우팅 보드 · 포스터 마감 · 플랩 점수판, mod-shop10.js):
  // loads when the shop opens, or on an idle moment when one of them is worn and no match is live (never mid-match: v8 0006 weight rule)
  function sh10Need() { try { var E = (shop() || {}).eq || {}; return E.sbst === 'flip' || SH10.some(function (k) { return E[k] && E[k] !== 'base'; }); } catch (e) { return false; } }
  function sh10Load(cb) { try { if (window.YG && YG.loadMod) YG.loadMod('shop10', cb); } catch (e) { } }
  if (!IS_OV) (function sh10Idle(n) { setTimeout(function () { if (!sh10Need() || Y.mods && Y.mods.shop10) return; var d = (Y.state && Y.state.data) || {}, m = d.liveMatch && d.liveMatch.match; if (m && m.live) { if (n < 40) sh10Idle(n + 1); return; } if (window.requestIdleCallback) requestIdleCallback(function () { sh10Load(); }, { timeout: 10000 }); else sh10Load(); }, n ? 60000 : 25000); })(0);
  Y.shop.catalog = function () { return SHOP.map(function (g) { var m = String(g.name || '').match(/^(\S+)\s+(.*)$/); return { cat: g.cat, icon: m ? m[1] : '🛍', name: m ? m[2] : g.name, items: (g.items || []).map(function (i) { var has = shOwn(g.cat, i[0]), included = has && ysItem(g.cat, i[0]) && g.cat !== 'ovset' && shOwn('ovset', i[0]);
    return { id: i[0], name: i[1], price: Math.round((+i[2] || 0) / CUR.per), own: has && !included, included: included }; }) }; }); }; // ideasPack
  Y.shop.grant = function (n, why) { var s = fcEnsure() && shop(); if (!s || !(n > 0) || noPay()) return 0;   /* replay-v2 */ var raw = Math.round(n * CUR.per); if (QUIET && /카드 레벨업|올해의 순간/.test(why || '')) { potAdd(s, potCur(), Math.round(raw / POT_K)); fcSave(true); return n; }   /* album-v1: card coins wait for the season record reward */ s.earned = (s.earned || 0) + raw; s.xtra = s.xtra || {}; s.xtra[why || '보너스'] = (s.xtra[why || '보너스'] || 0) + raw; fcSave(true); return n; }; // ideasPack: 공약 · 시즌 트랙 보상 (not in s.log, so the per-match average stays)
  Y.shop.perMatch = function () { try { fcEnsure(); return Math.round(shPerMatch() / CUR.per); } catch (e) { return 0; } }; // ideasPack
  Y.shop.addReq = function (cat, list) { var g = shCat(cat); if (!g || !list) return; list.forEach(function (x) { if (!x || !x[0] || shItem(cat, x[0])) return; g.items.push([String(x[0]), String(x[1]), Math.round((+x[2] || 0) * CUR.per), x[3], x[4]]); if (cat === 'flag' && x[5]) FLAG_ST[x[0]] = x[5]; }); if (SH_OPEN) shDraw(); }; // ideasTrack: price in Y코인 as shown, no curve
  Y.shop.give = function (cat, id) { if (cat === 'ptdeco' && shItem(cat, id)?.[4] === 'pt127:' + id) return false; var s = fcEnsure() && shop(); if (!s || !shItem(cat, id) || shOwn(cat, id)) return false; s.own[cat + '.' + id] = 1;
    if (ysItem(cat, id)) {
      s.paid = s.paid || {};
      s.paid[cat + '.' + id] = [0, Date.now()];
      ysFold(s, id);
      s.rev = Math.max(Date.now(), (+s.rev || 0) + 1);
    }
    fcSave(true); try { shApply(); } catch (e) { } if (SH_OPEN) shDraw(); return true; }; // ideasTrack
  Y.shop.wearOverlay = ysWear;
  Y.shop.buy = function (c, id) { if (IS_OV || !/^(ptdeco|ptknit|pfin)$/.test(String(c)) || !id || id === 'base' || (Y.state?.data?.archive || Y.state?.data?.preview)) return false;   /* pt-buy-v2b (Fable 14): archived (read-only) save never charges; pt-buy-v2: spending is not earning; noPay()/repOn blocked buys for 2 h after a replayed match */ try { if (!fcEnsure()) return false; fcSync(); return shBuy(c, id) === true; } catch (e) { return false; } };   // pt-buy-v1: 픽셀 타운 마을 상점 only (decor/knit/postcard finish), same wallet + receipts as the big shop
  Y.shop.owns = function (cat, id) { if (id == null) { var pair = String(cat).split(':'); cat = pair[0]; id = pair[1]; } try { fcEnsure(); return shOwn(cat, id); } catch (e) { return false; } }; // ideasTrack
  Y.shop.sndSet = function (v) { try { var s = fcEnsure() && shop(); if (s) { s.rev = Date.now(); s.snd = !!v; fcSave(true); } } catch (e) { } };   // mute-all-v1
  Y.shop.sndOn = function () { try { var s = fcEnsure() && shop(); return !!(s && s.snd); } catch (e) { return false; } };
  Y.shop.achPage = function () { if (!fcEnsure()) return '<p class="empty">Y코인 업적을 읽는 중이에요.</p>'; try { fcV520(); achCheck(); } catch (e) { } return achHtml(); };
  Y.shop.stamps = function (sea) { try { var s = fcEnsure() && shop(), H = s && s.ach && s.ach.hm; return H ? (H[String(sea || '').slice(0, 9)] || []).slice() : []; } catch (e) { return []; } };   // album-v2
  Y.shop.titles = function () { try { if (!fcEnsure()) return []; titleTick(); return titleList(); } catch (e) { return []; } };   // title-ach-v1
  Y.shop.wearTitle = function (id) { var s = fcEnsure() && shop(); if (!s || !shItem('title', id) || !shOwn('title', id)) return false; s.eq = s.eq || {}; s.eq.title = id; s.rev = Date.now(); fcSave(true); try { shApply(); } catch (e) { } wtMirror(); return true; };
  // dk-ttl-v1 (트리니티 pick ②): the worn 칭호 mirrored per career, so the 시즌 덱's 12번째 칸 reads it without loading this module
  function wtMirror() { try { var d = Y.state && Y.state.data, s = shop(); if (!d || !s || IS_OV) return; var id = (s.eq || {}).title || 'base', it = shItem('title', id), k = 'yagobi.wtitle.' + (d.career || d.club || ''), o = Y.loadJson(k, null) || {};
    if (o.id === id && o.name === (it ? it[1] : '')) return; Y.saveJson(k, { id: id, name: it ? it[1] : '', icon: it ? it[3] : '' }); } catch (e) { } }
  Y.shop.achFresh = function () { try { var s = fcEnsure() && shop(); return s && s.ach ? s.ach.fresh || 0 : 0; } catch (e) { return 0; } };
  Y.shop.nextAch = function () { if (!fcEnsure()) return null; var best = null;
    ACH.forEach(function (a) { if (a[6] === 'stamp' || ACH_CUT[a[0]] || QUIET && QX[a[0]]) return; var lv = achLevel(a); if (lv >= 5) return; var m = a[0] === 'coin' ? 100 : 1, v = achVal(a[0]), nx = a[4][lv] * m, pv = lv ? a[4][lv - 1] * m : 0, p = (v - pv) / Math.max(1, nx - pv);
      if (!best || p > best.p) best = { p: p, icon: a[1], name: a[2], tier: ACH_T[lv + 1][0], left: a[0] === 'coin' ? wonT(nx - v) : achFmt(a, Math.max(1, Math.ceil((nx - v) / m))) }; });
    return best; };
  Y.shop.cardsPage = function () { if (!fcEnsure()) return ''; var L = shop().cards || []; if (!L.length) return cardsStrip(); return '<div class="fcd-grid">' + L.map(function (c) { return cardHtml(c); }).join('') + '</div>'; };
  Y.shop.hidden = function (k) { if (fcEnsure()) achHidden(k); };
  Y.shop.trophy = function (name, comp) { if (!fcEnsure()) return; var s = shop(); s.trc = s.trc || {}; var key = String(comp || '') + '|' + name; if (s.trc[key]) return; s.trc[key] = Date.now(); cardPut('leg', '🏆', String(name || '우승') + ' 우승', String(comp || '') + ' · 트로피룸에 진열'); achHidden('trophy'); try { if (typeof chBump === 'function') chBump(15, '우승'); } catch (e) { } fcSave(true); };
  // 🎬 stage + shop polish CSS (2026-12-03: 미리보기 무대, nothing clipped in the shop, a big wallet)
  (function () {
    if (IS_OV || document.getElementById('ysk-stgcss')) return;
    var r = '#ysk-stage{position:fixed;inset:0;z-index:9002;display:flex;align-items:center;justify-content:center;background:rgba(var(--uin5r, 4, 7, 14), .72);backdrop-filter:blur(3px);animation:shIn .2s ease-out}'
      + '#ysk-stage .stg-box{width:min(1240px,calc(100vw - 32px));height:min(760px,calc(100vh - 32px));display:flex;flex-direction:column;border-radius:16px;overflow:hidden;background:var(--uin7, #0b111c);border:1px solid rgba(var(--uic8_14_1r, 96, 165, 250), .35);box-shadow:0 24px 80px rgba(0,0,0,.6)}'
      + '#ysk-stage .stg-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 14px;background:var(--uin9, #121a2a);border-bottom:1px solid rgba(255,255,255,.07)}'
      + '#ysk-stage .stg-bar>span{font-size:15px;color:var(--uin38, #e8edf5);display:flex;align-items:baseline;gap:10px;min-width:0}#ysk-stage .stg-bar>span b{color:var(--uic3_18_1, #fde68a)}#ysk-stage .stg-bar small{font-size:11.5px;color:var(--uin27, #8b97ad)}'
      + '#ysk-stage .stg-bar>div{display:flex;gap:6px;flex-shrink:0}#ysk-stage .stg-bar button{font:inherit;font-size:12.5px;font-weight:700;padding:7px 12px;border-radius:9px;cursor:pointer;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:var(--uin38, #e8edf5)}'
      + '#ysk-stage .stg-bar button.primary{background:linear-gradient(135deg,var(--uic2_15_2, #f59e0b),var(--uic3_17_2, #fbbf24));color:var(--uin8, #1b1406);border-color:var(--uic3_17_2, #fbbf24)}#ysk-stage .stg-bar button[disabled]{opacity:.55;cursor:default}'
      + '#ysk-stage .ysk-stg{position:relative;flex:1;min-height:0;display:flex!important;flex-direction:column;gap:10px;padding:12px;overflow:hidden;isolation:isolate}#ysk-stage .stg-band{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 260px;gap:10px;flex:none}#ysk-stage .stg-band .stg-sb{min-height:84px;background:linear-gradient(135deg,rgba(var(--acc-rgb,229,72,77),.28),rgba(var(--uin7r, 10, 15, 26), .9))}#ysk-stage .stg-co{padding:8px 12px;border-radius:12px;background:rgba(var(--uin8r, 14, 20, 33), .92);border:1px solid rgba(255,255,255,.08);font-size:12px;color:var(--uin38, #e8edf5)}#ysk-stage .stg-co b{color:var(--uic3_17_2, #fbbf24);font-size:12px}#ysk-stage .stg-co small{color:var(--uin27, #8b97ad);font-weight:600}#ysk-stage .stg-co p{margin:4px 0 0;line-height:1.4}#ysk-stage .stg-yg>.stg-flow{position:relative;flex:none;padding:6px 12px;border-radius:12px;background:rgba(var(--uin8r, 14, 20, 33), .88);border:1px solid rgba(255,255,255,.07)}#ysk-stage .stg-yg>.stg-flow h6{margin:0 0 2px;font-size:11.5px;color:var(--uin27, #8b97ad)}#ysk-stage .stg-yg>.stg-flow .sh-flow{height:58px}#ysk-stage .stg-cols{position:relative;flex:1;min-height:0;display:grid;grid-template-columns:300px minmax(0,1fr) 300px;gap:12px}#ysk-stage .stg-mid .stg-pitch{flex:1}#ysk-stage .stg-tac{flex:none;padding:8px 10px;border-radius:12px;background:rgba(var(--uin8r, 14, 20, 33), .88);border:1px solid rgba(255,255,255,.07)}#ysk-stage .stg-tac h6{margin:0 0 6px;font-size:11.5px;color:var(--uin27, #8b97ad)}#ysk-stage .stg-tac>div{display:flex;flex-wrap:wrap;gap:5px}#ysk-stage .stg-tac span{font-size:11.5px;padding:4px 9px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);color:var(--uin38, #e8edf5)}#ysk-stage .stg-men h6 i{font-style:normal;color:var(--uic1_13_2, #ef4444);margin-left:6px;font-size:10.5px}#ysk-stage .stg-fm{background:var(--uin5, #05080c)}#ysk-stage .stg-3d{position:absolute;inset:0;z-index:-1;background:radial-gradient(ellipse 80% 40% at 50% 0,rgba(var(--uin40r, 255, 255, 230), .18),transparent 70%),linear-gradient(180deg,var(--uin7, #0b1220) 0 22%,var(--uin13, #1d3a20) 22%,var(--uic5_9_1, #2f6b35) 60%,var(--uic5_9_1, #285c2e))}#ysk-stage .stg-3d i{position:absolute;left:8%;right:8%;top:30%;bottom:-20%;border:2px solid rgba(255,255,255,.45);border-bottom:0;transform:perspective(600px) rotateX(48deg);transform-origin:50% 0}#ysk-stage .stg-3d::after{content:"";position:absolute;left:50%;top:62%;width:220px;height:70px;margin:-35px 0 0 -110px;border:2px solid rgba(255,255,255,.4);border-radius:50%}#ysk-stage .stg-3d i::after{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:2px solid rgba(255,255,255,.4)}#ysk-stage .stg-3d i{left:14%;right:14%;top:34%;bottom:-40%}#ysk-stage .stg-ovp{position:relative;width:440px;display:flex;flex-direction:column;gap:6px}#ysk-stage .stg-ovp .stg-cap .sh-cap{min-height:70px}#ysk-stage .stg-ovs{display:flex;gap:14px;padding:7px 12px;border-radius:10px;background:rgba(var(--uin6r, 8, 12, 20), .85);font-size:12px;color:var(--uin35, #cbd5e1)}#ysk-stage .stg-ovs span:first-child{color:var(--uic1_13_2, #ef4444);font-weight:800}#ysk-stage .stg-ovs b{color:#fff}#ysk-stage .stg-ovf{padding:8px 12px;border-radius:10px;background:rgba(var(--uin6r, 8, 12, 20), .78)}#ysk-stage .stg-ovf h6{margin:0 0 4px;font-size:12px;color:var(--uin38, #e8edf5)}#ysk-stage .stg-ovf h6 small{color:var(--uin27, #8b97ad);font-weight:600}#ysk-stage .stg-ovf p{margin:2px 0;font-size:12.5px;color:var(--uin38, #e8edf5)}#ysk-stage .stg-fmsb{position:absolute;top:14px;left:50%;transform:translateX(-30%);display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:12px;background:rgba(var(--uin6r, 8, 12, 20), .8)}#ysk-stage .stg-fmgoal{position:absolute;left:58%;top:58%;width:2px;height:2px}#ysk-stage .stg-fmgoal>.stg-tag{white-space:nowrap;top:-90px;right:auto;left:0;transform:translateX(-50%)}#ysk-stage .stg-note{position:absolute;left:12px;right:12px;bottom:8px;margin:0;font-size:11.5px;color:var(--uin35, #cbd5e1);text-align:center;background:rgba(0,0,0,.55);padding:5px 10px;border-radius:8px}'
      + '#ysk-stage .stg-real{overflow:auto!important;display:block!important;padding:24px 14px 14px}#ysk-stage .stg-real>.mtc-live,#ysk-stage .stg-real>*{zoom:.86}#ysk-stage .stg-real .card.fc{min-height:420px}#ysk-stage .stg-real .mtc-sb{position:relative}#ysk-stage .stg-real .stg-goal{z-index:40}#ysk-stage .stg-real .stg-tag{top:6px;right:12px}#ysk-stage .stg-bar button.stg-ba{border-color:var(--uic8_14_1, #60a5fa);color:var(--uin35, #bfdbfe)}#ysk-stage .stg-bar button.stg-ba.on{background:var(--uin11, #1e293b);color:var(--uic3_18_1, #fde68a);border-color:var(--uic3_17_2, #fbbf24)}#ysk-stage .stg-nopitch{min-height:160px;display:flex;align-items:center;justify-content:center}'
      + '#ysk-stage .stg-bgw{position:absolute;inset:0;z-index:-1}#ysk-stage .stg-bgw .sh-bg{position:absolute;inset:0;width:auto;height:auto;border-radius:0;display:block}#ysk-stage .stg-bgw .sh-bg i{position:absolute;inset:0;width:auto;height:auto;border-radius:0;opacity:.55}'
      + '#ysk-stage .stg-on{outline:2px solid var(--uic3_17_2, #fbbf24);outline-offset:3px;box-shadow:0 0 0 6px rgba(var(--uic3_17_2r, 251, 191, 36), .12),0 0 30px rgba(var(--uic3_17_2r, 251, 191, 36), .25)!important}#ysk-stage .stg-bgw.stg-on{outline-offset:-8px}'
      + '#ysk-stage .stg-tag{position:absolute;z-index:5;top:-11px;right:10px;font-style:normal;font-size:11px;font-weight:800;padding:2px 9px;border-radius:999px;background:var(--uic3_17_2, #fbbf24);color:var(--uin8, #1b1406);box-shadow:0 4px 12px rgba(0,0,0,.4)}'
      + '#ysk-stage .ysk-stg>.stg-tag{top:8px;right:auto;left:50%;transform:translateX(-50%)}#ysk-stage .stg-chat>.stg-tag{right:auto;left:12px}#ysk-stage .ysk-stg{padding-top:24px}'
      + '#ysk-stage .card.fc{overflow:visible;position:relative;margin:0;display:flex;flex-direction:column;min-height:0;height:auto}#ysk-stage .card.fc .fc-body{flex:1;height:auto;min-height:0}'
      + '#ysk-stage .card.fc .fc-list{flex-direction:column;justify-content:flex-end;overflow:hidden}#ysk-stage .fc-rows{gap:4px}'
      + '#ysk-stage .fc-al{animation:none}#ysk-stage .fc-al:not(.stg-al){animation:fcAl 7s ease both}'
      + '#ysk-stage .stg-mid{display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0}'
      + '#ysk-stage .stg-sb{position:relative;display:flex;align-items:center;justify-content:center;gap:14px;padding:10px;border-radius:12px;background:rgba(var(--uin7r, 10, 15, 26), .8)}#ysk-stage .stg-tm{font-size:14px;font-weight:800;color:var(--uin38, #e8edf5);min-width:90px;text-align:center}'
      + '#ysk-stage .stg-sb .sh-sb,#ysk-stage .stg-sb .sh-sbst{transform:scale(1.35);transform-origin:center}'
      + '#ysk-stage .stg-pitch{position:relative;flex:1;min-height:0;border-radius:14px}#ysk-stage .stg-field{position:absolute!important;inset:0;width:auto!important;height:auto!important;border-radius:14px;overflow:hidden;aspect-ratio:auto!important}#ysk-stage .stg-field svg{position:absolute;inset:0;width:100%;height:100%}#ysk-stage .ypt-ln{fill:none;stroke:rgba(255,255,255,.75);stroke-width:2.5}#ysk-stage .ypt-ln .dot{fill:rgba(255,255,255,.8)}#ysk-stage .stg-dot{position:absolute;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:var(--uin37, #e2e8f0);border:2px solid var(--uin7, #0b1020);box-shadow:0 2px 6px rgba(0,0,0,.4)}#ysk-stage .stg-dot.us{background:var(--uic1_13_2, #ef4444)}#ysk-stage .stg-ball{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px var(--uin7, #111),0 3px 6px rgba(0,0,0,.5)}'
      + '#ysk-stage .stg-goal{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(0);z-index:30;pointer-events:none}#ysk-stage .stg-goal .sh-goal{display:flex!important;align-items:center;justify-content:center;width:300px!important;height:120px!important;border-radius:18px!important;font-size:52px!important;box-shadow:0 12px 40px rgba(0,0,0,.6)}#ysk-stage .stg-goal .sh-goal b{font-size:52px!important}'
      + '#ysk-stage .stg-goal.go{animation:stgGoal 2.6s ease-out both}@keyframes stgGoal{0%{transform:translate(-50%,-50%) scale(0);opacity:1}18%{transform:translate(-50%,-50%) scale(1.15);opacity:1}30%,82%{transform:translate(-50%,-50%) scale(1);opacity:1}100%{transform:translate(-50%,-50%) scale(0);opacity:0}}'
      + '#ysk-stage .stg-cap{position:relative;border-radius:12px}#ysk-stage .stg-cap .sh-cap{height:auto;min-height:62px;width:auto;padding:10px 14px}#ysk-stage .stg-cap .sh-cap em{white-space:normal;font-size:13px;line-height:1.4}'
      + '#ysk-stage .stg-side{display:flex;flex-direction:column;gap:12px;min-height:0}#ysk-stage .stg-side>div{position:relative;padding:10px 12px;border-radius:12px;background:rgba(var(--uin8r, 14, 20, 33), .88);border:1px solid rgba(255,255,255,.07)}'
      + '#ysk-stage .stg-side h6{margin:0 0 6px;font-size:11.5px;color:var(--uin27, #8b97ad);font-weight:800}'
      + '#ysk-stage .stg-man{display:grid!important;grid-template-columns:22px minmax(0,1fr) auto!important;grid-template-areas:none!important;align-items:center;gap:6px;padding:4px 0!important;min-height:0!important;height:auto!important;font-size:12.5px;color:var(--uin38, #e8edf5)}#ysk-stage .stg-man>*{grid-area:auto!important;position:static!important;width:auto!important}#ysk-stage .stg-man b{white-space:nowrap;overflow:visible;font-weight:700;writing-mode:horizontal-tb}#ysk-stage .stg-man i{font-style:normal;color:var(--uin27, #8b97ad);font-size:11px}'
      + '#ysk-stage .stg-man .rt{display:inline-block;min-width:34px;text-align:center;padding:2px 6px;border-radius:6px;font-weight:800;font-size:12px;background:var(--uin15, #334155);color:#fff}'
      + '#ysk-stage .stg-man .rt.hi{background:var(--uic5_13_2, #16a34a)}#ysk-stage .stg-man .rt.mid{background:var(--uic4_13_2, #65a30d)}#ysk-stage .stg-man .rt.lo{background:var(--uic3_14_1, #ca8a04)}#ysk-stage .stg-man .rt.bad{background:var(--uic1_12_2, #dc2626)}'
      + '#ysk-stage .stg-flow .sh-flow{display:block;width:100%;height:96px;border-radius:8px}#ysk-stage .stg-flow .sh-flow svg{width:100%;height:100%}'
      + '#ysk-stage .stg-wid{display:grid!important;grid-template-columns:1fr 1fr;gap:6px}#ysk-stage .stg-w{display:grid;grid-template-columns:auto 1fr;column-gap:6px;align-items:center;padding:5px 6px;border-radius:8px;background:rgba(255,255,255,.04)}'
      + '#ysk-stage .stg-w u{text-decoration:none;font-size:18px;grid-row:span 2}#ysk-stage .stg-w small{font-size:9.5px;color:var(--uin27, #8b97ad);line-height:1.2}#ysk-stage .stg-w b{font-size:11px;color:var(--uin38, #e8edf5);line-height:1.2}'
      + '@media (max-width:980px){#ysk-stage .stg-cols{grid-template-columns:260px minmax(0,1fr)}#ysk-stage .stg-side{display:none}}'
      // 🛍 shop v3 (jacob 2026-12-03 "팝업을 가운데 · 가로 메뉴는 위"): a centred window, groups + kinds as two tab rows on top,
      // colours from the chosen 전체 테마 (--sh-a accent) so the shop wears the same look as the app
      + '#ysk-shopbg{position:fixed;inset:0;z-index:8999;background:rgba(var(--uin5r, 3, 6, 12), .66);backdrop-filter:blur(3px);animation:shFade .2s ease-out}@keyframes shFade{from{opacity:0}to{opacity:1}}'
      + '#ysk-shop{--sh-a:var(--acc-rgb,251,191,36);top:50%!important;left:50%!important;right:auto!important;bottom:auto!important;transform:translate(-50%,-50%);width:min(1240px,calc(100vw - 40px))!important;height:min(880px,calc(100vh - 40px));border-radius:20px;border:1px solid rgba(var(--sh-a),.32)!important;box-shadow:0 30px 90px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.03),inset 0 1px 0 rgba(255,255,255,.06)!important;overflow:hidden;animation:shPop .22s cubic-bezier(.2,1.2,.4,1)!important;'
      + 'background:radial-gradient(ellipse 70% 40% at 50% -10%,rgba(var(--sh-a),.14),transparent 70%),linear-gradient(180deg,#121a2b,#0b101b)!important}'
      + '@keyframes shPop{from{transform:translate(-50%,-48%) scale(.97);opacity:0}to{transform:translate(-50%,-50%);opacity:1}}'
      + '#ysk-shop [data-shside]{display:none}'
      + '#ysk-shop .sh-hd{display:flex;align-items:center;gap:12px;padding:14px 20px 10px}#ysk-shop .sh-hd>b{flex:1;font-size:20px}'
      + '#ysk-shop .sh-w{display:inline-flex;align-items:center;gap:8px;font-size:22px!important;font-weight:900;padding:6px 16px!important;border-radius:14px}#ysk-shop .sh-w small{font-size:11.5px!important;font-weight:700;color:var(--uic3_18_1, #fcd34d);margin:0!important;opacity:.85}'
      + '#ysk-shop .sh-inc{margin:0 20px 10px;grid-template-columns:auto auto 1fr}#ysk-shop .sh-inc-w{grid-row:span 2;display:grid;align-content:center;gap:1px;padding-right:18px;margin-right:2px;border-right:1px dashed rgba(255,255,255,.14)}'
      + '#ysk-shop .sh-inc-w small{font-size:11px;color:var(--uin29, #9aa6ba)}#ysk-shop .sh-inc-w b{display:flex;align-items:center;gap:6px;font-size:30px;font-weight:900;color:var(--uic3_18_1, #fde68a);line-height:1.1;font-variant-numeric:tabular-nums}#ysk-shop .sh-inc-w em{font-style:normal;font-size:10.5px;color:var(--uin29, #9aa6ba)}'
      + '#ysk-shop .sh-main{display:flex!important;flex-direction:column;flex:1;min-height:0}'
      + '#ysk-shop .sh-cats{flex:none;display:block!important;overflow:visible!important;padding:0 20px 10px!important;border:0!important;border-bottom:1px solid rgba(255,255,255,.07)!important}'
      + '#ysk-shop .sh-grps{display:flex;gap:6px;flex-wrap:wrap}#ysk-shop .sh-grps button{display:inline-flex!important;align-items:center;gap:7px;padding:9px 16px!important;border-radius:12px!important;font-size:14px!important;font-weight:800!important;white-space:nowrap;background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.08)!important;color:var(--uin35, #cbd5e1)}'
      + '#ysk-shop .sh-grps button.on{background:linear-gradient(180deg,rgba(var(--sh-a),.3),rgba(var(--sh-a),.14))!important;border-color:rgba(var(--sh-a),.65)!important;color:#fff!important;box-shadow:0 4px 18px rgba(var(--sh-a),.25)!important}'
      + '#ysk-shop .sh-grps button small{font-size:10.5px;color:var(--uin28, #94a3b8);font-weight:700}#ysk-shop .sh-grps button.on small{color:var(--uic3_18_1, #fde68a)}'
      + '#ysk-shop .sh-subs{display:flex;gap:5px;flex-wrap:wrap;margin-top:9px}#ysk-shop .sh-subs button{display:inline-flex!important;align-items:center;gap:6px;padding:5px 11px!important;border-radius:999px!important;font-size:12.5px!important;font-weight:700!important;white-space:nowrap;background:transparent!important;border:1px solid rgba(255,255,255,.1)!important;color:var(--uin31, #aab6ca);box-shadow:none!important}'
      + '#ysk-shop .sh-subs button.on{background:rgba(var(--sh-a),.16)!important;border-color:rgba(var(--sh-a),.6)!important;color:var(--uic3_18_1, #fde68a)!important}#ysk-shop .sh-subs button small{font-size:10px;color:var(--uin23, #6b7891)}'
      + '#ysk-shop .sh-right{flex:1;min-height:0}#ysk-shop .sh-tools{padding:10px 20px 8px}#ysk-shop .sh-body{padding:0 20px 16px}'
      + '#ysk-shop .sh-items{grid-template-columns:repeat(auto-fill,minmax(158px,1fr))!important;gap:11px!important}'
      + '#ysk-shop .sh-sets{grid-template-columns:repeat(4,minmax(0,1fr))}#ysk-shop .sh-set{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0}#ysk-shop .sh-set small{display:block;white-space:nowrap;line-height:1.3}#ysk-shop .sh-set small+small{color:var(--uin29, #9aa6ba);font-size:10.5px}'
      + '#ysk-shop .sh-dealrow{grid-template-columns:190px minmax(0,1fr)}#ysk-shop .sh-deal{top:6px!important;left:auto!important;right:26px}'
      + '#ysk-shop .sh-g h5{font-size:15px}#ysk-shop .sh-ft{padding:9px 20px}'
      + '#ysk-shop .sh-nk .fc-n{font-size:12px;white-space:nowrap;overflow:visible!important;text-overflow:clip!important;max-width:none!important}#ysk-shop .sh-nk{overflow:visible}'
      // v3 structure: [tabs] / [filters · kinds · cards | detail panel]
      + '#ysk-shop .sh-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) 380px}'
      + '#ysk-shop .sh-side{min-height:0;overflow-y:auto;padding:14px 18px 16px;border-left:1px solid rgba(255,255,255,.07);background:linear-gradient(180deg,rgba(255,255,255,.02),transparent);display:flex;flex-direction:column;gap:12px;scrollbar-width:thin}'
      + '#ysk-shop .sh-side h6{margin:0 0 8px;font-size:12px;font-weight:800;color:var(--uic1_16_1, #fca5a5);display:flex;justify-content:space-between;gap:8px;align-items:baseline}#ysk-shop .sh-side h6 small{font-size:10.5px;color:var(--uin27, #8b97ad);font-weight:700}'
      + '#ysk-shop .sd-pv{padding:12px;border-radius:14px;background:var(--uin8, #0d1320);border:1px solid rgba(255,255,255,.08)}'
      + '#ysk-shop .sd-big{height:170px;display:flex;align-items:center;justify-content:center;border-radius:12px;background:radial-gradient(ellipse at 50% 30%,rgba(var(--sh-a),.12),transparent 70%),var(--uin7, #0a0f19);overflow:hidden}'
      
      + '#ysk-shop .sd-big>.sd-fake{all:unset;display:flex;align-items:center;justify-content:center;width:150px;transform:scale(1.85);pointer-events:none}#ysk-shop .sd-big>.sd-fake>*{margin:0!important}#ysk-shop .sd-big>.sd-fake>.sh-big,#ysk-shop .sd-big>.sd-fake>.sh-emos,#ysk-shop .sd-big>.sd-fake>.sh-ent,#ysk-shop .sd-big>.sd-fake>.sh-fl,#ysk-shop .sd-big>.sd-fake>.sh-sbst,#ysk-shop .sd-big>.sd-fake>.sh-cap{transform:scale(.8)}'
      + '#ysk-shop .sd-big>.sd-live{transform:none!important;width:92%;display:block!important}#ysk-shop .sd-live .card.fc{margin:0;height:auto;overflow:hidden}#ysk-shop .sd-live .fc-body{height:auto!important;min-height:0}#ysk-shop .sd-live .fc-list{overflow:hidden;padding:6px 10px}#ysk-shop .sd-live .fc-m{font-size:12.5px}'
      + '#ysk-shop .sd-big.sd-set{height:auto;flex-wrap:wrap;gap:8px;padding:10px;justify-content:flex-start}#ysk-shop .sd-big.sd-set>span{transform:none;display:grid;gap:3px;justify-items:center;width:calc(25% - 6px)}#ysk-shop .sd-big.sd-set small{font-size:9.5px;color:var(--uin29, #9aa6ba);text-align:center}'
      + '#ysk-shop .sd-act{display:flex;gap:6px;margin-top:9px}#ysk-shop .sd-act button,#ysk-shop .sd-buy button,#ysk-shop .sd-set2 button{flex:1;font:inherit;font-size:12.5px;font-weight:800;padding:9px 10px;border-radius:10px;cursor:pointer;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:var(--uin38, #e8edf5)}'
      + '#ysk-shop .sd-buy{display:flex;gap:8px}#ysk-shop .sd-buy .primary{flex:1.7;background:linear-gradient(180deg,var(--uic3_18_1, #fcd34d),var(--uic2_15_2, #f59e0b));color:var(--uin8, #1b1406);border-color:var(--uic3_17_2, #fbbf24);font-size:14px}#ysk-shop .sd-buy .primary[disabled]{opacity:.6;cursor:default}#ysk-shop .sd-buy .primary small{font-size:11px;font-weight:700}#ysk-shop .sd-buy .ghost.on{color:var(--uic0_16_1, #fda4af);border-color:rgba(var(--uic0_14_2r, 251, 113, 133), .5)}'
      + '#ysk-shop .sd-nm{display:flex;align-items:center;gap:8px}#ysk-shop .sd-nm b{font-size:20px;font-weight:900;color:#fff}'
      + '#ysk-shop .sd-t{font-style:normal;font-size:11px;font-weight:800;padding:2px 8px;border-radius:6px;background:var(--uin15, #334155);color:var(--uin37, #e2e8f0)}#ysk-shop .sd-t.t-r{background:var(--uic9_10_2, #1d4ed8)}#ysk-shop .sd-t.t-e{background:var(--uic10_11_2, #7c3aed)}#ysk-shop .sd-t.t-l{background:var(--uic2_11_1, #b45309);color:var(--uin39, #fff7e6)}#ysk-shop .sd-t.t-m{background:linear-gradient(90deg,var(--uic0_13_2, #ec4899),var(--uic10_12_2, #8b5cf6))}#ysk-shop .sd-t.t-x{background:linear-gradient(90deg,var(--uic10_8_2, #4c1d95),var(--uic9_5_1, #1e1b4b));color:var(--uic3_18_1, #fde68a);border:1px solid var(--uic10_14_1, #a78bfa)}'
      + '#ysk-shop .sd-ds{margin:-4px 0 0;font-size:13px;line-height:1.55;color:var(--uin33, #b8c3d6)}#ysk-shop .sd-wt{margin:-6px 0 0;font-size:11.5px;color:var(--uin27, #8b97ad);text-align:right}'
      + '#ysk-shop .sd-tags{display:flex;flex-wrap:wrap;gap:5px}#ysk-shop .sd-tags span{font-size:11px;font-weight:700;padding:4px 9px;border-radius:8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.08);color:var(--uin35, #cbd5e1)}'
      + '#ysk-shop .sd-set2{padding:11px 12px;border-radius:12px;border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .3);background:rgba(var(--uic3_17_2r, 251, 191, 36), .05)}#ysk-shop .sd-set2 h6{color:var(--uic3_18_1, #fde68a)}#ysk-shop .sd-set2 s{color:var(--uin27, #8b97ad);font-weight:600;font-size:11px}#ysk-shop .sd-set2>div{display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px}#ysk-shop .sd-set2>div span{font-size:11px;padding:3px 8px;border-radius:7px;background:rgba(255,255,255,.05);color:var(--uin35, #cbd5e1)}#ysk-shop .sd-set2>div span.ok{color:var(--uic5_17_1, #86efac)}#ysk-shop .sd-set2 button{width:100%}'
      + '#ysk-shop .sd-road{padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.08);background:var(--uin8, #0d1320)}#ysk-shop .sd-road h6{color:var(--uic3_18_1, #fde68a)}#ysk-shop .sd-road u{display:block;height:6px;border-radius:9px;background:rgba(255,255,255,.08);overflow:hidden;margin-bottom:8px}#ysk-shop .sd-road u i{display:block;height:100%;background:linear-gradient(90deg,var(--uic0_15_2, #f472b6),var(--uic3_17_2, #fbbf24))}'
      + '#ysk-shop .sd-road>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}#ysk-shop .sd-road span{display:grid;font-size:11.5px;font-weight:800;padding:6px 8px;border-radius:8px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);color:var(--uin35, #cbd5e1)}#ysk-shop .sd-road span.ok{color:var(--uic5_17_1, #86efac);border-color:rgba(var(--uic5_17_1r, 134, 239, 172), .3)}#ysk-shop .sd-road span small{font-size:10px;color:var(--uin27, #8b97ad);font-weight:600}'
      + '#ysk-shop .sd-home{padding:14px;border-radius:14px;background:radial-gradient(ellipse at 0 0,rgba(var(--uic3_17_2r, 251, 191, 36), .14),transparent 60%),var(--uin8, #0d1320);border:1px solid rgba(var(--uic3_17_2r, 251, 191, 36), .25)}#ysk-shop .sd-home h6{color:var(--uic3_18_1, #fde68a)}#ysk-shop .sd-w{display:flex;align-items:center;gap:8px;font-size:36px;font-weight:900;color:var(--uic3_18_1, #fde68a);font-variant-numeric:tabular-nums}#ysk-shop .sd-home p{margin:6px 0 0;font-size:12px;color:var(--uin29, #9aa6ba)}'
      + '#ysk-shop .sh-side .sh-inc{margin:0;grid-template-columns:1fr}#ysk-shop .sh-side .sh-inc-w{display:none}#ysk-shop .sh-side .sh-inc-b{justify-content:flex-start}#ysk-shop .sh-side .sh-inc-c{gap:10px}'
      + '#ysk-shop .sh-subs{padding:0 20px 8px;margin:0}'
      + '#ysk-shop .sh-subg{display:flex;flex-direction:column;gap:5px}#ysk-shop .sh-subr{display:grid;grid-template-columns:118px minmax(0,1fr);gap:8px;align-items:start}#ysk-shop .sh-subc{display:flex;gap:5px;flex-wrap:wrap}#ysk-shop .sh-subs button.sh-subf{border-style:dashed!important;color:var(--uin33, #b8c3d6)!important}#ysk-shop .sh-g h5 small.sh-off{color:#fbbf24!important;font-weight:700}#ysk-shop .sh-subh{padding-top:7px;font-size:11px;font-weight:800;color:var(--uin23, #8b97ad);letter-spacing:.02em}@media (max-width:900px){#ysk-shop .sh-subr{grid-template-columns:1fr;gap:3px}#ysk-shop .sh-subh{padding-top:0}}'
      + '#ysk-shop .sh-items{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))!important}'
      + '#ysk-shop .sh-it.pre,#ysk-shop .sh-it.sel{outline:2px solid var(--uic3_17_2, #fbbf24);outline-offset:1px}'
      + '#ysk-shop .sh-top.hasd{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-bottom:6px}#ysk-shop .sh-top .sh-dealbox{margin:0}#ysk-shop .sh-top .sh-dealbox h5{margin-top:4px}#ysk-shop .sh-top .sh-dealrow{grid-template-columns:150px minmax(0,1fr)}#ysk-shop .sh-top .sh-sets{grid-template-columns:repeat(2,minmax(0,1fr));padding:0;align-content:end}'
      + '@media (max-width:1100px){#ysk-shop .sh-split{grid-template-columns:minmax(0,1fr) 320px}#ysk-shop .sh-top.hasd{grid-template-columns:1fr}#ysk-shop .sh-wgoal,#ysk-shop .sh-wgoal0{display:none}}'
      + '@media (max-width:900px){#ysk-shop .sh-inc{grid-template-columns:auto 1fr}#ysk-shop .sh-sets{grid-template-columns:repeat(2,minmax(0,1fr))}}';
    var st = document.createElement('style'); st.id = 'ysk-stgcss'; st.textContent = r; document.head.appendChild(st);
  })();
  // 🎮 깊은 스킨 (jacob 2026-12-03 "롤·발로란트 스킨처럼 모양이 바뀌게"): the top chat tiers change the window's form, not only its colours
  (function () { if (IS_OV || document.getElementById('ysk-deep')) return; var st = document.createElement('style'); st.id = 'ysk-deep'; st.textContent = "body.ysk-chat-champ .mtc-live.full .card.fc{border-radius:6px!important} body.ysk-chat-champ .mtc-live.full .card.fc .fc-hd{position:relative;margin:-1px -1px 0;padding:10px 14px 12px!important;background:linear-gradient(180deg,#f5c542,#b7791f)!important;clip-path:polygon(0 0,100% 0,100% 78%,52% 100%,48% 100%,0 78%);color:#2b1a02!important} body.ysk-chat-champ .mtc-live.full .card.fc .fc-hd .fc-ttl{color:#2b1a02!important;text-shadow:0 1px 0 rgba(255,255,255,.5)!important;-webkit-text-fill-color:#2b1a02!important;background:none!important;letter-spacing:.08em;font-weight:900} body.ysk-chat-champ .mtc-live.full .card.fc .fc-hd .fc-vw{color:#3b2503!important} body.ysk-chat-champ .mtc-live.full .card.fc .fc-tabs button{border-radius:999px!important;margin:2px;padding:3px 12px!important;border:1px solid rgba(245,197,66,.35)!important;box-shadow:none!important} body.ysk-chat-champ .mtc-live.full .card.fc .fc-tabs button.on{background:radial-gradient(circle at 30% 30%,#fff3b0,#f5c542 55%,#b7791f)!important;color:#2b1a02!important;border-color:#fde68a!important} body.ysk-chat-champ .mtc-live.full .card.fc .fc-m{position:relative;border-bottom:1px solid rgba(245,197,66,.12)} body.ysk-chat-champ .mtc-live.full .card.fc .fc-m.fcnew::after,body.ysk-chat-champ .mtc-live.full .card.fc .fc-m:last-child::after{content:\"\";position:absolute;left:0;bottom:-1px;height:1px;width:100%;background:linear-gradient(90deg,transparent,#fde68a,transparent);background-size:200% 100%;animation:dpSweep 1.6s ease-out both} body.ysk-chat-champ .mtc-live.full .card.fc .fc-m.don{border:1px solid #f5c542!important;background:linear-gradient(90deg,rgba(245,197,66,.2),transparent)!important;border-radius:4px} @keyframes dpSweep{from{background-position:100% 0;opacity:1}to{background-position:-100% 0;opacity:.4}} body.ysk-chat-cosmos .mtc-live.full .card.fc{border-radius:22px!important} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-hd{position:relative;padding-bottom:22px!important;background:radial-gradient(ellipse 120% 90% at 50% 210%,#c4b5fd 0 38%,rgba(124,58,237,.9) 42%,rgba(76,29,149,.4) 50%,transparent 62%)!important;border-bottom:0!important} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-hd::after{content:\"\";position:absolute;left:8%;right:8%;bottom:6px;height:2px;border-radius:50%;background:linear-gradient(90deg,transparent,#fff,transparent);box-shadow:0 0 12px #c4b5fd} @keyframes dpHorizon{50%{opacity:.4;transform:scaleX(.8)}} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-tabs{gap:6px} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-tabs button{position:relative;border-radius:999px!important;box-shadow:none!important} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-tabs button.on::before{content:\"\";position:absolute;inset:-3px -8px;border-radius:50%;border:1.5px solid rgba(253,230,138,.8);transform:rotate(-8deg)} @keyframes dpOrbit{to{transform:rotate(352deg)}} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-body{position:relative} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-body::after{content:\"\";position:absolute;left:50%;top:50%;width:420px;height:420px;margin:-210px;pointer-events:none;z-index:0;opacity:.18;background:conic-gradient(from 0deg,transparent,rgba(196,181,253,.35),transparent 30%,rgba(103,232,249,.25),transparent 60%,rgba(244,114,182,.25),transparent);border-radius:50%;-webkit-mask:radial-gradient(circle,#000 10%,transparent 70%)} @keyframes dpSpin{to{transform:rotate(360deg)}} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-list{position:relative;z-index:1} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-m.fcnew{animation:dpComet .7s cubic-bezier(.2,.9,.3,1) both!important;position:relative} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-m.fcnew::before{content:\"\";position:absolute;left:100%;top:50%;width:90px;height:2px;background:linear-gradient(90deg,#fff,transparent);animation:dpTail .7s ease-out both} @keyframes dpComet{from{transform:translateX(60px);opacity:0;filter:blur(2px)}to{transform:none;opacity:1;filter:none}} @keyframes dpTail{from{opacity:1}to{opacity:0;width:0}} body.ysk-chat-cosmos .mtc-live.full .card.fc .fc-m.don{border-radius:999px 14px 14px 999px!important;background:linear-gradient(90deg,rgba(124,58,237,.45),rgba(124,58,237,.05))!important;border:1px solid rgba(196,181,253,.5)!important;box-shadow:0 0 14px rgba(124,58,237,.35)} body.ysk-chat-diamond .mtc-live.full .card.fc{clip-path:polygon(18px 0,calc(100% - 18px) 0,100% 18px,100% calc(100% - 18px),calc(100% - 18px) 100%,18px 100%,0 calc(100% - 18px),0 18px);border-radius:0!important;background:linear-gradient(135deg,rgba(165,243,252,.10),transparent 30%,rgba(196,181,253,.10) 60%,transparent),#0b1220!important} body.ysk-chat-diamond .mtc-live.full .card.fc::before{content:\"\";position:absolute;inset:0;pointer-events:none;z-index:3;padding:2px;background:conic-gradient(from var(--dha,0deg),#a5f3fc,#f0abfc,#fde68a,#a7f3d0,#a5f3fc);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude;clip-path:inherit;animation:dhRot 40s linear infinite} body.ysk-chat-diamond .mtc-live.full .card.fc .fc-hd{background:linear-gradient(160deg,rgba(255,255,255,.14) 0 30%,transparent 30% 60%,rgba(255,255,255,.07) 60%)!important} body.ysk-chat-diamond .mtc-live.full .card.fc .fc-m.fcnew{animation:dpGem .6s ease-out both!important} @keyframes dpGem{0%{opacity:0;transform:scale(.96);filter:brightness(2.2) saturate(0)}100%{opacity:1;transform:none;filter:none}} @property --dha{syntax:\"<angle>\";inherits:false;initial-value:0deg} @keyframes dhRot{to{--dha:360deg}}"; document.head.appendChild(st); })();
  // 🎬 2026-12-03 깊은 스킨 2: 경기 화면 배경은 장면으로, 금빛 잔디는 금박 경기장으로 (평소엔 멈춤, 골 때만 반응)
  (function () { if (IS_OV || document.getElementById('ysk-deep2')) return; var st = document.createElement('style'); st.id = 'ysk-deep2'; st.textContent = "body.ysk-bg-home .mtc-live.full,body.ysk-bg-aurora .mtc-live.full,body.ysk-bg-galaxy .mtc-live.full{position:relative;isolation:isolate}body.ysk-bg-home .mtc-live.full::after,body.ysk-bg-aurora .mtc-live.full::after,body.ysk-bg-galaxy .mtc-live.full::after{content:\"\";position:absolute;inset:0;z-index:-1;pointer-events:none;border-radius:inherit}body.ysk-bg-home .mtc-live.full::after{background:radial-gradient(circle at 6% 7%,#fffbe6 0 5px,rgba(255,250,220,.5) 7px,transparent 14px),radial-gradient(circle at 94% 7%,#fffbe6 0 5px,rgba(255,250,220,.5) 7px,transparent 14px),conic-gradient(from 130deg at 6% 7%,transparent 0deg,rgba(255,250,220,.10) 8deg,rgba(255,250,220,.10) 40deg,transparent 48deg),conic-gradient(from 182deg at 94% 7%,transparent 0deg,rgba(255,250,220,.10) 8deg,rgba(255,250,220,.10) 40deg,transparent 48deg),linear-gradient(180deg,transparent 70%,rgba(6,8,15,.6))}body.ysk-bg-home .mtc-live.full::before{content:\"\";position:absolute;left:0;right:0;bottom:0;height:22%;z-index:-1;pointer-events:none;background:radial-gradient(circle,color-mix(in srgb,var(--acc,#e5484d) 75%,#fff) 0 1px,transparent 1.6px) 0 0/11px 8px,repeating-linear-gradient(180deg,rgba(255,255,255,.05) 0 1px,transparent 1px 8px),linear-gradient(180deg,color-mix(in srgb,var(--acc,#e5484d) 28%,#0b0f18),#06080f);clip-path:polygon(0 30%,8% 10%,30% 0,70% 0,92% 10%,100% 30%,100% 100%,0 100%);opacity:.9}body.ysk-bg-home .mtc-live.full.ysk-goalnow::after{animation:bgFlood 1.6s ease-out 1}@keyframes bgFlood{0%{filter:brightness(2.2)}100%{filter:none}}body.ysk-bg-aurora .mtc-live.full::after{background:linear-gradient(170deg,transparent 0 62%,#04070c 62.2%) 0 100%/38% 40% no-repeat,linear-gradient(195deg,transparent 0 58%,#060a12 58.2%) 100% 100%/48% 44% no-repeat,linear-gradient(160deg,transparent 0 55%,#05080f 55.2%) 40% 100%/40% 36% no-repeat,radial-gradient(ellipse 60% 40% at 25% 18%,rgba(45,212,191,.32),transparent 70%),radial-gradient(ellipse 50% 35% at 70% 12%,rgba(168,85,247,.26),transparent 70%),repeating-linear-gradient(90deg,rgba(94,234,212,.05) 0 2px,transparent 2px 14px);animation:bgAur 40s ease-in-out infinite alternate}@keyframes bgAur{to{background-position:0 100%,100% 100%,40% 100%,32% 0,62% 0,40px 0}}body.ysk-bg-galaxy .mtc-live.full::after{background:radial-gradient(circle at 72% 6%,#fde68a 0 6px,#b45309 16px,transparent 17px),radial-gradient(ellipse 34px 7px at 72% 6%,transparent 0 70%,rgba(253,230,138,.65) 72% 82%,transparent 86%),radial-gradient(ellipse 140% 70% at 50% 170%,#4c1d95 0 45%,rgba(167,139,250,.5) 47%,rgba(76,29,149,.25) 52%,transparent 62%),radial-gradient(circle,rgba(255,255,255,.75) 0 .8px,transparent 1.3px) 0 0/97px 83px,radial-gradient(circle,rgba(196,181,253,.7) 0 .8px,transparent 1.3px) 41px 29px/131px 113px}body.ysk-bg-galaxy .mtc-live.full::before{content:\"\";position:absolute;left:-10%;top:12%;width:180px;height:2px;z-index:-1;pointer-events:none;opacity:0;background:linear-gradient(90deg,transparent,#fff);box-shadow:0 0 10px #c4b5fd}body.ysk-bg-galaxy .mtc-live.full.ysk-goalnow::before{animation:bgShoot 1.6s ease-out 1}@keyframes bgShoot{0%{opacity:1;transform:translateX(0) rotate(10deg)}100%{opacity:0;transform:translateX(900px) rotate(10deg)}}body.ysk-bg-home .mtc-live.full .stg-side>div,body.ysk-bg-aurora .mtc-live.full .stg-side>div,body.ysk-bg-galaxy .mtc-live.full .stg-side>div,body.ysk-bg-home .mtc-live.full .stg-sb,body.ysk-bg-aurora .mtc-live.full .stg-sb,body.ysk-bg-galaxy .mtc-live.full .stg-sb{background:rgba(10,14,24,.62)!important;backdrop-filter:blur(3px)}body.ysk-bg-home #ysk-stage .stg-bgw,body.ysk-bg-aurora #ysk-stage .stg-bgw,body.ysk-bg-galaxy #ysk-stage .stg-bgw{display:none}body.ysk-pitch-gold .mtc-live.full .ypt-stripe{fill:#b08a2a!important}body.ysk-pitch-gold .mtc-live.full .ypt-stripe.o{fill:#a07a1c!important}body.ysk-pitch-gold .mtc-live.full .ypt-ln{stroke:#fff5cc!important;filter:drop-shadow(0 1px 0 rgba(80,50,0,.8)) drop-shadow(0 -1px 0 rgba(255,255,255,.35))}body.ysk-pitch-gold .mtc-live.full .ypt-field{box-shadow:0 0 0 2px #fde68a,0 0 0 5px #7c5a10,0 0 0 6px #fde68a,0 10px 30px rgba(0,0,0,.5)!important}body.ysk-pitch-gold .mtc-live.full .ypt-field::after{background:radial-gradient(circle at 50% 50%,transparent 0 7%,rgba(255,247,209,.55) 7.3% 7.8%,transparent 8.1%),conic-gradient(from 200deg at 50% 50%,transparent 0deg,rgba(255,247,209,.0) 0deg) ,radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(60,35,0,.35) 100%),repeating-linear-gradient(45deg,rgba(255,255,255,.035) 0 2px,transparent 2px 6px)!important;animation:none!important}body.ysk-pitch-gold .mtc-live.full .ypt-field::before{content:\"🌿\";position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:2;font-size:22px;opacity:.55;filter:sepia(1) saturate(3) hue-rotate(-10deg) brightness(1.2);pointer-events:none}body.ysk-pitch-gold .mtc-live.full.ysk-goalnow .ypt-field::after{background:linear-gradient(115deg,transparent 35%,rgba(255,255,255,.55) 48%,transparent 60%) 0 0/300% 100%!important;animation:yskHoloE 1.4s ease-out 1!important}@keyframes yskHoloE{from{background-position:100% 0}to{background-position:-50% 0}}"; document.head.appendChild(st); })();
  // ✨ 2026-12-03 닉네임 효과: 무지개·은하수는 평소엔 멈춘 그라데이션, 새 채팅이 올라올 때만 한 번 빛이 지나가요. 불꽃 🔥 · 얼음 ❄ · 은하 ✦ 표식
  (function () { if (IS_OV || document.getElementById('ysk-deep3')) return; var st = document.createElement('style'); st.id = 'ysk-deep3'; st.textContent = "body.ysk-nick-rainbow .mtc-live.full .fc-m .fc-n[class*=\"t-\"]{animation:none!important;background-position:0 0!important}body.ysk-nick-rainbow .mtc-live.full .fc-m.fcnew .fc-n[class*=\"t-\"]{animation:nkSweep 1.4s ease-out 1!important}body.ysk-nick-galaxy .mtc-live.full .fc-m .fc-n[class*=\"t-\"]{animation:none!important;background-position:0 0!important}body.ysk-nick-galaxy .mtc-live.full .fc-m.fcnew .fc-n[class*=\"t-\"]{animation:nkSweep 1.4s ease-out 1!important}@keyframes nkSweep{from{background-position:100% 0}to{background-position:0 0}}.ysk-nick-rainbow.sh-nk .fc-n,.ysk-nick-galaxy.sh-nk .fc-n{animation:none!important}body.ysk-nick-galaxy .mtc-live.full .fc-m .fc-n[class*=\"t-\"]::after,.ysk-nick-galaxy.sh-nk .fc-n::after{content:\"✦\";margin-left:3px;font-size:.8em;-webkit-text-fill-color:#fde68a;color:#fde68a;text-shadow:0 0 6px #a78bfa}body.ysk-nick-fire .mtc-live.full .fc-m .fc-n[class*=\"t-\"]::after,.ysk-nick-fire.sh-nk .fc-n::after{content:\"🔥\";margin-left:2px;font-size:.78em;display:inline-block;transform:translateY(-1px)}body.ysk-nick-fire .mtc-live.full .fc-m.fcnew .fc-n[class*=\"t-\"]::after{animation:nkFlick .9s ease-out 1}@keyframes nkFlick{0%{transform:translateY(-1px) scale(1.6);filter:brightness(1.8)}100%{transform:translateY(-1px)}}body.ysk-nick-ice .mtc-live.full .fc-m .fc-n[class*=\"t-\"]::after,.ysk-nick-ice.sh-nk .fc-n::after{content:\"❄\";margin-left:3px;font-size:.78em;color:#bae6fd}body.ysk-nick-ice .mtc-live.full .fc-m.fcnew .fc-n[class*=\"t-\"]{animation:nkFrost 1s ease-out 1}@keyframes nkFrost{0%{text-shadow:0 0 14px #fff,0 0 24px var(--uic8_15_1, #38bdf8)}}"; document.head.appendChild(st); })();
  // 🧸 2026-12-03 마스코트: 평소엔 가만히 앉아 있고, 후원 알림이 뜰 때만 폴짝 (천둥새·용은 번쩍, 로봇은 삐빅)
  (function () { if (IS_OV || document.getElementById('ysk-deep4')) return; var st = document.createElement('style'); st.id = 'ysk-deep4'; st.textContent = "body.ysk-flag-gold .mtc-live.full .card.fc .fc-body::before,body.ysk-flag-cosmic .mtc-live.full .card.fc .fc-body::before{animation:none!important}body.ysk-flag-gold .mtc-live.full .card.fc:has(.fc-al) .fc-body::before{animation:yskDia 1.6s ease-out 1!important}body.ysk-flag-cosmic .mtc-live.full .card.fc:has(.fc-al) .fc-body::before{animation:mcFlash 1.4s ease-out 1!important}@keyframes mcFlash{0%{filter:brightness(1.8)}100%{filter:none}}body.ysk-cframe-prism :is(.ycard,.yfc),body.ysk-cframe-myst :is(.ycard,.yfc){animation-play-state:paused!important}body.ysk-cframe-prism :is(.ycard,.yfc):hover,body.ysk-cframe-myst :is(.ycard,.yfc):hover{animation-play-state:running!important}body.ysw-mascot .mtc-live.full .card.fc::after{animation:none!important}body.ysw-mascot .mtc-live.full .card.fc:has(.fc-al)::after{animation:mcHop .55s cubic-bezier(.3,1.6,.5,1) 2 alternate!important}@keyframes mcHop{to{transform:rotate(-4deg) translateY(-10px) scale(1.12)}}body.ysk-mascot-tbird .mtc-live.full .card.fc:has(.fc-al)::after,body.ysk-mascot-dragon .mtc-live.full .card.fc:has(.fc-al)::after{animation:mcHop .55s cubic-bezier(.3,1.6,.5,1) 2 alternate,ymZap .9s 1!important}body.ysk-mascot-robot .mtc-live.full .card.fc:has(.fc-al)::after{animation:ymRobot .8s steps(3) 2!important}"; document.head.appendChild(st); })();
  (function () { if (IS_OV || document.getElementById('ysk-calm')) return; var st = document.createElement('style'); st.id = 'ysk-calm'; st.textContent = "body.ysw-rt .mtc-live.full .mtc-man .rt,body.ysw-crown .mtc-live.full .mtc-man.ysk-mvp .rt::after{animation-play-state:paused!important}body.ysw-rt .mtc-live.full .mtc-man:hover .rt,body.ysw-crown .mtc-live.full .mtc-man.ysk-mvp:hover .rt::after{animation-play-state:running!important}body.ysw-flow :is(.mtc-live.full,#sbSlim) .ln,body.ysw-flow :is(.mtc-live.full,#sbSlim) .mpc-c i,body.ysw-flow :is(.mtc-live.full,#sbSlim) .mfl-plot{animation-play-state:paused!important}body.ysw-flow .mtc-live.full:has(.stg-goal.go) .ln,body.ysw-flow :is(.mtc-live.full,#sbSlim).ysk-goalnow :is(.ln,.mfl-plot){animation-play-state:running!important}body.ysw-chat .mtc-live.full .card.fc,body.ysw-chat .mtc-live.full .card.fc::before,body.ysw-chat .mtc-live.full .card.fc .fc-hd,body.ysw-chat .mtc-live.full .card.fc .fc-hd::before,body.ysw-chat .mtc-live.full .card.fc .fc-hd::after,body.ysw-chat .mtc-live.full .card.fc .fc-ttl{animation-play-state:paused!important}body.ysw-chat .mtc-live.full .card.fc:has(.fc-al),body.ysw-chat .mtc-live.full .card.fc:has(.fc-al)::before,body.ysw-chat .mtc-live.full .card.fc:has(.fc-al) .fc-hd,body.ysw-chat .mtc-live.full .card.fc:has(.fc-al) .fc-ttl{animation-play-state:running!important}"; document.head.appendChild(st); })();
  /* chat-one-v1: while the fan chat is on screen, stamp it so the in-FM 비서 caption + 경기 기록 step aside (one place only) */
  setInterval(function () { try { if (localStorage.getItem('yagobi.infm') !== '1') return; /* Fable FIX-1: lab testers only */ var fb = document.querySelector('[data-fc] .fc-body'); if (fb && fb.getClientRects().length) localStorage.setItem('yagobi.fc.seen', String(Date.now())); if (fb && fb.getClientRects().length && /[?&]overlay=1/.test(location.search)) fetch('/api/infm?chat=1', { cache: 'no-store' }).catch(function () { }); /* chat-one-v2 (PC kit-00100b28 ❌ 2: cap still shown with the chat up): the chat window tells the DLL itself, no shared localStorage needed */ } catch (e) { } }, 2000);
  // prevfix-v1 (shop audit 12-13): 비서 자막 '말풍선' sample text was pale on its white bubble
  (function () { if (document.getElementById('ysk-prevfix')) return; var st = document.createElement('style'); st.id = 'ysk-prevfix'; st.textContent = '.sh-cap.sk-base em{color:#141a26!important}'; document.head.appendChild(st); })();
  // sbbar-sk-v1 (shop audit 12-13): a worn 점수판 스킨 on the 매치센터 broadcast band (sb-bar-v1) paints only the centre (score block, badge ring, clock tab)
  // from the skin's own --skbg/--skac; the two team panels keep the team colours (before, the skin wiped them to flat navy).
  (function () {
    if (document.getElementById('ysk-sbbar')) return;
    var P = 'body.ysw-sbst :is(#sbSlim,.sbd-wrap) .sbh.sbbc.sbbar.sbbar.sbbar.sbbar';
    var st = document.createElement('style'); st.id = 'ysk-sbbar'; st.textContent =
      P + ' .sbh-ctr{background:var(--skbg,#161616)!important;border-top-color:var(--skac,#f2b134)!important}' +
      P + ' .sbh-sc>u{color:#fff!important;text-shadow:0 0 16px color-mix(in srgb,var(--skac,#fff) 55%,transparent),0 2px 0 rgba(0,0,0,.45)!important}' +
      P + ' .sbh-bd{box-shadow:0 0 0 2px color-mix(in srgb,var(--skac,#fff) 70%,transparent),0 0 14px color-mix(in srgb,var(--skac,#fff) 30%,transparent)!important}' +
      P + ' .sbh-clk{color:var(--skac,#fff)!important;box-shadow:inset 0 2px 0 var(--skac,#fff)!important}';
    document.head.appendChild(st);
  })();
  // rtmx-v1 (shop audit 12-13): the 평점 배지 색 and MVP 왕관 looks were drawn for the old live list (.mtc-man .rt), which the v6 매치센터 no longer has.
  // Each of those rules is copied once onto the v6 pitch pills (.mx-pitch .mx-r, tiers t-star/g/o/r) and the best player's pill (.mx-p.star). The row tint is left out (a pitch dot has no row).
  (function () {
    if (document.getElementById('ysk-rtmx')) return;
    var T = { hi: '.t-star', mid: '.t-g', lo: '.t-o', bad: '.t-r' }, L = '.mtc-live.full ', out = [];
    function conv(p) {
      p = p.trim(); if (p.indexOf('.mtc-man') < 0) return '';
      p = p.split(L + '.mtc-man.ysk-mvp:hover .rt').join('.mx-pitch .mx-p.star:hover .mx-r').split(L + '.mtc-man.ysk-mvp .rt').join('.mx-pitch .mx-p.star .mx-r').split(L + '.mtc-man:hover .rt').join('.mx-pitch .mx-p:hover .mx-r');
      p = p.replace(/\.mtc-live\.full \.mtc-man \.rt(?:\.(hi|mid|lo|bad))?/g, function (m, t) { return '.mx-pitch .mx-r' + (t ? T[t] : ''); });
      if (/mtc-|ysk-mvp/.test(p)) return '';
      // big-wear-v1: 배치 '큰 경기장' (mod-cast.js) has its own pills, so every rule is written for them too
      var q = p.split('.mx-pitch .mx-p').join('#view-game .cbp-w .cbp').split('.mx-pitch .mx-r').join('#view-game .cbp-w .cbp .mx-r')
        .replace(/\.mx-r(?:\.t-(star|g|o|r))?/g, function (m, t) { return '.cst-rt' + (t ? '.' + { star: 'hi', g: 'mid', o: 'lo', r: 'bad' }[t] : ''); });
      return p + ',' + q;
    }
    // 2D 피치 (hidden category, still worn by owners): the old SVG field (.ypt-stripe/.ypt-ln/.ypt-field) becomes the v6 pitch (.mx-pitch stripes, .mx-lines, ::after)
    var PI = {};
    function pitch(ru) {
      ru.selectorText.split(',').forEach(function (p) {
        var m = /body\.ysk-pitch-([\w-]+) \.mtc-live\.full \.ypt-(stripe\.o|stripe|ln|field::after|field::before|field)\s*$/.exec(p.trim()); if (!m) return;
        var o = PI[m[1]] = PI[m[1]] || { x: '' }, st = ru.style, B = 'body.ysk-pitch-' + m[1] + ' .mx-pitch.mx-pitch';
        if (m[2] === 'stripe' || m[2] === 'stripe.o') { var f = st.getPropertyValue('fill'); if (f) o[m[2] === 'stripe' ? 'a' : 'b'] = f; if (st.getPropertyValue('fill-opacity') === '0') o.clear = 1; return; }
        var d = st.cssText; if (m[2] === 'field') { d = d.replace(/(^|;)\s*position\s*:[^;]*/g, '$1'); if (st.getPropertyValue('background') || st.getPropertyValue('background-image')) o.clear = 1; }
        if (m[2].indexOf('::') > 0) d += ';z-index:0';   // under the players (z 1), over the grass
        if (/\S/.test(d.replace(/;/g, ''))) o.x += (m[2] === 'ln' ? B + ' .mx-lines>*' : B + (m[2] === 'field' ? '' : m[2].slice(5))) + '{' + d + '}';
      });
    }
    function walk(rules, wrap) {
      [].forEach.call(rules || [], function (ru) {
        if (ru.cssRules && !ru.selectorText) { if (ru.media) walk(ru.cssRules, '@media ' + ru.media.mediaText); return; }
        if (!wrap && ru.selectorText && ru.selectorText.indexOf('.ypt-') >= 0) { pitch(ru); return; }
        if (!ru.selectorText || ru.selectorText.indexOf('.mtc-man') < 0) return;
        var sel = ru.selectorText.split(',').map(conv).filter(Boolean); if (!sel.length) return;
        var d = /::after/.test(ru.selectorText) ? ru.style.cssText : ru.style.cssText.replace(/(^|;)\s*(position|overflow|min-width|padding|font-size)\s*:[^;]*/g, '$1');   // the pitch pill keeps its own place and size
        if (!/\S/.test(d.replace(/;/g, ''))) return;
        var r = sel.join(',') + '{' + d + '}'; out.push(wrap ? wrap + '{' + r + '}' : r);
      });
    }
    try { ['ysk-css', 'ysk-css2', 'ysk-more', 'ysk-myst', 'ysk-calm'].forEach(function (id) { var el = document.getElementById(id); if (el && el.sheet) walk(el.sheet.cssRules, ''); }); } catch (e) { }
    Object.keys(PI).forEach(function (k) { var o = PI[k], a = o.a || o.b, b = o.b || o.a; if (a && !o.clear) out.push('body.ysk-pitch-' + k + ' .mx-pitch.mx-pitch{background:repeating-linear-gradient(180deg,' + a + ' 0 8.33%,' + b + ' 8.33% 16.66%)}'); if (o.x) out.push(o.x); });
    if (!out.length) return;
    out.push('body.ysk-crown .mx-pitch .mx-p.star{z-index:3}');
    out.push('body.ysk-crown.ysk-crown #view-game .cbp-w .cbp.star{z-index:3}body.ysk-crown.ysk-crown #view-game .cbp-w .cbp.star .cst-rt{overflow:visible}body.ysk-crown.ysk-crown.ysk-crown #view-game .cbp-w .cbp.star .cst-rt::after{top:auto!important;right:auto!important;bottom:calc(100% - 4px)!important;left:50%!important;margin:0!important;translate:-50% 0;white-space:nowrap;line-height:1}'   // over the number, never on it
      + 'body.ysk-rt-candy.ysk-rt-candy #view-game .cbp-w .cst-rt{color:#2a1040!important;text-shadow:none!important}');   // the crown sits above the dots next to it
    var st = document.createElement('style'); st.id = 'ysk-rtmx'; st.textContent = out.join('\n'); document.head.appendChild(st);
  })();
  Y.mods.fanchat = { cancelGoal: cancelGoal, tick: function (d) { try { tick(d); } catch (e) { Y.diag('fanchat', e); } }, ybHome: function (d) { try { return ybHome(d); } catch (e) { Y.diag('fanchat.ybHome', e); return ''; } }, ybLink: function (d) { try { return ybLink(d); } catch (e) { return ''; } }, ybMine: function (d) { try { fcSync(d); var YX4 = Y.mods && Y.mods.ybx; if (!YX4) { if (cfg().pred && QUIET) try { Y.loadMod('ybx', function () { try { var el = document.querySelector('#md-prog'); if (el && Y.mods.matchday && Y.mods.matchday.program && !el.querySelector('.mp-ybs')) Y.mods.matchday.program(Y.state.data); } catch (e) { } }); } catch (e) { } return ''; } var h = YX4.mdHtml ? YX4.mdHtml(d) : ''; if (h) ybSeen(d); return h; } catch (e) { Y.diag('fanchat.ybMine', e); return ''; } }, ybPre: function (d) { try { fcSync(d); var YX3 = Y.mods && Y.mods.ybx; return ybpHtml(d) + (YX3 ? YX3.preHtml(d) : ''); } catch (e) { Y.diag('fanchat.ybPre', e); return ''; } }, panel: panel, cfg: cfg, _pulse: fanPulse, _award: awardNews, _cap: capKind, _L: L, _pp: pickPer, _pf: poolFor, _fill: function (t, x) { return fill(t, x || {}); }, _simStart: function (id, os) { C.id = id; C.recent = []; C.ctx.os = os; C.ctx.y0 = 0; C.q = []; umOk(); }, _simEnd: function () { umSave(); }, _um: function () { return UM; }, _set: setCfg, _harsh: FC_HARSH,
    askCoach: askCoach, dropCoach: dropCoach,
    _debug: function () { return C; }, _ai: { clean: aiClean, stale: aiStale }, _react: sysReact, _play: playAct, _sysApi: sysApi, _fc: function () { return FC; }, _dqPg: function (w, p, hit) { return hit == null ? dqPgOpen(w, p) : dqPgEnd(hit); }, _ev: function (k, a, b) { evGo(k, a, b); }, _ybCo: function () { return ttCoVal(ttMine()); }, _ybRec: function () { return ybRecHtml(); }, _sweep: function (fc, d) { var o = FC, k = FC_KEY; FC = fc; FC_KEY = null; try { fcNickSweep(d); } finally { FC = o; FC_KEY = k; } return fc; }, _burst: function (sit, x, n) { burst(sit, x, n, 0); return C; }, _ach: function () { achCheck(); return shop().ach; }, _pset: function (sn) { predSettle(sn); }, _hid: function (k) { achHidden(k); }, _mgr: function () { mgrTick(); }, _settle: function (sn) { C.settled = 0; econSettle(sn); }, _feat: function (sn) { return featCheck(sn); }, _room: function () { return donRoom(); }, _mom: function () { momStart(C.snap); }, _card: function () { cardAdd('leg', '👑', 'test_fan', '4,000 Y코인 레전더리 후원', '오늘 무조건 이긴다'); }, _mem: function () { C.mem = memBuild(); C.memAt = 0; C.memN = 0; memSay(); return C.mem; }, _shop: function () { return shop(); }, _apply: function () { shApply(); }, _stop: function () { FROZEN = 1; }, _start: function () { FROZEN = 0; BEATS = []; }, _lead: function () { return LEAD; }, _reset: function () { if (C) { fcSave(true); } C = null; } };
})();
